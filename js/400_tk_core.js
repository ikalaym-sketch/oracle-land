/* ==========================================================================
 * 神諭之地 — 400_tk_core.js
 * 版本    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 規則：資料、回合、內政、軍備、戰爭、研發、武將、外交、城內格子
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *           3310　400_tk_core
 *           3320　401_tk_data
 *           3340　403_tk_turn
 *           3350　404_tk_city
 *           3360　405_tk_army
 *           3370　406_tk_war
 *           3410　410_tk_tech
 *           3430　412_tk_hero
 *           3470　417_tk_diplo
 *           3490　420_tk_city_grid
 *           3540　425_tk_deal
 *           3560　427_tk_wall
 *           3570　428_tk_job
 *           3600　432_tk_zone
 * ========================================================================== */

/* ■ 400_tk_core
 * 說明    : 天下爭霸——模式外殼。首頁「天下爭霸」→ TK.enter()：載入資料 → G.mode＝'tenka' → 選勢力畫面。
 *           09_main 的 G.step／G.render、04_ui 的觸控／滑鼠／鍵盤，遇到 'tenka' 模式一律交給這裡（TK.step／draw／down／move／up／wheel／key）。
 *           存檔：獨立鍵 shinyu_tenka_save（test.html 用 shinyu_tenka_save_test）；_auto 每回合結束自動存一次，另有 _1～_3 三個手動欄。
 *           只在「結束回合」「手動存檔」時寫入，平常不讀寫 localStorage。本傳存檔完全不碰。
 * 依賴    : 00_core、04_ui（G.UI.toast）、09_main（G.toTitle）、401–404、413
 */
G.MOD(3310, '400_tk_core', (function () {
  'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, TST = /test\.html$/i.test(location.pathname || ''), KEY = 'shinyu_tenka_save' + (TST ? '_test' : '');
  TK.TST = TST; TK.KEY = KEY;
  TK.enter = function () {
    G.mode = 'load';
    TK.defer = true;   // 跟玩家有關的仗交給畫面（觀戰／快進）；node 模擬不設＝直接結算
    if (TK.KIT) TK.KIT.load();   // 介面元件圖（背景載，沒載好先用程式畫）
    TK.load().then(() => { TK.S = null; G.mode = 'tenka'; TK.UI.open('sel'); },
      e => { console.warn(e); G.toTitle(); G.UI.toast('天下爭霸資料載入失敗'); });
  };
  TK.exit = function () { TK.S = null; G.toTitle(); };

  /* ---------- 存檔 ---------- */
  TK.save = function (slot) { if (!TK.S) return false;
    try { localStorage.setItem(KEY + '_' + slot, JSON.stringify({ at: Date.now(), S: TK.S })); return true; } catch (e) { console.warn(e); return false; } };
  TK.peek = function (slot) { try { const o = JSON.parse(localStorage.getItem(KEY + '_' + slot) || 'null'); return o && o.S ? { at: o.at, t: o.S.t, pf: o.S.pf } : null; } catch (e) { return null; } };
  TK.restore = function (slot) { try { const o = JSON.parse((localStorage.getItem(KEY + '_' + slot) || 'null').split('命運三女神').join('兀兒德')); if (!o || !o.S || o.S.v !== 1) return false;   /* 舊存檔：三女神原本是一名武將，拆成三名（另外兩名由 412 heroFix 補上） */
    TK.S = o.S; TK.S.F[TK.S.pf].cmd = TK.cmdMax(TK.S.pf); if (TK.v5Fix) TK.v5Fix(); if (TK.techFix) TK.techFix(); if (TK.heroFix) TK.heroFix(); if (TK.dipFix) TK.dipFix(); if (TK.cityFix) TK.cityFix(); return true; } catch (e) { return false; } };

  /* ---------- 回合 ---------- */
  TK.next = function () { let ev; try { ev = TK.endTurn(); } finally { if (TK.JOB) TK.JOB.ai = 0; } if (!ev) { if (!(TK.S.pend && TK.S.pend.length)) G.UI.toast('已到第 50 年，天下爭霸結束'); return null; } TK.save('auto'); return ev; };

  /* ---------- 主迴圈、輸入轉接 ---------- */
  TK.step = () => { if (TK.UI) TK.UI.step(); };
  TK.draw = () => { if (TK.UI) { if (TK.drawIn) TK.drawIn(() => TK.UI.draw()); else TK.UI.draw(); } };
  TK.down = (p, id) => TK.UI && TK.UI.down(p, id);
  TK.move = (p, id) => TK.UI && TK.UI.move(p, id);
  TK.up = (p, id) => TK.UI && TK.UI.up(p, id);
  TK.wheel = (p, dy) => TK.UI && TK.UI.wheel(p, dy);
  TK.key = k => TK.UI && TK.UI.key(k);
})();
}));

/* ■ 401_tk_data
 * 說明    : 天下爭霸——資料載入。讀 a/tk/ 的 map／sites／factions／heroes／numbers／skills 六個 JSON，建立索引（skills＝武將招式表，2B-3b）。
 *           TK.load() → Promise（只讀一次，之後直接回快取）；TK.setData(...) 給 node 模擬直接塞資料。
 *           D.R 區（31 區：C、01–28、D 道摩領、W 風之海岸）、D.S 據點、D.F 勢力陣列、D.FB 勢力索引、D.H 武將、D.HB 武將索引、D.N 數值。
 * 依賴    : 00_core（G.VER）
 */
G.MOD(3320, '401_tk_data', (function () {
  'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK;
  let pend = null;
  TK.setData = function (map, sites, fac, heroes, num, skl, yk, tech, trt, itm) {   /* skl：武將招式表（2B-3b） */
    const D = { map, R: map.regions, S: sites, F: fac, FB: {}, H: heroes, HB: {}, N: num, RS: {} };
    fac.forEach(f => { D.FB[f.id] = f; });
    heroes.forEach(h => { D.HB[h.n] = h; });
    for (const id in sites) { const r = sites[id].r; (D.RS[r] = D.RS[r] || []).push(id); }   // 區 → 據點代號
    D.SKL = skl || {}; D.YT = (yk && yk.reg) || {}; D.T = tech || { list: [], br: [], cost: { rp: 120, tk: 1.3, lk: 1.6, gold: 150 }, kc: [0.3, 1, 1.3, 1.6, 1.9, 2.2], hk: 1.5, pri: {} }; D.TR = trt || { gen: [], sp: [], cats: {}, need: 60, learnGold: 1000, learnT: 3, max: 3, lvAt: [10, 20, 30] }; D.IT = itm || { list: [], loy: {}, max: 2 }; TK.D = D; return D;   /* T：研發（410）；TR 特性、IT 名物（412） */   /* YT：地方妖怪兵（區→種類） */
  };
  TK.load = function () {
    if (TK.D) return Promise.resolve(TK.D);
    if (pend) return pend;
    const f = n => fetch('a/tk/' + n + '.json?v=' + G.VER).then(r => { if (!r.ok) throw new Error(n + '.json ' + r.status); return r.json(); });
    pend = Promise.all(['map', 'sites', 'factions', 'heroes', 'numbers', 'skills', 'yokai', 'techs', 'traits', 'items'].map(f)).then(a => TK.setData.apply(null, a));
    pend.catch(() => { pend = null; });
    return pend;
  };
})();
}));

/* ■ 403_tk_turn
 * 說明    : 天下爭霸——開局與回合結算（純邏輯，不碰畫面；node 模擬可直接跑）。
 *           時間：一天一天過（TK.nextDay）；10 天一旬、3 旬一個月、12 個月一年，共 50 年。旬末結算收入、治安、人口、兵餉。
 *           開局：照勢力名冊分配領地；每家只有首都是城，其餘都是據點；第 14 區、風之海岸由野怪占領；在野武將隨機分散到各據點。
 *           命令數（整個勢力共用）：保底 3＋每座城 +1＋每 3 個據點 +1，上限 12；每回合重置。
 *           結算順序：AI（軍事→經濟）→ 我方委任 → 行軍與交戰（406）→ 工程推進 → 收入 → 治安 −1 → 人口成長 → 駐軍糧耗、傷兵歸隊（405）→ 命令、武將行動重置 → 回合 +1。
 *           收入：金＝商業×0.8×人口係數×治安係數×（1＋加成）；糧＝農業×1.0×…（秋季 ×2）；木石鐵＝城內伐木所／石切場／鍛冶場＋據點產出建物。
 *           AI（第 1 批只做經濟）：依性格排優先順序——治安不足先補治安，再蓋建築、升據點，最後開發。
 * 依賴    : 401_tk_data（TK.D）、404_tk_city（開發、建造、工程推進）
 */
G.MOD(3340, '403_tk_turn', (function () {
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
}));

/* ■ 404_tk_city
 * 說明    : 天下爭霸——內政（純邏輯，不碰畫面）。
 *           城（主城、分城）：農業／商業／治安／技術 4 項開發（0–1000），城內建築格（本丸 Lv1–5 → 4–8 格），本丸升級，城主，委任。
 *           據點：產出建物 Lv1–3、據點等級 Lv1–3、滿級後升分城（金 3000、木 2000、石 2000，6 回合）。
 *           每座城／據點同時只能有一項工程（x.q）。開發、建造、升級各花 1 道命令；開發要派 1 位本回合還沒行動的武將。
 *           城內建築最高 Lv5，但不能超過本丸等級（本丸 Lv3 → 建築最多 Lv3）。
 *           費用＝基礎 × 等級^1.5；工期＝等級 × 1 回合；技術值最多讓費用、工期各減 30%。
 *           開發量＝（10＋能力×0.6）×（1−目前值÷1500）×（1＋城主能力÷500）；農商治看政治、技術看智力；每次 100 金（暫定）。
 *           回傳值：成功 true；失敗回傳原因字串（介面直接顯示）。
 * 依賴    : 401_tk_data（TK.D）、403_tk_turn（TK.S 狀態）
 */
G.MOD(3350, '404_tk_city', (function () {
  'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, RES = ['gold', 'food', 'wood', 'stone', 'iron'], RN = { gold: '金', food: '糧', wood: '木', stone: '石', iron: '鐵' };
  const DEV = { agr: ['農業', 3], com: ['商業', 3], sec: ['治安', 3], tec: ['技術', 2] };   // 能力索引：統0 武1 智2 政3 魅4
  TK.RES = RES; TK.RN = RN; TK.DEV = DEV;
  const N = () => TK.D.N, X = id => TK.S.X[id], FS = f => TK.S.F[f];

  TK.cut = x => 1 - Math.min(1, ((x.dev && x.dev.tec) || 0) / 1000) * N().tecCut;   // 技術減費、減工期
  TK.lvK = lv => { const T = N().costTbl || [1, 2, 3.5, 5, 7]; return lv <= T.length ? T[Math.max(0, lv - 1)] : T[T.length - 1] + (lv - T.length) * 2; };   /* 升級倍率表：Lv1 1、Lv2 2、Lv3 3.5、Lv4 5、Lv5 7 */
  TK.costOf = function (base, lv, x, bk) { const k = TK.lvK(lv) * (bk || 1) * (x ? TK.cut(x) : 1), o = {};   /* 升級費＝基本×倍率表（本丸、兵營、工坊另 ×bldK） */ for (const r in base) o[r] = Math.round(base[r] * k); return o; };
  TK.timeOf = (lv, x) => Math.max(1, Math.round(lv * (x ? TK.cut(x) * (1 - (TK.cv ? TK.cv(x, 'buildT') : 0)) * (1 - Math.min(0.5, TK.bonus(x, 'buildT'))) : 1)) - (x && TK.ZONE && TK.ZONE.fn(x, 'buildFast') ? 1 : 0));   /* 432 瓦屋根座：工期 −1 */   /* 瓦窯 */   /* 匠心：城主 */
  TK.afford = (f, c) => RES.every(r => (FS(f).res[r] || 0) >= (c[r] || 0));
  TK.pay = (f, c) => { const s = FS(f).res; for (const r in c) s[r] -= c[r]; };
  TK.costTxt = c => RES.filter(r => c[r]).map(r => RN[r] + c[r]).join(' ');
  TK.slots = x => ((N().city && N().city.cap) || N().slots)[x.hm || 1] || 6;   /* 建築上限（420 城內格子：6／9／12／15／18） */
  TK.own = (x, f) => x && x.o === f;
  /* 同時施工：城＝本丸 Lv1 5 個、每級 +1（Lv5 9 個）；據點 1 個。新建、升級都算一個。x.qs＝工程清單，x.q＝第一項（舊畫面相容） */
  TK.qs = x => { if (!x.qs) x.qs = x.q ? [x.q] : []; x.q = x.qs[0] || null; return x.qs; };   /* r3.825：清單 x.qs 是唯一依據；x.q 只是顯示用的第一項（原本讀檔後 x.q 與 qs[0] 變成兩個物件，被當成新工程塞回清單＝重複完工、升城反覆初始化） */
  TK.qMax = x => (x.city ? 4 + Math.min(5, x.hm || 1) : 1);
  TK.qFull = x => TK.qs(x).length >= TK.qMax(x);
  TK.qAdd = (x, j) => { TK.qs(x).push(j); x.q = x.qs[0]; };
  TK.qBld = (x, i) => TK.qs(x).find(q => (i === -1 ? q.k === 'hm' : q.k === 'b' && q.i === i)) || null;   /* 這棟建築正在施工的那一項 */
  TK.qTile = (x, t) => TK.qs(x).find(q => q.k === 'b' && q.to === 1 && q.t === t) || null;   /* 這一格正在新建的那一項 */
  TK.freeSlot = x => { if (x.b.filter(Boolean).length + TK.qs(x).filter(q => q.k === 'b' && q.to === 1).length + (TK.ZONE ? TK.ZONE.lmCount(x) : 0) >= TK.slots(x)) return -1; return TK.freeIdx(x); };
  /* r3.823：同一回合排好幾棟新建築，各自要拿不同的編號（原本都拿到同一格，完工時互相蓋掉） */
  TK.freeIdx = (x, skip) => { const used = new Set(TK.qs(x).filter(q => q.k === 'b' && q.to === 1 && q !== skip).map(q => q.i)); for (let j = 0; ; j++) if (!x.b[j] && !used.has(j)) return j; };   /* 陣列索引只是編號，位置在 b.t */

  function useCmd(f) { const s = FS(f); if (s.cmd <= 0) return '命令不足'; s.cmd--; return true; }
  function chk(f, x, c) { if (!TK.own(x, f)) return '不是自己的領地'; if (TK.qFull(x)) return '同時施工已滿（' + TK.qs(x).length + '／' + TK.qMax(x) + '）'; if (FS(f).cmd <= 0) return '命令不足'; if (!TK.afford(f, c)) return '資源不足：' + TK.costTxt(c); return true; }

  /* ---------- 開發 ---------- */
  TK.devGain = function (x, item, hn, deleg) { const st = TK.hs(hn), n = N().dev, si = DEV[item][1], cur = x.dev[item];
    const lord = x.lord && TK.D.HB[x.lord] ? TK.hs(x.lord)[si] : 0, k = 1 + TK.hv(hn, 'dev_' + item, 'a') + TK.cv(x, 'cityDev') + (deleg ? TK.hv(hn, 'delegK', 'a') : 0);   /* 農才等、宰相、能吏 */
    const sec = item === 'sec', cap = TK.devCap(item), soft = sec ? (n.secSoft || 150) : n.soft, kk = sec ? (n.secK || 1) : (n.knee && cur >= n.knee ? n.kneeK : 1);   /* 治安另算；農商技 400 以上效益減半 */
    return Math.max(0, Math.min(cap - cur, Math.round(((sec ? n.secBase || n.base : n.base) + st[si] * (sec ? n.secKs || n.k : n.k)) * kk * (1 - cur / soft) * (1 + lord / n.lordK) * k))); };
  /* 賞賜人民：花金或糧，治安上升（高治安效果減半），同城 rwCd 回合一次，用 1 指令 */
  TK.reliefCost = (x, res) => { const r = N().reward; return Math.max(r.min, Math.round(x.pop / 10000 * r.per * (res === 'food' ? r.foodK : 1))); };
  TK.reliefGain = x => { const r = N().reward; return Math.min(TK.devCap('sec') - x.dev.sec, Math.round(r.sec * (x.dev.sec >= r.half ? 0.5 : 1))); };
  TK.reliefWait = x => (x.rwT == null ? 0 : TK.dLeft(x.rwT + N().reward.cd));   /* 還要幾天 */
  TK.reliefAmt = (x, res, amt) => { const r = N().reward, base = TK.reliefCost(x, res); return Math.max(0, Math.min(TK.devCap('sec') - x.dev.sec, Math.round(r.sec * (x.dev.sec >= r.half ? 0.5 : 1) * Math.sqrt(amt / base)))); };   /* r3.826：自訂金額（每 100 一級，最多 1000）：治安按金額開根號遞減（花 4 倍錢＝2 倍效果） */
  TK.relief = function (f, id, res, amt) { const x = X(id); if (!TK.own(x, f) || !x.city) return '只有城可以賞賜';
    if (TK.reliefWait(x) > 0) return '剛賞賜過（' + TK.reliefWait(x) + ' 日後）'; if (TK.reliefGain(x) <= 0) return '治安已滿';
    const c = amt || TK.reliefCost(x, res); if (amt && TK.reliefAmt(x, res, amt) <= 0) return '金額太少'; if ((FS(f).res[res] || 0) < c) return '資源不足：' + TK.RN[res] + c; const u = useCmd(f); if (u !== true) return u;
    FS(f).res[res] -= c; const g = amt ? TK.reliefAmt(x, res, amt) : TK.reliefGain(x); x.dev.sec += g; x.rwT = TK.S.t; if (f === TK.S.pf) TK.log(id, { k: 'rew', res, c, g }); return true; };
  TK.dev = function (f, id, item, hn, free) {
    const x = X(id), n = N().dev, hs = TK.S.H[hn];
    if (!TK.own(x, f) || !x.city) return '只有城可以開發';
    if (!hs || hs.f !== f || hs.busy) return '武將正在忙';
    if (x.dev[item] >= TK.devCap(item)) return '已達上限'; if (TK.prepOn && TK.prepOn(x)) return '備戰中，暫停開發';
    if (FS(f).res.gold < n.cost) return '資源不足：金' + n.cost;
    if (!free) { const u = useCmd(f); if (u !== true) return u; }
    FS(f).res.gold -= n.cost; const g = TK.devGain(x, item, hn, free); hs.busy = 1; TK.JOB.add({ n: hn, f, k: 'dev', id, item, v: g, si: DEV[item][1], quiet: !!free }); if (f === TK.S.pf) TK.log(id, { k: 'dev', hn, item, g });   /* 428：下回合才入帳 */
    return true; };

  /* ---------- 城內建築 ---------- */
  TK.bldCost = (k, lv, x) => { const c = TK.costOf(N().bld[k].c, lv, x, (N().bldK || {})[k]), z = k === 'kobo' && x && TK.ZONE ? TK.ZONE.val(x, 'costK') : 0; if (z) for (const r in c) c[r] = Math.round(c[r] * (1 - z)); return c; };   /* 432 座町：工坊費 */
  TK.build = function (f, id, slot, k, free, tile, sup) {   /* sup＝監工武將（428） */   // 蓋新建物（Lv1）；tile＝格子鍵（省略＝420 自動挑位置）
    const x = X(id), b = N().bld[k]; if (!x || !x.city) return '只有城可以蓋';
    if (!b || k === 'honmaru') return '無此建物';
    slot = TK.freeSlot(x); if (slot < 0) return '建築已達上限（本丸 Lv' + x.hm + '：' + TK.slots(x) + ' 棟）';
    if (TK.CG) { tile = tile || TK.CG.best(id, k); if (!tile) return '沒有可以蓋的格子'; const [ti, tj] = TK.CG.unkey(tile), ok = TK.CG.can(id, ti, tj, k); if (ok !== true) return ok; }
    if (b.port && !TK.D.S[id].port) return '港口只能蓋在臨海的城';
    const c = TK.bldCost(k, 1, x), ok = free ? (TK.own(x, f) && !TK.qFull(x) && TK.afford(f, c) ? true : '無法建造') : chk(f, x, c); if (ok !== true) return ok;
    if (sup && !supOk(f, sup)) return '監工的武將正在忙';
    if (!free) useCmd(f); TK.pay(f, c); const q = { k: 'b', i: slot, b: k, to: 1, left: TK.timeOf(1, x), t: tile }; TK.qAdd(x, q); if (TK.CG && TK.CG.autoRoad) TK.CG.autoRoad(id, tile); TK.JOB.sup(f, q, sup, c); if (f === TK.S.pf) TK.log(id, { k: 'bst', b: k }); return true; };
  const supOk = (f, n) => { const h = TK.S.H[n]; return !!(h && h.f === f && !h.busy && !h.arm && !h.learn && !h.cap); };
  TK.upBld = function (f, id, slot, free, sup) {   // 升級格子裡的建物；slot = -1 表示本丸
    const x = X(id); if (!x || !x.city) return '只有城可以升級';
    const k = slot < 0 ? 'honmaru' : x.b[slot] && x.b[slot].k, b = N().bld[k]; if (!b) return '格子是空的';
    const lv = slot < 0 ? x.hm : x.b[slot].lv; if (lv >= b.max) return '已達最高等級';
    if (slot >= 0 && lv >= x.hm) return '建築等級不能超過本丸（本丸 Lv' + x.hm + '）'; if (slot < 0 && !x.cap && lv >= ((N().toCity || {}).hmMax || 3)) return '分城的本丸最高 Lv' + ((N().toCity || {}).hmMax || 3); { const gt = TK.bldGate(x, k, lv + 1); if (gt) return gt; }   // 本丸幾級，城內建築最多升到幾級
    const c = TK.bldCost(k, lv + 1, x), ok = free ? (TK.own(x, f) && !TK.qFull(x) && !TK.qBld(x, slot < 0 ? -1 : slot) && TK.afford(f, c) ? true : '無法升級') : TK.qBld(x, slot < 0 ? -1 : slot) ? '這棟正在施工' : chk(f, x, c); if (ok !== true) return ok;
    if (sup && !supOk(f, sup)) return '監工的武將正在忙';
    if (!free) useCmd(f); TK.pay(f, c); const q = { k: slot < 0 ? 'hm' : 'b', i: slot, b: k, to: lv + 1, left: TK.timeOf(lv + 1, x) }; TK.qAdd(x, q); TK.JOB.sup(f, q, sup, c); if (f === TK.S.pf) TK.log(id, { k: 'ust', b: k, to: lv + 1 }); return true; };

  /* ---------- 據點 ---------- */
  TK.pbCost = (lv, x) => TK.costOf(N().siteBld.c, lv, x);
  TK.lvCost = (lv, x) => TK.costOf(N().siteLv.c, lv, x);
  TK.upPb = function (f, id, free, sup) { const x = X(id); if (x.pb >= N().siteBld.max) return '已達最高等級';
    const c = TK.pbCost(x.pb + 1, x), ok = free ? (TK.own(x, f) && !TK.qFull(x) && TK.afford(f, c) ? true : '無法建造') : chk(f, x, c); if (ok !== true) return ok;
    if (sup && !supOk(f, sup)) return '監工的武將正在忙'; if (!free) useCmd(f); TK.pay(f, c); const q = { k: 'pb', to: x.pb + 1, left: TK.timeOf(x.pb + 1, x) }; TK.qAdd(x, q); TK.JOB.sup(f, q, sup, c); return true; };
  TK.upLv = function (f, id, free, sup) { const x = X(id); if (x.city) return '已經是城'; if (x.lv >= N().siteLv.max) return '已達最高等級';
    const c = TK.lvCost(x.lv + 1, x), ok = free ? (TK.own(x, f) && !TK.qFull(x) && TK.afford(f, c) ? true : '無法升級') : chk(f, x, c); if (ok !== true) return ok;
    if (sup && !supOk(f, sup)) return '監工的武將正在忙'; if (!free) useCmd(f); TK.pay(f, c); const q = { k: 'lv', to: x.lv + 1, left: TK.timeOf(x.lv + 1, x) }; TK.qAdd(x, q); TK.JOB.sup(f, q, sup, c); return true; };
  TK.toCity = function (f, id, free, sup) { const x = X(id), n = N().toCity; if (x.city) return '已經是城'; if (x.lv < N().siteLv.max) return '據點等級要先升滿（Lv' + N().siteLv.max + '）'; if (TK.regCities(id) >= (n.perReg || 3)) return '這一區已經有 ' + (n.perReg || 3) + ' 座城';
    const ok = free ? (TK.own(x, f) && !TK.qFull(x) && TK.afford(f, n.c) ? true : '無法升城') : chk(f, x, n.c); if (ok !== true) return ok;
    if (sup && !supOk(f, sup)) return '監工的武將正在忙'; if (!free) useCmd(f); TK.pay(f, n.c); const q = { k: 'city', left: n.t }; TK.qAdd(x, q); TK.JOB.sup(f, q, sup, n.c); return true; };
  /* 同一區的城數（含升城中） */
  TK.regCities = id => (TK.D.RS[TK.D.S[id].r] || []).filter(q => X(q).city || TK.qs(X(q)).some(z => z.k === 'city')).length;
  /* 據點領主（v5）：派武將駐守據點，不花命令；每回合自動升據點產出和等級（費用照付，留 reserve），武將得經驗（403） */
  TK.setRyo = function (f, id, hn) { const x = X(id); if (!TK.own(x, f) || x.city) return '只有據點可以派領主';
    if (hn) { const h = TK.S.H[hn]; if (!h || h.f !== f) return '不是我方武將'; if (h.arm) return '出征中'; if (h.cap) return '被俘中'; if (h.mv) return '調任途中'; if (h.learn) return '學習中'; if (h.away > TK.S.t) return '請假中'; if (TK.isLord && TK.isLord(hn)) return '勢力主不能當領主';
      for (const k in TK.S.X) if (TK.S.X[k].lord === hn && k !== id) { if (TK.S.X[k].city) return hn + ' 是' + (TK.MAP ? TK.MAP.siteName(k) : '別城') + '的城主'; TK.S.X[k].lord = ''; }
      if (h.at !== id) { if (f === TK.S.pf) { if (h.busy) return '正在忙別的差事'; const et = TK.moveEta(h.at, id); if (!et) return '到不了'; h.mv = { to: id, dd: TK.day() + et, d0: TK.day(), from: h.at }; h.busy = 1; } else h.at = id; } }   /* 玩家：要走過去（同調任，不花命令） */
    x.lord = hn || ''; return true; };
  TK.siteLords = function () { const S = TK.S; for (const id in S.X) { const x = S.X[id]; if (!x.o || x.city || !x.lord) continue; const h = S.H[x.lord]; if (!h || h.f !== x.o || h.cap || h.dead) { x.lord = ''; continue; } if (h.arm || h.mv || TK.qFull(x)) continue;
      const R = FS(x.o).res, keep = (TK.reserve ? TK.reserve(x.o).gold : 0) + 300; if (x.pb < N().siteBld.max) { if (R.gold > keep + TK.pbCost(x.pb + 1, x).gold) TK.upPb(x.o, id, 1); } else if (x.lv < N().siteLv.max && R.gold > keep + TK.lvCost(x.lv + 1, x).gold) TK.upLv(x.o, id, 1); } };
  /* 遷都：花 1 道命令＋金；12 回合內不能再遷；全勢力城治安 −5 */
  TK.moveCap = function (f, id) { const S = TK.S, x = X(id), s = FS(f), c = (N().capMove && N().capMove.c) || { gold: 2000 }; if (!TK.own(x, f) || !x.city) return '只有城可以當主城'; if (x.cap) return '已經是主城';
    if ((s.capT === undefined ? -99 : s.capT) > S.t - 12) return '遷都後四個月內不能再遷'; if (s.cmd <= 0) return '命令不足'; if (!TK.afford(f, c)) return '資源不足：' + TK.costTxt(c);
    s.cmd--; TK.pay(f, c); const o = X(s.capId); if (o) o.cap = 0; x.cap = 1; x.dl = ''; s.capId = id; s.capT = S.t;   /* r3.825：主城直轄：新主城原本的委任停掉（不然看不到方針卻還在自動花錢） */ for (const k of TK.citiesOf(f)) X(k).dev.sec = Math.max(0, X(k).dev.sec - 5); if (f === S.pf) TK.log(id, { k: 'cap' }); return true; };
  TK.makeCity = function (x) { const lord0 = x.lord; x.city = 1; x.hm = 1; x.b = []; x.dev = { agr: 100, com: 100, sec: 60, tec: 50 }; x.lord = lord0 || ''; x.dl = ''; if (TK.CG) { const id = TK.CG.idOf(x); if (id) TK.CG.fix(id); } };

  /* 還要幾天完工（剛下令還沒排日期的看工期） */
  TK.qDays = q => (q.dd != null ? Math.max(1, q.dd - TK.day()) : Math.max(1, q.left || 1) * 10); TK.qTot = q => Math.max(TK.qDays(q), (q.t0 != null && q.dd != null ? q.dd - q.t0 : 0));
  /* ---------- 工程推進（403 每天呼叫；q.dd＝完工的那一天） ---------- */
  TK.workStep = function (x) { const L = TK.qs(x); if (!L.length) return []; const done = [];   /* 所有工程同時推進；回傳這回合完工的清單 */
    for (const q of L.slice()) { if (q.dd == null) q.dd = TK.day() + Math.max(1, q.left || 1) * 10; if (q.dd > TK.day()) continue; L.splice(L.indexOf(q), 1); done.push(q);
      if (q.k === 'b') { if (q.to === 1) { if (x.b[q.i]) q.i = TK.freeIdx(x, q); x.b[q.i] = { k: q.b, lv: 1, t: q.t }; }   /* 舊存檔：編號撞到就換一個空的 */ else if (x.b[q.i]) x.b[q.i].lv = q.to; }
      else if (q.k === 'hm') x.hm = q.to;
      else if (q.k === 'pb') x.pb = q.to;
      else if (q.k === 'lv') x.lv = q.to;
      else if (q.k === 'city') TK.makeCity(x);
      else if (q.k === 'lm' && TK.ZONE) TK.ZONE.done(x, q); }
    x.q = L[0] || null; return done; };

  /* ---------- 城主、委任 ---------- */
  TK.setLord = function (f, id, hn) { const x = X(id); if (!TK.own(x, f) || !x.city) return '只有城可以設城主';
    if (hn) { const h = TK.S.H[hn]; if (!h || h.f !== f) return '不是我方武將'; if (h.arm) return '出征中，回城後才能就任'; if (h.cap) return '被俘中';   /* r3.825 */ if (h.mv) return '調任途中，到任後才能任命';
      if (f === TK.S.pf && h.at !== id) return hn + ' 不在這座城，要先調任';   /* r3.826：玩家任命不再瞬間移動（交接文件風險 1）；電腦勢力照舊 */
      for (const k in TK.S.X) if (TK.S.X[k].lord === hn && k !== id) { TK.S.X[k].lord = ''; TK.S.X[k].dl = ''; } h.at = id; }   /* 原城的委任一併清掉 */
    x.lord = hn || ''; if (!x.lord) x.dl = ''; if (hn && f === TK.S.pf) TK.log(id, { k: 'lord', hn }); return true; };
  TK.DL = ['', '內政', '軍事', '均衡'];
  TK.dlTxt = x => { const o = x.od || {}, w = { aid: '支援主公', fac: '攻打' + ((TK.D.FB[o.t] || {}).n || ''), reg: '往' + ((TK.D.R[o.t] || {}).n || '') }[o.k] || ''; return [x.dl || '', w].filter(Boolean).join('・') || '不委任'; };
  TK.setDeleg = function (f, id, dl) { const x = X(id); if (!TK.own(x, f) || !x.city) return '只有城可以委任'; if (x.cap) return '主城不能委任'; if (dl && !x.lord) return '要先任命城主'; x.dl = dl; return true; };
  /* ---------- 委任：城主照方針做事 ----------
   * 經營 x.dl＝內政／軍事／均衡；出兵 x.od（406）。每回合：①支援附近受威脅的據點 ②照出兵方針出征 ③有空工位就開工（不佔本人）④本人做一件事（開發、操練、築防）。
   * x.dlL＝近況 [回合, 做了什麼]，最多 12 筆；沒動作寫原因 */
  const ECOB = ['ichi', 'ta', 'souko', 'jinja', 'bassai', 'ishi', 'kaji', 'kenkyu', 'shuku'], MILB = ['heiei', 'kobo', 'kojo', 'yagura', 'umaya', 'shuren'];
  const lack = (f, c) => { const R = FS(f).res, L = Object.keys(c || {}).filter(r => (R[r] || 0) < c[r]).map(r => TK.RN[r] + ' ' + Math.ceil(c[r] - (R[r] || 0))); return L.length ? '缺' + L.join('、') : ''; };
  TK.delegStep = function (f, id) { const x = X(id), h = x.lord && TK.S.H[x.lord], od = x.od && x.od.k !== 'hold'; if (!h || x.cap || (!x.dl && !od)) return;
    const rep = [], why = [], R9 = FS(f).res, hold = Math.min(R9.gold, x.dlk || 0); R9.gold -= hold;   /* 保留金：先拿開，城主只能用剩下的 */
    try { if (TK.dlDef) rep.push(...TK.dlDef(f, id)); if (od && TK.dlWar) { const w = TK.dlWar(f, id); if (w && w[0] === 1) rep.push(w[1]); else if (w) x.dlw9 = w; else x.dlw9 = ''; } else x.dlw9 = '';
      if (x.dl) { const mil = x.dl === '軍事' || (x.dl === '均衡' && TK.S.t % 2); dlWorks(f, id, x, mil, rep, why); if (!h.busy && !h.arm && !h.mv && !h.learn && !(h.away > TK.S.t)) dlSelf(f, id, x, mil, rep, why); } } finally { R9.gold += hold; }
    x.dlwhy = rep.length ? '' : why[0] || (h.arm ? '城主出征中' : x.dl ? '該做的都做完了' : ''); const L = x.dlL || (x.dlL = []), t = rep.length ? rep.join('、') : x.dlwhy; if (t && !(L.length && !rep.length && L[L.length - 1][1] === t)) L.push([TK.S.t, t]); if (L.length > 12) L.shift(); };
  /* 開工：還沒有的建築 → 升級 → 本丸 → 組合町 → 附近據點 */
  function dlWorks(f, id, x, mil, rep, why) { const R = FS(f).res, keep = (TK.reserve ? TK.reserve(f).gold : 0) + 300, L = mil ? MILB : ECOB, nm = k => N().bld[k].n, W0 = [];
    const one = () => { if (TK.qFull(x)) { W0.push('工位都在施工'); return ''; } if (R.gold < keep + 200) { W0.push('錢不夠（要留 ' + Math.round(keep) + ' 發餉）'); return ''; }
      const has = k => x.b.some(b => b && b.k === k) || TK.qs(x).some(q => q.b === k), e = TK.freeSlot(x);
      if (e >= 0) for (const k of L) { if (has(k)) continue; if (TK.build(f, id, e, k, 1) === true) return '蓋' + nm(k); const c = lack(f, TK.bldCost(k, 1, x)); if (c) W0.push('蓋' + nm(k) + c); }
      const U = x.b.map((b, i) => [b, i]).filter(q => q[0] && L.includes(q[0].k) && q[0].lv < Math.min(5, x.hm) && !(TK.bldGate && TK.bldGate(x, q[0].k, q[0].lv + 1)) && !TK.qBld(x, q[1])).sort((a, b) => a[0].lv - b[0].lv);
      if (U.length) { const b = U[0][0]; if (TK.upBld(f, id, U[0][1], 1) === true) return nm(b.k) + '升 Lv' + (b.lv + 1); W0.push('升' + nm(b.k) + (lack(f, TK.bldCost(b.k, b.lv + 1, x)) || '還不行')); }
      const mx = (N().toCity || {}).hmMax || 3; if (x.hm < mx && !TK.qBld(x, -1)) { if (TK.upBld(f, id, -1, 1) === true) return '本丸升 Lv' + (x.hm + 1); W0.push('升本丸' + (lack(f, TK.bldCost('honmaru', x.hm + 1, x)) || '還不行')); }
      if (e >= 0 && TK.ZONE && R.gold > keep + 1000) { const z = TK.ZONE.aiNext(f, id, mil ? 'war' : 'calm'); if (z && z[1] && TK.build(f, id, e, z[0], 1, z[1]) === true) return '蓋' + nm(z[0]); } return ''; };
    for (let n = 0; n < 2; n++) { const r = one(); if (!r) break; rep.push(r); }
    if (TK.dlGroup) for (const q of TK.dlGroup(f, id)) { if (q === id || rep.length > 2) continue; const y = X(q); if (y.city || y.lord || TK.qFull(y) || R.gold < keep + 600) continue; const sn = TK.MAP ? TK.MAP.siteName(q) : q; if (y.pb < N().siteBld.max ? TK.upPb(f, q, 1) === true : y.lv < N().siteLv.max && TK.upLv(f, q, 1) === true) { rep.push(sn + '擴建'); break; } }
    why.push(...W0); }
  /* 城主本人：治安太低先安民；內政＝開發做得最少的；軍事＝操練 → 築防 → 安民 */
  function dlSelf(f, id, x, mil, rep, why) { const hn = x.lord, S = TK.S, R = FS(f).res, rv = TK.reserve ? TK.reserve(f).gold : 0, sec = x.dev.sec, dv = it => { if (x.dev[it] >= TK.devCap(it)) return false; const r = TK.dev(f, id, it, hn, 1); if (r === true) rep.push('開發' + TK.DEV[it][0]); return r === true; };
    if (sec < (mil ? 45 : 60) && dv('sec')) return;
    const G9 = () => { const G = [id].concat((TK.dlGroup ? TK.dlGroup(f, id) : []).filter(q => q !== id)), q = G.filter(z => X(z).def && X(z).def.lv < TK.defCap(z)).sort((a, b) => X(a).def.lv - X(b).def.lv || (b === id) - (a === id))[0]; if (q && R.gold > rv + 1000 && TK.fortify(f, q, 'gold', 500, hn, 1) === true) { rep.push((q === id ? '' : TK.MAP ? TK.MAP.siteName(q) : '') + '築防'); return true; } return false; };
    if (mil) { if (S.t % 3 === 0 && G9()) return; const lv = FS(f).lv, k = TK.heiei(x) ? Object.keys(x.tr).filter(q => x.tr[q] > 0 && lv[q] < TK.lvCap(f, q)).sort((a, b) => lv[a] - lv[b] || x.tr[b] - x.tr[a])[0] : null; if (k && TK.train(f, id, k, hn, 1) === true) { rep.push('操練' + TK.ttName(k)); return; }
      if (G9()) return;
      if (sec < 85 && dv('sec')) return; why.push(!TK.heiei(x) ? '還沒有兵營' : '兵種練到上限，要升兵營'); return; }
    const it = ['agr', 'com', 'sec', 'tec'].filter(q => x.dev[q] < TK.devCap(q)).sort((a, b) => x.dev[a] / TK.devCap(a) - x.dev[b] / TK.devCap(b))[0];   /* 治安滿分 100、其他滿分 1000：比「做到幾成」 */ if (it) { if (!dv(it)) why.push('開發的錢不夠'); } else why.push('開發都滿了'); }
})();
}));

