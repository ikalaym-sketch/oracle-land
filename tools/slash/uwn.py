import json, numpy as np, math
from PIL import Image
import sys
m=json.load(open('/tmp/slash/nodachi/NodachiSet/manifest.json'))
DISP={a['id']:a.get('preview') for a in m['assets'] if a.get('mode')!='mesh'}
IDS=sys.argv[1].split(',')
PAD=0.35
KU=230/0.9; TW,TH=768,192
RING=('M06','A05','S01','S02','S03','P03','P04','B04')
def bil(A,x,y):
  h,w=A.shape; x0=np.floor(x).astype(int); y0=np.floor(y).astype(int); fx=x-x0; fy=y-y0
  def g(xx,yy):
    ok=(xx>=0)&(yy>=0)&(xx<w)&(yy<h); out=np.zeros_like(x,dtype=float); out[ok]=A[yy[ok],xx[ok]]; return out
  return g(x0,y0)*(1-fx)*(1-fy)+g(x0+1,y0)*fx*(1-fy)+g(x0,y0+1)*(1-fx)*fy+g(x0+1,y0+1)*fx*fy
def evalfit(X,Y,wt,cx,cys,sq,R):
  Yq=(Y-cys)/sq; ang=np.arctan2(Yq,X-cx); r=np.hypot(X-cx,Yq)
  mean=math.atan2(np.sum(np.sin(ang)*wt),np.sum(np.cos(ang)*wt)); da=(ang-mean+math.pi)%(2*math.pi)-math.pi
  lo,hi=np.percentile(da,0.3),np.percentile(da,99.7); rin,rout=np.percentile(r,0.3),np.percentile(r,99.7)
  area=(hi-lo)*(rout**2-rin**2)/2*sq  # band area in real space approx
  return dict(cx=cx,cys=cys,sq=sq,mean=mean,lo=lo,hi=hi,rin=rin,rout=rout,area=area,da=da,r=r)
