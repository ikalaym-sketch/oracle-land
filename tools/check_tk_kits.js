/* 天下爭霸合戰：230 位武將逐一檢查——本體圖集、招式動作、招式特效、普攻段數；夥伴檢查本傳招式；有問題列出並回傳 1 */
const boot=require('./_boot');(async()=>{const {b,p,ERR}=await boot(process.env.PG || 'index.html');
await p.evaluate(()=>G.TK.enter()); await p.waitForFunction(()=>G.mode==='tenka'&&G.TK.D&&G.TK.KZ&&G.TK.KZ.kitOf,null,{timeout:90000});
const r=await p.evaluate(async()=>{const TK=G.TK,D=TK.D,K=TK.KZ,A=G.ANIM,bad=[],info={n:0,cmb3:0,cmb1:0};
 const W=(pr,ms)=>Promise.race([Promise.resolve(pr),new Promise((_,j)=>setTimeout(()=>j(new Error('timeout')),ms))]);
 for(const n in D.HB){const at=D.HB[n].at||''; if(!at||at==='hero')continue; info.n++;
  const T=(D.SKL||{})[n]; if(!T){bad.push(n+'：招式表沒有這位');continue;}
  try{ if(/^b_/.test(at)){ try{await W(G.BOSS.load(at.slice(2)),15000);}catch(e){await W(A.load(at),15000);} } else if(/^[np]_/.test(at)) await W(A.load(at),15000); else await W(K.fxLoad('e:'+at),15000);}catch(e){bad.push(n+'：本體圖集載不到 '+at);continue;}
  for(const sp of T.s.map(r=>r[4]).concat(T.ux?[T.ux]:[])){ if(!sp)continue; const src=sp.slice(0,sp.indexOf('|')); try{await W(K.fxLoad(src),15000);}catch(e){bad.push(n+'：特效圖集載不到 '+src);continue;} if(!K.fxRec(sp)) bad.push(n+'：特效不存在 '+sp); }
  if(/^b_/.test(at)) continue;   /* 頭目類用本傳頭目招式 */
  if(/^p_/.test(at)){ const m=/^p_(\w+?)_\d+$/.exec(at), kt=m&&G.PKIT&&G.PKIT[m[1]]; if(!kt||!kt.ordinary) bad.push(n+'：夥伴本傳招式缺'); continue; }
  const q={n,kind:'ally'}; const kit=K.kitOf(q); if(!kit||q._kitF){bad.push(n+'：招式還沒就緒（圖集沒有動作）');continue;}
  const u=A.get(at)||(G.enemyUnit&&G.enemyUnit(at));
  const sk4=kit.sk.filter(x=>x.s!=='ult'); if(sk4.length<4) bad.push(n+'：招式不到 4 招');
  for(const x of kit.sk){ if(x.ai==='ysk')continue; if(!x.fx) bad.push(n+'：「'+x.n+'」沒有特效'); else if(!K.fxRec(x.fx)) bad.push(n+'：「'+x.n+'」特效載不到 '+x.fx); if(kit.kitK) continue; if(x.clip&&!(u.act[x.clip])) bad.push(n+'：「'+x.n+'」動作不存在 '+x.clip); if(!x.clip) bad.push(n+'：「'+x.n+'」沒有可用動作'); }
  if(['斬擊','飛擊','療傷','號令','法球','結界'].some(z=>sk4.some(x=>x.n===z&&!T.s.some(r=>r[2]===z)))) bad.push(n+'：用到通用招');
  const cm=(kit.cmb||[]).length; if(cm>=3)info.cmb3++; else if(cm<=1)info.cmb1++; if(!cm && !(u.act.attack||u.act.atk||u.act.attack_1)) bad.push(n+'：沒有普攻動作（動作：'+Object.keys(u.act).join(',')+'）'); }
 return {bad,info};});
console.log('武將',r.info.n,'普攻 3 段動作',r.info.cmb3,'單一動作（快慢變化）',r.info.cmb1);
if(ERR.length) console.log('ERR',ERR.slice(0,5));
if(r.bad.length){ console.log('問題 '+r.bad.length+' 項'); for(const x of r.bad) console.log('- '+x); await b.close(); process.exit(1); }
console.log('TK KITS OK'); await b.close();})();
