# ==========================================================================
# 檔案    : tools/mk_az.py
# 版本    : r3.881.0
# 說明    : 把角色、妖怪、頭目、武器、特效的圖集轉成顯示卡直接能讀的壓縮圖（ASTC 4×4），放第三個倉庫 oracle-land-az 的 a/az/（外傳的、終章頭目的放第二個倉庫，規則跟 js/00_core.js 的 G.far 一樣），清單寫在 a/az.json。
#           ・手機顯示卡直接用這種格式：顯示卡記憶體是原圖的 1/4，也不用在手機上解圖。原本的 webp 都留著，不支援的裝置照用。
#           ・一個檔＝整包 zlib：[檔頭 40 位元組][四分之一大的透明度][64×64 顏色][圖塊…]。透明度給腳底陰影、顏色給特效當燈用，先在這裡算好，手機不用再讀原圖。
#           ・原圖沒改就跳過（檔頭記原圖的 crc32）。不放大、不縮小、不調色。
# 用法    : python3 tools/mk_az.py            有新圖、改過的圖才做
#           python3 tools/mk_az.py --check    只檢查清單和檔案對不對得上（發版時用）
# 需要    : pip install astc-encoder-py numpy pillow
# ==========================================================================
import os, re, sys, json, zlib, struct, argparse
from multiprocessing import Pool
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ap = argparse.ArgumentParser(); ap.add_argument('--check', action='store_true'); ap.add_argument('--fmt', default='astc'); ap.add_argument('--root', default=ROOT); ap.add_argument('--far', default=None); ap.add_argument('--out', default=None); ap.add_argument('--list', default=None); ap.add_argument('--idx', default=None); ap.add_argument('--only', default=None); ap.add_argument('-j', type=int, default=2)
A = ap.parse_args(); R = os.path.abspath(A.root); FAR = os.path.abspath(A.far or os.path.join(R, '../oracle-land-az')); OUT = os.path.abspath(A.out or os.path.join(FAR, 'a/az')); IDX = os.path.abspath(A.idx or os.path.join(R, 'a/az.json'))
# 哪些圖要做：人物、妖怪、頭目、武器、造型、夥伴、共用特效；索引（a/p/*.json）沒用到的舊圖不做。順序＝先做最常看到的
ORDER = [r'^n_', r'^g/w_', r'^(?:fx|x2|x3|rg|ob|pr|rest)_', r'^e_', r'^p_', r'^soma/', r'^b_', r'^sk_', r'^j_', r'^tk_']
WANT = re.compile(A.only or '|'.join(ORDER)); ALWAYS = re.compile(r'^(?:fx_wx|x3_ic|ob_hk\w*)\.webp$')      # 後者：程式直接指定檔名、不在索引裡
MIPS = re.compile(r'^(?:fx_|x2_|x3_|rg_|ob_|pr_)')      # 會被縮很小畫的：附縮小版（跟原本一樣）
MAGIC = 0x315A414F; HEAD = struct.Struct('<10I')          # 標記、原寬高、補齊後寬高、層數、透明度寬高、原圖 crc32、保留
PACKS = json.load(open(os.path.join(R, 'a/packs.json'), encoding='utf-8'))

def used():
    o = set()
    for d, _, fs in os.walk(os.path.join(R, 'a/p'), followlinks=True):
        for f in fs:
            if not f.endswith('.json'): continue
            try: j = json.load(open(os.path.join(d, f), encoding='utf-8'))
            except Exception: continue
            if isinstance(j, dict):
                for u in ([j] if isinstance(j.get('pages'), list) else j.values()):
                    if isinstance(u, dict) and isinstance(u.get('pages'), list): o.update(p for p in u['pages'] if isinstance(p, str))
    return o
def sources():
    o = {}; U = used(); ok = lambda n: n.endswith('.webp') and WANT.match(n) and (n in U or n[2:] in U or ALWAYS.match(n))
    for d0 in (os.path.join(R, 'a/p'), os.path.join(R, '../oracle-land-assets/a/p')):      # 主倉庫（主線、守護之龍）、第二個倉庫（外傳、終章）
        for d, _, fs in os.walk(d0, followlinks=True):
            for f in fs:
                n = os.path.relpath(os.path.join(d, f), d0).replace(os.sep, '/')
                if ok(n): o[n] = (os.path.join(d, f), 0, 0)
    for k, v in PACKS.items():
        if k.startswith('a/p/') and ok(k[4:]): o[k[4:]] = (os.path.join(R, v[0]), v[1], v[2])
    if A.list: L = set(open(A.list, encoding='utf-8').read().split()); o = {k: v for k, v in o.items() if k in L}
    return o
def raw(s):
    with open(s[0], 'rb') as f: f.seek(s[1]); return f.read(s[2] or -1)
