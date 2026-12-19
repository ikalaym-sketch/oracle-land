/* ==========================================================================
 * 檔案    : js/419_tk_city_ui.js
 * 版本    : r3.814.0  (2026-12-19)　新增：城內畫面（內政圖場景＋右側面板）
 * 說明    : 天下爭霸——城內畫面（城內改版計畫 v1 第 1 期：城下町布局、左右城牆與城門、空地、名牌、狀態看得見、頂列）。取代 413 舊的 pCity 清單版，面板登記在 TK.UI.ext.city。
 *           場景：a/tk/city 的內政底圖（1672×941，依 numbers.terr 選地形）＋本丸（5 文化 × Lv1–5，Lv4–5 疊旗、燈籠、屋瓦）
 *                 ＋城內建築 12 種（5 文化 × 3 階：Lv1→1、Lv2–3→2、Lv4–5→3）＋民宅群（依人口）＋特色建築（M.feat）。
 *                 8 個建築格（後排 4＋前排 4）沿主街排列；左右兩端用合戰城牆貼圖（城防 Lv＝牆階，左牆鏡像），主街處是城門；海港地形的港口放碼頭。
 *           狀態看得見：民宅數＝發展階段；攤販＝商業；稻草人、米俵＝農業；木樑＝技術；燈籠柱＝治安高；破牆角、流民帳篷＝治安低；
 *                 鷹架、殘骸、牆破口＝戰損（x.wall 有值）；倉庫、伐木所、石切場前的庫存堆＝勢力存量；靠岸的船＝通商數。物件沿用本傳 a/p/objs。
 *           頂列：上一座／下一座城、五種資源存量＋本城每回合收入、命令；左下：人口、治安、城防。
 *           面板：頁籤 建築／開發／城主。點場景裡的建物或空地選格；空地按「建造」開 413 的 pickB。
 *           .bg(p)：子面板（pickB、pickH、lord）開著時，底下照樣畫城內場景（413 drawPanel 呼叫）。
 *           .pan(dx)：拖曳捲動（413 U.move 呼叫）。
 * 依賴    : 402（TK.MAP.img／rsty／feat）、404（城內邏輯）、407（TK.PORT）、408（TK.KIT）、413（TK.UI.kit／ext）
 * ========================================================================== */
