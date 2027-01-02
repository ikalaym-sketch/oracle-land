/* ==========================================================================
 * 神諭之地 — 217_mapfx.js
 * 版本    : r3.891.0  (2027-01-02)　擊飛倒地與擊退煙塵；新招改成聚氣、重招改成停頓，地上紅框拿掉；修妖怪排隊不出手
 * 舊版    : r3.886.0  (2027-01-01)　四種結局與終章結局改成到各地實際演出、夥伴信物八件與晚上的小劇情、介面省電、第一章光柱拿掉、白丸休息一定在神社
 * 舊版    : r3.881.0  (2027-01-01)　圖集改用顯示卡直接讀的壓縮圖（記憶體約一半以下、手機不必解圖），修正換地圖後顯示卡記憶體沒放掉；縮小備份真的縮小畫時才做；弓、鎚追蹤；人物光；任務三波、妖怪依章節；人物不走進牆後、NPC 站位
 * 舊版    : r3.879.0  (2026-12-31)　章節開場、回報、走近的劇情改成點了才說；說話的人到齊才開口；人物光不再自己消失
 * 舊版    : r3.878.0  (2026-12-31)　武士空手跑步換新圖；天候效果照選的數量走；畫質、立體模型感、天候效果移到效能頁
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 說明    : 天氣、粒子、霧、光
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *           1980　215_ambient
 *           1990　217_mapfx
 * ========================================================================== */

/* ■ 215_ambient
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
 *           6. 設定頁「效能」→「天候效果」：關／少／標準／多／超多（存檔 D.amb，預設標準）；數量只聽這個設定（雨、雪在自動降畫質時最多砍到六成；合戰照畫質降）。
 * 依賴    : 02_scene（SC.end、cam、view）、01_assets（ink_fx 圖）、214_juice（AMBX.push）、16_growth（設定頁）
 */
