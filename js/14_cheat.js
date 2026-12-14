/* ==========================================================================
 * 神諭之地 重製版 — 14_cheat.js
 * Version : r3.748.0  (2026-12-14)　舊的單頁測試清單刪除（72_testui 已全部取代、逐項比對過），只留開關狀態 G.CHEAT.on、生成品質 q、FPS 顯示
 * 舊版    : r3.607.0  (2026-12-09)　裝備詞條保底：等級基本值 ±20%（Lv1 保底、Lv100 不變），舊裝備自動換算
 * 舊版    : r3.7.0  (2026-11-13)
 * 變更    : r3.7.0 測試頁加「顯示可走範圍」開關。
 * 變更    : r3.0.2 新增「動作檢視」：列出目前武器全部動作，點選即播放（檢查錨點／特效位置用）。
 * 變更    : r3.0.0 新增。選單「測試」分頁（舊版測試模式擴充版）：開關類＋一鍵指令。
 * 說明    : 開關（只存在記憶體，重新整理即關閉，不寫入存檔）：
 *             無敵 god／秒殺 kill／技能無冷卻 nocd／氣永遠滿 qi／免費學習 free／奧義免 Lv40 unlock／顯示 FPS fps
 *           指令（會改存檔，關選單時一次寫入）：等級 +10／滿級、技能點 +20、目前武器熟練度滿、全武器熟練度滿、
 *             目前武器技能全 Lv5、錢 +10000、素材 +50、生成裝備（選品質）、清除敵人、生成妖怪 ×5、傳送場景、快速換武器。
 * ========================================================================== */
'use strict';
(function () {
  const ctx = G.ctx, C = G.C, M = G.MENU;
  const CH = G.CHEAT = { on: { god: false, kill: false, nocd: false, qi: false, free: false, unlock: false, fps: false }, q: 3,
    fpsV: 0, _fc: 0, _ft: 0,
    drawFps() { if (!CH.on.fps) return; const t = performance.now(); CH._fc++; if (t - CH._ft >= 500) { CH.fpsV = Math.round(CH._fc * 1000 / (t - CH._ft)); CH._fc = 0; CH._ft = t; }
      ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(G.LW / 2 - 70, 2 + G.SAFE.t, 140, 18);
      G.txt('FPS ' + CH.fpsV + '　敵 ' + G.E.length + '　效 ' + G.FX.length, G.LW / 2, 11 + G.SAFE.t, 10, CH.fpsV >= 55 ? '#8fd38f' : CH.fpsV >= 40 ? '#f3d98a' : '#e07a6a', 'center', G.FONT, 700); } };
  M.TABS.push('測試');
  /* r3.748.0：測試頁的內容全部在 72_testui（舊的單頁清單：等級、錢、素材、生成裝備、傳送、換武器、動作檢視 已在 72 有對應，刪除） */
})();
