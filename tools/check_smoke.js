// 發佈前檢查 1：正式頁能開進遊戲；測試頁六把武器普攻／招式／技各出一次，不能有錯誤
const boot = require('./_boot');
(async () => { let fail = [];
  { const { b, p, ERR } = await boot('index.html'); const ok = await p.evaluate(() => G.mode); if (ok !== 'play') fail.push('index.html 沒進到遊戲（mode=' + ok + '）'); fail = fail.concat(ERR.map(e => 'index: ' + e)); await b.close(); }
  { const { b, p, ERR } = await boot('test.html');
    await p.evaluate(() => { const f = G.SAVE.data.flags, HT = G.HEART; for (const k in (HT && HT.by) || {}) f['ha_' + HT.by[k].qid] = true; });   // 夥伴「有心事」的主動對話會隨機打開，擋住普攻，測試先關掉
    for (const w of ['katana', 'nodachi', 'naginata', 'yari', 'yumi', 'teppo']) {
      await p.evaluate(w => G.WPN.equip(w), w); const ld = await p.waitForFunction(w => G.WPN.curId() === w && !G.WPN.loading, w, { timeout: 60000 }).then(() => 1, () => 0); if (!ld) { fail.push(w + ' 換不上'); continue; }
      const r = await p.evaluate(async w => { const H = G.H, W = G.WPN, d = G.RPG.d(); setInterval(() => { H.hp = H.hpMax; }, 100); G.CHEAT = G.CHEAT || { on: {} }; G.CHEAT.on.unlock = 1; G.E.length = 0;
        const E = []; for (let k = 0; k < 2; k++) { const e = G.spawnOni(H.x + 140 + k * 40, H.y, 0, 20); if (e) { e.hp = e.hpMax = 1e7; e.delay = 0; E.push(e); } }
        let dm = 0; const d0 = G.damageOni; G.damageOni = function (e) { if (E.includes(e)) dm++; return d0.apply(this, arguments); };
        const why = []; for (let i = 0; i < 8 && dm < 2; i++) { H.face = 1; E.forEach((e, k) => { e.x = H.x + 90 + k * 40; e.y = H.y; }); /* 敵人會走開或繞到背後：每次揮刀前放回正面，只驗「站在攻擊範圍內打不打得到」 */ E.forEach(e => { if (!G.E.includes(e)) { G.E.push(e); window._RE = (window._RE || '') + ' ' + w + '換場→' + G.SC.id; } }); /* 測試中途被劇情換場時敵人會被清掉，補回來 */ G.IN.atk = true; await new Promise(r => setTimeout(r, 350)); why.push((H.act ? H.act.kind + ':' + H.act.name : '無動作') + '@' + E.map(e => Math.round(e.x - H.x) + '/' + Math.round(e.y - H.y) + (e.st === 'dead' ? '死' : '')).join(',')); } const nAtk = dm;   /* 敵人會反擊打斷主角，最多揮 8 次 */
        const mv = Object.keys(G.MV2.D[w] || {}).slice(0, 2), sl = W.slots(); for (const id of mv) { for (const q in H.cd) H.cd[q] = 0; H.act = null; (sl.K = sl.K || [[null, null, null], [null, null, null], [null, null, null]])[0] = [id, null, null]; G.IN.c1 = true; await new Promise(r => setTimeout(r, 800)); G.IN.mx = 0.5; await new Promise(r => setTimeout(r, 80)); G.IN.mx = 0; }
        const sk = (W.BY[w].sk || []).find(s => s.t === '技'); if (sk) { d.wsk = d.wsk || {}; d.wsk[W.key(sk.id)] = 1; W.slots().A = sk.id; for (const q in H.cd) H.cd[q] = 0; H.act = null; G.IN.skA = true; await new Promise(r => setTimeout(r, 1500)); }
        G.damageOni = d0; return { nAtk, dm, why: why.slice(0, 4).join(' ｜ ') + ' 敵數' + E.length }; }, w).catch(e => ({ err: e.message.slice(0, 160) }));
      if (r.err) fail.push(w + ' 測試中斷：' + r.err); else if (!r.nAtk) fail.push(w + ' 普攻打不到敵人（' + r.why + '）');
    }
    const re = await p.evaluate(() => window._RE || ''); if (re) console.log('（測試中換場：' + re + '）'); fail = fail.concat(ERR.map(e => 'test: ' + e)); await b.close(); }
  if (fail.length) { console.log('SMOKE FAIL\n- ' + [...new Set(fail)].slice(0, 20).join('\n- ')); process.exit(1); } console.log('SMOKE OK'); })();
