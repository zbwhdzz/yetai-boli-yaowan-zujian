/*
 * LiquidGlassPillView —— iOS 单文件组件（Swift / UIKit）
 *
 * 渲染核心：内嵌与 Web 预览完全相同的 HTML/CSS/JS（Canvas 逐像素移植原版
 * SysTrace-GlassUI/LiquidGlassDock.java 的 AGSL shader），宿主使用系统 WKWebView。
 * 所有平台共用同一份核心与同一份内嵌 Lite 字体子集，因此视觉效果四端一致。
 * 页面写入临时目录后通过 loadFileURL 本地加载，不走内联 HTML 字符串。
 *
 * 依赖：iOS 14+（UIKit、WebKit），无第三方依赖。
 * 用法：
 *   let pill = LiquidGlassPillView(frame: CGRect(x: 20, y: 100, width: 360, height: 78))
 *   pill.setItems([
 *       .init(code: "all", label: "全部"),
 *       .init(code: "high", label: "高危"),
 *       .init(code: "err", label: "异常")
 *   ], selected: "all")
 *   pill.onPick = { code, label in print(code, label) }
 *   view.addSubview(pill)
 *
 * SwiftUI 包装：用 UIViewRepresentable 包一层，frame(height: 78) 即可。
 */
import UIKit
import WebKit

public struct LiquidGlassPillItem: Equatable {
    public let code: String
    public let label: String
    public init(code: String, label: String) {
        self.code = code
        self.label = label
    }
}


/// 弱引用代理，避免 WKUserContentController 强引用组件造成循环引用。
private final class WeakScriptMessageHandler: NSObject, WKScriptMessageHandler {
    weak var target: WKScriptMessageHandler?
    init(_ target: WKScriptMessageHandler) { self.target = target }
    func userContentController(_ userContentController: WKUserContentController,
                               didReceive message: WKScriptMessage) {
        target?.userContentController(userContentController, didReceive: message)
    }
}

public final class LiquidGlassPillView: UIView, WKScriptMessageHandler, WKNavigationDelegate {

    /// 松手选中某一项时回调（code, label）。在主线程触发。
    public var onPick: ((String, String) -> Void)?

    public static let defaultItems: [LiquidGlassPillItem] = [
        LiquidGlassPillItem(code: "all", label: "全部"),
        LiquidGlassPillItem(code: "normal", label: "正常"),
        LiquidGlassPillItem(code: "late", label: "迟到"),
        LiquidGlassPillItem(code: "early", label: "早退"),
        LiquidGlassPillItem(code: "both", label: "迟到早退")
    ]

    private static let messageName = "liquidGlassPill"
    private static let pillHeight: CGFloat = 78

    private var webView: WKWebView!
    private var items: [LiquidGlassPillItem] = LiquidGlassPillView.defaultItems
    private var selectedCode: String = LiquidGlassPillView.defaultItems[0].code
    private var themeMode: String = "light"
    private var pageReady = false

    public override init(frame: CGRect) {
        super.init(frame: frame)
        setup()
    }

    public required init?(coder: NSCoder) {
        super.init(coder: coder)
        setup()
    }

    deinit {
        webView?.configuration.userContentController.removeScriptMessageHandler(forName: LiquidGlassPillView.messageName)
        webView?.navigationDelegate = nil
    }

    public override var intrinsicContentSize: CGSize {
        CGSize(width: UIView.noIntrinsicMetric, height: Self.pillHeight)
    }

    private func setup() {
        backgroundColor = .clear
        isOpaque = false
        clipsToBounds = true

        let config = WKWebViewConfiguration()
        config.userContentController.add(WeakScriptMessageHandler(self), name: Self.messageName)
        config.userContentController.addUserScript(
            WKUserScript(source: "window.__LGP_EMBED__ = true;",
                         injectionTime: .atDocumentStart,
                         forMainFrameOnly: true)
        )

        let wv = WKWebView(frame: .zero, configuration: config)
        wv.isOpaque = false
        wv.backgroundColor = .clear
        wv.scrollView.backgroundColor = .clear
        wv.scrollView.isScrollEnabled = false
        wv.scrollView.bounces = false
        wv.scrollView.showsVerticalScrollIndicator = false
        wv.scrollView.showsHorizontalScrollIndicator = false
        wv.scrollView.contentInsetAdjustmentBehavior = .never
        wv.translatesAutoresizingMaskIntoConstraints = false
        wv.navigationDelegate = self
        addSubview(wv)
        NSLayoutConstraint.activate([
            wv.leadingAnchor.constraint(equalTo: leadingAnchor),
            wv.trailingAnchor.constraint(equalTo: trailingAnchor),
            wv.topAnchor.constraint(equalTo: topAnchor),
            wv.bottomAnchor.constraint(equalTo: bottomAnchor)
        ])
        self.webView = wv

        let minHeight = heightAnchor.constraint(equalToConstant: Self.pillHeight)
        minHeight.priority = UILayoutPriority(750)
        minHeight.isActive = true

        if let fileURL = Self.writeHTMLToTempFile() {
            wv.loadFileURL(fileURL, allowingReadAccessTo: fileURL.deletingLastPathComponent())
        } else {
            wv.loadHTMLString(lgpHTML, baseURL: URL(string: "https://liquid-glass-pill.local/"))
        }
    }

