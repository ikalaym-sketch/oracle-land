import glob, os, subprocess, json
from PIL import Image, ImageChops, ImageStat
box=(300,0,1500,520); W=360; Hh=int(W*(box[3]-box[1])/(box[2]-box[0]))
def seq(p): return sorted(glob.glob(f'/tmp/fk/{p}_[0-9][0-9].png'))
def sc(fs):
    last=Image.open(fs[0]).convert('RGB').crop(box).resize((120,52))
    return [sum(ImageStat.Stat(ImageChops.difference(Image.open(f).convert('RGB').crop(box).resize((120,52)),last)).mean) for f in fs]
def build(tag,fs,i0,i1,out):
    d='/tmp/gtmp_x'; os.makedirs(d,exist_ok=True); [os.remove(os.path.join(d,x)) for x in os.listdir(d)]
    for j,i in enumerate(range(i0,i1+1)): Image.open(fs[i]).convert('RGB').crop(box).resize((W,Hh),Image.LANCZOS).save(f'{d}/{j:03d}.png')
    subprocess.run(['ffmpeg','-loglevel','error','-y','-framerate','15','-i',f'{d}/%03d.png','-vf','split[x][y];[x]palettegen=max_colors=80:stats_mode=diff[p];[y][p]paletteuse=dither=bayer:bayer_scale=4','-loop','0',out],check=True)
acts=[a.replace(':','_') for a in 'br:BRT,br:BRP,mv:step_cut,mv:diagonal_lane,mv:low_probe,mv:rising_disrupt,mv:turning_sweep,mv:arc_step,mv:return_weave,mv:downward_finish,mv:leaving_cut,mv:sheathed_retreat,mv:blade_receive,mv:open_guard,sk:issen,sk:tsubame,hd:k_tsubame,hd:k_issen,hd:k_bunshin,hd:k_raimyaku,hd:k_chidori'.split(',')]
for a in acts:
    B=seq('Bfire_'+a); A=seq('Afire_'+a); n=min(len(A),len(B))
    s=[max(x,y) for x,y in zip(sc(B[:n]),sc(A[:n]))]; m=max(s); act=[i for i,v in enumerate(s) if v>0.25*m] or [0,n-1]
    i0=max(0,act[0]-1); i1=min(n-1,act[-1]+2)
    build('B',B,i0,i1,f'/home/claude/ktgif/g/fire_{a}_B.gif'); build('A',A,i0,i1,f'/home/claude/ktgif/g/fire_{a}_A.gif')
for el in ['thunder','water','ice','wind']:
    for a in ['mv_arc_step','mv_turning_sweep','mv_leaving_cut']:
        B=seq(f'B{el}_'+a); A=seq(f'A{el}_'+a); n=min(len(A),len(B))
        s2=[max(x,y) for x,y in zip(sc(B[:n]),sc(A[:n]))]; m=max(s2); act=[i for i,v in enumerate(s2) if v>0.25*m] or [0,n-1]
        i0=max(0,act[0]-1); i1=min(n-1,act[-1]+2)
        build('B',B,i0,i1,f'/home/claude/ktgif/g/{el}_{a}_B.gif'); build('A',A,i0,i1,f'/home/claude/ktgif/g/{el}_{a}_A.gif')
print('ok')