out={}
for id in IDS:
  im=Image.open(f'/tmp/slash/nodachi/NodachiSet/PNG/ND_{id}.png').convert('RGBA'); A=np.asarray(im)[:,:,3].astype(float)/255
  h,w=A.shape; d=DISP[id]; k=d['widthH']*KU/w; sy=d['scaleY']
  ys,xs=np.nonzero(A>0.12); wt=A[ys,xs]
  X=d['xH']*KU+(xs-w/2)*k; Y=-d['upH']*KU+(ys-h/2)*k*sy
  cands=[]
  for sq in [1,0.8,0.65,0.5,0.4,0.32,0.25,0.2]:
    Yq=Y/sq; Am=np.c_[X,Yq,np.ones_like(X)]; b=-(X**2+Yq**2); W=np.sqrt(wt)
    sol,*_=np.linalg.lstsq(Am*W[:,None],b*W,rcond=None); cx=-sol[0]/2; cyq=-sol[1]/2; R=math.sqrt(max(1,cx*cx+cyq*cyq-sol[2]))
    if R>30*KU: continue
    f=evalfit(X,Y,wt,cx,cyq*sq,sq,R)
    if f['hi']-f['lo']>6.1 and id not in RING: continue
    cands.append(f)
  # straight-line candidate
  mx,my=np.average(X,weights=wt),np.average(Y,weights=wt); C=np.cov(np.vstack([X-mx,Y-my]),aweights=wt); ev,evec=np.linalg.eigh(C); ax=evec[:,1]; nrm=np.array([-ax[1],ax[0]])
  if nrm[1]<0: nrm=-nrm
  RB=25*KU
  if id not in RING: cands.append(evalfit(X,Y,wt,mx+nrm[0]*RB,my+nrm[1]*RB,1.0,RB))
  TH0=0.; C0=(0.,0.)
  if id in RING:
    hw=wt>0.35; Xh,Yh,ww=X[hw],Y[hw],wt[hw]
    Am=np.c_[Xh**2,Xh*Yh,Yh**2,Xh,Yh]; sol,*_=np.linalg.lstsq(Am*np.sqrt(ww)[:,None],np.ones_like(Xh)*np.sqrt(ww),rcond=None)
    Aa,Bb,Cc,Dd,Ee=sol; M2=np.array([[2*Aa,Bb],[Bb,2*Cc]]); c0=np.linalg.solve(M2,[-Dd,-Ee]); TH0=0.5*math.atan2(Bb,Aa-Cc)
    cs,sn=math.cos(TH0),math.sin(TH0); C0=(float(c0[0]),float(c0[1]))
    Xr=(X-C0[0])*cs+(Y-C0[1])*sn; Yr=-(X-C0[0])*sn+(Y-C0[1])*cs
    Xr2=Xr[hw]; Yr2=Yr[hw]; Am=np.c_[Xr2**2,Yr2**2]; s2,*_=np.linalg.lstsq(Am*np.sqrt(ww)[:,None],np.ones_like(Xr2)*np.sqrt(ww),rcond=None); rx=1/math.sqrt(s2[0]); ry=1/math.sqrt(s2[1])
    if ry>rx: TH0+=math.pi/2; Xr,Yr=Yr,-Xr; rx,ry=ry,rx
    X,Y=Xr,Yr; rxo=np.percentile(np.abs(X[wt>0.5]),99); ryo=np.percentile(np.abs(Y[wt>0.5]),99)
    cands=[evalfit(X,Y,wt,0.,0.,ryo/rxo,rxo)]
  f=min(cands,key=lambda f:f['area'])
  # thickness heuristic for head
  bins=np.linspace(f['lo'],f['hi'],9); th=[]
  for i in range(8):
    sel=(f['da']>=bins[i])&(f['da']<bins[i+1]); th.append(float(np.sum(wt[sel])))
  head_hi=sum(th[5:])>=sum(th[:3])
  a_lo,a_hi=f['mean']+f['lo'],f['mean']+f['hi']
  a0,a1=(a_lo,a_hi) if head_hi else (a_hi,a_lo)
  sg=1 if a1>a0 else -1; span=abs(a1-a0)
  # unwarp consistent with game mesh: outer edge P(a) on ellipse radius R, inward unit normal n(a); point = P + n*v*w
  cx,cys,sq=f['cx'],f['cys'],f['sq']
  def PN(a,R):
    px=cx+np.cos(a)*R; py=cys+np.sin(a)*R*sq
    tx=-np.sin(a)*R; ty=np.cos(a)*R*sq; L=np.hypot(tx,ty)+1e-9; nx=-ty/L; ny=tx/L
    # make normal point toward center
    s=np.sign((cx-px)*nx+(cys-py)*ny); s[s==0]=1
    return px,py,nx*s,ny*s
  ap=np.arctan2((Y-cys)/sq,X-cx)
  R=f['rout']
  if id in RING:
    sqr=f['sq']; rn=np.hypot(X/R, Y/(R*sqr)); ro=np.percentile(rn[wt>0.5],97.5); R=R*ro; rn=rn/ro; an=np.arctan2(Y/sqr,X)
    sel=np.abs(np.sin(an))>0.7; hs=sel&(wt>0.3); thk=(1-rn[hs])*R*sqr*np.abs(np.sin(an[hs])); Wd=float(min(np.percentile(thk,98),0.85*R*sqr))
  for it in (range(3) if id not in RING else []):
    px,py,nx,ny=PN(ap,R); dist=(X-px)*nx+(Y-py)*ny
    lo_d=np.percentile(dist,0.3); R=R-lo_d* (1.0 if sq>=0.99 else 1.0/max(sq,0.2)) if abs(lo_d)>0.5 else R
  if id not in RING:
    px,py,nx,ny=PN(ap,R); dist=(X-px)*nx+(Y-py)*ny; Wd=max(4.0,np.percentile(dist,99.7))
  f['rout']=R; f['rin']=R-Wd
  uu,vv=np.meshgrid((np.arange(TW)+0.5)/TW,(np.arange(TH)+0.5)/TH)
  ang=a1-sg*span*uu
  px,py,nx,ny=PN(ang,R)
  vvp=vv*(1+2*PAD)-PAD
  Xs=px+nx*vvp*Wd; Ys=py+ny*vvp*Wd
  if id in RING:
    cs,sn=math.cos(TH0),math.sin(TH0); Xs,Ys=C0[0]+Xs*cs-Ys*sn, C0[1]+Xs*sn+Ys*cs
  px=(Xs-d['xH']*KU)/k+w/2-0.5; py=(Ys+d['upH']*KU)/(k*sy)+h/2-0.5
  al=np.clip(bil(A,px,py),0,1)
  img=np.zeros((TH,TW,4),np.uint8); img[:,:,:3]=255; img[:,:,3]=(al*255).astype(np.uint8)
  Image.fromarray(img,'RGBA').save(f'/tmp/uwn/sx_ndd_{id}.png')
  cov=float(np.sum(al))*(1.0)/max(1,np.sum(A))
  # in hero units, screen-down center -> up
  if id in RING: f['cx'],f['cys']=C0
  out[id]=[round(f['cx']/KU,4),round(-f['cys']/KU,4),round(f['sq'],3),round((f['rout']+PAD*Wd)/KU,4),round(float(a0),4),round(float(a1),4),round(Wd*(1+2*PAD)/KU,4),round(d['xH'],3),round(d['upH'],3),round(span*f['rout']/max(Wd*(1+2*PAD),1),3),round(TH0,4)]
  print(id,out[id],'sq',f['sq'],'R',round(f['rout']/KU,2),'span',round(span,2))
json.dump(out,open('/tmp/uwn/ndd.json','w'))
