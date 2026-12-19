/* ==========================================================================
 * 檔案    : js/405_tk_army.js
 * 版本    : r3.814.0  (2026-12-19)　新增：徵兵、訓練、城防、駐軍糧耗、傷兵歸隊（2A）
 * 說明    : 天下爭霸——軍備（純邏輯，不碰畫面）。數值在 numbers.json 的 mil（全部暫定，等平衡時一起調）。
 *           兵種 6 種：槍 yari、盾 tate、弓 yumi、鐵砲 teppo、忍者 nin、武者 musha；1 隊＝100 兵。
 *           駐軍：每個據點 x.tr＝{兵種: 隊數}；傷兵 x.wd＝[[兵種, 隊數, 剩幾回合]]，到期併回。
 *           徵兵：只有城、要有兵營；每座城每回合最多「兵營等級 ×（3＋募兵科技等級）」隊；每隊扣 100 人口；每 5 隊治安 −2；花 1 道命令。
 *           訓練：兵種等級全勢力共用（Lv1–5，每級隊伍生命 +5%）；經驗＝統率＋兵營等級×20；上限＝勢力最高兵營等級；花 1 道命令＋1 位武將。
 *           城防：投入資源，每 100 得 20×（1＋（政＋智）÷200）經驗，每 500 升 1 級；上限 城 Lv5、村莊（金糧）Lv2、資源地（木石鐵）Lv1。
 *           糧耗：駐軍每隊每回合 2 糧；糧不夠時各據點駐軍逃散 10%。
 *           科技（研發系統第 3 批才做）：S.F[f].tech.bosyu＝募兵等級，目前固定 0。
 * 依賴    : 401_tk_data、403_tk_turn、404_tk_city
 * ========================================================================== */
