//! Theme engine: JSON themes validated against a JSON Schema.
//!
//! Built-in light/dark themes are embedded; user themes are read from a folder
//! at runtime. Invalid files never crash the app: they are reported and skipped.

use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::{collections::BTreeMap, fs, path::Path};

pub const SCHEMA: &str = include_str!("../themes/theme.schema.json");
const BUILTIN: &[(&str, &str)] = &[
    (
        "glass-light",
        include_str!("../themes/builtin/glass-light.json"),
    ),
    (
        "glass-dark",
        include_str!("../themes/builtin/glass-dark.json"),
    ),
];
pub const EXAMPLE: &str = include_str!("../themes/example-sunset.json");

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum Kind {
    Light,
    Dark,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Colors {
    pub text: String,
    pub text_muted: String,
    pub accent: String,
    pub accent_text: String,
    pub danger: String,
    pub success: String,
    pub border: String,
    pub highlight: String,
    pub shadow: String,
    pub backdrop: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Glass {
    pub blur: f64,
    pub saturation: f64,
    pub opacity: f64,
    pub opacity_strong: f64,
    pub noise: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Radius {
    pub sm: f64,
    pub md: f64,
    pub lg: f64,
    pub pill: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Fonts {
    pub ui: String,
    pub mono: String,
    pub size_base: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Spacing {
    pub unit: f64,
    pub gap: f64,
    pub pad: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Motion {
    pub duration_ms: f64,
    pub easing: String,
}

impl Default for Motion {
    fn default() -> Self {
        Motion {
            duration_ms: 260.0,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)".into(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Theme {
    pub id: String,
    pub name: String,
    #[serde(default)]
    pub author: Option<String>,
    pub kind: Kind,
    pub colors: Colors,
    pub glass: Glass,
    pub radius: Radius,
    pub fonts: Fonts,
    pub spacing: Spacing,
    #[serde(default)]
    pub motion: Motion,
}

/// A theme ready for the UI, with its CSS custom properties precomputed.
#[derive(Debug, Clone, Serialize)]
pub struct ThemeEntry {
    #[serde(flatten)]
    pub theme: Theme,
    pub builtin: bool,
    pub css: BTreeMap<String, String>,
}

#[derive(Debug, Clone, Serialize)]
pub struct ThemeProblem {
    pub file: String,
    pub errors: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Default)]
pub struct ThemeSet {
    pub themes: Vec<ThemeEntry>,
    pub problems: Vec<ThemeProblem>,
}

/// Validate a JSON document against the theme schema and parse it.
pub fn parse(json: &str) -> Result<Theme, Vec<String>> {
    let doc: Value =
        serde_json::from_str(json).map_err(|e| vec![format!("not valid JSON: {e}")])?;
    let schema: Value = serde_json::from_str(SCHEMA).expect("embedded schema is valid JSON");
    let validator = jsonschema::validator_for(&schema).expect("embedded schema compiles");
    let errors: Vec<String> = validator
        .iter_errors(&doc)
        .map(|e| {
            let p = e.instance_path().to_string();
            if p.is_empty() {
                e.to_string()
            } else {
                format!("{p}: {e}")
            }
        })
        .collect();
    if !errors.is_empty() {
        return Err(errors);
    }
    serde_json::from_value(doc).map_err(|e| vec![e.to_string()])
}

impl Theme {
    /// CSS custom properties consumed by the UI stylesheet.
    pub fn css_vars(&self) -> BTreeMap<String, String> {
        let mut m = BTreeMap::new();
        let mut put = |k: &str, v: String| {
            m.insert(format!("--{k}"), v);
        };
        let c = &self.colors;
        put("text", c.text.clone());
        put("text-muted", c.text_muted.clone());
        put("accent", c.accent.clone());
        put("accent-text", c.accent_text.clone());
        put("danger", c.danger.clone());
        put("success", c.success.clone());
        put("border", c.border.clone());
        put("highlight", c.highlight.clone());
        put("shadow", c.shadow.clone());
        for (i, b) in c.backdrop.iter().enumerate() {
            put(&format!("backdrop-{}", i + 1), b.clone());
        }
        // Repeat the last stop so the stylesheet can always read backdrop-1..5.
        for i in c.backdrop.len() + 1..=5 {
            put(
                &format!("backdrop-{i}"),
                c.backdrop[c.backdrop.len() - 1].clone(),
            );
        }
        let g = &self.glass;
        put("blur", format!("{}px", g.blur));
        put("saturation", g.saturation.to_string());
        put("glass-opacity", g.opacity.to_string());
        put("glass-opacity-strong", g.opacity_strong.to_string());
        put("noise", g.noise.to_string());
        put("radius-sm", format!("{}px", self.radius.sm));
        put("radius-md", format!("{}px", self.radius.md));
        put("radius-lg", format!("{}px", self.radius.lg));
        put("radius-pill", format!("{}px", self.radius.pill));
        put("font-ui", self.fonts.ui.clone());
        put("font-mono", self.fonts.mono.clone());
        put("font-size", format!("{}px", self.fonts.size_base));
        put("space-unit", format!("{}px", self.spacing.unit));
        put("gap", format!("{}px", self.spacing.gap));
        put("pad", format!("{}px", self.spacing.pad));
        put("motion-duration", format!("{}ms", self.motion.duration_ms));
        put("motion-easing", self.motion.easing.clone());
        put(
            "color-scheme",
            match self.kind {
                Kind::Light => "light".into(),
                Kind::Dark => "dark".into(),
            },
        );
        m
    }
}

fn entry(theme: Theme, builtin: bool) -> ThemeEntry {
    let css = theme.css_vars();
    ThemeEntry {
        theme,
        builtin,
        css,
    }
}

/// Load built-in themes plus every `*.json` in `user_dir` (if it exists).
/// User themes may override a built-in by reusing its id.
pub fn load_all(user_dir: Option<&Path>) -> ThemeSet {
    let mut set = ThemeSet::default();
    for (name, json) in BUILTIN {
        match parse(json) {
            Ok(t) => set.themes.push(entry(t, true)),
            Err(e) => set.problems.push(ThemeProblem {
                file: format!("builtin:{name}"),
                errors: e,
            }),
        }
    }
    let Some(dir) = user_dir else { return set };
    let Ok(rd) = fs::read_dir(dir) else {
        return set;
    };
    let mut files: Vec<_> = rd
        .filter_map(Result::ok)
        .map(|e| e.path())
        .filter(|p| p.extension().is_some_and(|x| x == "json"))
        .collect();
    files.sort();
    for p in files {
        let file = p.file_name().unwrap().to_string_lossy().into_owned();
        match fs::read_to_string(&p) {
            Err(e) => set.problems.push(ThemeProblem {
                file,
                errors: vec![e.to_string()],
            }),
            Ok(s) => match parse(&s) {
                Err(errors) => set.problems.push(ThemeProblem { file, errors }),
                Ok(t) => {
                    set.themes.retain(|x| x.theme.id != t.id);
                    set.themes.push(entry(t, false));
                }
            },
        }
    }
    set
}

/// Write the schema and an example theme into `dir` so users can start from them.
pub fn seed_user_dir(dir: &Path) -> std::io::Result<()> {
    fs::create_dir_all(dir)?;
    let schema = dir.join("theme.schema.json.txt");
    if !schema.exists() {
        fs::write(schema, SCHEMA)?;
    }
    let ex = dir.join("example-sunset.json.disabled");
    if !ex.exists() {
        fs::write(ex, EXAMPLE)?;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn builtins_and_example_are_valid() {
        let set = load_all(None);
        assert!(set.problems.is_empty(), "{:?}", set.problems);
        let ids: Vec<_> = set.themes.iter().map(|t| t.theme.id.as_str()).collect();
        assert_eq!(ids, ["glass-light", "glass-dark"]);
        assert!(parse(EXAMPLE).is_ok());
    }

    #[test]
    fn css_vars_cover_everything() {
        let t = parse(EXAMPLE).unwrap();
        let v = t.css_vars();
        assert_eq!(v["--blur"], "36px");
        assert_eq!(v["--radius-lg"], "34px");
        assert_eq!(v["--backdrop-3"], "#c9b6ff");
        assert_eq!(v["--backdrop-5"], "#c9b6ff"); // padded
        assert_eq!(v["--gap"], "18px");
        assert_eq!(v["--color-scheme"], "light");
        assert_eq!(v["--motion-duration"], "340ms");
    }

    #[test]
    fn schema_rejects_bad_themes() {
        let mut v: Value = serde_json::from_str(EXAMPLE).unwrap();
        v["glass"]["blur"] = Value::from(500);
        v["colors"]["accent"] = Value::from("orange-ish");
        v["kind"] = Value::from("sepia");
        v.as_object_mut().unwrap().remove("radius");
        v["bogus"] = Value::from(1);
        let errs = parse(&v.to_string()).unwrap_err();
        assert!(errs.len() >= 5, "{errs:?}");
        assert!(parse("not json").is_err());
    }

    #[test]
    fn loads_user_dir_skips_invalid_and_overrides() {
        let d = tempfile::tempdir().unwrap();
        fs::write(d.path().join("good.json"), EXAMPLE).unwrap();
        fs::write(d.path().join("bad.json"), "{\"id\":\"x\"}").unwrap();
        fs::write(d.path().join("notes.txt"), "ignored").unwrap();
        let override_dark = BUILTIN[1].1.replace("Glass Dark", "My Dark");
        fs::write(d.path().join("dark.json"), override_dark).unwrap();
        let set = load_all(Some(d.path()));
        assert_eq!(set.problems.len(), 1);
        assert_eq!(set.problems[0].file, "bad.json");
        assert!(set
            .themes
            .iter()
            .any(|t| t.theme.id == "sunset-frost" && !t.builtin));
        let dark = set
            .themes
            .iter()
            .find(|t| t.theme.id == "glass-dark")
            .unwrap();
        assert_eq!(dark.theme.name, "My Dark");
        assert!(!dark.builtin);
        assert_eq!(set.themes.len(), 3);
    }

    #[test]
    fn seed_dir_is_not_loaded_as_themes() {
        let d = tempfile::tempdir().unwrap();
        seed_user_dir(d.path()).unwrap();
        let set = load_all(Some(d.path()));
        assert_eq!(set.themes.len(), 2);
        assert!(set.problems.is_empty());
    }
}
