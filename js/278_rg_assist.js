/* ==========================================================================
 * 檔案    : js/278_rg_assist.js
 * 版本    : r3.459.0  (2026-12-05)　新增：丘陵合戰的助戰加倍
 * 說明    : ・丘陵合戰敵人是主角等級＋50，跟著主角攻擊算傷害的助戰會很吃力 → 在丘陵合戰打敵人時傷害 ×2：
 *             友軍頭目（妖怪村支援頭目、命運女神：26_boss allyStart 的 e.ally）、英靈降臨的 3 名英靈戰士（257 EIN，_ein）。
 *           ・只影響丘陵合戰（G.RGWAR.on()）且目標是合戰敵人（e._rg）。英靈士兵、希格倫另有自己的數值，不在此列。
 * 依賴    : 03_actors（damageOni）、235_rg_war（G.RGWAR）、26_boss（ally）、257_eqskill（_ein）
 * ========================================================================== */
'use strict';
(function () {
  (function hk() { if (!G.damageOni || !G.RGWAR) return setTimeout(hk, 100); const d0 = G.damageOni;
    G.damageOni = function (e, mult, big, fc, opt) { const P = opt && opt.party; if (P && e && e._rg && (P.ally || P._ein) && G.RGWAR.on && G.RGWAR.on()) mult *= 2; return d0.call(this, e, mult, big, fc, opt); }; })();
})();
