pub mod commands;
pub mod dto;

use super::Authed;
use crate::platform::clock::rfc3339_ms;
use crate::platform::db::{like_pattern, Schema};
use crate::platform::error::Result;
use crate::twitch::channels::{self, GetFollowersParams};
use crate::twitch::client::ids::UserId;
use crate::twitch::users::dto::UserRef;
use dto::{
    FetchedPage, FollowState, FollowerChanges, FollowerCounts, SavedFollower, SavedFollowersPage,
};
use rusqlite::{params, Connection, OptionalExtension, Row};
use serde::Deserialize;

const SHOWN_PER_PAGE: u32 = 100;

pub const SCHEMA: Schema = Schema {
    feature: "saved_followers",
    steps: &[
        "CREATE TABLE saved_followers (
            user_id TEXT PRIMARY KEY,
            login TEXT NOT NULL,
            name TEXT NOT NULL,
            followed_at INTEGER NOT NULL,
            first_followed_at INTEGER NOT NULL,
            seen_at INTEGER NOT NULL,
            left_at INTEGER
        ) WITHOUT ROWID;
        CREATE TABLE saved_followers_runs (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            saved_at INTEGER NOT NULL
        );",
        "ALTER TABLE saved_followers_runs ADD COLUMN previous_saved_at INTEGER;",
    ],
};

#[derive(Deserialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct FetchFollowersPageParams {
    pub started_at: u64,
    #[serde(default)]
    pub cursor: Option<String>,
}

#[derive(Deserialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct FinishFollowersSaveParams {
    pub started_at: u64,
}

#[derive(Deserialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub enum FollowerFilter {
    Following,
    Unfollowed,
    Everyone,
}

#[derive(Deserialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct SavedFollowersParams {
    pub filter: FollowerFilter,
    pub query: String,
    pub offset: u32,
}

pub struct Follow {
    pub user: UserRef,
    pub at: u64,
}

pub struct Page {
    pub follows: Vec<Follow>,
    pub total: u32,
    pub cursor: Option<String>,
}

pub async fn fetch_page(twitch: &Authed<'_>, cursor: Option<String>) -> Result<Page> {
    twitch.helix.get_client().wait_for_spare().await;
    let page = channels::get_followers(
        twitch,
        GetFollowersParams {
            broadcaster_id: UserId::from(&twitch.token),
            cursor,
        },
    )
    .await?;
    let follows = page
        .followers
        .into_iter()
        .map(|f| {
            Ok(Follow {
                at: rfc3339_ms(&f.followed_at)?,
                user: f.user,
            })
        })
        .collect::<Result<Vec<_>>>()?;
    Ok(Page {
        total: page.total.unwrap_or(follows.len() as u32),
        cursor: page.cursor.filter(|_| !follows.is_empty()),
        follows,
    })
}

pub fn save_page(db: &mut Connection, started_at: u64, page: Page) -> Result<FetchedPage> {
    let tx = db.transaction()?;
    {
        let mut upsert = tx.prepare_cached(
            "INSERT INTO saved_followers
                (user_id, login, name, followed_at, first_followed_at, seen_at, left_at)
             VALUES (?1, ?2, ?3, ?4, ?4, ?5, NULL)
             ON CONFLICT (user_id) DO UPDATE SET
                login = excluded.login,
                name = excluded.name,
                followed_at = excluded.followed_at,
                first_followed_at = min(first_followed_at, excluded.followed_at),
                seen_at = max(seen_at, excluded.seen_at),
                left_at = NULL",
        )?;
        for f in &page.follows {
            upsert.execute(params![
                f.user.id.as_str(),
                f.user.login,
                f.user.display_name,
                f.at,
                started_at
            ])?;
        }
    }
    tx.commit()?;
    Ok(FetchedPage {
        fetched: page.follows.len() as u32,
        total: page.total,
        cursor: page.cursor,
    })
}

pub fn finish(db: &mut Connection, started_at: u64) -> Result<()> {
    let tx = db.transaction()?;
    tx.execute(
        "UPDATE saved_followers SET left_at = ?1 WHERE left_at IS NULL AND seen_at < ?1",
        [started_at],
    )?;
    tx.execute(
        "INSERT INTO saved_followers_runs (id, saved_at) VALUES (1, ?1)
         ON CONFLICT (id) DO UPDATE SET
            previous_saved_at = saved_at,
            saved_at = excluded.saved_at",
        [started_at],
    )?;
    tx.commit()?;
    Ok(())
}

pub fn clear(db: &mut Connection) -> Result<()> {
    let tx = db.transaction()?;
    tx.execute_batch("DELETE FROM saved_followers; DELETE FROM saved_followers_runs;")?;
    tx.commit()?;
    Ok(())
}

