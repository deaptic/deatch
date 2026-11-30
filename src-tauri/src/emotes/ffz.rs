use super::dto::{
    EmoteEntry, FfzBadges, FfzBadgesResponse, FfzResponse, FfzRoomBadges, FfzRoomResponse,
};
use crate::platform::error::Result;
use crate::platform::http::{get_json, url};
use crate::twitch::client::ids::UserId;

pub async fn get_global_emotes(http: &reqwest::Client) -> Result<Vec<EmoteEntry>> {
    let response: FfzResponse =
        get_json(http, "https://api.frankerfacez.com/v1/set/global").await?;
    Ok(response.into())
}

pub async fn get_channel_emotes(
    http: &reqwest::Client,
    broadcaster_login: String,
) -> Result<Vec<EmoteEntry>> {
    let response: FfzResponse = get_json(
        http,
        url(
            "https://api.frankerfacez.com/v1/room",
            &[&broadcaster_login],
        )?,
    )
    .await?;
    Ok(response.into())
}

pub async fn get_room_badges(
    http: &reqwest::Client,
    broadcaster_id: UserId,
) -> Result<FfzRoomBadges> {
    let room: FfzRoomResponse = get_json(
        http,
        url(
            "https://api.frankerfacez.com/v1/room/id",
            &[broadcaster_id.as_str()],
        )?,
    )
    .await?;
    Ok(room.into())
}

pub async fn get_badges(http: &reqwest::Client) -> Result<FfzBadges> {
    let response: FfzBadgesResponse =
        get_json(http, "https://api.frankerfacez.com/v1/badges/ids").await?;
    Ok(response.into())
}
