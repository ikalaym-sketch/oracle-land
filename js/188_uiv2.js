/* ============================================================
 * 檔名    : 188_uiv2.js
 * Version : r3.273.0  (2026-12-01)　新增。選單 UI v2 共用外觀：和紙卡、漆木按鈕／牌子、內容區自動換成深字
 * 內容    : ・內容區（選單分頁、店舖內容）開啟 UIV2.begin()～end() 時：
 *             1. 沒指定底色的 box() → 和紙卡（米白底＋紙紋＋淡金框）。
 *             2. button() → 主按鈕＝漆木金框；一般＝淡框深字；不能按＝淡色。
 *             3. 其他直接寫在各頁的顏色（文字、底塊、框線）把明暗反過來（保留色相）：
 *                淺色字→深色字、深色底塊→淺色底塊，原本深底淺字的頁面不用逐頁改也能放在和紙上。
 *           ・raw()：裝備格、圖示等要維持深底的地方，暫停換色。
 *           ・外框（左欄、頂列）不換色，維持墨色。
 * 效能    : 只在選單開啟時、畫內容區那段才掛上換色；換色結果有快取。遊戲畫面完全不經過這裡。
 * 依賴    : 00_core（G.ctx／G.rr／G.txt）、08_menu（M.hits）
 * ============================================================ */
