#!/usr/bin/env python3
"""龍篇交接格式（animation.json 的 segments＋fx）打包成遊戲圖集。
用法：
  python3 tools/pack_seg.py e <角色資料夾> <代號> [--ps 0.5] [--alias idle=move,walk=move,...] [--extra '{"n":"狂骨"}']
      → a/p/e_<代號>_N.webp＋寫進 a/p/enemies.json（敵人；act 用 idle／walk／attack／skill／hit／death，其他段原名保留）
  python3 tools/pack_seg.py n <角色資料夾> <代號> [--ps 0.5]
      → a/p/n_<代號>_N.webp＋a/p/n_<代號>.json（地圖人物）
格式：f＝[sx,sy,w,h,ax,ay,ms,page]（ax,ay＝腳底錨點在裁切圖內的位置；offset_y_px 直接算進錨點＝只抬高圖、影子留地面）。
     加寬格（wide_frames）讀 wide/段名/同檔名＋wide.anchor；其餘讀 frames＋整包 anchor。
     命中：hit_frame／hit_frames → hit、hitMs；trigger_frame → trg、trgMs（格號 1 起算→陣列 0 起算）；hold_last → hold。
     特效 fx：每種存 ps×第一個事件倍率；事件 ev={t:'fx',f,ms,fx,sp:'caster',d:[前,上],lock:1,k}（d＝掛點相對腳底，單位＝圖集像素）。
     emitters_by_body_frame（舞首三頭）：每顆頭各存一份已旋轉的特效（fx 名＋'_'＋頭代號）。"""
import sys, json, os, argparse
from PIL import Image

ap = argparse.ArgumentParser(); ap.add_argument('mode'); ap.add_argument('src'); ap.add_argument('key')
ap.add_argument('--ps', type=float, default=0.5); ap.add_argument('--alias', default=''); ap.add_argument('--extra', default='{}')
ap.add_argument('--skip', default=''); ap.add_argument('--corrupt', default=''); ap.add_argument('--root', default=''); ap.add_argument('--out', default='a/p'); ap.add_argument('--pre', default='')   # --root：換資料夾（八岐分身暴走 rage/frames）
A = ap.parse_args(); ps = A.ps; src = A.src
J = json.load(open(os.path.join(src, 'animation.json')))
if not J.get('segments') and isinstance(J.get('animations'), dict):   # r3.763.0：神州（SZ）交接格式＝animations＋anchor_px、frames 是檔名清單 → 轉成 segments
    J['anchor'] = J.get('anchor_px') or J.get('ground_anchor_px');   # r3.765.0：百姓交接寫 ground_anchor_px（768 寬畫布錨點 384）
    J['segments'] = {k: {'frames': len(v['frames']), 'frame_ms': v.get('frame_ms'), 'loop': v.get('loop'), 'path': os.path.dirname(v['frames'][0]) + '/',
        'hit_frames': v.get('hit_frames'), 'trigger_frame': v.get('trigger_frame'), 'hold_last': v.get('hold_last'), 'anchor': v.get('anchor_px'), 'sockets': v.get('sockets'), 'clip': v.get('ground_clip_fraction')} for k, v in J['animations'].items()}
AX, AY = (J.get('anchor') or [288, 550])[:2]
WIDE = J.get('wide') or {}
SEG = J.get('segments') or {}
SKIP = set(x for x in A.skip.split(',') if x)
ALIAS = dict(x.split('=') for x in A.alias.split(',') if x)   # 遊戲動作名=交接段名
PREFIX = ('e_' if A.mode == 'e' else 'b_' if A.mode == 'b' else 'n_') + A.key   # r3.763.0：b＝頭目（寫進 bosses.json，動作名加 --pre 前綴）

