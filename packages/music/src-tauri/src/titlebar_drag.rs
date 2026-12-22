use objc2::{define_class, msg_send, rc::Retained, MainThreadMarker, MainThreadOnly};
use objc2_app_kit::{NSAutoresizingMaskOptions, NSEvent, NSView, NSWindow};
use objc2_foundation::{NSPoint, NSRect, NSSize};
use tauri::WebviewWindow;

const TOOLBAR_HEIGHT: f64 = 48.0;
const SIDEBAR_WIDTH: f64 = 184.0;

define_class!(
    #[unsafe(super(NSView))]
    pub struct DragStrip;

    impl DragStrip {
        #[unsafe(method(mouseDown:))]
        fn mouse_down(&self, event: &NSEvent) {
            if let Some(window) = self.window() {
                window.performWindowDragWithEvent(event);
            }
        }
    }
);

pub fn install(window: WebviewWindow) -> tauri::Result<()> {
    let mtm = MainThreadMarker::new().expect("必须在主线程安装拖拽区域");
    let ns_window = window.ns_window()?;
    let ns_window: &NSWindow = unsafe { &*(ns_window as *const NSWindow) };
    let content_view = ns_window.contentView().expect("窗口没有 contentView");

    let size = content_view.frame().size;
    let frame = NSRect::new(
        NSPoint::new(0.0, size.height - TOOLBAR_HEIGHT),
        NSSize::new(SIDEBAR_WIDTH, TOOLBAR_HEIGHT),
    );
    let strip: Retained<DragStrip> = unsafe { msg_send![DragStrip::alloc(mtm), initWithFrame: frame] };
    strip.setAutoresizingMask(NSAutoresizingMaskOptions::ViewMinYMargin);
    content_view.addSubview(&strip);
    Ok(())
}
