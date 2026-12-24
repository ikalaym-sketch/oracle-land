/* ==========================================================================
 * 檔案    : js/406_tk_war.js
 * 版本    : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.839.0  (2026-12-25)　天下爭霸：合戰高潮（突入、擊破、總攻、潰逃）與電腦指揮、士氣與城牆調整、戰前戰術；玩測報告修正；浪人來訪、具申提案人輪替；探索戰報、盟約到期、委任保留金；本丸升級鷹架
 * 舊版    : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
 * 舊版    : r3.826.0  (2026-12-22)　天下爭霸：招式卡與卡面、召喚與隱藏奧義（秘傳試煉）、武將技能分頁、探索用據點自己的地圖與妖怪；電腦後期出兵、買賣；宿場吸引浪人；後期結算與清單畫面加速
 * 舊版    : r3.825.0  (2026-12-21)　天下合戰：拿掉劇情模式介面、城門不變形、補兵輪替修正、雙方援兵、電腦守城與徵兵、戰報細節、調任武將、介面修正
 * 舊版    : r3.819.0  (2026-12-21)　天下爭霸：經濟新模型、17×17 城內與地形帶、自動小路與大路、組合町 30 種與 2×2 地標、測試頁、電腦治安與開發；r3.825 Playtest_1 修正（存讀檔工程、零回收率、外交先查後付、城主補任、窄畫面排版、合戰器具指令等）
 * 說明    : 天下爭霸——戰爭（純邏輯，不碰畫面）。
 *           部隊 S.A＝[{ id, f, from 出發據點, tgt 目標據點, mode 'atk'｜'amb'（埋伏）, path 區代碼路線, i 目前第幾段, H 武將, u 各將兵種與隊數, tr 兵力合計, t 已行軍回合, wait }]。
 *           編成：一位武將帶一種兵種（u＝[{ n, k, c }]），隊數不能超過該將可帶數；戰後依各兵種剩餘比例同步各將隊數。
 *           帶兵：統率 80 以上 25 隊、60–79 20 隊、以下 15 隊；攻城最多 5 將、打村莊／資源地 3 將；花 1 道命令；每隊 50 糧，行軍超過 2 回合每隊每回合再 10 糧。
 *           行軍：每回合前進 1 區（陸路相鄰；海路要所在區有港）。目標在同一區＝當回合結算。
 *           交戰（每回合結算時）：同一區有兩家部隊 → 野戰（埋伏方 ×1.3）；抵達目標 → 攻城。
 *           戰力＝Σ 隊數×100×（1＋兵種等級加成）×（1＋平均統率×0.5%）×克制（剋 1.3／被剋 0.75，依雙方兵種組成加權）×城防（守方：√牆倍率）。
 *           勝率＝甲²÷（甲²＋乙²）；敗方損失 50–70%，勝方依戰力比少損；陣亡 30% 變傷兵、3 回合後回到出發地。
 *           戰後：攻方勝＝占領（駐軍＝殘兵、武將留守；城：治安 −20、開發 ×0.9）；守方殘兵退往最近的己方據點（再損 20%）。
 *           俘虜：敗方武將 5%，沒有退路 50%；AI 自動處置（登用 40%、否則釋放），玩家在畫面上決定。
 *           主城失守：遷到人口最多的城，共用倉損失三成。據點全失＝滅亡，武將變在野。
 *           野怪據點：開局 22 隊，戰力每 5 年 +15%，不會出兵。
 * 依賴    : 401、403（sitesOf／regOwner）、404、405（兵力工具）
 * ========================================================================== */
