#!/bin/bash
# 發佈：bash tools/rel.sh rX.Y.Z "說明" "commit 訊息" [--skip-check]
# 流程：改到的 JS 更新檔頭與 manifest 版本 → 打包成 b/ 四包、產生 index/test 載入區 → ver.json、素材雜湊 → 發佈前檢查（不過就中止、不提交）→ 提交推送
set -e
cd "$(dirname "$0")/.."; V=$1; NOTE=$2; MSG=$3; SKIP=$4
[ -z "$V" ] || [ -z "$NOTE" ] || [ -z "$MSG" ] && { echo '用法：rel.sh 版本 說明 提交訊息'; exit 1; }
FILES=$( (git diff --name-only; git ls-files --others --exclude-standard) | grep '^js/.*\.js$' | sort -u | while read f; do [ -f "$f" ] && echo "$f"; done || true)   # 已刪除的不處理
NEW=$( git ls-files --others --exclude-standard | grep '^js/.*\.js$' || true)
python3 - "$V" "$NOTE" $FILES <<'PY'
import sys, re, json, os, hashlib
sys.path.insert(0, 'tools'); from hdr import hdr
V, NOTE, files = sys.argv[1], sys.argv[2], sys.argv[3:]
for f in files: hdr(f, V, NOTE)
s = open('js/00_core.js', encoding='utf8').read(); s = re.sub(r"VER: 'r3\.[0-9a-z.]*'", "VER: '%s'" % V, s); open('js/00_core.js', 'w', encoding='utf8').write(s)
M = json.load(open('js/manifest.json', encoding='utf8')); names = {x['f'] for x in M['files']}
for x in M['files']:
    if 'js/' + x['f'] in files or x['f'] == '00_core.js': x['ver'] = V