pub fn saved(db: &Connection, params: &SavedFollowersParams) -> Result<SavedFollowersPage> {
    let query = params.query.trim().to_lowercase();
    let sql = format!(
        "SELECT user_id, login, name, followed_at, first_followed_at, seen_at, left_at
         FROM saved_followers
         WHERE {}
           AND (?1 = '' OR login LIKE ?2 ESCAPE '\\' OR lower(name) LIKE ?2 ESCAPE '\\')
         ORDER BY {}
         LIMIT ?3 OFFSET ?4",
        match params.filter {
            FollowerFilter::Following => "left_at IS NULL",
            FollowerFilter::Unfollowed => "left_at IS NOT NULL",
            FollowerFilter::Everyone => "1",
        },
        match params.filter {
            FollowerFilter::Unfollowed => "left_at DESC, followed_at DESC, user_id",
            _ => "followed_at DESC, user_id",
        },
    );
    let mut rows = db.prepare_cached(&sql)?;
    let mut followers = rows
        .query_map(
            params![
                query,
                like_pattern(&query),
                SHOWN_PER_PAGE + 1,
                params.offset
            ],
            saved_follower,
        )?
        .collect::<rusqlite::Result<Vec<_>>>()?;
    let more = followers.len() > SHOWN_PER_PAGE as usize;
    followers.truncate(SHOWN_PER_PAGE as usize);
    let counts = db.query_row(
        "SELECT count(*) FILTER (WHERE left_at IS NULL), count(*) FILTER (WHERE left_at IS NOT NULL)
         FROM saved_followers",
        [],
        |r| {
            Ok(FollowerCounts {
                following: r.get(0)?,
                unfollowed: r.get(1)?,
            })
        },
    )?;
    let (saved_at, changes) = db
        .query_row(
            "SELECT r.saved_at, r.previous_saved_at,
                (SELECT count(*) FROM saved_followers
                 WHERE left_at IS NULL AND followed_at > r.previous_saved_at),
                (SELECT count(*) FROM saved_followers WHERE left_at = r.saved_at)
             FROM saved_followers_runs r",
            [],
            |r| {
                let previous: Option<u64> = r.get(1)?;
                let changes = FollowerChanges {
                    joined: r.get(2)?,
                    left: r.get(3)?,
                };
                Ok((Some(r.get(0)?), previous.map(|_| changes)))
            },
        )
        .optional()?
        .unwrap_or((None, None));
    Ok(SavedFollowersPage {
        followers,
        more,
        counts,
        saved_at,
        changes,
    })
}

