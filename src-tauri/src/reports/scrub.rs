const MAX_MESSAGE: usize = 300;
const LONG_DIGITS: usize = 4;
const LONG_TOKEN: usize = 20;
const PROPERTY_READ: &str = "(reading ";
const COMMAND_PREFIX: &str = "[cmd] ";

#[derive(Clone, Copy, PartialEq, Eq)]
enum Quoted {
    Hidden,
    Kept,
}

fn scrub_word(word: &str) -> String {
    if let Some(start) = word.find("https://").or_else(|| word.find("http://")) {
        let (before, link) = word.split_at(start);
        let rest = link.split_once("://").map_or("", |(_, rest)| rest);
        let host = rest
            .split(['/', '?', '#', ')', '>', '"', '\''])
            .next()
            .unwrap_or_default();
        return format!("{before}https://{host}");
    }
    if word.len() >= LONG_TOKEN
        && word
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || "-_.".contains(c))
    {
        return "*".into();
    }
    let mut out = String::new();
    let mut digits = String::new();
    for c in word.chars().map(Some).chain([None]) {
        if let Some(d) = c.filter(char::is_ascii_digit) {
            digits.push(d);
            continue;
        }
        if digits.len() >= LONG_DIGITS {
            out.push('#');
        } else {
            out.push_str(&digits);
        }
        digits.clear();
        out.extend(c);
    }
    out
}

fn without_quotes(message: &str) -> String {
    let mut out = String::new();
    let mut open: Option<(char, Quoted)> = None;
    let mut previous: Option<char> = None;
    for c in message.chars() {
        match open {
            Some((quote, quoted)) if c == quote => {
                if quoted == Quoted::Hidden {
                    out.push('…');
                }
                out.push(c);
                open = None;
            }
            Some((_, Quoted::Kept)) => out.push(c),
            Some((_, Quoted::Hidden)) => {}
            None if matches!(c, '"' | '\'' | '`')
                && !previous.is_some_and(char::is_alphanumeric) =>
            {
                let quoted = if out.ends_with(PROPERTY_READ) {
                    Quoted::Kept
                } else {
                    Quoted::Hidden
                };
                out.push(c);
                open = Some((c, quoted));
            }
            None => out.push(c),
        }
        previous = Some(c);
    }
    if matches!(open, Some((_, Quoted::Hidden))) {
        out.push('…');
    }
    out
}

pub fn scrub(message: &str) -> String {
    let (command, rest) = message
        .strip_prefix(COMMAND_PREFIX)
        .and_then(|rest| rest.split_once(' '))
        .map_or((None, message), |(name, rest)| (Some(name), rest));
    let cleaned: Vec<String> = command
        .map(|name| format!("{COMMAND_PREFIX}{name}"))
        .into_iter()
        .chain(without_quotes(rest).split_whitespace().map(scrub_word))
        .collect();
    cleaned.join(" ").chars().take(MAX_MESSAGE).collect()
}

pub fn location(file: &str, line: u32) -> String {
    let path = file.replace('\\', "/");
    let ours = path
        .rsplit_once("src/")
        .map(|(_, rest)| format!("src/{rest}"));
    let name = ours.unwrap_or_else(|| path.rsplit('/').next().unwrap_or_default().to_string());
    format!("{name}:{line}")
}

pub fn without_log_prefix(line: &str, level: log::Level) -> String {
    let marker = format!("[{level}] ");
    line.split_once(&marker)
        .map_or(line, |(_, message)| message)
        .to_string()
}

pub const WEBVIEW: &str = "webview";

pub fn source(target: &str) -> String {
    if target.starts_with(WEBVIEW) {
        WEBVIEW.into()
    } else {
        target.to_string()
    }
}

pub fn is_page(page: &str) -> bool {
    (1..=40).contains(&page.len())
        && page
            .chars()
            .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || "/-".contains(c))
}

fn without_numbers(text: &str) -> Vec<u8> {
    let mut out: Vec<u8> = Vec::with_capacity(text.len());
    for byte in text.bytes() {
        if !byte.is_ascii_digit() {
            out.push(byte);
        } else if out.last() != Some(&b'#') {
            out.push(b'#');
        }
    }
    out
}