def fpath(seg, v, i):
    name = '%02d.png' % i
    sa = tuple(v.get('anchor') or (AX, AY))   # 段自己的錨點（磐守龍形：龍頭 (0,512)、岩爪 (0,988)）
    if A.root: return os.path.join(src, A.root, seg, name), sa
    if WIDE and (i + 1) in (v.get('wide_frames') or []):
        return os.path.join(src, WIDE.get('path', 'wide/'), seg, name), WIDE['anchor']
    return os.path.join(src, v.get('path', 'frames/%s/' % seg), name), sa

cells = []   # (kind, name, idx, img, ax, ay, ms)
COR = None
if A.corrupt:   # 腐化外觀直接畫進圖（見 tools/corrupt.py）
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from corrupt import Corruptor; COR = Corruptor(A.corrupt)
def add(kind, name, i, im, ax, ay, ms):
    if COR and kind == 'a': im, ax, ay = COR.apply(im, ax, ay)
    bb = im.getbbox()
    if not bb: bb = (int(ax) - 1, int(ay) - 1, int(ax) + 1, int(ay) + 1); im = Image.new('RGBA', (int(ax) + 2, int(ay) + 2))
    c = im.crop(bb); w, h = max(1, round(c.width * ps)), max(1, round(c.height * ps)); c = c.resize((w, h), Image.LANCZOS)
    cells.append((kind, name, i, c, (ax - bb[0]) * ps, (ay - bb[1]) * ps, ms))

for seg, v in SEG.items():
    if seg in SKIP or v.get('layer_of') or v.get('sheet'): continue   # 舞首分層頭（head_a/b/c）不進圖集：用合成好的 frames
    n = v['frames']; fms = v.get('frame_ms') or [100] * n
    if isinstance(fms, (int, float)): fms = [fms] * n
    oy = v.get('offset_y_px') or [0] * n
    ox = v.get('offset_x_px') or [0] * n   # 非加寬格的水平補償（滑瓢百鬼行列 +24：圖往左排，畫時往右補）
    srcseg = v.get('source_segment')
    for i in range(n):
        if srcseg:   # 狂豬 paw／charge＝借用其他段的格
            sf = v['source_frames'][i]; v2 = SEG[srcseg]; p, (ax, ay) = fpath(srcseg, v2, sf - 1)
        else:
            p, (ax, ay) = fpath(seg, v, i)
            if not (WIDE and (i + 1) in (v.get('wide_frames') or [])): ax = ax - ox[i]
        im = Image.open(p).convert('RGBA')
        cf = (v.get('clip') or [0] * n)[i] if v.get('clip') else 0
        if cf:   # r3.763.0：鑽地（ground_clip_fraction）：整張圖往下移「可見高度×比例」，腳底線以下裁掉（1＝完全入地）
            bb = im.getbbox(); dh = round((ay - bb[1]) * cf) if bb else 0; c2 = Image.new('RGBA', im.size); c2.paste(im, (0, dh)); im = c2.crop((0, 0, im.width, int(ay))); c2 = Image.new('RGBA', (im.width, int(ay) + 2)); c2.paste(im, (0, 0)); im = c2
        add('a', seg, i, im, ax, ay - oy[i], fms[i])

# ---------- 特效 ----------
FX = J.get('fx') or {}
fxmeta = {}   # name -> (scale0)
evs = {}      # seg -> [ev]
def seg_ms(seg, f1):   # 段內第 f1 格（1 起算）的開始時間
    v = SEG.get(seg) or {}; st = v.get('start_ms')
    if st: return st[f1 - 1]
    fms = v.get('frame_ms') or []; return sum(fms[:f1 - 1])
