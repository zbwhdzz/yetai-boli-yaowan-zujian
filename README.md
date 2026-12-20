# LiquidGlassPill · 跨平台液态玻璃药丸组件

一套“**同一渲染核心 + 四端原生单文件壳**”的跨平台分类胶囊组件，支持 Windows、macOS、Android、iOS 与纯浏览器预览。

还原自 Android 项目 **SysTrace-GlassUI / LiquidGlassDock.java** 的液态玻璃效果：选中双层小药丸、长按 360ms 张开的圆角胶囊折射镜头、镜内多分类同时变蓝、胶囊与镜头之间的液态粘连（gooey）、高光与流动光带。四个平台跑的是**同一份 HTML/CSS/JS 核心、同一份内嵌字体、同一套动画时长**，原生层不重复实现任何绘制逻辑。

## 海报

<img src="docs/poster-3x4.png" alt="LiquidGlassPill 3:4 发布海报" width="460">

<img src="docs/poster-16x9.png" alt="LiquidGlassPill 16:9 开源封面" width="880">

![LiquidGlassPill 预览](docs/preview.png)

长按约 0.36 秒后出现原版胶囊折射镜头，镜内覆盖的分类会同时高亮：

![长按折射镜头](docs/preview-hold.png)

## 特性

- **四端效果一致**：同一套 Canvas 逐像素渲染核心（源自原版 `REFRACT_SHADER` / `HIGHLIGHT_SHADER` 公式），封装进四个原生单文件组件；WebView 只负责承载与回调转发。
- **液态粘连**：保留原版胶囊与镜头之间的 gooey 元球融合层，以及白霜膜、渐变 rim、底部投影、两道 -22° 流动光带。
- **长按折射镜头**：按住约 0.36 秒，原位小药丸收束、圆角胶囊镜头张开（Overshoot 1.18）；可左右拖动，覆盖到的多个分类标签同时变蓝；松手提交选中。
- **单文件、零外部资源**：每个平台组件都是一个源码文件，内嵌核心 HTML 与 GB2312 字体子集（覆盖 6763 个常用汉字 + ASCII + 常用标点），复制进项目即可用。
- **统一 API**：设置分类项、代码切换选中、读取当前选中、用户选中回调；四端命名一一对应。
- **可复现构建**：仓库包含共享核心源码、四端模板与纯 Python 构建脚本；重新构建的输出与 `dist/` 逐字节一致。

## 平台与产物

`dist/` 下的五个可运行文件：

| 文件 | 平台 | 技术栈 | 要求 |
| --- | --- | --- | --- |
| [`dist/LiquidGlassPill-Windows.cs`](dist/LiquidGlassPill-Windows.cs) | Windows | C# · WinForms · WebView2 | .NET 6+，NuGet `Microsoft.Web.WebView2`，系统已装 WebView2 Runtime（Win10/11 一般自带） |
| [`dist/LiquidGlassPill-macOS.swift`](dist/LiquidGlassPill-macOS.swift) | macOS | Swift · AppKit · WKWebView | macOS 12+，Xcode 14+，无第三方依赖 |
| [`dist/LiquidGlassPill-Android.kt`](dist/LiquidGlassPill-Android.kt) | Android | Kotlin · 系统 WebView | minSdk 21，Android System WebView 建议 ≥ 90，无第三方依赖 |
| [`dist/LiquidGlassPill-iOS.swift`](dist/LiquidGlassPill-iOS.swift) | iOS | Swift · UIKit · WKWebView | iOS 14+，Xcode 14+，无第三方依赖 |
| [`dist/LiquidGlassPill-WebPreview.html`](dist/LiquidGlassPill-WebPreview.html) | 浏览器预览 | 原生 HTML/CSS/JS | 双击用浏览器打开，即可看到与四端相同的效果 |

