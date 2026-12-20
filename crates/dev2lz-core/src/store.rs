//! Local JSON persistence: settings, favorites, recents and editor state.
//! Everything lives in one file inside the app's data directory.

use serde::{Deserialize, Serialize};
use serde_json::{Map, Value};
use std::{
    collections::BTreeMap,
    fs,
    io::Write,
    path::{Path, PathBuf},
};

pub const MAX_RECENTS: usize = 20;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct Recent {
    pub tool_id: String,
    pub used_at: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default, PartialEq)]
pub struct EditorState {
    #[serde(default)]
    pub input: String,
    #[serde(default)]
    pub params: Map<String, Value>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct Settings {
    /// "system" or a theme id.
    pub theme: String,
    #[serde(default)]
    pub last_tool: Option<String>,
}

impl Default for Settings {
    fn default() -> Self {
        Settings {
            theme: "system".into(),
            last_tool: None,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct Data {
    #[serde(default)]
    pub settings: Settings,
    #[serde(default)]
    pub favorites: Vec<String>,
    #[serde(default)]
    pub recents: Vec<Recent>,
    #[serde(default)]
    pub editor: BTreeMap<String, EditorState>,
}

pub struct Store {
    path: PathBuf,
    pub data: Data,
}

impl Store {
    /// Open (or start empty) the store in `dir`. A corrupt file is kept as `.bak`.
    pub fn open(dir: &Path) -> std::io::Result<Store> {
        fs::create_dir_all(dir)?;
        let path = dir.join("state.json");
        let data = match fs::read_to_string(&path) {
            Ok(s) => serde_json::from_str(&s).unwrap_or_else(|_| {
                let _ = fs::copy(&path, dir.join("state.json.bak"));
                Data::default()
            }),
            Err(_) => Data::default(),
        };
        Ok(Store { path, data })
    }

    fn save(&self) -> std::io::Result<()> {
        let tmp = self.path.with_extension("json.tmp");
        let mut f = fs::File::create(&tmp)?;
        f.write_all(serde_json::to_string_pretty(&self.data)?.as_bytes())?;
        f.sync_all()?;
        fs::rename(tmp, &self.path)
    }

    pub fn set_theme(&mut self, id: &str) -> std::io::Result<()> {
        self.data.settings.theme = id.to_string();
        self.save()
    }

    pub fn set_last_tool(&mut self, id: &str) -> std::io::Result<()> {
        self.data.settings.last_tool = Some(id.to_string());
        self.save()
    }

    pub fn toggle_favorite(&mut self, id: &str) -> std::io::Result<bool> {
        let now_fav = if let Some(p) = self.data.favorites.iter().position(|f| f == id) {
            self.data.favorites.remove(p);
            false
        } else {
            self.data.favorites.push(id.to_string());
            true
        };
        self.save()?;
        Ok(now_fav)
    }

    pub fn add_recent(&mut self, id: &str, now: u64) -> std::io::Result<()> {
        self.data.recents.retain(|r| r.tool_id != id);
        self.data.recents.insert(
            0,
            Recent {
                tool_id: id.into(),
                used_at: now,
            },
        );
        self.data.recents.truncate(MAX_RECENTS);
        self.save()
    }

    pub fn save_editor(&mut self, tool_id: &str, st: EditorState) -> std::io::Result<()> {
        self.data.editor.insert(tool_id.into(), st);
        self.save()
    }

    pub fn clear(&mut self, what: &str) -> std::io::Result<()> {
        match what {
            "favorites" => self.data.favorites.clear(),
            "recents" => self.data.recents.clear(),
            "editor" => self.data.editor.clear(),
            _ => self.data = Data::default(),
        }
        self.save()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn persists_between_opens() {
        let d = tempfile::tempdir().unwrap();
        {
            let mut s = Store::open(d.path()).unwrap();
            assert!(s.toggle_favorite("json-formatter").unwrap());
            s.set_theme("glass-dark").unwrap();
            s.save_editor(
                "slugify",
                EditorState {
                    input: "Hi There".into(),
                    params: Map::new(),
                },
            )
            .unwrap();
        }
        let s = Store::open(d.path()).unwrap();
        assert_eq!(s.data.favorites, ["json-formatter"]);
        assert_eq!(s.data.settings.theme, "glass-dark");
        assert_eq!(s.data.editor["slugify"].input, "Hi There");
    }

    #[test]
    fn favorites_toggle_and_recents_cap() {
        let d = tempfile::tempdir().unwrap();
        let mut s = Store::open(d.path()).unwrap();
        assert!(s.toggle_favorite("a").unwrap());
        assert!(!s.toggle_favorite("a").unwrap());
        for n in 0..30 {
            s.add_recent(&format!("t{n}"), n).unwrap();
        }
        s.add_recent("t29", 99).unwrap();
        assert_eq!(s.data.recents.len(), MAX_RECENTS);
        assert_eq!(s.data.recents[0].tool_id, "t29");
        assert_eq!(
            s.data.recents.iter().filter(|r| r.tool_id == "t29").count(),
            1
        );
    }

    #[test]
    fn corrupt_file_is_backed_up() {
        let d = tempfile::tempdir().unwrap();
        fs::write(d.path().join("state.json"), "{not json").unwrap();
        let s = Store::open(d.path()).unwrap();
        assert_eq!(s.data.settings.theme, "system");
        assert!(d.path().join("state.json.bak").exists());
    }
}
