//! JSON <-> YAML and JSON <-> XML converters.
//!
//! The XML mapping uses the same "compact" shape as the Electron app's xml-js:
//! `_attributes`, `_text`, `_cdata` keys, repeated elements become arrays.

use super::{tool, Output, Tool};
use quick_xml::events::{BytesCData, BytesDecl, BytesEnd, BytesStart, BytesText, Event};
use quick_xml::{Reader, Writer};
use serde_json::{Map, Value};

const FC: &str = "file_conversion";

fn require(text: &str, what: &str) -> Result<(), String> {
    if text.trim().is_empty() {
        Err(format!("Invalid {what}: must be a non-empty string"))
    } else {
        Ok(())
    }
}

pub fn json_to_yaml(text: &str) -> Result<String, String> {
    require(text, "JSON")?;
    let v: Value = serde_json::from_str(text).map_err(|e| format!("Invalid JSON: {e}"))?;
    serde_yaml::to_string(&v).map_err(|e| e.to_string())
}

pub fn yaml_to_json(text: &str) -> Result<String, String> {
    require(text, "YAML")?;
    let v: Value = serde_yaml::from_str(text).map_err(|e| format!("Invalid YAML: {e}"))?;
    if v.is_null() {
        return Err("YAML parsing resulted in null".into());
    }
    serde_json::to_string_pretty(&v).map_err(|e| e.to_string())
}

fn scalar(v: &Value) -> String {
    match v {
        Value::String(s) => s.clone(),
        Value::Null => String::new(),
        other => other.to_string(),
    }
}

fn write_el(w: &mut Writer<Vec<u8>>, name: &str, v: &Value) -> Result<(), String> {
    let e = |e: std::io::Error| e.to_string();
    match v {
        Value::Array(items) => {
            for it in items {
                write_el(w, name, it)?;
            }
        }
        Value::Object(map) => {
            let mut start = BytesStart::new(name);
            if let Some(Value::Object(attrs)) = map.get("_attributes") {
                for (k, a) in attrs {
                    start.push_attribute((k.as_str(), scalar(a).as_str()));
                }
            }
            let has_body = map.keys().any(|k| k != "_attributes");
            if !has_body {
                w.write_event(Event::Empty(start)).map_err(e)?;
                return Ok(());
            }
            w.write_event(Event::Start(start)).map_err(e)?;
            for (k, child) in map {
                match k.as_str() {
                    "_attributes" => {}
                    "_text" => w
                        .write_event(Event::Text(BytesText::new(&scalar(child))))
                        .map_err(e)?,
                    "_cdata" => w
                        .write_event(Event::CData(BytesCData::new(scalar(child))))
                        .map_err(e)?,
                    "_comment" => w
                        .write_event(Event::Comment(BytesText::from_escaped(scalar(child))))
                        .map_err(e)?,
                    "_declaration" => {}
                    _ => write_el(w, k, child)?,
                }
            }
            w.write_event(Event::End(BytesEnd::new(name))).map_err(e)?;
        }
        other => {
            w.write_event(Event::Start(BytesStart::new(name)))
                .map_err(e)?;
            w.write_event(Event::Text(BytesText::new(&scalar(other))))
                .map_err(e)?;
            w.write_event(Event::End(BytesEnd::new(name))).map_err(e)?;
        }
    }
    Ok(())
}

pub fn json_to_xml(text: &str) -> Result<String, String> {
    require(text, "JSON")?;
    let v: Value = serde_json::from_str(text).map_err(|e| format!("Invalid JSON: {e}"))?;
    let mut w = Writer::new_with_indent(Vec::new(), b' ', 2);
    if let Value::Object(map) = &v {
        if map.contains_key("_declaration") {
            let enc = map["_declaration"]["_attributes"]["encoding"].as_str();
            w.write_event(Event::Decl(BytesDecl::new("1.0", enc, None)))
                .map_err(|e| e.to_string())?;
        }
        for (k, child) in map {
            if k != "_declaration" {
                write_el(&mut w, k, child)?;
            }
        }
    } else {
        return Err("JSON root must be an object".into());
    }
    String::from_utf8(w.into_inner()).map_err(|e| e.to_string())
}

fn insert_child(map: &mut Map<String, Value>, key: String, val: Value) {
    match map.get_mut(&key) {
        Some(Value::Array(a)) => a.push(val),
        Some(existing) => {
            let first = existing.take();
            *existing = Value::Array(vec![first, val]);
        }
        None => {
            map.insert(key, val);
        }
    }
}

