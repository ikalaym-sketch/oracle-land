/* ==========================================================================
 * 檔案    : js/403_tk_turn.js
 * 版本    : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.839.0  (2026-12-25)　天下爭霸：合戰高潮（突入、擊破、總攻、潰逃）與電腦指揮、士氣與城牆調整、戰前戰術；玩測報告修正；浪人來訪、具申提案人輪替；探索戰報、盟約到期、委任保留金；本丸升級鷹架
 * 舊版    : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
 * 舊版    : r3.826.0  (2026-12-22)　天下爭霸：招式卡與卡面、召喚與隱藏奧義（秘傳試煉）、武將技能分頁、探索用據點自己的地圖與妖怪；電腦後期出兵、買賣；宿場吸引浪人；後期結算與清單畫面加速
 * 舊版    : r3.825.0  (2026-12-21)　天下合戰：拿掉劇情模式介面、城門不變形、補兵輪替修正、雙方援兵、電腦守城與徵兵、戰報細節、調任武將、介面修正
 * 舊版    : r3.823.0  (2026-12-21)　在野武將移動、相鄰登用、情報制、登用難度；多棟同時興建修正；r3.825 Playtest_1 修正（存讀檔工程、零回收率、外交先查後付、城主補任、窄畫面排版、合戰器具指令等）；r3.825 調任武將
 * 說明    : 天下爭霸——開局與回合結算（純邏輯，不碰畫面；node 模擬可直接跑）。
 *           時間：一天一天過（TK.nextDay）；10 天一旬、3 旬一個月、12 個月一年，共 50 年。旬末結算收入、治安、人口、兵餉。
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
  /* 城的旬報：S.LG＝[{t, id, k, …}]（最多 300 筆；419 顯示） */
  TK.log = (id, o) => { const S = TK.S; if (!S || !id) return; const L = S.LG || (S.LG = []); L.push(Object.assign({ t: S.t, id }, o)); if (L.length > 300) L.splice(0, L.length - 300); };
  /* ---------- 日曆 ----------
   * 一旬 10 天、一個月 3 旬、一年 12 個月。S.t＝第幾旬（收入、治安、人口、兵餉照旬算）、S.d＝這一旬的第幾天（0～9）。
   * 行軍、武將趕路、工程、差事都用「絕對日」TK.day()；電腦各家分散在不同天行動。 */
  TK.day = () => TK.S.t * 10 + (TK.S.d || 0);
  TK.dLeft = t => Math.max(0, t * 10 - TK.day());   /* 旬的期限 → 還有幾天 */
  TK.ymd = (d = TK.day()) => { const y = N().turnsPerYear * 10, q = d % y; return [Math.floor(d / y) + 1, Math.floor(q / 30) + 1, q % 30 + 1]; };
  TK.mdTxt = (d = TK.day()) => { const q = TK.ymd(d); return q[1] + ' 月 ' + q[2] + ' 日'; };
  TK.dateTxt = (d = TK.day()) => { const q = TK.ymd(d); return '第 ' + q[0] + ' 年 ' + q[1] + ' 月 ' + q[2] + ' 日'; };
  /* 不給 t＝今天；給 t＝那一旬（紀錄只記到旬） */
  TK.timeTxt = t => { if (t === undefined) return TK.dateTxt(); const q = TK.ymd(t * 10); return '第 ' + q[0] + ' 年 ' + q[1] + ' 月' + ['上旬', '中旬', '下旬'][Math.floor((q[2] - 1) / 10)]; };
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
    if (TK.heroFix) TK.heroFix();     // 412：等級、忠誠、野心、特性
    for (const id in S.X) { const x = S.X[id]; if (x.city) x.pop = Math.round(TK.popCap(x) * (TK.D.N.popStart || 0.4)); }   /* 開局人口＝上限的四成 */
    if (TK.dipFix) TK.dipFix();       // 417：外交關係、市場
    if (TK.v5Fix) TK.v5Fix(1);
    S.g17 = 1;   /* r3.819：新局直接是 17×17 */
    if (TK.cityFix) TK.cityFix();     // 420：開局建築放到城內格子
    TK.startMod();                    // 起始差異：性格、港口、領地大小
    return S;
  };
  /* 起始差異：性格（好戰多兵少金、謀略多金、穩重多糧高開發、守備多木石高城防）、港口多金、領地小的多一點資源 */
  TK.startMod = function () { const S = TK.S, D = TK.D, K = N().startK; if (!K) return;
    for (const f of D.F) { const F = S.F[f.id], k = K[f.pers] || {}, sites = TK.sitesOf(f.id), sz = Math.max(K.size[0], Math.min(K.size[1], K.size[2] - K.size[3] * (sites.length - 3))), port = sites.some(id => D.S[id].port);
      for (const r in F.res) F.res[r] = Math.round(F.res[r] * (k[r] || 1) * (r === 'gold' || r === 'food' ? sz : 1) * (r === 'gold' && port ? K.port : 1));
      const x = S.X[F.capId]; if (!x) continue; if (k.tr) for (const t in x.tr) x.tr[t] = Math.round(x.tr[t] * k.tr); if (k.dev) for (const d of ['agr', 'com']) x.dev[d] = Math.round(x.dev[d] * k.dev); if (k.def) x.def.lv = Math.max(x.def.lv, k.def); } };

  /* ---------- 統計 ---------- */
  TK.sitesOf = f => Object.keys(TK.S.X).filter(id => TK.S.X[id].o === f);
  TK.citiesOf = f => TK.sitesOf(f).filter(id => TK.S.X[id].city);
  TK.heroesOf = f => Object.keys(TK.S.H).filter(n => TK.S.H[n].f === f && !TK.S.H[n].cap && !TK.S.H[n].dead);
  TK.cmdMax = function (f) { if (f === TK.S.pf && !TK.S.aiSeat) return 99;   /* 玩家沒有命令數：能做多少事看武將有沒有空；電腦照舊用命令數控制步調 */ const c = N().cmd, ids = TK.sitesOf(f), nc = ids.filter(id => TK.S.X[id].city).length;
    return Math.min(c.cap, c.base + nc * c.perCity + Math.floor((ids.length - nc) / c.perSites)) + (TK.TV ? TK.TV(f, 'cmd') : 0); };   /* 天命、崆峒印 */
  TK.regOwner = function (r) { const ids = TK.D.RS[r] || [], cs = ids.filter(id => TK.S.X[id].city), pool = cs.length ? cs : ids, o = pool.length && TK.S.X[pool[0]].o;
    return o && pool.every(id => TK.S.X[id].o === o) ? o : ''; };   // 區旗：區內所有城（沒有城就看全部據點）同一家才算占領

  /* ---------- 產出 ---------- */
  TK.popCap = x => Math.round((x.city ? x.dev.agr * N().popAgr + (x.hm || 1) * N().popHonmaru : x.lv * N().popSiteLv) * (1 + (TK.TV ? TK.TV(x.o, 'pop') : 0) + (x.city && TK.ZONE ? TK.ZONE.val(x, 'popCap') : 0)));   /* 戶籍；組合町 */
  TK.secF = x => !x.city ? 1 : x.dev.sec >= N().secFull ? 1 : x.dev.sec >= N().secHalf ? 0.5 : 0;
  /* 城的金糧基礎：商業＝開發＋市場等設施點數、農業＝開發＋田地點數；城主政治（沒有城主算 30） */
  TK.ecoOf = function (x) { const I = N().income, pol = x.lord && TK.S.H[x.lord] && TK.hs ? TK.hs(x.lord)[3] : 30, ZV = k => (TK.ZONE ? TK.ZONE.val(x, k) : 0), C = (x.dev.com + TK.bonus(x, 'comPt')) * (1 + ZV('comK')), A = (x.dev.agr + TK.bonus(x, 'agrPt')) * (1 + ZV('agrK'));   /* 432：組合町 */
    return { pol, C, A, cPt: C - x.dev.com, aPt: A - x.dev.agr, gold: (pol + 50) * C * (I.gK || 3.7) / 1000, food: (pol / 2 + 75) * A * (I.fK || 5.15) / 1000 }; };
  /* 建築升級門檻（v5）：市場看商業、田地看農業，開發度要到 bldGate.need[下一級] */
  TK.bldGate = function (x, k, lv) { const g = N().bldGate || {}, it = g[k]; if (!it || !x || !x.dev) return ''; const need = (g.need || [])[lv] || 0; return x.dev[it] >= need ? '' : (it === 'com' ? '商業' : '農業') + '開發要到 ' + need; };
  /* 統治範圍（v5）：主城所在區＋相鄰區（含航路）全額；以外的城、據點金收入只剩一成五，糧木石鐵和兵不減 */
  const GC = { s: '', v: null };
  TK.govRegs = function (f) { const S = TK.S, F0 = S.F[f], c = F0 && F0.capId, R = TK.D.R; if (!c || !TK.D.S[c]) return null; const r0 = TK.D.S[c].r, key = r0; F0._gv = F0._gv && F0._gv.k === key ? F0._gv : (() => { let V = new Set([r0]), fr = [r0]; for (let i = 0; i < ((N().gov || {}).reach || 1); i++) { const nx = []; for (const q of fr) for (const t of (R[q].adj || []).concat(R[q].sea || [])) if (!V.has(t)) { V.add(t); nx.push(t); } fr = nx; } return { k: key, v: [...V] }; })(); return F0._gv.v; };
  TK.inGov = function (id) { const x = TK.S.X[id]; if (!x || !x.o) return true; const V = TK.govRegs(x.o); return !V || V.includes(TK.D.S[id].r); };
  TK.bonus = (x, key) => (x.b || []).reduce((a, b, i) => a + (b && N().bld[b.k] && N().bld[b.k][key] ? N().bld[b.k][key] * b.lv * (TK.CG ? TK.CG.mul(x, i) : 1) : 0), 0) * (key === 'comPt' ? 1 + TK.polV(x.o, 'raku') : key === 'agrPt' ? 1 + TK.polV(x.o, 'kangai') : 1) + TK.featB(x, key);
  /* 特色建築（x.ft＝[{ id, t }]，效果在 numbers.city.feat）：同一個 key 也算進 TK.bonus（secT 對應 sec） */
  TK.featB = (x, key) => { const F = (N().city || {}).feat || {}, k2 = key === 'secT' ? 'sec' : key; let s = 0; for (const q of x.ft || []) { const e = F[q.id]; if (e && e[1] === k2) s += e[2]; } return s; };   /* 420：同種遞減、沒接道路 */
  TK.overExt = f => { const o = N().over; if (!o || !f) return 0; const c = TK.S._cc && TK.S._cc.t === TK.S.t ? TK.S._cc : (TK.S._cc = { t: TK.S.t, n: {} }); if (c.n[f] == null) c.n[f] = TK.citiesOf(f).length; return Math.min(o.max, Math.max(0, c.n[f] - o.free) * o.per); };   /* 過度擴張：城太多，治安每回合多掉 */
  TK.dimB = b => { const T = N().bonusDim; if (!T || b <= 0) return b; let r = 0, left = b; for (const [w, k] of T) { const u = Math.min(left, w); r += u * k; left -= u; if (left <= 0) break; } return r; };   /* 收入加成遞減：0–50% 全額、50–100% 一半、超過 100% 四分之一 */
  TK.devCap = k => k === 'sec' ? (N().dev.secCap || 100) : N().dev.cap;   /* 治安 0–100，農商技 0–1000 */
  TK.income = function (x, t = TK.S.t) { const id = x && x.city && TK.CG && TK.CG.hold ? TK.CG.idOf(x) : null; return id ? TK.CG.hold(id, () => income0(x, t)) : income0(x, t); };   /* r3.826 效能：同一次算收入，每棟的加成只算一次 */
  const income0 = function (x, t) {
    const n = N(), o = { gold: 0, food: 0, wood: 0, stone: 0, iron: 0 };
    if (x.city) { const sf = TK.secF(x), E = TK.ecoOf(x), ZV = k => (TK.ZONE ? TK.ZONE.val(x, k) : 0);   /* r3.818.3：仿信長新生——金看商業、糧看農業，城主政治高收入高；設施直接加點數或產出 */
      o.gold += E.gold * sf * (1 + TK.dimB(TK.bonus(x, 'gold') + (TK.cv ? TK.cv(x, 'tax') : 0))) + TK.bonus(x, 'goldF') * sf * (1 + ZV('goldF')); o.gold *= 1 + ZV('gold');   /* 理財：城主；宿場、港口直接產金；組合町 */
      o.food += E.food * sf * (1 + TK.dimB(TK.bonus(x, 'food'))) * (TK.season(t) === 2 ? n.income.autumnFood * (1 + ZV('autumn')) : 1) * (1 + ZV('food')) * (1 + (x.buf && x.buf.foodK && x.buf.foodK.u > t ? x.buf.foodK.v : 0));
      { const bf = n.income.baseFood; if (bf) o.food += x.cap ? bf.cap : bf.city; }   /* 基本產糧（主城／分城） */
      o.wood += TK.bonus(x, 'wood') * sf * (1 + ZV('wood')); o.stone += TK.bonus(x, 'stone') * sf * (1 + ZV('stone')); o.iron += TK.bonus(x, 'iron') * sf * (1 + ZV('iron')); }
    return o; };
  /* r3.826 效能：只有「畫面在畫」的時候用的暫存（TK.draw 開、畫完關）。清單每格把每座據點的收入、路程、視野重算，後期一格要 80 多毫秒。
   * 半秒更新一次；換回合、按下、放開都立刻清掉；結算回合、打仗期間一律不用，所以不影響任何結算。 */
  const DC = { on: 0, m: new Map(), g: 0, t: -1, S: null };
  TK.dcClear = () => DC.m.clear();
  TK.dc = (k, fn) => { if (!DC.on) return fn(); if (DC.m.has(k)) return DC.m.get(k); const v = fn(); DC.m.set(k, v); return v; };
  TK.drawIn = fn => { const S = TK.S; if (S !== DC.S || (S && S.t !== DC.t) || G.t - DC.g > 30 || G.t < DC.g) { DC.m.clear(); DC.S = S; DC.t = S ? S.t : -1; DC.g = G.t; } const o = DC.on; DC.on = 1; try { return fn(); } finally { DC.on = o; } };
  TK.noDc = fn => { const o = DC.on; DC.on = 0; try { return fn(); } finally { DC.on = o; DC.m.clear(); } };
  TK.siteIncome = (id, t) => (DC.on && t === undefined ? Object.assign({}, TK.dc('inc:' + id, () => siteIncome0(id))) : siteIncome0(id, t));
  const siteIncome0 = function (id, t) { const x = TK.S.X[id], o = TK.income(x, t), PR = { 金: 'gold', 糧: 'food', 木: 'wood', 石: 'stone', 鐵: 'iron' };
    if (x.pb) o[PR[TK.D.S[id].prod]] += N().siteProd[x.pb] || 0;
    if (TK.TV && x.o) { const V = TK.tvAll(x.o), all = V.inc_all || 0, port = TK.D.S[id].port; for (const k in o) o[k] *= 1 + (V['inc_' + k] || 0) + all + (port && k === 'gold' ? V.portGold || 0 : 0) + (port && k === 'food' ? V.portFood || 0 : 0); if (TK.drought) o.food *= 1 - TK.drought(id, x.o); }   /* 研發、武將的產量加成；旱災（412） */
    if (x.o && !TK.inGov(id)) o.gold *= (N().gov || {}).k || 0.15;   /* 統治範圍外 */ if (TK.EXP) { const m = TK.EXP.incK(id); if (m < 1) for (const k in o) o[k] *= m; }   /* 422：作亂中的據點收入打折 */
    for (const k in o) o[k] = Math.round(o[k]); return o; };
  /* 倉庫儲量（糧木石鐵；金不限）：城＝本丸 Lv×hm＋倉庫等級合計×souko；據點＝Lv×site；研發「倉廩」再加成。回合結束超過的部分損失 */
  const STO = () => Object.assign({ hm: 3000, souko: 4000, site: 500, res: ['food', 'wood', 'stone', 'iron'] }, N().store || {});
  TK.storeCap = function (f) { const c = STO(); let v = 0; for (const id of TK.sitesOf(f)) { const x = TK.S.X[id]; v += x.city ? (x.hm || 1) * c.hm + (x.b || []).reduce((a, b) => a + (b && b.k === 'souko' && b.t ? (b.lv || 1) : 0), 0) * c.souko * (1 + (TK.ZONE ? TK.ZONE.val(x, 'store') : 0)) : (x.lv || 1) * c.site; } return Math.round(v * (1 + (TK.TV ? TK.TV(f, 'store') : 0))); };
  TK.storeRes = () => STO().res;
  TK.storeClamp = function (f) { const R = TK.S.F[f].res, cap = TK.storeCap(f), lost = {}; for (const r of STO().res) if ((R[r] || 0) > cap) { lost[r] = Math.floor(R[r] - cap); R[r] = cap; } return lost; };
  /* 給畫面看的「每月」數字（結算是每旬，一個月三次） */
  const x3 = o => { const r = {}; for (const k in o) r[k] = Math.round((o[k] || 0) * 3); return r; };
  TK.mInc = id => x3(TK.siteIncome(id)); TK.mFac = f => x3(TK.factionIncome(f)); TK.mTr = f => x3(TK.tradeIncome(f)); TK.mUp = f => Math.round(TK.upkeepOf(f) * 3); TK.mPt = (a, b) => Math.round(TK.ptGold(a, b) * 3);
  TK.factionIncome = function (f) { const s = { gold: 0, food: 0, wood: 0, stone: 0, iron: 0 }; for (const id of TK.sitesOf(f)) { const o = TK.siteIncome(id); for (const k in s) s[k] += o[k]; } return s; };

  /* ---------- AI（第 1 批：只做經濟） ---------- */
  const PRI = { war: ['heiei', 'ichi', 'ta', 'kobo', 'kaji', 'souko', 'kojo', 'kenkyu', 'bassai', 'ishi'],
    plot: ['ichi', 'kenkyu', 'ta', 'souko', 'kojo', 'heiei', 'bassai', 'ishi', 'kaji', 'kobo'],
    calm: ['ta', 'ichi', 'souko', 'bassai', 'ishi', 'heiei', 'kenkyu', 'kojo', 'kaji', 'kobo'],
    guard: ['ta', 'souko', 'ichi', 'ishi', 'bassai', 'heiei', 'kenkyu', 'kaji', 'kojo', 'kobo'] };
  const DEVP = { war: ['com', 'agr', 'tec'], plot: ['tec', 'com', 'agr'], calm: ['agr', 'com', 'tec'], guard: ['agr', 'sec', 'com'] };
  /* 發展期（v5）：開局到 ai.grow[性格] 回合，不主動打別家，專心內政、屯兵 */
  TK.aiGrow = f => TK.S.t < (((((N().mil || {}).ai || {}).grow) || {})[TK.D.FB[f].pers] || 0);
  /* 電腦的內政順序（v5）：治安 → 兵營 → 市場、田地 → 主城城防 Lv2 → 據點 → 其他建築、開發。補兵是每回合自動的（405） */
  TK.aiStep = function (f) {
    const D = TK.D, fd = D.FB[f], P = fd.pers, S = TK.S, fs = S.F[f]; let guard = 40; const grow = TK.aiGrow(f);
    const free = () => TK.heroesOf(f).filter(n => !S.H[n].busy && !S.H[n].arm), best = si => free().sort((a, b) => TK.hs(b)[si] - TK.hs(a)[si])[0];
    const short = () => TK.armyTot(f) < TK.levyTot(f) * 0.6, keepG = () => (short() ? TK.reserve(f).gold + 500 : 300);   /* 兵力不到上限六成：先留錢補兵 */
    while (fs.cmd > 0 && guard-- > 0) {
      const cs = TK.citiesOf(f), ids = TK.sitesOf(f), R = fs.res; let done = false;
      for (const id of cs) { const x = S.X[id]; if (x.dev.sec < 50 && TK.relief && R.gold > 1500 + TK.reliefCost(x, 'gold') && TK.relief(f, id, 'gold') === true) { done = true; break; } }   /* 1 治安低又有錢：賞賜 */
      if (!done) for (const id of cs) { const x = S.X[id], ns = (S.JB || []).filter(j => j.f === f && j.id === id && j.k === 'dev' && j.item === 'sec').length; if (x.dev.sec < 65 && ns < (x.dev.sec < 50 ? 2 : 1)) { const h = best(3); if (h && TK.dev(f, id, 'sec', h) === true) { done = true; break; } } }   /* 治安（低於 50 一回合最多派 2 人） */
      if (done) continue;
      for (const id of cs) { const x = S.X[id]; if (TK.qFull(x) || x.b.some(b => b && b.k === 'heiei') || TK.qs(x).some(q => q.b === 'heiei')) continue; const e = TK.freeSlot(x); if (e >= 0 && TK.build(f, id, e, 'heiei') === true) { done = true; break; } }   /* 2 每座城先有兵營 */
      if (done) continue;
      if (TK.armyTot(f) >= TK.levyTot(f) * 0.9) for (const id of cs) { const x = S.X[id], i = x.b.findIndex(b => b && b.k === 'heiei'); if (i >= 0 && x.b[i].lv < Math.min(grow ? 3 : 5, x.hm) && !TK.qFull(x) && R.gold > keepG() + 400 && TK.upBld(f, id, i) === true) { done = true; break; } }   /* 兵快滿：升兵營 */
      if (done) continue;
      if (!fs._dv || fs._dv !== S.t) { fs._dv = S.t; for (const id of cs) { const x = S.X[id], L = DEVP[P].filter(it => it !== 'sec' && x.dev[it] < TK.devCap(it)).sort((a, c) => (x.dev[a] + DEVP[P].indexOf(a) * 120) - (x.dev[c] + DEVP[P].indexOf(c) * 120)); const it = L[0]; if (!it) continue; const h = best(TK.DEV[it][1]); if (h && R.gold > keepG() && TK.dev(f, id, it, h) === true) { done = true; break; } } if (done) continue; }   /* 3 每回合先開發一次 */
      if (TK.aiFort && TK.aiFort(f)) continue;   /* 4 城防（405） */
      for (const id of cs) { const x = S.X[id]; if (TK.qFull(x)) continue; if (R.gold < keepG()) continue;
        const e = TK.freeSlot(x), hmMax = x.cap ? 5 : ((N().toCity || {}).hmMax || 3);
        if (e < 0 && x.hm < hmMax && TK.upBld(f, id, -1) === true) { done = true; break; }
        if (e >= 0) { const sc = TK.storeCap(f), need = [TK.storeRes().some(q => (R[q] || 0) > sc * 0.85) && 'souko', R.stone < 2500 && 'ishi', R.wood < 2500 && 'bassai', R.iron < 1200 && 'kaji'].filter(Boolean);   /* 快滿了先蓋倉庫 */ for (const k of need.concat(PRI[P])) { if (x.b.some(b => b && b.k === k)) continue; if (TK.build(f, id, e, k) === true) { done = true; break; } } if (done) break;
          const zn = TK.ZONE && TK.ZONE.aiNext(f, id, P); if (zn && zn[1] && R.gold > 1500 && TK.build(f, id, e, zn[0], 0, zn[1]) === true) { done = true; break; } }   /* 種類都蓋過了，照個性排組合町 */
        { const L = x.b.map((b, i) => [b, i]).filter(q => q[0] && q[0].lv < Math.min(5, x.hm) && !TK.bldGate(x, q[0].k, q[0].lv + 1) && !TK.qBld(x, q[1])).sort((a, b) => a[0].lv - b[0].lv); if (L.length && TK.upBld(f, id, L[0][1]) === true) { done = true; break; } } }
      if (done) continue;
      for (const id of ids) { const x = S.X[id]; if (TK.qFull(x) || x.city) continue;                          /* 5 據點 */
        if (x.pb < N().siteBld.max && TK.upPb(f, id) === true) { done = true; break; }
        if (x.lv < N().siteLv.max && R.gold > 2500 && TK.upLv(f, id) === true) { done = true; break; }
        if (x.lv >= N().siteLv.max && R.gold > keepG() + (N().toCity.c.gold || 0) + 1500 && TK.heroesOf(f).length > TK.citiesOf(f).length + 2 && TK.toCity(f, id) === true) { done = true; break; } }   /* 分城：要有空閒武將當城主 */
      if (done) continue;
      if (R.gold > keepG()) for (const it of DEVP[P]) { for (const id of cs) { const h = best(TK.DEV[it][1]); if (h && TK.dev(f, id, it, h) === true) { done = true; break; } } if (done) break; }   /* 6 開發 */
      if (!done) break;
    }
  };

  /* ---------- 過一天 ---------- */
  TK.nextDay = () => TK.noDc(nextDay0);
  const SLOT = {}, slotOf = f => SLOT[f] || (SLOT[f] = TK.D.F.findIndex(q => q.id === f) % 10 + 1);   /* 每家電腦固定在一旬裡的某一天行動 */
  const mineEv = (S, e) => e.a === S.pf || e.b === S.pf || e.by === S.pf || e.f === S.pf || (e.k === 'cap' && S.H[e.n] && TK.D.HB[e.n] && (e.by === S.pf || (TK.D.H.find(h => h.n === e.n) || {}).f === S.pf)) || e.k === 'fall';
  /* 今天下的令：排好日期（差事 10 天、工程照工期、學習照期限） */
  function dayMark(S) { const d0 = TK.day(); for (const n in S.H) { const h = S.H[n]; if (h.mv && h.mv.dd == null) h.mv.dd = h.mv.at * 10;   /* 舊存檔 */ if (h.learn && h.learn.dd == null) h.learn.dd = d0 + Math.max(1, h.learn.left || 1) * 10; if (h.busy && h.bz == null && !h.arm && !h.mv && !h.learn && !h.tp && !(h.hurt > S.t) && !(h.away > S.t)) h.bz = d0 + 10; }
    for (const id in S.X) for (const q of TK.qs(S.X[id])) if (q.dd == null) { q.t0 = d0; q.dd = d0 + Math.max(1, q.left || 1) * 10; } }
  /* 武將：到任、學成、歸隊、忙完 */
  function dayHeroes(S, ev) { const day = TK.day();
    for (const n in S.H) { const q = S.H[n]; if (q.mv && q.mv.dd <= day) { const M9 = q.mv, ok = S.X[M9.to] && S.X[M9.to].o === q.f; if (ok) q.at = M9.to; delete q.mv;
        if (ok && M9.lord && S.X[M9.to].city) { if (!S.X[M9.to].lord) { TK.setLord(q.f, M9.to, n); if (q.f === S.pf && !S.X[M9.to].cap) (S.dlN = S.dlN || []).push({ id: M9.to, txt: n + '到任', t: S.t }); } else if (q.f === S.pf && S.X[M9.to].lord !== n) TK.log(M9.to, { k: 'big', n: n + ' 到任，城主仍是 ' + S.X[M9.to].lord }); }   /* 具申自薦的城主：到了就上任 */
        if (!ok && TK.joinAt) TK.joinAt(q.f, n);   /* 目的地途中失守：改去最近的我方據點 */ if (q.f === S.pf) { TK.log(q.at, { k: 'arrive', hn: n }); ev.push(['', { k: 'arrive', n, id: q.at }]); } }
      if (q.learn && q.learn.dd <= day) { if (q.tr.length < ((TK.D.TR || {}).max || 3)) q.tr.push(q.learn.n); if (q.f === S.pf) ev.push(['', { k: 'learn', n, t: q.learn.n }]); q.learn = null; if (TK.hBump) TK.hBump(); }
      if (q.away && q.away <= S.t) { delete q.away; if (q.f === S.pf && S.F[S.pf].capId) TK.log(S.F[S.pf].capId, { k: 'back', hn: n }); }
      const b0 = q.busy; if (q.bz != null && q.bz <= day) delete q.bz; q.busy = q.arm || q.hurt > S.t || q.away > S.t || q.mv || q.learn || q.tp || q.bz != null ? 1 : 0; if (b0 && !q.busy && q.f === S.pf && !q.dead && !q.cap) (S.fr = S.fr || []).push(n); } }   /* S.fr＝今天忙完的人（跳到下件事用） */
  const nextDay0 = function () { const S = TK.S, D = TK.D, n = N(), ev = [];
    if (S.t >= TK.maxT() - 1) return null;
    if (S.pend && S.pend.length) return null;   // 還有仗沒打完
    dayMark(S); S.F[S.pf].cmd = TK.cmdMax(S.pf); S.fr = []; S.d = (S.d || 0) + 1;
    if (TK.JOB) TK.JOB.step();   /* 428：做完的差事入帳、排回報 */
    dayHeroes(S, ev);
    for (const id in S.X) { const x = S.X[id]; if (!x.qs && !x.q) continue; for (const q of TK.workStep(x)) { if (TK.JOB) TK.JOB.built(id, q); if (x.o === S.pf) { ev.push([id, q]); TK.log(id, { k: 'done', q }); } } }
    if (TK.tripStep) TK.tripStep(ev);   /* 使者、探索隊 */
    if (TK.JOB && TK.JOB.msStep) TK.JOB.msStep(ev);   /* 428：家臣任務 */
    const war = TK.warStep ? TK.warStep() : []; if (TK.chron) for (const e of war) TK.chron(e);   /* 423：年表 */
    S.wk = (S.wk || []).concat(war); S.rep = war.filter(e => mineEv(S, e));   // 給畫面的戰報（只留跟我方有關的＋滅亡）
    for (const e of S.rep) { const at = e.k === 'move' ? e.to : e.id; if (e.k !== 'arv' && at && S.X[at] && S.X[at].city) TK.log(at, { k: 'w', e }); }
    for (const f of D.F) if (f.id !== S.pf && S.F[f.id].alive && slotOf(f.id) === S.d) { if (TK.aiWar) TK.aiWar(f.id); const F0 = S.F[f.id], rv = TK.reserve ? TK.reserve(f.id) : { gold: 0, food: 0 }, hg = Math.min(F0.res.gold, rv.gold), hf = Math.min(F0.res.food, rv.food); F0.res.gold -= hg; F0.res.food -= hf;   /* 建設、研發、賞賜只看保留以外的錢糧 */
      if (TK.CG && TK.CG.aiLayout && (S.t + f.id.length * 5) % 12 === 0) TK.CG.aiLayout(f.id);   /* 每 12 旬重排城內建築 */
      if (TK.ZONE && (S.t + f.id.length) % 4 === 0) TK.ZONE.ai(f.id);   /* 432：電腦蓋地標 */
      if (TK.DFX) TK.DFX.ai(f.id);   /* 城防設施：受威脅的城補設施 */
      if (TK.aiHero) TK.aiHero(f.id); if (TK.aiTech) TK.aiTech(f.id); TK.aiStep(f.id); if (TK.aiPol) TK.aiPol(f.id); if (TK.aiMarket) try { TK.aiMarket(f.id); } catch (e) { console.warn('tk aiMarket', e); }   /* r3.826：電腦買賣 */
      { const sp = n.mil.ai.spend, F = S.F[f.id]; if (sp && F.res.gold > sp) { F.cmd += 2; TK.aiStep(f.id); if (TK.aiTech) TK.aiTech(f.id); } } F0.res.gold += hg; F0.res.food += hf; }   /* 錢多：多做幾次建設、研發 */
    TK.citiesOf(S.pf).forEach((id, i) => { if (i % 10 + 1 === S.d) TK.delegStep(S.pf, id); });   /* 委任的城也分散在各天 */
    if (S.d >= 10) { settle(S, D, n, ev); S.d = 0; S.t++; }
    if (TK.scout) TK.scout();   /* 軍情：記下今天看得到的 */
    return ev; };
  /* 一次過一旬（測試、模擬用）：中途有仗要打就停下來 */
  TK.endTurn = function () { const S = TK.S; if (S.t >= TK.maxT() - 1 || (S.pend && S.pend.length)) return null; const t0 = S.t, ev = []; let rep = []; do { const e = TK.nextDay(); if (!e) break; ev.push(...e); rep = rep.concat(S.rep || []); } while (S.t === t0 && !(S.pend && S.pend.length)); S.rep = rep; return ev; };

  /* ---------- 旬末結算（收入、治安、人口、糧耗、兵餉、研發、忠誠、外交） ---------- */
  const settle = function (S, D, n, ev) { const war = S.wk || []; S.wk = [];
    if (TK.siteLords) TK.siteLords();   /* 404：據點領主自動升據點 */
    if (TK.aiJudge) TK.aiJudge();
    if (TK.NEWS) TK.NEWS.turn(war);   /* 434：天下動向、傳聞、大局連動、家臣具申 */
    if (TK.ZONE && TK.ZONE.tick) TK.ZONE.tick();   /* 432：地標專屬功能（季、年） */
    for (const id in S.X) { const x = S.X[id]; if (!x.o || (TK.besieger && TK.besieger(id))) continue;   /* 被圍住：沒有收入、人口不長 */
      const inc = TK.siteIncome(id), r = S.F[x.o].res; for (const k in inc) r[k] += inc[k];
      if (x.city) x.dev.sec = Math.min(TK.devCap('sec'), Math.max(0, x.dev.sec - n.secDecay - TK.overExt(x.o) + (TK.TV ? TK.TV(x.o, 'secUp') : 0) + TK.bonus(x, 'secT') + (TK.ZONE ? TK.ZONE.val(x, 'sec') : 0))); if (x.city) x.dev.sec = Math.round(x.dev.sec);   /* 社寺、特色建築；組合町；r3.819 取整數 */   /* 撫民 */
      const stop = x.buf && x.buf.popStop && x.buf.popStop.u > S.t, gk = 1 + (TK.TV ? TK.TV(x.o, 'popGrow') : 0);
      if (x.city) { const pa = n.popAdd || { dev: 0.05, hm: 20 }; if (!stop) { const ps = n.popSlow || {}, lim = x.cap ? ps.cap : ps.city; x.pop = Math.min(TK.popCap(x), x.pop + Math.round(((x.dev.agr + x.dev.com) * pa.dev + (x.hm || 1) * pa.hm) * gk * (1 + (TK.ZONE ? TK.ZONE.val(x, 'popG') : 0)) * (x.dev.sec + 130) / 200 * (lim && x.pop >= lim ? ps.k : 1))); } }   /* 城：每回合固定量，治安越高越快；主城過 7 萬、分城過 5 萬後剩一成 */
      else if (!stop) x.pop = Math.min(TK.popCap(x), Math.round(x.pop * (1 + n.popGrow * gk)) + (x.pop < 1000 ? 100 : 0)); }
    for (const f of D.F) if (S.F[f.id].alive) { const lost = TK.storeClamp(f.id); if (f.id === S.pf && Object.keys(lost).length && S.F[f.id].capId) TK.log(S.F[f.id].capId, { k: 'store', lost }); }   /* 倉庫放不下的損失 */
    if (TK.gainXp) { const xl = (n.hero && n.hero.xpLord) || 0; if (xl) for (const id in S.X) { const x = S.X[id]; if (x.o && x.lord && S.H[x.lord] && S.H[x.lord].f === x.o && (x.city || (!S.H[x.lord].arm && !S.H[x.lord].mv))) TK.gainXp(x.lord, x.city ? xl : ((n.hero || {}).xpSite || xl)); } }   /* 城主每回合經驗 */
    if (TK.gainXp && (n.hero || {}).xpStay) for (const h in S.H) { const q = S.H[h]; if (q.f && S.F[q.f] && S.F[q.f].alive && !q.dead && !q.cap && !q.busy && !q.arm && !q.mv && !q.learn) TK.gainXp(h, n.hero.xpStay); }   /* 沒派差事、留在城裡的人也會慢慢長 */
    if (TK.hrelTurn) TK.hrelTurn();   /* 412：同城不和掉忠誠 */
    if (TK.armyTurn) TK.armyTurn();
    if (TK.techTurn) for (const q of TK.techTurn()) ev.push(['', q]);   /* 410：研發點、研完的項目（給畫面） */
    if (TK.NEWS) try { TK.NEWS.gushin(); } catch (e) { console.warn('tk gushin', e); }   /* 434：武將都能動了再排家臣具申 */
    if (TK.wildMove) TK.wildMove();   /* 412：在野武將每季移動 */
    if (TK.heroTurn) { const he = []; TK.heroTurn(he); for (const q of he) { ev.push(['', q]); const h = q.n && S.H[q.n]; if (h && h.at && S.X[h.at] && S.X[h.at].city) TK.log(h.at, { k: 'h', q }); } }
    if (TK.CL) TK.CL.turn();   /* 421：城內小事件 */ if (TK.EXP) TK.EXP.turn();   /* 422：妖氣、作亂 */   /* 412：學習、忠誠、叛逃、城的治安效果 */
    for (const f of D.F) S.F[f.id].cmd = TK.cmdMax(f.id);
    if (TK.dipTurn) { const de = []; TK.dipTurn(de); for (const q of de) ev.push(['', q]); }   /* 417：外交、通商、商路、市場、商人、電腦外交 */
  };
})();
