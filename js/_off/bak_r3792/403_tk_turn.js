/* ==========================================================================
 * 檔案    : js/403_tk_turn.js
 * 版本    : r3.813.0  (2026-12-19)　新增：開局、回合結算、經濟 AI；研發效果（產量、人口、撫民）、研發結算
 * 說明    : 天下爭霸——開局與回合結算（純邏輯，不碰畫面；node 模擬可直接跑）。
 *           時間：1 回合＝原本的 1 旬；一年 36 回合（春夏秋冬各 9）；50 年共 1800 回合。
 *           開局：照勢力名冊分配領地；每家只有首都是城，其餘都是據點；第 14 區、風之海岸由野怪占領；在野武將隨機分散到各據點。
 *           命令數（整個勢力共用）：保底 3＋每座城 +1＋每 3 個據點 +1，上限 12；每回合重置。
 *           結算順序：AI（軍事→經濟）→ 我方委任 → 行軍與交戰（406）→ 工程推進 → 收入 → 治安 −1 → 人口成長 → 駐軍糧耗、傷兵歸隊（405）→ 命令、武將行動重置 → 回合 +1。
 *           收入：金＝商業×0.8×人口係數×治安係數×（1＋加成）；糧＝農業×1.0×…（秋季 ×2）；木石鐵＝城內伐木所／石切場／鍛冶場＋據點產出建物。
 *           AI（第 1 批只做經濟）：依性格排優先順序——治安不足先補治安，再蓋建築、升據點，最後開發。
 * 依賴    : 401_tk_data（TK.D）、404_tk_city（開發、建造、工程推進）
 * ========================================================================== */