for name, d in FX.items():
    n = d.get('frames', 8); fms = d.get('frame_ms') or [80] * n
    if isinstance(fms, (int, float)): fms = [fms] * n
    fa = d.get('anchor') or [128, 128]
    E = d.get('events') or [{k: d[k] for k in ('segment', 'start_frame', 'origin', 'origins', 'scale', 'layer', 'repeat_ms') if k in d}]
    emit = d.get('emitters_by_body_frame')
    if emit:   # 舞首：每顆頭一份旋轉好的火（取觸發格那一格的角度／倍率）
        f0 = str(d.get('start_frame', 6)); heads = emit.get(f0) or list(emit.values())[0]
        for hd in heads:
            nm = '%s_%s' % (name, hd['head']); sc = hd.get('scale', 1) * d.get('scale', 1)
            for i in range(n):
                im = Image.open(os.path.join(src, d['path'], '%02d.png' % i)).convert('RGBA')
                big = Image.new('RGBA', (im.width * 3, im.height * 3)); big.paste(im, (im.width - 0, im.height - 0))
                bx, by = fa[0] + im.width, fa[1] + im.height
                rot = big.rotate(-hd.get('angle_deg', 0), resample=Image.BICUBIC, center=(bx, by))   # 順時針角度（y 朝下）
                if sc != 1: rot = rot.resize((max(1, round(rot.width * sc)), max(1, round(rot.height * sc))), Image.LANCZOS); bx *= sc; by *= sc
                add('f', nm, i, rot, bx, by, fms[i])
            fxmeta[nm] = 1
            evs.setdefault(d.get('segment', 'skill'), []).append({'t': 'fx', 'f': int(f0) - 1, 'ms': seg_ms(d.get('segment', 'skill'), int(f0)), 'fx': nm, 'sp': 'caster',
                'd': [round((hd['xy'][0] - AX) * ps, 1), round((AY - hd['xy'][1]) * ps, 1)]})
        continue
    s0 = E[0].get('scale', 1)
    for i in range(n):
        im = Image.open(os.path.join(src, d['path'], '%02d.png' % i)).convert('RGBA')
        if s0 != 1: im = im.resize((max(1, round(im.width * s0)), max(1, round(im.height * s0))), Image.LANCZOS)
        add('f', name, i, im, fa[0] * s0, fa[1] * s0, fms[i])
    fxmeta[name] = {'layer': E[0].get('layer'), 'world': d.get('world_locked')}
    for ev in E:
        seg = ev.get('segment', 'skill'); f1 = ev.get('start_frame', 1)
        o = ev.get('origin') or (ev.get('origins') or [[AX, AY]])[0]
        r = {'t': 'fx', 'f': f1 - 1, 'ms': seg_ms(seg, f1), 'fx': name, 'sp': 'caster', 'd': [round((o[0] - AX) * ps, 1), round((AY - o[1]) * ps, 1)], 'lock': 1}
        if ev.get('scale', s0) != s0: r['k'] = round(ev['scale'] / s0, 3)
        if ev.get('layer') == 'behind' or d.get('world_locked'): r['bh'] = 1
        else: r.pop('lock')   # 畫在角色前、跟著掛點走
        if ev.get('repeat_ms'): r['rep'] = ev['repeat_ms']
        evs.setdefault(seg, []).append(r)

# ---------- 排版（2048 寬，超過 2048 高換頁） ----------
W = 2048; pages = []; x = y = rowh = 0; pg = 0; pos = []
for c in cells:
    im = c[3]
    if x + im.width > W: x = 0; y += rowh + 2; rowh = 0
    if y + im.height > 2048: pages.append(y + rowh); pg += 1; x = y = rowh = 0
    pos.append((x, y, pg)); x += im.width + 2; rowh = max(rowh, im.height)
pages.append(y + rowh)
imgs = [Image.new('RGBA', (W, h)) for h in pages]
for c, p in zip(cells, pos): imgs[p[2]].paste(c[3], (p[0], p[1]))
names = []
for k, im in enumerate(imgs):
    fn = '%s_%d.webp' % (PREFIX, k); im.save(os.path.join(A.out, fn), 'WEBP', quality=86, method=4); names.append(fn)

