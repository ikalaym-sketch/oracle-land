/* ==========================================================================
 * 檔案    : js/261_soma_wpn.js
 * 版本    : r3.412.0  (2026-12-04)　新增：蒼真打刀／野太刀新動作圖（30 段標準動作）接上
 * 說明    : ・圖集 w_katana／w_nodachi（v3）：舊招式名稱對到新標準動作（普攻 attack_1～3、招式 dash_attack／sweep／thrust…），見打包腳本對照表。
 *           ・普攻：打刀改 3 段（一段、二段、重擊），出手／可接續／收招時間照動作圖（收招格畫在圖裡 → 不再另外鎖 0.1 秒）。
 *             打刀 0.40／0.40／0.80 秒；野太刀 0.60／0.65／1.35 秒。重擊倍率不變。
 *           ・刀光錨點：圖集 tip 欄（逐格刀尖，換算成舊錨點單位）優先，沒有才用舊表。
 * 依賴    : 13_weapons（W.BY／bladePt）、55_wpn_v2（bladePt 舊表）、244_rhythm（G.RHYTHM.T）
 * ========================================================================== */
'use strict';
(function () {
  const W = G.WPN, H = G.H, SC = G.SC; if (!W) return;
  const v3 = () => { const u = W.unit && W.unit(); return u && u.v3 ? u : null; };
  /* 普攻 3 段 */
  if (W.BY && W.BY.katana) W.BY.katana.combo = ['normal_1', 'normal_2', 'normal_3'];
  /* 節奏：播放長度＝動作圖長度、收招不另外鎖 */
  (function rt() { const R = G.RHYTHM; if (!R) return setTimeout(rt, 60);
    Object.assign(R.T.katana, [0.40, 0.40, 0.80, 0, 1.6]); Object.assign(R.T.nodachi, [0.60, 0.65, 1.35, 0, 2.2]); })();
  /* 刀尖錨點 */
  const OLDREF = { katana: 125.3, nodachi: 127.8 };
  const bp0 = W.bladePt;
  W.bladePt = function () { const u = v3(), a = H.act; if (!u || !a || !u.tip || !OLDREF[W.curId()]) return bp0.apply(this, arguments);
    const L = u.tip[a.name]; if (!L) return bp0.apply(this, arguments);
    const fr = G.heroFrame(), i = a.r.f.indexOf(fr); if (i < 0) return null; let p = L[i];
    for (let d = 1; !p && d < L.length; d++) p = L[i - d] || L[i + d];
    if (!p) return null; const sc = G.HERO_H * SC.depth(H.y) / OLDREF[W.curId()] * W.HERO_K;
    return [H.x + H.face * p[0] * sc, H.y - (H.hop || 0) + p[1] * sc]; };
  G.SOMAW = { v3 };
})();
