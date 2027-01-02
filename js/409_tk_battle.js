/* ==========================================================================
 * 神諭之地 — 409_tk_battle.js
 * 版本    : r3.894.0  (2027-01-03)　新手教學重做（五個人、選單教學、白丸陪練、鐵心強化）；任務追蹤全部任務共用一套指路；劇情走位被擋住時直接走過去；河童改用水妖叫聲
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 戰鬥：模擬、操作、援兵、攻城，接本傳引擎
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *           3400　409_tk_battle
 *           3420　411_tk_ctrl
 *           3450　414_tk_battle_ui
 *           3530　424_tk_rein
 *           3580　430_tk_live
 *           3640　432_tk_siege
 * ========================================================================== */

/* ■ 409_tk_battle
 * 說明    : 天下爭霸——即時戰鬥模擬（純邏輯，畫面在 414）。士兵行為照本傳合戰（93_kassen）：
 *           ・座標＝據點地圖的像素（sites.json 的 bf：可走範圍），戰場高度取寬度的 30%（置中）。攻方從左、守方從右進場。
 *           ・1 隊＝100 兵＝場上 3 名士兵（各自有血量、目標、冷卻）；每方場上最多 6 隊，其餘後援，整隊倒下才補下一隊（輪流從各將部隊補）。
 *           ・選目標：每 20 格重找最近的敵人，已有幾個我方在打就 +40 距離（分散）。
 *           ・走位：近戰走到目標左右（攻擊距離 ×0.75），分上中下三線（間隔 18）；遠程停在射程 85% 處。距離內且上下對齊（差 30 內）才出手。
 *           ・出手間隔：近戰 46 格、弓 70、忍者 26、鐵砲 150（裝填）；出招 700ms，45% 時命中。
 *           ・碰撞：士兵最小距離 44（上下距離 ×1.4 計），雙方都站定時 30。
 *           ・數值：小隊生命＝100×兵種血量比÷3 每人；傷害＝27×兵種攻擊比（鐵砲 ×0.45）×（1＋兵種等級）×（1＋統率×0.5%）×克制（1.3／0.75）；
 *                   埋伏方 ×1.3、被埋伏方開場 3 秒不動；野怪依年份成長。
 *           ・武將：跟著部隊上場，生命＝100×體型×（1＋統率×0.5%）×3×genHp（暫定 3，親自操作要撐得住），每秒傷害＝武力×0.4，近戰；倒下就退場。
 *           ・勝負：一方士兵與後援全滅、撤退，或時間到（攻城算守方勝；野戰比剩餘兵力比例）。
 *           ・結果：每種兵剩餘隊數＝後援＋場上各隊剩餘血量比例，寫回部隊／據點的 tr，交給 406 TK.resolve。
 *           ── 攻城（2B-2；數值在 numbers.json 的 mil.siege）──
 *           ・大合戰（城）：用該區地形的合戰圖（3000×1200，行走帶 y 600–1199）；城牆 1–3 道（城防 Lv1–2＝1、Lv3–4＝2、Lv5＝3），
 *             放在 70%／50%／30% 的位置（少的時候先放裡面那道）；本陣、兵營、兵站在最後一道牆後面。限時 300 秒。
 *           ・小合戰（村莊、資源地）：用據點原地圖的整個可走範圍，1 道牆（城防 Lv1 木柵、Lv2 木寨）在 60% 處、從最上接到最下（只能走城門或破口），本陣在右側。限時 180 秒。
 *           ・城牆：每道牆由上而下切成數段（每段 160 高）、中間一座城門，每段各自有血量；打破的段（破口）兩邊都能通過，未破的段兩邊都擋。
 *             牆段生命＝800×城防倍率（同級內依經驗往下一級靠近），城門 ×1.3。守城方的士兵數值不再另外乘牆倍率（牆已經在場上）。
 *           ・攻方：目標敵兵被整道沒破口的牆擋住 → 改打這道牆最近的一段；有破口就繞過去。遠程可以隔牆射，射牆、設施只有 35% 傷害。
 *             附近 450 內沒有敵兵就去打設施；設施（城牆、城門以外）全毀後去占本陣。
 *           ・牆斜放：遠端在左上、近端在右下，每往遠 100 往左 38（BT.LX：牆在高度 y 的 x）。城門兩旁各一個凸出段（往攻方凸出 70、生命 ×1.5），物見櫓優先擺在最裡面那道牆的凸出段上。
 *           ・城門比牆厚（大合戰半寬 60、小合戰 50），兩邊的人站在門外、門內，不疊在門上；隔著城門打不到人。
 *           ・守方：隔牆貼著牆內側站，攻方貼牆時互打（牆不擋攻擊、只擋走路）；守方能走自己城裡的城門移動（最外一道不開，不出城）。兵營在時從兵營補兵；兵營毀了補兵間隔 5 秒。兵站在時附近守兵每秒回 0.5%。
 *           ・防禦設施：格數＝城防等級＋1，從已解鎖的設施依 defPri 順序自動擺（之後接內政圖的防禦設施格）。
 *             物見櫓：440 內每 70 格射 2 箭；大筒：700 內每 6 秒一砲（範圍 80）；油壺：踩到爆燃（範圍 70），15 秒重裝；逆茂木：50 內每秒受傷、緩速 50%；
 *             撒菱：70 內緩速 40%；篝火：200 內守兵攻擊 +20%；救護所：200 內守兵每秒回 2%；竹束：140 內守兵受遠程傷害減半；
 *             大旗：320 內的攻方先打它；馬防柵：擋路（半徑 34）。
 *           ・攻城器具（工坊等級：Lv1 雲梯＋輜重車、Lv2 衝車＋雲梯、Lv3 投石車＋衝車；每場最多 2 件）：
 *             衝車撞城門（每 2 秒 250）；雲梯架在牆段上，讓 3 名士兵翻過去後收起；投石車 700 外打牆段或設施（每 4 秒 220）；
 *             輜重車：攻方士兵平均血量低於 55% 時，一次全體回 35%。器具會被守方攻擊。
 *           ・攻方勝：守方兵力耗盡；或設施全毀後，本陣範圍（120）內有攻兵、沒有守兵，累計 30 秒。守方勝：時間到，或攻方兵力耗盡。
 *           ── 親自操作（2B-3a）：411 的 TK.CTRL 掛在這裡：CT.step（每格冷卻、AI 軍令）、CT.gstep（操作中武將／放招）、CT.hold（固守）、CT.focus（集中）；
 *             武將無敵中（閃身）不受傷、受傷一次奧義條 +3；BT._ 給 411 用（hurt、tryMove、counter）。
 * 依賴    : 401、402（M.rsty：區的文化）、405（兵種）、406（TK.battleOf／TK.resolve／TK.wildK）、411（TK.CTRL，可沒有）
 */
G.MOD(3400, '409_tk_battle', (function () {
  'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, BT = TK.BAT = { b: null }, PER = 3, SEP = 44, ATKMS = 700, HW = 22, SL = 0.38, TW = 70;
  const UT = { yari: { hp: 9, atk: 0.16, reach: 60, sp: 1.3, cd: 46 }, tate: { hp: 18, atk: 0.08, reach: 56, sp: 1.15, cd: 46 }, yumi: { hp: 5, atk: 0.13, reach: 270, sp: 1.2, rg: 1, cd: 70 },
    teppo: { hp: 5, atk: 0.38, reach: 310, sp: 1.1, rg: 2, cd: 150 }, nin: { hp: 7, atk: 0.12, reach: 52, sp: 1.9, cd: 26 }, musha: { hp: 13, atk: 0.3, reach: 66, sp: 1.35, cd: 46 },
    rei: { hp: 8, atk: 0.15, reach: 190, sp: 1.15, rg: 6, cd: 70 }, kyo: { hp: 30, atk: 0.3, reach: 74, sp: 0.9, cd: 60 } };   /* rei 靈、kyo 巨：地方妖怪兵專用 */
  const BODY = { 輕身: 0.9, 標準: 1, 重甲: 1.15, 巨軀: 1.3, 神格: 1.4 };
  const MAT = ['fence', 'stockade', 'earth', 'stone', 'bastion'];
  BT.UT = UT; BT.BODY = BODY; BT.MAT = MAT;
  const MN = () => TK.D.N.mil, SG = () => MN().siege, HB = n => TK.D.HB[n];
  let rs = 1; const rnd = () => { rs = (rs * 1103515245 + 12345) & 0x7fffffff; return rs / 0x7fffffff; };
  const cl = G.FN.clamp;
  /* 斜放牆：這道牆在高度 y 的 x（遠端在左上、近端在右下：每往遠 100 往左 38） */
  const LX = (L, y) => L.x + (y - L.yc) * SL;
  BT.LX = LX; BT.SL = SL;

  function unitsOf(side) { if (side.u && side.u.length) return side.u.map(u => ({ n: u.n, k: u.k, left: u.c, w: u.w }));
    const ks = Object.keys(side.tr).filter(k => side.tr[k] > 0).sort((a, b) => side.tr[b] - side.tr[a]), H = (side.H || []).slice();
    return ks.map((k, i) => ({ n: H[i] || '', k, left: side.tr[k] })); }
  function sideK(side, isDef, b, walls) { const m = MN(); let k = side.k || 1;
    if (isDef && side.def && !walls) k *= Math.sqrt(m.defMult[side.def - 1]) * (b.site && TK.S.X[b.site].city ? m.cityWall : 1);
    if (!side.f) k *= TK.wildK(); return k; }
  /* 城防倍率：同一級裡依經驗往下一級靠近 */
  function defMult(x) { const m = MN(), L = m.defMult, lv = cl(x.def.lv, 1, L.length), a = L[lv - 1], b = L[Math.min(L.length - 1, lv)]; return a + (b - a) * cl((x.def.xp || 0) / m.defNeed, 0, 1); }
  /* r3.826：據點的戰場範圍：有 bf 用 bf；沒有就照該場景的可走範圍算（上下各內縮 8%）。本傳城鎮（hub、俯視圖）不能用＝null */
  TK.siteBf = function (sid) { const s = TK.D.S[sid] || {}, d = s.sc && G.D && G.D.scenes && G.D.scenes[s.sc]; if (!d || d.hub || /^hub_/.test(s.sc)) return null; if (s.bf) return s.bf;
    const W = d.w || 1672, Hh = d.h || 941, P = (d.outer || []).filter(q => Array.isArray(q) && q.length === 2); if (P.length < 3) return null;
    let y0 = 1e9, y1 = -1e9; for (const q of P) { y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); } if (!(y1 - y0 > 120)) return null; const m = (y1 - y0) * 0.08;
    return (s.bf = [Math.round(W * 0.04), Math.round(y0 + m), Math.round(W * 0.96), Math.round(y1 - m), W, Hh]); };
  BT.field = function (b) { const sid = b.site || TK.D.RS[b.r][0], s = TK.D.S[sid] || {}, x = b.site && TK.S.X[b.site];
    if (b.k === 'siege' && x && x.city) { const T = TK.D.N.terr || {}; return { big: 1, sc: 'battle_' + (T[b.r] || 'plain'), bf: [0, 0, 3000, 1200, 3000, 1200], x0: 40, x1: 2960, y0: 640, y1: 1170, vy0: 500, vy1: 1200 }; }
    { const d = s.sc && G.D && G.D.scenes && G.D.scenes[s.sc]; TK.siteBf(sid); if (b.k !== 'siege' && (!d || !s.bf || d.hub || /^hub_/.test(s.sc))) { const T = TK.D.N.terr || {}; return { big: 1, sc: 'battle_' + (T[b.r] || 'plain'), bf: [0, 0, 3000, 1200, 3000, 1200], x0: 40, x1: 2960, y0: 640, y1: 1170, vy0: 500, vy1: 1200 }; } }   /* 野戰：據點沒有戰場圖、或是城鎮（本傳城鎮、安全區）＝用這一區地形的大戰場圖 */
    const bf = s.bf || [140, 560, 1532, 860, 1672, 941];
    const W = bf[2] - bf[0], Hh = b.k === 'siege' ? bf[3] - bf[1] - 20 : Math.min(bf[3] - bf[1], W * 0.3), cy = (bf[1] + bf[3]) / 2;   /* 小合戰：用整個可走範圍，牆從最上接到最下，只能走城門 */
    return { sc: s.bf ? s.sc : 'WAR_MOMIJI', bf, x0: bf[0], x1: bf[2], y0: cy - Hh / 2, y1: cy + Hh / 2 }; };
  BT.start = function (p) { const b = TK.battleOf(p); if (!b) return null; rs = (TK.S.t * 7919 + (p.a || p.A || 1)) | 0 || 1;
    const F = BT.field(b), walls = b.k === 'siege', S = BT.b = { p, info: b, F, t: 0, men: [], gen: [], teams: [], shots: [], done: null, side: [], fx: [] };
    S.tmax = (walls ? (F.big ? SG().tBig : SG().tSmall) : 180) * 60;
    S.tv = [b.A, b.B].map(sd => TK.sideTV ? TK.sideTV(sd.f, sd.H || (sd.u || []).map(u => u.n)) : TK.tvAll ? TK.tvAll(sd.f) : {});   /* 研發＋在場武將的效果（412） */ S.ter = (TK.D.N.terr || {})[b.r] || 'plain';   /* 同隊武將關係 */ [b.A, b.B].forEach((sd, i) => { const L = (sd.H || (sd.u || []).map(u => u.n) || []).filter(Boolean), v = TK.hrelArmyK ? TK.hrelArmyK(L) : 0; if (v) S.tv[i] = Object.assign({}, S.tv[i], { allAtk: ((S.tv[i] || {}).allAtk || 0) + v }); });   /* 夜之王（德古拉）：在場就全軍吸血 */ [b.A, b.B].forEach((sd, i) => { const v = (sd.H || (sd.u || []).map(u => u.n) || []).reduce((t, n) => t + (TK.hv ? TK.hv(n, 'night', 'x') : 0), 0); if (v) S.tv[i] = Object.assign({}, S.tv[i], { steal: ((S.tv[i] || {}).steal || 0) + v }); });   /* 研發效果、地形 */
    if (walls) buildSiege(S, b, TK.S.A.find(a => a.id === p.a));
    { const arm = id => TK.S.A.find(a => a.id === id); const aA = arm(p.a || p.A), aB = p.B ? arm(p.B) : null; S.wiK = [b.A.f ? wiPick(b.A.f, aA && aA.wi) : [], b.B.f ? wiPick(b.B.f, aB && aB.wi) : []]; }   /* 帶進來的道具種類 */
    [['A', b.A, false], ['B', b.B, walls]].forEach(([id, sd, isDef], si) => {
      const U = unitsOf(sd), k = sideK(sd, isDef, b, walls);
      (S.stance = S.stance || ['safe', 'safe']); if (!S.spK) { const xs = b.site && TK.S.X[b.site]; S.spK = [1, xs && xs.city && (xs.b || []).some(q => q && q.k === 'jinja' && q.t) ? 1.5 : 1]; }   /* 有神社的城守城：靈力 ×1.5 */ S.sp = S.sp || [0, 1].map(i => { const f2 = [b.A, b.B][i].f, fs2 = f2 && TK.S.F[f2], sb2 = fs2 && fs2.spB && fs2.spB.u >= TK.S.t ? fs2.spB.v : 0; if (sb2) delete fs2.spB; return (YK().sp.start + TVs(S, i, 'spStart') + sb2) * S.spK[i]; });   /* 城內事件「妖怪作亂」留下的靈氣 */
      const fe = sd.f && TK.S.F[sd.f] && TK.S.F[sd.f].feast ? 1 + TVs(S, si, 'feast') : 1;   /* 鬼宴：上一場打贏 */
      S.side[si] = { id, f: sd.f, U, lv: sd.f ? TK.S.F[sd.f].lv : null, k: k * fe, freeze: b.amb && b.amb !== id ? Math.round(180 * (1 + TVs(S, 1 - si, 'ambT')) + TVs(S, 1 - si, 'ambAdd')) : 0, t0: U.reduce((a, u) => a + u.left, 0), rr: 0, nt: 0, spCd: 0 };
      U.forEach((u, i) => { if (!u.n) return; const h = HB(u.n), hs = TK.hs ? TK.hs(u.n) : h.s, hx = TK.hU ? TK.hU(u.n) : {}; u.lead = hs[0]; u.hx = hx; const y = F.y0 + (F.y1 - F.y0) * (i + 0.5) / Math.max(1, U.length);
        const g = { gen: 1, side: si, n: u.n, unit: u, x: si ? (S.sg ? LX(S.sg.front(), y) + 80 + rnd() * 120 : F.x1 - 30) : F.x0 + 30, y, face: si ? -1 : 1, st: 'walk', t: 0, cd: 20, reach: 70, sp: 1.3, j: i, mv: 1 };
        g.max = g.hp = 100 * (BODY[h.b] || 1) * (1 + u.lead * 0.005) * 3 * k * fe * (MN().genHp || 1); g.dmg = (hs[1] + (hx.str || 0)) * 0.4 * k * fe * 46 / 60 * (1 + (hx.genAtk || 0)); g.hx = hx; g.w = u.w;   /* 鬼腕、荒神：武力；豪傑：攻擊；w＝蒼真的武器 */
        const V = S.tv[si], ter = S.ter; g.sp *= 1 + (V.spd || 0); g.dmg *= 1 + (ter === 'river' || ter === 'harbor' ? V.waterAtk || 0 : 0) + (ter === 'forest' || ter === 'snow' ? V.mtAtk || 0 : 0); S.gen.push(g); }); });
    if (!walls) for (let si = 0; si < 2; si++) { const pn = TVs(S, si, 'pin') * 60; if (pn) S.side[1 - si].freeze = Math.max(S.side[1 - si].freeze, pn); }   /* 蛛網：野戰開場敵軍定身 */
    if (b.k === 'exp' && TK.EXP) TK.EXP.init(S);   /* 422：探索分波 */
    for (let i = 0; i < 12; i++) { spawn(S, 0); spawn(S, 1); }
    for (let si = 0; si < 2; si++) for (let i = 0; i < TVs(S, si, 'shikiSum'); i++) ykFree(S, si, 'doma_ritualist');   /* 陰陽術：開戰召喚式神 */
    if (S.sg) { for (const e of S.sg.eng) { const E = SG().eng[e.k]; engLv(S, e); e.max = e.hp = E.hp * (1 + 0.3 * (e.lv - 1)) * (e.br ? 1.2 : 1) * S.side[0].k * (e.r0 || 1); if (e.r0) e.max = e.hp / e.r0; } for (const b of S.sg.B) if (b.r0) b.hp = b.max * b.r0; }
    return S; };

  const wallN = (x, lv) => { const C = SG(); return (C.linesHm || C.lines)[(C.linesHm ? Math.max(1, Math.min(5, x.hm || 1)) : lv) - 1]; };   /* 城牆道數：建場與戰前預覽共用（看本丸 Lv） */
  /* ---------- 攻城：牆、門、設施、本陣、器具 ---------- */
  function buildSiege(S, b, army) { const F = S.F, x = TK.S.X[b.site], C = SG(), lv = cl(x.def.lv, 1, 5), mult = defMult(x), cy = (F.y0 + F.y1) / 2;
    const sg = S.sg = { gw: F.big ? 60 : 50, gs: F.big ? 0.58 : 0.45, lines: [], B: [], eng: [], sty: TK.MAP && TK.MAP.rsty ? TK.MAP.rsty(b.r) : 'jp', tier: lv, mat: MAT[lv - 1], mult };
    /* 牆段：g＝城門（兩側各寬 gw）、t＝凸出段（往攻方凸出 TW，生命 ×1.5）；hl／hr＝左（攻方）／右（守方）側的厚度 */
    const wb = 1 + TVs(S, 1, 'wallK') + TVs(S, 1, 'kiwall') + TVs(S, 1, 'wallDef') + (x.o ? TK.polV(x.o, 'joka') : 0)   /* 政策 城郭普請 */, wh = C.wallHp * Math.sqrt(mult) * wb,   /* 牆的生命隨城防長得慢一點（器具才不會打太久），擋人靠防禦 */ WD = C.wallArm || [0, 0, 0, 0, 0], mkP = (L, g, top, bot, t) => { const hp = wh * (L.hk || 1) * (g ? C.gateK * (1 + TVs(S, 1, 'gate')) : t ? 1.5 : 1), yc = (top + bot) / 2, hw = g ? sg.gw : HW;
      L.P.push({ str: 1, pc: 1, L, g, t: t ? 1 : 0, hw, hl: hw + (t ? TW : 0), hr: hw, top, bot, yc, x: LX(L, yc) - (t ? TW / 2 : 0), y: bot, hp, max: hp, side: 1, lad: null, def: Math.round(WD[Math.max(0, Math.min(4, (L.tier || lv) - 1))] * wb * (g ? 1 + TVs(S, 1, 'gate') : 1)) }); };   /* def＝防禦：只擋人的攻擊，器具不管（432 SGM.hit）；加成跟生命同一批 */
    let xs, bx, by;
    if (F.big) { xs = [2100, 1500, 900].slice(0, wallN(x, lv)).reverse(); bx = 2720; by = 905; }   /* 420 連動：牆數看本丸 Lv（城內幾道牆，合戰就幾道） */
    else { const W = F.x1 - F.x0; xs = [F.x0 + W * 0.6]; bx = F.x0 + W * 0.9; by = cy; }
    for (const wx of xs) { const li = sg.lines.length, L = { x: wx, yc: F.big ? 862 : cy, P: [], i: li, tier: Math.min(5, lv + li), hk: Math.pow((TK.D.N.city && TK.D.N.city.wallHpK) || 1.25, li) };   /* 最外道＝城防 Lv，往內每道＋1 階、生命 ×1.25 */   /* 城門兩旁各一個凸出段 */
      if (F.big) { mkP(L, 0, 460, 620); mkP(L, 0, 620, 780, 1); mkP(L, 1, 780, 944); mkP(L, 0, 944, 1104, 1); mkP(L, 0, 1104, 1264); }
      else { const [ya, yb] = spanAt(F, wx, cy); L.ya = ya; L.yb = yb;   /* 牆從地圖可走範圍的最上緣接到最下緣（畫面上把場地切開） */
        const gt = cy - 82, gb = cy + 82, up = [], dn = []; for (let t = gt; t > Math.min(F.y0 - 40, ya); t -= 160) up.unshift([t - 160, t]); for (let t = gb; t < Math.max(F.y1 + 40, yb); t += 160) dn.push([t, t + 160]);
        up.forEach(([a, c], i) => mkP(L, 0, a, c, up.length >= 2 && i === up.length - 1)); mkP(L, 1, gt, gb); dn.forEach(([a, c], i) => mkP(L, 0, a, c, dn.length >= 2 && i === 0)); }   /* 那一側只有一段時不做凸出段（留直段給雲梯） */
      sg.lines.push(L); }
    if (x.wall) sg.lines.forEach((L, i) => { const W = x.wall[i]; if (W && W.length === L.P.length) L.P.forEach((p, j) => { p.hp = p.max * cl(W[j], 0, 1); }); });   /* 上一仗的牆傷（每回合修回 wallFix） */
    const lastL = sg.lines[sg.lines.length - 1], last = xs[xs.length - 1], at = (dx, y) => [LX(lastL, y) + dx, y];
    sg.front = () => sg.lines.find(L => L.P.every(p => p.hp > 0)) || sg.lines[sg.lines.length - 1];
    sg.base = { cap: 1, x: bx, y: by, hp: 1, side: 1, n: 0, need: C.capSec * 60 * (1 + TVs(S, 1, 'capNeed')), r: C.capR };
    const mkB = (k, x, y, o) => { const v = TVs(S, 1, 'bl_' + k), lv = o ? Math.max(1, Math.min(1 + Math.min(2, v), o.lv)) : 1 + Math.min(2, v), br = v >= 3 && lv >= 3 ? 1.2 : 1, pw = (1 + 0.25 * (lv - 1)) * br * (1 + TVs(S, 1, 'bldPw')), hp = (C.bHp[k] || 500) * mult * (1 + 0.3 * (lv - 1)) * br * (k === 'camp' || k === 'depot' ? 1 : 1 + TVs(S, 1, 'bldHp')); y = cl(y, F.y0 + 16, F.y1 - 16);   /* 柵壘、櫓術、陣營、火計：設施 Lv2–3（生命 +30%、效果 +25%／級）；英靈殿：設施耐久 */
      sg.B.push({ str: 1, bld: 1, k, x, y, hp, max: hp, lv, pw, side: 1, cd: 30 + Math.floor(rnd() * 60), solid: k === 'fence' ? 34 : 0, dfi: o ? o.i : undefined, r0: o && o.r < 1 ? o.r : undefined }); };   /* o＝城防設施格（427）：照蓋的等級、記住是哪一格、上一仗的耐久 */
    /* 設施格：牆後到本陣之間；擋路類（柵、逆茂木、撒菱、油壺）放在城門正後方 */
    const DR = x.city && TK.DFX ? TK.DFX.ready(b.site) : null, n = C.slots[lv - 1], ks = DR ? DR.map(o => o.q.k) : C.defPri.filter(k => C.defLv[k] <= lv).slice(0, n), path = ['fence', 'abatis', 'caltrop', 'oil'];   /* 城：照城防設施格（427）；村莊、資源地：依城防等級自動擺 */
    const dO = i => DR ? { lv: DR[i].q.lv, r: DR[i].q.r, i: DR[i].i } : undefined;
    const gy = F.big ? 862 : cy, d = bx - last, P1 = [], P2 = [];
    if (F.big) { P1.push(at(110, gy), at(230, gy - 60), at(230, gy + 70)); P2.push(at(170, 690), at(170, 1080), at(340, 760), at(340, 1010)); }
    else { const h = F.y1 - F.y0; P1.push(at(d * 0.3, gy), at(d * 0.55, gy + h * 0.12)); P2.push(at(d * 0.45, gy - h * 0.3), at(d * 0.45, gy + h * 0.32), at(d * 0.7, gy - h * 0.2)); }
    const TP = lastL.P.filter(p => p.t && p.bot > F.y0 + 40 && p.top < F.y1 - 40);   /* 炮台：優先擺在最裡面那道牆的凸出段上（凸出段被打破，炮台也跟著毀）；物見櫓放牆內地面 */
    ks.forEach((k, ki) => { if (k === 'cannon' && TP.length) { const p = TP.pop();   /* 近端的凸出段：遠端的會被城門樓擋住 */ const ty = cl(p.yc, F.y0 + 16, F.y1 - 16); mkB(k, LX(lastL, ty) - TW / 2, ty, dO(ki)); sg.B[sg.B.length - 1].onP = p; return; }
      const q = (path.includes(k) ? P1 : P2).shift() || P2.shift() || P1.shift() || (() => { const y2 = F.y0 + 40 + (ki % 5) * (F.y1 - F.y0 - 80) / 4; return at((F.big ? 300 : 90) + (ki % 2) * 60, y2); })(); mkB(k, q[0], q[1], dO(ki)); });   /* 格數多時，多出來的排在最內側牆後 */
    if (F.big) { mkB('camp', 2560, 720); mkB('depot', 2560, 1090); }
    engOf(army, S).forEach((k, i) => sg.eng.push({ str: 1, eng: 1, k, lv: 1, side: 0, x: F.x0 - 80 - i * 90, y: cy + (i ? 70 : -70), face: 1, st: 'walk', t: 0, cd: 0, mv: 1, use: 0 }));
    sg.mkB = mkB; sg.lastL = lastL;
    for (const q of x.bx || []) { const b = placeB(S, q.k); if (b) { b.buy = 1; b.r0 = cl(q.r, 0.1, 1); } }   /* 上一仗買來、還留著的設施（耐久照存的比例，開戰時套） */
    (army && army.eng || []).forEach((q, i) => { sg.eng.push({ str: 1, eng: 1, k: q.k, lv: 1, side: 0, x: F.x0 - 120 - i * 80, y: cy + ((i % 2) ? 120 : -120), face: 1, st: 'walk', t: 0, cd: 0, mv: 1, use: 0, buy: 1, r0: cl(q.r, 0.1, 1) }); });   /* 跟著部隊的器具 */
    if (army) army.eng = [];
    return sg; }
  /* 據點地圖在 x 這條直線上的可走範圍（場景外框多邊形，取包住 cy 的那一段）；沒有資料就用戰場範圍 */
  function spanAt(F, x, cy) { const sc = G.D && G.D.scenes && G.D.scenes[F.sc], P = sc && (sc.outer || []).filter(q => Array.isArray(q) && q.length === 2); if (!P || P.length < 3) return [F.y0, F.y1];
    const Y = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if ((a[0] - x) * (b[0] - x) > 0 || a[0] === b[0]) continue; Y.push(a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])); }
    Y.sort((p, q) => p - q); for (let i = 0; i + 1 < Y.length; i += 2) if (Y[i] <= cy && cy <= Y[i + 1]) return [Math.min(Y[i], F.y0), Math.max(Y[i + 1], F.y1)];
    return [F.y0, F.y1]; }
  /* 攻城器具：照出發城的工坊等級，每場最多 2 件 */
  const koboOf = army => { if (army && army.kb !== undefined) return army.kb; const fx = army && TK.S.X[army.from]; return fx && fx.city ? Math.max(0, ...(fx.b || []).filter(q => q && q.k === 'kobo').map(q => q.lv)) : 0; };
  function engOf(army, S) { const K = SG().engKobo, kb = Math.min(3, koboOf(army)), L = []; for (let i = kb; i >= 1; i--) for (const k of K[i] || []) if (!L.includes(k)) L.push(k);   /* 本級優先，再補低級的 */
    return L.slice(0, 2 + (S ? TVs(S, 0, 'engN') : 0)); }   /* 攻城大全：3 件 */
  BT.koboLv = from => koboOf({ from });
  BT.engPrev = from => { if (!SG() || !SG().engKobo) return []; const L = engOf({ from }, null), E = SG().eng || {}; return L.map(k => (E[k] || {}).n || k); };   /* r3.825（S-18）：編成時預覽會帶的器具 */
  /* 器具等級（雲梯改良等，Lv1–3；研到 Lv3＝分支強化 ×1.2）；epw＝傷害、回復倍率 */
  function engLv(S, e) { const v = TVs(S, 0, 'el_' + e.k); e.lv = 1 + Math.min(2, v); e.br = v >= 3 ? 1 : 0; return e; }
  const epw = e => (1 + 0.25 * ((e.lv || 1) - 1)) * (e.br ? 1.2 : 1) * (1 + ((BT.b && BT.b.tv && BT.b.tv[0].engDmg) || 0));   /* 器械、機關兇獸 */
  /* 合戰內買攻城器具（411 軍令「購器」）：攻方出征城的工坊決定可買種類與次數；新器具從攻方起點出發 */
  /* 守方設施放在最內側牆後的空位 */
  function placeB(S, k) { const sg = S.sg, F = S.F, L = sg.lastL; if (!L || !sg.mkB) return null;
    for (let i = 0; i < 24; i++) { const y = F.y0 + 30 + rnd() * (F.y1 - F.y0 - 60), x = LX(L, y) + (F.big ? 140 + rnd() * 260 : 70 + rnd() * 120);
      if (sg.B.every(b => Math.hypot(b.x - x, (b.y - y) * 1.4) > 70) && Math.abs(x - sg.base.x) + Math.abs(y - sg.base.y) > 160) { sg.mkB(k, x, y); return sg.B[sg.B.length - 1]; } }
    return null; }
  BT.dbuyInfo = function (S) { const C = SG(), x = TK.S.X[S.info.site], lv = x ? x.def.lv : 1, f = S.side[1].f;
    return { ks: Object.keys(C.bldCost || {}), max: (C.defBuyMax || [3, 10])[lv >= 3 ? 1 : 0], n: S.sg.dbuyN || 0, cd: S.sg.dbuyCd || 0, gold: f && TK.S.F[f] ? TK.S.F[f].res.gold : 0, price: k => Math.round((C.bldCost || {})[k] * (C.buyK || 2)), name: k => ({ tower: '物見櫓', abatis: '拒馬', bamboo: '竹束', cannon: '大砲' })[k] }; };
  BT.buyBld = function (S, k) { const sg = S.sg; if (!sg || S.done) return '不是攻城戰'; const I = BT.dbuyInfo(S), C = SG(), f = S.side[1].f;
    if (!I.ks.includes(k)) return '不能買'; if (I.n >= I.max) return '這一戰最多買 ' + I.max + ' 次'; if (I.cd > 0) return '冷卻中'; const pr = I.price(k); if (!f || I.gold < pr) return '金不足（需 ' + pr + '）';
    const b = placeB(S, k); if (!b) return '牆後沒有空位'; b.buy = 1; TK.S.F[f].res.gold -= pr; sg.dbuyN = I.n + 1; sg.dbuyCd = (C.buySec || 20) * 60; S.fx.push({ k: 'heal', x: b.x, y: b.y, t: 0, txt: '購入' + I.name(k) }); return null; };
  /* 攻城方買器具：只能用這支部隊帶來的軍資金（舊存檔、測試戰沒帶的照舊用金庫）；每帶 500 金多買一次 */
  const purse = S => { const a = TK.S.A.find(q => q.id === (S.p && S.p.a)); return a && a.g !== undefined ? a : null; }, buyPlus = a => { const L = TK.LOAD ? TK.LOAD() : { per: 500, max: 6 }; return a ? Math.min(L.max, Math.floor((a.g0 || 0) / L.per)) : 0; };
  BT.purse = purse;
  BT.buyInfo = function (S) { const pw = purse(S); const C = SG(), kb = koboOf(TK.S.A.find(a => a.id === (S.p && S.p.a))), ks = kb > 0 ? Object.keys(C.engCost || {}).filter(k => k !== 'cannon' || kb >= (C.cannonKobo || 3)) : (C.buyNoKobo || ['ladder', 'ram']), f = S.side[0].f;
    return { ks, max: (C.buyMax || [3, 10])[kb > 0 ? 1 : 0] + TVs(S, 0, 'buyAdd') + buyPlus(pw), n: S.sg.buyN || 0, cd: S.sg.buyCd || 0, gold: pw ? pw.g : f && TK.S.F[f] ? TK.S.F[f].res.gold : 0, price: k => Math.round((C.engCost || {})[k] * (C.buyK || 2) * (1 - TVs(S, 0, 'engCost'))), name: k => C.eng[k].n }; };
  BT.buyEng = function (S, k) { const sg = S.sg; if (!sg || S.done) return '不是攻城戰'; const I = BT.buyInfo(S), C = SG(), F = S.F, f = S.side[0].f;
    if (!I.ks.includes(k)) return '出征城沒有工坊，只能買' + I.ks.map(I.name).join('、'); if (I.n >= I.max) return '這一戰最多買 ' + I.max + ' 次'; if (I.cd > 0) return '冷卻中';
    const pr = I.price(k), pw = purse(S); if (!f || I.gold < pr) return (pw ? '軍資金不足（需 ' : '金不足（需 ') + pr + '）'; if (pw) pw.g -= pr; else TK.S.F[f].res.gold -= pr; sg.buyN = I.n + 1; sg.buyCd = Math.round((C.buySec || 20) * 60 * (1 - TVs(S, 0, 'buyCd')));
    const E = C.eng[k], y = cl((F.y0 + F.y1) / 2 + (rnd() - 0.5) * (F.y1 - F.y0) * 0.6, F.y0 + 20, F.y1 - 20), e = engLv(S, { str: 1, eng: 1, k, lv: 1, side: 0, x: F.x0 - 80, y, face: 1, st: 'walk', t: 0, cd: 0, mv: 1, use: 0 });
    e.max = e.hp = E.hp * (1 + 0.3 * (e.lv - 1)) * (e.br ? 1.2 : 1) * S.side[0].k; e.buy = 1; sg.eng.push(e); S.fx.push({ k: 'heal', x: e.x + 60, y, t: 0, txt: '購入' + E.n }); return null; };
  /* 424：援兵帶來的器具（免費） */
  BT.addEng = function (S, k) { const sg = S.sg, F = S.F, C = SG(), E = C.eng[k]; if (!sg || !E) return; const y = cl((F.y0 + F.y1) / 2 + (rnd() - 0.5) * (F.y1 - F.y0) * 0.6, F.y0 + 20, F.y1 - 20), e = engLv(S, { str: 1, eng: 1, k, lv: 1, side: 0, x: F.x0 - 80, y, face: 1, st: 'walk', t: 0, cd: 0, mv: 1, use: 0 });
    e.max = e.hp = E.hp * (1 + 0.3 * (e.lv - 1)) * (e.br ? 1.2 : 1) * S.side[0].k; sg.eng.push(e); S.fx.push({ k: 'heal', x: e.x + 60, y, t: 0, txt: E.n }); };
  /* 開戰面板用：城牆道數、牆種、設施數、器具 */
  const MATN = ['木柵', '木寨', '夯土', '石牆', '石垣'];
  BT.preview = function (pe) { const b = TK.battleOf(pe); if (!b || b.k !== 'siege') return null; const x = TK.S.X[b.site], C = SG(), lv = cl(x.def.lv, 1, 5), big = !!x.city;
    return { lines: big ? wallN(x, lv) : 1, mat: MATN[lv - 1], bld: (big && TK.DFX ? TK.DFX.ready(b.site).length : C.defPri.filter(k => C.defLv[k] <= lv).slice(0, C.slots[lv - 1]).length) + (big ? 2 : 0), eng: engOf(TK.S.A.find(a => a.id === pe.a), { tv: [TK.tvAll(b.A.f)] }).concat(((TK.S.A.find(a => a.id === pe.a) || {}).eng || []).map(q => q.k)).filter(k => C.eng[k]).map(k => C.eng[k].n),   /* 工坊做的＋上一戰留下、跟著部隊走的 */ dmg: x.wall ? Math.round((1 - x.wall.flat().reduce((q, v) => q + v, 0) / Math.max(1, x.wall.flat().length)) * 100) : 0 }; };   /* dmg＝牆傷 % */
  const pieceAt = (L, y) => L.P.find(p => y >= p.top && y < p.bot) || null;
  /* 能不能通過這一段：破口兩邊都能過；雲梯讓攻方過；守方可以走自己城裡的城門（最外面那道除外，不出城） */
  const passable = (p, u) => p.hp <= 0 || (u.side === 0 && p.lad && p.lad.hp > 0 && p.lad.st === 'set' && p.lad.use > 0) || (u.side === 1 && p.g && p.L.i > 0);
  /* 從 x0 往 x1 走，第一道擋在中間的牆 */
  /* 從 x0 往 x1 走，第一道擋在中間的牆（目標點落在牆身裡也算被擋；自己站在牆身裡＝正在穿過破口，不算） */
  function firstLine(S, x0, x1, y) { let best = null, bd = 1e9; for (const L of S.sg.lines) { const X = LX(L, y), p = pieceAt(L, y), hl = p && p.hp > 0 ? p.hl : HW, hr = p && p.hp > 0 ? p.hr : HW;
      const s0 = x0 <= X - hl ? -1 : x0 >= X + hr ? 1 : 0, s1 = x1 < X ? -1 : 1; if (!s0 || s0 === s1) continue; const d = Math.abs(X - x0); if (d < bd) { bd = d; best = L; } } return best; }
  /* 走向 (tx,ty)：中間有牆 → 經過最近的破口；整道沒破口 → null */
  function via(S, u, tx, ty) { if (!S.sg) return [tx, ty]; const L = firstLine(S, u.x, tx, u.y); if (!L) return [tx, ty];
    const F = S.F, dir = Math.sign(tx - u.x) || 1; let best = null, bd = 1e9; for (const p of L.P) if (passable(p, u)) { const lo = Math.max(p.top + 14, F.y0), hi = Math.min(p.bot - 14, F.y1); if (lo > hi) continue; const y = cl(u.y, lo, hi), d = Math.abs(y - u.y); if (d < bd) { bd = d; best = y; } }
    if (best === null) return null; const X = LX(L, best), p = pieceAt(L, best), ext = p && p.hp > 0 ? (dir > 0 ? p.hl : p.hr) : HW;
    return Math.abs(u.x - LX(L, u.y)) < 60 + ext && Math.abs(u.y - best) < 10 ? [X + dir * (90 + ext), best] : [X - dir * (40 + ext), best]; }
  function pieceOf(S, u, L) { const cnt = new Map(); for (const o of S.men) if (o.side === u.side && o.tg && o.tg.pc) cnt.set(o.tg, (cnt.get(o.tg) || 0) + 1);
    let best = null, bd = 1e9; for (const p of L.P) { const lo = Math.max(p.top, S.F.y0), hi = Math.min(p.bot, S.F.y1); if (p.hp <= 0 || lo > hi) continue; const y = cl(u.y, lo, hi), d = Math.abs(y - u.y) + 40 * (cnt.get(p) || 0); if (d < bd) { bd = d; best = p; } } return best; }
  const nearB = (S, k, u, r) => S.sg && S.sg.B.some(b => b.k === k && b.hp > 0 && Math.hypot(b.x - u.x, (b.y - u.y) * 1.4) < r);
  BT.bldLeft = () => { const S = BT.b; return S && S.sg ? S.sg.B.filter(b => b.hp > 0).length : 0; };

  function spawn(S, si) { const sd = S.side[si], F = S.F, live = S.teams.filter(T => T.side === si && !T.yk && T.men.some(m => m.hp > 0)).length; if (live >= maxF(S, si)) return false;
    const L = sd.U.filter(u => u.left > 0); if (!L.length) return false;
    const sg = S.sg, camp = sg && si === 1 && sg.B.find(b => b.k === 'camp'), first = S.t === 0;
    if (sg && si === 1 && !first && F.big && !(camp && camp.hp > 0)) { if (sd.spCd > 0) return false; sd.spCd = Math.round(300 * (1 - TVs(S, si, 'spawnCut'))); }   /* 急援 */
    const u = L[sd.rr++ % L.length], T = UT[u.k], m = MN(), lvk = 1 + m.lvHp * ((sd.lv ? sd.lv[u.k] : 1) - 1), lk = 1 + (u.lead || 40) * m.leadK;
    u.left--; const hp = 100 * T.hp / 9 * lvk * sd.k / PER, dmg = 27 * T.atk / 0.16 * (T.rg === 2 ? 0.45 : 1) * lk * sd.k / PER * T.cd / 60;
    const team = { side: si, k: u.k, u, men: [], i: sd.nt++ }, y0 = F.y0 + 20 + rnd() * (F.y1 - F.y0 - 40);
    let bx = si ? F.x1 + 30 : F.x0 - 30;
    if (sg && si === 1) bx = first ? LX(sg.front(), y0) + 60 + rnd() * 160 : camp && camp.hp > 0 ? camp.x : F.x1 + 30;
    if (!sg && !first && S.ter === 'desert' && (u.k === 'musha' || u.k === 'nin') && rnd() < TVs(S, si, 'dune')) bx = si ? F.x0 + 80 : F.x1 - 80;   /* 遁地：繞到敵後 */
    for (let j = 0; j < PER; j++) { const man = { side: si, team, k: u.k, x: bx - (si ? -1 : 1) * j * 6, y: cl(y0 + (j - 1) * 34, F.y0, F.y1), hp, max: hp, dmg, reach: T.reach, sp: T.sp, rg: T.rg || 0, cdMax: T.cd,
      cd: 10 + Math.floor(rnd() * 30), face: si ? -1 : 1, st: 'walk', t: 0, j: j + team.i * PER, mv: 1, ph: rnd() * 800, spk: 0.85 + rnd() * 0.3, alpha: 1, hx: u.hx };   /* hx＝帶隊武將的本隊效果（412） */
      boost(S, si, man); team.men.push(man); S.men.push(man); }
    S.teams.push(team); return true; }
  /* ---------- 靈力與妖怪兵召喚（411 軍令「召喚」）：S.sp[側]＝靈力；擊倒、擊破、擊敗將領會加 ---------- */
  const YK = () => MN().yk || { cost: [30, 50, 90], lim: [99, 4, 2], hp: [1, 1.6, 3], atk: [1, 1.6, 2], sp: { start: 20, regen: 1, cap: 100, kill: 1, team: 3, gen: 15 } };
  const spAdd = (S, si, v) => { if (!S.sp) return; S.sp[si] = Math.min(YK().sp.cap + TVs(S, si, 'spCap'), S.sp[si] + v); };
  /* ---------- 研發效果（410）：S.tv[側]＝那一家已研科技的效果合計 ---------- */
  const TVs = (S, si, k) => (S.tv && S.tv[si] && S.tv[si][k]) || 0;
  BT.TVs = TVs;
  const maxF = (S, si) => Math.max(3, Math.round((MN().fieldCap + TVs(S, si, 'fieldCap')) / 5));   /* 場上部隊上限 30 隊（大軍編成到 50）→ 同時在場 6–10 支 */
  /* 新出場的兵：兵種攻擊、生命、攻速、移動，地形加成（水軍：河岸、海港；劫掠：山林、雪原） */
  function boost(S, si, u) { const V = (S.tv && S.tv[si]) || {}, k = u.k, ter = S.ter, wa = ter === 'river' || ter === 'harbor' ? V.waterAtk || 0 : 0, mt = ter === 'forest' || ter === 'snow' ? V.mtAtk || 0 : 0;
    const hx = u.hx || {}; u.dmg *= 1 + (V['atk_' + k] || 0) + wa + mt + (V.allAtk || 0) + (V.allAtkM || 0) + (hx['atk_' + k] || 0) + (hx.atkU || 0) + (u.yk ? V.ykAtk || 0 : 0); u.max *= 1 + (V['hp_' + k] || 0); u.sp *= 1 + (hx.spdU || 0); u.hp = u.max; u.sp *= 1 + (V.spd || 0); if (u.cdMax) u.cdMax = Math.round(u.cdMax * (1 - (V['aspd_' + k] || 0))); return u; }
  BT.ykCost = function (S, si, y) { const c = YK().cost[y.t - 1]; return Math.round(c * (1 - Math.min(0.6, TVs(S, si, 'ykCost'))) * (y.n && y.n.includes('鬼') ? 1 - TVs(S, si, 'oniCost') : 1)); };
  const ykDef = k => { for (const r in TK.D.YT) { const y = TK.D.YT[r].find(q => q.k === k); if (y) return y; } return null; };
  /* ---------- 戰前道具（numbers.warItem）：出陣選的種類（a.wi）／守方自動帶庫存最多的 2 種；用了才從勢力倉扣 ---------- */
  const WI = () => (TK.D.N.warItem || {}).list || {};
  BT.wiOf = (S, si) => { const f = S.side[si].f, inv = f && TK.S.F[f] ? TK.S.F[f].wi || {} : {}; return ((S.wiK || [])[si] || []).filter(k => WI()[k] && (inv[k] || 0) > 0).map(k => ({ k, n: inv[k], d: WI()[k], used: !!(S.wiU && S.wiU[si][k]) })); };
  BT.useItem = function (S, si, k) { const it = BT.wiOf(S, si).find(q => q.k === k); if (!it) return '沒有這個道具'; if (it.used) return '這一戰已經用過了'; const f = S.side[si].f, inv = TK.S.F[f].wi, d = it.d;
    inv[k]--; (S.wiU = S.wiU || [{}, {}])[si][k] = 1; const sb = (S.sb = S.sb || [{}, {}]), FR = 60, mine = S.men.concat(S.gen).filter(u => u.side === si && alive(u)), foes = S.men.concat(S.gen).filter(u => u.side !== si && alive(u));
    if (k === 'drum') sb[si].aspd = Math.max(sb[si].aspd || 0, d.s * FR); else if (k === 'sake') sb[si].iatk = d.s * FR; else if (k === 'armor') sb[si].idef = d.s * FR; else if (k === 'smoke') sb[1 - si].slow = d.s * FR;
    else if (k === 'pill') for (const u of mine) u.hp = Math.min(u.max, u.hp + u.max * 0.3);
    else if (k === 'powder' && foes.length) { let best = foes[0], bn = 0; for (const u of foes) { const nn = foes.filter(q => Math.hypot(q.x - u.x, q.y - u.y) < 120).length; if (nn > bn) { bn = nn; best = u; } } S.shots.push({ x: best.x - 400 * (si ? -1 : 1), y: best.y, tx: best.x, ty: best.y, t: 0, T: 36, k: 4, aoe: 130, tgt: { side: 1 - si, x: best.x, y: best.y, hp: 0 }, dmg: 120 }); }
    S.fx.push({ k: 'heal', txt: d.n, x: mine[0] ? mine[0].x : 0, y: mine[0] ? mine[0].y : 0, t: 0 }); if (G.UI && S.side[si].f === TK.S.pf) G.UI.toast(d.n + '：' + d.d); return null; };
  const wiPick = (f, want) => { const inv = (TK.S.F[f] && TK.S.F[f].wi) || {}; return (want && want.length ? want : Object.keys(inv).sort((a, b) => (inv[b] || 0) - (inv[a] || 0))).filter(k => (inv[k] || 0) > 0).slice(0, ((TK.D.N.warItem || {}).max || 2) + (TK.ZONE && TK.ZONE.ffn(f, 'enhance') ? 1 : 0)); };
  BT.wiPick = wiPick;
  BT.ykList = function (S, si) { const f = S.side[si].f; if (!f) return []; const out = [], seen = new Set();   /* 擁有的區（主城、沒城＝全部據點）的妖怪兵 */
    for (const r in TK.D.YT) if (TK.regOwner(r) === f) for (const y of TK.D.YT[r]) if (!seen.has(y.k)) { seen.add(y.k); out.push(Object.assign({ r }, y)); } return out; };
  BT.summon = function (S, si, y) { const C = YK(), t = y.t - 1, cost = BT.ykCost(S, si, y); if (S.done) return '戰鬥已結束';
    if ((S.sp[si] || 0) < cost) return '靈力不足（需 ' + cost + '）'; const n = (S.ykN = S.ykN || [{}, {}])[si]; if ((n[y.t] || 0) >= C.lim[t]) return '這一戰此等級最多 ' + C.lim[t] + ' 隊';
    S.sp[si] -= cost; n[y.t] = (n[y.t] || 0) + 1; ykTeam(S, si, y, 1); return null; };
  /* 免費出現的妖怪兵（研發：式神、英靈、食屍鬼、沙鬼、骷髏重組）；不算召喚次數 */
  function ykFree(S, si, k, hk) { const y = ykDef(k); if (y && !S.done) ykTeam(S, si, y, hk || 1); }
  function ykTeam(S, si, y, hk) { const C = YK(), t = y.t - 1, sd = S.side[si], F = S.F, T = UT[y.at] || UT.musha, m = MN(), hp = 100 * T.hp / 9 * sd.k / PER * C.hp[t] * hk, dmg = 27 * T.atk / 0.16 * (T.rg === 2 ? 0.45 : 1) * sd.k / PER * T.cd / 60 * C.atk[t];
    const team = { side: si, k: y.at, u: { n: '', k: y.at }, men: [], i: sd.nt++, yk: y.k }, y0 = F.y0 + 30 + rnd() * (F.y1 - F.y0 - 60), sg = S.sg;
    let bx = si ? F.x1 + 30 : F.x0 - 30; if (sg && si === 1) bx = sg.base.x - 60;
    const per = y.t === 3 ? 1 : PER;   /* 強大級一隻一隊 */
    for (let j = 0; j < per; j++) { const man = { side: si, team, k: y.at, yk: y.k, yt: y.t, x: bx - (si ? -1 : 1) * j * 6, y: cl(y0 + (j - 1) * 34, F.y0, F.y1), hp: hp * (per === 1 ? PER : 1), max: hp * (per === 1 ? PER : 1), dmg: dmg * (per === 1 ? PER : 1), reach: T.reach, sp: T.sp, rg: T.rg || 0, cdMax: T.cd,
      cd: 10, face: si ? -1 : 1, st: 'walk', t: 0, j: j + team.i * PER, mv: 1, ph: rnd() * 800, spk: 0.9 + rnd() * 0.2, alpha: 1 }; boost(S, si, man); team.men.push(man); S.men.push(man); }
    S.teams.push(team); S.fx.push({ k: 'sp', sp: 'b_seimei|fx_summon_arrival', x: bx + (si ? -40 : 40), y: y0, f: si ? -1 : 1, w: 160, t: 0, life: 70 }); return team; }
  function counter(a, b) { const m = MN(); if (!b || !m.beats[a] || !m.beats[b]) return 1; return m.beats[a].includes(b) ? m.counterUp : m.beats[b].includes(a) ? m.counterDown : 1; }
  const alive = e => e.hp > 0;
  function targetFor(S, u) { const CT = TK.CTRL, fo = CT && CT.focus(S, u); if (fo) return fo; const cnt = new Map(); for (const o of S.men.concat(S.gen)) if (o !== u && alive(o) && o.tg) cnt.set(o.tg, (cnt.get(o.tg) || 0) + 1);   /* 同一個敵人已經很多人在打 → 分散 */
    const sg = S.sg, foes = S.men.concat(S.gen, sg && u.side === 1 ? sg.eng : []);
    let best = null, bd = 1e9; for (const e of foes) { if (e.side === u.side || !alive(e)) continue; let d = Math.hypot(e.x - u.x, (e.y - u.y) * 1.4) + 40 * (cnt.get(e) || 0);
      if (sg && u.side === 1 && !u.rg) { const L = firstLine(S, u.x, e.x, u.y); if (L && Math.abs(e.x - LX(L, e.y)) > 50 + TW && !via(S, u, e.x, e.y)) { if (e.eng) continue; d += 300; } }   /* 守方近戰：牆外搆不到的先不管 */
      if (d < bd) { bd = d; best = e; } }
    if (!sg || u.side === 1) return best;
    const lure = sg.B.find(b => b.k === 'banner' && b.hp > 0 && Math.hypot(b.x - u.x, (b.y - u.y) * 1.4) < 320); if (lure) return lure;   /* 大旗：附近攻兵先打它 */
    if (best && bd < 450) return best;
    let bb = null, bbd = 1e9; for (const b of sg.B) { if (b.hp <= 0) continue; const d = Math.hypot(b.x - u.x, (b.y - u.y) * 1.4); if (d < bbd) { bbd = d; bb = b; } }
    if (bb) return best && bd + 200 < bbd ? best : bb;
    return sg.base; }
  /* 軍略的全軍狀態（411）：S.sb[side]＝{ atk, def, spd, aspd }＝剩餘格數 */
  const SB = (S, si, k) => S.sb && S.sb[si] && S.sb[si][k] > 0;
  /* 受傷：src＝出手的人（研發：減傷、破邪、背水、狂暴、吸血、麻痺、中毒；陣亡：替命、全滅後的英靈／沙鬼／骷髏重組、食屍鬼、凶煞回血） */
  function hurt(S, e, dmg, src) { if (e && e.side !== undefined && SB(S, e.side, 'def')) dmg *= 0.8; if (e && e.side !== undefined && SB(S, e.side, 'idef')) dmg *= 0.7;   /* 鐵甲符 */ if (e && e.eng && e.k === 'ram') dmg *= (SG().eng.ram.def || 1);   /* 衝車有頂棚：受傷減少 */ if (!alive(e) || e.inv > 0 || e.ud > 0) return;
    const es = e.side, ss = src && src.side !== undefined && src.side !== es ? src.side : -1, ex = e.hx || {}, sx = (src && src.hx) || {};
    if (es !== undefined && !e.str) { dmg *= 1 - TVs(S, es, 'def_' + e.k) - (ex['def_' + e.k] || 0) - (ex.defU || 0) - TVs(S, es, 'allDef');   /* 研發、方陣；盾術、胸甲；神諭之子 */
      if (S.sg && es === 1) dmg *= 1 - (ex.defSiege || 0) - TVs(S, 1, 'defSiegeM');   /* 鐵壁、東皇鐘 */
      if (e.hp < e.max * 0.3) dmg *= 1 - (ex.lowDef || 0);   /* 不屈 */
      if (e.gen) { dmg *= 1 - TVs(S, es, 'genDef') - (ex.genDefSelf || 0); if (S.gen.find(g => g.side === es) === e) dmg *= 1 - TVs(S, es, 'mainDef'); }   /* 雪之加護、赤糸威大鎧、守護 */
      if (e.yk) dmg *= 1 - TVs(S, es, 'ykDef');   /* 百鬼統領 */
      if (src && src.rg) { dmg *= 1 - TVs(S, es, 'rdef_' + e.k); if (S.ter === 'desert') dmg *= 1 - TVs(S, es, 'duneRng'); } }
    if (ss >= 0) { dmg *= 1 - TVs(S, es, 'foeAtk'); if (e.k === 'rei') dmg *= 1 + TVs(S, ss, 'vs_rei');
      if (e.str) dmg *= 1 + (sx.structDmg || 0) + (e.g ? sx.gateDmg || 0 : 0);   /* 突擊、盤古斧、雷神之鎚 */
      if (e.yk || (es !== undefined && !S.side[es].f)) dmg *= 1 + (sx.vsYk || 0); if (e.k === 'kyo') dmg *= 1 + (sx.vsKyo || 0);   /* 鬼切、童子切；格拉墨 */
      if (src.max) { dmg *= 1 + (1 - src.hp / src.max) * TVs(S, ss, 'rage'); if (!src.rg && src.hp < src.max * 0.2) dmg *= 1 + TVs(S, ss, 'berserk'); } }
    if (e.gen) e.ub = Math.min(100, (e.ub || 0) + 3); e.hp -= dmg; e.fl = 12;
    if (ss >= 0 && alive(src) && src.max) { const st = TVs(S, ss, 'steal'); if (st) src.hp = Math.min(src.max, src.hp + dmg * st); }
    if (ss >= 0 && !e.str && e.hp > 0) { if (!e.gen && rnd() < TVs(S, ss, 'stun') + (sx.stunU || 0)) e.frz = Math.max(e.frz || 0, 60); if (!e.gen && rnd() < (sx.stoneU || 0)) { e.frz = Math.max(e.frz || 0, 120); e.stone = 120; }   /* 麻痺；石化之瞳 */
      const pz = (src.rg ? TVs(S, ss, 'rangePsn') : TVs(S, ss, 'poison')) + (sx.burn || 0); if (pz) { e.psn = 300; e.psv = Math.max(e.psv || 0, pz); } }   /* 中毒、狐火燃燒 */
    if (e.gen && e.hp > 0 && e.hp < e.max * 0.5 && !e.gh && TVs(S, es, 'genHeal')) { e.gh = 1; e.hp = Math.min(e.max, e.hp + e.max * TVs(S, es, 'genHeal')); S.fx.push({ k: 'heal', x: e.x, y: e.y, t: 0 }); }
    if (e.hp <= 0 && e.gen && !e.rv && (TVs(S, es, 'revive') || ex.reviveG)) { e.rv = 1; e.hp = e.max * Math.max(TVs(S, es, 'revive'), ex.reviveG || 0); S.fx.push({ k: 'heal', x: e.x, y: e.y, t: 0, txt: '復活' }); return; }   /* 紙人替命、九命 */
    if (e.hp <= 0 && e.gen && ex.undying && !e.udd) { e.udd = 1; e.ud = ex.undying; e.hp = 1; return; }   /* 斷首猶戰：再戰 10 秒 */
    if (e.hp <= 0) { e.hp = 0; e.st = 'dead'; e.t = 0;
      if (es !== undefined && !e.str) { const o = 1 - es, V = YK().sp; spAdd(S, o, e.gen ? V.gen : V.kill);
        if (e.team && !e.team.wiped && e.team.men.every(q => q.hp <= 0)) { e.team.wiped = 1; spAdd(S, o, V.team); wiped(S, e.team, o); } }
      if (e.pc && e.lad) e.lad.st = 'dead'; }
    else if (!e.gen && !e.str && e.st !== 'atk' && rnd() < 0.25) { e.st = 'hurt'; e.t = 0; } }
  function wiped(S, T, o) { const si = T.side;
    const kh = TVs(S, o, 'killHeal'); if (kh) for (const u of S.men.concat(S.gen)) if (u.side === o && alive(u)) u.hp = Math.min(u.max, u.hp + u.max * kh);
    if (rnd() < TVs(S, o, 'ghoul')) ykFree(S, o, 'vp_ghoul');
    const kf = TVs(S, o, 'killFood'), fo = S.side[o].f; if (kf && fo && TK.S.F[fo]) TK.S.F[fo].res.food += kf;   /* 貪食 */
    if (T.yk && rnd() < TVs(S, o, 'tame')) ykFree(S, o, T.yk);   /* 煉妖壺：收服 */
    if (T.yk && /^skel/.test(T.yk) && !T.re && TVs(S, si, 'skelRe') && ykDef(T.yk)) { const n = ykTeam(S, si, ykDef(T.yk), TVs(S, si, 'skelRe')); if (n) n.re = 1; return; }
    if (T.yk) return;   /* 召喚出來的不再轉化 */
    if (rnd() < TVs(S, si, 'einher')) ykFree(S, si, 'gd_einherjar_sword'); else if (rnd() < TVs(S, si, 'sandRe')) ykFree(S, si, 'sz_shagui_blade'); else if (rnd() < TVs(S, si, 'skelRaise')) ykFree(S, si, 'skel'); }   /* 英靈、沙鬼、黃泉之主 */
  function hit(S, u, e) { const cu = u.gen ? 1 : counter(u.k, e.k); let dmg = u.dmg * (S.rev && S.rev[u.side] > 0 ? 1 / cu : cu) * (u.buf > 0 ? 1.25 : 1) * (SB(S, u.side, 'atk') ? 1.15 : 1) * (SB(S, u.side, 'iatk') ? 1.25 : 1);   /* 鬼神酒 */   /* buf：411 號令 */
    if (e.str && u.rg) dmg *= SG().structK; if (u.side === 1 && nearB(S, 'brazier', u, 200)) dmg *= 1.2;
    if (u.rg) S.shots.push({ x: u.x + u.face * 14, y: u.y, tx: e.x, ty: e.pc ? cl(u.y, e.top, e.bot) : e.y, t: 0, T: u.rg === 1 ? 26 : 10, k: u.rg, tgt: e, dmg, o: u, f: u.face });   /* o＝射手（414 依兵圖的發射點畫起點） */ else hurt(S, e, dmg, u); }
  function tryMove(S, u, dx, dy) { const F = S.F; let nx = cl(u.x + dx, F.x0 - 40, F.x1 + 40), ny = cl(u.y + dy, F.y0, F.y1);
    if (S.sg) { for (const L of S.sg.lines) { const p = pieceAt(L, ny); if (!p) continue; const X = LX(L, ny), hl = p.hp > 0 ? p.hl : HW, hr = p.hp > 0 ? p.hr : HW, s0 = Math.sign(u.x - X) || (u.side ? 1 : -1), s1 = Math.sign(nx - X);
        if ((nx <= X - hl || nx >= X + hr) && s0 === s1) continue;   /* 城門比牆厚、凸出段往攻方凸出：兩邊的人分開站，不疊在牆上 */
        if (!passable(p, u)) { if (!(u.climb && u.climb.p.L === L)) nx = s0 < 0 ? X - hl : X + hr; continue; }
        if (p.hp > 0 && p.lad && !u.climb) u.climb = p.lad; }
      const c = u.climb, cx = c && LX(c.p.L, ny); if (c && Math.abs(nx - cx) >= HW) { if (nx > cx && --c.use <= 0) c.st = 'dead'; u.climb = null; }   /* 雲梯：翻過去一人扣一次 */
      for (const b of S.sg.B) if (b.solid && b.hp > 0) { const ex = nx - b.x, ey = (ny - b.y) * 1.4, d = Math.hypot(ex, ey); if (d < b.solid) { const k = b.solid / (d || 1); nx = b.x + ex * k; ny = cl(b.y + ey * k / 1.4, F.y0, F.y1); } } }
    u.x = nx; u.y = ny; }
  function stepMan(S, u) { u.t++; if (u.fl > 0) u.fl--;
    if (u.st === 'dead') { u.alpha = Math.max(0, 1 - u.t / 50); return; }
    if (u.st === 'hurt') { if (u.t > 14) { u.st = 'walk'; u.t = 0; } return; }
    if (S.side[u.side].freeze > 0 || S.done || u.frz > 0) { u.mv = 0; return; }   /* frz＝411 狐火混亂 */
    if (TK.CTRL && TK.CTRL.gstep(S, u)) return;   /* 411：操作中的武將、武將放招 */
    if (u.st === 'walk' && retreat(S, u)) return;   /* 戰況：低血退回後方補血 */
    if (u.st === 'walk' && (!u.tg || !alive(u.tg) || (S.t % 20) === (u.j * 5) % 20)) u.tg = targetFor(S, u);
    const e = u.st === 'atk' ? u.atkT : u.tg;
    if (u.st === 'walk') { u.cd--;
      if (TK.CTRL && TK.CTRL.hold(S, u, e)) return;   /* 411：固守 */
      if (!e) { u.mv = 0; return; }
      const dx = e.x - u.x, dy = e.y - u.y, dd = Math.hypot(dx, dy * 1.4), reach = u.reach + (e.gen ? 14 : e.pc ? 10 : e.str ? 24 : 8); if (Math.abs(dx) > 3) u.face = Math.sign(dx);
      const PX = e.pc ? LX(e.L, cl(u.y, e.top, e.bot)) : 0, ps = e.pc ? (Math.sign(u.x - PX) || -1) : 0, pe = e.pc ? (ps < 0 ? e.hl : e.hr) : 0;
      const inR = e.cap ? false : e.pc ? (Math.abs(PX - u.x) - pe + HW <= reach && (u.rg || (u.y >= e.top - 10 && u.y <= e.bot + 10))) : (dd <= reach && Math.abs(dy) < (u.rg ? 400 : 30));
      if (inR) { u.mv = 0; if (u.cd <= 0) { u.st = 'atk'; u.t = 0; u.hitDone = false; u.atkT = e; } return; }
      let sp = u.sp * (u.spk || 1) * (SB(S, u.side, 'spd') ? 1.3 : 1) * (SB(S, u.side, 'slow') ? 0.6 : 1),   /* 狼煙：緩速 */ ln = (u.j | 0) % 3 - 1, ax, ay;
      if (S.sg && u.side === 0) { if (nearB(S, 'caltrop', u, 70)) sp *= 0.6; if (nearB(S, 'abatis', u, 50)) sp *= 0.5; const wb = TVs(S, 1, 'web'); if (wb && S.sg.B.some(b => b.hp > 0 && b.k !== 'camp' && b.k !== 'depot' && Math.hypot(b.x - u.x, (b.y - u.y) * 1.4) < 140)) sp *= 1 - wb; }   /* 蛛網 */
      if (e.cap) { ax = e.x + ((u.j | 0) % 5 - 2) * 30; ay = e.y + ln * 40; }
      else if (e.pc) { ay = cl(u.y, Math.max(e.top + 12, S.F.y0), Math.min(e.bot - 12, S.F.y1)); ax = LX(e.L, ay) + ps * (u.rg ? u.reach * 0.8 : pe + 4); }
      else if (u.rg) { const k = reach * 0.85 / Math.max(1, dd); ax = e.x - dx * k; ay = e.y - dy * k + ln * 14; }
      else { const side = Math.sign(-dx) || -1; ax = e.x + side * Math.max(20, reach * 0.75 + (e.str ? 18 : 0)); ay = e.y + ln * 18; }
      if (S.sg && !e.pc) { const w = via(S, u, ax, ay);
        if (w) [ax, ay] = w;
        else { const L = firstLine(S, u.x, ax, u.y);
          if (u.side === 0) { const p = pieceOf(S, u, L); if (p) { u.tg = p; return; } }
          else { const X = LX(L, e.y), s = Math.sign(u.x - X) || 1, q = pieceAt(L, e.y); ax = X + s * ((q && q.hp > 0 ? (s < 0 ? q.hl : q.hr) : HW) + 4); ay = e.y; } } }   /* 守方：貼著牆內側，隔牆打貼牆的攻兵 */
      const gx = ax - u.x, gy = ay - u.y, gd = Math.hypot(gx, gy); if (gd < 2) { u.mv = 0; return; }
      u.mv = 1; tryMove(S, u, gx / gd * sp, gy / gd * sp * 0.75); }
    else if (u.st === 'atk') { const ms = u.t * 16.67;
      if (!u.hitDone && ms >= ATKMS * 0.45) { u.hitDone = true; if (e && alive(e) && !e.cap) hit(S, u, e); }
      if (ms >= ATKMS) { u.st = 'walk'; u.t = 0; u.cd = Math.round(u.cdMax * (SB(S, u.side, 'aspd') ? 0.7 : 1)); } } }
  /* 戰況（S.stance[側]）：die＝死戰、safe＝穩健（<40% 退、回 80%）、keep＝保全（<60% 退）。退到後方每秒回 2%，附近有米俵／輜重車 ×2 */
  function retreat(S, u) { const st = (S.stance || [])[u.side]; if (!st || st === 'die' || (u.gen && S.ctl && S.ctl.g === u)) { u.rtr = 0; return false; }
    const lo = st === 'keep' ? 0.6 : 0.4; if (!u.rtr && u.hp < u.max * lo) u.rtr = 1; if (u.rtr && u.hp >= u.max * 0.8) u.rtr = 0; if (!u.rtr) return false;
    const F = S.F, cy = (F.y0 + F.y1) / 2, R = u.side ? (S.sg ? [S.sg.base.x, S.sg.base.y] : [F.x1 - 50, cy]) : [F.x0 + 30, cy], dx = R[0] - u.x, dy = R[1] - u.y, d = Math.hypot(dx, dy);
    if (d < 200) { const boost = (S.sg && u.side === 1 && nearB(S, 'ricepile', u, 220)) || (S.sg && u.side === 0 && S.sg.eng.some(e => e.k === 'cart' && alive(e) && e.st !== 'dead' && Math.hypot(e.x - u.x, e.y - u.y) < 220)); u.hp = Math.min(u.max, u.hp + u.max * 0.02 / 60 * (boost ? 2 : 1)); }
    if (d < 40) { u.mv = 0; return true; } u.mv = 1; if (Math.abs(dx) > 3) u.face = Math.sign(dx); tryMove(S, u, dx / d * u.sp, dy / d * u.sp * 0.75); return true; }
  function sepAll(S) { const L = S.men.concat(S.gen).filter(alive);   /* 最小距離 44（上下 ×1.4）；雙方都站定 30 */
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], dx = b.x - a.x, dy = (b.y - a.y) * 1.4, d = Math.hypot(dx, dy);
      if (d >= ((!a.mv && !b.mv && a.st === 'walk' && b.st === 'walk') ? 30 : SEP)) continue; const n = d > 0.01 ? [dx / d, dy / d] : [rnd() - 0.5, rnd() - 0.5], p = (SEP - d) * 0.25;
      tryMove(S, a, -n[0] * p, -n[1] * p / 1.4); tryMove(S, b, n[0] * p, n[1] * p / 1.4); } }
  /* 器具 */
  function aheadLine(S, x, closed, y) { let best = null; for (const L of S.sg.lines) { if (LX(L, y) <= x + 10) continue; if (!L.P.some(p => p.hp > 0)) continue; if (closed && L.P.some(p => passable(p, { side: 0 }))) continue; if (!best || L.x < best.x) best = L; } return best; }
  /* 器具過不了城門還在的牆（衝車、雲梯只到自己要打的那道牆前） */
  function moveEng(S, e, tx, ty, sp) { const gap = e.k === 'ram' ? 20 : e.k === 'ladder' ? 12 : 160; for (const L of S.sg.lines) if (LX(L, ty) > e.x && L.P.some(p => p.g && p.hp > 0)) { const q = pieceAt(L, ty); tx = Math.min(tx, LX(L, ty) - (q && q.hp > 0 ? q.hl : HW) - gap); }
    const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy); if (d < 3) { e.mv = 0; return true; } e.mv = 1; e.x += dx / d * Math.min(sp, d); e.y += dy / d * Math.min(sp, d) * 0.75; return false; }
  function stepEng(S, e) { e.t++; if (e.fl > 0) e.fl--; if (e.hp <= 0 || e.st === 'dead' || e.st === 'set' || S.done || S.side[0].freeze > 0) { e.mv = 0; return; }
    const E = SG().eng[e.k], F = S.F, men = S.men.filter(u => u.side === 0 && alive(u));
    if (e.k === 'cart') { const ax = men.length ? men.reduce((a, u) => a + u.x, 0) / men.length - 160 : e.x; moveEng(S, e, Math.max(F.x0, ax), (F.y0 + F.y1) / 2, E.sp);
      if (men.length >= 3 && men.reduce((a, u) => a + u.hp / u.max, 0) / men.length < E.at) { for (const u of men) u.hp = Math.min(u.max, u.hp + u.max * E.heal * epw(e)); e.st = 'dead'; e.used = 1; S.fx.push({ k: 'heal', x: e.x, y: e.y, t: 0 }); }
      return; }
    if (e.k === 'ram') { let L = S.sg.lines.filter(l => LX(l, e.y) > e.x + 10 && l.P.some(p => p.g && p.hp > 0)).sort((a, b) => a.x - b.x)[0], g = L && L.P.find(p => p.g && p.hp > 0);
      if (!g) { L = S.sg.lines.filter(l => LX(l, e.y) > e.x + 10 && l.P.some(p => p.hp > 0)).sort((a, b) => a.x - b.x)[0]; if (L) { let bd = 1e9; for (const p of L.P) if (p.hp > 0 && !p.t) { const d = Math.abs(p.yc - e.y); if (d < bd) { bd = d; g = p; } } } }   /* 城門沒了：改撞最近的牆段 */
      if (!g) { e.mv = 0; return; }
      if (moveEng(S, e, LX(L, g.yc + 40) - (g.hw || 20) - 30, cl(g.yc + 40, F.y0, F.y1), E.sp)) { if (--e.cd <= 0) { e.cd = E.cd; e.hitT = 14; hurt(S, g, E.dmg * (E.wallK || 1) * S.side[0].k * epw(e)); } } return; }   /* 對城牆、城門 ×wallK */
    if (e.k === 'ladder') { const L = aheadLine(S, e.x, true, e.y); if (!L) { e.mv = 0; return; }
      if (!e.p || e.p.hp <= 0 || e.p.lad || e.p.L !== L) { e.p = null; let bd = 1e9; for (const p of L.P) { if (p.g || p.t || p.hp <= 0 || p.lad) continue; const y = cl(e.y, p.top + 20, p.bot - 20); if (y < F.y0 || y > F.y1) continue; const d = Math.abs(y - e.y); if (d < bd) { bd = d; e.p = p; } } }
      if (!e.p) { e.mv = 0; return; } const ty = cl(e.y, Math.max(e.p.top + 20, F.y0), Math.min(e.p.bot - 20, F.y1));
      if (moveEng(S, e, LX(L, ty) - 20, ty, E.sp)) { if (++e.cd > 90) { e.st = 'set'; e.use = E.use + (e.lv || 1) - 1 + (e.br ? 1 : 0); e.p.lad = e; e.x = LX(L, ty) - 12; } } return; }
    if (e.k === 'catapult' || e.k === 'cannon') { if (!e.tg || e.tg.hp <= 0 || S.t % 30 === 0) { const L = aheadLine(S, e.x, true, e.y); e.tg = L ? pieceOf(S, e, L) : null;
        if (!e.tg) { let bd = 1e9; for (const b of S.sg.B) if (b.hp > 0) { const d = Math.abs(b.x - e.x); if (d < bd) { bd = d; e.tg = b; } } } }
      const t = e.tg; if (!t) { e.mv = 0; return; }
      if (t.x - e.x > E.rng) { moveEng(S, e, t.x - E.rng * 0.9, e.y, E.sp); return; } e.mv = 0;
      if (--e.cd <= 0) { e.cd = E.cd; e.hitT = 20; S.shots.push({ x: e.x + 30, y: e.y, tx: t.x, ty: t.pc ? cl(e.y, t.top + 20, t.bot - 20) : t.y, t: 0, T: e.k === 'cannon' ? 40 : 50, k: e.k === 'cannon' ? 4 : 3, aoe: e.k === 'cannon' ? 80 : 0, tgt: t, dmg: E.dmg * S.side[0].k * epw(e) * (e.k === 'cannon' ? 1 + TVs(S, 0, 'cannonDmg') : 1) }); } } }
  /* 設施 */
  function stepBld(S, b) { if (b.onP && b.onP.hp <= 0 && b.hp > 0) { b.hp = 0; b.st = 'dead'; } if (b.hp <= 0 || S.done) return; if (b.fl > 0) b.fl--; b.cd--; const sd = S.side[1], ref = 27 * 0.13 / 0.16 * 1.2 * sd.k / PER * 70 / 60 * Math.sqrt(S.sg.mult) * (b.pw || 1);   /* pw＝設施等級（研發） */
    const foes = () => S.men.concat(S.gen, S.sg.eng).filter(e => e.side === 0 && alive(e));
    const near = r => { let best = null, bd = r; for (const e of foes()) { const d = Math.hypot(e.x - b.x, (e.y - b.y) * 1.4); if (d < bd) { bd = d; best = e; } } return best; };
    if (b.k === 'tower' && b.cd <= 0) { const e = near(440); b.cd = Math.round(70 * (1 - TVs(S, 1, 'towerCd'))); if (e) { b.shot = S.t; for (let j = 0; j < 2; j++) S.shots.push({ x: b.x + (j - 0.5) * 16, y: b.y - 90, tx: e.x, ty: e.y, t: -j * 6, T: 30, k: 1, tgt: e, dmg: ref }); } }
    else if (b.k === 'cannon' && b.cd <= 0) { const e = near(700); b.cd = 360; if (e) { b.shot = S.t; S.shots.push({ x: b.x - 30, y: b.y - 20, tx: e.x, ty: e.y, t: 0, T: 40, k: 4, tgt: e, aoe: 80, dmg: ref * 4 * (1 + TVs(S, 1, 'cannonDmg')) }); } }
    else if (b.k === 'oil' && b.cd <= 0 && near(70)) { b.cd = 900; b.shot = S.t; S.fx.push({ k: 'fire', x: b.x, y: b.y, t: 0 }); for (const e of foes()) if (Math.hypot(e.x - b.x, (e.y - b.y) * 1.4) < 70) hurt(S, e, ref * 3 * (TVs(S, 0, 'fireImm') ? 0 : 1 + TVs(S, 1, 'fireDmg'))); }
    else if (b.k === 'abatis' && S.t % 60 === 0) { for (const e of foes()) if (!e.eng && Math.hypot(e.x - b.x, (e.y - b.y) * 1.4) < 50) hurt(S, e, ref * 0.5); }
    else if ((b.k === 'ricepile' || b.k === 'depot') && S.t % 60 === 0) { const r = b.k === 'ricepile' ? 200 : 300, k = (b.k === 'ricepile' ? 0.02 * (b.pw || 1) : 0.005) * (1 + TVs(S, 1, 'healK'));   /* 本草 */ for (const u of S.men.concat(S.gen)) if (u.side === 1 && alive(u) && Math.hypot(u.x - b.x, (u.y - b.y) * 1.4) < r) u.hp = Math.min(u.max, u.hp + u.max * k); } }
  function impact(S, s) { const sg = S.sg;
    if (s.aoe) { for (const e of S.men.concat(S.gen, sg ? sg.eng : [])) if (e.side === s.tgt.side && alive(e) && Math.hypot(e.x - s.tx, (e.y - s.ty) * 1.4) < s.aoe) hurt(S, e, s.dmg); S.fx.push(s.sp ? { k: 'sp', sp: s.sp, x: s.tx, y: s.ty, f: s.f, w: s.aoe * 1.8, z: 0.3, t: 0, life: 50 } : { k: 'boom', x: s.tx, y: s.ty, t: 0 }); return; }
    let d = s.dmg; if (sg && s.tgt.side === 1 && !s.tgt.str && s.k <= 2 && nearB(S, 'bamboo', s.tgt, 140)) d *= 0.5;   /* 竹束：身後減半 */
    if (s.k === 3) S.fx.push({ k: 'boom', x: s.tx, y: s.ty, t: 0 });
    hurt(S, s.tgt, d, s.o); }
  function capStep(S) { const sg = S.sg, B = sg.base; if (sg.B.some(b => b.hp > 0)) { B.n = Math.max(0, B.n - 1); return; }
    const L = S.men.concat(S.gen).filter(u => alive(u) && Math.hypot(u.x - B.x, (u.y - B.y) * 1.4) < B.r), a = L.some(u => u.side === 0), d = L.some(u => u.side === 1);
    if (a && !d) B.n++; else if (d) B.n = Math.max(0, B.n - 2);
    if (B.n >= B.need) BT.end(0); }
  /* 武將特性的合戰事件：迅雷（開場雷擊前排）、影縫（敵方主將定身）、陰陽逆轉（10 秒起克制反轉 30 秒）、雷霆（大合戰每 60 秒落雷）、混沌（每 30 秒一支敵軍混亂） */
  function specials(S) { const t = S.t;
    for (let si = 0; si < 2; si++) { const o = 1 - si, foes = S.men.filter(u => u.side === o && alive(u));
      if (t === 60 && TVs(S, si, 'bolt')) { for (const u of foes.sort((a, b) => si ? b.x - a.x : a.x - b.x).slice(0, 6)) { hurt(S, u, u.max * 0.35); S.fx.push({ k: 'boom', x: u.x, y: u.y, t: 0 }); } }
      if (t === 2 && TVs(S, si, 'pinGen')) { const g = S.gen.find(q => q.side === o && alive(q)); if (g) g.frz = TVs(S, si, 'pinGen'); }
      if (t === 600 && TVs(S, si, 'rev')) { (S.rev = S.rev || [0, 0])[si] = 1800; S.fx.push({ k: 'heal', x: (S.F.x0 + S.F.x1) / 2, y: (S.F.y0 + S.F.y1) / 2, t: 0, txt: '陰陽逆轉' }); }
      if (S.F.big && t % 3600 === 1800 && TVs(S, si, 'zeus') && foes.length) { const c = foes[Math.floor(rnd() * foes.length)]; for (const u of foes) if (Math.hypot(u.x - c.x, (u.y - c.y) * 1.4) < 140) hurt(S, u, u.max * 0.3); S.fx.push({ k: 'boom', x: c.x, y: c.y, t: 0 }); }
      if (t % 1800 === 900 && TVs(S, si, 'chaos')) { const T = S.teams.filter(q => q.side === o && q.men.some(alive)); const q = T[Math.floor(rnd() * T.length)]; if (q) for (const u of q.men) u.frz = Math.max(u.frz || 0, 300); } }
    if (S.rev) for (let i = 0; i < 2; i++) if (S.rev[i] > 0) S.rev[i]--; }
  BT.step = function () { if (BT.b && BT.b.sp && !BT.b.done) for (let i = 0; i < 2; i++) spAdd(BT.b, i, YK().sp.regen / 60 * ((BT.b.spK && BT.b.spK[i]) || 1)); if (BT.b && BT.b.sb) for (const o of BT.b.sb) for (const k in o) if (o[k] > 0) o[k]--; const sg0 = BT.b && BT.b.sg; if (sg0) { if (sg0.buyCd > 0) sg0.buyCd--; if (sg0.dbuyCd > 0) sg0.dbuyCd--; } const S = BT.b; if (!S || S.done) return; S.t++; if (TK.CTRL) TK.CTRL.step(S);
    if (TK.REIN) { TK.REIN.step(S); TK.REIN.ai(S); }   /* 424：援兵到達、電腦叫援兵 */
    for (const sd of S.side) { if (sd.freeze > 0) sd.freeze--; if (sd.spCd > 0) sd.spCd--; }
    if (S.t % 60 === 0) for (const u of S.men.concat(S.gen)) { if (!alive(u)) continue; if (u.psn > 0) { u.psn -= 60; hurt(S, u, u.max * u.psv); } const rg = TVs(S, u.side, 'regen') + (S.ter === 'harbor' ? TVs(S, u.side, 'harborRegen') : 0); if (rg && alive(u)) u.hp = Math.min(u.max, u.hp + u.max * rg); }   /* 中毒、本草／人魚之歌、潮音 */
    for (const g of S.gen) { if (g.frz > 0) g.frz--; if (g.ud > 0 && --g.ud <= 0) { g.hp = 0; g.st = 'dead'; g.t = 0; } }
    for (const m of S.men) if (m.stone > 0) m.stone--;
    specials(S);
    for (const u of S.men) stepMan(S, u);
    for (const g of S.gen) stepMan(S, g);
    if (S.sg) { for (const e of S.sg.eng) stepEng(S, e); for (const b of S.sg.B) stepBld(S, b); }
    S.shots = S.shots.filter(s => { if (++s.t < s.T) return true; impact(S, s); return false; });
    S.fx = S.fx.filter(f => ++f.t < (f.life || 40));
    sepAll(S);
    if (S.t % 60 === 0) S.men = S.men.filter(u => alive(u) || u.alpha > 0);
    for (let si = 0; si < 2; si++) while (spawn(S, si)) { }
    const has = si => S.men.some(u => u.side === si && alive(u)) || S.side[si].U.some(u => u.left > 0) || (S.ex && si === 0 && S.gen.some(g => g.side === 0 && alive(g)));
    const pd = si => TK.REIN && TK.REIN.pending(S, si);   /* 援兵 10 秒內到：先不判輸 */
    if (!has(0)) { if (!pd(0)) BT.end(1); } else if (!has(1)) { if (pd(1)) {} else if (!(S.ex && TK.EXP.step(S))) BT.end(0); }   /* 探索：還有下一波就整備 */
    else if (S.ex && S.t >= S.tmax) BT.end(1, true);   /* 探索時間到＝撤退 */
    else if (S.sg) { capStep(S); if (!S.done && S.t >= S.tmax) BT.end(1); }
    else if (S.t >= S.tmax) { const r = si => BT.remain(si) / Math.max(1, S.side[si].t0); BT.end(r(0) >= r(1) ? 0 : 1); } };
  BT._ = { ykFree: (S, si, k, hk) => ykFree(S, si, k, hk), hurt: (S, e, d) => hurt(S, e, d), tryMove: (S, u, dx, dy) => tryMove(S, u, dx, dy), counter: (a, b) => counter(a, b), alive };   /* 411 用 */
  BT.remain = si => { const S = BT.b; return S.side[si].U.reduce((a, u) => a + u.left, 0) + S.teams.filter(T => T.side === si && !T.yk).reduce((a, T) => a + T.men.reduce((q, m) => q + m.hp / m.max, 0) / PER, 0); };
  BT.retreat = si => BT.end(1 - si, true);
  BT.end = function (winSi, retreat) { const S = BT.b; if (S.done) return; S.done = { win: winSi ? 'B' : 'A', retreat: !!retreat, rem: [0, 1].map(si => BT.remain(si)) }; };
  /* 結果寫回 tr，交給 406 */
  /* 攻城戰的城牆、城防設施、器具寫回（舊版畫面與 432 本傳引擎合戰共用）：S.done 要先有 */
  BT.sgCommit = function (S) { const b = S.info;
    if (S.sg && b.site) { const X = TK.S.X[b.site], C = SG(), aw = S.done.win === 'A' && !S.done.retreat, ar = TK.S.A.find(a => a.id === S.p.a);   /* 續戰：攻方勝＝留下的買來器具跟著部隊；守方買的設施留在城裡（攻下＝耐久減半，歸新城主） */
      if (ar) ar.eng = aw ? S.sg.eng.filter(e => e.buy && alive(e) && e.st !== 'dead' && e.st !== 'set' && !e.used).map(e => ({ k: e.k, r: Math.round(e.hp / e.max * 100) / 100 })) : [];
      if (X.dfx) for (const q of S.sg.B) if (q.dfi !== undefined && X.dfx[q.dfi]) X.dfx[q.dfi].r = q.hp > 0 ? Math.max(0.05, Math.round(q.hp / q.max * (aw ? 0.5 : 1) * 100) / 100) : 0;   /* 城防設施格：耐久留到下一仗，毀了要修 */
      const kb = S.sg.B.filter(q => q.buy && q.hp > 0).map(q => ({ k: q.k, r: Math.round(q.hp / q.max * (aw ? 0.5 : 1) * 100) / 100 })).sort((p, q) => q.r - p.r).slice(0, C.keepB || 2); X.bx = kb.length ? kb : null; }
    if (S.sg && b.site) { const W = S.sg.lines.map(L => L.P.map(p => Math.round(p.hp / p.max * 100) / 100)); TK.S.X[b.site].wall = W.some(r => r.some(v => v < 1)) ? W : null; }   /* 牆傷留到下一仗 */
  };
  BT.commit = function () { const S = BT.b; if (!S || !S.done) return null; if (TK.REIN) TK.REIN.finish(S); const b = S.info, d = { A: {}, B: {} };
    [['A', b.A, 0], ['B', b.B, 1]].forEach(([id, sd, si]) => { const rem = {};
      for (const u of S.side[si].U) rem[u.k] = (rem[u.k] || 0) + u.left;
      for (const T of S.teams) if (T.side === si && !T.yk) rem[T.k] = (rem[T.k] || 0) + T.men.reduce((q, m) => q + m.hp / m.max, 0) / PER;
      for (const k in sd.tr) { const r = Math.min(sd.tr[k], Math.round(rem[k] || 0)), dead = sd.tr[k] - r; if (dead > 0) d[id][k] = dead; sd.tr[k] = r; }
      TK.addTr(sd.tr, {}); });
    BT.sgCommit(S);
    const ev = TK.resolve(S.p, { win: S.done.win, dA: d.A, dB: d.B, capt: Object.keys(S.capt || {}).map(si => S.side[si].f).filter(Boolean) }); BT.b = null; return ev; };   /* capt：用了軍略「生擒」的一方 */
})();
}));

/* ■ 411_tk_ctrl
 * 說明    : 天下爭霸——即時戰鬥的親自操作（邏輯＋操作介面；戰場本體在 409、畫面在 414）。
 *           ・開戰面板選「親自操作」→ CT.begin：玩家這一方的武將由玩家操作其中一位，其他武將照 AI 打。
 *           ・移動：左側拖曳＝搖桿（鍵盤 WASD／方向鍵）。
 *           ・8 鍵（鍵盤 J U I 1 2 K L O）：
 *               斬（J）：普攻三段，前方 90 內最多打 3 個；貼著牆打牆段。按住會連打。
 *               技能 ×4（U I 1 2）：斬擊（前方扇形 150，冷卻 6 秒）、突進（往前衝 230，路上的都打，9 秒）、
 *                                   旋風（周圍 130、打 2 下，12 秒）、遠擊（420 內最近的敵人，落點範圍 80，15 秒）。
 *               閃身（K）：短距離位移 110、無敵 16 格，冷卻 1 秒；瞬步（L）：長距離衝刺 260，冷卻 4 秒。
 *               奧義（O）：奧義條滿才能放；周圍 240 打 3 下。普攻每打中 1 個 +4、技能每打中 1 個 +2、受傷一次 +3。
 *             招式倍率一律 1（每下＝武將一般攻擊的傷害）。
 *           ・招式表（2B-3b，a/tk/skills.json，tenka_map/skills/gen_sk.py 依招式盤點 v3 產生）：每位武將 普攻動作、4 招（動作、種類、名稱、冷卻秒）、奧義動作。
 *             種類：arc 前方扇形 150／dash 突進 230／ring 周圍 130 兩下／shot 遠擊 420＋落點 80／heal 周圍 220 友軍回 12%／buff 周圍 260 友軍攻擊 +25%、8 秒。
 *             AI：治癒＝附近有友軍血量低於 60%；號令＝300 內有 3 個以上敵人。
 *           ・切換武將：頂部中間頭像列，點頭像切換，冷卻 5 秒；操作中的武將倒下，自動切到下一位。
 *           ・AI 武將（雙方沒被操作的）：技能冷卻好、距離合適就放（冷卻 ×1.3），奧義條滿且周圍有 3 個以上敵人就放。
 *           ・軍令（右上）：前進（預設）、固守（士兵守在下令時的位置，260 內有敵人才打）、集中（點選一個目標，全軍先打它）、撤退、
 *             修繕（守方：還沒被打破的牆段、城門、設施回 15%，冷卻 40 秒，每次扣木 100、石 100）／整備（攻方：攻城器具回 20%，冷卻 40 秒）。
 *             AI 方：守方牆段平均血量低於 50% 就修繕；攻方有器具低於 40% 就整備。數值暫定，跟平衡方案 B 一起調。
 * 依賴    : 409（TK.BAT、BT._）、414（TK.WAR：畫面座標）、407（頭像）、408（介面元件）
 */
G.MOD(3420, '411_tk_ctrl', (function () {
  'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, CT = TK.CTRL = {}, BT = () => TK.BAT;
  /* 招式種類的範圍、時間（招式表 a/tk/skills.json 只寫用哪個動作、哪一種、名稱、冷卻秒） */
  const KP = { arc: { r: 150, dur: 40, at: 18 }, dash: { d: 230, dur: 24, at: 4 }, ring: { r: 130, dur: 44, at: 14, hits: 2 }, shot: { rg: 420, aoe: 80, dur: 36, at: 16 }, heal: { r: 220, dur: 40, at: 18 }, buff: { r: 260, dur: 40, at: 18 } };
  const SK = [{ n: '斬擊', k: 'arc', cd: 6 }, { n: '突進', k: 'dash', cd: 9 }, { n: '旋風', k: 'ring', cd: 12 }, { n: '遠擊', k: 'shot', cd: 15 }].map(q => Object.assign({}, KP[q.k], q));   /* 沒有招式表時的共用 4 招 */
  function skOf(g) { if (g.SK) return g.SK; const t0 = TK.D.SKL && TK.D.SKL[g.n], t = t0 && t0.wpns && g.w && t0.wpns[g.w] ? t0.wpns[g.w] : t0;   /* 蒼真：照出征選的武器換 4 招、奧義 */ g.SK = t ? t.s.map(([an, k, n, cd, fx]) => Object.assign({}, KP[k] || KP.arc, { an, k: KP[k] ? k : 'arc', n, cd, fx })) : SK; g.AN = t ? { a: t.a, u: t.u, ux: t.ux } : null; return g.SK; }
  CT.skOf = skOf;
  const ULT = { n: '奧義', k: 'ult', r: 240, dur: 72, at: 20, hits: 3 }, SWCD = 300, CMDCD = 2400, FR = 60;
  CT.SK = SK;
  const alive = e => e && e.hp > 0;
  const dist = G.FN.dist14;
  function foesOf(S, u, bld) { const sg = S.sg, L = S.men.concat(S.gen, sg ? sg.eng : []); if (bld && sg && u.side === 0) L.push(...sg.B); return L.filter(e => e.side !== u.side && alive(e)); }
  /* 玩家能不能親自操作這一場：自己那方要有武將 */
  CT.can = function (b) { const pf = TK.S.pf, sd = b.A.f === pf ? b.A : b.B.f === pf ? b.B : null; return !!(sd && (sd.u || []).some(q => q.n) || sd && (sd.H || []).length); };
  const AIC = { adv: 'icon_act_adv', hold: 'icon_act_hold', focus: 'icon_act_focus', ret: 'icon_act_ret', eng: 'icon_act_prep' };   /* 行動方針圖示（沒有圖的用字） */
  CT.begin = function (S) { const pf = TK.S.pf, si = S.side[0].f === pf ? 0 : 1; S.ctl = { si, g: null, swT: 0, ord: 'adv', oid: 0, foc: null, pick: false, cd: { rep: 0, eng: 0 }, stick: null, hj: null, press: new Set(), menu: false };
    S.ctl.g = S.gen.find(g => g.side === si && alive(g)) || null; };
  function initGen(g) { if (g.sk) return; g.sk = [0, 0, 0, 0]; g.ub = g.ub || 0; g.dcd = 0; g.scd = 0; g.inv = 0; g.cmb = 0; g.aiCd = 60 + Math.floor(Math.random() * 120); }
  /* ---------- 每格：冷卻、AI 軍令、自動切換 ---------- */
  CT.step = function (S) { stStep(S); for (let si = 0; si < 2; si++) { aiStance(S, si); if (!S.ctl || S.ctl.si !== si) { aiStrat(S, si); aiYk(S, si); } } if (S.t % 2 === 0) for (const m of S.men) if (m.buf > 0) m.buf -= 2;
    for (const g of S.gen) { if (g.buf > 0) g.buf--; initGen(g); for (let i = 0; i < 4; i++) if (g.sk[i] > 0) g.sk[i]--; if (g.dcd > 0) g.dcd--; if (g.scd > 0) g.scd--; if (g.inv > 0) g.inv--; }
    const c = S.ctl; for (const k of ['rep', 'eng']) { if (c && c.cd[k] > 0) c.cd[k]--; } S.acd = S.acd || [0, 0]; for (let i = 0; i < 2; i++) if (S.acd[i] > 0) S.acd[i]--;
    if (c) { if (c.swT > 0) c.swT--; if (!alive(c.g)) { const n = S.gen.find(g => g.side === c.si && alive(g)); c.g = n || null; c.swT = 0; }
      if (c.foc && !alive(c.foc)) c.foc = null; }
    if (S.sg && S.t % 60 === 0) for (let si = 0; si < 2; si++) if (!c || c.si !== si) aiCmd(S, si); };
  /* ---------- 武將：操作中、放招中、AI 放招 ---------- */
  CT.gstep = function (S, u) { if (!u.gen) return false; initGen(u);
    if (u.act) { runAct(S, u); return true; }
    if (S.ctl && u === S.ctl.g) { playerStep(S, u); return true; }
    if (u.st === 'walk' && aiCast(S, u)) return true;
    return false; };
  function start(S, u, k, i, dir) { const L = skOf(u), D = k === 'atk' ? { dur: Math.max(10, Math.round(26 * (1 - ((u.hx && u.hx.genAspd) || 0)))), at: Math.max(5, Math.round(12 * (1 - ((u.hx && u.hx.genAspd) || 0)))) } :   /* 疾風斬：攻速 */ k === 'ult' ? ULT : k === 'dodge' ? { dur: 16 } : k === 'blink' ? { dur: 12 } : L[i], kk = k === 'sk' ? D.k : k;
    const an = k === 'sk' ? D.an : k === 'atk' ? u.AN && u.AN.a[i % u.AN.a.length] : k === 'ult' ? u.AN && u.AN.u : null;   /* 用招式表指定的動作 */
    u.act = { k: kk, i, t: 0, dur: D.dur, at: D.at || 0, D, hit: new Set(), dir: dir || [u.face, 0], an, fx: k === 'sk' ? D.fx : k === 'ult' ? u.AN && u.AN.ux : null }; u.st = 'atk'; u.t = 0; u.mv = 0;
    if (k === 'dodge') u.inv = 16; if (k === 'blink') u.inv = 6; }
  function dmgTo(S, u, e, k) { const B = BT()._, d = u.dmg * (u.buf > 0 ? 1.25 : 1) * (e.str ? (e.pc ? 0.5 : 0.8) : 1); B.hurt(S, e, d, u); if (u.gen) u.ub = Math.min(100, (u.ub || 0) + k); }
  const allies = (S, u) => S.men.concat(S.gen).filter(e => e.side === u.side && alive(e));
  /* 借用特效（招式表第 5 欄／奧義 ux）：414 依圖集畫；w＝要佔的寬度（地圖 px） */
  const SP = (S, a, x, y, f, w, z) => { if (a.fx) S.fx.push({ k: 'sp', sp: a.fx, x, y, f, w, z: z || 0, t: 0, life: 70 }); return !!a.fx; };
  function runAct(S, u) { const a = u.act, B = BT()._, D = a.D; a.t++; u.t = a.t; u.st = 'atk';
    if (a.k === 'atk' && a.t === a.at) { let n = 0; const hx = u.hx || {}, mx = 3 + (hx.cleave || 0), rr = 90 * (1 + (hx.genReach || 0)); for (const e of foesOf(S, u, true).sort((p, q) => dist(p, u) - dist(q, u))) { const dx = e.x - u.x; if (n >= mx) break; if (dx * u.face < -10 || Math.hypot(dx, (e.y - u.y) * 1.4) > rr + (e.str ? 24 : 0)) continue; dmgTo(S, u, e, 4); if (hx.dbl) dmgTo(S, u, e, 0); n++; }   /* 八首、荒神、草薙劍：多打；二天一流：打兩下；物干竿：距離 */
      if (!n && S.sg) for (const L of S.sg.lines) { const p = L.P.find(q => u.y >= q.top && u.y < q.bot); if (!p || p.hp <= 0) continue; const X = BT().LX(L, u.y), fx = u.x < X ? X - p.hl : X + p.hr; if (Math.abs(fx - u.x) < 60 && u.side === 0) { dmgTo(S, u, p, 1); break; } }   /* 貼著牆＝打牆 */
      S.fx.push({ k: 'arc', x: u.x + u.face * 30, y: u.y, f: u.face, r: 70, t: 0 }); }
    else if (a.k === 'arc' && a.t === a.at) { for (const e of foesOf(S, u, true)) { const dx = e.x - u.x; if (dx * u.face < -20 || Math.hypot(dx, (e.y - u.y) * 1.4) > D.r) continue; dmgTo(S, u, e, 2); } SP(S, a, u.x + u.face * 60, u.y, u.face, D.r * 1.3, 0.5) || S.fx.push({ k: 'arc', x: u.x + u.face * 50, y: u.y, f: u.face, r: D.r, t: 0 }); }
    else if (a.k === 'dash' && a.t >= a.at && a.t < a.at + 12) { B.tryMove(S, u, a.dir[0] * D.d / 12, a.dir[1] * D.d / 12 * 0.75); if (a.t === a.at) SP(S, a, u.x + a.dir[0] * D.d * 0.5, u.y + a.dir[1] * D.d * 0.35, u.face, D.d, 0.5); if (a.t % 3 === 0) S.fx.push({ k: 'trail', x: u.x, y: u.y, t: 0 });
      for (const e of foesOf(S, u, true)) if (!a.hit.has(e) && Math.hypot(e.x - u.x, (e.y - u.y) * 1.4) < 55) { a.hit.add(e); dmgTo(S, u, e, 2); } }
    else if ((a.k === 'ring' || a.k === 'ult') && a.t >= a.at && (a.t - a.at) % 16 === 0 && (a.t - a.at) / 16 < (D.hits || 1)) { for (const e of foesOf(S, u, true)) if (Math.hypot(e.x - u.x, (e.y - u.y) * 1.4) < D.r) dmgTo(S, u, e, a.k === 'ult' ? 0 : 2); if (a.t !== a.at || !SP(S, a, u.x, u.y, u.face, D.r * 2)) S.fx.push({ k: a.k === 'ult' ? 'ult' : 'ring', x: u.x, y: u.y, r: D.r, t: 0 }); }
    else if (a.k === 'shot' && a.t === a.at) { const t = foesOf(S, u, true).filter(e => (e.x - u.x) * u.face > -40 && dist(e, u) < D.rg).sort((p, q) => dist(p, u) - dist(q, u))[0];
      const tx = t ? t.x : u.x + u.face * D.rg * 0.7, ty = t ? t.y : u.y; S.shots.push({ x: u.x + u.face * 20, y: u.y, tx, ty, t: 0, T: 22, k: 6, tgt: t || { side: 1 - u.side, x: tx, y: ty, hp: 0 }, aoe: D.aoe, dmg: u.dmg, sp: a.fx, f: u.face, o: u }); if (u.gen) u.ub = Math.min(100, (u.ub || 0) + 2); }
    else if (a.k === 'heal' && a.t === a.at) { for (const e of allies(S, u)) if (Math.hypot(e.x - u.x, (e.y - u.y) * 1.4) < D.r) e.hp = Math.min(e.max, e.hp + e.max * 0.12); SP(S, a, u.x, u.y, u.face, D.r * 1.2) || S.fx.push({ k: 'ring', x: u.x, y: u.y, r: D.r, t: 0, col: '#9fe07a' }); }   /* 治癒：周圍友軍回 12% */
    else if (a.k === 'buff' && a.t === a.at) { for (const e of allies(S, u)) if (Math.hypot(e.x - u.x, (e.y - u.y) * 1.4) < D.r) e.buf = 480; SP(S, a, u.x, u.y, u.face, D.r * 1.0) || S.fx.push({ k: 'ring', x: u.x, y: u.y, r: D.r, t: 0, col: '#ffcf5a' }); }   /* 號令：周圍友軍攻擊 +25%、8 秒 */
    else if ((a.k === 'dodge' || a.k === 'blink') && a.t <= a.dur) { const d = a.k === 'dodge' ? 110 : 260; B.tryMove(S, u, a.dir[0] * d / a.dur, a.dir[1] * d / a.dur * 0.75); if (a.t % 3 === 0) S.fx.push({ k: 'trail', x: u.x, y: u.y, t: 0 }); }
    if (a.t >= a.dur) { u.act = null; u.st = 'walk'; u.t = 0; } }
  /* 玩家操作 */
  function inputVec(S) { const c = S.ctl, K = G.IN && G.IN.keys || new Set(); let x = 0, y = 0;
    if (c.stick) { const dx = c.stick.x - c.stick.ox, dy = c.stick.y - c.stick.oy, m = Math.hypot(dx, dy); if (m > 6) { x = dx / Math.max(m, 40); y = dy / Math.max(m, 40); } }
    if (K.has('a') || K.has('arrowleft')) x -= 1; if (K.has('d') || K.has('arrowright')) x += 1; if (K.has('w') || K.has('arrowup')) y -= 1; if (K.has('s') || K.has('arrowdown')) y += 1;
    const m = Math.hypot(x, y); return m > 1 ? [x / m, y / m] : [x, y]; }
  function playerStep(S, u) { const c = S.ctl, P = c.press, v = inputVec(S), mv = Math.hypot(v[0], v[1]) > 0.15, dir = mv ? [v[0], v[1]] : [u.face, 0], K = G.IN && G.IN.keys;
    if (P.has('k') && u.dcd <= 0) { u.dcd = 60; start(S, u, 'dodge', 0, dir); }
    else if (P.has('l') && u.scd <= 0) { u.scd = 240; start(S, u, 'blink', 0, dir); }
    else if (P.has('o') && u.ub >= 100) { u.ub = 0; start(S, u, 'ult', 0); }
    else { const ks = ['u', 'i', '1', '2'].findIndex(k => P.has(k)), L = skOf(u); if (ks >= 0 && u.sk[ks] <= 0) { if (Math.abs(dir[0]) > 0.1) u.face = Math.sign(dir[0]); u.sk[ks] = L[ks].cd * FR; start(S, u, 'sk', ks, [u.face, 0]); }
      else if (P.has('j') || c.hj !== null || (K && K.has('j'))) { u.cmb = (u.cmb + 1) % 3; start(S, u, 'atk', u.cmb); } }
    P.clear(); if (u.act) return;
    if (mv) { BT()._.tryMove(S, u, v[0] * 2.2, v[1] * 2.2 * 0.75); if (Math.abs(v[0]) > 0.1) u.face = Math.sign(v[0]); u.mv = 1; } else u.mv = 0; u.st = 'walk'; }
  /* AI 放招 */
  function aiCast(S, u) { if (u.aiCd > 0) { u.aiCd--; return false; } u.aiCd = 30;
    const F = foesOf(S, u, false); if (!F.length) return false; const near = F.reduce((a, e) => dist(e, u) < dist(a, u) ? e : a, F[0]), d = dist(near, u), cnt = r => F.filter(e => dist(e, u) < r).length;
    if (u.ub >= 100 && cnt(240) >= 3) { u.ub = 0; start(S, u, 'ult', 0); u.aiCd = 90; return true; }
    const face = Math.sign(near.x - u.x) || u.face, L = skOf(u), hurtA = allies(S, u).some(e => e.hp < e.max * 0.6 && dist(e, u) < 220);
    const ok = { arc: d < 140, dash: d > 80 && d < 230 && Math.abs(near.y - u.y) < 40, ring: cnt(130) >= 2, shot: d < 420 && d > 120, heal: hurtA, buff: cnt(300) >= 3 };
    for (let i = 0; i < 4; i++) if (ok[L[i].k] && u.sk[i] <= 0) { u.face = face; u.sk[i] = Math.round(L[i].cd * FR * 1.3); start(S, u, 'sk', i, [face, 0]); u.aiCd = 90; return true; }
    return false; }
  /* ---------- 軍令 ---------- */
  CT.focus = (S, u) => { const c = S.ctl; return c && u.side === c.si && c.ord === 'focus' && alive(c.foc) ? c.foc : null; };
  /* 本隊（操作中武將帶的隊）：follow＝跟隨、stay＝守此地、free＝照全軍方針 */
  function squad(S, c, u, e) { if (!c.g || u.gen || !u.team || !u.team.u || u.team.u.n !== c.g.n || !c.sq || c.sq === 'free') return null;
    const P = c.sq === 'follow' ? [c.g.x - c.g.face * 60 + ((u.j | 0) % 3 - 1) * 20, c.g.y + ((u.j | 0) % 3 - 1) * 30] : [c.sx, c.sy];
    if (e && Math.hypot(e.x - P[0], (e.y - P[1]) * 1.4) < (c.sq === 'follow' ? 200 : 240)) return false;   /* 附近有敵就打 */
    const dx = P[0] - u.x, dy = P[1] - u.y, d = Math.hypot(dx, dy); if (d < 12) { u.mv = 0; return true; } u.mv = 1; if (Math.abs(dx) > 3) u.face = Math.sign(dx); BT()._.tryMove(S, u, dx / d * u.sp, dy / d * u.sp * 0.75); return true; }
  CT.squad = function (S, k) { const c = S.ctl; c.sq = k; if (k === 'stay' && c.g) { c.sx = c.g.x; c.sy = c.g.y; } };
  CT.stance = function (S, si, k) { (S.stance = S.stance || ['safe', 'safe'])[si] = k; };
  CT.hold = function (S, u, e) { const c = S.ctl; if (c && u.side === c.si) { const q = squad(S, c, u, e); if (q !== null) return q; } if (!c || u.side !== c.si || c.ord !== 'hold' || u.gen) return false;
    if (u.hoid !== c.oid) { u.hoid = c.oid; u.hx = u.x; u.hy = u.y; }
    if (e && Math.hypot(e.x - u.hx, (e.y - u.hy) * 1.4) < 260) return false;
    const dx = u.hx - u.x, dy = u.hy - u.y, d = Math.hypot(dx, dy); if (d < 8) { u.mv = 0; return true; } u.mv = 1; if (Math.abs(dx) > 3) u.face = Math.sign(dx); BT()._.tryMove(S, u, dx / d * u.sp, dy / d * u.sp * 0.75); return true; };
  function canCmd(S, si, k) { const sg = S.sg; if (!sg) return false; if (k === 'rep') return si === 1; if (k === 'eng') return si === 0 && sg.eng.some(e => alive(e) && e.st !== 'dead'); return false; }
  const repCost = S => Math.round(100 * (1 - (BT().TVs ? BT().TVs(S, 1, 'repair') : 0)));   /* 修繕術：修牆成本 */
  function cmdCd(S, si, k) { return S.ctl && S.ctl.si === si ? S.ctl.cd[k] : (S.acd || [0, 0])[si]; }
  CT.cmd = function (S, si, k) { const sg = S.sg; if (!canCmd(S, si, k) || cmdCd(S, si, k) > 0) return '冷卻中';
    if (k === 'rep') { const f = S.side[1].f, R = f && TK.S.F[f] && TK.S.F[f].res; const rc = repCost(S); if (!R || (R.wood || 0) < rc || (R.stone || 0) < rc) return '木材或石材不足（各需 ' + rc + '）'; R.wood -= rc; R.stone -= rc;
      for (const L of sg.lines) for (const p of L.P) if (p.hp > 0) p.hp = Math.min(p.max, p.hp + p.max * 0.15); for (const b of sg.B) if (b.hp > 0) b.hp = Math.min(b.max, b.hp + b.max * 0.15); S.fx.push({ k: 'heal', x: sg.lines[0].x, y: (S.F.y0 + S.F.y1) / 2, t: 0, txt: '修繕' }); }
    else { for (const e of sg.eng) if (alive(e) && e.st !== 'dead') e.hp = Math.min(e.max, e.hp + e.max * 0.2); S.fx.push({ k: 'heal', x: sg.eng[0].x, y: sg.eng[0].y, t: 0, txt: '整備' }); }
    if (S.ctl && S.ctl.si === si) S.ctl.cd[k] = CMDCD; else S.acd[si] = CMDCD; return null; };
  function aiCmd(S, si) { const sg = S.sg; if ((S.acd || [0, 0])[si] > 0) return;
    if (si === 1) { const P = sg.lines.flatMap(L => L.P).filter(p => p.hp > 0); if (P.length && P.reduce((a, p) => a + p.hp / p.max, 0) / P.length < 0.5) CT.cmd(S, 1, 'rep');
      else if (S.side[1].f && S.side[1].f !== TK.S.pf && (sg.dbuyN || 0) < 2 && S.men.some(u => u.side === 0 && alive(u) && u.x > sg.lastL.x - 900)) {   /* 電腦守方：敵軍接近才買，每場最多 2 座（物見櫓→大砲），錢要留一倍 */
        const I = BT().dbuyInfo(S), k = ['tower', 'cannon'].find(q => I.gold >= I.price(q) * 2); if (k && I.cd <= 0 && I.n < I.max) BT().buyBld(S, k); } }
    else if (sg.eng.some(e => alive(e) && e.st !== 'dead' && e.hp < e.max * 0.4)) CT.cmd(S, 0, 'eng');
    else if (S.side[0].f && S.side[0].f !== TK.S.pf && !sg.eng.some(e => alive(e) && e.st !== 'dead') && sg.lines.some(L => L.P.every(p => p.hp > 0))) {   /* 電腦攻方：牆完好又沒器具→買（衝車優先）；玩家勢力觀戰時不替玩家花錢 */
      const I = BT().buyInfo(S), k = ['ram', 'catapult', 'ladder'].find(q => I.ks.includes(q) && I.gold >= I.price(q) * 2); if (k && I.cd <= 0 && I.n < I.max) BT().buyEng(S, k); } }
  CT.order = function (S, o) { const c = S.ctl; if (o === 'ret') { BT().retreat(c.si); return; } c.ord = o; c.oid++; c.pick = o === 'focus'; if (o !== 'focus') c.foc = null; c.menu = false; };

  /* ---------- 操作介面 ---------- */
  const L = { keys: [], por: [], menu: null, ml: [] };
  function keyLayout() { const W = G.LW, H = G.LH, cx = W - 62, cy = H - 64, P = (a, r) => [cx + Math.cos(a * Math.PI / 180) * r, cy + Math.sin(a * Math.PI / 180) * r];
    return [{ k: 'j', x: cx, y: cy, r: 30, n: '斬' }, ...[180, 218, 256, 294].map((a, i) => { const [x, y] = P(a, 72); return { k: ['u', 'i', '1', '2'][i], x, y, r: 21, n: '', s: i }; }),
      { k: 'k', x: cx - 136, y: cy + 22, r: 19, n: '閃身' }, { k: 'l', x: cx - 128, y: cy - 30, r: 19, n: '瞬步' }, { k: 'o', x: cx - 104, y: cy - 88, r: 22, n: '奧義', u: 1 }]; }
  const hitC = (p, q) => Math.hypot(p.x - q.x, p.y - q.y) <= q.r + 6, hitR = (p, r) => p.x >= r[0] && p.x <= r[0] + r[2] && p.y >= r[1] && p.y <= r[1] + r[3];
  CT.down = function (p, id) { const S = BT().b; if (!S || !S.ctl || S.done || !TK.UI.V.pnl || TK.UI.V.pnl.k !== 'war') return false; const c = S.ctl;
    for (const q of L.keys) if (hitC(p, q)) { if (c.g) { c.press.add(q.k); if (q.k === 'j') c.hj = id; } return true; }
    for (const q of L.por) if (hitR(p, q.r)) { if (c.swT <= 0 && alive(q.g) && q.g !== c.g) { c.g = q.g; c.swT = SWCD; } return true; }
    if (L.menu && hitR(p, L.menu)) { c.menu = !c.menu; if (!c.menu) c.pane = null; return true; }
    if (c.menu) { for (const q of L.ml) if (hitR(p, q.r)) { c.pane = c.pane === q.pane ? null : q.pane; return true; }
      for (const q of L.tabs) if (hitR(p, q.r)) { q.set(q.k); return true; }
      if (L.pane && hitR(p, L.pane)) { c.pd = { id, y0: p.y, s0: (c.scr || {})[L.vkey] || 0, mv: false, p: { x: p.x, y: p.y }, t0: performance.now() }; return true; } }   /* 面板內：放開才算點，拖曳＝捲動 */
    if (c.pick) { const g = TK.WAR.geo && TK.WAR.geo(); if (g) { const [mx, my] = g.fromS(p.x, p.y); let best = null, bd = 70; for (const e of foesOf(S, { side: c.si }, true).concat(S.sg ? S.sg.lines.flatMap(Ln => Ln.P).filter(q => q.hp > 0) : [])) { const d = Math.hypot(e.x - mx, (e.y - my) * 1.4); if (d < bd) { bd = d; best = e; } }
        if (best) { c.foc = best; c.pick = false; } } return true; }
    if (p.x < G.LW * 0.42 && p.y > 86 && c.g) { c.stick = { id, ox: p.x, oy: p.y, x: p.x, y: p.y }; return true; }
    return false; };
  CT.move = function (p, id) { const S = BT().b; if (!S || !S.ctl) return false; const pd = S.ctl.pd; if (pd && pd.id === id) { const dy = p.y - pd.y0; if (Math.abs(dy) > 6) pd.mv = true; if (pd.mv) { S.ctl.scr = S.ctl.scr || {}; S.ctl.scr[L.vkey] = Math.max(0, Math.min(L.vmax || 0, pd.s0 - dy)); } return true; } const st = S.ctl.stick; if (st && st.id === id) { st.x = p.x; st.y = p.y; return true; } return S.ctl.hj === id; };
  CT.up = function (p, id) { const S = BT().b; if (!S || !S.ctl) return false; const c = S.ctl; let used = false; if (c.pd && c.pd.id === id) { if (!c.pd.mv) { const it = L.items.find(q => hitR(c.pd.p, q.r) && hitR(c.pd.p, L.vp)); if (it) { if (it.key && c.pane === 'yk' && performance.now() - c.pd.t0 > 450) CT.favYk(S, c.si, it.key); else it.tap(); } }   /* 召喚卡長按＝加入／移出常用 */ c.pd = null; return true; } if (c.stick && c.stick.id === id) { c.stick = null; used = true; } if (c.hj === id) { c.hj = null; used = true; } return used; };
  CT.key = function (k) { const S = BT().b; if (!S || !S.ctl || S.done || !S.ctl.g) return false; if ('jui12klo'.includes(k) && k.length === 1) { S.ctl.press.add(k); return true; } return false; };
  /* ---------- 軍略（2B-3c）：基本＝開局就有；研發＝要研發該科技（TK.S.F[f].tech[名]）；勢力＝該家專屬科技。花糧、有冷卻 ---------- */
  const ST = G.DATA['411_tk_ctrl'].ST;
  CT.ST = ST;
  const facOf = (S, si) => S.side[si].f, resOf = (S, si) => { const f = facOf(S, si); return f && TK.S.F[f] ? TK.S.F[f].res : null; };
  const hasTech = (S, si, t) => { const f = facOf(S, si); return !!(f && TK.S.F[f] && TK.S.F[f].tech && TK.S.F[f].tech[t] > 0); };
  const stList = (S, si, grp) => ST.filter(q => q.grp === grp && (q.grp !== 'f' || q.fac === facOf(S, si)));
  /* 軍略冷卻：科技 Lv2 −15%、Lv3 −30%；陰陽術再減 */
  const stCdK = (S, si, q) => { const lv = q.tech ? TK.techLv(facOf(S, si), q.tech) : 1; return (1 - 0.15 * Math.max(0, lv - 1)) * (1 - BT().TVs(S, si, 'stCd')); };
  /* 火攻：炎巨人、火鳥 +；呼雨（敵方）＝無效 */
  const fireK = (S, si) => BT().TVs(S, 1 - si, 'fireImm') ? 0 : 1 + BT().TVs(S, si, 'fireDmg');
  const stCd = (S, si) => (S.scd = S.scd || [{}, {}])[si];
  function centroid(L) { if (!L.length) return null; return [L.reduce((a, u) => a + u.x, 0) / L.length, L.reduce((a, u) => a + u.y, 0) / L.length]; }
  CT.strat = function (S, si, k) { const q = ST.find(z => z.k === k); if (!q) return '沒有這個軍略'; if (q.tech && !hasTech(S, si, q.tech)) return '需研發「' + q.tech + '」';
    const cd = stCd(S, si); if (cd[k] > 0) return '冷卻中'; const R = resOf(S, si); if (!R || (R.food || 0) < q.cost) return '糧不足（需 ' + q.cost + '）';
    const B = BT()._, foes = S.men.concat(S.gen).filter(u => u.side !== si && alive(u)), mine = S.men.concat(S.gen).filter(u => u.side === si && alive(u)), ce = centroid(foes);
    R.food -= q.cost; cd[k] = Math.round(q.cd * FR * stCdK(S, si, q)); const sb = (S.sb = S.sb || [{}, {}])[si];
    if (q.sb) sb[q.sb[0]] = q.sb[1] * FR;
    else if (k === 'rain' && ce) { for (let w = 0; w < 3; w++) for (let j = 0; j < 4; j++) S.shots.push({ x: ce[0] - 300 * (si ? -1 : 1), y: ce[1], tx: ce[0] + (Math.random() - 0.5) * 220, ty: ce[1] + (Math.random() - 0.5) * 120, t: -w * 40 - j * 5, T: 30, k: 1, aoe: 70, tgt: { side: 1 - si, x: ce[0], y: ce[1], hp: 0 }, dmg: 18 * fireK(S, si) }); }   /* 三輪火矢落在敵軍中心 */
    else if (k === 'volley' && ce) { for (let j = 0; j < 3; j++) S.shots.push({ x: ce[0] - 500 * (si ? -1 : 1), y: ce[1], tx: ce[0] + (j - 1) * 90, ty: ce[1] + (Math.random() - 0.5) * 80, t: -j * 18, T: 40, k: 4, aoe: 90, tgt: { side: 1 - si, x: ce[0], y: ce[1], hp: 0 }, dmg: 60 * fireK(S, si) }); }
    else if (k === 'aid' || k === 'hyakki') { const U = S.side[si].U; if (U && U.length) U[0].left += k === 'aid' ? 2 : 3; }   /* 援軍：補 2 隊（百鬼召喚 3 隊）到後援 */
    else if (k === 'capt') S.capt = Object.assign(S.capt || {}, { [si]: 1 });   /* 生擒：戰後俘虜機率提高（接人事系統） */
    else if (k === 'kiu') sb.heal = 30 * FR;
    else if (k === 'kfire' && ce) for (const u of foes) if (!u.gen && Math.hypot(u.x - ce[0], (u.y - ce[1]) * 1.4) < 240) u.frz = 10 * FR;   /* 狐火：敵軍中心一區混亂 10 秒 */
    S.fx.push({ k: 'heal', x: (centroid(mine) || [S.F.x0, 0])[0], y: (centroid(mine) || [0, (S.F.y0 + S.F.y1) / 2])[1], t: 0, txt: q.n }); return null; };
  function stStep(S) { for (const o of S.scd || []) for (const k in o) if (o[k] > 0) o[k]--;
    for (let si = 0; si < 2; si++) { const sb = S.sb && S.sb[si]; if (sb && sb.heal > 0 && sb.heal % (5 * FR) === 0) for (const u of S.men.concat(S.gen)) if (u.side === si && alive(u)) u.hp = Math.min(u.max, u.hp + u.max * 0.05); }
    for (const u of S.men) if (u.frz > 0) { u.frz--; u.mv = 0; if (u.st === 'atk') { u.st = 'walk'; u.t = 0; } } }
  /* 電腦方戰況：主將智力高→穩健；武力高、統率低→死戰；攻城剩 60 秒→攻方死戰；守方兵力剩三成→保全 */
  function aiStance(S, si) { if (S.side[si].f === TK.S.pf || S.t % 60) return; const g = S.gen.find(q => q.side === si && alive(q)), h = g && TK.D.HB[g.n], st = h ? h.s : [60, 60, 60];
    let k = st[2] >= 75 ? 'safe' : st[1] >= 80 && st[0] < 65 ? 'die' : 'safe';
    if (S.sg && si === 0 && S.tmax - S.t < 60 * FR) k = 'die';
    if (S.sg && si === 1 && S.side[1].t0 && BT().remain(1) / S.side[1].t0 < 0.3) k = 'keep';
    CT.stance(S, si, k); }
  const favOf = (S, si) => { const f = S.side[si].f, F = f && TK.S.F[f]; return F ? (F.ykfav = F.ykfav || []) : []; };
  function recYk(S, si, all) { const cnt = {}; for (const u of S.men) if (u.side !== si && alive(u)) cnt[u.k] = (cnt[u.k] || 0) + 1;   /* 推薦：剋制敵方最多的兵種，其次等級高的 */
    const main = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0], beats = TK.D.N.mil.beats || {}, good = y => main && (beats[y.at] || []).includes(main);
    return all.slice().sort((a, b) => (good(b) - good(a)) || (b.t - a.t)).slice(0, 6); }
  function aiYk(S, si) { if (S.t % 90 || !S.sp) return; const all = BT().ykList(S, si); if (!all.length) return; const C = TK.D.N.mil.yk, cnt = (S.ykN || [{}, {}])[si];
    const y = recYk(S, si, all).find(q => S.sp[si] >= BT().ykCost(S, si, q) && (cnt[q.t] || 0) < C.lim[q.t - 1]); if (y) BT().summon(S, si, y); }
  CT.favYk = (S, si, k) => { const L = favOf(S, si), i = L.indexOf(k); if (i >= 0) L.splice(i, 1); else { if (L.length >= 6) L.shift(); L.push(k); } };
  function aiStrat(S, si) { if (S.side[si].f === TK.S.pf || S.t % 120) return;
    if (S.t > 900 && BT().wiOf) { const W = BT().wiOf(S, si).filter(q => !q.used), cnt = s2 => S.men.filter(u => u.side === s2 && alive(u)).length; if (W.length && (cnt(si) < cnt(1 - si) * 1.1 || S.t > 3600)) BT().useItem(S, si, W[0].k); }   /* 電腦：開打 15 秒後，兵力不佔優就用道具 */ const mine = S.men.filter(u => u.side === si && alive(u)); if (mine.length < 4) return;
    if (mine.filter(u => u.st === 'atk').length / mine.length > 0.5) { const R = resOf(S, si), k = ['geki', 'kenshu'].find(q => !(stCd(S, si)[q] > 0)); if (k && R && R.food > 1500) CT.strat(S, si, k); } }   /* 電腦：過半在交戰、糧有餘才用基本軍略 */
  /* 面板：行動、軍略（分頁：基本／研發／勢力）、購買；卡片 3 欄、超過兩列可上下拖曳 */
  function drawPane(S, c, x, K, ink, mr) { const cols = 3, cw = 96, ch = 56, gap = 5, pw = cols * cw + (cols - 1) * gap + 20, ph = (c.pane === 'buy' ? 52 : 58) + 2 * ch + gap + 8, px = mr[0] - pw - 8, py = mr[1], si = c.si;   /* 一次顯示兩列，多的上下拖曳；面板不壓到 8 鍵 */
    if (!K.nine('ui_panel_lacquer', px, py, pw, ph, 0.35)) { x.fillStyle = 'rgba(28,16,12,.92)'; G.rr(px, py, pw, ph, 8); x.fill(); }
    L.pane = [px, py, pw, ph]; const title = { act: '行動方針', strat: '軍略', yk: '召喚妖怪兵', wi: '戰前道具', buy: si === 0 ? '購買攻城器具' : '購買防禦設施' }[c.pane];
    K.h3('ui_title_plate', px + 8, py + 6, pw - 16, 24); G.txt(title, px + pw / 2, py + 18, 12, '#f0d896', 'center', G.FONT_S, 900);
    let items = [], info = '', gold = null, sp = null;
    const tabRow = (T, cur, set, tw) => T.forEach(([k, t], i) => { tw = tw || 66; const r = [px + 12 + i * tw, py + 34, tw - 4, 20], on = cur === k; L.tabs.push({ r, k, set }); if (!K.h3(on ? 'ui_tab_on' : 'ui_tab_off', r[0], r[1], r[2], r[3])) { x.fillStyle = on ? '#c9a45c' : 'rgba(255,255,255,.1)'; G.rr(r[0], r[1], r[2], r[3], 4); x.fill(); }
      G.txt(t, r[0] + r[2] / 2, r[1] + r[3] / 2 + 1, 11, on ? '#3a2412' : '#cdbfa6', 'center', G.FONT_S, 900); });
    if (c.pane === 'act') { c.atab = c.atab || 'all'; tabRow([['all', '全軍'], ['stance', '戰況'], ['squad', '本隊']], c.atab, k => { c.atab = k; });
      if (c.atab === 'all') { const A = [['adv', '前進', '進'], ['hold', '固守', '守'], ['focus', '集中', '集'], ['ret', '全軍撤退', '退']]; if (S.sg) A.push(si === 1 ? [null, '修繕', '修', 'rep'] : [null, '整備', '整', 'eng']);
        items = A.map(([o, n, gl, cm]) => { const cdv = cm ? c.cd[cm] : 0, dis = cm && (!canCmd(S, si, cm) || cdv > 0); return { n, gl, ic: AIC[o || cm], sel: o && c.ord === o, dis, cd: cdv, cost2: cm === 'rep' ? [['icon_wood', repCost(S)], ['icon_stone', repCost(S)]] : null, tap: () => { if (cm) { const w = CT.cmd(S, si, cm); if (w) G.UI && G.UI.toast(w); } else CT.order(S, o); } }; }); if (TK.REIN && !S.ex) { const I = TK.REIN.info(S, si); items.push({ n: '援兵 ' + I.left, gl: '援', dis: !I.ok, tap: () => { const w = TK.REIN.call(S, si); if (w) G.UI && G.UI.toast(w); } }); }   /* 424 */
        if (S.ex) items.push({ n: '兵糧袋 ' + S.ex.bag, gl: '糧', ic: 'icon_food', dis: !S.ex.bag, tap: () => { const w = TK.EXP.bag(S); if (w) G.UI && G.UI.toast(w); } }); }
      else if (c.atab === 'stance') { const cur = (S.stance || [])[si] || 'safe';
        items = [['die', '死戰', '死'], ['safe', '穩健', '穩'], ['keep', '保全', '保']].map(([k, n, gl]) => ({ n, gl, sel: cur === k, tap: () => CT.stance(S, si, k) })); }
      else { const cur = c.sq || 'free'; items = [['follow', '跟隨', '隨'], ['free', '自由', '自'], ['stay', '守此地', '駐']].map(([k, n, gl]) => ({ n, gl, sel: cur === k, dis: !c.g, tap: () => CT.squad(S, k) })); }
      info = ''; }
    else if (c.pane === 'strat') { c.stab = c.stab || 'b'; tabRow([['b', '基本'], ['t', '高階'], ['f', '獨特']], c.stab, k => { c.stab = k; });
      const R = resOf(S, si), cd = stCd(S, si); gold = ['icon_food', R ? R.food || 0 : 0];
      items = stList(S, si, c.stab).map(q => { const lock = q.tech && !hasTech(S, si, q.tech), cdv = cd[q.k] || 0; return { n: q.n, gl: q.g, ic: 'icon_st_' + q.k, lock, dis: lock || cdv > 0 || !R || R.food < q.cost, cd: cdv, cost: ['icon_food', q.cost],  tap: () => { const w = CT.strat(S, si, q.k); if (w) G.UI && G.UI.toast(w); } }; });
      if (!items.length) info = '本家沒有專屬軍略'; }
    else if (c.pane === 'yk') { c.ytab = c.ytab || 'rec'; tabRow([['rec', '推薦'], ['near', '近戰'], ['far', '遠程'], ['sp', '特殊'], ['fav', '常用']], c.ytab, k => { c.ytab = k; }, 58);
      const C = TK.D.N.mil.yk, all = BT().ykList(S, si), fav = favOf(S, si), cnt = (S.ykN || [{}, {}])[si];
      const G3 = { near: ['yari', 'tate', 'musha'], far: ['yumi', 'teppo'], sp: ['nin', 'rei', 'kyo'] }, L0 = c.ytab === 'rec' ? recYk(S, si, all) : c.ytab === 'fav' ? all.filter(y => fav.includes(y.k)) : all.filter(y => G3[c.ytab].includes(y.at));
      sp = Math.floor(S.sp ? S.sp[si] : 0);
      items = L0.map(y => { const cost = BT().ykCost(S, si, y), full = (cnt[y.t] || 0) >= C.lim[y.t - 1]; return { n: y.n, icon: 'yk:' + y.k, tier: y.t, star: fav.includes(y.k), dis: full || sp < cost, spc: cost, poor: sp < cost, at: y.at, key: y.k, tap: () => { const w = BT().summon(S, si, y); if (w) G.UI && G.UI.toast(w); } }; });
      if (!items.length) info = c.ytab === 'fav' ? '長按卡片加入常用' : '尚無可召喚的妖怪兵'; }
    else if (c.pane === 'wi') { const W = BT().wiOf(S, si); items = W.map(q => ({ n: q.d.n, gl: q.d.g, dis: q.used, cost: ['icon_cmd_gunji', q.n], tap: () => { const w = BT().useItem(S, si, q.k); if (w) G.UI && G.UI.toast(w); } })); if (!items.length) info = '這一戰沒有帶道具'; }   /* 戰前道具：每種每戰一次 */
    else { const I = si === 0 ? BT().buyInfo(S) : BT().dbuyInfo(S), left = I.max - I.n; gold = ['icon_gold', I.gold];
      info = I.cd > 0 && left ? '冷卻 ' + Math.ceil(I.cd / 60) + ' 秒' : '本戰可再買 ' + left + ' 次';
      items = I.ks.map(k => { const pr = I.price(k); return { n: I.name(k), icon: k, dis: !left || I.gold < pr || I.cd > 0, poor: I.gold < pr, cost: ['icon_gold', pr], tap: () => { const w = si === 0 ? BT().buyEng(S, k) : BT().buyBld(S, k); if (w) G.UI && G.UI.toast(w); } }; }); }
    const top = c.pane === 'buy' ? py + 52 : py + 58;
    if (c.pane === 'buy') G.txt(info, px + 12, py + 41, 11, '#e8d4a0', 'left', G.FONT_S, 700); else if (info) G.txt(info, px + pw / 2, top + 40, 12, '#cdbfa6', 'center', G.FONT_S, 700);
    if (sp !== null) { G.txt('靈 ' + sp, px + pw - 18, py + 18, 11, '#d8c0ff', 'right', G.FONT_S, 900); }
    if (gold) { K.icon(gold[0], px + pw - 62, c.pane === 'strat' ? py + 44 : py + 41, 15); G.txt(String(gold[1]), px + pw - 12, c.pane === 'strat' ? py + 44 : py + 41, 11, '#ffd27a', 'right', G.FONT_S, 900); }
    const vp = [px + 8, top, pw - 16, py + ph - 6 - top], rows = Math.ceil(items.length / cols), hc = rows * (ch + gap) - gap, mx = Math.max(0, hc - vp[3]), key = c.pane + (c.pane === 'strat' ? c.stab : c.pane === 'act' ? c.atab : c.pane === 'yk' ? c.ytab : '');
    c.scr = c.scr || {}; c.scr[key] = Math.max(0, Math.min(mx, c.scr[key] || 0)); const off = c.scr[key]; L.vp = vp; L.vkey = key; L.vmax = mx;
    x.save(); x.beginPath(); x.rect(vp[0], vp[1], vp[2], vp[3]); x.clip();
    items.forEach((it, i) => { const cx = px + 10 + (i % cols) * (cw + gap), cy = top + Math.floor(i / cols) * (ch + gap) - off, r = [cx, cy, cw, ch]; if (cy + ch < vp[1] || cy > vp[1] + vp[3]) return; L.items.push({ r, tap: it.tap, key: it.key });
      if (!K.nine(it.sel ? 'ui_slot_frame' : 'ui_slot_frame', cx, cy, cw, ch, 0.4)) { x.fillStyle = '#efe6d2'; G.rr(cx, cy, cw, ch, 6); x.fill(); }
      if (it.sel) { x.strokeStyle = '#c0392b'; x.lineWidth = 2.5; G.rr(cx + 2, cy + 2, cw - 4, ch - 4, 5); x.stroke(); }
      if (it.tier > 1) { x.strokeStyle = it.tier === 3 ? '#d8a830' : '#a8b0bc'; x.lineWidth = 2.5; G.rr(cx + 2, cy + 2, cw - 4, ch - 4, 5); x.stroke(); }   /* 精銳＝銀框、強大＝金框 */
      if (it.icon) { const W = TK.WAR; if (W && W.icon) W.icon(it.icon, cx + 22, cy + ch - 9, 34); }
      else if (it.ic && K.icon(it.ic, cx + 25, cy + 28, 36)) { if (it.lock || it.dis) { x.fillStyle = 'rgba(40,30,20,.45)'; x.beginPath(); x.arc(cx + 25, cy + 28, 19, 0, 7); x.fill(); } }
      else { K.fix('ui_crest_disc', cx + 6, cy + 9, 38, 38); x.fillStyle = it.lock ? 'rgba(60,50,40,.85)' : it.sel ? '#9a2a1c' : '#5a2a14'; x.beginPath(); x.arc(cx + 25, cy + 28, 15, 0, 7); x.fill(); G.txt(it.gl, cx + 25, cy + 29, 15, '#f6ecd6', 'center', G.FONT_S, 900); }
      const two = !!((it.cost && !it.lock) || it.cost2 || it.spc), ax = cx + 46, aw = cw - 46 - 6, fs = Math.min(13, Math.floor(aw / Math.max(1, it.n.length)));   /* 名稱在圓章右側區域置中；只有一行時對齊圓章中心 */
      G.txt(it.n, ax + aw / 2, two ? cy + 20 : cy + 29, fs, it.dis && !it.sel ? '#8a7f70' : ink, 'center', G.FONT_S, 900);
      if (it.cost && !it.lock) { const t = String(it.cost[1]), w = 14 + t.length * 6.6; K.icon(it.cost[0], ax + aw / 2 - w / 2 + 6, cy + 39, 12); G.txt(t, ax + aw / 2 + w / 2, cy + 39, 11, it.poor ? '#b8352a' : '#854f0b', 'right', G.FONT_S, 900); }   /* 價格整組置中在名稱下方 */
      else if (it.spc) { const t = String(it.spc), w = 16 + t.length * 6.6, x0 = ax + aw / 2 - w / 2; x.fillStyle = '#7a4ac0'; x.beginPath(); x.arc(x0 + 6, cy + 39, 6, 0, 7); x.fill(); G.txt('靈', x0 + 6, cy + 39.5, 8, '#fff', 'center', G.FONT_S, 900); G.txt(t, x0 + w, cy + 39, 11, it.poor ? '#b8352a' : '#6a3aa8', 'right', G.FONT_S, 900);
        const AT = { yari: '槍', tate: '盾', yumi: '弓', teppo: '砲', nin: '忍', musha: '武', rei: '靈', kyo: '巨' }; x.fillStyle = 'rgba(58,36,18,.85)'; G.rr(cx + 4, cy + 4, 15, 15, 3); x.fill(); G.txt(AT[it.at] || '', cx + 11.5, cy + 12, 10, '#f0d896', 'center', G.FONT_S, 900);   /* 屬性小章 */
        if (it.star) G.txt('★', cx + cw - 9, cy + 10, 10, '#d8a830', 'center', G.FONT_S, 900); }
      else if (it.cost2) { const t = String(it.cost2[0][1]), w = 27 + t.length * 6.6, x0 = ax + aw / 2 - w / 2; it.cost2.forEach(([ic], j) => K.icon(ic, x0 + 6 + j * 13, cy + 39, 12)); G.txt(t, x0 + w, cy + 39, 11, '#854f0b', 'right', G.FONT_S, 900); }   /* 修繕：木、石各 100（圖示＋數字） */
      if (it.lock) { x.fillStyle = 'rgba(40,32,26,.5)'; G.rr(cx + 3, cy + 3, cw - 6, ch - 6, 5); x.fill(); K.icon('ui_slot_lock_icon', cx + 37, cy + 40, 14); }   /* 鎖在家紋圓右下（只用圖示，不寫字） */
      else if (it.dis && !it.sel) { x.fillStyle = 'rgba(60,50,40,.4)'; G.rr(cx + 3, cy + 3, cw - 6, ch - 6, 5); x.fill(); if (it.cd > 0) G.txt(Math.ceil(it.cd / 60) + '″', cx + 25, cy + 29, 13, '#ffe9a8', 'center', G.FONT_S, 900); } });
    x.restore();
    if (mx > 0) { const bh = vp[3] * vp[3] / hc, by = vp[1] + (vp[3] - bh) * off / mx; x.fillStyle = 'rgba(240,216,150,.18)'; G.rr(px + pw - 8, vp[1], 3, vp[3], 2); x.fill(); x.fillStyle = 'rgba(240,216,150,.7)'; G.rr(px + pw - 8, by, 3, bh, 2); x.fill(); } }
  /* 畫：頭像列、軍令、8 鍵、搖桿 */
  CT.draw = function (S) { const c = S.ctl, x = G.ctx, g = c.g; L.keys = keyLayout(); L.por = []; L.ml = [];
    const gs = S.gen.filter(q => q.side === c.si), n = gs.length, sz = 34, x0 = G.LW / 2 - (n * (sz + 6) - 6) / 2, y0 = S.sg ? 44 : 34;
    gs.forEach((q, i) => { const px = x0 + i * (sz + 6); L.por.push({ g: q, r: [px, y0, sz, sz + 6] }); x.save(); x.globalAlpha = alive(q) ? 1 : 0.4; TK.PORT.draw(q.n, px, y0, sz, sz); x.restore();
      x.strokeStyle = q === g ? '#e8c25a' : 'rgba(20,14,10,.8)'; x.lineWidth = q === g ? 2.5 : 1; x.strokeRect(px, y0, sz, sz);
      x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(px, y0 + sz + 1, sz, 3); x.fillStyle = '#7ed06a'; x.fillRect(px, y0 + sz + 1, sz * Math.max(0, q.hp / q.max), 3);
      if (c.swT > 0 && q !== g && alive(q)) { x.fillStyle = 'rgba(10,8,6,.55)'; x.fillRect(px, y0, sz, sz * c.swT / SWCD); } });
    /* 軍令 */
    /* 軍令（2B-3c 重做）：黑金名牌「軍令」→ 展開木牌直列；購器／購設＝左側漆盒面板（器具圖、名稱、金價），冷卻蓋暗、買不了灰掉 */
    /* 軍令（2B-3c 第 2 版）：黑金名牌 → 3 顆木牌（行動／軍略／購買）→ 左側漆盒面板，卡片 3 欄、可上下拖曳捲動 */
    const K = TK.KIT, ink = '#3a2412', mr = L.menu = [G.LW - 92, 40, 86, 30];
    if (!K.h3('ui_title_plate', mr[0], mr[1], mr[2], mr[3])) { x.fillStyle = 'rgba(18,12,10,.8)'; G.rr(mr[0], mr[1], mr[2], mr[3], 5); x.fill(); }
    G.txt('軍令', mr[0] + mr[2] / 2, mr[1] + mr[3] / 2 + 1, 13, c.menu ? '#ffe9a8' : '#f0d896', 'center', G.FONT_S, 900);
    L.pane = null; L.tabs = []; L.items = [];
    if (c.menu) { const tabs = [['act', '行動'], ['strat', '軍略'], ['yk', '召喚']]; if (BT().wiOf && BT().wiOf(S, c.si).length) tabs.push(['wi', '道具']); if (S.sg) tabs.push(['buy', '購買']);
      tabs.forEach(([k, t], i) => { const r = [mr[0] + 4, mr[1] + 34 + i * 30, 78, 26], on = c.pane === k; L.ml.push({ r, pane: k });
        if (!K.h3(on ? 'ui_btn_wood_sel' : 'ui_btn_wood_n', r[0], r[1], r[2], r[3])) { x.fillStyle = on ? 'rgba(150,40,30,.88)' : 'rgba(18,12,10,.78)'; G.rr(r[0], r[1], r[2], r[3], 5); x.fill(); }
        G.txt(t, r[0] + r[2] / 2, r[1] + r[3] / 2 + 1, 12, on ? '#7a1e10' : ink, 'center', G.FONT_S, 900); });
      if (c.pane) drawPane(S, c, x, K, ink, mr); }
    if (c.pick) G.txt('點選要集中攻擊的目標', G.LW / 2, y0 + sz + 22, 12, '#ffd27a', 'center', G.FONT_S, 900);
    if (!g) return;
    /* 搖桿 */
    if (c.stick) { const s = c.stick, dx = s.x - s.ox, dy = s.y - s.oy, m = Math.hypot(dx, dy), k = m > 40 ? 40 / m : 1; x.globalAlpha = 0.28; x.fillStyle = '#fff'; x.beginPath(); x.arc(s.ox, s.oy, 42, 0, 7); x.fill(); x.globalAlpha = 0.6; x.beginPath(); x.arc(s.ox + dx * k, s.oy + dy * k, 18, 0, 7); x.fill(); x.globalAlpha = 1; }
    /* 8 鍵 */
    const GL = skOf(g); for (const q of L.keys) { if (q.s !== undefined) q.n = GL[q.s].n; const cdv = q.s !== undefined ? g.sk[q.s] / (GL[q.s].cd * FR) : q.k === 'k' ? g.dcd / 60 : q.k === 'l' ? g.scd / 240 : 0, rdy = q.u ? g.ub >= 100 : cdv <= 0;
      x.fillStyle = q.k === 'j' ? 'rgba(120,30,24,.82)' : 'rgba(18,12,10,.72)'; x.beginPath(); x.arc(q.x, q.y, q.r, 0, 7); x.fill();
      x.strokeStyle = rdy ? '#e8c25a' : 'rgba(232,194,90,.35)'; x.lineWidth = q.k === 'j' ? 2.5 : 1.5; x.beginPath(); x.arc(q.x, q.y, q.r, 0, 7); x.stroke();
      if (cdv > 0) { x.fillStyle = 'rgba(0,0,0,.55)'; x.beginPath(); x.moveTo(q.x, q.y); x.arc(q.x, q.y, q.r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * cdv); x.closePath(); x.fill(); }
      if (q.u) { x.strokeStyle = '#ffcf5a'; x.lineWidth = 3; x.beginPath(); x.arc(q.x, q.y, q.r - 2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, g.ub / 100)); x.stroke(); }
      G.txt(q.n, q.x, q.y + 1, q.k === 'j' ? 16 : q.n.length > 1 ? 10 : 12, rdy ? '#f6ecd6' : '#9a8f80', 'center', G.FONT_S, 900); } };
  CT.on = () => { const S = BT() && BT().b; return !!(S && S.ctl); };
})();
}));

/* ■ 414_tk_battle_ui
 * 說明    : 天下爭霸——戰鬥畫面。回合結束後，跟玩家有關的仗一場一場跳出「開戰」面板：
 *           雙方勢力、兵力、武將、戰力比 →「觀戰」進即時戰鬥（×1／×2／×4、我方可撤退），或「快進」直接算結果。
 *           戰場底圖：據點地圖（sites.json 的 sc，對到 a/m/ 底圖，可走範圍＝bf）；沒有地圖的用合戰地圖。
 *           兵：依陣營風格選圖集（日本足輕；北歐英靈兵；哥德＝北歐換色；中國、希臘新圖到之前用日本兵換色）；野怪用鬼兵。
 *           每個小隊畫 3 人；腳下勢力色圈、隊長頭上小旗；武將用自己的圖集，頭上名牌與血條。
 *           攻城（2B-2）：大合戰用 a/tk/war 的地形合戰圖（3000 寬，高度塞滿、鏡頭自動跟前線，左右拖曳可手動看 3 秒），小合戰用據點原圖；
 *           城牆：斜放方塊牆由程式畫（外牆面＋近端面＋頂面＋垛口，城門有門扇與門樓、凸出段有小櫓），顏色依區文化＋城防等級，地面影子落在牆右側，
 *           牆內側的弓、鐵砲守兵畫在牆頂上；打破＝碎石、輕傷疊裂痕（第四批新圖到了再換成圖）；
 *           防禦設施：日本用本傳合戰圖（x2_war），物見櫓、大筒有異國版，竹束西式三國用木盾牆；攻城器具 Lv1 用本傳合戰圖、投石車用新圖；
 *           本陣、兵營、兵站用 a/war 營地圖；本陣外圈虛線＋占領進度條；頂列中間顯示剩餘設施數或占領秒數；底部小地圖條（牆、雙方、鏡頭範圍）。
 *           親自操作（2B-3a）：開戰面板多「親自操作」；操作中武將腳下金圈、閃身半透明；放招時依動作種類從圖集挑動作（actNames）；
 *           刀光、旋風圈、奧義、殘影、遠擊光球；頭像列、軍令、8 鍵、搖桿由 411 畫；大合戰鏡頭跟著操作中的武將；操作時固定 ×1 速度。
 *           全部仗打完 → 一次顯示戰報。
 * 依賴    : 409（TK.BAT）、413（TK.UI 的面板與按鈕）、12_anim（G.ANIM）、86_fx2（VX.x2 合戰圖集）、402（家紋、勢力色、M.img）、407（肖像）、408（介面元件）
 */
G.MOD(3450, '414_tk_battle_ui', (function () {
  'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, BT = TK.BAT, W = TK.WAR = { speed: 2, ev: [] };
  const ctx = () => G.ctx, U = () => TK.UI, H = () => TK.UI.h, M = () => TK.MAP, K = () => TK.KIT;
  /* ---------- 兵的圖集 ---------- */
  const STY = { tenkyo: 'cn', kokko: 'cn', kyoju: 'cn', shinno: 'cn', kunlun: 'cn', saki: 'cn', kyuri: 'cn', norse: 'no', vamp: 'go', greek: 'gr' };
  const SPR = G.DATA['414_tk_battle_ui'].SPR;
  const FILT = { cn: 'hue-rotate(-25deg) saturate(1.35)', gr: 'sepia(.45) hue-rotate(-12deg) saturate(1.5) brightness(1.05)', go: 'hue-rotate(205deg) saturate(.75) brightness(.85)' };
  function sprKey(f, k) { if (!f) return SPR.wild[k] || 'e:kioni'; const s = STY[f] || 'jp'; return ((s === 'no' || s === 'go') ? SPR.no : SPR[s] || SPR.jp)[k]; }
  /* 異國兵種：發射點（相對腳底，÷ 站姿高 405）、攻擊命中時間對齊 409 的 0.45×700ms、走路依實際速度播 */
  const REL = { tk_cn_bow: [147, 316], tk_gr_bow: [106, 306], tk_cn_gun: [198, 294], tk_gr_gun: [227, 324] };
  function tkMs(key, e, st, ms, dk) { const u = key && key.startsWith('tk_') && unit(key); if (!u || !u.act) return null;
    if (st === 'atk') { const r = u.act.attack; if (!r || r.hit === undefined) return null; const hT = r.f.slice(0, r.hit).reduce((a, f) => a + f[6], 0), D = r.f.reduce((a, f) => a + f[6], 0), H = 700 * 0.45;
      return [ms < H ? ms * hT / H : hT + (ms - H) * (D - hT) / (700 - H), null]; }
    if (st === 'walk') { const r = u.act.walk; if (!r || !r.step) return null; const D = r.f.reduce((a, f) => a + f[6], 0), stepMap = r.step / u.vm * (G.HERO_H || 64) * dk; return [ms * D * (e.sp || 1.2) * 0.06 / stepMap, null]; }
    if (st === 'idle' && e.rg && u.act.reload && e.cd > 0 && e.cdMax) { const ms2 = (e.cdMax - e.cd) * 16.67, D = u.act.reload.f.reduce((a, f) => a + f[6], 0); if (ms2 < D) return [ms2, { an: 'reload', k: 'atk' }]; }   /* 火銃、腹弩：開火後播裝填 */
    return null; }
  const filtOf = f => (f && !SPR[STY[f]] ? FILT[STY[f]] || '' : '');   /* 有專屬兵圖的國家不再調色 */
  const UN = {};
  function unit(key) { if (UN[key] !== undefined) return UN[key]; UN[key] = null; const A = G.ANIM; if (!A) return null;
    const e = key.startsWith('e:'), k = e ? key.slice(2) : key, EI = e && G.ENEMY_IDX && G.ENEMY_IDX[k], id = e ? 'e_' + k : k;
    if (e && !EI) return null;
    (A.get(id) ? Promise.resolve(A.get(id)) : A.load(id, EI ? JSON.parse(JSON.stringify(EI)) : undefined)).then(u => { UN[key] = u; }, () => {}); return null; }
  /* r3.821：給軍事畫面用的兵種站姿（腳底在 x,y，高 h）；圖集還沒載完回傳 false */
  W.unitPic = (f, k, x, y, h) => drawUnit(sprKey(f, k), 'idle', 0, 0, x, y, h, 1, filtOf(f));   /* r3.827：介面上的兵種固定第一格，不動（Laymu） */
  function rec(u, st) { const a = u.act || {}, ks = Object.keys(a), pick = re => ks.find(k => re.test(k));
    const nm = st === 'atk' ? (a.attack ? 'attack' : a.atk1 ? 'atk1' : pick(/attack1?$|atk1$/) || pick(/attack|atk/)) : st === 'walk' ? (a.walk ? 'walk' : a.run ? 'run' : pick(/walk|run|move/)) : st === 'death' ? (a.death ? 'death' : a.down ? 'down' : pick(/death|down|die/)) : st === 'hurt' ? (a.hit ? 'hit' : a.hurt ? 'hurt' : pick(/hit|hurt/) || (a.idle ? 'idle' : ks[0])) : (a.idle ? 'idle' : pick(/idle|stand/));
    return a[nm] || a.idle || a[ks[0]]; }
  /* 大小照本傳合戰：主角身高 HERO_H × 遠近係數 ÷ 圖集的 vm（敵人）／refE／refH，再乘動作自己的比例 k */
  const baseH = u => u.vm || u.refE || u.refH || 140;
  /* 武將放招：依動作種類從圖集挑動作（普攻＝attack／atk／n 系列輪流；技能、奧義＝其他招式動作） */
  function actNames(u) { if (u._an) return u._an; const ks = Object.keys(u.act || {}), bad = /(idle|walk|run|move|hurt|hit|death|dead|down|stand|_cue|_tell|^fx_|_fx|guard_loop|sleep|talk|wait_loop)/i;
    const atk = ks.filter(k => /^(attack\d*|atk\d*|n\d|normal_?\d*|attack_?\d+)$/i.test(k)), sk = ks.filter(k => !bad.test(k) && !atk.includes(k)), ult = sk.find(k => /ultimate|final|enrage|roar|howl|magax/i.test(k));
    return (u._an = { atk: atk.length ? atk : sk.slice(0, 1), sk: sk.length ? sk : atk, ult: ult || sk[sk.length - 1] || atk[0] }); }
  function actRec(u, a) { if (a.an && u.act[a.an]) return u.act[a.an]; const N = actNames(u), nm = a.k === 'atk' ? N.atk[a.i % Math.max(1, N.atk.length)] : a.k === 'ult' ? N.ult : a.k === 'dodge' || a.k === 'blink' ? null : N.sk[a.i % Math.max(1, N.sk.length)]; return nm && u.act[nm]; }
  function drawUnit(key, st, ms, durMs, x, y, hpx, face, filt, alpha, act) { const u = unit(key); if (!u) return false; const r = (act && actRec(u, act)) || rec(u, act && (act.k === 'dodge' || act.k === 'blink') ? 'walk' : st); if (!r) return false;
    const fr = G.ANIM.frameAt(r, ms, durMs), c = ctx(); if (filt) c.filter = filt; G.ANIM.draw(u, fr, x, y, hpx / baseH(u) * (r.k || 1), face < 0, alpha); if (filt) c.filter = 'none'; return true; }
  function sashimono(x, y, face, col, h) { const c = ctx(), bx = x - face * h * 0.16, top = y - h * 1.28;   /* 背旗（勢力色），同合戰的指物旗位置 */
    c.strokeStyle = '#3a2a1a'; c.lineWidth = Math.max(1, h * 0.03); c.beginPath(); c.moveTo(bx, y - h * 0.55); c.lineTo(bx, top); c.stroke();
    c.fillStyle = col; c.fillRect(bx - (face > 0 ? h * 0.2 : 0), top, h * 0.2, h * 0.3); }
  /* ---------- 戰場座標 → 畫面 ---------- */
  let MAPI = {}; function mapImg(F) { const src = (F.big ? 'a/tk/war/' : 'a/m/') + F.sc + '.webp?v=' + G.VER; let i = MAPI[src]; if (!i) { i = MAPI[src] = new Image(); i.src = src; } return i.complete && i.naturalWidth ? i : null; }
  /* 大合戰圖（3000 寬）：高度塞滿、左右用鏡頭捲動（自動跟著前線，拖曳可手動看，3 秒後回自動） */
  /* 戰場畫滿整個畫面（頂部資訊改成角落小牌，不再整條擋住）；小合戰：寬度塞滿，上下在底圖範圍內置中 */
  /* 鏡頭遠近：W.z＝1 遠（原本整體畫面）、1.6 中、2.3 近；中、近以焦點（操作中武將或前線）為中心，可拖曳、雙指縮放 */
  W.z = W.z || 1; const ZL = [['遠', 1], ['中', 1.6], ['近', 2.3]];
  function zgeo(F, k0, depth) { const k = k0 * W.z, vw = G.LW / k, vh = G.LH / k, big = F.big, lo = big ? F.vy0 : 0, hi = big ? F.vy1 : F.bf[5];
    const vx = vw >= F.bf[4] ? (F.bf[4] - vw) / 2 : cl(W.fx - vw / 2, 0, F.bf[4] - vw), vy = vh >= hi - lo ? lo + (hi - lo - vh) / 2 : cl(W.fy - vh / 2, lo, hi - vh);
    return { F, k, cam: vx, toS: (x, y) => [(x - vx) * k, (y - vy) * k], fromS: (x, y) => [x / k + vx, y / k + vy], depth }; }
  function k0Of(F) { if (F.big) return G.LH / (F.vy1 - F.vy0); const L0 = BT.b.sg && BT.b.sg.lines[0], ya = Math.min(F.y0, L0 && L0.ya || F.y0), yb = Math.max(F.y1, L0 && L0.yb || F.y1); return Math.min(G.LW / (F.x1 - F.x0), G.LH / (yb - ya + 110)); }
  function geo() { const F = BT.b.F, depth = y => 0.85 + 0.3 * (y - F.y0) / Math.max(1, F.y1 - F.y0);
    if (W.z > 1.01) { if (W.fx == null) focus(BT.b, 1); return zgeo(F, k0Of(F), depth); }
    if (F.big) { const k = G.LH / (F.vy1 - F.vy0), cam = W.cam; return { F, k, cam, toS: (x, y) => [(x - cam) * k, (y - F.vy0) * k], fromS: (x, y) => [x / k + cam, y / k + F.vy0], depth }; }
    const L0 = BT.b.sg && BT.b.sg.lines[0], ya = Math.min(F.y0, L0 && L0.ya || F.y0), yb = Math.max(F.y1, L0 && L0.yb || F.y1);
    const k = Math.min(G.LW / (F.x1 - F.x0), G.LH / (yb - ya + 110)), vw = G.LW / k, vh = G.LH / k, cx = (F.x0 + F.x1) / 2, cy = (ya + yb) / 2;   /* 寬或高塞得下整個戰場（小合戰的牆要整條看得到） */
    const vx = vw >= F.bf[4] ? (F.bf[4] - vw) / 2 : cl(cx - vw / 2, 0, F.bf[4] - vw), vy = vh >= F.bf[5] ? (F.bf[5] - vh) / 2 : cl(cy - vh / 2, 0, F.bf[5] - vh);
    return { F, k, cam: vx, toS: (x, y) => [(x - vx) * k, (y - vy) * k], fromS: (x, y) => [x / k + vx, y / k + vy], depth }; }
  W.geo = () => BT.b ? geo() : null;
  /* 焦點：操作中武將，否則我方（或攻方）前線；y 取該方士兵平均 */
  function focus(S, snap) { const F = S.F, si = S.ctl ? S.ctl.si : 0; let tx, ty; if (S.ctl && S.ctl.g && S.ctl.g.hp > 0) { tx = S.ctl.g.x; ty = S.ctl.g.y; }
    else { const A = S.men.concat(S.gen).filter(u => u.side === si && u.hp > 0); if (!A.length) { tx = (F.x0 + F.x1) / 2; ty = (F.y0 + F.y1) / 2; } else { const xs = A.map(u => u.x).sort((a, b) => si ? a - b : b - a); tx = xs[Math.min(xs.length - 1, 2)] + (si ? -120 : 120); ty = A.reduce((a, u) => a + u.y, 0) / A.length; } }
    if (snap || W.fx == null) { W.fx = tx; W.fy = ty; } else { W.fx += (tx - W.fx) * 0.08; W.fy += (ty - W.fy) * 0.08; } }
  W.setZ = function (z) { const S = BT.b; W.z = cl(z, 1, 2.6); if (S && W.z > 1.01 && W.fx == null) focus(S, 1); };
  W.zoom = function (f) { W.setZ(W.z * f); W.man = 120; };
  function camStep() { const S = BT.b, F = S.F; if (W.z > 1.01) { if (W.man > 0) W.man--; else focus(S); return; } if (!F.big) return; const k = G.LH / (F.vy1 - F.vy0), vw = G.LW / k, mx = F.bf[4] - vw;
    if (W.man > 0) W.man--; else if (S.ctl && S.ctl.g) { W.cam += (cl(S.ctl.g.x - vw * 0.45, 0, mx) - W.cam) * 0.12; }
    else { const A = S.men.concat(S.gen).filter(u => u.side === 0 && u.hp > 0).map(u => u.x).sort((a, b) => b - a), fr = A.length ? A[Math.min(A.length - 1, 2)] : F.x0;
      W.cam += (cl(fr + 220 - vw * 0.6, 0, mx) - W.cam) * 0.05; }
    W.cam = cl(W.cam, 0, mx); }
  W.pan = function (dx, dy) { const S = BT.b; if (!S) return; if (W.z > 1.01) { const k = k0Of(S.F) * W.z; W.fx -= dx / k; W.fy -= (dy || 0) / k; W.man = 180; return; } if (!S.F.big) return; const k = G.LH / (S.F.vy1 - S.F.vy0); W.cam = cl(W.cam - dx / k, 0, S.F.bf[4] - G.LW / k); W.man = 180; };
  const cl = G.FN.clamp;
  function drawBg(g) { const c = ctx(), F = g.F, im = mapImg(F); c.fillStyle = '#1a1612'; c.fillRect(0, 0, G.LW, G.LH);
    if (im) { const [x, y] = g.toS(0, 0); c.drawImage(im, x, y, F.bf[4] * g.k, F.bf[5] * g.k); }
    c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(0, 0, G.LW, G.LH); }
  /* ---------- 攻城物件 ---------- */
  const X2 = () => G.VX && G.VX.x2 && G.VX.x2('x2_war');
  function x2(n, fi, x, y, hpx, k, o) { const u = X2(), R = u && u.fx && u.fx[n]; if (!R) return false; const fr = R.f[Math.min(R.f.length - 1, fi | 0)], sc = o && o.H ? o.H / R.f[0][3] : hpx * k / (u.pph || 160), c = ctx();   /* o.H＝指定畫面高度 */
    c.save(); if (o && o.a !== undefined) c.globalAlpha *= o.a; if (o && o.filt) c.filter = o.filt; c.translate(x, y); if (o && o.flip) c.scale(-1, 1);
    c.drawImage(u.imgs[fr[7] || 0], fr[0], fr[1], fr[2], fr[3], -fr[4] * sc, -fr[5] * sc, fr[2] * sc, fr[3] * sc); c.restore(); return true; }
  const nF = n => { const u = X2(), R = u && u.fx && u.fx[n]; return R ? R.f.length : 0; };
  function art(n, x, y, sc, ax, ay, o) { const im = M().img(n, 'war'); if (!im) return false; const c = ctx(); c.save(); if (o && o.a !== undefined) c.globalAlpha *= o.a; if (o && o.filt) c.filter = o.filt;
    c.drawImage(im, x - ax * sc, y - ay * sc, im.naturalWidth * sc, im.naturalHeight * sc); c.restore(); return true; }
  let WARI = {}; function warImg(n) { let i = WARI[n]; if (!i) { i = WARI[n] = new Image(); i.src = 'a/war/' + n + '.webp?v=' + G.VER; } return i.complete && i.naturalWidth ? i : null; }
  const CAMPA = { base: ['fort_ours', [246, 698, 770, 1024], 300], camp: ['camp_shelter', [384, 808, 666, 1024], 200], depot: ['camp_bundles', [452, 949, 572, 1024], 110] };
  function camp(k, x, y, g, o) { const [n, bb, w] = CAMPA[k], im = warImg(n); if (!im) return false; const sc = w * g.k / (bb[2] - bb[0]), c = ctx(); c.save(); if (o && o.filt) c.filter = o.filt; if (o && o.a !== undefined) c.globalAlpha *= o.a;
    c.drawImage(im, bb[0], bb[1], bb[2] - bb[0], bb[3] - bb[1], x - (bb[2] - bb[0]) * sc / 2, y - (bb[3] - bb[1]) * sc, (bb[2] - bb[0]) * sc, (bb[3] - bb[1]) * sc); c.restore(); return true; }
  const DEAD = 'grayscale(1) brightness(.55)', DX2 = { fence: ['war_fence', 0.95], abatis: ['war_abatis', 1], bamboo: ['war_bamboo', 1], tower: ['war_tower', 0.78], cannon: ['war_cannon', 1.74], brazier: ['war_brazier', 0.9], banner: ['war_banner_ours', 0.9], caltrop: ['war_caltrop', 1], oil: ['war_oil', 0.75], ricepile: ['war_ricepile', 0.85] };
  function hpBar(x, y, w, r, col) { const c = ctx(); c.fillStyle = 'rgba(10,8,12,.72)'; c.fillRect(x - w / 2 - 1, y - 1, w + 2, 5); c.fillStyle = col; c.fillRect(x - w / 2, y, w * r, 3); }
  /* ---------- 斜放方塊牆（程式畫；新圖到之前用） ---------- */
  const WHT = [70, 90, 100, 120, 140], GHT = [150, 180, 200, 230, 260];   /* 牆身、城門高度（地圖像素） */
  const MATC = { jp: [[150, 112, 72], [140, 104, 66], [226, 220, 206], [160, 150, 132], [172, 162, 142]], cn: [[150, 118, 70], [128, 96, 62], [196, 164, 112], [128, 132, 138], [118, 122, 130]],
    no: [[128, 98, 64], [112, 86, 58], [120, 108, 82], [138, 132, 122], [124, 118, 108]], go: [[96, 82, 70], [78, 66, 58], [112, 100, 88], [104, 104, 110], [92, 92, 100]], gr: [[150, 118, 80], [136, 106, 72], [204, 174, 134], [214, 208, 192], [230, 226, 214]] };
  const ROOFC = { jp: [58, 64, 78], cn: [74, 80, 70], no: [96, 78, 52], go: [56, 54, 66], gr: [168, 92, 62] };
  const rgb = (c, k) => 'rgb(' + c.map(v => Math.max(0, Math.min(255, Math.round(v * k)))).join(',') + ')';
  function poly(c, P, fill, stroke) { c.beginPath(); P.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.fillStyle = fill; c.fill(); if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1; c.stroke(); } }
  /* 一塊斜放方塊：遠端 y0、近端 y1，左（攻方）厚 hl、右 hr，高 h；畫看得到的面：外牆面（左下）、近端面、頂面 */
  function block(S, g, L, y0, y1, hl, hr, h, col, o) { const c = ctx(), LX = BT.LX, k = g.k, up = (q, hh) => [q[0], q[1] - hh * k];
    const A = g.toS(LX(L, y0) - hl, y0), B = g.toS(LX(L, y0) + hr, y0), C = g.toS(LX(L, y1) + hr, y1), D = g.toS(LX(L, y1) - hl, y1);
    poly(c, [D, A, up(A, h), up(D, h)], rgb(col, 0.86), 'rgba(40,28,18,.35)');   /* 外牆面 */
    if (o && o.lines) { c.strokeStyle = rgb(col, 0.7); c.lineWidth = 1; c.beginPath();
      if (o.wood) for (let t = 0.08; t < 1; t += 0.11) { const p0 = [D[0] + (A[0] - D[0]) * t, D[1] + (A[1] - D[1]) * t]; c.moveTo(p0[0], p0[1]); c.lineTo(p0[0], p0[1] - h * k); }
      else for (let hh = 12; hh < h; hh += 14) { const a1 = up(D, hh), a2 = up(A, hh); c.moveTo(a1[0], a1[1]); c.lineTo(a2[0], a2[1]); }
      c.stroke(); }
    poly(c, [D, C, up(C, h), up(D, h)], rgb(col, 0.72), 'rgba(40,28,18,.35)');   /* 近端面 */
    poly(c, [up(A, h), up(B, h), up(C, h), up(D, h)], o && o.roof ? rgb(o.roof, 1) : rgb(col, 1.12), 'rgba(40,28,18,.35)');   /* 頂面 */
    if (o && o.cren) { const n = Math.max(2, Math.round((y1 - y0) / 26)); for (let i = 0; i < n; i++) { const ya = y0 + (y1 - y0) * (i + 0.2) / n, yb = y0 + (y1 - y0) * (i + 0.62) / n, a = g.toS(LX(L, ya) - hl, ya), b2 = g.toS(LX(L, yb) - hl, yb), w = 7 * k * 2;   /* 垛口 */
      poly(c, [up(b2, h), up(a, h), up(a, h + o.cren), up(b2, h + o.cren)], rgb(col, 0.92)); poly(c, [up(a, h + o.cren), up(b2, h + o.cren), [up(b2, h + o.cren)[0] + w, up(b2, h + o.cren)[1]], [up(a, h + o.cren)[0] + w, up(a, h + o.cren)[1]]], rgb(col, 1.15)); } }
    return { A, B, C, D, up }; }
  function wallShadow(S, g) { const c = ctx(), sg0 = S.sg, LX = BT.LX; c.fillStyle = 'rgba(30,20,8,.22)';
    for (const L of sg0.lines) { const sg = L.tier ? { tier: L.tier } : sg0, H = WHT[sg.tier - 1]; for (const p of L.P) { if (p.hp <= 0) continue; const [y0, y1] = span(S, p); if (y1 <= y0) continue; const h = (p.g ? GHT[sg.tier - 1] : H + (p.t ? 20 : 0)) * 0.55;
      const B = g.toS(LX(L, y0) + p.hr, y0), C = g.toS(LX(L, y1) + p.hr, y1), B2 = g.toS(LX(L, y0) + p.hr + h, y0 - h * 0.1), C2 = g.toS(LX(L, y1) + p.hr + h, y1 - h * 0.1);
      poly(c, [B, C, C2, B2], c.fillStyle); } } }
  /* 畫的範圍：大合戰 590–1210；小合戰到地圖可走範圍的上下緣 */
  function span(S, p) { const F = S.F, a = F.big ? 590 : (p.L.ya || F.y0) - 10, g = W.geoOv || W.geo(),   /* geoOv：本傳引擎合戰（432）用地圖座標畫 */ bot = g ? g.fromS(0, G.LH)[1] + 60 : (F.big ? 1210 : (p.L.yb || F.y1) + 10);   /* 近端一律畫到畫面下緣外，牆不在畫面中斷 */
    const last = !p.L.P.some(q => q.bot > p.bot); return [Math.max(p.top, a), last ? Math.max(p.bot, bot) : Math.min(p.bot, bot)]; }
  /* ---------- 城牆貼圖（wall-feature-v2）：有圖的文化／階級用貼圖，其他照舊程式畫 ----------
   * 每件：近端錨點 n、遠端錨點 f（畫布像素）；1 像素＝0.5 地圖像素。依牆段實際長度做仿射（沿牆方向伸縮、高度不變），由遠到近畫。 */
  /* 五文化 × 五階（assets_Q3.json）：[材質, 平台頂點 platformAnchor, 走道高, 平台高]（地圖像素） */
  const WSD = G.DATA['414_tk_battle_ui'].WSD;
  const WSP = {}; for (const k in WSD) { const [m, top, wh, ph] = WSD[k], t = k.slice(0, 2) + '_' + k[2] + '_' + m;
    WSP[k] = { b: 'wl/', wall: 'wall_' + t, gate: 'gate_' + t, tower: 'tower_' + t, endF: 'wallend_' + t + '_far', endN: 'wallend_' + t + '_near', A: { wall: [[210, 660], [88, 340]], gate: [[260, 836], [138, 516]], tower: [[320, 740], [198, 420]] }, top, wh, ph, px: 0.5, seg: 160 }; }
  const wset = sg => { const w = WSP[sg.sty + sg.tier]; if (!w || w.bad) return null; if (!w.ok) { const ks = ['wall', 'gate', 'tower']; let all = 1;   /* 整套到齊才換，避免半套貼圖半套方塊 */
      for (const k of ks) for (const st of ['_intact', '_breach']) { const im = M().img(w.b + w[k] + st, 'war'); if (!im) all = 0; }
      if (!M().img(w.b + w.gate + '_open', 'war')) all = 0; for (const k of ['endF', 'endN']) if (!M().img(w.b + w[k], 'war')) all = 0; if (!all) return null; w.ok = 1; } return w; };
  function tile(c, g, L, ya, yb, im, A, px) { const LX = BT.LX, N = g.toS(LX(L, yb), yb), Fp = g.toS(LX(L, ya), ya), ax = A[1][0] - A[0][0], ay = A[1][1] - A[0][1], bx = Fp[0] - N[0], by = Fp[1] - N[1], v = px * g.k;
    /* 解 M：M·(ax,ay)＝(bx,by)、M·(0,-1)＝(0,-v) */ const m11 = bx / ax, m21 = (by - v * ay) / ax;   /* 第二欄（垂直）：(0, v) */
    const e = N[0] - m11 * A[0][0], f = N[1] - m21 * A[0][0] - v * A[0][1]; c.save(); c.transform(m11, m21, 0, v, e, f); c.drawImage(im, 0, 0); c.restore(); return P => [m11 * P[0] + e, m21 * P[0] + v * P[1] + f]; }
  function sprPiece(S, p, g, w, y0, y1) { const c = ctx(), L = p.L, br = p.hp <= 0 ? '_breach' : p.op ? '_open' : '_intact',   /* p.op＝城門開著（432 openGate） */ im = n => M().img(w.b + n, 'war'), N = w.seg;
    /* r3.825：每件都照自己的真實長度畫（不再壓進畫面可見的那一截，鏡頭移動不會變形）；遠端超出戰場的整格不畫，近端延伸到畫面外的部分補一般牆段 */
    const P0 = p.top, P1 = p.bot, last = !L.P.some(q => q.bot > p.bot), first = !L.P.some(q => q.top < p.top);
    const run = (a, b2, nmF) => { if (b2 - a < 2) return; const n = Math.max(1, Math.round((b2 - a) / N)); for (let i = 0; i < n; i++) { const ya = a + (b2 - a) * i / n, yb = a + (b2 - a) * (i + 1) / n; if (yb < y0) continue; tile(c, g, L, ya, yb, im(nmF(i)), w.A.wall, w.px); } };
    if (last && y1 > P1 + 2) run(P1, y1, () => w.wall + '_intact');
    if (p.t) { const mp = tile(c, g, L, P0, P1, im(w.tower + br), w.A.tower, w.px); p._top = mp(w.top); return; }
    if (p.g) { tile(c, g, L, P0, P1, im(w.gate + br), w.A.gate, w.px); return; }   /* 小合戰原本把城門縮 0.8、兩端塞 10% 的直牆＝直牆被壓扁變形；改成照原尺寸 */
    run(P0, P1, i => p.hp <= 0 ? w.wall + br : first && i === 0 ? w.endF : w.wall + br); }
  function quad(g, L, y0, y1, hl, hr) { const LX = BT.LX, k = g.k; return { A: g.toS(LX(L, y0) - hl, y0), B: g.toS(LX(L, y0) + hr, y0), C: g.toS(LX(L, y1) + hr, y1), D: g.toS(LX(L, y1) - hl, y1), up: (q, hh) => [q[0], q[1] - hh * k] }; }
  function drawPiece(S, p, g) { const sg = p.L.tier ? Object.assign({}, S.sg, { tier: p.L.tier }) : S.sg, L = p.L, c = ctx(), [y0, y1] = span(S, p); if (y1 <= y0) return; const col = (MATC[sg.sty] || MATC.jp)[sg.tier - 1], roof = ROOFC[sg.sty] || ROOFC.jp, wood = sg.tier <= 2, H = WHT[sg.tier - 1];
    const w = wset(sg); if (w) { sprPiece(S, p, g, w, y0, y1); if (p.hp <= 0) return; const q = quad(g, L, y0, y1, p.hl, p.hr);
      if (p.hp < p.max) { const m = q.up([(q.A[0] + q.C[0]) / 2, (q.A[1] + q.C[1]) / 2], (p.g ? GHT[sg.tier - 1] : H + (p.t ? 20 : 0)) + 24); hpBar(m[0], m[1], 26, p.hp / p.max, '#e0b050'); }
      if (p.fl > 8) { const m = q.up([(q.A[0] + q.C[0]) / 2, (q.A[1] + q.C[1]) / 2], H * 0.5); c.globalAlpha = (p.fl - 8) / 16; c.fillStyle = '#fff4d8'; c.beginPath(); c.arc(m[0], m[1], 4, 0, 7); c.fill(); c.globalAlpha = 1; }
      return; }
    if (p.hp <= 0) { let r = (p.yc * 7) | 0; const rn = () => (r = (r * 16807) % 2147483647) / 2147483647;   /* 破口：碎石 */
      for (let i = 0; i < 14; i++) { const y = y0 + (y1 - y0) * rn(), x = BT.LX(L, y) + (rn() - 0.5) * (p.hl + p.hr), [sx, sy] = g.toS(x, y), rr = (4 + rn() * 7) * g.k * 2; c.fillStyle = rgb(col, 0.7 + rn() * 0.35); c.beginPath(); c.ellipse(sx, sy, rr, rr * 0.55, 0, 0, 7); c.fill(); }
      if (p.g) { const D = g.toS(BT.LX(L, y1) - p.hl, y1), A = g.toS(BT.LX(L, y0) - p.hl, y0); c.strokeStyle = 'rgba(60,40,24,.9)'; c.lineWidth = 3; c.beginPath(); c.moveTo(D[0] + 6, D[1] - 4); c.lineTo(A[0] + 10, A[1] + 2); c.stroke(); }
      return; }
    let q;
    if (p.g) { const GH = GHT[sg.tier - 1], bh = GH * 0.7; q = block(S, g, L, y0, y1, p.hl, p.hr, bh, col, { lines: 1, wood });
      const t0 = 0.28, t1 = 0.72, P0 = [q.D[0] + (q.A[0] - q.D[0]) * t0, q.D[1] + (q.A[1] - q.D[1]) * t0], P1 = [q.D[0] + (q.A[0] - q.D[0]) * t1, q.D[1] + (q.A[1] - q.D[1]) * t1], dh = bh * 0.72;   /* 門扇（外牆面） */
      poly(c, [P0, P1, q.up(P1, dh), q.up(P0, dh)], 'rgb(74,48,28)', 'rgba(20,12,6,.6)'); const m = [(P0[0] + P1[0]) / 2, (P0[1] + P1[1]) / 2]; c.strokeStyle = 'rgba(20,12,6,.8)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(m[0], m[1]); c.lineTo(m[0], m[1] - dh * g.k); c.stroke();
      const yc0 = y0 + (y1 - y0) * 0.12, yc1 = y1 - (y1 - y0) * 0.12; block(S, g, { x: L.x, yc: L.yc - bh * 0 }, yc0, yc1, p.hl * 0.7, p.hr * 0.7, GH, sg.tier >= 3 ? [218, 210, 194] : col, { roof });   /* 門樓 */ }
    else if (p.t) { q = block(S, g, L, y0, y1, p.hl, p.hr, H + 20, col, { lines: 1, wood, cren: 12 });
      if (sg.tier >= 2) block(S, g, { x: L.x - 35, yc: L.yc }, y0 + 30, y1 - 30, 34, 34, H + 52, sg.tier >= 3 ? [218, 210, 194] : col, { roof }); }   /* 凸出段上的小櫓 */
    else q = block(S, g, L, y0, y1, p.hl, p.hr, H, col, { lines: 1, wood, cren: wood ? 0 : 10 });
    if (p.hp < p.max * 0.6) { c.strokeStyle = 'rgba(20,12,8,.7)'; c.lineWidth = 1.5; const n2 = p.hp < p.max * 0.3 ? 3 : 2;   /* 輕傷：裂痕 */
      for (let i = 0; i < n2; i++) { const t = 0.25 + i * 0.25, a = [q.D[0] + (q.A[0] - q.D[0]) * t, q.D[1] + (q.A[1] - q.D[1]) * t]; c.beginPath(); c.moveTo(a[0], a[1] - 4); c.lineTo(a[0] + 4, a[1] - 18 * g.k * 2); c.lineTo(a[0] - 2, a[1] - 30 * g.k * 2); c.lineTo(a[0] + 3, a[1] - 46 * g.k * 2); c.stroke(); } }
    if (p.hp < p.max) { const m = q.up([(q.A[0] + q.C[0]) / 2, (q.A[1] + q.C[1]) / 2], (p.g ? GHT[sg.tier - 1] : H) + 24); hpBar(m[0], m[1], 26, p.hp / p.max, '#e0b050'); }
    if (p.fl > 8) { const m = q.up([(q.A[0] + q.C[0]) / 2, (q.A[1] + q.C[1]) / 2], H * 0.5); c.globalAlpha = (p.fl - 8) / 16; c.fillStyle = '#fff4d8'; c.beginPath(); c.arc(m[0], m[1], 4, 0, 7); c.fill(); c.globalAlpha = 1; } }
  /* 站在牆頂的守兵：弓、鐵砲貼著牆內側時，畫到牆頂上 */
  function onWall(S, u) { if (!S.sg || u.side !== 1 || !u.rg || u.hp <= 0) return null; for (const L of S.sg.lines) { const p = L.P.find(q => u.y >= q.top && u.y < q.bot); if (!p || p.hp <= 0 || p.g) continue; const X = BT.LX(L, u.y), d = u.x - X - p.hr; if (d > -2 && d < 16) return { p, X, h: (w => w ? (p.t ? w.ph : w.wh) : WHT[S.sg.tier - 1] + (p.t ? 20 : 0))(wset(S.sg)) }; }   /* 貼圖：走道 walkwayMid、平台 platformHeight（地圖像素） */ return null; }
  function drawBld(S, b, g) { const P0 = b.onP && b.onP.hp > 0 ? b.onP : null, sg = P0 && P0.L.tier ? Object.assign({}, S.sg, { tier: P0.L.tier }) : S.sg, w0 = P0 && wset(sg), [sx, sy] = P0 ? (w0 && P0._top ? P0._top : (q => [q[0], q[1] - (WHT[sg.tier - 1] + 20) * g.k])(g.toS(b.x, b.y))) : g.toS(b.x, b.y),   /* 放在凸出平台上的設施（炮台）：畫在平台頂 */ hpx = (G.HERO_H || 64) * g.depth(b.y) * g.k, dead = b.hp <= 0, o = dead ? { filt: DEAD, a: 0.6 } : null, sty = sg.sty;
    let ok = false, tw = null;   /* tw＝物見櫓實際畫的位置與高度（血條、閃光跟著） */
    if (b.k === 'camp' || b.k === 'depot') ok = camp(b.k, sx, sy, g, o);
    else if (b.k === 'tower') {   /* 物見櫓：站在凸出平台頂（貼圖的平台頂點／程式畫的平台高），沒有平台時放牆內地面、要高過牆 */
      const H = WHT[sg.tier - 1], T = H * 1.4 * g.k, x = sx, y = sy; tw = [x, y, T];   /* 物見櫓一律放牆內地面（不上平台） */
      ok = sty !== 'jp' ? art('def_tower_' + sty, x, y, T / 448, 256, 480, o) : x2('war_tower', dead ? 2 : b.hp < b.max * 0.5 ? 1 : 0, x, y, 0, 0, { H: T }); }
    else if (sty !== 'jp' && b.k === 'cannon') ok = art('def_' + b.k + '_' + sty, sx, sy, 1.8 * hpx / 456, 256, 480, o);   /* 依可見寬度（456）縮到 1.8 人寬，和日本炮台一致 */
    else if (b.k === 'bamboo' && sty !== 'jp' && sty !== 'cn') ok = art('def_bamboo_west', sx, sy, 1.0 * hpx / 456, 256, 480, o);
    if (!ok) { const D = DX2[b.k]; if (D) { const nf = nF(D[0]), anim = b.k === 'brazier' || b.k === 'banner', fi = anim ? Math.floor(S.t / 8) % Math.max(1, nf) : b.k === 'cannon' ? (dead ? 1 : 0) : nf >= 3 ? (dead ? 2 : b.hp < b.max * 0.5 ? 1 : 0) : 0;
        ok = x2(b.k === 'oil' && b.cd > 0 && b.shot ? 'war_oil_used' : b.k === 'brazier' && dead ? 'war_brazier_out' : D[0], fi, sx + (b.k === 'cannon' && !dead ? Math.max(0, 12 - (S.t - (b.shot || -99))) * 0.5 * g.k : 0), sy, hpx, D[1], (nf >= 3 && !anim) || b.k === 'cannon' ? null : o); } }
    if (!ok) { const c = ctx(); c.fillStyle = dead ? '#3a332c' : '#7a6248'; c.fillRect(sx - 10, sy - 26, 20, 26); }
    if (!dead && b.hp < b.max) { if (tw) hpBar(tw[0], tw[1] - tw[2] - 8, 30, b.hp / b.max, '#d8503c'); else hpBar(sx, sy - hpx * (b.k === 'camp' ? 2.4 : 1.25), 30, b.hp / b.max, '#d8503c'); }
    if (b.fl > 0 && !dead) { const c = ctx(); c.globalAlpha = b.fl / 30; c.fillStyle = '#fff'; c.beginPath(); c.arc(tw ? tw[0] : sx, tw ? tw[1] - tw[2] * 0.5 : sy - hpx * 0.6, 8, 0, 7); c.fill(); c.globalAlpha = 1; } }
  const ENGZ = { ladder: { w: 1.8 }, cart: { h: 1.1 }, ram: { h: 1.3 }, catapult: { h: 1.8 }, cannon: { h: 1.0 } };
  function drawEng(S, e, g) { const [sx, sy] = g.toS(e.x, e.y), hpx = (G.HERO_H || 64) * g.depth(e.y) * g.k, dead = e.hp <= 0 || e.st === 'dead', o = dead ? { a: Math.max(0, 1 - e.t / 120) } : null;
    if (dead && e.t > 120 && e.k !== 'cart' && e.k !== 'ladder') return;
    const sh = e.hitT > 0 ? (e.hitT--, Math.sin(e.hitT * 1.7) * 3) : 0;
    /* 器具大小統一以士兵身高 hpx 為單位（ENGZ：h＝高、w＝寬），攻守兩方、購買面板共用 */
    const Z = ENGZ[e.k] || { h: 1 }, fit = (n, fi, x, y, oo) => { const R = X2() && X2().fx && X2().fx[n]; if (!R) return false; const f0 = R.f[0]; return x2(n, fi, x, y, 0, 0, Object.assign({ H: Z.h ? Z.h * hpx : f0[3] * Z.w * hpx / f0[2] }, oo || {})); };
    if (e.k === 'ram') fit('war_ram', dead ? 5 : e.hp < e.max * 0.5 ? 4 : e.mv ? Math.floor(S.t / 7) % 4 : 0, sx + sh, sy, o);   /* 圖集 0–3 行進、4 半毀、5 殘骸 */
    else if (e.k === 'cart') fit(e.used || dead ? 'war_bamboo_cart_destroyed' : 'war_bamboo_cart', e.mv ? Math.floor(S.t / 8) % 4 : 0, sx, sy, dead && !e.used ? o : null);
    else if (e.k === 'ladder') { if (e.st === 'set' && !dead) x2('war_ladder_a', 0, sx, sy, 0, 0, { H: (WHT[S.sg.tier - 1] + 10) * g.k }); else fit('war_ladder_b', 0, sx, sy + 6 * g.k, o); }   /* 架上牆的雲梯＝牆高 */
    else if (e.k === 'catapult') art('siege_catapult_' + Math.min(3, e.lv), sx + sh, sy, Z.h * hpx / 385, 256, 480, o);
    else if (e.k === 'cannon') fit('war_cannon', dead ? 1 : 0, sx + (e.hitT > 0 ? -e.hitT * 0.5 * g.k : 0), sy, Object.assign({ flip: 1 }, o || {}));   /* 攻方大砲：沿用守方炮台圖、鏡像朝右 */
    if (!dead && e.hp < e.max) hpBar(sx, sy - hpx * ((ENGZ[e.k] || {}).h || 0.7) - 8, 30, e.hp / e.max, '#5aa0e8'); }
  function drawBase(S, g) { const B = S.sg.base, [sx, sy] = g.toS(B.x, B.y), c = ctx(), col = S.side[1].f ? TK.D.FB[S.side[1].f].col : '#7a7468';
    c.save(); c.globalAlpha = 0.28; c.strokeStyle = col; c.lineWidth = 2; c.setLineDash([6, 5]); c.beginPath(); c.ellipse(sx, sy, B.r * g.k, B.r * g.k * 0.45, 0, 0, 7); c.stroke(); c.restore();
    camp('base', sx, sy + 20 * g.k, g);
    if (B.n > 0) { const r = B.n / B.need; c.fillStyle = 'rgba(16,10,10,.8)'; G.rr(sx - 46, sy - 104 * g.k * 2 - 10, 92, 16, 4); c.fill(); c.fillStyle = '#e8c25a'; G.rr(sx - 44, sy - 104 * g.k * 2 - 8, 88 * r, 12, 3); c.fill();
      G.txt('占領 ' + Math.floor(B.n / 60) + '／' + Math.round(B.need / 60) + ' 秒', sx, sy - 104 * g.k * 2 - 2, 10, '#fff', 'center', G.FONT, 900); } }
  /* 借用特效：sp＝'來源|名稱'（x2:圖集／e:敵人／其他＝圖集代號）；寬度依整段最寬的一格縮到 w；不翻轉的環形特效 f＝0 */
  const FXU = {}, fxRec = sp => { const i = sp.indexOf('|'), src = sp.slice(0, i), n = sp.slice(i + 1), u = unit(src.startsWith('x2:') ? src.slice(3) : src); if (!u) return null; const r = (u.fx && u.fx[n]) || (u.act && u.act[n]); if (!r) return null;
    if (!FXU[sp]) { let w = 1, h = 1; for (const f of r.f) { w = Math.max(w, f[2]); h = Math.max(h, f[3]); } FXU[sp] = [w, h]; } return [u, r, FXU[sp]]; };
  function drawSp(sp, ms, x, y, wpx, hmax, flip, alpha, loop, rot) { const q = fxRec(sp); if (!q) return false; const [u, r, [w, h]] = q, A = G.ANIM, d = A.dur(r); loop = loop || r.loop;
    if (!loop) { const T = Math.max(d, 450); ms = ms * d / T; if (ms > d) return true; }   /* 循環特效（火球、旋風）放到 life 結束；太短的（約 0.24 秒）放慢到至少 0.45 秒，不會一閃就過 */
    const fr = A.frameAt(r, loop ? ms % d : ms), pg = fr[7] || 0; if (!u.imgs[pg]) { if (u.pg) u.pg(pg); return true; }   /* 該頁沒載好先不畫（A.draw 會拿待機圖代替） */
    const sc = Math.min(wpx / w, hmax / h); if (!rot) { A.draw(u, fr, x, y, sc, flip, alpha); return true; }
    const c = ctx(); c.save(); c.translate(x, y); c.rotate(rot); A.draw(u, fr, 0, 0, sc, flip, alpha); c.restore(); return true; }
  function drawFx(S, g) { const c = ctx(), HP = (G.HERO_H || 64) * g.k;
    for (const f of S.fx) { const [x, y] = g.toS(f.x, f.y), k = f.t / 40;
      if (f.k === 'sp') { const dk = g.depth(f.y); drawSp(f.sp, f.t * 16.67, x, y - (f.z || 0) * HP * dk, f.w * g.k, HP * dk * 3, f.f < 0, Math.min(1, ((f.life || 70) - f.t) / 15)); continue; }
      if (f.k === 'boom') { c.globalAlpha = 1 - k; c.fillStyle = '#ffcf70'; c.beginPath(); c.arc(x, y - 6, (10 + 40 * k) * g.k * 2, 0, 7); c.fill(); c.fillStyle = 'rgba(80,70,60,.6)'; c.beginPath(); c.arc(x, y - 14, (14 + 50 * k) * g.k * 2, 0, 7); c.fill(); }
      else if (f.k === 'fire') { c.globalAlpha = 1 - k; c.fillStyle = '#ff8a3a'; c.beginPath(); c.ellipse(x, y, 70 * g.k * (0.6 + k), 24 * g.k * (0.6 + k), 0, 0, 7); c.fill(); }
      else if (f.k === 'heal') { c.globalAlpha = 1 - k; G.txt(f.txt || '補給', x, y - 50 - 30 * k, 12, '#9fe07a', 'center', G.FONT_S, 900); }
      else if (f.k === 'arc' && f.t < 14) { const q = f.t / 14, r = f.r * g.k, hh = (G.HERO_H || 64) * g.k * 0.5; c.globalAlpha = 1 - q; c.strokeStyle = '#fff2c8'; c.lineWidth = 3; c.beginPath(); c.ellipse(x - f.f * r * 0.35, y - hh, r * 0.55, r * 0.3, 0, f.f > 0 ? -1.3 : Math.PI - 1.3 + 0.0, f.f > 0 ? 1.3 : Math.PI + 1.3); c.stroke(); }   /* 刀光 */
      else if ((f.k === 'ring' || f.k === 'ult') && f.t < 26) { const q = f.t / 26, r = f.r * g.k * (0.4 + 0.6 * q); c.globalAlpha = (1 - q) * (f.k === 'ult' ? 0.9 : 0.7); c.strokeStyle = f.col || (f.k === 'ult' ? '#ffcf5a' : '#cfe8ff'); c.lineWidth = f.k === 'ult' ? 5 : 3; c.beginPath(); c.ellipse(x, y, r, r * 0.45, 0, 0, 7); c.stroke();
        if (f.k === 'ult') { c.globalAlpha = (1 - q) * 0.25; c.fillStyle = '#ffe9a8'; c.fill(); } }
      else if (f.k === 'trail' && f.t < 12) { c.globalAlpha = (1 - f.t / 12) * 0.35; c.fillStyle = '#e8f0ff'; c.beginPath(); c.ellipse(x, y - (G.HERO_H || 64) * g.k * 0.5, 7, 16, 0, 0, 7); c.fill(); }
      c.globalAlpha = 1; } }
  /* 小地圖條（大合戰）：牆、本陣、鏡頭範圍 */
  function strip(S, g) { const F = S.F; if (!F.big || (S.ctl && S.ctl.menu && S.ctl.pane)) return;   /* 購買面板打開時收起小地圖條 */ const c = ctx(), x0 = S.ctl ? 150 : 180, w = S.ctl ? G.LW - 420 : G.LW - 300, y = S.ctl ? 92 : G.LH - 27, W3 = F.bf[4], X = v => x0 + v / W3 * w;
    c.fillStyle = 'rgba(16,10,10,.7)'; G.rr(x0 - 4, y - 5, w + 8, 14, 4); c.fill();
    c.fillStyle = 'rgba(240,216,150,.22)'; c.fillRect(X(g.cam), y - 3, G.LW / g.k / W3 * w, 10);
    for (const L of S.sg.lines) { const br = L.P.some(p => p.hp <= 0); c.fillStyle = br ? '#d8503c' : '#c8b48a'; c.fillRect(X(L.x) - 1.5, y - 3, 3, 10); }
    for (const u of S.men) if (u.hp > 0) { c.fillStyle = u.side ? '#d8503c' : '#5aa0e8'; c.fillRect(X(u.x) - 1, y + 1, 2, 2); }
    c.fillStyle = '#e8c25a'; c.beginPath(); c.arc(X(S.sg.base.x), y + 2, 3, 0, 7); c.fill(); }

  /* ---------- 開戰選擇 ---------- */
  const ratio = p => { const b = TK.battleOf(p); if (!b) return 1; const pf = TK.S.pf, pa = TK.power(b.A, b.B), pb = TK.power(b.B, b.A), my = b.A.f === pf ? pa : pb, en = b.A.f === pf ? pb : pa; return en ? my / en : 99; };
  W.lop = p => { const r = ratio(p); return r >= 3 || r <= 0.33; };   /* 懸殊戰 */
  /* 即時合戰打完：先出這一仗的結算（435 v2after），關掉再接下一仗 */
  W.live = (ev, r) => { if (r && r.sum && U().ext.v2after) { U().V.pnl = { k: 'v2after', r, ev: ev || [] }; return; } W.ev.push(...(ev || [])); if (!W.next()) U().V.pnl = null; };
  W.next = function () { const PP = () => TK.S.pend || []; if (TK.pendFix) for (const q of PP().slice()) TK.pendFix(q, W.ev);   /* 前一仗打完城可能易主、變成友軍：先重查 */
    if (TK.S.autoL) { let k = 0; while (PP().length && W.lop(PP()[0]) && k++ < 20) { const q = PP()[0], ev = TK.resolve(q); W.ev.push(...ev); if (PP()[0] === q) TK.S.pend.shift(); } }   /* 勾了「懸殊戰一律自動」：直接結算，最後一起看戰報 */
    const P = PP(); if (P.length) { U().V.pnl = { k: 'battle', p: P[0] }; return true; }
    if (W.ev.length) { U().V.pnl = { k: 'report', L: W.ev.slice() }; W.ev = []; return true; } return false; };
  /* 戰前軍議：這一仗打算怎麼打（3 選 1，先幫玩家選好建議的）。開戰後沒有下軍令時，士兵照這個打法走（431 CM.think、432 SGM.think） */
  W.plans = function (p) { const b = TK.battleOf(p), mine = b.A.f === TK.S.pf, r = ratio(p), pv = b.k === 'siege' ? BT.preview(p) : null, eg = (pv && pv.eng) || [], ram = eg.includes('衝車'), lad = eg.includes('雲梯');
    if (b.k !== 'siege') return { rec: r >= 1.25 ? 'pincer' : r < 0.8 ? 'hold' : 'front', L: [['front', '正面突破', 'icon_act_adv'], ['pincer', '左右夾擊', 'icon_act_flank'], ['hold', '固守待援', 'icon_act_hold']] };
    if (mine) return { rec: ram ? 'gate' : lad ? 'climb' : r >= 1.3 ? 'gate' : 'lure', L: [['gate', '強攻城門', 'icon_eng_ram'], ['climb', '架梯登城', 'icon_eng_ladder', lad ? '' : '需要雲梯'], ['lure', '誘敵出城', 'icon_act_feint']] };
    const two = pv && pv.lines > 1; return { rec: r >= 1.15 ? 'sally' : two && r < 0.6 ? 'inner' : 'wall', L: [['wall', '死守城牆', 'icon_act_hold'], ['sally', '伺機出擊', 'icon_act_intercept'], ['inner', '退守內城', 'icon_act_relief', two ? '' : '只有一道牆']] }; };
  const SGE = () => ((TK.D.N.mil || {}).siege || {}).eng || {};
  function planRow(p, x, y, w) { const c = ctx(), P = K().P, Q = p.pq || (p.pq = W.plans(p.p)); if (!p.tac) p.tac = Q.rec; const gp = 10, cw = (w - gp * 2) / 3, ch = 50;
    Q.L.forEach(([k, n, ic, no], i) => { const px = x + i * (cw + gp), on = p.tac === k; c.fillStyle = on ? 'rgba(150,40,26,.92)' : 'rgba(70,48,28,.10)'; G.rr(px, y, cw, ch, 8); c.fill(); c.strokeStyle = on ? '#e8c25a' : 'rgba(110,78,42,.45)'; c.lineWidth = on ? 2 : 1; G.rr(px + 0.5, y + 0.5, cw - 1, ch - 1, 8); c.stroke();
      c.save(); if (no) c.globalAlpha = 0.4; if (on) { c.fillStyle = 'rgba(247,236,210,.92)'; c.beginPath(); c.arc(px + 32, y + ch / 2, 19, 0, 7); c.fill(); } K().icon(ic, px + 32, y + ch / 2, 34); G.txt(n, px + 62, y + (no ? 18 : 26), 16, on ? '#fff2d6' : P.ink, 'left', G.FONT_S, 900); c.restore();
      if (no) G.txt(no, px + 62, y + 37, 11, P.ng, 'left', G.FONT_S, 900); if (k === Q.rec) { c.fillStyle = on ? '#e8c25a' : '#7a5a2a'; G.rr(px + cw - 38, y - 6, 34, 15, 4); c.fill(); G.txt('建議', px + cw - 21, y + 2, 10, on ? '#3a1a0c' : '#fff2d6', 'center', G.FONT_S, 900); }
      if (!no) U().kit.push({ x: px, y, w: cw, h: ch, t: n, f: () => { p.tac = k; } }); }); }
  /* 開戰畫面：左我方、右敵方；頭像、兵種圖示、器具與城牆圖示，不寫說明 */
  function pBattle(p) { const h = H(), b = TK.battleOf(p.p); if (!b) { TK.S.pend = TK.S.pend.filter(q => q !== p.p); W.next(); return; }
    const pf = TK.S.pf, mineA = b.A.f === pf, sg = b.k === 'siege', title = sg ? (mineA ? '攻城：' : '守城：') + M().siteName(b.site) : (b.amb ? '攔截戰' : p.p.gd ? '守路戰' : '野戰') + '：' + TK.D.R[b.r].n;
    const f = h.frame(title, Math.min(620, G.LW - 40), 312), c = ctx(), P = K().P, hw = (f.w - 48 - 24) / 2, pv = sg ? (p.pv || (p.pv = BT.preview(p.p))) : null; (mineA ? [b.A, b.B] : [b.B, b.A]).forEach((sd, i) => { const x = f.x + 24 + i * (hw + 24), y = f.y + 42, col = sd.f ? TK.D.FB[sd.f].col : '#7a7468', def = sg && sd === b.B, L = (sd.H || []).slice(0, 6), s = 42;
      M().crest(x + 15, y + 14, 15, col, M().crestOf(sd.f)); G.txt(sd.f ? TK.D.FB[sd.f].n : '野武士', x + 38, y + 15, 17, P.ink, 'left', G.FONT_S, 900); G.txt(TK.teams(sd.tr) + ' 隊', x + hw, y + 15, 20, i ? P.ng : '#2f6fb0', 'right', G.FONT_S, 900);
      L.forEach((n, j) => { const px = x + j * (s + (L.length > 5 ? 4 : 5)), py = y + 36; TK.PORT.draw(n, px, py, s, s); c.strokeStyle = j ? 'rgba(90,60,30,.7)' : '#c9962e'; c.lineWidth = j ? 1 : 2.5; c.strokeRect(px, py, s, s); });   /* 金框＝總大將 */
      let tx = x; const ty = y + 104; for (const k of TK.TT) if (sd.tr[k]) { c.save(); c.beginPath(); c.rect(tx - 4, ty - 22, 40, 38); c.clip(); try { drawUnit(sprKey(sd.f, k), 'idle', G.t * 16.67, 0, tx + 14, ty + 15, 34, i ? -1 : 1); } catch (e) {} c.restore(); G.txt(String(sd.tr[k]), tx + 31, ty + 4, 14, P.ink, 'left', G.FONT, 900); tx += 58; }   /* 兵種＝那一家的兵本人 */
      if (pv && !def) (p.eic || (p.eic = [...new Set(pv.eng)].map(n => Object.keys(SGE()).find(k => SGE()[k].n === n)).filter(Boolean))).forEach((k, j) => K().icon('icon_eng_' + k, x + hw - 14 - j * 32, ty, 28));
      if (def) { K().icon('icon_tech_fortification', x + hw - 42, ty, 28); G.txt('Lv' + (sd.def || 1), x + hw, ty + 1, 13, P.ink, 'right', G.FONT_S, 900); } });
    const pa = TK.power(b.A, b.B), pb = TK.power(b.B, b.A), my = mineA ? pa : pb, en = mineA ? pb : pa, bx = f.x + 24, bw = f.w - 48, by = f.y + 166; c.fillStyle = '#b8483a'; G.rr(bx, by, bw, 15, 7); c.fill(); c.fillStyle = '#3f7fc4'; G.rr(bx, by, Math.max(14, bw * my / (my + en || 1)), 15, 7); c.fill(); G.txt('戰力 ' + (en ? (my / en).toFixed(1) : '∞') + ' 倍', bx + bw / 2, by + 8, 11, '#fff', 'center', G.FONT_S, 900);
    if (b.amb) { const me9 = (b.amb === 'A') === mineA; c.fillStyle = me9 ? '#2e7d32' : '#b8352a'; G.rr(bx + (me9 ? 0 : bw - 44), by - 7, 44, 16, 4); c.fill(); G.txt('伏兵', bx + (me9 ? 22 : bw - 22), by + 1.5, 11, '#fff', 'center', G.FONT_S, 900); }
    planRow(p, bx, f.y + 198, bw); let lx = bx + 22;
    if (sg && mineA && TK.besiege && b.B.f) { const a9 = TK.S.A.find(q => q.id === p.p.a); if (a9) h.btn(f.x + f.w - 150, f.y + 8, 96, 30, '圍困', () => { TK.besiege(a9); U().toast ? U().toast('圍住了 ' + M().siteName(b.site)) : G.UI.toast('圍住了 ' + M().siteName(b.site)); U().V.pnl = null; W.next() || (U().V.pnl = null); }, { fs: 13 }); }   /* 不打，先圍起來 */
    if (TK.REIN) { const me = mineA ? b.A : b.B, site = b.site || (TK.D.RS[b.r] || [])[0], RC = Object.assign({ calls: 2, food: 30 }, (TK.D.N.mil || {}).rein || {}), L = p.rl || (p.rl = site ? TK.REIN.cands(me.f, site, sg && mineA, []).slice(0, RC.calls) : []), off = !!TK.S.noRein;   /* 快進時戰力不足會自動調援軍：點一下開關 */
      if (L.length) { const n = L.reduce((a, q) => a + q.n, 0), y = f.y + f.h - 46; c.fillStyle = off ? 'rgba(70,48,28,.10)' : 'rgba(47,111,176,.16)'; G.rr(lx, y, 112, 32, 8); c.fill(); c.strokeStyle = off ? 'rgba(110,78,42,.4)' : '#2f6fb0'; c.lineWidth = 1.5; G.rr(lx, y, 112, 32, 8); c.stroke(); c.save(); if (off) c.globalAlpha = 0.45; K().icon('icon_st_aid', lx + 18, y + 16, 24); G.txt('援軍 ' + n + ' 隊', lx + 34, y + 17, 13, P.ink, 'left', G.FONT_S, 900); c.restore(); U().kit.push({ x: lx, y, w: 112, h: 32, t: '援軍', f: () => { TK.S.noRein = off ? 0 : 1; } }); lx += 122; } }
    const go = ctl => { const S = BT.start(p.p); if (!S) return; if (ctl) TK.CTRL.begin(S); W.cam = 0; W.man = 0; W.fx = null; U().V.pnl = { k: 'war' }; }, cc = TK.CTRL && TK.CTRL.can(b);
    h.btn(f.x + f.w - 372, f.y + f.h - 46, 110, 32, '快進', () => { const ev = TK.resolve(p.p); U().V.pnl = { k: 'report', L: ev, nx: 1 }; }, { fs: 12 });   /* 快進：馬上看這一仗的結果，關掉再接下一仗 */
    if (W.lop(p.p)) { const lw = Math.max(66, Math.min(112, f.x + f.w - 372 - 10 - lx)); h.btn(lx, f.y + f.h - 46, lw, 32, '懸殊自動', () => { TK.S.autoL = 1; const ev = TK.resolve(p.p); W.ev.push(...ev); U().V.pnl = null; W.next() || (U().V.pnl = null); }, { fs: 12 }); }   /* r3.826：窄畫面不壓到快進 */
    h.btn(f.x + f.w - 252, f.y + f.h - 46, 110, 32, '觀戰', () => { const L = TK.LIVE; if (L && L.can(p.p)) { U().V.pnl = null; L.fromBattle(p.p, W.live, { watch: 1, plan: p.tac }); return; } go(false); }, { fs: 12 });   /* 觀戰＝本傳引擎自動作戰（可隨時接手） */
    h.sealBtn(f.x + f.w - 132, f.y + f.h - 52, 110, 42, (mineA ? b.A : b.B).H.length ? '親自操作' : '指揮守軍', () => { const L = TK.LIVE; if (L && L.can(p.p)) { U().V.pnl = null; L.fromBattle(p.p, W.live, { plan: p.tac }); return; } if (cc) go(true); else G.UI.toast('這一戰我方沒有武將'); }, 14); }   /* 野戰：本傳引擎合戰（430／431）；攻城、守城暫用舊版 */

  /* ---------- 即時戰鬥畫面 ---------- */
  function pWar() { const S = BT.b; if (!S) { U().V.pnl = null; return; } const g = geo(), c = ctx(), h = H(), pf = TK.S.pf;
    drawBg(g);
    if (!S._ykpre && BT.ykList) { S._ykpre = 1; for (let i = 0; i < 2; i++) for (const y of BT.ykList(S, i)) unit('e:' + y.k); }   /* 開戰先載入雙方可召喚的妖怪圖集，召喚面板與召喚時不卡 */
    const HH = G.HERO_H || 64, mySide = S.info.A.f === pf ? 0 : 1;
    if (S.sg) wallShadow(S, g);
    const L = S.men.concat(S.gen).filter(e => e.alpha === undefined || e.alpha > 0).map(e => { const w = onWall(S, e); e._w = w; e._bh = 0; if (w) return [w.p.yc + 1, 0, e];
      /* 前後：牆段 y 範圍內的兵，在牆的守方側（後面）就先畫、被牆擋住，攻方側（前面）就後畫 */
      if (S.sg) for (const Ln of S.sg.lines) { const pc = Ln.P.find(q => e.y >= q.top && e.y < q.bot); if (!pc || pc.hp <= 0) continue; const lx = BT.LX(Ln, e.y); if (Math.abs(e.x - lx) > 260) continue;
        if (e.x > lx - 4) { e._bh = 1; return [pc.yc - 0.5, 0, e]; } return [pc.yc + 0.5, 0, e]; }
      return [e.y, 0, e]; });
    if (S.sg) { for (const Ln of S.sg.lines) for (const p of Ln.P) L.push([p.yc, 1, p]); for (const b of S.sg.B) L.push([b.y, 2, b]); for (const e of S.sg.eng) L.push([e.y, 3, e]); L.push([S.sg.base.y, 4, S.sg.base]); }
    L.sort((a, b) => a[0] - b[0]);
    for (const [, ty, e] of L) { if (ty === 1) { drawPiece(S, e, g); continue; } if (ty === 2) { drawBld(S, e, g); continue; } if (ty === 3) { drawEng(S, e, g); continue; } if (ty === 4) { drawBase(S, g); continue; }
      const sd = S.side[e.side], [sx, sy] = e._w ? (q => [q[0], q[1] - e._w.h * g.k])(g.toS(e._w.X + 4, e.y)) : g.toS(e.x, e.y), col = sd.f ? TK.D.FB[sd.f].col : '#7a7468', dk = g.depth(e.y), al = e.st === 'dead' ? (e.alpha === undefined ? Math.max(0, 1 - e.t / 60) : e.alpha) : 1;
      const st = e.st === 'dead' ? 'death' : e.st === 'atk' ? 'atk' : e.st === 'hurt' ? 'hurt' : e.mv ? 'walk' : 'idle', ms = e.st === 'atk' || e.st === 'hurt' || e.st === 'dead' ? e.t * 16.67 : S.t * 16.67 + (e.ph || 0);
      if (e.gen) { const h = TK.D.HB[e.n], key = h.at === 'hero' ? 'w_' + (e.w || ((G.SAVE.data || {}).rpg || {}).weapon || 'katana') : h.at,   /* 蒼真：出征選的武器 */ hpx = HH * dk * g.k * (BT.BODY[h.b] || 1) * 1.08;
        c.globalAlpha = 0.5 * al; c.fillStyle = col; c.beginPath(); c.ellipse(sx, sy, hpx * 0.32, hpx * 0.09, 0, 0, 7); c.fill(); c.globalAlpha = 1;
        const ctl = S.ctl && S.ctl.g === e; if (ctl) { c.strokeStyle = '#e8c25a'; c.lineWidth = 2; c.beginPath(); c.ellipse(sx, sy, hpx * 0.4, hpx * 0.12, 0, 0, 7); c.stroke(); }   /* 操作中 */
        if (e.inv > 0) c.globalAlpha = 0.55;
        if (!(key && drawUnit(/^(b_|n_|p_|w_)/.test(key) ? key : 'e:' + key, st, ms, e.act ? e.act.dur * 16.67 : st === 'atk' ? 700 : 0, sx, sy, hpx, e.face, '', al, e.act))) { c.fillStyle = col; c.fillRect(sx - 4, sy - hpx, 8, hpx); }
        if (e.st !== 'dead') { c.font = `900 ${10 * G.FS()}px ${G.FONT_S}`; const tw = c.measureText(e.n).width + 10, ny = sy - hpx * 1.25 - 10; c.fillStyle = 'rgba(16,10,10,.82)'; G.rr(sx - tw / 2, ny - 7, tw, 15, 3); c.fill(); c.fillStyle = col; c.fillRect(sx - tw / 2, ny - 7, 3, 15);
          G.txt(e.n, sx + 1, ny + 1, 10, '#f6ecd6', 'center', G.FONT_S, 900); c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(sx - 16, ny + 10, 32, 3); c.fillStyle = '#e8c25a'; c.fillRect(sx - 16, ny + 10, 32 * e.hp / e.max, 3); }
        c.globalAlpha = 1; }
      else { const hpx = HH * dk * g.k;
        if (e.st !== 'dead') sashimono(sx, sy, e.face, col, hpx);
        const sk = e.yk ? 'e:' + e.yk : sprKey(sd.f, e.k), tm = e.yk ? null : tkMs(sk, e, st, ms, dk);
        const yh = e.yk ? hpx * (e.yt === 3 ? 1.6 : e.k === 'kyo' ? 1.35 : 1) : hpx;   /* 妖怪兵：巨型、強大級畫大一點 */
        const fl = e.stone > 0 ? 'grayscale(1) brightness(0.85)' : null;   /* 石化之瞳 */
        if (!(tm ? drawUnit(sk, fl ? e.st === 'dead' ? 'death' : 'idle' : st, tm[0], 0, sx, sy, hpx, e.face, fl || filtOf(sd.f), al, tm[1]) : drawUnit(sk, st, ms, st === 'atk' ? 700 : 0, sx, sy, yh, e.face, fl || (e.yk ? '' : filtOf(sd.f)), al))) { c.fillStyle = col; c.fillRect(sx - 3, sy - hpx, 6, hpx); }
        if (e.hp > 0 && e.hp < e.max) { const w = 22 * dk, y = sy - hpx - 4; c.fillStyle = 'rgba(10,8,12,.7)'; c.fillRect(sx - w / 2 - 1, y - 1, w + 2, 4); c.fillStyle = e.side === mySide ? '#5aa0e8' : '#d8503c'; c.fillRect(sx - w / 2, y, w * e.hp / e.max, 2); } }
      if (e.fl) { c.globalAlpha = e.fl / 24; c.fillStyle = '#fff'; c.beginPath(); c.arc(sx, sy - HH * dk * g.k * 0.5, 6, 0, 7); c.fill(); c.globalAlpha = 1; } }
    /* 透視：被牆擋住的兵，在牆上再畫一層淡淡的灰白剪影（看得到在牆後，不會像站在牆上） */
    if (S.sg) for (const e of S.men.concat(S.gen)) { if (!e._bh || e.hp <= 0 || e.st === 'dead') continue; const sd = S.side[e.side], [sx, sy] = g.toS(e.x, e.y), dk = g.depth(e.y), hpx = HH * dk * g.k * (e.gen ? (BT.BODY[TK.D.HB[e.n].b] || 1) * 1.08 : 1);
      const st = e.st === 'atk' ? 'atk' : e.st === 'hurt' ? 'hurt' : e.mv ? 'walk' : 'idle', ms = e.st === 'atk' || e.st === 'hurt' ? e.t * 16.67 : S.t * 16.67 + (e.ph || 0), GF = 'grayscale(1) brightness(1.9)';
      if (e.gen) { const h = TK.D.HB[e.n], key = h.at === 'hero' ? 'w_' + (e.w || ((G.SAVE.data || {}).rpg || {}).weapon || 'katana') : h.at; drawUnit(/^(b_|n_|p_|w_)/.test(key) ? key : 'e:' + key, st, ms, e.act ? e.act.dur * 16.67 : st === 'atk' ? 700 : 0, sx, sy, hpx, e.face, GF, 0.34, e.act); }
      else { const sk = e.yk ? 'e:' + e.yk : sprKey(sd.f, e.k), tm = e.yk ? null : tkMs(sk, e, st, ms, dk); if (tm) drawUnit(sk, st, tm[0], 0, sx, sy, hpx, e.face, GF, 0.34, tm[1]); else drawUnit(sk, st, ms, st === 'atk' ? 700 : 0, sx, sy, hpx * (e.yk ? (e.yt === 3 ? 1.6 : 1) : 1), e.face, GF, 0.34); } }
    for (const s of S.shots) { if (s.t < 0) continue; const k = s.t / s.T, rl = s.o && !s.o.gen && REL[sprKey(S.side[s.o.side].f, s.o.k)], dk0 = g.depth(s.y), hh = (G.HERO_H || 64) * g.k * (rl ? 0.55 + (rl[1] / 405 * dk0 - 0.55) * (1 - k) : 0.55), [x0, y0] = g.toS(rl ? s.x - s.f * 14 + s.f * rl[0] / 405 * (G.HERO_H || 64) * dk0 : s.x, s.y), [x1, y1] = g.toS(s.tx, s.ty), arc = s.k === 1 ? 26 : s.k >= 3 ? 70 * g.k * 2 : 4, x = x0 + (x1 - x0) * k, y = y0 - hh + (y1 - y0) * k - Math.sin(k * Math.PI) * arc;
      if (s.k === 6 && s.sp) { const dx = x1 - x0, dy = y1 - y0, l = dx < 0; if (drawSp(s.sp, s.t * 16.67, x, y, 60 * g.k, 60 * g.k, l, 1, 1, Math.atan2(l ? -dy : dy, Math.abs(dx)))) continue; }   /* 依飛行方向轉向（圖朝右；往左時鏡像） */
      if (s.k === 6) { c.fillStyle = '#bfe4ff'; c.globalAlpha = 0.9; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); c.globalAlpha = 0.35; c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill(); c.globalAlpha = 1; continue; }   /* 遠擊 */
      if (s.k >= 3) { c.fillStyle = s.k === 3 ? '#8a8070' : '#2a2622'; c.beginPath(); c.arc(x, y, (s.k === 3 ? 7 : 5) * g.k * 2, 0, 7); c.fill(); continue; }   /* 投石、砲彈 */
      c.strokeStyle = s.k === 1 ? '#e8dcc0' : '#ffd27a'; c.lineWidth = s.k === 1 ? 1.5 : 2.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x - (x1 - x0) * 0.04, y - (y1 - y0) * 0.04); c.stroke(); }
    drawFx(S, g);
    // 頂部：左右角落各一塊兵力牌＋中間計時牌（半透明，不整條擋住戰場）
    [0, 1].forEach(si => { const sd = S.side[si], col = sd.f ? TK.D.FB[sd.f].col : '#7a7468', rem = BT.remain(si), k = rem / Math.max(1, sd.t0), w = 232, x = si ? G.LW - 6 - w : 6, y = 5, d = si ? -1 : 1, cx = si ? x + w - 20 : x + 20;
      c.fillStyle = 'rgba(18,12,10,.62)'; G.rr(x, y, w, 32, 6); c.fill(); c.fillStyle = col; c.fillRect(si ? x + w - 3 : x, y + 4, 3, 24);
      M().crest(cx, y + 16, 11, col, M().crestOf(sd.f));
      G.txt(h.fit((sd.f ? TK.D.FB[sd.f].n : '野怪'), 120, 12), cx + d * 18, y + 11, 12, '#f0d896', si ? 'right' : 'left', G.FONT_S, 900);
      G.txt(Math.round(rem) + ' 隊', si ? x + 12 : x + w - 12, y + 11, 12, '#f6ecd6', si ? 'left' : 'right', G.FONT, 900);
      const bw = w - 52, bx = si ? x + 10 : x + 42; c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(bx, y + 22, bw, 4); c.fillStyle = col; c.fillRect(si ? bx + bw * (1 - k) : bx, y + 22, bw * k, 4);
      if (S.sp) { const cap = (TK.D.N.mil.yk || { sp: { cap: 100 } }).sp.cap, v = S.sp[si], vw = 120, vx = x, vy = y + 35;   /* 都靠牌子左緣：右側的不會壓到軍令鈕 */   /* 靈力條（紫）：召喚妖怪兵用 */
        c.fillStyle = 'rgba(18,12,10,.62)'; G.rr(vx, vy, vw, 14, 4); c.fill(); c.fillStyle = 'rgba(160,110,230,.25)'; c.fillRect(vx + 22, vy + 4, vw - 50, 6); c.fillStyle = '#a978f0'; c.fillRect(si ? vx + 22 + (vw - 50) * (1 - v / cap) : vx + 22, vy + 4, (vw - 50) * v / cap, 6);
        G.txt('靈', vx + 11, vy + 7.5, 10, '#d8c0ff', 'center', G.FONT_S, 900); G.txt(String(Math.floor(v)), vx + vw - 6, vy + 7.5, 10, '#e8dcff', 'right', G.FONT, 900); } });
    const sec = Math.max(0, Math.round(S.tmax / 60) - Math.floor(S.t / 60)), tt = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'), pw = S.sg ? 108 : 64;
    c.fillStyle = 'rgba(18,12,10,.62)'; G.rr(G.LW / 2 - pw / 2, 5, pw, S.sg ? 34 : 24, 6); c.fill();
    if (S.sg) { const nb = BT.bldLeft(); G.txt(tt, G.LW / 2, 15, 13, '#f6ecd6', 'center', G.FONT, 900); G.txt(nb ? '設施 ' + nb + ' 座' : '本陣 ' + Math.floor(S.sg.base.n / 60) + '／' + Math.round(S.sg.base.need / 60) + ' 秒', G.LW / 2, 30, 10, nb ? '#d8c8a0' : '#e8c25a', 'center', G.FONT, 700); }
    else if (S.ex) { c.fillStyle = 'rgba(18,12,10,.62)'; G.rr(G.LW / 2 - 80, 5, 160, 24, 6); c.fill(); G.txt(tt, G.LW / 2 - 40, 17, 13, '#f6ecd6', 'center', G.FONT, 900); G.txt(S.ex.rest ? '整備 ' + Math.ceil(S.ex.rest / 60) : '第 ' + (S.ex.w + 1) + '／' + S.ex.n + ' 波', G.LW / 2 + 36, 17, 12, S.ex.rest ? '#9fe07a' : '#e8c25a', 'center', G.FONT_S, 900); }   /* 探索：波數、整備倒數 */
    else G.txt(tt, G.LW / 2, 17, 13, '#f6ecd6', 'center', G.FONT, 900);
    if (S.rein) for (let si = 0; si < 2; si++) { const Q = S.rein[si].q; if (!Q.length) continue; const q = Q.reduce((a, b) => (a.at < b.at ? a : b)), n = Q.reduce((a, b) => a + TK.teams(b.tr), 0), s2 = Math.max(0, Math.ceil((q.at - S.t) / 60)), t = '援兵 ' + n + ' 隊　' + s2 + ' 秒', w = 104, x0 = si ? G.LW - 248 - w : 248;   /* 424：在路上的援兵 */
      c.fillStyle = 'rgba(18,12,10,.66)'; G.rr(x0, 34, w, 20, 6); c.fill(); G.txt(t, x0 + w / 2, 44.5, 11, '#9fe07a', 'center', G.FONT_S, 900); }
    if (!S.done) ZL.forEach(([t, z], i) => h.btn(8 + G.SAFE.l + i * 34, 58, 32, 22, t, () => { W.setZ(z); W.man = 0; }, { fs: 11, on: Math.abs(W.z - z) < 0.05 }));   /* 鏡頭遠中近 */
    if (S.side.some(sd => sd.freeze > 0)) G.txt('伏兵！', G.LW / 2, 60, 18, '#ffd27a', 'center', G.FONT_S, 900);
    // 底列：速度、撤退
    const mySi = S.info.A.f === pf ? 0 : S.info.B.f === pf ? 1 : -1;
    if (S.ctl) { if (!S.done) TK.CTRL.draw(S); }   /* 親自操作：頭像列、軍令、8 鍵、搖桿（411） */
    else { const by = G.LH - 38; [1, 2, 4].forEach((v, i) => h.btn(10 + i * 52, by, 48, 28, '×' + v, () => { W.speed = v; }, { fs: 11, on: W.speed === v }));
      if (mySi >= 0 && !S.done) h.btn(G.LW - 100, by, 90, 28, '撤退', () => BT.retreat(mySi), { fs: 12 }); }
    strip(S, g);
    if (S.done) result(S, mySi); }
  function result(S, mySi) { const h = H(), win = (S.done.win === 'A' ? 0 : 1) === mySi, f = h.frame(S.done.retreat && !win ? '撤退' : win ? (S.ex ? (S.info.m === 'trial' ? '試煉通過' : '清除完成') : '勝利') : '敗北', 360, 170), P = K().P;
    if (S.ex) { G.txt('清掉 ' + Math.min(S.ex.n, win ? S.ex.n : S.ex.w) + '／' + S.ex.n + ' 波', f.x + 28, f.y + 56, 13, P.ink, 'left', G.FONT_S, 900); G.txt('我方剩 ' + Math.round(S.done.rem[0]) + '／' + S.side[0].t0 + ' 隊', f.x + 28, f.y + 82, 12, P.ok, 'left', G.FONT, 700);
      h.sealBtn(f.x + f.w - 120, f.y + f.h - 52, 100, 40, '確定', () => { W.ev.push(...(BT.commit() || [])); U().V.pnl = null; W.next(); }, 14); return; }
    [0, 1].forEach(si => { const sd = S.side[si]; G.txt((sd.f ? TK.D.FB[sd.f].n : '野怪') + '：剩 ' + Math.round(S.done.rem[si]) + '／' + sd.t0 + ' 隊', f.x + 28, f.y + 56 + si * 26, 12, si === mySi ? P.ok : P.ng, 'left', G.FONT, 700); });
    h.sealBtn(f.x + f.w - 120, f.y + f.h - 52, 100, 40, '確定', () => { W.ev.push(...(BT.commit() || [])); U().V.pnl = null; W.next(); }, 14); }
  W.step = function () { if (!BT.b) return; camStep(); if (BT.b.done) return; const n = BT.b.ctl ? 1 : W.speed; for (let i = 0; i < n; i++) BT.step(); };
  /* 軍令購買面板用的小圖：器具、設施（h＝畫面高，腳底在 (x,y)） */
  const ICO = { ladder: ['war_ladder_b', 0.9], cart: ['war_bamboo_cart', 1], ram: ['war_ram', 1], cannon: ['war_cannon', 1], tower: ['war_tower', 1.15], abatis: ['war_abatis', 1], bamboo: ['war_bamboo', 1] };
  W.icon = function (k, x, y, h) { if (k.startsWith('yk:')) { const u = unit('e:' + k.slice(3)); if (!u) return false; const r = rec(u, 'idle'); if (!r) return false; const fr = r.f[0]; G.ANIM.draw(u, fr, x, y, h / Math.max(fr[3], fr[2] * 0.9), false); return true; } if (k === 'catapult') return art('siege_catapult_1', x, y, h / 385, 256, 480); const q = ICO[k], u = X2(), R = q && u && u.fx && u.fx[q[0]]; if (!R) return false;
    const fr = R.f[0], s = h * q[1] / Math.max(fr[2], fr[3]); return x2(q[0], 0, x, y, 0, 0, { H: fr[3] * s }); };
  W.panels = { battle: pBattle, war: pWar };
  W.SGD = { piece: drawPiece, bld: drawBld, eng: drawEng, shadow: wallShadow }; W.sprKey = sprKey;   /* 431：敵兵照勢力換兵圖 */   /* 432：城牆、設施、器具照天下爭霸的畫法畫在本傳地圖上 */
})();
}));

/* ■ 424_tk_rein
 * 說明    : 天下爭霸——援兵。數值在 numbers.json mil.rein。
 *           來源：戰場所在區起算 reach 區內、我方（不含戰場本身）的據點；每處最多派「駐軍−保留」的 part 比例、上限 max 隊，至少 min 隊。
 *           即時戰：每方每場最多 calls 次；每次挑最近、兵最多的一處；扣糧 food×隊數；到達＝t0＋tD×距離（秒），從本陣進場（加進該方後援）。
 *             攻城戰的攻方：來源城有工坊 → 依工坊等級帶 1 件器具（engKobo 該級第一件）。
 *             戰鬥結束時還在路上的援兵回原據點。一方全滅但援兵 10 秒內就到 → 先不判輸。
 *             電腦方（非玩家操作）：開戰 20 秒後，己方剩餘兵力低於敵方 0.9 倍就叫援兵（之後每 60 秒再看一次）。
 *           快進／電腦對戰（TK.fight 前）：REIN.auto 直接把援兵併入雙方 tr；攻方帶的器具每件讓守方城防有效等級 −1（最低 1）。
 *           援兵存活的兵：攻方併入出征部隊、守方留在守城據點（都是我方的兵）。
 * 依賴    : 405（TK.garCap、TK.teams）、406（TK.fight／applySiege 呼叫 auto）、409（BT.addEng、spawn 讀 side.U）、411（按鈕）
 */
G.MOD(3530, '424_tk_rein', (function () {
  'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, RE = TK.REIN = {}, S0 = () => TK.S, D = () => TK.D, X = id => TK.S.X[id];
  const C = () => Object.assign({ reach: 1, day: 4, part: 0.5, max: 30, min: 3, keepCity: 10, keepSite: 5, calls: 2, food: 30, t0: 30, tD: 10, autoK: 1 }, D().N.mil.rein || {});
  const kobo = x => x && x.city ? Math.max(0, ...(x.b || []).filter(q => q && q.k === 'kobo').map(q => q.lv)) : 0;
  const engK = lv => { const K = (D().N.mil.siege || {}).engKobo || []; return lv > 0 ? ((K[Math.min(3, lv)] || [])[0] || null) : null; };

  const DY = {}, days = (a, b) => { const k = a + '>' + b; return DY[k] === undefined ? (DY[k] = TK.tripD('', a, b, 30)) : DY[k]; };   /* 走幾天（只看地形，記住） */
  /* 可派援兵的據點：[{ id, d（走幾天）, n（隊）, eng（器具種類或 null）}]，近的、多的優先 */
  RE.cands = function (f, site, atk, used) { if (!f) return []; const c = C(), r0 = D().S[site].r, near = {}; near[r0] = 0; let fr = [r0];
    for (let d = 1; d <= c.reach; d++) { const nx = []; for (const q of fr) for (const t of D().R[q].adj) if (!(t in near)) { near[t] = d; nx.push(t); } fr = nx; }
    const L = []; for (const id of TK.sitesOf(f)) { if (id === site || (used && used.includes(id))) continue; const r = D().S[id].r; if (!(r in near)) continue; if (TK.besieger && TK.besieger(id)) continue; if (S0().A.some(a => a.mode === 'fnt' && a.f !== f && !(TK.peace && TK.peace(a.f, f)) && a.path[a.path.length - 1] === r && TK.aThere(a))) continue;   /* 被圍住、被佯攻牽制的地方派不出兵 */
      const x = X(id), n = TK.teams(x.tr), send = Math.min(c.max, Math.floor((n - (x.city ? c.keepCity : c.keepSite)) * c.part)); if (send < c.min) continue; const d = days(id, site); if (!d || d > c.day) continue;   /* 趕不到的叫不來 */
      L.push({ id, d, n: send, eng: atk && X(site).o !== f ? engK(kobo(x)) : null }); }
    return L.sort((a, b) => a.d - b.d || b.n - a.n); };
  /* 從據點抽 n 隊（兵多的種類先抽） */
  RE.take = function (id, n) { const x = X(id), tr = {}; let left = n; for (const k of Object.keys(x.tr).sort((a, b) => x.tr[b] - x.tr[a])) { const v = Math.min(x.tr[k], left); if (v > 0) { tr[k] = v; x.tr[k] -= v; left -= v; } if (!left) break; } TK.addTr(x.tr, {}); return tr; };
  const add = (to, tr) => { for (const k in tr) to[k] = (to[k] || 0) + tr[k]; };

  /* ---------- 即時戰 ---------- */
  const st = (S, si) => { S.rein = S.rein || [{ n: 0, q: [], used: [] }, { n: 0, q: [], used: [] }]; return S.rein[si]; };
  const siteOf = S => S.info.site || (S.info.r != null ? (D().RS[S.info.r] || [])[0] : null);
  RE.info = function (S, si) { const sd = S.side[si], f = sd && sd.f, s = st(S, si), c = C(); if (!f || S.ex || S.done) return { ok: false, why: '無法支援', left: 0 };
    const site = siteOf(S); if (!site) return { ok: false, why: '無法支援', left: 0 }; const left = c.calls - s.n; if (left <= 0) return { ok: false, why: '這一戰的支援已用完', left: 0 };
    const L = RE.cands(f, site, si === 0 && !!S.sg, s.used); if (!L.length) return { ok: false, why: '附近沒有可派兵的據點', left };
    const q = L[0], cost = q.n * c.food; if ((TK.S.F[f].res.food || 0) < cost) return { ok: false, why: '糧不足（需 ' + cost + '）', left, q, cost };
    return { ok: true, left, q, cost, sec: c.t0 + c.tD * q.d }; };
  RE.call = function (S, si) { const I = RE.info(S, si); if (!I.ok) return I.why; const s = st(S, si), sd = S.side[si], c = C();
    TK.S.F[sd.f].res.food -= I.cost; const tr = RE.take(I.q.id, I.q.n); s.n++; s.used.push(I.q.id);
    s.q.push({ at: S.t + I.sec * 60, tr, id: I.q.id, eng: I.q.eng, f: sd.f });
    if (G.UI && sd.f === TK.S.pf) G.UI.toast('援兵：' + TK.MAP.siteName(I.q.id) + ' ' + I.q.n + ' 隊' + (I.q.eng ? '＋' + ((D().N.mil.siege.eng[I.q.eng] || {}).n || '') : '') + '，約 ' + I.sec + ' 秒後到');
    return null; };
  RE.step = function (S) { if (!S.rein) return; for (let si = 0; si < 2; si++) { const s = S.rein[si], sd = S.side[si];
      for (const q of s.q.slice()) { if (S.t < q.at) continue; s.q.splice(s.q.indexOf(q), 1); const side = si ? S.info.B : S.info.A;
        add(side.tr, q.tr); for (const k in q.tr) { const u = sd.U.find(u => !u.n && u.k === k && u.rein); if (u) u.left += q.tr[k]; else sd.U.push({ n: '', k, left: q.tr[k], rein: 1 }); sd.t0 += q.tr[k]; }
        if (q.eng && S.sg && si === 0 && TK.BAT.addEng) TK.BAT.addEng(S, q.eng);
        const F = S.F; S.fx.push({ k: 'heal', x: si ? F.x1 - 120 : F.x0 + 120, y: (F.y0 + F.y1) / 2, t: 0, txt: '援兵到達' }); } } };
  RE.pending = (S, si) => !!(S.rein && S.rein[si].q.some(q => q.at - S.t <= 600));
  /* 戰鬥結束：路上的援兵回原據點 */
  RE.finish = function (S) { if (!S.rein) return; for (const s of S.rein) { for (const q of s.q) { const x = X(q.id); if (x && x.o === q.f) add(x.tr, q.tr); } s.q = []; } };
  /* 電腦方 */
  RE.ai = function (S) { if (S.ex || S.done || S.t < 1200 || S.t % 3600 !== 1200 % 3600) return; const R = TK.BAT.remain;
    for (let si = 0; si < 2; si++) { const sd = S.side[si]; if (!sd.f || (S.ctl && S.ctl.si === si) || sd.f === TK.S.pf) continue; if (R(si) < R(1 - si) * 0.9 && RE.info(S, si).ok) RE.call(S, si); } };

  /* ---------- 快進／電腦對戰：開打前併入 ---------- */
  RE.auto = function (A, B, site) { const c = C(); if (!site) return; const o = { A: [], B: [] };
    const go = (sd, atk, foe, key) => { if (!sd.f || (sd.f === TK.S.pf && TK.S.noRein)) return;   /* r3.825：玩家可設定快進不調援軍 */ let n = 0; const L = RE.cands(sd.f, site, atk, []).slice(0, c.calls);
      for (const q of L) { if (TK.power(sd, foe) >= TK.power(foe, sd) * 1.3) break; const cost = q.n * c.food; if ((TK.S.F[sd.f].res.food || 0) < cost) break;
        TK.S.F[sd.f].res.food -= cost; add(sd.tr, RE.take(q.id, q.n)); n += q.n; if (q.eng && atk && B.def) { B.def = Math.max(1, B.def - 1); } o[key].push(q.id); } return n; };
    go(B, false, A, 'B'); go(A, true, B, 'A'); return o; };
  /* 電腦出兵評估：攻方預期援兵的隊數 */
  RE.expect = (f, site) => RE.cands(f, site, true, []).slice(0, C().calls).reduce((a, q) => a + q.n, 0);
})();
}));

/* ■ 430_tk_live
 * 說明    : 規劃見專案文件 2026-12-20_1520_TENKA_LIVE_BATTLE_PLAN_v1。
 *           ・TL.start(o)：從天下爭霸進本傳引擎打一場。o = { map（本傳場景 id）, mode（'home'＝本傳合戰守本陣／城門）, hero（天下爭霸武將名）, lv（戰鬥等級）, units（[兵種,…]）, done(res) }
 *           ・本傳存檔隔離：進場前把 G.SAVE.data 換成一份複本（沙盒），戰鬥中 flush 不寫入 localStorage；結束時換回原本那份。
 *             沙盒的合戰軍備（kz）清空，不吃本傳的軍奉行升級；合戰勝負、軍功、獎勵只留在沙盒，換回時一起丟掉。
 *           ・主角數值：照天下爭霸武將——攻擊＝標準主角（284 STD）×(0.55＋武力/150)、生命＝標準主角×(0.55＋統率/150)、減傷＝標準主角；
 *             等級＝o.lv（本傳敵人、合戰士兵的成長曲線用同一個等級，雙方強弱照天下爭霸能力比）。
 *           ・結束：本傳合戰算出勝負（c.res）後約 1.5 秒，換回存檔、回到天下爭霸，呼叫 o.done({ ok, why, kills, wave, bhp })。
 *           ・TL.abort()：中途離開（算輸）。
 *           ・戰鬥中不跑本傳劇情（STORY.step／later 整串，這裡掛在最後一層才擋得住各章的掛勾）；不畫右上任務列（108 show）、不開本傳選單（08 show）、
 *             沙盒不寫入（00 flush）、結算回天下爭霸（09 每格呼叫 TL.tick）都改在原檔裡判斷。
 *           ・主角數值掛在 RPG.recalc 最外層（各模組的加成算完才換成天下爭霸數值，不吃本傳裝備）。
 * 依賴    : 00_core（G.SAVE）、07_rpg（RPG.recalc／init）、09_main（主迴圈 G.mode）、18_world（SC.enter）、22_event（EV.enter → 23_warp.battle → 93_kassen）、284_balance（BAL.std）、412（TK.hs）
 */
G.MOD(3580, '430_tk_live', (function () {
  'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, TL = TK.LIVE = { on: false, o: null };
  /* ---------- 主角數值：照天下爭霸武將 ---------- */
  (function hk() { if (!G.RPG || !G.RPG.recalc || !G.BAL) return G.WAIT(hk, 50); const R = G.RPG, rc0 = R.recalc;
    R.recalc = function () { const s = rc0.apply(this, arguments); if (!TL.on || !TL.o || !s) return s;
      const st = TK.hs(TL.o.hero), [a, hp, dr] = G.BAL.std(TL.o.lv), H = G.H, old = H.hpMax, K9 = TK.KZ && TK.KZ.TKS, g = K9 ? K9.fx(K9.gen(TL.o.hero), 0, { gen: 1, n: TL.o.hero, main: ((TL.o.gens || []).find(q => !q.anon) || {}).n === TL.o.hero }) : null;
      for (const k in s) if (typeof s[k] === 'number' && !/^_/.test(k)) s[k] = 0;   /* 先清空本傳加成，再填天下爭霸數值 */
      s.atk = Math.round(a * (0.55 + st[1] / 150)); s.hp = Math.round(hp * (0.55 + st[0] / 150)); s.def = Math.round(dr / Math.max(0.05, 1 - dr) * 80);
      s.crit = 5 + Math.round(st[1] / 20); s.critD = 150; s.cdr = Math.min(30, Math.round(st[2] / 6)); s.spd = 0; s.ls = 0; s.mf = 0; s.gf = 0; s._atk0 = s.atk;
      if (g) { if (TL.o.pk && TL.o.pk[0]) g.atk = Math.round(g.atk * (1 + TL.o.pk[0])); s.hp = g.hp; s.atk = g.atk; s.def = g.def; g.mine = 2; H.tks = g; }   /* 照天下爭霸：生命、攻擊（武力）、防禦 */
      R.S = s; H.hpMax = s.hp; H.hp = old && old !== H.hpMax ? Math.max(H.hp > 0 ? 1 : 0, Math.round(H.hpMax * Math.min(1, H.hp / old))) : Math.min(H.hpMax, old ? H.hp : H.hpMax);   /* 上限改變時照比例 */ return s; }; })();
  /* ---------- 天下爭霸的仗不跑本傳劇情、不畫右上任務列（章節完結橫幅、主線目標都是本傳的） ---------- */
  setTimeout(function hk() { if (!G.STORY || !G.STORY.step) return G.WAIT(hk, 200);
    const s0 = G.STORY.step; G.STORY.step = function () { if (TL.on) { if (G.KBPHYS) G.KBPHYS(); if (G.mode === 'play') { G.CAMLOOK = null;   /* 劇情頭目開場會把鏡頭固定在場景某處，等劇情演完才放；天下爭霸不演劇情，鏡頭就一直停在別的地方（斯芬克斯） */ const X = G.OLB && G.OLB.GX; if (X) X.step(); if (G.BOSS && G.BOSS.airStep) G.BOSS.airStep(); } return; }   /* r3.833：頭目招式的畫面閃白、變暗、聚電、主角擊飛也要每格推進——原本停住，宙斯等武將一放招，整場畫面就一直蓋著一層白 */ return s0.apply(this, arguments); };   /* 劇情不跑，擊退／浮空物理照跑（不然盟友被打飛會卡在空中） */
    if (G.STORY.later) { const l0 = G.STORY.later; G.STORY.later = function () { if (TL.on) return; return l0.apply(this, arguments); }; }
  }, 1500);
  /* ---------- 進場 ---------- */
  /* 蒼真在合戰中：招式鍵（c1～c3）＋技 A＝這把武器原本的 4 個技能（天下爭霸招式表的順序），奧義＝這把武器的奧義；本傳的招式、技 B、秘傳不出現 */
  /* 合戰中：本傳的閒聊泡泡、劇情對話（沙盒存檔裡的任務進度會觸發）一律不出 */
  (function hkD() { if (!G.BANTER || !G.BANTER.say || !G.DLG || !G.DLG.start) return G.WAIT(hkD, 50); const sy = G.BANTER.say, ds = G.DLG.start; G.BANTER.say = function () { if (TL.on) return; return sy.apply(this, arguments); }; if (G.BANTER.draw) { const bd = G.BANTER.draw; G.BANTER.draw = function () { if (TL.on) return; return bd.apply(this, arguments); }; } G.DLG.start = function () { if (TL.on) return; return ds.apply(this, arguments); }; })();
  (function hk4() { const W = G.WPN; if (!W || !W.lv) return G.WAIT(hk4, 50); const lv0 = W.lv;
    W.tk4 = () => (G.TK.KZ && G.TK.KZ.pos && !G.TK.KZ.hRun ? null : W.tk4R());   /* hRun：電腦操作蒼真的那一格 */ W.tk4R = () => { if (!TL.on) return null; const T = ((TK.D && TK.D.SKL) || {})['蒼真'], w = T && T.wpns && T.wpns[W.curId()], wp = W.cur(); if (!w || !wp || !wp.SK) return null; if (W._tk4 && W._tk4w === W.curId()) return W._tk4;
      const m = {}, ks = ['c1', 'c2', 'c3', 'skA']; let i = 0; for (const r of w.s) { const id = r[0].replace(/_basic$/, ''); if (wp.SK[id] && i < 4) m[ks[i++]] = id; } W._tk4 = i ? m : null; W._tk4w = W.curId(); return W._tk4; };
    W.lv = function (sid) { const v = lv0.apply(this, arguments); return TL.on && !v && W.tk4R() ? 1 : v; }; })();   /* 合戰沙盒：還沒學的技能也能用（Lv1） */
  (function hkC() { const W = G.WPN; if (!W || !W.chain) return G.WAIT(hkC, 50); const ch0 = W.chain; W.chain = function () { const c = ch0.apply(this, arguments); return TL.on && c ? [c[0], null, null] : c; }; })();   /* 合戰中招式鍵只出第一段（一鍵一招，不接連段、不出秘傳） */
  (function hk2() { if (!G.hurtHero) return G.WAIT(hk2, 50); const hh = G.hurtHero; G.hurtHero = function (d) { if (TL.on && G.H.tkSh > G.t) arguments[0] = d * 0.6; return hh.apply(this, arguments); }; })();   /* 合戰中被加盾（小雪）：受傷 -40% */
  TL.mob = () => { try { return matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } };   /* 手機：場上人數上限降到 26（卡頓） */
  TL.start = function (o) { if (TL.on) return false; const keep = G.SAVE.data; if (G.UI) { G.UI.ban = null; if (G.UI.bq) G.UI.bq.length = 0; }   /* 之前排著的橫幅不帶進合戰 */
    const sb = G.SAVE.fresh(); for (const k of ['zoom', 'textSpeed', 'font', 'bgm', 'sfx', 'sfxV', 'gfx', 'glr', 'pad', 'vib']) if (keep && keep[k] !== undefined) sb[k] = keep[k];   /* 全新空白存檔：不帶本傳的外觀、被動修煉、名物、任務進度（只留畫面、音量設定） */
    sb.flags.prologue = 1; sb.flags.tut9 = 0; sb.flags.downs = 0; sb.rpg = G.RPG.fresh(); { const hw = o.wpn || ((o.gens || []).find(q => q.n === o.hero) || {}).w || heroW(o); if (hw && G.WPN && G.WPN.BY && G.WPN.BY[hw]) { sb.rpg.weapon = hw; sb.rpg.wp[hw] = { lv: 1, exp: 0 }; } }   /* 武器＝出征時選的那把 */
    sb.kz = { gk: 0, lv: {}, dl: {}, up: {}, br: {}, kamon: 0, sel: (o.units || ['spear', 'shield', 'bow', 'gun']).slice(0, 4), clr: {} };
    const gens = (o.gens || [{ n: o.hero, k: 'spear', teams: 0 }]).map(q => Object.assign({}, q)), pool = {};
    for (const q of gens) if (q.k) pool[q.k] = (pool[q.k] || 0) + (q.teams || 0);   /* 一位武將帶一種兵 */
    if (sb.rpg) { const ps = gens.map(q => { const at = ((TK.D.HB[q.n] || {}).at || ''), m = /^p_(\w+?)_\d+$/.exec(at); return m ? m[1] : null; }).filter(Boolean).slice(0, 4);   /* 夥伴類武將＝本傳夥伴出戰位 */
      sb.rpg.party = ps.concat([null, null]).slice(0, Math.max(2, ps.length)); for (const id of ps) { if (id === 'shiro') sb.flags.shiroJoin = 1; else sb.flags['join_' + id] = 1; sb.rpg.comp = sb.rpg.comp || {}; sb.rpg.comp[id] = Object.assign({}, sb.rpg.comp[id] || {}, { lv: o.lv, exp: 0 }); } }
    sb.war = { mode: o.mode || 'home', ch: 0, map: o.map, diff: { off: 0, i: 0, n: '普通', hp: 1, atk: 1, drop: 0, q: 0 }, tk: { lv: o.lv, gens, pool: o.gens ? pool : Object.assign({}, o.pool || {}), out: {}, foe: Object.assign({}, o.foe || {}), fg: o.fg || [], pk: o.pk || [0, 0], fl: o.fl || null, noRe: o.noRe ? 1 : 0, cap: o.cap || (TL.mob() ? 26 : 40), build: !!o.build, title: o.title || '野戰', sub: o.sub || '', ekamon: o.ekamon, bf: o.bf || null, gid: o.gid || 0, sg: !!o.S, sgSide: o.sgSide || 0, ef: o.ef || null, exp: o.exp || null, wi: o.wi || [], mk: o.mk || null, tv: o.tv || [{}, {}], ter: o.ter || 'plain', amb: o.amb === undefined ? -1 : o.amb, sp0: o.sp0 || null, fn: o.fn || [], fwi: (o.fwi || []).slice(), watch: o.watch === undefined ? undefined : !!o.watch, plan: o.plan || null } }; TL.S = o.S || null;
    if (sb.rpg) { const r = sb.rpg, w = r.eq && r.eq.weapon; r.lv = o.lv; r.pk = 0; r.eq = w ? { weapon: Object.assign({}, w, { aff: [], set: null, rn: 0, sock: [], lk: 0 }) } : {}; r.bag = []; }   /* 不帶本傳裝備：只留武器種類（招式照武器），詞條、套裝、靈紋、勾玉全拿掉 */
    TL.keep = keep; TL.sb = sb; TL.o = o; TL.on = true; TL.mode0 = G.mode; TL.t0 = G.t; TL.endT = 0;
    G.SAVE.data = sb; G.MENU.open = false; G.DLG.list = null;
    const H = G.H; G.RPG.init(); G.RPG.recalc(); H.hp = H.hpMax; H.dashCd = 0; H.cd = {}; H.act = null; H.inv = 0;
    if (G.BANTER) { G.BANTER.cur = null; if (G.BANTER.queue) G.BANTER.queue.length = 0; } G.mode = 'play'; G.playT = 0; G.SC.enter(o.map); if (G.UI) G.UI.layout(); return true; };   /* 換成合戰的 8 鍵排列 */
  /* 沒寫武器的仗（守城等）：用武將資料上記的那把（435 出征頁選的） */
  function heroW(o) { const h = TK.S && TK.S.H && TK.S.H[o.hero]; return (h && h.w) || null; }
  /* ---------- 離場：換回存檔、回天下爭霸 ---------- */
  function leave(res) { if (!TL.on) return; const o = TL.o; try { TL.reinEnd(); } catch (e) { console.warn('tk rein end', e); } TL.errs = []; try { if (TK.SG && TK.SG.clean) TK.SG.clean(); } catch (e) {}   /* 攻城戰加的牆障礙拿掉 */
    try { const B = G.BOSS; if (B) { for (const e of B.allies.slice()) B.allyEnd(e); B.enc = null; B.foes.length = 0; for (const k of ['fx', 'proj', 'zones', 'tg', 'props']) if (B[k]) B[k].length = 0; } if (G.MALLY) G.MALLY.clear(); if (G.OLB && G.OLB.GX) G.OLB.GX.reset(); } catch (e) { console.warn('tk live clean', e); }   /* 友軍頭目、敵方頭目、地圖武將不帶回本傳 */
    try { if (G.TK.KZ) { if (G.TK.KZ.clearQ) G.TK.KZ.clearQ(); if (G.TK.KZ.FXK && G.TK.KZ.FXK.drop) G.TK.KZ.FXK.drop(); G.TK.KZ.NT = null; G.TK.KZ.look = null; G.TK.KZ.camF = null; G.TK.KZ.on = false; G.TK.KZ.c = null; G.TK.KZ.menu = null; G.TK.KZ.pos = null; } if (G.EV) G.EV.cur = null; G.E.length = 0; if (G.LOOT) G.LOOT.length = 0; } catch (e) { console.warn(e); }
    if (G.SC) G.SC.lock = {}; delete G.H.tks; delete G.H.tkMv; for (const P of (G.PARTY && G.PARTY.list) || []) if (P) delete P.tkMv; G.SAVE.data = TL.keep; TL.on = false; TL.pz = null; if (G.GLR) G.GLR.TK = null; if (G.UI) G.UI.layout(); TL.o = null; TL.sb = null; TL.keep = null;
    try { G.RPG.init(); G.RPG.recalc(); } catch (e) {}
    G.mode = 'tenka'; G.MENU.open = false; G.DLG.list = null; if (TK.UI && TK.UI.V && !TK.UI.V.pnl && !['world', 'region'].includes(TK.UI.V.scr)) TK.UI.open('world');   /* 打完回到原本的畫面（地區畫面就留在地區） */
    try { bring(res); } catch (e) { console.warn('tk bring', e); }
    if (o && o.done) try { o.done(res); } catch (e) { console.warn(e); } }
  /* 結算：我方各兵種剩幾名（場上活著＋還沒出的隊×4）、敵方剩幾名 */
  function tally(c) { const tk = c.tk || {}, my = {}, foe = {};
    for (const k in tk.pool || {}) my[k] = (tk.pool[k] || 0) * 4; const R1 = o => Math.max(0, Math.min(1, o.hp / (o.hpMax || 1))); for (const u of c.units || []) if (u.hp > 0) my[u.k] = (my[u.k] || 0) + R1(u);   /* 受傷的兵照剩餘生命算 */
    for (const q of (c.foeQ || []).concat(c.spawnQ || [], c.bq || [])) if (q.tk) foe[q.tk] = (foe[q.tk] || 0) + 1;
    if (c.tkLeft) for (const k in c.tkLeft) foe[k] = (foe[k] || 0) + c.tkLeft[k]; else for (const e of G.E) if (e.kz && !e.wo && e.st !== 'dead' && e.tkK && !e.tkGen) foe[e.tkK] = (foe[e.tkK] || 0) + R1(e);
    const expW = c.ex ? Math.max(0, c.ex.w) : 0, down = (tk.gens || []).filter(q => q.n && !q.anon && (q.dead || q.downs > 0)).map(q => q.n);   /* 戰中倒下過的我方武將（戰後負傷） */
    return { ok: !!(c.res && c.res.ok), why: (c.res && c.res.why) || '', turn: TK.KZ.MO ? TK.KZ.MO.top(c) : [], my, foe, down, expW, kills: c.kills || 0, bhp: c.bhpMax ? c.bhp / c.bhpMax : 0, items: (c.items || []).slice(), wi0: (tk.wi || []).slice(), capt: c.capt ? 1 : 0, capt2: c.capt2 ? 1 : 0, rice: Math.max(0, (c.rice || 0) - (c.rice0 || 0)), exN: c.ex && c.ex.N ? [c.ex.N - (c.ex.left === undefined ? c.ex.N : c.ex.left), c.ex.N] : null }; }
  /* 戰後帶回（r3.818.2）：沒用完的合戰道具收進勢力倉庫、戰中多拿到的兵糧換成勢力的糧 */
  function bring(res) { const S = TK.S, fs = S && S.F[S.pf]; if (!fs || !res) return; const got = [], WL = (TK.D.N.warItem || {}).list || {}; fs.wi = fs.wi || {};
    { const L = (res.items || []).slice(); for (const k of res.wi0 || []) { const i = L.indexOf(k); if (i >= 0) L.splice(i, 1); else if (fs.wi[k] > 0) fs.wi[k]--; } res.items = L; }   /* 出征帶的：用掉才扣，沒用掉的不重複加 */
    for (const k of res.items || []) if (WL[k]) { fs.wi[k] = (fs.wi[k] || 0) + 1; got.push(WL[k].n); } if (res.rice > 0) { fs.res.food += res.rice; got.push('糧 +' + res.rice); }
    const cnt = {}; for (const g of got) cnt[g] = (cnt[g] || 0) + 1; const G2 = Object.keys(cnt).map(k => k + (cnt[k] > 1 ? '×' + cnt[k] : '')); if (G2.length && fs.capId) TK.log(fs.capId, { k: 'big', n: '戰場帶回　' + G2.join('、') }); res.got = G2; }
  /* ---------- 天下爭霸開戰面板「親自操作」（野戰）：照這一戰的兩方兵力、武將開本傳引擎合戰，打完照剩下的兵寫回（406 resolve） ---------- */
  const KK = { yari: 'spear', tate: 'shield', yumi: 'bow', teppo: 'gun', nin: 'ninja', musha: 'samurai' };
  function gensOf(sd) { if (sd.u && sd.u.length) { const L = sd.u.filter(u => u.c > 0 && KK[u.k]).map(u => ({ n: u.n || '', anon: u.n ? 0 : 1, k: KK[u.k], teams: u.c, w: u.w })); for (const n of sd.H || []) if (n && !L.some(q => q.n === n)) L.push({ n, k: L[0] ? L[0].k : 'spear', teams: 0 }); return L; }   /* 出征單位：一位武將帶幾隊什麼兵 */
    const ks = Object.keys(sd.tr || {}).filter(k => sd.tr[k] > 0).sort((a, b) => sd.tr[b] - sd.tr[a]), H = (sd.H || (sd.u || []).map(u => u.n) || []).filter(Boolean), L = [];
    ks.forEach((k, i) => { const n = H[i]; if (n) L.push({ n, k: KK[k], teams: sd.tr[k] }); else L.push({ n: '', anon: 1, k: KK[k], teams: sd.tr[k] }); });   /* 沒武將帶的兵：照樣出陣（無頭像） */
    for (let i = ks.length; i < H.length; i++) L.push({ n: H[i], k: L[0] ? L[0].k : 'spear', teams: 0 }); return L; }
  /* 戰後結算用：打之前先記武將經驗、金糧、俘虜，打完比較 */
  const snap = L => { const S = TK.S, f = S.F[S.pf], h = {}; for (const n of L) if (n && S.H[n]) h[n] = [S.H[n].lv || 1, S.H[n].xp || 0, S.H[n].hurt || 0]; return { h, g: f.res.gold, fo: f.res.food, p: S.P.map(q => q.n) }; };
  const diff = q => { const S = TK.S, f = S.F[S.pf], xp = [], hurt = [], P = S.P.filter(z => !q.p.includes(z.n)), tot = (a, b) => { let v = 0; for (let l = a; l < b; l++) v += TK.xpNeed(l); return v; }; for (const n in q.h) { const h = S.H[n]; if (!h) continue; xp.push([n, Math.max(0, tot(q.h[n][0], h.lv) + (h.xp || 0) - q.h[n][1]), q.h[n][0], h.lv]); if ((h.hurt || 0) > q.h[n][2]) hurt.push(n); } return { xp, hurt, cap: P.filter(z => z.by === S.pf).map(z => z.n), lost: P.filter(z => S.H[z.n] && S.H[z.n].f === S.pf).map(z => z.n), gold: f.res.gold - q.g, food: f.res.food - q.fo }; };
  TL.can = p => { const b = TK.battleOf && TK.battleOf(p); return !!(b && (p.k === 'field' || (p.k === 'siege' && b.site && TK.SG)) && [b.A, b.B].some(s => s.f === TK.S.pf)); };
  /* 一方的全軍加成：研發＋在場武將的特性、名物（412 sideTV）＋同伴關係＋夜之王吸血＋鬼宴（上一場打贏）＋伏兵倍率 */
  const tvOf = (sd, k) => { const L = (sd.H || (sd.u || []).map(u => u.n) || []).filter(Boolean), o = Object.assign({}, sd.f && TK.sideTV ? TK.sideTV(sd.f, L) : {}), F = sd.f && TK.S.F[sd.f], rl = TK.hrelArmyK ? TK.hrelArmyK(L) : 0, nt = L.reduce((a, n) => a + (TK.hv ? TK.hv(n, 'night', 'x') : 0), 0);
    o.allAtk = (o.allAtk || 0) + (rl || 0) + (F && F.feast ? o.feast || 0 : 0) + ((k || 1) - 1); if (nt) o.steal = (o.steal || 0) + nt; return o; };
  /* 開場靈力：基本＋研發＋城內事件留下的靈氣；有神社的城守城 ×1.5 */
  const spOf = (sd, V, site, def) => { const Y = ((TK.D.N.mil || {}).yk || {}).sp || {}, F = sd.f && TK.S.F[sd.f], b = F && F.spB && F.spB.u >= TK.S.t ? F.spB.v : 0; if (b) delete F.spB; const x = def && site && TK.S.X[site]; return ((Y.start || 30) + (V.spStart || 0) + b) * (x && x.city && (x.b || []).some(q => q && q.k === 'jinja' && q.t) ? 1.5 : 1); };
  TL.fromBattle = function (p, after, opt) { opt = opt || {}; const b = TK.battleOf(p); if (!TL.can(p)) return false; const si = b.A.f === TK.S.pf ? 0 : 1, me = si ? b.B : b.A, en = si ? b.A : b.B;
    const tv = [me, en].map(q => tvOf(q, (q.k || 1) / (1 + (q.pk || 0)))), sp0 = [me, en].map((q, i) => spOf(q, tv[i], b.site, p.k === 'siege' && i === (si ? 0 : 1))), ter = (TK.D.N.terr || {})[b.r] || 'plain', amb = b.amb ? (b.amb === (si ? 'B' : 'A') ? 0 : 1) : -1;
    const S = p.k === 'siege' ? TK.BAT.start(p) : null, F = S ? S.F : TK.BAT.field(b);   /* 攻城、守城：409 照這一戰建城牆、設施、器具（432 接到本傳引擎） */
    if (p.k === 'siege' && !S) return false;
    const gens = gensOf(me), foe = {}; for (const k in en.tr || {}) if (en.tr[k] > 0) foe[KK[k]] = (foe[KK[k]] || 0) + en.tr[k];
    /* 大軍：雙方照同一個比例縮小（多的一方最多 per.max 隊），一名士兵代表更多隊；打完照同一比例換算回來 */
    const PM = ((TK.D.N.mil || {}).per || {}).max || 60, tg = gens.reduce((a, q) => a + (q.teams || 0), 0), tf = Object.values(foe).reduce((a, v) => a + v, 0), per = Math.max(1, Math.max(tg, tf) / PM), sc2 = [{}, {}];
    for (const q of gens) if (q.teams > 0) { q.teams = Math.max(1, Math.round(q.teams / per)); sc2[0][q.k] = (sc2[0][q.k] || 0) + q.teams; } for (const k in foe) { foe[k] = Math.max(1, Math.round(foe[k] / per)); sc2[1][k] = foe[k]; }
    const NG = 6, isH = q => (TK.D.HB[q.n] || {}).at === 'hero'; { const nm = gens.filter(q => !q.anon), hi = nm.findIndex(isH); if (hi >= NG) { gens.splice(gens.indexOf(nm[hi]), 1); gens.unshift(nm[hi]); } let c9 = 0; for (const q of gens) if (!q.anon && ++c9 > NG) { q.anon = 1; q.n = ''; } }   /* 一邊最多 6 名武將上場，其他人的兵照樣出 */
    const fg = (en.H || (en.u || []).map(u => u.n) || []).filter(Boolean).slice(0, NG).map(n => ({ n }));
    const fl = {}; { const L = gensOf(en), all = L.filter(q => q.n).map(q => q.n); for (const q of L) if (q.n && !fl[q.k]) fl[q.k] = q.n; fl._ = all[0] || null; }   /* 敵方各兵種由誰帶（帶兵加成跟我方同一套） */
    const named = gens.filter(q => !q.anon), hero = (named.find(q => (TK.D.HB[q.n] || {}).at === 'hero') || named[0] || {}).n || '蒼真';
    const sc = S || F.big ? TK.SG.scene(F) : F.sc, map = sc && G.D.scenes[sc] ? sc : 'WAR_MOMIJI';
    const arm = TK.S.A.find(a => a.id === (p.k === 'field' ? (si ? p.B : p.A) : si ? -1 : p.a)), wi = TK.BAT.wiPick(me.f, arm && arm.wi), sm = o => Object.values(o).reduce((a, v) => a + v, 0), mk = [me, en].map((q, i) => (sm(sc2[i]) ? TK.teams(q.tr) / sm(sc2[i]) : 1));   /* wi：這支部隊帶的道具（守城、沒選＝庫存最多的兩種）；mk：場上一隊代表幾隊 */
    TL.errs = []; TL.rb = { me, en, si, site: b.site || (TK.D.RS[b.r] || [])[0], atk: [p.k === 'siege' && si === 0, p.k === 'siege' && si === 1], n: [0, 0], used: [[], []], q: [], aiT: 0, per, sc: sc2 }; const RB = TL.rb;   /* r3.825：即時合戰的援兵（雙方） */
    return TL.start({ map, bf: map === sc ? F.bf : null, S, sgSide: si, hero, watch: !!opt.watch, plan: opt.plan, lv: 40, gens, foe, fg, pk: [me.pk || 0, en.pk || 0], fl, wi, mk, tv, ter, amb, sp0, fn: [me.f, en.f], fwi: en.f ? TK.BAT.wiPick(en.f, (TK.S.A.find(a => a.id === (p.k === 'field' ? (si ? p.A : p.B) : si ? p.a : -1)) || {}).wi) : [], title: S ? (si ? '守城戰' : '攻城戰') : '野戰', ef: en.f || null, sub: (TK.D.FB[en.f] || {}).n || '野武士', ekamon: en.f ? [...en.f].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 8 : 3,
      done: r => { const d = { A: {}, B: {} }, myId = si ? 'B' : 'A', enId = si ? 'A' : 'B';
        const n0 = [TK.teams(me.tr), TK.teams(en.tr)];
        for (const [sd, id, rem, sc] of [[me, myId, r.my || {}, RB.sc[0]], [en, enId, r.foe || {}, RB.sc[1]]]) for (const k in sd.tr) { const t = sc[KK[k]] || 0, left = t ? Math.min(sd.tr[k], Math.ceil(sd.tr[k] * (rem[KK[k]] || 0) / (t * 4) - 1e-6)) : sd.tr[k], dead = sd.tr[k] - left; if (dead > 0) d[id][k] = dead; sd.tr[k] = left; }   /* 剩下的比例 × 原本的隊數 */
        const n1 = [TK.teams(me.tr), TK.teams(en.tr)], sn = snap(me.H.concat(r.down || []));
        const win = r.ok ? myId : enId; if (S) { S.done = { win, retreat: r.why === '撤退', rem: [0, 0] }; try { TK.BAT.sgCommit(S); } catch (x) { console.warn('tk sgCommit', x); } TK.BAT.b = null; TL.S = null; }   /* 牆傷、城防設施耐久、器具寫回 */
        const ev = TK.resolve(p, { win, dA: d.A, dB: d.B, live: 1, capt: [r.capt && me.f, r.capt2 && en.f].filter(Boolean), why: r.ok ? '' : (r.why || '') });
        for (const n of r.down || []) { const h = TK.S.H[n]; if (h && !h.cap && !h.dead) { h.hurt = Math.max(h.hurt || 0, TK.S.t + 2); ev.push({ k: 'hurt', n }); } }   /* 戰中倒下：負傷 2 回合（被俘照 406） */
        r.sum = Object.assign(diff(sn), { md: S ? (si ? '守城' : '攻城') : '野戰', at: S ? TK.MAP.siteName(b.site) : TK.D.R[b.r].n, en: en.f || '', n0, n1, per: RB.per }); if (after) after(ev, r); } }); };
  /* ---------- 探索／試煉（422 EX.go）：據點地圖照本傳生怪，分波；打完照清掉的波數交給 EX.resolve ---------- */
  TL.fromExp = function (bp, after) { TK.SG.reg(); const D = TK.D, s0 = D.S[bp.id] || {}, bf0 = TK.siteBf ? TK.siteBf(bp.id) : s0.bf, sc = bf0 ? s0.sc : 'TKB_' + (((TK.D.N.terr || {})[s0.r]) || 'plain'),   /* r3.826：探索一律用這個據點自己的地圖；只有本傳俯視城鎮（hub）才用這一區地形的戰場圖 */ EX = TK.EXP, n = EX.waves(bp.id, bp.m, bp.lv), rb = EX.rb(bp.id), r = s0.r;
    const kind = bp.m === 'trial' ? 'yokai' : rb ? rb.k : (EX.yq(bp.id) >= 50 || ((D.N.terr || {})[r] === 'yokai')) ? 'yokai' : 'bandit';
    const gens = (bp.u || []).filter(u => KK[u.k] && (u.n || u.c)).map(u => ({ n: u.n || '', anon: u.n ? 0 : 1, k: KK[u.k], teams: u.c || 0 })), named = gens.filter(q => !q.anon);
    const hero = (named.find(q => (D.HB[q.n] || {}).at === 'hero') || named[0] || {}).n || '蒼真', src = TK.S.X[bp.src], heal = 0.3 * (1 + 0.1 * (src && TK.bonus ? TK.bonus(src, 'wdT') : 0));
    const wk = TL.wildK(bp, rb);   /* r3.826：野怪強度（天下爭霸自己的設定，不照本傳等級） */
    const me9 = { f: TK.S.pf, H: bp.H }, tv = [tvOf(me9), {}];
    return TL.start({ map: sc, bf: sc === s0.sc ? bf0 : null, hero, lv: 40, gens, foe: {}, fg: [], tv, ter: (D.N.terr || {})[r] || 'plain', sp0: [spOf(me9, tv[0]), 0], fn: [TK.S.pf, ''], title: bp.m === 'trial' ? '試煉' : '探索', sub: s0.n || '',
      exp: { n, kind, yt: D.YT[r] || D.YT.C || [], rf: TL.regFoes(r, bp.id), trial: bp.m === 'trial', lv: bp.lv || 1, bag: bp.bag || 0, heal, wk, rb: rb ? rb.lv || 1 : 0 },
      done: r2 => { const d = {}; for (const k in bp.tr) { const left = Math.min(bp.tr[k], Math.ceil(((r2.my || {})[KK[k]] || 0) / 4)), dead = bp.tr[k] - left; if (dead > 0) d[k] = dead; bp.tr[k] = left; }
        const cleared = r2.ok ? n : Math.max(0, r2.expW || 0); TK.BAT.b = { ex: { n, w: cleared }, done: { retreat: r2.why === '撤退' || r2.why === '時間到' } };   /* EX.resolve 讀 BT.b.ex */
        const n1 = TK.teams(bp.tr), n0 = n1 + TK.teams(d), sn = snap(bp.H || []), yq0 = EX.yq(bp.id); let ev = []; try { ev = TK.resolve(bp, { win: r2.ok ? 'A' : 'B', dA: d }); } finally { TK.BAT.b = null; }
        r2.sum = Object.assign(diff(sn), { md: bp.m === 'trial' ? '試煉' : '探索', at: TK.MAP.siteName(bp.id), n0: [n0, 0], n1: [n1, 0], ex: [cleared, n], exN: r2.ok && r2.exN ? [r2.exN[1], r2.exN[1]] : r2.exN, cost: (bp.bag || 0) * 300, yq: [yq0, EX.yq(bp.id)] }); if (after) after(ev, r2); } }); };
  /* ---------- r3.826：探索野怪 ----------
   * 強度倍率＝年份（每 5 年 +10%）×妖氣（0→0.8、100→1.4）×試煉等級（每級 +15%）×巢穴等級（每級 +10%）；表在 numbers.json mil.wild。
   * regFoes：同一區其他據點地圖的本傳原生怪（這張圖本身沒設怪時用）。 */
  const WN = () => Object.assign({ yr: 0.1, yq0: 0.8, yq1: 1.4, trial: 0.15, rb: 0.1 }, (TK.D.N.mil || {}).wild || {});
  TL.wildK = function (bp, rb) { const N = WN(), y = Math.floor(((TK.year ? TK.year() : 1) - 1) / 5), q = Math.max(0, Math.min(100, TK.EXP.yq(bp.id) || 0)) / 100;
    let k = (1 + N.yr * y) * (N.yq0 + (N.yq1 - N.yq0) * q); if (bp.m === 'trial') k *= 1 + N.trial * Math.max(0, (bp.lv || 1) - 1); if (rb) k *= 1 + N.rb * (rb.lv || 1); return Math.round(k * 100) / 100; };
  TL.regFoes = function (r, id) { const D = TK.D, L = []; for (const sid of D.RS[r] || []) { const s = D.S[sid], d = s && s.sc && G.D.scenes[s.sc]; if (d && d.foes) for (const t of d.foes) if (!L.includes(t)) L.push(t); } return L; };
  /* ---------- r3.825：即時合戰援兵（424 的來源規則；我方按軍令「援兵」，電腦方兵力落後自動叫；觀戰時我方也自動叫） ---------- */
  const RC = () => Object.assign({ reach: 1, day: 4, part: 0.5, max: 30, min: 3, calls: 2, food: 30, t0: 30, tD: 10 }, (TK.D.N.mil || {}).rein || {});
  TL.reinInfo = function (side) { const R = TL.rb, RE = TK.REIN; if (!R || !RE || !R.site) return { ok: false, why: '這一戰不能叫援兵' }; const sd = side ? R.en : R.me, f = sd && sd.f, c0 = RC();
    if (!f) return { ok: false, why: '這一戰不能叫援兵' }; const left = c0.calls - R.n[side]; if (left <= 0) return { ok: false, why: '援兵已用完' };
    const L = RE.cands(f, R.site, R.atk[side], R.used[side]); if (!L.length) return { ok: false, why: '附近沒有可派兵的據點', left };
    const q = L[0], cost = q.n * c0.food; if ((TK.S.F[f].res.food || 0) < cost) return { ok: false, why: '糧不足（需 ' + cost + '）', left, q, cost };
    return { ok: true, left, q, cost, sec: c0.t0 + c0.tD * q.d }; };
  /* 暫停：右上選單鍵（本傳選單不開）；音量改完寫回原本的存檔 */
  TL.pause = () => { const c = TK.KZ && TK.KZ.c; if (!TL.on || !c || c.done || !c.ready) return; TL.pz = TL.pz ? null : {}; if (G.IN) { G.IN.stick = null; G.IN.keys.clear(); } };
  TL.vol = (k, v) => { G.SAVE.data[k] = v; if (TL.keep) TL.keep[k] = v; if (k === 'bgm' && G.AU && G.AU.setVol) G.AU.setVol(); };
  TL.reinCall = function (side) { const I = TL.reinInfo(side); if (!I.ok) return I.why; const R = TL.rb, sd = side ? R.en : R.me;
    TK.S.F[sd.f].res.food -= I.cost; const tr = TK.REIN.take(I.q.id, I.q.n); R.n[side]++; R.used[side].push(I.q.id); R.q.push({ at: G.t + I.sec * 60, tr, id: I.q.id, side, f: sd.f });
    G.UI.toast((side ? '敵方援兵：' : '援兵：') + TK.MAP.siteName(I.q.id) + ' ' + I.q.n + ' 隊，約 ' + I.sec + ' 秒後到' + (side ? '' : '（糧 −' + I.cost + '）')); return null; };
  TL.reinStep = function (c) { const R = TL.rb; if (!R) return; const K = G.TK.KZ;
    for (const q of R.q.slice()) { if (G.t < q.at) continue; R.q.splice(R.q.indexOf(q), 1); const sd = q.side ? R.en : R.me; const side = q.side ? 1 : 0, mo = c.tk.mo; for (const k in q.tr) { sd.tr[k] = (sd.tr[k] || 0) + q.tr[k]; if (q.tr[k] > 0 && KK[k]) { q.tr[k] = Math.max(1, Math.round(q.tr[k] / (R.per || 1))); R.sc[side][KK[k]] = (R.sc[side][KK[k]] || 0) + q.tr[k]; if (mo) mo[side ? 'B0' : 'A0'] += q.tr[k] * 4; } }   /* 到達＝併進這一方（戰後照剩下的兵寫回）；場上照同一個縮小比例 */
      if (!q.side) { for (const k in q.tr) { const kk = KK[k]; if (!kk || !(q.tr[k] > 0)) continue; c.tk.gens.push({ n: '', anon: 1, k: kk, teams: q.tr[k], kind: 'anon' }); c.tk.pool[kk] = (c.tk.pool[kk] || 0) + q.tr[k]; } G.UI.banner('援兵到達', TK.MAP.siteName(q.id) + ' 的部隊趕到'); if (K.MO && K.MO.warn) K.MO.warn(c, 'rein' + q.id, '援兵到達　' + TK.MAP.siteName(q.id), c.M.base.x + 60, c.M.base.y); }
      else { for (const k in q.tr) if (KK[k]) K.foeAdd(c, KK[k], q.tr[k]); G.UI.banner('敵方援兵到達', TK.MAP.siteName(q.id) + ' 的部隊趕到'); } }
    if (c.ph !== 'wave' || G.t < (R.aiT || 0)) return; R.aiT = G.t + 3600;   /* 每 60 秒看一次 */
    const mine = c.units.filter(u => u.hp > 0).length + Object.values(c.tk.pool || {}).reduce((a, v) => a + v * 4, 0), foe = G.E.filter(e => e.kz && !e.wo && e.st !== 'dead').length + (c.foeQ || []).length + (c.spawnQ || []).length;
    if (foe < mine * 0.9 && TL.reinInfo(1).ok) TL.reinCall(1);   /* 電腦方：兵力落後就叫 */
    if (c.tk.watch && mine < foe * 0.9 && TL.reinInfo(0).ok) TL.reinCall(0); };   /* 觀戰：我方也照同一條規則自動叫 */
  TL.reinEnd = function () { const R = TL.rb; if (!R) return; for (const q of R.q) { const x = TK.S.X[q.id]; if (x && x.o === q.f) for (const k in q.tr) x.tr[k] = (x.tr[k] || 0) + q.tr[k]; } R.q = []; TL.rb = null; };   /* 還在路上的援兵回原據點 */
  /* r3.825：合戰中的程式錯誤：同一個錯誤只記一次，畫面左下角顯示最近一則（截圖就能看到是哪裡） */
  TL.errs = []; TL.err = function (k, e) { const m = k + '：' + String((e && e.message) || e).slice(0, 80), st = String((e && e.stack) || '').split('\n')[1] || ''; if (!TL.errs.some(q => q.m === m)) { TL.errs.push({ m, st: st.trim().replace(/https?:\/\/[^/]+\//, ''), t: G.t }); if (TL.errs.length > 20) TL.errs.shift(); console.error('tk live', m, st); } };
  (function hkE() { if (!G.UI || !G.UI.draw) return G.WAIT(hkE, 80); const d0 = G.UI.draw; G.UI.draw = function () { const r = d0.apply(this, arguments); if (TL.on && TL.errs.length) { const q = TL.errs[TL.errs.length - 1], x = G.ctx, t = '錯誤 ' + TL.errs.length + '｜' + q.m + '｜' + q.st.slice(0, 60);
      x.font = `700 ${9 * G.FS()}px ${G.FONT}`; const w = Math.min(G.LW - 20, x.measureText(t).width + 12); x.fillStyle = 'rgba(80,10,10,.85)'; G.rr(8, G.LH - 22 - G.SAFE.b, w, 16, 4); x.fill(); G.txt(t, 14, G.LH - 14 - G.SAFE.b, 9, '#ffd0c0', 'left', G.FONT, 700); } return r; }; })();
  TL.abort = () => { const c = G.TK.KZ && G.TK.KZ.c; leave(c ? Object.assign(tally(c), { ok: false, why: '撤退' }) : { ok: false, why: '撤退' }); };
  /* 本傳合戰結算後 1.5 秒回天下爭霸（在合戰自己回城之前）；09_main 每格呼叫 */
  TL.tick = function () { if (!TL.on) return; const K = G.TK.KZ, c = K && K.c; try { if (c && !c.done) TL.reinStep(c); } catch (e) { console.warn('tk rein', e); } if (c && c.rice0 === undefined && c.rice !== undefined) c.rice0 = c.rice;   /* 開場的兵糧不算戰利品 */
    if (c && c.done && c.res) { if (!TL.endT) TL.endT = G.t + 110; if (G.t >= TL.endT) leave(tally(c)); } };
  /* ---------- r3.824：進合戰前，雙方武將的圖、動作、招式特效全部載好才進場（載入畫面＋進度） ---------- */
  TL.need = function (o) { const D = TK.D, KZ = G.TK.KZ, A = G.ANIM, J = [], seen = new Set();
    const add = (lab, key, fn) => { if (!key || seen.has(key)) return; seen.add(key); J.push({ lab, key, fn }); };
    { const hw = o.wpn || ((o.gens || []).find(q => q.n === o.hero) || {}).w || heroW(o), wid = hw && G.WPN && G.WPN.BY && G.WPN.BY[hw] ? hw : ((G.RPG.fresh && G.RPG.fresh().weapon) || 'katana'); add(o.hero || '蒼真', 'w_' + wid, () => A.useWeapon(wid)); }   /* 蒼真的武器圖（從標題直接進天下爭霸時，本傳沒載過這把＝蒼真不會出現） */
    if (o.map && G.ASSET && G.ASSET.img) add('戰場', 'map:' + o.map, () => G.ASSET.img(o.map, 'a/m/' + o.map + '.webp'));   /* 戰場底圖 */
    const names = (o.gens || []).filter(q => !q.anon && q.n).map(q => q.n).concat((o.fg || []).map(q => q.n).filter(Boolean));
    for (const n of names) { const at = (D.HB[n] || {}).at || '';
      if (at && at !== 'hero') { if (/^b_/.test(at)) add(n, at, () => { try { return G.BOSS.load(at.slice(2)); } catch (e) { return A.load(at); } });
        else if (/^p_/.test(at)) { const m = /^p_(\w+?)_\d+$/.exec(at); add(n, at, () => Promise.all([A.load(at)].concat(m && G.PARTY && G.PARTY.load ? [G.PARTY.load(m[1])] : []))); }
        else if (/^n_/.test(at)) add(n, at, () => A.load(at));
        else add(n, 'e:' + at, () => KZ.fxLoad('e:' + at)); }
    }
    if (names.length) add('招式特效', 'tkfx', () => KZ.FXK.loadFor(names));
    return J; };
  TL.ld = null;
  { const st0 = TL.start; TL.start = function (o) { if (TL.on || TL.ld) return false; if (o._pre) return st0.call(TL, o);
      let J = []; try { J = TL.need(o); } catch (e) { console.warn('tk need', e); } if (!J.length) return st0.call(TL, o);
      const L = TL.ld = { n: 0, m: J.length, bad: [] };
      const one = j => new Promise(res => { let d = 0; const fin = ok => { if (d) return; d = 1; L.n++; if (!ok) L.bad.push(j.lab + '（' + j.key + '）'); res(); };
        try { Promise.resolve(j.fn()).then(() => fin(1), () => fin(0)); } catch (e) { fin(0); } setTimeout(() => fin(0), 20000); });
      Promise.all(J.map(one)).then(() => { TL.ld = null; o._pre = 1; if (!G.SC.def && G.D.scenes[o.map]) G.SC.def = G.D.scenes[o.map];   /* 從標題直接進來時還沒有場景：先填上，換圖載入的那幾格不會報錯 */ if (L.bad.length) { console.warn('tk preload fail', L.bad); G.UI.toast('有 ' + L.bad.length + ' 個圖檔載入失敗：' + L.bad.slice(0, 2).join('、')); } st0.call(TL, o); });
      return true; }; }
  (function hkL() { if (!TK.draw || !TK.down) return G.WAIT(hkL, 60); const d0 = TK.draw, w0 = TK.down;
    TK.draw = function () { d0.apply(this, arguments); const L = TL.ld; if (!L) return; const x = G.ctx, W = G.LW, Hh = G.LH, bw = Math.min(420, W * 0.6), bx = (W - bw) / 2, by = Hh / 2 + 10;
      x.save(); x.fillStyle = 'rgba(12,8,6,.82)'; x.fillRect(0, 0, W, Hh); G.txt('出陣準備中…', W / 2, Hh / 2 - 22, 20, '#f3d98a', 'center', G.FONT_S, 900);
      x.fillStyle = 'rgba(255,255,255,.12)'; G.rr(bx, by, bw, 12, 6); x.fill(); x.fillStyle = '#e8c25a'; G.rr(bx, by, Math.max(12, bw * L.n / L.m), 12, 6); x.fill();
      G.txt(L.n + '／' + L.m, W / 2, by + 32, 13, '#e9dcc2', 'center', G.FONT, 800); x.restore(); };
    TK.down = function () { if (TL.ld) return; return w0.apply(this, arguments); }; })();
})();
}));

/* ■ 432_tk_siege
 * 說明    : 天下爭霸的攻城戰照原設計（409 buildSiege：斜放牆、城門、凸出段、牆數看本丸、材質看城防、城防設施格、攻城器具、牆傷留到下一仗），
 *           戰鬥改由本傳合戰引擎（431）跑：士兵、武將、主角都是本傳的單位，城牆是地圖上的障礙。
 *           ・TL（430）先用 409 BT.start 照這一戰建出 S.sg，再把 S 交給這裡；牆段、設施、器具的生命換成本傳合戰的數值（×HPF）。
 *           ・牆段：完好＝可走範圍的障礙（擋人）；打破＝破口可以走。雲梯架好後攻方可以從梯腳翻過去。
 *             我方攻城：牆段在 G.E 放一個看不見的替身（wo＝twall），士兵、主角、武將都打得到；守方：敵兵改打牆段。
 *           ・設施：守城＝本傳合戰的防禦物（431 c.st，原本的效果）；攻城＝敵方設施（箭樓、大砲射我方，油壺、拒馬傷人，米倉回血）。
 *           ・器具（攻方）：衝車撞城門、雲梯架牆、投石車／大砲打牆與設施、輜重車回血；守城時是敵方的（G.E，打得到），攻城時是我方的。
 *           ・勝負：攻城＝打光守軍，或拆光設施後在本丸站滿 30 秒；時間到算輸。守城＝本陣被攻破就輸，撐到時間到算贏。
 *           ・畫法：牆、設施、器具照 414 的畫法（W.SGD），座標用地圖座標（geoOv）。
 *           ・大合戰地圖：天下爭霸 8 張戰場圖登記成本傳場景 TKB_<地形>。
 * 依賴    : 409（TK.BAT）、414（TK.WAR.SGD）、430（TK.LIVE）、431（TK.KZ、K.I）
 */
G.MOD(3640, '432_tk_siege', (function () {
G.TK = G.TK || {};
(function () {
  const TK = G.TK, SC = G.SC, H = G.H, SGM = TK.SG = {};
  const cl = G.FN.clamp, R = G.FN.rnd;
  const BT = () => TK.BAT, K = () => TK.KZ, I = () => TK.KZ.I, LX = (L, y) => TK.BAT.LX(L, y), C = () => TK.D.N.mil.siege;
  const pieceAt = (L, y) => L.P.find(p => y >= p.top && y < p.bot) || null;

  /* ---------- 大合戰地圖：8 張戰場圖登記成場景 ---------- */
  const TERR = ['plain', 'forest', 'river', 'snow', 'desert', 'harbor', 'nordic', 'yokai'];
  function reg() { if (!G.D || !G.D.scenes) return; for (const t of TERR) { const id = 'TKB_' + t; if (G.D.scenes[id]) continue;
      G.D.scenes[id] = { name: '合戰', w: 3000, h: 1200, outer: [[0, 620], [3000, 620], [3000, 1185], [0, 1185]], obstacles: [], start: [160, 905], nodes: {}, portals: [], region: 'wind', lv: 40, foes: [], depth: [0.85, 1.15], noSave: true };
      if (G.WORLD && G.WORLD.meta) G.WORLD.meta[id] = { lv: 40, spawn: [0, 0], foes: [], mats: [] }; } }
  (function hkA() { if (!G.ASSET || !G.ASSET.img || !G.ASSET.boot) return G.WAIT(hkA, 60); const img0 = G.ASSET.img.bind(G.ASSET);
    G.ASSET.img = (k, src) => img0(k, /^TKB_/.test(k) ? 'a/tk/war/battle_' + k.slice(4) + '.webp' : src);
    const boot0 = G.ASSET.boot.bind(G.ASSET); G.ASSET.boot = () => boot0().then(r => { try { reg(); } catch (e) { console.warn('tk sg reg', e); } return r; }); try { reg(); } catch (e) {} })();
  SGM.reg = reg;   /* 開戰前一定再登記一次：載入太快時掛勾還沒接上，會少了這 8 張圖，城戰就跑到紅葉河原去打 */
  SGM.scene = F => (reg(), F.big) ? 'TKB_' + (TERR.includes(F.sc.slice(7)) ? F.sc.slice(7) : 'plain') : F.sc;

  /* ---------- 本陣、出口（431 K.start 用） ---------- */
  SGM.map = function (id, tk) { const S = TK.LIVE.S; if (!S || !S.sg) return null; const F = S.F, sg = S.sg, cy = (F.y0 + F.y1) / 2, hh = F.y1 - F.y0, mine = tk.sgSide, front = sg.lines[0];
    const sn = (x, y) => (SC.snap && (SC.snap(x, y, 'open', 200) || SC.snap(x, y, 'walk', 400))) || [x, y];
    let base, routes;
    if (mine === 1) { base = { x: sg.base.x, y: sg.base.y, r: 46 }; routes = [0.5, 0.25, 0.75].map(f => { const p = sn(F.x0 + 40, F.y0 + hh * f); return { x: [p[0] - 6, p[0] + 6], y: [p[1] - 8, p[1] + 8], w: 1, path: [] }; }); }   /* 守城：敵軍從左邊攻來 */
    else { const p0 = sn(F.x0 + 140, cy); base = { x: p0[0], y: p0[1], r: 46 };   /* 攻城：我方本陣在左，守軍站在第一道牆後 */
      routes = [0.5, 0.25, 0.75].map(f => { const y = F.y0 + hh * f, x = LX(front, y) + 90, x1 = Math.min(sg.base.x - 60, x + (F.big ? 200 : 120));   /* r3.822：守軍站近牆後，看得到、射得到 */ return { x: [x, Math.max(x + 10, x1)], y: [y - 30, y + 30], w: 1, path: [] }; }); }

    return { n: S.info && S.info.site && TK.D.S[S.info.site] ? TK.D.S[S.info.site].n : '城', p: 4, auto: 1, sg: 1, base, banner: [base.x + 27, base.y - 8], ebanner: mine === 1 ? [F.x0 + 60, cy] : [sg.base.x - 20, sg.base.y - 10], routes, slots: [],
      human: ['yaribushi', 'ashiyumi'], yokai: ['akaoni'], boss: 'kagemusha', bossN: '敵將' }; };

  /* ---------- 開戰 ---------- */
  SGM.setup = function (c) { SGM.clean(); const S = TK.LIVE.S, sg = S.sg, mine = c.tk.sgSide, d = SC.def, HPF = I().refHp(c) / 9 * 0.45;
    const M = c.sgm = { S, sg, mine, F: S.F, HPF, eng: [], bld: [], t0: 0, tmax: S.tmax || 180 * 60, cap: 0 };
    if (!S.F.big) { const F = S.F, W = d.w || 4000, Hh = d.h || 3000, m = 30, T0 = Math.min(...sg.lines.map(L => L.P[0].top)), B0 = Math.max(...sg.lines.map(L => L.P[L.P.length - 1].bot)), ya = Math.max(F.y0 - m, T0 + 6), yb = Math.min(F.y1 + m, B0 - 6);   /* 上下邊界接到牆的兩端，不留縫 */
      const R4 = [[[-50, -50], [W + 50, -50], [W + 50, ya], [-50, ya]], [[-50, yb], [W + 50, yb], [W + 50, Hh + 50], [-50, Hh + 50]],
        [[-50, ya], [F.x0 - m, ya], [F.x0 - m, yb], [-50, yb]], [[F.x1 + m, ya], [W + 50, ya], [W + 50, yb], [F.x1 + m, yb]]];
      for (const q of R4) { d.obstacles.push(q); POLY.push([d, q]); } }   /* 一般地圖：戰場只在天下爭霸的戰場範圍內（牆從上緣接到下緣，不能從旁邊繞過去） */
    const WK = C().wallK || 0.012;   /* r3.822：牆原本要打二十多分鐘，改成大軍約 1 分鐘打出破口 */
    for (const L of sg.lines) for (const p of L.P) { const r = p.max ? p.hp / p.max : 1; p.max = Math.round(p.max * HPF * WK); p.hp = Math.round(p.max * r); p.fl = 0; if (p.hp > 0) addPoly(p);
      if (mine === 0 && p.hp > 0) { const y = cl(p.yc, M.F.y0 + 12, M.F.y1 - 12); if (y >= p.top - 4 && y <= p.bot + 4) { const e = I().spawnObj(c, 'twall', LX(L, y) - p.hl - 8, y, p.hp, { sgo: 1, sgp: p, hpMax: p.max, ratio: 1.6 }); if (e) p.ge = e; } } }
    for (const b of sg.B) { const r = b.r0 || (b.max ? b.hp / b.max : 1); b.max = Math.round(b.max * HPF * (mine === 0 ? WK * 1.5 : 1));   /* 攻城時敵方設施也同比例調低 */ b.hp = Math.round(b.max * r);
      if (mine === 1) { const k = b.k === 'depot' ? 'ricepile' : b.k; if (b.k !== 'camp') { const st = I().addSt(c, k, b.x, b.y, r); if (st) { st.sgb = b; b.kst = st; if (st.poly) POLY.push([SC.def, st.poly]); } } }   /* 守城：照本傳合戰的防禦物上場 */
      else { const e = I().spawnObj(c, 'tbld', b.x, b.y, b.hp, { sgo: 1, sgb: b, hpMax: b.max, ratio: 1.3 }); if (e) b.ge = e; if (b.solid) { b.poly = [[b.x - 34, b.y - 12], [b.x + 34, b.y - 12], [b.x + 34, b.y + 10], [b.x - 34, b.y + 10]]; d.obstacles.push(b.poly); POLY.push([d, b.poly]); } } }
    sg.eng = sg.eng.map((e, i) => adoptEng(c, e, i)); M.eng = sg.eng; M.cmdCd = { buy: 0, fix: 0 }; };
  /* r3.825：器具上場（開戰時、合戰中買的都走這裡） */
  function adoptEng(c, e, i) { const M = c.sgm, E = C().eng[e.k] || { hp: 500 }, HPF = M.HPF, hp = Math.round(E.hp * HPF * (1 + 0.3 * ((e.lv || 1) - 1)) * (e.r0 || 1)), mx = Math.round(E.hp * HPF * (1 + 0.3 * ((e.lv || 1) - 1)));
    const x = M.F.x0 + 40 + (i % 3) * 30, y = cl((M.F.y0 + M.F.y1) / 2 + (i % 2 ? 1 : -1) * (40 + 30 * (i % 4)), M.F.y0 + 20, M.F.y1 - 20);
    if (M.mine === 1) { const g = I().spawnObj(c, 'teng', x, y, hp, { sgo: 1, hpMax: mx }); if (!g) return e; Object.assign(g, { k: e.k, lv: e.lv || 1, br: e.br, buy: e.buy, max: mx, use: 0, cd: 0, side: 0, eng: 1, face: 1, mv: 1 }); return g; }
    Object.assign(e, { x, y, hp, max: mx, cd: 0, st: 'walk', t: 0, mv: 1 }); return e; }
  /* ---------- r3.825：合戰中的器具／城防指令（原本 411 自製戰場有：購器、整備、購設、修繕；本傳引擎合戰補上） ---------- */
  const CMDCD = 30 * 60;
  SGM.info = function (c) { const M = c && c.sgm; if (!M) return null; const S = M.S, atk = M.mine === 0, I0 = atk ? BT().buyInfo(S) : BT().dbuyInfo(S), f = S.side[M.mine].f, R = f && TK.S.F[f] ? TK.S.F[f].res : {};
    const rc = Math.round(100 * (1 - (BT().TVs ? BT().TVs(S, 1, 'repair') : 0)));
    return { atk, I: I0, left: Math.max(0, I0.max - I0.n), cd: I0.cd || 0, fixCd: M.cmdCd ? M.cmdCd.fix : 0, rc, res: R }; };
  SGM.buy = function (c, k) { const M = c.sgm; if (!M || c.done) return '不是攻城戰'; const S = M.S, sg = S.sg;
    if (M.mine === 0) { const n0 = sg.eng.length, w = BT().buyEng(S, k); if (w) return w; for (let i = n0; i < sg.eng.length; i++) sg.eng[i] = adoptEng(c, sg.eng[i], i); M.eng = sg.eng; return null; }
    const n0 = sg.B.length, w = BT().buyBld(S, k); if (w) return w; for (let i = n0; i < sg.B.length; i++) { const b = sg.B[i], r = 1; b.max = Math.round(b.max * M.HPF); b.hp = b.max; const st = I().addSt(c, b.k, b.x, b.y, r); if (st) { st.sgb = b; b.kst = st; if (st.poly) POLY.push([SC.def, st.poly]); } } return null; };
  SGM.fix = function (c) { const M = c.sgm; if (!M || c.done) return '不是攻城戰'; if (M.cmdCd.fix > 0) return '冷卻中（' + Math.ceil(M.cmdCd.fix / 60) + ' 秒）'; const S = M.S, sg = S.sg;
    if (M.mine === 1) { const inf = SGM.info(c), R = inf.res; if ((R.wood || 0) < inf.rc || (R.stone || 0) < inf.rc) return '木材或石材不足（各需 ' + inf.rc + '）'; R.wood -= inf.rc; R.stone -= inf.rc;   /* 修繕：牆、設施回 15% */
      for (const L of sg.lines) for (const p of L.P) if (p.hp > 0) p.hp = Math.min(p.max, p.hp + p.max * 0.15);
      for (const b of sg.B) if (b.hp > 0) { b.hp = Math.min(b.max, b.hp + b.max * 0.15); if (b.kst && b.kst.hp > 0) b.kst.hp = Math.min(b.kst.hpMax || b.kst.hp, b.kst.hp + (b.kst.hpMax || 0) * 0.15); }
      G.UI.toast('修繕：城牆、設施回復 15%'); }
    else { const L = M.eng.filter(e => e.hp > 0 && e.st !== 'dead'); if (!L.length) return '沒有可整備的器具'; for (const e of L) e.hp = Math.min(e.max, e.hp + e.max * 0.2); G.UI.toast('整備：器具回復 20%'); }   /* 整備：器具回 20% */
    M.cmdCd.fix = CMDCD; return null; };
  /* 電腦那一方：守方牆損一半修繕、敵軍接近買設施；攻方器具損壞整備、牆完好又沒器具就買（照 411 的規則） */
  function aiCmd(c, ai) { const M = c.sgm, S = M.S, sg = S.sg; if (G.t % 60) return;
    if (ai === 1) { const P = sg.lines.flatMap(L => L.P).filter(p => p.hp > 0); if (P.length && P.reduce((a, p) => a + p.hp / p.max, 0) / P.length < 0.5 && !(M.aiFix > G.t)) { const f = S.side[1].f, R = f && TK.S.F[f] && TK.S.F[f].res; if (R && R.wood >= 100 && R.stone >= 100) { R.wood -= 100; R.stone -= 100; for (const p of P) p.hp = Math.min(p.max, p.hp + p.max * 0.15); M.aiFix = G.t + CMDCD; } } }
    else if (!M.eng.some(e => e.hp > 0 && e.st !== 'dead') && sg.lines.some(L => L.P.every(p => p.hp > 0)) && S.side[0].f) { const I0 = BT().buyInfo(S), k = ['ram', 'catapult', 'ladder'].find(q => I0.ks.includes(q) && I0.gold >= I0.price(q) + 200); if (k && I0.cd <= 0 && I0.n < I0.max) { const n0 = sg.eng.length; if (!BT().buyEng(S, k)) { for (let i = n0; i < sg.eng.length; i++) sg.eng[i] = adoptEng(c, sg.eng[i], i); M.eng = sg.eng; G.UI.toast((ai === M.mine ? '我軍' : '敵軍') + '追加了' + I0.name(k)); } } } }
  SGM.engList = function (c) { const M = c && c.sgm; if (!M) return []; const E0 = C().eng;
    return M.eng.map(e => { const dead = e.hp <= 0 || e.st === 'dead', st = e.k === 'cart' && e.used ? '已補給' : dead ? '損毀' : e.st === 'set' ? (e.k === 'ladder' ? '架設中・剩 ' + Math.max(0, e.use || 0) + ' 次' : '架設中') : e.mv ? '前進中' : (e.k === 'ram' || e.k === 'catapult' || e.k === 'cannon') ? '攻擊中' : '待命';
      return { e, n: (E0[e.k] || {}).n || e.k, lv: e.lv || 1, hp: dead ? 0 : Math.round(100 * e.hp / (e.max || 1)), st, dead }; }); };

  /* 牆段的障礙（可走範圍） */
  const POLY = [];   /* 加進地圖的障礙：打完全部拿掉（一般地圖不能留著看不見的牆） */
  function addPoly(p) { const L = p.L, a = p.top, b = p.bot; p.poly = [[LX(L, a) - p.hl, a], [LX(L, a) + p.hr, a], [LX(L, b) + p.hr, b], [LX(L, b) - p.hl, b]]; SC.def.obstacles.push(p.poly); POLY.push([SC.def, p.poly]); }
  SGM.clean = function () { for (const [d, q] of POLY) if (d.obstacles) d.obstacles = d.obstacles.filter(o => o !== q); POLY.length = 0; };
  function breach(c, p) { if (p.poly) { SC.def.obstacles = SC.def.obstacles.filter(q => q !== p.poly); p.poly = null; } p.hp = 0; if (p.lad) p.lad = null;
    if (p.ge && p.ge.st !== 'dead') { p.ge.hp = 0; p.ge.st = 'dead'; p.ge.t = 0; }
    for (const b of c.sgm.sg.B) if (b.onP === p && b.hp > 0) killB(c, b);
    G.FX.push({ k: 'dust', x: LX(p.L, p.yc), y: p.yc, t: 0, life: 30 }); if (G.VX && G.VX.s2) G.VX.s2('fx_debris', { x: LX(p.L, p.yc), y: p.yc - 20, k: 1.4, life: 34 }); SC.shake = Math.max(SC.shake || 0, 8);
    K().MO.rush(c, c.sgm.mine === 0 ? 0 : 1, p); }
  /* 牆、門只有器具（衝車、投石車、大筒、大筒齊射）打得動；人用手砍只剩一點點（numbers.json mil.siege.hand） */
  /* 人打牆、打門：雙方同一條算法——一名標準士兵一下打掉「Lv1 標準牆段生命 × hand」，再照攻擊力（最多 handMax 倍）、招式倍率（最多 3 倍）、牆的防禦打折 */
  SGM.hit = (c, p, A, mult) => { if (!p || p.hp <= 0) return; const N = C(), S9 = A && A.tks, X = (S9 && S9.hx) || {}, std = SGM.std || (SGM.std = (K().TKS.troop('spear', null, null) || {}).atk || 1), at = Math.min(N.handMax || 3, ((S9 && S9.atk) || std) / std); hurtPiece(c, p, N.wallHp * c.sgm.HPF * (N.wallK || 0.012) * (N.hand || 0.002) * at * Math.max(0.3, Math.min(3, mult || 1)) * 100 / (100 + (p.def || 0)) * (1 + (X.structDmg || 0) + (p.g ? X.gateDmg || 0 : 0))); };
  const EW = (c, dmg, e) => dmg * (C().wallK || 0.012) * (C().engK || 0.1) * ({ catapult: 1.8, cannon: 1.8 }[e.k] || 1), EB = (c, dmg) => dmg * (c.sgm.mine === 0 ? (C().wallK || 0.012) * 0.4 : 0.25);   /* 器具打牆、打設施 */
  function hurtPiece(c, p, d) { if (p.hp <= 0) return; p.hp -= d; p.fl = 16; if (p.ge) p.ge.hp = Math.max(0, p.hp); if (p.hp <= 0) breach(c, p); }
  function killB(c, b) { b.hp = 0; b.st = 'dead'; if (b.poly) { SC.def.obstacles = SC.def.obstacles.filter(q => q !== b.poly); b.poly = null; } if (b.ge && b.ge.st !== 'dead') { b.ge.hp = 0; b.ge.st = 'dead'; b.ge.t = 0; } if (b.kst && b.kst.hp > 0) I().breakStruct(c, b.kst); }
  const pieceT = (c, p, y) => { const yy = cl(y, Math.max(p.top + 14, c.sgm.F.y0), Math.min(p.bot - 14, c.sgm.F.y1)); return { x: LX(p.L, yy) - p.hl - 10, y: yy, r: 16, pc: p, alive: () => p.hp > 0, hurt: (d, e) => SGM.hit(c, p, e, 1) }; };

  /* ---------- 牆擋路：改走破口、雲梯，或打牆、守在牆後 ---------- */
  function firstLine(sg, x0, x1, y) { let best = null, bd = 1e9; for (const L of sg.lines) { const X = LX(L, y), p = pieceAt(L, y), hl = p && p.hp > 0 ? p.hl : 22, hr = p && p.hp > 0 ? p.hr : 22;
      const s0 = x0 <= X - hl ? -1 : x0 >= X + hr ? 1 : 0, s1 = x1 < X ? -1 : 1; if (!s0 || s0 === s1) continue; const d = Math.abs(X - x0); if (d < bd) { bd = d; best = L; } } return best; }
  const ladOk = p => p.hp > 0 && p.lad && p.lad.es === 'set' && p.lad.st !== 'dead' && p.lad.hp > 0 && p.lad.use > 0;
  function route(c, o, tx, ty, side, rg) { const M = c.sgm, F = M.F; if (rg && Math.hypot(tx - o.x, (ty - o.y) * 1.4) < rg) return null;   /* 遠程：射程內隔牆也射得到 */
    const L = firstLine(M.sg, o.x, tx, o.y); if (!L) return null; const dir = Math.sign(tx - o.x) || 1;
    let best = null, bp = null, bd = 1e9; for (const p of L.P) { if (!(p.hp <= 0 || (p.op && (side === 0 || o._sal)) || (side === 0 && dir > 0 && ladOk(p)))) continue; const lo = Math.max(p.top + 14, F.y0), hi = Math.min(p.bot - 14, F.y1); if (lo > hi) continue;
      const y = p.hp > 0 && !p.op ? cl(p.lad.y, lo, hi) : cl(o.y, lo, hi), dd = Math.abs(y - o.y); if (dd < bd) { bd = dd; best = y; bp = p; } }
    if (best !== null) { const X = LX(L, best), ext = bp.hp > 0 ? (dir > 0 ? bp.hl : bp.hr) : 22;
      if (bp.hp > 0 && !bp.op) { const fx = X - bp.hl - 14, cross = u => { if (Math.hypot(u.x - fx, u.y - best) < 30 && ladOk(bp)) { u.x = X + bp.hr + 40; u.y = best; u._sgok = G.t; u._sgx = u.x; u._sgy = u.y; bp.lad.use -= 0.25; if (bp.lad.use <= 0) { bp.lad.st = 'dead'; bp.lad.es = ''; bp.lad.hp = 0; bp.lad = null; } } };   /* 爬雲梯：4 人＝用掉 1 次 */
        return { mp: 1, x: fx, y: best, cross }; }
      return Math.abs(o.x - X) < 60 + ext && Math.abs(o.y - best) < 12 ? { mp: 1, x: X + dir * (90 + ext), y: best } : { mp: 1, x: X - dir * (40 + ext), y: best }; }
    if (side === 0) return { wall: L }; const X = LX(L, o.y), p = pieceAt(L, o.y), e2 = p ? (dir > 0 ? p.hl : p.hr) : 22; return { mp: 1, x: X - dir * (50 + e2), y: o.y, hold: 1 }; }   /* 守方：站到牆內側（對著敵人） */
  SGM.blocked = (c, o, x, y) => !!firstLine(c.sgm.sg, o.x, x, o.y);   /* 中間隔著牆 */
  /* 攻方要打的牆段：最近的（城門優先一點） */
  function wallOf(c, o, L) { const at = c.sgm.mine === 0 ? 0 : 1, m9 = c.cm9 && c.cm9[at], pl = m9 && K().CM.on(c, at) && (o._cg === 1 && m9.feint ? m9.feint : m9.plan); if (pl && pl.hp > 0 && pl.L === L && !o.eng) return pl;   /* 大將指定的突破口 */
    let best = null, bd = 1e9; for (const p of L.P) { if (p.hp <= 0) continue; const lo = Math.max(p.top, c.sgm.F.y0), hi = Math.min(p.bot, c.sgm.F.y1); if (lo > hi) continue; const d = Math.abs(cl(o.y, lo, hi) - o.y) - (p.g ? 40 : 0); if (d < bd) { bd = d; best = p; } } return best; }
  /* 牆不能穿：頭目的突進、瞬移、擊退、主角閃身等會直接改座標，不經可走範圍——這一格跨過完好的牆段就退回原位（雲梯翻牆除外） */
  function wallClamp(c, o) { if (!o || o.hp <= 0) return; if (o._sgC !== c) { o._sgC = c; o._sgS = []; o._sgP = null; o._sgok = 0; }   /* 主角這種跨場次的人：每一場重新記（原本帶著上一場的位置，一開戰就被拉到城牆另一邊） */ const Ls = c.sgm.sg.lines, S = o._sgS;   /* 每道牆記「上次在哪一邊」（牆厚度裡算中間，不算換邊） */
    if (o._sgok === G.t) { S.length = 0; o._sgP = null; }
    for (let i = 0; i < Ls.length; i++) { const L = Ls[i], p = pieceAt(L, o.y), X = LX(L, o.y), hl = p ? p.hl : 22, hr = p ? p.hr : 22, sd = o.x < X - hl ? -1 : o.x > X + hr ? 1 : 0;
      if (!sd) continue; if (S[i] && sd !== S[i] && p && p.hp > 0 && !p.op && o._sgP) { o.x = o._sgP[0]; o.y = o._sgP[1]; return; } S[i] = sd; }
    if (Ls.every((L, i) => { const p = pieceAt(L, o.y), X = LX(L, o.y); return o.x < X - (p ? p.hl : 22) || o.x > X + (p ? p.hr : 22); })) o._sgP = [o.x, o.y]; }
  SGM.clampAll = function (c) { for (const e of G.E) if (e.kz && !e.wo && e.st !== 'dead') wallClamp(c, e); for (const u of c.units) wallClamp(c, u); wallClamp(c, H);
    for (const enc of G.BOSS.allies || []) for (const u of enc.units) wallClamp(c, u); if (G.MALLY) for (const s of G.MALLY.list) wallClamp(c, s); };
  /* 守城的士兵平常站哪：最外面那道還守得住的牆後面，沿牆分開 */
  SGM.wallPost = function (c, i, k) { const M = c.sgm, F = M.F, L = M.sg.lines.find((l, n9) => !(M.inner && n9 === 0) && l.P.every(p => p.hp > 0 || p.bot < F.y0 || p.top > F.y1)) || M.sg.lines[M.sg.lines.length - 1], n = 6, y = F.y0 + 40 + (F.y1 - F.y0 - 80) * ((i % n) + 0.5) / n + (k % 4 - 1.5) * 18; return [LX(L, y) + 92 + Math.floor(i / n) * 60 + Math.floor(k / 4) * 30, y]; };
  /* 守城時武將站哪裡（沒有單獨下令）：[x, y, 打多遠以內的敵人]。牆還在＝守在牆後；有破口＝去堵；本陣被打＝回防；人在牆外＝從城門回來（走近了門會開） */
  SGM.genPost = function (c, u, i) { const M = c.sgm, F = M.F, L0 = M.sg.lines[M.inner ? 1 : 0], B = c.M.base, hole = L0.P.find(p => p.hp <= 0 && p.bot > F.y0 && p.top < F.y1); if (c.bhT !== undefined && c.t - c.bhT < 180) return [B.x + 30, B.y + (i % 3 - 1) * 50, 420];
    if (hole) { const y = cl(hole.yc, F.y0 + 30, F.y1 - 30); return [LX(L0, y) + 110, y + (i % 3 - 1) * 46, 320]; }
    const g = gateOf(c); if (g && u.x < LX(L0, u.y) + 10) { const y = cl(g.yc, F.y0 + 20, F.y1 - 20), x = LX(L0, y); if (Math.hypot(u.x - x, (u.y - y) * 1.4) < 170) { if (!g.op) openGate(c, g, 90); return [x + 120, y, 0]; } return [x - 90, y, 0]; }
    const y = cl((g ? g.yc : 862) + [0, 120, -120, 220, -220][i % 5], F.y0 + 40, F.y1 - 40); return [LX(L0, y) + 150, y, g && g.op ? 330 : 210]; };
  SGM.outFar = (c, z) => c.sgm.mine === 1 && z.x < LX(c.sgm.sg.lines[0], z.y) - 260;   /* 牆外太遠：守軍不追 */
  /* 我方士兵（431 stepUnits） */
  SGM.via = function (c, u, tg, pt) { if (!tg) return null; const M = c.sgm, r = route(c, u, tg.x, tg.y, M.mine, !pt && u.U && u.U.rg ? u.U.reach * 0.95 : 0); if (pt && r && r.wall) return { hold: 1 }; if (!r) return null; if (r.mp) return r;
    const p = wallOf(c, u, r.wall); return p && p.ge && p.ge.st !== 'dead' ? p.ge : { mp: 1, x: u.x, y: u.y, hold: 1 }; };
  /* 頭目的招打人：出手的人（照上一個合法位置）跟被打的人中間隔著完好的牆，又離超過 450，就不算 */
  if (G.BOSS) G.BOSS.tkHitOK = (e, o) => { const c = K() && K().c; if (!c || !c.sgm || c.done) return true; const P = e._sgP || [e.x, e.y], ox = o.tkU ? o.tkU.x : o.x, oy = o.tkU ? o.tkU.y : o.y;
    if (Math.hypot(P[0] - ox, (P[1] - oy) * 1.4) < 450) return true; const L = firstLine(c.sgm.sg, P[0], ox, P[1]); if (!L) return true; const p = pieceAt(L, P[1]); return !(p && p.hp > 0); };
  /* 地圖武將（281 MALLY） */
  SGM.viaM = function (s, e) { const c = K() && K().c; if (!c || !c.sgm || c.done || !e) return null; const r = route(c, s, e.x, e.y, c.sgm.mine, s.rg ? 300 : 0); if (!r) return null; if (r.mp) return r;
    const p = wallOf(c, s, r.wall); return p && p.ge && p.ge.st !== 'dead' ? p.ge : { mp: 1, x: s.x, y: s.y, hold: 1 }; };
  /* 敵兵（431 pick） */
  const RG = e => (K().isR ? K().isR(e) : /ashiyumi|ashigun|archer|gun|yumi/.test(e.type || ''));
  SGM.pick = function (c, e, pick0) { const M = c.sgm; if (e.wo) return pick0(c, e);
    if (M.mine === 0) { if (!e.tkDef) e.tkDef = { x: e.x, y: e.y }; if (e._sal) { const z = SGM.salGo(c, e); if (z) return z.tg ? tgtOf(c, z.tg) : z; }   /* 守軍：射程內打，牆擋住就守著 */
      const L = ours(c); let b = null, bd = 1e9; for (const o of L) { const d = Math.hypot(o.x - e.x, (o.y - e.y) * 1.4); if (d < bd) { bd = d; b = o; } }
      for (const en of M.eng) if (en.hp > 0 && en.st !== 'dead') { const d = Math.hypot(en.x - e.x, (en.y - e.y) * 1.4) - (RG(e) ? 150 : 0);   /* 遠程兵先打器具 */ if (d < bd) { bd = d; b = en; } }
      if (b && bd < (RG(e) ? 300 : 260)) { if (RG(e)) return tgtOf(c, b); const rr = route(c, e, b.x, b.y, 1, 0); if (!rr) return tgtOf(c, b); if (rr.mp && !rr.hold) return rr; }   /* 有破口：從破口出去迎擊 */
      return { mp: 1, x: e.tkDef.x, y: e.tkDef.y }; }
    const T = pick0(c, e); if (!T) return T; const r = route(c, e, T.x, T.y, 0, RG(e) ? 220 : 0); if (!r) return T; if (r.mp) return r;   /* 攻方：照原本挑的目標，牆擋住就繞破口、雲梯或打牆 */
    const p = wallOf(c, e, r.wall); return p ? pieceT(c, p, e.y) : T; };

  /* ---------- 城門開關、出城 ---------- */
  function openGate(c, p, n) { if (!p || p.hp <= 0) return; if (p.poly) { SC.def.obstacles = SC.def.obstacles.filter(q => q !== p.poly); p.poly = null; } p.op = G.t + n; p.op9 = G.t + n + 600; }
  function gateStep(c, p) { if (p.hp <= 0) { p.op = 0; return; } if (G.t < p.op) return; const at = o => o.y > p.top - 10 && o.y < p.bot + 10 && Math.abs(o.x - LX(p.L, o.y)) < 80; if (G.t < p.op9 && (ours(c).some(at) || G.E.some(e => e.kz && !e.wo && e.hp > 0 && e.st !== 'dead' && at(e)) || [...c.units, ...G.E].some(o => o._sal && o.hp > 0 && o._sal.id === p))) { p.op = G.t + 20; return; } if (ours(c).some(at) || G.E.some(e => e.kz && !e.wo && e.hp > 0 && e.st !== 'dead' && at(e))) { p.op = G.t + 20; return; } p.op = 0; addPoly(p); }   /* 門口有人就先不關；人都回來（或等太久）才關 */
  const gateOf = c => { const L = c.sgm.sg.lines[0]; return L.P.every(p => p.hp > 0) ? L.P.find(p => p.g) : null; }, meleeOf = (c, i) => (i === 0 ? c.units.filter(u => u.hp > 0 && !u.U.rg && !u.tkRet && !u._sal) : G.E.filter(e => e.kz && !e.wo && !e.tkGen && !e.tkSum && e.hp > 0 && e.st !== 'dead' && !RG(e) && !e.tkRet && !e._sal));
  SGM.salWhy = c => { if (c.sgm.mine !== 1) return '不是守城'; if (c.ph !== 'wave') return '開戰後'; const g = gateOf(c); if (!g) return '城牆已破'; if (g.op) return '城門開著'; if (c.sgm.salT > G.t) return Math.ceil((c.sgm.salT - G.t) / 60) + ' 秒'; return meleeOf(c, 0).length < 3 ? '沒有近戰兵' : ''; };
  /* 派離城門最近的一小隊近戰兵出城：最多 8 名、不超過四分之一（玩家下令最多 12 名），約 9 秒後回城 */
  SGM.sally = function (c, i, far) { const g = gateOf(c); if (!g || g.op) return 0; const y = cl(g.yc, c.sgm.F.y0 + 20, c.sgm.F.y1 - 20), x = LX(g.L, y), A = meleeOf(c, i), n = Math.min(far || (i === 0 && !(c.tk && c.tk.watch)) ? 12 : 8, Math.max(3, Math.floor(A.length * 0.35))), L = A.filter(o => o.x > x).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)).slice(0, n); if (L.length < 3) return 0;
    for (const o of L) { o._sal = { id: g, u: G.t + (far ? 960 : 540), r: far ? 700 : 340, x, y, hx: o.tkDef ? o.tkDef.x : x + 110 + Math.random() * 60, hy: o.tkDef ? o.tkDef.y : y + (Math.random() - 0.5) * 120 }; o._cz = undefined; if (o.kz) o.kt = undefined; } openGate(c, g, far ? 300 : 540); c.sgm.salT = G.t + 1800; return L.length; };
  /* 出城的人現在該做什麼：時間內打門外 340 內的人和器具；到時間、殘血、門外沒人就回城 */
  SGM.salGo = function (c, o) { const s = o._sal, mine = c.units.includes(o); if (G.t < s.u && o.hp > o.hpMax * 0.35 && !(c.sgm.cap > 0)) { let b = null, bd = 1e9; const see = z => { if (z.x > LX(s.id.L, z.y) + 40 || Math.hypot(z.x - s.x, (z.y - s.y) * 1.4) > (s.r || 340)) return; const d = Math.hypot(z.x - o.x, (z.y - o.y) * 1.4); if (d < bd) { bd = d; b = z; } }; if (mine) { for (const e of G.E) if (e.kz && !e.wo && e.hp > 0 && e.st !== 'dead') see(e); } else { for (const u of ours(c)) see(u); for (const e of c.sgm.eng) if (e.hp > 0 && e.st !== 'dead') see(e); }
      if (b) { const r = route(c, o, b.x, b.y, 1, 0); return r && r.mp && !r.hold ? r : r ? null : { tg: b }; } s.u = 0; }
    if (Math.hypot(s.hx - o.x, s.hy - o.y) < 46) { o._sal = null; return null; } const r = route(c, o, s.hx, s.hy, 1, 0); return r && r.mp ? r : { mp: 1, x: s.hx, y: s.hy }; };

  /* ---------- 大將看城戰（431 CM 呼叫）：攻方挑突破口、守方堵口與出城 ---------- */
  SGM.think = function (c, i, m, S, opp, r) { const M = c.sgm, sg = M.sg, F = M.F, C0 = K().CM.ctr(S); if (i === (M.mine === 0 ? 0 : 1)) {   /* 攻方 */
      const L = sg.lines.find(l => LX(l, C0[1]) > C0[0]); if (!L || L.P.some(p => p.hp <= 0)) { m.plan = m.feint = null; m.task = [null, null, null]; return; }   /* 有破口：全部從破口進去（route 會帶路） */
      const pl = !i && c.tk.plan; if (pl === 'lure' && !m.lz) { const T9 = m.lt || (m.lt = G.t); if (G.t - T9 > 7200 || r >= 1.35 || opp.length < (m.r0 || (m.r0 = opp.length)) * 0.6) m.lz = 1; else { const X = Math.max(F.x0 + 80, LX(L, C0[1]) - 470); m.task = [0, 1, 2].map(g => ({ k: 'hold', id: 'l', x: X - (g ? 40 : 0), y: cl(C0[1] + [0, 100, -100][g], F.y0 + 60, F.y1 - 60), r: 300, dir: 1 })); m.plan = null; return; } } if (m.lz === 1) { m.lz = 2; m.task = [null, null, null]; }   /* 戰法「誘敵出城」：停在弓箭射不到的地方，守軍出來就打；兩分鐘、守軍少四成、或兵力佔上風就改攻城 */
      const lq = pl === 'climb' && M.eng.find(e => e.k === 'ladder' && e.hp > 0 && e.st !== 'dead' && e.p && e.p.L === L && e.p.hp > 0), lp = lq && lq.p; if (lp && m.plan !== lp) m.plan = null;   /* 架梯登城：主力跟著雲梯走 */
      const ram = M.eng.some(e => e.k === 'ram' && e.hp > 0 && e.st !== 'dead'), ok = p => p.hp > 0 && !p.t && p.bot > F.y0 + 20 && p.top < F.y1 - 20, dead = m.bad || (m.bad = []), sc = p => p.hp / p.max + (p.g ? (ram ? -0.6 : -0.3) : 0) + Math.abs(cl(p.yc, F.y0, F.y1) - C0[1]) / 900 + (m.int >= 60 ? opp.filter(o => Math.hypot(o.x - LX(L, p.yc), (o.y - p.yc) * 1.4) < 300).length * 0.02 : 0) + (dead.includes(p) ? 1 : 0);
      if (!m.plan || m.plan.hp <= 0 || m.plan.L !== L) { m.plan = L.P.filter(ok).sort((a, b) => sc(a) - sc(b))[0] || null; { const gp = L.P.find(p => ok(p) && p.g); if (pl === 'gate' && gp) m.plan = gp; if (pl === 'climb' && gp) { const wp = lp || L.P.filter(p => ok(p) && !p.g).sort((a, b) => Math.abs(a.yc - gp.yc) - Math.abs(b.yc - gp.yc))[0]; if (wp) { m.plan = wp; if (!m.fe) { m.fe = G.t; m.feint = gp; } } } } m.pt = G.t; m.ph = m.plan && m.plan.hp; if ((m.p.fei || m.int >= 90) && S.length >= 16 && !m.fe) { m.fe = G.t; m.feint = L.P.filter(p => ok(p) && p !== m.plan).sort((a, b) => Math.abs(b.yc - m.plan.yc) - Math.abs(a.yc - m.plan.yc))[0] || null; } }   /* 牆的狀況、有沒有衝車、守軍多不多一起算；聰明的大將先派側翼去打另一段引開守軍 */
      else if (G.t - m.pt > 720) { if ((m.ph - m.plan.hp) / m.plan.max < 0.05 && m.int >= 55 && !m.plan.g) { dead.push(m.plan); m.plan = null; } m.pt = G.t; m.ph = m.plan && m.plan.hp; }   /* 12 秒沒進展：換一段 */
      if (m.feint && G.t - m.fe > 1200) m.feint = null; m.esc = M.eng.find(e => (e.k === 'ram' || (e.k === 'ladder' && e.es !== 'set')) && e.hp > 0 && e.st !== 'dead') || null;
      { const live = M.eng.some(e => e.k !== 'cart' && e.hp > 0 && e.st !== 'dead'), I0 = BT().buyInfo(M.S), can = I0.n < I0.max && I0.ks.some(k => I0.gold >= I0.price(k)); if (live || can) m.no9 = 0; else if (!m.no9) m.no9 = G.t; else if (i === 1 && G.t - m.no9 > m.p.stay * 60 && m.plan && m.plan.hp > m.plan.max * 0.45) return I().win(c, '敵軍攻不進來，退兵了'); }   /* 沒器具又買不起、一直打不動：退兵（撐多久看性格） */
      if (!m.bt && m.p.bait && r < 0.95 && G.t - m.t0 > 2400 && m.plan && m.plan.hp > m.plan.max * 0.6) { m.bt = G.t + 900; const X = Math.max(F.x0 + 80, LX(L, C0[1]) - 470); m.task = [0, 1, 2].map(g => ({ k: 'hold', id: 'b', x: X, y: cl(C0[1] + [0, 90, -90][g], F.y0 + 60, F.y1 - 60), r: 260, dir: 1, u: m.bt })); K().note((i ? '敵軍' : '我軍') + '退到弓箭射不到的地方'); }   /* 打不動又一直死人：退開，引守軍出來或等援兵 */
      return; }
    /* 守方 */
    const pl = !i && c.tk.plan; if (pl === 'inner' && sg.lines.length > 1) M.inner = 1; if (pl === 'wall') m.bold = -1; else if (pl === 'sally') m.bold = Math.max(0.6, m.p.sal);
    const L0 = sg.lines[M.inner && sg.lines[1].P.every(p => p.hp > 0) ? 1 : 0], hole = L0.P.find(p => p.hp <= 0 && p.bot > F.y0 && p.top < F.y1), post = (o, x, y) => { o.tkDef = { x, y }; o._ph = 1; }, hit = M.cap > 0 || (M.mine === 1 && c.bhT !== undefined && c.t - c.bhT < 180);
    if (hit) { if (m.tac !== 'home') { m.tac = 'home'; S.forEach((o, k) => { o._sal = null; post(o, sg.base.x - 60 + (k % 5) * 26, sg.base.y + (k % 7 - 3) * 34); }); } return; }   /* 本陣被打：全部回防 */
    if (hole) { const y = cl(hole.yc, F.y0 + 30, F.y1 - 30), x = LX(L0, y), inn = opp.filter(o => o.x > x + 30).length, L1 = sg.lines[1]; if (inn > S.length * 0.8 && m.tac !== 'back') { m.tac = 'back'; const bx = L1 ? LX(L1, y) + 100 : sg.base.x - 120; S.forEach((o, k) => post(o, bx + (k % 4) * 30, cl((L1 ? 862 : sg.base.y) + (k % 9 - 4) * 40, F.y0 + 20, F.y1 - 20))); } else if (m.tac !== 'plug' && m.tac !== 'back') { m.tac = 'plug'; S.filter(o => o._cg < 2 || S.length < 12).forEach((o, k) => post(o, x + 74 + Math.floor(k / 6) * 34, y + (k % 6 - 2.5) * 30)); } return; }   /* 破口：最近的兩組去堵；擋不住就退到下一道牆，沒有牆就退到本丸 */
    { const lad = L0.P.find(p => p.hp > 0 && p.lad && p.lad.es === 'set' && p.lad.hp > 0); if (lad && m.ld !== lad) { m.ld = lad; const y = cl(lad.lad.y, F.y0 + 30, F.y1 - 30), x = LX(L0, y) + 96; S.filter(o => !o._sal).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)).slice(0, 8).forEach((o, k) => post(o, x + Math.floor(k / 4) * 34, y + (k % 4 - 1.5) * 32)); } }   /* 有人架梯：最近的 8 名去梯子落腳處堵 */
    if (M.salT > G.t || !(c.ph === 'wave') || M.inner || pl === 'wall') return; const g = gateOf(c); if (!g || g.op) return; const gy = cl(g.yc, F.y0 + 20, F.y1 - 20), gx = LX(g.L, gy), out = opp.filter(o => o.x < LX(g.L, o.y) + 20 && Math.hypot(o.x - gx, (o.y - gy) * 1.4) < 340), eng = M.eng.filter(e => M.mine === 0 && e.hp > 0 && e.st !== 'dead' && Math.hypot(e.x - gx, (e.y - gy) * 1.4) < 300), n = meleeOf(c, i).length, mass = opp.filter(o => o.x < gx + 20 && gx - o.x < 1500).length; if (n < 6) return;
    const nearG = opp.some(o => o.x < gx + 20 && Math.hypot(o.x - gx, (o.y - gy) * 1.4) < 380); if (nearG) m.idle = G.t; else if (!m.idle) m.idle = G.t; if (mass > 5 && G.t - m.idle > 900 && G.t - m.idle < 1e6 && m.bold >= 0.1 && m.int < 88 && r > 0.45) { m.idle = G.t + 1200; const k = SGM.sally(c, i, 1); if (k) K().note((i ? '敵軍' : '我軍') + '出城追擊'); return; }   /* 對方停在遠處挑釁：愛出城的大將忍不住會追出去（誘敵出城就是等這個）；聰明的不上當 */
    if (mass > S.length * (m.bold > 0.5 ? 1 : 0.7)) return;   /* 對方大軍壓在門前就不開門，免得被趁機衝進來 */
    const go = m.bold < -0.3 ? r >= 1.5 && out.length > 0 && out.length <= n * 0.6 : r >= 1.15 ? out.length > 0 || eng.length > 0 || (m.bold > 0.5 && opp.some(o => gx - o.x < 620)) : r >= 0.75 && ((out.length > 0 && out.length <= 4) || (eng.length > 0 && out.length <= 5));   /* 兵多就出城打砍門的人；差不多等對方落單；兵少死守。謹慎的大將更不愛出去，猛將會被引出來 */
    if (go) { const k = SGM.sally(c, i); if (k) K().note((i ? '敵軍' : '我軍') + '打開城門，派兵出擊'); } };

  /* ---------- 我方（打得到的對象） ---------- */
  SGM.ours = c => ours(c); SGM.hurtOurs = (c, o, d, src) => hurtOurs(c, o, d, src);   /* 敵將、敵兵的招式也用這兩個（野戰、探索也要） */
  function ours(c) { const L = c.units.filter(u => u.hp > 0); if (H.hp > 0 && !K().pos && !(c.reviveT > 0)) L.push(H); const P = K().pos; if (P && !P.tkDummy && P.hp > 0) L.push(P);
    for (const q of c.tk.gens || []) { const r = q.ref; if (!r || r === H) continue; if (r.units) { for (const u of r.units) if (u.hp > 0 && !L.includes(u)) L.push(u); } else if (r.hp > 0 && !L.includes(r)) L.push(r); } return L; }
  function hurtOurs(c, o, d, src) { if (!o || d <= 0) return; if (o === H) return G.hurtHero(d, src ? src.x : H.x);
    if (c.units.includes(o)) return I().hurtUnit(o, d, src); if (G.MALLY && G.MALLY.list.includes(o)) return G.MALLY.hurt(o, d, src); if (G.PARTY && G.PARTY.list.includes(o)) return G.PARTY.hurt(o, d, src ? src.x : o.x, src);
    if (o.eng) { o.hp -= d; o.fl = 10; o.hitT = 14; if (o.hp <= 0) { o.hp = 0; o.st = 'dead'; o.t = 0; } return; }
    if (o.tkInv > G.t) return; if (K().XD) d = K().XD; else if (src && src.tks && o.tks && K().TKS) d = K().TKS.dmg(src, o); d = K().preHit(o, d * (o.tkSh > G.t ? 0.6 : 1)); if (!d) return; o.hp = Math.max(0, o.hp - d); o.flash = 8; K().aftHit(src && src.tks ? src : null, o, d); }
  SGM.tgtOf = (c, o) => tgtOf(c, o);
  const tgtOf = (c, o) => ({ get x() { return o.x; }, get y() { return o.y; }, r: 14, u: c.units.includes(o) ? o : null, hero: o === H ? 1 : 0, alive: () => (o === H ? H.hp > 0 : o.hp > 0 && o.st !== 'dead'), hurt: (d, e) => hurtOurs(c, o, d * (o.eng ? 1.5 : 1), e) });

  /* ---------- 每格 ---------- */
  SGM.step = function (c) { const M = c.sgm, sg = M.sg; if (c.done) return; M.S.t = G.t; SGM.clampAll(c); if (c.ph === 'prep') return; M.t0++;
    for (const L of sg.lines) for (const p of L.P) { if (p.fl > 0) p.fl--; if (p.ge) { if (p.ge._px === undefined) { p.ge._px = p.ge.x; p.ge._py = p.ge.y; } p.ge.x = p.ge._px; p.ge.y = p.ge._py; if (p.ge.hp < p.hp) { p.hp = Math.max(0, p.ge.hp); p.fl = 16; } if ((p.ge.st === 'dead' || p.hp <= 0) && (p.poly || p.op)) { p.op = 0; breach(c, p); } } if (p.op) gateStep(c, p); }
    for (const b of sg.B) { if (b.ge) { if (b.ge._px === undefined) { b.ge._px = b.ge.x; b.ge._py = b.ge.y; } b.ge.x = b.ge._px; b.ge.y = b.ge._py; if (b.ge.hp < b.hp) { b.hp = Math.max(0, b.ge.hp); b.fl = 16; } if ((b.ge.st === 'dead' || b.hp <= 0) && b.hp > 0) killB(c, b); else if (b.ge.st === 'dead' && b.poly) killB(c, b); }
      if (b.kst) { b.hp = b.kst.hp > 0 ? b.kst.hp / b.kst.hpMax * b.max : 0; } if (b.fl > 0) b.fl--; }
    if (M.mine === 0) { for (const b of sg.B) bldStep(c, b);
      if (G.t % 20 === 0) { let al = G.E.filter(e => e.kz && !e.wo && e.st !== 'dead').length; while (c.spawnQ.length && al < (K().cap ? K().cap() : 36)) { const q = c.spawnQ.shift(), r = q.r || c.M.routes[0], x = Array.isArray(r.x) ? R(r.x[0], r.x[1]) : r.x, y = Array.isArray(r.y) ? R(r.y[0], r.y[1]) : r.y; if (I().spawnFoe(c, q.t, x, y, q)) al++; } } }   /* 守軍一開始就站滿牆後（不是一批批走來） */
    for (const e of M.eng) engStep(c, e); if (M.cmdCd && M.cmdCd.fix > 0) M.cmdCd.fix--; if (sg.buyCd > 0) sg.buyCd--; if (sg.dbuyCd > 0) sg.dbuyCd--; try { aiCmd(c, 1 - M.mine); if (c.tk.watch) aiCmd(c, M.mine); } catch (x) { console.warn('tk sg ai', x); }
    /* 勝負 */
    if (M.mine === 0) { const B = sg.base, near = o => Math.hypot(o.x - B.x, (o.y - B.y) * 1.4) < B.r;
      if (sg.B.some(b => b.hp > 0 && b.k !== 'camp' && b.k !== 'depot')) M.cap = Math.max(0, M.cap - 1);   /* 設施拆光才能佔領 */
      else { const a = ours(c).some(near), dd = G.E.some(e => e.kz && !e.wo && e.st !== 'dead' && near(e)); M.capR = dd ? 1 : 0; if (a && !dd) M.cap++; else if (dd) M.cap = Math.max(0, M.cap - 2); }
      if (M.cap >= B.need) return I().win(c, '攻陷本丸'); if (M.t0 >= M.tmax) return I().lose(c, '攻城時間到'); }
    else if (M.t0 >= M.tmax) return I().win(c, '守住城池'); };
  SGM.obj = function (c) { const M = c.sgm; if (c.ph === 'prep') return '布陣（' + Math.ceil(c.T / 60) + ' 秒）'; if (M.mine === 1) return ''; const left = M.sg.B.filter(b => b.hp > 0 && b.k !== 'camp' && b.k !== 'depot').length;
    return left ? '設施剩 ' + left + ' 座' : '佔領本丸 ' + Math.round(M.cap / M.sg.base.need * 100) + '%' + (M.capR ? '　敵軍在圈內' : ''); };   /* 剩餘時間在上方士氣列 */

  /* 附近的敵方設施（篝火、竹束、大旗、撒菱、逆茂木）：每人每 15 格找一次 */
  SGM.near = function (c, o, k, r) { if (!c || !c.sgm || c.sgm.mine !== 0 || !o) return null; const N = o._nb && o._nb.c === c && G.t - o._nb.t < 15 && G.t >= o._nb.t ? o._nb : (o._nb = { c, t: G.t }); if (N[k] !== undefined) return N[k]; let b0 = null, bd = r; for (const b of c.sgm.sg.B) { if (b.k !== k || b.hp <= 0) continue; const d = Math.hypot(b.x - o.x, (b.y - o.y) * 1.4); if (d < bd) { bd = d; b0 = b; } } return (N[k] = b0); };
  /* 敵方設施（我方攻城） */
  function bldStep(c, b) { if (b.hp <= 0) return; b.cd = (b.cd || 0) - 1; const T1 = (c.tk.tv || [])[1] || {}, T0 = (c.tk.tv || [])[0] || {}, ref = I().refAtk(c) * (b.pw || 1), L = () => ours(c).concat(c.sgm.eng.filter(e => e.hp > 0 && e.st !== 'dead'));
    const near = r => { let best = null, bd = r; for (const o of L()) { const d = Math.hypot(o.x - b.x, (o.y - b.y) * 1.4); if (d < bd) { bd = d; best = o; } } return best; };
    if (b.k === 'tower' && b.cd <= 0) { const o = near(440); b.cd = Math.round(70 * (1 - (T1.towerCd || 0))); if (o) { b.shot = G.t; I().tracer(b.x, b.y - 90, o.x, o.y - 20, 'arrow'); K().later(12, () => hurtOurs(c, o, ref * 0.9, b)); } }
    else if (b.k === 'cannon' && b.cd <= 0) { const o = near(700); b.cd = 360; if (o) { b.shot = G.t; const tx = o.x, ty = o.y; I().tracer(b.x - 30, b.y - 30, tx, ty - 10, 'gun'); K().later(30, () => { if (!c.sgm || c.done) return; G.FX.push({ k: 'dust', x: tx, y: ty, t: 0, life: 24 }); SC.shake = Math.max(SC.shake || 0, 5); for (const q of L()) if (Math.hypot(q.x - tx, (q.y - ty) * 1.4) < 80) hurtOurs(c, q, ref * 4 * (1 + (T1.cannonDmg || 0)), b); }); } }
    else if (b.k === 'oil' && b.cd <= 0 && near(70)) { b.cd = 900; b.shot = G.t; G.FX.push({ k: 'dust', x: b.x, y: b.y, t: 0, life: 30 }); if (G.PFXN && G.PFXN.fireField) G.PFXN.fireField(b.x, b.y, 0.8, 90); for (const q of L()) if (Math.hypot(q.x - b.x, (q.y - b.y) * 1.4) < 70) if (!T0.fireImm) hurtOurs(c, q, ref * 3 * (1 + (T1.fireDmg || 0)), b); }
    else if ((b.k === 'abatis' || b.k === 'caltrop') && G.t % 60 === 0) { for (const q of L()) if (!q.eng && Math.hypot(q.x - b.x, (q.y - b.y) * 1.4) < 50) hurtOurs(c, q, ref * 0.5, b); }
    else if ((b.k === 'ricepile' || b.k === 'depot') && G.t % 60 === 0) { const r = b.k === 'ricepile' ? 200 : 300, k = (b.k === 'ricepile' ? 0.02 * (b.pw || 1) : 0.005) * (1 + (T1.healK || 0)); for (const e of G.E) if (e.kz && !e.wo && e.st !== 'dead' && Math.hypot(e.x - b.x, (e.y - b.y) * 1.4) < r) e.hp = Math.min(e.hpMax, e.hp + e.hpMax * k); } }

  /* 攻城器具（攻方：守城時是敵方的，攻城時是我方的） */
  function aheadLine(sg, x, y) { return sg.lines.filter(L => LX(L, y) > x + 10 && L.P.some(p => p.hp > 0)).sort((a, b) => a.x - b.x)[0] || null; }
  function moveEng(c, e, tx, ty, sp) { const sg = c.sgm.sg, gap = e.k === 'ram' ? 20 : e.k === 'ladder' ? 12 : 160; for (const L of sg.lines) if (LX(L, ty) > e.x && L.P.some(p => p.hp > 0)) { const q = pieceAt(L, ty); if (q && q.hp > 0) tx = Math.min(tx, LX(L, ty) - q.hl - gap); }
    const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy); if (d < 3) { e.mv = 0; return true; } e.mv = 1; e.face = dx >= 0 ? 1 : -1; e.x += dx / d * Math.min(sp, d); e.y += dy / d * Math.min(sp, d) * 0.75; return false; }
  function engStep(c, e) { if (e.es === 'set' && e.hp > 0 && e.st !== 'dead') e.st = 'set';   /* 被打時本傳會改 st（hurt→walk）：架好的雲梯維持架好 */ if (e._px !== undefined) { e.x = e._px; e.y = e._py; } e.kb = 0;   /* 不被敵兵互推、擊退推走 */
    try { engStep0(c, e); } finally { e._px = e.x; e._py = e.y; } }
  function engStep0(c, e) { e.t = (e.t || 0) + 1; if (e.fl > 0) e.fl--; if (e.hp <= 0 || e.st === 'dead' || e.st === 'set') { e.mv = 0; return; }
    const M = c.sgm, sg = M.sg, F = M.F, E = C().eng[e.k] || {}, mine = M.mine === 0, tvA = k => ((c.tk.tv || [])[mine ? 0 : 1] || {})[k] || 0, epw = (1 + 0.25 * ((e.lv || 1) - 1)) * (e.br ? 1.2 : 1) * (1 + tvA('engDmg')) * (e.k === 'cannon' ? 1 + tvA('cannonDmg') : 1), dmg = (E.dmg || 0) * M.HPF * epw;   /* 器械、機關兇獸、雷鳴 */
    const side0 = () => mine ? ours(c) : G.E.filter(q => q.kz && !q.wo && q.st !== 'dead');
    if (e.k === 'cart') { const L = side0(); const ax = L.length ? L.reduce((a, u) => a + u.x, 0) / L.length - 160 : e.x; moveEng(c, e, Math.max(F.x0, ax), (F.y0 + F.y1) / 2, E.sp || 0.9);
      if (L.length >= 3 && L.reduce((a, u) => a + u.hp / (u.hpMax || u.max || 1), 0) / L.length < (E.at || 0.55)) { for (const u of L) u.hp = Math.min(u.hpMax || u.max, u.hp + (u.hpMax || u.max) * (E.heal || 0.35) * epw); e.st = 'dead'; e.used = 1; e.hp = 0; G.UI.toast('輜重車：全軍補給'); }
      return; }
    if (e.k === 'ram') { let L = sg.lines.filter(l => LX(l, e.y) > e.x + 10 && l.P.some(p => p.g && p.hp > 0)).sort((a, b) => a.x - b.x)[0], g = L && L.P.find(p => p.g && p.hp > 0);
      if (!g) { L = aheadLine(sg, e.x, e.y); if (L) { let bd = 1e9; for (const p of L.P) if (p.hp > 0 && !p.t) { const d = Math.abs(p.yc - e.y); if (d < bd) { bd = d; g = p; } } } }
      if (!g) { e.mv = 0; return; }
      if (moveEng(c, e, LX(L, g.yc + 40) - (g.hw || 20) - 30, cl(g.yc + 40, F.y0, F.y1), E.sp || 0.7)) { if (--e.cd <= 0) { e.cd = E.cd || 120; e.hitT = 14; hurtPiece(c, g, EW(c, dmg, e) * (E.wallK || 1)); SC.shake = Math.max(SC.shake || 0, 4); G.FX.push({ k: 'dust', x: LX(L, g.yc), y: g.yc + 20, t: 0, life: 18 }); } } return; }
    if (e.k === 'ladder') { const L = aheadLine(sg, e.x, e.y); if (!L) { e.mv = 0; return; }
      if (!e.p || e.p.hp <= 0 || (e.p.lad && e.p.lad !== e) || e.p.L !== L) { e.p = null; let bd = 1e9; for (const p of L.P) { if (p.g || p.t || p.hp <= 0 || p.lad) continue; const y = cl(e.y, p.top + 20, p.bot - 20); if (y < F.y0 || y > F.y1) continue; const d = Math.abs(y - e.y); if (d < bd) { bd = d; e.p = p; } } }
      if (!e.p) { e.mv = 0; return; } const ty = cl(e.y, Math.max(e.p.top + 20, F.y0), Math.min(e.p.bot - 20, F.y1));
      if (moveEng(c, e, LX(L, ty) - e.p.hl - 20, ty, E.sp || 0.9)) { if (++e.cd > 90) { e.st = e.es = 'set'; e.use = (E.use || 3) + (e.lv || 1) - 1 + (e.br ? 1 : 0); e.p.lad = e; e.x = LX(L, ty) - e.p.hl - 6; e.y = ty; G.UI.toast(mine ? '雲梯架好了：士兵可以翻牆' : '敵軍架起雲梯！'); } } return; }
    if (e.k === 'catapult' || e.k === 'cannon') { if (!e.tg || e.tg.hp <= 0 || G.t % 30 === 0) { const L = aheadLine(sg, e.x, e.y); e.tg = L ? wallOf(c, e, L) : null;
        if (!e.tg) { let bd = 1e9; for (const b of sg.B) if (b.hp > 0) { const d = Math.abs(b.x - e.x); if (d < bd) { bd = d; e.tg = b; } } } }
      const t = e.tg; if (!t) { e.mv = 0; return; } const tx = t.L ? LX(t.L, cl(e.y, t.top + 20, t.bot - 20)) : t.x, ty = t.L ? cl(e.y, t.top + 20, t.bot - 20) : t.y;
      if (tx - e.x > (E.rng || 700)) { moveEng(c, e, tx - (E.rng || 700) * 0.9, e.y, E.sp || 0.6); return; } e.mv = 0;
      if (--e.cd <= 0) { e.cd = E.cd || 240; e.hitT = 20; I().tracer(e.x + 30, e.y - 30, tx, ty - 20, 'gun'); K().later(27, () => { if (!c.sgm || c.done) return; G.FX.push({ k: 'dust', x: tx, y: ty, t: 0, life: 26 }); if (G.VX && G.VX.s2) G.VX.s2('fx_debris', { x: tx, y: ty - 20, k: 1, life: 26 }); SC.shake = Math.max(SC.shake || 0, 5);
          if (t.L) hurtPiece(c, t, EW(c, dmg, e)); else { const dm9 = EB(c, dmg); t.hp -= dm9; t.fl = 16; if (t.ge) t.ge.hp = Math.max(0, t.hp); if (t.kst) { t.kst.hp -= dm9 * t.kst.hpMax / t.max; if (t.kst.hp <= 0) I().breakStruct(c, t.kst); } if (t.hp <= 0) killB(c, t); } }); } } }

  /* ---------- 畫：牆、設施、器具（414 的畫法，地圖座標） ---------- */
  const geo = () => { const Z = SC.zoom(), cam = SC.cam; return { k: 1, F: TK.LIVE.S.F, toS: (x, y) => [x, y], fromS: (x, y) => [cam.x + (x - G.LW / 2) / Z, cam.y + (y - G.LH / 2) / Z], depth: y => SC.depth(y) }; };
  function drawO(o) { const c = K().c, M = c && c.sgm, D = TK.WAR && TK.WAR.SGD; if (!M || !D) return; const g = geo(); TK.WAR.geoOv = g;
    try { if (o.sgP) D.piece(M.S, o.sgP, g); else if (o.sgB) D.bld(M.S, o.sgB, g); else if (o.sgE) D.eng(M.S, o.sgE, g); else if (o.sgC) drawCap(c); } catch (x) { console.warn('tk sg draw', x); } finally { TK.WAR.geoOv = null; } }
  function drawCap(c) { const M = c.sgm, B = M.sg.base, x = G.ctx, f = M.cap / B.need; x.save(); x.strokeStyle = 'rgba(243,217,138,.55)'; x.lineWidth = 2; x.beginPath(); x.ellipse(B.x, B.y, B.r, B.r * 0.42, 0, 0, 6.283); x.stroke();
    if (f > 0) { x.strokeStyle = '#f3d98a'; x.lineWidth = 4; x.beginPath(); x.ellipse(B.x, B.y, B.r, B.r * 0.42, 0, -Math.PI / 2, -Math.PI / 2 + f * 6.283); x.stroke(); } x.restore(); }
  (function hk() { if (!(G.OCC && G.OCC.add && G.drawLoot)) return G.WAIT(hk, 40);
    const oa0 = G.OCC.add; G.OCC.add = function (L) { oa0.call(this, L); const c = K() && K().c, M = c && c.sgm; if (!M || SC.id !== c.id) return;
      for (const Ln of M.sg.lines) for (const p of Ln.P) L.push({ y: p.yc, oc: { sgP: p } });
      for (const b of M.sg.B) if (!b.kst && !(b.hp <= 0 && b.k === 'camp')) L.push({ y: b.y, oc: { sgB: b } });
      for (const e of M.eng) L.push({ y: e.y, oc: { sgE: e } });
      if (M.mine === 0) L.push({ y: M.sg.base.y - 30, oc: { sgC: 1 } }); };
    const od0 = G.OCC.draw; G.OCC.draw = function (o) { if (o && (o.sgP || o.sgB || o.sgE || o.sgC)) return drawO(o); return od0.call(this, o); };
    const dl0 = G.drawLoot; G.drawLoot = function () { const c = K() && K().c, M = c && c.sgm, D = TK.WAR && TK.WAR.SGD; if (M && D && SC.id === c.id) { const g = geo(); TK.WAR.geoOv = g; try { D.shadow(M.S, g); } catch (x) {} finally { TK.WAR.geoOv = null; } } return dl0.apply(this, arguments); }; })();
})();
}));
