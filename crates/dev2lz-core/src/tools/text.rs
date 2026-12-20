//! Case, whitespace, character, cleanup, search/replace, numeric and escaping tools.

use super::words::{capitalize, preserve_whitespace, split_words};
use super::{tool, Output, Param, Tool};
use regex::{Regex, RegexBuilder};
use unicode_normalization::UnicodeNormalization;

type R = Result<Output, String>;

fn ok(s: impl Into<String>) -> R {
    Ok(Output::from(s.into()))
}

const CC: &str = "case_conversion";
const WS: &str = "whitespace";
const CT: &str = "character_transformations";
const CS: &str = "cleanup_and_sanitization";
const SR: &str = "search_and_replace";
const TN: &str = "text_numeric";
const ES: &str = "escaping";

fn join_case(s: &str, sep: &str, f: impl Fn(usize, &str) -> String) -> String {
    preserve_whitespace(s, |t| {
        split_words(t)
            .iter()
            .enumerate()
            .map(|(i, w)| f(i, w))
            .collect::<Vec<_>>()
            .join(sep)
    })
}

fn sentence_case(s: &str) -> String {
    preserve_whitespace(s, |t| {
        let tr = t.trim();
        if tr.is_empty() {
            return t.to_string();
        }
        capitalize(tr)
    })
}

fn capitalized_case(s: &str) -> String {
    s.split('\n')
        .map(|line| {
            let mut found = false;
            line.chars()
                .map(|c| {
                    if c.is_ascii_alphabetic() {
                        if !found {
                            found = true;
                            return c.to_ascii_uppercase();
                        }
                        return c.to_ascii_lowercase();
                    }
                    c
                })
                .collect::<String>()
        })
        .collect::<Vec<_>>()
        .join("\n")
}

