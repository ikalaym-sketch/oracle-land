# 卡池設計文件（Tenka_Cards.md、Tenka_Card_Index.md）→ a/tk/cards.json（天下爭霸招式卡唯一正式資料）
# 用法：python3 -I tools/cards_build.py <Tenka_Cards.md> <Tenka_Card_Index.md> <out.json>
import sys, re, json
CM, IX, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
cm = open(CM, encoding='utf8').read().split('\n'); ix = open(IX, encoding='utf8').read().split('\n')
cell = lambda l: [c.strip() for c in l.strip().strip('|').split('|')]
strip_mark = lambda s: re.sub(r'^[▫▪]\s*', '', s)
def lv(v):   # '100%'→1.0、'3刺'→3、'0.5身'→0.5、'45度'→45；其他文字原樣
    m = re.match(r'^([\d.]+)\s*(%|刺|發|段|人|身|度|秒|跳|波|次|體|枚|道|層|格|隻|個|倍)?(.*)$', v)
    if not m: return v
    n = float(m.group(1)); u = m.group(2) or ''; rest = m.group(3)
    if u == '%': n = round(n / 100, 4)
    return {'v': n, 'u': u, 't': rest} if rest else ({'v': n, 'u': u} if u and u != '%' else n)
cards = {}
cat = None
for i, l in enumerate(cm):
    m = re.match(r'^## (\d\d)　(\S+)　／　第', l)
    if m: cat = m.group(1); catn = m.group(2); continue
    if l.startswith('|') and cat and re.match(r'^\|\s*\d{5}\s', l):
        c = cell(l)
        if len(c) < 8: continue
        code, name = c[0].split(' ', 1)
        pool, tag = (c[1].split('／') + [''])[:2]
        cards[code] = {'k': code, 'n': name.strip(), 'cat': cat, 'catn': catn, 'pool': 'ult' if pool.startswith('奧義') else ('ex' if '排除' in pool else 'n'), 'pl': pool, 'tag': tag,
                       'cd': float(c[2]) if re.match(r'^[\d.]+$', c[2]) else c[2], 'up': c[3], 'L': [lv(c[4]), lv(c[5]), lv(c[6])], 'rule': c[7]}
# 用途（可抽／僅原配／待適配／排除）與適用名單：對照冊第三節
sec = None; hdr = ''
for l in ix:
    if l.startswith('## '): sec = l[3]
    if l.startswith('|編號|'): hdr = l
    if sec == '三' and hdr.startswith('|編號|原角色|') and re.match(r'^\|\s*[▫▪]\s*\d{5}\|', l):   # 原招來源：角色、來源鍵、JS、動作、特效、命中 tick
        c = cell(l); code = strip_mark(c[0]); d = cards.setdefault(code, {'k': code, 'missing_spec': 1})
        d['srcs'] = d.get('srcs', []) + [{'who': c[1], 'n': c[2], 'key': c[3], 'js': c[4], 'clips': c[5], 'fx': c[6], 'tick': c[7], 'chk': c[8]}]; continue
    if sec == '三' and hdr.startswith('|編號|PDF 頁|') and re.match(r'^\|\s*[▫▪]\s*\d{5}\|', l):
        c = cell(l); code = strip_mark(c[0])
        d = cards.setdefault(code, {'k': code, 'n': c[2], 'missing_spec': 1})
        d['use'] = c[5]; d['who'] = [x for x in re.split('[、,]', c[7]) if re.match(r'^\d{3}$', x)]; d['own'] = [x for x in re.split('[、,]', c[8]) if re.match(r'^\d{3}$', x)]
        if c[9] and c[9] != '—': d['lim'] = c[9]
# 武將：對照冊第二節
heroes = []; cur = None
for l in ix:
    m = re.match(r'^### (\d{3})　(.+?)　／　PDF (\d+)', l)
    if m: cur = {'no': m.group(1), 'n': m.group(2), 'start': [], 'pool': {'main': {'n': [], 'u': []}, 'sub': {'n': [], 'u': []}}, 'src': {}}; heroes.append(cur); continue
    if l.startswith('## 三'): cur = None
    if not cur: continue
    m = re.match(r'^圖集 (\S+)　｜　主副 (.+?)／(.+?)　｜　(.+?)　｜　隱藏候選 (.+)$', l)
    if m: cur['at'] = m.group(1); cur['main'] = m.group(2); cur['sub'] = [x for x in re.split('、', m.group(3)) if x and x != '無']; cur['uKind'] = m.group(4); cur['hid'] = [] if m.group(5).strip() == '無' else re.split('、', m.group(5).strip()); continue
    if re.match(r'^\|\s*[▫▪]\s*(起手一|起手二|奧義 ×3)\|', l):
        c = cell(l); slot = strip_mark(c[0]); e = {'slot': {'起手一': 's1', '起手二': 's2', '奧義 ×3': 'u'}[slot], 'n': c[1], 'up': c[2], 'L': [lv(c[3]), lv(c[4]), lv(c[5])], 'src': c[6], 'ref': c[7] if len(c) > 7 else ''}
        mm = re.match(r'^(\d{5})\s', c[6]); e['code'] = mm.group(1) if mm else None
        cur['start'].append(e); continue
    if re.match(r'^\|\s*[▫▪]\s*(S[1-4]|U)\|', l):
        c = cell(l); cur['src'][strip_mark(c[0])] = {'n': c[1], 'clip': c[2], 'ty': c[3], 'cd': c[4], 'fx': c[5].replace('／', '|')}; continue
    m = re.match(r'^\|\s*[▫▪]\s*(主|副)・(.+?)\|(一般|奧義)\|(.*)\|$', l)
    if m:
        ks = re.findall(r'(\d{5})\s', m.group(4) + ' '); cur['pool']['main' if m.group(1) == '主' else 'sub']['n' if m.group(3) == '一般' else 'u'] += ks; continue
