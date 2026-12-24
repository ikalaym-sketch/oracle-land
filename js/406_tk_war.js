/* ==========================================================================
 * 檔案    : js/406_tk_war.js
 * 版本    : r3.839.0  (2026-12-25)　天下爭霸：合戰高潮（突入、擊破、總攻、潰逃）與電腦指揮、士氣與城牆調整、戰前戰術；玩測報告修正；浪人來訪、具申提案人輪替；探索戰報、盟約到期、委任保留金；本丸升級鷹架
 * 舊版    : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
 * 舊版    : r3.826.0  (2026-12-22)　天下爭霸：招式卡與卡面、召喚與隱藏奧義（秘傳試煉）、武將技能分頁、探索用據點自己的地圖與妖怪；電腦後期出兵、買賣；宿場吸引浪人；後期結算與清單畫面加速
 * 舊版    : r3.825.0  (2026-12-21)　天下合戰：拿掉劇情模式介面、城門不變形、補兵輪替修正、雙方援兵、電腦守城與徵兵、戰報細節、調任武將、介面修正
 * 舊版    : r3.819.0  (2026-12-21)　天下爭霸：經濟新模型、17×17 城內與地形帶、自動小路與大路、組合町 30 種與 2×2 地標、測試頁、電腦治安與開發；r3.825 Playtest_1 修正（存讀檔工程、零回收率、外交先查後付、城主補任、窄畫面排版、合戰器具指令等）
 * 舊版    : r3.818.2  (2026-12-21)　戰利品（敵將資源、搶糧、奪倉、地形獎勵、試煉特性 3 選 1、帶回合戰道具與兵糧）、修練所專屬圖；r3.819：經濟新模型（商業／農業點數、城主政治、固定產出、區域加成）、17×17 城內格子與地形帶、自動小路與大路、組合町 30 種與 2×2 地標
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
  TK.leadTeams = hn => { const L = TK.hs(hn)[0]; return MN().leadTeams.find(q => L >= q[0])[1] + (TK.leadAdd ? TK.leadAdd(hn) : 0); };   /* 天狗兵法 */
  TK.hasPort = r => TK.D.RS[r].some(id => TK.D.S[id].port);
  TK.path = (r0, r1) => { const v = TK.dc ? TK.dc('path:' + r0 + '>' + r1, () => path0(r0, r1)) : path0(r0, r1); return v && v.slice ? v.slice() : v; };
  const path0 = function (r0, r1) { if (r0 === r1) return [r0]; const R = TK.D.R, prev = { [r0]: null }, q = [r0];
    while (q.length) { const r = q.shift(); const nx = R[r].adj.concat(TK.hasPort(r) ? R[r].sea : []);
      for (const t of nx) if (!(t in prev)) { prev[t] = r; if (t === r1) { const p = [t]; let c = r; while (c) { p.unshift(c); c = prev[c]; } return p; } q.push(t); } }
    return null; };
  TK.freeHeroes = f => TK.heroesOf(f).filter(n => !TK.S.H[n].arm && !TK.S.H[n].busy);
  TK.armiesOf = f => TK.S.A.filter(a => a.f === f);
  TK.armyAt = a => a.path[a.i];
  /* ---------- 戰爭迷霧：我方（含盟友）有據點或部隊的區＋相鄰區看得到；有忍者屋敷再往外一圈 ---------- */
  const VC = { t: -1, f: '', n: -1, v: null };
  TK.visRegs = f => (TK.dc ? TK.dc('vis:' + (f || TK.S.pf), () => visRegs0(f)) : visRegs0(f));
  const visRegs0 = function (f) { const S = TK.S, D = TK.D; f = f || S.pf; const sig = S.t + '|' + S.A.length + '|' + Object.keys(S.X).filter(id => S.X[id].o === f).length + '|' + ((S.F[f] && S.F[f].spyOn && S.F[f].spyOn.u > S.t) ? S.F[f].spyOn.f : '');
    if (VC.f === f && VC.sig === sig && VC.v) return VC.v; const V = new Set(), own = new Set(), mine = g => g === f || (TK.allied && TK.allied(f, g));
    for (const id in S.X) if (S.X[id].o && mine(S.X[id].o)) own.add(D.S[id].r); for (const a of S.A) if (mine(a.f)) own.add(TK.armyAt(a));
    own.forEach(r => { V.add(r); for (const t of (D.R[r].adj || []).concat(D.R[r].sea || [])) V.add(t); });
    if (TK.citiesOf(f).some(id => TK.bonus(S.X[id], 'spy') > 0)) [...V].forEach(r => { for (const t of D.R[r].adj || []) V.add(t); });   /* 忍者屋敷 */
    if ((TK.heroesOf && TK.hv && TK.heroesOf(f).some(n => TK.hv(n, 'scout', 'x') > 0)) || (TK.ZONE && TK.ZONE.ffn(f, 'intelAll'))) for (const r in D.R) V.add(r);   /* 432 忍びの里 */
    { const sp = S.F[f] && S.F[f].spyOn; if (sp && sp.u > S.t) for (const id of TK.sitesOf(sp.f)) V.add(D.S[id].r); }   /* 抓到間諜：那一家的據點都看得到 */   /* 特性「全知」「隱密」：全境情報 */
    VC.f = f; VC.sig = sig; VC.v = V; return V; };
  TK.seen = (r, f) => TK.visRegs(f).has(r);
  /* 來襲：敵軍目標是我方據點；看得到的、或目標城有見張櫓（提早發現） */
  TK.threats = function (f) { const S = TK.S; f = f || S.pf; return S.A.filter(a => a.f !== f && a.mode === 'atk' && a.tgt && S.X[a.tgt] && S.X[a.tgt].o === f && !(TK.allied && TK.allied(f, a.f)) && (TK.seen(TK.armyAt(a), f) || TK.bonus(S.X[a.tgt], 'warn') > 0 || (TK.ZONE && TK.ZONE.ffn(f, 'earlyWarn')))); };   /* 432 物見台 */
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
  /* 每一段要幾回合：陸路 1；航路 2（水軍 −1；進到有「潮汐」的敵方區 +1），至少 1 */
  TK.legT = function (a, i) { const R = TK.D.R, r0 = a.path[i], r1 = a.path[i + 1]; if (!r1 || R[r0].adj.includes(r1)) return 1;
    const o = TK.regOwner(r1); return Math.max(1, 2 - TK.TV(a.f, 'sea') + (o && o !== a.f && TK.TV(o, 'seaFoe') ? 1 : 0)); };
  TK.eta = a => { let n = -(a.wt || 0); for (let i = a.i; i < a.path.length - 1; i++) n += TK.legT(a, i); return Math.max(0, n); };
  /* 編成：每位武將帶一種兵種 units＝[{ n 武將, k 兵種, c 隊數 }]（2B 即時戰鬥一將＝一支部隊） */
  TK.unitsTr = U => { const tr = {}; for (const u of U) if (u.c > 0) tr[u.k] = (tr[u.k] || 0) + u.c; return tr; };
  function syncU(a) { const cur = TK.unitsTr(a.u); for (const u of a.u) u.c = cur[u.k] ? Math.round(u.c * (a.tr[u.k] || 0) / cur[u.k]) : 0; }
  TK.march = function (f, from, tgt, units, mode, reg, free) {
    const S = TK.S, x = X(from), m = MN(), heroes = units.map(u => u.n), tr = TK.unitsTr(units);
    if (!TK.own(x, f)) return '出發地不是自己的';
    if (mode !== 'amb' && (!tgt || X(tgt).o === f)) return '目標是自己的領地';
    const r1 = mode === 'amb' ? reg : TK.D.S[tgt].r, path = TK.path(TK.D.S[from].r, r1); if (!path) return '到不了（沒有陸路，也沒有港口可走海路）';
    if (!heroes.length) return '至少要 1 位武將';
    if (mode !== 'amb' && heroes.length > TK.maxGen(tgt)) return '這個目標最多 ' + TK.maxGen(tgt) + ' 將';
    if (mode !== 'amb' && TK.peace && TK.peace(f, X(tgt).o)) return TK.allied(f, X(tgt).o) ? '同盟中，不能出兵' : '停戰中，不能出兵';   /* 417 */
    for (const n of heroes) { const h = S.H[n]; if (!h || h.f !== f || h.arm || h.busy || h.cap) return n + ' 不能出征'; }
    for (const u of units) { if (!m.types[u.k]) return u.n + ' 沒有選兵種'; if (u.c > TK.leadTeams(u.n)) return u.n + ' 最多帶 ' + TK.leadTeams(u.n) + ' 隊'; }
    const nt = TK.teams(tr); if (nt <= 0) return '沒有帶兵';
    for (const k in tr) if ((x.tr[k] || 0) < tr[k]) return TK.ttName(k) + ' 不足';
    const food = TK.marchCost(tr); if (S.F[f].res.food < food) return '兵糧不足：糧' + food;
    if (!free) { if (S.F[f].cmd <= 0) return '命令不足'; S.F[f].cmd--; }
    S.F[f].res.food -= food; for (const k in tr) x.tr[k] -= tr[k]; TK.addTr(x.tr, {});
    const a = { id: S.aid++, f, from, tgt: mode === 'amb' ? null : tgt, mode: mode || 'atk', path, i: 0, H: heroes.slice(), u: units.filter(u => u.c > 0).map(u => Object.assign({ n: u.n, k: u.k, c: u.c }, u.w ? { w: u.w } : {})),   /* w＝蒼真的武器 */ tr: Object.assign({}, tr), t: 0, wait: mode === 'amb' ? m.ambushT : 0, fx: TK.ration(f, x) }; a.fd = a.fx; if (TK.BAT && TK.BAT.koboLv) a.kb = TK.BAT.koboLv(from);   /* 帶什麼器具照出發當下的工坊，路上才蓋好的不算 */ if (TK.prepRdy(x)) a.pk = MN().prep.atk;   /* v5：出征糧、備戰加攻 */
    for (const n of heroes) { S.H[n].arm = a.id; S.H[n].busy = 1; }
    S.A.push(a); if (mode !== 'amb' && X(tgt).o) { const V = S.F[X(tgt).o]; (V.hitBy = V.hitBy || {})[f] = S.t; }   /* 電腦反擊看這個 */ if (mode !== 'amb' && TK.onAttack) TK.onAttack(f, X(tgt).o); return a; };
  TK.recall = function (a) { disband(a, a.from, 0); };
  /* 運輸（調兵）：自己的據點一處接一處連得到就能調（原本只能同區或相鄰區，遠的要一站一站搬），不花命令、當回合到 */
  TK.linked = function (f, from) { const D = TK.D, own = {}; for (const id of TK.sitesOf(f)) (own[D.S[id].r] = own[D.S[id].r] || []).push(id); const r0 = D.S[from].r, V = new Set([r0]), Q = [r0]; while (Q.length) for (const q of D.R[Q.shift()].adj || []) if (own[q] && !V.has(q)) { V.add(q); Q.push(q); } return [...V].flatMap(q => own[q] || []).filter(id => id !== from); };
  TK.takeTr = function (tr, n) { const o = {}; let left = Math.min(n, TK.teams(tr)), T = TK.teams(tr); if (left <= 0) return o; const ks = Object.keys(tr).filter(k => tr[k] > 0).sort((a, b) => tr[b] - tr[a]); for (const k of ks) { const v = Math.min(tr[k], Math.floor(n * tr[k] / T)); o[k] = v; left -= v; } for (const k of ks) while (left > 0 && o[k] < tr[k]) { o[k]++; left--; } for (const k of ks) if (!o[k]) delete o[k]; return o; };   /* 照原本的比例拿 n 隊 */
  /* 自動配置：front＝前線多放（看鄰近敵軍多寡）、even＝照可駐的量平均。每處至少留守（城 10、據點 5），不超過可駐 */
  TK.garPlan = function (f, id, mode) { const D = TK.D, S = TK.S, L = [id].concat(TK.linked(f, id)), foe = {}; for (const q in S.X) { const x = S.X[q]; if (x.o && x.o !== f && !(TK.peace && TK.peace(f, x.o))) { const r = D.S[q].r; foe[r] = Math.max(foe[r] || 0, TK.teams(x.tr) || 1); } }
    const A = L.map(q => { const x = X(q), r = D.S[q].r, th = Math.max(foe[r] || 0, ...(D.R[r].adj || []).map(z => foe[z] || 0)); return { id: q, now: TK.teams(x.tr), cap: TK.garCap(x), min: x.city ? 10 : 5, th, front: th > 0, city: !!x.city, ck: x.cap ? 4 : x.city ? 3 : 1, to: 0 }; }), T = A.reduce((a, q) => a + q.now, 0); let left = T;
    for (const q of A) { q.min = Math.min(q.min, q.cap); } const M = A.reduce((a, q) => a + q.min, 0), k0 = Math.min(1, T / Math.max(1, M)); for (const q of A) { q.to = Math.floor(q.min * k0); left -= q.to; }
    const w = q => (mode === 'even' ? q.cap : q.front ? (1 + q.th / 20) * q.ck : 0); for (const pass of [w, q => q.city ? 1 : 0.001]) for (let g = 0; g < 40 && left > 0; g++) { const O = A.filter(q => q.to < q.cap && pass(q) > 0), W = O.reduce((a, q) => a + pass(q), 0); if (!W) break; const L0 = left; for (const q of O.sort((a, b) => pass(b) - pass(a))) { const v = Math.min(left, q.cap - q.to, Math.max(1, Math.round(L0 * pass(q) / W))); q.to += v; left -= v; if (left <= 0) break; } }
    if (left > 0) A.sort((a, b) => b.cap - a.cap)[0].to += left; return A; };   /* 全部放滿了還有多：留在最大的城 */
  TK.garDo = function (f, A) { const G9 = A.filter(q => q.to > q.now).map(q => ({ id: q.id, n: q.to - q.now })); let mv = 0; for (const d of A) { let s = d.now - d.to; while (s > 0 && G9.length) { const g = G9[0], n = Math.min(s, g.n); if (TK.transfer(f, d.id, g.id, TK.takeTr(X(d.id).tr, n)) !== true) return mv; s -= n; g.n -= n; mv += n; if (g.n <= 0) G9.shift(); } } return mv; };
  TK.transfer = function (f, from, to, tr) { const a = X(from), b = X(to), r0 = TK.D.S[from].r, r1 = TK.D.S[to].r;
    if (!TK.own(a, f) || !TK.own(b, f) || from === to) return '要在自己的兩個據點之間';
    if (r0 !== r1 && !TK.D.R[r0].adj.includes(r1) && !TK.linked(f, from).includes(to)) return '中間沒有自己的據點連過去';
    for (const k in tr) if ((a.tr[k] || 0) < tr[k]) return TK.ttName(k) + ' 不足';
    for (const k in tr) { a.tr[k] -= tr[k]; b.tr[k] = (b.tr[k] || 0) + tr[k]; } TK.addTr(a.tr, {}); return true; };

  /* ---------- 解散、撤退 ---------- */
  function nearestOwn(f, r0, ex) { if (!f) return null; const R = TK.D.R, seen = { [r0]: 1 }, q = [r0];
    while (q.length) { const r = q.shift(); const own = TK.D.RS[r].filter(id => X(id).o === f && id !== ex); if (own.length) return own.sort((a, b) => X(b).city - X(a).city)[0];
      for (const t of R[r].adj.concat(R[r].sea)) if (!seen[t]) { seen[t] = 1; q.push(t); } } return null; }
  function disband(a, to, loss) { const S = TK.S; S.A = S.A.filter(q => q !== a);
    if (to && X(to).o === a.f) { TK.addTr(X(to).tr, a.tr, 1 - (loss || 0)); for (const n of a.H) if (S.H[n]) { S.H[n].arm = null; const lc = Object.keys(S.X).find(k => S.X[k].lord === n && S.X[k].o === a.f); S.H[n].at = lc || to; } }   /* r3.825：城主打完回自己的任所 */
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
  function applyField(A, B, r, amb, res, ev) { const nL = (res.win === 'A' ? B : A).H.length; const m = MN(), W = res.win === 'A' ? A : B, Lz = res.win === 'A' ? B : A, wf = W.f, lf0 = Lz.f;
    wound(res.dA, A.from, A.f, A.H); wound(res.dB, B.from, B.f, B.H); if (TK.battleXp) TK.battleXp((res.win === 'A' ? A : B).H, (res.win === 'A' ? B : A).H, ev);
    spoils(W.f, W.tr, res.win === 'A' ? res.dA : res.dB, res.win === 'A' ? res.dB : res.dA); feastSet(W.f, Lz.f); lootWin(W.f, Lz.H, Lz.f, 1, ev);
    const back = nearestOwn(Lz.f, r); res.capK = TK.mvH(W.H, 'captK'); Lz.H = captureHeroes(Lz.H, W.f, !back, ev, res);
    ev.push({ k: 'field', r, a: A.f, b: B.f, win: W.f, amb: !!amb, ta: TK.teams(A.tr), tb: TK.teams(B.tr) });
    syncU(W); disband(Lz, back, m.retreatLoss * Math.max(0, 1 - TK.mvH(Lz.H, 'retreatCut')));   /* 斷後、仁王立 */ if (!TK.teams(W.tr)) disband(W, nearestOwn(W.f, r), 0); TK.awe(wf, lf0, r, nL, ev); }
  function applySiege(a, D, res, ev) { const S = TK.S, m = MN(), x = X(a.tgt), old = x.o, r0 = TK.D.S[a.tgt].r, nL = (res.win === 'A' ? D.H : a.H).length;
    if (old && x.cap && S.F[old] && (S.F[old].capHit || -99) < S.t - 9) { S.F[old].capHit = S.t; for (const h of TK.heroesOf(old)) if (!TK.isLord(h)) S.H[h].loy = Math.max(0, S.H[h].loy - 3); }   /* 主城被攻：忠誠 −3（9 回合內只算一次） */
    wound(res.dA, a.from, a.f, a.H); if (TK.battleXp) TK.battleXp(res.win === 'A' ? a.H : D.H, res.win === 'A' ? D.H : a.H, ev); feastSet(res.win === 'A' ? a.f : old, res.win === 'A' ? old : a.f);
    if (res.win === 'A') { const otherSite = nearestOwn(old, TK.D.S[a.tgt].r, a.tgt); spoils(a.f, a.tr, res.dA, res.dB); lootWin(a.f, D.H, old, 0, ev); res.capK = TK.mvH(a.H, 'captK');
      if (!old) TK.addTr(a.tr, res.dB, TK.TV(a.f, 'kourei'));   /* 降靈：收編野怪 */
      captureHeroes(D.H, a.f, !otherSite, ev, res).forEach(n => { if (otherSite) S.H[n].at = otherSite; });
      if (old && otherSite) TK.addTr(X(otherSite).tr, x.tr, 1 - m.retreatLoss);
      x.tr = {}; TK.takeSite(a.tgt, a.f, ev); ev.push({ k: 'siege', id: a.tgt, a: a.f, b: old, win: a.f, ta: TK.teams(a.tr) });
      disband(a, a.tgt, 0); TK.awe(a.f, old, r0, nL, ev); }
    else { wound(res.dB, a.tgt, old, D.H); spoils(old, x.tr, res.dB, res.dA); lootWin(old, a.H, a.f, 0, ev); const back = nearestOwn(a.f, TK.D.S[a.tgt].r); res.capK = TK.mvH(D.H, 'captK'); a.H = captureHeroes(a.H, old, !back, ev, res);
      ev.push({ k: 'siege', id: a.tgt, a: a.f, b: old, win: old, ta: TK.teams(a.tr), back, from: a.from }); disband(a, back, m.retreatLoss * Math.max(0, 1 - TK.mvH(a.H, 'retreatCut'))); if (old) TK.awe(old, a.f, r0, nL, ev); } }
  const friend = (a, o) => !!(o && TK.peace && TK.peace(a.f, o)), goHome = (a, o, ev) => { const id = a.tgt; disband(a, X(a.from).o === a.f ? a.from : nearestOwn(a.f, TK.D.S[id].r), 0); ev.push({ k: 'aret', id, a: a.f, b: o }); };
  /* 擱著的仗打之前再看一次：城易主、關係變了、部隊沒了就不打。回傳 true＝這一仗取消 */
  TK.pendFix = function (p, ev) { const S = TK.S; if (!p || p.k === 'exp') return false; const off = () => { S.pend = S.pend.filter(q => q !== p); return true; };
    if (p.k === 'field') { const A = S.A.find(a => a.id === p.A), B = S.A.find(a => a.id === p.B); return !A || !B || (TK.peace && TK.peace(A.f, B.f)) ? off() : false; }
    const a = S.A.find(q => q.id === p.a), o = X(p.id).o; if (!a) return off(); if (o === a.f) { disband(a, p.id, 0); return off(); } if (friend(a, o)) { goHome(a, o, ev || []); return off(); } return false; };
  const mine = (...fs) => TK.defer && fs.includes(TK.S.pf);   // 跟玩家有關的仗先擱著，回合結束後讓玩家選觀戰或快進
  TK.warStep = function () { const S = TK.S, m = MN(), ev = []; S.pend = S.pend || [];
    for (const a of S.A.slice()) { if (a.i < a.path.length - 1 && (a.wt = (a.wt || 0) + 1) >= TK.legT(a, a.i)) { a.i++; a.wt = 0; if (a.i < a.path.length - 1 && TK.legT(a, a.i) === 1 && !a.sy && (TK.mvH(a.H, 'marchFast') > 0 || rnd() < TK.TV(a.f, 'march'))) a.i++; } else if (a.i >= a.path.length - 1 && a.wt < 0) { a.wt++; a.hd = S.t; }   /* 合攻的近處部隊：等遠的一起到 */   /* 神速、風神等：每回合多走 1 區 */ a.t++;   /* 航路 2 回合（水軍 −1、潮汐 +1）；疾風：機率多走 1 區 */
      if (a.t > m.marchFree) S.F[a.f].res.food = Math.max(0, S.F[a.f].res.food - TK.teams(a.tr) * m.marchExtra); }
    /* 合攻（v5）：同一家、同一目標、同一回合到的部隊合成一場（最多 joint 路） */
    { const by = {}; for (const a of S.A) if (a.mode === 'atk' && a.tgt && a.hd !== S.t && a.i >= a.path.length - 1 && X(a.tgt).o !== a.f) (by[a.f + '>' + a.tgt] = by[a.f + '>' + a.tgt] || []).push(a);
      for (const k in by) { const L = by[k].slice(0, MN().ai.joint || 3), M0 = L[0]; for (const a of L.slice(1)) { TK.addTr(M0.tr, a.tr); M0.H = M0.H.concat(a.H); M0.u = M0.u.concat(a.u); M0.pk = Math.max(M0.pk || 0, a.pk || 0); M0.jn = (M0.jn || 1) + 1; for (const n of a.H) if (S.H[n]) S.H[n].arm = M0.id; S.A.splice(S.A.indexOf(a), 1); } } }
    const held = new Set();
    // 野戰：同一區不同家
    const byR = {}; for (const a of S.A) (byR[TK.armyAt(a)] = byR[TK.armyAt(a)] || []).push(a);
    for (const r in byR) { const L = byR[r]; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const A = L[i], B = L[j];
      if (A.f === B.f || !S.A.includes(A) || !S.A.includes(B) || held.has(A) || held.has(B) || (TK.peace && TK.peace(A.f, B.f))) continue;   /* 同盟、停戰：路上遇到不打 */
      const amb = A.mode === 'amb' ? A : B.mode === 'amb' ? B : null;
      if (mine(A.f, B.f)) { S.pend.push({ k: 'field', A: A.id, B: B.id, r, amb: amb ? amb.id : 0 }); held.add(A); held.add(B); continue; }
      const SA = { f: A.f, tr: A.tr, H: A.H, k: (amb === A && !TK.TV(B.f, 'shiki') ? m.ambush : 1) * (1 + (A.pk || 0)) }, SB = { f: B.f, tr: B.tr, H: B.H, k: (amb === B && !TK.TV(A.f, 'shiki') ? m.ambush : 1) * (1 + (B.pk || 0)) }; if (TK.REIN) TK.REIN.auto(SA, SB, (TK.D.RS[r] || [])[0]);
      const res = TK.fight(SA, SB);   /* 紙人替命：看穿伏兵 */
      applyField(A, B, r, amb, res, ev); } }
    // 抵達：攻城／埋伏
    for (const a of S.A.slice()) { if (!S.A.includes(a) || held.has(a) || a.hd === S.t || a.i < a.path.length - 1) continue;
      if (a.mode === 'amb') { if (--a.wait <= 0) disband(a, a.from, 0); continue; }
      const x = X(a.tgt); if (x.o === a.f) { disband(a, a.tgt, 0); continue; }
      if (friend(a, x.o)) { goHome(a, x.o, ev); continue; }   /* 目標已經是同盟、停戰的一方拿著：不打，帶兵回去 */
      if (mine(a.f, x.o)) { S.pend.push({ k: 'siege', a: a.id, id: a.tgt }); held.add(a); continue; }
      const D = TK.siteSide(a.tgt), A0 = { f: a.f, tr: a.tr, H: a.H, k: 1 + (a.pk || 0) }; if (TK.REIN) TK.REIN.auto(A0, D, a.tgt); applySiege(a, D, TK.fight(A0, D), ev); }   /* 424：雙方援兵 */
    TK.fallCheck(ev); return ev; };
  /* 擱著的仗：TK.battleOf(p) 給畫面看雙方；TK.resolve(p, res) 套結果（res 省略＝快進） */
  TK.battleOf = function (p) { const S = TK.S, m = MN(); if (p.k === 'exp') return TK.EXP ? TK.EXP.battleOf(p) : null;   /* 422：探索、試煉 */
    if (p.k === 'field') { const A = S.A.find(a => a.id === p.A), B = S.A.find(a => a.id === p.B); if (!A || !B) return null;
      return { k: 'field', r: p.r, site: null, A: { f: A.f, tr: A.tr, H: A.H, u: A.u, k: (p.amb === A.id && !TK.TV(B.f, 'shiki') ? m.ambush : 1) * (1 + (A.pk || 0)), pk: A.pk || 0 }, B: { f: B.f, tr: B.tr, H: B.H, u: B.u, k: (p.amb === B.id && !TK.TV(A.f, 'shiki') ? m.ambush : 1) * (1 + (B.pk || 0)), pk: B.pk || 0 }, amb: p.amb === A.id && !TK.TV(B.f, 'shiki') ? 'A' : p.amb === B.id && !TK.TV(A.f, 'shiki') ? 'B' : '' }; }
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
  const dist = (a, b) => { const p = TK.path(a, b); return p ? p.length - 1 : 99; };
  const pick = (tr, n) => { const o = {}; let left = n; for (const k of Object.keys(tr).sort((a, b) => tr[b] - tr[a])) { const v = Math.min(tr[k], left); if (v > 0) { o[k] = v; left -= v; } if (!left) break; } return o; };
  TK.aiWar = function (f) { const S = TK.S, m = MN(), P = TK.D.FB[f].pers, s = S.F[f], ai = m.ai, D = TK.D;
    const rv = TK.reserve(f), B = TK.budget(f); if ((B.g < 0 && s.res.gold < rv.gold) || (B.f < 0 && s.res.food < rv.food)) aiCut(f, B);   /* 赤字又沒存糧：裁兵 */
    if (s.cmd > 1) { const ct = TK.citiesOf(f).find(id => TK.heiei(X(id))), h = TK.freeHeroes(f).sort((a, b) => TK.hs(b)[0] - TK.hs(a)[0])[0];   /* 訓練 */
      if (ct && h) { const k = MIX[P].slice().sort((a, b) => s.lv[a] - s.lv[b])[0]; TK.train(f, ct, k, h); } }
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
  function go(f, tgt, M) { const S = TK.S, s = S.F[f], m = MN(), fd = M.arm.reduce((a, q) => a + TK.marchCost(TK.unitsTr(q.u)), 0); if (s.res.food < fd + M.n * m.upkeep * m.ration.base + TK.reserve(f).food) return 0;   /* 糧要夠 12 回合 */
    const out = []; for (const q of M.arm) { const a = TK.march(f, q.from, tgt, q.u, 'atk'); if (a && typeof a === 'object') out.push(a); } if (!out.length) return 0;
    const mx = Math.max(...out.map(a => Math.max(1, TK.eta(a)))); for (const a of out) { a.wt = -Math.max(0, mx - Math.max(1, TK.eta(a))); if (out.length > 1) a.sy = 1; }   /* 近的晚出發，同一回合到 */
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
  /* r3.825：電腦守城——偵測朝自己據點來的敵軍（3 回合內到），從同區／相鄰區的據點調兵支援（留守：城 10 隊、據點 5 隊）；
     救不了的小據點：兵撤到最近的己方城，不白白送掉 */
  function aiDefend(f) { const S = TK.S, RC = Object.assign({ keepCity: 10, keepSite: 5 }, (TK.D.N.mil || {}).rein || {}), dbg = DB;
    const inc = {}; for (const a of TK.threats(f)) { if (TK.eta(a) > 3) continue; inc[a.tgt] = (inc[a.tgt] || 0) + TK.teams(a.tr); }
    for (const id in inc) { const x = X(id), r0 = TK.D.S[id].r, need = Math.ceil(inc[id] * 1.1) - TK.teams(x.tr); dbg('threat'); if (need <= 0) { dbg('defOk'); continue; }
      let got = 0; const src = []; for (const r of [r0].concat(TK.D.R[r0].adj)) for (const sid of TK.D.RS[r] || []) { const y = X(sid); if (sid === id || !y || y.o !== f || inc[sid]) continue; const spare = TK.teams(y.tr) - (y.city ? RC.keepCity : RC.keepSite); if (spare > 0) src.push([sid, spare]); }
      src.sort((a, b) => b[1] - a[1]); for (const [sid, spare] of src) { if (got >= need) break; const y = X(sid), n = Math.min(spare, need - got), tr = {}; let left = n;
        for (const k of Object.keys(y.tr).sort((a, b) => y.tr[b] - y.tr[a])) { const v = Math.min(y.tr[k], left); if (v > 0) { tr[k] = v; left -= v; } if (!left) break; }
        if (TK.transfer(f, sid, id, tr) === true) got += n; }
      if (got >= need) { dbg('defSent'); continue; }
      if (!x.city && TK.teams(x.tr) + got < inc[id] * 0.6) { const to = nearestOwn(f, r0, id); if (to && X(to).city && TK.transfer(f, id, to, Object.assign({}, x.tr)) === true) { dbg('defRetreat'); continue; } }   /* 救不了：撤離 */
      dbg(got ? 'defPart' : 'defNone'); } }
})();
