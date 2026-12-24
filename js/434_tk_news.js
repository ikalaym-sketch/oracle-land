/* ==========================================================================
 * 檔案    : js/434_tk_news.js
 * 版本    : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.839.0  (2026-12-25)　天下爭霸：合戰高潮（突入、擊破、總攻、潰逃）與電腦指揮、士氣與城牆調整、戰前戰術；玩測報告修正；浪人來訪、具申提案人輪替；探索戰報、盟約到期、委任保留金；本丸升級鷹架
 * 舊版    : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
 * 舊版    : r3.826.0  (2026-12-22)　天下爭霸：招式卡與卡面、召喚與隱藏奧義（秘傳試煉）、武將技能分頁、探索用據點自己的地圖與妖怪；電腦後期出兵、買賣；宿場吸引浪人；後期結算與清單畫面加速
 * 舊版    : r3.825.0  (2026-12-21)　天下合戰：拿掉劇情模式介面、城門不變形、補兵輪替修正、雙方援兵、電腦守城與徵兵、戰報細節、調任武將、介面修正
 * 舊版    : r3.822.0  (2026-12-21)　新增：天下動向、傳聞、家臣具申、大局連動；r3.825 Playtest_1 修正（存讀檔工程、零回收率、外交先查後付、城主補任、窄畫面排版、合戰器具指令等）
 * 說明    : 天下爭霸——每回合的世界變化。
 *           天下動向 S.NW＝[{ t, k, a, b, id, r, imp, txt }]：別家的攻城、野戰、滅亡、遷城、結盟／停戰／毀約、地標落成、大事件。
 *             看得到細節＝鄰國、看得到的區、間諜／忍びの里；其他只收重大事（imp≥2），而且寫成「傳聞」、不寫兵數。
 *           傳聞：看不到的地方有大軍出征時，有機會聽到「某家在某地集結」（偶爾是假的）。
 *           大局連動：一家這回合攻下城，比它弱一半以下的鄰國——交戰中的有機會求和，沒交戰的友好度 +4；玩家打下城，弱鄰會派使者來（S.prop）。
 *           家臣具申 S.GS：回合開始時最多 3 件（治安、組合町差一棟、開發、忠誠、弱鄰可攻）；「准」直接執行。
 * 依賴    : 403（endTurn 呼叫 TK.NEWS.turn）、406、412、413（U.ext）、417、432
 * ========================================================================== */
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
  (function wait() { if (!TK.UI || !TK.UI.ext || !TK.UI.kit) return setTimeout(wait, 100); ui(); })();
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

