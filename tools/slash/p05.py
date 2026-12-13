import numpy as np, sys
from PIL import Image
from scipy.ndimage import uniform_filter1d
N=256; u0,u1,amp,cy=[float(x) for x in sys.argv[1:5]]
c=np.asarray(Image.open('/tmp/pP05c.png')).astype(float)[0]
has=c[:,3]>0; k=np.where(has)[0]; g=np.arange(N); u=np.clip((g-k.min())/(k.max()-k.min()),0,1)
def save(nm,E,I):
    img=np.zeros((2,N,4),np.uint8); img[:,:,0]=np.clip(E,0,1)*255; img[:,:,1]=np.clip(I,0,1)*255; img[:,:,3]=np.where(has,255,0); Image.fromarray(img,'RGBA').save(f'/tmp/yrp/p5_{nm}.png')
uu=u
v=np.clip((uu-u0)/(u1-u0),0,1); w=np.minimum(np.clip(uu/0.1,0,1),np.clip((1-uu)/0.05,0,1)); w=w*w*(3-2*w)
for nm,sg in (('P05',1),('P05b',-1)):
    cm=cy+sg*amp*np.sin(np.pi*2*v); t=0.11*np.maximum(w,0.05)*(0.6+0.4*np.abs(np.sin(np.pi*2*v)))
    save(nm,cm-t/2,cm+t/2)
