/* ==========================================================================
 * 檔案    : js/426_tk_nego.js
 * 版本    : r3.859.0  (2026-12-28)　天下爭霸：三女神拆成三名武將、半身像換大圖、頭像方向、大型武將合戰大小、研究數量照研究所等級、談判重做（可要地、要名物）
 * 舊版    : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.839.0  (2026-12-25)　天下爭霸：合戰高潮（突入、擊破、總攻、潰逃）與電腦指揮、士氣與城牆調整、戰前戰術；玩測報告修正；浪人來訪、具申提案人輪替；探索戰報、盟約到期、委任保留金；本丸升級鷹架
 * 舊版    : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
 * 舊版    : r3.827.0  (2026-12-22)　劇情模式水墨介面：對話框、選單、店舖、圖鑑、合戰面板；城內縮放移動修正；百鬼夜行兩隻快妖會停下喘氣
 * 舊版    : r3.826.0  (2026-12-22)　天下爭霸：招式卡與卡面、召喚與隱藏奧義（秘傳試煉）、武將技能分頁、探索用據點自己的地圖與妖怪；電腦後期出兵、買賣；宿場吸引浪人；後期結算與清單畫面加速
 * 說明    : 天下爭霸——會談（談判）。U.ext.nego，p.mode：
 *             dip ：我方派使者 → 左＝我方使者、右＝對方勢力主。花 1 命令、使者本回合行動。
 *             prop：電腦派使者來（改條件）→ 左＝我方勢力主、右＝對方使者。不花命令。
 *             hire：訪才登用 → 左＝我方使者、右＝在野武將。花 1 命令。只有「我方給」。
 *           一張桌子：約定 p.pact（none 不訂約、truce 停戰 1 年、ally 同盟 3 年、trade 通商、sur 歸順）＋我方給 p.give＋對方給 p.take，兩邊各最多 3 項。
 *           每一項 { k, v 或 id, fx }：gold 金錢、food 糧草、item 名物、site 據點、tri 每年進貢（要結盟）、war 出兵（id＝目標）、med 盟友仲介（只有停戰）、lord 當城主（登用）；fx＝電腦原本開的條件。
 *           全部換算成金：NG.score＝對方對約定的意願＋我方給的價值−對方給的代價；≥0 就一定答應，不看機率。
 *             意願：停戰、同盟、通商＝425 DEAL.need（使者魅力有影響）；不訂約＝友好 50 時要多付 300；歸順＝看國力差。
 *             我方給：金 1、糧 0.5、名物（珍品 1500／名物 3000／神器 6000）、據點 2000×等級／城 8000、進貢 ×3、出兵 1500＋守備÷8；對方想要的那一種 ×1.5。
 *             對方給：金 ×1.1、糧 ×1.2、名物 ×1.5、據點 ×2（使者魅力高會便宜一點）；最多給存量三成；據點要跟我方相鄰、不是主城、不是最後一處，同一家一年一處；城和神器只有打輸求和時才肯給。
 *           多給的變友好度（每 500 金 +1，最多 +10）；登用變忠誠（55～85）。談不成：友好 −2，30 日內不再見使者。
 * 依賴    : 405（TK.budget、TK.reserve）、412（TK.visitRate）、417（TK.rel、TK.aiAttack、TK.propAnswer）、421（TK.CL.drawBust）、425（TK.DEAL）、435（TK.CARD）
 * ========================================================================== */