G.MOD(1980, '215_ambient', (function () {
  'use strict';
  const SC = G.SC, rnd = G.FN.rnd, pick = G.FN.pick, cl = G.FN.clamp;
  const AX = G.AMBX = { on: true, list: [], land: [], splash: [], drip: [], tn: null, nt: 0, wet: 0, fogT: 0, fog: 0, sid: null, conf: null, wind: 0, gust: null };
  const lvl = () => { const D = G.SAVE && G.SAVE.data; const v = D && D.amb !== undefined ? D.amb : 2; return [0, 0.5, 1, 1.5, 2.5][v] || 0; };
  /* ---------- 造型：先畫成小圖 ---------- */
  const mk = G.FN.canvas;
  /* ---------- 手繪圖集 a/p/fx_wx.webp ----------
   * 每種 [左上 x, y, 格寬, 格高, 幾格]。葉子、花瓣、灰片的 8 格＝翻一圈（0 正面、2 側面、4 背面、6 側面）；蝴蝶、蜻蜓＝拍一次翅膀；水花、漣漪、螢火蟲、鬼火＝從頭播到尾 */
  const IX = G.DATA['215_ambient'].IX;
  const AT = { im: null, ok: 0 }; (function ld(n) { if (!n) return G.PACK.az('a/p/fx_wx.webp', 'fx_wx').then(m => { AT.im = m; AT.ok = 1; }, () => ld(1));   /* 有壓縮版先用 */ const im = new Image(); im.decoding = 'async'; im.onload = () => { const f = () => { im.__k = 'fx_wx'; AT.im = im; AT.ok = 1; if (G.GLR && G.GLR.warm) G.GLR.warm(im); }; if (im.decode) im.decode().then(f, f); else f(); }; im.onerror = () => { if (n < 4) setTimeout(() => ld(n + 1), 4000); }; im.src = 'a/p/fx_wx.webp?v=' + G.VER; })(0);
  /* 畫一格：k 種類、f 第幾格、中心 x,y、寬 w（高照比例） */
  const pic = (c, k, f, x, y, w, h) => { if (!AT.ok) return; const q = IX[k]; if (h === undefined) h = w * q[3] / q[2]; c.drawImage(AT.im, q[0] + ((f | 0) % q[4]) * q[2], q[1], q[2], q[3], x - w / 2, y - h / 2, w, h); };
  /* 鏡頭前的：交給 219 當前景一起糊（不另外做小圖，免得又要重解原圖） */
  const blur = (c, k, f, x, y, w) => { const R = G.GLR; if (R && R.znear && R.pass) R.znear(); pic(c, k, f, x, y, w); if (R && R.zset && R.pass) R.zset(null); };
  AX.glow = (col) => glow(col); AX.pic = (c, k, f, x, y, w) => { if (!AT.ok || !IX[k]) return false; pic(c, k, f, x, y, w); return true; };   /* 別的特效也能用這張手繪圖（花瓣、葉子…） */
  /* r3.352.0：雨絲、塵點、水滴改用小貼圖（WebGL 層可以批次畫；原本每顆都是一次路徑描線／填色） */
  const DOTC = {}, dot = col => DOTC[col] || (DOTC[col] = mk(16, 16, g => { g.fillStyle = `rgb(${col})`; g.beginPath(); g.arc(8, 8, 7.5, 0, 6.283); g.fill(); }));
  const GL = {}; function glow(col) { if (GL[col]) return GL[col]; return (GL[col] = mk(32, 32, (g) => { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, `rgba(${col},1)`); gr.addColorStop(0.3, `rgba(${col},.55)`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); })); }
  /* ---------- 效果種類：每種一個產生器＋一個每格更新＋一個畫法 ---------- */
  const W = () => G.LW, Hh = () => G.LH;
  const edgeSpawn = (p, fall) => { if (fall) { p.x = rnd(-20, W() + 60); p.y = rnd(-40, -8); } else { p.x = rnd(-10, W() + 10); p.y = Hh() + rnd(6, 30); } };
  /* 每一片從哪一面開始、往哪邊翻、左右有沒有相反都不一樣 */
  /* 同一種葉子有四款（IX 裡名字後面沒數字、1、2、3），每片隨機挑一款；明暗差一成以內、色溫差半成以內 */
  const VARY = k => IX[k + '1'] ? k + ['', '1', '2', '3'][(Math.random() * 4) | 0] : k, hue = p => { const b = rnd(-0.1, 0.08), t = rnd(-0.05, 0.05); p.tq = { c: [b + t, b, b - t], w: -0.0011 }; };
  const rsz = (a, b) => a + (b - a) * (Math.random() * 0.55 + Math.random() * 0.45);   /* 大小：中間的多，特別小、特別大的少 */
  const TURN = (p, v) => { p.fr = rnd(0, 8); p.fv = v * (Math.random() < 0.5 ? -1 : 1); p.mx = Math.random() < 0.5 ? -1 : 1; }, face = p => ((p.fr % 8) + 8) % 8;
  const blow = p => { if (Math.random() < 0.35) { p.x = rnd(-60, -14); p.y = rnd(-10, Hh() * 0.62); } else edgeSpawn(p, true); };   /* 三成多從左邊被風吹進來，其他從上面落 */
  const E = {
    /* 葉子、花瓣：五種飄法，一邊飄一邊翻面 */
    leaf: { n: 16, wind: 1, make(p, init, set, w) { const k0 = pick(SK[set || 'leaf']); p.k = VARY(k0); hue(p); p.mode = pick(['flutter', 'flutter', 'spiral', 'glide', 'tumble']); p.w = (w || rsz(12, 28)) * p.z * (/^(bam|pine|wil)/.test(k0) ? 1.2 : 1); p.vy = rnd(0.35, 0.7) * p.z; p.vx = rnd(0.12, 0.42) * p.z; p.rot = rnd(0, 6.28); p.fs = rnd(1.2, 2.6); TURN(p, rnd(0.05, 0.11));
        if (p.mode === 'tumble') { p.vy *= 1.6; p.fs *= 1.8; p.fv *= 2; } if (p.mode === 'glide') { p.vy *= 0.6; p.fv *= 0.5; } p.rv = rnd(0.5, 1.5) * (Math.random() < 0.5 ? -1 : 1); if (!init) blow(p); },
      step(p, wd) { p.ph += 0.016 * p.fs; p.fr += p.fv * (1 + Math.min(1.5, Math.abs(wd) * 0.5)); let dx = p.vx + wd * p.z, dy = p.vy;
        if (p.mode === 'flutter') { dx += Math.sin(p.ph * 2) * 0.6; p.rot += Math.sin(p.ph * 2) * 0.014 * p.rv; }
        else if (p.mode === 'spiral') { dx += Math.cos(p.ph * 3) * 1.1; dy += Math.sin(p.ph * 3) * 0.3; p.rot += 0.03 * p.rv; }
        else if (p.mode === 'glide') { dx += Math.sin(p.ph) * 1.4; dy += Math.abs(Math.sin(p.ph)) * 0.2; p.rot += Math.sin(p.ph) * 0.012 * p.rv; } else p.rot += 0.05 * p.rv;
        p.x += dx; p.y += dy; return p.y > Hh() + 40; },
      draw(c, p) { c.translate(p.x, p.y); c.rotate(p.rot); c.scale(p.mx, 1); c.globalAlpha = p.a9; if (p.L3 === 2) blur(c, p.k, face(p), 0, 0, p.w); else pic(c, p.k, face(p), 0, 0, p.w); } },
    /* 花粉、浮塵的光點 */
    mote: { n: 16, wind: 0.15, make(p, init) { p.f = pick([0, 0, 1, 3, 7, 7, 2, 5]); p.w = rnd(18, 36) * p.z; p.vx = rnd(-0.12, 0.12); p.vy = rnd(-0.16, -0.04); p.rot = rnd(0, 6.28); if (!init) edgeSpawn(p, false); },
      step(p, wd) { p.ph += 0.02; p.x += p.vx + Math.sin(p.ph * 1.3) * 0.15 + wd * 0.15; p.y += p.vy + Math.cos(p.ph) * 0.08; return p.y < -30; },
      draw(c, p) { c.save(); c.globalAlpha = p.a9 * (0.5 + 0.4 * Math.sin(p.ph * 2.2)); c.translate(p.x, p.y); c.rotate(p.rot); pic(c, 'mote', p.f, 0, 0, p.w); c.restore(); }, add: 1 },
    /* 火星：往上竄，火頭朝著飛的方向 */
    ember: { n: 34, wind: 0.3, make(p, init) { p.t2 = Math.random() < 0.22 ? 'spark' : 'float'; p.life = p.t2 === 'spark' ? rnd(50, 90) : rnd(160, 320); p.age = init ? rnd(0, p.life) : 0; p.w = (p.t2 === 'spark' ? rnd(14, 22) : rnd(9, 17)) * p.z; p.fr = rnd(0, 4);
        p.vx = rnd(-0.25, 0.3); p.vy = p.t2 === 'spark' ? rnd(-3, -1.6) : rnd(-0.8, -0.3); p.x = rnd(-10, W() + 10); p.y = init ? rnd(0, Hh()) : rnd(Hh() * 0.3, Hh() + 20); },   /* 重生在畫面下 2／3，不會全擠在底部 */
      step(p, wd) { p.age++; p.ph += 0.05; p.fr += 0.12; p.vx += Math.sin(p.ph * 2 + p.y * 0.02) * 0.03; p.x += p.vx + wd * 0.3; p.y += p.vy * p.z; if (p.t2 === 'spark') p.vy *= 0.985; return p.age > p.life || p.y < -20; },
      draw(c, p) { const q = p.age / p.life, a = (q < 0.1 ? q / 0.1 : 1 - Math.max(0, q - 0.6) / 0.4) * (0.75 + 0.25 * Math.sin(p.ph * 6)); c.save(); c.globalAlpha = p.a9 * a; c.translate(p.x, p.y); c.rotate(Math.atan2(p.vy, p.vx + (p.wd || 0) * 0.3) - 2.16); pic(c, 'emb', EMF[(p.fr | 0) % 4], 0, 0, p.w); c.restore(); }, add: 1, respawn: 1 },
    /* 雨絲：越近越長越粗；heavy＝大雨（340 石舟齋、雷雨） */
    rain: { n: 180, wind: 1.5, make(p, init) { const q = p.L3; p.w = [24, 44, 110][q] * rnd(0.8, 1.2); p.f = q === 0 ? pick([0, 1, 2]) : q === 1 ? pick([2, 3, 4, 5]) : pick([6, 7]); p.vy = [9, 12.5, 18][q] * rnd(0.85, 1.15); p.vx = p.vy * rnd(0.14, 0.24); p.a = [0.7, 1, 0.42][q]; if (AX.heavy) { p.a *= 1.3; p.w *= 1.35; p.vy *= 1.15; } p.x = rnd(-60, W() + 60); p.y = init ? rnd(-20, Hh()) : rnd(-60, -10); },
      step(p, wd) { p.x += p.vx + wd; p.y += p.vy; return p.y > Hh() + 60; },
      draw(c, p) { c.save(); c.globalAlpha = Math.min(1, p.a9 * p.a * (1 - 0.3 * AX.nt)); c.translate(p.x, p.y); c.rotate(-Math.atan2(p.vx + (p.wd || 0), p.vy)); pic(c, 'rain', p.f, 0, -p.w * 0.5, p.w * 0.25, p.w); c.restore(); } },
    silk: { n: 9, wind: 0.6, make(p, init) { p.len = rnd(26, 60); p.vx = rnd(-0.1, 0.3); p.vy = rnd(-0.06, 0.1); p.g = rnd(0, 1); if (!init) { p.x = -70; p.y = rnd(0, Hh()); } },
      step(p, wd) { p.ph += 0.02; p.g = (p.g + 0.006) % 1; p.x += p.vx + wd * 0.6; p.y += p.vy + Math.sin(p.ph) * 0.15; return p.y < -60 || p.y > Hh() + 60; },
      draw(c, p) { const x1 = p.x + p.len, y1 = p.y + p.len * 0.25, cx = p.x + p.len * 0.5, cy = p.y + Math.sin(p.ph) * 8; c.globalAlpha = p.a9 * 0.32; c.strokeStyle = '#efe9dc'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(p.x, p.y); c.quadraticCurveTo(cx, cy, x1, y1); c.stroke();
        const t = p.g, gx = (1 - t) * (1 - t) * p.x + 2 * (1 - t) * t * cx + t * t * x1, gy = (1 - t) * (1 - t) * p.y + 2 * (1 - t) * t * cy + t * t * y1; c.globalAlpha = p.a9 * 0.8; c.drawImage(glow('255,250,235'), gx - 4, gy - 4, 8, 8); } },
    dust: { n: 20, wind: 0.4, make(p, init) { p.s = rnd(0.8, 2) * p.z; p.vx = rnd(-0.18, 0.18); p.vy = rnd(-0.06, 0.06); p.col = pick(['228,214,186', '210,196,170', '240,230,210']); if (!init) { p.x = rnd(0, W()); p.y = rnd(0, Hh()); p.fade = 0; } },
      step(p, wd) { p.ph += 0.01; p.vx += rnd(-0.01, 0.01); p.vy += rnd(-0.01, 0.01); p.vx = cl(p.vx, -0.25, 0.25); p.vy = cl(p.vy, -0.12, 0.12); p.x += p.vx + wd * 0.4; p.y += p.vy; p.fade = Math.min(1, (p.fade === undefined ? 1 : p.fade) + 0.01); return p.x < -20 || p.x > W() + 20 || p.y < -20 || p.y > Hh() + 20; },
      draw(c, p) { c.globalAlpha = p.a9 * (0.45 * (p.fade === undefined ? 1 : p.fade) * (0.6 + 0.4 * Math.sin(p.ph * 3))); c.drawImage(dot(p.col), p.x - p.s, p.y - p.s, p.s * 2, p.s * 2); } },
    /* 海邊、水邊：空中的細水珠；浪沫另外一陣一陣打上來（foam） */
    spray: { n: 16, wind: 0.6, make(p, init) { p.s = rnd(0.8, 2) * p.z; p.vx = rnd(0.1, 0.6); p.vy = rnd(-0.2, 0.1); p.life = rnd(200, 400); p.age = init ? rnd(0, p.life) : 0; p.x = rnd(-40, W()); p.y = rnd(Hh() * 0.3, Hh()); },
      step(p, wd) { p.age++; p.x += p.vx + wd; p.y += p.vy; return p.age > p.life || p.y > Hh() + 20; },
      draw(c, p) { const q = p.age / p.life; c.globalAlpha = p.a9 * 0.65 * Math.min(1, q * 8) * (1 - q); c.drawImage(dot('238,246,255'), p.x - p.s, p.y - p.s, p.s * 2, p.s * 2); }, respawn: 1 },
    /* 鬼火：顏色照地方（黃泉藍紫、古墓綠） */
    wisp: { n: 9, wind: 0.15, make(p, init) { p.k = pick(SK.wisp); p.w = rnd(22, 38) * (0.6 + p.z * 0.45); p.fr = rnd(0, 8); p.vx = rnd(-0.2, 0.2); p.vy = rnd(-0.3, -0.1); p.bob = rnd(10, 22); p.y0 = init ? rnd(0, Hh()) : Hh() + 30; p.y = p.y0; if (!init) p.x = rnd(0, W()); },
      step(p, wd) { p.ph += 0.03; p.fr += 0.11; p.x += p.vx + Math.sin(p.ph * 0.7) * 0.25 + wd * 0.15; p.y0 += p.vy; p.y = p.y0 + Math.sin(p.ph) * p.bob * 0.3; return p.y0 < -50; },
      draw(c, p) { c.globalAlpha = p.a9 * (0.75 + 0.15 * Math.sin(p.ph * 4)); pic(c, p.k, p.fr, p.x, p.y, p.w); }, add: 1 },
    ash: { n: 24, wind: 1, make(p, init) { p.k = pick(SK.ash); hue(p); p.w = rsz(7, 19) * p.z * (p.k === 'fuda' ? 1.5 : p.k === 'coal' ? 0.7 : 1); p.vx = rnd(-0.1, 0.3); p.vy = rnd(0.2, 0.55) * p.z * (p.k === 'coal' ? 1.8 : 1); p.rs = rnd(-0.03, 0.03); p.rot = rnd(0, 6.28); TURN(p, rnd(0.04, 0.1)); if (!init) blow(p); },
      step(p, wd) { p.ph += 0.02; p.fr += p.fv; p.rot += p.rs; p.x += p.vx + Math.sin(p.ph * 1.6) * 0.3 + wd * p.z; p.y += p.vy; return p.y > Hh() + 20; },
      draw(c, p) { c.translate(p.x, p.y); c.rotate(p.rot); c.scale(p.mx, 1); c.globalAlpha = p.a9 * 0.95; if (p.L3 === 2) blur(c, p.k, face(p), 0, 0, p.w); else pic(c, p.k, face(p), 0, 0, p.w); } },
    /* 雪：遠的細、中間有雪團、鏡頭前是糊掉的大雪片 */
    snow: { n: 84, wind: 1, make(p, init) { const q = p.L3; p.k = q === 2 ? 'snL' : q === 1 && Math.random() < 0.18 ? 'snM' : 'snS'; p.f = (Math.random() * 8) | 0; p.w = (p.k === 'snL' ? rnd(15, 26) : p.k === 'snM' ? rsz(9, 22) : rsz(16, 42)) * p.z; p.vy = rnd(0.5, 1.15) * p.z; p.vx = rnd(0, 0.4); p.sw = rnd(0.3, 0.9); p.rot = rnd(0, 6.28); p.rs = rnd(-0.02, 0.02); if (!init) edgeSpawn(p, true); },
      step(p, wd) { p.ph += 0.02; p.rot += p.rs; p.x += p.vx + Math.sin(p.ph * 1.2) * p.sw + wd * p.z; p.y += p.vy * (1 + Math.min(1.5, Math.abs(wd) * 0.35)); return p.y > Hh() + 20; },
      draw(c, p) { c.save(); c.globalAlpha = p.a9 * (p.k === 'snL' ? 0.6 : 1) * (1 - 0.3 * AX.nt); c.translate(p.x, p.y); c.rotate(p.rot); (p.L3 === 2 ? blur : pic)(c, p.k, p.f, 0, 0, p.w); c.restore(); } },
    /* 冰晶：晴天的雪地，偶爾閃一下 */
    ice: { n: 9, wind: 0.4, make(p, init) { p.f = (Math.random() * 8) | 0; p.w = rnd(12, 20) * p.z; p.vx = rnd(-0.1, 0.2); p.vy = rnd(0.1, 0.3); p.rot = rnd(0, 6.28); if (!init) edgeSpawn(p, true); },
      step(p, wd) { p.ph += 0.03; p.rot += 0.01; p.x += p.vx + wd * 0.4; p.y += p.vy; return p.y > Hh() + 20; },
      draw(c, p) { const a = Math.max(0, Math.sin(p.ph)); if (a < 0.05) return; c.save(); c.globalAlpha = p.a9 * a; c.translate(p.x, p.y); c.rotate(p.rot); pic(c, 'ice', p.f, 0, 0, p.w); c.restore(); }, add: 1 },
    /* 絮：芒草、蒲公英、稻殼稻草、羽毛 */
    fluff: { n: 9, wind: 1.1, make(p, init) { p.k = pick(SK.fluff); hue(p); p.f = (Math.random() * IX[p.k][4]) | 0; const hv = p.k === 'husk' || p.k === 'straw'; p.w = (hv ? rsz(8, 17) : /^fth/.test(p.k) ? rsz(16, 32) : rsz(12, 28)) * p.z; p.vx = rnd(0.1, 0.4); p.vy = (hv ? rnd(0.5, 0.9) : rnd(0.12, 0.35)) * p.z; p.rot = rnd(-0.6, 0.6); p.rs = hv ? rnd(-0.06, 0.06) : 0; if (!init) edgeSpawn(p, true); },
      step(p, wd) { p.ph += 0.02; p.rot += p.rs || Math.sin(p.ph) * 0.008; p.x += p.vx + Math.sin(p.ph * 0.9) * 0.4 + wd * p.z; p.y += p.vy + Math.sin(p.ph * 1.7) * 0.25; return p.y > Hh() + 40; },
      draw(c, p) { c.translate(p.x, p.y); c.rotate(p.rot); c.globalAlpha = p.a9; if (p.L3 === 2) blur(c, p.k, p.f, 0, 0, p.w); else pic(c, p.k, p.f, 0, 0, p.w); } },
    /* 蝴蝶、蜻蜓：在花草上面亂飛，人靠近就飛開 */
    bug: { n: 4, wind: 0.12, make(p, init) { p.k = pick(SK.bug); hue(p); p.dr = p.k === 'drg'; p.w = (p.dr ? rsz(18, 28) : rsz(12, 22)) * p.z; p.hh = rnd(14, p.dr ? 80 : 54); p.vx = rnd(0.3, 0.8) * (Math.random() < 0.5 ? -1 : 1); p.vy = 0; p.tk = 0; p.fr = rnd(0, 8); p.tx = p.vx; },
      step(p, wd) { p.ph += 0.05; p.fr += p.dr ? 0.6 : 0.24 + Math.abs(p.vy) * 0.12; if (--p.tk <= 0) { p.tk = p.dr ? rnd(30, 110) : rnd(20, 60); p.tx = p.dr ? (Math.random() < 0.45 ? 0 : rnd(1.6, 3) * (Math.random() < 0.5 ? -1 : 1)) : rnd(0.2, 1.1) * (Math.random() < 0.3 ? -Math.sign(p.vx || 1) : Math.sign(p.vx || 1)); p.th = rnd(12, p.dr ? 80 : 56); }
        const h = SC.toScreen(G.H.x, G.H.y); if (Math.abs(h.x - p.x) < 34 && Math.abs(h.y - 30 - p.y) < 50) { p.th = 95; p.tx = (p.x < h.x ? -1 : 1) * 2; } p.vx += (p.tx - p.vx) * 0.06; p.hh += ((p.th || p.hh) - p.hh) * 0.03; const y = p.gY - p.hh * p.z + (p.dr ? Math.sin(p.ph * 3) * 0.8 : Math.sin(p.ph * 2.3) * 7 + Math.sin(p.ph * 0.9) * 5); p.vy = y - p.y; p.y = y; p.x += p.vx + wd * 0.12; return false; },
      draw(c, p) { c.translate(p.x, p.y); if (p.vx < 0) c.scale(-1, 1); c.rotate(cl(p.vy * 0.05, -0.3, 0.3)); c.globalAlpha = p.a9; pic(c, p.k, p.fr % 8, 0, 0, p.w); } },
    /* 貼地的霧：一條一條橫著飄，人站在裡面 */
    mist: { n: 9, wind: 0.3, low: 1, make(p, init) { p.f = (Math.random() * 4) | 0; p.w = rnd(230, 420) * (p.L3 ? 1 : 0.8); p.mg = p.w * 0.6; p.vx = rnd(0.12, 0.4); p.vy = 0; p.a = rnd(0.5, 0.85); p.up = p.L3 ? rnd(4, 26) : rnd(4, 34); p.sx = Math.random() < 0.5 ? -1 : 1; if (!init) p.x = rnd(-p.w * 0.5, W() + p.w * 0.5); },
      step(p, wd) { p.ph += 0.008; p.x += p.vx + wd * 0.3; p.y = p.gY - p.up + Math.sin(p.ph) * 3; return false; },
      draw(c, p) { c.save(); c.globalAlpha = p.a9 * p.a * (0.8 + 0.2 * Math.sin(p.ph * 1.7)) * (1 - 0.35 * AX.nt); c.translate(p.x, p.y); c.scale(p.sx, 1); pic(c, 'mist', p.f, 0, 0, p.w); c.restore(); } },
    /* 風沙：一片一片貼著地面掃過去 */
    sand: { n: 26, wind: 1.6, low: 1, make(p, init) { p.f = (Math.random() * 4) | 0; p.w = rnd(170, 330) * (p.L3 ? 1 : 0.8); p.mg = p.w * 0.6; p.vx = rnd(3, 6); p.vy = 0; p.a = rnd(0.6, 1); p.up = Math.random() < 0.6 ? rnd(2, 30) : rnd(30, 130); if (!init) p.x = rnd(-p.w, -p.w * 0.5); },
      step(p, wd) { p.ph += 0.03; p.x += p.vx + wd; p.y = p.gY - p.up + Math.sin(p.ph) * 4; return false; },
      draw(c, p) { c.globalAlpha = p.a9 * p.a; pic(c, 'sand', p.f, p.x, p.y, p.w); } },
    /* 螢火蟲：一明一暗 */
    fly: { n: 20, wind: 0.1, make(p, init) { p.bl = pick(['breath', 'double', 'steady']); p.hd = rnd(0, 6.28); p.sp = rnd(0.25, 0.55) * p.z; p.x = rnd(0, W()); p.y = rnd(Hh() * 0.15, Hh() * 0.95); p.w = rnd(20, 32) * p.z; p.f = rnd(0.5, 1.3); },
      step(p, wd) { p.ph += 0.016 * p.f; p.hd += Math.sin(p.ph * 1.7) * 0.05 + Math.sin(p.ph * 0.6 + 2) * 0.03; p.x += Math.cos(p.hd) * p.sp + wd * 0.1; p.y += Math.sin(p.hd) * p.sp * 0.6; if (p.y < 10 || p.y > Hh() - 10) p.hd = -p.hd; return false; },
      draw(c, p) { const b = p.bl === 'steady' ? 0.8 : p.bl === 'breath' ? Math.max(0, Math.sin(p.ph * 2)) : (Math.sin(p.ph * 2) > 0.7 || Math.sin(p.ph * 2 + 0.9) > 0.85 ? 1 : 0.08); if (b < 0.03) return; c.save(); c.translate(p.x, p.y); if (Math.cos(p.hd) < 0) c.scale(-1, 1); c.globalAlpha = p.a9 * Math.min(1, 0.35 + b * 0.65); pic(c, 'fly', Math.min(4, b * 4.6), 0, 0, p.w); c.restore(); }, add: 1 } };
  const EMF = [0, 1, 4, 6];
  /* 這張圖飄什麼葉子、什麼絮、什麼蟲：照地名分，不必一張一張寫；沒對到的用一般的 */
  const SK = { leaf: ['leafG', 'leafD'], maple: ['mapR', 'mapR', 'mapO'], petal: ['sak'], ash: ['ash', 'ash', 'ashH', 'coal'], wisp: ['wspB'], fluff: null, bug: null };
  /* 測試頁選的粒子（AX.tp＝[[種類, 圖],…]；沒有＝照地圖）：換掉這張圖自己的，天氣帶來的（雨、風雪、風沙、霧）照舊 */
  const TPW = { r: ['rain'], R: ['snow'], S: ['sand', 'dust'], f: ['mist'] };
  function tpSet(n, k, wx) { const T = AX.tp; if (!T || !T.length) return n; const o = {}, by = {}; for (const q of TPW[wx] || []) if (n[q]) o[q] = n[q]; for (const [t, s] of T) (by[t] || (by[t] = [])).push(s);
    for (const t in by) { if (by[t][0]) SK[t] = by[t]; o[t] = Math.max(1, Math.round(E[t].n * k * Math.min(2, 0.5 + by[t].length * 0.5))); } return o; }
  function skin(id) { SK.maple = ['mapR', 'mapR', 'mapO']; const n = (G.D && G.D.scenes && G.D.scenes[id] && G.D.scenes[id].name) || '', T = (re, a, b) => re.test(n) ? a : b, fin = /^SZ/.test(id);
    SK.leaf = T(/竹/, ['bamG', 'bamG', 'bamD'], T(/松/, ['pine', 'pine', 'leafD'], T(/柳|河堤|河岸|水田|水閘|渠|湖|退水/, ['wil', 'wil', 'leafG'], T(/漁|海|灘|礁|港|灣|渡口/, ['pine', 'leafD'], T(/兩岸城|議事院|參道|拜殿|神社|小社|鳥居|社前/, ['gink', 'gink', 'leafG'], ['leafG', 'leafG', 'leafD'])))));
    SK.petal = fin ? ['momo', 'sak'] : T(/花鏡|花田|歸鄉/, ['ume', 'sak'], ['sak']); SK.ash = T(/黃泉|紙|淨化|破月|終焉|立約/, ['fuda', 'ash', 'ash'], T(/炭|爐|灶|火山|火口|工匠/, ['ash', 'ashH', 'ashH', 'coal'], ['ash', 'ash', 'ashH', 'coal'])); SK.wisp = T(/古墓|巨石|遺跡|洞/, ['wspG', 'wspG', 'wspB'], T(/黃泉|冥界|紙/, ['wspB', 'wspP'], ['wspB']));
    SK.fluff = T(/稻|田|農家|米倉|水車|伙房/, ['husk', 'straw', 'straw'], T(/芒草|高原|平原|丘|坡|花田|溪|河堤|小徑/, ['susu', 'susu', 'dand'], T(/鳥居|後山|石庭/, ['fthB'], T(/天空|浮島|神界|世界樹|奧林|雲/, ['fthW'], null)))); SK.bug = T(/稻|田|池|河|渠|溪|水|湖|橋/, ['drg', 'drg', 'btW'], T(/花|草|小徑|林|杉|丘|原|坡|社|村|谷|嶺|道/, ['btW', 'btY', 'btB'], null)); }
  /* 鏡頭前面的浮塵：幾顆又大又糊的光點，慢慢飄過。只在戶外、立體模型感開著時有；打鬥時收掉。白天暖色、晚上偏藍 */
  E.near = { n: 5, wind: 0.5, make(p, init) { p.z = rnd(1.9, 2.6); p.s = rnd(38, 92); p.x = rnd(-40, W() + 40); p.y = rnd(Hh() * 0.18, Hh() * 0.98); p.vx = rnd(-0.22, 0.1); p.vy = rnd(-0.12, 0.05); p.a = rnd(0.05, 0.1); if (!init) p.fd = 0; else p.fd = 60; },
    step(p, wd) { p.ph += 0.008; p.fd++; p.x += p.vx + wd * p.z * 0.4; p.y += p.vy + Math.sin(p.ph) * 0.08; return p.y < -60 || p.y > Hh() + 60; },
    draw(c, p) { const R = G.GLR && G.GLR.hd; if (!R || !R.on || !(R.pl > 0) || !(AX.calm > 0.02)) return; const n = R.ntk || 0; c.globalAlpha = p.a9 * p.a * AX.calm * Math.min(1, p.fd / 60) * (0.7 + 0.3 * Math.sin(p.ph * 1.7)) * (1 - 0.35 * n); c.drawImage(glow(n > 0.5 ? '150,182,235' : '255,232,190'), p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); }, add: 1 };
  /* 浪沫、瀑布水霧（一陣一陣，播完就沒） */
  E.foam = { n: 0, wind: 0.2, make(p) { p.x = p.y = 0; }, step(p, wd) { p.age++; p.x += wd * 0.2; return p.age > p.life; }, draw(c, p) { const q = p.age / p.life, r = p.k === 'fall' ? 0.75 + q * 0.6 : 0.35 + 0.65 * Math.min(1, q * 4) * (1 - Math.max(0, q - 0.5) * 0.7), w = p.w * (p.k === 'fall' ? r : 1), h = w * 0.5 * (p.k === 'fall' ? 1 : r); c.globalAlpha = p.a9 * p.a * Math.min(1, q * 6) * Math.min(1, (1 - q) * 2.2); pic(c, p.k, p.f, p.x, p.y - h / 2, w, h); } };
  AX.calm = 1;
  AX.E = E;   /* r3.338.0 217_mapfx 加 petal */
  E.maple = Object.assign({}, E.leaf, { n: 20, make(p, init) { E.leaf.make(p, init, 'maple', rsz(13, 30)); } });
  E.petal = Object.assign({}, E.leaf, { n: 26, make(p, init) { E.leaf.make(p, init, 'petal', rsz(9, 22)); p.vy *= 0.75; } });
  /* 地圖設定（同 r3.329.0） */
  const CH = { 1: [['leaf', 'mote'], 0.22], 2: [['leaf', 'dust'], 0.2], 3: [['leaf', 'mote'], 0.25], 4: [['dust', 'leaf'], 0.2], 5: [['ember'], 0.18], 6: [['mote'], 0.5], 7: [['rain'], 0.32],
    8: [['maple'], 0.22], 9: [['silk', 'dust'], 0.3], 10: [['spray'], 0.42], 11: [['wisp', 'ash'], 0.45], 12: [['ash', 'ember'], 0.3] };
  const MAP = { hub_shrine: [['leaf', 'mote'], 0.18], hub_city: [['dust'], 0.12], hub_mountain: [['leaf', 'mote'], 0.3], D_TRAIN: [['leaf'], 0.2], T_yokai: [['fly', 'mote'], 0.2],
    WAR_MOMIJI: [['maple', 'ember'], 0.25], WAR_MOON: [['fly'], 0.35], BG_R11_IZ01: [['wisp', 'ash'], 0.5], R07_OSAKABE_TRIAL: [['rain'], 0.35] };
  const PRE = [[/^D_EZO/, [['snow'], 0.35]], [/^D_FUJI/, [['ash', 'ember'], 0.3]], [/^D_IZUMO/, [['wisp', 'mote'], 0.45]], [/^D_SKY/, [['mote'], 0.55]], [/^Q_night/, [['fly'], 0.3]], [/coast|reef/, [['spray'], 0.4]],
    [/^Q_(mountain|road|field)/, [['leaf', 'mote'], 0.22]], [/^Q_post/, [['dust', 'leaf'], 0.18]], [/^T_/, [['leaf'], 0.12]], [/^A_/, [['mote', 'wisp'], 0.35]]];
  function confOf(id) { if (MAP[id]) return MAP[id]; for (const [re, c] of PRE) if (re.test(id)) return c; const m = G.WORLD && G.WORLD.meta && G.WORLD.meta[id], ch = (m && m.ch) || (/^W_R(\d\d)/.exec(id) || [])[1]; return CH[+ch] || [['dust'], 0.15]; }
  /* ---------- 前後層 ---------- */
  const LW3 = { rain: [0.42, 0.5, 0.08], snow: [0.42, 0.48, 0.1], leaf: [0.3, 0.6, 0.1], maple: [0.3, 0.6, 0.1], petal: [0.3, 0.6, 0.1], ash: [0.34, 0.58, 0.08], ember: [0.3, 0.7, 0], fluff: [0.25, 0.63, 0.12], bug: [0, 1, 0], mist: [0.4, 0.6, 0], sand: [0.35, 0.65, 0], ice: [0.3, 0.7, 0] }, LW0 = [0.35, 0.65, 0], FRONT = { near: 1, spray: 1, foam: 1 }, FALL = { leaf: 1, maple: 1, petal: 1, ash: 1, snow: 1, rain: 1, fluff: 1 }, LEAFY = { leaf: 1, maple: 1, petal: 1 }, A3 = [0.55, 1, 0.62];
  const RW = { yt: 0, y0: 0, y1: 0, h: 1 };   /* yt＝最後一排（牆腳）、y0～y1＝走得到的地、h＝主角那一排的倍率 */
  const row0 = () => { const P3 = SC.P3; SC.toScreen(0, 0, 0); RW.y0 = SC.y0 || 0; RW.y1 = SC.y1 || (SC.def && SC.def.h) || 900; RW.yt = P3 && P3.w > 0.002 && !P3.rz ? P3.yt : RW.y0; if (RW.y0 < RW.yt) RW.y0 = RW.yt; if (!(RW.y1 > RW.y0 + 20)) RW.y1 = RW.y0 + 20; RW.h = SC.zAt(G.H.y) || 1; };
  const wxOf = (px, gy) => { const a = SC.toScreen(0, gy).x, b = SC.toScreen(1000, gy).x; return (px - a) / (b - a) * 1000; };
  function newP(name, init, L3, gy) { const T = E[name], p = { name, T, ph: rnd(0, 6.28), x: rnd(-60, W() + 60), y: rnd(-20, Hh() + 20), kx: 0, ky: 0, fi: 1, a9: 1, L3: 2 };
    if (!FRONT[name]) { const q = Math.random(), R = LW3[name] || LW0; p.L3 = L3 !== undefined ? L3 : q < R[0] ? 0 : q < R[0] + R[1] ? 1 : 2; }
    if (p.L3 === 2) p.z = FRONT[name] ? rnd(0.55, 1.45) : rnd(1.6, 2.2);
    else { if (gy !== undefined) p.gy = gy; else if (p.L3 === 0) p.gy = RW.yt + rnd(0, 12); else for (let i = 0; i < 5; i++) { p.gy = rnd(RW.y0, RW.y1 + 24); const Y = SC.toScreen(0, p.gy).y; if (Y > Hh() * 0.15 && Y < Hh() + 90) break; }
      p.z = p.L3 ? rnd(0.9, 1.1) * cl(SC.zAt(p.gy) / RW.h, 0.6, 1.3) : rnd(0.5, 0.7); p.rx = SC.cam.x; const q = SC.toScreen(p.rx, p.gy); p.px = q.x; p.gY = q.y; }
    T.make(p, init); if (!p.tq) hue(p); if (p.L3 < 2) { if (T.low || name === 'bug') p.y = p.gY - (p.up || p.hh || 0); else if (init) p.y = rnd(-20, p.gY - 4); else if (p.y > p.gY) p.y = p.gY - rnd(0, 6); if (p.y0 !== undefined) p.y0 = Math.min(p.y0, p.gY - 6); } p.v0 = p.vy; return p; }
  /* 樹葉、草的那一陣風（219 著色器裡的 gu，同一張雲紋、同一個算法） */
  const gust = (x, y) => { const D = G.GLR && G.GLR.nzD; if (!D) return 0.35; const N = 256, T = (G.t || 0) / 60, u = ((x * 0.0007 - T * 0.035) % 1 + 1) % 1 * N - 0.5, v = ((y * 0.0005 + 0.37) % 1 + 1) % 1 * N - 0.5, i = Math.floor(u), j = Math.floor(v), f = u - i, h = v - j, g = (a, b) => D[(((b + N) % N) * N + (a + N) % N) * 4] / 255, r = (g(i, j) * (1 - f) + g(i + 1, j) * f) * (1 - h) + (g(i, j + 1) * (1 - f) + g(i + 1, j + 1) * f) * h, q = cl((r - 0.36) / 0.26, 0, 1); return q * q * (3 - 2 * q); };
  AX.gustAt = gust;
  let lastLv = -1, TREES = [], FALLS = [], WCELL = [], wck = '';
  /* 這張圖、這個天氣要哪幾種、各幾顆 */
  /* 數量聽設定頁「天候效果」的（r3.878.0）：以前自動降畫質會再乘 0.3～0.7，手機上「多」和「標準」只差兩三片，看不出來。
     葉子、光點這類實測幾乎不花時間 → 不再砍；雨、雪量大，自動降畫質時最多砍到六成，選「多／超多」就完全照選的；合戰人多，照舊跟著降 */
  const inWar = () => !!((G.WARLITE && G.WARLITE()) || (G.KZA() && G.KZA().c && !G.KZA().c.done)), autoK = () => (G.FXK || 1) * (AX.aqK || 1), moreK = () => inWar() ? 1 : [1, 1, 1, 4 / 3, 1.6][(G.SAVE.data || {}).amb] || 1,   /* 落葉、花瓣、灰、飄絮：多＝標準的 2 倍、超多＝4 倍，才看得出差別 */ cutK = () => inWar() ? autoK() : 1, cutW = () => inWar() || lvl() > 1 ? 1 : Math.max(0.6, autoK());
  function plan(id) { const c = ((AX.pick && AX.pick(id)) || confOf(id)).slice(); if (G.MAPFX && G.MAPFX.indoor && G.MAPFX.indoor(id)) { c[0] = c[0].filter(q => !/leaf|maple|petal|rain|snow/.test(q)); if (!c[0].length) c[0] = ['dust']; c[1] = 0; } AX.conf = c; AX.fogT = c[1]; const k = lvl() * cutK(), wk = /rain|snow/, wc = cutW(), lk = /^(leaf|maple|petal|ash)$/, lc = moreK(), n = {}, m = c[2] || {}; for (const q of c[0]) if (E[q]) n[q] = (n[q] || 0) + Math.round(E[q].n * k * (wk.test(q) ? wc : lk.test(q) ? lc : 1) * (m[q] || 1)); if (G.MAPFX && G.MAPFX.can && G.MAPFX.can(id) && !c[0].some(q => /rain|snow|ash/.test(q)) && k >= 0.9) n.near = E.near.n; { const D = G.D.scenes[id], M = G.MAPFX, cur = M && M.cur, wx = (cur && cur.wx) || '', out = M && M.can && M.can(id), wet = n.rain || n.snow || n.ash || n.sand; if (out && D && k > 0) { if (SK.fluff && !wet && wx !== 'f') n.fluff = Math.round(E.fluff.n * k * lc * (wx === 'c' ? 1.5 : 1)); if (SK.bug && !wet && !wx && !(M.dark && M.dark() > 0.25) && !/^(hub_city|WAR_|K)/.test(id)) n.bug = Math.max(2, Math.round(E.bug.n * k)); if (n.snow && !wx) n.ice = Math.round(E.ice.n * k); } if (wx === 'f' && k > 0) n.mist = Math.round(E.mist.n * Math.min(1.3, k)); return tpSet(n, k, wx); } }   /* r3.340.0：自動畫質（217）乘數 aqK */
  function setup(id) { const same = AX.sid === null && AX.id0 === id && AX.list.length && lvl() === lastLv && !SC.trans; AX.sid = AX.id0 = id; AX.wk = 1; row0(); skin(id); AX.tn = plan(id); AX.dkb = G.MAPFX && G.MAPFX.dark && G.MAPFX.dark() > 0.25; lastLv = lvl(); AX.wxk = G.MAPFX && G.MAPFX.wxNow; if (same) return;   /* 同一張圖重算（天黑、換畫質、換天氣）：慢慢補、慢慢收 */
    AX.fog = AX.fogT; AX.list = []; AX.land = []; AX.splash = []; AX.drip = []; AX.gust = null; AX.wind = 0; AX.nt = G.MAPFX && G.MAPFX.dark ? G.MAPFX.dark() : 0; for (const q in AX.tn) for (let i = 0; i < AX.tn[q]; i++) AX.list.push(newP(q, true));
    const M = G.MAPFX && G.MAPFX.marks && G.MAPFX.marks(id), w = SC.def.w, h = SC.def.h; TREES = ((M && M.s) || []).filter(v => v[0] === 't').map(v => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < v[2].length; i += 2) { a = Math.min(a, v[2][i]); c = Math.max(c, v[2][i]); b = Math.min(b, v[2][i + 1]); d = Math.max(d, v[2][i + 1]); } return [Math.max(0, a), Math.max(0, b), Math.min(w, c), Math.min(h, d)]; }).filter(v => v[2] - v[0] > 24 && v[3] - v[1] > 24); FALLS = ((M && M.a) || []).filter(v => v[0] === 'f').map(v => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < v[3].length; i += 2) { a = Math.min(a, v[3][i]); c = Math.max(c, v[3][i]); b = Math.min(b, v[3][i + 1]); d = Math.max(d, v[3][i + 1]); } return [a, b, c, d]; }); WCELL = []; wck = ''; }
  /* 水面（219 用的那張水的範圍圖） */
  const isWater = (x, y) => { const A = G.MAPFX && G.MAPFX.animNow; if (!A || !A.A || A.id !== SC.id) return false; const i = (y * A.h / A.H) | 0, j = (x * A.w / A.W) | 0; return i >= 0 && j >= 0 && i < A.h && j < A.w && A.A[(i * A.w + j) * 4] > 120; };
  function waterCells() { const A = G.MAPFX && G.MAPFX.animNow; if (!A || !A.A || A.id !== SC.id || wck === A.k) return WCELL; wck = A.k; WCELL = []; for (let i = 2; i < A.h; i += 4) for (let j = 2; j < A.w; j += 4) if (A.A[(i * A.w + j) * 4] > 170) WCELL.push([j * A.W / A.w, i * A.H / A.h]); return WCELL; }
  /* 雨打到地面（k＝大小）；w＝水面的漣漪 */
  function splash(wx, gy, w, k, e) { if (AX.splash.length < (e ? 110 : 70)) AX.splash.push({ x: wx, y: gy, t: 0, L: w ? 40 : 18, w, k: k || 1, e }); }
  function landed(p) { const wx = wxOf(p.x, p.gy), w = isWater(wx, p.gy); if (p.name === 'rain') { if (w || Math.random() < (p.L3 ? 0.75 : 0.3)) splash(wx, p.gy, w, (p.L3 ? 1 : 0.7) * rnd(0.8, 1.25)); return; } if (p.name === 'snow' || !p.L3 || p.bye) return; if (p.name === 'ash' && Math.random() < 0.6) return; if (!w && !SC.walkable(wx, p.gy)) return;
    if (AX.land.length > 36) AX.land.shift(); AX.land.push({ n: p.name, k: p.k, tq: p.tq, f: p.name === 'fluff' ? p.f : pick([0, 1, 4, 5]), x: wx, y: p.gy, r: p.rot || 0, s: p.w / p.z, t: 0, L: rnd(170, 420), w, vx: 0 }); if (w) splash(wx, p.gy, 1, 0.8); }
  /* 地上的葉子被帶起來 */
  function lift(i, vx, vy) { const q = AX.land[i]; AX.land.splice(i, 1); const p = newP(q.n, false, 1, q.y), a = SC.toScreen(q.x, q.y); Object.assign(p, { x: a.x, y: a.y - 2, k: q.k, tq: q.tq, w: q.s * p.z, rot: q.r, vy, up: 1, kx: vx, once: 1 }); if (p.fv) p.fv = 0.2 * Math.sign(p.fv); if (q.n === 'fluff') p.f = q.f; AX.list.push(p); }
  /* 屋簷滴水（下雨時和雨停後一會兒）：每張圖屋簷的下緣 [左 x, y, 右 x, y, 落地的 y（右邊不一樣高再加一個）]。
     畫面位置一律問 48 OCC.spot：房子是分開的物件就跟著那一件，不是就跟著背景；兩岸城照現在的樣子取（晚上跟白天同一份） */
  const EAVE = AX.EAVE = G.DATA['215_ambient']['AX.EAVE'];
  let DE = { k: '' }, DV = []; const eaves = () => { const O = G.OCC, id = (G.EXPLORE && G.EXPLORE.IMG[SC.id]) || SC.id, cur = id === 'hub_city' && G.HUBV ? G.HUBV.cur : '', key = cur && cur !== 'night' ? id + '_' + cur : id, l = O && O.on(SC.id), k = key + '|' + SC.id + (l && l.q ? 1 : 0); if (DE.k === k) return DE.L; DV = []; AX.drip.length = 0;
    return (DE = { k, L: !O || (O.LAY[SC.id] && !(l && l.q)) ? [] : (EAVE[key] || []).map(v => { const y = x => v[1] + (v[3] - v[1]) * (x - v[0]) / (v[2] - v[0]), b = x => v[5] === undefined ? v[4] : v[4] + (v[5] - v[4]) * (x - v[0]) / (v[2] - v[0]); let s = null; for (const q of [0.5, 0.25, 0.75]) { const x = v[0] + (v[2] - v[0]) * q, r = O.spot(x, y(x) - 7); if (!s || (!s.o && r.o)) s = r; } const m = (v[0] + v[2]) / 2; return { v, y, b, f: s.f, g: s.o ? s.g : Math.max(RW.yt, b(m)), o: s.o ? s.y + 0.5 : 0, z: cl((b(m) - y(m)) / 95, 0.5, 1.1) }; }) }).L; };
  function dripStep(rain) { AX.wet = rain ? Math.min(1, (AX.wet || 0) + 0.004) : Math.max(0, (AX.wet || 0) - 0.0012); const L = eaves();
    if (tk % 12 === 0) { DV = []; for (const e of L) for (let x = e.v[0] + 6; x < e.v[2] - 2; x += 17) { const a = e.f(x, e.y(x)); if (a[0] > -20 && a[0] < W() + 20 && a[1] > -30 && a[1] < Hh()) DV.push([e, x]); } }   /* 看得到的才滴 */
    if (AX.wet > 0.05) for (let n = 0.016 * AX.wet * Math.min(DV.length, 100); n > 0 && AX.drip.length < 110; n--) if (Math.random() < n) { const [e, x0] = pick(DV), x = x0 + rnd(-4, 4); AX.drip.push({ e, x, y: e.y(x), v: 0.4, h: 0 }); }
    for (let i = AX.drip.length - 1; i >= 0; i--) { const d = AX.drip[i], g = d.e.b(d.x); if (d.h < 24) { d.h++; continue; } d.v += 0.22; d.y += d.v; if (d.y >= g) { splash(d.x, g, isWater(d.x, g + 3), 0.6 * d.e.z, d.e); AX.drip.splice(i, 1); } } }
  /* o＝0 是背景上的房子，其他是分開的物件（畫在那一件的前面一點點） */
  const dripDraw = (c, o) => { for (const d of AX.drip) { const e = d.e; if (e.o !== o) continue; const a = e.f(d.x, d.y), w = 7 * e.z * (e.o ? a[2] : SC.zAt(e.g)); HDZ(e.g, 2); c.globalAlpha = 0.9 * (1 - 0.3 * AX.nt); if (d.h < 24) pic(c, 'drip', d.h / 6, a[0], a[1] + w * 0.9, w); else pic(c, 'drip', 5, a[0], a[1], w * 0.9, w * (1.8 + d.v * 0.18)); } };
  /* 陣風：每 9～16 秒一次，往右吹（跟樹、草同一邊） */
  function windStep() { const g = AX.gust; if (!g) { if (Math.random() < (AX.wk || 1) / 700) AX.gust = { t: 0, pow: rnd(1.2, 2.4) * (AX.wk > 1 ? 1.4 : 1) }; AX.wind = AX.wind * 0.98 + (AX.wk > 1 ? 0.012 * AX.wk : 0); return; }
    g.t++; const q = g.t < 90 ? g.t / 90 : g.t < 210 ? 1 : Math.max(0, 1 - (g.t - 210) / 150); AX.wind += (g.pow * q - AX.wind) * 0.06; if (g.t > 360) AX.gust = null; }
  let lcx = null, lcy = null, tk = 0; const HB = [];
  function step() { const id = SC.id; if (G.MAPFX && G.MAPFX.stale && G.MAPFX.stale()) AX.sid = null; if (id !== AX.sid || lvl() !== lastLv) { setup(id); lcx = null; } else if (G.MAPFX && (AX.wxk !== G.MAPFX.wxNow || AX.dkb !== (G.MAPFX.dark && G.MAPFX.dark() > 0.25))) { AX.sid = null; setup(id); } if (!AX.list.length && !AX.fog && !AX.fogT) return; tk++; { const R = G.GLR && G.GLR.hd; AX.calm += ((R && R.nr ? 0 : 1) - AX.calm) * 0.05; } AX.fog += cl(AX.fogT - AX.fog, -0.0025, 0.0025); AX.nt += ((G.MAPFX && G.MAPFX.dark ? G.MAPFX.dark() : 0) - AX.nt) * 0.05; windStep(); row0();
    const Z = SC.view().Z, cx = SC.cam.x, cy = SC.cam.y, dcx = lcx === null ? 0 : (cx - lcx) * Z, dcy = lcy === null ? 0 : (cy - lcy) * Z; lcx = cx; lcy = cy; const jump = Math.abs(dcx) > W() * 0.5;
    /* 補、收：每 2 格調一顆；落下來的從上面補，其他的慢慢淡進來 */
    if (tk % 2 === 0) { const C = {}; for (const p of AX.list) if (!p.once && !p.bye) C[p.name] = (C[p.name] || 0) + 1; for (const q in AX.tn) for (let i = Math.min(2, AX.tn[q] - (C[q] || 0)); i > 0; i--) { const p = newP(q, !FALL[q]); p.fi = 0; AX.list.push(p); } for (const q in C) if (C[q] > (AX.tn[q] || 0)) for (let i = Math.min(2, C[q] - (AX.tn[q] || 0)), g = 0; i > 0 && g < 40; g++) { const p = AX.list[(Math.random() * AX.list.length) | 0]; if (p.name === q && !p.bye && !p.once) { p.bye = 1; i--; } } }
    const cm = 0.6 + 0.4 * AX.calm, wk = AX.wind;
    for (let i = 0; i < AX.list.length; i++) { const p = AX.list[i], T = p.T; p.fi = p.bye ? p.fi - 0.016 : Math.min(1, p.fi + 0.02); if (p.fi <= 0 && p.bye) { AX.list.splice(i--, 1); continue; } p.a9 = p.fi * (FRONT[p.name] ? 1 : A3[p.L3] * (p.L3 === 2 ? AX.calm : cm));   /* 打鬥時中間那層淡一點、鏡頭前的收掉 */
      let g = 0; if (p.L3 < 2) { const q = SC.toScreen(p.rx, p.gy); if (!jump) { p.x += q.x - p.px; p.y += q.y - p.gY; if (p.y0 !== undefined) p.y0 += q.y - p.gY; } p.px = q.x; p.gY = q.y; g = gust(cx + (p.x - W() / 2) / RW.h, p.gy); } else { const m = FRONT[p.name] ? p.z * 0.9 : 1.5 * RW.h / Z; p.x -= dcx * m; p.y -= dcy * m; g = gust(cx, G.H.y); }
      p.x += p.kx; p.y += p.ky; p.kx *= 0.9; p.ky *= 0.9; p.wd = (wk + g * 1.25) * T.wind; const out = T.step(p, p.wd); if (p.up) { p.vy += 0.045; if (p.vy >= p.v0) { p.vy = p.v0; p.up = 0; } }
      if (!p.once && !T.respawn) { const g9 = p.mg || 90; if (p.x < -g9) p.x += W() + g9 * 2; else if (p.x > W() + g9) p.x -= W() + g9 * 2; }   /* 左右繞回來 */
      if (p.L3 < 2 && !T.low && p.y >= p.gY) { if (FALL[p.name] && !p.up) { landed(p); if (p.once || p.bye) { AX.list.splice(i--, 1); continue; } AX.list[i] = newP(p.name, false); continue; } p.y = p.gY - 1; if (p.vy > 0) p.vy = -p.vy; if (p.hd !== undefined) p.hd = -Math.abs(p.hd); }
      if (p.once) { if (out || p.x < -120 || p.x > W() + 160) { AX.list.splice(i--, 1); continue; } } else if (out || p.y < -120 || p.y > Hh() + 120 || (!p.mg && (p.x < -140 || p.x > W() + 140))) AX.list[i] = newP(p.name, false); }
    /* 陣風掃到樹：葉子從樹上飛下來 */
    if (TREES.length && tk % 9 === 0 && Math.random() < 0.55 && AX.list.length < 230) { const q = AX.conf[0].find(v => LEAFY[v]); if (q && AX.tn[q]) { const v = pick(TREES), mx = (v[0] + v[2]) / 2; if (gust(mx, v[3]) > 0.45) { const X = rnd(v[0], v[2]), Y = rnd(v[1], v[1] + (v[3] - v[1]) * 0.7), a = SC.toScreen(X, Y); if (a.x > -40 && a.x < W() + 10 && a.y > -20 && a.y < Hh()) { const bk = v[3] <= RW.yt + 16, p = newP(q, false, bk ? 0 : 1, bk ? RW.yt + 6 : cl(v[3], RW.y0, RW.y1)); if (a.y < p.gY - 12) { Object.assign(p, { x: a.x, y: a.y, once: 1, fi: 0, kx: rnd(0.5, 1.6) }); AX.list.push(p); } } } } }
    /* 地上的 */
    HB.length = 0; { for (const o of [G.H].concat((G.PARTY && G.PARTY.list) || [], G.E)) { if (!(o.x > -900) || HB.length > 7) continue; const d = o._wx === undefined ? 0 : Math.hypot(o.x - o._wx, o.y - o._wy); o._wx = o.x; o._wy = o.y; if (d > 0.5 && d < 40) HB.push([o.x, o.y, Math.sign(o.x - (o._wx0 === undefined ? o.x : o._wx0)) || (o.face || 1)]); o._wx0 = o.x; } }
    for (let i = AX.land.length - 1; i >= 0; i--) { const q = AX.land[i]; if (++q.t > q.L) { AX.land.splice(i, 1); continue; } if (q.w) { q.x += 0.12; q.r += 0.004; continue; } const g = gust(q.x, q.y); if (g > 0.8 && Math.random() < 0.012) { lift(i, rnd(1.5, 3), rnd(-1.5, -0.8)); continue; } if (g > 0.6) q.x += g * 0.35; const b = HB.find(v => Math.abs(v[0] - q.x) < 20 && Math.abs(v[1] - q.y) < 9); if (b && Math.random() < 0.3) lift(i, b[2] * rnd(0.6, 1.8), rnd(-1.4, -0.7)); }
    const rain = (AX.tn.rain || 0) > 20; for (let i = AX.splash.length - 1; i >= 0; i--) if (++AX.splash[i].t > AX.splash[i].L) AX.splash.splice(i, 1);
    if (rain) { const C = waterCells(); if (C.length) for (let i = 0; i < 3; i++) { const v = C[(Math.random() * C.length) | 0], a = SC.toScreen(v[0], v[1]); if (a.x > -10 && a.x < W() + 10 && a.y > 0 && a.y < Hh()) splash(v[0], v[1], 1, 0.9); } } if (rain || AX.wet > 0) dripStep(rain); else if (AX.drip.length) AX.drip.length = 0;
    /* 浪沫：每 3～6 秒打上來一陣；瀑布底下一直有水霧 */
    if (AX.conf[0].includes('spray') && G.MAPFX && !(G.MAPFX.indoor && G.MAPFX.indoor(id)) && Math.random() < 1 / 250) { const p = newP('foam', false), w = rnd(130, 220); Object.assign(p, { k: 'foam', f: (Math.random() * 4) | 0, w, x: rnd(W() * 0.1, W() * 0.95), y: Hh() + 6, age: 0, life: rnd(46, 64), a: 0.9, once: 1 }); AX.list.push(p); }
    if (FALLS.length && tk % 34 === 0) { const v = pick(FALLS), p = newP('foam', false, 0), a = SC.toScreen(rnd(v[0], v[2]), v[3]); p.L3 = 0; p.gy = RW.yt; p.rx = SC.cam.x; { const q = SC.toScreen(p.rx, p.gy); p.px = q.x; p.gY = q.y; } Object.assign(p, { k: 'fall', f: (Math.random() * 4) | 0, w: cl((v[2] - v[0]) * RW.h * 1.7, 60, 230), x: a.x, y: a.y + 6, age: 0, life: rnd(130, 190), a: 0.5, once: 1 }); AX.list.push(p); }
    /* 遠方的閃電（217 MF.fl 決定什麼時候打）：只打在看得到天空的地方 */
    { const f = G.MAPFX && G.MAPFX.fl > 0 ? G.MAPFX.fl : 0; if (!f) { AX.bolt = null; if (tk % 60 === 0 && G.MAPFX && G.MAPFX.cur && G.MAPFX.cur.flash) skyOf(); } else if (!AX.bolt) { const S9 = skyOf().filter(v => { const q = SC.toScreen(v[0], v[1]); return q.x > 30 && q.x < W() - 30 && q.y > 46; }), c9 = S9.length ? pick(S9) : null; AX.sky = S9; AX.bolt = c9 ? { f: (Math.random() * 4) | 0, x: c9[0], h: c9[1], fx: Math.random() < 0.5 ? -1 : 1 } : { h: 0 }; } } }
  /* 這張圖哪裡是天空（遠山、雲霧也算）：用 64×64 的縮圖，4×4 一塊看平均：不偏綠、不偏黃褐；從上往下連續不到兩塊的不算 */
  let SKYC = null, skyK = ''; const skyOf = () => { if (skyK === SC.id + (SC.img && SC.img._st || '') && SKYC) return SKYC; const o = G.GLR && G.GLR.small && SC.img ? G.GLR.small(SC.img) : null; if (!o || !o.fx) return []; skyK = SC.id + (SC.img && SC.img._st || ''); SKYC = []; const d = o.fx, L = i => d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
    for (let X = 1; X < 15; X++) { let Y = 0; for (; Y < 9; Y++) { let r = 0, g = 0, b = 0, v = 0; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const i = ((Y * 4 + y) * 64 + X * 4 + x) * 4; r += d[i]; g += d[i + 1]; b += d[i + 2]; v += Math.abs(L(i) - L(i + 4)); } r /= 16; g /= 16; b /= 16; v /= 16; if (v > 20 || g > b + 9 || r > b + 28) break; } if (Y >= 2) SKYC.push([(X + 0.5) / 16 * SC.def.w, Y / 16 * SC.def.h]); } return SKYC; };
  AX.push = function (x, y, pow) { if (!AX.on) return; const R = 90 + pow * 50; for (const p of AX.list) { const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy); if (d > R || d < 1) continue; const f = (1 - d / R) * pow * 5 * p.z; p.kx += dx / d * f; p.ky += dy / d * f * 0.7 - f * 0.25; } if (AX.land) for (let i = AX.land.length - 1; i >= 0; i--) { const q = AX.land[i], a = SC.toScreen(q.x, q.y), d = Math.hypot(a.x - x, a.y - y); if (!q.w && d < R * 0.8) lift(i, Math.sign(a.x - x) * rnd(1, 3) * pow, rnd(-1.8, -0.9)); } };
  /* ---------- 畫在人物之間 ---------- */
  /* 每一顆的明暗、色溫（hue）：雨、雪、火星、光點、霧、沙都有 */ const TONE9 = q => { const R = G.GLR; if (R && R.tone && R.pass) R.tone(q); }, NOZ = () => { const R = G.GLR; if (R && R.zset) R.zset(null); }, scr = fn => { const c = G.ctx, k = G.cv.width / G.LW; c.save(); c.setTransform(k, 0, 0, k, 0, 0); try { fn(c); } finally { c.restore(); } }, HDZ = (y, s) => { const R = G.GLR; if (R && R.hd && R.hd.on) R.zset(y, s); };
  function layer(L3, a, b, y) { scr(c => { let add = 0; for (const p of AX.list) if (p.L3 === L3 && (L3 === 0 || (p.gy >= a && p.gy < b))) { if (p.T.add) { add = 1; continue; } if ((L3 || p.name === 'snow' || p.name === 'rain') && !p.T.low && p.name !== 'foam') HDZ(y, p.name === 'rain' || p.name === 'snow' ? 2 : 1); else NOZ();   /* 雨雪自己亮、葉子和灰當人物照光；遠的、霧、沙不寫遠近，跟著後面的景一起有霧、一起糊 */ c.save(); TONE9(p.tq); p.T.draw(c, p, p.wd); if (p.tq) TONE9(null); c.restore(); } if (add) { HDZ(y, 2); c.globalCompositeOperation = 'lighter'; for (const p of AX.list) if (p.T.add && p.L3 === L3 && (L3 === 0 || (p.gy >= a && p.gy < b))) { TONE9(p.tq); p.T.draw(c, p, p.wd); } TONE9(null); } }); }
  function boltLayer() { const B = AX.bolt, f = (G.MAPFX && G.MAPFX.fl) || 0, a = f > 16 ? 1 : f > 10 ? 0.12 : f > 2 ? (f - 2) / 8 * 0.8 : 0; if (!(a > 0)) return; scr(c => { NOZ(); const q = SC.toScreen(B.x, B.h), h = Math.max(70, Math.min(SC.toScreen(0, RW.yt).y * 0.8, q.y) + 24); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; c.translate(q.x, -16 + h / 2); c.scale(B.fx, 1); pic(c, 'bolt', B.f, 0, 0, h * 0.625, h); pic(c, 'bolt', B.f, 0, 0, h * 0.625, h); }); }
  function groundLayer() { scr(c => { for (const q of AX.land) { const a = SC.toScreen(q.x, q.y), k = SC.zAt(q.y) / RW.h; if (a.x < -20 || a.x > W() + 20) continue; HDZ(q.y, 1); c.save(); c.translate(a.x, a.y); c.scale(k, k * 0.45); c.rotate(q.r); c.globalAlpha = 0.95 * Math.min(1, (q.L - q.t) / 50); TONE9(q.tq); pic(c, q.k, q.f, 0, 0, q.s); if (q.tq) TONE9(null); c.restore(); }
      for (const s of AX.splash) { const e = s.e, q = e && e.f(s.x, s.y), a = e ? { x: q[0], y: q[1] } : SC.toScreen(s.x, s.y), k = (e ? (e.o ? q[2] : SC.zAt(e.g)) : SC.zAt(s.y)) / RW.h * s.k, u = s.t / s.L; if (a.x < -20 || a.x > W() + 20) continue; HDZ(e ? e.g : s.y, 2); c.globalAlpha = (1 - u * 0.4) * (1 - 0.3 * AX.nt); if (s.w) pic(c, 'rip', u * 7.9, a.x, a.y, 34 * k); else pic(c, 'spl', u * 7.9, a.x, a.y - 12 * k, 26 * k); }
      if (AX.drip.length) dripDraw(c, 0); }); }
  const seen = () => AX.on && lvl() > 0 && G.mode === 'play' && SC.id && AX.sid === SC.id && AX.tn;
  function sorted(L) { if (!seen()) return; row0(); const { yt, y0, y1 } = RW, n = 5, d = (y1 + 24 - y0) / n; if (AX.bolt && AX.bolt.h) L.push({ y: -2e6, ry: yt, fx: 1, oc: { fn: boltLayer } }); if (AX.land.length || AX.splash.length || AX.drip.length) L.push({ y: -1e6, ry: yt, fx: 1, oc: { fn: groundLayer } }); { const S = new Set(); for (const d of AX.drip) if (d.e.o && !S.has(d.e.o)) { const o = d.e.o; S.add(o); L.push({ y: o, ry: d.e.g, fx: 1, oc: { fn: () => scr(c => dripDraw(c, o)) } }); } } L.push({ y: yt + 0.2, ry: yt, fx: 1, oc: { fn: () => layer(0, 0, 0, yt) } }); for (let i = 0; i < n; i++) { const a = y0 + i * d, b = i === n - 1 ? 1e9 : a + d; L.push({ y: a + d * 0.5, fx: 1, oc: { fn: () => layer(1, i ? a : -1e9, b, a + d * 0.5) } }); } }
  (function hkO() { if (!G.OCC || !G.OCC.add) return G.WAIT(hkO, 60); const a0 = G.OCC.add; G.OCC.add = function (L) { a0.call(this, L); try { sorted(L); } catch (x) { if (!AX.err3) { AX.err3 = 1; console.warn('ambient sort', x); } } }; })();
  /* ---------- 霧 ---------- */
  let FXA = null, FOGT = null; (function ld() { if (!G.ASSET || !G.ASSET.img) return G.WAIT(ld, 120); G.ASSET.img('ink_fx', 'a/ui/ink_fx.webp').then(im => { FXA = im; }).catch(() => {}); })();
  let FOGC = null, fogK = 0;
  function fogTex() { if (FOGT || !FXA) return FOGT; return (FOGT = mk(179, 69, g => { g.drawImage(FXA, 129, 335, 179, 69, 0, 0, 179, 69); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#f2efe8'; g.fillRect(0, 0, 179, 69); })); }
  const FOG = Array.from({ length: 5 }, (_, i) => ({ x: i / 5, y: 0.84 + (i % 2) * 0.06, w: 0.55 + (i % 3) * 0.2, sp: 0.00045 + (i % 3) * 0.00025, fx: i % 2 }));
  function draw() { const c = G.ctx, t = G.t; if (lvl() <= 0) return;
    for (const p of AX.list) { if (p.L3 !== 2 || p.T.add) continue; c.save(); TONE9(p.tq); p.T.draw(c, p, p.wd); if (p.tq) TONE9(null); c.restore(); }
    c.save(); c.globalCompositeOperation = 'lighter'; for (const p of AX.list) if (p.L3 === 2 && p.T.add) p.T.draw(c, p, p.wd); c.restore();
    const F = fogTex(); if (F && AX.fog > 0.01 && AX.fogN !== 0 && !(G.GLR && G.GLR.hd && G.GLR.hd.on && G.GLR.hd.fg)) {   /* 立體模型感開著時，霧有前後，由 219 畫 */   /* r3.340.0：霧帶先疊在 1/3 解析度的小畫布，再一次貼上（原本 5 條各自全尺寸貼，重疊 5 層） */
      const y0 = Math.floor(Hh() * 0.3), fw = Math.ceil(W() / 3), fh = Math.ceil((Hh() - y0) / 3); if (!FOGC) FOGC = document.createElement('canvas'); let fresh = false; if (FOGC.width !== fw || FOGC.height !== fh) { FOGC.width = fw; FOGC.height = fh; fresh = true; }
      if (fresh || (fogK = (fogK + 1) % 3) === 0) { const g = FOGC.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, fw, fh); g.setTransform(1 / 3, 0, 0, 1 / 3, 0, -y0 / 3);   /* r3.639.0：霧帶移動很慢，每 3 格才重疊一次（原本每格重畫＋重新上傳顯示卡） */
      for (const m of AX.fogN ? FOG.slice(0, AX.fogN) : FOG) { const w = W() * m.w, x = ((m.x - t * m.sp) % 1 + 1) % 1 * (W() + w) - w / 2, y = Hh() * m.y + Math.sin(t * 0.01 + m.x * 9) * 4; g.globalAlpha = AX.fog * 0.7; g.save(); g.translate(x, y); if (m.fx) g.scale(-1, 1); g.drawImage(F, -w / 2, -w * 0.16, w, w * 0.32); g.restore(); } }
      c.save(); c.globalAlpha = 1; c.imageSmoothingQuality = 'low'; c.drawImage(FOGC, 0, y0, W(), Hh() - y0); c.restore(); } }   /* 柔邊霧放大用低品質插值就夠（高品質在手機很貴） */
  /* 掛點：世界畫完（SC.end 前），換成畫面座標來畫；每格更新掛在 UI.step */
  (function hk() { if (!SC.end || !G.UI || !G.UI.step) return G.WAIT(hk, 60);
    const e0 = SC.end; SC.end = function () { if (AX.on && G.mode === 'play' && SC.id) { const ctx = G.ctx; ctx.save(); ctx.setTransform(G.cv.width / G.LW, 0, 0, G.cv.height / G.LH, 0, 0); try { draw(); } catch (x) { if (!AX.err) { AX.err = 1; console.warn('ambient', x); } } ctx.restore(); } return e0.apply(this, arguments); };
    const s0 = G.UI.step; G.UI.step = function () { const r = s0.apply(this, arguments); if (AX.on && G.mode === 'play' && SC.id && !(G.MENU && G.MENU.open)) try { step(); } catch (x) { if (!AX.err2) { AX.err2 = 1; console.warn('ambient step', x); } } return r; }; })();
}));