pub fn tools() -> Vec<Tool> {
    vec![
        // ---- case conversion
        tool("lowercase", "Lowercase", CC, "Convert to lowercase", |i| {
            ok(i.text.to_lowercase())
        }),
        tool("uppercase", "Uppercase", CC, "Convert to uppercase", |i| {
            ok(i.text.to_uppercase())
        }),
        tool(
            "sentence-case",
            "Sentence case",
            CC,
            "Convert to sentence case",
            |i| ok(sentence_case(i.text)),
        ),
        tool(
            "capitalized-case",
            "Capitalized case",
            CC,
            "Capitalize first letter",
            |i| ok(capitalized_case(i.text)),
        ),
        tool(
            "title-case",
            "Title Case",
            CC,
            "Convert to Title Case",
            |i| ok(join_case(i.text, " ", |_, w| capitalize(w))),
        ),
        tool("camel-case", "camelCase", CC, "Convert to camelCase", |i| {
            ok(join_case(i.text, "", |n, w| {
                if n == 0 {
                    w.to_lowercase()
                } else {
                    capitalize(w)
                }
            }))
        }),
        tool(
            "pascal-case",
            "PascalCase",
            CC,
            "Convert to PascalCase",
            |i| ok(join_case(i.text, "", |_, w| capitalize(w))),
        ),
        tool(
            "snake-case",
            "Snake Case",
            CC,
            "Convert to snake_case",
            |i| ok(join_case(i.text, "_", |_, w| w.to_lowercase())),
        ),
        tool(
            "screaming-snake-case",
            "SCREAMING_SNAKE_CASE",
            CC,
            "Convert to SCREAMING_SNAKE_CASE",
            |i| ok(join_case(i.text, "_", |_, w| w.to_uppercase())),
        ),
        tool(
            "kebab-case",
            "kebab-case",
            CC,
            "Convert to kebab-case",
            |i| ok(join_case(i.text, "-", |_, w| w.to_lowercase())),
        ),
        tool(
            "train-case",
            "Train-Case",
            CC,
            "Convert to Train-Case",
            |i| ok(join_case(i.text, "-", |_, w| capitalize(w))),
        ),
        tool("dot-case", "dot.case", CC, "Convert to dot.case", |i| {
            ok(join_case(i.text, ".", |_, w| w.to_lowercase()))
        }),
        // ---- whitespace
        tool(
            "trim-both",
            "Trim (both sides)",
            WS,
            "Trim whitespace",
            |i| ok(i.text.trim()),
        ),
        tool(
            "trim-start",
            "Trim start",
            WS,
            "Trim leading whitespace",
            |i| ok(i.text.trim_start()),
        ),
        tool(
            "trim-end",
            "Trim end",
            WS,
            "Trim trailing whitespace",
            |i| ok(i.text.trim_end()),
        ),
        tool(
            "normalize-spaces",
            "Normalize spaces",
            WS,
            "Collapse runs of whitespace",
            |i| ok(i.text.split_whitespace().collect::<Vec<_>>().join(" ")),
        ),
        tool(
            "remove-all-spaces",
            "Remove all spaces",
            WS,
            "Remove all whitespace",
            |i| {
                ok(i.text
                    .chars()
                    .filter(|c| !c.is_whitespace())
                    .collect::<String>())
            },
        ),
        tool(
            "tabs-to-spaces",
            "Tabs → spaces",
            WS,
            "Convert tabs to spaces",
            |i| {
                let w = i.int("tabWidth", 2, 1, 16) as usize;
                ok(i.text.replace('\t', &" ".repeat(w)))
            },
        )
        .params(vec![Param::number(
            "tabWidth",
            "Spaces per tab",
            2.0,
            1.0,
            16.0,
        )]),
        tool(
            "spaces-to-tabs",
            "Spaces → tabs",
            WS,
            "Convert runs of spaces to tabs",
            |i| {
                let w = i.int("tabWidth", 2, 1, 16) as usize;
                ok(i.text.replace(&" ".repeat(w), "\t"))
            },
        )
        .params(vec![Param::number(
            "tabWidth",
            "Spaces per tab",
            2.0,
            1.0,
            16.0,
        )]),
        tool(
            "newlines-to-spaces",
            "Newlines → spaces",
            WS,
            "Convert newlines to spaces",
            |i| ok(i.text.replace('\n', " ")),
        ),
        tool(
            "normalize-line-endings",
            "Normalize line endings",
            WS,
            "Convert to LF or CRLF",
            |i| {
                let lf = i.text.replace("\r\n", "\n");
                if i.str("mode", "LF") == "CRLF" {
                    ok(lf.replace('\n', "\r\n"))
                } else {
                    ok(lf)
                }
            },
        )
        .params(vec![Param::select(
            "mode",
            "Line ending",
            "LF",
            &["LF", "CRLF"],
        )]),
        // ---- characters
        tool(
            "reverse-string",
            "Reverse string",
            CT,
            "Reverse the string",
            |i| ok(i.text.chars().rev().collect::<String>()),
        ),
        tool(
            "reverse-words",
            "Reverse words",
            CT,
            "Reverse word order",
            |i| {
                let re = Regex::new(r"\s+|\S+").unwrap();
                let mut parts: Vec<&str> = re.find_iter(i.text).map(|m| m.as_str()).collect();
                parts.reverse();
                ok(parts.concat().trim().to_string())
            },
        ),
        tool(
            "sort-characters",
            "Sort characters",
            CT,
            "Sort characters",
            |i| {
                let mut c: Vec<char> = i.text.chars().collect();
                c.sort_unstable();
                ok(c.into_iter().collect::<String>())
            },
        ),
        tool(
            "remove-duplicate-characters",
            "Remove duplicate characters",
            CT,
            "Keep first occurrence of each character",
            |i| {
                let mut seen = std::collections::HashSet::new();
                ok(i.text
                    .chars()
                    .filter(|c| seen.insert(*c))
                    .collect::<String>())
            },
        ),
        tool(
            "remove-non-alphanumeric",
            "Remove non-alphanumeric",
            CT,
            "Keep letters and digits (A-Z, a-z, 0-9)",
            |i| {
                ok(i.text
                    .chars()
                    .filter(|c| c.is_ascii_alphanumeric())
                    .collect::<String>())
            },
        ),
        tool(
            "keep-only-digits",
            "Keep only digits",
            CT,
            "Keep digits only",
            |i| {
                ok(i.text
                    .chars()
                    .filter(|c| c.is_ascii_digit())
                    .collect::<String>())
            },
        ),
        tool(
            "keep-only-letters",
            "Keep only letters",
            CT,
            "Keep letters only",
            |i| {
                ok(i.text
                    .chars()
                    .filter(|c| c.is_ascii_alphabetic())
                    .collect::<String>())
            },
        ),
        tool(
            "replace-characters",
            "Replace characters",
            CT,
            "Replace every occurrence of a string",
            |i| {
                let find = i.str("find", "");
                if find.is_empty() {
                    return ok(i.text);
                }
                ok(i.text.replace(&find, &i.str("replace", "")))
            },
        )
        .params(vec![
            Param::text("find", "Find", ""),
            Param::text("replace", "Replace with", ""),
        ]),
        tool(
            "character-map-replace",
            "Character map replace",
            CT,
            "Bulk replace using a JSON map",
            |i| {
                let map = i.str("map", "");
                if map.trim().is_empty() {
                    return Err("Map must be a non-empty JSON object, e.g. {\"a\":\"b\"}".into());
                }
                let v: serde_json::Value =
                    serde_json::from_str(&map).map_err(|e| format!("Invalid JSON in map: {e}"))?;
                let obj = v.as_object().ok_or("Map must be a valid JSON object")?;
                let mut out = i.text.to_string();
                for (k, val) in obj {
                    if k.is_empty() {
                        continue;
                    }
                    let rep = val
                        .as_str()
                        .map(str::to_owned)
                        .unwrap_or_else(|| val.to_string());
                    out = out.replace(k.as_str(), &rep);
                }
                ok(out)
            },
        )
        .params(vec![Param::text("map", "JSON map", "{\"a\":\"b\"}")]),
        // ---- cleanup
        tool(
            "remove-punctuation",
            "Remove punctuation",
            CS,
            "Remove ASCII punctuation",
            |i| {
                ok(i.text
                    .chars()
                    .filter(|c| !c.is_ascii_punctuation())
                    .collect::<String>())
            },
        ),
        tool("remove-emojis", "Remove emojis", CS, "Strip emojis", |i| {
            ok(i.text.chars().filter(|c| !is_emoji(*c)).collect::<String>())
        }),
        tool(
            "remove-diacritics",
            "Remove diacritics",
            CS,
            "Remove accents",
            |i| ok(strip_diacritics(i.text)),
        ),
        tool("slugify", "Slugify", CS, "Create a URL-safe slug", |i| {
            let s = strip_diacritics(i.text);
            let kept: String = s
                .chars()
                .filter(|c| c.is_ascii_alphanumeric() || *c == ' ')
                .collect();
            let slug = kept
                .split_whitespace()
                .collect::<Vec<_>>()
                .join("-")
                .to_lowercase();
            ok(slug)
        }),
        // ---- search & replace
        tool(
            "find-replace",
            "Find & replace",
            SR,
            "Replace every occurrence of plain text",
            |i| {
                let find = i.str("find", "");
                if find.is_empty() {
                    return ok(i.text);
                }
                ok(i.text.replace(&find, &i.str("replace", "")))
            },
        )
        .params(vec![
            Param::text("find", "Find", ""),
            Param::text("replace", "Replace with", ""),
        ]),
        tool(
            "regex-replace",
            "Regex replace",
            SR,
            "Replace regex matches ($1 groups supported)",
            |i| {
                let (re, global) = build_regex(&i.str("pattern", ""), &i.str("flags", "g"))?;
                let rep = js_replacement(&i.str("replace", ""));
                ok(if global {
                    re.replace_all(i.text, rep.as_str()).into_owned()
                } else {
                    re.replace(i.text, rep.as_str()).into_owned()
                })
            },
        )
        .params(vec![
            Param::text("pattern", "Pattern", ""),
            Param::text("replace", "Replace with", ""),
            Param::text("flags", "Flags (g i m s)", "g"),
        ]),
        tool(
            "regex-extract",
            "Regex extract matches",
            SR,
            "List regex matches as JSON",
            |i| {
                let (re, global) = build_regex(&i.str("pattern", ""), &i.str("flags", "g"))?;
                let m: Vec<&str> = if global {
                    re.find_iter(i.text).map(|m| m.as_str()).collect()
                } else {
                    re.find(i.text)
                        .map(|m| vec![m.as_str()])
                        .unwrap_or_default()
                };
                ok(serde_json::to_string_pretty(&m).map_err(|e| e.to_string())?)
            },
        )
        .params(vec![
            Param::text("pattern", "Pattern", ""),
            Param::text("flags", "Flags (g i m s)", "g"),
        ]),
        tool(
            "highlight-matches",
            "Highlight matches",
            SR,
            "Wrap matches in <mark> tags",
            |i| {
                let (re, global) = build_regex(&i.str("pattern", ""), &i.str("flags", "g"))?;
                let rep = "<mark>${0}</mark>";
                ok(if global {
                    re.replace_all(i.text, rep).into_owned()
                } else {
                    re.replace(i.text, rep).into_owned()
                })
            },
        )
        .params(vec![
            Param::text("pattern", "Pattern", ""),
            Param::text("flags", "Flags (g i m s)", "g"),
        ]),
        // ---- text / numeric
        tool(
            "string-to-int",
            "String → Integer",
            TN,
            "Parse the first integer",
            |i| {
                let re = Regex::new(r"-?\d+").unwrap();
                ok(re
                    .find(i.text)
                    .map(|m| m.as_str().to_string())
                    .unwrap_or_else(|| "NaN".into()))
            },
        ),
        tool(
            "string-to-float",
            "String → Float",
            TN,
            "Parse the first decimal number",
            |i| {
                let re = Regex::new(r"-?\d+(?:\.\d+)?").unwrap();
                ok(re
                    .find(i.text)
                    .map(|m| m.as_str().to_string())
                    .unwrap_or_else(|| "NaN".into()))
            },
        ),
        tool(
            "extract-numbers",
            "Extract numbers from text",
            TN,
            "List all numbers as JSON",
            |i| {
                let re = Regex::new(r"-?\d+(?:\.\d+)?").unwrap();
                let v: Vec<serde_json::Value> = re
                    .find_iter(i.text)
                    .filter_map(|m| serde_json::from_str(m.as_str()).ok())
                    .collect();
                ok(serde_json::to_string_pretty(&v).map_err(|e| e.to_string())?)
            },
        ),
        tool(
            "number-to-words",
            "Number → Words",
            TN,
            "Spell out an integer in English",
            |i| {
                let n: i64 = i
                    .text
                    .trim()
                    .parse()
                    .map_err(|_| "Enter a whole number".to_string())?;
                ok(number_to_words(n))
            },
        ),
        tool(
            "words-to-number",
            "Words → Number",
            TN,
            "Parse English number words",
            |i| words_to_number(i.text).map(|n| Output::from(n.to_string())),
        ),
    ]
}

