// Core rendering / interaction smoke test.
// Run: node tests/test_core.js
// Requires Playwright (`npm i -D playwright` or global install) and a Chromium binary.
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
  const page = await browser.newPage({ viewport: { width: 900, height: 420 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

  await page.goto(PAGE_URL, { waitUntil: 'load' });
  await page.waitForSelector('html.lgp-ready', { timeout: 10000, state: 'attached' });
  await page.waitForTimeout(300);

  const info = await page.evaluate(() => ({
    font: document.fonts.check('600 12.5px LGPNoto'),
    stage: (() => { const r = document.querySelector('.ld-stage').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })(),
    labels: [...document.querySelectorAll('.ld-label')].map(e => e.textContent),
    selW: document.querySelector('.ld-sel-front').getBoundingClientRect().width,
    gooFilter: getComputedStyle(document.querySelector('.ld-goo')).filter,
    picked: document.getElementById('lgpPicked').textContent
  }));
  assert.strictEqual(info.font, true, 'embedded font should load');
  assert.strictEqual(info.stage.h, 78, 'stage height should be 78');
  assert.deepStrictEqual(info.labels, ['全部', '正常', '迟到', '早退', '迟到早退']);
  assert.ok(info.gooFilter && info.gooFilter.includes('url'), 'gooey SVG filter should be applied');
  assert.strictEqual(info.picked, '全部');
  await page.screenshot({ path: path.join(ART, 'core_idle.png') });

  // Long press the 4th label -> lens opens, canvas paints, under-lens labels highlight.
  const box = info.stage;
  const cx = await page.evaluate(() => {
    const el = document.querySelectorAll('.ld-label')[3];
    const r = el.getBoundingClientRect();
    return r.x + r.width / 2;
  });
  await page.mouse.move(cx, box.y + 39);
  await page.mouse.down();
  await page.waitForTimeout(650);
  const held = await page.evaluate(() => ({
    lensActive: lgpInstance.dock.lensActive,
    mode: lgpInstance.dock.mode,
    rx: lgpInstance.dock.lensRxCur,
    ry: lgpInstance.dock.lensRyCur,
    under: [...document.querySelectorAll('.ld-label.under-lens')].map(e => e.textContent),
    canvasPainted: (() => {
      const c = document.querySelector('.ld-canvas');
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let n = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++;
      return n;
    })()
  }));
  assert.strictEqual(held.lensActive, true, 'lens should be active after 360ms hold');
  assert.ok(held.canvasPainted > 0, 'lens canvas should be painted');
  assert.ok(held.under.length >= 1, 'at least one label should be under lens');
  await page.screenshot({ path: path.join(ART, 'core_hold.png') });

  // Drag to the right boundary and release -> select 迟到早退.
  await page.mouse.move(box.x + box.w - 15, box.y + 39, { steps: 8 });
  await page.waitForTimeout(500);
  await page.evaluate(() => { window.__picked = []; window.__liquidGlassPillOnPick = (code, label) => window.__picked.push({ code, label }); });
  await page.mouse.up();
  await page.waitForTimeout(1000);
  const after = await page.evaluate(() => ({
    selected: lgpGetSelected(),
    picked: document.getElementById('lgpPicked').textContent,
    lensActive: lgpInstance.dock.lensActive,
    pickedEvents: window.__picked
  }));
  assert.strictEqual(after.selected, 'both');
  assert.strictEqual(after.picked, '迟到早退');
  assert.strictEqual(after.lensActive, false);
  assert.deepStrictEqual(after.pickedEvents, [{ code: 'both', label: '迟到早退' }]);
  await page.screenshot({ path: path.join(ART, 'core_after.png') });

  // API: switch to the original SysTrace categories.
  await page.evaluate(() => lgpSetItems([
    { code: 'all', label: '全部' }, { code: 'high', label: '高危' }, { code: 'err', label: '异常' },
    { code: 'evt', label: '活动' }, { code: 'proc', label: '进程' }
  ], 'err'));
  await page.waitForTimeout(400);
  const info2 = await page.evaluate(() => ({
    selected: lgpGetSelected(),
    labels: [...document.querySelectorAll('.ld-label')].map(e => e.textContent),
    w: document.querySelector('.ld-stage').getBoundingClientRect().width
  }));
  assert.strictEqual(info2.selected, 'err');
  assert.deepStrictEqual(info2.labels, ['全部', '高危', '异常', '活动', '进程']);
  assert.ok(Math.abs(info2.w - 310) <= 1, 'original 5-item preset width should be ~310, got ' + info2.w);
  await page.screenshot({ path: path.join(ART, 'core_preset2.png') });

  // Transparent embed mode.
  const p2 = await browser.newPage({ viewport: { width: 420, height: 78 }, deviceScaleFactor: 1 });
  await p2.addInitScript(() => { window.__LGP_EMBED__ = true; });
  await p2.goto(PAGE_URL, { waitUntil: 'load' });
  await p2.waitForSelector('html.lgp-ready', { state: 'attached' });
  await p2.waitForTimeout(200);
  const emb = await p2.evaluate(() => ({
    cls: document.documentElement.className,
    bg: getComputedStyle(document.body).backgroundColor,
    head: getComputedStyle(document.querySelector('.demo-head')).display,
    stage: (() => { const r = document.querySelector('.ld-stage').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()
  }));
  assert.ok(emb.cls.includes('embed'));
  assert.strictEqual(emb.bg, 'rgba(0, 0, 0, 0)');
  assert.strictEqual(emb.head, 'none');
  assert.strictEqual(emb.stage.y, 0);
  await p2.screenshot({ path: path.join(ART, 'core_embed.png') });

  // Accessibility: tablist/tab roles, aria-selected, roving tabindex.
  const aria = await page.evaluate(() => ({
    role: document.querySelector('.ld-stage').getAttribute('role'),
    label: document.querySelector('.ld-stage').getAttribute('aria-label'),
    tabs: [...document.querySelectorAll('.ld-label')].map(e => ({
      role: e.getAttribute('role'), sel: e.getAttribute('aria-selected'), ti: e.tabIndex
    }))
  }));
  assert.strictEqual(aria.role, 'tablist');
  assert.ok(aria.label && aria.label.length > 0, 'tablist should have aria-label');
  assert.deepStrictEqual(aria.tabs.map(t => t.role), ['tab', 'tab', 'tab', 'tab', 'tab']);
  // Preset2 setSelected('err') 选中第 3 项（index 2）
  assert.deepStrictEqual(aria.tabs.map(t => t.sel), ['false', 'false', 'true', 'false', 'false']);
  assert.deepStrictEqual(aria.tabs.map(t => t.ti), [-1, -1, 0, -1, -1]);

  // Keyboard: focus selected tab then Home / ArrowRight / End / ArrowLeft move focus & selection.
  await page.evaluate(() => document.querySelectorAll('.ld-label')[4].focus());
  await page.keyboard.press('Home');
  await page.waitForTimeout(200);
  let kb = await page.evaluate(() => ({
    selected: lgpGetSelected(),
    focused: document.activeElement && document.activeElement.textContent,
    ariaSel: [...document.querySelectorAll('.ld-label')].map(e => e.getAttribute('aria-selected'))
  }));
  assert.strictEqual(kb.selected, 'all');
  assert.strictEqual(kb.focused, '全部');
  assert.deepStrictEqual(kb.ariaSel, ['true', 'false', 'false', 'false', 'false']);
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(200);
  kb = await page.evaluate(() => ({ selected: lgpGetSelected(), focused: document.activeElement && document.activeElement.textContent }));
  assert.strictEqual(kb.selected, 'high');
  assert.strictEqual(kb.focused, '高危');
  await page.keyboard.press('End');
  await page.waitForTimeout(200);
  kb = await page.evaluate(() => ({ selected: lgpGetSelected(), focused: document.activeElement && document.activeElement.textContent }));
  assert.strictEqual(kb.selected, 'proc');
  assert.strictEqual(kb.focused, '进程');
  await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(200);
  kb = await page.evaluate(() => ({ selected: lgpGetSelected(), focused: document.activeElement && document.activeElement.textContent }));
  assert.strictEqual(kb.selected, 'evt');
  assert.strictEqual(kb.focused, '活动');
  await page.keyboard.press('Space');
  await page.waitForTimeout(100);
  assert.strictEqual(await page.evaluate(() => lgpGetSelected()), 'evt');

  // Theme: light -> dark changes styles + palette; auto follows prefers-color-scheme live.
  const theme = await page.evaluate(() => {
    const read = () => {
      const st = document.querySelector('.ld-stage');
      return {
        mode: lgpGetTheme(),
        resolved: lgpInstance.dock.theme,
        dataTheme: st.dataset.theme,
        dataMode: st.dataset.themeMode,
        htmlTheme: document.documentElement.dataset.lgpTheme,
        tone: getComputedStyle(st).getPropertyValue('--ld-backdrop-bg').trim(),
        backdrop: getComputedStyle(st.querySelector('.ld-backdrop')).backgroundImage
      };
    };
    const light = read();
    lgpSetTheme('dark');
    const dark = read();
    lgpSetTheme('auto');
    const auto = read();
    lgpSetTheme('light');
    const back = read();
    return { light, dark, auto, back };
  });
  assert.strictEqual(theme.light.resolved, 'light');
  assert.strictEqual(theme.dark.mode, 'dark');
  assert.strictEqual(theme.dark.resolved, 'dark');
  assert.strictEqual(theme.dark.dataTheme, 'dark');
  assert.strictEqual(theme.dark.htmlTheme, 'dark');
  assert.notStrictEqual(theme.dark.tone, theme.light.tone, 'dark theme variables should differ from light');
  assert.notStrictEqual(theme.dark.backdrop, theme.light.backdrop, 'dark backdrop gradient should differ from light');
  assert.strictEqual(theme.auto.mode, 'auto');
  assert.strictEqual(theme.auto.dataMode, 'auto');
  assert.strictEqual(theme.back.dataTheme, 'light');

  await page.emulateMedia({ colorScheme: 'dark' });
  await page.evaluate(() => lgpSetTheme('auto'));
  await page.waitForTimeout(150);
  assert.strictEqual(await page.evaluate(() => lgpInstance.dock.theme), 'dark', 'auto should resolve dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await page.waitForTimeout(150);
  assert.strictEqual(await page.evaluate(() => lgpInstance.dock.theme), 'light', 'auto should react to media change');
  await page.screenshot({ path: path.join(ART, 'core_theme_light.png') });

  // Options API: ariaLabel / theme / renderScale and onPick(code, label) shape.
  const composed = await page.evaluate(() => {
    const host = document.createElement('div');
    host.style.position = 'fixed'; host.style.left = '-9999px'; host.style.top = '0';
    document.body.appendChild(host);
    const calls = [];
    const p = new LiquidGlassPill(host, {
      items: [{ code: 'a', label: '甲' }, { code: 'b', label: '乙' }],
      selected: 'a',
      theme: 'dark',
      ariaLabel: '我的筛选',
      renderScale: 1,
      onPick: (code, label) => calls.push([code, label])
    });
    const stage = host.querySelector('.ld-stage');
    const cv = host.querySelector('.ld-canvas');
    const info = {
      ariaLabel: stage.getAttribute('aria-label'),
      dataTheme: stage.dataset.theme,
      dataMode: stage.dataset.themeMode,
      stageW: Math.round(stage.getBoundingClientRect().width),
      canvasW: cv.width,
      getTheme: p.getTheme()
    };
    p.dock.onPick('b', p.items[1]);
    info.calls = calls.slice();
    info.selected = p.getSelected();
    p.setTheme('light');
    info.afterSet = { theme: p.getTheme(), dataTheme: stage.dataset.theme };
    p.destroy(); host.remove();
    return info;
  });
  assert.strictEqual(composed.ariaLabel, '我的筛选');
  assert.strictEqual(composed.dataTheme, 'dark');
  assert.strictEqual(composed.dataMode, 'dark');
  assert.strictEqual(composed.getTheme, 'dark');
  assert.strictEqual(composed.canvasW, composed.stageW, 'renderScale:1 should render canvas at 1x logical size');
  assert.deepStrictEqual(composed.calls, [['b', '乙']], 'onPick should receive (code, label)');
  assert.strictEqual(composed.selected, 'b');
  assert.deepStrictEqual(composed.afterSet, { theme: 'light', dataTheme: 'light' });

  assert.deepStrictEqual(errors, [], 'page errors: ' + JSON.stringify(errors));
  console.log('PASS test_core.js');
  await browser.close();
})().catch(err => { console.error('FAIL test_core.js:', err); process.exit(1); });