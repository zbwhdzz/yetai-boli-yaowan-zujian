#!/usr/bin/env python3
"""Build the shared LiquidGlassPill web core (dist/LiquidGlassPill-WebPreview.html).

The core is shared verbatim by all four native wrappers. Run from anywhere:
    python3 scripts/build_core.py
"""
from pathlib import Path
import argparse
import base64

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description='Build the shared LiquidGlassPill web core.')
parser.add_argument('--font', default=str(ROOT / 'src' / 'fonts' / 'NotoSansCJKsc-Medium-Lite.woff2'),
                    help='WOFF2 font to embed (default: Lite subset; use a custom subset or the GB2312 base)')
args = parser.parse_args()

dock_js = (ROOT / 'src' / 'core' / 'liquid-glass-dock.js').read_text(encoding='utf-8')
core_css = (ROOT / 'src' / 'core' / 'liquid-glass-dock.css').read_text(encoding='utf-8')
font_path = Path(args.font)
if not font_path.is_absolute():
    font_path = ROOT / font_path
font_b64 = base64.b64encode(font_path.read_bytes()).decode('ascii')
font_face = '@font-face{font-family:"LGPNoto";src:url(data:font/woff2;base64,' + font_b64 + ') format("woff2");font-weight:600;font-style:normal;font-display:block;}\n'

