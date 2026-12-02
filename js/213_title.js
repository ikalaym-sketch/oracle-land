/* ==========================================================================
 * 檔案    : js/213_title.js
 * 版本    : r3.331.0  (2026-12-01)　首頁接上正式素材：書法標題＋金光、朱印、卷軸／家紋圖示、紅葉與光點、蒼真背影＋同伴 7 組動作（依解鎖隨機、不連續重複）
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
    p00: [1963, 335, 13, 10], p01: [1938, 335, 23, 18], p02: [1785, 335, 37, 33], p03: [799, 335, 63, 57], p10: [1824, 335, 61, 21], p11: [1016, 335, 50, 47], p12: [961, 335, 53, 48], p13: [646, 335, 22, 65] };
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
  const MATEX = { xue_pray: -62, xue_turn: -60, kuzuha_fan: -78, kuzuha_fire: -64, shiro_sit: 66, shiro_rest: 70, shiro_howl: 66 };
  function drawActors() { if (!MATE) pickMate(); const narrow = G.LW < 700, k = narrow ? 0.85 : 1, sc = 0.4 * k, hx = G.LW * (narrow ? 0.34 : 0.4), fy = G.LH * 0.83, t = now() - mateT0;
    /* 腳下一圈淡影 */ ctx.save(); ctx.fillStyle = 'rgba(10,6,4,.35)'; for (const dx of [0, MATEX[MATE] || -60]) { ctx.beginPath(); ctx.ellipse(hx + dx * k, fy + 1, 20 * k, 5 * k, 0, 0, 6.283); ctx.fill(); } ctx.restore();
    const mx = hx + (MATEX[MATE] || -60) * k; actor(MATE, mx, fy - 1, sc, t); actor('soma', hx, fy, sc, now()); }
  /* ---------- 雲霧、光點、紅葉（固定亂數，畫面大小變了也照比例） ---------- */
  const rs = (i, k) => Math.abs(Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1;
  const MIST = [0, 1, 2].map(L => Array.from({ length: L === 2 ? 4 : 5 }, (_, i) => ({ x: rs(i, L + 1), y: L === 0 ? 0.5 + rs(i, 7) * 0.08 : L === 1 ? 0.6 + rs(i, 9) * 0.1 : 0.86 + rs(i, 11) * 0.08, w: (L === 2 ? 1.1 : 0.7) + rs(i, 13) * 0.4, sp: [0.006, 0.012, 0.022][L], a: [0.42, 0.34, 0.3][L], k: rs(i, 5) < 0.5 ? 'smoke_d' : 'smoke_r', fx: rs(i, 17) < 0.5 })));
  const MOTE = Array.from({ length: 26 }, (_, i) => ({ x: rs(i, 21), y: rs(i, 23), s: 1 + rs(i, 25) * 2.2, sp: 0.012 + rs(i, 27) * 0.02, ph: rs(i, 29) * 6.28 }));
  const LEAF = Array.from({ length: 3 }, (_, i) => ({ x: rs(i, 31), y: rs(i, 33), sp: 0.03 + rs(i, 35) * 0.02, ph: rs(i, 37) * 6.28, c: ['#c4472a', '#d9762e', '#a8321f'][i] }));
  let GLOW = null; function glow() { if (GLOW) return GLOW; const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,236,180,1)'); gr.addColorStop(0.35, 'rgba(255,214,140,.55)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return (GLOW = c); }
  function mist(L) { if (!A) return; const W = G.LW, Hh = G.LH, t = now(); for (const m of MIST[L]) { const w = W * m.w, x = ((m.x - t * m.sp) % 1 + 1) % 1 * (W + w) - w / 2, y = Hh * m.y + Math.sin(t * 0.3 + m.x * 9) * 4; spr(m.k, x, y, w, { col: '#f4f1ea', a: m.a, h: w * 0.32, fx: m.fx }); } }
  /* 背景：慢慢放大縮小（8 秒一輪、約 2%），裁切照畫面比例 */
  TT.bg = function () { const im = G.IMG.title_bg || G.IMG.W_R01_04; if (!im) return; const t = now(), z = 1 + 0.012 + Math.sin(t * Math.PI / 4) * 0.012, s = Math.max(G.LW / im.width, G.LH / im.height) * z, w = im.width * s, h = im.height * s;
    ctx.drawImage(im, (G.LW - w) / 2, (G.LH - h) / 2, w, h); G.veil && G.veil(0.3); mist(0); mist(1); };
  TT.fg = function () { const W = G.LW, Hh = G.LH, t = now(); try { drawActors(); } catch (x) {} mist(2); const g = glow(); ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const PT = hload('parts'); let mi = 0;
    for (const p of MOTE) { const y = ((p.y - t * p.sp) % 1 + 1) % 1, x = p.x * W + Math.sin(t * 0.6 + p.ph) * 14, a = sm(Math.sin(y * Math.PI) * (0.6 + 0.4 * Math.sin(t * 2 + p.ph)), 0, 1) * 0.75, s = p.s * 6; ctx.globalAlpha = a;
      if (PT) { const c = (mi++) % 4; ctx.drawImage(PT, c * 128, 128, 128, 128, x - s, (y * 1.1 - 0.05) * Hh - s, s * 2, s * 2); } else ctx.drawImage(g, x - s / 2, (y * 1.1 - 0.05) * Hh - s / 2, s, s); }
    ctx.restore(); ctx.save(); for (const l of LEAF) { const q = ((t * l.sp + l.ph) % 1.6) / 1.6, x = W * (1.05 - q * 1.2) + Math.sin(t * 1.3 + l.ph) * 20, y = Hh * (l.y * 0.4 + q * 0.8); if (q > 0.98) continue;
      ctx.save(); ctx.translate(x, y); ctx.rotate(t * 1.7 + l.ph); ctx.scale(1, 0.55 + 0.45 * Math.sin(t * 3 + l.ph)); ctx.globalAlpha = 0.85 * sm(Math.sin(q * Math.PI) * 2, 0, 1);
      if (PT) { const c = LEAF.indexOf(l) % 4; ctx.drawImage(PT, c * 128, 0, 128, 128, -11, -11, 22, 22); } else { ctx.fillStyle = l.c; ctx.beginPath(); ctx.moveTo(0, -6); ctx.quadraticCurveTo(5, -2, 0, 6); ctx.quadraticCurveTo(-5, -2, 0, -6); ctx.fill(); } ctx.restore(); } ctx.restore();
  };
  TT.over = function () { if (TT.goT) drawGo(); };
  /* ---------- 標題、朱印、副標墨帶 ---------- */
  TT.head = function (lx) { const narrow = G.LW < 700, k = narrow ? 0.8 : 1, ty = G.LH * (narrow ? 0.34 : 0.38), t = now();
    const TI = htint('title', '#f3e9d2'), TK = htint('title', '#0a0706');
    if (TI) { const w = 270 * k, h = w * TI.height / TI.width, x0 = lx - w / 2, y0 = ty - h * 0.55;
      ctx.save(); ctx.globalAlpha = 0.75; ctx.filter = 'blur(3px)'; ctx.drawImage(TK, x0 + 3, y0 + 4, w, h); ctx.filter = 'none'; ctx.globalAlpha = 1; ctx.drawImage(TI, x0, y0, w, h); ctx.restore();
      /* 書法字掠過一道金光（6 秒一次）：只在字上 */ const ph = (t % 6) / 1.1; if (ph < 1) { const GD = htint('title', '#ffd98a'), bx = x0 - 60 + (w + 120) * ph; ctx.save(); ctx.beginPath(); ctx.moveTo(bx - 26, y0 - 10); ctx.lineTo(bx + 10, y0 - 10); ctx.lineTo(bx - 10, y0 + h + 10); ctx.lineTo(bx - 46, y0 + h + 10); ctx.clip(); ctx.globalAlpha = 0.7; ctx.drawImage(GD, x0, y0, w, h); ctx.restore(); }
      const SE = htint('seal', '#b4261c'); if (SE) { const s2 = 36 * k; ctx.save(); ctx.translate(x0 + w + 4 * k, y0 + h * 0.62); ctx.rotate(0.05); ctx.globalAlpha = 0.95; ctx.drawImage(SE, -s2 / 2, -s2 / 2, s2, s2 * SE.height / SE.width); ctx.restore(); } }
    else { ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.65)'; ctx.shadowBlur = 18; G.txt('神諭之地', lx, ty, 56 * k, G.C.ink, 'center', G.FONT_S, 900); ctx.restore(); }
    /* 副標：兩行、墊淡墨帶 */
    const sy0 = ty + 44 * k; for (const [i, s] of [[0, '珠碎裂，封將盡'], [1, '人與妖，果如何']]) { const y = sy0 + i * 24 * k; spr('brush_c', lx + (i ? 10 : -10), y + 2, 230 * k, { col: '#0c0908', a: 0.62, h: 26 * k, fx: !!i }); G.txt(s, lx, y, 15 * k, '#ecd7a0', 'center', G.FONT_S, 700); } };
  /* ---------- 按鈕 ---------- */
  const pressed = b => TT.press && TT.press.n === b.n && now() - TT.press.t < 0.35;
  TT.btn = function (b) { if (!A) return false; const t = now(), pr = pressed(b), q = pr ? (now() - TT.press.t) / 0.35 : 1, cx = b.x + b.w / 2, cy = b.y + b.h / 2, glowA = pr ? 1 - q : 0;
    if (b.main) { spr('brush_a', cx + 4, cy + 2, b.w * 1.18, { col: '#0d0907', a: 0.55, h: b.h * 1.25 }); spr('brush_a', cx, cy, b.w * 1.14, { col: '#7c1d14', a: 0.96, h: b.h * 1.15 }); spr('brush_b', cx + 6, cy - 2, b.w * 0.98, { col: '#d9a441', a: 0.38 + 0.12 * Math.sin(t * 2) + glowA * 0.4, h: b.h * 0.8 });
      ctx.save(); ctx.strokeStyle = 'rgba(232,196,120,.9)'; ctx.lineWidth = 1; for (const [o, a] of [[0, 0.9], [4, 0.45]]) { ctx.globalAlpha = a; ctx.beginPath(); ctx.moveTo(b.x + 6 - o, b.y - 2 - o); ctx.lineTo(b.x + b.w - 6 + o, b.y - 2 - o); ctx.moveTo(b.x + 6 - o, b.y + b.h + 2 + o); ctx.lineTo(b.x + b.w - 6 + o, b.y + b.h + 2 + o); ctx.stroke(); } ctx.restore(); }
    else if (b.dim) spr('brush_c', cx, cy, b.w * 1.1, { col: '#1a1416', a: 0.6, h: b.h * 0.95 });
    else { spr('brush_b', cx, cy, b.w * 1.12, { col: '#100c0d', a: 0.86, h: b.h * 1.1 }); ctx.save(); ctx.globalAlpha = 0.55; ctx.strokeStyle = 'rgba(227,194,122,.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(b.x + b.w * 0.2, b.y + b.h - 3); ctx.lineTo(b.x + b.w * 0.8, b.y + b.h - 3); ctx.stroke(); ctx.restore(); }
    if (glowA > 0) { ctx.save(); ctx.globalAlpha = glowA * 0.55; ctx.fillStyle = '#fff6e4'; G.rr(b.x, b.y, b.w, b.h, b.h / 2); ctx.fill(); ctx.restore(); for (let i = 0; i < 7; i++) { const an = i * 0.9 + 0.3, r = 10 + q * 46; spr('p0' + (i % 4), cx + Math.cos(an) * r * 1.6, cy + Math.sin(an) * r * 0.6, 6 + (i % 3) * 4, { a: (1 - q) * 0.85 }); } }
    const tc = b.dim ? '#9b8e82' : b.main ? '#fff4dc' : G.C.ink, fs = b.main ? 19 : 16; let tx = cx;
    if (b.icon === 'scroll') { tx += 10; const ix = cx - 46, iy = cy, IC = htint('icons', tc); if (IC) { const r = ICO[0], w = 24; ctx.drawImage(IC, r[0], r[1], r[2], r[3], ix - w / 2, iy - w * r[3] / r[2] / 2, w, w * r[3] / r[2]); } else { ctx.save(); ctx.strokeStyle = tc; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.rect(ix - 7, iy - 5, 14, 10); ctx.stroke(); ctx.beginPath(); ctx.arc(ix - 8, iy, 2.6, 0, 6.283); ctx.arc(ix + 8, iy, 2.6, 0, 6.283); ctx.stroke(); ctx.restore(); } }
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.8)'; ctx.shadowBlur = 4; if (b.sub) { G.txt(b.n, tx, b.y + b.h * 0.42, fs, tc, 'center', G.FONT_S, 900); G.txt(b.sub, tx, b.y + b.h * 0.8, 10, G.C.dim, 'center', G.FONT, 600); } else G.txt(b.n, tx, cy + 1, fs, tc, 'center', G.FONT_S, 900); ctx.restore(); return true; };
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
