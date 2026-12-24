/* ==========================================================================
 * 檔案    : js/427_tk_wall.js
 * 版本    : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.815.0  (2026-12-20)　新增：城防設施（城的防禦設施格，取代原本依城防等級自動擺）
 * 說明    : 天下爭霸——城防設施。只用在城（x.city）；村莊、資源地照舊依城防等級自動擺（409）。
 *           x.dfx＝[{k, lv, r, q}]：k＝設施種類、lv＝Lv1–3、r＝耐久比例（0＝已毀，要花錢修）、q＝工程剩幾回合。
 *           格數＝mil.siege.slots[城防 Lv−1]；可蓋的種類＝defLv ≤ 城防 Lv；等級上限＝1＋該設施科技（bl_*，最多 +2）。
 *           第一次用到時，照 defPri 順序先放 Lv1（等於原本自動擺的那一組）。
 *           費用＝numbers.dfx.c[k]×upK[目標等級−1]；工期＝t[目標等級−1]；修理＝該等級費用×rep，1 回合。
 *           每回合：工程倒數；受損（0＜r＜1）的設施修回 fix（同城牆的瓦窯加成）。
 *           電腦：每回合挑受威脅最大的城做一件事（修已毀 → 補空位 → 升級最低的），資源要留 reserve 的 1.5 倍。
 * 依賴    : 403（TK.citiesOf）、404（TK.afford、TK.pay）、405（TK.reserve）、410（TK.TV）、417（TK.relOf）
 * ========================================================================== */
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
