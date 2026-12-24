/*
 * 檔案    : js/432_tk_siege.js
 * Version : r3.839.0  (2026-12-25)　天下爭霸：合戰高潮（突入、擊破、總攻、潰逃）與電腦指揮、士氣與城牆調整、戰前戰術；玩測報告修正；浪人來訪、具申提案人輪替；探索戰報、盟約到期、委任保留金；本丸升級鷹架
 * 舊版    : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
 * 舊版    : r3.825.0  (2026-12-21)　天下合戰：拿掉劇情模式介面、城門不變形、補兵輪替修正、雙方援兵、電腦守城與徵兵、戰報細節、調任武將、介面修正
 * 舊版    : r3.822.0  (2026-12-21)　天下爭霸：天下動向、傳聞、家臣具申、大局連動；修武將回合與城內小事件沒在跑；攻城牆生命調整；全部程式重新載入；r3.825 Playtest_1 修正（存讀檔工程、零回收率、外交先查後付、城主補任、窄畫面排版、合戰器具指令等）
 * 舊版    : r3.818.0  (2026-12-21)　武將差事下回合回報（大成功／一般、出發與回報對話）、建設監工、武將成長與等級特性、修練所、同時施工與建築分類、天下爭霸戰鬥數值；r3.822：牆與敵方設施生命調低（大軍約 1 分鐘打出破口）、守軍站近牆後
 * 舊版    : r3.817.0  (2026-12-20)　新增：天下爭霸大小合戰（攻城、守城）接本傳引擎；牆不能穿（頭目突進、瞬移、擊退）、守方站牆內側；戰場限在天下爭霸範圍、牆不能穿改記邊、地圖武將走攻城路線、頭目隔牆遠距不算打中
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
G.TK = G.TK || {};
(function () {
  const TK = G.TK, SC = G.SC, H = G.H, HH = () => G.HERO_H, SGM = TK.SG = {};
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), R = (a, b) => a + Math.random() * (b - a);
  const BT = () => TK.BAT, K = () => TK.KZ, I = () => TK.KZ.I, LX = (L, y) => TK.BAT.LX(L, y), C = () => TK.D.N.mil.siege;
  const pieceAt = (L, y) => L.P.find(p => y >= p.top && y < p.bot) || null;

  /* ---------- 大合戰地圖：8 張戰場圖登記成場景 ---------- */
  const TERR = ['plain', 'forest', 'river', 'snow', 'desert', 'harbor', 'nordic', 'yokai'];
  function reg() { if (!G.D || !G.D.scenes) return; for (const t of TERR) { const id = 'TKB_' + t; if (G.D.scenes[id]) continue;
      G.D.scenes[id] = { name: '合戰', w: 3000, h: 1200, outer: [[0, 620], [3000, 620], [3000, 1185], [0, 1185]], obstacles: [], start: [160, 905], nodes: {}, portals: [], region: 'wind', lv: 40, foes: [], depth: [0.85, 1.15], noSave: true };
      if (G.WORLD && G.WORLD.meta) G.WORLD.meta[id] = { lv: 40, spawn: [0, 0], foes: [], mats: [] }; } }
  (function hkA() { if (!G.ASSET || !G.ASSET.img || !G.ASSET.boot) return setTimeout(hkA, 60); const img0 = G.ASSET.img.bind(G.ASSET);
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
  SGM.step = function (c) { const M = c.sgm, sg = M.sg, F = M.F; if (c.done) return; M.S.t = G.t; SGM.clampAll(c); if (c.ph === 'prep') return; M.t0++;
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
  (function hk() { if (!(G.OCC && G.OCC.add && G.drawLoot)) return setTimeout(hk, 40);
    const oa0 = G.OCC.add; G.OCC.add = function (L) { oa0.call(this, L); const c = K() && K().c, M = c && c.sgm; if (!M || SC.id !== c.id) return;
      for (const Ln of M.sg.lines) for (const p of Ln.P) L.push({ y: p.yc, oc: { sgP: p } });
      for (const b of M.sg.B) if (!b.kst && !(b.hp <= 0 && b.k === 'camp')) L.push({ y: b.y, oc: { sgB: b } });
      for (const e of M.eng) L.push({ y: e.y, oc: { sgE: e } });
      if (M.mine === 0) L.push({ y: M.sg.base.y - 30, oc: { sgC: 1 } }); };
    const od0 = G.OCC.draw; G.OCC.draw = function (o) { if (o && (o.sgP || o.sgB || o.sgE || o.sgC)) return drawO(o); return od0.call(this, o); };
    const dl0 = G.drawLoot; G.drawLoot = function () { const c = K() && K().c, M = c && c.sgm, D = TK.WAR && TK.WAR.SGD; if (M && D && SC.id === c.id) { const g = geo(); TK.WAR.geoOv = g; try { D.shadow(M.S, g); } catch (x) {} finally { TK.WAR.geoOv = null; } } return dl0.apply(this, arguments); }; })();
})();