pub fn xml_to_json(text: &str) -> Result<String, String> {
    require(text, "XML")?;
    if !text.contains('<') || !text.contains('>') {
        return Err("Invalid XML: must contain XML tags".into());
    }
    // (element name, children, accumulated text)
    type Frame = (String, Map<String, Value>, String);
    let mut r = Reader::from_str(text);
    let mut stack: Vec<Frame> = vec![(String::new(), Map::new(), String::new())];
    let attrs_of = |s: &BytesStart| -> Result<Option<Value>, String> {
        let mut m = Map::new();
        for a in s.attributes() {
            let a = a.map_err(|e| e.to_string())?;
            let v = quick_xml::escape::unescape(&a.value)
                .map_err(|e| e.to_string())?
                .into_owned();
            m.insert(a.key.as_ref().to_string(), Value::String(v));
        }
        Ok((!m.is_empty()).then(|| Value::Object(m)))
    };
    loop {
        match r
            .read_event()
            .map_err(|e| format!("XML parsing failed: {e}"))?
        {
            Event::Start(s) => {
                let mut m = Map::new();
                if let Some(a) = attrs_of(&s)? {
                    m.insert("_attributes".into(), a);
                }
                stack.push((s.name().as_ref().to_string(), m, String::new()));
            }
            Event::Empty(s) => {
                let mut m = Map::new();
                if let Some(a) = attrs_of(&s)? {
                    m.insert("_attributes".into(), a);
                }
                insert_child(
                    &mut stack.last_mut().unwrap().1,
                    s.name().as_ref().to_string(),
                    Value::Object(m),
                );
            }
            Event::End(_) => {
                let (name, mut m, txt) = stack.pop().ok_or("Unbalanced XML")?;
                if stack.is_empty() {
                    return Err("XML parsing failed: unexpected closing tag".into());
                }
                let t = txt.trim();
                if !t.is_empty() {
                    m.insert("_text".into(), Value::String(t.into()));
                }
                insert_child(&mut stack.last_mut().unwrap().1, name, Value::Object(m));
            }
            Event::Text(t) => stack.last_mut().unwrap().2.push_str(&t),
            Event::GeneralRef(g) => {
                let name = g.into_inner();
                let ent = format!("&{name};");
                let resolved = quick_xml::escape::unescape(&ent).map_err(|e| e.to_string())?;
                stack.last_mut().unwrap().2.push_str(&resolved);
            }
            Event::CData(c) => {
                let m = &mut stack.last_mut().unwrap().1;
                match m.get_mut("_cdata") {
                    Some(Value::String(e)) => e.push_str(&c),
                    _ => {
                        m.insert("_cdata".into(), Value::String(c.to_string()));
                    }
                }
            }
            Event::Eof => break,
            _ => {} // declaration, doctype, comments, PIs are dropped (as in the original)
        }
    }
    if stack.len() != 1 {
        return Err("XML parsing failed: unclosed element".into());
    }
    let root = Value::Object(stack.pop().unwrap().1);
    serde_json::to_string_pretty(&root).map_err(|e| e.to_string())
}

pub fn tools() -> Vec<Tool> {
    vec![
        tool(
            "json-to-yaml",
            "JSON to YAML",
            FC,
            "Convert JSON to YAML",
            |i| json_to_yaml(i.text).map(Output::from),
        )
        .mode("json"),
        tool(
            "json-to-xml",
            "JSON to XML",
            FC,
            "Convert JSON to XML",
            |i| json_to_xml(i.text).map(Output::from),
        )
        .mode("json"),
        tool(
            "xml-to-json",
            "XML to JSON",
            FC,
            "Convert XML to JSON",
            |i| xml_to_json(i.text).map(Output::from),
        )
        .mode("xml"),
        tool(
            "yaml-to-json",
            "YAML to JSON",
            FC,
            "Convert YAML to JSON",
            |i| yaml_to_json(i.text).map(Output::from),
        )
        .mode("yaml"),
    ]
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn json_yaml_roundtrip() {
        let y = json_to_yaml(r#"{"name":"x","list":[1,2],"n":{"a":true}}"#).unwrap();
        assert!(y.contains("name: x"));
        assert!(y.contains("- 1"));
        let j = yaml_to_json(&y).unwrap();
        let v: Value = serde_json::from_str(&j).unwrap();
        assert_eq!(v["n"]["a"], Value::Bool(true));
        assert_eq!(v["list"][1], 2);
    }

    #[test]
    fn errors() {
        assert!(json_to_yaml("").is_err());
        assert!(json_to_yaml("{bad")
            .unwrap_err()
            .starts_with("Invalid JSON"));
        assert!(yaml_to_json("a: [").is_err());
        assert!(xml_to_json("plain").is_err());
        assert!(xml_to_json("<a><b></a>").is_err());
    }

    #[test]
    fn json_to_xml_shapes() {
        let x = json_to_xml(r#"{"root":{"item":["a","b"],"n":1,"e":{"_attributes":{"id":"7"}}}}"#)
            .unwrap();
        assert!(x.contains("<item>a</item>"));
        assert!(x.contains("<item>b</item>"));
        assert!(x.contains("<n>1</n>"));
        assert!(x.contains("<e id=\"7\"/>"));
    }

    #[test]
    fn xml_to_json_shapes() {
        let j = xml_to_json(r#"<?xml version="1.0"?><!-- c --><root id="1"><i>a</i><i>b</i><k>v &amp; w</k><e/></root>"#).unwrap();
        let v: Value = serde_json::from_str(&j).unwrap();
        assert_eq!(v["root"]["_attributes"]["id"], "1");
        assert_eq!(v["root"]["i"][0]["_text"], "a");
        assert_eq!(v["root"]["i"][1]["_text"], "b");
        assert_eq!(v["root"]["k"]["_text"], "v & w");
        assert!(v["root"]["e"].is_object());
    }
}