'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, NG = TK.NEGO = {}, U = TK.UI, X = U.kit, K = TK.KIT, S = () => TK.S, D = () => TK.D, H = n => TK.S.H[n], pf = () => TK.S.pf, ctx = () => G.ctx, M = () => TK.MAP;
  const CF = () => Object.assign({ unit: 30, item: { 珍品: 1500, 名物: 3000, 神器: 6000 }, site: [2000, 8000], wishK: 1.5, lord: 2000, takeK: { gold: 1.1, food: 1.2, item: 1.5, site: 2 }, takeMax: 0.3 }, D().N.nego || {});
  const fname = f => (f && D().FB[f] ? D().FB[f].n : ''), r100 = v => Math.floor(v / 100) * 100, u100 = v => Math.ceil(v / 100) * 100, num = v => Math.round(v).toLocaleString('en-US');
  const KN = NG.KN = { gold: '金錢', food: '糧草', item: '名物', site: '據點', tri: '每年進貢', war: '出兵', med: '請盟友出面', lord: '當城主' }, WN = { gold: '金錢', food: '糧草', item: '名物', site: '領地' };
  const PN = NG.PN = { none: '不訂約', truce: '停戰', ally: '同盟', trade: '通商', sur: '歸順' }, PT = { none: '交換', truce: '停戰', ally: '結盟', trade: '通商', sur: '歸順' }, MAX = 3;

  /* ---------- 候選 ---------- */
  NG.siteCands = (f, g) => { const gr = new Set(TK.sitesOf(g).map(id => D().S[id].r)); return TK.sitesOf(f).filter(id => { const x = S().X[id], r = D().S[id].r; return !x.cap && (gr.has(r) || D().R[r].adj.some(q => gr.has(q))); }); };
  /* 我方答應去打的：對方的敵人、離我方近的 */
  NG.promCands = (f, g) => { const mine = new Set(TK.sitesOf(f).map(id => D().S[id].r)); return Object.keys(S().X).filter(id => { const o = S().X[id].o, r = D().S[id].r; return o && o !== f && o !== g && TK.relOf(g, o).k === 'war' && !TK.peace(f, o) && (mine.has(r) || D().R[r].adj.some(q => mine.has(q))); }).slice(0, 12); };
  /* 請對方去打的：雙方都沒跟它講和，離我方主城近的在前 */
  NG.helpCands = (f, g) => { const r0 = D().S[S().F[f].capId].r, dist = id => (TK.path(r0, D().S[id].r) || []).length || 99; return Object.keys(S().X).filter(id => { const o = S().X[id].o; return o !== f && o !== g && !(o && (TK.peace(g, o) || TK.peace(f, o))); }).map(id => [id, dist(id)]).sort((a, b) => a[1] - b[1] || S().X[b[0]].city - S().X[a[0]].city).slice(0, 30).map(q => q[0]); };
  /* 仲介停戰（v5）：國力比對方強、信用夠的盟友；成交扣信用 */
  NG.medCands = (f, g) => { const c = (D().N.nego || {}).med || { cr: 40 }, Pg = TK.facPower(g); return Object.keys(S().F).filter(q => q !== f && q !== g && S().F[q].alive && TK.allied(f, q) && TK.cred(q, f) >= c.cr && TK.facPower(q) > Pg); };
  /* 打輸的一方求和：g 的國力不到 f 的一半、正在談停戰 */
  const beaten = (g, f, pact) => pact === 'truce' && TK.facPower(g) < TK.facPower(f) * 0.5;
  /* 對方（g）肯割給 f 的據點 */
  NG.takeSites = (g, f, pact) => { const all = TK.sitesOf(g); if (all.length < 2) return []; return NG.siteCands(g, f).filter(id => !S().X[id].city || (beaten(g, f, pact) && TK.citiesOf(g).length > 1)); };
  NG.takeItems = (g, f, pact) => [...new Set(S().F[g].items || [])].filter(n => (TK.itOf(n) || {}).r !== '神器' || beaten(g, f, pact));
  NG.wish = function (g, f) { if (!g || !S().F[g]) return 'gold'; const B = TK.budget(g), R = S().F[g].res, pe = D().FB[g].pers;
    if (B.f < 0 || (R.food || 0) < TK.reserve(g).food * 2) return 'food'; if (pe === 'war' && NG.siteCands(f, g).length) return 'site'; if ((pe === 'plot' || pe === 'calm') && S().F[f].items.length) return 'item'; return 'gold'; };

  /* ---------- 價值（金） ---------- */
  const siteV = id => { const x = id && S().X[id], c = CF(); return x ? (x.city ? c.site[1] : c.site[0] * (x.lv || 1)) : 0; }, itemV = n => CF().item[(TK.itOf(n) || {}).r] || 1500, warV = id => 1500 + (id && S().X[id] ? TK.power(TK.siteSide(id)) / 8 : 1000);
  NG.siteV = siteV; NG.itemV = itemV;
  const charm = p => (p.L && p.L.env ? TK.hs(p.L.env)[4] : 50);
  /* 我方給的一項，對方看值多少 */
  NG.val = function (m, p) { const c = CF(); let v = m.k === 'gold' ? m.v : m.k === 'food' ? m.v * 0.5 : m.k === 'tri' ? m.v * 3 : m.k === 'item' ? itemV(m.id) : m.k === 'site' ? siteV(m.id) : m.k === 'war' ? warV(m.id) : m.k === 'med' ? ((D().N.nego || {}).med || { pt: 100 }).pt * c.unit : m.k === 'lord' ? c.lord : 0;
    if (p.mode !== 'hire' && m.k === p.wish) v *= !m.fx ? c.wishK : m.v > m.fx ? (m.fx + (m.v - m.fx) * c.wishK) / m.v : 1; return Math.round(v); };
  /* 對方給的一項，對方看要換多少 */
  NG.cost = function (m, p) { const c = CF(), k = !m.fx ? c.takeK[m.k] || 1 : m.v > m.fx ? (m.fx + (m.v - m.fx) * (c.takeK[m.k] || 1)) / m.v : 1, ck = m.fx ? 1 : Math.max(0.8, Math.min(1.1, 1 - (charm(p) - 50) / 250));
    if (m.k === 'war') return Math.round(Math.max(300, -TK.DEAL.want(p.g, pf(), 'help', m.id)) * (m.fx ? 1 : ck));
    const v = m.k === 'gold' ? m.v : m.k === 'food' ? m.v * 0.5 : m.k === 'tri' ? m.v * 3 : m.k === 'item' ? itemV(m.id) : m.k === 'site' ? siteV(m.id) : 0; return Math.round(v * k * (m.k === 'item' || m.k === 'site' ? ck : 1)); };
  /* 約定本身：對方有多想要（正）／要多少好處才肯（負） */
  NG.base = function (p) { const c = CF(), me = pf(), g = p.g, ch = p.L.env ? (charm(p) - 50) / 2 * c.unit : 0, k = p.pact;
    if (p.mode === 'hire') return Math.round((TK.visitRate(me, p.L.env, p.t) * 140 - 100) * c.unit);   /* 成功率已含魅力 */
    if (p.mode === 'prop') { const keep = p.fix && p.fixG.every(q => p.give.some(m => m.k === q.k && m.id === q.id && (q.v === undefined || m.v >= q.v))); return Math.round((k === 'none' ? 0 : TK.DEAL.want(g, me, k)) + (keep ? p.fix : 0)); }   /* fix：對方原本要的都還在桌上，照它開的條件答應一定成 */
    if (k === 'none') return -Math.max(50, Math.min(600, Math.round(300 - (TK.rel(me, g).fr - 50) * 10)));
    if (k === 'sur') return Math.round((surRate(p) - 0.5) * 8000);
    if (k === 'truce') { const w = TK.DEAL.want(g, me, k); if (w > 0) { const q = Math.max(0, Math.min(1, (1 - TK.facPower(g) / Math.max(1, TK.facPower(me))) / 0.5)); return Math.round(w * q - TK.truceCost(g) * 0.8 * (1 - q) + ch); } }   /* 對方打輸才肯付代價求和：國力差一半以上付足，差不多時還是我方要付停戰費 */
    const b = -TK.DEAL.need(me, g, k, p.L.env) + ch; return Math.round(k === 'truce' ? b : Math.min(k === 'ally' ? 1000 : 600, b)); };
  const surRate = p => TK.dipRate(pf(), p.g, 'sur', p.L.env);
  NG.score = p => NG.base(p) + p.give.reduce((a, m) => a + NG.val(m, p), 0) - p.take.reduce((a, m) => a + NG.cost(m, p), 0);
  /* 對方意願條：給的／要的 */
  NG.will = p => { const b = NG.base(p), A = p.give.reduce((a, m) => a + NG.val(m, p), 0) + Math.max(0, b), B = p.take.reduce((a, m) => a + NG.cost(m, p), 0) + Math.max(0, -b); return B <= 0 ? 1 : Math.max(0, Math.min(1, A / B)); };
  const lackGold = p => u100(-NG.score(p) / (p.wish === 'gold' && p.mode !== 'hire' ? CF().wishK : 1));   /* 還差多少金 */
  NG.loy = p => Math.round(55 + Math.max(0, Math.min(30, NG.score(p) / CF().unit * 0.3)));

  /* ---------- 台詞 ---------- */
  const lordL = f => { const me = pf(), st = M().rsty(D().S[S().F[f && S().F[f].capId ? f : me].capId].r); return (D().FB[me].lead || '') + (st === 'jp' ? '殿' : '大人'); };   /* 對話裡稱呼我方勢力主：名字＋敬稱 */
  NG.lordL = lordL;
  const pts = p => 100 + NG.score(p) / CF().unit, band = v => v >= 200 ? 4 : v >= 150 ? 3 : v >= 100 ? 2 : v >= 70 ? 1 : 0;
  const line0 = v => v >= 200 ? '這樣的條件，求之不得。' : v >= 150 ? '很好，就這麼辦。' : v >= 100 ? '嗯，這樣的條件可以接受。' : v >= 70 ? '還差一點。' : '這樣的條件，恕難從命。';
  /* 對方的即時反應：依意願分 5 段；放進對方想要的、跟對方要地要名物時換成對應的話；內容改變才換句 */
  const line = p => { const v = pts(p), b = band(v), hire = p.mode === 'hire', wk = !hire && b >= 1 && p.give.some(m => m.k === p.wish) ? 'neg_w_' + p.wish : null, tk = !hire && b < 2 && p.take.length ? ['site', 'item', 'war'].find(k => p.take.some(m => m.k === k)) : null, lk = hire && p.give.some(m => m.k === 'lord') ? 'hneg_lord' : null, key = b + p.pact + '|' + p.give.concat(['/'], p.take).map(m => m === '/' ? m : m.k + (m.id || m.v || '')).join(',');
    if (p._lk === key) return p._lt; const sd = (p._ls = (p._ls || 0) + 1) * 7 + b, alt = tk ? ['neg_t_' + tk] : (wk || lk) && sd % 3 === 0 ? [wk || lk] : [], t = TK.CL && TK.CL.dline ? TK.CL.dline(alt.concat([(hire ? 'hneg_' : 'neg_') + b]), p.g || pf(), sd, lordL(p.g)) : '';
    p._lk = key; p._lt = t || line0(v); return p._lt; };

  /* ---------- 開啟 ---------- */
  const lordOf = f => D().FB[f].lead, bestEnv = f => TK.heroesOf(f).filter(n => !H(n).arm && !H(n).busy && !H(n).cap).sort((a, b) => TK.isLord(a) - TK.isLord(b) || TK.hs(b)[4] - TK.hs(a)[4])[0];   /* 有別人就不派勢力主當使者 */
  NG.open = function (mode, o) { const me = pf(), p = Object.assign({ k: 'nego', mode, pact: 'none', give: [], take: [], back: U.V.pnl }, o);
    if (mode === 'dip') { p.L = { n: o.env, env: o.env }; p.R = { n: lordOf(o.g) }; p.wish = NG.wish(o.g, me);
      const a = o.act; p.pact = PN[a] && a !== 'none' ? a : a !== 'help' && NG.pactOk(p, 'truce') === true ? 'truce' : 'none'; if (a === 'help' && o.arg) p.take.push({ k: 'war', id: o.arg }); }   /* 舊存檔已經出發的使者：原本要談的先選好 */
    else if (mode === 'prop') { const q = (S().prop || [])[0]; p.q = q; p.g = q.f; p.act = q.act; p.arg = q.tgt; p.L = { n: lordOf(me) }; p.R = { n: bestEnv(q.f) || lordOf(q.f) }; p.wish = NG.wish(q.f, me); p.pact = PN[q.act] ? q.act : 'none';
      const d = q.deal || TK.DEAL.empty(); for (const k of ['gold', 'food']) { if (d.ask && d.ask[k]) p.give.push({ k, v: d.ask[k], fx: d.ask[k] }); if (d.give && d.give[k]) p.take.push({ k, v: d.give[k], fx: d.give[k] }); }
      if (d.askSite) p.give.push({ k: 'site', id: d.askSite, fx: 1 }); if (d.askItem) p.give.push({ k: 'item', id: d.askItem, fx: 1 }); if (d.tri) p.take.push({ k: 'tri', v: d.tri, fx: d.tri }); if (d.site) p.take.push({ k: 'site', id: d.site, fx: 1 }); if (d.item) p.take.push({ k: 'item', id: d.item, fx: 1 }); if (q.act === 'help') p.give.push({ k: 'war', id: q.tgt, fx: 1 });
      p.fixG = p.give.map(m => Object.assign({}, m)); p.fixT = p.take.map(m => Object.assign({}, m)); p.fix = Math.max(0, -NG.score(p)); }
    else if (mode === 'hire') { p.L = { n: o.env, env: o.env }; p.R = { n: o.t }; p.act = 'hire'; }
    U.V.pnl = p; };

  /* ---------- 約定、每一項能不能放 ---------- */
  NG.pactOk = function (p, k) { const me = pf(), g = p.g; if (p.mode === 'prop') return k === p.pact ? true : '這次談的是' + PN[p.pact]; if (k === 'none') return true; return TK.dipOk(me, g, k); };
  NG.setPact = function (p, k) { const ok = NG.pactOk(p, k); if (ok !== true) return ok; p.pact = k; const keep = L => L.filter(m => !(m.k === 'tri' && k !== 'ally') && !(m.k === 'med' && k !== 'truce')); p.give = keep(p.give); p.take = k === 'sur' ? [] : keep(p.take).filter(m => m.k === 'site' ? NG.takeSites(p.g, pf(), k).includes(m.id) : m.k === 'item' ? NG.takeItems(p.g, pf(), k).includes(m.id) : true); return true; };
  const KIND = { give: ['gold', 'food', 'tri', 'war', 'med', 'item', 'site'], take: ['gold', 'food', 'tri', 'war', 'item', 'site'], hire: ['gold', 'lord', 'item'] };
  /* side＝give｜take；回傳 true 或不能放的原因 */
  NG.why = function (p, side, k) { const me = pf(), g = p.g, A = S().F[side === 'give' ? me : g], L = p[side], tk = side === 'take';
    if (L.length >= MAX) return '最多 3 項'; if (k !== 'item' && L.some(m => m.k === k)) return '已經放上去了'; if (tk && p.pact === 'sur') return '歸順就全部歸我方';
    if (!tk && p.take.some(m => m.k === k && (k === 'gold' || k === 'food' || k === 'tri'))) return '已經跟對方要了'; if (tk && p.give.some(m => m.k === k && (k === 'gold' || k === 'food' || k === 'tri'))) return '我方已經要給了';
    if (k === 'gold' || k === 'food') return NG.cap(p, side, k) >= (k === 'gold' ? 100 : 200) ? true : tk ? '對方拿不出來' : KN[k] + '不足';
    if (k === 'tri') return p.pact === 'ally' ? true : '要結盟才能進貢'; if (k === 'lord') return true;
    if (k === 'item') { const Q = tk ? NG.takeItems(g, me, p.pact) : A.items || []; return Q.length ? true : tk ? ((A.items || []).length ? '神器只有打輸求和才肯給' : '對方沒有名物') : '沒有名物'; }
    if (k === 'site') { if (!tk) return NG.siteCands(me, g).length ? true : '沒有跟對方相鄰的據點'; const T = TK.rel(me, g).lsT; if (T !== undefined && S().t - T < 36) return '今年已經割過一塊地'; return NG.takeSites(g, me, p.pact).length ? true : '沒有跟我方相鄰、肯割讓的據點'; }
    if (k === 'med') return p.pact !== 'truce' ? '談停戰才需要' : NG.medCands(me, g).length ? true : '沒有比對方強、又信得過我們的盟友';
    if (k === 'war') { if (!tk) return NG.promCands(me, g).length ? true : '附近沒有對方的敵人'; if (!TK.allied(me, g)) return '要先同盟'; const h = TK.rel(me, g).hc; return h > S().t ? '盟友還在整軍（' + TK.dLeft(h) + ' 日後）' : NG.helpCands(me, g).length ? true : '沒有可以攻打的目標'; }
    return true; };
  /* 最多能放多少 */
  NG.cap = function (p, side, k) { const R = S().F[side === 'give' ? pf() : p.g].res, c = CF(); if (k === 'tri') return side === 'give' ? 5000 : Math.max(200, r100((R.gold || 0) * 0.15)); return side === 'give' ? r100(R[k] || 0) : r100((R[k] || 0) * c.takeMax); };
  const STEP = (k, v) => k === 'tri' ? (v < 2000 ? 200 : 500) : k === 'gold' ? (v < 5000 ? 500 : v < 20000 ? 1000 : 5000) : (v < 10000 ? 1000 : v < 40000 ? 2000 : 10000);
  NG.add = function (p, side, k, id) { const w = NG.why(p, side, k); if (w !== true) return w; if (id && p[side].some(m => m.id === id)) return '已經放上去了'; const m = { k }; if (k === 'gold' || k === 'food' || k === 'tri') m.v = Math.min(NG.cap(p, side, k), k === 'gold' ? 1000 : k === 'food' ? 2000 : 200); else if (k !== 'lord') m.id = id; const o = (p[side === 'give' ? 'fixG' : 'fixT'] || []).find(q => q.k === k && q.id === m.id); if (o) m.fx = o.fx; p[side].push(m); return true; };   /* 拿掉再放回電腦原本開的那一項：照原價 */
  NG.bump = function (p, side, m, d) { const st = STEP(m.k, d < 0 ? m.v - 1 : m.v), lo = m.k === 'tri' ? 200 : 100; m.v = Math.max(lo, Math.min(NG.cap(p, side, m.k), d > 0 ? Math.floor(m.v / st) * st + st : Math.ceil(m.v / st) * st - st)); };
  /* 問對方條件：把最少要的放到「我方給」（先放對方想要的那一種，再補金、糧） */
  NG.ask = function (p) { let lack = -NG.score(p); if (lack <= 0) return '這樣就可以了'; const me = pf(), F = S().F[me], c = CF(), tryAmt = k => { lack = -NG.score(p); if (lack <= 0) return; let m = p.give.find(q => q.k === k); if (!m) { if (NG.why(p, 'give', k) !== true) return; m = { k, v: 0 }; p.give.push(m); } const one = NG.val({ k, v: 1000 }, p) / 1000; m.v = Math.min(NG.cap(p, 'give', k), u100(m.v + lack / one)); if (!m.v) p.give.splice(p.give.indexOf(m), 1); };
    if (p.mode !== 'hire') { if (p.wish === 'item' && NG.why(p, 'give', 'item') === true) { const L = F.items.filter(n => !p.give.some(m => m.id === n)).map(n => [n, NG.val({ k: 'item', id: n }, p)]).sort((a, b) => a[1] - b[1]), b = L.find(q => q[1] >= lack * 0.7 && q[1] <= lack * 2); if (b) p.give.push({ k: 'item', id: b[0] }); }
      if (p.wish === 'site' && !p.give.some(m => m.k === 'site') && NG.why(p, 'give', 'site') === true) { const L = NG.siteCands(me, p.g).filter(id => !S().X[id].city).map(id => [id, NG.val({ k: 'site', id }, p)]).sort((a, b) => a[1] - b[1]), b = L.find(q => q[1] >= lack * 0.7 && q[1] <= lack * 1.6); if (b) p.give.push({ k: 'site', id: b[0] }); }
      if (p.wish === 'food') tryAmt('food'); }
    tryAmt('gold'); if (p.mode !== 'hire') tryAmt('food'); return NG.score(p) >= 0 ? true : '我方現在拿不出對方要的'; };

  /* ---------- 決定 ---------- */
  const canPay = p => { const s = S(), me = pf(), R = s.F[me].res, G2 = p.g && s.F[p.g]; for (const m of p.give) { if ((m.k === 'gold' || m.k === 'food') && (R[m.k] || 0) < m.v) return KN[m.k] + '不足'; if (m.k === 'item' && !s.F[me].items.includes(m.id)) return '「' + m.id + '」已經不在手上'; if (m.k === 'site' && s.X[m.id].o !== me) return M().siteName(m.id) + ' 已經不在手上'; }
    for (const m of p.take) { if ((m.k === 'gold' || m.k === 'food') && (G2.res[m.k] || 0) < m.v) return '對方付不出約定的' + KN[m.k]; if (m.k === 'item' && !G2.items.includes(m.id)) return '對方已經沒有「' + m.id + '」'; if (m.k === 'site' && s.X[m.id].o !== p.g) return M().siteName(m.id) + ' 已經不是對方的'; } return true; };
  NG.commit = function (p) { const me = pf(), s = S(), F = s.F[me], g = p.g, sc = NG.score(p), yes = sc >= 0, ok = canPay(p), DL = TK.DEAL; if (ok !== true) return ok; const r = g && TK.rel(me, g);
    if (p.mode === 'prop' && (s.prop || []).indexOf(p.q) < 0) return '提議已過期';
    if (p.mode !== 'prop') { const e = H(p.L.env); if (!e || (e.busy && !p.trip) || e.arm) return '使者正在忙'; if (F.cmd <= 0) return '命令不足'; F.cmd--; e.busy = 1; if (TK.gainXp) TK.gainXp(p.L.env, (TK.D.N.hero && TK.D.N.hero.xpWork) || 0); }
    if (p.mode === 'hire') { const h = H(p.t), loy = NG.loy(p); h.tried = s.t; if (!yes) { if (TK.wildFail) TK.wildFail(me, p.t); return false; } for (const m of p.give) { if (m.k === 'gold') F.res.gold -= m.v; else if (m.k === 'item') { F.items.splice(F.items.indexOf(m.id), 1); h.it.push(m.id); } }
      h.f = me; if (TK.joinAt) TK.joinAt(me, p.t); h.loy = loy; h.low = 0; if (p.give.some(m => m.k === 'lord')) h.wantLord = 1; TK.hBump(); return true; }
    if (!yes) { if (p.mode === 'prop') s.prop.splice(s.prop.indexOf(p.q), 1); else r.ngT = s.t + 3; r.fr = Math.max(0, r.fr - (p.mode === 'prop' ? 3 : 2)); return false; }
    { const w = p.take.find(m => m.k === 'war'); if (w) { r.hc = s.t + 12; if (!TK.aiAttack(g, w.id, me)) { r.hc = s.t; return '盟友派不出兵'; } } }   /* 先確認盟友真的出得了兵，才交付 */
    if (p.mode === 'prop') { s.prop.splice(s.prop.indexOf(p.q), 1); TK.credAdd(me, g, 4); }
    DL.xfer(me, p.pact === 'sur' ? null : g, p.give); DL.xfer(g, me, p.take); if (p.take.some(m => m.k === 'site')) r.lsT = s.t;
    for (const m of p.give) if (m.k === 'war') (s.PM = s.PM || []).push({ f: g, tgt: m.id, until: s.t + 12 }); else if (m.k === 'med') TK.credAdd(me, m.id, -((D().N.nego || {}).med || { cr: 40 }).cr);
    r.fr = Math.min(100, r.fr + Math.min(10, Math.floor(sc / 500)) + (p.pact === 'ally' ? 5 : 0));
    if (p.pact === 'ally') { r.al = s.t + 108; r.tr = 0; } else if (p.pact === 'truce') r.tr = s.t + 36; else if (p.pact === 'trade') r.pt = 1; else if (p.pact === 'sur') TK.annex(me, g); return true; };
  /* 割讓來的據點守不守得到：跟我方相連的據點數、旁邊有沒有敵人 */
  NG.siteTag = function (id) { const s = S(), me = pf(), r = D().S[id].r, R2 = new Set([r].concat(D().R[r].adj || [])), own = Object.keys(s.X).filter(q => q !== id && s.X[q].o === me && R2.has(D().S[q].r)).length, foe = new Set(Object.keys(s.X).filter(q => q !== id && s.X[q].o && s.X[q].o !== me && R2.has(D().S[q].r) && !(TK.peace && TK.peace(me, s.X[q].o))).map(q => s.X[q].o)).size; return (own ? '相連' : '孤立') + (foe ? '・鄰敵 ' + foe + ' 家' : ''); };

  /* 決定：成交或破局，接結果對話 */
  function decide(p) { const me = pf(), v0 = pts(p), fr = p.g ? TK.rel(me, p.g).fr : 50, r = NG.commit(p); if (r !== true && r !== false) { X.toast(r); return; }   /* 結果做成對話場景 */
    const got = r === true && p.take.filter(m => m.k === 'site' && S().X[m.id] && S().X[m.id].o === me && !TK.teams(S().X[m.id].tr))[0], from = got && TK.linked(me, got.id).filter(q => TK.teams(S().X[q].tr) > 10).sort((a, b) => TK.teams(S().X[b].tr) - TK.teams(S().X[a].tr))[0];   /* 新領地沒有駐軍：簽完就問 */
    const ok = r === true, back = got ? { k: 'confirm', t: M().siteName(got.id) + '　駐軍 0 隊', sub: NG.siteTag(got.id) + (from ? '' : '，沒有相連的據點可以調兵'), yes: from ? '派兵接管' : '知道了', f: () => { U.V.pnl = from ? { k: 'v2xfer', id: got.id, tab: 'in' } : null; }, back: null } : p.mode === 'prop' ? null : p.back, sc = TK.CL && TK.CL.scene;
    /* 結果對話：開場（依友好／野心）→ 我方來意 → 對方答覆（大成功、差一點各有台詞）→ 我方收尾 */
    const big = ok && v0 >= 200, near = !ok && v0 >= 70, am = p.mode === 'hire' && H(p.t) ? H(p.t).amb || 50 : 50, act = p.mode === 'hire' ? 'hire' : p.pact !== 'none' ? p.pact : p.take.some(m => m.k === 'war') ? 'help' : 'deal', an = act === 'help' ? '請求出兵' : act === 'deal' ? '交換' : PT[p.pact];
    const rk = b => ok ? (big ? [b + '_ok3', b + '_ok'] : [b + '_ok']) : (near ? [b + '_ng_near', b + '_ng'] : [b + '_ng']);
    const done = sc && (p.mode === 'hire' ? sc({ f: me, L: p.L.n, R: p.R.n, v: { L: lordL(null) }, pre: [['R', am >= 70 ? ['hire_gr_hi', 'hire_gr'] : am <= 40 ? ['hire_gr_lo', 'hire_gr'] : 'hire_gr'], ['L', 'hire_env']], k: rk('hire'), post: [['L', ok ? 'hire_thx' : 'hire_bye']], back })
      : p.mode === 'prop' ? sc({ f: p.g, L: p.L.n, R: p.R.n, v: { A: an, L: lordL(p.g) }, pre: [['L', ok ? 'prop_yes' : 'prop_no']], k: ok ? 'prop_ok' : 'prop_ng', back })
      : sc({ f: me, L: p.L.n, R: p.R.n, pre: [['R', fr >= 60 ? 'greet_hi' : fr <= 30 ? 'greet_lo' : 'greet_mid'], ['L', act === 'deal' ? ['env_deal', 'env'] : 'env']], v: { A: an, L: lordL(p.g) }, k: rk(act), post: [['L', ok ? 'env_thx' : 'env_bye']], back }));
    if (!done) { X.toast(ok ? (p.mode === 'hire' ? p.t + ' 加入了' : fname(p.g) + '：' + an + '談成了') : (p.mode === 'hire' ? p.t : fname(p.g)) + ' 拒絕了'); U.V.pnl = back; } }

  /* ---------- 畫面：兩側大像對坐、中間卷軸卡、下方墨條是對方的話 ---------- */
  U.ext.nego = function (p) { const CARD = TK.CARD, U2 = TK.U2; if (!(CARD && CARD.pickBox && U2)) return;
    const c = ctx(), W = G.LW, Hh = G.LH, L = G.SAFE.l, Rr = G.SAFE.r, me = pf(), INK = '#2a1c12', SUB = '#6b5640', NAVY = '#1f2f5a', RED = '#a8321f', OK = '#2e7d32', fitS = CARD.fitS, F = (t, x, y, z, col, al, f) => G.txt(t, x, y, z, col, al || 'left', f || G.FONT_S, 900), hire = p.mode === 'hire'; if (X.reg()) U.V.pnlBox = { x: 0, y: 0, w: W, h: Hh };
    if ((p.mode === 'prop' && !(S().prop || []).includes(p.q)) || (p.g && (!S().F[p.g] || !S().F[p.g].alive))) { U.V.pnl = null; return; }
    const st = M().rsty(D().S[S().F[p.g || me].capId || S().F[me].capId].r), bg = M().img('dlg_hall_' + (['no', 'go', 'gr', 'cn'].includes(st) ? st : 'jp'), 'scene');
    c.fillStyle = '#120d08'; c.fillRect(0, 0, W, Hh); if (bg && bg.complete && bg.naturalWidth) { const k = Math.max(W / bg.naturalWidth, Hh / bg.naturalHeight); c.drawImage(bg, (W - bg.naturalWidth * k) / 2, (Hh - bg.naturalHeight * k) / 2, bg.naturalWidth * k, bg.naturalHeight * k); } c.fillStyle = 'rgba(10,6,3,.22)'; c.fillRect(0, 0, W, Hh);
    X.push({ x: 0, y: 0, w: W, h: Hh, t: '_bg', f: () => {} });
    const sco = NG.score(p), yes = sco >= 0, aw = W - L - Rr, cw = hire ? Math.max(328, Math.min(400, aw * 0.43)) : Math.max(430, Math.min(560, aw * 0.575)), cx = L + (aw - cw) / 2, cy = 32, sh = 48, ch = Math.min(420, Hh - sh - cy), mx = cx + cw / 2, ix = cx + 22, iw = cw - 44, vw = cx - L;
    /* 兩側大像：頭露在卡片外側；名字在頭上（窄畫面寫在下方墨條） */
    if (TK.CL.bustFit) { const hb = n => D().HB[n] && D().HB[n].bu, yb = Hh - sh + 6, mxS = yb - 62, ov = hire ? 0 : 26, nmT = (n, q) => { const [t, z] = fitS(n, vw - 34, 15, 10); c.font = `900 ${z * G.FS()}px ${G.FONT_S}`; const w = c.measureText(t).width + 66, x = Math.max(L + w / 2 - 14, Math.min(W - Rr - w / 2 + 14, q.x)), y = Math.max(50, q.y - 14); if (!U2.draw('u2_ink_strip', x - w / 2, y - 16, w, 32)) { c.fillStyle = 'rgba(12,9,7,.8)'; c.fillRect(x - w / 2 + 14, y - 13, w - 28, 26); } F(t, x, y + 0.5, z, '#f6ecd6', 'center'); };
      const qL = TK.CL.bustFit(hb(p.L.n), p.L.n, L * 0.4 - ov, cx - 2 + ov, yb, mxS, false), qR = TK.CL.bustFit(hb(p.R.n), p.R.n, cx + cw + 2 - ov, W - Rr * 0.4 + ov, yb, mxS, true); if (vw >= 96) { nmT(p.L.n, qL); nmT(p.R.n, qR); } }
    /* 上方墨條：我方　會談　對方 */
    { const t = hire ? fname(me) + '　訪才　' + p.t : fname(me) + '　會談　' + fname(p.g); c.font = `900 ${16 * G.FS()}px ${G.FONT_S}`; const w = c.measureText(t).width + 130; if (!U2.draw('u2_ink_strip', mx - w / 2, -5, w, 42)) { c.fillStyle = 'rgba(12,9,7,.8)'; c.fillRect(mx - w / 2, 0, w, 32); } F(t, mx, 15.5, 16, '#f3e8d2', 'center'); }
    /* 下方墨條：對方的話 */
    { const y = Hh - sh, g = c.createLinearGradient(0, y - 14, 0, Hh); g.addColorStop(0, 'rgba(12,9,7,0)'); g.addColorStop(0.35, 'rgba(12,9,7,.75)'); g.addColorStop(1, 'rgba(12,9,7,.92)'); c.fillStyle = g; c.fillRect(0, y - 14, W, sh + 14); U2.draw('u2_ink_talk', L - 60, y - 4, W - L + 120, sh + 8);
      const lab = p.R.n, w0 = aw - 60; c.font = `900 ${15 * G.FS()}px ${G.FONT_S}`; const [t, z] = fitS('「' + line(p) + '」', w0 - 110, 16, 11); c.font = `900 ${z * G.FS()}px ${G.FONT_S}`; const tw = c.measureText(t).width; c.font = `900 ${13 * G.FS()}px ${G.FONT_S}`; const lw = c.measureText(lab).width, x0 = L + (aw - tw - lw - 14) / 2; F(lab, x0, y + sh / 2 + 2, 13, '#e8c25a'); F(t, x0 + lw + 14, y + sh / 2 + 2, z, '#f3e8d2'); }
    if (!U2.draw('u2_card_talk', cx, cy, cw, ch)) K.washi(cx, cy, cw, ch); let y = cy + 25;
    if (p.pk) X.setReg(false);   /* 清單開著：卡片先不能按 */ const live = X.reg();
    /* 第一行：關係、對方想要什麼 */
    if (hire) F('野心 ' + (H(p.t).amb || 50), mx, y, 13, SUB, 'center');
    else { const [a, z] = fitS(TK.relOf(me, p.g).n + '　友好 ' + TK.rel(me, p.g).fr + '　信用 ' + TK.cred(me, p.g), iw * 0.6, 13, 10); F(a, ix + 20, y, z, SUB); F('對方想要　' + (WN[p.wish] || '金錢'), ix + iw - 20, y, 13, NAVY, 'right'); }
    y += 15;
    /* 約定 */
    if (!hire) { const T = ['none', 'truce', 'ally', 'trade'].concat(p.pact === 'sur' || (p.mode === 'dip' && TK.surOk(me, p.g)) ? ['sur'] : []), g = 6, tw = (iw - g * (T.length - 1)) / T.length; T.forEach((k, i) => { const on = p.pact === k, ok = NG.pactOk(p, k), x = ix + i * (tw + g); c.fillStyle = on ? 'rgba(31,47,90,.94)' : ok === true ? 'rgba(255,255,255,.5)' : 'rgba(255,255,255,.2)'; G.rr(x, y, tw, 30, 5); c.fill(); c.strokeStyle = on ? '#c9a45c' : 'rgba(133,79,11,' + (ok === true ? '.5' : '.25') + ')'; c.lineWidth = 1; G.rr(x + .5, y + .5, tw - 1, 29, 5); c.stroke(); F(PN[k], x + tw / 2, y + 15.5, 14, on ? '#f6ecd6' : ok === true ? INK : 'rgba(90,70,50,.42)', 'center'); X.push({ x, y: y - 2, w: tw, h: 34, t: 'pact_' + k, b: 1, wide: 1, f: () => { const r = NG.setPact(p, k); if (r !== true) X.toast(r); } }); }); y += 38; } else y += 4;
    /* 桌上：我方給、對方給 */
    const by = cy + ch - 45, gy = by - 25, sides = hire ? ['give'] : ['give', 'take'], gw = (iw - 12 * (sides.length - 1)) / sides.length, hh = gy - 14 - y, rh = Math.max(28, Math.min(44, (hh - 24) / MAX)), top = y;
    sides.forEach((sd, k) => { const x = ix + k * (gw + 12), tk = sd === 'take', col = tk ? OK : RED, LL = p[sd]; c.fillStyle = 'rgba(255,250,236,.55)'; G.rr(x, top, gw, hh, 6); c.fill(); c.strokeStyle = tk ? 'rgba(46,125,50,.5)' : 'rgba(168,50,31,.5)'; c.lineWidth = 1; G.rr(x + .5, top + .5, gw - 1, hh - 1, 6); c.stroke(); F(tk ? '對方給' : '我方給', x + gw / 2, top + 13, 14, col, 'center');
      if (tk && p.pact === 'sur') { F('領地、部隊、名物', x + gw / 2, top + hh / 2 - 6, 14, INK, 'center'); F('全部歸我方', x + gw / 2, top + hh / 2 + 16, 14, INK, 'center'); return; }
      for (let i = 0; i < MAX; i++) { const yy = top + 23 + i * rh, m = LL[i], my = yy + rh / 2; if (i <= LL.length) U2.draw('u2_row', x + 5, yy + 2, gw - 10, rh - 4);
        if (m) { const xb = x + gw - 27; F(m.k === 'site' && S().X[m.id].city ? '城' : KN[m.k].length > 2 ? (m.k === 'tri' ? '進貢' : m.k === 'med' ? '仲介' : '城主') : KN[m.k], x + 13, my + .5, 14, INK); const lx = x + 13 + 14 * G.FS() * 2 + 6;
          if (m.v !== undefined) { const d = 26, a = lx, b = xb - 4 - d, lo = m.v <= (m.k === 'tri' ? 200 : 100), hi = m.v >= NG.cap(p, sd, m.k); CARD.rbtn(a, my - d / 2, d, '－', () => NG.bump(p, sd, m, -1), lo, 0); CARD.rbtn(b, my - d / 2, d, '＋', () => { if (hi) X.toast(tk ? '對方最多拿得出這些' : KN[m.k] + '不足'); else NG.bump(p, sd, m, 1); }, false, 1); const [t, z] = fitS((m.k === 'tri' ? '每年 ' : '') + num(m.v), b - a - d - 6, 15, 9); F(t, (a + d + b) / 2, my + .5, z, NAVY, 'center', G.FONT); }
          else { const t0 = m.k === 'item' ? m.id : m.k === 'lord' ? '交一座城給他' : m.k === 'med' ? fname(m.id) : (m.k === 'war' ? '攻打 ' : '') + M().siteName(m.id), [t, z] = fitS(t0, xb - 8 - lx, 14, 9); F(t, (lx + xb - 6) / 2, my + .5, z, NAVY, 'center'); }
          if (!U2.draw('u2_btn_close', xb, my - 10, 20, 20)) { c.fillStyle = '#2a3a6a'; c.beginPath(); c.arc(xb + 10, my, 9, 0, 7); c.fill(); } F('×', xb + 10, my + .5, 12, '#f6ecd6', 'center'); X.push({ x: xb - 4, y: yy + 1, w: 30, h: rh - 2, t: 'del_' + sd + '_' + m.k, b: 1, f: () => { LL.splice(LL.indexOf(m), 1); } }); }
        else if (i === LL.length) { F('＋ 加一項', x + gw / 2, my + .5, 13, SUB, 'center'); X.push({ x: x + 5, y: yy + 1, w: gw - 10, h: rh - 2, t: 'add_' + sd, b: 1, wide: 1, f: () => { p.pk = sd; U.V.sc = 0; } }); } } });
    /* 對方意願 */
    { const w = NG.will(p), t = yes ? (hire ? '願意加入　忠誠 ' + NG.loy(p) : '願意答應') : '還差　金 ' + num(lackGold(p)); F(hire ? '意願' : '對方意願', ix + 2, gy, 14, INK); c.font = `900 ${14 * G.FS()}px ${G.FONT_S}`; const x1 = ix + 2 + c.measureText(hire ? '意願' : '對方意願').width + 10, tw = c.measureText(t).width, bw = iw - 4 - (x1 - ix) - tw - 12, bh = 10; F(t, ix + iw - 2, gy, 14, yes ? OK : RED, 'right');
      if (!U2.draw('u2_bar_bg', x1, gy - bh / 2, bw, bh)) { c.fillStyle = 'rgba(60,40,20,.2)'; G.rr(x1, gy - bh / 2, bw, bh, bh / 2); c.fill(); } if (w > 0.02) { c.save(); c.beginPath(); c.rect(x1, gy - bh / 2, bw * (yes ? 1 : Math.min(0.97, w)), bh); c.clip(); c.fillStyle = yes ? '#3f8a45' : '#b8523c'; G.rr(x1 + 1, gy - bh / 2 + 1, bw - 2, bh - 2, bh / 2 - 1); c.fill(); c.restore(); } }
    /* 按鈕 */
    { const g = 8, bw = (iw - g * 2) / 3; CARD.btn(ix, by, bw, 34, p.trip ? '告辭' : '返回', () => { U.V.pnl = p.mode === 'prop' ? { k: 'prop' } : p.back; }, { fs: 15 }); CARD.btn(ix + bw + g, by, bw, 34, hire ? '問他條件' : '問對方條件', () => { const r = NG.ask(p); if (r !== true) X.toast(r); }, { fs: 15, off: yes, why: '這樣就可以了' }); CARD.btn(ix + (bw + g) * 2, by, bw, 34, p.mode === 'prop' ? '答覆' : hire ? '相邀' : '提議', () => decide(p), { main: 1, fs: 15 }); }
    /* 換使者 */
    const E = p.mode === 'prop' || p.trip ? [] : TK.heroesOf(me).filter(n => !H(n).arm && !H(n).busy && !H(n).cap).sort((a, b) => TK.hs(b)[4] - TK.hs(a)[4]); if (E.length > 1) CARD.btn(L + 6, Hh - sh - 38, Math.min(118, vw - 6), 32, '換使者', () => { p.pk = 'h'; U.V.sc = 0; }, { fs: 14 });
    X.setReg(live);
    if (p.pk) { X.setReg(true); const right = p.pk.indexOf('take') === 0, w = Math.min(aw - 20, Math.max(320, Math.min(420, aw * 0.46))), bx = right ? cx + cw - w + 14 : cx - 14, q = p.pk === 'h' ? (E.length ? CARD.heroPk(p, '選擇使者', E, p.L.env, [{ t: '魅力', w: 50 }, { t: '智力', w: 50 }], n => [String(TK.hs(n)[4]), String(TK.hs(n)[2])], n => { p.L = { n, env: n }; p.pk = null; }) : null) : pickQ(p); if (q) CARD.pickBox(q, bx, 30, w, Hh - 38); else p.pk = null; } };
  /* 加一項的清單：先列金錢、糧草、進貢、出兵，再列每一件名物、每一處據點；右邊寫值多少 */
  function pickQ(p) { const CARD = TK.CARD, me = pf(), g = p.g, [sd, sub] = p.pk.split(':'), tk = sd === 'take', hire = p.mode === 'hire', R = S().F[tk ? g : me].res, NO = '#9a8a78', price = m => num(tk ? NG.cost(m, p) : NG.val(m, p)), put = (k, id) => { const r = NG.add(p, sd, k, id); if (r !== true) X.toast(r); else p.pk = null; }, rows = [];
    const T = tk ? '跟對方要什麼' : hire ? '答應給他什麼' : '我方給什麼', col = tk ? '要多少金' : '值多少金';
    if (sub === 'war') { const Q = (tk ? NG.helpCands : NG.promCands)(me, g); return { p, k: p.pk, t: tk ? '請對方攻打哪裡' : '答應攻打哪裡', head: '目標', cols: [{ t: '守軍', w: 60 }, { t: col, w: 74 }], sel: null, onSel: id => put('war', id), rows: Q.map(id => ({ id, n: M().siteName(id), sub: (S().X[id].o ? fname(S().X[id].o) : '野怪') + (S().X[id].city ? '・城' : ''), ict: S().X[id].city ? '城' : '據', v: [TK.teams(S().X[id].tr) + ' 隊', price({ k: 'war', id })] })) }; }
    for (const k of hire ? KIND.hire : KIND[sd]) { const w = NG.why(p, sd, k); if (k === 'med' && w !== true && p.pact !== 'truce') continue;
      if (w !== true) { rows.push({ id: k, n: KN[k], sub: w, ict: { gold: '金', food: '糧', tri: '貢', war: '兵', med: '盟', item: '寶', site: '地', lord: '城' }[k], icc: NO, v: [['—', NO]] }); continue; }
      if (k === 'gold' || k === 'food') rows.push({ id: k, n: KN[k], sub: tk ? '對方最多拿得出 ' + num(NG.cap(p, sd, k)) : '持有 ' + num(R[k] || 0), ic: (x, y, s) => TK.KIT.icon('icon_' + k, x + s / 2, y + s / 2, s - 6), v: [['自訂', NAVY2]] });
      else if (k === 'tri') rows.push({ id: k, n: KN[k], sub: '同盟期間，每年正月', ict: '貢', v: [['自訂', NAVY2]] });
      else if (k === 'war') rows.push({ id: 'war', n: KN[k], sub: tk ? '四個月內出兵' : '四個月內要出兵', ict: '兵', v: [['選目標', NAVY2]] });
      else if (k === 'lord') rows.push({ id: k, n: KN[k], sub: '有空城就任命', ict: '城', v: [price({ k })] });
      else if (k === 'med') for (const id of NG.medCands(me, g)) rows.push({ id: 'med:' + id, n: '請' + fname(id) + '出面', sub: '信用 ' + TK.cred(id, me), ict: '盟', v: [price({ k, id })] });
      else if (k === 'item') for (const id of tk ? NG.takeItems(g, me, p.pact) : [...new Set(S().F[me].items)]) { if (p[sd].some(m => m.id === id)) continue; rows.push({ id: 'item:' + id, n: id, sub: (TK.itOf(id) || {}).r, ic: CARD.itIc ? (x, y, s) => CARD.itIc(id, x, y, s) : null, ict: '寶', v: [price({ k, id })] }); }
      else if (k === 'site') for (const id of tk ? NG.takeSites(g, me, p.pact) : NG.siteCands(me, g)) rows.push({ id: 'site:' + id, n: M().siteName(id), sub: (S().X[id].city ? '分城' : '據點 Lv' + (S().X[id].lv || 1)) + (tk ? '・' + NG.siteTag(id) : ''), ict: S().X[id].city ? '城' : '據', v: [price({ k, id })] }); }
    return { p, k: p.pk, t: T, head: '項目', cols: [{ t: col, w: 84 }], sel: null, rows, onSel: id => { const [k, q] = String(id).split(/:(.*)/); if (k === 'war' && NG.why(p, sd, 'war') === true) { p.pk = sd + ':war'; U.V.sc = 0; return; } put(k, q); } }; }
  const NAVY2 = '#1f2f5a';
})();
