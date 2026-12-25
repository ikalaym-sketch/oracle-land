/* ==========================================================================
 * 檔案    : js/249_ol_base.js
 * 版本    : r3.844.0  (2026-12-25)　任務改版第一批（第 1、2、8、9 章、東村）與第二批（地圖上的妖怪、變異的人和劍豪、整條路堵住、千代丸和鈴）
 * 舊版    : r3.826.0  (2026-12-22)　天下爭霸：招式卡與卡面、召喚與隱藏奧義（秘傳試煉）、武將技能分頁、探索用據點自己的地圖與妖怪；電腦後期出兵、買賣；宿場吸引浪人；後期結算與清單畫面加速
 * 舊版    : r3.394.0  (2026-12-04)　新增：希臘線地圖（第 26 批）O01～O05 接入——頭目結界、石像掩體、競技場暴雨底圖
 * 說明    : 一、地圖：O01 克里特・迷宮之門、O02 石像之庭、O03 呂基亞火山谷（west 出口回 O04 神殿）、O04 奧林匹斯神殿（雲橋金環 ↔ O05；左下光圈回 E01）、
 *               O05 奧林匹斯競技場。劇情、魔物、頭目另批；目前從測試選單「地圖 › 外傳」進入。
 *           二、頭目結界（O01～O03）：預設封住右側約四分之一（擋路＋金色光牆循環）。G.OL.barrier(map,'dissolve') 播消散，第 8 格打開；'seal' 重新封住。
 *               每次進圖依狀態重建；尚未有劇情旗標前一律封住（ol_minotaur／ol_medusa／ol_chimera 之後預設打開）。
 *           三、石像掩體（O02）：四座近景石像依腳底 y 與角色排序；碰撞在 world.json。G.OL.hidden(sx,sy,tx,ty)＝凝視線是否被任一石像擋住（美杜莎用）。
 *           四、競技場暴雨（O05）：G.OL.storm(true／false) 切換底圖（淡入淡出）。
 * 素材    : a/ol/layers.json、a/ol/O0x_barrier_idle／dissolve.webp、O02_statue_cover_*.webp、O05_storm.webp
 * 依賴    : 02_scene（obstacles／walkable）、226（OCC 排序）、245_vp_base（路邊事件排除）
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC, ctx = G.ctx, TK = 1000 / 60, F = () => G.SAVE.data.flags;
  let LAY = null; fetch('a/ol/layers.json?v=' + G.VER).then(r => r.json()).then(j => { LAY = j; }).catch(() => {});
  const IM = {}; const img = n => { let im = IM[n]; if (!im) { im = IM[n] = new Image(); im.src = 'a/ol/' + n + '.webp?v=' + G.VER; } return im.complete && im.naturalWidth ? im : null; };
  const L = () => LAY && LAY[SC.id];
  const DONE = { O01: 'ol_minotaur', O02: 'ol_medusa', O03: 'ol_chimera' };
  /* ---------- 結界 ---------- */
  const BR = { map: null, st: 'sealed', t0: 0, poly: null };
  function setPoly(on) { const d = SC.def; if (!d) return; if (BR.poly) { d.obstacles = d.obstacles.filter(o => o !== BR.poly); BR.poly = null; }
    if (on && L() && L().barrier) { BR.poly = L().barrier.poly.map(p => p.slice()); d.obstacles.push(BR.poly); } }
  function brReset() { BR.map = SC.id; BR.t0 = G.t; const b = L() && L().barrier; if (!b) { BR.st = 'open'; setPoly(false); return; } BR.st = F()[DONE[SC.id]] ? 'open' : 'sealed'; setPoly(BR.st !== 'open'); }
  function barrier(map, cmd) { if (SC.id !== map || !L() || !L().barrier) return false; if (cmd === 'dissolve') { if (BR.st !== 'sealed') return false; BR.st = 'dissolving'; BR.t0 = G.t; return true; }
    if (cmd === 'seal') { BR.st = 'sealed'; BR.t0 = G.t; setPoly(true); return true; } if (cmd === 'open') { BR.st = 'open'; setPoly(false); return true; } return false; }
  function brStep() { if (!LAY || !SC.def) return; if (BR.map !== SC.id) brReset();
    if (BR.st === 'dissolving') { const b = L().barrier, ms = (G.t - BR.t0) * TK, M = b.dissolve.ms; let s = 0, i = 0; for (; i < M.length; i++) { s += M[i]; if (ms < s) break; } if (i >= 7) { BR.st = 'open'; setPoly(false); } } }
  function brDraw() { const b = L() && L().barrier; if (!b || BR.st === 'open') return; const A0 = BR.st === 'sealed' ? b.idle : b.dissolve, im = img(A0.img); if (!im) return;
    const tot = A0.ms.reduce((a, c) => a + c, 0); let ms = (G.t - BR.t0) * TK; if (BR.st === 'sealed') ms %= tot; let i = 0, s = 0; for (; i < A0.ms.length - 1; i++) { s += A0.ms[i]; if (ms < s) break; }
    const r = A0.rects[i]; ctx.drawImage(im, r[0], r[1], r[2], r[3], b.pos[0] - b.anc[0], b.pos[1] - b.anc[1], r[2], r[3]); }
  /* 光牆是斜的：排序 y 取主角所在 x 對應的牆線位置 */
  const segY = b => { const [[x0, y0], [x1, y1]] = b.seg, q = Math.max(0, Math.min(1, (G.H.x - x0) / ((x1 - x0) || 1))); return y0 + (y1 - y0) * q; };
  /* ---------- 石像掩體 ---------- */
  const drawCover = c => { const im = img(c.img); if (im) ctx.drawImage(im, c.pos[0] - c.anc[0], c.pos[1] - c.anc[1], c.size[0], c.size[1]); };
  function segHit(ax, ay, bx, by, P) { const n = P.length; for (let i = 0; i < n; i++) { const [cx, cy] = P[i], [dx, dy] = P[(i + 1) % n], d = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx); if (!d) continue;
      const t = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / d, u = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / d; if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return true; } return false; }
  const hidden = (sx, sy, tx, ty) => { const c = L() && L().covers; return !!(c && c.some(o => segHit(sx, sy, tx, ty, o.poly))); };
  /* ---------- 競技場暴雨 ---------- */
  const STM = { on: false, a: 0 };
  (function hkO() { const O = G.OCC; if (!O || !O.add) return setTimeout(hkO, 80); const oa = O.add.bind(O);
    O.add = function (Ls) { oa(Ls); const l = L(); if (!l) return; if (l.covers) for (const c of l.covers) Ls.push({ y: c.pos[1], oc: { fn: () => drawCover(c) } }); if (l.barrier && BR.st !== 'open') Ls.push({ y: segY(l.barrier), oc: { fn: brDraw } }); }; })();
  const dl0 = G.drawLoot; G.drawLoot = function () { if (SC.id === 'O05') { STM.a += ((STM.on ? 1 : 0) - STM.a) * 0.04; if (STM.a > 0.01) { const im = img('O05_storm'); if (im) { ctx.save(); ctx.globalAlpha = Math.min(1, STM.a); ctx.drawImage(im, 0, 0, SC.def.w, SC.def.h); ctx.restore(); } } } return dl0.apply(this, arguments); };
  (function hkH() { if (!G.heroStep) return setTimeout(hkH, 60); const hs0 = G.heroStep; G.heroStep = function () { try { brStep(); } catch (x) {} return hs0.apply(this, arguments); }; })();
  const en0 = SC.enter.bind(SC); SC.enter = function () { if (BR.poly && SC.def) { SC.def.obstacles = SC.def.obstacles.filter(o => o !== BR.poly); BR.poly = null; } BR.map = null; STM.on = false; STM.a = 0; return en0.apply(this, arguments); };
  /* 希臘地圖也不出日本的路邊事件 */
  (function he() { const EV = G.EV; if (!EV || !EV.enter) return setTimeout(he, 80); const e0 = EV.enter; EV.enter = function (id) { if (/^O\d\d$/.test(id) && !(G.TK && G.TK.LIVE && G.TK.LIVE.on)) {   /* r3.826：天下爭霸的仗照常進場 */  EV.cur = null; EV.props = []; EV.wprops = []; G.NPC = G.NPC.filter(n => !n.wp); if (G.MYE && G.MYE.enter(id)) EV.cool = 1; return; }   /* r3.844.0：地圖上的妖怪（355）、堵路的東西（24）這裡也會有 */ return e0.apply(this, arguments); }; })();
  G.OL = { L: () => LAY, BR, barrier, hidden, storm: on => { STM.on = !!on; }, STM };
})();
