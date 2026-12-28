/* ==========================================================================
 * 檔案    : js/425_tk_deal.js
 * 版本    : r3.859.0  (2026-12-28)　天下爭霸：三女神拆成三名武將、半身像換大圖、頭像方向、大型武將合戰大小、研究數量照研究所等級、談判重做（可要地、要名物）
 * 舊版    : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
 * 舊版    : r3.825.0  (2026-12-21)　天下合戰：拿掉劇情模式介面、城門不變形、補兵輪替修正、雙方援兵、電腦守城與徵兵、戰報細節、調任武將、介面修正
 * 舊版    : r3.820.0  (2026-12-21)　天下爭霸：接上地標、地形、底圖、道路、民居新圖；外交信用與結盟門檻；r3.825 Playtest_1 修正（存讀檔工程、零回收率、外交先查後付、城主補任、窄畫面排版、合戰器具指令等）
 * 舊版    : r3.819.0  (2026-12-21)　天下爭霸：經濟新模型、17×17 城內與地形帶、自動小路與大路、組合町 30 種與 2×2 地標、測試頁、電腦治安與開發；r3.820：外交信用（守約、毀約、停戰中出兵）、結盟門檻提高、只算交戰中的強鄰
 * 舊版    : r3.815.0  (2026-12-20)　城防設施（城防頁、點城門、升級修理更換、合戰上場、電腦自動蓋）；談判／登用對話加多；城內事件三效果正式化；城內左側鈕可捲動、城名旗淡出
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
 * ========================================================================== */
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
