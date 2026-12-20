# LiquidGlassPill · 跨平台液态玻璃胶囊 / 药丸组件

[![build-check](https://github.com/zbwhdzz/yetai-boli-yaowan-zujian/actions/workflows/ci.yml/badge.svg)](https://github.com/zbwhdzz/yetai-boli-yaowan-zujian/actions/workflows/ci.yml)

**简体中文** | [English](README.en.md)

一套“**同一渲染核心 + 四端原生单文件壳**”的跨平台**液态玻璃胶囊 / 药丸形分段控件**（Liquid Glass pill / capsule segmented control），支持 Windows、macOS、Android、iOS 与纯浏览器预览。

还原自 Android 项目 **[SysTrace](https://github.com/zbwhdzz/SysTrace)**（`com.systrace.hook`）的液态玻璃分类胶囊（`LiquidGlassDock.java`）效果：选中双层小药丸、长按 360ms 张开的圆角胶囊折射镜头、镜内多分类同时变蓝、胶囊与镜头之间的液态粘连（gooey）、高光与流动光带。四个平台跑的是**同一份 HTML/CSS/JS 核心、同一份内嵌字体、同一套动画时长**，原生层不重复实现任何绘制逻辑。

> 关于命名：“液态玻璃 / Liquid Glass”描述的是折射、粘连、高光这套材质效果；“药丸 / 胶囊 / pill / capsule”描述的是控件外形——两者结合才是完整定位：**液态玻璃风格的胶囊 / 药丸分段控件**，也可搜索 `Liquid Glass Capsule`、`Liquid Glass Pill`、`segmented control`、`pill tab bar`。

## English overview

**LiquidGlassPill** is a cross-platform **Liquid Glass pill / capsule segmented control** for Windows (C# WinForms + WebView2), macOS (AppKit + WKWebView), iOS (UIKit + WKWebView), Android (Kotlin WebView) and plain Web. It features a long-press refractive glass lens, gooey metaball adhesion, light/dark/auto themes, keyboard accessibility, and one shared Canvas rendering core. Read the full English documentation in [README.en.md](README.en.md).

## 相关项目：SysTrace 系统活动审计

本组件源自 **[zbwhdzz/SysTrace](https://github.com/zbwhdzz/SysTrace)** —— Android 全系统活动审计台（Magisk / KernelSU / APatch 只读采集 + LSPosed Hook + 液态玻璃审计台）。想查看这套液态玻璃胶囊在原 App 里的实际形态、原生 Android 实现（`LiquidGlassDock.java` 及完整 UI 组件）与安装包，请访问宿主项目。

## 海报

<img src="https://github.com/user-attachments/assets/a0dddbf2-334e-4126-a3a8-4dce9e144c6f" alt="LiquidGlassPill 3:4 发布海报" width="460">

<img src="https://github.com/user-attachments/assets/f65a5c1b-50c1-45b0-a0e5-b985ed8ca72c" alt="LiquidGlassPill 16:9 开源封面" width="880">

![LiquidGlassPill 预览](https://github.com/user-attachments/assets/94fbf757-4d6c-4c76-a85a-d8acae9e1d99)

长按约 0.36 秒后出现原版胶囊折射镜头，镜内覆盖的分类会同时高亮：

![长按折射镜头](https://github.com/user-attachments/assets/ec224d5d-021d-4b66-8e10-55ad7bdea59f)

## 特性

- **四端效果一致**：同一套 Canvas 逐像素渲染核心（源自原版 `REFRACT_SHADER` / `HIGHLIGHT_SHADER` 公式），封装进四个原生单文件组件；WebView 只负责承载与回调转发。
- **液态粘连**：保留原版胶囊与镜头之间的 gooey 元球融合层，以及白霜膜、渐变 rim、底部投影、两道 -22° 流动光带。
- **长按折射镜头**：按住约 0.36 秒，原位小药丸收束、圆角胶囊镜头张开（Overshoot 1.18）；可左右拖动，覆盖到的多个分类标签同时变蓝；松手提交选中。
- **轻量单文件**：每个平台组件都是一个源码文件，内嵌核心 HTML 与 **Lite 字体子集**；Web 核心约 108 KB，四端源码各约 150 KB，不再是 MB 级负载。
- **主题**：支持 `light` / `dark` / `auto`（跟随系统 `prefers-color-scheme` 并实时响应切换），四端与 Web 共用同一套配色变量。
- **键盘与读屏**：`tablist` / `tab` 语义、`aria-selected`、roving `tabindex`、方向键 / Home / End / Enter / Space 操作，以及 `aria-label` 可配置。
- **统一 API**：设置分类项、代码切换选中、读取当前选中、切换主题、用户选中回调；四端命名一一对应，回调统一为 `(code, label)`。
- **可复现构建**：仓库包含共享核心源码、四端模板、最小示例工程与 CI 构建矩阵；重新构建的输出与 `dist/` 逐字节一致。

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

### 原生壳如何加载页面

为了绕开 `NavigateToString` 2 MB 上限和 Chromium data URL 2 MB 限制，四个壳不再把整份 HTML 塞进内联字符串加载，而是解码内嵌负载后走本地资源机制（仍然保持“每个平台一个源码文件”的单文件形态）：

- **Windows**：把 HTML 写入 `%TEMP%/LiquidGlassPill/v1/index.html`，用 `SetVirtualHostNameToFolderMapping` 映射为 `https://lgp.local/`。
- **macOS / iOS**：把 HTML 写入临时目录 `LiquidGlassPill/index.html`，用 `loadFileURL(_:allowingReadAccessTo:)` 加载。
- **Android**：加载 `https://liquid-glass-pill.local/index.html`，由 `WebViewClient.shouldInterceptRequest` 从内存返回 `WebResourceResponse`。

内嵌字体默认是按核心与示例标签生成的 **Lite 子集（约 41 KB）**，因此整份 HTML 约 108 KB，上述限制已远离。

## 交互

- **点击分类**：立即切换选中项（300ms Overshoot 过渡滑动小药丸）。
- **长按约 0.36 秒**：隐藏原位小药丸，张开原版圆角胶囊折射镜头；镜头覆盖范围内的分类同时变蓝。
- **按住左右拖动**：镜头跟手移动（不磁吸），位置限制在胶囊两端之间。
- **松手**：镜头收束到指向的分类并提交，触发选中回调。
- **Esc / 指针取消**：放弃本次选择，回到原选中项。
- **键盘**：Tab 聚焦当前选中项后，方向键（左右/上下）循环切换，Home / End 跳到首尾，Enter / Space 选中当前项；焦点环使用主题内的 `--ld-focus` 颜色。

## 统一 API

| 能力 | Windows (C#) | macOS / iOS (Swift) | Android (Kotlin) |
| --- | --- | --- | --- |
| 设置分类项 | `SetItems(items, selected?)` | `setItems(_:selected:)` | `setItems(newItems, selected?)` |
| 代码切换选中 | `SetSelected(code)` | `setSelected(_:)` | `setSelected(code)` |
| 读取当前选中 | `GetSelectedCode()` | `getSelectedCode()` | `getSelectedCode()` |
| 切换主题 | `SetTheme(mode)` / `GetTheme()` | `setTheme(_:)` / `getTheme()` | `setTheme(mode)` / `getTheme()` |
| 用户选中回调 | `Picked` 事件 | `onPick` 闭包 | `onPick` 回调 |
| 单项类型 | `LiquidGlassPillItem(code, label)` | `LiquidGlassPillItem(code:label:)` | `LiquidGlassPillItem(code, label)` |

说明：

- `mode` 取值为 `"light"`、`"dark"` 或 `"auto"`（默认 `"light"`）；`auto` 跟随系统深色模式，系统切换时实时刷新。`GetTheme()` / `lgpGetTheme()` 返回当前模式（`"auto"` 本身）；实际解析出的明暗值记录在 `.ld-stage` 的 `data-theme`（`light` 或 `dark`）与 `document.documentElement.dataset.lgpTheme`。
- `setItems` 会重建组件并重新量宽度；`selected` 无效时沿用当前选中（仍存在时）或回退到第一项。
- `setSelected` 只切换选中态，不触发 `onPick`，也不播放镜头动画，适合程序状态同步。
- `onPick` / `Picked` 只在用户点击或长按拖选改变了选中项时触发，回调统一为 `(code, label)`；Web 端 `new LiquidGlassPill(host, { onPick(code, label) })` 与 `lgpSetItems` / `lgpSetTheme` 保持同一约定。
- 默认分类为 `全部 / 正常 / 迟到 / 早退 / 迟到早退`，可改成 `全部 / 高危 / 异常 / 活动 / 进程` 等任意标签。
- 组件高度固定 **78**（dp / pt / CSS px 均按逻辑单位 1:1）；宽度自适应给出区域并水平居中。默认 5 项约需 334，原版 5 项示例约需 310；建议给至少 360 的宽度。
- 建议 3–6 项；本组件未包含原版的横向列表自动滚动，项太多会超出可视宽度。

### 渲染性能

- 镜头动画在 Canvas 里逐像素做双线性采样与高光场计算。高光场按 30 Hz 量化复用（`_hlKey` 缓存），不会每帧重复全部三角函数。
- 新增 `renderScale` 选项（JS 端）：`2` 为默认 2x 超采样，`1` 为 1x 逻辑像素；检测到 `navigator.deviceMemory <= 4` 的低内存设备时自动降为 1x，以优先保住帧率。
- 本仓库的 Linux 云构建环境没有真机与 GPU，**未在低端 Android 真机上实测 FPS**；如需评估，请用 `chrome://inspect` / Android Studio Profiler 观察动画期帧耗时，或在真机 WebView 中对比 `renderScale` 1 与 2。若仍不够流畅，可在设备端降低 `renderScale` 或减少同时段动画的复杂度。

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
pill.SetTheme("auto");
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
pill.setTheme("auto")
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
pill.setTheme("auto")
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
pill.setTheme("auto")
pill.onPick = { code, label -> Log.d("Pill", "$code / $label") }

// 纵向容器里直接加；宽度用 MATCH_PARENT，并给容器左右留出至少 360dp 的可用宽度
container.addView(pill)
```

组件高度固定 78dp，宽度自适应父容器并水平居中。`setItems` 前内部已有一组默认项，进入页面即可显示；之后调用 `setItems` 会替换内容。如果父容器是 `LinearLayout(horizontal)`，请显式给 `LayoutParams(dp(360), dp(78))`。

生命周期：View detach 时自动释放内部 WebView（`stopLoading`、移除 JS bridge、清空主线程 Handler 回调并 `destroy()`）；重新 attach 时会创建全新的 WebView 并恢复当前 `items` / 选中项 / 主题，反复进出页面不会遗留旧实例。

### 浏览器预览

直接用浏览器打开 `dist/LiquidGlassPill-WebPreview.html`。也支持以透明嵌入模式加载：

- URL 加 `#embed` 或 `?embed=1`，或加载前设置 `window.__LGP_EMBED__ = true`；
- URL 可附加 `?theme=dark` / `?theme=auto` 指定初始主题；
- 提供 `lgpSetItems(items, selected?)`、`lgpSetSelected(code)`、`lgpGetSelected()`、`lgpSetTheme(mode)`、`lgpGetTheme()`；
- 选中事件通过 `liquid-glass-pill-pick`（`CustomEvent`）派发；
- JS 构造参数支持 `theme`、`ariaLabel`、`renderScale`（`1` 或 `2`）。

## 最小示例工程

`examples/` 下提供四个可直接编译的最小工程，都引用 `dist/` 中的单文件组件（Swift 示例通过相对符号链接引用）：

| 目录 | 内容 | 本地命令 |
| --- | --- | --- |
| [`examples/windows`](examples/windows) | WinForms 示例（`LiquidGlassPill.Demo.csproj`） | `dotnet build examples/windows/LiquidGlassPill.Demo.csproj`（Linux 上需加 `-p:EnableWindowsTargeting=true`） |
| [`examples/macos`](examples/macos) | SwiftPM 可执行示例（AppKit） | `swift build --package-path examples/macos` |
| [`examples/ios`](examples/ios) | XcodeGen 工程说明 + UIKit 示例 | `xcodegen generate --spec project.yml && xcodebuild -project LiquidGlassPillIOSDemo.xcodeproj -scheme LiquidGlassPillIOSDemo -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO build` |
| [`examples/android`](examples/android) | Gradle 应用模块（直接编译 `dist/`） | `gradle -p examples/android assembleDebug`（需 Gradle 8.7+、JDK 17、Android SDK 34） |

## 持续集成（GitHub Actions）

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) 包含五个 job：

- **web-and-payload**（Ubuntu）：重新运行 `build_core.py` + `make_wrappers.py` 并检查 `dist/` 无差异；安装 Playwright Chromium 后运行 `tests/` 全部测试（含 `test_embed.js` 对四端内嵌负载逐字节校验与体积断言）。
- **windows-build**（Ubuntu）：`dotnet build` 编译 WinForms 最小示例（`EnableWindowsTargeting=true`，只编译不运行）。
- **macos-build**（macOS 15）：`swift build` 编译 AppKit 示例。
- **ios-build**（macOS 15）：用 XcodeGen 生成工程并 `xcodebuild` 针对 iOS Simulator 编译。
- **android-build**（Ubuntu）：JDK 17 + Gradle 8.7 执行 `gradle -p examples/android assembleDebug`。

说明：本仓库作者环境是 Linux 云主机，本地没有 .NET / Xcode / Android SDK，上述四个原生编译步骤由 GitHub Actions 的对应 runner 完成。最近一次 `main` 运行五个 job 全部通过：[run 50626325849](https://github.com/zbwhdzz/yetai-boli-yaowan-zujian/actions/runs/50626325849)。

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
- **主题系统**：CSS 变量挂在 `.ld-stage`（light）与 `.ld-stage[data-theme="dark"]`（dark）上，JS 的 `_LD_THEMES` 提供同一套调色板与 film LUT；`auto` 通过 `matchMedia('(prefers-color-scheme: dark)')` 监听系统变化。light 配色逐值保持原版不变。
- **字体锁定**：默认内嵌 Noto Sans CJK SC Medium 的 Lite 子集（由 `scripts/subset_font.py` 生成），使各平台默认标签的测量、胶囊宽度完全一致。
- **原生壳**：只做三件事——创建系统 WebView、注入内嵌 HTML、通过桥接转发 `setItems` / `setSelected` / `setTheme` / `pick`。没有第二套绘制代码。
- **对照原版**：`src/reference/SysTrace-GlassUI/LiquidGlassDock.java` 是作者原 Android 源码（宿主项目：[SysTrace](https://github.com/zbwhdzz/SysTrace)），放在仓库里方便逐段核对。

## 自定义与重新构建

修改以下任一文件后重新构建即可：

| 想改什么 | 改哪里 |
| --- | --- |
| 颜色、时长、几何、默认项、交互逻辑 | `src/core/liquid-glass-dock.js`、`src/core/liquid-glass-dock.css` |
| 单个平台的外壳/API/包名 | `src/wrappers/*.tpl` |
| 内嵌字体 | `src/fonts/NotoSansCJKsc-Medium-Lite.woff2`，或用 `scripts/subset_font.py` 重新生成 |

构建只依赖 Python 3 标准库：

```bash
bash scripts/build_all.sh
# 等价于：
# python3 scripts/build_core.py      # 生成 dist/LiquidGlassPill-WebPreview.html
# python3 scripts/make_wrappers.py   # 生成四个原生单文件组件
```

脚本是确定性的：同一份源码重新构建，`dist/` 五个文件与仓库中提交的版本逐字节一致。

### 自定义标签与字体子集

默认字体只包含核心源码、示例标签与 ASCII 字符，体积约 41 KB。使用新的中文标签时，有三种做法：

1. **重新生成 Lite 子集（推荐）**：先装 `pip install fonttools brotli`，再运行
   ```bash
   python3 scripts/subset_font.py --chars "待办 已完成 已取消"
   bash scripts/build_all.sh
   ```
   脚本会扫描核心源码与 `--chars` 中出现的所有字符，覆盖写入 `src/fonts/NotoSansCJKsc-Medium-Lite.woff2`。
2. **使用完整 GB2312 字体重建（约 1.5 MB 核心，体积大但仍可运行）**：
   ```bash
   python3 scripts/build_core.py --font src/fonts/NotoSansCJKsc-Medium-GB2312.woff2
   python3 scripts/make_wrappers.py
   ```
3. **不处理字体**：未包含的汉字会回退到系统字体，可能造成极小的字宽差异；需要严格等宽时请按做法 1 补字。

- 每个分类 `label` 建议用 2–6 个汉字；宽度按原版规则 `max(54, 文本宽 + 28)` 自动计算，胶囊总宽同步伸缩。

## 仓库结构

```text
LiquidGlassPill/
├── .github/workflows/ci.yml     # 五端构建/测试矩阵
├── .gitattributes               # GitHub Linguist 语言归属（排除对照用原版 Java，修正 .tpl 识别）
├── README.en.md                 # 完整英文文档
├── dist/                        # 构建产物：四端单文件组件 + Web 预览（已提交，可直接使用）
├── docs/                        # 海报、预览截图
├── examples/                    # Windows / macOS / iOS / Android 最小示例工程
├── scripts/
│   ├── build_core.py            # 核心 CSS/JS/字体 → 单文件 Web 核心
│   ├── make_wrappers.py         # 核心 base64 → 四个原生单文件壳
│   ├── subset_font.py           # 按字符生成 Lite 字体子集
│   └── build_all.sh             # 一键重建
├── src/
│   ├── core/                    # 共享渲染核心 JS / CSS
│   ├── wrappers/                # Windows / macOS / iOS / Android 模板
│   ├── fonts/                   # Lite 子集、GB2312 基底字体 + OFL 许可
│   └── reference/               # 原版 SysTrace-GlassUI/LiquidGlassDock.java（对照用）
├── tests/                       # Playwright 自动化验证 + 内嵌负载校验
├── LICENSE                      # MIT
└── NOTICE.md                    # 归属与第三方字体说明
```

## 测试

```bash
cd tests
npm ci
npx playwright install chromium   # 首次或升级 Playwright 后执行；Linux 无头机可加 --with-deps
npm test                          # test_embed.js + test_core.js + test_bridge.js
```

- 如果已有系统 Chromium，可设置 `CHROMIUM_PATH=/usr/local/bin/chromium` 避免重复下载。
- `test_embed.js` 纯 Node 运行，断言四个原生壳内嵌的 base64 负载与 `dist/LiquidGlassPill-WebPreview.html` 逐字节一致、单文件体积 < 400 KB，并检查各平台的主题 API 与本地资源加载代码存在。
- `test_core.js` 覆盖默认/自定义项布局、点击切换、360ms 长按出镜、Canvas 绘制、拖动多标签高亮、松手回调、`setItems` / `setSelected`、透明 embed 模式、ARIA/键盘导航、light/dark/auto 主题，以及 `onPick(code, label)` 与 `renderScale: 1`。
- `test_bridge.js` 覆盖原生桥接消息格式。

## 验证情况与已知限制

- **已验证（本地 Linux 无头 Chromium）**：`tests/test_embed.js`、`tests/test_core.js`、`tests/test_bridge.js` 全部通过；共享渲染核心与四端内嵌负载逐字节一致；Lite 字体使核心 HTML 从约 1.5 MB 降到 108 KB。
- **已由 GitHub Actions 验证（非本机）**：`build-check` 的五个 job 全部通过——Web 核心与 Playwright 测试、Windows `dotnet build`、macOS `swift build`、iOS `xcodebuild`（Simulator 通用目标）、Android `gradle assembleDebug`；证据见 [run 50626325849](https://github.com/zbwhdzz/yetai-boli-yaowan-zujian/actions/runs/50626325849)。
- **WebView 实例开销**：每个组件承载一个完整系统 WebView，内存、冷启动和首帧均高于原生 View；适合页面顶部单个分类条或少量实例，不适合列表大量复用，也不建议替代原生核心导航控件。
- **玻璃折射范围**：折射镜头采样的是控件自身 Canvas 快照，不会实时采样宿主原生页面的背景内容；放进真实页面后的通透程度会受宿主背景与平台 WebView 合成差异影响。
- **交互引导**：长按约 0.36 秒是原版隐藏手势，首次使用建议在宿主界面加一句“长按拖动切换”提示；镜头扫过多个分类会同时变蓝，但松手只提交一个。
- **真机性能未验证**：本环境没有低端 Android 真机与 GPU，无法给出可信 FPS；已提供 `renderScale` 降级与 30 Hz 高光缓存作为保险，仍建议在目标设备实测。
- **WebView 差异**：各平台系统 WebView 内核版本不同，可能带来亚像素级抗锯齿差别；折射、粘连、多标签高亮、动效时长与逻辑一致。
- **横向滚动**：未包含原版 `CurvedFadeScrollView` 的横向自动滚动；建议 3–6 项。

## License

[MIT](LICENSE) © 2026 [zbwhdzz](https://github.com/zbwhdzz)

本项目及其衍生来源 [SysTrace](https://github.com/zbwhdzz/SysTrace)（`LiquidGlassDock.java` 参考：[src/reference/SysTrace-GlassUI/LiquidGlassDock.java](src/reference/SysTrace-GlassUI/LiquidGlassDock.java)）均为作者原创作品。内嵌字体 Noto Sans CJK SC Medium 子集遵循 [SIL OFL 1.1](src/fonts/OFL.txt)。