use crate::twitch::users::dto::UserRef;
use serde::Serialize;

#[derive(Debug, Clone, Serialize, specta::Type)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum FollowState {
    Following,
    Unfollowed { after: u64, before: u64 },
}

#[derive(Debug, Clone, Serialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct SavedFollower {
    pub user: UserRef,
    pub followed_at: u64,
    pub first_followed_at: u64,
    pub state: FollowState,
}

#[derive(Debug, Clone, Serialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct FollowerCounts {
    pub following: u32,
    pub unfollowed: u32,
}

#[derive(Debug, Clone, Serialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct FollowerChanges {
    pub joined: u32,
    pub left: u32,
}

#[derive(Debug, Clone, Serialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct SavedFollowersPage {
    pub followers: Vec<SavedFollower>,
    pub more: bool,
    pub counts: FollowerCounts,
    pub saved_at: Option<u64>,
    pub changes: Option<FollowerChanges>,
}

#[derive(Debug, Clone, Serialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct FetchedPage {
    pub fetched: u32,
    pub total: u32,
    pub cursor: Option<String>,
}
