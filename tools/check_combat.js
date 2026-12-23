// 發佈前檢查 2：實戰行為——敵人會走動攻擊（不凍結）時，召喚物、分身都要真的打中
const boot = require('./_boot');
async function run(w, mode) { const { b, p, ERR } = await boot('test.html'); await p.evaluate(w => G.WPN.equip(w), w); await p.waitForFunction(w => G.WPN.curId() === w && !G.WPN.loading, w, { timeout: 60000 });
  const r = await p.evaluate(async mode => { const H = G.H, W = G.WPN, d = G.RPG.d(); setInterval(() => { H.hp = H.hpMax; }, 100); G.PARTY.setSlot(0, null); G.PARTY.setSlot(1, null); G.E.length = 0;
    for (let k = 0; k < 4; k++) { const e = G.spawnOni(H.x + 160 + k * 50, H.y + (k - 1.5) * 50, 0, 20); if (e) { e.hp = e.hpMax = 1e7; e.delay = 0; if (mode.endsWith('T')) e.train = 1; } }
    let dm = 0; const d0 = G.damageOni; G.damageOni = function (e, m, b, f, opt) { if (opt && (opt.rune || opt.clone)) dm++; return d0.apply(this, arguments); };
    if (mode.startsWith('gun') || mode.startsWith('cannon')) { const id = mode.startsWith('gun') ? 'skill_rensha' : 'skill_sogeki'; d.wsk = d.wsk || {}; d.wsk[W.key(id)] = parseInt(mode.replace(/\D/g, ''), 10) || 1; W.slots().A = id; for (const q in H.cd) H.cd[q] = 0; H.act = null; await new Promise(r => setTimeout(r, 200)); G.IN.skA = true; }
    if (mode.startsWith('ring')) { const on0 = G.MEIBUTSU.ON; G.MEIBUTSU.ON = function () { const o = Object.assign({}, on0.apply(this, arguments)); o.vp_ring = 1; return o; }; G.RINGCLONE.rst(); G.RINGCLONE.spawn(); }
    const T0 = G.t, w0 = performance.now(); while (G.t - T0 < 360 && performance.now() - w0 < 40000) await new Promise(r => setTimeout(r, 50)); G.damageOni = d0; return dm; }, mode).catch(e => 'ERR ' + e.message.slice(0, 120));
  await b.close(); return { r, ERR }; }
(async () => { const fail = []; const C = [['teppo', 'gun1'], ['teppo', 'gun10'], ['teppo', 'cannon1'], ['teppo', 'gun10T'], ['teppo', 'ring'], ['yumi', 'ring'], ['katana', 'ring'], ['katana', 'ringT']];
  for (const [w, m] of C) { const need = { gun10: 5, gun10T: 5, cannon1: 2 }[m] || 1; let { r, ERR } = await run(w, m); console.log(w, m, '命中', r);
    for (let i = 0; i < 2 && !(r >= need); i++) { const q = await run(w, m); console.log(w, m, '重測 命中', q.r); r = q.r; ERR.push(...q.ERR); }   /* 敵人走位、召喚兵瞄準有亂數：不夠就重測，最多 3 次；時間照遊戲格數算（360 格），不照電腦快慢 */ if (!(r >= need)) fail.push(w + ' ' + m + ' 命中太少（' + r + '，至少 ' + need + '）'); for (const e of ERR) fail.push(w + ' ' + m + ' ' + e); }
  if (fail.length) { console.log('COMBAT FAIL\n- ' + [...new Set(fail)].slice(0, 20).join('\n- ')); process.exit(1); } console.log('COMBAT OK'); })();