pub fn escaping_tools() -> Vec<Tool> {
    vec![
        tool(
            "json-string-escape",
            "JSON string escape",
            ES,
            "Escape as a JSON string",
            |i| ok(serde_json::to_string(i.text).map_err(|e| e.to_string())?),
        ),
        tool(
            "json-string-unescape",
            "JSON string unescape",
            ES,
            "Unescape a JSON string",
            |i| {
                match serde_json::from_str::<String>(i.text.trim()) {
                    Ok(s) => ok(s),
                    Err(_) => ok(i.text), // like the original: return input when not a JSON string
                }
            },
        ),
        tool(
            "sql-string-escape",
            "SQL string escape",
            ES,
            "Escape for SQL string literals",
            |i| ok(i.text.replace('\\', "\\\\").replace('\'', "''")),
        ),
        tool(
            "shell-escape",
            "Shell escape",
            ES,
            "Quote for POSIX shells",
            |i| ok(shell_quote(i.text)),
        ),
        tool(
            "shell-unescape",
            "Shell unescape",
            ES,
            "Remove surrounding single quotes",
            |i| {
                let t = i.text;
                if t.len() >= 2 && t.starts_with('\'') && t.ends_with('\'') {
                    ok(&t[1..t.len() - 1])
                } else {
                    ok(t)
                }
            },
        ),
        tool(
            "regex-escape",
            "Regex escape",
            ES,
            "Escape regex metacharacters",
            |i| {
                let mut o = String::new();
                for c in i.text.chars() {
                    match c {
                        '|' | '\\' | '{' | '}' | '(' | ')' | '[' | ']' | '^' | '$' | '+' | '*'
                        | '?' | '.' => {
                            o.push('\\');
                            o.push(c)
                        }
                        '-' => o.push_str("\\x2d"),
                        _ => o.push(c),
                    }
                }
                ok(o)
            },
        ),
        tool(
            "regex-unescape",
            "Regex unescape",
            ES,
            "Remove regex escapes",
            |i| {
                let re = Regex::new(r"\\([.*+?^${}()|\[\]\\])").unwrap();
                ok(re.replace_all(i.text, "$1").into_owned())
            },
        ),
    ]
}