也可以直接下载 [最新 Release 打包](https://github.com/zbwhdzz/yetai-boli-yaowan-zujian/releases/latest) 一次拿走全部文件（zip）。

## 交互

- **点击分类**：立即切换选中项（300ms Overshoot 过渡滑动小药丸）。
- **长按约 0.36 秒**：隐藏原位小药丸，张开原版圆角胶囊折射镜头；镜头覆盖范围内的分类同时变蓝。
- **按住左右拖动**：镜头跟手移动（不磁吸），位置限制在胶囊两端之间。
- **松手**：镜头收束到指向的分类并提交，触发选中回调。
- **Esc / 指针取消**：放弃本次选择，回到原选中项。

## 统一 API

| 能力 | Windows (C#) | macOS / iOS (Swift) | Android (Kotlin) |
| --- | --- | --- | --- |
| 设置分类项 | `SetItems(items, selected?)` | `setItems(_:selected:)` | `setItems(newItems, selected?)` |
| 代码切换选中 | `SetSelected(code)` | `setSelected(_:)` | `setSelected(code)` |
| 读取当前选中 | `GetSelectedCode()` | `getSelectedCode()` | `getSelectedCode()` |
| 用户选中回调 | `Picked` 事件 | `onPick` 闭包 | `onPick` 回调 |
| 单项类型 | `LiquidGlassPillItem(code, label)` | `LiquidGlassPillItem(code:label:)` | `LiquidGlassPillItem(code, label)` |

说明：

- `setItems` 会重建组件并重新量宽度；`selected` 无效时沿用当前选中（仍存在时）或回退到第一项。
- `setSelected` 只切换选中态，不触发 `onPick`，也不播放镜头动画，适合程序状态同步。
- `onPick` / `Picked` 只在用户点击或长按拖选改变了选中项时触发，回调 `(code, label)`。
- 默认分类为 `全部 / 正常 / 迟到 / 早退 / 迟到早退`，可改成 `全部 / 高危 / 异常 / 活动 / 进程` 等任意标签。
- 组件高度固定 **78**（dp / pt / CSS px 均按逻辑单位 1:1）；宽度自适应给出区域并水平居中。默认 5 项约需 334，原版 5 项示例约需 310；建议给至少 360 的宽度。
- 建议 3–6 项；本组件未包含原版的横向列表自动滚动，项太多会超出可视宽度。

## 平台接入

### Windows（C# · WinForms + WebView2）

把 `LiquidGlassPill-Windows.cs` 加入工程。csproj 节选：

```xml
<PropertyGroup>
  <TargetFramework>net6.0-windows</TargetFramework>
  <UseWindowsForms>true</UseWindowsForms>
  <Nullable>enable</Nullable>
</PropertyGroup>
<ItemGroup>
  <PackageReference Include="Microsoft.Web.WebView2" Version="1.0.2792.45" />
</ItemGroup>
```

```csharp
using LiquidGlassPill;

var pill = new LiquidGlassPillControl { Width = 360 };
pill.SetItems(new[]
{
    new LiquidGlassPillItem("all", "全部"),
    new LiquidGlassPillItem("high", "高危"),
    new LiquidGlassPillItem("err", "异常"),
    new LiquidGlassPillItem("evt", "活动"),
    new LiquidGlassPillItem("proc", "进程")
}, selected: "all");
pill.Picked += (_, e) => MessageBox.Show($"{e.Code} / {e.Label}");
this.Controls.Add(pill);   // 放到任意 Form / Panel / UserControl 里，顶部对齐即可
```

组件高度固定 78；把 `Width` 设成需要的值，内部 WebView 自动铺满并水平居中。运行机器需要 WebView2 Runtime；初始化失败可读 `pill.LastError`。

### macOS（Swift · AppKit + WKWebView）

把 `LiquidGlassPill-macOS.swift` 加入 macOS target：

```swift
let pill = LiquidGlassPillView(frame: NSRect(x: 20, y: 100, width: 360, height: 78))
pill.setItems([
    .init(code: "all", label: "全部"),
    .init(code: "high", label: "高危"),
    .init(code: "err", label: "异常")
], selected: "all")
pill.onPick = { code, label in
    print(code, label)
}
window.contentView?.addSubview(pill)
```

使用 Auto Layout 时给宽度约束即可，高度由 `intrinsicContentSize` 固定为 78。WKWebView 已清除不透明底色，药丸可透出宿主窗口/父视图背景。

### iOS（Swift · UIKit / SwiftUI）

把 `LiquidGlassPill-iOS.swift` 加入 iOS target（UIKit）：

```swift
let pill = LiquidGlassPillView(frame: CGRect(x: 20, y: 100, width: 360, height: 78))
pill.setItems([
    .init(code: "all", label: "全部"),
    .init(code: "high", label: "高危"),
    .init(code: "err", label: "异常")
], selected: "all")
pill.onPick = { code, label in
    print(code, label)
}
view.addSubview(pill)
```

SwiftUI 包装：

```swift
struct LiquidGlassPillRepresentable: UIViewRepresentable {
    var items: [LiquidGlassPillItem]
    var selected: String?
    var onPick: (String, String) -> Void

    func makeUIView(context: Context) -> LiquidGlassPillView {
        let view = LiquidGlassPillView()
        view.setItems(items, selected: selected)
        view.onPick = onPick
        return view
    }

    func updateUIView(_ uiView: LiquidGlassPillView, context: Context) {
        uiView.setItems(items, selected: selected)
    }
}

// 使用：LiquidGlassPillRepresentable(items: [...], selected: "all") { code, label in ... }
//       .frame(height: 78)
//       .padding(.horizontal, 16)
```

### Android（Kotlin · 系统 WebView）

把 `LiquidGlassPill-Android.kt` 放进模块源码目录，按需要修改文件顶部的 `package` 名（示例为 `com.example.liquidglasspill`）。无需 Gradle 第三方依赖。

```kotlin
val pill = LiquidGlassPillView(this)
pill.setItems(listOf(
    LiquidGlassPillItem("all", "全部"),
    LiquidGlassPillItem("high", "高危"),
    LiquidGlassPillItem("err", "异常"),
    LiquidGlassPillItem("evt", "活动"),
    LiquidGlassPillItem("proc", "进程")
), selected = "all")
pill.onPick = { code, label -> Log.d("Pill", "$code / $label") }

// 纵向容器里直接加；宽度用 MATCH_PARENT，并给容器左右留出至少 360dp 的可用宽度
container.addView(pill)
```

组件高度固定 78dp，宽度自适应父容器并水平居中。`setItems` 前内部已有一组默认项，进入页面即可显示；之后调用 `setItems` 会替换内容。如果父容器是 `LinearLayout(horizontal)`，请显式给 `LayoutParams(dp(360), dp(78))`。

### 浏览器预览

直接用浏览器打开 `dist/LiquidGlassPill-WebPreview.html`。也支持以透明嵌入模式加载：

- URL 加 `#embed` 或 `?embed=1`，或加载前设置 `window.__LGP_EMBED__ = true`；
- 提供 `lgpSetItems(items, selected?)`、`lgpSetSelected(code)`、`lgpGetSelected()`；
- 选中事件通过 `liquid-glass-pill-pick`（`CustomEvent`）派发。

## 工作原理

```text
src/core/liquid-glass-dock.js ─┐
src/core/liquid-glass-dock.css ─┼─ scripts/build_core.py ─► dist/LiquidGlassPill-WebPreview.html
src/fonts/NotoSansCJKsc-...woff2 ┘                                │
                                                                   ├─ scripts/make_wrappers.py
                                                                   ▼
                             ┌───────────────┬───────────────┬───────────────┬───────────────┐
                             │ Windows (.cs) │ macOS (.swift)│ iOS (.swift)  │ Android (.kt) │
                             └───────────────┴───────────────┴───────────────┴───────────────┘
                              各自内嵌同一份核心 HTML（base64），只做 WebView 承载与 JS 桥接
```

- **渲染核心**：`src/core/liquid-glass-dock.js` 保留原版 `LiquidGlassDock.java` 的尺寸常量、圆角胶囊镜头几何、360ms 长按状态机、280ms Overshoot(1.18) 张开、210ms / 170ms 收束；并把 `REFRACT_SHADER`（24px 边缘折射带）与 `HIGHLIGHT_SHADER`（流场高光）逐公式转成 Canvas 2D 像素渲染。
- **字体锁定**：内嵌 Noto Sans CJK SC Medium 的 GB2312 WOFF2 子集，使各平台文字测量、胶囊宽度完全一致，不依赖系统字体。
- **原生壳**：只做三件事——创建系统 WebView、注入内嵌 HTML、通过桥接转发 `setItems` / `setSelected` / `pick`。没有第二套绘制代码。
- **对照原版**：`src/reference/SysTrace-GlassUI/LiquidGlassDock.java` 是作者原 Android 源码，放在仓库里方便逐段核对。

## 自定义与重新构建

修改以下任一文件后重新构建即可：

| 想改什么 | 改哪里 |
| --- | --- |
| 颜色、时长、几何、默认项、交互逻辑 | `src/core/liquid-glass-dock.js`、`src/core/liquid-glass-dock.css` |
| 单个平台的外壳/API/包名 | `src/wrappers/*.tpl` |
| 内嵌字体 | 替换 `src/fonts/NotoSansCJKsc-Medium-GB2312.woff2` |

构建只依赖 Python 3 标准库：

```bash
bash scripts/build_all.sh
# 等价于：
# python3 scripts/build_core.py      # 生成 dist/LiquidGlassPill-WebPreview.html
# python3 scripts/make_wrappers.py   # 生成四个原生单文件组件
```

脚本是确定性的：同一份源码重新构建，`dist/` 五个文件与仓库中提交的版本逐字节一致。

### 自定义标签与字体

- 每个分类 `label` 建议用 2–6 个汉字；宽度按原版规则 `max(54, 文本宽 + 28)` 自动计算，胶囊总宽同步伸缩。
- 内嵌字体覆盖 GB2312 全部 6763 个常用汉字 + ASCII + 常用标点，绝大多数中文标签都能四端等宽。
- 若使用生僻字、emoji 或其它语言，会回退到系统字体，可能造成极小的字宽差异；需要严格等宽时，请把所需字符补进字体子集后替换 `src/fonts/` 中的文件再重建。

## 仓库结构

```text
LiquidGlassPill/
├── dist/                        # 构建产物：四端单文件组件 + Web 预览（已提交，可直接使用）
├── docs/                        # 海报、预览截图
├── scripts/
│   ├── build_core.py            # 核心 CSS/JS/字体 → 单文件 Web 核心
│   ├── make_wrappers.py         # 核心 base64 → 四个原生单文件壳
│   └── build_all.sh             # 一键重建
├── src/
│   ├── core/                    # 共享渲染核心 JS / CSS
│   ├── wrappers/                # Windows / macOS / iOS / Android 模板
│   ├── fonts/                   # 内嵌字体子集 + OFL 许可
│   └── reference/               # 原版 SysTrace-GlassUI/LiquidGlassDock.java（对照用）
├── tests/                       # Playwright 自动化验证脚本（可选）
├── LICENSE                      # MIT
└── NOTICE.md                    # 归属与第三方字体说明
```

## 验证情况与已知限制

- **已验证**：共享渲染核心（即 `LiquidGlassPill-WebPreview.html`）在 Chromium 无头浏览器中完成自动化验证：默认项/自定义项布局、点击切换、360ms 长按出镜、圆角胶囊镜头 Canvas 绘制、拖动多标签高亮、松手提交回调、`setItems` / `setSelected`、透明 embed 模式、原生桥接消息格式。`tests/test_core.js` 与 `tests/test_bridge.js` 可复跑。
- **尚未交叉编译**：四个原生壳是标准平台 API 的单文件源码，但本仓库的 Linux 构建环境没有 Windows / macOS / iOS / Android SDK，因此未在 CI 中编译四端工程，也未在真机运行；首次集成请用对应平台 SDK 编译。它们内嵌的 HTML 负载已做 SHA-256 校验，与已验证的核心逐字节一致。
- **WebView 差异**：各平台系统 WebView 内核版本不同，可能带来亚像素级抗锯齿差别；折射、粘连、多标签高亮、动效时长与逻辑一致。
- **横向滚动**：未包含原版 `CurvedFadeScrollView` 的横向自动滚动；建议 3–6 项。

## License

[MIT](LICENSE) © 2026 [zbwhdzz](https://github.com/zbwhdzz)

本项目及其衍生来源 [SysTrace-GlassUI](src/reference/SysTrace-GlassUI/LiquidGlassDock.java) 均为作者原创作品。内嵌字体 Noto Sans CJK SC Medium 子集遵循 [SIL OFL 1.1](src/fonts/OFL.txt)。