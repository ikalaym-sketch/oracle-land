# tools（開發用，不影響遊戲）
| 檔案 | 用途 |
|---|---|
| rel.sh | 發佈：更新改到的檔頭與 js/manifest.json 版本 → 產生 index/test 載入區 → 發佈前檢查（不過就中止）→ 提交推送 |
| hdr.py | 檔頭版本行（今天日期；舊版最多 5 行） |
| gen_index.py | 依 js/manifest.json 產生 index.html、test.html 的 `<script>` 載入區 |
| check_smoke.js | 檢查 1：正式頁開得起來；六把武器普攻／招式／技出手、普攻打得到、沒有錯誤 |
| check_combat.js | 檢查 2：實戰行為（敵人會動）——鐵炮隊、大砲、金戒指分身（含訓練場怪）都要打中 |
| play_run.sh／play_all.js／play_batches.txt | 整份任務重演：351 件任務照順序自動演，逐句記下說話的人在不在、幾個、用哪張圖（38 批、兩線、約 80 分鐘；中斷可接續） |
| play_cmp.py／play_base.json.gz | 重演結果跟底稿逐句比對；`--save` 存成新底稿；`--need` 給 rel.sh 判斷人物站位規則改了沒（改了沒重演就擋發佈） |
| _boot.js | 檢查共用的開機流程 |

## 規則
- 一個功能一個檔（87 檔，見 js/manifest.json 的 area、purpose）。改功能一律改原檔；要新增一段，寫在同功能的檔裡：`G.MOD(順位, '段名', (function () { … }));`，順位取在它要接的那幾段後面。
- 執行先後只看 G.MOD 的順位號碼，跟檔案順序無關；順位或段名重複、有程式寫在 G.MOD 外面，打包會擋下來。
- 要等別的段落準備好才能接：用 `return G.WAIT(函式, 毫秒)`，不要用 setTimeout（開機時先後會跟著手機快慢變）。
- 共用小工具在 00_core 的 `G.FN`（存檔旗標、身高、台詞、隨機…），不要每檔各抄一份。
- 大表和台詞放 data/（見 data/README.md）。
- 新增 JS 必須先加進 js/manifest.json，否則發佈會被擋。
- 停用＝manifest 的 on 改 false（檔案移到 js/_off/ 保留），可隨時改回。
- 整支重寫／合併：複製成新檔改，舊檔停用保留；小修正直接改負責檔，還原靠 git 版本。

## 龍篇交接格式打包（r3.745.0）
- `python3 tools/pack_seg.py e <角色資料夾> <代號> [--alias idle=move,...] [--corrupt <L3脈絡資料夾>]`：segments 格式 → a/p/e_<代號>_N.webp＋寫進 a/p/enemies.json（命中格、觸發格、特效事件、加寬格、offset_x/y 都會算進錨點）。
- `python3 tools/pack_seg.py n <角色資料夾> <代號>`：地圖人物 → a/p/n_<代號>.json＋圖集（之後在 a/p/npcs.json 補 r＝身高 ÷400 ×1.047）。
- `tools/corrupt.py`：腐化外觀（暗紫脈絡紋理＋皮膚偏灰紫＋外圍紫光），用 `--corrupt` 直接畫進圖集。

## r3.747.0　龍篇第三批素材
- sk_dragon（外觀・戴盔版 20 動作）：Dragon_09 的 sk_dragon/helmet → 逐格裁切 ×0.4 → a/p/sk_dragon.json＋_s0.webp（refH 137.57：r3.749.0 起所有外觀待機畫面身高統一 1.12 個 HERO_H，refH＝待機平均格高×0.957÷1.12；打包後要手動改，tip＝刀尖相對腳底）。
- fx_drgear（光劍陣＋巨龍吐息）：Dragon_10 的 fx_lightsword（×0.5，錨點 64,356）、fx_breath_dragon_particle（×0.5，白色遮罩染 #FFDB95，錨點 768,384，嘴 1042,458）、fx_breath_dragon/beam（×0.5，錨點 0,256）。
- 圖示 a/p/ic_dr_armor／ic_dr_kakushaku／ic_dr_sagiri（128）；半身像 a/bust/bust_soma_dragon.webp（512）。
- e_hkb_dragon（腐化巨龍龍形，ps 0.35）：pack_seg.py 每段可指定 anchor（龍頭 0,512、岩爪 0,988）。