/* ■ 405_tk_army
 * 說明    : 天下爭霸——軍備（純邏輯，不碰畫面）。數值在 numbers.json 的 mil（全部暫定，等平衡時一起調）。
 *           兵種 6 種：槍 yari、盾 tate、弓 yumi、鐵砲 teppo、忍者 nin、武者 musha；1 隊＝100 兵。
 *           駐軍：每個據點 x.tr＝{兵種: 隊數}；傷兵 x.wd＝[[兵種, 隊數, 剩幾回合]]，到期併回。
 *           補兵（v5）：每回合自動，只有有兵營的城；每城每回合「兵營等級 ×（3＋募兵科技）」隊，收募兵費，不扣人口、不花命令；全軍上限＝各地 人口×治安÷600＋兵營每級 10 隊。
 *           訓練：兵種等級全勢力共用（Lv1–5，每級隊伍生命 +5%）；經驗＝統率＋兵營等級×20；上限＝勢力最高兵營等級；花 1 道命令＋1 位武將。
 *           城防：投入資源，每 100 得 20×（1＋（政＋智）÷200）經驗，每 500 升 1 級；上限 城 Lv5、村莊（金糧）Lv2、資源地（木石鐵）Lv1。
 *           糧耗：駐軍每隊每回合 2 糧；糧不夠時各據點駐軍逃散 10%。
 *           科技（410）：募兵＝徵兵上限、全石牆＝村莊／資源地城防上限 Lv4、練兵法／兵主＝兵種等級上限、方陣＝訓練經驗、補天＝城牆修復、本草＝傷兵早歸隊。
 * 依賴    : 401_tk_data、403_tk_turn、404_tk_city
 */
G.MOD(3360, '405_tk_army', (function () {
  'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, MN = () => TK.D.N.mil, X = id => TK.S.X[id], FS = f => TK.S.F[f];
  TK.TT = ['yari', 'tate', 'yumi', 'teppo', 'nin', 'musha'];
  TK.ttName = k => MN().types[k].n;
  TK.teams = tr => { let s = 0; for (const k in tr || {}) s += tr[k] || 0; return s; };
  TK.addTr = (a, b, k) => { if (k === undefined || k === null) k = 1; if (!(k > 0)) { for (const t in a) if (a[t] <= 0) delete a[t]; return a; }   /* r3.825：倍率 0＝不加（原本 k || 1 把 0 當成 1：零回收率也把陣亡、敵損收回） */
    for (const t in b) a[t] = (a[t] || 0) + Math.round(b[t] * k); for (const t in a) if (a[t] <= 0) delete a[t]; return a; };
  TK.heiei = x => (x && x.b || []).reduce((m, b) => (b && b.k === 'heiei' ? Math.max(m, b.lv) : m), 0);
  TK.recruitCap = (f, x) => TK.heiei(x) * (MN().recruitK + TK.TV(f, 'recruit') * MN().bosyuPerLv) + Math.round(TK.bonus(x, 'rec')); TK.recruitCapZ = (f, x) => Math.round(TK.recruitCap(f, x) * (1 + (TK.ZONE ? TK.ZONE.val(x, 'cap') : 0)));   /* 馬廄、驛馬廄；432 練兵場 */   /* 募兵（410） */
  TK.recruitLeft = (f, id) => Math.max(0, TK.recruitCapZ(f, X(id)) - (X(id).rc || 0));
  TK.troopCost = (k, n, f) => { const c = MN().types[k].c, o = {}, ic = f ? 1 - TK.TV(f, 'ironCut') : 1, ck = MN().costK || 1; for (const r in c) o[r] = Math.round(c[r] * ck * n * (r === 'iron' ? ic : 1)); return o; };   /* 兵主：鐵消耗；costK 募兵費倍率 */
  /* 兵餉：每 payEvery 回合發一次，每隊依兵種（駐軍＋出征中） */
  TK.payOf = function (f) { const P = MN().pay || {}, add = tr => { let s = 0; for (const k in tr || {}) s += (tr[k] || 0) * (P[k] || P._ || 0); return s; }; let g = 0; for (const id of TK.sitesOf(f)) g += add(X(id).tr); for (const a of TK.S.A) if (a.f === f) g += add(a.tr); return Math.round(g * (1 - (TK.TV ? TK.TV(f, 'payCut') : 0))); };   /* 兵主：鐵消耗 */
  TK.siteKind = id => X(id).city ? 'city' : '金糧'.includes(TK.D.S[id].prod) ? 'village' : 'res';
  TK.defCap = id => { const k = TK.siteKind(id), c = MN().defCap[k]; return k !== 'city' && TK.TV(X(id).o, 'siteDef') ? Math.max(c, 4) : c; };   /* 全石牆：村莊、資源地上限 Lv4 */

  /* 開局駐軍（403 newGame 之後呼叫） */
  TK.initArmy = function () { const S = TK.S, st = MN().start;
    S.A = []; S.P = []; S.pend = []; S.aid = 1;
    for (const f in S.F) { S.F[f].lv = {}; S.F[f].xp = {}; S.F[f].tech = S.F[f].tech || {}; for (const k of TK.TT) { S.F[f].lv[k] = 1; S.F[f].xp[k] = 0; } }
    for (const id in S.X) { const x = S.X[id]; x.def = { lv: 1, xp: 0 }; x.wd = []; x.rc = 0;
      x.tr = Object.assign({}, x.cap ? st.cap : x.o ? st.site : st.wild); } };

  /* 舊存檔換算（v5）：人口 ×10；部隊補出征糧欄位。新局直接標記 */
  TK.v5Fix = function (fresh) { const S = TK.S; if (!S || S.v5) return; if (!fresh) { for (const id in S.X) { const x = S.X[id]; x.pop = Math.round((x.pop || 0) * 10); } for (const a of S.A || []) { a.fx = a.fx || MN().ration.base; a.fd = a.fx; delete a.ns; } } S.v5 = 1; };
  /* ---------- 自動補兵（v5） ----------
   * 上限 levyTot＝Σ 城、據點（人口×治安÷popK÷100）＋兵營等級×heiei（常備兵制加成）；全軍＝駐軍＋出征＋傷兵。
   * 兵種照 F.mix（玩家在募兵頁調；電腦照性格），缺最多的先補；錢糧不夠發餉、吃飯就先停。F.recOff＝玩家暫停補兵。 */
  const MIX0 = { war: { musha: 2, yari: 2, teppo: 1 }, plot: { nin: 1, yumi: 2, yari: 2 }, calm: { yari: 2, tate: 1, yumi: 2 }, guard: { tate: 2, yumi: 2, yari: 1 } };
  TK.mixOf = f => { const F = FS(f); return F.mix || (F.mix = Object.assign({}, MIX0[TK.D.FB[f].pers] || MIX0.calm)); };
  TK.levy = function (id) { const x = X(id), L = MN().levy; if (!x || !x.o) return 0; let sec = L.siteSec; if (x.city) sec = x.dev.sec; else { const c = (TK.D.RS[TK.D.S[id].r] || []).find(q => X(q).city && X(q).o === x.o); if (c) sec = X(c).dev.sec; }
    return Math.round(x.pop * sec / L.popK / 100 + (x.city ? TK.heiei(x) * L.heiei * (1 + TK.polV(x.o, 'jobi')) : 0)); };
  TK.levyTot = f => TK.sitesOf(f).reduce((a, id) => a + TK.levy(id), 0);
  TK.armyTot = function (f) { let s = 0; for (const id of TK.sitesOf(f)) { s += TK.teams(X(id).tr); for (const w of X(id).wd || []) s += w[1]; } for (const a of TK.S.A) if (a.f === f) s += TK.teams(a.tr); return s; };
  TK.recSpd = (f, x) => Math.round(TK.recruitCapZ(f, x) * (1 + TK.polV(f, 'toji') + (TK.cv(x, 'recNoSec') ? 0.2 : 0) + (TK.ZONE && TK.ZONE.fn(x, 'noSecRec') ? 0.2 : 0)));   /* 湯治療法、撫民城主、足輕大將長屋 */
  function recCost(f, x, k) { const c = TK.troopCost(k, 1, f); if (TK.ZONE) { const zk = 1 - TK.ZONE.val(x, 'recC') - (k === 'teppo' || k === 'tate' ? TK.ZONE.val(x, 'costW') : 0); if (zk < 1) for (const r in c) c[r] = Math.round(c[r] * zk); } return c; }
  TK.recCost = recCost;
  TK.autoRec = function (f) { const F = FS(f), m = MN(); F.recW = ''; for (const id of TK.citiesOf(f)) X(id).rc = 0; if (!F.alive) return; if (F.recOff) { F.recW = '補兵已暫停'; return; }
    let room = TK.levyTot(f) - TK.armyTot(f); if (room <= 0) { F.recW = '兵力已到上限'; return; }
    const B = TK.budget(f), P = m.pay || {}, pe = m.payEvery || 3, mix = TK.mixOf(f), keep = TK.payOf(f) + TK.polCost(f); let g = B.g - TK.polCost(f) / pe + F.res.gold / 40, fo = B.f + F.res.food / 40;   /* 每回合淨收入＋存糧分 40 回合花，新兵的餉、糧要付得起 */
    const cnt = {}; for (const k of TK.TT) cnt[k] = 0; for (const id of TK.sitesOf(f)) for (const k in X(id).tr) cnt[k] += X(id).tr[k]; for (const a of TK.S.A) if (a.f === f) for (const k in a.tr) cnt[k] += a.tr[k];
    for (const id of TK.citiesOf(f).sort((a, b) => TK.teams(X(a).tr) - TK.teams(X(b).tr))) { const x = X(id); if (TK.besieger && TK.besieger(id)) continue;   /* 被圍住：補不進兵 */ let n = Math.min(TK.recSpd(f, x), room, TK.garCap(x) - TK.teams(x.tr)); if (!TK.heiei(x)) continue; const got = {};
      while (n > 0) { const L = TK.TT.filter(k => mix[k] > 0).sort((a, b) => cnt[a] / mix[a] - cnt[b] / mix[b]); let ok = null; for (const k of L) { const c = recCost(f, x, k); if (g * pe < (P[k] || 4) || fo < m.upkeep) continue; if (F.res.gold - (c.gold || 0) < keep || Object.keys(c).some(r => r !== 'gold' && (F.res[r] || 0) < c[r])) continue; ok = [k, c]; break; }
        if (!ok) { F.recW = F.res.gold < keep + 100 ? '金不足，補兵變慢' : fo < m.upkeep ? '糧不足，補兵停止' : '收入養不起更多兵'; break; }
        const [k, c] = ok; for (const r in c) F.res[r] -= c[r]; x.tr[k] = (x.tr[k] || 0) + 1; cnt[k]++; got[k] = (got[k] || 0) + 1; x.rc++; room--; n--; g -= (P[k] || 4) / pe; fo -= m.upkeep; }
      if (f === TK.S.pf) for (const k in got) TK.log(id, { k: 'rec', tt: k, n: got[k] }); if (room <= 0) break; } };

  /* ---------- 訓練 ---------- */
  TK.trainCap = f => Math.max(1, ...TK.citiesOf(f).map(id => TK.heiei(X(id))));
  TK.lvMax = () => 5;   /* 兵種最高 Lv5，不再有科技加上限 */
  TK.lvCap = (f, k) => Math.min(5, TK.trainCap(f));   /* 上限＝勢力最高兵營等級 */
  TK.train = function (f, id, k, hn, free) { const x = X(id), m = MN(), s = FS(f), h = TK.S.H[hn];
    if (!TK.own(x, f) || !x.city || !TK.heiei(x)) return '要在有兵營的城訓練';
    if (!h || h.f !== f || h.busy || h.arm) return '武將正在忙';
    if (s.lv[k] >= TK.lvCap(f, k)) return TK.lvCap(f, k) >= TK.lvMax(f, k) ? '已達最高等級 Lv' + TK.lvMax(f, k) : '已達上限（勢力最高兵營 Lv' + TK.trainCap(f) + '）';
    if (!free) { if (s.cmd <= 0) return '命令不足'; s.cmd--; }
    h.busy = 1; TK.JOB.add({ n: hn, f, k: 'train', id, tt: k, v: TK.trainGain(id, hn), si: 0, quiet: !!free });   /* 428：下回合才入帳 */
    if (f === TK.S.pf) TK.log(id, { k: 'trn', tt: k, hn }); return true; };
  TK.trainAdd = function (f, k, v) { const s = FS(f), m = MN(); s.xp[k] += v; while (s.lv[k] < TK.lvCap(f, k) && m.xpNeed[s.lv[k]] != null && s.xp[k] >= m.xpNeed[s.lv[k]]) s.lv[k]++; };
  TK.trainGain = (id, hn) => Math.round((TK.hs(hn)[0] + TK.heiei(X(id)) * MN().trainHeiei) * (1 + TK.TV(X(id).o, 'trainK') + TK.hv(hn, 'trainK', 'a')) * (1 + (TK.CG ? TK.CG.bestBon(X(id), 'kojo') : 0)));   /* 420：校場的相鄰加成 */   /* 方陣；練兵、新陰流 */   /* 方陣：訓練經驗 */

  /* ---------- 城防 ---------- */
  TK.fortGain = (amt, hn, f) => { const h = TK.hs(hn); return Math.round(amt / 100 * MN().defPer100 * (1 + (h[3] + h[2]) / 200) * (1 + TK.TV(f || TK.S.H[hn].f, 'fortK') + TK.hv(hn, 'fortK', 'a'))); };   /* 築城 */
  TK.fortify = function (f, id, res, amt, hn, free) {   /* free：城主自動（不花命令） */ const x = X(id), m = MN(), s = FS(f), h = TK.S.H[hn];
    if (!TK.own(x, f)) return '不是自己的領地';
    if (x.def.lv >= TK.defCap(id)) return '城防已達上限 Lv' + TK.defCap(id);
    if (!h || h.f !== f || h.busy || h.arm) return '武將正在忙';
    if ((s.res[res] || 0) < amt) return '資源不足：' + TK.RN[res] + amt;
    if (!free) { if (s.cmd <= 0) return '命令不足'; s.cmd--; }
    s.res[res] -= amt; h.busy = 1; TK.JOB.add({ n: hn, f, k: 'fort', id, v: Math.round(TK.fortGain(amt, hn) * (1 + TK.bonus(x, 'defXp'))), si: 3 });   /* 見張櫓；428：下回合才入帳 */
    if (f === TK.S.pf) TK.log(id, { k: 'fort', hn, lv: x.def.lv }); return true; };
  TK.fortAdd = function (id, v) { const x = X(id), m = MN(); x.def.xp += v; while (x.def.lv < TK.defCap(id) && x.def.xp >= m.defNeed) { x.def.xp -= m.defNeed; x.def.lv++; } if (x.def.lv >= TK.defCap(id)) x.def.xp = 0; };

  /* 電腦築城（v5）：發展期主城先到 Lv2；之後主城、邊境城優先，最高到本丸 +1；一回合一次 */
  TK.aiFort = function (f) { const S = TK.S, s = FS(f); if (s._fo === S.t || s.cmd <= 0) return false; s._fo = S.t; const grow = TK.aiGrow(f), cap = s.capId; if (s.res.gold < TK.reserve(f).gold + (grow ? 900 : 1500)) return false;
    const hos = new Set(Object.keys(S.X).filter(id => X(id).o && X(id).o !== f).map(id => TK.D.S[id].r)), edge = id => [TK.D.S[id].r].concat(TK.D.R[TK.D.S[id].r].adj).some(r => hos.has(r));
    const L = TK.citiesOf(f).filter(id => X(id).def.lv < (grow ? (id === cap ? 2 : 0) : Math.min(TK.defCap(id), X(id).hm + 1)) && !(S.JB || []).some(j => j.f === f && j.id === id && j.k === 'fort')).sort((a, b) => (b === cap) - (a === cap) || edge(b) - edge(a) || X(a).def.lv - X(b).def.lv);
    const h = TK.freeHeroes(f).sort((a, b) => TK.hs(b)[3] - TK.hs(a)[3])[0]; return !!(L.length && h && TK.fortify(f, L[0], 'gold', 500, h) === true); };

  /* ---------- 備戰（v5，可選） ---------- x.prep＝{ r 完成回合, e 失效回合 } */
  TK.prep = function (f, id) { const x = X(id), P = MN().prep, s = FS(f); if (!TK.own(x, f) || !x.city) return '只有城可以備戰'; if (TK.prepOn(x) || TK.prepRdy(x)) return '已經在備戰'; if (s.cmd <= 0) return '命令不足'; s.cmd--; x.prep = { r: TK.S.t + P.t, e: TK.S.t + P.t + P.keep }; return true; };
  TK.prepOn = x => !!(x && x.prep && TK.S.t < x.prep.r);
  TK.prepRdy = x => !!(x && x.prep && TK.S.t >= x.prep.r && TK.S.t < x.prep.e);
  /* 出征糧（v5）：離開領地後可以撐幾回合 */
  TK.ration = (f, x) => MN().ration.base + TK.polV(f, 'konida') + (TK.prepRdy(x) ? MN().prep.food : 0);

  /* ---------- 每回合：糧耗、傷兵歸隊、自動補兵 ---------- */
  /* 駐軍上限與糧耗：上限內每隊 upkeep；超過上限的部分 ×upkeepOver；勢力總駐軍超過 upkeepBig[0] 隊的部分再 ×upkeepBig[1] */
  TK.garCap = x => { const g = MN().garCap; return x.city ? g.hm * (x.hm || 1) + g.heiei * TK.heiei(x) : g.site * (x.lv || 1); };   /* 駐軍上限：本丸、兵營等級各 ×100 隊（滿級 1000 隊＝10 萬兵） */   /* 駐軍上限（超過的部分糧耗 ×upkeepOver） */
  TK.upkeepOf = function (f) { const m = MN(), u = m.upkeep, ov = m.upkeepOver || 1, bg = m.upkeepBig || [1e9, 1]; let base = 0, tot = 0;
    for (const id of TK.sitesOf(f)) { const x = X(id), n = TK.teams(x.tr), c = TK.garCap(x); base += Math.min(n, c) * u + Math.max(0, n - c) * u * ov; tot += n; }
    return Math.round(base + Math.max(0, tot - bg[0]) * u * (bg[1] - 1)); };
  /* 預算（每回合）：金＝收入＋貿易−兵餉÷發餉間隔；糧＝收入−駐軍糧耗−行軍糧耗。電腦徵兵、出征、裁兵都看這個 */
  TK.budget = function (f) { const m = MN(), inc = TK.factionIncome(f), tr = TK.tradeIncome ? TK.tradeIncome(f) : { port: 0, route: 0 }, incG = inc.gold + tr.port + tr.route, payT = TK.payOf(f) / (m.payEvery || 3);
    const mar = TK.S.A.filter(a => a.f === f && a.t >= m.marchFree * 10).reduce((s2, a) => s2 + TK.teams(a.tr) * m.marchExtra, 0);
    return { incG, incF: inc.food, g: incG - payT, f: inc.food - TK.upkeepOf(f) - mar, payT, up: TK.upkeepOf(f) }; };
  TK.reserve = f => ({ gold: TK.payOf(f) * 3, food: TK.upkeepOf(f) * 6 });   /* 保留：3 期兵餉、6 回合糧 */
  TK.armyTurn = function () { const S = TK.S, m = MN(), need = {};
    for (const id in S.X) { const x = S.X[id]; if (x.prep && S.t >= x.prep.e) x.prep = null;
      if (x.wall) { const f = (((m.siege && m.siege.wallFix) || 0.25) + TK.TV(x.o, 'wallFix')) * (1 + TK.bonus(x, 'wallFix'));   /* 瓦窯 */   /* 補天 */ x.wall = x.wall.map(L => L.map(v => Math.min(1, v + f))); if (x.wall.every(L => L.every(v => v >= 1))) x.wall = null; }   /* 城牆每回合修回一部分 */
      if (x.bx) { const f = (m.siege && m.siege.wallFix) || 0.25; x.bx.forEach(q => { q.r = Math.min(1, q.r + f); }); }   /* 合戰買來留下的設施也一起修 */
      if (x.dfx && TK.DFX) TK.DFX.turnX(x);   /* 城防設施：工期倒數、受損的修回一部分 */
      if (x.wd && x.wd.length) { const wt = TK.TV(x.o, 'woundT') + Math.min(3, Math.round(TK.bonus(x, 'wdT') + (TK.ZONE ? TK.ZONE.val(x, 'heal') * 5 : 0)));   /* 藥院；432 藥草園 */ x.wd = x.wd.filter(w => { if (--w[2] - wt > 0) return true; if (x.o) x.tr[w[0]] = (x.tr[w[0]] || 0) + w[1]; return false; }); }
      if (x.o && !(x.o in need)) need[x.o] = TK.upkeepOf(x.o); }
    for (const a of S.A) { if (a.fx && a.fx < 60) { a.fx *= 10; a.fd = (a.fd || 0) * 10; }   /* 舊存檔：回合 → 天 */ const mx = a.fx || MN().ration.base * 10; if (!TK.supplied || TK.supplied(a)) { a.fd = mx; continue; } a.fd = (a.fd == null ? mx : a.fd) - 10;   /* v5：在自己（盟友）的區補滿；離開後每回合少一，用完每回合掉一成兵 */
      if (a.fd < 0) { for (const k in a.tr) a.tr[k] = Math.max(0, a.tr[k] - Math.max(1, Math.round(a.tr[k] * 0.1))); TK.addTr(a.tr, {}); if (a.u) a.u.forEach(u => { u.c = Math.min(u.c, a.tr[u.k] || 0); }); } }
    if (m.payEvery && S.t % m.payEvery === 0) for (const f in S.F) { const F = S.F[f]; if (!F.alive) continue; const g = TK.payOf(f); F.payLast = g; if (!g) continue;
      if (F.res.gold >= g) { F.res.gold -= g; F.unpaid = 0; continue; }   /* 政策費在下面另外付 */
      F.res.gold = 0; F.unpaid = (F.unpaid || 0) + 1; const lose = m.payDesert || 0.05;   /* 發不出餉：逃兵、城的治安下降 */
      for (const id of TK.sitesOf(f)) { const x = X(id), t = x.tr; for (const k in t) t[k] = Math.floor(t[k] * (1 - lose)); TK.addTr(t, {}); if (x.city) x.dev.sec = Math.max(0, x.dev.sec - (m.paySec || 3)); }
      if (f === S.pf && TK.log) TK.log(F.capId, { k: 'unpaid' }); }
    if (m.payEvery && S.t % m.payEvery === 0 && TK.polPay) TK.polPay();   /* 410：政策費 */
    for (const f in need) { const r = S.F[f].res; r.food -= need[f];
      if (r.food < 0) { r.food = 0; for (const id of TK.sitesOf(f)) { const t = S.X[id].tr; for (const k in t) t[k] = Math.floor(t[k] * 0.9); TK.addTr(t, {}); } } }
    for (const f in S.F) if (S.F[f].alive) TK.autoRec(f); };
})();
}));

/* ■ 406_tk_war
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
 */