pub(crate) fn strip_diacritics(s: &str) -> String {
    s.nfd()
        .filter(|c| !('\u{0300}'..='\u{036f}').contains(c))
        .collect()
}

fn is_emoji(c: char) -> bool {
    matches!(c as u32, 0x1F600..=0x1F64F | 0x1F300..=0x1F5FF | 0x1F680..=0x1F6FF | 0x1F1E0..=0x1F1FF | 0x2600..=0x26FF | 0x2700..=0x27BF)
}

/// Build a regex from a JS-style pattern + flags. Returns (regex, global).
fn build_regex(pattern: &str, flags: &str) -> Result<(Regex, bool), String> {
    if pattern.is_empty() {
        return Err("Enter a pattern".into());
    }
    let mut b = RegexBuilder::new(pattern);
    for f in flags.chars() {
        match f {
            'i' => {
                b.case_insensitive(true);
            }
            'm' => {
                b.multi_line(true);
            }
            's' => {
                b.dot_matches_new_line(true);
            }
            'g' | 'u' | 'y' => {}
            other => return Err(format!("Unsupported flag '{other}'")),
        }
    }
    let re = b.build().map_err(|e| format!("Invalid pattern: {e}"))?;
    Ok((re, flags.contains('g')))
}

/// Convert JS replacement syntax ($1, $&, $$) into the regex crate's.
fn js_replacement(r: &str) -> String {
    let re = Regex::new(r"\$(\$|&|\d+)").unwrap();
    re.replace_all(r, |c: &regex::Captures| match &c[1] {
        "$" => "$$".to_string(),
        "&" => "${0}".to_string(),
        n => format!("${{{n}}}"),
    })
    .into_owned()
}

