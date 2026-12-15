/* ==========================================================================
 * 檔案    : js/213_title.js
 * 版本    : r3.764.0  (2026-12-16)　標題下對句的第二句往右多錯開（0.28 → 0.42 墨跡寬），兩句排成明顯的斜階梯
 * 舊版    : r3.755.0  (2026-12-14)　首頁按鈕轉場最後一幀也蓋黑，修正進遊戲前首頁全亮閃一下
 * 舊版    : r3.698.0  (2026-12-12)　標題下方文字改七言對句（依進度 7 組＋暴雨路線 1 組）
 * 舊版    : r3.680.0  (2026-12-11)　首頁陰天／暴雨：紅葉改成枯葉（只用葉片造型、降飽和＋褐色覆色，三種深淺）
 * 舊版    : r3.679.0  (2026-12-11)　首頁天氣依結局走向：陰天（被搶 2～3 顆玉或羈絆 -1）＝背景降飽和偏冷、霧加倍、無光束、光點紅葉減半；暴雨將至（結局走向暴雨或被搶 ≥4）＝再加三層斜雨＋水花、遠方閃電照亮山體＋輕震、副標換「烏雲壓山，玉落誰手／雨未至，心先寒」；暴雨結局通關後＝陰天細雨
 * 舊版    : r3.678.0  (2026-12-11)　首頁開場：副標改成跟著筆走——筆頭越過某字約一個字寬，那個字才從墨裡浮出（墨灰微糊略大→米白清楚，浮出瞬間一點金光）；筆速放慢；開場時畫面壓暗、鏡頭慢慢推近；最後一字浮完後停 1 秒才淡黑進遊戲（點擊仍可跳過）
 * 舊版    : r3.676.0  (2026-12-11)　首頁：拿掉「再點一次」與確認框提示字；選中的按鈕改成微微呼吸縮放（約 ±2.5%）表示可點
 * 舊版    : r3.675.0  (2026-12-11)　首頁：第二次點擊或確認從頭開始後，按鈕立刻消失（不淡出）；右下按鈕框縮小（寬約畫面 20%、高 34、字 15）
 * 舊版    : r3.674.0  (2026-12-11)　首頁改版：按鈕全部同大小、兩段式點擊（第一次放大＋提示再點一次，第二次才執行；開啟時預設選中繼續旅程）；標題＋朱印整組置中；平常不顯示副標墨帶，進入遊戲時才播開場（按鈕淡出、標題上移縮小、真筆刷墨帶斜向羽化刷開＋起筆積墨與墨點＋墨暈、副標逐字浮現，可點擊跳過；同一組第一次完整版、之後短版）；副標依存檔進度七組；從頭開始確認框改和風樣式（小朱印取代刺眼紅色）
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
  TT.bg = function () { const im = G.IMG.title_bg || G.IMG.W_R01_04; if (!im) return; const t = now(), push = TT.goT ? ease((t - TT.goT) / 3) * 0.045 : 0, z = 1 + 0.012 + Math.sin(t * Math.PI / 4) * 0.012 + push,   /* r3.678.0：開場時鏡頭慢慢推近 */ s = Math.max(G.LW / im.width, G.LH / im.height) * z, w = im.width * s, h = im.height * s;
    const wx = TT.wx(), LT = WX.lt, sh = LT && t - LT.t > 0.45 && t - LT.t < 0.8 ? Math.sin((t - LT.t) * 60) * 2.5 * (0.8 - (t - LT.t)) / 0.35 : 0;
    TT._bg = { s, w, h, ox: (G.LW - w) / 2 + sh, oy: (G.LH - h) / 2 }; ctx.drawImage(wx ? grey(im) : im, TT._bg.ox, TT._bg.oy, w, h);
    if (wx && LT) { const q = t - LT.t, a = q < 0.08 ? 0.75 : q < 0.16 ? 0.15 : q < 0.24 ? 0.55 : Math.max(0, 0.55 - (q - 0.24) * 1.6); if (a > 0) { ctx.save(); ctx.globalAlpha = a; ctx.drawImage(im, TT._bg.ox, TT._bg.oy, w, h); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * 0.35; ctx.fillStyle = '#c8d4ff'; ctx.fillRect(0, 0, G.LW, G.LH); ctx.restore(); } }
    G.veil && G.veil(0.24 + (wx ? 0.08 : 0)); mist(0); mist(1); if (wx) { mist(0); mist(1); } if (wx < 1) try { rays(); } catch (x) {} };
  /* ---------- r3.679.0 首頁天氣：依結局走向／道摩搶走的玉——0 晴、1 陰天（被搶 2～3 或羈絆 -1；暴雨結局通關後＝雨後細雨）、2 暴雨將至（結局走向＝暴雨或被搶 ≥4）
       陰：背景降飽和偏冷（先算好一張）、霧加倍、不畫光束、光點紅葉減半；暴雨：再加斜雨三層＋水花、遠方閃電照亮山體＋0.5 秒後輕震、陣風；副標換暴雨專屬 ---------- */
  const WX = TT._wx = { v: 0, t: -9, rain: [], spl: [], lt: null, nl: 0 };
  TT.wx = function () { const t = now(); if (t - WX.t < 2) return WX.v; WX.t = t; let v = 0; try { if (TT.wxK !== undefined) v = TT.wxK; else if (G.SAVE && G.SAVE.has && G.SAVE.has()) { const f = G.SAVE.data.flags || {}, clr = f.end || f.ending || f.gameClear;
        if (clr) v = f.ending === 'storm' || (f.endSeen_storm && !f.endSeen_true) ? 1.5 : 0; else { const z = G.JW && G.JW.count ? G.JW.count() : { stolen: 0 }, E = G.ENDSTATE ? G.ENDSTATE() : { end: '', bond: 0 };
          v = E.end === 'storm' || z.stolen >= 4 ? 2 : z.stolen >= 2 || E.bond <= -1 ? 1 : 0; } } } catch (x) { v = 0; } WX.v = v; return v; };
  const WI = new Map(); function wither(im, i) { const key = im; if (WI.has(key)) return WI.get(key); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.filter = 'saturate(.35)'; g.drawImage(im, 0, 0); g.filter = 'none';
    g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.6; g.fillStyle = ['#6b4a2a', '#7a5a34', '#5a4028'][i % 3]; g.fillRect(0, 0, c.width, c.height); WI.set(key, c); return c; }   /* 枯葉：用原葉片降飽和＋褐色覆色，先算好一張 */
  let GREY = null; function grey(im) { if (GREY && GREY.im === im) return GREY.c; const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.filter = 'saturate(.5) brightness(.78) contrast(1.05)'; g.drawImage(im, 0, 0); g.filter = 'none';
    g.globalCompositeOperation = 'multiply'; g.fillStyle = '#b8c4d4'; g.fillRect(0, 0, c.width, c.height); GREY = { im, c }; return c; }
  function rainStep(dt, wx) { const W = G.LW, Hh = G.LH, k = amb(), n = Math.round((wx >= 2 ? 150 : wx >= 1.5 ? 45 : 0) * Math.min(1.2, k)); const R = WX.rain;
    while (R.length < n) R.push({ x: Math.random() * (W + 200) - 40, y: Math.random() * Hh, z: [0.6, 0.85, 1.15][(Math.random() * 3) | 0] }); R.length = Math.min(R.length, n);
    const wd = HP.wind || 0, gv = wx >= 2 ? 1 : 0.7; for (const p of R) { p.y += (520 + 380 * p.z) * gv * dt; p.x += (-140 + wd * 260) * p.z * dt; if (p.y > Hh * (0.55 + p.z * 0.35)) { if (p.z > 0.8 && Math.random() < 0.35) WX.spl.push({ x: p.x, y: p.y, t: 0 }); p.y = -20 - Math.random() * 60; p.x = Math.random() * (W + 200) - 40; } }
    for (let i = WX.spl.length - 1; i >= 0; i--) { WX.spl[i].t += dt; if (WX.spl[i].t > 0.25) WX.spl.splice(i, 1); }
    if (wx >= 2) { const t = now(); if (!WX.nl) WX.nl = t + 2 + Math.random() * 3; if (t > WX.nl) { WX.lt = { t }; WX.nl = t + 6 + Math.random() * 4; } } else WX.lt = null; }
  function rainDraw(wx) { const R = WX.rain; if (!R.length) return; const wd = HP.wind || 0; ctx.save(); ctx.lineCap = 'round';
    for (const p of R) { const L = (wx >= 2 ? 20 : 12) * p.z, dx = (-140 + wd * 260) / (520 + 380 * p.z) * L; ctx.globalAlpha = (wx >= 2 ? 0.32 : 0.22) * p.z; ctx.strokeStyle = '#d8e0ec'; ctx.lineWidth = 0.6 + 0.6 * p.z; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - dx, p.y - L); ctx.stroke(); }
    ctx.strokeStyle = '#e4ecf6'; for (const s2 of WX.spl) { const q = s2.t / 0.25; ctx.globalAlpha = 0.4 * (1 - q); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(s2.x, s2.y, 2 + q * 6, 0.8 + q * 1.6, 0, Math.PI, 0); ctx.stroke(); } ctx.restore(); }
  TT.fg = function () { const W = G.LW, Hh = G.LH, t = now(), dt = Math.min(0.05, Math.max(0, t - (HP.lt || t))); HP.lt = t; try { hpStep(dt); } catch (x) {}
    try { drawActors(); } catch (x) {} mist(2); const g = glow(), PT = hload('parts'), S = G.AMBX && G.AMBX.sprites ? G.AMBX.sprites() : null;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const b of HP.bokeh) { ctx.globalAlpha = b.a * (0.75 + 0.25 * Math.sin(t * 0.8 + b.ph)); const r = b.r * (1 + 0.06 * Math.sin(t * 0.5 + b.ph)); ctx.drawImage(g, b.x * W - r, b.y * Hh - r, r * 2, r * 2); }
    const wxv = TT.wx(); let mi = 0, mj = 0; for (const m of HP.mote) { if (wxv && (mj++ % 2)) continue; const a = Math.min(1, Math.sin(Math.min(1, Math.max(0, m.y)) * Math.PI) * 1.4) * (0.45 + 0.55 * Math.abs(Math.sin(t * m.tw + m.ph))) * (0.35 + m.z * 0.6), x = m.x * W, y = m.y * Hh, s = m.s * 5;
      ctx.globalAlpha = a; if (PT && m.z > 0.5) { const c = (mi++) % 4; ctx.drawImage(PT, c * 128, 128, 128, 128, x - s, y - s, s * 2, s * 2); } else ctx.drawImage(g, x - s * 0.7, y - s * 0.7, s * 1.4, s * 1.4);
      if (m.fl > 0) { const q = m.fl / 0.35, L = 10 * m.z * q; ctx.globalAlpha = q * 0.8; ctx.fillStyle = 'rgba(255,236,190,1)'; ctx.fillRect(x - L, y - 0.6, L * 2, 1.2); ctx.fillRect(x - 0.6, y - L, 1.2, L * 2); } }
    for (const p of HP.burst) { const q = p.t / p.life; ctx.globalAlpha = (1 - q) * 0.95; const s = p.s * (1 - q * 0.5) * 3; ctx.drawImage(g, p.x - s, p.y - s, s * 2, s * 2); }
    ctx.restore(); ctx.save();
    let lj = 0; for (const l of HP.leaf) { const x = l.x * W, y = l.y * Hh; if (y < -30 || (wxv && (lj++ % 2))) continue; ctx.save(); ctx.translate(x, y); ctx.rotate(l.rot); ctx.scale(Math.cos(l.ph * 1.6) * 1.15 * l.z, (0.75 + 0.25 * Math.sin(l.ph)) * 1.25 * l.z); ctx.globalAlpha = 0.9;
      const im0 = S ? (wxv ? S.leaf[l.im % S.leaf.length] : (l.im % 3 ? S.maple : S.leaf)[l.im % (l.im % 3 ? S.maple.length : S.leaf.length)]) : null, im = im0 && wxv ? wither(im0, l.im) : im0;   /* r3.680.0：陰天／暴雨換枯葉 */
      if (im) ctx.drawImage(im, -im.width / 2, -im.height / 2); else if (PT) ctx.drawImage(PT, (l.im % 4) * 128, 0, 128, 128, -11, -11, 22, 22); ctx.restore(); }
    ctx.restore(); try { rainStep(dt, wxv); rainDraw(wxv); } catch (x) {} try { vignette(); } catch (x) {}
  };
  TT.panel = function (x, y, w, h) { ctx.save(); chamfer(x, y, w, h, 8); const gf = ctx.createLinearGradient(0, y, 0, y + h); gf.addColorStop(0, 'rgba(32,24,26,.95)'); gf.addColorStop(1, 'rgba(16,12,14,.95)'); ctx.fillStyle = gf; ctx.fill(); ctx.clip();
    for (let i = 0; i < 10; i++) spr('p0' + (i % 4), x + 18 + i * 37 % (w - 30), y + h * (0.2 + (i * 0.37) % 0.7), 5 + (i % 3) * 4, { col: '#000', a: 0.5 }); ctx.restore();
    ctx.save(); ctx.strokeStyle = '#e3c27a'; ctx.globalAlpha = 0.85; ctx.lineWidth = 1.3; chamfer(x + 0.5, y + 0.5, w - 1, h - 1, 8); ctx.stroke(); ctx.globalAlpha = 0.35; ctx.lineWidth = 1; chamfer(x + 4.5, y + 4.5, w - 9, h - 9, 6); ctx.stroke(); ctx.restore();
    spr('brush_c', x + w / 2, y + 54, w * 0.5, { col: '#e3c27a', a: 0.25, h: 4 }); };
  TT.over = function () { if (TT.goT) drawGo(); };
  TT.vig = vignette;
  /* ---------- 標題、朱印、副標墨帶 ---------- */
  /* r3.333.0 標題區（照示意圖比例）：書法標題在畫面寬 46%、高 31%，高度約畫面 24%；朱印貼在「地」右側；副標一整條墨帶（右端飛白淡出，不是整塊黑） */
  let BAND = null;
  function band(w, h) { if (BAND && BAND.w === w && BAND.h === h) return BAND.c; const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); const g = c.getContext('2d'), r1 = R.brush_a, r2 = R.brush_b, r3 = R.brush_c;
    g.globalAlpha = 1; g.drawImage(A, r1[0], r1[1], r1[2], r1[3], 0, h * 0.02, w, h * 0.96); g.globalAlpha = 0.8; g.drawImage(A, r1[0], r1[1], r1[2], r1[3], w * 0.02, h * 0.12, w * 0.96, h * 0.8); g.globalAlpha = 0.45; g.drawImage(A, r2[0], r2[1], r2[2], r2[3], w * 0.04, h * 0.02, w * 0.9, h * 0.6); g.globalAlpha = 0.35; g.drawImage(A, r3[0], r3[1], r3[2], r3[3], w * 0.1, h * 0.62, w * 0.85, h * 0.32);
    /* 左端收筆、右端飛白淡出；上下邊也柔一點 */ g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; const gx = g.createLinearGradient(0, 0, w, 0); gx.addColorStop(0, 'rgba(0,0,0,0)'); gx.addColorStop(0.07, 'rgba(0,0,0,.9)'); gx.addColorStop(0.55, 'rgba(0,0,0,.85)'); gx.addColorStop(0.85, 'rgba(0,0,0,.45)'); gx.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gx; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-in'; g.fillStyle = '#0c0908'; g.fillRect(0, 0, w, h); BAND = { w, h, c }; return c; }
  /* r3.674.0：標題＋朱印整組置中（避開右側按鈕）；平常不畫副標墨帶——墨帶與副標改在「進入遊戲」開場（TT.go）才出現 */
  const ease = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
  TT.head = function () { const W = G.LW, Hh = G.LH, t = now(), TI = htint('title', '#f3e9d2'), TK = htint('title', '#0a0706'), I = TT.goT ? intro() : null, mv = I ? ease(I.e / 0.45) : 0;
    const tw0 = Math.min(Hh * 0.24 * 3.14, W * 0.5), s20 = Hh * 0.105, bx = TT.btnX || W * 0.74, cxg = TT.cxK ? W * TT.cxK : Math.min(W * 0.5 - s20 * 0.45, bx - 24 - tw0 / 2 - s20 * 0.9);
    const sc = 1 - 0.15 * mv, tw = tw0 * sc, th = tw * 0.318, cx = Math.max(tw / 2 + W * 0.06, cxg), ty = Hh * (TT.tyK || 0.31) - Hh * 0.07 * mv, x0 = cx - tw / 2, y0 = ty - th / 2, s2 = s20 * sc;
    if (I) { const dk = ease(I.e / 0.8) * 0.3; if (dk > 0) { ctx.save(); ctx.globalAlpha = dk; ctx.fillStyle = '#0a0706'; ctx.fillRect(0, 0, W, Hh); ctx.restore(); } }   /* r3.678.0：開場時畫面壓暗（標題、墨帶在上面不受影響） */
    if (TI) { ctx.save(); ctx.globalAlpha = 0.8; ctx.filter = 'blur(4px)'; ctx.drawImage(TK, x0 + 3, y0 + 5, tw, th); ctx.filter = 'none'; ctx.globalAlpha = 1; ctx.drawImage(TI, x0, y0, tw, th); ctx.restore();
      const ph = (t % 6) / 1.1; if (ph < 1 && !I) { const GD = htint('title', '#ffd98a'), gx = x0 - 60 + (tw + 120) * ph; ctx.save(); ctx.beginPath(); ctx.moveTo(gx - 26, y0 - 10); ctx.lineTo(gx + 10, y0 - 10); ctx.lineTo(gx - 10, y0 + th + 10); ctx.lineTo(gx - 46, y0 + th + 10); ctx.clip(); ctx.globalAlpha = 0.7; ctx.drawImage(GD, x0, y0, tw, th); ctx.restore(); }
      const SE = htint('seal', '#b4261c'); if (SE) { ctx.save(); ctx.translate(x0 + tw * 0.99 + s2 * 0.42, y0 + th * 0.58); ctx.rotate(0.03); ctx.globalAlpha = 0.95; ctx.drawImage(SE, -s2 / 2, -s2 / 2, s2, s2 * SE.height / SE.width); ctx.restore(); } }
    else { ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.65)'; ctx.shadowBlur = 18; G.txt('神諭之地', cx, ty, 56, G.C.ink, 'center', G.FONT_S, 900); ctx.restore(); }
    if (I) inkIntro(I); };
  /* ---------- r3.674.0 副標：依存檔進度換一組（沒存檔／章節段落／通關後） ---------- */
  const TAG = [[0, '雪落空山三百載', '無人再喚舊時名'], [1, '一河燈火分兩岸', '半是人家半是妖'], [3, '狐燈千盞送新嫁', '雷野長風覓斷翎'], [5, '薪火分人方得暖', '古約認錯始成盟'],
    [7, '紙上江山無淚痕', '卻無一筆記人名'], [10, '潮退始見黃泉路', '門後故人等未休'], [99, '雪霽空山春又至', '人間終記那人名']];
  TT.tag = function () { const S = G.SAVE, has = S && S.has && S.has(), D = has ? S.data || {} : {}, f = D.flags || {}; if (!has) return TAG[0]; if (TT.wx() === 2) return [0, '黑雲壓嶺珠沉影', '雨未臨門燈已昏'];
    if (f.end || f.ending || f.gameClear) return TAG[6]; let c = 1; try { c = G.HUB && G.HUB.cur ? G.HUB.cur() : 1; } catch (x) {} if (c > 12) return TAG[6]; let r = TAG[1]; for (const T of TAG) if (T[0] >= 1 && T[0] < 99 && c >= T[0]) r = T; return r; };
  /* ---------- r3.674.0 進入遊戲開場：按鈕淡出→標題上移縮小→墨帶由左往右刷開（起筆積墨、先快後慢、乾筆飛白、收筆提尖、墨暈開）→副標逐字浮現→淡黑進場；點一下跳到淡黑 ----------
     完整版（同一組副標第一次）約 2.6 秒；之後短版約 1.5 秒 */
  const PH = { full: { st: 0.3, sd: 1.7, cd: 0.45 }, short: { st: 0.2, sd: 1.0, cd: 0.3 } };   /* r3.678.0：st 起筆、sd 刷完、cd 每個字浮出時間；淡黑＝最後一字浮完＋1 秒（I.fo 動態） */
  function intro() { const I = TT.I; I.e = now() - TT.goT; return I; }
  TT.go = function (fn) { if (TT.goT) return; const T = TT.tag(), key = T[1]; let full = 1; try { full = localStorage.getItem('ol_tag_seen') !== key ? 1 : 0; localStorage.setItem('ol_tag_seen', key); } catch (x) {}
    TT.goT = now(); TT.goFn = fn; TT.I = { T, P: full ? PH.full : PH.short, full, spl: null, e: 0, cs: {}, fo: 1e9 }; };
  TT.skip = function () { const I = TT.I; if (!TT.goT || !I) return; const e = now() - TT.goT; if (e < I.fo) I.fo = e; };
  TT.btnA = () => TT.goT ? 0 : 1;   /* r3.675.0：第二次點擊後按鈕立刻消失（不淡出） */
  let BRS = null;
  function inkIntro(I) { const W = G.LW, Hh = G.LH, P = I.P, e = I.e, bw = Math.min(W * 0.62, Hh * 1.9), bh = Hh * 0.17, bx = W * 0.54 - bw / 2, by = Hh * 0.6 - bh / 2;
    if (!A) return; const u = (e - P.st) / P.sd; if (u <= 0) return;
    const p = u >= 1 ? 1 : 1 - Math.pow(1 - u, 1.35), head = bx + bw * p;   /* 略先快後慢（太快字會一次全出） */
    /* 起筆：積墨一團＋甩出墨點 */
    const k0 = Math.min(1, u * 4); spr('burst_a', bx + bh * 0.3, by + bh * 0.52, bh * 0.85 * (0.7 + 0.3 * k0), { col: '#0a0706', a: 0.45 * k0 });
    if (!I.spl) { I.spl = []; for (let i = 0; i < 9; i++) I.spl.push({ x: bx + bh * 0.2 + Math.random() * bh * 0.8, y: by + bh * (0.1 + Math.random() * 0.8), dx: -Math.random() * bh * 0.9, dy: (Math.random() - 0.5) * bh * 1.2, s: 3 + Math.random() * 7, k: 'p0' + (i % 4) }); }
    for (const d of I.spl) spr(d.k, d.x + d.dx * k0, d.y + d.dy * k0, d.s, { col: '#0a0706', a: 0.75 * k0 });
    /* 筆身：真筆刷素材（brush_a 主筆＋brush_c 鬃毛紋）疊成一筆，用「斜向羽化」遮罩由左往右露出——前緣是斜的、帶鬃毛紋，不是直切 */
    const c = BRS && BRS.w === Math.ceil(bw) && BRS.h === Math.ceil(bh) ? BRS : (BRS = (() => { const cv = document.createElement('canvas'), bc = document.createElement('canvas'); cv.width = bc.width = Math.ceil(bw); cv.height = bc.height = Math.ceil(bh);
      const T = tint('#0a0706'), bg = bc.getContext('2d'), ra = R.brush_a, rc = R.brush_c, rb = R.brush_b; if (T) { bg.globalAlpha = 0.95; bg.drawImage(T, ra[0], ra[1], ra[2], ra[3], 0, bc.height * 0.04, bc.width, bc.height * 0.9); bg.globalAlpha = 0.7; bg.drawImage(T, rc[0], rc[1], rc[2], rc[3], bc.width * 0.04, bc.height * 0.5, bc.width * 0.98, bc.height * 0.42);
        bg.globalAlpha = 0.45; bg.drawImage(T, rb[0], rb[1], rb[2], rb[3], bc.width * 0.02, bc.height * 0.0, bc.width * 0.9, bc.height * 0.5); }
      return { c: cv, g: cv.getContext('2d'), base: bc, w: cv.width, h: cv.height }; })());
    const g = c.g, fe = bw * 0.1, hx = head - bx; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, c.w, c.h); g.drawImage(c.base, 0, 0); g.globalCompositeOperation = 'destination-in';
    g.save(); g.translate(hx, c.h / 2); g.transform(1, 0, -0.45, 1, 0, 0); const gr = g.createLinearGradient(-fe, 0, 0, 0); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.6, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(-bw * 2, -c.h, bw * 2, c.h * 2); g.restore();
    const soak = Math.max(0, Math.min(1, (e - P.st - P.sd) / 0.3));
    ctx.save(); ctx.globalAlpha = 0.9; ctx.drawImage(c.c, bx, by); if (soak > 0) { ctx.globalAlpha = 0.2 * soak; ctx.filter = 'blur(3px)'; ctx.drawImage(c.c, bx - bw * 0.006 * soak, by - bh * 0.05 * soak, bw * (1 + 0.012 * soak), bh * (1 + 0.1 * soak)); ctx.filter = 'none'; } ctx.restore();
    /* 筆尖：前緣沿路滴下的細墨點；收筆前段變乾 */
    if (u < 1 && Math.random() < 0.6) { I.drop = I.drop || []; if (I.drop.length < 26) I.drop.push({ x: head - fe * 0.4 + Math.random() * fe * 0.3, y: by + bh * (0.15 + Math.random() * 0.7), s: 1.5 + Math.random() * 3.5 * (1 - p), k: 'p0' + ((Math.random() * 4) | 0) }); }
    for (const d of I.drop || []) spr(d.k, d.x, d.y, d.s, { col: '#0a0706', a: 0.7 });
    /* r3.678.0 副標：跟著筆走——筆頭越過某個字約一個字寬時，那個字才從墨裡浮出（墨灰微糊、略大 → 米白清楚，浮出瞬間一點金光）；
       最後一個字浮完後停 1 秒才淡黑進遊戲 */
    const fs = Math.max(15, Hh * 0.05), fpx = fs * G.FS(); ctx.font = `700 ${fpx}px ${G.FONT_S}`; let all = 1, last = 0, n = 0;
    [[I.T[1], bx + bw * 0.16, by + bh * 0.34], [I.T[2], bx + bw * 0.42, by + bh * 0.72]].forEach(([tx, lx, ly], li) => { let xx = lx;
      for (const ch of tx) { const cw = ctx.measureText(ch).width, key = li + ':' + n++; if (I.cs[key] === undefined && head >= xx + cw + fpx) I.cs[key] = e; const t0 = I.cs[key];
        if (t0 === undefined) { all = 0; xx += cw; continue; } const q = Math.min(1, (e - t0) / P.cd), qe = ease(q); last = Math.max(last, t0 + P.cd);
        if (ch.trim() && qe > 0) { ctx.save(); ctx.globalAlpha = qe; const sc = 1.14 - 0.14 * qe, cx = xx + cw / 2; ctx.translate(cx, ly); ctx.scale(sc, sc); if (qe < 1) ctx.filter = 'blur(' + ((1 - qe) * 2.4).toFixed(2) + 'px)';
          ctx.shadowColor = 'rgba(0,0,0,.9)'; ctx.shadowBlur = 6; const r = Math.round(70 + 171 * qe), g2 = Math.round(60 + 168 * qe), b2 = Math.round(52 + 148 * qe); G.txt(ch, 0, 0, fs, `rgb(${r},${g2},${b2})`, 'center', G.FONT_S, 700);
          if (q < 1) { ctx.filter = 'none'; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.sin(q * Math.PI) * 0.55; ctx.shadowBlur = 0; G.txt(ch, 0, 0, fs, '#ffd98a', 'center', G.FONT_S, 700); }
          ctx.restore(); }
        xx += cw; } });
    if (all && I.fo > 1e8) I.fo = last + 1.0; }
  /* 四周水墨暗角：左側、下緣用墨團和刷痕收邊 */
  function vignette() { const W = G.LW, Hh = G.LH, g = ctx.createRadialGradient(W * 0.55, Hh * 0.45, Hh * 0.35, W * 0.55, Hh * 0.45, Math.max(W, Hh) * 0.72); g.addColorStop(0, 'rgba(8,6,6,0)'); g.addColorStop(1, 'rgba(8,6,6,.55)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, Hh);
    if (!A) return; spr('burst_a', -Hh * 0.05, Hh * 1.02, Hh * 0.75, { col: '#0a0706', a: 0.55 }); spr('burst_c', -Hh * 0.12, Hh * 0.08, Hh * 0.55, { col: '#0a0706', a: 0.3, rot: 0.6 }); spr('brush_a', W * 0.32, Hh * 1.0, W * 0.75, { col: '#0a0706', a: 0.4, h: Hh * 0.12 }); spr('brush_b', W * 0.02, Hh * 0.55, Hh * 0.9, { col: '#0a0706', a: 0.35, rot: 1.45, h: Hh * 0.1 }); }
  /* ---------- 按鈕 ---------- */
  const pressed = b => TT.press && TT.press.n === b.n && now() - TT.press.t < 0.35;
  /* r3.333.0 按鈕（照示意圖）：深色半透明長方框＋金色雙線（四角微切角）；主按鈕金框最亮、右上飛出紅金筆刷；冒險模式框內帶墨點紋；從頭開始只留暗字＋淡底線 */
  const chamfer = (x, y, w, h, c) => { ctx.beginPath(); ctx.moveTo(x + c, y); ctx.lineTo(x + w - c, y); ctx.lineTo(x + w, y + c); ctx.lineTo(x + w, y + h - c); ctx.lineTo(x + w - c, y + h); ctx.lineTo(x + c, y + h); ctx.lineTo(x, y + h - c); ctx.lineTo(x, y + c); ctx.closePath(); };
  /* r3.674.0：按鈕兩段式——全部同字級同框；選中（第一次點）那顆放大、金框變亮、紅金筆刷，左邊提示「再點一次」；b.seal＝覆寫類按鈕左側小朱印 */
  const SK = {};
  TT.btn = function (b) { if (!A) return false; const BA = ctx.globalAlpha; if (BA < 0.02) return true; const t = now(), pr = pressed(b), q = pr ? (now() - TT.press.t) / 0.35 : 1, glowA = pr ? 1 - q : 0;
    const k0 = SK[b.n] || 0, k = SK[b.n] = k0 + ((b.sel ? 1 : 0) - k0) * 0.25, hi = k > 0.5, br = 1 + 0.025 * k * Math.sin(t * 4.2), W2 = b.w * (1 + 0.08 * k) * br, H2 = b.h * (1 + 0.18 * k) * br,   /* r3.676.0：選中的按鈕微微呼吸縮放（取代「再點一次」字樣） */ cx = b.x + b.w / 2, cy = b.y + b.h / 2, x = cx - W2 / 2, y = cy - H2 / 2, w = W2, h = H2;
    if (k > 0.05) { ctx.save(); ctx.globalAlpha *= k; spr('brush_b', x + w * 0.66, y + 2, w * 0.82, { col: '#a8261a', a: 0.9, rot: -0.14, h: h * 0.8 }); spr('brush_c', x + w * 0.74, y - 3, w * 0.62, { col: '#e8b64a', a: 0.7 + 0.15 * Math.sin(t * 2), rot: -0.2, h: h * 0.42 }); ctx.restore(); }
    ctx.save(); chamfer(x, y, w, h, 5); const gf = ctx.createLinearGradient(0, y, 0, y + h); gf.addColorStop(0, hi ? 'rgba(40,28,32,.92)' : 'rgba(30,24,26,.82)'); gf.addColorStop(1, hi ? 'rgba(20,14,16,.92)' : 'rgba(16,12,14,.82)'); ctx.fillStyle = gf; ctx.fill(); ctx.clip();
    if (!hi) for (let i = 0; i < 6; i++) spr('p0' + (i % 4), x + 10 + i * 9 + (i % 2) * 4, y + h * (0.25 + (i % 3) * 0.25), 4 + (i % 3) * 3, { col: '#000', a: 0.55 });
    if (glowA > 0) { ctx.globalAlpha = BA * glowA * 0.45; ctx.fillStyle = '#fff6e4'; ctx.fillRect(x, y, w, h); } ctx.restore();
    ctx.save(); ctx.strokeStyle = '#e3c27a'; ctx.globalAlpha = BA * (0.6 + 0.35 * k); ctx.lineWidth = 1 + 0.4 * k; chamfer(x + 0.5, y + 0.5, w - 1, h - 1, 5); ctx.stroke(); ctx.globalAlpha = BA * (0.28 + 0.17 * k); ctx.lineWidth = 1; chamfer(x + 3.5, y + 3.5, w - 7, h - 7, 3.5); ctx.stroke(); ctx.restore();
    if (glowA > 0) for (let i = 0; i < 7; i++) { const an = i * 0.9 + 0.3, r = 10 + q * 46; spr('p0' + (i % 4), cx + Math.cos(an) * r * 1.6, cy + Math.sin(an) * r * 0.6, 6 + (i % 3) * 4, { a: (1 - q) * 0.85 }); }
    if (b.seal) { const SE = htint('seal', '#b4261c'), s2 = h * 0.42; if (SE) { ctx.save(); ctx.globalAlpha = BA * 0.9; ctx.drawImage(SE, x + 12, cy - s2 / 2, s2, s2 * SE.height / SE.width); ctx.restore(); } }
    const tc = hi ? '#fff3d8' : '#e6d6b8', fs = 15 + 2 * k;
    if (b.icon === 'scroll') { const IC = htint('icons', '#e3c27a'); if (IC) { const r = ICO[0], iw = 22; ctx.drawImage(IC, r[0], r[1], r[2], r[3], x + w - iw - 10, cy - iw * r[3] / r[2] / 2, iw, iw * r[3] / r[2]); } }
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.85)'; ctx.shadowBlur = 4; if (b.sub) { G.txt(b.n, cx, y + h * 0.42, fs, tc, 'center', G.FONT_S, 900); G.txt(b.sub, cx, y + h * 0.8, 9, G.C.dim, 'center', G.FONT, 600); } else G.txt(b.n, cx, cy + 1, fs, tc, 'center', G.FONT_S, 900);
    ctx.restore(); return true; };
  /* 全螢幕：家紋圖示（四角往外的括號＋細圓） */
  TT.icon = function (b) { const cx = b.x + b.w / 2, cy = b.y + b.h / 2, r = Math.min(b.w, b.h) / 2 - 1, IC = htint('icons', '#e3c27a'); if (IC) { const q = ICO[1], w = r * 2.1; ctx.save(); ctx.fillStyle = 'rgba(14,10,12,.5)'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); ctx.fill(); ctx.drawImage(IC, q[0], q[1], q[2], q[3], cx - w / 2, cy - w * q[3] / q[2] / 2, w, w * q[3] / q[2]); ctx.restore(); return; } ctx.save(); ctx.fillStyle = 'rgba(14,10,12,.55)'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); ctx.fill(); ctx.strokeStyle = 'rgba(227,194,122,.85)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(cx, cy, r - 1, 0, 6.283); ctx.stroke();
    const s = r * 0.42, c = r * 0.22; ctx.lineWidth = 1.8; ctx.beginPath(); for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { ctx.moveTo(cx + dx * s, cy + dy * (s - c)); ctx.lineTo(cx + dx * s, cy + dy * s); ctx.lineTo(cx + dx * (s - c), cy + dy * s); } ctx.stroke(); ctx.restore(); };
  TT.hit = (b) => { TT.press = { n: b.n, t: now(), b }; };
  /* ---------- 進遊戲：r3.337.0 拿掉斬切轉場，改成 0.3 秒淡出 ---------- */
  function drawGo() { const I = TT.I, e = now() - TT.goT, fo = I ? I.fo : 0, end = fo + 0.3; if (e >= end) { const f = TT.goFn; TT.goT = 0; TT.goFn = null; TT.I = null; ctx.save(); ctx.fillStyle = '#0b0807'; ctx.fillRect(0, 0, G.LW, G.LH); ctx.restore(); if (f) f(); return; }   /* r3.755.0：最後一幀也蓋黑（原本這一幀直接露出全亮的首頁＝閃一下） */
    if (I && e > 8) I.fo = Math.min(I.fo, e);   /* 保險：素材沒載好時 8 秒內一定進遊戲 */
    const q = Math.max(0, (e - fo) / 0.3); if (q <= 0) return; ctx.save(); ctx.globalAlpha = q * q; ctx.fillStyle = '#0b0807'; ctx.fillRect(0, 0, G.LW, G.LH); ctx.restore(); }
})();