G.MOD(3370, '406_tk_war', (function () {
  'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, MN = () => TK.D.N.mil, X = id => TK.S.X[id], rnd = () => TK.rnd();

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
    const q = TK.aXY(a), P = TK.path(q.r, TK.D.S[to].r, null, to), T = TK.D.S[to]; if (!P || (a.hold || 0) > 0 || !(a.pos > 0) || (P.length === 1 && hyp([q.x, q.y], T.xy) <= TK.aSpd(a))) return disband(a, to, 0); if (!TK.teams(a.tr) && !a.H.length && (n0 || !(a.fo > 0))) return disband(a, to, 0);   /* r3.846.0：打到一個人都不剩（n0 已經是 0）也要收掉，原本會變成空部隊繼續走 */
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
  function aiCut(f, B) { const m = MN(), P = m.pay || {}, pe = m.payEvery || 3, ai = m.ai;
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
  function aiDefend(f) { const RC = Object.assign({ keepCity: 10, keepSite: 5 }, (TK.D.N.mil || {}).rein || {}), dbg = DB;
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
}));

/* ■ 410_tk_tech
 * 說明    : 天下爭霸——研發（純邏輯，不碰畫面）。資料在 a/tk/techs.json（68 項：內政 9、城防 8、器械 6、兵法 16、靈力 7、專屬 22）。
 *           等級存在 S.F[f].tech[科技名]＝Lv（0–3）；研發中 S.F[f].rs＝[{ n, to, p }]；沒在研的研發點存在 S.F[f].rp。
 *           研發點：每回合＝基本 20＋每座城（技術÷10×研究所係數 kc[研究所等級]×治安係數），再 ×（1＋研發點加成）；派武將研究＝智力×1.5×（1＋最高研究所等級×0.2），花 1 道命令。
 *           同時可研幾項＝最高那座研究所的等級（1～5 項）；研發點由進行中的項目平分。開始研發花 1 道命令＋金。研完同支前一階任一項才能開下一階。
 *           專屬科技：自己那一家的，或已經拿下那一家開局主城的。機關牆要擁有第 28 區（天京開局就有 Lv1）。
 *           效果：TK.TV(勢力, 鍵) 回傳所有已研科技該鍵的合計（快取，研完才重算）。各系統（403–409、411）自己查。
 *           電腦：依性格的分支順序挑最便宜、可研的；金要留 1500。
 * 依賴    : 401（TK.D.T）、403（TK.citiesOf、TK.regOwner）、404（TK.afford、TK.pay）
 */
G.MOD(3410, '410_tk_tech', (function () {
  'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, FS = f => TK.S.F[f], T = () => TK.D.T, X = id => TK.S.X[id];
  const byN = () => T()._by || (T()._by = Object.fromEntries(T().list.map(q => [q.n, q])));
  TK.techOf = n => byN()[n];
  TK.techLv = (f, n) => (f && FS(f) && FS(f).tech && FS(f).tech[n]) || 0;
  const val = (v, lv) => Array.isArray(v) ? v[Math.min(lv, v.length) - 1] : v * lv;

  /* ---------- 效果查詢（快取：同一份存檔、同一版本才沿用） ---------- */
  const cache = {};
  TK.tvAll = function (f) { if (!f || !TK.S || !FS(f)) return {}; const s = FS(f), c = cache[f];
    if (c && c.S === TK.S && c.v === (s.tvv || 0) && c.hv === TK.S.hv && c.zt === TK.S.t) return c.o;
    const o = {}; for (const n in s.tech || {}) { const lv = s.tech[n], q = TK.techOf(n); if (!q || lv <= 0) continue; for (const [k, v] of q.e) o[k] = (o[k] || 0) + val(v, lv); }
    if (o.kiwallFree && !o.kiwall) o.kiwall = 0.2;
    if (TK.heroTV) TK.heroTV(f, o);   /* 412：武將特性、名物的勢力範圍效果 */
    if (TK.ZONE && TK.ZONE.tv) TK.ZONE.tv(f, o);   /* 432：地標的勢力效果 */
    cache[f] = { S: TK.S, v: s.tvv || 0, hv: TK.S.hv, zt: TK.S.t, o }; return o; };
  TK.TV = (f, k) => TK.tvAll(f)[k] || 0;
  const bump = f => { FS(f).tvv = (FS(f).tvv || 0) + 1; };

  /* ---------- 開局、舊存檔補值 ---------- */
  TK.techFix = function () { const S = TK.S; if (!S) return; for (const f in S.F) { const s = S.F[f]; s.tech = s.tech || {}; s.rs = s.rs || []; s.rp = s.rp || 0;
      if (s.tech.bosyu != null) { if (s.tech.bosyu > 0) s.tech['募兵'] = s.tech.bosyu; delete s.tech.bosyu; }   /* 舊鍵 */
      if (T().list.some(q => q.fac === f && q.e.some(e => e[0] === 'kiwallFree')) && !s.tech['機關牆']) s.tech['機關牆'] = 1;   /* 天京：開局就有機關牆 Lv1 */
      bump(f); } };

  /* ---------- 可不可以研 ---------- */
  const cap0 = f => { const fd = TK.D.FB[f]; const L = TK.D.RS[fd.cap] || []; return L.find(id => TK.D.S[id].main) || L[0]; };   /* 那一家的開局主城 */
  TK.techOpen = function (f, q) { if (q.br === 'fac') return q.fac === f || (X(cap0(q.fac)) || {}).o === f;
    if (q.req === 'reg28' && TK.regOwner('28') !== f && !TK.techLv(f, q.n)) return false;
    if (q.t <= 1) return true; return T().list.some(o => o.br === q.br && o.t === q.t - 1 && TK.techLv(f, o.n) > 0); };
  TK.techWhy = function (f, q) { if (q.br === 'fac') return q.fac === f ? '' : '要先拿下' + TK.D.FB[q.fac].n + '的本城';
    if (q.req === 'reg28' && TK.regOwner('28') !== f && !TK.techLv(f, q.n)) return '要擁有' + TK.D.R['28'].n;
    return '要先研完前一階的任一項'; };
  TK.techCost = function (f, n, lv) { const q = TK.techOf(n), C = T().cost, t = q.t;
    let rp = C.rp * Math.pow(t, C.tk) * Math.pow(lv, C.lk) * (C.costK || 1); if (q.br === 'rei') rp /= 1 + TK.TV(f, 'reiRp');
    return { rp: Math.round(rp / 10) * 10, gold: Math.round(C.gold * t * lv) }; };
  TK.kenkyu = x => (x && x.b || []).reduce((m, b) => (b && b.k === 'kenkyu' ? Math.max(m, b.lv) : m), 0);
  TK.techSlots = f => Math.max(1, Math.min(5, ...[Math.max(0, ...TK.citiesOf(f).map(id => TK.kenkyu(X(id))))]));   /* 同時可研幾項＝最高那座研究所的等級（沒有研究所 1 項，最多 5 項） */
  TK.rpGain = function (f) { const kc = T().kc; let s = T().base || 0;   /* 勢力基本研發點 */ for (const id of TK.citiesOf(f)) { const x = X(id); s += (x.dev.tec || 0) / 10 * (kc[TK.kenkyu(x)] || kc[0]) * TK.secF(x) * (1 + (TK.cv ? TK.cv(x, 'rpCity') : 0)) * (1 + (TK.CG ? TK.CG.bestBon(x, 'kenkyu') : 0)) * (1 + TK.featB(x, 'rp')); }   /* 420：研究所的相鄰加成 */   /* 博學：城主 */
    return Math.round(s * (1 + TK.TV(f, 'rp'))); };
  TK.studyGain = (f, hn) => Math.round(TK.hs(hn)[2] * T().hk * (1 + (TK.hv ? TK.hv(hn, 'study', 'a') : 0)) * (1 + Math.max(0, ...TK.citiesOf(f).map(id => TK.kenkyu(X(id)))) * 0.2) * (1 + TK.TV(f, 'rp')));
  TK.techState = function (f, n) { const s = FS(f), lv = TK.techLv(f, n), q = TK.techOf(n), r = (s.rs || []).find(o => o.n === n);
    if (r) return { k: 'run', lv, r }; if (lv >= 3) return { k: 'max', lv }; if (!TK.techOpen(f, q)) return { k: 'lock', lv, why: TK.techWhy(f, q) }; return { k: 'open', lv }; };

  /* ---------- 開始研發、取消、派武將研究 ---------- */
  TK.research = function (f, n) { const s = FS(f), q = TK.techOf(n); if (!q) return '沒有這項科技';
    const st = TK.techState(f, n); if (st.k === 'run') return '研發中'; if (st.k === 'max') return '已達最高等級'; if (st.k === 'lock') return st.why;
    if (s.rs.length >= TK.techSlots(f)) { const n9 = TK.techSlots(f); return '同時只能研 ' + n9 + ' 項' + (n9 < 5 ? '，研究所升級可以增加' : ''); }
    const c = TK.techCost(f, n, st.lv + 1); if (s.res.gold < c.gold) return '資源不足：金' + c.gold; if (s.cmd <= 0) return '命令不足';
    s.cmd--; s.res.gold -= c.gold; const o = { n, to: st.lv + 1, p: 0 }; const use = Math.min(s.rp || 0, c.rp); o.p = use; s.rp -= use; s.rs.push(o); return true; };
  TK.techCancel = function (f, n) { const s = FS(f), i = s.rs.findIndex(o => o.n === n); if (i < 0) return '沒有在研發'; s.rp = (s.rp || 0) + s.rs[i].p; s.rs.splice(i, 1); return true; };
  TK.study = function (f, hn) { const s = FS(f), h = TK.S.H[hn]; if (!h || h.f !== f || h.busy || h.arm) return '武將正在忙';
    if (!s.rs.length) return '要先選一項研發'; if (s.cmd <= 0) return '命令不足';
    s.cmd--; h.busy = 1; TK.JOB.add({ n: hn, f, k: 'study', v: TK.studyGain(f, hn), si: 2 }); return true; };   /* 428：研發點下回合才入帳 */
  TK.studyAdd = (f, v) => add(f, v);
  /* 研發點分給研發中的項目（平均）；完成的結算，多出來的存起來 */
  TK.rpAdd = (f, v) => add(f, v);   /* 421：事件給的研發點 */
  function add(f, v) { const s = FS(f), done = []; if (!s.rs.length) { s.rp = (s.rp || 0) + v; return done; }
    let left = v; for (let pass = 0; pass < 3 && left > 0 && s.rs.length; pass++) { const each = left / s.rs.length; left = 0;
      for (const o of s.rs.slice()) { const need = TK.techCost(f, o.n, o.to).rp; o.p += each; if (o.p >= need) { left += o.p - need; s.tech[o.n] = o.to; s.rs.splice(s.rs.indexOf(o), 1); bump(f); done.push({ k: 'tech', n: o.n, to: o.to }); } } }
    s.rp = (s.rp || 0) + Math.round(left); return done; }

  /* ---------- 電腦 ---------- */
  TK.aiTech = function (f) { const s = FS(f), fd = TK.D.FB[f]; if (!s || !s.alive || s.rs.length >= TK.techSlots(f) || s.cmd <= 0) return;
    const pri = T().pri[fd.pers] || T().pri.calm;
    for (const br of pri) { const L = T().list.filter(q => q.br === br && TK.techState(f, q.n).k === 'open').map(q => [q, TK.techCost(f, q.n, TK.techLv(f, q.n) + 1)]).sort((a, b) => a[1].rp - b[1].rp);
      for (const [q, c] of L) { if (s.res.gold < c.gold + 800) return;   /* r3.819：留 800 就研（原本 1500，窮的勢力一直不研發） */ if (TK.research(f, q.n) === true) return; } } };

  /* ---------- 政策（v5） ----------
   * F.pol＝生效中 {k: 等級}、F.polN＝下次付費起要用的；每 payEvery 回合跟兵餉同一天付（405 armyTurn），付不出來全部停。 */
  const PL = () => (TK.D.N.pol || {}).list || [], PB = k => PL().find(q => q.k === k);
  TK.polList = PL;
  TK.polV = function (f, k) { const F = f && TK.S && FS(f), lv = F && F.pol && F.pol[k]; if (!lv) return 0; const q = PB(k); return q ? q.v[lv - 1] || 0 : 0; };
  TK.polCost = (f, next) => { const P = (next ? FS(f).polN : FS(f).pol) || {}; let s = 0; for (const k in P) { const q = PB(k); if (q && P[k]) s += q.c[P[k] - 1]; } return s; };
  TK.polLv = (f, k, next) => ((next ? FS(f).polN : FS(f).pol) || {})[k] || 0;
  TK.setPol = function (f, k, lv) { const q = PB(k), F = FS(f); if (!q) return '沒有這項政策'; if (lv < 0 || lv > q.c.length) return '已達最高等級'; F.polN = F.polN || {}; if (lv) F.polN[k] = lv; else delete F.polN[k]; return true; };
  TK.polPay = function () { const S = TK.S; for (const f in S.F) { const F = S.F[f]; if (!F.alive) continue; const P = F.polN = F.polN || {}; if (f !== S.pf) for (let i = 0; i < 40 && TK.polCost(f, 1) > F.res.gold; i++) { const k = Object.keys(P).sort((a, b) => PB(b).c[P[b] - 1] - PB(a).c[P[a] - 1])[0]; if (!k) break; TK.setPol(f, k, P[k] - 1); }   /* 電腦：付不起先降級，不會整套停掉 */ const c = TK.polCost(f, 1); if (!c) { F.pol = {}; continue; }
      if (F.res.gold >= c) { F.res.gold -= c; F.pol = Object.assign({}, P); } else { F.pol = {}; F.polN = {}; if (f === S.pf && F.capId) TK.log(F.capId, { k: 'big', n: '金不足，政策全部停止' }); } } };
  /* 電腦：每 6 回合檢討一次，付得起（這期淨收入的七成）就升一項，付不出來降一項 */
  TK.aiPol = function (f) { const S = TK.S, F = FS(f), pe = TK.D.N.mil.payEvery || 3; if ((S.t + f.length) % 6 !== 0) return; const P = F.polN = F.polN || {}, L = (TK.D.N.pol.pri || {})[TK.D.FB[f].pers] || [], c = TK.polCost(f, 1), sp = TK.budget(f).g * pe - c;
    if (sp < 0 && F.res.gold < Math.max(6000, c * 3)) { for (let i = 0; i < 3; i++) { const k = L.slice().reverse().find(k => P[k]); if (k) TK.setPol(f, k, P[k] - 1); } return; }
    for (const k of L) { const q = PB(k), lv = P[k] || 0; if (!q || lv >= q.c.length) continue; const d = q.c[lv] - (lv ? q.c[lv - 1] : 0); if (d <= sp * 0.7 && F.res.gold > d * 4) { TK.setPol(f, k, lv + 1); return; } }
    if (F.res.gold > 30000) { let n = 0; for (const k of L) { const q = PB(k), lv = P[k] || 0; if (q && lv < q.c.length && q.c[lv] * 5 < F.res.gold) { TK.setPol(f, k, lv + 1); if (++n >= 3) return; } } } };   /* 錢堆太多：政策開高（一次最多三項） */

  /* ---------- 每回合（403 endTurn 呼叫）：回傳玩家研完的項目 ---------- */
  TK.techTurn = function () { const S = TK.S, out = [];
    for (const f in S.F) { const s = S.F[f]; if (!s.alive) continue; s.rs = s.rs || []; const done = add(f, TK.rpGain(f)); if (f === S.pf) out.push(...done); }
    return out; };
})();
}));

/* ■ 412_tk_hero
 * 說明    : 天下爭霸——英雄（純邏輯，不碰畫面）。資料：a/tk/traits.json（一般 30、特殊 76）、a/tk/items.json（名物 67）。
 *           武將狀態 S.H[名]：lv 等級、xp 經驗、gr[5] 成長加值、loy 忠誠、amb 野心（隱藏）、tr[] 特性、it[] 名物、low 忠誠偏低回合數、learn 學習中。
 *           能力：TK.hs(名)＝原始＋成長＋名物＋魅力類特性（單項上限 100）。上陣時另外加「武力 +10」類（hv 的 g 範圍）。
 *           經驗：每場仗打贏 120、打輸 60；升級需要 100＋40×等級；每升一級 1–2 項能力 +1（偏向原本高的）；Lv10／20／30 各得 1 種一般特性（最多 3 種）。
 *           忠誠：勢力主 100；其他 60–95。野心 70 以上的，每一季（9 回合）忠誠 −1。忠誠連續 6 回合低於 40 且野心 70 以上：每回合 10% 變成在野。
 *           賞賜：金 500＝忠誠 +5、金 1000＝+10；名物＝+20／15／10（神器／名物／珍品），每人最多 2 件；花 1 道命令。
 *           登用：在野武將在我方領地才能訪；成功率看使者魅力、對方野心、特性。俘虜登用看勢力主魅力；失敗留著，下回合再試。
 *           學習特性：在有研究所或校場的城，金 1000×（已有特性數＋1）、3 回合，能力門檻（類別對應能力任一 ≥ 60）。
 *           效果：特性、名物的效果 [鍵, 值, 範圍]，範圍 a 做事、c 城主、f 勢力、m 這場仗、u 本隊、g 本人上陣、x 待接。
 *             f 範圍併進 TK.tvAll（410）；m 範圍由 TK.sideTV 併進合戰的 S.tv；u／g 由 TK.hU 給 409 掛在兵、武將身上。
 *           開局不分發名物（S.F[f].items＝[]）。
 * 依賴    : 401（D.TR、D.IT）、403、404、406（TK.judge）、410（TK.tvAll）
 */
G.MOD(3430, '412_tk_hero', (function () {
  'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, D = () => TK.D, S = () => TK.S, H = n => TK.S.H[n], HB = n => TK.D.HB[n];
  const rnd = () => TK.rnd();
  const TR = () => D().TR, IT = () => D().IT;
  const GOK = '・極', trOf0 = n => (TR()._by || (TR()._by = Object.fromEntries(TR().gen.map(q => [q.n, q]).concat(TR().sp.map(q => [q.n, Object.assign({ c: '特殊' }, q)]))))) [n];
  const trOf = n => { if (!n || !n.endsWith(GOK)) return trOf0(n); const C = TR()._gk = TR()._gk || {}; if (C[n]) return C[n]; const b = trOf0(n.slice(0, -GOK.length)); if (!b) return null;   /* 等級送的強化版：效果 ×1.5 */
    return (C[n] = { n, c: b.c, gk: 1, d: b.d.replace(/(\d+(?:\.\d+)?)/g, v => String(Math.round(v * 1.5 * 10) / 10)), e: b.e.map(e => [e[0], typeof e[1] === 'number' ? Math.round(e[1] * 1.5 * 1000) / 1000 : e[1], e[2]]) }); };
  const itOf = n => (IT()._by || (IT()._by = Object.fromEntries(IT().list.map(q => [q.n, q])))) [n];
  TK.trOf = trOf; TK.itOf = itOf;
  TK.isLord = n => { const h = H(n); return !!(h && h.f && D().FB[h.f] && D().FB[h.f].lead === n); };
  const hash = s => { let a = 2166136261; for (const c of s) a = Math.imul(a ^ c.charCodeAt(0), 16777619); return (a >>> 0) / 4294967296; };

  /* ---------- 開局、舊存檔補值 ---------- */
  TK.heroFix = function () { const s = S(); if (!s) return; s.hv = s.hv || 1;
    for (const f in s.F) s.F[f].items = s.F[f].items || [];
    const spBy = {}; for (const q of TR().sp) spBy[q.w] = q.n;
    /* 舊存檔：三女神拆成三名——薇兒丹蒂、詩蔻蒂跟著兀兒德（同勢力、同地點、同等級），招式各自重發 */
    { const u = s.H['兀兒德']; if (u) for (const n of ['薇兒丹蒂', '詩蔻蒂']) if (!s.H[n] && HB(n)) { const q = s.H[n] = { f: u.f, at: u.at, busy: 0 }; if (u.lv) { Object.assign(q, { lv: u.lv, xp: 0, gr: (u.gr || [0, 0, 0, 0, 0]).slice(), it: [], low: 0, amb: Math.round(20 + hash(n) * 70), loy: u.loy, tr: [] }); for (let i = 0; i < 2; i++) { const t = pickTrait(n, q.tr, hash(n + 'T' + i)); if (t) q.tr.push(t); } if (u.cards) { delete u.cards; u.cards9 = 1; } }
          if (u.dead) q.dead = u.dead; if (u.cap) q.f = ''; } if (u && u.cards9) { delete u.cards9; if (TK.CARDS && TK.CARDS.ok && u.f && u.f !== s.pf) for (const n of ['兀兒德', '薇兒丹蒂', '詩蔻蒂']) try { TK.CARDS.auto(n); } catch (e) {} } }
    for (const n in s.H) { const h = s.H[n]; if (h.lv) continue; const r = hash(n);
      h.lv = 1; h.xp = 0; h.gr = [0, 0, 0, 0, 0]; h.it = []; h.low = 0;
      h.amb = TK.isLord(n) ? 100 : Math.round(20 + r * 70);
      h.loy = TK.isLord(n) ? 100 : h.f ? Math.round(60 + hash(n + 'L') * 35) : 0;
      h.tr = spBy[n] ? [spBy[n]] : [];
      if (!spBy[n]) { const k = Math.floor(hash(n + 'T') * 3); for (let i = 0; i < k; i++) { const t = pickTrait(n, h.tr, hash(n + 'T' + i)); if (t) h.tr.push(t); } } }   /* 沒有特殊特性的：0–2 種一般特性，偏向形象（最高的能力） */
    s.hv++; };
  /* 依能力挑一般特性：最高的能力決定類別 */
  function pickTrait(n, have, r) { const st = HB(n).s, C = TR().cats, best = st.indexOf(Math.max(...st)), cats = Object.keys(C).filter(c => C[c].includes(best));
    const L = TR().gen.filter(q => (cats.length ? cats.includes(q.c) : true) && !have.includes(q.n) && !q.e.every(e => e[2] === 'x')); if (!L.length) return null; return L[Math.floor(r * L.length)].n; }

  /* ---------- 效果 ---------- */
  const ecache = {};
  function eff(n) { const h = H(n), key = n; if (!h) return {}; const v = (h.tr || []).join(',') + '|' + (h.it || []).join(','), c = ecache[key];
    if (c && c.v === v) return c.o; const o = {};
    const add = e => { for (const [k, val, sc] of e) { const q = o[sc] = o[sc] || {}; q[k] = (q[k] || 0) + val; } };
    for (const t of h.tr || []) { const q = trOf(t); if (q) add(q.e); }
    for (const t of h.it || []) { const q = itOf(t); if (q) add(q.e); }
    ecache[key] = { v, o }; return o; }
  TK.hv = (n, k, sc) => { const o = eff(n)[sc]; return (o && o[k]) || 0; };
  TK.hU = n => Object.assign({}, eff(n).u, eff(n).g);   /* 給 409：本隊（u）＋本人（g） */
  TK.cv = (x, k) => (x && x.lord && H(x.lord) && !H(x.lord).cap && H(x.lord).f === x.o ? TK.hv(x.lord, k, 'c') : 0);   /* 城主效果 */
  TK.mvH = (L, k) => (L || []).reduce((a, n) => a + TK.hv(n, k, 'm'), 0);
  /* 勢力範圍（f）：410 的 tvAll 會呼叫 */
  TK.heroTV = function (f, o) { for (const n of TK.heroesOf(f)) { const q = eff(n).f; if (q) for (const k in q) o[k] = (o[k] || 0) + q[k]; } return o; };
  /* 合戰一方的效果：勢力＋在場武將的 m 範圍 */
  TK.sideTV = function (f, L) { const o = Object.assign({}, TK.tvAll(f)); for (const n of L || []) { const q = eff(n).m; if (q) for (const k in q) o[k] = (o[k] || 0) + q[k]; } return o; };
  TK.hBump = () => { if (S()) S().hv = (S().hv || 0) + 1; };

  /* ---------- 能力 ---------- */
  TK.hs = function (n) { const b = HB(n), h = H(n); if (!b) return [0, 0, 0, 0, 0]; const o = b.s.slice(); if (!h || !h.gr) return o;
    for (let i = 0; i < 5; i++) o[i] += h.gr[i] || 0;
    for (const t of h.it || []) { const q = itOf(t); if (q) o[q.st] += q.v; }
    o[4] += TK.hv(n, 'cha', 'g');
    return o.map(v => Math.min(100, v)); };
  TK.hsBonus = n => { const b = HB(n).s, s = TK.hs(n); return s.map((v, i) => v - b[i]); };

  /* 勢力主自己說話：不自稱屬下、不叫別人主公（22 家都一樣；435 卷軸卡、421 對話共用） */
  const LT = [[/，?請主公示下方針。/, '先定個方針吧。'], [/，請主公示下。/, '？'], [/交給屬下看著/, '由我親自看著'], [/由主公親裁/, '由我親自處理'], [/主城諸事，聽候主公吩咐。/, '主城的事，我親自處理。'], [/一切聽從主公吩咐。/, '這裡的事，我自己決定。'], [/，只待主公一聲令下。/, '，出發！'], [/，主公三思。/, '，得再想想。'], [/，主公要多帶兵糧/, '，得多帶兵糧'], [/，主公要想清楚/, '，得想清楚'], [/守軍夠了，屬下守得住/, '守軍夠了，守得住'], [/屬下照這個安排去辦。/, '就照這個安排。'], [/屬下願領/, '我親自領'],
    [/(在下|屬下)?奉(我家)?主公之命(特來|前來)?，?/, '我親自前來，'], [/主公派(在下|屬下)來/, '我親自來'], [/(在下|屬下)奉命(前來|來)?/, '我親自前來'], [/(在下|屬下)這就回去(稟報|覆命)/, '我這就回去準備'], [/我會轉告主公/, '我收下了'], [/主公聽了一定很高興/, '我很高興'], [/，?主公恐怕會不高興/, '，我不會忘記'], [/主公的意思是[，：]?/, '我的意思是，'], [/主公說了?，/, ''], [/我家主公/g, '我'], [/主公也?/g, '我'], [/(在下|屬下|末將)/g, '我']];
  TK.lordTalk = (n, t) => { if (!t || !n || !S() || !H(n) || !TK.isLord(n)) return t; let q = String(t); for (const [a, b] of LT) q = q.replace(a, b); return q; };

  /* ---------- 經驗、升級 ---------- */
  TK.xpNeed = () => 200;   /* 每 200 經驗升 1 級，最高 Lv50 */
  TK.mainSt = n => { const b = HB(n).s; return b.indexOf(Math.max(...b)); };   /* 主屬性＝得意項目（原始最高的能力） */
  TK.gainXp = function (n, v) { const h = H(n); if (!h || !h.lv || h.dead) return; h.xp += Math.round(v * (1 + (h.f && TK.polV ? TK.polV(h.f, 'horo') : 0)));   /* 政策 母衣眾 */ if (h.lv >= 50) { h.xp = 0; return; }
    while (h.lv < 50 && h.xp >= TK.xpNeed(h.lv)) { h.xp -= TK.xpNeed(h.lv); h.lv++;
      const ms = TK.mainSt(n), cur = TK.hs(n); if (cur[ms] < 100) h.gr[ms]++;   /* 每級：主屬性 +1、其他隨機一項 +1；每 10 級五項全 +1 */
      const O = [0, 1, 2, 3, 4].filter(i => i !== ms && cur[i] < 100); if (O.length) h.gr[O[Math.floor(rnd() * O.length)]]++;
      if (h.lv % 10 === 0) for (let i = 0; i < 5; i++) h.gr[i]++;
      const q = h.f === S().pf ? (S().hq = S().hq || []) : null;   /* 玩家的升級訊息：回合結束時一起顯示 */
      if (TR().lvAt.includes(h.lv)) TK.trOffer(n, h.lv);
      if (q) q.push({ k: 'lvup', n, lv: h.lv }); }
    if (h.lv >= 50) h.xp = 0; TK.hBump(); };
  /* 等級特性（Lv10／30／50）：給 3 個候選；Lv30、50 是強化版，並有 15%／30% 機率出現特殊特性。玩家：存到 S.tro 等選；電腦：有空位就拿第一個 */
  TK.trCands = function (n, lv) { const h = H(n), have = new Set((h.tr || []).map(t => t.replace(GOK, ''))), st = HB(n).s, Cc = TR().cats, best = st.indexOf(Math.max(...st)), pc = Object.keys(Cc).filter(c => Cc[c].includes(best));
    const ok = q => !have.has(q.n) && !q.e.every(e => e[2] === 'x'), A = TR().gen.filter(q => ok(q) && pc.includes(q.c)), B = TR().gen.filter(q => ok(q) && !pc.includes(q.c)), out = [];
    const take = L => { if (!L.length) return; const i = Math.floor(rnd() * L.length); out.push(L.splice(i, 1)[0].n); };
    take(A); take(A.length ? A : B); take(B.length ? B : A); const g = lv >= 30 ? out.map(t => t + GOK) : out;
    const spP = lv >= 50 ? 0.3 : lv >= 30 ? 0.15 : 0; if (spP && rnd() < spP) { const used = new Set(); for (const k in S().H) for (const t of S().H[k].tr || []) used.add(t);
      const L = TR().sp.filter(q => !used.has(q.n) && !q.e.every(e => e[2] === 'x')); if (L.length) g[g.length - 1] = L[Math.floor(rnd() * L.length)].n; }
    return g; };
  TK.trOffer = function (n, lv) { const h = H(n); if (!h) return; const L = TK.trCands(n, lv); if (!L.length) return;
    if (h.f && h.f === S().pf) { (S().tro = S().tro || []).push({ n, lv, L }); return; }
    if (h.tr.length < TR().max) h.tr.push(L[0]); };
  /* 玩家選：t＝要拿的特性，rp＝要換掉的（滿了才要），t 為 null＝放棄 */
  TK.trTake = function (n, t, rp) { const h = H(n), Q = S().tro || []; const i = Q.findIndex(q => q.n === n); if (i < 0) return '沒有待選的特性'; if (t && !Q[i].L.includes(t)) return '不在候選裡';
    if (t) { if (h.tr.length >= TR().max) { const j = h.tr.indexOf(rp); if (j < 0) return '要選一個換掉的特性'; const r = trOf(rp); if (r && r.c === '特殊') return '特殊特性不能替換'; h.tr.splice(j, 1); } h.tr.push(t); }
    Q.splice(i, 1); TK.hBump(); return true; };
  /* 打完一仗（406 呼叫）：贏 120、輸 60 */
  TK.battleXp = function (win, lose) { const kb = 50 * Math.min(3, (lose || []).length); for (const n of win || []) TK.gainXp(n, 120 + kb); for (const n of lose || []) TK.gainXp(n, 60); };   /* 打完一仗：贏 120＋每個擊敗的敵將 50（最多算 3 個）；輸 60 */

  /* ---------- 修練所：指定能力 +1～2，沒指定的有機率其中一項 +1；最高級可指定 2 項；每項每人最多 10 次 ---------- */
  const SHN = () => (D().N.hero && D().N.hero.shuren) || { gold: 300, max: 10, side: 0.1 };
  TK.shurenLv = x => (x && x.b || []).reduce((m, b) => (b && b.k === 'shuren' ? Math.max(m, b.lv) : m), 0);
  TK.shurenPick = x => (TK.shurenLv(x) >= ((D().N.bld.shuren || {}).max || 5) ? 2 : 1);   /* 可以指定幾項 */
  TK.shurenCost = (n, x) => Math.round(SHN().gold * ((H(n).ts || 0) + 1) * (1 - (x && TK.ZONE ? TK.ZONE.val(x, 'shurenC') : 0)));   /* 第幾次修練 × 300；432 修驗町 */
  TK.shurenMax = x => SHN().max + (x && TK.ZONE && TK.ZONE.fn(x, 'shurenPlus') ? 2 : 0);
  TK.shurenOk = function (f, id, n, P) { const x = S().X[id], h = H(n), fs = S().F[f]; if (!x || x.o !== f || !x.city) return '不是自己的城'; const lv = TK.shurenLv(x); if (!lv) return '這座城沒有修練所';
    if (!h || h.f !== f || h.cap || h.dead) return '不是我方武將'; if (h.busy || h.arm || h.learn) return '武將正在忙';
    if (!P || !P.length) return '先選要修練的能力'; if (P.length > TK.shurenPick(x)) return '最多選 ' + TK.shurenPick(x) + ' 項'; 
    if ((h.ts || 0) >= TK.shurenMax(x)) return '修練次數已用完';   /* 每人合計 10 次（指定 2 項也算 1 次） */ if (fs.cmd <= 0) return '命令不足'; if (fs.res.gold < TK.shurenCost(n, x)) return '金不足'; return true; };
  TK.shuren = function (f, id, n, P) { const ok = TK.shurenOk(f, id, n, P); if (ok !== true) return ok; const h = H(n), fs = S().F[f], x = S().X[id];
    fs.res.gold -= TK.shurenCost(n, x); fs.cmd--; h.busy = 1; h.tn = h.tn || [0, 0, 0, 0, 0]; for (const i of P) h.tn[i]++; h.ts = (h.ts || 0) + 1;   /* 次數在派出時就算 */
    TK.JOB.add({ n, f, k: 'shuren', id, P: P.slice(), side: SHN().side * TK.shurenLv(x), si: P[0], v: 0 }); TK.hBump(); return true; };   /* 428：下回合才加能力；大成功＝指定的都 +2、副屬性機率加倍 */
  /* 電腦：有修練所、金夠、命令多時，偶爾讓空閒武將修練主屬性 */
  TK.shurenAI = function (f) { const s = S(), fs = s.F[f]; if (fs.cmd < 3 || fs.res.gold < 3000 || rnd() > 0.2) return;
    for (const id of TK.citiesOf(f)) { if (!TK.shurenLv(s.X[id])) continue; const n = TK.heroesOf(f).find(q => s.H[q].at === id && !s.H[q].busy && !s.H[q].arm && !s.H[q].learn); if (!n) continue;
      TK.shuren(f, id, n, [TK.mainSt(n)]); return; } };

  /* ---------- 帶隊數（天狗兵法） ---------- */
  TK.leadAdd = n => TK.hv(n, 'leadAdd', 'a');

  /* ---------- 賞賜 ---------- */
  TK.loyCap = n => 100 - TK.hv(n, 'loyCap', 'g');
  TK.rewardGain = (n, base) => Math.round(base * (1 + TK.hv(n, 'rewardK', 'g')));
  TK.reward = function (f, n, kind) { const h = H(n), s = S().F[f]; if (!h || h.f !== f || h.cap) return '不是我方武將'; if (TK.isLord(n)) return '勢力主不需要賞賜';
    if (s.cmd <= 0) return '命令不足';
    if (/^g\d+$/.test(kind)) { const g = Math.max(100, Math.min(1000, +kind.slice(1)));   /* r3.826：金額 100～1000 */ if (s.res.gold < g) return '金不足'; s.res.gold -= g; s.cmd--; h.loy = Math.min(TK.loyCap(n), h.loy + TK.rewardGain(n, g / 100)); return true; }
    const i = s.items.indexOf(kind); if (i < 0) return '沒有這件名物'; if (h.it.length >= IT().max) return '最多持有 ' + IT().max + ' 件';
    s.items.splice(i, 1); h.it.push(kind); s.cmd--; h.loy = Math.min(TK.loyCap(n), h.loy + TK.rewardGain(n, IT().loy[itOf(kind).r] || 10)); TK.hBump(); return true; };
  TK.takeItem = function (f, n, t) { const h = H(n), s = S().F[f]; if (!h || h.f !== f) return '不是我方武將'; const i = h.it.indexOf(t); if (i < 0) return '沒有這件名物';
    h.it.splice(i, 1); s.items.push(t); h.loy = Math.max(0, h.loy - 5); TK.hBump(); return true; };

  /* ---------- 武將關係值（−100～100）：S.HR['甲|乙']；沒記錄時依出身算初始值：同家 +30、宿敵 −50、其他 0 ---------- */
  const RIV = [['源賴光', '酒吞童子'], ['源賴光', '茨木童子'], ['安倍晴明', '道滿'], ['安倍晴明', '道摩'], ['須佐之男', '八岐大蛇'], ['宙斯', '克洛諾斯'], ['奧丁', '芬里爾'], ['雅典娜', '美杜莎'], ['建御雷', '雷獸王'], ['蒼真', '道摩'], ['源義經', '武藏坊弁慶']].filter(q => q[0] !== '源義經');
  const rk = (a, b) => (a < b ? a + '|' + b : b + '|' + a), HB0 = () => { const m = {}; for (const h of TK.D.H || []) m[h.n] = h.f || ''; return m; }; let HBM = null;
  TK.hrel = function (a, b) { if (!a || !b || a === b) return 0; const R = S().HR = S().HR || {}, k = rk(a, b); if (R[k] !== undefined) return R[k]; HBM = HBM || HB0();
    if (RIV.some(q => (q[0] === a && q[1] === b) || (q[0] === b && q[1] === a))) return -50; return HBM[a] && HBM[a] === HBM[b] ? 30 : 0; };
  TK.hrelAdd = function (a, b, v) { if (!a || !b || a === b) return; const R = S().HR = S().HR || {}, k = rk(a, b); R[k] = Math.max(-100, Math.min(100, TK.hrel(a, b) + v)); };
  TK.hrelList = (n, L) => (L || Object.keys(S().H)).filter(q => q !== n && S().H[q] && !S().H[q].dead).map(q => [q, TK.hrel(n, q)]);
  TK.hrelArmyK = L => { let hi = false, lo = false; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const v = TK.hrel(L[i], L[j]); if (v >= 60) hi = true; if (v <= -40) lo = true; } return (hi ? 0.1 : 0) - (lo ? 0.1 : 0); };   /* 同隊：交好 +10%、不和 −10% */
  TK.hrelTurn = function () { const s = S(); for (const id in s.X) { const x = s.X[id]; if (!x.city || !x.o) continue; const L = Object.keys(s.H).filter(n => s.H[n].f === x.o && s.H[n].at === id && !s.H[n].cap && !s.H[n].dead);
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (TK.hrel(L[i], L[j]) <= -60) for (const n of [L[i], L[j]]) if (!TK.isLord(n)) s.H[n].loy = Math.max(0, s.H[n].loy - 1); } };   /* 同城不和：忠誠慢慢掉 */
  /* ---------- 登用 ---------- */
  TK.hireBonus = (f, n) => TK.hv(n, 'hire', 'a') + TK.TV(f, 'hire');
  TK.visitRate = function (f, env, t) { const c = TK.hs(env)[4], a = H(t).amb || 50, big = Math.min(0.15, TK.citiesOf(f).length * 0.02);
    const st = TK.hs(t), sum = st.reduce((u, v) => u + v, 0), fame = Math.max(0, Math.min(0.12, (sum - 360) / 500)), tries = Math.min(0.15, ((H(t).vf || {})[f] || 0) * 0.03);   /* r3.823：名將難、多次拜訪累積好感 */
    return Math.max(0.03, Math.min(0.9, 0.04 + (c - 50) / 450 + (100 - a) / 700 + Math.min(0.04, big) - fame + tries + TK.hireBonus(f, env) + TK.hrel(env, t) / 500 + (H(t).fav && H(t).fav.f === f && H(t).fav.u >= S().t ? 0.2 : 0) + (S().X[H(t).at] ? TK.bonus(S().X[H(t).at], 'visit') : 0))); };   /* 茶屋 */
  /* ---------- r3.823：在野武將——會移動、要相鄰才能登用、要先知道才看得到 ---------- */
  const regOf = id => (id && D().S[id] ? D().S[id].r : null);
  TK.reachRegs = f => { const own = new Set(TK.sitesOf(f).map(regOf)), V = new Set(own); own.forEach(r => (D().R[r].adj || []).forEach(q => V.add(q))); return V; };   /* 自己的區＋相鄰的區 */
  TK.wildReach = (f, n) => { const h = H(n); return !!(h && h.at && TK.reachRegs(f).has(regOf(h.at))); };
  TK.wildKnown = (f, n) => !!((H(n).kn || {})[f]);
  TK.wildKnow = (f, n) => { const h = H(n); if (!h || h.f || h.dead) return; (h.kn = h.kn || {})[f] = { t: S().t, at: h.at }; };
  TK.wildCd = (f, n) => TK.dLeft(((H(n).cd2 || {})[f]) || 0);   /* 拜訪失敗後隔幾天才能再去 */
  TK.wildOk = function (f, n, needKnow) { const h = H(n); if (!h || h.f || h.dead || h.cap) return '不是在野武將'; if (needKnow && !TK.wildKnown(f, n)) return '不知道他在哪裡';
    if (!TK.wildReach(f, n)) return '他不在我方領地或相鄰的區'; const cd = TK.wildCd(f, n); if (cd > 0) return '他還不想見我們（' + cd + ' 日）'; return true; };
  TK.wildFail = (f, n) => { const h = H(n); (h.cd2 = h.cd2 || {})[f] = S().t + 6; (h.vf = h.vf || {})[f] = (h.vf[f] || 0) + 1; };
  TK.wildAt = f => Object.keys(S().H).filter(n => { const h = H(n); return !h.f && !h.cap && !h.dead && h.at && TK.wildReach(f, n) && TK.wildCd(f, n) <= 0; });
  /* 每季移動一次：一半的在野武將移到相鄰區（或同區）的據點，城、宿場、茶屋比較受歡迎；知道的人只記得最後看到的地方 */
  /* r3.825：登用後到我方的城報到（原本留在他國的據點，守城、任命都找不到人）：同區有我方據點就去那裡，否則主城 */
  /* r3.825：調任（武將換駐地，不帶兵）：天數照距離（一個人走，每天約 370）；途中不能派工、不能出陣；城主調走＝該城城主空缺 */
  TK.moveEta = (from, to) => (from === to ? 0 : TK.D.S[from] && TK.D.S[to] ? TK.tripD('', from, to, 0) : 0);
  TK.moveHero = function (f, n, to) { const s = S(), h = H(n), x = s.X[to]; if (!h || h.f !== f) return '不是我方武將'; if (!x || x.o !== f) return '目的地不是我方領地';
    if (h.at === to) return '已經在這裡'; if (h.arm) return '出征中'; if (h.cap) return '被俘中'; if (h.mv) return '正在調任途中'; if (h.away > s.t) return '請假中'; if (h.learn) return '學習中'; if (h.busy) return '正在忙別的差事';
    const t = TK.moveEta(h.at, to); if (!t) return '到不了';
    for (const id in s.X) if (s.X[id].lord === n && id !== to) { s.X[id].lord = ''; s.X[id].dl = ''; }   /* 城主調走：原城空缺 */
    h.mv = { to, dd: TK.day() + t, d0: TK.day(), from: h.at }; h.busy = 1; return true; };
  /* ---------- 使者、訪才：路上要走 ----------
   * S.TP＝[{ id, k:'dip'｜'visit', n 使者, from, to, d0 出發日, dd 抵達日, st 0 去程｜1 到了等玩家處理｜2 回程, rd 回來那天, d 內容 }]；h.tp＝id。到了之後辦事 2 天再走回來。 */
  TK.TRIP = { W: 2,
    send(k, n, to, d) { const s = S(), h = H(n); if (!h || h.f !== s.pf || h.busy || h.arm || h.cap || h.learn) return '使者正在忙'; if (!TK.D.S[to]) return '找不到地方'; const t = TK.moveEta(h.at, to); if (h.at !== to && !t) return '到不了'; s.tpId = (s.tpId || 0) + 1; const q = { id: s.tpId, k, n, from: h.at, to, d0: TK.day(), dd: TK.day() + Math.max(1, t), st: 0, d: d || {} }; (s.TP = s.TP || []).push(q); h.tp = q.id; h.busy = 1; return q; },
    get: n => (S().TP || []).find(q => q.n === n) || null, wait: () => (S().TP || []).find(q => q.st === 1) || null,
    done(q) { q.st = 2; q.d1 = TK.day(); q.rd = TK.day() + this.W + Math.max(1, q.dd - q.d0); },
    drop(q) { const s = S(), h = H(q.n); s.TP = (s.TP || []).filter(z => z !== q); if (h && h.tp === q.id) delete h.tp; } };
  TK.tpLeft = h => { const q = (S().TP || []).find(z => z.id === h.tp); if (!q) return 0; const g = Math.max(1, q.dd - q.d0), d = TK.day(); return q.st === 2 ? Math.max(0, q.rd - d) : Math.max(0, q.dd - d) + TK.TRIP.W + g; };
  TK.tripStep = function (ev) { const s = S(), day = TK.day(); for (const q of (s.TP || []).slice()) { const h = H(q.n); if (!h || h.dead || h.cap || h.f !== s.pf || h.tp !== q.id) { TK.TRIP.drop(q); continue; } if (q.st === 0 && q.dd <= day) { q.st = 1; if (!TK.defer) TK.TRIP.done(q); } else if (q.st === 2 && q.rd <= day) { TK.TRIP.drop(q); h.busy = 0; (s.fr = s.fr || []).push(q.n); ev.push(['', { k: 'arrive', n: q.n, id: h.at, bk: 1 }]); } } };
  /* 走在路上的人（調任、使者）：給地圖畫 [{ n, from, to, k 走了幾成 }] */
  TK.travelers = function () { const s = S(), day = TK.day(), L = []; for (const n in s.H) { const h = s.H[n]; if (h.f === s.pf && h.mv && h.mv.dd != null) L.push({ n, from: h.mv.from, to: h.mv.to, k: (day - (h.mv.d0 || day)) / Math.max(1, h.mv.dd - (h.mv.d0 || day)) }); } for (const q of s.TP || []) { if (q.st === 2) { const g = q.rd - q.d1 - TK.TRIP.W; L.push({ n: q.n, from: q.to, to: q.from, k: Math.max(0, (day - q.d1 - TK.TRIP.W) / Math.max(1, g)) }); } else L.push({ n: q.n, from: q.from, to: q.to, k: (day - q.d0) / Math.max(1, q.dd - q.d0) }); } return L; };
  TK.joinAt = function (f, n) { const h = H(n); if (!h) return; const own = TK.sitesOf(f), r = h.at && D().S[h.at] ? D().S[h.at].r : null; if (h.at && S().X[h.at] && S().X[h.at].o === f) return; const same = own.filter(id => D().S[id].r === r), c = same.find(id => S().X[id].city) || same[0] || S().F[f].capId; if (c) h.at = c; };
  /* r3.826：宿場、茶屋吸引在野武將——宿場每級 +120%、茶屋每棟 +60%（最多 ×6）；有宿場的城，兩區內的在野武將也會被吸引，而且每 6 回合多一次移動機會 */
  const pull = x => { const B = (x && x.b) || []; let sh = 0, ch = 0; for (const b of B) { if (!b) continue; if (b.k === 'shuku') sh = Math.max(sh, b.lv || 1); else if (b.k === 'chaya') ch++; } return { k: Math.min(6, 1 + 1.2 * sh + 0.6 * ch), sh }; };
  const within2 = r0 => { const A = new Set([r0]); for (const q of (D().R[r0] || {}).adj || []) { A.add(q); for (const z of (D().R[q] || {}).adj || []) A.add(z); } return A; };
  TK.wildMove = function () { const s = S(), base = s.t % 9 === 4, extra = s.t % 6 === 1; if (!base && !extra) return; const ids = Object.keys(s.X), SH = ids.filter(id => s.X[id].city && pull(s.X[id]).sh > 0);
    for (const n in s.H) { const h = s.H[n]; if (h.f || h.dead || h.cap || !h.at || rnd() > (base ? 0.5 : 0.15)) continue; const r0 = regOf(h.at), R1 = new Set([r0].concat(D().R[r0] ? D().R[r0].adj || [] : [])), R2 = within2(r0);
      const far = SH.filter(id => R2.has(regOf(id)) && !R1.has(regOf(id)));   /* 兩區內有宿場的城 */
      if (!base && !far.length && !SH.some(id => R1.has(regOf(id)))) continue;   /* 加開的那次只給附近有宿場的武將 */
      const L = ids.filter(id => R1.has(regOf(id)) && id !== h.at).concat(far.filter(id => id !== h.at));   /* 加開的那次也是正常移動，只是附近有宿場才有 */
      if (!L.length) continue; let tot = 0; const W = L.map(id => { const x = s.X[id], w = (x.city ? 3 : 1) * pull(x).k * (R1.has(regOf(id)) ? 1 : 0.15); tot += w; return w; });   /* 兩區外的宿場吸引力打折 */
      let k = rnd() * tot, i = 0; for (; i < L.length - 1; i++) { k -= W[i]; if (k <= 0) break; } h.at = L[i]; const x9 = s.X[L[i]]; if (x9 && x9.city && x9.o === s.pf) { TK.wildKnow(s.pf, n); if (TK.log) TK.log(L[i], { k: 'rin', hn: n }); } }   /* 走進我方的城：馬上知道他來了 */
    if (!base) return;
    for (const f in s.F) { if (!s.F[f].alive) continue; const spy = TK.citiesOf(f).some(id => TK.bonus(s.X[id], 'spy') > 0) || (TK.ZONE && TK.ZONE.ffn(f, 'intelAll'));   /* 忍者屋敷、忍びの里：看得到的區裡的在野武將 */
      if (!spy) continue; const V = TK.visRegs ? TK.visRegs(f) : new Set(); for (const n in s.H) { const h = s.H[n]; if (!h.f && !h.dead && !h.cap && h.at && V.has(regOf(h.at))) TK.wildKnow(f, n); } } };
  TK.visit = function (f, env, t) { const s = S().F[f], h = H(t), e = H(env);
    { const ok = TK.wildOk(f, t, f === S().pf); if (ok !== true) return ok; }
    if (!e || e.f !== f || e.busy || e.arm) return '武將正在忙'; if (h.tried === S().t) return '剛拜訪過'; if (s.cmd <= 0) return '命令不足';
    s.cmd--; e.busy = 1; h.tried = S().t; if (TK.gainXp) TK.gainXp(env, (TK.D.N.hero && TK.D.N.hero.xpWork) || 0); if (rnd() >= TK.visitRate(f, env, t)) { TK.wildFail(f, t); return false; }
    h.f = f; h.loy = Math.round(55 + TK.hs(env)[4] * 0.3); h.low = 0; TK.joinAt(f, t); TK.hBump(); return true; };
  /* 俘虜登用（406 TK.judge 呼叫）：看勢力主魅力 */
  TK.capRate = function (by, n) { const L = D().FB[by].lead, c = TK.hs(L)[4], a = H(n).amb || 50;
    return Math.max(0.05, Math.min(0.95, 0.2 + (c - 50) / 150 + (100 - a) / 250 + TK.hireBonus(by, L) + TK.hv(L, 'hireCap', 'a'))); };
  TK.capHire = function (by, n) { const p = S().P.find(q => q.n === n); if (p && p.tried === S().t) return '剛勸過，過幾天再說'; if (p) p.tried = S().t;
    return rnd() < TK.capRate(by, n) ? true : n + ' 拒絕登用'; };

  /* ---------- 學習特性 ---------- */
  TK.canLearnAt = n => { const x = S().X[H(n).at]; return !!(x && x.city && x.o === H(n).f && (x.b || []).some(b => b && (b.k === 'kenkyu' || b.k === 'kojo'))); };
  TK.learnCost = n => TR().learnGold * ((H(n).tr || []).length + 1);
  TK.learnT = n => Math.max(1, Math.round(TR().learnT * (1 - TK.hv(n, 'learnT', 'a'))));
  TK.learnOk = function (n, t) { const q = trOf(t), st = TK.hs(n); if (!q || q.c === '特殊') return '不能學'; if (H(n).tr.includes(t)) return '已經有了';
    return (TR().cats[q.c] || []).some(i => st[i] >= TR().need) ? true : '能力不足'; };
  /* 幾天後有空（0＝現在就能派；出征的看抵達、調任看到任、學習看剩餘、負傷請假看期滿） */
  TK.freeIn = function (n) { const s = S(), h = H(n), day = TK.day(); if (!h || h.dead || h.cap) return 0; let t = h.bz != null ? h.bz - day : h.busy && !h.arm && !h.mv && !h.learn && !h.tp && !(h.hurt > s.t) && !(h.away > s.t) ? 10 : 0; if (h.learn) t = Math.max(t, TK.learnD(h)); if (h.away > s.t) t = Math.max(t, TK.dLeft(h.away)); if (h.hurt > s.t) t = Math.max(t, TK.dLeft(h.hurt)); if (h.mv) t = Math.max(t, h.mv.dd - day); if (h.tp) t = Math.max(t, TK.tpLeft ? TK.tpLeft(h) : 1); if (h.arm) { const a = s.A.find(q => q.id === h.arm); if (a) t = Math.max(t, TK.eta(a)); } return Math.max(0, t); };
  TK.learnD = h => (h.learn ? (h.learn.dd != null ? Math.max(1, h.learn.dd - TK.day()) : (h.learn.left || 1) * 10) : 0);   /* 學特性還要幾天 */
  TK.learn = function (f, n, t) { const s = S().F[f], h = H(n); if (!h || h.f !== f) return '不是我方武將'; if (h.busy || h.arm) return '武將正在忙'; if (h.learn) return '正在學習';
    if (h.tr.length >= TR().max) return '最多 ' + TR().max + ' 種特性'; if (!TK.canLearnAt(n)) return '要在有研究所或校場的城'; const ok = TK.learnOk(n, t); if (ok !== true) return ok;
    const g = TK.learnCost(n); if (s.res.gold < g) return '金不足'; if (s.cmd <= 0) return '命令不足';
    s.cmd--; s.res.gold -= g; h.learn = { n: t, left: TK.learnT(n) }; h.busy = 1; return true; };
  TK.forget = function (f, n, t) { const h = H(n); if (!h || h.f !== f) return '不是我方武將'; const q = trOf(t); if (!q || q.c === '特殊') return '特殊特性不能遺忘';
    const i = h.tr.indexOf(t); if (i < 0) return '沒有這個特性'; h.tr.splice(i, 1); TK.hBump(); return true; };

  /* ---------- 每回合（403 endTurn：行動重置之後） ---------- */
  TK.heroTurn = function (ev) { const s = S(), season = s.t % 9 === 0; if (s.hq && s.hq.length) { ev.push(...s.hq.slice(-6)); s.hq = []; }
    for (const n in s.H) { const h = s.H[n]; if (!h.lv || h.dead) continue;
      if (!h.f || h.cap || TK.isLord(n)) continue;
      if (season) { const v = TK.polV(h.f, 'hozen'); if (v) h.loy = Math.min(TK.loyCap(n), h.loy + v); }   /* 政策 領土保全 */
      if (season && h.amb >= 70) h.loy = Math.max(h.loyMin || 0, h.loy - 1);   /* 成親、還人情：忠誠下限 */
      const x = s.X[h.at]; if (x && x.city && x.o === h.f) h.loy = Math.min(TK.loyCap(n), h.loy + TK.cv(x, 'loyCity'));
      h.low = h.loy < 40 ? (h.low || 0) + 1 : 0;
      if (h.low >= 6 && h.amb >= 70 && !h.arm && rnd() < 0.1) { const f = h.f; h.f = ''; h.low = 0; h.learn = null; for (const id in s.X) if (s.X[id].lord === n) { s.X[id].lord = ''; s.X[id].dl = ''; } TK.hBump(); if (f === s.pf) ev.push({ k: 'defect', n }); } }
    /* 城：治安下限（神諭之子）、城主治安加成、禍津 */
    const cur = {}; for (const f in s.F) if (s.F[f].alive) { const c = TK.TV(f, 'curse'); if (c) cur[f] = c; }
    for (const id in s.X) { const x = s.X[id]; if (!x.city || !x.o) continue;
      x.dev.sec = Math.min(TK.devCap('sec'), x.dev.sec + TK.cv(x, 'secCity'));
      for (const f in cur) if (f !== x.o && D().R[D().S[id].r].adj.concat([D().S[id].r]).some(r => TK.regOwner(r) === f)) x.dev.sec = Math.max(0, x.dev.sec - cur[f]);
      const mn = TK.TV(x.o, 'secMin'); if (mn) x.dev.sec = Math.max(x.dev.sec, mn); } };
  /* 旱災：相鄰區有「旱災」的敵方 → 糧 −20%（403 收入用） */
  TK.drought = function (id, f) { const r = D().S[id].r; let m = 0; for (const q of D().R[r].adj.concat([r])) { const o = TK.regOwner(q); if (o && o !== f) m = Math.max(m, TK.TV(o, 'drought')); } return m; };

  /* ---------- 電腦 ---------- */
  TK.aiHero = function (f) { const s = S(), fs = s.F[f]; if (!fs || !fs.alive) return;
    /* r3.825：沒有城主的城（攻下的、城主被俘、升城後）補任：政治高、沒出征、不是別城城主的武將，前線、治安低的城優先 */
    { const lords = new Set(Object.values(s.X).filter(x => x.lord && x.city).map(x => x.lord)); const L = TK.citiesOf(f).filter(id => { const x = s.X[id], h = x.lord && H(x.lord); return !h || h.f !== f || h.cap || h.dead; });
      for (const id of L.sort((a, b) => s.X[a].dev.sec - s.X[b].dev.sec)) { const n = TK.heroesOf(f).filter(q => !TK.isLord(q) && !lords.has(q) && !H(q).arm && !H(q).cap && !H(q).learn).sort((a, b) => TK.hs(b)[3] - TK.hs(a)[3])[0]; if (!n) break; if (TK.setLord(f, id, n) === true) lords.add(n); }
      const all = new Set(Object.values(s.X).filter(x => x.lord).map(x => x.lord)), idle = TK.heroesOf(f).filter(q => !TK.isLord(q) && !all.has(q) && !H(q).arm && !H(q).cap && !H(q).learn && !H(q).busy);   /* v5：閒置武將（留 2 位）派去據點當領主 */
      if (idle.length > 2) { const id = TK.sitesOf(f).filter(q => !s.X[q].city && !s.X[q].lord).sort((a, b) => s.X[b].lv - s.X[a].lv)[0]; if (id) TK.setRyo(f, id, idle.sort((a, b) => TK.hs(b)[3] - TK.hs(a)[3])[0]); } }
    for (const n of TK.heroesOf(f)) { if (fs.cmd <= 1) break; const h = s.H[n]; if (TK.isLord(n) || h.loy >= 50 || fs.res.gold < 3000) continue; TK.reward(f, n, h.loy < 35 ? 'g1000' : 'g500'); }
    if (fs.cmd > 2) { const W = TK.wildAt(f); if (W.length && rnd() < 0.12) {   /* r3.823：電腦不再每回合狂拜訪 */ const env = TK.heroesOf(f).filter(n => !s.H[n].busy && !s.H[n].arm).sort((a, b) => TK.hs(b)[4] - TK.hs(a)[4])[0]; if (env) TK.visit(f, env, W[0]); } }
    if (fs.cmd > 2 && fs.res.gold > 6000 && rnd() < 0.15) { const L = TK.heroesOf(f).filter(n => !s.H[n].busy && !s.H[n].arm && !s.H[n].learn && s.H[n].tr.length < TR().max && TK.canLearnAt(n));
      for (const n of L) { const t = TR().gen.find(q => TK.learnOk(n, q.n) === true && !q.e.every(e => e[2] === 'x')); if (t && TK.learn(f, n, t.n) === true) break; } }
    TK.shurenAI(f); };
})();
}));

