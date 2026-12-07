/* ==========================================================================
 * 檔案    : js/302_runefx.js
 * 版本    : r3.512.0  (2026-12-07)　新增：靈紋改版的被動效果（風刃多一段、貫穿、護符）
 * 說明    : ・風刃：普攻接到最後一段前，有機率（Lv1／2／3＝25／35／45%）先多出一段普通攻擊，重擊延到下一段（03 nextCombo 問 G.RUNE.kazeX）。
 *           ・貫穿：拿弓、鐵砲時，主角射出的箭與彈穿透 +1（G.PROJ 裡的主角飛行物）。
 *           ・護符：每 10 秒擋下一次攻擊（受擊整下不扣血）。
 *           ・狐憑、重斬、雷擊在 88_rune；勾玉輪（共鳴 +2）在 129_magatama。
 * 依賴    : 88_rune（G.RUNE.lvOf）、03_actors（nextCombo、G.PROJ、hurtHero）
 * ========================================================================== */
'use strict';
(function () {
  const H = G.H;
  (function hk(n) { n = n || 0; const RU = G.RUNE; if (!RU || !RU.lvOf || !G.hurtHero || !G.PROJ) { if (n < 300) setTimeout(() => hk(n + 1), 80); return; }
    const lv = id => RU.lvOf(id) || 0;
    RU.kazeX = () => { const L = lv('kaze'); return L > 0 && Math.random() < [0, 0.25, 0.35, 0.45][Math.min(3, L)]; };
    /* 貫穿：包 G.PROJ.push（陣列換掉時重包） */
    const wrapP = () => { const P = G.PROJ; if (!P || P._rnP) return; const p0 = P.push; P._rnP = 1;
      P.push = function () { try { if (lv('un') && /yumi|teppo/.test((G.WPN && G.WPN.curId && G.WPN.curId()) || '')) for (const o of arguments) if (o && o.hits && !o.foe && !o.party && typeof o.pierce === 'number') o.pierce += 1; } catch (x) {} return p0.apply(this, arguments); }; };
    wrapP(); setInterval(wrapP, 500);
    /* 護符 */
    let fuT = 0; const hh0 = G.hurtHero; G.hurtHero = function (atk, srcX) {
      if (lv('tsuru') && G.t >= fuT && H.hp > 0 && !(H.inv > 0)) { fuT = G.t + 600; H.inv = Math.max(H.inv || 0, 20); G.NUMS.push({ x: H.x, y: H.y - G.HERO_H * G.SC.depth(H.y) - 10, v: '護符', t: 0, col: '#f4efe0' }); return false; }
      return hh0.apply(this, arguments); };
  })();
})();
