/* ==========================================================================
 * 檔案    : js/213_title.js
 * 版本    : r3.333.0  (2026-12-01)　首頁照示意圖重排：書法標題放大置中、朱印貼字旁、副標整條墨帶（右端飛白淡出）、按鈕改金框長方、角色依背景座標站位（同伴依關係與動作分站）、水墨暗角、拿掉全螢幕鈕
 * 舊版    : r3.331.0  (2026-12-01)　首頁接上正式素材：書法標題＋金光、朱印、卷軸／家紋圖示、紅葉與光點、蒼真背影＋同伴 7 組動作（依解鎖隨機、不連續重複）
 * 舊版    : r3.330.0  (2026-12-01)　天候粒子第二版（每種多造型與動態、陣風、三層景深、雨水花、浪沫噴起）；設定頁畫面新增「天候效果」「打擊演出」；修正首頁模組佔用 G.TITLE 害稱號壞掉（改名 G.HOME）
 * 舊版    : r3.327.0  (2026-12-01)　首頁進遊戲轉場：刀光掃過後畫面沿刀路裂成兩半滑開
 * 舊版    : r3.326.0  (2026-12-02)　首頁改版第一步：墨刷按鈕、雲霧、光點與紅葉、副標墨帶、朱印、斬切轉場
 * 說明    : 1. 畫面由後往前：背景（8 秒一輪輕微放大縮小）→ 遠雲霧 2 層 → 角色（之後接）→ 近雲霧 → 光點、紅葉 → 標題、副標 → 按鈕。
 *           2. 素材：水墨包 a/ui/ink_fx.webp（橫刷、淡墨煙、墨點、刀光），程式染色；沒載好就退回原本的膠囊按鈕。
 *           3. 按鈕：主要（繼續旅程／開始旅程）大一號、紅金墨刷＋金色雙線；一般用黑墨刷；從頭開始用淡墨、字調暗。
 *              點下去閃白一下、濺墨點；進遊戲的按鈕先播刀光斜斬（0.4 秒）再進場。
 *           4. 手機、平板都照畫面寬高擺：畫面高固定 390，寬度 520（平板 4:3）～900 以上（手機），窄畫面標題縮小。
 *           5. 給 09_main 呼叫：G.HOME.bg()、G.HOME.head(lx)、G.HOME.btn(b)、G.HOME.press(b)、G.HOME.go(fn)、G.HOME.fg()、G.HOME.icon(b)。
 * 依賴    : 00_core（G.ctx、G.txt、G.LW／LH、G.IMG）、01_assets（G.ASSET.img）、09_main（首頁按鈕）
 * ========================================================================== */
