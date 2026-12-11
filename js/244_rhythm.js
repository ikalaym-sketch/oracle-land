/* ==========================================================================
 * 檔案    : js/244_rhythm.js
 * 版本    : r3.682.0  (2026-12-11)　普攻手感 v2 第二批：打刀、薙刀改 4 段（打刀第 4 段突刺收刀、薙刀第 3 段迴旋）；節奏對比（第二段較快、4 段武器第三段稍慢帶預備）；近戰收招開頭定住 6～8 格＋刀上金光再出手；打刀收招倍率 1.6→1.4、薙刀 1.9→1.7（補 4 段的總傷害）；野太刀刀光池加入長柄逆袈裟
 * 舊版    : r3.390.0  (2026-12-04)　新增：普攻節奏依武器分（一段／二段／重擊＋收招間隔），攻速縮短整套節奏
 * 說明    : ・每把武器的普攻：一段、二段（中間各段）、最後一段＝重擊（傷害 ×重擊倍率）。播放長度照下表（攻速再縮短，上限 −50%）。
 *           ・收招：重擊打完有收招間隔（不能普攻，可閃身／招式取消）；一段、二段沒接下一段時也有短收招（重擊間隔 ×0.4）。
 *           ・原本的武器播放倍率 W.RHY、野太刀連段加成 W.CMB 改由本檔決定；里歐不套用（有自己的節奏）。
 *           ・新動作圖（attack_1～3，尾段收招格）到了之後沿用同一張表。
 * 依賴    : 03_actors（H.act／H.combo／G.IN）、13_weapons（W.cur／combo）、16_growth（step 的播放倍率與攻速）
 * ========================================================================== */
'use strict';
(function () {
  const W = G.WPN, H = G.H, R = () => G.RPG, TK = 1000 / 60; if (!W) return;
  /* 一段、二段、重擊（秒）、重擊後收招（秒）、重擊倍率 */
  const T = { katana: [0.40, 0.40, 0.55, 0.25, 1.6], nodachi: [0.60, 0.65, 0.90, 0.45, 2.2], naginata: [0.55, 0.55, 0.80, 0.40, 1.9],
    yari: [0.45, 0.45, 0.70, 0.35, 1.8], yumi: [0.50, 0.50, 0.75, 0.35, 1.8], teppo: [0.55, 0.55, 0.90, 0.50, 2.3] };
  const leon = () => !!(G.LEON && G.LEON.on && G.LEON.on());
  const stage = () => { const wp = W.cur(), n = wp && wp.combo ? wp.combo.length : 3, i = H.combo || 0; return i >= n - 1 ? 3 : i === 0 ? 1 : 2; };
  const aspd = () => Math.min(50, ((R().S && R().S.aspd) || 0) + (G.BUFF && G.BUFF.get ? G.BUFF.get('aspd') : 0));
  W.CMB = {};
  W.RHY = new Proxy({}, { get(o, id) { const t = T[id], a = H.act; if (!t || !a || a.kind !== 'atk' || !a.T) return 1; const st = stage(), sec = st === 2 && (H.combo || 0) >= 2 && t[5] ? t[5] : t[st - 1]; return (a.T * TK / 1000) / sec; } });   /* r3.682.0：t[5]＝4 段武器第 3 段的長度 */
  /* 傷害：抵銷 16 的「放慢補傷害」，改用重擊倍率 */
  (function hg() { const GR = G.GROW; if (!GR || !GR.step) return setTimeout(hg, 60); const s0 = GR.step; GR.step = function () { const r = s0.apply(this, arguments); const a = H.act;
      if (a && a.kind === 'atk' && a._rk && !a._rh && !leon()) { a._rh = 1; const t = T[W.curId()]; if (t) { const rk = W.RHY[W.curId()]; if (rk < 1) a.mult = (a.mult || 1) * rk; if (stage() === 3) a.mult = (a.mult || 1) * t[4]; a._stg = stage(); } }
      return r; }; })();
  /* 收招間隔 */
  let lock = 0, prev = null, pst = 0;
  (function hh() { if (!G.heroStep || !G.IN) return setTimeout(hh, 60); const hs0 = G.heroStep; G.heroStep = function () { const IN = G.IN;
      if (IN.atk && G.t < lock && !(H.act && H.act.kind === 'atk')) IN.atk = false;
      const r = hs0.apply(this, arguments); const a = H.act;
      if (prev && a !== prev) { const t = T[W.curId()];
        if (!a && t && !leon()) lock = G.t + Math.round((pst === 3 ? t[3] : t[3] * 0.4) * 60 / (1 + aspd() / 100));
        else if (a && a.kind !== 'atk') lock = 0; }
      if (a && a.kind === 'atk') { prev = a; pst = a._stg || stage(); } else prev = null;
      return r; }; })();
  G.RHYTHM = { T, lock: () => Math.max(0, lock - G.t) };
})();
