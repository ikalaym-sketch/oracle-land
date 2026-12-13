import numpy as np, math, json, sys
from PIL import Image
from scipy.ndimage import median_filter, uniform_filter1d, map_coordinates
N=256; OUT='/home/claude/oracle-land/a/p/'
P=json.load(open('/tmp/ktp/prev.json'))
fit=json.load(open('/tmp/ktp/ndd.json')); NDS={}
for id,F in fit.items():
    im=np.asarray(Image.open(f'/tmp/slash/katana/InkSet/PNG/KT_{id}.png').convert('RGBA'))[:,:,3]/255.; h,w=im.shape; d=P[id]; k=d['widthH']/w; sy=d['scaleY']
    cx,up,sq=F[0],F[1],F[2]; Wd=F[6]/1.7; rout=F[3]-0.35*Wd; a0,a1=F[4],F[5]; cys=-up
    rr=np.linspace(0,rout*1.3,500); ro=np.zeros(N); ri=np.zeros(N); has=np.zeros(N)
    for i in range(N):
        a=a0+(a1-a0)*(i+0.5)/N; X=cx+math.cos(a)*rr; Y=cys+math.sin(a)*rr*sq
        px=(X-d['xH'])/k+w/2; py=(Y+d['upH'])/(k*sy)+h/2
        v=map_coordinates(im,[py,px],order=1,mode='constant'); sel=np.where(v>0.45)[0]
        if len(sel)<2: continue
        runs=np.split(sel,np.where(np.diff(sel)>3)[0]+1); r=max(runs,key=lambda q: v[q].sum())
        ro[i]=rr[r[-1]]; ri[i]=rr[r[0]]; has[i]=1
    kk=np.where(has>0)[0]
    if len(kk)<8: continue
    g=np.arange(N); gap=np.array([np.min(np.abs(kk-j)) for j in g]); fill=(has==0)&(gap<=6)&(g>kk.min())&(g<kk.max())
    ro=np.where(has>0,ro,np.interp(g,kk,ro[kk])); ri=np.where(has>0,ri,np.interp(g,kk,ri[kk])); has=np.where(fill,1,has)
    ro=uniform_filter1d(median_filter(ro,9,mode='nearest'),7,mode='nearest'); ri=uniform_filter1d(median_filter(ri,9,mode='nearest'),7,mode='nearest')
    Rr=np.percentile(ro[has>0],98); Wr=np.percentile((Rr-ri)[has>0],98)
    eo=np.clip((Rr-ro)/Wr,0,1); ei=np.clip((Rr-ri)/Wr,0,1); ei=np.minimum(1,np.maximum(ei,eo+0.12))
    img=np.zeros((2,N,4),np.uint8); img[:,:,0]=eo*255; img[:,:,1]=ei*255; img[:,:,3]=np.where(has>0,255,0)
    Image.fromarray(img,'RGBA').save(f'/tmp/ktp/pr_{id}.png'); NDS[id]=[cx,up,sq,0.0,a0,a1,float(Rr),float(Wr),1]
json.dump(NDS,open('/tmp/ktp/nds_r.json','w')); print(len(NDS))
