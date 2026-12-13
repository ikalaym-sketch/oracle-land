import numpy as np, math, json
from PIL import Image
KU=230/0.9; import os; N=json.load(open(os.environ['NJ'])); P=json.load(open('/tmp/ngp/prev.json'))
out=[]
import os
IDS=os.environ.get('IDS','').split(',') if os.environ.get('IDS') else [k for k in sorted(N) if not k.endswith('b')]
for id in IDS:
    cx,cy,sq,rot,a0,a1,R,W=N[id][:8]; RAD=len(N[id])>8
    pts=[]
    for sid in [id]+[id+q for q in 'bc' if (id+q) in N and os.path.exists(os.environ['PF']%(id+q))]:
        pr=np.asarray(Image.open(os.environ['PF']%sid))[0]
        for i in range(600):
            s=(i+0.5)/600; a=a0+(a1-a0)*s; j=min(255,int(s*256)); e=pr[j]
            if e[3]<128: continue
            eo,ei=e[0]/255,e[1]/255
            def P_(a,r):
                lx=math.cos(a)*r; ly=math.sin(a)*r*sq; c,sn=math.cos(rot),math.sin(rot); return np.array([cx+lx*c-ly*sn, -cy+lx*sn+ly*c])
            p=P_(a,R); q=P_(a+0.001,R); cc=P_(0,0); t=q-p; n=np.array([-t[1],t[0]]); n/=np.linalg.norm(n)
            if np.dot(n,cc-p)<0: n=-n
            for vb in np.linspace(eo,ei,25): pts.append(P_(a,R-vb*W) if RAD else p+n*vb*W)
    pts=np.array(pts)
    # handover image in same units (hero units, y down) ; M06 units px (ring) -> compare after normalizing bbox
    im=np.asarray(Image.open(f'/tmp/ngp/PNG/NG_{id}.png').convert('RGBA'))[:,:,3]/255.; h,w=im.shape; d=P[id]; k=d['widthH']/w; sy=d['scaleY']
    ys,xs=np.nonzero(im>0.4); X=d['xH']+(xs-w/2)*k; Y=-d['upH']+(ys-h/2)*k*sy
    G=256
    allx=np.r_[pts[:,0],X]; ally=np.r_[pts[:,1],Y]
    if False:
        def nb(x,y): return (x-x.min())/(x.max()-x.min()), (y-y.min())/(x.max()-x.min())
        px,py=nb(pts[:,0],pts[:,1]); hx,hy=nb(X,Y)
    else:
        x0,x1,y0,y1=allx.min(),allx.max(),ally.min(),ally.max(); S=max(x1-x0,y1-y0)
        px,py=(pts[:,0]-x0)/S,(pts[:,1]-y0)/S; hx,hy=(X-x0)/S,(Y-y0)/S
    A=np.zeros((G,G),bool);B=np.zeros((G,G),bool)
    A[np.clip((py*(G-1)).astype(int),0,G-1),np.clip((px*(G-1)).astype(int),0,G-1)]=1
    B[np.clip((hy*(G-1)).astype(int),0,G-1),np.clip((hx*(G-1)).astype(int),0,G-1)]=1
    from scipy.ndimage import binary_closing,binary_dilation
    A=binary_closing(A,iterations=2);B=binary_closing(B,iterations=2)
    iou=(A&B).sum()/(A|B).sum(); cov=(A&B).sum()/B.sum(); print(id,'IoU',round(iou,3),'cover',round(cov,3))
    img=np.zeros((G,G,3),np.uint8); img[B]=[90,90,255]; img[A]=[255,120,60]; img[A&B]=[255,255,255]; out.append(Image.fromarray(img))
o=Image.new('RGB',(G*len(out),G));[o.paste(im,(i*G,0)) for i,im in enumerate(out)];o.save('/tmp/sim.png')
