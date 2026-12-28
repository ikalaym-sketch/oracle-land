/* ==========================================================================
 * 檔案    : js/410_tk_tech.js
 * 版本    : r3.859.0  (2026-12-28)　天下爭霸：三女神拆成三名武將、半身像換大圖、頭像方向、大型武將合戰大小、研究數量照研究所等級、談判重做（可要地、要名物）
 * 舊版    : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
 * 舊版    : r3.819.0  (2026-12-21)　天下爭霸：經濟新模型、17×17 城內與地形帶、自動小路與大路、組合町 30 種與 2×2 地標、測試頁、電腦治安與開發
 * 舊版    : r3.818.0  (2026-12-21)　武將差事下回合回報（大成功／一般、出發與回報對話）、建設監工、武將成長與等級特性、修練所、同時施工與建築分類、天下爭霸戰鬥數值；r3.819：經濟新模型（商業／農業點數、城主政治、固定產出、區域加成）、17×17 城內格子與地形帶、自動小路與大路、組合町 30 種與 2×2 地標
 * 舊版    : r3.814.0  (2026-12-19)　新增：研發系統（研發點、研發佇列、效果查詢、電腦研發）；英雄系統（412）接入；研發點乘研究所的相鄰加成（420 CG.bestBon）；TK.rpAdd（城內事件用）；特色建築的研發點加成；F期平衡（糧耗1＋超上限、基本產糧、治安上限100、開發減半、研發×2.5、內政經驗、AI 集結／擴大範圍／毀約、援兵接線）；r3.818：武將差事下回合回報、建設監工、成長／特性／修練所、同時施工、兵種數值
 * 說明    : 天下爭霸——研發（純邏輯，不碰畫面）。資料在 a/tk/techs.json（68 項：內政 9、城防 8、器械 6、兵法 16、靈力 7、專屬 22）。
 *           等級存在 S.F[f].tech[科技名]＝Lv（0–3）；研發中 S.F[f].rs＝[{ n, to, p }]；沒在研的研發點存在 S.F[f].rp。
 *           研發點：每回合＝基本 20＋每座城（技術÷10×研究所係數 kc[研究所等級]×治安係數），再 ×（1＋研發點加成）；派武將研究＝智力×1.5×（1＋最高研究所等級×0.2），花 1 道命令。
 *           同時可研幾項＝最高那座研究所的等級（1～5 項）；研發點由進行中的項目平分。開始研發花 1 道命令＋金。研完同支前一階任一項才能開下一階。
 *           專屬科技：自己那一家的，或已經拿下那一家開局主城的。機關牆要擁有第 28 區（天京開局就有 Lv1）。
 *           效果：TK.TV(勢力, 鍵) 回傳所有已研科技該鍵的合計（快取，研完才重算）。各系統（403–409、411）自己查。
 *           電腦：依性格的分支順序挑最便宜、可研的；金要留 1500。
 * 依賴    : 401（TK.D.T）、403（TK.citiesOf、TK.regOwner）、404（TK.afford、TK.pay）
 * ========================================================================== */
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
