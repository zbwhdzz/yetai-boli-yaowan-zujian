import AppKit

final class AppDelegate: NSObject, NSApplicationDelegate {
    var window: NSWindow!

    func applicationDidFinishLaunching(_ notification: Notification) {
        let frame = NSRect(x: 0, y: 0, width: 520, height: 240)
        let window = NSWindow(
            contentRect: frame,
            styleMask: [.titled, .closable, .miniaturizable, .resizable],
            backing: .buffered,
            defer: false
        )
        window.title = "LiquidGlassPill macOS Demo"
        window.center()

        let container = NSView(frame: frame)
        container.wantsLayer = true
        container.layer?.backgroundColor = NSColor(
            calibratedRed: 0.93, green: 0.95, blue: 0.99, alpha: 1
        ).cgColor

        let pill = LiquidGlassPillView(frame: NSRect(x: 80, y: 80, width: 360, height: 78))
        pill.setItems([
            LiquidGlassPillItem(code: "all", label: "全部"),
            LiquidGlassPillItem(code: "high", label: "高危"),
            LiquidGlassPillItem(code: "err", label: "异常"),
            LiquidGlassPillItem(code: "evt", label: "活动"),
            LiquidGlassPillItem(code: "proc", label: "进程")
        ], selected: "all")
        pill.onPick = { code, label in
            window.title = "LiquidGlassPill macOS Demo — \(code) / \(label)"
        }
        container.addSubview(pill)

        window.contentView = container
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        self.window = window
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool {
        true
    }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.run()