/* ==========================================================================
 * 檔案    : js/215_ambient.js
 * 版本    : r3.870.0  (2026-12-30)　日夜輪替 20 分鐘一輪；人物邊緣光與腳底陰影；雲影與陽光光束；對話時名牌收起、旁人稍暗；秘傳的月亮太陽不再灰掉、換手繪滿月；室內不起霧
 * 舊版    : r3.869.0  (2026-12-30)　打烊的店收掉名牌；屋前燈光不再忽然變暗；一個人一道影子、光從背景照過來；說話與大招換焦點；霧有前後
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.697.1  (2026-12-12)　開機時選單還沒建好會報錯（偶發）→ 先確認選單存在
 * 舊版    : r3.639.0  (2026-12-10)　效能：戰鬥共用圖集與圖示／狀態圖集進地圖先載並常駐；預警層、地面層只裁有畫範圍上傳；霧帶每 3 格重畫
 * 舊版    : r3.352.0  (2026-12-01)　WebGL 第二步：雨絲／塵點／水滴改小貼圖（天候全部走 WebGL）、水墨連擊字改畫在 WebGL 層、WebGL 開啟時自動畫質門檻放寬（30ms 持續 2.5 秒才降）、手機開局全開（不支援 WebGL 才從 1 級起）
 * 說明    : 1. 造型（開場先畫成小圖快取，之後每格只貼圖）：
 *              落葉 4 種葉形×4 色（有葉脈、亮邊）、紅葉 5 裂／7 裂×4 色、落灰 6 種碎片（部分帶餘燼紅邊）、
 *              雪 3 種（細點、柔光圓、六角小晶）、鬼火 3 色火焰（白芯漸層）、光點／火星／螢火各自的光暈。
 *           2. 動態（每顆隨機一種）：
 *              落葉／紅葉：翻飛（左右翻面）、螺旋、滑翔（鐘擺式左右盪、盪到頂會往上抬）、翻滾（轉得快、落得快）。
 *              火星：迸射（快、拖尾線）、飄浮（慢、閃爍）、灰燼（小點，由橘轉紅轉暗）；帶亂流。
 *              細雨：遠中近三層（遠細淡快、近長粗）＋地面水花圈與彈起的小水珠。
 *              鬼火：上下浮動、火焰伸縮，旁邊繞一顆小火星。螢火：自由游走，3 種閃法（慢呼吸、兩下快閃、常亮），帶短尾跡。
 *              浪沫：小水珠拋物線，每 3～6 秒從下緣噴起一陣。光點：慢慢漂，偶爾十字閃光。飄絲：長絲緩緩飄，光點沿絲移動。
 *           3. 陣風：每 9～16 秒一次（1.5 秒加強、維持 2 秒、慢慢停），葉子、雪、灰、雨、浪沫跟著被吹斜，火星、鬼火只受一點影響。
 *           4. 景深：前中後三層（遠小淡慢、近大快）；鏡頭移動時近的動得多（視差）；打擊（214_juice）會把附近粒子吹開。
 *           5. 前景霧帶：畫面下緣飄過淡霧，濃度依地圖。
 *           6. 設定頁「畫面」→「天候效果」：關／少／標準／多（存檔 D.amb，預設標準）；數量再乘上畫質（低 0.35／中 0.6／高 1）。
 * 依賴    : 02_scene（SC.end、cam、view）、01_assets（ink_fx 圖）、214_juice（AMBX.push）、16_growth（設定頁）
 * ========================================================================== */