    /// 替换分类项；selected 无效或为空时沿用当前选中项（仍存在）或第一项。
    public func setItems(_ newItems: [LiquidGlassPillItem], selected: String? = nil) {
        guard !newItems.isEmpty else { return }
        items = newItems
        let wanted = selected ?? selectedCode
        if items.contains(where: { $0.code == wanted }) {
            selectedCode = wanted
        } else {
            selectedCode = items[0].code
        }
        pushItems()
    }

    /// 代码方式切换选中项（不会触发 onPick，也不会播放镜头动画）。
    public func setSelected(_ code: String) {
        guard items.contains(where: { $0.code == code }) else { return }
        selectedCode = code
        guard pageReady, webView != nil else { return }
        webView.evaluateJavaScript("window.lgpSetSelected(\(Self.jsLiteral(code)));", completionHandler: nil)
    }

    /// 当前选中项的 code。
    public func getSelectedCode() -> String { selectedCode }

    /// 切换主题："light" / "dark" / "auto"（auto 跟随系统深色模式）。
    public func setTheme(_ mode: String) {
        themeMode = mode
        pushTheme()
    }

    /// 当前主题模式："light" / "dark" / "auto"。
    public func getTheme() -> String { themeMode }

    private func pushTheme() {
        guard pageReady, webView != nil else { return }
        webView.evaluateJavaScript("window.lgpSetTheme && window.lgpSetTheme(\(Self.jsLiteral(themeMode)));", completionHandler: nil)
    }

    private static func writeHTMLToTempFile() -> URL? {
        let fm = FileManager.default
        let dir = fm.temporaryDirectory.appendingPathComponent("LiquidGlassPill", isDirectory: true)
        do {
            try fm.createDirectory(at: dir, withIntermediateDirectories: true)
            let url = dir.appendingPathComponent("index.html")
            try lgpHTML.write(to: url, atomically: true, encoding: .utf8)
            return url
        } catch {
            return nil
        }
    }

    private func pushItems() {
        guard pageReady, webView != nil else { return }
        let payload: [String: Any] = [
            "items": items.map { ["code": $0.code, "label": $0.label] },
            "selected": selectedCode
        ]
        guard let data = try? JSONSerialization.data(withJSONObject: payload),
              let json = String(data: data, encoding: .utf8) else { return }
        let js = "window.lgpSetEmbedMode && window.lgpSetEmbedMode();" +
                 "(function(p){window.lgpSetItems(p.items, p.selected);})(\(json));"
        webView.evaluateJavaScript(js, completionHandler: nil)
    }

    private static func jsLiteral(_ value: String) -> String {
        guard let data = try? JSONSerialization.data(withJSONObject: [value]),
              let wrapped = String(data: data, encoding: .utf8) else { return "\"\"" }
        return String(wrapped.dropFirst().dropLast())
    }

    // MARK: - WKScriptMessageHandler

    public func userContentController(_ userContentController: WKUserContentController,
                                      didReceive message: WKScriptMessage) {
        guard message.name == Self.messageName,
              let body = message.body as? [String: Any],
              (body["type"] as? String) == "pick",
              let code = body["code"] as? String else { return }
        let label = items.first(where: { $0.code == code })?.label ?? ""
        selectedCode = code
        let callback: () -> Void = { [weak self] in
            guard let self = self else { return }
            self.onPick?(code, label)
        }
        if Thread.isMainThread { callback() } else { DispatchQueue.main.async(execute: callback) }
    }

    // MARK: - WKNavigationDelegate

    public func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        pageReady = true
        pushItems()
        pushTheme()
    }
}

/* ===== 内嵌渲染核心（base64 编码的完整 HTML，含字体与全部 shader 逐像素移植代码） ===== */
private let lgpHTMLBase64Chunks: [String] = [
__B64_CHUNKS__
]

private let lgpHTML: String = {
    let b64 = lgpHTMLBase64Chunks.joined()
    guard let data = Data(base64Encoded: b64),
          let html = String(data: data, encoding: .utf8) else { return "" }
    return html
}()
