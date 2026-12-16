// No console window behind the application
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod api;
mod chat;
mod service;
mod window;

use std::env;
use std::path::PathBuf;
use std::sync::Arc;
use std::thread;

use tauri::webview::PageLoadEvent;
use tauri::{App, Manager, State};

use service::{BackendFiles, LocalService};

/// Points the application to another data folder, so that tests never touch the real one
const DATA_DIRECTORY_VARIABLE: &str = "BIBLIOTECA_DATA_DIR";

fn main() {
    tauri::Builder::default()
        // A second launch only brings the open window forward
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            window::focus(app)
        }))
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(window::stay_in_the_application())
        .register_asynchronous_uri_scheme_protocol("api", |context, request, responder| {
            let service = Arc::clone(&context.app_handle().state::<Arc<LocalService>>());
            thread::spawn(move || responder.respond(api::answer(&service, request)));
        })
        .invoke_handler(tauri::generate_handler![stop_backend, chat::open_chat])
        .on_window_event(window::end_with_the_main_window)
        .setup(|app| {
            app.manage(Arc::new(LocalService::new(backend_files(app)?)));
            window::prepare(app)?;
            Ok(())
        })
        // The window is only shown once painted, which avoids a white flash
        .on_page_load(|webview, payload| {
            if payload.event() == PageLoadEvent::Finished {
                let _ = webview.window().show();
            }
        })
        .run(tauri::generate_context!())
        .expect("the application could not start");
}

/// Called before an update is installed, which replaces the files the back-end is using.
#[tauri::command(async)]
fn stop_backend(service: State<'_, Arc<LocalService>>) {
    service.stop();
}

fn backend_files(app: &App) -> tauri::Result<BackendFiles> {
    // Java does not understand the long form of Windows paths
    let resources = dunce::simplified(&app.path().resource_dir()?).to_path_buf();
    let data_directory = match env::var_os(DATA_DIRECTORY_VARIABLE) {
        Some(chosen) => PathBuf::from(chosen),
        None => app.path().data_dir()?.join("Biblioteca"),
    };
    Ok(BackendFiles {
        java: resources.join("runtime/bin/javaw.exe"),
        jar: resources.join("backend/pinyin.jar"),
        data_directory,
    })
}
