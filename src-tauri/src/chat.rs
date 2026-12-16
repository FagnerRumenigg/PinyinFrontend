//! The window where the person talks to the AI chat they already use.
//!
//! It shows a web site, so it gets no permission over the application: the capabilities name only
//! the main window, and the `api` protocol answers only the page of the application.

use tauri::{AppHandle, Manager, Url, WebviewUrl, WebviewWindowBuilder};

pub const CHAT_WINDOW: &str = "chat";

/// The only sites this window opens; the person types nothing into the address.
const CHAT_HOSTS: [&str; 2] = ["claude.ai", "chatgpt.com"];

const WIDTH: f64 = 1000.0;
const HEIGHT: f64 = 800.0;

#[tauri::command(async)]
pub fn open_chat(app: AppHandle, url: String) -> Result<(), String> {
    let address = chat_address(&url).ok_or("Este endereço não é de um chat conhecido.")?;
    if let Some(window) = app.get_webview_window(CHAT_WINDOW) {
        window
            .navigate(address)
            .map_err(|error| error.to_string())?;
        let _ = window.unminimize();
        return window.set_focus().map_err(|error| error.to_string());
    }
    WebviewWindowBuilder::new(&app, CHAT_WINDOW, WebviewUrl::External(address))
        .title("Chat de IA")
        .inner_size(WIDTH, HEIGHT)
        .build()
        .map(|_| ())
        .map_err(|error| error.to_string())
}

/// Closes the chat along with the application, so that no window is left behind.
pub fn close(app: &AppHandle) {
    if let Some(window) = app.get_webview_window(CHAT_WINDOW) {
        let _ = window.destroy();
    }
}

/// Whether the window may go to this address: a secure one, since logins and chats travel by it.
pub fn may_show(url: &Url) -> bool {
    url.scheme() == "https"
}

fn chat_address(value: &str) -> Option<Url> {
    let url = Url::parse(value).ok()?;
    let host = url.host_str()?;
    (may_show(&url) && CHAT_HOSTS.contains(&host)).then_some(url)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn accepts_the_known_chats() {
        assert!(chat_address("https://claude.ai/new").is_some());
        assert!(chat_address("https://chatgpt.com/").is_some());
    }

    #[test]
    fn refuses_other_sites_and_insecure_addresses() {
        assert!(chat_address("https://example.com/").is_none());
        assert!(chat_address("http://claude.ai/new").is_none());
        assert!(chat_address("https://claude.ai.example.com/").is_none());
        assert!(chat_address("file:///C:/Windows/win.ini").is_none());
        assert!(chat_address("não é um endereço").is_none());
    }
}
