# 叉形／多股突刺：上緣股＋下緣股分開追，兩端收尖
import numpy as np, json, os
from PIL import Image
from scipy.ndimage import median_filter, uniform_filter1d
N=256
def sm(x,a=9,b=9): return uniform_filter1d(median_filter(x,a,mode='nearest'),b,mode='nearest')
fit=json.load(open('/tmp/yrp/ndd.json')); OUT={}
IDS=os.environ.get('IDS','N02,N03,N04,N07,N09,M04,P05').split(',')
def taper(has):
    k=np.where(has>0)[0]; g=np.arange(N); L=max(1,k.max()-k.min()); u=np.clip((g-k.min())/L,0,1)
    w=np.minimum(np.clip(u/0.14,0,1),np.clip((1-u)/0.10,0,1)); return w*w*(3-2*w)
def fill(v,has):
    k=np.where(has>0)[0]; g=np.arange(N); return np.where(has>0,v,np.interp(g,k,v[k]))
for id in IDS:
    A=np.asarray(Image.open(f'/tmp/yrp/sx_ndd_{id}.png'))[:,:,3]/255.; TH,TW=A.shape
    vb=((np.arange(TH)+0.5)/TH)*1.7-0.35
    T=np.full((2,N),np.nan); B=np.full((2,N),np.nan); C=np.full((2,N),np.nan); n3=0
    for i in range(N):
        s=(i+0.5)/N; x=min(TW-1,max(0,int((1-s)*TW)))
        col=A[:,max(0,x-2):x+3].mean(1); idx=np.where(col>float(os.environ.get('THR','0.4')))[0]
        if len(idx)<2: continue
        runs=[r for r in np.split(idx,np.where(np.diff(idx)>2)[0]+1) if len(r)>=2]
        if not runs: continue
        t,b=runs[0],runs[-1]; T[:,i]=[vb[t[0]],vb[t[-1]]]; B[:,i]=[vb[b[0]],vb[b[-1]]]
        if len(runs)>=3 or len(runs)==1: c=runs[len(runs)//2]; C[:,i]=[vb[c[0]],vb[c[-1]]]; n3+=len(runs)>=3
    has=(~np.isnan(T[0])).astype(float)
    # 洞補齊（<=6）並只留最長連續段
    k=np.where(has>0)[0]; seg=np.split(k,np.where(np.diff(k)>int(os.environ.get('GAP','6')))[0]+1); sg=max(seg,key=len); has=np.zeros(N); has[sg[0]:sg[-1]+1]=1
    lo=np.nanpercentile(np.r_[T[0][has>0],B[0][has>0]],1); hi=np.nanpercentile(np.r_[T[1][has>0],B[1][has>0]],99)
    w=taper(has); res=[]
    SS=((T,id),(B,id+'b'))+(((C,id+'c'),) if n3>25 else ())
    for S,nm in SS:
        eo=fill(np.nan_to_num(S[0],nan=0),has*(~np.isnan(S[0]))); ei=fill(np.nan_to_num(S[1],nan=0),has*(~np.isnan(S[1])))
        eo=sm(eo);ei=sm(ei); E=(eo-lo)/(hi-lo); I=(ei-lo)/(hi-lo); m=uniform_filter1d(uniform_filter1d((E+I)/2,25,mode='nearest'),15,mode='nearest'); th=uniform_filter1d(np.maximum(I-E,0.07),21,mode='nearest')*np.maximum(w,0.04)
        E=np.clip(m-th/2,0,1); I=np.clip(m+th/2,0,1)
        img=np.zeros((2,N,4),np.uint8); img[:,:,0]=E*255; img[:,:,1]=I*255; img[:,:,3]=np.where(has>0,255,0)
        Image.fromarray(img,'RGBA').save(f'/tmp/yrp/p5_{nm}.png'); res.append(nm)
    F=fit[id]; Wd=F[6]/1.7; rout=F[3]-0.35*Wd
    OUT[id]=OUT[id+'b']=OUT[id+'c']=[F[0],F[1],F[2],F[10],F[4],F[5],rout-lo*Wd,(hi-lo)*Wd]
    print(id,'len',int(has.sum()),'3runs',n3)
json.dump(OUT,open('/tmp/yrp/nds_5.json','w'))