/* ■ 417_tk_diplo
 * 說明    : 天下爭霸——外交與貿易（純邏輯，不碰畫面）。
 *           關係 S.R['甲|乙']＝{ fr 友好度 0–100, al 同盟到第幾回合, tr 停戰到第幾回合, war 最近交戰回合, pt 港口通商, hc 請求出兵冷卻到 }。
 *           同盟、停戰中不能互攻（出征、野戰、電腦選目標都擋）。出征打對方：友好度 −20、通商中止。
 *           交涉都要派 1 位武將（花 1 道命令、武將本回合已行動）；毀約不用。成功率看使者魅力（離間、勸降另看智力）、友好度、雙方國力、特性（辯才、名家、鬼謀…）、科技。
 *             送禮：金或名物，友好度 +（金÷250×魅力係數，最多 +15；名物 +10／15／20）。
 *             同盟：友好度 70 以上，3 年（108 回合）。停戰：付金，1 年（36 回合）。
 *             離間：對方一位武將忠誠 −15～−25（看破、讀心可擋）。勸降：對方國力不到我方 20%、只剩 1 座城和 3 個以下據點；成功＝對方全部領地、部隊、名物歸我方，
 *             野心 70 以上或忠誠低於 50 的武將變成在野，其他（含勢力主）加入我方。毀約：雙方 −40，其他勢力對我方 −10。
 *             請盟友出兵：盟友從離目標最近的據點派一支部隊（地圖上看得到，標「援」），12 回合一次。
 *             港口通商：雙方都有港口據點、友好度 50 以上；每回合各收金 40×min(3, 雙方港口數)。
 *           市場：糧、木、石、鐵對金，基準價（每 100 單位）糧 50、木 60、石 70、鐵 120；秋糧便宜、冬糧貴，打仗時鐵漲，買賣會推價；賣出打八折。不花命令。
 *           商人：每季開始 60% 出現，停 9 回合，賣 3–5 件名物（珍品、名物，少數神器）。
 *           商路：己方占領的區連在一起、裡面有 2 座以上城：每回合金 15×（城數−1）×區數。
 *           電腦：被比自己強的兩家以上夾著時找盟友；強大時勸降弱小鄰國；謀略、好戰性格偶爾毀約；送禮修好、離間、通商、市場買賣、跟商人買。
 * 依賴    : 403、404、406（TK.march、TK.power、TK.siteSide）、410、412
 */
