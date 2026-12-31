/* ==========================================================================
 * 神諭之地 — 116_yari_fx.js
 * 版本    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 長槍招式特效
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *           1140　116_yari_fx
 *           1550　169_yarifx
 * ========================================================================== */

/* ■ 116_yari_fx
 * 依賴    : 111_katana_fx（G.KF：add／spr／PAL／K／smear／motes／puff／light）、77_moves（c.thrust 會把參數轉給 VX.thrust）、85_normal（MV2.N）。
 */
G.MOD(1140, '116_yari_fx', (function () {
  'use strict';
/* ===== r3.551 長槍資料搬入（逐字搬移；原本在 79_mv_pole.js、82_ult.js、81_hiden.js、83_skills.js；順序同原本載入順序；各段自帶用到的小工具副本） ===== */
/* --- 原 79_mv_pole.js 長槍段 --- */
try {
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H; if (!MV2 || !VX) return;
  const YC = { col: '190,215,255', edge: '255,255,255', tip: '255,225,140' };
  const th = (c, o) => c.thrust(Object.assign({ len: 1.8, w: 0.22, cy: 0.55, ext: 3, life: 12, col: YC.col, edge: YC.edge, tip: YC.tip, lv: 'light' }, o));
  const ys = (c, o) => c.slash(Object.assign({ r: 1.4, w: 0.18, sq: 0.42, sw: 5, life: 14, col: YC.col, edge: YC.edge, a0: -2.2, a1: 1.0 }, o));
  const ring = (c, o) => c.slash(Object.assign({ a0: -Math.PI, a1: Math.PI * 1.05, sq: 0.4, sw: 8, life: 18, trail: 4, shape: 'circle', hr: (o.r || 1.3) + 0.15 }, o));
  const mark = c => { c.a.mvx.hit = 1; MV2.onHit(c.a); };
  /* ---------------- 槍 ---------------- */
  MV2.reg('yari', {
    long_pierce: { n: '長穿', cat: '起', T: 30, cx: 22, run(c, t) { if (t <= 10) c.move(0.2, 0); if (t % 3 === 0 && t < 10) c.ghost(10); if (t === 9) { th(c, { len: 1.9, m: 1.3, lv: 'mid' }); VX.streak({ x: c.x, y: c.y, face: c.f, len: 1.4, n: 5, life: 8 }); } } },
    tip_probe: { n: '追步連點', cat: '起', T: 26, cx: 19, run(c, t) { if (t === 5) th(c, { len: 1.6, w: 0.16, m: 0.6, ang: -0.04 }); if (t === 11) th(c, { len: 1.7, w: 0.16, m: 0.7, ang: 0.04 }); } },
    intercept_thrust: { n: '攔刺', cat: '起', T: 30, cx: 23, run(c, t) { if (t === 3) VX.glow({ x: c.x + c.f * 0.5 * c.hh, y: c.y, z: 0.55, r: 0.35, col: '220,230,255', life: 8 }); if (t === 10) th(c, { len: 1.6, m: 1.0, kb: 1.2, lv: 'mid' }); } },
    double_thrust: { n: '穿身雙刺', cat: '連', T: 30, cx: 23, run(c, t) { if (t === 6) th(c, { len: 1.8, m: 0.7, ang: -0.08, cy: 0.62 }); if (t === 12) th(c, { len: 1.9, m: 0.8, ang: 0.06, cy: 0.48 }); if (t < 14) c.move(0.03, 0); } },
    side_gap: { n: '側隙', cat: '連', T: 30, cx: 23, run(c, t) { if (t <= 9) c.move(0.02, (G.IN.my || 0.6) * 0.08); if (t === 3) c.ghost(10); if (t === 10) th(c, { len: 1.5, m: 1.1 }); } },
    rising_point: { n: '挑穗追天', cat: '連', T: 32, cx: 25, run(c, t) { if (t === 8) { th(c, { len: 1.3, ang: -0.9, m: 1.1, launch: 50, lv: 'mid', hw: 0.6 }); ys(c, { a0: 1.0, a1: -1.9, sq: 1, r: 1.2, w: 0.14, m: 0 }); VX.spark({ x: c.x + c.f * 0.6 * c.hh, y: c.y, z: 0.9 * c.hh, n: 8, up: 4, spd: 3, col: '220,235,255' }); } } },
    ground_sweep: { n: '盤槍掃', cat: '連', T: 30, cx: 23, run(c, t) { if (t === 6) { ring(c, { r: 1.3, w: 0.16, cy: 0.18, col: YC.col, edge: YC.edge, m: 0.9, slow: 30 }); VX.smoke({ x: c.x, y: c.y, z: 4, n: 4, r: 0.18, life: 26, a: 0.3, col: '180,165,140' }); } } },
    shaft_break: { n: '天墜石突', cat: '收', T: 36, cx: 30, run(c, t) { if (t === 1) VX.glow({ x: c.x + c.f * 0.4 * c.hh, y: c.y, z: 0.55, r: 0.3, col: '255,225,140', life: 10 }); if (t > 4 && t <= 11) { c.move(0.13, 0); if (t % 3 === 0) c.ghost(10); } if (t === 12) { th(c, { len: 1.6, w: 0.32, m: 1.4, def: 20, lv: 'heavy', ext: 2 }); c.later(2, () => VX.shard({ x: c.x + c.f * 1.2 * c.hh, y: c.y, z: 0.55, n: 8, col: '200,215,240' })); } if (t >= 12 && t < 16) c.move(0.06, 0); } },
    focused_point: { n: '回馬槍', cat: '收', T: 44, cx: 38, run(c, t) { if (t === 1) VX.custom((o, ctx) => { const s = G.SC.depth(H.y), k = G.HERO_H * s, q = o.t / o.life, x = H.x + o.f * 1.1 * k, y = H.y - 0.55 * k; ctx.save(); ctx.globalCompositeOperation = 'lighter';
          for (let i = 0; i < 12; i++) { const a = i * 0.52 + o.t * 0.2, r = (1 - q) * k * 0.7; ctx.fillStyle = 'rgba(255,225,150,' + (0.3 + 0.6 * q) + ')'; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.6, 1.8 * s, 0, 6.283); ctx.fill(); } ctx.restore(); }, 20, 'o', { f: c.f });
        if (t === 21) { th(c, { len: 2.5, w: 0.3, m: 2.2, lv: 'heavy', ext: 2, life: 16, crit: Math.random() < 0.4 }); VX.ring({ x: c.x + c.f * 2.3 * c.hh, y: c.y, z: 0.55, sq: 1, r0: 0.1, r1: 0.6, life: 12, col: '255,230,160', lw: 0.05 }); G.SC.shake = 4; } } },
    pulling_retreat: { n: '拉退', cat: '收', T: 34, cx: 28, run(c, t) { if (t === 6) { const hs = c.hit({ shape: 'line', len: 1.9, w: 0.35, m: 1.0, lv: 'mid', kind: 'pierce' }); th(c, { len: 1.8, m: 0 }); for (const e of hs) e.x += (H.x + c.f * 0.6 * c.hh - e.x) * 0.5; }
        if (t > 8 && t <= 18) c.move(-0.1, 0); if (t === 10) c.ghost(10); } },
    fixed_line: { n: '撐竿越', cat: '收', T: 40, cx: 34, run(c, t) { if (t === 2) VX.custom((o, ctx) => { const s = G.SC.depth(H.y), k = G.HERO_H * s, a = 1 - o.t / o.life; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(200,220,255,' + 0.8 * a + ')'; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(H.x + o.f * 0.2 * k, H.y - 0.5 * k); ctx.lineTo(H.x + o.f * 1.6 * k, H.y - 0.5 * k); ctx.stroke(); ctx.restore(); }, 36, 'o', { f: c.f }); if (t === 30) mark(c); },
      counter(c, e) { mark(c); th(c, { len: 1.8, m: 1.4, lv: 'heavy', kb: 1.5 }); } },
    shaft_gate: { n: '柄返', cat: '架', T: 34, cx: 28, run(c, t) { if (t === 2) VX.glow({ x: c.x + c.f * 0.3 * c.hh, y: c.y, z: 0.55, r: 0.4, col: '210,225,255', life: 10 }); if (t === 26) mark(c); },
      counter(c, e) { mark(c); ring(c, { r: 1.25, w: 0.16, col: YC.col, edge: YC.edge, m: 1.3, lv: 'heavy', kb: 1.2 }); } }
  });
})();
} catch (e) { console.error('116_yari_fx 原79長槍段', e); }
/* --- 原 82_ult.js 長槍段 --- */
try {
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H; if (!MV2 || !VX) return;
  const big = (c, o) => c.hit(Object.assign({ lv: 'hiden' }, o));
  /* ---------- 槍・龍牙：主角突進 4 身高，金色光龍從槍尖竄出、往前飛 6 身高（Lv3 起 7；波浪路徑），龍頭掃過的敵人各中一次，終點炸開後龍往上盤旋消失 ---------- */
  const ryuga = { n: '龍牙', T: 60, run(c, t) { const m = c.a.mvx, k = c.hh, lv = m.lv || 1;
      if (t === 1) { MV2.intro(c, '255,210,120', 60); m.skip = []; const x0 = c.x + c.f * 0.9 * k, y0 = c.y, f = c.f, D = lv >= 3 ? 7 : 6, T0 = 6, T1 = 32;
        m.head = tt => { if (tt <= T0) return [x0 - f * (T0 - tt) * 0.12 * k, y0, (0.3 + (T0 - tt) * 0.02) * k];   // 從槍尖竄出（龍身先藏在主角身後）
          if (tt <= T1) { const u = (tt - T0) / (T1 - T0), e = 1 - (1 - u) * (1 - u); return [x0 + f * D * e * k, y0 + Math.sin(u * 6) * 0.3 * k, (0.95 + Math.sin(u * 8) * 0.7) * k]; }
          const v = tt - T1; return [x0 + f * D * k + f * Math.sin(v * 0.25) * 0.8 * k, y0, (0.75 + v * 0.32) * k]; };   // 終點後往上盤旋
        MV2.dragon(m.head, { life: 54, len: 16, w: 0.5, pal: 'gold', fade: 40, step: (o, tt) => { if (tt < T0 || tt > T1) return; const p = m.head(tt);
            const hs = big(c, { shape: 'circle', x: p[0], y: p[1], r: 1.1, m: 2.2, kind: 'pierce', lv: 'heavy', skip: m.skip, col: '255,210,120' }); for (const e of hs) { m.skip.push(e); VX.spark({ x: e.x, y: e.y, z: 0.5 * k, n: 8, spd: 5, col: '255,220,150' }); } } });
        m.end = [x0 + f * D * k, y0]; }
      if (t >= 6 && t < 18) { c.move(0.34, 0); H.inv = Math.max(H.inv, 16); if (t % 3 === 0) MV2.ghostAt(H.x, H.y, H.face, 12); }
      if (t === 6) c.thrust({ len: 1.6, w: 0.3, cy: 0.55, ext: 3, life: 12, col: '255,215,130', edge: '255,255,255', tip: '255,240,200' });
      if (t === 33) { const [x, y] = m.end; VX.pillar({ x, y, h: 4, w: 1.6, big: 1, life: 24 }); VX.sigil({ x, y, r: 1.8, big: 1, life: 30 }); VX.crack({ x, y, r: 1.5 }); VX.ring({ x, y, r1: 2.4, life: 20, col: '255,225,160', lw: 0.12 });
        big(c, { shape: 'circle', x, y, r: lv >= 3 ? 2.0 : 1.6, m: lv >= 5 ? 3.4 : 2.6, kind: 'blunt', kb: 2 }); VX.flash(2); G.SC.shake = 8; } } };
  MV2.U.yari = { ultimate_ryuga: ryuga };
})();
} catch (e) { console.error('116_yari_fx 原82長槍段', e); }
/* --- 原 81_hiden.js 長槍段 --- */
try {
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H, SC = G.SC, HH = G.FN.hh, S = G.FN.depth; if (!MV2 || !VX) return;
  const rnd = G.FN.rnd;
  const tgt = (c, r) => MV2.near(c, r || 10) || null;
  const ptAhead = G.FN.ahead;
  const tp = (x, y) => { if (SC.walkable(x, y)) { H.x = x; H.y = y; } else { const p = SC.snap && SC.snap(x, y, 'walk', 120); if (p) { H.x = p[0]; H.y = p[1]; } } };
  function intro(c, col, T) { VX.dim(T || 60, 0.5); VX.glow({ x: c.x, y: c.y, z: 0.6, r: 1.0, col, life: 14 }); VX.ring({ x: c.x, y: c.y, r1: 1.4, life: 16, col }); G.SC.shake = 3; }
  const big = (c, o) => c.hit(Object.assign({ lv: 'hiden' }, o));
  const ghostAt = (x, y, face, life, alpha) => { const u = G.WPN.unit && G.WPN.unit(), fr = G.heroFrame && G.heroFrame(); if (u && fr) G.FX.push({ k: 'ghost', u: u.key, fr, x, y, face, s: S(y) * G.WPN.actK(H.act && H.act.name), t: 0, life: life || 16 }); };
  function fall(c, x, y, o) { const life = o.life || 14, dx = (o.dx || -1.2) * c.hh, h = (o.h || 5) * c.hh, s = S(y);
    VX.custom((q, ctx) => { const u = Math.min(1, q.t / life), px = x + dx * (1 - u), pz = h * (1 - u), ang = Math.atan2(h, -dx); ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const L = (o.len || 1.4) * c.hh, g = ctx.createLinearGradient(px, y - pz, px - Math.cos(ang) * L * Math.sign(-dx || 1), y - pz - Math.sin(ang) * L); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(' + o.col + ',.8)'); g.addColorStop(1, 'rgba(' + o.col + ',0)');
      ctx.strokeStyle = g; ctx.lineWidth = (o.w || 3) * s; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(px, y - pz); ctx.lineTo(px - (dx / Math.hypot(dx, h)) * L, y - pz - (h / Math.hypot(dx, h)) * L); ctx.stroke();
      if (o.arrow) { ctx.globalCompositeOperation = 'source-over'; ctx.translate(px, y - pz); ctx.rotate(Math.atan2(h, -dx)); VX.arrowShape(c.hh * (o.big ? 1.2 : 0.55), c.hh * (o.big ? 0.04 : 0.018), o.col, !!o.big); }
      ctx.restore(); }, life, 'o');
    c.later(life, () => { VX.glow({ x, y, z: 0.1, r: o.big ? 1.2 : 0.6, col: o.col, life: 10 }); VX.ring({ x, y, r1: o.big ? 2.0 : 0.8, life: 14, col: o.col }); VX.smoke({ x, y, n: o.big ? 4 : 2, r: 0.15, life: 26, a: 0.3, col: '170,160,150' }); if (o.big) VX.crack({ x, y, r: 1.4, n: 10, col: o.col });
      big(c, { shape: 'circle', x, y, r: o.r || 0.8, m: o.m || 0.5, kind: o.arrow ? 'arrow' : 'blunt', col: o.col }); if (o.on) o.on(x, y); }); }
  const D = {};
  /* ---------------- 槍 ---------------- */
  const YG = '190,215,255';
  D.yari = [
    { id: 'y_hyakusen', n: '百穿', seq: ['tip_probe', 'double_thrust', 'focused_point'], hint: '追步連點，穿身雙刺，回馬一槍', clip: 'skill_senso_master', T: 50,
      run(c, t) { if (t === 1) intro(c, YG, 50); if (t >= 6 && t < 26) { for (let i = 0; i < 3; i++) VX.thrust({ x: c.x, y: c.y, face: c.f, len: rnd(1.6, 2.3), w: 0.1, cy: rnd(0.35, 0.8), ang: rnd(-0.42, 0.42), ext: 1, life: 6, col: YG, edge: '255,255,255', tip: '255,225,140', lines: 1 }); if (t % 2 === 0) big(c, { shape: 'sector', r: 2.3, arc: 0.9, m: 0.32, kind: 'pierce', lv: 'heavy' }); }
        if (t === 30) { VX.thrust({ x: c.x, y: c.y, face: c.f, len: 3.2, w: 0.4, cy: 0.55, ext: 2, life: 18, col: YG, edge: '255,255,255', tip: '255,225,140', lines: 5 }); VX.ring({ x: c.x + c.f * 2.6 * c.hh, y: c.y, z: 0.55, sq: 1, r0: 0.1, r1: 0.9, life: 14, col: '255,230,160', lw: 0.06 }); big(c, { shape: 'line', len: 3.3, w: 0.5, m: 1.2, kind: 'pierce' }); VX.flash(1); G.SC.shake = 6; } } },
    { id: 'y_shoryu', n: '昇龍天穿', seq: ['rising_point', 'double_thrust', 'focused_point'], hint: '挑空追擊，穿身雙刺，回馬一槍', clip: 'skill_shoryu_master', T: 58,
      run(c, t) { if (t === 1) intro(c, '255,215,130', 58); const [px, py] = ptAhead(c, 1.0);
        if (t === 4) { big(c, { shape: 'circle', x: px, y: py, r: 1.0, m: 0.6, kind: 'pierce', lv: 'heavy', launch: 80 }); const k = c.hh, f = c.f;   // r3.36.0：光龍從地面往上衝天
          MV2.dragon(tt => tt <= 0 ? [px, py, 0] : [px + f * Math.sin(tt * 0.2) * 0.45 * k, py, Math.min(tt, 30) * 0.26 * k + Math.max(0, tt - 30) * 0.1 * k], { life: 44, len: 16, w: 0.46, pal: 'gold', fade: 32 }); VX.crack({ x: px, y: py, r: 1.1 }); }
        if (t === 14 || t === 19) { VX.thrust({ x: px - c.f * 0.6 * c.hh, y: py, face: c.f, len: 1.4, w: 0.18, cy: 1.6, ang: -0.6, ext: 1, life: 8, col: YG, edge: '255,255,255' }); big(c, { shape: 'circle', x: px, y: py, r: 1.0, m: 0.5, kind: 'pierce', lv: 'heavy' }); }
        if (t === 32) { fall(c, px, py, { col: '255,225,150', h: 4, dx: 0.001, life: 6, len: 2.2, w: 5, big: 1, r: 1.4, m: 2.0 }); c.later(6, () => { VX.beam({ x: px, y: py, w: 0.4, h: 4, life: 18, col: '255,225,150' }); VX.flash(2); G.SC.shake = 8; }); } } },
    { id: 'y_ryusei', n: '流星槍', seq: ['long_pierce', 'side_gap', 'focused_point'], hint: '長驅，側入，回馬一槍', clip: 'skill_ryusei_master', T: 64,
      run(c, t) { if (t === 1) { intro(c, YG, 64); const e = tgt(c, 7); c.a.mvx.p = e ? [e.x, e.y] : ptAhead(c, 1.5); } const [px, py] = c.a.mvx.p, k = c.hh;
        [[4, -1.4, 0.3], [9, 1.4, -0.3], [14, -1.2, -0.4], [19, 1.2, 0.4]].forEach(([f, dx, dy], i) => { if (t === f) { ghostAt(H.x, H.y, H.face, 12); tp(px + dx * k, py + dy * k); H.face = dx < 0 ? 1 : -1; VX.thrust({ x: H.x, y: H.y, face: H.face, len: 2.6, w: 0.16, cy: 0.55, ang: -dy * 0.2, ext: 1, life: 8, col: YG, edge: '255,255,255', tip: '255,225,140' }); big(c, { shape: 'circle', x: px, y: py, r: 1.0, m: 0.4, kind: 'pierce', lv: 'heavy', face: H.face }); } });
        if (t === 26) { tp(px - c.f * 2.2 * k, py); H.face = c.f; VX.glow({ x: px - 1.0 * k, y: py, z: 5, r: 0.5, col: '255,235,180', life: 16 }); }
        if (t === 32) fall(c, px, py, { col: '255,225,150', h: 5.5, dx: -1.6, life: 12, len: 2.6, w: 6, big: 1, r: 1.6, m: 1.8, on: () => { VX.flash(2); G.SC.shake = 8; VX.shard({ x: px, y: py, z: 0.05, n: 14, col: '150,130,110' }); } }); } },
    { id: 'y_kaiten', n: '迴天', seq: ['ground_sweep', 'shaft_gate', 'ground_sweep'], hint: '盤槍掃地，柄返反擊，再掃', clip: 'special_return', T: 50,
      run(c, t) { if (t === 1) intro(c, YG, 50); [[5, 1.3], [12, 1.6], [19, 1.9]].forEach(([f, r], i) => { if (t === f) { VX.ribbon({ x: c.x, y: c.y, face: c.f, a0: Math.PI, a1: -Math.PI * 1.03, sq: 0.42, r, w: 0.18 + i * 0.06, cy: 0.3 + i * 0.1, sw: 6, life: 14, col: YG, edge: '255,255,255', trail: 5, ew: 1.4 }); big(c, { shape: 'circle', r: r + 0.1, m: 0.6, kind: 'cut', lv: 'heavy' }); } });
        if (t === 28) { VX.ring({ x: c.x, y: c.y, r1: 3.0, life: 20, col: '210,230,255', lw: 0.12 }); VX.wind({ x: c.x, y: c.y, r: 2.2, n: 6, life: 18, col: '220,235,255', face: c.f, spin: 0.5 }); big(c, { shape: 'circle', r: 2.8, m: 1.2, kind: 'blunt', kb: 3 }); VX.flash(1); G.SC.shake = 6; } } },
    { id: 'y_bakuryu', n: '縛龍', seq: ['intercept_thrust', 'pulling_retreat', 'shaft_break'], hint: '截擊，鉤近，躍起砸落', clip: 'special_lane', T: 50,
      run(c, t) { if (t === 1) { intro(c, '255,215,130', 50); c.a.mvx.e = tgt(c, 7); } const e = c.a.mvx.e, k = c.hh;
        if (t === 4 && e) VX.custom((o, ctx) => { if (e.st === 'dead') return; const s = S(e.y), x0 = H.x + c.f * 0.6 * k, y0 = H.y - 0.55 * k, x1 = e.x, y1 = e.y - 0.55 * HH() * s * (e.ratio || 1); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,215,130,.9)'; ctx.lineWidth = 2.5 * s;
            ctx.beginPath(); for (let i = 0; i <= 16; i++) { const u = i / 16, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u + Math.sin(u * 18 + o.t * 0.6) * 4 * s; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); ctx.restore(); }, 24, 'o');
        if (t === 10 && e) big(c, { shape: 'circle', x: e.x, y: e.y, r: 0.6, m: 0.5, kind: 'pierce', lv: 'heavy', stun: 60 });
        if (t > 12 && t <= 22 && e && e.st !== 'dead' && !e.bb && !e.boss) { e.x += (H.x + c.f * 0.8 * k - e.x) * 0.25; e.y += (H.y - e.y) * 0.25; }
        if (t === 26) { VX.thrust({ x: c.x, y: c.y, face: c.f, len: 2.2, w: 0.42, cy: 0.55, ext: 2, life: 16, col: YG, edge: '255,255,255', tip: '255,225,140', lines: 5 }); c.later(2, () => { VX.shard({ x: c.x + c.f * 1.2 * k, y: c.y, z: 0.55, n: 14, col: '210,220,240' }); big(c, { shape: 'line', len: 2.3, w: 0.6, m: 2.6, kind: 'pierce', def: 30 }); VX.flash(2); G.SC.shake = 7; }); } } }
  ];
  MV2.hiden('yari', D.yari);
})();
} catch (e) { console.error('116_yari_fx 原81長槍段', e); }
/* --- 原 83_skills.js 長槍段 --- */
try {
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H, HH = G.FN.hh, S = G.FN.depth; if (!MV2 || !VX) return;
  const TAU = 6.2832, LV = G.FN.moveLv;
  const mark = G.FN.hitOnce;
  const YR = { col: '190,215,255', edge: '255,255,255', tip: '255,225,140' };
  const rib = (c, P, o) => c.slash(Object.assign({ r: 1.2, w: 0.3, sq: 0.45, sw: 4, life: 14, a0: -2.2, a1: 0.9, trail: 2.2, shat: 7, lv: 'mid' }, P, o));
  const thr = (c, o) => c.thrust(Object.assign({ len: 1.8, w: 0.22, cy: 0.55, ext: 3, life: 12, col: YR.col, edge: YR.edge, tip: YR.tip, lv: 'mid' }, o));
  const spin = (c, P, o) => rib(c, P, Object.assign({ a0: -Math.PI, a1: Math.PI * 1.03, sw: 7, life: 16, trail: 4.2, shape: 'circle', hr: (o.r || 1.3) + 0.15 }, o));
  const crack = (c, x, r, col) => { VX.crack({ x, y: c.y, r, n: 9, col }); VX.ring({ x, y: c.y, r1: r * 1.2, life: 16, col: '255,230,180' }); VX.shard({ x, y: c.y, z: 0.05, n: 9, col: '150,130,110' }); VX.smoke({ x, y: c.y, z: 4, n: 4, r: 0.2, life: 32, a: 0.35, col: '160,145,125' }); G.SC.shake = Math.max(G.SC.shake || 0, 5); };
  const field = (c, x, y, r, life, m, col, kind) => { const fire = /^255,1[0-4][0-9],/.test(col) && VX.burn2 && VX.frames2('fx_burn'); if (fire) VX.burn2({ x, y, r: r * 1.1, life });   // r3.37.0：火系場地改用燃燒地面素材
    return VX.custom((o, ctx) => { if (fire) return; const s = S(y), k = HH() * s, a = Math.min(1, o.t / 8) * Math.min(1, (o.life - o.t) / 20); ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let j = 0; j < 10; j++) { const an = j * 0.628 + o.t * 0.04, rr = r * k * (0.3 + 0.7 * ((j * 37) % 10) / 10), px = x + Math.cos(an) * rr, py = y + Math.sin(an) * rr * 0.38, h = (0.18 + 0.1 * Math.sin(o.t * 0.4 + j)) * k;
        const g = ctx.createLinearGradient(px, py, px, py - h); g.addColorStop(0, 'rgba(' + col + ',' + 0.8 * a + ')'); g.addColorStop(1, 'rgba(' + col + ',0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(px, py - h / 2, 0.07 * k, h / 2, 0, 0, TAU); ctx.fill(); } ctx.restore(); }, life, 'g',
    { step: (o, t) => { if (t % 30 === 15) c.hit({ shape: 'circle', x, y, r, m, lv: 'light', kind: kind || 'blunt', col }); } }); };
  function spike(x, y, k) { VX.custom((o, ctx) => { const s = S(y), u = Math.min(1, o.t / 4), a = o.t > 20 ? (o.life - o.t) / (o.life - 20) : 1, h = 0.9 * k * u, w = 0.12 * k; ctx.save(); ctx.globalAlpha = a;
      const g = ctx.createLinearGradient(x - w, y, x + w, y); g.addColorStop(0, '#6d7a90'); g.addColorStop(0.5, '#e8eef8'); g.addColorStop(1, '#7c879c'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - w, y); ctx.lineTo(x, y - h); ctx.lineTo(x + w, y); ctx.closePath(); ctx.fill();
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,230,160,' + a + ')'; ctx.beginPath(); ctx.arc(x, y - h, 2.5 * s, 0, TAU); ctx.fill(); ctx.restore(); }, 30, 'o'); VX.shard({ x, y, z: 0.05, n: 3, col: '150,130,110' }); VX.smoke({ x, y, z: 3, n: 1, r: 0.12, life: 20, a: 0.3, col: '170,160,140' }); }
  const U = {};
  /* ================= 槍（銀藍、槍尖金） ================= */
  U.yari = {
    skill_ryusei: { n: '流星突', kind: 'skill', T: 46, run(c, t) { const lv = LV(c), m = c.a.mvx; if (t === 2) { c.ghost(14); VX.streak({ x: c.x, y: c.y, ang: -1.57, face: 1, len: 1.8, n: 6, life: 10, cy: 1, col: '230,240,255' }); m.x0 = c.x; }
        if (t > 4 && t <= 18) c.move(2.5 / 14, 0);
        if (t === 12) VX.custom((o, ctx) => { const s = S(H.y), k = HH() * s, u = Math.min(1, o.t / 8), px = H.x + c.f * 0.2 * k, py = H.y - (2.4 - 2.2 * u) * k, a = 1 - Math.max(0, o.t - 8) / 6; ctx.save(); ctx.globalCompositeOperation = 'lighter';
            const g = ctx.createLinearGradient(px - c.f * 0.6 * k, py - 1.6 * k, px, py); g.addColorStop(0, 'rgba(255,220,140,0)'); g.addColorStop(1, 'rgba(255,250,230,' + a + ')'); ctx.strokeStyle = g; ctx.lineWidth = 10 * s; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(px - c.f * 0.6 * k, py - 1.6 * k); ctx.lineTo(px, py); ctx.stroke(); ctx.restore(); }, 14, 'o');
        if (t === 20) { const x = c.x + c.f * 0.4 * c.hh, r = lv >= 3 ? 1.3 : 1.0; crack(c, x, r * 1.2, '220,235,255'); VX.beam({ x, y: c.y, w: 0.25, h: 2.5, life: 14, col: '220,235,255' }); c.hit({ shape: 'circle', x, y: c.y, r, m: 2.0, lv: 'heavy', kind: 'pierce', kb: 1 }); if (lv >= 5) field(c, x, c.y, r, 180, 0.3, '200,225,255', 'pierce'); } } },
    skill_senso: { n: '旋槍', kind: 'skill', T: 50, run(c, t) { const lv = LV(c), n = 8 + (lv >= 3 ? 4 : 0); for (let i = 0; i < n; i++) if (t === 4 + i * 3) { thr(c, { len: (lv >= 5 && i === n - 1) ? 4 : 1.43, w: 0.16, ang: Math.sin(i * 1.9) * 0.12, cy: 0.55 + Math.cos(i * 1.9) * 0.08, ext: 1, life: 7, m: 0.35, lv: i === n - 1 ? 'heavy' : 'light', lines: 1 });
          VX.custom((o, ctx) => { const s = S(H.y), k = HH() * s, a = 1 - o.t / o.life; ctx.save(); ctx.translate(H.x + c.f * 0.9 * k, H.y - 0.55 * k); ctx.scale(c.f, 1); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(210,225,255,' + 0.7 * a + ')'; ctx.lineWidth = 1.5 * s; for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.ellipse(j * 0.2 * k, 0, 0.08 * k, (0.25 - j * 0.05) * k, 0, o.t * 0.8 + j, o.t * 0.8 + j + 4); ctx.stroke(); } ctx.restore(); }, 6, 'o'); } c.a.T = 10 + n * 3; } },
    skill_shoryu: { n: '昇龍', kind: 'skill', T: 46, run(c, t) { const lv = LV(c); if (t === 6) { thr(c, { len: 1.4, ang: -1.0, w: 0.26, m: 1.8, launch: 60, stun: 50, lv: 'heavy', hw: 0.6 }); const x0 = c.x + c.f * 0.9 * c.hh, y0 = c.y, f = c.f, k = c.hh;
          MV2.dragon(tt => tt <= 0 ? [x0 - f * tt * 0.02 * k, y0, 0] : [x0 + f * Math.sin(tt * 0.22) * 0.35 * k, y0, Math.min(tt, 30) * 0.2 * k + Math.max(0, tt - 30) * 0.08 * k], { life: 44, len: 15, w: 0.42, pal: 'azure', fade: 32 });   // 龍頭在前、從槍尖往上衝天
          VX.spr({ u: 'p_shiro_fx', n: 'heavy_quake', x: x0, y: y0, w: 2.2, sy: 0.85, l: 'g', life: 24 }); }
        if ((lv >= 3) && t === 20) { thr(c, { len: 1.5, ang: -0.6, w: 0.22, m: 0.9, lv: 'heavy' }); } if (lv >= 5 && t === 28) { thr(c, { len: 1.6, ang: 0.4, w: 0.26, m: 1.0, lv: 'heavy', kb: 1.5 }); } } },
    skill_sorin: { n: '槍林', kind: 'skill', T: 46, run(c, t) { const lv = LV(c), rows = lv >= 3 ? [-0.35, 0.35] : [0]; if (t === 8) { const x0 = c.x, y0 = c.y, f = c.f, k = c.hh, sk = [];
          for (const dy of rows) for (let i = 0; i < 8; i++) c.later(i * 2, () => { const x = x0 + f * (0.6 + i * 0.45) * k, y = y0 + dy * k; spike(x, y, k); c.hit({ shape: 'circle', x, y, r: 0.45, m: 1.2 / rows.length * 0.7, lv: i === 7 ? 'heavy' : 'mid', kind: 'pierce', launch: 30, skip: sk }).forEach(e => sk.push(e)); if (lv >= 5 && i % 3 === 0) field(c, x, y, 0.5, 120, 0.15, '200,220,255', 'pierce'); }); } } },
    special_backpierce: { n: '退步穿陣', kind: 'skill', T: 34, run(c, t) { const lv = LV(c); if (t <= 8) c.move(-0.08, 0); if (t === 9) { H.face = -H.face; c.a.face0 = H.face; } if (t === 12) { thr(c, { len: 1.6, w: 0.24, m: 1.6 * (lv >= 3 ? 1.3 : 1), lv: 'heavy', crit: lv >= 5 }); VX.streak({ x: c.x, y: c.y, face: c.f, len: 1.4, n: 5, life: 8 }); } } },
    special_deny: { n: '架勢拒進', kind: 'guard', cat: '架', T: 124, run(c, t) { const lv = LV(c); c.a.T = lv >= 3 ? 184 : 124; if (t === 1) VX.custom((o, ctx) => { if (H.act !== c.a) { o.t = o.life; return; } const s = S(H.y), k = HH() * s, a = Math.min(1, o.t / 6), p = (o.t % 18) / 18; ctx.save(); ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = 'rgba(200,220,255,' + 0.9 * a + ')'; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(H.x + o.f * 0.2 * k, H.y - 0.5 * k); ctx.lineTo(H.x + o.f * 1.7 * k, H.y - 0.5 * k); ctx.stroke(); ctx.fillStyle = 'rgba(255,225,150,' + a + ')'; ctx.beginPath(); ctx.arc(H.x + o.f * 1.7 * k, H.y - 0.5 * k, 3 * s, 0, TAU); ctx.fill();
          ctx.strokeStyle = 'rgba(200,220,255,' + 0.5 * (1 - p) * a + ')'; ctx.beginPath(); ctx.ellipse(H.x + o.f * 1.7 * k, H.y - 0.5 * k, 0.1 * k + p * 0.4 * k, 0.4 * k * (0.5 + p), 0, 0, TAU); ctx.stroke(); ctx.restore(); }, 190, 'o', { f: c.f });
        if (t % 10 === 0) for (const e of G.E) if (e.st !== 'dead' && !e.bb && !e.boss && (e.x - H.x) * c.f > 0 && (e.x - H.x) * c.f < 1.8 * c.hh && Math.abs(e.y - H.y) < 0.4 * c.hh) e.x = H.x + c.f * 1.8 * c.hh; if (t === 30) mark(c); },
      counter(c, e) { mark(c); thr(c, { len: 1.9, w: 0.26, m: 1.5 * (LV(c) >= 5 ? 1.5 : 1), lv: 'heavy', kb: 1.5 }); } },
    special_lane: { n: '串刺封路', kind: 'skill', T: 36, run(c, t) { const lv = LV(c), D = 4 * (lv >= 3 ? 1.5 : 1), m = c.a.mvx; if (t === 2) { m.x0 = c.x; m.sk = []; } if (t > 2 && t <= 14) { c.move(D / 12, 0); c.inv(6); if (t % 2 === 0) c.ghost(10); thr(c, { len: 0.9, w: 0.2, life: 4, ext: 1, m: 0, lines: 2 });
          c.hit({ shape: 'circle', r: 0.8, m: 1.2, lv: 'mid', kind: 'pierce', skip: m.sk, slow: lv >= 5 ? 40 : 0 }).forEach(e => m.sk.push(e)); } if (t === 15) VX.streak({ x: c.x, y: c.y, face: c.f, len: 2.4, n: 6, life: 10 }); } },
    special_return: { n: '槍尖迴返', kind: 'skill', T: 32, run(c, t) { const lv = LV(c), r = 1.4 * (lv >= 3 ? 1.3 : 1); if (t === 7) { spin(c, YR, { r, w: 0.16, cy: 0.5, m: 1.2, lv: 'mid' }); VX.custom((o, ctx) => { const s = S(c.y), k = HH() * s, a = 1 - o.t / o.life; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,225,150,' + a + ')'; const an = o.t * 0.45; ctx.beginPath(); ctx.arc(H.x + Math.cos(an) * r * k, H.y - 0.5 * k + Math.sin(an) * r * k * 0.4, 4 * s, 0, TAU); ctx.fill(); ctx.restore(); }, 14, 'o'); if (lv >= 5) { const d = G.RPG.d(); d.qi = Math.min(100, d.qi + 10); } } } }
  };
  for (const w in U) MV2.U[w] = Object.assign(MV2.U[w] || {}, U[w]);
})();
} catch (e) { console.error('116_yari_fx 原83長槍段', e); }
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H; if (!MV2 || !VX) return;
  const cl = G.FN.clamp, ei2 = t => t * t, eo3 = t => 1 - Math.pow(1 - t, 3), eo5 = t => 1 - Math.pow(1 - t, 5), TAU = 6.2832, rnd = G.FN.rnd;
  const KF = () => G.KF, P = () => G.KF.PAL.lance, rgba = (c, a) => 'rgba(' + c + ',' + (a < 0 ? 0 : a > 1 ? 1 : a).toFixed(3) + ')';
  const WOOD = '74,56,34', WOODL = '150,120,80', BRASS = '178,138,60', BRASSL = '236,206,130';
  /* ---------- 畫一把槍（本地座標：原點＝手，+x＝槍尖方向） ---------- */
  function drawSpear(ctx, tx, al, HL, HW, SL) { HL *= 0.8; const C = P(), b = tx - HL, sb = b - HL * 0.1;
    /* 槍身：深色木柄＋上緣受光，往後漸淡 */
    const g = ctx.createLinearGradient(sb - SL, 0, sb, 0); g.addColorStop(0, rgba(WOOD, 0)); g.addColorStop(0.45, rgba(WOOD, 0.75 * al)); g.addColorStop(1, rgba(WOOD, 0.95 * al));
    const sw = HW * 0.36; ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(sb - SL, -sw * 0.8); ctx.lineTo(sb, -sw); ctx.lineTo(sb, sw); ctx.lineTo(sb - SL, sw * 0.8); ctx.closePath(); ctx.fill();
    const g2 = ctx.createLinearGradient(sb - SL * 0.7, 0, sb, 0); g2.addColorStop(0, rgba(WOODL, 0)); g2.addColorStop(1, rgba(WOODL, 0.8 * al)); ctx.fillStyle = g2; ctx.fillRect(sb - SL * 0.7, -sw, SL * 0.7, sw * 0.55);
    /* 口金（金屬接環） */
    ctx.fillStyle = rgba(BRASS, al); ctx.fillRect(sb, -sw * 1.35, HL * 0.16, sw * 2.7); ctx.fillStyle = rgba(BRASSL, al); ctx.fillRect(sb, -sw * 1.35, HL * 0.16, sw * 0.9); }
  /* 針狀槍氣：前端瞬間射出，尾端隨後追上而消失（不留一條死線） */
  function star(ctx, x, s, al, rot) { const C = P(); ctx.save(); ctx.translate(x, 0); ctx.globalCompositeOperation = 'screen'; KF().spr(ctx, C.T.gl, 0, 0, s * 2.2, s * 2.2, 0.7 * al); ctx.globalCompositeOperation = 'source-over'; ctx.rotate(rot || 0); ctx.fillStyle = rgba(C.lite, al);
    for (const [L, W] of [[s, s * 0.1], [s * 0.55, s * 0.08]]) { ctx.beginPath(); ctx.moveTo(-L, 0); ctx.quadraticCurveTo(0, -W, L, 0); ctx.quadraticCurveTo(0, W, -L, 0); ctx.fill(); ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(-L, 0); ctx.quadraticCurveTo(0, -W, L, 0); ctx.quadraticCurveTo(0, W, -L, 0); ctx.fill(); ctx.rotate(-Math.PI / 2); ctx.rotate(Math.PI / 4); } ctx.restore(); }
  /* ---------- 槍頭槍氣（素槍菱刃：直線刃、刃根內收、尖端銳利；後拖漸細氣尾；深金細邊壓輪廓） ---------- */
  const NEWQ = () => !!(G.SLASHFX && G.SLASHFX.ready && G.SLASHFX.ready());   /* r3.531.0：槍氣改用新刺擊元件（探海長刺），不再是紫色電光 */
  function tipQi(ctx, tx, al, HL, HW, TL) { if (al <= 0.01) return; { const A = G.H.act; if (NEWQ() && !(A && A.kind === 'ult' && !(A.mvx && A.mvx.hd))) return; }   /* r3.531.0：紫色槍氣只留給奧義；其他改由新刺擊元件畫 */
    if (G.WFX && G.WFX.hdx && G.WFX.hdx() && G.AFX && G.AFX.ok('x2_wn', 'yr_bolt')) { G.AFX.fr('x2_wn', 'yr_bolt', (G.t >> 1) % 4, tx, 0, { size: HL * 1.25, by: 'w', anc: [0.04, 0.5], flip: 1, a: al, add: 1 }); return; }   /* r3.249.0：秘傳／奧義的槍氣改用普攻的手繪雷光（原本白色槍形） */ const W0 = HW; HL *= 0.8; HW *= 0.58; const b = tx - HL;
    if (TL > 2) { spTrail(ctx, b - TL, b + HL * 0.1, W0 * 1.15, al, tx + HL * 0.2);   /* 氣尾 */
      const fl = Math.min(1, TL / HL); ctx.lineCap = 'round'; for (const [oy, l, wd] of [[-2.1, 0.95, 1], [1.8, 0.75, 0.9], [-3.6, 0.5, 0.6], [3.4, 0.4, 0.6]]) { const x1 = b + HL * 0.2, xa = x1 - TL * l; ctx.strokeStyle = rgba(DKI, 0.28 * fl * al); ctx.lineWidth = Math.max(1.2, W0 * 0.42 * wd); ctx.beginPath(); ctx.moveTo(xa, W0 * oy); ctx.lineTo(x1, W0 * oy * 0.8); ctx.stroke(); ctx.strokeStyle = rgba(WHT, 0.85 * fl * al); ctx.lineWidth = Math.max(0.8, W0 * 0.2 * wd); ctx.beginPath(); ctx.moveTo(xa, W0 * oy); ctx.lineTo(x1, W0 * oy * 0.8); ctx.stroke(); } }
    spHead(ctx, tx, al, HL, HW); }
  /* 碎刃：槍氣停住後碎成幾片小菱光往前飄散 */
  function shatter(x, y, z, f, ang, HL, HW, n, d) { const C = P(), S = []; for (let i = 0; i < n; i++) S.push({ x: -HL * (0.2 + 0.7 * i / n), dy: rnd(-1, 1) * HW * 2.5, v: rnd(0.6, 1.2), r: rnd(-0.6, 0.6), s: rnd(0.12, 0.22) });
    KF().add(16 + d, 'o', (ctx, u) => { const t = u - d; if (t < 0) return; const q = cl(t / 14, 0, 1), a = 1 - ei2(q); ctx.translate(x, y - z); ctx.scale(f, 1); ctx.rotate(ang);
      for (const p of S) { const px = p.x + p.v * HL * 0.9 * eo3(q), py = p.dy * (1 + q), L = HL * p.s * (1 - q * 0.5), W = L * 0.28; ctx.save(); ctx.translate(px, py); ctx.rotate(p.r * q); ctx.fillStyle = rgba(q < 0.4 ? C.lite : C.mid, a); ctx.beginPath(); ctx.moveTo(L, 0); ctx.lineTo(0, -W); ctx.lineTo(-L * 0.6, 0); ctx.lineTo(0, W); ctx.closePath(); ctx.fill(); ctx.restore(); } }); }
  /* ---------- 突刺槍氣：o = x,y（腳底）face/f len（槍尖離手，身高倍）cy ang ext/dur hold life big shock shaft ---------- */
  /* ====================== r3.186.0 突刺重做：光槍從手上的槍一路延伸（不再是飛出去的槍頭） ======================
   * 造型：直槍——細長槍身（從手往槍尖漸粗的光）＋細長直刃槍頭（上亮下暗、中稜、深色收邊）＋金色口金。
   * 節奏：2 格刺到底 → 停住微顫 → 慢慢收回。破空：槍身上幾圈被擠開的氣環＋兩側速度線。
   * 命中：槍身穿過妖怪，背後噴出錐形碎光與碎片（刺穿感），重刺另外頓一下。 */
  const DKI = '22,26,58', STL = '168,196,236', STD = '96,120,176', WHT = '255,255,255';
  /* r3.187.0：槍頭瘦小、黑邊變細；槍身的光與移動痕跡加大 */
  function spHead(ctx, tx, al, HL, HW) { const b = tx - HL, C = P();
    const head = (s, e) => { ctx.beginPath(); ctx.moveTo(tx + e, 0); ctx.lineTo(b + HL * 0.3, -HW * s); ctx.lineTo(b - e, -HW * s * 0.45); ctx.lineTo(b - e, HW * s * 0.45); ctx.lineTo(b + HL * 0.3, HW * s); ctx.closePath(); };
    ctx.globalCompositeOperation = 'screen'; KF().spr(ctx, C.T.gm, tx - HL * 0.4, 0, HL * 2.2, HW * 9, 0.5 * al); ctx.globalCompositeOperation = 'source-over';
    head(1.22, HL * 0.03); ctx.fillStyle = rgba(DKI, 0.55 * al); ctx.fill();
    ctx.fillStyle = rgba(BRASS, al); ctx.fillRect(b - HL * 0.1, -HW * 0.62, HL * 0.1, HW * 1.24); ctx.fillStyle = rgba(BRASSL, al); ctx.fillRect(b - HL * 0.1, -HW * 0.62, HL * 0.1, HW * 0.45);
    ctx.save(); head(1, 0); ctx.clip(); ctx.fillStyle = rgba(WHT, al); ctx.fillRect(b - 2, -HW * 1.2, HL + 4, HW * 1.2); ctx.fillStyle = rgba(STD, al); ctx.fillRect(b - 2, 0, HL + 4, HW * 1.2); ctx.fillStyle = rgba(STL, al); ctx.fillRect(b - 2, 0, HL + 4, HW * 0.3); ctx.restore();
    ctx.strokeStyle = rgba(DKI, 0.6 * al); ctx.lineWidth = Math.max(0.6, HW * 0.07); head(1, 0); ctx.stroke(); }
  /* 光的拖痕：從 x0 往 x1 漸寬漸實的楔形（深色襯底＋鋼色＋白芯） */
  function spTrail(ctx, x0, x1, w, al, xt) { if (x1 - x0 < 2 || al <= 0.01) return; const wedge = ww => { ctx.beginPath(); ctx.moveTo(x0, 0); ctx.quadraticCurveTo(x0 + (x1 - x0) * 0.55, -ww * 0.75, x1, -ww); if (xt !== undefined) ctx.lineTo(xt, 0); ctx.lineTo(x1, ww); ctx.quadraticCurveTo(x0 + (x1 - x0) * 0.55, ww * 0.75, x0, 0); ctx.closePath(); };   /* xt：前端收成尖（包住槍頭的光錐） */
    const gr = (col, a) => { const g = ctx.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, rgba(col, 0)); g.addColorStop(0.55, rgba(col, 0.6 * a * al)); g.addColorStop(1, rgba(col, a * al)); return g; };
    wedge(w * 1.35); ctx.fillStyle = gr(DKI, 0.4); ctx.fill(); wedge(w); ctx.fillStyle = gr(STL, 0.9); ctx.fill(); wedge(w * 0.36); ctx.fillStyle = gr(WHT, 1); ctx.fill(); }
  function lance(ctx, tx, al, HL, HW, x0, tw) { if (al <= 0.01 || tx - x0 < 2) return; spTrail(ctx, x0, tx - HL * 0.9, HW * (tw || 1.5), al, tx + HL * 0.22); spHead(ctx, tx, al, HL, HW); }
  /* 刺穿：背後噴出的錐形碎光＋碎片，正面一圈被擠開的氣 */
  function pierce(x, y, f, ang, big, col) { if (G.YFX && !col) return G.YFX.pierce(x, y, f, ang, big);   /* r3.228.0 */ const DKI = col ? col[0] : '22,26,58', STL = col ? col[1] : '168,196,236', WHT = col ? col[2] : '255,255,255', k = KF().K(y), N = 8, S2 = []; for (let i = 0; i < N; i++) S2.push([rnd(-0.38, 0.38), rnd(0.5, 1.25), rnd(0.6, 1.1)]);
    KF().add(10, 'o', (ctx, u) => { const q = cl(u / 10, 0, 1), e = eo5(q), al = 1 - ei2(q); ctx.translate(x, y); ctx.scale(f, 1); ctx.rotate(ang);
      if (u < 5) { const L = (0.45 + 0.75 * e) * k * big, w = 0.22 * k * big, a = 1 - u / 5; const gr = ctx.createLinearGradient(0, 0, L, 0); gr.addColorStop(0, rgba(WHT, 0.95 * a)); gr.addColorStop(0.45, rgba(STL, 0.65 * a)); gr.addColorStop(1, rgba(STL, 0)); ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(-0.06 * k, 0); ctx.lineTo(L, -w); ctx.lineTo(L, w); ctx.closePath(); ctx.fill(); }
      for (const p of S2) { const d = p[1] * k * big * e, L = 0.2 * k * big * p[2] * (1 - q * 0.6), w = Math.max(0.8, L * 0.1); ctx.save(); ctx.rotate(p[0]); ctx.translate(d, 0);   /* 細長碎光：沿噴出方向 */
        ctx.fillStyle = rgba(DKI, 0.6 * al); ctx.beginPath(); ctx.moveTo(L * 1.15, 0); ctx.lineTo(0, -w * 1.9); ctx.lineTo(-L * 0.5, 0); ctx.lineTo(0, w * 1.9); ctx.closePath(); ctx.fill();
        ctx.fillStyle = rgba(WHT, al); ctx.beginPath(); ctx.moveTo(L, 0); ctx.lineTo(0, -w); ctx.lineTo(-L * 0.4, 0); ctx.lineTo(0, w); ctx.closePath(); ctx.fill(); ctx.restore(); }
    });
    KF().use(col ? 'holy' : 'lance', () => KF().motes(x, y + 0.02 * k, 0, 4, { ang: f > 0 ? 0 : Math.PI, spread: 0.5, sp: 2.2, life: 14 })); }
  function spear(o) { if (G.WFX && G.WFX.norm()) return G.WFX.spear(o); if (G.WFX && G.WFX.mvy && G.WFX.mvy()) return G.WFX.spear(Object.assign({}, o, { ns: 1 }));   /* r3.235.0：招式用普攻的突刺 */ if (G.YFX) return G.YFX.thrust(o);   /* r3.228.0：技／特技／招式走 169_yarifx */   /* r3.227.0：普攻改走 168_wfx */ const f = o.face || o.f || 1, y = o.y, k = KF().K(y), big = o.big || 1, dur = Math.max(2, o.ext || o.dur || 2), quick = (o.life || 10) <= 7, hold = o.hold !== undefined ? o.hold + 1 : 3, rel = quick ? 3 : 6, life = dur + hold + rel;
    const reach = (o.len || 1.8) * k * 0.95, HL = 0.4 * k * big, HW = 0.036 * k * big * (o.wd || 1), cy = o.cy || 0.55, ang = o.ang || 0, x0 = 0.08 * reach, hx = o.x + f * 0.1 * k, heavy = big >= 1.1 || !!o.shock, hy = y - cy * k, SW0 = 0.05 * k * big;
    KF().add(life + 1, 'o', (ctx, u) => { let tx, al = 1, xs = x0;
      if (u < dur) tx = reach * (0.35 + 0.65 * eo5((u + 1) / dur));
      else if (u < dur + hold) tx = reach + HL * 0.06 * Math.sin((u - dur) * 2.6) * (1 - (u - dur) / hold);   /* 停住微顫 */
      else { const r = cl((u - dur - hold) / rel, 0, 1); tx = reach - reach * 0.45 * ei2(r); xs = x0 + (tx - x0) * 0.5 * r; al = 1 - ei2(r); }
      ctx.translate(hx, hy); ctx.scale(f, 1); ctx.rotate(ang);
      /* 破空：兩側速度線＋槍身上的氣環 */
      if (u < dur + 5) { const a = 1 - u / (dur + 5); ctx.lineCap = 'round'; for (const [oy, l0, l1, wd] of [[-2.0, 0.1, 0.86, 1.3], [1.7, 0.22, 0.94, 1.1], [-3.6, 0.38, 0.98, 0.8], [3.3, 0.05, 0.7, 0.9], [-5.2, 0.5, 0.9, 0.6], [5.0, 0.3, 0.82, 0.6]]) { ctx.strokeStyle = rgba(DKI, 0.32 * a); ctx.lineWidth = Math.max(1.5, SW0 * 0.46 * wd); ctx.beginPath(); ctx.moveTo(tx * l0, SW0 * oy); ctx.lineTo(tx * l1, SW0 * oy); ctx.stroke(); ctx.strokeStyle = rgba(WHT, 0.9 * a); ctx.lineWidth = Math.max(1, SW0 * 0.22 * wd); ctx.beginPath(); ctx.moveTo(tx * l0, SW0 * oy); ctx.lineTo(tx * l1, SW0 * oy); ctx.stroke(); } }
      if (u >= dur - 1 && u < dur + 4) { const q = (u - dur + 1) / 5, a = 1 - q; for (let i = 0; i < 2; i++) { const px = reach * (0.5 + i * 0.24) + SW0 * 4 * q, ry = SW0 * (1.9 + i * 0.9) * (1 + 0.9 * eo3(q)) * (heavy ? 1.3 : 1), rx = ry * 0.16; ctx.strokeStyle = rgba(DKI, 0.3 * a); ctx.lineWidth = Math.max(1, SW0 * 0.45 * a); ctx.beginPath(); ctx.ellipse(px, 0, rx * 1.2, ry * 1.04, 0, -1.2, 1.2); ctx.stroke(); ctx.strokeStyle = rgba(WHT, 0.75 * a); ctx.lineWidth = Math.max(1, HW * 0.25 * a); ctx.beginPath(); ctx.ellipse(px, 0, rx, ry, 0, -1.2, 1.2); ctx.stroke(); } }
      lance(ctx, tx, al, HL, HW, xs, (u < dur + hold ? 2.6 : 1.8));
      if (u >= dur - 1 && u < dur + 3) star(ctx, tx + HW * 0.4, HW * 3.4, 1 - cl((u - dur + 1) / 4, 0, 1), 0.3); });
    if (o.shock) shock(o.x + f * ((o.len || 1.8) * 0.95 + 0.1) * k, y, cy, f, ang, big, dur); }
  /* ---------- 破空碎弧：槍尖前兩片斷開的月牙碎片往前推開 ---------- */
  function shock(x, y, cy, f, ang, big, d) { const k = KF().K(y), C = P(); KF().add(14 + d, 'o', (ctx, u) => { const t = u - d; if (t < 0) return; const q = cl(t / 12, 0, 1), R = (0.14 + 0.4 * eo3(q)) * k * big, al = 1 - ei2(q), th = 0.06 * k * big * (1 - q * 0.7);
      ctx.translate(x - f * R * 0.6, y - cy * k); ctx.scale(f, 1); ctx.rotate(ang);
      for (const s of [-1, 1]) { const a0 = s * 0.35, a1 = s * 1.25, N = 10, out = [], inn = []; for (let i = 0; i <= N; i++) { const v = i / N, a = a0 + (a1 - a0) * v, w = th * Math.sin(Math.PI * Math.min(1, v * 1.15)); out.push([Math.cos(a) * R, Math.sin(a) * R * 1.25]); inn.push([Math.cos(a) * (R - w), Math.sin(a) * (R - w) * 1.25]); }
        for (const [col, aa] of [[C.mid, 0.85], [C.lite, 0.9]]) { ctx.fillStyle = rgba(col, aa * al); ctx.beginPath(); ctx.moveTo(out[0][0], out[0][1]); for (const p of out) ctx.lineTo(p[0], p[1]); for (let i = N; i >= 0; i--) ctx.lineTo(inn[i][0], inn[i][1]); ctx.closePath(); ctx.fill(); } } }); }
  /* ---------- 槍擺（槍花）：槍以手為支點擺動，槍尖在攻擊距離上畫出窄刀光；弧頭是沿槍身方向的槍頭槍氣 ---------- */
  /* o = x,y,f,cy, R（槍尖離手，身高倍）a0→a1（徑度，0＝正前、正值往下）dur w */
  function swing(o) { if (G.WFX && G.WFX.norm()) return G.WFX.swing(o); if (G.WFX && G.WFX.mvy && G.WFX.mvy()) return G.WFX.swing(Object.assign({}, o, { free: 1 })); if (G.YFX) return G.YFX.swing(o); const f = o.f, y = o.y, k = KF().K(y), cy = o.cy || 0.55, dur = o.dur || 4, R = o.R || 1.7, a0 = o.a0, a1 = o.a1, sq = o.sq || 1, hx = o.x + f * 0.1 * k, big = o.big || 1, HL = 0.4 * k * big, HW = 0.036 * k * big, life = dur + 9;
    const span = Math.min(Math.abs(a1 - a0), o.trail || 2.4), sg = a1 > a0 ? 1 : -1, W0 = (o.w || 0.2) * k * 0.95 * big;
    /* r3.186.0：槍擺——槍身以手為支點掃過去，槍尖拖出一道外緣銳利、往尾端漸細的鋼色弧光（深色襯底，白天也清楚） */
    KF().add(life, 'o', (ctx, u) => { const a = a0 + (a1 - a0) * eo3(cl(u / dur, 0, 1)), al = u <= dur ? 1 : 1 - ei2((u - dur) / 7); if (al <= 0.01) return; ctx.translate(hx, y - cy * k); ctx.scale(f, 1);
      const sp = Math.min(span, Math.abs(a - a0)) * (u <= dur ? 1 : 1 - (u - dur) / 9), N = 16; if (sp > 0.05) { const rib = (w, col, aa, off) => { ctx.beginPath(); for (let i = 0; i <= N; i++) { const v = i / N, an = a - sg * sp * (1 - v), r = R * k + off; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(an) * r, Math.sin(an) * r * sq); } for (let i = N; i >= 0; i--) { const v = i / N, an = a - sg * sp * (1 - v), r = R * k + off - w * v * v; ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r * sq); } ctx.closePath(); ctx.fillStyle = rgba(col, aa * al); ctx.fill(); };
        rib(W0 * 1.25, DKI, 0.35, W0 * 0.1); rib(W0, STL, 0.85, 0); rib(W0 * 0.34, WHT, 1, 0); }
      if (u <= dur + 2) { const px = Math.cos(a) * R * k, py = Math.sin(a) * R * k * sq, d = Math.hypot(px, py); ctx.rotate(Math.atan2(py, px)); lance(ctx, d + HL * 0.1, u <= dur ? 1 : 1 - (u - dur) / 3, HL, HW, d * 0.12); } });
    KF().use('lance', () => KF().motes(hx + f * Math.cos(a1) * R * k, y, cy, 3, { sp: 1.4, life: 14 })); }
  /* ---------- 以下 r3.80.0：全部招式用的槍氣元件 ---------- */
  /* 飛行槍氣：槍頭從 (x,y 腳底, z 高度身高倍) 沿 ang 飛 dist（身高倍）；step(px,py) 每格給位置（判定用） */
  function flyQi(o) { const k = KF().K(o.y), f = o.f, big = o.big || 1, HL = 0.62 * k * big, HW = 0.068 * k * big, dur = o.dur || 8, life = dur + (o.hold || 3) + 6, D = o.dist * k, ca = Math.cos(o.ang || 0), sa = Math.sin(o.ang || 0), x0 = o.x, y0 = o.y - (o.z || 0.55) * k;
    if (NEWQ()) G.SLASHFX.stab('ng_C1', x0, y0, f, D + HL * 0.6, o.ang || 0, { big: 1.3 * big, life: (dur + (o.hold || 3) + 6) * 16.7, sx0: 0.15 });
    KF().add(life, 'o', (ctx, u) => { const q = cl(u / dur, 0, 1), e = o.ease === 'in' ? q * q : eo3(q), d = D * e, al = u <= dur + (o.hold || 3) ? 1 : 1 - (u - dur - (o.hold || 3)) / 6, TL = Math.min(D * 0.55, d * 0.8) * (u <= dur ? 1 : al);
      ctx.translate(x0, y0); ctx.scale(f, 1); ctx.rotate(o.ang || 0); if (o.shaft && al > 0.05) drawSpear(ctx, d + HL * 0.1, al * 0.9, HL, HW, HL * 3.2); if (!NEWQ()) tipQi(ctx, d + HL * 0.1, al, HL, HW, TL); },
      o.step ? (vo, tt) => { if (tt > dur + 1) return; const d = D * (o.ease === 'in' ? Math.pow(cl(tt / dur, 0, 1), 2) : eo3(cl(tt / dur, 0, 1))); o.step(x0 + f * ca * d, o.y + sa * d, tt); } : undefined);
    if (o.end !== false) c_end(x0 + f * ca * D, o.y + sa * D, o.z || 0.55, f, o.ang || 0, HL, HW, dur, o.shock); }
  function c_end(x, y, z, f, ang, HL, HW, d, sh) { const k = KF().K(y); shatter(x, y - z * k, 0, f, ang, HL, HW, sh ? 7 : 4, d); if (sh) shock(x, y, z, f, ang, HL / (0.62 * k), d); }
  /* 跟手槍氣：衝刺時槍頭一直在主角前方，氣尾＝衝過的距離 */
  function heldQi(a0, life, o) { if (G.YFX) return G.YFX.held(a0, life, o); const k0 = KF().K(H.y), x0 = H.x, big = o.big || 1;
    KF().add(life, 'o', (ctx, u) => { if (H.act !== a0 && u > 2) return; const k = KF().K(H.y), f = H.face, HL = 0.62 * k * big, HW = 0.068 * k * big, al = Math.min(1, u / 2), trav = Math.abs(H.x - x0);
      ctx.translate(H.x + f * 0.1 * k, H.y - (o.cy || 0.55) * k); ctx.scale(f, 1); tipQi(ctx, (o.len || 1.3) * k, al, HL, HW, Math.min(trav, 3.5 * k) + HL * 0.4); }); }
  /* 地面竄出的槍頭（針山） */
  function riseTip(x, y, d, s) { if (G.YFX) return G.YFX.rise(x, y, d, s); const k = KF().K(y), HL = 0.75 * k * (s || 1), HW = 0.075 * k * (s || 1);
    KF().add(26 + d, 'o', (ctx, u) => { const t = u - d; if (t < 0) return; const g = eo5(cl(t / 3, 0, 1)), al = t < 14 ? 1 : 1 - (t - 14) / 12; if (al <= 0) return;
      ctx.save(); ctx.beginPath(); ctx.rect(x - HL, y - HL * 2, HL * 2, HL * 2 + 0.02 * k); ctx.clip(); ctx.translate(x, y + 0.02 * k); ctx.rotate(-Math.PI / 2); tipQi(ctx, HL * 1.05 * g, al, HL, HW, t < 5 ? HL * 0.6 * (1 - t / 5) : 0); ctx.restore(); });
    KF().use('lance', () => { KF().motes(x, y, 0.1, 3, { up: 0.9, sp: 0.6, life: 20, stag: d }); KF().light(x, y, 0.5, 14 + d, 0.35); }); }
  /* 蜻蛉翅：命中點展開四片細長槍氣（兩前兩後）後收 */
  function wings(x, y, z, s, d) { const k = KF().K(y), HL = 0.7 * k * s, HW = 0.06 * k * s;
    KF().add(18 + (d || 0), 'o', (ctx, u) => { const t = u - (d || 0); if (t < 0) return; const g = eo5(cl(t / 3, 0, 1)), al = t < 8 ? 1 : 1 - (t - 8) / 10; if (al <= 0) return;
      for (const a of [-0.45, 0.45, Math.PI - 0.55, Math.PI + 0.55]) { ctx.save(); ctx.translate(x, y - z * k); ctx.rotate(a); tipQi(ctx, HL * g, al * (Math.abs(a) < 1 ? 1 : 0.75), HL, HW, 0); ctx.restore(); } }); }
  /* 十字：橫、豎兩道槍氣交叉 */
  function cross(x, y, z, s, d) { const k = KF().K(y), HL = 0.9 * k * s, HW = 0.07 * k * s;
    KF().add(20 + (d || 0), 'o', (ctx, u) => { const t = u - (d || 0); if (t < 0) return; const g = eo5(cl(t / 3, 0, 1)), al = t < 10 ? 1 : 1 - (t - 10) / 10; if (al <= 0) return;
      for (const a of [0, Math.PI, -Math.PI / 2, Math.PI / 2]) { ctx.save(); ctx.translate(x, y - z * k); ctx.rotate(a); tipQi(ctx, HL * 0.55 * g, al, HL * 0.55, HW, 0); ctx.restore(); } });
    KF().use('lance', () => KF().light(x, y, 1.0, 18 + (d || 0), 0.45, z)); }
  /* 槍陣（架）：手前方 n 把槍頭呈扇形朝前，隨主角、隨招式結束消失 */
  function guardFan(a0, life, o) { if (G.YFX) return G.YFX.guard(a0, life, o); const n = o.n || 3, spread = o.spread || 0.32;
    KF().add(life, 'o', (ctx, u) => { if (H.act !== a0) return; const k = KF().K(H.y), f = H.face, al = Math.min(1, u / 5), HL = 0.55 * k * (o.big || 1), HW = 0.06 * k * (o.big || 1), br = 1 + 0.04 * Math.sin(u * 0.3);
      for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * spread, R = (o.R || 1.35) * k * br * (i === (n - 1) / 2 ? 1.08 : 1); ctx.save(); ctx.translate(H.x + f * 0.1 * k, H.y - (o.cy || 0.55) * k); ctx.scale(f, 1); ctx.rotate(a); tipQi(ctx, R, al * (0.85 + 0.15 * Math.sin(u * 0.25 + i)), HL, HW, HL * 0.35); ctx.restore(); } }); }
  /* 拉回槍氣：刺出後連同敵人一起往回拖 */
  function pullQi(o) { const k = KF().K(o.y), f = o.f, HL = 0.62 * k, HW = 0.068 * k, reach = o.len * k, hx = o.x + f * 0.1 * k, hy = o.y - 0.55 * k, dur = 2, hold = 3, back = 8;
    if (NEWQ()) { G.SLASHFX.stab('ng_C1', hx, hy, f, reach, 0, { big: 1.2, life: (dur + hold + back) * 16.7, sx0: 0.2 }); return; }
    KF().add(dur + hold + back + 4, 'o', (ctx, u) => { let tx, TL, al = 1; if (u < dur) { tx = reach * (0.3 + 0.7 * eo5(u / dur)); TL = tx * 0.6; } else if (u < dur + hold) { tx = reach; TL = HL * 0.3; } else { const r = cl((u - dur - hold) / back, 0, 1); tx = reach - (reach - 0.5 * k) * eo3(r); TL = 0; al = 1 - cl((u - dur - hold - back) / 4, 0, 1); }
      ctx.translate(hx, hy); ctx.scale(f, 1); if (u >= dur + hold) { ctx.save(); ctx.scale(-1, 1); ctx.translate(-tx * 2 + HL * 0.2, 0); tipQi(ctx, tx, al * 0.35, HL * 0.8, HW * 0.7, (reach - tx) * 0.8); ctx.restore(); } tipQi(ctx, tx, al, HL, HW, TL); }); }
  KF().spear = spear; KF().pierce = pierce; KF().swing = swing; KF().shock = shock; KF().flyQi = flyQi;
  /* ---------- 普攻 ---------- */
  const at = (c, j) => { const e = c.a.ev0 && c.a.ev0[j || 0]; return e ? e.at : 8; }, dm = (c, j) => { const e = c.a.ev0 && c.a.ev0[j || 0]; return e && e.damage ? e.damage / 16 : 1; };
  const thr = (c, o) => c.thrust(Object.assign({ len: 1.8, w: 0.2, cy: 0.55, ext: 2, life: 12, hf: 1 }, o));
  const NY = [
    { run(c, t) { const f = at(c); if (t > f - 4 && t < f) c.move(0.05, 0); if (t === f - 1) thr(c, { len: 1.45, m: dm(c), lv: 'mid', ang: 0.02, big: 0.9 }); } },   // 短刺
    { run(c, t) { const f = at(c); if (t > f - 5 && t < f) c.move(0.08, 0); if (t === f - 1) thr(c, { len: 2.3, m: dm(c), lv: 'mid', ang: -0.02, hold: 3, big: 1.1 }); } },   // 長刺
    { run(c, t) { const f = at(c); if (t === f - 3) swing({ x: c.x, y: c.y, f: c.f, cy: 0.5, R: 1.7, a0: 0.75, a1: -0.85, dur: 4, w: 0.22 });   // 上挑：槍尖由下往上擺過攻擊距離
        if (t === f) c.hit({ shape: 'sector', r: 2.0, arc: 1.3, m: dm(c), lv: 'heavy', kind: 'cut', launch: 22 }); } },
    { run(c, t) { const f = at(c); if (t > f - 9 && t < f) c.move(0.05, 0);   // 三連刺：三道槍頭槍氣快速連出，最後一刺最大＋破空碎弧
        [[-8, -0.07, 0.62], [-4, 0.06, 0.48], [0, 0, 0.55]].forEach(([d, ang, cy], i) => { if (t === f + d) { const last = i === 2; thr(c, { len: last ? 2.3 : 1.9, ext: 2, hold: last ? 3 : 1, life: last ? 12 : 7, ang, cy, m: dm(c) * (last ? 0.5 : 0.3), lv: last ? 'heavy' : 'light', kb: last ? 1.2 : 0, big: last ? 1.2 : 0.95, shock: last ? 1 : 0 }); if (last) G.SC.shake = Math.max(G.SC.shake || 0, 3); } }); } }
  ];
  /* ==================== r3.80.0 招式／技／特技／奧義／秘傳 全部重做 ==================== */
  const LV = G.FN.moveLv, mk = c => { c.a.mvx.hit = 1; MV2.onHit(c.a); };
  const T = (c, o) => { const q = Object.assign({ len: 1.9, w: 0.22, cy: 0.55, ext: 2, life: 10, hf: 1 }, o); if (c.a.mvx && c.a.mvx.hd) MV2.mx.beam(c, q.len * 1.25, q.ang || 0, { w: 0.27 * (q.big || 1), hold: 60 + (q.hold || 0) * 30, cy: q.cy }); return c.thrust(q); };   /* 秘傳的每一刺都帶一道長槍光 */
  const SW = (c, o) => swing(Object.assign({ x: c.x, y: c.y, f: c.f, cy: 0.55, R: 1.75, dur: 4 }, o));
  const SH = (c, o) => c.hit(Object.assign({ shape: 'sector', r: 2.0, arc: 1.3, lv: 'mid', kind: 'cut' }, o));
  const dust = (c, d, p) => KF().use('lance', () => KF().puff(c.x - c.f * (d || 0.2) * c.hh, c.y, p || 0.35, 22));
  const charge = (c, x, life) => KF().use('lance', () => KF().charge(x, c.y, 0.55, life, 14));
  const front = (c, L, W) => G.E.filter(e => e.st !== 'dead' && !e.bb && (e.x - c.x) * c.f > -0.2 * c.hh && (e.x - c.x) * c.f < L * c.hh && Math.abs(e.y - c.y) < (W || 0.5) * c.hh);
  function drag(c, es, to, n) { for (const e of es) { if (e.boss) continue; const x1 = c.x + c.f * to * c.hh, y1 = c.y; for (let i = 1; i <= n; i++) c.later(i, () => { if (e.st === 'dead') return; e.x += (x1 - e.x) * 0.35; e.y += (y1 - e.y) * 0.25; }); } }
  /* ---- 身法招式 12 式 ---- */
  const DM2 = {
    long_pierce: { n: '長驅', run(c, t) { if (t <= 9) c.move(0.2, 0); if (t === 2) { dust(c); heldQi(c.a, 10, { len: 1.1 }); } if (t % 3 === 0 && t < 10) c.ghost(10); if (t === 9) T(c, { len: 2.3, m: 1.3, lv: 'mid', hold: 3, big: 1.1 }); } },
    tip_probe: { n: '追步連點', run(c, t) { if (t === 5) T(c, { len: 1.6, m: 0.6, ang: -0.05, big: 0.85, hold: 1, life: 7 }); if (t === 11) T(c, { len: 1.75, m: 0.7, ang: 0.04, big: 0.9 }); } },
    intercept_thrust: { n: '截擊', run(c, t) { if (t === 3) charge(c, c.x + c.f * 0.8 * c.hh, 8); if (t === 10) T(c, { len: 1.8, m: 1.0, kb: 1.2, lv: 'mid', ang: 0.16, cy: 0.62, shock: 1 }); } },
    double_thrust: { n: '穿身雙刺', run(c, t) { if (t === 6) T(c, { len: 1.9, m: 0.7, ang: -0.08, cy: 0.64, hold: 1, life: 8 }); if (t === 12) T(c, { len: 2.0, m: 0.8, ang: 0.06, cy: 0.47 }); if (t < 14) c.move(0.03, 0); } },
    side_gap: { n: '側突', run(c, t) { if (t <= 9) c.move(0.02, (G.IN.my || 0.6) * 0.08); if (t === 3 || t === 7) c.ghost(10); if (t === 10) T(c, { len: 1.9, m: 1.1, lv: 'mid', big: 1.05 }); } },
    rising_point: { n: '挑穗追天', run(c, t) { if (t === 6) SW(c, { a0: 0.7, a1: -1.0, R: 1.6, cy: 0.5, w: 0.22 }); if (t === 8) { SH(c, { r: 1.85, m: 1.1, launch: 50, lv: 'mid' }); KF().use('lance', () => KF().motes(c.x + c.f * 1.2 * c.hh, c.y, 1.3, 6, { up: 1, sp: 0.8, life: 22 })); } } },
    ground_sweep: { n: '盤槍掃', run(c, t) { if (t === 5) { SW(c, { a0: -0.4, a1: Math.PI * 1.25, R: 1.55, sq: 0.38, cy: 0.22, w: 0.2, dur: 6 }); KF().use('lance', () => KF().sweepDust(c.x, c.y, c.f, 1.4, -0.4, Math.PI * 1.25, 6, 0.8)); }
        if (t === 8) c.hit({ shape: 'circle', r: 1.65, m: 0.9, lv: 'mid', kind: 'cut', slow: 30 }); } },
    shaft_break: { n: '天墜石突', run(c, t) { if (t === 1) charge(c, c.x + c.f * 0.5 * c.hh, 10); if (t > 4 && t <= 11) { c.move(0.13, 0); if (t % 3 === 0) c.ghost(10); } if (t === 5) dust(c, 0.1, 0.45);
        if (t === 12) { T(c, { len: 1.9, w: 0.32, m: 1.4, def: 20, lv: 'heavy', big: 1.3, hold: 3, shock: 1 }); KF().use('lance', () => KF().rocks(c.x + c.f * 1.6 * c.hh, c.y, 5, 1)); } if (t >= 12 && t < 16) c.move(0.06, 0); } },
    focused_point: { n: '回馬槍', run(c, t) { if (t === 1) charge(c, c.x + c.f * 1.0 * c.hh, 20);
        if (t === 21) { T(c, { len: 2.7, w: 0.3, m: 2.2, lv: 'heavy', ext: 2, hold: 4, life: 14, big: 1.45, shock: 1, crit: Math.random() < 0.4 }); KF().use('lance', () => KF().light(c.x + c.f * 2.4 * c.hh, c.y, 1.0, 16, 0.45, 0.55)); G.SC.shake = Math.max(G.SC.shake || 0, 4); } } },
    pulling_retreat: { n: '鉤引', run(c, t) { if (t === 6) { const hs = c.hit({ shape: 'line', len: 2.0, w: 0.35, m: 1.0, lv: 'mid', kind: 'pierce' }); pullQi({ x: c.x, y: c.y, f: c.f, len: 1.95 }); drag(c, hs, 0.7, 10); }
        if (t > 8 && t <= 18) c.move(-0.1, 0); if (t === 10) c.ghost(10); } },
    fixed_line: { n: '撐竿越', run(c, t) { if (t === 2) guardFan(c.a, 40, { n: 3, spread: 0.3 }); if (t === 30) mk(c); },
      counter(c, e) { mk(c); T(c, { len: 2.1, m: 1.4, lv: 'heavy', kb: 1.5, big: 1.25, shock: 1 }); } },
    shaft_gate: { n: '柄返', run(c, t) { if (t === 2) { guardFan(c.a, 34, { n: 2, spread: 1.4, R: 0.9, big: 0.8 }); KF().use('lance', () => KF().glint(c.x + c.f * 0.4 * c.hh, c.y, 0.6, 0.4, 10)); } if (t === 26) mk(c); },
      counter(c, e) { mk(c); SW(c, { a0: -0.6, a1: Math.PI * 1.6, R: 1.5, sq: 0.42, cy: 0.5, w: 0.22, dur: 6 }); c.hit({ shape: 'circle', r: 1.6, m: 1.3, lv: 'heavy', kind: 'cut', kb: 1.2 }); } }
  };
  /* ---- 技・特技 ---- */
  const DU2 = {
    skill_ryusei: { n: '一番槍', run(c, t) { const lv = LV(c), D = lv >= 3 ? 6 : 4, m = c.a.mvx;   // 突進 4H（Lv3 6H），槍頭一路在前；終點一記重刺（Lv5 槍氣再往前飛）
        if (t === 2) { m.sk = []; dust(c, 0.2, 0.5); heldQi(c.a, 18, { len: 1.25, big: 1.1 }); c.ghost(12); }
        if (t > 3 && t <= 15) { c.move(D / 12, 0); c.inv(4); if (t % 2) c.ghost(8); c.hit({ shape: 'line', len: 1.4, w: 0.45, m: 0.5, lv: 'light', kind: 'pierce', skip: m.sk }).forEach(e => m.sk.push(e)); }
        if (t === 16) { T(c, { len: 2.4, m: 2.0, lv: 'heavy', kb: 1.2, big: 1.4, hold: 4, life: 14, shock: 1 }); G.SC.shake = Math.max(G.SC.shake || 0, 5); }
        if (lv >= 5 && t === 20) { const sk = []; flyQi({ x: c.x + c.f * 1.6 * c.hh, y: c.y, f: c.f, dist: 4, dur: 8, big: 1.2, shock: 1, step: (px, py) => c.hit({ shape: 'circle', x: px, y: py, r: 0.6, m: 1.2, lv: 'heavy', kind: 'pierce', skip: sk }).forEach(e => sk.push(e)) }); } } },
    skill_senso: { n: '槍花繚亂', run(c, t) { const lv = LV(c), n = 6 + (lv >= 3 ? 4 : 0);   // 槍擺三下，接扇形快速連刺；Lv5 最後一刺穿透 4H
        if (t === 2) SW(c, { a0: -0.6, a1: 0.45, dur: 3 }); if (t === 5) SW(c, { a0: 0.5, a1: -0.55, dur: 3 }); if (t === 8) SW(c, { a0: -0.6, a1: 0.5, dur: 3 });
        if (t === 3 || t === 6 || t === 9) SH(c, { m: 0.35, lv: 'light' });
        for (let i = 0; i < n; i++) if (t === 12 + i * 3) { const last = i === n - 1, far = last && lv >= 5; T(c, { len: far ? 3.6 : 1.9, ang: last ? 0 : Math.sin(i * 1.9) * 0.16, cy: last ? 0.55 : 0.55 + Math.cos(i * 1.9) * 0.08, hold: last ? 4 : 0, life: last ? 12 : 6, m: last ? 1.0 : 0.3, lv: last ? 'heavy' : 'light', big: last ? 1.3 : 0.9, shock: last ? 1 : 0 }); }
        c.a.T = 16 + n * 3; } },
    skill_shoryu: { n: '挑月', run(c, t) { const lv = LV(c);   // 由下往上大擺挑飛（弧＝月）；Lv3 追加下斜一刺；Lv5 再追加前刺擊退
        if (t === 4) charge(c, c.x + c.f * 0.6 * c.hh, 6);
        if (t === 6) { SW(c, { a0: 0.95, a1: -1.35, R: 1.85, cy: 0.45, w: 0.28, dur: 5, big: 1.15, tier: 1 }); dust(c, -0.6, 0.6); }
        if (t === 8) { SH(c, { r: 2.1, arc: 1.6, m: 1.8, launch: 60, stun: 50, lv: 'heavy' }); KF().use('lance', () => KF().motes(c.x + c.f * 1.3 * c.hh, c.y, 1.4, 10, { up: 1.2, sp: 1, life: 26 })); }
        if (lv >= 3 && t === 20) T(c, { len: 2.0, ang: -0.5, m: 0.9, lv: 'heavy', big: 1.1 });
        if (lv >= 5 && t === 28) T(c, { len: 2.2, ang: 0.1, m: 1.0, lv: 'heavy', kb: 1.5, big: 1.2, shock: 1 }); } },
    skill_sorin: { n: '一文字', run(c, t) { const lv = LV(c), rows = lv >= 3 ? [-0.35, 0.35] : [0]; if (t !== 8) return; const x0 = c.x, y0 = c.y, f = c.f, k = c.hh, sk = [];
        for (const dy of rows) for (let i = 0; i < 8; i++) { const back = rows.length > 1 && dy < 0, x = x0 + f * (0.6 + i * 0.45 + (back ? 0.225 : 0)) * k, y = y0 + dy * k; riseTip(x, y, i * 2 + (back ? 1 : 0), (i === 7 ? 1.35 : 1) * (back ? 0.86 : 1));   /* r3.188.0：後排錯開半格、略小，前後排不再上下相接 */
          c.later(i * 2, () => { c.hit({ shape: 'circle', x, y, r: 0.45, m: 1.2 / rows.length * 0.7, lv: i === 7 ? 'heavy' : 'mid', kind: 'pierce', launch: 30, skip: sk }).forEach(e => sk.push(e)); if (lv >= 5 && i % 3 === 0) { const s2 = []; for (let j = 1; j <= 6; j++) c.later(j * 20, () => c.hit({ shape: 'circle', x, y, r: 0.5, m: 0.15, lv: 'light', kind: 'pierce', skip: s2 })); } }); } } },
    special_backpierce: { n: '回身刺', run(c, t) { const lv = LV(c); if (t <= 8) { c.move(-0.08, 0); if (t % 3 === 0) c.ghost(10); } if (t === 9) { H.face = -H.face; c.a.face0 = H.face; dust(c, -0.2, 0.4); }
        if (t === 12) T(c, { len: 2.1, w: 0.24, m: 1.6 * (lv >= 3 ? 1.3 : 1), lv: 'heavy', crit: lv >= 5, big: 1.2, hold: 3, shock: 1 }); } },
    special_deny: { n: '不動構', run(c, t) { const lv = LV(c); if (t === 1) { c.a.T = lv >= 3 ? 184 : 124; guardFan(c.a, 190, { n: 3, spread: 0.42, R: 1.45, big: 1.15 }); }   // 三把交錯槍頭擋在身前，靠近的敵人被頂回
        for (const e of G.E) { if (e.st === 'dead' || e.bb || e.boss) continue; const dx = (e.x - H.x) * c.f; if (dx > 0 && dx < 1.6 * c.hh && Math.abs(e.y - H.y) < 0.45 * c.hh) { e.x += (H.x + c.f * 1.6 * c.hh - e.x) * 0.35; if (t % 20 === 0) KF().use('lance', () => KF().burst(H.x + c.f * 1.5 * c.hh, e.y, 0.5, 0.8, c.f > 0 ? Math.PI : 0)); } }
        if (t === 30) c.a.mvx.hit = 1; },
      counter(c, e) { mk(c); T(c, { len: 2.1, w: 0.26, m: 1.5 * (LV(c) >= 5 ? 1.5 : 1), lv: 'heavy', kb: 1.5, big: 1.3, shock: 1 }); } },
    special_lane: { n: '一文字', run(c, t) { const lv = LV(c), D = 4 * (lv >= 3 ? 1.5 : 1), m = c.a.mvx;   // 一直線衝刺貫穿，槍頭在前、氣尾拉滿整條路
        if (t === 2) { m.sk = []; dust(c, 0.2, 0.5); heldQi(c.a, 16, { len: 1.15, big: 1.05 }); }
        if (t > 2 && t <= 14) { c.move(D / 12, 0); c.inv(6); if (t % 2 === 0) c.ghost(10); c.hit({ shape: 'circle', r: 0.8, m: 1.2, lv: 'mid', kind: 'pierce', skip: m.sk, slow: lv >= 5 ? 40 : 0 }).forEach(e => m.sk.push(e)); }
        if (t === 15) { KF().use('lance', () => KF().motes(c.x - c.f * D * 0.5 * c.hh, c.y, 0.55, 10, { rx: D * 0.45, sp: 0.3, life: 24 })); c_end(c.x + c.f * 1.2 * c.hh, c.y, 0.55, c.f, 0, 0.62 * c.hh, 0.068 * c.hh, 0, 0); } } },
    special_return: { n: '車返', run(c, t) { const lv = LV(c), r = 1.45 * (lv >= 3 ? 1.25 : 1);   // 收槍迴旋一圈：槍頭在攻擊距離掃一圈（窄刀光），回氣
        if (t === 5) { SW(c, { a0: -0.3, a1: -0.3 + Math.PI * 2.05, R: r, sq: 0.4, cy: 0.5, w: 0.2, dur: 7, trail: 2.3 }); KF().use('lance', () => KF().sweepDust(c.x, c.y, c.f, r * 0.9, 0, Math.PI * 2, 8, 0.6)); }
        if (t === 9) { c.hit({ shape: 'circle', r: r + 0.15, m: 1.2, lv: 'mid', kind: 'cut' }); const d = G.RPG.d(); if (d) d.qi = Math.min(100, (d.qi || 0) + 10); } } }
  };
  /* ---- 奧義：天沼矛 ---- */
  const ord2 = [5, 2, 8, 0, 6, 3, 9, 1, 7, 4];
  DU2.ultimate_ryuga = { n: '天沼矛', run(c, t) { const m = c.a.mvx, k = c.hh, lv = m.lv || 1, N = lv >= 3 ? 10 : 8;   // 身後展開槍陣 → 依序射穿全場 → 巨矛（帶槍柄）橫貫畫面
      if (t === 1) { MV2.intro && MV2.intro(c, '240,225,180', 60); m.sk = []; m.P = []; m.f = c.f; m.O = ord2.filter(i => i < N); const ord = [3, 6, 1, 8, 4, 0, 9, 5, 2, 7]; for (let i = 0; i < N; i++) { const u = i / (N - 1), th = 1.75 + u * 2.6 + rnd(-0.06, 0.06), R = 1.05 + (i % 2) * 0.3 + rnd(-0.05, 0.05), dx = Math.cos(th) * R, z = 0.75 - Math.sin(th) * R * 0.95, j = ord[i % 10] / 9;   // 槍陣：身後一圈光暈狀散開，槍頭全部對準前方 4H 的一點
          m.P.push({ dx, z: Math.max(0.1, z), s: 0.8 + j * 0.45, a: Math.atan2(Math.max(0.1, z) - 0.55, 4.2 - dx) * 0.9, d: ord[i % 10] * 1.1 }); }
        const P = m.P, f = c.f, x0 = c.x, y0 = c.y; KF().add(16 + N * 2, 'o', (ctx, u) => { const kk = KF().K(y0); for (let i = 0; i < P.length; i++) { const p = P[i], tt = u - p.d; if (tt < 0 || p.gone) continue; const g = eo5(cl(tt / 4, 0, 1)), HL = 0.62 * kk * p.s, HW = 0.068 * kk * p.s, bob = Math.sin(u * 0.2 + i) * 0.03 * kk;
            ctx.save(); ctx.translate(x0 + f * (p.dx * kk), y0 - p.z * kk + bob); ctx.scale(f, 1); ctx.rotate(p.a); tipQi(ctx, HL * (0.3 + 0.7 * g), g, HL, HW, HL * (0.25 + 0.5 * (1 - g))); ctx.restore(); } }); }
      if (t >= 14 && t < 14 + N * 2 && (t - 14) % 2 === 0) { const i = m.O[(t - 14) / 2], p = m.P[i]; if (p) { p.gone = 1; const kk = c.hh, sx = c.x + m.f * p.dx * kk;
          flyQi({ x: sx, y: c.y, z: p.z, f: m.f, ang: p.a, dist: 8, dur: 5, hold: 1, big: p.s * 1.15, ease: 'in', step: (px, py) => c.hit({ shape: 'circle', x: px, y: py, r: 0.7, m: 0.7, lv: 'mid', kind: 'pierce', skip: m.sk[i] || (m.sk[i] = []) }) }); } }
      if (t === 14 + N * 2 + 4) { charge(c, c.x - c.f * 0.4 * k, 12); dust(c, 0.3, 0.8); }
      if (t === 14 + N * 2 + 14) { const sk = []; flyQi({ x: c.x - c.f * 1.0 * k, y: c.y, z: 0.6, f: c.f, dist: 10, dur: 9, hold: 4, big: 2.4, shaft: 1, shock: 1, step: (px, py) => c.hit({ shape: 'circle', x: px, y: py, r: 1.2, m: lv >= 5 ? 3.0 : 2.4, lv: 'hiden', kind: 'pierce', kb: 2, skip: sk }) });
        G.SC.shake = 8; KF().use('lance', () => KF().light(c.x + c.f * 3 * k, c.y, 3, 24, 0.5, 0.6)); }
      c.a.T = 14 + N * 2 + 34; } };
  /* ---- 秘傳（92 組合動作：第 1 格交給 92 設 _comp，之後用 C.rel 的三段時間） ---- */
  const HY3 = {
    y_hyakusen: { n: '蜻蛉切', f(c, t, C) { const [r1, r2, r3] = C.rel;   // 百連刺 → 最後一刺展開蜻蛉翅
      if (t === r1) T(c, { len: 1.8, m: 0.6, big: 0.95 }); if (t === r2 || t === r2 + 3) T(c, { len: 1.9, ang: t === r2 ? -0.07 : 0.07, m: 0.6, hold: 1, life: 7 });
      if (t > r2 + 5 && t < r3 - 2 && (t - r2) % 2 === 0) T(c, { len: rnd(1.7, 2.2), ang: rnd(-0.16, 0.16), cy: 0.55 + rnd(-0.1, 0.1), m: 0.2, lv: 'light', hold: 0, life: 5, big: 0.85 });
      if (t === r3) { T(c, { len: 2.8, w: 0.3, m: 2.2, lv: 'hiden', kb: 1.2, big: 1.6, hold: 5, life: 16, shock: 1 }); wings(c.x + c.f * 2.4 * c.hh, c.y, 0.55, 1.3, 2); G.SC.shake = Math.max(G.SC.shake || 0, 6); } } },
    y_shoryu: { n: '日本號', f(c, t, C) { const [r1, r2, r3] = C.rel, k = c.hh;   // 挑起 → 空中雙刺 → 地面衝天槍氣
      if (t === r1) { SW(c, { a0: 0.9, a1: -1.3, R: 1.8, cy: 0.45, w: 0.26, dur: 5, big: 1.1 }); SH(c, { r: 2.0, arc: 1.6, m: 0.8, launch: 40 }); }
      if (t === r2 || t === r2 + 4) { T(c, { len: 2.0, ang: t === r2 ? -0.55 : -0.4, m: 0.6, big: 1.05 }); }
      if (t === r3) { const x = c.x + c.f * 1.2 * k, sk = []; T(c, { len: 1.9, ang: -1.0, m: 0.6, big: 1.2 });
        for (let i = 0; i < 5; i++) c.later(i * 2, () => flyQi({ x: x + c.f * (i - 2) * 0.28 * k, y: c.y, z: 0, f: 1, ang: -Math.PI / 2 + (i - 2) * 0.06, dist: 3.2, dur: 6, big: 1.1 + (i === 2 ? 0.5 : 0), end: false }));
        c.later(2, () => c.hit({ shape: 'circle', x, y: c.y, r: 1.2, m: 2.2, lv: 'hiden', kind: 'pierce', launch: 60, skip: sk })); KF().use('lance', () => { KF().puff(x, c.y, 1.0); KF().light(x, c.y, 1.4, 20, 0.5, 1.2); }); G.SC.shake = Math.max(G.SC.shake || 0, 6); } } },
    y_ryusei: { n: '御手杵', f(c, t, C) { const [r1, r2, r3] = C.rel;   // 長驅 → 側刺 → 超長距離巨穿（帶槍柄）
      if (t < r1) { c.move(0.1, 0); if (t % 3 === 0) c.ghost(8); } if (t === r1) T(c, { len: 2.3, m: 0.8, big: 1.1 });
      if (t === r2) T(c, { len: 2.0, m: 0.7, ang: 0.05 }); if (t === r2 + 2) charge(c, c.x + c.f * 0.8 * c.hh, Math.max(6, r3 - r2 - 2));
      if (t === r3) { const sk = []; dust(c, 0.3, 0.9); flyQi({ x: c.x - c.f * 0.4 * c.hh, y: c.y, z: 0.55, f: c.f, dist: 6.5, dur: 6, hold: 5, big: 2.0, shaft: 1, shock: 1, step: (px, py) => c.hit({ shape: 'circle', x: px, y: py, r: 0.9, m: 2.4, lv: 'hiden', kind: 'pierce', kb: 1.2, skip: sk }) }); G.SC.shake = Math.max(G.SC.shake || 0, 8); } } },
    y_kaiten: { n: '十文字', f(c, t, C) { const [r1, r2, r3] = C.rel;   // 薙地一圈 → 十字槍氣定身 → 大迴旋
      const spin = (R, lv, m) => { SW(c, { a0: -0.3, a1: -0.3 + Math.PI * 2.05, R, sq: 0.4, cy: 0.35, w: 0.24, dur: 7, trail: 2.4, big: 1.1 }); KF().use('lance', () => KF().sweepDust(c.x, c.y, c.f, R * 0.9, 0, Math.PI * 2, 8, 0.8)); c.later(3, () => c.hit({ shape: 'circle', r: R + 0.15, m, lv, kind: 'cut', kb: 1.0 })); };
      if (t === r1) spin(1.6, 'mid', 0.8);
      if (t === r2) { cross(c.x + c.f * 1.1 * c.hh, c.y, 0.6, 1.1); for (const e of G.E) if (e.st !== 'dead' && !e.boss && Math.hypot(e.x - c.x, (e.y - c.y) * 1.6) < 1.7 * c.hh) e.stun = Math.max(e.stun || 0, 30); }
      if (t === r3) { spin(2.0, 'hiden', 2.0); cross(c.x + c.f * 1.4 * c.hh, c.y, 0.6, 1.5, 4); G.SC.shake = Math.max(G.SC.shake || 0, 6); } } },
    y_bakuryu: { n: '人間無骨', f(c, t, C) { const [r1, r2, r3] = C.rel;   // 攔刺 → 刺入拖回 → 串刺爆裂
      if (t === r1) T(c, { len: 1.9, m: 0.7, ang: 0.12, shock: 1 });
      if (t === r2) { pullQi({ x: c.x, y: c.y, f: c.f, len: 2.4 }); drag(c, front(c, 2.6, 0.55), 0.8, 10); c.move(-0.05, 0); }
      if (t === r3) { const x = c.x + c.f * 1.0 * c.hh; T(c, { len: 2.2, m: 0.4, big: 1.5, hold: 4, life: 14, shock: 1 }); shatter(x, c.y - 0.55 * c.hh, 0, c.f, 0, 0.9 * c.hh, 0.1 * c.hh, 10, 2); KF().use('lance', () => KF().puff(x, c.y, 0.7)); G.SC.shake = Math.max(G.SC.shake || 0, 6);
        c.hit({ shape: 'circle', x, y: c.y, r: 1.3, m: 2.4, lv: 'hiden', kind: 'pierce', kb: 2.0, stun: 40 }); } } }
  };
  /* ====================== r3.185.0 秘傳演出層（判定照舊，外加暗場、運鏡、主視覺） ======================
   * 長槍＝直線、穿透、速度：畫面沉入夜色，一條貫穿畫面的槍線當主視覺；鏡頭先貼近、出手瞬間橫向拉開。 */
  const SCN = G.SC;
  const shot = (c, x, y, up, zoom, Tn, n) => MV2.mx.cam(c, x, y, up, zoom, n === undefined ? 9 : n, Tn);   /* 運鏡共用 77_moves */
  const cinit = (c, Tn, dim) => { const m = c.a.mvx; if (m.cin) return false; m.cin = 1; VX.dim(Tn, dim); KF().use('lance', () => KF().light(c.x, c.y, 3, Tn, 0.25)); return true; };
  const liftE = (e, h) => G.KT && G.KT.lift && G.KT.lift(e, h);
  const foesAt = (x, y, R) => G.E.filter(e => e.st !== 'dead' && e.delay <= 0 && Math.hypot(e.x - x, (e.y - y) * 1.5) < R);
  const shk = n => { SCN.shake = Math.max(SCN.shake || 0, n); }, hstop = G.FN.hitstop;
  /* 速度線：整個畫面的橫向流線（畫面空間） */
  function speedLines(life, f, n) { const L = []; for (let i = 0; i < (n || 26); i++) L.push([Math.random(), Math.random(), 0.5 + Math.random()]); const C = P();
    KF().add(life, 'g', (ctx, u) => { const a = Math.min(1, u / 4) * Math.min(1, (life - u) / 6); ctx.setTransform(1, 0, 0, 1, 0, 0); const W = ctx.canvas.width, Hh = ctx.canvas.height; ctx.lineCap = 'round';
      for (const l of L) { const x = (((l[0] - f * u * 0.07 * l[2]) % 1) + 1) % 1 * W, y = (0.12 + l[1] * 0.76) * Hh, len = W * 0.16 * l[2]; ctx.strokeStyle = rgba(l[2] > 1.1 ? C.lite : C.mid, 0.5 * a * l[2] / 1.5); ctx.lineWidth = Math.max(1, Hh * 0.004 * l[2]); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke(); } }); }
  /* 地面十字：以主角為中心，橫貫戰場的十字光（縱向依透視壓扁） */
  function groundCross(x, y, R, life) { const k9 = KF().K(y), LV = G.AFX && G.AFX.lv; if (LV && LV('cross', x, y, { w: R * 2.1 * k9, sy: 0.36, p: 'gold', tpf: 2, fr: [2, 8], hold: Math.max(4, life - 14), layer: 'g', fade: 12 })) { LV('cross', x, y - 1.05 * k9, { gy: y, w: 3 * k9, sy: 1.25, p: 'gold', tpf: 3 }); return; }   /* 手繪的火焰十字：躺在地上的一直留著，直立的閃一下 */ const C = P(); KF().add(life, 'g', (ctx, u) => { const k = KF().K(y), g = eo5(cl(u / 8, 0, 1)), a = Math.min(1, (life - u) / 10), pu = 1 + 0.12 * Math.sin(u * 0.35); ctx.translate(x, y);
      const bar = (L, w) => { for (const [ww, col, al] of [[w * 3.2, C.deep, 0.35], [w * 1.5, C.mid, 0.8], [w * 0.5, C.hot, 1]]) { const gr = ctx.createLinearGradient(-L, 0, L, 0); gr.addColorStop(0, rgba(col, 0)); gr.addColorStop(0.5, rgba(col, al * a)); gr.addColorStop(1, rgba(col, 0)); ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(0, 0, L, ww * pu, 0, 0, TAU); ctx.fill(); } };
      bar(R * k * g, 0.07 * k); ctx.save(); ctx.rotate(Math.PI / 2); ctx.scale(1, 1); bar(R * k * g * 0.42, 0.11 * k); ctx.restore(); }, undefined, y);
    KF().use('lance', () => KF().light(x, y, 2.4, life, 0.5)); }
  /* 光柱：衝天的槍光 */
  const HY0 = {}; for (const id in HY3) HY0[id] = HY3[id].f;
  /* 蜻蛉切：貼近連刺（速度線）→ 一瞬停頓 → 鏡頭橫向拉開，一槍貫穿整個畫面，盡頭展開巨大蜻蛉翅 */
  HY3.y_hyakusen.f = function (c, t, C) { const [r1, r2, r3] = C.rel, k = c.hh, f = c.f, Tn = c.a.T;
    if (cinit(c, Tn + 34, 0.9)) shot(c, c.x + f * 1.3 * k, c.y, 0.55, 1.18, r3);
    if (t === r2) speedLines(r3 - r2 + 4, f, 30);
    if (t === r3 - 9) { shot(c, c.x + f * 3.4 * k, c.y, 0.7, 2.1, 60); charge(c, c.x + f * 0.9 * k, 9); }   /* 出手前鏡頭先橫向拉開 */
    if (t > r2 + 5 && t < r3 - 2 && (t - r2) % 2 === 1) T(c, { len: rnd(1.9, 2.5), ang: rnd(-0.22, 0.22), cy: 0.55 + rnd(-0.18, 0.18), m: 0.1, lv: 'light', hold: 0, life: 5, big: 0.9 });   /* 連刺加密 */
    HY0.y_hyakusen(c, t, C);
    if (t === r3) { c.a.T = Math.max(c.a.T, r3 + 26); const sk = []; speedLines(20, f, 40);
      flyQi({ x: c.x - f * 0.6 * k, y: c.y, z: 0.55, f, dist: 10, dur: 7, hold: 6, big: 2.9, shaft: 1, shock: 1, step: (px, py) => c.hit({ shape: 'circle', x: px, y: py, r: 1.0, m: 0.9, lv: 'hiden', kind: 'pierce', kb: 2.2, skip: sk }) });
      c.later(6, () => { wings(c.x + f * 6.2 * k, c.y, 0.55, 3.4, 0); KF().use('lance', () => KF().light(c.x + f * 6 * k, c.y, 3, 22, 0.6, 0.6)); shk(10); }); } };
  /* 日本號：挑飛（鏡頭上抬）→ 空中雙刺 → 地面竄出一整片巨槍與衝天光柱，把妖怪頂上天 */
  HY3.y_shoryu.f = function (c, t, C) { const [r1, r2, r3] = C.rel, k = c.hh, f = c.f, Tn = c.a.T;
    if (cinit(c, Tn + 44, 0.9)) shot(c, c.x + f * 1.2 * k, c.y, 0.7, 1.35, r1);
    HY0.y_shoryu(c, t, C);
    if (t === r1) { shot(c, c.x + f * 1.2 * k, c.y, 1.7, 1.6, r3 - r1); for (const e of foesAt(c.x + f * 1.2 * k, c.y, 2.2 * k)) liftE(e, 2.0); }
    if (t === r3) { c.a.T = Math.max(c.a.T, r3 + 34); const x = c.x + f * 1.2 * k, y = c.y; hstop(4);
      for (let i = 0; i < 15; i++) { const j = i - 7, s = 4.2 - Math.abs(j) * 0.34; riseTip(x + j * 0.36 * k, y + ((i % 3) - 1) * 0.14 * k, Math.abs(j) * 2, s); }   /* r3.863.0：拿掉白光柱，換成一整排金槍從地上往天穿出 */
      for (const e of foesAt(x, y, 2.4 * k)) liftE(e, 3.2);
      c.later(8, () => { for (const e of foesAt(x, y, 3 * k)) G.damageOni(e, c.mul, true); shk(12); KF().use('lance', () => { KF().puff(x, y, 2.4); KF().rocks && KF().rocks(x, y, 12, 2.2); }); }); } };
  /* 御手杵：長驅（速度線）→ 蓄力，鏡頭橫向拉到最遠 → 投出巨槍，把一路上的妖怪串起來帶到盡頭炸開 */
  HY3.y_ryusei.f = function (c, t, C) { const [r1, r2, r3] = C.rel, k = c.hh, f = c.f, Tn = c.a.T;
    if (cinit(c, Tn + 40, 0.9)) { shot(c, c.x + f * 2.2 * k, c.y, 0.6, 1.4, r2); speedLines(r1 + 4, f, 26); }
    if (t === r2 + 2) shot(c, c.x + f * 4.4 * k, c.y, 0.7, 2.3, r3 - r2 + 50);
    if (t !== r3) { HY0.y_ryusei(c, t, C); return; }
    c.a.T = Math.max(c.a.T, r3 + 30); const sk = [], got = [], x0 = c.x - f * 0.6 * k, D = 7.6, dur = 10; dust(c, 0.3, 1.2); speedLines(24, f, 40); shk(9);
    flyQi({ x: x0, y: c.y, z: 0.55, f, dist: D, dur, hold: 6, big: 3.3, shaft: 1, shock: 1, step: (px, py) => { const hs = c.hit({ shape: 'circle', x: px, y: py, r: 1.0, m: 2.4, lv: 'hiden', kind: 'pierce', skip: sk }) || []; for (const e of hs) if (!e.boss && !e.bb && got.indexOf(e) < 0) got.push(e);
        for (const e of got) { if (e.st === 'dead') continue; const nx = px + f * 0.3 * k; if ((nx - e.x) * f > 0 && SCN.walkable(nx, e.y)) e.x = nx; e.stun = Math.max(e.stun || 0, 20); e.kb = 0; } } });   /* 串在槍上一路帶走 */
    c.later(dur + 3, () => { const ex = x0 + f * D * k; for (const e of got) if (e.st !== 'dead') { G.damageOni(e, 0.9 * c.mul, true); liftE(e, 1.2); } shatter(ex, c.y - 0.55 * k, 0, f, 0, 1.6 * k, 0.16 * k, 14, 0); KF().use('lance', () => { KF().puff(ex, c.y, 2.2); KF().light(ex, c.y, 3, 24, 0.7, 0.6); KF().burst(ex, c.y, 0.55, 3); }); shk(13); hstop(8); }); };
  /* 十文字：薙地 → 腳下展開橫貫戰場的十字光，定住妖怪 → 大迴旋，四道槍氣沿十字四個方向射出 */
  HY3.y_kaiten.f = function (c, t, C) { const [r1, r2, r3] = C.rel, k = c.hh, f = c.f, Tn = c.a.T;
    if (cinit(c, Tn + 36, 0.9)) shot(c, c.x, c.y, 0.9, 1.4, r2);
    HY0.y_kaiten(c, t, C);
    if (t === r2) { shot(c, c.x, c.y, 1.2, 1.85, r3 - r2 + 40); groundCross(c.x, c.y, 5.2, r3 - r2 + 26); for (const e of foesAt(c.x, c.y, 3.4 * k)) if (!e.boss) e.stun = Math.max(e.stun || 0, r3 - r2 + 20); shk(5); }
    if (t === r3) { c.a.T = Math.max(c.a.T, r3 + 24); hstop(4); c.later(5, () => { const sk = []; for (const [ff, ang, dist] of [[1, 0, 5.4], [-1, 0, 5.4], [1, -Math.PI / 2, 2.6], [1, Math.PI / 2, 2.0]])
          flyQi({ x: c.x, y: c.y, z: ang ? 0.1 : 0.5, f: ff, ang, dist, dur: 7, hold: 4, big: ang ? 1.5 : 2.3, shaft: ang ? 0 : 1, shock: 1, step: (px, py) => c.hit({ shape: 'circle', x: px, y: py, r: 1.0, m: 0.8, lv: 'hiden', kind: 'pierce', kb: 1.6, kbDir: ang ? f : ff, skip: sk }) });
        KF().use('lance', () => { KF().puff(c.x, c.y, 2.6); KF().light(c.x, c.y, 3.4, 22, 0.7); }); shk(12); }); } };
  /* 人間無骨：攔刺 → 把大範圍的妖怪鉤成一串拖到面前（鏡頭貼近）→ 一槍刺穿，槍尖從每隻妖怪身上向四面透出 */
  HY3.y_bakuryu.f = function (c, t, C) { const [r1, r2, r3] = C.rel, k = c.hh, f = c.f, Tn = c.a.T;
    if (cinit(c, Tn + 36, 0.9)) shot(c, c.x + f * 1.6 * k, c.y, 0.6, 1.5, r2);
    HY0.y_bakuryu(c, t, C);
    if (t === r2) { pullQi({ x: c.x, y: c.y, f, len: 4.4 }); const es = front(c, 4.8, 1.3); es.forEach((e, i) => { if (e.boss) return; const to = 1.0 + i * 0.5; for (let j = 1; j <= 10; j++) c.later(j, () => { if (e.st === 'dead') return; e.x += (c.x + f * to * k - e.x) * 0.35; e.y += (c.y - e.y) * 0.3; }); e.stun = Math.max(e.stun || 0, r3 - r2 + 24); });
      shot(c, c.x + f * 1.1 * k, c.y, 0.55, 1.12, r3 - r2 - 4); speedLines(12, -f, 18); }
    if (t === r3 - 4) shot(c, c.x + f * 1.6 * k, c.y, 0.9, 1.9, 50);
    if (t === r3) { c.a.T = Math.max(c.a.T, r3 + 26); const es = front(c, 4.4, 1.3);
      flyQi({ x: c.x - f * 0.4 * k, y: c.y, z: 0.55, f, dist: 5.4, dur: 5, hold: 12, big: 2.0, shaft: 1, end: false });
      es.forEach((e, i) => { const z = 0.55 * (e.ratio || 1); for (let j = 0; j < 8; j++) c.later(5 + i * 2 + (j % 3), () => flyQi({ x: e.x, y: e.y, z, f: 1, ang: j * TAU / 8 + 0.2, dist: 1.5 + (j % 2) * 0.5, dur: 5, hold: 3, big: 0.85, end: false })); });
      c.later(13, () => { for (const e of es) if (e.st !== 'dead') { G.damageOni(e, 0.9 * c.mul, true); KF().use('lance', () => KF().burst(e.x, e.y, 0.55 * (e.ratio || 1), 2.2)); } shk(12); hstop(8); }); } };
  /* ---- 名稱與說明 ---- */
  const SKN = G.DATA['116_yari_fx'].SKN;
  let named = 0;
  function rename() { const L = G.WPN.LIST && G.WPN.LIST.find(w => w.id === 'yari'); if (!L) return; for (const s of L.sk) { const v = SKN[s.id]; if (v) { s.n = v[0]; s.d = v[1]; s.d3 = v[2]; s.d5 = v[3]; if (v[4]) { s.d7 = v[4]; s.d10 = v[5]; } if (v[6]) s.cd = v[6]; } }
    const D = MV2.D.yari, U = MV2.U.yari, HD = MV2.HD && MV2.HD.yari; if (D) for (const k in DM2) if (D[k]) D[k].n = DM2[k].n; if (U) for (const k in DU2) if (U[k]) U[k].n = DU2[k].n; if (HD) for (const h of HD) if (HY3[h.id]) h.n = HY3[h.id].n;
    if (L.MV) for (const k in L.MV) if (DM2[k]) L.MV[k].n = DM2[k].n; named = 1; }
  /* ---- 掛上：92／114 會改寫定義，每格對照，必要時補回 ---- */
   const WRH = {};
  function patch() { const D = MV2.D.yari, U = MV2.U.yari, HD = MV2.HD && MV2.HD.yari; if (!D || !U) return;
    for (const k in DM2) { const d = D[k], s = DM2[k]; if (!d || (G.YRW && G.YRW[k])) continue;   /* r3.526.0：307 重做的招式不再寫回 */ if (d.run !== s.run) d.run = s.run; if (s.counter && d.counter !== s.counter) d.counter = s.counter; if (d.n !== s.n) d.n = s.n; }
    for (const k in DU2) { const d = U[k], s = DU2[k]; if (!d) continue; const YR = G.YFX && G.YFX.RUN && G.YFX.RUN[k];   /* r3.228.0：八招的打法由 169_yarifx 接手；不動構不再是架勢（沒有格擋反擊） */
      if (YR && k === 'ultimate_ryuga') { if (d.run !== YR) d.run = YR; } else if (YR) { if (d.run !== YR) d.run = YR; if (d.counter) d.counter = null; if (d.kind !== 'skill') d.kind = 'skill'; if (d.cat === '架') d.cat = ''; } else { if (d.run !== s.run) d.run = s.run; if (s.counter && d.counter !== s.counter) d.counter = s.counter; } if (d.n !== s.n) d.n = s.n; }
    if (HD) for (const h of HD) { const s = HY3[h.id]; if (!s) continue; if (h.n !== s.n) h.n = s.n; if (h.run === WRH[h.id]) continue; const base = h.run;
      WRH[h.id] = h.run = function (c, t) { if (t === 1) { base.call(this, c, 1); return; } const C = c.a._comp; if (C && C.rel) s.f(c, t, C); else base.call(this, c, t); }; }
    if (!named) rename(); }
  const regN = () => { if (MV2.N && MV2.N.yari !== NY) MV2.N.yari = NY; };
  regN(); const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0.apply(this, arguments); regN(); try { patch(); } catch (x) { console.warn('kf yari2', x); } };
})();
}));

/* ■ 169_yarifx
 * 內容    : 長槍的技／特技／招式特效與八招的打法：
 *           ・電光（tb）：根粗尖細，折點間距不等；每道長度、粗細、分岔數都不同，分岔上可再分岔。
 *           ・落雷（strike）：地上先亮預兆圈，再用現成的手繪落雷（b_izanami/izanami_thunder）劈下，
 *             每道高度、寬度、左右向不同；落點用 b_susanoo/fx_lightning_hit＋貼地爬行的電光。素材還沒載好時改用程式畫的電光，不會看不到。
 *           ・炸開（spark）：b_raiju/raijuo_electric_burst＋長短粗細不一的電光。素材一律染紫（205,170,255）。
 *           ・八招（RUN）：每招分「聚電 → 主攻 → 停頓 → 收招」，時間單位 1/60 秒；Lv1／3／5／7／10 各有加強。
 *             一番槍＝突進帶著撞到的敵人一起推、電住 → 連刺 → 四周落雷；槍花繚亂；挑月；針山＝扇形雷痕＋連續落雷；
 *             回身刺＝迴旋斬 → 轉身 → 長刺擊飛；不動構＝前方引一道落雷把敵人吸過去，兩秒後雷暴；一文字；車返。
 *           ・圖集載入：b_izanami → b_raiju → b_susanoo 依序載入（同時載三包時第一包會載不進來），拿長槍時才載，並持續標記使用中避免被回收。
 * 依賴    : 111_katana_fx（G.KF.K／add）、88_rune（G.AFX）、12_anim（G.ANIM）、77_moves（招式腳本的 c）。由 116_yari_fx 的入口與 patch() 轉進來。
 */
G.MOD(1550, '169_yarifx', (function () {
  'use strict';
G.YFX = (function () {
  const TAU = 6.2832, rnd = G.FN.rnd, K = y => G.KF.K(y), add = function () { return G.KF.add.apply(G.KF, arguments); };
  const C = '198,182,236', HI = '246,238,255', AC = '150,112,236', TINT = '205,170,255';
  const ease = t => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 2.4), hs = (s, i) => { const t = Math.sin(s * 12.9898 + i * 78.233) * 43758.5453; return t - Math.floor(t); };
  const AF = () => G.AFX, alive = e => e && e.st !== 'dead', shake = v => { G.SC.shake = Math.max(G.SC.shake || 0, v); };
  /* 電光：根部粗、尖端細；折點間距不等；分岔的長度與粗細各自不同，分岔上還可能再分岔 */
  /* r3.237.0：所有電光改用手繪雷光（x2_wn 的 yr_bolt／yr_bolt2，跟普攻同一套）：雷頭在起點、往終點拖尾；每 3 格換一張。圖集還沒載好時用原本的程式電光 */
  function tb(ctx, x0, y0, x1, y1, seed, a, w, amp, br, dep) { const F = AF(), L = Math.hypot(x1 - x0, y1 - y0);
    if (L > 10 && a > 0.02 && F && F.ok('x2_wn', 'yr_bolt')) { const head = hs(seed, 3) < 0.6, nm = head ? 'yr_bolt' : 'yr_bolt2', fi = Math.floor(hs(seed, 5) * 2.99);
      if (F.fr('x2_wn', nm, fi, x0, y0, { size: L * (head ? 1.08 : 1.15), by: 'w', anc: head ? [0.04, 0.5] : [0.02, 0.5], ang: Math.atan2(y1 - y0, x1 - x0), sy: (hs(seed, 7) < 0.5 ? -1 : 1) * Math.max(0.6, Math.min(1.6, w * 9 / Math.max(1, L * 0.35))), a: Math.min(1, a), add: 1 })) return; }
    return tb0(ctx, x0, y0, x1, y1, seed, a, w, amp, br, dep); }
  function tb0(ctx, x0, y0, x1, y1, seed, a, w, amp, br, dep) { const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux, n = Math.max(3, Math.round(L / (10 + hs(seed, 1) * 10))), P = []; if (amp === undefined) amp = L * 0.12;
    for (let i = 0; i <= n; i++) { const q = Math.min(1, i / n + (i > 0 && i < n ? (hs(seed, i + 50) - 0.5) * 0.55 / n : 0)), o = i === 0 ? 0 : (hs(seed, i) - 0.5) * 2 * amp * (i === n ? 0.4 : 1); P.push([x0 + dx * q + nx * o, y0 + dy * q + ny * o, q]); }
    const wd = q => w * (1 - 0.88 * Math.pow(q, 0.75));
    for (const [m, col] of [[2.9, 'rgba(126,86,236,' + a * 0.2 + ')'], [1.5, 'rgba(' + AC + ',' + a * 0.9 + ')'], [0.55, 'rgba(' + HI + ',' + a + ')']]) { ctx.fillStyle = col; ctx.beginPath(); for (let i = 0; i <= n; i++) { const p = P[i], h = Math.max(0.3, wd(p[2]) * m * 0.5); i ? ctx.lineTo(p[0] + nx * h, p[1] + ny * h) : ctx.moveTo(p[0] + nx * h, p[1] + ny * h); } for (let i = n; i >= 0; i--) { const p = P[i], h = Math.max(0.3, wd(p[2]) * m * 0.5); ctx.lineTo(p[0] - nx * h, p[1] - ny * h); } ctx.closePath(); ctx.fill(); }
    if (dep > 0) for (let b = 0; b < br; b++) { const j = 1 + Math.floor(hs(seed, 70 + b) * (n - 1)), p = P[j], q = p[2], sg = hs(seed, 75 + b) < 0.5 ? 1 : -1, ang = Math.atan2(uy, ux) + sg * (0.35 + hs(seed, 80 + b) * 0.85), bl = L * (0.14 + 0.5 * hs(seed, 90 + b)) * (1 - q * 0.55), bw = wd(q) * (0.3 + 0.45 * hs(seed, 95 + b));
        tb(ctx, p[0], p[1], p[0] + Math.cos(ang) * bl, p[1] + Math.sin(ang) * bl, seed + b * 17.3 + 1, a * 0.9, bw, bl * 0.18, hs(seed, 99 + b) < 0.45 ? 1 : 0, dep - 1); } }
  /* 炸開：手繪電爆＋幾道長短粗細都不同的電光 */
  function spark(x, y, k, sc, d0, o) { sc = sc || 1; d0 = d0 || 0; o = o || {}; const U = k / 90, n = o.n || 5 + Math.floor(Math.random() * 4), B = [], D = [];
    for (let i = 0; i < n; i++) B.push({ dir: i / n * TAU + rnd(-0.4, 0.4), len: k * sc * (Math.random() < 0.3 ? rnd(0.95, 1.4) : rnd(0.3, 0.8)), w: U * rnd(1.6, 6.5) * Math.sqrt(sc), life: rnd(7, 14), t0: rnd(0, 4), br: Math.floor(rnd(0, 3.4)), sd: Math.random() * 1e3 });
    for (let i = 0; i < 9; i++) { const a = rnd(0, TAU), sp = rnd(1.2, 3.4); D.push({ vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.7 - 0.6, s: rnd(1.2, 2.6) * U, c: Math.random() < 0.5 ? HI : AC }); }
    if (!o.noArt) AF().play('b_raiju', 'raijuo_electric_burst', { x, y, size: k * 1.7 * sc, tpf: 3, delay: d0, tint: TINT });
    add(d0 + 20, 'o', (ctx, u) => { const v = u - d0; if (v < 0) return; if (v < 1 && sc >= 0.8) shake(3 * sc);
      if (v < 10) { const q = v / 10, g = ctx.createRadialGradient(x, y, 0, x, y, k * 0.8 * sc); g.addColorStop(0, 'rgba(252,246,255,' + 0.7 * (1 - q) + ')'); g.addColorStop(0.5, 'rgba(170,130,245,' + 0.3 * (1 - q) + ')'); g.addColorStop(1, 'rgba(120,84,230,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, k * 0.8 * sc, 0, TAU); ctx.fill(); }
      for (const b of B) { const w = v - b.t0; if (w < 0 || w > b.life) continue; const gl = b.len * (0.45 + 0.55 * Math.min(1, w / 3)); tb(ctx, x, y, x + Math.cos(b.dir) * gl, y + Math.sin(b.dir) * gl * 0.8, b.sd + Math.floor(w / 3) * 5.7, 1 - Math.pow(w / b.life, 2), b.w, gl * 0.14, b.br, 2); }
      if (v < 16) for (const d of D) { ctx.fillStyle = 'rgba(' + d.c + ',' + (1 - v / 16) + ')'; ctx.fillRect(x + d.vx * v * 1.3, y + d.vy * v + 0.05 * v * v, d.s * 2, d.s); } }); }
  /* 落雷：地上先亮預兆圈，再用手繪落雷劈下；每道高度、粗細、左右向都不同；落點有電爆和貼地爬行的電光 */
  function strike(x, y, k, o) { o = o || {}; const sc = o.sc || 1, d0 = o.d0 || 0, warn = o.warn === undefined ? 10 : o.warn, U = k / 90, hgt = k * rnd(3.3, 5.4) * sc, wide = rnd(0.8, 1.35), flip = Math.random() < 0.5, sd = Math.random() * 1e3, tH = d0 + warn, G0 = [];
    for (let i = 0, n = 3 + Math.floor(Math.random() * 4); i < n; i++) G0.push({ dir: rnd(0, TAU), len: k * sc * rnd(0.35, 1.25), w: U * rnd(1.4, 5) * sc, br: Math.floor(rnd(0, 3)), sd: Math.random() * 1e3, life: rnd(10, 20) });
    if (warn > 0) AF().play('b_susanoo', 'fx_lightning_warning', { x, y, size: k * 1.5 * sc, by: 'w', tpf: Math.max(2, Math.round(warn / 4)), delay: d0, tint: TINT, layer: 'g' });
    const art = AF().ok('b_izanami', 'izanami_thunder'); if (!art) add(tH + 16, 'o', (ctx, u) => { const v = u - tH; if (v < 0) return; tb(ctx, x + (flip ? -0.5 : 0.5) * k, y - hgt, x, y, sd + (v < 5 ? 0 : 9.1), v < 3 ? 1 : v < 5 ? 0.5 : Math.max(0, 1 - (v - 5) / 11), U * 13 * sc * wide, k * 0.34, 4, 2); });
    if (art) add(tH + 4, 'o', (ctx, u) => { const v = u - tH; if (v < 0) return; ctx.save(); ctx.translate(x, y + k * 0.08); ctx.scale(wide, 1); AF().fr('b_izanami', 'izanami_thunder', Math.min(3, Math.floor(v / 4)), 0, 0, { size: hgt, by: 'h', anc: 'b', flip }); ctx.restore(); });
    AF().play('b_izanami', 'izanami_thunder', { x, y: y + k * 0.08, size: hgt, by: 'h', anc: 'b', tpf: 4, delay: tH, flip, fr: [1, 3] });
    if (sc >= 1.5) AF().play('b_raiju', 'raijuo_bolt', { x: x + rnd(-0.3, 0.3) * k, y: y + k * 0.05, size: hgt * 1.1, by: 'h', anc: 'b', tpf: 3, delay: tH + 2, flip: !flip, tint: TINT });
    AF().play('b_susanoo', 'fx_lightning_hit', { x, y: y + k * 0.12, size: k * 1.9 * sc, by: 'w', anc: 'b', tpf: 4, delay: tH + 3, tint: TINT });
    add(tH + 26, 'o', (ctx, u) => { const v = u - tH - 3; if (v < 0) return; if (v < 1) shake(4 * sc); ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.4);
      for (const b of G0) { if (v > b.life) continue; const gl = b.len * (0.4 + 0.6 * Math.min(1, v / 4)); tb(ctx, 0, 0, Math.cos(b.dir) * gl, Math.sin(b.dir) * gl, b.sd + Math.floor(v / 3) * 4.3, 1 - Math.pow(v / b.life, 2), b.w * 2, gl * 0.16, b.br, 2); } ctx.restore(); });
    return tH + 4; }
  const cloud = (x, y, k, life, d0) => AF().play('b_raiju', 'raijuo_storm_cloud', { x, y: y - 4.4 * k, size: k * 4.2, by: 'w', tpf: 6, loop: Math.max(1, Math.round(life / 36)), fin: 12, fade: 16, delay: d0 || 0, tint: '185,165,235' });
  /* 起手：電光從四周往槍上聚 */
  function gather(x, y, k, life, sc) { sc = sc || 1; const U = k / 90, B = []; for (let i = 0; i < Math.round(life * 0.7); i++) B.push({ t0: rnd(0, life - 5), dir: rnd(0, TAU), r: k * sc * rnd(0.5, 1.2), w: U * rnd(1.2, 4), sd: Math.random() * 1e3, br: Math.floor(rnd(0, 2.3)) });
    add(life + 4, 'o', (ctx, u) => { const q = Math.min(1, u / life), g = ctx.createRadialGradient(x, y, 0, x, y, k * (0.25 + 0.3 * q) * sc); g.addColorStop(0, 'rgba(240,230,255,' + 0.55 * q * (u > life ? 1 - (u - life) / 4 : 1) + ')'); g.addColorStop(1, 'rgba(130,90,235,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, k * 0.55 * sc, 0, TAU); ctx.fill();
      for (const b of B) { const v = u - b.t0; if (v < 0 || v > 6) continue; tb(ctx, x, y, x + Math.cos(b.dir) * b.r, y + Math.sin(b.dir) * b.r * 0.75, b.sd + Math.floor(v / 3) * 3.1, 1 - v / 6, b.w, b.r * 0.16, b.br, 1); } }); }
  const scorch = (x0, y, x1, k, life, seed) => add(life, 'g', (ctx, u) => { const a = Math.min(1, (life - u) / 12) * 0.55; ctx.save(); ctx.translate(0, y); ctx.scale(1, 0.4); tb(ctx, x0, 0, x1, 0, seed, a, k / 90 * 7, k * 0.14, 3, 2); ctx.restore(); });
  const glint = (ctx, x, y, s) => { ctx.fillStyle = 'rgb(' + HI + ')'; ctx.beginPath(); ctx.moveTo(x - s, y); ctx.quadraticCurveTo(x, y, x, y - s * 0.5); ctx.quadraticCurveTo(x, y, x + s, y); ctx.quadraticCurveTo(x, y, x, y + s * 0.5); ctx.quadraticCurveTo(x, y, x - s, y); ctx.fill(); };
  /* 突刺：細光＋寒光；槍尖的電光每道大小不同；重刺沿槍身多一道粗電光，槍尖炸開，地上留電痕 */
  function thrust(o) { const f = o.face || o.f || 1, y = o.y, k = K(y), U = k / 90, big = o.big || 1, reach = (o.len || 1.8) * k * 0.95, hx = o.x + f * 0.1 * k, hy = y - (o.cy || 0.55) * k, ang = o.ang || 0, heavy = big >= 1.1 || !!o.shock, ca = Math.cos(ang), sa = Math.sin(ang), SB = Math.random() * 1e3, life = heavy ? 24 : 14;
    const BL = []; for (let i = 0, n = heavy ? 6 : 2 + Math.floor(Math.random() * 3); i < n; i++) BL.push({ t0: 1 + rnd(0, 3), len: k * big * (Math.random() < 0.3 ? rnd(0.5, 0.8) : rnd(0.18, 0.42)), w: U * rnd(1.2, 4.5), sd: Math.random() * 1e3, life: rnd(5, 10), dir: rnd(0, TAU), br: Math.floor(rnd(0, 2.5)) });
    if (heavy) { spark(hx + f * reach * ca, hy + reach * sa, k, 0.8 * big, 2); scorch(hx + f * reach * 0.3, y, hx + f * reach * 1.05, k, 50, SB); }
    add(life, 'o', (ctx, u) => { const ex = ease(u / 2), tx = hx + f * reach * ex * ca, ty = hy + reach * ex * sa, a = u < 5 ? 1 : Math.max(0, 1 - (u - 5) / (heavy ? 12 : 7)), w = 0.05 * k * big;
      if (a > 0) { const L = 1.3 * k * big, bx = tx - f * L * ca, by = ty - L * sa, g = ctx.createLinearGradient(bx, by, tx, ty); g.addColorStop(0, 'rgba(' + AC + ',0)'); g.addColorStop(0.6, 'rgba(' + C + ',' + 0.7 * a + ')'); g.addColorStop(1, 'rgba(' + HI + ',' + 0.95 * a + ')'); ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(tx - f * 0.2 * k * ca + sa * w, ty - 0.2 * k * sa - ca * w * f); ctx.lineTo(tx, ty); ctx.lineTo(tx - f * 0.2 * k * ca - sa * w, ty - 0.2 * k * sa + ca * w * f); ctx.closePath(); ctx.fill();
        if (u >= 1 && u < 7) glint(ctx, tx, ty, k * 0.26 * big * (1 - Math.abs(u - 3.5) / 4)); }
      if (heavy && u >= 1 && u < 10) tb(ctx, hx + f * reach * 0.05 * ca, hy + reach * 0.05 * sa, hx + f * reach * ca, hy + reach * sa, SB + Math.floor(u / 3) * 3.1, 1 - (u - 1) / 9, U * 7 * big, k * 0.11, 3, 2);
      for (const b of BL) { const v = u - b.t0; if (v < 0 || v > b.life) continue; tb(ctx, tx, ty, tx + Math.cos(b.dir) * b.len, ty + Math.sin(b.dir) * b.len * 0.8, b.sd + Math.floor(v / 3) * 7.3, 1 - v / b.life, b.w, b.len * 0.18, b.br, 1); } }); }
  /* 槍擺：槍尖那一段的細弧，弧上甩出長短不一的電光 */
  function swing(o) { const f = o.f || 1, y = o.y, k = K(y), U = k / 90, dur = Math.max(3, o.dur || 4), R = (o.R || 1.7) * k, sq = o.sq || 1, a0 = o.a0, a1 = o.a1, span = a1 - a0, tl = Math.min(Math.abs(span), 2.3) * Math.sign(span), big = o.big || 1, sd = Math.random() * 1e3, n = Math.abs(span) > 4 ? 11 : 6, BL = [];
    for (let i = 0; i < n; i++) BL.push({ q: (i + rnd(0.1, 0.9)) / n, len: Math.random() < 0.3 ? rnd(0.5, 0.85) : rnd(0.16, 0.4), w: U * rnd(1.3, 5) * big, br: Math.floor(rnd(0, 2.6)), sd: Math.random() * 1e3, lean: rnd(0.1, 0.5) });
    add(dur + 18, 'o', (ctx, u) => { const cx = o.x + f * 0.1 * k, cy = y - (o.cy || 0.55) * k, P = (a, r) => [cx + Math.cos(a) * r * f, cy + Math.sin(a) * r * sq];
      const hq = ease(u / dur), h = a0 + span * hq, fade = u > dur ? Math.max(0, 1 - (u - dur) / 11) : 1, tt = u > dur ? h - tl * fade : h - tl * Math.min(1, hq * 1.5), t = span > 0 ? Math.max(a0, tt) : Math.min(a0, tt), N = 20; if (fade <= 0 || Math.abs(h - t) < 0.03) return;
      for (let i = 0; i < N; i++) { const q0 = i / N, q1 = (i + 1) / N, b0 = t + (h - t) * q0, b1 = t + (h - t) * q1, o0 = P(b0, R), o1 = P(b1, R), i0 = P(b0, R * 0.84), i1 = P(b1, R * 0.84), gi = P((b0 + b1) / 2, R * 0.84), go = P((b0 + b1) / 2, R), al = 0.85 * fade * (0.06 + 0.94 * Math.pow(q1, 1.5));
        const g = ctx.createLinearGradient(gi[0], gi[1], go[0], go[1]); g.addColorStop(0, 'rgba(' + C + ',0)'); g.addColorStop(1, 'rgba(' + C + ',' + al + ')'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(o0[0], o0[1]); ctx.lineTo(o1[0], o1[1]); ctx.lineTo(i1[0], i1[1]); ctx.lineTo(i0[0], i0[1]); ctx.closePath(); ctx.fill(); }
      for (const b of BL) { const ba = a0 + span * b.q; if ((span > 0 ? ba > h : ba < h)) continue; const p = P(ba, R * 0.95), p2 = P(ba + b.lean * Math.sign(span), R * (0.95 + b.len)); tb(ctx, p[0], p[1], p2[0], p2[1], b.sd + Math.floor(u / 3) * 5, fade * 0.95, b.w, k * b.len * 0.2, b.br, 1); }
      const hp = P(h, R); if (u <= dur + 2) glint(ctx, hp[0], hp[1], k * 0.16 * big); }); }
  /* 突進：身後一條前粗後細的紫電＋地上電痕 */
  function held(a0, life, o) { const k = K(G.H.y), U = k / 90, path = [], sd = Math.random() * 1e3, y0 = G.H.y; let end = 0;
    add(life + 50, 'o', (ctx, u) => { const on = G.H.act === a0 && u <= life; if (on) path.push([G.H.x, G.H.y - 0.55 * k]); else if (!end) end = u; if (path.length < 2) return; const a = on ? 1 : Math.max(0, 1 - (u - end) / 14);
      if (a > 0) { const p0 = path[Math.max(0, path.length - 16)], p1 = path[path.length - 1]; tb(ctx, p1[0] + G.H.face * 1.2 * k * (on ? 1 : 0), p1[1], p0[0], p0[1], sd + Math.floor(u / 3) * 3.3, a, U * 8, k * 0.12, 4, 2); if (on) glint(ctx, p1[0] + G.H.face * 1.25 * k, p1[1], k * 0.22); } });
    add(life + 60, 'g', (ctx, u) => { if (path.length < 2) return; const a = Math.min(1, (life + 60 - u) / 14) * 0.5; ctx.save(); ctx.translate(0, y0); ctx.scale(1, 0.4); tb(ctx, path[path.length - 1][0], 0, path[0][0], 0, sd + 7, a, U * 8, k * 0.16, 4, 2); ctx.restore(); }); }
  function rise(x, y, d, s) { strike(x, y, K(y), { d0: d, sc: 0.6 * (s || 1), warn: 4 }); }
  /* 不動構：身前一道紫電守線，立在線上的電光高矮粗細不同 */
  function guard(a0, life, o) { const k = K(G.H.y), U = k / 90, sd = Math.random() * 1e3;
    add(life, 'o', (ctx, u) => { if (G.H.act !== a0) return; const f = G.H.face, x = G.H.x + f * 1.5 * k, y = G.H.y, fl = Math.floor(u / 4);
      ctx.save(); ctx.translate(x, y); ctx.scale(0.5, 1); tb(ctx, 0, -0.5 * k, 0, 0.42 * k, sd + fl * 2.1, 0.6, U * 5, k * 0.08, 2, 1); ctx.restore();
      for (let i = 0; i < 4; i++) { const yy = y + (i - 1.5) * 0.24 * k, xx = x + (i - 1.5) * 0.07 * k * f; if (hs(sd + fl, i) < 0.8) tb(ctx, xx, yy, xx + (hs(sd + fl, i + 4) - 0.5) * 0.3 * k, yy - (0.45 + 1.0 * hs(sd + fl, i + 8)) * k, sd + fl * 3.7 + i * 11, 0.9, U * (1.5 + 5 * hs(sd + fl, i + 12)), k * 0.08, Math.floor(hs(sd + fl, i + 16) * 3), 2); } }); }
  const pierce = (x, y, f, ang, big) => spark(x, y, K(y), 0.45 * (big || 1), 0, { noArt: 1, n: 4 });
  const say = (t, kk) => G.NUMS.push({ x: G.H.x, y: G.H.y - 1.25 * kk, v: t, t: 0, pop: G.t, txt: 1 });
  /* ---------- 八招。時間單位＝1/60 秒；每招分 起手 → 主攻 → 停頓 → 收招 ---------- */
  const LV = G.FN.moveLv;
  const RUN = {
    /* 一番槍：聚電 → 電光突進撞停 → 連刺 → 四周落雷。Lv3 多一刺一雷；Lv5 五刺六雷；Lv7 外圈再三雷；Lv10 雷雲＋中央巨雷 */
    skill_ryusei(c, t) { const lv = LV(c), kk = K(c.y), m = c.a.mvx, n = 3 + (lv >= 3) + (lv >= 5), cnt = lv >= 5 ? 6 : lv >= 3 ? 4 : 3, t1 = 30, ts = t1 + n * 7 + 10, tot = cnt + (lv >= 7 ? 3 : 0);
      if (t === 1) { c.a.T = ts + tot * 5 + 34 + (lv >= 10 ? 30 : 0); m.sk = []; gather(c.x + c.f * 0.3 * kk, c.y - 0.55 * kk, kk, 12, 1); }
      if (t === 13) held(c.a, 9, {});
      if (t >= 13 && t <= 20) { const hx0 = G.H.x; c.move((lv >= 3 ? 3.0 : 2.4) / 8, 0); const mv = G.H.x - hx0; for (const e of m.sk) if (alive(e) && !e.boss && !e.bb && G.SC.walkable(e.x + mv, e.y)) e.x += mv;   /* 撞到的敵人被槍頂著一起往前推 */ c.inv(4); if (t % 2) c.ghost(8); c.hit({ shape: 'circle', r: 0.8, m: 0.6, lv: 'mid', kind: 'pierce', stun: 70, skip: m.sk }).forEach(e => { m.sk.push(e); spark(e.x, e.y - 0.5 * kk, kk, 0.9, 0); }); }
      if (t > 20 && t < t1 && t % 4 === 0) for (const e of m.sk) if (alive(e)) spark(e.x + rnd(-0.2, 0.2) * kk, e.y - rnd(0.2, 0.8) * kk, kk, 0.35, 0, { noArt: 1, n: 3 });
      for (let i = 0; i < n; i++) if (t === t1 + i * 7) { const last = i === n - 1; c.thrust({ len: 2.0, w: 0.22, cy: 0.55 + Math.cos(i * 1.9) * 0.1, ang: Math.sin(i * 1.9) * 0.14, ext: 2, life: 8, hf: 1, m: 0.5, lv: last ? 'heavy' : 'light', big: last ? 1.3 : 1.0, shock: last ? 1 : 0 }); }
      if (t === ts) { const x0 = G.H.x, y0 = G.H.y; if (lv >= 10) cloud(x0, y0, kk, tot * 5 + 50);
        for (let i = 0; i < tot; i++) { const out = i >= cnt, a = (out ? (i - cnt) / 3 : i / cnt) * TAU + (out ? 0.9 : 0.3), R = (out ? 2.9 : 1.7) * kk, x = x0 + Math.cos(a) * R, y = y0 + Math.sin(a) * R * 0.45, th = strike(x, y, kk, { d0: i * 5, sc: out ? 1.2 : rnd(0.85, 1.15) }); c.later(th, () => c.hit({ shape: 'circle', x, y, r: 0.9, m: 0.35, lv: 'heavy', kind: 'pierce', launch: 30 })); }
        if (lv >= 10) { const x = x0 + c.f * 1.3 * kk, th = strike(x, y0, kk, { d0: tot * 5 + 8, sc: 1.9, warn: 14 }); c.later(th, () => { shake(9); c.hit({ shape: 'circle', x, y: y0, r: 1.8, m: 1.2, lv: 'heavy', kind: 'pierce', launch: 70 }); }); } } },
    /* 槍花繚亂：三下槍擺 → 停 → 連刺 → 停 → 收尾炸開。Lv3 連刺 6→10；Lv5 最後一刺穿透；Lv7 連刺途中落小雷；Lv10 收尾改成巨雷 */
    skill_senso(c, t) { const lv = LV(c), kk = K(c.y), n = 6 + (lv >= 3 ? 4 : 0), t1 = 28, te = t1 + n * 4 + 8;
      if (t === 1) { c.a.T = te + 22; gather(c.x + c.f * 0.4 * kk, c.y - 0.55 * kk, kk, 5, 0.7); }
      [[5, -0.6, 0.45], [12, 0.5, -0.55], [19, -0.6, 0.5]].forEach(([tt, a0, a1], i) => { if (t === tt) { swing({ x: c.x, y: c.y, f: c.f, a0: a0 * 1.5, a1: a1 * 1.5, dur: 5, R: 1.9 + i * 0.4, cy: 0.6, big: 1 + i * 0.35 }); spark(c.x + c.f * (1.2 + i * 0.3) * kk, c.y - 0.6 * kk, kk, 0.8 + i * 0.45, 0); shake(2 + i); }   /* r3.863.0：三次擺槍，雷越聚越粗 */ if (t === tt + 2) c.hit({ shape: 'sector', r: 2.0, arc: 1.3, m: 0.35, lv: 'light', kind: 'cut' }); });
      for (let i = 0; i < n; i++) if (t === t1 + i * 4) { const last = i === n - 1, far = last && lv >= 5; { const M = G.MV2.mx, L = last ? 5 : 2.2 + i * 0.12; for (let j = 0; j < (last ? 1 : 1 + Math.floor(i / 3)); j++) M.beam(c, L, last ? 0 : Math.sin(i * 1.9 + j * 2.1) * (0.1 + i * 0.02), { w: last ? 0.95 : 0.3 + i * 0.02, hold: last ? 420 : 60, cy: last ? 0.55 : 0.55 + Math.cos(i * 1.9 + j) * 0.12 }); if (last) { G.hitstop = Math.max(G.hitstop || 0, 9); shake(9); } }   /* 一束比一束密，最後一刺最長 */ c.thrust({ len: far ? 3.6 : 1.9, w: 0.22, ang: last ? 0 : Math.sin(i * 1.9) * 0.16, cy: last ? 0.55 : 0.55 + Math.cos(i * 1.9) * 0.08, hold: last ? 4 : 0, life: last ? 12 : 6, hf: 1, m: last ? 1.0 : 0.3, lv: last ? 'heavy' : 'light', big: last ? 1.3 : 0.9, shock: last ? 1 : 0 });
          if (lv >= 7 && i % 3 === 1) { const x = c.x + c.f * rnd(1.3, 2.2) * kk, y = c.y + rnd(-0.3, 0.3) * kk, th = strike(x, y, kk, { sc: 0.7, warn: 4 }); c.later(th, () => c.hit({ shape: 'circle', x, y, r: 0.7, m: 0.2, lv: 'light', kind: 'pierce' })); } }
      if (t === (lv >= 10 ? t1 + (n - 1) * 4 - 8 : te)) { const x = c.x + c.f * 2.0 * kk; if (lv >= 10) {   /* 巨雷跟最後一刺同時落下 */ const th = strike(x, c.y, kk, { sc: 1.7, warn: 8 }); c.later(th, () => c.hit({ shape: 'circle', x, y: c.y, r: 1.5, m: 1.0, lv: 'heavy', kind: 'pierce', launch: 50 })); } else spark(x, c.y - 0.55 * kk, kk, 1.2, 0); } },
    /* 挑月：聚電 → 上挑把敵人挑起 → 停 → 落雷劈在被挑起的敵人身上炸開。Lv3 追一記下刺；Lv5 再追前刺擊退；Lv7 兩側各多一雷；Lv10 落地處再劈巨雷 */
    skill_shoryu(c, t) { const lv = LV(c), kk = K(c.y), x = c.x + c.f * 1.5 * kk;
      if (t === 1) { c.a.T = 50 + (lv >= 3 ? 14 : 0) + (lv >= 5 ? 12 : 0) + (lv >= 10 ? 24 : 0); gather(c.x + c.f * 0.6 * kk, c.y - 0.2 * kk, kk, 11, 0.9); }
      if (t === 12) swing({ x: c.x, y: c.y, f: c.f, a0: 0.95, a1: -1.35, R: 1.85, cy: 0.45, dur: 6, big: 1.4 });
      if (t === 15) { c.hit({ shape: 'sector', r: 2.1, arc: 1.6, m: 1.2, launch: 60, stun: 60, lv: 'heavy', kind: 'cut' }); spark(x, c.y - 0.6 * kk, kk, 0.8, 0); }
      if (t === 20) { const th = strike(x, c.y, kk, { sc: lv >= 7 ? 1.5 : 1.2, warn: 8 }); c.later(th, () => { c.hit({ shape: 'circle', x, y: c.y, r: 1.3, m: 0.8, lv: 'heavy', kind: 'pierce', launch: 40 }); spark(x, c.y - 1.5 * kk, kk, 1.3, 0); });
        if (lv >= 7) for (const s of [-1, 1]) { const y = c.y + s * 0.55 * kk, xx = x + 0.5 * kk * c.f, t2 = strike(xx, y, kk, { d0: 6 + (s > 0 ? 4 : 0), sc: 0.85, warn: 8 }); c.later(t2, () => c.hit({ shape: 'circle', x: xx, y, r: 0.9, m: 0.3, lv: 'mid', kind: 'pierce' })); } }
      if (lv >= 3 && t === 46) c.thrust({ len: 2.0, ang: -0.5, m: 0.9, lv: 'heavy', big: 1.1, hf: 1, life: 10 });
      if (lv >= 5 && t === 58) c.thrust({ len: 2.2, ang: 0.1, m: 1.0, lv: 'heavy', kb: 1.5, big: 1.25, shock: 1, hf: 1, life: 12 });
      if (lv >= 10 && t === 66) { const xx = c.x + c.f * 2.4 * kk; cloud(xx, c.y, kk, 40); const th = strike(xx, c.y, kk, { sc: 1.9, warn: 12 }); c.later(th, () => { shake(9); c.hit({ shape: 'circle', x: xx, y: c.y, r: 1.7, m: 1.2, lv: 'heavy', kind: 'pierce', launch: 60 }); }); } },
    /* 針山：槍插地 → 扇形雷光痕往前蔓延 → 落雷一道一道接著劈。Lv3 扇形變寬、6 道；Lv5 8 道；Lv7 雷痕留更久並緩速；Lv10 11 道＋扇心巨雷 */
    skill_sorin(c, t) { const lv = LV(c), kk = K(c.y), U = kk / 90; if (t === 1) { c.a.T = 40; gather(c.x + c.f * 0.7 * kk, c.y - 0.1 * kk, kk, 9, 0.8); } if (t === 10) c.thrust({ len: 1.2, ang: 0.75, m: 0.3, lv: 'mid', big: 1.2, shock: 1, hf: 1, life: 10 }); if (t !== 12) return;
      const x0 = c.x + c.f * 0.6 * kk, y0 = c.y, f = c.f, R = 3.4 * kk, half = lv >= 3 ? 0.8 : 0.6, N = lv >= 10 ? 11 : lv >= 5 ? 8 : lv >= 3 ? 6 : 5, gap = 8, life = 16 + N * gap + (lv >= 7 ? 60 : 24), sd = Math.random() * 1e3, V = [];
      for (let i = 0, nv = lv >= 3 ? 7 : 5; i < nv; i++) V.push({ an: -half * 0.92 + half * 1.84 * i / (nv - 1) + rnd(-0.06, 0.06), len: rnd(0.55, 1.0), w: U * rnd(4, 12), br: 1 + Math.floor(rnd(0, 3.5)), sd: Math.random() * 1e3, ph: Math.floor(rnd(0, 3)) });
      add(life, 'g', (ctx, u) => { const gr = ease(u / 14), a = Math.min(1, (life - u) / 16), fl = Math.floor(u / 4); ctx.save(); ctx.translate(x0, y0); ctx.scale(1, 0.4);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R * gr); g.addColorStop(0, 'rgba(160,120,240,' + 0.3 * a + ')'); g.addColorStop(0.8, 'rgba(120,84,230,' + 0.14 * a + ')'); g.addColorStop(1, 'rgba(120,84,230,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); for (let i = 0; i <= 12; i++) { const an = -half + 2 * half * i / 12; ctx.lineTo(Math.cos(an) * R * gr * f, Math.sin(an) * R * gr); } ctx.closePath(); ctx.fill();
        for (const v of V) tb(ctx, 0, 0, Math.cos(v.an) * R * v.len * gr * f, Math.sin(v.an) * R * v.len * gr, v.sd + ((fl + v.ph) % 3 === 0 ? fl : 0) * 1.7, a * ((fl + v.ph) % 3 === 0 ? 1 : 0.6), v.w, kk * 0.3, v.br, 2); ctx.restore(); });
      if (lv >= 7) G.E.forEach(e => { if (alive(e) && (e.x - x0) * f > 0 && Math.hypot(e.x - x0, (e.y - y0) * 2) < R) { e.db = e.db || {}; e.db.slow = 40; e.slowT = life; } });
      for (let n = 0; n < N; n++) c.later(16 + n * gap, () => { const L = G.E.filter(e => alive(e) && (e.x - x0) * f > 0 && Math.hypot(e.x - x0, (e.y - y0) * 2) < R * 1.05); const e = L.length && Math.random() < 0.75 ? L[Math.floor(Math.random() * L.length)] : null, an = rnd(-half, half) * 0.8, r = rnd(0.9, 3.1) * kk, x = e ? e.x + rnd(-0.2, 0.2) * kk : x0 + f * Math.cos(an) * r, y = e ? e.y : y0 + Math.sin(an) * r * 0.45;
        const th = strike(x, y, kk, { sc: rnd(0.75, 1.25), warn: 6 }); c.later(th, () => c.hit({ shape: 'circle', x, y, r: 0.75, m: 0.24, lv: n % 3 === 2 ? 'heavy' : 'mid', kind: 'pierce', launch: 20 })); });
      if (lv >= 10) c.later(16 + N * gap + 6, () => { const x = x0 + f * 1.9 * kk; cloud(x, y0, kk, 40); const th = strike(x, y0, kk, { sc: 2.0, warn: 14 }); c.later(th, () => { shake(10); c.hit({ shape: 'circle', x, y: y0, r: 2.0, m: 1.0, lv: 'heavy', kind: 'pierce', launch: 70 }); }); }); },
    /* 回身刺：迴旋一斬 → 停、轉身、聚電 → 帶電長刺擊飛。Lv3 沿路炸開；Lv5 更遠、必爆擊；Lv7 迴旋時四周放電；Lv10 沿路再劈三道雷 */
    special_backpierce(c, t) { const lv = LV(c), kk = K(c.y), len = lv >= 5 ? 3.4 : 2.8; if (t === 1) c.a.T = 62 + (lv >= 10 ? 26 : 0);
      if (t === 3) { swing({ x: c.x, y: c.y, f: c.f, a0: -0.3, a1: -0.3 + TAU * 1.02, R: 1.55, sq: 0.4, cy: 0.5, dur: 9, big: 1.1 }); c.ghost(10); }
      if (t === 8) { c.hit({ shape: 'circle', r: 1.7, m: 0.6, lv: 'mid', kind: 'cut', stun: lv >= 7 ? 40 : 0 }); if (lv >= 7) for (let i = 0; i < 4; i++) spark(c.x + Math.cos(i * 1.57 + 0.5) * 1.5 * kk, c.y - 0.5 * kk + Math.sin(i * 1.57 + 0.5) * 0.6 * kk, kk, 0.6, i * 2); }
      if (t === 20) { G.H.face = -G.H.face; c.a.face0 = G.H.face; say('返', kk); gather(c.x + G.H.face * 0.4 * kk, c.y - 0.55 * kk, kk, 12, 1); }
      if (t === 34) { const f = G.H.face, x0 = G.H.x, y0 = G.H.y; c.thrust({ len, w: 0.3, cy: 0.55, ext: 2, life: 16, hf: 1, hold: 4, m: 1.9 * (lv >= 3 ? 1.3 : 1), lv: 'heavy', kb: 2.6, launch: 70, crit: lv >= 5, big: 1.5, shock: 1 }); shake(6);
        if (lv >= 3) for (let i = 0; i < 4; i++) spark(x0 + f * (0.9 + i * len / 4.6) * kk, y0 - 0.55 * kk, kk, rnd(0.45, 0.8), 2 + i * 3);
        if (lv >= 10) for (let i = 0; i < 3; i++) { const x = x0 + f * (1.2 + i * 1.1) * kk, th = strike(x, y0, kk, { d0: 14 + i * 7, sc: 1.0 + i * 0.25, warn: 8 }); c.later(th, () => c.hit({ shape: 'circle', x, y: y0, r: 1.0, m: 0.5, lv: 'heavy', kind: 'pierce', launch: 40 })); } } },
    /* 不動構：聚電 → 前方不遠處引下一道落雷，雷柱留在原地把四周敵人吸過去 → 兩秒後雷暴。Lv3／5／7／10 吸引距離與落雷數量遞增；Lv10 雷雲＋中央巨雷 */
    special_deny(c, t) { const lv = LV(c), kk = K(c.y), U = kk / 90; if (t === 1) { c.a.T = 46; gather(c.x + c.f * 0.3 * kk, c.y - 0.55 * kk, kk, 9, 0.8); } if (t !== 10) return;
      const f = c.f, px = c.x + f * 2.2 * kk, py = c.y, R = (lv >= 10 ? 6.5 : lv >= 7 ? 5.4 : lv >= 5 ? 4.6 : lv >= 3 ? 3.8 : 3.0) * kk, N = lv >= 10 ? 11 : lv >= 7 ? 8 : lv >= 5 ? 6 : lv >= 3 ? 4 : 3, HOLD = 120, sd = Math.random() * 1e3;
      const th = strike(px, py, kk, { sc: 1.25, warn: 6 }); c.later(th, () => c.hit({ shape: 'circle', x: px, y: py, r: 1.0, m: 0.5, lv: 'mid', kind: 'pierce', stun: 30 }));
      add(th + HOLD + 8, 'g', (ctx, u) => { const v = u - th; if (v < 0) return; const a = v > HOLD ? Math.max(0, 1 - (v - HOLD) / 8) : Math.min(1, v / 8); AF().fr('b_susanoo', 'fx_lightning_warning', 1 + Math.floor(v / 6) % 2, px, py, { size: kk * (1.9 + 0.15 * Math.sin(v * 0.3)), by: 'w', tint: TINT, a });
        ctx.save(); ctx.translate(px, py); ctx.scale(1, 0.4); for (let j = 0; j < 3; j++) { const q = ((v + j * 13) % 40) / 40; ctx.strokeStyle = 'rgba(170,130,245,' + 0.4 * a * q + ')'; ctx.lineWidth = 1.5 + 2 * q; ctx.beginPath(); ctx.arc(0, 0, R * (1 - q * 0.85), 0, TAU); ctx.stroke(); }   /* 往中心收的圈＝吸引範圍 */
        const fl = Math.floor(v / 4); for (let j = 0; j < 5; j++) { const s2 = sd + fl * 7.1 + j * 3.3, an = hs(s2, 1) * TAU, r0 = R * (0.35 + 0.6 * hs(s2, 2)); tb(ctx, Math.cos(an) * r0, Math.sin(an) * r0, Math.cos(an) * r0 * 0.12, Math.sin(an) * r0 * 0.12, s2, a * 0.85, U * (2 + 7 * hs(s2, 3)), r0 * 0.14, Math.floor(hs(s2, 4) * 3), 2); } ctx.restore(); });
      add(th + HOLD + 8, 'o', (ctx, u) => { const v = u - th - 10; if (v < 0) return; const a = (v > HOLD - 10 ? Math.max(0, 1 - (v - HOLD + 10) / 8) : 1) * (0.55 + 0.3 * hs(sd, Math.floor(v / 3))), fl = Math.floor(v / 5);   /* 留在原地的雷柱 */
        if (!AF().fr('b_izanami', 'izanami_thunder', 1 + fl % 2, px, py + kk * 0.08, { size: kk * (3.0 + 0.5 * hs(sd, fl)), by: 'h', anc: 'b', flip: fl % 2 === 1, a })) tb(ctx, px + (hs(sd, fl) - 0.5) * kk, py - 3.2 * kk, px, py, sd + fl * 2.3, a, U * 8, kk * 0.25, 3, 2); });
      let hx = G.H.x, hy = G.H.y;   /* 被吸過來的敵人會把主角擠走：沒按方向、沒出招時把主角釘在原地 */
      for (let i = 0; i < HOLD; i++) c.later(th + i, () => { if (Math.abs(G.IN.mx || 0) < 0.2 && Math.abs(G.IN.my || 0) < 0.2 && (G.H.st === 'idle' || G.H.act === c.a)) { G.H.x = hx; G.H.y = hy; } else { hx = G.H.x; hy = G.H.y; } for (const e of G.E) { if (!alive(e) || e.boss || e.bb) continue; const d = Math.hypot(e.x - px, (e.y - py) * 2); if (d < R && d > 0.3 * kk) { const nx = e.x + (px - e.x) * 0.05, ny = e.y + (py - e.y) * 0.05; if (G.SC.walkable(nx, ny)) { e.x = nx; e.y = ny; } } }
        if (i % 24 === 12) { c.hit({ shape: 'circle', x: px, y: py, r: 1.3, m: 0.12, lv: 'light', kind: 'pierce' }); spark(px + rnd(-0.5, 0.5) * kk, py - rnd(0.2, 0.9) * kk, kk, 0.4, 0, { noArt: 1, n: 3 }); } });
      c.later(th + HOLD, () => { if (lv >= 10) cloud(px, py, kk, N * 5 + 50); shake(6);
        for (let i = 0; i < N; i++) { const an = rnd(0, TAU), r = (i ? rnd(0.3, 1.6) : 0) * kk, x = px + Math.cos(an) * r, y = py + Math.sin(an) * r * 0.45, t2 = strike(x, y, kk, { d0: i * 5, sc: rnd(0.85, 1.35), warn: 5 }); c.later(t2, () => c.hit({ shape: 'circle', x, y, r: 1.0, m: 0.4, lv: 'heavy', kind: 'pierce', launch: 30 })); }
        if (lv >= 10) { const t3 = strike(px, py, kk, { d0: N * 5 + 8, sc: 2.0, warn: 12 }); c.later(t3, () => { shake(10); c.hit({ shape: 'circle', x: px, y: py, r: 2.0, m: 1.2, lv: 'heavy', kind: 'pierce', launch: 70 }); }); } }); },
    /* 一文字：瞄準線 → 一路貫穿 → 收槍停頓 → 沿路依序炸開。Lv3 距離 ×1.5；Lv5 緩速；Lv7 炸開也有傷害；Lv10 炸開改成一排落雷 */
    special_lane(c, t) { const lv = LV(c), kk = K(c.y), D = 4 * (lv >= 3 ? 1.5 : 1), m = c.a.mvx;
      if (t === 1) { c.a.T = 66 + (lv >= 10 ? 20 : 0); m.sk = []; m.x0 = c.x; const x0 = c.x, y = c.y - 0.55 * kk, f = c.f; gather(x0 + f * 0.3 * kk, y, kk, 12, 0.8); add(14, 'o', (ctx, u) => { const g = Math.min(1, u / 9); ctx.strokeStyle = 'rgba(' + HI + ',' + (u > 10 ? 1 - (u - 10) / 4 : 0.9) + ')'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + f * (D + 1.2) * kk * g, y); ctx.stroke(); }); }
      if (t === 14) held(c.a, 13, {});
      if (t >= 14 && t <= 25) { c.move(D / 12, 0); c.inv(6); if (t % 2 === 0) c.ghost(10); c.hit({ shape: 'circle', r: 0.8, m: 1.2, lv: 'mid', kind: 'pierce', skip: m.sk, slow: lv >= 5 ? 40 : 0, stun: 30 }).forEach(e => m.sk.push(e)); }
      if (t === 40) { const x1 = G.H.x, y0 = G.H.y, n = lv >= 3 ? 7 : 5; for (let i = 0; i < n; i++) { const x = m.x0 + (x1 - m.x0) * (i + 0.6) / n, d = i * 4; if (lv >= 10) { const th = strike(x, y0, kk, { d0: d, sc: rnd(0.8, 1.3), warn: 5 }); c.later(th, () => c.hit({ shape: 'circle', x, y: y0, r: 0.9, m: 0.4, lv: 'heavy', kind: 'pierce', launch: 30 })); } else { spark(x, y0 - 0.5 * kk, kk, rnd(0.6, 1.0), d); if (lv >= 7) c.later(d, () => c.hit({ shape: 'circle', x, y: y0, r: 0.8, m: 0.3, lv: 'mid', kind: 'pierce' })); } } } },
    /* 車返：聚電 → 迴旋一圈 → 八方依序放電。Lv3 範圍 ×1.25；Lv7 放電更長並使敵人麻痺；Lv10 外圍再落四道雷 */
    special_return(c, t) { const lv = LV(c), kk = K(c.y), U = kk / 90, r = 1.45 * (lv >= 3 ? 1.25 : 1);
      if (t === 1) { c.a.T = 46 + (lv >= 10 ? 26 : 0); gather(c.x, c.y - 0.5 * kk, kk, 8, 0.8); }
      if (t === 9) swing({ x: c.x, y: c.y, f: c.f, a0: -0.3, a1: -0.3 + Math.PI * 2.05, R: r, sq: 0.4, cy: 0.5, dur: 10, big: 1.2 });
      if (t === 15) { c.hit({ shape: 'circle', r: r + 0.15, m: 1.2, lv: 'mid', kind: 'cut', stun: lv >= 7 ? 50 : 0 }); const d = G.RPG.d(); if (d) d.qi = Math.min(100, (d.qi || 0) + (lv >= 5 ? 20 : 10)); }
      if (t === 20) for (let i = 0; i < 8; i++) { const a = -0.3 + i / 8 * TAU, x = c.x + Math.cos(a) * r * kk * c.f, y = c.y - 0.5 * kk + Math.sin(a) * r * kk * 0.4, sd = Math.random() * 1e3, d = i * 2, len = kk * (lv >= 7 ? 1.5 : 1) * (Math.random() < 0.35 ? rnd(0.9, 1.3) : rnd(0.4, 0.75)), w = U * rnd(2.5, 8), br = 1 + Math.floor(rnd(0, 3)), dx = Math.cos(a) * c.f, dy = Math.sin(a) * 0.4;
          add(d + 14, 'o', (ctx, u) => { const v = u - d; if (v < 0) return; const gl = len * Math.min(1, 0.4 + v / 5); tb(ctx, x, y, x + dx * gl, y + dy * gl, sd + Math.floor(v / 3) * 3, 1 - Math.pow(v / 14, 2), w, len * 0.15, br, 2); }); }
      if (lv >= 10 && t === 30) for (let i = 0; i < 4; i++) { const a = 0.6 + i * 1.57, x = c.x + Math.cos(a) * 2.5 * kk, y = c.y + Math.sin(a) * 2.5 * kk * 0.45, th = strike(x, y, kk, { d0: i * 6, sc: rnd(0.9, 1.3), warn: 8 }); c.later(th, () => c.hit({ shape: 'circle', x, y, r: 1.0, m: 0.4, lv: 'heavy', kind: 'pierce', launch: 30 })); } } };
  /* 圖集：拿長槍時依序載入，之後每兩秒標記使用中 */
  const ART = ['b_izanami', 'b_raiju', 'b_susanoo']; let loading = 0;
  setInterval(() => { try { if (G.mode !== 'play' || !G.WPN || !G.WPN.curId || (G.WPN.curId() !== 'yari' && G.WPN.curId() !== 'katana') || !G.ANIM) return;   /* r3.735.0：打刀秘傳「返脈・雷」也用手繪落雷 */ for (const k of ART) { const u = G.ANIM.get(k); if (u) u.lu = performance.now(); }
      if (loading || ART.every(k => G.ANIM.get(k))) return; loading = 1; (async () => { for (const k of ART) if (!G.ANIM.get(k)) { try { await G.ANIM.load(k); } catch (e) { } } loading = 0; })(); } catch (e) { } }, 2000);
  return { thrust, swing, held, rise, guard, pierce, strike, spark, tb, RUN, ready: () => ART.every(k => G.ANIM && G.ANIM.get(k)) };
})();
}));
