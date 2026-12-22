/* ==========================================================================
 * 檔案    : js/406_tk_war.js
 * 版本    : r3.826.0  (2026-12-22)　天下爭霸：招式卡與卡面、召喚與隱藏奧義（秘傳試煉）、武將技能分頁、探索用據點自己的地圖與妖怪；電腦後期出兵、買賣；宿場吸引浪人；後期結算與清單畫面加速
 * 舊版    : r3.825.0  (2026-12-21)　天下合戰：拿掉劇情模式介面、城門不變形、補兵輪替修正、雙方援兵、電腦守城與徵兵、戰報細節、調任武將、介面修正
 * 舊版    : r3.819.0  (2026-12-21)　天下爭霸：經濟新模型、17×17 城內與地形帶、自動小路與大路、組合町 30 種與 2×2 地標、測試頁、電腦治安與開發；r3.825 Playtest_1 修正（存讀檔工程、零回收率、外交先查後付、城主補任、窄畫面排版、合戰器具指令等）
 * 舊版    : r3.818.2  (2026-12-21)　戰利品（敵將資源、搶糧、奪倉、地形獎勵、試煉特性 3 選 1、帶回合戰道具與兵糧）、修練所專屬圖；r3.819：經濟新模型（商業／農業點數、城主政治、固定產出、區域加成）、17×17 城內格子與地形帶、自動小路與大路、組合町 30 種與 2×2 地標
 * 舊版    : r3.818.0  (2026-12-21)　武將差事下回合回報（大成功／一般、出發與回報對話）、建設監工、武將成長與等級特性、修練所、同時施工與建築分類、天下爭霸戰鬥數值；r3.818.2：戰利品（敵將資源、搶糧、奪倉、地形獎勵、試煉特性 3 選 1、帶回道具與兵糧）
 * 舊版    : r3.815.0  (2026-12-20)　城防設施（城防頁、點城門、升級修理更換、合戰上場、電腦自動蓋）；談判／登用對話加多；城內事件三效果正式化；城內左側鈕可捲動、城名旗淡出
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
  /* 補給：部隊所在區或相鄰區有我方（含盟友）據點才算有補給 */
  TK.supplied = function (a) { const S = TK.S, D = TK.D, r = TK.armyAt(a), ok = rr => (D.RS[rr] || []).some(id => S.X[id].o && (S.X[id].o === a.f || (TK.allied && TK.allied(a.f, S.X[id].o))));
    return ok(r) || (D.R[r].adj || []).concat(D.R[r].sea || []).some(ok); };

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
    p *= (1 + L * m.leadK) * (foe ? cf(side.tr, foe.tr) : 1) * (side.def ? Math.sqrt(m.defMult[side.def - 1]) * (side.site && X(side.site).city ? m.cityWall : 1) : 1) * (side.k || 1) * (side.f ? 1 : TK.wildK()) * (1 - (foe ? TK.TV(foe.f, 'foeAtk') + TK.mvH(foe.H, 'foeAtk') : 0)) * (side.f && TK.S.F[side.f].feast ? 1 + TK.TV(side.f, 'feast') : 1)
      * (1 + (V.allAtk || 0) + (V.allDef || 0) + TK.mvH(side.H, 'allAtkM') + (side.def ? TK.mvH(side.H, 'defSiegeM') : 0));   /* 神諭之子、兵主、軒轅劍、東皇鐘 */
    return p; };
  TK.siteSide = id => { const x = X(id); return { f: x.o, tr: x.tr, H: Object.keys(TK.S.H).filter(n => TK.S.H[n].f === x.o && x.o && TK.S.H[n].at === id && !TK.S.H[n].arm && !TK.S.H[n].cap), def: x.def.lv, site: id }; };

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
    const a = { id: S.aid++, f, from, tgt: mode === 'amb' ? null : tgt, mode: mode || 'atk', path, i: 0, H: heroes.slice(), u: units.filter(u => u.c > 0).map(u => Object.assign({ n: u.n, k: u.k, c: u.c }, u.w ? { w: u.w } : {})),   /* w＝蒼真的武器 */ tr: Object.assign({}, tr), t: 0, wait: mode === 'amb' ? m.ambushT : 0 };
    for (const n of heroes) { S.H[n].arm = a.id; S.H[n].busy = 1; }
    S.A.push(a); if (mode !== 'amb' && TK.onAttack) TK.onAttack(f, X(tgt).o); return a; };
  TK.recall = function (a) { disband(a, a.from, 0); };
  /* 運輸（調兵）：同區或相鄰區的己方據點之間，不花命令、當回合到 */
  TK.transfer = function (f, from, to, tr) { const a = X(from), b = X(to), r0 = TK.D.S[from].r, r1 = TK.D.S[to].r;
    if (!TK.own(a, f) || !TK.own(b, f) || from === to) return '要在自己的兩個據點之間';
    if (r0 !== r1 && !TK.D.R[r0].adj.includes(r1)) return '只能調到同區或相鄰區';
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
    if (x.city) { x.dev.sec = Math.max(0, x.dev.sec + Math.round(m.capturedCity.sec * (1 - Math.min(1, TK.TV(f, 'newSec'))))); for (const k of ['agr', 'com', 'tec']) x.dev[k] = Math.round(x.dev[k] * m.capturedCity.dev); x.lord = ''; x.dl = ''; }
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
  function applyField(A, B, r, amb, res, ev) { const m = MN(), W = res.win === 'A' ? A : B, Lz = res.win === 'A' ? B : A;
    wound(res.dA, A.from, A.f, A.H); wound(res.dB, B.from, B.f, B.H); if (TK.battleXp) TK.battleXp((res.win === 'A' ? A : B).H, (res.win === 'A' ? B : A).H, ev);
    spoils(W.f, W.tr, res.win === 'A' ? res.dA : res.dB, res.win === 'A' ? res.dB : res.dA); feastSet(W.f, Lz.f); lootWin(W.f, Lz.H, Lz.f, 1, ev);
    const back = nearestOwn(Lz.f, r); res.capK = TK.mvH(W.H, 'captK'); Lz.H = captureHeroes(Lz.H, W.f, !back, ev, res);
    ev.push({ k: 'field', r, a: A.f, b: B.f, win: W.f, amb: !!amb, ta: TK.teams(A.tr), tb: TK.teams(B.tr) });
    syncU(W); disband(Lz, back, m.retreatLoss * Math.max(0, 1 - TK.mvH(Lz.H, 'retreatCut')));   /* 斷後、仁王立 */ if (!TK.teams(W.tr)) disband(W, nearestOwn(W.f, r), 0); }
  function applySiege(a, D, res, ev) { const S = TK.S, m = MN(), x = X(a.tgt), old = x.o;
    wound(res.dA, a.from, a.f, a.H); if (TK.battleXp) TK.battleXp(res.win === 'A' ? a.H : D.H, res.win === 'A' ? D.H : a.H, ev); feastSet(res.win === 'A' ? a.f : old, res.win === 'A' ? old : a.f);
    if (res.win === 'A') { const otherSite = nearestOwn(old, TK.D.S[a.tgt].r, a.tgt); spoils(a.f, a.tr, res.dA, res.dB); lootWin(a.f, D.H, old, 0, ev); res.capK = TK.mvH(a.H, 'captK');
      if (!old) TK.addTr(a.tr, res.dB, TK.TV(a.f, 'kourei'));   /* 降靈：收編野怪 */
      captureHeroes(D.H, a.f, !otherSite, ev, res).forEach(n => { if (otherSite) S.H[n].at = otherSite; });
      if (old && otherSite) TK.addTr(X(otherSite).tr, x.tr, 1 - m.retreatLoss);
      x.tr = {}; TK.takeSite(a.tgt, a.f, ev); ev.push({ k: 'siege', id: a.tgt, a: a.f, b: old, win: a.f, ta: TK.teams(a.tr) });
      disband(a, a.tgt, 0); }
    else { wound(res.dB, a.tgt, old, D.H); spoils(old, x.tr, res.dB, res.dA); lootWin(old, a.H, a.f, 0, ev); const back = nearestOwn(a.f, TK.D.S[a.tgt].r); res.capK = TK.mvH(D.H, 'captK'); a.H = captureHeroes(a.H, old, !back, ev, res);
      ev.push({ k: 'siege', id: a.tgt, a: a.f, b: old, win: old, ta: TK.teams(a.tr), back, from: a.from }); disband(a, back, m.retreatLoss * Math.max(0, 1 - TK.mvH(a.H, 'retreatCut'))); } }
  const mine = (...fs) => TK.defer && fs.includes(TK.S.pf);   // 跟玩家有關的仗先擱著，回合結束後讓玩家選觀戰或快進
  TK.warStep = function () { const S = TK.S, m = MN(), ev = []; S.pend = S.pend || [];
    for (const a of S.A.slice()) { if (a.i < a.path.length - 1 && (a.wt = (a.wt || 0) + 1) >= TK.legT(a, a.i)) { a.i++; a.wt = 0; if (a.i < a.path.length - 1 && TK.legT(a, a.i) === 1 && (TK.mvH(a.H, 'marchFast') > 0 || rnd() < TK.TV(a.f, 'march'))) a.i++; }   /* 神速、風神等：每回合多走 1 區 */ a.t++;   /* 航路 2 回合（水軍 −1、潮汐 +1）；疾風：機率多走 1 區 */
      if (a.t > m.marchFree) S.F[a.f].res.food = Math.max(0, S.F[a.f].res.food - TK.teams(a.tr) * m.marchExtra); }
    const held = new Set();
    // 野戰：同一區不同家
    const byR = {}; for (const a of S.A) (byR[TK.armyAt(a)] = byR[TK.armyAt(a)] || []).push(a);
    for (const r in byR) { const L = byR[r]; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const A = L[i], B = L[j];
      if (A.f === B.f || !S.A.includes(A) || !S.A.includes(B) || held.has(A) || held.has(B) || (TK.peace && TK.peace(A.f, B.f))) continue;   /* 同盟、停戰：路上遇到不打 */
      const amb = A.mode === 'amb' ? A : B.mode === 'amb' ? B : null;
      if (mine(A.f, B.f)) { S.pend.push({ k: 'field', A: A.id, B: B.id, r, amb: amb ? amb.id : 0 }); held.add(A); held.add(B); continue; }
      const SA = { f: A.f, tr: A.tr, H: A.H, k: amb === A && !TK.TV(B.f, 'shiki') ? m.ambush : 1 }, SB = { f: B.f, tr: B.tr, H: B.H, k: amb === B && !TK.TV(A.f, 'shiki') ? m.ambush : 1 }; if (TK.REIN) TK.REIN.auto(SA, SB, (TK.D.RS[r] || [])[0]);
      const res = TK.fight(SA, SB);   /* 紙人替命：看穿伏兵 */
      applyField(A, B, r, amb, res, ev); } }
    // 抵達：攻城／埋伏
    for (const a of S.A.slice()) { if (!S.A.includes(a) || held.has(a) || a.i < a.path.length - 1) continue;
      if (a.mode === 'amb') { if (--a.wait <= 0) disband(a, a.from, 0); continue; }
      const x = X(a.tgt); if (x.o === a.f) { disband(a, a.tgt, 0); continue; }
      if (mine(a.f, x.o)) { S.pend.push({ k: 'siege', a: a.id, id: a.tgt }); held.add(a); continue; }
      const D = TK.siteSide(a.tgt), A0 = { f: a.f, tr: a.tr, H: a.H }; if (TK.REIN) TK.REIN.auto(A0, D, a.tgt); applySiege(a, D, TK.fight(A0, D), ev); }   /* 424：雙方援兵 */
    TK.fallCheck(ev); return ev; };
  /* 擱著的仗：TK.battleOf(p) 給畫面看雙方；TK.resolve(p, res) 套結果（res 省略＝快進） */
  TK.battleOf = function (p) { const S = TK.S, m = MN(); if (p.k === 'exp') return TK.EXP ? TK.EXP.battleOf(p) : null;   /* 422：探索、試煉 */
    if (p.k === 'field') { const A = S.A.find(a => a.id === p.A), B = S.A.find(a => a.id === p.B); if (!A || !B) return null;
      return { k: 'field', r: p.r, site: null, A: { f: A.f, tr: A.tr, H: A.H, u: A.u, k: p.amb === A.id && !TK.TV(B.f, 'shiki') ? m.ambush : 1 }, B: { f: B.f, tr: B.tr, H: B.H, u: B.u, k: p.amb === B.id && !TK.TV(A.f, 'shiki') ? m.ambush : 1 }, amb: p.amb === A.id && !TK.TV(B.f, 'shiki') ? 'A' : p.amb === B.id && !TK.TV(A.f, 'shiki') ? 'B' : '' }; }
    const a = S.A.find(q => q.id === p.a); if (!a) return null; const D = TK.siteSide(p.id);
    return { k: 'siege', r: TK.D.S[p.id].r, site: p.id, A: { f: a.f, tr: a.tr, H: a.H, u: a.u, k: 1 }, B: D, amb: '' }; };
  TK.resolve = function (p, res) { const S = TK.S, ev = []; if (p.k === 'exp') return TK.EXP.resolve(p, res || { win: 'B', dA: {} }); S.pend = S.pend.filter(q => q !== p); const b = TK.battleOf(p); if (!b) return ev;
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
  TK.aiWar = function (f) { const S = TK.S, m = MN(), fd = TK.D.FB[f], s = S.F[f], ai = m.ai;
    // 徵兵
    const rv = TK.reserve(f), mg = ai.margin || 0.15, P = m.pay || {}, pe = m.payEvery || 3; let B = TK.budget(f);
    if ((B.g < 0 && s.res.gold < rv.gold) || (B.f < 0 && s.res.food < rv.food)) aiCut(f, B);   /* 赤字又沒存糧：裁兵 */
    const yr = TK.year(), hoard = ai.hoard || 20000, rich = s.res.gold > hoard, extra = rich ? (s.res.gold - hoard) / 30 : 0;   /* r3.826：金庫太多＝放寬預算（多的金分 30 回合花）、先升兵營 */
    if (rich) for (const id of TK.citiesOf(f)) { const x = X(id), i = (x.b || []).findIndex(b => b && b.k === 'heiei'); if (i >= 0 && x.b[i].lv < Math.min(5, x.hm || 1) && !TK.qFull(x) && s.cmd > 1) TK.upBld(f, id, i); }
    for (const id of TK.citiesOf(f)) { const x = X(id); if (!TK.heiei(x) || TK.teams(x.tr) >= ai.cityTeams + ai.cityTeamsPerHeiei * TK.heiei(x) + (ai.cityTeamsYr || 0) * (yr - 1) || s.res.gold < 300 + rv.gold || s.cmd <= 0) continue;   /* r3.826：屯兵上限隨年份提高 */   /* r3.825：原本要存到 1500 以上才徵兵，電腦的金幾乎都花在建設，長年不徵兵 */
      const k = MIX[fd.pers][Math.floor(rnd() * 3)], pk = (P[k] || P._ || 4) / pe, c = TK.troopCost(k, 1, f).gold || 60;
      const n = Math.min(TK.recruitLeft(f, id), Math.floor((B.g + extra - mg * B.incG) / pk), Math.floor((B.f - mg * B.incF) / m.upkeep), Math.floor((s.res.gold - rv.gold - 300) / c)); if (n <= 0) continue;   /* 新兵加上去，金、糧淨收入都還要留 15% */
      if (TK.recruit(f, id, k, n) === true) { B.g -= n * pk; B.f -= n * m.upkeep; } }
    // 訓練
    if (s.cmd > 1) { const ct = TK.citiesOf(f).find(id => TK.heiei(X(id))), h = TK.freeHeroes(f).sort((a, b) => TK.hs(b)[0] - TK.hs(a)[0])[0];
      if (ct && h) { const k = MIX[fd.pers].slice().sort((a, b) => s.lv[a] - s.lv[b])[0]; TK.train(f, ct, k, h); } }
    try { aiDefend(f); } catch (e) { console.warn('tk aiDefend', e); }   /* r3.825：敵軍來襲先救援 */
    // 補強：城裡多的兵調到同區／相鄰區兵少的據點
    for (const id of TK.citiesOf(f)) { const x = X(id), r0 = TK.D.S[id].r; let spare = TK.teams(x.tr) - ai.cityTeams; if (spare <= 0) continue;
      for (const r of [r0].concat(TK.D.R[r0].adj)) for (const to of TK.D.RS[r]) { const y = X(to); if (y.o !== f || y.city || spare <= 0) continue; const need = ai.siteMin - TK.teams(y.tr); if (need <= 0) continue;
        const n = Math.min(need, spare), tr = {}; let left = n; for (const k in x.tr) { const v = Math.min(x.tr[k], left); if (v > 0) { tr[k] = v; left -= v; } if (!left) break; }
        if (TK.transfer(f, id, to, tr) === true) spare -= n; } }
    // 後期集結：後方（同區、相鄰區都沒有敵方據點）的多餘兵，往相鄰的前線據點調（每 3 回合一次）
    if (yr >= (ai.lateYear || 99) && S.t % 3 === f.length % 3) { const own = TK.sitesOf(f), enemyR = new Set(Object.keys(S.X).filter(id => S.X[id].o && S.X[id].o !== f && !(TK.peace && TK.peace(f, S.X[id].o))).map(id => TK.D.S[id].r));
      const front = r => enemyR.has(r) || TK.D.R[r].adj.some(q => enemyR.has(q));
      for (const from of own) { const x = X(from), r0 = TK.D.S[from].r; if (front(r0)) continue; let sp = TK.teams(x.tr) - (x.city ? Math.round(ai.cityTeams * 0.5) : ai.siteMin); if (sp < 10) continue;
        const to = own.filter(id => id !== from && front(TK.D.S[id].r) && (TK.D.S[id].r === r0 || TK.D.R[r0].adj.includes(TK.D.S[id].r))).sort((a, b) => (X(b).city ? 1 : 0) - (X(a).city ? 1 : 0))[0]; if (!to) continue;
        const tr = {}; let left = sp; for (const k of Object.keys(x.tr).sort((a, b) => x.tr[b] - x.tr[a])) { const v = Math.min(x.tr[k], left); if (v > 0) { tr[k] = v; left -= v; } if (!left) break; } TK.transfer(f, from, to, tr); } }
    // 出兵
    const late = TK.year() >= (ai.lateYear || 99) ? (ai.maxArmiesLate || ai.maxArmies) : ai.maxArmies;   /* 中後期可同時出更多軍 */
    const DB = k => { if (TK._aiDbg) TK._aiDbg[k] = (TK._aiDbg[k] || 0) + 1; };   /* 模擬用：記錄沒出兵的原因 */
    if (TK.armiesOf(f).length >= late || s.cmd <= 0) return DB('busy');
    const spare = id => { const y = X(id); return Math.max(0, Math.floor(TK.teams(y.tr) * (1 - ai.keep)) - (y.city ? 0 : ai.siteMin)); };
    const mineS = TK.sitesOf(f), dpC = {}, dpOf = tgt => dpC[tgt] != null ? dpC[tgt] : (dpC[tgt] = TK.power(TK.siteSide(tgt)) * fakeK(TK.S.X[tgt] && TK.S.X[tgt].o, tgt));
    let CL = [], noAv = 0; const find = reach => { let best = null; CL = []; for (const from of mineS) { const x = X(from), r0 = TK.D.S[from].r; let avail = Math.floor(TK.teams(x.tr) * (1 - ai.keep)); if (avail < (ai.minGo || 5)) { noAv = 1; continue; }   /* r3.826：門檻 10 → 5，能不能打由下面的戰力比判斷 */
      const GA = yr >= (ai.lateYear || 99) ? (ai.gatherLate || ai.gather || 1) : (ai.gather || 1), src = GA > 1 ? mineS.filter(id => id !== from && !X(id).cap && (TK.D.S[id].r === r0 || TK.D.R[r0].adj.includes(TK.D.S[id].r))).map(id => [id, spare(id)]).filter(q => q[1] >= 5).sort((a, b) => b[1] - a[1]).slice(0, GA - 1) : [];   /* 集結：同區＋相鄰區 */
      for (const q of src) avail += q[1]; if (avail < (ai.minGo || 5) + 5) { noAv = 1; continue; }
      const near = {}; near[r0] = 0; let fr = [r0]; for (let d = 1; d <= reach; d++) { const nx = []; for (const q of fr) for (const t of TK.D.R[q].adj.concat(reach > ai.reach && TK.hasPort(q) ? TK.D.R[q].sea || [] : [])) if (!(t in near)) { near[t] = d; nx.push(t); } fr = nx; }   /* 擴大範圍時也走港口航路 */
      for (const r in near) for (const tgt of TK.D.RS[r]) { const y = X(tgt); if (y.o === f || TK.S.A.some(a => a.tgt === tgt && a.f === f) || (TK.peace && TK.peace(f, y.o))) continue;
        const dp = dpOf(tgt), sc = dp * (1 + near[r] * 0.3) * (y.o && y.o === TK.hegemon() ? (ai.hegemonK || 0.6) : 1);   /* 合縱：優先打霸主 */ CL.push({ from, tgt, dp, sc, avail, src }); } } CL.sort((a, b) => a.sc - b.sc); return CL[0] || null; };
    let best = find(ai.reach); if (!best && ai.reachMax > ai.reach) best = find(ai.reachMax);   /* 附近沒目標：擴大範圍 */
    if (!best) { if (noAv && !s.idleTgt) return DB('noAvail'); s.idle = (s.idle || 0) + 1; return DB('noTgt'); } s.idle = 0;   /* r3.825：兵不夠出征另記，不算「沒有目標」（原本讓長期缺兵的電腦去毀約） */   /* 沒目標的回合數（417 用來決定毀約） */
    const seenT = new Set(), C3 = CL.filter(q => !seenT.has(q.tgt) && seenT.add(q.tgt)).slice(0, 3);   /* r3.825：首選打不過，依序評估前三個可行目標（原本只看第一個就整回合不出兵） */
    for (const cand of C3) { best = cand; const r = tryGo(best); if (r === 'go') return; } return;
    function tryGo(best) {
    const hs = TK.freeHeroes(f).sort((a, b) => TK.hs(b)[0] - TK.hs(a)[0]).slice(0, TK.maxGen(best.tgt)); if (!hs.length) return DB('noHero');
    if (!hs.length) return DB('noHero');
    const x = X(best.from), pool = Object.assign({}, x.tr), units = []; let left = best.avail;
    for (const [id, n] of best.src || []) { const y = X(id); let l = n; for (const k of Object.keys(y.tr).sort((a, b) => y.tr[b] - y.tr[a])) { const v = Math.min(y.tr[k], l); if (v > 0) { pool[k] = (pool[k] || 0) + v; l -= v; } if (!l) break; } }   /* 先用合併後的兵力試算，真的出兵才調動 */
    for (const n of hs) { if (left <= 0) break; const k = Object.keys(pool).sort((a, b) => pool[b] - pool[a])[0]; if (!k || !pool[k]) break;
      const c = Math.min(TK.leadTeams(n), pool[k], left); units.push({ n, k, c }); pool[k] -= c; left -= c; }
    if (!units.length) return 'none'; const tr = TK.unitsTr(units);
    const my0 = TK.power({ f, tr, H: units.map(u => u.n) }), my = TK.REIN ? my0 * (1 + 0.8 * TK.REIN.expect(f, best.tgt) / Math.max(1, TK.teams(tr))) : my0; if (my < ai.ratio[fd.pers] * best.dp) {   /* 預期援兵 */ if (TK._aiDbg) (TK._aiDbg.r = TK._aiDbg.r || []).push([Math.round(my), Math.round(best.dp), TK.teams(tr), best.avail, units.length]); return DB('weak'); }
    if (s.res.food < TK.marchCost(tr) + TK.teams(tr) * m.marchExtra * 8 + TK.reserve(f).food) return DB('food');   /* 全程行軍糧＋保留糧 */
    DB('go'); go2(best, units, x); return 'go'; }
    function go2(best, units, x) {
    gatherTo(f, best); for (const u of units) u.c = Math.min(u.c, x.tr[u.k] || 0);
    const ar = TK.march(f, best.from, best.tgt, units.filter(u => u.c > 0), 'atk');
    if (ar && typeof ar === 'object') { const WL = (TK.D.N.warItem || {}).list || {}, inv = s.wi = s.wi || {}, ks = Object.keys(WL); for (let i = 0; i < 2 && ks.length; i++) { const k = ks[Math.floor(Math.random() * ks.length)]; if (!(inv[k] > 0) && s.res.gold > 6000 + WL[k].p) { s.res.gold -= WL[k].p; inv[k] = 1; } } ar.wi = ks.filter(k => inv[k] > 0).slice(0, 2); } } };   /* 電腦：錢夠就買道具帶上 */
  /* 裁兵：從後方（相鄰區沒有敵人）兵多的據點裁，先裁餉高的兵種，人口還回去 */
  function aiCut(f, B) { const m = MN(), P = m.pay || {}, pe = m.payEvery || 3, ai = m.ai, S = TK.S;
    let need = Math.ceil(Math.max(B.g < 0 ? -B.g / ((P.yari || 3) / pe) : 0, B.f < 0 ? -B.f / m.upkeep : 0) * 1.2); if (need <= 0) return;
    const hostile = r => (TK.D.RS[r] || []).some(id => { const o = X(id).o; return o && o !== f && !(TK.peace && TK.peace(f, o)); });
    const back = TK.sitesOf(f).filter(id => { const r = TK.D.S[id].r; return !hostile(r) && !TK.D.R[r].adj.some(hostile); }).sort((a, b) => TK.teams(X(b).tr) - TK.teams(X(a).tr));
    for (const id of back) { if (need <= 0) break; const x = X(id); let spare = TK.teams(x.tr) - (x.city ? ai.cityTeams / 2 : ai.siteMin); if (spare <= 0) continue;
      for (const k of Object.keys(x.tr).sort((a, b) => (P[b] || 4) - (P[a] || 4))) { const v = Math.min(x.tr[k], spare, need); if (v <= 0) continue; x.tr[k] -= v; spare -= v; need -= v; x.pop += v * m.popPerTeam; }
      TK.addTr(x.tr, {}); } }
  /* 集結：把來源據點的兵先調到出發據點（只在真的出兵時才調） */
  /* r3.825：電腦守城——偵測朝自己據點來的敵軍（3 回合內到），從同區／相鄰區的據點調兵支援（留守：城 10 隊、據點 5 隊）；
     救不了的小據點：兵撤到最近的己方城，不白白送掉 */
  function aiDefend(f) { const S = TK.S, RC = Object.assign({ keepCity: 10, keepSite: 5 }, (TK.D.N.mil || {}).rein || {}), dbg = k => { if (TK._aiDbg) TK._aiDbg[k] = (TK._aiDbg[k] || 0) + 1; };
    const inc = {}; for (const a of TK.threats(f)) { if (TK.eta(a) > 3) continue; inc[a.tgt] = (inc[a.tgt] || 0) + TK.teams(a.tr); }
    for (const id in inc) { const x = X(id), r0 = TK.D.S[id].r, need = Math.ceil(inc[id] * 1.1) - TK.teams(x.tr); dbg('threat'); if (need <= 0) { dbg('defOk'); continue; }
      let got = 0; const src = []; for (const r of [r0].concat(TK.D.R[r0].adj)) for (const sid of TK.D.RS[r] || []) { const y = X(sid); if (sid === id || !y || y.o !== f || inc[sid]) continue; const spare = TK.teams(y.tr) - (y.city ? RC.keepCity : RC.keepSite); if (spare > 0) src.push([sid, spare]); }
      src.sort((a, b) => b[1] - a[1]); for (const [sid, spare] of src) { if (got >= need) break; const y = X(sid), n = Math.min(spare, need - got), tr = {}; let left = n;
        for (const k of Object.keys(y.tr).sort((a, b) => y.tr[b] - y.tr[a])) { const v = Math.min(y.tr[k], left); if (v > 0) { tr[k] = v; left -= v; } if (!left) break; }
        if (TK.transfer(f, sid, id, tr) === true) got += n; }
      if (got >= need) { dbg('defSent'); continue; }
      if (!x.city && TK.teams(x.tr) + got < inc[id] * 0.6) { const to = nearestOwn(f, r0, id); if (to && X(to).city && TK.transfer(f, id, to, Object.assign({}, x.tr)) === true) { dbg('defRetreat'); continue; } }   /* 救不了：撤離 */
      dbg(got ? 'defPart' : 'defNone'); } }
  function gatherTo(f, best) { for (const [id, n] of best.src || []) { const y = X(id), tr = {}; let left = n; for (const k of Object.keys(y.tr).sort((a, b) => y.tr[b] - y.tr[a])) { const v = Math.min(y.tr[k], left); if (v > 0) { tr[k] = v; left -= v; } if (!left) break; } if (Object.keys(tr).length) TK.transfer(f, id, best.from, tr); } }
})();
