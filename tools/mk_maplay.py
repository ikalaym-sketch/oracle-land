#!/usr/bin/env python3
"""分層地圖打包：python3 -I tools/mk_maplay.py <GPT 交件夾（有 assets.json）> <地圖代號>
   產生 a/m/<代號>_g.webp（空地面）、a/m/<代號>_l.webp（房子、樹、欄杆合成一張），並印出要貼進 js/48_occlude.js 的 LAY 資料
   每列：[圖集x, 圖集y, 寬, 高, 地圖x, 地圖y, 著地線, 高的東西＝1（人走到後面會半透明）, 前後線（0＝同著地線）, 著地線折線, 往後躺的比例]
   著地線折線從圖的下緣自動算（房子每一段釘在自己的地面位置，才不會跟地面滑開）；樹、鳥居、燈籠、欄杆這類直立的不用折線"""
import sys, json, os, re
import numpy as np
from PIL import Image
UP = re.compile('鳥居|大杉|樹|松|柳|神木|燈籠|欄杆|太鼓|旗|竹欄|前樑|木樁|水井$|滑輪架|竹捆|晾|斷橋'); FLAT = re.compile('宅院|大宅|圍牆|井蓋|水槽|船')
def contact(im, y0, cap=0.9):
    """下緣的凸包＝著地線；太陡的兩端（屋簷）用坡度限制"""
    A = np.array(im.getchannel('A')) > 120; h, w = A.shape; b = np.array([(np.nonzero(A[:, x])[0][-1] + 1) if A[:, x].sum() > 3 else -1e9 for x in range(w)]); X = np.arange(w)
    b = np.max(b[None, :] - cap * np.abs(X[:, None] - X[None, :]), axis=1); k = 15; b = np.convolve(np.pad(b, k, mode='edge'), np.ones(2 * k + 1) / (2 * k + 1), 'valid'); P = []
    for x in range(0, w, 4):
        p = (x, float(b[x]))
        while len(P) > 1 and (P[-1][1] - P[-2][1]) * (p[0] - P[-2][0]) <= (p[1] - P[-2][1]) * (P[-1][0] - P[-2][0]): P.pop()
        P.append(p)
    Q = [P[0]]
    for p in P[1:-1]:
        if p[0] - Q[-1][0] >= 24 and P[-1][0] - p[0] >= 16: Q.append(p)
    return [[int(x), int(round(y)) + y0] for x, y in Q + [(w - 1, P[-1][1])]]
D, ID = sys.argv[1], sys.argv[2]; A = json.load(open(os.path.join(D, 'assets.json'), encoding='utf8'))['assets']
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'a', 'm')
P = []; G = None
for a in A:
    im = Image.open(os.path.join(D, a['filename']))
    if a['type'] == 'ground': G = im.convert('RGB'); continue
    if a['type'] == 'foreground': fg = im.convert('RGBA'); G.paste(fg, (a['x'], a['y']), fg); continue   # 最前面的岩石、草叢貼在地上（人走不到那裡，當成立著的反而會跟地面對不上）
    im = im.convert('RGBA'); bb = im.getchannel('A').point(lambda v: 255 if v > 6 else 0).getbbox(); im = im.crop(bb)
    P.append([im, a['x'] + bb[0], a['y'] + bb[1], a['groundY'], 1 if a.get('foreground') or im.height > 120 else 0, a['name']])
G.save(f'{R}/{ID}_g.webp', quality=90, method=6)
W = max(1024, max(p[0].width for p in P) + 4); o = sorted(range(len(P)), key=lambda i: -P[i][0].height); x = y = 2; rh = 0; pos = {}
for i in o:
    w, h = P[i][0].size
    if x + w + 2 > W: x = 2; y += rh + 4; rh = 0
    pos[i] = (x, y); x += w + 4; rh = max(rh, h)
S = Image.new('RGBA', (W, y + rh + 2))
for i, p in enumerate(P): S.paste(p[0], pos[i])
S.save(f'{R}/{ID}_l.webp', quality=90, method=6, alpha_quality=95)
def tail(p): return '' if UP.search(p[5]) else ', 0, ' + json.dumps(contact(p[0], p[2])) + ', ' + ('0.5' if FLAT.search(p[5]) else '0.1')
print(S.size); print(', '.join(f"[{pos[i][0]}, {pos[i][1]}, {p[0].width}, {p[0].height}, {p[1]}, {p[2]}, {p[3]}, {p[4]}{tail(p)}]" for i, p in enumerate(P))); print(' / '.join(p[5] for p in P))