/* ■ 217_mapfx
 * 說明    : 1. 表 TAB：場景 id → '粒子|霧帶|色調|光|地面|選項'（逐張看圖分類；新地圖沒列到就照 215 的章節預設）。
 *              選項：w 地面濕（腳步、打擊改水花）、W 強風（陣風多、常態往左吹）、f 遠雷閃光、h 主角身邊補光（暗圖）。
 *           2. 粒子：接到 215 的 setup（AX.pick），另加「花瓣」一種（櫻色，借落葉動態）。
 *           3. 色調：14 種（暖、黃昏、夜、洞窟、黃泉、暴風、陰天、雪、高空、沼澤、紫霧、室內、冷、黎明），淡淡疊色＋暗角。
 *           4. 光：日光（左上暖光暈）、光束（斜射光柱，慢慢晃）、樹影光斑（地面亮斑，跟著鏡頭）、主角補光、遠雷閃光（6～14 秒一次，亮度壓低）。
 *           5. 地面：走路揚起對應顏色的塵（土、石、沙、雪、木、泥），濕地／水面改水圈；打中敵人時腳下也揚塵或濺水。
 *           6. 跟著設定頁「天候效果」：關＝全部不畫；數量乘畫質。
 * 依賴    : 215_ambient（AMBX：pick、E、glow、sprites）、02_scene（SC.end、toScreen、depth、view）、03_actors（damageOni）
 */
