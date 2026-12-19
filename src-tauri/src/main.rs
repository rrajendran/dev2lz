//! Dev2lz desktop shell. All logic lives in `dev2lz-core`; this file only wires
//! it to the window. The app makes no network requests and the webview has no
//! network permissions (see `tauri.conf.json` CSP and `capabilities/`).

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use dev2lz_core::{
    store::{EditorState, Store},
    theme::{self, ThemeSet},
    tools::{self, CategoryInfo, Output, ToolInfo},
};
use serde::Serialize;
use serde_json::{Map, Value};
use std::{path::PathBuf, sync::Mutex};
use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    Manager, State, WindowEvent,
};
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_updater::UpdaterExt;

struct App {
    store: Mutex<Store>,
    themes_dir: PathBuf,
}

type Res<T> = Result<T, String>;

fn err(e: impl ToString) -> String {
    e.to_string()
}

#[derive(Serialize)]
struct Bootstrap {
    tools: Vec<ToolInfo>,
    categories: Vec<CategoryInfo>,
    favorites: Vec<String>,
    recents: Vec<dev2lz_core::store::Recent>,
    theme: String,
    last_tool: Option<String>,
    themes: ThemeSet,
    themes_dir: String,
    platform: &'static str,
}

#[tauri::command]
fn bootstrap(app: State<App>) -> Res<Bootstrap> {
    let s = app.store.lock().map_err(err)?;
    Ok(Bootstrap {
        tools: tools::list(),
        categories: tools::categories(),
        favorites: s.data.favorites.clone(),
        recents: s.data.recents.clone(),
        theme: s.data.settings.theme.clone(),
        last_tool: s.data.settings.last_tool.clone(),
        themes: theme::load_all(Some(&app.themes_dir)),
        themes_dir: app.themes_dir.display().to_string(),
        platform: std::env::consts::OS,
    })
}

#[tauri::command]
fn run_tool(id: String, text: String, params: Map<String, Value>) -> Res<Output> {
    tools::run(&id, &text, &params)
}

#[tauri::command]
fn reload_themes(app: State<App>) -> ThemeSet {
    theme::load_all(Some(&app.themes_dir))
}

#[tauri::command]
fn open_themes_dir(app: State<App>, handle: tauri::AppHandle) -> Res<()> {
    theme::seed_user_dir(&app.themes_dir).map_err(err)?;
    reveal(&handle, &app.themes_dir)
}

fn reveal(_h: &tauri::AppHandle, dir: &std::path::Path) -> Res<()> {
    let (cmd, args): (&str, Vec<&std::ffi::OsStr>) = if cfg!(target_os = "macos") {
        ("open", vec![dir.as_os_str()])
    } else if cfg!(target_os = "windows") {
        ("explorer", vec![dir.as_os_str()])
    } else {
        ("xdg-open", vec![dir.as_os_str()])
    };
    std::process::Command::new(cmd)
        .args(args)
        .spawn()
        .map(|_| ())
        .map_err(err)
}

#[tauri::command]
fn set_theme(app: State<App>, id: String) -> Res<()> {
    app.store.lock().map_err(err)?.set_theme(&id).map_err(err)
}

#[tauri::command]
fn set_last_tool(app: State<App>, id: String) -> Res<()> {
    app.store
        .lock()
        .map_err(err)?
        .set_last_tool(&id)
        .map_err(err)
}

#[tauri::command]
fn toggle_favorite(app: State<App>, id: String) -> Res<Vec<String>> {
    let mut s = app.store.lock().map_err(err)?;
    s.toggle_favorite(&id).map_err(err)?;
    Ok(s.data.favorites.clone())
}

#[tauri::command]
fn add_recent(app: State<App>, id: String) -> Res<Vec<dev2lz_core::store::Recent>> {
    let now = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    let mut s = app.store.lock().map_err(err)?;
    s.add_recent(&id, now).map_err(err)?;
    Ok(s.data.recents.clone())
}

#[tauri::command]
fn save_editor(app: State<App>, id: String, input: String, params: Map<String, Value>) -> Res<()> {
    app.store
        .lock()
        .map_err(err)?
        .save_editor(&id, EditorState { input, params })
        .map_err(err)
}

#[tauri::command]
fn get_editor(app: State<App>, id: String) -> Res<Option<EditorState>> {
    Ok(app.store.lock().map_err(err)?.data.editor.get(&id).cloned())
}

#[tauri::command]
fn clear_store(app: State<App>, what: String) -> Res<()> {
    app.store.lock().map_err(err)?.clear(&what).map_err(err)
}

#[derive(Serialize)]
struct Opened {
    name: String,
    text: String,
}