miss = [f for f in files if f[3:] not in names]
if miss: sys.exit('新的 JS 不在 manifest.json：' + ' '.join(miss) + '（請先加進清單、決定載入順序）')
json.dump(M, open('js/manifest.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
for h in ['index.html', 'test.html']:
    t = open(h, encoding='utf8').read(); t = re.sub(r"var cur\s*=\s*'[^']*'", "var cur = '%s'" % V, t); open(h, 'w', encoding='utf8').write(t)
open('ver.json', 'w').write('{"v":"%s"}' % V)
HS = {}; HCF = os.path.expanduser('~/.ol_hashcache.json')
try: HC = json.load(open(HCF))
except Exception: HC = {}
FAR, FAR2 = '../oracle-land-assets/', '../oracle-land-az/'   # 第二、第三個倉庫：同一張雜湊表，鍵不含倉庫名
for root, cut in [('a', 0), ('pk', 0), (FAR + 'a', len(FAR)), (FAR2 + 'a', len(FAR2))]:
    for dp, dn, fn in os.walk(root):
        for f in fn:
            q = os.path.join(dp, f).replace(os.sep, '/')
            if q == 'a/hash.json': continue
            st = os.stat(q); sig = '%d:%d' % (st.st_size, int(st.st_mtime)); c = HC.get(q)
            if not c or c[0] != sig: c = HC[q] = [sig, hashlib.md5(open(q, 'rb').read()).hexdigest()[:10]]
            HS[q[cut:]] = c[1]
json.dump(HC, open(HCF, 'w')); open('a/hash.json', 'w').write(json.dumps(HS, separators=(',', ':'), sort_keys=True))
print('改到的 JS：', len(files))
PY
python3 tools/mk_az.py --check || { echo '發佈前檢查失敗：有新圖還沒做壓縮版。先跑 python3 tools/mk_az.py，再把第二、第三個倉庫提交推上去（未提交）'; exit 1; }
python3 tools/check_far.py || { echo '發佈前檢查失敗：分三個倉庫的素材（未提交）'; exit 1; }
python3 tools/gen_index.py
python3 tools/mkuifont.py check || { echo '發佈前檢查失敗：介面字型少了字（未提交）'; exit 1; }
for f in $FILES; do node --check "$f" || { echo "語法錯誤：$f"; exit 1; }; done
node tools/check_undef.js $FILES || { echo '發佈前檢查失敗：有沒定義的變數（未提交）'; exit 1; }
# 編號：台詞、居民閒聊、站在地圖上的人、物件圖，有漏編號就不發佈（Laymu 2027-01-02）
python3 tools/check_id.py || { echo '發佈前檢查失敗：有人物或物件沒編號（未提交）'; exit 1; }
# 「誰站在哪裡、誰收走誰」的規則有改：一定要先整份任務重演、逐句比對過（結果存在 tools/play_base.json.gz），不然不給發佈
python3 tools/check_over.py || { echo '發佈前檢查失敗：頭上的名牌／泡泡／驚嘆號有人自己算位置，請改用 SC.over 或 SC.overPt（未提交）'; exit 1; }
# REPLAY_LATER=1：使用者明說先發佈、站位他自己看 → 這一次不擋，只印出來；底稿不更新，下次發佈照樣會擋
if ! python3 tools/play_cmp.py --need; then if [ "$REPLAY_LATER" = 1 ]; then echo '注意：人物站位的規則有改，這一版沒有整份重演比對（使用者要求先發佈）'; else echo '發佈前檢查失敗：人物站位的規則有改，還沒整份重演比對。先跑 bash tools/play_run.sh，再 python3 tools/play_cmp.py 看差異，確認後 --save（未提交）'; exit 1; fi; fi
if [ "$SKIP" != "--skip-check" ]; then
  (curl -s -o /dev/null http://localhost:8777/test.html) || { (python3 tools/serve.py 8777 >/dev/null 2>&1 &); sleep 1; }
  node tools/check_smoke.js || { echo '發佈前檢查失敗：開機／出招（未提交）'; exit 1; }
  # 只檢查這次改到的部分（Laymu 2026-12-25）；改動本身另外要實際試跑過才發佈
  # 依 js/manifest.json 的分類（area）決定要跑哪些；data/ 有改也算
  AREA=$(python3 - $FILES <<'PY'
import sys, json
M = {'js/' + x['f']: x['area'] for x in json.load(open('js/manifest.json', encoding='utf8'))['files']}; print(' '.join(sorted({M.get(f, '') for f in sys.argv[1:]})))
PY
); echo "改到的分類：$AREA"
  area() { echo "$AREA" | grep -qE "$1"; }; hit() { echo "$FILES" | grep -qE "$1"; }; data() { (git diff --name-only; git ls-files --others --exclude-standard) | grep -qE "$1"; }
  if area '引擎|主角|成長裝備|敵人|夥伴' || data '^data/table/'; then node tools/check_combat.js || { echo '發佈前檢查失敗：實戰行為（未提交）'; exit 1; }; fi
  # 任務、對話、站位、換圖有改：手機模式實跑任務劇情，每一版抽 60 步（抽的不一樣），抓「播兩次／跳步／演完沒往下／同一個人站兩個」
  if area '劇情任務地圖|外傳|終章|夥伴|介面|引擎' || data 'a/text/|^data/text/'; then node tools/check_flow.js --n 60 --seed $(date +%j) || { echo '發佈前檢查失敗：任務劇情（未提交）'; exit 1; }; fi
  if hit 'js/436_' || data 'a/tk/(cards|skills)\.json|data/table/436_'; then node tools/check_tk_kits.js || { echo '發佈前檢查失敗：天下爭霸武將招式／圖檔（未提交）'; exit 1; }; node tools/check_tk_fx.js || { echo '發佈前檢查失敗：天下爭霸招式畫面看不清楚（未提交）'; exit 1; }; fi
  if area '天下爭霸'; then node tools/check_tk_inv.js 60 3 || { echo '發佈前檢查失敗：天下爭霸存讀檔／工程／城主／資源不變量（未提交）'; exit 1; }; fi
fi
git add -A && git commit -q -m "$MSG

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_019wh2JCbC2fpY791vYiTmAr" && git -c push.negotiate=true push -q origin main && git rev-parse --short HEAD
