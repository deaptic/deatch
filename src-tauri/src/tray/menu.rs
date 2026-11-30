use serde::{Deserialize, Serialize};
use tauri::image::Image;
use tauri::menu::{CheckMenuItem, IconMenuItem, Menu, MenuEvent, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIcon, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Wry};

use crate::platform::emit::emit;
use crate::platform::error::{Error, Result};

const TRAY_ID: &str = "main";
const OPEN: &str = "open";
const STREAMER_MODE: &str = "streamer-mode";
const SETTINGS: &str = "settings";
const CHECK_UPDATES: &str = "check-updates";
const QUIT: &str = "quit";

#[derive(Deserialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct TrayParams {
    pub open: String,
    pub streamer_mode: String,
    pub streamer_mode_on: bool,
    pub settings: String,
    pub check_updates: String,
    pub quit: String,
}

#[derive(Deserialize, specta::Type)]
pub struct TrayIconParams {
    pub tooltip: String,
    pub png: Option<Vec<u8>>,
}

#[derive(Clone, Copy, Serialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub enum TrayChoice {
    StreamerMode,
    Settings,
    CheckUpdates,
    Quit,
}

#[derive(Clone, Serialize, specta::Type, tauri_specta::Event)]
pub struct TrayAction(pub TrayChoice);

fn choice(id: &str) -> Option<TrayChoice> {
    match id {
        STREAMER_MODE => Some(TrayChoice::StreamerMode),
        SETTINGS => Some(TrayChoice::Settings),
        CHECK_UPDATES => Some(TrayChoice::CheckUpdates),
        QUIT => Some(TrayChoice::Quit),
        _ => None,
    }
}

fn on_menu(app: &AppHandle, event: MenuEvent) {
    let id = event.id().as_ref();
    if id == OPEN {
        super::bring_to_front(app);
    } else if let Some(choice) = choice(id) {
        emit(app, TrayAction(choice));
    }
}

fn on_icon(tray: &TrayIcon, event: TrayIconEvent) {
    if let TrayIconEvent::Click {
        button: MouseButton::Left,
        button_state: MouseButtonState::Up,
        ..
    } = event
    {
        super::bring_to_front(tray.app_handle());
    }
}

fn menu(app: &AppHandle, params: &TrayParams) -> Result<Menu<Wry>> {
    let icon = app.default_window_icon().cloned();
    Ok(Menu::with_items(
        app,
        &[
            &IconMenuItem::with_id(app, OPEN, &params.open, true, icon, None::<&str>)?,
            &PredefinedMenuItem::separator(app)?,
            &CheckMenuItem::with_id(
                app,
                STREAMER_MODE,
                &params.streamer_mode,
                true,
                params.streamer_mode_on,
                None::<&str>,
            )?,
            &MenuItem::with_id(app, SETTINGS, &params.settings, true, None::<&str>)?,
            &PredefinedMenuItem::separator(app)?,
            &MenuItem::with_id(
                app,
                CHECK_UPDATES,
                &params.check_updates,
                true,
                None::<&str>,
            )?,
            &PredefinedMenuItem::separator(app)?,
            &MenuItem::with_id(app, QUIT, &params.quit, true, None::<&str>)?,
        ],
    )?)
}

pub fn update(app: &AppHandle, params: &TrayParams) -> Result<()> {
    let menu = menu(app, params)?;
    if let Some(tray) = app.tray_by_id(TRAY_ID) {
        tray.set_menu(Some(menu))?;
        return Ok(());
    }
    let mut builder = TrayIconBuilder::with_id(TRAY_ID)
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(on_menu)
        .on_tray_icon_event(on_icon);
    if let Some(icon) = app.default_window_icon().cloned() {
        builder = builder.icon(icon);
    }
    builder.build(app)?;
    Ok(())
}

pub fn set_icon(app: &AppHandle, params: &TrayIconParams) -> Result<()> {
    let Some(tray) = app.tray_by_id(TRAY_ID) else {
        return Ok(());
    };
    let icon = match &params.png {
        Some(png) => Some(
            Image::from_bytes(png)
                .map_err(|e| Error::Invalid(e.to_string()))?
                .to_owned(),
        ),
        None => app.default_window_icon().cloned(),
    };
    tray.set_icon(icon)?;
    tray.set_tooltip(Some(&params.tooltip))?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::{choice, TrayChoice, OPEN, QUIT};

    #[test]
    fn menu_ids_map_to_choices_and_open_stays_in_rust() {
        assert!(matches!(choice(QUIT), Some(TrayChoice::Quit)));
        assert!(choice(OPEN).is_none());
        assert!(choice("unknown").is_none());
    }
}
