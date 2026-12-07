/* ==========================================================================
 * 神諭之地 重製版 — 305_kat_rework.js
 * Version : r3.522.0  (2026-12-08)　招式重做：踏步引刃橫斬（招式 Lv3 兩刀）、斜線截路（移動到位→橫斬大擊退，Lv3 退回原位、Lv5 擊退更遠）、低探貼地斬風波、回身分月左右翻轉＋旋轉氣流
 * 舊版    : r3.521.0  (2026-12-08)　新增。打刀重整：移除四個特技（一息截隙、半月歸鞘、返脈斷風、翻潮織刃）；舊存檔裝在技能欄的特技自動換成已學會的技；
 *                                     千本櫻、櫻花亂舞補上 Lv10 說明（範圍 +20%、多一段，原本有效果沒寫）。
 * 依賴    : 13_weapons（G.WPN.LIST／BY／slots／lv）、170_wskill（說明寫回在前）
 * ========================================================================== */
'use strict';
(function () {
  const DROP = new Set(['special_breath', 'special_home', 'special_return', 'special_tide']);
  const MVD = { step_cut: '踏步突進橫斬，拉近距離；招式 Lv3 反手再橫斬一刀', diagonal_lane: '沿斜線移動到位後橫斬，大幅擊退（推搖桿上下決定方向）；招式 Lv3 斬完退回原位、Lv5 擊退更遠', low_probe: '從腳前貼地推出斬風波，命中緩速 40%' };
  const D10 = { sakura: '範圍 +20%，多一段迴旋斬', sakuramai: '範圍 +20%，多斬一次' };
  function boot() { const W = G.WPN; if (!W || !W.BY || !W.BY.katana || !W.LIST || !W.slots) return setTimeout(boot, 50);
    const clean = () => { const L = W.LIST.find(x => x.id === 'katana'), B = W.BY.katana;
      for (const o of [L, B]) if (o && o.sk && o.sk.some(s => DROP.has(s.id))) o.sk = o.sk.filter(s => !DROP.has(s.id));
      if (B && B.SK) for (const id of DROP) delete B.SK[id];
      for (const o of [L, B]) if (o && o.sk) for (const s of o.sk) if (D10[s.id] && s.d10 !== D10[s.id]) s.d10 = D10[s.id]
      const MD = G.MV2 && G.MV2.D && G.MV2.D.katana; for (const id in MVD) { if (MD && MD[id] && MD[id].d !== MVD[id]) MD[id].d = MVD[id]; if (B && B.mv) for (const m of B.mv) if (m.id === id && m.d !== MVD[id]) m.d = MVD[id]; } };
    clean(); setInterval(clean, 2000);   /* 170 會定時寫回說明，這裡跟著補 */
    const s0 = W.slots; W.slots = function () { const sl = s0.apply(this, arguments);
      try { if (sl && W.curId() === 'katana') for (const k of ['A', 'B']) if (sl[k] && DROP.has(sl[k])) { sl[k] = null; const B = W.BY.katana, nx = B.sk.find(s => s.t === '技' && W.lv(s.id) >= 1 && s.id !== sl.A && s.id !== sl.B); if (nx) sl[k] = nx.id; if (G.SAVE && G.SAVE.markDirty) G.SAVE.markDirty(); } } catch (e) { console.warn('katrw', e); }
      return sl; }; }
  boot();
})();
/* ---------- r3.522.0 招式重做：踏步引刃（橫斬，Lv3 兩刀）、斜線截路（沿路線移動→橫斬大擊退，Lv3 打完退回原位、Lv5 擊退更遠）、
 *            低探（從腳前貼地放出斬風波）、回身分月（左右翻轉轉身＋雙重旋轉氣流） ---------- */