fn shell_quote(s: &str) -> String {
    if s.is_empty() {
        return "''".into();
    }
    if s.chars()
        .all(|c| c.is_ascii_alphanumeric() || "_-.,:/@%+=".contains(c))
    {
        return s.to_string();
    }
    format!("'{}'", s.replace('\'', "'\"'\"'"))
}

const ONES: [&str; 20] = [
    "",
    "one",
    "two",
    "three",
    "four",
    "five",
    "six",
    "seven",
    "eight",
    "nine",
    "ten",
    "eleven",
    "twelve",
    "thirteen",
    "fourteen",
    "fifteen",
    "sixteen",
    "seventeen",
    "eighteen",
    "nineteen",
];
const TENS: [&str; 10] = [
    "", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety",
];
const SCALES: [&str; 7] = [
    "",
    "thousand",
    "million",
    "billion",
    "trillion",
    "quadrillion",
    "quintillion",
];

fn hundreds(n: u64) -> String {
    let mut parts = vec![];
    let mut n = n;
    if n >= 100 {
        parts.push(format!("{} hundred", ONES[(n / 100) as usize]));
        n %= 100;
    }
    if n >= 20 {
        let t = TENS[(n / 10) as usize];
        let o = n % 10;
        parts.push(if o > 0 {
            format!("{t}-{}", ONES[o as usize])
        } else {
            t.to_string()
        });
    } else if n > 0 {
        parts.push(ONES[n as usize].to_string());
    }
    parts.join(" ")
}

pub fn number_to_words(n: i64) -> String {
    if n == 0 {
        return "zero".into();
    }
    let neg = n < 0;
    let mut u = n.unsigned_abs();
    let mut groups = vec![];
    let mut i = 0;
    while u > 0 {
        let g = u % 1000;
        if g != 0 {
            let h = hundreds(g);
            groups.push(if SCALES[i].is_empty() {
                h
            } else {
                format!("{h} {}", SCALES[i])
            });
        }
        u /= 1000;
        i += 1;
    }
    groups.reverse();
    let s = groups.join(" ");
    if neg {
        format!("minus {s}")
    } else {
        s
    }
}