'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, MN = () => TK.D.N.mil, X = id => TK.S.X[id], HB = n => TK.D.HB[n], rnd = () => TK.rnd();

  /* ---------- 帶兵、路線 ---------- */
  TK.leadTeams = hn => { const L = TK.hs(hn)[0]; return MN().leadTeams.find(q => L >= q[0])[1] + (TK.leadAdd ? TK.leadAdd(hn) : 0) + (TK.JOB && TK.JOB.rank ? TK.JOB.rank(hn) * 2 : 0); };   /* 天狗兵法 */
  TK.hasPort = r => TK.D.RS[r].some(id => TK.D.S[id].port);
  TK.path = (r0, r1, from, to) => { const k = r0 + '>' + r1 + (from || to ? '|' + (from || '') + '|' + (to || '') : ''); if (PC.D !== TK.D) { PC.D = TK.D; PC.m = {}; } if (!(k in PC.m)) PC.m[k] = pathD(r0, r1, from && TK.D.S[from] ? TK.D.S[from].xy : null, to && TK.D.S[to] ? TK.D.S[to].xy : null); const v = PC.m[k]; return v && v.slice(); };   /* 最短路（照地圖距離，不是照經過幾區）；地圖不會變，算過的留著 */
  const PC = { D: null, m: {} };
  /* ---------- 地圖上的距離 ----------
   * 部隊走的路＝出發點 → 這一區的出口 → 下一區的入口 → … → 目的地（座標在 map.json）；航路＝港口到港口算 SEA。
   * 天數＝距離÷每天走的距離：大軍 30 隊約 140、60 隊約 120；武將一個人約 370。雪原、荒漠走得慢。 */
  const SEA = 900, CTR = [896, 512], HERO = 370, SLOW = { snow: 0.75, desert: 0.75 };
  const exXY = (r, t) => { const e = (TK.D.R[r].exits || []).find(q => q.to === t); return e ? e.xy : CTR; }, ptXY = r => { const id = (TK.D.RS[r] || []).find(q => TK.D.S[q].port); return id ? TK.D.S[id].xy : CTR; };
  const terK = r => SLOW[((TK.D.N.terr || {})[r]) || ''] || 1, hyp = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  function pathD(r0, r1, p0, p1, okR) { if (r0 === r1) return [r0]; const R = TK.D.R, best = {}, Q = [[0, r0, p0 || CTR, [r0]]]; let fin = null;
    while (Q.length) { let mi = 0; for (let i = 1; i < Q.length; i++) if (Q[i][0] < Q[mi][0]) mi = i; const [c, r, p, P] = Q.splice(mi, 1)[0]; if (fin && c >= fin[0]) break; const bk = r + ':' + p[0] + ',' + p[1]; if (best[bk] <= c) continue; best[bk] = c;
      if (r === r1) { const z = c + hyp(p, p1 || CTR) / terK(r); if (!fin || z < fin[0]) fin = [z, P]; continue; }
      for (const t of R[r].adj) if (!P.includes(t) && (!okR || okR(t))) Q.push([c + hyp(p, exXY(r, t)) / terK(r), t, exXY(t, r), P.concat(t)]);
      if (!okR && TK.hasPort(r)) for (const t of R[r].sea || []) if (!P.includes(t)) Q.push([c + hyp(p, ptXY(r)) / terK(r) + SEA, t, ptXY(t), P.concat(t)]); }
    return fin ? fin[1] : null; }
  /* 一條路拆成一段一段：{ i 第幾區, r 區, a 起點, b 終點, e 這一段的份量（慢的地形比較長）, s 到這段開頭累計, sea } */
  TK.segs = function (f, path, p0, dst) { const L = [], R = TK.D.R; let p = p0 || CTR, s = 0; const add = (i, b, e, sea) => { e = Math.max(1, e); L.push({ i, r: path[i], a: p, b, e, s, sea }); s += e; p = b; };
    for (let i = 0; i < path.length - 1; i++) { const r = path[i], t = path[i + 1]; if (R[r].adj.includes(t)) { add(i, exXY(r, t), hyp(p, exXY(r, t)) / terK(r)); p = exXY(t, r); } else { const o = TK.regOwner(t); add(i, ptXY(r), hyp(p, ptXY(r)) / terK(r)); add(i, ptXY(r), SEA * (f && TK.TV(f, 'sea') ? 0.5 : 1) * (o && f && o !== f && TK.TV(o, 'seaFoe') ? 1.5 : 1), 1); p = ptXY(t); } }
    const n = path.length - 1; add(n, dst || CTR, hyp(p, dst || CTR) / terK(path[n])); L.tot = s; return L; };
  const AC = new WeakMap();
  TK.aRoute = function (a) { const k = a.path.join() + '|' + (a.tgt || '') + '|' + (a.p0 ? a.p0.join() : '') + '|' + (a.dst ? a.dst.join() : ''), c = AC.get(a); if (c && c.k === k) return c.L; if (!a.p0) { a.p0 = a.from && TK.D.S[a.from] && TK.D.S[a.from].r === a.path[0] ? TK.D.S[a.from].xy.slice() : CTR.slice(); return TK.aRoute(a); } const L = TK.segs(a.f, a.path, a.p0, a.tgt && TK.D.S[a.tgt] ? TK.D.S[a.tgt].xy : a.dst || CTR); AC.set(a, { k, L }); if (a.pos === undefined) { const g = L.find(q => q.i === (a.i || 0)); a.pos = g ? g.s : 0; } return L; };   /* 舊存檔的部隊：從它所在的那一區開頭接著走 */
  /* 每天走多遠：人越多越慢；疾風、神速變快 */
  TK.spd = (f, n, H) => (n > 0 ? Math.max(85, Math.min(150, 155 - n * 0.55)) : HERO) * (1 + (f ? TK.TV(f, 'march') * 0.5 : 0)) * (H && H.length && TK.mvH(H, 'marchFast') > 0 ? 1.35 : 1);
  const LD = () => Object.assign({ food: [0.5, 1, 1.5, 2], slow: 0.12, gold: [0, 500, 1000, 2000], per: 500, max: 6, loot: 0.5 }, MN().load || {}); TK.LOAD = LD;
  TK.loadK = k => (k > 1 ? 1 - LD().slow * (k - 1) : k < 1 ? 1.05 : 1);   /* 糧帶得多走得慢 */
  TK.aSpd = a => TK.spd(a.f, TK.teams(a.tr), a.H) * TK.loadK(a.fk || 1) * (a.mode === 'sup' ? 0.9 : 1);
  /* 部隊現在在哪：{ r, x, y, ang, sea, i } */
  const at0 = function (L, pos) { let g = L[L.length - 1]; for (const q of L) if (pos < q.s + q.e) { g = q; break; } const k = Math.max(0, Math.min(1, (pos - g.s) / g.e)); return { r: g.r, i: g.i, x: g.a[0] + (g.b[0] - g.a[0]) * k, y: g.a[1] + (g.b[1] - g.a[1]) * k, ang: Math.atan2(g.b[1] - g.a[1], g.b[0] - g.a[0]), sea: g.sea ? 1 : 0 }; };
  TK.aXY = a => { const L = TK.aRoute(a); return at0(L, a.pos || 0); };
  TK.aAt = (a, pos) => at0(TK.aRoute(a), pos);
  TK.aThere = a => { const L = TK.aRoute(a); return (a.pos || 0) >= L.tot - 0.01; };
  /* 估天數：從據點到據點（或到某區）。n＝隊數（0＝武將自己走） */
  TK.tripD = function (f, from, to, n, H, reg, fk) { if (from === to) return 0; const D = TK.D, r1 = to ? D.S[to].r : reg, P = D.S[from] && TK.path(D.S[from].r, r1, from, to || null); if (!P) return 0; const L = TK.segs(f, P, D.S[from].xy, to ? D.S[to].xy : CTR); return Math.max(1, Math.ceil(L.tot / (TK.spd(f, n || 0, H) * TK.loadK(fk || 1)))); };
  TK.hops = (r0, r1) => { const p = path0(r0, r1); return p ? p.length - 1 : 99; };
  const path0 = function (r0, r1) { if (r0 === r1) return [r0]; const R = TK.D.R, prev = { [r0]: null }, q = [r0];
    while (q.length) { const r = q.shift(); const nx = R[r].adj.concat(TK.hasPort(r) ? R[r].sea : []);
      for (const t of nx) if (!(t in prev)) { prev[t] = r; if (t === r1) { const p = [t]; let c = r; while (c) { p.unshift(c); c = prev[c]; } return p; } q.push(t); } }
    return null; };
  TK.freeHeroes = f => TK.heroesOf(f).filter(n => !TK.S.H[n].arm && !TK.S.H[n].busy);
  TK.freeTxt = () => { const f = TK.S.pf; return TK.freeHeroes(f).filter(n => !TK.S.H[n].learn && !(TK.S.H[n].away > TK.S.t)).length + '／' + TK.heroesOf(f).length; };
  TK.armiesOf = f => TK.S.A.filter(a => a.f === f);
  TK.armyAt = a => a.path[a.i];
  /* ---------- 戰爭迷霧：我方（含盟友）有據點或部隊的區＋相鄰區看得到；有忍者屋敷再往外一圈 ---------- */
  const VC = { t: -1, f: '', n: -1, v: null };
  TK.visRegs = f => (TK.dc ? TK.dc('vis:' + (f || TK.S.pf), () => visRegs0(f)) : visRegs0(f));
  const visRegs0 = function (f) { const S = TK.S, D = TK.D; f = f || S.pf; const sig = TK.day() + '|' + S.A.length + '|' + Object.keys(S.X).filter(id => S.X[id].o === f).length + '|' + ((S.F[f] && S.F[f].spyOn && S.F[f].spyOn.u > S.t) ? S.F[f].spyOn.f : '');
    if (VC.f === f && VC.sig === sig && VC.v) return VC.v; const V = new Set(), own = new Set(), mine = g => g === f || (TK.allied && TK.allied(f, g));
    for (const id in S.X) if (S.X[id].o && mine(S.X[id].o)) own.add(D.S[id].r); for (const a of S.A) if (mine(a.f)) own.add(TK.armyAt(a));
    own.forEach(r => { V.add(r); for (const t of (D.R[r].adj || []).concat(D.R[r].sea || [])) V.add(t); });
    if (TK.citiesOf(f).some(id => TK.bonus(S.X[id], 'spy') > 0)) [...V].forEach(r => { for (const t of D.R[r].adj || []) V.add(t); });   /* 忍者屋敷 */
    if ((TK.heroesOf && TK.hv && TK.heroesOf(f).some(n => TK.hv(n, 'scout', 'x') > 0)) || (TK.ZONE && TK.ZONE.ffn(f, 'intelAll'))) for (const r in D.R) V.add(r);   /* 432 忍びの里 */
    { const sc = S.F[f] && S.F[f].sct; if (sc) for (const r in sc) if (sc[r] > S.t) V.add(r); }   /* 探路：摸清的區 */
    { const sp = S.F[f] && S.F[f].spyOn; if (sp && sp.u > S.t) for (const id of TK.sitesOf(sp.f)) V.add(D.S[id].r); }   /* 抓到間諜：那一家的據點都看得到 */   /* 特性「全知」「隱密」：全境情報 */
    VC.f = f; VC.sig = sig; VC.v = V; return V; };
  TK.seen = (r, f) => TK.visRegs(f).has(r);
  /* 來襲：敵軍目標是我方據點；看得到的、或目標城有見張櫓（提早發現） */
  TK.threats = function (f) { const S = TK.S; f = f || S.pf; return S.A.filter(a => a.f !== f && (a.mode === 'atk' || a.mode === 'bes' || a.mode === 'fnt' || a.mode === 'rel') && a.tgt && S.X[a.tgt] && S.X[a.tgt].o === f && !(TK.allied && TK.allied(f, a.f)) && (TK.seen(TK.armyAt(a), f) || TK.bonus(S.X[a.tgt], 'warn') > 0 || (TK.ZONE && TK.ZONE.ffn(f, 'earlyWarn')))); };   /* 432 物見台 */
  /* 補給（v5）：部隊所在區有我方（含盟友）據點＝在領地內，出征糧補滿 */
  TK.supplied = function (a) { const S = TK.S, D = TK.D, r = TK.armyAt(a), ok = rr => (D.RS[rr] || []).some(id => S.X[id].o && (S.X[id].o === a.f || (TK.allied && TK.allied(a.f, S.X[id].o)))); return ok(r); };

  /* ---------- 戰力 ---------- */
  function cf(a, b) { const m = MN(); let s = 0, w = 0;
    for (const k in a) for (const j in b) { const n = a[k] * b[j]; w += n; s += n * (m.beats[k].includes(j) ? m.counterUp : m.beats[j].includes(k) ? m.counterDown : 1); }
    return w ? s / w : 1; }
  TK.wildK = () => 1 + MN().start.wildGrow * Math.floor((TK.year() - 1) / 5);
  /* 研發「狐火幻術」：別家看到這家據點的兵力有偏差（每回合每處固定，±fake） */
  const fakeK = (o, id) => { const v = o && TK.TV ? TK.TV(o, 'fake') : 0; if (!v) return 1; let h = TK.S.t * 131; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) % 9973; return 1 + v * ((h % 2001) / 1000 - 1); };
  TK.fakeK = fakeK;
  TK.power = function (side, foe) { const m = MN(), lv = side.f ? TK.S.F[side.f].lv : null; let p = 0;
    const V = TK.tvAll(side.f); for (const k in side.tr) p += side.tr[k] * 100 * (1 + m.lvHp * ((lv ? lv[k] : 1) - 1)) * (1 + ((V['atk_' + k] || 0) + (V['hp_' + k] || 0) + (V['def_' + k] || 0)) / 2);   /* 研發：兵種加成算一半 */
    const L = side.H && side.H.length ? side.H.reduce((a, n) => a + TK.hs(n)[0], 0) / side.H.length : 40;
    p *= (1 + L * m.leadK) * (foe ? cf(side.tr, foe.tr) : 1) * (side.def ? Math.sqrt(m.defMult[side.def - 1]) * (side.site && X(side.site).city ? m.cityWall : 1) * (1 + (side.f ? TK.polV(side.f, 'joka') / 2 : 0)) : 1) * (side.k || 1) * (side.f ? 1 : TK.wildK()) * (1 - (foe ? TK.TV(foe.f, 'foeAtk') + TK.mvH(foe.H, 'foeAtk') : 0)) * (side.f && TK.S.F[side.f].feast ? 1 + TK.TV(side.f, 'feast') : 1)
      * (1 + (V.allAtk || 0) + (V.allDef || 0) + TK.mvH(side.H, 'allAtkM') + (side.def ? TK.mvH(side.H, 'defSiegeM') : 0));   /* 神諭之子、兵主、軒轅劍、東皇鐘 */
    return p; };
  TK.siteSide = id => { const x = X(id); return { f: x.o, tr: x.tr, H: Object.keys(TK.S.H).filter(n => TK.S.H[n].f === x.o && x.o && TK.S.H[n].at === id && !TK.S.H[n].arm && !TK.S.H[n].cap && !(TK.S.H[n].hurt > TK.S.t)), def: x.def.lv, site: id }; };

  /* ---------- 出征 ---------- */
  TK.maxGen = id => MN().maxGen[X(id).city ? 'city' : 'site'];
  TK.marchCost = tr => TK.teams(tr) * MN().marchFood;
  /* 還要幾天到（含還沒出發的等待天數） */
  TK.eta = a => { const L = TK.aRoute(a); return (a.hold || 0) + Math.max(0, Math.ceil((L.tot - (a.pos || 0) - 0.01) / TK.aSpd(a))); };
  /* 編成：每位武將帶一種兵種 units＝[{ n 武將, k 兵種, c 隊數 }]（2B 即時戰鬥一將＝一支部隊） */
  TK.unitsTr = U => { const tr = {}; for (const u of U) if (u.c > 0) tr[u.k] = (tr[u.k] || 0) + u.c; return tr; };
  function syncU(a) { const cur = TK.unitsTr(a.u); for (const u of a.u) u.c = cur[u.k] ? Math.round(u.c * (a.tr[u.k] || 0) / cur[u.k]) : 0; }
  TK.march = function (f, from, tgt, units, mode, reg, free, ld) {   /* ld＝{ fk 帶幾倍的糧, g 軍資金 } */
    const S = TK.S, x = X(from), m = MN(), heroes = units.map(u => u.n), tr = TK.unitsTr(units);
    if (!TK.own(x, f)) return '出發地不是自己的';
    if (mode !== 'amb' && (!tgt || X(tgt).o === f)) return '目標是自己的領地';
    const r1 = mode === 'amb' ? reg : TK.D.S[tgt].r, path = TK.path(TK.D.S[from].r, r1, from, mode === 'amb' ? null : tgt); if (!path) return '到不了（沒有陸路，也沒有港口可走海路）';
    if (!heroes.length) return '至少要 1 位武將';
    if (mode !== 'amb' && heroes.length > TK.maxGen(tgt)) return '這個目標最多 ' + TK.maxGen(tgt) + ' 將';
    if (mode !== 'amb' && TK.peace && TK.peace(f, X(tgt).o)) return TK.allied(f, X(tgt).o) ? '同盟中，不能出兵' : '停戰中，不能出兵';   /* 417 */
    for (const n of heroes) { const h = S.H[n]; if (!h || h.f !== f || h.arm || h.busy || h.cap) return n + ' 不能出征'; }
    for (const u of units) { if (!m.types[u.k]) return u.n + ' 沒有選兵種'; if (u.c > TK.leadTeams(u.n)) return u.n + ' 最多帶 ' + TK.leadTeams(u.n) + ' 隊'; }
    const nt = TK.teams(tr); if (nt <= 0) return '沒有帶兵';
    for (const k in tr) if ((x.tr[k] || 0) < tr[k]) return TK.ttName(k) + ' 不足';
    const fk = (ld && ld.fk) || 1, g0 = (ld && ld.g) || 0, food = Math.round(TK.marchCost(tr) * fk); if (S.F[f].res.food < food) return '兵糧不足：糧' + food; if (g0 && S.F[f].res.gold < g0) return '金不足';
    if (!free) { if (S.F[f].cmd <= 0) return '命令不足'; S.F[f].cmd--; }
    S.F[f].res.food -= food; S.F[f].res.gold -= g0; for (const k in tr) x.tr[k] -= tr[k]; TK.addTr(x.tr, {});
    const a = { id: S.aid++, f, from, tgt: mode === 'amb' ? null : tgt, mode: mode || 'atk', path, i: 0, H: heroes.slice(), u: units.filter(u => u.c > 0).map(u => Object.assign({ n: u.n, k: u.k, c: u.c }, u.w ? { w: u.w } : {})),   /* w＝蒼真的武器 */ tr: Object.assign({}, tr), t: 0, d0: TK.day(), n0: nt, p0: TK.D.S[from].xy.slice(), pos: 0, wait: mode === 'amb' ? m.ambushT * 10 : 0, fx: Math.round(TK.ration(f, x) * 10 * fk), fk, g: g0, g0 }; a.fd = a.fx; if (TK.BAT && TK.BAT.koboLv) a.kb = TK.BAT.koboLv(from);   /* 帶什麼器具照出發當下的工坊，路上才蓋好的不算 */ if (TK.prepRdy(x)) a.pk = MN().prep.atk;   /* v5：出征糧、備戰加攻 */
    for (const n of heroes) { S.H[n].arm = a.id; S.H[n].busy = 1; }
    S.A.push(a); if (mode !== 'amb' && X(tgt).o) { const V = S.F[X(tgt).o]; (V.hitBy = V.hitBy || {})[f] = S.t; }   /* 電腦反擊看這個 */ if (mode !== 'amb' && TK.onAttack) TK.onAttack(f, X(tgt).o); return a; };
  TK.recall = function (a) { goBack(a, X(a.from).o === a.f ? a.from : nearestOwn(a.f, TK.armyAt(a)), 0, 0); };
  /* 往回走：部隊變成「返回」（run＝潰退，路上不接戰）；一天內走得到就直接進城 */
  function goBack(a, to, loss, run) { const S = TK.S; if (!to || !S.A.includes(a)) return disband(a, to, loss); const n0 = TK.teams(a.tr); if (loss) { const t = {}; TK.addTr(t, a.tr, 1 - loss); a.tr = t; syncU(a); }
    const q = TK.aXY(a), P = TK.path(q.r, TK.D.S[to].r, null, to), T = TK.D.S[to]; if (!P || (a.hold || 0) > 0 || !(a.pos > 0) || (P.length === 1 && hyp([q.x, q.y], T.xy) <= TK.aSpd(a))) return disband(a, to, 0); if (n0 && !TK.teams(a.tr) && !a.H.length) return disband(a, to, 0);
    a.mode = 'mv'; a.bk = 1; a.rt = run ? 1 : 0; a.tgt = to; a.path = P; a.p0 = [Math.round(q.x), Math.round(q.y)]; a.pos = 0; a.i = 0; a.hold = 0; delete a.gp; return a; }
  TK.goBack = goBack;
  /* 運輸（調兵）：自己的據點一處接一處連得到就能調；走路要天數（mode 'mv' 的輸送隊，路上會被攔截）。now＝馬上到（委任集結用） */
  TK.linked = function (f, from) { const D = TK.D, own = {}; for (const id of TK.sitesOf(f)) (own[D.S[id].r] = own[D.S[id].r] || []).push(id); const r0 = D.S[from].r, V = new Set([r0]), Q = [r0]; while (Q.length) for (const q of D.R[Q.shift()].adj || []) if (own[q] && !V.has(q)) { V.add(q); Q.push(q); } return [...V].flatMap(q => own[q] || []).filter(id => id !== from); };
  TK.takeTr = function (tr, n) { const o = {}; let left = Math.min(n, TK.teams(tr)), T = TK.teams(tr); if (left <= 0) return o; const ks = Object.keys(tr).filter(k => tr[k] > 0).sort((a, b) => tr[b] - tr[a]); for (const k of ks) { const v = Math.min(tr[k], Math.floor(n * tr[k] / T)); o[k] = v; left -= v; } for (const k of ks) while (left > 0 && o[k] < tr[k]) { o[k]++; left--; } for (const k of ks) if (!o[k]) delete o[k]; return o; };   /* 照原本的比例拿 n 隊 */
  /* 自動配置：front＝前線多放（看鄰近敵軍多寡）、even＝照可駐的量平均。每處至少留守（城 10、據點 5），不超過可駐 */
  TK.garPlan = function (f, id, mode) { const D = TK.D, S = TK.S, L = [id].concat(TK.linked(f, id)), foe = {}; for (const q in S.X) { const x = S.X[q]; if (x.o && x.o !== f && !(TK.peace && TK.peace(f, x.o))) { const r = D.S[q].r; foe[r] = Math.max(foe[r] || 0, TK.teams(x.tr) || 1); } }
    const A = L.map(q => { const x = X(q), r = D.S[q].r, th = Math.max(foe[r] || 0, ...(D.R[r].adj || []).map(z => foe[z] || 0)); return { id: q, now: TK.teams(x.tr), cap: TK.garCap(x), min: x.city ? 10 : 5, th, front: th > 0, city: !!x.city, ck: x.cap ? 4 : x.city ? 3 : 1, to: 0 }; }), T = A.reduce((a, q) => a + q.now, 0); let left = T;
    for (const q of A) { q.min = Math.min(q.min, q.cap); } const M = A.reduce((a, q) => a + q.min, 0), k0 = Math.min(1, T / Math.max(1, M)); for (const q of A) { q.to = Math.floor(q.min * k0); left -= q.to; }
    const w = q => (mode === 'even' ? q.cap : q.front ? (1 + q.th / 20) * q.ck : 0); for (const pass of [w, q => q.city ? 1 : 0.001]) for (let g = 0; g < 40 && left > 0; g++) { const O = A.filter(q => q.to < q.cap && pass(q) > 0), W = O.reduce((a, q) => a + pass(q), 0); if (!W) break; const L0 = left; for (const q of O.sort((a, b) => pass(b) - pass(a))) { const v = Math.min(left, q.cap - q.to, Math.max(1, Math.round(L0 * pass(q) / W))); q.to += v; left -= v; if (left <= 0) break; } }
    if (left > 0) A.sort((a, b) => b.cap - a.cap)[0].to += left; return A; };   /* 全部放滿了還有多：留在最大的城 */
  TK.garDo = function (f, A) { const G9 = A.filter(q => q.to > q.now).map(q => ({ id: q.id, n: q.to - q.now })); let mv = 0; for (const d of A) { let s = d.now - d.to; while (s > 0 && G9.length) { const g = G9[0], n = Math.min(s, g.n); if (TK.transfer(f, d.id, g.id, TK.takeTr(X(d.id).tr, n)) !== true) return mv; s -= n; g.n -= n; mv += n; if (g.n <= 0) G9.shift(); } } return mv; };
  TK.transfer = function (f, from, to, tr, now, es) { const a = X(from), b = X(to), r0 = TK.D.S[from].r, r1 = TK.D.S[to].r;
    if (!TK.own(a, f) || !TK.own(b, f) || from === to) return '要在自己的兩個據點之間'; if (TK.besieger(from)) return '被圍住了，兵出不去';
    if (r0 !== r1 && !TK.D.R[r0].adj.includes(r1) && !TK.linked(f, from).includes(to)) return '中間沒有自己的據點連過去';
    for (const k in tr) if ((a.tr[k] || 0) < tr[k]) return TK.ttName(k) + ' 不足';
    if (!TK.teams(tr)) return true; for (const k in tr) a.tr[k] -= tr[k]; TK.addTr(a.tr, {}); if (now) { TK.addTr(b.tr, tr); return true; }
    const S = TK.S, J = !es && S.A.find(q => q.mode === 'mv' && !q.bk && !q.H.length && q.f === f && q.from === from && q.tgt === to && q.d0 === TK.day() && !(q.pos > 0)); if (J) { TK.addTr(J.tr, tr); J.u = Object.keys(J.tr).map(k => ({ n: '', k, c: J.tr[k] })); J.n0 = TK.teams(J.tr); return true; }   /* 同一天同一段路的併成一隊 */
    const own = new Set(TK.sitesOf(f).map(id => TK.D.S[id].r)), P = r0 === r1 ? [r0] : pathD(r0, r1, TK.D.S[from].xy, TK.D.S[to].xy, r => own.has(r)) || TK.path(r0, r1, from, to), T9 = {}; TK.addTr(T9, tr);
    const eh = es && S.H[es] && !S.H[es].busy && !S.H[es].arm && S.H[es].at === from ? es : ''; if (eh) { S.H[eh].arm = S.aid; S.H[eh].busy = 1; }   /* 護送的武將：跟著走，到了留在那裡 */
    S.A.push({ id: S.aid++, f, from, tgt: to, mode: 'mv', path: P, i: 0, H: eh ? [eh] : [], u: Object.keys(T9).map((k, i) => ({ n: eh && !i ? eh : '', k, c: T9[k] })), tr: T9, t: 0, d0: TK.day(), n0: TK.teams(T9), p0: TK.D.S[from].xy.slice(), pos: 0, wait: 0, fx: MN().ration.base * 10, fd: MN().ration.base * 10 }); return true; };
  /* ---------- 改道、佯攻、接應、圍城 ---------- */
  /* 改道：從現在的位置改去別處；自己的據點＝進去駐守，別家的＝去打 */
  TK.reroute = function (a, to) { const S = TK.S, x = X(to); if (!x || !S.A.includes(a)) return '找不到地方'; if (a.rt) return '正在敗退'; if (a.xp) return '探索隊不能改道'; if ((S.pend || []).some(q => q.a === a.id || q.A === a.id || q.B === a.id)) return '正在接敵'; if (x.o !== a.f && !a.H.length) return '沒有武將，不能攻打'; if (x.o && x.o !== a.f && TK.peace && TK.peace(a.f, x.o)) return '同盟或停戰中';
    const q = TK.aXY(a), P = TK.path(q.r, TK.D.S[to].r, null, to); if (!P) return '到不了'; a.p0 = [Math.round(q.x), Math.round(q.y)]; a.path = P; a.pos = 0; a.i = 0; a.tgt = to; a.hold = 0; a.wait = 0; a.mode = x.o === a.f ? 'mv' : 'atk'; delete a.gp; delete a.fg; delete a.bk; delete a.gd; delete a.bs; if (x.o && x.o !== a.f) { const V = S.F[x.o]; (V.hitBy = V.hitBy || {})[a.f] = S.t; if (TK.onAttack) TK.onAttack(a.f, x.o); } return true; };
  /* 多城合攻：U＝[{ from, units, role:'atk'｜'fnt'｜'rel' }]。主攻算好同一天到（近的晚出發）；佯攻早兩天到、停在同一家附近的據點外，那一區的兵不能去支援；接應晚一天到 */
  TK.fntTgt = function (tgt) { const S = TK.S, D = TK.D, o = X(tgt).o, r0 = D.S[tgt].r; if (!o) return null; const near = [r0].concat(D.R[r0].adj || []); return Object.keys(S.X).filter(id => id !== tgt && S.X[id].o === o && near.includes(D.S[id].r)).sort((a, b) => TK.teams(S.X[b].tr) - TK.teams(S.X[a].tr) || (a < b ? -1 : 1))[0] || null; };
  TK.jointPlan = function (f, tgt, U, fk) { const A = U.map(q => { const to = q.role === 'fnt' ? TK.fntTgt(tgt) : tgt, n = TK.teams(TK.unitsTr(q.units)); return Object.assign({}, q, { to, n, d: to ? TK.tripD(f, q.from, to, Math.max(1, n), q.units.map(u => u.n), null, fk) : 0 }); }).filter(q => q.to); const mx = Math.max(1, ...A.filter(q => q.role === 'atk').map(q => q.d), ...A.filter(q => q.role === 'fnt').map(q => q.d + 2), ...A.filter(q => q.role === 'rel').map(q => q.d - 1)); for (const q of A) { q.arr = q.role === 'fnt' ? mx - 2 : q.role === 'rel' ? mx + 1 : mx; q.hold = Math.max(0, q.arr - q.d); } return { L: A, day: mx }; };
  TK.joint = function (f, tgt, U, ld) { const S = TK.S, P = TK.jointPlan(f, tgt, U, ld && ld.fk), gp = 'j' + S.aid, out = []; if (!P.L.some(q => q.role === 'atk')) return '至少要有一路主攻';
    for (const q of P.L) { const a = TK.march(f, q.from, q.to, q.units, 'atk', null, 0, ld ? { fk: ld.fk, g: q.role === 'atk' && !out.some(z => z[1] && z[1].g) ? ld.g : 0 } : null); if (!a || typeof a !== 'object') { out.push([q, a]); continue; } a.hold = q.hold; if (q.role === 'atk') a.gp = gp; else { a.mode = q.role; a.fg = gp; a.wait = q.role === 'fnt' ? 12 : 0; } out.push([q, a]); } return { gp, day: P.day, out }; };
  /* 圍城：把守軍困住、不打。守軍的兵糧用完後每天有人逃；對方可能殺出來；可以勸降 */
  const BS = () => Object.assign({ site: 20, city: 40, cap: 60, def: 4, souko: 4, back: 3, flee: 0.04, sally: 1.25, dem: 10, lo: 0.85, hi: 1.3 }, MN().bes || {});
  /* 存糧：每處固定夠吃幾天（平時從共用糧倉補滿，不用管）；被圍才會往下掉，解圍後每天補回來 */
  TK.storeMax = id => { const x = X(id), c = BS(); return (x.cap ? c.cap : x.city ? c.city : c.site) + c.def * ((x.def && x.def.lv) || 1) + c.souko * (x.b || []).reduce((a, b) => a + (b && b.k === 'souko' ? b.lv || 1 : 0), 0); };
  TK.storeDays = id => { const q = X(id).sup; return q ? Math.max(0, q.n) : TK.storeMax(id); };
  TK.besieger = id => TK.S.A.find(a => a.mode === 'bes' && a.tgt === id && a.f !== X(id).o && TK.aThere(a)) || null;
  TK.besiege = function (a) { const S = TK.S, x = X(a.tgt), c = BS(); S.pend = (S.pend || []).filter(q => q.a !== a.id); a.mode = 'bes'; if (!a.bs) a.bs = TK.day(); if (!x.sup) x.sup = { n: TK.storeMax(a.tgt), m: TK.storeMax(a.tgt) }; x.sup.by = a.f; x.sup.d = TK.day(); return true; };
  /* 每天：沒被圍的補回存糧 */
  function storeBack() { const S = TK.S, day = TK.day(), c = BS(); for (const id in S.X) { const q = S.X[id].sup; if (!q || q.d >= day - 1) continue; q.n = Math.max(0, q.n) + c.back; if (q.n >= q.m) delete S.X[id].sup; } }   /* 送進去的可以囤到兩倍，解圍後回到平常 */
  /* ---------- 送糧：糧隊從據點出發，追上遠征的部隊、或送進被圍的城；路上會被劫（押運的糧全被搶） ----------
   * a＝{ mode:'sup', ta 部隊編號｜tgt 據點, fo 押運的糧, dy 送幾天份 } */
  TK.supplyCost = (n, days) => Math.max(20, Math.round(n * MN().marchFood * days / (MN().ration.base * 10)));
  const chase = (a, T) => { const q = TK.aXY(a), t = TK.aXY(T), P = TK.path(q.r, t.r) || null; if (!P) return false; a.p0 = [Math.round(q.x), Math.round(q.y)]; a.path = P; a.pos = 0; a.i = 0; a.tgt = null; a.dst = [Math.round(t.x), Math.round(t.y)]; a.ck = T.pos + ':' + T.path.join(); return true; };
  TK.supply = function (f, from, o, days, nt, hero) { const S = TK.S, x = X(from), T = o.a ? S.A.find(q => q.id === o.a) : null, st = o.site; if (!TK.own(x, f)) return '出發地不是自己的'; if (TK.besieger(from)) return '被圍住了，糧隊出不去'; if (!T && !(st && X(st).o === f)) return '找不到對象'; const n = T ? TK.teams(T.tr) : TK.teams(X(st).tr), fo = TK.supplyCost(n, days); if (S.F[f].res.food < fo) return '糧不足'; const tr = TK.takeTr(x.tr, Math.max(1, nt)); if (!TK.teams(tr)) return '沒有護送的兵'; const h = hero && S.H[hero] && !S.H[hero].busy && !S.H[hero].arm && S.H[hero].at === from ? hero : ''; const a = { id: S.aid++, f, from, tgt: st || null, ta: T ? T.id : 0, mode: 'sup', path: [TK.D.S[from].r], i: 0, H: h ? [h] : [], u: Object.keys(tr).map((k, i) => ({ n: h && !i ? h : '', k, c: tr[k] })), tr, t: 0, d0: TK.day(), n0: TK.teams(tr), p0: TK.D.S[from].xy.slice(), pos: 0, wait: 0, fx: 120, fd: 120, fo, dy: days }; if (T) { a.dst = TK.D.S[from].xy.slice(); if (!chase(a, T)) return '到不了'; } else { const P = TK.path(TK.D.S[from].r, TK.D.S[st].r, from, st); if (!P) return '到不了'; a.path = P; } for (const k in tr) x.tr[k] -= tr[k]; TK.addTr(x.tr, {}); S.F[f].res.food -= fo; if (h) { S.H[h].arm = a.id; S.H[h].busy = 1; } S.A.push(a); return a; };
  const home = a => (X(a.from).o === a.f ? a.from : nearestOwn(a.f, TK.armyAt(a)));
  /* 糧隊每天：對象動了就改路；追上了交糧、掉頭回去 */
  function supMove(ev) { const S = TK.S; for (const a of S.A.slice()) { if (a.mode !== 'sup' || !S.A.includes(a) || !a.ta) continue; const T = S.A.find(q => q.id === a.ta && q.f === a.f); if (!T || T.rt) { goBack(a, home(a), 0, 0); continue; } const q = TK.aXY(a), t = TK.aXY(T); if (q.r === t.r && Math.hypot(q.x - t.x, q.y - t.y) <= 110) { T.fd = Math.min((T.fx || 120) * 1.5, Math.max(0, T.fd == null ? T.fx : T.fd) + a.dy); a.fo = 0; if (a.f === S.pf) ev.push({ k: 'supd', a: a.f, n: a.dy, to: T.H[0] || '部隊', aid: T.id }); goBack(a, home(a), 0, 0); continue; } if (a.ck !== T.pos + ':' + T.path.join() && !chase(a, T)) goBack(a, home(a), 0, 0); } }
  TK.assault = function (a) { const S = TK.S; if (a.mode !== 'bes') return '沒有在圍城'; a.mode = 'atk'; (S.pend = S.pend || []).push({ k: 'siege', a: a.id, id: a.tgt }); return true; };
  TK.demandRate = function (a) { const x = X(a.tgt), D = TK.siteSide(a.tgt), n = TK.teams(x.tr), me = { f: a.f, tr: a.tr, H: a.H }; if (n <= 0) return 0.95; const r = TK.power(me, D) / Math.max(1, TK.power(D, me)), s = x.sup ? Math.max(0, x.sup.n) / Math.max(1, x.sup.m || 1) : 1, L = D.H.length ? D.H.reduce((t, h) => t + (S9(h).loy == null ? 60 : S9(h).loy), 0) / D.H.length : 40, ch = a.H.length ? Math.max(...a.H.map(h => TK.hs(h)[4])) : 40; return Math.max(0.02, Math.min(0.9, (1 - s) * 0.45 + Math.min(0.25, Math.max(0, r - 1) * 0.12) + (60 - L) / 200 + (ch - 50) / 400 - (x.cap ? 0.3 : 0))); };
  const S9 = h => TK.S.H[h];
  TK.demand = function (a) { const S = TK.S, day = TK.day(), c = BS(); if (a.mode !== 'bes') return '沒有在圍城'; if (a.dm != null && day - a.dm < c.dem) return '剛勸過，' + (c.dem - day + a.dm) + ' 日後再說'; a.dm = day; if (rnd() >= TK.demandRate(a)) return false;
    const id = a.tgt, x = X(id), old = x.o, half = {}, H = TK.siteSide(id).H, to = nearestOwn(old, TK.D.S[id].r, id), ev = []; for (const k in x.tr) half[k] = Math.floor(x.tr[k] / 2); const go = {}; for (const k in x.tr) go[k] = x.tr[k] - half[k]; if (to) TK.addTr(X(to).tr, go); for (const n of H) if (to) S.H[n].at = to; x.tr = {}; delete x.sup; TK.takeSite(id, a.f, ev); disband(a, id, 0); TK.addTr(X(id).tr, half); ev.push({ k: 'siege', id, a: a.f, b: old, win: a.f, ta: TK.teams(X(id).tr), sur: 1 }); TK.fallCheck(ev); if (TK.chron) for (const e of ev) TK.chron(e); S.wk = (S.wk || []).concat(ev); return ev; };
  /* 電腦要不要圍：硬攻沒把握（戰力 lo～hi 倍）、帶的糧比城裡存糧多撐得久，就改成圍；圍城中戰力夠、或城裡斷糧就強攻，自己快沒糧或打不過就回去 */
  const besR = a => { const D = TK.siteSide(a.tgt), me = { f: a.f, tr: a.tr, H: a.H }, th = { f: D.f, tr: D.tr, H: D.H }; return TK.power(me, th) / Math.max(1, TK.power(th, me)); };
  const aiBes = a => { const x = X(a.tgt); if (a.f === TK.S.pf || a.mode !== 'atk' || !x.o || TK.teams(x.tr) < 6 || a.nb) return false; const r = besR(a), c = BS(); return r >= c.lo && r < c.hi && (a.fd == null ? 120 : a.fd) >= TK.storeDays(a.tgt) + 15 && !TK.besieger(a.tgt); };
  const aiBesDay = (a, ev) => { const S = TK.S, x = X(a.tgt), c = BS(), n = TK.day() - a.bs, r = besR(a), dry = x.sup && x.sup.n <= 0; if ((a.fd != null && a.fd < TK.tripD(a.f, a.from, a.tgt, 20) + 3) || r < 0.7) { goBack(a, home(a), 0, 0); return; } if (dry && x.o !== S.pf && n % c.dem === 0) { TK.demand(a); if (!S.A.includes(a)) return; } if (n > 0 && n % 5 === 0 && (r >= c.hi || (dry && r >= 1))) { a.mode = 'atk'; a.nb = 1; } };
  function besStep(a, ev) { const S = TK.S, x = X(a.tgt), c = BS(), day = TK.day(); if (!x.o || x.o === a.f) { disband(a, a.tgt, 0); return; } if (friend(a, x.o)) { goHome(a, x.o, ev); return; } if (!x.sup) TK.besiege(a); x.sup.d = day; if (x.sup.n > 0) x.sup.n--; else { const n0 = TK.teams(x.tr), n = Math.max(n0 ? 1 : 0, Math.round(n0 * c.flee)); if (n) { const t = TK.takeTr(x.tr, n); for (const k in t) x.tr[k] -= t[k]; TK.addTr(x.tr, {}); } }
    if (x.o !== S.pf && (day - a.bs) % 5 === 3) { const D = TK.siteSide(a.tgt), me = { f: a.f, tr: a.tr, H: a.H }; if (TK.teams(D.tr) >= 10 && TK.power({ f: D.f, tr: D.tr, H: D.H }, me) > TK.power(me, { f: D.f, tr: D.tr, H: D.H }) * c.sally) { const t = TK.takeTr(x.tr, Math.floor(TK.teams(x.tr) * 0.8)), H = D.H.slice(0, 5), ks = Object.keys(t); for (const k in t) x.tr[k] -= t[k]; TK.addTr(x.tr, {}); const b = { id: S.aid++, f: x.o, from: a.tgt, tgt: a.tgt, mode: 'mv', bk: 1, path: [TK.D.S[a.tgt].r], i: 0, H, u: ks.map((k, i) => ({ n: H[i] || '', k, c: t[k] })).concat(H.slice(ks.length).map(n => ({ n, k: ks[0], c: 0 }))), tr: t, t: 0, d0: day, n0: TK.teams(t), p0: TK.D.S[a.tgt].xy.slice(), pos: 0, wait: 0, fx: 60, fd: 60 }; for (const n of H) { S.H[n].arm = b.id; S.H[n].busy = 1; } S.A.push(b); ev.push({ k: 'sally', id: a.tgt, a: x.o, b: a.f }); } }
    if (a.f !== S.pf && a.mode === 'bes') aiBesDay(a, ev); }   /* 守軍比較強：殺出來（隔天野戰） */
  /* 經過某區的敵軍（看得到的）：[{ a, d 幾天後, n 隊 }]——埋伏、守路的預告 */
  TK.passes = function (f, r) { const out = []; for (const a of TK.S.A) { if (a.f === f || a.rt || (TK.peace && TK.peace(f, a.f)) || !TK.seen(TK.armyAt(a), f)) continue; const g = TK.aRoute(a).find(q => q.r === r && q.s + q.e > (a.pos || 0)); if (g) out.push({ a, d: (a.hold || 0) + Math.max(0, Math.ceil((g.s - (a.pos || 0)) / TK.aSpd(a))), n: TK.teams(a.tr) }); } return out.sort((p, q) => p.d - q.d); };
  /* 軍情：每天記下看得到的守軍數和敵軍位置；看不到之後，畫面用最後一次看到的 */
  TK.scout = function () { const S = TK.S, f = S.pf, D = TK.D, V = TK.visRegs(f), day = TK.day(), W = S.vw = S.vw || {}, H9 = S.gh = S.gh || {}; for (const id in S.X) { if (S.X[id].o === f) delete W[id]; else if (V.has(D.S[id].r)) W[id] = [TK.teams(S.X[id].tr), day]; }
    for (const a of S.A) { if (a.f === f || (TK.allied && TK.allied(f, a.f)) || !V.has(TK.armyAt(a))) continue; const q = TK.aXY(a), w = TK.MAP && TK.MAP.armyPos ? TK.MAP.armyPos(a) : D.R[q.r].xy; H9[a.id] = { f: a.f, n: TK.teams(a.tr), r: q.r, x: Math.round(q.x), y: Math.round(q.y), w: [Math.round(w[0]), Math.round(w[1])], d: day }; } for (const k in H9) if (H9[k].d !== day && (V.has(H9[k].r) || day - H9[k].d > 30)) delete H9[k]; };
  TK.lastSeen = function (id) { const S = TK.S, q = (S.vw || {})[id]; if (!q) return null; return { n: q[0], d: TK.day() - q[1] }; };
  TK.garTxt = function (id) { const S = TK.S; if (S.X[id].o === S.pf || TK.seen(TK.D.S[id].r)) return TK.teams(S.X[id].tr) + ' 隊'; const q = TK.lastSeen(id); return q ? '約 ' + q.n + ' 隊' : '？'; };
  TK.seenTxt = function (id) { const S = TK.S; if (S.X[id].o === S.pf || TK.seen(TK.D.S[id].r)) return ''; const q = TK.lastSeen(id); return q ? q.d + ' 日前' : ''; };

  /* 路上正在往這裡來的兵（隊數） */
  TK.coming = (id, d) => TK.S.A.reduce((s, a) => s + (a.mode === 'mv' && a.tgt === id && (d === undefined || TK.eta(a) <= d) ? TK.teams(a.tr) : 0), 0);

  /* ---------- 解散、撤退 ---------- */
  function nearestOwn(f, r0, ex) { if (!f) return null; const R = TK.D.R, seen = { [r0]: 1 }, q = [r0];
    while (q.length) { const r = q.shift(); const own = TK.D.RS[r].filter(id => X(id).o === f && id !== ex); if (own.length) return own.sort((a, b) => X(b).city - X(a).city)[0];
      for (const t of R[r].adj.concat(R[r].sea)) if (!seen[t]) { seen[t] = 1; q.push(t); } } return null; }
  function disband(a, to, loss) { const S = TK.S; S.A = S.A.filter(q => q !== a); if (to && X(to).o === a.f && S.F[a.f]) { if (a.g) S.F[a.f].res.gold += a.g; if (a.fo) S.F[a.f].res.food += a.fo; } a.g = 0; a.fo = 0;   /* 沒用完的軍資金、沒送到的糧：退回 */
    if (to && X(to).o === a.f) { TK.addTr(X(to).tr, a.tr, 1 - (loss || 0)); for (const n of a.H) if (S.H[n]) { S.H[n].arm = null; const lc = Object.keys(S.X).find(k => S.X[k].lord === n && S.X[k].o === a.f); S.H[n].at = lc && a.f !== S.pf ? lc : to; if (lc && lc !== to && a.f === S.pf) { const d = TK.moveEta(to, lc); S.H[n].mv = { to: lc, dd: TK.day() + d, d0: TK.day(), from: to }; S.H[n].busy = 1; } } }   /* r3.825：城主打完回自己的任所 */
    else for (const n of a.H) if (S.H[n]) S.H[n].arm = null; }

  TK.nearestOwn = nearestOwn;
  /* ---------- 交戰 ---------- */
  function losses(tr, frac) { const dead = {}; for (const k in tr) { const d = Math.round(tr[k] * frac); if (d) { dead[k] = d; tr[k] -= d; } } TK.addTr(tr, {}); return dead; }
  function wound(dead, site, f, H) { if (!site || X(site).o !== f) return; const w = Math.min(1, Math.max((MN().wound + TK.TV(f, 'wound') + TK.TV(f, 'revWound')) * (1 + TK.TV(f, 'woundK') + TK.mvH(H, 'woundK')), TK.mvH(H, 'woundMin')));   /* 軍醫、黃泉返；本草、百草、女武神、神農鼎 */ for (const k in dead) { const n = Math.round(dead[k] * w); if (n) X(site).wd.push([k, n, MN().woundT]); } }
  TK.fight = function (A, B) {   // A 攻、B 守；回傳 { win: 'A'|'B', pa, pb, la, lb }
    const m = MN(), pa = TK.power(A, B), pb = TK.power(B, A);
    if (TK.teams(B.tr) <= 0) return { win: 'A', pa, pb, la: 0, lb: 0, dA: {}, dB: {} };
    const pw = pa * pa / (pa * pa + pb * pb), win = rnd() < pw ? 'A' : 'B', W = win === 'A' ? A : B, L = win === 'A' ? B : A, pW = win === 'A' ? pa : pb, pL = win === 'A' ? pb : pa;
    const lf = m.lose[0] + rnd() * (m.lose[1] - m.lose[0]), wf = Math.min(0.6, lf * 0.6 * pL / pW);
    const dL = losses(L.tr, lf), dW = losses(W.tr, wf);
    return { win, pa, pb, la: win === 'A' ? wf : lf, lb: win === 'A' ? lf : wf, dA: win === 'A' ? dW : dL, dB: win === 'A' ? dL : dW }; };
  function captureHeroes(H, by, trapped, ev, res) { if (!by) return H; const S = TK.S, keep = [], up = (res && res.capt && res.capt.includes(by) ? 3 : TK.techLv(by, '生擒') ? 1.5 : 1) * (1 + (res && res.capK ? res.capK : 0)), p = Math.min(0.9, (trapped ? MN().captureTrapped : MN().capture) * up);   /* 生擒：合戰用了軍略 ×3，研了科技（快進） ×1.5 */
    for (const n of H) { const lead = TK.D.FB[S.H[n].f] && TK.D.FB[S.H[n].f].lead === n && !trapped;
      if (!lead && rnd() < p) { S.H[n].cap = by; S.H[n].arm = null; for (const k in S.X) if (S.X[k].lord === n) { S.X[k].lord = ''; S.X[k].dl = ''; }   /* r3.825：被俘的城主卸任 */ S.P.push({ n, by }); if (TK.hBump) TK.hBump(); ev.push({ k: 'cap', n, by }); } else keep.push(n); }
    return keep; }

  /* ---------- 占領 ---------- */
  TK.takeSite = function (id, f, ev) { const S = TK.S, x = X(id), old = x.o, m = MN();
    x.o = f; x.q = null; x.qs = []; x.wd = [];
    const lt = TK.TV(f, 'loot'); if (lt && f) { S.F[f].res.gold += lt; S.F[f].res.food += lt; }   /* 劫掠 */
    const pl = TK.TV(f, 'plunder'); if (pl && f && old && S.F[old]) { const r = S.F[old].res; for (const k in r) { const v = Math.floor(r[k] * pl); r[k] -= v; S.F[f].res[k] += v; } }   /* 掠奪（屠剛） */
    if (old && f && old !== f && S.F[old] && S.F[f]) { const k0 = (x.city ? 0.3 : 0.1) / Math.max(1, TK.sitesOf(old).length), got = []; for (const r of TK.RES) { const v = Math.floor((S.F[old].res[r] || 0) * k0); if (v > 0) { S.F[old].res[r] -= v; S.F[f].res[r] = (S.F[f].res[r] || 0) + v; got.push(TK.RN[r] + ' +' + v); } } if (got.length && f === S.pf && S.F[f].capId) TK.log(S.F[f].capId, { k: 'big', n: '奪得倉庫　' + got.join('、') }); }   /* 攻下城＝奪走對方倉庫的一份（城 30%、據點 10%，除以對方據點數） */
    if (old && x.cap && f && S.F[old] && S.F[old].items && S.F[old].items.length) { S.F[f].items = (S.F[f].items || []).concat(S.F[old].items); S.F[old].items = []; }   /* 攻下主城：奪走對方倉庫的名物 */
    if (x.city) { x.dev.sec = Math.max(0, x.dev.sec + Math.round(m.capturedCity.sec * (1 - Math.min(1, TK.TV(f, 'newSec'))))); for (const k of ['agr', 'com', 'tec']) x.dev[k] = Math.round(x.dev[k] * m.capturedCity.dev); } x.lord = ''; x.dl = ''; x.prep = null;
    if (old && x.cap) { x.cap = 0; const cs = TK.citiesOf(old).sort((a, b) => X(b).pop - X(a).pop), nc = cs[0] || TK.sitesOf(old)[0];
      if (nc) { X(nc).cap = 1; S.F[old].capId = nc; const r = S.F[old].res; for (const k in r) r[k] = Math.floor(r[k] * (1 - m.capLoss)); ev.push({ k: 'move', f: old, to: nc }); } }
    for (const n in S.H) { const h = S.H[n]; if (h.at === id && h.f === old && !h.arm && !h.cap) { const to = nearestOwn(old, TK.D.S[id].r); if (to) h.at = to; } } };

  /* ---------- 每回合結算 ---------- */
  /* 結算套用（快進＝TK.fight 的結果；觀戰＝409 即時戰鬥算出的結果；兩者都已把損失扣在 tr 上） */
  /* 戰後研發效果：血宴（回收自己陣亡）、劫掠（收編敵方陣亡）、鬼宴（下一場加攻） */
  function spoils(f, tr, dOwn, dFoe) { if (!f) return; TK.addTr(tr, dOwn, TK.TV(f, 'recover')); TK.addTr(tr, dFoe, TK.TV(f, 'enlist')); }
  /* 戰利品（r3.818.2）：每擊敗一名敵將 金 200＋20×等級、糧 150＋15×等級；野戰打贏另搶敗方糧倉 3%（最多 2000） */
  function lootWin(f, loseH, lf, field, ev) { const S = TK.S; if (!f || !S.F[f]) return; let g = 0, fo = 0; for (const n of loseH || []) { const h = S.H[n], lv = (h && h.lv) || 1; g += 200 + 20 * lv; fo += 150 + 15 * lv; }
    if (field && lf && S.F[lf] && lf !== f) { const t = Math.min(2000, Math.floor(S.F[lf].res.food * 0.03)); if (t > 0) { S.F[lf].res.food -= t; fo += t; } }
    if (!g && !fo) return; S.F[f].res.gold += g; S.F[f].res.food += fo; if (f === S.pf && S.F[f].capId) TK.log(S.F[f].capId, { k: 'big', n: '戰利品　金 +' + g + '、糧 +' + fo }); }
  function feastSet(win, lose) { for (const f of [win, lose]) if (f && TK.S.F[f]) TK.S.F[f].feast = f === win && TK.TV(f, 'feast') ? 1 : 0; }
  /* 威風：打贏敵方 4／8／12 將以上，附近的敵方治安下降、守軍出現逃兵（不會倒戈；主城、城防 Lv3 以上只降治安） */
  TK.awe = function (w, l, r, n, ev) { const S = TK.S, C = MN().awe, D = TK.D; if (!w || !l || w === l || !S.F[w] || !S.F[l] || !S.F[l].alive) return; const lv = n >= C.n[2] ? 3 : n >= C.n[1] ? 2 : n >= C.n[0] ? 1 : 0; if (!lv) return;
    const n1 = [r].concat(D.R[r].adj), rs = lv === 1 ? [r] : lv === 2 ? n1 : [...new Set(n1.concat(...n1.map(q => D.R[q].adj)))], ids = []; let fl = 0, sc = 0;
    if (S.t >= (S.F[l].awT || 0)) { S.F[l].awT = S.t + C.gap; for (const q of rs) for (const id of D.RS[q] || []) { const x = X(id); if (x.o !== l) continue; let hit = 0;
      if (x.city) { const d = Math.min(x.dev.sec, C.sec[lv - 1]); if (d > 0) { x.dev.sec -= d; sc++; hit = 1; } }
      if (!x.cap && x.def.lv < C.defMin) { const a0 = TK.teams(x.tr); for (const k in x.tr) { const m = Math.min(x.tr[k], Math.round(x.tr[k] * C.flee[lv - 1])); x.tr[k] -= m; } TK.addTr(x.tr, {}); const d = a0 - TK.teams(x.tr); if (d > 0) { fl += d; hit = 1; } } if (hit) ids.push(id); } }
    for (const h of TK.heroesOf(w)) if (!TK.isLord(h)) S.H[h].loy = Math.min(TK.loyCap(h), S.H[h].loy + C.loy);   /* 大勝：忠誠 +3 */
    ev.push({ k: 'awe', a: w, b: l, r, lv, ids, fl, sc, sec: C.sec[lv - 1] }); };
  /* 打輸：軍資金被搶一半、押運的糧全被搶 */
  function robbed(L, wf, ev) { const F = TK.S.F[wf], g = Math.floor((L.g || 0) * LD().loot), fo = L.fo || 0; if (!g && !fo) return null; L.g = (L.g || 0) - g; L.fo = 0; if (F) { F.res.gold += g; F.res.food += fo; } return { g, fo }; }
  function applyField(A, B, r, amb, res, ev) { const nL = (res.win === 'A' ? B : A).H.length; const m = MN(), W = res.win === 'A' ? A : B, Lz = res.win === 'A' ? B : A, wf = W.f, lf0 = Lz.f;
    wound(res.dA, A.from, A.f, A.H); wound(res.dB, B.from, B.f, B.H); if (TK.battleXp) TK.battleXp((res.win === 'A' ? A : B).H, (res.win === 'A' ? B : A).H, ev);
    spoils(W.f, W.tr, res.win === 'A' ? res.dA : res.dB, res.win === 'A' ? res.dB : res.dA); feastSet(W.f, Lz.f); lootWin(W.f, Lz.H, Lz.f, 1, ev);
    const back = nearestOwn(Lz.f, r); res.capK = TK.mvH(W.H, 'captK'); Lz.H = captureHeroes(Lz.H, W.f, !back, ev, res);
    ev.push({ k: 'field', r, a: A.f, b: B.f, win: W.f, amb: !!amb, ta: TK.teams(A.tr), tb: TK.teams(B.tr), rob: robbed(Lz, W.f, ev) });
    syncU(W); goBack(Lz, back, m.retreatLoss * Math.max(0, 1 - TK.mvH(Lz.H, 'retreatCut')), 1);   /* 斷後、仁王立 */ if (!TK.teams(W.tr)) disband(W, nearestOwn(W.f, r), 0); TK.awe(wf, lf0, r, nL, ev); }
  function applySiege(a, D, res, ev) { const S = TK.S, m = MN(), x = X(a.tgt), old = x.o, r0 = TK.D.S[a.tgt].r, nL = (res.win === 'A' ? D.H : a.H).length;
    if (old && x.cap && S.F[old] && (S.F[old].capHit || -99) < S.t - 9) { S.F[old].capHit = S.t; for (const h of TK.heroesOf(old)) if (!TK.isLord(h)) S.H[h].loy = Math.max(0, S.H[h].loy - 3); }   /* 主城被攻：忠誠 −3（9 回合內只算一次） */
    wound(res.dA, a.from, a.f, a.H); if (TK.battleXp) TK.battleXp(res.win === 'A' ? a.H : D.H, res.win === 'A' ? D.H : a.H, ev); feastSet(res.win === 'A' ? a.f : old, res.win === 'A' ? old : a.f);
    if (res.win === 'A') { const otherSite = nearestOwn(old, TK.D.S[a.tgt].r, a.tgt); spoils(a.f, a.tr, res.dA, res.dB); lootWin(a.f, D.H, old, 0, ev); res.capK = TK.mvH(a.H, 'captK');
      if (!old) TK.addTr(a.tr, res.dB, TK.TV(a.f, 'kourei'));   /* 降靈：收編野怪 */
      captureHeroes(D.H, a.f, !otherSite, ev, res).forEach(n => { if (otherSite) S.H[n].at = otherSite; });
      if (old && otherSite) TK.addTr(X(otherSite).tr, x.tr, 1 - m.retreatLoss);
      x.tr = {}; TK.takeSite(a.tgt, a.f, ev); ev.push({ k: 'siege', id: a.tgt, a: a.f, b: old, win: a.f, ta: TK.teams(a.tr) });
      disband(a, a.tgt, 0); if (a.dlc) dlTook(a, a.tgt); TK.awe(a.f, old, r0, nL, ev); }
    else { wound(res.dB, a.tgt, old, D.H); spoils(old, x.tr, res.dB, res.dA); lootWin(old, a.H, a.f, 0, ev); const back = nearestOwn(a.f, TK.D.S[a.tgt].r); res.capK = TK.mvH(D.H, 'captK'); a.H = captureHeroes(a.H, old, !back, ev, res);
      ev.push({ k: 'siege', id: a.tgt, a: a.f, b: old, win: old, ta: TK.teams(a.tr), back, from: a.from, rob: robbed(a, old, ev) }); goBack(a, back, m.retreatLoss * (S.A.some(q => q.mode === 'rel' && a.gp && q.fg === a.gp && TK.eta(q) <= 3) ? 0.3 : 1) * Math.max(0, 1 - TK.mvH(a.H, 'retreatCut')), 1); if (old) TK.awe(old, a.f, r0, nL, ev); } }
  const friend = (a, o) => !!(o && TK.peace && TK.peace(a.f, o)), goHome = (a, o, ev) => { const id = a.tgt; goBack(a, X(a.from).o === a.f ? a.from : nearestOwn(a.f, TK.D.S[id].r), 0, 0); ev.push({ k: 'aret', id, a: a.f, b: o }); };
  /* 擱著的仗打之前再看一次：城易主、關係變了、部隊沒了就不打。回傳 true＝這一仗取消 */
  TK.pendFix = function (p, ev) { const S = TK.S; if (!p || p.k === 'exp') return false; const off = () => { S.pend = S.pend.filter(q => q !== p); return true; };
    if (p.k === 'field') { const A = S.A.find(a => a.id === p.A), B = S.A.find(a => a.id === p.B); return !A || !B || (TK.peace && TK.peace(A.f, B.f)) ? off() : false; }
    const a = S.A.find(q => q.id === p.a), o = X(p.id).o; if (!a) return off(); if (o === a.f) { disband(a, p.id, 0); return off(); } if (friend(a, o)) { goHome(a, o, ev || []); return off(); } return false; };
  const mine = (...fs) => TK.defer && fs.includes(TK.S.pf);   // 跟玩家有關的仗先擱著，回合結束後讓玩家選觀戰或快進
  TK.warStep = function () { const S = TK.S, m = MN(), ev = []; S.pend = S.pend || [];
    const day = TK.day(), P5 = new Map(); supMove(ev); storeBack();
    /* 走一天：記下這一天經過的五個點，給接敵用 */
    for (const a of S.A.slice()) { a.t++; if (a.wt < 0) { a.hold = -a.wt * 10; delete a.wt; }   /* 舊存檔 */ TK.aRoute(a); if (a.hold > 0) { a.hold--; a.hd = day; continue; }
      const L = TK.aRoute(a), v = TK.aSpd(a), p = a.pos || 0, there = p >= L.tot - 0.01; if (!there) { const Q = []; for (let k = 1; k <= 5; k++) Q.push(at0(L, Math.min(L.tot, p + v * k / 5))); P5.set(a, Q); a.pos = Math.min(L.tot, p + v); a.i = at0(L, a.pos).i; } else { const q = at0(L, p); P5.set(a, [q, q, q, q, q]); }
      if (a.t > m.marchFree * 10) S.F[a.f].res.food = Math.max(0, S.F[a.f].res.food - TK.teams(a.tr) * m.marchExtra / 10); }
    /* 約好同一天到的（a.gp）：先到的等後到的（最多等 6 天） */
    for (const a of S.A) if (a.gp && TK.aThere(a) && a.hd !== day && (a.gw = (a.gw || 0) + 1) <= 6 && S.A.some(b => b !== a && b.gp === a.gp && b.tgt === a.tgt && !TK.aThere(b) && TK.eta(b) <= 6)) a.hd = day;
    /* 合攻（v5）：同一家、同一目標、同一天到的部隊合成一場（最多 joint 路） */
    { const by = {}; for (const a of S.A) if (a.mode === 'atk' && a.tgt && a.hd !== day && TK.aThere(a) && X(a.tgt).o !== a.f) (by[a.f + '>' + a.tgt] = by[a.f + '>' + a.tgt] || []).push(a);
      for (const k in by) { const bs = S.A.find(q => q.mode === 'bes' && q.f + '>' + q.tgt === k), L = (bs ? [bs] : []).concat(by[k].slice(0, MN().ai.joint || 3)), M0 = L[0]; if (bs) bs.mode = 'atk';   /* 正在圍城：新到的併進去，重新決定打不打 */ for (const a of L.slice(1)) { TK.addTr(M0.tr, a.tr); M0.H = M0.H.concat(a.H); M0.u = M0.u.concat(a.u); M0.pk = Math.max(M0.pk || 0, a.pk || 0); M0.g = (M0.g || 0) + (a.g || 0); M0.g0 = (M0.g0 || 0) + (a.g0 || 0); M0.jn = (M0.jn || 1) + 1; for (const n of a.H) if (S.H[n]) S.H[n].arm = M0.id; S.A.splice(S.A.indexOf(a), 1); } } }
    const held = new Set();
    /* 野戰：敵對的兩支部隊這一天在路上碰到（同一時刻相距 MEET 以內）；埋伏的守著整段路。潰退的不接戰 */
    const byR = {}; for (const [a, Q] of P5) { if (a.rt || !S.A.includes(a)) continue; for (const r of new Set(Q.map(q => q.r))) (byR[r] = byR[r] || []).push(a); }
    const SET = Z => Z.mode === 'amb' && TK.aThere(Z), ak = (Z, O) => (!SET(Z) ? 1 : Z.gd ? 1 + (m.guard || 0.15) : TK.TV(O.f, 'shiki') ? 1 : m.ambush);   /* 埋伏＝伏兵加成；守路＝陣地加成，不算伏兵 */
    const MEET = 90, AMB = 480, hit = (A, B, r) => { const a = P5.get(A), b = P5.get(B), am = A.mode === 'amb' && TK.aThere(A) || B.mode === 'amb' && TK.aThere(B); for (let k = 0; k < 5; k++) if (a[k].r === r && b[k].r === r && !a[k].sea === !b[k].sea && Math.hypot(a[k].x - b[k].x, a[k].y - b[k].y) <= (am ? AMB : MEET)) return true; return false; };
    for (const r in byR) { const L = byR[r]; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const A = L[i], B = L[j];
      if (A.f === B.f || !S.A.includes(A) || !S.A.includes(B) || A.rt || B.rt || held.has(A) || held.has(B) || (TK.peace && TK.peace(A.f, B.f)) || !hit(A, B, r)) continue;   /* 同盟、停戰：路上遇到不打 */
      const st9 = SET(A) ? A : SET(B) ? B : null, amb = st9 && !st9.gd ? st9 : null;
      if (mine(A.f, B.f)) { S.pend.push(Object.assign({ k: 'field', A: A.id, B: B.id, r, amb: amb ? amb.id : 0 }, st9 && st9.gd ? { gd: st9.id } : {})); held.add(A); held.add(B); continue; }
      const SA = { f: A.f, tr: A.tr, H: A.H, k: ak(A, B) * (1 + (A.pk || 0)) }, SB = { f: B.f, tr: B.tr, H: B.H, k: ak(B, A) * (1 + (B.pk || 0)) }; if (TK.REIN) TK.REIN.auto(SA, SB, (TK.D.RS[r] || [])[0]);
      const res = TK.fight(SA, SB);   /* 紙人替命：看穿伏兵 */
      applyField(A, B, r, amb, res, ev); } }
    // 抵達：攻城／埋伏
    for (const a of S.A.slice()) { if (!S.A.includes(a) || held.has(a) || a.hd === day || !TK.aThere(a)) continue;
      if (a.mode === 'mv') { if (X(a.tgt).o === a.f) { disband(a, a.tgt, 0); if (a.f === S.pf) ev.push({ k: 'arv', id: a.tgt, f: a.f, n: TK.teams(a.tr), h: a.H.slice(), bk: a.bk }); } else { const to = nearestOwn(a.f, TK.armyAt(a)); if (to) goBack(a, to, 0, a.rt); else disband(a, null, 0); } continue; }   /* 輸送隊、返回的部隊到了 */
      if (a.mode === 'amb') { if (--a.wait <= 0) goBack(a, X(a.from).o === a.f ? a.from : nearestOwn(a.f, TK.armyAt(a)), 0, 0); continue; }
      if (a.mode === 'fnt') { const o = X(a.tgt).o; a.wait--; if (a.wait <= 0 || !o || o === a.f || friend(a, o) || !S.A.some(q => q !== a && q.gp === a.fg && q.mode !== 'rel' && !q.rt)) goBack(a, X(a.from).o === a.f ? a.from : nearestOwn(a.f, TK.armyAt(a)), 0, 0); continue; }   /* 佯攻：待在對方據點外牽制；主攻打完就回 */
      if (a.mode === 'rel') { const o = X(a.tgt).o; if (o === a.f) { disband(a, a.tgt, 0); continue; } if (!S.A.some(q => q !== a && q.gp === a.fg && q.mode !== 'mv')) goBack(a, X(a.from).o === a.f ? a.from : nearestOwn(a.f, TK.armyAt(a)), 0, 0); continue; }   /* 接應：打下來就進城駐守；主攻敗了就掩護撤退、一起回去 */
      if (a.mode === 'bes') { besStep(a, ev); continue; }
      if (a.mode === 'sup') { if (a.ta) continue; if (X(a.tgt).o !== a.f) { goBack(a, home(a), 0, 0); continue; } const q = X(a.tgt).sup; if (q) q.n = Math.min(q.m * 2, Math.max(0, q.n) + a.dy); else S.F[a.f].res.food += a.fo; a.fo = 0; if (a.f === S.pf) ev.push({ k: 'supd', a: a.f, n: a.dy, id: a.tgt }); disband(a, a.tgt, 0); continue; }   /* 糧送到城裡，護送的兵留下 */
      if (a.mode === 'exp') { if (a.f !== S.pf || !TK.defer) goBack(a, X(a.from).o === a.f ? a.from : nearestOwn(a.f, TK.armyAt(a)), 0, 0); continue; }   /* 探索隊到了：等玩家開始（413） */
      const x = X(a.tgt); if (x.o === a.f) { disband(a, a.tgt, 0); continue; }
      if (friend(a, x.o)) { goHome(a, x.o, ev); continue; }   /* 目標已經是同盟、停戰的一方拿著：不打，帶兵回去 */
      if (aiBes(a)) { TK.besiege(a); if (x.o === S.pf) ev.push({ k: 'besd', id: a.tgt, b: a.f }); continue; }
      if (mine(a.f, x.o)) { S.pend.push({ k: 'siege', a: a.id, id: a.tgt }); held.add(a); continue; }
      const D = TK.siteSide(a.tgt), A0 = { f: a.f, tr: a.tr, H: a.H, k: 1 + (a.pk || 0) }; if (TK.REIN) TK.REIN.auto(A0, D, a.tgt); applySiege(a, D, TK.fight(A0, D), ev); }   /* 424：雙方援兵 */
    TK.fallCheck(ev); return ev; };
  /* 擱著的仗：TK.battleOf(p) 給畫面看雙方；TK.resolve(p, res) 套結果（res 省略＝快進） */
  TK.battleOf = function (p) { const S = TK.S, m = MN(); if (p.k === 'exp') return TK.EXP ? TK.EXP.battleOf(p) : null;   /* 422：探索、試煉 */
    if (p.k === 'field') { const A = S.A.find(a => a.id === p.A), B = S.A.find(a => a.id === p.B); if (!A || !B) return null;
      const gk = Z => (p.gd === Z.id ? 1 + (m.guard || 0.15) : 1); return { k: 'field', r: p.r, site: null, A: { f: A.f, tr: A.tr, H: A.H, u: A.u, k: gk(A) * (p.amb === A.id && !TK.TV(B.f, 'shiki') ? m.ambush : 1) * (1 + (A.pk || 0)), pk: A.pk || 0 }, B: { f: B.f, tr: B.tr, H: B.H, u: B.u, k: gk(B) * (p.amb === B.id && !TK.TV(A.f, 'shiki') ? m.ambush : 1) * (1 + (B.pk || 0)), pk: B.pk || 0 }, amb: p.amb === A.id && !TK.TV(B.f, 'shiki') ? 'A' : p.amb === B.id && !TK.TV(A.f, 'shiki') ? 'B' : '' }; }
    const a = S.A.find(q => q.id === p.a); if (!a) return null; const D = TK.siteSide(p.id);
    return { k: 'siege', r: TK.D.S[p.id].r, site: p.id, A: { f: a.f, tr: a.tr, H: a.H, u: a.u, k: 1 + (a.pk || 0), pk: a.pk || 0 }, B: D, amb: '' }; };
  TK.resolve = function (p, res) { const S = TK.S, ev = []; if (p.k === 'exp') return TK.EXP.resolve(p, res || { win: 'B', dA: {} }); if (!res && TK.pendFix(p, ev)) return ev; S.pend = S.pend.filter(q => q !== p); const b = TK.battleOf(p); if (!b) return ev;
    const live = !!res, ro = !res && TK.REIN ? TK.REIN.auto(b.A, b.B, b.site || (TK.D.RS[b.r] || [])[0]) : null;   /* 快進也算援兵 */
    const pa0 = TK.power(b.A, b.B), pb0 = TK.power(b.B, b.A), n0 = ev.length; res = res || TK.fight(b.A, b.B);
    if (TK.hrelAdd && res) { const W = res.win === 'A' ? b.A : res.win === 'B' ? b.B : null, L = W ? (W.H || (W.u || []).map(u => u.n) || []).filter(Boolean) : []; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) TK.hrelAdd(L[i], L[j], 3); }   /* 一起打贏：關係 +3 */
    if (p.k === 'field') applyField(S.A.find(a => a.id === p.A), S.A.find(a => a.id === p.B), p.r, p.amb, res, ev);
    else applySiege(S.A.find(a => a.id === p.a), b.B, res, ev);
    { const e = ev.slice(n0).find(q => q.k === 'siege' || q.k === 'field'); if (e) { e.lA = TK.teams(res.dA || {}); e.lB = TK.teams(res.dB || {}); e.rt = pb0 ? pa0 / pb0 : 9; e.live = live ? 1 : 0; if (res.why) e.why = res.why;   /* r3.825（S-17）：戰報細節——雙方損失、戰力比、援軍、敗因 */
      if (ro) { e.rA = ro.A.slice(); e.rB = ro.B.slice(); } if (b.k === 'siege' && b.B && b.B.def) e.def = b.B.def; } }
    TK.fallCheck(ev); if (TK.chron) for (const e of ev) TK.chron(e); return ev; };

  /* ---------- 滅亡、俘虜處置 ---------- */
  TK.fallCheck = function (ev) { const S = TK.S, all = Object.keys(S.X);
    for (const f in S.F) { const s = S.F[f]; if (!s.alive) continue;
      if (!TK.sitesOf(f).length) { s.alive = 0; ev.push({ k: 'fall', f });
        S.A.filter(a => a.f === f).forEach(a => disband(a, null, 0));
        for (const n in S.H) { const h = S.H[n]; if (h.f === f) { h.f = ''; h.arm = null; h.cap = null; h.at = all[Math.floor(rnd() * all.length)]; } }
        S.P = S.P.filter(p => { if (p.by === f) { const h = S.H[p.n]; h.cap = null;   /* r3.826：關人的勢力滅亡＝俘虜放回自家最近的據點；自家也沒了＝在野 */
          if (h.f && h.f !== f && S.F[h.f]) { const to = TK.D.S[h.at] ? nearestOwn(h.f, TK.D.S[h.at].r) : TK.sitesOf(h.f)[0]; if (to) h.at = to; else { h.f = ''; h.arm = null; } } return false; } return true; }); }
      else if (!X(s.capId) || X(s.capId).o !== f) { const nc = TK.citiesOf(f)[0] || TK.sitesOf(f)[0]; X(nc).cap = 1; s.capId = nc; } } };
  TK.judge = function (n, act) { const S = TK.S, p = S.P.find(q => q.n === n); if (!p) return '找不到俘虜'; const h = S.H[n];
    if (act === 'hire' && TK.capHire) { const r = TK.capHire(p.by, n); if (r !== true) return r; }   /* 登用成功率（412）：失敗留著 */
    S.P = S.P.filter(q => q !== p); h.cap = null;
    if (act === 'hire') { h.f = p.by; h.at = S.F[p.by].capId; h.loy = 50; h.low = 0; }
    else if (act === 'kill') { h.f = ''; h.dead = 1; h.at = ''; }
    else { h.at = h.f && S.F[h.f] && S.F[h.f].alive ? S.F[h.f].capId : h.at; }
    if (TK.hBump) TK.hBump(); return true; };
  TK.aiJudge = function () { for (const p of TK.S.P.slice()) if (p.by !== TK.S.pf) { if (rnd() >= 0.4 || TK.judge(p.n, 'hire') !== true) TK.judge(p.n, 'free'); } };

  /* ---------- AI 軍事 ---------- */
  const MIX = { war: ['musha', 'yari', 'teppo'], plot: ['nin', 'yumi', 'yari'], calm: ['yari', 'tate', 'yumi'], guard: ['tate', 'yumi', 'yari'] };
  TK.hegemon = () => { const S = TK.S, c = S._hg && S._hg.t === S.t ? S._hg : null; if (c) return c.f; const n = Object.keys(S.X).length, L = {}; for (const id in S.X) if (S.X[id].o) L[S.X[id].o] = (L[S.X[id].o] || 0) + 1; let f = null; for (const k in L) if (L[k] > n * (MN().ai.hegemon || 0.25) && (!f || L[k] > L[f])) f = k; S._hg = { t: S.t, f }; return f; };   /* 領地超過 25% 的勢力 */
  const DB = k => { if (TK._aiDbg) TK._aiDbg[k] = (TK._aiDbg[k] || 0) + 1; };   /* 模擬用：記錄沒出兵的原因 */
  const dist = (a, b) => TK.hops(a, b);
  const pick = (tr, n) => { const o = {}; let left = n; for (const k of Object.keys(tr).sort((a, b) => tr[b] - tr[a])) { const v = Math.min(tr[k], left); if (v > 0) { o[k] = v; left -= v; } if (!left) break; } return o; };
  TK.aiWar = function (f) { const S = TK.S, m = MN(), P = TK.D.FB[f].pers, s = S.F[f], ai = m.ai, D = TK.D;
    const rv = TK.reserve(f), B = TK.budget(f); if ((B.g < 0 && s.res.gold < rv.gold) || (B.f < 0 && s.res.food < rv.food)) aiCut(f, B);   /* 赤字又沒存糧：裁兵 */
    if (s.cmd > 1) { const ct = TK.citiesOf(f).find(id => TK.heiei(X(id))), h = TK.freeHeroes(f).sort((a, b) => TK.hs(b)[0] - TK.hs(a)[0])[0];   /* 訓練 */
      if (ct && h) { const k = MIX[P].slice().sort((a, b) => s.lv[a] - s.lv[b])[0]; TK.train(f, ct, k, h); } }
    /* 遠征的部隊快斷糧：從最近的據點送糧 */
    for (const a of S.A.slice()) if (a.f === f && a.mode === 'atk' && a.fd != null && a.fd < TK.eta(a) + 10 && !TK.supplied(a) && !S.A.some(q => q.ta === a.id)) { const src = nearestOwn(f, TK.armyAt(a)); if (src && TK.teams(X(src).tr) > 12) TK.supply(f, src, { a: a.id }, 60, 4); }
    try { aiDefend(f); } catch (e) { console.warn('tk aiDefend', e); }   /* r3.825：敵軍來襲先救援 */
    const room = id => Math.max(0, TK.garCap(X(id)) - TK.teams(X(id).tr));
    /* 補強：城裡多的兵調到同區／相鄰區兵少的據點 */
    for (const id of TK.citiesOf(f)) { const x = X(id), r0 = D.S[id].r; let spare = TK.teams(x.tr) - ai.cityTeams; if (spare <= 0) continue;
      for (const r of [r0].concat(D.R[r0].adj)) for (const to of D.RS[r]) { const y = X(to); if (y.o !== f || y.city || spare <= 0) continue; const n = Math.min(ai.siteMin - TK.teams(y.tr), spare); if (n > 0 && TK.transfer(f, id, to, pick(x.tr, n)) === true) spare -= n; } }
    /* 後方的兵往前線調（每 3 回合一次）：同區、相鄰區都沒有敵方據點＝後方 */
    if (S.t % 3 === f.length % 3) { const own = TK.sitesOf(f), enemyR = new Set(Object.keys(S.X).filter(id => S.X[id].o && S.X[id].o !== f && !(TK.peace && TK.peace(f, S.X[id].o))).map(id => D.S[id].r)), front = r => enemyR.has(r) || D.R[r].adj.some(q => enemyR.has(q));
      for (const from of own) { const x = X(from), r0 = D.S[from].r; if (front(r0)) continue; const sp = TK.teams(x.tr) - (x.city ? Math.round(ai.cityTeams * 0.5) : ai.siteMin); if (sp < 10) continue;
        const to = own.filter(id => id !== from && room(id) > 5 && (front(D.S[id].r) || (X(id).city && !x.city)) && (D.S[id].r === r0 || D.R[r0].adj.includes(D.S[id].r))).sort((a, b) => front(D.S[b].r) - front(D.S[a].r) || X(b).city - X(a).city)[0]; if (to) TK.transfer(f, from, to, pick(x.tr, Math.min(sp, room(to)))); } }
    planWar(f); };
  /* 出兵（v5）：發展期不主動打別家（被打可以反擊，下半年起可以拿無主據點）→ 全軍兵力到上限的幾成 → 相鄰、打得贏、價值高的目標 → 最多 3 路同一回合到 */
  const val = x => (x.cap ? 5 : x.city ? 3 : 1);
  function planWar(f) { const S = TK.S, D = TK.D, m = MN(), ai = m.ai, P = D.FB[f].pers, s = S.F[f], own = TK.sitesOf(f), grow = TK.aiGrow(f), hb = s.hitBy || {}; if (s.cmd <= 0) return DB('noCmd'); if (S.t - (s.wr == null ? -99 : s.wr) < ((ai.rest || {})[P] || 0)) return DB('rest');   /* 打完一仗休整幾回合（依性格） */
    const act = new Set(S.A.filter(a => a.f === f && a.mode === 'atk').map(a => a.tgt)); if (act.size >= (TK.citiesOf(f).length >= ai.foes2 ? 2 : 1)) return DB('busy');
    const early = S.t < ai.lockYr * TK.D.N.turnsPerYear, retal = o => S.t - (hb[o] == null ? -99 : hb[o]) <= ai.retal;
    const lock = o => early && P === 'war' && Object.keys(S.F).some(g => g !== f && S.F[g].alive && D.FB[g].pers === 'war' && S.F[g].lk && S.F[g].lk.o === o && S.t - S.F[g].lk.t < 18);
    const okT = id => { const o = X(id).o; if (o === f || act.has(id)) return false; if (!o) return S.t >= ai.wildT; if (TK.peace && TK.peace(f, o)) return false; if (retal(o)) return true; return !grow && !lock(o); };
    const ownR = new Set(own.map(id => D.S[id].r)), rr = new Set(); for (const r of ownR) for (const t of [r].concat(D.R[r].adj)) rr.add(t); let C = [...rr].flatMap(r => D.RS[r]).filter(okT);
    if (!C.some(id => X(id).o)) for (const r of ownR) if (TK.hasPort(r)) for (const t of D.R[r].sea || []) C = C.concat(D.RS[t].filter(id => okT(id) && !C.includes(id)));   /* 陸路沒有對手：走航路 */
    if (!C.length) { if (!grow) s.idle = (s.idle || 0) + 1; return DB('noTgt'); } s.idle = 0;   /* 沒目標的回合數（417 用來決定毀約） */
    const lv = TK.armyTot(f) / Math.max(1, TK.levyTot(f)), full = lv >= ai.full[P]; if (!full) C = C.filter(id => X(id).o && retal(X(id).o)); if (!C.length) return DB('notFull');
    const hs = TK.freeHeroes(f).sort((a, b) => TK.hs(b)[0] - TK.hs(a)[0]); if (!hs.length) return DB('noHero'); const hg = TK.hegemon();
    const dpOf = id => { const sd = TK.siteSide(id), n = TK.teams(sd.tr), rn = X(id).o && TK.REIN ? TK.REIN.cands(X(id).o, id, false, []).slice(0, 2).reduce((a, q) => a + q.n, 0) : 0; return TK.power(sd) * fakeK(X(id).o, id) * (1 + 0.8 * rn / Math.max(1, n)); };   /* 守方的援兵也算進去 */
    const L = C.map(id => { const x = X(id), dp = dpOf(id); return { id, dp, sc: val(x) * (x.o && x.o === hg ? 1 / ai.hegemonK : 1) * (x.o && retal(x.o) ? 1.5 : 1) / (dp + 3000) }; }).sort((a, b) => b.sc - a.sc).slice(0, 8);
    for (const q of L) { const M = muster(f, q, own, hs); if (!M || M.pw < ai.ratio[P] * q.dp) { DB('weak'); continue; } if (go(f, q.id, M)) { DB('go'); if (X(q.id).o) { s.lk = { o: X(q.id).o, t: S.t }; s.wr = S.t; } return; } DB('food'); } }
  /* 湊兵：目標 2 區（城 3 區）內的據點各出一隊，最多 joint 路；每個據點留 keep 成 */
  function muster(f, q, own, hs) { const S = TK.S, m = MN(), ai = m.ai, P = TK.D.FB[f].pers, r1 = TK.D.S[q.id].r, city = X(q.id).city, mg = TK.maxGen(q.id), need = ai.ratio[P] * q.dp;
    const src = own.map(id => ({ id, d: dist(TK.D.S[id].r, r1), n: Math.floor(TK.teams(X(id).tr) * (1 - ai.keep[P])) - (X(id).city ? 0 : 4) })).filter(z => z.d <= (city ? 3 : 2) && z.n >= 5).sort((a, b) => b.n - a.n), arm = [], tr = {}, H = []; let pw = 0, hi = 0;
    const re = TK.REIN ? TK.REIN.expect(f, q.id) : 0;
    for (const z of src) { if (arm.length >= Math.min(ai.joint, S.F[f].cmd)) break; const u = [], pool = Object.assign({}, X(z.id).tr); let left = z.n;
      for (let i = 0; i < mg && hi < hs.length && left > 0; i++) { const k = Object.keys(pool).sort((a, b) => pool[b] - pool[a])[0]; if (!k || !pool[k]) break; const c = Math.min(TK.leadTeams(hs[hi]), pool[k], left); u.push({ n: hs[hi++], k, c }); pool[k] -= c; left -= c; }
      if (!u.length) break; arm.push({ from: z.id, d: z.d, u }); TK.addTr(tr, TK.unitsTr(u)); u.forEach(w => H.push(w.n)); pw = TK.power({ f, tr, H }) * (1 + 0.5 * re / Math.max(1, TK.teams(tr))); if (pw >= need * 1.05) break; }
    return arm.length ? { arm, pw, n: TK.teams(tr) } : null; }
  const aiGold = (f, tgt) => { const g = TK.S.F[f].res.gold - TK.reserve(f).gold, x = X(tgt), pl = x.o === TK.S.pf; return x.city || pl ? Math.max(0, Math.min(2000, Math.floor((pl ? TK.S.F[f].res.gold * 0.4 : g * 0.4) / 500) * 500)) : 0; };   /* 電腦攻城也帶軍資金 */
  function go(f, tgt, M) { const S = TK.S, s = S.F[f], m = MN(), fd = M.arm.reduce((a, q) => a + TK.marchCost(TK.unitsTr(q.u)), 0); if (s.res.food < fd + M.n * m.upkeep * m.ration.base + TK.reserve(f).food) return 0;   /* 糧要夠 12 回合 */
    const out = []; for (const q of M.arm) { const a = TK.march(f, q.from, tgt, q.u, 'atk', null, 0, { fk: TK.tripD(f, q.from, tgt, 30) > 50 ? 1.5 : 1, g: out.length ? 0 : aiGold(f, tgt) }); if (a && typeof a === 'object') out.push(a); } if (!out.length) return 0;
    if (out.length > 1) { const mx = Math.max(...out.map(a => TK.eta(a))); for (const a of out) { a.hold = Math.max(0, mx - TK.eta(a)); a.gp = out[0].id; } }   /* 近的晚出發，同一天到 */
    const WL = (TK.D.N.warItem || {}).list || {}, inv = s.wi = s.wi || {}, ks = Object.keys(WL); for (let i = 0; i < 2 && ks.length; i++) { const k = ks[Math.floor(Math.random() * ks.length)]; if (!(inv[k] > 0) && s.res.gold > 6000 + WL[k].p) { s.res.gold -= WL[k].p; inv[k] = 1; } } out[0].wi = ks.filter(k => inv[k] > 0).slice(0, 2);   /* 錢夠就買道具帶上 */
    return 1; }
  /* 裁兵：從後方（相鄰區沒有敵人）兵多的據點裁，先裁餉高的兵種 */
  function aiCut(f, B) { const m = MN(), P = m.pay || {}, pe = m.payEvery || 3, ai = m.ai, S = TK.S;
    let need = Math.ceil(Math.max(B.g < 0 ? -B.g / ((P.yari || 3) / pe) : 0, B.f < 0 ? -B.f / m.upkeep : 0) * 1.2); if (need <= 0) return;
    const hostile = r => (TK.D.RS[r] || []).some(id => { const o = X(id).o; return o && o !== f && !(TK.peace && TK.peace(f, o)); });
    const back = TK.sitesOf(f).filter(id => { const r = TK.D.S[id].r; return !hostile(r) && !TK.D.R[r].adj.some(hostile); }).sort((a, b) => TK.teams(X(b).tr) - TK.teams(X(a).tr));
    for (const id of back) { if (need <= 0) break; const x = X(id); let spare = TK.teams(x.tr) - (x.city ? ai.cityTeams / 2 : ai.siteMin); if (spare <= 0) continue;
      for (const k of Object.keys(x.tr).sort((a, b) => (P[b] || 4) - (P[a] || 4))) { const v = Math.min(x.tr[k], spare, need); if (v <= 0) continue; x.tr[k] -= v; spare -= v; need -= v; }
      TK.addTr(x.tr, {}); } }
  /* ---------- 委任出兵（玩家的分城）----------
   * x.od＝{ k: 'hold' 守住｜'aid' 支援主公｜'fac' 攻打勢力｜'reg' 往某區, t 勢力或區, keep 城裡留幾隊, give 打下的城歸他管, ask 出兵前先請示 }
   * 一座城管同區、相鄰區（那一區沒有我方的城）的據點；部隊 a.dlc＝哪座城派的 */
  const odOf = x => x.od || { k: 'hold' }, dlRat = n => ({ 好戰: 1.3, 豪爽: 1.4, 高傲: 1.5, 狡猾: 1.5, 陰沉: 1.6, 沉穩: 1.6, 溫和: 1.8, 膽小: 2 }[TK.htype ? TK.htype(n) : '沉穩'] || 1.6);   /* 城主的性格決定多有把握才出兵 */
  TK.dlOn = x => !!(x && x.city && !x.cap && x.lord && (x.dl || odOf(x).k !== 'hold'));
  TK.dlGroup = function (f, id) { const D = TK.D, r0 = D.S[id].r, C = TK.citiesOf(f).filter(c => c === id || TK.dlOn(X(c))).sort(), R2 = new Set(); if (C.filter(c => D.S[c].r === r0)[0] === id) R2.add(r0); for (const r of D.R[r0].adj || []) if (!(D.RS[r] || []).some(q => X(q).o === f && X(q).city) && C.filter(c => (D.R[D.S[c].r].adj || []).includes(r))[0] === id) R2.add(r); return TK.sitesOf(f).filter(q => q === id || (!X(q).city && R2.has(D.S[q].r))); };
  const dlSpare = (id, q) => Math.max(0, TK.teams(X(q).tr) - (q === id ? (odOf(X(id)).keep === undefined ? 10 : odOf(X(id)).keep) : 5)), snm = id => (TK.MAP ? TK.MAP.siteName(id) : id);
  /* 附近的據點受威脅：從這座城和附近調兵 */
  TK.dlDef = function (f, id) { const G = TK.dlGroup(f, id), th = {}, out = []; for (const a of TK.threats(f)) if (G.includes(a.tgt) && TK.eta(a) <= 30) th[a.tgt] = (th[a.tgt] || 0) + TK.teams(a.tr);
    for (const t in th) { const need = Math.ceil(th[t] * 1.1) - TK.teams(X(t).tr) - TK.coming(t); let got = 0; if (need <= 0) continue; for (const q of G.filter(z => z !== t && !th[z]).sort((a, b) => dlSpare(id, b) - dlSpare(id, a))) { if (got >= need) break; const n = Math.min(dlSpare(id, q), need - got, Math.max(0, TK.garCap(X(t)) - TK.teams(X(t).tr))); if (n > 0 && TK.tripD(f, q, t, n) <= 30 && TK.transfer(f, q, t, TK.takeTr(X(q).tr, n)) === true) got += n; } if (got) out.push('調 ' + got + ' 隊守' + snm(t)); } return out; };
  const dlHeroes = (f, id) => { const S = TK.S; return TK.freeHeroes(f).filter(n => { const h = S.H[n]; return h.at === id && !TK.isLord(n) && !h.learn && !(h.away > S.t) && !(h.hurt > S.t) && !Object.keys(S.X).some(q => q !== id && S.X[q].lord === n); }).sort((a, b) => TK.hs(b)[0] - TK.hs(a)[0]); };
  /* 編隊：城裡加附近據點多的兵，照武將能帶的數量分 */
  function dlMuster(f, id, tgt, max) { const G = TK.dlGroup(f, id), pool = {}, u = []; let tot = 0; for (const q of G) { const n = q === id || TK.linked(f, id).includes(q) ? dlSpare(id, q) : 0; if (n > 0) { TK.addTr(pool, TK.takeTr(X(q).tr, n)); tot += n; } } let left = Math.min(tot, max || 1e9);
    for (const n of dlHeroes(f, id).slice(0, TK.maxGen(tgt))) { const k = Object.keys(pool).sort((a, b) => pool[b] - pool[a])[0]; if (!k || !pool[k] || left <= 0) break; const c = Math.min(TK.leadTeams(n), pool[k], left); u.push({ n, k, c }); pool[k] -= c; left -= c; } return u; }
  const dlFood = (f, tr) => { const m = MN(), r = S0().F[f].res.food - TK.marchCost(tr) - TK.teams(tr) * m.upkeep * m.ration.base; return r > (TK.reserve ? TK.reserve(f).food : 0); }, S0 = () => TK.S;
  const dlDp = id => { const sd = TK.siteSide(id), n = TK.teams(sd.tr), rn = X(id).o && TK.REIN ? TK.REIN.cands(X(id).o, id, false, []).slice(0, 2).reduce((a, q) => a + q.n, 0) : 0; return TK.power(sd) * (1 + 0.8 * rn / Math.max(1, n)); };
  /* 目標清單：攻打勢力＝那一家、離這座城 3 區內；往某區＝沿路第一個有對手的區 */
  TK.dlTargets = function (f, id) { const D = TK.D, od = odOf(X(id)), r0 = D.S[id].r, no = TK.S.gsNo || {}, ok = q => { const o = X(q).o; return o !== f && !(o && TK.peace && TK.peace(f, o)) && !(no['dlgo:' + q + ':'] > TK.S.t); };
    if (od.k === 'fac') return Object.keys(TK.S.X).filter(q => X(q).o === od.t && ok(q) && dist(r0, D.S[q].r) <= 3);
    if (od.k === 'reg') { const p = TK.path(r0, od.t) || [r0]; for (const r of p) { const L = (D.RS[r] || []).filter(ok); if (L.length) return L; } } return []; };
  TK.dlPick = function (f, id) { const lord = X(id).lord, L = TK.dlTargets(f, id).map(q => { const dp = dlDp(q); return { id: q, dp, sc: val(X(q)) / (dp + 3000) / (1 + dist(TK.D.S[id].r, TK.D.S[q].r) * 0.5) }; }).sort((a, b) => b.sc - a.sc).slice(0, 8); if (!L.length) return { why: '附近沒有能打的據點' }; if (!dlHeroes(f, id).length) return { why: '城裡沒有能出陣的武將' }; let best = null;
    for (const q of L) { const u = dlMuster(f, id, q.id), tr = TK.unitsTr(u), n = TK.teams(tr); if (!n) return { why: '兵不夠，城裡只留守軍' }; const r = TK.power({ f, tr, H: u.map(e => e.n) }) / Math.max(1, q.dp); if (r >= dlRat(lord)) { if (!dlFood(f, tr)) return { why: '兵糧不夠出征' }; return { tgt: q.id, n, r }; } if (!best || r > best.r) best = { id: q.id, r, n }; }
    return { why: snm(best.id) + '打不下來，戰力只有 ' + best.r.toFixed(1) + ' 倍' }; };
  TK.dlGo = function (f, id, tgt, max, wt) { const u = dlMuster(f, id, tgt, max); if (!u.length) return '沒有兵可以出'; const tr = TK.unitsTr(u), x = X(id); let gd = 0; for (const q of TK.dlGroup(f, id)) { if (q === id) continue; const need = {}; let n = dlSpare(id, q); for (const k in tr) { const v = Math.min(tr[k] - (x.tr[k] || 0), X(q).tr[k] || 0, n); if (v > 0) { need[k] = v; n -= v; } } if (TK.teams(need) && TK.transfer(f, q, id, need, 1) === true) gd = Math.max(gd, TK.tripD(f, q, id, TK.teams(need))); }
    for (const e of u) { const v = Math.min(e.c, x.tr[e.k] || 0); e.c = v; } const U2 = u.filter(e => e.c > 0), left = Object.assign({}, x.tr); for (const e of U2) { e.c = Math.min(e.c, left[e.k] || 0); left[e.k] -= e.c; } const a = TK.march(f, id, tgt, U2.filter(e => e.c > 0), 'atk', null, 1); if (!a || typeof a !== 'object') return a || '無法出兵'; a.dlc = id; a.hold = Math.max(gd, wt || 0);   /* 等附近據點的兵到齊才出發 */ if (X(id).lord && S0().H[X(id).lord]) X(id).dlw = S0().t + ({ 好戰: 5, 豪爽: 6, 高傲: 7, 狡猾: 7, 膽小: 12, 溫和: 10 }[TK.htype ? TK.htype(X(id).lord) : ''] || 8); return a; };
  /* 回傳 [1, 做了什麼]、或不出兵的原因（字串）、或空字串 */
  TK.dlWar = function (f, id) { const S = TK.S, x = X(id), od = odOf(x); if (od.k === 'hold') return ''; if (S.A.some(a => a.dlc === id)) return '部隊出征中'; const Q = S.dlq || (S.dlq = {}); delete Q[id];
    if (od.k === 'fac' && (!S.F[od.t] || !S.F[od.t].alive)) { dlEnd(id, (TK.D.FB[od.t] || {}).n + '已經滅亡'); return ''; } if (od.k === 'fac' && TK.peace && TK.peace(f, od.t)) return '跟' + TK.D.FB[od.t].n + (TK.allied(f, od.t) ? '同盟中' : '停戰中');
    if (od.k === 'aid') { const a = S.A.filter(q => q.f === f && q.mode === 'atk' && q.tgt && !q.dlc && !(q.aid || []).includes(id) && dist(TK.D.S[id].r, TK.D.S[q.tgt].r) <= 3)[0]; if (!a) return '等主公出兵'; const te = TK.eta(a), my = TK.tripD(f, id, a.tgt, 40); if (my > te + 5) return '趕不上' + snm(a.tgt) + '的部隊'; const r = TK.dlGo(f, id, a.tgt, null, 0); if (typeof r !== 'object') return r; (a.aid = a.aid || []).push(id); r.hold = Math.max(r.hold || 0, te - (TK.eta(r) - (r.hold || 0))); if (!a.gp) a.gp = a.id; r.gp = a.gp; return [1, '派 ' + TK.teams(r.tr) + ' 隊支援攻打' + snm(a.tgt)]; }
    if (od.k === 'reg' && !TK.dlTargets(f, id).length && !(TK.path(TK.D.S[id].r, od.t) || []).some(r => (TK.D.RS[r] || []).some(q => X(q).o !== f && !(X(q).o && TK.peace(f, X(q).o))))) { dlEnd(id, '往' + TK.D.R[od.t].n + '沿路都是自己人了'); return ''; }
    if ((x.dlw || 0) > S.t) return '部隊休整中'; const q = TK.dlPick(f, id); if (!q.tgt) return q.why; if (od.ask) { Q[id] = { t: S.t, tgt: q.tgt, n: q.n, r: q.r }; return '等主公准許攻打' + snm(q.tgt); }
    const a = TK.dlGo(f, id, q.tgt); return typeof a === 'object' ? [1, '出兵 ' + TK.teams(a.tr) + ' 隊攻打' + snm(q.tgt)] : a; };
  /* 方針做完了（那一家滅亡、沿路都打下來）：改回守住，請主公另下方針（434 具申） */
  function dlEnd(id, txt) { const S = TK.S, x = X(id); x.od = Object.assign({}, x.od, { k: 'hold', t: null }); (S.dlN = S.dlN || []).push({ id, txt, t: S.t }); if (S.dlN.length > 6) S.dlN.shift(); }
  /* 打下來之後：留守軍，其他人回城；歸他管的話，新城由同行的武將當城主、照同一個方針 */
  function dlTook(a, tgt) { const S = TK.S, x = X(tgt), c = a.dlc, y = X(c); if (!y || y.o !== a.f || x.o !== a.f) return; const stay = x.city ? 20 : 8, n = TK.teams(x.tr) - stay, od = odOf(y); if (n > 0 && a.f === TK.S.pf) { const L = TK.linked(a.f, tgt).includes(c); if (L) TK.transfer(a.f, tgt, c, TK.takeTr(x.tr, n)); } let nl = null; if (od.give && x.city) { nl = a.H.filter(q => S.H[q] && !S.H[q].cap && q !== y.lord && !TK.isLord(q))[0] || null; if (nl) { S.H[nl].at = tgt; TK.setLord(a.f, tgt, nl); x.dl = y.dl; x.od = Object.assign({}, od); } } for (const q of a.H) if (q !== nl && S.H[q] && !S.H[q].cap && !S.H[q].mv && S.H[q].at !== c) { S.H[q].mv = { to: c, dd: TK.day() + TK.moveEta(S.H[q].at, c), d0: TK.day(), from: S.H[q].at }; S.H[q].busy = 1; } (y.dlL = y.dlL || []).push([S.t, '攻下' + snm(tgt) + (nl ? '，' + nl + ' 留任城主' : '')]); }

  /* r3.825：電腦守城——偵測朝自己據點來的敵軍（30 天內到），從同區／相鄰區的據點調兵支援（留守：城 10 隊、據點 5 隊）；
     救不了的小據點：兵撤到最近的己方城，不白白送掉 */
  function aiDefend(f) { const S = TK.S, RC = Object.assign({ keepCity: 10, keepSite: 5 }, (TK.D.N.mil || {}).rein || {}), dbg = DB;
    const inc = {}; for (const a of TK.threats(f)) { if (TK.eta(a) > 30) continue; inc[a.tgt] = (inc[a.tgt] || 0) + TK.teams(a.tr); }
    for (const id in inc) { const x = X(id), r0 = TK.D.S[id].r, need = Math.ceil(inc[id] * 1.1) - TK.teams(x.tr) - TK.coming(id); dbg('threat'); if (need <= 0) { dbg('defOk'); continue; }
      let got = 0; const src = []; for (const r of [r0].concat(TK.D.R[r0].adj)) for (const sid of TK.D.RS[r] || []) { const y = X(sid); if (sid === id || !y || y.o !== f || inc[sid]) continue; const spare = TK.teams(y.tr) - (y.city ? RC.keepCity : RC.keepSite); if (spare > 0) src.push([sid, spare]); }
      src.sort((a, b) => b[1] - a[1]); for (const [sid, spare] of src) { if (got >= need) break; const y = X(sid), n = Math.min(spare, need - got), tr = {}; let left = n;
        for (const k of Object.keys(y.tr).sort((a, b) => y.tr[b] - y.tr[a])) { const v = Math.min(y.tr[k], left); if (v > 0) { tr[k] = v; left -= v; } if (!left) break; }
        if (TK.transfer(f, sid, id, tr) === true) got += n; }
      if (got >= need) { dbg('defSent'); continue; }
      if (!x.city && TK.teams(x.tr) + got < inc[id] * 0.6) { const to = nearestOwn(f, r0, id); if (to && X(to).city && TK.transfer(f, id, to, Object.assign({}, x.tr)) === true) { dbg('defRetreat'); continue; } }   /* 救不了：撤離 */
      dbg(got ? 'defPart' : 'defNone'); } }
})();
