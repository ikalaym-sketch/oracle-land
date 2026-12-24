/* 天下爭霸 不變量長局檢查：每個勢力輪流當玩家方（玩家席也交給電腦 AI），跑 N 回合，每回合核對：
   工程唯一／無負工期、城主在任所且屬本勢力、武將所在地屬本勢力（出征、被俘除外）、資源與兵數無 NaN／負數、存讀檔前後一致、待決戰鬥用快進結算。
   用法：node tools/check_tk_inv.js [回合數=120] [勢力數=22]；有問題列出並回傳 1 */
const boot=require('./_boot');(async()=>{const {b,p,ERR}=await boot(process.env.PG || 'index.html');
const TURNS=+(process.argv[2]||120), NF=+(process.argv[3]||22);
await p.evaluate(()=>G.TK.enter()); await p.waitForFunction(()=>G.mode==='tenka'&&G.TK.D&&G.TK.ZONE&&G.TK.ZONE.ready(),null,{timeout:90000});
const R=await p.evaluate(async({TURNS,NF})=>{const TK=G.TK,D=TK.D,out=[],stat=[];const facs=D.F.map(f=>f.id).slice(0,NF);
 const badAdd=(k,m)=>{if(out.filter(x=>x.startsWith(k)).length<6) out.push(k+' '+m);};
 for(const fid of facs){ TK.newGame(fid,1000+facs.indexOf(fid)); let S=TK.S; let err=0; TK._aiDbg={};
  for(let t=0;t<TURNS;t++){ try{ /* 玩家席交給 AI */ if(TK.aiWar) TK.aiWar(S.pf); if(TK.aiHero) TK.aiHero(S.pf); if(TK.aiTech) TK.aiTech(S.pf); TK.aiStep(S.pf); if(t%7===3&&TK.moveHero){ const hs=TK.heroesOf(S.pf).filter(n=>!S.H[n].busy&&!S.H[n].arm&&!S.H[n].mv&&!S.H[n].learn), st=TK.sitesOf(S.pf); if(hs.length&&st.length>1){ const r=TK.moveHero(S.pf,hs[hs.length-1],st[(t*7)%st.length]); if(r===true) TK._aiDbg.mv=(TK._aiDbg.mv||0)+1; } }   /* 調任 */
     const t9=S.t; let g2=0; do{ TK.endTurn(); let g=0; while(S.pend&&S.pend.length&&g++<20){ const q=S.pend[0]; try{ TK.resolve(q); }catch(e){ S.pend.shift(); badAdd('[待決]',fid+' t'+S.t+' '+e.message+' '+String(e.stack||'').split('\n')[1]); } if(S.pend[0]===q) S.pend.shift(); } }while(S.t===t9&&S.F[S.pf].alive&&g2++<40);
     if(!S.F[S.pf].alive) break;
   }catch(e){ if(err++<2) badAdd('[例外]',fid+' t'+S.t+' '+String(e.message).slice(0,120)+' @ '+String(e.stack||'').split('\n').slice(1,4).map(x=>x.trim().replace(/https?:\/\/[^/]+\//,'')).join(' < ')); }
   /* 不變量 */
   for(const id in S.X){ const x=S.X[id]; const L=x.qs||[]; const keys=new Set(); for(const q of L){ const k=q.k+':'+(q.k==='b'?(q.to===1?'n'+q.t:'u'+q.i):q.k==='lm'?q.z:'')+':'+(q.to||''); if(keys.has(k)) badAdd('[工程重複]',fid+' t'+S.t+' '+id+' '+k); keys.add(k); if(q.left!==undefined&&q.left<0) badAdd('[負工期]',fid+' t'+S.t+' '+id+' '+q.k+' '+q.left); }
     if(x.city&&L.some(q=>q.k==='city')) badAdd('[已是城仍有升城]',fid+' '+id);
     if(x.lord){ const h=S.H[x.lord]; if(!h||h.f!==x.o||h.cap||h.dead) badAdd('[城主不屬本勢力]',fid+' t'+S.t+' '+id+' '+x.lord); else if(h.at!==id&&!h.arm&&!h.mv) badAdd('[城主不在任所]',fid+' t'+S.t+' '+id+' '+x.lord+'@'+h.at+' busy'+h.busy+' learn'+!!h.learn+' tr'+(h.tro||'')); }
     for(const k in x.tr||{}) if(!(x.tr[k]>=0)) badAdd('[兵數異常]',fid+' '+id+' '+k+'='+x.tr[k]); }
   for(const A of S.A){ if(!A.H.length&&!TK.teams(A.tr)) badAdd('[空部隊]',fid+' t'+S.t+' '+A.f+' '+A.mode+' '+A.id); if(!(A.pos>=0)||!isFinite(A.pos)) badAdd('[部隊位置]',fid+' t'+S.t+' '+A.id+' pos='+A.pos); if(A.t>400) badAdd('[部隊走不到]',fid+' t'+S.t+' '+A.f+' '+A.mode+' '+A.from+'>'+A.tgt+' 走了'+A.t+'天'); }
   for(const n in S.H){ const h=S.H[n]; if(h.arm&&h.arm!=='exp'&&!S.A.some(a=>a.id===h.arm)) badAdd('[武將卡在出征]',fid+' t'+S.t+' '+n+' arm='+h.arm); if(h.bz!=null&&h.bz-TK.day()>200) badAdd('[武將忙太久]',fid+' t'+S.t+' '+n+' '+(h.bz-TK.day())); }
   for(const n in S.H){ const h=S.H[n]; if(h.f&&!h.cap&&!h.arm&&!h.dead&&!h.mv){ const x=S.X[h.at]; if(!x||x.o!==h.f) badAdd('[武將在他國]',fid+' t'+S.t+' '+n+'('+h.f+')@'+h.at+'('+(x&&x.o)+')'); } }
   for(const f in S.F){ const F=S.F[f]; if(!F.alive) continue; for(const r in F.res) if(!(F.res[r]>=0)||!isFinite(F.res[r])) badAdd('[資源異常]',fid+' t'+S.t+' '+f+' '+r+'='+F.res[r]); }
   if(t%40===39){ const cz=o=>JSON.stringify(o,(k,v)=>k==='q'||k==='ar'||k==='tvv'||k==='hv'||(k==='t'&&typeof v==='string')?undefined:v); const a=cz(S); TK.save('_inv'); TK.restore('_inv'); S=TK.S; const b2=cz(S); if(a!==b2){ let i=0; while(i<a.length&&a[i]===b2[i]) i++; badAdd('[存讀檔不一致]',fid+' t'+S.t+' 前 '+a.slice(Math.max(0,i-80),i+60)+' ／後 '+b2.slice(Math.max(0,i-10),i+60)); } }
  }
  const s=TK.S, mine=Object.keys(s.X).filter(id=>s.X[id].o===s.pf), cities=mine.filter(id=>s.X[id].city), noLord=Object.keys(s.X).filter(id=>s.X[id].city&&s.X[id].o&&!s.X[id].lord).length, allC=Object.keys(s.X).filter(id=>s.X[id].city&&s.X[id].o).length;
  stat.push(fid+' t'+s.t+' 存活'+(s.F[s.pf].alive?'○':'×')+' 據點'+mine.length+' 城'+cities.length+' 全圖無城主'+noLord+'/'+allC+' 閒置'+(s.F[s.pf].idle||0)+' AI:'+JSON.stringify(Object.fromEntries(Object.entries(TK._aiDbg||{}).filter(([k])=>k!=='r'))));
 }
 return {out,stat};},{TURNS,NF});
for(const s of R.stat) console.log(s);
if(ERR.length) console.log('ERR',ERR.slice(0,5));
if(R.out.length){ console.log('問題 '+R.out.length+' 項'); for(const x of R.out) console.log('- '+x); await b.close(); process.exit(1); }
console.log('TK INV OK'); await b.close();})();
