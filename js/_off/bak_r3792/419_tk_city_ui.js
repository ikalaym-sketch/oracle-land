/* ==========================================================================
 * 檔案    : js/419_tk_city_ui.js
 * 版本    : r3.814.0  (2026-12-19)　改寫：城內畫面改成俯視格子（城內改版計畫 v3 第 1 期）；舊側面版備份在 _off/bak_r3792/419_tk_city_ui_side.js；第 2 期：建築圖紙（4 欄卡片＋加成預覽）、建造預覽與影響範圍發光（綠＝加成、紅＝減成）、移建／互換、拆除確認、清林；名牌最後畫；城名直條加家紋
 * 說明    : 天下爭霸——城內畫面。邏輯在 420（TK.CG）。面板登記在 TK.UI.ext.city。
 *           場景（原圖 2880×1728，鏡頭 p.cam＝{x,y,z}：畫面中央對準的原圖座標與縮放）：
 *             底圖（俯視底圖未到：用區域圖裁這座城附近放大）→ 範圍外壓暗 → 每圈地表（地表階 1–4）→ 大手道、小路 →
 *             依地基 y 排序：地形格、町屋、空地樁、建築、本丸、城牆（1–3 道，沿格子邊，城門在大手道上；天然屏障處不蓋）→ 選取框、名牌、城名直條。
 *           暫代圖：建築＝據點建築圖 bld_*；町屋＝bld_village_*；本丸＝bld_castle_*；牆＝合戰城牆 wl/ 貼圖沿格子邊斜貼；地表、路面＝內政側面底圖裁出的地面材質。
 *           操作：單指拖曳平移（放開有慣性）、雙指／滾輪縮放；點格子選取→右側面板滑出；左側圓鈕：開發、城主、小路（小路模式點格子鋪／拆）。
 *           .bg(p) 子面板開著時照畫場景；.pan／.zoom／.rel 由 413 的輸入呼叫。
 * 依賴    : 402（TK.MAP）、404（城內邏輯）、407（TK.PORT）、408（TK.KIT）、413（TK.UI.kit／ext）、420（TK.CG）
 * ========================================================================== */