(function () {
  'use strict';
  const SC = G.SC, rnd = (a, b) => a + Math.random() * (b - a), pick = L => L[(Math.random() * L.length) | 0], cl = (v, a, b) => v < a ? a : v > b ? b : v;
  const AX = G.AMBX = { on: true, list: [], fog: 0, sid: null, conf: null, wind: 0, gust: null };
  const lvl = () => { const D = G.SAVE && G.SAVE.data; const v = D && D.amb !== undefined ? D.amb : 2; return [0, 0.5, 1, 1.5][v] || 0; };
  /* ---------- 造型：先畫成小圖 ---------- */
  const mk = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, f = v => cl(Math.round(v * k), 0, 255); return `rgb(${f(r)},${f(g)},${f(b)})`; };
  const LEAFC = ['#7d8c3c', '#a58a34', '#b9783a', '#6c7d3a'], MAPLEC = ['#c8452a', '#dc7a2e', '#a8301f', '#e2a23a'];
  function leafPath(g, kind, s) { g.beginPath();
    if (kind === 0) { g.moveTo(0, -s); g.quadraticCurveTo(s * 0.75, -s * 0.2, 0, s); g.quadraticCurveTo(-s * 0.75, -s * 0.2, 0, -s); }   /* 橢圓葉 */
    else if (kind === 1) { g.moveTo(0, -s * 1.25); g.quadraticCurveTo(s * 0.42, 0, 0, s * 1.1); g.quadraticCurveTo(-s * 0.42, 0, 0, -s * 1.25); }   /* 柳葉 */
    else if (kind === 2) { g.moveTo(0, -s * 0.85); g.bezierCurveTo(s * 1.05, -s * 0.7, s * 0.8, s * 0.7, 0, s); g.bezierCurveTo(-s * 0.8, s * 0.7, -s * 1.05, -s * 0.7, 0, -s * 0.85); }   /* 圓葉 */
    else { g.moveTo(0, -s * 1.1); g.quadraticCurveTo(s * 0.9, -s * 0.6, s * 0.35, s * 0.3); g.lineTo(0, s); g.lineTo(-s * 0.35, s * 0.3); g.quadraticCurveTo(-s * 0.9, -s * 0.6, 0, -s * 1.1); }   /* 尖葉 */
    g.closePath(); }
  function maplePath(g, lobes, s) { g.beginPath(); const N = lobes * 2; for (let i = 0; i <= N; i++) { const a = -Math.PI / 2 + i / N * Math.PI * 2 * (lobes === 5 ? 0.86 : 0.9) - (lobes === 5 ? 0.43 : 0.28) * Math.PI, r = i % 2 ? s * 0.42 : s * (i === lobes ? 1 : 0.82 + 0.1 * Math.cos(i)); const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.lineTo(0, s * 0.2); g.closePath(); }
  const SPR = {};
  function sprites() { if (SPR.ok) return SPR; SPR.ok = 1;
    SPR.leaf = []; for (let k = 0; k < 4; k++) for (const c of LEAFC) SPR.leaf.push(mk(28, 34, (g, w, h) => { g.translate(w / 2, h / 2); const s = 12; leafPath(g, k, s); const gr = g.createLinearGradient(-s, -s, s, s); gr.addColorStop(0, shade(c, 1.18)); gr.addColorStop(1, shade(c, 0.78)); g.fillStyle = gr; g.fill();
      g.strokeStyle = shade(c, 0.55); g.lineWidth = 0.9; g.beginPath(); g.moveTo(0, -s * 0.9); g.lineTo(0, s * 1.15); for (const t of [-0.4, 0, 0.4]) { g.moveTo(0, t * s); g.lineTo(s * 0.38, t * s - s * 0.28); g.moveTo(0, t * s); g.lineTo(-s * 0.38, t * s - s * 0.28); } g.stroke();
      leafPath(g, k, s); g.strokeStyle = 'rgba(255,240,200,.25)'; g.lineWidth = 0.8; g.stroke(); }));
    SPR.maple = []; for (const lob of [5, 7]) for (const c of MAPLEC) SPR.maple.push(mk(34, 34, (g, w, h) => { g.translate(w / 2, h / 2 + 1); const s = 14; maplePath(g, lob, s); const gr = g.createRadialGradient(0, 2, 1, 0, 0, s); gr.addColorStop(0, shade(c, 1.2)); gr.addColorStop(1, shade(c, 0.8)); g.fillStyle = gr; g.fill();
      g.strokeStyle = shade(c, 0.6); g.lineWidth = 0.8; g.beginPath(); for (let i = 0; i < lob; i++) { const a = -Math.PI / 2 + (i - (lob - 1) / 2) * (lob === 5 ? 0.62 : 0.45); g.moveTo(0, s * 0.15); g.lineTo(Math.cos(a) * s * 0.75, Math.sin(a) * s * 0.75); } g.moveTo(0, s * 0.15); g.lineTo(0, s * 0.95); g.stroke(); }));
    SPR.ash = []; for (let i = 0; i < 6; i++) SPR.ash.push(mk(14, 14, (g, w, h) => { g.translate(w / 2, h / 2); const n = 5 + (i % 3); g.beginPath(); for (let k = 0; k < n; k++) { const a = k / n * 6.283, r = 3 + ((i * 7 + k * 3) % 4); k ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.8) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r * 0.8); } g.closePath();
      g.fillStyle = ['#6e6864', '#857e78', '#5a5450', '#9a928a', '#4c4642', '#7a726c'][i]; g.fill(); if (i % 3 === 0) { g.strokeStyle = 'rgba(255,120,50,.85)'; g.lineWidth = 0.9; g.stroke(); } }));
    SPR.snow = [mk(8, 8, (g) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(4, 4, 2.2, 0, 6.283); g.fill(); }),
      mk(24, 24, (g) => { const gr = g.createRadialGradient(12, 12, 0, 12, 12, 12); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(0.5, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 24, 24); }),
      mk(16, 16, (g) => { g.translate(8, 8); g.strokeStyle = '#fff'; g.lineWidth = 1.1; g.lineCap = 'round'; for (let k = 0; k < 6; k++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -6); g.moveTo(0, -3.5); g.lineTo(2, -5); g.moveTo(0, -3.5); g.lineTo(-2, -5); g.stroke(); } })];
    SPR.flame = ['130,190,255', '120,235,210', '190,140,255'].map(col => mk(26, 44, (g, w, h) => { const gr = g.createRadialGradient(13, 30, 1, 13, 26, 18); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, `rgba(${col},.95)`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr;
      g.beginPath(); g.moveTo(13, 2); g.bezierCurveTo(19, 16, 24, 26, 13, 42); g.bezierCurveTo(2, 26, 7, 16, 13, 2); g.fill(); }));
    return SPR; }
  AX.sprites = sprites;   /* r3.337.0 給首頁借用葉片造型 */
  AX.glow = (col) => glow(col);
  /* r3.352.0：雨絲、塵點、水滴改用小貼圖（WebGL 層可以批次畫；原本每顆都是一次路徑描線／填色） */
  const DOTC = {}, dot = col => DOTC[col] || (DOTC[col] = mk(16, 16, g => { g.fillStyle = `rgb(${col})`; g.beginPath(); g.arc(8, 8, 7.5, 0, 6.283); g.fill(); }));
  const STK = mk(4, 32, g => { g.fillStyle = '#dfe8f2'; g.fillRect(0, 0, 4, 32); });
  const GL = {}; function glow(col) { if (GL[col]) return GL[col]; return (GL[col] = mk(32, 32, (g) => { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, `rgba(${col},1)`); gr.addColorStop(0.3, `rgba(${col},.55)`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); })); }
  /* ---------- 效果種類：每種一個產生器＋一個每格更新＋一個畫法 ---------- */
  const W = () => G.LW, Hh = () => G.LH;
  const edgeSpawn = (p, fall) => { if (fall) { p.x = rnd(-20, W() + 60); p.y = rnd(-40, -8); } else { p.x = rnd(-10, W() + 10); p.y = Hh() + rnd(6, 30); } };
  const E = {
    leaf: { n: 16, wind: 1, make(p, init, maple) { const S = sprites(); p.img = pick(maple ? S.maple : S.leaf); p.mode = pick(['flutter', 'flutter', 'spiral', 'glide', 'tumble']); p.s = rnd(0.55, 0.95) * (0.55 + p.z * 0.45); p.vy = rnd(0.35, 0.7) * p.z; p.vx = rnd(-0.5, -0.15) * p.z; p.rot = rnd(0, 6.28); p.fs = rnd(1.2, 2.6); p.amp = rnd(14, 34);
        if (p.mode === 'tumble') { p.vy *= 1.6; p.fs *= 1.8; } if (p.mode === 'glide') { p.vy *= 0.6; } if (!init) edgeSpawn(p, true); },
      step(p, wd) { p.ph += 0.016 * p.fs; let dx = p.vx + wd * p.z, dy = p.vy;
        if (p.mode === 'flutter') { dx += Math.sin(p.ph * 2) * 0.6; p.rot += 0.02; }
        else if (p.mode === 'spiral') { dx += Math.cos(p.ph * 3) * 1.1; dy += Math.sin(p.ph * 3) * 0.3; p.rot += 0.05; }
        else if (p.mode === 'glide') { const sw = Math.sin(p.ph * 1.4); dx += sw * 1.4; dy *= 0.5 + 1.2 * Math.abs(Math.cos(p.ph * 1.4)); p.rot = sw * 0.9 + 1.57; }
        else { p.rot += 0.16; dx += Math.sin(p.ph * 4) * 0.3; }
        p.x += dx; p.y += dy; return p.y > Hh() + 40 || p.x < -60; },
      draw(c, p) { const sx = p.mode === 'glide' ? 1 : Math.cos(p.ph * (p.mode === 'tumble' ? 5 : 2.4)); c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.scale(p.s * (0.25 + 0.75 * Math.abs(sx)), p.s); c.globalAlpha = (0.55 + 0.4 * Math.min(1, p.z)) * (sx < 0 ? 0.82 : 1);   /* 翻到背面暗一點 */ c.drawImage(p.img, -p.img.width / 2, -p.img.height / 2); c.restore(); } },
    mote: { n: 16, wind: 0.15, make(p, init) { p.s = rnd(2, 4.5) * (0.6 + p.z * 0.5); p.vx = rnd(-0.12, 0.12); p.vy = rnd(-0.16, -0.04); p.col = pick(['255,236,180', '255,246,214', '255,220,150']); p.tw = Math.random() < 0.3; if (!init) edgeSpawn(p, false); },
      step(p, wd) { p.ph += 0.02; p.x += p.vx + Math.sin(p.ph * 1.3) * 0.15 + wd * 0.15; p.y += p.vy + Math.cos(p.ph) * 0.08; return p.y < -30; },
      draw(c, p) { const a = 0.35 + 0.35 * Math.sin(p.ph * 2.2), s = p.s * 5; c.globalAlpha = a * (0.5 + p.z * 0.4); c.drawImage(glow(p.col), p.x - s / 2, p.y - s / 2, s, s);
        if (p.tw && Math.sin(p.ph * 3) > 0.96) { c.globalAlpha = 0.7; c.strokeStyle = 'rgba(255,248,220,.9)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(p.x - s * 0.6, p.y); c.lineTo(p.x + s * 0.6, p.y); c.moveTo(p.x, p.y - s * 0.6); c.lineTo(p.x, p.y + s * 0.6); c.stroke(); } }, add: 1 },
    ember: { n: 36, wind: 0.3, make(p, init) { p.t2 = pick(['spark', 'float', 'float', 'cinder', 'cinder']); p.life = p.t2 === 'spark' ? rnd(40, 80) : rnd(160, 320); p.age = init ? rnd(0, p.life) : 0; p.s = p.t2 === 'spark' ? rnd(1.4, 2.4) : p.t2 === 'float' ? rnd(3, 5.5) : rnd(1.4, 2.4);
        p.vx = rnd(-0.3, 0.25); p.vy = p.t2 === 'spark' ? rnd(-3, -1.6) : rnd(-0.8, -0.3); p.x = rnd(-10, W() + 10); p.y = init ? rnd(0, Hh()) : rnd(Hh() * 0.3, Hh() + 20); },   /* 重生在畫面下 2／3，不會全擠在底部 */
      step(p, wd) { p.age++; p.ph += 0.05; p.vx += Math.sin(p.ph * 2 + p.y * 0.02) * 0.03; p.x += p.vx + wd * 0.3; p.y += p.vy * p.z; if (p.t2 === 'spark') p.vy *= 0.985; return p.age > p.life || p.y < -20; },
      draw(c, p) { const q = p.age / p.life, a = (q < 0.1 ? q / 0.1 : 1 - Math.max(0, q - 0.6) / 0.4), col = q < 0.4 ? '255,190,90' : q < 0.75 ? '255,120,50' : '200,60,30';
        if (p.t2 === 'spark') { c.globalAlpha = a; c.strokeStyle = `rgba(${col},1)`; c.lineWidth = p.s; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 4, p.y - p.vy * 4); c.stroke(); }
        else { const f = p.t2 === 'float' ? 0.65 + 0.35 * Math.sin(p.ph * 6) : 1, s = p.s * (p.t2 === 'float' ? 5 : 3); c.globalAlpha = a * f; c.drawImage(glow(col), p.x - s / 2, p.y - s / 2, s, s); } }, add: 1, respawn: 1 },
    rain: { n: 110, wind: 1.5, make(p, init) { p.lay = p.z < 0.8 ? 0 : p.z < 1.15 ? 1 : 2; p.len = [7, 12, 18][p.lay] * rnd(0.8, 1.2); p.vy = [9, 11, 14][p.lay] * rnd(0.9, 1.1); p.vx = -1.6; p.a = [0.18, 0.28, 0.38][p.lay]; p.w = [0.6, 0.9, 1.3][p.lay]; if (AX.heavy) { p.a *= 2; p.w *= 1.4; p.len *= 1.4; }   /* r3.846.0：heavy＝劇情裡的大雨（340 石舟齋） */ p.x = rnd(-20, W() + 80); p.y = init ? rnd(-20, Hh()) : rnd(-60, -10); },
      step(p, wd) { p.x += p.vx + wd * 1.5; p.y += p.vy; if (p.y > Hh() * (0.45 + p.lay * 0.22) + 40 && Math.random() < 0.05 && p.lay > 0) splash(p.x, p.y); return p.y > Hh() + 20; },
      draw(c, p, wd) { const dx = (p.vx + wd * 1.5) / p.vy * p.len; c.globalAlpha = p.a; c.save(); c.translate(p.x, p.y); c.rotate(-Math.atan2(dx, p.len)); c.drawImage(STK, -p.w / 2, 0, p.w, Math.hypot(dx, p.len)); c.restore(); } },
    silk: { n: 9, wind: 0.6, make(p, init) { p.len = rnd(26, 60); p.vx = rnd(-0.3, 0.1); p.vy = rnd(-0.06, 0.1); p.g = rnd(0, 1); if (!init) { p.x = W() + 20; p.y = rnd(0, Hh()); } },
      step(p, wd) { p.ph += 0.02; p.g = (p.g + 0.006) % 1; p.x += p.vx + wd * 0.6; p.y += p.vy + Math.sin(p.ph) * 0.15; return p.x < -80; },
      draw(c, p) { const x1 = p.x + p.len, y1 = p.y + p.len * 0.25, cx = p.x + p.len * 0.5, cy = p.y + Math.sin(p.ph) * 8; c.globalAlpha = 0.32; c.strokeStyle = '#efe9dc'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(p.x, p.y); c.quadraticCurveTo(cx, cy, x1, y1); c.stroke();
        const t = p.g, gx = (1 - t) * (1 - t) * p.x + 2 * (1 - t) * t * cx + t * t * x1, gy = (1 - t) * (1 - t) * p.y + 2 * (1 - t) * t * cy + t * t * y1; c.globalAlpha = 0.8; c.drawImage(glow('255,250,235'), gx - 4, gy - 4, 8, 8); } },
    dust: { n: 20, wind: 0.4, make(p, init) { p.s = rnd(0.8, 2) * p.z; p.vx = rnd(-0.18, 0.18); p.vy = rnd(-0.06, 0.06); p.col = pick(['228,214,186', '210,196,170', '240,230,210']); if (!init) { p.x = rnd(0, W()); p.y = rnd(0, Hh()); p.fade = 0; } },
      step(p, wd) { p.ph += 0.01; p.vx += rnd(-0.01, 0.01); p.vy += rnd(-0.01, 0.01); p.vx = cl(p.vx, -0.25, 0.25); p.vy = cl(p.vy, -0.12, 0.12); p.x += p.vx + wd * 0.4; p.y += p.vy; p.fade = Math.min(1, (p.fade === undefined ? 1 : p.fade) + 0.01); return p.x < -20 || p.x > W() + 20 || p.y < -20 || p.y > Hh() + 20; },
      draw(c, p) { c.globalAlpha = 0.45 * (p.fade === undefined ? 1 : p.fade) * (0.6 + 0.4 * Math.sin(p.ph * 3)); c.drawImage(dot(p.col), p.x - p.s, p.y - p.s, p.s * 2, p.s * 2); } },
    spray: { n: 18, wind: 1, make(p, init) { p.t2 = Math.random() < 0.7 ? 'drop' : 'puff'; p.s = p.t2 === 'drop' ? rnd(1, 2.4) * p.z : rnd(18, 34); p.vx = rnd(-0.9, -0.3); p.vy = p.t2 === 'drop' ? rnd(-0.2, 0.1) : rnd(-0.1, 0); p.life = rnd(200, 400); p.age = init ? rnd(0, p.life) : 0; p.x = rnd(0, W() + 40); p.y = rnd(Hh() * 0.3, Hh()); },
      step(p, wd) { p.age++; p.ph += 0.02; if (p.g) p.vy += 0.12; p.x += p.vx + wd; p.y += p.vy; return p.age > p.life || p.y > Hh() + 20; },
      draw(c, p) { const q = p.age / p.life, a = Math.min(1, q * 8) * (1 - q); if (p.t2 === 'drop') { c.globalAlpha = 0.65 * a; c.drawImage(dot('238,246,255'), p.x - p.s, p.y - p.s, p.s * 2, p.s * 2); } else { c.globalAlpha = 0.18 * a; c.drawImage(glow('236,244,250'), p.x - p.s, p.y - p.s * 0.6, p.s * 2, p.s * 1.2); } }, respawn: 1 },
    wisp: { n: 9, wind: 0.15, make(p, init) { const S = sprites(); p.ci = (Math.random() * 3) | 0; p.img = S.flame[p.ci]; p.s = rnd(0.45, 0.85) * (0.6 + p.z * 0.5); p.vx = rnd(-0.2, 0.2); p.vy = rnd(-0.3, -0.1); p.bob = rnd(10, 22); p.y0 = init ? rnd(0, Hh()) : Hh() + 30; p.y = p.y0; p.orb = rnd(0, 6.28); if (!init) p.x = rnd(0, W()); },
      step(p, wd) { p.ph += 0.03; p.orb += 0.07; p.x += p.vx + Math.sin(p.ph * 0.7) * 0.25 + wd * 0.15; p.y0 += p.vy; p.y = p.y0 + Math.sin(p.ph) * p.bob * 0.3; return p.y0 < -50; },
      draw(c, p) { const k = 1 + 0.12 * Math.sin(p.ph * 4), w = p.img.width * p.s, h = p.img.height * p.s * k; c.globalAlpha = 0.75 * (0.6 + p.z * 0.35); c.drawImage(p.img, p.x - w / 2, p.y - h * 0.7, w, h);
        const ox = Math.cos(p.orb) * w * 0.9, oy = Math.sin(p.orb) * w * 0.4; c.globalAlpha = 0.8; c.drawImage(glow(['150,200,255', '150,240,220', '200,160,255'][p.ci]), p.x + ox - 4, p.y + oy - 4, 8, 8); }, add: 1 },
    ash: { n: 26, wind: 1, make(p, init) { const S = sprites(); p.img = pick(S.ash); p.s = rnd(0.6, 1.2) * (0.5 + p.z * 0.5); p.vx = rnd(-0.3, 0.1); p.vy = rnd(0.2, 0.55) * p.z; p.rs = rnd(-0.06, 0.06); if (!init) edgeSpawn(p, true); },
      step(p, wd) { p.ph += 0.02; p.rot = (p.rot || 0) + p.rs; p.x += p.vx + Math.sin(p.ph * 1.6) * 0.3 + wd * p.z; p.y += p.vy; return p.y > Hh() + 20 || p.x < -40; },
      draw(c, p) { c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.scale(p.s, p.s * (0.5 + 0.5 * Math.abs(Math.cos(p.ph * 2)))); c.globalAlpha = 0.7 * (0.5 + p.z * 0.4); c.drawImage(p.img, -7, -7); c.restore(); } },
    snow: { n: 40, wind: 1, make(p, init) { const S = sprites(); p.k2 = p.z > 1.3 ? 1 : p.z > 1.05 && Math.random() < 0.3 ? 2 : 0; p.img = S.snow[p.k2]; p.s = p.k2 === 1 ? rnd(0.8, 1.3) : p.k2 === 2 ? rnd(0.6, 0.9) : rnd(0.5, 1) * p.z; p.vy = rnd(0.35, 0.8) * p.z; p.vx = rnd(-0.4, 0); p.sw = rnd(0.3, 0.9); if (!init) edgeSpawn(p, true); },
      step(p, wd) { p.ph += 0.02; p.x += p.vx + Math.sin(p.ph * 1.2) * p.sw + wd * p.z; p.y += p.vy; return p.y > Hh() + 20 || p.x < -40; },
      draw(c, p) { const w = p.img.width * p.s; c.globalAlpha = p.k2 === 1 ? 0.35 : 0.85; if (p.k2 === 2) { c.save(); c.translate(p.x, p.y); c.rotate(p.ph); c.drawImage(p.img, -w / 2, -w / 2, w, w); c.restore(); } else c.drawImage(p.img, p.x - w / 2, p.y - w / 2, w, w); } },
    fly: { n: 20, wind: 0.1, make(p, init) { p.bl = pick(['breath', 'double', 'steady']); p.hd = rnd(0, 6.28); p.sp = rnd(0.25, 0.55) * p.z; p.tr = []; p.x = rnd(0, W()); p.y = rnd(Hh() * 0.15, Hh() * 0.95); p.col = pick(['200,255,140', '220,255,160', '180,250,120']); p.f = rnd(0.5, 1.3); },
      step(p, wd) { p.ph += 0.016 * p.f; p.hd += Math.sin(p.ph * 1.7) * 0.05 + Math.sin(p.ph * 0.6 + 2) * 0.03; p.x += Math.cos(p.hd) * p.sp + wd * 0.1; p.y += Math.sin(p.hd) * p.sp * 0.6; p.tr.push(p.x, p.y); if (p.tr.length > 8) p.tr.splice(0, 2);
        if (p.x < -20) p.x = W() + 10; if (p.x > W() + 20) p.x = -10; if (p.y < 10 || p.y > Hh() - 10) p.hd = -p.hd; return false; },
      draw(c, p) { const b = p.bl === 'steady' ? 0.8 : p.bl === 'breath' ? Math.max(0, Math.sin(p.ph * 2)) : (Math.sin(p.ph * 2) > 0.7 || Math.sin(p.ph * 2 + 0.9) > 0.85 ? 1 : 0.08); const g = glow(p.col), s = 12 * p.z;
        for (let i = 0; i < p.tr.length; i += 2) { c.globalAlpha = b * 0.12 * (i + 2) / p.tr.length; c.drawImage(g, p.tr[i] - s * 0.3, p.tr[i + 1] - s * 0.3, s * 0.6, s * 0.6); } c.globalAlpha = b; c.drawImage(g, p.x - s / 2, p.y - s / 2, s, s); }, add: 1 } };
  /* 鏡頭前面的浮塵：幾顆又大又糊的光點，慢慢飄過。只在戶外、立體模型感開著時有；打鬥時收掉。白天暖色、晚上偏藍 */
  E.near = { n: 5, wind: 0.5, make(p, init) { p.z = rnd(1.9, 2.6); p.s = rnd(38, 92); p.x = rnd(-40, W() + 40); p.y = rnd(Hh() * 0.18, Hh() * 0.98); p.vx = rnd(-0.22, 0.1); p.vy = rnd(-0.12, 0.05); p.a = rnd(0.05, 0.1); if (!init) p.fd = 0; else p.fd = 60; },
    step(p, wd) { p.ph += 0.008; p.fd++; p.x += p.vx + wd * p.z * 0.4; p.y += p.vy + Math.sin(p.ph) * 0.08; return p.y < -60 || p.y > Hh() + 60; },
    draw(c, p) { const R = G.GLR && G.GLR.hd; if (!R || !R.on || !(R.pl > 0) || !(AX.calm > 0.02)) return; const n = R.ntk || 0; c.globalAlpha = p.a * AX.calm * Math.min(1, p.fd / 60) * (0.7 + 0.3 * Math.sin(p.ph * 1.7)) * (1 - 0.35 * n); c.drawImage(glow(n > 0.5 ? '150,182,235' : '255,232,190'), p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); }, add: 1 };
  AX.calm = 1;
  AX.E = E;   /* r3.338.0 217_mapfx 加 petal */
  E.maple = Object.assign({}, E.leaf, { n: 20, make(p, init) { E.leaf.make(p, init, true); } });
  /* 地圖設定（同 r3.329.0） */
  const CH = { 1: [['leaf', 'mote'], 0.22], 2: [['leaf', 'dust'], 0.2], 3: [['leaf', 'mote'], 0.25], 4: [['dust', 'leaf'], 0.2], 5: [['ember'], 0.18], 6: [['mote'], 0.5], 7: [['rain'], 0.32],
    8: [['maple'], 0.22], 9: [['silk', 'dust'], 0.3], 10: [['spray'], 0.42], 11: [['wisp', 'ash'], 0.45], 12: [['ash', 'ember'], 0.3] };
  const MAP = { hub_shrine: [['leaf', 'mote'], 0.18], hub_city: [['dust'], 0.12], hub_mountain: [['leaf', 'mote'], 0.3], D_TRAIN: [['leaf'], 0.2], T_yokai: [['fly', 'mote'], 0.2],
    WAR_MOMIJI: [['maple', 'ember'], 0.25], WAR_MOON: [['fly'], 0.35], BG_R11_IZ01: [['wisp', 'ash'], 0.5], R07_OSAKABE_TRIAL: [['rain'], 0.35] };
  const PRE = [[/^D_EZO/, [['snow'], 0.35]], [/^D_FUJI/, [['ash', 'ember'], 0.3]], [/^D_IZUMO/, [['wisp', 'mote'], 0.45]], [/^D_SKY/, [['mote'], 0.55]], [/^Q_night/, [['fly'], 0.3]], [/coast|reef/, [['spray'], 0.4]],
    [/^Q_(mountain|road|field)/, [['leaf', 'mote'], 0.22]], [/^Q_post/, [['dust', 'leaf'], 0.18]], [/^T_/, [['leaf'], 0.12]], [/^A_/, [['mote', 'wisp'], 0.35]]];
  function confOf(id) { if (MAP[id]) return MAP[id]; for (const [re, c] of PRE) if (re.test(id)) return c; const m = G.WORLD && G.WORLD.meta && G.WORLD.meta[id], ch = (m && m.ch) || (/^W_R(\d\d)/.exec(id) || [])[1]; return CH[+ch] || [['dust'], 0.15]; }
  function newP(name, init) { const T = E[name], p = { name, T, z: rnd(0.55, 1.45), ph: rnd(0, 6.28), x: rnd(-20, W() + 20), y: rnd(-20, Hh() + 20), kx: 0, ky: 0 }; T.make(p, init); return p; }
  let lastLv = -1;
  function setup(id) { AX.sid = id; AX.wk = 1; const c = ((AX.pick && AX.pick(id)) || confOf(id)).slice(); if (G.MAPFX && G.MAPFX.indoor && G.MAPFX.indoor(id)) { c[0] = c[0].filter(q => !/leaf|maple|petal/.test(q)); if (!c[0].length) c[0] = ['dust']; c[1] = 0; } AX.conf = c; AX.fog = c[1]; AX.list = []; const k = (G.FXK || 1) * lvl() * (AX.aqK || 1); lastLv = lvl();   /* r3.340.0：自動畫質（217）乘數 */ AX.gust = null; AX.wind = 0; AX.splash = [];
    for (const name of c[0]) { const T = E[name]; if (!T) continue; const n = Math.round(T.n * k); for (let i = 0; i < n; i++) AX.list.push(newP(name, true)); } if (G.MAPFX && G.MAPFX.can && G.MAPFX.can(id) && !c[0].some(q => /rain|snow|ash/.test(q)) && k >= 0.9) for (let i = 0; i < E.near.n; i++) AX.list.push(newP('near', true)); AX.list.sort((a, b) => a.z - b.z); }
  /* 雨的地面水花（圈＋彈起的小水珠） */
  function splash(x, y) { if (AX.splash.length < 24) AX.splash.push({ x, y, t: 0, d: [rnd(-1.2, -0.3), rnd(0.3, 1.2)].map(v => [v, rnd(-2.2, -1.2)]) }); }
  /* 陣風：每 9～16 秒一次 */
  function windStep() { const g = AX.gust; if (!g) { if (Math.random() < (AX.wk || 1) / 700) AX.gust = { t: 0, pow: rnd(1.4, 2.6) * (AX.wk > 1 ? 1.4 : 1) * (Math.random() < 0.5 ? -1 : -0.6) }; AX.wind = AX.wind * 0.98 - (AX.wk > 1 ? 0.012 : 0); return; }
    g.t++; const q = g.t < 90 ? g.t / 90 : g.t < 210 ? 1 : Math.max(0, 1 - (g.t - 210) / 150); AX.wind = g.pow * q; if (g.t > 360) AX.gust = null; }
  let lcx = null, lcy = null;
  function step() { const id = SC.id; if (id !== AX.sid || lvl() !== lastLv) { setup(id); lcx = null; } if (!AX.list.length && !AX.fog) return; { const R = G.GLR && G.GLR.hd; AX.calm += ((R && R.nr ? 0 : 1) - AX.calm) * 0.05; } windStep();
    const Z = SC.view().Z, cx = SC.cam.x, cy = SC.cam.y, dcx = lcx === null ? 0 : (cx - lcx) * Z, dcy = lcy === null ? 0 : (cy - lcy) * Z; lcx = cx; lcy = cy;
    for (let i = 0; i < AX.list.length; i++) { const p = AX.list[i], T = p.T; p.x += p.kx - dcx * p.z * 0.9; p.y += p.ky - dcy * p.z * 0.9; p.kx *= 0.9; p.ky *= 0.9;
      const out = T.step(p, AX.wind * T.wind); if (p.once && out) { AX.list.splice(i--, 1); continue; } if (out || p.x < -90 || p.x > W() + 90 || p.y < -90 || p.y > Hh() + 90) { const n = newP(p.name, false); if (!T.respawn && p.x > W() + 90) { n.x = -rnd(5, 40); n.y = rnd(0, Hh()); } AX.list[i] = n; } }
    for (let i = AX.splash.length - 1; i >= 0; i--) if (++AX.splash[i].t > 18) AX.splash.splice(i, 1);
    /* 浪沫：每 3～6 秒從下緣噴起一陣水珠（拋物線） */
    if (AX.conf[0].includes('spray') && Math.random() < 1 / 270 && AX.list.length < 120) { const bx = rnd(W() * 0.2, W() * 1.05); for (let i = 0; i < 12; i++) { const p = newP('spray', false); Object.assign(p, { t2: 'drop', x: bx + rnd(-30, 30), y: Hh() + 4, vx: rnd(-1.6, 0.4), vy: rnd(-6.5, -3), g: 1, life: rnd(50, 80), age: 0, s: rnd(1.2, 2.6) }); p.T = Object.assign({}, E.spray, { respawn: 0 }); p.once = 1; AX.list.push(p); } } }
  AX.push = function (x, y, pow) { if (!AX.on) return; const R = 90 + pow * 50; for (const p of AX.list) { const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy); if (d > R || d < 1) continue; const f = (1 - d / R) * pow * 5 * p.z; p.kx += dx / d * f; p.ky += dy / d * f * 0.7 - f * 0.25; } };
  /* ---------- 霧 ---------- */
  let FXA = null, FOGT = null; (function ld() { if (!G.ASSET || !G.ASSET.img) return setTimeout(ld, 120); G.ASSET.img('ink_fx', 'a/ui/ink_fx.webp').then(im => { FXA = im; }).catch(() => {}); })();
  let FOGC = null, fogK = 0;
  function fogTex() { if (FOGT || !FXA) return FOGT; return (FOGT = mk(179, 69, g => { g.drawImage(FXA, 129, 335, 179, 69, 0, 0, 179, 69); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#f2efe8'; g.fillRect(0, 0, 179, 69); })); }
  const FOG = Array.from({ length: 5 }, (_, i) => ({ x: i / 5, y: 0.84 + (i % 2) * 0.06, w: 0.55 + (i % 3) * 0.2, sp: 0.00045 + (i % 3) * 0.00025, fx: i % 2 }));
  function draw() { const c = G.ctx, t = G.t; if (lvl() <= 0) return;
    for (const p of AX.list) { if (p.T.add) continue; c.save(); p.T.draw(c, p, AX.wind * p.T.wind); c.restore(); }
    c.save(); c.globalCompositeOperation = 'lighter'; for (const p of AX.list) if (p.T.add) { p.T.draw(c, p, AX.wind * p.T.wind); } c.restore();
    if (AX.splash.length) { c.save(); c.strokeStyle = '#dfe8f2'; c.fillStyle = '#e8f0f8'; c.lineWidth = 0.8; for (const s of AX.splash) { const q = s.t / 18, r = 1.5 + q * 7; c.globalAlpha = 0.5 * (1 - q); c.beginPath(); c.ellipse(s.x, s.y, r, r * 0.3, 0, 0, 6.283); c.stroke();
        for (const [vx, vy] of s.d) { c.beginPath(); c.arc(s.x + vx * s.t, s.y + vy * s.t + 0.12 * s.t * s.t, 0.8, 0, 6.283); c.fill(); } } c.restore(); }
    const F = fogTex(); if (F && AX.fog > 0.01 && AX.fogN !== 0 && !(G.GLR && G.GLR.hd && G.GLR.hd.on && G.GLR.hd.fg)) {   /* 立體模型感開著時，霧有前後，由 219 畫 */   /* r3.340.0：霧帶先疊在 1/3 解析度的小畫布，再一次貼上（原本 5 條各自全尺寸貼，重疊 5 層） */
      const y0 = Math.floor(Hh() * 0.3), fw = Math.ceil(W() / 3), fh = Math.ceil((Hh() - y0) / 3); if (!FOGC) FOGC = document.createElement('canvas'); let fresh = false; if (FOGC.width !== fw || FOGC.height !== fh) { FOGC.width = fw; FOGC.height = fh; fresh = true; }
      if (fresh || (fogK = (fogK + 1) % 3) === 0) { const g = FOGC.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, fw, fh); g.setTransform(1 / 3, 0, 0, 1 / 3, 0, -y0 / 3);   /* r3.639.0：霧帶移動很慢，每 3 格才重疊一次（原本每格重畫＋重新上傳顯示卡） */
      for (const m of AX.fogN ? FOG.slice(0, AX.fogN) : FOG) { const w = W() * m.w, x = ((m.x - t * m.sp) % 1 + 1) % 1 * (W() + w) - w / 2, y = Hh() * m.y + Math.sin(t * 0.01 + m.x * 9) * 4; g.globalAlpha = AX.fog * 0.7; g.save(); g.translate(x, y); if (m.fx) g.scale(-1, 1); g.drawImage(F, -w / 2, -w * 0.16, w, w * 0.32); g.restore(); } }
      c.save(); c.globalAlpha = 1; c.imageSmoothingQuality = 'low'; c.drawImage(FOGC, 0, y0, W(), Hh() - y0); c.restore(); } }   /* 柔邊霧放大用低品質插值就夠（高品質在手機很貴） */
  /* 掛點：世界畫完（SC.end 前），換成畫面座標來畫；每格更新掛在 UI.step */
  (function hk() { if (!SC.end || !G.UI || !G.UI.step) return setTimeout(hk, 60);
    const e0 = SC.end; SC.end = function () { if (AX.on && G.mode === 'play' && SC.id) { const ctx = G.ctx; ctx.save(); ctx.setTransform(G.cv.width / G.LW, 0, 0, G.cv.height / G.LH, 0, 0); try { draw(); } catch (x) { if (!AX.err) { AX.err = 1; console.warn('ambient', x); } } ctx.restore(); } return e0.apply(this, arguments); };
    const s0 = G.UI.step; G.UI.step = function () { const r = s0.apply(this, arguments); if (AX.on && G.mode === 'play' && SC.id && !(G.MENU && G.MENU.open)) try { step(); } catch (x) { if (!AX.err2) { AX.err2 = 1; console.warn('ambient step', x); } } return r; }; })();
})();
