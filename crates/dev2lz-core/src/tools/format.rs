//! Formatters: JSON, YAML, XML, SQL, HTML, Markdown and the Mermaid editor.

use super::{tool, Output, Param, Preview, Tool};
use pulldown_cmark::{html, CodeBlockKind, Event, Options, Parser, Tag, TagEnd};
use quick_xml::events::Event as XEvent;
use quick_xml::{Reader, Writer};
use serde::Serialize;
use serde_json::Value;

const F: &str = "formatters";

fn nonempty(text: &str, what: &str) -> Result<(), String> {
    if text.trim().is_empty() {
        Err(format!("Invalid {what}: must be a non-empty string"))
    } else {
        Ok(())
    }
}

pub fn format_json(text: &str, indent: usize) -> Result<String, String> {
    nonempty(text, "JSON")?;
    let v: Value = serde_json::from_str(text).map_err(|e| format!("Invalid JSON: {e}"))?;
    if indent == 0 {
        return serde_json::to_string(&v).map_err(|e| e.to_string());
    }
    let pad = vec![b' '; indent];
    let fmt = serde_json::ser::PrettyFormatter::with_indent(&pad);
    let mut buf = Vec::new();
    let mut ser = serde_json::Serializer::with_formatter(&mut buf, fmt);
    v.serialize(&mut ser).map_err(|e| e.to_string())?;
    String::from_utf8(buf).map_err(|e| e.to_string())
}

pub fn format_yaml(text: &str) -> Result<String, String> {
    nonempty(text, "YAML")?;
    let v: Value = serde_yaml::from_str(text).map_err(|e| format!("Invalid YAML: {e}"))?;
    serde_yaml::to_string(&v).map_err(|e| e.to_string())
}

pub fn format_xml(text: &str, indent: &str) -> Result<String, String> {
    nonempty(text, "XML")?;
    let (ch, size) = if indent.starts_with('\t') {
        (b'\t', 1)
    } else {
        (b' ', indent.len().max(1))
    };
    let mut r = Reader::from_str(text);
    r.config_mut().trim_text(true);
    let mut w = Writer::new_with_indent(Vec::new(), ch, size);
    loop {
        match r.read_event().map_err(|e| format!("Invalid XML: {e}"))? {
            XEvent::Eof => break,
            ev => w.write_event(ev).map_err(|e| e.to_string())?,
        }
    }
    String::from_utf8(w.into_inner()).map_err(|e| e.to_string())
}

pub fn format_sql(text: &str, indent: &str, uppercase: bool, lines: u8) -> Result<String, String> {
    nonempty(text, "SQL")?;
    let ind = if indent.starts_with('\t') {
        sqlformat::Indent::Tabs
    } else {
        sqlformat::Indent::Spaces(indent.len().clamp(1, 8) as u8)
    };
    let opts = sqlformat::FormatOptions {
        indent: ind,
        uppercase: Some(uppercase),
        lines_between_queries: lines,
        ..Default::default()
    };
    Ok(sqlformat::format(
        text,
        &sqlformat::QueryParams::None,
        &opts,
    ))
}

/// Line-based HTML indenter (same approach as the original app).
pub fn format_html(text: &str, size: usize) -> Result<String, String> {
    nonempty(text, "HTML")?;
    let split = regex::Regex::new(r">\s*<")
        .unwrap()
        .replace_all(text, ">\n<")
        .into_owned();
    let mut depth = 0usize;
    let void = regex::Regex::new(
        r"(?i)^<(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr|!doctype)\b",
    )
    .unwrap();
    let out: Vec<String> = split
        .lines()
        .map(|l| {
            let t = l.trim();
            if t.starts_with("</") {
                depth = depth.saturating_sub(1);
            }
            let line = format!("{}{}", " ".repeat(depth * size), t);
            let closes_inline = t.contains("</") && !t.starts_with("</");
            if t.starts_with('<')
                && !t.starts_with("</")
                && !t.starts_with("<!--")
                && !t.ends_with("/>")
                && !void.is_match(t)
                && !closes_inline
            {
                depth += 1;
            }
            line
        })
        .collect();
    Ok(out.join("\n"))
}

