# 神諭之地 重製版
個人遊玩用。網頁版：GitHub Pages。

- `js/`：程式原始檔（順序看 `js/manifest.json`）。改程式只改這裡。
- `b/`：發版時由 `tools/bundle.js` 打包的四包，正式版（index.html）只載這四個；不要直接改。
- `test.html`：逐檔載入，測試用。
- `a/`、`pk/`：圖、音樂、圖集包。
- 發版：`bash tools/rel.sh rX.Y.Z "說明" "提交訊息"`（打包 → 檢查 → 提交推送）。
- 舊備份不放進倉庫（舊檔在 git 歷史與雲端硬碟「神諭之地_備份」）。