core_js = r"""
/* ============================================================
   LiquidGlassPill — 跨平台单文件组件（四端共用的唯一渲染核心）
   核心渲染/交互与 SysTrace-GlassUI/LiquidGlassDock.java 逐段对齐
   ============================================================ */
""" + dock_js + r"""

class LiquidGlassPill {
  constructor(host, options = {}) {
    this.host = typeof host === 'string' ? document.querySelector(host) : host;
    if (!this.host) throw new Error('LiquidGlassPill: host not found');
    this.onPick = options.onPick || null;
    this.theme = options.theme || 'light';
    this.ariaLabel = options.ariaLabel || '分类筛选';
    this.renderScale = options.renderScale;
    this.items = this._normalize(options.items);
    this.selectedCode = options.selected || this.items[0].code;
    this._mount(this.selectedCode);
  }
  _normalize(items) {
    const list = Array.isArray(items) && items.length ? items : DEFAULT_ITEMS;
    return list.map((it, i) => ({
      code: String(it.code ?? ('item-' + i)),
      label: String(it.label ?? it.code ?? ('项目' + (i + 1)))
    }));
  }
  _mount(selectedCode) {
    if (this.dock) this.dock.destroy();
    let sel = selectedCode;
    if (!this.items.some(it => it.code === sel)) sel = this.items[0].code;
    this.dock = new LiquidGlassDock(this.host, this.items, {
      selected: sel,
      longPressMs: this.longPressMs,
      theme: this.theme,
      ariaLabel: this.ariaLabel,
      renderScale: this.renderScale,
      onPick: (code, item) => {
        this.selectedCode = code;
        this._syncSelectedDom();
        // 公开 API 统一为 (code, label)，与原生文档、bridge 回调保持一致
        if (this.onPick) this.onPick(code, item.label);
        window.__lgpEmitPick(code, item.label);
      }
    });
    this.selectedCode = this.dock.selectedCode;
    document.documentElement.dataset.lgpTheme = this.dock.theme;
    this._syncSelectedDom();
  }
  _syncSelectedDom() {
    const b = document.getElementById('lgpPicked');
    if (b) {
      const it = this.items.find(x => x.code === this.selectedCode);
      b.textContent = it ? it.label : '';
    }
  }
  setItems(items, selected) {
    this.items = this._normalize(items);
    this._mount(selected || this.selectedCode);
  }
  setSelected(code) {
    if (!this.dock) return;
    if (!this.items.some(it => it.code === code)) return;
    this.dock.setSelected(code, false);
    this.selectedCode = this.dock.selectedCode;
    this._syncSelectedDom();
  }
  getSelected() { return this.selectedCode; }
  setTheme(theme) {
    this.theme = theme;
    if (this.dock) this.dock.setTheme(theme);
    document.documentElement.dataset.lgpTheme = this.dock ? this.dock.theme : this.theme;
  }
  getTheme() { return this.dock ? this.dock.getTheme() : this.theme; }
  destroy() {
    if (this.dock) this.dock.destroy();
    this.dock = null;
  }
}

const DEFAULT_ITEMS = [
  { code: 'all',   label: '全部' },
  { code: 'normal',label: '正常' },
  { code: 'late',  label: '迟到' },
  { code: 'early', label: '早退' },
  { code: 'both',  label: '迟到早退' }
];
window.DEFAULT_ITEMS = DEFAULT_ITEMS;
window.LiquidGlassPill = LiquidGlassPill;

/* ---- Native bridge (Windows WebView2 / WKWebView / Android WebView) ---- */
window.__lgpEmitPick = function (code, label) {
  if (window.__LGP_EMBED__) {
    try {
      if (window.chrome && window.chrome.webview && window.chrome.webview.postMessage) {
        window.chrome.webview.postMessage({ type: 'pick', code: code, label: label });
      } else if (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.liquidGlassPill) {
        window.webkit.messageHandlers.liquidGlassPill.postMessage({ type: 'pick', code: code, label: label });
      } else if (window.LiquidGlassPillAndroid && window.LiquidGlassPillAndroid.onPick) {
        window.LiquidGlassPillAndroid.onPick(code);
      }
    } catch (_) {}
  }
  if (typeof window.__liquidGlassPillOnPick === 'function') {
    try { window.__liquidGlassPillOnPick(code, label); } catch (_) {}
  }
  try {
    window.dispatchEvent(new CustomEvent('liquid-glass-pill-pick', { detail: { code: code, label: label } }));
  } catch (_) {}
};

let lgpInstance = null;
let lgpPending = { items: null, selected: null, theme: null, ariaLabel: null, renderScale: null };

window.lgpSetEmbedMode = function () {
  window.__LGP_EMBED__ = true;
  document.documentElement.classList.add('embed');
};

window.lgpSetItems = function (items, selected) {
  if (lgpInstance) {
    lgpInstance.setItems(items, selected);
    lgpPending.items = null; lgpPending.selected = null;
  } else {
    lgpPending.items = items; lgpPending.selected = selected;
  }
};
window.lgpSetSelected = function (code) {
  if (lgpInstance) lgpInstance.setSelected(code);
  else lgpPending.selected = code;
};
window.lgpGetSelected = function () { return lgpInstance ? lgpInstance.getSelected() : (lgpPending.selected || ''); };
window.lgpSetTheme = function (theme) {
  if (lgpInstance) lgpInstance.setTheme(theme);
  else lgpPending.theme = theme;
};
window.lgpGetTheme = function () { return lgpInstance ? lgpInstance.getTheme() : (lgpPending.theme || 'light'); };

async function lgpBoot() {
  try { await document.fonts.load('600 12.5px LGPNoto'); } catch (_) {}
  try { await document.fonts.ready; } catch (_) {}
  const host = document.getElementById('pillHost');
  const items = lgpPending.items || window.DEFAULT_ITEMS;
  const selected = lgpPending.selected || (items[0] && items[0].code);
  let queryTheme = null;
  try { queryTheme = new URLSearchParams(location.search || '').get('theme'); } catch (_) {}
  const theme = lgpPending.theme || window.__lgpInitialTheme || queryTheme || 'light';
  lgpInstance = new LiquidGlassPill(host, {
    items: items,
    selected: selected,
    theme: theme,
    ariaLabel: lgpPending.ariaLabel || undefined,
    renderScale: lgpPending.renderScale || undefined,
    onPick: function (code, label) {
      const b = document.getElementById('lgpPicked');
      if (b) b.textContent = label;
    }
  });
  try { document.documentElement.dataset.lgpTheme = lgpInstance.dock.theme; } catch (_) {}
  lgpPending = { items: null, selected: null, theme: null, ariaLabel: null, renderScale: null };
  document.documentElement.classList.add('lgp-ready');
  try { window.dispatchEvent(new CustomEvent('liquid-glass-pill-ready')); } catch (_) {}
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', lgpBoot);
else lgpBoot();
"""

