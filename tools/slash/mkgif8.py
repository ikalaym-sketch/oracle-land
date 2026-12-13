import glob, os, subprocess, sys
from PIL import Image, ImageChops, ImageStat
from concurrent.futures import ThreadPoolExecutor
box=(200,0,1500,520); W=390; Hh=int(W*(box[3]-box[1])/(box[2]-box[0])); OUT=os.environ.get('GOUT','/home/claude/yrgif/g'); os.makedirs(OUT,exist_ok=True)
def seq(p): return sorted(glob.glob(f'/tmp/fy/{p}_[0-9][0-9].png'))
def sc(fs):
    last=Image.open(fs[0]).convert('RGB').crop(box).resize((120,48))
    return [sum(ImageStat.Stat(ImageChops.difference(Image.open(f).convert('RGB').crop(box).resize((120,48)),last)).mean) for f in fs]
def build(fs,i0,i1,out):
    d='/tmp/gtmp_'+os.path.basename(out); os.makedirs(d,exist_ok=True); [os.remove(os.path.join(d,x)) for x in os.listdir(d)]
    for j,i in enumerate(range(i0,i1+1)): Image.open(fs[i]).convert('RGB').crop(box).resize((W,Hh),Image.LANCZOS).save(f'{d}/{j:03d}.png')
    subprocess.run(['ffmpeg','-loglevel','error','-y','-framerate','15','-i',f'{d}/%03d.png','-vf','split[x][y];[x]palettegen=max_colors=96:stats_mode=diff[p];[y][p]paletteuse=dither=bayer:bayer_scale=4','-loop','0',out],check=True)
def job(el,a):
    B=seq(f'B{el}_'+a); A=seq(f'A{el}_'+a); n=min(len(A),len(B))
    if n==0: print('miss',el,a); return
    s=[max(x,y) for x,y in zip(sc(B[:n]),sc(A[:n]))]; m=max(s); act=[i for i,v in enumerate(s) if v>0.2*m] or [0,n-1]
    i0=max(0,act[0]-1); i1=min(n-1,act[-1]+2)
    build(B,i0,i1,f'{OUT}/{el}_{a}_B.gif'); build(A,i0,i1,f'{OUT}/{el}_{a}_A.gif')
jobs=[(x.split('/')[0],x.split('/')[1]) for x in sys.argv[1:]]
with ThreadPoolExecutor(2) as ex: list(ex.map(lambda j: job(*j), jobs))
print('ok',len(jobs))