'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, N = () => TK.D.N;
  /* ---------- 亂數（存檔可重現） ---------- */
  TK.rnd = function () { let a = (TK.S.rs = (TK.S.rs + 0x6D2B79F5) | 0); a = Math.imul(a ^ a >>> 15, a | 1); a ^= a + Math.imul(a ^ a >>> 7, a | 61); return ((a ^ a >>> 14) >>> 0) / 4294967296; };

  /* ---------- 時間 ---------- */
  TK.year = (t = TK.S.t) => Math.floor(t / N().turnsPerYear) + 1;
  TK.season = (t = TK.S.t) => Math.floor((t % N().turnsPerYear) / (N().turnsPerYear / 4));
  TK.timeTxt = (t = TK.S.t) => '第 ' + TK.year(t) + ' 年 ' + N().seasons[TK.season(t)] + '・第 ' + (t + 1) + ' 回合';
  TK.maxT = () => N().turnsPerYear * N().years;

  /* ---------- 開局 ---------- */
  TK.newGame = function (pf, seed) {
    const D = TK.D, n = N(), st = n.start;
    const S = TK.S = { v: 1, t: 0, pf, rs: (seed >>> 0) || 1, F: {}, X: {}, H: {}, log: [] };
    for (const f of D.F) S.F[f.id] = { res: Object.assign({}, st.res), cmd: 0, alive: 1 };
    for (const id in D.S) S.X[id] = { o: '', lv: st.wild.lv, city: 0, cap: 0, pop: st.wild.pop, pb: st.wild.pb, q: null };
    for (const f of D.F) {
      const own = id => { const x = S.X[id]; x.o = f.id; x.lv = st.site.lv; x.pb = st.site.pb; x.pop = st.site.pop; };
      for (const r of f.reg) (D.RS[r] || []).forEach(own);
      (f.ext || []).forEach(own);
      const capId = (D.RS[f.cap] || []).find(id => D.S[id].main) || D.RS[f.cap][0], x = S.X[capId], c = st.cap;
      Object.assign(x, { city: 1, cap: 1, hm: c.honmaru, b: c.b.map(k => ({ k, lv: 1 })), dev: { agr: c.agr, com: c.com, sec: c.sec, tec: c.tec }, pop: c.pop, lord: f.lead, dl: '' });
      S.F[f.id].capId = capId;
    }
    const all = Object.keys(D.S);
    for (const h of D.H) S.H[h.n] = { f: h.f, at: h.f ? S.F[h.f].capId : all[Math.floor(TK.rnd() * all.length)], busy: 0 };
    for (const f of D.F) S.F[f.id].cmd = TK.cmdMax(f.id);
    if (TK.initArmy) TK.initArmy();   // 405：駐軍、兵種等級、城防
    if (TK.techFix) TK.techFix();     // 410：研發狀態（天京開局機關牆）
    return S;
  };

  /* ---------- 統計 ---------- */
  TK.sitesOf = f => Object.keys(TK.S.X).filter(id => TK.S.X[id].o === f);
  TK.citiesOf = f => TK.sitesOf(f).filter(id => TK.S.X[id].city);
  TK.heroesOf = f => Object.keys(TK.S.H).filter(n => TK.S.H[n].f === f && !TK.S.H[n].cap && !TK.S.H[n].dead);
  TK.cmdMax = function (f) { const c = N().cmd, ids = TK.sitesOf(f), nc = ids.filter(id => TK.S.X[id].city).length;
    return Math.min(c.cap, c.base + nc * c.perCity + Math.floor((ids.length - nc) / c.perSites)); };
  TK.regOwner = function (r) { const ids = TK.D.RS[r] || [], cs = ids.filter(id => TK.S.X[id].city), pool = cs.length ? cs : ids, o = pool.length && TK.S.X[pool[0]].o;
    return o && pool.every(id => TK.S.X[id].o === o) ? o : ''; };   // 區旗：區內所有城（沒有城就看全部據點）同一家才算占領

  /* ---------- 產出 ---------- */
  TK.popCap = x => Math.round((x.city ? x.dev.agr * N().popAgr + (x.hm || 1) * N().popHonmaru : x.lv * N().popSiteLv) * (1 + (TK.TV ? TK.TV(x.o, 'pop') : 0)));   /* 戶籍 */
  TK.secF = x => !x.city ? 1 : x.dev.sec >= N().secFull ? 1 : x.dev.sec >= N().secHalf ? 0.5 : 0;
  TK.bonus = (x, key) => (x.b || []).reduce((a, b) => a + (b && N().bld[b.k][key] ? N().bld[b.k][key] * b.lv : 0), 0);
  TK.income = function (x, t = TK.S.t) {
    const n = N(), o = { gold: 0, food: 0, wood: 0, stone: 0, iron: 0 };
    if (x.city) { const pf = Math.min(x.pop / n.popPer, n.popCapF), sf = TK.secF(x);
      o.gold += x.dev.com * n.income.gold * pf * sf * (1 + TK.bonus(x, 'gold'));
      o.food += x.dev.agr * n.income.food * pf * sf * (1 + TK.bonus(x, 'food')) * (TK.season(t) === 2 ? n.income.autumnFood : 1);
      o.wood += TK.bonus(x, 'wood') * sf; o.stone += TK.bonus(x, 'stone') * sf; o.iron += TK.bonus(x, 'iron') * sf; }
    return o; };
  TK.siteIncome = function (id, t) { const x = TK.S.X[id], o = TK.income(x, t), PR = { 金: 'gold', 糧: 'food', 木: 'wood', 石: 'stone', 鐵: 'iron' };
    if (x.pb) o[PR[TK.D.S[id].prod]] += N().siteProd[x.pb] || 0;
    if (TK.TV && x.o) { const V = TK.tvAll(x.o), all = V.inc_all || 0, port = TK.D.S[id].port; for (const k in o) o[k] *= 1 + (V['inc_' + k] || 0) + all + (port && k === 'gold' ? V.portGold || 0 : 0) + (port && k === 'food' ? V.portFood || 0 : 0); }   /* 研發：產量加成（410） */
    for (const k in o) o[k] = Math.round(o[k]); return o; };
  TK.factionIncome = function (f) { const s = { gold: 0, food: 0, wood: 0, stone: 0, iron: 0 }; for (const id of TK.sitesOf(f)) { const o = TK.siteIncome(id); for (const k in s) s[k] += o[k]; } return s; };

  /* ---------- AI（第 1 批：只做經濟） ---------- */
  const PRI = { war: ['heiei', 'ichi', 'ta', 'kobo', 'kaji', 'souko', 'kojo', 'kenkyu', 'bassai', 'ishi'],
    plot: ['ichi', 'kenkyu', 'ta', 'souko', 'kojo', 'heiei', 'bassai', 'ishi', 'kaji', 'kobo'],
    calm: ['ta', 'ichi', 'souko', 'bassai', 'ishi', 'heiei', 'kenkyu', 'kojo', 'kaji', 'kobo'],
    guard: ['ta', 'souko', 'ichi', 'ishi', 'bassai', 'heiei', 'kenkyu', 'kaji', 'kojo', 'kobo'] };
  const DEVP = { war: ['com', 'agr', 'tec'], plot: ['tec', 'com', 'agr'], calm: ['agr', 'com', 'tec'], guard: ['agr', 'sec', 'com'] };
  TK.aiStep = function (f) {
    const D = TK.D, fd = D.FB[f], P = fd.pers, S = TK.S, fs = S.F[f]; let guard = 40;
    const free = () => TK.heroesOf(f).filter(n => !S.H[n].busy), best = si => free().sort((a, b) => D.HB[b].s[si] - D.HB[a].s[si])[0];
    while (fs.cmd > 0 && guard-- > 0) {
      const cs = TK.citiesOf(f), ids = TK.sitesOf(f); let done = false;
      for (const id of cs) { const x = S.X[id]; if (x.dev.sec < 65) { const h = best(3); if (h && TK.dev(f, id, 'sec', h) === true) { done = true; break; } } }   // 1 治安
      if (done) continue;
      for (const id of cs) { const x = S.X[id]; if (x.q) continue;                                    // 2 城內建築
        const e = TK.freeSlot(x);
        if (e < 0 && x.hm < 5 && TK.upBld(f, id, -1) === true) { done = true; break; }
        if (e >= 0) { const r = fs.res, need = [r.stone < 2500 && 'ishi', r.wood < 2500 && 'bassai', r.iron < 1200 && 'kaji'].filter(Boolean); for (const k of need.concat(PRI[P])) { if (x.b.some(b => b && b.k === k)) continue; if (TK.build(f, id, e, k) === true) { done = true; break; } } if (done) break; }
        else { let lo = -1; x.b.forEach((b, i) => { if (b && b.lv < Math.min(5, x.hm) && (lo < 0 || b.lv < x.b[lo].lv)) lo = i; }); if (lo >= 0 && TK.upBld(f, id, lo) === true) { done = true; break; } } }
      if (done) continue;
      for (const id of ids) { const x = S.X[id]; if (x.q || x.city) continue;                          // 3 據點
        if (x.pb < N().siteBld.max && TK.upPb(f, id) === true) { done = true; break; }
        if (x.lv < N().siteLv.max && fs.res.gold > 2500 && TK.upLv(f, id) === true) { done = true; break; }
        if (x.lv >= N().siteLv.max && fs.res.gold > 8000 && fs.res.stone > 3000 && TK.toCity(f, id) === true) { done = true; break; } }
      if (done) continue;
      for (const it of DEVP[P]) { for (const id of cs) { const h = best(TK.DEV[it][1]); if (h && TK.dev(f, id, it, h) === true) { done = true; break; } } if (done) break; }   // 4 開發
      if (!done) break;
    }
  };

  /* ---------- 回合結算 ---------- */
  TK.endTurn = function () {
    const S = TK.S, D = TK.D, n = N(), ev = [];
    if (S.t >= TK.maxT() - 1) return null;
    if (S.pend && S.pend.length) return null;   // 還有仗沒打完
    for (const f of D.F) if (f.id !== S.pf && S.F[f.id].alive) { if (TK.aiWar) TK.aiWar(f.id); if (TK.aiTech) TK.aiTech(f.id); TK.aiStep(f.id); }
    for (const id of TK.citiesOf(S.pf)) TK.delegStep(S.pf, id);
    const war = TK.warStep ? TK.warStep() : []; if (TK.aiJudge) TK.aiJudge();
    S.rep = war.filter(e => e.a === S.pf || e.b === S.pf || e.by === S.pf || e.f === S.pf || (e.k === 'cap' && TK.S.H[e.n] && TK.D.HB[e.n] && (e.by === S.pf || (TK.D.H.find(h => h.n === e.n) || {}).f === S.pf)) || e.k === 'fall');   // 給畫面的戰報（只留跟我方有關的＋滅亡）
    for (const id in S.X) { const x = S.X[id], q = TK.workStep(x); if (q && x.o === S.pf) ev.push([id, q]);
      if (!x.o) continue;
      const inc = TK.siteIncome(id), r = S.F[x.o].res; for (const k in inc) r[k] += inc[k];
      if (x.city) x.dev.sec = Math.min(N().dev.cap, Math.max(0, x.dev.sec - n.secDecay + (TK.TV ? TK.TV(x.o, 'secUp') : 0)));   /* 撫民 */
      if (!x.city || x.dev.sec >= n.secFull) x.pop = Math.min(TK.popCap(x), Math.round(x.pop * (1 + n.popGrow)) + (x.pop < 100 ? 10 : 0)); }
    if (TK.armyTurn) TK.armyTurn();
    if (TK.techTurn) for (const q of TK.techTurn()) ev.push(['', q]);   /* 410：研發點、研完的項目（給畫面） */
    for (const h in S.H) S.H[h].busy = S.H[h].arm ? 1 : 0;
    for (const f of D.F) S.F[f.id].cmd = TK.cmdMax(f.id);
    S.t++;
    return ev;
  };
})();
