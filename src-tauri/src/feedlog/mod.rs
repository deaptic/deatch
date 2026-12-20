pub mod commands;

use crate::platform::clock::unix_ms;
use crate::platform::db::{like_pattern, Databases, Schema};
use crate::platform::error::Result;
use crate::twitch::client::ids::UserId;
use rusqlite::functions::FunctionFlags;
use rusqlite::{params, Connection, OptionalExtension};
use serde::{Deserialize, Serialize};
use std::time::Duration;
use tauri::Manager;

const MAX_AGE_MS: u64 = 7 * 24 * 60 * 60 * 1000;
const MAX_BYTES: u64 = 1 << 30;
const PRUNE_EVERY: Duration = Duration::from_secs(5 * 60);

pub const SCHEMA: Schema = Schema {
    feature: "feedlog",
    steps: &[
        "CREATE TABLE feed_entries (
            channel TEXT NOT NULL,
            id TEXT NOT NULL,
            timestamp INTEGER NOT NULL,
            entry TEXT NOT NULL,
            UNIQUE (channel, id)
        );
        CREATE INDEX feed_entries_by_channel_time ON feed_entries (channel, timestamp);
        CREATE INDEX feed_entries_by_time ON feed_entries (timestamp);",
        DROP_CONNECTION_NOTICES,
        INDEX_BY_AUTHOR,
        SEARCH_INDEX,
    ],
};

const INDEX_BY_AUTHOR: &str = "CREATE INDEX feed_entries_by_author ON feed_entries (
    (CASE WHEN json_valid(entry) THEN json_extract(entry, '$.chatter_user_id') END),
    timestamp
);";

macro_rules! search_table {
    () => {
        "CREATE VIRTUAL TABLE feed_search USING fts5(text, tokenize = 'trigram');"
    };
}

macro_rules! search_delete_trigger {
    () => {
        "CREATE TRIGGER feed_search_delete AFTER DELETE ON feed_entries BEGIN
    DELETE FROM feed_search WHERE rowid = old.rowid;
END;"
    };
}

const SEARCH_INDEX: &str = concat!(
    "CREATE VIEW feed_message_text AS
    SELECT rowid,
        coalesce(json_extract(entry, '$.chatter_login'), '') || char(10) ||
        coalesce(json_extract(entry, '$.chatter_name'), '') || char(10) ||
        coalesce((
            SELECT group_concat(json_extract(fragment.value, '$.text'), char(10))
            FROM json_each(entry, '$.fragments') AS fragment
        ), '') AS text
    FROM feed_entries
    WHERE json_valid(entry) AND json_extract(entry, '$.kind') = 'message';
",
    search_table!(),
    "\nINSERT INTO feed_search (rowid, text) SELECT rowid, text FROM feed_message_text;
CREATE TRIGGER feed_search_insert AFTER INSERT ON feed_entries BEGIN
    INSERT INTO feed_search (rowid, text)
    SELECT rowid, text FROM feed_message_text WHERE rowid = new.rowid;
END;
CREATE TRIGGER feed_search_update AFTER UPDATE OF entry ON feed_entries BEGIN
    DELETE FROM feed_search WHERE rowid = old.rowid;
    INSERT INTO feed_search (rowid, text)
    SELECT rowid, text FROM feed_message_text WHERE rowid = new.rowid;
END;
",
    search_delete_trigger!()
);

const TRIGRAM: usize = 3;

const DROP_CONNECTION_NOTICES: &str = "DELETE FROM feed_entries
    WHERE json_valid(entry)
      AND json_extract(entry, '$.kind') = 'event'
      AND json_extract(entry, '$.notice_type')
          IN ('chat_connected', 'chat_disconnected', 'chat_connect_failed');";

#[derive(Deserialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct LogEntry {
    pub id: String,
    pub timestamp: u64,
    pub entry: String,
}

#[derive(Deserialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct AppendParams {
    pub broadcaster_id: UserId,
    pub entries: Vec<LogEntry>,
}

#[derive(Deserialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct RemoveParams {
    pub broadcaster_id: UserId,
    pub id: String,
}

#[derive(Deserialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub enum Side {
    Before,
    After,
}

