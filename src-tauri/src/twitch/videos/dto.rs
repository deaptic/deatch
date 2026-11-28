use serde::Serialize;
use twitch_api::helix::videos::get_videos::Video;

#[derive(Debug, Clone, PartialEq, Serialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct LastStream {
    pub started_at: String,
}

impl From<Video> for LastStream {
    fn from(v: Video) -> Self {
        Self {
            started_at: v.created_at.to_string(),
        }
    }
}