pub fn fingerprint(source: &str, message: &str) -> String {
    let mut hash: u64 = 0xcbf2_9ce4_8422_2325;
    let place = without_numbers(source);
    let message = without_numbers(message);
    for byte in place.into_iter().chain([0]).chain(message) {
        hash ^= u64::from(byte);
        hash = hash.wrapping_mul(0x0100_0000_01b3);
    }
    format!("{hash:016x}")
}

#[cfg(test)]
mod tests {
    use super::{fingerprint, is_page, location, scrub, source, without_log_prefix};

    #[test]
    fn keeps_the_shape_of_an_error_but_not_its_details() {
        assert_eq!(
            scrub(
                r#"send to "viewer1" failed: https://api.twitch.tv/helix/chat?broadcaster_id=123456 status 404"#
            ),
            r#"send to "…" failed: https://api.twitch.tv status 404"#
        );
        assert_eq!(
            scrub("token oauth_abcdefghijklmnopqrstuvwxyz rejected"),
            "token * rejected"
        );
        assert_eq!(scrub("user 98765432 left"), "user # left");
        assert_eq!(
            scrub(
                "error sending request for url (https://api.twitch.tv/helix/users?login=viewer1)"
            ),
            "error sending request for url (https://api.twitch.tv"
        );
    }

    #[test]
    fn apostrophes_and_property_names_stay_readable() {
        assert_eq!(
            scrub("found in the request's OAuth token. (166 ms)"),
            "found in the request's OAuth token. (166 ms)"
        );
        assert_eq!(
            scrub(r#"can't reach "api" for 'viewer1'"#),
            r#"can't reach "…" for '…'"#
        );
        assert_eq!(
            scrub("Cannot read properties of undefined (reading 'length')"),
            "Cannot read properties of undefined (reading 'length')"
        );
    }

    #[test]
    fn keeps_long_command_names() {
        assert_eq!(
            scrub("[cmd] seventvGetChannelEmotes failed: unreachable: abcdefghijklmnopqrstuvwxyz"),
            "[cmd] seventvGetChannelEmotes failed: unreachable: *"
        );
    }

    #[test]
    fn caps_long_messages() {
        assert_eq!(scrub(&"a ".repeat(500)).chars().count(), 300);
    }

    #[test]
    fn the_same_error_gets_the_same_fingerprint() {
        assert_eq!(
            fingerprint("emotes", "x failed"),
            fingerprint("emotes", "x failed")
        );
        assert_ne!(
            fingerprint("emotes", "x failed"),
            fingerprint("badges", "x failed")
        );
        assert_eq!(
            fingerprint("src/emotes/x.rs:142", "x failed"),
            fingerprint("src/emotes/x.rs:150", "x failed")
        );
        assert_eq!(
            fingerprint(
                "webview",
                r#"[cmd] showTray failed: unknown {"…":"…","…":286}"#
            ),
            fingerprint(
                "webview",
                r#"[cmd] showTray failed: unknown {"…":"…","…":1043}"#
            )
        );
    }

    #[test]
    fn locations_keep_our_path_but_never_a_user_folder() {
        assert_eq!(
            location("src/emotes/bttv_events.rs", 142),
            "src/emotes/bttv_events.rs:142"
        );
        assert_eq!(
            location(
                r"C:\Users\viewer1\.cargo\registry\src\index\hyper-1.0\src\proto\h1.rs",
                9
            ),
            "src/proto/h1.rs:9"
        );
        assert_eq!(location(r"C:\Users\viewer1\thing.rs", 3), "thing.rs:3");
    }

    #[test]
    fn drops_the_log_line_prefix_so_repeats_match() {
        let line = "[2026-11-30][17:18:05][webview::writeLog@http://localhost/#/src/platform/log.ts:3:52][ERROR] [cmd] showTray failed: unknown";
        assert_eq!(
            without_log_prefix(line, log::Level::Error),
            "[cmd] showTray failed: unknown"
        );
        assert_eq!(without_log_prefix("plain", log::Level::Error), "plain");
        assert_eq!(
            source("webview::writeLog@http://localhost/x.ts:3"),
            "webview"
        );
        assert_eq!(source("deatch::emotes"), "deatch::emotes");
    }

    #[test]
    fn only_plain_page_names_pass() {
        assert!(is_page("settings/widgets"));
        assert!(!is_page("Settings"));
        assert!(!is_page("x?token=1"));
        assert!(!is_page(""));
    }
}
