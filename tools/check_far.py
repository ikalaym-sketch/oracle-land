# 發佈前檢查：分三個倉庫的素材（規則在 js/00_core.js 的 G.far，這裡讀同一條規則，不另外寫）
#   1 主倉庫不可以還有「應該在第二個倉庫」的檔案；第二個倉庫不可以有規則以外的檔案
#   2 圖集索引（units／bosses／enemies／npcs／partners…）用到的每一頁，都要找得到：素材包、主倉庫或第二個倉庫
#   3 146_bgm 用到的音樂都要在第二個倉庫
#   4 三個網站各自的大小（上限 1 GB）
#   5 第二、第三個倉庫要已經推上去（沒推＝網站上缺圖）
#   6 壓縮圖清單 a/az.json 列的每一張都要在第二或第三個倉庫
import re, json, os, sys, glob, subprocess
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); FAR, FAR2 = '../oracle-land-assets', '../oracle-land-az'; bad = []
for F in (FAR, FAR2):
    if not os.path.isdir(F + '/a'): sys.exit('找不到倉庫：' + os.path.abspath(F))
src = open('js/00_core.js', encoding='utf-8').read(); m = re.search(r'FAR_RE = /(.+?)/;', src); RX = re.compile(m.group(1).replace('\\/', '/'))
def walk(r): return [os.path.relpath(os.path.join(d, f), r).replace(os.sep, '/') for d, _, fs in os.walk(os.path.join(r, 'a')) for f in fs]
main, far, far2 = set(walk('.')), set(walk(FAR)), set(walk(FAR2)); PK = json.load(open('a/packs.json', encoding='utf-8'))
bad += ['主倉庫還有應該搬走的：' + f for f in sorted(main) if RX.match(f)][:10]; bad += ['第二個倉庫有規則以外的：' + f for f in sorted(far) if not RX.match(f)][:10]
bad += ['第三個倉庫有規則以外的：' + f for f in sorted(far2) if not f.startswith('a/az/') or RX.match(f)][:10]
for q in (json.load(open('a/az.json', encoding='utf-8'))['n'] if os.path.exists('a/az.json') else []):
    f = 'a/az/' + re.sub(r'\.\w+$', '.az', q); f in (far if RX.match(f) else far2) or bad.append('缺壓縮圖 ' + f)
n = 0
def need(p, who):
    global n; n += 1
    if p in PK: return
    if RX.match(p): p in far or bad.append('第二個倉庫缺 ' + p + '（' + who + '）')
    elif p not in main: bad.append('主倉庫缺 ' + p + '（' + who + '）')
for f in sorted(glob.glob('a/p/*.json')):
    try: j = json.load(open(f, encoding='utf-8'))
    except Exception as e: bad.append(f + ' 讀不了 ' + str(e)); continue
    if not isinstance(j, dict): continue
    for k, u in ([('', j)] if isinstance(j.get('pages'), list) else j.items()):
        if isinstance(u, dict) and isinstance(u.get('pages'), list):
            for p in u['pages']:
                if isinstance(p, str): need('a/p/' + p, os.path.basename(f) + ' ' + k)
b = open('js/146_bgm.js', encoding='utf-8').read(); T = set(re.findall(r"'([a-z][a-z0-9_]+)'", b[b.index('const TOWN'):b.index('/* 場景 → 區域鍵')])) | {'sakuya', 'epicbattle', 'battlefield5', 'raid'}; have = {f for f in far if f.startswith('a/bgm/')}
for t in sorted(T):
    if not any(f in have for f in ('a/bgm/bgm_%s_loop.ogg' % t, 'a/bgm/bgm_%s.ogg' % t)) and not re.match(r'^(hub_|[TW]_)', t): bad.append('缺音樂 ' + t)
sz = lambda r: sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(r) if '/.git' not in d.replace(os.sep, '/') for f in fs) / 1e6
A, B, C = sz('.'), sz(FAR), sz(FAR2); [bad.append('%s 網站 %d MB，超過 1000 MB' % (k, v)) for k, v in (('主', A), ('第二', B), ('第三', C)) if v > 1000]
for F, k in ((FAR, '第二'), (FAR2, '第三')):
    g = lambda *a: subprocess.run(['git', '-C', F, *a], capture_output=True, text=True).stdout.strip()
    if g('status', '--porcelain'): bad.append(k + '個倉庫有還沒提交的檔案')
    if g('rev-parse', 'HEAD') != g('rev-parse', 'origin/main'): bad.append(k + '個倉庫還沒推上去')
print('主網站 %d MB、第二網站 %d MB、第三網站 %d MB；圖頁 %d 張、第二 %d 檔、第三 %d 檔' % (A, B, C, n, len(far), len(far2)))
if bad: print('FAR FAIL\n- ' + '\n- '.join(bad[:30])); sys.exit(1)
print('FAR OK')