G.MOD(3470, '417_tk_diplo', (function () {
  'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, S = () => TK.S, D = () => TK.D, X = id => TK.S.X[id], H = n => TK.S.H[n], rnd = () => TK.rnd();
  const key = (a, b) => (a < b ? a + '|' + b : b + '|' + a);
  const hash = s => { let a = 2166136261; for (const c of s) a = Math.imul(a ^ c.charCodeAt(0), 16777619); return (a >>> 0) / 4294967296; };
  const BASE = { food: 50, wood: 60, stone: 70, iron: 120 }, MR = Object.keys(BASE);
  TK.MR = MR; TK.MBASE = BASE;

  /* ---------- 狀態 ---------- */
  TK.dipFix = function () { const s = S(); if (!s) return; s.R = s.R || {}; if (!s.MK) s.MK = { p: Object.assign({}, BASE), h: [] }; if (s.MC === undefined) s.MC = null; };
  TK.rel = (a, b) => { const s = S(), k = key(a, b); if (s.R[k] && s.R[k].fr > 100) s.R[k].fr = 100; return s.R[k] || (s.R[k] = { fr: Math.round(42 + hash(k) * 16), al: 0, tr: 0, war: -999, pt: 0, hc: 0 }); };
  TK.allied = (a, b) => !!(a && b && a !== b && TK.rel(a, b).al > S().t);
  TK.truced = (a, b) => !!(a && b && a !== b && TK.rel(a, b).tr > S().t);
  TK.peace = (a, b) => TK.allied(a, b) || TK.truced(a, b);
  TK.relOf = function (a, b) { if (TK.allied(a, b)) return { k: 'al', n: '同盟', left: TK.rel(a, b).al - S().t }; if (TK.truced(a, b)) return { k: 'tr', n: '停戰', left: TK.rel(a, b).tr - S().t };
    if (TK.rel(a, b).war > S().t - 36) return { k: 'war', n: '交戰' }; return { k: 'nt', n: '中立' }; };
  const addFr = (a, b, v) => { const r = TK.rel(a, b); r.fr = Math.max(0, Math.min(100, Math.round(r.fr + v))); };
  /* 出征打對方（406 TK.march 呼叫） */
  /* r3.819：信用（0–100，預設 50）——守約、送禮、通商、答應對方提議會升；毀約、停戰中出兵會大降，而且別家也看在眼裡 */
  TK.cred = (a, b) => { const r = TK.rel(a, b); if (r.cr === undefined) r.cr = 50; return r.cr; };
  TK.credAdd = (a, b, v, all) => { const r = TK.rel(a, b); r.cr = Math.max(0, Math.min(100, Math.round(TK.cred(a, b) + v))); if (all) for (const q in S().F) if (q !== a && q !== b && S().F[q].alive) { const r2 = TK.rel(a, q); r2.cr = Math.max(0, Math.min(100, Math.round(TK.cred(a, q) + all))); } };
  const brkLoy = f => { for (const n of TK.heroesOf(f)) if (!TK.isLord(n)) H(n).loy = Math.max(0, H(n).loy - 5); };   /* v5：毀約，自家武將忠誠 −5 */
  TK.onAttack = function (f, g) { if (!f || !g || f === g) return; const r = TK.rel(f, g), brk = TK.truced(f, g) || r.al > S().t; r.war = S().t; r.pt = 0; addFr(f, g, -20); if (brk) { r.tr = 0; r.al = 0; TK.credAdd(f, g, -50, -15); brkLoy(f); } };   /* 停戰、同盟中出兵＝毀約 */
  /* 國力（外交用）：全部駐軍＋部隊的戰力 */
  TK.facPower = f => TK.sitesOf(f).reduce((a, id) => a + TK.power(TK.siteSide(id)), 0) + S().A.filter(q => q.f === f).reduce((a, q) => a + TK.power({ f, tr: q.tr, H: q.H }), 0);
  const neighbors = f => { const R = D().R, own = new Set(TK.sitesOf(f).map(id => D().S[id].r)), out = new Set();
    for (const r of own) for (const t of R[r].adj.concat(R[r].sea || [])) for (const id of D().RS[t]) { const o = X(id).o; if (o && o !== f) out.add(o); } return [...out]; };
  TK.neighbors = neighbors;
  TK.ports = f => TK.sitesOf(f).filter(id => D().S[id].port).length;

  /* ---------- 成功率 ---------- */
  const persK = { calm: 0.1, guard: 0.1, plot: 0, war: -0.1 };
  const dipB = (f, env) => TK.hv(env, 'dipl', 'x') + TK.TV(f, 'dipl');
  const plotB = (f, env) => TK.hv(env, 'plot', 'x') + Math.min(0.25, Math.max(0, ...TK.citiesOf(f).map(id => TK.bonus(S().X[id], 'plot') + (TK.ZONE ? TK.ZONE.val(S().X[id], 'plot') : 0)), 0));   /* 忍者屋敷；432 隱里 */
  const hasHero = (g, k) => TK.heroesOf(g).some(n => TK.hv(n, k, 'x'));
  /* 勸降條件：對方國力不到我方 20%，而且只剩 1 座城、3 個以下據點 */
  TK.surOk = (f, g) => TK.facPower(g) <= TK.facPower(f) * 0.2 && TK.citiesOf(g).length <= 1 && TK.sitesOf(g).length <= 3;
  TK.truceCost = g => 1000 + TK.citiesOf(g).length * 500;
  TK.dipRate = function (f, g, act, env, arg, deal) { if (TK.DEAL && TK.DEAL.acts.includes(act)) return TK.DEAL.rate(f, g, act, env, arg, deal);   /* 425：同盟、停戰、通商、出兵看條件 */
    const st = TK.hs(env), c = st[4], it = st[2], fr = TK.rel(f, g).fr, pk = persK[D().FB[g].pers] || 0, P = Math.max(1, TK.facPower(f)), Q = Math.max(1, TK.facPower(g));
    let p = 0;
    if (act === 'gift') return 1;
    if (act === 'ally') p = 0.3 + (fr - 70) / 60 + (c - 50) / 150 + dipB(f, env) + pk;
    else if (act === 'truce') p = 0.35 + (fr - 50) / 100 + (c - 50) / 150 + dipB(f, env) + (P > Q ? 0.15 : -0.1) + pk;
    else if (act === 'split') { const t = arg && TK.hs(arg)[2]; if (!arg || TK.hv(arg, 'noSplit', 'x')) return 0; p = (0.25 + (it - t) / 100 + plotB(f, env)) * (hasHero(g, 'plotDef') ? 0.5 : 1); }
    else if (act === 'sur') { if (!TK.surOk(f, g)) return 0; p = 0.05 + (1 - Q / (P * 0.2)) * 0.3 + (c - 50) / 200 + plotB(f, env) + dipB(f, env) + (D().FB[g].pers === 'war' ? -0.1 : 0); }
    else if (act === 'help') p = 0.4 + (fr - 70) / 50 + (c - 50) / 150 + dipB(f, env);
    else if (act === 'trade') p = 0.5 + (fr - 50) / 100 + (c - 50) / 150 + dipB(f, env);
    return Math.max(0.05, Math.min(0.95, p)); };
  /* 交涉前的條件（回傳原因字串，或 true） */
  TK.dipOk = function (f, g, act, arg, deal) { const s = S(), fs = s.F[f]; if (!s.F[g] || !s.F[g].alive) return '對方已經滅亡';
    const al = TK.allied(f, g), tr = TK.truced(f, g), fr = TK.rel(f, g).fr;
    if (act === 'meet') { const n = TK.rel(f, g).ngT || 0; return n > s.t ? '剛談不攏，' + TK.dLeft(n) + ' 日後才肯再見使者' : true; }   /* 會談：到了再決定談什麼（426） */
    if (act === 'ally') { if (al) return '已經同盟'; if (fr < 40) return '友好度要 40 以上'; }
    if (act === 'truce') { if (al) return '已經同盟'; if (tr) return '已經停戰'; if (TK.relOf(f, g).k !== 'war') return '沒有在交戰'; }   /* 沒在打仗不必停戰 */
    if (deal && TK.DEAL) { const a2 = TK.DEAL.afford(f, deal); if (a2 !== true) return a2; }
    if (act === 'sur' && !TK.surOk(f, g)) return '對方國力還不夠弱';
    if (act === 'break' && !al) return '沒有同盟';
    if (act === 'help') { if (!al) return '要先同盟'; if (TK.rel(f, g).hc > s.t) return '盟友還在整軍（' + TK.dLeft(TK.rel(f, g).hc) + ' 日後）'; if (!arg || !X(arg) || X(arg).o === f || X(arg).o === g) return '要選敵方的據點'; if (TK.peace(g, X(arg).o)) return '盟友跟對方有約'; }
    if (act === 'trade') { if (TK.rel(f, g).pt) return '已經通商'; if (!TK.ports(f) || !TK.ports(g)) return '雙方都要有港口'; if (fr < 50) return '友好度要 50 以上'; if (TK.relOf(f, g).k === 'war') return '交戰中'; }
    if (act === 'split' && (!arg || !H(arg) || H(arg).f !== g || TK.isLord(arg))) return '要選對方的武將';
    if (act === 'gift') { if (!arg) return '要選禮物'; if (arg.item ? !fs.items.includes(arg.item) : (fs.res[arg.r] || 0) < arg.v) return '資源不足'; }
    return true; };

  /* ---------- 交涉 ---------- */
  /* 回傳 true 成功、false 失敗（對方拒絕）、字串＝不能做 */
  TK.dip = function (f, g, act, env, arg, deal, again) { const s = S(), fs = s.F[f]; const ok = TK.dipOk(f, g, act, arg, deal); if (ok !== true) return ok;   /* again：對方還價後再談一次（不再花命令、使者） */
    if (act === 'break') { const r = TK.rel(f, g); r.al = 0; addFr(f, g, -40); TK.credAdd(f, g, -40, -10); brkLoy(f); if (TK.NEWS) TK.NEWS.dip(f, g, 'break'); for (const q in s.F) if (q !== f && q !== g && s.F[q].alive) addFr(f, q, -10); return true; }
    const e = H(env), isD = TK.DEAL && TK.DEAL.acts.includes(act); if (!(again && isD)) { if (!e || e.f !== f || (e.busy && !e.tp) || e.arm || e.cap) return '使者正在忙'; if (fs.cmd <= 0) return '命令不足'; fs.cmd--; e.busy = 1; if (TK.gainXp) TK.gainXp(env, (TK.D.N.hero && TK.D.N.hero.xpWork) || 0); }
    const p = TK.dipRate(f, g, act, env, arg, deal), win = rnd() < p, r = TK.rel(f, g);
    if (act === 'gift') { const c = TK.hs(env)[4], ck = TK.ZONE && TK.ZONE.ffn(f, 'chakai') ? 1.5 : 1, frK = (a, b, v) => addFr(a, b, v * ck); if (arg.item)   /* 432 茶園屋敷：茶會，贈禮 ×1.5 */ { const i = fs.items.indexOf(arg.item); fs.items.splice(i, 1); s.F[g].items.push(arg.item); frK(f, g, { 神器: 20, 名物: 15, 珍品: 10 }[TK.itOf(arg.item).r] || 10); }
      else { fs.res[arg.r] -= arg.v; s.F[g].res[arg.r] += arg.v; frK(f, g, Math.min(15, Math.max(1, arg.v * (arg.r === 'gold' ? 1 : 0.5) / 250 * (1 + (c - 50) / 100)))); } TK.credAdd(f, g, 2); return true; }
    if (!win) { if (act === 'split') addFr(f, g, -5); if (isD && !again) { const c = TK.DEAL.counter(f, g, act, env, arg, deal || TK.DEAL.empty()); if (c) return { counter: c }; } if (isD) addFr(f, g, -2); return false; }   /* 談崩：友好小降；差不多就還價 */
    if (isD) { const cn = TK.DEAL.can(f, g, deal); if (cn !== true) return cn; }   /* r3.825：先確認雙方付得起、盟友派得出兵，才交付、加信用 */
    if (act === 'help') { r.hc = s.t + 12; const a = TK.aiAttack(g, arg, f); if (!a) { r.hc = s.t; return '盟友派不出兵'; } }
    if (isD) { TK.DEAL.apply(f, g, act, deal); TK.credAdd(f, g, 3); }
    if (TK.NEWS) TK.NEWS.dip(f, g, act);   /* 434：別家的外交寫進天下動向 */
    if (act === 'ally') { r.al = s.t + 108; r.tr = 0; addFr(f, g, 5); }
    else if (act === 'truce') r.tr = s.t + 36;
    else if (act === 'split') { const h = H(arg); h.loy = Math.max(0, h.loy - Math.round(15 + TK.hs(env)[2] / 10)); TK.hBump(); }
    else if (act === 'sur') TK.annex(f, g);
    else if (act === 'help') {}
    else if (act === 'trade') r.pt = 1;
    return true; };
  /* 勸降成功：對方全部歸我方 */
  TK.annex = function (f, g) { const s = S();
    for (const id of TK.sitesOf(g)) { const x = X(id); x.o = f; x.lord = ''; x.dl = ''; if (x.cap) x.cap = 0; }
    for (const a of s.A) if (a.f === g) a.f = f;
    for (const n of Object.keys(s.H)) { const h = s.H[n]; if (h.f !== g || h.dead) continue; if (h.cap) { continue; }
      if (!TK.isLord(n) && (h.amb >= 70 || h.loy < 50)) { h.f = ''; h.arm = null; for (const a of s.A) if (a.f === f) a.H = a.H.filter(q => q !== n); } else { h.f = f; h.loy = 50; h.low = 0; } }
    for (const p of s.P) if (p.by === g) p.by = f;
    s.F[f].items = s.F[f].items.concat(s.F[g].items || []); s.F[g].items = []; for (const k in s.F[g].res) { s.F[f].res[k] += s.F[g].res[k]; s.F[g].res[k] = 0; }
    s.F[g].alive = 0; s.F[g].capId = ''; TK.hBump(); (s.dipEv = s.dipEv || []).push({ k: 'annex', f, g }); };
  /* 派一支部隊打 tgt（請盟友出兵、電腦用）：從最近、兵最多的據點出發；help＝替誰出兵（地圖上標「援」） */
  TK.aiAttack = function (f, tgt, help) { const s = S(), m = D().N.mil, r1 = D().S[tgt].r; let best = null;
    for (const from of TK.sitesOf(f)) { const pa = TK.path(D().S[from].r, r1); if (!pa) continue; const n = Math.floor(TK.teams(X(from).tr) * 0.6); if (n < 10) continue; const sc = n - pa.length * 8; if (!best || sc > best.sc) best = { from, sc, n }; }
    if (!best) return null; const hs = TK.freeHeroes(f).sort((a, b) => TK.hs(b)[0] - TK.hs(a)[0]).slice(0, TK.maxGen(tgt)); if (!hs.length) return null;
    const pool = Object.assign({}, X(best.from).tr), units = []; let left = best.n;
    for (const n of hs) { if (left <= 0) break; const k = Object.keys(pool).sort((a, b) => pool[b] - pool[a])[0]; if (!k || !pool[k]) break; const c = Math.min(TK.leadTeams(n), pool[k], left); units.push({ n, k, c }); pool[k] -= c; left -= c; }
    if (!units.length) return null; if (s.F[f].res.food < TK.marchCost(TK.unitsTr(units))) s.F[f].res.food = TK.marchCost(TK.unitsTr(units));   /* 援軍的兵糧盟友自己出（不夠就補到剛好） */
    const a = TK.march(f, best.from, tgt, units, 'atk', null, 1); if (typeof a === 'string') return null; if (help) a.help = help; return a; };

  /* ---------- 市場 ---------- */
  TK.mkPrice = r => Math.max(1, Math.round(S().MK.p[r]));
  /* r3.826：電腦買賣——糧、木、石、鐵各自缺了就買、多了就賣（每種一回合最多一次；買要留住預備金；倉庫快滿也賣） */
  TK.aiMarket = function (f) { const fs = S().F[f]; if (!fs || !fs.alive) return; const cap = TK.storeCap ? TK.storeCap(f) : 1e9, rv = TK.reserve ? TK.reserve(f).gold : 0;
    const LO = { food: 3000, wood: 1500, stone: 1500, iron: 800 }, HI = { food: 60000, wood: 15000, stone: 15000, iron: 8000 }, Q = { food: 3000, wood: 1500, stone: 1500, iron: 800 };
    for (const r of ['food', 'wood', 'stone', 'iron']) { const v = fs.res[r] || 0, hi = Math.min(HI[r], cap * 0.85);
      if (v < LO[r]) { if (fs.res.gold - TK.mkBuyCost(r, Q[r]) > rv + 1500) TK.mkBuy(f, r, Q[r]); }
      else if (v > hi) TK.mkSell(f, r, Math.min(Math.round((v - hi * 0.8) / 100) * 100, r === 'food' ? 5000 : 1000)); } };
  TK.mkBuyCost = (r, q) => Math.round(S().MK.p[r] * q / 100);
  TK.mkSellGain = (r, q) => Math.round(S().MK.p[r] * q / 100 * 0.8);
  TK.mkBuy = function (f, r, q) { const fs = S().F[f], c = TK.mkBuyCost(r, q); if (fs.res.gold < c) return '金不足'; fs.res.gold -= c; fs.res[r] += q; if (f === S().pf) (S().mkL = S().mkL || {})[r + 'b'] = [Math.round(c / q * 100), S().t]; S().MK.p[r] = Math.min(BASE[r] * 2.5, S().MK.p[r] * (1 + 0.004 * q / 100)); return true; };
  TK.mkSell = function (f, r, q) { const fs = S().F[f]; if ((fs.res[r] || 0) < q) return TK.RN[r] + '不足'; fs.res[r] -= q; if (f === S().pf) (S().mkL = S().mkL || {})[r + 's'] = [Math.round(TK.mkSellGain(r, q) / q * 100), S().t]; fs.res.gold += TK.mkSellGain(r, q); S().MK.p[r] = Math.max(BASE[r] * 0.4, S().MK.p[r] * (1 - 0.004 * q / 100)); return true; };
  function mkTurn() { const s = S(), M = s.MK, se = TK.season(), war = s.A.length;
    for (const r of MR) { let t = BASE[r]; if (r === 'food') t *= se === 2 ? 0.75 : se === 3 ? 1.15 : 1; if (r === 'iron') t *= Math.min(1.5, 1 + war * 0.02);
      M.p[r] = Math.max(BASE[r] * 0.4, Math.min(BASE[r] * 2.5, M.p[r] + (t - M.p[r]) * 0.1 + BASE[r] * (rnd() - 0.5) * 0.06)); }
    M.h.push(MR.map(r => Math.round(M.p[r]))); if (M.h.length > 36) M.h.shift(); }

  /* ---------- 商人 ---------- */
  const owned = () => { const s = S(), o = new Set(); for (const f in s.F) for (const t of s.F[f].items || []) o.add(t); for (const n in s.H) for (const t of s.H[n].it || []) o.add(t); return o; };
  const PRICE = { 珍品: 2500, 名物: 8000, 神器: 30000 };
  function mcTurn() { const s = S(); if (s.MC && s.MC.until <= s.t) s.MC = null; if (s.MC || s.t % 9 !== 0 || rnd() >= 0.6) return;
    const own = owned(), L = D().IT.list.filter(q => !own.has(q.n) && !q.src), goods = [], n = 3 + Math.floor(rnd() * 3);
    for (let i = 0; i < n && L.length; i++) { const r = rnd(), rk = r < 0.03 ? '神器' : r < 0.3 ? '名物' : '珍品', P = L.filter(q => q.r === rk), pool = P.length ? P : L, q = pool[Math.floor(rnd() * pool.length)]; L.splice(L.indexOf(q), 1);
      goods.push({ n: q.n, price: Math.round(PRICE[q.r] * (0.9 + rnd() * 0.3) / 50) * 50 }); }
    s.MC = { until: s.t + 9, goods }; }
  /* 電腦勢力自己找到的名物（開局不分發）：每一季一次機會，每家最多 2 件、全部電腦最多 20 件；神器和指定來源的不會出現 */
  function aiFind() { const s = S(); if (s.t % 9 !== 4) return; const own = owned(), F = Object.keys(s.F).filter(f => f !== s.pf && s.F[f].alive); let tot = F.reduce((a, f) => a + (s.F[f].items || []).length, 0);
    for (const f of F) { if (tot >= 20) return; if ((s.F[f].items || []).length >= 2 || rnd() >= 0.15) continue; const rk = rnd() < 0.2 ? '名物' : '珍品', L = D().IT.list.filter(q => q.r === rk && !q.src && !own.has(q.n)); if (!L.length) continue; const n = L[Math.floor(rnd() * L.length)].n; (s.F[f].items = s.F[f].items || []).push(n); own.add(n); tot++; } }
  TK.mcBuy = function (f, n) { const s = S(), M = s.MC; if (!M) return '商人不在'; const g = M.goods.find(q => q.n === n); if (!g) return '已經賣完'; const fs = s.F[f]; if (fs.res.gold < g.price) return '金不足';
    fs.res.gold -= g.price; fs.items.push(n); M.goods = M.goods.filter(q => q !== g); return true; };

  /* ---------- 商路、通商收入 ---------- */
  TK.routes = function (f) { const R = D().R, own = [...new Set(TK.sitesOf(f).map(id => D().S[id].r))].filter(r => TK.regOwner(r) === f), seen = new Set(), out = [];
    for (const r0 of own) { if (seen.has(r0)) continue; const comp = [], q = [r0]; seen.add(r0); while (q.length) { const r = q.shift(); comp.push(r); for (const t of R[r].adj) if (own.includes(t) && !seen.has(t)) { seen.add(t); q.push(t); } }
      const cs = comp.reduce((a, r) => a + D().RS[r].filter(id => X(id).city && X(id).o === f).length, 0); if (cs >= 2 && comp.length >= 2) out.push({ regs: comp, cities: cs, gold: 15 * (cs - 1) * comp.length }); }
    return out; };
  TK.ptList = f => Object.keys(S().F).filter(g => g !== f && S().F[g].alive && TK.rel(f, g).pt);
  TK.ptGold = (f, g) => { const z = TK.ZONE, up = z && z.ffn(f, 'trade1') ? 1 : 0; return Math.round(40 * Math.min(3 + up, TK.ports(f) + up, TK.ports(g) + up) * (1 + (z && z.ffn(f, 'freeFee') ? 0.25 : 0) + (z ? Math.max(0, ...TK.citiesOf(f).map(id => z.val(TK.S.X[id], 'trade'))) : 0))); };   /* 432：問屋場、樂市樂座、港町 */
  TK.tradeIncome = f => ({ port: TK.ptList(f).reduce((a, g) => a + TK.ptGold(f, g), 0), route: TK.routes(f).reduce((a, q) => a + q.gold, 0) });

  /* ---------- 每回合（403 endTurn 呼叫） ---------- */
  TK.dipTurn = function (ev) { const s = S(); TK.dipFix();
    for (const k in s.R) { const r = s.R[k], [a, b] = k.split('|'); if (!s.F[a] || !s.F[b] || !s.F[a].alive || !s.F[b].alive) continue;
      if (r.pt && (TK.relOf(a, b).k === 'war' || !TK.ports(a) || !TK.ports(b))) r.pt = 0;
      if (s.t % 9 === 0) r.fr = Math.max(0, Math.min(100, Math.round(r.fr + (TK.allied(a, b) ? 2 : r.fr > 50 ? -1 : r.fr < 50 ? 1 : 0))));
      if (r.al && r.al === s.t && (a === s.pf || b === s.pf)) ev.push({ k: 'alEnd', g: a === s.pf ? b : a }); }
    for (const f in s.F) { if (!s.F[f].alive) continue; const t = TK.tradeIncome(f); s.F[f].res.gold += t.port + t.route; }
    mkTurn(); mcTurn(); aiFind();
    for (const f in s.F) if (f !== s.pf && s.F[f].alive && rnd() < 0.25) { const R = s.F[f].res, rv = TK.reserve ? TK.reserve(f) : { gold: 0 }, hg = Math.min(R.gold, rv.gold); R.gold -= hg; TK.aiDip(f, ev); R.gold += hg; }   /* 外交送錢不動兵餉的錢 */
    if (s.dipEv && s.dipEv.length) { ev.push(...s.dipEv); s.dipEv = []; }
    if (TK.DEAL) TK.DEAL.turn(ev);   /* 425：進貢、出兵承諾 */
    if (s.prop) s.prop = s.prop.filter(q => q.t >= s.t - 3 && s.F[q.f] && s.F[q.f].alive); };   /* 提議 3 回合沒回就作廢 */

  /* ---------- 電腦外交 ---------- */
  /* 電腦向玩家提議（同盟、停戰、通商）：放進 S.prop，畫面跳出來讓玩家回覆；同一家 18 回合內最多提一次 */
  function propose(f) { const s = S(), me = s.pf; if (!s.F[me] || !s.F[me].alive) return false; const r = TK.rel(f, me); if ((r.pp || -99) > s.t - 18 || (s.prop || []).some(q => q.f === f)) return false;
    const P = TK.facPower(f), Q = TK.facPower(me), nb = neighbors(f).includes(me), cr = TK.cred(f, me); let act = null;   /* r3.819：信用低於 25 的話只會來談停戰 */
    if (TK.relOf(f, me).k === 'war' && !TK.peace(f, me) && P < Q * 0.6 && rnd() < 0.4) act = 'truce';
    else if (cr >= 25 && nb && !TK.allied(f, me) && r.fr >= 70 && neighbors(f).filter(g => g !== me && TK.facPower(g) > P && !TK.peace(f, g)).length >= 1 && rnd() < 0.3) act = 'ally';
    else if (cr >= 25 && !r.pt && TK.ports(f) && TK.ports(me) && r.fr >= 50 && TK.relOf(f, me).k !== 'war' && rnd() < 0.2) act = 'trade';
    if (!act && TK.DEAL && rnd() < 0.15) { const h = TK.DEAL.helpAsk(f); if (h) { r.pp = s.t; (s.prop = s.prop || []).push(Object.assign({ f, t: s.t }, h)); return true; } }   /* 請玩家出兵 */
    if ((!act || act === 'truce' && TK.DEAL && TK.DEAL.want(f, me, act) <= 0) && TK.DEAL && cr >= 25 && nb && rnd() < 0.12) { const o = TK.DEAL.wantAsk(f, me); if (o) { r.pp = s.t; (s.prop = s.prop || []).push(Object.assign({ f, t: s.t }, o)); return true; } }   /* 跟玩家要地、要名物 */
    if (!act) return false; if (TK.DEAL && TK.DEAL.want(f, me, act) <= 0) return false;   /* 自己不想要就不提 */
    r.pp = s.t; (s.prop = s.prop || []).push({ f, act, t: s.t, deal: TK.DEAL ? TK.DEAL.offer(f, me, act) : null }); return true; }
  TK.propAnswer = function (i, yes) { const s = S(), q = (s.prop || [])[i]; if (!q) return '提議已過期'; s.prop.splice(i, 1); if (!s.F[q.f] || !s.F[q.f].alive) return '對方已經滅亡';
    const r = TK.rel(q.f, s.pf); if (!yes) { addFr(q.f, s.pf, q.act === 'help' ? -6 : -3); if (q.act === 'help') TK.credAdd(s.pf, q.f, -5); return true; }
    if (q.deal && TK.DEAL) { const a2 = TK.DEAL.can(q.f, s.pf, q.deal); if (a2 !== true) { s.prop.splice(i, 0, q); return a2 === '對方付不出約定的資源' ? '對方現在付不出約定的資源，這份提議先保留' : a2.replace('資源不足', '我方資源不足'); } TK.DEAL.apply(q.f, s.pf, q.act, q.deal); }   /* r3.825：雙方都付得起才成立；失敗不加信用、提議保留 */
    TK.credAdd(s.pf, q.f, 4);   /* 條件：電腦給的、要玩家付的 */
    if (q.act === 'help') { (s.PM = s.PM || []).push({ f: q.f, tgt: q.tgt, until: s.t + 12 }); return true; }
    if (q.act === 'ally') { r.al = s.t + 108; r.tr = 0; addFr(q.f, s.pf, 5); } else if (q.act === 'truce') r.tr = s.t + 36; else if (q.act === 'trade') r.pt = 1; return true; };
  TK.aiDip = function (f, ev) { const s = S(), fs = s.F[f], fd = D().FB[f]; if (fs.cmd <= 0) return; if (propose(f)) return; const env = () => TK.heroesOf(f).filter(n => !H(n).busy && !H(n).arm).sort((a, b) => TK.hs(b)[4] - TK.hs(a)[4])[0];
    const nb = neighbors(f), P = TK.facPower(f), strong = nb.filter(g => TK.facPower(g) > P && !TK.peace(f, g));
    /* 夾擊：找盟友（先送禮拉友好度） */
    if (strong.length >= 2) { const c = nb.filter(g => !strong.includes(g) && !TK.allied(f, g)).sort((a, b) => TK.rel(f, b).fr - TK.rel(f, a).fr)[0] || strong.sort((a, b) => TK.rel(f, b).fr - TK.rel(f, a).fr)[1];
      if (c && c !== s.pf) { const e = env(); if (!e) return; if (TK.rel(f, c).fr >= 70) TK.dip(f, c, 'ally', e, undefined, TK.DEAL ? TK.DEAL.auto(f, c, 'ally', e) : undefined); else if (fs.res.gold > 3000) TK.dip(f, c, 'gift', e, { r: 'gold', v: 1000 }); return; } }
    /* 求和（v5）：最近被打、又比較弱 → 付錢換停戰（電腦之間；跟玩家的在 propose） */
    { const hb = fs.hitBy || {}, g = Object.keys(hb).filter(q => q !== s.pf && s.F[q] && s.F[q].alive && s.t - hb[q] <= 9 && !TK.peace(f, q) && P < TK.facPower(q) * 0.8).sort((a, b) => TK.facPower(b) - TK.facPower(a))[0], e = g && env();
      if (g && e && TK.DEAL && TK.dipOk(f, g, 'truce') === true) { const dl = TK.DEAL.auto(f, g, 'truce', e); if (TK.DEAL.net(f, g, 'truce', e, undefined, dl) >= -300) { TK.dip(f, g, 'truce', e, undefined, dl); return; } } }
    /* 強大：勸降弱小鄰國 */
    if (rnd() < 0.1) for (const g of nb) { if (g === s.pf || TK.peace(f, g) || TK.relOf(f, g).k !== 'war') continue; if (TK.surOk(f, g)) {   /* 電腦只勸降正在交戰、打輸的鄰國 */ const e = env(); if (e) TK.dip(f, g, 'sur', e); return; } }
    /* 合縱：跟霸主的同盟、停戰不續（同盟直接毀約） */
    { const hg = TK.hegemon && TK.hegemon(); if (hg && hg !== f && TK.allied(f, hg) && rnd() < 0.3) { TK.dip(f, hg, 'break'); if (hg === s.pf) ev.push({ k: 'aiBreak', f }); return; } }
    /* 無仗可打太久：跟最弱的盟友毀約（不看性格） */
    if ((fs.idle || 0) >= 12 && rnd() < 0.3) { const g = Object.keys(s.F).filter(q => q !== f && s.F[q].alive && TK.allied(f, q)).sort((a, b) => TK.facPower(a) - TK.facPower(b))[0]; if (g) { TK.dip(f, g, 'break'); fs.idle = 0; if (g === s.pf) ev.push({ k: 'aiBreak', f }); return; } }
    /* 毀約 */
    if ((fd.pers === 'plot' || fd.pers === 'war') && rnd() < 0.05) { const g = nb.find(q => TK.allied(f, q) && TK.facPower(q) < P * 0.5); if (g) { TK.dip(f, g, 'break'); if (g === s.pf) ev.push({ k: 'aiBreak', f }); return; } }
    /* 離間 */
    if (fd.pers === 'plot' && rnd() < 0.3) { const g = nb.filter(q => !TK.allied(f, q))[0], e = env(); if (g && e) { const t = TK.heroesOf(g).filter(n => !TK.isLord(n)).sort((a, b) => H(a).loy - H(b).loy)[0]; if (t) TK.dip(f, g, 'split', e, t); return; } }
    /* 通商、送禮給玩家 */
    if (TK.ports(f)) { const g = Object.keys(s.F).find(q => q !== f && q !== s.pf && s.F[q].alive && TK.dipOk(f, q, 'trade') === true); const e = env(); if (g && e) { TK.dip(f, g, 'trade', e, undefined, TK.DEAL ? TK.DEAL.auto(f, g, 'trade', e) : undefined); return; } }
    /* 市場：改到 TK.aiMarket（每回合獨立跑，不跟外交搶） */
    /* 商人 */
    if (s.MC && s.MC.goods.length && fs.res.gold > 40000 && rnd() < 0.2) TK.mcBuy(f, s.MC.goods[0].n); };
})();
}));

/* ■ 420_tk_city_grid
 * 說明    : 天下爭霸——城內格子（純邏輯，不碰畫面）。畫面在 419。
 *           格子 13×13，(i,j) 為 0–12，本丸 3×3 在中央（d≤1，d＝max(|i−6|,|j−6|)）。原圖座標：x＝1440＋(i−j)×96、y＝288＋(i+j)×48。
 *           本丸影響範圍 R＝本丸 Lv＋1（d≤R）；大手道＝i＝6 或 j＝6 的格子；小路存在 x.rd（格子鍵陣列）；清掉的林存在 x.clr。
 *           地形格：依據點代號當種子隨機產生（同一座城固定），8 種：森林、竹林、小山、岩山、礦山、石場、湖泊（1 格或 2×2）、溫泉；權重依 numbers.terr 的地形。
 *           城牆：Lv1–2 一道（d＝R）、Lv3–4 兩道（2、R）、Lv5 三道（2、4、6）；最外道階＝城防 Lv，往內每道＋1（最高 5）。外側是湖泊、岩山的邊＝天然屏障，不蓋牆。
 *           地表階＝本丸 Lv − d ＋ 2（1–4）。町屋＝開放空地 × 人口／上限，從靠大手道的格子開始長。
 *           建築：x.b[i]＝{ k, lv, t:'i,j' }；上限 numbers.city.cap[本丸]；同種前 3 棟全額、第 4 棟起 dim（保底 50%）；沒接上道路（本丸、大手道、小路）× unlinked。
 *           第 2 期：相鄰加成 CG.bon（範圍內的組合、地塊特性、町屋、礦山／石場，合計上限 +25%，礦山石場另計）併入 CG.mul；拆除（退 30%）、移建／互換（1 命令＋20% 金木，當回合不產出）、清林。
 * 依賴    : 401（TK.D.N）、402（TK.MAP.rsty）、404（城內邏輯）
 */
