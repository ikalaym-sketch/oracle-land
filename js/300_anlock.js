/* ==========================================================================
 * 檔案    : js/300_anlock.js
 * 版本    : r3.511.0  (2026-12-07)　新增：怪物登場／咆哮動作改用時間鎖（不再借暈眩）
 * 說明    : 原本外傳怪（對馬、吸血鬼、希臘）與部分妖怪的現身動作用 e.stun 定住；stun 只在沒受傷時才倒數，
 *           被夥伴打到時動作已播完、暈眩還在 → 站著不動、頭上出暈眩。
 *           改成：G.ANLOCK(e, n) 記下結束時間（G.t），期間不跑 AI；被打到（受傷動作）立刻解除，照常反應。
 * 依賴    : 03_actors（G.oniStep、drawOni 的 e._an）；呼叫端：236、248、250、210、212
 * ========================================================================== */
'use strict';
(function () {
  G.ANLOCK = (e, n) => { if (!e) return; e._anL = Math.max(e._anL || 0, G.t + n); };
  (function hk() { if (!G.oniStep) return setTimeout(hk, 60); const s0 = G.oniStep;
    G.oniStep = function (e) {
      if (e && e._anL) {
        if (e.st === 'dead' || G.t >= e._anL) e._anL = 0;
        else if (e.st === 'hurt' || (e.hp < (e._anHp == null ? (e._anHp = e.hp) : e._anHp))) { e._anL = 0; e._an = null; e._anHp = null; }   /* 被打到：中斷登場，照常反應 */
        else { e.t = (e.t || 0) + 1; if (e.flash > 0) e.flash--; return; } }
      if (e && !e._anL) e._anHp = null;
      return s0.apply(this, arguments); };
  })();
})();
