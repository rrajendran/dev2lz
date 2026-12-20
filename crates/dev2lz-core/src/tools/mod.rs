//! Tool registry. Each tool is a plain function over text plus typed options.

use serde::Serialize;
use serde_json::{Map, Value};

mod convert;
mod encoding;
mod format;
mod generate;
mod hashing;
mod jira;
mod text;
mod words;

/// Category ids, in display order (same order as the Electron app's metadata).
pub const CATEGORIES: &[(&str, &str)] = &[
    ("formatters", "Formatters"),
    ("file_conversion", "File conversion"),
    ("generators", "Generators"),
    ("case_conversion", "Case conversion"),
    ("whitespace", "Whitespace"),
    ("encoding_and_decoding", "Encoding & decoding"),
    ("character_transformations", "Character transformations"),
    ("cleanup_and_sanitization", "Cleanup & sanitization"),
    ("search_and_replace", "Search & replace"),
    ("text_numeric", "Text & numbers"),
    ("hashing", "Hashing"),
    ("diagrams", "Diagrams"),
    ("escaping", "Escaping"),
];

/// How the UI should present an option control.
#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum ParamKind {
    Number,
    Bool,
    Select,
    Text,
}

#[derive(Debug, Clone, Serialize)]
pub struct Param {
    pub name: &'static str,
    pub label: &'static str,
    pub kind: ParamKind,
    pub default: Value,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub options: Vec<&'static str>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub min: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub max: Option<f64>,
}

impl Param {
    pub fn number(name: &'static str, label: &'static str, def: f64, min: f64, max: f64) -> Self {
        Param {
            name,
            label,
            kind: ParamKind::Number,
            default: Value::from(def),
            options: vec![],
            min: Some(min),
            max: Some(max),
        }
    }
    pub fn boolean(name: &'static str, label: &'static str, def: bool) -> Self {
        Param {
            name,
            label,
            kind: ParamKind::Bool,
            default: Value::from(def),
            options: vec![],
            min: None,
            max: None,
        }
    }
    pub fn select(
        name: &'static str,
        label: &'static str,
        def: &'static str,
        options: &[&'static str],
    ) -> Self {
        Param {
            name,
            label,
            kind: ParamKind::Select,
            default: Value::from(def),
            options: options.to_vec(),
            min: None,
            max: None,
        }
    }
    pub fn text(name: &'static str, label: &'static str, def: &'static str) -> Self {
        Param {
            name,
            label,
            kind: ParamKind::Text,
            default: Value::from(def),
            options: vec![],
            min: None,
            max: None,
        }
    }
}

/// How the output should be previewed.
#[derive(Debug, Clone, Copy, Serialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum Preview {
    None,
    Markdown,
    Mermaid,
}

/// Input handed to a tool.
pub struct Input<'a> {
    pub text: &'a str,
    pub params: &'a Map<String, Value>,
}

impl Input<'_> {
    pub fn str(&self, name: &str, default: &str) -> String {
        self.params
            .get(name)
            .and_then(Value::as_str)
            .map(str::to_owned)
            .unwrap_or_else(|| default.to_owned())
    }
    pub fn num(&self, name: &str, default: f64) -> f64 {
        match self.params.get(name) {
            Some(Value::Number(n)) => n.as_f64().unwrap_or(default),
            Some(Value::String(s)) => s.trim().parse().unwrap_or(default),
            _ => default,
        }
    }
    pub fn int(&self, name: &str, default: i64, min: i64, max: i64) -> i64 {
        (self.num(name, default as f64) as i64).clamp(min, max)
    }
    pub fn flag(&self, name: &str, default: bool) -> bool {
        self.params
            .get(name)
            .and_then(Value::as_bool)
            .unwrap_or(default)
    }
}

#[derive(Debug, Clone, Serialize, Default, PartialEq)]
pub struct Output {
    pub output: String,
    /// Optional rendered HTML (markdown preview).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub rendered: Option<String>,
}

impl From<String> for Output {
    fn from(output: String) -> Self {
        Output {
            output,
            rendered: None,
        }
    }
}

pub type RunFn = fn(&Input) -> Result<Output, String>;

pub struct Tool {
    pub id: &'static str,
    pub name: &'static str,
    pub category: &'static str,
    pub description: &'static str,
    pub mode: &'static str,
    pub preview: Preview,
    pub no_input: bool,
    pub params: Vec<Param>,
    pub run: RunFn,
}

/// Serializable tool metadata for the UI.
#[derive(Debug, Clone, Serialize)]
pub struct ToolInfo {
    pub id: &'static str,
    pub name: &'static str,
    pub category: &'static str,
    pub description: &'static str,
    pub mode: &'static str,
    pub preview: Preview,
    pub no_input: bool,
    pub params: Vec<Param>,
}

#[derive(Debug, Clone, Serialize)]
pub struct CategoryInfo {
    pub id: &'static str,
    pub name: &'static str,
}

pub(crate) fn tool(
    id: &'static str,
    name: &'static str,
    category: &'static str,
    description: &'static str,
    run: RunFn,
) -> Tool {
    Tool {
        id,
        name,
        category,
        description,
        mode: "text",
        preview: Preview::None,
        no_input: false,
        params: vec![],
        run,
    }
}

impl Tool {
    /// The tool generates output from options alone; the UI hides the input pane.
    pub fn no_input(mut self) -> Self {
        self.no_input = true;
        self
    }
    pub(crate) fn mode(mut self, mode: &'static str) -> Self {
        self.mode = mode;
        self
    }
    pub(crate) fn params(mut self, params: Vec<Param>) -> Self {
        self.params = params;
        self
    }
    pub(crate) fn preview(mut self, p: Preview) -> Self {
        self.preview = p;
        self
    }
}

/// Every built-in tool.
pub fn registry() -> Vec<Tool> {
    let mut all = Vec::new();
    all.extend(format::tools());
    all.extend(convert::tools());
    all.extend(jira::tools());
    all.extend(generate::tools());
    all.extend(text::tools());
    all.extend(encoding::tools());
    all.extend(hashing::tools());
    all.extend(format::diagram_tools());
    all.extend(text::escaping_tools());
    all
}

pub fn categories() -> Vec<CategoryInfo> {
    CATEGORIES
        .iter()
        .map(|(id, name)| CategoryInfo { id, name })
        .collect()
}

pub fn list() -> Vec<ToolInfo> {
    let mut v: Vec<ToolInfo> = registry()
        .into_iter()
        .map(|t| ToolInfo {
            id: t.id,
            name: t.name,
            category: t.category,
            description: t.description,
            mode: t.mode,
            preview: t.preview,
            no_input: t.no_input,
            params: t.params,
        })
        .collect();
    let order = |c: &str| CATEGORIES.iter().position(|(id, _)| *id == c).unwrap_or(99);
    v.sort_by_key(|t| order(t.category)); // stable: keeps in-category order
    v
}

/// Run a tool by id.
pub fn run(id: &str, text: &str, params: &Map<String, Value>) -> Result<Output, String> {
    let t = registry()
        .into_iter()
        .find(|t| t.id == id)
        .ok_or_else(|| format!("Unknown tool: {id}"))?;
    (t.run)(&Input { text, params })
}
