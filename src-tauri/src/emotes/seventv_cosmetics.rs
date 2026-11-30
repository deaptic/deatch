use serde::Deserialize;
use serde_json::Value;

use super::events::{
    SevenTvCosmetic, SevenTvCosmeticCreated, SevenTvEntitlement, SevenTvEntitlementKind,
    SevenTvPaint,
};
use crate::twitch::client::ids::UserId;

#[derive(Deserialize)]
struct Body<T> {
    object: T,
}

#[derive(Deserialize)]
#[serde(tag = "kind", content = "data", rename_all = "UPPERCASE")]
enum Cosmetic {
    Badge(Badge),
    Paint(Paint),
    #[serde(other)]
    Other,
}

#[derive(Deserialize)]
struct Badge {
    id: String,
    tooltip: String,
    host: Host,
}

#[derive(Deserialize)]
struct Host {
    url: String,
    #[serde(default)]
    files: Vec<File>,
}

#[derive(Deserialize)]
struct File {
    name: String,
}

#[derive(Deserialize)]
struct Paint {
    id: String,
    #[serde(default)]
    gradients: Vec<Layer>,
    #[serde(flatten)]
    base: Layer,
    #[serde(default)]
    shadows: Vec<Shadow>,
}

#[derive(Deserialize, Default)]
struct Layer {
    #[serde(default)]
    function: Option<String>,
    #[serde(default)]
    stops: Vec<Stop>,
    #[serde(default)]
    angle: Option<f64>,
    #[serde(default)]
    shape: Option<String>,
    #[serde(default)]
    repeat: bool,
    #[serde(default)]
    image_url: Option<String>,
    #[serde(default)]
    at: Option<[f64; 2]>,
    #[serde(default)]
    size: Option<[f64; 2]>,
    #[serde(default)]
    canvas_repeat: Option<String>,
}

#[derive(Deserialize)]
struct Stop {
    at: f64,
    color: i64,
}

#[derive(Deserialize)]
struct Shadow {
    x_offset: f64,
    y_offset: f64,
    radius: f64,
    color: i64,
}

fn rgba(color: i64) -> String {
    let [r, g, b, a] = (color as u32).to_be_bytes();
    format!("rgba({r}, {g}, {b}, {:.3})", f64::from(a) / 255.0)
}

fn safe_image(url: &str) -> Option<&str> {
    let path = url.strip_prefix("https://cdn.7tv.app/")?;
    path.chars()
        .all(|c| c.is_ascii_alphanumeric() || "/._-".contains(c))
        .then_some(url)
}

fn image_css(layer: &Layer) -> Option<String> {
    let stops = || {
        layer
            .stops
            .iter()
            .map(|s| format!("{} {}%", rgba(s.color), s.at * 100.0))
    };
    let repeat = if layer.repeat { "repeating-" } else { "" };
    let (function, first) = match layer.function.as_deref()? {
        "URL" => {
            return Some(format!(
                "url(\"{}\")",
                safe_image(layer.image_url.as_deref()?)?
            ))
        }
        "LINEAR_GRADIENT" => (
            "linear-gradient",
            Some(format!("{}deg", layer.angle.unwrap_or(0.0))),
        ),
        "RADIAL_GRADIENT" => {
            let shape = match layer.shape.as_deref() {
                Some("ellipse") => "ellipse",
                _ => "circle",
            };
            ("radial-gradient", Some(shape.to_string()))
        }
        "CONIC_GRADIENT" => ("conic-gradient", None),
        _ => return None,
    };
    if layer.stops.is_empty() {
        return None;
    }
    let args: Vec<String> = first.into_iter().chain(stops()).collect();
    Some(format!("{repeat}{function}({})", args.join(", ")))
}

struct LayerCss {
    image: String,
    position: String,
    size: String,
    repeat: &'static str,
}

const CANVAS_REPEATS: [&str; 6] = [
    "no-repeat",
    "repeat",
    "repeat-x",
    "repeat-y",
    "round",
    "space",
];

fn percent_pair(pair: [f64; 2]) -> String {
    format!("{}% {}%", pair[0] * 100.0, pair[1] * 100.0)
}

