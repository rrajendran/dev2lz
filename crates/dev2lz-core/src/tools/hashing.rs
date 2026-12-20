//! Hash and HMAC tools.

use super::{tool, Input, Output, Param, Tool};
use hmac::{Hmac, KeyInit, Mac};
use md5::Md5;
use sha1::Sha1;
use sha2::{Digest, Sha224, Sha256, Sha384, Sha512};

pub const ALGORITHMS: &[&str] = &["sha256", "sha512", "md5", "sha1", "sha224", "sha384"];

pub fn hex(bytes: &[u8]) -> String {
    bytes.iter().map(|b| format!("{b:02x}")).collect()
}

pub fn digest(algo: &str, data: &[u8]) -> Result<String, String> {
    Ok(match algo {
        "md5" => hex(&Md5::digest(data)),
        "sha1" => hex(&Sha1::digest(data)),
        "sha224" => hex(&Sha224::digest(data)),
        "sha256" => hex(&Sha256::digest(data)),
        "sha384" => hex(&Sha384::digest(data)),
        "sha512" => hex(&Sha512::digest(data)),
        other => return Err(format!("Unsupported algorithm: {other}")),
    })
}

pub fn hmac_raw(algo: &str, key: &[u8], data: &[u8]) -> Result<Vec<u8>, String> {
    macro_rules! mac {
        ($h:ty) => {{
            let mut m = <Hmac<$h> as KeyInit>::new_from_slice(key).map_err(|e| e.to_string())?;
            m.update(data);
            m.finalize().into_bytes().to_vec()
        }};
    }
    Ok(match algo {
        "md5" => mac!(Md5),
        "sha1" => mac!(Sha1),
        "sha224" => mac!(Sha224),
        "sha256" => mac!(Sha256),
        "sha384" => mac!(Sha384),
        "sha512" => mac!(Sha512),
        other => return Err(format!("Unsupported algorithm: {other}")),
    })
}

fn fixed(algo: &'static str) -> impl Fn(&Input) -> Result<Output, String> {
    move |i| digest(algo, i.text.as_bytes()).map(Output::from)
}

pub fn tools() -> Vec<Tool> {
    vec![
        tool(
            "md5",
            "MD5",
            "hashing",
            "MD5 hash (not for security)",
            |i| fixed("md5")(i),
        ),
        tool("sha1", "SHA-1", "hashing", "SHA-1 hash", |i| {
            fixed("sha1")(i)
        }),
        tool("sha256", "SHA-256", "hashing", "SHA-256 hash", |i| {
            fixed("sha256")(i)
        }),
        tool("sha512", "SHA-512", "hashing", "SHA-512 hash", |i| {
            fixed("sha512")(i)
        }),
        tool("hmac", "HMAC", "hashing", "Keyed HMAC (hex)", |i| {
            let key = i.str("key", "");
            if key.is_empty() {
                return Err("Enter a key".into());
            }
            hmac_raw(
                &i.str("algorithm", "sha256"),
                key.as_bytes(),
                i.text.as_bytes(),
            )
            .map(|b| Output::from(hex(&b)))
        })
        .params(vec![
            Param::text("key", "Secret key", ""),
            Param::select("algorithm", "Algorithm", "sha256", ALGORITHMS),
        ]),
    ]
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn known_vectors() {
        assert_eq!(
            digest("md5", b"hello").unwrap(),
            "5d41402abc4b2a76b9719d911017c592"
        );
        assert_eq!(
            digest("sha1", b"hello").unwrap(),
            "aaf4c61ddcc5e8a2dabede0f3b482cd9aea9434d"
        );
        assert_eq!(
            digest("sha256", b"hello").unwrap(),
            "2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824"
        );
        assert!(digest("sha512", b"hello")
            .unwrap()
            .starts_with("9b71d224bd62f378"));
        // RFC 4231 test case 2
        let m = hmac_raw("sha256", b"Jefe", b"what do ya want for nothing?").unwrap();
        assert_eq!(
            hex(&m),
            "5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843"
        );
    }
}
