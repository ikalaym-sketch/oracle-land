/* ==========================================================================
 * 檔案    : js/269_gdobj.js
 * 版本    : r3.441.0  (2026-12-05)　新增：外傳地圖物件（地圖總包）接入；第一批＝峽谷吊橋 G02
 * 說明    : ・物件表 OBJ：{ map, img（a/gd/props/*.webp）, x, y（腳底／貼地基準）, w（世界寬，省略＝圖原寬）, at（ground＝貼地畫在人物下面；sort＝跟人物排前後）, on（顯示條件） }。
 *           ・峽谷吊橋（交接：G02～G04/交接.md）：
 *             吊橋完好（gd_bridge_broken 前）：完好橋面疊圖；可走＝左岸＋橋面＋右岸（原本的範圍）；左上小道被落石擋住；右岸沒有出口。
 *             吊橋斷（gd_bridge_broken 後）：斷橋疊圖；可走＝左岸＋左上上山小道（動線參考圖 G02_broken 描出）；橋面、右岸不能走；
 *             小道頂端＝往峽谷山頂（G03），從山頂回來落在小道口。
 *             左岸拒馬、營火、倒車兩態都在（位置照手機預覽）。
 * 依賴    : 02_scene（def.outer／portals、walkable 依 outer 陣列快取）、03_actors（drawLoot、OCC 排序）、48_occlude
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC, F = () => G.SAVE.data.flags;
  const IM = {}; const img = n => { let im = IM[n]; if (!im) { im = IM[n] = new Image(); im.src = 'a/gd/props/' + n + '.webp?v=' + G.VER; } return im.complete && im.naturalWidth ? im : null; };
  const broke = () => !!F().gd_bridge_broken;
  const OBJ = [
    { map: 'G02', img: 'G02_bridge_intact', x: 759, top: 479, at: 'ground', on: () => !broke() },
    { map: 'G02', img: 'G02_bridge_broken', x: 760, top: 479, at: 'ground', on: broke },
    { map: 'G02', img: 'G02_rockfall', x: 250, y: 452, at: 'sort', on: () => !broke() },
    { map: 'G02', img: 'G02_cart', x: 82, y: 522, at: 'sort' },
    { map: 'G02', img: 'G02_campfire', x: 464, y: 514, at: 'sort' },
    { map: 'G02', img: 'G02_barricade', x: 598, y: 556, at: 'sort' }];
  function draw(o) { const im = img(o.img); if (!im) return; const ctx = G.ctx; if (o.top !== undefined) { ctx.drawImage(im, o.x, o.top); return; }
    const w = o.w || im.width, h = im.height * w / im.width; ctx.drawImage(im, o.x - w / 2, o.y - h, w, h); }
  const here = () => OBJ.filter(o => o.map === SC.id && (!o.on || o.on()));
  (function hb(n) { if (!G.drawLoot) { if ((n || 0) < 300) setTimeout(() => hb((n || 0) + 1), 50); return; }
    const d0 = G.drawLoot; G.drawLoot = function () { try { for (const o of here()) if (o.at === 'ground') draw(o); } catch (e) {} return d0.apply(this, arguments); }; })();
  (function hk() { const O = G.OCC; if (!O || !O.add) return setTimeout(hk, 80); const oa = O.add.bind(O);
    O.add = function (L) { oa(L); for (const o of here()) if (o.at === 'sort') L.push({ y: o.y, oc: { fn: () => draw(o) } }); }; })();
  for (const o of OBJ) img(o.img);
  /* ---------- 峽谷吊橋：可走範圍與出口隨吊橋狀態切換 ---------- */
  const BROKEN_OUTER = [[312, 200], [290, 208], [272, 216], [240, 224], [208, 232], [184, 240], [164, 248], [148, 256], [142, 264], [134, 272], [130, 280], [144, 288], [156, 296], [172, 304], [196, 312], [224, 320], [246, 328], [266, 336], [288, 344], [304, 352], [312, 360], [316, 368], [302, 376], [288, 384], [276, 392], [260, 400], [244, 408], [230, 416], [214, 424], [200, 432], [188, 440], [180, 448], [172, 456], [162, 464], [4, 472], [0, 480], [2, 488], [0, 496], [2, 504], [0, 512], [0, 520], [6, 528], [0, 536], [0, 544], [0, 552], [0, 560], [0, 568], [0, 576], [0, 584], [0, 592], [0, 600], [0, 608], [2, 616], [2, 624], [0, 632], [2, 640], [0, 648], [0, 656], [0, 664], [0, 672], [2, 680], [0, 688], [0, 696], [0, 704], [2, 712], [0, 720], [0, 728], [0, 736], [0, 744], [4, 752], [24, 760], [42, 768], [62, 776], [80, 784], [100, 792], [118, 800], [136, 808], [154, 816], [176, 824], [216, 832], [256, 840], [290, 848], [338, 856], [384, 864], [406, 864], [496, 856], [624, 848], [718, 840], [714, 832], [712, 824], [712, 816], [708, 808], [704, 800], [706, 792], [702, 784], [692, 776], [670, 768], [656, 760], [652, 752], [648, 744], [642, 736], [638, 728], [634, 720], [630, 712], [632, 704], [632, 696], [634, 688], [634, 680], [634, 672], [636, 664], [636, 656], [640, 648], [644, 640], [648, 632], [652, 624], [658, 616], [670, 608], [686, 600], [702, 592], [720, 584], [742, 576], [758, 568], [776, 560], [786, 552], [786, 544], [736, 536], [702, 528], [662, 520], [622, 512], [582, 504], [518, 496], [454, 488], [382, 480], [296, 472], [222, 464], [232, 456], [244, 448], [258, 440], [272, 432], [286, 424], [298, 416], [312, 408], [328, 400], [340, 392], [352, 384], [368, 376], [368, 368], [366, 360], [360, 352], [348, 344], [338, 336], [326, 328], [302, 320], [270, 312], [240, 304], [212, 296], [186, 288], [170, 280], [170, 272], [178, 264], [190, 256], [210, 248], [238, 240], [272, 232], [296, 224], [318, 216], [318, 208], [312, 200]];
  const PEAK = { id: 'peak', to: 'G03', rect: [262, 196, 346, 226], arrival: [210, 242], arrow: [304, 212] };
  function g02() { const d = G.D && G.D.scenes && G.D.scenes.G02; if (!d) return; if (!d._outer0) { d._outer0 = d.outer; d._portals0 = d.portals.slice(); }
    const b = broke(); if (d._st === b) return; d._st = b;
    d.outer = b ? BROKEN_OUTER : d._outer0;
    d.portals = d._portals0.filter(p => p.id === 'west').concat(b ? [PEAK] : []);
    if (SC.id === 'G02' && SC.def === d) { const ys = d.outer.map(p => p[1]); SC.y0 = Math.min(...ys); SC.y1 = Math.max(...ys); if (!SC.walkable(G.H.x, G.H.y) && SC.snap) { const q = SC.snap(G.H.x, G.H.y, 'walk', 400); if (q) { G.H.x = q[0]; G.H.y = q[1]; } } } }
  const en0 = SC.enter.bind(SC); SC.enter = function (id) { try { g02(); } catch (e) {} return en0.apply(this, arguments); };
  setInterval(() => { try { g02(); } catch (e) {} }, 400);
  G.GDOBJ = { OBJ, g02 };
})();
