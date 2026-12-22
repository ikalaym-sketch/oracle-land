/* ==========================================================================
 * 檔案    : js/408_tk_kit.js
 * 版本    : r3.826.0  (2026-12-22)　天下爭霸：招式卡與卡面、召喚與隱藏奧義（秘傳試煉）、武將技能分頁、探索用據點自己的地圖與妖怪；電腦後期出兵、買賣；宿場吸引浪人；後期結算與清單畫面加速
 * 舊版    : r3.814.0  (2026-12-19)　新增：介面美術元件（和紙、漆木、木札、朱印、圖示）的九宮格／三段式繪製
 * 說明    : 天下爭霸——介面元件組。讀 a/tk/ui/slices.json（52 件，2× 原圖），圖在 a/tk/ui/*.webp。
 *           K.nine(名, x, y, w, h)：九宮格（四角固定、邊單向伸縮、中心雙向）。
 *           K.h3(名, x, y, w, h)：左右三段（整張依高度等比縮放，左右端固定，中段拉長）；K.v3：上下三段。
 *           K.fix(名, x, y, w, h)：等比整張。K.icon(名, cx, cy, s)：圖示置中。
 *           邊距＝原圖像素÷2×（目標高÷原高×2）；目標小於邊距總和時整組等比縮小；切片邊界取整，避免透底。
 *           圖還沒載好：回傳 false，呼叫端用 K.fb（純色底）代替，不會空白。
 *           K.P＝和紙上的字色（墨、淡墨、茶、綠、朱）；K.L＝漆黑上的字色（和紙白、金、淡金、綠、朱）。
 * 依賴    : 00_core（G.ctx）
 * ========================================================================== */
