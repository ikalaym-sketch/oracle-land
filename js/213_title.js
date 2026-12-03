/* ==========================================================================
 * 檔案    : js/213_title.js
 * 版本    : r3.337.0  (2026-12-01)　首頁粒子第二版（光點三層景深＋十字閃、失焦光斑、楓葉翻面螺旋、左上光束、陣風、按鈕迸光）；拿掉首頁斬切轉場（改 0.3 秒淡出）與頭目擊破劈開畫面
 * 舊版    : r3.333.0  (2026-12-01)　首頁照示意圖重排：書法標題放大置中、朱印貼字旁、副標整條墨帶（右端飛白淡出）、按鈕改金框長方、角色依背景座標站位（同伴依關係與動作分站）、水墨暗角、拿掉全螢幕鈕
 * 舊版    : r3.331.0  (2026-12-01)　首頁接上正式素材：書法標題＋金光、朱印、卷軸／家紋圖示、紅葉與光點、蒼真背影＋同伴 7 組動作（依解鎖隨機、不連續重複）
 * 舊版    : r3.330.0  (2026-12-01)　天候粒子第二版（每種多造型與動態、陣風、三層景深、雨水花、浪沫噴起）；設定頁畫面新增「天候效果」「打擊演出」；修正首頁模組佔用 G.TITLE 害稱號壞掉（改名 G.HOME）
 * 舊版    : r3.327.0  (2026-12-01)　首頁進遊戲轉場：刀光掃過後畫面沿刀路裂成兩半滑開
 * 舊版    : r3.326.0  (2026-12-02)　首頁改版第一步：墨刷按鈕、雲霧、光點與紅葉、副標墨帶、朱印、斬切轉場
 * 說明    : 1. 畫面由後往前：背景（8 秒一輪輕微放大縮小）→ 遠雲霧 2 層 → 角色（之後接）→ 近雲霧 → 光點、紅葉 → 標題、副標 → 按鈕。
 *           2. 素材：水墨包 a/ui/ink_fx.webp（橫刷、淡墨煙、墨點、刀光），程式染色；沒載好就退回原本的膠囊按鈕。
 *           3. 按鈕：主要（繼續旅程／開始旅程）大一號、紅金墨刷＋金色雙線；一般用黑墨刷；從頭開始用淡墨、字調暗。
 *              點下去閃一下並迸出金色光點；進遊戲淡出 0.3 秒（r3.337.0 拿掉斬切轉場）。
 *           6. 粒子（r3.337.0）：光點遠中近三層＋亂流＋偶爾十字閃、失焦光斑 5 顆、葉片 8 片（借 215 天候的葉形，翻面／螺旋／鐘擺）、
 *              左上光束 3 道呼吸、每 8～13 秒一陣風；數量跟設定「天候效果」與畫質走（關＝不畫）。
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
  /* r3.337.0 首頁粒子第二版：光點三層景深＋亂流＋十字閃、失焦光斑、葉片（借天候造型）翻面螺旋、左上光束呼吸、陣風、按鈕迸光 */
  const amb = () => { const D = G.SAVE && G.SAVE.data, v = D && D.amb !== undefined ? D.amb : 2; return ([0, 0.5, 1, 1.5][v] || 0) * (G.FXK || 1); };
  const rr = (a, b) => a + Math.random() * (b - a);
  const HP = { mote: [], leaf: [], bokeh: [], burst: [], wind: 0, gust: null, gT: rr(5, 9), lt: 0, k: -1, lastPress: 0 };
  function hpInit() { const k = amb(); HP.k = k; HP.mote.length = HP.leaf.length = HP.bokeh.length = 0;
    for (let i = 0; i < Math.round(46 * k); i++) HP.mote.push(newMote(true));
    for (let i = 0; i < Math.round(8 * k); i++) HP.leaf.push(newLeaf(true));
    for (let i = 0; i < Math.round(5 * Math.min(1, k)); i++) HP.bokeh.push({ x: Math.random(), y: rr(0.15, 0.95), r: rr(16, 38), a: rr(0.06, 0.14), vx: rr(-0.004, 0.004), vy: rr(-0.006, -0.002), ph: rr(0, 6.28), col: Math.random() < 0.7 ? '255,214,150' : '255,170,110' }); }
  function newMote(init) { const z = [0.45, 0.7, 1][Math.floor(Math.random() * 3)]; return { x: Math.random(), y: init ? Math.random() : rr(1.02, 1.12), z, s: rr(1.2, 2.6) * z, vy: rr(0.018, 0.04) * z, ph: rr(0, 6.28), f: rr(0.6, 1.6), tw: rr(1.5, 4), fl: 0, c: Math.random() < 0.8 ? 0 : 1 }; }
  function newLeaf(init) { const z = [0.55, 0.8, 1.1][Math.floor(Math.random() * 3)]; return { x: init ? Math.random() : rr(0.95, 1.15), y: init ? rr(-0.1, 0.9) : rr(-0.2, 0.3), z, vx: -rr(0.03, 0.06) * z, vy: rr(0.035, 0.07) * z, rot: rr(0, 6.28), ph: rr(0, 6.28), fs: rr(1.2, 2.4), mode: ['flutter', 'spiral', 'glide', 'flutter'][Math.floor(Math.random() * 4)], im: Math.floor(Math.random() * 100) }; }
  function hpStep(dt) { if (HP.k !== amb()) hpInit();
    HP.gT -= dt; if (!HP.gust && HP.gT <= 0) { HP.gust = { t: 0, p: -rr(0.6, 1.1) }; }
    if (HP.gust) { const g = HP.gust; g.t += dt; const q = g.t < 1.2 ? g.t / 1.2 : g.t < 2.6 ? 1 : Math.max(0, 1 - (g.t - 2.6) / 2); HP.wind = g.p * q; if (g.t > 4.6) { HP.gust = null; HP.gT = rr(8, 13); } } else HP.wind *= 0.98;
    for (const m of HP.mote) { m.y -= m.vy * dt; m.x += (Math.sin(m.ph + now() * m.f) * 0.004 + HP.wind * 0.02) * m.z * dt * 6; if (m.fl > 0) m.fl -= dt; else if (Math.random() < dt * 0.06 * m.z) m.fl = 0.35; if (m.y < -0.08 || m.x < -0.1 || m.x > 1.1) Object.assign(m, newMote(false), { x: Math.random() }); }
    for (const l of HP.leaf) { l.ph += dt * l.fs; let dx = l.vx + HP.wind * 0.09 * l.z, dy = l.vy;
      if (l.mode === 'flutter') dx += Math.sin(l.ph * 2) * 0.03; else if (l.mode === 'spiral') { dx += Math.cos(l.ph * 3) * 0.05; dy += Math.sin(l.ph * 3) * 0.015; } else { const sw = Math.sin(l.ph); dx += sw * 0.05; dy *= 0.55 + Math.abs(sw) * 0.5; }
      l.x += dx * dt; l.y += dy * dt; l.rot += dt * (l.mode === 'spiral' ? 2.6 : 1.2) * (1 + Math.abs(HP.wind)); if (l.y > 1.1 || l.x < -0.12) Object.assign(l, newLeaf(false)); }
    for (const b of HP.bokeh) { b.x += (b.vx + HP.wind * 0.004) * dt; b.y += b.vy * dt; if (b.y < -0.1) b.y = 1.1; if (b.x < -0.1) b.x = 1.1; if (b.x > 1.1) b.x = -0.1; }
    for (let i = HP.burst.length - 1; i >= 0; i--) { const p = HP.burst[i]; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 120 * dt; p.vx *= 0.96; if (p.t > p.life) HP.burst.splice(i, 1); }
    if (TT.press && TT.press.t !== HP.lastPress) { HP.lastPress = TT.press.t; const b = TT.press.b; if (b) for (let i = 0; i < 16; i++) { const a = rr(-Math.PI, 0), v = rr(60, 170); HP.burst.push({ x: b.x + b.w / 2 + rr(-b.w * 0.3, b.w * 0.3), y: b.y + b.h / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: rr(0.5, 0.9), s: rr(2, 4) }); } } }
  let RAY = null; function rays() { const W = G.LW, Hh = G.LH, k = amb(); if (!k) return; if (!RAY || RAY.w !== W) { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, 'rgba(255,220,160,0)'); gr.addColorStop(0.5, 'rgba(255,220,160,1)'); gr.addColorStop(1, 'rgba(255,220,160,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
      const g2 = g.createLinearGradient(0, 0, 0, 256); g.globalCompositeOperation = 'destination-in'; g2.addColorStop(0, 'rgba(0,0,0,1)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = g2; g.fillRect(0, 0, 64, 256); RAY = { c, w: W }; }
    const t = now(); ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) { const a = (0.11 + 0.06 * Math.sin(t * 0.35 + i * 2.1)) * Math.min(1, k + 0.3); ctx.save(); ctx.globalAlpha = a; ctx.translate(W * (0.08 + i * 0.14) + Math.sin(t * 0.1 + i) * 8, -Hh * 0.08); ctx.rotate(-0.52); ctx.drawImage(RAY.c, -W * (0.035 + i * 0.012), 0, W * (0.07 + i * 0.025), Hh * 1.25); ctx.restore(); }
    ctx.restore(); }
  let GLOW = null; function glow() { if (GLOW) return GLOW; const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,236,180,1)'); gr.addColorStop(0.35, 'rgba(255,214,140,.55)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return (GLOW = c); }
  function mist(L) { if (!A) return; const W = G.LW, Hh = G.LH, t = now(); for (const m of MIST[L]) { const w = W * m.w, x = ((m.x - t * m.sp) % 1 + 1) % 1 * (W + w) - w / 2, y = Hh * m.y + Math.sin(t * 0.3 + m.x * 9) * 4; spr(m.k, x, y, w, { col: '#f4f1ea', a: m.a, h: w * 0.32, fx: m.fx }); } }
  /* 背景：慢慢放大縮小（8 秒一輪、約 2%），裁切照畫面比例 */
  TT.bg = function () { const im = G.IMG.title_bg || G.IMG.W_R01_04; if (!im) return; const t = now(), z = 1 + 0.012 + Math.sin(t * Math.PI / 4) * 0.012, s = Math.max(G.LW / im.width, G.LH / im.height) * z, w = im.width * s, h = im.height * s;
    TT._bg = { s, w, h, ox: (G.LW - w) / 2, oy: (G.LH - h) / 2 }; ctx.drawImage(im, TT._bg.ox, TT._bg.oy, w, h); G.veil && G.veil(0.24); mist(0); mist(1); try { rays(); } catch (x) {} };
  TT.fg = function () { const W = G.LW, Hh = G.LH, t = now(), dt = Math.min(0.05, Math.max(0, t - (HP.lt || t))); HP.lt = t; try { hpStep(dt); } catch (x) {}
    try { drawActors(); } catch (x) {} mist(2); const g = glow(), PT = hload('parts'), S = G.AMBX && G.AMBX.sprites ? G.AMBX.sprites() : null;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const b of HP.bokeh) { ctx.globalAlpha = b.a * (0.75 + 0.25 * Math.sin(t * 0.8 + b.ph)); const r = b.r * (1 + 0.06 * Math.sin(t * 0.5 + b.ph)); ctx.drawImage(g, b.x * W - r, b.y * Hh - r, r * 2, r * 2); }
    let mi = 0; for (const m of HP.mote) { const a = Math.min(1, Math.sin(Math.min(1, Math.max(0, m.y)) * Math.PI) * 1.4) * (0.45 + 0.55 * Math.abs(Math.sin(t * m.tw + m.ph))) * (0.35 + m.z * 0.6), x = m.x * W, y = m.y * Hh, s = m.s * 5;
      ctx.globalAlpha = a; if (PT && m.z > 0.5) { const c = (mi++) % 4; ctx.drawImage(PT, c * 128, 128, 128, 128, x - s, y - s, s * 2, s * 2); } else ctx.drawImage(g, x - s * 0.7, y - s * 0.7, s * 1.4, s * 1.4);
      if (m.fl > 0) { const q = m.fl / 0.35, L = 10 * m.z * q; ctx.globalAlpha = q * 0.8; ctx.fillStyle = 'rgba(255,236,190,1)'; ctx.fillRect(x - L, y - 0.6, L * 2, 1.2); ctx.fillRect(x - 0.6, y - L, 1.2, L * 2); } }
    for (const p of HP.burst) { const q = p.t / p.life; ctx.globalAlpha = (1 - q) * 0.95; const s = p.s * (1 - q * 0.5) * 3; ctx.drawImage(g, p.x - s, p.y - s, s * 2, s * 2); }
    ctx.restore(); ctx.save();
    for (const l of HP.leaf) { const x = l.x * W, y = l.y * Hh; if (y < -30) continue; ctx.save(); ctx.translate(x, y); ctx.rotate(l.rot); ctx.scale(Math.cos(l.ph * 1.6) * 1.15 * l.z, (0.75 + 0.25 * Math.sin(l.ph)) * 1.25 * l.z); ctx.globalAlpha = 0.9;
      const im = S ? (l.im % 3 ? S.maple : S.leaf)[l.im % (l.im % 3 ? S.maple.length : S.leaf.length)] : null;
      if (im) ctx.drawImage(im, -im.width / 2, -im.height / 2); else if (PT) ctx.drawImage(PT, (l.im % 4) * 128, 0, 128, 128, -11, -11, 22, 22); ctx.restore(); }
    ctx.restore(); try { vignette(); } catch (x) {}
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
  TT.hit = (b) => { TT.press = { n: b.n, t: now(), b }; };
  /* ---------- 進遊戲：r3.337.0 拿掉斬切轉場，改成 0.3 秒淡出 ---------- */
  TT.go = function (fn) { if (TT.goT) return; TT.goT = now(); TT.goFn = fn; };
  function drawGo() { const q = (now() - TT.goT) / 0.3; if (q >= 1) { const f = TT.goFn; TT.goT = 0; TT.goFn = null; if (f) f(); return; }
    ctx.save(); ctx.globalAlpha = q * q; ctx.fillStyle = '#0b0807'; ctx.fillRect(0, 0, G.LW, G.LH); ctx.restore(); }
})();
