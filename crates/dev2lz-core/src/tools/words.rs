//! Word splitting used by the case converters (lodash-compatible boundaries).

/// Split into words on non-alphanumerics, camelCase humps and letter/digit edges.
pub fn split_words(s: &str) -> Vec<String> {
    let chars: Vec<char> = s.chars().collect();
    let mut words: Vec<String> = Vec::new();
    let mut cur = String::new();
    for (i, &c) in chars.iter().enumerate() {
        if !c.is_alphanumeric() {
            if !cur.is_empty() {
                words.push(std::mem::take(&mut cur));
            }
            continue;
        }
        if let Some(&prev) = cur.chars().last().as_ref() {
            let next_lower = chars.get(i + 1).is_some_and(|n| n.is_lowercase());
            let boundary = (prev.is_lowercase() && c.is_uppercase())
                || (prev.is_uppercase() && c.is_uppercase() && next_lower)
                || (prev.is_alphabetic() != c.is_alphabetic());
            if boundary {
                words.push(std::mem::take(&mut cur));
            }
        }
        cur.push(c);
    }
    if !cur.is_empty() {
        words.push(cur);
    }
    words
}

pub fn capitalize(w: &str) -> String {
    let mut it = w.chars();
    match it.next() {
        Some(f) => f.to_uppercase().collect::<String>() + &it.as_str().to_lowercase(),
        None => String::new(),
    }
}

/// Apply `f` to each tab-delimited segment of every line, keeping tabs/newlines.
pub fn preserve_whitespace(s: &str, f: impl Fn(&str) -> String) -> String {
    s.split('\n')
        .map(|line| {
            line.split('\t')
                .enumerate()
                .map(|(i, seg)| {
                    if i == 0 {
                        f(seg)
                    } else {
                        format!("\t{}", f(seg))
                    }
                })
                .collect::<String>()
        })
        .collect::<Vec<_>>()
        .join("\n")
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn splits() {
        assert_eq!(
            split_words("helloWorld-foo_bar baz"),
            ["hello", "World", "foo", "bar", "baz"]
        );
        assert_eq!(split_words("XMLHttpRequest"), ["XML", "Http", "Request"]);
        assert_eq!(split_words("abc123"), ["abc", "123"]);
    }
    #[test]
    fn keeps_tabs() {
        let r = preserve_whitespace("a b\n\tc d", |s| s.to_uppercase());
        assert_eq!(r, "A B\n\tC D");
    }
}
