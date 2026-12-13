import numpy as np, math, json
from PIL import Image
from scipy.ndimage import median_filter, uniform_filter1d, map_coordinates
import sys
N=256
for id in sys.argv[1].split(','):
 pass
id=sys.argv[1]; PART=id in ('A01',); OUT='/home/claude/oracle-land/a/p/'
P=json.load(open('/tmp/ktp/prev.json'))
im=np.asarray(Image.open(f'/tmp/slash/katana/InkSet/PNG/KT_{id}.png').convert('RGBA'))[:,:,3]/255.; H,W=im.shape; sy=P[id]['scaleY']
def samp(X,Y): return map_coordinates(im,[Y/sy,X],order=1,mode='constant')
ys,xs=np.nonzero(im>0.4); w=im[ys,xs]; X=xs.astype(float); Y=ys*sy
cx=np.average(X,weights=w);cy=np.average(Y,weights=w)
# 中線：每個方向沿射線取 alpha 加權平均半徑
mid=[]
for ph in np.linspace(-math.pi,math.pi,360,endpoint=False):
    r=np.linspace(0,max(W,H*sy),800); v=samp(cx+np.cos(ph)*r,cy+np.sin(ph)*r); v[v<0.4]=0
    if v.sum()<1: continue
    rm=np.sum(r*v)/v.sum(); mid.append((cx+np.cos(ph)*rm,cy+np.sin(ph)*rm,v.sum()))
mid=np.array(mid); Xm,Ym,wm=mid.T
Am=np.c_[Xm**2,Xm*Ym,Ym**2,Xm,Ym]; sol,*_=np.linalg.lstsq(Am*np.sqrt(wm)[:,None],np.sqrt(wm),rcond=None)
a_,b_,c_,d_,e_=sol; c0=np.linalg.solve([[2*a_,b_],[b_,2*c_]],[-d_,-e_]); th=0.5*math.atan2(b_,a_-c_); cs,sn=math.cos(th),math.sin(th)
Xr=(Xm-c0[0])*cs+(Ym-c0[1])*sn; Yr=-(Xm-c0[0])*sn+(Ym-c0[1])*cs
s2,*_=np.linalg.lstsq(np.c_[Xr**2,Yr**2]*np.sqrt(wm)[:,None],np.sqrt(wm),rcond=None); A_=1/math.sqrt(s2[0]); B_=1/math.sqrt(s2[1])
if B_>A_: th+=math.pi/2; A_,B_=B_,A_
th=(th+math.pi/2)%math.pi-math.pi/2; cs,sn=math.cos(th),math.sin(th)
print('center',c0,'A',A_,'B',B_,'th',th)
def PN(a):
    lx,ly=math.cos(a)*A_,math.sin(a)*B_; p=np.array([c0[0]+lx*cs-ly*sn,c0[1]+lx*sn+ly*cs])
    tx,ty=-math.sin(a)*A_,math.cos(a)*B_; t=np.array([tx*cs-ty*sn,tx*sn+ty*cs]); n=np.array([-t[1],t[0]]); n/=np.linalg.norm(n)
    if np.dot(n,c0-p)<0: n=-n
    return p,n
a0,a1=math.pi,-math.pi*1.02; sq=B_/A_; rr=np.linspace(0.2,1.5,520)*A_; ro=np.zeros(N); ri=np.zeros(N); has=np.zeros(N)
for k in range(N):
    a=a0+(a1-a0)*(k+0.5)/N; lx=np.cos(a)*rr; ly=np.sin(a)*rr*sq; X=c0[0]+lx*cs-ly*sn; Y=c0[1]+lx*sn+ly*cs
    v=samp(X,Y); sel=np.where(v>0.22)[0]
    if len(sel)<2: continue
    runs=np.split(sel,np.where(np.diff(sel)>8)[0]+1); c=np.argmin(np.abs(rr-A_)); r=min(runs,key=lambda r: 0 if r[0]<=c<=r[-1] else min(abs(r[0]-c),abs(r[-1]-c)))
    ro[k]=rr[r[-1]]; ri[k]=rr[r[0]]; has[k]=1
kk=np.where(has>0)[0]; g=np.arange(N); ro=np.interp(g,kk,ro[kk]); ri=np.interp(g,kk,ri[kk]); gap=np.array([np.min(np.abs(kk-j)) for j in g]); has=np.where(gap<=4,1,0) if PART else np.ones(N)
sm=lambda x: uniform_filter1d(median_filter(x,9,mode='wrap'),7,mode='wrap'); ro=sm(ro); ri=sm(ri)
Rr=np.percentile(ro,98); Wr=np.percentile(Rr-ri,98); eo=np.clip((Rr-ro)/Wr,0,1); ei=np.clip((Rr-ri)/Wr,0,1); ei=np.minimum(1,np.maximum(ei,eo+0.12))
img=np.zeros((2,N,4),np.uint8); img[:,:,0]=eo*255; img[:,:,1]=ei*255; img[:,:,3]=np.where(has>0,255,0)
Image.fromarray(img,'RGBA').save(OUT+f'sx_ktp_{id}.png')
d=P[id]; ki=d['widthH']/W; cxh=d['xH']+(c0[0]-W/2)*ki; cuh=d['upH']-(c0[1]-H*sy/2)*ki
import os
NDS=json.load(open('/tmp/ktp/nds_ring.json')) if os.path.exists('/tmp/ktp/nds_ring.json') else {}; NDS[id]=[cxh,cuh,sq,th,a0,a1,Rr*ki,Wr*ki,1]; json.dump(NDS,open('/tmp/ktp/nds_ring.json','w')); print(id,NDS[id])
