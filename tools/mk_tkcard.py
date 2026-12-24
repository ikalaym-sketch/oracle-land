#!/usr/bin/env python3
# 天下爭霸招式卡面：用這一招自己的招式圖／粒子圖（來源同 tools/tkfx_list.txt）疊在既有卡面插畫的夜景上，不自己畫
#   清單 tools/tkcard_list.txt：招式代號 底圖 圖層…    圖層＝圖名:x:y:大小:角度:旗標（x、y、大小＝卡寬高的 %）
#   旗標：f 左右翻、v 上下翻、b 後景（變淡變糊）、g 加亮、a50 透明度、c<色名> 灰階零件染色、@n 指定第 n 格
#   群組：rain(圖名,數量,角度,大小,旗標)　ring(圖名,數量,半徑,大小,旗標)　fan(圖名,數量,張角,大小,旗標)
# 產出 a/tk/card/m_<代號>.webp（400×562）
import cv2, os, sys, re, math, random, fnmatch, zlib, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import mk_tkfx as K
R = K.R; CW, CH = 512, 720; OUT = os.path.join(R, 'a/tk/card')
COL = {'gold': (255, 208, 96), 'white': (244, 248, 255), 'ice': (150, 214, 255), 'snow': (225, 240, 255), 'fire': (255, 128, 40), 'red': (236, 54, 44), 'water': (96, 190, 232), 'wind': (150, 236, 196), 'thunder': (150, 160, 255), 'dark': (176, 96, 255), 'poison': (160, 232, 70), 'earth': (222, 176, 110), 'pink': (255, 170, 200), 'cyan': (110, 236, 240), 'steel': (206, 216, 232), 'leaf': (180, 214, 90)}
# 每池的環境色（底圖染色、背後的光）
ENV = {'斬擊': ((0.96, 0.98, 1.06), (200, 214, 240)), '長槍': ((0.96, 1.0, 1.08), (190, 210, 245)), '重擊': ((1.06, 1.0, 0.92), (255, 196, 130)), '弓': ((1.0, 1.0, 1.0), (240, 214, 150)), '獸': ((1.02, 1.0, 0.94), (240, 200, 150)), '風': ((0.92, 1.05, 1.0), (170, 240, 205)), '火': ((1.14, 0.94, 0.84), (255, 120, 40)), '水': ((0.88, 1.0, 1.08), (90, 190, 230)), '冰': ((0.92, 1.03, 1.16), (160, 216, 255)), '雷': ((0.96, 0.94, 1.14), (150, 150, 255)), '岩': ((1.08, 1.0, 0.88), (235, 190, 120)), '光': ((1.08, 1.03, 0.9), (255, 222, 140)), '闇': ((0.98, 0.88, 1.1), (160, 80, 235)), '毒': ((0.94, 1.06, 0.88), (150, 220, 70)), '輔助': ((1.02, 1.03, 0.94), (250, 226, 150)), '陣法': ((0.98, 0.94, 1.12), (170, 130, 255)), '秘傳': ((1.04, 0.96, 1.0), (255, 190, 110))}
U = None; SRC = {}; CA = {}
def src():
    global U
    U = K.units()
    for ln in open(os.path.join(R, 'tools/tkfx_list.txt'), encoding='utf8'):
        q = ln.split()
        if len(q) == 4 and ln[0] not in '#[': SRC[q[0]] = q
