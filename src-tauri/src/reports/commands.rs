use super::{ReportsPageParams, ReportsParams};
use crate::platform::error::Result;

#[tauri::command]
#[specta::specta]
pub fn reports_set_enabled(params: ReportsParams) -> Result<()> {
    super::set_enabled(params.enabled);
    Ok(())
}

#[tauri::command]
#[specta::specta]
pub fn reports_set_page(params: ReportsPageParams) -> Result<()> {
    super::set_page(params.page);
    Ok(())
}