fn layer_css(layer: &Layer) -> Option<LayerCss> {
    Some(LayerCss {
        image: image_css(layer)?,
        position: layer.at.map_or_else(|| "0% 0%".into(), percent_pair),
        size: layer.size.map_or_else(|| "100% 100%".into(), percent_pair),
        repeat: CANVAS_REPEATS
            .into_iter()
            .find(|r| layer.canvas_repeat.as_deref() == Some(r))
            .unwrap_or("repeat"),
    })
}

fn paint_css(paint: &Paint) -> Option<SevenTvPaint> {
    let layers: Vec<LayerCss> = if paint.gradients.is_empty() {
        layer_css(&paint.base).into_iter().collect()
    } else {
        paint.gradients.iter().filter_map(layer_css).collect()
    };
    if layers.is_empty() {
        return None;
    }
    let list =
        |part: fn(&LayerCss) -> String| layers.iter().map(part).collect::<Vec<_>>().join(", ");
    let shadow = paint.shadows.first().map(|s| {
        format!(
            "drop-shadow({}px {}px {}px {})",
            s.x_offset,
            s.y_offset,
            s.radius,
            rgba(s.color)
        )
    });
    Some(SevenTvPaint {
        background: list(|l| l.image.clone()),
        position: list(|l| l.position.clone()),
        size: list(|l| l.size.clone()),
        repeat: list(|l| l.repeat.to_string()),
        shadow,
    })
}

#[derive(Deserialize)]
struct Entitlement {
    kind: String,
    ref_id: String,
    user: EntitledUser,
}

#[derive(Deserialize)]
struct EntitledUser {
    #[serde(default)]
    connections: Vec<Connection>,
}

#[derive(Deserialize)]
struct Connection {
    id: UserId,
    platform: String,
}

const PREFERRED_FILE: &str = "2x.webp";

fn image_url(host: &Host) -> Option<String> {
    let file = host
        .files
        .iter()
        .find(|f| f.name == PREFERRED_FILE)
        .or(host.files.first())?;
    Some(format!("https:{}/{}", host.url, file.name))
}

pub(super) fn cosmetic(body: Value) -> Option<SevenTvCosmeticCreated> {
    let Body { object } = serde_json::from_value::<Body<Cosmetic>>(body).ok()?;
    let cosmetic = match object {
        Cosmetic::Badge(badge) => SevenTvCosmetic::Badge {
            url: image_url(&badge.host)?,
            id: badge.id,
            title: badge.tooltip,
        },
        Cosmetic::Paint(paint) => {
            let style = paint_css(&paint)?;
            SevenTvCosmetic::Paint {
                id: paint.id,
                style,
            }
        }
        Cosmetic::Other => return None,
    };
    Some(SevenTvCosmeticCreated { cosmetic })
}

pub(super) fn entitlement(body: Value, granted: bool) -> Option<SevenTvEntitlement> {
    let Body { object } = serde_json::from_value::<Body<Entitlement>>(body).ok()?;
    let kind = match object.kind.as_str() {
        "BADGE" => SevenTvEntitlementKind::Badge,
        "PAINT" => SevenTvEntitlementKind::Paint,
        "EMOTE_SET" => SevenTvEntitlementKind::EmoteSet,
        _ => return None,
    };
    let user_id = object
        .user
        .connections
        .into_iter()
        .find(|c| c.platform == "TWITCH")?
        .id;
    Some(SevenTvEntitlement {
        user_id,
        kind,
        ref_id: object.ref_id,
        granted,
    })
}

#[cfg(test)]
mod tests {
    use super::{cosmetic, entitlement};
    use serde_json::json;

    #[test]
    fn reads_a_badge_with_its_tooltip_and_image() {
        let body = json!({ "object": { "kind": "BADGE", "data": {
            "id": "b1",
            "tooltip": "7TV Subscriber",
            "host": { "url": "//cdn.7tv.app/badge/b1", "files": [{ "name": "1x.webp" }, { "name": "2x.webp" }] },
        } } });
        assert_eq!(
            serde_json::to_value(cosmetic(body).unwrap()).unwrap(),
            json!({ "cosmetic": {
                "kind": "badge",
                "id": "b1",
                "title": "7TV Subscriber",
                "url": "https://cdn.7tv.app/badge/b1/2x.webp",
            } })
        );
        let avatar = json!({ "object": { "kind": "AVATAR", "data": {} } });
        assert!(cosmetic(avatar).is_none());
    }

