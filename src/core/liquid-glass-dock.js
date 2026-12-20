
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const escapeHtml = (v) => String(v ?? '').replace(/[&<>"']/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
const _LD_FRAC = 1 / 255;

function _ldBuildFilmLut(stops) {
  const lut = new Float32Array(512 * 4);
  for (let i = 0; i < 512; i++) {
    const t = i / 511;
    let a = stops[0], b = stops[1];
    if (t >= stops[3][0]) { a = b = stops[3]; }
    else if (t >= stops[2][0]) { a = stops[2]; b = stops[3]; }
    else if (t >= stops[1][0]) { a = stops[1]; b = stops[2]; }
    const k = b[0] === a[0] ? 0 : (t - a[0]) / (b[0] - a[0]);
    lut[i * 4] = (a[1] + (b[1] - a[1]) * k) / 255;
    lut[i * 4 + 1] = (a[2] + (b[2] - a[2]) * k) / 255;
    lut[i * 4 + 2] = (a[3] + (b[3] - a[3]) * k) / 255;
    lut[i * 4 + 3] = a[4] + (b[4] - a[4]) * k;
  }
  return lut;
}

const _LD_LIGHT_FILM_STOPS = [
  [0.00, 255, 255, 255, 166 / 255],
  [0.34, 255, 255, 255, 128 / 255],
  [0.72, 247, 250, 255, 110 / 255],
  [1.00, 237, 244, 255, 112 / 255]
];
const _LD_DARK_FILM_STOPS = [
  [0.00, 65, 88, 128, 0.44],
  [0.34, 58, 78, 116, 0.34],
  [0.72, 36, 52, 82, 0.28],
  [1.00, 24, 38, 62, 0.32]
];

// 主题色板：light 与 SysTrace-GlassUI 原版逐值一致；dark 使用深色玻璃膜并降低冷白底暴露。
const _LD_THEMES = {
  light: {
    bg: '#F2F6FC',
    glowA: ['rgba(11,87,208,0.094)', 'rgba(11,87,208,0)'],
    glowB: ['rgba(155,123,255,0.102)', 'rgba(155,123,255,0)'],
    capsule: ['rgba(255,255,255,0.937)', 'rgba(246,249,255,0.851)', 'rgba(237,242,251,0.761)'],
    rim: '#DCE5F2',
    topLine: 'rgba(255,255,255,0.722)',
    text: 'rgba(31,31,31,0.729)',
    textActive: '#0B57D0',
    accent: [11 * _LD_FRAC, 87 * _LD_FRAC, 208 * _LD_FRAC],
    secondary: [139 * _LD_FRAC, 92 * _LD_FRAC, 246 * _LD_FRAC],
    highlightRim: [1, 1, 1],
    filmLut: _ldBuildFilmLut(_LD_LIGHT_FILM_STOPS),
    spotlight: ['rgba(255,255,255,0.40)', 'rgba(255,255,255,0.12)', 'rgba(255,255,255,0)'],
    sweepDark: [68, 104, 176, 0.102],
    sweepLight: [255, 255, 255],
    sweepAlpha: 0.75,
    rimStops: ['rgba(255,255,255,0.851)', 'rgba(255,255,255,0.439)', 'rgba(255,255,255,0.078)', 'rgba(207,226,255,0.239)'],
    shadowStops: [[0, 'rgba(0,0,0,0.321)'], [0.54, 'rgba(0,0,0,0.188)'], [0.80, 'rgba(0,0,0,0.086)'], [1, 'rgba(0,0,0,0)']]
  },
  dark: {
    bg: '#0E1626',
    glowA: ['rgba(86,148,255,0.16)', 'rgba(86,148,255,0)'],
    glowB: ['rgba(160,130,255,0.16)', 'rgba(160,130,255,0)'],
    capsule: ['rgba(43,55,78,0.94)', 'rgba(30,41,61,0.88)', 'rgba(20,29,45,0.84)'],
    rim: 'rgba(255,255,255,0.18)',
    topLine: 'rgba(255,255,255,0.28)',
    text: 'rgba(228,236,250,0.78)',
    textActive: '#8FB8FF',
    accent: [143 * _LD_FRAC, 184 * _LD_FRAC, 255 * _LD_FRAC],
    secondary: [179 * _LD_FRAC, 155 * _LD_FRAC, 255 * _LD_FRAC],
    highlightRim: [0.86, 0.92, 1.0],
    filmLut: _ldBuildFilmLut(_LD_DARK_FILM_STOPS),
    spotlight: ['rgba(170,200,255,0.18)', 'rgba(170,200,255,0.06)', 'rgba(170,200,255,0)'],
    sweepDark: [5, 10, 22, 0.22],
    sweepLight: [180, 210, 255],
    sweepAlpha: 0.5,
    rimStops: ['rgba(210,228,255,0.55)', 'rgba(180,205,255,0.28)', 'rgba(120,150,210,0.06)', 'rgba(125,165,255,0.22)'],
    shadowStops: [[0, 'rgba(0,0,0,0.46)'], [0.54, 'rgba(0,0,0,0.27)'], [0.80, 'rgba(0,0,0,0.12)'], [1, 'rgba(0,0,0,0)']]
  }
};

function _ldNormalizeTheme(mode) {
  return mode === 'dark' || mode === 'auto' ? mode : 'light';
}
function _ldSystemDark() {
  try { return window.matchMedia('(prefers-color-scheme: dark)').matches; } catch (_) { return false; }
}
function _ldResolveTheme(mode) {
  const m = _ldNormalizeTheme(mode);
  return m === 'auto' ? (_ldSystemDark() ? 'dark' : 'light') : m;
}

function _ldRoundRect(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.arcTo(x + w, y, x + w, y + rr, rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
  ctx.lineTo(x + rr, y + h);
  ctx.arcTo(x, y + h, x, y + h - rr, rr);
  ctx.lineTo(x, y + rr);
  ctx.arcTo(x, y, x + rr, y, rr);
  ctx.closePath();
}

class LiquidGlassDock {
  constructor(host, items, opts = {}) {
    this.host = host;
    this.items = items.slice();
    this.onPick = opts.onPick || (() => {});
    this.selectedCode = opts.selected ?? this.items[0]?.code;
    this.ariaLabel = opts.ariaLabel || '分类筛选';
    this.themeMode = _ldNormalizeTheme(opts.theme);
    this.theme = _ldResolveTheme(this.themeMode);
    this.palette = _LD_THEMES[this.theme];
    this._themeMedia = null;
    this._onThemeChange = null;

    // ===== 原版 LiquidGlassDock.java 构造常量（d=1dp→1px）=====
    this.padL = 10;                 // pillL = dp(10)
    this.padR = 10;                 // pillR = w - dp(10)
    this.pillTop = 14;              // pillTop = dp(14)
    this.pillH = 50;                // pillH = 50dp
    this.itemH = 38;                // itemH = 38dp
    this.cy = 39;                   // (pillTop + pillBottom) / 2
    this.height = 78;               // onMeasure wantH = dp(78)
    this.innerPad = 6;              // innerPad = 6dp
    this.gap = 2;                   // gap = 2dp
    this.lensRx = 48;               // lensRx = 48dp
    this.lensRy = 34;               // lensRy = 34dp
    this.fontSize = 12.5;           // sp(12.5)
    this.longPressMs = opts.longPressMs || 360;
    this.touchSlop = 8;

    // 镜头像素渲染默认 2x 超采样；低内存设备或显式 renderScale:1 时降为 1x 以保住帧率
    const lowMemory = typeof navigator !== 'undefined' && navigator.deviceMemory && navigator.deviceMemory <= 4;
    this.S = (opts.renderScale === 1 || opts.renderScale === 2) ? opts.renderScale : (lowMemory ? 1 : 2);
    this._hl = null; this._hlW = 0; this._hlH = 0; this._hlKey = '';
    this._measureCtx = document.createElement('canvas').getContext('2d');
    this._fontFamily = getComputedStyle(this.host).fontFamily || '"LGPNoto", sans-serif';
    this._font = `600 ${this.fontSize}px ${this._fontFamily}`;

    this.selectedIndex = Math.max(0, this.items.findIndex(it => it.code === this.selectedCode));
    this.mode = 'none';             // none / pending / drag / lens / exit
    this.lensActive = false;
    this.lensTarget = -1;
    this.lensMask = 0;
    this.lensX = 0;
    this.lensRxCur = this.lensRx;
    this.lensRyCur = this.lensRy;
    this.lensMorph = 1;
    this.liquidStart = 0;
    this.openInfo = null;
    this.exitInfo = null;
    this.looping = false;
    this.longTimer = null;
    this.pointerId = null;
    this.downX = 0; this.downY = 0; this.downRawX = 0;
    this.snapCv = null; this.snapCtx = null; this.snapData = null;

    this.build();
    this.bind();
  }

  _initThemeWatcher() {
    this._removeThemeWatcher();
    if (this.themeMode !== 'auto' || typeof window.matchMedia !== 'function') return;
    this._themeMedia = window.matchMedia('(prefers-color-scheme: dark)');
    this._onThemeChange = () => this._applyResolvedTheme(true);
    if (this._themeMedia.addEventListener) this._themeMedia.addEventListener('change', this._onThemeChange);
    else if (this._themeMedia.addListener) this._themeMedia.addListener(this._onThemeChange);
  }

  _removeThemeWatcher() {
    if (!this._themeMedia || !this._onThemeChange) return;
    if (this._themeMedia.removeEventListener) this._themeMedia.removeEventListener('change', this._onThemeChange);
    else if (this._themeMedia.removeListener) this._themeMedia.removeListener(this._onThemeChange);
    this._themeMedia = null; this._onThemeChange = null;
  }

  _applyResolvedTheme(force = false) {
    const resolved = _ldResolveTheme(this.themeMode);
    if (!force && resolved === this.theme) return;
    this.theme = resolved;
    this.palette = _LD_THEMES[resolved];
    this._hlKey = '';
    if (this.stage) this.stage.dataset.theme = resolved;
    if (this.lensActive) this._refreshSnapshot();
    this._refreshLabels();
  }

  /** 切换主题：light / dark / auto（auto 跟随系统 prefers-color-scheme）。 */
  setTheme(mode) {
    this.themeMode = _ldNormalizeTheme(mode);
    if (this.stage) this.stage.dataset.themeMode = this.themeMode;
    this._initThemeWatcher();
    this._applyResolvedTheme(true);
  }

  getTheme() { return this.themeMode; }

  _measure(text) {
    this._measureCtx.font = this._font;
    return this._measureCtx.measureText(text).width;
  }

  build() {
    // 标签宽度：max(dp(54), textWidth + dp(28))；itemLefts 依次排开
    this.widths = this.items.map(it => Math.max(54, Math.round(this._measure(it.label) + 28)));
    this.lefts = [];
    let x = 0;
    for (let i = 0; i < this.items.length; i++) {
      this.lefts.push(x);
      x += this.widths[i] + this.gap;
    }
    const contentW = Math.max(0, x - this.gap) + this.innerPad * 2; // totalW
    this.W = contentW + this.padL + this.padR;                       // 组件宽 = 胶囊宽 + 20
    // 每个分类中心在组件坐标系里的位置（原版 pillL + innerPad + itemLefts + itemWidths/2）
    this.centers = this.lefts.map((l, i) => this.padL + this.innerPad + l + this.widths[i] / 2);

    const labelsHTML = this.items.map((it, i) =>
      `<span class="ld-label" role="tab" aria-selected="${i === this.selectedIndex ? 'true' : 'false'}" tabindex="${i === this.selectedIndex ? '0' : '-1'}" data-i="${i}" style="left:${(this.padL + this.innerPad + this.lefts[i]).toFixed(2)}px;width:${this.widths[i]}px">${escapeHtml(it.label)}</span>`).join('');

    this.host.innerHTML = `<div class="ld-stage" role="tablist" aria-label="${escapeHtml(this.ariaLabel)}" aria-orientation="horizontal" data-theme="${this.theme}" data-theme-mode="${this.themeMode}" style="width:${this.W}px;height:${this.height}px">
      <div class="ld-backdrop"></div>
      <div class="ld-goo">
        <div class="ld-goo-capsule"></div>
        <div class="ld-goo-lens"></div>
      </div>
      <div class="ld-capsule-rim"></div>
      <div class="ld-sel-back"></div>
      <div class="ld-sel-front"></div>
      <div class="ld-labels">${labelsHTML}</div>
      <canvas class="ld-canvas" width="${this.W * this.S}" height="${this.height * this.S}"></canvas>
    </div>`;

    this.stage = $('.ld-stage', this.host);
    this.gooLens = $('.ld-goo-lens', this.host);
    this.selBack = $('.ld-sel-back', this.host);
    this.selFront = $('.ld-sel-front', this.host);
    this.cv = $('.ld-canvas', this.host);
    this.cvCtx = this.cv.getContext('2d');
    this.labels = $$('.ld-label', this.host);

    this._placeSelection(false);
    this._refreshLabels();
    this._ensureSnapshotCanvas();
    this._initThemeWatcher();
  }

  _ensureSnapshotCanvas() {
    if (this.snapCv) return;
    this.snapW = this.W * this.S;
    this.snapH = this.height * this.S;
    this.snapCv = document.createElement('canvas');
    this.snapCv.width = this.snapW;
    this.snapCv.height = this.snapH;
    this.snapCtx = this.snapCv.getContext('2d', { willReadFrequently: true });
  }

  _placeSelection(animate) {
    const i = this.selectedIndex;
    const sw = this.widths[i] - 4;
    const left = this.centers[i] - sw / 2;
    const els = [this.selBack, this.selFront];
    if (!animate) for (const el of els) el.style.transition = 'none';
    for (const el of els) { el.style.left = left.toFixed(2) + 'px'; el.style.width = sw + 'px'; }
    if (!animate) { void this.selBack.offsetWidth; for (const el of els) el.style.transition = ''; }
  }

  _refreshLabels() {
    for (let i = 0; i < this.labels.length; i++) {
      const el = this.labels[i];
      const selected = i === this.selectedIndex;
      el.classList.toggle('selected', !this.lensActive && selected);
      el.classList.toggle('under-lens', this.lensActive && ((this.lensMask >> i) & 1) !== 0);
      el.setAttribute('aria-selected', selected ? 'true' : 'false');
      el.tabIndex = selected ? 0 : -1;
    }
  }

  _selectAndFocus(i) {
    if (i < 0 || i >= this.items.length) return;
    this.setSelectedByIndex(i, true);
    if (this.labels[i]) {
      try { this.labels[i].focus({ preventScroll: true }); } catch (_) { this.labels[i].focus(); }
    }
  }

  setSelectedByIndex(i, notify = true) {
    if (i < 0 || i >= this.items.length) return;
    const changed = i !== this.selectedIndex;
    this.selectedIndex = i;
    this.selectedCode = this.items[i].code;
    this._placeSelection(true);
    this._refreshLabels();
    if (notify && changed) this.onPick(this.items[i].code, this.items[i]);
  }

  setSelected(code, notify = false) {
    const i = this.items.findIndex(it => it.code === code);
    if (i >= 0) this.setSelectedByIndex(i, notify);
  }

  // ===== 原版 itemAtContentX / itemAtViewX（严格按区间命中，否则最近中心）=====
  _itemAtContentX(contentX) {
    const cx = contentX - this.innerPad;
    let best = 0, bestDist = Infinity;
    for (let i = 0; i < this.items.length; i++) {
      const l = this.lefts[i], r = l + this.widths[i];
      if (cx >= l && cx <= r) return i;
      const c = (l + r) / 2;
      const dd = Math.abs(cx - c);
      if (dd < bestDist) { bestDist = dd; best = i; }
    }
    return best;
  }

  _itemAtViewX(viewX) {
    return this._itemAtContentX(viewX - this.padL);
  }

  _clampLensX(x) {
    const min = this.padL + this.lensRx;
    const max = this.W - this.padR - this.lensRx;
    if (max < min) return (this.padL + this.W - this.padR) / 2;
    return clamp(x, min, max);
  }

  _overshoot(t, tension = 1.18) {
    return t * t * ((tension + 1) * t - tension);
  }

  bind() {
    const stage = this.stage;
    stage.addEventListener('contextmenu', e => e.preventDefault());

    // 键盘无障碍：Tab 进入当前选中项，方向键 / Home / End 移动焦点并切换，Enter / Space 选中。
    stage.addEventListener('keydown', e => {
      if (this.lensActive || this.mode === 'exit') return;
      const cur = this.labels.indexOf(document.activeElement);
      if (cur < 0) return;
      let next = cur;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (cur + 1) % this.items.length;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (cur - 1 + this.items.length) % this.items.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = this.items.length - 1;
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this._selectAndFocus(cur); return; }
      else return;
      e.preventDefault();
      this._selectAndFocus(next);
    });

    stage.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (this.mode === 'exit') {
        // 原版 ACTION_DOWN 会 cancel 掉 lensExitAnim，直接回到可交互状态
        this.lensActive = false; this.lensMask = 0; this.lensMorph = 1;
        this.mode = 'none'; this.exitInfo = null;
        this.stage.classList.remove('lens-active');
        this._refreshLabels(); this._placeSelection(false); this._clearLens();
      }
      this.pointerId = e.pointerId;
      this.mode = 'pending';
      this.downX = e.clientX; this.downY = e.clientY;
      const rect = stage.getBoundingClientRect();
      this.downRawX = e.clientX - rect.left;
      try { stage.setPointerCapture(e.pointerId); } catch (_) {}
      clearTimeout(this.longTimer);
      // 原版 postDelayed(longPressRunnable, 360)
      this.longTimer = setTimeout(() => {
        this.longTimer = null;
        if (this.mode === 'pending') this._startLens();
      }, this.longPressMs);
      e.preventDefault();
    });

    stage.addEventListener('pointermove', e => {
      if (this.mode === 'none' || this.mode === 'exit') return;
      const rect = stage.getBoundingClientRect();
      const x = e.clientX - rect.left;
      if (this.mode === 'pending') {
        const tx = e.clientX - this.downX, ty = e.clientY - this.downY;
        if (Math.abs(tx) > this.touchSlop || Math.abs(ty) > this.touchSlop) {
          clearTimeout(this.longTimer); this.longTimer = null;
          if (Math.abs(ty) > Math.abs(tx) && Math.abs(ty) > this.touchSlop) {
            // 原版：垂直方向不是本控件的手势，交还外层列表
            this.mode = 'none';
            try { stage.releasePointerCapture(e.pointerId); } catch (_) {}
            return;
          }
          this.mode = 'drag';
        }
        return;
      }
      if (this.mode === 'lens') {
        // 跟手、不磁吸：lensX 直接取指针位置，clamp 到镜头完整落在胶囊内
        this.lensX = this._clampLensX(x);
        this._updateLensTarget();
        this._syncLensMask(false);
      }
    });

    const endPress = (e, cancelled) => {
      if (this.mode === 'none' || this.mode === 'exit') return;
      clearTimeout(this.longTimer); this.longTimer = null;
      if (this.mode === 'pending') {
        if (!cancelled) {
          const rect = stage.getBoundingClientRect();
          const idx = this._itemAtViewX(e.clientX - rect.left);
          this.mode = 'none';
          this.setSelectedByIndex(idx, true); // 300ms Overshoot 过渡由 CSS 承担
        } else {
          this.mode = 'none';
        }
        return;
      }
      if (this.mode === 'drag') { this.mode = 'none'; return; }
      if (this.mode === 'lens') {
        this._finishLens(!cancelled);
      }
    };
    stage.addEventListener('pointerup', e => endPress(e, false));
    stage.addEventListener('pointercancel', e => endPress(e, true));
    stage.addEventListener('lostpointercapture', e => {
      if (this.mode === 'lens') this._finishLens(false);
      else if (this.mode === 'pending' || this.mode === 'drag') { clearTimeout(this.longTimer); this.longTimer = null; this.mode = 'none'; }
    });

    this._keyHandler = e => {
      if (e.key === 'Escape' && (this.mode === 'lens' || this.mode === 'exit')) {
        if (this.mode === 'lens') this._finishLens(false);
      }
    };
    window.addEventListener('keydown', this._keyHandler);
  }

  // ===== 原版 startLens() =====
  _startLens() {
    if (this.mode !== 'pending') return;
    this.mode = 'lens';
    this.lensActive = true;
    const now = performance.now();
    this.liquidStart = now;
    const sel = this.selectedIndex;
    const selCx = this.centers[sel];
    const selHalf = Math.max(18, (this.widths[sel] - 4) * 0.5);
    const onSelected = Math.abs(this.downRawX - selCx) <= selHalf + 8;
    const startX = onSelected ? selCx : this.downRawX;
    this.lensX = this._clampLensX(startX);
    this.lensRxCur = onSelected ? selHalf : 28;
    this.lensRyCur = this.itemH / 2;   // 19
    this.lensMorph = 0;
    this.lensTarget = -1;
    this.lensMask = 0;
    this.openInfo = { start: now, fromRx: this.lensRxCur, fromRy: this.lensRyCur };
    this.stage.classList.add('lens-active');
    this._updateLensTarget();
    this._syncLensMask(true);
    this._refreshLabels();
    this._startLoop();
    if (navigator.vibrate) { try { navigator.vibrate(8); } catch (_) {} }
  }

  // 镜头覆盖范围内（rx * 0.82）的所有分类都进入 lensMask；live 标签与快照一起变蓝
  _syncLensMask(force) {
    if (!this.lensActive) return;
    const rx = Math.max(10, this.lensRxCur);
    const range = rx * 0.82;
    let mask = 0;
    for (let i = 0; i < this.items.length; i++) {
      if (Math.abs(this.centers[i] - this.lensX) <= range) mask |= (1 << i);
    }
    if (mask !== this.lensMask || force) {
      this.lensMask = mask;
      this._refreshSnapshot();
      this._refreshLabels();
    }
  }

  _updateLensTarget() {
    const idx = this._itemAtViewX(this.lensX);
    if (idx !== this.lensTarget) this.lensTarget = idx;
  }

  // ===== 原版 refreshSnapshot()：lensActive 时不画蓝色药丸，只画胶囊底 + 按 lensMask 变蓝的文字 =====
  _refreshSnapshot() {
    this._ensureSnapshotCanvas();
    const c = this.snapCtx;
    const S = this.S, W = this.W, H = this.height;
    const { padL, padR, pillTop, pillH, cy } = this;
    const pillW = W - padL - padR, rad = pillH / 2;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.snapW, this.snapH);
    c.setTransform(S, 0, 0, S, 0, 0);

    // 快照底：light 为原版 GlassTheme.BG #F2F6FC；dark 用深色玻璃底，避免镜头透出冷白
    const pal = this.palette;
    c.fillStyle = pal.bg;
    c.fillRect(0, 0, W, H);

    c.save();
    _ldRoundRect(c, padL, pillTop, pillW, pillH, rad);
    c.clip();

    // drawGlow(ambientShaderA / B)
    let g = c.createRadialGradient(W * 0.24, cy, 0, W * 0.24, cy, W * 0.50);
    g.addColorStop(0, pal.glowA[0]);
    g.addColorStop(1, pal.glowA[1]);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    g = c.createRadialGradient(W * 0.78, cy, 0, W * 0.78, cy, W * 0.45);
    g.addColorStop(0, pal.glowB[0]);
    g.addColorStop(1, pal.glowB[1]);
    c.fillStyle = g; c.fillRect(0, 0, W, H);

    // 玻璃胶囊底渐变
    g = c.createLinearGradient(0, pillTop, 0, pillTop + pillH);
    g.addColorStop(0, pal.capsule[0]);
    g.addColorStop(0.48, pal.capsule[1]);
    g.addColorStop(1, pal.capsule[2]);
    c.fillStyle = g;
    c.fillRect(padL, pillTop, pillW, pillH);
    c.restore();

    // 描边
    c.save();
    c.strokeStyle = pal.rim; c.lineWidth = 1;
    _ldRoundRect(c, padL, pillTop, pillW, pillH, rad);
    c.stroke();

    // 顶部内高光
    c.strokeStyle = pal.topLine;
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(padL + rad, pillTop + 1.3);
    c.lineTo(W - padR - rad, pillTop + 1.3);
    c.stroke();

    // 分类文字：lensActive 时按 lensMask 变 active 色，否则普通文字色
    c.font = this._font;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (let i = 0; i < this.items.length; i++) {
      const on = (this.lensMask & (1 << i)) !== 0;
      c.fillStyle = on ? pal.textActive : pal.text;
      c.fillText(this.items[i].label, this.centers[i], cy - 0.4);
    }

    c.setTransform(1, 0, 0, 1, 0, 0);
    this.snapData = c.getImageData(0, 0, this.snapW, this.snapH).data;
  }

  // ===== 原版 finishLens(commit) =====
  _finishLens(commit) {
    if (!this.lensActive || this.mode === 'exit') return;
    const target = commit ? (this.lensTarget >= 0 ? this.lensTarget : this.selectedIndex) : this.selectedIndex;
    if (!commit) { this.lensTarget = this.selectedIndex; this._refreshSnapshot(); }
    let endRx = this.lensRxCur, endRy = this.lensRyCur, endCx = this.lensX;
    if (target >= 0 && target < this.items.length) {
      endRx = Math.max(18, (this.widths[target] - 4) * 0.5);
      endRy = this.itemH / 2;
      const lim = Math.min(endRx, this.lensRx);
      let lo = this.padL + lim, hi = this.W - this.padR - lim;
      if (hi < lo) { lo = hi = (this.padL + this.W - this.padR) / 2; }
      endCx = clamp(this.centers[target], lo, hi);
    }
    this.exitInfo = {
      start: performance.now(), dur: commit ? 210 : 170,
      fromX: this.lensX, toX: endCx,
      fromRx: this.lensRxCur, toRx: endRx,
      fromRy: this.lensRyCur, toRy: endRy,
      fromMorph: this.lensMorph
    };
    this.mode = 'exit';

    if (commit && target >= 0 && target < this.items.length) {
      const changed = target !== this.selectedIndex;
      this.selectedIndex = target;
      this.selectedCode = this.items[target].code;
      this._placeSelection(false); // 镜头收起前药丸仍隐藏，落位后直接出现在新分类
      this._refreshLabels();
      if (changed) this.onPick(this.items[target].code, this.items[target]);
      if (navigator.vibrate) { try { navigator.vibrate(5); } catch (_) {} }
    }
    this._startLoop();
  }

  _startLoop() {
    if (this.looping) return;
    this.looping = true;
    const step = (now) => {
      if (this.mode === 'lens') {
        // OvershootInterpolator(1.18)，280ms
        const t = clamp((now - this.openInfo.start) / 280, 0, 1);
        const v = this._overshoot(t, 1.18);
        this.lensMorph = clamp(v, 0, 1);
        this.lensRxCur = this.openInfo.fromRx + (this.lensRx - this.openInfo.fromRx) * v;
        this.lensRyCur = this.openInfo.fromRy + (this.lensRy - this.openInfo.fromRy) * v;
        this._syncLensMask(false);
        this._renderFrame(now);
        requestAnimationFrame(step);
        return;
      }
      if (this.mode === 'exit' && this.exitInfo) {
        const e = this.exitInfo;
        const t = clamp((now - e.start) / e.dur, 0, 1);
        // DecelerateInterpolator(1.7f): 1 - (1 - t)^(2 * 1.7)
        const k = 1 - Math.pow(1 - t, 3.4);
        this.lensX = e.fromX + (e.toX - e.fromX) * k;
        this.lensRxCur = e.fromRx + (e.toRx - e.fromRx) * k;
        this.lensRyCur = e.fromRy + (e.toRy - e.fromRy) * k;
        this.lensMorph = e.fromMorph * (1 - k);
        this._syncLensMask(false);
        this._renderFrame(now);
        if (t >= 1) {
          this.lensActive = false;
          this.lensMask = 0;
          this.lensMorph = 1;
          this.mode = 'none';
          this.exitInfo = null;
          this.stage.classList.remove('lens-active');
          this._refreshLabels();
          this._placeSelection(false);
          this._clearLens();
          this.looping = false;
          return;
        }
        requestAnimationFrame(step);
        return;
      }
      this.looping = false;
    };
    requestAnimationFrame(step);
  }

  // ===== HIGHLIGHT_SHADER 逐行移植（每个逻辑像素一个采样，2x 输出复用）=====
  _buildHighlight(rx, ry, elapsed) {
    const w = rx * 2, h = ry * 2;
    const timeKey = Math.floor(elapsed * 30); // 高光场变化缓慢：量化到 30Hz 复用，省掉一半以上的逐帧三角函数
    const key = this.theme + ':' + timeKey;
    if (this._hl && this._hlW === w && this._hlH === h && this._hlKey === key) return this._hl;
    const out = this._hl && this._hlW === w && this._hlH === h ? this._hl : (this._hl = new Float32Array(w * h * 4));
    this._hlW = w; this._hlH = h; this._hlKey = key;
    const uUnit = 174, uStrength = 0.32, uEdge = 1.0, uRim = 1.5;
    const uTime = 97.45 + elapsed * 0.55;
    const pal = this.palette;
    const pr = pal.accent[0], pg = pal.accent[1], pb = pal.accent[2];
    const mix = 0.55;
    const tintR = pr * (1 - mix) + pal.secondary[0] * mix;
    const tintG = pg * (1 - mix) + pal.secondary[1] * mix;
    const tintB = pb * (1 - mix) + pal.secondary[2] * mix;
    const hr = pal.highlightRim[0], hg = pal.highlightRim[1], hb = pal.highlightRim[2];
    let o = 0;
    for (let iy = 0; iy < h; iy++) {
      const py = (iy + 0.5) / uUnit;
      for (let ix = 0; ix < w; ix++) {
        const px = (ix + 0.5) / uUnit;
        const s1 = 0.92 * py + 0.31 * uTime;
        const s2 = 0.81 * px - 0.27 * uTime + 1.7;
        const qx = px + 0.36 * Math.sin(s1), qy = py + 0.36 * Math.sin(s2);
        const s3 = 1.65 * qy - 0.23 * uTime + 2.4;
        const s4 = 1.45 * qx + 0.25 * uTime + 0.3;
        const rx2 = qx + 0.17 * Math.sin(s3), ry2 = qy + 0.17 * Math.sin(s4);
        const aa = 1.05 * rx2 + 0.62 * ry2 + 0.13 * uTime;
        const bb = -0.48 * rx2 + 1.25 * ry2 - 0.11 * uTime + 1.2;
        const f = 0.55 * Math.sin(aa) + 0.45 * Math.sin(bb);
        const ca = 0.55 * Math.cos(aa), cb = 0.45 * Math.cos(bb);
        const grx = ca * 1.05 - cb * 0.48, gry = ca * 0.62 + cb * 1.25;
        const gqx = grx + gry * 0.2465 * Math.cos(s4);
        const gqy = grx * 0.2805 * Math.cos(s3) + gry;
        const hgx = gqx + gqy * 0.2916 * Math.cos(s2);
        const hgy = gqx * 0.3312 * Math.cos(s1) + gqy;
        const gl = Math.max(Math.sqrt(hgx * hgx + hgy * hgy), 0.12);
        const d = (f - 0.18) * uUnit / gl;
        const rim = Math.exp(-(d * d) / (uRim * uRim));
        const lipD = (d - 3.2 * uRim) / (2.2 * uRim);
        const lip = Math.exp(-lipD * lipD);
        const body = clamp(0.5 + d / (12.0 * uRim), 0, 1);
        const depth = clamp(d / (0.6 * uUnit), 0, 1);
        const nx = -hgx / gl, ny = -hgy / gl;
        const lit = clamp(nx * -0.45 + ny * -0.89, -1, 1);
        const litP = lit > 0 ? lit : 0;
        const litN = lit < 0 ? -lit : 0;
        const k = uStrength;
        const aBody = k * (0.050 * body + 0.025 * depth);
        const aRim = k * uEdge * rim * (0.22 + 0.45 * litP);
        const aLip = k * uEdge * lip * litN * 0.20;
        const aShade = k * uEdge * rim * litN * 0.06;
        let cr = tintR * aBody, cg = tintG * aBody, cb2 = tintB * aBody;
        let al = aBody;
        cr = pr * 0.6 * aShade + cr * (1 - aShade);
        cg = pg * 0.6 * aShade + cg * (1 - aShade);
        cb2 = pb * 0.6 * aShade + cb2 * (1 - aShade);
        al = aShade + al * (1 - aShade);
        // rimColor = mix(highlightRim, secondary, 0.45 * dark)，dark = 0 → highlightRim（light 为白色）
        cr = hr * aLip + cr * (1 - aLip);
        cg = hg * aLip + cg * (1 - aLip);
        cb2 = hb * aLip + cb2 * (1 - aLip);
        al = aLip + al * (1 - aLip);
        cr = hr * aRim + cr * (1 - aRim);
        cg = hg * aRim + cg * (1 - aRim);
        cb2 = hb * aRim + cb2 * (1 - aRim);
        al = aRim + al * (1 - aRim);
        out[o++] = cr; out[o++] = cg; out[o++] = cb2; out[o++] = al;
      }
    }
    return out;
  }

  // ===== REFRACT_SHADER + 白霜玻璃膜 + HIGHLIGHT_SHADER + 柔光/流动光带/rim =====
  _renderLensBuffer(rx, ry, left, top, now) {
    const S = this.S;
    const w = rx * 2, h = ry * 2;
    const bw = w * S, bh = h * S;
    if (!this._bufCv) {
      this._bufCv = document.createElement('canvas');
      this._bufCtx = this._bufCv.getContext('2d', { willReadFrequently: true });
    }
    const cv = this._bufCv;
    if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; }
    const ctx = this._bufCtx;
    if (!this._img || this._imgW !== bw || this._imgH !== bh) {
      this._img = ctx.createImageData(bw, bh);
      this._imgW = bw; this._imgH = bh;
    }
    const img = this._img, out = img.data;
    const snap = this.snapData, sw = this.snapW, sh = this.snapH;
    const elapsed = Math.max(0, (now - this.liquidStart) / 1000);
    const hl = this._buildHighlight(rx, ry, elapsed);
    const pal = this.palette, filmLut = pal.filmLut;

    const halfW = rx, halfH = ry, radius = ry;
    const full = Math.min(24, Math.min(rx, ry) * 0.88);
    const morph = clamp(this.lensMorph, 0, 1);
    const rh = full + (24 - full) * morph;
    const ra = rh;
    const gradRadius = Math.min(ry * 1.5, Math.min(rx, ry));
    const cornerX = halfW - radius;      // rx - ry
    const gradXOff = halfW - gradRadius;
    const gradYOff = halfH - gradRadius;
    const invDiag = 1 / (w * w + h * h);
    const sw4 = sw * 4;
    let o = 0;

    for (let py = 0; py < bh; py++) {
      const y = (py + 0.5) / S;
      const cy0 = y - halfH, acy = Math.abs(cy0);
      const iy = Math.min(h - 1, Math.floor(y));
      for (let px = 0; px < bw; px++) {
        const x = (px + 0.5) / S;
        const cx0 = x - halfW, acx = Math.abs(cx0);

        // --- REFRACT_SHADER: sdRoundedRect(centered, halfSize, cornerRadius=ry) ---
        const ccx = acx - cornerX;
        const ccy = acy; // acy - (halfH - radius) = acy
        const ccxP = ccx > 0 ? ccx : 0;
        const ccyP = ccy > 0 ? ccy : 0;
        const outside = Math.sqrt(ccxP * ccxP + ccyP * ccyP) - radius;
        const inside = Math.min(Math.max(ccx, ccy), 0);
        const sd = outside + inside;
        let sx = x, sy = y;
        if (-sd < rh) {
          const sdIn = sd < 0 ? sd : 0;
          let q = 1 + sdIn / rh;
          if (q > 1) q = 1; else if (q < -1) q = -1;
          const dAmt = (1 - Math.sqrt(Math.max(0, 1 - q * q))) * -ra;
          // gradSdRoundedRect(centered, halfSize, gradRadius)
          const gcx = acx - gradXOff, gcy = acy - gradYOff;
          let gx, gy;
          if (gcx >= 0 || gcy >= 0) {
            const vx = gcx > 0 ? gcx : 0, vy = gcy > 0 ? gcy : 0;
            const vl = Math.sqrt(vx * vx + vy * vy) || 1;
            gx = Math.sign(cx0) * vx / vl;
            gy = Math.sign(cy0) * vy / vl;
          } else {
            const stepX = gcx >= gcy ? 1 : 0;
            gx = Math.sign(cx0) * stepX;
            gy = Math.sign(cy0) * (1 - stepX);
          }
          const glen = Math.sqrt(gx * gx + gy * gy) || 1;
          sx = x + dAmt * gx / glen;
          sy = y + dAmt * gy / glen;
        }

        // 快照双线性采样（dock 坐标：left + sx, top + sy）
        let fx = (left + sx) * S - 0.5;
        let fy = (top + sy) * S - 0.5;
        if (fx < 0) fx = 0; else if (fx > sw - 1.001) fx = sw - 1.001;
        if (fy < 0) fy = 0; else if (fy > sh - 1.001) fy = sh - 1.001;
        const x0 = fx | 0, y0 = fy | 0;
        const tx = fx - x0, ty = fy - y0;
        const i00 = (y0 * sw + x0) * 4;
        const i10 = i00 + 4, i01 = i00 + sw4, i11 = i01 + 4;
        const w00 = (1 - tx) * (1 - ty), w10 = tx * (1 - ty), w01 = (1 - tx) * ty, w11 = tx * ty;
        let r = snap[i00] * w00 + snap[i10] * w10 + snap[i01] * w01 + snap[i11] * w11;
        let g = snap[i00 + 1] * w00 + snap[i10 + 1] * w10 + snap[i01 + 1] * w01 + snap[i11 + 1] * w11;
        let b = snap[i00 + 2] * w00 + snap[i10 + 2] * w10 + snap[i01 + 2] * w01 + snap[i11 + 2] * w11;

        // --- 白霜冷玻璃体膜：LinearGradient((0,0)→(w,h), 0xA6FFFFFF / 0x80FFFFFF / 0x6EF7FAFF / 0x70EDF4FF) ---
        const tf = (x * w + y * h) * invDiag;
        const li = (tf <= 0 ? 0 : tf >= 1 ? 511 : (tf * 511) | 0) * 4;
        const fa = filmLut[li + 3];
        r = filmLut[li] * 255 * fa + r * (1 - fa);
        g = filmLut[li + 1] * 255 * fa + g * (1 - fa);
        b = filmLut[li + 2] * 255 * fa + b * (1 - fa);

        // --- HIGHLIGHT_SHADER（预计算逻辑像素层，预乘 source-over）---
        const hi = (iy * w + Math.min(w - 1, Math.floor(x))) * 4;
        const ha = hl[hi + 3];
        r = hl[hi] * 255 + r * (1 - ha);
        g = hl[hi + 1] * 255 + g * (1 - ha);
        b = hl[hi + 2] * 255 + b * (1 - ha);

        out[o++] = r; out[o++] = g; out[o++] = b; out[o++] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);

    // --- ④ 左上静态柔光斑、⑤ 两道 -22° 流动光带、⑥ 渐变边缘 rim ---
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.beginPath();
    _ldRoundRect(ctx, 0, 0, bw, bh, ry * S);
    ctx.clip();
    ctx.setTransform(S, 0, 0, S, 0, 0);

    // ④ drawOval(w*.04, -h*.42, w*.66, h*.58) + RadialGradient(w*.30, h*.18, rx*.60)
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(w * 0.04 + w * 0.31, -h * 0.42 + h * 0.50, w * 0.31, h * 0.50, 0, 0, Math.PI * 2);
    ctx.clip();
    let g = ctx.createRadialGradient(w * 0.30, h * 0.18, 0, w * 0.30, h * 0.18, rx * 0.60);
    g.addColorStop(0, pal.spotlight[0]);
    g.addColorStop(0.52, pal.spotlight[1]);
    g.addColorStop(1, pal.spotlight[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    // ⑤ 两道斜向流动的玻璃光带
    const p1 = (elapsed * 0.155) % 1;
    const p2 = (p1 + 0.5) % 1;
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-22 * Math.PI / 180);
    ctx.translate(-w / 2, -h / 2);
    this._drawSweep(ctx, w, h, p1, 0.26, 0x40, pal);
    this._drawSweep(ctx, w, h, p2, 0.16, 0x26, pal);
    ctx.restore();

    // ⑥ 玻璃边缘 rim
    const inset = 0.6;
    const rg = ctx.createLinearGradient(0, 0, w, h);
    rg.addColorStop(0, pal.rimStops[0]);
    rg.addColorStop(0.30, pal.rimStops[1]);
    rg.addColorStop(0.68, pal.rimStops[2]);
    rg.addColorStop(1, pal.rimStops[3]);
    ctx.strokeStyle = rg;
    ctx.lineWidth = 1.05;
    _ldRoundRect(ctx, inset, inset, w - inset * 2, h - inset * 2, Math.max(0, ry - inset));
    ctx.stroke();

    ctx.restore();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    return cv;
  }

  _drawSweep(ctx, w, h, phase, halfW, alpha, pal = this.palette) {
    const span = w * 1.6;
    const scx = -w * 0.55 + phase * span;
    const hw = halfW * w;
    const sd = pal.sweepDark, sl = pal.sweepLight;
    // 左侧冷色折射暗带
    let g = ctx.createLinearGradient(scx - hw * 1.18, 0, scx + hw * 0.12, 0);
    g.addColorStop(0, `rgba(${sd[0]},${sd[1]},${sd[2]},0)`);
    g.addColorStop(0.56, `rgba(${sd[0]},${sd[1]},${sd[2]},${sd[3]})`);
    g.addColorStop(1, `rgba(${sd[0]},${sd[1]},${sd[2]},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(-w, -h * 2, w * 3, h * 5);
    // 白色光带
    const a = (alpha / 255) * pal.sweepAlpha;
    g = ctx.createLinearGradient(scx - hw, 0, scx + hw, 0);
    g.addColorStop(0, `rgba(${sl[0]},${sl[1]},${sl[2]},0)`);
    g.addColorStop(0.5, `rgba(${sl[0]},${sl[1]},${sl[2]},${a.toFixed(3)})`);
    g.addColorStop(1, `rgba(${sl[0]},${sl[1]},${sl[2]},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(-w, -h * 2, w * 3, h * 5);
  }

  _renderFrame(now) {
    const S = this.S, ctx = this.cvCtx;
    const W = this.W, H = this.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W * S, H * S);

    const rxCur = Math.max(2, this.lensRxCur);
    const ryCur = Math.max(2, this.lensRyCur);
    const cx = this.lensX, cy = this.cy;
    const rxI = Math.max(2, Math.round(rxCur));
    const ryI = Math.max(2, Math.round(ryCur));
    const left = Math.round(cx) - rxI;
    const top = Math.round(cy) - ryI;

    // 1) 镜头下方柔和投影：translate(cx, cy+4)、clipRect(-sr,0,sr,sr)、RadialGradient(sr=rx*1.14)
    const sr = Math.max(10, rxCur) * 1.14;
    ctx.save();
    ctx.setTransform(S, 0, 0, S, 0, 0);
    ctx.translate(cx, cy + 4);
    ctx.beginPath();
    ctx.rect(-sr, 0, sr * 2, sr);
    ctx.clip();
    const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, sr);
    for (const [stop, color] of this.palette.shadowStops) sg.addColorStop(stop, color);
    ctx.fillStyle = sg;
    ctx.fillRect(-sr, 0, sr * 2, sr);
    ctx.restore();

    // 2) 折射镜头：圆角胶囊 (cornerRadius=ry) 裁剪
    const buf = this._renderLensBuffer(rxI, ryI, left, top, now);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.beginPath();
    _ldRoundRect(ctx, left * S, top * S, rxI * 2 * S, ryI * 2 * S, ryI * S);
    ctx.clip();
    ctx.drawImage(buf, left * S, top * S);
    ctx.restore();

    // 3) gooey 层：镜头厚边、拉丝液桥、滞后液滴、原选中药丸锚点
    const halo = 2;
    this.gooLens.style.left = (left - halo) + 'px';
    this.gooLens.style.top = (top - halo) + 'px';
    this.gooLens.style.width = (rxI * 2 + halo * 2) + 'px';
    this.gooLens.style.height = (ryI * 2 + halo * 2) + 'px';
    this.gooLens.style.borderRadius = (ryI + halo) + 'px';
    this.gooLens.style.opacity = '1';

  }

  _clearLens() {
    const ctx = this.cvCtx, S = this.S;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.W * S, this.height * S);
    if (this.gooLens) this.gooLens.style.opacity = '0';
  }

  destroy() {
    clearTimeout(this.longTimer); this.longTimer = null;
    this._removeThemeWatcher();
    if (this._keyHandler) window.removeEventListener('keydown', this._keyHandler);
    this.mode = 'none'; this.lensActive = false; this.looping = false;
    if (this.host) this.host.innerHTML = '';
  }
}