def spr(n, fr=None):
    """→ BGRA（最滿的一格），彩圖用原始解析度、灰階零件用原圖"""
    if (n, fr) in CA: return CA[(n, fr)].copy()
    if n in SRC:
        _, s, k, _s = SRC[n]; uu, cc = s.split('/'); hit = None
        for k0, u in U.items():
            if not fnmatch.fnmatch(k0, uu): continue
            D = dict(u.get('fx') or {}); D.update({a: b for a, b in (u.get('act') or {}).items() if a not in D}) if (uu != '*' or not u.get('fx')) else None
            for c, r in D.items():
                if fnmatch.fnmatch(c, cc) and r.get('f') and ('3q' in cc or not re.search(r'(right|left)3q', c)): hit = (u, r); break
            if hit: break
        F, w, h = K.clip(hit[0], hit[1], int(k), 640)
        if n == 'sSword': fr = 1
        ink = [float((f[0][:, :, 3] / 255. * f[0][:, :, :3].max(2)).sum()) for f in F]; im = F[min(fr, len(F) - 1) if fr is not None else int(np.argmax(ink))][0]
    else:
        if n.startswith('b.'): s, x, y, w, h = K.BIT[n]; p = f'{K.A}/sx_{s}.png'; g = K.gray(K.rd(open(p if os.path.exists(p) else p[:-3] + 'webp', 'rb').read()))[y:y + h, x:x + w]; im = K.mask(g, 500, 0)
        else:
            e = next((q for q in K.EP if q.replace('_', '') == n), None)
            if e: im = K.mask(K.gray(K.rd(open(f'{K.A}/ep/{e}.webp', 'rb').read())), 640, 0)
            else: e = next(q for q in K.SX if q.replace('_', '') == n); p = f'{K.A}/sx_{e}.png'; p = p if os.path.exists(p) else p[:-3] + 'webp'; im = K.mask(K.gray(K.rd(open(p, 'rb').read())), 640, 1)
    CA[(n, fr)] = im; return im.copy()
def tint(im, c):
    r, g, b = COL[c]; v = im[:, :, 0].astype(np.float32) / 255; lo = np.array([b, g, r], np.float32) * .55; hi = np.array([b, g, r], np.float32); w = np.clip((v - .62) / .38, 0, 1)[:, :, None]; m = np.clip(v / .62, 0, 1)[:, :, None]
    o = lo * (.5 + .5 * m) * (1 - m) + hi * m; o = o * (1 - w * .75) + 255 * w * .75; return np.dstack([np.clip(o, 0, 255).astype(np.uint8), im[:, :, 3]])
def put(L, im, x, y, sz, rot, al):
    """L：預乘 float BGRA 圖層"""
    h, w = im.shape[:2]; k = sz / 100 * CW / max(h, w); a = im[:, :, 3:4].astype(np.float32) / 255; p = np.dstack([im[:, :, :3].astype(np.float32) * a, a * 255])
    if k < .6: p = cv2.resize(p, None, fx=k, fy=k, interpolation=cv2.INTER_AREA); h, w = p.shape[:2]; k = 1
    M = cv2.getRotationMatrix2D((w / 2, h / 2), -rot, k); M[0, 2] += x / 100 * CW - w / 2; M[1, 2] += y / 100 * CH - h / 2
    q = cv2.warpAffine(p, M, (CW, CH), flags=cv2.INTER_CUBIC if k > 1 else cv2.INTER_LINEAR, borderValue=(0, 0, 0, 0)); q = np.clip(q, 0, 255) * al; L *= 1 - q[:, :, 3:4] / 255; L += q
def layers(toks, seed):
    rnd = random.Random(seed); O = []
    def one(t):
        q = t.split(':'); n = q[0]; fr = None
        if '@' in n: n, fr = n.split('@'); fr = int(fr)
        f = lambda i, d: float(q[i]) if len(q) > i and q[i] else d
        O.append((n, fr, f(1, 50), f(2, 38), f(3, 86), f(4, 0), q[5] if len(q) > 5 else ''))
    for t in toks:
        m = re.match(r'(rain|ring|fan)\((.*)\)$', t)
        if not m: one(t); continue
        a = m.group(2).split(','); n = a[0]; N = int(a[1]); v = float(a[2]); s = float(a[3]); fl = a[4] if len(a) > 4 else ''
        for i in range(N):
            if m.group(1) == 'rain': u = (i + .5) / N; z = rnd.uniform(.6, 1.15); O.append((n, None, 12 + 76 * ((i * .618 + .2) % 1), 12 + 46 * u, s * z, v, fl + (',b' if z < .78 else '')))
            elif m.group(1) == 'ring': b = i / N * math.tau - math.pi / 2; O.append((n, None, 50 + v * math.cos(b), 38 + v * .72 * math.sin(b), s, math.degrees(b) + 90 if 'r' in fl.split(',') else math.degrees(b) if 'o' in fl.split(',') else 0, fl))
            else: b = (i / max(1, N - 1) - .5) * v; O.append((n, None, 50 + 26 * math.sin(math.radians(b)) * 1.0, 40 - 12 * math.cos(math.radians(b)) + 6, s, b, fl))
    return O