pub fn words_to_number(s: &str) -> Result<i64, String> {
    let lower = s.to_lowercase().replace('-', " ");
    let (neg, body) = match lower.trim().strip_prefix("minus ") {
        Some(b) => (true, b.to_string()),
        None => (false, lower.trim().to_string()),
    };
    let (mut total, mut cur) = (0i64, 0i64);
    let mut any = false;
    for w in body.split_whitespace().filter(|w| *w != "and") {
        any = true;
        if w == "zero" {
            continue;
        } else if let Some(p) = ONES.iter().position(|o| *o == w && !o.is_empty()) {
            cur += p as i64;
        } else if let Some(p) = TENS.iter().position(|t| *t == w && !t.is_empty()) {
            cur += (p * 10) as i64;
        } else if w == "hundred" {
            cur *= 100;
        } else if let Some(p) = SCALES.iter().position(|sc| *sc == w && !sc.is_empty()) {
            total += cur * 1000i64.pow(p as u32);
            cur = 0;
        } else {
            return Err(format!("Unrecognised word: {w}"));
        }
    }
    if !any {
        return Err("Enter a number in words".into());
    }
    let n = total + cur;
    Ok(if neg { -n } else { n })
}

#[cfg(test)]
mod tests {
    use crate::tools::run;
    use serde_json::{json, Map, Value};

    fn r(id: &str, text: &str) -> String {
        run(id, text, &Map::new()).unwrap().output
    }
    fn rp(id: &str, text: &str, p: Value) -> String {
        run(id, text, p.as_object().unwrap()).unwrap().output
    }

    #[test]
    fn cases() {
        assert_eq!(
            r("title-case", "hello world from tests"),
            "Hello World From Tests"
        );
        assert_eq!(r("camel-case", "hello world test"), "helloWorldTest");
        assert_eq!(r("camel-case", "hello-world_test"), "helloWorldTest");
        assert_eq!(r("pascal-case", "hello world"), "HelloWorld");
        assert_eq!(r("snake-case", "Hello World"), "hello_world");
        assert_eq!(r("screaming-snake-case", "hello world"), "HELLO_WORLD");
        assert_eq!(r("kebab-case", "helloWorld"), "hello-world");
        assert_eq!(r("train-case", "hello world"), "Hello-World");
        assert_eq!(r("dot-case", "Hello World"), "hello.world");
        assert_eq!(r("sentence-case", "HELLO. world"), "Hello. world");
        assert_eq!(r("capitalized-case", "hELLO wORLD"), "Hello world");
        assert_eq!(r("snake-case", "a b\nc d"), "a_b\nc_d");
        assert_eq!(r("lowercase", "HeLLo"), "hello");
        assert_eq!(r("uppercase", "hello"), "HELLO");
        assert_eq!(r("title-case", ""), "");
    }

    #[test]
    fn whitespace() {
        assert_eq!(r("trim-both", "  a  "), "a");
        assert_eq!(r("trim-start", "  a  "), "a  ");
        assert_eq!(r("trim-end", "  a  "), "  a");
        assert_eq!(r("normalize-spaces", "  a   b \n c "), "a b c");
        assert_eq!(r("remove-all-spaces", "a b\tc\n"), "abc");
        assert_eq!(
            rp("tabs-to-spaces", "a\tb", json!({"tabWidth": 4})),
            "a    b"
        );
        assert_eq!(rp("spaces-to-tabs", "a  b", json!({"tabWidth": 2})), "a\tb");
        assert_eq!(r("newlines-to-spaces", "a\nb"), "a b");
        assert_eq!(
            rp("normalize-line-endings", "a\r\nb\n", json!({"mode":"CRLF"})),
            "a\r\nb\r\n"
        );
        assert_eq!(r("normalize-line-endings", "a\r\nb"), "a\nb");
    }