# 固有普攻：配池文件「普攻 NNN」頁
atk = {}; cur = None
for i, l in enumerate(cm):
    m = re.match(r'^## 普攻 (\d{3})　(\S+)　(\S+)路徑', l)
    if m: cur = atk[m.group(1)] = {'n': m.group(2), 'path': m.group(3)}; continue
    if not cur: continue
    m = re.match(r'^### 提案　(\S+?)・(\S+)　／　第三擊調整(.+?)　／　(.+)$', l)
    if m: cur['rg'] = m.group(1) == '遠距'; cur['shape'] = m.group(2); cur['h3'] = m.group(3); cur['per'] = m.group(4); continue
    m = re.match(r'^\|\s*[▫▪]\s*(動作|特效|I　Lv1|II　Lv15|III　Lv30)\|(.*)\|$', l)
    if m: cur[{'動作': 'act', '特效': 'fx', 'I　Lv1': 'L1', 'II　Lv15': 'L2', 'III　Lv30': 'L3'}[m.group(1)]] = cell(m.group(2))
    if l.startswith('**原名冊**'): cur['keys'] = l.replace('**原名冊**', '').strip()
for h in heroes:
    if h['no'] in atk: h['atk'] = atk[h['no']]
# 卡名裡混了內部鍵（英文）：改成中文名
RN = {'24001': '拔刀擊昏', '18112': '火花近擊', '13080': '咆哮・火星', '13081': '咆哮・浪濤', '18070': '管狐分裂'}
for k, v in RN.items():
    if k in cards: cards[k]['n'] = v
for h in heroes:
    for e in h['start']:
        if e['n'] == 'fox_split・分裂': e['n'] = '管狐分裂'
# 原號 → 現代表（第五節來源鏈）：起手的原號換成現行卡鍵
alias = {}; sec = None
for l in ix:
    if l.startswith('## '): sec = l[3]
    if sec == '五' and re.match(r'^\|\s*[▫▪]\s*\d{5}\|', l):
        c = cell(l); a, rep = strip_mark(c[0]), c[3]
        if re.match(r'^\d{5}$', rep) and a != rep: alias[a] = rep
for h in heroes:
    for e in h['start']:
        if e.get('code') and e['code'] not in cards and alias.get(e['code']) in cards: e['orig'] = e['code']; e['code'] = alias[e['code']]
# 秘傳攔截
ban = set(re.findall(r'\d{5}', '\n'.join(l for l in ix if re.match(r'^\|\s*[▫▪]\s*蒼真・', l))))
for d in cards.values():   # 執行時用不到的追溯欄位拿掉（設計文件仍是來源）
    d.pop('pl', None); d.pop('own', None); d.pop('who', None); d.pop('missing_spec', None)
    if 'srcs' in d: d['srcs'] = [{'key': x['key'], 'clips': x['clips'], 'fx': x['fx']} for x in d['srcs']]
for h in heroes:
    for e in h['start']: e.pop('ref', None)
out = {'_說明': '天下爭霸招式卡唯一正式資料（由 tools/cards_build.py 從卡池設計文件轉出，勿手改）。cards：卡鍵→規格；heroes：名冊序號順序', 'ban': sorted(ban), 'cards': cards, 'heroes': heroes}
json.dump(out, open(OUT, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
# 核對
from collections import Counter
uses = Counter(c.get('use', '?') for c in cards.values()); pools = Counter(c.get('pool', '?') for c in cards.values() if c.get('use') != '排除')
print('cards', len(cards), 'use', dict(uses), 'pool', dict(pools), 'nospec', sum(1 for c in cards.values() if c.get('missing_spec')))
print('heroes', len(heroes), 'starts', sum(len([s for s in h['start'] if s['slot'] != 'u']) for h in heroes), 'ults', sum(1 for h in heroes if any(s['slot'] == 'u' for s in h['start'])), 'atk', sum(1 for h in heroes if 'atk' in h), 'ban', len(ban))
bad = [h['n'] for h in heroes if len([s for s in h['start'] if s['slot'] != 'u']) != 2 or 'at' not in h]
print('bad heroes', bad[:20])
miss = sorted({k for h in heroes for p in h['pool'].values() for L in p.values() for k in L if k not in cards})
print('pool refs not in cards', len(miss), miss[:10])
ms = [(h['n'], e['code']) for h in heroes for e in h['start'] if e.get('code') and e['code'] not in cards]; print('start codes not in cards', len(ms), ms[:30])
