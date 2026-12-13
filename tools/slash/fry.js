const boot=require('/tmp/_boot2.js');
const EL=process.argv[2]||'thunder', LIST=(process.argv[3]||'atk').split(','), LV=+(process.argv[4]||5), NF=+(process.argv[5]||16), DT=+(process.argv[6]||3);
(async()=>{const {b,p,ERR}=await boot('test.html'); const MAPJS=require('fs').readFileSync('/tmp/ndmap3.js','utf8');
 await p.evaluate((ed)=>{window.__EDX=ed;G.DLG.choice=null;G.DLG.finish();G.SC.trans={t:0,to:'hub_mountain',at:[600,600]};},+(process.env.EDX||110));
 await p.waitForTimeout(5000);
 await p.evaluate(w=>G.WPN.equip(w),process.env.WPN||'katana'); await p.waitForFunction(w=>G.WPN.curId()===w&&!G.WPN.loading,process.env.WPN||'katana',{timeout:60000});
 await p.evaluate(([el,lv])=>{if(G.DLG.active())G.DLG.finish();G.SLTUNE.force=el==='none'?null:el;G.WPN.mvLv=()=>lv;const H=G.H;H.x=560;H.y=600;setInterval(()=>{H.hp=H.hpMax;},100);G.PARTY.setSlot(0,null);G.PARTY.setSlot(1,null);G.E.length=0;
   for(let k=0;k<2;k++){const e=G.spawnOni(H.x+(window.__EDX||110)+k*60,H.y+(k?20:-8),0,20);if(e){e.hp=e.hpMax=1e7;e.delay=0;e.train=1;e.x0=e.x;e.y0=e.y;}} H.face=1;
   window.__spr=[];const k0=G.SLASHFX.ktSpr;G.SLASHFX.ktSpr=function(id){window.__spr.push(id+'@'+G.H.t);return k0.apply(this,arguments);};
   window.__st0=G.step;G.step=function(){};G.KF.noRT=1;if(window.__KB){G.KTMESH=false;G.YRMESH=false;}
   window.__cl=[];const W=(o,n,tag,f)=>{if(!o||typeof o[n]!=='function')return;const f0=o[n];o[n]=function(){if(G.H.act)window.__cl.push(tag+'@'+G.H.t+(f?':'+f(arguments):''));return f0.apply(this,arguments);};};
   const SF=G.SLASHFX;W(G.KF,'smear','smear',a=>[a[0].a0,a[0].a1,a[0].r].map(v=>(+v).toFixed?(+v).toFixed(2):v).join('/'));W(SF,'free','free',a=>[a[0].a0,a[0].a1,a[0].r].map(v=>(+v).toFixed?(+v).toFixed(2):v).join('/'));W(SF,'fxSpr','fxSpr',a=>a[0]);W(SF,'stab','stab',a=>a[0]);W(SF,'RS','RS',a=>a[0]);W(G,'spawnFx','spawnFx',a=>a[0]);W(G.VX,'ribbon','ribbon',a=>a[0].life);
   if(G.NDFX)for(const k of Object.keys(G.NDFX))W(G.NDFX,k,'ND.'+k);if(G.GRFX)for(const k of Object.keys(G.GRFX))W(G.GRFX,k,'GR.'+k);W(G.WFX,'arc','warc');W(G.KF,'stab','kstab');W(G.KF,'qi','qi');
   },[EL,LV]);
 if(process.env.OLD){await p.evaluate(()=>{G.KTSLASH=false;});} if(process.env.KB){await p.evaluate(()=>{G.KTMESH=false;G.YRMESH=false;});} if(process.env.YLOG){await p.evaluate(require('fs').readFileSync('/tmp/ylog.js','utf8'));await p.evaluate(()=>window.__YLOG());} if(process.env.BRMAP){await p.evaluate(require('fs').readFileSync('/tmp/brmap.js','utf8'));await p.evaluate(()=>window.__BRMAP());}
 if(0){await p.evaluate(MAPJS);await p.evaluate(()=>{window.__NDMAP3();window.__MAP=1;});}
 const adv=n=>p.evaluate(n=>{for(let i=0;i<n;i++){G.t++;window.__st0();}},n);
 await adv(60);
 for(const id of LIST){
   await p.evaluate(()=>{const H=G.H;H.x=560;H.y=600;H.act=null;H.st='idle';H.face=1;for(const e of G.E){e.x=e.x0;e.y=e.y0;}window.__spr=[];window.__cl=[];});
   await p.evaluate(id=>{window.__cur=id;window.__mk=0;let s=12345;Math.random=()=>((s=(s*1103515245+12345)%2147483648)/2147483648);for(const k in (window.__ndC||{}))delete window.__ndC[k];},id);
   await adv(30);
   const r=await p.evaluate(id=>{const H=G.H,[k,v]=id.split(':');
     if(k==='atk'){return G.heroStartAct(v||'normal_1','atk');}
     if(k==='br'){G.CMB2.startBranch(G.CMB2[v][G.WPN.curId()]);return 1;}
     if(k==='hd'){G.MV2.play(v);return 1;}
     if(k==='mv'){const mv=G.WPN.cur().MV[v];const ok=G.heroStartAct(v,mv.k==='guard'?'guard':'skill',{chainK:0,seg:0});if(ok)G.SKB.start(H.act,mv,G.WPN.mvLv(mv));return ok;}
     if(k==='ul'){const W=G.WPN,d=G.RPG.d();d.wsk=d.wsk||{};const u=W.ult();d.wsk[W.key(u.id)]=10;d.qi=100;G.IN.ult=true;return u.id;}
     if(k==='sk'){const W=G.WPN,d=G.RPG.d();d.wsk=d.wsk||{};d.wsk[W.key(v)]=10;W.slots().A=v;for(const q in H.cd)H.cd[q]=0;G.IN.skA=true;return 1;}
   },id);
   for(let f=0;f<NF;f++){ await adv(DT); await p.waitForTimeout(50); await p.screenshot({path:`/tmp/fy/${process.env.KB?'B':'A'}${EL}_${id.replace(':','_')}_${String(f).padStart(2,'0')}.png`}); }
   console.log(id,r);console.log('   ',await p.evaluate(()=>window.__cl.filter(x=>!/^RS@/.test(x)||!/nd_|ep_/.test(x)).join(' ')));
   await adv(90);
 }
 console.log(ERR.slice(0,5));await b.close();})();