(function () {
  'use strict';
  const ctx = G.ctx, R = { brush_a: [310, 335, 334, 66], brush_b: [1664, 211, 297, 84], brush_c: [1343, 335, 334, 39], smoke_d: [129, 335, 179, 69], smoke_r: [568, 0, 104, 179], slash: [1180, 211, 353, 90],
    p00: [1963, 335, 13, 10], p01: [1938, 335, 23, 18], p02: [1785, 335, 37, 33], p03: [799, 335, 63, 57], p10: [1824, 335, 61, 21], p11: [1016, 335, 50, 47], p12: [961, 335, 53, 48], p13: [646, 335, 22, 65], burst_a: [0, 0, 230, 209], burst_c: [232, 0, 334, 195] };
  let A = null; (function ld() { if (!G.ASSET || !G.ASSET.img) return setTimeout(ld, 100); G.ASSET.img('ink_fx', 'a/ui/ink_fx.webp').then(im => { A = im; }).catch(() => {}); })();
  const TC = {}; const tint = col => { if (!A) return null; if (!col) return A; if (TC[col]) return TC[col]; const c = document.createElement('canvas'); c.width = A.width; c.height = A.height; const g = c.getContext('2d'); g.drawImage(A, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return (TC[col] = c); };
  function spr(k, x, y, w, o) { const r = R[k], T = tint(o && o.col); if (!r || !T) return false; o = o || {}; const h = o.h || w * r[3] / r[2]; ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); if (o.fx) ctx.scale(-1, 1); ctx.globalAlpha *= o.a === undefined ? 1 : Math.max(0, Math.min(1, o.a)); ctx.drawImage(T, r[0], r[1], r[2], r[3], -w / 2, -h / 2, w, h); ctx.restore(); return true; }
  const now = () => performance.now() / 1000, sm = (v, a, b) => v < a ? a : v > b ? b : v;
  const TT = G.HOME = { press: null, goT: 0, goFn: null, ok: () => !!A };
  /* r3.331.0：首頁素材（書法標題、朱印、圖示、紅葉光點、角色動作）——a/home/*.webp */
  const HM = {}, AM = { kuzuha_fan: { w: 158, h: 201, n: 8, ax: 58.5, ay: 197 }, kuzuha_fire: { w: 170, h: 256, n: 8, ax: 90, ay: 252 }, shiro_howl: { w: 166, h: 191, n: 8, ax: 64, ay: 188, once: 1 }, shiro_rest: { w: 160, h: 129, n: 8, ax: 71, ay: 126 },
    shiro_sit: { w: 180, h: 184, n: 8, ax: 81, ay: 182 }, soma: { w: 162, h: 266, n: 8, ax: 105.5, ay: 262.5 }, xue_pray: { w: 160, h: 252, n: 8, ax: 101, ay: 248 }, xue_turn: { w: 142, h: 252, n: 8, ax: 95.5, ay: 248 } };
  const ICO = [[0, 0, 100, 84], [104, 0, 100, 98]];
  function hload(k) { if (HM[k] !== undefined) return HM[k]; HM[k] = null; if (G.ASSET && G.ASSET.img) G.ASSET.img('home_' + k, 'a/home/' + k + '.webp').then(im => { HM[k] = im; }).catch(() => {}); return null; }
  const HT = {}; const htint = (k, col) => { const im = hload(k); if (!im) return null; const key = k + col; if (HT[key]) return HT[key]; const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return (HT[key] = c); };
  ['title', 'seal', 'icons', 'parts', 'soma'].forEach(k => setTimeout(() => hload(k), 0));
  /* 同伴：小雪一開始就有；遇過白丸、葛葉才會輪到；不連續兩次同一組 */
  let MATE = null, mateT0 = 0;
  function pickMate() { const PY = G.PARTY, j = id => !!(PY && PY.joined && (() => { try { return PY.joined(id); } catch (x) { return false; } })());
    const L = ['xue_pray', 'xue_turn']; if (j('shiro')) L.push('shiro_sit', 'shiro_rest', 'shiro_howl'); if (j('kuzuha')) L.push('kuzuha_fan', 'kuzuha_fire');
    let last = null; try { last = localStorage.getItem('home_mate'); } catch (x) {} const C = L.filter(k => k !== last); MATE = C[(Math.random() * C.length) | 0] || L[0]; try { localStorage.setItem('home_mate', MATE); } catch (x) {} mateT0 = now(); hload(MATE); if (MATE === 'shiro_howl') hload('shiro_sit'); }
  TT.pickMate = pickMate;
  function actor(k, x, y, sc, t) { const im = hload(k), m = AM[k]; if (!im || !m) return false; let f = Math.floor(t * 8);
    if (m.once) { if (f >= m.n) { const c = (f - m.n) % 80; if (c < 72) { return actor('shiro_sit', x, y, sc, (c) / 8); } f = c - 72; } }   /* 長嚎播完切回坐姿，約 10 秒再嚎一次 */
    f %= m.n; ctx.drawImage(im, f * m.w, 0, m.w, m.h, x - m.ax * sc, y - m.ay * sc, m.w * sc, m.h * sc); return true; }
  /* r3.333.0 角色站位：依背景圖座標（u＝圖寬比例、v＝腳底在圖高比例），跟著背景一起縮放、呼吸；d＝遠近縮放；fx＝鏡射成面向富士山
     蒼真站在鳥居兩柱之間的石台上望山；同伴依關係和動作分站：
       小雪祈禱──左柱下、退半步在後；小雪回望──台前右側，回頭看鏡頭；葛葉搧扇──鳥居右邊的岩塊上側坐；葛葉狐火──台階往右的岩緣，托火望山；
       白丸坐──右柱下，像守門的狛犬；白丸趴──蒼真腳邊；白丸長嚎──右邊高一點的岩頭，對天長嚎 */
  const POS = { soma: [0.252, 0.655, 1, 1], xue_pray: [0.222, 0.622, 0.9, 1], xue_turn: [0.29, 0.69, 1.03, 0], kuzuha_fan: [0.335, 0.632, 0.94, 1], kuzuha_fire: [0.318, 0.69, 1.0, 1],
    shiro_sit: [0.282, 0.606, 0.86, 0], shiro_rest: [0.276, 0.676, 0.96, 0], shiro_howl: [0.338, 0.603, 0.9, 1] };
  function drawActors() { const B = TT._bg; if (!B) return; if (TT._force && TT._force !== MATE) { MATE = TT._force; mateT0 = now(); hload(MATE); hload('shiro_sit'); } if (!MATE) pickMate();   /* _force：測試用指定 */ const t = now() - mateT0, base = B.s * 0.265;
    /* 平板背景左右被裁：鳥居跑出畫面時整組往內收（只動水平） */ let shift = 0; const hx = B.ox + POS.soma[0] * B.w; if (hx < G.LW * 0.1) shift = G.LW * 0.1 - hx;
    const L2 = [[MATE, POS[MATE]], ['soma', POS.soma]].filter(a => a[1]).sort((a, b) => a[1][1] - b[1][1]);
    for (const [k, P] of L2) { const x = B.ox + P[0] * B.w + shift, y = B.oy + P[1] * B.h, sc = base * P[2];
      ctx.save(); ctx.fillStyle = 'rgba(10,6,4,.32)'; ctx.beginPath(); ctx.ellipse(x, y + 1, 15 * sc / 0.22, 3.5 * sc / 0.22, 0, 0, 6.283); ctx.fill(); ctx.restore();
      ctx.save(); if (P[3]) { ctx.translate(x, 0); ctx.scale(-1, 1); ctx.translate(-x, 0); } actor(k, x, y, sc, k === 'soma' ? now() : t); ctx.restore(); } }
  /* ---------- 雲霧、光點、紅葉（固定亂數，畫面大小變了也照比例） ---------- */
  const rs = (i, k) => Math.abs(Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1;
  const MIST = [0, 1, 2].map(L => Array.from({ length: L === 2 ? 4 : 5 }, (_, i) => ({ x: rs(i, L + 1), y: L === 0 ? 0.5 + rs(i, 7) * 0.08 : L === 1 ? 0.6 + rs(i, 9) * 0.1 : 0.86 + rs(i, 11) * 0.08, w: (L === 2 ? 1.1 : 0.7) + rs(i, 13) * 0.4, sp: [0.006, 0.012, 0.022][L], a: [0.42, 0.34, 0.3][L], k: rs(i, 5) < 0.5 ? 'smoke_d' : 'smoke_r', fx: rs(i, 17) < 0.5 })));
  const MOTE = Array.from({ length: 26 }, (_, i) => ({ x: rs(i, 21), y: rs(i, 23), s: 1 + rs(i, 25) * 2.2, sp: 0.012 + rs(i, 27) * 0.02, ph: rs(i, 29) * 6.28 }));
  const LEAF = Array.from({ length: 3 }, (_, i) => ({ x: rs(i, 31), y: rs(i, 33), sp: 0.03 + rs(i, 35) * 0.02, ph: rs(i, 37) * 6.28, c: ['#c4472a', '#d9762e', '#a8321f'][i] }));
  let GLOW = null; function glow() { if (GLOW) return GLOW; const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,236,180,1)'); gr.addColorStop(0.35, 'rgba(255,214,140,.55)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return (GLOW = c); }
  function mist(L) { if (!A) return; const W = G.LW, Hh = G.LH, t = now(); for (const m of MIST[L]) { const w = W * m.w, x = ((m.x - t * m.sp) % 1 + 1) % 1 * (W + w) - w / 2, y = Hh * m.y + Math.sin(t * 0.3 + m.x * 9) * 4; spr(m.k, x, y, w, { col: '#f4f1ea', a: m.a, h: w * 0.32, fx: m.fx }); } }
  /* 背景：慢慢放大縮小（8 秒一輪、約 2%），裁切照畫面比例 */
  TT.bg = function () { const im = G.IMG.title_bg || G.IMG.W_R01_04; if (!im) return; const t = now(), z = 1 + 0.012 + Math.sin(t * Math.PI / 4) * 0.012, s = Math.max(G.LW / im.width, G.LH / im.height) * z, w = im.width * s, h = im.height * s;
    TT._bg = { s, w, h, ox: (G.LW - w) / 2, oy: (G.LH - h) / 2 }; ctx.drawImage(im, TT._bg.ox, TT._bg.oy, w, h); G.veil && G.veil(0.24); mist(0); mist(1); };
  TT.fg = function () { const W = G.LW, Hh = G.LH, t = now(); try { drawActors(); } catch (x) {} mist(2); const g = glow(); ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const PT = hload('parts'); let mi = 0;
    for (const p of MOTE) { const y = ((p.y - t * p.sp) % 1 + 1) % 1, x = p.x * W + Math.sin(t * 0.6 + p.ph) * 14, a = sm(Math.sin(y * Math.PI) * (0.6 + 0.4 * Math.sin(t * 2 + p.ph)), 0, 1) * 0.75, s = p.s * 6; ctx.globalAlpha = a;
      if (PT) { const c = (mi++) % 4; ctx.drawImage(PT, c * 128, 128, 128, 128, x - s, (y * 1.1 - 0.05) * Hh - s, s * 2, s * 2); } else ctx.drawImage(g, x - s / 2, (y * 1.1 - 0.05) * Hh - s / 2, s, s); }
    ctx.restore(); ctx.save(); for (const l of LEAF) { const q = ((t * l.sp + l.ph) % 1.6) / 1.6, x = W * (1.05 - q * 1.2) + Math.sin(t * 1.3 + l.ph) * 20, y = Hh * (l.y * 0.4 + q * 0.8); if (q > 0.98) continue;
      ctx.save(); ctx.translate(x, y); ctx.rotate(t * 1.7 + l.ph); ctx.scale(1, 0.55 + 0.45 * Math.sin(t * 3 + l.ph)); ctx.globalAlpha = 0.85 * sm(Math.sin(q * Math.PI) * 2, 0, 1);
      if (PT) { const c = LEAF.indexOf(l) % 4; ctx.drawImage(PT, c * 128, 0, 128, 128, -11, -11, 22, 22); } else { ctx.fillStyle = l.c; ctx.beginPath(); ctx.moveTo(0, -6); ctx.quadraticCurveTo(5, -2, 0, 6); ctx.quadraticCurveTo(-5, -2, 0, -6); ctx.fill(); } ctx.restore(); } ctx.restore();
    try { vignette(); } catch (x) {}
  };
  TT.over = function () { if (TT.goT) drawGo(); };
  TT.vig = vignette;
  /* ---------- 標題、朱印、副標墨帶 ---------- */
  /* r3.333.0 標題區（照示意圖比例）：書法標題在畫面寬 46%、高 31%，高度約畫面 24%；朱印貼在「地」右側；副標一整條墨帶（右端飛白淡出，不是整塊黑） */
  let BAND = null;
  function band(w, h) { if (BAND && BAND.w === w && BAND.h === h) return BAND.c; const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); const g = c.getContext('2d'), r1 = R.brush_a, r2 = R.brush_b, r3 = R.brush_c;
    g.globalAlpha = 1; g.drawImage(A, r1[0], r1[1], r1[2], r1[3], 0, h * 0.02, w, h * 0.96); g.globalAlpha = 0.8; g.drawImage(A, r1[0], r1[1], r1[2], r1[3], w * 0.02, h * 0.12, w * 0.96, h * 0.8); g.globalAlpha = 0.45; g.drawImage(A, r2[0], r2[1], r2[2], r2[3], w * 0.04, h * 0.02, w * 0.9, h * 0.6); g.globalAlpha = 0.35; g.drawImage(A, r3[0], r3[1], r3[2], r3[3], w * 0.1, h * 0.62, w * 0.85, h * 0.32);
    /* 左端收筆、右端飛白淡出；上下邊也柔一點 */ g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; const gx = g.createLinearGradient(0, 0, w, 0); gx.addColorStop(0, 'rgba(0,0,0,0)'); gx.addColorStop(0.07, 'rgba(0,0,0,.9)'); gx.addColorStop(0.55, 'rgba(0,0,0,.85)'); gx.addColorStop(0.85, 'rgba(0,0,0,.45)'); gx.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gx; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-in'; g.fillStyle = '#0c0908'; g.fillRect(0, 0, w, h); BAND = { w, h, c }; return c; }
  TT.head = function () { const W = G.LW, Hh = G.LH, t = now(), TI = htint('title', '#f3e9d2'), TK = htint('title', '#0a0706');
    const tw = Math.min(Hh * 0.24 * 3.14, W * 0.5), th = tw * 0.318, bx = TT.btnX || W * 0.74, cx = Math.max(tw / 2 + W * 0.06, Math.min(W * 0.46, bx - 30 - tw / 2)), ty = Hh * 0.31, x0 = cx - tw / 2, y0 = ty - th / 2;
    if (TI) { ctx.save(); ctx.globalAlpha = 0.8; ctx.filter = 'blur(4px)'; ctx.drawImage(TK, x0 + 3, y0 + 5, tw, th); ctx.filter = 'none'; ctx.globalAlpha = 1; ctx.drawImage(TI, x0, y0, tw, th); ctx.restore();
      const ph = (t % 6) / 1.1; if (ph < 1) { const GD = htint('title', '#ffd98a'), gx = x0 - 60 + (tw + 120) * ph; ctx.save(); ctx.beginPath(); ctx.moveTo(gx - 26, y0 - 10); ctx.lineTo(gx + 10, y0 - 10); ctx.lineTo(gx - 10, y0 + th + 10); ctx.lineTo(gx - 46, y0 + th + 10); ctx.clip(); ctx.globalAlpha = 0.7; ctx.drawImage(GD, x0, y0, tw, th); ctx.restore(); }
      const SE = htint('seal', '#b4261c'); if (SE) { const s2 = Hh * 0.105; ctx.save(); ctx.translate(x0 + tw * 0.99 + s2 * 0.42, y0 + th * 0.58); ctx.rotate(0.03); ctx.globalAlpha = 0.95; ctx.drawImage(SE, -s2 / 2, -s2 / 2, s2, s2 * SE.height / SE.width); ctx.restore(); } }
    else { ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.65)'; ctx.shadowBlur = 18; G.txt('神諭之地', cx, ty, 56, G.C.ink, 'center', G.FONT_S, 900); ctx.restore(); }
    /* 副標墨帶：寬約標題 1.25 倍，兩行字靠左，第二行縮排 */
    const bw = tw * 1.28, bh = Hh * 0.16, bxl = cx - bw * 0.46, by = ty + th * 0.5 + Hh * 0.025; if (A) { ctx.save(); ctx.globalAlpha = 0.82; ctx.drawImage(band(bw, bh), bxl, by, bw, bh); ctx.restore(); }
    const fs = Math.max(13, Hh * 0.042); ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.85)'; ctx.shadowBlur = 5; G.txt('珠碎裂，封將盡', bxl + bw * 0.16, by + bh * 0.33, fs, '#f1e4c8', 'left', G.FONT_S, 700); G.txt('人與妖，果如何', bxl + bw * 0.28, by + bh * 0.7, fs, '#f1e4c8', 'left', G.FONT_S, 700); ctx.restore(); };
  /* 四周水墨暗角：左側、下緣用墨團和刷痕收邊 */
  function vignette() { const W = G.LW, Hh = G.LH, g = ctx.createRadialGradient(W * 0.55, Hh * 0.45, Hh * 0.35, W * 0.55, Hh * 0.45, Math.max(W, Hh) * 0.72); g.addColorStop(0, 'rgba(8,6,6,0)'); g.addColorStop(1, 'rgba(8,6,6,.55)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, Hh);
    if (!A) return; spr('burst_a', -Hh * 0.05, Hh * 1.02, Hh * 0.75, { col: '#0a0706', a: 0.55 }); spr('burst_c', -Hh * 0.12, Hh * 0.08, Hh * 0.55, { col: '#0a0706', a: 0.3, rot: 0.6 }); spr('brush_a', W * 0.32, Hh * 1.0, W * 0.75, { col: '#0a0706', a: 0.4, h: Hh * 0.12 }); spr('brush_b', W * 0.02, Hh * 0.55, Hh * 0.9, { col: '#0a0706', a: 0.35, rot: 1.45, h: Hh * 0.1 }); }
  /* ---------- 按鈕 ---------- */
  const pressed = b => TT.press && TT.press.n === b.n && now() - TT.press.t < 0.35;
  /* r3.333.0 按鈕（照示意圖）：深色半透明長方框＋金色雙線（四角微切角）；主按鈕金框最亮、右上飛出紅金筆刷；冒險模式框內帶墨點紋；從頭開始只留暗字＋淡底線 */
  const chamfer = (x, y, w, h, c) => { ctx.beginPath(); ctx.moveTo(x + c, y); ctx.lineTo(x + w - c, y); ctx.lineTo(x + w, y + c); ctx.lineTo(x + w, y + h - c); ctx.lineTo(x + w - c, y + h); ctx.lineTo(x + c, y + h); ctx.lineTo(x, y + h - c); ctx.lineTo(x, y + c); ctx.closePath(); };
  TT.btn = function (b) { if (!A) return false; const t = now(), pr = pressed(b), q = pr ? (now() - TT.press.t) / 0.35 : 1, x = b.x, y = b.y, w = b.w, h = b.h, cx = x + w / 2, cy = y + h / 2, glowA = pr ? 1 - q : 0;
    if (b.dim) { spr('brush_c', cx, y + h - 3, w * 0.9, { col: '#e3c27a', a: 0.18, h: 6 }); ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.8)'; ctx.shadowBlur = 4; G.txt(b.n, cx, cy, 16, glowA ? '#e8dcc6' : '#8f8478', 'center', G.FONT_S, 900); ctx.restore(); return true; }
    if (b.main) { spr('brush_b', x + w * 0.66, y + 2, w * 0.82, { col: '#a8261a', a: 0.9, rot: -0.14, h: h * 0.8 }); spr('brush_c', x + w * 0.74, y - 3, w * 0.62, { col: '#e8b64a', a: 0.7 + 0.15 * Math.sin(t * 2), rot: -0.2, h: h * 0.42 }); }
    ctx.save(); chamfer(x, y, w, h, 5); const gf = ctx.createLinearGradient(0, y, 0, y + h); gf.addColorStop(0, b.main ? 'rgba(40,28,32,.92)' : 'rgba(30,24,26,.86)'); gf.addColorStop(1, b.main ? 'rgba(20,14,16,.92)' : 'rgba(16,12,14,.86)'); ctx.fillStyle = gf; ctx.fill(); ctx.clip();
    if (!b.main) for (let i = 0; i < 6; i++) spr('p0' + (i % 4), x + 10 + i * 9 + (i % 2) * 4, y + h * (0.25 + (i % 3) * 0.25), 4 + (i % 3) * 3, { col: '#000', a: 0.55 });
    if (glowA > 0) { ctx.globalAlpha = glowA * 0.45; ctx.fillStyle = '#fff6e4'; ctx.fillRect(x, y, w, h); } ctx.restore();
    ctx.save(); ctx.strokeStyle = '#e3c27a'; ctx.globalAlpha = b.main ? 0.95 : 0.62; ctx.lineWidth = b.main ? 1.4 : 1; chamfer(x + 0.5, y + 0.5, w - 1, h - 1, 5); ctx.stroke(); ctx.globalAlpha = b.main ? 0.45 : 0.28; ctx.lineWidth = 1; chamfer(x + 3.5, y + 3.5, w - 7, h - 7, 3.5); ctx.stroke(); ctx.restore();
    if (glowA > 0) for (let i = 0; i < 7; i++) { const an = i * 0.9 + 0.3, r = 10 + q * 46; spr('p0' + (i % 4), cx + Math.cos(an) * r * 1.6, cy + Math.sin(an) * r * 0.6, 6 + (i % 3) * 4, { a: (1 - q) * 0.85 }); }
    const tc = b.main ? '#fff3d8' : '#ecdcbe', fs = b.main ? 19 : 17;
    if (b.icon === 'scroll') { const IC = htint('icons', '#e3c27a'); if (IC) { const r = ICO[0], iw = 22; ctx.drawImage(IC, r[0], r[1], r[2], r[3], x + w - iw - 10, cy - iw * r[3] / r[2] / 2, iw, iw * r[3] / r[2]); } }
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.85)'; ctx.shadowBlur = 4; if (b.sub) { G.txt(b.n, cx, y + h * 0.42, fs, tc, 'center', G.FONT_S, 900); G.txt(b.sub, cx, y + h * 0.8, 9, G.C.dim, 'center', G.FONT, 600); } else G.txt(b.n, cx, cy + 1, fs, tc, 'center', G.FONT_S, 900); ctx.restore(); return true; };
  /* 全螢幕：家紋圖示（四角往外的括號＋細圓） */
  TT.icon = function (b) { const cx = b.x + b.w / 2, cy = b.y + b.h / 2, r = Math.min(b.w, b.h) / 2 - 1, IC = htint('icons', '#e3c27a'); if (IC) { const q = ICO[1], w = r * 2.1; ctx.save(); ctx.fillStyle = 'rgba(14,10,12,.5)'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); ctx.fill(); ctx.drawImage(IC, q[0], q[1], q[2], q[3], cx - w / 2, cy - w * q[3] / q[2] / 2, w, w * q[3] / q[2]); ctx.restore(); return; } ctx.save(); ctx.fillStyle = 'rgba(14,10,12,.55)'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); ctx.fill(); ctx.strokeStyle = 'rgba(227,194,122,.85)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(cx, cy, r - 1, 0, 6.283); ctx.stroke();
    const s = r * 0.42, c = r * 0.22; ctx.lineWidth = 1.8; ctx.beginPath(); for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { ctx.moveTo(cx + dx * s, cy + dy * (s - c)); ctx.lineTo(cx + dx * s, cy + dy * s); ctx.lineTo(cx + dx * (s - c), cy + dy * s); } ctx.stroke(); ctx.restore(); };
  TT.hit = (b) => { TT.press = { n: b.n, t: now() }; };
  /* ---------- 進遊戲：刀光斜斬，0.4 秒後進場 ---------- */
  TT.go = function (fn) { if (TT.goT) return; TT.goT = now(); TT.goFn = fn; if (!A) { TT.goT = 0; fn(); return; } try { const c = TT.snap || (TT.snap = document.createElement('canvas')); c.width = G.cv.width; c.height = G.cv.height; c.getContext('2d').drawImage(G.cv, 0, 0); } catch (x) { TT.snap = null; } };
  /* r3.327.0：刀光掃過後，整個畫面沿刀路裂成兩半往兩邊滑開，切口亮白金光，後面是墨色，最後淡出進場 */
  function drawGo() { const q = (now() - TT.goT) / 0.6, W = G.LW, Hh = G.LH; if (q >= 1) { const f = TT.goFn; TT.goT = 0; TT.goFn = null; if (f) f(); return; }
    const e = sm(q / 0.25, 0, 1), L = Math.hypot(W, Hh) * 1.15, ang = 0.42, sp = sm((q - 0.25) / 0.75, 0, 1), d = (1 - Math.pow(1 - sp, 3)) * Hh * 0.22, slide = sp * sp * W * 0.12;
    if (sp > 0 && TT.snap) { ctx.save(); ctx.fillStyle = '#0b0807'; ctx.fillRect(0, 0, W, Hh);
      for (const sg of [-1, 1]) { ctx.save(); ctx.translate(W / 2, Hh / 2); ctx.rotate(ang); ctx.beginPath(); ctx.rect(-L, sg < 0 ? -L : 0, 2 * L, L); ctx.clip(); ctx.translate(sg * slide, sg * d); ctx.rotate(sg * 0.02 * sp); ctx.rotate(-ang); ctx.translate(-W / 2, -Hh / 2); ctx.drawImage(TT.snap, 0, 0, W, Hh);
        ctx.restore(); }
      ctx.translate(W / 2, Hh / 2); ctx.rotate(ang); ctx.globalAlpha = 1 - sp; ctx.shadowColor = '#ffd98a'; ctx.shadowBlur = 14; ctx.fillStyle = '#fffaf0'; ctx.fillRect(-L, -2, 2 * L, 4); ctx.restore(); }
    ctx.save(); ctx.translate(W / 2, Hh / 2); ctx.rotate(ang); ctx.globalAlpha = 1 - sp; spr('slash', -L / 2 + (L * e) / 2, 0, L * e, { col: '#fffaf0', h: 60, rot: -0.25 }); spr('slash', -L / 2 + (L * e) / 2, 2, L * e, { col: '#d9a441', h: 30, a: 0.6, rot: -0.25 }); ctx.restore();
    if (q > 0.75) { ctx.save(); ctx.globalAlpha = (q - 0.75) / 0.25; ctx.fillStyle = '#0b0807'; ctx.fillRect(0, 0, W, Hh); ctx.restore(); } }
})();
