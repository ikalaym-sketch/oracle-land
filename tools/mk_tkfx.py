#!/usr/bin/env python3
# 天下爭霸招式圖集。全部取自遊戲既有的圖，不自己畫：
#   彩圖＝tools/tkfx_list.txt 列的招式動畫片段（頭目、妖怪、夥伴、裝備技），保留原色，按招式池分頁
#   灰階＝手繪零件 a/p/ep/*、a/p/sx_*、粒子圖集 sx_el_atlas／sx_st2 裡的單顆粒子，執行時照武將顏色染色（m 頁）
# 產出 a/tk/fx.json、a/tk/fx_<頁>.webp
import cv2, json, os, re, glob, fnmatch, sys, numpy as np
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); A = os.path.join(R, 'a/p'); A2 = os.path.join(R, '../oracle-land-assets/a/p'); W = 2048; QC, QM = 82, 88
def rd(b): return cv2.imdecode(np.frombuffer(b, np.uint8), cv2.IMREAD_UNCHANGED)
CA = {}
def page(p):
    n = os.path.basename(p)
    if n in CA: return CA[n]
    if len(CA) > 6: CA.pop(next(iter(CA)))
    im = None
    for d in (A, A2):
        q = os.path.join(d, n)
        if os.path.exists(q): im = rd(open(q, 'rb').read()); break
    if im is None:
        PK = json.load(open(os.path.join(R, 'a/packs.json'))); f, o, l = PK['a/p/' + n]; b = open(os.path.join(R, f), 'rb'); b.seek(o); im = rd(b.read(l))
    if im.shape[2] == 3: im = np.dstack([im, np.full(im.shape[:2], 255, np.uint8)])
    CA[n] = im; return im
def units():
    U = {}
    for f in ['enemies.json', 'units.json', 'partners.json', 'bosses.json', 'skins.json'] + sorted(os.path.basename(x) for x in glob.glob(A + '/*.json')):
        if 'bak' in f: continue
        try: d = json.load(open(os.path.join(A, f), encoding='utf8'))
        except Exception: continue
        if not isinstance(d, dict): continue
        for k, u in ([(f[:-5], d)] if 'pages' in d else d.items() if f in ('enemies.json', 'units.json', 'partners.json', 'bosses.json', 'skins.json') else []):
            if isinstance(u, dict) and 'pages' in u and k not in U: U[k] = u
    return U
class Pack:
    def __init__(s): s.P = []; s.new()
    def new(s): s.P.append([np.zeros((W, W, 4), np.uint8), 0, 0, 0])
    def put(s, im):
        h, w = im.shape[:2]; g = s.P[-1]
        if g[1] + w > W: g[1] = 0; g[2] += g[3] + 2; g[3] = 0
        if g[2] + h > W: s.new(); g = s.P[-1]
        x, y = g[1], g[2]; g[0][y:y + h, x:x + w] = im; g[1] += w + 2; g[3] = max(g[3], h); return len(s.P) - 1, x, y
def trim(im, t=6):
    ys, xs = np.where(im[:, :, 3] > t)
    if not len(ys): return None
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
def resize(im, k):
    a = im[:, :, 3:4].astype(np.float32) / 255; p = np.dstack([im[:, :, :3].astype(np.float32) * a, a * 255]); h, w = im.shape[:2]; p = cv2.resize(p, (max(1, round(w * k)), max(1, round(h * k))), interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC)
    al = np.clip(p[:, :, 3:4], 0, 255); return np.dstack([np.clip(p[:, :, :3] / np.maximum(al / 255, 1e-3), 0, 255), al]).round().astype(np.uint8)
def clip(u, r, n, S):
    F = [f for f in r['f']]; N = len(F); I = sorted({round(i * (N - 1) / max(1, n - 1)) for i in range(n)}) if n > 1 else [max(range(N), key=lambda i: F[i][2] * F[i][3])]
    G = []
    for i in I:
        f = F[i]; im = page(u['pages'][int(f[7]) if len(f) > 7 else 0]); x, y, w, h = [int(round(v)) for v in f[:4]]; c = im[y:y + h, x:x + w]; t = trim(c)
        if t is None: continue
        s = f[8] if len(f) > 8 and f[8] else 1; G.append((c[t[1]:t[3], t[0]:t[2]], (t[0] - f[4]) * s, (t[1] - f[5]) * s, (t[2] - t[0]) * s, (t[3] - t[1]) * s, s))
    if len(G) > 2: m = max(g[3] * g[4] for g in G); G = [g for g in G if g[3] * g[4] > m * .02] or G   # 幾乎空白的格不要
    x0 = min(g[1] for g in G); y0 = min(g[2] for g in G); x1 = max(g[1] + g[3] for g in G); y1 = max(g[2] + g[4] for g in G); k = min(1.6, S / max(x1 - x0, y1 - y0))
    return [(resize(g[0], k * g[5]), (g[1] - x0) * k, (g[2] - y0) * k) for g in G], (x1 - x0) * k, (y1 - y0) * k