'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, MN = () => TK.D.N.mil, X = id => TK.S.X[id], FS = f => TK.S.F[f];
  TK.TT = ['yari', 'tate', 'yumi', 'teppo', 'nin', 'musha'];
  TK.ttName = k => MN().types[k].n;
  TK.teams = tr => { let s = 0; for (const k in tr || {}) s += tr[k] || 0; return s; };
  TK.addTr = (a, b, k) => { for (const t in b) a[t] = (a[t] || 0) + Math.round(b[t] * (k || 1)); for (const t in a) if (a[t] <= 0) delete a[t]; return a; };
  TK.heiei = x => (x && x.b || []).reduce((m, b) => (b && b.k === 'heiei' ? Math.max(m, b.lv) : m), 0);
  TK.recruitCap = (f, x) => TK.heiei(x) * (MN().recruitK + ((FS(f).tech || {}).bosyu || 0) * MN().bosyuPerLv);
  TK.recruitLeft = (f, id) => Math.max(0, TK.recruitCap(f, X(id)) - (X(id).rc || 0));
  TK.troopCost = (k, n) => { const c = MN().types[k].c, o = {}; for (const r in c) o[r] = c[r] * n; return o; };
  TK.siteKind = id => X(id).city ? 'city' : '金糧'.includes(TK.D.S[id].prod) ? 'village' : 'res';
  TK.defCap = id => MN().defCap[TK.siteKind(id)];

  /* 開局駐軍（403 newGame 之後呼叫） */
  TK.initArmy = function () { const S = TK.S, st = MN().start;
    S.A = []; S.P = []; S.pend = []; S.aid = 1;
    for (const f in S.F) { S.F[f].lv = {}; S.F[f].xp = {}; S.F[f].tech = S.F[f].tech || {}; for (const k of TK.TT) { S.F[f].lv[k] = 1; S.F[f].xp[k] = 0; } }
    for (const id in S.X) { const x = S.X[id]; x.def = { lv: 1, xp: 0 }; x.wd = []; x.rc = 0;
      x.tr = Object.assign({}, x.cap ? st.cap : x.o ? st.site : st.wild); } };

  /* ---------- 徵兵 ---------- */
  TK.recruit = function (f, id, k, n) { const x = X(id), m = MN();
    if (!TK.own(x, f) || !x.city) return '只有城可以徵兵';
    if (!TK.heiei(x)) return '要先蓋兵營';
    if (!m.types[k]) return '無此兵種';
    n = Math.min(n, TK.recruitLeft(f, id)); if (n <= 0) return '本回合徵兵已達上限（兵營 Lv' + TK.heiei(x) + ' × ' + (m.recruitK + ((FS(f).tech || {}).bosyu || 0)) + '）';
    if (x.pop - n * m.popPerTeam < 500) return '人口不足';
    const c = TK.troopCost(k, n); if (!TK.afford(f, c)) return '資源不足：' + TK.costTxt(c);
    if (!x.rc) { if (FS(f).cmd <= 0) return '命令不足'; FS(f).cmd--; }   // 同一座城同一回合，第一次徵兵才花命令
    TK.pay(f, c); x.pop -= n * m.popPerTeam; x.tr[k] = (x.tr[k] || 0) + n;
    const before = Math.floor((x.rc || 0) / 5); x.rc = (x.rc || 0) + n; x.dev.sec = Math.max(0, x.dev.sec - (Math.floor(x.rc / 5) - before) * m.secPer5);
    return true; };

  /* ---------- 訓練 ---------- */
  TK.trainCap = f => Math.max(1, ...TK.citiesOf(f).map(id => TK.heiei(X(id))));
  TK.train = function (f, id, k, hn, free) { const x = X(id), m = MN(), s = FS(f), h = TK.S.H[hn];
    if (!TK.own(x, f) || !x.city || !TK.heiei(x)) return '要在有兵營的城訓練';
    if (!h || h.f !== f || h.busy || h.arm) return '武將本回合已行動';
    if (s.lv[k] >= Math.min(5, TK.trainCap(f))) return '已達上限（勢力最高兵營 Lv' + TK.trainCap(f) + '）';
    if (!free) { if (s.cmd <= 0) return '命令不足'; s.cmd--; }
    s.xp[k] += TK.D.HB[hn].s[0] + TK.heiei(x) * m.trainHeiei; h.busy = 1;
    while (s.lv[k] < 5 && s.xp[k] >= m.xpNeed[s.lv[k]]) s.lv[k]++;
    return true; };
  TK.trainGain = (id, hn) => TK.D.HB[hn].s[0] + TK.heiei(X(id)) * MN().trainHeiei;

  /* ---------- 城防 ---------- */
  TK.fortGain = (amt, hn) => { const h = TK.D.HB[hn].s; return Math.round(amt / 100 * MN().defPer100 * (1 + (h[3] + h[2]) / 200)); };
  TK.fortify = function (f, id, res, amt, hn) { const x = X(id), m = MN(), s = FS(f), h = TK.S.H[hn];
    if (!TK.own(x, f)) return '不是自己的領地';
    if (x.def.lv >= TK.defCap(id)) return '城防已達上限 Lv' + TK.defCap(id);
    if (!h || h.f !== f || h.busy || h.arm) return '武將本回合已行動';
    if ((s.res[res] || 0) < amt) return '資源不足：' + TK.RN[res] + amt;
    if (s.cmd <= 0) return '命令不足'; s.cmd--;
    s.res[res] -= amt; h.busy = 1; x.def.xp += TK.fortGain(amt, hn);
    while (x.def.lv < TK.defCap(id) && x.def.xp >= m.defNeed) { x.def.xp -= m.defNeed; x.def.lv++; }
    if (x.def.lv >= TK.defCap(id)) x.def.xp = 0;
    return true; };

  /* ---------- 每回合：糧耗、傷兵歸隊、徵兵計數歸零 ---------- */
  TK.armyTurn = function () { const S = TK.S, m = MN(), need = {};
    for (const id in S.X) { const x = S.X[id]; x.rc = 0;
      if (x.wd && x.wd.length) { x.wd = x.wd.filter(w => { if (--w[2] > 0) return true; if (x.o) x.tr[w[0]] = (x.tr[w[0]] || 0) + w[1]; return false; }); }
      if (x.o) need[x.o] = (need[x.o] || 0) + TK.teams(x.tr) * m.upkeep; }
    for (const f in need) { const r = S.F[f].res; r.food -= need[f];
      if (r.food < 0) { r.food = 0; for (const id of TK.sitesOf(f)) { const t = S.X[id].tr; for (const k in t) t[k] = Math.floor(t[k] * 0.9); TK.addTr(t, {}); } } } };
})();
