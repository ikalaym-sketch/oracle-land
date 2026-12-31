# 介面字型：python3 tools/mkuifont.py（在倉庫根目錄執行；用系統裡的 Noto CJK，OFL 授權；加了新字才需要重做，發佈檢查會提醒）
import re,os,glob,sys,json
from fontTools.ttLib import TTCollection
from fontTools import subset
def chars():
    S=set(map(chr,range(0x20,0x7f)))|set('　、。，．・：；？！「」『』（）《》〈〉【】〔〕—…‧～％＋－×÷＝／＜＞○●◎◇◆□■△▲▽▼☆★→←↑↓↗↘↙↖⇄⇆ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ①②③④⑤⑥⑦⑧⑨⑩°·–“”‘’々〆〇ー０１２３４５６７８９')
    for f in glob.glob('js/*.js')+glob.glob('data/**/*.json',recursive=True)+glob.glob('a/**/*.json',recursive=True)+['index.html','test.html']:
        if f.endswith(('hash.json','packs.json')): continue
        t=open(f,encoding='utf8',errors='ignore').read()
        if f.endswith('.js'): t=re.sub(r'/\*.*?\*/','',t,flags=re.S); t=re.sub(r'(?m)(^|\s)//.*$','',t)
        t=re.sub(r'\\u([0-9a-fA-F]{4})',lambda m:chr(int(m[1],16)),t); S|={c for c in t if ord(c)>0x7f}
    return {c for c in S if not 0xe000<=ord(c)<0xf900 and not 0xd800<=ord(c)<0xe000}
W={'serif6':('Serif','SemiBold'),'serif9':('Serif','Black'),'sans5':('Sans','Medium'),'sans7':('Sans','Bold')}
if __name__=='__main__':
    S=chars()
    if 'check' in sys.argv:   # 發佈檢查：有新字不在字型裡（系統字型也沒有的符號不算）
        H=set(open('a/font/chars.txt',encoding='utf8').read()); N=sorted(S-H); print('介面字型：OK' if not N else '介面字型少了 %d 個字：%s（跑 python3 tools/mkuifont.py 重做）'%(len(N),''.join(N)[:80])); sys.exit(1 if N else 0)
    print('用到',len(S),'字'); os.makedirs('a/font',exist_ok=True); miss=None
    for k,(fam,wt) in W.items():
        T=TTCollection(f'/usr/share/fonts/opentype/noto/Noto{fam}CJK-{wt}.ttc'); F=next(f for f in T.fonts if f['name'].getDebugName(1).startswith(f'Noto {fam} CJK TC') or f['name'].getDebugName(16)==f'Noto {fam} CJK TC'); cm=F.getBestCmap(); m=sorted(c for c in S if ord(c) not in cm)
        o=subset.Options(); o.layout_features=['kern','palt'] if 0 else []; o.name_IDs=['*']; o.notdef_outline=True; o.glyph_names=False; o.flavor='woff2'; o.desubroutinize=False; o.drop_tables+=['GSUB','GPOS','GDEF','vhea','vmtx','VORG','BASE','DSIG']
        s=subset.Subsetter(o); s.populate(unicodes=[ord(c) for c in S]); s.subset(F); F.flavor='woff2'; p=f'a/font/{k}.woff2'; F.save(p); print(p,os.path.getsize(p)//1024,'KB','缺',len(m),''.join(m)[:60])
    open('a/font/chars.txt','w',encoding='utf8').write(''.join(sorted(S)))
