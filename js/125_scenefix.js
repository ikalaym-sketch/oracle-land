/* ==========================================================================
 * 神諭之地 重製版 — 125_scenefix.js
 * Version : r3.292.1  (2026-12-01)　沒有可走遮罩的地圖（古都、妖怪村、各試煉等 61 張）出怪點也會校正；卡在範圍外 1.5 秒的怪拉回
 * 舊版    : r3.129.0  (2026-11-27)　r3.129.0：兩岸城換新圖，移除舊的店面不可走區
 * 舊版    : r3.100.0  (2026-11-26)　r3.100.0：妖怪村可走範圍重畫（房屋下方小路可走）＋左入口大樹、兩棟房屋改遮擋物；松樹底線改樹幹底（從下方靠近不透視）；兩岸城攤販與店面改不可走（以十字道路為主）
 * 舊版    : r3.98.0  (2026-11-26)
 * 變更    : r3.98.0 新增。場景遮擋與可走範圍修正（沿用 48_occlude 的鳥居式透視）。
 *           ・環谷神社（hub_shrine）左下手水舍：屋頂、柱子、水盤改成遮擋物；底下可走（走到後面時半透明）。
 *           ・妖怪村（T_yokai）中間的松樹：樹冠、樹幹、樹根改成遮擋物（走到樹後時半透明）。
 *           ・可走範圍修正只在遊戲開始載入遮罩後做一次（填格子＋重算離邊距離），不影響每格效能。
 * 依賴    : 48_occlude（G.OCC.D）、25_walk（G.WALK.M／dist）、02_scene（G.inPoly）。
 * ========================================================================== */