#[derive(Deserialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct Cursor {
    pub side: Side,
    pub id: String,
    pub timestamp: u64,
}

#[derive(Deserialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct PageParams {
    pub broadcaster_id: UserId,
    pub cursor: Cursor,
    pub limit: usize,
}

#[derive(Deserialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct AroundParams {
    pub broadcaster_id: UserId,
    pub id: String,
    pub limit: usize,
}

#[derive(Deserialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct FeedlogSearchParams {
    pub query: String,
    #[serde(default)]
    pub broadcaster_id: Option<UserId>,
    pub limit: usize,
}

#[derive(Serialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct FeedlogHit {
    pub broadcaster_id: String,
    pub entry: String,
}

fn phrase(query: &str) -> String {
    format!("\"{}\"", query.replace('"', "\"\""))
}

pub fn search(db: &Connection, params: FeedlogSearchParams) -> Result<Vec<FeedlogHit>> {
    let query = params.query.trim().to_lowercase();
    if query.is_empty() {
        return Ok(Vec::new());
    }
    let (filter, pattern) = if query.chars().count() >= TRIGRAM {
        ("feed_search MATCH ?1", phrase(&query))
    } else {
        register_fold(db)?;
        (
            "fold(feed_search.text) LIKE ?1 ESCAPE '\\'",
            like_pattern(&query),
        )
    };
    let mut statement = db.prepare_cached(&format!(
        "SELECT channel, entry FROM (
            SELECT feed_entries.channel, feed_entries.entry, feed_entries.timestamp, feed_search.rowid AS line
            FROM feed_search JOIN feed_entries ON feed_entries.rowid = feed_search.rowid
            WHERE {filter} AND (?2 IS NULL OR feed_entries.channel = ?2)
            ORDER BY feed_search.rowid DESC
            LIMIT ?3
        ) ORDER BY timestamp DESC, line DESC"
    ))?;
    let channel = params.broadcaster_id.as_ref().map(|id| id.as_str());
    let hits = statement
        .query_map(params![pattern, channel, params.limit], |row| {
            Ok(FeedlogHit {
                broadcaster_id: row.get(0)?,
                entry: row.get(1)?,
            })
        })?
        .collect::<rusqlite::Result<Vec<_>>>()?;
    Ok(hits)
}

fn register_fold(db: &Connection) -> Result<()> {
    db.create_scalar_function(
        "fold",
        1,
        FunctionFlags::SQLITE_UTF8 | FunctionFlags::SQLITE_DETERMINISTIC,
        |ctx| {
            Ok(ctx
                .get::<Option<String>>(0)?
                .map(|text| text.to_lowercase()))
        },
    )?;
    Ok(())
}

#[derive(Deserialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct ChattedParams {
    pub since: u64,
}

#[derive(Debug, PartialEq, Serialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct ChattedChannel {
    pub broadcaster_id: String,
    pub messages: u32,
}

pub fn chatted_channels(
    db: &Connection,
    viewer: &UserId,
    params: ChattedParams,
) -> Result<Vec<ChattedChannel>> {
    let mut statement = db.prepare_cached(
        "SELECT channel, COUNT(*) FROM feed_entries
         WHERE (CASE WHEN json_valid(entry) THEN json_extract(entry, '$.chatter_user_id') END) = ?1
           AND timestamp >= ?2
           AND json_extract(entry, '$.kind') = 'message'
         GROUP BY channel
         ORDER BY COUNT(*) DESC",
    )?;
    let rows = statement
        .query_map(params![viewer.as_str(), params.since], |row| {
            Ok(ChattedChannel {
                broadcaster_id: row.get(0)?,
                messages: row.get(1)?,
            })
        })?
        .collect::<rusqlite::Result<Vec<_>>>()?;
    Ok(rows)
}

pub fn append(db: &mut Connection, params: AppendParams) -> Result<()> {
    let tx = db.transaction()?;
    {
        let mut upsert = tx.prepare_cached(
            "INSERT INTO feed_entries (channel, id, timestamp, entry) VALUES (?1, ?2, ?3, ?4)
             ON CONFLICT (channel, id) DO UPDATE
             SET timestamp = excluded.timestamp, entry = excluded.entry",
        )?;
        for e in &params.entries {
            upsert.execute(params![
                params.broadcaster_id.as_str(),
                e.id,
                e.timestamp,
                e.entry
            ])?;
        }
    }
    tx.commit()?;
    Ok(())
}

