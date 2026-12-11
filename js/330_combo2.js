/* ==========================================================================
 * 檔案    : js/330_combo2.js
 * 版本    : r3.681.0  (2026-12-11)　新增：普攻手感 v2 第一批（依 claude/2026-12-11_1800_WEAPON_COMBO_FEEL_PLAN_v1）
 * 說明    : 第一批（共通，不換動作圖）：
 *           ・踏步在判定前：普攻的往前踏步若晚於判定，整段提前到判定前一格結束（後座不動）。
 *           ・接段點提早：非收招段可接下一段的時間點＝判定後 5 格（原本約在 60%）。
 *           ・柔性鎖定：出招時轉向 1.6 個身高內最近的敵人；敵人在刀長外時踏步距離 ×1.3（判定不變）。
 *           ・停頓分級：每把武器每段各自的停頓（主角與敵人一起停）；收招打死敵人＝0.25 秒慢動作。
 *           ・刀光（304）的停頓表同步成這張表。
 * 依賴    : 03_actors（startAct／fire 的 G.CMB2 掛鉤）、13_weapons、304_slashfx（G.SLASHFX.WPN）、09_main（G.slowT）
 * ========================================================================== */
'use strict';
(function () {
  const H = G.H, SC = G.SC;
  /* 停頓（格，60fps）：[第一段, 中段…, 收招] */
  const HST = { katana: [3, 3, 5, 10], nodachi: [6, 7, 12], naginata: [4, 4, 4, 9], yari: [3, 3, 10], yumi: [2, 2, 6], teppo: [4, 4, 12] };
  const wid = () => G.WPN.curId(), clen = () => { const wp = G.WPN.cur(); return wp && wp.combo ? wp.combo.length : 3; };
  const isFin = () => (H.combo || 0) >= clen() - 1;
  function stopOf() { const t = HST[wid()]; if (!t) return 0; return isFin() ? t[t.length - 1] : t[Math.min(H.combo || 0, t.length - 2)]; }
  function nearest(R) { const s = SC.depth(H.y); let best = null, bd = 1e9; for (const e of G.E) { if (e.st === 'dead' || e.delay > 0 || e.ally) continue; const dx = e.x - H.x, dy = (e.y - H.y) * 1.8, d = Math.hypot(dx, dy);
      if (Math.abs(e.y - H.y) < G.HERO_H * 0.7 * s && d < R && d < bd) { bd = d; best = e; } } return best ? [best, bd] : null; }
  const CM = G.CMB2 = { on: true, HST,
    onStart(a, name, kind) { if (!CM.on || kind !== 'atk' || !a) return; const ev = a.ev && a.ev[0], at = ev && ev.at, c = a.c || {}, s = SC.depth(H.y), wi = wid(), ranged = wi === 'yumi' || wi === 'teppo';
      let mv = c.mv ? c.mv.slice() : null, cx = c.cx ? c.cx.slice() : null;
      /* 柔性鎖定 */
      const nb = nearest(G.HERO_H * s * 1.6 * (ranged ? 3 : 1)); if (nb) { const dx = nb[0].x - H.x; if (Math.abs(dx) > 4) H.face = Math.sign(dx);
        const reach = ((ev && ev.reach) || 50) * 1.4 * s; if (mv && mv[0] > 0 && nb[1] > reach * 0.8) mv[0] *= 1.3; }
      /* 踏步提前（只動往前踏，後座不動） */
      if (mv && mv[0] > 0 && at && mv[2] > at) { const d = Math.max(2, mv[2] - mv[1]); mv[2] = Math.max(2, at - 1); mv[1] = Math.max(0, mv[2] - d); }
      /* 接段點：非收招段＝判定後 5 格 */
      if (at && !isFin()) { const c0 = Math.min(a.T - 1, at + 5); cx = [0, 1, 2].map(i => Math.min(cx && cx[i] != null ? cx[i] : a.T * 0.6, c0)); }
      if (mv || cx) a.c = Object.assign({}, c, mv ? { mv } : {}, cx ? { cx } : {}); },
    onHit(a, big, n) { if (!CM.on || !a || a.kind !== 'atk') return; const v = stopOf(); if (v) G.hitstop = Math.max(G.hitstop || 0, v);
      if (isFin()) { let kill = 0; for (const e of G.E) if ((e.hp <= 0 || e.st === 'dead') && !e._cm2k) { e._cm2k = 1; kill++; } if (kill) G.slowT = Math.max(G.slowT || 0, 15); } } };
  /* 刀光的停頓表同步 */
  (function sy() { const S = G.SLASHFX; if (!S || !S.WPN) return setTimeout(sy, 200); const W = S.WPN;
    if (W.katana) W.katana.stop = [3, 3, 10]; if (W.nodachi) W.nodachi.stop = [6, 7, 12]; if (W.naginata) W.naginata.stop = [4, 4, 9]; if (W.yari) W.yari.stop = [3, 3, 3, 10]; })();
})();
