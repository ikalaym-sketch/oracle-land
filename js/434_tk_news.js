/* ==========================================================================
 * 檔案    : js/434_tk_news.js
 * 版本    : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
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
  N.gushin = function () { const s = S(), me = pf(), fs = s.F[me]; if (!fs || !fs.alive) return; const hs = TK.heroesOf(me).filter(n => !TK.isLord(n) && freeH(n)), L = [], used = new Set();
    const who = si => hs.filter(n => !used.has(n)).sort((a, b) => TK.hs(b)[si] - TK.hs(a)[si])[0];
    const pre = n => { const st = TK.hs(n), a = (H(n) || {}).amb || 50, P = st[1] >= 75 && a >= 55 ? 'war' : st[2] >= 75 ? 'plot' : st[0] >= 70 ? 'guard' : 'calm', A = SAY[P]; return A[Math.floor(rnd() * A.length)]; };   /* 依能力推個性（同 421 htype 的精神） */
    for (const id of TK.citiesOf(me)) { if (L.length >= 3) break; const x = s.X[id];
      { const lh = x.lord && H(x.lord); if ((!lh || lh.f !== me || lh.cap) && !x.cap) { const n = who(3); if (n) { used.add(n); L.push({ n, k: 'lord', id, txt: pre(n) + sn(id) + '還沒有城主，臣願前往坐鎮。' }); continue; } } }   /* r3.825：沒有城主的分城 */
      if (x.dev.sec < 50) { const n = who(3); if (n) { used.add(n); L.push({ n, k: 'dev', id, item: 'sec', txt: pre(n) + sn(id) + '治安只剩 ' + x.dev.sec + '，請讓臣去安撫民心。' }); continue; } }
      if (TK.ZONE && TK.ZONE.ready()) { const z = TK.ZONE.list().find(z2 => !z2.need._adj && !TK.ZONE.active(x, z2.id) && TK.ZONE.miss(x, z2) === 1); if (z && TK.freeSlot(x) >= 0) { const nx = TK.ZONE.aiNext(me, id, 'calm'), k = TK.ZONE.needTxt(x, z); const n = who(3); if (n && nx && nx[1]) { used.add(n); L.push({ n, k: 'zone', id, b: nx[0], tile: nx[1], txt: pre(n) + sn(id) + '只差一棟' + k + '就能成立' + z.n + '，臣願監工。' }); continue; } } } }
    if (L.length < 3) { const cp = fs.capId, lg = (s.LG || []).filter(e => e.k === 'store' && e.id === cp && e.t >= s.t - 2).pop(), x = cp && s.X[cp];   /* r3.825：倉庫連續放不下＝建議蓋倉庫 */
      if (lg && x && x.city && TK.freeSlot(x) >= 0 && TK.CG && TK.CG.best) { const tile = TK.CG.best(cp, 'souko'), n = who(3), lost = Object.keys(lg.lost || {}).map(r => TK.RN[r] + ' ' + lg.lost[r]).join('、'); if (tile && n) { used.add(n); L.push({ n, k: 'zone', id: cp, b: 'souko', tile, txt: pre(n) + sn(cp) + '的倉庫放不下，上一回合白白損失' + lost + '。請讓臣加蓋一座倉庫。' }); } } }
    { const low = TK.heroesOf(me).filter(n => !TK.isLord(n) && H(n).loy < 50).sort((a, b) => H(a).loy - H(b).loy)[0]; if (low && L.length < 3 && fs.res.gold >= 500) { const n = who(4); if (n && n !== low) { used.add(n); L.push({ n, k: 'reward', t: low, txt: pre(n) + low + '近來心有不滿（忠誠 ' + H(low).loy + '），不如賞賜金 500。' }); } } }
    if (L.length < 3) { const tg = N.weakTarget(); if (tg) { const n = who(0); if (n) { used.add(n); L.push({ n, k: 'march', id: tg[0], from: tg[1], txt: pre(n) + sn(tg[0]) + '守軍只有 ' + tg[2] + ' 隊，正是出兵的好時機。' }); } } }
    if (L.length < 3) for (const id of TK.citiesOf(me)) { if (L.length >= 3) break; const x = s.X[id], it = ['com', 'agr'].sort((a, b) => x.dev[a] - x.dev[b])[0]; if (x.dev[it] >= TK.devCap(it)) continue; const n = who(3); if (!n) break; used.add(n); L.push({ n, k: 'dev', id, item: it, txt: pre(n) + sn(id) + '的' + TK.DEV[it][0] + '還有發展空間，臣願前往。' }); break; }
    s.GS = L; s.GSt = s.t; };
  N.weakTarget = function () { const s = S(), me = pf(); let best = null;
    for (const id of TK.citiesOf(me)) { const x = s.X[id], my = TK.teams(x.tr); if (my < 15) continue; const r = D().S[id].r, adj = (D().R[r].adj || []).concat([r]);
      for (const tid in s.X) { const t = s.X[tid]; if (!t.o || t.o === me || TK.allied(me, t.o) || TK.truced(me, t.o) || !adj.includes(D().S[tid].r)) continue; const g = TK.teams(t.tr); if (g * 2 < my && (!best || g < best[2])) best = [tid, id, g]; } }
    return best; };
  const gKey = q => q.k + ':' + q.id + ':' + (q.item || q.b || q.t || '');
  const freeH = n => { const h = H(n); return !!(h && h.f === pf() && !h.busy && !h.arm && !h.cap && !h.dead && !(h.away > S().t) && !h.learn && !h.sup); };   /* r3.825：學習、請假、出征、被俘都不算有空 */
  N.gKey = gKey; N.freeH = freeH;
  /* 跳出前重新確認提案人有空；沒空就換同能力最高、有空的家臣代為提出 */
  N.recheck = function () { const s = S(); for (const q of s.GS || []) { if (q.done || freeH(q.n)) continue; const si = q.k === 'march' ? 0 : 3, alt = TK.heroesOf(pf()).filter(n => !TK.isLord(n) && freeH(n) && !(s.GS || []).some(o => o !== q && o.n === n && !o.done)).sort((a, b) => TK.hs(b)[si] - TK.hs(a)[si])[0];
      if (alt) q.n = alt; else q.done = '無人可派'; }
    for (const q of s.GS || []) if (q.k === 'march' && !q.done && (s.A || []).some(a => a.f === pf() && a.tgt === q.id)) q.done = '已出陣'; };
  N.run = function (q) { const me = pf(); if (!freeH(q.n)) return '這名家臣已經在忙了';
    if (q.k === 'dev') return TK.dev(me, q.id, q.item, q.n);
    if (q.k === 'zone') return TK.build(me, q.id, 0, q.b, 0, q.tile, q.n);
    if (q.k === 'reward') return TK.reward(me, q.t, 'g500');
    if (q.k === 'lord') return TK.setLord(me, q.id, q.n);
    if (q.k === 'march') { TK.UI.V.pnl = { k: 'march', tgt: q.id, u: [], from: q.from, back: { k: 'gushin' } }; return 'open'; } return '無法執行'; };   /* r3.825：取消編成回到具申；真的出陣才算已准 */

  /* ---------- 畫面：天下動向、家臣具申（413 下回合開頭依序跳出） ---------- */
  N.gsCount = () => { const s = S(); if (!s) return 0; const no = s.gsNo || {}; return (s.GS || []).filter(q => !q.done && !(no[gKey(q)] > s.t)).length; };   /* r3.826：天下圖待辦墨籤用 */
  /* 每回合不再固定跳：別家的大事併進戰報（413 endTurn0），其他消息從左側「動向」看；家臣具申只在每季第一回合或急事（沒有城主、治安低於 35）自動跳，平常從左側「具申」看 */
  N.big = () => { const s = S(), me = pf(); return s ? N.ofTurn(s.t - 1).filter(e => e.imp >= 2 && e.a !== me && e.b !== me).slice(0, 6).map(q => ({ k: 'nw', q })) : []; };
  N.nwCount = () => { const s = S(); return s && s.nwSeen !== s.t ? N.ofTurn(s.t - 1).length : 0; };
  N.pending = function () { const s = S(); if (!s || s.end || s.gsSeen === s.t || (s.pend || []).length) return null; N.gushin(); N.recheck(); const no = s.gsNo || {}, L = (s.GS || []).filter(q => !q.done && !(no[gKey(q)] > s.t)), sea = Math.max(1, Math.round((D().N.turnsPerYear || 36) / 4)), ur = s.gsUr || (s.gsUr = {}), hot = L.filter(q => (q.k === 'lord' || (q.k === 'dev' && q.item === 'sec' && s.X[q.id].dev.sec < 35)) && !(ur[gKey(q)] > s.t)); s.gsSeen = s.t; if (!L.length || !(hot.length || s.t % sea === 0)) return null; for (const q of hot) ur[gKey(q)] = s.t + 9; return 'gushin'; };   /* 等待決戰鬥都打完才排建議；按過「不准」的同一件 18 回合內不再提 */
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
    U.ext.gushin = function (p) { const s = S(); s.gsSeen = s.t; N.recheck(); const no = s.gsNo || {}, L = (s.GS || []).filter(q => !(no[gKey(q)] > s.t) || q.done); if (!L.length) { U.V.pnl = null; return; } const f = X.frame('家臣具申', Math.min(620, G.LW - 30), Math.min(G.LH - 24, 92 + L.length * 86)), x0 = f.x + 14, W = f.w - 28;
      L.forEach((q, i) => { const yy = f.y + 42 + i * 86; X.box(x0, yy, W, 78, q.done ? 'rgba(236,228,212,.6)' : 'rgba(255,250,236,.85)', 'rgba(133,79,11,.3)', 6);
        if (TK.PORT && TK.PORT.draw) TK.PORT.draw(q.n, x0 + 8, yy + 7, 64, 64); G.txt(q.n, x0 + 82, yy + 18, 14, C.gold, 'left', G.FONT_S, 900); X.para(q.txt, x0 + 82, yy + 36, W - 82 - 180, 13, q.done ? C.sub : C.ink, 18);
        if (q.done) { G.txt(q.done, x0 + W - 12, yy + 39, 13, q.done === '已准' ? C.ok : C.sub, 'right', G.FONT_S, 900); return; }
        X.btn(x0 + W - 168, yy + 22, 76, 34, '准', () => { const r = N.run(q); if (r === 'open') return; if (r === true) { q.done = '已准'; X.toast('已交給 ' + q.n); } else X.toast(typeof r === 'string' ? r : '無法執行'); }, { main: 1, fs: 14 });
        X.btn(x0 + W - 86, yy + 22, 76, 34, '不准', () => { q.done = '不准'; (s.gsNo = s.gsNo || {})[gKey(q)] = s.t + 18; }, { fs: 14 }); });
      X.btn(f.x + f.w - 124, f.y + f.h - 44 + 0, 110, 34, '退下', () => { U.V.pnl = null; }, { fs: 14 }); };
  }
})();

