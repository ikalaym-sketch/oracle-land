/* ==========================================================================
 * 檔案    : js/405_tk_army.js
 * 版本    : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
 * 舊版    : r3.825.0  (2026-12-21)　天下合戰：拿掉劇情模式介面、城門不變形、補兵輪替修正、雙方援兵、電腦守城與徵兵、戰報細節、調任武將、介面修正
 * 舊版    : r3.819.0  (2026-12-21)　天下爭霸：經濟新模型、17×17 城內與地形帶、自動小路與大路、組合町 30 種與 2×2 地標、測試頁、電腦治安與開發；r3.825 Playtest_1 修正（存讀檔工程、零回收率、外交先查後付、城主補任、窄畫面排版、合戰器具指令等）
 * 舊版    : r3.818.0  (2026-12-21)　武將差事下回合回報（大成功／一般、出發與回報對話）、建設監工、武將成長與等級特性、修練所、同時施工與建築分類、天下爭霸戰鬥數值；r3.819：經濟新模型（商業／農業點數、城主政治、固定產出、區域加成）、17×17 城內格子與地形帶、自動小路與大路、組合町 30 種與 2×2 地標
 * 舊版    : r3.815.0  (2026-12-20)　城防設施（城防頁、點城門、升級修理更換、合戰上場、電腦自動蓋）；談判／登用對話加多；城內事件三效果正式化；城內左側鈕可捲動、城名旗淡出；r3.818：武將差事下回合回報、建設監工、成長／特性／修練所、同時施工、兵種數值
 * 舊版    : r3.814.0  (2026-12-19)　新增：徵兵、訓練、城防、駐軍糧耗、傷兵歸隊（2A）；城牆每回合修回（x.wall）；買來的設施每回合修；研發效果（募兵、全石牆、練兵法、訓練經驗、城牆修復、傷兵）；英雄系統（412）接入；訓練量乘校場的相鄰加成（420）；寫入城的旬報（徵兵、訓練、城防）；新建築：馬廄徵兵上限、見張櫓城防經驗、瓦窯修牆、藥院傷兵；部隊斷糧（沒補給第 2 回合起每回合少一成）；F期平衡（糧耗1＋超上限、基本產糧、治安上限100、開發減半、研發×2.5、內政經驗、AI 集結／擴大範圍／毀約、援兵接線）；募兵 ×1.3、兵餉（每 3 回合，發不出逃兵）；駐軍上限＝本丸×100＋兵營×100 隊；預算 TK.budget／保留 TK.reserve；城防設施每回合工期倒數、受損修回
 * 說明    : 天下爭霸——軍備（純邏輯，不碰畫面）。數值在 numbers.json 的 mil（全部暫定，等平衡時一起調）。
 *           兵種 6 種：槍 yari、盾 tate、弓 yumi、鐵砲 teppo、忍者 nin、武者 musha；1 隊＝100 兵。
 *           駐軍：每個據點 x.tr＝{兵種: 隊數}；傷兵 x.wd＝[[兵種, 隊數, 剩幾回合]]，到期併回。
 *           補兵（v5）：每回合自動，只有有兵營的城；每城每回合「兵營等級 ×（3＋募兵科技）」隊，收募兵費，不扣人口、不花命令；全軍上限＝各地 人口×治安÷600＋兵營每級 10 隊。

 *           訓練：兵種等級全勢力共用（Lv1–5，每級隊伍生命 +5%）；經驗＝統率＋兵營等級×20；上限＝勢力最高兵營等級；花 1 道命令＋1 位武將。
 *           城防：投入資源，每 100 得 20×（1＋（政＋智）÷200）經驗，每 500 升 1 級；上限 城 Lv5、村莊（金糧）Lv2、資源地（木石鐵）Lv1。
 *           糧耗：駐軍每隊每回合 2 糧；糧不夠時各據點駐軍逃散 10%。
 *           科技（410）：募兵＝徵兵上限、全石牆＝村莊／資源地城防上限 Lv4、練兵法／兵主＝兵種等級上限、方陣＝訓練經驗、補天＝城牆修復、本草＝傷兵早歸隊。
 * 依賴    : 401_tk_data、403_tk_turn、404_tk_city
 * ========================================================================== */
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
    for (const id of TK.citiesOf(f).sort((a, b) => TK.teams(X(a).tr) - TK.teams(X(b).tr))) { const x = X(id); let n = Math.min(TK.recSpd(f, x), room, TK.garCap(x) - TK.teams(x.tr)); if (!TK.heiei(x)) continue; const got = {};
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
    if (!h || h.f !== f || h.busy || h.arm) return '武將本回合已行動';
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
    if (!h || h.f !== f || h.busy || h.arm) return '武將本回合已行動';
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
    const mar = TK.S.A.filter(a => a.f === f && a.t >= m.marchFree).reduce((s2, a) => s2 + TK.teams(a.tr) * m.marchExtra, 0);
    return { incG, incF: inc.food, g: incG - payT, f: inc.food - TK.upkeepOf(f) - mar, payT, up: TK.upkeepOf(f) }; };
  TK.reserve = f => ({ gold: TK.payOf(f) * 3, food: TK.upkeepOf(f) * 6 });   /* 保留：3 期兵餉、6 回合糧 */
  TK.armyTurn = function () { const S = TK.S, m = MN(), need = {};
    for (const id in S.X) { const x = S.X[id]; if (x.prep && S.t >= x.prep.e) x.prep = null;
      if (x.wall) { const f = (((m.siege && m.siege.wallFix) || 0.25) + TK.TV(x.o, 'wallFix')) * (1 + TK.bonus(x, 'wallFix'));   /* 瓦窯 */   /* 補天 */ x.wall = x.wall.map(L => L.map(v => Math.min(1, v + f))); if (x.wall.every(L => L.every(v => v >= 1))) x.wall = null; }   /* 城牆每回合修回一部分 */
      if (x.bx) { const f = (m.siege && m.siege.wallFix) || 0.25; x.bx.forEach(q => { q.r = Math.min(1, q.r + f); }); }   /* 合戰買來留下的設施也一起修 */
      if (x.dfx && TK.DFX) TK.DFX.turnX(x);   /* 城防設施：工期倒數、受損的修回一部分 */
      if (x.wd && x.wd.length) { const wt = TK.TV(x.o, 'woundT') + Math.min(3, Math.round(TK.bonus(x, 'wdT') + (TK.ZONE ? TK.ZONE.val(x, 'heal') * 5 : 0)));   /* 藥院；432 藥草園 */ x.wd = x.wd.filter(w => { if (--w[2] - wt > 0) return true; if (x.o) x.tr[w[0]] = (x.tr[w[0]] || 0) + w[1]; return false; }); }
      if (x.o && !(x.o in need)) need[x.o] = TK.upkeepOf(x.o); }
    for (const a of S.A) { const mx = a.fx || MN().ration.base; if (!TK.supplied || TK.supplied(a)) { a.fd = mx; continue; } a.fd = (a.fd == null ? mx : a.fd) - 1;   /* v5：在自己（盟友）的區補滿；離開後每回合少一，用完每回合掉一成兵 */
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
