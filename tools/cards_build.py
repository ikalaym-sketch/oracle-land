# 武將招式表（tools/tk_heroes.txt）→ a/tk/cards.json（天下爭霸武將招式資料，唯一正式資料）
# 用法：python3 tools/cards_build.py            改了 tk_heroes.txt 就重跑
# 內容：heroes[]＝{ no 名冊號, n 名, at 圖集, main 主池, sub [副池], st 普攻, start [起手一, 起手二, 奧義], nm {編號: 本人叫法}, hid [可學的秘傳], os [舊版起手一, 起手二, 奧義], acts 頭目原招的動作, cl {編號或類別: 自己圖集的動作} }
#       old＝舊版卡號 → [招式池, n 一般／u 奧義]（舊存檔轉換用，不要刪）
import json, os, re
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); P = os.path.join(R, 'a/tk/cards.json'); D = json.load(open(P, encoding='utf8'))
POOL = dict(A='斬擊', B='長槍', C='重擊', D='弓', E='獸', F='風', G='火', H='水', I='冰', J='雷', K='岩', L='光', M='闇', N='毒', O='輔助', P='陣法')
SEC = {'玉藻前九重': 'S01', '雷神降臨': 'S02', '天叢雲劍氣': 'S03', '鬼神亂舞': 'S04', '吞噬領域': 'S05', '八艘飛': 'S06'}
js = open(os.path.join(R, 'js/436_tk_skillcards.js'), encoding='utf8').read()
MV = {m[0]: (m[1], m[2], m[3]) for m in re.findall(r"^  m\('(\w+)', '([^']+)', '([^']+)', '(\d\d)'", js, re.M)}; ATK = set(re.findall(r"^    (?:def|rg)\('([^']+)'", js, re.M))
if 'cards' in D:   # 舊格式（806 張卡）→ 只留換算表與各武將原本的動作
    T = {}
    for ln in ('斬擊:打刀 劍豪 野太刀 薙刀 短刃 鐮刃|長槍:長槍|重擊:重裝武鬥 重棍 戰斧 杖術 腿法 鎖鏈|弓:和弓 鐵砲 弩機 投擲|獸:獸型衝撲 爪擊 咬擊 角撞 翼擊 蛇身 尾鞭 滾輪 咆哮|風:風術 戰扇|火:火術 吐息|水:水術 酒術|冰:冰術|雷:雷術|岩:地術 砂術 重甲|光:光術 星術 鏡術 時術|闇:影術 暗術 咒術 血術 瞳術|毒:毒術 蛛絲|輔助:醫療 軍旗 木術 持盾 音律 鐘術|陣法:符術 役靈 法器').split('|'):
        a, b = ln.split(':')
        for t in b.split(): T[t] = a
    C = D['cards']; old = {k: [T.get(c.get('tag'), ''), 'u' if c.get('pool') == 'ult' else 'n'] for k, c in C.items()}; H0 = []
    for h in D['heroes']:
        i = h['at'][2:] if h['at'].startswith('b_') else h['at']; acts = []
        for c in C.values():
            for z in c.get('srcs') or []:
                if z['key'].split(' / ')[0].strip() == i and z.get('clips'): acts.append([re.sub('^奧義〔|〕$', '', c['n']), c.get('cat') or '', [x for x in re.split('[,，]', z['clips']) if x.strip()]])
        H0.append({'no': h['no'], 'n': h['n'], 'at': h['at'], 'hid': [SEC[x] for x in h.get('hid') or [] if x in SEC], 'acts': acts, 'os': [next((s.get('code') or '@' + s['slot'] for s in h['start'] if s['slot'] == x), '') for x in ('s1', 's2', 'u')]})
else: old = D['old']; H0 = [{'no': h['no'], 'n': h['n'], 'at': h['at'], 'hid': h['hid'], 'acts': h.get('acts') or [], 'os': h['os']} for h in D['heroes']]
TB = {}
for ln in open(os.path.join(R, 'tools/tk_heroes.txt'), encoding='utf8'):
    ln = ln.strip()
    if not ln or ln[0] == '#': continue
    n, st, pl, mv = ln.split('｜'); ids = []; nm = {}
    for t in mv.split():
        k, _, a = t.partition('='); assert k in MV, (n, k); ids.append(k)
        if a and a != MV[k][0]: nm[k] = a
    pl = [{'長槍': '長槍'}.get(p, p) for p in pl.split('+')]; assert all(p in POOL.values() for p in pl), (n, pl); assert st in ATK, (n, st); assert len(ids) == 3 and len(set(ids)) == 3 and 'u' in ids[2] and 'u' not in ids[0] + ids[1], (n, ids); TB[n] = (st, pl, ids, nm)
pick = lambda L: next((c for c in L if not re.search(r'(^|_)(idle|walk|run)', c)), L[0])
out = []
for h in H0:
    st, pl, ids, nm = TB.pop(h['n']); cl = {}
    for k in ids:   # 頭目的原招：用他自己那一招的動作
        a = nm.get(k, MV[k][0]); q = next((x for x in h['acts'] if x[0] == a), None) or next((x for x in h['acts'] if len(set(x[0]) & set(a)) >= 2), None)
        if q: cl[k] = pick(q[2])
    for x in h['acts']: cl.setdefault(x[1], pick(x[2]))
    cl.pop('', None); r = {'no': h['no'], 'n': h['n'], 'at': h['at'], 'main': pl[0], 'sub': pl[1:], 'st': st, 'start': ids, 'hid': h['hid'], 'os': [k if k not in h['os'][:i] else '@' + ('s1', 's2', 'u')[i] for i, k in enumerate(h['os'])]}
    if nm: r['nm'] = nm
    if cl: r['cl'] = cl
    if h['acts']: r['acts'] = h['acts']
    out.append(r)
assert not TB, TB.keys()
json.dump({'_說明': '天下爭霸武將招式資料：由 tools/tk_heroes.txt 產生（tools/cards_build.py），勿手改', 'heroes': out, 'old': old}, open(P, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print(len(out), '位', os.path.getsize(P) // 1024, 'KB')
