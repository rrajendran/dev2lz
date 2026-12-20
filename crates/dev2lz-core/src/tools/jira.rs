//! Markdown -> Jira wiki markup.

use super::{tool, Output, Tool};
use pulldown_cmark::{CodeBlockKind, Event, HeadingLevel, Options, Parser, Tag, TagEnd};

#[derive(Clone, Copy)]
enum List {
    Bullet,
    Number,
}

pub fn markdown_to_jira(md: &str) -> Result<String, String> {
    if md.trim().is_empty() {
        return Err("Invalid Markdown: must be a non-empty string".into());
    }
    let opts = Options::ENABLE_TABLES
        | Options::ENABLE_STRIKETHROUGH
        | Options::ENABLE_TASKLISTS
        | Options::ENABLE_FOOTNOTES;
    let mut out = String::new();
    let mut lists: Vec<List> = Vec::new();
    let mut link: Option<String> = None;
    let mut link_text = String::new();
    let mut in_cell = false;
    let mut header_row = false;
    let mut in_code = false;
    let mut in_item_start = false;
    let mut image: Option<String> = None;

    for ev in Parser::new_ext(md, opts) {
        // While inside a link, collect its text separately.
        macro_rules! push {
            ($s:expr) => {
                if link.is_some() {
                    link_text.push_str($s)
                } else {
                    out.push_str($s)
                }
            };
        }
        match ev {
            Event::Start(tag) => match tag {
                Tag::Heading { level, .. } => {
                    let n = match level {
                        HeadingLevel::H1 => 1,
                        HeadingLevel::H2 => 2,
                        HeadingLevel::H3 => 3,
                        HeadingLevel::H4 => 4,
                        HeadingLevel::H5 => 5,
                        HeadingLevel::H6 => 6,
                    };
                    out.push_str(&format!("h{n}. "));
                }
                Tag::Paragraph => {}
                Tag::BlockQuote(_) => out.push_str("{quote}\n"),
                Tag::CodeBlock(kind) => {
                    in_code = true;
                    match kind {
                        CodeBlockKind::Fenced(lang) if !lang.is_empty() => {
                            let l = lang.split_whitespace().next().unwrap_or("");
                            out.push_str(&format!("{{code:{l}}}\n"));
                        }
                        _ => out.push_str("{code}\n"),
                    }
                }
                Tag::List(start) => {
                    if !lists.is_empty() && !out.ends_with('\n') {
                        out.push('\n');
                    }
                    lists.push(if start.is_some() {
                        List::Number
                    } else {
                        List::Bullet
                    })
                }
                Tag::Item => {
                    let marker: String = lists
                        .iter()
                        .map(|l| match l {
                            List::Bullet => '*',
                            List::Number => '#',
                        })
                        .collect();
                    out.push_str(&marker);
                    out.push(' ');
                    in_item_start = true;
                }
                Tag::Emphasis => push!("_"),
                Tag::Strong => push!("*"),
                Tag::Strikethrough => push!("-"),
                Tag::Link { dest_url, .. } => {
                    link = Some(dest_url.to_string());
                    link_text.clear();
                }
                Tag::Image { dest_url, .. } => image = Some(dest_url.to_string()),
                Tag::Table(_) => {}
                Tag::TableHead => header_row = true,
                Tag::TableRow => {}
                Tag::TableCell => in_cell = true,
                _ => {}
            },
            Event::End(tag) => match tag {
                TagEnd::Heading(_) => out.push_str("\n\n"),
                TagEnd::Paragraph => out.push_str(if lists.is_empty() { "\n\n" } else { "\n" }),
                TagEnd::BlockQuote(_) => {
                    while out.ends_with('\n') {
                        out.pop();
                    }
                    out.push_str("\n{quote}\n\n");
                }
                TagEnd::CodeBlock => {
                    in_code = false;
                    if !out.ends_with('\n') {
                        out.push('\n');
                    }
                    out.push_str("{code}\n\n");
                }
                TagEnd::List(_) => {
                    lists.pop();
                    if lists.is_empty() {
                        out.push('\n');
                    }
                }
                TagEnd::Item => {
                    if !out.ends_with('\n') {
                        out.push('\n');
                    }
                }
                TagEnd::Emphasis => push!("_"),
                TagEnd::Strong => push!("*"),
                TagEnd::Strikethrough => push!("-"),
                TagEnd::Link => {
                    let url = link.take().unwrap_or_default();
                    let text = std::mem::take(&mut link_text);
                    if text.is_empty() || text == url {
                        out.push_str(&format!("[{url}]"));
                    } else {
                        out.push_str(&format!("[{text}|{url}]"));
                    }
                }
                TagEnd::Image => {
                    if let Some(u) = image.take() {
                        out.push_str(&format!("!{u}!"));
                    }
                }
                TagEnd::Table => out.push('\n'),
                TagEnd::TableHead => {
                    out.push_str("||\n");
                    header_row = false;
                }
                TagEnd::TableRow => out.push_str("|\n"),
                TagEnd::TableCell => {
                    in_cell = false;
                    out.push(' ');
                }
                _ => {}
            },
            Event::Text(t) => {
                if image.is_some() {
                    continue;
                }
                if in_cell {
                    out.push_str(if header_row { "|| " } else { "| " });
                    in_cell = false;
                    // (marker written once per cell, before its text)
                }
                if in_code {
                    out.push_str(&t);
                } else {
                    let s = escape(&t);
                    push!(&s);
                }
                in_item_start = false;
            }
            Event::Code(c) => {
                if in_cell {
                    out.push_str(if header_row { "|| " } else { "| " });
                    in_cell = false;
                }
                let s = format!("{{{{{c}}}}}");
                push!(&s);
            }
            Event::SoftBreak => push!("\n"),
            Event::HardBreak => push!("\\\\\n"),
            Event::Rule => out.push_str("----\n\n"),
            Event::TaskListMarker(done) => {
                out.push_str(if done { "(/) " } else { "(x) " });
                let _ = in_item_start;
            }
            Event::Html(h) | Event::InlineHtml(h) => push!(&h),
            _ => {}
        }
    }
    Ok(out.trim_end().to_string() + "\n")
}