(function () {
  function boot() { const MV2 = G.MV2, KT = G.KT; if (!MV2 || !MV2.D || !MV2.D.katana || !KT || !KT.ST || !G.KF || !G.KF.smear) return setTimeout(boot, 60);
    const D = MV2.D.katana, H = G.H, SC = G.SC, HH = () => G.HERO_H, S = y => SC.depth(y), lv = () => (G.WPN.mvLv ? G.WPN.mvLv() : 1), FX = (img, x, y, o) => G.SLASHFX && G.SLASHFX.fxSpr && G.SLASHFX.fxSpr(img, x, y, o);
    const sw = (c, o) => { const O = Object.assign({ r: 1.3, w: 0.34, sq: 0.32, sw: 4, life: 13, a0: -2.6, a1: 1.0, trail: 2.4, hf: 0, lv: 'mid', arc: 2.6 }, o);   /* 橫斬：扁平大弧＋判定 */
      G.KF.smear({ x: H.x, y: H.y, cy: 0.55, f: c.f, r: O.r, sq: O.sq, rot: O.rot || 0, a0: O.a0, a1: O.a1, w: O.w * 1.2, dur: Math.max(3, O.sw), life: O.life + 4, trail: O.trail, tier: O.lv === 'heavy' ? 1 : 0, lit: 1 });
      c.slash(Object.assign({}, O, { life: 0, shat: 0 })); };
    const walk = (x, y) => SC.walkable(x, y);
    if (D.step_cut) D.step_cut.run = function (c, t) { const s = KT.ST(c), two = lv() >= 3; if (t === 1 && two) c.a.T = Math.max(c.a.T, s + 12);
      if (t >= 1 && t < s) { c.move(1.2 / (s - 1), 0); if (t % 2) c.ghost(10); }
      if (t === s) sw(c, { a0: -2.6, a1: 1.0, m: 1.7, kb: 1.0 });
      if (two && t === s + 7) sw(c, { a0: 1.0, a1: -2.6, rot: 0.08, m: 1.1, kb: 1.2 }); };   /* Lv3：反手再橫斬一刀 */
    if (D.diagonal_lane) D.diagonal_lane.run = function (c, t) { const s = KT.ST(c), m = c.a.mvx, L = lv();
      if (t === 1) { const k = c.hh; m.p0 = [H.x, H.y]; m.dy = (G.IN.my || 0) > 0.2 ? 1 : (G.IN.my || 0) < -0.2 ? -1 : (H.y > (SC.y0 + SC.y1) / 2 ? -1 : 1); if (L >= 3) c.a.T = Math.max(c.a.T, s + 16);
        let e = null, bd = 1e9; for (const q of G.E) { if (q.st === 'dead' || q.delay > 0) continue; const dx = (q.x - H.x) * c.f, d = Math.hypot(q.x - H.x, (q.y - H.y) * 1.5); if (dx > 0 && d < 2.8 * k && d < bd) { bd = d; e = q; } }
        m.tx = e ? e.x - c.f * 0.8 * k : H.x + c.f * 1.3 * k; m.ty = e ? e.y + m.dy * 0.12 * k : H.y + m.dy * 0.45 * k; }   /* 斜線停在最近敵人的斬擊距離 */
      if (t >= 2 && t < s) { const u = 1 / (s - t), nx = H.x + (m.tx - H.x) * u, ny = H.y + (m.ty - H.y) * u; if (walk(nx, ny)) { H.x = nx; H.y = ny; } if (t % 2) c.ghost(8); }   /* 沿斜線移動（不打人） */
      if (t === s) { sw(c, { a0: -2.7, a1: 1.05, r: 1.45, m: 1.8, kb: L >= 5 ? 4.2 : 2.8, lv: 'heavy' }); KT.dust && KT.dust(H.x + c.f * 0.6 * c.hh, H.y, 0.5, 8, 1.2); G.SC.shake = Math.max(G.SC.shake || 0, 3); }   /* 到位後橫斬＋大擊退 */
      if (L >= 3 && t > s + 3 && t <= s + 13) { const [x0, y0] = m.p0, u = 1 / (s + 14 - t), nx = H.x + (x0 - H.x) * u, ny = H.y + (y0 - H.y) * u; if (walk(nx, ny)) { H.x = nx; H.y = ny; } if (t % 2) c.ghost(8); } };   /* Lv3：退回原位 */
    if (D.low_probe) D.low_probe.run = function (c, t) { const s = KT.ST(c);
      if (t === s) { const k = c.hh; FX('ng_D1', H.x + c.f * 0.15 * k, H.y - 0.04 * k, { f: c.f, life: 420, s: 0.62, sy: 0.75, sx0: 0.35, sx1: 1.25, ax: 0, mode: 'lighter', a: 0.9, ink: 0.55 });   /* 從腳前貼地推出斬風波 */
        FX('ng_D2', H.x + c.f * 0.9 * k, H.y - 0.08 * k, { f: c.f, t: -40, life: 620, s: 0.5, grow: 0.4, rise: 8, mode: 'source-over', col: '#b5a27c', a: 0.55 });
        const hs = c.hit({ shape: 'line', len: 1.9, w: 0.4, m: 1.5, slow: 40, lv: 'light', kind: 'pierce' }) || []; for (const e of hs) { G.KF.frost && G.KF.frost(e, 120); KT.tag && KT.tag(e, '緩速', '#9fd0ff'); } } };
    if (D.turning_sweep) D.turning_sweep.run = function (c, t) { const s = KT.ST(c), m = c.a.mvx;
      if (t === 1) { m.f0 = H.face; FX('ng_B2', H.x, H.y - 0.05 * c.hh, { life: 520, s: 0.62, sy: 0.55, grow: 0.25, mode: 'lighter', a: 0.85, ink: 0.45, spin: 0.02 }); }   /* 腳下雙重旋轉氣流 */
      if (t > 1 && t < s) { if (t % 3 === 0) { H.face = -H.face; c.a.face0 = H.face; } }   /* 左右翻轉＝轉身 */
      if (t === s) { H.face = m.f0; c.a.face0 = m.f0; sw(c, { a0: Math.PI, a1: -Math.PI * 1.02, shape: 'circle', hr: 1.45, sq: 0.38, r: 1.35, sw: 7, life: 16, trail: 3.6, m: 2.1 });
        FX('ng_B3', H.x, H.y - 0.5 * c.hh, { life: 460, s: 0.5, grow: 0.5, mode: 'lighter', a: 0.8, ink: 0.4, spin: -0.02 }); KT.dust && KT.dust(H.x, H.y, 0.5, 8, 1.3); } };
  }
  boot();
})();
