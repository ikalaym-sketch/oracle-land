/* ==========================================================================
 * 檔案    : js/272_war_lite.js
 * 版本    : r3.447.0  (2026-12-05)　合戰中夥伴不出場（小雪見 68）
 * 舊版    : r3.445.0  (2026-12-05)　新增：合戰減負（一般合戰、世界樹丘陵英靈合戰）
 * 說明    : ・G.WARLITE()＝合戰進行中（93 KASSEN 或 235 RGWAR）。
 *           ・畫質固定最低（217 讀 WARLITE → 3 級：不畫光影、霧帶，粒子 30%；丘陵的雪跟著變少）。
 *           ・一般妖怪受擊不畫白閃剪影（03 讀 WARLITE；頭目、菁英照畫）。
 *           ・傷害數字同時最多 10 個（舊的先拿掉）；鏡頭震動不跳。
 *           ・實測（丘陵合戰第 8 波、CPU 降速 4 倍）：畫場景 85～125 → 30～50 ms／格。
 * 依賴    : 93_kassen（G.KASSEN）、235_rg_war（G.RGWAR）、217_mapfx（AQ）、03_actors（drawOni 白閃、G.NUMS）、00_core（G.render）
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC;
  G.WARLITE = function () { const K = G.KASSEN; if (K && K.on && K.c && !K.c.done) return true; const R = G.RGWAR, W = R && R.W && R.W(); return !!(W && !W.done && SC.id === 'G12'); };
  (function hk() { if (!G.render || !G.fxStep) return setTimeout(hk, 80);
    const fs0 = G.fxStep; G.fxStep = function () { const r = fs0.apply(this, arguments); if (G.WARLITE()) { const N = G.NUMS; if (N && N.length > 10) N.splice(0, N.length - 10); } return r; };
    const r0 = G.render; G.render = function () { if (G.WARLITE()) SC.shake = 0; return r0.apply(this, arguments); }; })();
  /* 夥伴：合戰開始收起、結束放回 */
  (function hkP() { const PY = G.PARTY; if (!PY || !PY.sync) return setTimeout(hkP, 80); const s0 = PY.sync; PY.sync = function () { const r = s0.apply(this, arguments); if (G.WARLITE()) PY.list = []; return r; };
    let was = false; setInterval(() => { try { const on = G.WARLITE(); if (on !== was) { was = on; PY.sync(); } } catch (e) {} }, 300); })();
})();
