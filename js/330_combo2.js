/* ==========================================================================
 * 檔案    : js/330_combo2.js
 * 版本    : r3.682.0  (2026-12-11)　普攻手感 v2 第二批：打刀、薙刀改 4 段（打刀第 4 段突刺收刀、薙刀第 3 段迴旋）；節奏對比（第二段較快、4 段武器第三段稍慢帶預備）；近戰收招開頭定住 6～8 格＋刀上金光再出手；打刀收招倍率 1.6→1.4、薙刀 1.9→1.7（補 4 段的總傷害）；野太刀刀光池加入長柄逆袈裟
 * 舊版    : r3.681.0  (2026-12-11)　新增：普攻手感 v2 第一批（依 claude/2026-12-11_1800_WEAPON_COMBO_FEEL_PLAN_v1）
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
  /* 普攻命中（時間軸 c.hit 與舊式 fire 都會走 damageOni）：停頓分級＋收招擊殺慢動作 */
  (function hk() { if (!G.damageOni || !G.WPN) return setTimeout(hk, 80); const d0 = G.damageOni; G.damageOni = function (e) { const r = d0.apply(this, arguments);
      try { const a = H.act; if (CM.on && a && (a.kind === 'atk' || a._cm2) && e) { const v = a._cm2 ? a._cm2.stop : stopOf(); if (v) G.hitstop = Math.max(G.hitstop || 0, v);
          if ((a._cm2 || isFin()) && (e.hp <= 0 || e.st === 'dead') && !e._cm2k) { e._cm2k = 1; G.slowT = Math.max(G.slowT || 0, 15); }
          if (a._cm2 && a._cm2.onHit) a._cm2.onHit(e); } } catch (x) {}
      return r; }; })();
  CM.onHit = null;   /* 改由 damageOni 統一處理 */
  /* ---------- r3.682.0 第二批：節奏對比（第二段較快、4 段武器第三段帶預備）＋收招前的預備停頓＋刀光池 ----------
     節奏表：[第一段, 中段, 收招, 收招後鎖, 收招倍率, 4 段武器第三段]（秒） */
  const RT = { katana: [0.38, 0.32, 0.80, 0, 1.4, 0.44], nodachi: [0.62, 0.55, 1.35, 0, 2.2], naginata: [0.52, 0.45, 1.20, 0, 1.7, 0.62], yari: [0.42, 0.36, 1.05, 0, 1.8], yumi: [0.48, 0.42, 1.10, 0, 1.8], teppo: [0.55, 0.48, 1.40, 0, 2.3] };
  (function rt(n) { const R = G.RHYTHM; if (!R || (n || 0) < 3) return setTimeout(() => rt((n || 0) + 1), 400); for (const w in RT) if (R.T[w]) { R.T[w].length = 0; RT[w].forEach((v, i) => { R.T[w][i] = v; }); } })();
  /* 收招預備：近戰收招開頭定住 6 格＋刀上一點金光（讓「噠、噠、蓄——咚」成立）；射擊類由第四批處理 */
  const PRE = { katana: 6, nodachi: 8, naginata: 6, yari: 6 };
  (function hs() { if (!G.heroStep) return setTimeout(hs, 60); const s0 = G.heroStep; G.heroStep = function () { const a = H.act;
      if (CM.on && a && a._pre > 0) { a._pre--; return; }
      return s0.apply(this, arguments); }; })();
  const so0 = CM.onStart; CM.onStart = function (a, name, kind) { so0.apply(this, arguments); if (!CM.on || kind !== 'atk' || !a || !isFin()) return; const p = PRE[wid()]; if (!p || a._chg) return; a._pre = p;
    const T = G.BOSS && G.BOSS.T5 && G.BOSS.T5(), s = SC.depth(H.y), k = G.HERO_H * s; if (T) { T.part('P1_5', H.x + H.face * k * 0.35, H.y - k * 0.62, k * 0.55, { life: 260, col: '#ffe8a0', mode: 'lighter', a: 0.9, grow: 0.6, fi: 0.05 }); } };
  /* 刀光池（只用現有軌跡；收招固定）：野太刀加薙刀的長柄逆袈裟，讓大刀也有斜上撈的一刀 */
  (function pl() { const S = G.SLASHFX; if (!S || !S.WPN || !S.TR) return setTimeout(pl, 200); const W = S.WPN; if (W.nodachi && S.TR.nggyaku && W.nodachi.pool.indexOf('nggyaku') < 0) W.nodachi.pool.push('nggyaku'); })();
  /* 刀光的停頓表同步 */
  (function sy() { const S = G.SLASHFX; if (!S || !S.WPN) return setTimeout(sy, 200); const W = S.WPN;
    if (W.katana) W.katana.stop = [3, 3, 10]; if (W.nodachi) W.nodachi.stop = [6, 7, 12]; if (W.naginata) W.naginata.stop = [4, 4, 9]; if (W.yari) W.yari.stop = [3, 3, 3, 10]; })();
})();
