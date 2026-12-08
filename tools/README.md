# tools（開發用，不影響遊戲）
| 檔案 | 用途 |
|---|---|
| rel.sh | 發佈：更新改到的檔頭與 js/manifest.json 版本 → 產生 index/test 載入區 → 發佈前檢查（不過就中止）→ 提交推送 |
| hdr.py | 檔頭版本行（今天日期；舊版最多 5 行） |
| gen_index.py | 依 js/manifest.json 產生 index.html、test.html 的 `<script>` 載入區 |
| manifest_init.py | 一次性建立 manifest（已用過） |
| check_smoke.js | 檢查 1：正式頁開得起來；六把武器普攻／招式／技出手、普攻打得到、沒有錯誤 |
| check_combat.js | 檢查 2：實戰行為（敵人會動）——鐵炮隊、大砲、金戒指分身（含訓練場怪）都要打中 |
| _boot.js | 檢查共用的開機流程 |

## 規則
- 新增 JS 必須先加進 js/manifest.json（決定順序與負責範圍），否則發佈會被擋。
- 停用＝manifest 的 on 改 false（檔案移到 js/_off/ 保留），可隨時改回。
- 整支重寫／合併：複製成新檔改，舊檔停用保留；小修正直接改負責檔，還原靠 git 版本。
