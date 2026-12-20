// Wrapper payload integrity / size / local-loading smoke checks.
// Run: node tests/test_embed.js  (no browser required)
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');
const htmlPath = path.join(ROOT, 'dist', 'LiquidGlassPill-WebPreview.html');
const html = fs.readFileSync(htmlPath);
assert.ok(html.length < 300 * 1024, 'core HTML should stay compact via Lite font subset, got ' + html.length);

const wrappers = [
  ['LiquidGlassPill-Windows.cs', ['SetTheme(', 'GetTheme()', 'SetVirtualHostNameToFolderMapping', 'lgpSetTheme']],
  ['LiquidGlassPill-macOS.swift', ['setTheme(', 'getTheme()', 'loadFileURL', 'lgpSetTheme']],
  ['LiquidGlassPill-iOS.swift', ['setTheme(', 'getTheme()', 'loadFileURL', 'lgpSetTheme']],
  ['LiquidGlassPill-Android.kt', ['setTheme(', 'getTheme()', 'shouldInterceptRequest', 'lgpSetTheme', 'onAttachedToWindow', 'onDetachedFromWindow', 'cleanupWebView', 'wv.destroy()']],
];

for (const [name, needles] of wrappers) {
  const file = path.join(ROOT, 'dist', name);
  const src = fs.readFileSync(file, 'utf8');
  const bytes = fs.statSync(file).size;
  assert.ok(bytes < 400 * 1024, name + ' should be well under 400 KB, got ' + bytes);
  for (const needle of needles) {
    assert.ok(src.includes(needle), name + ' missing expected feature: ' + needle);
  }
  if (name === 'LiquidGlassPill-Android.kt') {
    assert.ok(!src.includes('loadUrl("about:blank")'), 'Android cleanup should stopLoading then destroy without about:blank navigation');
    assert.ok(src.includes('Bridge(wv)') && src.includes('owner !== webView'), 'Android bridge should bind and verify its owning WebView instance');
  }
  // Every wrapper embeds the exact same base64 HTML payload as the web preview.
  const chunks = [...src.matchAll(/"([A-Za-z0-9+/=]{1000,})"/g)].map(m => m[1]);
  assert.ok(chunks.length >= 1, name + ': base64 payload chunks not found');
  const decoded = Buffer.from(chunks.join(''), 'base64');
  assert.ok(decoded.equals(html), name + ': embedded HTML differs from dist/LiquidGlassPill-WebPreview.html');
  console.log('PASS wrapper', name, bytes, 'bytes,', chunks.length, 'chunks');
}
console.log('PASS test_embed.js');