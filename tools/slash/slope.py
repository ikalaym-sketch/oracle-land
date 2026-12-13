import numpy as np, glob, sys
from PIL import Image
L=0.035
def lim(x,h):
    y=x.copy()
    for i in range(1,len(y)):
        if h[i] and h[i-1]: y[i]=min(max(y[i],y[i-1]-L),y[i-1]+L)
    for i in range(len(y)-2,-1,-1):
        if h[i] and h[i+1]: y[i]=min(max(y[i],y[i+1]-L),y[i+1]+L)
    return y
for f in sys.argv[1:]:
    a=np.asarray(Image.open(f)).astype(float); h=a[0,:,3]>127
    e=lim(a[0,:,0]/255,h); i=lim(a[0,:,1]/255,h); i=np.maximum(i,e+0.08)
    a[:,:,0]=np.clip(e,0,1)*255; a[:,:,1]=np.clip(i,0,1)*255
    Image.fromarray(a.astype(np.uint8),'RGBA').save(f)
print(len(sys.argv)-1)
