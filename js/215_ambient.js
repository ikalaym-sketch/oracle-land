/* ==========================================================================
 * 檔案    : js/215_ambient.js
 * 版本    : r3.874.0  (2026-12-30)　換天氣（晴陰雨霧、雪地大風雪、沙漠風沙、打雷）；粒子全部換成手繪圖、分前後層、會落地；葉子各四款、每片大小明暗不同；同種妖怪每隻大小明暗差一點
 * 舊版    : r3.870.0  (2026-12-30)　日夜輪替 20 分鐘一輪；人物邊緣光與腳底陰影；雲影與陽光光束；對話時名牌收起、旁人稍暗；秘傳的月亮太陽不再灰掉、換手繪滿月；室內不起霧
 * 舊版    : r3.869.0  (2026-12-30)　打烊的店收掉名牌；屋前燈光不再忽然變暗；一個人一道影子、光從背景照過來；說話與大招換焦點；霧有前後
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.697.1  (2026-12-12)　開機時選單還沒建好會報錯（偶發）→ 先確認選單存在
 * 舊版    : r3.639.0  (2026-12-10)　效能：戰鬥共用圖集與圖示／狀態圖集進地圖先載並常駐；預警層、地面層只裁有畫範圍上傳；霧帶每 3 格重畫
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
  const AX = G.AMBX = { on: true, list: [], land: [], splash: [], drip: [], tn: null, nt: 0, wet: 0, fogT: 0, fog: 0, sid: null, conf: null, wind: 0, gust: null };
  const lvl = () => { const D = G.SAVE && G.SAVE.data; const v = D && D.amb !== undefined ? D.amb : 2; return [0, 0.5, 1, 1.5][v] || 0; };
  /* ---------- 造型：先畫成小圖 ---------- */
  const mk = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
  /* ---------- 手繪圖集 a/p/fx_wx.webp ----------
   * 每種 [左上 x, y, 格寬, 格高, 幾格]。葉子、花瓣、灰片的 8 格＝翻一圈（0 正面、2 側面、4 背面、6 側面）；蝴蝶、蜻蜓＝拍一次翅膀；水花、漣漪、螢火蟲、鬼火＝從頭播到尾 */
  const IX = {leafG:[0,0,64,64,8],leafD:[512,0,64,64,8],mapR:[0,64,64,64,8],mapO:[512,64,64,64,8],gink:[0,128,64,64,8],bamG:[512,128,64,64,8],bamD:[0,192,64,64,8],pine:[512,192,64,64,8],sak:[0,256,64,64,8],ume:[512,256,64,64,8],momo:[0,320,64,64,8],wil:[512,320,64,64,8],susu:[0,384,64,64,8],dand:[512,384,64,64,8],husk:[0,448,64,64,4],straw:[256,448,64,64,4],fthB:[512,448,64,64,4],fthW:[768,448,64,64,4],ash:[0,512,64,64,8],ashH:[512,512,64,64,8],fuda:[0,576,64,64,8],coal:[512,576,64,64,8],rain:[0,640,32,128,8],spl:[256,640,64,64,8],rip:[0,768,64,64,8],drip:[512,768,32,64,8],snS:[0,832,64,64,8],snM:[512,832,64,64,8],snL:[0,896,64,64,8],ice:[512,896,64,64,8],emb:[0,960,64,64,8],mote:[512,960,64,64,8],fly:[0,1024,64,64,8],wspB:[512,1024,64,96,8],wspG:[0,1120,64,96,8],wspP:[512,1120,64,96,8],btW:[0,1216,64,64,8],btY:[512,1216,64,64,8],btB:[0,1280,64,64,8],drg:[512,1280,64,64,8],mist:[0,1344,256,128,4],fall:[0,1472,256,128,4],sand:[0,1600,256,128,4],foam:[0,1728,256,128,4],bolt:[0,1856,160,256,4],leafG1:[0,2112,64,64,8],leafG2:[512,2112,64,64,8],leafG3:[0,2176,64,64,8],leafD1:[512,2176,64,64,8],leafD2:[0,2240,64,64,8],leafD3:[512,2240,64,64,8],mapR1:[0,2304,64,64,8],mapR2:[512,2304,64,64,8],mapR3:[0,2368,64,64,8],mapO1:[512,2368,64,64,8],mapO2:[0,2432,64,64,8],mapO3:[512,2432,64,64,8],gink1:[0,2496,64,64,8],gink2:[512,2496,64,64,8],gink3:[0,2560,64,64,8],bamG1:[512,2560,64,64,8],bamG2:[0,2624,64,64,8],bamG3:[512,2624,64,64,8],bamD1:[0,2688,64,64,8],bamD2:[512,2688,64,64,8],bamD3:[0,2752,64,64,8],pine1:[512,2752,64,64,8],pine2:[0,2816,64,64,8],pine3:[512,2816,64,64,8],sak1:[0,2880,64,64,8],sak2:[512,2880,64,64,8],sak3:[0,2944,64,64,8],wil1:[512,2944,64,64,8],wil2:[0,3008,64,64,8],wil3:[512,3008,64,64,8]};
  const AT = { im: null, ok: 0 }; (function ld(n) { const im = new Image(); im.decoding = 'async'; im.onload = () => { const f = () => { im.__k = 'fx_wx'; AT.im = im; AT.ok = 1; if (G.GLR && G.GLR.warm) G.GLR.warm(im); }; if (im.decode) im.decode().then(f, f); else f(); }; im.onerror = () => { if (n < 3) setTimeout(() => ld(n + 1), 4000); }; im.src = 'a/p/fx_wx.webp?v=' + G.VER; })(0);
  /* 畫一格：k 種類、f 第幾格、中心 x,y、寬 w（高照比例） */
  const pic = (c, k, f, x, y, w, h) => { if (!AT.ok) return; const q = IX[k]; if (h === undefined) h = w * q[3] / q[2]; c.drawImage(AT.im, q[0] + ((f | 0) % q[4]) * q[2], q[1], q[2], q[3], x - w / 2, y - h / 2, w, h); };
  /* 鏡頭前的：交給 219 當前景一起糊（不另外做小圖，免得又要重解原圖） */
  const blur = (c, k, f, x, y, w) => { const R = G.GLR; if (R && R.znear && R.pass) R.znear(); pic(c, k, f, x, y, w); if (R && R.zset && R.pass) R.zset(null); };
  AX.glow = (col) => glow(col);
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
  function skin(id) { const n = (G.D && G.D.scenes && G.D.scenes[id] && G.D.scenes[id].name) || '', T = (re, a, b) => re.test(n) ? a : b, fin = /^SZ/.test(id);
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
  function plan(id) { const c = ((AX.pick && AX.pick(id)) || confOf(id)).slice(); if (G.MAPFX && G.MAPFX.indoor && G.MAPFX.indoor(id)) { c[0] = c[0].filter(q => !/leaf|maple|petal|rain|snow/.test(q)); if (!c[0].length) c[0] = ['dust']; c[1] = 0; } AX.conf = c; AX.fogT = c[1]; const k = (G.FXK || 1) * lvl() * (AX.aqK || 1), n = {}, m = c[2] || {}; for (const q of c[0]) if (E[q]) n[q] = (n[q] || 0) + Math.round(E[q].n * k * (m[q] || 1)); if (G.MAPFX && G.MAPFX.can && G.MAPFX.can(id) && !c[0].some(q => /rain|snow|ash/.test(q)) && k >= 0.9) n.near = E.near.n; { const D = G.D.scenes[id], M = G.MAPFX, cur = M && M.cur, wx = (cur && cur.wx) || '', out = M && M.can && M.can(id), wet = n.rain || n.snow || n.ash || n.sand; if (out && D && k > 0) { if (SK.fluff && !wet && wx !== 'f') n.fluff = Math.round(E.fluff.n * k * (wx === 'c' ? 1.5 : 1)); if (SK.bug && !wet && !wx && !(M.dark && M.dark() > 0.25) && !/^(hub_city|WAR_|K)/.test(id)) n.bug = Math.max(2, Math.round(E.bug.n * k)); if (n.snow && !wx) n.ice = Math.round(E.ice.n * k); } if (wx === 'f' && k > 0) n.mist = Math.round(E.mist.n * Math.min(1.3, k)); } return n; }   /* r3.340.0：自動畫質（217）乘數 aqK */
  function setup(id) { const same = AX.sid === null && AX.id0 === id && AX.list.length && lvl() === lastLv && !SC.trans; AX.sid = AX.id0 = id; AX.wk = 1; row0(); skin(id); AX.tn = plan(id); AX.dkb = G.MAPFX && G.MAPFX.dark && G.MAPFX.dark() > 0.25; lastLv = lvl(); AX.wxk = G.MAPFX && G.MAPFX.wxNow; if (same) return;   /* 同一張圖重算（天黑、換畫質、換天氣）：慢慢補、慢慢收 */
    AX.fog = AX.fogT; AX.list = []; AX.land = []; AX.splash = []; AX.drip = []; AX.gust = null; AX.wind = 0; AX.nt = G.MAPFX && G.MAPFX.dark ? G.MAPFX.dark() : 0; for (const q in AX.tn) for (let i = 0; i < AX.tn[q]; i++) AX.list.push(newP(q, true));
    const M = G.MAPFX && G.MAPFX.marks && G.MAPFX.marks(id), w = SC.def.w, h = SC.def.h; TREES = ((M && M.s) || []).filter(v => v[0] === 't').map(v => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < v[2].length; i += 2) { a = Math.min(a, v[2][i]); c = Math.max(c, v[2][i]); b = Math.min(b, v[2][i + 1]); d = Math.max(d, v[2][i + 1]); } return [Math.max(0, a), Math.max(0, b), Math.min(w, c), Math.min(h, d)]; }).filter(v => v[2] - v[0] > 24 && v[3] - v[1] > 24); FALLS = ((M && M.a) || []).filter(v => v[0] === 'f').map(v => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < v[3].length; i += 2) { a = Math.min(a, v[3][i]); c = Math.max(c, v[3][i]); b = Math.min(b, v[3][i + 1]); d = Math.max(d, v[3][i + 1]); } return [a, b, c, d]; }); WCELL = []; wck = ''; }
  /* 水面（219 用的那張水的範圍圖） */
  const isWater = (x, y) => { const A = G.MAPFX && G.MAPFX.animNow; if (!A || !A.A || A.id !== SC.id) return false; const i = (y * A.h / A.H) | 0, j = (x * A.w / A.W) | 0; return i >= 0 && j >= 0 && i < A.h && j < A.w && A.A[(i * A.w + j) * 4] > 120; };
  function waterCells() { const A = G.MAPFX && G.MAPFX.animNow; if (!A || !A.A || A.id !== SC.id || wck === A.k) return WCELL; wck = A.k; WCELL = []; for (let i = 2; i < A.h; i += 4) for (let j = 2; j < A.w; j += 4) if (A.A[(i * A.w + j) * 4] > 170) WCELL.push([j * A.W / A.w, i * A.H / A.h]); return WCELL; }
  /* 雨打到地面（k＝大小）；w＝水面的漣漪 */
  function splash(wx, gy, w, k) { if (AX.splash.length < 70) AX.splash.push({ x: wx, y: gy, t: 0, L: w ? 40 : 18, w, k: k || 1 }); }
  function landed(p) { const wx = wxOf(p.x, p.gy), w = isWater(wx, p.gy); if (p.name === 'rain') { if (w || Math.random() < (p.L3 ? 0.75 : 0.3)) splash(wx, p.gy, w, (p.L3 ? 1 : 0.7) * rnd(0.8, 1.25)); return; } if (p.name === 'snow' || !p.L3 || p.bye) return; if (p.name === 'ash' && Math.random() < 0.6) return; if (!w && !SC.walkable(wx, p.gy)) return;
    if (AX.land.length > 36) AX.land.shift(); AX.land.push({ n: p.name, k: p.k, tq: p.tq, f: p.name === 'fluff' ? p.f : pick([0, 1, 4, 5]), x: wx, y: p.gy, r: p.rot || 0, s: p.w / p.z, t: 0, L: rnd(170, 420), w, vx: 0 }); if (w) splash(wx, p.gy, 1, 0.8); }
  /* 地上的葉子被帶起來 */
  function lift(i, vx, vy) { const q = AX.land[i]; AX.land.splice(i, 1); const p = newP(q.n, false, 1, q.y), a = SC.toScreen(q.x, q.y); Object.assign(p, { x: a.x, y: a.y - 2, k: q.k, tq: q.tq, w: q.s * p.z, rot: q.r, vy, up: 1, kx: vx, once: 1 }); if (p.fv) p.fv = 0.2 * Math.sign(p.fv); if (q.n === 'fluff') p.f = q.f; AX.list.push(p); }
  /* 屋簷滴水（下雨時和雨停後一會兒）：[左 x, y, 右 x, y] */
  const EAVE = AX.EAVE = { W_R05_05: [[52, 511, 274, 511], [302, 529, 440, 529], [442, 512, 1345, 509], [1410, 517, 1600, 513]] };
  function dripStep(rain) { AX.wet = rain ? Math.min(1, (AX.wet || 0) + 0.004) : Math.max(0, (AX.wet || 0) - 0.0012); const V = EAVE[(G.EXPLORE && G.EXPLORE.IMG[SC.id]) || SC.id]; if (V && AX.wet > 0.05) for (const v of V) for (let x = v[0] + 8; x < v[2]; x += 17) if (Math.random() < 0.016 * AX.wet) { const a = SC.toScreen(x, v[1]); if (a.x > -20 && a.x < W() + 20 && AX.drip.length < 90) AX.drip.push({ x: x + rnd(-3, 3), y: v[1] + (v[3] - v[1]) * (x - v[0]) / (v[2] - v[0]), v: 0.4, h: 0 }); }
    for (let i = AX.drip.length - 1; i >= 0; i--) { const d = AX.drip[i]; if (d.h < 24) { d.h++; continue; } d.v += 0.22; d.y += d.v; if (d.y > RW.yt + 3) { splash(d.x, RW.yt + 4, isWater(d.x, RW.yt + 4), 0.6); AX.drip.splice(i, 1); } } }
  /* 陣風：每 9～16 秒一次，往右吹（跟樹、草同一邊） */
  function windStep() { const g = AX.gust; if (!g) { if (Math.random() < (AX.wk || 1) / 700) AX.gust = { t: 0, pow: rnd(1.2, 2.4) * (AX.wk > 1 ? 1.4 : 1) }; AX.wind = AX.wind * 0.98 + (AX.wk > 1 ? 0.012 * AX.wk : 0); return; }
    g.t++; const q = g.t < 90 ? g.t / 90 : g.t < 210 ? 1 : Math.max(0, 1 - (g.t - 210) / 150); AX.wind += (g.pow * q - AX.wind) * 0.06; if (g.t > 360) AX.gust = null; }
  let lcx = null, lcy = null, tk = 0; const HB = [];
  function step() { const id = SC.id; if (id !== AX.sid || lvl() !== lastLv) { setup(id); lcx = null; } else if (G.MAPFX && (AX.wxk !== G.MAPFX.wxNow || AX.dkb !== (G.MAPFX.dark && G.MAPFX.dark() > 0.25))) { AX.sid = null; setup(id); } if (!AX.list.length && !AX.fog && !AX.fogT) return; tk++; { const R = G.GLR && G.GLR.hd; AX.calm += ((R && R.nr ? 0 : 1) - AX.calm) * 0.05; } AX.fog += cl(AX.fogT - AX.fog, -0.0025, 0.0025); AX.nt += ((G.MAPFX && G.MAPFX.dark ? G.MAPFX.dark() : 0) - AX.nt) * 0.05; windStep(); row0();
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
  let SKYC = null, skyK = ''; const skyOf = () => { if (skyK === SC.id && SKYC) return SKYC; const o = G.GLR && G.GLR.small && SC.img ? G.GLR.small(SC.img) : null; if (!o || !o.fx) return []; skyK = SC.id; SKYC = []; const d = o.fx, L = i => d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
    for (let X = 1; X < 15; X++) { let Y = 0; for (; Y < 9; Y++) { let r = 0, g = 0, b = 0, v = 0; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const i = ((Y * 4 + y) * 64 + X * 4 + x) * 4; r += d[i]; g += d[i + 1]; b += d[i + 2]; v += Math.abs(L(i) - L(i + 4)); } r /= 16; g /= 16; b /= 16; v /= 16; if (v > 20 || g > b + 9 || r > b + 28) break; } if (Y >= 2) SKYC.push([(X + 0.5) / 16 * SC.def.w, Y / 16 * SC.def.h]); } return SKYC; };
  AX.push = function (x, y, pow) { if (!AX.on) return; const R = 90 + pow * 50; for (const p of AX.list) { const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy); if (d > R || d < 1) continue; const f = (1 - d / R) * pow * 5 * p.z; p.kx += dx / d * f; p.ky += dy / d * f * 0.7 - f * 0.25; } if (AX.land) for (let i = AX.land.length - 1; i >= 0; i--) { const q = AX.land[i], a = SC.toScreen(q.x, q.y), d = Math.hypot(a.x - x, a.y - y); if (!q.w && d < R * 0.8) lift(i, Math.sign(a.x - x) * rnd(1, 3) * pow, rnd(-1.8, -0.9)); } };
  /* ---------- 畫在人物之間 ---------- */
  /* 每一顆的明暗、色溫（hue）：雨、雪、火星、光點、霧、沙都有 */ const TONE9 = q => { const R = G.GLR; if (R && R.tone && R.pass) R.tone(q); }, NOZ = () => { const R = G.GLR; if (R && R.zset) R.zset(null); }, scr = fn => { const c = G.ctx, k = G.cv.width / G.LW; c.save(); c.setTransform(k, 0, 0, k, 0, 0); try { fn(c); } finally { c.restore(); } }, HDZ = (y, s) => { const R = G.GLR; if (R && R.hd && R.hd.on) R.zset(y, s); };
  function layer(L3, a, b, y) { scr(c => { let add = 0; for (const p of AX.list) if (p.L3 === L3 && (L3 === 0 || (p.gy >= a && p.gy < b))) { if (p.T.add) { add = 1; continue; } if ((L3 || p.name === 'snow' || p.name === 'rain') && !p.T.low && p.name !== 'foam') HDZ(y, p.name === 'rain' || p.name === 'snow' ? 2 : 1); else NOZ();   /* 雨雪自己亮、葉子和灰當人物照光；遠的、霧、沙不寫遠近，跟著後面的景一起有霧、一起糊 */ c.save(); TONE9(p.tq); p.T.draw(c, p, p.wd); if (p.tq) TONE9(null); c.restore(); } if (add) { HDZ(y, 2); c.globalCompositeOperation = 'lighter'; for (const p of AX.list) if (p.T.add && p.L3 === L3 && (L3 === 0 || (p.gy >= a && p.gy < b))) { TONE9(p.tq); p.T.draw(c, p, p.wd); } TONE9(null); } }); }
  function boltLayer() { const B = AX.bolt, f = (G.MAPFX && G.MAPFX.fl) || 0, a = f > 16 ? 1 : f > 10 ? 0.12 : f > 2 ? (f - 2) / 8 * 0.8 : 0; if (!(a > 0)) return; scr(c => { NOZ(); const q = SC.toScreen(B.x, B.h), h = Math.max(70, Math.min(SC.toScreen(0, RW.yt).y * 0.8, q.y) + 24); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; c.translate(q.x, -16 + h / 2); c.scale(B.fx, 1); pic(c, 'bolt', B.f, 0, 0, h * 0.625, h); pic(c, 'bolt', B.f, 0, 0, h * 0.625, h); }); }
  function groundLayer() { scr(c => { for (const q of AX.land) { const a = SC.toScreen(q.x, q.y), k = SC.zAt(q.y) / RW.h; if (a.x < -20 || a.x > W() + 20) continue; HDZ(q.y, 1); c.save(); c.translate(a.x, a.y); c.scale(k, k * 0.45); c.rotate(q.r); c.globalAlpha = 0.95 * Math.min(1, (q.L - q.t) / 50); TONE9(q.tq); pic(c, q.k, q.f, 0, 0, q.s); if (q.tq) TONE9(null); c.restore(); }
      for (const s of AX.splash) { const a = SC.toScreen(s.x, s.y), k = SC.zAt(s.y) / RW.h * s.k, u = s.t / s.L; if (a.x < -20 || a.x > W() + 20) continue; HDZ(s.y, 2); c.globalAlpha = (1 - u * 0.4) * (1 - 0.3 * AX.nt); if (s.w) pic(c, 'rip', u * 7.9, a.x, a.y, 34 * k); else pic(c, 'spl', u * 7.9, a.x, a.y - 12 * k, 26 * k); }
      if (AX.drip.length) { HDZ(RW.yt, 2); for (const d of AX.drip) { const a = SC.toScreen(d.x, d.y), k = SC.zAt(RW.yt), w = 7 * k; c.globalAlpha = 0.9 * (1 - 0.3 * AX.nt); if (d.h < 24) pic(c, 'drip', d.h / 6, a.x, a.y + w * 0.9, w); else pic(c, 'drip', 5, a.x, a.y, w * 0.9, w * (1.8 + d.v * 0.18)); } } }); }
  const seen = () => AX.on && lvl() > 0 && G.mode === 'play' && SC.id && AX.sid === SC.id && AX.tn;
  function sorted(L) { if (!seen()) return; row0(); const { yt, y0, y1 } = RW, n = 5, d = (y1 + 24 - y0) / n; if (AX.bolt && AX.bolt.h) L.push({ y: -2e6, ry: yt, fx: 1, oc: { fn: boltLayer } }); if (AX.land.length || AX.splash.length || AX.drip.length) L.push({ y: -1e6, ry: yt, fx: 1, oc: { fn: groundLayer } }); L.push({ y: yt + 0.2, ry: yt, fx: 1, oc: { fn: () => layer(0, 0, 0, yt) } }); for (let i = 0; i < n; i++) { const a = y0 + i * d, b = i === n - 1 ? 1e9 : a + d; L.push({ y: a + d * 0.5, fx: 1, oc: { fn: () => layer(1, i ? a : -1e9, b, a + d * 0.5) } }); } }
  (function hkO() { if (!G.OCC || !G.OCC.add) return setTimeout(hkO, 60); const a0 = G.OCC.add; G.OCC.add = function (L) { a0.call(this, L); try { sorted(L); } catch (x) { if (!AX.err3) { AX.err3 = 1; console.warn('ambient sort', x); } } }; })();
  /* ---------- 霧 ---------- */
  let FXA = null, FOGT = null; (function ld() { if (!G.ASSET || !G.ASSET.img) return setTimeout(ld, 120); G.ASSET.img('ink_fx', 'a/ui/ink_fx.webp').then(im => { FXA = im; }).catch(() => {}); })();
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
  (function hk() { if (!SC.end || !G.UI || !G.UI.step) return setTimeout(hk, 60);
    const e0 = SC.end; SC.end = function () { if (AX.on && G.mode === 'play' && SC.id) { const ctx = G.ctx; ctx.save(); ctx.setTransform(G.cv.width / G.LW, 0, 0, G.cv.height / G.LH, 0, 0); try { draw(); } catch (x) { if (!AX.err) { AX.err = 1; console.warn('ambient', x); } } ctx.restore(); } return e0.apply(this, arguments); };
    const s0 = G.UI.step; G.UI.step = function () { const r = s0.apply(this, arguments); if (AX.on && G.mode === 'play' && SC.id && !(G.MENU && G.MENU.open)) try { step(); } catch (x) { if (!AX.err2) { AX.err2 = 1; console.warn('ambient step', x); } } return r; }; })();
})();
