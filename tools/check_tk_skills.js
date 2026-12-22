/* 天下爭霸合戰：武將按鍵實測——每位武將進紅葉河原，操作他，每顆鍵按一次，看有沒有出招動作、打到前方兩個木樁（75、220 距離） */
const boot = require('./_boot'); (async () => { const { b, p, ERR } = await boot('index.html');
  const OUT = process.env.OUT || '/tmp/aud/skills.jsonl', fs = require('fs'); if (!process.env.APPEND) fs.writeFileSync(OUT, '');
  await p.evaluate(() => G.TK.enter()); await p.waitForFunction(() => G.mode === 'tenka' && G.TK.D && G.TK.KZ, null, { timeout: 90000 });
  let names = process.argv.slice(2); if (!names.length || names[0] === 'all') names = await p.evaluate(() => Object.keys(G.TK.D.HB).filter(n => n !== '蒼真'));
  if (process.env.FROM) names = names.slice(+process.env.FROM, process.env.TO ? +process.env.TO : undefined);
  await p.evaluate(L => { const TK = G.TK; TK.newGame(TK.D.F[0].id, 7); window._LONG = L; }, !!process.env.LONG);
  for (const n of names) { const t0 = Date.now();
    if (process.env.CARDLV) await p.evaluate(([n, L]) => { const TK = G.TK, C = TK.CARDS, h = TK.S.H[n]; if (!h || !C.on(n)) return; const f0 = h.f; h.f = 'x_test'; h.lv = 1; h.xp = 0; h.cards = null; for (let i = 0; i < L - 1; i++) TK.gainXp(n, 200); h.f = f0; }, [n, +process.env.CARDLV]);
    const st = await p.evaluate(n => { const TL = G.TK.LIVE; return TL.start({ map: 'WAR_MOMIJI', hero: '蒼真', lv: 40, gens: [{ n: '蒼真', k: 'spear', teams: 0 }, { n, k: 'spear', teams: 0 }], foe: { spear: 1 }, fg: [], title: '野戰', sub: '測試' }) ? 'ok' : 'no'; }, n).catch(e => 'ERR ' + e.message);
    const ready = await p.waitForFunction(n => { const c = G.TK.KZ.c; if (!c || !c.ready) return false; const q = c.tk.gens.find(g => g.n === n); return q && q.ref && G.TK.KZ.GEN.unitOf(q); }, n, { timeout: 40000 }).then(() => 1).catch(() => 0);
    if (!ready) { const r = { n, err: 'not ready ' + st }; fs.appendFileSync(OUT, JSON.stringify(r) + '\n'); console.log(JSON.stringify(r)); await p.evaluate(() => { try { G.TK.LIVE.abort(); } catch (e) { } }); await p.waitForTimeout(1500); continue; }
    await p.evaluate(n => { const c = G.TK.KZ.c, q = c.tk.gens.find(g => g.n === n); c.tk.swT = 0; G.TK.KZ.GEN.swap(c, q); for (const e of G.E) if (e.kz) { e.hp = 0; e.st = 'dead'; } c.tk.pool = {}; }, n);
    await p.waitForTimeout(1200);
    const keys = await p.evaluate(n => { const c = G.TK.KZ.c, q = c.tk.gens.find(g => g.n === n), u = G.TK.KZ.pos, km = G.TK.KZ.GEN.keys(q, u); const o = {}; for (const k in km) if (!km[k].dash) o[k] = km[k].n + (km[k].wait ? '(wait)' : ''); const K0 = G.TK.KZ.kitOf(q); if (K0 && K0.cards) for (const x of K0.sk) if (o[x.s]) o[x.s] += '〔' + x.ai + ' ' + (x.card ? x.card.pk + ':' + x.card.v : '') + '〕'; return { o, at: (G.TK.D.HB[n] || {}).at, boss: !!(q.ref && q.ref.units) }; }, n);
    const res = {};
    for (const k of Object.keys(keys.o)) {
      const r = await p.evaluate(async ([n, k]) => { const c = G.TK.KZ.c; if (!c) return { gone: 1 }; const q = c.tk.gens.find(g => g.n === n), u = G.TK.KZ.pos; if (!u || u.hp <= 0) return { nou: 1 };
        for (const e of G.E) if (e.tkDum) { e.hp = 0; e.st = 'dead'; } G.E = G.E.filter(e => !e.tkDum || e.st !== 'dead');
        const cy = u.y; u.face = 1; if (u.mv) u.mv = null; if (u.st === 'atk') u.st = 'walk'; u.rec = 0; c.tk.ccd = {}; q.kcd = {}; u._skT = 0;
        const D = []; for (const dx of (window._LONG ? [75, 220, 400] : [75, 220])) { const e = G.spawnOni(u.x + dx * G.SC.depth(cy), cy, 0, 40, 'akaoni'); if (!e) continue; e.kz = 1; e.tkDum = 1; e.delay = 0; e.spd = 0; e.cd = 1e9; e.hp = e.hpMax = 1e7; e.tks = { hp: 1e7, atk: 0, def: 10 }; e.atk = 0; D.push(e); }
        let hits = 0; const d0 = G.damageOni; G.damageOni = function (e) { if (e && e.tkDum) hits++; return d0.apply(this, arguments); };
        const an0 = u.an, t0 = G.t; await new Promise(r => setTimeout(r, 120)); G.IN[k] = true; window._castT = G.t; let acted = 0, ans = new Set();
        await new Promise(r => { const iv = setInterval(() => { if (u.st === 'atk' || u.mv || u._skT > G.t || (u.an && u.an !== an0 && !/idle|walk|run/.test(u.an))) acted = 1; if (u.an) ans.add(u.an); if (G.t - t0 > (window._LONG ? 320 : (k === "ult" ? 220 : 170))) { clearInterval(iv); r(); } }, 30); });
        G.damageOni = d0; const hp = D.map(e => Math.round(1e7 - e.hp)); for (const e of D) { e.hp = 0; e.st = 'dead'; }
        return { hits, dmg: hp, acted, ans: [...ans].slice(0, 4) }; }, [n, k]).catch(e => ({ err: e.message.slice(0, 120) }));
      if (process.env.SHOT) await p.screenshot({ path: '/tmp/aud/shot_' + n + '_' + k + '.jpg', quality: 60 }).catch(() => {});
      res[k] = Object.assign({ n: keys.o[k] }, r); }
    const out = { n, at: keys.at, boss: keys.boss, keys: res, ms: Date.now() - t0 }; fs.appendFileSync(OUT, JSON.stringify(out) + '\n');
    console.log(n, Object.entries(res).map(([k, v]) => k + ':' + v.n + '=' + (v.err ? 'ERR' : (v.acted ? 'A' : '-') + (v.dmg ? v.dmg.filter(x => x > 0).length : '?'))).join(' '));
    await p.evaluate(() => { try { G.TK.LIVE.abort(); } catch (e) { } }); await p.waitForFunction(() => !G.TK.LIVE.on, null, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(800);
  }
  console.log('ERR', JSON.stringify(ERR.slice(0, 8))); await b.close(); })();