    #[test]
    fn characters() {
        assert_eq!(r("reverse-string", "abc"), "cba");
        assert_eq!(r("reverse-words", "one two  three"), "three  two one");
        assert_eq!(r("sort-characters", "cba"), "abc");
        assert_eq!(r("remove-duplicate-characters", "aabbc"), "abc");
        assert_eq!(r("remove-non-alphanumeric", "a-b_1!"), "ab1");
        assert_eq!(r("keep-only-digits", "a1b22"), "122");
        assert_eq!(r("keep-only-letters", "a1b22"), "ab");
        assert_eq!(
            rp(
                "replace-characters",
                "a-b-c",
                json!({"find":"-","replace":"+"})
            ),
            "a+b+c"
        );
        assert_eq!(
            rp(
                "character-map-replace",
                "abc",
                json!({"map":"{\"a\":\"1\",\"b\":\"2\"}"})
            ),
            "12c"
        );
        assert!(run(
            "character-map-replace",
            "x",
            &json!({"map":"[1]"}).as_object().unwrap().clone()
        )
        .is_err());
    }

    #[test]
    fn cleanup() {
        assert_eq!(r("remove-punctuation", "a, b! c?"), "a b c");
        assert_eq!(r("remove-emojis", "hi 😀 there"), "hi  there");
        assert_eq!(
            r("remove-diacritics", "Crème Brûlée café"),
            "Creme Brulee cafe"
        );
        assert_eq!(r("slugify", "Hello, World! Café"), "hello-world-cafe");
    }

    #[test]
    fn search() {
        assert_eq!(
            rp(
                "find-replace",
                "Hello World",
                json!({"find":"World","replace":"There"})
            ),
            "Hello There"
        );
        assert_eq!(
            rp("find-replace", "Hello", json!({"find":"","replace":"X"})),
            "Hello"
        );
        assert_eq!(
            rp(
                "regex-replace",
                "abc123def",
                json!({"pattern":"\\d+","replace":"NUM"})
            ),
            "abcNUMdef"
        );
        assert_eq!(
            rp(
                "regex-replace",
                "John Smith",
                json!({"pattern":"(\\w+) (\\w+)","replace":"$2, $1"})
            ),
            "Smith, John"
        );
        assert_eq!(
            rp(
                "regex-replace",
                "aaa",
                json!({"pattern":"a","replace":"b","flags":""})
            ),
            "baa"
        );
        assert_eq!(
            rp("regex-extract", "a1 b22", json!({"pattern":"\\d+"})),
            "[\n  \"1\",\n  \"22\"\n]"
        );
        assert_eq!(
            rp("highlight-matches", "a1b", json!({"pattern":"\\d"})),
            "a<mark>1</mark>b"
        );
        assert!(run(
            "regex-replace",
            "x",
            &json!({"pattern":"("}).as_object().unwrap().clone()
        )
        .is_err());
    }

    #[test]
    fn numeric() {
        assert_eq!(r("string-to-int", "abc -42 x"), "-42");
        assert_eq!(r("string-to-int", "abc"), "NaN");
        assert_eq!(r("string-to-float", "pi 3.14 ok"), "3.14");
        assert_eq!(r("extract-numbers", "1 and 2.5"), "[\n  1,\n  2.5\n]");
        assert_eq!(r("number-to-words", "0"), "zero");
        assert_eq!(
            r("number-to-words", "1234"),
            "one thousand two hundred thirty-four"
        );
        assert_eq!(r("number-to-words", "-5"), "minus five");
        assert_eq!(
            r("words-to-number", "one thousand two hundred thirty-four"),
            "1234"
        );
        assert_eq!(r("words-to-number", "minus five"), "-5");
        assert!(run("words-to-number", "banana", &Map::new()).is_err());
    }

    #[test]
    fn escaping() {
        assert_eq!(r("json-string-escape", "a\"b\n"), "\"a\\\"b\\n\"");
        assert_eq!(r("json-string-unescape", "\"a\\nb\""), "a\nb");
        assert_eq!(r("json-string-unescape", "not json"), "not json");
        assert_eq!(r("sql-string-escape", "O'Reilly"), "O''Reilly");
        assert_eq!(r("shell-escape", "a b"), "'a b'");
        assert_eq!(r("shell-escape", "abc"), "abc");
        assert_eq!(r("shell-escape", "it's"), "'it'\"'\"'s'");
        assert_eq!(r("shell-unescape", "'a b'"), "a b");
        assert_eq!(r("regex-escape", "a.b*c"), "a\\.b\\*c");
        assert_eq!(r("regex-unescape", "a\\.b\\*c"), "a.b*c");
    }
}