G.MOD(1990, '217_mapfx', (function () {
  'use strict';
  const SC = G.SC, AX = G.AMBX, rnd = G.FN.rnd;
  if (!AX) return;
  const lvl = () => { const D = G.SAVE && G.SAVE.data; const v = D && D.amb !== undefined ? D.amb : 2; return [0, 0.5, 1, 1.5, 2.5][v] || 0; };
  /* ---------- 1. 逐張地圖表（199 個場景 id；同一張底圖的場景設定相同；編號 M001～M164 依底圖，見專案文件 MAP_FX_TABLE_v2） ---------- */
  const TAB = G.DATA['217_mapfx'].TAB;
  /* ---------- 夜晚的燈和窗（地圖座標） ----------
   * w＝會透光的窗、門：[左, 上, 右, 下(, 亮度)]，斜的窗給四個角 [左上x,y, 右上x,y, 左下x,y, 右下x,y(, 亮度)]；l＝燈：[x, y, 照多遠, 多亮(, 1＝爐火的橘色)]；
   * p＝晚上才擺出來的燈籠柱 [x, y]（房子沒有紙窗、光沒有來源的地方）；n:1＝圖本身就是夜景，只補燈光（人走過會亮、影子跟著轉） */
  const LAMP = G.DATA['217_mapfx'].LAMP;
  LAMP.hub_city = { l: LAMP.hub_city_night.l, w: LAMP.hub_city_rebuild.w };   /* 白天的圖在劇情裡轉成晚上時用 */
  const MF = G.MAPFX = { TAB, LAMP, cur: null, sid: null, puffs: [], rings: [], fl: 0, flT: 400, dap: [], hx: null, hy: null, acc: 0 };
  /* 粒子營火：火舌（sx_nd_flame）一片片往上竄、淡掉，加火星（sx_nd_ember）與淡煙（sx_nd_smoke），底下暖光忽明忽暗。
   * MF.fire(鍵, x 火堆中心, y 火底, w 火堆寬)：每一格在地面層呼叫；圖還沒到回 false（呼叫的地方可以先畫舊圖） */
  const FI = {}, FT = {}, FE = {}, fim = n => { let i = FI[n]; if (!i) { i = FI[n] = new Image(); i.src = 'a/p/sx_nd_' + n + '.png?v=' + G.VER; } return i.complete && i.naturalWidth ? i : null; };
  const ftint = (n, col) => { const k = n + col; if (FT[k]) return FT[k]; const im = fim(n); if (!im) return null; const z = Math.min(1, 300 / im.naturalWidth), c = document.createElement('canvas'); c.width = Math.ceil(im.naturalWidth * z); c.height = Math.ceil(im.naturalHeight * z); const g = c.getContext('2d'); g.drawImage(im, 0, 0, c.width, c.height); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return (FT[k] = c); };
  MF.fire = function (key, x, y, w) { const A = ftint('flame', '#ff5410'), B = ftint('flame', '#ffa02e'), C = ftint('flame', '#fff0b8'), M = ftint('ember', '#ffb050'), K = ftint('smoke', '#2a2320'); if (!A || !B || !C) return false; const c = G.ctx, t = G.t, R = Math.random; let q = FE[key]; if (!q || t - q.t > 30 || t < q.t) { q = FE[key] = { t, L: [], E: [], S: [] }; for (let i = 0; i < 7; i++) q.L.push({ x: (R() - 0.5) * 0.5, t: i * 7, n: 40 + R() * 16, s: 0.7 + R() * 0.45, f: R() < 0.5, l: R() - 0.5 }); }
    for (let d = Math.min(3, t - q.t); d > 0; d--) { for (const L of [q.L, q.E, q.S]) for (let i = L.length - 1; i >= 0; i--) if (++L[i].t > L[i].n) L.splice(i, 1);
      if (q.L.length < 8 && R() < (q.L.length < 6 ? 0.5 : 0.16)) q.L.push({ x: (R() - 0.5) * 0.55, t: 0, n: 36 + R() * 20, s: 0.7 + R() * 0.45, f: R() < 0.5, l: R() - 0.5 }); if (q.E.length < 14 && R() < 0.22) q.E.push({ x: (R() - 0.5) * 0.6, t: 0, n: 45 + R() * 45, v: 0.9 + R() * 0.9, p: R() * 6, s: 0.5 + R() * 0.8 }); if (q.S.length < 3 && R() < 0.02) q.S.push({ x: (R() - 0.5) * 0.3, t: 0, n: 110, f: R() < 0.5 }); } q.t = t;
    c.save(); const fk = 0.85 + 0.1 * Math.sin(t * 0.21) + 0.05 * Math.sin(t * 0.57), gl = c.createRadialGradient(0, 0, 0, 0, 0, w * 1.7); gl.addColorStop(0, 'rgba(255,150,60,' + 0.42 * fk + ')'); gl.addColorStop(0.4, 'rgba(255,100,30,' + 0.18 * fk + ')'); gl.addColorStop(1, 'rgba(255,80,20,0)'); c.globalCompositeOperation = 'lighter'; c.save(); c.translate(x, y - w * 0.12); c.scale(1, 0.62); c.fillStyle = gl; c.fillRect(-w * 1.7, -w * 1.7, w * 3.4, w * 3.4); c.restore();
    if (K) { c.globalCompositeOperation = 'source-over'; for (const p of q.S) { const u = p.t / p.n, z = w * (0.5 + u * 0.7); c.globalAlpha = 0.22 * Math.sin(Math.PI * u); c.drawImage(K, x + p.x * w - z / 2 + u * w * 0.15, y - w * (0.75 + u * 0.9) - z / 2, z, z * K.height / K.width); } c.globalCompositeOperation = 'lighter'; }
    const tongue = (im, p, k, a) => { const u = p.t / p.n, h0 = w * 0.98 * p.s * k * (0.72 + 0.5 * u), ww = w * 0.95 * p.s * k * (1.02 - 0.42 * u), al = Math.min(1, u * 5) * Math.pow(1 - u, 0.75) * a; if (al < 0.02) return; c.globalAlpha = al; c.save(); c.translate(x + p.x * w * (1 - u * 0.6), y - w * 0.1 * u * k + w * 0.04); c.transform(1, 0, p.l * 0.22 + Math.sin(t * 0.09 + p.n) * 0.07, 1, 0, 0); if (p.f) c.scale(-1, 1); c.drawImage(im, -ww * 0.44, -h0 * 0.97, ww, h0); c.restore(); };   /* 火舌：底寬上窄、越竄越高、左右擺 */
    for (const p of q.L) tongue(A, p, 1, 0.62); for (const p of q.L) tongue(B, p, 0.74, 0.6); for (const p of q.L) tongue(C, p, 0.46, 0.5);
    if (M) for (const p of q.E) { const u = p.t / p.n, z = w * 0.34 * p.s * (1 - u * 0.5); c.globalAlpha = Math.min(1, u * 6) * (1 - u); c.drawImage(M, x + p.x * w * (0.6 + u) + Math.sin(p.p + p.t * 0.12) * w * 0.05 - z / 2, y - w * 0.3 - p.v * p.t * w / 90 - z / 2, z, z * M.height / M.width); }
    c.restore(); return true; };
  /* 白天、晚上各有一張圖的地方：原本畫的是晚上（a/m/<代號>），白天另有 a/m/<代號>_day（348 換圖），表 DAY＝白天那張的粒子、霧、色調。照時鐘換，走在裡面時慢慢淡過去；
   * DAYN＝劇情一定要在晚上演的那幾段（地圖: 任務，冒號後面＝第幾步），演完就照時鐘 */
  const DAY = G.DATA['217_mapfx'].DAY, DAYN = G.DATA['217_mapfx'].DAYN; MF.DAY = DAY;
  MF.pic = id => DAY[id] && PRO() && FREE() && !MF.nightAt(MF.clk()) ? 'day' : '';
  const dayNow = id => !!DAY[id] && (id === SC.id && SC.img ? SC.img._st === 'day' : MF.pic(id) === 'day');
  const needN = id => { const L = DAYN[id], Q = G.QST; return !!L && !!Q && !!Q.active && L.split(' ').some(v => { const [q, st] = v.split(':'), a = Q.active(q) && (G.SAVE.data.qs || {})[q]; return !!a && (!st || st.split(',').includes(String(a.s))); }); };
  function parse(id) { const s = dayNow(id) ? DAY[id] : TAB[id]; if (!s) return null; const [p, f, t, l, g, o] = s.split('|');
    return { parts: p.split(','), fog: +f, tone: t, light: l, ground: g, wet: o.includes('w') || g === 'water', wind: o.includes('W'), flash: o.includes('f'), hero: o.includes('h') }; }
  MF.conf = parse;
  /* 屋裡的圖（表上沒寫 interior 的）：不起霧、不飄葉子。寫 interior 的本來就沒有 */
  const IND = new Set(['T_dojo', 'SZ16', 'SZ21', 'G11', 'E06', 'W_R09_02', 'W_R09_05', 'A_TRIAL_YATA', 'A_HID_KATASHIRO']); MF.indoor = id => { if (IND.has(id)) return true; const c = MF.sid === id ? MF.cur : parse(id); return !!c && c.tone === 'interior'; };
  /* 背景畫得到太陽或月亮的圖：在整張圖寬的幾分之幾（0＝最左）。影子從那裡往外倒；沒寫的＝光從背景左上方照下來（219 skyV） */
  MF.SUN = G.DATA['217_mapfx']['MF.SUN'];
  for (const id in DAY) if (id in MF.SUN) { const v = MF.SUN[id]; Object.defineProperty(MF.SUN, id, { enumerable: true, get: () => dayNow(id) ? undefined : v }); }   /* 白天那張沒畫太陽 */
  /* 白天轉晚上（r3.868.0）。dark()＝這一格多暗；dn()＝要不要轉（晚上，）。顏色、月光、燈光在 219 立體模型感那一步算；不支援的手機用舊的整片壓暗 */
  const OUTT = /^(day|warm|dusk|dawn|overcast|cool|snow|sky|swamp|storm|rainy)$/;
  MF.isN = id => { const c = MF.sid === id ? MF.cur : parse(id); return /night|_n$/i.test(id) || !!(c && /night|yakou|cave|under/.test(c.tone || '')) || (id === 'hub_mountain' && !!G.HILLN && G.HILLN.cur === 'n') || (id === 'hub_city' && !!G.HUBV && G.HUBV.cur === 'night') || (id === SC.id && !!SC.img && /^(night|moon)$/.test(SC.img._st || '')); };   /* 最後一項：劇情換成夜景圖的（醉仙湖滿月、九黎寨深夜） */
  /* 一天（r3.870.0）：20 分鐘一輪，前 10 分白天、後 10 分夜晚，存在 SAVE.data.clk（第幾分鐘）。光、影子照 clk 即時變；店家、路人、有夜景圖的城照 SAVE.data.tod（1＝晚上），換地圖時才更新。天下爭霸的合戰、攻寨不受影響 */
  const FREE = () => !(G.TK && G.TK.LIVE && G.TK.LIVE.on) && !(G.CAMP && G.CAMP.on), PRO = () => !!(G.SAVE && G.SAVE.data && G.SAVE.data.flags && G.SAVE.data.flags.prologue);
  MF.tod = () => !!(G.SAVE && G.SAVE.data && (G.SAVE.data.tod | 0) === 1) && FREE();
  MF.clk = () => { const d = G.SAVE.data; if (!(d.clk >= 0 && d.clk < 20)) d.clk = d.tod ? 12 : 3; return d.clk; };
  MF.nightAt = m => m >= 10.9 && m < 19.1; MF.isNight = () => PRO() && FREE() && MF.nightAt(MF.clk());
  /* 每個時刻的光：[分, 夜色 0～1, 亮處的光 r g b, 暗處的光 r g b]，中間慢慢過去 */
  const CYK = [[0, 0.42, 0.7, 0.58, 0.44, 0.33, 0.38, 0.53], [0.9, 0, 0.78, 0.65, 0.45, 0.35, 0.4, 0.54], [2.2, 0, 0.84, 0.71, 0.48, 0.36, 0.42, 0.55], [6.8, 0, 0.84, 0.71, 0.48, 0.36, 0.42, 0.55], [8.4, 0, 0.88, 0.68, 0.4, 0.34, 0.39, 0.52], [9.3, 0.12, 0.79, 0.61, 0.3, 0.29, 0.36, 0.48], [10.2, 0.62, 0.48, 0.42, 0.31, 0.25, 0.32, 0.49], [11, 1, 0.3, 0.27, 0.3, 0.27, 0.31, 0.5], [19, 1, 0.3, 0.27, 0.3, 0.27, 0.31, 0.5], [20, 0.42, 0.7, 0.58, 0.44, 0.33, 0.38, 0.53]], CYO = { m: -1, n: 0, su: [0, 0, 0], am: [0, 0, 0], u: 0, a: 1, moon: false };
  /* → n 夜色、su／am 光色、u 太陽（月亮）在天上的位置（0 左～1 右）、a 影子濃淡（剛升起、快落下時淡掉，太陽換成月亮時影子才不會跳）、moon 現在是月光 */
  MF.cyc = m => { const O = CYO; if (m === O.m) return O; O.m = m; let i = 0; while (i < CYK.length - 2 && CYK[i + 1][0] <= m) i++; const A = CYK[i], B = CYK[i + 1], q = (m - A[0]) / (B[0] - A[0]), g = j => A[j] + (B[j] - A[j]) * q; O.n = g(1); for (let j = 0; j < 3; j++) { O.su[j] = g(2 + j); O.am[j] = g(5 + j); }
    O.moon = m >= 10.3 && m < 19.7; O.u = O.moon ? (m - 10.3) / 9.4 : (m >= 19.7 ? m - 19.7 : m + 0.3) / 10.6; O.a = Math.min(1, Math.min(O.u, 1 - O.u) * 14); return O; };
  /* 這一格照第幾分鐘算光；這張圖沒有早晚（洞裡、屋裡、本來就是夜景）＝undefined */
  MF.now = () => { const id = SC.id; if (!id || !PRO() || !FREE()) return undefined; const c = MF.sid === id ? MF.cur : parse(id); if (!c || !OUTT.test(c.tone) || MF.isN(id)) return undefined; return MF.clk(); };
  /* 現在多暗（0 白天～1 夜裡） */
  MF.dark = () => { const m = SC.id ? MF.now() : undefined; return m === undefined ? 0 : MF.cyc(m).n; };
  /* 時間只有一個（r3.876.0）：對話、任務、換地圖都不會臨時換天色。劇情一定要在晚上（早上）演的，用 MF.go 讓時鐘真的走到那時候，之後照常往下走，不會跳回去。
   * k：n 入夜、a 天快亮、d 天亮。台詞寫 sky:'n'（data/text）＝說到這句的時候走過去 */
  const GO = { n: 11.2, a: 19.5, d: 0.9 };
  MF.go = k => { const d = G.SAVE && G.SAVE.data; if (!d || !PRO() || !FREE() || GO[k] === undefined) return; const m = MF.clk(), n = MF.nightAt(m); if (k === 'n' ? n : k === 'a' ? m >= 19.1 || m < 1 : m < 8.4) return; d.clk = GO[k]; AX.sid = null; G.SAVE.markDirty(); };
  /* 這裡的事一定是晚上：任務步驟寫明夜裡、圖本身就是夜景、夜市和祭典。走進來就是晚上，留在這裡天不會亮。回憶裡的地方不算 */
  const PAST = /^Q_(kyoto_|gojo_)/; MF.only = id => { if (PAST.test(id)) return false; if (DAY[id]) return needN(id) || MF.snFor(id); const c = parse(id); return !!(c && /night|yakou/.test(c.tone)) || (id === 'hub_city' && !!G.HUBV && !!G.HUBV.fest && G.HUBV.fest()) || MF.snFor(id); };
  /* 時間往前走（09 G.step 每格叫一次；對話、劇情、選單、換場時不會叫到）。頭目戰、任務演出的時候停 */
  let tk9 = 0, nt9 = false;
  MF.tick = () => { const d = G.SAVE && G.SAVE.data, id = SC.id; if (!d || !id || !PRO() || !FREE()) return; const B = G.BOSS && G.BOSS.enc;
    if (tk9++ % 30 === 0) { nt9 = MF.only(id); if (nt9 && !MF.isNight()) MF.go('n'); }
    if ((B && !B.done) || (G.QSTAGE && G.QSTAGE.Z) || (G.QWAVE && G.QWAVE.on) || (G.XE && G.XE.busy())) return;
    wxMove(); let m = MF.clk(); if (nt9 && m > 18.8 && m < 19.1) return; const n0 = MF.nightAt(m); m += 1 / 3600; if (m >= 20) m -= 20; d.clk = m; const n1 = MF.nightAt(m); if (n1 !== n0) { AX.sid = null; G.SAVE.markDirty(); } else if (tk9 % 1800 === 0) G.SAVE.markDirty();
    /* 兩岸城、後山有自己的夜景圖：天黑、天亮時淡接過去，店家、夜攤一起換 */
    if (n1 !== !!(d.tod | 0) && tk9 % 30 === 0 && /^hub_(city|mountain)$/.test(id) && !G.E.some(e => e.hp > 0 && e.st !== 'dead' && !e.ally && !e.train)) { d.tod = n1 ? 1 : 0; AX.sid = null; SC.trans = { t: 0, to: id, at: [G.H.x, G.H.y], fn: () => 0 }; G.STORY.later(26, () => { if (G.UI.place) G.UI.place.t = 0; }); if (id === 'hub_city') G.STORY.later(40, () => G.UI.banner(n1 ? '入夜了' : '天亮了', n1 ? '店家打烊了' : '店家開門了')); } };
  /* 走進另一張圖（02，畫面全黑的時候）：到了戶外換一次天氣（進出屋子不算換圖）；那裡的事要在晚上＝時鐘走到入夜 */
  let outId = ''; const outd = id => { const c = parse(id); return !!c && !MF.indoor(id) && (OUTT.test(c.tone) || /night|yakou/.test(c.tone)); };
  MF.arrive = id => { const d = G.SAVE && G.SAVE.data; if (!d || !PRO() || !FREE()) return; if (outd(id)) { if ((outId || (outd(SC.id) ? SC.id : '')) !== id) wxNext(); outId = id; } if (MF.only(id)) MF.go('n'); };
  /* 換地圖：店家、路人照現在的時刻 */
  MF.latch = () => { const d = G.SAVE && G.SAVE.data; if (d && PRO() && FREE()) { const v = MF.nightAt(MF.clk()) ? 1 : 0; if ((d.tod | 0) !== v) { d.tod = v; G.SAVE.markDirty(); } } };
  MF.stale = () => !!DAY[SC.id] && !!SC.img && MF.sid === SC.id && MF.cst !== (SC.img._st || '');   /* 粒子、色調是照另一張圖排的 */
  MF.swapped = () => { MF.sid = null; AX.sid = null; };   /* 換了一張圖（348）：粒子、霧、色調重排 */
  MF.dn = () => MF.dark() > 0.02;
  MF.can = id => { const c = parse(id); return /^hub_(city|mountain)$/.test(id) || !!(c && OUTT.test(c.tone) && !/night|_n$/i.test(id)); };   /* 這張圖有沒有早晚之分（洞裡、屋裡、本來就是夜景的沒有） */
  /* 直接跳到早上／晚上（休息、主線）；m＝指定第幾分鐘 */
  MF.setTod = (v, q, m) => { const d = G.SAVE.data; if (m !== undefined) d.clk = m; else if (MF.nightAt(MF.clk()) !== !!v || !d.tod !== !v) d.clk = v ? 11.2 : 1; d.tod = v ? 1 : 0; G.SAVE.markDirty(); AX.sid = null; if (!q && SC.id && !SC.trans) SC.trans = { t: 0, to: SC.id, at: [G.H.x, G.H.y], fn: () => 0 }; };   /* 重新進場：店家、路人照早晚重排（q＝呼叫的人自己會換場） */
  /* 這一格的燈和窗在畫面哪裡 */
  const LO = [], FLM = [2.9, 1.18, 0.3]; let LQ = { k: '' }; const lkey = () => { const id = SC.id, v = id === 'hub_city' ? G.HUBV && G.HUBV.cur : id === 'hub_mountain' ? G.HILLN && G.HILLN.cur : ''; return id + (v ? '_' + v : ''); };
  /* 沒有手標燈的地圖：用 marks.json 標好的窗和燈（圖本身就是夜景的，窗已經畫亮，只補燈光） */
  const LAU = {}, RUIN = new Set(['E03', 'E04']), lampOf = k => { if (LAMP[k]) return LAMP[k]; if (!MK || (RUIN.has(SC.id) && dayNow(SC.id))) return null;   /* 廢村、破木屋：沒人點燈 */ if (LAMP[mkId(SC.id)] && SC.id !== mkId(SC.id)) return LAMP[mkId(SC.id)]; const n = MF.isN(SC.id) ? 1 : 0, c = k + n; if (c in LAU) return LAU[c]; const m = MF.marks(SC.id); return LAU[c] = m && (m.l || (m.w && !n)) ? (n ? { n: 1, l: m.l } : { w: (m.w || []).map(v => [v[0], v[1], v[2], v[3], Math.max(0.5, Math.min(1, 1.1 - (v[2] - v[0]) * (v[3] - v[1]) / 18000))]), l: m.l || [] }) : null; };
  const lampSet = () => { const k = lkey(), D = lampOf(k); return D && (D.n || MF.dn() || (G.GLR && G.GLR.hd && G.GLR.hd.ntk > 0.02)) ? D : null; };
  MF.glow = [];   /* 會自己發光的東西（信物雷石…）：函式回傳 [{ x, y, h, r, a, c }] */
  const LAMPS = () => (MF.lamps ? MF.lamps() : []).concat(...MF.glow.map(f => f()));
  MF.lampNow = () => { LO.length = 0; const D = lampSet(), O = G.OCC, t = G.t || 0; if (D && O && O.spot) { const l = O.on(SC.id), st = G.NIGHT ? G.NIGHT.stalls(SC.id) : [], k = lkey() + (l && l.q ? 1 : 0) + st.length + (SC.img && SC.img.src || ''); if (LQ.k !== k) LQ = { k, w: (D.w || []).map(v => { const s = v.length > 5, q = s ? v.slice(0, 8) : [v[0], v[1], v[2], v[1], v[0], v[3], v[2], v[3]]; return { q, I: v[s ? 8 : 4] || 1, s: O.spot((q[0] + q[2] + q[4] + q[6]) / 4, (q[1] + q[3] + q[5] + q[7]) / 4) }; }), l: D.l.map(v => ({ v, s: O.spot(v[0], v[1]) })).concat((D.p || []).map((p, i, A) => [p[0], p[1], A.length > 6 ? 210 : 250, A.length > 6 ? 0.55 : 0.95]).concat(st.map(s => [s[5], s[6], 230, 1])).map(p => ({ v: [p[0], p[1] - 70, p[2], p[3]], s: { g: p[1], f: (x, y) => { const a = SC.toScreen(x, y, p[1]); return [a.x, a.y, SC.zAt(p[1])]; } } }))) };
      for (const w of LQ.w) { const a = w.s.f(w.q[0], w.q[1]), b = w.s.f(w.q[2], w.q[3]), c = w.s.f(w.q[4], w.q[5]), d = w.s.f(w.q[6], w.q[7]); LO.push({ q: [a[0], a[1], b[0], b[1], c[0], c[1], d[0], d[1]], g: w.s.g, I: w.I }); }
      for (const { v, s } of LQ.l) { const p = s.f(v[0], v[1]); LO.push({ X: p[0], Y: p[1], r: v[2] * p[2], x: v[0], g: s.g, R: v[2], I: v[3] * (v[4] ? 1 + 0.07 * Math.sin(t * 0.21 + v[0]) + 0.04 * Math.sin(t * 0.57 + v[1]) : 1 + 0.03 * Math.sin(t * 0.09 + v[0]) + 0.02 * Math.sin(t * 0.23 + v[1])), c: v[4] ? FLM : null }); } }
    if (MF.dn()) for (const q of LAMPS()) { const k = SC.depth(q.y), p = SC.toScreen(q.x, q.y - G.HERO_H * q.h * k, q.y), c = String(q.c).split(',').map(v => Math.pow(v / 255, 1.6) * 2.7), R = q.r * k * 1.5; LO.push({ X: p.x, Y: p.y, r: R * SC.zAt(q.y), x: q.x, g: q.y, R, I: Math.min(1.1, q.a * 1.5), c }); }
    return LO; };
  /* ---------- 換天氣 ----------
   * 同一張圖的天氣會變：晴 '' → 陰 c → 雨 r／霧 f → 陰 → 晴，只影響畫面。存在 SAVE.data.wx＝[哪一種, 還剩幾分鐘, 有沒有打雷]，跟日夜一起走（MF.tick），換地圖不會變。
   * 雪地：雨＝大風雪、霧＝雪霧；沙漠：雨＝風沙；洞裡、屋裡、水底、地獄、本來就下雨或打雷的圖、頭目戰和劇情寫明天色的時候不套用。 */
  const WXK = ['', 'c', 'r', 'f'];   /* 晴、陰、雨、霧 */
  const WXS = { '': { su: 1, am: [1, 1, 1], sh: 1 }, c: { su: 0.6, am: [0.94, 0.98, 1.02], sh: 0.4, tn: 'overcast', ta: 0.8 }, r: { su: 0.3, am: [0.78, 0.86, 0.96], sh: 0.14, tn: 'rainy', ta: 0.8 }, f: { su: 0.62, am: [1, 1.04, 1.08], sh: 0.26, tn: 'overcast', ta: 1 }, R: { su: 0.32, am: [0.78, 0.85, 0.95], sh: 0.12, tn: 'rainy', ta: 0.4 }, S: { su: 0.7, am: [1.02, 0.95, 0.84], sh: 0.4, tn: 'sandy', ta: 1 } }, WL = { su: 1, am: [1, 1, 1], sh: 1, id: '', tn: '', ta: 0 };
  const NOWX = /^(CAMP_|WAR_|BG_|Q_run|N_EX|X_HIDE|HK_|W_R06_0[34]$|W_R09_02$|W_R11_07$|W_R12_02$|A_HID_KATASHIRO$|G10$|O03$|SZ39$|SZ45$)/, SANDY = /^SZ(22|23|24)$/; let wx7 = '', wxId = '';
  MF.wxCan = id => { const d = G.SAVE && G.SAVE.data, c = parse(id); return !(!d || !c || d.amb === 0 || !PRO() || !FREE() || !MF.can(id) || NOWX.test(id) || (SC.id === id && SC.def && SC.def.loop) || MF.rainAt === id || c.parts.includes('rain') || /storm|swamp|sky/.test(c.tone) || (id === 'hub_city' && G.HUBV && /ruin/.test(G.HUBV.cur || ''))); };
  MF.wxAt = id => { if (!MF.wxCan(id) || (G.ENDING && G.ENDING.cine)) return '';   /* 結局演出：天氣照劇本（@sky r 才下雨） */
    const d = G.SAVE.data, c = parse(id), B = G.BOSS && G.BOSS.enc; if ((B && !B.done) || (G.QSTAGE && G.QSTAGE.Z) || (G.QWAVE && G.QWAVE.on) || (G.XE && G.XE.busy())) return id === wxId && MF.wxNow !== undefined ? wx7 : '';   /* 打頭目、演任務的時候不變天：開始前下雨就一直下雨；進圖時就在演的＝晴 */ const w = MF.wxT !== undefined ? MF.wxT : (d.wx && d.wx[0]) || ''; if (!w) return ''; return c.parts.includes('snow') || c.ground === 'snow' ? (w === 'r' ? 'R' : w) : SANDY.test(id) ? (w === 'r' ? 'S' : w === 'f' ? '' : w) : w; };
  const wxStep = () => { const id = SC.id; if (!id) return; const w = MF.wxAt(id); wxId = id; if (w !== wx7 || MF.wxNow === undefined) { wx7 = w; MF.wxNow = w; } };
  /* 光慢慢變（約 3 秒），換地圖直接到位 */
  MF.wxL = () => { const id = SC.id, T = WXS[MF.wxNow || ''] || WXS[''], k = WL.id !== id ? 1 : 0.02; WL.id = id; if (WL.f !== G.t) { WL.f = G.t; WL.su += (T.su - WL.su) * k; WL.sh += (T.sh - WL.sh) * k; for (let i = 0; i < 3; i++) WL.am[i] += (T.am[i] - WL.am[i]) * k; if (WL.tn !== (T.tn || '')) { WL.ta -= k * 1.4; if (WL.ta <= 0 || k === 1) { WL.tn = T.tn || ''; WL.ta = 0; } } if (WL.tn && WL.tn === T.tn) WL.ta += (T.ta - WL.ta) * k; } return WL; };   /* tn、ta＝整片天色（TONE）和濃淡 */
  /* 換天氣：每種約 5 分鐘；時間到、走到另一張戶外的圖各抽一次——跟現在一樣的一成，其他三種各三成 */
  const wxNext = () => { const d = G.SAVE.data, k0 = (d.wx && d.wx[0]) || '', L = WXK.filter(k => k !== k0), r = Math.random(), k = r < 0.1 ? k0 : L[Math.min(2, Math.floor((r - 0.1) / 0.3))]; d.wx = [k, rnd(4.5, 5.5), k === 'r' && Math.random() < 0.3 ? 1 : 0]; G.SAVE.markDirty(); };
  const wxMove = () => { const d = G.SAVE.data; if (!d.wx) return wxNext(); d.wx[1] -= 1 / 3600; if (!(d.wx[1] > 0)) wxNext(); };
  /* 天氣 → 粒子：[種類, 霧, 各種類的倍率] */
  const wxParts = (c, w) => { const m = {}; c.wx = w; if (w === 'r') { const k = c.parts.filter(p => /leaf|maple|petal/.test(p)); c.parts = ['rain'].concat(k.slice(0, 1)); m[k[0]] = 0.5; c.fog = Math.max(c.fog, 0.24); c.wet = true; c.light = 'none'; if (MF.wxT !== undefined ? MF.wxF : G.SAVE.data.wx && G.SAVE.data.wx[2]) { c.flash = true; m.rain = 1.25; } } else if (w === 'f') { c.fog = Math.max(0.5, c.fog + 0.22); c.light = 'none'; for (const p of c.parts) m[p] = 0.6; } else if (w === 'c') { c.fog += 0.03; c.light = 'none'; for (const p of c.parts) if (p === 'mote') m[p] = 0.5; else if (/leaf|maple|petal/.test(p)) m[p] = 1.3; c.wind = c.wind || 0.6; } else if (w === 'R') { c.parts = ['snow']; m.snow = 1.9; c.fog = Math.max(0.46, c.fog); c.wind = 1.8; c.light = 'none'; } else if (w === 'S') { c.parts = ['sand', 'dust']; c.fog = Math.max(0.3, c.fog); c.wind = 1.6; c.light = 'none'; } return m; };
  AX.pick = function (id) { let wm = null; const c = parse(id); if (c && MF.rainAt === id) { c.parts = ['rain']; c.fog = 0.28; c.wet = true; c.light = 'none'; if (!MF.isNight()) c.tone = 'rainy'; } if (c && MF.isNight() && OUTT.test(c.tone) && !MF.isN(id)) { c.light = 'none'; if (!/snow|storm|rainy/.test(c.tone) && c.parts[0] !== 'rain') c.parts = [c.parts.find(p => p !== 'dust' && p !== 'mote') || 'mote', 'fly']; }   /* 晚上：沒有日光、光束，多螢火蟲 */ if (c) { const w = MF.wxAt(id); if (w) wm = wxParts(c, w); } MF.cur = c; MF.sid = id; MF.cst = SC.id === id && SC.img && SC.img._st || ''; MF.puffs = []; MF.rings = []; MF.hx = null; MF.flT = rnd(200, 500); MF.fl = 0; MF.dap = [];
    if (!c) return null; AX.wk = c.wind === true ? 2.2 : c.wind ? 1 + c.wind : 1;
    if (c.light === 'dapple') for (let i = 0; i < 11; i++) MF.dap.push({ x: rnd(0, 1200), y: rnd(0.5, 0.95), w: rnd(34, 86), ph: rnd(0, 6.28), sp: rnd(0.6, 1.4) });
    return [c.parts, c.fog, wm]; };
  /* ---------- 會動的背景（r3.871.0） ----------
   * a/m/marks.json：每張圖標好的窗 w、燈 l、水 a［種類, 流向 x, 流向 y, 多邊形］、樹和布 s［種類, 固定在上 t／下 b, 多邊形］（s 不拿來晃圖，只給落葉找樹在哪裡），座標＝地圖座標。
   * 有水的圖，進圖時照 a 畫成一張小圖（寬 418）：範圍、流向 x、流向 y、流速（煙也走這裡），219 畫地面時照它把水推著走。沒水的圖什麼都不做。 */
  let MK = null, AN = null, anV = 0; const AW = 418, SPD = { m: 20, l: 64, s: 110, r: 170, f: 250 };
  (function ldM(n) { fetch('a/m/marks.json?v=' + G.VER).then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => { MK = j; }).catch(() => { if (n < 3) setTimeout(() => ldM(n + 1), 4000); }); })(0);
  const mkId = id => { if (!MK || MK[id]) return id; const b = G.EXPLORE && G.EXPLORE.IMG[id]; if (b) return b; const m = id === SC.id && SC.img && /a\/m\/(\w+)\.webp/.exec(SC.img.src || ''); return m && MK[m[1]] ? m[1] : id; }; MF.marks = id => (MK && MK[mkId(id)]) || null;   /* 野外探索、祕境、試煉借用別張圖：照原圖的標記 */
  const boxB = (M, w, h, r) => { const T = new Float32Array(M.length), k = 1 / (2 * r + 1); for (let y = 0; y < h; y++) { let s = 0; const o = y * w; for (let x = -r; x <= r; x++) s += M[o + Math.max(0, Math.min(w - 1, x))]; for (let x = 0; x < w; x++) { T[o + x] = s * k; s += M[o + Math.min(w - 1, x + r + 1)] - M[o + Math.max(0, x - r)]; } } for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += T[Math.max(0, Math.min(h - 1, y)) * w + x]; for (let y = 0; y < h; y++) { M[y * w + x] = s * k; s += T[Math.min(h - 1, y + r + 1) * w + x] - T[Math.max(0, y - r) * w + x]; } } return M; };
  function animBuild(m, k) { const W = SC.def.w, H = SC.def.h, w = AW, h = Math.round(AW * H / W), q = w / W, N = w * h, A = new Uint8Array(N * 4), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true });
    const poly = (p, s) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) i ? g.lineTo(p[i] * q, p[i + 1] * q) : g.moveTo(p[0] * q, p[1] * q); g.closePath(); g.fill(); if (s) { g.lineWidth = s; g.lineJoin = 'round'; g.stroke(); } }, grab = () => g.getImageData(0, 0, w, h).data, cl = v => v < 0 ? 0 : v > 1 ? 1 : v;
    g.fillStyle = '#fff'; for (const a of m.a) poly(a[3]); let d = grab(); const M = new Float32Array(N); for (let i = 0; i < N; i++) M[i] = d[i * 4 + 3] / 255; boxB(boxB(M, w, h, 2), w, h, 1);
      try { g.clearRect(0, 0, w, h); g.drawImage(SC.img, 0, 0, w, h); const e = grab(), K = new Float32Array(N).fill(1); const BC = []; for (let c = 0; c < 3; c++) { const T = new Float32Array(N); for (let i = 0; i < N; i++) T[i] = e[i * 4 + c]; BC.push(boxB(T, w, h, 9)); } const still = z => { for (let i = 0, j = 0; i < N; i++, j += 4) if (z[j + 3] > 8) { const d = Math.abs(e[j] - BC[0][i]) + Math.abs(e[j + 1] - BC[1][i]) + Math.abs(e[j + 2] - BC[2][i]); K[i] = 1 - cl((d - 34) / 24); } }; for (const a of m.a) { if (a[0] === 'm') { g.clearRect(0, 0, w, h); g.fillStyle = '#fff'; poly(a[3]); still(grab()); continue; } g.clearRect(0, 0, w, h); g.fillStyle = '#fff'; poly(a[3]); const z = grab(); let r = 0, b = 0, n = 0; for (let i = 0, j = 0; i < N; i++, j += 4) if (z[j + 3] > 128) { const y = (e[j] + e[j + 1] * 2 + e[j + 2]) / 4; r += e[j] - y; b += e[j + 2] - y; n++; } if (!n) continue; r /= n; b /= n; const l = Math.hypot(r, b); if (l < 14) { still(z); continue; } for (let i = 0, j = 0; i < N; i++, j += 4) if (z[j + 3] > 8) { const y = (e[j] + e[j + 1] * 2 + e[j + 2]) / 4; K[i] = cl((((e[j] - y) * r + (e[j + 2] - y) * b) / l + 12) / 10); } } boxB(K, w, h, 1); for (let i = 0; i < N; i++) M[i] *= K[i]; } catch (x) { }   /* 水裡的木樁、橋、船（顏色跟水相反）不跟著水動 */
      g.fillStyle = 'rgb(128,128,64)'; g.fillRect(0, 0, w, h);
      for (const [kd, fx, fy, p] of m.a) { g.fillStyle = g.strokeStyle = `rgb(${Math.round(fx * 127 + 128)},${Math.round(fy * 127 + 128)},${SPD[kd] || 64})`; poly(p, 9); } d = grab(); for (let i = 0, j = 0; i < N; i++, j += 4) { A[j] = cl((M[i] - 0.45) * 2.2) * 255; A[j + 1] = d[j]; A[j + 2] = d[j + 1]; A[j + 3] = d[j + 2]; }
    return { k, A, w, h, W, H, v: ++anV }; }
  /* 現在這張圖的動態資料；沒標＝null */
  MF.animOf = () => { const id = SC.id, m = MF.marks(id); if (!MK || !SC.def || SC.def.loop || !SC.img || !SC.img.width) return null; if (AN && AN.k === id) return AN; if (!m || !m.a) AN = { k: id, none: 1 }; else { const t0 = performance.now(); try { AN = animBuild(m, id); AN.ms = performance.now() - t0; } catch (x) { console.warn('anim', x); AN = { k: id, none: 1 }; } } AN.id = id; MF.animNow = AN; return AN; };   /* 圖換了（白天／晚上、毀壞／重建）版面一樣，不重算 */
  const mk = G.FN.canvas;
  /* ---------- 3. 色調：[混合, 顏色, 濃度, 暗角] ---------- */
  /* r3.340.0：色調改成一張快取圖（色調＋暗角合成、1/4 解析度、一般疊色），每格只貼 1 次；[色, 濃度, 暗角] */
  const TONE = G.DATA['217_mapfx'].TONE;   /* r3.786.0：story＝劇情夜晚（白天的圖在夜晚劇情時壓暗） */   /* r3.745.0：百鬼夜行之夜（白天的村子壓成深夜） */
  let TC = null, tcK = '';
  function toneTex(tn, w, h) { const T = TONE[tn] || TONE.day, k = tn + w + 'x' + h; if (TC && tcK === k) return TC; tcK = k;
    TC = mk(Math.ceil(w / 4), Math.ceil(h / 4), (g, W, H) => { if (T[0]) { const br = tn === 'warm' || tn === 'dawn', d = T[0].split(',').map(v => Math.round(v * (br || tn === 'yakou' ? 1 : 0.45))); if (br) g.globalAlpha = T[1] * 0.45; else g.globalAlpha = T[1] * 0.9; g.fillStyle = `rgb(${d})`; g.fillRect(0, 0, W, H); }   /* 一般疊色（最省）：暗化色＝原色 ×0.45 */
      if (T[2] > 0) { g.globalAlpha = T[2]; const r = Math.hypot(W, H) / 2, gr = g.createRadialGradient(W / 2, H * 0.55, r * 0.45, W / 2, H * 0.55, r); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); } }); return TC; }
  /* r3.340.0：自動畫質——自己量每格時間；連續卡就降一級、順很久再升一級。0 全開／1 關光束光斑日光、粒子 ×0.7、霧 3 條／2 關霧、粒子 ×0.5、貼圖中品質／3 關色調、粒子 ×0.3；合戰中至少 2 級 */
  const AQ = G.AQ = { lv: 0, min: 0, ema: 16.7, bad: 0, good: 0, last: 0, upT: -1e9, hold: 0, wait: 3e5, mapT: 0, sid: '', pre: 0 }, AQK = [1, 0.7, 0.5, 0.3], AQF = [5, 3, 0, 0];
  function aqSet(lv) { lv = Math.max(AQ.min, Math.min(3, lv)); if (lv === AQ.lv) return; AQ.lv = lv; AX.aqK = AQK[lv]; AX.fogN = AQF[lv]; AX.sid = null;
    if ('ontouchstart' in window) { const cap = lv >= 2 ? 1.25 : 0; if ((G.DPRCAP || 0) !== cap) { G.DPRCAP = cap || undefined; if (G.resize) G.resize(); } } }   /* r3.350.0：手機 2 級起解析度降到 1.25 倍 */
  /* 順了就升回來：一格 20ms 以內（50 fps 以上）連續 10 秒就升一級。不看螢幕最快能多快：120Hz 的手機在選單裡很快，拿那個當標準，地圖上 57 fps 也會永遠升不回來
   * 換地圖、剛進圖 4 秒、開著選單不算（載圖那幾秒本來就慢，不代表這台跑不動）。升上去 60 秒內又卡＝先停在這一級，5 分鐘後再試，每次加倍 */
  const AQOK = 20;
  (function aqLoop(ts) { if (AQ.last) { const dt = Math.min(100, ts - AQ.last); AQ.ema += (dt - AQ.ema) * 0.05; if (AQ.sid !== G.SC.id || G.SC.trans) { AQ.sid = G.SC.id; AQ.mapT = ts; }
      if (G.mode === 'play' && !document.hidden && !AQ.lock && ts - AQ.mapT > 4000 && !(G.MENU && G.MENU.open)) { if (AQ.ema > (G.GLR && G.GLR.on ? 30 : 25)) { AQ.good = 0; if (++AQ.bad > (G.GLR && G.GLR.on ? 150 : 90)) { AQ.bad = 0; if (AQ.lv < 3 && ts - AQ.upT < 60000) { AQ.hold = ts + AQ.wait; AQ.wait *= 2; } aqSet(AQ.lv + 1); } } else if (AQ.ema < AQOK && ts > AQ.hold) { AQ.bad = 0; if (++AQ.good > 600) { AQ.good = 0; if (AQ.lv > AQ.min) { AQ.upT = ts; aqSet(AQ.lv - 1); } } } else { AQ.bad = Math.max(0, AQ.bad - 1); } } }
    AQ.last = ts; const gq = G.SAVE && G.SAVE.data && G.SAVE.data.gfx, m = Math.max(G.WARLITE && G.WARLITE() ? 3 : G.KZA() && G.KZA().c && !G.KZA().c.done ? 2 : 0, gq === 0 ? 2 : gq === 1 ? 1 : 0);   /* r3.349.0：設定「畫質」低＝至少 2 級、中＝至少 1 級 */   /* 合戰中至少 2 級 */ if (m !== AQ.min) { const up = m > AQ.min, war = m > (gq === 0 ? 2 : gq === 1 ? 1 : 0); if (war && !AQ.war) AQ.pre = AQ.lv; else if (!war && !AQ.war) AQ.pre = 0; AQ.war = war; AQ.min = m; if (AQ.lv < m) aqSet(m); else if (!up && AQ.lv > m) { AQ.good = AQ.bad = 0; if (AQ.pre < AQ.lv) aqSet(AQ.pre); } }   /* 打完合戰、攻寨：回到打之前的級數（原本停在 2～3 級） */ requestAnimationFrame(aqLoop); })(0);
  AX.aqK = 1; AX.fogN = 5; AQ.set = aqSet; if ('ontouchstart' in window) setTimeout(() => { if (!(G.GLR && G.GLR.ok) && AQ.lv < 1) aqSet(1); }, 2500);   /* r3.349.0：手機開局 1 級（不畫日光／光束／樹影光斑，這三層是全螢幕疊加） */
  /* 2 級起圖片縮放改「中」品質（高品質在手機是三次插值，大量貼圖時很貴） */
  (function hkR() { if (!G.render) return G.WAIT(hkR, 60); const r0 = G.render; G.render = function () { if (AQ.lv >= 2) G.ctx.imageSmoothingQuality = 'medium'; return r0.apply(this, arguments); }; })();
  let RAY = null;
  function ray() { return RAY || (RAY = mk(64, 512, (g, w, h) => { const gx = g.createLinearGradient(0, 0, w, 0); gx.addColorStop(0, 'rgba(255,240,205,0)'); gx.addColorStop(0.5, 'rgba(255,240,205,1)'); gx.addColorStop(1, 'rgba(255,240,205,0)'); g.fillStyle = gx; g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'destination-in'; const gy = g.createLinearGradient(0, 0, 0, h); gy.addColorStop(0, 'rgba(0,0,0,1)'); gy.addColorStop(0.7, 'rgba(0,0,0,.35)'); gy.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gy; g.fillRect(0, 0, w, h); })); }
  /* ---------- 4. 地面材質：[顏色, 揚塵量] ---------- */
  const GROUND = { dirt: ['190,152,108', 1], stone: ['172,166,157', 0.55], sand: ['220,200,160', 1.2], snow: ['244,246,250', 1.2], wood: ['206,188,152', 0.35], mud: ['112,94,72', 0.7], water: ['220,235,245', 0], grass: ['170,160,110', 0.5] };
  const W = () => G.LW, Hh = () => G.LH, KEEP = { yakou: 1, night2: 1 };   /* 劇情需要的夜色：天候關掉、最低畫質也要畫 */
  function puff(x, y, n, big, dir) { const c = MF.cur; if (!c) return; const gd = GROUND[c.ground] || GROUND.dirt, k = (G.FXK || 1) * lvl();
    if (c.wet) { if (MF.rings.length < 30) MF.rings.push({ x, y, t: 0, L: big ? 32 : 24, r: big ? 34 : 20, d: Array.from({ length: big ? 5 : 2 }, () => [rnd(-1.6, 1.6) + (dir || 0) * 0.8, rnd(-3.2, -1.6)]) }); if (c.ground === 'water' || c.ground === 'mud') return; }
    const m = Math.round(n * gd[1] * Math.max(0.5, k)); for (let i = 0; i < m && MF.puffs.length < 70; i++) MF.puffs.push({ x: x + rnd(-6, 6), y: y + rnd(-2, 2), vx: ((dir || 0) * rnd(0.3, 1.2) + rnd(-0.5, 0.5)) * (big ? 1.6 : 1), vy: rnd(-0.45, -0.1), s: rnd(9, 15) * (big ? 1.6 : 1), t: 0, L: rnd(28, 44) * (big ? 1.3 : 1), col: gd[0], a: c.ground === 'snow' ? 0.7 : 0.55 }); }
  MF.puff = puff;
  /* 被打退、往後滑：腳前揚起煙塵，跟著人一起往後退，停下來就散掉（手繪塵圖 fx_skid，帶一點這張圖地面的顏色）。水面、泥地只濺水圈。
     每一格滑動時呼叫一次；v＝這一格往右滑多少、r＝體型。圖：前 3 格揚起 → 滑動中 3～5 格來回 → 停下後 6、7 格散掉 */
  MF.skid = (o, v, r) => { if (Math.abs(v) < 0.6 || (o.lz || 0) > 0 || o.air || (G.TK && G.TK.LIVE && G.TK.LIVE.on)) return; let q = o._skd; if (q && G.t - q.t > 12) q = o._skd = null; if (q && q.e) return; if (q) { q.t = G.t; q.v = v; return; } if (Math.abs(v) < 1.2) return;
    const c = MF.cur && SC.id === MF.sid ? MF.cur : null, gn = (c && c.ground) || 'dirt', gd = GROUND[gn] || GROUND.dirt, d = v > 0 ? 1 : -1; if (c && c.wet) puff(o.x - d * 6, o.y, 1, false, -d); if (gn === 'water' || gn === 'mud' || !G.AFX || !G.KF || !G.KF.add) return;
    q = o._skd = { t: G.t, t0: G.t, v, m: Math.abs(v), e: 0, x: o.x, y: o.y }; const al = 0.62 * Math.min(1, Math.sqrt(gd[1])), tint = skTint(gn, gd[0]), rr = Math.min(1.7, Math.max(0.8, r || 1)), W4 = [3, 4, 5, 4];
    G.KF.add(80, 'o', () => { const u = G.t - q.t0; if (!q.e && G.t - q.t > 1) q.e = G.t; if (!q.e) { q.x = o.x; q.y = o.y; } const e = q.e ? G.t - q.e : 0; if (e > 9 || SC.id !== MF.sid) { if (o._skd === q) o._skd = null; return; }
      const k = G.HERO_H * SC.depth(q.y) * rr, fi = e ? 5 + Math.min(2, Math.floor(e / 3)) : u < 6 ? 1 + Math.floor(u / 3) : W4[Math.floor((u - 6) / 3) % 4]; G.AFX.fr('fx_skid', 'skid', fi, q.x - d * 0.3 * k, q.y + 0.06 * k, { size: k * Math.min(1.05, 0.62 + q.m * 0.05), by: 'w', anc: 'o', flip: d > 0, a: al * (1 - e / 10), tint }); }); };
  const SKT = {}, skTint = (n, c) => SKT[n] || (SKT[n] = c.split(',').map((v, i) => Math.round(+v * 0.45 + [236, 230, 220][i] * 0.55)).join());   /* 塵圖本身是米白色：只帶一點地面的顏色，不會染得太重 */
  /* ---------- 每格更新 ---------- */
  function step() { wxStep(); const c = MF.cur; if (!c || SC.id !== MF.sid || lvl() <= 0) return; const H = G.H;
    if (H && H.x !== undefined) { if (MF.hx === null) { MF.hx = H.x; MF.hy = H.y; } const d = Math.hypot(H.x - MF.hx, H.y - MF.hy); if (d < 30) MF.acc += d; MF.hx = H.x; MF.hy = H.y;
      const gap = H.run ? 24 : 32; if (MF.acc > gap) { MF.acc = 0; puff(H.x - (H.face || 1) * 4, H.y, H.run ? 3 : 2, false, -(H.face || 1)); }
      if (d > 1.6 && d < 30) MF.mvN = Math.min(60, (MF.mvN || 0) + 1); else if (d < 0.4 && MF.mvN) { if (MF.mvN > 16) puff(H.x + (H.face || 1) * 7, H.y + 1, 5, false, (H.face || 1) * 1.5); MF.mvN = 0; } }   /* 跑一段突然停住：腳前揚一小撮塵 */
    for (let i = MF.puffs.length - 1; i >= 0; i--) { const p = MF.puffs[i]; p.t++; p.x += p.vx; p.y += p.vy; p.vx *= 0.94; p.vy *= 0.96; if (p.t > p.L) MF.puffs.splice(i, 1); }
    for (let i = MF.rings.length - 1; i >= 0; i--) if (++MF.rings[i].t > MF.rings[i].L) MF.rings.splice(i, 1);
    if (c.flash) { if (MF.fl > 0) MF.fl--; if (--MF.flT <= 0) { MF.fl = 22; MF.flT = rnd(360, 840); } } }
  /* ---------- 畫 ---------- */
  /* 晚上的火盆、火把（93 攻寨）：地上一圈暖光＋火本身的亮光 */
  function lamps9(ctx, w, h, t, Z) { let L = LAMPS(); if (MF.dn() && !hdn()) { const D = lampSet(); if (D) L = L.concat(D.l.map(v => ({ x: v[0], y: G.OCC && G.OCC.spot ? G.OCC.spot(v[0], v[1]).g : v[1], r: v[2] * 0.7, h: 0.5, a: 0.4 * v[3] * MF.dark(), c: '255,176,92' }))); } if (!L.length) return; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.imageSmoothingQuality = 'low'; for (const q of L) { const k = SC.depth(q.y) * SC.zAt(q.y), p = SC.toScreen(q.x, q.y), r = q.r * k * (1 + 0.05 * Math.sin(t * 0.11 + q.x)); if (p.x < -r || p.x > w + r || p.y < -r || p.y > h + r) continue; const g = AX.glow(q.c); ctx.globalAlpha = q.a; ctx.drawImage(g, p.x - r, p.y - r * 0.42, r * 2, r * 0.84); ctx.globalAlpha = q.a * 0.8; const v = r * 0.5; ctx.drawImage(g, p.x - v, p.y - G.HERO_H * q.h * k - v, v * 2, v * 2); } ctx.restore(); }
  const hdn = () => { const R = G.GLR && G.GLR.hd; return !!(R && R.on && R.ntk > 0); };   /* 這一格的夜色由 219 算 */
  function draw() { const c = MF.cur, ok = c && SC.id === MF.sid, dk = MF.dark(), dn = dk > 0.02, hn = dn && hdn(), ka = dk; if (dn && !hn && (!ok || lvl() <= 0)) { const w = W(), h = Hh(), c9 = G.ctx; c9.save(); c9.globalAlpha = ka; c9.drawImage(toneTex('story', w, h), 0, 0, w, h); c9.restore(); lamps9(c9, w, h, G.t || 0, SC.view().Z); return; }   /* 劇情夜晚：沒有登記天候的圖（終章）、天候關掉也要暗下來 */
    if (!ok) return; const ctx = G.ctx, w = W(), h = Hh(), t = G.t || 0, V = SC.view(), Z = V.Z;
    if (KEEP[c.tone] && (lvl() <= 0 || (AQ.lv >= 3 && c.tone === 'yakou'))) { ctx.save(); ctx.globalAlpha = 1; ctx.imageSmoothingQuality = 'low'; ctx.drawImage(toneTex(c.tone, w, h), 0, 0, w, h); ctx.restore(); if (lvl() <= 0) { lamps9(ctx, w, h, t, Z); return; } }   /* r3.745.0：百鬼夜行的夜色是劇情需要，天候關掉／最低畫質也要畫 */
    if (lvl() <= 0) return;
    /* 地面：塵、水圈（世界座標換畫面） */
    if (MF.puffs.length || MF.rings.length) { const gw = AX.glow; for (const p of MF.puffs) { const k = SC.depth(p.y), q = SC.toScreen(p.x, p.y), s = p.s * (1 + p.t / p.L * 1.4) * k * SC.zAt(p.y), a = p.a * Math.min(1, p.t / 4) * (1 - p.t / p.L);
        ctx.globalAlpha = a; const g = gw(p.col); ctx.drawImage(g, q.x - s, q.y - s * 0.7, s * 2, s * 1.4); }
      ctx.lineWidth = 1; for (const r of MF.rings) { const k = SC.depth(r.y), q = SC.toScreen(r.x, r.y), u = r.t / r.L, R = (2 + u * r.r) * k * SC.zAt(r.y), X = q.x, Y = q.y;
        ctx.globalAlpha = 0.7 * (1 - u); ctx.lineWidth = 1.4; ctx.strokeStyle = '#e6f0f8'; ctx.beginPath(); ctx.ellipse(X, Y, R, R * 0.3, 0, 0, 6.283); ctx.stroke();
        if (u < 0.6) { ctx.fillStyle = '#eef6ff'; for (const d of r.d) { const f = r.t; ctx.globalAlpha = 0.7 * (1 - u / 0.6); ctx.beginPath(); ctx.arc(X + d[0] * f * 0.7, Y + d[1] * f * 0.7 + 0.09 * f * f, 1.3, 0, 6.283); ctx.fill(); } } }
      ctx.globalAlpha = 1; }
    /* 色調＋暗角 */
    const tn = dn ? 'story' : c.tone;   /* r3.786.0：劇情夜晚優先（低畫質也畫，只有一層） */
    if (!hn && (AQ.lv < 3 || tn === 'story' || tn === 'night2') && TONE[tn] && TONE[tn][0]) { ctx.save();   /* 白天／雪／高空不畫（只有很淡的暗角，省一層全螢幕） */ ctx.globalAlpha = tn === 'story' ? ka : 1; ctx.imageSmoothingQuality = 'low'; ctx.drawImage(toneTex(tn, w, h), 0, 0, w, h); ctx.restore(); }
    { const X = MF.wxL(); if (X.tn && X.ta > 0.01 && AQ.lv < 3 && !(TONE[tn] && TONE[tn][0] && !hn && tn !== 'warm' && tn !== 'dawn')) { ctx.save(); ctx.globalAlpha = X.ta * (hn ? 0.45 : 1); ctx.imageSmoothingQuality = 'low'; ctx.drawImage(toneTex(X.tn, w, h), 0, 0, w, h); ctx.restore(); } }   /* 下雨、陰天、風沙的天色，慢慢淡入 */
    /* 光（自動畫質 1 級起關掉日光／光束／光斑） */
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.imageSmoothingQuality = 'low'; if (AQ.lv === 0 && !dn && !(G.GLR && G.GLR.hd && G.GLR.hd.on)) {
    if (c.light === 'sun' || c.light === 'ray') { const r = w * 0.36, g = AX.glow('255,232,180'); ctx.globalAlpha = 0.16 + 0.02 * Math.sin(t * 0.01); ctx.drawImage(g, -r * 0.7, -r * 0.8, r * 2, r * 1.6); }   /* 日光只畫左上角（面積約原本 40%） */
    if (c.light === 'ray') { const R = ray(); for (let i = 0; i < 5; i++) { const x0 = w * (0.08 + i * 0.19) + Math.sin(t * 0.004 + i * 1.7) * 18, a = 0.08 + 0.05 * Math.sin(t * 0.007 + i * 2.3);
        ctx.save(); ctx.translate(x0, -20); ctx.rotate(-0.42); ctx.globalAlpha = Math.max(0.015, a); ctx.drawImage(R, -(22 + i * 7 % 18), 0, 44 + i * 9 % 30, h * 1.35); ctx.restore(); } }
    if (c.light === 'dapple' && MF.dap.length) { const g = AX.glow('255,236,190'), cx = SC.cam.x * Z; for (const d of MF.dap) { const x = ((d.x - cx) % (w + 200) + w + 200) % (w + 200) - 100, y = h * d.y, a = 0.07 + 0.05 * Math.sin(t * 0.012 * d.sp + d.ph);
        ctx.globalAlpha = a; ctx.drawImage(g, x - d.w / 2, y - d.w * 0.18, d.w, d.w * 0.36); } }
    } if (c.hero && !(SC.def && SC.def.dark) && G.H && G.H.x !== undefined) { const H = G.H, k = SC.depth(H.y), q = SC.toScreen(H.x, H.y - G.HERO_H * 0.45 * k, H.y), r = G.HERO_H * 1.3 * k * Z;
      ctx.globalAlpha = 0.16; ctx.drawImage(AX.glow('255,222,170'), q.x - r, q.y - r, r * 2, r * 2); }
    lamps9(ctx, w, h, t, Z);
    ctx.restore();
    /* 遠雷：兩下閃，亮度壓低 */
    if (c.flash && MF.fl > 0) { const f = MF.fl, a = f > 16 ? (f - 16) / 6 : f > 10 ? 0 : f > 2 ? (f - 2) / 8 * 0.7 : 0; if (a > 0) { ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = a * 0.22; ctx.fillStyle = '#dfe6ff'; ctx.fillRect(0, 0, w, h); ctx.restore(); } } }
  /* ---------- 掛點 ---------- */
  (function hk() { if (!SC.end || !G.UI || !G.UI.step || !AX.pick) return G.WAIT(hk, 60);
    const e0 = SC.end; SC.end = function () { if (AX.on && G.mode === 'play' && SC.id) { const ctx = G.ctx; ctx.save(); ctx.setTransform(G.cv.width / G.LW, 0, 0, G.cv.height / G.LH, 0, 0); try { draw(); } catch (x) { if (!MF.err) { MF.err = 1; console.warn('mapfx', x); } } ctx.restore(); } if (MF.over && G.mode === 'play') MF.over(); return e0.apply(this, arguments); };
    const s0 = G.UI.step; G.UI.step = function () { const r = s0.apply(this, arguments); if (AX.on && G.mode === 'play' && SC.id && !(G.MENU && G.MENU.open)) try { step(); } catch (x) { if (!MF.err2) { MF.err2 = 1; console.warn('mapfx step', x); } } return r; }; })();
  /* r3.340.0：合戰中同一格命中超過 5 下（大砲、火矢雨等範圍傷害）→ 第 6 下起不出傷害數字、白閃、地面圈、音效、揚塵（G.AOE 給 206／208／214／216 判斷） */
  let hfT = -1, hfN = 0;
  (function hkD() { if (!G.damageOni) return G.WAIT(hkD, 60); const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { if (G.t !== hfT) { hfT = G.t; hfN = 0; }
      const over = !!G.KZA() && ++hfN > 5, h0 = e && e.hp, n0 = G.NUMS ? G.NUMS.length : 0, fl0 = e ? e.flash || 0 : 0; let r;
      if (over) { G.AOE = 1; try { r = d0.apply(this, arguments); } finally { G.AOE = 0; } if (G.NUMS && G.NUMS.length > n0) G.NUMS.length = n0; if (e && e.flash > fl0) e.flash = fl0; return r; }
      r = d0.apply(this, arguments);
      try { if (AX.on && MF.cur && lvl() > 0 && e && e.hp < h0 && e.x !== undefined) { const src = (opt && opt.party) || G.H, dir = src ? (Math.sign(e.x - src.x) || 1) : 0; puff(e.x, e.y, big ? 5 : 2, !!big, dir); } } catch (x) { /* 揚塵失敗不影響傷害 */ }
      return r; }; })();
  /* 任務步驟寫明是夜裡（例：「入夜後，去看看小雪」） */
  { const RE = /入夜|夜裡|深夜|夜深|今晚|夜晚|半夜|月夜|守夜|宵禁|・夜(?=：|$)/; MF.stepN = st => !!(st && RE.test(String(st.text || '').replace(/古都・夜晚/g, '')));
    MF.snFor = id => { try { const Q = G.QST, q = Q && Q.pinned && Q.pinned(), s = q && (G.SAVE.data.qs || {})[q.id], t = s && !s.done && q.steps[s.s]; return !!(t && t.map === id && MF.stepN(t)); } catch (x) { return false; } }; }
  /* 任務現場：night 1＝走到入夜、0＝走到天亮；rain 下雨（null、沒寫＝不下了） */
  MF.sky = o => { if (o && o.night !== undefined) MF.go(o.night ? 'n' : 'd'); const r = o && o.rain ? SC.id : null; if ((MF.rainAt || null) !== r) { MF.rainAt = r; AX.heavy = r && !MF.isNight() ? 1 : 0; AX.sid = null; } };
}));
