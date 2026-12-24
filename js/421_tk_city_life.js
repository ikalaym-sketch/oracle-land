/* ==========================================================================
 * 檔案    : js/421_tk_city_life.js
 * 版本    : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.839.0  (2026-12-25)　天下爭霸：合戰高潮（突入、擊破、總攻、潰逃）與電腦指揮、士氣與城牆調整、戰前戰術；玩測報告修正；浪人來訪、具申提案人輪替；探索戰報、盟約到期、委任保留金；本丸升級鷹架
 * 舊版    : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
 * 舊版    : r3.825.0  (2026-12-21)　天下合戰：拿掉劇情模式介面、城門不變形、補兵輪替修正、雙方援兵、電腦守城與徵兵、戰報細節、調任武將、介面修正
 * 舊版    : r3.823.0  (2026-12-21)　在野武將移動、相鄰登用、情報制、登用難度；多棟同時興建修正；r3.825 Playtest_1 修正（存讀檔工程、零回收率、外交先查後付、城主補任、窄畫面排版、合戰器具指令等）；r3.825 選項畫面保留最後一句
 * 舊版    : r3.822.0  (2026-12-21)　天下爭霸：天下動向、傳聞、家臣具申、大局連動；修武將回合與城內小事件沒在跑；攻城牆生命調整；全部程式重新載入；r3.823 在野武將移動/相鄰登用/情報制、多棟同時興建修正
 * 說明    : 天下爭霸——城內生活。資料在 a/tk/city_life.json（ev 事件、res 居民台詞、hero 武將台詞、bu 來人半身像）。
 *           小事件：每回合每座我方城 20% 出一件（同城最多 2 件，3 回合沒處理就消失），存在 S.CE[城]＝[{ k, t0, tile, a, b }]；
 *             城內畫面在事件格上冒「！」氣泡，點了開對話演出；選項花資源或派武將判定（看能力，畫面只顯示 有把握／難說／勉強）；
 *             派去處理的武將本回合算已行動；結果寫進旬報。限時效果存在 x.buf[k]＝{ u 到第幾回合, v }（popStop、foodK、fest；403、419 讀）。
 *           居民：點行人頭上冒一句話，再點一次開對話；台詞依最近發生的事、城的狀態、身分×季節、傳聞（從遊戲狀態取，內容是真的）、文化挑。
 *           武將：點右側頭像開對話：建言（依城的狀況）、閒談（每回合第一次忠誠 +1～3）、私事（忠誠低抱怨、高表露心意；可觸發回鄉、私邸、結義事件）、指派（開發、任命城主）。
 *           對話畫面 U.ext.talk：背景＝側面內政圖，左＝我方武將、右＝來人（半身像朝右，右邊的水平翻轉），下方和紙框；點畫面往下。
 * 依賴    : 403（TK.log）、404、405、410（TK.rpAdd、TK.rpGain）、412（武將）、413（TK.UI.kit）、417（TK.rel）、419（城內畫面呼叫 CL.*）、420（TK.CG）
 * ========================================================================== */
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
  const wildIn = id => { const r = D().S[id].r; return Object.keys(S().H).filter(n => { const h = H(n); return !h.f && !h.cap && !h.dead && h.at && D().S[h.at] && D().S[h.at].r === r; }); };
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
  const SIM = {}; function sceneImg(L, cu) { const names = []; L.forEach(n => { if (cu !== 'jp') names.push(n + '_' + cu); names.push(n); });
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
    if (n && D().HB[n] && D().HB[n].bl) flip = !flip;   /* 半身像原圖朝左（bl）：反過來，讓兩邊都面向中間 */
    if (im) { c.translate(x0 + (flip ? s : 0), y0); if (flip) c.scale(-1, 1); c.drawImage(im, 0, 0, s, s); }
    else if (n && TK.PORT.half && TK.PORT.half(n)) { const hm = TK.PORT.half(n), z = s * 0.92; c.translate(x0 + (s - z) / 2 + (flip ? z : 0), y0 + s - z); if (flip) c.scale(-1, 1); c.drawImage(hm, 0, 0, z, z); }   /* 角色圖裁的半身 */
    else if (n) { const z = s * 0.56, px = x0 + (s - z) / 2, py = y0 + s * 0.18; X.box(px - 4, py - 4, z + 8, z + 8, '#efe6d2', '#854f0b', 4); TK.PORT.draw(n, px, py, z, z); }
    c.restore(); }
  CL.drawBust = (...a) => drawBust(...a);
  /* 半身像真正有畫的範圍 [左, 上, 右, 下]（0～1）；量一次記住 */
  const BBX = {}; const bustBox = k => { const im = k ? bustImg(k) : null; if (!im) return [0.04, 0.08, 0.96, 1]; if (BBX[k]) return BBX[k]; try { const N = 96, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, N, N); const d = g.getImageData(0, 0, N, N).data; let l = N, t = N, r = 0, b = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (d[(y * N + x) * 4 + 3] > 60) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; } return (BBX[k] = r > l ? [l / N, t / N, (r + 1) / N, (b + 1) / N] : [0, 0, 1, 1]); } catch (e) { return (BBX[k] = [0, 0, 1, 1]); } };
  /* 整個人放進 x0～x1、腳邊貼 yb，不被旁邊的面板蓋到；回傳 { x 中心, y 頭頂, s } */
  CL.bustFit = function (k, n, x0, x1, yb, max, flip) { let B = bustBox(k); if (n && D().HB[n] && D().HB[n].bl ? !flip : flip) B = [1 - B[2], B[1], 1 - B[0], B[3]]; const s = Math.min(max, (x1 - x0) / (B[2] - B[0])), x = (x0 + x1) / 2 - s * (B[0] + B[2]) / 2, y = yb - s * B[3]; drawBust(k, n, x, y, s, flip, false); return { x: (x0 + x1) / 2, y: y + s * B[1], s }; };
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
