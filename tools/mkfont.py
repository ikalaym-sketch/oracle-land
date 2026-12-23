# 首頁對句毛筆字型：python3 tools/mkfont.py <解開的 @fontsource/yuji-boku 資料夾>（在倉庫根目錄執行；加了新對句才需要重做）
import re,glob,os,sys
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.merge import Merger
src=open('js/213_title.js').read(); i=src.index('const TAG ='); T=src[i:src.index('TT.tag =',i)]+'從頭開始？保留進度覆寫並涙黄黒沈令羽'
S=sorted({c for c in T if ord(c)>0x2e7f}); D=sys.argv[1].rstrip('/'); real={}
for f in sorted(glob.glob(D+'/files/*.woff2')):
    cm=TTFont(f).getBestCmap()
    for ch in S:
        if ord(ch) in cm and ch not in real: real[ch]=f
print('需要',len(S),'字型裡沒有',[ch for ch in S if ch not in real])
os.makedirs('/tmp/fs',exist_ok=True); P=[]
for n,f in enumerate(sorted(set(real.values()))):
    o=subset.Options(); o.layout_features=[]; o.name_IDs=['*']; o.notdef_outline=True; o.glyph_names=False; o.drop_tables+=['GSUB','GPOS','GDEF','vhea','vmtx','VORG','BASE']; F=TTFont(f); F.flavor=None; s=subset.Subsetter(o); s.populate(unicodes=[ord(ch) for ch in S if real.get(ch)==f]); s.subset(F); p=f'/tmp/fs/{n}.ttf'; F.save(p); P.append(p)
M=Merger().merge(P); M.flavor='woff2'; out='a/home2/yujiboku.woff2'; M.save(out); print(len(P),'檔合併',os.path.getsize(out),'bytes',len(TTFont(out).getBestCmap()),'字')
