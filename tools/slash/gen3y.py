import numpy as np, math, json
from PIL import Image
from scipy.ndimage import median_filter, uniform_filter1d, uniform_filter1d
N=256; OUT='/home/claude/oracle-land/a/p/'; NDS={}
def sm(x): return uniform_filter1d(median_filter(x,9,mode='nearest'),7,mode='nearest')
def save(id,eo,ei,has):
    k=np.where(has>0)[0]; g=np.arange(N); gap=np.array([np.min(np.abs(k-i)) for i in g]); fill=(has==0)&(gap<=6)&(g>k.min())&(g<k.max())
    eo=np.where(has>0,eo,np.interp(g,k,eo[k]));ei=np.where(has>0,ei,np.interp(g,k,ei[k]));has=np.where(fill,1,has)
    eo=sm(eo);ei=sm(ei); lo=np.percentile(eo[has>0],2); hi=np.percentile(ei[has>0],98)
    E=np.clip((eo-lo)/(hi-lo),0,1); I=np.clip((ei-lo)/(hi-lo),0,1); I=np.minimum(1,np.maximum(I,E+0.12))
    img=np.zeros((2,N,4),np.uint8); img[:,:,0]=E*255; img[:,:,1]=I*255; img[:,:,3]=np.where(has>0,255,0)
    Image.fromarray(img,'RGBA').save(f'/tmp/yrp/pn_{id}.png'); return lo,hi,has.mean()
fit=json.load(open('/tmp/yrp/ndd.json'))
import sys
fit=json.load(open('/tmp/yrp/ndd.json'))
for id in fit:
    A=np.asarray(Image.open(f'/tmp/yrp/sx_ndd_{id}.png'))[:,:,3]/255.; TH,TW=A.shape
    vb=((np.arange(TH)+0.5)/TH)*1.7-0.35
    eo=np.zeros(N);ei=np.zeros(N);has=np.zeros(N);eo2=np.zeros(N);ei2=np.zeros(N);has2=np.zeros(N)
    for i in range(N):
        s=(i+0.5)/N; x=min(TW-1,max(0,int((1-s)*TW)))
        col=A[:,max(0,x-2):x+3].mean(1); idx=np.where(col>0.45)[0]
        if len(idx)<3: continue
        runs=np.split(idx,np.where(np.diff(idx)>2)[0]+1); r=max(runs,key=len)
        if len(r)<3: continue
        eo[i]=vb[r[0]];ei[i]=vb[r[-1]];has[i]=1
        rs=sorted([q for q in runs if len(q)>=3 and q[0]!=r[0]],key=len)
        if rs: q=rs[-1]; eo2[i]=vb[q[0]];ei2[i]=vb[q[-1]];has2[i]=1
    lo,hi,cv=save(id,eo,ei,has); F=fit[id]; Wd=F[6]/1.7; rout=F[3]-0.35*Wd
    NDS[id]=[F[0],F[1],F[2],F[10],F[4],F[5],rout-lo*Wd,(hi-lo)*Wd]; print(id,'cover',round(cv,2),NDS[id])
    if has2.mean()>0.25:
        k2=np.where(has2>0)[0]; g=np.arange(N); e2=np.interp(g,k2,eo2[k2]); i2=np.interp(g,k2,ei2[k2]); gap=np.array([np.min(np.abs(k2-j)) for j in g]); h2=(gap<=4)&(g>=k2.min())&(g<=k2.max())
        e2=sm(e2); i2=sm(i2); E2=np.clip((e2-lo)/(hi-lo),0,1); I2=np.clip((i2-lo)/(hi-lo),0,1); I2=np.minimum(1,np.maximum(I2,E2+0.1))
        img=np.zeros((2,N,4),np.uint8); img[:,:,0]=E2*255; img[:,:,1]=I2*255; img[:,:,3]=np.where(h2,255,0)
        Image.fromarray(img,'RGBA').save(f'/tmp/yrp/pn_{id}b.png'); NDS[id+'b']=NDS[id]; print(id+'b','strand2',round(has2.mean(),2))
json.dump(NDS,open('/tmp/yrp/nds_n.json','w'))
