/* ==========================================================================
 * 檔案    : js/344_dragon_story.js
 * 版本    : r3.866.0  (2026-12-29)　五段一直跑的地圖（第7章追長壁姬、第10章逃往神社、外傳黑松林、終章地宮崩塌、龍的體內）、14張分層地圖縮圖修正
 * 舊版    : r3.861.0  (2026-12-29)　新鏡頭用到全部地圖（第 2～12 章、探索、任務、副本、外傳、守護之龍、終章；城鎮用等比例縮小）；橋的前排欄杆會遮住人、不能站在欄杆上；地面斜線不再有鋸齒、地圖兩端不再有對稱花紋；59 張地圖改名
 * 舊版    : r3.851.0  (2026-12-26)　第七批任務 45 件、獵魔人亞瑟與塞拉（主線、支線、同行）、道場每件一條規則、終章夜晚、擊退任務補怪
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.814.0  (2026-12-20)　天下爭霸 F 期（情報、結局、經濟平衡、援兵、交涉、對話場景、城內生活）；UI 檢查工具與按鈕固定寬；終章頭目戰對話不再重播；守護之龍進圖位置；盟友移速／出手頻率、頭目精英擊退震飛夥伴盟友；本體對話選項固定寬、掉落名牌不重疊；常駐人物對話範圍
 * 舊版    : r3.793.0  (2026-12-17)　台詞審視：改得更白話（夥伴心事、龍篇用字）；龍尾～龍頭進圖位置改到可走區中間（行旅直達 x300、相鄰圖進出 x150／1520，y 取走道中線）
 * 說明    : 一、地圖（交接 H02～H05，1672×941，可走範圍照交接 walkable_outline_px）
 *               HK_H02 龍尾 ↔ HK_H03 龍身・前段 ↔ HK_H04 龍身・後段 ↔ HK_H05 龍頭；海邊平原東邊沙灘（劇情二之後開）→ 龍尾。龍頭中央裂縫（往龍內部）第三批開。
 *               野外地圖：腐化人形＋龍篇妖怪；等級 100 起（主角更高就跟主角）。
 *           二、機關
 *               ・呼吸：龍尾～龍頭每 12 秒（龍身・後段 8 秒）整片地面起伏一次（鏡頭輕晃）。
 *               ・腐化脈絡（龍身・後段，交接 L3 六條）：呼吸時亮起 2.5 秒，踩在上面會受傷；白霙同行時每 15 秒凍住脈絡 6 秒（變冰色、不傷人）。
 *               ・腐化結晶（龍身・前段，交接 4 顆）：是打得壞的物件（完整 → 裂開 → 碎掉）；還沒碎完之前，這張圖的腐化人形受傷 −50%。
 *               ・巨眼（龍頭，交接 L1）：瞳孔跟著主角左右轉；腐化巨龍要咆哮前眼睛發紫光；打贏之後轉成金色；偶爾眨眼。
 *           三、劇情（小雪在不在照 343 同一套；白霙、滑瓢協戰＝345 DRB.ally）
 *               劇情三 龍尾：呼吸 → 腐化人形兩波 → 八岐分身試探（打到兩人其中一人剩 30% 撤退）。
 *               劇情四 龍身・前段：白霙會合 → 打碎四顆結晶＋兩波（白霙協戰）→ 滑瓢先走。
 *               劇情五 龍身・後段：白霙凍脈絡 → 兩波＋精英（妖虎）→ 白霙留守退路（之後常駐這張圖）。
 *               劇情六 龍頭：滑瓢與巨眼 → 八岐分身前哨（打到 50% 沉進岩縫）→ 腐化巨龍人形（滑瓢協戰）→ 跪倒散開、中央裂縫透光。之後滑瓢在裂縫旁等（第三批接龍內部）。
 * 存檔    : flags.dr_m1（龍尾）、dr_m2（龍身・前段）、dr_m3（龍身・後段）、dr_m4（龍頭）
 * 依賴    : 343_hyakki（G.HYAKKI、海邊平原）、345_dragon_boss（G.DRB）、157_hubwar（HW.run／startFight2／add）、20_npc（AMB）、25_walk、18_world
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC, H = G.H, A = G.ANIM, TK = 1000 / 60, HH = () => G.HERO_H, S = y => SC.depth(y), K = y => HH() * S(y);
  const F = () => G.SAVE.data.flags, rnd = (a, b) => a + Math.random() * (b - a), pick = L => L[(Math.random() * L.length) | 0];
  const say = (who, text) => ({ who, text }), nar = t => say('', t), act = fn => ({ do: fn }), clean = L => L.filter(Boolean);
  const xueHere = () => !(F().ending === 'storm' && !F().endBreak), 雪 = (t, alt) => xueHere() ? say('xue', t) : (alt ? say('shiro', alt) : null);
  const HW = () => G.HW, DRB = () => G.DRB;
  const CO = 'T_hk_coast', M2 = 'HK_H02', M3 = 'HK_H03', M4 = 'HK_H04', M5 = 'HK_H05', M6 = 'HK_H06', M7 = 'HK_H07';
  const DS = G.DRAGON = {};

  /* ======================= 一、地圖 ======================= */
  const R = (x, y, w, h) => [x, y, x + w, y + h];
  const FO = { [M2]: ['fuka_ryoshi', 'fuka_ashigaru', 'kyokotsu', 'maikubi', 'kyocho'], [M3]: ['fuka_sohei', 'fuka_kikori', 'fuka_kaji', 'setotaisho', 'kyocho'],
    [M4]: ['fuka_sohei', 'fuka_ashigaru', 'fuka_kaji', 'ippon_datara', 'biwa_bokuboku', 'yoko_tora'], [M5]: ['fuka_sohei', 'fuka_kikori', 'yoko_tora'] };
  const MAPS = {
    [M2]: { at: [300, 606], name: '龍尾', lv: 100, outer: [[0, 450], [148, 425], [318, 407], [512, 391], [753, 388], [963, 384], [1200, 399], [1390, 410], [1584, 442], [1671, 456], [1671, 774], [1476, 792], [1298, 803], [1158, 821], [986, 814], [762, 816], [531, 794], [370, 806], [192, 799], [0, 776]],
      portals: [{ id: 'west', to: CO, rect: R(0, 560, 60, 80), arrival: [1422, 552] }, { id: 'east', to: M3, rect: R(1612, 564, 60, 72), arrival: [150, 599] }] },
    [M3]: { at: [300, 618], name: '龍身・前段', lv: 101, outer: [[0, 463], [93, 452], [158, 475], [240, 480], [306, 417], [404, 391], [571, 412], [770, 399], [960, 382], [1129, 397], [1338, 394], [1420, 480], [1520, 487], [1581, 444], [1671, 462], [1671, 788], [1610, 754], [1560, 719], [1436, 709], [1333, 825], [1134, 839], [920, 830], [742, 846], [555, 831], [304, 818], [218, 720], [96, 729], [0, 768]],
      portals: [{ id: 'west', to: M2, rect: R(0, 560, 60, 80), arrival: [1520, 609] }, { id: 'east', to: M4, rect: R(1612, 564, 60, 72), arrival: [150, 661] }] },
    [M4]: { at: [300, 653], name: '龍身・後段', lv: 102, outer: [[0, 544], [172, 514], [258, 486], [446, 472], [546, 450], [777, 430], [872, 416], [1042, 420], [1192, 399], [1422, 380], [1540, 383], [1671, 369], [1671, 640], [1510, 662], [1435, 690], [1292, 705], [1198, 759], [1062, 769], [921, 789], [785, 812], [574, 817], [417, 828], [265, 821], [0, 785]],
      portals: [{ id: 'west', to: M3, rect: R(0, 560, 60, 80), arrival: [1520, 601] }, { id: 'east', to: M5, rect: R(1612, 564, 60, 72), arrival: [150, 642] }] },
    [M5]: { at: [300, 643], name: '龍頭', lv: 103, outer: [[0, 477], [207, 453], [341, 452], [463, 456], [658, 440], [874, 438], [1031, 446], [1210, 458], [1303, 444], [1494, 454], [1618, 471], [1644, 538], [1649, 680], [1621, 782], [1508, 816], [1293, 805], [1114, 836], [957, 831], [843, 854], [716, 835], [526, 833], [406, 820], [265, 837], [124, 823], [0, 810]],
      portals: [{ id: 'west', to: M4, rect: R(0, 560, 60, 80), arrival: [1520, 522] }, { id: 'crack', to: M6, rect: R(762, 618, 148, 54), arrival: [120, 660] }] },
    /* 第三批：龍內部通道（心跳越往內越快）、心室（晶體心臟） */
    [M6]: { name: '龍的體內・通道', lv: 104, at: [120, 660], outer: [[0, 449], [164, 433], [282, 410], [489, 425], [571, 411], [746, 397], [961, 423], [1082, 397], [1258, 388], [1386, 389], [1566, 351], [1671, 346], [1671, 778], [1500, 799], [1296, 815], [1044, 846], [809, 866], [583, 848], [406, 821], [277, 852], [133, 841], [0, 827]],
      portals: [{ id: 'west', to: M5, rect: R(0, 620, 60, 80), arrival: [640, 700] }, { id: 'east', to: M7, rect: R(1612, 620, 60, 80), arrival: [129, 660] }] },
    [M7]: { name: '心室', lv: 105, at: [129, 660], safe: 1, outer: [[0, 637], [67, 583], [162, 533], [285, 481], [492, 457], [665, 438], [895, 438], [1142, 452], [1320, 469], [1482, 501], [1593, 550], [1645, 609], [1641, 683], [1576, 755], [1430, 799], [1208, 845], [960, 879], [751, 884], [540, 861], [308, 826], [166, 794], [75, 748], [0, 716]],
      portals: [{ id: 'west', to: M6, rect: R(0, 646, 60, 56), arrival: [1550, 660] }] } };
  FO[M6] = ['fuka_sohei', 'fuka_ashigaru', 'fuka_kaji', 'kyokotsu']; FO[M7] = [];
  function inPoly(x, y, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
  function grid(id, d) { const W = G.WALK; if (!W || !W.M) return; const s = 4, w = Math.ceil(d.w / s), h = Math.ceil(d.h / s), m = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (inPoly(x * s + 2, y * s + 2, d.outer)) m[y * w + x] = 1;
    const k = { w, h, s, m, portals: {} }; k.d = W.dist(k.m, k.w, k.h); W.M[id] = k; try { W.apply(id); } catch (x) {} }
  (function reg() { const SS = G.D && G.D.scenes; if (!SS || !SS[CO] || !G.WALK || !G.WALK.M || !G.WORLD || !G.WORLD.ready || !G.WORLD.meta) return setTimeout(reg, 250);
    for (const id in MAPS) { if (SS[id]) continue; const m = MAPS[id], at = m.at || [116, 600], meta = { ch: 0, region: 'wind', town: false, lv: m.lv, spawn: m.safe ? [0, 0] : [4, 6], foes: FO[id] };
      if (m.safe) meta.safe = true;
      const d = { name: m.name, w: 1672, h: 941, outer: m.outer, obstacles: [], nodes: { spawn_west: at, spawn_east: [1556, at[1]], center: [836, 620] }, start: at, portals: m.portals };
      Object.assign(d, meta); SS[id] = d; G.WORLD.meta[id] = meta; grid(id, d); }
    const C = SS[CO]; if (C && !C.portals.find(p => p.id === 'east')) C.portals.push({ id: 'east', to: M2, rect: R(1480, 506, 90, 34), arrival: [150, 609] }); })();
  /* 交接座標的物件：結晶、脈絡、巨眼（ob_hkr 圖集） */
  let OB = null, OBI = null; const obLoad = () => OB ? Promise.resolve() : Promise.all([fetch('a/p/ob_hkr.json?v=' + G.VER).then(r => r.json()), G.ASSET.img('ob_hkr', 'a/p/ob_hkr.webp')]).then(([j, im]) => { OB = j; OBI = im; });
  const VEIN = [[0, 88, 548, -16], [1, 580, 407, 3], [3, 1091, 434, -9], [2, 71, 793, -11], [3, 574, 695, -11], [1, 1077, 597, -10]];   /* [圖, x, y, 順時針角度] */
  const VSEG = VEIN.map(([i, x, y, a]) => { const r = a * Math.PI / 180; return [x, y, x + Math.cos(r) * 512, y + Math.sin(r) * 512]; });
  const CRY = [[112, 285, 163, 0, [194, 434]], [1400, 315, 143, 1, [1472, 446]], [65, 620, 170, 1, [150, 776]], [1407, 594, 188, 0, [1501, 766]]];   /* [x, y, 邊長, 翻面, 根部] */

  /* ======================= 二、機關 ======================= */
  const BR = { t: 0, glow: 0, frz: 0, frzT: 0 };
  const period = () => SC.id === M4 ? 480 : 720;
  /* 心跳：通道越往東越快（70 → 42 格一下）；心室跟晶體心臟同一個節奏（960 毫秒） */
  const HB = { t: 0, n: 0, fl: 0 };
  function beat() { const id = SC.id; if (id !== M6 && id !== M7) return; const per = id === M7 ? 58 : Math.round(70 - 28 * Math.max(0, Math.min(1, H.x / SC.def.w)));
    if (++HB.t >= per) { HB.t = 0; HB.n++; HB.fl = 16; SC.shake = Math.max(SC.shake || 0, id === M7 ? 1.5 : (G.DRB && G.DRB.on ? 1.5 : 2.5)); } if (HB.fl > 0) HB.fl--; }
  function mechStep() { const id = SC.id; if (!MAPS[id] || G.mode !== 'play' || (G.DLG && G.DLG.active())) return; beat(); if (id === M6 || id === M7) return; BR.t++;
    if (BR.t % period() === 0) { SC.shake = Math.max(SC.shake || 0, 3); BR.glow = 150; }
    if (BR.glow > 0) BR.glow--;
    if (id === M4) { const sh = DS.ally && DS.ally.map === M4 && DS.ally.st !== 'dead'; if (sh && ++BR.frzT % 900 === 600) { BR.frz = 360; if (G.AMB && G.AMB.bubble && DS.allyN) G.AMB.bubble(DS.allyN, '凍住了。快走。', 90); try { G.YSK.ELFX.go(H, 'ice_spires', H.x, H.y, { g: 1 }, 50); } catch (x) {} } if (BR.frz > 0) BR.frz--;
      if (BR.glow > 0 && BR.frz <= 0 && BR.t % 30 === 0 && H.hp > 0 && !(H.inv > 0)) for (const s of VSEG) if (segD(H.x, H.y, s) < 16 * S(H.y)) { G.hurtHero(H.hpMax * 0.06, H.x); break; } }
    if (id === M3 && DS.cry) { const left = DS.cry.filter(e => e.st !== 'dead' && e.hp > 0).length; for (const e of G.E) if (/^fuka_/.test(e.type) && e.st !== 'dead') { e._dr = 0.5 * left / 4; e._drT = G.t + 3; }
      for (const e of DS.cry) { e.stun = 1e9; e.kb = 0; if (e.st !== 'dead' && e.hp < e.hpMax * 0.5 && (!e._an || e._an.n !== 'crack')) e._an = { n: 'crack', t0: G.t, u: G.t + 1e6 }; } } }
  function segD(px, py, s) { const [x0, y0, x1, y1] = s, dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy, t = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / L)); return Math.hypot(px - (x0 + dx * t), py - (y0 + dy * t)); }
  /* 地面層：脈絡、碎掉的結晶、巨眼 */
  let HC = null, HCI = null; const hcLoad = () => HC ? Promise.resolve() : Promise.all([fetch('a/p/ob_hkc.json?v=' + G.VER).then(r => r.json()), G.ASSET.img('ob_hkc', 'a/p/ob_hkc.webp')]).then(([j, im]) => { HC = j; HCI = im; });
  const HMS = [100, 66, 62, 75, 65, 70, 72, 65, 75, 85, 105, 120], HTOT = HMS.reduce((a, b) => a + b, 0);
  DS.drops = [];   /* 落在地上的鱗（劇情七） */
  function drawInner() { const id = SC.id, c = G.ctx; if ((id !== M6 && id !== M7) || !HC || !HCI) return;
    if (HB.fl > 0 && SC.img && !SC.img._hk) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.16 * HB.fl / 16; c.drawImage(SC.img, 0, 0, SC.def.w, SC.def.h); c.restore(); }   /* 牆面跟著心跳亮一下（同一張底圖疊亮） */
    if (id === M7) { const pure = !!F().dr_m6 || DS.pure; let r;
      if (pure) r = HC.purified; else { let ms = ((HB.n * 58 + HB.t) * TK) % HTOT, i = 0; while (ms >= HMS[i]) { ms -= HMS[i]; i++; } r = HC['heart' + i]; }
      const sc = pure ? 1 + 0.015 * Math.sin(G.t * 0.11) : 1, w = 310 * sc; c.drawImage(HCI, r[0], r[1], r[2], r[3], 836 - w / 2, 213 - w / 2, w, w);
      if (pure || HB.fl > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = pure ? 0.25 + 0.1 * Math.sin(G.t * 0.11) : 0.35 * HB.fl / 16; c.drawImage(HCI, r[0], r[1], r[2], r[3], 836 - w / 2, 213 - w / 2, w, w); c.restore(); } }
    for (const d of DS.drops) { const r = HC[d.n]; if (!r) continue; const t = Math.min(1, (G.t - d.t0) / 40), y = d.y - 90 * (1 - t) * (1 - t), s = 56 * S(d.y); c.save(); c.globalAlpha = Math.min(1, t * 2);
      c.drawImage(HCI, r[0], r[1], r[2], r[3], d.x - s / 2, y - s, s, s); if (t >= 1) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.3 + 0.2 * Math.sin(G.t * 0.2); c.drawImage(HCI, r[0], r[1], r[2], r[3], d.x - s / 2, y - s, s, s); } c.restore(); } }
  function drawGround() { const id = SC.id; drawInner(); if (!MAPS[id] || !OB || !OBI) return; const c = G.ctx;
    if (id === M4) { const g = BR.glow > 0 ? Math.min(1, BR.glow / 30, (150 - BR.glow + 10) / 20) : 0, ice = BR.frz > 0;
      VEIN.forEach(([i, x, y, a]) => { c.save(); c.translate(x, y); c.rotate(a * Math.PI / 180); const r0 = OB['vein' + i]; c.globalAlpha = 0.7; c.drawImage(OBI, r0[0], r0[1], r0[2], r0[3], 0, -64, 512, 128);
        const r1 = OB['vein' + i + (ice ? 'i' : 'g')]; if (ice || g > 0) { c.globalAlpha = ice ? 0.5 : 0.85 * g * (0.75 + 0.25 * Math.sin(G.t * 0.3)); c.drawImage(OBI, r1[0], r1[1], r1[2], r1[3], 0, -64, 512, 128); } c.restore(); }); }
    if (id === M3) { const st = DS.cry ? DS.cry : null; CRY.forEach(([x, y, sz, fl], i) => { const e = st && st[i], broken = (!st && F().dr_m2) || (e && (e.st === 'dead' || e.hp <= 0)); if (!broken) return; const r = OB.crystal2;
        c.save(); if (fl) { c.translate(x + sz, y); c.scale(-1, 1); c.drawImage(OBI, r[0], r[1], r[2], r[3], 0, 0, sz, sz); } else c.drawImage(OBI, r[0], r[1], r[2], r[3], x, y, sz, sz); c.restore(); }); }
    if (id === M5) { const gold = !!F().dr_m4, n = 13, off = Math.max(-1, Math.min(1, (H.x - 841) / 700)), i = Math.round((off + 1) / 2 * (n - 1)), blink = (G.t % 340) < 8;
      const r = OB[blink ? 'eyelid' : 'eye_' + (gold ? 'g' : 'p') + i]; if (r) { c.drawImage(OBI, r[0], r[1], r[2], r[3], 585, 65, 512, 384);
        if (!blink && G.DRB && G.DRB.eyeGlow > G.t) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.6 + 0.3 * Math.sin(G.t * 0.5); c.drawImage(OBI, r[0], r[1], r[2], r[3], 585, 65, 512, 384); c.restore(); } } } }
  /* 結晶＝打得壞的物件（敵人型別 hk_crystal：同一張圖集的三種狀態） */
  (function regC() { if (!G.ENEMY_IDX) return setTimeout(regC, 200); obLoad().then(() => { const f = n => { const r = OB[n]; return [r[0], r[1], r[2], r[3], 100, 183, 1000, 0]; };
      G.ENEMY_IDX.hk_crystal = { pages: ['ob_hkr.webp'], vm: 200, v2: 1, ps: 0.5, act: { idle: { loop: true, f: [f('crystal0')] }, walk: { loop: true, f: [f('crystal0')] }, attack: { loop: false, f: [f('crystal0')] }, crack: { loop: true, f: [f('crystal1')] }, hit: { loop: false, f: [f('crystal1')] }, death: { loop: false, hold: true, f: [f('crystal2')] } } }; }).catch(() => {}); })();
  function crystals() { const L = Math.max(103, (G.RPG.d().lv || 1)), B = G.BAL, hp = Math.round((B ? B.bossHP(L, 'mini') : 2e4) * 0.06);
    return G.QST.load(['hk_crystal']).then(() => { DS.cry = CRY.map(([x, y, sz, fl, root]) => { const e = G.spawnOni(root[0], root[1], 0, L, 'hk_crystal'); if (!e) return null;
      Object.assign(e, { elite: null, hp, hpMax: hp, atk: 0, stun: 1e9, delay: 0, alpha: 1, ratio: sz / 105, r0: sz / 105, face: fl ? -1 : 1, noLoot: 1, noDrop: 1, noExp: 1, name: '腐化結晶', hkC: 1 }); e.x = root[0]; e.y = root[1]; return e; }).filter(Boolean); return DS.cry; }); }

  /* ======================= 三、劇情 ======================= */
  const NPC = (u, name, x, y, face) => HW().add(u, x, y, name, { hk: (G.HKH && G.HKH[u]) || 1 }).then(n => { if (n) n.face = face || -1; return n; });
  const gone = n => { if (n && G.AMB) G.AMB.remove(n); };
  function dropAlly() { const a = DS.ally; if (a) { a.st = 'dead'; a.t = 61; a.hp = 0; } DS.ally = null; }
  function dropSu() { const s = DS.su; DS.su = null; if (s && G.BOSS && G.BOSS.allies.includes(s)) G.BOSS.allyEnd(s); }
  function suJoin(x, y) { return G.BOSS.load('susanoo').then(() => { dropSu(); DS.su = G.BOSS.allyStart('susanoo', { x, y, hpk: 2, name: '須佐之男' }); return DS.su; }, () => null); }
  const tag = (n, a) => { if (n) { n.hkA = a; n.hkT0 = G.t; } };   /* 指定 NPC 動作（343 的 drawNpc 掛勾負責畫） */
  function solo(on) { SC.auto = !on && !SC.def.safe; if (on) for (const e of G.E) if (e.st !== 'dead' && !e.hkb && !e.hkC) { e.hp = 0; e.st = 'dead'; e.t = 99; e.alpha = 0; e.noLoot = 1; } }
  function lockExits(msg) { for (const p of SC.def.portals) if (msg) SC.lock[p.id] = msg; else if (SC.lock[p.id]) delete SC.lock[p.id]; }
  function waves(title, W, from, done) { G.HW.startFight2({ map: SC.id, title, label: '第', from, waves: W, onWin: done }); }
  const E2 = () => [[1500, 520], [1560, 640], [1500, 760]];
  function lose(retry) { if (G.DRB.purge) G.DRB.purge(); dropAlly(); dropSu(); G.DLG.start([nar('（膝蓋撐不住，腳下的岩鱗又起伏了一次。）'), say('hk_nurarihyon', '……先退一步。牠們不會跑。'), { choice: [{ label: '再來一次', then: [act(() => G.STORY.later(30, retry))] }, { label: '先喘口氣', then: [act(() => { lockExits(null); solo(false); })] }] }]); }
  /* 劇情三：龍尾 */
  function s3() { const W = HW(); if (!W || W.sc) return; solo(true); lockExits('腳下的地面還在起伏'); H.x = 300; H.y = 600; H.face = 1; let nu = null;
    NPC('n_hk_nurarihyon', 220, 620, 1).then(n => { nu = n; });
    W.run([{ wait: 40 }, { fn: () => { SC.shake = 4; }, say: () => clean([nar('（腳下的地面是岩石，卻是溫的。每隔一會兒，整片地面就起伏一次。）'), say('soma', '這是……在呼吸。'), say('hk_nurarihyon', '牠還在睡。睡得不安穩。'),
        nar('（岩縫裡的紫光一明一滅。）'), say('shiro', '那些光，別踩。'), nar('（浪頭底下爬上來一排人影，身上纏著紫黑的紋。）'), say('hk_nurarihyon', '先清乾淨。……我在後面看著退路。')]) }],
      () => { gone(nu); waves('龍尾', [{ t: ['fuka_ryoshi', 'fuka_ashigaru', 'kyokotsu'], n: 7 }, { t: ['fuka_ashigaru', 'kyocho', 'maikubi', 'fuka_ryoshi'], n: 9 }], E2(), s3b); }); }
  function s3b() { const W = HW(); DRB().twins({ map: M2, floor: 0.3, hpK: 0.6, rage: false, onEnd: r => r === 'floor' ? s3c() : lose(s3b) }).then(D => { if (!D) return; D.pause = 1; for (const e of D.list) e._an = { n: 'rise', t0: G.t, u: G.t + 60 };
      W.run([{ wait: 60 }, { say: () => clean([nar('（前方，一男一女從岩縫裡站起來，背對著海。）'), say('hk_kakushaku', '喲。有客人。'), say('hk_sagiri', '……聞起來，是那個斬了本體的劍士的同伴。'), say('soma', '你們是——'),
        say('hk_kakushaku', '八頭裡的兩頭。本來早就該散了。'), say('hk_sagiri', '是這條龍在夢裡喊我們。……牠喊得好痛，我們就醒了。'), say('hk_kakushaku', '醒了就餓。地脈裡流下來的東西，正好。'),
        say('hk_nurarihyon', '（從後面趕上來）你們吃了腐化之力。'), say('hk_sagiri', '吃了。很苦。可是很飽。'), say('hk_kakushaku', '來，劍士。讓我看看，你比須佐之男差多少。')]) }], () => { D.pause = 0; }); }); }
  function s3c() { const D0 = G.DRB, list = G.E.filter(e => e.hkb && e.st !== 'dead'); for (const e of list) e._an = { n: 'hurt', t0: G.t, u: G.t + 40 };
    HW().run([{ say: [say('hk_kakushaku', '……嘖。比想像的硬。'), say('hk_sagiri', '走了。在頭那裡等他們。'), say('hk_kakushaku', '下次，就不是試探了。')] },
      { fn: () => { for (const e of list) e._an = { n: 'sink', t0: G.t, u: G.t + 1e6 }; }, wait: 56 }, { fn: () => { G.E = G.E.filter(e => !list.includes(e)); } }],
      () => { F().dr_m1 = 1; G.SAVE.markDirty(); lockExits(null); solo(false); G.UI.banner('龍尾', '往龍身走'); }); }
  /* 劇情四：龍身・前段（白霙會合、打碎結晶） */
  function s4() { const W = HW(); if (!W || W.sc) return; solo(true); lockExits('結晶還在吸地脈'); H.x = 300; H.y = 610; H.face = 1; let sh = null, nu = null;
    Promise.all([NPC('n_hk_nurarihyon', 230, 630, 1), NPC('n_hk_shirami', 520, 520, -1)]).then(([a, b]) => { nu = a; sh = b; });
    W.run([{ wait: 40 }, { say: () => clean([say('hk_shirami', '（從岩峰上躍下）大人，結界那邊我交給孩子們了。'), say('hk_nurarihyon', '你怎麼來了。'), say('hk_shirami', '你一個人往前走，一定又會忘了吃飯。'),
        say('hk_nurarihyon', '……我有帶飯糰。'), say('hk_shirami', '三天前的。'), say('hk_nurarihyon', '……'), say('hk_shirami', '（轉向蒼真）這一段地脈最濃。我會一路凍住，你們跟在我後面。'),
        say('hk_shirami', '腐化結晶看到就打碎。打碎一顆，這一帶的脈絡會暗下來。')]) }],
      () => { gone(nu); gone(sh); DS.ally = G.DRB.ally('n_hk_shirami', '白霙', 0.968, { x: 520, y: 600, seq: ['atk1', 'atk2', 'atk3', 'skill1'], fx: 'ice_spires', atkK: 2.0 });
        crystals().then(() => { let wv = 0; waves('打碎腐化結晶', [{ t: ['fuka_sohei', 'fuka_kikori', 'fuka_kaji'], n: 7 }, { t: ['fuka_kaji', 'setotaisho', 'kyocho', 'fuka_sohei'], n: 9 }], E2(), () => { wv = 1; });
          DS.wait = () => wv && DS.cry.every(e => e.st === 'dead' || e.hp <= 0); DS.next = s4b; }); }); }
  function s4b() { DS.wait = null; const W = HW(); let sh = null, nu = null; Promise.all([NPC('n_hk_shirami', H.x + 120, H.y, -1), NPC('n_hk_nurarihyon', H.x + 220, H.y - 20, -1)]).then(([a, b]) => { sh = a; nu = b; });
    W.run([{ wait: 30 }, { say: () => clean([say('hk_shirami', '滑瓢大人，龍頭那邊的氣味越來越重。你先走。'), say('hk_nurarihyon', '你呢？'), say('hk_shirami', '這裡由我負責。龍身後面還有一段，我凍完再追上。'),
        say('hk_nurarihyon', '……別逞強。'), say('hk_shirami', '你才是。'), 雪('白霙小姐，你們……認識很久了嗎？', '……你們認識很久了？'), say('hk_shirami', '比你們的城還久。……他以前更懶。'), nar('（滑瓢已經往前走了，只揮了一下手。）')]) },
      { fn: () => { if (nu) HW().npcGo(nu, SC.def.w + 40, nu.y, 2.4, true); }, wait: 60 }],
      () => { gone(sh); F().dr_m2 = 1; G.SAVE.markDirty(); lockExits(null); solo(false); dropAlly(); G.UI.banner('龍身・前段', '結晶碎了，脈絡暗了下來'); }); }
  /* 劇情五：龍身・後段（白霙凍脈絡、精英戰） */
  function s5() { const W = HW(); if (!W || W.sc) return; solo(true); lockExits('脈絡還在發光'); H.x = 260; H.y = 640; H.face = 1; let sh = null; NPC('n_hk_shirami', 380, 620, -1).then(n => { sh = n; });
    W.run([{ wait: 40 }, { fn: () => { BR.frz = 300; }, say: () => clean([say('hk_shirami', '（揮扇，紫光一段一段凍成冰色）走。冰撐不了多久。'), say('hk_shirami', '……人類的劍士。我問你一件事。'), say('soma', '說。'),
        say('hk_shirami', '如果這條龍醒了，你會砍牠嗎？'), say('soma', '牠不是想害人。'), say('hk_shirami', '可是牠一翻身，島就沉了。'), say('soma', '那就讓牠別翻身。砍是最後才做的事。'),
        say('hk_shirami', '（看了他很久）……滑瓢大人選人的眼光，還是那麼好。')]) }],
      () => { gone(sh); DS.ally = G.DRB.ally('n_hk_shirami', '白霙', 0.968, { x: 380, y: 640, seq: ['atk1', 'atk2', 'atk3', 'skill2'], fx: 'ice_spires', atkK: 2.0 }); DS.allyN = null;
        waves('龍身・後段', [{ t: ['fuka_sohei', 'fuka_ashigaru', 'biwa_bokuboku'], n: 8 }, { t: ['fuka_kaji', 'ippon_datara', 'fuka_ashigaru', 'kyocho'], n: 9, elite: '妖虎', eliteT: 'yoko_tora', eliteK: 6, eliteSub: '岩峰後面跳下一隻大老虎' }], E2(), s5b); }); }
  function s5b() { const W = HW(); dropAlly(); let sh = null; NPC('n_hk_shirami', H.x + 110, H.y, -1).then(n => { sh = n; });
    W.run([{ wait: 30 }, { say: [say('hk_shirami', '前面就是龍頸。我留在這裡守著退路。'), say('hk_shirami', '去吧。……替我看著那個人，別讓他一個人往前衝。')] }],
      () => { gone(sh); F().dr_m3 = 1; G.SAVE.markDirty(); lockExits(null); solo(false); stay(); }); }
  /* 劇情六：龍頭 */
  function s6() { const W = HW(); if (!W || W.sc) return; solo(true); lockExits('巨眼正看著你'); H.x = 520; H.y = 640; H.face = 1; let nu = null; NPC('n_hk_nurarihyon', 700, 620, -1).then(n => { nu = n; });
    W.run([{ wait: 50 }, { fn: () => { if (nu) nu.face = 1; }, say: () => clean([nar('（平台的邊緣是一隻巨大的眼睛。眼皮半開，紫色的瞳孔跟著蒼真轉。）'), say('hk_nurarihyon', '……好久不見，磐守。'),
        nar('（眼睛眨了一下。地面傳來很深的震動。）'), say('hk_nurarihyon', '你還認得我吧。三百年前，你翻身翻到一半，是我陪你數羊數到天亮的。')]) }],
      () => { s6b(nu); }); }
  function s6b(nu) { DRB().twins({ map: M5, floor: 0.5, hpK: 1, onEnd: r => r === 'floor' ? s6c(nu) : lose(() => s6b(nu)) }).then(D => { if (!D) return; D.pause = 1; for (const e of D.list) e._an = { n: 'rise', t0: G.t, u: G.t + 60 };
      HW().run([{ wait: 60 }, { say: [say('hk_kakushaku', '（從岩縫裡站起）敘舊敘夠了沒？'), say('hk_sagiri', '牠已經不聽你的了。現在，牠聽我們的。')] }], () => { D.pause = 0; }); }); }
  function s6c(nu) { const list = G.E.filter(e => e.hkb && e.st !== 'dead'); for (const e of list) e._an = { n: 'hurt', t0: G.t, u: G.t + 40 };
    HW().run([{ say: [say('hk_sagiri', '……夠了。讓牠自己來。')] }, { fn: () => { for (const e of list) e._an = { n: 'sink', t0: G.t, u: G.t + 1e6 }; G.DRB.eyeGlow = G.t + 120; SC.shake = 8; }, wait: 56 },
      { fn: () => { G.E = G.E.filter(e => !list.includes(e)); } }], () => s6d(nu)); }
  function s6d(nu) { DRB().iwamori({ map: M5, floor: 0.001, x: 1100, y: 600, onEnd: r => r === 'floor' ? s6e() : lose(() => s6d(nu)) }).then(D => { if (!D) return; D.pause = 1; const e = D.list[0]; if (e) { e.alpha = 1; e.face = -1; }
      HW().run([{ wait: 30 }, { say: () => clean([nar('（兩人沉入地面。巨眼裡的紫光整片亮起。一個高大的人影從眼前的霧裡走出——半身岩甲，一隻岩爪。）'), say('hk_iwamori', '……吵……'), say('hk_iwamori', '好吵……好痛……地底下……全是別人的聲音……'),
          say('hk_nurarihyon', '磐守。是我。'), say('hk_iwamori', '……誰……？'), say('hk_nurarihyon', '（拔刀）……果然認不得了。沒關係，我記得你就好。'), say('hk_nurarihyon', '蒼真。這一戰，我跟你一起。')]) }],
        () => { gone(nu); DS.ally = G.DRB.ally('n_hk_nurarihyon', '滑瓢', 1.073, { x: H.x + 60, y: H.y - 30, seq: ['atk1', 'atk2', 'atk3', 'skill1', 'skill3'], fx: 'cross_cut', atkK: 2.4 }); D.pause = 0; }); }); }
  function s6e() { const e = G.E.find(o => o.hkb && o.st !== 'dead'); dropAlly(); if (e) e._an = { n: 'down', t0: G.t, u: G.t + 1e6 }; let nu = null; NPC('n_hk_nurarihyon', H.x + 120, H.y, 1).then(n => { nu = n; });
    HW().run([{ wait: 60 }, { say: [say('hk_iwamori', '……痛……走開……')] }, { fn: () => { if (e) e._an = { n: 'fade', t0: G.t, u: G.t + 1e6 }; SC.shake = 6; }, wait: 110 },
      { fn: () => { if (e) G.E = G.E.filter(o => o !== e); F().dr_m4 = 1; G.SAVE.markDirty(); try { G.YSK.ELFX.go(H, 'inward_vortex', 836, 645, { g: 1 }, 120); } catch (x) {} },
        say: [nar('（人影散開，平台中央裂開一道縫，裡面透出心跳般的光。巨眼慢慢闔上，再睜開時，瞳孔變回了金色。）'), say('hk_nurarihyon', '牠的心在下面。……那兩條蛇，也在下面。')] }],
      () => { gone(nu); lockExits(null); solo(false); stay(); G.UI.banner('龍頭', '裂縫深處，傳來很慢的心跳'); }); }
  /* 劇情七：龍的體內・通道（八岐分身決戰；兩人倒下 → 復活一次＋須佐之男加入） */
  function s7() { const W = HW(); if (!W || W.sc) return; solo(true); lockExits('心跳聲越來越近'); H.x = 380; H.y = 660; H.face = 1; let nu = null; NPC('n_hk_nurarihyon', 250, 690, 1).then(n => { nu = n; });
    W.run([{ wait: 50 }, { say: () => clean([nar('（牆壁像岩層，又像肉。每隔一陣子，整條通道就亮一下、暗一下。）'), say('shiro', '心跳。越來越快。')]) }], () => s7a(nu)); }
  function s7a(nu) { DRB().twins({ map: M6, final: 1, floor: 0.001, hpK: 1.3, onEnd: r => r === 'floor' ? s7b(nu) : lose(() => s7a(nu)) }).then(D => { if (!D) return; D.pause = 1; for (const e of D.list) e._an = { n: 'rise', t0: G.t, u: G.t + 60 };
      HW().run([{ wait: 60 }, { say: [say('hk_kakushaku', '歡迎。這是牠的身體裡面。也是我們的胃裡面。'), say('hk_sagiri', '你們走到這裡，就不用回去了。'), say('hk_nurarihyon', '……讓開。'),
        say('hk_kakushaku', '不讓。這條龍的力量，我們吃定了。'), say('hk_sagiri', '吃完了，八頭就能重新長齊。')] }],
        () => { gone(nu); nu = null; DS.ally = G.DRB.ally('n_hk_nurarihyon', '滑瓢', 1.073, { x: H.x - 60, y: H.y + 20, seq: ['atk1', 'atk2', 'atk3', 'skill1', 'skill3'], fx: 'cross_cut', atkK: 2.4 }); D.pause = 0; }); }); }
  function s7b() { const list = G.E.filter(e => e.hkb && e.st !== 'dead'); for (const e of list) e._an = { n: 'down', t0: G.t, u: G.t + 1e6 };
    HW().run([{ wait: 40 }, { say: [say('hk_kakushaku', '……哈……還沒完……'), say('hk_sagiri', '地脈……還在流……')] },
      { fn: () => { for (const e of list) { e._an = { n: 'rise', t0: G.t, u: G.t + 60 }; try { G.YSK.ELFX.go(e, 'dark_wave', e.x, e.y, { g: 1 }, 60); } catch (x) {} } SC.shake = 6; }, wait: 50,
        say: [nar('（兩人身上的鱗痕亮起，傷口裡湧出紫光，重新站了起來。）')] },
      { fn: () => { SC.shake = 10; try { G.YSK.ELFX.go(H, 'lightning_strike', H.x - 120, H.y - 10, { g: 1 }, 60); G.YSK.ELFX.go(H, 'blast', H.x - 120, H.y - 10, { g: 1 }, 40); } catch (x) {} suJoin(H.x - 120, H.y - 10); }, wait: 40,
        say: [nar('（一道雷從通道上方劈下。）'), say('susanoo', '——八頭的殘渣，也敢在龍腹裡撒野。'), say('hk_kakushaku', '須……佐之男……'), say('susanoo', '蒼真。這兩頭，算我的。你們只管砍。')] }],
      () => { const R = DRB().revive(list, { map: M6, final: 1, onEnd: r => r === 'floor' ? s7c(list) : lose(() => { dropSu(); s7a(null); }) }); if (R) R.pause = 0; G.UI.banner('八岐分身', '鱗痕亮了——兩人一起暴走'); }); }
  function s7c(list) { for (const e of list) e._an = { n: 'down', t0: G.t, u: G.t + 1e6 }; dropAlly();
    HW().run([{ wait: 40 }, { say: [say('hk_sagiri', '……好冷……原來……被吃掉的……是我們……'), say('hk_kakushaku', '……下次……別再叫醒我們了……')] },
      { fn: () => { for (const e of list) { e._an = { n: 'sink', t0: G.t, u: G.t + 1e6 }; DS.drops.push({ n: 'scale_' + e.tw, x: e.x, y: e.y, t0: G.t + 40 }); } }, wait: 70 },
      { fn: () => { G.E = G.E.filter(e => !list.includes(e)); }, say: [nar('（兩人化成兩片濕透的鱗，落在地上。）'), say('susanoo', '（收劍）八岐已經不在了。剩下的，只是被喊醒的影子。'), say('susanoo', '前面是心室。……我陪你們到最後。')] },
      { fn: () => { DS.drops.length = 0; if (DS.reward) DS.reward('twins'); }, wait: 10 }],
      () => { dropSu(); F().dr_m5 = 1; G.SAVE.markDirty(); lockExits(null); solo(false); stay(); G.UI.banner('龍的體內・通道', '撿起兩片鱗　往心室走'); }); }
  /* 劇情八：心室（淵音；腐化巨龍人形 → 龍形；淵音介入兩次） */
  function s8() { const W = HW(); if (!W || W.sc) return; solo(true); lockExits('心臟的光一明一暗'); H.x = 420; H.y = 700; H.face = 1; let nu = null, fu = null;
    Promise.all([NPC('n_hk_nurarihyon', 290, 730, 1), NPC('n_hk_fuchine', 836, 520, -1)]).then(([a, b]) => { nu = a; fu = b; tag(fu, 'float_idle'); }); suJoin(330, 650);
    W.run([{ wait: 60 }, { fn: () => { G.CAMFOCUS = { x: 836, y: 240, until: G.t + 420 }; }, say: () => clean([nar('（圓形的大廳。中央懸著一顆巨大的晶體心臟，裡面有一團光，被紫黑色的霧一圈一圈纏住。）'), nar('（心臟每跳一次，整個大廳就亮一次。）')]) },
      { fn: () => { tag(fu, 'talk'); }, say: () => clean([say('hk_fuchine', '……你們來了。'), say('soma', '你是？'), say('hk_fuchine', '我是那孩子睡著以前，留在這裡的一點點心。……叫我淵音。'),
        say('hk_fuchine', '那孩子撐著這座島，撐了千年。牠很累，可是一直不肯放手。'), say('hk_fuchine', '現在，地底的苦水流進來了。牠想醒來把苦水吐掉。可是牠一醒，島就會跟著翻過去。'),
        say('hk_nurarihyon', '淵音大人，還有辦法嗎？'), say('hk_fuchine', '只能先讓牠安靜下來。……用力量壓住牠，我才能把腐化的部分洗掉。'), say('hk_fuchine', '對不起。我要請你們，去打一個很溫柔的孩子。')]) }],
      () => { tag(fu, 'float_idle'); s8a(nu, fu); }); }
  function s8a(nu, fu) { DS.fu = fu; DRB().iwamori({ map: M7, floor: 0.001, big: 1.25, x: 1060, y: 640, onEnd: r => r === 'floor' ? s8b() : lose(() => { suJoin(H.x - 100, H.y); s8a(null, DS.fu); }) }).then(D => { if (!D) return; D.pause = 1; const e = D.list[0]; if (e) { e.alpha = 1; e.face = -1; }
      SC.shake = 8; try { G.YSK.ELFX.go(H, 'dark_wave', 1060, 640, { g: 1 }, 60); } catch (x) {}
      HW().run([{ wait: 30 }, { say: [nar('（心臟裡的紫霧爆開。腐化巨龍的人影從心臟前站起，比在龍頭時更大。）'), say('hk_iwamori', '……淵音……？'), say('hk_fuchine', '是我。'),
          say('hk_iwamori', '……我控制不了……手……自己在動……'), say('hk_fuchine', '我知道。……他們會幫你停下來。'), say('hk_iwamori', '……對不起……')] }],
        () => { gone(nu); DS.ally = G.DRB.ally('n_hk_nurarihyon', '滑瓢', 1.073, { x: H.x - 60, y: H.y - 20, seq: ['atk1', 'atk2', 'atk3', 'skill1', 'skill3'], fx: 'cross_cut', atkK: 2.4 }); D.pause = 0; }); }); }
  function s8b() { const e = G.E.find(o => o.hkb && o.st !== 'dead' && o.type === 'hkb_iwamori'); if (e) e._an = { n: 'fade', t0: G.t, u: G.t + 1e6 };
    HW().run([{ wait: 70 }, { fn: () => { if (e) G.E = G.E.filter(o => o !== e); SC.shake = 12; }, wait: 30, say: [nar('（大廳兩側的岩壁裂開。）')] }], () => s8c()); }
  function s8c() { DRB().dragon({ map: M7, onCall: (k, go) => { const fu = DS.fu; tag(fu, 'call');
        G.DLG.start(k === 0 ? [say('hk_fuchine', '磐守！看著我！')] : [say('hk_fuchine', '你答應過要撐到最後的！'), say('susanoo', '就是現在！')], () => { tag(fu, 'float_idle'); go(); G.UI.banner('', '龍頭停住了——紫色的瞳孔閃過一點金色'); }); },
      onEnd: r => r === 'floor' ? s8d() : lose(() => { DRB().clear(); suJoin(H.x - 100, H.y); s8c(); }) }).then(D => { if (!D) return; D.pause = 1;
      HW().run([{ wait: 80 }, { say: [say('hk_iwamori', '吼——！')] }], () => { D.pause = 0; }); }); }
  /* 念到一半，兩個孩子跑來拍手唱歌；守在旁邊，不讓剩下的黑影靠近，最後一句由玩家說 */
  function lullaby(D, fu, go) { const 滑 = t => say('hk_nurarihyon', t), 千 = t => say('hk_chiyomaru', t), 鈴 = t => say('hk_suzu', t), 淵 = t => say('hk_fuchine', t), 磐 = t => say('hk_iwamori', t), END = { a: [淵('睡吧。這次，有人會幫你看著。')], b: [磐('……明天……好。'), 淵('（笑了）牠說的明天，是一千年。')], c: [nar('（鈴把小燈籠放在心臟底下。）'), 磐('……亮亮的……')] };
    if (!G.QSTAGE) return go(END.a);
    G.QSTAGE.scene({ map: M7, quiet: false, done() { } }, S => { S.here('千代丸', '鈴', '滑瓢', '淵音', '八咫烏', '磐守', '腐化巨龍'); const cr = S.pet('n_hk_yatagarasu', 836, 640, 1.15, { z: 260, noSh: 1 }); let t = 0, rdy = 0; Promise.all(['n_hk_chiyomaru', 'n_hk_suzu'].map(k => G.ANIM.load(k))).then(() => { rdy = 1; }, () => { rdy = 1; }); S.cam(836, 700); const f = S.every(() => { t++; cr.z = Math.max(0, 260 - t * 3.2); if (t < 90 || !rdy) return; S.off(f); cr.noSh = 0; S.smoke(836, 640, 2);
        const c = S.who('n_hk_chiyomaru', '千代丸', 790, 650, { pid: 'hk_chiyomaru', face: 1 }), z = S.who('n_hk_suzu', '鈴', 872, 652, { pid: 'hk_suzu', face: -1 });
        S.later(30, () => S.say([nar('（頭頂傳來翅膀的聲音。八咫烏落下來，背上跳下兩個小孩。）'), 滑('……誰准你們來的。'), 千('八咫烏准的！'), 鈴('牠睡不著，對不對？我們睡不著的時候，都這樣。'), nar('（兩個孩子面對面，拍起手來。）'), say('hk_chiyomaru|千代丸、鈴', '一拍，山睡了。二拍，海睡了。三拍，牠也睡了。'), 淵('（跟著拍了一下）……我記得這首。是我教牠的。')], () => { S.cam(); let q = 0; const cl = S.every(() => { if (++q % 60 === 1) { S.do(c, 'clap'); S.do(z, 'clap'); G.AU && G.AU.sfx && G.AU.sfx('ui'); } });
          S.guard({ who: c, dur: 30, guard: 1, hitDmg: 6, keepHero: 1, foes: ['chionryo', 'onryo'], maxN: 4, every: 300, dist: 380, elite: false, sigil: false, aura: false, shards: false, inflow: false, marks: [33, 66], fin: 'calm', sfx: ['fx_foeorb', 'dark', '120,80,170', 1.0], title: '守住唱歌的孩子', sub: '別讓剩下的黑影靠近', barLabel: '千代丸和鈴', failTitle: '歌停了', doneTitle: '黑影散了', lines: { hit: '哇！', near: '黑影靠近孩子了！', 33: { who: 'hk', text: '一拍，山睡了。' }, 66: { who: 'hk', text: '二拍，海睡了。' } } }, () => { S.off(cl); S.cam(836, 700); let v = 'a';
            S.say([say('hk_chiyomaru|千代丸、鈴', '三拍，牠也睡了。'), { choice: [{ label: '睡吧。', then: [{ do: () => { v = 'a'; } }] }, { label: '明天見。', then: [{ do: () => { v = 'b'; } }] }, { label: '幫你留一盞燈。', then: [{ do: () => { v = 'c'; } }] }] }], () => { S.cam(); S.end(); G.STORY.later(4, () => go(END[v])); }); }); })); }); }); }
  function s8d() { const D = G.DRB.on; dropAlly(); if (D) G.DRB.dragonCalm(D); DS.pure = 0; const fu = DS.fu;
    HW().run([{ wait: 60, say: [nar('（龍頭慢慢垂下。紫霧從岩縫裡退出去，像潮水退潮。）')] },
      { fn: () => { tag(fu, 'pray'); }, say: [say('hk_fuchine', '……須佐之男大人。'), say('susanoo', '嗯。'), nar('（兩人一左一右站到心臟前。淵音雙手合十，須佐之男以劍尖抵地。）'), say('hk_fuchine', '高天原的……（念誦的聲音很低，像在哄孩子睡覺）'), say('hk_fuchine', '……不行。牠聽不進去。牠太累了，反而睡不著。')] }],
      () => lullaby(D, fu, say9 => HW().run([
      { fn: () => { DS.pure = 1; G.CAMFOCUS = { x: 836, y: 240, until: G.t + 480 }; try { G.YSK.ELFX.go(H, 'inward_vortex', 836, 300, { g: 1 }, 120); } catch (x) {} if (D) D.head.vis = 0; }, wait: 60,
        say: [nar('（心臟裡的紫霧一圈一圈散開。裡面的金光變亮，又慢慢暗下來，變成很穩的節奏。）'), say('hk_iwamori', '……淵音……我可以……再睡一下嗎……'), ...say9] },
      { fn: () => { G.DRB.clear(); G.E = G.E.filter(e => !e.hkb); tag(fu, 'float_idle'); }, say: () => clean([nar('（大廳安靜下來。只剩很慢、很深的心跳聲。）'), say('susanoo', '……島不會沉了。至少，這一千年。'), say('hk_nurarihyon', '（坐到地上）……累死了。'),
          雪('（看著心臟）牠在做夢嗎？', '（看著心臟）……牠在做夢嗎？'), say('hk_fuchine', '在做一個好夢。……夢裡，有你們。'), say('hk_nurarihyon', '你們兩個，回去禁足三天。……唱得不錯。')]) },
      { fn: () => { if (DS.reward) DS.reward('dragon'); }, wait: 10 }],
      () => { dropSu(); F().dr_m6 = 1; G.SAVE.markDirty(); lockExits(null); solo(false); G.UI.banner('心室', '巨龍睡回去了　八咫烏在海邊等你們');
        G.STORY.later(90, () => { if (SC.id !== M7) return; G.DLG.start([say('hk_nurarihyon', '回去吧。……讓八咫烏送我們到海邊。')], () => G.HUB.travel(0, '八咫烏穿過裂縫，把你們載回海邊……', [], CO)); }); }))); }
  /* 劇情之後的常駐：白霙守在龍身・後段、滑瓢在龍頭裂縫旁 */
  const LIVE = {}; let gen = 0;
  function stay() { const id = SC.id, g = gen; const put = (k, u, nm, x, y, f, lines) => { if (LIVE[k]) return; LIVE[k] = 1; G.AMB.add(u, x, y, { name: nm, hold: 1, pace: 0, hk: (G.HKH && G.HKH[u]) || 1 }).then(n => { if (!n || g !== gen || SC.id !== id) { if (n) G.AMB.remove(n); return; } n.face = f; n.hk = (G.HKH && G.HKH[u]) || 1; n.onTalk = () => G.DLG.start([say(nm === '白霙' ? 'hk_shirami' : 'hk_nurarihyon', pick(lines))]); LIVE[k] = n; }); };
    if (id === M4 && F().dr_m3) put('sh', 'n_hk_shirami', '白霙', 210, 600, 1, ['退路我守著。', '冰撐得住。……你別回頭。', '那個人有沒有好好吃飯？']);
    if (id === M5 && F().dr_m4 && !F().dr_m6) put('nu', 'n_hk_nurarihyon', '滑瓢', 980, 660, -1, ['下面很深。……準備好了再下去。', '牠在做惡夢。我聽得到。', '那兩個蛇，在等我們。']); }

  /* r3.866.0：從龍頭的裂縫進去，先跑過一段往裡面走的路（一直跑的地圖，規則在 356）：身後的晶體一根一根長出來把路封死，心跳快就跑、慢就打 */
  const CR = i => 'a/p/objs/run_crystal' + i + '.webp', CW = [150, 150, 170]; let hb = 0;
  (G.RUNMAPS = G.RUNMAPS || {}).Q_run_drag = { name: '龍的體內・深處', dir: 1, from: M6, hpK: 0.8, atkK: 0.7, band: [530, 826], seq: ['a', 'b', 'a', 'b', 'a', 'b', 'a', 'e'], cam: { yt: 404, yb: 836, k: 420, sq: 0.8 }, units: ['x2_core'], lamps: [[70, 560, 7, 0.7]],
    rk: [[CR(0), 140], [CR(1), 140], [CR(2), 150, 0.9]], rocks: [[1300, 610, 1], [1850, 790, 3], [2400, 700, 2], [2950, 600, 1], [3400, 800, 2], [5250, 640, 3], [5750, 790, 1], [6300, 600, 2], [6800, 730, 1], [7350, 800, 2], [7850, 620, 3], [9800, 770, 1], [10300, 620, 2], [10800, 710, 1], [11300, 800, 3], [11800, 600, 2], [12300, 730, 1]],
    gates: [[4400, ['fuka_ashigaru', 'fuka_sohei', 'fuka_ashigaru', 'fuka_sohei']], [8900, ['kyokotsu', 'fuka_sohei', 'fuka_kaji', 'kyokotsu']]], cpt: [420, 3500, 4500, 8000, 9000],
    chase: { cl: ['#2c0d12', '#3d141a', '#1c080c', '#4e1c20', '#140507'], ev: 11, amb: (T, x, y, g) => { const i = Math.random() * 3 | 0, n = T.prop(CR(i), x, y, { w: 4, base: 0.96, face: Math.random() < 0.5 ? 1 : -1 }); let t = 0; const f = T.every(() => { n.w = Math.min(CW[i], 4 + CW[i] * ++t / 9); if (t > (g ? 420 : 170)) { T.off(f); T.drop(n); } }); },
      grab: (T, x, y, m, r) => { for (let i = 0; i < Math.min(4, m); i++) { const n = T.prop(CR(i % 3), x + (Math.random() - 0.5) * r * 2, y + (Math.random() - 0.5) * r * 0.6, { w: 4, base: 0.96 }); let t = 0; const f = T.every(() => { n.w = Math.min(110, 4 + 110 * ++t / 6); if (t > 46) { T.off(f); T.smoke(n.x, n.y, 0.8); T.drop(n); } }); } } },
    wall: { act: 'smash', hw: 90, P: [0, 1, 2, 3, 4].map(i => [CR(i % 2), 150, 40 + i * 61, (i % 2) * 36, 0.96]), fx: (T, x, y0, y1) => { for (let i = 0; i < 4; i++) { const y = y0 + 20 + i * (y1 - y0) / 4; T.fx('x2_core', 'fx_debris', { x, y: y - K(y) * 0.4, size: K(y) * 2, by: 'w', tpf: 3, tint: '236,150,120' }); } } },
    fall: { kind: 'rise', im: CR(0), w: 140, tint: '255,130,90', hit: (T, x, y, k) => T.fx('x2_core', 'fx_debris', { x, y: y - k * 0.3, size: k * 1.7, by: 'w', tpf: 3, tint: '236,150,120' }) },
    tick: (T, g) => { if (++hb >= (g ? 72 : 36)) { hb = 0; SC.shake = Math.max(SC.shake || 0, g ? 2 : 3); T.fx('x2_core', 'fx_crack_glow_l', { x: H.x + rnd(-260, 260), y: rnd(560, 810), size: K(700) * 2.6, by: 'w', sy: 0.5, tpf: 6, layer: 'g', a: 0.6, tint: '255,120,80', add: 1 }); } },
    mates: [{ id: 'nu', u: 'n_hk_nurarihyon', name: '滑瓢', bk: 90, dy: 14 }], fell: ['nu', '起來。這裡不是睡覺的地方。'], open: () => clean([nar('（裂縫裡面是一條往下的路。牆壁一亮、一暗，跟著心跳。）'), say('hk_nurarihyon', '……後面。'), nar('（身後的地上冒出一根一根的晶體，把回去的路封死了。）')]),
    start: ['快跑！', '往右，心跳的方向'], shut: ['晶體封住了路', '打倒前面的敵人'], go: ['碎開了！', '心跳變快了，跑！'], bar: ['離深處還有 # 步', '擋路的還有 # 隻'],
    talk: [[1800, ['ghost', '……痛……好痛……'], ['nu', '是那條龍。牠在說夢話。']], [6200, ['ghost', '……不要……再叫我了……'], ['nu', '有人一直在牠耳邊叫牠。']], [10400, ['nu', '心跳很近了。別停。']]] };
  /* ======================= 四、掛勾 ======================= */
  const en0 = G.STORY.onEnter.bind(G.STORY);
  G.STORY.onEnter = function (id) { en0(id); gen++; for (const k in LIVE) delete LIVE[k]; BR.t = 0; BR.glow = 0; BR.frz = 0; HB.t = 0; HB.fl = 0; DS.cry = null; DS.wait = null; DS.drops.length = 0; DS.su = null; DS.pure = 0; if (DS.ally && DS.ally.map !== id) DS.ally = null;
    if (id === M5 && !F().dr_m4) SC.lock.crack = '岩縫還是閉著的'; if (id === M6 && !F().dr_m5) SC.lock.west = '回頭的路被肉壁擠住了'; if (id === M6 || id === M7) hcLoad();
    if (id === CO && !F().hk_s2) SC.lock.east = '浪還沒退，路還沒露出來';
    if (!MAPS[id]) return; obLoad();
    if (id === M6 && F().dr_m4 && !F().dr_m5 && !F().dr_run) { G.QSTAGE.runTo('Q_run_drag', null, () => { F().dr_run = 1; G.SAVE.markDirty(); SC.trans = { t: 0, to: M6, at: [120, 660] }; }); SC.trans.t = 23; return; }   /* 畫面還是黑的時候就接過去 */
    G.STORY.later(40, () => { if (SC.id !== id || (G.HW && G.HW.sc)) return; const f = F();
      if (id === M2 && !f.dr_m1) s3(); else if (id === M3 && f.dr_m1 && !f.dr_m2) s4(); else if (id === M4 && f.dr_m2 && !f.dr_m3) s5(); else if (id === M5 && f.dr_m3 && !f.dr_m4) s6(); else if (id === M6 && f.dr_m4 && !f.dr_m5) s7(); else if (id === M7 && f.dr_m5 && !f.dr_m6) s8(); else stay();
      if (id === M6 && !f.dr_m5) SC.lock.east = '前面的肉壁在收縮';
      if ((id === M3 && !f.dr_m1) || (id === M4 && !f.dr_m2) || (id === M5 && !f.dr_m3)) { for (const p of SC.def.portals) if (p.id === 'east') SC.lock.east = '前面的岩鱗還在震動'; } }); };
  const ss0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { ss0(); try { mechStep(); if (DS.wait && DS.wait() && !(G.HW && G.HW.sc)) { const n = DS.next; DS.wait = null; n && n(); } } catch (x) { console.warn('dragon', x); } };
  (function hkD() { if (!G.drawLoot) return setTimeout(hkD, 60); const d0 = G.drawLoot; G.drawLoot = function () { try { drawGround(); } catch (x) {} return d0.apply(this, arguments); }; })();
  DS.test = k => { const f = F(); f.gameClear = 1; f.hk_s0 = f.hk_s1 = f.hk_s2 = 1; const m = { tail: [M2, 0], front: [M3, 1], back: [M4, 2], head: [M5, 3], tunnel: [M6, 4], heart: [M7, 5], after: [CO, 6] }[k]; if (!m) return; for (let i = 1; i <= 6; i++) f['dr_m' + i] = i <= m[1] ? 1 : 0; if (k === 'after') f.dr_done = 0; f.dr_run = k === 'tunnel' ? 1 : 0; G.SC.trans = { t: 0, to: m[0], at: [300, 660] }; };
  DS.M = { M6, M7 };
  /* r3.782.0：行旅繪圖「守護之龍篇」（第 18 組）：篇章完成後，龍尾～龍頭走過的能直接去（龍內部、心室不列） */
  (function hn() { const HB = G.HUB; if (!HB || !HB.chName || !HB.maxCh || !HB.ids) return setTimeout(hn, 90);
    const DRM = [M2, M3, M4, M5], c0 = HB.chName, o0 = HB.open, ids0 = HB.ids, f0 = HB.firstOf, ch0 = HB.chOf, m0 = HB.maxCh;
    HB.chName = c => c === 18 ? '外傳　守護之龍' : c0(c); HB.open = c => c === 18 ? !!F().dr_done : o0(c);
    HB.ids = c => c === 18 ? DRM.slice() : ids0(c); HB.firstOf = c => c === 18 ? M2 : f0(c);
    HB.chOf = id => DRM.includes(id) ? 18 : ch0(id); HB.maxCh = () => F().dr_done ? Math.max(18, m0()) : m0(); })();
})();