    #[test]
    fn reads_who_was_given_a_badge_by_their_twitch_id() {
        let body = json!({ "object": {
            "kind": "BADGE",
            "ref_id": "b1",
            "user": { "connections": [
                { "id": "8928844", "platform": "KICK" },
                { "id": "76928237", "platform": "TWITCH" },
            ] },
        } });
        assert_eq!(
            serde_json::to_value(entitlement(body, true).unwrap()).unwrap(),
            json!({ "userId": "76928237", "kind": "badge", "refId": "b1", "granted": true })
        );
        let set = json!({ "object": {
            "kind": "EMOTE_SET",
            "ref_id": "s1",
            "user": { "connections": [{ "id": "36175310", "platform": "TWITCH" }] },
        } });
        assert_eq!(
            serde_json::to_value(entitlement(set, true).unwrap()).unwrap()["kind"],
            json!("emoteSet")
        );
        let kick_only = json!({ "object": {
            "kind": "BADGE",
            "ref_id": "b1",
            "user": { "connections": [{ "id": "1", "platform": "KICK" }] },
        } });
        assert!(entitlement(kick_only, true).is_none());
    }

    fn paint(data: serde_json::Value) -> Option<serde_json::Value> {
        let body = json!({ "object": { "kind": "PAINT", "data": data } });
        cosmetic(body).map(|c| serde_json::to_value(c.cosmetic).unwrap())
    }

    #[test]
    fn turns_an_image_paint_into_css_with_its_first_shadow() {
        let css = paint(json!({
            "id": "p1",
            "gradients": [],
            "function": "URL",
            "image_url": "https://cdn.7tv.app/paint/p1/layer/l1/1x.webp",
            "stops": [],
            "shadows": [
                { "x_offset": 1, "y_offset": 1, "radius": 0, "color": 587221759 },
                { "x_offset": 0, "y_offset": 0, "radius": 3, "color": 1375763967 },
            ],
        }));
        assert_eq!(
            css,
            Some(json!({
                "kind": "paint",
                "id": "p1",
                "style": {
                    "background": "url(\"https://cdn.7tv.app/paint/p1/layer/l1/1x.webp\")",
                    "position": "0% 0%",
                    "size": "100% 100%",
                    "repeat": "repeat",
                    "shadow": "drop-shadow(1px 1px 0px rgba(35, 0, 74, 1.000))",
                },
            }))
        );
    }

    #[test]
    fn turns_gradient_layers_into_css() {
        let css = paint(json!({
            "id": "p2",
            "gradients": [{
                "function": "LINEAR_GRADIENT",
                "angle": 90,
                "repeat": true,
                "stops": [{ "at": 0, "color": -16776961 }, { "at": 0.5, "color": 16711935 }],
            }],
        }));
        assert_eq!(
            css.unwrap()["style"]["background"],
            json!("repeating-linear-gradient(90deg, rgba(255, 0, 0, 1.000) 0%, rgba(0, 255, 0, 1.000) 50%)")
        );
    }

    #[test]
    fn keeps_each_layer_s_place_size_and_repeat() {
        let css = paint(json!({
            "id": "p3",
            "gradients": [
                { "function": "URL", "image_url": "https://cdn.7tv.app/paint/p3/a.webp", "at": [0.5, 0], "size": [0.25, 1], "canvas_repeat": "repeat-x" },
                { "function": "CONIC_GRADIENT", "stops": [{ "at": 0, "color": 255 }], "canvas_repeat": "sideways" },
            ],
        }))
        .unwrap();
        assert_eq!(css["style"]["position"], json!("50% 0%, 0% 0%"));
        assert_eq!(css["style"]["size"], json!("25% 100%, 100% 100%"));
        assert_eq!(css["style"]["repeat"], json!("repeat-x, repeat"));
    }

    #[test]
    fn refuses_paint_images_from_other_places_or_with_odd_characters() {
        for url in [
            "https://evil.example/x.webp",
            "https://cdn.7tv.app/x\") , url(\"https://evil",
        ] {
            assert!(paint(json!({ "id": "p", "function": "URL", "image_url": url })).is_none());
        }
    }
}