#[tauri::command]
fn open_text_file(handle: tauri::AppHandle) -> Res<Option<Opened>> {
    let Some(p) = handle.dialog().file().blocking_pick_file() else {
        return Ok(None);
    };
    let path = p.into_path().map_err(err)?;
    let text = std::fs::read_to_string(&path).map_err(err)?;
    let name = path
        .file_name()
        .map(|n| n.to_string_lossy().into_owned())
        .unwrap_or_default();
    Ok(Some(Opened { name, text }))
}

#[tauri::command]
fn save_text_file(
    handle: tauri::AppHandle,
    suggested: String,
    text: String,
) -> Res<Option<String>> {
    let Some(p) = handle
        .dialog()
        .file()
        .set_file_name(suggested)
        .blocking_save_file()
    else {
        return Ok(None);
    };
    let path = p.into_path().map_err(err)?;
    std::fs::write(&path, text).map_err(err)?;
    Ok(Some(path.display().to_string()))
}

#[derive(Serialize)]
struct UpdateInfo {
    version: String,
    current: String,
    notes: Option<String>,
}

/// The only network request the app can make, and only when the user asks for
/// it (Settings > Updates). It fetches a signed manifest from GitHub Releases;
/// no input, theme or usage data is sent.
#[tauri::command]
async fn check_update(handle: tauri::AppHandle) -> Res<Option<UpdateInfo>> {
    let updater = handle.updater().map_err(err)?;
    Ok(updater.check().await.map_err(err)?.map(|u| UpdateInfo {
        version: u.version.clone(),
        current: u.current_version.clone(),
        notes: u.body.clone(),
    }))
}

/// Download, verify the signature, install, then restart.
#[tauri::command]
async fn install_update(handle: tauri::AppHandle) -> Res<()> {
    let updater = handle.updater().map_err(err)?;
    let Some(update) = updater.check().await.map_err(err)? else {
        return Err("Already up to date".into());
    };
    update
        .download_and_install(|_, _| {}, || {})
        .await
        .map_err(err)?;
    handle.restart();
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .setup(|app| {
            let data = app.path().app_data_dir()?;
            let cfg = app.path().app_config_dir()?;
            let store = Store::open(&data)?;
            app.manage(App {
                store: Mutex::new(store),
                themes_dir: cfg.join("themes"),
            });
            if let Some(win) = app.get_webview_window("main") {
                apply_window_effects(&win);
            }
            build_tray(app)?;
            Ok(())
        })
        // Closing the window hides it; the app keeps running in the tray /
        // menu bar until "Quit" is chosen there.
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = window.hide();
            }
        })
        .invoke_handler(tauri::generate_handler![
            bootstrap,
            run_tool,
            reload_themes,
            open_themes_dir,
            set_theme,
            set_last_tool,
            toggle_favorite,
            add_recent,
            save_editor,
            get_editor,
            clear_store,
            open_text_file,
            save_text_file,
            check_update,
            install_update
        ])
        .build(tauri::generate_context!())
        .expect("error while building Dev2lz")
        .run(|app, event| {
            // macOS: clicking the Dock icon while hidden brings the window back.
            #[cfg(target_os = "macos")]
            if let tauri::RunEvent::Reopen { .. } = event {
                show_main(app);
            }
            #[cfg(not(target_os = "macos"))]
            let _ = (app, event);
        });
}

fn show_main(app: &tauri::AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.show();
        let _ = w.unminimize();
        let _ = w.set_focus();
    }
}

fn build_tray(app: &tauri::App) -> tauri::Result<()> {
    let show = MenuItem::with_id(app, "show", "Show Dev2lz", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Quit Dev2lz", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&show, &quit])?;
    let mut b = TrayIconBuilder::with_id("main")
        .tooltip("Dev2lz")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, e| match e.id.as_ref() {
            "show" => show_main(app),
            "quit" => app.exit(0),
            _ => {}
        })
        .on_tray_icon_event(|tray, e| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = e
            {
                show_main(tray.app_handle());
            }
        });
    if let Some(icon) = app.default_window_icon() {
        b = b.icon(icon.clone());
    }
    b.build(app)?;
    Ok(())
}

/// Real OS-level translucency where available; the UI falls back to a CSS-only
/// glass look on platforms/compositors that cannot do it (notably many Linux setups).
fn apply_window_effects(win: &tauri::WebviewWindow) {
    #[cfg(target_os = "macos")]
    {
        use window_vibrancy::{apply_vibrancy, NSVisualEffectMaterial};
        let _ = apply_vibrancy(win, NSVisualEffectMaterial::HudWindow, None, Some(18.0));
    }
    #[cfg(target_os = "windows")]
    {
        use window_vibrancy::{apply_acrylic, apply_mica};
        if apply_mica(win, None).is_err() {
            let _ = apply_acrylic(win, Some((18, 18, 18, 80)));
        }
    }
    #[cfg(not(any(target_os = "macos", target_os = "windows")))]
    let _ = win;
}
