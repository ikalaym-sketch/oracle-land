/* 天下爭霸招式卡：發牌、三選一、提交、存檔失敗還原、電腦自動選——不變式檢查（229 位、Lv1→50） */
const boot = require('./_boot'); (async () => { const { b, p, ERR } = await boot(process.env.PG || 'index.html'); await p.evaluate(f => { window.CARDF = f; }, require('fs').readdirSync(__dirname + '/../a/tk/card'));
  await p.evaluate(() => G.TK.enter()); await p.waitForFunction(() => G.mode === 'tenka' && G.TK.D && G.TK.CARDS && G.TK.CARDS.ok, null, { timeout: 90000 });
  const r = await p.evaluate(() => { const TK = G.TK, C = TK.CARDS, bad = [], st = { heroes: 0, offers: 0, picks: 0, ups: 0, news: 0, ults: 0, maxedSkip: 0 };
    TK.newGame(TK.D.F[0].id, 7); const S = TK.S; if (!S.cards || !S.cards.on) bad.push('新局沒開卡制');
    const inP = (n, k) => { const P = C.HB[n].pool; return [P.main.n, P.main.u, P.sub.n, P.sub.u].some(L => L.includes(k)) && !G.TK.KZ.FXK.MV[k].own; };   /* 只能抽到自己兩個池、不是別人專屬的招 */
    const names = Object.keys(S.H).filter(n => C.on(n)); st.heroes = names.length;
    /* 1) 同一手重開不重擲 */
    const n0 = names.find(n => S.H[n].f === S.pf) || names[0]; S.H[n0].lv = 5; C.rec(n0); const o1 = JSON.stringify(C.offer(n0)); S.H[n0].cards.offer = null; const o2 = JSON.stringify(C.offer(n0)); if (o1 !== o2) bad.push('同一手重做結果不同：' + n0);
    /* 2) 存檔失敗：整個還原 */
    const ls = Storage.prototype.setItem; Storage.prototype.setItem = function () { throw new Error('full'); }; const before = JSON.stringify(S.H[n0].cards), o = C.offer(n0);
    const rf = C.pick(n0, o.id, { i: o.opts.findIndex(x => x.t === 'new') }); Storage.prototype.setItem = ls; if (rf.ok || JSON.stringify(S.H[n0].cards) !== before) bad.push('存檔失敗沒有還原');
    const rr = C.pick(n0, o.id, { i: o.opts.findIndex(x => x.t === 'new') }); if (!rr.ok) bad.push('重試失敗：' + rr.why); const rr2 = C.pick(n0, o.id, { i: 0 }); if (rr2.ok) bad.push('同一手提交兩次都生效');
    /* 3) 全部武將升到 50，電腦自動選；檢查不變式 */
    const t0 = performance.now();
    for (const n of names) { const h = S.H[n]; h.f = h.f || 'x_ai'; const mine = h.f === S.pf; if (mine) h.f = 'x_ai';
      h.lv = 1; h.xp = 0; h.cards = null; for (let i = 0; i < 60; i++) TK.gainXp(n, 200); if (mine) h.f = S.pf; }
    const ms = performance.now() - t0;
    for (const n of names) { const r = S.H[n].cards; if (!r) { bad.push(n + '：沒有卡資料'); continue; }
      const sl = r.slots.filter(Boolean); if (new Set(sl).size !== sl.length) bad.push(n + '：同招裝兩格');
      for (const k in r.known) if (r.known[k] < 1 || r.known[k] > 3) bad.push(n + '：等級異常 ' + k + '=' + r.known[k]);
      for (const k of sl.concat(r.ult ? [r.ult] : [])) if (!C.card(n, k)) bad.push(n + '：卡不存在 ' + k);
      for (const k of sl) if ((C.card(n, k) || {}).pool === 'ult') bad.push(n + '：奧義裝進一般格 ' + k);
      if (r.ult && (C.card(n, r.ult) || {}).pool !== 'ult') bad.push(n + '：奧義格不是奧義 ' + r.ult);
      if (r.q.length || r.offer) bad.push(n + '：Lv50 還有未處理 ' + r.q.join(','));
      const all = C.NLV.concat(C.ULV); if (r.got.length !== all.length || new Set(r.got).size !== r.got.length) bad.push(n + '：里程碑次數 ' + r.got.length);
      for (const k in r.known) if (k[0] !== '@' && !inP(n, k) && ![C.keys(n).s1, C.keys(n).s2, C.keys(n).u].includes(k)) bad.push(n + '：發了不可抽的卡 ' + k);
      for (const k in r.known) { const ci = C.catNo(n, k); if (!window.CARDF.includes(ci + '.webp')) bad.push(n + '：卡面分類圖缺 ' + k + '=' + ci); else { st.cat = st.cat || {}; st.cat[ci] = (st.cat[ci] || 0) + 1; } }   /* 卡面插畫：每張學到的卡都要有圖檔 */
      if (sl.length < 4) st.maxedSkip++; if (r.ult) st.ults++; st.ups += Object.values(r.known).reduce((a, v) => a + v - 1, 0); }
    /* 4) 舊版存檔（r3.836 以前的卡號）讀進來：招數不變少、等級保留、起手招變成新的起手招 */
    { const O = C.D.old, ok9 = Object.keys(O); st.old = 0; for (const n of names) { const h = C.HB[n], os = h.os || [], mine = Object.keys(O).filter(k => k[0] !== '@').slice((h.no * 7) % 400, (h.no * 7) % 400 + 3), kn = {}; [os[0], os[1]].concat(mine).filter(Boolean).forEach((k, i) => { kn[k] = 1 + (i % 3); }); if (os[2]) kn[os[2]] = 2;
        S.H[n].lv = 30; S.H[n].cards = { v: 1, known: kn, slots: [os[0] || null, os[1] || null, mine[0] || null, null], ult: os[2] || null, got: [5, 8, 10, 13, 15, 18, 20, 23, 25, 30], q: [], offer: null, rev: 0 }; let r = null; try { r = C.rec(n); } catch (e) { bad.push(n + '：舊存檔轉換出錯 ' + e.message); continue; } st.old++;
        for (const k in r.known) if (!C.card(n, k)) bad.push(n + '：舊存檔轉完還有不存在的卡 ' + k); if (!r.slots.some(Boolean) || !C.card(n, r.slots[0])) bad.push(n + '：舊存檔轉完第一格是空的'); if (os[2] && r.ult !== h.start[2]) bad.push(n + '：舊存檔轉完奧義變成別招 ' + r.ult); if (r.slots[0] !== h.start[0] || r.slots[1] !== h.start[1]) bad.push(n + '：起手招沒有換成新的起手招'); const sn = C.snap(n); if (!sn || !sn.slots.some(Boolean)) bad.push(n + '：舊存檔轉完出征沒有招'); } }
    const ex = names.slice(0, 3).map(n => ({ n, slots: S.H[n].cards.slots.map(k => k && ((C.card(n, k) || {}).n + ' ' + S.H[n].cards.known[k])), ult: S.H[n].cards.ult && ((C.card(n, S.H[n].cards.ult) || {}).n + ' ' + S.H[n].cards.known[S.H[n].cards.ult]) }));
    return { bad: bad.slice(0, 40), nbad: bad.length, st, ms: Math.round(ms), ex }; });
  console.log(JSON.stringify(r.st), '自動升到 50 共', r.ms, 'ms'); for (const e of r.ex) console.log(JSON.stringify(e));
  if (ERR.length) console.log('ERR', ERR.slice(0, 5)); if (r.nbad) { console.log('問題', r.nbad); for (const x of r.bad) console.log('- ' + x); await b.close(); process.exit(1); }
  console.log('TK CARDS OK'); await b.close(); })();