act, fxo = {}, {}
for c, p in zip(cells, pos):
    rec = [p[0], p[1], c[3].width, c[3].height, round(c[4], 1), round(c[5], 1), c[6], p[2]]
    if c[0] == 'a': act.setdefault(c[1], {'loop': bool(SEG[c[1]].get('loop')), 'f': []})['f'].append(rec)
    else: fxo.setdefault(c[1], {'loop': False, 'f': []})['f'].append(rec)
for seg, a in act.items():
    v = SEG[seg]; st = v.get('start_ms') or [sum((v.get('frame_ms') or [])[:i]) for i in range(v['frames'])]
    hf = v.get('hit_frames') or ([v['hit_frame']] if v.get('hit_frame') else [])
    if hf: a['hit'] = [h - 1 for h in hf]; a['hitMs'] = [st[h - 1] for h in hf]
    if v.get('trigger_frame'): a['trg'] = v['trigger_frame'] - 1; a['trgMs'] = st[v['trigger_frame'] - 1]
    if v.get('hold_last'): a['hold'] = True
    if seg in evs: a['ev'] = sorted(evs[seg], key=lambda e: e['ms'])
for nm, m in fxmeta.items():
    if isinstance(m, dict) and m.get('layer') == 'behind': fxo[nm]['bh'] = 1
# 遊戲動作名
REN = {'hurt': 'hit'}
for k0, k1 in REN.items():
    if k0 in act and k1 not in act: act[k1] = act[k0]
for g, s in ALIAS.items():
    if s in act: act[g] = act[s]

if A.mode == 'e':
    out = {'pages': names, 'vm': None, 'v2': 1, 'y2': 1, 'ps': ps, 'hov': 0.0, 'act': act}
    if fxo: out['fx'] = fxo
    out.update(json.loads(A.extra))
    bh = J.get('body_h_px')
    if not bh:   # 沒寫身高：量待機第 1 格的不透明高度
        p, (ax, ay) = fpath('idle', SEG['idle'], 0) if 'idle' in SEG else fpath(list(SEG)[0], SEG[list(SEG)[0]], 0)
        bb = Image.open(p).convert('RGBA').getbbox(); bh = ay - bb[1]
    out['vm'] = round(bh * ps, 1); out['bodyH'] = bh
    E = json.load(open('a/p/enemies.json')); E[A.key] = out
    json.dump(E, open('a/p/enemies.json', 'w'), ensure_ascii=False, separators=(',', ':'))
elif A.mode == 'b':   # r3.763.0：頭目圖集（26_boss／kit 讀法：act[前綴_段]、sk＝每格掛點（相對腳底、圖集像素）、evs＝命中格（0 起算）、K＝縮放）
    pre = (A.pre + '_') if A.pre else ''
    for seg, a in act.items():
        v = SEG.get(seg) or {}; sa = v.get('anchor') or (AX, AY)
        if v.get('sockets'): a['sk'] = [{n: [round((q[0] - sa[0]) * ps, 1), round((q[1] - sa[1]) * ps, 1)] for n, q in d.items() if q} for d in v['sockets']]   # r3.771.0：掛點可能是 null（遮住）
        if 'hit' in a: a['evs'] = a['hit']
    out = {'pages': names, 'K': ps, 'bodyH': J.get('body_h_px'), 'act': {pre + k: v for k, v in act.items()}}
    E = json.load(open('a/p/bosses.json')); E[PREFIX] = out
    json.dump(E, open('a/p/bosses.json', 'w'), ensure_ascii=False, separators=(',', ':')); bh = J.get('body_h_px')
else:
    bh = J.get('body_h_px') or 400
    out = {'pages': names, 'refH': round(bh * ps, 1), 'vm': round(bh * ps, 1), 'v2': 1, 'act': act}
    if fxo: out['fx'] = fxo
    json.dump(out, open(os.path.join(A.out, PREFIX + '.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print(PREFIX, 'acts', len(act), 'fx', len(fxo), 'cells', len(cells), 'pages', [(W, h) for h in pages], 'bodyH', bh)
