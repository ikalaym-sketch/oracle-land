/* ==========================================================================
 * 檔案    : js/273_toast_daily.js
 * 版本    : r3.445.0  (2026-12-05)　新增：上限類提示每天只出現一次
 * 說明    : ・「今天的○○已經拿滿了」（英靈之證、神諭石、獵魔徽章）、「等級已經高過這一章的妖怪，經驗變少了」：
 *             同一句話每天只跳一次（記在存檔 flags.toastDay，換圖、重開遊戲都不會再跳）。
 *           ・其他提示不受影響。
 * 依賴    : 04_ui（G.UI.toast）、00_core（SAVE）
 * ========================================================================== */
'use strict';
(function () {
  const RE = /已經拿滿了|經驗變少了/;
  (function hk() { if (!G.UI || !G.UI.toast || !G.SAVE) return setTimeout(hk, 80); const t0 = G.UI.toast;
    G.UI.toast = function (m) { try { if (typeof m === 'string' && RE.test(m)) { const f = G.SAVE.data.flags, day = new Date().toDateString();
          if (!f.toastDay || f.toastDay.d !== day) f.toastDay = { d: day, s: {} }; if (f.toastDay.s[m]) return; f.toastDay.s[m] = 1; G.SAVE.markDirty(); } } catch (e) {}
      return t0.apply(this, arguments); }; })();
})();
