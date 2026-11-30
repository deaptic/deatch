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

pub fn fingerprint(source: &str, message: &str) -> String {
    let mut hash: u64 = 0xcbf2_9ce4_8422_2325;
    for byte in source.bytes().chain([0]).chain(message.bytes()) {
        hash ^= u64::from(byte);
        hash = hash.wrapping_mul(0x0100_0000_01b3);
    }
    format!("{hash:016x}")
}

#[cfg(test)]
mod tests {
    use super::{fingerprint, scrub};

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
    }
}
