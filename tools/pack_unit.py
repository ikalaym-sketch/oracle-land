#!/usr/bin/env python3
"""把逐格動作包（frames/<段>/NN.png＋animation.json，576 格、腳底錨點 288,550）打包成遊戲圖集。
用法：python3 tools/pack_unit.py <動作包資料夾> <單位代號 n_xxx> [縮放=0.5]
輸出：a/p/<代號>_0.webp、a/p/<代號>.json（act: f=[sx,sy,w,h,ax,ay,ms,page]，refH＝站姿高度）"""
import sys, json, os, glob
from PIL import Image
src, key = sys.argv[1], sys.argv[2]; sc = float(sys.argv[3]) if len(sys.argv) > 3 else 0.5
J = json.load(open(os.path.join(src, 'animation.json'))); AX, AY = (J.get('ground_anchor_px') or [288, 550])[:2]   # 依動作包的錨點（有的包畫布放大到 1024）
acts = {k: v for k, v in (J.get('animations') or J).items() if isinstance(v, dict) and 'frames' in v}
cells = []
for a, v in acts.items():
    for i, f in enumerate(v['frames']):
        im = Image.open(os.path.join(src, f)).convert('RGBA'); bb = im.getbbox() or (0, 0, 1, 1)
        im = im.crop(bb); w, h = max(1, round(im.width * sc)), max(1, round(im.height * sc)); im = im.resize((w, h), Image.LANCZOS)
        # 去綠邊：綠色明顯偏高的半透明邊緣像素淡掉
        px = im.load()
        for y in range(h):
            for x in range(w):
                r, g, b, al = px[x, y]
                if al and g > r + 30 and g > b + 30: px[x, y] = (r, min(g, max(r, b)), b, al if al > 200 else 0)
        cells.append((a, i, im, (AX - bb[0]) * sc, (AY - bb[1]) * sc, v['frame_ms'][i]))
W = 2048; x = y = rowh = 0; pos = []
for c in cells:
    im = c[2]
    if x + im.width > W: x = 0; y += rowh + 2; rowh = 0
    pos.append((x, y)); x += im.width + 2; rowh = max(rowh, im.height)
H = y + rowh; print('size', W, H, len(cells)); page = Image.new('RGBA', (W, H))
for c, p in zip(cells, pos): page.paste(c[2], p)
page.save('a/p/%s_0.webp' % key, 'WEBP', quality=88, method=6)
out = {'pages': ['%s_0.webp' % key], 'act': {}}
for c, p in zip(cells, pos):
    a = out['act'].setdefault(c[0], {'loop': bool(acts[c[0]].get('loop')), 'f': []})
    hf = acts[c[0]].get('hit_frames_1based') or []
    if hf: a['hit'] = hf[0] - 1
    if len(hf) > 1: a['hits'] = [h - 1 for h in hf]   # 多段命中（例：一刀齋 line_rush）
    a['f'].append([p[0], p[1], c[2].width, c[2].height, round(c[3], 1), round(c[4], 1), c[5], 0])
out['refH'] = round(J.get('standing_height_px', 390) * sc, 1); out['vm'] = out['refH']; out['v2'] = 1
json.dump(out, open('a/p/%s.json' % key, 'w'), separators=(',', ':'))
print(key, 'acts', len(out['act']), 'frames', len(cells), 'page', W, H, 'refH', out['refH'])