'use strict';
(function () {
  const OCC = {
    hub_shrine: [
      /* 手水舍：屋頂＋四柱＋水盤（底線＝柱腳） */
      { b: 705, p: [[[185, 572], [200, 517], [235, 508], [370, 515], [418, 540], [412, 562], [395, 575], [395, 660], [362, 665], [360, 700], [320, 705], [225, 700], [222, 600], [195, 590]]] }
    ],
    T_yokai: [
      /* r3.100.0：左入口大樹（樹幹＋下方枝葉） */
      { b: 735, p: [[[0, 520], [60, 500], [100, 480], [115, 540], [118, 620], [150, 640], [130, 700], [115, 735], [0, 735]]] },
      /* 左中房屋（屋頂＋竹棚）：走到屋後不會踩在屋頂上 */
      { b: 515, p: [[[145, 330], [205, 312], [270, 308], [420, 322], [495, 385], [545, 400], [545, 512], [150, 515]]] },
      /* 下方房屋（屋頂＋牆）：房屋下方的路可走 */
      { b: 832, p: [[[470, 690], [510, 645], [740, 640], [800, 680], [852, 720], [860, 832], [470, 832]]] },
      /* 村中松樹：底線＝樹幹底部（從下方靠近不會透視），樹根不算 */
      { b: 772, p: [[[310, 650], [330, 610], [380, 570], [440, 520], [510, 505], [580, 512], [640, 550], [692, 588], [640, 598], [560, 612], [500, 645], [498, 700], [505, 772], [425, 772], [435, 700], [445, 660], [380, 660], [330, 670]]] }
    ]
  };
  /* 可走範圍：多邊形內的格子設為可走 */
  const FILL = { hub_shrine: [[[190, 575], [420, 575], [432, 705], [190, 705]]] };
  /* r3.100.0：兩岸城以十字道路為主：攤販、店面、建築本體改成不可走 */
  const BLOCK = {};   // r3.129.0：兩岸城換新圖，可走遮罩重畫（a/walk.json），不再另外挖洞
  /* r3.100.0：妖怪村可走範圍重畫（沿泥土地；房屋、樹幹、河岸草叢不可走；房屋下方小路可走） */
  const POLY = { T_yokai: {
    outer: [[0, 548], [140, 540], [140, 330], [175, 300], [185, 262], [330, 255], [440, 262], [470, 258], [600, 262], [600, 330], [780, 348], [800, 318], [1000, 318], [1250, 318], [1300, 338], [1200, 392], [1080, 432], [1005, 470], [1050, 515], [1100, 560], [1085, 600], [1130, 648], [1190, 668], [1672, 652], [1672, 760], [1455, 762], [1445, 775], [1105, 775], [1100, 830], [1060, 860], [1000, 880], [330, 885], [300, 840], [270, 770], [200, 720], [120, 705], [0, 705]],
    obstacles: [[[145, 330], [270, 308], [420, 322], [495, 385], [545, 400], [545, 512], [150, 515]], [[470, 640], [860, 640], [860, 832], [470, 832]], [[432, 700], [498, 700], [505, 775], [425, 775]]] } };

  if (G.OCC && G.OCC.D) for (const id in OCC) for (const o of OCC[id]) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const poly of o.p) for (const [x, y] of poly) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    o.x0 = x0; o.y0 = y0; o.x1 = x1; o.y1 = y1; (G.OCC.D[id] = G.OCC.D[id] || []).push(o); }

  function apply() { const M = G.WALK && G.WALK.M; if (!M) return;
    for (const id in FILL) { const k = M[id]; if (!k || k._fix125) continue; k._fix125 = 1;
      for (const P of FILL[id]) for (let j = 0; j < k.h; j++) for (let i = 0; i < k.w; i++) if (G.inPoly((i + 0.5) * k.s, (j + 0.5) * k.s, P)) k.m[j * k.w + i] = 1;
      if (G.WALK.dist) k.d = G.WALK.dist(k.m, k.w, k.h); }
    for (const id in BLOCK) { const k = M[id]; if (!k || k._blk125) continue; k._blk125 = 1;
      for (const P of BLOCK[id]) for (let j = 0; j < k.h; j++) for (let i = 0; i < k.w; i++) if (G.inPoly((i + 0.5) * k.s, (j + 0.5) * k.s, P)) k.m[j * k.w + i] = 0;
      if (G.WALK.dist) k.d = G.WALK.dist(k.m, k.w, k.h); }
    for (const id in POLY) { const d = G.D.scenes[id]; if (d && !d._poly125) { d._poly125 = 1; d.outer = POLY[id].outer; d.obstacles = POLY[id].obstacles; } } }
  const boot0 = G.ASSET.boot.bind(G.ASSET); G.ASSET.boot = () => boot0().then(r => { try { apply(); } catch (x) { console.warn('scenefix', x); } return r; });
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { try { apply(); } catch (x) {} return en0(id); };   // 後註冊的場景（妖怪村）進場時補套
})();
/* r3.292.1：怪物出生點保護。
 *  ・很多出怪點是「主角位置＋偏移」（隨機事件、伏擊、援軍），沒有檢查可走範圍；地圖下緣有凹角的（古都的屋頂、竹籬）就會生在外面、走不進來。
 *  ・出生時不在可走範圍 → 拉到最近的可走點；活著的怪在範圍外連續 1.5 秒（例如被吸過去）→ 也拉回來。 */
(function () {
  const ok = (x, y) => { const SC = G.SC; return !SC.def || SC.walkable(x, y); };
  const near = (x, y) => { const SC = G.SC; return (SC.snap && (SC.snap(x, y, 'walk', 260) || SC.snap(x, y, 'walk', 600))) || null; };
  (function hk() { if (!G.spawnOni || !G.oniStep) return setTimeout(hk, 50);
    const sp0 = G.spawnOni; G.spawnOni = function (x, y) { if (typeof x === 'number' && !ok(x, y)) { const q = near(x, y); if (q) { arguments[0] = q[0]; arguments[1] = q[1]; } } return sp0.apply(this, arguments); };
    const os0 = G.oniStep; G.oniStep = function (e) { const r = os0.apply(this, arguments);
      if (e && e.st !== 'dead' && e.hp > 0 && e.alpha !== 0 && !e.fly) { if (ok(e.x, e.y)) e._out = 0; else if ((e._out = (e._out || 0) + 1) > 90) { const q = near(e.x, e.y); if (q) { e.x = q[0]; e.y = q[1]; } e._out = 0; } }
      return r; }; })();
})();