pub fn remove(db: &Connection, params: RemoveParams) -> Result<()> {
    db.execute(
        "DELETE FROM feed_entries WHERE channel = ?1 AND id = ?2",
        params![params.broadcaster_id.as_str(), params.id],
    )?;
    Ok(())
}

pub fn page(db: &Connection, params: PageParams) -> Result<Vec<String>> {
    let channel = params.broadcaster_id.as_str();
    let Cursor {
        side,
        id,
        timestamp,
    } = params.cursor;
    let at = position(db, channel, &id)?.unwrap_or(Position {
        timestamp,
        rowid: i64::MAX,
    });
    match side {
        Side::Before => before(db, channel, at, params.limit),
        Side::After => after(db, channel, at, params.limit),
    }
}

pub fn around(db: &Connection, params: AroundParams) -> Result<Option<Vec<String>>> {
    let channel = params.broadcaster_id.as_str();
    let Some(at) = position(db, channel, &params.id)? else {
        return Ok(None);
    };
    let half = params.limit / 2;
    let through = Position {
        rowid: at.rowid + 1,
        ..at
    };
    let mut out = before(db, channel, through, half + 1)?;
    out.extend(after(db, channel, at, half)?);
    Ok(Some(out))
}

#[derive(Clone, Copy)]
struct Position {
    timestamp: u64,
    rowid: i64,
}

fn position(db: &Connection, channel: &str, id: &str) -> Result<Option<Position>> {
    Ok(db
        .query_row(
            "SELECT timestamp, rowid FROM feed_entries WHERE channel = ?1 AND id = ?2",
            params![channel, id],
            |row| {
                Ok(Position {
                    timestamp: row.get(0)?,
                    rowid: row.get(1)?,
                })
            },
        )
        .optional()?)
}

fn before(db: &Connection, channel: &str, at: Position, limit: usize) -> Result<Vec<String>> {
    let mut query = db.prepare_cached(
        "SELECT entry FROM (
            SELECT entry, timestamp, rowid FROM feed_entries
            WHERE channel = ?1 AND (timestamp, rowid) < (?2, ?3)
            ORDER BY timestamp DESC, rowid DESC LIMIT ?4
        ) ORDER BY timestamp, rowid",
    )?;
    let rows = query.query_map(params![channel, at.timestamp, at.rowid, limit], |row| {
        row.get(0)
    })?;
    Ok(rows.collect::<rusqlite::Result<_>>()?)
}

fn after(db: &Connection, channel: &str, at: Position, limit: usize) -> Result<Vec<String>> {
    let mut query = db.prepare_cached(
        "SELECT entry FROM feed_entries
         WHERE channel = ?1 AND (timestamp, rowid) > (?2, ?3)
         ORDER BY timestamp, rowid LIMIT ?4",
    )?;
    let rows = query.query_map(params![channel, at.timestamp, at.rowid, limit], |row| {
        row.get(0)
    })?;
    Ok(rows.collect::<rusqlite::Result<_>>()?)
}

pub fn clear(db: &Connection) -> Result<()> {
    let tx = db.unchecked_transaction()?;
    tx.execute_batch(concat!(
        "DROP TRIGGER feed_search_delete; DROP TABLE feed_search; DELETE FROM feed_entries; ",
        search_table!(),
        search_delete_trigger!()
    ))?;
    tx.commit()?;
    db.execute_batch("PRAGMA incremental_vacuum")?;
    Ok(())
}

pub fn prune(db: &Connection, now_ms: u64, max_bytes: u64) -> Result<()> {
    db.execute(
        "DELETE FROM feed_entries WHERE timestamp < ?1",
        [now_ms.saturating_sub(MAX_AGE_MS)],
    )?;
    while used_bytes(db)? > max_bytes {
        let deleted = db.execute(
            "DELETE FROM feed_entries WHERE rowid IN (
                SELECT rowid FROM feed_entries ORDER BY timestamp
                LIMIT (SELECT count(*) / 50 + 1 FROM feed_entries)
            )",
            [],
        )?;
        if deleted == 0 {
            break;
        }
    }
    db.execute_batch("PRAGMA incremental_vacuum")?;
    Ok(())
}