/// Escape characters that Jira would otherwise treat as markup.
fn escape(t: &str) -> String {
    let mut s = String::with_capacity(t.len());
    for c in t.chars() {
        if matches!(c, '{' | '}' | '[' | ']') {
            s.push('\\');
        }
        s.push(c);
    }
    s
}

pub fn tools() -> Vec<Tool> {
    vec![tool(
        "markdown-to-jira",
        "Markdown to Jira",
        "file_conversion",
        "Convert Markdown to Jira wiki markup",
        |i| markdown_to_jira(i.text).map(Output::from),
    )
    .mode("markdown")]
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn converts_common_syntax() {
        let md = "# Title\n\nSome **bold**, *italic*, ~~gone~~ and `code`.\n\n- a\n  - b\n- c\n\n1. one\n2. two\n\n[Link](https://x.io) ![img](https://x.io/a.png)\n\n> quote\n\n```rust\nfn main() {}\n```\n\n---\n\n| A | B |\n|---|---|\n| 1 | 2 |\n\n- [x] done\n- [ ] todo\n";
        let j = markdown_to_jira(md).unwrap();
        assert!(j.contains("h1. Title"));
        assert!(j.contains("*bold*"));
        assert!(j.contains("_italic_"));
        assert!(j.contains("-gone-"));
        assert!(j.contains("{{code}}"));
        assert!(j.contains("* a\n** b\n* c"));
        assert!(j.contains("# one\n# two"));
        assert!(j.contains("[Link|https://x.io]"));
        assert!(j.contains("!https://x.io/a.png!"));
        assert!(j.contains("{quote}\nquote\n{quote}"));
        assert!(j.contains("{code:rust}\nfn main() {}\n{code}"));
        assert!(j.contains("----"));
        assert!(
            j.contains("||A||B||\n|1|2|") || j.contains("|| A || B ||\n| 1 | 2 |"),
            "{j}"
        );
        assert!(j.contains("(/) done") && j.contains("(x) todo"));
    }

    #[test]
    fn rejects_empty() {
        assert!(markdown_to_jira("  ").is_err());
    }
}
