// GoonCord in Rust (preview): a Tauri window on discord.com with Vencord's web build injected.
// The remote page gets no access to Tauri commands.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    webview::NewWindowResponse,
    AppHandle, Manager, WebviewUrl, WebviewWindowBuilder, WindowEvent,
};

const SHIM: &str = include_str!("../inject/shim.js");
const VENCORD: &str = include_str!("../vencord/Vencord.user.js");
const GOON: &str = include_str!("../inject/goon.js");

/// Everything that runs before Discord's own scripts, only on Discord hosts. It has to be a function:
/// Vencord's userscript expects its `var`s to stay local.
fn injected_script() -> String {
    format!(
        "(() => {{\nif (!/^((canary|ptb)\\.)?discord\\.com$/.test(location.hostname)) return;\n{SHIM}\n{VENCORD}\n;{GOON}\n}})();"
    )
}

fn show_main(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
}

fn main() {
    tauri::Builder::default()
        // must be the first plugin. Keyed on the identifier, so Canary has its own instance
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| show_main(app)))
        .setup(|app| {
            let canary = app.config().identifier.ends_with(".canary");
            let name = if canary { "GoonCord Canary" } else { "GoonCord" };
            let url = if canary { "https://canary.discord.com/app" } else { "https://discord.com/app" };

            let window = WebviewWindowBuilder::new(app, "main", WebviewUrl::External(url.parse()?));
            // Passing arguments replaces the defaults of the webview library, so they are repeated here
            #[cfg(feature = "smoke-test")]
            let window = window.additional_browser_args(
                "--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection --remote-debugging-port=9222",
            );
            window
                .title(name)
                .inner_size(1280.0, 720.0)
                .min_inner_size(940.0, 500.0)
                .initialization_script(&injected_script())
                // lets Discord handle dropped files itself
                .disable_drag_drop_handler()
                // links open in the normal browser
                .on_new_window(|url, _features| {
                    if matches!(url.scheme(), "http" | "https") {
                        let _ = open::that_detached(url.as_str());
                    }
                    NewWindowResponse::Deny
                })
                .build()?;

            let show = MenuItem::with_id(app, "show", "Öffnen", true, None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", "Beenden", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&show, &quit])?;

            TrayIconBuilder::new()
                .icon(app.default_window_icon().expect("bundled icon").clone())
                .tooltip(name)
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "show" => show_main(app),
                    "quit" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        show_main(tray.app_handle());
                    }
                })
                .build(app)?;

            Ok(())
        })
        // closing the window keeps the app in the tray
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = window.hide();
            }
        })
        .run(tauri::generate_context!())
        .expect("failed to run GoonCord");
}
