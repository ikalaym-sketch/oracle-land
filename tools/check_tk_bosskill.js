/* 天下爭霸合戰：頭目類武將當敵將時打得死嗎——每位頭目進紅葉河原當敵將，一直打，看幾秒內倒下；同時記錄有沒有卡無敵、鎖血、跑出場外 */
const boot = require('./_boot'); (async () => { const { b, p, ERR } = await boot(process.env.PG || 'index.html');
  const OUT = process.env.OUT || '/tmp/aud/bosskill.jsonl', fs = require('fs'); fs.writeFileSync(OUT, '');
  await p.evaluate(() => G.TK.enter()); await p.waitForFunction(() => G.mode === 'tenka' && G.TK.D && G.TK.KZ, null, { timeout: 90000 });
  let names = process.argv.slice(2); if (!names.length || names[0] === 'all') names = await p.evaluate(() => Object.keys(G.TK.D.HB).filter(n => /^b_/.test(G.TK.D.HB[n].at || '') && G.BOSS.DEF[G.TK.D.HB[n].at.slice(2)]));
  await p.evaluate(() => { const TK = G.TK; TK.newGame(TK.D.F[0].id, 7); });
  for (let i = 0; i < names.length; i += 3) { const grp = names.slice(i, i + 3), t0 = Date.now();
    await p.evaluate(grp => G.TK.LIVE.start({ map: 'WAR_MOMIJI', hero: '蒼真', lv: 40, gens: [{ n: '蒼真', k: 'spear', teams: 0 }], foe: { spear: 1 }, fg: grp.map(n => ({ n })), title: '野戰', sub: '測試' }), grp);
    await p.waitForFunction(() => { const c = G.TK.KZ.c; return c && c.ready; }, null, { timeout: 40000 }).catch(() => {});
    const r = await p.evaluate(async grp => { const H = G.H, iv = setInterval(() => { H.hp = H.hpMax; H.inv = 30; }, 100); const st = {}; for (const n of grp) st[n] = { seen: 0, dead: 0, t: null, inv: 0, minHp: 1 };
      const T0 = G.t; await new Promise(res => { const tk = setInterval(() => { const L = G.E.filter(e => e.tkGen && grp.includes(e.tkGen));
          for (const n of grp) { const us = L.filter(e => e.tkGen === n); if (us.length) st[n].seen = 1; const al = us.filter(e => e.st !== 'dead' && e.hp > 0);
            for (const e of al) { if (e.inv > 0) st[n].inv++; e.x = Math.max(200, Math.min(1500, e.x)); G.damageOni(e, 1, false, false, { atk: Math.max(30, e.hpMax * 0.04), crit: 0, critD: 100 }); st[n].minHp = Math.min(st[n].minHp, e.hp / e.hpMax); }
            if (st[n].seen && !al.length && !st[n].dead) { st[n].dead = 1; st[n].t = Math.round((G.t - T0) / 60); } }
          if (grp.every(n => st[n].dead) || G.t - T0 > 60 * 75) { clearInterval(tk); res(); } }, 250); });
      clearInterval(iv); return st; }, grp).catch(e => ({ err: e.message.slice(0, 200) }));
    for (const n of grp) { const o = Object.assign({ n }, r[n] || r); fs.appendFileSync(OUT, JSON.stringify(o) + '\n'); console.log(JSON.stringify(o)); }
    await p.evaluate(() => { try { G.TK.LIVE.abort(); } catch (e) { } }); await p.waitForFunction(() => !G.TK.LIVE.on, null, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(800); }
  console.log('ERR', JSON.stringify(ERR.slice(0, 8))); await b.close(); })();
