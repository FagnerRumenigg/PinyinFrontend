//! The only window of the application.

use tauri::plugin::TauriPlugin;
use tauri::window::Color;
use tauri::{App, AppHandle, LogicalSize, Manager, Theme, WebviewWindow, Window, WindowEvent, Wry};

use crate::chat::{self, CHAT_WINDOW};

const MAIN_WINDOW: &str = "main";

/// Sizes the window and paints it before the page is shown.
pub fn prepare(app: &App) -> tauri::Result<()> {
    let Some(window) = app.get_webview_window(MAIN_WINDOW) else {
        return Ok(());
    };
    grow_with_the_text(app, &window)?;
    paint_like_the_theme(&window)
}

pub fn focus(app: &AppHandle) {
    if let Some(window) = app.get_webview_window(MAIN_WINDOW) {
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
}

/// The main window shows only the application: links to other places are opened by the browser.
/// The chat window follows the chat and its login, which are secure addresses.
pub fn stay_in_the_application() -> TauriPlugin<Wry> {
    tauri::plugin::Builder::new("stay-in-the-application")
        .on_navigation(|webview, url| {
            if webview.label() == CHAT_WINDOW {
                return chat::may_show(url);
            }
            let is_development = cfg!(debug_assertions) && url.host_str() == Some("localhost");
            url.host_str() == Some("tauri.localhost") || is_development
        })
        .build()
}

/// Without the main window the application has ended, even with the chat still open.
pub fn end_with_the_main_window(window: &Window, event: &WindowEvent) {
    if window.label() == MAIN_WINDOW && matches!(event, WindowEvent::Destroyed) {
        chat::close(window.app_handle());
    }
}

/// The "text size" of Windows enlarges the page, so the window has to grow by as much.
fn grow_with_the_text(app: &App, window: &WebviewWindow) -> tauri::Result<()> {
    let (Some(configured), Some(monitor)) =
        (app.config().app.windows.first(), window.current_monitor()?)
    else {
        return Ok(());
    };
    let text = text_scale();
    let screen = monitor
        .work_area()
        .size
        .to_logical::<f64>(monitor.scale_factor());
    let fitted = |width: f64, height: f64| {
        LogicalSize::new(
            (width * text).min(screen.width),
            (height * text).min(screen.height),
        )
    };
    if let (Some(width), Some(height)) = (configured.min_width, configured.min_height) {
        window.set_min_size(Some(fitted(width, height)))?;
    }
    window.set_size(fitted(configured.width, configured.height))?;
    window.center()
}

/// 1.0 when the text has its normal size.
fn text_scale() -> f64 {
    let percentage = windows_registry::CURRENT_USER
        .open("Software\\Microsoft\\Accessibility")
        .and_then(|key| key.get_u32("TextScaleFactor"))
        .unwrap_or(100);
    f64::from(percentage) / 100.0
}

/// Avoids a white flash before the page is painted.
fn paint_like_the_theme(window: &WebviewWindow) -> tauri::Result<()> {
    let background = match window.theme()? {
        Theme::Dark => Color(18, 16, 22, 255),
        _ => Color(196, 196, 193, 255),
    };
    window.set_background_color(Some(background))
}
