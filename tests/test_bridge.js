// Native bridge contract test: pre-ready lgpSetItems, drag pick, postMessage payload, setSelected.
// Run: node tests/test_bridge.js
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');
const PAGE_URL = 'file://' + path.join(ROOT, 'dist', 'LiquidGlassPill-WebPreview.html');
const ART = path.join(__dirname, 'artifacts');
fs.mkdirSync(ART, { recursive: true });
const exe = process.env.CHROMIUM_PATH || (fs.existsSync('/usr/local/bin/chromium') ? '/usr/local/bin/chromium' : undefined);

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: exe, args: ['--no-sandbox', '--force-color-profile=srgb'] });
  const page = await browser.newPage({ viewport: { width: 420, height: 78 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.addInitScript(() => {
    window.__LGP_EMBED__ = true;
    window.chrome = { webview: { postMessage: m => { (window.__msgs = window.__msgs || []).push(m); } } };
  });

  await page.goto(PAGE_URL, { waitUntil: 'domcontentloaded' });
  // Native sends items before fonts/boot are ready: core must queue and apply them after boot.
  await page.evaluate(() => window.lgpSetItems([
    { code: 'all', label: '全部' }, { code: 'high', label: '高危' }, { code: 'err', label: '异常' },
    { code: 'evt', label: '活动' }, { code: 'proc', label: '进程' }
  ], 'all'));
  await page.waitForSelector('html.lgp-ready', { state: 'attached', timeout: 10000 });
  await page.waitForTimeout(300);

  const st = await page.evaluate(() => {
    const r = document.querySelector('.ld-stage').getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height, labels: [...document.querySelectorAll('.ld-label')].map(e => e.textContent), selected: lgpGetSelected() };
  });
  assert.deepStrictEqual(st.labels, ['全部', '高危', '异常', '活动', '进程']);
  assert.strictEqual(st.selected, 'all');
  assert.strictEqual(st.h, 78);

  // Long press 异常 (index 2), drag to 活动 (index 3), release -> pick evt.
  const labelX = await page.evaluate(() => { const r = document.querySelectorAll('.ld-label')[2].getBoundingClientRect(); return r.x + r.width / 2; });
  await page.mouse.move(labelX, st.y + 39);
  await page.mouse.down();
  await page.waitForTimeout(650);
  const held = await page.evaluate(() => ({
    active: lgpInstance.dock.lensActive,
    rx: lgpInstance.dock.lensRxCur,
    ry: lgpInstance.dock.lensRyCur,
    under: [...document.querySelectorAll('.ld-label.under-lens')].map(e => e.textContent)
  }));
  assert.strictEqual(held.active, true);
  assert.ok(held.under.includes('异常'), 'under-lens labels: ' + JSON.stringify(held.under));

  const targetX = await page.evaluate(() => { const r = document.querySelectorAll('.ld-label')[3].getBoundingClientRect(); return r.x + r.width / 2; });
  await page.mouse.move(targetX, st.y + 39, { steps: 6 });
  await page.waitForTimeout(500);
  await page.mouse.up();
  await page.waitForTimeout(900);
  const done = await page.evaluate(() => ({
    selected: lgpGetSelected(),
    msgs: window.__msgs || [],
    sel: document.querySelector('.ld-label.selected').textContent
  }));
  assert.strictEqual(done.selected, 'evt');
  assert.strictEqual(done.sel, '活动');
  assert.deepStrictEqual(done.msgs[done.msgs.length - 1], { type: 'pick', code: 'evt', label: '活动' });

  // setSelected must update state without firing another pick message.
  const msgCountBefore = done.msgs.length;
  await page.evaluate(() => window.lgpSetSelected('proc'));
  await page.waitForTimeout(500);
  const setsel = await page.evaluate(() => ({
    selected: lgpGetSelected(),
    sel: document.querySelector('.ld-label.selected').textContent,
    n: (window.__msgs || []).length
  }));
  assert.strictEqual(setsel.selected, 'proc');
  assert.strictEqual(setsel.sel, '进程');
  assert.strictEqual(setsel.n, msgCountBefore);

  assert.deepStrictEqual(errors, [], 'page errors: ' + JSON.stringify(errors));
  await page.screenshot({ path: path.join(ART, 'embed_after_pick.png') });
  console.log('PASS test_bridge.js');
  await browser.close();
})().catch(err => { console.error('FAIL test_bridge.js:', err); process.exit(1); });