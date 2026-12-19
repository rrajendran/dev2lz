//! Base64, URL, HTML and Unicode encoders/decoders.

use super::{tool, Output, Tool};
use base64::{
    alphabet,
    engine::{general_purpose::STANDARD, DecodePaddingMode, GeneralPurpose, GeneralPurposeConfig},
    Engine,
};

const ED: &str = "encoding_and_decoding";

fn ok(s: impl Into<String>) -> Result<Output, String> {
    Ok(Output::from(s.into()))
}

pub fn base64_decode(s: &str) -> Result<String, String> {
    let t: String = s.chars().filter(|c| !c.is_whitespace()).collect();
    if !t
        .chars()
        .all(|c| c.is_ascii_alphanumeric() || "+/=".contains(c))
    {
        return Err("Invalid Base64 string: contains invalid characters".into());
    }
    let lenient = GeneralPurpose::new(
        &alphabet::STANDARD,
        GeneralPurposeConfig::new().with_decode_padding_mode(DecodePaddingMode::Indifferent),
    );
    let bytes = lenient
        .decode(t.trim_end_matches('='))
        .map_err(|e| format!("Invalid Base64: {e}"))?;
    Ok(String::from_utf8_lossy(&bytes).into_owned())
}

/// Equivalent of JavaScript's encodeURIComponent.
pub fn url_encode(s: &str) -> String {
    let mut o = String::new();
    for b in s.bytes() {
        if b.is_ascii_alphanumeric() || b"-_.!~*'()".contains(&b) {
            o.push(b as char);
        } else {
            o.push_str(&format!("%{b:02X}"));
        }
    }
    o
}

pub fn url_decode(s: &str) -> Result<String, String> {
    let b = s.as_bytes();
    let mut out = Vec::with_capacity(b.len());
    let mut i = 0;
    while i < b.len() {
        if b[i] == b'%' {
            let hex = s.get(i + 1..i + 3).ok_or("URI malformed")?;
            out.push(u8::from_str_radix(hex, 16).map_err(|_| "URI malformed".to_string())?);
            i += 3;
        } else {
            out.push(b[i]);
            i += 1;
        }
    }
    String::from_utf8(out).map_err(|_| "URI malformed".to_string())
}

pub fn html_encode(s: &str) -> String {
    let mut o = String::new();
    for c in s.chars() {
        match c {
            '&' => o.push_str("&amp;"),
            '<' => o.push_str("&lt;"),
            '>' => o.push_str("&gt;"),
            '"' => o.push_str("&quot;"),
            '\'' => o.push_str("&#x27;"),
            '`' => o.push_str("&#x60;"),
            c if !c.is_ascii() => o.push_str(&format!("&#x{:X};", c as u32)),
            c => o.push(c),
        }
    }
    o
}

pub fn html_decode(s: &str) -> String {
    let re = regex::Regex::new(r"&(#[xX][0-9a-fA-F]+|#[0-9]+|[A-Za-z][A-Za-z0-9]*);").unwrap();
    re.replace_all(s, |c: &regex::Captures| {
        let e = &c[1];
        let named = match e {
            "amp" => Some('&'),
            "lt" => Some('<'),
            "gt" => Some('>'),
            "quot" => Some('"'),
            "apos" => Some('\''),
            "nbsp" => Some('\u{a0}'),
            "copy" => Some('©'),
            "reg" => Some('®'),
            "hellip" => Some('…'),
            "mdash" => Some('—'),
            "ndash" => Some('–'),
            "euro" => Some('€'),
            "pound" => Some('£'),
            _ => None,
        };
        let ch = named.or_else(|| {
            let code = if let Some(h) = e.strip_prefix("#x").or_else(|| e.strip_prefix("#X")) {
                u32::from_str_radix(h, 16).ok()?
            } else {
                e.strip_prefix('#')?.parse().ok()?
            };
            char::from_u32(code)
        });
        ch.map(String::from).unwrap_or_else(|| c[0].to_string())
    })
    .into_owned()
}

pub fn unicode_escape(s: &str) -> String {
    s.encode_utf16().map(|u| format!("\\u{u:04x}")).collect()
}

