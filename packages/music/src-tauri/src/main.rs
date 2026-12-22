#[cfg(target_os = "macos")]
mod titlebar_drag;

use std::net::{TcpStream, ToSocketAddrs};
use std::sync::Mutex;
use std::time::{Duration, Instant};

use tauri::{AppHandle, Manager, RunEvent};
use tauri_plugin_shell::{
    process::{CommandChild, CommandEvent},
    ShellExt,
};
use tauri_plugin_updater::UpdaterExt;

const SIDECAR_URL: &str = "http://localhost:4008/";

struct Sidecar(Mutex<Option<CommandChild>>);

fn wait_for_sidecar(url: &str, timeout: Duration) {
    let address = url
        .trim_start_matches("http://")
        .trim_end_matches('/')
        .to_socket_addrs()
        .expect("sidecar 地址无效")
        .next()
        .expect("sidecar 地址无法解析");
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
            let (mut rx, child) = app.shell().sidecar("music-server")?.spawn()?;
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

            // 窗口会在 setup 之前创建并开始加载 localhost:4008，等 sidecar 端口就绪后再导航一次，避免首次加载失败留白。
            wait_for_sidecar(SIDECAR_URL, Duration::from_secs(3));
            window.navigate(SIDECAR_URL.parse().expect("sidecar URL 无效"))?;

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
