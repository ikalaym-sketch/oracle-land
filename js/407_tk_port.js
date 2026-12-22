/* ==========================================================================
 * 檔案    : js/407_tk_port.js
 * 版本    : r3.827.0  (2026-12-22)　頭不在最上面的半身像（獸形）可在 heroes.json 用 hd 指定頭像範圍 [左, 上, 邊長]（佔整張的比例）
 * 舊版    : r3.814.0  (2026-12-19)　新增：武將肖像（半身像，沒有就從角色圖待機格自動裁頭像）；頭像整張放進框內；半身：沒有半身像的武將從角色圖集裁半身（P.half）
 * 說明    : 天下爭霸——武將肖像。TK.PORT.get(名字) → 128×128 畫布（還沒好回 null，背景載入）；TK.PORT.draw(名字, x, y, w, h) 直接畫（沒圖先畫首字）。
 *           1. 有半身像（heroes.json 的 bu → a/bust/bust_*.webp，146 位）：取不透明範圍上半部的正方形（頭肩）。
 *           2. 沒有（84 位，多為妖怪）：載入角色圖集（heroes.json 的 at；一般妖怪用敵人圖集 e_代號），取待機（沒有就跑步／走路）第 1 格，同樣裁頭肩；
 *              裁好後若圖集是為了肖像才載的就釋放。
 *           頭部中心＝不透明範圍最上面 25% 的像素平均位置。同時最多載 2 個圖集；結果快取到離開天下爭霸。
 * 依賴    : 12_anim（G.ANIM.load／free）、401_tk_data
 * ========================================================================== */