pub fn format_markdown(text: &str) -> Result<(String, String), String> {
    nonempty(text, "Markdown")?;
    let src = text.replace("\r\n", "\n");
    // Tidy outside fenced code blocks only: trim trailing spaces (keeping a
    // two-space hard line break) and collapse runs of blank lines.
    let mut out: Vec<String> = Vec::new();
    let mut fence: Option<String> = None;
    let mut blanks = 0;
    for line in src.split('\n') {
        let t = line.trim_start();
        let marker = if t.starts_with("```") {
            Some("```")
        } else if t.starts_with("~~~") {
            Some("~~~")
        } else {
            None
        };
        if let Some(m) = marker {
            match &fence {
                None => fence = Some(m.to_string()),
                Some(f) if f == m => fence = None,
                _ => {}
            }
            blanks = 0;
            out.push(line.trim_end().to_string());
            continue;
        }
        if fence.is_some() {
            out.push(line.to_string());
            continue;
        }
        let trimmed = line.trim_end();
        let hard_break = !trimmed.is_empty()
            && !trimmed.starts_with('#')
            && line.len() - trimmed.len() >= 2
            && line.ends_with("  ");
        if trimmed.is_empty() {
            blanks += 1;
            if blanks > 1 {
                continue;
            }
            out.push(String::new());
        } else {
            blanks = 0;
            out.push(if hard_break {
                format!("{trimmed}  ")
            } else {
                trimmed.to_string()
            });
        }
    }
    let f = out.join("\n");
    let rendered = render_markdown(&f);
    Ok((f, rendered))
}

fn emoji(name: &str) -> Option<&'static str> {
    Some(match name {
        "smile" => "😄",
        "joy" => "😂",
        "grinning" => "😀",
        "wink" => "😉",
        "heart" => "❤️",
        "thumbsup" | "+1" => "👍",
        "thumbsdown" | "-1" => "👎",
        "tada" => "🎉",
        "rocket" => "🚀",
        "fire" => "🔥",
        "star" => "⭐",
        "sparkles" => "✨",
        "warning" => "⚠️",
        "white_check_mark" | "check" => "✅",
        "x" => "❌",
        "bug" => "🐛",
        "memo" => "📝",
        "bulb" => "💡",
        "eyes" => "👀",
        "pray" => "🙏",
        "clap" => "👏",
        "thinking" => "🤔",
        "100" => "💯",
        "construction" => "🚧",
        "lock" => "🔒",
        "book" => "📖",
        "zap" => "⚡",
        _ => return None,
    })
}

/// Inline extras that CommonMark lacks: ==highlight==, :emoji: shortcodes and
/// bare http(s) URLs. Applied to plain text only, never inside code or links.
fn decorate(text: &str) -> String {
    use std::sync::OnceLock;
    static RE: OnceLock<regex::Regex> = OnceLock::new();
    let re = RE.get_or_init(|| {
        regex::Regex::new(r"==([^=\n]+)==|\^([^\s^]+)\^|~([^\s~]+)~|:([a-z0-9_+\-]+):|(https?://[^\s<>]+[^\s<>.,;:!?)\]'\x22])").unwrap()
    });
    let esc = |s: &str| {
        s.replace('&', "&amp;")
            .replace('<', "&lt;")
            .replace('>', "&gt;")
            .replace('"', "&quot;")
    };
    let mut out = String::new();
    let mut last = 0;
    for c in re.captures_iter(text) {
        let m = c.get(0).unwrap();
        out.push_str(&esc(&text[last..m.start()]));
        if let Some(h) = c.get(1) {
            out.push_str(&format!("<mark>{}</mark>", esc(h.as_str())));
        } else if let Some(h) = c.get(2) {
            out.push_str(&format!("<sup>{}</sup>", esc(h.as_str())));
        } else if let Some(h) = c.get(3) {
            out.push_str(&format!("<sub>{}</sub>", esc(h.as_str())));
        } else if let Some(e) = c.get(4) {
            match emoji(e.as_str()) {
                Some(g) => out.push_str(g),
                None => out.push_str(&esc(m.as_str())),
            }
        } else if let Some(u) = c.get(5) {
            let u = esc(u.as_str());
            out.push_str(&format!("<a href=\"{u}\">{u}</a>"));
        }
        last = m.end();
    }
    out.push_str(&esc(&text[last..]));
    out
}