G.MOD(3490, '420_tk_city_grid', (function () {
  'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, CG = TK.CG = {}, NN = 17, C = 8;   /* r3.819：13×13 → 17×17（外兩圈 d＝7、8 是地形帶，開墾後可蓋） */
  const N = () => TK.D.N, CN = () => N().city || {};
  const key = (i, j) => i + ',' + j, unkey = k => { const c = k.indexOf(','); return c > 0 ? [+k.slice(0, c), +k.slice(c + 1)] : k.split(',').map(Number); };
  const dOf = (i, j) => Math.max(Math.abs(i - C), Math.abs(j - C));
  CG.key = key; CG.unkey = unkey; CG.d = dOf; CG.NN = NN; CG.C = C;
  CG.pos = (i, j) => [1440 + (i - j) * 96, 864 + (i + j - 2 * C) * 48];   /* 本丸中心固定在原圖 (1440,864) */
  CG.Y0 = 864 - 2 * C * 48; CG.CK = key(C, C);
  CG.R = x => Math.min(6, (x.hm || 1) + 1);
  CG.reach = x => Math.min(C, CG.R(x) + 2);   /* 可蓋範圍＝城牆外再兩圈 */
  CG.axis = (i, j) => (i === C || j === C) && dOf(i, j) >= 2;
  CG.terOf = id => ((N().terr || {})[TK.D.S[id].r] || 'plain');
  const ID = new WeakMap(); CG.idOf = x => { let id = ID.get(x); if (!id) { id = Object.keys(TK.S.X).find(k => TK.S.X[k] === x); if (id) ID.set(x, id); } return id; };

  /* r3.826 效能：暫存只在一次計算期間有效（CG.hold 開始→結束就丟）。期間城的狀態不會變，所以結果跟逐格重算完全相同；
   * 期間不可以改 x（蓋、搬、開墾都在外面做）。原本後期一回合要花 2～3 秒，八成在這裡反覆查建築位置。 */
  let HM = null;
  CG.hold = function (id, fn) { if (HM && HM.id === id) return fn(); const p = HM; HM = { id, x: TK.S.X[id], b: null, h: null, hp: null, ln: null, tr: {}, cn: {}, lk: {}, bs: {}, ml: {}, ps: null }; try { return fn(); } finally { HM = p; } };
  const on = id => (HM && HM.id === id ? HM : null), onX = x => (HM && HM.x === x ? HM : null);

  /* ---------- 地形格（種子隨機） ---------- */
  const TT = ['forest', 'bamboo', 'hill', 'rock', 'mine', 'quarry', 'lake', 'onsen'];
  /* 地形帶（d≥7）：依地形權重分群（種子 Voronoi），留 2–3 成草地；可開墾的種類在 CLR（開墾得到的資源） */
  const BT = ['forest', 'grove', 'thicket', 'hill', 'rock', 'boulder', 'reed', 'wild', 'lake', 'bamboo', 'fallen', 'ruin', 'pond', 'cliff'];
  const BW = { plain: [2, 3, 1, 1, .5, 1, 1, 4, 1, 1, 1, 1, 1, .3], river: [2, 2, 1, .5, .5, 1, 4, 2, 2, 1, 1, .5, 2, .2], forest: [6, 3, 3, 1, 1, 1, .5, 1, .5, 2, 2, .5, .5, .5], harbor: [2, 2, 2, 1, 1, 2, 3, 2, 1, .5, .5, 1, 1, .5],
    snow: [4, 2, 2, 2, 2, 2, .5, 1, 1, 0, 1, 1, .5, 1.5], desert: [.5, .5, 3, 2, 3, 3, 0, 3, .5, 0, .3, 2, .2, 1], yokai: [4, 3, 2, 1, 1, 1, 2, 2, 1, 1, 1.5, 1.5, 1, .5], nordic: [5, 2, 2, 2, 2, 3, 1, 1, 1, 0, 1.5, .5, .5, 1.5] };
  const CLR = { forest: ['wood', 300], bamboo: ['wood', 250], grove: ['wood', 200], thicket: ['wood', 120], boulder: ['stone', 200], reed: ['food', 150], wild: ['food', 200], fallen: ['wood', 150], ruin: ['stone', 150] };
  CG.CLR = CLR;
  const WT = { plain: [3, 1, 2, 1, 1, 1, 2, .2], river: [2, 2, 1, 1, .5, 1, 3, .2], forest: [5, 2, 3, 3, 2, 2, 1, .5], harbor: [2, 1, 1, 2, .5, 1, 1, .2],
    snow: [3, 0, 2, 3, 2, 1, 1, 1], desert: [.5, 0, 2, 4, 2, 3, 1, 0], yokai: [3, 1, 2, 2, 1, 1, 2, .5], nordic: [4, 0, 2, 3, 2, 1, 2, 1] };
  const MAXN = { lake: 1, mine: 2, quarry: 2, onsen: 1 };
  CG.TN = { forest: '森林', bamboo: '竹林', hill: '小山', rock: '岩山', mine: '礦山', quarry: '石場', lake: '湖泊', onsen: '溫泉', grove: '林地', thicket: '灌木叢', boulder: '巨岩', reed: '蘆葦地', wild: '荒地', fallen: '倒木', ruin: '古蹟', pond: '池塘', cliff: '斷崖' };
  const TCACHE = {};
  function rng(s) { let r = (s % 2147483646) + 1; return () => (r = (r * 16807) % 2147483647) / 2147483647; }
  const seedOf = id => [...id].reduce((a, ch) => (a * 131 + ch.charCodeAt(0)) % 2147483647, 97);
  CG.terrain = function (id) { if (TCACHE[id]) return TCACHE[id];
    const R = rng(seedOf(id)), w = WT[CG.terOf(id)] || WT.plain, T = {}, cnt = {}, lakeL = [], tot = 14 + Math.floor(R() * 10);
    const free = (i, j) => i >= 0 && j >= 0 && i < NN && j < NN && dOf(i, j) >= 2 && dOf(i, j) <= 6 && !CG.axis(i, j) && !T[key(i, j)];
    const d2 = () => Object.keys(T).filter(k => dOf(...unkey(k)) === 2).length;
    const pick = () => { let s = 0; const ok = TT.map((t, i) => ((cnt[t] || 0) < (MAXN[t] || 99) ? w[i] : 0)); ok.forEach(v => (s += v)); let r = R() * s; for (let i = 0; i < TT.length; i++) { r -= ok[i]; if (r <= 0) return TT[i]; } return 'forest'; };
    const put = (i, j, t) => { if (!free(i, j) || (dOf(i, j) === 2 && d2() >= 2)) return false; T[key(i, j)] = t; return true; };
    let n = 0, guard = 0;
    while (n < tot && guard++ < 400) { const t = pick(), i = Math.floor(R() * NN), j = Math.floor(R() * NN); if (!free(i, j)) continue;
      if (t === 'lake' && R() < 0.6 && free(i + 1, j) && free(i, j + 1) && free(i + 1, j + 1) && Math.min(dOf(i, j), dOf(i + 1, j + 1)) >= 3) {   /* 2×2 大湖 */
        [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([a, b]) => { T[key(i + a, j + b)] = 'lake'; }); lakeL.push(key(i, j)); cnt.lake = 1; n += 4; continue; }
      if (!put(i, j, t)) continue; cnt[t] = (cnt[t] || 0) + 1; n++;
      if ((t === 'forest' || t === 'bamboo' || t === 'rock') && R() < 0.6) { const [a, b] = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(R() * 4)]; if (put(i + a, j + b, t)) { cnt[t]++; n++; } } }   /* 同類成群 */
    { const bw = BW[CG.terOf(id)] || BW.plain, sd = [], ns = 9 + Math.floor(R() * 6); let s0 = 0; bw.forEach(v => (s0 += v));   /* 地形帶 */
      for (let n2 = 0; n2 < ns; n2++) { let r = R() * s0, t = BT[0]; for (let k = 0; k < BT.length; k++) { r -= bw[k]; if (r <= 0) { t = BT[k]; break; } } sd.push([R() * NN, R() * NN, t]); }
      const gap = 0.2 + R() * 0.12, riv = CG.terOf(id) === 'river' ? Math.floor(R() * 4) : -1;   /* 河岸地形：地形帶一邊有一條溪（蘆葦） */
      for (let i = 0; i < NN; i++) for (let j = 0; j < NN; j++) { if (dOf(i, j) < 7 || CG.axis(i, j)) continue; const k = key(i, j); let bt = null, bd = 1e9;
        for (const [a, b, t] of sd) { const dd = (a - i) * (a - i) + (b - j) * (b - j); if (dd < bd) { bd = dd; bt = t; } }
        const h = ((i * 73856093) ^ (j * 19349663) ^ seedOf(id)) % 1000 / 1000; if (h < gap) continue;
        if (riv >= 0 && [i === 0, j === 0, i === NN - 1, j === NN - 1][riv] && h < 0.9) bt = 'reed';
        T[k] = bt; } }
    return (TCACHE[id] = { T, lakeL }); };
  CG.terAt = function (id, i, j) { const x = TK.S.X[id], k = key(i, j), t = CG.terrain(id).T[k]; if (!t) return null; if (CLR[t] && x && (x.clr || []).includes(k)) return null; return t; };
  CG.clrOf = (id, k) => CG.terrain(id).T[k] || null;   /* 開墾前是什麼（畫開墾後地表） */
  CG.isLakeL = (id, k) => CG.terrain(id).lakeL.includes(k);

  /* ---------- 建築、小路、格子種類 ---------- */
  CG.bAt = function (x) { const h = onX(x); return h ? h.b || (h.b = bAt0(x)) : bAt0(x); };
  const bAt0 = function (x) { const m = {}; (x.b || []).forEach((b, i) => { if (b && b.t) m[b.t] = i; }); (x.ft || []).forEach(q => { if (q.t) m[q.t] = -3; }); if (TK.ZONE) { const lt = TK.ZONE.tiles(x); for (const k in lt) m[k] = -4; }   /* −4＝地標（2×2） */   /* −3＝特色建築 */ for (const q of TK.qs(x)) if (q.k === 'b' && q.to === 1 && q.t) m[q.t] = -2; return m; };   /* 所有新建中的格子 */   /* −2＝施工中的新建物 */
  CG.inR = (x, i, j) => dOf(i, j) <= CG.R(x);
  CG.isRoad = (x, i, j) => CG.axis(i, j) && dOf(i, j) <= CG.R(x);
  CG.isRd = (x, i, j) => (x.rd || []).includes(key(i, j));
  CG.isRb = (x, i, j) => (x.rb || []).includes(key(i, j));   /* r3.819：大路（玩家自己鋪，石板） */
  const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  /* r3.820：接上道路＝4 格內（走格子距離）有大手道、大路或本丸；小路不再佔格，只是沿格子邊畫的細路（CG.lanes） */
  const RC = new WeakMap();
  CG.roadSet = function (x) { const sig = (x.hm || 1) + '|' + (x.rb || []).join(';'), c = RC.get(x); if (c && c.s === sig) return c.v; const v = [];
    for (let i = 0; i < NN; i++) for (let j = 0; j < NN; j++) if (dOf(i, j) <= 1 || CG.axis(i, j) || CG.isRb(x, i, j)) v.push([i, j]);   /* 大手道含城牆外那段 */ RC.set(x, { s: sig, v }); return v; };
  CG.roadDist = (x, i, j) => { let m = 99; for (const [a, b] of CG.roadSet(x)) { const d = Math.abs(a - i) + Math.abs(b - j); if (d < m) m = d; } return m; };
  CG.linked = function (id, i, j) { const h = on(id), q = i * NN + j; if (!h) return linked0(id, i, j); return q in h.lk ? h.lk[q] : (h.lk[q] = linked0(id, i, j)); };
  const linked0 = function (id, i, j) { const x = TK.S.X[id]; return CG.roadDist(x, i, j) <= ((CN().laneReach) || 4); };
  /* 細路：每棟沒貼著道路的建築，沿格子邊（格點）走到最近的道路格角；回傳線段 [[u0,v0,u1,v1], ...]（格點座標＝格子中心 ±0.5） */
  const LC = new WeakMap();
  CG.lanes = function (id) { const h = on(id); return h ? h.ln || (h.ln = lanes0(id)) : lanes0(id); };
  const lanes0 = function (id) { const x = TK.S.X[id]; if (!x || !x.b) return { seg: [], tiles: new Set(), served: new Set() };
    const sig = (x.b || []).map(b => (b && b.t ? b.t : '')).join(';') + '|' + (x.lm || []).map(l => l.t).join(';') + '|' + CG.roadSet(x).length + (x.rb || []).join(';'), c = LC.get(x); if (c && c.s === sig) return c.v;
    const RS = new Set(CG.roadSet(x).map(([a, b]) => key(a, b))), seg = [], segK = new Set(), tiles = new Set(), served = new Set(), V = (u, v) => u + ':' + v;
    const wet = (i, j) => { const t = CG.terAt(id, i, j); return t === 'lake' || t === 'pond'; };
    const goalV = (u, v) => [[u - 0.5, v - 0.5], [u + 0.5, v - 0.5], [u - 0.5, v + 0.5], [u + 0.5, v + 0.5]].some(([a, b]) => RS.has(key(a, b)));   /* 格點碰到道路格 */
    const T = (x.b || []).filter(b => b && b.t).map(b => b.t).concat((x.lm || []).map(l => l.t));
    for (const t of T) { const [ti, tj] = unkey(t); if (N4.some(([a, b]) => RS.has(key(ti + a, tj + b)))) continue;   /* 已經貼著道路 */
      const st = [[ti - 0.5, tj - 0.5], [ti + 0.5, tj - 0.5], [ti - 0.5, tj + 0.5], [ti + 0.5, tj + 0.5]], P = {}, Q = []; let end = null;
      for (const [u, v] of st) { P[V(u, v)] = null; Q.push([u, v]); } let qi = 0;
      while (qi < Q.length && qi < 600) { const [u, v] = Q[qi++]; if (goalV(u, v) || segK.has('n' + V(u, v))) { end = [u, v]; break; }
        for (const [a, b] of N4) { const nu = u + a, nv = v + b, k = V(nu, nv); if (nu < -0.5 || nv < -0.5 || nu > NN - 0.5 || nv > NN - 0.5 || k in P) continue;
          const t1 = a ? [u + a / 2, v - 0.5] : [u - 0.5, v + b / 2], t2 = a ? [u + a / 2, v + 0.5] : [u + 0.5, v + b / 2];   /* 這條邊兩側的格子 */
          if (wet(...t1) && wet(...t2)) continue; P[k] = [u, v]; Q.push([nu, nv]); } }
      if (!end) continue; served.add(t);
      for (let cur = end; P[V(...cur)]; cur = P[V(...cur)]) { const pr = P[V(...cur)], sk = [V(...pr), V(...cur)].sort().join('|'); if (!segK.has(sk)) { segK.add(sk); seg.push([pr[0], pr[1], cur[0], cur[1]]); }
        segK.add('n' + V(...cur)); segK.add('n' + V(...pr)); for (const [a, b] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) tiles.add(key(cur[0] + a, cur[1] + b)); } }
    const v = { seg, tiles, served }; LC.set(x, { s: sig, v }); return v; };
  /* 靠水：8 鄰格有湖；海港、河岸地形的範圍邊緣靠水那一側（海港：i 或 j 最小的那兩邊；河岸：i 最小那一邊） */
  CG.water = function (id, i, j) { const x = TK.S.X[id], R = CG.R(x), lo = C - R, ter = CG.terOf(id);
    if (N8.some(([a, b]) => CG.terAt(id, i + a, j + b) === 'lake')) return true;
    return (ter === 'harbor' && (i === lo || j === lo)) || (ter === 'river' && i === lo); };
  CG.trait = function (id, i, j) { const h = on(id), q = i + ',' + j; if (!h) return trait0(id, i, j); return h.tr[q] || (h.tr[q] = trait0(id, i, j)); };
  const trait0 = function (id, i, j) { const o = {}, x = TK.S.X[id];
    if (CG.water(id, i, j)) o.water = 1;
    N8.forEach(([a, b]) => { const t = CG.terAt(id, i + a, j + b); if (t === 'rock' || t === 'mine' || t === 'quarry') o.mount = 1; if (t === 'forest' || t === 'bamboo') o.wood = 1; if (t === 'mine') o.mine = 1; if (t === 'quarry') o.quarry = 1; if (t === 'onsen') o.onsen = 1; });
    if (N4.some(([a, b]) => CG.isRoad(x, i + a, j + b))) o.street = 1;
    if (N4.some(([a, b]) => CG.isRb(x, i + a, j + b))) o.big = 1;
    if (CG.terAt(id, i, j) === 'hill') o.hill = 1; return o; };
  /* 這一格能不能蓋 k（k 省略＝任何建物） */
  CG.can = function (id, i, j, k) { const h = on(id), q = i + ',' + j; let r; if (!h) r = can0(id, i, j); else r = q in h.cn ? h.cn[q] : (h.cn[q] = can0(id, i, j));
    if (r === true && k === 'minato' && (!TK.D.S[id].port || !CG.water(id, i, j))) return '港口要蓋在靠水的格子'; return r; };
  const can0 = function (id, i, j) { const x = TK.S.X[id]; if (i < 0 || j < 0 || i >= NN || j >= NN) return '格子外';
    if (dOf(i, j) <= 1) return '本丸'; if (CG.axis(i, j)) return '大手道'; if (dOf(i, j) > CG.reach(x)) return '還沒開拓';   /* 整張格子一開始都能蓋；本丸範圍只決定城牆 */
    if (CG.isRd(x, i, j)) return '小路'; if (CG.isRb(x, i, j)) return '大路'; const t = CG.terAt(id, i, j); if (t && t !== 'hill') return CG.TN[t];
    if (CG.bAt(x)[key(i, j)] !== undefined) return '已有建築';
    return true; };
  /* 新建築的預設位置（電腦、舊介面用）：接得上道路＞地塊適合＞離本丸近 */
  const SUIT = { ta: 'water', minato: 'water', ishi: 'quarry', kaji: 'mine', bassai: 'wood', ichi: 'street', souko: 'street', kenkyu: 'hill', heiei: 'hill' };
  CG.best = function (id, k) { return CG.hold(id, () => (k in HM.bs ? HM.bs[k] : (HM.bs[k] = best0(id, k)))); };
  const best0 = function (id, k) { let best = null, bs = -1e9;
    for (let i = 0; i < NN; i++) for (let j = 0; j < NN; j++) { if (CG.can(id, i, j, k) !== true) continue; const tr = CG.trait(id, i, j);
      const s = (CG.linked(id, i, j) ? 100 : 0) + CG.bon(id, k, key(i, j), 1).tot * 200 + (tr[SUIT[k]] ? 10 : 0) - dOf(i, j) * 3 - (Math.abs(i - C) + Math.abs(j - C)) * 0.1;   /* 電腦：吃得到的加成越多越好 */
      if (s > bs) { bs = s; best = key(i, j); } }
    return best; };

  /* ---------- 相鄰加成、地塊特性（第 2 期） ----------
   * 範圍：建築 Lv1–4 周圍 8 格、Lv5 周圍 2 格；本丸＝d＝2 那一圈。B 在 A 的範圍內 → A 得到加成。
   * 合計上限 +25%（礦山、石場那一項另計，不受上限）。只影響「這棟自己的產出」：金、糧、木、石、鐵、研發點（研究所）、訓練（校場）。 */
  const ADJ = [['shuku', 'ichi', 0.08], ['chaya', 'ichi', 0.05], ['kawara', 'ishi', 0.08], ['umaya', 'heiei', 0.10], ['iyaku', 'heiei', 0.08], ['jinja', 'kenkyu', 0.05], ['ichi', 'souko', 0.08], ['ichi', 'minato', 0.12], ['ichi', 'ichi', 0.05], ['ta', 'souko', 0.08], ['ta', 'ta', 0.05], ['bassai', 'souko', 0.08], ['ishi', 'souko', 0.08],
    ['kaji', 'ishi', 0.15], ['kenkyu', 'kojo', 0.10], ['kenkyu', 'honmaru', 0.05], ['kojo', 'heiei', 0.15], ['ichi', 'ishi', -0.05], ['kenkyu', 'kaji', -0.05]];
  const TRB = { water: [['ta', 'minato'], 0.10], mount: [['ishi', 'kaji'], 0.15], wood: [['bassai'], 0.15], street: [['ichi', 'souko'], 0.10], hill: [['kenkyu', 'heiei'], 0.10] };
  CG.ADJ = ADJ; CG.TRB = TRB;
  CG.rng = lv => (lv >= 5 ? 2 : 1);
  CG.inRange = (ti, tj, lv, i, j) => Math.max(Math.abs(i - ti), Math.abs(j - tj)) <= CG.rng(lv) && !(i === ti && j === tj);
  /* 這棟（或假設 k 蓋在 tile、等級 lv）能拿到的加成：回傳 { tot, uncap, src:[[說明, 值]] } */
  CG.bon = function (id, k, tile, lv, skipIdx) { const x = TK.S.X[id], [ti, tj] = unkey(tile), src = []; let tot = 0, unc = 0;
    const hh = on(id), PS = hh && hh.ps ? hh.ps : []; if (!(hh && hh.ps)) { (x.b || []).forEach((b, i) => { if (b && b.t) PS.push([b.k, ...unkey(b.t), i, b.t]); }); if (hh) hh.ps = PS; } const others = PS.filter(q => q[3] !== skipIdx && q[4] !== tile);
    for (const [a, bk, v] of ADJ) { if (a !== k) continue; let hit = false;
      if (bk === 'honmaru') hit = dOf(ti, tj) === 2; else hit = others.some(([ok, i, j]) => ok === bk && CG.inRange(ti, tj, lv, i, j));
      if (hit) { src.push([TK.D.N.bld[bk].n + '在範圍內', v * 0.5]); tot += v * 0.5; } }   /* r3.818.3：兩棟相鄰加成減半（改由區域加成為主） */
    const tr = CG.trait(id, ti, tj); for (const t in TRB) if (tr[t] && TRB[t][0].includes(k)) { src.push([{ water: '靠水', mount: '靠山', wood: '靠林', street: '主街', hill: '高台' }[t], TRB[t][1]]); tot += TRB[t][1]; }
    if ((k === 'ichi' || k === 'shuku' || k === 'chaya') && tr.big) { src.push(['面向大路', 0.03]); tot += 0.03; }
    if ((x.hm || 1) >= 3 && CG.lanes(id).served.has(tile)) { const v = (x.hm || 1) >= 5 ? 0.02 : 0.01; src.push(['石板路', v]); tot += v; }   /* r3.820：本丸 Lv3 起細路升石板 */
    if (k === 'bassai' && N8.some(([a, b]) => CG.terAt(id, ti + a, tj + b) === 'bamboo')) { src.push(['鄰近竹林', 0.05]); tot += 0.05; }
    const H = (k === 'ichi' || k === 'ta') ? housePos(id).filter(([i, j]) => CG.inRange(ti, tj, lv, i, j)).length : 0;
    if (k === 'ichi' && H >= 3) { src.push(['町屋 ' + H + ' 戶', 0.05]); tot += 0.05; }
    if (k === 'ta' && H) { const v = Math.min(0.06, H * 0.01); src.push(['町屋 ' + H + ' 戶', v]); tot += v; }
    tot = Math.min(tot, (CN().adjCap || 0.25));
    const scan = t => { const g = CG.rng(lv); for (let i = Math.max(0, ti - g); i <= Math.min(NN - 1, ti + g); i++) for (let j = Math.max(0, tj - g); j <= Math.min(NN - 1, tj + g); j++) if (CG.inRange(ti, tj, lv, i, j) && CG.terAt(id, i, j) === t) return true; return false; };
    { const z = CG.zoneAt(x, k, tile, skipIdx); if (z) { const up = (z.zc === 'mil' || z.zc === 'com') && TK.ZONE ? TK.ZONE.val(x, 'zoneUp') : 0; src.push([z.n + '（' + z.size + ' 棟相連）', z.k + up]); unc += z.k + up; } }   /* 區域加成（城下町再加） */
    if (k === 'kaji' && scan('mine')) { src.push(['礦山在範圍內', 0.30]); unc += 0.30; }
    if (k === 'ishi' && scan('quarry')) { src.push(['石場在範圍內', 0.30]); unc += 0.30; }
    return { tot: tot + unc, src }; };
  /* ---------- 區域加成：同類建築上下左右相連 n 棟（n≥3）＝ +10%×(n−2)，最多 +40% ---------- */
  const ZC = { ichi: 'com', shuku: 'com', minato: 'com', chaya: 'com', ta: 'agr', souko: 'agr', bassai: 'ind', ishi: 'ind', kaji: 'ind', kawara: 'ind', heiei: 'mil', kojo: 'mil', umaya: 'mil', kobo: 'mil', shinobi: 'mil', jinja: 'tem', iyaku: 'tem' };
  const ZN = { com: '商人町', agr: '農村', ind: '職人町', mil: '武家町', tem: '門前町' };
  CG.ZC = ZC; CG.ZN = ZN;
  CG.zoneAt = function (x, k, tile, skipIdx) { const zc = ZC[k], Z = (TK.D.N.city && TK.D.N.city.zone) || { min: 3, per: 0.1, max: 0.4 }; if (!zc || !tile) return null; const M = {};
    (x.b || []).forEach((b, i) => { if (b && b.t && i !== skipIdx && ZC[b.k] === zc && !(b.off && TK.S.t < b.off)) M[b.t] = 1; }); M[tile] = 1;
    const seen = { [tile]: 1 }, Q = [tile]; while (Q.length) { const [i, j] = unkey(Q.pop()); for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = key(i + a, j + c); if (M[q] && !seen[q]) { seen[q] = 1; Q.push(q); } } }
    const size = Object.keys(seen).length; if (size < Z.min) return null; return { zc, n: ZN[zc], size, k: Math.min(Z.max, Z.per * (size - Z.min + 1)) }; };
  /* 城裡已形成的町（給畫面標名）：[{ n, size, k, tiles }] */
  CG.zonesOf = function (x) { const out = [], done = {}; (x.b || []).forEach((b, i) => { if (!b || !b.t || done[b.t] || !ZC[b.k]) return; const z = CG.zoneAt(x, b.k, b.t, i); const zc = ZC[b.k], M = {}; (x.b || []).forEach(q => { if (q && q.t && ZC[q.k] === zc) M[q.t] = 1; });
      const seen = { [b.t]: 1 }, Q = [b.t]; while (Q.length) { const [a0, c0] = unkey(Q.pop()); for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = key(a0 + a, c0 + c); if (M[q] && !seen[q]) { seen[q] = 1; Q.push(q); } } }
      for (const t in seen) done[t] = 1; if (z) out.push(Object.assign({ tiles: Object.keys(seen) }, z)); }); return out; };
  /* 民居外觀：周圍 2 格內最多的那一類建築（同數取最近）；回傳 shoka 商家、noka 農家、shokunin 職人、buke 武家、monzen 門前 */
  const HT = { com: 'shoka', agr: 'noka', ind: 'shokunin', mil: 'buke', tem: 'monzen' };
  CG.houseType = function (x, i, j) { const c = {}; let best = null, bv = 0; (x.b || []).forEach(b => { if (!b || !b.t || !ZC[b.k]) return; const [a, d] = unkey(b.t), dd = Math.max(Math.abs(a - i), Math.abs(d - j)); if (dd > 2) return; c[ZC[b.k]] = (c[ZC[b.k]] || 0) + 3 - dd; });
    for (const z in c) if (c[z] > bv) { bv = c[z]; best = z; } return best ? HT[best] : null; };
  CG.bonOf = (x, idx) => { const b = x.b[idx], id = CG.idOf(x); return b && b.t && id ? CG.bon(id, b.k, b.t, b.lv, idx) : { tot: 0, src: [] }; };
  /* 城內某種建築的最高加成（研究所→研發點、校場→訓練） */
  CG.bestBon = (x, k) => Math.max(0, ...(x.b || []).map((b, i) => (b && b.k === k ? CG.bonOf(x, i).tot * CG.mul(x, i, 1) : 0)));

  /* ---------- 效果倍率：同種遞減、沒接道路 ---------- */
  CG.mul = function (x, idx, noBon) { const h = onX(x), q = idx + (noBon ? 'n' : ''); if (!h) return mul0(x, idx, noBon); return q in h.ml ? h.ml[q] : (h.ml[q] = mul0(x, idx, noBon)); };
  const mul0 = function (x, idx, noBon) { const b = x.b[idx]; if (!b) return 0; if (b.off && TK.S.t < b.off) return 0;   /* 移建中不產出 */ const c = CN(), dim = c.dim || [1, 1, 1, 0.8, 0.65, 0.5];
    const same = x.b.map((q, i) => [q, i]).filter(([q]) => q && q.k === b.k).sort((a, z) => z[0].lv - a[0].lv || a[1] - z[1]), r = same.findIndex(([, i]) => i === idx);
    let m = dim[Math.min(r, dim.length - 1)]; const id = CG.idOf(x);
    if (id && b.t) { const [i, j] = unkey(b.t); if (!CG.linked(id, i, j)) m *= (c.unlinked || 0.8); if (!noBon) m *= 1 + CG.bon(id, b.k, b.t, b.lv, idx).tot; }
    return m; };

  /* ---------- 城牆、地表、町屋 ---------- */
  CG.walls = function (id) { const x = TK.S.X[id], hm = x.hm || 1, R = CG.R(x), tier0 = Math.max(1, Math.min(5, (x.def && x.def.lv) || 1));
    const rs = hm >= 5 ? [6, 4, 2] : hm >= 3 ? [R, 2] : [R];   /* 由外到內 */
    return rs.map((r, li) => ({ r, li, tier: Math.min(5, tier0 + li), dmg: !!(x.wall && x.wall[li] && x.wall[li].some(v => v < 1)), br: !!(x.wall && x.wall[li] && x.wall[li].some(v => v < 0.5)) })); };
  /* 一道牆的格子邊：回傳 [{ a:[u,v], b:[u,v], gate, out:[i,j], side }]（u、v 為連續格子座標，格子中心是整數） */
  CG.wallEdges = function (id, r) { const lo = C - r - 0.5, hi = C + r + 0.5, E = [];
    for (let s = C - r; s <= C + r; s++) {
      E.push({ a: [s - 0.5, lo], b: [s + 0.5, lo], out: [s, C - r - 1], gate: s === C, side: 'ne' });   /* v＝lo（右上邊） */
      E.push({ a: [s - 0.5, hi], b: [s + 0.5, hi], out: [s, C + r + 1], gate: s === C, side: 'sw' });   /* 左下邊 */
      E.push({ a: [lo, s - 0.5], b: [lo, s + 0.5], out: [C - r - 1, s], gate: s === C, side: 'nw' });   /* 左上邊 */
      E.push({ a: [hi, s - 0.5], b: [hi, s + 0.5], out: [C + r + 1, s], gate: s === C, side: 'se' }); }   /* 右下邊 */
    return E.filter(e => { if (e.gate) return true; const t = CG.terAt(id, e.out[0], e.out[1]); return !(t === 'lake' || t === 'rock' || CG.isShore(id, e.out[0], e.out[1])); }); };
  /* 海港、河岸：範圍外靠水那一排是水（海港＝左上、右上兩邊；河岸＝左上一邊），城牆在那裡不蓋 */
  CG.isShore = function (id, i, j) { const ter = CG.terOf(id); if (ter !== 'harbor' && ter !== 'river') return false; const w = C - CG.R(TK.S.X[id]) - 1; return i === w || (ter === 'harbor' && j === w); };   /* 天然屏障 */
  CG.gTier = (x, d) => Math.max(1, Math.min(4, (x.hm || 1) - d + 2));
  CG.houses = id => housePos(id).map(([i, j]) => key(i, j));
  const housePos = function (id) { return CG.hold(id, () => HM.hp || (HM.hp = housePos0(id))); };
  const housePos0 = function (id) { const x = TK.S.X[id], L = [], pc = TK.popCap(x) || 1;
    for (let i = 0; i < NN; i++) for (let j = 0; j < NN; j++) if (dOf(i, j) <= CG.R(x) && CG.can(id, i, j) === true) L.push([i, j]);
    const LT = CG.lanes(id).tiles, on = ([i, j]) => (LT.has(key(i, j)) ? 0 : 1);   /* r3.820：民居先長在細路兩旁 */
    L.sort((p, q) => on(p) - on(q) || (Math.min(Math.abs(p[0] - C), Math.abs(p[1] - C)) - Math.min(Math.abs(q[0] - C), Math.abs(q[1] - C))) || dOf(p[0], p[1]) - dOf(q[0], q[1]) || p[0] - q[0] || p[1] - q[1]);
    const full = (TK.D.N.city && TK.D.N.city.houseFull) || 24000; return L.slice(0, Math.floor(L.length * Math.min(1, x.pop / pc, x.pop / full))); };   /* 町屋看人口絕對值（houseFull 才蓋滿），開局不再像發展好的城 */

  /* ---------- 小路（自動、免費）：新建築開工時，從那一格找最近的道路接過去；遇到湖、蘆葦就架橋 ---------- */
  CG.autoRoad = function (id, tile) { return;   /* r3.820：小路改成畫面上的細路（CG.lanes），不再佔格 */ const x = TK.S.X[id]; if (!x || !tile) return; const [ti, tj] = unkey(tile); if (CG.linked(id, ti, tj)) return;
    const goal = (i, j) => dOf(i, j) <= 1 || CG.isRoad(x, i, j) || CG.isRd(x, i, j) || CG.isRb(x, i, j), bAt = CG.bAt(x), Rv = CG.reach(x);
    const cost = (i, j) => { if (i < 0 || j < 0 || i >= NN || j >= NN || dOf(i, j) > Rv) return 0; const k = key(i, j); if (k === tile || bAt[k] !== undefined) return 0; const t = CG.terAt(id, i, j);
      if (t === 'lake' || t === 'reed' || t === 'pond') return 4; if (t && t !== 'hill') return 0; return 1; };   /* 樹林、岩山不能過；湖、蘆葦＝架橋 */
    const D = {}, P = {}, Q = [[0, tile]]; D[tile] = 0; let end = null;
    while (Q.length) { Q.sort((a, b) => a[0] - b[0]); const [dd, k] = Q.shift(); if (dd > D[k]) continue; const [i, j] = unkey(k);
      if (k !== tile && goal(i, j)) { end = k; break; }
      for (const [a, b] of N4) { const ni = i + a, nj = j + b, nk = key(ni, nj); if (ni < 0 || nj < 0 || ni >= NN || nj >= NN) continue; const g = goal(ni, nj) ? 0.5 : cost(ni, nj); if (!g) continue;
        if (D[nk] === undefined || dd + g < D[nk]) { D[nk] = dd + g; P[nk] = k; Q.push([dd + g, nk]); } } }
    if (!end) return; x.rd = x.rd || []; for (let k = P[end]; k && k !== tile; k = P[k]) if (!x.rd.includes(k)) x.rd.push(k); };
  /* 大路：玩家自己鋪（石板、比較寬），面向大路的市場、宿場、茶屋 +3% */
  CG.bigRoad = function (f, id, i, j) { const x = TK.S.X[id], k = key(i, j); if (!TK.own(x, f)) return '不是自己的領地';
    x.rb = x.rb || []; const at = x.rb.indexOf(k); if (at >= 0) { x.rb.splice(at, 1); return true; }
    const wasRd = CG.isRd(x, i, j); if (wasRd) x.rd.splice(x.rd.indexOf(k), 1); const ok = CG.can(id, i, j); if (ok !== true) { if (wasRd) x.rd.push(k); return ok; }
    const c = CN().bigRoad || 50; if (TK.S.F[f].res.gold < c) { if (wasRd) x.rd.push(k); return '資源不足：金' + c; } TK.S.F[f].res.gold -= c; x.rb.push(k); return true; };
  /* ---------- 小路（舊：手動鋪） ---------- */
  CG.road = function (f, id, i, j) { const x = TK.S.X[id], k = key(i, j); if (!TK.own(x, f)) return '不是自己的領地';
    x.rd = x.rd || []; const at = x.rd.indexOf(k); if (at >= 0) { x.rd.splice(at, 1); return true; }
    const ok = CG.can(id, i, j); if (ok !== true) return ok; const c = CN().road || 50; if (TK.S.F[f].res.gold < c) return '資源不足：金' + c;
    TK.S.F[f].res.gold -= c; x.rd.push(k); return true; };

  /* ---------- 拆除、移建、清林（第 2 期） ---------- */
  const cmd1 = f => { const s = TK.S.F[f]; if (s.cmd <= 0) return '命令不足'; s.cmd--; return true; };
  const pre = (f, x) => (!TK.own(x, f) ? '不是自己的領地' : (TK.S.pend || []).some(q => q.id === CG.idOf(x)) ? '城被包圍中' : TK.S.F[f].cmd <= 0 ? '命令不足' : true);
  CG.demoRefund = (x, b) => { const o = {}; for (let l = 1; l <= b.lv; l++) { const c = TK.bldCost(b.k, l, x); for (const r in c) o[r] = (o[r] || 0) + c[r]; } for (const r in o) o[r] = Math.round(o[r] * (CN().demoBack || 0.3)); return o; };
  CG.demolish = function (f, id, idx) { const x = TK.S.X[id], b = x.b[idx]; if (!b) return '沒有建築'; const ok = pre(f, x); if (ok !== true) return ok;
    const back = CG.demoRefund(x, b); cmd1(f); const res = TK.S.F[f].res; for (const r in back) res[r] = (res[r] || 0) + back[r]; x.b[idx] = null; if (f === TK.S.pf) TK.log(id, { k: 'demo', b: b.k }); return true; };
  CG.moveCost = (x, b) => { const c = TK.bldCost(b.k, b.lv, x), k = CN().moveK || 0.2; return { gold: Math.round((c.gold || 0) * k), wood: Math.round((c.wood || 0) * k) }; };
  CG.moveOk = function (id, idx, tile) { const x = TK.S.X[id], b = x.b[idx]; if (!b) return '沒有建築'; if (tile === b.t) return '原地';
    const j2 = CG.bAt(x)[tile]; const [i, j] = unkey(tile);
    if (j2 !== undefined) { if (j2 === -3) return '特色建築'; if (j2 < 0) return '施工中'; const o = x.b[j2]; if (b.k === 'minato' && !CG.water(id, i, j)) return '港口要靠水'; const [a, c] = unkey(b.t); if (o.k === 'minato' && !CG.water(id, a, c)) return '港口要靠水'; return 'swap'; }
    const saveT = b.t; b.t = '_'; const r = CG.can(id, i, j, b.k); b.t = saveT; return r; };
  CG.move = function (f, id, idx, tile) { const x = TK.S.X[id], b = x.b[idx], ok = CG.moveOk(id, idx, tile); if (ok !== true && ok !== 'swap') return ok; const p0 = pre(f, x); if (p0 !== true) return p0;
    const j2 = ok === 'swap' ? CG.bAt(x)[tile] : -1, cost = CG.moveCost(x, b); if (j2 >= 0) { const c2 = CG.moveCost(x, x.b[j2]); cost.gold += c2.gold; cost.wood += c2.wood; }
    if (!TK.afford(f, cost)) return '資源不足：' + TK.costTxt(cost); cmd1(f); TK.pay(f, cost);
    const t0 = b.t; b.t = tile; b.off = TK.S.t + 1; if (j2 >= 0) { x.b[j2].t = t0; x.b[j2].off = TK.S.t + 1; } if (f === TK.S.pf) TK.log(id, { k: 'mv', b: b.k, sw: j2 >= 0 ? x.b[j2].k : '' }); return true; };
  /* 電腦：每 12 回合每座城挑加成提升最多的一棟移建一次（提升 ≥5% 才搬） */
  CG.aiLayout = function (f) { for (const id of TK.citiesOf(f)) { const x = TK.S.X[id]; if (!x.b || x.q) continue; let bi = -1, bt = null, bg = 0.05;
      CG.hold(id, () => x.b.forEach((b, i) => { if (!b || !b.t || b.k === 'minato' || (b.off && TK.S.t < b.off)) return; const t2 = CG.best(id, b.k); if (!t2) return; const g = CG.bon(id, b.k, t2, b.lv, i).tot - CG.bonOf(x, i).tot; if (g > bg) { bg = g; bi = i; bt = t2; } }));   /* 只有找位置在暫存裡；搬家在外面 */
      if (bi >= 0 && CG.move(f, id, bi, bt) === true) { if (TK.S.F[f].cmd <= 0) return; } } };
  CG.clear = function (f, id, i, j) { const x = TK.S.X[id], t = CG.terAt(id, i, j); if (!CLR[t]) return '這格不能開墾'; if (dOf(i, j) > CG.reach(x)) return '本丸影響範圍外';
    if (!TK.own(x, f)) return '不是自己的領地'; const c = { gold: Math.round((CN().clearGold || 50) * (1 - (TK.ZONE ? TK.ZONE.val(x, 'clearC') : 0))) }; if (TK.S.F[f].cmd <= 0) return '命令不足'; if (!TK.afford(f, c)) return '資源不足：' + TK.costTxt(c);
    cmd1(f); TK.pay(f, c); const [rr, rv] = CLR[t]; TK.S.F[f].res[rr] = (TK.S.F[f].res[rr] || 0) + rv; (x.clr = x.clr || []).push(key(i, j)); if (f === TK.S.pf) TK.log(id, { k: 'clr', t, rr, rv }); return true; };
  CG.clearGain = t => CLR[t] || null;

  /* ---------- 舊存檔：沒有位置的建築依「離本丸由近到遠」放 ---------- */
  /* 特色建築：這座據點自己的（最多 2 座）；沒有的話放所在區的 1 座 */
  CG.feats = function (id) { const F = CN().feat || {}, r = TK.D.S[id].r, own = [id, id + '_b'].filter(c => F[c]); if (own.length) return own;
    const L = Object.keys(F).filter(c => c[0] !== '_' && TK.D.S[c.replace(/_b$/, '')] && TK.D.S[c.replace(/_b$/, '')].r === r); return L.slice(0, 1); };
  CG.featTile = function (id, c) { const port = (CN().featPort || []).includes(c); let best = null, bs = -1e9;
    for (let i = 0; i < NN; i++) for (let j = 0; j < NN; j++) { if (dOf(i, j) > 6 || CG.can(id, i, j) !== true || (port && !CG.water(id, i, j))) continue; const s = dOf(i, j) * 10 + (CG.linked(id, i, j) ? 5 : 0) - (i + j) * 0.01; if (s > bs) { bs = s; best = key(i, j); } }
    return best; };
  CG.fix = function (id) { const x = TK.S.X[id]; if (!x || !x.city || !x.b) return;
    if (!x.ft) x.ft = CG.feats(id).map(c => ({ id: c })); for (const q of x.ft) if (!q.t) { const t = CG.featTile(id, q.id); if (t) q.t = t; }
    for (const b of x.b) if (b && !b.t) { const t = CG.best(id, b.k === 'minato' && !TK.D.S[id].port ? 'ta' : b.k); if (t) b.t = t; }
    for (const q of TK.qs(x)) if (q.k === 'b' && !q.t) q.t = CG.best(id, q.b);
    for (const b of x.b) if (b && b.t && !b.ar) { b.ar = 1; CG.autoRoad(id, b.t); } };   /* 沒接上道路的舊建築補小路（每棟試一次） */
  /* r3.819：舊存檔（13×13）的格子鍵全部往外移 2 格 */
  const sh = k => { if (typeof k !== 'string' || k.indexOf(',') < 0) return k; const [i, j] = unkey(k); return key(i + 2, j + 2); };
  CG.migrate = function (id) { const x = TK.S.X[id]; if (!x || x.g17) return; x.g17 = 1;
    (x.b || []).forEach(b => { if (b && b.t) b.t = sh(b.t); }); (x.ft || []).forEach(q => { if (q.t) q.t = sh(q.t); }); if (x.rd) x.rd = x.rd.map(sh); if (x.clr) x.clr = x.clr.map(sh);
    for (const q of TK.qs(x)) if (q.t) q.t = sh(q.t); ((TK.S.CE || {})[id] || []).forEach(e => { if (e.tile) e.tile = sh(e.tile); }); };
  TK.cityFix = function () { for (const id in TK.S.X) { const x = TK.S.X[id]; if (x.rd && x.rd.length) x.rd = [];
      if (x.qs) { const seen = new Set(); x.qs = x.qs.filter(q => { if (!q) return false; const k = q.k + ':' + (q.k === 'b' ? (q.to === 1 ? 'n' + q.t : 'u' + q.i) : q.k === 'lm' ? q.z : '') + ':' + (q.to || ''); if (seen.has(k) || (q.left !== undefined && q.left < -1)) return false; seen.add(k); return true; });   /* r3.825：舊存檔裡重複登記、工期為負的工程清掉 */
        if (x.city) x.qs = x.qs.filter(q => q.k !== 'city'); x.q = x.qs[0] || null; } }   /* r3.820：舊的佔格小路清掉 */
    const old = !TK.S.g17; TK.S.g17 = 1; for (const id in TK.S.X) { const x = TK.S.X[id]; if (old) CG.migrate(id); else x.g17 = 1; if (x.city) CG.fix(id); } };
})();
}));