fn saved_follower(row: &Row) -> rusqlite::Result<SavedFollower> {
    let left_at: Option<u64> = row.get(6)?;
    Ok(SavedFollower {
        user: UserRef::new(
            row.get::<_, String>(0)?,
            row.get::<_, String>(1)?,
            row.get::<_, String>(2)?,
        ),
        followed_at: row.get(3)?,
        first_followed_at: row.get(4)?,
        state: match left_at {
            None => FollowState::Following,
            Some(before) => FollowState::Unfollowed {
                after: row.get(5)?,
                before,
            },
        },
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::platform::db::in_memory;

    fn save(db: &mut Connection, started_at: u64, follows: &[(&str, u64)]) {
        let page = Page {
            follows: follows
                .iter()
                .map(|(id, at)| Follow {
                    user: UserRef::new(id.to_string(), id.to_string(), id.to_uppercase()),
                    at: *at,
                })
                .collect(),
            total: follows.len() as u32,
            cursor: None,
        };
        save_page(db, started_at, page).unwrap();
    }

    fn save_all(db: &mut Connection, started_at: u64, follows: &[(&str, u64)]) {
        save(db, started_at, follows);
        finish(db, started_at).unwrap();
    }

    fn list(
        db: &Connection,
        filter: FollowerFilter,
        query: &str,
        offset: u32,
    ) -> SavedFollowersPage {
        saved(
            db,
            &SavedFollowersParams {
                filter,
                query: query.to_owned(),
                offset,
            },
        )
        .unwrap()
    }

    fn shown(db: &Connection, filter: FollowerFilter, query: &str) -> Vec<String> {
        list(db, filter, query, 0)
            .followers
            .into_iter()
            .map(|f| match f.state {
                FollowState::Following if f.first_followed_at < f.followed_at => {
                    format!("{} again", f.user.login)
                }
                FollowState::Following => f.user.login,
                FollowState::Unfollowed { after, before } => {
                    format!("{} left {after}-{before}", f.user.login)
                }
            })
            .collect()
    }

    #[test]
    fn nothing_is_saved_at_first() {
        let db = in_memory(&[SCHEMA]);
        let page = list(&db, FollowerFilter::Everyone, "", 0);
        assert!(page.followers.is_empty());
        assert_eq!(page.saved_at, None);
    }

    #[test]
    fn a_new_save_marks_who_left_since_the_last_one() {
        let mut db = in_memory(&[SCHEMA]);
        save_all(&mut db, 100, &[("ann", 2), ("bob", 1)]);
        save_all(&mut db, 200, &[("cid", 150), ("ann", 2)]);

        assert_eq!(shown(&db, FollowerFilter::Following, ""), ["cid", "ann"]);
        assert_eq!(
            shown(&db, FollowerFilter::Unfollowed, ""),
            ["bob left 100-200"]
        );
        assert_eq!(
            shown(&db, FollowerFilter::Everyone, ""),
            ["cid", "ann", "bob left 100-200"]
        );
        let page = list(&db, FollowerFilter::Everyone, "", 0);
        assert_eq!((page.counts.following, page.counts.unfollowed), (2, 1));
        assert_eq!(page.saved_at, Some(200));
    }

    #[test]
    fn someone_who_comes_back_is_following_again() {
        let mut db = in_memory(&[SCHEMA]);
        save_all(&mut db, 100, &[("bob", 1)]);
        save_all(&mut db, 200, &[]);
        save_all(&mut db, 300, &[("bob", 250)]);
        assert_eq!(shown(&db, FollowerFilter::Following, ""), ["bob again"]);
        assert!(shown(&db, FollowerFilter::Unfollowed, "").is_empty());
    }

    #[test]
    fn an_unfinished_save_marks_no_one_as_left() {
        let mut db = in_memory(&[SCHEMA]);
        save_all(&mut db, 100, &[("ann", 2), ("bob", 1)]);
        save(&mut db, 200, &[("ann", 2)]);
        assert_eq!(shown(&db, FollowerFilter::Following, ""), ["ann", "bob"]);
        assert_eq!(
            list(&db, FollowerFilter::Everyone, "", 0).saved_at,
            Some(100)
        );
    }

    #[test]
    fn a_late_page_from_an_older_save_keeps_the_newer_sighting() {
        let mut db = in_memory(&[SCHEMA]);
        save(&mut db, 200, &[("ann", 1)]);
        save(&mut db, 100, &[("ann", 1)]);
        finish(&mut db, 200).unwrap();
        assert_eq!(shown(&db, FollowerFilter::Everyone, ""), ["ann"]);
    }

    #[test]
    fn an_update_counts_who_followed_and_who_left_since_the_last_save() {
        let mut db = in_memory(&[SCHEMA]);
        save_all(&mut db, 100, &[("ann", 10), ("bob", 20)]);
        assert!(list(&db, FollowerFilter::Everyone, "", 0).changes.is_none());
        save_all(&mut db, 200, &[("ann", 10), ("cat", 150), ("dan", 160)]);
        let changes = list(&db, FollowerFilter::Everyone, "", 0).changes.unwrap();
        assert_eq!((changes.joined, changes.left), (2, 1));
        save_all(&mut db, 300, &[("ann", 10), ("cat", 150), ("dan", 160)]);
        let changes = list(&db, FollowerFilter::Everyone, "", 0).changes.unwrap();
        assert_eq!((changes.joined, changes.left), (0, 0));
    }

    #[test]
    fn stopping_forgets_everyone() {
        let mut db = in_memory(&[SCHEMA]);
        save_all(&mut db, 100, &[("ann", 2)]);
        save_all(&mut db, 200, &[]);
        clear(&mut db).unwrap();
        let page = list(&db, FollowerFilter::Everyone, "", 0);
        assert!(page.followers.is_empty());
        assert_eq!(page.saved_at, None);
    }

    #[test]
    fn search_matches_login_or_name() {
        let mut db = in_memory(&[SCHEMA]);
        save_all(&mut db, 100, &[("ann", 2), ("bob", 1), ("a_b", 3)]);
        assert_eq!(shown(&db, FollowerFilter::Everyone, "AN"), ["ann"]);
        assert_eq!(shown(&db, FollowerFilter::Everyone, "_"), ["a_b"]);
    }

    #[test]
    fn pages_through_long_lists() {
        let mut db = in_memory(&[SCHEMA]);
        let ids: Vec<String> = (0..150).map(|i| format!("u{i:03}")).collect();
        let follows: Vec<(&str, u64)> = ids.iter().map(|id| (id.as_str(), 1)).collect();
        save_all(&mut db, 100, &follows);
        let first = list(&db, FollowerFilter::Following, "", 0);
        assert_eq!((first.followers.len(), first.more), (100, true));
        let rest = list(&db, FollowerFilter::Following, "", 100);
        assert_eq!((rest.followers.len(), rest.more), (50, false));
    }
}