'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, U = TK.UI, K = TK.KIT, X = U.kit, P = K.P;
  const S = () => TK.S, D = () => TK.D, pf = () => TK.S.pf, ctx = () => G.ctx, M = () => TK.MAP;
  const SW = 1672, SH = 941, Y0 = 214, Y1 = 846;   /* 場景顯示範圍（原圖 y）：鏡頭比整張近 1.3 倍 */
  const PW = 272;   /* 右側面板寬 */
  /* 城下町布局（原圖地基中心）：主街 y≈616 橫貫；後排＝本丸＋左右各 2 格，前排＝4 格＋特色建築 2 座；左右兩端是城牆與城門 */
  const SLOT = [[540, 508], [1130, 508], [708, 718], [952, 718], [290, 508], [1380, 508], [220, 718], [1440, 718]];
  const KEEP = [836, 486], DOCK = [1220, 285], FEAT = [[1196, 718], [464, 718]], HOUSE = [[415, 430], [1255, 430], [650, 420], [1022, 420]];
  const WALLX = 1582, ROADY = 616, WSLOPE = 122 / 320;   /* 右牆在主街處的 x；牆的斜率（貼圖遠近錨點差） */
  const ART = { souko: 'warehouse', heiei: 'barracks', kobo: 'workshop', kenkyu: 'academy', kojo: 'training', minato: 'port', ta: 'field', ichi: 'market', bassai: 'lumber', ishi: 'quarry', kaji: 'forge' };
  const EF = { souko: '分城倉庫額度', heiei: '徵兵上限、訓練', kobo: '攻城器具等級', kenkyu: '研究點數、研發欄位', kojo: '學習特性、訓練', minato: '航路、港口通商', ta: '糧產量', ichi: '金收入', bassai: '木材產量', ishi: '石材產量', kaji: '鐵產量' };
  const WMAT = ['fence', 'stockade', 'earth', 'stone', 'bastion'];
  /* 本丸 Lv4–5 裝飾（交接 keepDecorationExamples：dx／dy 為原圖像素，scale 為素材倍率） */
  const DECO = {
    jp: { 4: [-175, 24, -28, -33, -210], 5: [-196, 24, -28, -37, -237] }, cn: { 4: [-178, 24, -30, -91, -172], 5: [-196, 24, -32, -90, -193] },
    no: { 4: [-178, 24, -32, -62, -151], 5: [-194, 24, -32, -48, -237] }, go: { 4: [-169, 24, -23, -53, -178], 5: [-178, 24, -20, -53, -203] },
    gr: { 4: [-165, 24, -40, -41, -152], 5: [-196, 24, -34, -107, -166] } };
  const FLAGX = { jp: 89, cn: 89, no: 89, go: 92, gr: 88 };
  const OI = {}, obj = n => { let i = OI[n]; if (!i) { i = OI[n] = new Image(); i.src = 'a/p/objs/' + n + '.webp?v=' + G.VER; } return i.complete && i.naturalWidth ? i : null; };   /* 本傳物件圖 */
  const img = n => M().img(n, 'city'), wimg = n => M().img('wl/' + n, 'war');
  const TOP = {};   /* 圖的最上方不透明列（原圖 y），選取箭頭、點擊範圍用；每張只算一次 */
  function topOf(im) { if (!im) return null; const k = im.src; if (TOP[k] !== undefined) return TOP[k];
    const w = 64, h = Math.round(64 * im.naturalHeight / im.naturalWidth), cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); g.drawImage(im, 0, 0, w, h);
    let t = 0; try { const d = g.getImageData(0, 0, w, h).data; outer: for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { t = y; break outer; } } catch (e) { t = 0; }
    return (TOP[k] = t * im.naturalHeight / h); }
  const tier = lv => (lv >= 4 ? 3 : lv >= 2 ? 2 : 1);
  const styOf = id => M().rsty(D().S[id].r);
  const terOf = id => ((D().N.terr || {})[D().S[id].r] || 'plain');
  const slotPos = (id, i, b) => (b && b.k === 'minato' && terOf(id) === 'harbor' ? DOCK : SLOT[i]);
  const rnd = s => { let r = s | 0 || 1; return () => (r = (r * 16807) % 2147483647) / 2147483647; };
  const idSeed = id => [...id].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) & 0xffff;
  /* 城的狀態（場景要畫什麼；每幀算，數值都是現成欄位） */
  function stateOf(id) { const x = S().X[id], f = x.o, r = (S().F[f] || {}).res || {}, d = x.dev || {}, pc = TK.popCap(x) || 1;
    const dmg = !!x.wall, wmin = x.wall ? Math.min(...x.wall.map(L => Math.min(...L))) : 1;
    return { sec: d.sec || 0, agr: d.agr || 0, com: d.com || 0, tec: d.tec || 0, pop: x.pop / pc, hm: x.hm || 1, def: Math.max(1, Math.min(5, (x.def && x.def.lv) || 1)), dmg, wbr: wmin < 0.5,
      food: r.food || 0, wood: r.wood || 0, stone: r.stone || 0, troops: TK.teams ? TK.teams(x.tr) : 0,
      ships: D().S[id].port && x.b.some(b => b && b.k === 'minato') ? Math.min(3, (TK.ptList ? TK.ptList(f).length : 0) + 1) : 0 }; }
  const stage = s => (s.hm >= 5 && s.pop > 0.7 ? 5 : s.hm >= 4 ? 4 : s.hm >= 3 ? 3 : s.hm >= 2 ? 2 : 1);

  /* ---------- 鏡頭 ---------- */
  function cam(p) { const k = G.LH / (Y1 - Y0), vw = (G.LW - PW) / k, max = Math.max(0, SW - vw);
    if (p.cx === undefined) p.cx = Math.max(0, Math.min(max, KEEP[0] - vw / 2));
    p.cx = Math.max(0, Math.min(max, p.cx)); return { k, ox: -p.cx * k, oy: -Y0 * k }; }
  const sx = (q, x) => q.ox + x * q.k, sy = (q, y) => q.oy + y * q.k;

  /* ---------- 場景元件 ---------- */
  function drawImg(q, im, ax, ay, sc, x, y, al, flip) { if (!im) return; const c = ctx(), w = im.naturalWidth * sc * q.k, h = im.naturalHeight * sc * q.k, X0 = sx(q, x) - ax * sc * q.k, Y = sy(q, y) - ay * sc * q.k;
    if (al !== undefined) c.globalAlpha = al; if (flip) { c.save(); c.translate(sx(q, x), 0); c.scale(-1, 1); c.drawImage(im, -ax * sc * q.k, Y, w, h); c.restore(); } else c.drawImage(im, X0, Y, w, h); c.globalAlpha = 1; }
  /* 物件：地基在 (x,y)，以寬 w（原圖像素）等比縮放 */
  function prop(q, n, x, y, w, al, flip) { const im = obj(n); if (!im) return; drawImg(q, im, im.naturalWidth / 2, im.naturalHeight * 0.96, w / im.naturalWidth, x, y, al, flip); }
  function shadow(q, x, y, w) { const c = ctx(); c.fillStyle = 'rgba(20,14,8,.28)'; c.beginPath(); c.ellipse(sx(q, x), sy(q, y + 6), w * q.k / 2, 10 * q.k, 0, 0, Math.PI * 2); c.fill(); }
  /* 空地：整過的土＋四角測量樁＋繩 */
  function lot(q, x, y, sel) { const c = ctx(), X0 = sx(q, x), Y = sy(q, y), rx = 82 * q.k, ry = 24 * q.k;
    const g = c.createRadialGradient(X0, Y, 2, X0, Y, rx); g.addColorStop(0, 'rgba(120,88,52,.55)'); g.addColorStop(0.75, 'rgba(120,88,52,.35)'); g.addColorStop(1, 'rgba(120,88,52,0)');
    c.save(); c.translate(X0, Y); c.scale(1, ry / rx); c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, Math.PI * 2); c.fill(); c.restore();
    const P = [[-74, -18], [74, -18], [74, 20], [-74, 20]];
    c.strokeStyle = sel ? 'rgba(255,236,170,.95)' : 'rgba(236,222,190,.75)'; c.lineWidth = Math.max(1, 1.6 * q.k * 2); c.beginPath();
    P.concat([P[0]]).forEach((v, i) => { const px = X0 + v[0] * q.k, py = Y + v[1] * q.k - 10 * q.k; i ? c.lineTo(px, py) : c.moveTo(px, py); }); c.stroke();
    P.forEach(v => prop(q, 'obj_survey_stake', x + v[0], y + v[1], 16)); }
  function lockLot(q, x, y) { const X0 = sx(q, x), Y = sy(q, y); prop(q, 'obj_bush', x - 40, y, 70); prop(q, 'obj_bush', x + 46, y + 6, 56, 1, 1); K.icon('ui_slot_lock_icon', X0, Y - 6, 16); }
  function selMark(q, x, y, h) { const c = ctx(), X0 = sx(q, x), Y = sy(q, y), t = performance.now() / 1000;
    const ty = Y - h * q.k - 4 + Math.sin(t * 4) * 3; c.fillStyle = '#f0d896'; c.strokeStyle = '#1a0f0c'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(X0 - 8, ty - 10); c.lineTo(X0 + 8, ty - 10); c.lineTo(X0, ty); c.closePath(); c.fill(); c.stroke(); }
  let BI = null; const badge = () => { if (!BI) { BI = new Image(); BI.src = 'a/tk/ui/ui_badge.webp?v=' + G.VER; } return BI.complete && BI.naturalWidth ? BI : null; };
  /* 名牌：木牌三段（ui_badge 左右各留 12px），寫名稱＋等級 */
  function plaque(q, x, y, name, lv, mode) { const c = ctx(), X0 = sx(q, x), Y = sy(q, y) + 4; c.font = `900 ${10 * G.FS()}px ${G.FONT_S}`;
    const lt = lv ? 'Lv' + lv : '', w = Math.round(c.measureText(name).width + (lv ? 30 : 0) + 18), h = 17, x0 = X0 - w / 2;
    const bg = mode === 'work' ? 'rgba(84,56,26,.92)' : mode === 'lock' ? 'rgba(30,22,16,.78)' : 'rgba(239,226,196,.94)';
    const bi = badge(); if (!bi) X.box(x0, Y, w, h, bg, '#6a4a20', 3); else { const e = 12, eh = h / bi.naturalHeight * e; c.drawImage(bi, 0, 0, e, 40, x0, Y, eh, h); c.drawImage(bi, e, 0, 64 - 2 * e, 40, x0 + eh, Y, w - 2 * eh, h); c.drawImage(bi, 64 - e, 0, e, 40, x0 + w - eh, Y, eh, h); } if (bi && mode) { c.fillStyle = mode === 'work' ? 'rgba(84,56,26,.55)' : 'rgba(20,14,10,.55)'; G.rr(x0 + 2, Y + 2, w - 4, h - 4, 3); c.fill(); }
    const ink = mode ? '#f0d896' : '#2a1d12'; G.txt(name, x0 + 10, Y + h / 2 + 1, 10, ink, 'left', G.FONT_S, 900); if (lt) G.txt(lt, x0 + w - 7, Y + h / 2 + 1, 10, mode ? '#f0d896' : '#854f0b', 'right', G.FONT, 900); }
  /* 城牆：合戰的城牆貼圖（往畫面深處延伸），左右兩端各一列，主街處是城門；左牆鏡像 */
  const WA = { wall: [[210, 660], [88, 340]], gate: [[260, 836], [138, 516]] };
  function wallLine(q, st, tr, s) { const m = WMAT[tr - 1], t = st + '_' + tr + '_' + m, br = s.wbr ? '_breach' : '_intact';
    const parts = [[340, 450, 'wallend_' + t + '_far', WA.wall], [450, 556, 'wall_' + t + '_intact', WA.wall], [556, 690, 'gate_' + t + br, WA.gate], [690, 812, 'wall_' + t + (s.dmg ? br : '_intact'), WA.wall], [812, 950, 'wall_' + t + '_intact', WA.wall]];
    if (parts.some(v => !wimg(v[2]))) return false; const c = ctx(), v = 0.34 * q.k;
    const X = y => WALLX + (y - ROADY) * WSLOPE;
    for (const side of [1, -1]) { c.save(); if (side < 0) { const mx = sx(q, SW / 2); c.translate(2 * mx, 0); c.scale(-1, 1); }
      for (const [ya, yb, n, A] of parts) { const im = wimg(n), Nn = [sx(q, X(yb)), sy(q, yb)], Fp = [sx(q, X(ya)), sy(q, ya)], ax = A[1][0] - A[0][0], ay = A[1][1] - A[0][1], bx = Fp[0] - Nn[0], by = Fp[1] - Nn[1];
        const m11 = bx / ax, m21 = (by - v * ay) / ax, e = Nn[0] - m11 * A[0][0], f = Nn[1] - m21 * A[0][0] - v * A[0][1]; c.save(); c.transform(m11, m21, 0, v, e, f); c.drawImage(im, 0, 0); c.restore(); }
      c.restore(); }
    return true; }

  /* ---------- 場景 ---------- */
  function scene(p, live) { const id = p.id, x = S().X[id], st = styOf(id), q = cam(p), c = ctx(), s = stateOf(id), sg = stage(s), R = rnd(idSeed(id)), ter = terOf(id);
    c.fillStyle = '#1a140e'; c.fillRect(0, 0, G.LW, G.LH);
    drawImg(q, img('naisei_' + ter), 0, 0, 1, 0, 0);
    /* 港口通商：靠岸的船 */
    const BOAT = { harbor: [[1480, 268], [180, 270], [520, 262]], river: [[470, 268], [190, 284]] }[ter];
    if (s.ships && BOAT) BOAT.slice(0, s.ships).forEach((v, i) => prop(q, 'obj_carrier_boat', v[0], v[1], 104 - i * 12, 1, i % 2));
    const L = [];   /* 依地基 y 排序後畫 */
    /* 民宅：發展階段越高越多 */
    const ht = sg >= 4 ? 3 : sg >= 2 ? 2 : 1, hn = [1, 2, 3, 4, 4][sg - 1];
    HOUSE.slice(0, hn).forEach((h, i) => L.push({ y: h[1], f: () => drawImg(q, img('town_housing_' + st + '_' + ht), 208, 324, 0.5, h[0], h[1], undefined, i % 2) }));
    ['', '_b'].forEach((sfx, i) => { const fid = id + sfx, f = FEAT[i]; if (M().img('feat_' + fid, 'feat')) L.push({ y: f[1], f: () => { M().feat(fid, sx(q, f[0]), sy(q, f[1]), 416 * 0.5 * q.k); } }); });
    const hm = s.hm, kimg = img('keep_' + st + '_' + hm);
    L.push({ y: KEEP[1], f: () => { shadow(q, KEEP[0], KEEP[1], 300); drawImg(q, kimg, 256, 446, 2 / 3, KEEP[0], KEEP[1]); const d = DECO[st] && DECO[st][hm];
      if (d) { const [fx, fy, lx, ly, ry] = d; drawImg(q, img('deco_flag_' + st), FLAGX[st], 240, 0.4, KEEP[0] + fx, KEEP[1] + fy); drawImg(q, img('deco_flag_' + st), FLAGX[st], 240, 0.4, KEEP[0] - fx, KEEP[1] + fy);
        drawImg(q, img('deco_lamp_' + st), 128, 16, 0.135, KEEP[0] + lx, KEEP[1] + ly); drawImg(q, img('deco_lamp_' + st), 128, 16, 0.135, KEEP[0] - lx, KEEP[1] + ly);
        drawImg(q, img('deco_ridge_' + st), 128, 240, 0.205, KEEP[0], KEEP[1] + ry); }
      const kt = topOf(kimg), kh = kt === null ? 200 : (446 - kt) * 2 / 3;
      if (s.dmg) prop(q, 'obj_rb_scaffold', KEEP[0] + 120, KEEP[1] + 4, 90);
      if (p.bs === -1) selMark(q, KEEP[0], KEEP[1], kh);
      if (x.q && x.q.k === 'hm') prop(q, 'obj_rb_scaffold', KEEP[0] - 110, KEEP[1] + 4, 96);
      plaque(q, KEEP[0], KEEP[1] + 14, '本丸', hm, x.q && x.q.k === 'hm' ? 'work' : null);
      if (live) X.push({ x: sx(q, KEEP[0] - 160), y: sy(q, KEEP[1] - kh), w: 320 * q.k, h: (kh + 40) * q.k, t: 'keep', f: () => { p.bs = -1; p.tab = 'b'; } }); } });
    const n = TK.slots(x), N = D().N;
    SLOT.forEach((s0, i) => { const ing = x.q && x.q.k === 'b' && x.q.i === i, b = x.b[i] || (ing ? { k: x.q.b, lv: 1, nw: 1 } : null), pos = slotPos(id, i, b), lock = i >= n;
      L.push({ y: pos[1], f: () => {
        let bh = 40; if (b) { const im = img('town_' + ART[b.k] + '_' + st + '_' + tier(b.lv)), tt = topOf(im); bh = tt === null ? 120 : Math.max(40, (324 - tt) * 0.5); shadow(q, pos[0], pos[1], 190);
          if (b.nw) { lot(q, pos[0], pos[1], p.bs === i); prop(q, 'obj_rb_scaffold', pos[0], pos[1] + 4, 130); prop(q, 'obj_rb_beam', pos[0] + 70, pos[1] + 14, 90); }
          else { drawImg(q, im, 208, 324, 0.5, pos[0], pos[1], s.dmg && (i + idSeed(id)) % 3 === 0 ? 0.8 : undefined); if (ing) prop(q, 'obj_rb_scaffold', pos[0] + 60, pos[1] + 4, 84); }
          if (p.bs === i) selMark(q, pos[0], pos[1], b.nw ? 120 : bh);
          plaque(q, pos[0], pos[1] + 14, N.bld[b.k].n, b.nw ? 0 : b.lv, ing ? 'work' : null);
          stock(q, b.k, pos, s); }
        else if (lock) { lockLot(q, pos[0], pos[1]); plaque(q, pos[0], pos[1] + 14, '本丸Lv' + Math.max(1, N.slots.findIndex(v => v > i)), 0, 'lock'); }
        else { lot(q, pos[0], pos[1], p.bs === i); if (p.bs === i) selMark(q, pos[0], pos[1], 40); plaque(q, pos[0], pos[1] + 14, '空地', 0); }
        if (live) X.push({ x: sx(q, pos[0] - 100), y: sy(q, pos[1] - bh), w: 200 * q.k, h: (bh + 40) * q.k, t: 'slot' + i, f: () => { p.bs = i; p.tab = 'b'; } }); } }); });
    /* 街景：開發、治安、戰損（位置固定於主街兩側，依數值決定擺幾個） */
    street(q, s, R, L);
    L.sort((a, b) => a.y - b.y).forEach(o => o.f());
    wallLine(q, st, s.def, s);
    /* 左右可捲的提示：邊緣淡影 */
    const g = c.createLinearGradient(0, 0, 24, 0); g.addColorStop(0, 'rgba(0,0,0,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); if (p.cx > 1) { c.fillStyle = g; c.fillRect(0, 0, 24, G.LH); }
    return q; }
  /* 倉庫、伐木所、石切場前的庫存堆（依勢力存量） */
  function stock(q, k, pos, s) { const lv = v => (v >= 15000 ? 3 : v >= 6000 ? 2 : v >= 1500 ? 1 : 0);
    const put = (n, cnt, w) => { for (let j = 0; j < cnt; j++) prop(q, n, pos[0] - 118 + j * 20, pos[1] + 18 + (j % 2) * 5, w); };
    if (k === 'souko') put('obj_carrier_rice', lv(s.food), 44); else if (k === 'bassai') put('obj_mine_timber', lv(s.wood), 58); else if (k === 'ishi') put('obj_mine_crates', lv(s.stone), 40); }
  /* 主街兩側的擺設：位置清單固定，依數值取前 n 個 */
  const SPOT = { stall: [[830, 652], [1074, 652], [586, 652], [1318, 652], [342, 652]], lamp: [[330, 596], [690, 596], [980, 596], [1340, 596]],
    farm: [[586, 806], [1318, 806], [830, 812]], beam: [[560, 572], [1110, 572]], ruin: [[380, 600], [1290, 604]], tent: [[470, 650], [1200, 655]], debris: [[600, 600], [1075, 604], [830, 612]] };
  function street(q, s, R, L) { const take = (k, n) => SPOT[k].slice(0, Math.max(0, Math.min(SPOT[k].length, n)));
    const STALL = ['obj_fest_dango_stall', 'obj_fest_mask_stall', 'obj_fest_pinwheel_stall', 'obj_fest_shooting_stall', 'obj_fest_dango_stall', 'obj_fest_mask_stall'];
    take('stall', Math.round(s.com / 190)).forEach((v, i) => L.push({ y: v[1], f: () => prop(q, STALL[i], v[0], v[1], 74, 1, i % 2) }));
    if (s.sec >= 120) take('lamp', 4).forEach(v => L.push({ y: v[1], f: () => prop(q, 'obj_lantern_pole_on', v[0], v[1], 22) }));
    take('farm', Math.round(s.agr / 330)).forEach((v, i) => L.push({ y: v[1], f: () => prop(q, i % 2 ? 'obj_carrier_rice' : 'obj_scarecrow', v[0], v[1], i % 2 ? 50 : 42) }));
    take('beam', Math.round(s.tec / 450)).forEach(v => L.push({ y: v[1], f: () => prop(q, 'obj_rb_beam', v[0], v[1], 86) }));
    if (s.sec < 60) { take('ruin', s.sec < 30 ? 2 : 1).forEach(v => L.push({ y: v[1], f: () => prop(q, 'obj_rb_wall_corner', v[0], v[1], 80) })); take('tent', s.sec < 30 ? 2 : 1).forEach(v => L.push({ y: v[1], f: () => prop(q, 'obj_tent_umeno', v[0], v[1], 84) })); }
    if (s.dmg) take('debris', 3).forEach((v, i) => L.push({ y: v[1], f: () => prop(q, i === 1 ? 'obj_fallen_gate' : 'obj_rb_mud', v[0], v[1], i === 1 ? 90 : 60, 1, i === 2) })); }

  /* ---------- 頂列 ---------- */
  const RI = { gold: 'icon_gold', food: 'icon_food', wood: 'icon_wood', stone: 'icon_stone', iron: 'icon_iron' };
  const num = v => (v >= 100000 ? Math.round(v / 10000) + '萬' : v >= 10000 ? (Math.floor(v / 1000) / 10) + '萬' : String(Math.floor(v)));
  const cities = () => TK.sitesOf(pf()).filter(i => S().X[i].city).sort((a, b) => (S().X[b].cap - S().X[a].cap) || (a < b ? -1 : 1));
  function topBar(p, live) { const id = p.id, x = S().X[id], fs = S().F[pf()], inc = TK.siteIncome(id), c = ctx(), h = 34, y = G.SAFE.t;
    if (!K.h3('ui_topbar', 0, y, G.LW, h)) { c.fillStyle = 'rgba(26,15,12,.88)'; c.fillRect(0, y, G.LW, h); }
    let tx = 10 + G.SAFE.l; const L = cities(), ix = L.indexOf(id), go = d => { if (L.length < 2) return; p.id = L[(ix + d + L.length) % L.length]; p.cx = undefined; p.bs = -1; };
    const arrow = (d) => { const c2 = ctx(), cx = tx + 11, cy = y + h / 2, on = L.length > 1; c2.fillStyle = on ? '#c9a45c' : 'rgba(201,164,92,.3)'; c2.beginPath(); c2.moveTo(cx - 5 * d, cy - 7); c2.lineTo(cx + 6 * d, cy); c2.lineTo(cx - 5 * d, cy + 7); c2.closePath(); c2.fill();
      if (live && on) X.push({ x: tx, y, w: 22, h, t: d < 0 ? 'prevCity' : 'nextCity', f: () => go(d) }); tx += 24; };
    arrow(-1); const nm = M().siteName(id); G.txt(nm, tx, y + h / 2, 15, '#f0d896', 'left', G.FONT_S, 900); c.font = `900 ${15 * G.FS()}px ${G.FONT_S}`; tx += c.measureText(nm).width + 6;
    X.box(tx, y + 9, 38, 17, x.cap ? '#b8352a' : 'rgba(201,164,92,.25)', '#c9a45c', 8); G.txt(x.cap ? '主城' : '分城', tx + 19, y + h / 2 + 1, 10, '#efe6d2', 'center', G.FONT, 900); tx += 42; arrow(1); tx += 6;
    const right = G.LW - 130 - G.SAFE.r, cw = Math.min(104, (right - tx) / 5);
    TK.RES.forEach((r, i) => { const bx = tx + i * cw, v = fs.res[r] || 0, d = inc[r] || 0; K.icon(RI[r], bx + 9, y + h / 2, 18);
      G.txt(num(v), bx + 20, y + h / 2 - 5, 12, '#efe6d2', 'left', G.FONT, 900); G.txt(d ? '+' + d : '—', bx + 20, y + h / 2 + 8, 9, d ? '#a8d888' : '#8a7f70', 'left', G.FONT, 900); });
    K.icon('icon_st_cmd', G.LW - 110 - G.SAFE.r, y + h / 2, 20); G.txt('命令 ' + fs.cmd, G.LW - 96 - G.SAFE.r, y + h / 2 + 1, 13, fs.cmd ? '#f0d896' : '#e8806c', 'left', G.FONT, 900);
    U.h.closeBtn(G.LW - 34 - G.SAFE.r, y + 4, 26); }
  /* 左下：人口、治安、城防 */
  function statusChips(p) { const x = S().X[p.id], s = stateOf(p.id), y = G.LH - 30 - G.SAFE.b; let tx = 8 + G.SAFE.l; const c = ctx();
    const chip = (t, col) => { c.font = `900 ${11 * G.FS()}px ${G.FONT}`; const w = c.measureText(t).width + 18; X.box(tx, y, w, 22, 'rgba(26,15,12,.78)', 'rgba(201,164,92,.55)', 11); G.txt(t, tx + w / 2, y + 12, 11, col || '#efe6d2', 'center', G.FONT, 900); tx += w + 6; };
    chip('人口 ' + num(x.pop) + '／' + num(TK.popCap(x))); chip('治安 ' + Math.round(s.sec), s.sec < 30 ? '#e8806c' : s.sec < 60 ? '#e8c070' : '#a8d888'); chip('城防 Lv' + s.def + (s.dmg ? '　修復中' : ''), s.dmg ? '#e8c070' : '#efe6d2'); }

  /* ---------- 右側面板 ---------- */
  const costRow = (x0, y, c) => { const RI = { gold: 'icon_gold', food: 'icon_food', wood: 'icon_wood', stone: 'icon_stone', iron: 'icon_iron' }; let tx = x0;
    TK.RES.forEach(r => { if (!c || !c[r]) return; const ok = (S().F[pf()].res[r] || 0) >= c[r]; K.icon(RI[r], tx + 9, y, 18); G.txt(String(c[r]), tx + 20, y + 1, 12, ok ? P.ink : P.ng, 'left', G.FONT, 900);
      const g = ctx(); g.font = `900 ${12 * G.FS()}px ${G.FONT}`; tx += 26 + g.measureText(String(c[r])).width + 6; }); };
  function tabs(x0, y, w, p) { const T = [['b', '建築'], ['d', '開發'], ['l', '城主']], tw = w / 3;
    T.forEach(([k, t], i) => { const on = p.tab === k, bx = x0 + i * tw; if (!K.h3(on ? 'ui_tab_on' : 'ui_tab_off', bx, y, tw - 2, 28)) X.box(bx, y, tw - 2, 28, on ? '#efe6d2' : '#4a3a2a', '#c9a45c', 4);
      G.txt(t, bx + tw / 2 - 1, y + 15, 13, on ? P.ink : '#cdbfa6', 'center', G.FONT_S, 900); X.push({ x: bx, y, w: tw - 2, h: 28, t: 'tab' + k, f: () => { p.tab = k; } }); }); }

  function pnBuild(p, x0, y, w, bot) { const id = p.id, x = S().X[id], N = D().N, fs = S().F[pf()], i = p.bs === undefined ? -1 : p.bs;
    const isK = i === -1, b = isK ? { k: 'honmaru', lv: x.hm || 1 } : x.b[i], n = TK.slots(x);
    const ing = x.q && ((isK && x.q.k === 'hm') || (!isK && x.q.k === 'b' && x.q.i === i));
    if (!isK && !b && ing) { G.txt(N.bld[x.q.b].n, x0, y + 10, 17, P.ink, 'left', G.FONT_S, 900); G.txt('建造中', x0 + w, y + 10, 13, P.acc, 'right', G.FONT, 900); y += 26;
      G.txt(EF[x.q.b] || '', x0, y + 6, 12, P.sub); y += 24; X.secHead(x0, y, w, '完工', '剩 ' + x.q.left + ' 回合'); y += 16; K.bar(x0, y, w, 10, 1 - x.q.left / Math.max(x.q.left, TK.timeOf(1, x))); return; }
    if (!isK && !b) { const lock = i >= n;
      G.txt(lock ? '未開放的空地' : '空地', x0, y + 10, 16, P.ink, 'left', G.FONT_S, 900); y += 30;
      if (lock) { const need = N.slots.findIndex(v => v > i); G.txt('本丸 Lv' + need + ' 開放', x0, y + 6, 12, P.sub); return; }
      G.txt('可蓋一座新建築', x0, y + 6, 12, P.sub);
      X.btn(x0, bot - 40, w, 34, '建造', () => X.panel({ k: 'pickB', id, slot: i, back: p }), { main: 1, fs: 14, off: !!x.q, why: '已有工程進行中' }); return; }
    const bd = N.bld[b.k], cap = isK ? bd.max : Math.min(bd.max, x.hm), max = b.lv >= cap, cost = max ? null : TK.bldCost(b.k, b.lv + 1, x);
    G.txt(bd.n, x0, y + 10, 17, P.ink, 'left', G.FONT_S, 900); G.txt('Lv ' + b.lv + '／' + bd.max, x0 + w, y + 10, 14, P.acc, 'right', G.FONT, 900); y += 22;
    K.bar(x0, y, w, 10, b.lv / bd.max); y += 20;
    const ef = isK ? '建築格 ' + n + ' 格' : bd.gold ? '金收入 +' + Math.round(bd.gold * 100 * b.lv) + '%' : bd.food ? '糧產量 +' + Math.round(bd.food * 100 * b.lv) + '%' : bd.wood ? '木材 +' + bd.wood * b.lv + '／回合' : bd.stone ? '石材 +' + bd.stone * b.lv + '／回合' : bd.iron ? '鐵 +' + bd.iron * b.lv + '／回合' : EF[b.k] || '';
    G.txt(ef, x0, y + 6, 12, P.sub); y += 26;
    if (ing) { X.secHead(x0, y, w, '升到 Lv' + x.q.to + ' 工程中', '剩 ' + x.q.left + ' 回合'); y += 16; K.bar(x0, y, w, 10, 1 - x.q.left / Math.max(x.q.left, TK.timeOf(x.q.to, x))); y += 24; }
    X.secHead(x0, y, w, max ? '等級' : '升級到 Lv' + (b.lv + 1), max ? '' : '工期 ' + TK.timeOf(b.lv + 1, x) + ' 回合'); y += 20;
    if (max) G.txt(b.lv >= bd.max ? '已達最高等級' : '要先把本丸升到 Lv' + (b.lv + 1), x0, y + 4, 12, P.sub);
    else costRow(x0, y + 4, cost);
    X.btn(x0, bot - 40, w, 34, '升級', () => X.res(TK.upBld(pf(), id, i)), { main: 1, fs: 14, off: max || !!x.q || !fs.cmd, why: max ? (b.lv >= bd.max ? '已達最高等級' : '建築等級不能超過本丸') : x.q ? '已有工程進行中' : '命令不足' }); }

  function pnDev(p, x0, y, w) { const id = p.id, x = S().X[id], N = D().N, fs = S().F[pf()];
    Object.keys(TK.DEV).forEach(k => { const v = x.dev[k];
      G.txt(TK.DEV[k][0], x0, y + 9, 13, P.ink, 'left', G.FONT_S, 900); G.txt(String(Math.round(v)), x0 + 96, y + 9, 13, P.acc, 'right', G.FONT, 900);
      K.bar(x0 + 104, y + 3, w - 104 - 62, 12, v / 1000, k === 'sec' && v < 60 ? '#b8352a' : null);
      X.btn(x0 + w - 56, y - 2, 56, 24, '開發', () => X.panel({ k: 'pickH', id, item: k, back: p }), { fs: 12, off: v >= 1000 || !fs.cmd, why: v >= 1000 ? '已達上限' : '命令不足' }); y += 36; });
    y += 4; K.icon('icon_gold', x0 + 9, y + 6, 18); G.txt('每次 ' + N.dev.cost, x0 + 22, y + 7, 12, P.sub); }

  function pnLord(p, x0, y, w) { const id = p.id, x = S().X[id], c = ctx();
    const ps = 72; c.fillStyle = 'rgba(60,44,30,.12)'; G.rr(x0, y, ps, ps, 6); c.fill();
    if (x.lord) TK.PORT.draw(x.lord, x0, y, ps, ps, 1); else G.txt('—', x0 + ps / 2, y + ps / 2, 22, P.dim, 'center');
    if (!K.fix('ui_portrait_frame', x0 - 4, y - 4, ps + 8, ps + 8)) { c.strokeStyle = '#854f0b'; c.lineWidth = 1.5; G.rr(x0, y, ps, ps, 6); c.stroke(); }
    G.txt('城主', x0 + ps + 12, y + 12, 11, P.dim); G.txt(x.lord || '未任命', x0 + ps + 12, y + 32, 16, P.ink, 'left', G.FONT_S, 900);
    if (x.lord) { const hs = TK.hs(x.lord); G.txt('統 ' + hs[0] + '　政 ' + hs[3], x0 + ps + 12, y + 54, 11, P.sub); }
    X.btn(x0 + w - 70, y + 20, 70, 28, '任命', () => X.panel({ k: 'lord', id, back: p }), { fs: 12 }); y += ps + 20;
    if (x.cap) return; X.secHead(x0, y, w, '委任'); y += 16; const L = TK.DL, bw = (w - 3 * 6) / 4;
    L.forEach((d, i) => X.btn(x0 + i * (bw + 6), y, bw, 28, d || '不委任', () => X.res(TK.setDeleg(pf(), id, d)), { fs: 12, on: (x.dl || '') === d })); }

  function draw(p) { if (!S().X[p.id]) { X.back(); return; } p.tab = p.tab || 'b'; if (p.bs === undefined) p.bs = -1;
    scene(p, true); statusChips(p); topBar(p, true);
    const x0 = G.LW - PW - 6 - G.SAFE.r, y0 = G.SAFE.t + 40, h = G.LH - y0 - 6 - G.SAFE.b; K.washi(x0, y0, PW, h);
    tabs(x0 + 12, y0 + 10, PW - 24, p); const ix = x0 + 18, iw = PW - 36, iy = y0 + 50, bot = y0 + h - 12;
    if (p.tab === 'd') pnDev(p, ix, iy, iw); else if (p.tab === 'l') pnLord(p, ix, iy, iw); else pnBuild(p, ix, iy, iw, bot);
    X.push({ x: x0, y: y0, w: PW, h, t: 'pane', f: () => {} }); }   /* 面板空白處不穿透到場景 */
  draw.bg = p => { if (S().X[p.id]) { scene(p, false); topBar(p, false); } };
  draw.pan = function (dx) { const p = U.V && U.V.pnl; if (!p || p.k !== 'city') return; const q = cam(p); p.cx -= dx / q.k; };
  U.ext.city = draw;
})();