/* ■ 425_tk_deal
 * 說明    : 天下爭霸——交涉條件。
 *           條件 deal＝{ give:{gold,food,iron}, ask:{gold,food,iron}, tri（每年進貢金，只用在同盟）, site／item（提議方給的據點、名物）, askSite／askItem（提議方要的據點、名物） }：give＝提議方給、ask＝提議方要。
 *           價值（金換算）：金 1、糧 0.5、鐵 1.5、每年進貢 ×3（同盟 3 年）。
 *           對方的要價 need（金換算，負＝對方本來就想要）：
 *             同盟：1500＋(70−友好度)×120−(國力比−1)×1500；停戰：停戰費×(1.6−國力比×0.6)；通商：300＋(50−友好度)×80；
 *             出兵：1500＋目標守備÷8＋(70−友好度)×50。性格：好戰 ×1.2、穩重 ×0.9；使者魅力每高 10 → ×0.95。
 *           淨值 net＝價值(give)−價值(ask)−need；成功率＝0.5＋net÷(|need|＋2000)×1.2（5%–95%）。
 *           失敗但差得不多（net ＞ −(|need|＋2000)×0.8）→ 對方還價：要求再加金（不夠就換糧）；還價可再交涉一次，不再花命令、使者。
 *           成交：雙方照條件交換資源（對方不夠就給到有的為止）；進貢記在 rel.tri，每年第一回合由付方轉給收方，同盟結束就停。
 *           電腦提議（417 propose）：附上條件——對方（玩家）要價 > 0 時由電腦補（最多金庫 30%），< 0 時電腦開價要玩家付。
 *           電腦請玩家出兵：盟友交戰中、玩家附近有其敵據點 → 提議「攻打 X，給金 N」；接受先拿錢，12 回合內要出兵（有部隊以 X 為目標或攻下）＝履行，友好 +10；
 *             沒做到：友好 −20，友好低於 40 就毀約。
 * 依賴    : 417（TK.rel、TK.dip、TK.dipRate、TK.facPower、TK.truceCost）、418（dact 面板）、406（TK.power、TK.siteSide）
 */
G.MOD(3540, '425_tk_deal', (function () {
  'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, DL = TK.DEAL = {}, S = () => TK.S, D = () => TK.D, H = n => TK.S.H[n];
  DL.acts = ['ally', 'truce', 'trade', 'help'];
  const V = { gold: 1, food: 0.5, iron: 1.5 };
  DL.val = o => { let v = 0; for (const k in o || {}) v += (o[k] || 0) * (V[k] || 0); return v; };
  DL.empty = () => ({ give: { gold: 0, food: 0, iron: 0 }, ask: { gold: 0, food: 0, iron: 0 }, tri: 0 });
  const siteV = id => { const x = id && S().X[id]; return x ? (x.city ? 8000 : 2000 * (x.lv || 1)) : 0; };
  DL.worth = d => d ? DL.val(d.give) + (d.tri || 0) * 3 + siteV(d.site) - DL.val(d.ask) - siteV(d.askSite) : 0;
  const PK = { war: 1.2, plot: 1.05, calm: 0.9, guard: 1 };
  /* r3.818.3：交涉的核心＝want(g, f, act)：g 對「跟 f 達成 act」本身有多想要（金換算，正＝想要、負＝要好處才肯）。
     停戰：只在交戰中；g 比 f 弱越多越想停（給金庫一部分＋停戰費），比 f 強就要好處。
     同盟：友好度 60 起算，每點 ±80；g 有比自己強、又沒和約的鄰國，每家 +1500；f 比 g 強 +500。
     通商：300＋(友好度−50)×60。出兵（f 請 g 出兵）：−(1500＋目標守備÷8)＋(友好度−70)×50。
     helpReq（g 請 f 出兵，g 是提議方）：1500＋目標守備÷8＋300。 */
  DL.want = function (g, f, act, arg) { const s = S(), fr = TK.rel(f, g).fr, Pg = Math.max(1, TK.facPower(g)), Pf = Math.max(1, TK.facPower(f)), rt = Pg / Pf, R = (s.F[g] && s.F[g].res) || {}; let w = 0;
    if (act === 'truce') { const C = TK.truceCost(g); if (rt < 1) { const k = Math.min(2, 1 / rt - 1); w = (R.gold || 0) * Math.min(0.4, 0.15 + 0.15 * k) + C * (k + 0.8); } else w = -C * Math.min(2, rt - 1) * 1.5 - 300; }
    else if (act === 'ally') { const nb = TK.neighbors ? TK.neighbors(g) : [], th = nb.filter(q => q !== f && s.F[q] && s.F[q].alive && TK.facPower(q) > Pg * 0.8 && TK.rel(g, q).war > s.t - 36).length;   /* r3.819：只算正在跟 g 打仗、又夠強的鄰國 */ w = (fr - 70) * 150 + th * 1500 + (Pf > Pg ? 600 : 0); }   /* r3.819：友好不到 70 很難結盟 */
    else if (act === 'trade') w = 300 + (fr - 50) * 60;
    else if (act === 'help') w = -(1500 + (arg && s.X[arg] ? TK.power(TK.siteSide(arg)) / 8 : 1000)) + (fr - 70) * 50;
    else if (act === 'helpReq') w = 1500 + (arg && s.X[arg] ? TK.power(TK.siteSide(arg)) / 8 : 1000) + 300;
    if (act === 'ally' || act === 'trade' || act === 'truce') w += ((TK.cred ? TK.cred(g, f) : 50) - 50) * 25;   /* 信用高好談 */
    return Math.round(w / (PK[D().FB[g] && D().FB[g].pers] || 1)); };   /* 性格：好戰的比較難談 */
  /* need＝f 向 g 提 act 時，g 要的好處（＝−want；使者魅力每高 10，要價 ×0.95） */
  DL.need = function (f, g, act, env, arg) { let n = -DL.want(g, f, act, arg); if (n > 0 && env && H(env)) n *= Math.pow(0.95, (TK.hs(env)[4] - 50) / 10); if (act === 'truce') n = Math.max(n, TK.truceCost(g) * 0.8);   /* v5：停戰一定要付代價 */ return Math.round(Math.max(-6000, n)); };
  /* 電腦向玩家提議時開的條件：想要多少就讓出八成（留兩成當餘地）；弱方求和：差 2 倍以上部分改給糧、差 3 倍以上另割讓一處邊境據點 */
  DL.offer = function (f, g, act, arg) { const s = S(), d = DL.empty(), w = DL.want(f, g, act, arg), R = s.F[f].res; if (w <= 0) return d; let left = Math.floor(w * 0.8);
    const gap = Math.max(1, TK.facPower(g)) / Math.max(1, TK.facPower(f));
    if (act === 'truce' && gap >= 3 && TK.NEGO && TK.NEGO.siteCands) { const L = TK.NEGO.siteCands(f, g).sort((a, b) => (s.X[a].lv || 1) - (s.X[b].lv || 1)); if (L.length) { const x = s.X[L[0]], v = x.city ? 8000 : 2000 * (x.lv || 1); if (v <= left) { d.site = L[0]; left -= v; } } }
    if (act === 'truce' && gap >= 2) { const fd = Math.min(Math.floor((R.food || 0) * 0.3 / 100) * 100, Math.floor(left * 0.4 / 0.5 / 100) * 100); if (fd > 0) { d.give.food = fd; left -= fd * 0.5; } }
    d.give.gold = Math.max(0, Math.min(Math.floor((R.gold || 0) * 0.4 / 100) * 100, Math.floor(left / 100) * 100)); return d; };
  DL.net = (f, g, act, env, arg, d) => DL.worth(d) - DL.need(f, g, act, env, arg);
  DL.rate = function (f, g, act, env, arg, d) { const u = (D().N.nego || {}).unit || 30, ch = env && H(env) ? (TK.hs(env)[4] - 50) / 2 : 0, sc = 100 + (DL.worth(d) - DL.need(f, g, act, env, arg)) / u + ch; return sc >= 100 ? 0.9 : sc >= 80 ? 0.3 : 0.05; };   /* 同 426 交涉值：滿 100 幾乎成 */
  DL.mood = r => r >= 0.75 ? ['樂意', '#3b6d11'] : r >= 0.5 ? ['可以談', '#3b6d11'] : r >= 0.3 ? ['猶豫', '#b8862a'] : ['不太可能', '#b8352a'];
  /* 付得起嗎（提議方給的、對方要的） */
  DL.can = (f, g, d) => { if (!d) return true; const a = DL.afford(f, { give: d.give || {} }); if (a !== true) return a; const b = DL.afford(g, { give: d.ask || {} }); if (b !== true) return g === S().pf ? b : '對方付不出約定的資源';
    for (const [w, id] of [[f, d.site], [g, d.askSite]]) if (id && (!S().X[id] || S().X[id].o !== w)) return '要割讓的據點已經不在手上'; for (const [w, n] of [[f, d.item], [g, d.askItem]]) if (n && !(S().F[w].items || []).includes(n)) return '「' + n + '」已經不在手上'; return true; };   /* r3.825：雙方都付得起才成交（原本差額照實付，殘缺也成立） */
  DL.afford = (f, d) => { const R = S().F[f].res; for (const k in d.give) if ((R[k] || 0) < (d.give[k] || 0)) return '資源不足：' + TK.RN[k] + d.give[k]; return true; };
  /* 還價：差多少就要求再加多少（金優先，不夠換糧） */
  DL.counter = function (f, g, act, env, arg, d) { const nd = DL.need(f, g, act, env, arg), net = DL.worth(d) - nd; if (net <= -(Math.abs(nd) + 2000) * 0.8) return null;
    const want = Math.ceil((-net + 300) / 100) * 100, R = S().F[f].res, c = JSON.parse(JSON.stringify(d)); if (want <= 0) return null;
    if ((R.gold || 0) - (c.give.gold || 0) >= want) c.give.gold = (c.give.gold || 0) + want;
    else { const g2 = Math.max(0, (R.gold || 0) - (c.give.gold || 0)); c.give.gold = (c.give.gold || 0) + g2; const fd = Math.ceil((want - g2) * 2 / 100) * 100; if ((R.food || 0) - (c.give.food || 0) < fd) return null; c.give.food = (c.give.food || 0) + fd; }
    return c; };
  /* 交割：a 把桌上的東西給 b（b＝null：花掉）。一項 { k, v 或 id }；出兵、仲介、當城主不在這裡處理 */
  DL.xfer = function (a, b, L) { const s = S(), A = s.F[a], B = b && s.F[b]; for (const m of L || []) {
      if (m.k === 'gold' || m.k === 'food' || m.k === 'iron') { const v = Math.min(A.res[m.k] || 0, m.v); A.res[m.k] -= v; if (B) B.res[m.k] = (B.res[m.k] || 0) + v; }
      else if (m.k === 'item') { const i = A.items.indexOf(m.id); if (i >= 0) { A.items.splice(i, 1); if (B) B.items.push(m.id); } }
      else if (m.k === 'site' && B && s.X[m.id] && s.X[m.id].o === a) { const x = s.X[m.id], cap = s.X[A.capId]; if (cap) TK.addTr(cap.tr, x.tr); x.tr = {}; x.o = b; x.lord = ''; x.dl = ''; for (const n in s.H) if (s.H[n].at === m.id && s.H[n].f === a && !s.H[n].arm) s.H[n].at = A.capId; }   /* 割讓的據點：駐軍、武將撤回原主城 */
      else if (m.k === 'tri' && B) TK.rel(a, b).tri = { from: a, to: b, v: m.v }; } };
  const list = (d, w) => { const L = Object.keys(d[w] || {}).filter(k => d[w][k]).map(k => ({ k, v: d[w][k] })); const si = w === 'give' ? d.site : d.askSite, it = w === 'give' ? d.item : d.askItem; if (si) L.push({ k: 'site', id: si }); if (it) L.push({ k: 'item', id: it }); return L; };
  /* 條件寫成字：w＝give 提議方給的｜ask 提議方要的 */
  DL.txt = (d, w) => d ? list(d, w).map(m => m.k === 'site' ? '「' + TK.MAP.siteName(m.id) + '」' : m.k === 'item' ? '「' + m.id + '」' : TK.RN[m.k] + ' ' + Number(m.v).toLocaleString('en-US')).join('、') : '';
  DL.apply = function (f, g, act, d) { if (!d) return; DL.xfer(f, g, list(d, 'give')); DL.xfer(g, f, list(d, 'ask')); if (d.site) TK.rel(f, g).lsT = S().t; if (act === 'ally' && d.tri > 0) TK.rel(f, g).tri = { from: f, to: g, v: d.tri }; };
  /* 電腦主動跟玩家要地、要名物：強的一方停戰要賠；喜歡名物的出錢買；想擴張的出錢買邊境據點。回傳 { act, deal } 或 null */
  DL.wantAsk = function (f, me) { const s = S(), NG = TK.NEGO; if (!NG || !NG.siteCands) return null; const d = DL.empty(), R = s.F[f].res, pe = D().FB[f].pers, r = TK.rel(f, me), war = TK.relOf(f, me).k === 'war' && !TK.peace(f, me), sites = NG.siteCands(me, f).filter(id => !s.X[id].city && TK.sitesOf(me).length > 2), items = [...new Set(s.F[me].items || [])].filter(n => (TK.itOf(n) || {}).r !== '神器');
    if (war) { const nd = -DL.want(f, me, 'truce'); if (nd < 800 || TK.facPower(f) < TK.facPower(me) * 1.3) return null; const near = (L, v) => L.map(q => [q, v(q)]).filter(q => q[1] >= nd * 0.6 && q[1] <= nd * 1.6).sort((a, b) => a[1] - b[1])[0], a = near(sites, NG.siteV), b = near(items, NG.itemV);
      if (a && (pe === 'war' || pe === 'guard' || !b)) d.askSite = a[0]; else if (b) d.askItem = b[0]; else { d.ask.gold = Math.min(Math.floor((s.F[me].res.gold || 0) * 0.3 / 100) * 100, Math.ceil(nd * 0.8 / 100) * 100); if (d.ask.gold < 500) return null; } return { act: 'truce', deal: d }; }
    if (r.fr < 45 || TK.relOf(f, me).k === 'war') return null; const pay = v => { const g = Math.min(Math.floor((R.gold || 0) * 0.6 / 100) * 100, Math.ceil(v / 100) * 100), fd = Math.ceil((v - g) * 2 / 100) * 100, most = Math.min((R.food || 0) * 0.35, (R.food || 0) - (TK.reserve ? TK.reserve(f).food : 0)); if (fd > 0 && fd > most) return false; d.give.gold = g; d.give.food = Math.max(0, fd); return true; };   /* 金不夠就用糧補 */
    if ((pe === 'plot' || pe === 'calm') && items.length) { const n = items[Math.floor(TK.rnd() * items.length)]; if (!pay(NG.itemV(n) * 1.3)) return null; d.askItem = n; return { act: 'deal', deal: d }; }
    if ((pe === 'war' || pe === 'guard') && sites.length) { const id = sites.slice().sort((a, b) => NG.siteV(a) - NG.siteV(b))[0]; if (!pay(NG.siteV(id) * 1.6)) return null; d.askSite = id; return { act: 'deal', deal: d }; } return null; };
  /* 電腦自己出條件：要價 > 0 就補金（最多 30% 金庫）、< 0 就開價 */
  DL.auto = function (f, g, act, env, arg) { const d = DL.empty(), nd = DL.need(f, g, act, env, arg), R = S().F[f].res;
    if (nd > 0) d.give.gold = Math.min(Math.floor((R.gold || 0) * 0.3 / 100) * 100, Math.ceil(nd / 100) * 100);
    else if (nd < -300) { const G2 = S().F[g].res.gold || 0; d.ask.gold = Math.min(Math.floor(G2 * 0.3 / 100) * 100, Math.floor(-nd * 0.8 / 100) * 100); }
    return d; };

  /* ---------- 每回合：進貢、出兵承諾 ---------- */
  DL.turn = function (ev) { const s = S(), N = D().N;
    /* 約定城主（登用時答應的）：有空城（沒有城主、不是主城）就自動任命；6 回合內沒兌現 → 忠誠 −15，約定作廢 */
    for (const n in s.H) { const h = s.H[n]; if (!h.wantLord || !h.f || h.dead || h.cap) { if (h.wantLord && (!h.f || h.dead)) delete h.wantLord; continue; }
      if (Object.values(s.X).some(x => x.lord === n)) { delete h.wantLord; delete h.wantT; continue; } h.wantT = h.wantT || s.t;
      const free = TK.citiesOf(h.f).find(id => !s.X[id].lord && s.F[h.f].capId !== id);
      if (free && TK.setLord(h.f, free, n) === true) { delete h.wantLord; delete h.wantT; if (h.f === s.pf) TK.log(free, { k: 'lordP', hn: n }); continue; }
      if (s.t - h.wantT >= 6) { h.loy = Math.max(0, (h.loy || 0) - 15); delete h.wantLord; delete h.wantT; if (h.f === s.pf) TK.log(h.at || s.F[h.f].capId, { k: 'lordX', hn: n }); } }
    if (s.t % N.turnsPerYear === 0) for (const k in s.R) { const r = s.R[k], q = r.tri; if (!q) continue; const [a, b] = k.split('|');
      if (!TK.allied(a, b) || !s.F[q.from] || !s.F[q.from].alive) { r.tri = null; continue; } const R = s.F[q.from].res, v = Math.min(R.gold || 0, q.v); R.gold -= v; s.F[q.to].res.gold += v;
      if (q.from === s.pf || q.to === s.pf) ev.push({ k: 'tri', f: q.from === s.pf ? q.to : q.from, v, out: q.from === s.pf }); }
    s.PM = (s.PM || []).filter(m => { const x = s.X[m.tgt], ok = x && (x.o === s.pf || s.A.some(a => a.f === s.pf && a.tgt === m.tgt)); if (ok) { TK.rel(m.f, s.pf).fr = Math.min(100, TK.rel(m.f, s.pf).fr + 10); ev.push({ k: 'pmOk', f: m.f }); return false; }
      if (s.t >= m.until) { const r = TK.rel(m.f, s.pf); r.fr = Math.max(0, r.fr - 20); ev.push({ k: 'pmFail', f: m.f }); if (r.fr < 40 && TK.allied(m.f, s.pf)) { r.al = 0; ev.push({ k: 'aiBreak', f: m.f }); } return false; } return true; }); };
  /* 電腦請玩家出兵：回傳提議內容或 null */
  DL.helpAsk = function (f) { const s = S(), me = s.pf; if (!TK.allied(f, me) || (s.PM || []).some(m => m.f === f)) return null;
    const foes = Object.keys(s.F).filter(g => g !== f && g !== me && s.F[g].alive && TK.relOf(f, g).k === 'war' && !TK.peace(me, g)); if (!foes.length) return null;
    const mine = new Set(TK.sitesOf(me).map(id => D().S[id].r)); let best = null;
    for (const id in s.X) { const x = s.X[id]; if (!foes.includes(x.o)) continue; const r = D().S[id].r; if (!mine.has(r) && !D().R[r].adj.some(q => mine.has(q))) continue; const dp = TK.power(TK.siteSide(id)); if (!best || dp < best.dp) best = { id, dp }; }
    if (!best) return null; const R = s.F[f].res, pay = Math.min(Math.floor((R.gold || 0) * 0.25 / 100) * 100, Math.ceil((1500 + best.dp / 8) / 100) * 100); if (pay < 500) return null;
    const d = DL.empty(); d.give.gold = pay; return { act: 'help', tgt: best.id, deal: d }; };
})();
}));

/* ■ 427_tk_wall
 * 說明    : 天下爭霸——城防設施。只用在城（x.city）；村莊、資源地照舊依城防等級自動擺（409）。
 *           x.dfx＝[{k, lv, r, q}]：k＝設施種類、lv＝Lv1–3、r＝耐久比例（0＝已毀，要花錢修）、q＝工程剩幾回合。
 *           格數＝mil.siege.slots[城防 Lv−1]；可蓋的種類＝defLv ≤ 城防 Lv；等級上限＝1＋該設施科技（bl_*，最多 +2）。
 *           第一次用到時，照 defPri 順序先放 Lv1（等於原本自動擺的那一組）。
 *           費用＝numbers.dfx.c[k]×upK[目標等級−1]；工期＝t[目標等級−1]；修理＝該等級費用×rep，1 回合。
 *           每回合：工程倒數；受損（0＜r＜1）的設施修回 fix（同城牆的瓦窯加成）。
 *           電腦：每回合挑受威脅最大的城做一件事（修已毀 → 補空位 → 升級最低的），資源要留 reserve 的 1.5 倍。
 * 依賴    : 403（TK.citiesOf）、404（TK.afford、TK.pay）、405（TK.reserve）、410（TK.TV）、417（TK.relOf）
 */
G.MOD(3560, '427_tk_wall', (function () {
  'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, DF = TK.DFX = {}, S = () => TK.S, D = () => TK.D;
  const SG = () => D().N.mil.siege, CF = () => Object.assign({ t: [2, 3, 4], upK: [1, 1.8, 3], rep: 0.5, fix: 0.25, c: {} }, D().N.dfx || {});
  DF.name = k => ((CF().n || {})[k]) || k;
  DF.lvOf = id => Math.max(1, Math.min(5, (S().X[id].def && S().X[id].def.lv) || 1));
  DF.slots = id => SG().slots[DF.lvOf(id) - 1] || 2;
  DF.kinds = id => SG().defPri.filter(k => (SG().defLv[k] || 1) <= DF.lvOf(id));
  DF.cap = (f, k) => 1 + Math.min(2, f ? TK.TV(f, 'bl_' + k) : 0);
  DF.of = function (id) { const x = S().X[id]; if (!x || !x.city) return null;
    if (!x.dfx) x.dfx = DF.kinds(id).slice(0, DF.slots(id)).map(k => ({ k, lv: 1, r: 1, q: 0 }));   /* 第一次：原本自動擺的那一組，Lv1 */
    return x.dfx; };
  DF.cost = (k, lv) => { const b = CF().c[k] || { gold: 300, wood: 200 }, m = CF().upK[lv - 1] || 1, o = {}; for (const r in b) o[r] = Math.round(b[r] * m); return o; };
  DF.fixCost = (q, x) => { const c = DF.cost(q.k, q.lv), o = {}, k = CF().rep * (1 - (x && TK.ZONE ? Math.min(0.6, TK.ZONE.val(x, 'fixC')) : 0)); for (const r in c) o[r] = Math.round(c[r] * k); return o; };   /* 瓦町：修牆費 */
  const chk = (f, id) => { const x = S().X[id]; if (!x || x.o !== f) return '不是自己的城'; if (!x.city) return '只有城可以蓋'; return true; };
  /* 在第 i 格蓋（空位或換掉原本的設施） */
  DF.build = function (f, id, i, k) { const ok = chk(f, id); if (ok !== true) return ok; const L = DF.of(id); if (i > L.length || i >= DF.slots(id)) return '沒有空位';
    if (!DF.kinds(id).includes(k)) return '城防等級不夠'; if (L[i] && L[i].q) return '工程進行中'; if (L[i] && L[i].k === k) return '已經是這種設施';
    const c = DF.cost(k, 1); if (!TK.afford(f, c)) return '資源不足'; TK.pay(f, c); L[i] = { k, lv: 1, r: 1, q: CF().t[0] }; return true; };
  DF.up = function (f, id, i) { const ok = chk(f, id); if (ok !== true) return ok; const q = DF.of(id)[i]; if (!q) return '沒有設施'; if (q.q) return '工程進行中'; if (!q.r) return '要先修好';
    if (q.lv >= 3) return '已達最高等級'; if (q.lv >= DF.cap(f, q.k)) return '要先研發城防科技'; const c = DF.cost(q.k, q.lv + 1); if (!TK.afford(f, c)) return '資源不足';
    TK.pay(f, c); q.lv++; q.q = CF().t[q.lv - 1]; q.r = 1; return true; };
  DF.fix = function (f, id, i) { const ok = chk(f, id); if (ok !== true) return ok; const q = DF.of(id)[i]; if (!q) return '沒有設施'; if (q.r > 0) return '不需要修'; if (q.q) return '工程進行中';
    const c = DF.fixCost(q, S().X[id]); if (!TK.afford(f, c)) return '資源不足'; TK.pay(f, c); q.r = 1; q.q = 1; return true; };
  /* 合戰用：能上場的設施（工程中、已毀的不算） */
  DF.ready = id => (DF.of(id) || []).slice(0, DF.slots(id)).map((q, i) => ({ q, i })).filter(o => o.q && !o.q.q && o.q.r > 0);
  /* 每回合（405 armyTurn） */
  DF.turnX = function (x) { if (!x.dfx) return; const f = CF().fix * (1 + TK.bonus(x, 'wallFix'));
    for (const q of x.dfx) { if (!q) continue; if (q.q > 0) q.q--; if (q.r > 0 && q.r < 1) q.r = Math.min(1, Math.round((q.r + f) * 100) / 100); } };
  /* 電腦 */
  const threat = (f, id) => { const r = D().S[id].r, near = new Set([r].concat(D().R[r].adj || [])); let n = 0;
    for (const g in S().F) { if (g === f || !S().F[g].alive || TK.relOf(f, g).k !== 'war') continue; for (const q of TK.sitesOf(g)) if (near.has(D().S[q].r)) n++; } return n; };
  DF.ai = function (f) { const R = S().F[f].res, rs = TK.reserve(f), rich = c => TK.afford(f, c) && Object.keys(c).every(k => (R[k] || 0) - c[k] >= (rs[k] || 0) * 1.5);
    const C = TK.citiesOf(f).map(id => ({ id, t: threat(f, id) })).filter(o => o.t > 0).sort((a, b) => b.t - a.t);
    for (const { id } of C) { const L = DF.of(id), n = DF.slots(id), ks = DF.kinds(id);
      const br = L.findIndex(q => q && !q.r && !q.q); if (br >= 0) { if (rich(DF.fixCost(L[br]))) DF.fix(f, id, br); return; }
      if (L.length < n) { const k = ks.find(k2 => !L.some(q => q && q.k === k2)) || ks[0]; if (rich(DF.cost(k, 1))) DF.build(f, id, L.length, k); return; }
      let bi = -1; L.forEach((q, i) => { if (q && !q.q && q.r > 0 && q.lv < DF.cap(f, q.k) && (bi < 0 || q.lv < L[bi].lv)) bi = i; });
      if (bi >= 0) { if (rich(DF.cost(L[bi].k, L[bi].lv + 1))) DF.up(f, id, bi); return; } } };
})();
}));

/* ■ 428_tk_job
 * 說明    : 天下爭霸——武將差事。
 *           派武將做事時只登記差事（S.JB），數值在回合結算時（JB.step，從 403 呼叫）才加上，玩家下回合開頭看到回報對話。
 *           大成功：機率看那項工作的能力（5%～40%），效果 ×1.5；沒有失敗。
 *           電腦、委任在回合結算中派的差事：要到再下一次結算才入帳（due＝t+1），跟玩家一樣隔一回合。
 *           建設：監工武將記在工程 q.sup；大成功＝工期 −1（只剩 1 回合的話改成完工時退 30% 花費）；完工時回報（JB.built）。
 *           台詞在 a/tk/job_lines.json；對話畫面在 421（CL.jobGo 出發、CL.jobRep 回報）。
 * 依賴    : 403（TK.rnd）、404（TK.devCap）、405（TK.trainAdd、TK.fortAdd）、410（TK.studyAdd）、412（TK.gainXp、TK.hs）
 */
