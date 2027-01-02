/* ==========================================================================
 * 神諭之地 — 109_katana.js
 * 版本    : r3.896.0  (2027-01-03)　修練與天命重新規劃：基礎、進階、輔助、身法、天命各 10 項，舊點數退回，巔峰每級多 1 點技能點；進階頁也有圓圈；跳過鍵只在說話時出現；回到標題的確認畫面修正
 * 舊版    : r3.891.0  (2027-01-02)　擊飛倒地與擊退煙塵；新招改成聚氣、重招改成停頓，地上紅框拿掉；修妖怪排隊不出手
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 近戰四把武器的招式與共用刀光元件
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *           1080　109_katana
 *           1090　110_katana_hiden
 *           1100　111_katana_fx
 *           1110　112_nodachi
 *           1120　113_naginata
 * ========================================================================== */

/* ■ 109_katana
 * 依賴    : 77_moves（MV2.reg／U／ctx：slash／hit／move／later）、76_vfx、83_skills（覆蓋 U.katana 同名技）、03_actors（heroStep／heroStartAct）。
 */
G.MOD(1080, '109_katana', (function () {
  'use strict';
/* ===== r3.548 打刀資料搬入（逐字搬移；原本在 80_mv_blade.js、81_hiden.js、83_skills.js；順序同原本載入順序；各段自帶用到的小工具副本） ===== */
/* --- 原 80_mv_blade.js 打刀段 --- */
try {
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H; if (!MV2 || !VX) return;
  const KC = { col: '190,220,255', edge: '255,255,255' };
  const kt = (c, o) => c.slash(Object.assign({ r: 1.2, w: 0.3, sq: 0.45, sw: 4, life: 13, col: KC.col, edge: KC.edge, a0: -2.2, a1: 0.9, trail: 2.2, shat: 7 }, o));
  const mark = c => { c.a.mvx.hit = 1; MV2.onHit(c.a); };
  function delayLine(c, len, n, gap, m, col) { const x0 = c.x, y0 = c.y, f = c.f, k = c.hh;
    VX.custom((o, ctx) => { const a = 1 - o.t / o.life; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(' + col + ',' + 0.7 * a + ')'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x0, y0 - 0.5 * k); ctx.lineTo(x0 + f * len * k, y0 - 0.5 * k); ctx.stroke(); ctx.restore(); }, gap * n + 6, 'o');
    for (let i = 0; i < n; i++) c.later(gap * (i + 1), () => { const x = x0 + f * (i + 0.5) / n * len * k; VX.cut({ x, y: y0, z: 0.5, ang: (i % 2 ? 0.7 : -0.7), len: 0.9, w: 0.08, col: '255,255,255', glowC: col, life: 14 }); VX.spark({ x, y: y0, z: 0.5 * k, n: 5, spd: 4, col: '255,240,220' });
      c.hit({ shape: 'circle', x, y: y0, r: len / n * 0.75, m: m / n, lv: i === n - 1 ? 'mid' : 'light', kind: 'cut', skip: [] }); }); }
  /* ---------------- 打刀 ---------------- */
  MV2.reg('katana', {
    step_cut: { n: '踏步引刃', cat: '起', T: 26, cx: 18, run(c, t) { if (t <= 8) c.move(0.14, 0); if (t === 2 || t === 6) c.ghost(10); if (t === 7) kt(c, { a0: -2.0, a1: 0.8, sq: 0.7, rot: -0.35, m: 1.0 }); } },
    diagonal_lane: { n: '斜線截路', cat: '起', T: 30, cx: 22, inv: 10, run(c, t) { if (t <= 10) c.move(0.22, (G.IN.my || 0) * 0.05); if (t % 2 === 0 && t <= 10) c.ghost(10);
        if (t === 1) c.a.mvx.x0 = c.x; if (t === 11) { const L = Math.abs(c.x - c.a.mvx.x0) / c.hh; VX.thrust({ x: c.a.mvx.x0, y: c.y, face: c.f, len: L + 0.3, w: 0.06, cy: 0.5, ext: 1, life: 10, col: KC.col, edge: KC.edge, lines: 0 });
          c.later(3, () => { VX.cut({ x: c.a.mvx.x0 + c.f * (L / 2) * c.hh, y: c.y, z: 0.5, ang: 0, len: L, w: 0.06, col: '255,255,255', glowC: '170,210,255', life: 14 }); c.hit({ shape: 'line', x: c.a.mvx.x0, y: c.y, len: L + 0.3, w: 0.4, m: 1.2, lv: 'mid', kind: 'cut', cutAng: 0 }); }); } } },
    low_probe: { n: '潛身斬', cat: '起', T: 24, cx: 17, run(c, t) { if (t === 6) { c.thrust({ len: 1.4, w: 0.12, cy: 0.25, col: KC.col, edge: KC.edge, m: 0.8, slow: 30, kind: 'cut' }); VX.smoke({ x: c.x + c.f * 0.9 * c.hh, y: c.y, z: 3, n: 2, r: 0.12, life: 20, a: 0.25, col: '180,165,140' }); } } },
    rising_disrupt: { n: '昇月斬', cat: '連', T: 28, cx: 21, run(c, t) { if (t === 7) { kt(c, { a0: 1.1, a1: -1.9, sq: 1, r: 1.15, m: 1.0, launch: 45, lv: 'mid' }); VX.spark({ x: c.x + c.f * 0.6 * c.hh, y: c.y, z: 0.9 * c.hh, n: 8, up: 4, spd: 3, col: '210,230,255' }); } } },
    turning_sweep: { n: '旋步分月', cat: '連', T: 32, cx: 25, run(c, t) { if (t === 7) { kt(c, { a0: Math.PI, a1: -Math.PI * 1.02, shape: 'circle', hr: 1.35, sw: 7, life: 16, trail: 3.6, m: 1.0 }); c.later(6, () => VX.custom((o, ctx) => { const s = G.SC.depth(o.y), k = G.HERO_H * s, a = 1 - o.t / o.life; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(210,230,255,' + 0.7 * a + ')'; ctx.lineWidth = 4 * s * a; ctx.beginPath(); ctx.arc(o.x, o.y - 0.9 * k, 0.6 * k, 0.4, 2.7); ctx.stroke(); ctx.restore(); }, 14, 'o', { x: c.x, y: c.y })); } } },
    arc_step: { n: '弧步', cat: '連', T: 30, cx: 23, run(c, t) { if (t <= 10) { const a = t / 10 * Math.PI; c.move(0.12 * Math.cos(a * 0.5), 0.09 * Math.sin(a)); } if (t % 3 === 0 && t <= 10) c.ghost(10); if (t === 10) kt(c, { a0: -1.8, a1: 1.0, sq: 0.55, rot: 0.3, m: 1.05 }); } },
    return_weave: { n: '交錯返織', cat: '連', T: 30, cx: 23, run(c, t) { if (t === 5) kt(c, { a0: -2.0, a1: 0.9, sq: 0.8, rot: -0.45, m: 0.6 }); if (t === 11) kt(c, { a0: 2.0, a1: -0.9, sq: 0.8, rot: 0.45, m: 0.65, cutAng: 0.6 }); } },
    downward_finish: { n: '落月斬', cat: '收', T: 38, cx: 32, run(c, t) { if (t === 3) c.ghost(14); if (t > 3 && t <= 12) c.move(0.06, 0); if (t === 14) { kt(c, { a0: -2.1, a1: 0.95, sq: 1, r: 1.25, w: 0.4, m: 1.5, lv: 'heavy', sw: 4 }); c.later(3, () => { VX.crack({ x: c.x + c.f * 0.9 * c.hh, y: c.y, r: 1.0, n: 7, col: '190,215,255' }); VX.ring({ x: c.x + c.f * 0.9 * c.hh, y: c.y, r1: 1.2, life: 14, col: '210,230,255' }); G.SC.shake = 4; }); } } },
    leaving_cut: { n: '離刃', cat: '收', T: 38, cx: 32, run(c, t) { if (t === 6) { kt(c, { a0: -2.5, a1: 1.2, r: 1.4, w: 0.36, m: 0.8, sw: 5, arc: 2.8 }); c.a.mvx.p = [c.x, c.y]; } if (t > 10 && t <= 20) c.move(-0.12, 0); if (t === 12) c.ghost(12);
        if (t === 20) { const [x, y] = c.a.mvx.p; VX.cut({ x: x + c.f * 0.8 * c.hh, y, z: 0.55, ang: -0.5, len: 1.4, w: 0.09, col: '255,255,255', glowC: '170,210,255', life: 16 }); c.hit({ shape: 'circle', x: x + c.f * 0.8 * c.hh, y, r: 0.9, m: 0.9, lv: 'heavy', kind: 'cut' }); } } },
    sheathed_retreat: { n: '幻步三閃', cat: '收', T: 40, cx: 34, run(c, t) { if (t <= 10) c.move(-0.08, 0); if (t === 14) { VX.glow({ x: c.x + c.f * 0.15 * c.hh, y: c.y, z: 0.5, r: 0.18, col: '255,255,255', life: 8 }); VX.ring({ x: c.x + c.f * 0.15 * c.hh, y: c.y, z: 0.5, sq: 1, r0: 0.05, r1: 0.35, life: 10, col: '230,240,255', lw: 0.03 }); delayLine(c, 2.2, 3, 3, 1.8, '170,210,255'); } } },
    blade_receive: { n: '踢月翻斬', cat: '收', T: 34, cx: 28, run(c, t) { if (t === 2) VX.glow({ x: c.x + c.f * 0.3 * c.hh, y: c.y, z: 0.6, r: 0.4, col: '210,230,255', life: 10 }); if (t === 26) mark(c); },
      counter(c, e) { mark(c); VX.spark({ x: c.x + c.f * 0.4 * c.hh, y: c.y, z: 0.6 * c.hh, n: 12, spd: 6, col: '220,235,255' }); kt(c, { m: 1.6, lv: 'heavy', sw: 3 }); } },
    open_guard: { n: '開架', cat: '架', T: 36, cx: 30, run(c, t) { if (t === 1) VX.custom((o, ctx) => { const s = G.SC.depth(H.y), k = G.HERO_H * s, a = Math.sin(o.t / o.life * 3.14); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(200,225,255,' + a + ')'; ctx.lineWidth = 2.5 * s; const p = (o.t % 12) / 12;
          ctx.beginPath(); ctx.moveTo(H.x + o.f * 0.15 * k, H.y - 0.5 * k); ctx.lineTo(H.x + o.f * (0.15 + p * 0.9) * k, H.y - (0.5 + p * 0.45) * k); ctx.stroke(); ctx.restore(); }, 34, 'o', { f: c.f }); if (t === 28) mark(c); },
      counter(c, e) { mark(c); G.BUFF.add('nextCrit', 100, 240); VX.spark({ x: c.x + c.f * 0.4 * c.hh, y: c.y, z: 0.6 * c.hh, n: 10, spd: 6, col: '220,235,255' }); kt(c, { m: 1.0, lv: 'mid' }); } }
  });
})();
} catch (e) { console.error('109_katana 原80打刀段', e); }
/* --- 原 81_hiden.js 打刀段 --- */
try {
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H, SC = G.SC, S = G.FN.depth; if (!MV2 || !VX) return;
  const TAU = 6.2832, rnd = G.FN.rnd;
  const tgt = (c, r) => MV2.near(c, r || 10) || null;
  const ptAhead = G.FN.ahead;
  const tp = (x, y) => { if (SC.walkable(x, y)) { H.x = x; H.y = y; } else { const p = SC.snap && SC.snap(x, y, 'walk', 120); if (p) { H.x = p[0]; H.y = p[1]; } } };
  function intro(c, col, T) { VX.dim(T || 60, 0.5); VX.glow({ x: c.x, y: c.y, z: 0.6, r: 1.0, col, life: 14 }); VX.ring({ x: c.x, y: c.y, r1: 1.4, life: 16, col }); G.SC.shake = 3; }
  const big = (c, o) => c.hit(Object.assign({ lv: 'hiden' }, o));
  const ghostAt = (x, y, face, life, alpha) => { const u = G.WPN.unit && G.WPN.unit(), fr = G.heroFrame && G.heroFrame(); if (u && fr) G.FX.push({ k: 'ghost', u: u.key, fr, x, y, face, s: S(y) * G.WPN.actK(H.act && H.act.name), t: 0, life: life || 16 }); };
  function clone(c, x, y, face, life, col) { ghostAt(x, y, face, life); VX.glow({ x, y, z: 0.6, r: 0.7, col, life: Math.min(life, 18) }); }
  const D = {};
  /* ---------------- 打刀 ---------------- */
  D.katana = [
    { id: 'k_tsubame', n: '燕返・真', seq: ['rising_disrupt', 'return_weave', 'downward_finish'], hint: '躍起挑空，往返兩斬，落月劈下', clip: 'tsubame_master', T: 54,
      run(c, t) { if (t === 1) { intro(c, '255,110,90', 54); c.a.mvx.e = tgt(c, 6); }
        const e = c.a.mvx.e; if (t === 6) { ghostAt(H.x, H.y, H.face, 14); if (e) tp(e.x - c.f * 0.6 * c.hh, e.y); VX.glow({ x: H.x, y: H.y, z: 0.6, r: 0.8, col: '255,120,100', life: 10 }); }
        if (t === 10) { VX.ribbon({ x: H.x, y: H.y, face: c.f, a0: -2.2, a1: 1.0, sq: 1, r: 1.7, w: 0.55, cy: 0.9, sw: 3, life: 20, col: '255,110,90', edge: '255,255,255', trail: 2.4, shat: 12, ew: 2 }); c.later(2, () => big(c, { shape: 'circle', x: H.x + c.f * 0.7 * c.hh, y: H.y, r: 1.2, m: 1.5, kind: 'cut', hang: -1.0 })); }
        if (t === 20) { VX.ribbon({ x: H.x, y: H.y, face: c.f, a0: 1.0, a1: -2.2, sq: 1, r: 1.7, w: 0.55, cy: 0.9, sw: 3, life: 20, col: '255,110,90', edge: '255,255,255', trail: 2.4, shat: 12, ew: 2 }); c.later(2, () => { const hs = big(c, { shape: 'circle', x: H.x + c.f * 0.7 * c.hh, y: H.y, r: 1.2, m: 1.5, kind: 'cut', hang: 1.0 });
            for (const q of hs) for (const a of [-0.8, 0.8]) VX.cut({ x: q.x, y: q.y, z: 0.55, ang: a, len: 1.6, w: 0.09, col: '255,255,255', glowC: '255,110,90', life: 30 }); VX.flash(2); }); } } },
    { id: 'k_issen', n: '一閃・朧', seq: ['step_cut', 'diagonal_lane', 'sheathed_retreat'], hint: '踏入，斜穿，幻步收刀', clip: 'issen_master', T: 60,
      run(c, t) { if (t === 1) { intro(c, '220,235,255', 60); c.a.mvx.x0 = c.x; VX.thrust({ x: c.x, y: c.y, face: c.f, len: 6, w: 0.03, cy: 0.5, ext: 2, life: 14, col: '230,240,255', edge: '255,255,255', lines: 0 }); }
        if (t >= 6 && t <= 12) { c.move(0.7, 0); ghostAt(H.x, H.y, H.face, 14); H.inv = 20; }
        if (t === 26) { VX.glow({ x: H.x + c.f * 0.15 * c.hh, y: H.y, z: 0.5, r: 0.25, col: '255,255,255', life: 8 }); VX.ring({ x: H.x + c.f * 0.15 * c.hh, y: H.y, z: 0.5, sq: 1, r0: 0.05, r1: 0.4, life: 10, col: '230,240,255', lw: 0.03 }); }
        if (t === 30) { const x0 = c.a.mvx.x0, x1 = H.x, y = H.y; for (let i = 0; i < 5; i++) c.later(i * 3, () => { const x = x0 + (x1 - x0) * (i + 0.5) / 5; VX.cut({ x, y, z: 0.5, ang: i % 2 ? 0.6 : -0.6, len: 1.3, w: 0.09, col: '255,255,255', glowC: '170,210,255', life: 20 }); VX.spark({ x, y, z: 0.5 * c.hh, n: 6, spd: 5, col: '230,240,255' }); big(c, { shape: 'circle', x, y, r: Math.abs(x1 - x0) / c.hh / 6 + 0.8, m: 0.6, kind: 'cut', lv: i === 4 ? 'hiden' : 'heavy' }); });
          c.later(16, () => { for (let i = 0; i < 16; i++) VX.shard({ x: x0 + (x1 - x0) * Math.random(), y, z: 1.2, n: 1, col: '245,245,250', life: 40 }); }); } } },
    { id: 'k_bunshin', n: '月下分身', seq: ['arc_step', 'turning_sweep', 'leaving_cut'], hint: '繞行，前後兩斬，離去', clip: 'special_return', T: 50,
      run(c, t) { if (t === 1) { intro(c, '170,200,255', 50); const e = tgt(c, 6); c.a.mvx.p = e ? [e.x, e.y] : ptAhead(c, 1.4); }
        const [px, py] = c.a.mvx.p || [c.x, c.y], k = c.hh, P = [[px - 1.3 * k, py], [px + 1.3 * k, py + 0.2 * k], [px, py - 0.5 * k]];
        if (t === 6) P.forEach(([x, y], i) => clone(c, x, y, x < px ? 1 : -1, 30, '170,200,255'));
        if (t === 14) { P.forEach(([x, y]) => VX.ribbon({ x, y, face: x < px ? 1 : -1, a0: -2.0, a1: 0.9, sq: 0.6, rot: -0.3, r: 1.3, w: 0.4, sw: 4, life: 18, col: '170,200,255', edge: '255,255,255', shat: 8 })); c.later(3, () => { big(c, { shape: 'circle', x: px, y: py, r: 1.2, m: 2.4, kind: 'cut' }); VX.ring({ x: px, y: py, r1: 1.8, life: 18, col: '200,220,255' }); VX.flash(1); }); } } },
    { id: 'k_raimyaku', n: '返脈・雷', seq: ['open_guard', 'blade_receive', 'downward_finish'], hint: '見切反擊，翻身踢斬，落月劈下', clip: 'iai_master', T: 46,
      run(c, t) { if (t === 1) intro(c, '190,210,255', 46); if (t > 1 && t < 14 && t % 3 === 0) VX.bolt({ x0: c.x + c.f * 0.2 * c.hh, y0: c.y - 0.6 * c.hh, x1: c.x + c.f * 1.0 * c.hh, y1: c.y - 1.1 * c.hh, life: 4, w: 2 });
        if (t === 16) { VX.ribbon({ x: c.x, y: c.y, face: c.f, a0: -2.1, a1: 0.95, sq: 1, r: 1.5, w: 0.5, cy: 0.7, sw: 4, life: 18, col: '190,210,255', edge: '255,255,255', shat: 10, ew: 1.8 });
          c.later(3, () => { for (let i = 0; i < 3; i++) { const x = c.x + c.f * (0.8 + i * 0.6) * c.hh, y = c.y + (i - 1) * 0.15 * c.hh; VX.bolt({ x0: x + rnd(-10, 10), y0: y - 5 * c.hh, x1: x, y1: y, life: 14, w: 3, br: 3 }); VX.custom((o, ctx) => { ctx.save(); ctx.fillStyle = 'rgba(30,25,35,' + 0.5 * (1 - o.t / o.life) + ')'; ctx.beginPath(); ctx.ellipse(x, y, 0.4 * c.hh, 0.14 * c.hh, 0, 0, TAU); ctx.fill(); ctx.restore(); }, 60, 'g'); }
            big(c, { shape: 'line', len: 2.4, w: 0.6, m: 3.0, kind: 'cut', col: '190,210,255' }); VX.flash(2); G.SC.shake = 7; }); } } },
    { id: 'k_chidori', n: '千鳥十字', seq: ['low_probe', 'rising_disrupt', 'downward_finish'], hint: '潛身，躍起，落月劈下', clip: 'tsubame_evolved', T: 56,
      run(c, t) { if (t === 1) intro(c, '200,225,255', 56); const [px, py] = ptAhead(c, 1.0);
        if (t === 6) { for (const a of [0.15, -0.15]) VX.cut({ x: px, y: py, z: 0.05, ang: a + (a > 0 ? 0.5 : -0.5), len: 1.6, w: 0.07, col: '255,255,255', glowC: '170,210,255', life: 50 }); big(c, { shape: 'circle', x: px, y: py, r: 1.0, m: 0.8, kind: 'cut', lv: 'heavy', launch: 60 }); }
        if (t === 12) VX.ribbon({ x: c.x, y: c.y, face: c.f, a0: 1.1, a1: -2.0, sq: 1, r: 1.3, w: 0.4, sw: 4, life: 14, col: '190,220,255', edge: '255,255,255' });
        if (t === 18 || t === 23 || t === 28) { VX.ribbon({ x: px, y: py, face: t === 23 ? -c.f : c.f, a0: -2.0, a1: 1.0, sq: 0.7, rot: (t - 23) * 0.06, r: 1.1, w: 0.35, cy: 1.1, sw: 3, life: 12, col: '190,220,255', edge: '255,255,255' }); big(c, { shape: 'circle', x: px, y: py, r: 1.0, m: 0.5, kind: 'cut', lv: 'heavy' }); }
        if (t === 36) { VX.ribbon({ x: px, y: py, face: c.f, a0: -2.0, a1: 0.9, sq: 1, r: 1.4, w: 0.5, cy: 1.0, sw: 3, life: 16, col: '255,255,255', edge: '255,255,255' }); c.later(3, () => { VX.ring({ x: px, y: py, r1: 1.8, life: 18, col: '210,230,255' }); VX.crack({ x: px, y: py, r: 1.2, n: 8, col: '190,215,255' }); big(c, { shape: 'circle', x: px, y: py, r: 1.2, m: 1.0, kind: 'cut' }); VX.flash(1); }); } } }
  ];
  MV2.hiden('katana', D.katana);
})();
} catch (e) { console.error('109_katana 原81打刀段', e); }
/* --- 原 83_skills.js 打刀段 --- */
try {
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H, HH = G.FN.hh, S = G.FN.depth; if (!MV2 || !VX) return;
  const TAU = 6.2832, rnd = G.FN.rnd, LV = G.FN.moveLv, BF = G.BUFF;
  const mark = G.FN.hitOnce;
  const K = { col: '190,220,255', edge: '255,255,255' }, YR = { col: '190,215,255', edge: '255,255,255', tip: '255,225,140' };
  const rib = (c, P, o) => c.slash(Object.assign({ r: 1.2, w: 0.3, sq: 0.45, sw: 4, life: 14, a0: -2.2, a1: 0.9, trail: 2.2, shat: 7, lv: 'mid' }, P, o));
  const thr = (c, o) => c.thrust(Object.assign({ len: 1.8, w: 0.22, cy: 0.55, ext: 3, life: 12, col: YR.col, edge: YR.edge, tip: YR.tip, lv: 'mid' }, o));
  const buffFx = (c, col) => { VX.glyph({ x: c.x, y: c.y, r: 0.9, life: 40, col }); VX.glow({ x: c.x, y: c.y, z: 0.6, r: 0.8, col, life: 14 }); for (let i = 0; i < 10; i++) VX.spark({ x: c.x + rnd(-0.5, 0.5) * c.hh, y: c.y, z: 2, n: 1, ang: 1.57, spread: 0.2, spd: rnd(2, 4), g: -0.02, life: 26, col }); };
  function wave(c, len) { const x0 = c.x, y0 = c.y, f = c.f; VX.custom((o, ctx) => { const s = S(y0), k = HH() * s, q = o.t / o.life, a = 1 - q; ctx.save(); ctx.translate(x0, y0 - 0.3 * k); ctx.scale(f, 1); ctx.globalCompositeOperation = 'lighter';
      for (let j = 0; j < 3; j++) { const L = len * k * (0.5 + 0.5 * q) * (1 - j * 0.15), h = (0.35 + 0.1 * j) * k * Math.sin(Math.min(1, q * 2) * 1.57); ctx.strokeStyle = 'rgba(' + (j ? '120,190,255' : '235,250,255') + ',' + a * (0.9 - j * 0.25) + ')'; ctx.lineWidth = (3 - j) * s;
        ctx.beginPath(); ctx.moveTo(0.2 * k, 0.1 * k); ctx.quadraticCurveTo(L * 0.6, -h * 1.4, L, -h * 0.3); ctx.quadraticCurveTo(L * 1.05, h * 0.2, L * 0.85, h * 0.15); ctx.stroke(); }
      ctx.restore(); }, 16, 'o'); for (let i = 0; i < 6; i++) VX.spark({ x: x0 + f * len * c.hh * rnd(0.5, 1), y: y0, z: 0.3 * c.hh, n: 1, ang: 1.3, spread: 0.6, spd: rnd(2, 4), col: '200,235,255', life: 18 }); }
  const U = {};
  /* ================= 打刀（鋼白淡藍） ================= */
  U.katana = {
    iai: { n: '居合斬', kind: 'skill', T: 40, run(c, t) { const lv = LV(c), m = c.a.mvx, D = lv >= 3 ? 4.5 : 3;
        if (t === 1) { m.x0 = c.x; VX.glow({ x: c.x + c.f * 0.15 * c.hh, y: c.y, z: 0.5, r: 0.22, col: '255,255,255', life: 8 }); VX.ring({ x: c.x + c.f * 0.15 * c.hh, y: c.y, z: 0.5, sq: 1, r0: 0.05, r1: 0.4, life: 10, col: '230,240,255', lw: 0.03 }); }
        if (t >= 5 && t < 11) { c.move(D / 6, 0); c.ghost(10); c.inv(8); }
        if (t === 11) { const L = Math.abs(c.x - m.x0) / c.hh + 0.4; VX.thrust({ x: m.x0, y: c.y, face: c.f, len: L, w: 0.05, cy: 0.5, ext: 1, life: 12, col: K.col, edge: K.edge, lines: 0 });
          c.later(3, () => { VX.cut({ x: m.x0 + c.f * L / 2 * c.hh, y: c.y, z: 0.5, ang: 0, len: L, w: 0.07, col: '255,255,255', glowC: '170,210,255', life: 16 }); c.hit({ shape: 'line', x: m.x0, y: c.y, len: L, w: 0.45, m: 2.0, lv: 'heavy', kind: 'cut', cutAng: 0 }); }); }
        if (lv >= 5 && t === 22) { const L = Math.abs(c.x - m.x0) / c.hh; VX.cut({ x: m.x0 + c.f * L / 2 * c.hh, y: c.y, z: 0.6, ang: 0.15, len: L, w: 0.05, col: '255,255,255', glowC: '170,210,255', life: 14 }); c.hit({ shape: 'line', x: c.x, face: -c.f, y: c.y, len: L, w: 0.45, m: 1.0, lv: 'mid', kind: 'cut' }); } } },
    issen: { n: '一閃', kind: 'skill', T: 52, run(c, t) { const lv = LV(c), m = c.a.mvx;
        if (t === 1) VX.custom((o, ctx) => { const s = S(H.y), k = HH() * s, q = o.t / o.life; ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 12; i++) { const a = i * 0.52 + o.t * 0.25, r = (1 - q) * k; ctx.fillStyle = 'rgba(200,225,255,' + (0.3 + 0.6 * q) + ')'; ctx.beginPath(); ctx.arc(H.x + Math.cos(a) * r, H.y - 0.5 * k + Math.sin(a) * r * 0.5, 1.8 * s, 0, TAU); ctx.fill(); } ctx.restore(); }, 18, 'o');
        if (t === 1) VX.dim(36, 0.35); if (t === 18) m.x0 = c.x;
        if (t >= 19 && t < 25) { c.move(0.67, 0); c.ghost(12); c.inv(10); }
        if (t === 27) { const L = Math.abs(c.x - m.x0) / c.hh; VX.thrust({ x: m.x0, y: c.y, face: c.f, len: L, w: 0.04, cy: 0.55, ext: 1, life: 10, col: K.col, edge: K.edge, lines: 0 });
          c.later(6, () => { VX.cut({ x: m.x0 + c.f * L / 2 * c.hh, y: c.y, z: 0.55, ang: -0.04, len: L + 0.6, w: 0.1, col: '255,255,255', glowC: '150,200,255', life: 22 }); VX.flash(1); c.hit({ shape: 'line', x: m.x0, y: c.y, len: L, w: 0.5, m: 2.4, lv: 'heavy', kind: 'cut', crit: lv >= 5, cutAng: 0 }); if (lv >= 3 && H.cd) for (const kk in H.cd) if (/^m:/.test(kk)) H.cd[kk] = 0; }); } } },
    tsubame: { n: '燕返', kind: 'skill', T: 40, run(c, t) { const lv = LV(c);
        if (t === 6) rib(c, K, { a0: -2.1, a1: 0.95, sq: 1, r: 1.25, w: 0.38, m: 1.1, cutAng: -1.2 });
        if (t === 12) rib(c, K, { a0: 1.0, a1: -2.1, sq: 1, r: 1.25, w: 0.38, m: 1.1, cutAng: 1.2 });
        if (lv >= 3 && t === 18) rib(c, K, { a0: -2.4, a1: 1.1, sq: 0.45, r: 1.3, w: 0.32, m: 1.1 });
        if (lv >= 5 && t === 22) { const x0 = c.x, f = c.f; const sk = []; VX.custom((o, ctx) => { const s = S(H.y), k = HH() * s, px = x0 + f * (0.6 + o.t * 0.28) * k, y = c.y - 0.6 * k; ctx.save(); ctx.translate(px, y); ctx.scale(f, 1); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(210,235,255,' + (1 - o.t / o.life) + ')';
            ctx.beginPath(); ctx.moveTo(14 * s, 0); ctx.quadraticCurveTo(-3 * s, -4 * s, -14 * s, -13 * s); ctx.quadraticCurveTo(-6 * s, -1 * s, -8 * s, 0); ctx.quadraticCurveTo(-6 * s, 1 * s, -14 * s, 13 * s); ctx.quadraticCurveTo(-3 * s, 4 * s, 14 * s, 0); ctx.fill(); ctx.restore(); }, 20, 'o',
            { step: (o, tt) => { const px = x0 + f * (0.6 + tt * 0.28) * c.hh; c.hit({ shape: 'circle', x: px, y: c.y, r: 0.6, m: 0.4, lv: 'light', kind: 'cut', skip: sk }).forEach(e => sk.push(e)); } }); } } },
    special_breath: { n: '一息截隙', kind: 'skill', T: 34, run(c, t) { const lv = LV(c); if (t === 2) { mark(c); buffFx(c, '200,225,255'); VX.custom((o, ctx) => { const s = S(H.y), k = HH() * s, a = Math.sin(o.t / o.life * 3.14); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(200,225,255,' + 0.5 * a + ')'; ctx.lineWidth = 2 * s; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(H.x, H.y - 0.55 * k, (0.5 + i * 0.15 + o.t * 0.01) * k, (0.9 + i * 0.1) * k, 0, 0, TAU); ctx.stroke(); } ctx.restore(); }, 32, 'o'); }
        if (t === 16) { const d = G.RPG.d(); d.qi = Math.min(100, d.qi + 30 * (lv >= 3 ? 1.5 : 1)); if (lv >= 5) BF.add('aspd', 15, 300); G.UI.toast('氣 +' + Math.round(30 * (lv >= 3 ? 1.5 : 1))); } } },
    special_home: { n: '半月歸鞘', kind: 'guard', cat: '架', T: 52, run(c, t) { const lv = LV(c); if (t === 1) VX.custom((o, ctx) => { const s = S(H.y), k = HH() * s, a = Math.min(1, o.t / 6) * (1 - o.t / o.life); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(210,230,255,' + 0.85 * a + ')'; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.arc(H.x + o.f * 0.1 * k, H.y - 0.6 * k, 0.75 * k, o.f > 0 ? -1.3 : Math.PI - 1.3 + 0 , o.f > 0 ? 1.3 : Math.PI + 1.3); ctx.stroke(); ctx.restore(); }, lv >= 3 ? 70 : 50, 'o', { f: c.f }); if (t === 40) mark(c); },
      counter(c, e) { mark(c); VX.spark({ x: c.x + c.f * 0.4 * c.hh, y: c.y, z: 0.6 * c.hh, n: 12, spd: 6, col: '220,235,255' }); rib(c, K, { a0: -2.6, a1: 1.3, r: 1.5, w: 0.5, sq: 0.6, m: 2.2, lv: 'heavy', crit: LV(c) >= 5, sw: 3, arc: 3 }); } },
    special_return: { n: '返脈斷風', kind: 'skill', T: 36, run(c, t) { const lv = LV(c), D = lv >= 3 ? 1.5 : 1.0; if (t === 5) { rib(c, K, { a0: -2.3, a1: 1.1, r: 1.3, w: 0.36, m: 1.4 }); c.a.mvx.p = [c.x, c.y]; } if (t > 8 && t <= 18) c.move(-0.11 * D, 0); if (t === 10) c.ghost(12);
        if (lv >= 5 && t === 30) { const [x, y] = c.a.mvx.p; VX.cut({ x: x + c.f * 0.8 * c.hh, y, z: 0.05, ang: 0.1, len: 1.6, w: 0.06, col: '255,255,255', glowC: '170,210,255', life: 30 }); c.hit({ shape: 'circle', x: x + c.f * 0.8 * c.hh, y, r: 1.0, m: 0.7, lv: 'mid', kind: 'cut' }); } } },
    special_tide: { n: '翻潮織刃', kind: 'skill', T: 46, run(c, t) { const lv = LV(c); [8, 18, 28].forEach((f, i) => { if (t > f - 6 && t <= f) c.move(0.07, 0);
          if (t === f) { thr(c, { len: 1.3 + i * 0.15, w: 0.2, col: '150,210,255', edge: '235,250,255', tip: '255,255,255', m: 0.8, kb: lv >= 3 ? 1.2 : 0.5, lv: i === 2 ? 'heavy' : 'mid' }); wave(c, 1.2 + i * 0.2);
            if (lv >= 5 && i < 2) for (const e of G.E.filter(q => q.st !== 'dead' && Math.hypot(q.x - c.x, (q.y - c.y) * 1.6) < 2.2 * c.hh)) if (!e.bb && !e.boss) e.x += (c.x + c.f * 0.9 * c.hh - e.x) * 0.3; } }); } }
  };
  for (const w in U) MV2.U[w] = Object.assign(MV2.U[w] || {}, U[w]);
})();
} catch (e) { console.error('109_katana 原83打刀段', e); }
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H, SC = G.SC, A = G.ANIM, HH = G.FN.hh, S = G.FN.depth, TK = 1000 / 60, rnd = G.FN.rnd;
  if (!MV2 || !VX) return;
  /* 動作圖出手幀 → 本招第幾格 */
  const ST = (c, i) => { const a = c.a, r = a.r, ev = r && r.c && r.c.ev; if (!ev || !ev.length) return Math.max(2, Math.round(a.T * 0.45));
    const e = ev[Math.min(i || 0, ev.length - 1)], dur = (r.c && r.c.dur) || Math.max(6, Math.round(A.dur(r) / TK)); return Math.max(2, Math.min(a.T - 3, Math.round(e.at / dur * a.T))); };
  const stop = G.FN.hitstop;
  const ok = (x, y) => SC.walkable(x, y);
  /* ---------- 殘月主題特效 ---------- */
  /* r3.73.0：特效改由 111_katana_fx（G.KF）繪製——實心漸細刀光、柔光貼圖、局部光；不再有描邊線與地面圈 */
  const BL = { deep: '40,95,230', mid: '95,155,255', lite: '170,205,255', core: '235,244,255' }, KF = () => G.KF;
  /* 舊介面保留（110 共用）：arcBlade＝定點刀光，w 為刃厚；life 依舊格數換成掃過時間 */
  function arcBlade(x, y, z, f, r, a0, a1, life, w, rot) { KF().smear({ x, y, cy: z, f, r, sq: 1, rot: rot || 0, a0, a1, w: Math.max(0.2, (w || 0.16) * 1.7), dur: Math.max(3, Math.round((life || 16) * 0.28)), life: life || 16, tier: 1, motes: 6 }); }
  function crescent(x, y, z, f, r, ang, life) { KF().motes(x, y, z, 3 + Math.round(r * 2), { sp: 0.9, life: (life || 14) + 10, rx: 0.2, rz: 0.2 }); }   // 刀光已由 sl 畫出，這裡只補碎光（避免兩道弧疊在一起）
  function dust(x, y, z, n, sp, life) { KF().motes(x, y, z, n, { sp: sp || 1, life: life || 30 }); }
  /* 刀痕：地上一排依序閃過的小光點（不是線） */
  function scar(x, y, z, ang, len) { const n = Math.max(3, Math.round(len * 3)); for (let i = 0; i < n; i++) { const u = i / (n - 1) - 0.5; KF().motes(x + Math.cos(ang) * u * len * HH() * S(y), y + Math.sin(ang) * u * len * HH() * S(y), Math.max(0.05, z * 0.3), 1, { sp: 0.3, up: 0.25, life: 26, stag: i * 1.2 }); } }
  function stance(life) { KF().aura(life); }
  const tag = (e, t, col) => G.NUMS.push({ x: e.x, y: e.y - HH() * S(e.y) * 1.25, v: t, t: 0, col });
  /* 刀幕（立即判定）＋主題 */
  /* r3.738.0：打刀交接元件（打刀刀光完整交接）——招式刀光改用交接圖（o.kt＝元件編號），由 304 照交接表擺放、上色；首次命中的追擊元件 o.kfh＝[[格, 編號, 掛在敵人身上, 反向]] */
  const KTON = () => G.KTSLASH !== false && G.WPN.curId() === 'katana' && !!(G.SLASHFX && G.SLASHFX.ktSpr && G.SLASHFX.hasIm && G.SLASHFX.hasIm('kt_M01'));
  const kts = (id, x, y, f, o) => G.SLASHFX.ktSpr(id, x, y, f, o), ktE = (id, e, f) => { if (e && e.st !== 'dead') kts(id, 0, 0, f, { at: [e.x, e.y - HH() * S(e.y) * 0.55] }); };
  const ktFH = (c, hs, L) => { if (!L || !hs || !hs.length || !KTON()) return; const e = hs[0], f = c.f; for (const [dt, id, onE, rev] of L) { const go = () => { if (!KTON()) return; if (onE) ktE(id, e, f); else kts(id, H.x, H.y, rev ? -f : f); }; if (dt <= 0) go(); else c.later(dt, go); } };
  const sl = (c, o) => { const O = Object.assign({ r: 1.25, w: 0.32, sq: 0.5, sw: 4, life: 13, a0: -2.2, a1: 0.9, trail: 2.3, hf: 0, lv: 'mid' }, o), tier = Math.min(2, (c.a.mvx && c.a.mvx.lv ? 1 : 0) + (O.lv === 'heavy' ? 1 : 0));   // 技／特技＋1、重擊＋1
    if (O.kt && KTON()) kts(O.kt, H.x, H.y, O.ktf || c.f); else KF().smear({ x: H.x, y: H.y, cy: 0.55, f: c.f, r: O.r, sq: O.sq, rot: O.rot || 0, a0: O.a0, a1: O.a1, w: O.w * (1.15 + tier * 0.12), dur: Math.max(3, O.sw), life: O.life + 4, trail: O.trail, tier, lit: 1 });
    c.slash(Object.assign({}, O, { life: 0, shat: 0, m: 0 }));   // 判定另外算（要拿到命中名單給追擊元件）
    const hs = O.m ? (c.hit({ shape: O.shape || 'sector', r: O.hr || (O.r || 1.2) + 0.2, arc: O.arc || 2.2, ang: O.hang0 || 0, m: O.m, lv: O.lv, kind: O.kind || 'cut', kb: O.kb, stun: O.stun, launch: O.launch, def: O.def, ign: O.ign, crit: O.crit, col: O.hcol, len: O.len, w: O.lw, slow: O.slow, hang: O.cutAng }) || []) : [];
    ktFH(c, hs, O.kfh); return hs; };
  const slH = (c, o) => { sl(c, Object.assign({}, o, { m: 0 })); return c.hit({ shape: o.shape || 'sector', r: o.hr || (o.r || 1.2) + 0.2, arc: o.arc || 2.2, m: o.m, lv: o.lv || 'mid', kind: 'cut', stun: o.stun, crit: o.crit }) || []; };   // 刀幕＋判定，回傳命中
  const fx = (c, dx, r, ang, tier) => { const x = c.x + c.f * dx * c.hh; if (KTON()) { dust(x, c.y, 0.55, tier > 1 ? 10 : 5, tier > 1 ? 1.4 : 0.9); return; } crescent(x, c.y, 0.55, c.f, r, ang, tier > 1 ? 22 : 15, tier > 1 ? 0.5 : 0.25); dust(x, c.y, 0.55, tier > 1 ? 10 : 5, tier > 1 ? 1.4 : 0.9); };
  const fin = (c, o) => (c.fin ? Object.assign(o, { crit: true, def: Math.max(o.def || 0, 15) }) : o);   // 起→連→收：收招必暴＋破防
  const near = (c, R) => { let b = null, bd = 1e9; for (const e of G.E) { if (e.st === 'dead' || e.delay > 0) continue; const dx = (e.x - c.x) * c.f, d = Math.hypot(e.x - c.x, (e.y - c.y) * 1.5); if (dx > -0.3 * c.hh && d < R * c.hh && d < bd) { bd = d; b = e; } } return b; };
  function pass(c, x1, y1) { const s = 8; for (let i = 1; i <= s; i++) { const x = H.x + (x1 - H.x) / (s - i + 1), y = H.y + (y1 - H.y) / (s - i + 1); if (ok(x, y)) { H.x = x; H.y = y; } else break; } }   // 穿越（不受敵人阻擋）
  /* 架：期間被打→counter；沒被打→收架補斬 */
  const guardRun = (o) => function (c, t) { if (t === 1) stance(c.a.T - 6); if (t === c.a.T - 6 && !c.a.mvx.ctr) { sl(c, { a0: -2.0, a1: 0.8, r: 1.15, m: 1.0, kt: 'M02' }); fx(c, 0.6, 0.9, 0, 1); } };
  const D = {
    step_cut: { n: '踏步引刃', cat: '起', cd: 24, T: 26, d: '踏步突進斬，拉近距離', run(c, t) { const s = ST(c); if (t >= 1 && t < s) { c.move(1.2 / (s - 1), 0); if (t % 2) c.ghost(10); }
        if (t === s) { sl(c, { a0: -2.0, a1: 0.8, sq: 0.7, rot: -0.35, m: 1.7, kb: 1.0 }); fx(c, 0.7, 1.0, -0.35, 1); } } },
    diagonal_lane: { n: '斜線截路', cat: '起', cd: 30, T: 30, d: '斜向穿過敵人到另一側，路徑上全部斬中（推搖桿上下決定方向）', run(c, t) { const s = ST(c), m = c.a.mvx;
        if (t === 1) { m.p0 = [c.x, c.y]; m.dy = (G.IN.my || 0) > 0.2 ? 1 : (G.IN.my || 0) < -0.2 ? -1 : (c.y > (SC.y0 + SC.y1) / 2 ? -1 : 1); m.sk = []; }
        if (t >= 2 && t <= s) { const k = c.hh; pass(c, H.x + c.f * 2.2 * k / (s - 1), H.y + m.dy * 0.45 * k / (s - 1)); c.ghost(8); for (const e of G.E) if (e.st !== 'dead' && e.delay <= 0 && !m.sk.includes(e) && Math.hypot(e.x - H.x, (e.y - H.y) * 1.5) < 0.85 * k) m.sk.push(e); }
        if (t === s) { for (const e of m.sk) if (e.st !== 'dead') { G.hitN(c.a, () => G.damageOni(e, 1.8 * c.mul, false)); VX.impact && VX.impact(e, 'mid', 'cut'); c.a.mvx.hit = 1; } if (m.sk.length) MV2.onHit && MV2.onHit(c.a); const [x0, y0] = m.p0, L = Math.hypot(H.x - x0, (H.y - y0)), an = Math.atan2(H.y - y0, H.x - x0); scar((x0 + H.x) / 2, (y0 + H.y) / 2, 0.5, an, L / c.hh, 30); dust(H.x, H.y, 0.5, 6, 1); } } },
    low_probe: { n: '潛身斬', cat: '起', cd: 24, T: 28, d: '壓低身子從敵人腳邊滑過，沿路斬腿，緩速 40%；招式 Lv3 滑得更遠、Lv5 斬中的敵人暈眩 1 秒', run() { } },
    rising_disrupt: { n: '昇月斬', cat: '連', cd: 30, T: 33, d: '貼近後旋身上挑，跟敵人一起躍上半空（接「落月斬」可把空中的敵人砸回地面）；招式 Lv3 挑得更高、Lv5 空中追加一斬', run() { } },
    turning_sweep: { n: '旋步分月', cat: '連', cd: 30, T: 30, d: '踏步斬前方，再踏一步轉身斬身後；招式 Lv3 範圍 +30%、Lv5 回頭多斬一刀', run() { } },
    arc_step: { n: '弧步', cat: '連', cd: 30, T: 30, d: '弧線繞到敵人背後再斬，背擊傷害 ×1.3', run(c, t) { const s = ST(c), m = c.a.mvx;
        if (t === 1) { const e = near(c, 2.8); m.e = e; m.p0 = [c.x, c.y]; m.p1 = e ? [e.x + c.f * 0.75 * c.hh, e.y] : [c.x + c.f * 1.5 * c.hh, c.y]; m.side = (G.IN.my || 0) > 0 ? 1 : -1; }
        if (t >= 1 && t < s) { const u = t / (s - 1), [x0, y0] = m.p0, [x1, y1] = m.p1, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u + m.side * Math.sin(u * Math.PI) * 0.55 * c.hh; if (ok(x, y)) { H.x = x; H.y = y; } if (t % 2) c.ghost(10); }
        if (t === s) { if (m.e) { H.face = -c.a.face0; c.a.face0 = H.face; } sl(c, { a0: -1.8, a1: 1.0, sq: 0.55, r: 1.2, m: m.e ? 2.5 : 1.9, crit: !!m.e, kt: 'M06', kfh: [[2, 'F02', 1]] }); fx(c, 0.6, 1.0, 0.2, 1); if (m.e) tag(m.e, '背擊', '#ffd76a'); } } },
    return_weave: { n: '交錯返織', cat: '連', cd: 30, T: 31, d: '斬著穿過敵人，回身再斬著穿回來，第二斬破防 15%；招式 Lv3 破防提高到 30%、Lv5 追加第三斬並擊退', run() { } },
    downward_finish: { n: '落月斬', cat: '收', cd: 48, T: 38, d: '躍過敵人頭頂，轉身劈落，打中暈眩；空中的敵人必定會心並被砸回地面；招式 Lv3 落地震波打四周、Lv5 震波把敵人震飛', run() { } },
    leaving_cut: { n: '離刃', cat: '收', cd: 48, T: 38, d: '斬完立刻後退，0.4 秒後原地月牙爆裂', run(c, t) { const s = ST(c), m = c.a.mvx;
        if (t === s) { sl(c, fin(c, { a0: -2.5, a1: 1.2, r: 1.35, w: 0.36, m: 1.2, sw: 5, arc: 2.8, kt: 'M06', kfh: [[7, 'F04', 1], [13, 'F05', 1]] })); m.p = [c.x + c.f * 0.85 * c.hh, c.y]; crescent(m.p[0], c.y, 0.55, c.f, 0.6, 0, 26, 0); }
        if (t > s && t <= s + 9) c.move(-0.12, 0); if (t === s + 2) c.ghost(12);
        if (t === Math.min(s + 24, c.a.T - 2)) { const [x, y] = m.p; if (KTON()) kts('M08', 0, 0, c.f, { at: [x, y - 0.56 * HH() * S(y)] }); crescent(x, y, 0.5, c.f, 1.4, 0, 20, 0);   /* r3.521.0：s+24 常超過招式總長 → 月牙爆裂沒觸發；改成最晚在收招前 2 格爆 */ crescent(x, y, 0.5, -c.f, 1.4, 0, 20, 0); dust(x, y, 0.5, 14, 1.6); KF().puff(x, y, 1); KF().light(x, y, 1.2, 16, 0.5, 0.5);
          c.hit(fin(c, { shape: 'circle', x, y, r: 1.0, m: 2.0, lv: 'heavy', kind: 'cut' })); stop(4); } } },
    sheathed_retreat: { n: '幻步三閃', cat: '收', cd: 48, T: 38, d: '左、右、正面各閃一次，各斬一刀；下一擊必暴；招式 Lv3 閃身時無敵、Lv5 最後放出一道斬風波', run() { } },
    blade_receive: { n: '踢月翻斬', cat: '收', cd: 48, T: 40, d: '踹開敵人，借力往後空翻，落地揮出斬風波追過去；招式 Lv3 發動時減傷 +15%（30 秒）、Lv5 斬風波變兩道', run() { } },
    /* r3.174.0：原「開架」跟「交鋒返脈」幾乎一樣 → 改成「見切」：前 0.25 秒內被打＝繞到背後必暴一刀＋擊暈；之後才被打＝一般格擋反擊 */
    open_guard: { n: '見切', cat: '架', cd: 36, T: 36, d: '看穿出手：架起後 0.25 秒內被打→瞬間繞到敵人背後，必暴一刀並擊暈 1 秒；太晚才被打→一般反擊；沒被打→收架補斬', run: guardRun({ col: '190,215,255' }),
      counter(c, e) { c.a.mvx.ctr = 1; const perfect = H.t <= 15;
        if (perfect && e && e.st !== 'dead') { c.ghost(14); const bx = e.x + (e.x > H.x ? 1 : -1) * 0.7 * c.hh; if (ok(bx, e.y)) { H.x = bx; H.y = e.y; } H.face = e.x > H.x ? 1 : -1; c.a.face0 = H.face; H.inv = Math.max(H.inv || 0, 20);
          if (KTON()) kts('F08', H.x, H.y, H.face); sl(c, { a0: -2.4, a1: 1.1, r: 1.45, w: 0.46, m: 4.0, lv: 'heavy', crit: true, stun: 60, sw: 3, kt: 'A05' }); fx(c, 0.6, 1.4, 0, 2); KF().glint(H.x, H.y, 0.6, 0.6, 14); tag(e, '見切', '#ffd76a'); G.BUFF.add('nextCrit', 100, 300); SC.shake = Math.max(SC.shake || 0, 5); stop(14); }
        else { if (KTON()) kts('F08', H.x, H.y, c.f); sl(c, { a0: -2.0, a1: 0.9, r: 1.25, m: 1.6, kt: 'M02' }); fx(c, 0.6, 1.0, 0, 1); tag(e, '格擋', '#bfe0ff'); stop(8); } } }
  };
  /* 普攻（r3.74.0）：動作、出手時間、倍率照原本（動作圖事件），只把白色素材刀光換成殘月藍實心刀光＋藍色命中（原本走 03 的素材特效） */
  const NAT = (c, j) => { const e = c.a.ev0 && c.a.ev0[j || 0]; return e ? e.at : 8; }, NDM = (c, j) => { const e = c.a.ev0 && c.a.ev0[j || 0]; return e ? (e.m || 1) : 1; };
  const nsl = (c, o) => c.slash(Object.assign({ hf: 1, sw: 3, life: 12, trail: 2.2, r: 1.2, w: 0.28, sq: 0.55, lv: 'mid', arc: 2.2, hr: 1.35 }, o));
  const NK = [
    { run(c, t) { const f = NAT(c); if (t === f - 2) nsl(c, { a0: -2.2, a1: 0.9, rot: -0.2, m: NDM(c), cutAng: -0.8 }); } },
    { run(c, t) { const f = NAT(c); if (t === f - 2) nsl(c, { a0: 1.1, a1: -2.0, rot: 0.25, sq: 0.5, m: NDM(c), cutAng: 0.8 }); } },
    { run(c, t) { const f = NAT(c); if (t === f - 2) nsl(c, { a0: -2.3, a1: 1.0, sq: 0.75, r: 1.35, w: 0.34, m: NDM(c), lv: 'heavy', kb: 0.6 }); if (t > f - 4 && t < f) c.move(0.03, 0); } },
    /* r3.171.0：第 4 段（迴旋收尾）原本沒改到，還在用舊的白色月牙 → 補上殘月藍大橫斬（有第二下判定就再反手一斬） */
    { run(c, t) { const f = NAT(c), f2 = c.a.ev0 && c.a.ev0[1] ? NAT(c, 1) : -1;
        if (t === f - 2) nsl(c, { a0: -2.5, a1: 1.2, sq: 0.4, r: 1.5, w: 0.4, sw: 4, life: 15, m: NDM(c), lv: 'heavy', kb: 0.5, arc: 2.6, hr: 1.6 });
        if (f2 > 0 && t === f2 - 2) nsl(c, { a0: 1.3, a1: -2.4, sq: 0.45, rot: 0.1, r: 1.55, w: 0.42, sw: 4, life: 15, m: NDM(c, 1), lv: 'heavy', kb: 0.5, arc: 2.6, hr: 1.6 }); } }];
  const regN = () => { if (MV2.N && MV2.N.katana !== NK) MV2.N.katana = NK; };
  function regMv() { MV2.reg('katana', D); const w = G.WPN.BY.katana; if (w) for (const m of w.mv) if (D[m.id]) { m.d = D[m.id].d; if (m.id === 'open_guard') m.n = '見切'; } }
  G.KT = { arcBlade, dust, BL, ST, stop, tag, stance, on: KTON, kts, ktE, ktFH };
  G.KTOWN = a => !!(a && (a._kt ? (a._kt === 2 ? G.KTSLASH !== false : KTON()) : a._ndk && G.KTSLASH !== false));   /* r3.739.0：野太刀這個動作已出過交接外形刀光（304 ndShape 標 a._ndk）→ 同樣不放白色斬擊圖；大車輪／鬼斬車／天斷保留原本 */   /* r3.738.0：這個動作的刀光由交接元件接管（03／207 不放動作圖附帶的白色斬擊圖、命中改屬性命中） */   // 110_katana_hiden 共用
  /* ---------- 技・特技 ---------- */
  const LV = G.FN.moveLv, U = {
    iai: { n: '居合斬', kind: 'skill', T: 40, run(c, t) { const lv = LV(c), s = ST(c), R = lv >= 3 ? 2.2 : 1.8, RV = lv >= 3 ? 1.5 : 1.3;   // R＝判定、RV＝刀光大小
        if (t === 1) KF().charge(c.x + c.f * 0.12 * c.hh, c.y, 0.45, Math.max(4, s - 1), 10);
        if (t === s) { c.slash({ life: 0, shat: 0, a0: -0.55, a1: 0.45, sq: 0.35, r: RV, w: 0.2, sw: 2, hf: 0, shape: 'sector', hr: R, arc: 2.0, m: 2.4, lv: 'heavy', crit: Math.random() < 0.3 + (lv >= 5 ? 0.3 : 0) });
          KF().smear({ x: c.x, y: c.y, cy: 0.5, f: c.f, r: RV, sq: 0.32, rot: -0.08, a0: -1.7, a1: 1.15, w: 0.42, dur: 3, life: 18, tier: 2, trail: 2.4 }); KF().glint(c.x + c.f * 0.15 * c.hh, c.y, 0.5, 0.4, 10);   // 居合：原地水平一閃（壓扁的橫向月牙），拔刀點一閃 dust(c.x + c.f * RV * 0.7 * c.hh, c.y, 0.5, 14, 1.4); SC.shake = Math.max(SC.shake || 0, 4); stop(6);
          if (lv >= 5) c.later(20, () => { KF().smear({ x: H.x, y: c.y, cy: 0.5, f: c.f, r: RV, sq: 0.32, rot: 0.08, a0: 1.15, a1: -1.7, w: 0.36, dur: 3, life: 16, tier: 1 }); c.hit({ shape: 'sector', r: R, arc: 2.0, m: 1.0, lv: 'mid', kind: 'cut' }); }); }
        if (t === c.a.T - 5) KF().glint(c.x + c.f * 0.12 * c.hh, c.y, 0.45, 0.28, 10); } },
    issen: { n: '一閃', kind: 'skill', T: 52, run(c, t) { const lv = LV(c), s = ST(c), m = c.a.mvx;
        if (t === 1) { VX.dim && VX.dim(40, 0.45); KF().charge(c.x + c.f * 0.12 * c.hh, c.y, 0.5, Math.max(6, s - 6), 16); KF().mist(c.x + c.f * 1.2 * c.hh, c.y, 1.4, 50, 0.9); }
        if (t === s - 5) { m.p0 = [c.x, c.y]; m.sk = []; }
        if (t > s - 5 && t <= s) { pass(c, H.x + c.f * 3.2 * c.hh / 5, H.y); c.ghost(12); c.inv(12); for (const e of G.E) if (e.st !== 'dead' && !m.sk.includes(e) && Math.abs(e.x - H.x) < 0.5 * c.hh && Math.abs(e.y - H.y) < 0.45 * c.hh) m.sk.push(e); }
        if (t === s + 1) { const [x0, y0] = m.p0, L = Math.abs(H.x - x0) / c.hh; scar((x0 + H.x) / 2, y0, 0.5, 0, L, 40); }
        if (t === s + 18) { const [x0, y0] = m.p0; KF().light((x0 + H.x) / 2, y0, Math.abs(H.x - x0) / c.hh * 0.6 + 0.8, 24, 0.6, 0.5); stop(10); SC.shake = Math.max(SC.shake || 0, 6);
          for (const e of m.sk) { if (e.st === 'dead') continue; G.hitN(c.a, () => G.damageOni(e, 2.6 * c.mul, true, lv >= 5)); VX.impact && VX.impact(e, 'heavy', 'cut'); crescent(e.x, e.y, 0.6, c.f, 0.9, rnd(-0.5, 0.5), 18); dust(e.x, e.y, 0.6, 8, 1.4); c.a.mvx.hit = 1; }
          if (m.sk.length) MV2.onHit && MV2.onHit(c.a); if (lv >= 3 && H.cd) for (const kk in H.cd) if (/^m:/.test(kk)) H.cd[kk] = 0; } } },
    tsubame: { n: '燕返', kind: 'skill', T: 40, run(c, t) { const lv = LV(c), s = ST(c);
        if (t === s) { sl(c, { a0: 1.2, a1: -1.4, sq: 1, r: 1.15, w: 0.38, m: 1.1, launch: 30, cutAng: -1.2 }); }
        if (t === s + 6) { sl(c, { a0: -2.1, a1: 0.95, sq: 1, r: 1.25, w: 0.38, m: 1.2, stun: 40, kb: 0.4, cutAng: 1.2 }); crescent(c.x + c.f * 0.6 * c.hh, c.y, 0.5, c.f, 1.0, 1.2, 16); dust(c.x + c.f * 0.6 * c.hh, c.y, 0.4, 8, 1.2); stop(4); }
        if (lv >= 3 && t === s + 12) sl(c, { a0: -2.4, a1: 1.1, sq: 0.45, r: 1.3, w: 0.32, m: 1.1 });
        if (lv >= 5 && t === s + 14) { const x0 = c.x, f = c.f, sk = []; VX.custom((o, ctx) => { const s2 = S(H.y), k = HH() * s2, px = x0 + f * (0.6 + o.t * 0.28) * k, y = c.y - 0.6 * k; ctx.save(); ctx.translate(px, y); ctx.scale(f, 1);  ctx.fillStyle = 'rgba(70,130,255,' + 0.9 * (1 - o.t / o.life) + ')';
            ctx.beginPath(); ctx.moveTo(14 * s2, 0); ctx.quadraticCurveTo(-3 * s2, -4 * s2, -14 * s2, -13 * s2); ctx.quadraticCurveTo(-6 * s2, -1 * s2, -8 * s2, 0); ctx.quadraticCurveTo(-6 * s2, 1 * s2, -14 * s2, 13 * s2); ctx.quadraticCurveTo(-3 * s2, 4 * s2, 14 * s2, 0); ctx.fill(); ctx.restore(); }, 20, 'o',
            { step: (o, tt) => { const px = x0 + f * (0.6 + tt * 0.28) * c.hh; c.hit({ shape: 'circle', x: px, y: c.y, r: 0.6, m: 0.4, lv: 'light', kind: 'cut', skip: sk }).forEach(e => sk.push(e)); } }); } } },
    special_breath: { n: '一息截隙', kind: 'skill', T: 34, run(c, t) { const lv = LV(c), s = ST(c);
        if (t === s) { const busy = G.E.filter(e => e.st === 'atk' && !e.atkHit), hs = slH(c, { a0: -0.6, a1: 0.5, sq: 0.35, r: 1.4, w: 0.22, sw: 2, m: 1.0, stun: 40 }), cut = hs.some(e => busy.includes(e));
          const d = G.RPG.d(), q = cut ? 30 : 15; d.qi = Math.min(100, (d.qi || 0) + q * (lv >= 3 ? 1.5 : 1)); scar(c.x + c.f * 0.8 * c.hh, c.y, 0.5, 0, 1.4, 20);
          if (cut) { for (const e of hs) if (busy.includes(e)) { G.hitN(c.a, () => G.damageOni(e, 0.6 * c.mul, true, true)); tag(e, '截', '#ffd76a'); KF().use('holy', () => { KF().burst(e.x, e.y, 0.55 * (e.ratio || 1), 2.4); KF().glint(e.x, e.y, 0.6 * (e.ratio || 1), 0.7, 16); }); } stop(14); SC.shake = Math.max(SC.shake || 0, 4); G.UI.toast('截隙成功　氣大量回復'); dust(c.x + c.f * 0.8 * c.hh, c.y, 0.5, 10, 1.2); }   /* r3.174.0：打斷成功的回饋加強（金色星光、較長定格、提示） */
          G.NUMS.push({ x: H.x, y: H.y - HH() * S(H.y) - 10, v: '氣 +' + Math.round(q * (lv >= 3 ? 1.5 : 1)), t: 0, col: '#ffc0d6' }); if (lv >= 5) G.BUFF.add('aspd', 15, 300); } } },
    special_home: { n: '半月歸鞘', kind: 'guard', cat: '架', T: 52, run(c, t) { if (t === 1) stance(c.a.T - 6);
        if (t === c.a.T - 6 && !c.a.mvx.ctr) { sl(c, { a0: -0.5, a1: 0.4, sq: 0.3, r: 1.8, w: 0.2, sw: 2, m: 0.8 }); scar(c.x + c.f * 1.0 * c.hh, c.y, 0.5, 0, 1.6, 22); } },
      counter(c, e) { c.a.mvx.ctr = 1; sl(c, { a0: Math.PI, a1: -Math.PI * 1.02, shape: 'circle', hr: 1.6, sw: 6, life: 16, trail: 4, r: 1.5, w: 0.5, m: 2.2, lv: 'heavy', crit: LV(c) >= 5 });
        crescent(c.x + c.f * 0.6 * c.hh, c.y, 0.5, c.f, 1.4, 0, 22); crescent(c.x - c.f * 0.6 * c.hh, c.y, 0.5, -c.f, 1.4, 0, 22); dust(c.x, c.y, 0.5, 14, 1.6); tag(e, '返', '#bfe0ff'); stop(10); } },
    special_return: { n: '返脈斷風', kind: 'skill', T: 36, run(c, t) { const lv = LV(c), s = ST(c);
        if (t === s) { sl(c, { a0: -2.3, a1: 1.1, r: 1.3, w: 0.36, m: 1.0 }); crescent(c.x + c.f * 0.6 * c.hh, c.y, 0.55, c.f, 1.0, 0, 14); }
        if (t > s && t <= s + 8) c.move(-0.11 * (lv >= 3 ? 1.4 : 1), 0); if (t === s + 2) c.ghost(12);
        if (t === s + 9) { const x0 = c.x + c.f * 0.6 * c.hh, y = c.y, f = c.f, sk = [], R = 4 + (lv >= 5 ? 2 : 0);   // 斷風：飛行月牙
          VX.custom((o, ctx) => { const s2 = S(y), k = HH() * s2, px = x0 + f * o.t * 0.22 * k, a = Math.min(1, (o.life - o.t) / 6) * Math.min(1, (o.t + 1) / 3); KF().moonShape(ctx, px, y - 0.55 * k, 0.6 * k * (0.7 + 0.3 * Math.min(1, o.t / 4)), f, a, k); }, Math.round(R / 0.22), 'o',
            { step: (o, tt) => { const px = x0 + f * tt * 0.22 * c.hh; if (tt % 3 === 0) dust(px, y, 0.55, 2, 0.6, 18); c.hit({ shape: 'circle', x: px, y, r: 0.6, m: 1.2, lv: 'mid', kind: 'cut', skip: sk }).forEach(e => sk.push(e)); } }); } } },
    special_tide: { n: '翻潮織刃', kind: 'skill', T: 46, run(c, t) { const lv = LV(c), s = ST(c), F = [s, Math.min(c.a.T - 12, s + 9), Math.min(c.a.T - 4, s + 18)];
        F.forEach((f, i) => { if (t > f - 5 && t <= f) c.move(0.09, 0);
          if (t === f) { sl(c, { a0: i % 2 ? 2.0 : -2.0, a1: i % 2 ? -0.9 : 0.9, sq: 0.7, r: 1.2 + i * 0.12, w: 0.34, m: 0.8, lv: i === 2 ? 'heavy' : 'mid', kb: i === 2 ? 0 : 0.3 }); crescent(c.x + c.f * 0.65 * c.hh, c.y, 0.55, c.f, 0.9 + i * 0.15, i % 2 ? 0.4 : -0.4, 14);
            if (i === 2) { const px = c.x + c.f * 1.0 * c.hh; for (const e of G.E) if (e.st !== 'dead' && !e.boss && Math.hypot(e.x - c.x, (e.y - c.y) * 1.6) < 2.4 * c.hh) { e.x += (px - e.x) * 0.45; e.y += (c.y - e.y) * 0.45; } KF().puff(px, c.y, 1); dust(px, c.y, 0.4, 10, 1.2); stop(4); } } }); } }
  };
  function regU() { MV2.U.katana = Object.assign(MV2.U.katana || {}, U);
    const w = G.WPN.BY.katana; for (const s of w.sk) { const N = { iai: '原地瞬間拔刀，前方巨型月牙斬（會心率 +30%）', issen: '蓄力後穿過敵人，0.3 秒後路徑上的敵人一起爆開', tsubame: '上挑把敵人挑起，再返刀下斬', special_breath: '快斬打斷：敵人出手中命中→必暴＋氣 30，否則氣 15', special_home: '收刀架勢：被打→迴旋拔刀反擊；沒被打→收架居合', special_return: '後撤斬，並放出往前飛的月牙', special_tide: '三段推進斬，最後把周圍敵人聚攏' }[s.id]; if (N) s.d = N; } }
  /* 其他模組（80／83）在開機前後才註冊打刀 → 開機完成後再覆蓋一次 */
  /* 92_lab 換武器時會把招式還原成它記下的舊版 → 每格檢查，被換掉就放回新版（只比對參照，不重建） */
  const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0.apply(this, arguments); const MD = MV2.D.katana, MU = MV2.U.katana; if (MD) for (const k in D) if (MD[k] !== D[k]) MD[k] = D[k]; if (MU) for (const k in U) if (MU[k] !== U[k]) MU[k] = U[k]; };
  regMv(); regN(); const bt0 = G.ASSET.boot.bind(G.ASSET); G.ASSET.boot = () => bt0().then(r => { try { regMv(); regU(); regN(); } catch (e) { console.warn('katana', e); } return r; });
  /* ---------- 秘傳可按時間（身法與完美閃避移到 342_body2，r3.848.0） ---------- */
  const BOD = G.BODY = { pf: 0 };
  (function hook() { if (!G.heroStep || !G.heroStartAct) return G.WAIT(hook, 30); BOD.perfect = e => G.BODY2 && G.BODY2.perfect(e);
    const hs0 = G.heroStep; G.heroStep = function () { const r = hs0.apply(this, arguments), a = H.act;
      if (H.hidenRdy && !H.hidenRdy.ext) { H.hidenRdy.ext = 1; H.hidenRdy.end += 24; H.hidenRdy.max = H.hidenRdy.end; }   // 秘傳可按時間：收招後 0.6 秒 → 1 秒
      /* 秘傳判定：架招架滿 10 格、或無傷害輔助招使出 10 格，就算這一招「成立」（不用等被打或補斬；被下一招取消也算） */
      if (a && a.mvx && !a.mvx.hiden && H.t === 10 && !a.mvx.rec && (a.mvx.def.cat === '架' || a.mvx.def.noHit)) { a.mvx.hit = 1; MV2.onHit && MV2.onHit(a); }
      return r; };
    /* 秘傳鍵外圈倒數 */
    const ud0 = G.UI.draw; G.UI.draw = function () { ud0.apply(this, arguments); const R = H.hidenRdy, B = G.UI.B; if (!R || !B || !R.max) return; const b = B['c' + (R.k + 1)]; if (!b) return; const ctx = G.ctx, q = Math.max(0, 1 - R.t / R.max);
      ctx.save(); ctx.strokeStyle = 'rgba(255,215,120,.95)'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 9, -Math.PI / 2, -Math.PI / 2 + 6.283 * q); ctx.stroke(); ctx.restore(); };
  })();
})();
}));

/* ■ 110_katana_hiden
 * 依賴    : 109_katana（G.KT：arcBlade／dust／BL／stop／tag／stance）、81_hiden（MV2.HD.katana：id／seq／clip）、77_moves（ctx：hit／move／later）、76_vfx（dim／bolt／ring）。
 */
G.MOD(1090, '110_katana_hiden', (function () {
  'use strict';
  const MV2 = G.MV2, VX = G.VX, H = G.H, SC = G.SC, HH = G.FN.hh, S = G.FN.depth, TAU = 6.2832, rnd = G.FN.rnd;
  if (!MV2 || !VX || !G.KT) return;
  const { arcBlade, dust, BL, stop, tag, stance } = G.KT, KF = () => G.KF;
  /* r3.738.0：打刀交接元件（打刀刀光完整交接 p.10～11）——秘傳刀光改用交接圖，由 304 照交接表擺放、上色；沒有元件時照舊畫 */
  const KO = () => !!(G.KT.on && G.KT.on()), kp = (id, x, y, f, o) => G.KT.kts(id, x, y, f, o), kE = (id, e, f) => { if (KO()) G.KT.ktE(id, e, f); };
  const bolt = (x0, y0, x1, y1, life, w, br) => { const Y = G.YFX; if (!KO() || !Y || !Y.tb) return KF().bolt(x0, y0, x1, y1, life, w, br); const L = life || 12, sd = Math.random() * 1e3, len = Math.hypot(x1 - x0, y1 - y0);   /* 手繪雷光（長槍同款） */
    KF().add(L, 'o', (ctx, u) => Y.tb(ctx, x0, y0, x1, y1, sd + Math.floor(u / 3) * 5.7, 1 - Math.pow(Math.min(1, u / L), 2), (w || 2) * 1.4, len * 0.14, br || 1, 2)); };
  /* ---------- 浮空 ---------- */
  const GR = 0.55, canLift = e => e && e.st !== 'dead' && !e.boss && !e.bb && (e.ratio || 1) < 2.2;
  function lift(e, h) { if (!canLift(e)) return; const k = HH() * S(e.y), z = h * k; if (!(e.lz > 0)) { e._lfA = G.HITA || H.act; e._lfT = G.t; } /* 是哪一招把他打高的（331 airHit 用） */ e.lz = e.lz || 0; e.lzv = Math.max(e.lzv || 0, Math.sqrt(2 * GR * Math.max(4, z - e.lz))); e.stun = Math.max(e.stun || 0, 30); }
  const chest = e => [e.x, e.y - (e.lz || 0) - 0.55 * HH() * S(e.y) * Math.min(1.6, e.ratio || 1)];
  const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0.apply(this, arguments);
    for (const e of G.E) { if (!(e.lz > 0 || e.lzv)) continue; e.lzv = (e.lzv || 0) - GR; e.lz = (e.lz || 0) + e.lzv; if (e.lz > (e._lzm || 0)) e._lzm = e.lz; if (e.st === 'atk' && e.lz > G.KOD.H * HH() * S(e.y)) { e.st = 'hurt'; e.t = 0; }   /* 被打飛：出到一半的招中斷（139 看到不是 atk 會收掉招式和預警） */ e.stun = Math.max(e.stun || 0, 2);
      if (e.lz <= 0) { const hard = e.lzv < -9; if (e._lzm >= G.KOD.H * HH() * S(e.y) && e.st !== 'dead' && !e.train && !(G.TK && G.TK.LIVE && G.TK.LIVE.on) && (G.DATA['204_yokai'].LIE || {})[e.type] !== -1) { e._koD = G.t; e._koX = G.GROW && G.GROW.lieUp ? G.GROW.lieUp() : 0; e.stun = Math.max(e.stun || 0, G.KOD.T + e._koX); }   /* 擊飛：落地躺下再爬起來（03 G.KOD） */ e._lzm = 0; e.lz = 0; e.lzv = 0; KF().mine(() => dust(e.x, e.y, 0.05, hard ? 10 : 5, hard ? 1.4 : 0.8, 26)); if (hard) { KF().mine(() => KF().puff(e.x, e.y, 0.8)); SC.shake = Math.max(SC.shake || 0, 4); } } } };
  const do0 = G.drawOni; G.drawOni = function (e) { if (!(e && e.lz > 0)) return do0.apply(this, arguments); const ctx = G.ctx, s = S(e.y), k = HH() * s;
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,' + Math.max(0.12, 0.35 - e.lz / k * 0.1) + ')'; ctx.beginPath(); ctx.ellipse(e.x, e.y, 0.4 * k * (e.ratio || 1), 0.1 * k, 0, 0, TAU); ctx.fill(); ctx.restore();
    ctx.save(); ctx.translate(0, -e.lz); try { return do0.apply(this, arguments); } finally { ctx.restore(); } };
  G.KT.lift = lift;
  /* ---------- 共用演出 ---------- */
  const foes = (x, y, R) => G.E.filter(e => e.st !== 'dead' && e.delay <= 0 && Math.hypot(e.x - x, (e.y - y) * 1.5) < R);
  const tgt = (c, R) => { let b = null, bd = 1e9; for (const e of G.E) { if (e.st === 'dead' || e.delay > 0) continue; const d = Math.hypot(e.x - c.x, (e.y - c.y) * 1.5); if (d < R * c.hh && d < bd) { bd = d; b = e; } } return b; };
  const hitE = (c, e, m, o) => { if (!e || e.st === 'dead') return; G.damageOni(e, m * c.mul, true, !!(o && o.crit)); e.flash = Math.min(e.flash || 0, 3); if (e.lz > 4) { const [x, y] = chest(e); KF().burst(x, e.y, (e.y - y) / (HH() * S(e.y)), 2); } else VX.impact && VX.impact(e, 'heavy', 'cut'); if (o && o.stun) e.stun = Math.max(e.stun || 0, o.stun); };
  function ghostAt(x, y, face, life) { const u = G.WPN.unit && G.WPN.unit(), fr = G.heroFrame && G.heroFrame(); if (u && fr) G.FX.push({ k: 'ghost', u: u.key, fr, x, y, face, s: S(y) * G.WPN.actK(H.act && H.act.name), t: 0, life: life || 16 }); }
  /* r3.173.0：演出鏡頭——秘傳期間鏡頭對準戰場重點（敵人群／被挑飛的高度），不再只跟著主角，演出不會跑到畫面邊緣或上緣外 */
  function intro(c, T) { VX.dim && VX.dim(T, 0.55); KF().charge(c.x + c.f * 0.15 * c.hh, c.y, 0.5, 14, 18); KF().light(c.x, c.y, 1.0, 20, 0.35); }   // 起手：光點往刀上收
  /* 燕：深藍剪影＋中藍邊＋細白刃芯；ang＝飛行方向 */
  /* 燕形劍氣：從 p0 沿弧線追到目標（每格更新目標位置），留羽毛軌跡；到達時呼叫 onArrive */
  /* 光柱（千鳥十字收尾）：持續 life 格，每 10 格傷害；柔邊光柱貼圖（上端淡出）＋地面光＋底霧＋上升光點＋短電弧，不畫圈線 */
  const PT = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'), h = g.createLinearGradient(0, 0, 64, 0);
    [[0, BL.deep, 0], [0.22, BL.deep, 0.35], [0.4, BL.mid, 0.7], [0.5, BL.lite, 0.8], [0.6, BL.mid, 0.7], [0.78, BL.deep, 0.35], [1, BL.deep, 0]].forEach(([s, col, a]) => h.addColorStop(s, 'rgba(' + col + ',' + a + ')')); g.fillStyle = h; g.fillRect(0, 0, 64, 256);
    const v = g.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.35, 'rgba(0,0,0,1)'); v.addColorStop(0.95, 'rgba(0,0,0,1)'); v.addColorStop(1, 'rgba(0,0,0,0.6)'); g.globalCompositeOperation = 'destination-in'; g.fillStyle = v; g.fillRect(0, 0, 64, 256); return c; })();
  function pillar(c, x, y, life, m, R) { KF().light(x, y, R * 1.6, life, 0.55); KF().mist(x, y, 0.6, life, 1.2);
    const k9 = HH() * S(y), sp = G.AFX && G.AFX.lv && G.AFX.lv('spike', x, y, { w: 3.6 * k9, p: 'steel', tpf: 2, hold: 0 }); if (sp) for (const d of [-1, 1]) G.STORY.later(5, () => G.AFX.lv('spike', x + d * 1.5 * k9, y - 0.1 * k9, { w: 1.9 * k9, p: 'steel', tpf: 2, flip: d > 0 }));   /* 雷打到地上，地面竄出一叢雷光（原本是一條藍色光條） */
    if (!sp) KF().add(life, 'o', (ctx, u) => { const k = HH() * S(y), a = Math.min(1, u / 6) * Math.min(1, (life - u) / 14), W = (0.95 + 0.12 * Math.sin(u * 0.45)) * k, Hh = 4.4 * k * (0.6 + 0.4 * KF().eo3(Math.min(1, u / 8)));
      ctx.globalCompositeOperation = 'screen'; KF().spr(ctx, PT, x, y - Hh / 2, W * 1.6, Hh, 0.5 * a); ctx.globalCompositeOperation = 'source-over'; KF().spr(ctx, PT, x, y - Hh / 2, W, Hh, 0.85 * a); }, null);
    VX.custom(() => {}, life, 'o', { step: (o, t) => { const k = HH() * S(y); if (t % 2 === 0) KF().motes(x + rnd(-0.3, 0.3) * k, y, rnd(0.1, 0.8), 1, { sp: 0.2, up: 2.2, life: 34, sz: 1.2 });
        /* r3.740.0 光柱不再畫屬性色的鋸齒雷線（雷脈／千鳥的橘色像素線） */
        if (t % 10 === 5) { const hs = foes(x, y, R * k); for (const e of hs) { G.damageOni(e, m * c.mul, false); KF().burst(e.x, e.y, 0.55 * (e.ratio || 1), 0.6); e.stun = Math.max(e.stun || 0, 12); if (canLift(e) && !(e.lz > 0)) lift(e, 0.4); } } } }); }
  /* r3.178.0：分身（指定動作圖的某一格，預設「一閃」出刀那格）；dashClone＝分身從 A 衝到 B，沿路留殘影 */
  /* r3.180.0：分身＝實心剪影（深藍身體＋亮邊），不再是半透明殘影；shot＝運鏡（焦點、高度、遠近） */
  const TINT = new Map();
  function tintOf(u, fr, col) { if (!u.imgs[fr[7] || 0]) { if (u.pg) u.pg(fr[7] || 0); const c = document.createElement('canvas'); c.width = c.height = 1; return c; }   /* r3.453.0：武器圖頁按需載入，還沒載的頁先回空白 */
    const key = u.key + ':' + (fr[7] || 0) + ':' + fr[0] + ',' + fr[1] + ':' + col; let cv = TINT.get(key); if (cv) return cv; cv = document.createElement('canvas'); cv.width = fr[2]; cv.height = fr[3]; const g = cv.getContext('2d');
    g.drawImage(u.imgs[fr[7] || 0], fr[0], fr[1], fr[2], fr[3], 0, 0, fr[2], fr[3]); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(' + (col.split(',').length > 3 ? col : col + ',1') + ')'; g.fillRect(0, 0, fr[2], fr[3]); if (TINT.size > 80) TINT.clear(); TINT.set(key, cv); return cv; }
  function cloneAt(x, y, face, life, clip, fi, real) { let u = G.WPN.unit && G.WPN.unit(), r = u && (u.act[clip || 'issen'] || u.act.issen || u.act.normal_3); let fr = r ? r.f[Math.min(r.f.length - 1, fi === undefined ? Math.floor(r.f.length * 0.55) : fi)] : (G.heroFrame && G.heroFrame()); if (!u || !fr) return;
    let sc = HH() * S(y) * G.WPN.actK(clip || 'issen') / (u.refH || 130); life = life || 12;
    const s2 = G.SKIN2 && G.SKIN2.pose(clip || 'issen', fi === undefined || !r ? null : fi / Math.max(1, r.f.length - 1)); if (s2) { u = s2.u; fr = s2.fr; sc = HH() * S(y) * s2.k * (fr[8] || 1); }
    else { const lg = G.LEON && G.LEON.ghost && G.LEON.ghost({ y, face: 1 }); if (lg) { const lb = G.ANIM.get('lv_base'), lr = lb && lb.act.attack_3; if (lr) { u = lb; fr = lr.f[Math.floor(lr.f.length * 0.55)]; sc = G.LEON.kOf(S(y)) * (fr[8] || 1); } } else sc *= fr[8] || 1; }   /* 分身跟本體一樣大（劍聖等外觀的圖有逐格倍率，原本分身小一截） */   /* r3.201.0：里歐外型時，秘傳分身的剪影也用里歐 */ let rim, body; try { rim = tintOf(u, fr, '170,210,255'); body = real ? tintOf(u, fr, '24,48,150,0') : tintOf(u, fr, '24,48,150'); } catch (x) { return; }   /* real＝半透明的真人殘影（一閃・朧） */
    VX.custom((o, ctx) => { const a = Math.min(1, o.t / 2) * Math.min(1, (life - o.t) / (life * 0.5)); if (a <= 0) return; ctx.save(); if (face < 0) { ctx.translate(x * 2, 0); ctx.scale(-1, 1); }
      const dr = (im, kx, al) => { const w = fr[2] * sc * kx, h = fr[3] * sc * kx, mx = x - fr[4] * sc + fr[2] * sc / 2, my = y - fr[5] * sc + fr[3] * sc / 2; ctx.globalAlpha = al; ctx.drawImage(im, mx - w / 2, my - h / 2, w, h); };
      dr(rim, 1.09, (real ? 0.4 : 0.85) * a); dr(body, 1, (real ? 0.75 : 0.95) * a); ctx.globalCompositeOperation = 'lighter'; dr(rim, 1, 0.18 * a); ctx.restore(); }, life, 'o'); }
  G.KT.tintOf = tintOf;   /* 給其他武器的秘傳用（風神剪影） */
  function shot(c, x, y, up, zoom, T, n) { MV2.mx.cam(c, x, y, up, zoom, n === undefined ? 9 : n, T); }   /* 運鏡共用 77_moves */
  function dashClone(c, x0, y0, x1, y1, n, onMid, real) { const f = x1 > x0 ? 1 : -1; for (let i = 0; i <= n; i++) c.later(i, () => { const u = i / n, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u; if (i === n || i % 2 === 0) cloneAt(x, y, f, i === n ? 12 : real ? 7 : 4, 'issen', undefined, real); if (i % 2 === 0) dust(x, y, 0.3, 1, 0.5, 14); if (i === Math.round(n / 2) && onMid) onMid(f); }); }
  /* ---------- 五招秘傳 ---------- */
  /* 滿月沿著刀口（斜 0.42）切成上下兩半，存著重複用 */
  const MHF = {}; function moonHalf(im, f) { if (MHF[f]) return MHF[f]; const n = Math.min(512, im.width || 512), mk = up => { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.translate(n / 2, n / 2); g.rotate(-0.42 * f); g.beginPath(); g.rect(-n, up ? -n : 0, n * 2, n); g.clip(); g.rotate(0.42 * f); g.drawImage(im, -n / 2, -n / 2, n, n); return c; }; return (MHF[f] = [mk(1), mk(0)]); }
  const NEW = {
    /* r3.178.0 燕返・真（重做）：一刀把敵人打飛出去 → 瞬移到落點後方再打回來 → 來回三次（越打越快）→ 最後一道巨大月牙刀氣追上去斬穿。頭目、大型妖打不動，就原地被來回斬。 */
    k_tsubame: { T: 104, run(c, t) { const m = c.a.mvx, k = c.hh, TT = 104;
        if (t === 1) { intro(c, TT); m.e = tgt(c, 6); m.dir = c.f; m.kt = 0; if (KO()) c.a._kt = 1; }
        const e = m.e && m.e.st !== 'dead' ? m.e : null;
        if (t === 1 && e) { VX.dim && VX.dim(TT, 0.86); m.cx = e.x; MV2.mx.cam(c, () => [e.x, e.y, 0.7], 0, 0, 1.5, undefined, 60); KF().light(e.x, e.y, 4, TT, 0.3); }   /* r3.180.0：鏡頭拉遠，看得到敵人左右被打飛 */
        if (e && m.kt > 0) { m.kt--; const nx = e.x + m.kv; if (canLift(e) && SC.walkable(nx, e.y)) e.x = nx; else m.kt = 0; e.stun = Math.max(e.stun || 0, 20); if (m.kt % 2 === 0) dust(e.x, e.y, 0.2, 1, 0.6, 16); }   /* 被打飛：沿地面滑出去，揚塵 */
        const strike = (i, pw) => { if (!e) return; const d = m.dir, x = e.x - d * 0.75 * k; cloneAt(H.x, H.y, H.face, 12, 'issen'); if (SC.walkable(x, e.y)) { H.x = x; H.y = e.y; } H.face = d; c.a.face0 = d; KF().glint(H.x, H.y, 0.6, 0.45, 8);
          if (KO()) kp(['M04', 'P08', 'M02'][i], 0, 0, d, { at: [e.x - d * 0.35 * k, e.y - (0.7 + i * 0.05) * k], sz: 2.5 + i * 0.3, hold: 5 }); else arcBlade(H.x, H.y, 0.55, d, 1.35, i % 2 ? 1.3 : -2.0, i % 2 ? -1.9 : 1.0, 16, 0.24, 0); for (const q of foes(e.x, e.y, 1.1 * k)) hitE(c, q, pw); m.hit = 1;
          m.kv = d * (0.34 + i * 0.05) * k; m.kt = 8; KF().burst(e.x, e.y, 0.55 * (e.ratio || 1), 2.2, d > 0 ? 0 : Math.PI); KF().puff(e.x, e.y, 0.8, 20); SC.shake = Math.max(SC.shake || 0, 4 + i); stop(5 + i); m.dir = -d; };
        if (t === 9) { if (e) tag(e, '燕返', '#9fd0ff'); strike(0, 0.9); }
        if (t === 24) strike(1, 0.9);
        if (t === 37) strike(2, 1.0);
        if (t === 47 && e) { const d = m.dir, x = e.x - d * 1.15 * k; ghostAt(H.x, H.y, H.face, 14); if (SC.walkable(x, e.y)) { H.x = x; H.y = e.y; } H.face = d; c.a.face0 = d; KF().charge(H.x + d * 0.15 * k, H.y, 0.5, 8, 14); }
        /* r3.863.0：上下兩道巨大彎月交錯，斬痕停在敵人身上約 0.3 秒，再一起爆開、月牙刀氣穿過去 */
        if (t === 56 && e) { if (KO()) kp('M04', 0, 0, m.dir, { at: [e.x - m.dir * 0.75 * k, e.y - 0.85 * k], sz: 3.6, hold: 24 }); stop(5); SC.shake = Math.max(SC.shake || 0, 5); }
        if (t === 63 && e) { if (KO()) { kp('P08', 0, 0, m.dir, { at: [e.x - m.dir * 0.75 * k, e.y - 0.85 * k], sz: 3.8, hold: 17 }); kp('P09', 0, 0, m.dir, { at: [e.x, e.y - 0.7 * k], sz: 3, hold: 16 }); } stop(7); SC.shake = Math.max(SC.shake || 0, 7); e.stun = Math.max(e.stun || 0, 40); }
        if (t === 82 && e) { const d = m.dir, x0 = e.x - d * 0.6 * k, y = e.y, L = 5.2 * k, hitS = [];
          if (KO()) { kp('P01', 0, 0, d, { at: [x0, y - 0.75 * k], sz: 3.4, mx: d * L, mxT: 14 }); kp('F09', 0, 0, d, { at: [e.x, y - 0.6 * k], sz: 2.8, hold: 6 }); }
          else { arcBlade(H.x, H.y, 0.55, d, 1.5, -2.2, 1.1, 18, 0.26, 0);
            KF().add(16, 'o', (ctx, u) => { const q = KF().eo3(Math.min(1, u / 12)), x = x0 + d * L * q, a = u < 12 ? 1 : 1 - (u - 12) / 4; KF().moonShape(ctx, x, y - 0.55 * k, 1.25 * k, d, a, k); }); }
          VX.custom(() => {}, 14, 'o', { step: (o, tt) => { const x = x0 + d * L * KF().eo3(Math.min(1, tt / 12)); for (const q of foes(x, y, 1.2 * k)) if (!hitS.includes(q)) { hitS.push(q); hitE(c, q, 2.2, { crit: true }); kE('F09', q, d); KF().scar && KF().scar(q.x, q.y, d, 3); } if (tt % 2 === 0) dust(x, y, 0.1, 2, 1.2, 24); } });
          KF().puff(e.x, y, 2); KF().light(e.x, y, 2.4, 24, 0.7, 0.6); SC.shake = Math.max(SC.shake || 0, 11); stop(13); }
        if (!e && t === 20) { if (KO()) kp('M06', H.x, H.y, c.f); else arcBlade(H.x, H.y, 0.55, c.f, 1.4, -2.0, 1.0, 18, 0.2); c.hit({ shape: 'sector', r: 1.6, arc: 2.2, m: 2.0, lv: 'hiden', kind: 'cut' }); } } },
    /* r3.180.0 一閃・朧（重做）：濃霧漫開、畫面沉入夜色 → 本尊一閃穿過敵人 → 四個朧影從四角依序現身、各衝斬一刀 → 鏡頭推近，收刀的瞬間一道橫貫畫面的刀光，所有斬痕同時爆開 */
    k_issen: { T: 90, run(c, t) { const m = c.a.mvx, k = c.hh, TI = 90;
        if (t === 1) { intro(c, TI); VX.dim && VX.dim(TI, 0.9); m.e = tgt(c, 6); const e0 = m.e; m.cx = e0 ? e0.x : c.x + c.f * 1.6 * k; m.cy = e0 ? e0.y : c.y; shot(c, m.cx, m.cy, 0.6, 1.5, 50);
          for (const d of [-1.6, 0, 1.6]) KF().mist(m.cx + d * k, m.cy, 1.8, TI, 1.6); KF().light(m.cx, m.cy, 3, TI, 0.3); if (KO()) c.a._kt = 1; }
        const cx = m.cx, cy = m.cy;
        if (t === 6) { cloneAt(H.x, H.y, H.face, 14, 'issen'); const x1 = cx + c.f * 1.9 * k; for (let i = 1; i <= 5; i++) cloneAt(H.x + (x1 - H.x) * i / 6, H.y + (cy - H.y) * i / 6, c.f, 5 + i * 2, 'issen'); if (SC.walkable(x1, cy)) { H.x = x1; H.y = cy; } H.inv = 40;
          if (KO()) kp('A09', 0, 0, c.f, { at: [cx, cy - 0.55 * k], sz: 4.6, hold: 46 }); else KF().qi({ x: cx, y: cy, z: 0.55, ang: 0, len: 5, w: 0.1, dur: 2, life: 12, motes: 6 }); for (const q of foes(cx, cy, 1.3 * k)) hitE(c, q, 0.6); m.hit = 1; stop(3); }
        [[16, -1, -0.5], [24, 1, 0.5], [32, -1, 0.5], [40, 1, -0.5]].forEach(([tt, sd, dy], i) => { if (t !== tt) return; const x0 = cx + sd * 2.6 * k, y0 = cy + dy * k, x1 = cx - sd * 2.6 * k, y1 = cy - dy * k;
          KF().glint(x0, y0, 0.6, 0.4, 8); dashClone(c, x0, y0, x1, y1, 6, f => { if (KO()) kp(['P08', 'P07', 'M09', 'P02'][i], 0, 0, f, { at: [cx, cy - 0.65 * k], sz: 2.7 + i * 0.15, hold: 58 - tt }); else arcBlade(cx, cy, 0.55, f, 1.1, i % 2 ? 1.2 : -1.8, i % 2 ? -1.8 : 1.0, 26, 0.2, (dy * sd) * 0.9); for (const q of foes(cx, cy, 1.2 * k)) hitE(c, q, 0.5); SC.shake = Math.max(SC.shake || 0, 3); stop(3); }, 1); });   /* r3.863.0：斬痕留著，收刀那一下才一起爆 */
        if (t === 52) { shot(c, cx, cy, 0.5, 1.08, 30); H.face = -c.a.face0; if (KO()) kp('F01', H.x, H.y, H.face); else KF().glint(H.x, H.y, 0.45, 0.5, 14); dust(H.x, H.y, 0.45, 6, 0.4); }   /* 收刀：鏡頭推近 */
        if (t === 60 || t === 64 || t === 72 || t === 76) { const i = [60, 64, 68, 72, 76].indexOf(t), x = cx + (i - 2) * 0.85 * k; if (KO()) kp(i % 2 ? 'F05' : 'F04', 0, 0, c.f, { at: [x, cy - 0.6 * k], sz: 2.2, hold: 6 }); KF().burst(x, cy, 0.55, 2, rnd(0, TAU)); dust(x, cy, 0.3, 8, 1.6, 30); SC.shake = Math.max(SC.shake || 0, 5); }   /* 沿路斬痕從左到右依序爆 */
        if (t === 68) { if (KO()) kp('P03', 0, 0, c.f, { at: [cx, cy - 0.6 * k], sz: 4.2, hold: 8 }); else { KF().qi({ x: cx, y: cy, z: 0.55, ang: 0, len: 9, w: 0.2, dur: 2, life: 20, motes: 12 }); for (const an of [0.75, -0.75]) KF().qi({ x: cx, y: cy, z: 0.55, ang: an, len: 3.2, w: 0.14, dur: 3, life: 18, motes: 6 }); } KF().light(cx, cy, 2, 24, 0.65, 0.55);
          for (const q of foes(cx, cy, 1.6 * k)) { hitE(c, q, 2.3, { crit: true }); kE('F03', q, c.f); } dust(cx, cy, 0.5, 24, 2.0, 40); KF().puff(cx, cy, 2); SC.shake = Math.max(SC.shake || 0, 9); stop(14); } } },
    /* r3.178.0 月下分身（重做）：滿月高掛、鏡頭拉遠 → 五個分身依序從左右兩側衝過敵人各斬一刀（一個接一個，越來越快）→ 本尊最後穿過敵人，收刀時斬痕一起爆開、月亮被斬開 */
    k_bunshin: { T: 98, run(c, t) { const m = c.a.mvx, k = c.hh, TB = 98;
        if (t === 1) { intro(c, TB); const e = tgt(c, 6); m.e = e; m.p = e ? [e.x, e.y] : [c.x + c.f * 1.4 * k, c.y]; const [px, py] = m.p; shot(c, px, py, 2.05, 1.62, TB); if (KO()) c.a._kt = 1; m.h0 = [c.x, c.y]; KF().light(px, py, 2.6, TB, 0.42); KF().light(c.x, c.y, 1.2, TB, 0.3);   /* 地面月光 */
          VX.dim && VX.dim(TB, 0.93);    /* r3.179.0：背景幾乎全黑，只留人物、月亮、特效；鏡頭再拉遠 */   /* r3.177.0：月下分身重做——夜色更深、象牙白大滿月從敵人身後高處升起（半徑 1.5 身高、月心離地 2.9 身高）、月暈＋光芒、最後一斬把月亮斬開 */
          KF().sky((ctx, u, a) => { const o = { t: u }, s = S(py), kk = HH() * s, rise = KF().eo3(Math.min(1, o.t / 16)), R = 1.35 * kk, mx = px, my = py - (1.8 + 0.8 * rise) * kk, cut = o.t >= 76, fl = o.t > 74 && o.t < 84 ? 1.5 : 1;
              ctx.save(); ctx.globalCompositeOperation = 'screen';
              const h = ctx.createRadialGradient(mx, my, R * 0.8, mx, my, R * 2.6); h.addColorStop(0, 'rgba(150,185,255,' + 0.5 * a * fl + ')'); h.addColorStop(0.4, 'rgba(70,110,220,' + 0.22 * a + ')'); h.addColorStop(1, 'rgba(40,70,180,0)'); ctx.fillStyle = h; ctx.fillRect(mx - R * 2.6, my - R * 2.6, R * 5.2, R * 5.2);
              ctx.globalCompositeOperation = 'source-over';
              const im = KF().moonIm(), hf = cut && im ? moonHalf(im, c.f) : null; if (hf) { const q = KF().eo3(Math.min(1, (o.t - 76) / 12)), dx = Math.cos(-0.42 * c.f) * R * 0.17 * q, dy = Math.sin(-0.42 * c.f) * R * 0.17 * q; ctx.globalAlpha = a; ctx.drawImage(hf[0], mx - R + dx, my - R + dy - R * 0.03 * q, R * 2, R * 2); ctx.drawImage(hf[1], mx - R - dx, my - R - dy + R * 0.03 * q, R * 2, R * 2); ctx.globalAlpha = 1; }   /* 最後一斬：月亮真的裂成兩半、沿著刀口錯開（原本是一條黑線橫在月亮上） */
              else if (im) { ctx.globalAlpha = a; ctx.drawImage(im, mx - R, my - R, R * 2, R * 2); ctx.globalAlpha = 1; }   /* 手繪的滿月（取自月夜芒草溪那張圖） */
              else { ctx.fillStyle = 'rgba(248,244,230,' + a + ')'; ctx.beginPath(); ctx.arc(mx, my, R, 0, TAU); ctx.fill(); }
              ctx.restore(); }); }
        const [px, py] = m.p || [c.x, c.y];
        [[14, -1, -0.25], [23, 1, 0.3], [31, -1, 0.35], [38, 1, -0.3], [44, -1, 0]].forEach(([tt, sd, dy], i) => { if (t !== tt) return; const x0 = px + sd * 2.9 * k, x1 = px - sd * 2.9 * k, y0 = py + dy * k, y1 = py - dy * k;
          KF().glint(x0, y0, 0.6, 0.4, 8); dashClone(c, x0, y0, x1, y1, 7, f => { if (KO()) kp(['P08', 'M04', 'M08', 'M07', 'M02'][i], 0, 0, f, { at: [px, py - 0.7 * k], sz: 2.8 + i * 0.15, hold: 4 }); else { arcBlade(px, py, 0.55, f, 1.15, i % 2 ? 1.2 : -1.8, i % 2 ? -1.8 : 1.0, 16, 0.2, (i - 2) * 0.25); KF().qi({ x: px, y: py, z: 0.55, ang: (i - 2) * 0.22 * f, len: 3.4, w: 0.07, dur: 2, life: 10, motes: 3 }); }
            for (const q of foes(px, py, 1.3 * k)) hitE(c, q, 0.5); m.hit = 1; SC.shake = Math.max(SC.shake || 0, 2); stop(2); }); });
        if (t === 56) { KF().charge(H.x + c.f * 0.15 * k, H.y, 0.5, 10, 14); }
        if (t === 62) shot(c, px, py, 0.9, 1.15, 34);   /* 收招：鏡頭推近 */
        if (t === 66) { cloneAt(H.x, H.y, H.face, 18, 'issen'); const x1 = px + c.f * 1.6 * k; for (let i = 1; i <= 5; i++) cloneAt(H.x + (x1 - H.x) * i / 6, H.y + (py - H.y) * i / 6, c.f, 6 + i * 2, 'issen'); if (SC.walkable(x1, py)) { H.x = x1; H.y = py; }
          if (KO()) kp('M02', 0, 0, c.f, { at: [px, py - 0.65 * k], sz: 3.6, hold: 8 }); else KF().qi({ x: px, y: py, z: 0.55, ang: 0, len: 7, w: 0.14, dur: 2, life: 16, motes: 10 }); SC.shake = Math.max(SC.shake || 0, 4); }
        if (t === 76) { if (KO()) { kp('P05', 0, 0, c.f, { at: [px, py - 1.1 * k], sz: 4, hold: 10 }); kp('F09', 0, 0, c.f, { at: [px, py - 0.6 * k], sz: 2.4, hold: 6 }); } else for (let i = 0; i < 5; i++) arcBlade(px, py, 0.55, i % 2 ? 1 : -1, 1.3 + i * 0.08, -2.2 + i * 0.5, 1.1 - i * 0.4, 22, 0.24, (i - 2) * 0.5); for (const q of foes(px, py, 1.7 * k)) { hitE(c, q, 2.2, { crit: true }); kE('F09', q, c.f); }
          KF().puff(px, py, 2); KF().light(px, py, 2, 24, 0.6, 0.6); for (let i = 0; i < 12; i++) dust(px + rnd(-1.2, 1.2) * k, py, rnd(0.4, 2.6), 1, 0.4, 50); SC.shake = Math.max(SC.shake || 0, 9); stop(14); } } },
    k_raimyaku: { T: 78, run(c, t) { const m = c.a.mvx, k = c.hh;
        if (t === 1) { intro(c, 78); VX.dim && VX.dim(84, 0.88); stance(16); const e0 = tgt(c, 4), fx = e0 ? (c.x + e0.x) / 2 + c.f * 0.4 * k : c.x + c.f * 1.2 * k; m.fx = fx; if (KO()) c.a._kt = 1; shot(c, fx, c.y, 0.7, 1.25, 34); KF().light(fx, c.y, 3, 80, 0.3); }   /* r3.180.0：夜色＋運鏡 */
        if (t > 26 && t < 44 && t % 2 === 0) bolt(c.x + c.f * rnd(-0.1, 0.2) * k, c.y - 1.25 * k, c.x + c.f * rnd(-0.6, 0.6) * k, c.y - rnd(1.6, 2.4) * k, 5, 1.8);   /* 舉刀過頭，刀身帶雷 */
        if (t > 1 && t < 14 && t % 3 === 0) bolt(c.x + c.f * 0.15 * k, c.y - 0.5 * k, c.x + c.f * rnd(0.5, 0.9) * k, c.y - rnd(0.8, 1.15) * k, 5, 1.4);
        if (t === 16) { const L = G.E.filter(e => e.st !== 'dead' && e.delay <= 0 && Math.hypot(e.x - c.x, (e.y - c.y) * 1.5) < 3.6 * k).sort((a, b) => Math.abs(a.x - c.x) - Math.abs(b.x - c.x)).slice(0, 5); m.L = L; let [x0, y0] = [c.x + c.f * 0.5 * k, c.y - 0.6 * k];
          L.forEach((e, i) => c.later(i * 3, () => { if (e.st === 'dead') return; const [x1, y1] = chest(e); bolt(x0, y0, x1, y1, 18, 2.6, 1); x0 = x1; y0 = y1; hitE(c, e, 1.0, { stun: 50 }); kE('F02', e, c.f); tag(e, '雷', '#9fd0ff'); dust(x1, e.y, (e.y - y1) / k, 6, 1.2); m.hit = 1; }));
          if (KO()) kp('P07', c.x, c.y, c.f, { sz: 2.6, hold: 6 }); else arcBlade(c.x, c.y, 0.55, c.f, 1.1, -1.2, 0.9, 14, 0.16); }
        if (t === 45) { const e = (m.L || [])[0] || tgt(c, 4), x = e ? e.x : c.x + c.f * 1.4 * k, y = e ? e.y : c.y;
          if (KO() && G.YFX && G.YFX.strike) { G.YFX.strike(x, y, k, { sc: 2.0, warn: 0 }); G.YFX.strike(x + c.f * 0.5 * k, y, k, { sc: 1.1, warn: 0, d0: 5 }); G.YFX.strike(x - c.f * 0.5 * k, y, k, { sc: 1.0, warn: 0, d0: 9 }); KF().scar && [-0.5, 0, 0.5].forEach(d => KF().scar(x + d * k, y, c.f, 3)); }   /* 天雷：手繪落雷（長槍同款） */
          else { KF().bolt(x + rnd(-12, 12), y - 5.5 * k, x, y - 0.3 * k, 26, 4.5, 3); KF().bolt(x + rnd(-24, 24), y - 5 * k, x, y - 0.3 * k, 18, 2, 1); c.later(4, () => KF().bolt(x + rnd(-30, 30), y - 5.2 * k, x + rnd(-0.3, 0.3) * k, y - 0.2 * k, 16, 3, 2)); c.later(9, () => KF().bolt(x + rnd(-30, 30), y - 5.2 * k, x + rnd(-0.4, 0.4) * k, y - 0.2 * k, 14, 2.4, 1)); KF().scar && [-0.5, 0, 0.5].forEach(d => KF().scar(x + d * k, y, c.f, 3));   /* r3.173.0：天雷連落三道＋地面焦痕 */ }
          pillar(c, x, y, 30, 0.1, 1.2); if (!KO()) for (let i = 0; i < 4; i++) c.later(i * 3, () => KF().bolt(x + rnd(-50, 50), y - 6.5 * k, x + rnd(-0.5, 0.5) * k, y - 0.2 * k, 14, 3.4, 2)); VX.flash && 0;
          if (KO()) { kp('P08', 0, 0, c.f, { at: [x - c.f * 0.3 * k, y - 1.7 * k], sz: 4.6, hold: 10 }); kp('F06', 0, 0, c.f, { at: [x, y - 0.4 * k], sz: 2.6, hold: 8 }); } else arcBlade(H.x, H.y, 0.55, c.f, 1.35, -2.1, 0.95, 18, 0.2, 0); KF().puff(x, y, 2); KF().light(x, y, 3, 28, 0.8, 0.6);
          for (const q of foes(x, y, 1.3 * k)) { hitE(c, q, 2.0, { crit: true, stun: 40 }); kE('F09', q, c.f); } dust(x, y, 0.1, 16, 1.6, 36); SC.shake = Math.max(SC.shake || 0, 10); stop(14); } } },
    k_chidori: { T: 100, run(c, t) { const m = c.a.mvx, k = c.hh;
        if (t === 1) { intro(c, 100); const e = tgt(c, 4); m.e = e; m.p = e ? [e.x, e.y] : [c.x + c.f * 1.2 * k, c.y]; if (KO()) c.a._kt = 1; VX.dim && VX.dim(120, 0.88); shot(c, m.p[0] - c.f * 0.3 * k, m.p[1], 0.7, 1.2, 32); KF().light(m.p[0], m.p[1], 3, 120, 0.3); }   /* r3.180.0：夜色＋運鏡；X 字放大 */
        if (t === 30) shot(c, m.p[0], m.p[1], 1.5, 1.3, 60);   /* 挑空：鏡頭跟著抬高 */
        const [px, py] = m.p || [c.x, c.y];
        if (t === 7) { if (KO()) kp('M03', H.x, H.y, c.f); else arcBlade(H.x, H.y, 0.3, c.f, 1.0, -0.25, 0.2, 10, 0.12, 0);   /* 第一手＝低探，用低探同一張 M03（不用細線 T01） */ for (const q of foes(px, py, 1.0 * k)) hitE(c, q, 0.6); m.hit = 1; }
        const X = (an, life) => KF().qi({ x: px, y: py, z: 0.6, ang: an, len: 5.2, w: 0.2, dur: 3, life, pulse: 1, motes: 8 });
        if (t === 14) { if (KO()) kp('P07', 0, 0, c.f, { at: [px, py - 0.65 * k], sz: 2.7, hold: 8 }); else { arcBlade(H.x, H.y, 0.55, c.f, 1.15, 1.2, -1.9, 12, 0.18, 0); X(-0.85 * c.f, 30); } for (const q of foes(px, py, 1.1 * k)) { hitE(c, q, 0.8); } stop(3); }
        if (t === 22) { if (KO()) kp('P08', 0, 0, c.f, { at: [px, py - 0.65 * k], sz: 2.8, hold: 8 }); else { arcBlade(H.x, H.y, 0.55, c.f, 1.15, -1.9, 1.0, 12, 0.18, 0); X(0.85 * c.f, 22); } for (const q of foes(px, py, 1.1 * k)) { hitE(c, q, 0.8); } stop(3); }
        if (t > 24 && t < 40) for (const q of foes(px, py, 2.2 * k)) if (!q.boss) { q.x += (px - q.x) * 0.06; q.y += (py - q.y) * 0.06; }   // 十字把敵人吸向中心
        /* r3.863.0：拿掉光柱。地上十字刀痕 → 挑空 → 空中三連斬 → 落地十字一起裂開（傷害跟原本的光柱一樣：1.4＋0.3 × 10 段） */
        const air = (id, sz, n) => { const e = m.e && m.e.st !== 'dead' ? m.e : null, z = e ? Math.max(0.7 * k, (e.lz || 0) + 0.6 * k) : 1.4 * k, ex = e ? e.x : px; if (KO()) kp(id, 0, 0, H.face, { at: [ex, py - z], sz, hold: 6 }); for (const q of foes(px, py, 1.4 * k)) { hitE(c, q, 0.3); lift(q, 1.5); for (let j = 1; j < n; j++) c.later(j * 2, () => { if (q.st !== 'dead') G.damageOni(q, 0.3 * c.mul, false); }); } stop(4); SC.shake = Math.max(SC.shake || 0, 4); };
        if (t === 26) { KF().scar && [[-0.7, -0.25], [-0.35, -0.12], [0, 0], [0.35, 0.12], [0.7, 0.25], [-0.7, 0.25], [-0.35, 0.12], [0.35, -0.12], [0.7, -0.25]].forEach(([a, b]) => KF().scar(px + a * k, py + b * k, c.f, 3)); }   /* 地上十字刀痕 */
        if (t === 32) { if (KO()) kp('M04', 0, 0, c.f, { at: [px, py - 1 * k], sz: 3, hold: 6 }); for (const q of foes(px, py, 1.4 * k)) lift(q, 1.9); KF().puff(px, py, 1.2); stop(3); const x = px - c.f * 0.9 * k; if (SC.walkable(x, py)) { H.x = x; H.y = py; } }
        if (t >= 32 && t <= 82) { const u = t < 40 ? KF().eo3((t - 32) / 8) : t < 74 ? 1 : 1 - Math.pow((t - 74) / 8, 2); H.hop = t === 82 ? 0 : Math.max(0, u) * 1.15 * k; }
        [[42, 'P08', 2.5, 3], [51, 'M04', 2.7, 3], [60, 'M02', 2.9, 4]].forEach(([tt, id, sz, n], i) => { if (t !== tt) return; const x = px + (i % 2 ? 1 : -1) * c.a.face0 * 0.85 * k; cloneAt(H.x, H.y, H.face, 9, 'issen', undefined, 1); if (SC.walkable(x, py)) H.x = x; H.face = x < px ? 1 : -1; air(id, sz, n); });
        if (t === 82) { if (KO()) { kp('P09', 0, 0, c.f, { at: [px, py - 0.7 * k], sz: 4, hold: 12 }); kp('F06', 0, 0, c.f, { at: [px, py - 0.4 * k], sz: 3, hold: 8 }); } KF().puff(px, py, 2.2); KF().light(px, py, 2.4, 26, 0.7, 0.6); for (const q of foes(px, py, 1.4 * k)) { q.lzv = Math.min(q.lzv || 0, -8); hitE(c, q, 1.4, { crit: true }); kE('F09', q, c.f); } dust(px, py, 0.4, 20, 1.9); SC.shake = Math.max(SC.shake || 0, 11); stop(13); } } }
  };
  function patch() { const L = MV2.HD.katana; if (!L) return; for (const h of L) { const n = NEW[h.id]; if (n && h.run !== n.run) { h.run = n.run; h.T = n.T; } } }
  const ls1 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls1.apply(this, arguments); patch(); };   // 92_lab 換武器會換回舊秘傳 → 每格對照參照，必要時補回
  patch();
  /* 109 的燕返也改成真的浮空 */
  (function lift2() { const D = MV2.D.katana, U = MV2.U && MV2.U.katana; if (!D || !U || !U.tsubame) return G.WAIT(lift2, 50);
    const wrapHit = (def) => { const r0 = def.run; def.run = function (c, t) { const h0 = c.hit; c.hit = function (o) { const hs = h0.call(this, o) || []; if (o && o.launch) for (const e of hs) lift(e, o.launch >= 40 ? 1.3 : 0.9); return hs; }; try { return r0.call(this, c, t); } finally { c.hit = h0; } }; };
    wrapHit(U.tsubame); })();
}));

/* ■ 111_katana_fx
 * 依賴    : 76_vfx（VX.custom／VX.impact）、02_scene（SC.depth）、03_actors（G.t／G.hitstop）。
 */
G.MOD(1100, '111_katana_fx', (function () {
  'use strict';
  const VX = G.VX, H = G.H, SC = G.SC, HH = G.FN.hh, TAU = 6.2832, rnd = G.FN.rnd, cl = G.FN.clamp;
  if (!VX) return;
  const BL = { ink: '20,45,140', deep: '40,95,230', mid: '95,155,255', lite: '170,205,255', ice: '150,210,255' };
  const eo3 = u => 1 - Math.pow(1 - u, 3), eo5 = u => 1 - Math.pow(1 - u, 5), ei2 = u => u * u;
  const mix = (a, b, u) => { const A = a.split(','), B = b.split(','); return A.map((v, i) => Math.round(+v + (B[i] - v) * u)).join(','); };
  const ramp = (C, v) => v < 0.45 ? mix(C.deep, C.mid, v / 0.45) : mix(C.mid, C.lite, (v - 0.45) / 0.55);
  /* ---------- 貼圖（離屏、只畫一次） ---------- */
  const tex = (sz, fn) => { const c = document.createElement('canvas'); c.width = c.height = sz; fn(c.getContext('2d'), sz); return c; };
  const glowT = col => tex(64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(' + col + ',1)'); r.addColorStop(0.25, 'rgba(' + col + ',.55)'); r.addColorStop(0.6, 'rgba(' + col + ',.15)'); r.addColorStop(1, 'rgba(' + col + ',0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  /* 色盤：每把武器一組（深／中／亮／暗底＋霧色），貼圖依色盤各畫一次 */
  const mkT = P => ({ gd: glowT(P.deep), gm: glowT(P.mid), gl: glowT(P.lite), sh: glowT('10,10,22'),   /* r3.170.0：sh＝襯底暗影（亮地面上發光特效才看得見） */
    mote: tex(32, g => { const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(' + P.hot + ',1)'); r.addColorStop(0.16, 'rgba(' + P.lite + ',.9)'); r.addColorStop(0.42, 'rgba(' + P.mid + ',.35)'); r.addColorStop(1, 'rgba(' + P.deep + ',0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); }),
    mist: tex(128, g => { for (let i = 0; i < 16; i++) { const x = 64 + rnd(-20, 20), y = 64 + rnd(-16, 16), rr = rnd(22, 42), r = g.createRadialGradient(x, y, 0, x, y, rr); r.addColorStop(0, 'rgba(' + P.fog + ',.16)'); r.addColorStop(1, 'rgba(' + P.fog + ',0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); } }) });
  const PAL = { moon: Object.assign({ hot: '225,238,255', fog: '130,165,225' }, BL), ember: { ink: '70,22,10', deep: '175,60,22', mid: '240,128,48', lite: '255,200,120', ice: '255,170,90', hot: '255,236,200', fog: '150,122,98' },
    holy: { ink: '90,60,15', deep: '200,140,45', mid: '245,200,100', lite: '255,230,165', ice: '255,220,150', hot: '255,246,220', fog: '220,200,160' },
    lance: { ink: '80,68,40', deep: '150,132,92', mid: '220,205,160', lite: '248,240,214', ice: '235,222,185', hot: '255,250,236', fog: '196,188,165' },   // r3.79.0 白金槍氣（比和弓的暖金更淡、更冷）
    sakura: { ink: '90,20,50', deep: '200,70,120', mid: '245,130,170', lite: '255,200,220', ice: '255,180,205', hot: '255,244,248', fog: '225,170,190' },   // r3.170.0 櫻（千本櫻／櫻花亂舞）
    gale: { ink: '10,60,52', deep: '25,120,100', mid: '80,205,165', lite: '175,245,215', ice: '150,235,205', hot: '232,255,245', fog: '150,180,160' } };
  PAL.tama = Object.assign({}, PAL.ember);   /* 鐵砲：平常是火藥橙，裝了屬性由 304 換色 */
  for (const k in PAL) PAL[k].T = mkT(PAL[k]);
  const T = PAL.moon.T; let cur = PAL.moon;
  /* 用某把武器的色盤畫：KF.use('ember', () => KF.smear(...))；畫面函式在建立時記住色盤 */
  const use = (name, fn) => { const p = cur; cur = PAL[name] || PAL.moon; try { return fn(); } finally { cur = p; } };
  /* 主角招式一律用這把武器的色盤（屬性由 304 palSync 直接換掉色盤內容）；沒指定就呼叫 KF.xxx 會落到打刀的藍色 */
  const mine = fn => use(WP() || 'tama', fn);
  const X3 = () => true;   /* r3.176.0：六種色盤全部套第三版（墨邊、亮芯、筆觸、襯底） */   /* r3.170.0：特效第三版（襯底暗影＋墨邊＋白熱亮芯＋筆觸），先套打刀當樣板 */
  const under = (ctx, C, x, y, w, h, a) => { const g = ctx.globalCompositeOperation; ctx.globalCompositeOperation = 'source-over'; spr(ctx, C.T.sh, x, y, w, h, a); ctx.globalCompositeOperation = g; };
  const spr = (ctx, im, x, y, w, h, a) => { if (a <= 0.004 || w < 0.5) return; ctx.globalAlpha = Math.min(1, a); ctx.drawImage(im, x - w / 2, y - (h || w) / 2, w, h || w); ctx.globalAlpha = 1; };
  /* ---------- 時鐘：命中停頓時 0.35 倍速 ---------- */
  let clk = 0, lt = 0;
  const now = () => { const t = G.t || 0; if (t !== lt) { const d = t - lt; lt = t; if (G.hitstop > 0 && d > 0 && d < 10 && !(G.KF && G.KF.noRT)) clk += 0.35 * d; } return clk; };   // 平常：每個邏輯格 +1（掛在 fxStep）；停頓中：0.35 倍速
  (function hook() { if (!G.fxStep) return G.WAIT(hook, 20); const fs0 = G.fxStep; G.fxStep = function () { clk += 1; const s0 = SC.shake || 0, r = fs0.apply(this, arguments); if (G.KF && G.KF.WP && G.KF.WP() && s0 > (SC.shake || 0)) SC.shake = s0 * 0.86; return r; }; })();   // 92_lab 把震動壓到 1～3：武器重做後由本模組的分級決定，這裡只做自然衰減
  /* 手繪滿月（月下分身、月影共用）；開機一會兒後先載好 */
  let MOON = null; const moonIm = () => { if (!MOON) { MOON = new Image(); MOON.src = 'a/ui/moon_full.webp?v=' + G.VER; } return MOON.complete && MOON.naturalWidth ? MOON : null; }; setTimeout(moonIm, 9000);
  function add(life, layer, draw, step, up) { const b = now(); return VX.custom((o, ctx) => { const u = now() - b; if (u < 0 || u > life) return; ctx.save(); try { draw(ctx, u, u / life); } finally { ctx.restore(); } }, Math.ceil(life) + 1, layer || 'o', step || up !== undefined ? Object.assign(step ? { step } : {}, up !== undefined ? { up } : {}) : undefined); }
  /* 秘傳、奧義背後的太陽、月亮：畫面暗多久就在多久，變亮時才跟著淡掉（r3.876.0；原本各自寫幾格，第一刀之後就熄了）。draw(ctx, 第幾格, 濃淡) */
  function sky(draw) { let end = 0; return add(900, 'g', (ctx, u) => { const t = G.VX.dimT; if (end || (t <= 0 && u > 2)) { end = 1; return; } const a = Math.min(1, u / 12) * Math.min(1, t / 20); if (a > 0.01) draw(ctx, u, a); }, undefined, () => H.y); }
  const K = G.FN.hhAt;
  /* ---------- 光點（解析式運動：阻力＋上飄＋搖擺；大小先長後縮） ---------- */
  function motes(x, y, z, n, o) { const C = cur; o = o || {}; const k = K(y), sp = o.sp || 1, life = o.life || 30, P = [];
    for (let i = 0; i < n; i++) { const a = o.ang !== undefined ? o.ang + rnd(-(o.spread || 0.8), o.spread || 0.8) : rnd(0, TAU), v = rnd(0.35, 1) * sp;
      P.push({ x0: (o.rx ? rnd(-o.rx, o.rx) : 0), z0: z + (o.rz ? rnd(-o.rz, o.rz) : 0), vx: Math.cos(a) * v, vz: -Math.sin(a) * v * 0.7 + rnd(0, 0.25), up: o.up !== undefined ? o.up : rnd(0.1, 0.4), sz: rnd(0.05, 0.11) * (o.sz || 1), l: life * rnd(0.6, 1), ph: rnd(0, TAU), d: o.stag ? rnd(0, o.stag) : 0 }); }
    add(life + (o.stag || 0), o.layer || 'o', (ctx, u) => { ctx.globalCompositeOperation = 'screen';
      for (const p of P) { const t = u - p.d; if (t < 0 || t > p.l) continue; const q = t / p.l, e = (1 - Math.exp(-t * 0.12)) / 0.12, px = x + (p.x0 + p.vx * e * 0.05 + Math.sin(t * 0.15 + p.ph) * 0.04) * k, pz = (p.z0 + p.vz * e * 0.04 + p.up * q) * k,
          s = p.sz * k * (q < 0.2 ? 0.5 + q * 2.5 : 1 - (q - 0.2) * 0.9); spr(ctx, C.T.mote, px, y - pz, s * 2, s * 2, (1 - ei2(q)) * 0.95); } }); }
  /* ---------- 局部光：地面＋（可選）角色高度 ---------- */
  function light(x, y, r, life, a, z) { const C = cur, x3 = X3(); const k = K(y); add(life, 'g', (ctx, u, q) => { const e = Math.min(1, u / 2) * (1 - eo3(q)); if (x3) under(ctx, C, x, y, r * k * 2.6, r * k * 0.9, 0.3 * e); ctx.globalCompositeOperation = 'screen'; spr(ctx, C.T.gm, x, y, r * k * 2.2, r * k * 0.75, (a || 0.5) * e); });
    if (z !== undefined) add(life * 0.6, 'o', (ctx, u, q) => { ctx.globalCompositeOperation = 'screen'; spr(ctx, C.T.gd, x, y - z * k, r * k * 1.6, r * k * 1.6, (a || 0.5) * 0.45 * (1 - eo3(q))); }); }
  /* ---------- 刀光：實心漸細月牙 ---------- */
  /* o：x,y 腳底；cy 弧心高（身高倍）；f 面向；r 半徑；sq 透視壓扁；rot 弧面旋轉；a0→a1 掃過；w 厚；dur 掃過格數；life；tier 0 招式／1 技／2 秘傳；follow 跟著主角 */
  function smear(o) { if (G.WFX && G.WFX.norm()) return G.WFX.smear(o); if (G.WFX && G.WFX.mv && G.WFX.mv(o)) return G.WFX.msmear(o);   /* r3.232.0：招式也走新軌跡（168 排除秘傳） */   /* r3.227.0：普攻改走 168_wfx */ const C = cur, x3 = X3(); if (x3) o = Object.assign({}, o, { w: (o.w || 0.3) * 1.3 }, (o.tier || 0) > 0 ? { life: Math.round((o.life || (o.dur || 4) + 9) * 1.5) } : null);   /* r3.172.0：技／秘傳的刀光多停留 50%（原本一閃而過看不清） */ const y = o.y, k = K(y), dur = o.dur || 4, life = o.life || dur + 9, span = o.a1 - o.a0, dir = Math.sign(span) || 1, trailMax = Math.min(Math.abs(span), o.trail || 2.6), sq = o.sq === undefined ? 0.6 : o.sq, rot = o.rot || 0, cs = Math.cos(rot), sn = Math.sin(rot), tier = o.tier || 0;
    const P = (a, r, cx, cy) => { const lx = Math.cos(a) * r, ly = Math.sin(a) * r * sq; return [cx + (lx * cs - ly * sn) * o.f, cy + (lx * sn + ly * cs)]; };
    const nM = o.motes !== undefined ? o.motes : 5 + tier * 4, M = []; for (let i = 0; i < nM; i++) M.push({ v: rnd(0.15, 1), dr: rnd(0.1, 0.45), up: rnd(0.05, 0.35), sz: rnd(0.04, 0.08), l: rnd(14, 24) });
    add(life + 26, 'o', (ctx, u) => { const cx = o.follow ? H.x : o.x, cy = y - (o.cy === undefined ? 0.55 : o.cy) * k, R = o.r * k, W = (o.w || 0.3) * k;
      const sw = cl(u / dur, 0, 1), hd = o.a0 + span * eo3(sw), fade = u <= dur ? 1 : cl(1 - (u - dur) / (life - dur), 0, 1);
      let tl = hd - dir * trailMax * Math.min(1, sw * 1.5) * (u <= dur ? 1 : ei2(fade)); if (dir * (tl - o.a0) < 0) tl = o.a0;
      ctx.globalCompositeOperation = 'source-over';
      if (fade > 0 && Math.abs(hd - tl) > 0.02) { const N = 32, out = [], inn = [], rim = [];
        for (let i = 0; i <= N; i++) { const v = i / N, a = tl + (hd - tl) * v, tip = v > 0.94 ? 0.35 + 0.65 * (1 - v) / 0.06 : 1, th = W * Math.pow(v, 0.9) * (0.3 + 0.7 * fade) * tip; out.push(P(a, R, cx, cy)); inn.push(P(a, R - th, cx, cy)); rim.push(P(a, R - th * 0.26, cx, cy)); }
        /* r3.170.0 墨邊襯底：比刀光略寬的深色月牙＋沿弧暗影，亮地面上輪廓才清楚 */
        if (x3) { for (let j = 0; j < 5; j++) { const i = Math.round(N * (0.3 + j * 0.17)), p = inn[Math.min(N, i)], q2 = out[Math.min(N, i)]; under(ctx, C, (p[0] + q2[0]) / 2, (p[1] + q2[1]) / 2, W * 3.4, W * 3.4, 0.2 * fade * (0.5 + j * 0.12)); }
          const A2 = (i, f) => { const o2 = out[i], n2 = inn[i]; return [o2[0] + (n2[0] - o2[0]) * f, o2[1] + (n2[1] - o2[1]) * f]; };
          ctx.fillStyle = 'rgba(' + C.ink + ',' + (0.55 * fade).toFixed(3) + ')'; ctx.beginPath(); let q0 = A2(0, -0.14); ctx.moveTo(q0[0], q0[1]); for (let i = 1; i <= N; i++) { const q = A2(i, -0.14); ctx.lineTo(q[0], q[1]); } for (let i = N; i >= 0; i--) { const q = A2(i, 1.12); ctx.lineTo(q[0], q[1]); } ctx.closePath(); ctx.fill(); }
        /* 底光：沿刀頭 2/3 放柔光貼圖 */
        ctx.globalCompositeOperation = 'screen'; for (let j = 0; j < 5; j++) { const i = Math.round(N * (0.35 + j * 0.16)), p = inn[Math.min(N, i)], q2 = out[Math.min(N, i)]; spr(ctx, C.T.gd, (p[0] + q2[0]) / 2, (p[1] + q2[1]) / 2, W * 3.2, W * 3.2, 0.3 * fade * (0.5 + j * 0.12)); }
        ctx.globalCompositeOperation = 'source-over';
        /* 本體：三層由內往外（內緣半透明 → 外緣實心淺藍），外緣清楚、內緣柔；沿長度分 8 段由尾到頭漸亮 */
        const band = (f0, f1, colF, aF) => { const SEG = 8; for (let j = 0; j < SEG; j++) { const i0 = Math.floor(j * N / SEG), i1 = Math.min(N, Math.floor((j + 1) * N / SEG) + 1), v = (j + 0.5) / SEG, al = aF(v) * fade; if (al < 0.01) continue;
            const A = (i, f) => { const o2 = out[i], n2 = inn[i]; return [o2[0] + (n2[0] - o2[0]) * f, o2[1] + (n2[1] - o2[1]) * f]; };
            ctx.fillStyle = 'rgba(' + colF(v) + ',' + al.toFixed(3) + ')'; ctx.beginPath(); let q0 = A(i0, f0); ctx.moveTo(q0[0], q0[1]); for (let i = i0 + 1; i <= i1; i++) { const q = A(i, f0); ctx.lineTo(q[0], q[1]); } for (let i = i1; i >= i0; i--) { const q = A(i, f1); ctx.lineTo(q[0], q[1]); } ctx.closePath(); ctx.fill(); } };
        band(0.5, 1, v => ramp(C, v * 0.6), v => 0.2 + 0.35 * v);
        band(0.16, 0.55, v => ramp(C, 0.25 + v * 0.7), v => 0.4 + 0.55 * v);
        band(0, 0.18, v => ramp(C, 0.55 + v * 0.45), v => 0.45 + 0.55 * v);
        if (x3) { /* 白熱亮芯（只在刀頭半段）＋筆觸紋理（沿弧的細亮線，長短不一） */
          band(0.02, 0.1, () => C.hot, v => v < 0.35 ? 0 : (v - 0.35) / 0.65 * 0.95);
          const A3 = (i, f) => { const o2 = out[i], n2 = inn[i]; return [o2[0] + (n2[0] - o2[0]) * f, o2[1] + (n2[1] - o2[1]) * f]; };
          ctx.lineCap = 'round'; for (const [f, v0, v1, al] of [[0.3, 0.2, 0.92, 0.5], [0.48, 0.38, 0.97, 0.38], [0.66, 0.12, 0.8, 0.3], [0.82, 0.5, 0.95, 0.22]]) { const i0 = Math.round(N * v0), i1 = Math.round(N * v1); ctx.strokeStyle = 'rgba(' + C.lite + ',' + (al * fade).toFixed(3) + ')'; ctx.lineWidth = Math.max(0.8, W * 0.035);
            ctx.beginPath(); const s0 = A3(i0, f); ctx.moveTo(s0[0], s0[1]); for (let i = i0 + 1; i <= i1; i++) { const q = A3(i, f); ctx.lineTo(q[0], q[1]); } ctx.stroke(); } }
        /* 刀頭光（只在掃過時） */
        if (u < dur + 2) { const p = P(hd, R - W * 0.25, cx, cy), a = 1 - cl((u - dur * 0.5) / (dur * 0.5 + 2), 0, 1); ctx.globalCompositeOperation = 'screen'; spr(ctx, C.T.gl, p[0], p[1], W * (2.2 + tier * 0.6), W * (2.2 + tier * 0.6), 0.75 * a); spr(ctx, C.T.mote, p[0], p[1], W * 0.9, W * 0.9, 0.8 * a); } }
      /* 碎光：刀身掃過後沿弧線剝落、往外飄 */
      ctx.globalCompositeOperation = 'screen';
      for (const m of M) { const t0 = dur * eo3(m.v) * 0.7 + (life - dur) * 0.35 * m.v, t = u - t0; if (t < 0 || t > m.l) continue; const q = t / m.l, a = o.a0 + span * m.v, p = P(a, R - W * 0.35 + m.dr * k * eo3(q) * 0.6, cx, cy), s = m.sz * k * (1 - q * 0.7);
        spr(ctx, C.T.mote, p[0], p[1] - m.up * k * q, s * 2, s * 2, 0.9 * (1 - ei2(q))); } });
    if (tier > 0 || o.lit) light(o.x, y, (o.r || 1) * 0.9, dur + 12, 0.28 + tier * 0.1, o.cy === undefined ? 0.55 : o.cy); }
  /* ---------- 直線劍氣（雙尖菱形，由中心往兩端長出） ---------- */
  /* r3.249.0：秘傳／奧義的直線刀氣改成一串普攻刀光（沿線排開、依序出現）；長槍水平的改成普攻突刺 */
  function qiArc(o) { const W = G.WFX, wd = G.WPN.curId(), w = W.WP[wd], R = (w && w.R) || 1.3, ang = o.ang || 0, ca = Math.cos(ang), sa = Math.sin(ang), k = K(o.y), z = o.z === undefined ? 0.55 : o.z;
    if (wd === 'yari' && Math.abs(Math.sin(ang)) < 0.3) { const f = ca >= 0 ? 1 : -1; W.spear({ x: o.x - f * o.len * 0.5 * k, y: o.y, f, cy: z, len: o.len, ns: 1 }); return {}; }
    const n = Math.max(1, Math.round(o.len / (R * 1.5))), seg = o.len / n;
    for (let i = 0; i < n; i++) { const u = (i + 0.5) / n - 0.5, go = () => W.arc({ x: o.x + ca * u * o.len * k, y: o.y + sa * u * o.len * k, cy: z, f: 1, free: 1, a0: -2.85, a1: -0.3, sq: 0.28, rot: ang, r: seg / 2, dur: 3 }, seg / 2); if (i && G.STORY && G.STORY.later) G.STORY.later(i, go); else go(); }
    if (o.motes) motes(o.x, o.y, z, Math.min(8, o.motes), { sp: 0.8, life: 20, rx: o.len * 0.3 }); return {}; }
  function qi(o) { if (G.WFX && G.WFX.hdx && G.WFX.hdx()) return qiArc(o); const C = cur, x3 = X3(); if (x3) o = Object.assign({}, o, { w: (o.w || 0.12) * 1.35 }); const y = o.y, k = K(y), dur = o.dur || 3, life = o.life || 14, L = o.len * k / 2, Wd = (o.w || 0.12) * k;
    add(life + 20, 'o', (ctx, u) => { const g = eo5(cl(u / dur, 0, 1)), fade = u <= dur ? 1 : cl(1 - (u - dur) / (life - dur), 0, 1), cx = o.x, cy = y - (o.z || 0.55) * k, hl = L * g, w = Wd * (0.25 + 0.75 * fade) * (o.pulse ? 0.85 + 0.15 * Math.sin(u * 0.6) : 1);
      if (fade > 0 && hl > 1) { ctx.translate(cx, cy); ctx.rotate(o.ang); ctx.globalCompositeOperation = 'screen'; for (const t of [-0.6, -0.2, 0.2, 0.6]) spr(ctx, C.T.gd, t * hl, 0, w * 5, w * 5, 0.35 * fade);
        ctx.globalCompositeOperation = 'source-over'; const lens = (hw, col, al) => { ctx.fillStyle = 'rgba(' + col + ',' + al.toFixed(3) + ')'; ctx.beginPath(); ctx.moveTo(-hl, 0); ctx.quadraticCurveTo(0, -hw * 2, hl, 0); ctx.quadraticCurveTo(0, hw * 2, -hl, 0); ctx.closePath(); ctx.fill(); };
        if (x3) lens(w * 1.7, C.ink, 0.5 * fade); lens(w, C.deep, 0.6 * fade); lens(w * 0.6, C.mid, 0.9 * fade); lens(w * 0.22, C.lite, 0.95 * fade); if (x3) lens(w * 0.08, C.hot, fade); }
    }, null);
    if (o.motes !== 0) c_mLine(o.x, y, o.z || 0.55, o.ang, o.len, o.motes || 8, dur + (life - dur) * 0.5); }
  function c_mLine(x, y, z, ang, len, n, delay) { const k = K(y); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n - 0.5; motes(x + Math.cos(ang) * t * len * k, y, z - Math.sin(ang) * t * len, 1, { sp: 0.6, life: 22, stag: delay }); } }
  /* ---------- 突刺光：尖錐由身前射出 ---------- */
  function stab(o) { if (G.WFX && G.WFX.norm()) return G.WFX.stab(o); if (G.WFX && G.WFX.mv && G.WFX.mv() && G.WPN.curId() === 'katana') return G.WFX.wstab(o);   /* r3.235.0：打刀招式的突刺（低探）改成水突刺 */ const C = cur, x3 = X3(); if (x3) o = Object.assign({}, o, { w: (o.w || 0.12) * 1.7, life: Math.round((o.life || 12) * 1.3) });   /* r3.172.0：突刺光加粗（踏步引刃、一息截隙原本只剩一條細線） */ const y = o.y, k = K(y), dur = o.dur || 3, life = o.life || 12;
    add(life + 4, 'o', (ctx, u) => { const ext = eo5(cl(u / dur, 0, 1)), fade = u <= dur ? 1 : cl(1 - (u - dur) / (life - dur), 0, 1), L = o.len * k * (0.25 + 0.75 * ext), b = L * 0.85 * ei2(1 - fade), w = (o.w || 0.12) * k * (0.4 + 0.6 * fade);
      if (fade <= 0) return; ctx.translate(o.x + o.f * 0.25 * k, y - (o.cy || 0.45) * k); ctx.scale(o.f, 1); ctx.rotate(o.ang || 0);
      ctx.globalCompositeOperation = 'screen'; for (const t of [0.35, 0.65, 0.92]) spr(ctx, C.T.gd, L * t, 0, w * 5, w * 4, 0.35 * fade);
      ctx.globalCompositeOperation = 'source-over'; const cone = (hw, col, al) => { ctx.fillStyle = 'rgba(' + col + ',' + al.toFixed(3) + ')'; ctx.beginPath(); ctx.moveTo(b, 0); ctx.quadraticCurveTo(b + (L - b) * 0.3, -hw, L, 0); ctx.quadraticCurveTo(b + (L - b) * 0.3, hw, b, 0); ctx.closePath(); ctx.fill(); };
      if (x3) cone(w * 1.7, C.ink, 0.5 * fade); cone(w, C.deep, 0.65 * fade); cone(w * 0.55, C.mid, 0.9 * fade); cone(w * 0.18, C.lite, fade); if (x3) cone(w * 0.07, C.hot, fade);
      if (u < dur + 2) { ctx.globalCompositeOperation = 'screen'; spr(ctx, C.T.mote, L, 0, w * 2.2, w * 2.2, 0.8); if (o.tip) spr(ctx, PAL.ember.T.gl, L, 0, w * 3.2, w * 3.2, 0.7); } });
    if (o.echo) for (let j = 1; j <= o.echo; j++) add(life * 0.6, 'o', (ctx, u) => { const d = u - j * 1.5; if (d < 0) return; const fade = 1 - d / (life * 0.6 - j * 1.5), L = o.len * k * (0.9 - j * 0.12), w = (o.w || 0.12) * k * 0.6; if (fade <= 0) return; ctx.translate(o.x + o.f * 0.25 * k, y - (o.cy || 0.45) * k + (j % 2 ? -1 : 1) * j * 0.05 * k); ctx.scale(o.f, 1); ctx.rotate(o.ang || 0);
      ctx.fillStyle = 'rgba(' + C.mid + ',' + (0.35 * fade).toFixed(3) + ')'; ctx.beginPath(); ctx.moveTo(L * 0.2, 0); ctx.quadraticCurveTo(L * 0.5, -w, L, 0); ctx.quadraticCurveTo(L * 0.5, w, L * 0.2, 0); ctx.fill(); });   // 殘槍：連刺的速度感
    motes(o.x + o.f * (o.len * 0.85 + 0.25) * k, y, o.cy || 0.45, 5, { ang: o.f > 0 ? 0 : Math.PI, spread: 0.5, sp: 1.3, life: 18 }); }
  /* ---------- 命中：柔光爆＋減速火花（淚滴形）＋殘留光點 ---------- */
  function burst(x, y, z, pw, ang) { const C = cur, x3 = X3(); const k = K(y), n = 3 + Math.round(pw * 3) + (x3 ? 4 : 0), SP = [];
    for (let i = 0; i < n; i++) { const a = ang !== undefined ? ang + rnd(-0.7, 0.7) : rnd(0, TAU), v = rnd(0.6, 1) * (0.8 + pw * 0.35); SP.push({ ca: Math.cos(a), sa: Math.sin(a), v, l: rnd(7, 11) + pw * 2 }); }
    add(16 + pw * 3, 'o', (ctx, u) => { const cy = y - z * k; const fq = cl(u / (5 + pw * 2), 0, 1); if (x3) under(ctx, C, x, cy, k * (0.9 + 0.4 * pw), k * (0.9 + 0.4 * pw), 0.42 * (1 - fq)); ctx.globalCompositeOperation = 'screen';
      spr(ctx, C.T.gm, x, cy, k * (0.45 + 0.25 * pw) * (0.6 + 0.6 * eo3(fq)), k * (0.45 + 0.25 * pw) * (0.6 + 0.6 * eo3(fq)), 0.8 * (1 - fq)); spr(ctx, C.T.mote, x, cy, k * 0.25 * (1 + pw * 0.3), 0, 0.9 * (1 - eo3(fq)));
      for (const p of SP) { const q = u / p.l; if (q > 1) continue; const d = p.v * k * 0.55 * eo3(q), sp = p.v * (1 - q), px = x + p.ca * d, py = cy - p.sa * d, L = k * 0.18 * sp + 2, Wd = k * 0.025 * (1 - q) + 0.8;
        ctx.globalCompositeOperation = 'source-over'; if (x3) { ctx.strokeStyle = 'rgba(' + C.ink + ',' + (0.6 * (1 - q)).toFixed(3) + ')'; ctx.lineWidth = 2; } ctx.fillStyle = 'rgba(' + mix(x3 ? C.hot : C.lite, C.mid, q) + ',' + (1 - q).toFixed(3) + ')'; ctx.beginPath(); ctx.moveTo(px + p.ca * Wd * 1.5, py - p.sa * Wd * 1.5);
        ctx.quadraticCurveTo(px - p.sa * Wd, py - p.ca * Wd, px - p.ca * L, py + p.sa * L); ctx.quadraticCurveTo(px + p.sa * Wd, py + p.ca * Wd, px + p.ca * Wd * 1.5, py - p.sa * Wd * 1.5); if (x3) ctx.stroke(); ctx.fill(); } });
    motes(x, y, z, 2 + Math.round(pw * 2), { sp: 0.8, life: 24 }); if (pw >= 2) light(x, y, 0.6 + pw * 0.25, 14, 0.35, z); }
  /* ---------- r3.170.0 地面刀痕：命中後留在地上 1.5 秒（深色細痕＋亮芯，慢慢淡掉） ---------- */
  function scar(x, y, f, pw) { const C = cur, k = K(y), L = k * (0.5 + 0.18 * pw), ang = rnd(-0.25, 0.25), ox = rnd(-0.15, 0.15) * k;
    add(90, 'g', (ctx, u, q) => { const g = eo5(cl(u / 3, 0, 1)), a = 1 - ei2(q); ctx.translate(x + ox, y + 0.04 * k); ctx.scale(f, 0.32); ctx.rotate(ang);
      const lens = (hw, col, al) => { ctx.fillStyle = 'rgba(' + col + ',' + al.toFixed(3) + ')'; ctx.beginPath(); ctx.moveTo(-L * g, 0); ctx.quadraticCurveTo(0, -hw * 2, L * g, 0); ctx.quadraticCurveTo(0, hw * 2, -L * g, 0); ctx.fill(); };
      lens(k * 0.05, '12,12,24', 0.55 * a); if (q < 0.35) lens(k * 0.02, C.lite, 0.9 * (1 - q / 0.35)); }); }
  /* ---------- 地面揚霧（取代衝擊圈）：霧團沿地面往外推開 ---------- */
  function puff(x, y, pw, life) { const C = cur; const k = K(y), n = 6 + Math.round(pw * 4), P = []; life = life || 34;
    for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(-0.2, 0.2); P.push({ ca: Math.cos(a), sa: Math.sin(a), v: rnd(0.7, 1) * (0.5 + pw * 0.4), s: rnd(0.5, 0.8) }); }
    add(life, 'o', (ctx, u, q) => { for (const p of P) { const d = p.v * k * eo3(q); spr(ctx, C.T.mist, x + p.ca * d, y + p.sa * d * 0.3 - k * 0.05, k * p.s * (0.7 + q), k * p.s * 0.5 * (0.7 + q), 0.32 * (1 - q) * Math.min(1, u / 2)); } });
    light(x, y, 0.8 + pw * 0.4, 18, 0.35 + pw * 0.08); motes(x, y, 0.1, 3 + pw * 2, { sp: 1, up: 0.4, life: 30, rx: 0.3 }); }
  function mist(x, y, R, life, a) { const C = cur; const k = K(y), P = []; for (let i = 0; i < 9; i++) P.push({ x: rnd(-1, 1) * R, y: rnd(-0.3, 0.3) * R, ph: rnd(0, TAU), s: rnd(0.9, 1.5) });
    add(life, 'o', (ctx, u) => { const e = Math.min(1, u / 10) * Math.min(1, (life - u) / 14); for (const p of P) spr(ctx, C.T.mist, x + (p.x + Math.sin(u * 0.03 + p.ph) * 0.15) * k, y + p.y * k * 0.4 - 0.2 * k, k * p.s * 1.8, k * p.s * 0.7, 0.2 * (a || 1) * e); }); }
  /* ---------- 聚氣：光點由外往刀上收（越來越快、越來越小） ---------- */
  function charge(x, y, z, life, n) { const C = cur; const k = K(y), P = []; for (let i = 0; i < (n || 12); i++) P.push({ a: rnd(0, TAU), r: rnd(0.7, 1.3), d: rnd(0, life * 0.4), s: rnd(0.05, 0.09) });
    add(life, 'o', (ctx, u, q) => { ctx.globalCompositeOperation = 'screen'; spr(ctx, C.T.gm, x, y - z * k, k * 0.5 * eo3(q), 0, 0.6 * q);
      for (const p of P) { const t = cl((u - p.d) / (life - p.d), 0, 1); if (t <= 0) continue; const rr = p.r * k * (1 - ei2(t)), px = x + Math.cos(p.a + t * 1.5) * rr, py = y - z * k + Math.sin(p.a + t * 1.5) * rr * 0.5; spr(ctx, C.T.mote, px, py, p.s * k * 2 * (1 - t * 0.5), 0, Math.min(1, t * 3)); } }); }
  /* ---------- 架勢：刀身亮起＋光點緩緩上飄（跟著主角） ---------- */
  function aura(life) { const C = cur, x3 = X3(); add(life, 'o', (ctx, u) => { const k = K(H.y), e = Math.min(1, u / 5) * Math.min(1, (life - u) / 6), p = 0.85 + 0.15 * Math.sin(u * 0.25), bx = H.x + H.face * 0.18 * k, by = H.y - 0.5 * k; ctx.globalCompositeOperation = 'screen';
      spr(ctx, C.T.gd, bx, by, k * 0.9 * p, k * 0.9 * p, 0.55 * e); spr(ctx, C.T.gl, bx, by, k * 0.3 * p, k * 0.3 * p, 0.6 * e);
      for (let i = 0; i < 6; i++) { const ph = ((u * 0.02 + i / 6) % 1), px = bx + Math.sin(i * 2.1 + u * 0.05) * 0.25 * k, py = by - ph * 0.7 * k; spr(ctx, C.T.mote, px, py, k * 0.09 * (1 - ph), 0, e * (1 - ph)); }
      if (x3) { ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = 'rgba(' + C.ink + ',' + (0.75 * e) + ')'; ctx.beginPath(); ctx.arc(H.x, H.y - 1.3 * k, 9, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(' + C.lite + ',' + (0.8 * e) + ')'; ctx.lineWidth = 1; ctx.stroke(); }   /* r3.172.0：「架」字加墨底圓牌，亮地面上看得見 */
      G.txt && G.txt('架', H.x, H.y - 1.28 * k, 11, 'rgba(' + (x3 ? C.hot : C.lite) + ',' + e + ')', 'center', G.FONT_S, 900); });
    add(life, 'g', (ctx, u) => { const k = K(H.y), e = Math.min(1, u / 5) * Math.min(1, (life - u) / 6); ctx.globalCompositeOperation = 'screen'; spr(ctx, C.T.gm, H.x, H.y, k * 1.3, k * 0.4, 0.35 * e); }); }
  /* ---------- 緩速：敵人腳下冰霧＋冰晶光點上飄（跟著敵人） ---------- */
  function frost(e, life) { if (G.WFX && G.WFX.mv && G.WFX.mv() && G.WPN.curId() === 'katana') return;   /* r3.235.0：打刀招式不再出冰晶 */ const C = cur; add(life, 'o', (ctx, u) => { if (!e || e.st === 'dead' || !G.E.includes(e)) return; const k = K(e.y), a = Math.min(1, u / 4) * Math.min(1, (life - u) / 10); ctx.globalCompositeOperation = 'screen'; spr(ctx, C.T.gd, e.x, e.y - 0.1 * k, k * 0.9, k * 0.3, 0.35 * a);
      for (let i = 0; i < 7; i++) { const ph = ((u * 0.025 + i / 7) % 1); spr(ctx, C.T.mote, e.x + Math.sin(i * 2.4) * 0.3 * k, e.y - ph * 0.9 * k, k * 0.07 * (1 - ph), 0, a * (1 - ph)); } }); }
  /* ---------- 雷：鋸齒漸細＋外暈；每 2 格重抖 ---------- */
  function bolt(x0, y0, x1, y1, life, w, br) { const C = cur, x3 = X3(); if (x3) w = (w || 3) * 1.8;   /* r3.173.0：雷光加粗＋墨邊＋白熱芯（原本細到看不見） */ const segs = 9, len = Math.hypot(x1 - x0, y1 - y0); let pts = null, seed = -1;
    add(life, 'o', (ctx, u, q) => { const sd = Math.floor(u / 2); if (sd !== seed || !pts) { seed = sd; pts = []; for (let i = 0; i <= segs; i++) { const t = i / segs, j = (i === 0 || i === segs) ? 0 : rnd(-1, 1) * len * 0.07; pts.push([x0 + (x1 - x0) * t + j, y0 + (y1 - y0) * t + j * 0.3]); } }
      const a = (u < 2 ? 1 : 1 - eo3(q)) * (0.75 + 0.25 * Math.sin(u * 2.3)); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.globalCompositeOperation = 'screen'; for (let i = 0; i < segs; i += 2) spr(ctx, C.T.gd, pts[i][0], pts[i][1], (w || 3) * 9, 0, 0.35 * a);
      ctx.globalCompositeOperation = 'source-over'; if (x3) { ctx.strokeStyle = 'rgba(' + C.ink + ',' + (0.55 * a).toFixed(3) + ')'; ctx.lineWidth = (w || 3) * 3.2; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i <= segs; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke(); }
      for (let i = 0; i < segs; i++) { const t = i / segs, lw = (w || 3) * (1.6 - t * 1.1); ctx.strokeStyle = 'rgba(' + C.mid + ',' + (0.8 * a).toFixed(3) + ')'; ctx.lineWidth = lw * 1.8; ctx.beginPath(); ctx.moveTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[i + 1][0], pts[i + 1][1]); ctx.stroke();
        ctx.strokeStyle = 'rgba(' + C.lite + ',' + a.toFixed(3) + ')'; ctx.lineWidth = lw * 0.6; ctx.beginPath(); ctx.moveTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[i + 1][0], pts[i + 1][1]); ctx.stroke();
        if (x3) { ctx.strokeStyle = 'rgba(' + C.hot + ',' + a.toFixed(3) + ')'; ctx.lineWidth = Math.max(1, lw * 0.22); ctx.beginPath(); ctx.moveTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[i + 1][0], pts[i + 1][1]); ctx.stroke(); } }
      if (br) for (let b = 1; b <= br; b++) { const i = Math.min(segs - 1, b * 3), p = pts[i], d = rnd(-1, 1) > 0 ? 1 : -1, ex = p[0] + d * len * 0.15, ey = p[1] + len * 0.1; ctx.strokeStyle = 'rgba(' + C.mid + ',' + (0.55 * a).toFixed(3) + ')'; ctx.lineWidth = (w || 3) * 0.5; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo((p[0] + ex) / 2 + rnd(-4, 4), (p[1] + ey) / 2); ctx.lineTo(ex, ey); ctx.stroke(); } }); }
  /* ---------- 刀鍔閃：拔刀／收刀那一點光 ---------- */
  function glint(x, y, z, sz, life) { const C = cur; const k = K(y); life = life || 10; add(life, 'o', (ctx, u, q) => { ctx.globalCompositeOperation = 'screen'; const e = u < 2 ? u / 2 : 1 - eo3(q), s = (sz || 0.35) * k;
      spr(ctx, C.T.gm, x, y - z * k, s * 2, s * 2, 0.6 * e); ctx.translate(x, y - z * k); ctx.rotate(0.4 + u * 0.05); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = 'rgba(' + C.lite + ',' + (0.95 * e).toFixed(3) + ')';
      for (const [L, W] of [[s, s * 0.09], [s * 0.6, s * 0.07]]) { ctx.beginPath(); ctx.moveTo(-L, 0); ctx.quadraticCurveTo(0, -W, L, 0); ctx.quadraticCurveTo(0, W, -L, 0); ctx.fill(); ctx.rotate(Math.PI / 2); } }); }
  /* ---------- 飛行月牙（實心漸細，給斷風等飛行劍氣） ---------- */
  function moonShape(ctx, x, y, R, f, al, k) { const C = cur; ctx.save(); ctx.translate(x, y); ctx.scale(f, 1); ctx.globalCompositeOperation = 'screen'; spr(ctx, C.T.gd, -R * 0.2, 0, R * 2.8, R * 2.8, 0.45 * al); ctx.globalCompositeOperation = 'source-over';
    const cres = (r, off, col, a) => { ctx.fillStyle = 'rgba(' + col + ',' + a.toFixed(3) + ')'; ctx.beginPath(); ctx.arc(0, 0, r, -1.25, 1.25); ctx.arc(-off, 0, r * 0.95, 1.2, -1.2, true); ctx.closePath(); ctx.fill(); };
    cres(R, R * 0.32, C.deep, 0.7 * al); cres(R * 0.98, R * 0.2, C.mid, 0.9 * al); cres(R * 0.97, R * 0.07, C.lite, al); ctx.restore(); }
  /* ---------- 命中回饋：打刀技／特技／秘傳 ---------- */
  /* ---------- 地裂（野太刀）：焦痕柔影＋3～5 道由中心長出的發光細裂縫（漸細實心，不是線），火光先退、焦痕後退 ---------- */
  const SCORCH = tex(64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(30,18,12,.55)'); r.addColorStop(0.6, 'rgba(30,18,12,.25)'); r.addColorStop(1, 'rgba(30,18,12,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  function crack(x, y, r, life, glow) { const C = cur, k = K(y), nB = 3 + Math.floor(rnd(0, 3)), B = []; life = life || 50;
    for (let i = 0; i < nB; i++) { const a = i / nB * TAU + rnd(-0.4, 0.4), L = r * rnd(0.5, 0.95), pts = [[0, 0]]; for (let j = 1; j <= 6; j++) { const t = j / 6, aa = a + rnd(-0.3, 0.3); pts.push([Math.cos(aa) * L * t, Math.sin(aa) * L * t]); } B.push(pts); }
    add(life, 'g', (ctx, u, q) => { const g = eo5(cl(u / 5, 0, 1)), dk = 1 - cl((q - 0.5) / 0.5, 0, 1), ga = (glow ? 1 : 0.8) * Math.min(1, u / 2) * (1 - eo3(cl(q * 1.3, 0, 1))) + 0.15 * dk;
      spr(ctx, SCORCH, x, y, r * k * 1.5, r * k * 0.5, 0.9 * dk * g);
      const poly = (pts, w0, col, al) => { const n = Math.max(2, Math.ceil(pts.length * g)), P = pts.slice(0, n), Lf = [], Rt = [];
        for (let i = 0; i < P.length; i++) { const p = P[i], q2 = P[Math.min(P.length - 1, i + 1)], p0 = P[Math.max(0, i - 1)], dx = q2[0] - p0[0], dy = q2[1] - p0[1], dl = Math.hypot(dx, dy) || 1, w = w0 * Math.pow(1 - i / P.length, 0.8), nx = -dy / dl * w, ny = dx / dl * w;
          Lf.push([x + (p[0] + nx) * k, y + (p[1] + ny) * k * 0.35]); Rt.push([x + (p[0] - nx) * k, y + (p[1] - ny) * k * 0.35]); }
        ctx.fillStyle = 'rgba(' + col + ',' + al.toFixed(3) + ')'; ctx.beginPath(); ctx.moveTo(Lf[0][0], Lf[0][1]); for (const p of Lf) ctx.lineTo(p[0], p[1]); for (let i = Rt.length - 1; i >= 0; i--) ctx.lineTo(Rt[i][0], Rt[i][1]); ctx.closePath(); ctx.fill(); };
      ctx.globalCompositeOperation = 'screen'; for (const P of B) for (let i = 1; i < P.length * g; i += 2) spr(ctx, C.T.gd, x + P[i][0] * k, y + P[i][1] * k * 0.35, k * 0.4, k * 0.2, 0.45 * ga);
      ctx.globalCompositeOperation = 'source-over'; for (const P of B) poly(P, 0.03, C.deep, 0.75 * ga); for (const P of B) poly(P, 0.016, C.mid, 0.95 * ga); for (const P of B) poly(P, 0.006, C.lite, ga); }); }
  /* ---------- 碎石：不規則塊狀，拋物線落地後淡出；受光面帶武器色 ---------- */
  function rocks(x, y, n, pw) { const C = cur, k = K(y), R = []; pw = pw || 1;
    for (let i = 0; i < n; i++) { const a = rnd(0.35, 2.8), v = rnd(0.6, 1) * (0.9 + pw * 0.5), sh = []; for (let j = 0; j < 5; j++) sh.push(rnd(0.6, 1)); R.push({ vx: Math.cos(a) * v * 0.04, vz: Math.sin(a) * v * 0.07, s: rnd(0.04, 0.08) * (0.8 + pw * 0.25), r0: rnd(0, TAU), vr: rnd(-0.3, 0.3), sh, ox: rnd(-0.2, 0.2) }); }
    add(40, 'o', (ctx, u, q) => { for (const p of R) { let t = u, z = p.vz * t - 0.0035 * t * t; const tl = p.vz / 0.0035 * 2; if (t > tl) { t = tl; z = 0; } const px = x + (p.ox + p.vx * t) * k, py = y - Math.max(0, z) * k, s = p.s * k, a = 1 - cl((q - 0.65) / 0.35, 0, 1);
        ctx.save(); ctx.translate(px, py); ctx.rotate(p.r0 + p.vr * t); ctx.beginPath(); for (let j = 0; j < 5; j++) { const an = j / 5 * TAU; ctx[j ? 'lineTo' : 'moveTo'](Math.cos(an) * s * p.sh[j], Math.sin(an) * s * p.sh[j] * 0.8); } ctx.closePath();
        ctx.fillStyle = 'rgba(72,58,48,' + a.toFixed(3) + ')'; ctx.fill(); ctx.fillStyle = 'rgba(' + C.mid + ',' + (0.55 * a * (1 - q)).toFixed(3) + ')'; ctx.beginPath(); ctx.moveTo(-s * 0.7, -s * 0.2); ctx.lineTo(0, -s * 0.75); ctx.lineTo(s * 0.6, -s * 0.3); ctx.closePath(); ctx.fill(); ctx.restore(); } }); }
  /* ---------- 火星：往上飄的光點（野太刀）---------- */
  function embers(x, y, z, n, o) { o = o || {}; motes(x, y, z, n, { sp: o.sp || 0.6, up: o.up || 1.2, life: o.life || 34, rx: o.rx || 0.25, sz: o.sz || 0.8, stag: o.stag }); }
  /* ---------- 葉片（薙刀）：雙色尖葉，翻轉、隨風飄、慢慢落下 ---------- */
  function leaves(x, y, z, n, o) { const C = cur, k = K(y), P = []; o = o || {}; const life = o.life || 40;
    for (let i = 0; i < n; i++) { const a = o.ang !== undefined ? o.ang + rnd(-(o.spread || 1), o.spread || 1) : rnd(0, TAU), v = rnd(0.4, 1) * (o.sp || 1); P.push({ x0: o.rx ? rnd(-o.rx, o.rx) : 0, z0: z + (o.rz ? rnd(-o.rz, o.rz) : 0), vx: Math.cos(a) * v, vz: Math.abs(Math.sin(a)) * v * 0.6 + 0.2, s: rnd(0.05, 0.09), r0: rnd(0, TAU), vr: rnd(-0.3, 0.3), ph: rnd(0, TAU), l: life * rnd(0.6, 1), d: o.stag ? rnd(0, o.stag) : 0, c2: Math.random() < 0.5 }); }
    add(life + (o.stag || 0), 'o', (ctx, u) => { for (const p of P) { const t = u - p.d; if (t < 0 || t > p.l) continue; const q = t / p.l, e = (1 - Math.exp(-t * 0.08)) / 0.08, px = x + (p.x0 + p.vx * e * 0.05 + Math.sin(t * 0.12 + p.ph) * 0.12) * k, pz = Math.max(0, p.z0 + p.vz * e * 0.04 - 0.004 * t) * k, s = p.s * k, fl = Math.cos(t * 0.25 + p.ph);
        ctx.save(); ctx.translate(px, y - pz); ctx.rotate(p.r0 + p.vr * t); ctx.scale(1, 0.35 + 0.65 * Math.abs(fl)); ctx.globalAlpha = 1 - q * q;
        ctx.fillStyle = 'rgba(' + (p.c2 ? C.mid : C.deep) + ',0.95)'; ctx.beginPath(); ctx.moveTo(-s, 0); ctx.quadraticCurveTo(0, -s * 0.55, s, 0); ctx.quadraticCurveTo(0, s * 0.55, -s, 0); ctx.fill();
        ctx.fillStyle = 'rgba(' + C.lite + ',0.8)'; ctx.beginPath(); ctx.moveTo(-s * 0.8, 0); ctx.quadraticCurveTo(0, -s * 0.12, s * 0.8, 0); ctx.quadraticCurveTo(0, s * 0.12, -s * 0.8, 0); ctx.fill(); ctx.restore(); } }); }
  /* ---------- 風壓：沿刀弧在地面的投影推開一圈塵霧（取代風切線） ---------- */
  function sweepDust(x, y, f, r, a0, a1, n, pw) { const k = K(y), N = n || 6; for (let i = 0; i < N; i++) { const a = a0 + (a1 - a0) * (i + 0.5) / N, px = x + Math.cos(a) * r * f * k, py = y + Math.sin(a) * r * 0.28 * k; puffAt(px, py, (pw || 1) * 0.35, i * 1.2, Math.cos(a) * f, Math.sin(a)); } }
  function puffAt(x, y, pw, d, dx, dy) { const C = cur, k = K(y); add(30 + d, 'o', (ctx, u) => { const t = u - d; if (t < 0) return; const q = Math.min(1, t / 30), m = eo3(q) * (0.5 + pw) * k; spr(ctx, C.T.mist, x + dx * m, y + dy * m * 0.3 - 0.05 * k, k * (0.6 + pw) * (0.6 + q), k * (0.3 + pw * 0.4) * (0.6 + q), 0.45 * (1 - q) * Math.min(1, t / 2)); }); }
  /* ---------- 命中回饋：打刀／野太刀全部招式（含普攻）用武器色 burst ---------- */
  const HSF = { light: [3, 0, 0.6], mid: [4, 2, 1], heavy: [7, 4, 2], hiden: [12, 7, 3] }, HSN = { light: 0, mid: 1, heavy: 2, hiden: 2 };
  const HNN = { light: [3, 1, 0], mid: [4, 2, 0], heavy: [8, 6, 0.04], hiden: [8, 6, 0.04] }, HNS = { light: [4, 2, 0], mid: [6, 3, 0.02], heavy: [10, 7, 0.05], hiden: [14, 10, 0.08] };   // 野太刀 [停頓格, 震動, 鏡頭推近比例]
  const HGN = { light: [2, 1], mid: [3, 2], heavy: [6, 4], hiden: [6, 4] }, HGS = { light: [3, 2], mid: [5, 3], heavy: [8, 5], hiden: [11, 7] };
  const HYN = { light: [1, 0], mid: [2, 0], heavy: [4, 2], hiden: [4, 2] }, HYS = { light: [2, 0], mid: [3, 1], heavy: [5, 3], hiden: [8, 5] };   // 和弓：精準、輕停頓
  const HLN = { light: [2, 0], mid: [3, 1], heavy: [5, 3], hiden: [5, 3] }, HLS = { light: [2, 1], mid: [4, 2], heavy: [7, 4], hiden: [10, 6] };   // 槍：俐落短停頓
  const WP = () => { const w = G.WPN.curId(); return w === 'katana' ? 'moon' : w === 'nodachi' ? 'ember' : w === 'naginata' ? 'gale' : w === 'yari' ? 'lance' : w === 'yumi' ? 'holy' : null; };
  const isNorm = () => !!(H.act && H.act.mvx && H.act.mvx.norm);
  const im0 = VX.impact; VX.impact = function (e, lv, kind, ang, col) { const A = H.act; if (A && A.mvx) G.KF.skT = G.t;   // 招式結束後才命中的飛行劍氣／延遲爆裂也算（2 秒內）
    const pn = WP(); if (!pn || !(A && A.mvx) && G.t - (G.KF.skT || -1e9) >= 120 || (kind !== 'cut' && kind !== 'pierce' && kind !== 'blunt' && !(pn === 'holy' && kind === 'arrow'))) return im0.apply(this, arguments);
    const k = K(e.y), z = (e.ratio || 1) * 0.5 + (e.lz || 0) / k;
    const norm = !!(A && A.mvx && A.mvx.norm), nod = pn === 'ember';
    if (pn === 'holy') { const F = (norm ? HYN : HYS)[lv] || (norm ? HYN.mid : HYS.mid); G.hitstop = Math.max(G.hitstop || 0, F[0]); SC.shake = Math.max(SC.shake || 0, F[1]); }
    else if (pn === 'lance') { const F = (norm ? HLN : HLS)[lv] || (norm ? HLN.mid : HLS.mid); G.hitstop = Math.max(G.hitstop || 0, F[0]); SC.shake = Math.max(SC.shake || 0, F[1]); }
    else if (pn === 'gale') { const F = (norm ? HGN : HGS)[lv] || (norm ? HGN.mid : HGS.mid); G.hitstop = Math.max(G.hitstop || 0, F[0]); SC.shake = Math.max(SC.shake || 0, F[1]); }   // 薙刀：中等停頓、重而沉的震動
    else if (nod) { const F = (norm ? HNN : HNS)[lv] || (norm ? HNN.mid : HNS.mid); G.hitstop = Math.max(G.hitstop || 0, F[0]); SC.shake = Math.max(SC.shake || 0, F[1]); if (F[2] && G.CAM && G.CAM.vis) G.CAM.vis *= 1 - F[2]; }   // 野太刀：重停頓、重震、鏡頭往前一推
    else if (norm) { G.hitstop = Math.max(G.hitstop || 0, HSN[lv] || 1); if (lv === 'heavy') SC.shake = Math.max(SC.shake || 0, 1); }   // 打刀普攻：沿用原本的輕停頓，只換色
    else { const f = HSF[lv] || HSF.mid; G.hitstop = Math.max(G.hitstop || 0, f[0]); if (f[1]) SC.shake = Math.max(SC.shake || 0, f[1]); }
    const pw = (HSF[lv] || HSF.mid)[2] * (norm ? 0.7 : 1) + (nod ? 0.6 : 0);
    e.flash = (e._vxf && G.playT - e._vxf < 8) ? 1 : 2; e._vxf = G.playT; if (PAL[pn]) { e._hf = norm && G.WFX && G.WFX.WP[G.WPN.curId()] ? { t: G.t, c: '255,250,240', k: 0.16, pw: 0.6, d: H.face } : { t: G.t, c: (pn === 'lance' || pn === 'holy') ? PAL[pn].deep : PAL[pn].mid, k: (pn === 'moon' || pn === 'ember') ? 1 : (pn === 'holy' && norm) ? 0.22 : 0.55, pw: Math.min(3, pw), d: H.face };   /* 淺色色盤（白金、金白）用深色、減半，不然妖怪整隻變白 */ if (!norm && kind === 'cut') use(pn, () => scar(e.x, e.y, H.face, pw)); }   /* r3.170.0：受擊反應（染色閃光＋壓扁回彈）＋地面刀痕 */
    if (norm && G.WFX && G.WFX.WP[G.WPN.curId()] && G.WFX.hit(e, z, pw)) { /* r3.227.0：普攻命中改主題碎光 */ }
    else if (pn === 'holy' && kind === 'arrow' && G.KF.pierce) { const f = H.face, kk = K(e.y); G.KF.pierce(e.x + f * 0.2 * kk * (e.ratio || 1), e.y - z * kk - (e.lz || 0), f, 0, norm ? 0.6 : Math.min(1.4, 0.7 + 0.25 * pw), ['70,44,10', '255,206,120', '255,252,240']); }   /* r3.190.0：和弓命中改成「射穿」的錐形金光與碎光（原本的羽毛扇拿掉） */
    else if (pn === 'lance' && G.KF.pierce) { const f = H.face, kk = K(e.y); G.KF.pierce(e.x + f * 0.28 * kk * (e.ratio || 1), (e.lz > 4 ? e.y - z * kk - e.lz : H.y - 0.55 * K(H.y) + (e.y - H.y) * 0.5), f, kind === 'pierce' ? 0 : -0.55, Math.min(1.5, 0.75 + 0.25 * pw)); }   /* r3.186.0：長槍刺擊改用「刺穿」表現（背後噴出錐形碎光） */
    else use(pn, () => { burst(e.x, e.y, z, pw, kind === 'pierce' ? (H.face > 0 ? 0 : Math.PI) : (H.face > 0 ? -0.4 : Math.PI + 0.4)); if (pn === 'lance' && kind === 'pierce') { const f = H.face; motes(e.x + f * 0.25 * K(e.y), e.y, z, norm ? 3 : 6, { ang: f > 0 ? 0 : Math.PI, spread: 0.35, sp: 1.8, life: 18 }); }   // 貫穿：碎光從敵人背後噴出
    if (pn === 'holy' && !norm) { glint(e.x, e.y, z, 0.42, 12); leaves(e.x, e.y, z, 3, { sp: 0.6, life: 40 }); }   /* r3.194.0：普攻命中不再加十字星與金羽 */   // 神聖：命中處十字星光＋金羽
    if (pn === 'gale') { leaves(e.x, e.y, z, norm ? 2 : 4, { sp: 0.8, life: 34 }); if (lv === 'heavy' || lv === 'hiden') puff(e.x, e.y, 0.5, 24); } if (nod) { embers(e.x, e.y, z * 0.6, norm ? 3 : 6); if (lv === 'heavy' || lv === 'hiden' || kind === 'blunt') { rocks(e.x, e.y, norm ? 3 : 6, 1.2); puff(e.x, e.y, 0.6, 24); } } }); };
  /* ---------- 轉接：打刀／野太刀出招時，舊元件（刀幕、突刺、衝擊環、斬痕、火花、裂地素材…）一律改畫成本模組的元件 ---------- */
  const heroFx = o => !!H.act && (o.x === undefined || Math.abs(o.x - H.x) < 9 * HH());
  function wrapVX(name, conv) { const f0 = VX[name]; if (!f0) return; VX[name] = function (o) { const pn = WP(); if (pn && o && typeof o === 'object' && heroFx(o)) { try { const r = use(pn, () => conv(o, pn)); if (r !== false) return r; } catch (x) { console.warn('kf conv', name, x); } } return f0.apply(this, arguments); }; }
  const Z = (o, d) => o.z !== undefined ? o.z / K(o.y) : d;
  wrapVX('ribbon', (o, pn) => { if (!(o.life > 0)) return {}; const nod = pn === 'ember', norm = isNorm();
    smear({ x: o.x, y: o.y, cy: o.cy === undefined ? 0.55 : o.cy, f: o.face || 1, r: o.r || 1.2, sq: o.sq === undefined ? 0.5 : o.sq, rot: o.rot || 0, a0: o.a0 === undefined ? -2.2 : o.a0, a1: o.a1 === undefined ? 0.9 : o.a1, w: (o.w || 0.32) * (nod ? 1.35 : 1.1), dur: nod ? Math.max(2, Math.round((o.sw || 5) * 0.6)) : Math.max(3, Math.round((o.sw || 5) * 0.9)), life: (o.life || 16) + (nod ? 12 : 3), trail: o.trail, tier: norm ? 0 : 1, motes: norm ? 3 : undefined });
    if (nod && !norm) embers(o.x + (o.face || 1) * (o.r || 1.2) * 0.6 * K(o.y), o.y, 0.4, 4); return {}; });
  /* 薙刀：刀光更厚、更慢（沉重）、殘留久；沿刀弧在地面推開風壓塵霧＋葉片 */
  const rib0 = VX.ribbon; VX.ribbon = function (o) { if (WP() === 'gale' && o && heroFx(o) && o.life > 0) { try { use('gale', () => { const norm = isNorm(), y = o.y, k = K(y), f = o.face || 1, a0 = o.a0 === undefined ? -2.4 : o.a0, a1 = o.a1 === undefined ? 1.1 : o.a1;
        smear({ x: o.x, y, cy: o.cy === undefined ? 0.55 : o.cy, f, r: o.r || 1.5, sq: o.sq === undefined ? 0.42 : o.sq, rot: o.rot || 0, a0, a1, w: (o.w || 0.34) * 1.35, dur: Math.max(4, Math.round((o.sw || 6) * 0.9)), life: (o.life || 16) + 14, trail: Math.max(o.trail || 2.6, 3), tier: norm ? 0 : 1, motes: 0 });
        sweepDust(o.x, y, f, (o.r || 1.5) * 0.95, a0, a1, norm ? 4 : 7, norm ? 0.6 : 1); leaves(o.x + f * (o.r || 1.5) * 0.5 * k, y, 0.5, norm ? 3 : 6, { sp: 1.2, life: 40, rx: 0.5 }); }); return {}; } catch (x) { console.warn('kf gale', x); } } return rib0.apply(this, arguments); };
  wrapVX('thrust', (o, pn) => { if (pn === 'lance' && G.KF.spear) { G.KF.spear(o); return {}; } if (pn === 'lance') { const norm = isNorm(); stab({ x: o.x, y: o.y, f: o.face || 1, len: o.len || 1.8, w: Math.max(0.17, (o.w || 0.2) * 1.25), cy: o.cy || 0.55, dur: Math.max(2, o.ext || 2), life: (o.life || 12) + 6, ang: o.ang, tip: 1, echo: norm ? 1 : 2 }); return {}; } stab({ x: o.x, y: o.y, f: o.face || 1, len: o.len || 1.6, w: Math.max(0.08, (o.w || 0.12) * 0.8), cy: o.cy || 0.5, dur: Math.max(2, o.ext || 3), life: o.life || 12, ang: o.ang }); return {}; });
  wrapVX('ring', (o, pn) => { if (pn === 'ember') puff(o.x, o.y, Math.min(2, (o.r1 || 1.4) * 0.6)); else light(o.x, o.y, o.r1 || 1.2, 16, 0.4); return {}; });
  wrapVX('cut', o => { qi({ x: o.x, y: o.y, z: o.z === undefined ? 0.55 : o.z, ang: o.ang || 0, len: (o.len || 0.7) * 1.15, w: Math.max(0.06, (o.w || 0.07) * 1.1), dur: 2, life: o.life || 12, motes: 2 }); return {}; });
  wrapVX('spark', (o, pn) => { const opt = { sp: (o.spd || 5) / 5, life: o.life || 18 }; if (o.ang !== undefined) { opt.ang = o.ang; opt.spread = o.spread || 0.9; } motes(o.x, o.y, Z(o, 0.5), Math.min(10, o.n || 6), opt); if (pn === 'ember') embers(o.x, o.y, Z(o, 0.5), 2); });
  wrapVX('glow', o => { glint(o.x, o.y, o.z === undefined ? 0.55 : o.z, Math.min(0.6, (o.r || 0.4) * 0.8), o.life || 8); });
  wrapVX('shard', (o, pn) => { if (pn === 'ember') rocks(o.x, o.y, Math.min(8, o.n || 6), 1); else motes(o.x, o.y, o.z || 0.55, o.n || 6, { sp: 1 }); });
  wrapVX('crack', (o, pn) => { if (pn !== 'ember') return false; crack(o.x, o.y, o.r || 1.2, o.life || 50); return {}; });
  wrapVX('debris2', (o, pn) => { rocks(o.x, o.y, Math.min(10, o.n || 6), o.spd || 1); });
  wrapVX('bolt', o => { bolt(o.x0, o.y0, o.x1, o.y1, o.life || 14, o.w || 3, o.br || 1); return {}; });
  wrapVX('beam', o => { light(o.x, o.y, 0.9, o.life || 16, 0.55, 1.2); embers(o.x, o.y, 0.3, 10, { up: 2.4, sp: 0.2, life: 30, rx: 0.15 }); return {}; });
  wrapVX('glyph', o => { light(o.x, o.y, o.r || 1, o.life || 40, 0.35); return {}; });
  wrapVX('streak', (o, pn) => { if (pn === 'lance') motes(o.x, o.y, o.cy || 0.55, Math.min(8, o.n || 5), { ang: o.ang !== undefined ? -o.ang : ((o.face || 1) > 0 ? Math.PI : 0), spread: 0.25, sp: 1.6, life: 14, rx: 0.3 }); return {}; });
  wrapVX('wind', (o, pn) => { if (pn !== 'gale') return false; leaves(o.x, o.y, (o.cy || 0.45), Math.min(8, (o.n || 4) + 2), { sp: 1.3, life: 36, rx: (o.r || 1.2) * 0.6, rz: 0.3 }); sweepDust(o.x, o.y, o.face || 1, (o.r || 1.2) * 0.9, -Math.PI, Math.PI, 6, 0.6); return {}; });
  wrapVX('smoke', (o, pn) => { if (pn !== 'gale' && pn !== 'ember') return false; puff(o.x, o.y, Math.min(1.5, (o.r || 0.2) * 4), 30); return {}; });
  (function f2() { if (!VX.s2) return G.WAIT(f2, 50); const s0 = VX.s2; VX.s2 = function (n, o) { const pn = WP() || (typeof n === 'string' && /^fx_crack/.test(n) && G.SLASHFX && G.SLASHFX.curEl() !== 'none' ? 'tama' : null); if (pn && o && heroFx(o) && typeof n === 'string') { try { const r = use(pn, () => {
        if (/^fx_crack/.test(n)) { crack(o.x, o.y, (o.k || 0.9) * 1.15, o.life || 40, /glow/.test(n)); return null; }
        if (n === 'fx_dust') { puff(o.x, o.y, Math.min(2, (o.k || 0.5) * 1.4)); return null; }
        if (n === 'fx_pillar') { light(o.x, o.y, 0.9, o.life || 16, 0.55, 1.2); embers(o.x, o.y, 0.3, 10, { up: 2.4, sp: 0.2, life: 30 }); return null; }
        if (/^fx_sigil/.test(n)) { light(o.x, o.y, (o.k || 0.5) * 1.6, o.life || 20, 0.4); return null; }
        if (n === 'fx_blast' && pn === 'holy') { burst(o.x, o.y, 0.3, 1 + (o.k || 0.5) * 2); light(o.x, o.y, (o.k || 0.5) * 2, 18, 0.5); return null; }
        return false; }); if (r !== false) return r; } catch (x) { console.warn('kf s2', x); } } return s0.apply(this, arguments); }; })();
  (function f3() { if (!VX.spr) return G.WAIT(f3, 50); const sp0 = VX.spr; VX.spr = function (o) { const pn = WP(); if (pn === 'lance' && o && heroFx(o)) { try { const k = K(o.y);
        if (o.n === 'fx_tier_yari_master' && G.KF.spear) { G.KF.spear({ x: o.x - (o.flip ? -1 : 1) * 1.6 * k, y: o.y, face: o.flip ? -1 : 1, len: 2.3, big: 1.2, needle: 1.2, shock: 1 }); return null; }
        if (o.n === 'fx_tier_yari_master') { use(pn, () => stab({ x: o.x - (o.flip ? -1 : 1) * 1.6 * k, y: o.y, f: o.flip ? -1 : 1, len: 2.4, w: 0.2, cy: 0.55, dur: 3, life: 16, tip: 1, echo: 2 })); return null; }
        if (o.n === 'heavy_quake') { use(pn, () => { puff(o.x, o.y, 1.4); light(o.x, o.y, 1.4, 20, 0.5); }); return null; } } catch (x) { console.warn('kf spr', x); } } return sp0.apply(this, arguments); }; })();
  const fl0 = VX.flash; VX.flash = function (n) { if (WP() && H.act && !(H.act.mvx && H.act.mvx.hiden)) return; return fl0.apply(this, arguments); };   // 全螢幕白閃只留給秘傳
  /* 首頁的雲（a/home2）染成指定色調後給招式背景用；第一次叫才下載，還沒好先回 null */
  const CLOUD = {}; function cloud(n, col) { const key = n + col, q = CLOUD[key]; if (q) return q.cv; const o = CLOUD[key] = { cv: null }, im = new Image(); im.onload = () => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = im.width; c.height = im.height; g.drawImage(im, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'destination-in'; g.drawImage(im, 0, 0); o.cv = c; }; im.src = 'a/home2/' + n + '.webp?v=' + G.VER; return null; }
  G.KF = { moonIm, cloud, scar, X3, tick: v => { clk += v; }, BL, T, PAL, mkT, use, mine, crack, rocks, embers, leaves, sweepDust, WP, spr, add, now, sky, smear, qi, stab, burst, light, motes, puff, mist, charge, aura, frost, bolt, glint, moonShape, eo3, eo5, K };
}));

/* ■ 112_nodachi
 * 依賴    : 111_katana_fx（G.KF）、92_lab（野太刀定義、秘傳組合動作 _comp）、109_katana（G.KT.ST 出手格）、110（G.KT.lift 浮空）。
 */
G.MOD(1110, '112_nodachi', (function () {
  'use strict';
/* ===== r3.549 野太刀資料搬入（逐字搬移；原本在 80_mv_blade.js、81_hiden.js、83_skills.js；順序同原本載入順序；各段自帶用到的小工具副本） ===== */
/* --- 原 80_mv_blade.js 野太刀段 --- */
try {
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H; if (!MV2 || !VX) return;
  const NC = { col: '255,205,130', edge: '255,248,225' };
  const nd = (c, o) => c.slash(Object.assign({ r: 1.45, w: 0.48, sq: 0.45, sw: 7, life: 18, col: NC.col, edge: NC.edge, a0: -2.3, a1: 1.0, trail: 2.6, shat: 10, ew: 1.4, arc: 2.4 }, o));
  const crack = (c, dx, r, col) => { const x = c.x + c.f * dx * c.hh; VX.crack({ x, y: c.y, r: r || 1.2, n: 9, col: col || '255,190,110' }); VX.ring({ x, y: c.y, r1: (r || 1.2) * 1.2, life: 16, col: '255,225,170' }); VX.shard({ x, y: c.y, z: 0.05, n: 9, col: '150,130,110' }); VX.smoke({ x, y: c.y, z: 4, n: 5, r: 0.2, life: 34, a: 0.35, col: '160,145,125' }); G.SC.shake = Math.max(G.SC.shake || 0, 5); };
  const mark = c => { c.a.mvx.hit = 1; MV2.onHit(c.a); };
  function delayLine(c, len, n, gap, m, col) { const x0 = c.x, y0 = c.y, f = c.f, k = c.hh;
    VX.custom((o, ctx) => { const a = 1 - o.t / o.life; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(' + col + ',' + 0.7 * a + ')'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x0, y0 - 0.5 * k); ctx.lineTo(x0 + f * len * k, y0 - 0.5 * k); ctx.stroke(); ctx.restore(); }, gap * n + 6, 'o');
    for (let i = 0; i < n; i++) c.later(gap * (i + 1), () => { const x = x0 + f * (i + 0.5) / n * len * k; VX.cut({ x, y: y0, z: 0.5, ang: (i % 2 ? 0.7 : -0.7), len: 0.9, w: 0.08, col: '255,255,255', glowC: col, life: 14 }); VX.spark({ x, y: y0, z: 0.5 * k, n: 5, spd: 4, col: '255,240,220' });
      c.hit({ shape: 'circle', x, y: y0, r: len / n * 0.75, m: m / n, lv: i === n - 1 ? 'mid' : 'light', kind: 'cut', skip: [] }); }); }
  /* ---------------- 野太刀 ---------------- */
  MV2.reg('nodachi', {
    advancing_weight: { n: '推進重心', cat: '起', T: 34, cx: 26, run(c, t) { if (t <= 12) { c.move(0.12, 0); H.inv = Math.max(H.inv, 1); } if (t % 4 === 0 && t < 12) c.ghost(14); if (t === 10) { nd(c, { m: 1.4, lv: 'mid' }); VX.smoke({ x: c.x, y: c.y, z: 4, n: 4, r: 0.2, life: 26, a: 0.3, col: '170,150,120' }); } } },
    side_path: { n: '側路', cat: '起', T: 32, cx: 24, run(c, t) { if (t <= 10) c.move(0.03, (G.IN.my || 0.6) * 0.08); if (t === 3) c.ghost(14); if (t === 11) nd(c, { m: 1.2, sq: 0.6, rot: 0.25 }); } },
    dawn_draw: { n: '破曉衝斬', cat: '起', T: 34, cx: 26, run(c, t) { if (t === 2) VX.glow({ x: c.x + c.f * 0.2 * c.hh, y: c.y, z: 0.5, r: 0.3, col: '255,230,170', life: 10 });
        if (t === 11) { VX.thrust({ x: c.x, y: c.y, face: c.f, len: 2.9, w: 0.12, cy: 0.5, ext: 2, life: 14, col: '255,215,150', edge: '255,250,230', lines: 4 }); c.hit({ shape: 'line', len: 2.9, w: 0.4, m: 1.4, lv: 'mid', kind: 'cut', cutAng: 0 }); VX.streak({ x: c.x + c.f * 1.2 * c.hh, y: c.y, face: c.f, len: 1.6, n: 4, life: 8, col: '255,240,210' }); } } },
    dragging_line: { n: '拖線', cat: '連', T: 40, cx: 32, run(c, t) { if (t > 4 && t <= 22) { c.move(0.09, 0); if (t % 2 === 0) VX.spark({ x: c.x + c.f * 0.9 * c.hh, y: c.y, z: 2, n: 2, ang: c.f > 0 ? Math.PI * 0.85 : Math.PI * 0.15, spread: 0.3, spd: 4, col: '255,190,110' });
          if (t % 6 === 0) c.hit({ shape: 'circle', x: c.x + c.f * 0.9 * c.hh, y: c.y, r: 0.6, m: 0.4, lv: 'light', kind: 'cut' }); }
        if (t === 5) VX.custom((o, ctx) => { const s = G.SC.depth(o.y), a = 1 - o.t / o.life; ctx.save(); ctx.strokeStyle = 'rgba(40,28,20,' + 0.6 * a + ')'; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(o.x0, o.y); ctx.lineTo(H.x + o.f * 0.9 * G.HERO_H * s, o.y); ctx.stroke(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,170,90,' + 0.5 * a + ')'; ctx.lineWidth = 1.2 * s; ctx.stroke(); ctx.restore(); }, 50, 'g', { x0: c.x + c.f * 0.9 * c.hh, y: c.y, f: c.f });
        if (t === 24) nd(c, { a0: 1.0, a1: -1.6, sq: 0.9, m: 0.9, lv: 'mid' }); } },
    low_ridge: { n: '焰掃', cat: '連', T: 34, cx: 27, run(c, t) { if (t === 9) { nd(c, { a0: -2.6, a1: 1.3, cy: 0.18, sq: 0.35, r: 1.55, m: 1.2, stun: 40, lv: 'mid', arc: 3 }); VX.smoke({ x: c.x + c.f * 0.6 * c.hh, y: c.y, z: 4, n: 5, r: 0.22, life: 28, a: 0.35, col: '170,150,120' }); } } },
    back_turn: { n: '滾輪斬', cat: '連', T: 36, cx: 29, run(c, t) { if (t === 8) nd(c, { a0: Math.PI, a1: -Math.PI * 1.02, shape: 'circle', hr: 1.55, sw: 9, life: 20, trail: 4.2, m: 1.25 }); } },
    retreat_peak: { n: '退峰', cat: '連', T: 34, cx: 27, run(c, t) { if (t > 8 && t <= 18) c.move(-0.09, 0); if (t === 10) c.ghost(14); if (t === 6) nd(c, { a0: 1.1, a1: -2.0, sq: 1, r: 1.35, m: 1.15, launch: 50, lv: 'mid' }); } },
    planted_break: { n: '掀岩', cat: '收', T: 40, cx: 34, run(c, t) { if (t === 1) VX.glow({ x: c.x, y: c.y, z: 0.6, r: 0.5, col: '255,210,140', life: 12 }); if (t === 14) { nd(c, { a0: -2.0, a1: 0.9, sq: 1, r: 1.4, m: 1.5, def: 20, lv: 'heavy' }); c.later(4, () => VX.shard({ x: c.x + c.f * 1.1 * c.hh, y: c.y, z: 0.55, n: 10, col: '210,200,190' })); } } },
    falling_ridge: { n: '落脊', cat: '收', T: 44, cx: 38, run(c, t) { if (t === 3) c.ghost(16); if (t > 3 && t <= 14) c.move(0.06, 0); if (t === 16) { nd(c, { a0: -2.2, a1: 0.95, sq: 1, r: 1.35, w: 0.55, m: 1.6, lv: 'heavy', sw: 5 }); c.later(3, () => crack(c, 1.0, 1.3)); } } },
    sinking_charge: { n: '沉步怒斬', cat: '收', T: 52, cx: 46, run(c, t) { if (t === 1) { VX.glyph({ x: c.x, y: c.y, r: 0.9, life: 26, col: '255,200,120', spin: 0.08 }); VX.custom((o, ctx) => { const s = G.SC.depth(H.y), k = G.HERO_H * s, q = o.t / o.life; ctx.save(); ctx.globalCompositeOperation = 'lighter';
            for (let i = 0; i < 14; i++) { const a = i * 0.45 + o.t * 0.12, r = (1 - q) * k * 1.1; ctx.fillStyle = 'rgba(255,205,130,' + (0.25 + 0.6 * q) + ')'; ctx.beginPath(); ctx.arc(H.x + Math.cos(a) * r, H.y - 0.55 * k + Math.sin(a) * r * 0.5, 2 * s, 0, 6.283); ctx.fill(); } ctx.restore(); }, 24, 'o'); }
        if (t === 25) { nd(c, { a0: -2.9, a1: 1.5, r: 1.85, w: 0.6, sw: 8, life: 22, trail: 3.4, m: 2.0, lv: 'heavy', arc: 3.0, hr: 1.95, shat: 14 }); c.later(5, () => { G.SC.shake = 6; VX.ring({ x: c.x, y: c.y, r1: 2.0, life: 18, col: '255,220,160' }); }); } } },
    long_line: { n: '長虹突貫', cat: '收', T: 40, cx: 34, run(c, t) { if (t === 10) { nd(c, { a0: -0.5, a1: 0.25, sq: 0.3, r: 2.9, w: 0.2, sw: 3, life: 14, m: 0 }); delayLine(c, 2.9, 4, 3, 1.6, '255,200,130'); } } },
    opening_brace: { n: '鐵山返', cat: '架', T: 36, cx: 30, run(c, t) { if (t === 2) VX.glow({ x: c.x + c.f * 0.3 * c.hh, y: c.y, z: 0.6, r: 0.45, col: '255,225,170', life: 10 }); if (t === 28) mark(c); },
      counter(c, e) { mark(c); VX.spark({ x: c.x + c.f * 0.4 * c.hh, y: c.y, z: 0.6 * c.hh, n: 12, spd: 6, col: '255,220,150' }); nd(c, { m: 1.7, lv: 'heavy', kb: 1.4 }); } }
  });
})();
} catch (e) { console.error('112_nodachi 原80野太刀段', e); }
/* --- 原 81_hiden.js 野太刀段 --- */
try {
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H, S = G.FN.depth; if (!MV2 || !VX) return;
  const rnd = G.FN.rnd;
  function intro(c, col, T) { VX.dim(T || 60, 0.5); VX.glow({ x: c.x, y: c.y, z: 0.6, r: 1.0, col, life: 14 }); VX.ring({ x: c.x, y: c.y, r1: 1.4, life: 16, col }); G.SC.shake = 3; }
  const big = (c, o) => c.hit(Object.assign({ lv: 'hiden' }, o));
  const ghostAt = (x, y, face, life, alpha) => { const u = G.WPN.unit && G.WPN.unit(), fr = G.heroFrame && G.heroFrame(); if (u && fr) G.FX.push({ k: 'ghost', u: u.key, fr, x, y, face, s: S(y) * G.WPN.actK(H.act && H.act.name), t: 0, life: life || 16 }); };
  function giantChop(c, x, y, col, r) { VX.ribbon({ x, y, face: c.f, a0: -2.0, a1: 0.9, sq: 1, r: r || 2.2, w: 0.75, cy: (r || 2.2) * 0.6, sw: 4, life: 22, col, edge: '255,255,255', trail: 2.6, shat: 16, ew: 2 });
    c.later(3, () => { VX.beam({ x: x + c.f * 0.6 * c.hh, y, w: 0.35, h: 4, life: 18, col }); VX.crack({ x: x + c.f * 0.6 * c.hh, y, r: 1.8, n: 12, col }); VX.ring({ x: x + c.f * 0.6 * c.hh, y, r1: 2.2, life: 20, col: '255,240,220' }); VX.shard({ x: x + c.f * 0.6 * c.hh, y, z: 0.05, n: 14, col: '150,130,110' }); VX.flash(2); G.SC.shake = 8; }); }
  const D = {};
  /* ---------------- 野太刀 ---------------- */
  const NA = '255,190,110';
  D.nodachi = [
    { id: 'n_tendan', n: '天斷', seq: ['dawn_draw', 'retreat_peak', 'falling_ridge'], hint: '破曉衝斬，退上峰頂，從天落下', clip: 'ultimate_tenchi_basic', T: 60,
      run(c, t) { if (t === 1) { intro(c, NA, 60); VX.beam({ x: c.x + c.f * 1.2 * c.hh, y: c.y, w: 0.06, h: 7, life: 22, col: '255,230,170' }); } if (t === 8) { ghostAt(H.x, H.y, H.face, 18); VX.streak({ x: c.x, y: c.y, ang: -1.57, face: 1, len: 2, n: 6, life: 10, cy: 1 }); }
        if (t === 22) { giantChop(c, c.x, c.y, NA, 2.6); c.later(4, () => { for (let i = 1; i <= 3; i++) VX.crack({ x: c.x + c.f * (0.8 + i * 0.9) * c.hh, y: c.y, r: 1.0, n: 7, col: NA, dir: c.f > 0 ? 0 : Math.PI }); big(c, { shape: 'line', len: 3.8, w: 0.7, m: 3.3, kind: 'cut', col: NA, hang: -1.4 }); }); } } },
    { id: 'n_guruma', n: '鬼斬車', seq: ['advancing_weight', 'back_turn', 'sinking_charge'], hint: '推進，翻滾輪斬，沉步重斬', clip: 'skill_daisharin_master', T: 60,
      run(c, t) { if (t === 1) intro(c, NA, 60); [[6, 1.4], [16, 1.7], [26, 2.05]].forEach(([f, r], i) => { if (t === f) { VX.ribbon({ x: c.x, y: c.y, face: c.f, a0: Math.PI, a1: -Math.PI * 1.02, sq: 0.42, r, w: 0.5 + i * 0.1, sw: 7, life: 16, col: NA, edge: '255,248,225', trail: 4.5, shat: 10, ew: 1.5 }); VX.wind({ x: c.x, y: c.y, r, n: 5, life: 16, col: '255,220,170', face: c.f, spin: 0.4 }); c.later(4, () => big(c, { shape: 'circle', r: r + 0.1, m: 0.8, kind: 'cut', lv: i < 2 ? 'heavy' : 'hiden' })); } });
        if (t === 36) { VX.ring({ x: c.x, y: c.y, r1: 3.0, life: 22, col: '255,220,160', lw: 0.12 }); VX.ring({ x: c.x, y: c.y, r1: 2.4, life: 18, col: '255,250,230' }); big(c, { shape: 'circle', r: 2.8, m: 0.9, kind: 'blunt', kb: 2.5 }); VX.flash(1); } } },
    { id: 'n_dangaku', n: '斷岳', seq: ['planted_break', 'dragging_line', 'falling_ridge'], hint: '掀起岩塊，拖刀，落脊', clip: 'skill_haousan_master', T: 58,
      run(c, t) { if (t === 1) intro(c, NA, 58); if (t === 10) { VX.glow({ x: c.x + c.f * 0.6 * c.hh, y: c.y, z: 0.1, r: 0.8, col: NA, life: 14 }); G.SC.shake = 4; }
        if (t > 12 && t <= 32 && t % 4 === 0) { const i = (t - 12) / 4, x = c.x + c.f * (0.6 + i * 0.75) * c.hh; VX.crack({ x, y: c.y, r: 0.9, n: 6, col: NA, dir: c.f > 0 ? 0 : Math.PI }); VX.glow({ x, y: c.y, z: 0.1, r: 0.5, col: NA, life: 10 }); VX.shard({ x, y: c.y, z: 0.05, n: 4, col: '150,130,110' }); big(c, { shape: 'circle', x, y: c.y, r: 1.05, m: 0.6, kind: 'blunt', lv: 'heavy' }); }
        if (t === 36) { const x = c.x + c.f * 4.3 * c.hh; for (let i = 0; i < 5; i++) VX.beam({ x: x + rnd(-0.5, 0.5) * c.hh, y: c.y + rnd(-0.2, 0.2) * c.hh, w: 0.18, h: rnd(1.2, 2.2), life: 22, col: NA }); VX.ring({ x, y: c.y, r1: 2.0, life: 18, col: '255,220,160' }); big(c, { shape: 'circle', x, y: c.y, r: 1.5, m: 1.5, kind: 'blunt', launch: 50 }); VX.flash(2); G.SC.shake = 8; } } },
    { id: 'n_haou', n: '霸王・崩', seq: ['low_ridge', 'advancing_weight', 'sinking_charge'], hint: '貼地掃火，推進，沉步重斬', clip: 'skill_haousan_master', T: 56,
      run(c, t) { if (t === 1) intro(c, NA, 56); if (t === 5) { VX.ribbon({ x: c.x, y: c.y, face: c.f, a0: -2.6, a1: 1.3, cy: 0.18, sq: 0.35, r: 1.6, w: 0.45, sw: 5, life: 14, col: NA, edge: '255,248,225' }); big(c, { shape: 'sector', r: 1.7, arc: 3, m: 0.8, kind: 'cut', lv: 'heavy', launch: 60 }); VX.shard({ x: c.x + c.f * 0.8 * c.hh, y: c.y, z: 0.05, n: 10, col: '150,130,110' }); }
        if (t > 10 && t <= 20) { c.move(0.12, 0); ghostAt(H.x, H.y, H.face, 12); }
        if (t === 22) VX.ribbon({ x: c.x, y: c.y, face: c.f, a0: -2.0, a1: 0.9, sq: 1, r: 1.6, w: 0.55, cy: 1.0, sw: 4, life: 16, col: NA, edge: '255,248,225', ew: 1.8 });
        if (t === 26) { big(c, { shape: 'circle', x: c.x + c.f * 0.8 * c.hh, y: c.y, r: 1.3, m: 1.4, kind: 'cut' }); [0, 5, 10].forEach((d, i) => c.later(d, () => { VX.ring({ x: c.x + c.f * 0.8 * c.hh, y: c.y, r1: 1.4 + i * 0.6, life: 16, col: '255,220,160', lw: 0.1 }); if (i === 2) { big(c, { shape: 'circle', x: c.x + c.f * 0.8 * c.hh, y: c.y, r: 2.4, m: 0.8, kind: 'blunt', kb: 2 }); } })); VX.crack({ x: c.x + c.f * 0.8 * c.hh, y: c.y, r: 1.6, n: 11, col: NA }); VX.flash(2); G.SC.shake = 8; } } },
    { id: 'n_yuuhi', n: '夕陽一文字', seq: ['side_path', 'long_line', 'dawn_draw'], hint: '側行，長虹突貫，破曉衝斬', clip: 'skill_zantetsu_master', T: 56,
      run(c, t) { if (t === 1) { intro(c, '255,150,80', 56); VX.custom((o, ctx) => { const a = Math.sin(Math.min(1, o.t / o.life) * 3.14) * 0.35; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const g = ctx.createLinearGradient(0, 0, 0, ctx.canvas.height); g.addColorStop(0, 'rgba(255,120,40,' + a + ')'); g.addColorStop(1, 'rgba(120,30,40,' + a * 0.8 + ')'); ctx.fillStyle = g; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore(); }, 56, 'g'); }
        if (t === 18) { VX.thrust({ x: c.x - c.f * 1.5 * c.hh, y: c.y, face: c.f, len: 10, w: 0.08, cy: 0.5, ext: 3, life: 26, col: '255,170,90', edge: '255,250,235', lines: 0 }); c.later(4, () => { for (let i = 0; i < 6; i++) c.later(i * 2, () => { const x = c.x + c.f * (0.6 + i * 1.3) * c.hh; VX.cut({ x, y: c.y, z: 0.5, ang: 0, len: 1.4, w: 0.1, col: '255,255,255', glowC: '255,150,80', life: 22 }); VX.spark({ x, y: c.y, z: 0.5 * c.hh, n: 6, spd: 5, col: '255,200,140' }); });
            big(c, { shape: 'line', back: 1.5, len: 8, w: 0.6, m: 3.0, kind: 'cut', col: '255,150,80', hang: 0 }); VX.flash(1); }); } } }
  ];
  MV2.hiden('nodachi', D.nodachi);
})();
} catch (e) { console.error('112_nodachi 原81野太刀段', e); }
/* --- 原 83_skills.js 野太刀段 --- */
try {
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H, HH = G.FN.hh, S = G.FN.depth; if (!MV2 || !VX) return;
  const TAU = 6.2832, rnd = G.FN.rnd, LV = G.FN.moveLv, BF = G.BUFF;
  const ND = { col: '255,205,130', edge: '255,248,225' };
  const rib = (c, P, o) => c.slash(Object.assign({ r: 1.2, w: 0.3, sq: 0.45, sw: 4, life: 14, a0: -2.2, a1: 0.9, trail: 2.2, shat: 7, lv: 'mid' }, P, o));
  const spin = (c, P, o) => rib(c, P, Object.assign({ a0: -Math.PI, a1: Math.PI * 1.03, sw: 7, life: 16, trail: 4.2, shape: 'circle', hr: (o.r || 1.3) + 0.15 }, o));
  const crack = (c, x, r, col) => { VX.crack({ x, y: c.y, r, n: 9, col }); VX.ring({ x, y: c.y, r1: r * 1.2, life: 16, col: '255,230,180' }); VX.shard({ x, y: c.y, z: 0.05, n: 9, col: '150,130,110' }); VX.smoke({ x, y: c.y, z: 4, n: 4, r: 0.2, life: 32, a: 0.35, col: '160,145,125' }); G.SC.shake = Math.max(G.SC.shake || 0, 5); };
  const field = (c, x, y, r, life, m, col, kind) => { const fire = /^255,1[0-4][0-9],/.test(col) && VX.burn2 && VX.frames2('fx_burn'); if (fire) VX.burn2({ x, y, r: r * 1.1, life });   // r3.37.0：火系場地改用燃燒地面素材
    return VX.custom((o, ctx) => { if (fire) return; const s = S(y), k = HH() * s, a = Math.min(1, o.t / 8) * Math.min(1, (o.life - o.t) / 20); ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let j = 0; j < 10; j++) { const an = j * 0.628 + o.t * 0.04, rr = r * k * (0.3 + 0.7 * ((j * 37) % 10) / 10), px = x + Math.cos(an) * rr, py = y + Math.sin(an) * rr * 0.38, h = (0.18 + 0.1 * Math.sin(o.t * 0.4 + j)) * k;
        const g = ctx.createLinearGradient(px, py, px, py - h); g.addColorStop(0, 'rgba(' + col + ',' + 0.8 * a + ')'); g.addColorStop(1, 'rgba(' + col + ',0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(px, py - h / 2, 0.07 * k, h / 2, 0, 0, TAU); ctx.fill(); } ctx.restore(); }, life, 'g',
    { step: (o, t) => { if (t % 30 === 15) c.hit({ shape: 'circle', x, y, r, m, lv: 'light', kind: kind || 'blunt', col }); } }); };
  function crescent(c, dy, ret) { const x0 = c.x, y0 = c.y + dy * c.hh, f = c.f, k = c.hh, sk = [], R = 7 * k; let back = false;
    VX.custom((o, ctx) => { const s = S(y0), kk = HH() * s, u = o.t / 22, d = ret ? (u <= 1 ? u : 2 - u) : u, px = x0 + f * Math.max(0.3, d) * R, a = Math.min(1, (o.life - o.t) / 6); ctx.save(); ctx.translate(px, y0 - 0.6 * kk); ctx.scale(f, 1); ctx.globalCompositeOperation = 'lighter';
      for (const [r, col, al] of [[0.75, '255,190,110', 0.3], [0.6, '255,215,150', 0.7], [0.5, '255,250,230', 1]]) { ctx.fillStyle = 'rgba(' + col + ',' + al * a + ')'; ctx.beginPath(); ctx.arc(0, 0, r * kk, -1.2, 1.2); ctx.arc(-0.25 * kk, 0, r * kk * 0.9, 1.15, -1.15, true); ctx.closePath(); ctx.fill(); } ctx.restore(); }, ret ? 44 : 22, 'o',
      { step: (o, tt) => { const u = tt / 22, d = ret ? (u <= 1 ? u : 2 - u) : u, px = x0 + f * Math.max(0.3, d) * R; if (ret && u > 1 && !back) { back = true; sk.length = 0; } c.hit({ shape: 'circle', x: px, y: y0, r: 0.75, m: 1.6, lv: 'mid', kind: 'cut', skip: sk }).forEach(e => sk.push(e)); if (tt % 2 === 0) VX.spark({ x: px, y: y0, z: 0.6 * k, n: 1, spd: 1, g: 0.03, col: '255,220,160', life: 12 }); } }); }
  const U = {};
  /* ================= 野太刀（琥珀） ================= */
  const nd = (c, o) => rib(c, ND, Object.assign({ r: 1.45, w: 0.48, sw: 7, life: 18, trail: 2.6, shat: 10, ew: 1.4, arc: 2.4 }, o));
  U.nodachi = {
    skill_daisharin: { n: '大車輪', kind: 'skill', T: 64, run(c, t) { const lv = LV(c), n = 4 + (lv >= 3 ? 2 : 0), gap = 8; for (let i = 0; i < n; i++) if (t === 4 + i * gap) { spin(c, ND, { r: 1.4, w: 0.45 + i * 0.02, m: 0.9, lv: i === n - 1 ? 'heavy' : 'mid', sw: 7, life: 14 }); VX.wind({ x: c.x, y: c.y, r: 1.4, n: 4, life: 14, col: '255,220,170', face: c.f, spin: 0.45 }); c.move(0.05, 0); }
        if (lv >= 5 && t === 6 + n * gap) { VX.ring({ x: c.x, y: c.y, r1: 2.4, life: 18, col: '255,225,160', lw: 0.12 }); c.hit({ shape: 'circle', r: 2.4, m: 0.8, lv: 'heavy', kind: 'blunt', kb: 2 }); G.SC.shake = 5; } } },
    skill_getsurin: { n: '月輪', kind: 'skill', T: 34, run(c, t) { const lv = LV(c); if (t === 8) { crescent(c, 0, lv >= 5); if (lv >= 3) c.later(6, () => crescent(c, 0.35, false)); nd(c, { a0: -2.0, a1: 0.9, sq: 0.8, rot: -0.3, m: 0 }); } } },
    skill_haousan: { n: '霸王斬', kind: 'skill', T: 64, run(c, t) { const lv = LV(c); if (t === 1) { VX.glyph({ x: c.x, y: c.y, r: 1.0, life: 32, col: '255,200,120', spin: 0.09 }); if (lv >= 3) c.inv(30); }
        if (t > 1 && t < 30 && t % 4 === 0) VX.spark({ x: c.x + rnd(-0.5, 0.5) * c.hh, y: c.y, z: 2, n: 1, ang: 1.57, spread: 0.2, spd: 3, g: -0.02, col: '255,210,140', life: 20 });
        if (t > 30 && t <= 40) { c.move(0.15, 0); c.ghost(14); } if (t === 40) nd(c, { a0: -2.2, a1: 0.95, sq: 1, r: 1.5, w: 0.62, sw: 4, m: 0 });
        if (t === 43) { const x = c.x + c.f * 0.9 * c.hh; crack(c, x, 1.4, '255,190,110'); VX.beam({ x, y: c.y, w: 0.3, h: 2.5, life: 14, col: '255,210,140' }); c.hit({ shape: 'circle', x, y: c.y, r: 1.15, m: 2.4, lv: 'heavy', kind: 'blunt', kb: 1.5 }); if (lv >= 5) field(c, x, c.y, 1.1, 120, 0.3, '255,140,60', 'shot'); } } },
    skill_zantetsu: { n: '斬鐵', kind: 'skill', T: 40, run(c, t) { const lv = LV(c); if (t === 3) VX.dim(20, 0.3);
        if (t === 10) { VX.thrust({ x: c.x - c.f * 0.4 * c.hh, y: c.y, face: c.f, len: 2.4, w: 0.03, cy: 0.55, ext: 1, life: 10, col: '255,240,210', edge: '255,255,255', lines: 0 }); c.ghost(10); }
        if (t === 16) { const x = c.x + c.f * 0.9 * c.hh; for (const a of [0, -0.9]) VX.cut({ x, y: c.y, z: 0.55, ang: a, len: 1.7, w: 0.08, col: '255,255,255', glowC: '255,200,130', life: 24 }); VX.shard({ x, y: c.y, z: 0.55, n: 10, col: '230,230,240' });
          c.hit({ shape: 'sector', r: 1.6, arc: 2, m: 2.6, lv: 'heavy', kind: 'cut', ign: lv >= 3 ? 80 : 50, cutAng: 0 }); VX.flash(1); } } },
    special_backline: { n: '轉背截路', kind: 'skill', T: 34, run(c, t) { const lv = LV(c); if (t === 4) { H.face = -H.face; c.a.face0 = H.face; } if (t === 8) { nd(c, { a0: -2.4, a1: 1.1, r: 1.4, w: 0.45, m: 1.6, stun: lv >= 5 ? 60 : 0 }); if (lv >= 3) BF.add('dr', 20, 120); } } },
    special_break: { n: '蓄勢破守', kind: 'skill', T: 42, run(c, t) { const lv = LV(c); if (t === 1) VX.glow({ x: c.x, y: c.y, z: 0.7, r: 0.6, col: '255,210,140', life: 14 }); if (t === 14) { nd(c, { a0: -2.0, a1: 0.9, sq: 1, r: 1.4, m: 1.8, def: lv >= 3 ? 30 : 20, lv: 'heavy' });
          c.later(4, () => { const x = c.x + c.f * 1.0 * c.hh; VX.shard({ x, y: c.y, z: 0.6, n: 12, col: '200,205,220' }); VX.custom((o, ctx) => { const s = S(c.y), k = HH() * s, q = o.t / o.life; ctx.save(); ctx.translate(x, c.y - 0.7 * k); ctx.globalAlpha = 1 - q; ctx.strokeStyle = '#dfe6f2'; ctx.lineWidth = 2 * s; for (const sg of [-1, 1]) { ctx.save(); ctx.translate(sg * q * 0.3 * k, q * 0.2 * k); ctx.rotate(sg * q * 0.5); ctx.beginPath(); ctx.moveTo(0, -0.25 * k); ctx.lineTo(sg * 0.18 * k, -0.15 * k); ctx.lineTo(sg * 0.15 * k, 0.15 * k); ctx.lineTo(0, 0.28 * k); ctx.stroke(); ctx.restore(); } ctx.restore(); }, 20, 'o'); }); } } },
    special_drawline: { n: '拔刀貫線', kind: 'skill', T: 40, run(c, t) { const lv = LV(c), D = lv >= 3 ? 4.5 : 3; if (t === 8) { const x0 = c.x, y0 = c.y, f = c.f, k = c.hh;
          VX.custom((o, ctx) => { const a = Math.min(1, o.t / 4); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,215,150,' + 0.8 * a + ')'; ctx.lineWidth = 1.5 + (o.t > 24 ? 3 : 0); ctx.setLineDash([8, 5]); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + f * D * k, y0); ctx.stroke(); ctx.restore(); }, 30, 'g');
          const go = () => { for (let i = 0; i < 4; i++) { const x = x0 + f * (i + 0.5) / 4 * D * k; VX.cut({ x, y: y0, z: 0.4, ang: i % 2 ? 0.8 : -0.8, len: 1.0, w: 0.08, col: '255,255,255', glowC: '255,200,130', life: 16 }); } VX.ribbon({ x: x0, y: y0, face: f, a0: -0.3, a1: 0.15, sq: 0.25, r: D, w: 0.15, sw: 3, life: 12, col: ND.col, edge: ND.edge, cy: 0.4 }); c.hit({ shape: 'line', x: x0, y: y0, len: D, w: 0.45, m: 1.6, lv: 'heavy', kind: 'cut' }); };
          c.later(30, go); if (lv >= 5) c.later(46, go); } } },
    special_leave: { n: '長刃離陣', kind: 'skill', T: 38, run(c, t) { const lv = LV(c), D = lv >= 3 ? 1.5 : 1.0; if (t === 6) { nd(c, { a0: -2.4, a1: 1.2, r: 1.5, w: 0.45, m: 1.4 }); c.a.mvx.p = [c.x, c.y]; } if (t > 9 && t <= 21) c.move(-0.12 * D, 0); if (t % 3 === 0 && t > 9 && t < 21) c.ghost(14);
        if (lv >= 5 && t === 24) { const [x, y] = c.a.mvx.p; VX.ring({ x, y, r1: 1.4, life: 16, col: '255,220,160', lw: 0.1 }); c.hit({ shape: 'circle', x, y, r: 1.2, m: 0.8, lv: 'heavy', kind: 'blunt', kb: 1.5 }); } } },
    ultimate_tenchi: { n: '天地一刀', kind: 'ult', T: 96, run(c, t) { const lv = LV(c), k = c.hh, x = c.x + c.f * 1.6 * k;
        if (t === 1) { MV2.intro(c, '255,200,120', 90); c.a.mvx.x = x; } const X = c.a.mvx.x;
        if (t === 6) { MV2.ghostAt(H.x, H.y, H.face, 20); VX.streak({ x: c.x, y: c.y, ang: -1.57, face: 1, len: 2.5, n: 8, life: 12, cy: 1.2, col: '255,240,210' }); }
        if (t === 14) VX.custom((o, ctx) => { const s = S(c.y), kk = HH() * s, a = Math.sin(Math.min(1, o.t / o.life) * 3.14); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,240,200,' + a + ')'; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(X - 0.3 * kk, c.y - 7 * kk); for (let i = 1; i < 8; i++) ctx.lineTo(X + (i % 2 ? 0.25 : -0.25) * kk, c.y - (7 - i * 0.5) * kk); ctx.stroke(); ctx.restore(); }, 26, 'o');   // 天裂
        if (t === 30) { VX.ribbon({ x: X - c.f * 0.6 * k, y: c.y, face: c.f, a0: -1.8, a1: 0.7, sq: 1, r: 3.2, w: 0.9, cy: 2.6, sw: 4, life: 24, col: '255,205,130', edge: '255,255,255', trail: 2.4, shat: 18, ew: 2.4 }); }
        if (t === 34) { VX.beam({ x: X, y: c.y, w: 0.5, h: 7, life: 22, col: '255,210,140' }); crack(c, X, 2.0, '255,190,110'); VX.flash(2); G.SC.shake = 9; c.hit({ shape: 'circle', x: X, y: c.y, r: lv >= 3 ? 2.34 : 1.8, m: 1.6, lv: 'hiden', kind: 'cut', cutAng: -1.4 }); }
        if (t === 46) { VX.ribbon({ x: X - c.f * 3 * k, y: c.y, face: c.f, a0: -0.25, a1: 0.25, sq: 0.25, r: 6, w: 0.3, cy: 0.3, sw: 3, life: 18, col: '255,205,130', edge: '255,255,255' }); for (let i = 0; i < 6; i++) VX.crack({ x: X + (i - 3) * 0.9 * k, y: c.y, r: 0.8, n: 5, col: '255,190,110', dir: 0 }); c.hit({ shape: 'line', x: X - c.f * 3 * k * (lv >= 3 ? 1.3 : 1), y: c.y, len: lv >= 3 ? 7.8 : 6, w: lv >= 3 ? 0.78 : 0.6, m: 1.4, lv: 'hiden', kind: 'cut', cutAng: 0 }); VX.flash(1); G.SC.shake = 7;
          if (lv >= 5) { BF.add('crit', 20, 300); if (G.NDSF) G.NDSF(c, X); } } } }
  };
  for (const w in U) MV2.U[w] = Object.assign(MV2.U[w] || {}, U[w]);
})();
} catch (e) { console.error('112_nodachi 原83野太刀段', e); }
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H, SC = G.SC, HH = G.FN.hh, S = G.FN.depth, TAU = 6.2832, rnd = G.FN.rnd;
  if (!MV2 || !VX) return;
  const KF = () => G.KF, E = fn => G.KF.use('ember', fn), NC = '255,185,100';
  const ST = c => (G.KT && G.KT.ST ? G.KT.ST(c) : Math.round(c.a.T * 0.5)), LV = G.FN.moveLv, stop = G.FN.hitstop, shake = G.FN.shake;
  /* r3.182.0：出刀前半拍，刀的起點先亮一下並留一小段拖光（重量感） */
  const pre = (c, o) => E(() => { const k = c.hh, a = o.a0 === undefined ? -2.2 : o.a0, r = (o.r || 1.45) * k, x = (o.x === undefined ? c.x : o.x) + Math.cos(a) * r * c.f, z = (o.cy === undefined ? 0.55 : o.cy) - Math.sin(a) * (o.r || 1.45) * (o.sq === undefined ? 0.6 : o.sq); KF().glint(x, c.y, Math.max(0.1, z), 0.3, 6); KF().embers(x, c.y, Math.max(0.1, z), 2, { up: 0.3, sp: 0.3, life: 12 }); });
  const sm = (c, o) => { pre(c, o || {}); return sm0(c, o); };
  const sm0 = (c, o) => E(() => KF().smear(Object.assign({ x: c.x, y: c.y, f: c.f, cy: 0.55, r: 1.45, sq: 0.6, rot: 0, a0: -2.2, a1: 0.95, w: 0.65, dur: 3, life: 26, tier: 1 }, o)));   // 慢－快－慢：掃過 3 格、殘留久
  const smash = (x, y, pw) => { VX.dim(5, 0.55); if (G.CAM && G.CAM.vis) G.CAM.vis *= 1 - 0.03 * pw; shake(6 + pw * 2); stop(6 + pw * 3); };   // 衝擊格：背景瞬間壓暗、鏡頭推近、重停頓
  const hit = (c, o) => c.hit(Object.assign({ shape: 'sector', r: 1.5, arc: 2.4, m: 1.0, lv: 'mid', kind: 'cut', col: NC }, o)) || [];
  const lift = (e, h) => G.KT && G.KT.lift && G.KT.lift(e, h);
  const alive = e => e && e.st !== 'dead' && G.E.includes(e);
  /* 地面一排悶燒火星（標出即將斬開的線）：x0 起往 f 方向 L 身高 */
  function fuse(x0, y, f, L, life) { const k = HH() * S(y); E(() => { for (let i = 0; i < Math.round(L * 2.5); i++) KF().embers(x0 + f * (0.4 + i * 0.4) * k, y, 0.05, 1, { up: 0.5, sp: 0.15, life: 26, stag: i * 1.5 }); KF().add(life, 'g', (ctx, u) => { const a = Math.min(1, u / 8) * Math.min(1, (life - u) / 6);
      ctx.globalCompositeOperation = 'screen'; for (let i = 0; i < L * 3; i++) KF().spr(ctx, KF().PAL.ember.T.gd, x0 + f * (0.4 + i / 3) * k, y, k * 0.45, k * 0.14, 0.35 * a * (0.7 + 0.3 * Math.sin(u * 0.3 + i))); }); }); }
  /* ---------- 招式補強 ---------- */
  const DM = {
    long_line: { run(c, t) { const R = ST(c); if (t !== R) return; sm(c, { a0: -1.2, a1: 0.75, sq: 0.2, cy: 0.5, r: 2.6, w: 0.32, dur: 4, trail: 1.8 }); E(() => { KF().qi({ x: c.x + c.f * 2.2 * c.hh, y: c.y, z: 0.5, ang: 0, len: 4.6, w: 0.08, dur: 3, life: 18, motes: 6 }); KF().scar && KF().scar(c.x + c.f * 2.2 * c.hh, c.y, c.f, 2); }); shake(5);   /* r3.194.0：收招的份量——一道 4.6 身高長的焰色斬線＋地面刀痕 */ const x0 = c.x, y = c.y, f = c.f, k = c.hh;   // 遠距直斬：壓得很扁的長月牙
        c.later(18, () => { for (let i = 0; i < 4; i++) c.later(i * 2, () => E(() => { const x = x0 + f * (0.8 + i * 0.6) * k; KF().qi({ x, y, z: 0.35, ang: rnd(-0.4, 0.4), len: 0.9, w: 0.07, dur: 2, life: 12, motes: 2 }); KF().embers(x, y, 0.2, 3); }));
          c.hit({ shape: 'line', x: x0, y, len: 3.2, w: 0.4, m: 1.6, lv: 'heavy', kind: 'cut', col: NC }); }); } },
    opening_brace: { run(c, t) { if (t === 2) E(() => { KF().aura(28); KF().glint(c.x + c.f * 0.5 * c.hh, c.y, 0.9, 0.5, 14); KF().embers(c.x, c.y, 0.3, 6, { sp: 0.5, up: 1.2, life: 30 }); KF().light(c.x, c.y, 1.1, 28, 0.4, 0.5); });   /* r3.194.0：開架補刀身寒光與升起的火星 */ if (t === 28) c.a.mvx.hit = 1; },
      counter(c) { c.a.mvx.hit = 1; E(() => { KF().burst(c.x + c.f * 0.35 * c.hh, c.y, 0.65, 1.5, c.f > 0 ? 0.3 : Math.PI - 0.3); KF().embers(c.x + c.f * 0.35 * c.hh, c.y, 0.6, 6); }); sm(c, { a0: -2.0, a1: 0.9, r: 1.5, w: 0.6 }); hit(c, { m: 1.7, lv: 'heavy', kb: 1.4 }); } }
  };
  /* ---------- 技・特技 ---------- */
  function flyMoon(c, dy, ret, m) { const x0 = c.x, y0 = c.y + dy * c.hh, f = c.f, k = c.hh, sk = [], R = 7 * k, L = ret ? 44 : 22; let back = false;
    VX.custom((o, ctx) => { const kk = HH() * S(y0), u = o.t / 22, d = ret ? (u <= 1 ? u : 2 - u) : u, px = x0 + f * Math.max(0.3, d) * R, a = Math.min(1, (o.life - o.t) / 6) * Math.min(1, (o.t + 1) / 3);
        E(() => KF().moonShape(ctx, px, y0 - 0.6 * kk, 0.62 * kk, back ? -f : f, a, kk)); }, L, 'o',
      { step: (o, tt) => { const u = tt / 22, d = ret ? (u <= 1 ? u : 2 - u) : u, px = x0 + f * Math.max(0.3, d) * R; if (ret && u > 1 && !back) { back = true; sk.length = 0; }
          c.hit({ shape: 'circle', x: px, y: y0, r: 0.75, m: m || 1.6, lv: 'mid', kind: 'cut', skip: sk, col: NC }).forEach(e => sk.push(e)); if (tt % 2 === 0) E(() => KF().embers(px - f * 0.3 * k, y0, 0.6, 1, { up: 0.6, sp: 0.3, life: 20 })); } }); }
  const DU = {
    skill_getsurin: { run(c, t) { const lv = LV(c); if (t === 8) { flyMoon(c, 0, lv >= 5); if (lv >= 3) c.later(6, () => flyMoon(c, 0.35, false)); sm(c, { a0: -2.0, a1: 0.9, sq: 0.8, rot: -0.3, r: 1.4, w: 0.5 }); } } },
    special_break: { run(c, t) { const lv = LV(c), F = ST(c); if (t !== F) return; sm(c, { a0: -2.1, a1: 0.95, sq: 1, rot: 0.15, r: 1.5, w: 0.6, tier: 2 }); const T2 = lv >= 5 ? 360 : 180, hs = hit(c, { m: 1.8, def: lv >= 3 ? 30 : 20, lv: 'heavy' });
        hs.forEach(e => { e.db = e.db || {}; e.db.defT = T2; E(() => { KF().rocks(e.x, e.y, 7, 1); KF().embers(e.x, e.y, (e.ratio || 1) * 0.6, 6); });
          VX.custom((o, ctx) => { if (!alive(e) || !(e.db && e.db.defT > 0)) { o.t = o.life; return; } const s = S(e.y), y = e.y - (e.ratio || 1) * 1.2 * HH() * s; VX.draw2 && VX.draw2(ctx, 'fx_ico_guard', 0, e.x, y, 0.35, { a: 0.9 }); }, T2, 'o',
            { step: (o, tt) => { if (tt % 24 === 0 && alive(e)) E(() => KF().embers(e.x, e.y, (e.ratio || 1) * 0.7, 2, { up: -0.3, sp: 0.4, life: 22 })); } }); }); } },   // 碎甲：火星從身上剝落往下掉
    special_drawline: { run(c, t) { const lv = LV(c), D = lv >= 3 ? 4.5 : 3, F = ST(c); if (t !== F) return; sm(c, { a0: -0.5, a1: 0.4, sq: 0.3, r: 1.6, w: 0.42, dur: 3 }); const x0 = c.x, y0 = c.y, f = c.f, k = c.hh;
        fuse(x0, y0, f, D, lv >= 5 ? 78 : 62);
        const go = () => { E(() => { KF().qi({ x: x0 + f * (D / 2 + 0.4) * k, y: y0, z: 0.4, ang: 0, len: D + 0.6, w: 0.1, dur: 3, life: 18, motes: 6 }); KF().light(x0 + f * (D / 2 + 0.4) * k, y0, D * 0.6, 20, 0.5); });
          for (let i = 0; i < 5; i++) c.later(i * 2, () => E(() => { const x = x0 + f * (0.6 + i * D / 5) * k; KF().burst(x, y0, 0.35, 1.2, rnd(0, TAU)); KF().embers(x, y0, 0.1, 3); }));
          c.hit({ shape: 'line', x: x0, y: y0, len: D + 0.4, w: 0.45, m: 1.6, lv: 'heavy', kind: 'cut', col: NC }); };
        c.later(60, go); if (lv >= 5) c.later(76, go); } }
  };
  /* r3.182.0 長刃離陣：原本幾乎沒有特效 → 大斬後拖刀後撤（刀尖在地上拉出火星與焦痕），落地時反手甩出一道月牙刀氣（Lv5 落地震波照舊） */
  DU.special_leave = { run(c, t) { const lv = LV(c), D = lv >= 3 ? 1.4 : 1.0, F = Math.max(4, Math.round(c.a.T * 0.2)), k = c.hh;
      if (t === F) { sm(c, { a0: -2.3, a1: 1.1, sq: 0.7, rot: -0.3, r: 1.6, w: 0.6, tier: 1 }); hit(c, { m: 1.4 }); shake(3); }
      if (t > F && t <= F + 12) { c.move(-D / 12, 0); H.hop = Math.sin((t - F) / 12 * Math.PI) * 0.3 * k; E(() => { KF().embers(c.x + c.f * 0.9 * k, c.y, 0.02, 2, { up: 0.9, sp: 0.5, life: 18 }); if (t % 3 === 0) KF().scar && KF().scar(c.x + c.f * 0.9 * k, c.y, c.f, 1); }); }
      if (t === F + 13) { H.hop = 0; E(() => KF().puff(c.x, c.y, 0.8)); sm(c, { a0: 1.0, a1: -1.6, sq: 0.5, r: 1.4, w: 0.45 }); flyMoon(c, 0, false, 1.0);
        if (lv >= 5) { E(() => { KF().puff(c.x, c.y, 1.6); KF().rocks(c.x, c.y, 6, 1.4); }); c.hit({ shape: 'circle', r: 1.2, m: 0.8, lv: 'heavy', kind: 'blunt', kb: 1.5, col: NC }); shake(5); } } } };
  /* ---------- 秘傳（三段演出；機制、傷害同原版） ---------- */
  const DH = {
    n_tendan(c, t, C) { const [r1, r2, r3] = C.rel, k = c.hh, m = c.a.mvx;
      if (t === 2) E(() => KF().charge(c.x + c.f * 0.2 * k, c.y, 0.6, Math.max(6, r1 - 2), 14));
      if (t === r1) { sm(c, { a0: 1.2, a1: -1.6, sq: 1, r: 2.0, w: 0.7, cy: 0.65 }); stop(4); shake(4); c.hit({ shape: 'line', len: 2.2, w: 0.5, m: 0.8, lv: 'mid', kind: 'cut', col: NC }); }
      if (t > r1 && t < r3) { const u = (t - r1) / (r3 - r1); if (t < r2) c.move(-0.03, 0); H.hop = Math.sin(u * Math.PI) * 0.7 * k; }
      if (t === Math.round((r1 + r3) / 2)) { m.tx = c.x + c.f * 1.2 * k; E(() => { KF().glint(m.tx, c.y, 3.2, 0.5, 18); KF().qi({ x: m.tx, y: c.y, z: 2.2, ang: Math.PI / 2, len: 2.4, w: 0.04, dur: 4, life: 14, motes: 0 }); }); }   // 預兆：目標上方先亮一道細光
      if (t === r3) { H.hop = 0; const x = c.x + c.f * 1.2 * k; sm(c, { a0: -2.0, a1: 1.0, sq: 1.15, rot: 0.05, r: 3.4, w: 1.35, dur: 4, life: 34, tier: 2, cy: 1.35, hold: 420 });   /* r3.863.0：從天上一刀到底，刀光完整一彎 */
        smash(x, c.y, 2); c.later(2, () => E(() => { KF().crack(x, c.y, 2.2, 80, true); KF().rocks(x, c.y, 16, 2.4); KF().puff(x, c.y, 2); KF().embers(x, c.y, 0.2, 16, { up: 2.6, sp: 0.3, life: 40 }); KF().light(x, c.y, 2.2, 30, 0.7, 0.6); shake(8); }));
        c.hit({ shape: 'circle', x, y: c.y, r: 1.6, m: 3.0, lv: 'hiden', kind: 'cut', col: NC }); } },
    n_guruma(c, t, C) { const [r1, r2, r3] = C.rel;
      if (t < r1) c.move(0.05, 0); if (t === r1) { sm(c, { a0: -2.45, a1: 0.95, sq: 1, r: 1.9, w: 0.75, cy: 0.65 }); stop(5); shake(5); hit(c, { m: 0.8 }); }
      const ring = (R, w, dur) => sm(c, { a0: Math.PI, a1: -Math.PI * 1.04, sq: 0.36, r: R, w, dur, life: dur + 12, cy: 0.45, trail: 5.6, tier: 2 });
      if (t === r2) { ring(1.7, 0.55, 7); c.hit({ shape: 'circle', r: 1.5, m: 1.0, lv: 'mid', kind: 'cut', col: NC }); }
      if (t > r2 && t < r3 + 14 && t % 3 === 0) E(() => KF().embers(c.x, c.y, 0.4, 2, { rx: 1.2, up: 0.8, sp: 0.6, life: 24 }));
      for (let i = 0; i < 3; i++) if (t === r3 + i * 6) { ring(1.9 + i * 0.6, 0.65 + i * 0.25, 6 - i); c.hit({ shape: 'circle', r: 1.7, m: 0.9, lv: i === 2 ? 'hiden' : 'heavy', kind: 'cut', col: NC });
        if (i === 2) { smash(c.x, c.y, 2); } if (i === 2) E(() => { KF().puff(c.x, c.y, 2.2); KF().light(c.x, c.y, 2.2, 26, 0.6, 0.5); KF().rocks(c.x, c.y, 8, 1.5); shake(7); }); } },
    n_dangaku(c, t, C) { const [r1, r2, r3] = C.rel, m = c.a.mvx, k = c.hh;
      if (t === r1) { const x = c.x + c.f * 0.6 * k; E(() => { KF().crack(x, c.y, 0.9, r3 - r1 + 30); KF().puff(x, c.y, 0.8); }); c.hit({ shape: 'circle', x, y: c.y, r: 1.0, m: 0.8, lv: 'mid', kind: 'blunt', col: NC }); }
      if (t > r1 && t < r3) { c.move(0.068, 0); if (t % 3 === 0) { const x = c.x + c.f * 0.7 * k; (m.pts = m.pts || []).push([x, c.y]); E(() => { KF().crack(x, c.y, 0.55, r3 - t + 34); KF().embers(x, c.y, 0.05, 2, { up: 0.6 }); }); } }
      if (t === r3) { sm(c, { msk: 'M09', a0: -2.1, a1: 0.9, sq: 1, rot: 0.15, r: 1.7, w: 0.65, tier: 2 }); (m.pts || []).forEach(([x, y], i) => c.later(i * 2, () => { E(() => { KF().crack(x, y, 0.8, 40, true); KF().rocks(x, y, 3, 1.2); KF().embers(x, y, 0.1, 4, { up: 1.8 }); KF().light(x, y, 0.9, 16, 0.5); });
          c.hit({ shape: 'circle', x, y, r: 0.7, m: 0.56, lv: 'heavy', kind: 'blunt', col: NC }); })); smash(c.x, c.y, 1.5); } },
    n_haou(c, t, C) { const [r1, r2, r3] = C.rel, k = c.hh;
      if (t === r1) { sm(c, { a0: -2.7, a1: 1.0, sq: 0.3, cy: 0.35, r: 2.1, w: 0.7 }); stop(4); E(() => KF().puff(c.x + c.f * k, c.y, 0.8)); hit(c, { m: 0.8, r: 1.6 }).forEach(e => lift(e, 0.8)); }   // 擊浮
      if (t > r1 && t < r2) c.move(0.05, 0); if (t === r2) { sm(c, { a0: 1.1, a1: -2.0, sq: 1, r: 2.1, w: 0.8, cy: 0.65 }); stop(5); hit(c, { m: 0.8 }).forEach(e => lift(e, 1.1)); }
      if (t > r2 + 8 && t <= r3) { const u = (t - r2 - 8) / (r3 - r2 - 8); H.hop = t === r3 ? 0 : (u < 0.35 ? Math.sin(u / 0.35 * Math.PI / 2) : u < 0.85 ? 1 : 1 - Math.pow((u - 0.85) / 0.15, 2)) * 1.7 * k; }   /* r3.863.0：高高躍起，空中停住 */
      if (t === r2 + 1) E(() => KF().charge(c.x + c.f * 0.2 * k, c.y, 0.9, Math.max(6, r3 - r2 - 1), 20));
      if (t === r3) { const x = c.x + c.f * 1.3 * k; sm(c, { a0: -2.1, a1: 1.05, sq: 1.1, r: 3.3, w: 1.75, dur: 4, life: 34, tier: 2, cy: 1.2, hold: 420 });
        smash(x, c.y, 2.5); c.later(2, () => E(() => { KF().crack(x, c.y, 2.4, 80, true); KF().rocks(x, c.y, 16, 2.4); for (let i = 0; i < 3; i++) c.later(i * 6, () => E(() => KF().puff(x, c.y, 1 + i * 0.6))); KF().light(x, c.y, 2.4, 30, 0.7, 0.5); shake(8); }));
        c.hit({ shape: 'circle', x, y: c.y, r: 1.8, m: 3.0, lv: 'hiden', kind: 'blunt', kb: 2, col: NC }); } },
    n_yuuhi(c, t, C) { const [r1, r2, r3] = C.rel, m = c.a.mvx, k = c.hh;
      if (t < r1) c.move(0, (G.IN.my || 0.6) * 0.04); if (t === r1) { sm(c, { a0: 1.1, a1: -2.0, sq: 1, r: 1.9, w: 0.7, cy: 0.6 }); stop(4); shake(3); }
      if (t === r2) { m.x0 = c.x; m.y0 = c.y; m.f = c.f; const life = r3 - r2 + 40;
        KF().add(life, 'g', (ctx, u) => { const a = Math.min(1, u / 10) * Math.min(1, (life - u) / 16); ctx.setTransform(1, 0, 0, 1, 0, 0); const W = ctx.canvas.width, Hh = ctx.canvas.height, g = ctx.createLinearGradient(0, 0, 0, Hh);   // 背景轉夕陽色（只染地面層，角色不染）
          g.addColorStop(0, 'rgba(255,120,50,' + (0.28 * a).toFixed(3) + ')'); g.addColorStop(0.6, 'rgba(200,80,40,' + (0.16 * a).toFixed(3) + ')'); g.addColorStop(1, 'rgba(90,30,20,' + (0.12 * a).toFixed(3) + ')'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, Hh); });
        fuse(c.x, c.y, c.f, 5, r3 - r2 + 6); }
      if (t === r3 && m.x0 !== undefined) { const { x0, y0, f } = m; G.SLASHFX.free({ x: x0 + f * 2.7 * k, y: y0, f, a0: -2.75, a1: -0.4, sq: 0.075, rot: 0, r: 5.4, w: 0.62, wx: 1, cy: 0.3, dur: 3, trail: 2.6, tier: 2, hold: 720, back: 0, h0: 0.03, pk: 0.5, solo: 0, f0: 0.85 });   /* r3.863.0：橫跨畫面、不斷開的一刀 */
        E(() => { KF().light(x0 + f * 2.7 * k, y0, 3, 26, 0.6, 0.55); });   // 一刀橫斷：5.8 身高雙尖劍氣（中間厚 0.6 身高）
        for (let i = 0; i < 8; i++) c.later(i * 2, () => E(() => { const x = x0 + f * (0.6 + i * 0.6) * k; KF().burst(x, y0, 0.55, 1.5, rnd(0, TAU)); KF().embers(x, y0, 0.5, 3); }));
        c.hit({ shape: 'line', x: x0, y: y0, len: 5.2, w: 0.55, m: 3.0, lv: 'hiden', kind: 'cut', col: NC }); smash(x0, y0, 2); } }
  };
  /* ====================== r3.181.0 秘傳演出重做（機制、傷害照舊，外加演出層） ======================
   * 野太刀＝慢、重、一刀定生死：蓄力時畫面沉入黑暗、鏡頭推近；出刀瞬間拉遠＋強震，看到整片地面被劈開。主色赤金配黑。 */
  const shot = (c, x, y, up, zoom, T, n) => MV2.mx.cam(c, x, y, up, zoom, n === undefined ? 9 : n, T);   /* 運鏡共用 77_moves */
  /* 晚霞：用首頁的雲（a/home2），染成夕陽色。[圖, 色調, 離圓心多高, 寬, 左右位置, 飄多快, 濃淡, 左右翻]（長度都以落日半徑為 1） */
  const CLB = [['drift', '#ffb070', -0.5, 1.5, 0.75, 0.0014, 0.8, 0], ['haze', '#ff9a5c', -0.2, 1.7, -0.75, 0.0022, 0.9, 1], ['cirrus', '#f07a4c', 0.16, 3.7, 0.1, 0.0016, 0.95, 0], ['saddle', '#c9553c', 0.52, 2.1, -1.05, 0.0024, 0.95, 1], ['roll', '#b3473a', 0.62, 2.5, 0.85, 0.002, 1, 0], ['horizon', '#8f3434', 0.92, 5.6, 0, 0.0012, 1, 0]];
  const dusk = () => { for (const [n, col] of CLB) KF().cloud(n, col); };
  /* 落日：赤紅大圓盤＋晚霞薄雲（畫在人物後面） */
  function sun(x, y, R) { KF().sky((ctx, u, a) => { ctx.globalCompositeOperation = 'screen'; const h = ctx.createRadialGradient(x, y, R * 0.7, x, y, R * 2.4); h.addColorStop(0, 'rgba(255,120,40,' + 0.5 * a + ')'); h.addColorStop(1, 'rgba(200,40,10,0)'); ctx.fillStyle = h; ctx.fillRect(x - R * 2.4, y - R * 2.4, R * 4.8, R * 4.8);
      ctx.globalCompositeOperation = 'source-over'; const g = ctx.createLinearGradient(0, y - R, 0, y + R); g.addColorStop(0, 'rgba(255,214,130,' + a + ')'); g.addColorStop(0.55, 'rgba(250,120,50,' + a + ')'); g.addColorStop(1, 'rgba(190,40,25,' + a + ')'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fill();
      for (const [n, col, dy, w, dx, sp, al, fl] of CLB) { const c = KF().cloud(n, col); if (!c) continue; const W = w * R, Hh = W * c.height / c.width; ctx.save(); ctx.translate(x + (dx + u * sp) * R, y + dy * R); if (fl) ctx.scale(-1, 1); ctx.globalAlpha = al * a; ctx.drawImage(c, -W / 2, -Hh / 2, W, Hh); ctx.restore(); } }); }
  /* 岩柱（r3.876.0）：手繪的「地槍」（一根岩柱從地裡鑽出來、最後碎掉）和「大地奔流」（一大叢岩塊）；原本是程式畫的黑色石板。
   * h 高（人高）、wd 粗細、lean 歪多少；R.cut＝被斬斷的那一刻（之後才碎） */
  const RKT = '206,192,186', LX = (n, x, y, o) => !!(G.AFX && G.AFX.lv && G.AFX.lv(n, x, y, o));   /* 手繪特效（129 AFX.lv）；圖還沒到＝false */
  function rockUp(R, x, y, h, o) { o = o || {}; const k = HH() * S(y), back = y < H.y - 1, life = 100, big = !!o.big, sq = o.sq || 0.62; let cut = -1;
    VX.custom((q, c2) => { const A = G.AFX; if (!A) return; const u = q.t; if (R.cut && cut < 0) cut = u; let fi = 2 + Math.floor(u / 1.6), jx = 0; if (fi > 8) { fi = 8 + (Math.floor(u / 7) % 2 ? 1 : 0); jx = u < 16 ? Math.sin(u * 2.4) * 0.02 * k : 0; } if (cut >= 0) fi = 11 + Math.floor((u - cut) / 4.6); if (fi > 15) return;
      const dr = () => { if (big) A.fr('fx_lv', 'rock', fi - 2, x + jx, y, { size: h * 1.25 * k, by: 'w', anc: 'o', flip: o.f < 0, tint: RKT }); else A.fr('fx_lv', 'pil', fi - 2, x + jx, y, { size: h * k / sq, by: 'h', sy: sq, anc: 'o', ang: o.lean || 0, flip: o.f < 0, tint: RKT }); }; if (G.GLR && G.GLR.sharp) G.GLR.sharp(y, 1, dr); else dr(); }, life, back ? 'g' : 'o', back ? { up: y } : undefined); }
  /* 地裂線：從 x0 往 f 方向 L 身高，一路裂開噴火 */
  function rift(c, x0, y, f, L, m) { const k = c.hh, n = Math.round(L / 0.7); for (let i = 0; i < n; i++) c.later(i, () => E(() => { const x = x0 + f * i * 0.7 * k; KF().crack(x, y, 0.9, 70, true); KF().embers(x, y, 0.1, 4, { up: 2.6, sp: 0.3, life: 34 }); if (i % 2 === 0) KF().rocks(x, y, 3, 1.6); KF().light(x, y, 1, 18, 0.5);
      if (m) for (const e of G.E) if (e.st !== 'dead' && !e._rf && Math.hypot(e.x - x, (e.y - y) * 1.5) < 0.8 * k) { e._rf = 1; G.hitN(c.a, () => G.damageOni(e, m * c.mul, false)); setTimeout(() => { e._rf = 0; }, 600); } })); }
  const DH0 = Object.assign({}, DH);
  const init = (c, T, dim) => { const m = c.a.mvx; if (m.cin) return false; m.cin = 1; VX.dim(T, dim); E(() => KF().light(c.x, c.y, 3, T, 0.3)); return true; };
  DH.n_tendan = function (c, t, C) { const [r1, , r3] = C.rel, k = c.hh, T = c.a.T;
    if (init(c, T + 20, 0.92)) { shot(c, c.x + c.f * 0.8 * k, c.y, 0.8, 1.35, r1 + 4); }
    DH0.n_tendan(c, t, C);
    if (t === r1 + 5) { MV2.mx.cam(c, () => [c.x + c.f * 0.7 * k, c.y, 0.9 + (H.hop || 0) / k * 0.75], 0, 0, 1.45, 14, r3 - r1); sun(c.x + c.f * 0.7 * k, c.y - 2.5 * k, 1.6 * k); }   /* 躍上高空：鏡頭抬高拉遠，背後一輪落日 */
    if (t > r1 && t < r3) { const u = (t - r1) / (r3 - r1); H.hop = Math.sin(Math.min(1, u * 1.25) * Math.PI / 2) * 1.7 * k * (u > 0.86 ? (1 - u) / 0.14 : 1); if (u > 0.5 && u < 0.86 && t % 2 === 0) G.hitstop = Math.max(G.hitstop || 0, 2); }   /* 空中定格半拍，再急降 */
    if (t === r3) { rift(c, c.x + c.f * 1.2 * k, c.y, c.f, 6.5, 0.8); shake(12); } };
  DH.n_guruma = function (c, t, C) { const [r1, r2, r3] = C.rel, k = c.hh, T = c.a.T;
    if (init(c, T + 34, 0.9)) MV2.mx.cam(c, () => [c.x + c.f * 0.5 * k, c.y, 0.6], 0, 0, 1.25, undefined, T);
    if (t < r1 && t % 2 === 0) E(() => KF().embers(c.x - c.f * 0.9 * k, c.y, 0.02, 2, { up: 0.8, sp: 0.5, life: 16 }));   /* 拖刀火星 */
    DH0.n_guruma(c, t, C);
    if (t >= r2 && t < r3 + 12) { c.move(0.045, 0); for (const e of G.E) if (e.st !== 'dead' && !e.boss && !e.bb) { const d = Math.hypot(e.x - c.x, (e.y - c.y) * 1.5); if (d < 2.6 * k && d > 0.8 * k) { e.x += (c.x - e.x) * 0.07; e.y += (c.y - e.y) * 0.07; } } }   /* 一路往前推，把妖怪捲進來 */
    if (t === r2 + 8) { E(() => KF().smear({ x: c.x, y: c.y, f: -c.f, cy: 0.5, r: 1.75, sq: 0.36, a0: Math.PI, a1: -Math.PI * 1.04, w: 0.5, dur: 6, life: 20, trail: 5.6, tier: 2 })); c.hit({ shape: 'circle', r: 1.7, m: 0.6, lv: 'heavy', kind: 'cut', col: NC }); shake(4); }
    if (t === r3 + 12) { for (const e of G.E) if (e.st !== 'dead' && !e.boss && Math.hypot(e.x - c.x, (e.y - c.y) * 1.5) < 2.2 * k) { const sd = e.x >= c.x ? 1 : -1; e.kb = sd * 0.62 * k / (e.ratio || 1); lift(e, 1.5); G.hitN(c.a, () => G.damageOni(e, 0.5 * c.mul, true)); e.kb = sd * 0.62 * k / (e.ratio || 1); } E(() => { KF().puff(c.x, c.y, 3); KF().rocks(c.x, c.y, 14, 2.4); }); shake(11); } };   /* 最後一圈：全部甩飛 */
  DH.n_dangaku = function (c, t, C) { const [r1, , r3] = C.rel, k = c.hh, T = c.a.T;
    if (init(c, T + 30, 0.9)) shot(c, c.x + c.f * 1.2 * k, c.y, 0.7, 1.15, r3);
    if (t === r1) { smash(c.x, c.y, 1); E(() => KF().rocks(c.x + c.f * 0.6 * k, c.y, 8, 1.8)); }
    DH0.n_dangaku(c, t, C);
    if (t === r3) { shot(c, c.x + c.f * 2.7 * k, c.y, 1.3, 1.22, 50, 12); const x0 = c.x + c.f * 1.0 * k, y = c.y, f = c.f, R = { cut: 0 }, fd = (x, yy, r) => { const hs = G.hitstop | 0; for (const e of c.hit({ shape: 'circle', x, y: yy, r, m: 0.35, lv: 'heavy', kind: 'blunt', col: NC }) || []) { lift(e, 1.5); KF().burst(e.x, e.y, 0.5, 1.5); } G.hitstop = Math.max(hs, Math.min(1, G.hitstop | 0)); };   /* 大岩柱一根接一根往前隆起，越後面越高；每一根都打得到人、把妖怪頂上半空（一根一根打到時不停格，岩柱才會一口氣連著竄出來） */
      const RW = [[0, 1.8, 0.64, -0.1, 0.05], [0.95, 2.9, 0.56, -0.34, -0.05], [1.75, 2.1, 0.48, -0.12, 0.09], [2.65, 3.4, 0.58, -0.38, -0.03], [3.5, 2.5, 0.5, -0.14, 0.08], [4.35, 3.8, 0.54, -0.36, 0.02]];   /* [往前多遠, 多高, 粗細（越小越粗）, 往後站多少, 歪] ：高低、粗細都不一樣，都站在主角後面，不會擋到人 */
      RW.forEach(([d, h, sq, dy, ln], i) => c.later(i * 3, () => { const x = x0 + f * d * k; rockUp(R, x, y + dy * k, h, { f: i % 2 ? -f : f, sq, lean: ln * f }); E(() => KF().puff(x, y, 1)); shake(4); fd(x, y, 0.85); }));
      c.later(19, () => { const x = x0 + f * 5.3 * k; rockUp(R, x + f * 0.1 * k, y - 0.42 * k, 4.5, { f, sq: 0.56 }); rockUp(R, x, y - 0.1 * k, 3.3, { f, big: 1 }); E(() => KF().puff(x, y, 2.4)); shake(9); fd(x, y, 1.5); });   /* 最後一叢最大 */
      c.later(21, () => { const x1 = x0 + f * 2.6 * k; MV2.ghostAt && MV2.ghostAt(H.x, H.y, f, 14); for (let q = 1; q >= 0; q -= 0.1) if (SC.walkable(H.x + (x1 - H.x) * q, H.y)) { H.x += (x1 - H.x) * q; break; } });   /* 衝到岩柱前 */
      c.later(32, () => { R.cut = 1; sm(c, { a0: -2.4, a1: 1.05, sq: 1.05, r: 3.2, w: 1.3, dur: 4, cy: 1.2, tier: 2, hold: 420 });   /* 橫斬：岩柱連妖怪一起斬斷，全部碎開 */
        for (const e of G.E) if (e.st !== 'dead' && Math.abs(e.y - y) < 0.9 * k && (e.x - x0) * f > -0.5 * k && (e.x - x0) * f < 6.4 * k) { G.hitN(c.a, () => G.damageOni(e, 1.7 * c.mul, true)); if (e.lz > 0) e.lzv = -14; } E(() => { for (let i = 0; i < 6; i++) KF().rocks(x0 + f * i * 0.9 * k, y, 5, 2.4); KF().puff(x0 + f * 2.4 * k, y, 3); }); if (G.AFX && G.AFX.quakeAt) for (let i = 0; i < 3; i++) c.later(i * 2, () => G.AFX.quakeAt(x0 + f * (0.8 + i * 2.1) * k, y + 0.12 * k, 3.4 * k)); shake(12); stop(14); }); } };
  DH.n_haou = function (c, t, C) { const [r1, r2, r3] = C.rel, k = c.hh, T = c.a.T;
    if (init(c, T + 20, 0.88)) shot(c, c.x + c.f * 1.2 * k, c.y, 0.6, 1.2, r1 + 8);
    DH0.n_haou(c, t, C);
    if (t === r1) shake(5);   /* 三記越來越重：每一記鏡頭推近一點 */
    if (t === r2) { VX.dim(r3 - r2 + 6, 0.97); shake(7); } if (t === r2 + 9) MV2.mx.cam(c, () => [c.x + c.f * 0.4 * k, c.y, 0.7 + (H.hop || 0) / k * 0.8], 0, 0, 1.0, 12, r3 - r2);   /* 第三記蓄力：畫面全黑只剩刀身發亮 */
    if (t > r2 && t < r3 && t % 2 === 0) E(() => KF().embers(c.x + c.f * 0.3 * k, c.y, 0.9, 2, { up: 1.4, sp: 0.2, life: 20 }));
    if (t === r3) { const x = c.x + c.f * 1.3 * k, y = c.y;   /* 劈下：鏡頭猛然拉遠，衝擊波把整個畫面的塵土掀起 */
      for (let i = 0; i < 3; i++) c.later(i * 6, () => { G.WSK && G.GRFX && G.GRFX.dust(x, y, k, 1.2 + i * 0.7); shake(9 - i * 2); });   /* 落地裂三圈 */
      LX('rock', x, y, { w: 6.4 * k, tint: RKT, tpf: 4, hold: 0, sh: 1 }); for (const sd of [-1, 1]) c.later(5, () => LX('rock', x + sd * 3.3 * k, y - 0.15 * k, { w: 3.6 * k, tint: RKT, tpf: 4, flip: sd > 0, sh: 1 })); if (G.AFX && G.AFX.quakeAt) { G.AFX.quakeAt(x, y + 0.1 * k, 4.4 * k); for (const sd of [-1, 1]) c.later(4, () => G.AFX.quakeAt(x + sd * 3 * k, y + 0.05 * k, 3.6 * k)); }   /* 地面整片翻起來，兩邊一起震開 */
      for (let i = 1; i <= 6; i++) c.later(i * 2, () => E(() => { for (const sd of [-1, 1]) { const px = x + sd * i * 0.75 * k; KF().puff(px, y, 1.6); KF().rocks(px, y, 3, 2); KF().embers(px, y, 0.2, 3, { up: 2.4 }); if (i % 2) KF().crack(px, y, 0.9, 60, true); } }));
      for (const e of G.E) if (e.st !== 'dead' && !e.boss && Math.hypot(e.x - x, (e.y - y) * 1.5) < 3.6 * k) lift(e, 0.9); shake(14); } };
  DH.n_yuuhi = function (c, t, C) { const [r1, r2, r3] = C.rel, k = c.hh, m = c.a.mvx, T = c.a.T;
    if (init(c, T + 30, 0.86)) shot(c, c.x + c.f * 2 * k, c.y, 0.8, 1.4, r2);
    DH0.n_yuuhi(c, t, C);
    if (t === r2) { shot(c, c.x + c.f * 2.6 * k, c.y, 2.0, 1.6, r3 - r2 + 50, 16); sun(c.x + c.f * 2.6 * k, c.y - 2.2 * k, 2.05 * k); }   /* 夕陽沉在地平線上 */
    if (t > r2 && t < r3 && t % 3 === 0) G.hitstop = Math.max(G.hitstop || 0, 1);   /* 收刀靜止（慢動作） */
    if (t === r3 && m.x0 !== undefined) { const { x0, y0, f } = m, x1 = x0 + f * 5.6 * k;   /* 一瞬間出現在另一端，中間一條貫穿畫面的赤金線 */
      for (let i = 0; i <= 6; i++) MV2.ghostAt && MV2.ghostAt(x0 + (x1 - x0) * i / 6, y0, f, 8 + i * 3); if (SC.walkable(x1, y0)) { H.x = x1; H.y = y0; }
      stop(14); shake(12);
      c.later(22, () => { for (const e of G.E) if (e.st !== 'dead' && Math.abs(e.y - y0) < 0.9 * k && (e.x - x0) * f > 0 && (e.x - x0) * f < 6 * k) { E(() => KF().burst(e.x, e.y, 0.55 * (e.ratio || 1), 3, rnd(0, TAU))); G.hitN(c.a, () => G.damageOni(e, 0.8 * c.mul, true)); } shake(8); }); } };   /* 停半拍，線上的妖怪才被斬開 */
  /* ---------- 奧義：天地一刀（傷害、範圍、Lv 效果同原版） ---------- */
  /* r3.633.1：天地一刀 Lv5 劍陣：用現有素材——陣圈＝核心圖集的符陣（VX.sigil／fx_sigil_onmyo），插地劍＝物件圖 obj_relic_blade；殘留 5 秒，每 0.5 秒傷害陣內敵人 */
  let SWI = null; const swImg = () => { if (!SWI) { SWI = new Image(); SWI.src = 'a/p/objs/obj_relic_blade.webp?v=' + G.VER; } return SWI.complete && SWI.naturalWidth ? SWI : null; }; swImg();
  G.NDSF = function swordField(c, X) { const VX = G.VX, KFx = G.KF, y = c.y, k = KFx && KFx.K ? KFx.K(y) : G.HERO_H, mul = c.mul || 1, LIFE = 300, P = [];
    for (let i = 0; i < 7; i++) P.push({ x: X + (i - 3) * 0.8 * k, y: y + (i % 2 ? 0.22 : -0.12) * k, tilt: (Math.random() - 0.5) * 0.3, h: (0.85 + Math.random() * 0.3) * k, d: i * 2, fl: Math.random() < 0.5 });
    VX.custom((o, ctx) => { if (VX.draw2) VX.draw2(ctx, 'fx_sigil_onmyo', 0, X, y, 3.2 * Math.min(1, o.t / 10), { add: 1, a: 0.75 * Math.min(1, (o.life - o.t) / 30), sy: 0.42, sy0: y }); }, LIFE, 'g');   /* 陣圈（地面層，不蓋住角色） */
    VX.custom((o, ctx) => { const im = swImg(), a = Math.min(1, (o.life - o.t) / 30);
      if (!im) return; ctx.save();
      for (const s of P.slice().sort((p, q) => p.y - q.y)) { const g = Math.min(1, Math.max(0, (o.t - s.d) / 5)); if (g <= 0) continue; const h = s.h, w = h * im.naturalWidth / im.naturalHeight, drop = (1 - g) * 1.2 * k;   /* 由上落下插地 */
        ctx.save(); ctx.translate(s.x, s.y - drop); ctx.rotate(s.tilt); if (s.fl) ctx.scale(-1, 1); ctx.globalAlpha = a * g; ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(im, -w / 2, -h, w, h);
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * g * (0.22 + 0.12 * Math.sin(o.t * 0.2 + s.d)); ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore(); }   /* 刀身微光 */
      ctx.restore(); }, LIFE, 'o', { step: (o, tt) => { if (tt === 2 + 2 * 6 && KFx && KFx.rocks) for (const s of P) KFx.rocks(s.x, s.y, 2, 0.6);
        if (tt % 30 !== 15) return; for (const e of G.E) { if (e.st === 'dead' || e.hp <= 0 || e.delay > 0) continue; if (Math.abs(e.x - X) < 3.1 * k && Math.abs(e.y - y) < 0.7 * k) { G.damageOni(e, 0.3 * mul, false); VX.impact && VX.impact(e, 'light', 'cut'); } } } }); };
  DU.ultimate_tenchi = { run(c, t) { const lv = LV(c), k = c.hh, m = c.a.mvx;
      if (t === 1) { VX.dim(90, 0.9); m.x = c.x + c.f * 1.6 * k; shot(c, c.x + c.f * 1.1 * k, c.y, 2.0, 1.6, 34); sun(c.x + c.f * 1.1 * k, c.y - 2.5 * k, 1.6 * k);   /* 蓄力時鏡頭抬高，一輪赤日在畫面正中間 */ E(() => { KF().charge(c.x + c.f * 0.2 * k, c.y, 0.7, 14, 22); KF().light(c.x, c.y, 1.2, 24, 0.4); }); }
      const X = m.x; if (X === undefined) return;
      if (t === 6) { MV2.ghostAt && MV2.ghostAt(H.x, H.y, H.face, 20); E(() => KF().embers(c.x, c.y, 0.2, 10, { up: 3, sp: 0.2, life: 30 })); }
      if (t > 14 && t < 38 && t % 3 === 0) E(() => KF().embers(c.x, c.y, 1.3, 3, { up: 1.2, sp: 0.5, life: 22 }));   /* 舉刀過頭，刀身聚火 */
      if (t === 37) G.SLASHFX.free({ x: X - c.f * 1.4 * k, y: c.y, f: c.f, a0: -1.75, a1: 0.95, sq: 1.5, rot: 0, r: 2.2, w: 1.15, cy: 1.6, dur: 4, tier: 2, hold: 620 });   /* 一道從天到地的刀光，整道彎月都在畫面裡 */
      if (t === 40) { smash(X, c.y, 3); E(() => { KF().crack(X, c.y, 2.6, 90, true); KF().rocks(X, c.y, 18, 2.6); KF().puff(X, c.y, 2.4); KF().embers(X, c.y, 0.3, 18, { up: 3.2, sp: 0.3, life: 44 }); KF().light(X, c.y, 2.6, 34, 0.75, 0.8); });
        c.hit({ shape: 'circle', x: X, y: c.y, r: lv >= 3 ? 2.34 : 1.8, m: 1.6, lv: 'hiden', kind: 'cut', cutAng: -1.4 }); }
      if (t === 41) rift(c, X - c.f * 0.6 * k, c.y, c.f, 6.5, 0);   /* 地面整條裂開 */
      if (t === 54) { G.SLASHFX.free({ x: X, y: c.y, f: c.f, a0: -2.75, a1: -0.4, sq: 0.06, r: 4.6, w: 0.5, wx: 1, cy: 0.1, dur: 3, trail: 2.6, tier: 2, hold: 420, back: 0, h0: 0.03, pk: 0.5, solo: 0, f0: 0.85 }); E(() => { for (let i = 0; i < 6; i++) c.later(i * 2, () => E(() => { const x = X + (i - 2.5) * 0.9 * k; KF().crack(x, c.y, 0.8, 50, true); KF().rocks(x, c.y, 3, 1.4); KF().embers(x, c.y, 0.1, 3, { up: 1.6 }); })); });
        c.hit({ shape: 'line', x: X - c.f * 3 * k * (lv >= 3 ? 1.3 : 1), y: c.y, len: lv >= 3 ? 7.8 : 6, w: lv >= 3 ? 0.78 : 0.6, m: 1.4, lv: 'hiden', kind: 'cut', cutAng: 0 }); smash(X, c.y, 2); if (lv >= 5) { G.BUFF.add('crit', 20, 300); if (G.NDSF) G.NDSF(c, X); } } } };
  /* ---------- 打擊感：擊退加大＋地面拖出揚塵；打倒時爆碎（野太刀限定） ---------- */
  const isNod = () => G.WPN.curId() === 'nodachi';
  const dm0 = G.damageOni; G.damageOni = function (e) { const was = e && e.st !== 'dead' && e.hp > 0, r = dm0.apply(this, arguments);
    if (was && isNod() && H.act && (e.hp <= 0 || e.st === 'dead')) E(() => { const k = HH() * S(e.y), z = (e.ratio || 1) * 0.5; KF().burst(e.x, e.y, z, 3, H.face > 0 ? -0.3 : Math.PI + 0.3); KF().rocks(e.x, e.y, 8, 2); KF().embers(e.x, e.y, z, 10, { up: 1.6, sp: 1 }); KF().puff(e.x, e.y, 1); });
    return r; };
  function feel() { if (!isNod()) return; for (const e of G.E) { if (e.st === 'dead') continue; const kb = e.kb || 0, p = e.__kbp || 0;
      const A = H.act, cat = A && A.mvx && A.mvx.def && A.mvx.def.cat, chain = cat === '起' || cat === '連';   // 起手、連接招不放大（避免把敵人打出下一招範圍、秘傳接不上）
      if (!chain && Math.abs(kb) > Math.abs(p) * 1.05 + 0.05 && !e.boss) e.kb = kb * 1.5;   // 收招／技／秘傳／普攻：擊退放大 1.5 倍
      e.__kbp = e.kb || 0; if (Math.abs(e.kb || 0) > 1.2 && (G.t % 3 === 0)) E(() => { KF().puff(e.x - Math.sign(e.kb) * 6, e.y, 0.25, 18); if (G.t % 6 === 0) KF().rocks(e.x, e.y, 1, 0.6); }); } }
  /* ---------- 掛上：92_lab 換武器時會重建定義 → 每格對照參照，必要時補回（只比對參照，不重建） ---------- */
  const BASE = {}, WR = {};
  function patch() {
    const D = MV2.D.nodachi, U = MV2.U.nodachi, L = MV2.HD.nodachi;
    if (D) for (const k in DM) { const d = D[k]; if (!d || (G.NDRW && G.NDRW[k])) continue;   /* r3.525.0：306 重做的招式不再寫回 */ if (d.run !== DM[k].run) d.run = DM[k].run; if (DM[k].counter && d.counter !== DM[k].counter) d.counter = DM[k].counter; }
    if (U) for (const k in DU) { const d = U[k]; if (d && d.run !== DU[k].run) d.run = DU[k].run; }
    if (L) for (const h of L) { const f = DH[h.id]; if (!f || h.run === WR[h.id]) continue; const base = h.run; BASE[h.id] = base;
      WR[h.id] = h.run = function (c, t) { if (t === 1) { base.call(this, c, 1); return; } const C = c.a._comp; if (C && C.rel) f(c, t, C); else base.call(this, c, t); }; } }   // 第 1 格交給 92 設好組合動作（_comp）
  const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0.apply(this, arguments); patch(); feel(); if (isNod()) dusk(); };
})();
}));

/* ■ 113_naginata
 * 說明    : 薙刀「沉重感的大範圍」（青碧 gale 色盤，用 111 元件）。
 *           範圍：招式／技的判定與刀光半徑 ×1.15、直線長度 ×1.1（招式資料不改，出招時套用）。
 *           份量：刀光更厚、掃得慢、殘留久；每次揮掃沿刀弧在地面推開風壓塵霧＋葉片；大範圍收招與秘傳落點鏡頭微微拉遠。
 *           落葉、燕形光（79）改用青碧實心燕＋柔光、尖葉翻轉飄落；立架拒的白色風線牆改成葉片與柔光風牆；旋風薙 Lv5 拉回的白線改成葉片氣流。
 *           秘傳 5 招三段演出：
 *             颶燕：後撤放出 3 隻風燕 → 大扇掃 → 反旋化成跟著主角的旋風（葉片柱＋多層環形刀光）持續 1 秒。修正：反旋與扇掃範圍加大，後撤後也打得到（秘傳湊得出來）。
 *             嵐葉舞：三掃各捲起葉片 → 最後貼地大橫掃，40 片葉暴＋緩速。
 *             風神降：滑行 → 上挑擊浮 → 跳起 → 落下砸出風柱與一圈風壓。
 *             雙月：側浪 → 扇掃 → 左右兩道 2 身高大月牙同時掃開。
 *             鳴神：架勢聚風 → 扇掃 → 反旋，再對最近 3 隻依序落雷（青白漸細雷＋落點揚塵）。
 * 依賴    : 111_katana_fx（G.KF）、79_mv_pole（薙刀招式）、92_lab（薙刀技、秘傳組合動作 _comp）。
 */
G.MOD(1120, '113_naginata', (function () {
  'use strict';
/* ===== r3.550 薙刀資料搬入（逐字搬移；原本在 79_mv_pole.js、81_hiden.js；順序同原本載入順序；各段自帶用到的小工具副本） ===== */
/* --- 原 79_mv_pole.js 薙刀段 --- */
try {
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H; if (!MV2 || !VX) return;
  const NC = { col: '150,235,205', edge: '235,255,248' };
  const ns = (c, o) => { c.slash(Object.assign({ r: 1.5, w: 0.34, sq: 0.42, sw: 6, life: 16, col: NC.col, edge: NC.edge, a0: -2.4, a1: 1.1, arc: 2.6 }, o)); if (o.wind !== false) VX.wind({ x: c.x, y: c.y, r: (o.r || 1.5) * 0.9, n: 4, life: 18, col: '200,255,235', face: c.f, spin: 0.3 }); };
  const ring = (c, o) => c.slash(Object.assign({ a0: -Math.PI, a1: Math.PI * 1.05, sq: 0.4, sw: 8, life: 18, trail: 4, shape: 'circle', hr: (o.r || 1.3) + 0.15 }, o));
  const mark = c => { c.a.mvx.hit = 1; MV2.onHit(c.a); };
  function leaves(c, n) { const s = G.SC.depth(H.y), k = G.HERO_H * s; for (let i = 0; i < n; i++) { const x0 = c.x + c.f * (Math.random() * 1.4) * k, z0 = (0.3 + Math.random() * 0.9) * k, vx = c.f * (0.5 + Math.random() * 1.5) * s, ph = Math.random() * 6;
      VX.custom((o, ctx) => { const q = o.t / o.life, x = x0 + vx * o.t, z = z0 - o.t * 0.6 * s + Math.sin(o.t * 0.2 + ph) * 4 * s; ctx.save(); ctx.translate(x, c.y - Math.max(0, z)); ctx.rotate(o.t * 0.15 + ph); ctx.globalAlpha = 1 - q; ctx.fillStyle = i % 2 ? '#8fd9a8' : '#c9e88a';
        ctx.beginPath(); ctx.ellipse(0, 0, 4 * s, 1.8 * s, 0, 0, 6.283); ctx.fill(); ctx.restore(); }, 30 + (i % 3) * 6, 'o'); } }
  function swallow(c, n) { const s = G.SC.depth(H.y), k = G.HERO_H * s; for (let i = 0; i < n; i++) { const x0 = c.x, f = c.f;
      VX.custom((o, ctx) => { const q = o.t / o.life, x = x0 + f * q * 2.2 * k, y = c.y - (0.7 + Math.sin(q * 3.14) * 0.3) * k; ctx.save(); ctx.translate(x, y); ctx.scale(f, 1); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(220,255,245,' + (1 - q) + ')';
        ctx.beginPath(); ctx.moveTo(10 * s, 0); ctx.quadraticCurveTo(-2 * s, -3 * s, -10 * s, -9 * s); ctx.quadraticCurveTo(-4 * s, -1 * s, -6 * s, 0); ctx.quadraticCurveTo(-4 * s, 1 * s, -10 * s, 9 * s); ctx.quadraticCurveTo(-2 * s, 3 * s, 10 * s, 0); ctx.fill(); ctx.restore(); }, 16, 'o'); } }
  /* ---------------- 薙刀 ---------------- */
  MV2.reg('naginata', {
    gliding_wing: { n: '滑翼', cat: '起', T: 30, cx: 22, run(c, t) { if (t <= 12) c.move(0.15, 0); if (t % 3 === 0 && t < 12) c.ghost(10); if (t === 9) ns(c, { a0: -1.6, a1: 0.9, m: 1.2, r: 1.3 }); } },
    side_wave: { n: '側浪', cat: '起', T: 30, cx: 22, run(c, t) { if (t <= 9) c.move(0, (G.IN.my || 0.6) * 0.07); if (t === 9) { ns(c, { m: 1.0, r: 1.4, sq: 0.55, rot: 0.15 }); c.later(3, () => ns(c, { m: 0, r: 1.25, sq: 0.35, rot: -0.1, wind: false, w: 0.2 })); } } },
    retreat_swallow: { n: '退燕', cat: '起', T: 30, cx: 22, inv: 8, run(c, t) { if (t > 6 && t <= 16) c.move(-0.1, 0); if (t === 5) { ns(c, { a0: -1.8, a1: 0.8, sq: 0.7, rot: -0.3, m: 1.0, r: 1.35 }); swallow(c, 1); } } },
    wide_leaf: { n: '踏浪橫薙', cat: '連', T: 32, cx: 25, run(c, t) { if (t === 8) { ns(c, { a0: -2.8, a1: 1.4, m: 1.15, r: 1.5, arc: 3.1, sw: 7 }); leaves(c, 8); } } },
    fan_sweep: { n: '穿花舞', cat: '連', T: 34, cx: 27, run(c, t) { if (t === 6) ns(c, { m: 0.65, r: 1.45 }); if (t === 14) ns(c, { a0: 1.1, a1: -2.4, m: 0.7, r: 1.55, sq: 0.38 }); } },
    around_diagonal: { n: '迴翔斬', cat: '連', T: 32, cx: 25, run(c, t) { if (t === 7) { ring(c, { r: 1.35, w: 0.3, sq: 0.62, rot: -0.3, col: NC.col, edge: NC.edge, m: 1.0 }); VX.wind({ x: c.x, y: c.y, r: 1.3, n: 5, life: 20, col: '200,255,235', face: c.f, spin: 0.35 }); } } },
    reverse_leaf: { n: '撩天翼', cat: '連', T: 32, cx: 25, run(c, t) { if (t === 8) { ns(c, { a0: 1.0, a1: -2.1, sq: 1, r: 1.3, m: 1.05, launch: 45, lv: 'mid', wind: false }); VX.wind({ x: c.x + c.f * 0.6 * c.hh, y: c.y, r: 0.7, n: 4, life: 20, cy: 0.8, sq: 1, col: '200,255,235', face: c.f, spin: 0.4 }); } } },
    low_leaf: { n: '掠地風', cat: '收', T: 36, cx: 30, run(c, t) { if (t === 9) { ns(c, { a0: -2.6, a1: 1.3, cy: 0.18, sq: 0.35, r: 1.6, w: 0.4, m: 1.3, slow: 40, lv: 'mid', arc: 3 }); leaves(c, 10); VX.smoke({ x: c.x + c.f * 0.8 * c.hh, y: c.y, z: 4, n: 4, r: 0.2, life: 28, a: 0.3, col: '170,160,130' }); } } },
    reverse_whirl: { n: '旋風進', cat: '收', T: 42, cx: 36, run(c, t) { if (t === 6) ring(c, { r: 1.4, w: 0.3, col: NC.col, edge: NC.edge, m: 0.7, a0: Math.PI, a1: -Math.PI * 1.05 });
        if (t === 16) { ring(c, { r: 1.5, w: 0.38, col: NC.col, edge: NC.edge, m: 1.0, lv: 'heavy', kb: 1.2, a0: Math.PI, a1: -Math.PI * 1.05 }); VX.wind({ x: c.x, y: c.y, r: 1.6, n: 6, life: 26, col: '200,255,235', face: -c.f, spin: 0.4 }); VX.ring({ x: c.x, y: c.y, r1: 1.7, life: 16, col: '190,255,230' }); } } },
    sinking_leaf: { n: '落鳶', cat: '收', T: 40, cx: 34, run(c, t) { if (t === 4) c.ghost(14); if (t === 16) { ns(c, { a0: -2.0, a1: 1.0, sq: 1, r: 1.3, w: 0.4, m: 1.5, lv: 'heavy', wind: false }); c.later(3, () => { VX.ring({ x: c.x + c.f * 0.4 * c.hh, y: c.y, r1: 1.5, life: 16, col: '190,255,230' }); VX.wind({ x: c.x + c.f * 0.4 * c.hh, y: c.y, r: 1.4, n: 6, life: 22, cy: 0.1, col: '200,255,235', face: c.f, spin: 0.45 }); leaves(c, 10); G.SC.shake = 4; }); } } },
    upright_deny: { n: '燕迴蹴', cat: '收', T: 44, cx: 38, run(c, t) { if (t === 2) VX.custom((o, ctx) => { const s = G.SC.depth(H.y), k = G.HERO_H * s, a = Math.min(1, o.t / 6) * (1 - o.t / o.life); ctx.save(); ctx.globalCompositeOperation = 'lighter';
          for (let i = 0; i < 5; i++) { const x = H.x + o.f * (0.55 + i * 0.03) * k, ph = o.t * 0.3 + i; ctx.strokeStyle = 'rgba(190,255,230,' + a * (0.3 + 0.12 * i) + ')'; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(x + Math.sin(ph) * 4 * s, H.y - 1.4 * k); ctx.quadraticCurveTo(x - Math.sin(ph) * 8 * s, H.y - 0.7 * k, x + Math.sin(ph + 1) * 4 * s, H.y); ctx.stroke(); } ctx.restore(); }, 40, 'o', { f: c.f });
        for (const p of G.PROJ) if (p.enemy && Math.abs(p.x - (H.x + c.f * 0.6 * c.hh)) < 30 && Math.abs(p.y - H.y) < 30) p.left = 0; if (t === 30) mark(c); },
      counter(c, e) { mark(c); ns(c, { m: 1.2, lv: 'heavy', kb: 1.4 }); } },
    wing_brace: { n: '翼返', cat: '架', T: 34, cx: 28, run(c, t) { if (t === 2) VX.glow({ x: c.x, y: c.y, z: 0.55, r: 0.5, col: '190,255,230', life: 10 }); if (t === 26) mark(c); },
      counter(c, e) { mark(c); ring(c, { r: 1.3, w: 0.32, col: NC.col, edge: NC.edge, m: 1.3, lv: 'heavy', kb: 1.4 }); VX.wind({ x: c.x, y: c.y, r: 1.3, n: 5, life: 20, col: '200,255,235', face: c.f }); } }
  });
})();
} catch (e) { console.error('113_naginata 原79薙刀段', e); }
/* --- 原 81_hiden.js 薙刀段 --- */
try {
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H, HH = G.FN.hh, S = G.FN.depth; if (!MV2 || !VX) return;
  const TAU = 6.2832, rnd = G.FN.rnd;
  const ptAhead = G.FN.ahead;
  function intro(c, col, T) { VX.dim(T || 60, 0.5); VX.glow({ x: c.x, y: c.y, z: 0.6, r: 1.0, col, life: 14 }); VX.ring({ x: c.x, y: c.y, r1: 1.4, life: 16, col }); G.SC.shake = 3; }
  const big = (c, o) => c.hit(Object.assign({ lv: 'hiden' }, o));
  const ghostAt = (x, y, face, life, alpha) => { const u = G.WPN.unit && G.WPN.unit(), fr = G.heroFrame && G.heroFrame(); if (u && fr) G.FX.push({ k: 'ghost', u: u.key, fr, x, y, face, s: S(y) * G.WPN.actK(H.act && H.act.name), t: 0, life: life || 16 }); };
  const D = {};
  /* ---------------- 薙刀 ---------------- */
  const NG = '150,235,205';
  D.naginata = [
    { id: 'g_kuen', n: '颶燕', seq: ['retreat_swallow', 'fan_sweep', 'reverse_whirl'], hint: '退燕，穿花連舞，旋風前進', clip: 'ultimate_daikufu_basic', T: 62,
      run(c, t) { if (t === 1) { intro(c, NG, 62); c.a.mvx.b = []; for (let i = 0; i < 8; i++) c.a.mvx.b.push({ a: i * TAU / 8 }); }
        const B = c.a.mvx.b, k = c.hh;
        if (t === 2) VX.custom((o, ctx) => { const s = S(H.y); for (const b of B) { if (b.done || b.px === undefined) continue; const ang = b.go ? Math.atan2(b.ty - b.y0, b.tx - b.x0) : b.a + 1.57;
            ctx.save(); ctx.translate(b.px, b.py); ctx.rotate(ang); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(220,255,245,.95)';
            ctx.beginPath(); ctx.moveTo(10 * s, 0); ctx.quadraticCurveTo(-2 * s, -3 * s, -10 * s, -9 * s); ctx.quadraticCurveTo(-4 * s, -1 * s, -6 * s, 0); ctx.quadraticCurveTo(-4 * s, 1 * s, -10 * s, 9 * s); ctx.quadraticCurveTo(-2 * s, 3 * s, 10 * s, 0); ctx.fill(); ctx.restore(); } }, 56, 'o', { step: () => {
            for (const b of B) { if (b.done) continue; if (!b.go) { b.a += 0.18; b.px = H.x + Math.cos(b.a) * 1.0 * k; b.py = H.y - 0.8 * k + Math.sin(b.a) * 0.4 * k; continue; }
              b.u = Math.min(1, (b.u || 0) + 0.12); if (b.u < 0) continue; b.px = b.x0 + (b.tx - b.x0) * b.u; b.py = b.y0 + (b.ty - b.y0) * b.u;
              if (b.u >= 1) { b.done = 1; VX.cut({ x: b.tx, y: b.ty + 0.5 * k, z: 0.5, ang: rnd(-1, 1), len: 1.0, w: 0.07, col: '255,255,255', glowC: NG, life: 16 }); big(c, { shape: 'circle', x: b.tx, y: b.ty + 0.5 * k, r: 0.7, m: 0.35, kind: 'cut', lv: 'heavy' }); } } } });
        if (t === 28) { const es = G.E.filter(e => e.st !== 'dead' && e.hp > 0 && Math.hypot(e.x - H.x, (e.y - H.y) * 1.6) < 6 * k); B.forEach((b, i) => { const e = es[i % Math.max(1, es.length)]; b.go = 1; b.x0 = b.px; b.y0 = b.py; b.tx = e ? e.x : H.x + c.f * (1 + i * 0.3) * k; b.ty = (e ? e.y : H.y) - 0.5 * k; b.u = -i * 0.08; }); }
        if (t === 44) { VX.ring({ x: c.x, y: c.y, r1: 2.4, life: 18, col: '200,255,235', lw: 0.1 }); VX.wind({ x: c.x, y: c.y, r: 2.0, n: 7, life: 22, col: '200,255,235', face: c.f, spin: 0.45 }); big(c, { shape: 'circle', r: 2.2, m: 0.8, kind: 'cut' }); VX.flash(1); } } },
    { id: 'g_ranyou', n: '嵐葉舞', seq: ['around_diagonal', 'reverse_leaf', 'low_leaf'], hint: '迴翔環斬，撩天躍起，貼地掠過', clip: 'skill_arashi_master', T: 110,
      run(c, t) { if (t === 1) intro(c, NG, 110); if (t % 6 === 0 && t < 96) { VX.wind({ x: H.x, y: H.y, r: 1.9, n: 6, life: 14, col: '200,255,235', face: c.f, spin: 0.5 }); MV2.leaves(c, 3); }
        if (t % 12 === 6 && t < 96) { const a = rnd(0, TAU); VX.ribbon({ x: H.x, y: H.y, face: Math.random() < 0.5 ? 1 : -1, a0: a, a1: a + rnd(2.4, 3.4), sq: rnd(0.35, 0.8), rot: rnd(-0.4, 0.4), r: rnd(1.3, 1.8), w: 0.32, sw: 4, life: 12, col: NG, edge: '235,255,248', shat: 4 }); big(c, { shape: 'circle', r: 1.9, m: 0.32, kind: 'cut', lv: 'heavy' }); }
        if (t === 98) { VX.ring({ x: H.x, y: H.y, r1: 2.8, life: 20, col: '200,255,235', lw: 0.12 }); MV2.leaves(c, 20); big(c, { shape: 'circle', r: 2.6, m: 1.0, kind: 'cut', kb: 2 }); VX.flash(2); G.SC.shake = 6; } } },
    { id: 'g_fuujin', n: '風神降', seq: ['gliding_wing', 'reverse_leaf', 'sinking_leaf'], hint: '滑行，撩天躍起，落鳶俯衝', clip: 'skill_senpu_master', T: 56,
      run(c, t) { if (t === 1) intro(c, NG, 56); const [px, py] = ptAhead(c, 1.2);
        if (t === 5) { VX.ribbon({ x: c.x, y: c.y, face: c.f, a0: 1.0, a1: -2.1, sq: 1, r: 1.4, w: 0.4, sw: 4, life: 14, col: NG, edge: '235,255,248' }); big(c, { shape: 'circle', x: px, y: py, r: 1.1, m: 0.6, kind: 'cut', lv: 'heavy', launch: 70 }); }
        if (t === 10) { ghostAt(H.x, H.y, H.face, 20); VX.streak({ x: c.x, y: c.y, ang: -1.57, face: 1, len: 2.2, n: 6, life: 10, cy: 1.2, col: '220,255,245' }); }
        if (t === 24) VX.custom((o, ctx) => { const s = S(py), k = HH() * s, q = o.t / o.life, a = q < 0.8 ? 1 : (1 - q) / 0.2; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
            for (let i = 0; i < 26; i++) { const u = i / 25, y = py - u * 4.5 * k, r = (0.35 + 0.5 * (1 - u)) * k, an = o.t * 0.5 + u * 10; ctx.strokeStyle = 'rgba(200,255,235,' + a * (0.25 + 0.5 * (1 - u)) + ')'; ctx.lineWidth = 2.2 * s; ctx.beginPath(); ctx.ellipse(px, y, r, r * 0.35, 0, an, an + 1.6); ctx.stroke(); } ctx.restore(); }, 28, 'o');
        if (t === 30) { [0, 4, 8].forEach((d, i) => c.later(d, () => VX.ring({ x: px, y: py, r1: 1.4 + i * 0.6, life: 16, col: '200,255,235', lw: 0.1 }))); big(c, { shape: 'circle', x: px, y: py, r: 1.8, m: 2.4, kind: 'blunt', kb: 2 }); MV2.leaves(c, 14); VX.flash(2); G.SC.shake = 7; } } },
    { id: 'g_sougetsu', n: '雙月', seq: ['side_wave', 'fan_sweep', 'wide_leaf'], hint: '側浪，穿花連舞，踏浪橫薙', clip: 'skill_enbu_master', T: 44,
      run(c, t) { if (t === 1) intro(c, NG, 44); if (t === 10) { VX.ribbon({ x: c.x, y: c.y, face: c.f, a0: -2.9, a1: 1.5, sq: 0.55, rot: 0.35, r: 2.2, w: 0.6, sw: 5, life: 22, col: NG, edge: '255,255,255', trail: 4, shat: 12, ew: 2 }); VX.ribbon({ x: c.x, y: c.y, face: c.f, a0: 2.9, a1: -1.5, sq: 0.55, rot: -0.35, r: 2.2, w: 0.6, sw: 5, life: 22, col: '200,240,255', edge: '255,255,255', trail: 4, shat: 12, ew: 2 });
          c.later(4, () => { VX.glow({ x: c.x + c.f * 2.0 * c.hh, y: c.y, z: 0.55, r: 0.9, col: '255,255,255', life: 10 }); big(c, { shape: 'sector', r: 2.4, arc: 3.2, m: 3.0, kind: 'cut' }); VX.flash(1); G.SC.shake = 6; }); } } },
    { id: 'g_narukami', n: '鳴神薙', seq: ['wing_brace', 'fan_sweep', 'reverse_whirl'], hint: '翼返反擊，穿花連舞，旋風前進', clip: 'skill_chidori_master', T: 52,
      run(c, t) { if (t === 1) intro(c, '190,210,255', 52); if (t > 1 && t < 20 && t % 2 === 0) { const a = t * 0.7; VX.bolt({ x0: c.x + Math.cos(a) * 0.4 * c.hh, y0: c.y - 0.6 * c.hh, x1: c.x + Math.cos(a + 1) * 1.1 * c.hh, y1: c.y - (0.6 + Math.sin(a) * 0.3) * c.hh, life: 4, w: 2, br: 0 }); }
        if (t === 22) { VX.ribbon({ x: c.x, y: c.y, face: c.f, a0: Math.PI, a1: -Math.PI * 1.05, sq: 0.42, r: 1.7, w: 0.45, sw: 7, life: 16, col: '190,210,255', edge: '255,255,255', trail: 4.5 }); for (let i = 0; i < 8; i++) { const a = i * TAU / 8, x = c.x + Math.cos(a) * 1.9 * c.hh, y = c.y + Math.sin(a) * 0.7 * c.hh; c.later(4 + i, () => VX.bolt({ x0: x + rnd(-10, 10), y0: y - 4 * c.hh, x1: x, y1: y, life: 12, w: 3, br: 2 })); }
          c.later(6, () => { VX.ring({ x: c.x, y: c.y, r1: 2.4, life: 18, col: '200,220,255', lw: 0.1 }); big(c, { shape: 'circle', r: 2.2, m: 2.8, kind: 'cut', stun: 60, col: '190,210,255' }); VX.flash(2); G.SC.shake = 7; }); } } }
  ];
  MV2.hiden('naginata', D.naginata);
})();
} catch (e) { console.error('113_naginata 原81薙刀段', e); }
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H, HH = G.FN.hh, S = G.FN.depth, TAU = 6.2832, rnd = G.FN.rnd;
  if (!MV2 || !VX) return;
  const KF = () => G.KF, Gl = fn => G.KF.use('gale', fn), GC = '150,235,205', WR = 1.15, WL = 1.1;
  const shake = G.FN.shake, stop = G.FN.hitstop;
  const wide = p => { if (G.CAM && G.CAM.vis) G.CAM.vis *= 1 + 0.04 * p; };   // 大範圍：鏡頭微微拉遠
  const sweep = (c, o) => Gl(() => { const r = (o.r || 1.6) * WR * (c.a && c.a.mvx && c.a.mvx.hd ? 1.25 : 1); KF().smear(Object.assign({ x: c.x, y: c.y, f: c.f, cy: 0.5, sq: 0.4, rot: 0, a0: -2.8, a1: 1.4, w: 0.5, dur: 6, life: 26, tier: 2, trail: 3.2 }, o, { r })); KF().sweepDust(c.x, c.y, o.f || c.f, r * 0.95, o.a0 === undefined ? -2.8 : o.a0, o.a1 === undefined ? 1.4 : o.a1, 8, 1.2); KF().leaves(c.x + c.f * r * 0.5 * c.hh, c.y, 0.5, 8, { sp: 1.4, life: 44, rx: 0.8 }); });
  const gh = (c, o) => c.hit(Object.assign({ shape: 'sector', r: 1.6 * WR, arc: 2.8, m: 1.0, lv: 'mid', kind: 'cut', col: GC }, o)) || [];
  const near = (c, n, R) => G.E.filter(e => e.st !== 'dead' && e.delay <= 0 && Math.hypot(e.x - c.x, (e.y - c.y) * 1.5) < R * c.hh).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y)).slice(0, n);
  /* ---------- 79 共用：落葉、燕形光 ---------- */
  MV2.leaves = (c, n) => Gl(() => KF().leaves(c.x + c.f * 0.7 * c.hh, c.y, 0.6, n, { sp: 1.2, life: 44, rx: 0.7, rz: 0.3 }));
  function bird(ctx, x, y, f, s, a) { const C = KF().PAL.gale; ctx.save(); ctx.translate(x, y); ctx.scale(f, 1); ctx.globalCompositeOperation = 'screen'; KF().spr(ctx, C.T.gm, -s * 0.2, 0, s * 3.2, s * 2.2, 0.5 * a); ctx.globalCompositeOperation = 'source-over';
    const g = ctx.createLinearGradient(s, 0, -s, 0); g.addColorStop(0, 'rgba(' + C.lite + ',' + a + ')'); g.addColorStop(0.3, 'rgba(' + C.mid + ',' + a + ')'); g.addColorStop(1, 'rgba(' + C.deep + ',' + 0.85 * a + ')'); ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(s, 0); ctx.quadraticCurveTo(-0.2 * s, -0.3 * s, -s, -0.9 * s); ctx.quadraticCurveTo(-0.4 * s, -0.1 * s, -0.6 * s, 0); ctx.quadraticCurveTo(-0.4 * s, 0.1 * s, -s, 0.9 * s); ctx.quadraticCurveTo(-0.2 * s, 0.3 * s, s, 0); ctx.fill(); ctx.restore(); }
  MV2.swallow = (c, n) => { for (let i = 0; i < n; i++) { const x0 = c.x, f = c.f, y0 = c.y, dz = i * 0.25; VX.custom((o, ctx) => { const k = HH() * S(y0), q = o.t / o.life, x = x0 + f * KF().eo3(q) * 2.6 * k, y = y0 - (0.65 + dz + Math.sin(q * 3.14) * 0.3) * k; bird(ctx, x, y, f, 0.32 * k, 1 - q * q); }, 22, 'o',
      { step: (o, t) => { if (t % 3 === 0) Gl(() => KF().leaves(x0 + f * KF().eo3(t / 22) * 2.6 * c.hh, y0, 0.65 + dz, 1, { sp: 0.4, life: 26 })); } }); } };
  /* ---------- 招式：範圍放大（判定＋刀光）＋立架拒風牆 ---------- */
  const scale = o => { if (!o || typeof o !== 'object') return o; o = Object.assign({}, o); if (o.r) o.r *= WR; if (o.hr) o.hr *= WR; if (o.len) o.len *= WL; return o; };
  function wrapRun(def) { if (!def || def.__w) return; const r0 = def.run, c0 = def.counter;
    const W = fn => function (c) { const s0 = c.slash, h0 = c.hit; c.slash = o => s0.call(c, scale(o)); c.hit = o => h0.call(c, scale(o)); try { return fn.apply(this, arguments); } finally { c.slash = s0; c.hit = h0; } };
    def.run = W(r0); if (c0) def.counter = W(c0); def.__w = 1; }
  /* r3.183.0：風牆（實色直立風條，白天地面也看得見）、展翼（左右張開的羽狀風刃） */
  function windWall(f, life) { Gl(() => { const C = KF().PAL.gale; KF().add(life, 'o', (ctx, u) => { const k = HH() * S(H.y), a = Math.min(1, u / 5) * Math.min(1, (life - u) / 8), x0 = H.x + f * 0.65 * k; ctx.lineCap = 'round';
      for (let i = 0; i < 7; i++) { const ph = ((u * 0.045 + i * 0.37) % 1), x = x0 + Math.sin(i * 2.1) * 0.16 * k + Math.sin(u * 0.3 + i) * 0.03 * k, y1 = H.y - (ph * 1.9) * k, L = (0.5 + (i % 3) * 0.18) * k, al = a * Math.sin(ph * Math.PI);
        for (const [w, col, q] of [[0.085, C.ink, 0.55], [0.05, C.mid, 0.95], [0.018, C.hot, 1]]) { ctx.strokeStyle = 'rgba(' + col + ',' + (q * al).toFixed(3) + ')'; ctx.lineWidth = Math.max(1, w * k); ctx.beginPath(); ctx.moveTo(x, y1); ctx.quadraticCurveTo(x + f * 0.1 * k, y1 - L * 0.5, x - f * 0.04 * k, y1 - L); ctx.stroke(); } } }); }); }
  function wings(c, life) { const f = c.f; Gl(() => { const C = KF().PAL.gale; KF().add(life, 'o', (ctx, u, q) => { const k = HH() * S(H.y), op = KF().eo3(Math.min(1, u / 8)), a = Math.min(1, u / 3) * Math.min(1, (life - u) / 10), x = H.x - f * 0.1 * k, y = H.y - 0.75 * k; ctx.lineCap = 'round';
      for (const sd of [-1, 1]) for (let i = 0; i < 5; i++) { const an = (-0.95 + i * 0.42) * op, L = (1.5 - Math.abs(i - 1.5) * 0.2) * k * (0.5 + 0.5 * op), ex = x + sd * Math.cos(an) * L, ey = y + Math.sin(an) * L * 0.75, mx = x + sd * Math.cos(an - 0.5) * L * 0.55, my = y + Math.sin(an - 0.5) * L * 0.5;
        for (const [w, col, al] of [[0.11, C.ink, 0.5], [0.065, C.mid, 0.95], [0.022, C.hot, 1]]) { ctx.strokeStyle = 'rgba(' + col + ',' + (al * a).toFixed(3) + ')'; ctx.lineWidth = Math.max(1, w * k * (1 - i * 0.08)); ctx.beginPath(); ctx.moveTo(x + sd * 0.12 * k, y); ctx.quadraticCurveTo(mx, my, ex, ey); ctx.stroke(); } } });
      KF().leaves(c.x, c.y, 0.7, 12, { sp: 2, life: 30, rx: 1.3 }); }); }
  const UPR = { run(c, t) { if (t === 2) { const f = c.f; windWall(f, 42); Gl(() => { const x = c.x + c.f * 0.6 * c.hh; KF().light(x, c.y, 1.2, 40, 0.5, 0.8); for (let i = 0; i < 3; i++) KF().leaves(x, c.y, 0.3 + i * 0.5, 6, { ang: Math.PI / 2, spread: 0.4, sp: 1.6, life: 40, stag: 20 }); }); Gl(() => KF().add(42, 'o', (ctx, u) => { const k = HH() * S(H.y), a = Math.min(1, u / 6) * Math.min(1, (42 - u) / 8), x = H.x + f * 0.6 * k; ctx.globalCompositeOperation = 'screen';   // 立架拒：身前一道直立的柔光風牆＋葉片往上捲
          for (let i = 0; i < 5; i++) KF().spr(ctx, KF().PAL.gale.T.gm, x + Math.sin(u * 0.2 + i) * 0.06 * k, H.y - (0.2 + i * 0.28) * k, k * 0.5, k * 0.6, 0.35 * a); })); }
      if (t % 4 === 2 && t < 40) Gl(() => KF().leaves(H.x + c.f * 0.6 * c.hh, H.y, 0.1, 2, { ang: Math.PI / 2, spread: 0.3, sp: 1.6, life: 24 }));
      for (const p of G.PROJ) if (p.enemy && Math.abs(p.x - (H.x + c.f * 0.6 * c.hh)) < 30 && Math.abs(p.y - H.y) < 30) p.left = 0; if (t === 30) { c.a.mvx.hit = 1; MV2.onHit(c.a); } } };
  /* ---------- 技：旋風薙（Lv5 拉回改葉片氣流） ---------- */
  function pull(c, R) { const tx = c.x + c.f * 0.9 * c.hh; for (const e of G.E) { if (e.st === 'dead' || e.bb || e.boss || Math.hypot(e.x - c.x, (e.y - c.y) * 1.6) > R * c.hh) continue; const x0 = e.x, y0 = e.y; let n = 0;
      Gl(() => KF().leaves(e.x, e.y, 0.4, 6, { ang: e.x < tx ? 0 : Math.PI, spread: 0.3, sp: 1.6, life: 18 }));
      VX.custom(() => {}, 9, 'o', { step: () => { if (n++ < 9 && e.st !== 'dead') { e.kb = 0; e.x += (tx - x0) / 9; e.y += (c.y - y0) / 9 * 0.5; } } }); } }
  const DU = { skill_senpu: { run(c, t) { const lv = c.a.mvx.lv || 1, r = (lv >= 3 ? 2.0 : 1.54) * WR; if (t === 9) { sweep(c, { a0: -2.9, a1: 1.5, r: r / WR, w: 0.55 }); gh(c, { r: r + 0.15, arc: 3.1, m: 1.4, lv: 'heavy', kb: 1.6 }); wide(1); vortex(c, 26, r, () => {}); Gl(() => KF().leaves(c.x, c.y, 0.5, 20, { sp: 2.4, life: 36, rx: 1.4 })); }
      if (lv >= 5 && t === 22) { Gl(() => KF().sweepDust(c.x, c.y, c.f, 2.2, -Math.PI, Math.PI, 8, 1)); pull(c, 2.6); } } } };
  /* 立架截飛：柔光風牆（期間持續），Lv5 擋下並反射遠程（同 92 版） */
  DU.special_upright = { run(c, t) { const lv = c.a.mvx.lv || 1; c.a.T = lv >= 3 ? 184 : 124; const a0 = c.a; if (t === 2 || (t > 2 && t % 40 === 2 && t < c.a.T - 20)) windWall(c.f, 42);   /* r3.194.0：立架截飛原本看不到，補上風牆 */
      if (t === 1) { const f = c.f; Gl(() => KF().add(190, 'o', (ctx, u) => { if (H.act !== a0) return; const k = HH() * S(H.y), a = Math.min(1, u / 6), x = H.x + f * 0.62 * k; ctx.globalCompositeOperation = 'screen';
          for (let i = 0; i < 6; i++) KF().spr(ctx, KF().PAL.gale.T.gm, x + Math.sin(u * 0.2 + i) * 0.07 * k, H.y - (0.15 + i * 0.26) * k, k * 0.5, k * 0.55, 0.32 * a); })); }
      if (t % 5 === 1) Gl(() => KF().leaves(H.x + c.f * 0.62 * c.hh, H.y, 0.1, 2, { ang: Math.PI / 2, spread: 0.3, sp: 1.6, life: 24 }));
      if (t === 30) { c.a.mvx.hit = 1; MV2.onHit(c.a); }
      if (lv < 5) return; const B = G.BOSS; if (!B || !B.proj) return;
      for (const p of B.proj) { if (p.dead || p.mine) continue; const dx = (p.x - H.x) * c.f; if (dx > 0 && dx < 1.6 * c.hh && Math.abs(p.y - H.y) < 0.6 * c.hh) { p.dead = 1; const src = p.e; Gl(() => KF().burst(p.x, H.y, 0.6, 1.5));
          if (src && src.st !== 'dead') c.shoot('arrow', { m: 1.5, home: src, turn: 0.3, spd: 0.6, col: GC, lv: 'heavy' }); c.a.mvx.hit = 1; } } } };
  /* 奧義：大颶風（機制同原版；畫面改成柔光漏斗＋葉片與碎屑上捲＋底部揚塵，不再畫白色螺旋線） */
  DU.ultimate_daikufu = { run(c, t) { const lv = c.a.mvx.lv || 1, m = c.a.mvx, dur = 240, k = c.hh, SC2 = lv >= 3 ? 1.15 : 1;
      if (t === 1) { VX.dim(dur, 0.35); m.p = [c.x + c.f * 1.5 * k, c.y]; m.ps = [m.p]; if (lv >= 5) m.ps.push([c.x + c.f * 3.3 * k, c.y + 0.55 * k]);   /* r3.633.0：Lv5 第二道龍捲（錯開） */
        { const SFv = G.SLASHFX; if (SFv && SFv.v2 && SFv.v2()) for (const P of m.ps) SFv.vortex({ pos: P, life: dur * 16.7, R: 1.3 * SC2 }); }   /* v2：龍捲帶該屬性粒子 */
        Gl(() => KF().add(dur, 'o', (ctx, u) => { for (const P of (m.ps || [m.p])) { const [px, py] = P, kk = HH() * S(py), a = Math.min(1, u / 20) * Math.min(1, (dur - u) / 20), C = KF().PAL.gale; ctx.globalCompositeOperation = 'screen';
          for (let i = 0; i < 40; i++) { const q = i / 39, y = py - q * 4.6 * kk, r = (0.45 + 1.5 * q * q) * kk * SC2, an = u * 0.4 - q * 7 + i * 0.7; KF().spr(ctx, i % 4 ? C.T.gm : C.T.gl, px + Math.cos(an) * r, y + Math.sin(an) * r * 0.3, kk * (0.5 + q * 0.4), kk * 0.3, (0.22 + 0.2 * (1 - q)) * a); }
          KF().spr(ctx, C.T.gd, px, py - 2 * kk, kk * 2.6 * SC2, kk * 4.6, 0.25 * a); } })); }
      if (t > 1 && t < dur && m.p) { const tg = MV2.near(c, 8); const tx = lv >= 3 ? H.x + c.f * 1.2 * k : tg ? tg.x : m.p[0], ty = lv >= 3 ? H.y : tg ? tg.y : m.p[1]; m.p[0] += (tx - m.p[0]) * 0.02; m.p[1] += (ty - m.p[1]) * 0.02;
        const P2 = m.ps && m.ps[1]; if (P2) { P2[0] += (m.p[0] + c.f * 1.8 * k - P2[0]) * 0.02; P2[1] += (m.p[1] + 0.55 * k - P2[1]) * 0.02; if (t % 15 === 0) c.hit({ shape: 'circle', x: P2[0], y: P2[1], r: 1.8 * SC2, m: 0.45, lv: 'mid', kind: 'cut' }); }
        if (t % 3 === 0) Gl(() => KF().leaves(m.p[0], m.p[1], 0.2, 3, { ang: Math.PI / 2, spread: 0.9, sp: 2.4, rx: 0.9, life: 40 }));
        if (t % 6 === 0) Gl(() => { for (let j = 0; j < 3; j++) KF().smear({ x: m.p[0], y: m.p[1], f: j % 2 ? 1 : -1, cy: 0.3 + j * 1.25, r: (0.6 + j * 0.55) * SC2, sq: 0.3, a0: Math.PI, a1: -Math.PI, w: 0.28 + j * 0.06, dur: 6, life: 14, trail: 5, tier: 1, motes: 0 }); });   // 漏斗：三層旋轉環形風刃 if (t % 8 === 0) Gl(() => KF().puff(m.p[0], m.p[1], 0.8, 26));
        if (t % 15 === 0) { c.hit({ shape: 'circle', x: m.p[0], y: m.p[1], r: 1.8 * SC2, m: 0.45, lv: 'mid', kind: 'cut' }); for (const e of G.E) if (e.st !== 'dead' && !e.bb && !e.boss && Math.hypot(e.x - m.p[0], (e.y - m.p[1]) * 1.6) < 2.6 * k) { e.x += (m.p[0] - e.x) * 0.15; e.y += (m.p[1] - e.y) * 0.15; } }
        if (t % 40 === 20) Gl(() => KF().bolt(m.p[0] + rnd(-1, 1) * k, m.p[1] - 5 * k, m.p[0] + rnd(-0.6, 0.6) * k, m.p[1] - rnd(0.5, 2) * k, 10, 2, 1)); }
      if (lv >= 5 && t === dur && m.p) { Gl(() => { KF().puff(m.p[0], m.p[1], 2.4); KF().sweepDust(m.p[0], m.p[1], 1, 3, -Math.PI, Math.PI, 12, 1.6); KF().leaves(m.p[0], m.p[1], 0.5, 30, { sp: 3, life: 50, rx: 1 }); }); c.hit({ shape: 'circle', x: m.p[0], y: m.p[1], r: 3, m: 2.0, lv: 'hiden', kind: 'cut', kb: 3 }); VX.dim(6, 0.5); wide(2); shake(8); } } };
  /* ---------- 秘傳 ---------- */
  function vortex(c, life, R, tick) { const v2 = G.SLASHFX && G.SLASHFX.v2 && G.SLASHFX.v2(); if (v2) G.SLASHFX.vortex({ follow: 1, life: life * 16.7, R });   /* v2：旋風的光環／葉片改成該屬性粒子 */
    if (!v2) Gl(() => KF().add(life, 'o', (ctx, u) => { const k = HH() * S(H.y), a = Math.min(1, u / 6) * Math.min(1, (life - u) / 10), C = KF().PAL.gale; ctx.globalCompositeOperation = 'screen';   // 旋風：跟著主角的多層柔光環＋葉片柱
      for (let j = 0; j < 4; j++) { const h = 0.2 + j * 0.45, rr = R * k * (0.75 + j * 0.12); for (let i = 0; i < 10; i++) { const an = u * (0.25 - j * 0.03) + i / 10 * TAU + j; KF().spr(ctx, C.T.gm, H.x + Math.cos(an) * rr, H.y - h * k + Math.sin(an) * rr * 0.3, k * 0.45, k * 0.3, 0.22 * a); } } }));
    VX.custom(() => {}, life, 'o', { step: (o, tt) => { if (tt % 4 === 0 && !v2) Gl(() => KF().leaves(H.x, H.y, 0.2, 3, { sp: 1.8, rx: R * 0.8, rz: 0.2, life: 30 })); if (tt % 6 === 0) Gl(() => { for (let j = 0; j < 2; j++) KF().smear({ x: H.x, y: H.y, f: j ? 1 : -1, solo: 0, cy: 0.3 + j * 0.5 + tt / life * 1.5, r: R * (0.85 + j * 0.25 + tt / life * 0.5), sq: 0.32, a0: Math.PI, a1: -Math.PI, w: 0.36, dur: 6, life: 16, trail: 5, tier: 1, motes: 0 }); }); if (tick) tick(tt); } }); }
  const DH = {
    g_kuen(c, t, C) { const [r1, r2, r3] = C.rel;
      if (t < r1) c.move(-0.03, 0); if (t === r1) { MV2.swallow(c, 3); gh(c, { m: 0.6, r: 1.9 }); }
      if (t === r2) { sweep(c, { a0: -2.9, a1: 1.5, r: 1.9, w: 0.55 }); gh(c, { r: 2.1 * WR, arc: 3.1, m: 1.0 }); }
      if (t === r3) { sweep(c, { a0: Math.PI, a1: -Math.PI * 1.03, r: 1.8, sq: 0.36, w: 0.55, dur: 7 }); wide(1.5); shake(5);
        vortex(c, 62, 1.8 * WR, tt => { if (tt % 15 === 0) c.hit({ shape: 'circle', r: 1.9 * WR, m: 0.4, lv: tt >= 45 ? 'hiden' : 'mid', kind: 'cut', col: GC }); }); } },
    g_ranyou(c, t, C) { const [r1, r2, r3] = C.rel;
      if (t === r1) { sweep(c, { a0: -2.4, a1: 1.1, rot: -0.3 }); gh(c, { m: 0.8 }); }
      if (t === r2) { sweep(c, { a0: 1.2, a1: -1.9, sq: 0.9, r: 1.5 }); gh(c, { m: 0.8, launch: 24 }); }
      if (t === r3) { sweep(c, { a0: -2.9, a1: 1.5, r: 2.0, sq: 0.28, cy: 0.3, w: 0.6, dur: 7 }); Gl(() => KF().leaves(c.x + c.f * c.hh, c.y, 0.3, 40, { sp: 2.2, life: 60, rx: 1.4, rz: 0.4 })); gh(c, { r: 2.0 * WR, arc: 3.1, m: 1.6, lv: 'hiden', slow: 40 }); wide(1.5); VX.dim(5, 0.4); shake(6); } },
    g_fuujin(c, t, C) { const [r1, r2, r3] = C.rel;
      if (t < r1) { c.move(0.09, 0); if (t % 3 === 0) c.ghost(8); if (t % 3 === 0) Gl(() => KF().leaves(c.x, c.y, 0.2, 2, { sp: 0.8, life: 24 })); } if (t === r1) { sweep(c, { r: 1.5 }); gh(c, { m: 0.7 }); }
      if (t === r2) { sweep(c, { a0: 1.2, a1: -1.9, sq: 1, r: 1.4 }); gh(c, { m: 0.8, launch: 40 }); }
      if (t > r2 && t < r3) H.hop = Math.sin((t - r2) / (r3 - r2) * Math.PI) * 0.5 * c.hh;
      if (t === r3) { H.hop = 0; const x = c.x + c.f * 0.9 * c.hh; sweep(c, { a0: -2.0, a1: 0.9, sq: 1, r: 1.7, w: 0.6, dur: 5 });
        Gl(() => { KF().puff(x, c.y, 2); KF().sweepDust(x, c.y, 1, 2.0, -Math.PI, Math.PI, 10, 1.5); for (let i = 0; i < 4; i++) KF().leaves(x, c.y, 0.2 + i * 0.6, 8, { ang: Math.PI / 2, spread: 0.6, sp: 2.2, life: 40, rx: 0.4 }); KF().light(x, c.y, 2, 26, 0.55, 1.2); });
        VX.dim(6, 0.45); wide(2); shake(7); stop(10); c.hit({ shape: 'circle', x, y: c.y, r: 1.6 * WR, m: 2.2, lv: 'hiden', kind: 'cut', kb: 1.4, col: GC }); } },
    g_sougetsu(c, t, C) { const [r1, r2, r3] = C.rel;
      if (t < r1) c.move(0, (G.IN.my || 0.6) * 0.04); if (t === r1) { sweep(c, { rot: 0.2 }); gh(c, { m: 0.7 }); }
      if (t === r2) { sweep(c, { a0: -2.9, a1: 1.5, r: 1.8 }); gh(c, { r: 1.9 * WR, m: 0.9 }); }
      if (t === r3) { sweep(c, { a0: -2.9, a1: 1.5, r: 2.0, w: 0.65, rot: -0.25, dur: 7 }); sweep(c, { a0: -2.9, a1: 1.5, r: 2.0, w: 0.65, rot: 0.25, f: -c.f, dur: 7 });
        VX.dim(5, 0.4); wide(2); shake(6); c.hit({ shape: 'circle', r: 2.1 * WR, m: 2.0, lv: 'hiden', kind: 'cut', col: GC }); } },
    g_narukami(c, t, C) { const [r1, r2, r3] = C.rel;
      if (t === r1) Gl(() => { KF().aura(Math.max(8, r2 - r1)); KF().leaves(c.x, c.y, 0.4, 8, { sp: 1, rx: 0.8, life: 30 }); });
      if (t === r2) { sweep(c, { a0: -2.9, a1: 1.5, r: 1.8 }); gh(c, { r: 1.9 * WR, m: 0.9 }); }
      if (t === r3) { sweep(c, { a0: Math.PI, a1: -Math.PI * 1.03, r: 1.7, sq: 0.36, dur: 7 }); c.hit({ shape: 'circle', r: 1.8 * WR, m: 0.8, lv: 'mid', kind: 'cut', col: GC });
        near(c, 3, 4).forEach((e, i) => c.later(6 + i * 7, () => { if (e.st === 'dead') return; const k = HH() * S(e.y); Gl(() => { KF().bolt(e.x + rnd(-0.3, 0.3) * k, e.y - 5.5 * k, e.x, e.y - 0.2 * k, 18, 4, 2); KF().puff(e.x, e.y, 1); KF().light(e.x, e.y, 1.2, 18, 0.6, 0.6); });
          G.damageOni(e, 1.4 * c.mul, true, false); VX.impact(e, 'hiden', 'cut'); e.stun = Math.max(e.stun || 0, 20); c.a.mvx.hit = 1; shake(5); })); } }
  };
  /* ====================== r3.183.0 秘傳演出重做（機制、傷害照舊，外加演出層） ======================
   * 薙刀＝風、大範圍、連綿不斷：畫面沉入夜色，鏡頭拉遠，整個畫面被風和葉片捲進去。主色青碧。 */
  const shot = (c, x, y, up, zoom, T, n) => MV2.mx.cam(c, x, y, up, zoom, n === undefined ? 9 : n, T);   /* 運鏡共用 77_moves */
  const lift = (e, h) => G.KT && G.KT.lift && G.KT.lift(e, h);
  const init = (c, T, dim) => { const m = c.a.mvx; if (m.cin) return false; m.cin = 1; VX.dim(T, dim); Gl(() => KF().light(c.x, c.y, 3.2, T, 0.3)); return true; };
  const foesAt = (x, y, R) => G.E.filter(e => e.st !== 'dead' && e.delay <= 0 && Math.hypot(e.x - x, (e.y - y) * 1.5) < R);
  /* 龍捲風：貫穿畫面高度的風柱（多層旋轉的漸細風帶＋葉片） */
  function tornado(x, y, Hh, life) { /* r3.197.0：龍捲風＝須佐之男的手繪龍捲（原本程式畫的一圈圈弧線） */ if (G.AFX && G.AFX.play('b_susanoo', 'fx_tornado_loop', { x, y: y + HH() * S(y) * 0.1, size: Hh * HH() * S(y), by: 'h', anc: 'b', tpf: 4, loop: Math.max(1, Math.round(life / 16)), fin: 8, fade: 12 })) { Gl(() => { for (let i = 0; i < 5; i++) KF().leaves(x, y, 0.4 + i * Hh / 5, 8, { sp: 2, life: life, rx: 1.2, stag: life * 0.6 }); }); return; }
    Gl(() => { const C = KF().PAL.gale; KF().add(life, 'o', (ctx, u) => { const k = HH() * S(y), a = Math.min(1, u / 8) * Math.min(1, (life - u) / 12), N = 11; ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < N; i++) { const q = i / (N - 1), yy = y - q * Hh * k, w = k * (0.45 + q * 1.5) * (0.9 + 0.1 * Math.sin(u * 0.2 + i)), ox = Math.sin(u * 0.12 + i * 0.7) * 0.18 * k * q; KF().spr(ctx, C.T.gd, x + ox, yy, w * 2.4, k * 0.9, 0.5 * a);
        ctx.strokeStyle = 'rgba(' + (i % 2 ? C.lite : C.mid) + ',' + (0.75 * a).toFixed(3) + ')'; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.5, k * 0.11 * (1 - q * 0.4)); const a0 = (u * 0.42 + i * 1.3) % TAU; ctx.beginPath(); ctx.ellipse(x + ox, yy, w, w * 0.22, 0, a0, a0 + 2.2); ctx.stroke(); } });
      for (let i = 0; i < 5; i++) KF().leaves(x, y, 0.4 + i * Hh / 5, 8, { sp: 2, life: life, rx: 1.2, stag: life * 0.6 }); }); }
  /* 風神：身後巨大的青色剪影（只有輪廓感的半透明巨像），跟著主角一起劈下 */
  const GOD = new Map();
  function godImg(u, fr, tint) { const key = u.key + ':' + (fr[7] || 0) + ':' + fr[0] + ',' + fr[1]; let cv = GOD.get(key); if (cv) return cv; const w = fr[2], h = fr[3], P = 6; cv = document.createElement('canvas'); cv.width = w + P * 2; cv.height = h + P * 2; const g = cv.getContext('2d'), rim = tint(u, fr, '185,255,225'), body = tint(u, fr, '30,150,125');
    for (let i = 0; i < 8; i++) g.drawImage(rim, P + Math.cos(i * 0.785) * 2.2, P + Math.sin(i * 0.785) * 2.2);   /* 外擴一圈當輪廓 */
    g.globalCompositeOperation = 'destination-out'; g.drawImage(rim, P, P); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 0.34; g.drawImage(body, P, P); g.globalAlpha = 1;
    g.globalCompositeOperation = 'destination-in'; const gr = g.createLinearGradient(0, 0, 0, cv.height); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.9)'); gr.addColorStop(1, 'rgba(0,0,0,0.12)'); g.fillStyle = gr; g.fillRect(0, 0, cv.width, cv.height); if (GOD.size > 40) GOD.clear(); GOD.set(key, cv); return cv; }
  function windGod(c, life, sc) { const u = G.WPN.unit && G.WPN.unit(), tint = G.KT && G.KT.tintOf; if (!u || !tint) return; const f = c.f;
    KF().add(life, 'g', (ctx, tu) => { const p2 = G.SKIN2 && G.SKIN2.pose(), uu = p2 ? p2.u : u, fr = p2 ? p2.fr : G.heroFrame && G.heroFrame(); if (!fr) return; let im; try { im = godImg(uu, fr, tint); } catch (x) { return; }
      const k = HH() * S(H.y), s = k * (p2 ? p2.k : G.WPN.actK(H.act && H.act.name) / (u.refH || 130)) * sc, a = Math.min(1, tu / 8) * Math.min(1, (life - tu) / 8), x = H.x - f * 0.7 * k, y = H.y + 0.5 * k; ctx.save(); if (f < 0) { ctx.translate(x * 2, 0); ctx.scale(-1, 1); }
      ctx.globalCompositeOperation = 'screen'; KF().spr(ctx, KF().PAL.gale.T.gm, x, y - 2.4 * k, 7 * k, 6 * k, 0.22 * a);
      ctx.globalAlpha = a; ctx.drawImage(im, x - (fr[4] + 6) * s, y - (fr[5] + 6) * s, im.width * s, im.height * s); ctx.restore(); }, undefined, () => H.y); }
  /* 弦月：會旋轉、可移動的青色月牙 */
  function crescent(get, life) { Gl(() => { const C = KF().PAL.gale; KF().add(life, 'o', (ctx, u) => { const [x, y, R, rot, a] = get(u); if (a <= 0) return;
      if (G.AFX && G.AFX.fr('fx_lv', 'moon', 5 + (u >> 2) % 3, x, y, { anc: 'o', size: R * 1.95, by: 'h', ang: rot + Math.PI, a, tint: 'jade' })) return;   /* 手繪的弦月 */
      const SF = G.SLASHFX; if (SF && SF.ready && SF.ready() && SF.drawSpr) { SF.drawSpr(ctx, 'ng_A1', x, y, R * 3.0, rot - Math.PI / 2, a); return; }   /* r3.531.0：月牙改用新刀光元件（橫掃大彎弧） */ ctx.globalCompositeOperation = 'screen'; KF().spr(ctx, C.T.gm, x, y, R * 3.4, R * 3.4, 0.4 * a); ctx.globalCompositeOperation = 'source-over'; ctx.translate(x, y); ctx.rotate(rot);
      const moon = (r, off, col, al) => { ctx.fillStyle = 'rgba(' + col + ',' + (al * a).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, true); ctx.ellipse(0, 0, r * off, r, 0, Math.PI / 2, -Math.PI / 2, false); ctx.closePath(); ctx.fill(); };
      moon(R * 1.06, 0.5, C.ink, 0.75); moon(R, 0.58, C.mid, 1); moon(R * 0.96, 0.74, C.lite, 1); moon(R * 0.93, 0.88, C.hot, 0.95); }); }); }
  /* 葉刃：四面八方射向目標 */
  function leafBlades(x, y, n, R, life) { const k = HH() * S(y), P = []; for (let i = 0; i < n; i++) { const an = Math.random() * TAU; P.push({ an, r: R * k * (0.8 + Math.random() * 0.5), d: Math.random() * life * 0.4 }); }
    Gl(() => { const C = KF().PAL.gale; KF().add(life + 6, 'o', (ctx, u) => { for (const p of P) { const q = Math.min(1, Math.max(0, (u - p.d) / (life * 0.6))); if (q <= 0 || q >= 1) continue; const e = q * q, r = p.r * (1 - e), px = x + Math.cos(p.an) * r, py = y - 0.55 * k + Math.sin(p.an) * r * 0.5, L = k * 0.42, w = k * 0.05; ctx.save(); ctx.translate(px, py); ctx.rotate(Math.atan2(-Math.sin(p.an) * 0.5, -Math.cos(p.an)));
          for (const [ww, col, al] of [[w * 1.8, C.ink, 0.6], [w, C.mid, 0.95], [w * 0.4, C.hot, 1]]) { ctx.fillStyle = 'rgba(' + col + ',' + al + ')'; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.quadraticCurveTo(0, -ww * 2, L, 0); ctx.quadraticCurveTo(0, ww * 2, -L, 0); ctx.fill(); } ctx.restore(); } }); }); }
  function leafRain(life, n) { const P = []; for (let i = 0; i < n; i++) P.push([Math.random(), Math.random(), 0.6 + Math.random() * 0.8, Math.random() * TAU]); const C = KF().PAL.gale;
    KF().add(life, 'o', (ctx, u) => { const a = Math.min(1, u / 10) * Math.min(1, (life - u) / 10); ctx.setTransform(1, 0, 0, 1, 0, 0); const W = ctx.canvas.width, Hh = ctx.canvas.height, L = Hh * 0.022;
      for (const p of P) { const x = ((p[0] + u * 0.004 * p[2]) % 1) * W, y = ((p[1] + u * 0.011 * p[2]) % 1) * Hh, r = p[3] + u * 0.12 * p[2], fl = Math.abs(Math.cos(u * 0.15 + p[3])); ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.scale(1, 0.25 + 0.75 * fl);
        ctx.fillStyle = 'rgba(' + (fl > 0.6 ? C.lite : C.mid) + ',' + (0.85 * a * p[2] / 1.4).toFixed(3) + ')'; ctx.beginPath(); ctx.moveTo(-L * p[2], 0); ctx.quadraticCurveTo(0, -L * 0.6 * p[2], L * p[2], 0); ctx.quadraticCurveTo(0, L * 0.6 * p[2], -L * p[2], 0); ctx.fill(); ctx.restore(); } }); }
  /* 烏雲：畫面上緣壓下來的雲層——首頁的雲（a/home2）上下翻過來、染成青黑色。[圖, 色調, 高度, 寬, 左右, 飄多快, 濃淡, 左右翻]（畫面比例） */
  const STM = [['near', '#4a656c', 0, 1.2, 0.28, 0.0004, 1, 0], ['near', '#58777d', -0.04, 1.2, 0.8, 0.0006, 1, 1], ['roll', '#6f949b', 0.2, 0.4, 0.12, 0.0012, 0.75, 1], ['roll', '#7fa6ab', 0.17, 0.44, 0.72, 0.001, 0.75, 0]];
  function clouds(life) { KF().add(life, 'g', (ctx, u) => { const a = Math.min(1, u / 14) * Math.min(1, (life - u) / 12); ctx.setTransform(1, 0, 0, 1, 0, 0); const W = ctx.canvas.width, Hh = ctx.canvas.height, g = ctx.createLinearGradient(0, 0, 0, Hh * 0.55); g.addColorStop(0, 'rgba(60,84,96,' + 0.85 * a + ')'); g.addColorStop(0.6, 'rgba(30,52,60,' + 0.45 * a + ')'); g.addColorStop(1, 'rgba(20,40,48,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, Hh * 0.55);
      for (const [n, col, y, w, x0, sp, al, fl] of STM) { const cv = KF().cloud(n, col); if (!cv) continue; const cw = w * W, ch = cw * cv.height / cv.width; ctx.save(); ctx.translate((x0 + u * sp) * W, (y - (1 - a) * 0.6) * Hh); ctx.scale(fl ? -1 : 1, -1); ctx.globalAlpha = al * Math.min(1, a * 3);   /* 進出場用滑的，不用淡（重疊處不會露出方框） */ ctx.drawImage(cv, -cw / 2, -ch / 2, cw, ch); ctx.restore(); } }); }
  MV2.ngClouds = clouds;   /* 奧義大颶風也用 */
  const LV = (n, x, y, o) => !!(G.AFX && G.AFX.lv && G.AFX.lv(n, x, y, o));   /* 手繪特效（129 AFX.lv）；圖還沒到＝false */
  let stkN = 0;   /* 鳴神薙：每一道＝手繪落雷（隔一道打一次）＋落點的雙環光柱 */
  const strike = (c, x, y, w) => Gl(() => { const k = c.hh; const Y = G.YFX, ok = LV('col', x, y, { w: (1.2 + (w || 4) * 0.12) * k, sy: 1.3, p: 'jade', tpf: 2 }); if (Y && Y.strike && ok) { if (++stkN % 2) Y.strike(x, y, k, { sc: 0.9, warn: 0 }); } else KF().bolt(x + rnd(-0.4, 0.4) * k, y - 6.5 * k, x, y - 0.2 * k, 18, w || 4, 2); KF().puff(x, y, 1); KF().light(x, y, 1.4, 18, 0.7, 0.6); });
  const DH0 = Object.assign({}, DH);
  DH.g_kuen = function (c, t, C) { const [r1, r2, r3] = C.rel, k = c.hh, m = c.a.mvx, T = c.a.T;
    if (init(c, T + 70, 0.9)) shot(c, c.x + c.f * 1.2 * k, c.y, 0.7, 1.45, r3);
    DH0.g_kuen(c, t, C);
    if (t === r1) tornado(c.x + c.f * 1.2 * k, c.y, 2.6, 40);
    if (t === r2) for (const e of foesAt(c.x + c.f * 1.4 * k, c.y, 3 * k)) if (!e.boss && !e.bb) { e.x += (c.x + c.f * 1.3 * k - e.x) * 0.6; e.y += (c.y - e.y) * 0.6; }   /* 大扇掃把妖怪掃到一起 */
    if (t === r3) { c.a.T = Math.max(c.a.T, r3 + 68); { const ns = near(c, 4, 4.5); m.tx = ns.length ? ns.reduce((q, e) => q + e.x, 0) / ns.length : c.x + c.f * 1.2 * k; } shot(c, (m.tx + c.x) / 2, c.y, 1.9, 2.0, 60, 14); tornado(m.tx, c.y, 5.2, 70); for (const e of foesAt(m.tx, c.y, 2.4 * k)) lift(e, 2.2);   /* 龍捲風升起，鏡頭拉遠抬高 */
      for (let i = 1; i <= 4; i++) c.later(i * 14, () => { for (const e of foesAt(m.tx, c.y, 2.6 * k)) { if (!e.boss && !e.bb) e.x += (m.tx - e.x) * 0.3; if (i < 4) lift(e, 2.0); G.damageOni(e, 0.35 * c.mul, false); } shake(4); });
      c.later(64, () => { for (let j = 0; j < 3; j++) Gl(() => KF().smear({ x: m.tx, y: c.y, f: 1, cy: 0.4 + j * 0.7, r: 2.4 + j * 0.7, sq: 0.3, a0: Math.PI, a1: -Math.PI, w: 0.7, dur: 5, life: 20, tier: 2, solo: 0 })); for (const e of foesAt(m.tx, c.y, 3 * k)) { if (e.lz > 0) e.lzv = -14; G.damageOni(e, 1.2 * c.mul, true); } Gl(() => { KF().puff(m.tx, c.y, 3); KF().leaves(m.tx, c.y, 0.6, 30, { sp: 3, life: 50, rx: 1.5 }); }); shake(11); stop(10); }); } };
  DH.g_ranyou = function (c, t, C) { const [r1, r2, r3] = C.rel, k = c.hh, m = c.a.mvx, T = c.a.T;
    if (init(c, T + 30, 0.9)) { const e = near(c, 1, 5)[0]; m.px = e ? e.x : c.x + c.f * 1.4 * k; m.py = e ? e.y : c.y; shot(c, m.px, m.py, 0.9, 1.6, T + 20); Gl(() => leafRain(r3 + 8, 46)); }   /* 滿天落葉 */
    DH0.g_ranyou(c, t, C);
    [r1, r2].forEach((r, i) => { if (t === r) Gl(() => { KF().qi({ x: c.x + c.f * 1.2 * k, y: c.y, z: 0.55, ang: (i ? 0.35 : -0.35) * c.f, len: 4.6, w: 0.1, dur: 2, life: 16, motes: 0 }); KF().leaves(c.x + c.f * 0.6 * k, c.y, 0.5, 26, { sp: 4.5, life: 34, rx: 0.8, ang: c.f > 0 ? (i ? -0.7 : 0.25) : Math.PI - (i ? -0.7 : 0.25), spread: 0.45 }); }); });   /* 葉片跟著每一刀的方向飛 */
    if (t === r3) { c.later(8, () => leafBlades(m.px, m.py, 46, 4.6, 16)); c.later(22, () => { for (const e of foesAt(m.px, m.py, 2.2 * k)) { G.damageOni(e, 1.2 * c.mul, true); Gl(() => KF().burst(e.x, e.y, 0.55 * (e.ratio || 1), 2.4)); } for (let j = 0; j < 2; j++) Gl(() => KF().smear({ x: m.px - c.f * 0.4 * k, y: m.py, f: c.f, cy: 0.8, r: 3.0, sq: 1, a0: j ? 1.2 : -2.4, a1: j ? -1.8 : 1.0, w: 1.0, dur: 4, life: 26, tier: 2, solo: 0 })); Gl(() => { for (let i = 0; i < 4; i++) KF().qi({ x: m.px, y: m.py, z: 0.6, ang: i * Math.PI / 4, len: 4.4, w: 0.08, dur: 2, life: 14, motes: 2 }); KF().leaves(m.px, m.py, 0.6, 36, { sp: 3.2, life: 44, rx: 1.4 }); }); shake(9); stop(10); }); } };   /* 所有葉片變成刃，從四面八方射向妖怪 */
  DH.g_fuujin = function (c, t, C) { const [r1, r2, r3] = C.rel, k = c.hh, T = c.a.T;
    if (init(c, T + 20, 0.9)) shot(c, c.x + c.f * 1.6 * k, c.y, 0.7, 1.4, r2);
    DH0.g_fuujin(c, t, C);
    if (t === r2) { shot(c, c.x + c.f * 0.6 * k, c.y, 1.9, 1.7, r3 - r2 + 2, 12); windGod(c, r3 - r2 + 22, 4.6); for (const e of foesAt(c.x + c.f * k, c.y, 2 * k)) lift(e, 1.8); }   /* 挑飛＋躍起：身後出現風神 */
    if (t > r2 && t < r3) H.hop = Math.sin((t - r2) / (r3 - r2) * Math.PI * 0.5) * 1.6 * k * (t > r3 - 3 ? (r3 - t) / 3 : 1);
    if (t === r3) { const x = c.x + c.f * 0.9 * k; Gl(() => { KF().smear({ x: c.x - c.f * 1.2 * k, y: c.y, f: c.f, cy: 1.7, r: 4.0, sq: 1.25, a0: -1.9, a1: 1.0, w: 1.9, dur: 4, life: 40, tier: 2, solo: 0, hold: 460, ngs: 'none' }); for (let i = 1; i <= 5; i++) c.later(i * 2, () => Gl(() => { for (const sd of [-1, 1]) { KF().puff(x + sd * i * 0.7 * k, c.y, 1.4); KF().leaves(x + sd * i * 0.7 * k, c.y, 0.3, 5, { sp: 2, life: 34 }); } })); KF().crack && KF().crack(x, c.y, 2.2, 70, true); });
      for (const e of foesAt(x, c.y, 2.4 * k)) if (e.lz > 0) e.lzv = -14; shake(13); } };   /* 與風神同時劈下：從天到地的風壓 */
  DH.g_sougetsu = function (c, t, C) { const [r1, r2, r3] = C.rel, k = c.hh, m = c.a.mvx, T = c.a.T;
    if (init(c, T + 50, 0.9)) { const e = near(c, 1, 5)[0]; m.px = e ? e.x : c.x + c.f * 1.5 * k; m.py = e ? e.y : c.y; shot(c, m.px, m.py, 1.0, 1.7, T + 50); }
    DH0.g_sougetsu(c, t, C);
    if (t === r2) { const px = m.px, py = m.py, M = r3 - r2 + 26;   /* 左右各一輪弦月：停住 → 旋轉合攏 → 合成滿月炸開 */
      for (const sd of [-1, 1]) crescent(u => { const q = Math.min(1, Math.max(0, (u - 10) / (M - 10))), e = q * q, d = (2.9 - 2.5 * e) * k, a = u > M ? 0 : Math.min(1, u / 5); return [px + sd * d, py - 1.1 * k, 1.25 * k, (sd > 0 ? Math.PI : 0) + sd * u * (0.05 + 0.5 * e), a]; }, M + 2);
      for (let i = 1; i <= 3; i++) c.later(10 + i * Math.round((M - 10) / 4), () => { for (const e of foesAt(px, py, 2.8 * k)) { if (!e.boss && !e.bb) e.x += (px - e.x) * 0.35; G.damageOni(e, 0.4 * c.mul, false); Gl(() => KF().burst(e.x, e.y, 0.6, 1.2)); } shake(3); });
      c.later(M, () => { const bm = LV('boom', px, py, { w: 6 * k, sy: 1.25, p: 'jade', tpf: 3, fr: [4, 15] }); Gl(() => { if (!bm) KF().add(22, 'o', (ctx, u, q) => { const R = 1.5 * k * (0.7 + 0.5 * KF().eo3(q)), a = 1 - q, g = ctx.createRadialGradient(px, py - 1.1 * k, R * 0.1, px, py - 1.1 * k, R); g.addColorStop(0, 'rgba(240,255,250,' + a + ')'); g.addColorStop(0.6, 'rgba(150,235,205,' + 0.9 * a + ')'); g.addColorStop(1, 'rgba(25,120,100,0)'); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py - 1.1 * k, R, 0, TAU); ctx.fill(); });
          for (let i = 0; i < 6; i++) KF().qi({ x: px, y: py, z: 1.1, ang: i * Math.PI / 6, len: 5, w: 0.09, dur: 2, life: 16, motes: 3 }); KF().puff(px, py, 3); KF().leaves(px, py, 1.1, 30, { sp: 3, life: 46 }); });
        for (const e of foesAt(px, py, 2.6 * k)) G.damageOni(e, 1.4 * c.mul, true); shake(12); stop(12); }); } };
  DH.g_narukami = function (c, t, C) { const [r1, r2, r3] = C.rel, k = c.hh, T = c.a.T;
    if (init(c, T + 40, 0.9)) { shot(c, c.x + c.f * 0.8 * k, c.y, 1.6, 1.7, T + 40); clouds(T + 44); }   /* 烏雲聚集 */
    DH0.g_narukami(c, t, C);
    if (t > r1 && t < r2 && t % 5 === 0) Gl(() => KF().bolt(c.x + rnd(-3, 3) * k, c.y - 5.6 * k, c.x + rnd(-3, 3) * k, c.y - 4.2 * k, 6, 1.6, 1));   /* 雲裡的悶雷 */
    if (t === r2) for (let i = 0; i < 5; i++) c.later(i * 2, () => { const an = -1.2 + i * 0.6, x = c.x + Math.cos(an) * c.f * 2.1 * k, y = c.y + Math.sin(an) * 0.7 * k; strike(c, x, y, 3); for (const e of foesAt(x, y, 0.9 * k)) G.damageOni(e, 0.35 * c.mul, false); shake(3); });   /* 雷沿著刀光的弧線一路炸開 */
    if (t === r3) for (let i = 0; i < 9; i++) c.later(4 + i * 2, () => { const an = i * TAU / 9 - 1.57, x = c.x + Math.cos(an) * 2.5 * k, y = c.y + Math.sin(an) * 0.85 * k; strike(c, x, y, 5); shake(4); });
    if (t === r3) c.later(26, () => { for (let i = 0; i < 9; i++) { const an = i * TAU / 9, x = c.x + Math.cos(an) * 1.5 * k, y = c.y + Math.sin(an) * 0.5 * k; strike(c, x, y, 6); } for (const [d, w, dl] of [[0, 4.4, 0], [-2.1, 2.7, 4], [2.1, 2.7, 4]]) c.later(Math.max(1, dl), () => LV('spike', c.x + d * k, c.y - Math.abs(d) * 0.06 * k, { w: w * k, p: 'jade', tpf: 3 })); Gl(() => KF().smear({ x: c.x, y: c.y, f: c.f, cy: 0.5, r: 3.2, sq: 0.3, a0: Math.PI, a1: -Math.PI, w: 0.9, dur: 5, life: 22, tier: 2, solo: 0 })); for (const e of foesAt(c.x, c.y, 3.2 * k)) { G.damageOni(e, 0.9 * c.mul, true); e.stun = Math.max(e.stun || 0, 30); } shake(14); stop(12); }); };   /* 一圈落雷同時打下 */
  /* 技能補特效：千鳥＝一群鳥形風刃往前飛散；旋風薙＝身周旋風與葉片；立架拒＝風牆加厚 */
  function fxSkills() { const U = MV2.U.naginata, D = MV2.D.naginata; if (!U) return;
    const add = (d, fn) => { if (!d || d.__fx3) return; const r0 = d.run; d.__fx3 = 1; d.run = function (c, t) { const r = r0.apply(this, arguments); try { fn(c, t); } catch (x) {} return r; }; };
    if (D) add(D.wing_brace, (c, t) => { if (t === 2) wings(c, 28); });
    add(U.skill_chidori, (c, t) => { if (t === 2 || t === 12 || t === 22) { MV2.swallow(c, 3); Gl(() => { KF().qi({ x: c.x + c.f * 1.6 * c.hh, y: c.y, z: 0.6, ang: 0, len: 3.4, w: 0.09, dur: 2, life: 12, motes: 4 }); KF().leaves(c.x + c.f * c.hh, c.y, 0.6, 8, { sp: 2.2, life: 26 }); }); } }); }
  /* ---------- 掛上（每格對照參照，必要時補回） ---------- */
  const BASE = {}, WRP = {};
  function patch() { const D = MV2.D.naginata, U = MV2.U.naginata, L = MV2.HD.naginata;
    if (D) { for (const k in D) wrapRun(D[k]); if (D.upright_deny && D.upright_deny.run !== UPR.__r) { const d = D.upright_deny; d.__w = 0; d.run = UPR.run; wrapRun(d); UPR.__r = d.run; } }
    if (U) for (const k in DU) { const d = U[k]; if (d && d.run !== DU[k].run) d.run = DU[k].run; }
    if (L) for (const h of L) { const f = DH[h.id]; if (!f || h.run === WRP[h.id]) continue; const base = h.run; BASE[h.id] = base;
      WRP[h.id] = h.run = function (c, t) { if (t === 1) { base.call(this, c, 1); return; } const C = c.a._comp; if (C && C.rel) f(c, t, C); else base.call(this, c, t); }; } }
  const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0.apply(this, arguments); patch(); try { fxSkills(); } catch (x) {} };
  /* r3.197.0：拿薙刀時先備好龍捲風的手繪素材（已載入不重讀） */
  setInterval(() => { try { if (G.mode === 'play' && G.AFX && G.WPN && G.WPN.curId && G.WPN.curId() === 'naginata') { G.AFX.pre(['b_susanoo']); for (const [n, col] of STM) G.KF.cloud(n, col); } } catch (x) {} }, 2000);
})();
}));