/// Render Markdown to sanitised HTML. Supports the basic and extended syntax
/// from markdownguide.org: headings (+ `{#id .class}` attributes), emphasis,
/// lists, task lists, code and fenced code, tables, blockquotes (+ GFM alerts),
/// links, autolinks, images, footnotes, definition lists, strikethrough,
/// ==highlight==, sub/superscript, emoji shortcodes and inline HTML. Raw HTML
/// is run through an allow-list sanitiser, so scripts and handlers never survive.
/// ```mermaid blocks become `<pre class="mermaid">` for client-side rendering.
pub fn render_markdown(md: &str) -> String {
    let opts = Options::ENABLE_TABLES
        | Options::ENABLE_STRIKETHROUGH
        | Options::ENABLE_TASKLISTS
        | Options::ENABLE_FOOTNOTES
        | Options::ENABLE_HEADING_ATTRIBUTES
        | Options::ENABLE_DEFINITION_LIST
        | Options::ENABLE_SUPERSCRIPT
        | Options::ENABLE_SUBSCRIPT
        | Options::ENABLE_GFM
        | Options::ENABLE_YAML_STYLE_METADATA_BLOCKS;
    let mut mermaid = false;
    let mut in_code = false;
    let mut in_link = false;
    let mut in_meta = false;
    let mut buf = String::new();
    let mut merged: Vec<Event> = Vec::new();
    for ev in Parser::new_ext(md, opts) {
        if let (Event::Text(t), Some(Event::Text(prev))) = (&ev, merged.last_mut()) {
            let mut joined = prev.to_string();
            joined.push_str(t);
            *prev = joined.into();
        } else {
            merged.push(ev);
        }
    }
    let events = merged.into_iter().filter_map(|ev| match ev {
        Event::Start(Tag::MetadataBlock(_)) => {
            in_meta = true;
            None
        }
        Event::End(TagEnd::MetadataBlock(_)) => {
            in_meta = false;
            None
        }
        Event::Text(_) if in_meta => None,
        Event::Start(Tag::CodeBlock(CodeBlockKind::Fenced(lang))) if lang.trim() == "mermaid" => {
            mermaid = true;
            buf.clear();
            None
        }
        Event::Text(t) if mermaid => {
            buf.push_str(&t);
            None
        }
        Event::End(TagEnd::CodeBlock) if mermaid => {
            mermaid = false;
            let esc = buf
                .replace('&', "&amp;")
                .replace('<', "&lt;")
                .replace('>', "&gt;");
            Some(Event::Html(
                format!("<pre class=\"mermaid\">{esc}</pre>\n").into(),
            ))
        }
        Event::Start(Tag::CodeBlock(_)) => {
            in_code = true;
            Some(ev)
        }
        Event::End(TagEnd::CodeBlock) => {
            in_code = false;
            Some(ev)
        }
        Event::Start(Tag::Link { .. }) => {
            in_link = true;
            Some(ev)
        }
        Event::End(TagEnd::Link) => {
            in_link = false;
            Some(ev)
        }
        Event::Text(t) if !in_code && !in_link => Some(Event::Html(decorate(&t).into())),
        other => Some(other),
    });
    let mut raw = String::new();
    html::push_html(&mut raw, events);
    sanitize(&raw)
}

fn sanitize(raw: &str) -> String {
    let mut b = ammonia::Builder::default();
    b.add_tags([
        "input", "mark", "details", "summary", "kbd", "dl", "dt", "dd",
    ])
    .add_generic_attributes(["id", "class"])
    .add_tag_attributes("input", ["type", "checked", "disabled"])
    .add_tag_attributes("td", ["align"])
    .add_tag_attributes("th", ["align"])
    .add_tag_attributes("img", ["src", "alt", "title", "width", "height"])
    .add_url_schemes(["data"])
    .link_rel(Some("noopener noreferrer"));
    b.clean(raw).to_string()
}

pub fn tools() -> Vec<Tool> {
    vec![
        tool(
            "json-formatter",
            "JSON Formatter",
            F,
            "Format and validate JSON",
            |i| format_json(i.text, i.int("indent", 2, 0, 10) as usize).map(Output::from),
        )
        .mode("json")
        .params(vec![Param::number(
            "indent",
            "Indent (0 = minify)",
            2.0,
            0.0,
            10.0,
        )]),
        tool(
            "yaml-formatter",
            "YAML Formatter",
            F,
            "Format and validate YAML",
            |i| format_yaml(i.text).map(Output::from),
        )
        .mode("yaml"),
        tool(
            "xml-formatter",
            "XML Formatter",
            F,
            "Format and beautify XML",
            |i| format_xml(i.text, &i.str("indent", "  ")).map(Output::from),
        )
        .mode("xml")
        .params(vec![Param::select(
            "indent",
            "Indent",
            "  ",
            &["  ", "    ", "\t"],
        )]),
        tool(
            "sql-formatter",
            "SQL Formatter",
            F,
            "Format SQL queries",
            |i| {
                format_sql(
                    i.text,
                    &i.str("indent", "  "),
                    i.flag("uppercase", true),
                    i.int("linesBetweenQueries", 2, 0, 10) as u8,
                )
                .map(Output::from)
            },
        )
        .mode("sql")
        .params(vec![
            Param::select("indent", "Indent", "  ", &["  ", "    ", "\t"]),
            Param::boolean("uppercase", "Uppercase keywords", true),
            Param::number(
                "linesBetweenQueries",
                "Lines between queries",
                2.0,
                0.0,
                10.0,
            ),
        ]),
        tool(
            "html-formatter",
            "HTML Formatter",
            F,
            "Format and beautify HTML",
            |i| format_html(i.text, i.int("indentSize", 2, 0, 10) as usize).map(Output::from),
        )
        .mode("html")
        .params(vec![Param::number(
            "indentSize",
            "Indent size",
            2.0,
            0.0,
            10.0,
        )]),
        tool(
            "markdown-formatter",
            "Markdown Formatter",
            F,
            "Format Markdown and preview it",
            |i| {
                let (formatted, rendered) = format_markdown(i.text)?;
                Ok(Output {
                    output: formatted,
                    rendered: Some(rendered),
                })
            },
        )
        .mode("markdown")
        .preview(Preview::Markdown),
    ]
}