'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, K = TK.KIT = {}, IM = {}; let SL = null, pend = null;
  K.P = { ink: '#1e1a17', sub: '#5a4a3a', acc: '#854f0b', ok: '#3b6d11', ng: '#b8352a', dim: '#8a7f70', row: 'rgba(133,79,11,.07)', row2: 'rgba(133,79,11,.13)', line: 'rgba(133,79,11,.25)' };
  K.L = { ink: '#efe6d2', sub: '#cdbfa6', acc: '#c9a45c', ok: '#9fd27a', ng: '#e8806c', dim: '#9a8c78', row: 'rgba(255,255,255,.04)', row2: 'rgba(255,255,255,.08)', line: 'rgba(201,164,92,.3)' };
  K.load = function () { if (SL) return Promise.resolve(); if (pend) return pend;
    pend = fetch('a/tk/ui/slices.json?v=' + G.VER).then(r => r.json()).then(j => { SL = j; for (const k in j) img(k); }).catch(e => { console.warn(e); pend = null; }); return pend; };
  function img(n) { let i = IM[n]; if (!i) { i = IM[n] = new Image(); i.src = 'a/tk/ui/' + n + '.webp?v=' + G.VER; } return i.complete && i.naturalWidth ? i : null; }
  K.ok = n => !!(SL && SL[n] && img(n));
  const c = () => G.ctx;
  function piece(im, sx, sy, sw, sh, dx, dy, dw, dh) { if (sw > 0 && sh > 0 && dw > 0 && dh > 0) c().drawImage(im, sx, sy, sw, sh, Math.round(dx), Math.round(dy), Math.ceil(dw), Math.ceil(dh)); }
  K.nine = function (n, x, y, w, h, k) { const s = SL && SL[n], im = s && img(n); if (!im) return false;
    const [t, r, b, l] = s.i; let q = (k || 0.5); const fit = Math.min(1, w / ((l + r) * q || 1), h / ((t + b) * q || 1)); q *= fit;
    const T = t * q, R = r * q, Bt = b * q, L = l * q, W = s.w, H = s.h, xs = [x, x + L, x + w - R, x + w], ys = [y, y + T, y + h - Bt, y + h], sxs = [0, l, W - r, W], sys = [0, t, H - b, H];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) piece(im, sxs[j], sys[i], sxs[j + 1] - sxs[j], sys[i + 1] - sys[i], xs[j], ys[i], xs[j + 1] - xs[j], ys[i + 1] - ys[i]);
    return true; };
  K.h3 = function (n, x, y, w, h) { const s = SL && SL[n], im = s && img(n); if (!im) return false;
    const q = h / s.h, l = s.i[3], r = s.i[1], fit = Math.min(1, w / ((l + r) * q || 1)), L = l * q * fit, R = r * q * fit;
    piece(im, 0, 0, l, s.h, x, y, L, h); piece(im, l, 0, s.w - l - r, s.h, x + L, y, w - L - R, h); piece(im, s.w - r, 0, r, s.h, x + w - R, y, R, h); return true; };
  K.v3 = function (n, x, y, w, h) { const s = SL && SL[n], im = s && img(n); if (!im) return false;
    const q = w / s.w, t = s.i[0], b = s.i[2], fit = Math.min(1, h / ((t + b) * q || 1)), T = t * q * fit, Bt = b * q * fit;
    piece(im, 0, 0, s.w, t, x, y, w, T); piece(im, 0, t, s.w, s.h - t - b, x, y + T, w, h - T - Bt); piece(im, 0, s.h - b, s.w, b, x, y + h - Bt, w, Bt); return true; };
  K.fix = function (n, x, y, w, h) { const im = SL && SL[n] && img(n); if (!im) return false; c().drawImage(im, x, y, w, h); return true; };
  K.icon = function (n, cx, cy, s) { const im = img(n); if (!im) return false; c().drawImage(im, cx - s / 2, cy - s / 2, s, s); return true; };
  const TINT = {};   /* 深色底上的圖示：整張染成淺色（交接說明：放漆黑底時用透明通道染亮） */
  K.iconL = function (n, cx, cy, s, col) { const im = img(n); if (!im) return false; col = col || '#e8d4a0'; const k = n + col; let t = TINT[k];
    if (!t) { t = TINT[k] = document.createElement('canvas'); t.width = im.naturalWidth; t.height = im.naturalHeight; const g = t.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, t.width, t.height); }
    c().drawImage(t, cx - s / 2, cy - s / 2, s, s); return true; };
  K.fb = function (x, y, w, h, fill, line, r) { const g = c(); g.fillStyle = fill; G.rr(x, y, w, h, r || 4); g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = 1; G.rr(x + .5, y + .5, w - 1, h - 1, r || 4); g.stroke(); } };
  /* 常用組合 */
  K.washi = (x, y, w, h) => K.nine('ui_panel_washi', x, y, w, h, 0.4) || K.fb(x, y, w, h, '#efe6d2', '#1a0f0c', 6);
  K.lacquer = (x, y, w, h) => K.nine('ui_panel_lacquer', x, y, w, h, 0.4) || K.fb(x, y, w, h, '#1a0f0c', '#c9a45c', 6);
  K.dialog = (x, y, w, h) => K.nine('ui_dialog', x, y, w, h, 0.4) || K.washi(x, y, w, h);
  K.bar = function (x, y, w, h, k, col) { const g = c(); if (!col && TK.U2 && TK.U2.meta && TK.U2.draw('u2_bar_bg', x, y, w, h)) { const kk = Math.max(0, Math.min(1, k || 0)); if (kk > 0.01) { g.save(); g.beginPath(); g.rect(x, y, w * kk, h); g.clip(); TK.U2.draw('u2_bar_fill', x, y, w, h); g.restore(); } return; }   /* r3.826：數值條新圖（未指定顏色時） */ g.fillStyle = 'rgba(30,20,14,.55)'; G.rr(x + 2, y + 2, w - 4, h - 4, h / 2); g.fill();
    const fw = Math.max(0, Math.min(1, k)) * (w - 5); if (fw > 0) { if (col) { g.fillStyle = col; G.rr(x + 2.5, y + 2, fw, h - 4, h / 2); g.fill(); } else K.h3('ui_bar_fill', x + 2.5, y, Math.max(h, fw), h) || (g.fillStyle = '#c9a45c', g.fillRect(x + 2.5, y + 2, fw, h - 4)); }
    K.h3('ui_bar_frame', x, y, w, h); };
})();
