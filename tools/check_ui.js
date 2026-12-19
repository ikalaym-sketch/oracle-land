// 天下爭霸 UI 巡檢：逐一打開主要畫面截圖（/tmp/ui/*.png＋總覽 sheet_*.png），並自動檢查：
//  1. 點擊區超出畫面  2. 按鈕寬度超過 180  3. 兩個按鈕點擊區重疊（面積 > 30%）  4. pageerror
// 用法：node tools/check_ui.js   （看總覽圖是必要步驟：自動檢查抓不到文字重疊、字太小、圖被切）
const boot = require('./_boot'), fs = require('fs');
(async () => { const { b, p, ERR } = await boot(); fs.mkdirSync('/tmp/ui', { recursive: true });
  await p.evaluate(() => G.TK.enter()); await p.waitForFunction(() => G.mode === 'tenka' && G.TK.D, null, { timeout: 60000 });
  await p.evaluate(() => { const TK = G.TK; TK.newGame(TK.D.F[0].id, 7); TK.UI.open('world'); });
  await p.waitForFunction(() => G.TK.CL && G.TK.CL.ready && G.TK.CL.ready(), null, { timeout: 30000 }).catch(() => {});
  const cap = 'const TK=G.TK,S=TK.S,id=S.F[S.pf].capId,g=TK.neighbors(S.pf)[0],e=TK.heroesOf(S.pf)[1];';
  const L = [['world', 'TK.UI.V.pnl=null'], ['list', "TK.UI.V.pnl={k:'list'}"], ['heroes', "TK.UI.V.pnl={k:'heroes'}"], ['heroes_wild', "TK.UI.V.pnl={k:'heroes',tab:'wild'}"], ['mil', "TK.UI.V.pnl={k:'mil'}"],
    ['tech', "TK.UI.V.pnl={k:'tech',br:'nai'}"], ['dipl', "TK.UI.V.pnl={k:'dipl'}"], ['dact_gift', "TK.UI.V.pnl={k:'dact',g,a:'gift',back:null}"], ['dact_ally', "TK.UI.V.pnl={k:'dact',g,a:'ally',back:null}"], ['trade', "TK.UI.V.pnl={k:'trade',tab:'mk'}"],
    ['intel_fac', "TK.UI.V.pnl={k:'intel',tab:'fac'}"], ['intel_mine', "TK.UI.V.pnl={k:'intel',tab:'mine'}"], ['city', "TK.UI.V.pnl={k:'city',id}"], ['city_d', "TK.UI.V.pnl={k:'city',id,tab:'d'}"], ['city_l', "TK.UI.V.pnl={k:'city',id,tab:'l'}"],
    ['city_fac', "TK.UI.V.pnl={k:'city',id,tab:'fac'}"], ['city_inc', "TK.UI.V.pnl={k:'city',id,tab:'inc'}"], ['city_log', "TK.UI.V.pnl={k:'city',id,tab:'log'}"], ['city_build', "TK.UI.V.pnl={k:'city',id,mode:'build',bt:TK.CG.best(id,'ichi'),pick:'ichi'}"],
    ['talk2', "TK.UI.V.pnl={k:'talk',id,i:1,seq:[{s:'R',t:'x'}],L:{n:'蒼真',bu:'soma'},R:{n:'小雪',bu:'yuki'},opts:[{t:'就照你說的辦',main:1,f:()=>{}},{t:'再說吧',f:()=>{}}]}"],
    ['talk6', "TK.UI.V.pnl={k:'talk',id,i:1,seq:[{s:'R',t:'x'}],L:{n:'蒼真',bu:'soma'},R:{n:'小雪',bu:'yuki'},ask:'要派誰去？',opts:[1,2,3,4,5,6].map(i=>({t:'選項'+i,sub:'有把握',f:()=>{}}))}"],
    ['nego', "TK.NEGO.open('dip',{g,act:'truce',env:e})"], ['hire', "const w=Object.keys(S.H).find(n=>!S.H[n].f&&!S.H[n].dead&&!S.H[n].cap);TK.NEGO.open('hire',{t:w,env:e})"],
    ['scene', "TK.CL.scene({f:S.pf,L:TK.D.FB[S.pf].lead,R:'小雪',k:'rew_hi'})"], ['ending', "S.end={k:'50y',rank:2,t:S.t};TK.UI.V.pnl={k:'ending'}"]];
  const bad = [];
  for (const [n, js] of L) { try { await p.evaluate(cap + js); await p.waitForTimeout(1300); await p.screenshot({ path: '/tmp/ui/' + n + '.png' });
      const r = await p.evaluate(() => { const B = (G.TK.UI._hits && G.TK.UI._hits()) || [], W = G.LW, H = G.LH, out = [], R = B.filter(q => q.w < W * 0.9 || q.h < H * 0.9);
        for (const q of R) { if (q.x < -2 || q.y < -2 || q.x + q.w > W + 2 || q.y + q.h > H + 2) out.push('超出畫面 ' + (q.t || '') + ' ' + [q.x, q.y, q.w, q.h].map(Math.round)); if (q.b && q.w > 181) out.push('按鈕過寬 ' + q.t + ' ' + Math.round(q.w)); }
        for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) { const a = R[i], c = R[j], ix = Math.max(0, Math.min(a.x + a.w, c.x + c.w) - Math.max(a.x, c.x)), iy = Math.max(0, Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y)), ar = Math.min(a.w * a.h, c.w * c.h);
          if (ar > 50 && ix * iy > ar * 0.3 && a.t !== c.t && !/pane|tap$|talkAdv|scroll/.test((a.t || '') + (c.t || ''))) out.push('點擊區重疊 ' + (a.t || '?') + ' × ' + (c.t || '?')); }
        out.unshift('#' + B.length); return out.slice(0, 6); });
      if (r.length > 1 || r[0] === '#0') bad.push(n + '：' + r.join('；')); } catch (e) { bad.push(n + '：測試中斷 ' + String(e).slice(0, 120)); } }
  console.log(bad.length ? 'UI 警告\n- ' + bad.join('\n- ') : 'UI 自動檢查無警告'); console.log(ERR.length ? 'pageerror\n' + ERR.slice(0, 6).join('\n') : 'noerr');
  await b.close();
  const { execSync } = require('child_process'); try { execSync(`python3 -c "
from PIL import Image,ImageDraw
import glob
fs=sorted(f for f in glob.glob('/tmp/ui/*.png') if not f.split('/')[-1].startswith('sheet_'))
for k in range(0,len(fs),6):
  ims=[Image.open(f).convert('RGB') for f in fs[k:k+6]];w,h=ims[0].size;S=Image.new('RGB',(w*2,h*3));d=ImageDraw.Draw(S)
  for i,im in enumerate(ims):S.paste(im,((i%2)*w,(i//2)*h));d.text(((i%2)*w+6,(i//2)*h+h-14),fs[k+i].split('/')[-1],fill=(255,40,40))
  S.save('/tmp/ui/sheet_%d.png'%(k//6))"`); console.log('總覽：/tmp/ui/sheet_*.png（要逐張看）'); } catch (e) { console.log('總覽圖失敗', String(e).slice(0, 80)); } })();
