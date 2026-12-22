#[cfg(target_os = "macos")]
mod titlebar_drag;

use std::net::{SocketAddr, TcpListener, TcpStream};
use std::sync::Mutex;
use std::time::{Duration, Instant};

use tauri::{AppHandle, Manager, RunEvent};
use tauri_plugin_shell::{
    process::{CommandChild, CommandEvent},
    ShellExt,
};
use tauri_plugin_updater::UpdaterExt;

struct Sidecar(Mutex<Option<CommandChild>>);

fn pick_free_port() -> u16 {
    TcpListener::bind("127.0.0.1:0")
        .expect("无法分配空闲端口")
        .local_addr()
        .expect("无法读取本地端口")
        .port()
}

fn wait_for_sidecar(address: SocketAddr, timeout: Duration) {
    let start = Instant::now();
    while start.elapsed() < timeout {
        if TcpStream::connect_timeout(&address, Duration::from_millis(100)).is_ok() {
            return;
        }
        std::thread::sleep(Duration::from_millis(50));
    }
}

fn main() {
    let app = tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .setup(|app| {
            let port = pick_free_port();
            let address = SocketAddr::from(([127, 0, 0, 1], port));
            let (mut rx, child) = app
                .shell()
                .sidecar("music-server")?
                .env("PORT", port.to_string())
                .spawn()?;
            app.manage(Sidecar(Mutex::new(Some(child))));
            tauri::async_runtime::spawn(async move {
                while let Some(event) = rx.recv().await {
                    if let CommandEvent::Stdout(line) = event {
                        print!("{}", String::from_utf8_lossy(&line));
                    }
                }
            });

            let window = app.get_webview_window("main").expect("主窗口不存在");
            #[cfg(target_os = "macos")]
            titlebar_drag::install(window.clone())?;

            wait_for_sidecar(address, Duration::from_secs(3));
            let url = format!("http://127.0.0.1:{port}/");
            window.navigate(url.parse().expect("sidecar URL 无效"))?;

            let handle = app.handle().clone();
            tauri::async_runtime::spawn(async move {
                if let Err(error) = update(handle).await {
                    eprintln!("update failed: {error}");
                }
            });
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building hero music");

    app.run(|handle, event| {
        if let RunEvent::Exit = event {
            if let Some(child) = handle.state::<Sidecar>().0.lock().unwrap().take() {
                let _ = child.kill();
            }
        }
    });
}

async fn update(app: AppHandle) -> tauri_plugin_updater::Result<()> {
    let Some(update) = app.updater()?.check().await? else {
        return Ok(());
    };
    update.download_and_install(|_, _| {}, || {}).await?;
    app.restart();
}
