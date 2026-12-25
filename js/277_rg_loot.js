/* ==========================================================================
 * 檔案    : js/277_rg_loot.js
 * 版本    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.448.0  (2026-12-05)　新增：英靈合戰殺敵只給靈氣
 * 說明    : ・丘陵合戰的敵人（e._rg）倒下：不給經驗、錢、素材、裝備，也不跑其他殺敵加成，只加靈氣（一般 +10、精英 +40），頭上跳「靈氣 +N」。
 *           ・敵人等級是主角＋50，原本的經驗與掉寶會跟著暴增，所以整條殺敵獎勵直接跳過。
 *           ・最外層攔截：等其他模組都掛好（3 秒後）才包上去。任務計數（STORY.onKill）不受影響。
 * 依賴    : 07_rpg（RPG.onKill）、235_rg_war（G.RGWAR）
 * ========================================================================== */
'use strict';
(function () {
  setTimeout(function hk() { const R = G.RPG; if (!R || !R.onKill || !G.RGWAR) return setTimeout(hk, 200); const k0 = R.onKill;
    R.onKill = function (e) { const RG = G.RGWAR; if (e && e._rg && RG.on && RG.on()) { const W = RG.W(), n = e.elite ? 40 : 10; W.sp += n;
        G.NUMS.push({ x: e.x, y: e.y - G.HERO_H * (e.ratio || 1) * G.SC.depth(e.y) - 18, v: '靈氣 +' + n, t: 0 }); return; }
      return k0.apply(this, arguments); }; }, 3000);
})();
