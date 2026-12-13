# 刀光交接外形工具（r3.739–r3.741）

腳本內路徑寫死 /tmp（工作區），使用前先把本資料夾複製到 /tmp 對應位置，或改路徑。

## 外形擬合（交接圖 → 外緣／內緣 profile 256×2：R=外緣 eo、G=內緣 ei、A=有效）
| 檔 | 用途 |
|---|---|
| uwn.py / uwn_kt.py / uwn_yr.py | 野太刀／打刀／長槍：交接圖依弧線展開（unwrap），量弧心、縱比、傾角、起收角、半徑、帶寬 |
| gen3k.py / gen3y.py | 法線條帶法（一般弧、直刺） |
| gen4k.py / gen4y.py | 徑向法（d.rad=1） |
| ringk/ringk2/ringr/ringy.py | 迴旋環（徑向取樣，避免法線取樣切斷環） |
| gen5y.py | 叉形／多股：上股＋下股（＋中芯 c）分開追，兩端收尖、重度平滑（N02/03/04/07/09、M04、P05） |
| p05.py | P05 雙股纏刺程序化（正弦兩眼＋箭頭芯） |
| slope.py | 每取樣點斜率上限 0.035（單帶用；多股不要套，會折角） |
| simk.py / simy.py / simy2.py | 與交接圖 IoU 比對，每個 id 取較佳法；simy2 含 b/c 股 |

## 遊戲內錄影（Playwright，VW=1500 VH=520，G.KF.noRT=1，每招固定亂數種子）
| 檔 | 用途 |
|---|---|
| _boot2.js | 開 test.html 開機 |
| frw6.js / frk.js / fry.js | 野太刀／打刀／任意武器（WPN=）逐格截圖；KB=1 錄原來版（關 KTMESH/YRMESH） |
| frb.js | 筆刷測試（EDX 敵距） |
| frylog.js / ylog.js | 同上＋記錄呼叫了哪些特效函式 |
| recap*.sh | 長槍全招式 A/B、屬性抽查批次 |

## 對照頁
mkgif7.py（打刀）、mkgif8.py（長槍）：自動抓有動作的區段 → ffmpeg 調色盤 GIF；mkpage_yr.py 產頁；strip.py 拼接檢查圖。

## 驗收（見 claude/2026-12-13_2320_SLASH_REMAKE_LESSONS_v1.md）
外形對交接、在身前不穿身體、無白線／像素線、時機、多股不糊、各屬性抽查、console 無錯誤。

## 薙刀（r3.742 試做）
uwn_ng.py → gen3n／gen4n／ringn（環，輸出到 /tmp/ngp/pg_*，不直接寫進遊戲）→ simn2 比 IoU → 組 NGS／NGC（見 304）。
注意：ringy.py（長槍）會直接寫 a/p/sx_yrp_*，給其他武器用前先改輸出路徑。
