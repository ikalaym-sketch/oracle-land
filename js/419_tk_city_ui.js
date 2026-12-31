/* ==========================================================================
 * 神諭之地 — 419_tk_city_ui.js
 * 版本    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 城內畫面與城內生活、探索、情報、動向
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *           3500　421_tk_city_life
 *           3510　422_tk_explore
 *           3520　423_tk_intel
 *           3620　434_tk_news
 *           3650　419_tk_city_ui
 * ========================================================================== */

/* ■ 421_tk_city_life
 * 說明    : 天下爭霸——城內生活。資料在 a/tk/city_life.json（ev 事件、res 居民台詞、hero 武將台詞、bu 來人半身像）。
 *           小事件：每回合每座我方城 20% 出一件（同城最多 2 件，3 回合沒處理就消失），存在 S.CE[城]＝[{ k, t0, tile, a, b }]；
 *             城內畫面在事件格上冒「！」氣泡，點了開對話演出；選項花資源或派武將判定（看能力，畫面只顯示 有把握／難說／勉強）；
 *             派去處理的武將本回合算已行動；結果寫進旬報。限時效果存在 x.buf[k]＝{ u 到第幾回合, v }（popStop、foodK、fest；403、419 讀）。
 *           居民：點行人頭上冒一句話，再點一次開對話；台詞依最近發生的事、城的狀態、身分×季節、傳聞（從遊戲狀態取，內容是真的）、文化挑。
 *           武將：點右側頭像開對話：建言（依城的狀況）、閒談（每回合第一次忠誠 +1～3）、私事（忠誠低抱怨、高表露心意；可觸發回鄉、私邸、結義事件）、指派（開發、任命城主）。
 *           對話畫面 U.ext.talk：背景＝側面內政圖，左＝我方武將、右＝來人（半身像朝右，右邊的水平翻轉），下方和紙框；點畫面往下。
 * 依賴    : 403（TK.log）、404、405、410（TK.rpAdd、TK.rpGain）、412（武將）、413（TK.UI.kit）、417（TK.rel）、419（城內畫面呼叫 CL.*）、420（TK.CG）
 */
G.MOD(3500, '421_tk_city_life', (function () {
  'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, U = TK.UI, K = TK.KIT, X = U.kit, P = K.P, CL = TK.CL = {};
  const S = () => TK.S, D = () => TK.D, pf = () => TK.S.pf, ctx = () => G.ctx, M = () => TK.MAP;
  let J = null; fetch('a/tk/city_life.json?v=' + G.VER).then(r => r.json()).then(j => { J = j; J.EB = {}; j.ev.forEach(e => { J.EB[e.k] = e; }); }).catch(() => {});
  const rnd = () => Math.random(), pick = a => (a && a.length ? a[Math.floor(rnd() * a.length)] : '');
  const cul = id => { const st = M().rsty(D().S[id].r); return st === 'jp' || st === 'cn' ? st : 'west'; };
  const CI = { jp: 0, cn: 1, west: 2 };
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v[k] !== undefined ? v[k] : m));
  const H = n => S().H[n], fname = f => (f && D().FB[f] ? D().FB[f].n : '');
  const BI = {}, bustImg = k => { if (!k) return null; let i = BI[k]; if (!i) { i = BI[k] = new Image(); i.src = 'a/bust/bust_' + k + '.webp?v=' + G.VER; } return i.complete && i.naturalWidth ? i : null; };
  const hBust = n => { const b = D().HB[n]; return b && b.bu ? b.bu : null; };
  const heroesAt = id => Object.keys(S().H).filter(n => { const h = H(n); return h.f === pf() && h.at === id && !h.cap && !h.dead; });
  const freeAt = id => heroesAt(id).filter(n => !H(n).busy && !H(n).arm);
  const lordOf = id => { const x = S().X[id]; return x.lord && H(x.lord) && H(x.lord).f === pf() ? x.lord : (D().FB[pf()] || {}).lead; };
  const bAt = (x, k) => (x.b || []).filter(b => b && b.k === k && b.t);
  CL.ready = () => !!J;

  /* ---------- 小事件：觸發條件、放在哪一格 ---------- */
  const N = () => D().N, fs = () => S().F[pf()];
  const wildNear = (id, kd) => { const r = D().S[id].r, near = new Set([r].concat(D().R[r].adj || [])); return Object.keys(S().H).filter(n => { const h = H(n); return !h.f && !h.cap && !h.dead && h.at && D().S[h.at] && near.has(D().S[h.at].r) && (D().HB[n] || {}).kd === (kd || 'h'); }); };   /* 浪人事件：同區＋相鄰區的在野武將，只挑人（heroes.json kd＝h；神 g、妖 y、獸 b、器魂 a 不當浪人） */
  const RON = { ronin: 1, rchal: 1, rtea: 1, rband: 1, rgrudge: 1, rblade: 1, rbroker: 1, kami: 'g', ykv: 'y' };   /* 值＝挑哪一類在野武將（預設人；神明降臨＝神、妖怪來訪＝妖） */
  const grudgeOf = id => { let best = null; for (const w of wildNear(id)) for (const n of heroesAt(id)) { if (TK.isLord(n)) continue; const v = TK.hrel ? TK.hrel(w, n) : 0; if (v <= -10 && (!best || v < best[2])) best = [w, n, v]; } return best; };
  const brokerOf = () => { for (const g of foes().slice(0, 3)) { const L = TK.heroesOf(g).filter(n => !TK.isLord(n) && (H(n).loy || 0) >= 30).sort((a, b) => TK.hs(b).reduce((q, v) => q + v, 0) - TK.hs(a).reduce((q, v) => q + v, 0)); if (L.length) return [g, L[0]]; } return null; };
  const foes = () => D().F.map(f => f.id).filter(g => g !== pf() && S().F[g] && S().F[g].alive).sort((a, b) => TK.rel(pf(), a).fr - TK.rel(pf(), b).fr);
  const warNear = () => Object.keys(S().R || {}).some(k => (S().R[k].war || -999) >= S().t - 9);
  const TRIG = {
    craft: x => !!x.q, canal: x => x.dev.agr < 500, shop: x => x.dev.com >= 300, harvest: x => TK.season() === 2 && x.dev.agr >= 400, well: () => TK.season() === 1,
    rats: x => bAt(x, 'souko').length && (fs().res.food || 0) >= 5000, scholar: x => bAt(x, 'kenkyu').length, master: x => bAt(x, 'kaji').length, seed: x => bAt(x, 'ta').length,
    tax: x => x.dev.sec < 60, bandit: x => x.dev.sec < 50, yokai: (x, id) => TK.CG.terOf(id) === 'yokai' || rnd() < 0.3, deserter: x => TK.teams(x.tr) >= 3,
    ronin: (x, id) => wildNear(id).length, rchal: (x, id) => wildNear(id).length && freeAt(id).length, rtea: (x, id) => wildNear(id).length && bAt(x, 'chaya').length, rband: (x, id) => wildNear(id).length && x.dev.sec < 85,
    rgrudge: (x, id) => !!grudgeOf(id), rblade: (x, id) => wildNear(id).length && (fs().res.gold || 0) >= 600, rbroker: (x, id) => wildNear(id).length && !!brokerOf(),
    kami: (x, id) => wildNear(id, 'g').length && bAt(x, 'jinja').length, ykv: (x, id) => wildNear(id, 'y').length, spy: () => foes().length && TK.rel(pf(), foes()[0]).fr < 40, fire: () => TK.season() === 3, lost: () => true, tale: () => true,
    quarrel: (x, id) => heroesAt(id).length >= 2, home: (x, id) => heroesAt(id).some(n => !TK.isLord(n) && H(n).loy < 70), bond: (x, id) => heroesAt(id).filter(n => !TK.isLord(n) && H(n).loy >= 80).length >= 2,
    manor: x => x.lord && H(x.lord) && !TK.isLord(x.lord) && H(x.lord).amb >= 60, fest: x => (TK.season() === 0 || TK.season() === 2) && x.dev.sec >= 50, shrine: () => true, meteor: () => true,
    foxfire: (x, id) => TK.CG.terOf(id) === 'yokai' || D().S[id].r === '03', ghostmkt: (x, id) => TK.CG.terOf(id) === 'yokai',
    plague_s: () => rnd() < 0.5, escort: x => x.dev.com >= 300, exam: x => x.dev.tec >= 100, tourney: x => TK.teams(x.tr) >= 3, oracle: () => true, doctor: () => true, loan: () => (fs().res.food || 0) >= 3000,
    rebuild: x => !!x.wall || rnd() < 0.3, seized: () => foes().length, twins: () => true, tomb: x => x.dev.agr >= 200, foxwed: (x, id) => TK.CG.terOf(id) === 'yokai' || D().S[id].r === '03', forgefire: x => bAt(x, 'kaji').length,
    missionary: x => bAt(x, 'minato').length || bAt(x, 'shuku').length, pirates: x => bAt(x, 'minato').length, amagoi: x => TK.season() === 1 && x.dev.agr < 600, hunter: () => true, rhyme: x => x.dev.sec < 60, oldblade: () => true, roninbrawl: x => x.dev.sec < 70,
    smuggle: x => bAt(x, 'minato').length, caravan: x => bAt(x, 'minato').length || x.dev.com >= 600, refugee: x => bAt(x, 'minato').length && warNear() };
  const TILE = { loan: 'ta', amagoi: 'ta', tomb: 'ta', escort: 'ichi', seized: 'ichi', tourney: 'kojo', forgefire: 'kaji', pirates: 'minato', missionary: 'minato', canal: 'ta', seed: 'ta', harvest: 'ta', shop: 'ichi', rats: 'souko', scholar: 'kenkyu', master: 'kaji', deserter: 'heiei', smuggle: 'minato', caravan: 'minato', refugee: 'minato' };
  const HEROEV = { quarrel: 1, home: 1, bond: 1, manor: 1, study: 1, wed: 1, debt: 1, glory: 1, gift: 1 };
  function tileFor(id, k) { const x = S().X[id], cg = TK.CG; if (HEROEV[k]) return TK.CG.CK;
    if (k === 'craft' && x.q) return x.q.t || (x.q.k === 'b' && x.b[x.q.i] && x.b[x.q.i].t) || TK.CG.CK;
    const bs = TILE[k] ? bAt(x, TILE[k]) : []; if (bs.length) return pick(bs).t;
    const hs = cg.houses(id); return hs.length ? pick(hs) : TK.CG.CK; }
  function make(id, k) { const x = S().X[id], o = { k, t0: S().t, tile: tileFor(id, k) }, hs = heroesAt(id).filter(n => !TK.isLord(n));
    if (k === 'quarrel') { const L = heroesAt(id).sort(() => rnd() - 0.5); o.a = L[0]; o.b = L[1]; }
    if (k === 'home') o.a = pick(hs.filter(n => H(n).loy < 70)); if (k === 'manor') o.a = x.lord;
    if (k === 'bond') { const L = hs.filter(n => H(n).loy >= 80).sort(() => rnd() - 0.5); o.a = L[0]; o.b = L[1]; }
    if (RON[k]) { o.a = pick(wildNear(id, RON[k] === 1 ? 'h' : RON[k])); if (o.a && TK.wildKnow) TK.wildKnow(pf(), o.a); }   /* r3.823：來訪過才知道他 */ if (k === 'rgrudge') { const g = grudgeOf(id); o.a = g[0]; o.b = g[1]; } if (k === 'rbroker') { const g = brokerOf(); o.f = g[0]; o.b = g[1]; } if (k === 'spy' || k === 'seized') o.f = foes()[0];
    return o; }
  /* 432：地標減災——大庄屋（饑荒、蝗災減半）、水車小屋（洪水不損田） */
  function ZF(k, x, e) { const z = TK.ZONE; if (!z || !e) return e; e = Object.assign({}, e); if (z.fn(x, 'floodSafe') && k === 'flood') { delete e.agr; if (e.buf) e.buf = ['foodK', e.buf[1], e.buf[2] / 2]; }
    if (z.fn(x, 'famineHalf') && (k === 'locust' || k === 'famine' || k === 'drought') && e.buf && e.buf[0] === 'foodK') e.buf = ['foodK', e.buf[1], e.buf[2] / 2]; return e; }
  CL.testEv = function (id, k) { if (!J) return '台詞表還在讀'; const L = J.ev.filter(e => TRIG[e.k] && (!k || e.k === k)); if (!L.length) return '沒有可觸發的事件'; const e = L[Math.floor(rnd() * L.length)], list = (S().CE = S().CE || {})[id] = CL.active(id); list.push(make(id, e.k)); return e.k; };   /* 433 測試頁 */
  CL.evN = k => (J && (J.ev.find(q => q.k === k) || {}).n) || '';   /* 事件名稱（地圖標記用） */
  CL.active = id => ((S().CE || {})[id] || []);
  CL.turn = function () { const s = S();
    for (const id of TK.citiesOf(pf())) { const x = s.X[id], k = Math.floor(TK.bonus(x, 'loyB') * 2); if (k > 0) heroesAt(id).filter(n => !TK.isLord(n)).sort((a, b) => H(a).loy - H(b).loy).slice(0, k).forEach(n => { H(n).loy = Math.min(TK.loyCap ? TK.loyCap(n) : 100, H(n).loy + 1); }); }   /* 茶屋 */
    if (!J) return; s.CE = s.CE || {};
    for (const id of TK.citiesOf(pf())) { const L = (s.CE[id] || []).filter(e => s.t - e.t0 < 3); s.CE[id] = L; const x = s.X[id]; if (L.length >= 2 || rnd() >= 0.2) continue;
      const ok = J.ev.filter(e => !L.some(o => o.k === e.k) && !RON[e.k] && TRIG[e.k] && TRIG[e.k](x, id)); if (!ok.length) continue;   /* 浪人、神明、妖怪來訪另外算（ronTurn），不跟四十幾件城內小事搶名額 */
      const wOf = e => (e.w || 1) * (e.k === 'yokai' && bAt(x, 'jinja').length ? 0.3 : 1) * (RON[e.k] === 1 ? (bAt(x, 'shuku').length ? 2.5 : 1) * (1 + 0.5 * bAt(x, 'chaya').length) * (TK.ZONE && TK.ZONE.fn(x, 'ronin2') ? 2 : 1) : 1) * (e.k === 'yokai' && TK.ZONE && TK.ZONE.fn(x, 'yokaiLow') ? 0.4 : 1);   /* 432 本陣、大社 */   /* 社寺壓妖；宿場、茶屋引浪人 */
      let tot = 0; ok.forEach(e => (tot += wOf(e))); let r = rnd() * tot, e = ok[0]; for (const q of ok) { r -= wOf(q); if (r <= 0) { e = q; break; } }
      L.push(make(id, e.k)); }
    CL.ronTurn(); CL.bigTurn(); };
  /* ---------- 在野來訪：每回合全勢力擲一次，來了就在回合開頭直接跳出來（原本混在城內小事裡，只在城裡冒一個氣泡，三回合沒點就消失） ----------
   * 基本 12%；宿場 Lv1／2／3 +6／10／14%、茶屋每棟 +3%、町的加成 +6%、城主魅力高再加一點，最高 40%；兩次至少隔 3 回合，同一個人 36 回合內不重來。 */
  CL.ronRate = function (id) { const x = S().X[id], sh = Math.max(0, ...bAt(x, 'shuku').map(b => b.lv || 1)), ld = x.lord && H(x.lord) ? TK.hs(x.lord)[4] : 50; return (sh ? 0.02 + sh * 0.04 : 0) + 0.03 * bAt(x, 'chaya').length + (TK.ZONE && TK.ZONE.fn(x, 'ronin2') ? 0.06 : 0) + Math.max(0, ld - 60) / 1000; };
  CL.ronTurn = function () { const s = S(), F = fs(), cs = TK.citiesOf(pf()); if (!cs.length || s.t - (F.rnL === undefined ? -9 : F.rnL) < 3) return; const R = cs.map(id => [id, CL.ronRate(id)]).sort((a, b) => b[1] - a[1]), p = Math.min(0.4, 0.12 + R[0][1] + 0.01 * (cs.length - 1)); if (rnd() >= p) return;
    const rnT = F.rnT = F.rnT || {}, rnP = F.rnP = F.rnP || {}; let tot = 0; const W = R.map(([id, r]) => { const w = 0.05 + r; tot += w; return [id, w]; }); let k = rnd() * tot, id = W[0][0]; for (const [q, w] of W) { k -= w; if (k <= 0) { id = q; break; } }
    s.CE = s.CE || {}; const L = s.CE[id] = s.CE[id] || [], x = s.X[id]; let ok = J.ev.filter(e => RON[e.k] && !L.some(o => o.k === e.k) && TRIG[e.k] && TRIG[e.k](x, id)); const f2 = ok.filter(e => s.t - (rnT[e.k] || -99) >= 12); if (f2.length) ok = f2; if (!ok.length) return;
    for (let i = 0; i < 6; i++) { const e = pick(ok), ev = make(id, e.k); if (ev.a && s.t - (rnP[ev.a] || -99) < 36) continue; if (ev.a) rnP[ev.a] = s.t; rnT[e.k] = s.t; F.rnL = s.t; ev.pop = 1; L.push(ev); TK.log(id, { k: 'big', n: (J.EB[e.k] || {}).n + (ev.a ? '：' + ev.a : '') }); return; } };
  /* 回合開頭：有人來訪就直接開對話；關掉沒回覆的，城裡的氣泡還會留三回合 */
  CL.ronPop = function () { const s = S(); if (!J) return false; for (const id of TK.citiesOf(pf())) { const L = (s.CE || {})[id] || [], i = L.findIndex(e => e.pop); if (i >= 0) { delete L[i].pop; CL.open({ id, w: 1 }, i); return true; } } return false; };
  /* ---------- 大事件（每回合約 6%，至少隔 6 回合；一區或全國範圍） ---------- */
  const citiesIn = r => (D().RS[r] || []).filter(id => S().X[id].city && S().X[id].o);
  const regs = f => Object.keys(D().R).filter(r => citiesIn(r).length && (!f || f(r)));
  const terR = r => (N().terr || {})[r] || 'plain';
  const BIG = {
    uprising: { ok: () => TK.citiesOf(pf()).filter(id => S().X[id].dev.sec < 35 && !(TK.ZONE && TK.ZONE.fn(S().X[id], 'noRiot'))),   /* 432 御坊：不會一揆 */ go: (o, L) => { const id = pick(L); o.id = id; return [[id, { pop: -Math.round(S().X[id].pop * 0.08), com: -40, sec: -5 }]]; } },
    flood: { ok: () => regs(r => terR(r) === 'river' || terR(r) === 'harbor'), reg: 1, eff: () => ({ agr: -60, buf: ['foodK', 3, -0.3] }) },
    quake: { ok: () => regs(), reg: 1, eff: () => ({ off: 1, sec: -5 }) },
    plague: { ok: () => regs(), reg: 1, eff: x => ({ pop: -Math.round(x.pop * 0.1), buf: ['popStop', 4] }) },
    snow: { ok: () => (TK.season() === 3 ? regs(r => terR(r) === 'snow' || terR(r) === 'nordic') : []), reg: 1, eff: () => ({ buf: ['popStop', 2], sec: -3 }) },
    locust: { ok: () => (TK.season() === 1 || TK.season() === 2 ? regs(r => terR(r) === 'plain' || terR(r) === 'desert') : []), reg: 1, eff: () => ({ buf: ['foodK', 3, -0.4] }) },
    assassin: { ok: () => TK.citiesOf(pf()).filter(id => freeAt(id).filter(n => !TK.isLord(n)).length), go: (o, L) => { const id = pick(L), n = pick(freeAt(id).filter(q => !TK.isLord(q))); o.id = id; o.H = n; H(n).busy = 1; return [[id, { sec: -5 }]]; } },
    envoy: { ok: () => foes(), go: (o, L) => { const g = pick(L); o.F = fname(g); o.id = TK.S.F[pf()].capId; const r = TK.rel(pf(), g); r.fr = Math.min(100, r.fr + 10); return [[o.id, { gold: 500 }], [null, null, fname(g) + ' 友好 +10']]; } },
    comet: { ok: () => [1], w: 0.5, go: o => { const out = []; for (const id in S().X) { const x = S().X[id]; if (x.city && x.o) { x.dev.sec = Math.max(0, x.dev.sec - 5); if (x.o === pf()) out.push([id, null, M().siteName(id) + ' 治安 −5']); } } if (TK.rpAdd) TK.rpAdd(pf(), Math.round(TK.rpGain(pf()) * 0.5)); out.push([null, null, '研發點 +' + Math.round(TK.rpGain(pf()) * 0.5)]); return out; } },
    festival: { ok: () => { const id = TK.S.F[pf()].capId, x = S().X[id]; return x && x.city && x.dev.sec >= 60 && (TK.season() === 0 || TK.season() === 2) ? [id] : []; }, go: (o, L) => { o.id = L[0]; return [[L[0], { sec: 10, loyAll: 3, buf: ['fest', 3] }]]; } } };
  CL.bigTurn = function () { const s = S(); if (!J || !J.big) return; s.BE = s.BE || { last: -99 }; if (s.t - s.BE.last < 6 || rnd() >= 0.06) return;
    const C2 = Object.keys(BIG).map(k => [k, BIG[k].ok()]).filter(q => q[1] && q[1].length); if (!C2.length) return; let tot = 0; C2.forEach(q => (tot += BIG[q[0]].w || 1)); let r = rnd() * tot, ch = C2[0]; for (const q of C2) { r -= BIG[q[0]].w || 1; if (r <= 0) { ch = q; break; } }
    const [k, L] = ch, B = BIG[k], o = { k }; let fx;
    if (B.reg) { const mine = L.filter(r2 => citiesIn(r2).some(id => S().X[id].o === pf())), rg = mine.length && rnd() < 0.6 ? pick(mine) : pick(L); o.R = D().R[rg].n; o.id = citiesIn(rg).find(id => S().X[id].o === pf()) || citiesIn(rg)[0]; fx = citiesIn(rg).map(id => [id, ZF(o.k, S().X[id], B.eff(S().X[id]))]); }
    else fx = B.go(o, L);
    const res = []; for (const [id, e, t] of fx) { if (t) { res.push(t); continue; } const out = apply(id, e, {}, null) || []; if (S().X[id].o === pf()) { const all = out.concat(e.buf ? ['_b'] : []); if (all.length) res.push(M().siteName(id) + '　' + out.concat(e.buf ? [{ foodK: e.buf[2] > 0 ? '糧產 +' : '糧產 ', popStop: '人口停長', fest: '祭典' }[e.buf[0]] + (e.buf[0] === 'foodK' ? Math.round(e.buf[2] * 100) + '%' : '') + ' ' + e.buf[1] * 10 + ' 日'] : []).join('、')); TK.log(id, { k: 'big', n: J.big[k].n }); } }
    o.C = o.id ? M().siteName(o.id) : ''; o.res = res; o.cu = o.id ? cul(o.id) : 'jp'; s.BE.last = s.t; if (res.length || k === 'comet') { (s.BQ = s.BQ || []).push(o); if (TK.chron) TK.chron(B.n + (o.C ? '（' + o.C + '）' : '')); if (TK.NEWS) TK.NEWS.big({ txt: B.n + (o.C ? '（' + o.C + '）' : '') + (o.R ? '　' + o.R : '') }); } };   /* 434 天下動向 */
  function sceneImg(L, cu) { const names = []; L.forEach(n => { if (cu !== 'jp') names.push(n + '_' + cu); names.push(n); });
    for (const n of names) { const im = M().img(n, 'scene'); if (im && im._bad) continue; if (im && im.complete && im.naturalWidth) return im; if (im && !im.complete) return null; } return null; }
  CL.showBig = function () { const s = S(); if (!s.BQ || !s.BQ.length || !J) return; const o = s.BQ.shift(); X.panel({ k: 'bigev', o, back: U.V.pnl }); };
  U.ext.bigev = function (p) { const c = ctx(), W = G.LW, Hh = G.LH, o = p.o, d = J && J.big[o.k]; if (!d) { X.back(); return; } const im = sceneImg(d.img, o.cu);
    c.fillStyle = '#0d0a08'; c.fillRect(0, 0, W, Hh); if (im) { const k = Math.max(W / im.naturalWidth, Hh / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k; c.drawImage(im, (W - w) / 2, (Hh - h) / 2, w, h); }
    const g = c.createLinearGradient(0, Hh * 0.45, 0, Hh); g.addColorStop(0, 'rgba(10,6,3,0)'); g.addColorStop(1, 'rgba(10,6,3,.92)'); c.fillStyle = g; c.fillRect(0, 0, W, Hh);
    c.font = `900 ${18 * G.FS()}px ${G.FONT_S}`; const tw = c.measureText(d.n).width + 44; X.box(W / 2 - tw / 2, G.SAFE.t + 14, tw, 34, 'rgba(26,15,12,.88)', '#c9a45c', 17); G.txt(d.n, W / 2, G.SAFE.t + 31.5, 18, '#f0d896', 'center', G.FONT_S, 900);
    const v = { C: o.C, R: o.R || '', H: o.H || '', F: o.F || '' }; let y = Hh - 40 - G.SAFE.b - o.res.length * 20 - d.t.length * 24;
    d.t.forEach(t => { G.txt(fill(t, v), W / 2, y, 16, '#f6ecd6', 'center', G.FONT_S, 900); y += 24; }); y += 8;
    o.res.forEach(t => { G.txt(X.fit(t, W - 80, 13), W / 2, y, 13, '#e8c070', 'center', G.FONT_S, 900); y += 20; });
    X.push({ x: 0, y: 0, w: W, h: Hh, t: 'bigClose', f: () => { const s = S(); if (s.BQ && s.BQ.length) { p.o = s.BQ.shift(); } else X.back(); } }); };

  /* 私事：這名武將有沒有想說的事（右側頭像冒「！」） */
  CL.pv = function (n, id) { const h = H(n), x = S().X[id]; if (!h || TK.isLord(n) || h.pvT === S().t || h.pvL > S().t - 12 || CL.active(id).some(e => HEROEV[e.k])) return null;
    const due = [...(n + Math.floor(S().t / 9))].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 997, 7) % 4 === 0; if (!due) return null;   /* 每季約四分之一的人有私事 */
    const done = h.pvK || {}, ok = k => J.EB[k] && !(done[k] > S().t - 36), L = [];   /* 同一件私事 36 回合內不重複 */
    if (x.lord === n && h.amb >= 60 && h.loy >= 50) L.push('manor'); if (h.loy < 70) L.push('home'); if (h.lv < 30) L.push('study'); if (h.loy >= 60) L.push('wed', 'debt'); if (h.amb >= 55) L.push('glory'); if (h.loy >= 80) L.push('gift');
    const costly = k => (J.EB[k].c || []).some(c => c.cost); if (S().t < 12) for (let i = L.length - 1; i >= 0; i--) if (costly(L[i])) L.splice(i, 1);   /* 前 12 回合不出要花錢的私事 */
    { const i = L.indexOf('wed'); if (i >= 0 && (D().HB[n] || {}).kd !== 'h') L.splice(i, 1); }   /* 成親：只有人類武將 */
    if (S().pvTurn === S().t && S().pvWho !== n) return null;   /* 一回合最多一件私事 */
    const C2 = L.filter(ok); if (!C2.length) return null; const k = C2[[...(n + S().t)].reduce((a, ch) => (a * 17 + ch.charCodeAt(0)) % 991, 3) % C2.length]; S().pvTurn = S().t; S().pvWho = n; return k; };

  /* 事件花費跟著國力走：金額 ×（每回合金收入 ÷ 300，0.6～2.5 倍），取整到 50；前 12 回合最多花持有金的 15%（開局不會被事件吃光） */
  function cst(c) { if (!c || !c.gold) return c; const f = pf(), inc = TK.factionIncome ? TK.factionIncome(f).gold : 300, k = Math.max(0.6, Math.min(2.5, inc / 300)); let g = Math.max(50, Math.round(c.gold * k / 50) * 50);
    if (S().t < 12) g = Math.min(g, Math.max(50, Math.floor((S().F[f].res.gold || 0) * 0.15 / 50) * 50)); return Object.assign({}, c, { gold: g }); }
  /* ---------- 判定與結果 ---------- */
  const chance = (n, chk, vs) => { if (chk[0] === 'luck') return 0.5; if (vs && H(vs)) { const i = chk[0]; return Math.max(0.1, Math.min(0.9, 0.5 + (TK.hs(n)[i] - TK.hs(vs)[i]) / 50)); }   /* 對手是人：比雙方能力 */ const s = TK.hs(n), v = chk.reduce((a, i) => a + s[i], 0) / chk.length; return Math.max(0.1, Math.min(0.95, (v - 35) / 55)); };
  const tier = p => (p >= 0.75 ? ['有把握', P.ok] : p >= 0.45 ? ['難說', '#b07a10'] : ['勉強', P.ng]);
  const RN = { gold: '金', food: '糧', wood: '木', stone: '石', iron: '鐵' }, DN = { agr: '農業', com: '商業', sec: '治安', tec: '技術' };
  function itemPick(rk) { const own = new Set((fs().items || []).concat(...Object.values(S().H).map(h => h.it || []))), L = D().IT.list.filter(q => q.r === rk && !own.has(q.n) && !q.src); return pick(L.length ? L : D().IT.list.filter(q => q.r === rk)); }
  function apply(id, e, ev, who) { const x = S().X[id], f = pf(), s = fs(), out = [], n = N(), lc = q => (TK.loyCap ? TK.loyCap(q) : 100);
    const loy = (q, v) => { const h = H(q); if (!h || TK.isLord(q) || !v) return; if (v < -2) v = -2;   /* 拒絕最多扣 2 */ h.loy = Math.max(h.loyMin || 0, Math.min(lc(q), (h.loy || 0) + v)); out.push(q + ' 忠誠 ' + (v > 0 ? '+' : '') + v); };
    for (const k in e) { const v = e[k];
      if (RN[k]) { s.res[k] = Math.max(0, (s.res[k] || 0) + v); out.push(RN[k] + ' ' + (v > 0 ? '+' : '') + v); }
      else if (k === 'foodP') { const d = Math.round((s.res.food || 0) * v); s.res.food = Math.max(0, s.res.food + d); out.push('糧 ' + (d > 0 ? '+' : '') + d); }
      else if (DN[k]) { const o = x.dev[k]; x.dev[k] = Math.max(0, Math.min(TK.devCap(k), o + v)); if (Math.round(x.dev[k] - o)) out.push(DN[k] + ' ' + (v > 0 ? '+' : '') + Math.round(x.dev[k] - o)); }
      else if (k === 'pop') { const o = x.pop; x.pop = Math.max(100, Math.min(TK.popCap(x), x.pop + v)); out.push('人口 ' + (v > 0 ? '+' : '') + (x.pop - o)); }
      else if (k === 'rp') { const g = Math.round(TK.rpGain(f) * v); if (TK.rpAdd) TK.rpAdd(f, g); else s.rp = (s.rp || 0) + g; out.push('研發點 +' + g); }
      else if (k === 'loy') loy(who, v); else if (k === 'loyL') loy(lordOf(id), v); else if (k === 'loyA') loy(ev.a, v); else if (k === 'loyB') loy(ev.b, v);
      else if (k === 'loyAll') heroesAt(id).forEach(q => loy(q, v));
      else if (k === 'qL') { if (x.q && TK.qDays(x.q) > 10) { const d9 = Math.min(v * 10, TK.qDays(x.q) - 10); if (x.q.dd != null) x.q.dd -= d9; else x.q.left = Math.max(1, x.q.left - v); out.push('工期 −' + d9 + ' 日'); } }
      else if (k === 'buf') { x.buf = x.buf || {}; x.buf[v[0]] = { u: S().t + v[1], v: v[2] || 1 }; }
      else if (k === 'off') { const L = (x.b || []).filter(b => b && b.t); if (L.length) { const b = pick(L); b.off = S().t + 2; out.push(D().N.bld[b.k].n + ' 停工 20 日'); } }
      else if (k === 'item' || (k === 'stoneOr' && rnd() < 0.5)) { const q = itemPick('珍品'); if (q) { (s.items = s.items || []).push(q.n); out.push('得到「' + q.n + '」'); } }
      else if (k === 'stoneOr') { s.res.stone = (s.res.stone || 0) + v; out.push('石 +' + v); }
      else if (k === 'rel') { const g = ev.f || foes()[0]; if (g) { const r = TK.rel(f, g); r.fr = Math.max(0, Math.min(100, r.fr + v)); out.push(fname(g) + ' 友好 ' + (v > 0 ? '+' : '') + v); } }
      else if (k === 'rest') { const h = H(who); if (h) { h.busy = 1; h.away = Math.max(h.away || 0, S().t + Math.max(1, v | 0)); out.push(who + ' 請假，' + TK.mdTxt(h.away * 10) + ' 歸隊'); } }   /* r3.825：照事件資料休 rest 回合（原本只休當回合） */
      else if (k === 'sp') { s.spB = { u: S().t + 6, v }; out.push('下一場合戰靈力 +' + v); }   /* 妖怪留下的靈氣：6 回合內下一場合戰開場靈力加成 */
      else if (k === 'spy') { const g = ev.f || foes()[0]; if (g) { s.spyOn = { f: g, u: S().t + v }; out.push(fname(g) + ' 的情報全部看得到（' + v * 10 + ' 日）'); } }   /* 間諜招供：看得到那一家所有據點 */
      else if (k === 'clue') { const L2 = Object.keys(S().X).filter(q => { if (D().S[q].city || (S().X[q].o && S().X[q].o !== f) || !TK.EXP || TK.EXP.isTrial(q)) return false; const r = D().S[q].r, ok = rr => (D().RS[rr] || []).some(z => S().X[z].o === f); return ok(r) || (D().R[r].adj || []).some(ok); }), q = L2.length ? pick(L2) : null; if (q) { s.clue = { id: q, u: S().t + 24 }; out.push('石板指向「' + M().siteName(q) + '」：去探索就能找到名物'); } }   /* 名物線索 */
      else if (k === 'join') { const h = H(ev.a), lead = lordOf(id); if (h && !h.f) { h.f = f; h.at = id; h.loy = Math.round(60 + TK.hs(lead)[4] * 0.3); h.low = 0; if (TK.hBump) TK.hBump(); out.push(ev.a + ' 加入'); } }   /* 一定加入（挑戰贏了） */
      else if (k === 'fav') { const h = H(ev.a); if (h) { h.fav = { f, u: S().t + 36 }; out.push(ev.a + ' 記住了這份情'); } }   /* 36 回合內登用他較容易（412 visitRate） */
      else if (k === 'shoo') { const h = H(ev.a), r0 = h && D().S[h.at] && D().S[h.at].r, adj = r0 ? (D().R[r0].adj || []) : [], L2 = adj.flatMap(r => D().RS[r] || []).filter(q => S().X[q].o !== f); if (h && L2.length) { h.at = pick(L2); out.push(ev.a + ' 離開了這一帶'); } }
      else if (k === 'troop') { x.tr = x.tr || {}; x.tr.musha = (x.tr.musha || 0) + v; out.push('武者 +' + v + ' 隊'); }
      else if (k === 'hrel') { if (TK.hrelAdd && ev.a && ev.b) { TK.hrelAdd(ev.a, ev.b, v); out.push(ev.a + ' 與 ' + ev.b + ' 的關係 +' + v); } }
      else if (k === 'poach') { const h = H(ev.b); if (h && h.f && h.f !== f) { h.loy = Math.max(0, (h.loy || 0) - v); out.push(ev.b + ' 對 ' + fname(h.f) + ' 的忠誠 −' + v); } }
      else if (k === 'itemM') { const q = itemPick('名物'); if (q) { (s.items = s.items || []).push(q.n); out.push('得到「' + q.n + '」'); } }
      else if (k === 'stat') { const h = H(who); if (h) { const b = (D().HB[who] || {}).s || [50, 50, 50, 50, 50], i = b[0] >= b[2] ? 0 : 2; h.gr = h.gr || [0, 0, 0, 0, 0]; h.gr[i] += v; out.push(who + ' ' + ['統率', '武力', '智力', '政治', '魅力'][i] + ' +' + v + '（永久）'); } }   /* 學兵法：統率或智力永久 +2 */
      else if (k === 'loyMin') { const h = H(who); if (h) { h.loyMin = Math.max(h.loyMin || 0, v); if (h.loy < v) h.loy = v; out.push(who + ' 忠誠不會低於 ' + v + '（不會被挖角）'); } }   /* 成親、還人情：忠誠下限 */
      else if (k === 'xp') { if (who && TK.gainXp) { TK.gainXp(who, v); out.push(who + ' 經驗 +' + v); } }
      else if (k === 'hire') { const h = H(ev.a), lead = lordOf(id); if (h && !h.f) { const r = Math.min(0.95, (TK.visitRate ? TK.visitRate(f, lead, ev.a) : 0.4) + 0.25); if (rnd() < r) { h.f = f; h.at = id; h.loy = Math.round(55 + TK.hs(lead)[4] * 0.3); h.low = 0; if (TK.hBump) TK.hBump(); out.push(ev.a + ' 加入'); } else return null; } } }
    return out; }

  /* ---------- 對話畫面 ---------- */
  const bgImg = id => M().img('naisei_' + TK.CG.terOf(id), 'city');
  function drawBust(k, n, x0, y0, s, flip, dim) { const c = ctx(), im = k ? bustImg(k) : null; c.save(); if (dim) c.filter = 'brightness(0.55) saturate(0.7)';   /* 沒在說話：變暗，不透明 */
    if (k && G.BUSTL && G.BUSTL.has(k)) flip = !flip;   /* 半身像原圖朝左（05 的 G.BUSTL）：反過來，讓兩邊都面向中間 */
    if (im) { c.translate(x0 + (flip ? s : 0), y0); if (flip) c.scale(-1, 1); c.drawImage(im, 0, 0, s, s); }
    else if (n && TK.PORT.half && TK.PORT.half(n)) { const hm = TK.PORT.half(n), z = s * 0.92; c.translate(x0 + (s - z) / 2 + (flip ? z : 0), y0 + s - z); if (flip) c.scale(-1, 1); c.drawImage(hm, 0, 0, z, z); }   /* 角色圖裁的半身 */
    else if (n) { const z = s * 0.56, px = x0 + (s - z) / 2, py = y0 + s * 0.18; X.box(px - 4, py - 4, z + 8, z + 8, '#efe6d2', '#854f0b', 4); TK.PORT.draw(n, px, py, z, z); }
    c.restore(); }
  CL.drawBust = (...a) => drawBust(...a);
  /* 半身像真正有畫的範圍 [左, 上, 右, 下]（0～1）；量一次記住 */
  const BBX = {}; const bustBox = k => { const im = k ? bustImg(k) : null; if (!im) return [0.04, 0.08, 0.96, 1]; if (BBX[k]) return BBX[k]; try { const N = 96, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, N, N); const d = g.getImageData(0, 0, N, N).data; let l = N, t = N, r = 0, b = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (d[(y * N + x) * 4 + 3] > 60) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; } return (BBX[k] = r > l ? [l / N, t / N, (r + 1) / N, (b + 1) / N] : [0, 0, 1, 1]); } catch (e) { return (BBX[k] = [0, 0, 1, 1]); } };
  /* 整個人放進 x0～x1、腳邊貼 yb，不被旁邊的面板蓋到；回傳 { x 中心, y 頭頂, s } */
  CL.bustFit = function (k, n, x0, x1, yb, max, flip) { let B = bustBox(k); if (k && G.BUSTL && G.BUSTL.has(k) ? !flip : flip) B = [1 - B[2], B[1], 1 - B[0], B[3]]; const s = Math.min(max, (x1 - x0) / (B[2] - B[0])), x = (x0 + x1) / 2 - s * (B[0] + B[2]) / 2, y = yb - s * B[3]; drawBust(k, n, x, y, s, flip, false); return { x: (x0 + x1) / 2, y: y + s * B[1], s }; };
  CL.dline = (ks, f, seed, LL) => { if (!J || !J.dlg) return ''; const k = ks.find(q => J.dlg[q] && J.dlg[q].length); if (!k) return ''; const st = f && S().F[f] && S().F[f].capId ? M().rsty(D().S[S().F[f].capId].r) : 'jp', cu = st === 'jp' || st === 'cn' ? st : 'west', L2 = J.dlg[k]; return fill(L2[Math.abs(seed | 0) % L2.length], { L: LL || J.ht[cu] }); };   /* 426 談判畫面的即時反應（固定種子，不閃動） */
  /* 外交、人事結果的對話場景：o＝{ f（看哪一家的主城決定大廳）, L, R（武將名）, k（city_life.json dlg 的台詞鍵）, v（台詞變數）, pre（先說的一句：[側, 鍵]）, back } */
  CL.scene = function (o) { if (!J || !J.dlg) return false; const st = o.f && S().F[o.f] && S().F[o.f].capId ? M().rsty(D().S[S().F[o.f].capId].r) : 'jp', cu = st === 'jp' || st === 'cn' ? st : 'west';
    const v = Object.assign({ L: J.ht[cu] }, o.v || {}), side = n => n ? { n, bu: hBust(n), lab: n } : { n: '', bu: null }, seq = [];
    const kOf = k => Array.isArray(k) ? k.find(q => J.dlg[q] && J.dlg[q].length) : k, pre = o.pre ? (Array.isArray(o.pre[0]) ? o.pre : [o.pre]) : [];   /* 多句：pre／post 可放多組 [說話方, 台詞組]；台詞組可給候選陣列，取第一個有的 */
    for (const [s2, k0] of pre.concat([[o.side || 'R', o.k]], o.post || [])) { const L2 = J.dlg[kOf(k0)]; if (L2 && L2.length) seq.push({ s: s2, t: fill(pick(L2), v) }); }
    if (!seq.length) return false; X.panel({ k: 'talk', i: 0, seq, bgS: 'dlg_hall_' + (['cn', 'no', 'go', 'gr'].includes(st) ? st : 'jp'), L: side(o.L), R: side(o.R), back: o.back !== undefined ? o.back : U.V.pnl, after: o.after || null }); return true; };   /* 426 談判畫面共用 */
  const OPT_W = 190;   /* 對話選項按鈕最大寬度 */
  function talkDraw(p) { const c = ctx(), W = G.LW, Hh = G.LH, bg = p.bgS ? M().img(p.bgS, 'scene') : p.id ? bgImg(p.id) : null;
    c.fillStyle = '#120d08'; c.fillRect(0, 0, W, Hh); if (bg) { const k = Math.max(W / bg.naturalWidth, Hh / bg.naturalHeight), w = bg.naturalWidth * k, h = bg.naturalHeight * k; c.drawImage(bg, (W - w) / 2, (Hh - h) / 2, w, h); }
    c.fillStyle = 'rgba(10,6,3,.28)'; c.fillRect(0, 0, W, Hh);
    const ln0 = p.seq[Math.min(p.i, p.seq.length - 1)] || { s: 'L', t: '' }, ln = TK.lordTalk ? Object.assign({}, ln0, { t: TK.lordTalk((ln0.s === 'R' ? p.R : p.L || {}).n, ln0.t) }) : ln0, bs = Math.min(330, Hh * 0.86, W * 0.52), mg = W < 760 ? 10 : 30, bh = 112,   /* r3.825：窄畫面兩人立繪縮小、往兩側靠，不互相蓋臉 */ by = Hh - bh - 6 - G.SAFE.b, sp = p.i < p.seq.length ? ln.s : null;
    drawBust(p.L.bu, p.L.n, mg + G.SAFE.l, by - bs + 70, bs, false, sp === 'R'); drawBust(p.R.bu, p.R.n, W - bs - mg - G.SAFE.r, by - bs + 70, bs, true, sp === 'L');
    const bx = 16 + G.SAFE.l, bw = W - 32 - G.SAFE.l - G.SAFE.r; K.washi(bx, by, bw, bh);
    if (p.title) { c.font = `900 ${12 * G.FS()}px ${G.FONT_S}`; const tw = c.measureText(p.title).width + 28; X.box(W / 2 - tw / 2, G.SAFE.t + 10, tw, 26, 'rgba(26,15,12,.86)', '#c9a45c', 13); G.txt(p.title, W / 2, G.SAFE.t + 23.5, 12, '#f0d896', 'center', G.FONT_S, 900); }
    X.push({ x: 0, y: 0, w: W, h: Hh, t: 'talkAdv', f: () => { if (p.i < p.seq.length) { p.i++; if (p.i >= p.seq.length) { if (p.after) { const f = p.after; p.after = null; f(p); } if (!p.opts && !(p.res && p.res.length) && U.V.pnl === p && p.i >= p.seq.length) X.back(); } } else if (!p.opts) X.back(); } });   /* r3.821：最後一句點完直接結束，不再留空白框 */
    if (p.skip) X.btn(W - 108 - G.SAFE.r, G.SAFE.t + 8, 96, 30, '全部略過', () => p.skip(), { fs: 12 });   /* 差事回報一次很多筆：可一次跳過 */
    if (p.i < p.seq.length) { const who = ln.s === 'L' ? p.L : p.R, nm = who.lab || who.n || ''; if (nm) { c.font = `900 ${13 * G.FS()}px ${G.FONT_S}`; const tw = c.measureText(nm).width + 26, nx = ln.s === 'L' ? bx + 20 : bx + bw - 20 - tw; if (!K.nine('ui_nameplate', nx, by - 13, tw, 24, 0.5)) X.box(nx, by - 13, tw, 24, '#5a2a14', '#c9a45c', 4); G.txt(nm, nx + tw / 2, by - 0.5, 13, '#f6ecd6', 'center', G.FONT_S, 900); }
      X.para(ln.t, bx + 26, by + 26, bw - 52, 15, P.ink, 21); G.txt('▼', bx + bw - 22, by + bh - 16, 12, 'rgba(133,79,11,' + (0.5 + 0.5 * Math.sin(G.t / 8)) + ')', 'center'); }
    else if (p.opts) { const L = p.opts, n = L.length, cols = n > 3 ? Math.ceil(n / 2) : n, rows = Math.ceil(n / cols), gw = 12, ow = Math.min(OPT_W, (bw - 40 - gw * (cols - 1)) / cols), gx0 = bx + bw - 26 - (ow * cols + gw * (cols - 1)),   /* 選項固定寬（最多 OPT_W），整組靠右下 */ ask = p.ask || (p.seq && p.seq.length ? p.seq[p.seq.length - 1].t : ''),   /* r3.825：選項畫面留著最後一句（原本空白，不知道在回答什麼） */ top = ask ? 30 : 0, oh = rows > 1 ? (ask ? 32 : 36) : 46, oy = Math.max(by + top + 4, by + bh - 14 - rows * oh - (rows - 1) * 6); if (ask) G.txt(X.fit(ask, bw - 52, 13), bx + 26, by + 20, 13, P.ink, 'left', G.FONT_S, 900);
      L.forEach((o, i) => { const ox = gx0 + (i % cols) * (ow + gw), yy = oy + Math.floor(i / cols) * (oh + 6); const go = () => { if (o.off) { X.toast(o.why || ''); return; } p.opts = null; p.ask = null; o.f(p); };
        if (K.nine(o.off ? 'ui_choice_off' : o.main ? 'ui_choice_p' : 'ui_choice_n', ox, yy, ow, oh, 0.5)) { if (!o.sub) G.txt(o.t, ox + ow / 2, yy + oh / 2 + 1, 13, o.off ? '#5a5048' : '#2a1d12', 'center', G.FONT_S, 900); X.push({ x: ox, y: yy, w: ow, h: oh, t: 'opt' + i, f: go }); } else X.btn(ox, yy, ow, oh, o.sub ? '' : o.t, go, { fs: 13, main: o.main ? 1 : 0, off: !!o.off, why: o.why });   /* Q5 選項底圖 */
        if (o.sub) { const tc = o.off ? '#5a5048' : '#2a1d12'; if (rows > 1) { G.txt(X.fit(o.t, ow - 100, 13), ox + 30, yy + oh / 2 + 1, 13, tc, 'left', G.FONT_S, 900); G.txt(o.sub, ox + ow - 30, yy + oh / 2 + 1, 12, o.subc || '#6a4a20', 'right', G.FONT_S, 900); }   /* 文字避開選項圖兩端裝飾 */
          else { G.txt(o.t, ox + ow / 2, yy + oh / 2 - 6, 13, tc, 'center', G.FONT_S, 900); G.txt(o.sub, ox + ow / 2, yy + oh / 2 + 9, 12, o.subc || '#6a4a20', 'center', G.FONT, 900); } } }); }
    else if (p.res && p.res.length) { G.txt(p.res.join('　'), bx + bw / 2, by + bh / 2, 13, P.acc, 'center', G.FONT_S, 900); } }
  U.ext.talk = talkDraw;
  const seqOf = (lines, v) => (Array.isArray(lines[0]) ? pick(lines) : lines).map(s => { const m = /^([vh]):(.*)$/.exec(s); return { s: m && m[1] === 'h' ? 'L' : 'R', t: fill(m ? m[2] : s, v) }; });
  function openTalk(o, back) { X.panel(Object.assign({ k: 'talk', i: 0, seq: [], back }, o)); }

  /* ---------- 小事件演出 ---------- */
  CL.open = function (p, idx) { if (!J) return; const id = p.id, ev = CL.active(id)[idx]; if (!ev) return; const d = J.EB[ev.k], cu = cul(id), tt = J.tt[cu], hero = ev.k === 'home' || ev.k === 'bond' || ev.k === 'manor', who = d.who === 'a' && ev.a && H(ev.a);
    const ld = lordOf(id), v = { L: tt.L, C: M().siteName(id), A: ev.a || '', Bn: ev.b || '', F: fname(ev.f || foes()[0]), Ld: (D().FB[pf()] || {}).lead || '' }, vis = hero || who ? { n: ev.a, bu: hBust(ev.a), lab: ev.a } : { bu: J.bu[d.v] ? J.bu[d.v][CI[cu]] : null, lab: (cu === 'west' && J.rnw[d.v]) || J.rn[d.v] || '' };
    const lead = hero ? (D().FB[pf()] || {}).lead : ld, L0 = { n: lead, bu: hBust(lead), lab: lead };
    const fin = (pp, lines, res, ok) => { const list = CL.active(id), j = list.indexOf(ev); if (j >= 0) list.splice(j, 1); pp.seq = seqOf(lines, v); pp.i = 0; pp.res = res || []; pp.opts = null;
      TK.log(id, { k: 'ce', n: d.n, r: (res || []).join('、'), hn: pp.L.n }); };
    const choose = (pp, o0) => { const o = Object.assign({}, o0, { cost: cst(o0.cost) }); if (o.cost && !TK.afford(pf(), o.cost)) return;
      const go = n => { if (o.cost) TK.pay(pf(), o.cost); let ok = true; if (o.chk) { ok = rnd() < chance(n, o.chk, o.vs ? ev.a : null); if (n && o.chk[0] !== 'luck' && H(n)) H(n).busy = 1; }
        pp.L = n ? { n, bu: hBust(n), lab: n } : pp.L; v.H = n || ld; const r = apply(id, ok ? (o.e || {}) : (o.f || {}), ev, hero ? ev.a : n);
        if (r === null) ok = false; const lines = ok ? o.r : (o.rf || o.r); fin(pp, lines, (o.cost ? Object.keys(o.cost).map(k => RN[k] + ' −' + o.cost[k]) : []).concat(r || []), ok);
        const h9 = RON[ev.k] && ev.k !== 'rbroker' && ev.a && H(ev.a); if (h9 && !h9.f && !h9.dead && ((o.cost && o.cost.gold) || (o.e && (o.e.fav || o.e.hire)))) pp.after = q => { q.seq = []; q.i = 0; q.ask = (q.res || []).join('　'); q.opts = [{ t: '拜訪 ' + ev.a, main: 1, f: () => X.panel({ k: 'v2visit', n: ev.a, back: null }) }, { t: '先這樣', f: () => X.back() }]; }; };   /* 給了盤纏、想留沒留住：直接接到訪才 */
      if (o.chk && o.chk[0] !== 'luck') { const L = freeAt(id); pp.seq = []; pp.i = 0; pp.ask = '要派誰去？';
        pp.opts = L.slice(0, 6).map(n => { const [t, col] = tier(chance(n, o.chk, o.vs ? ev.a : null)); return { t: n, sub: t, subc: col, f: q => go(n) }; }).concat([{ t: '返回', f: q => menu(q) }]); }
      else go(null); };
    const menu = pp => { pp.seq = []; pp.i = 0; pp.opts = d.c.map(o0 => { const o = Object.assign({}, o0, { cost: cst(o0.cost) }), t = fill(o.t, v), poor = o.cost && !TK.afford(pf(), o.cost), noH = o.chk && o.chk[0] !== 'luck' && !freeAt(id).length;
      return { t, sub: o.cost ? Object.keys(o.cost).map(k => RN[k] + ' ' + o.cost[k]).join('　') : o.chk && o.chk[0] !== 'luck' ? '派武將' : '', off: poor || noH, why: poor ? '資源不足' : '沒有可派的武將', f: q => choose(q, o) }; }); };
    openTalk({ id, title: d.n, L: L0, R: vis, seq: seqOf(d.o, v), after: menu }, p.w ? null : p); };
  /* 城內畫面上的「！」氣泡（419 呼叫）：回傳要登記的按鈕 */
  CL.bubbles = function (q, p) { const out = [], c = ctx(), AL = CL.active(p.id); AL.forEach((e, n) => { const [i, j] = TK.CG.unkey(e.tile), [mx, my] = TK.CG.pos(i, j), SM = AL.filter(o => o.tile === e.tile), X0 = q.ox + mx * q.z + (SM.indexOf(e) - (SM.length - 1) / 2) * 38,   /* 同一格好幾件：並排，不疊在一起 */ Y0 = q.oy + (my - (e.tile === TK.CG.CK ? 330 : 150)) * q.z + Math.sin(G.t / 10 + n) * 3; if (X0 < 96 + G.SAFE.l || X0 > G.LW - 140 - G.SAFE.r || Y0 < 60 || Y0 > G.LH - 50) return;   /* r3.825：跑到側邊按鈕、右側武將欄、上下欄底下的不畫不登記（原本蓋住「開發」「城主」鍵） */
      if (!K.fix(S().t - e.t0 >= 2 ? 'ui_bubble_event_late' : 'ui_bubble_event', X0 - 16, Y0 - 17, 32, 36)) { c.save(); c.fillStyle = 'rgba(26,15,12,.9)'; c.beginPath(); c.moveTo(X0 - 6, Y0 + 12); c.lineTo(X0, Y0 + 22); c.lineTo(X0 + 6, Y0 + 12); c.fill(); c.beginPath(); c.arc(X0, Y0, 15, 0, Math.PI * 2); c.fill();
      c.strokeStyle = S().t - e.t0 >= 2 ? '#e8806c' : '#f0d896'; c.lineWidth = 2; c.stroke(); c.restore(); } G.txt('！', X0 + 1, Y0 + 1, 17, '#f0d896', 'center', G.FONT_S, 900);
      out.push({ x: X0 - 18, y: Y0 - 18, w: 36, h: 42, t: 'ce' + n, f: () => CL.open(p, n) }); }); return out; };

  /* ---------- 居民 ---------- */
  function resLine(id, role) { const R = J.res, x = S().X[id], cu = cul(id), log = (S().LG || []).filter(e => e.id === id && e.t >= S().t - 3), v = { C: M().siteName(id), LL: J.tt[cu].LL };
    const rec = []; log.forEach(e => { if (e.k === 'w' && e.e) rec.push(e.e.win === pf() ? 'warWin' : 'warLose'); if (e.k === 'lord') { rec.push('lord'); v.H = e.hn; } if (e.k === 'done' && e.q && e.q.k === 'b') { rec.push('done'); v.B = D().N.bld[e.q.b].n; } });
    if (x.buf && x.buf.fest && x.buf.fest.u > S().t) rec.push('fest');
    if (rec.length && rnd() < 0.45) return fill(pick(R.recent[pick(rec)]), v);
    if (rnd() < 0.25) { const fz = D().F.map(f => f.id).filter(g => g !== pf() && S().F[g] && S().F[g].alive); const ty = pick(['arm', 'wild', 'war', 'rich']);
      if (ty === 'arm' && fz.length) { const g = fz.sort((a, b) => TK.sitesOf(b).reduce((s, i) => s + TK.teams(S().X[i].tr), 0) - TK.sitesOf(a).reduce((s, i) => s + TK.teams(S().X[i].tr), 0))[0]; return fill(pick(R.rumor.arm), { F: fname(g) }); }
      if (ty === 'wild') { const L = Object.keys(S().H).filter(n => { const h = H(n); return !h.f && !h.cap && !h.dead && h.at && D().S[h.at]; }); if (L.length) { const n = pick(L); return fill(pick(R.rumor.wild), { H: n, R: D().R[D().S[H(n).at].r].n }); } }
      if (ty === 'war') { const k = Object.keys(S().R || {}).filter(k2 => (S().R[k2].war || -999) >= S().t - 9 && !k2.split('|').includes(pf())); if (k.length) { const [a, b] = pick(k).split('|'); return fill(pick(R.rumor.war), { F: fname(a), F2: fname(b) }); } }
      if (ty === 'rich' && fz.length) { const g = fz.sort((a, b) => (S().F[b].res.gold || 0) - (S().F[a].res.gold || 0))[0]; return fill(pick(R.rumor.rich), { F: fname(g) }); } }
    const st = []; if (x.dev.sec < 30) st.push('secLow'); if (x.dev.sec >= 70) st.push('secHigh'); if ((fs().res.food || 0) < 1000) st.push('foodLow'); if (x.wall && x.wall.some(L => L.some(q => q < 1))) st.push('dmg'); if (x.pop >= TK.popCap(x) * 0.9) st.push('popHigh');
    if (st.length && rnd() < 0.35) return fill(pick(R.state[pick(st)]), v);
    if (R.role[role] && rnd() < 0.75) return fill(pick(R.role[role][TK.season()]), v);
    return fill(pick(R.flavor[cu]), v); }
  /* 點行人：第一次冒一句話，3 秒內再點同一人開對話 */
  const roleOf = r => (r === 'artisan' ? 'smith' : J.rn[r] && J.res.role[r] ? r : 'farmer');   /* 行人圖 → 台詞、半身像的身分（第一句和對話用同一個） */
  CL.walkerTap = function (p, w) { if (!J) return; const now = G.t, role = roleOf(w.r);
    if (p._say && p._say.w === w && now - p._say.t0 < 180) { const cu = cul(p.id), ld = lordOf(p.id);
      const lines = [p._say.text]; if (rnd() < 0.6) { const t2 = resLine(p.id, role); if (t2 !== p._say.text) lines.push(t2); }
      openTalk({ id: p.id, L: { n: ld, bu: hBust(ld), lab: ld }, R: { bu: J.bu[role][CI[cu]], lab: (cu === 'west' && J.rnw[role]) || J.rn[role] }, seq: lines.map(t => ({ s: 'R', t })) }, p); p._say = null; return; }
    p._say = { w, text: resLine(p.id, role), t0: now }; };
  CL.sayDraw = function (q, p) { p._sayB = null; const sy = p._say; if (!sy || G.t - sy.t0 > 180 || !sy.w._s) { if (sy && G.t - sy.t0 > 180) p._say = null; return; } const [X0, Y0] = sy.w._s, c = ctx();
    c.font = `900 ${11 * G.FS()}px ${G.FONT_S}`; const t = sy.text.length > 18 ? sy.text.slice(0, 17) + '…' : sy.text, w = c.measureText(t).width + 18, x0 = Math.max(4, Math.min(G.LW - w - 4, X0 - w / 2)), y0 = Y0 - 30 * q.z - 30; p._sayB = [x0, y0, w, 30, sy.w];   /* 氣泡也點得到（接著聊） */
    if (K.nine('ui_bubble_say', x0, y0, w, 24, 0.5)) K.fix('ui_bubble_tail', X0 - 6, y0 + 21, 12, 7); else { X.box(x0, y0, w, 22, 'rgba(255,250,236,.95)', '#6a4a20', 10); c.fillStyle = 'rgba(255,250,236,.95)'; c.beginPath(); c.moveTo(X0 - 5, y0 + 21); c.lineTo(X0, y0 + 28); c.lineTo(X0 + 5, y0 + 21); c.fill(); } G.txt(t, x0 + w / 2, y0 + 12, 12, '#2a1d12', 'center', G.FONT_S, 900); };

  /* ---------- 武將對話 ---------- */
  const htype = n => { const s = TK.hs(n), a = (H(n) || {}).amb || 50, L0 = TK.isLord(n) && TK.D.FB[H(n).f].ty; return L0 ? L0 : s[1] >= 80 && a >= 60 ? '好戰' : s[1] >= 75 && s[4] >= 60 ? '豪爽' : s[2] >= 80 && a >= 60 ? '狡猾' : a >= 80 ? '高傲' : s[4] < 40 ? '陰沉' : s[1] < 40 && s[0] < 45 ? '膽小' : s[0] >= 70 || s[2] >= 70 ? '沉穩' : '溫和'; }; TK.htype = htype;   /* 合戰的大將打法也看這個性格（431 CM） */
  function advice(id) { const x = S().X[id], A = J.hero.adv, f = pf(), s = fs(), cg = TK.CG;   /* 回傳 [台詞, 種類]：種類決定「照辦」開哪個畫面 */
    const th = (S().A || []).find(a => a.f !== f && a.mode === 'atk' && S().X[a.tgt] && S().X[a.tgt].o === f); if (th) return [fill(A.threat, { F: fname(th.f), T: M().siteName(th.tgt) }), 'mil'];
    if ((s.res.food || 0) < 1500) return [A.food, 'trade']; if (x.dev.sec < 60) return [A.sec, 'd']; if (x.wall && x.wall.some(L => L.some(q => q < 1))) return [A.wall, 'mil']; if (TK.teams(x.tr) < 3) return [A.troop, 'mil'];
    if (!(s.rs || []).length && TK.citiesOf(f).some(i => bAt(S().X[i], 'kenkyu').length)) return [A.idle, 'tech'];
    if (!TK.qFull(x) && TK.freeSlot(x) >= 0) { const k = bAt(x, 'ichi').length < 2 ? 'ichi' : bAt(x, 'ta').length < 2 ? 'ta' : 'souko'; if (cg.best(id, k)) return [fill(A.slot, { B: D().N.bld[k].n }), 'build:' + k]; }
    if ((s.res.gold || 0) > 8000) return [A.gold, 'd']; const fo = foes()[0]; if (fo && TK.rel(f, fo).fr < 30) return [fill(A.foe, { F: fname(fo) }), 'dipl']; return [A.ok, null]; }
  /* 照辦：開對應畫面 */
  function doAdv(p, k) { if (k === 'd') { p.tab = 'd'; p.sel = null; p.mode = null; } else if (/^build:/.test(k)) { const b = k.slice(6), t = TK.CG.best(p.id, b); if (t) { p.mode = 'build'; p.bt = t; p.pick = b; p.sel = null; p.tab = 'b'; } }   /* 直接選好最佳空地與建築 */ else if (k === 'mil') X.panel({ k: 'mil', back: p }); else if (k === 'trade') X.panel({ k: 'trade', tab: 'mk', back: p }); else if (k === 'tech') X.panel({ k: 'tech', br: 'nai', back: p }); else if (k === 'dipl') X.panel({ k: 'dipl', back: p }); }
  /* 點城內武將：武將主動開口——有私事先說私事（直接進事件選項）；否則六成給當下的建言（照辦／再說），其餘閒聊（每回合第一次聊忠誠 +1–3），點一下就結束 */
  /* ---------- 差事對話（428）：出發一句＋勢力主回一句；回報分大成功／一般；勢力主自己去的，由重臣跟他說 ---------- */
  const RU = [], pickU = a => { if (!a || !a.length) return ''; const L = a.filter(q => !RU.includes(q)), q = pick(L.length ? L : a); RU.push(q); if (RU.length > 60) RU.shift(); return q; };   /* 最近用過的台詞先不重複 */
  const jkey = o => (o.k === 'dev' ? 'dev_' + o.it : o.k);
  const advisor = n => TK.heroesOf(pf()).filter(q => q !== n && !H(q).cap).sort((a, b) => TK.hs(b)[3] + TK.hs(b)[2] - TK.hs(a)[3] - TK.hs(a)[2])[0];
  function jobLines(o, tier) { const L = TK.JOB && TK.JOB.L; if (!L || !J) return null; const FL = (D().FB[pf()] || {}).lead, id = o.id || S().F[pf()].capId, cu = cul(id), key = jkey(o);
    const v = { L: J.ht[cu], C: M().siteName(id), J: (L.jn || {})[key] || '', B: o.it && D().N.bld[o.it] ? D().N.bld[o.it].n : '', N: o.n };
    if (o.n === FL) { const a = advisor(o.n); if (!a) return null; const P = tier === 'go' ? L.lordGo : tier === 'big' ? L.lordBig : L.lordNorm;
      return { id, L: { n: FL, bu: hBust(FL), lab: FL }, R: { n: a, bu: hBust(a), lab: a }, seq: seqOf(['v:' + pickU(P), pickU(L.lordAck[tier])], v) }; }
    const ty = htype(o.n), A = tier === 'go' ? L.go : tier === 'big' ? L.big : L.norm, T = (tier === 'go' ? L.goT : tier === 'big' ? L.bigT : L.normT) || {};
    const own = L.own && L.own[o.n] && L.own[o.n][tier], line = own && rnd() < 0.35 ? pickU(own) : T[ty] && rnd() < 0.35 ? pickU(T[ty]) : pickU(A[key] || A.dev_agr);
    return { id, L: { n: FL, bu: hBust(FL), lab: FL }, R: { n: o.n, bu: hBust(o.n), lab: o.n }, seq: seqOf(['v:' + line, pickU(L.ack[tier])], v) }; }
  CL.jobGo = function (n, back) { const jb = TK.JOB, o0 = jb && (jb.last && jb.last.n === n ? jb.last : jb.of(n)); if (jb) jb.last = null; if (!o0) return;
    const o = { n, k: o0.k, it: o0.it || o0.item || '', id: o0.id }, t = jobLines(o, 'go'); if (!t) { X.toast(n + ' 出發'); return; } openTalk(t, back); };
  CL.jobRep = function () { const Q = S().jr || []; const o = Q.shift(); if (!o) return false; const t = jobLines(o, o.big ? 'big' : 'norm');
    if (!t) { X.toast(o.n + '　' + o.res.join('、')); return true; }
    t.title = o.big ? '大成功' : ''; t.after = q => { q.res = o.res; }; if (Q.length) t.skip = () => { const R = Q.splice(0); U.V.pnl = null; if (R.length) X.toast(R.map(r => r.n + ' ' + r.res.join('、')).join('　')); };
    openTalk(t, null); return true; };
  CL.heroTalk = function (p, n) { if (!J) { X.panel({ k: 'heroes', sel: n, back: p }); return; } const id = p.id, cu = cul(id), h = H(n), ty = htype(n), v = { L: J.ht[cu], C: M().siteName(id) }, ld = lordOf(id);
    const FL = D().FB[pf()].lead, R0 = { n, bu: hBust(n), lab: n }, L0 = n === FL ? { n: '', bu: null } : { n: FL, bu: hBust(FL), lab: FL };   /* 左邊＝勢力主（玩家），右邊＝說話的武將 */
    const pv = CL.pv(n, id);
    if (pv && J.EB[pv]) { h.pvT = S().t; (h.pvK = h.pvK || {})[pv] = S().t; h.pvL = S().t; const list = (S().CE = S().CE || {})[id] = CL.active(id); const ev = make(id, pv); ev.a = n; list.push(ev);
      openTalk({ id, L: L0, R: R0, seq: seqOf([pick(J.hero.ask.yes)].map(s2 => 'v:' + s2), v), after: () => { X.back(); CL.open(p, list.indexOf(ev)); } }, p); return; }
    const [at, ak] = advice(id);
    if (ak && h.advT !== S().t && rnd() < 0.45) { h.advT = S().t; openTalk({ id, L: L0, R: R0, seq: [{ s: 'R', t: at }], after: q => { q.opts = [{ t: '就照你說的辦', main: 1, f: () => { X.back(); doAdv(p, ak); } }, { t: '再說吧', f: () => X.back() }]; } }, p); return; }
    let r = null; if (!TK.isLord(n) && !(h.chatT > S().t - 6) && h.loy < 80) { h.chatT = S().t; h.loy = Math.min(TK.loyCap ? TK.loyCap(n) : 100, h.loy + 1); r = ['忠誠 +1']; }   /* 閒聊加忠誠：同一人 6 回合一次、+1、80 以上不加 */
    const ow = J.hero.own && J.hero.own[n], cv = J.hero.convo && J.hero.convo[ty], solo = !L0.n, low = h.loy < 50 && !TK.isLord(n);
    let lines;   /* 閒聊改成一來一往：多句對話（性格）、專屬台詞＋回應；忠誠低、高時用原本的單句 */
    if (low) lines = ['v:' + pick(J.hero.low[ty])]; else if (rnd() < 0.25 && h.loy >= 85) lines = ['v:' + pick(J.hero.high[ty]), pick(J.hero.ack)];
    else if (ow && rnd() < 0.4) lines = ['v:' + pick(ow), pick(J.hero.ack)]; else if (cv && cv.length) { const i = (h.cvI = ((h.cvI == null ? Math.floor(rnd() * cv.length) : h.cvI) + 1) % cv.length); lines = cv[i]; } else lines = ['v:' + pick(J.hero.chat[ty])];
    if (solo) lines = lines.filter(q => !/^h:/.test(q));
    openTalk({ id, L: L0, R: R0, seq: seqOf(lines, v), after: q => { if (r) q.res = r; } }, p); };
})();
}));

/* ■ 422_tk_explore
 * 說明    : 天下爭霸——探索與作亂（邏輯＋出發面板）。戰鬥沿用 409 的小合戰（沒有城牆），親自操作／觀戰照舊。
 *           妖氣 S.YQ[據點]＝0–100：每回合 +3（妖界 +3、所在區的城有社寺 −2）；進地圖時妖氣決定波數與強度；打完歸零，中途撤退照清掉的波數扣。
 *           作亂 S.RB[據點]＝{ k:'bandit'|'yokai', lv 1–5, t0 }：任何勢力的據點每回合 1% 出現（全圖最多 4 處；妖氣 ≥60 出妖怪巢穴，否則賊寨）；
 *             據點收入 ×(1−0.15×lv)；同區同主的城治安每回合 −1；每 6 回合升一級；電腦勢力每回合 25% 自己清掉自己地盤上的。
 *           探索戰：p＝{ k:'exp', m:'exp'|'trial', id, H, u, tr, src, bag, lv }；waves 由 S.ex 管（409 呼叫 EX.init／EX.wave）；
 *             波與波之間整備 10 秒（我方回 30%，出發城藥院再加）；兵糧袋：軍令選單使用，全軍回 25%；時間到＝撤退。
 *           結果（406 TK.resolve 轉來 EX.resolve）：兵回出發城（陣亡的一半進傷兵）、清掉的波數給資源與經驗、打完全部：妖氣歸零、作亂解除、珍品機率；打輸：武將負傷 3 回合。
 *           試煉：每區第一個社寺類據點，Lv1–5，3 波妖怪；第一次通過某級給研發點與一項特性（有空位時），之後只給經驗。
 * 依賴    : 403（TK.log）、405（兵種）、406（battleOf／resolve 轉接）、409（BT.start／step 轉接）、411、412（TK.gainXp、特性）、413（kit、資訊卡按鈕）、414（W.panels）
 */
G.MOD(3510, '422_tk_explore', (function () {
  'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, EX = TK.EXP = {}, S = () => TK.S, D = () => TK.D, pf = () => TK.S.pf, rnd = () => Math.random();
  const terR = r => ((D().N.terr || {})[r] || 'plain');
  const YQ = id => (S().YQ = S().YQ || {}, S().YQ[id] === undefined ? (S().YQ[id] = 20 + Math.floor(((id.charCodeAt(0) * 37 + id.length * 11) % 41))) : S().YQ[id]);
  EX.yq = YQ;
  const RB = () => (S().RB = S().RB || {});
  EX.rb = id => RB()[id] || null;
  EX.yq = id => YQ(id);   /* r3.826：435 新版探索卡用 */
  /* 每區一處試煉地 */
  const TRN = { '01': '望山台', '02': '沉根沼澤', '03': '狐社前庭', '04': '雷鳴高原', '05': '爐殿前庭', '06': '八岐試煉場', '07': '議事院前', '08': '鬼宴會場', '09': '紡織大廳', '10': '潮見舞台',
    '11': '傳聲石窟', '12': '立約殿', '13': '世界樹丘陵', '14': '壹岐・鬼窟古墓', '15': '無名之島・白骨海岸', '16': '奧林匹斯競技場', '17': '港外海岸', '18': '天京地底・陣眼', '19': '地下宮殿・陣法廳', '20': '天池冰面',
    '21': '古木內部・煉藥遺跡', '22': '崑崙深處・女媧伏羲殿', '23': '海市蜃樓綠洲', '24': '醉仙湖岸', '25': '妖界・壺心', '26': '蚩尤祭祀地', '27': '高原封印地', '28': '墨家機關谷', C: '古都・白天', D: '雪見舊神社', W: '海邊崖洞' };
  EX.trialSite = r => (D().RS[r] || []).find(id => D().S[id].n === TRN[r]) || null;
  EX.isTrial = id => EX.trialSite(D().S[id].r) === id;
  EX.trialLv = id => ((S().TRL || {})[id] || 0);

  /* ---------- 每回合 ---------- */
  EX.turn = function () { const s = S(), R = RB(), J = new Set();
    for (const id in s.X) { const x = s.X[id]; if (x.city && x.o && TK.bonus(x, 'secT') > 0) J.add(x.o + '|' + D().S[id].r); }   /* 有社寺的城：同區同勢力的據點妖氣漲得慢 */
    for (const id in s.X) { const x = s.X[id], r = D().S[id].r, v = YQ(id);
      s.YQ[id] = Math.min(100, v + 3 + (terR(r) === 'yokai' ? 3 : 0) - (x.o && J.has(x.o + '|' + r) ? 2 : 0)); }
    for (const id in R) { const b = R[id], x = s.X[id];
      if (!x.o) { delete R[id]; continue; }
      if (x.o !== pf() && rnd() < 0.25) { delete R[id]; for (const k in x.tr) x.tr[k] = Math.max(0, x.tr[k] - 1); continue; }   /* 電腦自己清 */
      if ((s.t - b.t0) % 6 === 5 && b.lv < 5) b.lv++;
      for (const c of TK.citiesOf(x.o)) if (D().S[c].r === D().S[id].r) s.X[c].dev.sec = Math.max(0, s.X[c].dev.sec - 1); }
    if (Object.keys(R).length < 4) for (const id in s.X) { const x = s.X[id]; if (!x.o || x.city || R[id] || (s.NB && s.NB[id] > s.t) || rnd() >= 0.01) continue;   /* 城裡不出 */ if (TK.ZONE && TK.citiesOf(x.o).some(c => TK.D.S[c].r === TK.D.S[id].r && TK.ZONE.fn(s.X[c], 'yokaiLow')) && rnd() < 0.6) continue;   /* 432 大社：同區作亂機率 −60% */
      R[id] = { k: YQ(id) >= 60 ? 'yokai' : 'bandit', lv: 1, t0: s.t }; if (x.o === pf()) { TK.log(id, { k: 'rb', rk: R[id].k }); const c = TK.citiesOf(pf()).find(q => D().S[q].r === D().S[id].r); if (c && c !== id) TK.log(c, { k: 'rb', rk: R[id].k, at: id }); }
      if (Object.keys(R).length >= 4) break; } };
  EX.incK = id => { const b = RB()[id]; return b ? 1 - 0.15 * b.lv : 1; };

  /* ---------- 可不可以去 ---------- */
  EX.can = function (id, m) { const s = S(), x = s.X[id], r = D().S[id].r, f = pf();
    if (m !== 'trial' && x.o && x.o !== f && !(TK.allied && TK.allied(f, x.o))) return '只能去自己或盟友的據點、無主之地';
    const ok = rr => (D().RS[rr] || []).some(q => s.X[q].o === f); if (!ok(r) && !(D().R[r].adj || []).some(ok)) return '這一區沒有補給';
    if (!s.F[f].cmd) return '命令不足'; if (!TK.freeHeroes(f).length) return '沒有可派的武將'; return true; };
  /* 波數：探索 5～8 波（妖氣、巢穴越高越多）、試煉 5＋等級（最多 10） */
  EX.waves = (id, m, lv) => (m === 'trial' ? Math.min(10, 5 + (lv || (EX.trialLv ? EX.trialLv(id) + 1 : 1))) : Math.min(8, 5 + Math.round(YQ(id) / 40) + (RB()[id] ? Math.round(RB()[id].lv / 2) : 0)));
  EX.foeTxt = (m, n) => (m === 'trial' ? n + ' 波' : n * (n + 9) + ' 隻');   /* 探索沒有波數：寫妖怪總數（跟 431 roamStep 同一個數） */
  EX.gainK = (id, m, n) => (m === 'trial' ? 3 : Math.min(5, 1 + Math.ceil(YQ(id) / 35) + (RB()[id] ? Math.round(RB()[id].lv / 2) : 0))) * 1.6 / Math.max(1, n);   /* 每波獎勵：波數變多，整趟約為原本的 1.6 倍（敵人總數約 3 倍、時間約 2 倍） */
  EX.kOf = (id, m, lv) => TK.wildK() * (m === 'trial' ? 0.7 + 0.3 * lv : 0.8 + YQ(id) / 125 + (RB()[id] ? RB()[id].lv * 0.08 : 0));
  /* 出發城：同區或相鄰區、兵最多的我方城 */
  /* 出發：探索隊走過去（地圖上看得到，路上會遇敵）；到了才開始探索，完了在那裡待 3～5 天再走回來 */
  EX.depart = function (bp) { const s = S(), f = pf(), path = TK.path(D().S[bp.src].r, D().S[bp.id].r, bp.src, bp.id); if (!path) return '到不了'; const a = { id: s.aid++, f, from: bp.src, tgt: bp.id, mode: 'exp', path, i: 0, H: bp.H.slice(), u: bp.u, tr: bp.tr, t: 0, d0: TK.day(), n0: TK.teams(bp.tr), p0: D().S[bp.src].xy.slice(), pos: 0, wait: 0, fx: D().N.mil.ration.base * 10, fd: D().N.mil.ration.base * 10, xp: { m: bp.m, lv: bp.lv, bag: bp.bag, pur: bp.pur || 'clr' } }; for (const h of bp.H) { s.H[h].arm = a.id; s.H[h].busy = 1; } s.A.push(a); return a; };
  EX.arrived = () => (S().A || []).find(a => a.f === pf() && a.mode === 'exp' && TK.aThere(a)) || null;
  EX.begin = function (a) { const bp = { k: 'exp', m: a.xp.m, id: a.tgt, H: a.H.slice(), u: a.u.filter(q => q.n || q.c), tr: a.tr, src: a.from, bag: a.xp.bag, lv: a.xp.lv, pur: a.xp.pur, a: 1, aid: a.id };
    if (TK.LIVE && TK.LIVE.fromExp) { TK.UI.V.pnl = null; TK.LIVE.fromExp(bp, (ev, r) => { if (TK.WAR) TK.WAR.live(ev, r); }); return; }
    const B = TK.BAT.start(bp); if (!B) return; TK.CTRL.begin(B); TK.WAR.cam = 0; TK.WAR.man = 0; TK.UI.V.pnl = { k: 'war' }; };
  const PUR = EX.PUR = { clr: ['清剿', '妖氣清掉、資源最多'], way: ['探路', '這一區和鄰區看得到敵情，三個月'], man: ['尋人', '找在野武將，最多四位'], sup: ['護糧', '糧多一倍、附近的城糧產 +20%，三個月不出賊'] };
  EX.srcOf = function (id) { { const f9 = pf(), W9 = TK.sitesOf(f9).filter(q => TK.freeHeroes(f9).some(n => S().H[n].at === q && !S().H[n].learn)).map(q => [q, TK.tripD(f9, q, id, 5) || (q === id ? 0 : 999)]).sort((a, b) => a[1] - b[1]); if (W9.length && W9[0][1] < 999) return W9[0][0]; }   /* 最近、有空閒武將的據點 */ const r = D().S[id].r, adj = new Set([r].concat(D().R[r].adj || [])), L = TK.sitesOf(pf()).filter(q => adj.has(D().S[q].r)).sort((a, b) => TK.teams(S().X[b].tr) - TK.teams(S().X[a].tr)); return L[0] || S().F[pf()].capId; };

  /* ---------- 戰鬥轉接（406、409） ---------- */
  EX.battleOf = p => ({ k: 'exp', m: p.m, r: D().S[p.id].r, site: p.id, A: { f: pf(), tr: p.tr, H: p.H, u: p.u, k: 1 }, B: { f: '', tr: {}, H: [], k: EX.kOf(p.id, p.m, p.lv) }, amb: '' });
  EX.init = function (S0) { const p = S0.p, n = EX.waves(p.id, p.m, p.lv), rb = RB()[p.id]; S0.ex = { w: -1, n, rest: 0, bag: p.bag || 0, kind: p.m === 'trial' ? 'yokai' : rb ? rb.k : YQ(p.id) >= 50 || terR(D().S[p.id].r) === 'yokai' ? 'yokai' : 'bandit', heal: 0.3 * (1 + 0.1 * TK.bonus(S().X[p.src], 'wdT')) };
    S0.tmax = (n * 150 + 60) * 60; EX.wave(S0); };
  EX.wave = function (S0) { const e = S0.ex, BT = TK.BAT, r = D().S[S0.p.id].r, w = ++e.w, last = w === e.n - 1, L = (D().YT[r] || D().YT.C || []);
    if (e.kind === 'yokai' && L.length) { const lo = L.filter(y => y.t < 3), hi = L.filter(y => y.t === 3), cnt = 2 + w + (S0.p.m === 'trial' ? Math.floor(S0.p.lv / 2) : 0);
      for (let i = 0; i < cnt; i++) BT._.ykFree(S0, 1, (lo.length ? lo : L)[(i + w) % (lo.length || L.length)].k, 1);
      if (last && hi.length) BT._.ykFree(S0, 1, hi[0].k, 2); }   /* 最後一波：大型妖怪頭目 */
    else { const sd = S0.side[1], add = (k, c) => { const u = sd.U.find(q => q.k === k); if (u) u.left += c; else sd.U.push({ n: '', k, left: c }); sd.t0 += c; };
      add('yari', 2 + w); add('yumi', 1 + Math.floor(w / 2)); if (w >= 1) add('tate', 1); if (last) { add('musha', 2); add('nin', 1); } } };
  /* 409 每格呼叫：敵方清空時回 true＝還有下一波（整備中） */
  EX.step = function (S0) { const e = S0.ex; if (e.w >= e.n - 1) return false;
    if (!e.rest) { e.rest = 600; for (const u of S0.men.concat(S0.gen)) if (u.side === 0 && u.hp > 0) u.hp = Math.min(u.max, u.hp + u.max * e.heal); S0.fx.push({ k: 'heal', txt: '整備', x: S0.F.x0 + 200, y: (S0.F.y0 + S0.F.y1) / 2, t: 0, life: 90 }); }
    if (--e.rest <= 0) { e.rest = 0; EX.wave(S0); } return true; };
  EX.bag = function (S0) { const e = S0.ex; if (!e || S0.done) return '不是探索'; if (e.bag <= 0) return '兵糧袋用完了'; e.bag--; for (const u of S0.men.concat(S0.gen)) if (u.side === 0 && u.hp > 0) u.hp = Math.min(u.max, u.hp + u.max * 0.25); return null; };

  /* ---------- 結果 ---------- */
  EX.resolve = function (p, res) { const s = S(), S0 = TK.BAT.b, e = S0 && S0.ex, n = e ? e.n : EX.waves(p.id, p.m, p.lv), win = res.win === 'A' && !(S0 && S0.done && S0.done.retreat), done = win ? n : Math.max(0, e ? e.w : 0), src = s.X[p.src], ev = [];
    const A9 = p.aid ? s.A.find(a => a.id === p.aid) : null, pur = p.m === 'trial' ? 'clr' : p.pur || 'clr';
    if (!A9) { for (const k in p.tr) src.tr[k] = (src.tr[k] || 0) + p.tr[k]; TK.addTr(src.tr, {}); }   /* 剩下的兵回城（探索隊在外面的：帶著兵走回去） */
    for (const k in res.dA || {}) { const wd = Math.floor(res.dA[k] / 2); if (wd > 0) (src.wd = src.wd || []).push([k, wd, 3]); }   /* 陣亡的一半進傷兵 */
    const dk = done * EX.gainK(p.id, p.m, n), fs = s.F[pf()], lv = p.m === 'trial' ? p.lv : Math.ceil(YQ(p.id) / 20), xk = 1 + (p.H || []).reduce((a2, h) => a2 + (TK.hv ? TK.hv(h, 'explore', 'x') : 0), 0), TG = { plain: ['gold', 'food'], river: ['food', 'gold'], forest: ['wood', 'stone'], harbor: ['gold', 'food'], snow: ['stone', 'iron'], desert: ['stone', 'iron'], yokai: ['iron', 'gold'], nordic: ['wood', 'iron'] }, tg = TG[terR(D().S[p.id].r)] || TG.plain, pk9 = pur === 'way' || pur === 'man' ? 0.4 : 1, gain = pur === 'sup' ? { food: Math.round(160 * dk * Math.max(1, lv) * xk) } : { [tg[0]]: Math.round(80 * dk * Math.max(1, lv) * xk * pk9), [tg[1]]: Math.round(40 * dk * xk * pk9) }, out = [], GN = [], IT2 = [], NW = [], OT = [];   /* r3.833：戰報分列——GN 資源、IT2 名物、NW 在野武將消息、OT 其他；out 是城史用的一句話 */   /* 獎勵看地形：平原金糧、山林木石、雪原荒漠石鐵… */   /* 特性「探險」「修驗」：探索獎勵加成 */
    if (p.m !== 'trial' || EX.trialLv(p.id) >= p.lv) for (const k in gain) if (gain[k]) { fs.res[k] = (fs.res[k] || 0) + gain[k]; out.push(TK.RN[k] + ' +' + gain[k]); GN.push(TK.RN[k] + ' +' + gain[k]); }
    p.H.forEach(h => TK.gainXp && TK.gainXp(h, Math.round(40 * dk) + (win ? 80 : 0)));
    if (p.m === 'trial') { if (win && EX.trialLv(p.id) < p.lv) { (s.TRL = s.TRL || {})[p.id] = p.lv; const rp = Math.round(TK.rpGain(pf()) * (0.5 + p.lv * 0.3)); if (TK.rpAdd) TK.rpAdd(pf(), rp); out.push('研發點 +' + rp); GN.push('研發點 +' + rp);
        const ld = p.H[0], h = s.H[ld]; if (h && TK.trCands) { const L = TK.trCands(ld, Math.max(h.lv, p.lv * 10)); if (L.length) { if (h.f === s.pf) (s.tro = s.tro || []).push({ n: ld, lv: h.lv, L }); else if (h.tr.length < (D().TR.max || 3)) h.tr.push(L[0]); out.push(ld + ' 有所領悟'); OT.push(ld + ' 有所領悟'); } } } }   /* 試煉的特性改成 3 選 1（跟等級特性同一個畫面） */
    else { const q = s.YQ[p.id]; s.YQ[p.id] = win ? 0 : Math.round(q * (1 - done / n)); if (win && RB()[p.id]) { delete RB()[p.id]; out.push('作亂平定'); OT.push('作亂平定'); const c = TK.citiesOf(pf()).find(q2 => D().S[q2].r === D().S[p.id].r); if (c) s.X[c].dev.sec = Math.min(TK.devCap('sec'), s.X[c].dev.sec + 8); }
      const cl = fs.clue && fs.clue.id === p.id && fs.clue.u >= s.t; if (cl && win) delete fs.clue;   /* 名物線索：這處探索打完必得名物；中途撤退還留著 */
      if (win && (cl || rnd() < 0.25 + lv * 0.05)) { const own = new Set((fs.items || []).concat(...Object.values(s.H).map(h => h.it || []))), rk = cl || rnd() < 0.15 + lv * 0.03 ? '名物' : '珍品', L = D().IT.list.filter(q2 => q2.r === rk && !own.has(q2.n) && !q2.src); if (L.length) { const it = L[Math.floor(rnd() * L.length)]; (fs.items = fs.items || []).push(it.n); out.push('得到「' + it.n + '」'); IT2.push(it.n); } } }
    if (win && TK.wildKnow) { const r0 = D().S[p.id] && D().S[p.id].r, R2 = new Set([r0].concat((D().R[r0] || {}).adj || [])); if (pur === 'man') for (const q of [...R2]) for (const z of (D().R[q] || {}).adj || []) R2.add(z); const L = Object.keys(s.H).filter(n => { const h = s.H[n]; return !h.f && !h.dead && !h.cap && h.at && D().S[h.at] && R2.has(D().S[h.at].r) && !TK.wildKnown(pf(), n); });   /* r3.823：探索帶回附近在野武將的消息 */
      for (let k = 0; k < (pur === 'man' ? 4 : 2) && L.length; k++) { const Q = L.filter(q => TK.wildReach(pf(), q)), n = (Q.length ? Q : L)[Math.floor(rnd() * (Q.length || L.length))]; L.splice(L.indexOf(n), 1);   /* 先給馬上能去拜訪的 */ TK.wildKnow(pf(), n); NW.push([n, s.H[n].at]); } if (NW.length) out.push('得知 ' + NW.map(q => q[0]).join('、') + ' 的下落'); }
    if (win && pur === 'way') { const r9 = D().S[p.id].r, F9 = s.F[pf()]; F9.sct = F9.sct || {}; for (const q of [r9].concat((D().R[r9] || {}).adj || [])) F9.sct[q] = s.t + 9; out.push('摸清附近的敵情'); OT.push('附近的敵情看得到，三個月'); }
    if (win && pur === 'sup') { (s.NB = s.NB || {})[p.id] = s.t + 9; const R9 = new Set([D().S[p.id].r].concat((D().R[D().S[p.id].r] || {}).adj || [])), c9 = TK.citiesOf(pf()).filter(q => R9.has(D().S[q].r)); for (const q of c9) { const x9 = s.X[q]; x9.buf = x9.buf || {}; x9.buf.foodK = { u: s.t + 9, v: 0.2 }; } out.push('糧道平安'); OT.push('附近的城糧產 +20%，三個月'); }
    if (!win && !(S0 && S0.done && S0.done.retreat)) p.H.forEach(h => { if (s.H[h]) s.H[h].hurt = s.t + 3; });   /* 打輸：負傷 3 回合 */
    if (A9) { const t9 = {}; TK.addTr(t9, p.tr); A9.tr = t9; A9.u = A9.u.map(q => Object.assign({}, q, { c: Math.min(q.c, t9[q.k] || 0) })); A9.pos = TK.aRoute(A9).tot; const g9 = TK.goBack(A9, s.X[A9.from].o === pf() ? A9.from : TK.nearestOwn(pf(), D().S[p.id].r), 0, 0); if (g9 && g9.mode === 'mv') g9.hold = win ? 3 + Math.min(2, Math.round(n / 4)) : 1; }
    else p.H.forEach(h => { if (s.H[h]) { s.H[h].busy = 1; s.H[h].arm = null; } });
    const lg = { k: 'exp', m: p.m, win, done, n, at: p.id, r: out.join('、'), hn: p.H[0] }; TK.log(p.src, lg); if (p.id !== p.src && s.X[p.id].city && s.X[p.id].o === pf()) TK.log(p.id, lg);
    ev.push({ k: 'exp', m: p.m, id: p.id, win, done, n, txt: out.join('、'), gn: GN, it: IT2, nw: NW, ot: OT }); return ev; };

  /* ---------- 出發面板（413 的資訊卡按鈕開） ---------- */
  const U = TK.UI, X = U.kit;
  U.ext.exp = function (p) { const s = S(), id = p.id, f = pf(), K = TK.KIT, P = K.P, trial = p.m === 'trial', lv = p.lv || Math.min(5, EX.trialLv(id) + 1), rb = RB()[id];
    if (!p.init) { p.init = 1; p.lv = lv; p.src = EX.srcOf(id); p.sel = TK.freeHeroes(f).slice(0, 1); p.tn = Math.min(5, TK.teams(s.X[p.src].tr)); p.bag = 1; }
    const title = trial ? '試煉　' + TK.MAP.siteName(id) : (rb ? (rb.k === 'yokai' ? '討伐妖怪巢穴　' : '討伐賊寨　') : '探索　') + TK.MAP.siteName(id), fr = X.frame(title, Math.min(700, G.LW - 30), G.LH - 24), x0 = fr.x + 18, W = fr.w - 36; let y = fr.y + 44;
    /* 敵情 */
    const n = EX.waves(id, p.m, p.lv), k = EX.kOf(id, p.m, p.lv); X.box(x0, y, W, 44, 'rgba(255,250,236,.7)', 'rgba(133,79,11,.3)', 4);
    if (trial) { G.txt('等級', x0 + 12, y + 14, 12, P.sub); for (let i = 1; i <= 5; i++) X.btn(x0 + 50 + (i - 1) * 40, y + 4, 36, 30, 'Lv' + i, () => { p.lv = i; }, { fs: 12, on: p.lv === i, off: i > EX.trialLv(id) + 1, why: '要先通過上一級' }); G.txt(EX.trialLv(id) ? '已通過 Lv' + EX.trialLv(id) : '尚未通過', x0 + 260, y + 15, 12, P.acc, 'left', G.FONT_S, 900); }
    else { G.txt('妖氣', x0 + 12, y + 14, 12, P.sub); K.bar(x0 + 46, y + 9, 150, 10, YQ(id) / 100); G.txt(String(YQ(id)), x0 + 204, y + 15, 12, P.ink, 'left', G.FONT, 900); if (rb) G.txt((rb.k === 'yokai' ? '妖怪巢穴' : '賊寨') + ' Lv' + rb.lv, x0 + 250, y + 15, 12, P.ng, 'left', G.FONT_S, 900); }
    G.txt('敵勢 ' + n + ' 波', x0 + 12, y + 33, 12, P.ink, 'left', G.FONT_S, 900); const st = Math.max(1, Math.min(5, Math.round((k - 0.6) / 0.35))); G.txt('強度 ' + '★'.repeat(st) + '☆'.repeat(5 - st), x0 + 100, y + 33, 12, '#b07a10', 'left', G.FONT_S, 900); y += 52;
    /* 武將：最多 3 名，第一位帶隊 */
    G.txt('武將', x0, y + 8, 12, P.ink, 'left', G.FONT_S, 900); G.txt(p.sel.length + '／3', x0 + W, y + 8, 12, P.acc, 'right', G.FONT, 900); y += 18; const L = TK.freeHeroes(f), cw = (W - 12) / 4;
    L.slice(0, 8).forEach((h, i) => { const on = p.sel.includes(h), cx = x0 + (i % 4) * (cw + 4), cy = y + Math.floor(i / 4) * 34; X.box(cx, cy, cw, 30, on ? 'rgba(201,164,92,.35)' : 'rgba(255,250,236,.7)', on ? '#b8352a' : 'rgba(133,79,11,.3)', 4);
      TK.PORT.draw(h, cx + 3, cy + 3, 24, 24); G.txt(X.fit(h, cw - 52, 12), cx + 32, cy + 15, 12, P.ink, 'left', G.FONT_S, 900); if (on) G.txt(p.sel[0] === h ? '帶隊' : '隨行', cx + cw - 6, cy + 15, 11, P.acc, 'right', G.FONT_S, 900);
      X.push({ x: cx, y: cy, w: cw, h: 30, t: 'eh' + i, f: () => { const j = p.sel.indexOf(h); if (j >= 0) p.sel.splice(j, 1); else if (p.sel.length < 3) p.sel.push(h); } }); });
    y += Math.ceil(Math.min(8, L.length) / 4) * 34 + 6;
    /* 兵、兵糧袋 */
    const src = s.X[p.src], have = TK.teams(src.tr); G.txt('帶兵', x0, y + 10, 12, P.ink, 'left', G.FONT_S, 900); G.txt(TK.MAP.siteName(p.src) + '　駐軍 ' + have + ' 隊', x0 + 50, y + 10, 12, P.sub, 'left');
    X.btn(x0 + W - 150, y, 32, 30, '−', () => { p.tn = Math.max(0, p.tn - 1); }, { fs: 13 }); G.txt(p.tn + ' 隊', x0 + W - 98, y + 11, 13, P.ink, 'center', G.FONT, 900); X.btn(x0 + W - 66, y, 32, 30, '＋', () => { p.tn = Math.min(5, have, p.tn + 1); }, { fs: 13 }); y += 28;
    G.txt('兵糧袋', x0, y + 10, 12, P.ink, 'left', G.FONT_S, 900); TK.KIT.icon('icon_food', x0 + 62, y + 10, 16); G.txt(String(p.bag * 300), x0 + 72, y + 11, 12, P.sub, 'left', G.FONT, 900);
    X.btn(x0 + W - 150, y, 32, 30, '−', () => { p.bag = Math.max(0, p.bag - 1); }, { fs: 13 }); G.txt(p.bag + ' 袋', x0 + W - 98, y + 11, 13, P.ink, 'center', G.FONT, 900); X.btn(x0 + W - 66, y, 32, 30, '＋', () => { p.bag = Math.min(3, p.bag + 1); }, { fs: 13 });
    const ok = EX.can(id, p.m), food = p.bag * 300, why = ok !== true ? ok : !p.sel.length ? '要選武將' : (s.F[f].res.food || 0) < food ? '糧不足' : null;
    X.sealBtn(fr.x + fr.w - 140, fr.y + fr.h - 54, 120, 42, '出發', () => { if (why) { X.toast(why); return; } EX.go(p); }, 14); if (why) G.txt(why, fr.x + fr.w - 150, fr.y + fr.h - 33, 12, P.ng, 'right', G.FONT_S, 900); };
  /* 出發：從出發城抽兵，開戰（親自操作） */
  EX.go = function (p) { const s = S(), f = pf(), src = s.X[p.src], tr = {}; let left = p.tn;
    for (const k of Object.keys(src.tr).sort((a, b) => src.tr[b] - src.tr[a])) { const c = Math.min(src.tr[k], left); if (c > 0) { tr[k] = c; src.tr[k] -= c; left -= c; } } TK.addTr(src.tr, {});
    const ks = Object.keys(tr), uu = p.sel.map((h, i) => ({ n: h, k: ks.length ? ks[i % ks.length] : 'musha', c: 0 }));   /* 每位武將帶一種兵；同種的兵給第一位帶這種兵的武將，沒人帶的另成一隊 */
    for (const k of ks) { const o = uu.find(q => q.k === k && q.n); if (o) o.c += tr[k]; else uu.push({ n: '', k, c: tr[k] }); }
    s.F[f].cmd--; s.F[f].res.food -= p.bag * 300; p.sel.forEach(h => { s.H[h].arm = 'exp'; });
    const bp = { k: 'exp', pur: p.pur, m: p.m || 'exp', id: p.id, H: p.sel.slice(), u: uu.filter(q => q.n || q.c), tr, src: p.src, bag: p.bag, lv: p.lv, a: 1 }; if (EX.depart) { TK.UI.V.pnl = null; const r9 = EX.depart(bp); X.toast(typeof r9 === 'object' ? '探索隊出發，' + TK.mdTxt(TK.day() + TK.eta(r9)) + ' 到' : r9); return; }
    if (TK.LIVE && TK.LIVE.fromExp) { TK.UI.V.pnl = null; TK.LIVE.fromExp(bp, (ev, r) => { if (TK.WAR) TK.WAR.live(ev, r); }); return; }   /* 本傳引擎（430／431） */
    const B = TK.BAT.start(bp); if (!B) return; TK.CTRL.begin(B); TK.WAR.cam = 0; TK.WAR.man = 0; TK.UI.V.pnl = { k: 'war' }; };
})();
}));

/* ■ 423_tk_intel
 * 說明    : 天下爭霸——情報與結局。
 *           情報：頂列「情報」鈕開 U.ext.intel（4 頁）；迷霧裡的勢力（沒有一區看得到）兵力、金糧顯示「？」。
 *           年表：S.CH＝[{ t, s }]（最多 200 筆）；403 回合結算把戰事（主城失守、滅亡、攻下城）、421 的大事件寫進來（TK.chron）。
 *           結局：TK.INTEL.check() 在回合結束前後檢查——我方據點全失＝滅亡；其他勢力都滅亡＝一統天下；到最後一回合＝五十年期滿（依領地數排名）。
 *             S.end＝{ k, rank }；結局畫面 U.ext.ending：結局圖（依我方文化換 _cn／_west）、結語、統計，回到標題／繼續看地圖。
 * 依賴    : 402、403、406、413（kit、頂列）、417（TK.rel／relOf）、421（大事件）
 */
G.MOD(3520, '423_tk_intel', (function () {
  'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, IN = TK.INTEL = {}, U = TK.UI, X = U.kit, K = TK.KIT, P = K.P, S = () => TK.S, D = () => TK.D, pf = () => TK.S.pf, M = () => TK.MAP, ctx = () => G.ctx;
  const fname = f => (f && D().FB[f] ? D().FB[f].n : '野怪');
  const alive = () => D().F.map(f => f.id).filter(f => S().F[f] && S().F[f].alive && TK.sitesOf(f).length);
  const cul = f => { const id = S().F[f] && S().F[f].capId, st = id ? M().rsty(D().S[id].r) : 'jp'; return st === 'jp' || st === 'cn' ? st : 'west'; };

  /* ---------- 年表 ---------- */
  TK.chron = function (e) { const s = S(); if (!s) return; let t = null; const fn = fname;
    if (typeof e === 'string') t = e;
    else if (e.k === 'fall') t = fn(e.f) + ' 滅亡';
    else if (e.k === 'move') t = fn(e.f) + ' 主城失守，遷往 ' + M().siteName(e.to);
    else if (e.k === 'siege' && e.win === e.a && s.X[e.id] && s.X[e.id].city) t = fn(e.a) + ' 攻下 ' + M().siteName(e.id) + (e.b ? '（原屬 ' + fn(e.b) + '）' : '');
    else if (e.k === 'awe' && e.ids.length) t = fn(e.a) + ' 威風大振，' + fn(e.b) + (e.fl ? ' 逃兵 ' + e.fl + ' 隊' : ' 民心動搖');
    if (!t) return; const L = s.CH || (s.CH = []); L.push({ t: s.t, s: t }); if (L.length > 200) L.splice(0, L.length - 200); };

  /* ---------- 統計 ---------- */
  const troops = f => TK.sitesOf(f).reduce((a, id) => a + TK.teams(S().X[id].tr), 0) + S().A.filter(q => q.f === f).reduce((a, q) => a + TK.teams(q.tr), 0);
  const seenF = f => { if (f === pf() || (TK.allied && TK.allied(pf(), f))) return true; if (!TK.visRegs) return true; const V = TK.visRegs(); return TK.sitesOf(f).some(id => V.has(D().S[id].r)); };
  const income = f => TK.factionIncome(f);
  IN.seen = f => seenF(f); IN.alive = alive;   /* r3.826：給 435 v2intel 用 */
  IN.stat = f => ({ city: TK.citiesOf(f).length, site: TK.sitesOf(f).length, tr: troops(f), hero: TK.heroesOf(f).length, gold: Math.floor(S().F[f].res.gold || 0), food: Math.floor(S().F[f].res.food || 0), get inc() { return income(f); } });   /* r3.826 效能：收入要用到才算（原本每格把每家的收入都算一次，後期一格 60 多毫秒） */

  /* ---------- 情報畫面 ---------- */
  const TABS = [['fac', '勢力一覽'], ['rank', '排行'], ['chron', '年表'], ['mine', '我方總覽']];
  U.ext.intel = function (p) { p.tab = p.tab || 'fac'; const f = X.frame('情報', Math.min(800, G.LW - 16), G.LH - 12), x0 = f.x + 16, W = f.w - 32, top = f.y + 40;
    TABS.forEach(([k, t], i) => X.btn(x0 + i * 112, top, 106, 32, t, () => { p.tab = k; U.V.sc = 0; }, { fs: 13, on: p.tab === k }));
    const y = top + 34, bot = f.y + f.h - 14; if (p.tab === 'fac') fac(x0, y, W, bot); else if (p.tab === 'rank') rank(x0, y, W, bot); else if (p.tab === 'chron') chron(x0, y, W, bot); else mine(x0, y, W, bot); };
  function head(x0, y, cols) { const c = ctx(); c.fillStyle = 'rgba(133,79,11,.14)'; c.fillRect(x0, y, cols.W, 20); cols.forEach(([t, x, a]) => G.txt(t, x0 + x, y + 10, 12, P.sub, a || 'left', G.FONT_S, 900)); }
  function fac(x0, y, W, bot) { const L = alive().sort((a, b) => (b === pf()) - (a === pf()) || TK.sitesOf(b).length - TK.sitesOf(a).length);
    const kx = Math.min(1, (W - 210) / 450), cX = v => Math.round(150 + (v - 150) * kx);   /* r3.825：欄位照寬度等比縮 */
    const C = [['勢力', 30], ['城', cX(200), 'center'], ['據點', cX(240), 'center'], ['兵力', cX(296), 'center'], ['武將', cX(350), 'center'], ['金', cX(420), 'center'], ['糧', cX(500), 'center'], ['關係', W - 50, 'center']]; C.W = W; head(x0, y, C); y += 22;
    const RH = 42; X.scrollBox(x0, y, W, bot - y, L.length * RH, oy => { L.forEach((g, i) => { const yy = y + i * RH - oy; if (yy + RH < y || yy > bot) return; const st = IN.stat(g), sn = seenF(g), fb = D().FB[g];
      if (g === pf()) { ctx().fillStyle = 'rgba(201,164,92,.18)'; ctx().fillRect(x0, yy, W, RH - 2); }
      M().crest(x0 + 16, yy + 20, 13, fb.col, M().crestOf(g)); G.txt(fb.n, x0 + 34, yy + 12, 14, P.ink, 'left', G.FONT_S, 900); G.txt(fb.lead || '', x0 + 34, yy + 29, 12, P.sub, 'left', G.FONT_S, 700);
      const v = (q, x) => G.txt(sn ? String(q) : '？', x0 + cX(x), yy + 20, kx < 0.9 ? 12 : 14, P.ink, 'center', G.FONT, 900);
      v(st.city, 200); v(st.site, 240); v(st.tr, 296); v(st.hero, 350); v(st.gold, 420); v(st.food, 500);
      if (g !== pf()) { const r = TK.relOf(pf(), g), fr = Math.round(TK.rel(pf(), g).fr), col = r.k === 'al' ? P.ok : r.k === 'war' ? P.ng : P.ink; G.txt(r.n + '　' + fr, x0 + W - 50, yy + 20, 12, col, 'center', G.FONT_S, 900); } }); }); }
  function rank(x0, y, W, bot) { const L = alive(), cats = [['領地', f => TK.sitesOf(f).length], ['兵力', f => troops(f)], ['收入', f => { const o = income(f); return o.gold + o.food; }], ['武將', f => TK.heroesOf(f).length]], cw = (W - 12) / 2;
    cats.forEach(([n, fn], ci) => { const cx = x0 + (ci % 2) * (cw + 12), cy = y + Math.floor(ci / 2) * ((bot - y) / 2); G.txt(n, cx, cy + 9, 13, P.ink, 'left', G.FONT_S, 900);
      const R = L.map(f => [f, seenF(f) ? fn(f) : null]).filter(q => q[1] !== null).sort((a, b) => b[1] - a[1]).slice(0, 5), mx = Math.max(1, ...R.map(q => q[1]));
      const all = L.map(f => [f, fn(f)]).sort((a, b) => b[1] - a[1]), rk = f => all.findIndex(q => q[0] === f) + 1;   /* r3.825：名次一律用天下名次（原本榜單用已知勢力排、右上用全部勢力排，同一家兩個名次） */
      R.forEach(([f, v], i) => { const yy = cy + 22 + i * 22, fb = D().FB[f], bw = (cw - 130) * v / mx; G.txt(rk(f) + '　' + fb.n, cx, yy + 8, 12, f === pf() ? P.acc : P.ink, 'left', G.FONT_S, 900);
        ctx().fillStyle = M().hexA(fb.col, 0.8); ctx().fillRect(cx + 92, yy + 2, Math.max(2, bw), 12); ctx().strokeStyle = 'rgba(60,40,20,.45)'; ctx().lineWidth = 1; ctx().strokeRect(cx + 92.5, yy + 2.5, Math.max(2, bw) - 1, 11); G.txt(String(Math.round(v)), cx + 98 + bw, yy + 8, 12, P.sub, 'left', G.FONT, 900); });
      const mr = rk(pf()); G.txt('我方　天下第 ' + mr + ' 名　' + Math.round(fn(pf())), cx + cw, cy + 9, 12, P.acc, 'right', G.FONT_S, 900); }); }
  function chron(x0, y, W, bot) { const L = (S().CH || []).slice(-30).reverse(), sea = D().N.seasons; if (!L.length) { G.txt('天下還算太平', x0 + W / 2, y + 40, 13, P.dim, 'center', G.FONT_S, 900); return; }
    const RH = 34; X.scrollBox(x0, y, W, bot - y, L.length * RH, oy => { L.forEach((e, i) => { const yy = y + i * RH - oy; if (yy + RH < y || yy > bot) return; if (i % 2 === 0) { ctx().fillStyle = 'rgba(133,79,11,.07)'; ctx().fillRect(x0, yy, W, RH); }
      G.txt(TK.timeTxt(e.t), x0 + 8, yy + 17, 13, P.sub, 'left', G.FONT, 900); G.txt(X.fit(e.s, W - 140, 14), x0 + 130, yy + 17, 14, P.ink, 'left', G.FONT_S, 900); }); }); }
  function mine(x0, y, W, bot) { const f = pf(), ids = TK.sitesOf(f).sort((a, b) => (S().X[b].city - S().X[a].city) || (S().X[b].cap ? 1 : 0) - (S().X[a].cap ? 1 : 0)), m = D().N.mil, tot = TK.mFac(f), up = TK.mUp(f);
    X.box(x0, y, W, 40, 'rgba(255,250,236,.75)', 'rgba(133,79,11,.3)', 4); const cw = W / 8, pay = TK.payOf ? TK.payOf(f) : 0;
    TK.RES.forEach((r, i) => { K.icon({ gold: 'icon_gold', food: 'icon_food', wood: 'icon_wood', stone: 'icon_stone', iron: 'icon_iron' }[r], x0 + i * cw + cw / 2, y + 12, 16); G.txt('+' + tot[r], x0 + i * cw + cw / 2, y + 30, 12, P.ink, 'center', G.FONT, 900); });
    G.txt('駐軍糧耗', x0 + 5 * cw + cw / 2, y + 12, 12, P.sub, 'center', G.FONT_S, 900); G.txt('−' + up, x0 + 5 * cw + cw / 2, y + 30, 12, P.ng, 'center', G.FONT, 900);
    G.txt('兵餉／月', x0 + 7 * cw + cw / 2, y + 12, 12, P.sub, 'center', G.FONT_S, 900); G.txt('−' + pay, x0 + 7 * cw + cw / 2, y + 30, 12, S().F[f].res.gold < pay ? P.ng : P.ink, 'center', G.FONT, 900);
    const net = tot.food - up; G.txt('糧淨收', x0 + 6 * cw + cw / 2, y + 12, 12, P.sub, 'center', G.FONT_S, 900); G.txt((net >= 0 ? '+' : '') + net, x0 + 6 * cw + cw / 2, y + 30, 12, net >= 0 ? P.ok : P.ng, 'center', G.FONT, 900); y += 48;
    const kx = Math.min(1, (W - 120) / 600), cX = v => Math.round(170 + (v - 170) * kx);   /* r3.825：欄位照寬度等比縮（原本固定座標，窄畫面「治安」疊到「鐵」） */
    const C = [['據點', 8], ['金', cX(260), 'center'], ['糧', cX(330), 'center'], ['木', cX(390), 'center'], ['石', cX(440), 'center'], ['鐵', cX(490), 'center'], ['駐軍', cX(560), 'center'], ['治安', W - 28, 'center']]; C.W = W; head(x0, y, C); y += 22;
    const RH = 32; X.scrollBox(x0, y, W, bot - y, ids.length * RH, oy => { ids.forEach((id, i) => { const yy = y + i * RH - oy; if (yy + RH < y || yy > bot) return; const x = S().X[id], o = TK.mInc(id);
      G.txt(X.fit(M().siteName(id) + (x.cap ? '　主城' : x.city ? '　分城' : ''), cX(260) - 40, 13), x0 + 8, yy + 16, 13, x.city ? P.ink : P.sub, 'left', G.FONT_S, 900);
      [['gold', 260], ['food', 330], ['wood', 390], ['stone', 440], ['iron', 490]].forEach(([r, cx]) => G.txt(o[r] ? String(o[r]) : '—', x0 + cX(cx), yy + 16, 13, o[r] ? P.ink : P.dim, 'center', G.FONT, 900));
      { const n = TK.teams(x.tr), cp = TK.garCap(x); G.txt(n + '／' + cp, x0 + cX(560), yy + 16, 12, n > cp ? P.ng : P.ink, 'center', G.FONT, 900); } if (x.city) G.txt(String(Math.round(x.dev.sec)), x0 + W - 28, yy + 16, 13, x.dev.sec < 30 ? P.ng : P.ink, 'center', G.FONT, 900); }); }); }

  /* ---------- 結局 ---------- */
  IN.check = function () { const s = S(); if (!s || s.end) return false; const f = pf(); let k = null, rank = 0;
    if (!TK.sitesOf(f).length || (s.F[f] && s.F[f].alive === false)) k = 'fall';
    else if (alive().length === 1) k = 'unify';
    else if (s.t >= TK.maxT() - 1) { k = '50y'; const L = alive().sort((a, b) => TK.sitesOf(b).length - TK.sitesOf(a).length); rank = L.indexOf(f) + 1; }
    if (!k) return false; s.end = { k, rank, t: s.t }; U.V.pnl = { k: 'ending' }; return true; };
  const END = { unify: ['天下一統', ['長年的戰火終於熄滅。', '{F}的旗幟插遍了天下每一座城。', '百姓們終於可以安心耕作、過日子了。']],
    '50y': ['五十年', ['五十年過去，天下仍未歸於一家。', '{F}在亂世中撐到了最後，', '{R}']],
    fall: ['落城', ['最後一座城也陷落了。', '{F}的旗幟倒在雨中，', '天下的故事，從此與我們無關了。']] };
  const RK = ['', '領地天下第一，聲名遠播。', '領地天下第二，仍是一方霸主。', '領地天下第三，保住了一席之地。'];
  U.ext.ending = function () { const s = S(), e = s.end; if (!e) { X.back(); return; } const c = ctx(), Wd = G.LW, Hh = G.LH, f = pf(), cu = cul(f), base = 'end_tk_' + (e.k === '50y' ? '50y' : e.k);
    let im = null; for (const n of cu === 'jp' ? [base] : [base + '_' + cu, base]) { const q = M().img(n, 'scene'); if (q && q._bad) continue; if (q && q.complete && q.naturalWidth) { im = q; break; } if (q && !q.complete) break; }
    if (X.reg()) U.V.pnlBox = { x: 0, y: 0, w: Wd, h: Hh }; c.fillStyle = '#0d0a08'; c.fillRect(0, 0, Wd, Hh); if (im) { const k = Math.max(Wd / im.naturalWidth, Hh / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k; c.drawImage(im, (Wd - w) / 2, (Hh - h) / 2, w, h); }
    const g = c.createLinearGradient(0, Hh * 0.35, 0, Hh); g.addColorStop(0, 'rgba(10,6,3,0)'); g.addColorStop(1, 'rgba(10,6,3,.9)'); c.fillStyle = g; c.fillRect(0, 0, Wd, Hh);
    const [title, lines] = END[e.k], v = { F: D().FB[f].n, R: RK[e.rank] || '領地第 ' + e.rank + ' 名，在史書上留下了一筆。' };
    c.font = `900 ${22 * G.FS()}px ${G.FONT_S}`; const tw = c.measureText(title).width + 56; X.box(Wd / 2 - tw / 2, G.SAFE.t + 16, tw, 40, 'rgba(26,15,12,.88)', '#c9a45c', 20); G.txt(title, Wd / 2, G.SAFE.t + 36.5, 22, '#f0d896', 'center', G.FONT_S, 900);
    let y = Hh - 150 - G.SAFE.b; { const bw = Math.min(560, Wd - 40), g2 = c.createLinearGradient(Wd / 2 - bw / 2, 0, Wd / 2 + bw / 2, 0); g2.addColorStop(0, 'rgba(8,5,3,0)'); g2.addColorStop(0.15, 'rgba(8,5,3,.72)'); g2.addColorStop(0.85, 'rgba(8,5,3,.72)'); g2.addColorStop(1, 'rgba(8,5,3,0)'); c.fillStyle = g2; c.fillRect(Wd / 2 - bw / 2, y - 18, bw, 23 * lines.length + 36); }
    lines.forEach(t => { G.txt(t.replace(/\{(\w)\}/g, (m, k) => v[k] || ''), Wd / 2, y, 15, '#f6ecd6', 'center', G.FONT_S, 900); y += 23; });
    const wins = (s.LG || []).filter(q => q.k === 'w' && q.e && q.e.win === f).length, st = IN.stat(f);
    y += 6; G.txt('經過 ' + (TK.year(e.t)) + ' 年　城 ' + st.city + '　據點 ' + st.site + '　武將 ' + st.hero + '　勝仗 ' + wins, Wd / 2, y, 12, '#e8c070', 'center', G.FONT_S, 900);
    if (e.pv) { G.txt('結局預覽', Wd - 16 - G.SAFE.r, G.SAFE.t + 36, 13, '#e8806c', 'right', G.FONT_S, 900); X.btn(Wd / 2 - 70, Hh - 46 - G.SAFE.b, 140, 34, '結束預覽', () => { delete s.end; U.V.pnl = null; }, { fs: 13, main: 1 }); return; }   /* r3.825：測試選單的結局只是預覽，不結束遊戲 */
    if (e.k === 'fall') { X.btn(Wd / 2 - 70, Hh - 46 - G.SAFE.b, 140, 34, '回到標題', () => { TK.exit(); }, { fs: 13, main: 1 }); return; }
    X.btn(Wd / 2 - 150, Hh - 46 - G.SAFE.b, 140, 34, '回到標題', () => { TK.exit(); }, { fs: 13 });
    X.btn(Wd / 2 + 10, Hh - 46 - G.SAFE.b, 140, 34, '繼續看地圖', () => { U.V.pnl = null; }, { fs: 13, main: 1 }); };
})();
}));

/* ■ 434_tk_news
 * 說明    : 天下爭霸——每回合的世界變化。
 *           天下動向 S.NW＝[{ t, k, a, b, id, r, imp, txt }]：別家的攻城、野戰、滅亡、遷城、結盟／停戰／毀約、地標落成、大事件。
 *             看得到細節＝鄰國、看得到的區、間諜／忍びの里；其他只收重大事（imp≥2），而且寫成「傳聞」、不寫兵數。
 *           傳聞：看不到的地方有大軍出征時，有機會聽到「某家在某地集結」（偶爾是假的）。
 *           大局連動：一家這回合攻下城，比它弱一半以下的鄰國——交戰中的有機會求和，沒交戰的友好度 +4；玩家打下城，弱鄰會派使者來（S.prop）。
 *           家臣具申 S.GS：回合開始時最多 3 件（治安、組合町差一棟、開發、忠誠、弱鄰可攻）；「准」直接執行。
 * 依賴    : 403（endTurn 呼叫 TK.NEWS.turn）、406、412、413（U.ext）、417、432
 */
G.MOD(3620, '434_tk_news', (function () {
  'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, N = TK.NEWS = {}, S = () => TK.S, D = () => TK.D, pf = () => TK.S.pf, rnd = () => TK.rnd(), H = n => TK.S.H[n];
  const fn = f => (f && D().FB[f] ? D().FB[f].n : '野怪'), sn = id => (TK.MAP && TK.MAP.siteName ? TK.MAP.siteName(id) : id), rn = r => (D().R[r] || {}).n || '';
  N.add = function (o) { const s = S(); if (!s) return; o.t = s.t; (s.NW = s.NW || []).push(o); if (s.NW.length > 80) s.NW.splice(0, s.NW.length - 80); };
  /* 看不看得到細節 */
  N.vis = function (e) { const me = pf(), nb = TK.neighbors ? TK.neighbors(me) : [], s = S();
    if ([e.a, e.b].some(f => f && nb.includes(f))) return true; if (e.r && TK.seen && TK.seen(e.r, me)) return true;
    const sp = s.F[me] && s.F[me].spyOn; if (sp && sp.u > s.t && (sp.f === e.a || sp.f === e.b)) return true; return !!(TK.ZONE && TK.ZONE.ffn(me, 'intelAll')); };
  const regOf = id => (id && D().S[id] ? D().S[id].r : null);
  /* ---------- 回合結算（403 endTurn 在戰事之後呼叫） ---------- */
  N.turn = function (war) { const s = S(), me = pf(); if (!s) return;
    for (const e of war || []) { if (e.a === me || e.b === me || e.f === me || e.by === me) continue;
      if (e.k === 'siege' && e.win === e.a) N.add({ k: 'cap', a: e.a, b: e.b, id: e.id, r: regOf(e.id), imp: s.X[e.id] && s.X[e.id].city ? 2 : 1, n: e.ta });
      else if (e.k === 'siege') N.add({ k: 'hold', a: e.a, b: e.b, id: e.id, r: regOf(e.id), imp: 1 });
      else if (e.k === 'field') N.add({ k: 'field', a: e.a, b: e.b, win: e.win, r: e.r, imp: 1, n: (e.ta || 0) + (e.tb || 0) });
      else if (e.k === 'awe' && e.ids.length) N.add({ k: 'awe', a: e.a, b: e.b, r: e.r, imp: 1, n: e.fl || 0 });
      else if (e.k === 'fall') N.add({ k: 'fall', a: e.f, imp: 2 });
      else if (e.k === 'move') N.add({ k: 'move', a: e.f, id: e.to, r: regOf(e.to), imp: 2 }); }
    N.momentum(war); N.rumor(); };
  /* 大局連動：攻下城的一方聲勢大漲 */
  N.momentum = function (war) { const s = S(), me = pf(), got = {};
    for (const e of war || []) if (e.k === 'siege' && e.win === e.a && e.a && s.X[e.id] && s.X[e.id].city) got[e.a] = (got[e.a] || 0) + 1;
    for (const A in got) { const P = TK.facPower(A), nb = TK.neighbors ? TK.neighbors(A) : [];
      for (const g of nb) { if (g === A || !s.F[g] || !s.F[g].alive || g === me) continue; if (TK.facPower(g) > P * 0.5) continue; const r = TK.rel(A, g), war2 = TK.relOf && TK.relOf(A, g).k === 'war' && !TK.peace(A, g);
        if (war2 && rnd() < 0.35) { const pay = Math.round(TK.truceCost(A) * 0.8);   /* v5：求和一定要付錢 */ if (A === me) { if (!(s.prop || []).some(q => q.f === g)) (s.prop = s.prop || []).push({ f: g, act: 'truce', t: s.t, deal: TK.DEAL ? TK.DEAL.offer(g, me, 'truce') : null }); }
          else if ((s.F[g].res.gold || 0) >= pay) { s.F[g].res.gold -= pay; s.F[A].res.gold += pay; r.tr = s.t + 36; N.add({ k: 'sue', a: g, b: A, imp: 2 }); } }
        else if (!war2) { r.fr = Math.min(100, (r.fr || 50) + 4); if (A === me && r.fr >= 60 && !TK.allied(A, g) && rnd() < 0.15 && !(s.prop || []).some(q => q.f === g)) (s.prop = s.prop || []).push({ f: g, act: 'ally', t: s.t, deal: TK.DEAL ? TK.DEAL.offer(g, me, 'ally') : null }); } } } };
  /* 傳聞：看不到的大軍出征 */
  N.rumor = function () { const s = S(), me = pf();
    for (const a of s.A || []) { if (a.f === me || a.rum || a.mode !== 'atk' || !a.tgt) continue; a.rum = 1; const r = TK.armyAt ? TK.armyAt(a) : null; if (!r || (TK.seen && TK.seen(r, me))) continue; if (TK.teams(a.tr) < 8 || rnd() > 0.45) continue;
      const fake = rnd() < 0.15, L = Object.keys(s.F).filter(g => g !== me && s.F[g].alive && TK.sitesOf(g).length), f2 = fake && L.length ? L[Math.floor(rnd() * L.length)] : a.f;
      N.add({ k: 'rumor', a: f2, r, imp: 2, rum: 1 }); } };
  /* 外部呼叫：外交、地標、大事件 */
  N.dip = (f, g, act) => { if (f === pf() || g === pf()) return; if (act === 'ally' || act === 'truce' || act === 'break' || act === 'trade') N.add({ k: 'dip_' + act, a: f, b: g, imp: act === 'trade' ? 1 : 2 }); };
  N.lm = (f, id, zid) => { if (f === pf()) return; N.add({ k: 'lm', a: f, id, r: regOf(id), z: zid, imp: 1 }); };
  N.big = (o) => N.add({ k: 'big', txt: o.txt, r: o.r || null, imp: 2 });
  /* 文字 */
  N.txt = function (e) { const v = e.vis !== undefined ? e.vis : N.vis(e), heard = !v ? '傳聞：' : '';
    switch (e.k) {
      case 'cap': return heard + fn(e.a) + ' 攻下 ' + fn(e.b) + ' 的 ' + sn(e.id) + (v && e.n ? '（' + e.n + ' 隊）' : '');
      case 'hold': return fn(e.b) + ' 守住 ' + sn(e.id) + '，' + fn(e.a) + ' 撤退';
      case 'field': return rn(e.r) + ' 野戰：' + fn(e.a) + ' 對 ' + fn(e.b) + '，' + fn(e.win) + ' 勝' + (v && e.n ? '（共 ' + e.n + ' 隊）' : '');
      case 'fall': return fn(e.a) + ' 滅亡';
      case 'move': return fn(e.a) + ' 主城失守，遷往 ' + sn(e.id);
      case 'sue': return fn(e.a) + ' 畏懼 ' + fn(e.b) + ' 的聲勢，遣使求和';
      case 'awe': return heard + fn(e.a) + ' 威風大振，' + fn(e.b) + (e.n ? ' 逃兵 ' + e.n + ' 隊' : ' 民心動搖');
      case 'rumor': return '傳聞：' + fn(e.a) + ' 似乎在' + rn(e.r) + '一帶集結兵力';
      case 'dip_ally': return heard + fn(e.a) + ' 與 ' + fn(e.b) + ' 結盟';
      case 'dip_truce': return heard + fn(e.a) + ' 與 ' + fn(e.b) + ' 停戰';
      case 'dip_break': return heard + fn(e.a) + ' 撕毀與 ' + fn(e.b) + ' 的同盟';
      case 'dip_trade': return fn(e.a) + ' 與 ' + fn(e.b) + ' 通商';
      case 'lm': return fn(e.a) + ' 的 ' + sn(e.id) + ' 落成「' + ((TK.ZONE && TK.ZONE.of(e.z)) || {}).ln + '」';
      case 'big': return e.txt || '';
    } return ''; };
  /* 這回合玩家看得到的動向：鄰國、看得到的、重大事件 */
  N.ofTurn = function (t) { const s = S(); return (s.NW || []).filter(e => e.t === t).map(e => Object.assign({}, e, { vis: e.rum ? false : N.vis(e) })).filter(e => e.vis || e.imp >= 2).sort((a, b) => (b.imp - a.imp) || (b.vis - a.vis)); };

  /* ---------- 家臣具申 ---------- */
  const SAY = { calm: ['恕臣直言，', '依臣之見，', ''], war: ['主公！', '機不可失，', ''], plot: ['臣有一計，', '暗中打聽到，', ''], guard: ['為保萬全，', '謹慎起見，', ''] };
  N.gushin = function () { const s = S(), me = pf(), fs = s.F[me]; if (!fs || !fs.alive) return; if (s.GSt === s.t && s.GS) return; const hs = TK.heroesOf(me).filter(n => !TK.isLord(n) && freeH(n)), L = [], used = new Set(); s.gsH = s.gsH || {};
    const fresh = (k, v, n) => { const h = s.gsH[k]; return !h || h[1] !== v || s.t - h[0] >= (n || 6); };   /* 同一件事、情況沒變：6 回合內不再提（開發類 3 回合） */
    /* 誰來提：能力好的機會大，但不是固定最高那位；人在當地的優先，最近提過的讓給別人 */
    const LP = s.gsP = s.gsP || {}, who = (si, at, ex) => { const C = hs.filter(n => !used.has(n) && n !== ex); if (!C.length) return null; const mx = Math.max(1, ...C.map(n => TK.hs(n)[si])), W = C.map(n => { const g = s.t - (LP[n] === undefined ? -99 : LP[n]); return Math.pow(TK.hs(n)[si] / mx, 3) * (at && H(n).at === at ? 1.8 : 1) * (g < 3 ? 0.05 : g < 6 ? 0.2 : g < 10 ? 0.55 : 1.2); }); let v = rnd() * W.reduce((a, b) => a + b, 0); for (let i = 0; i < C.length; i++) if ((v -= W[i]) <= 0) return C[i]; return C[C.length - 1]; };
    const pre = n => { const st = TK.hs(n), a = (H(n) || {}).amb || 50, P = st[1] >= 75 && a >= 55 ? 'war' : st[2] >= 75 ? 'plot' : st[0] >= 70 ? 'guard' : 'calm', A = SAY[P]; return A[Math.floor(rnd() * A.length)]; };   /* 依能力推個性（同 421 htype 的精神） */
    for (const c in s.dlq || {}) { const q = s.dlq[c], x = s.X[c]; if (!x || x.o !== me || !x.lord || q.t < s.t - 1 || !freeH(x.lord)) continue; used.add(x.lord); L.push({ n: x.lord, k: 'dlgo', id: q.tgt, c, v: q.n, txt: sn(c) + '兵馬齊備，' + sn(q.tgt) + '可取。出兵 ' + q.n + ' 隊，戰力約 ' + q.r.toFixed(1) + ' 倍，請准出陣。' }); }   /* 委任的城主請示出兵 */
    s.dlN = (s.dlN || []).filter(q => { const x = s.X[q.id]; return x && x.o === me && x.lord && s.t - q.t < 9; }); for (const q of s.dlN) { if (L.length >= 4) break; const x = s.X[q.id]; used.add(x.lord); L.push({ n: x.lord, k: 'dlask', id: q.id, v: q.t, txt: q.txt + '。' + sn(q.id) + '接下來該往哪裡，請主公示下。' }); }
    for (const id of TK.citiesOf(me)) { if (L.length >= 3) break; const x = s.X[id];
      { const lh = x.lord && H(x.lord); if ((!lh || lh.f !== me || lh.cap) && !x.cap && !Object.keys(s.H).some(q => s.H[q].f === me && s.H[q].mv && s.H[q].mv.lord && s.H[q].mv.to === id)) { const n = who(3); if (n && fresh('lord:' + id + ':', 1)) { used.add(n); L.push({ n, k: 'lord', id, txt: pre(n) + sn(id) + '還沒有城主，臣願前往坐鎮。' }); continue; } } }   /* r3.825：沒有城主的分城 */
      if (x.dev.sec < 50) { const n = who(3); if (n) { used.add(n); L.push({ n, k: 'dev', id, item: 'sec', txt: pre(n) + sn(id) + '治安只剩 ' + x.dev.sec + '，請讓臣去安撫民心。' }); continue; } }
      if (TK.ZONE && TK.ZONE.ready()) { let z = null, nx = null; if (TK.freeSlot(x) >= 0) for (const z2 of TK.ZONE.list()) { if (z2.need._adj || TK.ZONE.active(x, z2.id) || TK.ZONE.miss(x, z2) !== 1) continue; nx = TK.ZONE.place(id, z2); if (nx) { z = z2; break; } }   /* 說的那一棟、蓋的那一棟、位置都是同一份 */ if (z) { const k = D().N.bld[nx[0]].n; const n = who(3); if (n) { used.add(n); L.push({ n, k: 'zone', id, b: nx[0], tile: nx[1], txt: pre(n) + sn(id) + '只差一棟' + k + '就能成立' + z.n + '，臣願監工。' }); continue; } } } }
    if (L.length < 3) { const cp = fs.capId, lg = (s.LG || []).filter(e => e.k === 'store' && e.id === cp && e.t >= s.t - 1 && !(e.t <= (s.gsSt === undefined ? -1 : s.gsSt))).pop(), x = cp && s.X[cp];   /* r3.825：倉庫連續放不下＝建議蓋倉庫 */
      if (lg && x && x.city && !TK.qs(x).some(q => q.k === 'b' && (q.b === 'souko' || (q.i >= 0 && x.b[q.i] && x.b[q.i].k === 'souko'))) && TK.freeSlot(x) >= 0 && TK.CG && TK.CG.best) {   /* 已經在蓋倉庫就先等蓋好 */ const tile = TK.CG.best(cp, 'souko'), n = who(3), lost = Object.keys(lg.lost || {}).map(r => TK.RN[r] + ' ' + lg.lost[r]).join('、'); if (tile && n) { used.add(n); L.push({ n, k: 'zone', id: cp, b: 'souko', tile, lt: lg.t, txt: pre(n) + sn(cp) + '的倉庫放不下，前幾天白白損失' + lost + '。請讓臣加蓋一座倉庫。' }); } } }
    if (L.length < 3) for (const g in s.F) { if (L.length >= 3 || g === me || !s.F[g].alive) continue; const r = TK.rel(me, g), al = r.al > s.t, end = al ? r.al : r.tr > s.t ? r.tr : 0, lf = end - s.t; if (!end || lf > 4 || !fresh('renew:' + g + ':', end)) continue; const n = who(4); if (!n) break; used.add(n); L.push({ n, k: 'renew', id: g, v: end, act: al ? 'ally' : 'truce', txt: pre(n) + '與' + fn(g) + '的' + (al ? '同盟' : '停戰') + '剩 ' + TK.dLeft(end) + ' 日，' + '是否遣使續約？' }); }   /* 盟約、停戰快到期 */
    if (L.length < 3 && TK.mkSellGain) { const inc = TK.factionIncome(me), r = ['stone', 'iron', 'wood'].filter(q => (fs.res[q] || 0) < 600 && (inc[q] || 0) < 20 && fs.res.gold - TK.mkBuyCost(q, 600) > ((TK.reserve && TK.reserve(me).gold) || 0) + 800).sort((a, b) => (fs.res[a] || 0) - (fs.res[b] || 0))[0]; if (r && fresh('buy:' + r + ':', 1)) { const n = who(3); if (n) { used.add(n); L.push({ n, k: 'buy', id: r, q: 600, txt: pre(n) + TK.RN[r] + '只剩 ' + Math.floor(fs.res[r] || 0) + '，又沒有進項。請准臣以金 ' + TK.mkBuyCost(r, 600) + ' 買進 600。' }); } } }   /* 石、鐵、木見底又沒有產出 */
    /* 其他提案：每種各準備一件，最近提過的種類往後排；每種看不同的能力，提案的人自然會換 */
    { const K9 = s.gsK || {}, spk = n => (TK.hs(n)[1] >= 70 ? '末將' : '屬下'), foeR = new Set(Object.keys(s.X).filter(q => s.X[q].o && s.X[q].o !== me && !(TK.peace && TK.peace(me, s.X[q].o))).map(q => D().S[q].r)), front = q => { const r = D().S[q].r; return foeR.has(r) || (D().R[r].adj || []).some(z => foeR.has(z)); }, mine = TK.sitesOf(me), shuf = A => A.map(v => [rnd(), v]).sort((a, b) => a[0] - b[0]).map(q => q[1]);
      const P9 = {
        reward() { const low = TK.heroesOf(me).filter(n => !TK.isLord(n) && H(n).loy < 50).sort((a, b) => H(a).loy - H(b).loy)[0]; if (!low || fs.res.gold < 500) return null; const n = who(4, null, low); return n && { n, k: 'reward', t: low, txt: pre(n) + low + '近來心有不滿（忠誠 ' + H(low).loy + '），不如賞賜金 500。' }; },
        march() { const tg = N.weakTarget(); if (!tg) return null; const n = who(0, tg[1]); return n && { n, k: 'march', v: tg[2], id: tg[0], from: tg[1], txt: pre(n) + sn(tg[0]) + '守軍只有 ' + tg[2] + ' 隊，正是出兵的好時機。' }; },
        train() { const id = shuf(TK.citiesOf(me).filter(q => TK.heiei(s.X[q])))[0]; if (!id) return null; const NX = D().N.mil.xpNeed, tr = {}; for (const q of mine) for (const k in s.X[q].tr) tr[k] = (tr[k] || 0) + s.X[q].tr[k]; const k = Object.keys(tr).filter(q => tr[q] > 0 && fs.lv[q] < TK.lvCap(me, q) && fresh('train:' + id + ':' + q, fs.lv[q], 4)).sort((a, b) => tr[b] - tr[a])[0]; if (!k) return null; const n = who(0, id); return n && { n, k: 'train', id, item: k, v: fs.lv[k], txt: pre(n) + TK.ttName(k) + '還在 Lv' + fs.lv[k] + '，再 ' + Math.max(1, Math.round(NX[fs.lv[k]] - fs.xp[k])) + ' 經驗就能升級，' + spk(n) + '願去操練（這次約 +' + TK.trainGain(id, n) + '）。' }; },
        fort() { const id = shuf(mine.filter(q => front(q) && s.X[q].def && s.X[q].def.lv < TK.defCap(q) && fresh('fort:' + q + ':', s.X[q].def.lv))).sort((a, b) => s.X[a].def.lv - s.X[b].def.lv || s.X[b].city - s.X[a].city)[0], r = ['wood', 'stone', 'gold'].find(q => (fs.res[q] || 0) >= (q === 'gold' ? 2500 : 900)); if (!id || !r) return null; const n = who(2, id); return n && { n, k: 'fort', id, r, v: s.X[id].def.lv, txt: pre(n) + sn(id) + '緊鄰敵境，城防才 Lv' + s.X[id].def.lv + '。請撥' + TK.RN[r] + ' 500，' + spk(n) + '去加固。' }; },
        visit() { const L9 = Object.keys(s.H).filter(q => !H(q).f && TK.wildKnown(me, q) && TK.wildOk(me, q, 1) === true && fresh('visit:' + q + ':', 1)); const t = shuf(L9)[0]; if (!t || !TK.NEGO) return null; const n = who(4); return n && { n, k: 'visit', id: t, txt: pre(n) + t + '人在' + sn(H(t).at) + '，' + spk(n) + '想去拜訪，勸他來投。' }; },
        exp() { const EX = TK.EXP; if (!EX) return null; const id = mine.filter(q => EX.yq(q) >= 45 && EX.can(q, 'exp') === true && fresh('exp:' + q + ':', 1, 9)).sort((a, b) => EX.yq(b) - EX.yq(a))[0]; if (!id) return null; const n = who(1, id); return n && { n, k: 'exp', id, yq: EX.yq(id), txt: pre(n) + sn(id) + '一帶妖氣已有 ' + EX.yq(id) + '，請准' + spk(n) + '帶隊清剿。' }; },
        dev() { if (!fresh('devfill', 1, 3)) return null; for (const id of shuf(TK.citiesOf(me))) { const x = s.X[id], it = ['com', 'agr', 'tec'].filter(q => x.dev[q] !== undefined && x.dev[q] < TK.devCap(q)).sort((a, b) => x.dev[a] - x.dev[b])[0]; if (!it) continue; const n = who(3, id); return n && { n, k: 'dev', id, item: it, fill: 1, txt: pre(n) + sn(id) + '的' + TK.DEV[it][0] + '還有發展空間，' + spk(n) + '願往（約 +' + TK.devGain(x, it, n) + '）。' }; } return null; } };
      const W9 = { reward: 1.6, march: 1.3, visit: 1.2, exp: 1, train: 1, fort: 1, dev: 0.8 }, ord = Object.keys(P9).map(k => { const g = s.t - (K9[k] === undefined ? -99 : K9[k]); return [rnd() * W9[k] * (g < 3 ? 0.15 : g < 6 ? 0.45 : 1), k]; }).sort((a, b) => b[0] - a[0]);
      for (const [, k] of ord) { if (L.length >= 3) break; const q = P9[k](); if (q) { used.add(q.n); L.push(q); } } }
    s.GS = L; s.GSt = s.t; };
  /* 玩家看過這批提案：記下來，情況沒變就先不重提 */
  N.gsMark = function () { const s = S(); s.gsSeen = s.t; const M = s.gsH = s.gsH || {}; for (const q of s.GS || []) { M[q.fill ? 'devfill' : gKey(q)] = [s.t, q.v === undefined ? 1 : q.v]; (s.gsP = s.gsP || {})[q.n] = s.t; (s.gsK = s.gsK || {})[q.k] = s.t; if (q.lt !== undefined) s.gsSt = q.lt; } };
  N.weakTarget = function () { const s = S(), me = pf(), H9 = s.gsH || {}; let best = null;
    for (const id of TK.citiesOf(me)) { const x = s.X[id], my = TK.teams(x.tr); if (my < 15) continue; const r = D().S[id].r, adj = (D().R[r].adj || []).concat([r]);
      for (const tid in s.X) { const t = s.X[tid]; if (!t.o || t.o === me || TK.allied(me, t.o) || TK.truced(me, t.o) || !adj.includes(D().S[tid].r)) continue; const g = TK.teams(t.tr), h9 = H9['march:' + tid + ':']; if (h9 && s.t - h9[0] < 9 && g > h9[1] * 0.7) continue;   /* 同一個目標 9 回合內不重提，除非守軍明顯變少 */ if (g * 2 < my && (!best || g < best[2])) best = [tid, id, g]; } }
    return best; };
  const gKey = q => q.k + ':' + q.id + ':' + (q.item || q.b || q.t || '');
  const freeH = n => { const h = H(n); return !!(h && h.f === pf() && !h.busy && !h.arm && !h.cap && !h.dead && !(h.away > S().t) && !h.learn && !h.sup); };   /* r3.825：學習、請假、出征、被俘都不算有空 */
  N.gKey = gKey; N.freeH = freeH;
  /* 跳出前重新確認提案人有空；沒空就換同能力最高、有空的家臣代為提出 */
  N.recheck = function () { const s = S(); for (const q of s.GS || []) if (!q.done) { if (q.k === 'dlgo') { const t = s.X[q.id]; if (!t || t.o === pf() || (t.o && TK.peace && TK.peace(pf(), t.o)) || !freeH(q.n)) q.done = '情況已變'; } else if (q.k === 'visit' && (!H(q.id) || H(q.id).f || H(q.id).tried === s.t)) q.done = H(q.id) && H(q.id).f === pf() ? '已加入' : '已拜訪'; else if (q.k === 'exp' && TK.EXP && TK.EXP.yq(q.id) < q.yq) q.done = '已清剿'; }
    for (const q of s.GS || []) { if (q.done || q.k === 'dlask' || freeH(q.n)) continue; const si = { march: 0, train: 0, exp: 1, fort: 2, visit: 4, renew: 4, reward: 4 }[q.k] === undefined ? 3 : { march: 0, train: 0, exp: 1, fort: 2, visit: 4, renew: 4, reward: 4 }[q.k], alt = TK.heroesOf(pf()).filter(n => !TK.isLord(n) && freeH(n) && !(s.GS || []).some(o => o !== q && o.n === n && !o.done)).sort((a, b) => TK.hs(b)[si] - TK.hs(a)[si])[0];
      if (alt) q.n = alt; else q.done = '無人可派'; }
    for (const q of s.GS || []) if (q.k === 'renew' && !q.done) { const r = TK.rel(pf(), q.id), e9 = r.al > s.t ? r.al : r.tr > s.t ? r.tr : 0; if (e9 !== q.v) q.done = e9 > q.v ? '已續約' : '已失效'; }
    for (const q of s.GS || []) if (q.k === 'march' && !q.done && (s.A || []).some(a => a.f === pf() && a.tgt === q.id)) q.done = '已出陣'; };
  N.run = function (q) { const me = pf(); if (q.k === 'dlask') { const s = S(); s.dlN = (s.dlN || []).filter(z => z.id !== q.id); q.done = '已答覆'; TK.UI.V.pnl = { k: 'v2deleg', id: q.id, tab: 'war', back: { k: 'gushin' } }; return 'open'; } if (!freeH(q.n)) return '這名家臣已經在忙了'; if (q.k === 'dlgo') { const a = TK.dlGo(me, q.c, q.id); if (a && typeof a === 'object') { delete S().dlq[q.c]; return true; } return a; }
    if (q.k === 'dev') return TK.dev(me, q.id, q.item, q.n);
    if (q.k === 'zone') return TK.build(me, q.id, 0, q.b, 0, q.tile, q.n);
    if (q.k === 'train') return TK.train(me, q.id, q.item, q.n); if (q.k === 'fort') return TK.fortify(me, q.id, q.r, 500, q.n);
    if (q.k === 'visit') { const kn = (H(q.id).kn || {})[me], r = TK.TRIP.send('visit', q.n, (kn && kn.at) || H(q.id).at, { t: q.id }); return typeof r === 'object' ? true : r; } if (q.k === 'exp') { TK.UI.V.pnl = { k: 'v2exp', id: q.id, who: q.n, back: { k: 'gushin' } }; return 'open'; }
    if (q.k === 'reward') return TK.reward(me, q.t, 'g500'); if (q.k === 'buy') return TK.mkBuy(me, q.id, q.q);
    if (q.k === 'renew') { const r = TK.TRIP.send('dip', q.n, S().F[q.id].capId, { g: q.id, act: q.act }); return typeof r === 'object' ? true : r; }
    if (q.k === 'lord') { if (H(q.n).at === q.id) return TK.setLord(me, q.id, q.n); const r = TK.moveHero(me, q.n, q.id); if (r === true) H(q.n).mv.lord = 1; return r; }   /* 人在別處：先赴任，到了自動就職 */
    if (q.k === 'march') { TK.UI.V.pnl = { k: 'march', tgt: q.id, u: [], from: q.from, back: { k: 'gushin' } }; return 'open'; } return '無法執行'; };   /* r3.825：取消編成回到具申；真的出陣才算已准 */

  /* ---------- 畫面：天下動向、家臣具申（413 下回合開頭依序跳出） ---------- */
  N.gsCount = () => { const s = S(); if (!s) return 0; const no = s.gsNo || {}; return (s.GS || []).filter(q => !q.done && !(no[gKey(q)] > s.t)).length; };   /* r3.826：天下圖待辦墨籤用 */
  /* 每回合不再固定跳：別家的大事併進戰報（413 endTurn0），其他消息從左側「動向」看；家臣具申只在每季第一回合或急事（沒有城主、治安低於 35）自動跳，平常從左側「具申」看 */
  N.big = () => { const s = S(), me = pf(); return s ? N.ofTurn(s.t - 1).filter(e => e.imp >= 2 && e.a !== me && e.b !== me).slice(0, 6).map(q => ({ k: 'nw', q })) : []; };
  N.nwCount = () => { const s = S(); return s && s.nwSeen !== s.t ? N.ofTurn(s.t - 1).length : 0; };
  N.pending = function () { const s = S(); if (!s || s.end || s.gsSeen === s.t || (s.pend || []).length) return null; N.gushin(); N.recheck(); const no = s.gsNo || {}, L = (s.GS || []).filter(q => !q.done && !(no[gKey(q)] > s.t)), sea = Math.max(1, Math.round((D().N.turnsPerYear || 36) / 4)), ur = s.gsUr || (s.gsUr = {}), hot = L.filter(q => (q.k === 'lord' || q.k === 'renew' || q.k === 'dlgo' || q.k === 'dlask' || (q.k === 'dev' && q.item === 'sec' && s.X[q.id].dev.sec < 35)) && !(ur[gKey(q)] > s.t)); s.gsSeen = s.t; if (!L.length || !(hot.length || s.t % sea === 0)) return null; for (const q of hot) ur[gKey(q)] = s.t + 9; return 'gushin'; };   /* 等待決戰鬥都打完才排建議；按過「不准」的同一件 18 回合內不再提 */
  (function wait() { if (!TK.UI || !TK.UI.ext || !TK.UI.kit) return G.WAIT(wait, 100); ui(); })();
  function ui() { const U = TK.UI, X = U.kit, C = X.C, ctx = () => G.ctx;
    const KC = { cap: '#b8352a', fall: '#4a2a5a', move: '#9a5a10', sue: '#3b6d11', awe: '#b8352a', rumor: '#7a7468', dip_ally: '#3a6a9a', dip_truce: '#3b6d11', dip_break: '#b8352a', dip_trade: '#3b6d11', lm: '#854f0b', big: '#6a4a20', field: '#9a3a22', hold: '#5a6a3a' };
    const crest = (f, x, y, r) => { if (f && D().FB[f] && TK.MAP && TK.MAP.crest) TK.MAP.crest(x, y, r, D().FB[f].col, TK.MAP.crestOf ? TK.MAP.crestOf(f) : null); };
    U.ext.news = function (p) { const s = S(); s.nwSeen = s.t; const L = p.L || (p.L = N.ofTurn(s.t - 1)), f = X.frame('天下動向　' + TK.timeTxt(s.t - 1), Math.min(620, G.LW - 30), G.LH - 24), x0 = f.x + 14, W = f.w - 28, top = f.y + 40, RH = 46, hh = f.y + f.h - 52 - top;
      p.sc = Math.max(0, Math.min(p.sc || 0, L.length * RH - hh)); X.clip(x0 - 4, top, W + 8, hh, () => L.forEach((e, i) => { const yy = top + i * RH - p.sc; if (yy + RH < top || yy > top + hh) return;
        X.box(x0, yy + 2, W, RH - 6, e.vis ? 'rgba(255,250,236,.85)' : 'rgba(236,228,212,.7)', 'rgba(133,79,11,.3)', 6); ctx().fillStyle = KC[e.k] || '#6a4a20'; ctx().fillRect(x0, yy + 2, 5, RH - 6);
        crest(e.a, x0 + 24, yy + RH / 2 - 1, 13); if (e.b) crest(e.b, x0 + 52, yy + RH / 2 - 1, 13); const tx = x0 + (e.b ? 74 : 46);
        G.txt(X.fit(N.txt(e), W - (tx - x0) - 70, 13), tx, yy + RH / 2 - 1, 13, e.vis ? C.ink : C.sub, 'left', G.FONT_S, 900); if (e.imp >= 2) G.txt('大事', x0 + W - 12, yy + RH / 2 - 1, 11, '#b8352a', 'right', G.FONT_S, 900);
        if (e.r && D().R[e.r]) X.push({ x: x0, y: yy + 2, w: W, h: RH - 6, t: 'nw' + i, f: () => { U.V.pnl = null; U.V.scr = 'world'; TK.MAP.focus([D().R[e.r].xy], 1.6); } }); }));
      if (L.length * RH > hh) { const bh = Math.max(20, hh * hh / (L.length * RH)), by = top + (hh - bh) * (p.sc / Math.max(1, L.length * RH - hh)); ctx().fillStyle = 'rgba(133,79,11,.45)'; ctx().fillRect(x0 + W + 2, by, 3, bh); }
      X.btn(f.x + f.w - 124, f.y + f.h - 44, 110, 34, '知道了', () => { U.V.pnl = null; }, { main: 1, fs: 14 }); if (L.length * RH > hh) { X.btn(f.x + 14, f.y + f.h - 44, 70, 34, '▲', () => { p.sc = Math.max(0, (p.sc || 0) - RH * 3); }, { fs: 13 }); X.btn(f.x + 92, f.y + f.h - 44, 70, 34, '▼', () => { p.sc = (p.sc || 0) + RH * 3; }, { fs: 13 }); } };
    U.ext.gushin = function (p) { const s = S(); if (s.gsSeen !== s.t) N.gsMark(); N.recheck(); const no = s.gsNo || {}, L = (s.GS || []).filter(q => !(no[gKey(q)] > s.t) || q.done); if (!L.length) { U.V.pnl = null; return; } const f = X.frame('家臣具申', Math.min(620, G.LW - 30), Math.min(G.LH - 24, 92 + L.length * 86)), x0 = f.x + 14, W = f.w - 28;
      L.forEach((q, i) => { const yy = f.y + 42 + i * 86; X.box(x0, yy, W, 78, q.done ? 'rgba(236,228,212,.6)' : 'rgba(255,250,236,.85)', 'rgba(133,79,11,.3)', 6);
        if (TK.PORT && TK.PORT.draw) TK.PORT.draw(q.n, x0 + 8, yy + 7, 64, 64); G.txt(q.n, x0 + 82, yy + 18, 14, C.gold, 'left', G.FONT_S, 900); X.para(q.txt, x0 + 82, yy + 36, W - 82 - 180, 13, q.done ? C.sub : C.ink, 18);
        if (q.done) { G.txt(q.done, x0 + W - 12, yy + 39, 13, q.done === '已准' ? C.ok : C.sub, 'right', G.FONT_S, 900); return; }
        X.btn(x0 + W - 168, yy + 22, 76, 34, '准', () => { const r = N.run(q); if (r === 'open') return; if (r === true) { q.done = '已准'; X.toast('已交給 ' + q.n); } else X.toast(typeof r === 'string' ? r : '無法執行'); }, { main: 1, fs: 14 });
        X.btn(x0 + W - 86, yy + 22, 76, 34, '不准', () => { q.done = '不准'; (s.gsNo = s.gsNo || {})[gKey(q)] = s.t + 18; }, { fs: 14 }); });
      X.btn(f.x + f.w - 124, f.y + f.h - 44 + 0, 110, 34, '退下', () => { U.V.pnl = null; }, { fs: 14 }); };
  }
})();
}));

/* ■ 419_tk_city_ui
 * 說明    : 天下爭霸——城內畫面。邏輯在 420（TK.CG）。面板登記在 TK.UI.ext.city。
 *           場景（原圖 2880×1728，鏡頭 p.cam＝{x,y,z}：畫面中央對準的原圖座標與縮放）：
 *             底圖 2880×1728（四周鏡像補滿）→ 每圈地表（地表階 1–4）→ 範圍外壓暗 → 湖 → 大手道、小路、城外道路 → 冬天積雪疊色 →
 *             依地基 y 排序：地形格、町屋、空地樁、建築、本丸、城牆（1–3 道，沿格子邊，城門在大手道上；轉角塔；天然屏障處不蓋）、主街擺設、行人 → 黃昏疊色與燈火 → 雪 → 名牌 → 選取框、城名直條。
 *           素材：a/tk/cg（城內俯視素材三批 431 件；meta.json＝畫布、錨點、有效範圍）。底圖 city_base_<地形>、地表 ground_<jp|cn|west|gr>_1–4、道路 road_*_1–3、建築 city_<類>_<文化>_1–3、町屋 city_house_*、本丸 city_keep_*_1–5、牆 wall_*（seg／seg_br／post／gate／gate_br）、地形 tile_*、擺設 prop_*、行人 walker_*、船 boat_*；平面材質以 256 px＝一格貼成等角。
 *           操作：單指拖曳平移（放開有慣性）、雙指／滾輪縮放；點格子選取→右側面板滑出；左側圓鈕：開發、城主、小路（小路模式點格子鋪／拆）。
 *           .bg(p) 子面板開著時照畫場景；.pan／.zoom／.rel 由 413 的輸入呼叫。
 * 依賴    : 402（TK.MAP）、404（城內邏輯）、407（TK.PORT）、408（TK.KIT）、413（TK.UI.kit／ext）、420（TK.CG）
 */
G.MOD(3650, '419_tk_city_ui', (function () {
  'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, U = TK.UI, K = TK.KIT, X = U.kit, P = K.P;
  const S = () => TK.S, D = () => TK.D, pf = () => TK.S.pf, ctx = () => G.ctx, M = () => TK.MAP, CG = () => TK.CG;
  const SW = 2880, SH = 1728, NN = () => CG().NN, CC = () => CG().C, CK = () => CG().CK;   /* r3.819：17×17 */
  const ART = { chaya: 'chaya', jinja: 'jinja', iyaku: 'iyaku', yagura: 'yagura', shinobi: 'shinobi', umaya: 'umaya', kawara: 'kawara', shuku: 'shuku', souko: 'warehouse', heiei: 'barracks', kobo: 'workshop', kenkyu: 'academy', kojo: 'training', minato: 'port', ta: 'field', ichi: 'market', bassai: 'lumber', ishi: 'quarry', kaji: 'forge', shuren: 'shuren' };   /* 修練所：r3.818.2 換上專屬圖 city_shuren_* */
  const EF = { chaya: '武將忠誠、登用', jinja: '治安', iyaku: '傷兵歸隊', yagura: '城防經驗、預警', shinobi: '偵察、計略', umaya: '補兵加快', kawara: '工期、修牆', shuku: '金、浪人來訪', souko: '倉庫儲量', heiei: '徵兵上限、訓練', kobo: '攻城器具等級', kenkyu: '研究點數、研發欄位', kojo: '學習特性、訓練', minato: '航路、港口通商', ta: '農業點', ichi: '商業點', bassai: '木材產量', ishi: '石材產量', kaji: '鐵產量', shuren: '武將能力修練' };
  const TRN = { water: '靠水', mount: '靠山', wood: '靠林', street: '主街', hill: '高台', mine: '鄰近礦山', quarry: '鄰近石場', onsen: '鄰近溫泉' };
  const TEF = { forest: '鄰格的伐木所有加成', bamboo: '鄰格的伐木所有加成', hill: '蓋在上面的研究所、兵營有加成', rock: '鄰格算靠山；擋在城牆外就是天然屏障', mine: '範圍內的鍛冶場鐵 +30%', quarry: '範圍內的石切場石材 +30%', lake: '鄰格算靠水；擋在城牆外就是天然屏障', onsen: '鄰格兵營、校場的傷兵恢復較快' };
  let PW = 272;   /* r3.826：側欄寬度照畫面寬（300～380），和卷軸卡同一套紙框 */
  const RI = { gold: 'icon_gold', food: 'icon_food', wood: 'icon_wood', stone: 'icon_stone', iron: 'icon_iron' };
  const num = v => (v >= 100000 ? Math.round(v / 10000) + '萬' : v >= 10000 ? (Math.floor(v / 1000) / 10) + '萬' : String(Math.floor(v)));
  const sty = id => M().rsty(D().S[id].r);

  /* 右側詳情窗開著？關掉它 */
  const SBX = () => 4 + Math.round(G.SAFE.l * 0.6);   /* 左側欄：安全區只讓 6 成（瀏海、相機孔只在一小段），不再空一大塊 */
  const paneOpen = p => !!(p.sel || p.tab !== 'b' || p.mode === 'build' || p.mode === 'move');
  const closePane = p => { p.sel = null; p.tab = 'b'; p.mode = null; p.cf = null; p.wp = null; };
  function xBtn(x, y, s, f) { if (TK.U2 && TK.U2.draw('u2_btn_close_red', x, y, s, s)) {} else if (!K.fix('ui_btn_close', x, y, s, s)) X.box(x, y, s, s, '#1a0f0c', '#c9a45c', s / 2); G.txt('×', x + s / 2, y + s / 2 + 1, s * 0.55, '#efe6d2', 'center', G.FONT, 900); const hx = Math.max(0, x - 8), hy = Math.max(0, y - 8); X.push({ x: hx, y: hy, w: Math.min(G.LW, x + s + 8) - hx, h: Math.min(G.LH, y + s + 8) - hy, t: '×', f }); }   /* 按得到的範圍不超出畫面 */
  /* 這一格只有說明、沒有可做的事（詳情窗縮成小卡） */
  function light(p) { if (!p.sel || p.mode || p.tab !== 'b') return false; const id = p.id, x = S().X[id], cg = CG(), [i, j] = cg.unkey(p.sel); if (cg.d(i, j) <= 1) return false; const bi = cg.bAt(x)[p.sel]; if (bi !== undefined && bi >= 0) return false; if (bi === -3 || bi === -2) return true;
    const t = cg.terAt(id, i, j); if (t && t !== 'hill') return !(t === 'forest' || t === 'bamboo'); if (cg.isRoad(x, i, j)) return true; return false; }
  /* ---------- 鏡頭 ---------- */
  function fitZ(p) { const x = S().X[p.id], R = CG().R(x); return Math.max(0.24, Math.min(1.2, (G.LH - 70) / ((4 * R + 2) * 48 + 140))); }
  function cam(p) { if (!p.cam) p.cam = { x: 1440, y: 864 - 30, z: fitZ(p) }; const c = p.cam, x = S().X[p.id], R = CG().R(x), Rv = CG().reach(x), hw = (Rv + 1.5) * 96, hh = (Rv + 1.5) * 48 + 80;
    c.z = Math.max(0.22, Math.min(1.6, c.z)); c.x = Math.max(1440 - hw, Math.min(1440 + hw, c.x)); c.y = Math.max(864 - hh, Math.min(864 + hh, c.y));
    const vw = G.LW - (p.sel || p.tab !== 'b' || p.mode === 'build' || p.mode === 'move' ? PW : 0); return { z: c.z, ox: vw / 2 - c.x * c.z, oy: (G.LH + 20) / 2 - c.y * c.z }; }
  const sx = (q, x) => q.ox + x * q.z, sy = (q, y) => q.oy + y * q.z;
  const tileS = (q, i, j) => { const [x, y] = CG().pos(i, j); return [sx(q, x), sy(q, y)]; };
  const toUV = (q, X0, Y0) => { const mx = (X0 - q.ox) / q.z, my = (Y0 - q.oy) / q.z, a = (mx - 1440) / 96, b = (my - CG().Y0) / 48; return [(a + b) / 2, (b - a) / 2]; };

  /* ---------- 俯視素材（a/tk/cg：底圖、地表、道路、建築、城牆、地形、擺設、行人；meta.json＝畫布寬高、錨點、有效範圍） ---------- */
  const CI = {}, ci = n => { let i = CI[n]; if (!i) { i = CI[n] = new Image(); i.src = 'a/tk/cg/' + n + '.webp?v=' + G.VER; } return i.complete && i.naturalWidth ? i : null; };
  let META = {}; fetch('a/tk/cg/meta.json?v=' + G.VER).then(r => r.json()).then(j => { META = j; }).catch(() => {});
  const GC = st => (st === 'no' || st === 'go' ? 'west' : st), EW = st => (st === 'jp' || st === 'cn' ? 'east' : 'west');
  const tierOf = lv => (lv >= 4 ? 3 : lv >= 2 ? 2 : 1);
  const PHA = { chaya: 'market', jinja: 'academy', iyaku: 'warehouse', yagura: 'training', shinobi: 'house', umaya: 'barracks', kawara: 'forge', shuku: 'market' };   /* 新建築的圖到之前先借用 */
  const bName = (k, st, lv) => { const n = 'city_' + ART[k] + '_' + st + '_' + tierOf(lv); return META[n] || !PHA[k] ? n : 'city_' + PHA[k] + '_' + st + '_' + tierOf(lv); };
  /* 房屋往格子中心縮，格與格之間空出小道：民居縮最多、建築縮一點、本丸不縮 */
  const HSC = 0.72, BSC = 0.86;
  /* 空出來的小道：有房子的格子四邊（主街、本丸除外）。只是畫面，不算道路加成 */
  function alleys(p, x) { const cg = CG(), T = cg.houses(p.id).concat((x.b || []).filter(b => b && b.t).map(b => b.t)), sig = T.join(); if (p._al && p._al.sig === sig) return p._al.seg; const O = new Set(), seg = []; for (const k of T) { const [i, j] = cg.unkey(k); if (cg.d(i, j) > cg.R(x)) continue; for (const e of [[i - 0.5, j - 0.5, i + 0.5, j - 0.5], [i - 0.5, j + 0.5, i + 0.5, j + 0.5], [i - 0.5, j - 0.5, i - 0.5, j + 0.5], [i + 0.5, j - 0.5, i + 0.5, j + 0.5]]) { const q = e.join(); if (!O.has(q)) { O.add(q); seg.push(e); } } } p._al = { sig, seg }; return seg; }
  /* 依錨點畫；o.cb＝改用有效範圍的底部中央當定位點（小擺設）；o.fl＝水平鏡像 */
  function put(q, n, x, y, o) { const im = ci(n); if (!im) return null; o = o || {}; const m = META[n], sc = (o.sc || 1) * q.z, c = ctx(), X0 = sx(q, x), Y0 = sy(q, y);
    let ax = m ? m[2] : im.naturalWidth / 2, ay = m ? m[3] : im.naturalHeight * 0.8; if (o.cb && m) { ax = m[4] + m[6] / 2; ay = m[5] + m[7]; }
    c.save(); if (o.al !== undefined) c.globalAlpha = o.al; c.translate(X0, Y0); if (o.fl) c.scale(-1, 1); c.drawImage(im, -ax * sc, -ay * sc, im.naturalWidth * sc, im.naturalHeight * sc); c.restore();
    if (!m) return null; let bx = (m[4] - ax) * sc; const bw = m[6] * sc; if (o.fl) bx = -bx - bw; const r = [X0 + bx, Y0 + (m[5] - ay) * sc, bw, m[7] * sc]; if (o.hits && o.hk) o.hits.push([r, o.hk]); return r; }
  /* 平面材質貼成等角：256 px＝一格 */
  const GP = {}; function gpat(n) { if (GP[n]) return GP[n]; const im = ci(n); if (!im) return null; return (GP[n] = ctx().createPattern(im, 'repeat')); }
  function isoFill(q, n) { const pt = gpat(n); if (!pt) return false; const a = 96 / 256 * q.z, b = 48 / 256 * q.z; pt.setTransform(new DOMMatrix([a, b, -a, b, sx(q, 1440), sy(q, 240)])); const c = ctx(); c.fillStyle = pt; c.fillRect(0, 0, G.LW, G.LH); return true; }
  /* 道路一段：沿 u（ax 0）或 v（ax 1）方向，從 s 到 e，寬半格 */
  function roadStrip(q, im, i, j, ax, s, e) { const c = ctx(), a = 96 / 256 * q.z, b = 48 / 256 * q.z, [ox, oy] = CG().pos(ax ? i - 0.25 : i + s, ax ? j + s : j - 0.25), L = (e - s) * 256;
    c.save(); if (ax) c.transform(-a, b, a, b, sx(q, ox), sy(q, oy)); else c.transform(a, b, -a, b, sx(q, ox), sy(q, oy));
    const t0 = ((s + 0.5) * 256) % 256; let d = 0; while (d < L - 0.5) { const sx0 = (t0 + d) % 256, w = Math.min(256 - sx0, L - d); c.drawImage(im, sx0, 0, w, 128, d, 0, w, 128); d += w; } c.restore(); }
  /* r3.820：細路一段（沿格子邊，寬 w 格；u0,v0→u1,v1 只會沿一個軸） */
  function laneSeg(q, im, u0, v0, u1, v1, w) { const c = ctx(), a = 96 / 256 * q.z, b = 48 / 256 * q.z, ax = u0 === u1 ? 1 : 0, s0 = ax ? Math.min(v0, v1) : Math.min(u0, u1), L = Math.abs(ax ? v1 - v0 : u1 - u0) * 256 + w * 256, H2 = w * 256;
    const [ox, oy] = ax ? CG().pos(u0 - w / 2, s0 - w / 2) : CG().pos(s0 - w / 2, v0 - w / 2); c.save(); if (ax) c.transform(-a, b, a, b, sx(q, ox), sy(q, oy)); else c.transform(a, b, -a, b, sx(q, ox), sy(q, oy));
    let d = 0; const t0 = ((s0 + 8) * 256) % 256; while (d < L - 0.5) { const sx0 = (t0 + d) % 256, ww = Math.min(256 - sx0, L - d); c.drawImage(im, sx0, 32, ww, 64, d, 0, ww, H2); d += ww; } c.restore(); }
  function roadPatch(q, im, i, j) { const c = ctx(), a = 96 / 256 * q.z, b = 48 / 256 * q.z, [ox, oy] = CG().pos(i - 0.25, j - 0.25); c.save(); c.transform(a, b, -a, b, sx(q, ox), sy(q, oy)); c.drawImage(im, 64, 24, 128, 80, 0, 0, 128, 128); c.restore(); }
  function diamond(c, q, r) { const lo = CC() - r - 0.5, hi = CC() + r + 0.5, P2 = [[lo, lo], [hi, lo], [hi, hi], [lo, hi]].map(([u, v]) => { const [x, y] = CG().pos(u, v); return [sx(q, x), sy(q, y)]; });
    c.moveTo(P2[0][0], P2[0][1]); for (let i = 1; i < 4; i++) c.lineTo(P2[i][0], P2[i][1]); c.closePath(); }
  function terName(ter, t, i, j, big, sea) { const sn = ter === 'snow' || sea === 3, h = (i * 7 + j * 13) % 2;
    switch (t) { case 'forest': return ter === 'snow' || ter === 'nordic' || ter === 'yokai' ? 'tile_forest_' + ter + (h ? '_b' : '') : ter === 'desert' ? 'tile_forest_desert' : 'tile_forest_' + (h ? 'b' : 'a');
      case 'bamboo': return sn && ci('tile_bamboo_snow') ? 'tile_bamboo_snow' : 'tile_bamboo'; case 'hill': return sn ? 'tile_hill_snow' : 'tile_hill'; case 'rock': return ter === 'desert' ? 'tile_rockhill_desert' : 'tile_rockhill';
      case 'mine': return sn ? 'tile_mine_iron_snow' : 'tile_mine_iron'; case 'quarry': return 'tile_mine_stone'; case 'onsen': return 'tile_onsen';
      case 'grove': if (!sn && ter === 'yokai' && ci('tile_yokai_mist')) return 'tile_yokai_mist'; if (!sn && ter !== 'desert' && (i * 5 + j * 3) % 6 === 0 && ci('tile_sakura_grove')) return 'tile_sakura_grove'; if (!sn && ter !== 'desert' && (i * 5 + j * 3) % 6 === 3 && ci('tile_maple_grove')) return 'tile_maple_grove'; return ci('tile_grove' + (sn ? '_snow' : '')) ? 'tile_grove' + (sn ? '_snow' : '') : terName(ter, 'forest', i, j + 1, big, sea);   /* r3.819 地形帶：新圖沒到前用現有的圖 */
      case 'thicket': return ci('tile_thicket' + (sn ? '_snow' : '')) ? 'tile_thicket' + (sn ? '_snow' : '') : ter === 'desert' ? 'tile_forest_desert' : 'tile_bamboo';
      case 'boulder': return ci('tile_boulder' + (sn ? '_snow' : '')) ? 'tile_boulder' + (sn ? '_snow' : '') : ter === 'desert' ? 'tile_rockhill_desert' : 'tile_rockhill';
      case 'reed': return ci('tile_reed' + (sn ? '_snow' : '')) ? 'tile_reed' + (sn ? '_snow' : '') : sn ? 'tile_lake_s_snow' : 'tile_lake_s';
      case 'fallen': return ci('tile_fallen' + (sn ? '_snow' : '')) ? 'tile_fallen' + (sn ? '_snow' : '') : 'prop_timber_2';
      case 'ruin': return ci('tile_ruin' + (sn ? '_snow' : '')) ? 'tile_ruin' + (sn ? '_snow' : '') : 'prop_stone_2';
      case 'pond': return ci('tile_pond' + (sn ? '_snow' : '')) ? 'tile_pond' + (sn ? '_snow' : '') : 'tile_lake_s';
      case 'cliff': return ci('tile_cliff' + (sn ? '_snow' : '')) ? 'tile_cliff' + (sn ? '_snow' : '') : 'tile_rockhill';
      case 'wild': if (ter === 'desert' && ci('tile_desert_dune')) return 'tile_desert_dune'; return ci('tile_wildfield' + (sn ? '_snow' : '')) ? 'tile_wildfield' + (sn ? '_snow' : '') : 'prop_haystack';
      case 'lake': return big ? (sn ? 'tile_lake_l_snow' : 'tile_lake_l') : sn ? 'tile_lake_s_snow' : ter === 'desert' ? 'tile_lake_s_desert' : ter === 'yokai' ? 'tile_lake_s_yokai' : 'tile_lake_s'; } return null; }
  const wallN = (st, tier, part) => 'wall_' + (tier <= 1 ? 'fence' : tier === 2 ? 'stockade' : st + '_' + ['earth', 'stone', 'bastion'][tier - 3]) + '_' + part;
  /* Q5 A6 介面零件：有圖用圖，沒圖照原本程式畫 */
  const chipBg = (x, y, w, h, fb, ln, r) => { if (!K.nine('ui_chip', x, y, w, h, 0.5)) X.box(x, y, w, h, fb, ln, r); };
  const PLR = [];   /* r3.819：名牌——拉近（≥0.8）或選取才顯示全名，平常只顯示首字；互相重疊的後畫那個不畫 */
  function plaque(q, x, y, name, lv, mode, sel) { const c = ctx(), X0 = sx(q, x), Y0 = sy(q, y); c.font = `900 ${10 * G.FS()}px ${G.FONT_S}`;
    if (!sel && q.z < 0.8 && mode !== 'work') { name = name.slice(0, 1); lv = 0; }
    const w = Math.round(c.measureText(name).width + (lv ? 28 : 0) + 16), h = 16, x0 = X0 - w / 2;
    if (!sel && PLR.some(r => x0 < r[0] + r[2] && x0 + w > r[0] && Y0 < r[1] + r[3] && Y0 + h > r[1])) return; PLR.push([x0, Y0, w, h]);
    if (mode === 'work' || !K.nine('ui_plaque', x0, Y0, w, h, 0.5)) X.box(x0, Y0, w, h, mode === 'work' ? 'rgba(84,56,26,.92)' : 'rgba(239,226,196,.92)', '#6a4a20', 3);
    G.txt(name, x0 + 8, Y0 + h / 2 + 1, 12, mode ? '#f0d896' : '#2a1d12', 'left', G.FONT_S, 900); if (lv) G.txt('Lv' + lv, x0 + w - 6, Y0 + h / 2 + 1, 12, mode ? '#f0d896' : '#854f0b', 'right', G.FONT, 900); }
  /* 格子提示：sel 選取、ok 可放／加成、ng 扣成、range 影響範圍（圖到了用圖，沒到用描邊） */
  const TCOL = { sel: ['#f0d896', 'rgba(240,216,150,.16)'], ok: ['rgba(140,230,110,.95)', 'rgba(140,230,110,.2)'], ng: ['rgba(240,110,90,.95)', 'rgba(240,110,90,.22)'], range: ['rgba(240,210,120,.35)', 'rgba(240,210,120,.10)'], swap: ['rgba(240,210,120,.8)', 'rgba(240,210,120,.14)'], here: ['#ffffff', null] };
  function tileGlow(q, i, j, kind, al) { const [x, y] = CG().pos(i, j); if (kind !== 'swap' && kind !== 'here' && ci('ui_tile_' + kind)) { put(q, 'ui_tile_' + kind, x, y, { al }); return; }
    const c = ctx(), [col, fill] = TCOL[kind], P2 = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(([a, b]) => { const [u, v] = CG().pos(i + a, j + b); return [sx(q, u), sy(q, v)]; });
    c.save(); c.beginPath(); P2.forEach((v, k) => (k ? c.lineTo(v[0], v[1]) : c.moveTo(v[0], v[1]))); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); }
    c.strokeStyle = col; c.lineWidth = 2; c.shadowColor = col; c.shadowBlur = 8; c.stroke(); c.restore(); }

  /* ---------- 居民（r3.840 重寫） ----------
   * 圖：a/tk/cg/walker_<身分>_<文化>.webp，單格 96×128（畫成 48×64，腳底 (24,56)），一列 14 格：0–7 走路、8–9 站、10–13 身分動作；
   *   第 0 列朝右下、第 1 列朝左上，往左下／右上用鏡像；老人四個方向都有（第 2 列左下、第 3 列右上），拐杖不換手。
   * 走法：路網＝大路小路的格子＋細路的格點；每個人有住處和去處（田、市場、工坊、寺…），走到門口停下做事，再換下一個。
   *   靠右走，迎面不會穿過；前面有人就慢下來。時間用實際秒數推進，螢幕更新率高低都一樣快。這些只在城內畫面，不影響日子。
   * 人數：看人口與營業中的建築，最多 28。敵軍壓境、被圍：平民回家，衛兵守門。黃昏後陸續收工。 */
  const WSP = { child: 1.25, elder: 0.62, refugee: 0.72, guard: 0.9, porter: 0.85, official: 0.85, scholar: 0.8, monk: 0.85, merchant: 0.92 }, TPS = 0.27, CYC = 36;   /* TPS＝每秒走幾格；CYC＝走一輪（左右腳各一步）前進幾個原圖像素 */
  const WGO = { farmer: ['ta', 'souko'], merchant: ['ichi', 'shuku', 'minato'], woman: ['ichi', 'H', 'chaya'], child: ['H', 'H'], artisan: ['kaji', 'kobo', 'ishi', 'bassai'], elder: ['chaya', 'H'], monk: ['jinja', 'H'], sailor: ['minato'], official: ['K', 'souko'], scholar: ['kenkyu', 'shuren'], porter: ['souko', 'ichi'], vendor: ['ichi'], ronin: ['shuku', 'chaya'], refugee: ['G'], guard: ['G', 'K'] };
  function wNet(p, x, NS) { const cg = CG(), LN = cg.lanes(p.id), sig = NS.size + '|' + LN.seg.length + '|' + (x.b || []).map(b => (b && b.t) || '').join() + '|' + cg.houses(p.id).length + '|' + cg.R(x); if (p._net && p._net.sig === sig) return p._net; const N = {}, E = {}, add = (k, u, v) => { if (!N[k]) { N[k] = [u, v]; E[k] = []; } }, ln = (a, b) => { if (a !== b && N[a] && N[b] && !E[a].includes(b)) { E[a].push(b); E[b].push(a); } };
    for (const k of NS) { const [i, j] = cg.unkey(k); add('t' + k, i, j); } for (const k of NS) { const [i, j] = cg.unkey(k); ln('t' + k, 't' + cg.key(i + 1, j)); ln('t' + k, 't' + cg.key(i, j + 1)); }
    const K0 = (u, v) => 'c' + u + ':' + v; for (const [u0, v0, u1, v1] of LN.seg.concat(alleys(p, x))) { add(K0(u0, v0), u0, v0); add(K0(u1, v1), u1, v1); ln(K0(u0, v0), K0(u1, v1)); }
    for (const k in N) if (k[0] === 'c') { const [u, v] = N[k]; for (const [a, b] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) ln(k, 't' + cg.key(u + a, v + b)); }
    /* 被前面的房子擋住幾成（0～1）：房子高出格心約 85×縮放、半寬約 82×縮放，人高 52 */
    const BK = (x.b || []).filter(b => b && b.t).map(b => cg.unkey(b.t).concat(BSC)).concat(cg.houses(p.id).map(h => cg.unkey(h).concat(HSC))), OC = {}; for (const k in N) { const [u, v] = N[k]; let o = 0; for (const [i, j, z] of BK) { const a = i - u, b = j - v, q = a + b; if (q > 0.05 && q < 2 && Math.abs(a - b) * 96 < 82 * z) o = Math.max(o, Math.min(1, (85 * z - 48 * q) / 52)); } const [mx, my] = cg.pos(u, v), dx = Math.abs(mx - 1440); if (my < 800 && dx < 300 && my > 864 - 144 - (300 - dx) * 0.5 - 10) o = 1; OC[k] = Math.max(0, o); }   /* 本丸後面也看不到 */
    /* 門口：建築、民居旁邊最近、看得見的節點 */
    const near = (i, j, mx) => { let b = null, bd = 9; for (const k in N) { const d = Math.hypot(N[k][0] - i, N[k][1] - j); if (d >= (mx || 1.2)) continue; const e = d + OC[k] * 1.5; if (e < bd) { bd = e; b = k; } } return b; }, D = { H: [], K: [], G: [], A: [] };
    for (const b of x.b || []) if (b && b.t && !(b.off > S().t)) { const [i, j] = cg.unkey(b.t), n = near(i, j); if (n) (D[b.k] = D[b.k] || []).push({ n, u: i, v: j }); } for (const h of cg.houses(p.id)) { const [i, j] = cg.unkey(h), n = near(i, j, 1.6); if (n) D.H.push({ n, u: i, v: j }); }
    const R = cg.R(x), C = cg.C; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const g = 't' + cg.key(C + a * R, C + b * R), k = 't' + cg.key(C + a * 2, C + b * 2); if (N[g]) D.G.push({ n: g, u: C + a * (R + 1), v: C + b * (R + 1) }); if (N[k]) D.K.push({ n: k, u: C, v: C }); } { const A = Object.keys(N).filter(k => k[0] === 't'), A1 = Object.keys(N).filter(k => OC[k] < 0.35 && cg.d(Math.round(N[k][0]), Math.round(N[k][1])) <= R && !(k[0] === 'c' && E[k].length < 3)); D.A = (A1.length > 5 ? A1 : A).map(n => ({ n })); }   /* 隨便逛：只在城裡、看得見的路上 */
    /* 哪些地方走得到：主街四段中間隔著本丸，不相通的分開算 */
    const CP = {}; let cn = 0; for (const k in N) { if (CP[k]) continue; cn++; const Q = [k]; CP[k] = cn; while (Q.length) for (const n of E[Q.pop()]) if (!CP[n]) { CP[n] = cn; Q.push(n); } }
    return (p._net = { sig, N, E, D, CP, cn, OC }); }
  /* 走最近的路；被房子擋住的小巷算遠一點，能走大路就走大路 */
  function wPath(T, a, b) { if (a === b) return [a]; const C = { [a]: 0 }, P = { [a]: null }, Q = [a], dn = new Set(); while (Q.length) { let m = 0; for (let i = 1; i < Q.length; i++) if (C[Q[i]] < C[Q[m]]) m = i; const k = Q.splice(m, 1)[0]; if (dn.has(k)) continue; dn.add(k); if (k === b) { const o = []; let c = k; while (c) { o.unshift(c); c = P[c]; } return o; }
      for (const n of T.E[k]) { if (dn.has(n)) continue; const g = C[k] + Math.hypot(T.N[n][0] - T.N[k][0], T.N[n][1] - T.N[k][1]) * (1 + 5 * T.OC[n]); if (C[n] === undefined || g < C[n]) { C[n] = g; P[n] = k; Q.push(n); } } } return null; }
  function wCast(p, x, sec) { const nb = (x.b || []).filter(b => b && b.t && !(b.off > S().t)), has = k => nb.some(b => b.k === k), warn = !!(TK.besieger && TK.besieger(p.id)) || (TK.threats ? TK.threats().some(a => a.tgt === p.id && TK.eta(a) <= 5) : false), ron = TK.CL && TK.CL.active ? TK.CL.active(p.id).filter(e => /^r(onin|chal|tea|band|grudge|blade|broker)$|^roninbrawl$/.test(e.k)).length : 0;
    let n = 7 + Math.min(12, Math.floor((x.pop || 0) / 6000)) + Math.min(8, Math.floor(nb.length / 2)) + (has('souko') || has('ichi') ? 1 : 0); if (sec < 30) n = Math.ceil(n * 0.6); n = Math.min(28, n); const L = [];
    if (warn) { for (let i = 0; i < 4; i++) L.push('guard'); if (sec < 50) L.push('refugee'); return { L, warn, sig: 'W' + L.length }; }
    const pool = ['farmer', 'woman', has('ichi') || has('shuku') ? 'merchant' : 'farmer', 'child', has('souko') || has('ichi') ? 'porter' : 'farmer', has('kaji') || has('kobo') || has('ishi') || has('bassai') ? 'artisan' : 'woman', 'elder', has('ichi') ? 'vendor' : 'farmer', has('minato') ? 'sailor' : 'farmer', has('jinja') ? 'monk' : 'woman', 'official', has('kenkyu') ? 'scholar' : 'elder', 'farmer', has('ichi') ? 'merchant' : 'woman', 'woman', 'farmer', 'child', 'farmer'];
    L.push('guard'); if (sec >= 60) L.push('guard'); if (ron) L.push('ronin'); if (sec < 30) L.push('refugee', 'refugee'); for (let i = 0; L.length < n; i++) L.push(pool[i % pool.length]); return { L: L.slice(0, 28), warn, sig: L.join() }; }
  function walkers(p, x, live, NS, st, L, sec) { const cg = CG(); if (!NS.size) return; const T = wNet(p, x, NS), now = performance.now(), dt = p._wt && live ? Math.min(0.1, (now - p._wt) / 1000) : 0; p._wt = now; const dusk = Math.max(0, Math.min(1, (G.t - (p.t0 || G.t) - 1200) / 3600)); if (!p._cs || p._cs.t !== TK.day()) { p._cs = Object.assign(wCast(p, x, sec), { t: TK.day() }); }
    const CS = p._cs, rn = L2 => L2[Math.floor(Math.random() * L2.length)], pick = (r, at) => { const ok = q => !at || (T.CP[q.n] === T.CP[at] && q.n !== at), K = (WGO[r] || ['H']).map(k => (T.D[k] || []).filter(ok)).filter(q => q.length); if (K.length && (!at || Math.random() < 0.6)) { const k = rn(K), v = k.filter(q => T.OC[q.n] < 0.9); return rn(v.length ? v : k); } return rn(T.D.A.filter(ok)) || null; };   /* 只挑走得到的地方；四成的機會在大路上逛 */
    if (p._wks !== CS.sig + T.sig) { p._wks = CS.sig + T.sig; const old = p._wk || []; p._wk = CS.L.map((r, n) => { const o = old.find(q => q.r === r && !q._k && T.N[q.at]); if (o) { o._k = 1; o.P = null; return o; } const wk = pick(r) || T.D.A[0], s2 = n % 3 === 0 && T.OC[wk.n] < 0.9 ? wk : T.D.A[(n * 7919 + 13) % T.D.A.length] || wk, HH = T.D.H.filter(q => T.CP[q.n] === T.CP[s2.n]), h = r !== 'guard' && HH.length ? HH[(n * 7) % HH.length] : null; return { r, home: h, at: s2.n, u: T.N[s2.n][0], v: T.N[s2.n][1], P: null, st: 'idle', tm: n * 0.35, ph: n * 1.3, dir: 0, sp: 0.94 + (n % 5) * 0.03 }; }); p._wk.forEach(w => { w._k = 0; }); }
    for (const w of p._wk) { if (!T.N[w.at]) { const d = T.D.A[0]; w.at = d.n; [w.u, w.v] = T.N[d.n]; w.P = null; } if (!dt) continue;
      if (p._say && p._say.w === w) { w.talk = 1; continue; } w.talk = 0;   /* 正在跟主公說話：站住 */
      if (w.P) { const nx = T.N[w.P[0]]; if (!nx) { w.P = null; continue; } const du = nx[0] - w.u, dv = nx[1] - w.v, d = Math.hypot(du, dv); let v = TPS * (WSP[w.r] || 1) * w.sp;
        for (const o of p._wk) if (o !== w && o.P && o.dir === w.dir) { const a = o.u - w.u, b = o.v - w.v, f = a * Math.sign(du) + b * Math.sign(dv); if (f > 0 && f < 0.42 && Math.abs(a) + Math.abs(b) - f < 0.12) v = Math.min(v, TPS * (WSP[o.r] || 1) * o.sp * 0.96); }   /* 前面有人：跟著，不穿過去 */
        const m = Math.min(d, v * dt); if (d > 0.001) { w.u += du / d * m; w.v += dv / d * m; w.dir = Math.abs(du) > Math.abs(dv) ? (du > 0 ? 0 : 1) : dv > 0 ? 2 : 3; } w.ph += m * 107.3 / CYC * 8; if (d - m < 0.004) { w.at = w.P.shift(); if (!w.P.length) { w.P = null; w.st = w.ds && !CS.warn ? 'act' : 'idle'; w.tm = w.ds ? 3 + Math.random() * 4 : 1 + Math.random() * 2; if (w.go === 'home') { w.st = 'in'; w.tm = 6 + Math.random() * 10; } if (w.ds && w.ds.u !== undefined) { const a = w.ds.u - w.u, b = w.ds.v - w.v; if (Math.abs(a) + Math.abs(b) > 0.05) w.dir = Math.abs(a) >= Math.abs(b) ? (a > 0 ? 0 : 1) : b > 0 ? 2 : 3; } } } continue; }
      w.tm -= dt; w.an = (w.an || 0) + dt; if (w.tm > 0) continue; const late = dusk > 0.35 && w.r !== 'guard' && Math.random() < dusk, hm = (CS.warn && w.r !== 'guard') || late || (w.st === 'act' && Math.random() < 0.4); w.go = hm && w.home ? 'home' : ''; w.ds = w.go ? w.home : pick(w.r, w.at); if (late && w.st === 'in') { w.tm = 8; continue; } const q = w.ds && wPath(T, w.at, w.ds.n); if (q && q.length > 1) { q.shift(); w.P = q; w.st = 'walk'; } else { w.st = q ? 'act' : 'idle'; w.tm = 2 + Math.random() * 3; } }
    const RT = [[0, 1], [0, -1], [-1, 0], [1, 0]];   /* 靠右：面向前方的右手邊（畫面上） */
    for (const w of p._wk) { if (w.st === 'in') { w._s = null; continue; } const mv = !!w.P && !w.talk, o = RT[w.dir], [mx, my] = cg.pos(w.u + o[0] * 0.13, w.v + o[1] * 0.13), eld = w.r === 'elder', row = eld ? w.dir === 0 ? 0 : w.dir === 1 ? 1 : w.dir === 2 ? 2 : 3 : w.dir === 0 || w.dir === 2 ? 0 : 1, fl = !eld && w.dir >= 2, fr = mv ? Math.floor(w.ph) % 8 : w.st === 'act' && !w.talk ? 10 + Math.floor((w.an || 0) * 4) % 4 : 8 + Math.floor((w.an || now / 1000) * 2) % 2;
      L.push({ y: my, f: () => { const im = ci('walker_' + w.r + '_' + st), od = im ? null : ci('walker_' + w.r + '_' + EW(st)); if (!im && !od) return; const q = p._q, c = ctx(), z = q.z, X0 = sx(q, mx), Y0 = sy(q, my); if (X0 < -40 || Y0 < -10 || X0 > G.LW + 40 || Y0 > G.LH + 80) { w._s = null; return; }
        c.save(); c.translate(X0, Y0); c.fillStyle = 'rgba(20,14,8,.28)'; c.beginPath(); c.ellipse(0, 0, 11 * z, 4 * z, 0, 0, 7); c.fill(); if (im ? fl : w.dir >= 2) c.scale(-1, 1); if (im) c.drawImage(im, fr * 96, row * 128, 96, 128, -24 * z, -56 * z, 48 * z, 64 * z); else c.drawImage(od, (mv ? (w.dir % 2 ? 4 : 0) + Math.floor(w.ph / 2) % 4 : 8 + w.dir % 2) * 48, 0, 48, 64, -24 * z, -56 * z, 48 * z, 64 * z); c.restore();   /* 新圖還沒載好：先用舊圖 */
        w._s = [X0, Y0 - 50 * z]; const hw = Math.max(13, 22 * z), hh = Math.max(32, 58 * z); (p._wkS = p._wkS || []).push([X0 - hw, Y0 - hh, hw * 2, hh + 4, w]); } }); } }

  /* ---------- 場景 ---------- */
  function scene(p, live) { const id = p.id, x = S().X[id], st = sty(id), ter = CG().terOf(id), c = ctx(), R = CG().R(x), cg = CG(), gc = GC(st), hm = x.hm || 1;
    if (live && (p.vx || p.vy)) { p.cam.x -= p.vx / p.cam.z; p.cam.y -= p.vy / p.cam.z; p.vx *= 0.9; p.vy *= 0.9; if (Math.abs(p.vx) + Math.abs(p.vy) < 0.3) p.vx = p.vy = 0; }
    p._wkS = []; const q = p._q = cam(p), hits = p._hits = [], sea = TK.season ? TK.season() : 0, wint = sea === 3 && ter !== 'snow', sec = (x.dev && x.dev.sec) || 0, fs = S().F[x.o] || { res: {} };
    if (!p.t0) p.t0 = G.t; const dusk = Math.max(0, Math.min(1, (G.t - p.t0 - 1200) / 3600));   /* 打開 20 秒後開始轉黃昏，再 60 秒到底 */
    c.fillStyle = '#1e2418'; c.fillRect(0, 0, G.LW, G.LH);
    /* 底圖：2880×1728，四周鏡像補滿（縮小時不露底） */
    const b17 = ci('city_base17_' + ter) || ci('city_base17_plain'), base = b17 || ci('city_base_' + ter) || ci('city_base_plain'), BW2 = b17 ? 3712 : SW, BH2 = b17 ? 2176 : SH, BX = b17 ? 1440 - 1856 : 0, BY = b17 ? 864 - 1088 : 0;   /* r3.819：17×17 底圖，中心格對齊本丸 */
    if (base) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const X0 = sx(q, BX + a * BW2), Y0 = sy(q, BY + b * BH2), w = BW2 * q.z, h = BH2 * q.z; if (X0 > G.LW || Y0 > G.LH || X0 + w < 0 || Y0 + h < 0) continue;
      c.save(); c.translate(X0 + (a ? w : 0), Y0 + (b ? h : 0)); c.scale(a ? -1 : 1, b ? -1 : 1); c.drawImage(base, 0, 0, w, h); c.restore(); }
    /* 地表：每圈一層，越內圈越精緻；r3.819：畫進快取畫布（換城、升本丸、換季、開墾、縮放級距變了才重畫） */
    { const s0 = Math.min(0.75, Math.ceil(q.z * 4) / 4), gk = [id, hm, R, cg.reach(x), gc, sea, ter, (x.clr || []).length, s0, [1, 2, 3, 4].map(n => ci('ground_' + gc + '_' + n) ? 1 : 0).join('') + (ci('ground_wild_meadow') ? 1 : 0) + (ci('ground_clear_stumps') ? 1 : 0), Math.min(4, Math.floor((G.t - (p.t0 || G.t)) / 45)), (x.b || []).map(b => (b && b.t) || '').join(',') + ':' + (x.rb || []).join(',') + ':' + (x.lm || []).map(l => l.t).join(',') + ':' + alleys(p, x).length]   /* 剛打開前 3 秒每 0.75 秒重畫一次，等材質載完 */.join('|'), X0 = 1440 - NN() * 96, Y0 = 864 - NN() * 48, GW = NN() * 192, GH = NN() * 96;
      let GK = p._gnd; if (!GK || GK.k !== gk) { const cv = (GK && GK.cv) || document.createElement('canvas'); cv.width = Math.ceil(GW * s0); cv.height = Math.ceil(GH * s0);
        const c2 = cv.getContext('2d'), sv = [G.ctx, G.LW, G.LH], q2 = { ox: -X0 * s0, oy: -Y0 * s0, z: s0 }; c2.clearRect(0, 0, cv.width, cv.height); G.ctx = c2; G.LW = cv.width; G.LH = cv.height;
        try { ((q) => { const c = c2;
    for (let d = R; d >= 1; d--) { const tr = d <= 1 ? 4 : cg.gTier(x, d); c.save(); c.beginPath(); diamond(c, q, d); if (d > 1) diamond(c, q, d - 1); c.clip('evenodd'); isoFill(q, 'ground_' + gc + '_' + tr); c.restore(); }
    { const Rv = cg.reach(x), wg = sea === 3 || ter === 'snow' ? '_snow' : '';   /* 牆外到可蓋範圍：野地地表；再外面壓暗 */
      for (let d = CC(); d > R; d--) { c.save(); c.beginPath(); diamond(c, q, d); diamond(c, q, d - 1); c.clip('evenodd'); const WG = { plain: ['meadow', 'tallgrass'], river: ['meadow', 'marsh'], forest: ['moss', 'leaves'], harbor: ['meadow', 'sand'], desert: ['sand', 'scrub'], snow: ['meadow', 'tallgrass'], nordic: ['scrub', 'gravel'], yokai: ['moss', 'dirt'] }[ter] || ['meadow', 'tallgrass'];
        if (!isoFill(q, 'ground_wild_' + WG[d > 6 ? 1 : 0] + wg)) isoFill(q, 'ground_' + gc + '_1'); c.restore(); }
      { const LN = cg.lanes(id), lim = ci(hm >= 5 ? 'road_' + gc + '_3' : hm >= 3 ? 'road_' + gc + '_2' : 'road_path_' + gc) || ci('road_' + gc + '_1'); if (lim) { for (const [u0, v0, u1, v1] of alleys(p, x)) laneSeg(q, lim, u0, v0, u1, v1, 0.24); for (const [u0, v0, u1, v1] of LN.seg) laneSeg(q, lim, u0, v0, u1, v1, hm >= 3 ? 0.36 : 0.3); } }   /* r3.820：細路（本丸 Lv3 起石板） */
      { const CK2 = { forest: 'stumps', bamboo: 'stumps', grove: 'stumps', thicket: 'stumps', fallen: 'stumps', boulder: 'rubble', ruin: 'rubble', reed: 'drained', wild: 'tilled' };   /* 開墾過的格子 */
        for (const k2 of x.clr || []) { const kd = CK2[cg.clrOf(id, k2)]; if (!kd) continue; const [i, j] = cg.unkey(k2), P4 = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(([a, b]) => { const [x2, y2] = cg.pos(i + a, j + b); return [sx(q, x2), sy(q, y2)]; });
          c.save(); c.beginPath(); P4.forEach(([x2, y2], n) => (n ? c.lineTo(x2, y2) : c.moveTo(x2, y2))); c.closePath(); c.clip(); isoFill(q, 'ground_clear_' + kd + wg); c.restore(); } }
      c.save(); c.beginPath(); diamond(c, q, CC()); diamond(c, q, Rv); c.fillStyle = 'rgba(10,8,4,.28)'; c.fill('evenodd'); c.restore(); c.save(); c.beginPath(); diamond(c, q, Rv); diamond(c, q, R); c.fillStyle = 'rgba(10,8,4,.12)'; c.fill('evenodd'); c.restore(); }
          })(q2); } finally { [G.ctx, G.LW, G.LH] = sv; } GK = p._gnd = { k: gk, cv }; }
      c.drawImage(GK.cv, sx(q, X0), sy(q, Y0), GW * q.z, GH * q.z); }
    const lakeL = cg.terrain(id).lakeL;
    for (let i = 0; i < NN(); i++) for (let j = 0; j < NN(); j++) { const t = cg.terAt(id, i, j); if (t !== 'lake') continue; const k = cg.key(i, j);   /* 湖是平的，先畫 */
      if (lakeL.includes(k)) { const [mx, my] = cg.pos(i + 0.5, j + 0.5); put(q, terName(ter, 'lake', i, j, 1, sea), mx, my); }
      else if (!lakeL.some(k2 => { const [a, b] = cg.unkey(k2); return i - a >= 0 && i - a <= 1 && j - b >= 0 && j - b <= 1; })) { const [mx, my] = cg.pos(i, j); put(q, terName(ter, 'lake', i, j, 0, sea), mx, my); } }
    /* 水岸（海港：左上、右上兩邊；河岸：左上一邊）：範圍外那一排畫成水，接著範圍邊緣（420 CG.water 的靠水格） */
    const WT = new Map(), wl = CC() - 1 - R, hiR = CC() + R;
    if (ter === 'harbor' || ter === 'river') { for (let s2 = wl; s2 <= hiR; s2++) WT.set(cg.key(wl, s2), s2 === wl && ter === 'harbor' ? 'out' : 'u'); if (ter === 'harbor') for (let s2 = wl + 1; s2 <= hiR; s2++) WT.set(cg.key(s2, wl), 'v'); }
    WT.forEach((kind, k2) => { const [i, j] = cg.unkey(k2); water(q, i, j, kind, ter, sea); });
    /* 道路：大手道（本丸 Lv3 碎石、Lv5 石板）、小路（土路）、外郭門外接城外道路 */
    const XR = [], NS = new Set(), isR = (i, j) => (cg.isRoad(x, i, j) || cg.isRd(x, i, j) || cg.isRb(x, i, j)), outR = (i, j) => cg.axis(i, j) && cg.d(i, j) > R && cg.d(i, j) <= CC();
    const rMain = ci('road_' + gc + '_' + (hm >= 5 ? 3 : hm >= 3 ? 2 : 1)), rDirt = ci('road_path_' + gc) || ci('road_' + gc + '_1'), rBig = ci('road_big_' + gc) || ci('road_' + gc + '_3') || rMain;
    for (let i = 0; i < NN(); i++) for (let j = 0; j < NN(); j++) { const on = isR(i, j), ou = outR(i, j); if (!on && !ou) continue; NS.add(cg.key(i, j)); const wet = WT.has(cg.key(i, j)) || cg.terAt(id, i, j) === 'lake' || cg.terAt(id, i, j) === 'reed';
      if (wet) { const [mx, my] = cg.pos(i, j), hz = cg.isRd(x, i - 1, j) || cg.isRd(x, i + 1, j) || cg.isRb(x, i - 1, j) || cg.isRb(x, i + 1, j) || (cg.axis(i, j) && j === CC()); const bg = cg.isRb(x, i, j) && ci('bridge_big_stone'), bn0 = bg ? 'bridge_big_stone' : hm >= 3 ? 'bridge_stone' : 'bridge_wood', sn2 = !bg && (sea === 3 || ter === 'snow') ? '_snow' : '', bn1 = bn0 + sn2 + (hz ? '' : '_l'); if (ci(bn1)) put(q, bn1, mx, my); else put(q, bn0, mx, my, { fl: !hz }); continue; }   /* r3.819：兩個方向、雪地版 */   /* 過水的路＝橋（本丸 Lv3 起石橋） */
      const im = cg.isRb(x, i, j) ? rBig : ou || !cg.isRoad(x, i, j) ? rDirt : rMain; if (!im) continue;
      const cn = (a, b) => { const ni = i + a, nj = j + b; return cg.d(ni, nj) <= 1 || isR(ni, nj) || outR(ni, nj) || ((ou || cg.d(i, j) === CC()) && (ni < 0 || nj < 0 || ni > NN() - 1 || nj > NN() - 1)); };
      const eu = (cn(1, 0) ? 0.5 : 0.25) + ((ou || cg.d(i, j) === CC()) && (i === 0 || i === NN() - 1) && j === CC() ? 0.6 : 0), su = (cn(-1, 0) ? -0.5 : -0.25) - ((ou || cg.d(i, j) === CC()) && i === 0 && j === CC() ? 0.6 : 0);
      const ev = (cn(0, 1) ? 0.5 : 0.25) + ((ou || cg.d(i, j) === CC()) && j === NN() - 1 && i === CC() ? 0.6 : 0), sv = (cn(0, -1) ? -0.5 : -0.25) - ((ou || cg.d(i, j) === CC()) && j === 0 && i === CC() ? 0.6 : 0);
      const hu = cn(1, 0) || cn(-1, 0), hv = cn(0, 1) || cn(0, -1);
      if (hu || !hv) roadStrip(q, im, i, j, 0, su, eu); if (hv) roadStrip(q, im, i, j, 1, sv, ev); if (hu && hv) roadPatch(q, im, i, j);
      if (cg.isRb(x, i, j) && [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => cg.isRb(x, i + a, j + b) || cg.isRoad(x, i + a, j + b)).length >= 3) XR.push([i, j]); }   /* 大路路口：路標 */
    if (wint) { c.fillStyle = 'rgba(238,244,252,.34)'; c.fillRect(0, 0, G.LW, G.LH); }   /* 冬天積雪 */
    /* 依地基 y 排序的物件 */
    const L = [], PL = [], LI = [], bAt = cg.bAt(x), HS = cg.houses(id), H = new Set(HS), ht = hm >= 4 ? 3 : hm >= 2 ? 2 : 1, used = new Set();
    const prop = (n, u, v, o) => { const [mx, my] = cg.pos(u, v); L.push({ y: my + ((o && o.dy) || 0), f: () => put(q, n, mx, my, Object.assign({ cb: 1 }, o)) }); };
    XR.forEach(([i, j]) => prop('road_big_cross_' + gc, i, j, { dy: -2 }));
    { const LN = cg.lanes(id); LN.seg.forEach(([u0, v0, u1, v1], n) => { if (n % 3 !== 1) return; const mu = (u0 + u1) / 2, mv = (v0 + v1) / 2, t1 = u0 === u1 ? [mu - 0.5, mv] : [mu, mv - 0.5], t2 = u0 === u1 ? [mu + 0.5, mv] : [mu, mv + 0.5];   /* r3.821：細路旁的燈籠樁 */
      if ([t1, t2].some(([a, b]) => bAt[cg.key(a, b)] !== undefined || H.has(cg.key(a, b)) || cg.terAt(id, a, b))) return; prop(sea === 3 ? 'prop_stone_1' : 'prop_lantern_row', mu, mv, { sc: 0.75 }); }); }
    const bTiles = k2 => (x.b || []).map(b => b && b.k === k2 && b.t && !(b.off > S().t) ? cg.unkey(b.t) : null).filter(Boolean);
    const hidK = (mx, my) => my < 864 && my > 864 - 300 && Math.abs(mx - 1440) < 300 && my + 26 > 864 - 144 - (300 - Math.abs(mx - 1440)) * 0.5 - 20;   /* 名牌會壓到本丸的格子：改貼在屋頂 */
    const lowSec = x.o && sec < 30, ruin = new Set(lowSec ? HS.filter((h, n) => n % 3 === 1) : []);
    for (let i = 0; i < NN(); i++) for (let j = 0; j < NN(); j++) { const d = cg.d(i, j); if (d <= 1 || WT.has(cg.key(i, j))) continue; const k = cg.key(i, j), [mx, my] = cg.pos(i, j), t = cg.terAt(id, i, j);
      if (t && t !== 'lake') { L.push({ y: my - 1, f: () => put(q, terName(ter, t, i, j, 0, sea), mx, my) }); if (t !== 'hill') continue; }
      if (t === 'lake') continue;
      const lift = t === 'hill' ? 24 : 0;
      if (d > cg.reach(x) || (d > R && bAt[k] === undefined && !H.has(k))) { if (!cg.axis(i, j) && !t && (i * 31 + j * 17 + id.length) % 7 === 0) { const n = decoT(ter, st, sea, (i + j) % 2); if (n) L.push({ y: my, f: () => put(q, n, mx, my) }); } continue; }   /* 範圍外：四季樹 */
      const bi = bAt[k];
      if (bi === -4) { used.add(k); const ZO = TK.ZONE, l = (x.lm || []).find(o => o.t === k), qq = l ? null : ZO.lmQ(x).find(o => o.to === 1 && o.t === k); if (!l && !qq) continue;   /* r3.819：2×2 地標只在左上格畫一次 */
        const zid = (l || qq).z, z = ZO.of(zid) || {}, lv = l ? l.lv : 1, [cx2, cy2] = cg.pos(i + 0.5, j + 0.5), [, by2] = cg.pos(i + 1, j + 1), dorm = l && !ZO.active(x, zid), up = TK.qs(x).some(o => o.k === 'lm' && o.z === zid && o.to > 1);
        L.push({ y: by2, f: () => { const n2 = 'city_lm_' + zid + '_' + st + '_' + lv, k1 = Object.keys(z.need || {})[0] || 'ichi';
          if (qq) put(q, 'site_scaffold', cx2, cy2, { sc: 1.9 }); else if (!put(q, n2, cx2, cy2, { al: dorm ? 0.55 : undefined, hits, hk: k })) { put(q, bName(k1, st, Math.max(1, lv * 2 - 1)), cx2, cy2, { sc: 1.75, al: dorm ? 0.55 : undefined }); }
          if (up) put(q, 'site_scaffold', cx2, cy2, { sc: 1.5 }); const w2 = 300 * q.z, X0 = sx(q, cx2), Y0 = sy(q, cy2); hits.push([[X0 - w2 / 2, Y0 - w2 * 0.6, w2, w2 * 0.75], k]);
          if (q.z >= 0.3 || p.sel === k) PL.push(() => plaque(q, cx2, cy2 + 60, z.ln || '', qq ? 0 : lv, qq || up ? 'work' : null, p.sel === k)); } }); continue; }
      if (bi === -3) { const fq = (x.ft || []).find(q => q.t === k), fe = ((D().N.city || {}).feat || {})[fq.id] || [''], fn = 'city_feat_' + fq.id; used.add(k);   /* 特色建築：俯視圖到之前用側面圖縮小 */
        L.push({ y: my, f: () => { if (ci(fn)) { put(q, fn, mx, my - lift, { hits, hk: k }); fxL(q, fn, mx, my - lift); } else { const w = 200 * q.z, X0 = sx(q, mx), Y0 = sy(q, my + 30 - lift); if (M().feat(fq.id, X0, Y0, w)) hits.push([[X0 - w * 0.4, Y0 - w * 0.55, w * 0.8, w * 0.6], k]); }
          if (q.z >= 0.42 || p.sel === k) PL.push(() => plaque(q, mx, my + 26, fe[0], 0, null)); } }); continue; }
      if (bi !== undefined) { const qt = bi === -2 ? TK.qTile(x, k) : null, b = bi === -2 ? { k: qt ? qt.b : 'ichi', lv: 1, nw: 1 } : x.b[bi], ing = bi === -2 || !!TK.qBld(x, bi), off = b.off > S().t; used.add(k);
        L.push({ y: my, f: () => { if (b.nw) put(q, 'site_scaffold', mx, my - lift, { hits, hk: k, sc: BSC }); else { const fl = b.k === 'minato' && portFlip(id, i, j); put(q, bName(b.k, st, b.lv), mx, my - lift, { hits, hk: k, fl, al: off ? 0.6 : undefined, sc: BSC }); if (ing) put(q, 'site_scaffold', mx, my - lift, { al: 0.9, sc: BSC }); }
          if (q.z >= 0.42 || p.sel === k) PL.push(() => plaque(q, mx, my + (hidK(mx, my) ? -78 : 26), D().N.bld[b.k].n, b.nw ? 0 : b.lv, ing ? 'work' : null, p.sel === k)); } }); continue; }
      if (isR(i, j)) continue;
      if (H.has(k)) { used.add(k); if (ruin.has(k)) { prop('prop_shack', i + 0.1, j + 0.1); prop('prop_refugee', i + 0.3, j - 0.15); continue; }
        const hz = cg.houseType ? cg.houseType(x, i, j) : null, hn = hz && ci('city_house_' + hz + '_' + st + '_' + ht) ? 'city_house_' + hz + '_' + st + '_' + ht : 'city_house_' + st + '_' + ht;   /* 民居外觀看附近的町 */
        L.push({ y: my, f: () => put(q, hn, mx, my - lift, { hits, hk: k, sc: HSC }) }); if (HS.indexOf(k) % 3 === 0) LI.push([mx, my - 40 - lift, 0.6]); }
      else L.push({ y: my, f: () => put(q, 'lot_stake', mx, my - lift, { hits, hk: k }) }); }
    /* 本丸（3×3） */
    L.push({ y: 864 + 1, f: () => { const r = put(q, 'city_keep_' + st + '_' + Math.max(1, Math.min(5, hm)), 1440, 864);   /* 本丸不登記圖框：點中央 3×3 格才算（圖太大會吃掉周圍格） */
      if (TK.qBld(x, -1)) put(q, 'site_scaffold', 1440, 864 - 60, { sc: 1.62 });   /* 升級中：鷹架搭在正殿上（原本放在右下角，壓住圍牆） */
      if (q.z >= 0.3 || p.sel === CK()) PL.push(() => plaque(q, 1440, 864 + 112, '本丸', hm, TK.qBld(x, -1) ? 'work' : null, true)); p._keepTop = r ? r[1] : sy(q, 600); } });
    LI.push([1440, 760, 2]);
    /* 主街上的格位：攤販（商業）、燈籠與巡邏（治安）、祭典（秋收） */
    const arms = [[1, 0], [-1, 0], [0, 1], [0, -1]], slots = [];
    for (let d = 2; d <= R; d++) for (const [a, b] of arms) for (const sd of [1, -1]) { const i = cg.C + a * d, j = cg.C + b * d; slots.push({ i, j, d, sd, ax: a ? 0 : 1, a, b }); }
    const take = f => { const n = slots.findIndex(f); return n < 0 ? null : slots.splice(n, 1)[0]; }, sPos = s => (s.ax ? [s.i + s.sd * 0.36, s.j] : [s.i, s.j + s.sd * 0.36]);
    const fest = (sea === 2 && x.o && ((x.dev && x.dev.agr) || 0) >= 600) || !!(x.buf && x.buf.fest && x.buf.fest.u > S().t);
    if (fest) { const s = take(s2 => s2.d === 2 && s2.b === 1 && s2.sd === -1) || take(s2 => s2.d === 2); if (s) { const [u, v] = sPos(s), [mx, my] = cg.pos(u, v); prop('prop_yagura', u, v); LI.push([mx, my - 50, 1.2]); }
      for (let d = 2; d <= R; d++) for (const [a, b] of arms) { const i = cg.C + a * d, j = cg.C + b * d; prop('prop_lantern_string', i, j, { fl: !!a, dy: 2 }); LI.push([cg.pos(i, j)[0], cg.pos(i, j)[1] - 30, 0.6]); } }
    if (x.o && sec >= 60) { for (const [a, b] of arms) for (const sd of [1, -1]) { const s = take(s2 => s2.d === 2 && s2.a === a && s2.b === b && s2.sd === sd); if (s) { const [u, v] = sPos(s); prop('prop_lantern_row', u, v, { fl: s.ax === 1 }); LI.push([cg.pos(u, v)[0], cg.pos(u, v)[1] - 30, 0.7]); } }
      if (R > 2) for (const [a, b] of arms) { const s = take(s2 => s2.d === R && s2.a === a && s2.b === b && s2.sd === 1); if (s) { const [u, v] = sPos(s); prop('prop_patrol_post', u, v); } } }
    const nStall = x.o ? Math.min(8, Math.round(((x.dev && x.dev.com) || 0) / 150)) : 0; slots.sort((s1, s2) => s1.d - s2.d || s2.sd - s1.sd);
    for (let n = 0; n < nStall && slots.length; n++) { const s = slots.shift(), [u, v] = sPos(s); prop('prop_stall_' + BW(st) + '_' + (1 + (n % 2)), u, v, { fl: s.sd < 0 }); }
    /* 農業：田地旁的季節擺設 */
    const farm = [null, 'prop_scarecrow', 'prop_hasa', 'prop_haystack'][sea]; if (farm) bTiles('ta').forEach(([i, j], n) => { prop(farm, i + 0.22, j + 0.22); if (sea === 2) prop('prop_rice_' + (1 + n % 3), i + 0.38, j - 0.02); });
    /* 庫存：倉庫格旁 0–3 堆 */
    const lvR = r => { const v = fs.res[r] || 0; return v >= 8000 ? 3 : v >= 3000 ? 2 : v >= 800 ? 1 : 0; };
    bTiles('souko').slice(0, 1).forEach(([i, j]) => { [['food', 'rice', 0.38, 0], ['wood', 'timber', 0, 0.38], ['stone', 'stone', 0.22, 0.22]].forEach(([r, n2, a, b]) => { const l = lvR(r); if (l) prop('prop_' + n2 + '_' + l, i + a, j + b); }); });
    /* 駐軍：兵營、校場格上 0–3 隊，旗套勢力色 */
    const nT = x.o ? Math.min(3, Math.ceil(TK.teams(x.tr) / 5)) : 0, tT = bTiles('heiei').concat(bTiles('kojo')), col = (M().fcol ? M().fcol(x.o) : '#c9a45c');
    for (let n = 0; n < (tT.length ? nT : Math.min(1, nT)); n++) { let u = 7.45, v = 7.45; if (tT.length) { const [i, j] = tT[n % tT.length], o = [[0.28, -0.08], [-0.08, 0.28], [0.18, 0.18]][Math.floor(n / tT.length) % 3]; u = i + o[0]; v = j + o[1]; } const [mx, my] = cg.pos(u, v);
      L.push({ y: my + 2, f: () => { const r = put(q, 'prop_troops_' + EW(st), mx, my, { cb: 1 }); if (!r) return; const fx = r[0] + r[2] * 0.82, fy = r[1] + r[3] * 0.05, z = q.z; c.fillStyle = '#3a2a1a'; c.fillRect(fx, fy - 26 * z, 2 * z, 30 * z); c.fillStyle = col; c.fillRect(fx + 2 * z, fy - 26 * z, 12 * z, 18 * z); } }); }
    /* 通商：港口附近的湖面上有船 */
    const ports = bTiles('minato'); if (ports.length && x.o) { const nb = Math.min(3, 1 + Object.keys(S().R || {}).filter(k => k.split('|').includes(x.o) && S().R[k].pt).length), lk = [];
      for (let i = 0; i < NN(); i++) for (let j = 0; j < NN(); j++) if (cg.terAt(id, i, j) === 'lake') lk.push([i, j]); WT.forEach((kd, k2) => { const [i, j] = cg.unkey(k2); if (!cg.axis(i, j)) lk.push([i, j]); });
      lk.sort((A, B) => Math.hypot(A[0] - ports[0][0], A[1] - ports[0][1]) - Math.hypot(B[0] - ports[0][0], B[1] - ports[0][1]));
      lk.slice(0, nb).forEach(([i, j], n) => { const bob = Math.sin((G.t + n * 40) / 50) * 0.04, [mx, my] = cg.pos(i + bob, j - bob * 0.5); L.push({ y: my - 2, f: () => put(q, 'boat_' + BW(st) + (n ? '_sail' : '_idle'), mx, my + 10, { sc: 0.62, fl: n % 2 === 1 }) }); }); }
    /* 城牆：直段、轉角塔、城門；被打壞的段換破口、冒煙、殘骸 */
    const W = cg.walls(id);
    for (const w of W) { const E = cg.wallEdges(id, w.r), HP = x.wall && x.wall[w.li], vtx = {};
      E.forEach((e, n) => { const [mx, my] = cg.pos((e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2), fl = e.a[1] === e.b[1], v = HP && HP.length ? HP[Math.min(HP.length - 1, Math.floor(n * HP.length / E.length))] : 1, br = e.gate ? w.br && v < 0.5 : v < 0.5;
        [e.a, e.b].forEach(pt => { const kk = pt.join(','); vtx[kk] = (vtx[kk] || 0) + 1; });
        const fr = e.side === 'sw' || e.side === 'se', inK = cg.key(Math.round(e.a[0] + e.b[0] - e.out[0]), Math.round(e.a[1] + e.b[1] - e.out[1])), see = fr && (used.has(inK) || p.sel === inK || (cg.d(...cg.unkey(inK)) <= 1));   /* 前排的牆擋到裡面的建物：半透明 */
        L.push({ y: my + (fr ? 1 : 0), f: () => put(q, wallN(st, w.tier, (e.gate ? 'gate' : 'seg') + (br ? '_br' : '')), mx, my, { fl, al: see && !e.gate ? 0.5 : undefined, hits: e.gate && x.o === pf() ? hits : null, hk: '_gate' }) });   /* 點城門＝打開城防 */
        if (br && !e.gate) { const o = [e.out[0] - (e.a[0] + e.b[0]) / 2, e.out[1] - (e.a[1] + e.b[1]) / 2]; prop('prop_debris', (e.a[0] + e.b[0]) / 2 + o[0] * 0.35, (e.a[1] + e.b[1]) / 2 + o[1] * 0.35); if (n % 2 === 0) L.push({ y: my + 3, f: () => put(q, 'site_smoke', mx, my - 30, { al: 0.85 }) }); } });
      const lo = cg.C - w.r - 0.5, hi = cg.C + w.r + 0.5;
      for (const kk in vtx) { const [u, v] = kk.split(',').map(Number), corner = (u === lo || u === hi) && (v === lo || v === hi); if (!corner && vtx[kk] > 1) continue; const [mx, my] = cg.pos(u, v); L.push({ y: my + 2, f: () => put(q, wallN(st, w.tier, 'post'), mx, my) }); } }
    walkers(p, x, live, NS, st, L, x.o ? sec : 40);
    L.sort((a, b) => a.y - b.y).forEach(o => o.f());
    /* 晝夜：黃昏疊色＋燈火 */
    if (dusk > 0) { c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = `rgb(${255 - 30 * dusk | 0},${255 - 85 * dusk | 0},${255 - 120 * dusk | 0})`; c.fillRect(0, 0, G.LW, G.LH); c.globalCompositeOperation = 'lighter';
      for (const [mx, my, s] of LI) { const X0 = sx(q, mx), Y0 = sy(q, my), r = 34 * s * q.z, g = c.createRadialGradient(X0, Y0, 1, X0, Y0, r); g.addColorStop(0, `rgba(255,170,80,${0.3 * dusk})`); g.addColorStop(1, 'rgba(255,140,60,0)'); c.fillStyle = g; c.fillRect(X0 - r, Y0 - r, r * 2, r * 2); } c.restore(); }
    /* 雪 */
    if (sea === 3 || ter === 'snow') { c.fillStyle = 'rgba(255,255,255,.75)'; for (let k = 0; k < 70; k++) { const fx = (k * 97.3 + G.t * (0.3 + (k % 3) * 0.15) + Math.sin((G.t + k * 20) / 40) * 6) % G.LW, fy = (k * 53.7 + G.t * (0.6 + (k % 5) * 0.12)) % G.LH; c.fillRect(fx, fy, 1.5 + (k % 2), 1.5 + (k % 2)); } }
    if (TK.ZONE && x.o === pf()) { p._ban = p._ban || []; for (const o of TK.ZONE.fresh(x)) p._ban.push(Object.assign({ t0: 0 }, o)); }   /* r3.819：町成立的橫幅只跳一次，之後在設施一覽查 */
    PLR.length = 0; PL.forEach(f => f());   /* 名牌最後畫，不被城牆、建築蓋住 */
    if (TK.CL) { TK.CL.sayDraw(q, p); p._evB = TK.CL.bubbles(q, p); }   /* 421：居民說話、事件氣泡 */
    if (p._ban && p._ban.length) { const bn = p._ban[0]; if (!bn.t0) bn.t0 = G.t; const e = G.t - bn.t0, al = Math.min(1, e / 15, Math.max(0, (210 - e) / 30)); if (e > 210) p._ban.shift();
      else { const c2 = ctx(), w2 = Math.min(G.LW - 80, 360), h2 = 58, bx = (G.LW - w2) / 2, by = G.LH - G.SAFE.b - 100; c2.save(); c2.globalAlpha = al; if (!K.h3('ui_banner_h', bx, by, w2, h2)) X.box(bx, by, w2, h2, 'rgba(40,24,12,.9)', '#f0d896', 8);
        G.txt(bn.n, G.LW / 2, by + 20, 17, '#f0d896', 'center', G.FONT_S, 900); G.txt(X.fit(bn.t, w2 - 24, 13), G.LW / 2, by + 42, 13, '#efe6d2', 'center', G.FONT_S, 900); c2.restore(); } }
    if (p.mode === 'lmb' && p.lz && TK.ZONE) { const ZO = TK.ZONE, ok = new Set(); for (let i = 0; i < NN(); i++) for (let j = 0; j < NN(); j++) { const t = cg.key(i, j); if (ZO.tileOk(id, p.lz, t) === true) ZO.cells(t).forEach(c2 => ok.add(c2)); } ok.forEach(c2 => { const [i, j] = cg.unkey(c2); tileGlow(q, i, j, 'ok', 0.8); }); }
    if (p.mode === 'road') for (let i = 0; i < NN(); i++) for (let j = 0; j < NN(); j++) { if (cg.isRb(x, i, j)) tileGlow(q, i, j, 'sel'); else if (cg.isRd(x, i, j) || cg.can(id, i, j) === true) tileGlow(q, i, j, 'ok', 0.7); }
    if (p.sel && p.sel !== CK()) { const [i, j] = cg.unkey(p.sel); tileGlow(q, i, j, 'sel'); }
    if (p.sel === CK()) { c.save(); c.beginPath(); diamond(c, q, 1); c.strokeStyle = '#f0d896'; c.lineWidth = 2; c.shadowColor = '#f0d896'; c.shadowBlur = 8; c.stroke(); c.restore(); }
    overlays(q, p); banner(q, p); return q; }
  /* 水岸格：A4 的圖到之前用程式畫（水面、護岸、波光） */
  /* 特色建築動件（_fx，與主圖同畫布錨點）：水輪、齒輪繞 pivot 轉；煙上下飄、淡入淡出；光脈動 */
  function fxL(q, fn, x, y) { const n = fn + '_fx', im = ci(n), m = META[n], pv = META[n + '@pv']; if (!im || !m) return; const c = ctx(), z = q.z, X0 = sx(q, x) - m[2] * z, Y0 = sy(q, y) - m[3] * z, t = G.t / 60;
    c.save(); const k = (FEATK[fn.replace('city_feat_', '')] || ''); if (/輪|齒/.test(k) && pv) { c.translate(X0 + pv[0] * z, Y0 + pv[1] * z); c.rotate(t * (/齒/.test(k) ? 1.2 : 0.8)); c.drawImage(im, -pv[0] * z, -pv[1] * z, m[0] * z, m[1] * z); }
      else if (/煙/.test(k)) { c.globalAlpha = 0.55 + 0.35 * Math.sin(t * 1.3); c.drawImage(im, X0, Y0 - (Math.sin(t * 0.9) + 1) * 3 * z, m[0] * z, m[1] * z); }
      else { c.globalAlpha = 0.5 + 0.5 * Math.abs(Math.sin(t * 1.6)); c.globalCompositeOperation = 'lighter'; c.drawImage(im, X0, Y0, m[0] * z, m[1] * z); } c.restore(); }
  const FEATK = { '01_0': '水輪', '05_1': '煙', '05_2': '煙', '16_2': '煙', '20_2': '光', '23_1_b': '煙', '25_2': '光', '28_2': '齒輪' };
  function water(q, i, j, kind, ter, sea) { const [mx, my] = CG().pos(i, j), sea2 = ter === 'harbor' ? 'sea' : 'river', snow = sea === 3 || ter === 'snow', n = 'tile_shore_' + sea2 + '_' + (kind === 'out' ? 'out' : 'edge') + (snow && kind !== 'out' ? '_snow' : '');
    if (ci(n)) { put(q, n, mx, my, { fl: kind === 'v' }); return; }
    const c = ctx(), P2 = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(([a, b]) => { const [u, v] = CG().pos(i + a, j + b); return [sx(q, u), sy(q, v)]; });
    c.save(); c.beginPath(); P2.forEach((v, k) => (k ? c.lineTo(v[0], v[1]) : c.moveTo(v[0], v[1]))); c.closePath(); const g = c.createLinearGradient(P2[0][0], P2[0][1], P2[2][0], P2[2][1]);
    g.addColorStop(0, sea2 === 'sea' ? (snow ? '#6f97ad' : '#2c6688') : (snow ? '#7d9c98' : '#3f7468')); g.addColorStop(1, sea2 === 'sea' ? (snow ? '#94b6c6' : '#4a8eab') : (snow ? '#a3bcb6' : '#5d9285')); c.fillStyle = g; c.fill(); c.clip();
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.2; for (let k = 0; k < 3; k++) { const ph = (G.t / 90 + k * 0.37 + (i * 3 + j) * 0.13) % 1, [u, v] = CG().pos(i - 0.3 + ph * 0.6, j + 0.3 - ph * 0.6 + (k - 1) * 0.25); c.beginPath(); c.ellipse(sx(q, u), sy(q, v), 9 * q.z, 2.5 * q.z, 0, 0, Math.PI); c.stroke(); } c.restore();
    const edge = (a, b) => { const [u1, v1] = CG().pos(a[0], a[1]), [u2, v2] = CG().pos(b[0], b[1]); c.beginPath(); c.moveTo(sx(q, u1), sy(q, v1)); c.lineTo(sx(q, u2), sy(q, v2)); c.stroke(); };
    c.save(); c.lineCap = 'round'; c.strokeStyle = sea2 === 'sea' ? 'rgba(120,108,92,.95)' : 'rgba(96,80,52,.9)'; c.lineWidth = 7 * q.z; if (kind !== 'v') edge([i + 0.5, j - 0.5], [i + 0.5, j + 0.5]); if (kind !== 'u') edge([i - 0.5, j + 0.5], [i + 0.5, j + 0.5]);
    c.strokeStyle = 'rgba(230,240,240,.5)'; c.lineWidth = 1.5 * q.z; c.setLineDash([4 * q.z, 5 * q.z]); c.lineDashOffset = -G.t / 6; if (kind !== 'v') edge([i + 0.42, j - 0.5], [i + 0.42, j + 0.5]); if (kind !== 'u') edge([i - 0.5, j + 0.42], [i + 0.5, j + 0.42]); c.restore(); }
  /* 範圍外的四季樹 */
  const decoT = (ter, st, sea, h) => ter === 'desert' ? (sea === 3 ? '' : 'tile_forest_desert') : ter === 'yokai' ? 'tile_forest_yokai' + (h ? '_b' : '') : ter === 'snow' || sea === 3 ? 'season_cedar'
    : st === 'jp' || st === 'cn' ? ['season_sakura', h ? 'season_bamboo' : 'season_summer', 'season_maple'][sea] : ter === 'nordic' ? (h ? 'season_pine_west' : 'tile_forest_nordic') : st === 'gr' ? (h ? 'season_olive' : ['season_apple', 'season_summer', 'season_olive'][sea]) : [h ? 'season_apple' : 'tile_forest_a', h ? 'season_summer' : 'tile_forest_b', 'season_maple'][sea];
  const BW = st => (st === 'jp' ? 'jp' : st === 'cn' ? 'cn' : 'west');
  /* 港口棧橋朝右上（−v）；水在左上（−u）時鏡像 */
  function portFlip(id, i, j) { const cg = CG(), lk = (a, b) => cg.terAt(id, i + a, j + b) === 'lake', R = cg.R(S().X[id]), lo = cg.C - R, ter = cg.terOf(id);
    if (lk(0, -1) || lk(1, -1) || lk(-1, -1)) return false; if (lk(-1, 0) || lk(-1, 1)) return true; if (ter === 'river') return true; return ter === 'harbor' && i === lo && j !== lo; }
  /* 影響範圍、加成來源、建造預覽、移建目標（第 2 期） */
  function partners(id, k, tile, lv, skip) { const x = S().X[id], cg = CG(), [ti, tj] = cg.unkey(tile), out = [];
    (x.b || []).forEach((b, n) => { if (!b || !b.t || n === skip || b.t === tile) return; const [i, j] = cg.unkey(b.t); if (!cg.inRange(ti, tj, lv, i, j)) return; const v = cg.ADJ.filter(a => a[0] === k && a[1] === b.k).reduce((s2, a) => s2 + a[2], 0); if (v) out.push([i, j, v]); });
    for (let i = 0; i < NN(); i++) for (let j = 0; j < NN(); j++) { const t = cg.terAt(id, i, j); if (((k === 'kaji' && t === 'mine') || (k === 'ishi' && t === 'quarry')) && cg.inRange(ti, tj, lv, i, j)) out.push([i, j, 0.3]); }
    return out; }
  function rangeGlow(q, id, k, tile, lv, skip) { const cg = CG(), [ti, tj] = cg.unkey(tile), r = cg.rng(lv);
    const c = ctx(); for (const [i, j, v] of partners(id, k, tile, lv, skip)) {   /* r3.819：只描有加成的格子＋小標，不再整片黃 */
      const P4 = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(([a, b]) => tileS(q, i + a, j + b)), col = v > 0 ? '#8fe070' : '#ff8a70'; c.save(); c.beginPath(); P4.forEach(([x2, y2], n) => (n ? c.lineTo(x2, y2) : c.moveTo(x2, y2))); c.closePath();
      c.strokeStyle = col; c.lineWidth = 2; c.setLineDash([6, 4]); c.stroke(); c.restore(); const [cx, cy] = tileS(q, i, j), t = (v > 0 ? '+' : '') + Math.round(v * 100) + '%'; c.font = `900 ${11 * G.FS()}px ${G.FONT}`; const w2 = c.measureText(t).width + 10;
      X.box(cx - w2 / 2, cy - 9, w2, 18, 'rgba(26,15,12,.82)', col, 9); G.txt(t, cx, cy + 1, 12, col, 'center', G.FONT, 900); } }
  function overlays(q, p) { const id = p.id, x = S().X[id], cg = CG(), st = sty(id);
    if (p.mode === 'build' && p.bt) { const [i, j] = cg.unkey(p.bt), [mx, my] = cg.pos(i, j); if (p.pick) { rangeGlow(q, id, p.pick, p.bt, 1); put(q, bName(p.pick, st, 1), mx, my, { al: 0.6, fl: p.pick === 'minato' && portFlip(id, i, j) }); }
      tileGlow(q, i, j, 'sel'); return; }
    if (p.mode === 'move' && p.mi !== undefined && x.b[p.mi]) { for (let i = 0; i < NN(); i++) for (let j = 0; j < NN(); j++) { const r = cg.moveOk(id, p.mi, cg.key(i, j)); if (r === true) tileGlow(q, i, j, 'ok', 0.8); else if (r === 'swap') tileGlow(q, i, j, 'swap'); }
      const b = x.b[p.mi], [bi, bj] = cg.unkey(b.t); tileGlow(q, bi, bj, 'here');
      if (p.mt) { rangeGlow(q, id, b.k, p.mt, b.lv, p.mi); const [i, j] = cg.unkey(p.mt), [mx, my] = cg.pos(i, j); put(q, bName(b.k, st, b.lv), mx, my, { al: 0.6, fl: b.k === 'minato' && portFlip(id, i, j) }); tileGlow(q, i, j, 'sel'); } return; }
    if (p.sel && p.sel !== CK()) { const bi = cg.bAt(x)[p.sel]; if (bi !== undefined && bi >= 0) rangeGlow(q, id, x.b[bi].k, p.sel, x.b[bi].lv, bi); } }
  /* 城名直條：本丸上方 */
  function banner(q, p) { if (p._bid !== p.id) { p._bid = p.id; p._bt = G.t; } const age = G.t - p._bt; if (age > 200) return; const c0 = ctx(); c0.save(); c0.globalAlpha = Math.min(1, (200 - age) / 40); banner0(q, p); c0.restore(); }   /* 城名旗：剛進城（或換城）時顯示約 3 秒，之後淡出 */
  function banner0(q, p) { const nm = [...M().siteName(p.id)], n = nm.length, w = 30, k = w / 40, top = 30 * k, bot = 16 * k, step = 17, h = Math.round(top + n * step + bot + 4), c = ctx();
    const f = S().X[p.id].o, col = (M().fcol ? M().fcol(f) : (D().FB[f] || {}).col) || '#c9a45c', x0 = sx(q, 1440) - w / 2, y0 = Math.max(G.SAFE.t + 42, (p._keepTop || sy(q, 640)) - h - 30); if (y0 + h + 30 > sy(q, 864 + 112) - 4) return;   /* 會蓋到本丸名牌就不畫 */   /* 原圖 40×240：上蓋 30、下蓋 16、左側色帶寬 6 */
    if (K.v3('ui_banner_v', x0, y0, w, h)) { c.fillStyle = col; c.fillRect(x0 + 4 * k, y0 + top - 4, 6 * k, h - top - bot + 6); } else { X.box(x0, y0, w, h, 'rgba(26,15,12,.86)', '#c9a45c', 3); c.fillStyle = col; c.fillRect(x0, y0, 4, h); }
    nm.forEach((ch, i) => G.txt(ch, x0 + w * 0.6, y0 + top + step / 2 + i * step, 14, '#f6ecd6', 'center', G.FONT_S, 900));
    M().crest(x0 + w / 2, y0 + h + 13, 13, col, M().crestOf ? M().crestOf(f) : null); }
  /* 特色建築的效果：[項目, 數值] */
  const FEN = { gold: '金收入', food: '糧收入', wood: '木材每月', stone: '石材每月', iron: '鐵每月', sec: '治安每月', rp: '研發點', wdT: '傷兵歸隊', rec: '補兵每月' }, featTxt = id => { const fe = ((D().N.city || {}).feat || {})[id] || ['', '', 0], pct = fe[1] === 'gold' || fe[1] === 'food' || fe[1] === 'rp'; return [FEN[fe[1]] || '', pct ? '+' + Math.round(fe[2] * 100) + '%' : fe[1] === 'wdT' ? '快 ' + fe[2] * 10 + ' 日' : fe[1] ? '+' + (/^(wood|stone|iron|sec|rec)$/.test(fe[1]) ? fe[2] * 3 : fe[2]) : '']; };
  /* ---------- 頂列、左下、左側圓鈕 ---------- */
  const cities = () => TK.sitesOf(pf()).filter(i => S().X[i].city).sort((a, b) => (S().X[b].cap - S().X[a].cap) || (a < b ? -1 : 1));
  function topBar(p, live) { const id = p.id, x = S().X[id], fs = S().F[pf()], inc = TK.mInc(id), c = ctx(), h = 34, y = G.SAFE.t;
    if (TK.U2 && TK.U2.meta && TK.U2.img('u2_bar_top')) { TK.U2.draw('u2_bar_top', 0, y - G.SAFE.t, G.LW, h + G.SAFE.t); } else if (!K.h3('ui_topbar', 0, y, G.LW, h)) { c.fillStyle = 'rgba(26,15,12,.88)'; c.fillRect(0, y, G.LW, h); }   /* r3.826：城內頂列＝清單頁同款深藍頂列 */
    let tx = 8 + G.SAFE.l; const lead = (D().FB[pf()] || {}).lead; if (lead && S().H[lead]) { face(lead, tx + 14, y + h / 2, 13); c.save(); c.strokeStyle = '#c9a45c'; c.lineWidth = 1.5; c.beginPath(); c.arc(tx + 14, y + h / 2, 13.5, 0, Math.PI * 2); c.stroke(); c.restore();
      if (live) X.push({ x: tx, y, w: 30, h, t: 'lordFace', f: () => X.panel({ k: 'heroes', sel: lead, back: p }) }); tx += 32; }
    const L = cities(), ix = L.indexOf(id), go = d => { if (L.length < 2) return; p.id = L[(ix + d + L.length) % L.length]; p.cam = null; p.sel = null; p.mode = null; };
    const arrow = d => { const c2 = ctx(), cx = tx + 11, cy = y + h / 2, on = L.length > 1; c2.fillStyle = on ? '#c9a45c' : 'rgba(201,164,92,.3)'; c2.beginPath(); c2.moveTo(cx - 5 * d, cy - 7); c2.lineTo(cx + 6 * d, cy); c2.lineTo(cx - 5 * d, cy + 7); c2.closePath(); c2.fill();
      if (live && on) X.push({ x: tx, y, w: 22, h, t: d < 0 ? 'prevCity' : 'nextCity', f: () => go(d) }); tx += 24; };
    arrow(-1); const nm = M().siteName(id); G.txt(nm, tx, y + h / 2, 15, '#f0d896', 'left', G.FONT_S, 900); c.font = `900 ${15 * G.FS()}px ${G.FONT_S}`; tx += c.measureText(nm).width + 6;
    X.box(tx, y + 9, 38, 17, x.cap ? '#b8352a' : 'rgba(201,164,92,.25)', '#c9a45c', 8); G.txt(x.cap ? '主城' : '分城', tx + 19, y + h / 2 + 1, 12, '#efe6d2', 'center', G.FONT, 900); tx += 42; arrow(1); tx += 6;
    const right = G.LW - 130 - G.SAFE.r, cw = (right - tx) / 5;
    { let bx = tx; const cmp = cw < 88; for (const r of TK.RES) { if (bx + (cmp ? 46 : 70) > right) break; const v = fs.res[r] || 0, d = Math.round(inc[r] || 0), u = X.resChip(r, bx, y + h / 2, v, d, cmp); bx += Math.max(u + (cmp ? 7 : 12), cmp ? 46 : Math.min(cw, 92)); } }   /* r3.825：窄畫面照實際寬度排，放不下的資源不畫（不再互相蓋住） */   /* 跟天下圖同一種：上色圖示＋金／糧…＋收支；沒有收支不畫「—」 */
    G.txt(TK.mdTxt(), G.LW - 44 - G.SAFE.r, y + h / 2 + 1, 13, '#f0d896', 'right', G.FONT_S, 900);
    xBtn(G.LW - 36 - G.SAFE.r, y + 2, 30, () => { if (live && paneOpen(p)) closePane(p); else X.back(); }); }   /* 詳情窗開著先關詳情窗，再按一次才離開城內 */
  function statusChips(p) { const x = S().X[p.id], y = G.LH - 30 - G.SAFE.b; let tx = SBX() + 4; const c = ctx(), sec = (x.dev && x.dev.sec) || 0, W = CG().walls(p.id), nb = x.b.filter(Boolean).length;
    const lim = G.LW - 8 - G.SAFE.r - 3 * 74 - 8;   /* r3.825：不壓到右下的設施一覽／收支／旬報 */
    const chip = (t, col) => { c.font = `900 ${11 * G.FS()}px ${G.FONT}`; const w = c.measureText(t).width + 18; if (tx + w > lim) { tx = 1e9; return; } chipBg(tx, y, w, 22, 'rgba(26,15,12,.78)', 'rgba(201,164,92,.55)', 11); G.txt(t, tx + w / 2, y + 12, 12, col || '#efe6d2', 'center', G.FONT, 900); tx += w + 6; };
    chip(TK.dateTxt(), '#f0d896'); chip('人口 ' + num(x.pop) + '／' + num(TK.popCap(x))); chip('治安 ' + Math.round(sec), sec < 30 ? '#e8806c' : sec < 60 ? '#e8c070' : '#a8d888');
    chip('城牆 ' + W.length + ' 道' + (W.some(w => w.dmg) ? '　修復中' : ''), W.some(w => w.dmg) ? '#e8c070' : '#efe6d2'); chip('建築 ' + nb + '／' + TK.slots(x)); }
  function sideBtns(p) { const y0 = G.SAFE.t + 40, x0 = SBX(), c = ctx(), B = [['hero', '人事', 'icon_cmd_jinji', 'u2_ic_busho'], ['mil', '軍事', 'icon_cmd_gunji', 'u2_ic_gunji'], ['d', '開發', 'icon_cmd_naisei', 'u2_ic_kaihatsu'], ['w', '城防', 'icon_tech_fortification', 'u2_ic_jobo'], ['road', '大路', 'icon_cmd_tansaku', 'u2_ic_road']];
    const vh = Math.max(48, G.LH - G.SAFE.b - 34 - y0), sp = Math.max(48, Math.min(58, Math.floor(vh / B.length))), tot = B.length * sp, cs = sp < 54 ? 36 : 42;   /* 間距照畫面高度算：6 顆都放得下（登用併進武將面板的「在野武將」） */ p._sb = tot > vh ? [x0 - 6, y0, 56, vh] : null; p.sbY = Math.max(0, Math.min(Math.max(0, tot - vh), p.sbY || 0)); const r0 = X.reg();   /* 同右側武將欄：固定間距，超出上下拖曳（p.sbY） */
    c.save(); c.beginPath(); c.rect(x0 - 8, y0 - 2, 60, vh + 2); c.clip();
    B.forEach(([k, t, ic, ic2], i) => { const cx = x0 + 22, cy = y0 + i * sp + cs / 2 - p.sbY; if (cy + 32 < y0 || cy - 22 > y0 + vh) return; X.setReg(r0 && cy - 22 >= y0 - 4 && cy + 30 <= y0 + vh + 4); const on = k === 'road' ? p.mode === 'road' : p.tab === k;
      const U2 = TK.U2; if (U2 && U2.meta && U2.img('u2_medal')) { U2.draw('u2_medal', cx - cs / 2, cy - cs / 2, cs, cs); if (on) U2.draw('u2_medal_on', cx - cs * 0.56, cy - cs * 0.56, cs * 1.12, cs * 1.12); U2.draw(ic2, cx - cs * 0.3, cy - cs * 0.34, cs * 0.6, cs * 0.6); chipBg(cx - 21, cy + cs / 2 - 3, 42, 15, 'rgba(26,15,12,.85)', 'rgba(201,164,92,.6)', 7); G.txt(t, cx, cy + cs / 2 + 4.5, 11, '#f6ecd6', 'center', G.FONT_S, 900); }   /* r3.826：城內左側也用圓形功能鍵 */
      else { if (!K.fix(on ? 'ui_round_on' : 'ui_round_n', cx - cs / 2, cy - cs / 2, cs, cs)) { c.save(); c.beginPath(); c.arc(cx, cy, cs / 2 - 3, 0, Math.PI * 2); c.fillStyle = on ? 'rgba(120,70,20,.92)' : 'rgba(26,15,12,.82)'; c.fill(); c.lineWidth = 2; c.strokeStyle = on ? '#f0d896' : '#c9a45c'; c.stroke(); c.restore(); }
      K.iconL(ic, cx, cy - 1, cs * 0.52, on ? '#fff0c0' : '#e8d4a0'); chipBg(cx - 21, cy + cs / 2 - 3, 42, 15, 'rgba(26,15,12,.85)', 'rgba(201,164,92,.6)', 7); G.txt(t, cx, cy + cs / 2 + 4.5, 11, '#efe6d2', 'center', G.FONT_S, 900); }
      X.push({ x: cx - 24, y: cy - cs / 2 - 2, w: 48, h: sp, t: 'side_' + k, f: () => { if (k === 'road') { p.mode = p.mode === 'road' ? null : 'road'; p.sel = null; p.tab = 'b'; }
        else if (k === 'hero') X.panel({ k: 'heroes', at: p.id, back: p }); else if (k === 'mil') X.panel({ k: 'mil', back: p }); else if (k === 'd' && U.ext.v2dev) X.panel({ k: 'v2dev', id: p.id, back: p });    /* r3.826：城主改卷軸卡 */   /* r3.826：開發改用新版卷軸卡 */
        else { p.tab = p.tab === k ? 'b' : k; p.wp = null; p.mode = null; p.sel = null; } } }); });
    c.restore(); X.setReg(r0); if (tot > vh) { const bh = Math.max(16, vh * vh / tot), by = y0 + (vh - bh) * (p.sbY / (tot - vh)); c.fillStyle = 'rgba(240,216,150,.55)'; c.fillRect(x0 - 5, by, 3, bh); } }

  /* ---------- 第 4 期：武將頭像列、即時訊息、下方分頁（設施一覽、收支、旬報） ---------- */
  const heroesAt = id => { const s = S(), x = s.X[id]; return Object.keys(s.H).filter(n => { const h = s.H[n]; return h.f === pf() && h.at === id && !h.cap && !h.dead; }).sort((a, b) => ((x.lord === b) - (x.lord === a)) || ((s.H[b].lv || 0) - (s.H[a].lv || 0))); };
  function face(n, cx, cy, r, dim) { const c = ctx(); c.save(); c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fillStyle = '#2a1d12'; c.fill(); c.clip(); TK.PORT.draw(n, cx - r, cy - r, r * 2, r * 2); if (dim) { c.fillStyle = 'rgba(20,14,8,.5)'; c.fillRect(cx - r, cy - r, r * 2, r * 2); } c.restore(); }
  /* 右側武將欄：間距 60（名字不被下一個頭像蓋住），超出可上下拖曳捲動（p.hcY） */
  function heroCol(p, yMax) { const L = heroesAt(p.id).filter(n => !TK.isLord(n)),   /* 勢力主不列（點了會自己跟自己說話） */ x = S().X[p.id], c = ctx(), cx = G.LW - 28 - G.SAFE.r, y0 = G.SAFE.t + 44, sp = 64, vh = Math.max(sp, yMax - y0), tot = L.length * sp;
    p._hc = [cx - 30, y0, 60, vh]; p.hcY = Math.max(0, Math.min(Math.max(0, tot - vh), p.hcY || 0)); const r0 = X.reg();
    c.save(); c.beginPath(); c.rect(cx - 32, y0 - 2, 64, vh + 2); c.clip();
    L.forEach((n, i) => { const h = S().H[n], cy = y0 + i * sp + 22 - p.hcY; if (cy + 40 < y0 || cy - 24 > y0 + vh) return; X.setReg(r0 && cy - 22 >= y0 - 4 && cy + 36 <= y0 + vh + 4);
      const loy = TK.isLord(n) ? 100 : (h.loy || 0), col = loy >= 70 ? '#8cc86a' : loy >= 40 ? '#e8c070' : '#e8806c';
      face(n, cx, cy, 18, h.busy); K.fix('ui_face_ring', cx - 23, cy - 23, 46, 46); c.save(); c.lineWidth = 3; c.strokeStyle = 'rgba(26,15,12,.85)'; c.beginPath(); c.arc(cx, cy, 20.5, 0, Math.PI * 2); c.stroke(); c.strokeStyle = col; c.beginPath(); c.arc(cx, cy, 20.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * loy / 100); c.stroke(); c.restore();
      if (x.lord === n) { if (!K.fix('ui_badge_lord', cx + 7, cy + 8, 18, 16)) X.box(cx + 8, cy + 8, 16, 14, '#854f0b', '#f0d896', 7); G.txt('主', cx + 16, cy + 15.5, 11, '#fff0c0', 'center', G.FONT_S, 900); }
      chipBg(cx - 31, cy + 23, 62, 17, 'rgba(26,15,12,.82)', 'rgba(201,164,92,.5)', 6); G.txt(X.fit(n, 58, 12), cx, cy + 31.5, 12, h.busy ? '#a89a80' : '#efe6d2', 'center', G.FONT_S, 900);
      if (TK.CL && TK.CL.pv(n, p.id)) { if (!K.fix('ui_badge_alert', cx - 24, cy - 23, 18, 18)) { c.save(); c.beginPath(); c.arc(cx - 15, cy - 14, 8, 0, Math.PI * 2); c.fillStyle = '#b8352a'; c.fill(); c.strokeStyle = '#f0d896'; c.lineWidth = 1.5; c.stroke(); c.restore(); } G.txt('！', cx - 14.5, cy - 13.5, 12, '#fff0c0', 'center', G.FONT_S, 900); }
      X.push({ x: cx - 27, y: cy - 22, w: 54, h: 60, t: 'hc_' + n, f: () => (TK.CL ? TK.CL.heroTalk(p, n) : X.panel({ k: 'heroes', sel: n, back: p })) }); });
    c.restore(); X.setReg(r0);
    if (tot > vh) { const bh = Math.max(16, vh * vh / tot), by = y0 + (vh - bh) * (p.hcY / (tot - vh)); c.fillStyle = 'rgba(240,216,150,.55)'; c.fillRect(cx + 30, by, 3, bh); } }
  const RQ = q => { const n = D().N.bld; return q.k === 'lm' ? ((TK.ZONE && TK.ZONE.of(q.z)) || {}).ln + ' Lv' + q.to : q.k === 'b' ? n[q.b].n + ' Lv' + q.to : q.k === 'hm' ? '本丸 Lv' + q.to : q.k === 'pb' ? '產出建物 Lv' + q.to : q.k === 'lv' ? '據點 Lv' + q.to : '升為分城'; };
  const LIC = { rew: 'icon_food', unpaid: 'icon_gold', dev: 'icon_cmd_naisei', bst: 'icon_st_work', ust: 'icon_st_work', done: 'icon_st_work', demo: 'icon_st_work', mv: 'icon_st_work', clr: 'icon_cmd_tansaku', rec: 'icon_cmd_gunji', trn: 'icon_cmd_gunji', fort: 'icon_cmd_gunji', w: 'icon_cmd_shussei', lord: 'icon_st_lord', h: 'icon_cmd_jinji', ce: 'icon_cmd_naisei', big: 'icon_cmd_joho', exp: 'icon_cmd_tansaku', rb: 'icon_cmd_gunji' };
  function logTxt(e) { const B = k => (D().N.bld[k] || {}).n || k, q = e.q || {};
    switch (e.k) { case 'dev': return [e.hn, e.hn + ' 前往開發' + TK.DEV[e.item][0]]; case 'jb': return [e.hn, e.hn + '　' + (e.big ? '大成功　' : '') + e.r]; case 'bst': return [null, B(e.b) + ' 開工']; case 'ust': return [null, B(e.b) + ' 升級到 Lv' + e.to + '，開工'];
      case 'back': return [e.hn, e.hn + ' 歸隊'];
      case 'arrive': return [e.hn, e.hn + ' 調任到任'];
      case 'rin': return [e.hn, e.hn + ' 來到城裡'];
      case 'done': return [null, RQ(q) + ' 完工']; case 'lord': return [e.hn, e.hn + ' 就任城主']; case 'store': return [null, '倉庫放不下　' + Object.keys(e.lost || {}).map(r => TK.RN[r] + ' ' + e.lost[r]).join('、') + ' 損失']; case 'lordP': return [e.hn, e.hn + ' 依約就任城主']; case 'lordX': return [e.hn, '答應 ' + e.hn + ' 的城主沒兌現，忠誠 −15']; case 'unpaid': return [null, '兵餉發不出來，士兵逃走、治安下降']; case 'rew': return [null, '賞賜百姓　' + TK.RN[e.res] + ' ' + e.c + '，治安 +' + e.g]; case 'rec': return [null, '徵兵　' + TK.ttName(e.tt) + ' ' + e.n + ' 隊'];
      case 'trn': return [e.hn, e.hn + ' 訓練' + TK.ttName(e.tt)]; case 'fort': return [e.hn, e.hn + ' 加強城防' + (e.lv ? '，城防 Lv' + e.lv : '')]; case 'demo': return [null, B(e.b) + ' 拆除'];
      case 'mv': return [null, e.sw ? B(e.b) + '與' + B(e.sw) + '互換位置' : B(e.b) + ' 移建']; case 'clr': return [null, '開墾' + ((CG().TN || {})[e.t] || '') + (e.rr ? '，' + TK.RN[e.rr] + ' +' + e.rv : '')]; case 'lmfn': return [null, e.s]; case 'lmst': return [null, ((TK.ZONE && TK.ZONE.of(e.z)) || {}).ln + ' 開工']; case 'w': return [null, X.repTxt(e.e)];
      case 'ce': return [e.hn, e.n + (e.r ? '　' + e.r : '')];
      case 'big': return [null, e.n];
      case 'exp': return [e.hn, (e.m === 'trial' ? '試煉' : '探索') + M().siteName(e.at) + (e.win ? (e.m === 'trial' ? '通過' : '，清除完成') : e.m === 'trial' ? '，清掉 ' + e.done + '／' + e.n + ' 波' : '，清掉 ' + Math.round(e.done / Math.max(1, e.n) * 100) + '%') + (e.r ? '　' + e.r : '')];
      case 'rb': return [null, (e.at ? M().siteName(e.at) : '城外') + (e.rk === 'yokai' ? '出現妖怪巢穴' : '出現賊寨')];
      case 'cap': return [null, '遷都到' + M().siteName(e.id)];
      case 'h': return [q.n, q.k === 'learn' ? q.n + ' 學會「' + q.t + '」' : q.k === 'lvup' ? q.n + ' 升到 Lv' + q.lv : q.k === 'trait' ? q.n + ' 得到特性「' + q.t + '」' : q.k === 'defect' ? q.n + ' 離開了' : q.n]; }
    return [null, '']; }
  const logsOf = id => (S().LG || []).filter(e => e.id === id);
  function logIcon(e, who, cx, cy, r) { if (who && S().H[who]) face(who, cx, cy, r); else { const c = ctx(); c.save(); c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fillStyle = 'rgba(90,60,30,.9)'; c.fill(); c.restore(); K.iconL(LIC[e.k] || 'icon_st_work', cx, cy, r * 1.5, '#f0d896'); } }
  function feed(p, yB) { const L = []; { const seen = new Set(); for (const e of logsOf(p.id).slice().reverse()) { if (L.length >= 3) break; if (e.t !== undefined && e.t < TK.S.t - 1) break; const k = logTxt(e)[1]; if (seen.has(k)) continue; seen.add(k); L.push(e); } }   /* r3.825：只放最近一回合、同一句只放一次（原本倉庫損失疊三則） */ if (!L.length) return yB; const c = ctx(), xr = G.LW - 8 - G.SAFE.r; let y = yB - 4;
    const FT = feed.T || (feed.T = new WeakMap()); L.forEach((e, i) => { if (!FT.has(e)) FT.set(e, G.t); const ag = G.t - FT.get(e), fa = Math.max(0, Math.min(1, (276 - ag) / 36)); if (fa <= 0) return; const [who, t] = logTxt(e);   /* r3.819：顯示 4 秒後淡出 */ c.font = `900 ${11 * G.FS()}px ${G.FONT}`; const tt = X.fit(t, 250, 12), w = c.measureText(tt).width + 40, h = 22; y -= h + 3;
      c.globalAlpha = (i ? 0.82 : 1) * fa; chipBg(xr - w, y, w, h, 'rgba(26,15,12,.8)', e.t === S().t || e.t === S().t - 1 ? 'rgba(240,216,150,.8)' : 'rgba(201,164,92,.45)', 11); logIcon(e, who, xr - w + 12, y + h / 2, 9);
      G.txt(tt, xr - w + 26, y + h / 2 + 1, 12, '#efe6d2', 'left', G.FONT, 900); c.globalAlpha = 1; X.push({ x: xr - w, y, w, h, t: 'feed' + i, f: () => { if (U.ext.v2cityinfo && TK.CARD) { X.panel({ k: 'v2cityinfo', id: p.id, tab: 'log', back: p }); return; } p.tab = 'log'; p.sel = null; p.mode = null; } }); });
    return y; }
  const TABS = [['fac', '設施一覽'], ['inc', '收支'], ['log', '近況']];
  function bottomTabs(p, open) { const y = G.LH - 30 - G.SAFE.b, w = 70, xr = G.LW - 8 - G.SAFE.r; if (open) return y;   /* 面板打開時改畫在面板頂端 */
    TABS.forEach(([k, t], i) => { const bx = xr - (TABS.length - i) * (w + 4), on = p.tab === k; if (!K.nine(on ? 'ui_tab2_on' : 'ui_tab2_n', bx, y, w, 22, 0.5)) X.box(bx, y, w, 22, on ? 'rgba(133,79,11,.95)' : 'rgba(26,15,12,.82)', on ? '#f0d896' : 'rgba(201,164,92,.6)', 11);
      G.txt(t, bx + w / 2, y + 12, 12, on ? '#fff0c0' : '#efe6d2', 'center', G.FONT_S, 900); X.push({ x: bx, y: y - 4, w, h: 30, t: 'tab_' + k, f: () => { if (U.ext.v2cityinfo && TK.CARD) { X.panel({ k: 'v2cityinfo', id: p.id, tab: k, back: p }); return; } p.tab = on ? 'b' : k; p.sel = null; p.mode = null; U.V.sc = 0; } }); });   /* r3.826：改開新版清單頁 */
    return y; }
  const thumb = (n, x0, y0, s, al) => { const im = ci(n), m = META[n]; if (!im) return; const bb = m ? [m[4], m[5], m[6], m[7]] : [0, 0, im.naturalWidth, im.naturalHeight], k = s / Math.max(bb[2], bb[3]), w = bb[2] * k, h = bb[3] * k, c = ctx();
    if (al !== undefined) c.globalAlpha = al; c.drawImage(im, bb[0], bb[1], bb[2], bb[3], x0 + (s - w) / 2, y0 + (s - h) / 2, w, h); c.globalAlpha = 1; };
  function goTile(p, t) { const [i, j] = CG().unkey(t), [mx, my] = CG().pos(i, j); p.tab = 'b'; p.sel = t; p.mode = null; if (p.cam) { p.cam.x = mx; p.cam.y = my - 40; p.vx = p.vy = 0; } }
  /* 設施一覽：點一列跳到那一格 */
  const LHs = s => Math.round(s * G.FS()) + 2;   /* 一行字的高度（跟字體設定走） */
  function facRows(id) { const x = S().X[id], cg = CG();
    const R = [{ k: 'honmaru', lv: x.hm || 1, t: CK(), i: -1 }].concat((x.b || []).map((b, i) => (b ? Object.assign({ i }, b) : null)).filter(Boolean).sort((a, b) => (a.k < b.k ? -1 : a.k > b.k ? 1 : b.lv - a.lv)));
    for (const qq of TK.qs(x)) if (qq.k === 'b' && qq.to === 1) R.push({ k: qq.b, lv: 0, t: qq.t, i: -2 }); (x.ft || []).forEach(q => { if (q.t) R.push({ k: '_ft', fid: q.id, lv: 0, t: q.t, i: -3 }); });
    const ZO = TK.ZONE; if (ZO && ZO.ready()) { const cb = ZO.combos(x), sz = cg.zonesOf(x), zr = [];   /* r3.819：町（單類町、組合町、差一棟、未發現） */
      sz.forEach(q => zr.push({ k: '_z1', q })); cb.forEach(o => zr.push({ k: '_zc', o }));
      const near = ZO.list().filter(z => !z.need._adj && !cb.some(o => o.z.id === z.id) && ZO.miss(x, z) === 1); near.slice(0, 3).forEach(z => zr.push({ k: '_zn', z }));
      const unk = ZO.list().length - cb.length - near.length; if (unk > 0) zr.push({ k: '_zu', n: unk }); R.unshift(...zr); }
    return R; }
  function pnFac(p, x0, y, w, bot) { const id = p.id, x = S().X[id], N = D().N, st = sty(id), cg = CG(), R = facRows(id);
    const RH = Math.max(38, LHs(13) + LHs(12) + 8), y1 = 4 + LHs(13) / 2, y2 = y1 + LHs(13) / 2 + LHs(12) / 2 + 1; X.scrollBox(x0 - 4, y, w + 8, bot - y, R.length * RH, oy => { const r0 = X.reg(); R.forEach((b, n) => { const yy = y + n * RH - oy; if (yy + RH < y || yy > bot) return; X.setReg(r0 && yy >= y - 1 && yy + RH - 2 <= bot + 1);
      if (b.k && b.k[0] === '_' && b.k[1] === 'z') { X.box(x0, yy + 1, w, RH - 4, 'rgba(240,226,190,.75)', 'rgba(133,79,11,.35)', 4); const ZO = TK.ZONE;
        if (b.k === '_z1') { G.txt(b.q.n, x0 + 8, yy + y1, 13, P.ink, 'left', G.FONT_S, 900); G.txt(b.q.size + ' 棟相連　+' + Math.round(b.q.k * 100) + '%', x0 + 8, yy + y2, 12, P.ok, 'left', G.FONT_S, 900); X.push({ x: x0, y: yy + 1, w, h: RH - 4, t: 'fz' + n, f: () => goTile(p, b.q.tiles[0]) }); return; }
        if (b.k === '_zc') { const z = b.o.z, l = b.o.lm, q = ZO.lmQ(x).find(q2 => q2.z === z.id); G.txt(z.n, x0 + 8, yy + y1, 13, P.ink, 'left', G.FONT_S, 900); G.txt(X.fit(Object.entries(z.zb).map(([k2, v]) => ZO.kn(k2, v)).join('、'), w - 96, 12), x0 + 8, yy + y2, 12, P.ok, 'left', G.FONT_S, 900);
          if (l) X.btn(x0 + w - 82, yy + 5, 78, RH - 12, z.ln + ' Lv' + l.lv, () => goTile(p, l.t), { fs: 11 }); else if (q) G.txt(z.ln + ' 施工中', x0 + w - 6, yy + RH / 2, 12, '#9a5a10', 'right', G.FONT_S, 900);
          else { const ok = ZO.canBuild(pf(), id, z.id); X.btn(x0 + w - 82, yy + 5, 78, RH - 12, '蓋' + z.ln, () => { p.mode = 'lmb'; p.lz = z.id; p.sel = null; p.tab = 'b'; }, { fs: 11, main: ok === true, off: ok !== true, why: ok }); } return; }
        if (b.k === '_zn') { G.txt(b.z.n, x0 + 8, yy + y1, 13, P.sub, 'left', G.FONT_S, 900); G.txt(X.fit('還差一棟：' + ZO.needTxt(x, b.z), w - 16, 12), x0 + 8, yy + y2, 12, P.sub, 'left'); return; }
        G.txt('？？？', x0 + 8, yy + y1, 13, P.sub, 'left', G.FONT_S, 900); G.txt('還有 ' + b.n + ' 種組合町未發現', x0 + 8, yy + y2, 12, P.sub, 'left'); return; }
      const ing = b.i === -2 || !!TK.qBld(x, b.i), off = b.off > S().t, mul = b.i >= 0 && !off ? cg.mul(x, b.i) : 1;
      X.box(x0, yy + 1, w, RH - 4, p.sel === b.t ? 'rgba(201,164,92,.28)' : 'rgba(255,250,236,.7)', 'rgba(133,79,11,.3)', 4);
      if (b.i === -3) { const fe = ((N.city || {}).feat || {})[b.fid] || ['']; const im = M().img('feat_' + b.fid, 'feat'); if (im) ctx().drawImage(im, 60, 80, 300, 280, x0 + 3, yy + 3, RH - 8, (RH - 8) * 280 / 300);
        G.txt(fe[0], x0 + RH + 2, yy + y1, 13, P.ink, 'left', G.FONT_S, 900); G.txt(featTxt(b.fid).join(' '), x0 + RH + 2, yy + y2, 12, P.sub, 'left'); X.push({ x: x0, y: yy + 1, w, h: RH - 4, t: 'fac' + n, f: () => goTile(p, b.t) }); return; }
      thumb(b.i === -1 ? 'city_keep_' + st + '_' + Math.max(1, Math.min(5, b.lv)) : b.i === -2 ? 'site_scaffold' : bName(b.k, st, b.lv), x0 + 3, yy + 3, RH - 8, off ? 0.5 : undefined);
      { const c = ctx(); c.font = `900 ${13 * G.FS()}px ${G.FONT_S}`; const nw = c.measureText(N.bld[b.k].n).width; G.txt(N.bld[b.k].n, x0 + RH + 2, yy + y1, 13, P.ink, 'left', G.FONT_S, 900); G.txt(b.lv ? 'Lv' + b.lv : '新建', x0 + RH + 2 + nw + 8, yy + y1, 12, P.acc, 'left', G.FONT, 900); }
      G.txt(X.fit(ing ? '施工中' : off ? '移建中' : b.i === -1 ? '建築上限 ' + TK.slots(x) + ' 棟' : EF[b.k] || '', w - RH - 60, 12), x0 + RH + 2, yy + y2, 12, ing || off ? '#9a5a10' : P.sub, 'left');
      if (b.i >= 0 && !off) G.txt('×' + mul.toFixed(2), x0 + w - 6, yy + RH / 2 - 1, 12, mul >= 1.005 ? P.ok : mul <= 0.995 ? P.ng : P.sub, 'right', G.FONT, 900);
      X.push({ x: x0, y: yy + 1, w, h: RH - 4, t: 'fac' + n, f: () => goTile(p, b.t) }); }); X.setReg(r0); }); }
  /* 城防：防禦設施格（427）。一格一張卡：圖、名稱、等級、狀態；升級、修理、更換。點空位或更換 → 選設施 */
  function pnWall(p, x0, y, w, bot) { const id = p.id, x = S().X[id], DF = TK.DFX, f = pf(), c = ctx(); if (!DF) return;
    const L = DF.of(id) || [], n = DF.slots(id), lv = DF.lvOf(id), fimg = k => M().img('def_' + k + '_A', 'war');
    const pic = (k, px, py, s2, al) => { const im = fimg(k); if (!im) return; c.save(); if (al !== undefined) c.globalAlpha = al; c.drawImage(im, px, py, s2, s2); c.restore(); };
    if (p.wp !== null && p.wp !== undefined && U.ext.v2wall) { const i = p.wp; p.wp = null; X.panel({ k: 'v2wall', id, i, back: p }); return; }   /* r3.826：更換、新建改用新版卷軸卡 */
    if (p.wp !== null && p.wp !== undefined) { const i = p.wp, cur = L[i], ks = DF.kinds(id).filter(k => !cur || k !== cur.k);
      G.txt(cur ? '更換「' + DF.name(cur.k) + '」' : '蓋新設施', x0, y + 10, 17, P.ink, 'left', G.FONT_S, 900); X.btn(x0 + w - 60, y - 2, 60, 32, '返回', () => { p.wp = null; U.V.sc = 0; }, { fs: 13 }); y += 30;
      const RH = Math.max(78, Math.round(6 + LHs(14) + LHs(12) * 2 + 28 + 16)); X.scrollBox(x0 - 4, y, w + 8, bot - y, ks.length * RH, oy => { const r0 = X.reg(); ks.forEach((k, m) => { const yy = y + m * RH - oy; if (yy + RH < y || yy > bot) return; X.setReg(r0 && yy >= y - 1 && yy + RH - 2 <= bot + 1);
        const cost = DF.cost(k, 1), can = TK.afford(f, cost); X.box(x0, yy + 1, w, RH - 6, 'rgba(255,250,236,.75)', 'rgba(133,79,11,.3)', 4); pic(k, x0 + 4, yy + 5, 62);
        const l1 = 6 + LHs(14) / 2, l2 = l1 + LHs(14) / 2 + LHs(12) / 2 + 2, l3 = l2 + LHs(12) / 2 + 12; G.txt(X.fit(DF.name(k), w - 76 - 70, 14), x0 + 72, yy + l1, 14, P.ink, 'left', G.FONT_S, 900); { const ds = ((D().N.dfx || {}).d || {})[k] || '', dw = w - 76 - 70; ctx().font = `400 ${12 * G.FS()}px ${G.FONT}`; const L2 = G.wrap ? G.wrap(ds, dw) : [ds]; if (L2.length > 1) { G.txt(X.fit(L2[0], dw, 12), x0 + 72, yy + l2, 12, P.sub, 'left'); G.txt(X.fit(L2.slice(1).join(''), w - 76 - 8, 12), x0 + 72, yy + l2 + LHs(12), 12, P.sub, 'left'); costRow(x0 + 72, yy + l3 + LHs(12), cost); } else { G.txt(ds, x0 + 72, yy + l2, 12, P.sub, 'left'); costRow(x0 + 72, yy + l3, cost); } }   /* r3.825（N12）：說明換兩行，不截斷 */
        X.btn(x0 + w - 66, yy + 5, 62, 30, '建造', () => { if (X.res(DF.build(f, id, i, k))) { p.wp = null; X.toast(DF.name(k) + ' 開工'); } }, { main: 1, fs: 13, off: !can, why: '資源不足' }); }); X.setReg(r0); }); return; }
    G.txt('城防', x0, y + 10, 17, P.ink, 'left', G.FONT_S, 900); G.txt(X.fit('Lv' + lv + '　可用 ' + Math.min(L.filter(q => q && !q.q && q.r > 0).length, n) + '／' + n, w - 50, 13), x0 + w, y + 10, 13, P.acc, 'right', G.FONT, 900); y += 28;
    const rows = []; for (let i = 0; i < n; i++) rows.push(i);
    const W1 = 6 + LHs(14) / 2, W2 = W1 + LHs(14) / 2 + LHs(12) / 2 + 2, W3 = W2 + LHs(12) + 2, WB = W3 + LHs(12) / 2 + 6, RH = Math.max(104, Math.round(WB + 32 + 10)); X.scrollBox(x0 - 4, y, w + 8, bot - y, rows.length * RH, oy => { const r0 = X.reg(); rows.forEach(i => { const yy = y + i * RH - oy, q = L[i]; if (yy + RH < y || yy > bot) return; X.setReg(r0 && yy >= y - 1 && yy + RH - 2 <= bot + 1);
      X.box(x0, yy + 1, w, RH - 6, 'rgba(255,250,236,.75)', 'rgba(133,79,11,.3)', 4);
      if (!q) { G.txt('空位', x0 + 14, yy + 22, 14, P.sub, 'left', G.FONT_S, 900); X.btn(x0 + 10, yy + 44, w - 20, 34, '蓋設施', () => { p.wp = i; U.V.sc = 0; }, { main: 1, fs: 14 }); return; }
      pic(q.k, x0 + 4, yy + 5, 58, q.r > 0 ? undefined : 0.45); G.txt(DF.name(q.k), x0 + 68, yy + W1, 14, P.ink, 'left', G.FONT_S, 900); G.txt('Lv' + q.lv, x0 + w - 8, yy + W1, 13, P.acc, 'right', G.FONT, 900);
      const st = q.q ? ['工程中，還要 ' + TK.dLeft(S().t + q.q) + ' 日', '#9a5a10'] : !q.r ? ['已毀，要修理', P.ng] : q.r < 1 ? ['耐久 ' + Math.round(q.r * 100) + '%，會慢慢修回', '#9a5a10'] : [((D().N.dfx || {}).d || {})[q.k] || '', P.sub];
      G.txt(X.fit(st[0], w - 76, 12), x0 + 68, yy + W2, 12, st[1], 'left');
      const bw = (w - 20 - 8) / 2, by2 = yy + WB - 6, cap = DF.cap(f, q.k);
      if (!q.r && !q.q) { const fc = DF.fixCost(q, S().X[id]); costRow(x0 + 68, yy + W3, fc); X.btn(x0 + 10, by2 + 6, bw, 32, '修理', () => X.res(DF.fix(f, id, i)), { main: 1, fs: 13, off: !TK.afford(f, fc), why: '資源不足' }); }
      else { const uc = q.lv < 3 ? DF.cost(q.k, q.lv + 1) : null; if (uc && !q.q && q.lv < cap) costRow(x0 + 68, yy + W3, uc); else if (q.lv < 3 && !q.q && q.lv >= cap) G.txt(X.fit('研發城防科技後可升級', w - 76, 12), x0 + 68, yy + W3, 12, P.sub, 'left'); const why = q.q ? '工程中' : q.lv >= 3 ? '已達最高等級' : q.lv >= cap ? '要先研發城防科技' : '資源不足';
        X.btn(x0 + 10, by2 + 6, bw, 32, q.lv >= 3 ? '最高等級' : '升級 Lv' + (q.lv + 1), () => X.res(DF.up(f, id, i)), { main: 1, fs: 13, off: !!q.q || q.lv >= cap || !uc || !TK.afford(f, uc), why }); }
      X.btn(x0 + 10 + bw + 8, by2 + 6, bw, 32, '更換', () => { p.wp = i; U.V.sc = 0; }, { fs: 13, off: !!q.q, why: '工程中' }); }); X.setReg(r0); }); }
  /* 收支：這座城每回合的收入，逐項列出來源 */
  function incRows(id) { const x = S().X[id], N = D().N, n = N, cg = CG(), inc = TK.siteIncome(id);
    const sf = TK.secF(x), E = TK.ecoOf(x), aut = TK.season() === 2 ? n.income.autumnFood : 1, gF = (E.pol + 50) * (n.income.gK || 3.7) / 1000 * sf, fF = (E.pol / 2 + 75) * (n.income.fK || 5.15) / 1000 * sf * aut, rows = [];
        rows.push(['商業 ' + Math.round(x.dev.com), 'gold', x.dev.com * gF, null]);
    rows.push(['農業 ' + Math.round(x.dev.agr) + (aut > 1 ? '　秋收' : ''), 'food', x.dev.agr * fF, null]);
    { const bf = n.income.baseFood; if (bf) rows.push([x.cap ? '主城基本糧' : '城基本糧', 'food', x.cap ? bf.cap : bf.city, null]); }
    (x.b || []).forEach((b, i) => { if (!b) return; const bd = N.bld[b.k], m = cg.mul(x, i), zs = cg.zoneAt ? cg.zoneAt(x, b.k, b.t, i) : null, srcs = cg.bonOf(x, i).src, sub = zs ? zs.n + ' +' + Math.round(zs.k * 100) + '%' : srcs && srcs[0] ? srcs[0][0] : null;
      if (bd.comPt) rows.push([bd.n + ' Lv' + b.lv, 'gold', bd.comPt * b.lv * m * gF, m, sub, b.t]);
      if (bd.agrPt) rows.push([bd.n + ' Lv' + b.lv, 'food', bd.agrPt * b.lv * m * fF, m, sub, b.t]);
      if (bd.goldF) rows.push([bd.n + ' Lv' + b.lv, 'gold', bd.goldF * b.lv * m * sf, m, sub, b.t]);
      for (const r of TK.RES) { if (!bd[r]) continue; const v = r === 'gold' || r === 'food' ? (r === 'gold' ? E.gold * sf : E.food * sf * aut) * bd[r] * b.lv * m : bd[r] * b.lv * m * sf; rows.push([bd.n + ' Lv' + b.lv, r, v, m, sub, b.t]); } });
    if (x.pb) { const PR = { 金: 'gold', 糧: 'food', 木: 'wood', 石: 'stone', 鐵: 'iron' }, r = PR[D().S[id].prod]; if (r) rows.push(['產出建物 Lv' + x.pb, r, N.siteProd[x.pb] || 0, null]); }
    const sum = {}; rows.forEach(rw => { sum[rw[1]] = (sum[rw[1]] || 0) + rw[2]; }); TK.RES.forEach(r => { const d = (inc[r] || 0) - Math.round(sum[r] || 0); if (Math.abs(d) >= 1) rows.push([d > 0 ? '研發、城主、武將加成' : '治安、災害減產', r, d, null]); });
    rows.forEach(rw => { rw[2] *= 3; }); return { rows, inc: TK.mInc(id), sf }; }   /* 畫面寫每月 */
  function pnInc(p, x0, y, w, bot) { const id = p.id, { rows, inc, sf } = incRows(id);
    const cw = w / 5; X.box(x0, y, w, 38, 'rgba(255,250,236,.75)', 'rgba(133,79,11,.3)', 4); TK.RES.forEach((r, i) => { const bx = x0 + i * cw + cw / 2; K.icon(RI[r], bx, y + 11, 17); G.txt('+' + num(inc[r] || 0), bx, y + 28, 12, (inc[r] || 0) > 0 ? P.ink : P.dim, 'center', G.FONT, 900); }); y += 44;
    if (sf < 1) G.txt(sf ? '治安偏低，產量減半' : '治安過低，城內停產', x0, y + 4, 12, P.ng, 'left', G.FONT_S, 900), y += 18;
    const RH = Math.max(36, LHs(13) + LHs(12) + 6), i1 = 3 + LHs(13) / 2, i2 = i1 + LHs(13) / 2 + LHs(12) / 2 + 1; X.scrollBox(x0 - 4, y, w + 8, bot - y, rows.length * RH, oy => { const r0 = X.reg(); rows.forEach((rw, k) => { const yy = y + k * RH - oy; if (yy + RH < y || yy > bot) return; X.setReg(r0 && yy >= y - 1 && yy + RH <= bot + 1);
      const [t, r, v, m, src, tile] = rw; if (k % 2 === 0) { ctx().fillStyle = 'rgba(133,79,11,.07)'; ctx().fillRect(x0, yy, w, RH); }
      G.txt(X.fit(t, 118, 13), x0 + 4, yy + (src ? i1 : RH / 2 + 1), 13, P.ink, 'left', G.FONT_S, 900); if (src) G.txt(X.fit(src, w - 8, 12), x0 + 4, yy + i2, 12, P.ok, 'left', G.FONT_S, 900);
      const vy = src ? yy + i1 : yy + RH / 2 + 1; K.icon(RI[r], x0 + 132, vy - 1, 16); G.txt((v >= 0 ? '+' : '') + Math.round(v), x0 + 144, vy, 13, v >= 0 ? P.ink : P.ng, 'left', G.FONT, 900);
      if (m) G.txt('×' + m.toFixed(2), x0 + w - 4, vy, 13, m >= 1.005 ? P.ok : m <= 0.995 ? P.ng : P.sub, 'right', G.FONT, 900);
      if (tile) X.push({ x: x0, y: yy, w, h: RH, t: 'inc' + k, f: () => goTile(p, tile) }); }); X.setReg(r0); }); }
  /* 旬報：這座城最近 10 件事 */
  function pnLog(p, x0, y, w, bot) { const L = logsOf(p.id).slice(-10).reverse(), sea = D().N.seasons;
    if (!L.length) { G.txt('還沒有消息', x0 + w / 2, y + 30, 12, P.dim, 'center', G.FONT_S, 900); return; }
    const RH = 40; X.scrollBox(x0 - 4, y, w + 8, bot - y, L.length * RH, oy => { L.forEach((e, k) => { const yy = y + k * RH - oy; if (yy + RH < y || yy > bot) return; const [who, t] = logTxt(e);
      X.box(x0, yy + 1, w, RH - 4, e.t >= S().t - 1 ? 'rgba(255,248,226,.9)' : 'rgba(255,250,236,.6)', 'rgba(133,79,11,.3)', 4); logIcon(e, who, x0 + 17, yy + RH / 2 - 1, 13);
      G.txt(TK.timeTxt(e.t), x0 + 36, yy + 11, 11, P.sub, 'left', G.FONT, 900); G.txt(X.fit(t, w - 42, 12), x0 + 36, yy + 25, 12, P.ink, 'left', G.FONT_S, 900); }); }); }
  /* ---------- 右側面板 ---------- */
  const costRow = (x0, y, c) => { let tx = x0; TK.RES.forEach(r => { if (!c || !c[r]) return; const ok = (S().F[pf()].res[r] || 0) >= c[r]; K.icon(RI[r], tx + 9, y, 18); G.txt(String(c[r]), tx + 20, y + 1, 12, ok ? P.ink : P.ng, 'left', G.FONT, 900);
    const g = ctx(); g.font = `900 ${12 * G.FS()}px ${G.FONT}`; tx += 26 + g.measureText(String(c[r])).width + 6; }); };
  function traits(id, i, j, x0, y, w) { const tr = CG().trait(id, i, j), ks = Object.keys(tr).filter(k => TRN[k]); let tx = x0; const c = ctx();
    const linked = CG().linked(id, i, j); ks.concat(linked ? [] : ['_nl']).forEach(k => { const t = k === '_nl' ? '沒接上道路' : TRN[k]; c.font = `900 ${11 * G.FS()}px ${G.FONT_S}`; const tw = c.measureText(t).width + 14; if (tx + tw > x0 + w) return;
      X.box(tx, y, tw, 18, k === '_nl' ? 'rgba(184,53,42,.14)' : 'rgba(59,109,17,.12)', k === '_nl' ? '#b8352a' : '#3b6d11', 9); G.txt(t, tx + tw / 2, y + 10, 12, k === '_nl' ? '#9a2a20' : '#2f5a0e', 'center', G.FONT_S, 900); tx += tw + 5; });
    return ks.length || !linked ? 24 : 0; }
  const Z4 = (t, k) => TK.ZONE.cells(t).includes(k);
  function pnSel(p, x0, y, w, bot) { const id = p.id, x = S().X[id], N = D().N, fs = S().F[pf()], cg = CG(), [i, j] = cg.unkey(p.sel), d = cg.d(i, j), k = p.sel;
    const head = (t, r) => { G.txt(t, x0, y + 10, 17, P.ink, 'left', G.FONT_S, 900); if (r) G.txt(r, x0 + w, y + 10, 13, P.acc, 'right', G.FONT, 900); y += 26; };
    if (d <= 1) return pnBld(p, -1, x0, y, w, bot);
    const bi = cg.bAt(x)[k]; if (bi !== undefined && bi >= 0) return pnBld(p, bi, x0, y, w, bot, i, j);
    if (bi === -4) { const ZO = TK.ZONE, zid = ZO.at(x, k), z = ZO.of(zid) || {}, l = (x.lm || []).find(o => Z4(o.t, k)), lv = l ? l.lv : 0, dorm = l && !ZO.active(x, zid);   /* r3.819：地標 */
      head(z.ln || '地標', l ? 'Lv ' + lv + '／3' : '建造中'); G.txt(z.n || '', x0, y + 4, 12, P.sub, 'left', G.FONT_S, 900); y += 22;
      if (dorm) { G.txt('休眠中', x0, y + 4, 13, P.ng, 'left', G.FONT_S, 900); y += 22; }
      Object.entries(z.lb || {}).forEach(([k2, v]) => { G.txt(ZO.kn(k2, v * [1, 1, 1.5, 2][Math.max(1, lv)]), x0, y + 4, 13, dorm ? P.sub : P.ok, 'left', G.FONT_S, 900); y += 20; });
      G.txt(z.fd || '', x0, y + 4, 13, dorm ? P.sub : P.ink, 'left', G.FONT_S, 900); y += 26; if (!l) return;
      const bw = (w - 8) / 2, fx = z.fn === 'katana' ? ['打造名刀', () => { const r = ZO.craft(pf(), id); if (typeof r === 'string' && r.length > 6) X.toast(r); else X.toast('打造了「' + r + '」'); }] : z.fn === 'nanban' ? ['購買南蠻貨', () => { const r = ZO.nanban(pf(), id); X.toast(typeof r === 'string' && r.length > 6 ? r : '購入「' + r + '」'); }] : z.fn === 'fx' ? ['糧 ' + ZO.FX[0] + ' 換金 ' + ZO.FX[1], () => X.res(ZO.fx(pf(), id))] : null;
      if (fx) { costRow(x0, bot - 76, z.fn === 'katana' ? ZO.KAT : z.fn === 'nanban' ? ZO.NB : {}); X.btn(x0 + bw + 8, bot - 40, bw, 34, fx[0], fx[1], { fs: 12, off: dorm, why: '休眠中' }); }
      const ok = ZO.canUp(pf(), id, zid); if (lv < 3) { if (!fx) costRow(x0, bot - 76, ZO.cost(lv + 1)); X.btn(x0, bot - 40, fx ? bw : w, 34, '升級 Lv' + (lv + 1), () => U.supPick('派誰監工「' + z.ln + '」升級？', n => ZO.up(pf(), id, zid, n), p), { main: 1, fs: 13, off: ok !== true, why: ok }); }
      return; }
    if (bi === -3) { const fq = (x.ft || []).find(q => q.t === k), fe = ((N.city || {}).feat || {})[fq.id] || ['', '', 0], ft = featTxt(fq.id);
      head(fe[0], '特色建築'); G.txt(ft[0], x0, y + 6, 13, P.ink, 'left', G.FONT_S, 900); G.txt(ft[1], x0 + w, y + 6, 13, P.ok, 'right', G.FONT, 900); return; }
    if (bi === -2) { const qq = TK.qTile(x, k); if (!qq) return; head(N.bld[qq.b].n, '建造中'); G.txt(EF[qq.b] || '', x0, y + 6, 12, P.sub); y += 24; X.secHead(x0, y, w, '完工', '剩 ' + TK.qDays(qq) + ' 日'); y += 16; K.bar(x0, y, w, 10, 1 - TK.qDays(qq) / Math.max(TK.qDays(qq), TK.timeOf(1, x) * 10)); return; }
    const t = cg.terAt(id, i, j);
    if (t && t !== 'hill') { head(cg.TN[t]); G.txt(TEF[t] || '', x0, y + 6, 12, P.sub);
      const cgn = cg.clearGain(t); if (cgn) { y += 26; K.icon(RI[cgn[0]], x0 + 8, y + 6, 16); G.txt('+' + cgn[1], x0 + 20, y + 7, 13, P.ok, 'left', G.FONT, 900); X.btn(x0, bot - 40, w, 34, '開墾　金' + ((N.city && N.city.clearGold) || 50), () => { if (X.res(cg.clear(pf(), id, i, j))) X.toast(TK.RN[cgn[0]] + ' +' + cgn[1]); }, { main: 1, fs: 13, off: !fs.cmd || cg.d(i, j) > cg.reach(x), why: !fs.cmd ? '命令不足' : '本丸等級不足' }); } return; }
    if (cg.isRoad(x, i, j)) { head('大手道'); G.txt('兩側的市場、倉庫有主街加成', x0, y + 6, 12, P.sub); return; }
    const BRC = (N.city && N.city.bigRoad) || 50;
    if (cg.isRd(x, i, j)) { head('小路'); X.btn(x0, bot - 40, w, 34, '改鋪大路　金' + BRC, () => X.res(cg.bigRoad(pf(), id, i, j)), { fs: 14 }); return; }
    if (cg.isRb(x, i, j)) { head('大路'); X.btn(x0, bot - 40, w, 34, '拆掉大路', () => X.res(cg.bigRoad(pf(), id, i, j)), { fs: 14 }); return; }
    const house = cg.houses(id).includes(k); head(house ? '町屋' : t === 'hill' ? '小山' : '空地'); y += traits(id, i, j, x0, y, w);
    const full = TK.freeSlot(x) < 0, bw = (w - 8) / 2;
    X.btn(x0, bot - 40, bw, 34, '建造', () => { p.mode = 'build'; p.bt = k; p.pick = null; }, { main: 1, fs: 14, off: TK.qFull(x) || full, why: full ? '建築已達上限' : '同時施工已滿（' + TK.qs(x).length + '／' + TK.qMax(x) + '）' });
    X.btn(x0 + bw + 8, bot - 40, bw, 34, '鋪大路　金' + ((N.city && N.city.bigRoad) || 50), () => X.res(cg.bigRoad(pf(), id, i, j)), { fs: 13 }); }
  function pnBld(p, i, x0, y, w, bot, ti, tj) { const id = p.id, x = S().X[id], N = D().N, fs = S().F[pf()], isK = i === -1, b = isK ? { k: 'honmaru', lv: x.hm || 1 } : x.b[i];
    const ing = TK.qBld(x, isK ? -1 : i), bd = N.bld[b.k], cap = isK ? bd.max : Math.min(bd.max, x.hm), max = b.lv >= cap, cost = max ? null : TK.bldCost(b.k, b.lv + 1, x);
    G.txt(bd.n, x0, y + 10, 17, P.ink, 'left', G.FONT_S, 900); G.txt('Lv ' + b.lv + '／' + bd.max, x0 + w, y + 10, 14, P.acc, 'right', G.FONT, 900); y += 22; K.bar(x0, y, w, 10, b.lv / bd.max); y += 18;
    if (!isK) y += traits(id, ti, tj, x0, y, w);
    const bn = isK ? null : CG().bonOf(x, i);
    const mul = isK ? 1 : CG().mul(x, i), base = bd.comPt ? ['商業', bd.comPt * b.lv, ''] : bd.agrPt ? ['農業', bd.agrPt * b.lv, ''] : bd.goldF ? ['金', bd.goldF * b.lv * 3, '／月'] : bd.gold ? ['金收入', bd.gold * 100 * b.lv, '%'] : bd.food ? ['糧產量', bd.food * 100 * b.lv, '%'] : bd.wood ? ['木材', bd.wood * b.lv * 3, '／月'] : bd.stone ? ['石材', bd.stone * b.lv * 3, '／月'] : bd.iron ? ['鐵', bd.iron * b.lv * 3, '／月'] : null;
    const ef = isK ? '影響範圍 ' + (2 * CG().R(x) + 1) + '×' + (2 * CG().R(x) + 1) + '・建築上限 ' + TK.slots(x) + ' 棟' : base ? base[0] + ' +' + Math.round(base[1] * mul) + base[2] : b.k === 'kenkyu' ? '同時研究 ' + Math.max(1, Math.min(5, b.lv)) + ' 項・研發點 ×' + (D().T.kc[b.lv] || 1) : EF[b.k] || '';
    G.txt(ef, x0, y + 6, 12, P.sub); if (!isK && Math.abs(mul - 1) > 0.005) G.txt('×' + mul.toFixed(2), x0 + w, y + 6, 12, mul < 1 ? P.ng : P.ok, 'right', G.FONT, 900); y += 20;
    if (bn && bn.src.length) { bn.src.slice(0, 4).forEach(([t, v]) => { G.txt(t, x0 + 8, y + 6, 12, P.sub); G.txt((v > 0 ? '+' : '') + Math.round(v * 100) + '%', x0 + w, y + 6, 12, v > 0 ? P.ok : P.ng, 'right', G.FONT, 900); y += LHs(12) + 2; }); }
    y += 12;   /* r3.826：加成列與「升級到」標題拉開，不再擠在一起 */
    if (ing) { X.secHead(x0, y, w, '升到 Lv' + ing.to + ' 工程中', '剩 ' + TK.qDays(ing) + ' 日'); y += 16; K.bar(x0, y, w, 10, 1 - TK.qDays(ing) / Math.max(TK.qDays(ing), TK.timeOf(ing.to, x) * 10)); y += 24; }
    X.secHead(x0, y, w, max ? '等級' : '升級到 Lv' + (b.lv + 1), max ? '' : '工期 ' + TK.timeOf(b.lv + 1, x) * 10 + ' 日'); y += 20;
    if (max) G.txt(b.lv >= bd.max ? '已達最高等級' : '要先把本丸升到 Lv' + (b.lv + 1), x0, y + 4, 12, P.sub); else costRow(x0, y + 4, cost);
    if (b.k === 'kenkyu' && !max) { y += 26; G.txt('升級後：同時研究 ' + Math.min(5, b.lv + 1) + ' 項・研發點 ×' + (D().T.kc[b.lv + 1] || 1), x0, y + 4, 12, P.ok); }
    if (isK && !max) { y += 26; G.txt('升級後：範圍擴到 ' + (2 * CG().R(x) + 3) + '×' + (2 * CG().R(x) + 3) + '・上限 ' + (((N.city && N.city.cap) || [])[b.lv + 1] || '') + ' 棟' + ([2, 4].includes(b.lv) ? '・多一道城牆' : ''), x0, y + 4, 12, P.ok); }
    if (p.cf === 'demo' && !isK) { const back = CG().demoRefund(x, b); X.box(x0 - 4, bot - 120, w + 8, 74, 'rgba(184,53,42,.08)', '#b8352a', 6); G.txt('拆除後退回', x0 + 4, bot - 106, 12, P.ink, 'left', G.FONT_S, 900); costRow(x0 + 4, bot - 84, back);
      const bw = (w - 8) / 2; X.btn(x0, bot - 40, bw, 34, '取消', () => { p.cf = null; }, { fs: 13 }); X.btn(x0 + bw + 8, bot - 40, bw, 34, '拆除', () => { if (X.res(CG().demolish(pf(), id, i))) { p.cf = null; p.sel = null; } }, { main: 1, fs: 13, off: !!ing || !fs.cmd, why: ing ? '這棟正在施工' : '命令不足' }); return; }
    if (isK && !x.cap) { const cc = (N.capMove && N.capMove.c) || { gold: 2000 }; X.btn(x0, bot - 78, w, 32, '遷都　金 ' + cc.gold, () => { if (X.res(TK.moveCap(pf(), id))) X.toast(M().siteName(id) + ' 成為主城'); }, { fs: 13, off: !fs.cmd || !TK.afford(pf(), cc), why: !fs.cmd ? '命令不足' : '資源不足' }); }   /* 遷都 */
    const by = isK ? bot - 40 : bot - 78; X.btn(x0, by, w, 34, '升級', () => U.supPick('派誰監工「' + bd.n + '」升級？', n => TK.upBld(pf(), id, i, 0, n), p), { main: 1, fs: 14, off: max || !!ing || TK.qFull(x) || !fs.cmd, why: max ? (b.lv >= bd.max ? '已達最高等級' : '建築等級不能超過本丸') : ing ? '這棟正在施工' : TK.qFull(x) ? '同時施工已滿（' + TK.qs(x).length + '／' + TK.qMax(x) + '）' : '命令不足' });
    if (b.k === 'shuren' && !ing) X.btn(x0, by - 40, w, 34, '修練武將', () => X.panel({ k: 'shuren', id, back: p }), { main: 1, fs: 14 });   /* 修練所：開修練畫面 */
    if (!isK) { const bw = (w - 8) / 2; X.btn(x0, bot - 38, bw, 32, '移建', () => { p.mode = 'move'; p.mi = i; p.mt = null; }, { fs: 13, off: !!ing || !fs.cmd, why: ing ? '這棟正在施工' : '命令不足' }); X.btn(x0 + bw + 8, bot - 38, bw, 32, '拆除', () => { p.cf = 'demo'; }, { fs: 13 }); } }
  /* 建築圖紙（建造）：4 欄卡片＋下方說明與這一格的加成預覽 */
  /* r3.826：側欄分頁＝清單頁同款墨色分頁 */
  function inkTabs(x0, y, w, L, cur, set, h) { h = h || 30; const c = ctx(), tw = w / L.length; L.forEach(([k, t], n) => { const bx = x0 + n * tw, on = cur === k; if (on && !(TK.U2 && TK.U2.draw('u2_tab_ink', bx + 1, y - 1, tw - 2, h + 2))) { c.fillStyle = '#2a1a10'; G.rr(bx + 2, y + 2, tw - 4, h - 4, 6); c.fill(); }
      G.txt(X.fit(t, tw - 6, 14), bx + tw / 2, y + h / 2 + 1, 14, on ? '#f3e3c0' : '#2a1a10', 'center', G.FONT_S, 900); X.push({ x: bx, y, w: tw, h, t, b: 1, f: () => set(k) }); }); return h; }
  function pnBlue(p, x0, y, w, bot) { const id = p.id, x = S().X[id], N = D().N, fs = S().F[pf()], cg = CG(), [ti, tj] = cg.unkey(p.bt), st = sty(id), c = ctx();
    G.txt('建築圖紙', x0, y + 10, 17, P.ink, 'left', G.FONT_S, 900); X.btn(x0 + w - 56, y, 56, 30, '返回', () => { p.mode = null; p.pick = null; }, { fs: 13 }); y += 28;
    const BC = [['生產', ['ta', 'ichi', 'bassai', 'ishi', 'kaji', 'minato']], ['內政', ['souko', 'shuku', 'kawara', 'chaya', 'jinja']], ['軍事', ['heiei', 'kojo', 'kobo', 'umaya', 'yagura', 'shinobi', 'iyaku']], ['研究', ['kenkyu']], ['修練', ['shuren']]];   /* 圖紙分類 */
    if (!p.bc) p.bc = '生產'; y += inkTabs(x0, y, w, BC.map(([t]) => [t, t]), p.bc, t => { p.bc = t; p.pick = null; }) + 6;
    const inC = (BC.find(q => q[0] === p.bc) || BC[0])[1];
    const ks = Object.keys(N.bld).filter(k => k !== 'honmaru' && inC.includes(k)).map(k => [k, cg.can(id, ti, tj, k), cg.bon(id, k, p.bt, 1).tot]).sort((a, b) => ((b[1] === true) - (a[1] === true)) || b[2] - a[2]);
    const cols = 3, gap = 6, cw = (w - gap * (cols - 1)) / cols, ch = Math.max(64, Math.min(84, cw * 0.82)),   /* r3.826：三欄大格 */ gy = y, gh = Math.max(ch, Math.floor((bot - y - (p.pick ? 132 : 6) + gap) / (ch + gap)) * (ch + gap) - gap),   /* 整列顯示，不切半格 */ tot = Math.ceil(ks.length / cols) * (ch + gap), r0 = X.reg();   /* 圖紙格：固定高度、可捲動，下方留給說明與建造鈕 */
    X.scrollBox(x0, gy, w + 4, gh, tot, oy => { ks.forEach(([k, ok, bv], n) => { const cx = x0 + (n % cols) * (cw + gap), cy = gy + Math.floor(n / cols) * (ch + gap) - oy, on = p.pick === k, im = ci(bName(k, st, 1)), mb = META[bName(k, st, 1)]; if (cy + ch < gy || cy > gy + gh) return; X.setReg(r0 && cy >= gy - 2 && cy + ch <= gy + gh + 2);
      c.fillStyle = ok === true ? 'rgba(255,250,236,.75)' : 'rgba(60,44,30,.18)'; G.rr(cx, cy, cw, ch, 4); c.fill(); c.lineWidth = on ? 2 : 1; c.strokeStyle = on ? '#b8352a' : bv > 0 && ok === true ? '#c9a45c' : 'rgba(133,79,11,.3)'; G.rr(cx + .5, cy + .5, cw - 1, ch - 1, 4); c.stroke();
      if (im) { const bb = mb ? [mb[4], mb[5], mb[6], mb[7]] : [40, 150, 176, 150], th = ch - 18, tw = Math.min(cw - 8, th * bb[2] / bb[3]), tH = tw * bb[3] / bb[2]; c.globalAlpha = ok === true ? 1 : 0.4; c.drawImage(im, bb[0], bb[1], bb[2], bb[3], cx + (cw - tw) / 2, cy + 2 + (th - tH) / 2, tw, tH); c.globalAlpha = 1; }
      G.txt(N.bld[k].n, cx + cw / 2, cy + ch - 10, 14, ok === true ? P.ink : P.dim, 'center', G.FONT_S, 900); if (bv > 0 && ok === true) G.txt('+' + Math.round(bv * 100) + '%', cx + cw - 4, cy + 10, 12, P.ok, 'right', G.FONT, 900);
      X.push({ x: cx, y: cy, w: cw, h: ch, t: 'bp_' + k, f: () => { p.pick = k; } }); }); X.setReg(r0); });
    y = gy + gh + 6; if (!p.pick) return;
    const k = p.pick, bd = N.bld[k], ok = cg.can(id, ti, tj, k), bn = cg.bon(id, k, p.bt, 1), cost = TK.bldCost(k, 1, x);
    G.txt(bd.n, x0, y + 9, 16, P.ink, 'left', G.FONT_S, 900); G.txt(X.fit(EF[k] || '', w * 0.6, 13), x0 + w, y + 9, 13, P.sub, 'right'); y += 22;
    if (bn.src.length) bn.src.slice(0, 3).forEach(([t, v]) => { G.txt(t, x0 + 8, y + 6, 12, P.sub); G.txt((v > 0 ? '+' : '') + Math.round(v * 100) + '%', x0 + w, y + 6, 12, v > 0 ? P.ok : P.ng, 'right', G.FONT, 900); y += LHs(12); });
    costRow(x0, bot - 54, cost); G.txt(TK.timeOf(1, x) * 10 + ' 日', x0 + w, bot - 54, 12, P.sub, 'right');
    X.btn(x0, bot - 38, w, 34, ok === true ? '建造' : ok, () => { const bt = p.bt; U.supPick('派誰監工「' + bd.n + '」？', n => { const r = TK.build(pf(), id, 0, k, 0, bt, n); if (r === true) { p.mode = null; p.pick = null; p.sel = bt; } return r; }, p); }, { main: 1, fs: 14, off: ok !== true || TK.qFull(x) || !fs.cmd || !TK.afford(pf(), cost), why: ok !== true ? ok : TK.qFull(x) ? '同時施工已滿（' + TK.qs(x).length + '／' + TK.qMax(x) + '）' : !fs.cmd ? '命令不足' : '資源不足' }); }
  /* 移建：點目標格 → 預覽加成變化 → 確定 */
  function pnMove(p, x0, y, w, bot) { const id = p.id, x = S().X[id], N = D().N, fs = S().F[pf()], cg = CG(), b = x.b[p.mi]; if (!b) { p.mode = null; return; }
    G.txt('移建：' + N.bld[b.k].n, x0, y + 10, 17, P.ink, 'left', G.FONT_S, 900); y += 30;
    const now = cg.bon(id, b.k, b.t, b.lv, p.mi).tot; G.txt('目前加成', x0, y + 6, 12, P.sub); G.txt((now >= 0 ? '+' : '') + Math.round(now * 100) + '%', x0 + w, y + 6, 12, P.ink, 'right', G.FONT, 900); y += 20;
    if (!p.mt) { X.btn(x0, bot - 38, w, 34, '取消', () => { p.mode = null; }, { fs: 13 }); return; }
    const r = cg.moveOk(id, p.mi, p.mt), nv = cg.bon(id, b.k, p.mt, b.lv, p.mi).tot, cost = cg.moveCost(x, b);
    if (r === 'swap') { const o = x.b[cg.bAt(x)[p.mt]], c2 = cg.moveCost(x, o); cost.gold += c2.gold; cost.wood += c2.wood; G.txt('和' + N.bld[o.k].n + '互換', x0, y + 6, 12, P.acc, 'left', G.FONT_S, 900); y += 18; }
    G.txt('新位置加成', x0, y + 6, 12, P.sub); G.txt((nv >= 0 ? '+' : '') + Math.round(nv * 100) + '%', x0 + w, y + 6, 13, nv > now ? P.ok : nv < now ? P.ng : P.ink, 'right', G.FONT, 900); y += 20;
    G.txt('移建期間不產出', x0, y + 6, 12, P.dim); costRow(x0, bot - 54, cost);
    const bw = (w - 8) / 2; X.btn(x0, bot - 38, bw, 34, '取消', () => { p.mode = null; p.mt = null; }, { fs: 13 });
    X.btn(x0 + bw + 8, bot - 38, bw, 34, '確定', () => { if (X.res(cg.move(pf(), id, p.mi, p.mt))) { p.sel = p.mt; p.mode = null; p.mt = null; } }, { main: 1, fs: 13, off: (r !== true && r !== 'swap') || !fs.cmd || !TK.afford(pf(), cost), why: r !== true && r !== 'swap' ? r : !fs.cmd ? '命令不足' : '資源不足' }); }
  function pnDev(p, x0, y, w) { const id = p.id, x = S().X[id], N = D().N, fs = S().F[pf()]; G.txt('開發', x0, y + 10, 17, P.ink, 'left', G.FONT_S, 900); y += 32;
    Object.keys(TK.DEV).forEach(k => { const v = x.dev[k], cp = TK.devCap(k);
      G.txt(TK.DEV[k][0], x0, y + 9, 13, P.ink, 'left', G.FONT_S, 900); G.txt(String(Math.round(v)), x0 + 96, y + 9, 13, P.acc, 'right', G.FONT, 900);
      K.bar(x0 + 104, y + 3, w - 104 - 62, 12, v / cp, k === 'sec' && v < 60 ? '#b8352a' : null);
      { const J = (S().JB || []).filter(o => o.k === 'dev' && o.id === id && o.item === k); if (J.length) { const add = J.reduce((a2, o) => a2 + (o.v || 0), 0); G.txt(J.map(o => o.n).join('、') + ' 執行中，做完約 ' + Math.round(Math.min(cp, v + add)), x0 + 104, y + 22, 10, P.ok, 'left', G.FONT, 800); } }   /* r3.825：派出去的開發看得到 */
      X.btn(x0 + w - 56, y - 2, 56, 32, '開發', () => X.panel({ k: 'pickH', id, item: k, back: p }), { fs: 13, off: v >= cp || !fs.cmd, why: v >= cp ? '已達上限' : '命令不足' }); y += 36; });
    y += 4; K.icon('icon_gold', x0 + 9, y + 6, 18); G.txt('每次 ' + N.dev.cost, x0 + 22, y + 7, 12, P.sub); y += 30;
    /* 賞賜人民 */
    G.txt('賞賜', x0, y + 10, 17, P.ink, 'left', G.FONT_S, 900); const wt = TK.reliefWait(x), gn = TK.reliefGain(x); G.txt(wt ? wt + ' 日後可再賞賜' : '治安 +' + gn, x0 + 60, y + 11, 12, wt ? P.dim : P.ok, 'left', G.FONT_S, 900); y += 28;
    const bw2 = (w - 8) / 2; [['gold', 'icon_gold'], ['food', 'icon_food']].forEach(([r, ic], i) => { const c = TK.reliefCost(x, r), bx = x0 + i * (bw2 + 8), ok = !wt && gn > 0 && fs.cmd > 0 && (fs.res[r] || 0) >= c;
      X.btn(bx, y, bw2, 30, '', () => X.res(TK.relief(pf(), id, r)), { fs: 13, off: !ok, why: wt ? '剛賞賜過' : gn <= 0 ? '治安已滿' : !fs.cmd ? '命令不足' : '資源不足' });
      K.icon(ic, bx + 22, y + 15, 18); G.txt(TK.RN[r] + ' ' + c, bx + bw2 / 2 + 8, y + 15.5, 12, ok ? P.ink : P.dim, 'center', G.FONT, 900); }); }
  function pnLord(p, x0, y, w) { const id = p.id, x = S().X[id], c = ctx(); G.txt('城主', x0, y + 10, 17, P.ink, 'left', G.FONT_S, 900); y += 32;
    const ps = 72; c.fillStyle = 'rgba(60,44,30,.12)'; G.rr(x0, y, ps, ps, 6); c.fill();
    if (x.lord) TK.PORT.draw(x.lord, x0, y, ps, ps, 1); else G.txt('—', x0 + ps / 2, y + ps / 2, 22, P.dim, 'center');
    if (!K.fix('ui_portrait_frame', x0 - 4, y - 4, ps + 8, ps + 8)) { c.strokeStyle = '#854f0b'; c.lineWidth = 1.5; G.rr(x0, y, ps, ps, 6); c.stroke(); }
    G.txt(x.lord || '未任命', x0 + ps + 12, y + 20, 16, P.ink, 'left', G.FONT_S, 900);
    if (x.lord) { const hs = TK.hs(x.lord); G.txt(X.fit('統 ' + hs[0] + '　政 ' + hs[3], w - ps - 12, 12), x0 + ps + 12, y + 20 + LHs(16) / 2 + LHs(12) / 2 + 2, 12, P.sub); }
    X.btn(x0 + w - 70, y + ps + 8, 70, 28, '任命', () => X.panel({ k: 'lord', id, back: p }), { fs: 13 }); y += ps + 44;
    if (x.cap) return; X.secHead(x0, y, w, '委任'); y += 16; const L = TK.DL, bw = (w - 3 * 6) / 4;
    L.forEach((d, i) => X.btn(x0 + i * (bw + 6), y, bw, 28, d || '不委任', () => X.res(TK.setDeleg(pf(), id, d)), { fs: 13, on: (x.dl || '') === d })); }

  /* ---------- 進入點 ---------- */
  /* 鏡頭遠中近（以畫面中心縮放；雙指、滾輪照舊） */
  /* 視距：一顆鈕輪流切換 遠→中→近（雙指、滾輪照樣能縮放） */
  function zoomBtns(p) { const q = cam(p), f0 = fitZ(p), L = [['遠', f0], ['中', Math.min(1.6, f0 * 1.8)], ['近', Math.min(1.6, f0 * 2.8)]], x0 = SBX() + 52, y0 = G.SAFE.t + 42;
    let k = 0, bd = 9; L.forEach(([t, z], i) => { const d = Math.abs(Math.log(p.cam.z / z)); if (d < bd) { bd = d; k = i; } });
    X.btn(x0, y0, 40, 30, L[k][0], () => { const n = L[(k + 1) % 3]; draw.zoom(n[1] / p.cam.z, { x: G.LW / 2, y: G.LH / 2 }); }, { fs: 14 }); }
  function draw(p) { PW = TK.U2 && TK.U2.meta ? Math.round(Math.max(300, Math.min(380, G.LW * 0.38))) : 272; if (!S().X[p.id]) { X.back(); return; } p.tab = p.tab || 'b'; if (p.tab === 'l' && TK.CARD) { p.tab = 'b'; X.panel({ k: 'heroes', at: p.id, back: p }); return; }   /* r3.826：城主任命併入城內人事 */ CG().fix(p.id);
    const q = scene(p, true);
    X.push({ x: 0, y: G.SAFE.t + 34, w: G.LW, h: G.LH, t: 'cityMap', f: pt => tapMap(p, q, pt) }); if (!p.mode) (p._evB || []).forEach(b => X.push(b));
    statusChips(p); sideBtns(p); zoomBtns(p); topBar(p, true); const open = !!(p.sel || p.tab !== 'b' || p.mode === 'build' || p.mode === 'move'), yT = bottomTabs(p, open); p._pane = null;
    if (!open) heroCol(p, feed(p, yT) - 8);
    if (open) { const x0 = G.LW - PW - 6 - G.SAFE.r, y0 = G.SAFE.t + 40, h = light(p) ? 112 : G.LH - y0 - 6 - G.SAFE.b; if (!(TK.U2 && TK.U2.draw('u2_card', x0, y0, PW, h))) K.washi(x0, y0, PW, h); p._pane = [x0, y0, PW, h]; X.push({ x: x0, y: y0, w: PW, h, t: 'pane', f: () => {} });
      const nu = TK.U2 && TK.U2.meta, ix = x0 + (nu ? 26 : 18), iw = PW - (nu ? 60 : 36), iy = y0 + (nu ? 24 : 14), bot = y0 + h - (nu ? 24 : 12); xBtn(x0 - 34, y0 + 4, 30, () => closePane(p));   /* 詳情窗自己的 ×（貼在左上外側，不壓內容） */
      if (p.mode === 'build') pnBlue(p, ix, iy, iw, bot); else if (p.mode === 'move') pnMove(p, ix, iy, iw, bot); else if (p.tab === 'd') pnDev(p, ix, iy, iw); else if (TABS.some(t => t[0] === p.tab)) { const bw = (iw - 8) / 3; TABS.forEach(([k, t], n) => X.btn(ix + n * (bw + 4), iy - 2, bw, 32, t, () => { p.tab = k; U.V.sc = 0; }, { fs: 13, on: p.tab === k })); const y2 = iy + 32; if (p.tab === 'fac') pnFac(p, ix, y2, iw, bot); else if (p.tab === 'inc') pnInc(p, ix, y2, iw, bot); else pnLog(p, ix, y2, iw, bot); } else if (p.tab === 'l') pnLord(p, ix, iy, iw); else if (p.tab === 'w') pnWall(p, ix, iy, iw, bot); else pnSel(p, ix, iy, iw, bot); } }
  function tapMap(p, q, pt) { if (!pt) return; const cg = CG(), x = S().X[p.id];
    if (!p.mode && TK.CL && p._sayB) { const [a, b, w, h, wk] = p._sayB; if (pt.x >= a && pt.x <= a + w && pt.y >= b && pt.y <= b + h) { TK.CL.walkerTap(p, wk); return; } }   /* 點頭上的話：接著聊，不用追人 */
    if (!p.mode && TK.CL && p._wkS) for (let n = p._wkS.length - 1; n >= 0; n--) { const [a, b, w, h, wk] = p._wkS[n]; if (pt.x >= a && pt.x <= a + w && pt.y >= b && pt.y <= b + h) { TK.CL.walkerTap(p, wk); return; } }   /* 點行人 */
    let hit = null; for (let n = p._hits.length - 1; n >= 0; n--) { const [r, k] = p._hits[n]; if (pt.x >= r[0] && pt.x <= r[0] + r[2] && pt.y >= r[1] && pt.y <= r[1] + r[3]) { hit = k; break; } }
    const isB = !!hit; if (!hit) { const [u, v] = toUV(q, pt.x, pt.y), i = Math.round(u), j = Math.round(v); if (i < 0 || j < 0 || i > NN() - 1 || j > NN() - 1) { if (!p.mode) closePane(p); return; } hit = cg.d(i, j) <= 1 ? CK() : cg.key(i, j); }
    if (hit === '_gate') { if (!p.mode) { p.tab = 'w'; p.sel = null; p.wp = null; U.V.sc = 0; } return; }
    if (p.mode === 'build') { const [i, j] = cg.unkey(hit); if (cg.d(i, j) > 1 && cg.can(p.id, i, j) === true) p.bt = hit; return; }
    if (p.mode === 'move') { const r = cg.moveOk(p.id, p.mi, hit); if (r === true || r === 'swap') p.mt = hit; return; }
    if (p.mode === 'lmb' && p.lz) { const ZO = TK.ZONE, z = ZO.of(p.lz), [i, j] = cg.unkey(hit), t = [[0, 0], [-1, 0], [0, -1], [-1, -1]].map(([a, b]) => cg.key(i + a, j + b)).find(t2 => ZO.tileOk(p.id, p.lz, t2) === true);   /* r3.819：點的那一格在 2×2 裡就行 */
      if (!t) { X.toast(ZO.tileOk(p.id, p.lz, hit)); return; } const lz = p.lz; U.supPick('派誰監工「' + z.ln + '」？', n => { const r = ZO.build(pf(), p.id, lz, t, n); if (r === true) { p.mode = null; p.lz = null; } return r; }, p); return; }
    if (p.mode === 'road') { const [i, j] = cg.unkey(hit); if (cg.d(i, j) > 1) { const r = cg.bigRoad(pf(), p.id, i, j); if (r !== true) X.toast(r); } return; }
    const bAt = cg.bAt(x)[hit], bld = isB || hit === CK() || (bAt !== undefined && bAt !== -1);   /* 建築、本丸、工地、特色建築 */
    if (paneOpen(p)) { if (bld && hit !== p.sel) { p.tab = 'b'; p.cf = null; p.sel = hit; } else closePane(p); return; }   /* 詳情窗開著：點建築＝換成那棟；點別處＝關掉 */
    p.tab = 'b'; p.cf = null; p.sel = hit; }
  draw.bg = p => { if (S().X[p.id]) { scene(p, false); topBar(p, false); } };
  draw.pan = function (dx, dy, pt) { const p = U.V && U.V.pnl; if (!p || p.k !== 'city' || !p.cam) return; const hc = p._hc; if (hc && pt && !p._pane && pt.x >= hc[0] && pt.y >= hc[1] && pt.y <= hc[1] + hc[3]) { p.hcY = (p.hcY || 0) - dy; return; }   /* 武將欄上下拖曳 */ const sb = p._sb; if (sb && pt && pt.x <= sb[0] + sb[2] && pt.y >= sb[1] && pt.y <= sb[1] + sb[3]) { p.sbY = (p.sbY || 0) - dy; return; }   /* 左側鈕上下拖曳 */ const r = p._pane; if (r && pt && pt.x >= r[0] && pt.y >= r[1]) { U.V.sc = Math.max(0, (U.V.sc || 0) - dy); return; }   /* 面板上拖曳＝捲動 */ p.cam.x -= dx / p.cam.z; p.cam.y -= dy / p.cam.z; p._v = [dx, dy]; };
  draw.rel = function () { const p = U.V && U.V.pnl; if (!p || p.k !== 'city' || !p._v) return; [p.vx, p.vy] = p._v.map(v => Math.max(-30, Math.min(30, v))); p._v = null; };
  draw.zoom = function (f, pt) { const p = U.V && U.V.pnl; if (!p || p.k !== 'city' || !p.cam) return; const r = p._pane; if (r && pt && pt.x >= r[0] && pt.y >= r[1]) return; const q = cam(p), mx = (pt.x - q.ox) / q.z, my = (pt.y - q.oy) / q.z, z0 = p.cam.z;
    p.cam.z = Math.max(0.22, Math.min(1.6, z0 * f)); p.cam.x = mx - (mx - p.cam.x) * z0 / p.cam.z; p.cam.y = my - (my - p.cam.y) * z0 / p.cam.z; };
  draw.esc = p => { if (p.k === 'city' && paneOpen(p)) { closePane(p); return true; } return false; };
  /* ---------- r3.826：設施一覽／收支／旬報（C 版型；「前往」回城內並跳到那一格） ---------- */
  U.ext.v2cityinfo = function (p) { const CARD = TK.CARD, id = p.id, x = S().X[id], N = D().N; if (!CARD || !x || x.o !== pf()) { U.V.pnl = p.back || null; return; } p.tab = p.tab || 'fac'; const st = sty(id), cp = p.back;
    const INK = '#2a1a10', SUB = '#7a6a58', NAVY = '#1e3a6e', OK = '#2e7d32', NG = '#b8352a', AC = '#8a5a12', ctx2 = () => G.ctx;
    const goT = t => { U.V.pnl = cp || null; if (cp && t) goTile(cp, t); };
    let rows = [], cols = [], head = '', detail = null, act = null, hint = '', empty = '';
    if (p.tab === 'fac') { const R0 = facRows(id), R = R0.filter(b => b.k !== '_zu').concat(R0.filter(b => b.k === '_zu')), ZO = TK.ZONE;   /* 未發現的組合町放最後 */ head = '設施'; cols = [{ t: '加成', w: 70 }]; empty = '還沒有設施';
      rows = R.map((b, n) => { if (b.k[0] === '_' && b.k[1] === 'z') { const t = b.k === '_z1' ? b.q.n : b.k === '_zc' ? b.o.z.n : b.k === '_zn' ? b.z.n : '？？？', sub = b.k === '_z1' ? b.q.size + ' 棟相連' : b.k === '_zc' ? '組合町' : b.k === '_zn' ? '還差一棟' : '還有 ' + b.n + ' 種未發現';
          return { id: n, n: t, sub, ict: '町', icc: b.k === '_zu' || b.k === '_zn' ? SUB : AC, v: [b.k === '_z1' ? ['+' + Math.round(b.q.k * 100) + '%', OK] : b.k === '_zc' ? ['組合', OK] : ['', SUB]] }; }
        const off = b.off > S().t, mul = b.i >= 0 && !off ? CG().mul(x, b.i) : 1, nm = b.i === -3 ? ((((N.city || {}).feat || {})[b.fid]) || [''])[0] : N.bld[b.k].n, key = b.i === -1 ? 'city_keep_' + st + '_' + Math.max(1, Math.min(5, b.lv)) : b.i === -2 ? 'site_scaffold' : b.i === -3 ? null : bName(b.k, st, b.lv);
        return { id: n, n: nm, sub: b.i === -3 ? '特色建築' : b.lv ? 'Lv' + b.lv : '新建中', ic: key ? (x2, y2, s2) => thumb(key, x2, y2, s2, off ? 0.5 : undefined) : null, ict: '特', icc: AC, v: [b.i >= 0 && !off ? ['×' + mul.toFixed(2), mul >= 1.005 ? OK : mul <= 0.995 ? NG : SUB] : ['', SUB]] }; });
      if (p.sel == null || p.sel >= R.length) p.sel = R.length ? Math.max(0, R.findIndex(q => !(q.k[0] === '_' && q.k[1] === 'z'))) : null; const b = p.sel != null && R[p.sel];
      if (b) { const c = ctx2();
        if (b.k === '_z1') { detail = (x2, y, w) => CARD.kv(x2, y, w, [['町', b.q.n], ['相連', b.q.size + ' 棟'], ['加成', '+' + Math.round(b.q.k * 100) + '%', OK]], 30); act = ['前往', () => goT(b.q.tiles[0])]; }
        else if (b.k === '_zc') { const z = b.o.z, l = b.o.lm, q = ZO.lmQ(x).find(q2 => q2.z === z.id); detail = (x2, y, w) => { G.txt(z.n, x2, y + 14, 18, INK, 'left', G.FONT_S, 900); c.font = `800 ${14 * G.FS()}px ${G.FONT_S}`; CARD.lines(Object.entries(z.zb).map(([k2, v]) => ZO.kn(k2, v)).join('、'), w).slice(0, 3).forEach((s2, i) => G.txt(s2, x2, y + 44 + i * 21, 14, OK, 'left', G.FONT_S, 800)); CARD.kv(x2, y + 116, w, [['地標', z.ln + (l ? ' Lv' + l.lv : q ? '（施工中）' : '（未蓋）'), l ? NAVY : AC]], 30); };
          if (l) act = ['前往' + z.ln, () => goT(l.t)]; else if (!q) { const ok = ZO.canBuild(pf(), id, z.id); act = ['蓋' + z.ln, () => { U.V.pnl = cp; cp.mode = 'lmb'; cp.lz = z.id; cp.sel = null; cp.tab = 'b'; }, { off: ok !== true, why: String(ok) }]; } }
        else if (b.k === '_zn') detail = (x2, y, w) => { G.txt(b.z.n, x2, y + 14, 18, INK, 'left', G.FONT_S, 900); c.font = `800 ${14 * G.FS()}px ${G.FONT_S}`; CARD.lines('還差一棟：' + ZO.needTxt(x, b.z), w).slice(0, 3).forEach((s2, i) => G.txt(s2, x2, y + 44 + i * 21, 14, NAVY, 'left', G.FONT_S, 800)); };
        else if (b.k === '_zu') detail = (x2, y, w) => G.txt('還有 ' + b.n + ' 種組合町未發現', x2, y + 14, 15, SUB, 'left', G.FONT_S, 900);
        else { const off = b.off > S().t, ing = b.i === -2 || !!TK.qBld(x, b.i), mul = b.i >= 0 && !off ? CG().mul(x, b.i) : 1, src = b.i >= 0 ? (CG().bonOf(x, b.i).src || []) : [];
          detail = (x2, y, w, h) => { const nm = b.i === -3 ? ((((N.city || {}).feat || {})[b.fid]) || [''])[0] : N.bld[b.k].n; G.txt(nm, x2, y + 14, 18, INK, 'left', G.FONT_S, 900); if (b.lv) G.txt('Lv' + b.lv, x2 + w, y + 14, 15, AC, 'right', G.FONT_S, 900);
            CARD.kv(x2, y + 34, w, [['效果', b.i === -1 ? '建築上限 ' + TK.slots(x) + ' 棟' : b.i === -3 ? featTxt(b.fid).join(' ') : EF[b.k] || '—'], ['狀態', ing ? '施工中' : off ? '移建中' : '運作中', ing || off ? '#9a5a10' : OK], ...(b.i >= 0 ? [['加成', '×' + mul.toFixed(2), mul >= 1.005 ? OK : mul <= 0.995 ? NG : NAVY]] : []), ...src.slice(0, 2).map(q => ['來源', q[0] + (typeof q[1] === 'number' ? '　+' + Math.round(q[1] * 100) + '%' : q[1] ? '　' + q[1] : ''), OK])], 28); };
          act = ['前往', () => goT(b.t)]; } }
      hint = '點「前往」回城內看這一格'; }
    else if (p.tab === 'inc') { const { rows: L, inc, sf } = incRows(id); head = '收入來源'; cols = [{ t: '每月', w: 84 }, { t: '加成', w: 60 }]; empty = '沒有收入';
      rows = L.map(([t, r, v, m, src], n) => ({ id: n, n: t, sub: src || '', ic: (x2, y2, s2) => K.icon(RI[r], x2 + s2 / 2, y2 + s2 / 2, s2 - 8), v: [[TK.RN[r] + ' ' + (v >= 0 ? '+' : '') + Math.round(v), v >= 0 ? INK : NG], m ? ['×' + m.toFixed(2), m >= 1.005 ? OK : m <= 0.995 ? NG : SUB] : ['', SUB]] }));
      if (p.sel == null || p.sel >= L.length) p.sel = L.length ? 0 : null; const e = p.sel != null && L[p.sel];
      detail = (x2, y, w) => { CARD.kv(x2, y, w, TK.RES.map(r => [TK.RN[r], '+' + Math.round(inc[r] || 0), (inc[r] || 0) > 0 ? NAVY : SUB]), 26); if (e) CARD.kv(x2, y + 5 * 26 + 10, w, [[X.fit(e[0], w * 0.4, 14), TK.RN[e[1]] + ' ' + (e[2] >= 0 ? '+' : '') + Math.round(e[2]) + (e[3] ? '（×' + e[3].toFixed(2) + '）' : ''), e[2] >= 0 ? OK : NG]], 28); };
      if (e && e[5]) act = ['前往', () => goT(e[5])]; hint = sf < 1 ? (sf ? '治安偏低，產量減半' : '治安過低，城內停產') : '每月收入明細'; }
    else { const L = logsOf(id).slice(-20).reverse(); head = '消息'; cols = [{ t: '時間', w: 100 }]; empty = '還沒有消息';
      rows = L.map((e, n) => { const [who, t] = logTxt(e); return { id: n, n: X.fit(t, 220, 13), sub: '', ic: who && S().H[who] ? (x2, y2, s2) => TK.PORT.draw(who, x2, y2, s2, s2) : null, ict: '報', icc: AC, v: [[TK.timeTxt(e.t), e.t >= S().t - 1 ? NAVY : SUB]] }; });
      if (p.sel == null || p.sel >= L.length) p.sel = L.length ? 0 : null; const e = p.sel != null && L[p.sel];
      if (e) { const [who, t] = logTxt(e); detail = (x2, y, w) => { G.txt(TK.timeTxt(e.t), x2, y + 12, 14, SUB, 'left', G.FONT_S, 900); const c = ctx2(); c.font = `900 ${16 * G.FS()}px ${G.FONT_S}`; CARD.lines(t, w).slice(0, 4).forEach((s2, i) => G.txt(s2, x2, y + 44 + i * 26, 16, INK, 'left', G.FONT_S, 900)); if (who) G.txt(who, x2 + w, y + 12, 14, AC, 'right', G.FONT_S, 900); }; }
      hint = '這座城最近的消息'; }
    const inc = TK.mInc(id);
    CARD.split({ scene: 'workshop', cul: TK.CARD.cul ? TK.CARD.cul(id) : 'jp', title: { fac: '設施一覽', inc: '收支', log: '近況' }[p.tab], seal: '城', sub: M().siteName(id), stats: [['金', '+' + Math.round(inc.gold || 0)], ['糧', '+' + Math.round(inc.food || 0)]],
      tabs: [['fac', '設施一覽'], ['inc', '收支'], ['log', '近況']], tab: p.tab, onTab: k => { p.tab = k; p.sel = null; p.det = false; }, head, cols, rows, sel: p.sel, onSel: q => { p.sel = q; }, det: p.det, onDet: v => { p.det = v; }, empty, detail, hint, act, back: () => { U.V.pnl = cp || null; } }); };
  U.ext.city = p => { if (!S().X[p.id]) return draw(p); CG().fix(p.id); return CG().hold ? CG().hold(p.id, () => draw(p)) : draw(p); };   /* r3.826 效能：同一格畫面內，格子、加成只算一次 */
  for (const k of ['bg', 'pan', 'rel', 'zoom', 'esc']) U.ext.city[k] = draw[k];   /* r3.827：包一層之後，拖曳、縮放、慣性、返回也要帶過來（r3.826 漏了，城內不能縮放移動） */
})();
}));
