#!/usr/bin/env python3
# 編號檢查（rel.sh 會跑，有漏就不發佈）：台詞的說話人、站在地圖上的人、物件圖，都要在編號表裡
# 用法：python3 tools/check_id.py [遊戲資料夾]   編號表：data/table/202_ids.json（人物）、a/objid.json（物件圖）
import json, re, glob, os, sys
R = sys.argv[1] if len(sys.argv) > 1 else '.'
P = lambda *a: os.path.join(R, *a)
load = lambda p: json.load(open(p, encoding='utf8'))
T = load(P('data/table/202_ids.json')); D = load(P('data/table/05_dialog.json')); JS = {os.path.basename(f): open(f, encoding='utf8').read() for f in glob.glob(P('js/*.js'))}
bad = []
# 一、有登記的編號、名字：202_ids ＋ 05 的半身像表 ＋ 各篇自己補登記的（'名字': '編號' 那幾張表）
ids, names = set(T['NOBUST']) | set(T['FORM']), set(T['NOBUST'].values()) | set(T['ALIAS'])
for k in ('BN', 'BN_DJ'): ids |= set(D[k].values()); names |= set(D[k])
F = load(P('data/table/349_sz_folk.json')); ids |= set(F['CH']); names |= set(F['CH'].values())   # 終章的人
for f, t in JS.items():
    if re.match(r'4\d\d_tk', f): continue
    for n, i in re.findall(r"'([\u4e00-\u9fff・]+)': '([a-z]\w+)'", t): names.add(n); ids.add(i)
    for i, n in re.findall(r"\b([a-z]\w+): '([\u4e00-\u9fff・]+)'", t):
        if f in ('225_gaiden.js', '348_sz_maps.js', '350_sz_story.js', '351_sz_story2.js'): ids.add(i); names.add(n)
    for i, n in re.findall(r"reg\('(\w+)', '([^']+)'", t) + re.findall(r"ID\.CH\.(\w+) = \{ id: '\w+', n: '([^']+)'", t): ids.add(i); names.add(n)
    LS = t.split('\n')
    for j, l in enumerate(LS):   # [[編號, 名字], …] 再登記進 ID.CH 的（同一行或下一行）
        m = re.search(r"const id = '(\w+_)' \+ k; ID\.CH", l)   # 前綴＋代號 那種（器魂）
        if m: ids |= {m.group(1) + k for k in re.findall(r"\b(\w+): '[\u4e00-\u9fff]", ''.join(LS[max(0, j - 3):j + 1]))}
        if 'ID.CH' in l or 'reg(' in l or (j + 1 < len(LS) and 'ID.CH[id]' in LS[j + 1]):
            for i, n in re.findall(r"\['([a-z]\w+)', '([\u4e00-\u9fff・]+)'", l): ids.add(i); names.add(n)
for k in list(T['FACE']) + list(T['SZ']) + list(T['ALIAS'].values()):
    if k not in ids: bad.append('202_ids：FACE／SZ／ALIAS 寫了沒登記的編號 ' + k)
# 二、不用人物編號的：妖怪（用妖怪編號 Y）、只有聲音和影子的
yk = set(re.findall(r'^\d+\|([^|]+)\|', JS['205_yskill.js'], re.M)) | set(re.findall(r'[a-z]\w+:([\u4e00-\u9fff]{1,6})', '\n'.join(re.findall(r'^\d+\|.*$', JS['205_yskill.js'], re.M)))); VOICE = re.compile(r'聲音?$|^？+$|^回聲$|^影子$|^茶壺$')
YK2 = {'開明獸', '朱厭', '帝江', '鮫人', '亡者戰士', '怨靈兵', '水妖', '骷髏兵', '鷹身女妖', '赤鬼', '狸', '相柳'}
free = lambda n: n in yk or n in YK2 or bool(VOICE.search(n))
# 三、台詞：每一句的說話人
A = re.compile(r'^[a-z][a-z0-9_]*(\|.*)?$'); n9 = 0
def lines(o):
    if isinstance(o, list):
        if len(o) >= 2 and isinstance(o[0], str) and isinstance(o[1], str): yield o[0]
        else:
            for x in o: yield from lines(x)
    elif isinstance(o, dict):
        if 'text' in o and not o.get('c'): yield o.get('who', '')
        for k, v in o.items():
            if k not in ('who', 'text'): yield from lines(v)
