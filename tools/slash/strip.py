import sys
from PIL import Image
pre,acts,fr=sys.argv[1],sys.argv[2].split(','),[int(x) for x in sys.argv[3].split(',')]
W,H=400,176
o=Image.new('RGB',(W*len(fr),H*len(acts)))
for r,a in enumerate(acts):
  for c,i in enumerate(fr):
    try: o.paste(Image.open(f'/tmp/fy/{pre}fire_{a}_{i:02d}.png').convert('RGB').crop((250,60,1250,500)).resize((W,H)),(c*W,r*H))
    except: pass
o.save(sys.argv[4],quality=85)