G.MOD(3570, '428_tk_job', (function () {
  'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, JB = TK.JOB = { ai: 0 }, S = () => TK.S, D = () => TK.D, H = n => TK.S.H[n];
  JB.L = null; fetch('a/tk/job_lines.json?v=' + G.VER).then(r => r.json()).then(j => { JB.L = j; }).catch(() => {});
  const XW = () => (D().N.hero && D().N.hero.xpWork) || 0, ST = ['統率', '武力', '智力', '政治', '魅力'];
  JB.chance = (n, si) => { const v = TK.hs(n)[si] || 0; return Math.max(0.05, Math.min(0.4, (v - 40) / 150)); };
  /* 登記差事：o＝{ n, f, k, id, …, si（看哪項能力）, quiet（委任：不出對話） } */
  JB.D = 10;   /* 一件差事做幾天 */
  JB.go = (n, id) => { const h = H(n); return id && h && h.at && h.at !== id && h.f === S().pf ? TK.moveEta(h.at, id) : 0; };   /* 人在別處：要先走過去，做完再走回來（電腦不算） */
  JB.dur = n => Math.max(6, JB.D - Math.round(H(n) && H(n).f && TK.TV ? TK.TV(H(n).f, 'cmd') : 0) - (JB.rank ? JB.rank(n) : 0));   /* 天命、崆峒印：差事少花幾天 */
  JB.days = (n, id) => JB.dur(n) + JB.go(n, id);
  JB.add = function (o) { const s = S(), g = JB.go(o.n, o.id); o.t = s.t; o.dd = TK.day() + JB.dur(o.n) + g; H(o.n).bz = o.dd + g; o.big = TK.rnd() < JB.chance(o.n, o.si || 0); (s.JB = s.JB || []).push(o); return o; };
  JB.of = n => (S().JB || []).filter(o => o.n === n).pop() || null;   /* 這回合剛派的差事（給出發對話） */
  JB.step = function () { const s = S(), L = s.JB || [], day = TK.day(); for (const o of L) if (o.dd == null) o.dd = ((o.due || s.t) + 1) * 10;   /* 舊存檔 */ s.JB = L.filter(o => o.dd > day); for (const o of L) if (o.dd <= day) { try { apply(o); } catch (e) { console.warn('job', o.k, e); } } };
  function rep(o, res) { const s = S(); if (o.f !== s.pf) return; const lid = o.id || (s.F[o.f] || {}).capId; if (lid && s.X[lid] && s.X[lid].city && TK.log) TK.log(lid, { k: 'jb', hn: o.n, big: o.big ? 1 : 0, r: res.join('、') }); if (o.quiet) return; (s.jr = s.jr || []).push({ n: o.n, k: o.k, it: o.item || '', big: o.big ? 1 : 0, id: o.id || (s.F[o.f] || {}).capId, res }); }
  function apply(o) { const s = S(), x = o.id ? s.X[o.id] : null, own = !x || x.o === o.f, v = o.big ? Math.round(o.v * 1.5) : o.v; let res = [];
    if (o.k === 'dev') { if (!own) return; const cap = TK.devCap(o.item) + (o.item !== 'sec' ? x.devX || 0 : 0), a = Math.max(0, Math.min(cap, x.dev[o.item] + v) - x.dev[o.item]); x.dev[o.item] += a; msAdd(o, a); res = [TK.DEV[o.item][0] + ' +' + a]; }
    else if (o.k === 'train') { const v2 = Math.round(v * (1 + (TK.ZONE && x ? TK.ZONE.val(x, 'train') : 0))); TK.trainAdd(o.f, o.tt, v2); msAdd(o, v2); res = [TK.ttName(o.tt) + ' 訓練 +' + v2]; }   /* 432：組合町 */
    else if (o.k === 'fort') { if (!own) return; const v2 = Math.round(v * (1 + (TK.ZONE ? TK.ZONE.val(x, 'def') : 0))); TK.fortAdd(o.id, v2); msAdd(o, v2); res = ['城防 +' + v2]; }
    else if (o.k === 'study') { const v2 = Math.round(v * (1 + (TK.ZONE && x ? TK.ZONE.val(x, 'rp') : 0))); TK.studyAdd(o.f, v2); res = ['研發點 +' + v2]; }
    else if (o.k === 'shuren') { const h = H(o.n); if (!h || h.dead) return; h.gr = h.gr || [0, 0, 0, 0, 0];
      for (const i of o.P) { const g = o.big ? 2 : 1 + (TK.rnd() < 0.5 ? 1 : 0) + (i === 2 && x && TK.ZONE && TK.ZONE.fn(x, 'intStudy') ? 1 : 0); h.gr[i] += g; res.push(ST[i] + ' +' + g); }   /* 學問所：智力 +1 */
      const sp = Math.min(1, o.side * (o.big ? 2 : 1)); if (TK.rnd() < sp) { const O = [0, 1, 2, 3, 4].filter(i => !o.P.includes(i)), i = O[Math.floor(TK.rnd() * O.length)]; h.gr[i] += 1; res.push(ST[i] + ' +1'); } TK.hBump(); }
    if (H(o.n) && !H(o.n).dead) TK.gainXp(o.n, XW() * (o.k === 'train' && x && TK.ZONE && TK.ZONE.fn(x, 'renXp') ? 1.5 : 1)); rep(o, res); }   /* 練兵場：經驗 +50% */
  /* ---------- 家臣任務：交辦一季的目標，武將自己排差事；有期限、履歷，做成幾件就升職位 ----------
   * S.MS＝[{ n, k, id, tt, goal, got, d0, due, bud 預算（先扣，剩的退）, sp 已花, q 正在跑的一趟 }]；h.mr＝做成幾件；h.mh＝履歷 [{ k, d, ok, v }]
   * 職位：奉行（2 件）、侍大將（4）、家老（7）。每升一級：差事少 1 天、多帶 2 隊。 */
  const MSD = 90, RK = [[7, '家老'], [4, '侍大將'], [2, '奉行']], MKN = { agr: '開墾', com: '興商', sec: '安民', train: '練兵', fort: '築城', hire: '訪賢', rb: '平亂' };
  JB.MSN = MKN; JB.rank = n => { const v = (H(n) || {}).mr || 0; return v >= 7 ? 3 : v >= 4 ? 2 : v >= 2 ? 1 : 0; }; JB.rankN = n => { const v = (H(n) || {}).mr || 0, q = RK.find(z => v >= z[0]); return q ? q[1] : '家臣'; };
  JB.msOf = n => (S().MS || []).find(m => m.n === n) || null;
  function msAdd(o, v) { if (!o.ms) return; const m = JB.msOf(o.n); if (m && m.k === o.ms) m.got += v; }
  const wildL = (f, n) => Object.keys(S().H).filter(t => !H(t).f && !H(t).dead && !H(t).cap && TK.wildOk(f, t) === true).map(t => [t, TK.visitRate(f, n, t), TK.moveEta(H(n).at, H(t).at)]).sort((a, b) => b[1] / (b[2] + 3) - a[1] / (a[2] + 3)), wildOf = (f, n) => wildL(f, n)[0] || null;
  const rbOf = (f, n) => Object.keys((S().RB) || {}).filter(id => { const o = S().X[id].o; return o === f || !o; }).map(id => [id, TK.moveEta(H(n).at, id) || 1]).filter(q => q[1] <= 25).sort((a, b) => a[1] - b[1])[0] || null;
  const rbP = (n, id) => { const h = TK.hs(n), b = S().RB[id] || { lv: 1 }; return Math.max(0.15, Math.min(0.95, 0.25 + (h[0] + h[1]) / 260 - b.lv * 0.07)); };
  /* 這個人在這座城可以交辦什麼：[{ k, name, goal, unit, bud, si, p 做得成的把握, tt }] */
  JB.msList = function (n) { const s = S(), h = H(n), f = h && h.f, id = h && h.at, x = id && s.X[id], out = []; if (!x || x.o !== f || !x.city) return out; const w = Math.floor(MSD / Math.max(1, JB.dur(n))), dc = D().N.dev.cost;
    for (const k of ['agr', 'com', 'sec']) { const g = TK.devGain(x, k, n), room = TK.devCap(k) - x.dev[k]; if (g > 0 && room >= 3) { const y = Object.assign({}, x, { dev: Object.assign({}, x.dev) }); let est = 0; for (let i = 0; i < w - 1; i++) { const v = TK.devGain(y, k, n); y.dev[k] += v; est += v; } const goal = Math.max(1, Math.min(room, Math.round(est * 0.85))); out.push({ k, goal, unit: TK.DEV[k][0], bud: dc * w, si: TK.DEV[k][1], p: est + 0.5 >= goal * 1.1 ? 0.9 : 0.7 }); } }   /* 目標＝照遞減算出來的量抓八成五 */
    if (TK.heiei(x)) { const F = s.F[f], tt = Object.keys(x.tr).filter(k => x.tr[k] > 0 && F.lv[k] < TK.lvCap(f, k)).sort((a, b) => x.tr[b] - x.tr[a])[0]; if (tt) { const g = TK.trainGain(id, n); out.push({ k: 'train', tt, goal: Math.round(g * (w - 1) * 0.85), unit: TK.ttName(tt) + '訓練', bud: 0, si: 0, p: 0.9 }); } }
    if (x.def.lv < TK.defCap(id)) { const g = Math.max(1, TK.fortGain(500, n, f)); out.push({ k: 'fort', goal: Math.round(g * 5), unit: '城防', bud: 500 * Math.min(w, 6), si: 3, p: 0.9 }); }
    { const t = wildOf(f, n); if (t) out.push({ k: 'hire', goal: 1, unit: '招到一人', bud: 0, si: 4, p: (() => { let d = MSD, no = 1; for (const q of wildL(f, n)) { d -= q[2] * 2 + 3; if (d < 0) break; no *= 1 - q[1]; } return 1 - no; })() }); }   /* 被拒絕的人要隔一陣子才能再去：照能跑完的人數算 */
    { const r = rbOf(f, n); if (r) out.push({ k: 'rb', goal: 1, unit: '平定一處', bud: 0, si: 1, p: 1 - Math.pow(1 - rbP(n, r[0]), Math.max(1, Math.floor(MSD / (2 * r[1] + 6)))) }); }
    return out.map(q => Object.assign({ name: MKN[q.k] }, q, { p: Math.max(0.05, Math.min(0.95, q.p)) })); };
  JB.msGive = function (n, q) { const s = S(), h = H(n), F = s.F[h.f]; if (JB.msOf(n)) return '已經有任務'; if (h.busy || h.arm || h.cap || h.learn) return '武將正在忙'; if ((s.MS || []).length >= 6) return '同時最多交辦 6 件'; if (F.res.gold < q.bud) return '金不足'; F.res.gold -= q.bud; (s.MS = s.MS || []).push({ n, k: q.k, id: h.at, tt: q.tt, goal: q.goal, unit: q.unit, got: 0, d0: TK.day(), due: TK.day() + MSD, bud: q.bud, sp: 0 }); msGo(JB.msOf(n)); return true; };
  const msEnd = m => { const s = S(); s.MS = (s.MS || []).filter(z => z !== m); const F = s.F[s.pf]; if (F) F.res.gold += Math.max(0, m.bud - m.sp); };
  JB.msStop = m => { msEnd(m); };
  function msDone(m, ok, ev) { const h = H(m.n), r0 = JB.rank(m.n); msEnd(m); (h.mh = h.mh || []).push({ k: m.k, d: TK.day(), ok: ok ? 1 : 0, v: Math.min(999, Math.round(m.got / Math.max(1, m.goal) * 100)), at: m.id }); if (h.mh.length > 12) h.mh.shift(); if (ok) { h.mr = (h.mr || 0) + 1; h.loy = Math.min(TK.loyCap(m.n), (h.loy || 0) + 5); } TK.gainXp(m.n, ok ? 200 : Math.round(80 * Math.min(1, m.got / Math.max(1, m.goal)))); const up = JB.rank(m.n) > r0; if (TK.log && s0City(m.id)) TK.log(m.id, { k: 'big', n: m.n + '　' + MKN[m.k] + (ok ? '完成' : '沒做完') }); ev.push(['', { k: 'ms', n: m.n, m: m.k, ok, up: up ? JB.rankN(m.n) : '', u: m.unit, g: m.got }]); }
  const s0City = id => S().X[id] && S().X[id].city;
  /* 排下一件差事 */
  function msGo(m) { const s = S(), h = H(m.n), f = h.f, day = TK.day(), F = s.F[f], pay = c => m.sp + c <= m.bud, job = () => { const o = (s.JB || []).slice().reverse().find(z => z.n === m.n); if (o) { o.ms = m.k; o.quiet = 1; } };
    if (m.k === 'hire') { const t = wildOf(f, m.n); if (!t) return; const e = TK.moveEta(h.at, H(t[0]).at); m.q = { t: t[0] }; h.busy = 1; h.bz = day + e * 2 + 3; return; }
    if (m.k === 'rb') { const r = rbOf(f, m.n); if (!r) return; m.q = { t: r[0] }; h.busy = 1; h.bz = day + r[1] * 2 + 5; return; }
    if (m.k === 'train') { if (TK.train(f, m.id, m.tt, m.n, true) === true) job(); return; }
    if (m.k === 'fort') { if (!pay(500)) return; F.res.gold += 500; if (TK.fortify(f, m.id, 'gold', 500, m.n, true) === true) { m.sp += 500; job(); } else F.res.gold -= 500; return; }
    const c = D().N.dev.cost; if (!pay(c)) return; F.res.gold += c; if (TK.dev(f, m.id, m.k, m.n, true) === true) { m.sp += c; job(); } else F.res.gold -= c; }
  JB.msStep = function (ev) { const s = S(), day = TK.day(); for (const m of (s.MS || []).slice()) { const h = H(m.n), x = s.X[m.id]; if (!h || h.dead || h.cap || h.f !== s.pf || !x || x.o !== s.pf) { msEnd(m); continue; } if (h.busy) continue;
      if (m.q) { const t = m.q.t; delete m.q; if (m.k === 'hire' && H(t) && !H(t).f && TK.wildOk(s.pf, t) === true) { TK.wildKnow(s.pf, t);   /* 一路打聽過去 */ const r = TK.visit(s.pf, m.n, t); h.busy = 0; delete h.bz; if (r === true) { m.got = 1; m.who = t; m.unit = '招到 ' + t; } } else if (m.k === 'rb' && s.RB && s.RB[t]) { if (TK.rnd() < rbP(m.n, t)) { delete s.RB[t]; if (s.YQ) s.YQ[t] = Math.round((s.YQ[t] || 0) * 0.4); m.got = 1; m.unit = '平定 ' + TK.MAP.siteName(t); } } }
      if (m.got >= m.goal) { msDone(m, true, ev); continue; } if (day >= m.due) { msDone(m, false, ev); continue; } msGo(m); if (h.busy && s.fr) s.fr = s.fr.filter(n => n !== m.n); } };

  /* 建設監工：開工時抽大成功；完工時（403 的 workStep 迴圈）回報 */
  JB.sup = function (f, q, n, c) { if (!n || !H(n)) return; const h = H(n); h.busy = 1; q.sup = n; q.f = f; q.c = c; if (TK.rnd() < JB.chance(n, 3)) { q.big = 1; if (q.left > 1) q.left--; else q.ref = 0.3; } h.bz = TK.day() + Math.max(1, q.left) * 10;   /* 監工到完工 */ if (f === S().pf) JB.last = { n, k: q.k === 'b' && q.to === 1 ? 'build' : q.k === 'b' || q.k === 'hm' ? 'up' : 'site', it: q.b || '' }; };
  JB.built = function (id, q) { if (!q.sup) return; const s = S(), x = s.X[id], res = []; if (q.ref && q.c && x && x.o === q.f) { for (const r in q.c) { const a = Math.round(q.c[r] * q.ref); if (a) { s.F[q.f].res[r] = (s.F[q.f].res[r] || 0) + a; res.push('退回 ' + TK.RN[r] + ' ' + a); } } }
    const bn = q.b && D().N.bld[q.b] ? D().N.bld[q.b].n : q.k === 'pb' ? '產出建物' : q.k === 'lv' ? '據點' : q.k === 'city' ? '升城' : q.k === 'lm' && TK.ZONE ? (TK.ZONE.of(q.z) || {}).ln : ''; res.unshift(bn + (q.to ? ' Lv' + q.to : '') + ' 完工');
    if (q.big && !q.ref) res.push('提早完工');
    if (H(q.sup) && !H(q.sup).dead) TK.gainXp(q.sup, XW()); rep({ n: q.sup, f: q.f, id, k: q.k === 'b' && q.to === 1 ? 'build' : q.k === 'b' || q.k === 'hm' ? 'up' : 'site', item: q.b || '', big: q.big, quiet: 0 }, res); };
})();
}));

/* ■ 432_tk_zone
 * 說明    : 天下爭霸——組合町（純邏輯）。資料在 a/tk/zones.json。
 *           成立：同一個相連塊（上下左右相連的建築）裡各種建築的數量達到 need；城下町（_adj）＝武家町、商人町兩個單類町相鄰。
 *           町加成 zb：成立就生效；同一個鍵多個組合町只取最高。地標加成 lb：地標蓋好、組合町還在才生效，Lv2 ×1.5、Lv3 ×2，各地標相加。
 *           每個鍵總和上限 cap（100%）。地標存在 x.lm＝[{ z, lv, t:'i,j'（2×2 左上） }]；施工中在佇列 { k:'lm', z, to, t }。
 *           加成鍵：comK 商業、agrK 農業、gold、food、wood、stone、iron、goldF（宿場、港口的金）、autumn 秋收、popG 人口成長、popCap 人口上限、
 *                   sec 治安／回合、loy 忠誠／季、rp 研發、train 訓練、rec 兵力恢復、recC 徵兵費、cap 徵兵上限、def 城防、heal 傷兵、store 金庫、
 *                   costK 工坊費、costW 兵器費、fixC 修牆費、clearC 開墾費、shurenC 修煉費、plot 計略、cavAtk 騎兵攻擊、trade 交易、zoneUp 單類町再加。
 * 依賴    : 403、404、420（TK.CG）
 */
G.MOD(3600, '432_tk_zone', (function () {
  'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, Z = TK.ZONE = {}, ZN = {}, CC = new WeakMap(); let ZD = null;
  fetch('a/tk/zones.json?v=' + G.VER).then(r => r.json()).then(j => { ZD = TK.ZD = j; j.list.forEach(z => { ZN[z.id] = z; }); }).catch(() => {});
  const CG = () => TK.CG, S = () => TK.S, N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  Z.ready = () => !!ZD; Z.of = id => ZN[id]; Z.list = () => (ZD ? ZD.list : []); Z.D = () => ZD;
  const act = b => b && b.t && !(b.off && S().t < b.off);
  Z.sig = x => (x.b || []).map(b => (act(b) ? b.k + b.t + b.lv : '')).join('|') + '#' + (x.lm || []).map(l => l.z + l.lv + l.t).join('|');

  /* 這座城成立的組合町：[{ z, tiles, lm（蓋好的地標或 null） }] */
  Z.combos = function (x) { if (!ZD || !x || !x.city || !x.b) return []; const s = Z.sig(x), c = CC.get(x); if (c && c.s === s) return c.v;
    const M = {}; x.b.forEach(b => { if (act(b)) M[b.t] = b.k; }); const seen = {}, comps = [];
    for (const t in M) { if (seen[t]) continue; const Q = [t], tl = []; seen[t] = 1; while (Q.length) { const k = Q.pop(); tl.push(k); const [i, j] = CG().unkey(k); for (const [a, b] of N4) { const q = CG().key(i + a, j + b); if (M[q] && !seen[q]) { seen[q] = 1; Q.push(q); } } } comps.push(tl); }
    const out = [], got = {};
    for (const z of ZD.list) { if (z.need._adj) continue;
      for (const tl of comps) { const cnt = {}; tl.forEach(k => { cnt[M[k]] = (cnt[M[k]] || 0) + 1; }); if (Object.keys(z.need).every(k => (cnt[k] || 0) >= z.need[k])) { got[z.id] = 1; out.push({ z, tiles: tl.filter(k => z.need[M[k]]) }); break; } } }
    { const sz = CG().zonesOf ? CG().zonesOf(x, 1) : [];   /* 城下町：兩個單類町相鄰 */
      for (const z of ZD.list) { if (!z.need._adj) continue; const [a, b] = z.need._adj, A = sz.filter(q => q.zc === a), B = sz.filter(q => q.zc === b); let hit = null;
        for (const p of A) for (const q of B) if (p.tiles.some(t => { const [i, j] = CG().unkey(t); return N4.some(([u, v]) => q.tiles.includes(CG().key(i + u, j + v))); })) hit = p.tiles.concat(q.tiles);
        if (hit) out.push({ z, tiles: hit }); } }
    for (const o of out) o.lm = (x.lm || []).find(l => l.z === o.z.id) || null;
    CC.set(x, { s, v: out }); return out; };
  /* 還差幾棟（看最接近的那一塊）、差哪些 */
  const best = (x, z) => { const M = {}; (x.b || []).forEach(b => { if (act(b)) M[b.t] = b.k; }); const seen = {}; let bm = null, bn = 99;
    const ev = cnt => { let m = 0; const L = []; for (const k in z.need) { const d = Math.max(0, z.need[k] - (cnt[k] || 0)); m += d; if (d) L.push([k, d]); } if (m < bn) { bn = m; bm = L; } };
    ev({}); for (const t in M) { if (seen[t]) continue; const Q = [t], cnt = {}; seen[t] = 1; while (Q.length) { const k = Q.pop(); cnt[M[k]] = (cnt[M[k]] || 0) + 1; const [i, j] = CG().unkey(k); for (const [a, c] of N4) { const q = CG().key(i + a, j + c); if (M[q] && !seen[q]) { seen[q] = 1; Q.push(q); } } } ev(cnt); }
    return [bn, bm || []]; };
  Z.miss = (x, z) => (z.need._adj ? 99 : best(x, z)[0]);
  Z.needTxt = (x, z) => best(x, z)[1].map(([k, d]) => TK.D.N.bld[k].n + (d > 1 ? ' ×' + d : '')).join('、');
  Z.active = (x, zid) => Z.combos(x).some(o => o.z.id === zid);
  /* 加成：町加成同鍵取最高；地標加成相加；總和上限 cap */
  const LK = [1, 1.5, 2];
  Z.val = function (x, k) { let zb = 0, lb = 0; for (const o of Z.combos(x)) { const v = o.z.zb[k] || 0; if (v > zb) zb = v; if (o.lm && o.z.lb[k]) lb += o.z.lb[k] * LK[Math.min(2, (o.lm.lv || 1) - 1)]; }
    const t = zb + lb + (k === 'zoneUp' && Z.fn(x, 'zoneUp2') ? 0.05 : 0); return k === 'sec' || k === 'loy' ? t : Math.min((ZD && ZD.cap) || 1, t); };
  /* 地標專屬功能：這座城（或這一家任何一座城）有沒有 */
  Z.fn = (x, code) => Z.combos(x).some(o => o.lm && o.z.fn === code);
  Z.ffn = (f, code) => !!f && TK.citiesOf(f).some(id => Z.fn(S().X[id], code));

  /* ---------- 地標：佔 2×2 ---------- */
  Z.cells = t => { const [i, j] = CG().unkey(t); return [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]].map(([a, b]) => CG().key(a, b)); };
  Z.lmQ = x => TK.qs(x).filter(q => q.k === 'lm');
  Z.lmCount = x => (x.lm || []).length + Z.lmQ(x).filter(q => q.to === 1).length;
  Z.lmMax = x => ((ZD && ZD.lmCap) || [1, 1, 2, 2, 3, 3])[Math.min(5, x.hm || 1)];
  Z.cost = lv => Object.assign({}, ((ZD && ZD.lmCost) || [])[lv - 1] || { gold: 3000 });
  Z.time = (lv, x) => Math.max(1, (((ZD && ZD.lmTime) || [4, 5, 6])[lv - 1] || 4) - (Z.ffn(x.o, 'buildFast') ? 1 : 0));
  Z.tileOk = function (id, zid, t) { const x = S().X[id], o = Z.combos(x).find(q => q.z.id === zid); if (!o) return '組合町還沒成立';
    const cs = Z.cells(t); for (const k of cs) { const [i, j] = CG().unkey(k); if (Z.cellOk(id, i, j)) continue; const r = CG().can(id, i, j); if (r !== true) return r; }
    const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    const adj = cs.some(k => { const [i, j] = CG().unkey(k); return N8.some(([a, b]) => o.tiles.includes(CG().key(i + a, j + b))); }); return adj ? true : '要靠近' + o.z.n; };
  /* 地標可以壓過小路、可開墾的地形（蓋的時候自動開墾、小路改道） */
  Z.cellOk = function (id, i, j) { const x = S().X[id], k = CG().key(i, j); if (CG().d(i, j) <= 1 || CG().axis(i, j) || CG().d(i, j) > CG().reach(x)) return false; if (CG().bAt(x)[k] !== undefined || CG().isRb(x, i, j)) return false;
    if (CG().isRd(x, i, j)) return true; const t = CG().terAt(id, i, j); return !!(t && CG().CLR[t]); };
  Z.prep = function (id, t) { const x = S().X[id]; for (const k of Z.cells(t)) { const [i, j] = CG().unkey(k); if (CG().isRd(x, i, j)) x.rd.splice(x.rd.indexOf(k), 1); const tt = CG().terAt(id, i, j); if (tt && CG().CLR[tt]) (x.clr = x.clr || []).push(k); }
    (x.b || []).forEach(b => { if (b && b.t) { b.ar = 0; } }); };
  Z.canBuild = function (f, id, zid) { const x = S().X[id], z = ZN[zid]; if (!z) return '沒有這種地標'; if (!TK.own(x, f)) return '不是自己的領地'; if (!Z.active(x, zid)) return z.n + '還沒成立';
    if ((x.lm || []).some(l => l.z === zid) || Z.lmQ(x).some(q => q.z === zid)) return '這座城已經有' + z.ln; if (Z.lmCount(x) >= Z.lmMax(x)) return '本丸等級不足（地標上限 ' + Z.lmMax(x) + ' 座）';
    if (TK.freeSlot(x) < 0) return '建築已達上限'; if (TK.qFull(x)) return '同時施工已滿'; return true; };
  Z.build = function (f, id, zid, t, sup) { const x = S().X[id], ok = Z.canBuild(f, id, zid); if (ok !== true) return ok; const tk = Z.tileOk(id, zid, t); if (tk !== true) return tk;
    const c = Z.cost(1); if (!TK.afford(f, c)) return '資源不足：' + TK.costTxt(c); if (S().F[f].cmd <= 0) return '命令不足';
    S().F[f].cmd--; TK.pay(f, c); Z.prep(id, t); const q = { k: 'lm', z: zid, to: 1, left: Z.time(1, x), t }; TK.qAdd(x, q); CG().autoRoad(id, t); (x.b || []).forEach(b => { if (b && b.t) CG().autoRoad(id, b.t); }); if (TK.JOB && sup) TK.JOB.sup(f, q, sup, c); if (f === S().pf) TK.log(id, { k: 'lmst', z: zid }); return true; };
  Z.upNeed = (x, l) => { const o = Z.combos(x).find(q => q.z.id === l.z); if (!o) return 99; const L = o.tiles.map(t => (x.b.find(b => b && b.t === t) || {}).lv || 1); return L.reduce((a, b) => a + b, 0) / Math.max(1, L.length); };
  Z.canUp = function (f, id, zid) { const x = S().X[id], l = (x.lm || []).find(q => q.z === zid); if (!l) return '還沒蓋'; if (l.lv >= 3) return '最高等級'; if (!Z.active(x, zid)) return '休眠中';
    if (Z.lmQ(x).some(q => q.z === zid)) return '工程中'; const need = ((ZD && ZD.lmUp) || [2, 4])[l.lv - 1]; if (Z.upNeed(x, l) < need) return '町內建築平均要 Lv' + need; if (TK.qFull(x)) return '同時施工已滿'; return true; };
  Z.up = function (f, id, zid, sup) { const x = S().X[id], ok = Z.canUp(f, id, zid); if (ok !== true) return ok; const l = x.lm.find(q => q.z === zid), c = Z.cost(l.lv + 1);
    if (!TK.afford(f, c)) return '資源不足：' + TK.costTxt(c); if (S().F[f].cmd <= 0) return '命令不足'; S().F[f].cmd--; TK.pay(f, c);
    const q = { k: 'lm', z: zid, to: l.lv + 1, left: Z.time(l.lv + 1, x), t: l.t }; TK.qAdd(x, q); if (TK.JOB && sup) TK.JOB.sup(f, q, sup, c); return true; };
  Z.done = function (x, q) { x.lm = x.lm || []; const l = x.lm.find(o => o.z === q.z); if (l) l.lv = q.to; else { x.lm.push({ z: q.z, lv: 1, t: q.t }); if (TK.NEWS && x.o) TK.NEWS.lm(x.o, CG().idOf(x), q.z); } };
  /* 格子：地標佔的 4 格（含施工中）→ 回傳 { tile: zid } */
  Z.tiles = function (x) { const m = {}; (x.lm || []).forEach(l => Z.cells(l.t).forEach(k => { m[k] = l.z; })); Z.lmQ(x).forEach(q => { if (q.to === 1) Z.cells(q.t).forEach(k => { m[k] = q.z; }); }); return m; };
  Z.at = (x, k) => { const m = Z.tiles(x); return m[k] || null; };

  /* ---------- 電腦：組合町成立、有空就蓋地標 ---------- */
  Z.ai = function (f) { if (!ZD) return; for (const id of TK.citiesOf(f)) { const x = S().X[id]; for (const o of Z.combos(x)) { if (Z.canBuild(f, id, o.z.id) !== true) continue;
    let best = null; for (const t0 of o.tiles) { const [i, j] = CG().unkey(t0); for (const [a, b] of [[1, 0], [-2, 0], [0, 1], [0, -2], [1, -1], [-2, 1], [1, 1], [-2, -2]]) { const t = CG().key(i + a, j + b); if (Z.tileOk(id, o.z.id, t) === true) { best = t; break; } } if (best) break; }
    if (best && Z.build(f, id, o.z.id, best) === true) return; } } };

  /* ---------- 地標專屬功能：勢力效果（併進 410 TK.tvAll） ---------- */
  Z.tv = function (f, o) { if (!ZD || !f) return; const C = TK.citiesOf(f).map(id => S().X[id]), mx = k => Math.max(0, ...C.map(x => Z.val(x, k)));
    o.rp = (o.rp || 0) + mx('rp') * 0.5; o.trainK = (o.trainK || 0) + mx('train') * 0.5 + (Z.ffn(f, 'gunUp') ? 0.2 : 0); o.woundK = (o.woundK || 0) + mx('rec');
    o.wallFix = (o.wallFix || 0) + mx('fixC') * 0.5 + (Z.ffn(f, 'siegeHp') ? 0.2 : 0); o.march = (o.march || 0) + (Z.ffn(f, 'march1') ? 0.25 : 0) + (Z.ffn(f, 'ship') ? 0.15 : 0); };
  /* ---------- 地標專屬功能：每季、每年 ---------- */
  const IT = () => TK.D.IT || { list: [] }, rnd = () => TK.rnd();
  const owned = () => new Set([].concat(...Object.values(S().F).map(s => s.items || []), ...Object.values(S().H).map(h => h.it || [])));
  const give = (f, src, rk) => { const own = owned(), L = IT().list.filter(q => (src ? q.src === src : !q.src) && (!rk || q.r === rk) && !own.has(q.n)); if (!L.length) return null; const it = L[Math.floor(rnd() * L.length)]; (S().F[f].items = S().F[f].items || []).push(it.n); return it.n; };
  const say = (f, id, t) => { if (f === S().pf) TK.log(id, { k: 'lmfn', s: t }); };
  Z.tick = function () { if (!ZD) return; const s = S(), sea0 = s.t % 9 === 0, yr0 = s.t % 36 === 0, aut0 = s.t % 36 === 18;
    for (const id in s.X) { const x = s.X[id]; if (!x.city || !x.o) continue; const f = x.o, fs = s.F[f]; if (!fs) continue;
      if (sea0) { const lv = Math.round(Z.val(x, 'loy')); if (lv) for (const n in s.H) { const h = s.H[n]; if (h.f === f && h.at === id && !h.dead && h.loy !== undefined) h.loy = Math.min(TK.loyCap ? TK.loyCap(n) : 100, h.loy + lv); }
        if (Z.fn(x, 'yakuhin')) { fs.wi = fs.wi || {}; if ((fs.wi.pill || 0) < 9) { fs.wi.pill = (fs.wi.pill || 0) + 1; say(f, id, '御藥園：兵糧丸 +1'); } }
        if (Z.fn(x, 'chinpin')) { const n = give(f, null, '珍品'); if (n) say(f, id, '商人座進貨「' + n + '」'); }
        if (Z.fn(x, 'intelEv') && !(fs.spyOn && fs.spyOn.u > s.t)) { const L = Object.keys(s.F).filter(g => g !== f && TK.citiesOf(g).length); if (L.length) { const g = L[Math.floor(rnd() * L.length)]; fs.spyOn = { f: g, u: s.t + 9 }; say(f, id, '遊廓大門：打聽到' + ((TK.D.FB || {})[g] || {}).n + '的情報'); } }
        x.nb = 0; x.kt = x.kt || 0; }
      if (yr0) { if (Z.fn(x, 'meiba')) { const n = give(f, '名馬'); if (n) say(f, id, '御牧產出名馬「' + n + '」'); }
        if (Z.fn(x, 'devPlus')) { x.devX = Math.min(500, (x.devX || 0) + 50); say(f, id, '開墾奉行所：開發上限 +50'); } x.kt = 0; }
      if (aut0 && Z.fn(x, 'festival')) { x.dev.sec = Math.min(TK.devCap('sec'), x.dev.sec + 10); for (const n in s.H) { const h = s.H[n]; if (h.f === f && h.at === id && !h.dead && h.loy !== undefined) h.loy = Math.min(TK.loyCap ? TK.loyCap(n) : 100, h.loy + 5); } say(f, id, '秋祭：治安 +10、在城武將忠誠 +5'); } } };
  /* 刀鍛冶工房：每年打造一把名刀；南蠻寺：每季買一件南蠻貨；兩替商：糧換金 */
  Z.KAT = { gold: 3000, iron: 500 }; Z.NB = { gold: 2500 }; Z.FX = [1000, 400];
  Z.craft = function (f, id) { const x = S().X[id]; if (!Z.fn(x, 'katana')) return '沒有刀鍛冶工房'; if (x.kt) return '今年已經打造過了'; if (!TK.afford(f, Z.KAT)) return '資源不足：' + TK.costTxt(Z.KAT);
    const own = owned(); if (!IT().list.some(q => q.src === '名刀' && !own.has(q.n))) return '名刀都已經打造完了'; TK.pay(f, Z.KAT); x.kt = 1; const n = give(f, '名刀'); say(f, id, '打造名刀「' + n + '」'); return n; };
  Z.nanban = function (f, id) { const x = S().X[id]; if (!Z.fn(x, 'nanban')) return '沒有南蠻寺'; if (x.nb) return '這一季已經買過了'; if (!TK.afford(f, Z.NB)) return '資源不足：' + TK.costTxt(Z.NB);
    const own = owned(); if (!IT().list.some(q => !q.src && q.r === '珍品' && !own.has(q.n))) return '沒有貨了'; TK.pay(f, Z.NB); x.nb = 1; const n = give(f, null, '珍品'); say(f, id, '南蠻寺購入「' + n + '」'); return n; };
  Z.fx = function (f, id) { const x = S().X[id]; if (!Z.fn(x, 'fx')) return '沒有兩替商'; const fs = S().F[f]; if ((fs.res.food || 0) < Z.FX[0]) return '糧不足'; fs.res.food -= Z.FX[0]; fs.res.gold += Z.FX[1]; return true; };

  /* ---------- 電腦：依個性挑一個組合町當目標，回傳下一棟要蓋的 [建築, 格子] ---------- */
  const AIZ = { war: ['buke', 'teppo', 'ashigaru', 'kaji'], plot: ['kakurezato', 'gakumon', 'rakuichi', 'nanban'], calm: ['rakuichi', 'kokuso', 'shukuba', 'monzen'], guard: ['kokuso', 'ashigaru', 'kawaramachi', 'monzen'] };
  /* 這個町還差的那一棟放哪裡：[建物, 格子]，放不了回 null（具申、電腦共用，說的跟蓋的才會一樣） */
  Z.place = function (id, z) { const x = S().X[id], [, miss] = best(x, z); if (!miss.length) return null; const k = miss[0][0]; if (TK.D.N.bld[k].port && !TK.D.S[id].port) return null;
    const T = [], add = q => { if (q && !T.includes(q)) T.push(q); }; for (const b of x.b || []) if (b && act(b) && z.need[b.k]) { const [i, j] = CG().unkey(b.t); for (const [p, q] of N4) if (CG().can(id, i + p, j + q, k) === true) add(CG().key(i + p, j + q)); } add(CG().best(id, k));
    for (const t of T) { const n = { k, lv: 1, t }; x.b.push(n); let ok = false; try { ok = Z.active(x, z.id); } finally { x.b.splice(x.b.indexOf(n), 1); } if (ok) return [k, t]; } return null; };   /* 先試放一次：蓋了真的會成立才算 */
  Z.aiNext = function (f, id, pers) { if (!ZD) return null; const x = S().X[id];
    for (const zid of AIZ[pers] || AIZ.calm) { const z = ZN[zid]; if (!z || Z.active(x, zid)) continue; const [, miss] = best(x, z); if (!miss.length) continue; const k = miss[0][0];
      if (TK.D.N.bld[k].port && !TK.D.S[id].port) continue;
      const M = {}; (x.b || []).forEach(b => { if (act(b) && z.need[b.k]) M[b.t] = 1; }); let tile = null;
      for (const t in M) { const [i, j] = CG().unkey(t); for (const [a, c] of N4) if (!tile && CG().can(id, i + a, j + c, k) === true) tile = CG().key(i + a, j + c); if (tile) break; }
      return [k, tile || CG().best(id, k)]; } return null; };
  /* ---------- 剛成立的町（給畫面跳一次橫幅）：回傳還沒看過的 [{ n, t }]，並記下來 ---------- */
  Z.fresh = function (x) { if (!ZD) return []; x.zs = x.zs || {}; const out = [];
    for (const o of Z.combos(x)) if (!x.zs[o.z.id]) { x.zs[o.z.id] = 1; const b = Object.entries(o.z.zb).map(([k, v]) => Z.kn(k, v)).join('、'); out.push({ n: o.z.n + '成立', t: b }); }
    for (const q of (CG().zonesOf ? CG().zonesOf(x) : [])) { const k = q.n + Math.round(q.k * 100); if (!x.zs[k]) { x.zs[k] = 1; out.push({ n: q.n + '成立', t: '加成 +' + Math.round(q.k * 100) + '%' }); } }
    return out; };
  const KN = { comK: '商業', agrK: '農業', gold: '金', food: '糧', wood: '木', stone: '石', iron: '鐵', goldF: '宿場港口金', autumn: '秋收', popG: '人口成長', popCap: '人口上限', sec: '治安／月', loy: '忠誠／季',
    rp: '研發', train: '訓練', rec: '兵力恢復', recC: '補兵費', cap: '補兵速度', def: '城防', heal: '傷兵恢復', store: '倉儲上限', costK: '工坊費', costW: '鐵砲盾隊補兵費', fixC: '修牆費', clearC: '開墾費', shurenC: '修煉費', plot: '計略', cavAtk: '騎兵攻擊', trade: '交易', zoneUp: '兩個町加成' };
  const NEG = { recC: 1, costK: 1, costW: 1, fixC: 1, clearC: 1, shurenC: 1 };
  Z.kn = (k, v) => (KN[k] || k) + (k === 'sec' || k === 'loy' ? ' +' + v : (NEG[k] ? ' −' : ' +') + Math.round(v * 100) + '%');
})();
}));
