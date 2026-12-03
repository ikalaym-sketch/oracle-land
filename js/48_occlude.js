/* ==========================================================================
 * 神諭之地 重製版 — 48_occlude.js
 * Version : r3.361.0  (2026-12-01)　修正 WebGL 模式遮擋物（樹、屋簷、欄杆）切到前面的角色與招式：多邊形遮擋物改快取成小圖、大型遮擋圖不再退回上層
 * 舊版    : r3.276.1  (2026-12-01)　神社手水舍屋頂遮擋（屋頂後方改成可走）
 * 舊版    : r3.156.0  (2026-11-27)　r3.156.0：兩岸城自動遮擋——依可走遮罩算建築前緣，角色走到屋頂／圍牆後方會被擋住（主角被擋時半透明）
 * 舊版    : r3.129.0  (2026-11-27)　r3.129.0：兩岸城換新圖，移除舊城門樹遮擋
 * 舊版    : r3.43.0  (2026-11-18)　r3.43.0：後山鳥居、葦穗村木橋前欄杆改成鳥居式（可走到後方，被遮時半透明）
 * 舊版    : r3.33.0  (2026-11-17)　r3.33.0：兩岸城城門右側的樹、神社神木圍籬前緣改成鳥居式（可走到後方，被遮時半透明）
 * 舊版    : r3.31.1  (2026-11-17)　r3.31.1：主角走到遮擋物（鳥居等）後方時，遮擋物變半透明
 * 舊版    : r3.9.1  (2026-11-13)
 * 變更    : r3.9.1 新增。前景遮擋：背景圖上的柱子、樹幹等「站在地上的高物件」，角色走到它後方時，
 *           從背景圖裁出該物件（多邊形剪裁）疊在角色上，看起來是走到物件後面。
 *           ‧ 可走範圍只擋物件腳（a/walk.json），柱身／樹幹本體改為可走。
 *           ‧ 每個遮擋物 { b: 腳底 y（深度線）, p: [多邊形…] }；與角色一起依 y 排序繪製（03_actors.drawWorld）。
 *           ‧ 效能：只有「有角色在它後方且水平靠近」時才畫，否則跳過（畫了也與背景相同）。
 * 依賴    : 02_scene（SC.img、世界座標＝背景圖像素座標）、03_actors（drawWorld 排序清單）。
 * ========================================================================== */