# embed detection before core JS allows CSS class set early
boot_css = """
html,body{margin:0;padding:0;height:100%;}
body{
  min-height:100%; display:flex; align-items:center; justify-content:center;
  font-family:"LGPNoto","Noto Sans SC","PingFang SC","Microsoft YaHei UI","Microsoft YaHei","Segoe UI",system-ui,sans-serif;
  color:#142033;
  background-color:#EDF3FB;
  background-image:
    radial-gradient(720px 560px at 88% 2%, rgba(44,123,240,.36), transparent 62%),
    radial-gradient(760px 620px at -2% 32%, rgba(46,184,201,.30), transparent 62%),
    radial-gradient(700px 560px at 72% 92%, rgba(155,124,245,.25), transparent 63%),
    radial-gradient(600px 500px at 16% 76%, rgba(110,231,216,.22), transparent 62%);
  -webkit-font-smoothing:antialiased;
}
.demo{display:flex; flex-direction:column; align-items:center; gap:22px; padding:36px 24px; box-sizing:border-box; max-width:100%;}
.demo-head{text-align:center;}
.demo-head h1{margin:0 0 6px; font-size:20px; font-weight:700; letter-spacing:.2px; color:#162A44;}
.demo-head p{margin:0; font-size:12.5px; color:#5D7090;}
.demo-card{padding:22px 26px 16px; border-radius:26px; border:1px solid rgba(255,255,255,.88);
  background:linear-gradient(180deg, rgba(255,255,255,.62), rgba(255,255,255,.26));
  box-shadow:0 24px 48px -28px rgba(27,68,140,.45), inset 0 1px 0 rgba(255,255,255,.9);
  display:flex; flex-direction:column; align-items:center; gap:14px; max-width:100%; box-sizing:border-box;}
.demo-status{font-size:12.5px; color:#526885; min-height:18px;}
.demo-status b{color:#0B57D0; font-weight:600;}
.demo-hint{font-size:11.5px; color:#7A8DA8; text-align:center; line-height:1.55;}
html.embed, html.embed body{background:transparent !important; overflow:hidden;}
html.embed body{display:flex; align-items:center; justify-content:center; height:100vh; min-height:0;}
html.embed .demo{padding:0; gap:0; width:100%; height:100vh; align-items:center; justify-content:center;}
html.embed .demo-head{display:none !important;}
html.embed .demo-card{display:flex; padding:0; border:none; border-radius:0; background:none; box-shadow:none; width:auto; max-width:none; align-items:center; justify-content:center;}
html.embed .demo-status, html.embed .demo-hint{display:none !important;}
html.embed .ld-host{width:auto; justify-content:center;}
html[data-lgp-theme="dark"] body{color:#E8EEFB; background-color:#0B1220;
  background-image:
    radial-gradient(720px 560px at 88% 2%, rgba(44,123,240,.28), transparent 62%),
    radial-gradient(760px 620px at -2% 32%, rgba(46,184,201,.20), transparent 62%),
    radial-gradient(700px 560px at 72% 92%, rgba(155,124,245,.22), transparent 63%),
    radial-gradient(600px 500px at 16% 76%, rgba(110,231,216,.15), transparent 62%);}
html[data-lgp-theme="dark"] .demo-head h1{color:#EAF1FF;}
html[data-lgp-theme="dark"] .demo-head p, html[data-lgp-theme="dark"] .demo-status{color:#9FB2D0;}
html[data-lgp-theme="dark"] .demo-status b{color:#9CC1FF;}
html[data-lgp-theme="dark"] .demo-card{border-color:rgba(255,255,255,.16);
  background:linear-gradient(180deg, rgba(30,42,64,.70), rgba(16,24,40,.42));
  box-shadow:0 24px 48px -28px rgba(0,0,0,.8), inset 0 1px 0 rgba(255,255,255,.18);}
html[data-lgp-theme="dark"] .demo-hint{color:#8DA2C2;}
"""

html = f"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<title>LiquidGlassPill · 液态玻璃药丸组件</title>
<style>{font_face}</style>
<style>
{boot_css}
{core_css}
</style>
<script>
(function(){{
  var embed = false;
  try {{ embed = !!window.__LGP_EMBED__ || location.hash === '#embed' || /[?&]embed=1(&|$)/.test(location.search); }} catch (_) {{}}
  if (embed) {{ window.__LGP_EMBED__ = true; document.documentElement.classList.add('embed'); }}
  window.__lgpEarlyEmbed = embed;
}})();
</script>
</head>
<body>
<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
  <defs>
    <filter id="gooey" x="-25%" y="-85%" width="150%" height="270%" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceGraphic" stdDeviation="13" result="blur"/>
      <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 36 -17" result="goo"/>
      <feGaussianBlur in="goo" stdDeviation="0.5"/>
    </filter>
  </defs>
</svg>
<main class="demo">
  <div class="demo-head">
    <h1>LiquidGlassPill · 液态玻璃药丸</h1>
    <p>原版 SysTrace-GlassUI · LiquidGlassDock 渲染核心</p>
  </div>
  <div class="demo-card">
    <div id="pillHost" class="ld-host"></div>
    <div class="demo-status">当前选中：<b id="lgpPicked">全部</b></div>
    <div class="demo-hint">长按约 0.36 秒出现原版折射玻璃镜头（支持多分类同时高亮）；按住左右拖动，松手生效</div>
  </div>
</main>
<script>
{core_js}
</script>
</body>
</html>
"""
out = ROOT / 'dist' / 'LiquidGlassPill-WebPreview.html'
out.write_text(html, encoding='utf-8')
print('core html bytes:', out.stat().st_size)
