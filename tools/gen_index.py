# 依 js/manifest.json 重寫 index.html、test.html 的 <script src="js/..."> 區塊（只換這一段，其他不動）
import re, json, sys
M = json.load(open('js/manifest.json', encoding='utf8'))
def block(): return '\n'.join('<script src="js/%s?v=%s"></script>' % (x['f'], x['ver']) for x in M['files'] if x.get('on', True))
for h in ['index.html', 'test.html']:
    t = open(h, encoding='utf8').read()
    m = re.search(r'(<script src="js/[^\n]*</script>\n?)+', t)
    if not m: sys.exit('找不到載入區：' + h)
    if len(re.findall(r'<script src="js/', t)) != len(re.findall(r'<script src="js/', m.group(0))): sys.exit('載入區不連續：' + h)
    t2 = t[:m.start()] + block() + '\n' + t[m.end():]
    if t2 != t: open(h, 'w', encoding='utf8').write(t2)
    print(h, 'ok', len([x for x in M['files'] if x.get('on', True)]))