'use strict';
(function () {
  const D = {
    hub_shrine: [
      /* 鳥居：笠木＋島木、貫、額束、注連繩、左右柱 */
      { b: 884, p: [
        [[560, 581], [1035, 581], [1012, 618], [1008, 641], [586, 641], [582, 618]],
        [[600, 662], [998, 662], [998, 696], [600, 696]],
        [[780, 640], [818, 640], [818, 664], [780, 664]],
        [[683, 680], [800, 708], [916, 680], [916, 692], [800, 724], [683, 694]],
        [[655, 640], [696, 640], [692, 852], [688, 892], [637, 892], [640, 852]],
        [[902, 640], [941, 640], [950, 852], [960, 892], [906, 892], [910, 852]]
      ] },
      /* 神木：樹幹＋下層枝葉（樹冠上半在不可走區，不必遮） */
      { b: 452, p: [
        [[440, 182], [528, 182], [530, 300], [534, 362], [552, 410], [604, 446], [560, 466], [400, 466], [404, 440], [418, 404], [424, 330], [430, 260]],
        [[378, 244], [432, 236], [430, 322], [396, 318]]
      ] },
      /* r3.276.1：手水舍屋頂＋前柱（屋頂後方可走，走到後面時屋頂蓋在角色上） */
      { b: 612, p: [
        [[232, 500], [372, 500], [392, 520], [418, 552], [412, 566], [396, 590], [206, 590], [188, 566], [186, 552], [210, 520]],
        [[222, 586], [248, 586], [248, 692], [222, 692]], [[366, 586], [392, 586], [392, 692], [366, 692]]
      ] },
      /* r3.33.0：神木圍籬前緣（土丘＋柵欄），可從南邊走進圍籬內 */
      { b: 534, p: [
        [[292, 455], [300, 430], [330, 410], [400, 440], [560, 440], [640, 440], [668, 460], [665, 482], [640, 505], [590, 522], [520, 534], [450, 534], [380, 528], [330, 514], [300, 492]]
      ] }
    ],
    /* r3.33.0：兩岸城城門右側的樹（屋頂上方的樹冠），樹冠底下可走 */
    hub_city: [],   // r3.129.0：兩岸城換新圖，舊城門樹遮擋移除
    /* r3.43.0：後山鳥居（笠木、貫、額束、左右柱＋柱腳石） */
    hub_mountain: [
      { b: 745, p: [
        [[200, 296], [330, 328], [500, 343], [640, 338], [778, 330], [770, 365], [745, 400], [600, 398], [500, 402], [330, 392], [226, 365]],
        [[235, 400], [742, 430], [742, 470], [235, 442]],
        [[468, 395], [510, 395], [510, 434], [468, 434]],
        [[270, 362], [330, 362], [326, 695], [240, 695]], [[212, 688], [332, 688], [330, 754], [214, 754]],
        [[642, 398], [700, 398], [734, 722], [666, 722]], [[643, 712], [766, 712], [768, 784], [643, 784]]
      ] }
    ],
    /* r3.43.0：葦穗村木橋前側欄杆＋欄柱（走上橋面時欄杆擋在前面） */
    T_ashihomura: [
      { b: 600, p: [
        [[1131, 517], [1156, 517], [1157, 528], [1300, 540], [1455, 552], [1456, 537], [1482, 537], [1483, 600], [1456, 600], [1455, 566], [1300, 556], [1158, 545], [1156, 575], [1131, 575]],
        [[1202, 535], [1216, 535], [1216, 590], [1202, 590]], [[1265, 540], [1280, 540], [1280, 592], [1265, 592]],
        [[1332, 545], [1346, 545], [1346, 595], [1332, 595]], [[1398, 550], [1413, 550], [1413, 598], [1398, 598]]
      ] }
    ]
  };
  for (const id in D) for (const o of D[id]) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const poly of o.p) for (const [x, y] of poly) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    o.x0 = x0; o.y0 = y0; o.x1 = x1; o.y1 = y1; }
  const near = (o, x, y) => y < o.b && y > o.y0 - 40 && x > o.x0 - 70 && x < o.x1 + 70;
  /* ---------- r3.156.0：自動遮擋（依可走遮罩算出建築前緣深度；走到屋頂、牆後時被擋住） ----------
     每個不可走格的「腳底線」＝同一欄往下第一個可走格；角色腳底在腳底線之上（較遠）且身體重疊時，該格畫在角色前面。
     只留角色可能重疊的格子（下方 0～112px、左右 28px 內有可走格且比腳底線近），依腳底線（16px 一段）＋橫向 256px 分組，
     每組裁成一張小圖（換圖——夜間／戰火／重建——時重建）。 */
  const AUTO = { hub_city: 1 }, AC = {};
  function autoBuild(id) { const k = G.SC.def && G.SC.def.mask; if (!k || !k.m) return null; if (AC[id] && AC[id].m === k.m && AC[id].v === k._st) return AC[id];
    const w = k.w, h = k.h, s = k.s, m = k.m, nwb = new Int16Array(w * h);
    for (let x = 0; x < w; x++) { let nb = 32767; for (let y = h - 1; y >= 0; y--) { nwb[y * w + x] = nb; if (m[y * w + x]) nb = y; } }
    const R = 28, X = 7, grp = new Map();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (m[i]) continue; const base = nwb[i];
      let ok = false; for (let c = Math.max(0, x - X); c <= Math.min(w - 1, x + X) && !ok; c++) { const q = nwb[y * w + c]; if (q <= y + R && q < base) ok = true; }
      if (!ok) continue; const bk = (base >= 32767 ? 9999 : (base >> 2)) + ':' + (x >> 6); let g = grp.get(bk);
      if (!g) grp.set(bk, g = { b: base >= 32767 ? 99999 : base * s, cells: [], x0: 1e9, y0: 1e9, x1: -1, y1: -1 });
      g.cells.push(x, y); g.x0 = Math.min(g.x0, x * s); g.y0 = Math.min(g.y0, y * s); g.x1 = Math.max(g.x1, x * s + s); g.y1 = Math.max(g.y1, y * s + s); }
    return AC[id] = { m: k.m, v: k._st, L: [...grp.values()], s }; }
  function autoCv(g, img, s) { if (g.cv && g.img === img) return g.cv; const w = g.x1 - g.x0, h = g.y1 - g.y0, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    for (let i = 0; i < g.cells.length; i += 2) x.fillRect(g.cells[i] * s - g.x0, g.cells[i + 1] * s - g.y0, s, s);
    x.globalCompositeOperation = 'source-in'; x.drawImage(img, g.x0, g.y0, w, h, 0, 0, w, h); g.cv = c; g.img = img; return c; }
  const nearA = (g, x, y) => y < g.b && y > g.y0 && x > g.x0 - 30 && x < g.x1 + 30;
  const O = G.OCC = { D,
    /* 把需要的遮擋物放進 drawWorld 的排序清單 */
    add(L) { const id = G.SC.id; if (AUTO[id] && G.SC.img && G.SC.img.width) { const A = autoBuild(id);
        if (A) { const P = [G.H].concat(G.E.filter(e => e.delay <= 0), G.NPC, (G.PARTY && G.PARTY.list) || []);
          for (const g of A.L) { for (const p of P) if (p && nearA(g, p.x, p.y)) { L.push({ y: g.b, oc: g, auto: A }); break; } } } }
      const a = D[id], img = G.SC.img; if (!a || !img || !img.width) return;
      for (const o of a) { let hit = near(o, G.H.x, G.H.y);
        if (!hit) for (const e of G.E) if (e.delay <= 0 && near(o, e.x, e.y)) { hit = true; break; }
        if (!hit) for (const n of G.NPC) if (near(o, n.x, n.y)) { hit = true; break; }
        if (hit) L.push({ y: o.b, oc: o }); } },
    draw(o) { const c = G.ctx, img = G.SC.img, H = G.H; if (o.cells) { const A = AC[G.SC.id]; if (!A) return; const cv = autoCv(o, img, A.s); c.save(); if (nearA(o, H.x, H.y) && H.x > o.x0 - 10 && H.x < o.x1 + 10) c.globalAlpha = 0.5; c.drawImage(cv, o.x0, o.y0); c.restore(); return; }
      /* r3.361.0：多邊形遮擋物先裁成一張小圖快取（不再每格 clip）——WebGL 模式下 clip 會退回上層 2D，蓋過前面的角色 */
      if (!img || !img.complete || !img.naturalWidth) return; if (!o.pcv || o.pimg !== img) { const w = Math.max(1, Math.ceil(o.x1 - o.x0)), h = Math.max(1, Math.ceil(o.y1 - o.y0)), cv = o.pcv || document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); g.beginPath();
        for (const poly of o.p) { poly.forEach(([x, y], i) => i ? g.lineTo(x - o.x0, y - o.y0) : g.moveTo(x - o.x0, y - o.y0)); g.closePath(); } g.clip(); g.drawImage(img, o.x0, o.y0, w, h, 0, 0, w, h); o.pcv = cv; o.pimg = img; }
      c.save(); if (near(o, H.x, H.y) && H.x > o.x0 - 20 && H.x < o.x1 + 20) c.globalAlpha = 0.42;   /* r3.31.1：主角在物件後方時半透明，不會整個被擋住 */
      c.drawImage(o.pcv, o.x0, o.y0); c.restore(); }
  };
})();
