/* ==========================================================================
 * 檔案    : js/409_tk_battle.js
 * 版本    : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.839.0  (2026-12-25)　天下爭霸：合戰高潮（突入、擊破、總攻、潰逃）與電腦指揮、士氣與城牆調整、戰前戰術；玩測報告修正；浪人來訪、具申提案人輪替；探索戰報、盟約到期、委任保留金；本丸升級鷹架
 * 舊版    : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
 * 舊版    : r3.826.0  (2026-12-22)　天下爭霸：招式卡與卡面、召喚與隱藏奧義（秘傳試煉）、武將技能分頁、探索用據點自己的地圖與妖怪；電腦後期出兵、買賣；宿場吸引浪人；後期結算與清單畫面加速
 * 舊版    : r3.825.0  (2026-12-21)　天下合戰：拿掉劇情模式介面、城門不變形、補兵輪替修正、雙方援兵、電腦守城與徵兵、戰報細節、調任武將、介面修正
 * 舊版    : r3.819.0  (2026-12-21)　天下爭霸：經濟新模型、17×17 城內與地形帶、自動小路與大路、組合町 30 種與 2×2 地標、測試頁、電腦治安與開發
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
 * ========================================================================== */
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
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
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
