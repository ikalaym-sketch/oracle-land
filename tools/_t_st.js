const boot=require('./_boot');(async()=>{const {b,p,ERR}=await boot('index.html');
await p.evaluate(()=>G.TK.enter()); await p.waitForFunction(()=>G.mode==='tenka'&&G.TK.D,null,{timeout:90000});
const mode=process.argv[2]||'gen';
await p.evaluate((mode)=>{const TK=G.TK;TK.newGame(TK.D.F[0].id,7);TK.UI.open('world');const S=TK.S;const en='kappa';const r=TK.D.S[S.F[S.pf].capId].r; const eh=TK.heroesOf(en).slice(0,2);
 if(mode==='gen') S.A.push({id:901,f:S.pf,tr:{yari:6,yumi:4},H:['蒼真','文也'],u:[{n:'蒼真',k:'yari',c:6},{n:'文也',k:'yumi',c:4}],path:[r],i:0},{id:902,f:en,tr:{yari:6,yumi:4},H:eh,u:[{n:eh[0],k:'yari',c:6},{n:eh[1],k:'yumi',c:4}],path:[r],i:0});
 else S.A.push({id:901,f:S.pf,tr:{yari:8},H:['蒼真'],u:[{n:'蒼真',k:'yari',c:8}],path:[r],i:0},{id:902,f:en,tr:{yari:8},H:[],path:[r],i:0});
 TK.LIVE.fromBattle({k:'field',A:901,B:902,r},()=>{});},mode);
await p.waitForFunction(()=>G.TK.KZ.c&&G.TK.KZ.c.ph==='wave',null,{timeout:60000});
if(mode!=='gen') await p.evaluate(()=>{ setInterval(()=>{ const H=G.H; H.x=60; H.inv=999; H.hp=H.hpMax; },50); });
await p.waitForTimeout(5000);
const r=await p.evaluate(()=>{const c=G.TK.KZ.c; const t=o=>o&&o.tks?[o.hp|0,o.hpMax|0,o.tks.atk,o.tks.def].join('/'):'none';
 return {skin:JSON.stringify(G.SAVE.data.flags&&Object.keys(G.SAVE.data.flags).length), wpn:G.WPN.curId(), hero:[G.H.hp|0,G.H.hpMax,t(G.H)].join(' '), gens:c.tk.gens.map(q=>q.n+':'+(q.ref&&q.ref!==G.H?(q.ref.units?q.ref.units.map(t).join(','):t(q.ref)):'H')),
  en:G.E.filter(e=>e.kz&&!e.wo&&e.st!=='dead').slice(0,6).map(e=>e.type+':'+t(e)+(e.tkGen?'G':'')), my:c.units.slice(0,2).map(u=>u.k+':'+t(u))};});
console.log(JSON.stringify(r));
const cnt=()=>p.evaluate(()=>{const c=G.TK.KZ.c; const ux=c.units.filter(u=>u.hp>0), ex=G.E.filter(e=>e.kz&&!e.wo&&e.st!=='dead'); return 'ux '+(ux.length?Math.round(ux.reduce((a,u)=>a+u.x,0)/ux.length):0)+' ex '+(ex.length?Math.round(ex.reduce((a,u)=>a+u.x,0)/ex.length):0)+' uhp '+ux.reduce((a,u)=>a+u.hp,0).toFixed(0)+' ehp '+ex.reduce((a,u)=>a+u.hp,0).toFixed(0)+' my '+c.units.filter(u=>u.hp>0).length+'+'+JSON.stringify(c.tk.pool)+' en '+G.E.filter(e=>e.kz&&!e.wo&&e.st!=='dead').length+'+'+((c.foeQ||[]).length+(c.spawnQ||[]).length)+' H'+(G.H.hp|0)+' gens '+c.tk.gens.map(q=>q.n+(q.downT?'↓':'')).join(',');});
for(let i=0;i<5;i++){ await p.waitForTimeout(8000); console.log(await cnt()); }
console.log('ERR',ERR.slice(0,3)); await b.close();})();