def plates():
    P = {}
    for f in ('valley', 'bamboo', 'h_shrine', 'sea', 'town'):
        p = os.path.join(R, f'tools/tkcard_plate/{f}.webp')
        if os.path.exists(p): P[f[0]] = cv2.imread(p); P[f[0].upper()] = P[f[0]][:, ::-1]
    return P
def card(id, pool, plate, toks, P):
    mul, glow = ENV[pool]; bg = P[plate].astype(np.float32) * np.array(mul[::-1], np.float32) * .82
    B = np.zeros((CH, CW, 4), np.float32); F = B.copy()
    for n, fr, x, y, s, r, fl in layers(toks, zlib.crc32(id.encode())):
        g = [q for q in fl.split(',') if q]; im = spr(n, fr); c = next((q[1:] for q in g if q[0] == 'c' and q[1:] in COL), None)
        if n not in SRC: im = tint(im, c or 'white')
        if 'g' in g: im = np.dstack([np.clip(im[:, :, :3].astype(np.float32) * 1.5 + 14, 0, 255).astype(np.uint8), im[:, :, 3]])
        if 'f' in g: im = im[:, ::-1]
        if 'v' in g: im = im[::-1]
        al = next((int(q[1:]) / 100 for q in g if re.match(r'a\d+$', q)), 1); put(B if 'b' in g else F, im, x, y, s, r, al * (.75 if 'b' in g else 1))
    B = cv2.GaussianBlur(B, (0, 0), 2.2)
    # 背後的光：招式圖自己的顏色糊開＋池的環境色
    sm = cv2.resize(B[:, :, :3] + F[:, :, :3], (CW // 8, CH // 8), interpolation=cv2.INTER_AREA); hal = cv2.resize(cv2.GaussianBlur(sm, (0, 0), 9), (CW, CH), interpolation=cv2.INTER_CUBIC); hal *= min(1, 120 / max(1, float(hal.max())))   # 白色招式不把整張底圖照白
    yy, xx = np.mgrid[0:CH, 0:CW].astype(np.float32); d = np.sqrt(((xx / CW - .5) / .52) ** 2 + ((yy / CH - .38) / .36) ** 2); rad = np.clip(1 - d, 0, 1) ** 1.5
    o = bg + hal * .62 + rad[:, :, None] * np.array(glow[::-1], np.float32) * .16
    o = 255 - (255 - np.clip(o, 0, 255)) * 1.0
    for L in (B, F): o = o * (1 - L[:, :, 3:4] / 255) + L[:, :, :3]
    # 亮部微微外溢、下方霧氣蓋住腳邊
    f8 = cv2.resize(np.clip(F[:, :, :3] - 120, 0, 255), (CW // 4, CH // 4), interpolation=cv2.INTER_AREA); o = o + cv2.resize(cv2.GaussianBlur(f8, (0, 0), 5), (CW, CH)) * .45
    fog = np.clip((yy / CH - .60) / .14, 0, 1)[:, :, None] * .78; o = o * (1 - fog) + (bg * 1.05 + hal * .25) * fog
    vg = 1 - .34 * np.clip(d - .85, 0, 1)[:, :, None]; return np.clip(o * vg, 0, 255).astype(np.uint8)
def main(ids=None, out=None):
    src(); P = plates(); pool = {}
    for m in re.finditer(r"^  m\('(\w+)', '[^']*', '([^']*)'", open(os.path.join(R, 'js/436_tk_skillcards.js'), encoding='utf8').read(), re.M): pool[m.group(1)] = m.group(2)
    n = tot = 0
    for ln in open(os.path.join(R, 'tools/tkcard_list.txt'), encoding='utf8'):
        q = ln.split('#')[0].split()
        if len(q) < 3 or (ids and q[0] not in ids): continue
        try: im = card(q[0], pool[q[0]], q[1], q[2:], P)
        except Exception as e: print('錯', q[0], repr(e)); continue
        p = os.path.join(out or OUT, f'm_{q[0]}.webp'); cv2.imwrite(p, cv2.resize(im, (400, 562), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 84]); n += 1; tot += os.path.getsize(p)
    print(n, '張卡面', round(tot / 1e6, 2), 'MB')
if __name__ == '__main__': main(set(sys.argv[2].split(',')) if len(sys.argv) > 2 else None, sys.argv[1] if len(sys.argv) > 1 else None)
