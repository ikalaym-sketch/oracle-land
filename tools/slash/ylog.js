window.__YLOG = function () { window.__cl = [];
  const W = (o, n, tag) => { if (!o || typeof o[n] !== 'function') return; const f0 = o[n]; o[n] = function () { try { window.__cl.push(tag + '.' + n + '@' + (G.H.act ? G.H.act.t : '-')); } catch (e) {} return f0.apply(this, arguments); }; };
  for (const n of ['free', 'ktSpr', 'spawnAs', 'brush', 'thrust', 'yThrust', 'ySpawn', 'yv', 'spawn']) W(G.SLASHFX, n, 'SF');
  for (const n of Object.keys(G.YFX || {})) W(G.YFX, n, 'YFX');
  for (const n of ['arc', 'swing', 'msmear', 'ribbon', 'thrust', 'line', 'stab', 'smear']) W(G.WFX, n, 'WFX');
  for (const n of ['smear', 'qi', 'bolt', 'stab', 'thrust', 'line', 'ring', 'light']) W(G.KF, n, 'KF');
  for (const n of Object.keys(G.VX || {})) if (/stab|thrust|ribbon|line|ring|spear|beam/i.test(n)) W(G.VX, n, 'VX');
};
