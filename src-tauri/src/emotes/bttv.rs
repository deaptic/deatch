use super::dto::{BttvBadgedUser, BttvChannelResponse, BttvEmote, EmoteEntry, ExternalBadge};
use crate::platform::error::Result;
use crate::platform::http::{get_json, url};
use crate::twitch::client::ids::UserId;

pub async fn get_global_emotes(http: &reqwest::Client) -> Result<Vec<EmoteEntry>> {
    let emotes: Vec<BttvEmote> =
        get_json(http, "https://api.betterttv.net/3/cached/emotes/global").await?;
    Ok(emotes.into_iter().map(BttvEmote::into_global).collect())
}

pub async fn get_channel_emotes(
    http: &reqwest::Client,
    broadcaster_id: UserId,
) -> Result<Vec<EmoteEntry>> {
    let response: BttvChannelResponse = get_json(
        http,
        url(
            "https://api.betterttv.net/3/cached/users/twitch",
            &[broadcaster_id.as_str()],
        )?,
    )
    .await?;
    Ok(response
        .channel_emotes
        .into_iter()
        .chain(response.shared_emotes)
        .map(EmoteEntry::from)
        .collect())
}

pub async fn get_badges(http: &reqwest::Client) -> Result<Vec<ExternalBadge>> {
    let users: Vec<BttvBadgedUser> =
        get_json(http, "https://api.betterttv.net/3/cached/badges/twitch").await?;
    Ok(users.into_iter().map(ExternalBadge::from).collect())
}
