use super::menu::{TrayIconParams, TrayParams};
use crate::platform::error::Result;
use tauri::{AppHandle, WebviewWindow};

#[tauri::command]
#[specta::specta]
pub fn show_window(window: WebviewWindow) -> Result<()> {
    super::show(&window)
}

#[tauri::command]
#[specta::specta]
pub fn hide_window(window: WebviewWindow) -> Result<()> {
    super::hide(&window)
}

#[tauri::command]
#[specta::specta]
pub fn tray_update(app: AppHandle, params: TrayParams) -> Result<()> {
    super::menu::update(&app, &params)
}

#[tauri::command]
#[specta::specta]
pub fn tray_set_icon(app: AppHandle, params: TrayIconParams) -> Result<()> {
    super::menu::set_icon(&app, &params)
}
