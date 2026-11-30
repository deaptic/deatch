const MAX_MESSAGE: usize = 300;
const LONG_DIGITS: usize = 4;
const LONG_TOKEN: usize = 20;

fn scrub_word(word: &str) -> String {
    if let Some(rest) = word
        .strip_prefix("https://")
        .or_else(|| word.strip_prefix("http://"))
    {
        let host = rest.split(['/', '?', '#']).next().unwrap_or_default();
        return format!("https://{host}");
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
    let mut open: Option<char> = None;
    for c in message.chars() {
        match open {
            Some(quote) if c == quote => {
                out.push('…');
                out.push(c);
                open = None;
            }
            Some(_) => {}
            None if matches!(c, '"' | '\'' | '`') => {
                out.push(c);
                open = Some(c);
            }
            None => out.push(c),
        }
    }
    if open.is_some() {
        out.push('…');
    }
    out
}

pub fn scrub(message: &str) -> String {
    let cleaned: Vec<String> = without_quotes(message)
        .split_whitespace()
        .map(scrub_word)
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
