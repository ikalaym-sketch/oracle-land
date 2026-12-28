/* ==========================================================================
 * 檔案    : js/417_tk_diplo.js
 * 版本    : r3.859.0  (2026-12-28)　天下爭霸：三女神拆成三名武將、半身像換大圖、頭像方向、大型武將合戰大小、研究數量照研究所等級、談判重做（可要地、要名物）
 * 舊版    : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.839.0  (2026-12-25)　天下爭霸：合戰高潮（突入、擊破、總攻、潰逃）與電腦指揮、士氣與城牆調整、戰前戰術；玩測報告修正；浪人來訪、具申提案人輪替；探索戰報、盟約到期、委任保留金；本丸升級鷹架
 * 舊版    : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
 * 舊版    : r3.826.0  (2026-12-22)　天下爭霸：招式卡與卡面、召喚與隱藏奧義（秘傳試煉）、武將技能分頁、探索用據點自己的地圖與妖怪；電腦後期出兵、買賣；宿場吸引浪人；後期結算與清單畫面加速
 * 舊版    : r3.825.0  (2026-12-21)　天下合戰：拿掉劇情模式介面、城門不變形、補兵輪替修正、雙方援兵、電腦守城與徵兵、戰報細節、調任武將、介面修正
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
 * ========================================================================== */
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