OUT2 = OUT if A.out else os.path.join(R, '../oracle-land-assets/a/az'); SZ = re.compile(r'^(?:b_sz|[a-z0-9]+_(?:ol|gd|vp|ts))[_.0-9]')
def outp(n): return os.path.join(OUT2 if SZ.search(n) else OUT, re.sub(r'\.\w+$', '.az', n))
def head(p):
    try:
        with open(p, 'rb') as f: return HEAD.unpack(zlib.decompressobj().decompress(f.read(400), HEAD.size))
    except Exception: return None

def enc(px, fmt):
    h, w = px.shape[:2]
    if fmt == 'bc7': import etcpak; return etcpak.compress_bc7(px.tobytes(), w, h, etcpak.BC7CompressBlockParams())   # 只有電腦測試用
    import astc_encoder as E
    c = E.ASTCContext(E.ASTCConfig(E.ASTCProfile.LDR, 4, 4, 1, 60)); return c.compress(E.ASTCImage(E.ASTCType.U8, w, h, 1, px.tobytes()), E.ASTCSwizzle.from_str('RGBA'))
def one(job):
    import io, numpy as np; from PIL import Image
    n, s, crc = job; im = Image.open(io.BytesIO(raw(s))).convert('RGBA'); a = np.asarray(im).astype(np.uint16); h, w = a.shape[:2]; al = a[..., 3:4]
    W, H = (w + 3) // 4 * 4, (h + 3) // 4 * 4; px = np.zeros((H, W, 4), np.uint8); px[:h, :w] = np.concatenate([(a[..., :3] * al + 127) // 255, al], 2)
    pm = Image.fromarray(px[:h, :w].copy(), 'RGBA').convert('RGBA')
    ch = [Image.fromarray(px[:h, :w, i].copy()) for i in range(4)]; aw, ah = max(1, round(w / 4)), max(1, round(h / 4)); small = np.asarray(ch[3].resize((aw, ah), Image.BOX))
    f = np.stack([np.asarray(c.resize((64, 64), Image.BOX)) for c in ch], 2).astype(np.float32); fa = np.maximum(f[..., 3:4], 1e-3); f[..., :3] = np.minimum(255, f[..., :3] * 255 / fa); f = np.where(f[..., 3:4] > 0, f, 0).round().astype(np.uint8)
    lv = 1; body = [enc(px, A.fmt)]
    if MIPS.match(n):
        q = [Image.fromarray(px[..., i].copy()) for i in range(4)]
        for l in range(1, 4):
            lw, lh = max(1, W >> l), max(1, H >> l)
            if lw < 8 or lh < 8: break
            m = np.stack([np.asarray(c.resize((lw, lh), Image.BOX)) for c in q], 2); bw, bh = (lw + 3) // 4 * 4, (lh + 3) // 4 * 4
            if (bw, bh) != (lw, lh): z = np.zeros((bh, bw, 4), np.uint8); z[:lh, :lw] = m; z[lh:, :lw] = m[-1:]; z[:, lw:] = z[:, lw - 1:lw]; m = z
            body.append(enc(m, A.fmt)); lv += 1
    d = zlib.compress(HEAD.pack(MAGIC, w, h, W, H, lv, aw, ah, crc, 0) + small.tobytes() + f.tobytes() + b''.join(body), 9)
    p = outp(n); os.makedirs(os.path.dirname(p), exist_ok=True); open(p + '.tmp', 'wb').write(d); os.replace(p + '.tmp', p); return n, len(d), W * H

def main():
    S = sources(); todo = []; bad = []
    for n, s in sorted(S.items()):
        c = zlib.crc32(raw(s)); h = head(outp(n))
        if not h or h[0] != MAGIC or h[8] != c: todo.append((n, s, c))
    if A.check:
        J = set(json.load(open(IDX, encoding='utf-8'))['n']) if os.path.exists(IDX) else set(); bad = [t[0] for t in todo]
        if bad: print('壓縮圖沒做或過期 %d 張：%s' % (len(bad), bad[:6]))
        if J != set(S): print('清單對不上：', sorted(J ^ set(S))[:6]); bad.append('')
        sys.exit(1 if bad else 0)
    tot = 0; todo.sort(key=lambda t: next((i for i, q in enumerate(ORDER) if re.match(q, t[0])), 99))
    if todo:
        with Pool(A.j) as P:
            for i, (n, b, _) in enumerate(P.imap_unordered(one, todo), 1):
                tot += b
                if i % 25 == 0 or i == len(todo): print('%d/%d 累計 %.0f MB' % (i, len(todo), tot / 1e6), flush=True)
    keep = {outp(n) for n in S}
    for q in {OUT, OUT2}:
        for d, _, fs in os.walk(q):
            for f in fs:
                p = os.path.join(d, f)
                if p.endswith('.az') and p not in keep: print('多出來的（原圖已不在）：', p)
    os.makedirs(os.path.dirname(IDX), exist_ok=True); json.dump({'f': A.fmt, 'n': sorted(S)}, open(IDX, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':')); print('共 %d 張，這次做 %d 張' % (len(S), len(todo)))
main()