# ---- 灰階零件（染色用）----
EP = 'CL1 CL2 CL3 CL5 CL6 CL8 CL9 DV6 IC2 IC3 IC4 IC5 IC6 IC7 IC8 IC9 IM5 IM6 IM7 IM8 IM9 IM1 EX2 EX3 EX8 EX9 EA1 EA3 EA4 EA5 EA6 EA7 EA8 EA9 FI1 FI2 FI3 FI4 FI5 FI6 FI7 FI8 WA1 WA2 WA3 WA4 WA6 WA7 WA8 WA9 P3_3 P3_4 P3_6 TD2 TD4 TD5 TD7 TD9 P1_5 P1_8 P1_9 WI1 WI2 WI3 WI4 WI5 WI6 WI7 WI8 WI9 DV1 DV4 DV5 DV8 DV9 MA1 MA2 MA3 MA4 MA6 P2_4 P2_5 P2_7 SP1 SP2 SP3 SP4 SP6 SP9 WM1 WM5 WM6 WM7 WM9 BD1 BD2 BD3 BD5 BD7 BD9 CN1 CN4 CN7 CN8 CN9 IL1 IL3 IL4 IL5 P4_5 P4_6 P4_7 P4_9 PR1 PR2 PR3 PR4 PR5 PR6 PR7 PR8 PR9 TH1 TH3 TH5 TH6 TH7 TH8 SL1 SL2 SL3 SL4 SL5 SL6 SL7 SL8 SL9 P3_1 P2_9'.split()
SX = 'kt_A03 kt_A05 kt_A07 kt_A08 kt_M01 kt_M02 kt_M03 kt_M04 kt_M05 kt_M06 kt_M07 kt_M08 kt_M09 kt_P01 kt_P02 kt_P04 kt_P05 kt_P07 kt_P08 kt_P09 kt_L03 kt_L05 kt_S02 kt_S04 kt_S05 kt_S06 kt_S07 kt_S09 kt_F01 kt_F03 kt_F06 kt_F07 kt_F08 kt_F09 kt_U02 kt_U05 kt_U06 kt_U07 kt_U09 ng_A1 ng_A3 ng_B1 ng_B2 ng_B3 ng_D2 ng_E2 tp_A1 tp_A2 tp_A3 tp_B1 tp_B3 tp_C2 tp_D1 tp_D2 tp_D3 tp_E1 tp_E3 ym_A1 ym_B2 ym_B3 ym_C1 ym_C3 ym_D2 ym_E1 yr_beam yr_combo yr_pierce yr_ring yr_tip fx_burst fx_soft nd_flame'.split()
BIT = {'b.leaf': ('el_atlas', 873, 376, 106, 86), 'b.leaf2': ('el_atlas', 0, 514, 82, 90), 'b.chip': ('el_atlas', 98, 376, 76, 98), 'b.shard': ('el_atlas', 518, 378, 100, 56), 'b.bolt': ('el_atlas', 410, 520, 120, 46), 'b.snow': ('el_atlas', 253, 792, 30, 32),
  'b.drop': ('st2', 0, 262, 74, 216), 'b.flame': ('st2', 118, 256, 156, 256), 'b.ball': ('st2', 1268, 254, 250, 250), 'b.gem': ('st2', 1534, 262, 190, 242), 'b.star': ('st2', 1730, 256, 200, 250), 'b.rock': ('st2', 1572, 0, 222, 252), 'b.ember': ('st2', 744, 360, 76, 110)}
def gray(im): return im[:, :, 3].astype(np.float32) / 255 * (im[:, :, :3].max(2).astype(np.float32) / 255)
def mask(a, S, sx):
    ys, xs = np.where(a > .03); a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; k = min(1, S / max(a.shape)); a = np.pad(cv2.resize(a, None, fx=k, fy=k, interpolation=cv2.INTER_AREA), 3)
    if sx: g = lambda s: np.clip(cv2.GaussianBlur(a, (0, 0), s), 0, 1); v = g(1 + S * .012) ** 1.2 * .6 + g(1 + S * .03) ** 1.5 * .5; al = np.clip(a * 1.1, 0, 1)
    else: v = np.clip(a, 0, 1) ** .9; al = np.clip((a - .02) * 1.9, 0, 1)
    v = np.clip(v * 255, 0, 255).astype(np.uint8); return np.dstack([v, v, v, (al * 255).astype(np.uint8)])
