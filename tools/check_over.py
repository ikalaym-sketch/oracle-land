#!/usr/bin/env python3
"""發佈前檢查：名牌、泡泡、驚嘆號一律用固定寫法 SC.over（世界座標）／SC.overPt（螢幕座標），不准自己算位置。
自己 translate 過去再 scale(1 / Z) 的，遠近鏡頭會猜錯排，人一走動、主角一靠近就跑掉（2026-12-30 道場驚嘆號、探索名牌）。"""
import re,glob,sys,os
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','js'); bad=[]
SKIP={'93_kassen.js','431_tk_kassen.js'}   # 合戰地圖沒有遠近鏡頭
for f in sorted(glob.glob(R+'/*.js')):
    n=os.path.basename(f); s=open(f,encoding='utf8').read()
    if n!='02_scene.js':
        for m in re.finditer(r'scale\(1 / Z, 1 / Z\)',s): bad.append((n,s[:m.start()].count('\n')+1,'自己縮放畫牌子 → 改用 SC.over(主人, 高度, 畫法)'))
    if n in SKIP: continue
    for m in re.finditer(r'toScreen\(',s):
        i=j=k=m.end(); d=1; a=[]
        while d:
            c=s[j]
            if c in '([{': d+=1
            elif c in ')]}':
                d-=1
                if not d: a.append(s[k:j]); break
            elif c==',' and d==1: a.append(s[k:j]); k=j+1
            j+=1
        if len(a)==2 and re.search(r'- *[\w.()]*(HH|HERO_H|top|_top|refH)',a[1]): bad.append((n,s[:m.start()].count('\n')+1,'頭上的點沒給站的位置 → 改用 SC.overPt(主人, 高度)'))
for b in bad: print('　%s:%d　%s'%b)
print('頭上的牌子：','%d 處沒用固定寫法'%len(bad) if bad else 'OK'); sys.exit(1 if bad else 0)
