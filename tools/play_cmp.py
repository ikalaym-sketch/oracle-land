"""整份任務重演的逐句比對：底稿 tools/play_base.json.gz ↔ 這次的結果（$PLAYDIR，預設 /tmp/oracle_play）
用法：python3 tools/play_cmp.py [批次開頭]      比對並列出差異（原本在現在不在、人數變了、圖變了、同一人站兩個、被收走的人）
      python3 tools/play_cmp.py --save         差異都確認過了 → 這次的結果存成新底稿，並記下人物規則檔的指紋（rel.sh 發佈前會核對）
      python3 tools/play_cmp.py --need         人物規則檔跟上次重演時不一樣就回傳 1"""
import json,glob,os,re,sys,collections
import gzip,hashlib
T=os.path.dirname(os.path.abspath(__file__)); D=os.environ.get('PLAYDIR','/tmp/oracle_play'); BF=T+'/play_base.json.gz'
CORE=['20_npc','20_npcdata','53_quest','59_stage','61_qwave','67_cast','87_story2','356_qstage']   # 決定「誰站在哪裡、誰收走誰」的檔
def sig():
    import re as r; h=hashlib.md5()
    for c in CORE: h.update(r.sub(r'^/\*.*?\*/','',open(T+'/../js/'+c+'.js',encoding='utf8').read(),count=1,flags=r.S).encode())   # 檔頭的版本說明不算
    return h.hexdigest()
base=json.load(gzip.open(BF,'rt',encoding='utf8')) if os.path.exists(BF) else {'sig':'','b':{}}
arg=sys.argv[1] if len(sys.argv)>1 else ''
if arg=='--need': sys.exit(0 if base['sig']==sig() else 1)
def slim(R): return {'LN':{k:v[:3]+[v[4] if len(v)>4 else v[0]] for k,v in R['LN'].items()},'gone':sorted(map(str,R.get('gone') or [])),'stuck':[s[:3] for s in R['stuck']]}
if arg=='--save':
    b={}
    for f in glob.glob(D+'/*.json'):
        n=os.path.basename(f)[:-5]
        if n.endswith('.save'): continue
        if not os.path.exists(D+'/'+n+'.ok'): sys.exit('還沒演完：'+n)
        b[n]=slim(json.load(open(f))['R'])
    base['b'].update(b); base['sig']=sig(); json.dump(base,gzip.open(BF,'wt',encoding='utf8'),ensure_ascii=False,separators=(',',':')); print('底稿已更新：',len(b),'批',sum(len(x['LN']) for x in base['b'].values()),'句'); sys.exit()
A={};B={};GA=set();GB=set();done=[];stA=[];stB=[];err=[]
for f in sorted(glob.glob(D+'/[0-9]*.json')):
    if '.save.' in f: continue
    n=os.path.basename(f)
    if n[:-5] not in base['b'] or (arg and not n.startswith(arg)): continue
    x=base['b'][n[:-5]]; y=json.load(open(f))['R']; done.append(n[:-5]+('' if os.path.exists(f[:-5]+'.ok') else '…'))
    A.update(x['LN']); B.update(y['LN'])
    GA|={str(g) for g in x.get('gone') or []}; GB|={str(g) for g in y.get('gone') or []}
    stA+=[str(s[:3]) for s in x['stuck']]; stB+=[str(s[:3]) for s in y['stuck']]; err+=[(n,e) for e in y['err'][:4]]
print('批',' '.join(done)); print('句 底稿',len(A),'新',len(B),'錯',len(err))
K=[k for k in A if k in B]
NF={'npc:matsu':'n_matsu','npc:kota':'n_kota','npc:smith':'n_smith','npc:gen':'n_gen','npc:okan':'n_p_okan','npc:xue':'n_xue'}
def F(v): return '/'.join(sorted({NF.get(x.split(':')[0]+(':'+x.split(':')[1] if x.startswith('npc:') else ''),x.split(':')[0]) for x in v.split('/')}))   # 同一個人的新舊兩張圖、頭目圖的動作名都算同一張
def key(k): q=k.split('|'); return q[0]+' '+q[1]+' '+q[2]
def grp(t,L):
    g=collections.OrderedDict()
    for k,v in L: g.setdefault((key(k),v),[]).append(k.split('|',3)[3])
    print('\n##',t,len(L),'句 /',len(g),'處')
    for (k,v),l in g.items(): print(' ',k,v,len(l),'句',l[0][:14])
grp('原本在、現在不在',[(k,A[k][1]) for k in K if A[k][0]>0 and B[k][0]==0])
grp('原本不在、現在在',[(k,B[k][1]) for k in K if A[k][0]==0 and B[k][0]>0])
grp('人數變了',[(k,f'{A[k][0]}→{B[k][0]} {A[k][1]}→{B[k][1]}') for k in K if A[k][0]>0 and B[k][0]>0 and A[k][0]!=B[k][0]])
grp('圖變了',[(k,A[k][1]+'→'+B[k][1]) for k in K if A[k][0]>0 and B[k][0]==A[k][0] and F(A[k][1])!=F(B[k][1])])
grp('兩個以上（新）',[(k,B[k][1]) for k in B if B[k][0]>1])
grp('只有新版有的句子，且不在',[(k,B[k][1][:60]) for k in B if k not in A and B[k][0]==0])
m=[k for k in A if k not in B]; print('\n底稿有、新版沒演到',len(m),'句：',' '.join(sorted({k.split('|')[0] for k in m}))[:700])
print('\n新版還會被收掉的人：'); [print('  ',g[:150]) for g in sorted(GB)[:60]]
print('\n卡住 只有新版',[s for s in stB if s not in stA][:30]); print('錯',err[:8])