'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, P = TK.PORT = {}, C = {}, SZ = 128, Q = []; let busy = 0;
  /* 半身（對話、事件用）：不透明範圍上半部、以頭部為中心的正方形，256×256 透明底 */
  function half(src, sw, sh) { const t = document.createElement('canvas'); t.width = sw; t.height = sh; const g = t.getContext('2d'); g.drawImage(src, 0, 0); let d; try { d = g.getImageData(0, 0, sw, sh).data; } catch (e) { return null; }
    let x0 = sw, y0 = sh, x1 = 0, y1 = 0; for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) if (d[(y * sw + x) * 4 + 3] > 60) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } if (x1 <= x0) return null;
    const bh = y1 - y0 + 1, xs = []; for (let y = Math.round(y0 + bh * 0.35); y < y0 + bh * 0.75; y += 2) for (let x = x0; x <= x1; x++) if (d[(y * sw + x) * 4 + 3] > 60) xs.push(x);   /* 軀幹的中位數（避開舉高的武器） */
    xs.sort((a, b) => a - b); const bw = x1 - x0 + 1, rt = bw / bh, wide = rt > 1.05;   /* 橫長（四足、飛行）整隻放進來；瘦長的人形裁緊一點 */
    const cx = wide || !xs.length ? (x0 + x1) / 2 : xs[xs.length >> 1], side = Math.max(16, wide ? Math.max(bw, bh) * 1.02 : rt < 0.55 ? bh * 0.56 : bh * 0.72), ox = cx - side / 2, oy = wide ? (y0 + y1) / 2 - side * 0.5 : y0 - side * 0.04;
    const o = document.createElement('canvas'); o.width = o.height = 256; const q = o.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(src, ox, oy, side, side, 0, 0, 256, 256);
    const gr = q.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.76, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); q.globalCompositeOperation = 'destination-in'; q.fillStyle = gr; q.fillRect(0, 0, 256, 256); return o; }   /* 下緣淡出 */
  function crop(src, sw, sh) {   // src：Image 或 canvas；回傳 128×128 頭肩
    const k = Math.min(1, 96 / Math.max(sw, sh)), w = Math.max(1, Math.round(sw * k)), h = Math.max(1, Math.round(sh * k)), t = document.createElement('canvas'); t.width = w; t.height = h;
    const g = t.getContext('2d'); g.drawImage(src, 0, 0, sw, sh, 0, 0, w, h); let d; try { d = g.getImageData(0, 0, w, h).data; } catch (e) { d = null; }
    let x0 = w, y0 = h, x1 = 0, y1 = 0; if (d) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 60) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 <= x0) { x0 = 0; y0 = 0; x1 = w - 1; y1 = h - 1; }
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1, lim = y0 + bh * 0.25; let sx = 0, n = 0;
    if (d) for (let y = y0; y < lim; y++) for (let x = x0; x <= x1; x++) if (d[(y * w + x) * 4 + 3] > 60) { sx += x; n++; }
    const cx = n ? sx / n : x0 + bw / 2, side = Math.max(8, Math.min(bw, bh) * 0.8), ox = Math.max(0, Math.min(w - side, cx - side / 2)), oy = Math.max(0, y0 - side * 0.05);
    const o = document.createElement('canvas'); o.width = o.height = SZ; o.getContext('2d').drawImage(src, ox / k, oy / k, side / k, side / k, 0, 0, SZ, SZ); return o; }
  function pump() { while (busy < 2 && Q.length) { const [n, e] = Q.shift(); busy++; atlas(n, e).finally(() => { busy--; pump(); }); } }
  function atlas(n, e) { const k0 = TK.D.HB[n].at, A = G.ANIM; if (!k0 || !A) { e.bad = 1; return Promise.resolve(); }
    const EI = G.ENEMY_IDX && G.ENEMY_IDX[k0], key = EI ? 'e_' + k0 : k0, had = !!A.get(key);   // 一般妖怪走敵人圖集（e_代號，同 01_assets）
    return A.load(key, EI || undefined).then(u => { const ac = u.act || {}, ak = Object.keys(ac), pick = ac.idle || ac[ak.find(k => /idle/.test(k)) || ak.find(k => /run|walk|stand/.test(k)) || ak[0]], f = pick && pick.f && pick.f[0]; if (!f) throw new Error('no frame');
      const pg = f[7] || 0, go = () => { const im = u.imgs[pg]; if (!im) throw new Error('no page'); const t = document.createElement('canvas'); t.width = f[2]; t.height = f[3]; t.getContext('2d').drawImage(im, f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]); e.c = crop(t, f[2], f[3]); e.h = half(t, f[2], f[3]); if (!had && G.mode === 'tenka') A.free(key); };
      return u.imgs[pg] ? go() : Promise.resolve(u.pg && u.pg(pg)).then(go); }).catch(() => { e.bad = 1; }); }
  P.get = function (n) { let e = C[n]; if (e) return e.c; const h = TK.D && TK.D.HB[n]; e = C[n] = { c: null }; if (!h) return null;
    if (h.bu) { const im = new Image(); im.onload = () => { const W = im.naturalWidth, q = h.hd; if (q) { const o = document.createElement('canvas'); o.width = o.height = SZ; const g = o.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, q[0] * W, q[1] * W, q[2] * W, q[2] * W, 0, 0, SZ, SZ); e.c = o; } else e.c = crop(im, W, im.naturalHeight); }; im.onerror = () => { Q.push([n, e]); pump(); }; im.src = 'a/bust/bust_' + h.bu + '.webp?v=' + G.VER; }
    else { Q.push([n, e]); pump(); }
    return null; };
  P.draw = function (n, x, y, w, h, fit) { if (fit) { const z = Math.min(w, h); x += (w - z) / 2; y += (h - z) / 2; w = h = z; }   /* fit：整張頭像放進框內（不裁切） */
    const c = G.ctx, im = P.get(n);
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = '#d8cbb0'; c.fillRect(x, y, w, h);
    if (im) { const s = Math.max(w, h); c.drawImage(im, x + (w - s) / 2, y, s, s); }
    else G.txt(n[0], x + w / 2, y + h / 2, Math.min(w, h) * 0.45, '#8a7f70', 'center', G.FONT_S, 900);
    c.restore(); };
  P.half = n => { P.get(n); const e = C[n]; return e && e.h || null; };   /* 沒有半身像的武將：從角色圖集裁半身（421 對話用） */
  P.clear = () => { for (const k in C) delete C[k]; };
})();
