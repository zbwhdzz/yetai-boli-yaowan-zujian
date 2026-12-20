# LiquidGlassPill · Cross-platform Liquid Glass Capsule / Pill UI Component

[![build-check](https://github.com/zbwhdzz/yetai-boli-yaowan-zujian/actions/workflows/ci.yml/badge.svg)](https://github.com/zbwhdzz/yetai-boli-yaowan-zujian/actions/workflows/ci.yml)

**English** | [简体中文](README.md)

**LiquidGlassPill** is a cross-platform **Liquid Glass pill / capsule segmented control** (pill tab bar) for Windows, macOS, iOS, Android and the Web. It is ported pixel-by-pixel from the author's own Android project **[SysTrace](https://github.com/zbwhdzz/SysTrace)** (`SysTrace-GlassUI / LiquidGlassDock.java`), with one shared HTML/CSS/JS Canvas rendering core wrapped by four single-file native shells.

> Naming: **Liquid Glass** refers to the refractive glass material (edge refraction, gooey metaball adhesion, flowing highlights), while **pill / capsule** refers to the control's capsule shape. Together: a Liquid Glass style capsule/pill segmented control. Related search terms: `Liquid Glass Capsule`, `Liquid Glass Pill`, `segmented control`, `pill tab bar`, `glassmorphism`, `跨平台液态玻璃胶囊/药丸组件`.

## Related project: SysTrace

This component originates from **[zbwhdzz/SysTrace](https://github.com/zbwhdzz/SysTrace)** — an Android system-activity audit console (read-only Magisk / KernelSU / APatch collector + LSPosed hook + Liquid Glass app). Visit the host repository to see the native Android implementation in context and download the app.

## Poster & preview

<img src="https://github.com/user-attachments/assets/a0dddbf2-334e-4126-a3a8-4dce9e144c6f" alt="LiquidGlassPill 3:4 poster" width="460">

<img src="https://github.com/user-attachments/assets/f65a5c1b-50c1-45b0-a0e5-b985ed8ca72c" alt="LiquidGlassPill 16:9 cover" width="880">

![LiquidGlassPill preview](https://github.com/user-attachments/assets/94fbf757-4d6c-4c76-a85a-d8acae9e1d99)

Hold for ~0.36 s to open the original capsule refractive lens; all categories under the lens highlight together:

![Long-press refractive lens](https://github.com/user-attachments/assets/ec224d5d-021d-4b66-8e10-55ad7bdea59f)

## Features

- **One rendering core, four native shells**: Windows (C# WinForms + WebView2), macOS (AppKit + WKWebView), iOS (UIKit + WKWebView), Android (Kotlin WebView), plus a plain HTML preview.
- **Authentic Liquid Glass effect**: long-press (~360 ms) opens a rounded capsule refractive lens with overshoot animation; multiple labels under the lens highlight together; gooey metaball adhesion fuses the lens and capsule; frost film, gradient rim, shadow and two -22° flowing light bands.
- **Lightweight single-file artifacts**: the shared core HTML is about 108 KB (with a ~41 KB Lite WOFF2 font subset); each native single-file component is about 155 KB.
- **Themes**: `light` / `dark` / `auto` (follows `prefers-color-scheme` live) across Web and all native APIs.
- **Accessibility**: `tablist` / `tab` roles, `aria-selected`, roving `tabindex`, Arrow/Home/End/Enter/Space keyboard navigation, configurable `aria-label`, visible focus ring.
- **Consistent API**: `SetItems` / `SetSelected` / `GetSelectedCode` / `SetTheme` / `GetTheme` on native shells, callbacks unified as `(code, label)`.
- **Local resource loading**: Windows maps a virtual host (`https://lgp.local/`), macOS/iOS use `loadFileURL`, Android serves via `shouldInterceptRequest` — avoiding `NavigateToString` / data URL 2 MB limits.

## Outputs

| File | Platform | Stack |
| --- | --- | --- |
| `dist/LiquidGlassPill-Windows.cs` | Windows | C# · WinForms · WebView2 (.NET 6+) |
| `dist/LiquidGlassPill-macOS.swift` | macOS 12+ | Swift · AppKit · WKWebView |
| `dist/LiquidGlassPill-iOS.swift` | iOS 14+ | Swift · UIKit · WKWebView |
| `dist/LiquidGlassPill-Android.kt` | Android (minSdk 21) | Kotlin · system WebView |
| `dist/LiquidGlassPill-WebPreview.html` | Browser | Plain HTML/CSS/JS |

See `examples/` for minimal compilable projects on all four platforms, and the [latest release](https://github.com/zbwhdzz/yetai-boli-yaowan-zujian/releases/latest) for the packaged zip.

## Unified API

| Capability | Windows (C#) | macOS / iOS (Swift) | Android (Kotlin) |
| --- | --- | --- | --- |
| Set items | `SetItems(items, selected?)` | `setItems(_:selected:)` | `setItems(newItems, selected?)` |
| Select programmatically | `SetSelected(code)` | `setSelected(_:)` | `setSelected(code)` |
| Get selected code | `GetSelectedCode()` | `getSelectedCode()` | `getSelectedCode()` |
| Theme | `SetTheme(mode)` / `GetTheme()` | `setTheme(_:)` / `getTheme()` | `setTheme(mode)` / `getTheme()` |
| Pick callback | `Picked` event | `onPick` closure | `onPick` callback |
| Item type | `LiquidGlassPillItem(code, label)` | `LiquidGlassPillItem(code:label:)` | `LiquidGlassPillItem(code, label)` |

Theme modes are `"light"`, `"dark"` and `"auto"`. The resolved light/dark value is reflected on `.ld-stage[data-theme]` and `document.documentElement.dataset.lgpTheme`.

## Web preview API

Open `dist/LiquidGlassPill-WebPreview.html` directly in a browser. Embed options: append `#embed` or `?embed=1`, or set `window.__LGP_EMBED__ = true` before load.

- `lgpSetItems(items, selected?)`
- `lgpSetSelected(code)` / `lgpGetSelected()`
- `lgpSetTheme(mode)` / `lgpGetTheme()`
- `?theme=dark` or `?theme=auto` for initial theme
- `new LiquidGlassPill(host, { theme, ariaLabel, renderScale, onPick(code, label) })`

## Build and test

Only Python 3 standard library is needed to rebuild:

```bash
bash scripts/build_all.sh
# or:
python3 scripts/build_core.py      # shared HTML core (uses Lite font subset by default)
python3 scripts/make_wrappers.py   # four native single-file wrappers
```

Custom font subset (requires `pip install fonttools brotli`):

```bash
python3 scripts/subset_font.py --chars "待办 已完成 已取消"
bash scripts/build_all.sh
```

Tests (requires Node + Playwright Chromium):

```bash
cd tests
npm ci
npx playwright install chromium
npm test
```

The GitHub Actions workflow builds and tests the Web core, the Windows example (`dotnet build`), the macOS SwiftPM example (`swift build`), the iOS example (`xcodebuild`, Simulator) and the Android example (`gradle assembleDebug`).

## Known limitations

- Low-end physical Android device FPS has not been measured in this repository's Linux environment; `renderScale` (`1`/`2`, auto 1x on low-memory devices) and 30 Hz highlight caching are provided as safeguards.
- **WebView cost**: each control hosts a full system WebView, so memory use, cold start and first frame are heavier than a native View. Use it for a single top filter bar or a few instances, not for dense list reuse or as a replacement for core native navigation controls. On Android, the view cleans up (`stopLoading`, remove JS bridge, clear handler callbacks, `destroy()`) in `onDetachedFromWindow` and recreates a fresh WebView on re-attach.
- **Refraction scope**: the lens samples the control's own Canvas snapshot, not the live native background behind the WebView; perceived glass quality in a real host app depends on the host background and platform WebView compositing.
- **Interaction hint**: the ~0.36 s long-press is an inherited hidden gesture; add a short "hold and drag to pick" hint for first-time users. Multiple labels highlight under the lens, but releasing commits a single selection.
- No horizontal auto-scroll like the original `CurvedFadeScrollView`; 3–6 items are recommended.
- System WebView engines differ slightly in subpixel antialiasing; layout, refraction, gooey adhesion and animation timings remain consistent.

## License

[MIT](LICENSE) © 2026 [zbwhdzz](https://github.com/zbwhdzz)

Original source and reference: **[SysTrace](https://github.com/zbwhdzz/SysTrace) / SysTrace-GlassUI / LiquidGlassDock.java** by the same author. Embedded font subset: Noto Sans CJK SC Medium under SIL OFL 1.1 (`src/fonts/OFL.txt`).