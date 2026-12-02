/* ==========================================================================
 * 檔案    : js/215_ambient.js
 * 版本    : r3.329.0  (2026-12-03)　環境氛圍：天候粒子（依章節／地圖）、前景霧帶，被打擊吹開
 * 說明    : 1. 天候粒子：落葉、紅葉、火星、細雨、飄絲、粉塵、浪沫、鬼火、落灰、雪、螢火、光斑。
 *              章節預設表 CH（第 1～12 章），個別地圖用 MAP 覆寫（祕境、任務圖、合戰、城鎮）。
 *           2. 前景霧帶：畫面下緣飄過淡霧（水墨包的淡墨煙染白），濃度依地圖（雲上、海、黃泉較濃）。
 *           3. 粒子有前後深度：鏡頭移動時近的移動多、遠的少（視差）；打擊（214_juice）會把附近粒子吹開。
 *           4. 畫在角色上面、介面底下；過場、對話中照樣飄。
 *           5. 數量跟著畫質設定（G.FXK：低 0.35／中 0.6／高 1）。關掉：G.AMBX.on = false。
 * 依賴    : 02_scene（SC.end、cam、view）、01_assets（ink_fx 圖）、214_juice（AMBX.push）
 * ========================================================================== */
(function () {
  'use strict';
  const SC = G.SC, rnd = (a, b) => a + Math.random() * (b - a), cl = (v, a, b) => v < a ? a : v > b ? b : v;
  /* 粒子種類：n＝數量（高畫質）、vx／vy＝速度範圍（畫面像素／格）、kind＝畫法 */
  const P = {
    leaf: { n: 16, kind: 'leaf', cols: ['#7d8c3c', '#a08232', '#b98f3e', '#6f7a34'], vx: [-0.8, -0.25], vy: [0.35, 0.8], s: [4.5, 7.5] },
    maple: { n: 20, kind: 'leaf', cols: ['#c4472a', '#d9762e', '#a8321f', '#e09a3a'], vx: [-0.8, -0.25], vy: [0.35, 0.8], s: [5, 8] },
    mote: { n: 18, kind: 'glow', col: '255,236,180', vx: [-0.12, 0.12], vy: [-0.18, -0.05], s: [2, 4], a: 0.55 },
    ember: { n: 26, kind: 'glow', col: '255,150,70', vx: [-0.35, 0.15], vy: [-0.9, -0.3], s: [1.5, 3.4], a: 0.85, flick: 1 },
    rain: { n: 70, kind: 'rain', vx: [-2.2, -1.6], vy: [9, 12], s: [10, 16] },
    silk: { n: 10, kind: 'silk', vx: [-0.25, 0.1], vy: [-0.05, 0.12], s: [16, 30] },
    dust: { n: 22, kind: 'dot', col: '228,214,186', vx: [-0.2, 0.2], vy: [-0.06, 0.08], s: [1, 2.2], a: 0.5 },
    spray: { n: 22, kind: 'dot', col: '236,246,255', vx: [-0.8, -0.3], vy: [-0.25, 0.1], s: [1, 2.4], a: 0.6 },
    wisp: { n: 10, kind: 'glow', col: '130,180,255', vx: [-0.15, 0.15], vy: [-0.35, -0.1], s: [3, 6], a: 0.7, flick: 1 },
    ash: { n: 28, kind: 'dot', col: '120,112,108', vx: [-0.3, 0.1], vy: [0.15, 0.45], s: [1.2, 2.6], a: 0.65 },
    snow: { n: 40, kind: 'dot', col: '250,252,255', vx: [-0.45, 0.1], vy: [0.4, 0.9], s: [1.4, 3.2], a: 0.85 },
    fly: { n: 14, kind: 'glow', col: '200,255,140', vx: [-0.2, 0.2], vy: [-0.2, 0.2], s: [2, 3.5], a: 0.8, blink: 1 } };
  /* 章節預設：[粒子種類…], 霧濃度 */
  const CH = { 1: [['leaf', 'mote'], 0.22], 2: [['leaf', 'dust'], 0.2], 3: [['leaf', 'mote'], 0.25], 4: [['dust', 'leaf'], 0.2], 5: [['ember'], 0.18], 6: [['mote'], 0.5], 7: [['rain'], 0.32],
    8: [['maple'], 0.22], 9: [['silk', 'dust'], 0.3], 10: [['spray'], 0.42], 11: [['wisp', 'ash'], 0.45], 12: [['ash', 'ember'], 0.3] };
  const MAP = { hub_shrine: [['leaf', 'mote'], 0.18], hub_city: [['dust'], 0.12], hub_mountain: [['leaf', 'mote'], 0.3], D_TRAIN: [['leaf'], 0.2], T_yokai: [['fly', 'mote'], 0.2],
    WAR_MOMIJI: [['maple', 'ember'], 0.25], WAR_MOON: [['fly'], 0.35], BG_R11_IZ01: [['wisp', 'ash'], 0.5], R07_OSAKABE_TRIAL: [['rain'], 0.35] };
  const PRE = [[/^D_EZO/, [['snow'], 0.35]], [/^D_FUJI/, [['ash', 'ember'], 0.3]], [/^D_IZUMO/, [['wisp', 'mote'], 0.45]], [/^D_SKY/, [['mote'], 0.55]], [/^Q_night/, [['fly'], 0.3]], [/coast|reef/, [['spray'], 0.4]],
    [/^Q_(mountain|road|field)/, [['leaf', 'mote'], 0.22]], [/^Q_post/, [['dust', 'leaf'], 0.18]], [/^T_/, [['leaf'], 0.12]], [/^A_/, [['mote', 'wisp'], 0.35]]];
  const AX = G.AMBX = { on: true, list: [], fog: 0, sid: null, conf: null };
  function confOf(id) { if (MAP[id]) return MAP[id]; for (const [re, c] of PRE) if (re.test(id)) return c; const m = G.WORLD && G.WORLD.meta && G.WORLD.meta[id], ch = (m && m.ch) || (/^W_R(\d\d)/.exec(id) || [])[1]; return CH[+ch] || [['dust'], 0.15]; }
  function spawn(T, kind, init) { const W = G.LW, Hh = G.LH, z = rnd(0.55, 1.35); return { T, kind: T.kind, name: kind, z, x: rnd(-20, W + 20), y: init ? rnd(-20, Hh + 20) : (T.vy[1] > 0 ? rnd(-30, -6) : T.vy[1] < 0 ? Hh + rnd(6, 30) : rnd(0, Hh)),
      vx: rnd(T.vx[0], T.vx[1]) * z, vy: rnd(T.vy[0], T.vy[1]) * z, s: rnd(T.s[0], T.s[1]) * z, ph: rnd(0, 6.28), rot: rnd(0, 6.28), col: T.cols ? T.cols[(Math.random() * T.cols.length) | 0] : null, kx: 0, ky: 0 }; }
  function setup(id) { AX.sid = id; const c = confOf(id); AX.conf = c; AX.fog = c[1]; AX.list = []; const k = G.FXK || 1;
    for (const name of c[0]) { const T = P[name]; if (!T) continue; const n = Math.round(T.n * k); for (let i = 0; i < n; i++) AX.list.push(spawn(T, name, true)); } }
  let lcx = null, lcy = null;
  function step() { const id = SC.id; if (id !== AX.sid) { setup(id); lcx = null; } const W = G.LW, Hh = G.LH, Z = SC.view().Z, cx = SC.cam.x, cy = SC.cam.y;
    const dcx = lcx === null ? 0 : (cx - lcx) * Z, dcy = lcy === null ? 0 : (cy - lcy) * Z; lcx = cx; lcy = cy;
    for (let i = 0; i < AX.list.length; i++) { const p = AX.list[i], T = p.T; p.ph += 0.03;
      const sway = p.kind === 'leaf' ? Math.sin(p.ph * 1.6) * 0.5 : p.kind === 'silk' ? Math.sin(p.ph) * 0.2 : 0;
      p.x += p.vx + sway + p.kx - dcx * p.z * 0.9; p.y += p.vy + p.ky - dcy * p.z * 0.9; p.kx *= 0.9; p.ky *= 0.9; p.rot += p.kind === 'leaf' ? 0.04 + Math.abs(p.kx) * 0.05 : 0;
      if (p.x < -40 || p.x > W + 40 || p.y < -40 || p.y > Hh + 40) { const n = spawn(T, p.kind, false); if (p.x < -40 && T.vx[0] < 0) { n.x = W + rnd(5, 30); n.y = rnd(0, Hh); } else if (p.x > W + 40) { n.x = -rnd(5, 30); n.y = rnd(0, Hh); } AX.list[i] = n; } } }
  /* 打擊吹開：(x,y)＝畫面座標，pow 1＝一般重擊 */
  AX.push = function (x, y, pow) { if (!AX.on) return; const R = 90 + pow * 50; for (const p of AX.list) { const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy); if (d > R || d < 1) continue; const f = (1 - d / R) * pow * 5 * p.z; p.kx += dx / d * f; p.ky += dy / d * f * 0.7 - f * 0.25; } };
  /* ---------- 畫 ---------- */
  const GL = {}; function glow(col) { if (GL[col]) return GL[col]; const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, `rgba(${col},1)`); gr.addColorStop(0.35, `rgba(${col},.5)`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return (GL[col] = c); }
  let FXA = null, FOGT = null; (function ld() { if (!G.ASSET || !G.ASSET.img) return setTimeout(ld, 120); G.ASSET.img('ink_fx', 'a/ui/ink_fx.webp').then(im => { FXA = im; }).catch(() => {}); })();
  function fogTex() { if (FOGT || !FXA) return FOGT; const c = document.createElement('canvas'); c.width = 179; c.height = 69; const g = c.getContext('2d'); g.drawImage(FXA, 129, 335, 179, 69, 0, 0, 179, 69); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#f2efe8'; g.fillRect(0, 0, 179, 69); return (FOGT = c); }
  const FOG = Array.from({ length: 5 }, (_, i) => ({ x: i / 5, y: 0.84 + (i % 2) * 0.06, w: 0.55 + (i % 3) * 0.2, sp: 0.00045 + (i % 3) * 0.00025, fx: i % 2 }));
  function draw() { const ctx = G.ctx, W = G.LW, Hh = G.LH, t = G.t;
    ctx.save();
    for (const p of AX.list) { const T = p.T, k = p.kind;
      if (k === 'leaf') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, 0.4 + 0.6 * Math.abs(Math.sin(p.ph * 1.3))); ctx.globalAlpha = 0.85; ctx.fillStyle = p.col; ctx.beginPath(); ctx.moveTo(0, -p.s); ctx.quadraticCurveTo(p.s * 0.8, -p.s * 0.2, 0, p.s); ctx.quadraticCurveTo(-p.s * 0.8, -p.s * 0.2, 0, -p.s); ctx.fill(); ctx.restore(); }
      else if (k === 'rain') { ctx.globalAlpha = 0.32 * p.z; ctx.strokeStyle = '#dfe8f2'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.vx * 1.6, p.y + p.s); ctx.stroke(); }
      else if (k === 'silk') { ctx.globalAlpha = 0.35; ctx.strokeStyle = '#efe9dc'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.quadraticCurveTo(p.x + p.s * 0.5, p.y + Math.sin(p.ph) * 6, p.x + p.s, p.y + p.s * 0.3); ctx.stroke(); }
      else if (k === 'dot') { ctx.globalAlpha = (T.a || 0.6) * (0.6 + 0.4 * p.z); ctx.fillStyle = `rgb(${T.col})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 6.283); ctx.fill(); } }
    ctx.globalCompositeOperation = 'lighter';
    for (const p of AX.list) { if (p.kind !== 'glow') continue; const T = p.T; let a = T.a || 0.7; if (T.flick) a *= 0.6 + 0.4 * Math.sin(p.ph * 5); if (T.blink) a *= Math.max(0, Math.sin(p.ph * 1.7)); const s = p.s * 5; ctx.globalAlpha = cl(a, 0, 1); ctx.drawImage(glow(T.col), p.x - s / 2, p.y - s / 2, s, s); }
    ctx.restore();
    /* 雨：地上的小水花 */
    if (AX.conf && AX.conf[0].includes('rain')) { ctx.save(); ctx.strokeStyle = 'rgba(220,232,245,.35)'; ctx.lineWidth = 1; for (let i = 0; i < 8; i++) { const ph = ((t * 0.07 + i * 0.37) % 1), x = ((i * 0.618 + Math.floor(t * 0.07 + i * 0.37) * 0.31) % 1) * W, y = Hh * (0.55 + ((i * 0.27) % 0.4)); ctx.globalAlpha = 1 - ph; ctx.beginPath(); ctx.ellipse(x, y, 2 + ph * 8, (2 + ph * 8) * 0.3, 0, 0, 6.283); ctx.stroke(); } ctx.restore(); }
    /* 前景霧帶 */
    const F = fogTex(); if (F && AX.fog > 0.01) { ctx.save(); for (const m of FOG) { const w = W * m.w, x = ((m.x - t * m.sp) % 1 + 1) % 1 * (W + w) - w / 2, y = Hh * m.y + Math.sin(t * 0.01 + m.x * 9) * 4; ctx.globalAlpha = AX.fog * 0.7; ctx.save(); ctx.translate(x, y); if (m.fx) ctx.scale(-1, 1); ctx.drawImage(F, -w / 2, -w * 0.16, w, w * 0.32); ctx.restore(); } ctx.restore(); } }
  /* 掛點：世界畫完（SC.end 前），換成畫面座標來畫 */
  (function hk() { if (!SC.end || !G.UI || !G.UI.step) return setTimeout(hk, 60);
    const e0 = SC.end; SC.end = function () { if (AX.on && G.mode === 'play' && SC.id) { const ctx = G.ctx; ctx.save(); ctx.setTransform(G.cv.width / G.LW, 0, 0, G.cv.height / G.LH, 0, 0); try { draw(); } catch (x) { if (!AX.err) { AX.err = 1; console.warn('ambient', x); } } ctx.restore(); } return e0.apply(this, arguments); };
    const s0 = G.UI.step; G.UI.step = function () { const r = s0.apply(this, arguments); if (AX.on && G.mode === 'play' && SC.id && !G.MENU.open) try { step(); } catch (x) {} return r; }; })();
})();
