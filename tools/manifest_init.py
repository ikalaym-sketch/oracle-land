# 一次性：由 index.html 的載入順序＋清冊（/tmp/inv/rows.json）建立 js/manifest.json
import re, json, sys
order = re.findall(r'<script src="js/([^"?]+)\?v=([^"]+)"', open('index.html', encoding='utf8').read())
rows = {r['f']: r for r in json.load(open(sys.argv[1], encoding='utf8'))}
M = {'_說明': 'JS 載入清單：順序即載入順序；on=false 不載入（檔案保留在 js/ 或 js/_off/）。ver＝此檔最後修改的發佈版本。index.html／test.html 的載入區由 tools/gen_index.py 依此產生。',
     'files': []}
for f, v in order:
    r = rows.get(f, {})
    M['files'].append({'f': f, 'on': True, 'area': r.get('cat', ''), 'ver': v, 'purpose': r.get('pur', '')})
json.dump(M, open('js/manifest.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(len(M['files']))
