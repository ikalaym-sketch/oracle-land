# 發佈時更新「有改到的檔」的檔頭版本行：版本 : rX (今天日期)　說明；原本那行降為「舊版」，舊版最多留 5 行（更早的看 git）
import re, sys, datetime
def today(): return (datetime.datetime.utcnow() + datetime.timedelta(hours=8)).strftime('%Y-%m-%d')
def hdr(p, ver, note):
    L = open(p, encoding='utf8').read().split('\n')
    for i, l in enumerate(L[:12]):
        m = re.match(r'^(\s*\*\s*)(Version|版本)(\s*:\s*)(.*)$', l)
        if not m: continue
        pre, key, sep, rest = m.groups()
        if rest.startswith(ver + ' ') or rest == ver: return True
        L[i] = pre + key + sep + ver + '  (' + today() + ')　' + note
        L.insert(i + 1, pre + '舊版' + ('   ' if key == 'Version' else '') + sep + rest)
        j = i + 1; n = 0
        while j < len(L) and re.match(r'^\s*\*\s*舊版', L[j]):
            n += 1
            if n > 5: del L[j]; continue
            j += 1
        open(p, 'w', encoding='utf8').write('\n'.join(L)); return True
    return False
if __name__ == '__main__':
    ver, note = sys.argv[1], sys.argv[2]
    for p in sys.argv[3:]:
        if not hdr(p, ver, note): print('檔頭沒有版本行（未更新）：', p)