'use strict';
(function () {
  const ctx = G.ctx, M = G.MENU; if (!ctx || !M) return;
  const UV = G.UIV2 = { on: 0, raw: 0 };

  /* ---------- 換色：HSL 明度反轉（保留色相、飽和度） ---------- */
  const cache = new Map();
  function parse(c) {
    let m = /^#([0-9a-f]{3,8})$/i.exec(c);
    if (m) { let h = m[1]; if (h.length === 3 || h.length === 4) h = h.split('').map(x => x + x).join('');
      const n = parseInt(h.slice(0, 6), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255, h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1]; }
    m = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(c);
    if (m) return [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]];
    return null; }
  function inv(c) {
    if (typeof c !== 'string') return c; let v = cache.get(c); if (v !== undefined) return v;
    const p = parse(c.trim()); if (!p) { cache.set(c, c); return c; }
    let [r, g, b, a] = p; r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0, l = (mx + mn) / 2;
    if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
    if (l < 0.2 && a > 0.55) { v = 'rgba(120,88,48,' + (0.10 + 0.06 * (1 - l / 0.2)).toFixed(2) + ')'; cache.set(c, v); return v; }   // 深色底塊 → 和紙上的淡褐底
    l = 1 - l; if (l < 0.5) l = Math.max(0.1, l * 0.92);   // 淺字變深字時再壓暗一點，和紙上比較清楚
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p2 = 2 * l - q;
    const f = t => { t = t < 0 ? t + 1 : t > 1 ? t - 1 : t; return t < 1 / 6 ? p2 + (q - p2) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p2 + (q - p2) * (2 / 3 - t) * 6 : p2; };
    const R = s ? f(h + 1 / 3) : l, Gc = s ? f(h) : l, B = s ? f(h - 1 / 3) : l;
    v = 'rgba(' + Math.round(R * 255) + ',' + Math.round(Gc * 255) + ',' + Math.round(B * 255) + ',' + (+a.toFixed(3)) + ')'; cache.set(c, v); return v; }
  UV.inv = inv;
  /* 文字：單純明度反轉（深字底塊規則不套用在字上，深色牌子上的深字會變淺字） */
  const tcache = new Map();
  function invT(c) { if (typeof c !== 'string') return c; let v = tcache.get(c); if (v !== undefined) return v; const p = parse(c.trim()); if (!p) { tcache.set(c, c); return c; }
    const [r, g, b, a] = p, l = (Math.max(r, g, b) + Math.min(r, g, b)) / 510; v = l < 0.2 ? 'rgba(' + [r, g, b].map(q => Math.round(255 - (255 - q) * 0.12)).join(',') + ',' + a + ')' : inv(c); tcache.set(c, v); return v; }
  const txt0 = G.txt; G.txt = function (t, x, y, s, col, al, font, w) { if (!UV.on || UV.raw) return txt0(t, x, y, s, col, al, font, w); UV.raw++; try { return txt0(t, x, y, s, invT(col), al, font, w); } finally { UV.raw--; } };

  /* ---------- 掛上／拿掉換色（只掛在主畫布這一個 ctx） ---------- */
  const P = CanvasRenderingContext2D.prototype, dF = Object.getOwnPropertyDescriptor(P, 'fillStyle'), dS = Object.getOwnPropertyDescriptor(P, 'strokeStyle');
  UV.begin = function () { if (UV.on++) return;
    Object.defineProperty(ctx, 'fillStyle', { configurable: true, get() { return dF.get.call(this); }, set(v) { dF.set.call(this, UV.raw ? v : inv(v)); } });
    Object.defineProperty(ctx, 'strokeStyle', { configurable: true, get() { return dS.get.call(this); }, set(v) { dS.set.call(this, UV.raw ? v : inv(v)); } }); };
  UV.end = function () { if (UV.on <= 0) return; if (--UV.on) return; delete ctx.fillStyle; delete ctx.strokeStyle; UV.raw = 0; };
  UV.run = function (f) { UV.begin(); try { return f(); } finally { UV.end(); } };
  UV.rawRun = function (f) { UV.raw++; try { return f(); } finally { UV.raw--; } };

  /* ---------- 和紙紋 ---------- */
  let pat = null;
  function washi() { if (pat) return pat; const c = document.createElement('canvas'); c.width = c.height = 160; const x = c.getContext('2d');
    x.fillStyle = '#efe5d0'; x.fillRect(0, 0, 160, 160); let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 900; i++) { x.fillStyle = 'rgba(110,80,45,' + (0.03 + rnd() * 0.06).toFixed(3) + ')'; x.fillRect(rnd() * 160, rnd() * 160, 1 + rnd(), 1 + rnd()); }
    for (let i = 0; i < 26; i++) { x.strokeStyle = 'rgba(120,90,50,' + (0.04 + rnd() * 0.05).toFixed(3) + ')'; x.lineWidth = 0.6; x.beginPath(); const y0 = rnd() * 160, x0 = rnd() * 160, L = 20 + rnd() * 50;
      x.moveTo(x0, y0); x.quadraticCurveTo(x0 + L / 2, y0 + (rnd() - 0.5) * 6, x0 + L, y0 + (rnd() - 0.5) * 4); x.stroke(); }
    pat = ctx.createPattern(c, 'repeat'); return pat; }
  UV.INK = '#2a1d10'; UV.SUB = '#4a3726'; UV.DIM = '#8a765e'; UV.RED = '#b8442f';

  /* ---------- 元件 ---------- */
  UV.card = function (x, y, w, h) { UV.rawRun(() => { G.rr(x, y, w, h, 8); ctx.fillStyle = '#efe5d0'; ctx.fill(); ctx.fillStyle = washi(); ctx.fill();
    ctx.strokeStyle = 'rgba(176,138,74,.55)'; ctx.lineWidth = 1; G.rr(x + .5, y + .5, w - 1, h - 1, 8); ctx.stroke(); }); };
  function lacquer(x, y, w, h, r) { const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#6a3a1e'); g.addColorStop(1, '#3e2112');
    G.rr(x, y, w, h, r); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#c9a24e'; ctx.lineWidth = 1; G.rr(x + .5, y + .5, w - 1, h - 1, r); ctx.stroke();
    ctx.fillStyle = 'rgba(255,220,160,.18)'; ctx.fillRect(x + r, y + 1.5, w - 2 * r, 1); }
  UV.lacquer = (x, y, w, h, r) => UV.rawRun(() => lacquer(x, y, w, h, r || 6));
  UV.button = function (x, y, w, h, label, f, kind) { const main = kind === 'main', off = kind === 'off';
    UV.rawRun(() => { if (main) lacquer(x, y, w, h, 6);
      else { G.rr(x, y, w, h, 6); ctx.fillStyle = off ? '#ddd1b9' : '#eadfc7'; ctx.fill(); /* 不透明：深底或和紙上都看得清楚 */ ctx.strokeStyle = off ? 'rgba(90,60,30,.18)' : 'rgba(90,60,30,.42)'; ctx.lineWidth = 1; G.rr(x + .5, y + .5, w - 1, h - 1, 6); ctx.stroke(); }
      G.txt(label, x + w / 2, y + h / 2 + 1, 13, main ? '#fff3d6' : off ? '#a8977f' : UV.INK, 'center', G.FONT, 700); });
    if (!off && f) M.hits.push({ x, y, w, h, f }); };
  UV.plaque = function (t, x, y, size) { size = size || 12; const fs = G.FS(); ctx.font = `700 ${size * fs}px ${G.FONT}`; const w = ctx.measureText(t).width + 22, h = (size + 8) * fs;
    UV.rawRun(() => { const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#4e2c1a'); g.addColorStop(1, '#2e1a10'); G.rr(x, y, w, h, 3); ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = '#b08a4a'; ctx.lineWidth = 1; G.rr(x + .5, y + .5, w - 1, h - 1, 3); ctx.stroke(); G.txt(t, x + w / 2, y + h / 2 + 1, size, '#f3e3c0', 'center', G.FONT, 700); }); return w; };
  /* 斑馬條：第 i 列（偶數列加淡底） */
  UV.zebra = function (i, x, y, w, h) { if (i % 2) return; UV.rawRun(() => { ctx.fillStyle = 'rgba(120,88,48,.10)'; G.rr(x, y, w, h, 4); ctx.fill(); }); };
  /* 還有內容：底部淡出＋▼ */
  UV.more = function (x, y, w) { UV.rawRun(() => { const g = ctx.createLinearGradient(0, y - 26, 0, y); g.addColorStop(0, 'rgba(239,229,208,0)'); g.addColorStop(0.7, 'rgba(239,229,208,1)'); ctx.fillStyle = g; ctx.fillRect(x, y - 26, w, 26);
    const cx = x + w / 2, cy = y - 12, r = 10; const gg = ctx.createLinearGradient(0, cy - r, 0, cy + r); gg.addColorStop(0, '#5a3220'); gg.addColorStop(1, '#341c12'); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); ctx.fillStyle = gg; ctx.fill();
    ctx.strokeStyle = '#b08a4a'; ctx.lineWidth = 1; ctx.stroke(); G.txt('▼', cx, cy + 1, 9, '#f3e3c0', 'center', G.FONT, 700); }); };
})();
/* 店舖等頁面中途開啟換色時，畫完一定收掉 */
(function () { const M = G.MENU, UV = G.UIV2; if (!M || !UV) return; const md = M.draw; M.draw = function () { const n0 = UV.on; try { return md.apply(this, arguments); } finally { while (UV.on > n0) UV.end(); } }; })();
