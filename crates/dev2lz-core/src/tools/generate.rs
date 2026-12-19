//! Generators: UUID, NanoID, JWT, hash, password and Lorem Ipsum.

use super::hashing::{digest, hmac_raw, ALGORITHMS};
use super::{tool, Output, Param, Tool};
use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine};
use rand::Rng;
use serde_json::{json, Value};

const G: &str = "generators";

const NANO_ALPHABET: &[u8] = b"useandom-26T198340PX75pxJACKVERYMINDBUSHWOLF_GQZbfghjklqvwyzrict";

fn ok(s: String) -> Result<Output, String> {
    Ok(Output::from(s))
}

pub fn uuids(count: usize) -> Vec<String> {
    (0..count)
        .map(|_| uuid::Uuid::new_v4().to_string())
        .collect()
}

pub fn nanoids(count: usize, size: usize) -> Vec<String> {
    let mut rng = rand::rng();
    (0..count)
        .map(|_| {
            (0..size)
                .map(|_| NANO_ALPHABET[rng.random_range(0..64)] as char)
                .collect()
        })
        .collect()
}

pub fn jwt_encode(payload_json: &str, secret: &str) -> Result<String, String> {
    if secret.len() < 8 {
        return Err("Invalid secret: must be at least 8 characters".into());
    }
    let payload: Value =
        serde_json::from_str(payload_json).map_err(|e| format!("Invalid payload JSON: {e}"))?;
    if !payload.is_object() {
        return Err("Invalid payload: must be a JSON object".into());
    }
    let h = URL_SAFE_NO_PAD.encode(br#"{"alg":"HS256","typ":"JWT"}"#);
    let p = URL_SAFE_NO_PAD.encode(serde_json::to_vec(&payload).map_err(|e| e.to_string())?);
    let sig = hmac_raw("sha256", secret.as_bytes(), format!("{h}.{p}").as_bytes())?;
    Ok(format!("{h}.{p}.{}", URL_SAFE_NO_PAD.encode(sig)))
}

pub fn jwt_decode(token: &str) -> Result<String, String> {
    let token = token.trim();
    if token.is_empty() {
        return Err("Invalid token: must be a non-empty string".into());
    }
    let parts: Vec<&str> = token.split('.').collect();
    if parts.len() != 3 {
        return Err("Invalid JWT token: must have 3 parts separated by dots".into());
    }
    if parts.iter().any(|p| p.is_empty()) {
        return Err("Invalid JWT token: contains empty parts".into());
    }
    let dec = |p: &str, what: &str| -> Result<Value, String> {
        let b = URL_SAFE_NO_PAD
            .decode(p.trim_end_matches('='))
            .map_err(|_| format!("Invalid JWT {what}: not base64url"))?;
        serde_json::from_slice(&b).map_err(|_| format!("Invalid JWT {what}: not JSON"))
    };
    let v = json!({"header": dec(parts[0], "header")?, "payload": dec(parts[1], "payload")?});
    serde_json::to_string_pretty(&v).map_err(|e| e.to_string())
}

pub fn passwords(count: usize, len: usize, upper: bool, nums: bool, syms: bool) -> Vec<String> {
    let mut set = String::from("abcdefghijklmnopqrstuvwxyz");
    if upper {
        set.push_str("ABCDEFGHIJKLMNOPQRSTUVWXYZ");
    }
    if nums {
        set.push_str("0123456789");
    }
    if syms {
        set.push_str("!@#$%^&*()_+-=[]{}|;:,.<>?");
    }
    let chars: Vec<char> = set.chars().collect();
    let mut rng = rand::rng();
    (0..count)
        .map(|_| {
            (0..len)
                .map(|_| chars[rng.random_range(0..chars.len())])
                .collect()
        })
        .collect()
}

const WORDS: &[&str] = &[
    "lorem",
    "ipsum",
    "dolor",
    "sit",
    "amet",
    "consectetur",
    "adipiscing",
    "elit",
    "sed",
    "do",
    "eiusmod",
    "tempor",
    "incididunt",
    "ut",
    "labore",
    "et",
    "dolore",
    "magna",
    "aliqua",
    "enim",
    "ad",
    "minim",
    "veniam",
    "quis",
    "nostrud",
    "exercitation",
    "ullamco",
    "laboris",
    "nisi",
    "aliquip",
    "ex",
    "ea",
    "commodo",
    "consequat",
    "duis",
    "aute",
    "irure",
    "in",
    "reprehenderit",
    "voluptate",
    "velit",
    "esse",
    "cillum",
    "eu",
    "fugiat",
    "nulla",
    "pariatur",
    "excepteur",
    "sint",
    "occaecat",
    "cupidatat",
    "non",
    "proident",
    "sunt",
    "culpa",
    "qui",
    "officia",
    "deserunt",
    "mollit",
    "anim",
    "id",
    "est",
    "laborum",
    "vitae",
    "porta",
    "nibh",
    "tellus",
];

pub fn lorem(paragraphs: usize, words_per: usize) -> String {
    let mut rng = rand::rng();
    let mut out = Vec::new();
    for p in 0..paragraphs {
        let mut words: Vec<String> = Vec::new();
        if p == 0 {
            words.extend(["Lorem", "ipsum", "dolor", "sit", "amet"].map(String::from));
        }
        while words.len() < words_per {
            words.push(WORDS[rng.random_range(0..WORDS.len())].to_string());
        }
        words.truncate(words_per);
        // sentences of 5..=15 words
        let mut sentences = Vec::new();
        let mut i = 0;
        while i < words.len() {
            let n = rng.random_range(5..=15).min(words.len() - i);
            let mut s = words[i..i + n].join(" ");
            if let Some(f) = s.get(0..1) {
                s = f.to_uppercase() + &s[1..];
            }
            sentences.push(s + ".");
            i += n;
        }
        out.push(sentences.join(" "));
    }
    out.join("\n\n")
}

pub fn tools() -> Vec<Tool> {
    vec![
        tool(
            "uuid-generator",
            "UUID Generator",
            G,
            "Generate UUIDs (v4)",
            |i| ok(uuids(i.int("count", 1, 1, 100) as usize).join("\n")),
        )
        .no_input()
        .params(vec![Param::number("count", "How many", 1.0, 1.0, 100.0)]),
        tool(
            "nanoid-generator",
            "NanoID Generator",
            G,
            "Generate NanoIDs",
            |i| {
                ok(nanoids(
                    i.int("count", 1, 1, 100) as usize,
                    i.int("size", 21, 8, 128) as usize,
                )
                .join("\n"))
            },
        )
        .no_input()
        .params(vec![
            Param::number("count", "How many", 1.0, 1.0, 100.0),
            Param::number("size", "Length", 21.0, 8.0, 128.0),
        ]),
        tool(
            "jwt-generator",
            "JWT Generator",
            G,
            "Sign a JSON payload as an HS256 JWT",
            |i| jwt_encode(i.text, &i.str("secret", "")).map(Output::from),
        )
        .mode("json")
        .params(vec![Param::text("secret", "Secret (min 8 chars)", "")]),
        tool(
            "jwt-decoder",
            "JWT Decoder",
            G,
            "Decode a JWT header and payload (no verification)",
            |i| jwt_decode(i.text).map(Output::from),
        ),
        tool(
            "hash-generator",
            "Hash Generator",
            G,
            "Hash text with a chosen algorithm",
            |i| {
                if i.text.trim().is_empty() {
                    return Err(
                        "Input text is required. Please enter the text you want to hash.".into(),
                    );
                }
                digest(
                    &i.str("algorithm", "sha256").to_lowercase(),
                    i.text.trim().as_bytes(),
                )
                .map(Output::from)
            },
        )
        .params(vec![Param::select(
            "algorithm",
            "Algorithm",
            "sha256",
            ALGORITHMS,
        )]),
        tool(
            "password-generator",
            "Password Generator",
            G,
            "Generate secure random passwords",
            |i| {
                ok(passwords(
                    i.int("count", 1, 1, 100) as usize,
                    i.int("length", 16, 4, 256) as usize,
                    i.flag("includeUppercase", true),
                    i.flag("includeNumbers", true),
                    i.flag("includeSymbols", false),
                )
                .join("\n"))
            },
        )
        .no_input()
        .params(vec![
            Param::number("count", "How many", 1.0, 1.0, 100.0),
            Param::number("length", "Length", 16.0, 4.0, 256.0),
            Param::boolean("includeUppercase", "Uppercase (A-Z)", true),
            Param::boolean("includeNumbers", "Numbers (0-9)", true),
            Param::boolean("includeSymbols", "Symbols (!@#$…)", false),
        ]),
        tool(
            "lorem-ipsum",
            "Lorem Ipsum",
            G,
            "Generate placeholder text",
            |i| {
                ok(lorem(
                    i.int("paragraphs", 3, 1, 50) as usize,
                    i.int("wordsPerParagraph", 50, 5, 500) as usize,
                ))
            },
        )
        .no_input()
        .params(vec![
            Param::number("paragraphs", "Paragraphs", 3.0, 1.0, 50.0),
            Param::number("wordsPerParagraph", "Words per paragraph", 50.0, 5.0, 500.0),
        ]),
    ]
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::tools::run;
    use serde_json::Map;

    #[test]
    fn ids() {
        let u = uuids(3);
        assert_eq!(u.len(), 3);
        assert!(u.iter().all(|x| x.len() == 36 && x.as_bytes()[14] == b'4'));
        let n = nanoids(2, 30);
        assert!(n.iter().all(|x| x.len() == 30));
        assert_ne!(n[0], n[1]);
    }

    #[test]
    fn jwt_roundtrip_and_vector() {
        let t = jwt_encode(
            r#"{"sub":"1234567890","name":"John Doe","iat":1516239022}"#,
            "your-256-bit-secret",
        )
        .unwrap();
        let d: Value = serde_json::from_str(&jwt_decode(&t).unwrap()).unwrap();
        assert_eq!(d["header"]["alg"], "HS256");
        assert_eq!(d["payload"]["name"], "John Doe");
        assert!(jwt_encode("{}", "short").is_err());
        assert!(jwt_encode("[1]", "longenough").is_err());
        assert!(jwt_decode("a.b").is_err());
        assert!(jwt_decode("a..c").is_err());
        // well-known jwt.io token (HS256, secret "your-256-bit-secret")
        let known = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c";
        let (head, sig) = known.rsplit_once('.').unwrap();
        let mac = hmac_raw("sha256", b"your-256-bit-secret", head.as_bytes()).unwrap();
        assert_eq!(URL_SAFE_NO_PAD.encode(mac), sig);
    }

    #[test]
    fn passwords_respect_options() {
        let p = passwords(5, 40, false, false, false);
        assert!(p
            .iter()
            .all(|s| s.len() == 40 && s.chars().all(|c| c.is_ascii_lowercase())));
        let p = passwords(1, 200, true, true, true);
        assert!(p[0].chars().any(|c| c.is_ascii_digit()));
    }

    #[test]
    fn lorem_counts() {
        let l = lorem(3, 20);
        assert_eq!(l.split("\n\n").count(), 3);
        assert!(l.starts_with("Lorem ipsum dolor sit amet"));
        for para in l.split("\n\n") {
            assert_eq!(para.split_whitespace().count(), 20);
        }
    }

    #[test]
    fn tools_via_registry() {
        let r = run(
            "uuid-generator",
            "",
            &json!({"count": 4}).as_object().unwrap().clone(),
        )
        .unwrap();
        assert_eq!(r.output.lines().count(), 4);
        let r = run("hash-generator", "hello", &Map::new()).unwrap();
        assert!(r.output.starts_with("2cf24dba"));
        assert!(run("hash-generator", " ", &Map::new()).is_err());
        assert!(run("nope", "", &Map::new()).is_err());
    }
}
