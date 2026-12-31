# 依 js/manifest.json 重寫載入區：index.html＝打包後的 b/*.js（tools/bundle.js）；test.html＝js/*.js 一檔一檔（方便除錯）。只換這一段，其他不動
import re, json, sys, subprocess
M = json.load(open('js/manifest.json', encoding='utf8')); on = [x for x in M['files'] if x.get('on', True)]
r = subprocess.run(['node', 'tools/bundle.js'], capture_output=True, text=True)
if r.returncode: sys.exit(r.stderr or r.stdout)
print(r.stdout.strip()); P = json.load(open('b/packs.json'))
B = {'index.html': '\n'.join('<script src="%s?v=%s"></script>' % (p['f'], p['v']) for p in P), 'test.html': '<script src="b/data.js?v=%s"></script>\n' % P[0]['v'] + '\n'.join('<script src="js/%s?v=%s"></script>' % (x['f'], x['ver']) for x in on)}
RX = r'<script src="(?:js|b)/'
for h in B:
    t = open(h, encoding='utf8').read(); m = re.search(r'(%s[^\n]*</script>\n?)+' % RX, t)
    if not m: sys.exit('找不到載入區：' + h)
    if len(re.findall(RX, t)) != len(re.findall(RX, m.group(0))): sys.exit('載入區不連續：' + h)
    t2 = t[:m.start()] + B[h] + '\n' + t[m.end():]
    if h == 'test.html' and '<script>G.MODRUN()</script>' not in t2: t2 = t2.replace(B[h] + '\n', B[h] + '\n<script>G.MODRUN()</script>\n')   # 打包版在 ui 包結尾呼叫
    if t2 != t: open(h, 'w', encoding='utf8').write(t2)
    print(h, 'ok', len(re.findall(RX, t2)))