'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, U = TK.UI, K = TK.KIT, X = U.kit, P = K.P;
  const S = () => TK.S, D = () => TK.D, pf = () => TK.S.pf, ctx = () => G.ctx, M = () => TK.MAP, CG = () => TK.CG;
  const SW = 2880, SH = 1728, PW = 272;
  const ART = { souko: 'warehouse', heiei: 'barracks', kobo: 'workshop', kenkyu: 'academy', kojo: 'training', minato: 'port', ta: 'field', ichi: 'market', bassai: 'lumber', ishi: 'quarry', kaji: 'forge' };
  const EF = { souko: '分城倉庫額度', heiei: '徵兵上限、訓練', kobo: '攻城器具等級', kenkyu: '研究點數、研發欄位', kojo: '學習特性、訓練', minato: '航路、港口通商', ta: '糧產量', ichi: '金收入', bassai: '木材產量', ishi: '石材產量', kaji: '鐵產量' };
  const TRN = { water: '靠水', mount: '靠山', wood: '靠林', street: '主街', hill: '高台', mine: '鄰近礦山', quarry: '鄰近石場', onsen: '鄰近溫泉' };
  const TEF = { forest: '鄰格的伐木所有加成', bamboo: '鄰格的伐木所有加成', hill: '蓋在上面的研究所、兵營有加成', rock: '鄰格算靠山；擋在城牆外就是天然屏障', mine: '範圍內的鍛冶場鐵 +30%', quarry: '範圍內的石切場石材 +30%', lake: '鄰格算靠水；擋在城牆外就是天然屏障', onsen: '鄰格兵營、校場的傷兵恢復較快' };
  const WMAT = ['fence', 'stockade', 'earth', 'stone', 'bastion'];
  const RI = { gold: 'icon_gold', food: 'icon_food', wood: 'icon_wood', stone: 'icon_stone', iron: 'icon_iron' };
  const num = v => (v >= 100000 ? Math.round(v / 10000) + '萬' : v >= 10000 ? (Math.floor(v / 1000) / 10) + '萬' : String(Math.floor(v)));
  const sty = id => M().rsty(D().S[id].r);
  const OI = {}, obj = n => { let i = OI[n]; if (!i) { i = OI[n] = new Image(); i.src = 'a/p/objs/' + n + '.webp?v=' + G.VER; } return i.complete && i.naturalWidth ? i : null; };
  const bld = n => M().img(n, 'bld'), wl = n => M().img('wl/' + n, 'war');

  /* ---------- 鏡頭 ---------- */
  function fitZ(p) { const x = S().X[p.id], R = CG().R(x); return Math.max(0.24, Math.min(1.2, (G.LH - 70) / ((4 * R + 2) * 48 + 140))); }
  function cam(p) { if (!p.cam) p.cam = { x: 1440, y: 864 - 30, z: fitZ(p) }; const c = p.cam, x = S().X[p.id], R = CG().R(x), hw = (R + 1.5) * 96, hh = (R + 1.5) * 48 + 80;
    c.z = Math.max(0.22, Math.min(1.6, c.z)); c.x = Math.max(1440 - hw, Math.min(1440 + hw, c.x)); c.y = Math.max(864 - hh, Math.min(864 + hh, c.y));
    const vw = G.LW - (p.sel || p.tab !== 'b' || p.mode === 'build' || p.mode === 'move' ? PW : 0); return { z: c.z, ox: vw / 2 - c.x * c.z, oy: (G.LH + 20) / 2 - c.y * c.z }; }
  const sx = (q, x) => q.ox + x * q.z, sy = (q, y) => q.oy + y * q.z;
  const tileS = (q, i, j) => { const [x, y] = CG().pos(i, j); return [sx(q, x), sy(q, y)]; };
  const toUV = (q, X0, Y0) => { const mx = (X0 - q.ox) / q.z, my = (Y0 - q.oy) / q.z, a = (mx - 1440) / 96, b = (my - 288) / 48; return [(a + b) / 2, (b - a) / 2]; };

  /* ---------- 材質（暫代：從內政側面底圖裁地面、路面） ---------- */
  const PAT = {};
  function pat(ter, kind) { const k = ter + kind; if (PAT[k] !== undefined) return PAT[k]; const im = M().img('naisei_' + ter, 'city'); if (!im) return null;
    const cv = document.createElement('canvas'), road = kind === 'road'; cv.width = road ? 512 : 512; cv.height = road ? 48 : 160; const g = cv.getContext('2d');
    if (road) g.drawImage(im, 500, 596, 512, 40, 0, 0, 512, 48); else g.drawImage(im, 420, 690, 512, 140, 0, 0, 512, 160);
    return (PAT[k] = ctx().createPattern(cv, 'repeat')); }
  const TIERT = [null, 'rgba(236,226,206,.22)', 'rgba(160,156,148,.42)', 'rgba(184,178,166,.55)'];
  function diamond(c, q, r) { const lo = 6 - r - 0.5, hi = 6 + r + 0.5, P2 = [[lo, lo], [hi, lo], [hi, hi], [lo, hi]].map(([u, v]) => { const [x, y] = CG().pos(u, v); return [sx(q, x), sy(q, y)]; });
    c.moveTo(P2[0][0], P2[0][1]); for (let i = 1; i < 4; i++) c.lineTo(P2[i][0], P2[i][1]); c.closePath(); }

  /* ---------- 物件繪製 ---------- */
  function sprite(q, im, ax, ay, sc, x, y, al, hits, hk) { if (!im) return null; const c = ctx(), w = im.naturalWidth * sc * q.z, h = im.naturalHeight * sc * q.z, X0 = sx(q, x) - ax * sc * q.z, Y0 = sy(q, y) - ay * sc * q.z;
    if (al !== undefined) c.globalAlpha = al; c.drawImage(im, X0, Y0, w, h); c.globalAlpha = 1; const r = [X0 + w * 0.2, Y0 + h * 0.25, w * 0.6, h * 0.55]; if (hits && hk) hits.push([r, hk]); return r; }
  const bImg = (k, st, lv) => { const t = lv >= 4 ? 3 : lv >= 2 ? 2 : 1;
    switch (k) { case 'ta': return 'bld_farm_common_' + t; case 'ichi': return 'bld_market_common_' + t; case 'bassai': return 'bld_lumber_common_' + t; case 'ishi': return 'bld_mine_common_' + t;
      case 'kaji': case 'kobo': return 'bld_workshop_common_' + t; case 'minato': case 'souko': return 'bld_port_' + st + '_' + t; case 'heiei': return 'bld_castle_' + st + '_1';
      case 'kojo': return 'bld_gate_' + st + '_1'; case 'kenkyu': return 'bld_temple_' + st + '_1'; } return 'bld_village_' + st + '_' + t; };
  function blob(q, x, y, rx, ry, c0, c1) { const c = ctx(), X0 = sx(q, x), Y0 = sy(q, y), g = c.createRadialGradient(X0, Y0 - ry * q.z * 0.3, 2, X0, Y0, rx * q.z); g.addColorStop(0, c0); g.addColorStop(1, c1);
    c.save(); c.translate(X0, Y0); c.scale(1, ry / rx); c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx * q.z, 0, Math.PI * 2); c.fill(); c.restore(); }
  function terrain(q, id, t, i, j, x, y, big) { const ter = CG().terOf(id);
    if (t === 'lake') { if (big) blob(q, x + 96 * 0 , y + 48, 170, 80, ter === 'snow' ? '#dfeaf2' : '#5a8fae', ter === 'snow' ? 'rgba(200,215,225,.2)' : 'rgba(40,80,110,.15)'); else if (!CG().terrain(id).lakeL.some(k => { const [a, b] = CG().unkey(k); return i - a >= 0 && i - a <= 1 && j - b >= 0 && j - b <= 1; })) blob(q, x, y, 80, 38, ter === 'snow' ? '#e4eef4' : '#5f94b2', 'rgba(40,80,110,.12)'); return; }
    if (t === 'hill') { blob(q, x, y, 92, 44, 'rgba(120,140,80,.75)', 'rgba(90,110,60,0)'); return; }
    if (t === 'onsen') { blob(q, x, y, 56, 26, '#bfe6ee', 'rgba(150,200,210,.2)'); return; }
    if (t === 'rock') { const im = obj('obj_isle_boulder_idle'); if (im) sprite(q, im, im.naturalWidth / 2, im.naturalHeight * 0.92, 150 / im.naturalWidth, x, y + 10); return; }
    if (t === 'mine' || t === 'quarry') { sprite(q, bld('bld_mine_common_' + (t === 'mine' ? 3 : 1)), 128, 196, 0.9, x, y + 8); return; }
    const im = obj('obj_bush'); if (!im) return; const n = t === 'bamboo' ? 4 : 5;   /* 森林、竹林：灌木群（暫代） */
    for (let k = 0; k < n; k++) { const a = (k * 2.4 + i) % 6.28, rr = k ? 30 : 0; sprite(q, im, im.naturalWidth / 2, im.naturalHeight * 0.95, (t === 'bamboo' ? 70 : 84) / im.naturalWidth, x + Math.cos(a) * rr * 1.6, y + Math.sin(a) * rr * 0.7 + 8); } }
  /* 城牆：合戰城牆貼圖沿格子邊仿射貼上（暫代；俯視城牆零件到了換） */
  const WA = { wall: [[210, 660], [88, 340]], gate: [[260, 836], [138, 516]] };
  function wallPiece(q, im, A, a, b) { if (!im) return; const c = ctx(), pa = CG().pos(a[0], a[1]), pb = CG().pos(b[0], b[1]); let Nn = [sx(q, pa[0]), sy(q, pa[1])], Fp = [sx(q, pb[0]), sy(q, pb[1])]; if (Fp[1] > Nn[1]) [Nn, Fp] = [Fp, Nn];
    const v = (A === WA.gate ? 0.17 : 0.24) * q.z, ax = A[1][0] - A[0][0], ay = A[1][1] - A[0][1], bx = Fp[0] - Nn[0], by = Fp[1] - Nn[1], m11 = bx / ax, m21 = (by - v * ay) / ax, e = Nn[0] - m11 * A[0][0], f = Nn[1] - m21 * A[0][0] - v * A[0][1];
    c.save(); c.transform(m11, m21, 0, v, e, f); c.drawImage(im, 0, 0); c.restore(); }
  function plaque(q, x, y, name, lv, mode) { const c = ctx(), X0 = sx(q, x), Y0 = sy(q, y); c.font = `900 ${10 * G.FS()}px ${G.FONT_S}`;
    const w = Math.round(c.measureText(name).width + (lv ? 28 : 0) + 16), h = 16, x0 = X0 - w / 2;
    X.box(x0, Y0, w, h, mode === 'work' ? 'rgba(84,56,26,.92)' : 'rgba(239,226,196,.92)', '#6a4a20', 3);
    G.txt(name, x0 + 8, Y0 + h / 2 + 1, 10, mode ? '#f0d896' : '#2a1d12', 'left', G.FONT_S, 900); if (lv) G.txt('Lv' + lv, x0 + w - 6, Y0 + h / 2 + 1, 10, mode ? '#f0d896' : '#854f0b', 'right', G.FONT, 900); }
  function tileGlow(q, i, j, col, fill) { const c = ctx(), P2 = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(([a, b]) => { const [x, y] = CG().pos(i + a, j + b); return [sx(q, x), sy(q, y)]; });
    c.save(); c.beginPath(); P2.forEach((v, k) => (k ? c.lineTo(v[0], v[1]) : c.moveTo(v[0], v[1]))); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); }
    c.strokeStyle = col; c.lineWidth = 2; c.shadowColor = col; c.shadowBlur = 8; c.stroke(); c.restore(); }

  /* ---------- 場景 ---------- */
  function scene(p, live) { const id = p.id, x = S().X[id], st = sty(id), ter = CG().terOf(id), c = ctx(), R = CG().R(x), cg = CG();
    if (live && (p.vx || p.vy)) { p.cam.x -= p.vx / p.cam.z; p.cam.y -= p.vy / p.cam.z; p.vx *= 0.9; p.vy *= 0.9; if (Math.abs(p.vx) + Math.abs(p.vy) < 0.3) p.vx = p.vy = 0; }
    const q = cam(p), hits = p._hits = []; c.fillStyle = '#2a2a1e'; c.fillRect(0, 0, G.LW, G.LH);
    /* 底圖暫代：區域圖裁這座城附近 960×576，放大 4 倍（俯視底圖到了換） */
    const s = D().S[id], rim = M().img(D().R[s.r].img); if (rim) { const cw = 960, ch = 576, x0 = Math.max(0, Math.min(rim.naturalWidth - cw, s.xy[0] - cw / 2)), y0 = Math.max(0, Math.min(rim.naturalHeight - ch, s.xy[1] - ch / 2));
      c.drawImage(rim, x0, y0, cw, ch, sx(q, -480), sy(q, -288), (SW + 960) * q.z, (SH + 576) * q.z); }   /* 比底圖大一圈，縮小時兩側不露底 */
    c.save(); c.beginPath(); c.rect(0, 0, G.LW, G.LH); diamond(c, q, R); c.fillStyle = 'rgba(10,8,4,.32)'; c.fill('evenodd'); c.restore();   /* 範圍外壓暗 */
    /* 地表：每圈一層，越內圈越精緻 */
    const gp = pat(ter, 'ground'); for (let d = R; d >= 1; d--) { const tr = d <= 1 ? 4 : cg.gTier(x, d); c.save(); c.beginPath(); diamond(c, q, d); if (d > 1) diamond(c, q, d - 1); c.clip('evenodd');
      if (gp) { gp.setTransform(new DOMMatrix([q.z, 0, 0, q.z, q.ox, q.oy])); c.globalAlpha = 0.85; c.fillStyle = gp; c.fillRect(0, 0, G.LW, G.LH); c.globalAlpha = 1; }
      if (TIERT[tr - 1]) { c.fillStyle = TIERT[tr - 1]; c.fillRect(0, 0, G.LW, G.LH); } c.restore(); }
    /* 道路：大手道（到外郭城門外接城外道路）＋小路 */
    const rp = pat(ter, 'road'), seg = [];
    const isR = (i, j) => cg.isRoad(x, i, j) || cg.isRd(x, i, j);
    for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) { if (!isR(i, j)) continue;
      for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const ni = i + a, nj = j + b; if (cg.d(ni, nj) <= 1) seg.push([i, j, i + a * 0.5, j + b * 0.5]); else if ((a > 0 || b > 0) && isR(ni, nj)) seg.push([i, j, ni, nj]); }
      if (cg.isRoad(x, i, j) && cg.d(i, j) === R) seg.push([i, j, i === 6 ? i : i + Math.sign(i - 6) * 2, j === 6 ? j : j + Math.sign(j - 6) * 2]); }   /* 外郭城門外接城外道路 */
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; const line = (w, st2) => { c.lineWidth = w; c.strokeStyle = st2; c.beginPath(); for (const [a, b, e, f] of seg) { const [x1, y1] = tileS(q, a, b), [x2, y2] = tileS(q, e, f); c.moveTo(x1, y1); c.lineTo(x2, y2); } c.stroke(); };
    line(46 * q.z, 'rgba(60,42,24,.6)'); if (rp) { rp.setTransform(new DOMMatrix([q.z, 0, 0, q.z, q.ox, q.oy])); line(38 * q.z, rp); } else line(38 * q.z, '#9c8160'); c.fillStyle = 'rgba(70,50,30,.18)'; line(38 * q.z, 'rgba(70,50,30,.18)'); c.restore();
    /* 依地基 y 排序的物件 */
    const L = [], PL = [], bAt = cg.bAt(x), H = new Set(cg.houses(id)), ht = (x.hm || 1) >= 4 ? 3 : (x.hm || 1) >= 2 ? 2 : 1, lakeL = cg.terrain(id).lakeL;
    for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) { const d = cg.d(i, j); if (d <= 1) continue; const k = cg.key(i, j), [mx, my] = cg.pos(i, j), t = cg.terAt(id, i, j);
      if (t) { const big = t === 'lake' && lakeL.includes(k); L.push({ y: my - (t === 'lake' ? 200 : 0), f: () => terrain(q, id, t, i, j, mx, my, big) }); if (t !== 'hill') continue; }
      if (d > R) continue; const bi = bAt[k];
      if (bi !== undefined) { const b = bi === -2 ? { k: x.q.b, lv: 1, nw: 1 } : x.b[bi], ing = bi === -2 || (x.q && x.q.k === 'b' && x.q.i === bi);
        L.push({ y: my, f: () => { const r = sprite(q, bld(bImg(b.k, st, b.lv)), 128, 196, 1.0, mx, my + 18, b.nw ? 0.45 : undefined, hits, k);
          if (ing) { const im = obj('obj_rb_scaffold'); if (im) sprite(q, im, im.naturalWidth / 2, im.naturalHeight * 0.95, 70 / im.naturalWidth, mx + 34, my + 18); }
          if (q.z >= 0.42 || p.sel === k) PL.push(() => plaque(q, mx, my + 26, D().N.bld[b.k].n, b.nw ? 0 : b.lv, ing ? 'work' : null)); } }); continue; }
      if (cg.isRoad(x, i, j) || cg.isRd(x, i, j)) continue;
      if (H.has(k)) L.push({ y: my, f: () => sprite(q, bld('bld_village_' + st + '_' + ht), 128, 196, 0.95, mx, my + 16, undefined, hits, k) });
      else L.push({ y: my, f: () => { const im = obj('obj_survey_stake'); if (!im) return; [[-0.32, 0], [0.32, 0], [0, -0.32], [0, 0.32]].forEach(([a, b]) => { const [px, py] = cg.pos(i + a, j + b); sprite(q, im, im.naturalWidth / 2, im.naturalHeight * 0.95, 9 / im.naturalWidth * 1.6, px, py); }); } }); }
    /* 本丸（3×3） */
    const hm = x.hm || 1; L.push({ y: 864 + 60, f: () => { const r = sprite(q, bld('bld_castle_' + st + '_' + (hm >= 4 ? 3 : hm >= 2 ? 2 : 1)), 128, 196, 2.6, 1440, 864 + 100, undefined, hits, '6,6');
      if (x.q && x.q.k === 'hm') { const im = obj('obj_rb_scaffold'); if (im) sprite(q, im, im.naturalWidth / 2, im.naturalHeight * 0.95, 150 / im.naturalWidth, 1440 + 150, 864 + 90); }
      if (q.z >= 0.3 || p.sel === '6,6') PL.push(() => plaque(q, 1440, 864 + 112, '本丸', hm, x.q && x.q.k === 'hm' ? 'work' : null)); p._keepTop = r ? r[1] : sy(q, 600); } });
    /* 城牆：每道沿格子邊；排序鍵＝邊的中點 y */
    const W = cg.walls(id);
    for (const w of W) { const m = WMAT[w.tier - 1], t = st + '_' + w.tier + '_' + m;
      for (const e of cg.wallEdges(id, w.r)) { const my = cg.pos((e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2)[1], front = e.side === 'sw' || e.side === 'se';
        L.push({ y: my + (front ? 30 : -30), f: () => { const n = e.gate ? 'gate_' + t + (w.br ? '_breach' : '_intact') : 'wall_' + t + (w.br && (e.a[0] + e.a[1]) % 3 === 0 ? '_breach' : '_intact');
          wallPiece(q, wl(n), e.gate ? WA.gate : WA.wall, e.a, e.b); } }); } }
    L.sort((a, b) => a.y - b.y).forEach(o => o.f());
    PL.forEach(f => f());   /* 名牌最後畫，不被城牆、建築蓋住 */
    /* 選取、小路模式提示 */
    if (p.mode === 'road') for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) { if (cg.isRd(x, i, j)) tileGlow(q, i, j, 'rgba(255,214,120,.9)', 'rgba(255,214,120,.18)'); else if (cg.can(id, i, j) === true) tileGlow(q, i, j, 'rgba(150,220,130,.7)', 'rgba(150,220,130,.12)'); }
    if (p.sel && p.sel !== '6,6') { const [i, j] = cg.unkey(p.sel); tileGlow(q, i, j, '#f0d896', 'rgba(240,216,150,.16)'); }
    if (p.sel === '6,6') { c.save(); c.beginPath(); diamond(c, q, 1); c.strokeStyle = '#f0d896'; c.lineWidth = 2; c.shadowColor = '#f0d896'; c.shadowBlur = 8; c.stroke(); c.restore(); }
    overlays(q, p); banner(q, p); return q; }
  /* 影響範圍、加成來源、建造預覽、移建目標（第 2 期） */
  function partners(id, k, tile, lv, skip) { const x = S().X[id], cg = CG(), [ti, tj] = cg.unkey(tile), out = [];
    (x.b || []).forEach((b, n) => { if (!b || !b.t || n === skip || b.t === tile) return; const [i, j] = cg.unkey(b.t); if (!cg.inRange(ti, tj, lv, i, j)) return; const v = cg.ADJ.filter(a => a[0] === k && a[1] === b.k).reduce((s2, a) => s2 + a[2], 0); if (v) out.push([i, j, v]); });
    for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) { const t = cg.terAt(id, i, j); if (((k === 'kaji' && t === 'mine') || (k === 'ishi' && t === 'quarry')) && cg.inRange(ti, tj, lv, i, j)) out.push([i, j, 0.3]); }
    return out; }
  function rangeGlow(q, id, k, tile, lv, skip) { const cg = CG(), [ti, tj] = cg.unkey(tile), r = cg.rng(lv);
    for (let i = ti - r; i <= ti + r; i++) for (let j = tj - r; j <= tj + r; j++) if (i >= 0 && j >= 0 && i < 13 && j < 13 && !(i === ti && j === tj)) tileGlow(q, i, j, 'rgba(240,210,120,.35)', 'rgba(240,210,120,.10)');
    for (const [i, j, v] of partners(id, k, tile, lv, skip)) tileGlow(q, i, j, v > 0 ? 'rgba(140,230,110,.95)' : 'rgba(240,110,90,.95)', v > 0 ? 'rgba(140,230,110,.22)' : 'rgba(240,110,90,.22)'); }
  function overlays(q, p) { const id = p.id, x = S().X[id], cg = CG(), st = sty(id);
    if (p.mode === 'build' && p.bt) { if (p.pick) { const [i, j] = cg.unkey(p.bt), [mx, my] = cg.pos(i, j); rangeGlow(q, id, p.pick, p.bt, 1); sprite(q, bld(bImg(p.pick, st, 1)), 128, 196, 1.0, mx, my + 18, 0.6); }
      const [i, j] = cg.unkey(p.bt); tileGlow(q, i, j, '#f0d896', 'rgba(240,216,150,.2)'); return; }
    if (p.mode === 'move' && p.mi !== undefined && x.b[p.mi]) { for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) { const r = cg.moveOk(id, p.mi, cg.key(i, j)); if (r === true) tileGlow(q, i, j, 'rgba(150,220,130,.75)', 'rgba(150,220,130,.14)'); else if (r === 'swap') tileGlow(q, i, j, 'rgba(240,210,120,.8)', 'rgba(240,210,120,.14)'); }
      const b = x.b[p.mi], [bi, bj] = cg.unkey(b.t); tileGlow(q, bi, bj, '#ffffff', null);
      if (p.mt) { rangeGlow(q, id, b.k, p.mt, b.lv, p.mi); const [i, j] = cg.unkey(p.mt), [mx, my] = cg.pos(i, j); sprite(q, bld(bImg(b.k, st, b.lv)), 128, 196, 1.0, mx, my + 18, 0.6); tileGlow(q, i, j, '#f0d896', null); } return; }
    if (p.sel && p.sel !== '6,6') { const bi = cg.bAt(x)[p.sel]; if (bi !== undefined && bi >= 0) rangeGlow(q, id, x.b[bi].k, p.sel, x.b[bi].lv, bi); } }
  /* 城名直條：本丸上方 */
  function banner(q, p) { const nm = [...M().siteName(p.id)], n = nm.length, w = 30, k = w / 40, top = 30 * k, bot = 16 * k, step = 17, h = Math.round(top + n * step + bot + 4), c = ctx();
    const f = S().X[p.id].o, col = (M().fcol ? M().fcol(f) : (D().FB[f] || {}).col) || '#c9a45c', x0 = sx(q, 1440) - w / 2, y0 = Math.max(G.SAFE.t + 42, (p._keepTop || sy(q, 640)) - h - 30);   /* 原圖 40×240：上蓋 30、下蓋 16、左側色帶寬 6 */
    if (K.v3('ui_banner_v', x0, y0, w, h)) { c.fillStyle = col; c.fillRect(x0 + 4 * k, y0 + top - 4, 6 * k, h - top - bot + 6); } else { X.box(x0, y0, w, h, 'rgba(26,15,12,.86)', '#c9a45c', 3); c.fillStyle = col; c.fillRect(x0, y0, 4, h); }
    nm.forEach((ch, i) => G.txt(ch, x0 + w * 0.6, y0 + top + step / 2 + i * step, 14, '#f6ecd6', 'center', G.FONT_S, 900));
    M().crest(x0 + w / 2, y0 + h + 13, 13, col, M().crestOf ? M().crestOf(f) : null); }
  /* ---------- 頂列、左下、左側圓鈕 ---------- */
  const cities = () => TK.sitesOf(pf()).filter(i => S().X[i].city).sort((a, b) => (S().X[b].cap - S().X[a].cap) || (a < b ? -1 : 1));
  function topBar(p, live) { const id = p.id, x = S().X[id], fs = S().F[pf()], inc = TK.siteIncome(id), c = ctx(), h = 34, y = G.SAFE.t;
    if (!K.h3('ui_topbar', 0, y, G.LW, h)) { c.fillStyle = 'rgba(26,15,12,.88)'; c.fillRect(0, y, G.LW, h); }
    let tx = 10 + G.SAFE.l; const L = cities(), ix = L.indexOf(id), go = d => { if (L.length < 2) return; p.id = L[(ix + d + L.length) % L.length]; p.cam = null; p.sel = null; p.mode = null; };
    const arrow = d => { const c2 = ctx(), cx = tx + 11, cy = y + h / 2, on = L.length > 1; c2.fillStyle = on ? '#c9a45c' : 'rgba(201,164,92,.3)'; c2.beginPath(); c2.moveTo(cx - 5 * d, cy - 7); c2.lineTo(cx + 6 * d, cy); c2.lineTo(cx - 5 * d, cy + 7); c2.closePath(); c2.fill();
      if (live && on) X.push({ x: tx, y, w: 22, h, t: d < 0 ? 'prevCity' : 'nextCity', f: () => go(d) }); tx += 24; };
    arrow(-1); const nm = M().siteName(id); G.txt(nm, tx, y + h / 2, 15, '#f0d896', 'left', G.FONT_S, 900); c.font = `900 ${15 * G.FS()}px ${G.FONT_S}`; tx += c.measureText(nm).width + 6;
    X.box(tx, y + 9, 38, 17, x.cap ? '#b8352a' : 'rgba(201,164,92,.25)', '#c9a45c', 8); G.txt(x.cap ? '主城' : '分城', tx + 19, y + h / 2 + 1, 10, '#efe6d2', 'center', G.FONT, 900); tx += 42; arrow(1); tx += 6;
    const right = G.LW - 130 - G.SAFE.r, cw = Math.min(104, (right - tx) / 5);
    TK.RES.forEach((r, i) => { const bx = tx + i * cw, v = fs.res[r] || 0, d = Math.round(inc[r] || 0); K.icon(RI[r], bx + 9, y + h / 2, 18);
      G.txt(num(v), bx + 20, y + h / 2 - 5, 12, '#efe6d2', 'left', G.FONT, 900); G.txt(d ? '+' + d : '—', bx + 20, y + h / 2 + 8, 9, d ? '#a8d888' : '#8a7f70', 'left', G.FONT, 900); });
    K.icon('icon_st_cmd', G.LW - 110 - G.SAFE.r, y + h / 2, 20); G.txt('命令 ' + fs.cmd, G.LW - 96 - G.SAFE.r, y + h / 2 + 1, 13, fs.cmd ? '#f0d896' : '#e8806c', 'left', G.FONT, 900);
    U.h.closeBtn(G.LW - 34 - G.SAFE.r, y + 4, 26); }
  function statusChips(p) { const x = S().X[p.id], y = G.LH - 30 - G.SAFE.b; let tx = 8 + G.SAFE.l; const c = ctx(), sec = (x.dev && x.dev.sec) || 0, W = CG().walls(p.id), nb = x.b.filter(Boolean).length;
    const chip = (t, col) => { c.font = `900 ${11 * G.FS()}px ${G.FONT}`; const w = c.measureText(t).width + 18; X.box(tx, y, w, 22, 'rgba(26,15,12,.78)', 'rgba(201,164,92,.55)', 11); G.txt(t, tx + w / 2, y + 12, 11, col || '#efe6d2', 'center', G.FONT, 900); tx += w + 6; };
    chip('人口 ' + num(x.pop) + '／' + num(TK.popCap(x))); chip('治安 ' + Math.round(sec), sec < 30 ? '#e8806c' : sec < 60 ? '#e8c070' : '#a8d888');
    chip('城牆 ' + W.length + ' 道' + (W.some(w => w.dmg) ? '　修復中' : ''), W.some(w => w.dmg) ? '#e8c070' : '#efe6d2'); chip('建築 ' + nb + '／' + TK.slots(x)); }
  function sideBtns(p) { const y0 = G.SAFE.t + 52, x0 = 10 + G.SAFE.l, c = ctx(), B = [['d', '開發', 'icon_cmd_naisei'], ['l', '城主', 'icon_st_lord'], ['road', '小路', 'icon_cmd_tansaku']];
    B.forEach(([k, t, ic], i) => { const cx = x0 + 24, cy = y0 + i * 62 + 22, on = k === 'road' ? p.mode === 'road' : p.tab === k;
      c.save(); c.beginPath(); c.arc(cx, cy, 22, 0, Math.PI * 2); c.fillStyle = on ? 'rgba(120,70,20,.92)' : 'rgba(26,15,12,.82)'; c.fill(); c.lineWidth = 2; c.strokeStyle = on ? '#f0d896' : '#c9a45c'; c.stroke(); c.restore();
      K.iconL(ic, cx, cy - 2, 26, on ? '#fff0c0' : '#e8d4a0'); X.box(cx - 20, cy + 18, 40, 15, 'rgba(26,15,12,.85)', 'rgba(201,164,92,.6)', 7); G.txt(t, cx, cy + 26, 10, '#efe6d2', 'center', G.FONT_S, 900);
      X.push({ x: cx - 24, y: cy - 24, w: 48, h: 60, t: 'side_' + k, f: () => { if (k === 'road') { p.mode = p.mode === 'road' ? null : 'road'; p.sel = null; p.tab = 'b'; } else { p.tab = p.tab === k ? 'b' : k; p.mode = null; } } }); }); }

  /* ---------- 右側面板 ---------- */
  const costRow = (x0, y, c) => { let tx = x0; TK.RES.forEach(r => { if (!c || !c[r]) return; const ok = (S().F[pf()].res[r] || 0) >= c[r]; K.icon(RI[r], tx + 9, y, 18); G.txt(String(c[r]), tx + 20, y + 1, 12, ok ? P.ink : P.ng, 'left', G.FONT, 900);
    const g = ctx(); g.font = `900 ${12 * G.FS()}px ${G.FONT}`; tx += 26 + g.measureText(String(c[r])).width + 6; }); };
  function traits(id, i, j, x0, y, w) { const tr = CG().trait(id, i, j), ks = Object.keys(tr).filter(k => TRN[k]); let tx = x0; const c = ctx();
    const linked = CG().linked(id, i, j); ks.concat(linked ? [] : ['_nl']).forEach(k => { const t = k === '_nl' ? '沒接上道路' : TRN[k]; c.font = `900 ${11 * G.FS()}px ${G.FONT_S}`; const tw = c.measureText(t).width + 14; if (tx + tw > x0 + w) return;
      X.box(tx, y, tw, 18, k === '_nl' ? 'rgba(184,53,42,.14)' : 'rgba(59,109,17,.12)', k === '_nl' ? '#b8352a' : '#3b6d11', 9); G.txt(t, tx + tw / 2, y + 10, 11, k === '_nl' ? '#9a2a20' : '#2f5a0e', 'center', G.FONT_S, 900); tx += tw + 5; });
    return ks.length || !linked ? 24 : 0; }
  function pnSel(p, x0, y, w, bot) { const id = p.id, x = S().X[id], N = D().N, fs = S().F[pf()], cg = CG(), [i, j] = cg.unkey(p.sel), d = cg.d(i, j), k = p.sel;
    const head = (t, r) => { G.txt(t, x0, y + 10, 17, P.ink, 'left', G.FONT_S, 900); if (r) G.txt(r, x0 + w, y + 10, 13, P.acc, 'right', G.FONT, 900); y += 26; };
    if (d <= 1) return pnBld(p, -1, x0, y, w, bot);
    const bi = cg.bAt(x)[k]; if (bi !== undefined && bi >= 0) return pnBld(p, bi, x0, y, w, bot, i, j);
    if (bi === -2) { head(N.bld[x.q.b].n, '建造中'); G.txt(EF[x.q.b] || '', x0, y + 6, 12, P.sub); y += 24; X.secHead(x0, y, w, '完工', '剩 ' + x.q.left + ' 回合'); y += 16; K.bar(x0, y, w, 10, 1 - x.q.left / Math.max(x.q.left, TK.timeOf(1, x))); return; }
    const t = cg.terAt(id, i, j);
    if (!cg.inR(x, i, j)) { head(t && t !== 'hill' ? cg.TN[t] : '城外'); G.txt('本丸 Lv' + Math.max(1, d - 1) + ' 時納入城內', x0, y + 6, 12, P.sub); return; }
    if (t && t !== 'hill') { head(cg.TN[t]); G.txt(TEF[t] || '', x0, y + 6, 12, P.sub);
      if (t === 'forest' || t === 'bamboo') { y += 26; G.txt('清掉樹林可得木材 ' + ((N.city && N.city.clearWood) || 300), x0, y + 6, 12, P.sub); X.btn(x0, bot - 40, w, 34, '清林　金' + ((N.city && N.city.clearGold) || 200), () => { if (X.res(cg.clear(pf(), id, i, j))) X.toast('木材 +' + ((N.city && N.city.clearWood) || 300)); }, { main: 1, fs: 13, off: !fs.cmd, why: '命令不足' }); } return; }
    if (cg.isRoad(x, i, j)) { head('大手道'); G.txt('兩側的市場、倉庫有主街加成', x0, y + 6, 12, P.sub); return; }
    if (cg.isRd(x, i, j)) { head('小路'); G.txt('讓旁邊的建築接上道路', x0, y + 6, 12, P.sub); X.btn(x0, bot - 40, w, 34, '拆掉小路', () => X.res(cg.road(pf(), id, i, j)), { fs: 14 }); return; }
    const house = cg.houses(id).includes(k); head(house ? '町屋' : t === 'hill' ? '小山' : '空地'); y += traits(id, i, j, x0, y, w);
    G.txt(house ? '蓋建築時町屋會遷走' : '可以蓋建築或鋪小路', x0, y + 6, 12, P.sub);
    const full = TK.freeSlot(x) < 0, bw = (w - 8) / 2;
    X.btn(x0, bot - 40, bw, 34, '建造', () => { p.mode = 'build'; p.bt = k; p.pick = null; }, { main: 1, fs: 14, off: !!x.q || full, why: full ? '建築已達上限' : '已有工程進行中' });
    X.btn(x0 + bw + 8, bot - 40, bw, 34, '鋪小路　金' + ((N.city && N.city.road) || 50), () => X.res(cg.road(pf(), id, i, j)), { fs: 12 }); }
  function pnBld(p, i, x0, y, w, bot, ti, tj) { const id = p.id, x = S().X[id], N = D().N, fs = S().F[pf()], isK = i === -1, b = isK ? { k: 'honmaru', lv: x.hm || 1 } : x.b[i];
    const ing = x.q && ((isK && x.q.k === 'hm') || (!isK && x.q.k === 'b' && x.q.i === i)), bd = N.bld[b.k], cap = isK ? bd.max : Math.min(bd.max, x.hm), max = b.lv >= cap, cost = max ? null : TK.bldCost(b.k, b.lv + 1, x);
    G.txt(bd.n, x0, y + 10, 17, P.ink, 'left', G.FONT_S, 900); G.txt('Lv ' + b.lv + '／' + bd.max, x0 + w, y + 10, 14, P.acc, 'right', G.FONT, 900); y += 22; K.bar(x0, y, w, 10, b.lv / bd.max); y += 18;
    if (!isK) y += traits(id, ti, tj, x0, y, w);
    const bn = isK ? null : CG().bonOf(x, i);
    const mul = isK ? 1 : CG().mul(x, i), base = bd.gold ? ['金收入', bd.gold * 100 * b.lv, '%'] : bd.food ? ['糧產量', bd.food * 100 * b.lv, '%'] : bd.wood ? ['木材', bd.wood * b.lv, '／回合'] : bd.stone ? ['石材', bd.stone * b.lv, '／回合'] : bd.iron ? ['鐵', bd.iron * b.lv, '／回合'] : null;
    const ef = isK ? '影響範圍 ' + (2 * CG().R(x) + 1) + '×' + (2 * CG().R(x) + 1) + '・建築上限 ' + TK.slots(x) + ' 棟' : base ? base[0] + ' +' + Math.round(base[1] * mul) + base[2] : EF[b.k] || '';
    G.txt(ef, x0, y + 6, 12, P.sub); if (!isK && Math.abs(mul - 1) > 0.005) G.txt('×' + mul.toFixed(2), x0 + w, y + 6, 12, mul < 1 ? P.ng : P.ok, 'right', G.FONT, 900); y += 20;
    if (bn && bn.src.length) { bn.src.slice(0, 4).forEach(([t, v]) => { G.txt(t, x0 + 8, y + 6, 11, P.sub); G.txt((v > 0 ? '+' : '') + Math.round(v * 100) + '%', x0 + w, y + 6, 11, v > 0 ? P.ok : P.ng, 'right', G.FONT, 900); y += 15; }); }
    y += 6;
    if (ing) { X.secHead(x0, y, w, '升到 Lv' + x.q.to + ' 工程中', '剩 ' + x.q.left + ' 回合'); y += 16; K.bar(x0, y, w, 10, 1 - x.q.left / Math.max(x.q.left, TK.timeOf(x.q.to, x))); y += 24; }
    X.secHead(x0, y, w, max ? '等級' : '升級到 Lv' + (b.lv + 1), max ? '' : '工期 ' + TK.timeOf(b.lv + 1, x) + ' 回合'); y += 20;
    if (max) G.txt(b.lv >= bd.max ? '已達最高等級' : '要先把本丸升到 Lv' + (b.lv + 1), x0, y + 4, 12, P.sub); else costRow(x0, y + 4, cost);
    if (isK && !max) { y += 26; G.txt('升級後：範圍擴到 ' + (2 * CG().R(x) + 3) + '×' + (2 * CG().R(x) + 3) + '・上限 ' + (((N.city && N.city.cap) || [])[b.lv + 1] || '') + ' 棟' + ([2, 4].includes(b.lv) ? '・多一道城牆' : ''), x0, y + 4, 11, P.ok); }
    if (p.cf === 'demo' && !isK) { const back = CG().demoRefund(x, b); X.box(x0 - 4, bot - 120, w + 8, 74, 'rgba(184,53,42,.08)', '#b8352a', 6); G.txt('拆除後退回', x0 + 4, bot - 106, 12, P.ink, 'left', G.FONT_S, 900); costRow(x0 + 4, bot - 84, back);
      const bw = (w - 8) / 2; X.btn(x0, bot - 40, bw, 34, '取消', () => { p.cf = null; }, { fs: 13 }); X.btn(x0 + bw + 8, bot - 40, bw, 34, '拆除', () => { if (X.res(CG().demolish(pf(), id, i))) { p.cf = null; p.sel = null; } }, { main: 1, fs: 13, off: !!x.q || !fs.cmd, why: x.q ? '已有工程進行中' : '命令不足' }); return; }
    const by = isK ? bot - 40 : bot - 78; X.btn(x0, by, w, 34, '升級', () => X.res(TK.upBld(pf(), id, i)), { main: 1, fs: 14, off: max || !!x.q || !fs.cmd, why: max ? (b.lv >= bd.max ? '已達最高等級' : '建築等級不能超過本丸') : x.q ? '已有工程進行中' : '命令不足' });
    if (!isK) { const bw = (w - 8) / 2; X.btn(x0, bot - 38, bw, 32, '移建', () => { p.mode = 'move'; p.mi = i; p.mt = null; }, { fs: 13, off: !!x.q || !fs.cmd, why: x.q ? '已有工程進行中' : '命令不足' }); X.btn(x0 + bw + 8, bot - 38, bw, 32, '拆除', () => { p.cf = 'demo'; }, { fs: 13 }); } }
  /* 建築圖紙（建造）：4 欄卡片＋下方說明與這一格的加成預覽 */
  function pnBlue(p, x0, y, w, bot) { const id = p.id, x = S().X[id], N = D().N, fs = S().F[pf()], cg = CG(), [ti, tj] = cg.unkey(p.bt), st = sty(id), c = ctx();
    G.txt('建築圖紙', x0, y + 10, 17, P.ink, 'left', G.FONT_S, 900); X.btn(x0 + w - 56, y, 56, 22, '返回', () => { p.mode = null; p.pick = null; }, { fs: 11 }); y += 28;
    const ks = Object.keys(N.bld).filter(k => k !== 'honmaru').map(k => [k, cg.can(id, ti, tj, k), cg.bon(id, k, p.bt, 1).tot]).sort((a, b) => ((b[1] === true) - (a[1] === true)) || b[2] - a[2]);
    const cols = 4, gap = 4, cw = (w - gap * (cols - 1)) / cols, ch = 54;
    ks.forEach(([k, ok, bv], n) => { const cx = x0 + (n % cols) * (cw + gap), cy = y + Math.floor(n / cols) * (ch + gap), on = p.pick === k, im = bld(bImg(k, st, 1));
      c.fillStyle = ok === true ? 'rgba(255,250,236,.75)' : 'rgba(60,44,30,.18)'; G.rr(cx, cy, cw, ch, 4); c.fill(); c.lineWidth = on ? 2 : 1; c.strokeStyle = on ? '#b8352a' : bv > 0 && ok === true ? '#c9a45c' : 'rgba(133,79,11,.3)'; G.rr(cx + .5, cy + .5, cw - 1, ch - 1, 4); c.stroke();
      if (im) { c.globalAlpha = ok === true ? 1 : 0.4; c.drawImage(im, 48, 70, 160, 140, cx + 4, cy + 2, cw - 8, (cw - 8) * 0.875 * 0.8); c.globalAlpha = 1; }
      G.txt(N.bld[k].n, cx + cw / 2, cy + ch - 9, 10, ok === true ? P.ink : P.dim, 'center', G.FONT_S, 900); if (bv > 0 && ok === true) G.txt('+' + Math.round(bv * 100) + '%', cx + cw - 3, cy + 8, 9, P.ok, 'right', G.FONT, 900);
      X.push({ x: cx, y: cy, w: cw, h: ch, t: 'bp_' + k, f: () => { p.pick = k; } }); });
    y += Math.ceil(ks.length / cols) * (ch + gap) + 4; if (!p.pick) return;
    const k = p.pick, bd = N.bld[k], ok = cg.can(id, ti, tj, k), bn = cg.bon(id, k, p.bt, 1), cost = TK.bldCost(k, 1, x);
    G.txt(bd.n, x0, y + 8, 14, P.ink, 'left', G.FONT_S, 900); G.txt(EF[k] || '', x0 + w, y + 8, 11, P.sub, 'right'); y += 18;
    if (bn.src.length) bn.src.slice(0, 3).forEach(([t, v]) => { G.txt(t, x0 + 8, y + 6, 11, P.sub); G.txt((v > 0 ? '+' : '') + Math.round(v * 100) + '%', x0 + w, y + 6, 11, v > 0 ? P.ok : P.ng, 'right', G.FONT, 900); y += 14; });
    costRow(x0, bot - 54, cost); G.txt(TK.timeOf(1, x) + ' 回合', x0 + w, bot - 54, 11, P.sub, 'right');
    X.btn(x0, bot - 38, w, 34, ok === true ? '建造' : ok, () => { if (X.res(TK.build(pf(), id, 0, k, 0, p.bt))) { p.mode = null; p.pick = null; p.sel = p.bt; X.toast(bd.n + ' 開工'); } }, { main: 1, fs: 14, off: ok !== true || !!x.q || !fs.cmd || !TK.afford(pf(), cost), why: ok !== true ? ok : x.q ? '已有工程進行中' : !fs.cmd ? '命令不足' : '資源不足' }); }
  /* 移建：點目標格 → 預覽加成變化 → 確定 */
  function pnMove(p, x0, y, w, bot) { const id = p.id, x = S().X[id], N = D().N, fs = S().F[pf()], cg = CG(), b = x.b[p.mi]; if (!b) { p.mode = null; return; }
    G.txt('移建：' + N.bld[b.k].n, x0, y + 10, 17, P.ink, 'left', G.FONT_S, 900); y += 30;
    const now = cg.bon(id, b.k, b.t, b.lv, p.mi).tot; G.txt('目前加成', x0, y + 6, 12, P.sub); G.txt((now >= 0 ? '+' : '') + Math.round(now * 100) + '%', x0 + w, y + 6, 12, P.ink, 'right', G.FONT, 900); y += 20;
    if (!p.mt) { X.btn(x0, bot - 38, w, 34, '取消', () => { p.mode = null; }, { fs: 13 }); return; }
    const r = cg.moveOk(id, p.mi, p.mt), nv = cg.bon(id, b.k, p.mt, b.lv, p.mi).tot, cost = cg.moveCost(x, b);
    if (r === 'swap') { const o = x.b[cg.bAt(x)[p.mt]], c2 = cg.moveCost(x, o); cost.gold += c2.gold; cost.wood += c2.wood; G.txt('和' + N.bld[o.k].n + '互換', x0, y + 6, 12, P.acc, 'left', G.FONT_S, 900); y += 18; }
    G.txt('新位置加成', x0, y + 6, 12, P.sub); G.txt((nv >= 0 ? '+' : '') + Math.round(nv * 100) + '%', x0 + w, y + 6, 13, nv > now ? P.ok : nv < now ? P.ng : P.ink, 'right', G.FONT, 900); y += 20;
    G.txt('移建當回合不產出', x0, y + 6, 11, P.dim); costRow(x0, bot - 54, cost);
    const bw = (w - 8) / 2; X.btn(x0, bot - 38, bw, 34, '取消', () => { p.mode = null; p.mt = null; }, { fs: 13 });
    X.btn(x0 + bw + 8, bot - 38, bw, 34, '確定', () => { if (X.res(cg.move(pf(), id, p.mi, p.mt))) { p.sel = p.mt; p.mode = null; p.mt = null; } }, { main: 1, fs: 13, off: (r !== true && r !== 'swap') || !fs.cmd || !TK.afford(pf(), cost), why: r !== true && r !== 'swap' ? r : !fs.cmd ? '命令不足' : '資源不足' }); }
  function pnDev(p, x0, y, w) { const id = p.id, x = S().X[id], N = D().N, fs = S().F[pf()]; G.txt('開發', x0, y + 10, 17, P.ink, 'left', G.FONT_S, 900); y += 32;
    Object.keys(TK.DEV).forEach(k => { const v = x.dev[k];
      G.txt(TK.DEV[k][0], x0, y + 9, 13, P.ink, 'left', G.FONT_S, 900); G.txt(String(Math.round(v)), x0 + 96, y + 9, 13, P.acc, 'right', G.FONT, 900);
      K.bar(x0 + 104, y + 3, w - 104 - 62, 12, v / 1000, k === 'sec' && v < 60 ? '#b8352a' : null);
      X.btn(x0 + w - 56, y - 2, 56, 24, '開發', () => X.panel({ k: 'pickH', id, item: k, back: p }), { fs: 12, off: v >= 1000 || !fs.cmd, why: v >= 1000 ? '已達上限' : '命令不足' }); y += 36; });
    y += 4; K.icon('icon_gold', x0 + 9, y + 6, 18); G.txt('每次 ' + N.dev.cost, x0 + 22, y + 7, 12, P.sub); }
  function pnLord(p, x0, y, w) { const id = p.id, x = S().X[id], c = ctx(); G.txt('城主', x0, y + 10, 17, P.ink, 'left', G.FONT_S, 900); y += 32;
    const ps = 72; c.fillStyle = 'rgba(60,44,30,.12)'; G.rr(x0, y, ps, ps, 6); c.fill();
    if (x.lord) TK.PORT.draw(x.lord, x0, y, ps, ps, 1); else G.txt('—', x0 + ps / 2, y + ps / 2, 22, P.dim, 'center');
    if (!K.fix('ui_portrait_frame', x0 - 4, y - 4, ps + 8, ps + 8)) { c.strokeStyle = '#854f0b'; c.lineWidth = 1.5; G.rr(x0, y, ps, ps, 6); c.stroke(); }
    G.txt(x.lord || '未任命', x0 + ps + 12, y + 20, 16, P.ink, 'left', G.FONT_S, 900);
    if (x.lord) { const hs = TK.hs(x.lord); G.txt('統 ' + hs[0] + '　政 ' + hs[3], x0 + ps + 12, y + 44, 11, P.sub); }
    X.btn(x0 + w - 70, y + 20, 70, 28, '任命', () => X.panel({ k: 'lord', id, back: p }), { fs: 12 }); y += ps + 20;
    if (x.cap) return; X.secHead(x0, y, w, '委任'); y += 16; const L = TK.DL, bw = (w - 3 * 6) / 4;
    L.forEach((d, i) => X.btn(x0 + i * (bw + 6), y, bw, 28, d || '不委任', () => X.res(TK.setDeleg(pf(), id, d)), { fs: 12, on: (x.dl || '') === d })); }

  /* ---------- 進入點 ---------- */
  function draw(p) { if (!S().X[p.id]) { X.back(); return; } p.tab = p.tab || 'b'; CG().fix(p.id);
    const q = scene(p, true);
    X.push({ x: 0, y: G.SAFE.t + 34, w: G.LW, h: G.LH, t: 'cityMap', f: pt => tapMap(p, q, pt) });
    statusChips(p); sideBtns(p); topBar(p, true);
    if (p.sel || p.tab !== 'b' || p.mode === 'build' || p.mode === 'move') { const x0 = G.LW - PW - 6 - G.SAFE.r, y0 = G.SAFE.t + 40, h = G.LH - y0 - 6 - G.SAFE.b; K.washi(x0, y0, PW, h); X.push({ x: x0, y: y0, w: PW, h, t: 'pane', f: () => {} });
      const ix = x0 + 18, iw = PW - 36, iy = y0 + 14, bot = y0 + h - 12;
      if (p.mode === 'build') pnBlue(p, ix, iy, iw, bot); else if (p.mode === 'move') pnMove(p, ix, iy, iw, bot); else if (p.tab === 'd') pnDev(p, ix, iy, iw); else if (p.tab === 'l') pnLord(p, ix, iy, iw); else pnSel(p, ix, iy, iw, bot); } }
  function tapMap(p, q, pt) { if (!pt) return; const cg = CG(), x = S().X[p.id];
    let hit = null; for (let n = p._hits.length - 1; n >= 0; n--) { const [r, k] = p._hits[n]; if (pt.x >= r[0] && pt.x <= r[0] + r[2] && pt.y >= r[1] && pt.y <= r[1] + r[3]) { hit = k; break; } }
    if (!hit) { const [u, v] = toUV(q, pt.x, pt.y), i = Math.round(u), j = Math.round(v); if (i < 0 || j < 0 || i > 12 || j > 12) { p.sel = null; return; } hit = cg.d(i, j) <= 1 ? '6,6' : cg.key(i, j); }
    if (p.mode === 'build') { const [i, j] = cg.unkey(hit); if (cg.d(i, j) > 1 && cg.can(p.id, i, j) === true) p.bt = hit; return; }
    if (p.mode === 'move') { const r = cg.moveOk(p.id, p.mi, hit); if (r === true || r === 'swap') p.mt = hit; return; }
    if (p.mode === 'road') { const [i, j] = cg.unkey(hit); if (cg.d(i, j) > 1) { const r = cg.road(pf(), p.id, i, j); if (r !== true) X.toast(r); } return; }
    p.tab = 'b'; p.cf = null; p.sel = p.sel === hit ? null : hit; }
  draw.bg = p => { if (S().X[p.id]) { scene(p, false); topBar(p, false); } };
  draw.pan = function (dx, dy) { const p = U.V && U.V.pnl; if (!p || p.k !== 'city' || !p.cam) return; p.cam.x -= dx / p.cam.z; p.cam.y -= dy / p.cam.z; p._v = [dx, dy]; };
  draw.rel = function () { const p = U.V && U.V.pnl; if (!p || p.k !== 'city' || !p._v) return; [p.vx, p.vy] = p._v.map(v => Math.max(-30, Math.min(30, v))); p._v = null; };
  draw.zoom = function (f, pt) { const p = U.V && U.V.pnl; if (!p || p.k !== 'city' || !p.cam) return; const q = cam(p), mx = (pt.x - q.ox) / q.z, my = (pt.y - q.oy) / q.z, z0 = p.cam.z;
    p.cam.z = Math.max(0.22, Math.min(1.6, z0 * f)); p.cam.x = mx - (mx - p.cam.x) * z0 / p.cam.z; p.cam.y = my - (my - p.cam.y) * z0 / p.cam.z; };
  U.ext.city = draw;
})();
