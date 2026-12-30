#!/bin/bash
# 整份任務重演（分 38 批、兩線同時、每批一個新瀏覽器，記憶體才夠）。約 80 分鐘；中斷後再跑一次會從沒做完的那批接著。
# 用法：bash tools/play_run.sh          全部重演
#       bash tools/play_run.sh 05 11a   只演開頭是這些的批次（批次名＝章節＋段）
# 結果在 $PLAYDIR（預設 /tmp/oracle_play），演完用 python3 tools/play_cmp.py 逐句比對底稿。
cd "$(dirname "$0")"; export NODE_PATH=${NODE_PATH:-$(npm root -g)} PLAYDIR=${PLAYDIR:-/tmp/oracle_play} PORT=${PORT:-8777}; mkdir -p "$PLAYDIR"; PICK="$*"
want() { [ -z "$PICK" ] && return 0; for p in $PICK; do case "$1" in $p*) return 0;; esac; done; return 1; }
lane() { local i=0; while IFS=$'\t' read -r n f ids; do want "$n" || continue; i=$((i+1)); [ $((i%2)) = "$1" ] || continue; [ -f "$PLAYDIR/$n.ok" ] && continue
  for k in 1 2; do FROM=$f SPD=12 ST=14000 SEG=240 LIM=1500 timeout -k 5 1560 node play_all.js "$n" main "$ids" >/dev/null 2>&1; tail -n 1 "$PLAYDIR/$n.json.txt" 2>/dev/null | grep -q 結束 && { touch "$PLAYDIR/$n.ok"; echo "完成 $n"; break; }; done; done < play_batches.txt; }
lane 1 & lane 0 & wait