def main():
    U = units(); J = {'p': {}, 's': {}}; tot = 0
    def flush(g, pk):
        nonlocal tot
        for i, q in enumerate(pk.P):
            h = min(W, q[2] + q[3] + 1)
            if h < 4: continue
            nm = f'{g}{i}'; cv2.imwrite(os.path.join(R, f'a/tk/fx_{nm}.webp'), q[0][:h], [cv2.IMWRITE_WEBP_QUALITY, QM if g == 'm' else QC]); J['p'][nm] = [W, h]; sz = os.path.getsize(os.path.join(R, f'a/tk/fx_{nm}.webp')); tot += sz; print(nm, h, round(sz / 1e6, 2), 'MB')
    for f in glob.glob(os.path.join(R, 'a/tk/fx_*.webp')) + [os.path.join(R, 'a/tk/fx.webp')]:
        if os.path.exists(f): os.remove(f)
    g = pk = None
    def group(pend, g):
        pk = Pack(); pend.sort(key=lambda q: -max(f[0].shape[0] for f in q[1]))
        for n, F, w, h in pend:
            fr = []
            for im, dx, dy in F: p, x, y = pk.put(im); fr.append([p, x, y, im.shape[1], im.shape[0], round(dx, 1), round(dy, 1)])
            J['s'][n] = [g, round(w, 1), round(h, 1), fr]
        flush(g, pk)
    pend = []
    for ln in open(os.path.join(R, 'tools/tkfx_list.txt'), encoding='utf8'):
        ln = ln.strip()
        if not ln or ln[0] == '#': continue
        if ln[0] == '[':
            if pend: group(pend, g)
            g = ln[1:-1]; pend = []; continue
        n, src, k, S = ln.split(); uu, cc = src.split('/'); hit = None
        for k0, u in U.items():
            if not fnmatch.fnmatch(k0, uu): continue
            D = dict(u.get('fx') or {}); D.update({a: b for a, b in (u.get('act') or {}).items() if a not in D}) if (uu != '*' or not u.get('fx')) else None
            for c, r in D.items():
                if fnmatch.fnmatch(c, cc) and r.get('f') and ('3q' in cc or not re.search(r'(right|left)3q', c)): hit = (u, r); break
            if hit: break
        if not hit: print('找不到', ln); continue
        F, w, h = clip(hit[0], hit[1], int(k), int(S) * .92); pend.append((n, F, w, h))
    if pend: group(pend, g)
    M = [(n.replace('_', ''), mask(gray(rd(open(f'{A}/ep/{n}.webp', 'rb').read())), 210, 0)) for n in EP]
    for n in SX:
        p = f'{A}/sx_{n}.png'; p = p if os.path.exists(p) else p[:-3] + 'webp'; M.append((n.replace('_', ''), mask(gray(rd(open(p, 'rb').read())), 236, 1)))
    AT = {}
    for n, (s, x, y, w, h) in BIT.items():
        if s not in AT: p = f'{A}/sx_{s}.png'; AT[s] = gray(rd(open(p if os.path.exists(p) else p[:-3] + 'webp', 'rb').read()))
        a = AT[s][y:y + h, x:x + w].copy(); b = cv2.dilate((a > .06).astype(np.uint8), np.ones((5, 5), np.uint8)); c, lb, st, _ = cv2.connectedComponentsWithStats(b); a[lb != 1 + st[1:, 4].argmax()] = 0; M.append((n, mask(a, 72, 0)))
    pk = Pack(); M.sort(key=lambda q: -q[1].shape[0])
    for n, im in M: p, x, y = pk.put(im); J['s'][n] = ['m', im.shape[1], im.shape[0], [[p, x, y, im.shape[1], im.shape[0], 0, 0]]]
    flush('m', pk); json.dump(J, open(os.path.join(R, 'a/tk/fx.json'), 'w'), separators=(',', ':')); print(len(J['s']), '張圖', round(tot / 1e6, 1), 'MB'); loops()
def loops():
    """循環播的時候只重複『最滿』的那幾張（前面＝長出來、後面＝收掉），寫進第 5 欄 [起, 迄]"""
    p = os.path.join(R, 'a/tk/fx.json'); J = json.load(open(p)); C = {}
    for n, i in {'sSword': 1}.items():   # 這張四格是四個方向，不是動畫：只留朝右的那格，角度由招式決定
        S = J['s'][n]
        if len(S[3]) > 1: f = S[3][i]; J['s'][n] = [S[0], f[3], f[4], [f[:5] + [0, 0]]]
    J['s']['tHit'][3] = J['s']['tHit'][3][:3]   # 後兩格是散掉的光塊，疊在地上像色塊：不要
    for n, S in J['s'].items():
        if S[0] == 'm' or len(S[3]) < 2: continue
        m = []
        for f in S[3]:
            k = '%s%s' % (S[0], f[0])
            if k not in C: C[k] = cv2.imread(os.path.join(R, 'a/tk/fx_%s.webp' % k), -1)
            im = C[k][f[2]:f[2] + f[4], f[1]:f[1] + f[3]].astype(np.float32); m.append(float((im[:, :, 3] / 255 * im[:, :, :3].max(2)).sum()))
        i = j = int(np.argmax(m)); t = .6 * m[i]
        while i > 0 and m[i - 1] >= t: i -= 1
        while j < len(m) - 1 and m[j + 1] >= t: j += 1
        J['s'][n] = S[:4] + [[i, j]]
    json.dump(J, open(p, 'w'), separators=(',', ':'))
if __name__ == '__main__': loops() if 'loops' in sys.argv else main()
