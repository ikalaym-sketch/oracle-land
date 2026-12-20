/* ==========================================================================
 * 檔案    : js/425_tk_deal.js
 * 版本    : r3.815.0  (2026-12-20)　城防設施（城防頁、點城門、升級修理更換、合戰上場、電腦自動蓋）；談判／登用對話加多；城內事件三效果正式化；城內左側鈕可捲動、城名旗淡出
 * 舊版    : r3.814.0  (2026-12-20)　新增：外交談條件（雙方同一套規則）——同盟／停戰／通商／請求出兵附帶條件、對方評估、還價、每年進貢、電腦帶條件提議、電腦請玩家出兵（承諾與履行）；成功率改跟交涉值一致；約定城主：有空城自動任命，6 回合沒兌現忠誠 −15
 * 說明    : 天下爭霸——交涉條件。
 *           條件 deal＝{ give:{gold,food,iron}, ask:{gold,food,iron}, tri（每年進貢金，只用在同盟） }：give＝提議方給、ask＝提議方要。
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
 * ========================================================================== */
'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, DL = TK.DEAL = {}, S = () => TK.S, D = () => TK.D, H = n => TK.S.H[n];
  DL.acts = ['ally', 'truce', 'trade', 'help'];
  const V = { gold: 1, food: 0.5, iron: 1.5 };
  DL.val = o => { let v = 0; for (const k in o || {}) v += (o[k] || 0) * (V[k] || 0); return v; };
  DL.empty = () => ({ give: { gold: 0, food: 0, iron: 0 }, ask: { gold: 0, food: 0, iron: 0 }, tri: 0 });
  DL.worth = d => d ? DL.val(d.give) + (d.tri || 0) * 3 - DL.val(d.ask) : 0;
  const PK = { war: 1.2, plot: 1.05, calm: 0.9, guard: 1 };
  DL.need = function (f, g, act, env, arg) { const fr = TK.rel(f, g).fr, P = Math.max(1, TK.facPower(f)), Q = Math.max(1, TK.facPower(g)), rt = Math.min(3, P / Q); let n = 0;
    if (act === 'ally') n = 1500 + (70 - fr) * 120 - (rt - 1) * 1500;
    else if (act === 'truce') n = TK.truceCost(g) * (1.6 - rt * 0.6);
    else if (act === 'trade') n = 300 + (50 - fr) * 80;
    else if (act === 'help') n = 1500 + (arg && S().X[arg] ? TK.power(TK.siteSide(arg)) / 8 : 1000) + (70 - fr) * 50;
    n *= PK[D().FB[g] && D().FB[g].pers] || 1; if (env && H(env)) n *= Math.pow(0.95, (TK.hs(env)[4] - 50) / 10);
    return Math.round(Math.max(-4000, n)); };
  DL.net = (f, g, act, env, arg, d) => DL.worth(d) - DL.need(f, g, act, env, arg);
  DL.rate = function (f, g, act, env, arg, d) { const u = (D().N.nego || {}).unit || 30, ch = env && H(env) ? (TK.hs(env)[4] - 50) / 2 : 0, sc = 100 + (DL.worth(d) - DL.need(f, g, act, env, arg)) / u + ch; return sc >= 100 ? 0.9 : sc >= 80 ? 0.3 : 0.05; };   /* 同 426 交涉值：滿 100 幾乎成 */
  DL.mood = r => r >= 0.75 ? ['樂意', '#3b6d11'] : r >= 0.5 ? ['可以談', '#3b6d11'] : r >= 0.3 ? ['猶豫', '#b8862a'] : ['不太可能', '#b8352a'];
  /* 付得起嗎（提議方給的、對方要的） */
  DL.afford = (f, d) => { const R = S().F[f].res; for (const k in d.give) if ((R[k] || 0) < (d.give[k] || 0)) return '資源不足：' + TK.RN[k] + d.give[k]; return true; };
  /* 還價：差多少就要求再加多少（金優先，不夠換糧） */
  DL.counter = function (f, g, act, env, arg, d) { const nd = DL.need(f, g, act, env, arg), net = DL.worth(d) - nd; if (net <= -(Math.abs(nd) + 2000) * 0.8) return null;
    const want = Math.ceil((-net + 300) / 100) * 100, R = S().F[f].res, c = JSON.parse(JSON.stringify(d)); if (want <= 0) return null;
    if ((R.gold || 0) - (c.give.gold || 0) >= want) c.give.gold = (c.give.gold || 0) + want;
    else { const g2 = Math.max(0, (R.gold || 0) - (c.give.gold || 0)); c.give.gold = (c.give.gold || 0) + g2; const fd = Math.ceil((want - g2) * 2 / 100) * 100; if ((R.food || 0) - (c.give.food || 0) < fd) return null; c.give.food = (c.give.food || 0) + fd; }
    return c; };
  /* 成交：交換資源、記進貢 */
  DL.apply = function (f, g, act, d) { if (!d) return; const s = S(), A = s.F[f].res, B = s.F[g].res;
    for (const k in d.give || {}) { const v = Math.min(A[k] || 0, d.give[k] || 0); A[k] -= v; B[k] = (B[k] || 0) + v; }
    for (const k in d.ask || {}) { const v = Math.min(B[k] || 0, d.ask[k] || 0); B[k] -= v; A[k] = (A[k] || 0) + v; }
    if (act === 'ally' && d.tri > 0) TK.rel(f, g).tri = { from: f, to: g, v: d.tri }; };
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