pub fn unicode_unescape(s: &str) -> String {
    let re = regex::Regex::new(r"\\u([0-9a-fA-F]{4})").unwrap();
    let mut out = String::new();
    let mut units: Vec<u16> = vec![];
    let mut last = 0;
    let flush = |units: &mut Vec<u16>, out: &mut String| {
        out.push_str(&String::from_utf16_lossy(units));
        units.clear();
    };
    for m in re.captures_iter(s) {
        let whole = m.get(0).unwrap();
        if whole.start() > last {
            flush(&mut units, &mut out);
            out.push_str(&s[last..whole.start()]);
        }
        units.push(u16::from_str_radix(&m[1], 16).unwrap());
        last = whole.end();
    }
    flush(&mut units, &mut out);
    out.push_str(&s[last..]);
    out
}

pub fn tools() -> Vec<Tool> {
    vec![
        tool(
            "base64-encode",
            "Base64 Encode",
            ED,
            "Encode text to Base64",
            |i| ok(STANDARD.encode(i.text.as_bytes())),
        ),
        tool(
            "base64-decode",
            "Base64 Decode",
            ED,
            "Decode Base64 to text",
            |i| base64_decode(i.text).map(Output::from),
        ),
        tool(
            "url-encode",
            "URL Encode",
            ED,
            "Percent-encode (encodeURIComponent)",
            |i| ok(url_encode(i.text)),
        ),
        tool(
            "url-decode",
            "URL Decode",
            ED,
            "Percent-decode (decodeURIComponent)",
            |i| url_decode(i.text).map(Output::from),
        ),
        tool(
            "html-encode",
            "HTML Encode",
            ED,
            "Encode HTML entities",
            |i| ok(html_encode(i.text)),
        ),
        tool(
            "html-decode",
            "HTML Decode",
            ED,
            "Decode HTML entities",
            |i| ok(html_decode(i.text)),
        ),
        tool(
            "unicode-escape",
            "Unicode Escape",
            ED,
            "Escape to \\uXXXX",
            |i| ok(unicode_escape(i.text)),
        ),
        tool(
            "unicode-unescape",
            "Unicode Unescape",
            ED,
            "Unescape \\uXXXX",
            |i| ok(unicode_unescape(i.text)),
        ),
        tool(
            "ascii-to-unicode",
            "ASCII → Unicode",
            ED,
            "Characters to code points",
            |i| {
                ok(i.text
                    .chars()
                    .map(|c| (c as u32).to_string())
                    .collect::<Vec<_>>()
                    .join(" "))
            },
        ),
        tool(
            "unicode-to-ascii",
            "Unicode → ASCII",
            ED,
            "Code points to characters",
            |i| {
                let mut o = String::new();
                for w in i.text.split_whitespace() {
                    let n: u32 = w.parse().map_err(|_| format!("Not a number: {w}"))?;
                    o.push(char::from_u32(n).ok_or(format!("Invalid code point: {n}"))?);
                }
                ok(o)
            },
        ),
    ]
}

#[cfg(test)]
mod tests {
    use crate::tools::run;
    use serde_json::Map;
    fn r(id: &str, t: &str) -> String {
        run(id, t, &Map::new()).unwrap().output
    }
    #[test]
    fn roundtrips() {
        assert_eq!(r("base64-encode", "Hello, World!"), "SGVsbG8sIFdvcmxkIQ==");
        assert_eq!(r("base64-decode", "SGVsbG8sIFdvcmxkIQ=="), "Hello, World!");
        assert_eq!(r("base64-decode", "SGVsbG8"), "Hello");
        assert!(run("base64-decode", "a$b", &Map::new()).is_err());
        assert_eq!(r("url-encode", "a b&c/é"), "a%20b%26c%2F%C3%A9");
        assert_eq!(r("url-decode", "a%20b%26c%2F%C3%A9"), "a b&c/é");
        assert!(run("url-decode", "%zz", &Map::new()).is_err());
        assert_eq!(
            r("html-encode", "<a href=\"x\">&</a>"),
            "&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;"
        );
        assert_eq!(
            r("html-decode", "&lt;b&gt; &amp; &#65; &#x42; &bogus;"),
            "<b> & A B &bogus;"
        );
        assert_eq!(r("unicode-escape", "Aé😀"), "\\u0041\\u00e9\\ud83d\\ude00");
        assert_eq!(
            r("unicode-unescape", "\\u0041\\u00e9\\ud83d\\ude00 ok"),
            "Aé😀 ok"
        );
        assert_eq!(r("ascii-to-unicode", "AB"), "65 66");
        assert_eq!(r("unicode-to-ascii", "72 105"), "Hi");
    }
}