fn used_bytes(db: &Connection) -> Result<u64> {
    let pragma =
        |name: &str| -> Result<u64> { Ok(db.pragma_query_value(None, name, |row| row.get(0))?) };
    Ok((pragma("page_count")? - pragma("freelist_count")?) * pragma("page_size")?)
}

pub fn spawn_pruning(app: tauri::AppHandle) {
    tauri::async_runtime::spawn(async move {
        loop {
            let pruned = crate::platform::blocking::run(app.clone(), |app| {
                let dbs = app.state::<Databases>();
                for account in dbs.accounts()? {
                    if let Err(e) = dbs.with(&account, |db| prune(db, unix_ms(), MAX_BYTES)) {
                        log::warn!("feed log prune for {account} failed: {e}");
                    }
                }
                Ok(())
            })
            .await;
            if let Err(e) = pruned.and_then(|r: Result<()>| r) {
                log::warn!("feed log prune failed: {e}");
            }
            tokio::time::sleep(PRUNE_EVERY).await;
        }
    });
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::platform::db::in_memory;

    fn entry(id: &str, timestamp: u64, text: &str) -> LogEntry {
        LogEntry {
            id: id.into(),
            timestamp,
            entry: text.into(),
        }
    }

    fn log(entries: Vec<LogEntry>) -> Connection {
        let mut db = in_memory(&[SCHEMA]);
        append(
            &mut db,
            AppendParams {
                broadcaster_id: "c".into(),
                entries,
            },
        )
        .unwrap();
        db
    }

    #[test]
    fn chatted_channels_counts_only_my_messages_since_the_start() {
        let mine = |id: &str, ts: u64| {
            entry(
                id,
                ts,
                r#"{"kind":"message","chatter_user_id":"me","fragments":[]}"#,
            )
        };
        let db = log(vec![
            mine("a", 50),
            entry(
                "d",
                170,
                r#"{"kind":"message","chatter_user_id":"other","fragments":[]}"#,
            ),
            entry("e", 180, r#"{"kind":"event","notice_type":"raid"}"#),
            mine("f", 5),
        ]);
        let chatted = |since| chatted_channels(&db, &"me".into(), ChattedParams { since }).unwrap();
        assert_eq!(
            chatted(10),
            vec![ChattedChannel {
                broadcaster_id: "c".into(),
                messages: 1,
            }]
        );
        assert!(chatted(100).is_empty());
    }

    #[test]
    fn chatted_channels_read_only_my_lines_through_the_author_index() {
        let db = log(Vec::new());
        let plan: String = db
            .query_row(
                "EXPLAIN QUERY PLAN SELECT channel FROM feed_entries
                 WHERE (CASE WHEN json_valid(entry) THEN json_extract(entry, '$.chatter_user_id') END) = 'me'
                   AND timestamp >= 0",
                [],
                |row| row.get(3),
            )
            .unwrap();
        assert!(plan.contains("feed_entries_by_author"), "{plan}");
    }

    #[test]
    fn a_damaged_line_does_not_break_the_author_index() {
        let db = log(vec![entry("x", 1, "not json")]);
        let rows = chatted_channels(&db, &"me".into(), ChattedParams { since: 0 }).unwrap();
        assert!(rows.is_empty());
    }

    #[test]
    fn search_finds_messages_by_text_or_chatter_newest_first() {
        let message = |id: &str, ts: u64, login: &str, text: &str| {
            entry(
                id,
                ts,
                &format!(
                    r#"{{"kind":"message","message_id":"{id}","timestamp":{ts},"chatter_login":"{login}","chatter_name":"{login}","fragments":[{{"type":"text","text":"{text}"}}]}}"#
                ),
            )
        };
        let mut db = log(vec![
            message("a", 1, "viewer1", "good game"),
            message("b", 2, "viewer2", "100% sure"),
            message("c", 3, "gamer", "hello"),
            message("e", 5, "Äiti", "Привет KAIKKI"),
            entry("d", 4, r#"{"kind":"event","text":"game"}"#),
        ]);
        append(
            &mut db,
            AppendParams {
                broadcaster_id: "other".into(),
                entries: vec![message("f", 6, "elsewhere", "good game")],
            },
        )
        .unwrap();
        let ids_in = |query: &str, broadcaster_id: Option<&str>| {
            search(
                &db,
                FeedlogSearchParams {
                    query: query.into(),
                    broadcaster_id: broadcaster_id.map(Into::into),
                    limit: 10,
                },
            )
            .unwrap()
            .into_iter()
            .map(|hit| {
                serde_json::from_str::<serde_json::Value>(&hit.entry).unwrap()["message_id"]
                    .as_str()
                    .unwrap()
                    .to_string()
            })
            .collect::<Vec<_>>()
        };
        let ids = |query: &str| ids_in(query, Some("c"));
        assert_eq!(ids("game"), ["c", "a"]);
        assert_eq!(ids_in("good game", None), ["f", "a"]);
        assert_eq!(ids_in("good game", Some("other")), ["f"]);
        assert_eq!(ids("100%"), ["b"]);
        assert_eq!(ids("  "), Vec::<String>::new());
        assert_eq!(ids("äiti"), ["e"]);
        assert_eq!(ids("привет"), ["e"]);
        assert_eq!(ids("Kaikki"), ["e"]);
        assert_eq!(ids("go"), ["a"]);
        assert_eq!(ids("0%"), ["b"]);
    }

    #[test]
    fn search_follows_rewritten_and_removed_lines() {
        let message = |text: &str| {
            entry(
                "a",
                1,
                &format!(
                    r#"{{"kind":"message","chatter_login":"v","fragments":[{{"text":"{text}"}}]}}"#
                ),
            )
        };
        let mut db = log(vec![message("first words")]);
        let found = |db: &Connection, query: &str| {
            search(
                db,
                FeedlogSearchParams {
                    query: query.into(),
                    broadcaster_id: None,
                    limit: 10,
                },
            )
            .unwrap()
            .len()
        };
        append(
            &mut db,
            AppendParams {
                broadcaster_id: "c".into(),
                entries: vec![message("second words")],
            },
        )
        .unwrap();
        assert_eq!(found(&db, "first"), 0);
        assert_eq!(found(&db, "second"), 1);
        remove(
            &db,
            RemoveParams {
                broadcaster_id: "c".into(),
                id: "a".into(),
            },
        )
        .unwrap();
        assert_eq!(found(&db, "second"), 0);
        append(
            &mut db,
            AppendParams {
                broadcaster_id: "c".into(),
                entries: vec![message("second words")],
            },
        )
        .unwrap();
        clear(&db).unwrap();
        assert_eq!(found(&db, "second"), 0);
        append(
            &mut db,
            AppendParams {
                broadcaster_id: "c".into(),
                entries: vec![message("third words")],
            },
        )
        .unwrap();
        assert_eq!(found(&db, "third"), 1);
        db.execute("DELETE FROM feed_entries", []).unwrap();
        assert_eq!(found(&db, "third"), 0);
    }

    #[test]
    fn connection_notices_are_dropped_from_old_logs() {
        let notice = |id: &str, kind: &str| {
            entry(
                id,
                1,
                &format!(r#"{{"kind":"event","notice_type":"{kind}"}}"#),
            )
        };
        let db = log(vec![
            notice("a", "chat_connected"),
            notice("b", "chat_disconnected"),
            notice("c", "chat_connect_failed"),
            notice("d", "follow"),
            entry(
                "e",
                1,
                r#"{"kind":"message","notice_type":"chat_connected"}"#,
            ),
            entry("f", 1, "not json"),
        ]);
        db.execute_batch(DROP_CONNECTION_NOTICES).unwrap();
        let mut kept = db
            .prepare("SELECT id FROM feed_entries ORDER BY id")
            .unwrap()
            .query_map([], |row| row.get::<_, String>(0))
            .unwrap()
            .collect::<std::result::Result<Vec<_>, _>>()
            .unwrap();
        kept.sort();
        assert_eq!(kept, ["d", "e", "f"]);
    }

    fn page_of(db: &Connection, side: Side, id: &str, timestamp: u64, limit: usize) -> Vec<String> {
        let cursor = Cursor {
            side,
            id: id.into(),
            timestamp,
        };
        page(
            db,
            PageParams {
                broadcaster_id: "c".into(),
                cursor,
                limit,
            },
        )
        .unwrap()
    }

    fn around_of(db: &Connection, id: &str, limit: usize) -> Option<Vec<String>> {
        around(
            db,
            AroundParams {
                broadcaster_id: "c".into(),
                id: id.into(),
                limit,
            },
        )
        .unwrap()
    }

    #[test]
    fn writing_an_entry_again_keeps_its_latest_state() {
        let db = log(vec![
            entry("a", 1, "old"),
            entry("b", 2, "b"),
            entry("a", 1, "new"),
        ]);
        assert_eq!(page_of(&db, Side::After, "start", 0, 10), ["new", "b"]);
    }

    #[test]
    fn pages_take_the_nearest_entries_on_their_side() {
        let db = log((1..=6)
            .map(|t| entry(&t.to_string(), t, &t.to_string()))
            .collect());
        assert_eq!(page_of(&db, Side::Before, "5", 5, 2), ["3", "4"]);
        assert_eq!(page_of(&db, Side::After, "2", 2, 2), ["3", "4"]);
        assert!(page_of(&db, Side::Before, "1", 1, 2).is_empty());
    }

    fn one_moment() -> Connection {
        log(vec![
            entry("a", 1, "a"),
            entry("b", 2, "b"),
            entry("c", 2, "c"),
            entry("d", 2, "d"),
            entry("e", 2, "e"),
            entry("f", 3, "f"),
        ])
    }

    #[test]
    fn entries_of_one_moment_page_in_logged_order_without_gaps() {
        let db = one_moment();
        assert_eq!(page_of(&db, Side::Before, "d", 2, 2), ["b", "c"]);
        assert_eq!(page_of(&db, Side::After, "b", 2, 2), ["c", "d"]);
        let mut back = vec!["f".to_string()];
        while let Some(first) = back.first().cloned() {
            let older = page_of(&db, Side::Before, &first, 0, 1);
            if older.is_empty() {
                break;
            }
            back.splice(0..0, older);
        }
        assert_eq!(back, ["a", "b", "c", "d", "e", "f"]);
    }

    #[test]
    fn an_entry_the_log_lacks_is_placed_last_at_its_moment() {
        let db = one_moment();
        assert_eq!(page_of(&db, Side::Before, "x", 2, 2), ["d", "e"]);
        assert_eq!(page_of(&db, Side::After, "x", 2, 2), ["f"]);
    }

    #[test]
    fn around_finds_an_entry_by_id_alone() {
        let db = log((1..=9)
            .map(|t| entry(&t.to_string(), t, &t.to_string()))
            .collect());
        assert_eq!(around_of(&db, "5", 4).unwrap(), ["3", "4", "5", "6", "7"]);
        assert!(around_of(&db, "x", 4).is_none());
    }

    #[test]
    fn around_keeps_the_entry_among_others_of_its_moment() {
        let db = log(('a'..='i')
            .map(|c| entry(&c.to_string(), 1, &c.to_string()))
            .collect());
        assert_eq!(around_of(&db, "e", 4).unwrap(), ["c", "d", "e", "f", "g"]);
    }

    #[test]
    fn clearing_lets_every_entry_go() {
        let db = one_moment();
        clear(&db).unwrap();
        assert!(page_of(&db, Side::After, "start", 0, 10).is_empty());
    }

    #[test]
    fn pruning_drops_expired_entries_then_the_oldest_until_under_the_cap() {
        let now = MAX_AGE_MS + 100;
        let big = "x".repeat(4096);
        let db = log([entry("expired", 1, "e")]
            .into_iter()
            .chain((0..50).map(|i| entry(&format!("k{i}"), 100 + i, &big)))
            .collect());
        prune(&db, now, 64 * 1024).unwrap();
        let left = page_of(&db, Side::After, "start", 0, 100);
        assert!(!left.contains(&"e".to_string()));
        assert!(!left.is_empty() && left.len() < 50);
        assert!(used_bytes(&db).unwrap() <= 64 * 1024);
    }
}