pub fn diagram_tools() -> Vec<Tool> {
    vec![tool(
        "mermaid-diagram",
        "Mermaid Diagram",
        "diagrams",
        "Create Mermaid diagrams with live preview",
        |i| Ok(Output::from(i.text.to_string())),
    )
    .mode("markdown")
    .preview(Preview::Mermaid)]
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn json() {
        assert_eq!(
            format_json(r#"{"a":1,"b":[1,2]}"#, 2).unwrap(),
            "{\n  \"a\": 1,\n  \"b\": [\n    1,\n    2\n  ]\n}"
        );
        assert_eq!(format_json("{ \"a\" : 1 }", 0).unwrap(), "{\"a\":1}");
        assert_eq!(
            format_json("{\"z\":1,\"a\":2}", 4).unwrap(),
            "{\n    \"z\": 1,\n    \"a\": 2\n}"
        );
        assert!(format_json("{bad", 2)
            .unwrap_err()
            .starts_with("Invalid JSON"));
        assert!(format_json("  ", 2).is_err());
    }

    #[test]
    fn yaml_xml() {
        assert_eq!(
            format_yaml("a:   1\nb: [1, 2]").unwrap(),
            "a: 1\nb:\n- 1\n- 2\n"
        );
        assert!(format_yaml("a: [").is_err());
        let x = format_xml("<a><b>1</b><c/></a>", "  ").unwrap();
        assert_eq!(x, "<a>\n  <b>1</b>\n  <c/>\n</a>");
        assert!(format_xml("<a><b></a>", "  ").is_err());
    }

    #[test]
    fn sql() {
        let s = format_sql("select a,b from t where x=1", "  ", true, 2).unwrap();
        assert!(s.contains("SELECT"));
        assert!(s.contains("FROM"));
        assert!(s.contains('\n'));
        let l = format_sql("SELECT a FROM t", "  ", false, 2).unwrap();
        assert!(l.contains("SELECT") || l.contains("select"));
    }

    #[test]
    fn html() {
        let h = format_html("<div><p>Hi</p><br><span>x</span></div>", 2).unwrap();
        assert_eq!(h, "<div>\n  <p>Hi</p>\n  <br>\n  <span>x</span>\n</div>");
    }

    #[test]
    fn markdown() {
        let (f, r) = format_markdown("# T  \n\n\n\ntext\r\n").unwrap();
        assert_eq!(f, "# T\n\ntext\n");
        assert!(r.contains("<h1>T</h1>"));
        let (_, r) = format_markdown("```mermaid\ngraph TD; A-->B\n```").unwrap();
        assert!(r.contains("<pre class=\"mermaid\">graph TD; A--&gt;B"));
        let (_, r) = format_markdown("<script>alert(1)</script>").unwrap();
        assert!(!r.contains("<script>"));
    }

    #[test]
    fn markdown_extended() {
        let md = "## H {#id}\n\n| a | b |\n|---|:-:|\n| 1 | 2 |\n\n- [x] done\n- [ ] todo\n\n~~gone~~ ==hi== H~2~O X^2^ :tada:\n\nTerm\n: Def\n\nnote[^1]\n\n[^1]: fn\n\nsee https://example.com/a.\n\n<kbd>Ctrl</kbd> <img src=x onerror=alert(1)>\n\n```rust\nlet a = 1;  \n```\n";
        let (f, r) = format_markdown(md).unwrap();
        assert!(f.contains("let a = 1;  \n"), "code untouched");
        for needle in [
            "<table>",
            "checked",
            "<del>gone</del>",
            "<mark>hi</mark>",
            "<sub>2</sub>",
            "<sup>2</sup>",
            "🎉",
            "<dl>",
            "footnote",
            "id=\"id\"",
            "<kbd>Ctrl</kbd>",
            "<a href=\"https://example.com/a\"",
        ] {
            assert!(r.contains(needle), "missing {needle} in {r}");
        }
        assert!(!r.contains("onerror"));
        let (f, _) = format_markdown("a  \nb\n").unwrap();
        assert_eq!(f, "a  \nb\n");
    }
}