for f in sorted(glob.glob(P('data/text/*.json'))):
    b = os.path.basename(f)
    for w in lines({k: v for k, v in load(f).items() if k != '_註'}):
        if not w: continue
        n9 += 1
        if A.match(w):
            if w.split('|')[0] not in ids: bad.append('%s：台詞的編號沒登記 %s' % (b, w))
        elif not free(w): bad.append('%s：台詞只寫名字、沒寫編號 %s' % (b, w))
# 三之二、程式裡直接寫的台詞：有編號的人不能只寫名字（頭上跳的數字、招式名不算，名字沒登記）
H9 = r"([\u4e00-\u9fff][\u4e00-\u9fff・，、]{0,13})"
for f, t in JS.items():
    if re.match(r'4\d\d_tk', f): continue
    for j, l in enumerate(t.split('\n')):
        if l.lstrip().startswith(('*', '//')): continue
        for n in re.findall(r"(?<![\w.])(?:say|W)\('" + H9 + r"'[,)]", l) + re.findall(r"who: ?'" + H9 + r"',? ?(?:pid: ?[^,{}]{1,30}, ?)?text\b", l):
            n9 += 1
            if n in names and not free(n): bad.append('%s 第 %d 行：台詞只寫名字、沒寫編號 %s' % (f, j + 1, n))
# 三之三、居民閒聊（talk.json）：誰說的＝身分（英文）或 @編號
K9 = load(P('a/text/talk.json'))
for w in [x[0] for x in K9['r']] + [n for x in K9['c'] for n in x[0]] + ['@' + n for x in K9['r'] for n in re.findall(r'@([^|｜]+)\|', x[7])]:
    n9 += 1
    if w[:1] == '@':
        for i in w[1:].split('|'):
            if i not in ids: bad.append('a/text/talk.json：編號沒登記 ' + i)
    elif re.search('[\u4e00-\u9fff]', w): bad.append('a/text/talk.json：只寫名字、沒寫編號 ' + w)
# 四、站在地圖上的人：名字有登記，或人物圖的編號有登記
def man(n, u, pid, b):
    if pid in ids or n in names or re.sub(r'^n_(t_)?', '', u) in ids or u.startswith('n_a_') or free(n): return
    bad.append('%s：站在地圖上的人沒有編號 %s（%s）' % (b, n, u))
m9 = 0
for f, t in JS.items():
    if re.match(r'4\d\d_tk', f): continue
    for m in re.finditer(r"u: ?'(n_[a-z0-9_]+)'[^{}]{0,60}?name: ?'([^']+)'([^{}]{0,80})", t):
        q = re.search(r"pid: ?'(\w+)'", m.group(3)); man(m.group(2), m.group(1), q and q.group(1), f); m9 += 1
    for m in re.finditer(r"S\.who\('(n_[a-z0-9_]+)', ?'([^']+)'([^\n]{0,60})", t):
        q = re.search(r"pid: ?'(\w+)'", m.group(3)); man(m.group(2), m.group(1), q and q.group(1), f); m9 += 1
for x in F['STAY']: man(x[2], x[1], x[8] if len(x) > 8 else None, '349_sz_folk STAY ' + x[0]); m9 += 1
for x in F['POST']: man(x[2], x[1], None, '349_sz_folk POST ' + x[0]); m9 += 1
# 五、物件圖
O = load(P('a/objid.json')); fs = [os.path.basename(f)[:-5] for f in glob.glob(P('a/p/objs/*.webp'))]
for n in sorted(fs):
    if n not in O: bad.append('a/objid.json：物件圖沒有編號 ' + n)
seen = {}
for k, v in O.items():
    if v[0] in seen: bad.append('a/objid.json：編號重複 %s（%s、%s）' % (v[0], seen[v[0]], k))
    seen[v[0]] = k
bad = sorted(set(bad))
print('編號檢查：台詞 %d 句、站在地圖上的人 %d 筆、物件圖 %d 張，漏 %d' % (n9, m9, len(fs), len(bad)))
for b in bad[:60]: print('  -', b)
sys.exit(1 if bad else 0)
