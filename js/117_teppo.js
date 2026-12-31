/* ==========================================================================
 * 神諭之地 — 117_teppo.js
 * 版本    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 和弓與鐵砲
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *           1130　115_yumi
 *           1150　117_teppo
 *           2910　320_teppo
 * ========================================================================== */

/* ■ 115_yumi
 * 依賴    : 111_katana_fx（G.KF）、92_lab（和弓招式、技、秘傳）、84_fxkit（MV2.fallArrow）、86_fx2（VX.draw2）。
 */
G.MOD(1130, '115_yumi', (function () {
  'use strict';
/* ===== r3.547 和弓資料搬入（逐字搬移；載入點從 78/81/82/83 移到這裡，期間沒有任何檔在載入時讀和弓資料；
 *       順序：招式(78) → 奧義(82，先建 MV2.U.yumi) → 秘傳(81) → 技能(83，併入 MV2.U.yumi)，與原本一致） ===== */
/* --- 原 78_mv_ranged.js 和弓 12 招 --- */
try {
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H, HH = G.FN.hh, S = G.FN.depth; if (!MV2 || !VX) return;
  const mark = c => { c.a.mvx.hit = 1; MV2.onHit(c.a); };   // 不需命中的招式（裝填、穩神…）也算數
  const focus = o => { if (H.focus > 0) { H.focus--; o.crit = 1; o.col = '150,210,255'; } return o; };
  const arrow = (c, o) => { c.muzzle(false, o.ang); return c.shoot(o.k || 'arrow', focus(Object.assign({ spd: 0.42, range: 9 }, o))); };
  const gather = (c, z, col, life) => VX.custom((o, ctx) => { const s = S(H.y), k = HH() * s, q = o.t / o.life, x = H.x + o.f * o.dx * k, y = H.y - z * k; ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 10; i++) { const a = i * 0.628 + o.t * 0.15, r = (1 - q) * k * 0.8; ctx.fillStyle = 'rgba(' + col + ',' + (0.3 + 0.6 * q) + ')'; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.6, 1.8 * s, 0, 6.283); ctx.fill(); }
      const g = ctx.createRadialGradient(x, y, 0, x, y, k * 0.25 * q + 2); g.addColorStop(0, 'rgba(255,255,255,' + q + ')'); g.addColorStop(1, 'rgba(' + col + ',0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, k * 0.25 * q + 2, 0, 6.283); ctx.fill(); ctx.restore(); }, life, 'o', { f: c.f, dx: G.WPN.curId() === 'teppo' ? 0.95 : 0.45 });
  const near = MV2.near;
  MV2.reg('yumi', {
    moving_shot: { n: '側閃雙矢', cat: '起', T: 28, cx: 20, run(c, t) { if (t <= 10) c.move(0, (G.IN.my || 0.6) * 0.07); if (t === 3) c.ghost(10); if (t === 10) arrow(c, { m: 1.0 }); } },
    quick_shot: { n: '疾走連矢', cat: '起', T: 26, cx: 19, run(c, t) { if (t === 5 || t === 11) arrow(c, { m: 0.7, ang: (t === 5 ? -0.03 : 0.03) }); } },
    covered_step: { n: '後翻射', cat: '起', T: 26, cx: 18, inv: 18, run(c, t) { if (t === 1) mark(c); if (t <= 12) c.move(-0.12, 0); if (t % 3 === 0 && t < 12) c.ghost(10); } },
    follow_shot: { n: '繞背追矢', cat: '連', T: 28, cx: 21, run(c, t) { if (t === 9) { const tg = near(c, 9); arrow(c, { m: 1.25, col: '140,200,255', home: tg, turn: 0.14, trail: 9, pierce: 1 }); } } },
    fan_release: { n: '換步扇矢', cat: '連', T: 30, cx: 23, run(c, t) { if (t === 10) for (let i = -1; i <= 1; i++) arrow(c, { m: 0.75, ang: i * 0.22 }); } },
    spread_shot: { n: '滑地散矢', cat: '連', T: 30, cx: 23, run(c, t) { if (t === 8) { for (let i = -2; i <= 2; i++) arrow(c, { m: 0.5, ang: i * 0.2, range: 4, spd: 0.5 }); VX.glow({ x: c.x + c.f * 0.45 * c.hh, y: c.y, z: 0.7, r: 0.5, col: '255,240,200', life: 8 }); } } },
    mark_aim: { n: '踏敵標矢', cat: '連', T: 26, cx: 18, run(c, t) { if (t === 8) { const e = near(c, 9); if (!e) return; mark(c); e.db = e.db || {}; e.db.mark = 20; e.db.markT = 360;
          VX.custom((o, ctx) => { if (e.st === 'dead' || !(e.db && e.db.markT > 0)) { o.t = o.life; return; } const s = S(e.y), k = HH() * s, y = e.y - k * (e.ratio || 1) * 1.15; ctx.save(); ctx.translate(e.x, y); ctx.rotate(o.t * 0.05); ctx.strokeStyle = 'rgba(255,80,70,.9)'; ctx.lineWidth = 2 * s;
            ctx.beginPath(); ctx.arc(0, 0, k * 0.16, 0, 6.283); ctx.stroke(); for (let i = 0; i < 4; i++) { ctx.rotate(1.5708); ctx.beginPath(); ctx.moveTo(k * 0.1, 0); ctx.lineTo(k * 0.24, 0); ctx.stroke(); } ctx.restore(); }, 360, 'o'); } } },
    piercing_shot: { n: '突進貫矢', cat: '收', T: 34, cx: 28, run(c, t) { if (t === 12) { arrow(c, { k: 'bigarrow', m: 1.6, pierce: 6, range: 11, spd: 0.55, def: 15, lv: 'mid', col: '255,225,150', onHit: e => VX.ring({ x: e.x, y: e.y, z: 0.5, r1: 0.6, sq: 1, life: 10, col: '255,230,170' }) }); G.SC.shake = 2; } } },
    full_aim: { n: '躍空滿弦', cat: '收', T: 44, cx: 38, run(c, t) { if (t === 1) gather(c, 0.7, '255,230,160', 24); if (t === 25) { arrow(c, { k: 'bigarrow', m: 2.4, pierce: 3, range: 12, spd: 0.7, lv: 'heavy', col: '255,240,190',
          onHit: e => { VX.glow({ x: e.x, y: e.y, z: 0.5, r: 0.8, col: '255,230,160', life: 10 }); VX.ring({ x: e.x, y: e.y, r1: 1.2, life: 14, col: '255,230,170' }); } }); G.SC.shake = 4; c.move(-0.2, 0); } } },
    denial_shot: { n: '迴身弓掃', cat: '收', T: 30, cx: 24, run(c, t) { if (t === 10) arrow(c, { m: 1.0, kb: 2.4, lv: 'mid', onHit: e => VX.ring({ x: e.x, y: e.y, r1: 0.9, life: 12, col: '255,240,210' }) }); } },
    steady_focus: { n: '閃身返矢', cat: '架', T: 30, cx: 22, noHit: 1, run(c, t) { if (t === 2) { mark(c); VX.glyph({ x: c.x, y: c.y, r: 0.8, life: 40, col: '150,210,255' }); } if (t === 16) { H.focus = 2; VX.glow({ x: c.x + c.f * 0.45 * c.hh, y: c.y, z: 0.7, r: 0.4, col: '150,210,255', life: 14 }); } } },
    lower_retreat: { n: '撲滾低矢', cat: '收', T: 30, cx: 24, inv: 12, run(c, t) { if (t === 2) { mark(c); const y = c.y; VX.shot({ k: 'arrow', x: H.x, y: H.y, z: HH() * S(y) * 0.9, vx: c.f * 1.5, vy: 0, grav: 0.9, vz: -3, col: '255,240,200', trail: 3,
            onLand: p => { VX.custom((o, ctx) => { const s = S(p.y), k = HH() * s; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(-1.2 * Math.sign(c.f)); VX.arrowShape(k * 0.4, k * 0.018, '255,230,160', false); ctx.restore(); }, 26, 'o');
              c.later(20, () => { VX.glow({ x: p.x, y: p.y, z: 0.1, r: 0.8, col: '255,230,160', life: 10 }); VX.ring({ x: p.x, y: p.y, r1: 1.0, life: 14, col: '255,230,170' }); c.hit({ shape: 'circle', x: p.x, y: p.y, r: 0.85, m: 1.0, lv: 'mid', kind: 'arrow' }); }); } }); }
        if (t <= 12) c.move(-0.12, 0); } }
  });
})();
} catch (e) { console.error('115_yumi 原78和弓段', e); }
/* --- 原 82_ult.js 和弓奧義「天穹萬矢」（必須在 83 段之前，維持 MV2.U.yumi 招式順序） --- */
try {
(function () {
  const MV2 = G.MV2, VX = G.VX, SC = G.SC, HH = G.FN.hh, S = G.FN.depth; if (!MV2 || !VX) return;
  const TAU = 6.2832, rnd = G.FN.rnd, big = (c, o) => c.hit(Object.assign({ lv: 'hiden' }, o));
  /* ---------- 和弓・天穹萬矢：射箭上天 → 目標地面展開光法陣 → 4 秒箭雨（素材箭斜落插地）；Lv5：每一箭都是光柱 ---------- */
  const tenkyu = { n: '天穹萬矢', T: 192, run(c, t) { const m = c.a.mvx, lv = m.lv || 1, k = c.hh;
      if (t === 1) { MV2.intro(c, '255,225,150', 192); const e = MV2.near(c, 8); m.p = e ? [e.x, e.y] : [c.x + c.f * 3 * k, c.y]; }
      if (t === 6) { c.muzzle(); c.shoot('bigarrow', { m: 0, ang: -1.3, spd: 0.9, range: 6, trail: 10, col: '255,230,160' }); }
      if (t === 14) { const [px, py] = m.p; VX.sigil({ x: px, y: py, r: 3.2, big: 1, life: 172, a: 0.38 }); VX.sigil({ x: px, y: py, r: 1.4, kind: 'raiden', life: 172, a: 0.3 });
        VX.custom((o, ctx) => { const kk = HH() * S(py), g = Math.min(1, o.t / 16), a = g * Math.min(1, (o.life - o.t) / 20) * (0.8 + 0.2 * Math.sin(o.t * 0.12)); if (VX.draw2) for (const [r, ry] of [[3.4, 0.24], [2.0, 0.24]]) VX.draw2(ctx, 'fx_sigil_shrine', 0, px, py - 4.3 * kk, r * g, { sy: ry, a, add: 1, raw: 1 }); }, 168, 'o'); }   /* r3.863.0：天上展開光陣（原本整片灰幕拿掉） */
      /* r3.863.0：三波箭雨，由遠到近、一波比一波密，最後一支巨箭（總箭數、總傷害不變：最後巨箭＝少掉的那 5 支） */
      const n = (lv >= 3 ? 72 : 48) - 5, W3 = [[24, 0.26], [66, 0.33], [108, 0.41]]; let cnt = 0, wv = 0; W3.forEach(([w0, q], i) => { const N = i < 2 ? Math.round(n * q) : n - Math.round(n * 0.26) - Math.round(n * 0.33), u = t - w0, L = 34; if (u >= 0 && u < L) { cnt = Math.floor((u + 1) * N / L) - Math.floor(u * N / L); wv = i; } });
      if (W3.some(q => q[0] === t)) { G.SC.shake = Math.max(G.SC.shake || 0, 5); c.muzzle(); }
      /* 光箭鋪滿整片天空（只是畫面，判定在下面那幾支） */
      W3.forEach(([w0], i) => { if (t >= w0 && t < w0 + 34 && MV2.skyArrow && m.p) for (let q = 0; q < 2 + i; q++) { const x = m.p[0] + (c.f * (1.8 - i * 1.4) + rnd(-3.4, 3.4)) * k, y = m.p[1] + rnd(-0.9, 0.9) * k; G.KF.use('holy', () => MV2.skyArrow(x + c.f * rnd(1.4, 2.2) * k, y - rnd(5.4, 6.8) * k, x, y, 7, 0.075, 7)); } });
      if (t === 152 && MV2.skyArrow) { const [px, py] = m.p; G.KF.use('holy', () => MV2.skyArrow(px + c.f * 2.4 * k, py - 7 * k, px, py, 16, 0.42, 26)); }
      if (t === 168) { const [px, py] = m.p; G.hitstop = Math.max(G.hitstop || 0, 11); G.SC.shake = Math.max(G.SC.shake || 0, 14); if (MV2.dustRing) MV2.dustRing(c, px, py, 2.8); G.KF.use('holy', () => { G.KF.crack(px, py, 2.8, 100, true); G.KF.burst(px, py, 0.4, 3.6); G.KF.light(px, py, 3.2, 34, 0.9, 0.6); }); big(c, { shape: 'circle', x: px, y: py, r: 2.6, m: (lv >= 5 ? 0.6 : 0.5) * 5, kind: 'arrow' }); }
      for (let z = 0; z < cnt; z++) { const [px0, py] = m.p, px = px0 + c.f * (1.5 - wv * 1.5) * k * (Math.random() < 0.6 ? 1 : 0), es = G.E.filter(e => e.st !== 'dead' && e.hp > 0 && Math.hypot(e.x - px, (e.y - py) * 1.6) < 3.2 * k), e = es.length && Math.random() < 0.65 ? es[Math.floor(Math.random() * es.length)] : null;
        const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * 3 * k, [x, y] = e ? [e.x + rnd(-0.25, 0.25) * k, e.y] : [px + Math.cos(a) * r, py + Math.sin(a) * r * 0.4];
        if (SC.walkable(x, y)) MV2.fallArrow(c, x, y, { col: '255,230,160', h: rnd(4.5, 6), dx: -c.f * rnd(0.6, 1.1), life: 12, r: 0.75, m: lv >= 5 ? 0.6 : 0.5, pillar: lv >= 5 }); } } };
  MV2.U.yumi = { ultimate_tenkyu: tenkyu };
})();
} catch (e) { console.error('115_yumi 原82和弓段', e); }
/* --- 原 81_hiden.js 和弓 5 招秘傳 --- */
try {
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H, HH = G.FN.hh, S = G.FN.depth; if (!MV2 || !VX) return;
  const TAU = 6.2832, rnd = G.FN.rnd;
  const tgt = (c, r) => MV2.near(c, r || 10) || null;
  const ptAhead = G.FN.ahead;
  const intro = MV2.intro, fall = MV2.fall, ghostAt = MV2.ghostAt, big = (c, o) => c.hit(Object.assign({ lv: 'hiden' }, o));
  function clone(c, x, y, face, life, col) { ghostAt(x, y, face, life); VX.glow({ x, y, z: 0.6, r: 0.7, col, life: Math.min(life, 18) }); }
  const D = {};
  const YM = '255,230,160';
  D.yumi = [
    { id: 'm_ryusei', n: '流星群', seq: ['quick_shot', 'fan_release', 'full_aim'], hint: '疾走，換步，躍空', clip: 'ultimate_tenkyu_basic', T: 90,
      run(c, t) { if (t === 1) intro(c, YM, 90); if (t === 6) { c.muzzle(); VX.thrust({ x: c.x, y: c.y, face: c.f, len: 5, w: 0.06, cy: 0.7, ang: -1.3, ext: 3, life: 12, col: YM, edge: '255,255,255', lines: 0 }); }
        if (t === 14) VX.custom((o, ctx) => { const a = Math.sin(Math.min(1, o.t / o.life) * 3.14); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'lighter'; const W = ctx.canvas.width; const g = ctx.createLinearGradient(0, 0, 0, ctx.canvas.height * 0.4); g.addColorStop(0, 'rgba(255,220,150,' + 0.35 * a + ')'); g.addColorStop(1, 'rgba(255,220,150,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, ctx.canvas.height * 0.4);
            ctx.strokeStyle = 'rgba(255,245,220,' + a + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(W * 0.2, 10); for (let i = 1; i < 8; i++) ctx.lineTo(W * (0.2 + i * 0.08), 10 + (i % 2 ? 22 : 6)); ctx.stroke(); ctx.restore(); }, 70, 'o');
        if (t >= 20 && t < 70 && t % 3 === 0) { const es = G.E.filter(e => e.st !== 'dead' && e.hp > 0 && Math.hypot(e.x - H.x, (e.y - H.y) * 1.6) < 7 * c.hh), e = es.length && Math.random() < 0.7 ? es[Math.floor(Math.random() * es.length)] : null, [x, y] = e ? [e.x + rnd(-0.3, 0.3) * c.hh, e.y] : [c.x + c.f * rnd(1, 5) * c.hh, c.y + rnd(-0.8, 0.8) * c.hh];
          fall(c, x, y, { col: YM, h: rnd(4, 6), dx: -c.f * rnd(0.6, 1.4), life: 12, len: rnd(1.4, 2.2), w: 2.5, arrow: 1, r: 0.7, m: 0.22 }); }
        if (t === 76) { const [x, y] = ptAhead(c, 2.5); VX.beam({ x, y, w: 0.6, h: 5, life: 22, col: YM }); VX.ring({ x, y, r1: 2.6, life: 20, col: '255,240,200', lw: 0.12 }); big(c, { shape: 'circle', x, y, r: 2.4, m: 1.2, kind: 'arrow' }); VX.flash(2); G.SC.shake = 6; } } },
    { id: 'm_amenoha', n: '天羽羽矢', seq: ['mark_aim', 'follow_shot', 'piercing_shot'], hint: '踏敵，繞背，突進', clip: 'skill_tenkyu_master', T: 56,
      run(c, t) { if (t === 1) { intro(c, YM, 56); const e = G.E.find(q => q.st !== 'dead' && q.db && q.db.markT > 0) || tgt(c, 9); c.a.mvx.p = e ? [e.x, e.y] : ptAhead(c, 3); } const [px, py] = c.a.mvx.p;
        if (t === 4) VX.glyph({ x: px, y: py, r: 1.4, life: 40, col: '255,90,70', spin: 0.08 });
        if (t === 24) fall(c, px, py, { col: '255,235,180', h: 7, dx: 0.001, life: 10, len: 3, w: 8, arrow: 1, big: 1, r: 1.5, m: 3.2, on: () => { VX.beam({ x: px, y: py, w: 0.55, h: 6, life: 22, col: '255,235,180' }); VX.glyph({ x: px, y: py, r: 1.8, life: 30, col: '255,235,180', spin: -0.06 }); VX.flash(2); G.SC.shake = 8; } }); } },
    { id: 'm_senba', n: '千羽', seq: ['moving_shot', 'spread_shot', 'fan_release'], hint: '側閃，滑地，換步', clip: 'special_fan', T: 50,
      run(c, t) { if (t === 1) intro(c, YM, 50); const k = c.hh, P = [[-0.6, -0.5], [-0.6, 0.5], [-1.1, -0.2], [-1.1, 0.3]];
        if (t === 6) P.forEach(([dx, dy]) => clone(c, c.x + c.f * dx * k, c.y + dy * k, c.f, 36, YM));
        if (t >= 14 && t <= 30 && t % 4 === 2) P.concat([[0, 0]]).forEach(([dx, dy]) => { for (let i = -2; i <= 2; i++) VX.shot({ k: 'arrow', x: c.x + c.f * (dx + 0.45) * k, y: c.y + dy * k, z: 0.7 * k, vx: c.f * 0.45 * k * Math.cos(i * 0.12), vy: Math.sin(i * 0.12) * 0.45 * k * 0.6, range: 8 * k, col: YM, trail: 3,
          onHit: e => { G.hitN(c.a, () => G.damageOni(e, 0.11 * c.mul, false)); VX.impact(e, 'light', 'arrow'); c.a.mvx.hit = 1; } }); }); } },
    { id: 'm_hamaya', n: '破魔矢', seq: ['steady_focus', 'full_aim', 'piercing_shot'], hint: '返矢，躍空，突進', clip: 'skill_tsuikon_master', T: 56,
      run(c, t) { if (t === 1) { intro(c, '255,255,255', 56); VX.glyph({ x: c.x, y: c.y, r: 1.2, life: 40, col: '255,250,230' }); }
        if (t === 22) { const p = c.shoot('orb', { spd: 0.6, range: 12, pierce: 99, r: 0.22, col: '255,250,230', m: 0.6, lv: 'heavy' }); VX.custom((o, ctx) => { if (p.dead) { o.t = o.life; return; } const s = S(p.y), k = HH() * s; ctx.save(); ctx.translate(p.x, p.y - p.z); ctx.rotate(o.t * 0.2); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,245,210,.8)'; ctx.lineWidth = 1.5 * s; ctx.beginPath(); ctx.arc(0, 0, 0.35 * k, 0, TAU); ctx.stroke(); for (let i = 0; i < 6; i++) { ctx.rotate(1.047); ctx.beginPath(); ctx.moveTo(0.25 * k, 0); ctx.lineTo(0.42 * k, 0); ctx.stroke(); } ctx.restore();
            if (o.t % 3 === 0) VX.glow({ x: p.x, y: p.y, z: p.z / k, r: 0.5, col: '255,245,210', life: 10 }); }, 40, 'o'); }
        if (t === 34) { for (let i = 0; i < 6; i++) c.later(i * 2, () => { const [x, y] = ptAhead(c, 1 + i * 1.7); VX.glow({ x, y, z: 0.6, r: 0.6, col: '255,250,230', life: 10 }); }); big(c, { shape: 'line', len: 11, w: 0.5, m: 2.0, kind: 'arrow', def: 30 }); VX.flash(2); G.SC.shake = 5; } } },
    { id: 'm_tsukikage', n: '月影', seq: ['covered_step', 'lower_retreat', 'follow_shot'], hint: '後翻，撲滾，繞背', clip: 'special_backshot', T: 54,
      run(c, t) { if (t === 1) { intro(c, '150,190,255', 54); VX.dim(54, 0.6); } if (t <= 10) { c.move(-0.12, 0); if (t % 3 === 0) ghostAt(H.x, H.y, H.face, 14); }
        if (t === 16 || t === 21 || t === 26) { const es = G.E.filter(e => e.st !== 'dead' && e.hp > 0).sort((a, b) => Math.hypot(a.x - H.x, a.y - H.y) - Math.hypot(b.x - H.x, b.y - H.y)), e = es[(t - 16) / 5 % Math.max(1, es.length)];
          c.shoot('arrow', { home: e, turn: 0.18, spd: 0.4, range: 10, col: '170,200,255', trail: 10, m: 0.9, lv: 'heavy', ang: (t - 21) * 0.08 - 0.3, onHit: q => { VX.ring({ x: q.x, y: q.y, r1: 1.2, life: 16, col: '170,200,255', lw: 0.08 }); VX.glow({ x: q.x, y: q.y, z: 0.5, r: 0.8, col: '170,200,255', life: 12 }); } }); } } }
  ];
  MV2.hiden('yumi', D.yumi);
})();
} catch (e) { console.error('115_yumi 原81和弓段', e); }
/* --- 原 83_skills.js 和弓技能 --- */
try {
(function () {
  const MV2 = G.MV2, VX = G.VX, HH = G.FN.hh, S = G.FN.depth; if (!MV2 || !VX) return;
  const TAU = 6.2832, rnd = G.FN.rnd, LV = G.FN.moveLv, BF = G.BUFF;
  const mark = G.FN.hitOnce;
  const buffFx = (c, col) => { VX.glyph({ x: c.x, y: c.y, r: 0.9, life: 40, col }); VX.glow({ x: c.x, y: c.y, z: 0.6, r: 0.8, col, life: 14 }); for (let i = 0; i < 10; i++) VX.spark({ x: c.x + rnd(-0.5, 0.5) * c.hh, y: c.y, z: 2, n: 1, ang: 1.57, spread: 0.2, spd: rnd(2, 4), g: -0.02, life: 26, col }); };
  const U = {};
  const arw = (c, o) => { c.muzzle(false, o.ang); return c.shoot(o.k || 'arrow', Object.assign({ spd: 0.42, range: 9, lv: 'mid' }, o)); };
  U.yumi = {
    skill_bakuretsu: { n: '爆裂矢', kind: 'skill', T: 34, run(c, t) { const lv = LV(c), r = 0.9 * (lv >= 3 ? 1.3 : 1); if (t === 12) { const boom = (x, y, rr, m) => { VX.blast({ x, y, r: rr * 0.9 }); VX.ring({ x, y, r1: rr * 1.4, life: 16, col: '255,200,120', lw: 0.1 }); VX.spark({ x, y, z: 6, n: 8, up: 3, spd: 6, col: '255,190,100' }); c.hit({ shape: 'circle', x, y, r: rr, m, lv: 'heavy', kind: 'blunt', kb: 1 }); G.SC.shake = 4; };
          const p = arw(c, { m: 0.4, col: '255,150,70', trail: 6, onHit: (e) => { boom(e.x, e.y, r, 1.8); if (lv >= 5) for (let i = 0; i < 3; i++) c.later(6 + i * 4, () => boom(e.x + rnd(-1, 1) * c.hh, e.y + rnd(-0.4, 0.4) * c.hh, r * 0.5, 0.5)); return false; }, onEnd: q => boom(q.x, q.y, r, 1.8) });
          VX.custom((o, ctx) => { if (p.dead) { o.t = o.life; return; } if (o.t % 2 === 0) VX.spark({ x: p.x, y: p.y, z: p.z, n: 1, spd: 1, g: 0.05, col: '255,160,70', life: 10 }); }, 60, 'o'); } } },
    skill_sanrenya: { n: '三連矢', kind: 'skill', T: 40, run(c, t) { const lv = LV(c), n = 3 + (lv >= 3 ? 2 : 0); for (let i = 0; i < n; i++) if (t === 5 + i * 6) arw(c, { m: 0.8, ang: (i - (n - 1) / 2) * 0.03, pierce: lv >= 5 && i === n - 1 ? 9 : 1, k: lv >= 5 && i === n - 1 ? 'bigarrow' : 'arrow', trail: 5 }); c.a.T = 14 + n * 6; } },
    skill_tenkyu: { n: '天弓', kind: 'skill', T: 140, run(c, t) { const lv = LV(c), m = c.a.mvx, dur = lv >= 3 ? 180 : 120; c.a.T = 20 + dur; if (t === 4) { c.muzzle(); VX.thrust({ x: c.x, y: c.y, face: c.f, len: 4, w: 0.06, cy: 0.7, ang: -1.3, ext: 3, life: 12, col: '255,230,160', edge: '255,255,255', lines: 0 }); const e = MV2.near(c, 9); m.p = e ? [e.x, e.y] : [c.x + c.f * 3 * c.hh, c.y]; }
        if (t >= 16 && t < 16 + dur && t % 15 === 0) { if (lv >= 5) { const e = MV2.near(c, 9); if (e) m.p = [e.x, e.y]; } const [px, py] = m.p, a = rnd(0, TAU), r = Math.sqrt(Math.random()) * 1.3 * c.hh, x = px + Math.cos(a) * r, y = py + Math.sin(a) * r * 0.4; MV2.fallArrow(c, x, y, { col: '255,230,160', h: rnd(4, 5.5), dx: -c.f * rnd(0.4, 1), life: 12, r: 0.7, m: 0.6 }); } } },
    skill_tsuikon: { n: '追魂矢', kind: 'skill', T: 32, run(c, t) { const lv = LV(c); if (t === 10) { const e = MV2.near(c, 10); const p = arw(c, { m: 1.6, col: '140,190,255', home: e, turn: 0.16, trail: 12, lv: 'heavy', onHit: q => { VX.glow({ x: q.x, y: q.y, z: 0.5, r: 0.6, col: '140,190,255', life: 10 }); if (lv >= 5) { q.db = q.db || {}; q.db.mark = 20; q.db.markT = 300; } } });
          VX.custom((o, ctx) => { if (p.dead) { o.t = o.life; return; } const s = S(p.y), k = HH() * s; ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const g = ctx.createRadialGradient(p.x, p.y - p.z, 0, p.x, p.y - p.z, (0.25 + i * 0.05) * k); g.addColorStop(0, 'rgba(180,215,255,.5)'); g.addColorStop(1, 'rgba(90,130,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x - Math.sign(p.vx) * i * 6 * s, p.y - p.z + Math.sin(o.t * 0.5 + i) * 3 * s, (0.25 + i * 0.05) * k, 0, TAU); ctx.fill(); } ctx.restore(); }, 80, 'o'); } } },
    special_backshot: { n: '移步回射', kind: 'skill', T: 36, run(c, t) { const lv = LV(c), D = 1.5 * (lv >= 3 ? 1.5 : 1); if (t <= 12) c.move(-D / 12, 0); if (t % 3 === 0 && t < 12) c.ghost(10); if (lv >= 5 && t < 12) c.inv(4); if (t === 10 || t === 16) arw(c, { m: 1.0, ang: t === 10 ? -0.04 : 0.04 }); } },
    special_fan: { n: '展弦封路', kind: 'skill', T: 32, run(c, t) { const lv = LV(c), n = 5 + (lv >= 3 ? 2 : 0); if (t === 10) { for (let i = 0; i < n; i++) arw(c, { m: 0.7, ang: (i - (n - 1) / 2) * (1.05 / (n - 1)), kb: lv >= 5 ? 0.8 : 0 }); VX.glow({ x: c.x + c.f * 0.45 * c.hh, y: c.y, z: 0.7, r: 0.5, col: '255,240,200', life: 8 }); } } },
    special_marked: { n: '標位貫矢', kind: 'skill', T: 32, run(c, t) { const lv = LV(c); if (t === 6) { const e = MV2.near(c, 10); if (!e) return; mark(c); e.db = e.db || {}; e.db.mark = lv >= 3 ? 25 : 15; e.db.markT = 300;
          VX.custom((o, ctx) => { if (e.st === 'dead' || !(e.db && e.db.markT > 0)) { o.t = o.life; return; } const s = S(e.y), k = HH() * s, y = e.y - k * (e.ratio || 1) * 1.15; ctx.save(); ctx.translate(e.x, y); ctx.rotate(o.t * 0.05); ctx.strokeStyle = 'rgba(255,80,70,.9)'; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.arc(0, 0, k * 0.16, 0, TAU); ctx.stroke(); for (let i = 0; i < 4; i++) { ctx.rotate(1.5708); ctx.beginPath(); ctx.moveTo(k * 0.1, 0); ctx.lineTo(k * 0.24, 0); ctx.stroke(); } ctx.restore(); }, 300, 'o');
          c.later(8, () => arw(c, { m: 1.0, home: e, turn: 0.2, trail: 6, col: '255,120,100' })); } } },
    special_tracking: { n: '凝神追點', kind: 'skill', T: 30, run(c, t) { const lv = LV(c); if (t === 2) { mark(c); buffFx(c, '150,210,255'); BF.add('home', lv >= 3 ? 5 : 3, 600); } } }
  };
  for (const w in U) MV2.U[w] = Object.assign(MV2.U[w] || {}, U[w]);
})();
} catch (e) { console.error('115_yumi 原83和弓段', e); }
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H, SC = G.SC, W = G.WPN, HH = G.FN.hh, S = G.FN.depth, TAU = 6.2832, rnd = G.FN.rnd;
  if (!MV2 || !VX) return;
  const KF = () => G.KF, Hy = fn => G.KF.use('holy', fn), Y = '255,214,140', isY = () => W.curId() === 'yumi';
  const muz = c => { const mz = W.muzzle && W.muzzle(); return mz ? mz : [c.x + c.f * 0.42 * c.hh, c.y - 0.64 * c.hh]; };
  const string = c => { const [x, y] = muz(c); Hy(() => KF().glint(x, c.y, (c.y - y) / c.hh, 0.22, 8)); };
  const arw = (c, o) => c.shoot(o.k || 'arrow', Object.assign({ spd: 0.42, range: 9, lv: 'mid', col: Y, from: c.a.r && !(W.muzzle && W.muzzle()) ? [0.42, 0.64] : undefined }, o));
  /* ---------- 金色羽毛（取代白色羽毛素材） ---------- */
  function feather(ctx, x, y, L, rot, a) { const C = KF().PAL.holy; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = a;
    ctx.globalCompositeOperation = 'screen'; KF().spr(ctx, C.T.gm, 0, 0, L * 1.6, L * 0.8, 0.35 * a); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(' + C.mid + ',0.92)'; ctx.beginPath(); ctx.moveTo(-L * 0.5, 0); ctx.quadraticCurveTo(-L * 0.1, -L * 0.2, L * 0.5, -L * 0.02); ctx.quadraticCurveTo(-L * 0.1, L * 0.16, -L * 0.5, 0); ctx.fill();
    ctx.fillStyle = 'rgba(' + C.lite + ',0.9)'; ctx.beginPath(); ctx.moveTo(-L * 0.55, 0); ctx.quadraticCurveTo(0, -L * 0.03, L * 0.5, -L * 0.02); ctx.quadraticCurveTo(0, L * 0.02, -L * 0.55, 0); ctx.fill(); ctx.restore(); }
  (function hd() { if (!VX.draw2) return G.WAIT(hd, 50); const d0 = VX.draw2; VX.draw2 = function (ctx, n, fi, x, y, k, o) { if (!isY() || (o && o.raw)) return d0.apply(this, arguments);
      if (n === 'obj_feather_white') { feather(ctx, x, y, (k || 1) * HH() * S(y) * 0.2, (o && o.rot) || 0, o && o.a !== undefined ? o.a : 1); return true; }
      if (n === 'fx_sigil_shrine') { if (o && o.add) return true; const C = KF().PAL.holy, s = S(y), R = (k || 1) * HH() * s * 0.9, a = o && o.a !== undefined ? o.a : 1; ctx.save(); ctx.globalCompositeOperation = 'screen';   // 神社法陣 → 地面神聖柔光
        KF().spr(ctx, C.T.gm, x, y, R * 2.4, R * 0.9, 0.5 * a); KF().spr(ctx, C.T.gl, x, y, R * 1.2, R * 0.45, 0.4 * a * (0.8 + 0.2 * Math.sin(G.t * 0.1))); ctx.restore();
        if (G.t % 6 === 0) Hy(() => KF().motes(x + rnd(-1, 1) * R, y, 0.05, 1, { up: 1.6, sp: 0.15, life: 40, sz: 0.8 })); return true; }
      return d0.apply(this, arguments); }; })();
  /* ---------- 箭：飛行柔光拖尾 ---------- */
  /* r3.190.0：箭的飛行重做——飛得更快（原本放慢到 45%，改 70%），沿實際路徑拖一道「深色襯底＋金＋白芯」的光帶（白天也清楚），
   * 箭頭一顆亮點與十字星；離弦瞬間弓前一圈被推開的氣與幾道短速度線。追蹤箭同一套（看得出轉彎）。 */
  const ADK = '70,44,10', AGD = '255,206,120', AWH = '255,252,240';
  function arrowFx(p, big) { const nm = !!(H.act && H.act.mvx && H.act.mvx.norm), w0 = (big ? 1.9 : 1) * (nm ? 0.5 : 1),   /* r3.194.0：普攻的箭光縮到一半、不放氣環與箭頭光團（原本滿畫面金光） */ x0 = p.x, y0 = p.y - p.z, P = [[x0, y0]]; let fin = 0, hold = 0; const a0 = Math.atan2(p.vy * 0.6, p.vx);
    Hy(() => KF().add(420, 'o', (ctx, u) => { if (p.sxr) return; const n = P.length, C = KF().PAL.holy;   /* r3.535：新箭（304 rShot）不再疊舊光帶 */ ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (u < 7 && !nm) { const k = HH() * S(p.y), q = u / 7, a = 1 - q; ctx.save(); ctx.translate(x0, y0); ctx.rotate(a0);   /* 離弦：氣環＋短速度線 */
        ctx.strokeStyle = 'rgba(' + ADK + ',' + (0.35 * a).toFixed(3) + ')'; ctx.lineWidth = Math.max(1.2, 0.02 * k * a * w0); ctx.beginPath(); ctx.ellipse(0.1 * k + 0.3 * k * q, 0, 0.022 * k * (1 + q), 0.1 * k * (1 + 1.2 * q) * w0, 0, -1.1, 1.1); ctx.stroke();
        ctx.strokeStyle = 'rgba(' + AWH + ',' + (0.9 * a).toFixed(3) + ')'; ctx.lineWidth = Math.max(1, 0.016 * k * a * w0); ctx.beginPath(); ctx.ellipse(0.1 * k + 0.3 * k * q, 0, 0.02 * k * (1 + q), 0.095 * k * (1 + 1.2 * q) * w0, 0, -1.1, 1.1); ctx.stroke();
        for (const [oy, l] of [[-0.09, 0.9], [0.08, 0.7], [-0.17, 0.5], [0.16, 0.45]]) { ctx.strokeStyle = 'rgba(' + AWH + ',' + (0.8 * a).toFixed(3) + ')'; ctx.lineWidth = Math.max(1, 0.012 * k); ctx.beginPath(); ctx.moveTo(0.15 * k + q * 0.5 * k, oy * k * w0); ctx.lineTo((0.15 + l) * k + q * 0.9 * k, oy * k * w0); ctx.stroke(); } ctx.restore(); }
      if (n < 2) return; const k = HH() * S(P[n - 1][1]);
      for (const [w, col, a] of [[0.06, ADK, 0.3], [0.036, AGD, 0.9], [0.013, AWH, 1]]) for (let i = 1; i < n; i++) { const v = Math.pow(i / (n - 1), 1.4); ctx.strokeStyle = 'rgba(' + col + ',' + (a * v).toFixed(3) + ')'; ctx.lineWidth = Math.max(0.6, w * k * v * w0); ctx.beginPath(); ctx.moveTo(P[i - 1][0], P[i - 1][1]); ctx.lineTo(P[i][0], P[i][1]); ctx.stroke(); }
      if (!p.dead) { const hx = P[n - 1][0], hy = P[n - 1][1]; ctx.globalCompositeOperation = 'screen'; KF().spr(ctx, C.T.gl, hx, hy, k * 0.5 * w0, k * 0.5 * w0, nm ? 0.35 : 0.8); ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = 'rgba(' + AWH + ',1)'; ctx.save(); ctx.translate(hx, hy); ctx.rotate(u * 0.3); for (let r = 0; r < 2; r++) { ctx.beginPath(); ctx.moveTo(-0.13 * k * w0, 0); ctx.quadraticCurveTo(0, -0.012 * k, 0.13 * k * w0, 0); ctx.quadraticCurveTo(0, 0.012 * k, -0.13 * k * w0, 0); ctx.fill(); ctx.rotate(Math.PI / 2); } ctx.restore(); } },
      (o, tt) => { if (p.sxr) { o.t = o.life; return; } if (!p.dead) { P.push([p.x, p.y - p.z]); if (P.length > (big ? 20 : 15)) P.shift(); if (tt % 4 === 0) KF().motes(p.x, p.y, p.z / (HH() * S(p.y)), 1, { sp: 0.15, up: -0.1, life: 16, sz: 0.7 }); }
        else { if (!fin) { fin = 1; P.push([p.x, p.y - p.z]); hold = P.length <= 3 ? 3 : 0; }   /* 近距離一格就命中：也留一道從弓到命中點的光痕 */ if (hold > 0) { hold--; return; } P.shift(); if (P.length > 4) P.shift(); if (P.length < 2) o.t = o.life; } })); }
  (function sh() { const s0 = VX.shot; VX.shot = function (o) { const mine = isY() && (o.k === 'arrow' || o.k === 'bigarrow') && !o.enemy && !o.grav && H.act;
      if (mine && !o.home) { const f = o.k === 'bigarrow' ? 1.45 : 1.55; o.vx *= f; o.vy *= f; }
      const p = s0.apply(this, arguments); if (p && mine) arrowFx(p, o.k === 'bigarrow'); return p; }; })();
  /* ---------- 天降箭：柔光拖尾、十字星光、柔光柱 ---------- */
  (function fa() { if (!MV2.fallArrow) return G.WAIT(fa, 50); const f0 = MV2.fallArrow;
    MV2.fallArrow = function (c, x, y, o) { if (!isY()) return f0.apply(this, arguments); o = o || {}; const life = o.life || 12, f = o.dx === undefined ? -c.f : Math.sign(o.dx) || -1, h = (o.h || 5), dx = (o.dx === undefined ? 0.8 : Math.abs(o.dx)), col = o.col || Y;
      VX.custom((q, ctx) => { const s = S(y), k = HH() * s, u = Math.min(1, q.t / life), px = x + f * dx * k * (1 - u), pz = h * k * (1 - u); if (u >= 1) return; const C = KF().PAL.holy, ux = -f * dx / Math.hypot(dx, h), uz = h / Math.hypot(dx, h);
        ctx.save(); ctx.globalCompositeOperation = 'screen'; for (let i = 1; i <= 5; i++) KF().spr(ctx, C.T.gm, px - ux * i * 0.22 * k, y - pz - uz * i * 0.22 * k, k * (0.4 - i * 0.05), k * (0.4 - i * 0.05), 0.5 - i * 0.08); ctx.globalCompositeOperation = 'source-over';
        ctx.translate(px, y - pz); ctx.rotate(Math.atan2(h, -f * dx)); VX.arrowShape(0.42 * k, 0.018 * k, col, !!o.big); ctx.restore(); }, life, 'o');
      c.later(life, () => { Hy(() => { KF().glint(x, y, 0.15, 0.4, 14); KF().leaves(x, y, 0.2, 2, { sp: 0.5, life: 34 }); KF().light(x, y, 0.6, 14, 0.4); });
        VX.custom((q, ctx) => { const s = S(y), k = HH() * s; ctx.save(); ctx.translate(x, y - 0.04 * k); ctx.rotate(Math.atan2(h, -f * dx)); ctx.globalAlpha = Math.min(1, (q.life - q.t) / 12); VX.arrowShape(0.3 * k, 0.018 * k, col, false); ctx.restore(); }, 40, 'g');   // 插地
        if (o.pillar) Hy(() => { KF().light(x, y, 0.9, 26, 0.55, 1.2); KF().motes(x, y, 0.2, 10, { up: 2.6, sp: 0.15, rx: 0.15, life: 32 }); });
        c.hit({ shape: 'circle', x, y, r: o.r || 0.75, m: o.m || 0.5, lv: o.pillar ? 'heavy' : 'mid', kind: 'arrow', col: o.col }); if (o.on) o.on(x, y); }); }; })();
  /* ---------- 標記：金色十字星光（跟著被標記的敵人，標記轉移時跟著換人） ---------- */

  (function mk() { if (!G.drawFx) return G.WAIT(mk, 50); const df0 = G.drawFx; G.drawFx = function () { const r = df0.apply(this, arguments); if (!isY()) return r; const ctx = G.ctx, C = KF().PAL.holy;
      for (const e of G.E) { if (e.st === 'dead' || !(e.db && e.db.mark && e.db.markT > 0)) continue; const k = HH() * S(e.y), y = e.y - k * (e.ratio || 1) * 1.15; ctx.save(); ctx.translate(e.x, y); ctx.rotate(G.t * 0.03); ctx.globalCompositeOperation = 'screen'; KF().spr(ctx, C.T.gm, 0, 0, k * 0.5, k * 0.5, 0.5); ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = 'rgba(' + C.mid + ',0.95)'; for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(k * 0.05, 0); ctx.quadraticCurveTo(k * 0.12, -k * 0.025, k * 0.2, 0); ctx.quadraticCurveTo(k * 0.12, k * 0.025, k * 0.05, 0); ctx.fill(); } ctx.restore(); } return r; }; })();
  /* ---------- 技：天穹的虛線圈、標位的紅準星 → 過濾掉（換成上面的神聖柔光／金色標記） ---------- */
  function filtered(fn) { return function (c, t) { const vc = VX.custom; VX.custom = function (draw, life, l, ex) { const src = draw ? String(draw) : '';
        if (/setLineDash/.test(src)) { const m = c.a.mvx; Hy(() => KF().add(life, 'g', (ctx, u) => { const p = m.p; if (!p) return; const k = HH() * S(p[1]), a = Math.min(1, u / 10, (life - u) / 12), C = KF().PAL.holy; ctx.globalCompositeOperation = 'screen';
              KF().spr(ctx, C.T.gm, p[0], p[1], k * 2.9, k * 1.05, 0.45 * a); KF().spr(ctx, C.T.gl, p[0], p[1], k * 1.4, k * 0.5, 0.35 * a * (0.8 + 0.2 * Math.sin(u * 0.12))); }, (o2, tt) => { const p = m.p; if (p && tt % 5 === 0) Hy(() => KF().motes(p[0] + rnd(-1.2, 1.2) * c.hh, p[1], 0.05, 1, { up: 2, sp: 0.1, life: 40, sz: 0.8 })); })); return {}; }
        if (/255,110,90/.test(src)) return {};
        return vc.apply(this, arguments); }; try { return fn.apply(this, arguments); } finally { VX.custom = vc; } }; }
  /* ---------- 秘傳 ---------- */
  const featherFall = (x, y) => { const z0 = rnd(1.4, 2.3), ph = rnd(0, TAU), sp = rnd(0.018, 0.026), big = rnd(1.1, 1.6); let z = z0;
    VX.custom((o, ctx) => { const k = HH() * S(y); z = Math.max(0, z - sp); const sw = Math.sin(o.t * 0.08 + ph), a = Math.min(1, o.t / 8, (o.life - o.t) / 14); feather(ctx, x + sw * 0.25 * k, y - z * k, big * k * 0.2, 0.5 + sw * 0.45, a * 0.95); }, Math.round(z0 / 0.022) + 10, 'o'); };
  const holyCut = e => { const k = HH() * S(e.y), r = e.ratio || 1; Hy(() => { KF().qi({ x: e.x + rnd(-0.1, 0.1) * k, y: e.y, z: r * rnd(0.35, 0.75), ang: rnd(-1.2, 1.2), len: 1.1 * Math.min(1.6, r), w: 0.07, dur: 2, life: 10, motes: 2 }); KF().glint(e.x, e.y, r * 0.55, 0.3, 10); }); };
  function upArrow(c) { const [x0, y0] = muz(c); Hy(() => KF().stab({ x: x0 - c.f * 0.25 * c.hh, y: c.y, f: c.f, cy: (c.y - y0) / c.hh, len: 2.2, w: 0.1, ang: -1.35, dur: 3, life: 12, tip: 1 })); }
  function moonBounce(c, e, n) { const seen = [e]; let cur = e, x = e.x, y = e.y, z = (e.ratio || 1) * 0.55, tx = x, ty = y, mv = 0, hopT = 0, left = n, sp = 0;   // 金色月牙在命中點旋斬，再依序彈向附近敵人
    VX.custom((q, ctx) => { sp += 0.45; const k = HH() * S(y); ctx.save(); ctx.translate(x, y - z * k); ctx.rotate(sp); Hy(() => KF().moonShape(ctx, 0, 0, 0.42 * k, 1, Math.min(1, (q.life - q.t) / 8), k)); ctx.restore(); }, 26 + n * 14, 'o',
      { step: (q, tt) => { if (tt % 2 === 0) Hy(() => KF().motes(x, y, z, 1, { sp: 0.5, life: 16 }));
          if (tt === 2) { G.hitN(c.a, () => G.damageOni(cur, 0.7 * c.mul, false, false)); VX.impact(cur, 'mid', 'cut'); c.a.mvx.hit = 1; }
          if (mv > 0) { x += (tx - x) / mv; y += (ty - y) / mv; mv--; if (mv === 0 && cur.st !== 'dead') { G.hitN(c.a, () => G.damageOni(cur, 0.7 * c.mul, false, false)); VX.impact(cur, 'mid', 'cut'); } return; }
          if (++hopT >= 12 && left > 0) { hopT = 0; const nx = G.E.filter(q2 => q2.st !== 'dead' && q2.hp > 0 && !seen.includes(q2) && Math.hypot(q2.x - x, (q2.y - y) * 1.6) < 3.2 * HH() * S(y)).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
            if (!nx) { left = 0; q.life = Math.min(q.life, q.t + 10); return; } seen.push(nx); cur = nx; tx = nx.x; ty = nx.y; mv = 8; left--; } } }); }
  const near3 = (c, n) => G.E.filter(e => e.st !== 'dead' && e.hp > 0 && !e.bb && Math.hypot(e.x - c.x, (e.y - c.y) * 1.6) < 9 * c.hh).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y)).slice(0, n);
  const DH = {
    m_amenoha(c, t, C) { const [r1, r2, r3] = C.rel, m = c.a.mvx, k = c.hh;
      if (t === r1) { m.es = near3(c, 3); m.es.forEach(e => { e.db = e.db || {}; e.db.mark = 20; e.db.markT = 300; }); }
      if (t === r2) { string(c); upArrow(c); const es = m.es && m.es.length ? m.es : null, cx = es ? es.reduce((a, e) => a + e.x, 0) / es.length : c.x + c.f * 3 * k, cy = es ? es.reduce((a, e) => a + e.y, 0) / es.length : c.y;
        Hy(() => KF().light(cx, cy, 2, 70, 0.35)); for (let i = 0; i < 26; i++) c.later(6 + i * 2, () => featherFall(cx + rnd(-1.6, 1.6) * k, cy + rnd(-0.5, 0.5) * k)); }
      if (t === r3 && m.es) { string(c); m.es.forEach((e, j) => { for (let i = 0; i < 5; i++) c.later(j * 2 + i * 5, () => { if (e.st === 'dead' || e.hp <= 0) return; holyCut(e); G.hitN(c.a, () => G.damageOni(e, 0.35 * c.mul, i === 4, false)); VX.impact(e, i === 4 ? 'heavy' : 'light', 'arrow'); m.hit = 1; }); }); } },
    m_senba(c, t, C) { const [r1, r2, r3] = C.rel, m = c.a.mvx, hitE = m.he = m.he || new Set(), on = e => hitE.add(e);
      if (t < r1) c.move(0, 0.025);
      if (t === r1) { string(c); arw(c, { m: 0.5, onHit: on }); }
      if (t === r2 || t === r3) { string(c); for (let i = 0; i < 5; i++) featherFall(c.x + c.f * rnd(0.2, 0.8) * c.hh, c.y + rnd(-0.2, 0.2) * c.hh); for (let i = -4; i <= 4; i++) arw(c, { m: 0.28, ang: i * 0.11, range: t === r2 ? 6 : 9, onHit: on }); }
      if (t === r3 + 18) [...hitE].forEach((e, i) => c.later(i * 4, () => { if (e.st === 'dead') return; Hy(() => { KF().glint(e.x, e.y, (e.ratio || 1) * 0.5, 0.45, 14); KF().burst(e.x, e.y, (e.ratio || 1) * 0.5, 1.2); }); G.hitN(c.a, () => G.damageOni(e, 0.6 * c.mul, false, false)); m.hit = 1; })); },
    m_tsukikage(c, t, C) { const [, , r3] = C.rel;
      if (t < 14) { c.move(-0.04, 0); if (t === 4 || t === 9) c.ghost(10); }
      if (t === r3) { string(c); arw(c, { m: 1.0, col: '255,225,160', home: MV2.near(c, 9), turn: 0.2, onHit: e => moonBounce(c, e, 3) }); } }
  };
  /* ==================== r3.81.0 和弓：神聖大範圍清怪 ==================== */
  /* 光球炸裂（光羽觸敵、小箭落地） */
  const orbBurst = (x, y, z) => Hy(() => { KF().burst(x, y, z, 1.3); KF().glint(x, y, z, 0.32, 10); KF().light(x, y, 0.6, 12, 0.4, z); });
  /* 神聖光爆：柔光爆＋十字星光＋金羽往外爆散＋上升光點；m 有值才判定 */
  function holyBoom(c, x, y, R, m, lv) { Hy(() => { KF().burst(x, y, 0.4, 1.6 + R); KF().light(x, y, R * 1.3, 22, 0.55, 0.5); KF().glint(x, y, 0.5, 0.45 + R * 0.2, 14); KF().leaves(x, y, 0.4, 4 + Math.round(R * 4), { sp: 1.4 + R * 0.5, life: 42, rx: 0.3 }); KF().motes(x, y, 0.2, 6 + Math.round(R * 3), { up: 1.8, sp: 0.6, life: 32, rx: R * 0.4 }); });
    if (m) c.hit({ shape: 'circle', x, y, r: R, m, lv: lv || 'heavy', kind: 'arrow' }); SC.shake = Math.max(SC.shake || 0, R > 1.8 ? 5 : 3); }
  /* 光羽飄落（千本櫻式：翻轉、搖擺、慢慢落下）；碰到敵人就光球炸裂並造成傷害 */
  function featherStorm(c, px, py, R, frames, every, dmg, per) { const F = [];
    Hy(() => KF().add(frames + 140, 'o', (ctx) => { for (const p of F) { if (p.dead) continue; const k = HH() * S(p.y), sw = Math.sin(p.t * 0.08 + p.ph); feather(ctx, p.x + sw * 0.3 * k, p.y - p.z * k, p.L * k, 0.5 + sw * 0.6 + p.rot, p.a); } },
      (o, tt) => { if (tt < frames && tt % every === 0) for (let i = 0; i < (per || 2); i++) { const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * R; F.push({ x: px + Math.cos(a) * r * c.hh, y: py + Math.sin(a) * r * 0.4 * c.hh, z: rnd(1.6, 2.7), sp: rnd(0.015, 0.025), ph: rnd(0, TAU), t: 0, L: rnd(0.3, 0.42), rot: rnd(-0.3, 0.3), a: 0 }); }
        for (const p of F) { if (p.dead) continue; p.t++; p.z -= p.sp; p.a = Math.min(1, p.t / 8); const k = HH() * S(p.y), sx = p.x + Math.sin(p.t * 0.08 + p.ph) * 0.3 * k;
          if (p.z <= 0) { p.dead = 1; Hy(() => KF().glint(sx, p.y, 0.05, 0.2, 8)); continue; }
          for (const e of G.E) { if (e.st === 'dead' || e.hp <= 0 || e.bb) continue; const ek = HH() * S(e.y), r = e.ratio || 1; if (Math.abs(e.x - sx) < 0.3 * ek * r && Math.abs(e.y - p.y) < 0.3 * ek && p.z * k < ek * r * 1.05) { p.dead = 1; orbBurst(sx, e.y, p.z * k / ek); G.hitN(c.a, () => G.damageOni(e, dmg * c.mul, false, false)); VX.impact(e, 'light', 'arrow'); c.a.mvx && (c.a.mvx.hit = 1); break; } } } })); }
  /* 天降巨光矢（破魔矢）：垂直落下，後拖柔光 */
  function bigFall(x, y, life) { VX.custom((q, ctx) => { const k = HH() * S(y), u = Math.min(1, q.t / life), pz = (1 - u * u) * 6 * k, C = KF().PAL.holy; if (u >= 1) return; ctx.save(); ctx.globalCompositeOperation = 'screen';
      for (let i = 1; i <= 7; i++) KF().spr(ctx, C.T.gm, x, y - pz - i * 0.32 * k, k * (0.6 - i * 0.05), k * (0.9 - i * 0.06), 0.6 - i * 0.07); KF().spr(ctx, C.T.gl, x, y - pz, k * 0.9, k * 0.9, 0.7); ctx.globalCompositeOperation = 'source-over';
      ctx.translate(x, y - pz); ctx.rotate(Math.PI / 2); VX.arrowShape(1.5 * k, 0.05 * k, Y, true); ctx.restore(); }, life + 1, 'o'); }
  /* 追蹤箭軌跡：沿實際飛行路線留一道漸細金光（看得出轉彎） */
  /* 追魂矢：Lv1 1 支／Lv3 3 支／Lv5 5 支，先扇形散開再各自追不同目標 */
  function tsuikon(base) { return function (c, t) { const sh = c.shoot, vc = VX.custom, lv = c.a.mvx.lv || 1;
    c.shoot = function (k, o) { const n = lv >= 5 ? 5 : lv >= 3 ? 3 : 1, T = near3(c, n).reverse(), fire = i => sh.call(c, k, Object.assign({}, o, { col: Y, home: T.length ? T[i % T.length] : o.home, ang: n > 1 ? (i % 2 ? -1 : 1) * (0.5 + 0.12 * i) : 0, turn: 0.09, pierce: 2 }));   // 遠的先射、左右交錯張開，一支一支看得出來
      for (let i = 1; i < n; i++) c.later(i * 3, () => { fire(i); if (i % 2) string(c); }); return fire(0); };
    VX.custom = function (draw) { if (/160,205,255/.test(String(draw))) return {}; return vc.apply(this, arguments); };
    try { return base.call(this, c, t); } finally { c.shoot = sh; VX.custom = vc; } }; }
  /* 天弓：箭更密、範圍更大 */
  function tenkyuMore(base) { return function (c, t) { const r = base.call(this, c, t), m = c.a.mvx; if (m.p && t > 24 && t < c.a.T - 8) { const L = c.a.T - 34, q = (t - 25) % 36, last = t - 25 >= Math.floor(L / 36 - 1) * 36, N = last ? 3 : 2; if (q < 9 && MV2.skyArrow) for (let z = 0; z < N; z++) { const an = rnd(0, TAU), rr = Math.sqrt(Math.random()) * 2.2 * c.hh, x = m.p[0] + Math.cos(an) * rr, y = m.p[1] + Math.sin(an) * rr * 0.42; Hy(() => MV2.skyArrow(x + c.f * rnd(1.2, 2) * c.hh, y - rnd(4.6, 5.8) * c.hh, x, y, 7, last ? 0.085 : 0.065, 7)); } if (q === 0) SC.shake = Math.max(SC.shake || 0, last ? 5 : 3); }   /* r3.863.0：一波一波落下，每波都看得到箭身，最後一波最密（畫面用，判定照舊） */
    if (m.p && t > 24 && t < c.a.T - 12 && t % 8 === 4) { const a = rnd(0, TAU), rr = Math.sqrt(Math.random()) * 2.1 * c.hh; MV2.fallArrow(c, m.p[0] + Math.cos(a) * rr, m.p[1] + Math.sin(a) * rr * 0.4, { col: Y, h: rnd(4, 5.5), dx: -c.f * rnd(0.3, 0.7), life: 12, r: 0.7, m: 0.5 }); } return r; }; }
  /* 爆裂矢 → 神聖光爆（範圍 1.2H，Lv3 1.55H；Lv5 再分裂三團小光爆） */
  function bakuretsu(c, t) { const lv = c.a.mvx.lv || 1, R = 1.2 * (lv >= 3 ? 1.3 : 1); if (t !== 12) return; string(c);
    arw(c, { m: 0.4, col: Y, onHit: e => { holyBoom(c, e.x, e.y, R, 1.8); if (lv >= 5) for (let i = 0; i < 3; i++) c.later(6 + i * 4, () => holyBoom(c, e.x + rnd(-1, 1) * c.hh, e.y + rnd(-0.4, 0.4) * c.hh, R * 0.55, 0.5)); return false; }, onEnd: q => holyBoom(c, q.x, q.y, R, 1.8) }); }
  const DH2 = {
    /* 破魔矢：朝天一箭 → 天空裂光 → 巨光矢垂直落下 → 神社法陣（原素材）＋放射光紋＋金羽爆散 → 2 秒光羽飄落，碰到敵人光球炸裂 */
    m_hamaya(c, t, C) { const [, , r3] = C.rel, m = c.a.mvx, k = c.hh;
      if (t === 2) { const e = MV2.near(c, 9); m.p = e ? [e.x, e.y] : [c.x + c.f * 3 * k, c.y]; }
      if (t > C.st[1] && t < r3 && t % 6 === 0) string(c);
      if (t === r3) { string(c); upArrow(c); const [px, py] = m.p;
        c.later(6, () => Hy(() => { KF().glint(px, py, 5.4, 1.1, 22); KF().light(px, py, 1.3, 24, 0.5, 5.2); KF().motes(px, py, 5.2, 14, { sp: 1.3, life: 26 }); }));
        c.later(12, () => bigFall(px, py, 8));
        c.later(20, () => { SC.shake = Math.max(SC.shake || 0, 7); Hy(() => { KF().crack(px, py, 2.5, 80, true); KF().burst(px, py, 0.3, 3.6); KF().light(px, py, 2.7, 32, 0.6, 0.4); KF().light(px, py, 0.9, 26, 0.6, 1.6); KF().leaves(px, py, 0.3, 18, { sp: 2.6, life: 48, rx: 0.4 }); KF().motes(px, py, 0.2, 18, { up: 3, sp: 0.3, rx: 0.3, life: 40 }); });
          c.hit({ shape: 'circle', x: px, y: py, r: 2.5, m: 2.2, lv: 'hiden', kind: 'arrow', def: 30 });
          VX.custom((o, ctx) => { const a = Math.min(1, o.t / 6, (o.life - o.t) / 16) * (0.85 + 0.15 * Math.sin(o.t * 0.15)); VX.draw2(ctx, 'fx_sigil_shrine', 0, px, py, 2.1, { sy: 0.4, a, raw: 1 }); VX.draw2(ctx, 'fx_sigil_shrine', 0, px, py, 2.1, { sy: 0.4, a: a * 0.35, add: 1, raw: 1 }); }, 150, 'g',
            { step: (o, tt) => { if (tt % 22 === 4) c.hit({ shape: 'circle', x: px, y: py, r: 2.4, m: 0.5, lv: 'mid', kind: 'arrow', def: 30 }); } });
          featherStorm(c, px, py, 2.4, 120, 3, 0.3, 2); }); } },
    /* 流星群：箭雨範圍 2.2H、落地光球炸裂；收尾神聖大光爆 */
    m_ryusei(c, t, C) { const [r1, r2, r3] = C.rel, m = c.a.mvx, k = c.hh;
      if (t === 2) { const e = MV2.near(c, 9); m.p = e ? [e.x, e.y] : [c.x + c.f * 3 * k, c.y]; }
      if (t === r1 || t === r1 + 5 || t === r2 || t === r3) { string(c); upArrow(c); }
      if (t > r1 + 8 && t < r3 + 8 && t % 3 === 0) { const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * 2.2 * k, x = m.p[0] + Math.cos(a) * r, y = m.p[1] + Math.sin(a) * r * 0.4; MV2.fallArrow(c, x, y, { col: Y, h: rnd(4, 5.5), dx: -c.f * rnd(0.3, 0.6), life: 10, r: 0.7, m: 0.25, on: (x2, y2) => orbBurst(x2, y2, 0.15) }); }
      if (t === r3) c.later(14, () => { const [px, py] = m.p; holyBoom(c, px, py, 2.3, 1.6, 'hiden'); Hy(() => KF().light(px, py, 1.0, 26, 0.55, 1.6)); }); },
    /* 天羽羽矢：鎖 5 隻 → 光羽飄落 → 一支巨光矢貫穿整個畫面，沿線光爆；被鎖定者再受金色光斬 */
    m_amenoha(c, t, C) { const [r1, r2, r3] = C.rel, m = c.a.mvx, k = c.hh;
      if (t === r1) { m.es = near3(c, 5); m.es.forEach(e => { e.db = e.db || {}; e.db.mark = 20; e.db.markT = 300; }); }
      if (t === r2) { string(c); upArrow(c); const es = m.es && m.es.length ? m.es : null, cx = es ? es.reduce((a, e) => a + e.x, 0) / es.length : c.x + c.f * 3 * k, cy = es ? es.reduce((a, e) => a + e.y, 0) / es.length : c.y; featherStorm(c, cx, cy, 2.0, 40, 3, 0.2, 2); }
      if (t === r3) { string(c); const sk = new Set(); arw(c, { k: 'bigarrow', m: 1.6, spd: 0.85, range: 11, pierce: 99, lv: 'hiden', onHit: e => { if (sk.has(e)) return; sk.add(e); holyBoom(c, e.x, e.y, 0.9); } });
        for (let i = 1; i <= 5; i++) c.later(i * 2, () => Hy(() => KF().light(c.x + c.f * i * 1.8 * k, c.y, 1.0, 20, 0.4, 0.6)));
        if (m.es) m.es.forEach((e, j) => { for (let i = 0; i < 3; i++) c.later(10 + j * 2 + i * 5, () => { if (e.st === 'dead' || e.hp <= 0) return; holyCut(e); G.hitN(c.a, () => G.damageOni(e, 0.4 * c.mul, i === 2, false)); VX.impact(e, i === 2 ? 'heavy' : 'light', 'arrow'); m.hit = 1; }); }); } },
    /* 千羽：兩波九箭扇射 → 前方 6H 扇形天降光箭，落地光球炸裂 → 中箭者光爆 */
    m_senba(c, t, C) { const [r1, r2, r3] = C.rel, m = c.a.mvx, hitE = m.he = m.he || new Set(), on = e => hitE.add(e), k = c.hh;
      if (t < r1) c.move(0, 0.025);
      if (t === r1) { string(c); arw(c, { m: 0.5, onHit: on }); }
      if (t === r2 || t === r3) { string(c); for (let i = -4; i <= 4; i++) arw(c, { m: 0.28, ang: i * 0.11, range: t === r2 ? 6 : 9, onHit: on }); }
      if (t === r3) for (let i = 0; i < 28; i++) c.later(6 + i * 2, () => { const d = rnd(1.2, 6), w = d * 0.3, x = c.x + c.f * d * k, y = c.y + rnd(-w, w) * k * 0.5; MV2.fallArrow(c, x, y, { col: Y, h: rnd(4, 5.5), dx: -c.f * rnd(0.3, 0.6), life: 10, r: 0.6, m: 0.3, on: (x2, y2) => orbBurst(x2, y2, 0.15) }); });
      if (t === r3 + 30) [...hitE].forEach((e, i) => c.later(i * 3, () => { if (e.st === 'dead') return; holyBoom(c, e.x, e.y, 0.8); G.hitN(c.a, () => G.damageOni(e, 0.6 * c.mul, false, false)); m.hit = 1; })); },
    /* 月影：後滑留下分身 → 本體與分身同時放箭交叉在目標 → 交叉點神聖大光爆＋月牙連彈 5 次 */
    m_tsukikage(c, t, C) { const [, , r3] = C.rel, m = c.a.mvx;
      if (t === 1 || t === 2) { m.x0 = m.x0 || c.x; m.y0 = m.y0 || c.y; }
      if (t < 14) { c.move(-0.04, 0); if (t === 4 || t === 9) c.ghost(10); }
      if (t === 14 && MV2.ghostAt) MV2.ghostAt(m.x0, m.y0, H.face, r3 - 14 + 20);
      if (t === r3) { string(c); const e = MV2.near(c, 9); arw(c, { m: 1.0, col: Y, home: e, turn: 0.2, onHit: q => moonBounce(c, q, 5) });
        if (e) { const x0 = m.x0, y0 = m.y0 - 0.64 * c.hh, tx = e.x, ty = e.y - (e.ratio || 1) * 0.55 * c.hh, L = 10;   // 分身的光箭
          VX.custom((q, ctx) => { const u = Math.min(1, q.t / L), k = HH() * S(e.y), x = x0 + (tx - x0) * u, y = y0 + (ty - y0) * u, C2 = KF().PAL.holy; if (u >= 1) return; ctx.save(); ctx.globalCompositeOperation = 'screen'; for (let i = 1; i <= 4; i++) KF().spr(ctx, C2.T.gm, x - (tx - x0) / L * i * 0.6, y - (ty - y0) / L * i * 0.6, k * (0.3 - i * 0.04), k * (0.3 - i * 0.04), 0.5 - i * 0.1); ctx.globalCompositeOperation = 'source-over'; ctx.translate(x, y); ctx.rotate(Math.atan2(ty - y0, tx - x0)); VX.arrowShape(0.42 * k, 0.018 * k, Y, false); ctx.restore(); }, L + 1, 'o');
          c.later(L + 2, () => { if (e.st === 'dead') return; holyBoom(c, e.x, e.y, 2.0, 1.6, 'hiden'); }); } } }
  };
  Object.assign(DH, DH2);
  /* ====================== r3.190.0 秘傳演出層（暗場、運鏡、主視覺）；月影整招重做 ====================== */
  const shot = (c, x, y, up, zoom, Tn, n) => MV2.mx.cam(c, x, y, up, zoom, n === undefined ? 9 : n, Tn);   /* 運鏡共用 77_moves */
  const cinit = (c, Tn, dim) => { const m = c.a.mvx; if (m.cin) return false; m.cin = 1; VX.dim(Tn, dim); return true; };
  const shk = G.FN.shake, hstop = G.FN.hitstop;
  /* 主角暫時消失（月影） */
  (function hide() { if (!G.drawHero) return G.WAIT(hide, 50); const d0 = G.drawHero; G.drawHero = function () { if (H._hid && G.t < H._hid) return; return d0.apply(this, arguments); }; })();
  /* 滿月：象牙白圓盤＋光暈＋淡淡的月海；get(u) 回傳 [x, y, R, alpha] */
  function moonDisc(get) { KF().sky((ctx, u, a) => { const [x, y, R] = get(u); const C = KF().PAL.holy; ctx.globalCompositeOperation = 'screen'; KF().spr(ctx, C.T.gl, x, y, R * 5.2, R * 5.2, 0.5 * a); KF().spr(ctx, C.T.gm, x, y, R * 3.2, R * 3.2, 0.5 * a); ctx.globalCompositeOperation = 'source-over';
      const im = KF().moonIm(); if (im) { ctx.globalAlpha = a; ctx.drawImage(im, x - R, y - R, R * 2, R * 2); ctx.globalAlpha = 1; } else { ctx.fillStyle = 'rgba(248,242,222,' + a + ')'; ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fill(); } }); }
  /* 月上的主角剪影（拉弓，朝下瞄準） */
  function moonHero(get, life, face) { const u0 = W.unit && W.unit(), tint = G.KT && G.KT.tintOf; if (!u0 || !tint) return;
    KF().add(life, 'g', (ctx, u) => { const p2 = G.SKIN2 && G.SKIN2.pose(), uu = p2 ? p2.u : u0, fr = p2 ? p2.fr : G.heroFrame && G.heroFrame(); if (!fr) return; const [x, y, R, a] = get(u); if (a <= 0.01) return; let im; try { im = tint(uu, fr, '20,16,34'); } catch (e) { return; }
      const sc = R * 1.55 * (p2 ? p2.k : W.actK(H.act && H.act.name) / (u0.refH || 130)); ctx.save(); ctx.translate(x - face * R * 0.1, y + R * 0.62); ctx.scale(face, 1); ctx.rotate(0.42); ctx.globalAlpha = a; ctx.drawImage(im, -fr[4] * sc, -fr[5] * sc, fr[2] * sc, fr[3] * sc); ctx.restore(); }, undefined, () => H.y); }
  /* 天上射下來的光箭：dur 格飛到，之後光痕留幾格 */
  function skyArrow(x0, y0, x1, y1, dur, w, hold) { hold = hold || 6; KF().add(dur + hold, 'o', (ctx, u) => { const k = HH() * S(y1), q = Math.min(1, u / dur), e = q * q, hx = x0 + (x1 - x0) * e, hy = y0 + (y1 - y0) * e, a = u <= dur ? 1 : 1 - (u - dur) / hold, t0 = Math.max(0, e - (u <= dur ? 0.55 : 1)), tx = x0 + (x1 - x0) * t0, ty = y0 + (y1 - y0) * t0; ctx.lineCap = 'round';
      for (const [ww, col, al] of [[w * 2.2, ADK, 0.3], [w * 1.3, AGD, 0.9], [w * 0.45, AWH, 1]]) { const g = ctx.createLinearGradient(tx, ty, hx, hy); g.addColorStop(0, 'rgba(' + col + ',0)'); g.addColorStop(1, 'rgba(' + col + ',' + (al * a).toFixed(3) + ')'); ctx.strokeStyle = g; ctx.lineWidth = Math.max(1, ww * k); ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke(); }
      if (u <= dur) { ctx.globalCompositeOperation = 'screen'; KF().spr(ctx, KF().PAL.holy.T.gl, hx, hy, k * w * 14, k * w * 14, 0.9); } }, undefined, y1); }
  MV2.skyArrow = skyArrow; MV2.dustRing = dustRing;   /* 奧義天穹萬矢也用 */
  /* 粉塵四散：一圈往外推開的塵霧＋碎石 */
  function dustRing(c, x, y, R) { Hy(() => { for (let w = 0; w < 2; w++) for (let i = 0; i < 10; i++) c.later(w * 5 + (i % 3), () => Hy(() => { const an = i / 10 * TAU + w * 0.3, r = R * (0.45 + w * 0.5) * c.hh; KF().puff(x + Math.cos(an) * r, y + Math.sin(an) * r * 0.42, 1.8 + w * 0.9); })); KF().rocks && KF().rocks(x, y, 26, R * 1.0); KF().puff(x, y, 3.6); }); }
  /* 天光：從天頂往下灑的幾道光 */
  const LV = (n, x, y, o) => !!(G.AFX && G.AFX.lv && G.AFX.lv(n, x, y, o));   /* 手繪特效（129 AFX.lv）；圖還沒到＝false */
  function godRays(x, y, life, Hk) { const C = KF().PAL.holy; KF().add(life, 'g', (ctx, u) => { const k = HH() * S(y), a = Math.min(1, u / 8) * Math.min(1, (life - u) / 12); ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < 7; i++) { const an = (i - 3) * 0.17 + Math.sin(u * 0.03 + i) * 0.03, w = (0.2 + (i % 3) * 0.12) * k, L = Hk * k, tx = x, ty = y - L, bx = x + Math.sin(an) * L * 1.1; const g = ctx.createLinearGradient(tx, ty, bx, y); g.addColorStop(0, 'rgba(' + C.lite + ',' + (0.5 * a).toFixed(3) + ')'); g.addColorStop(1, 'rgba(' + C.mid + ',0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(tx - w * 0.15, ty); ctx.lineTo(tx + w * 0.15, ty); ctx.lineTo(bx + w, y); ctx.lineTo(bx - w, y); ctx.closePath(); ctx.fill(); } }, undefined, y); }
  /* 天裂：天頂一道直立的光縫＋橫向光芒 */
  function skyRift(x, y, life, gy) { const C = KF().PAL.holy; KF().add(life, 'o', (ctx, u) => { const k = HH() * S(y), g = 1 - Math.pow(1 - Math.min(1, u / 6), 3), a = Math.min(1, (life - u) / 10); ctx.globalCompositeOperation = 'screen';
      KF().spr(ctx, C.T.gl, x, y, k * 5 * g, k * 0.5, 0.9 * a); KF().spr(ctx, C.T.gl, x, y, k * 0.5, k * 3.4 * g, a); KF().spr(ctx, C.T.gm, x, y, k * 3 * g, k * 3 * g, 0.5 * a); }, undefined, gy); }
  /* 天上的星光（箭射上去後亮起） */
  const twinkle = (c, x, y, n, sp) => { for (let i = 0; i < n; i++) c.later(i * 2, () => Hy(() => KF().glint(x + rnd(-sp, sp) * c.hh, y, rnd(4.6, 5.8), rnd(0.25, 0.5), 14))); };
  const DHB = Object.assign({}, DH);
  /* 破魔矢：貼近蓄力（光往箭尖收）→ 鏡頭跟著箭上天 → 天裂、天光灑下 → 鏡頭拉遠，巨光矢落下，白閃、地裂、粉塵 */
  DH.m_hamaya = function (c, t, C) { const [, , r3] = C.rel, m = c.a.mvx, k = c.hh, Tn = c.a.T;
    if (cinit(c, Tn + 90, 0.9)) shot(c, c.x + c.f * 0.3 * k, c.y, 0.75, 1.12, r3);
    DHB.m_hamaya(c, t, C);
    if (t === C.st[1] + 1) Hy(() => { const [mx, my] = muz(c); KF().charge(mx, c.y, (c.y - my) / k, Math.max(8, r3 - t), 22); KF().light(c.x, c.y, 1.6, r3 - t + 6, 0.5, 0.6); });
    if (t === r3) { c.a.T = Math.max(c.a.T, r3 + 46); const [px, py] = m.p; shot(c, c.x, c.y, 2.8, 1.5, 9); hstop(3);
      if (!LV('col', px, py, { w: 3.5 * k, sy: 1.7, p: 'gold', tpf: 3 })) { c.later(4, () => Hy(() => skyRift(px, py - 5.6 * k, 34, py))); c.later(8, () => Hy(() => godRays(px, py, 46, 6.2))); }   /* 雙環光柱從天上打下來（手繪；圖沒到才用程式畫的光） */
      c.later(8, () => shot(c, px, py, 2.0, 2.05, 80));
      c.later(12, () => Hy(() => skyArrow(px, py - 6.4 * k, px, py, 8, 0.2, 12)));
      c.later(20, () => { hstop(7); shk(15); dustRing(c, px, py, 2.6); if (!LV('boom', px, py, { w: 6.4 * k, p: 'gold', tpf: 3, fr: [5, 15] })) Hy(() => { KF().add(30, 'o', (ctx, u) => { const kk = HH() * S(py), a = 1 - u / 30, w = (0.5 + u * 0.03) * kk, Cc = KF().PAL.holy; ctx.globalCompositeOperation = 'screen'; const g = ctx.createLinearGradient(px - w, 0, px + w, 0); g.addColorStop(0, 'rgba(' + Cc.mid + ',0)'); g.addColorStop(0.5, 'rgba(' + Cc.hot + ',' + (0.85 * a).toFixed(3) + ')'); g.addColorStop(1, 'rgba(' + Cc.mid + ',0)'); ctx.fillStyle = g; ctx.fillRect(px - w, py - 7 * kk, w * 2, 7 * kk); }); }); }); } };
  /* 流星群：鏡頭拉遠上抬，每一箭射上去天上就亮起星光 → 斜落的流星光痕鋪滿落點 → 最後一顆大流星砸下，地裂、粉塵 */
  DH.m_ryusei = function (c, t, C) { const [r1, r2, r3] = C.rel, m = c.a.mvx, k = c.hh, Tn = c.a.T;
    DHB.m_ryusei(c, t, C);
    if (t === 2 && cinit(c, Tn + 50, 0.9)) shot(c, (c.x + m.p[0]) / 2, m.p[1], 1.9, 2.05, Tn + 40);
    if (!m.p) return; const [px, py] = m.p;
    if (t === r1 || t === r1 + 5 || t === r2 || t === r3) twinkle(c, px, py, 5, 2.4);
    if (t > r1 + 8 && t < r3 + 8 && t % 2 === 0) { const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * 2.4 * k, x = px + Math.cos(a) * r, y = py + Math.sin(a) * r * 0.4; Hy(() => skyArrow(x + c.f * rnd(1.6, 2.6) * k, y - rnd(5, 6.4) * k, x, y, 6, 0.045, 5)); }
    if (t === r3) { c.a.T = Math.max(c.a.T, r3 + 34); { const x0 = px + c.f * 3.4 * k, y0 = py - 6.6 * k; if (!LV('orb', x0, y0, { gy: py, w: 2.2 * k, p: 'gold', tpf: 1, flip: c.f > 0, fade: 1, at: u => { const q = Math.min(1, u / 13), e = q * q; return [x0 + (px - x0) * e, y0 + (py - 0.3 * k - y0) * e]; } })) c.later(7, () => Hy(() => skyArrow(x0, y0, px, py, 7, 0.22, 10))); }   /* 最後那顆大流星：手繪的光彈拖著尾巴砸下來 */
      c.later(14, () => { hstop(6); shk(14); dustRing(c, px, py, 2.4); LV('boom', px, py, { w: 5 * k, p: 'gold', tpf: 3, fr: [6, 15] }); Hy(() => KF().crack(px, py, 2.4, 80, true)); }); } };
  /* 天羽羽矢：鎖定 → 鏡頭橫向拉到最遠 → 巨光矢貫穿整個畫面，沿線留下一道光帶 */
  DH.m_amenoha = function (c, t, C) { const [r1, r2, r3] = C.rel, k = c.hh, Tn = c.a.T;
    if (cinit(c, Tn + 40, 0.9)) shot(c, c.x + c.f * 1.8 * k, c.y, 0.8, 1.4, r3 - 6);
    DHB.m_amenoha(c, t, C);
    if (t === r3 - 6) { shot(c, c.x + c.f * 4.4 * k, c.y, 0.8, 2.25, 60); Hy(() => { const [mx, my] = muz(c); KF().charge(mx, c.y, (c.y - my) / k, 6, 20); }); }
    if (t === r3) { c.a.T = Math.max(c.a.T, r3 + 28); hstop(4); shk(8); const [mx, my] = muz(c); const th = LV('thrust', c.x + c.f * 5.2 * k, my, { gy: c.y, w: 11.5 * k, sy: 0.62, p: 'gold', flip: c.f < 0, tpf: 2, fr: [3, 12] }); Hy(() => { if (!th) KF().qi({ x: c.x + c.f * 5.5 * k, y: c.y, z: (c.y - my) / k, ang: 0, len: 12, w: 0.12, dur: 3, life: 22, motes: 12 }); skyArrow(mx, my, mx + c.f * 11 * k, my, 5, 0.16, 14); }); } };
  /* 千羽：鏡頭拉遠看整片扇形 → 兩波扇射 → 天上亮起星光，光箭鋪滿前方 */
  DH.m_senba = function (c, t, C) { const [r1, r2, r3] = C.rel, k = c.hh, Tn = c.a.T;
    if (cinit(c, Tn + 60, 0.9)) shot(c, c.x + c.f * 2.6 * k, c.y, 1.0, 1.7, r3);
    DHB.m_senba(c, t, C);
    if (t === r2 || t === r3) { const [mx, my] = muz(c), R = t === r2 ? 6 : 9; hstop(2); shk(4); Hy(() => { for (let i = -4; i <= 4; i++) { const an = i * 0.11; skyArrow(mx, my, mx + c.f * Math.cos(an) * R * k, my + Math.sin(an) * R * k * 0.6, 5, 0.06, 8); } KF().light(mx + c.f * 1.5 * k, c.y, 2.4, 14, 0.5, 0.6); }); }   /* 扇形九道光箭 */
    if (t === r3) { c.a.T = Math.max(c.a.T, r3 + 40); shot(c, c.x + c.f * 3.2 * k, c.y, 1.9, 2.2, 80); twinkle(c, c.x + c.f * 3.4 * k, c.y, 12, 3.2); for (let i = 0; i < 40; i++) c.later(4 + i, () => { const d = rnd(1.2, 6), w = d * 0.3, x = c.x + c.f * d * k, y = c.y + rnd(-w, w) * k * 0.5; Hy(() => skyArrow(x - c.f * rnd(0.8, 1.6) * k, y - rnd(5, 6.2) * k, x, y, 6, 0.06, 5)); }); }
    if (t === r3 + 30) { shk(10); hstop(4); } };
  /* 月影（重做）：後撤消失 → 目標上方高掛一輪滿月 → 主角的剪影出現在月上，往下射出一箭 → 落點地殼裂開、粉塵四散 → 回到原地 */
  DH.m_tsukikage = function (c, t, C) { const [, , r3] = C.rel, m = c.a.mvx, k = c.hh, Tn = c.a.T, V = 12, MH = 3.6;
    if (cinit(c, Math.max(Tn, r3) + 70, 0.93)) { const e = MV2.near(c, 9); m.p = e ? [e.x, e.y] : [c.x + c.f * 3 * k, c.y]; shot(c, c.x + c.f * 0.8 * k, c.y, 0.8, 1.3, V); }
    const [px, py] = m.p;
    if (t < V) { c.move(-0.05, 0); if (t === 4 || t === 8) c.ghost(10); }
    if (t === V) { c.a.T = Math.max(c.a.T, r3 + 44); H._hid = G.t + (r3 - V) + 30; H.inv = Math.max(H.inv, r3 - V + 40); Hy(() => { KF().glint(c.x, c.y, 0.6, 0.5, 12); KF().leaves(c.x, c.y, 0.6, 8, { sp: 1.4, life: 36 }); });   /* 消失 */
      shot(c, px, py, 2.6, 2.15, r3 - V + 60); const L = r3 - V + 46;
      const get = u => { const kk = HH() * S(py), rise = 1 - Math.pow(1 - Math.min(1, u / 14), 3); return [px, py - (MH - 0.7 * (1 - rise)) * kk, 1.25 * kk, Math.min(1, u / 10) * Math.min(1, (L - u) / 12)]; };
      Hy(() => { moonDisc(get); KF().light(px, py, 2.6, L, 0.35); });
      const S0 = Math.max(8, r3 - V - 12); c.later(S0, () => Hy(() => moonHero(u => { const g = get(u + S0); return [g[0], g[1], g[2], Math.min(1, u / 4) * (u > r3 - V - S0 + 10 ? Math.max(0, 1 - (u - (r3 - V - S0 + 10)) / 6) : 1)]; }, L - S0, px >= c.x ? 1 : -1))); }
    if (t > V && H._hid && G.t < H._hid && G.FX.length) G.FX = G.FX.filter(f => f.k !== 'ghost');   /* 消失期間不留殘影 */
    if (t === r3 - 5) Hy(() => KF().glint(px, py, MH - 0.1, 0.6, 10));   /* 箭尖寒光 */
    if (t === r3) { const kk = HH() * S(py); hstop(3); Hy(() => skyArrow(px, py - (MH - 0.2) * kk, px, py, 5, 0.24, 16));
      c.later(5, () => { hstop(8); shk(16); Hy(() => { KF().crack(px, py, 3.6, 120, true); KF().burst(px, py, 0.3, 3.8); KF().light(px, py, 2.8, 30, 0.7, 0.4); }); dustRing(c, px, py, 3.4);
        const hs = c.hit({ shape: 'circle', x: px, y: py, r: 2.6, m: 2.6, lv: 'hiden', kind: 'arrow', def: 30 }) || []; for (const e of hs) if (G.KT && G.KT.lift) G.KT.lift(e, 1.2); m.hit = 1;
        for (let i = 1; i <= 3; i++) c.later(i * 7, () => { c.hit({ shape: 'circle', x: px, y: py, r: 2.8, m: 0.4, lv: 'mid', kind: 'arrow' }); Hy(() => { KF().rocks && KF().rocks(px + rnd(-1.4, 1.4) * k, py, 6, 1.2); }); shk(5); }); });   /* 餘震 */
      c.later(30, () => Hy(() => { KF().glint(c.x, c.y, 0.6, 0.5, 12); KF().leaves(c.x, c.y, 0.6, 6, { sp: 1.2, life: 30 }); })); } };   /* 現身 */
  /* 凝神追點：弓旁浮出剩餘追蹤箭數的金羽（取代 92 的小藍點） */
  (function hud2() { if (!G.drawHero || !G.BUFF) return G.WAIT(hud2, 50); const d0 = G.drawHero; G.drawHero = function () { const g0 = G.BUFF.get; let n = 0, r;
      if (isY() && g0) { n = g0.call(G.BUFF, 'home') || 0; G.BUFF.get = function (k) { return k === 'home' ? 0 : g0.apply(this, arguments); }; }
      try { r = d0.apply(this, arguments); } finally { if (g0) G.BUFF.get = g0; }
      if (n > 0) { const ctx = G.ctx, k = HH() * S(H.y), cx = H.x, cy = H.y - 1.05 * k; for (let i = 0; i < n; i++) { const a = G.t * 0.03 + i * TAU / n, x = cx + Math.cos(a) * 0.34 * k, y = cy + Math.sin(a) * 0.1 * k; feather(ctx, x, y, 0.16 * k, -1.2 + Math.sin(G.t * 0.05 + i) * 0.3, 0.9); } }
      return r; }; })();
  /* ---------- 掛上（每格對照參照，必要時補回） ---------- */
  const WRU = {}, WRP = {};
  /* r3.194.0：身法補表現（判定不動）：換步藏弓、標瞄、穩神原本畫面上沒東西；穿點離弦／滿弦／追射原本看起來都只是「射一箭」 */
  function ymWrap(base, id) { const f = function (c, t) { const sh = c.shoot, k = c.hh;
      if (id === 'covered_step' && t === 2) Hy(() => { KF().leaves(c.x, c.y, 0.5, 8, { sp: 1.6, life: 30, rx: 0.8 }); KF().glint(c.x, c.y, 0.6, 0.3, 10); KF().puff(c.x, c.y, 0.5, 18); });   /* 換步藏弓：金羽一散、身影淡出 */
      if (id === 'mark_aim' && t === 3) { const e = MV2.near(c, 9); if (e) Hy(() => KF().add(22, 'o', (ctx, u) => { if (e.st === 'dead') return; const kk = HH() * S(e.y), q = u / 22, r = kk * (0.7 - 0.42 * (1 - Math.pow(1 - Math.min(1, q * 1.6), 3))), a = Math.min(1, u / 3) * (1 - q * q), x = e.x, y = e.y - (e.ratio || 1) * 0.55 * kk; ctx.lineCap = 'round'; for (const [w, col, al] of [[0.04, ADK, 0.45], [0.02, AWH, 1]]) { ctx.strokeStyle = 'rgba(' + col + ',' + (al * a).toFixed(3) + ')'; ctx.lineWidth = Math.max(1, w * kk); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); for (let i = 0; i < 4; i++) { const an = i * Math.PI / 2 + Math.PI / 4 + q; ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * r * 0.7, y + Math.sin(an) * r * 0.7); ctx.lineTo(x + Math.cos(an) * r * 1.45, y + Math.sin(an) * r * 1.45); ctx.stroke(); } } })); }   /* 標瞄：目標身上收束的準星 */
      if (id === 'steady_focus' && t === 2) Hy(() => { const [mx, my] = muz(c); KF().charge(mx, c.y, (c.y - my) / k, 18, 12); KF().aura && KF().aura(26); KF().light(c.x, c.y, 1.0, 26, 0.35, 0.6); });   /* 穩神：光往弓上收、身周一圈氣 */
      if (id === 'full_aim' && t === 3) Hy(() => { const [mx, my] = muz(c); KF().charge(mx, c.y, (c.y - my) / k, 16, 18); });   /* 滿弦：蓄力 */
      c.shoot = function (kd, o) { o = Object.assign({}, o); const [mx, my] = muz(c), z = (c.y - my) / k;
        if (id === 'piercing_shot') Hy(() => KF().qi({ x: c.x + c.f * 5.2 * k, y: c.y, z, ang: 0, len: 10, w: 0.05, dur: 2, life: 14, motes: 4 }));   /* 穿點離弦：一道貫穿全場的細光 */
        if (id === 'full_aim') { Hy(() => { KF().burst(mx + c.f * 0.3 * k, c.y, z, 1.6, c.f > 0 ? 0 : Math.PI); KF().light(mx, c.y, 1.4, 12, 0.6, z); }); SC.shake = Math.max(SC.shake || 0, 4); }   /* 滿弦：離弦一震 */
        if (id === 'follow_shot') c.later(3, () => Hy(() => KF().glint(mx, c.y, z, 0.3, 8)));
        return sh.call(c, kd, o); };
      try { return base.apply(this, arguments); } finally { c.shoot = sh; } }; f.__ym = 1; return f; }
  function patch() { const U = MV2.U.yumi, L = MV2.HD.yumi, D = MV2.D.yumi;
    if (D && !G.YMRW) for (const id of ['covered_step', 'mark_aim', 'steady_focus', 'full_aim', 'piercing_shot', 'follow_shot']) { const d = D[id]; if (d && d.run && !d.run.__ym) d.run = ymWrap(d.run, id); }
    if (U && U.special_tracking && !U.special_tracking.run.__ym) { const r0 = U.special_tracking.run, fn = function (c, t) { if (t === 2) Hy(() => { KF().aura && KF().aura(24); KF().leaves(c.x, c.y, 1.0, 6, { sp: 0.8, life: 34 }); KF().glint(c.x, c.y, 1.05, 0.4, 12); }); return r0.apply(this, arguments); }; fn.__ym = 1; U.special_tracking.run = fn; }   /* 凝神追點：發動時身周一圈氣＋金羽 */
    if (U) for (const k of ['skill_tenkyu', 'special_marked']) { const d = U[k]; if (d && d.run !== WRU[k]) { WRU[k] = d.run = filtered(k === 'skill_tenkyu' ? tenkyuMore(d.run) : d.run); } }
    if (U && U.skill_tsuikon && U.skill_tsuikon.run !== WRU.ts) WRU.ts = U.skill_tsuikon.run = tsuikon(U.skill_tsuikon.run);
    if (U && U.skill_bakuretsu && U.skill_bakuretsu.run !== bakuretsu) U.skill_bakuretsu.run = bakuretsu;
    if (L) for (const h of L) { const f = DH[h.id]; if (!f || h.run.__wrp) continue; const base = h.run.__raw || h.run;   /* r3.832.0：310 包過的會帶 __wrp／__raw；原本每格互相再包一層，約 1 分鐘後疊爆、秘傳失效 */
      WRP[h.id] = h.run = function (c, t) { if (t === 1) { base.call(this, c, 1); return; } const C = c.a._comp; if (C && C.rel) f(c, t, C); else base.call(this, c, t); }; h.run.__wrp = 1; } }
  /* r3.190.0：普攻與技的箭走的是另一套飛行物（G.PROJ），一樣掛上光帶 */
  function scanProj() { if (!isY() || !G.PROJ || !G.PROJ.length) return; for (const p of G.PROJ) { if (p._afx || p.enemy || p.lob || p.petal) continue; p._afx = 1;
      arrowFx({ get x() { return p.x; }, get y() { return p.y; }, get z() { return (p.h || 0) + (p.arc || 0); }, get dead() { return p.left <= 0 || G.PROJ.indexOf(p) < 0; }, vx: p.vx, vy: p.vy }, !!p.big); } }
  const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0.apply(this, arguments); patch(); try { scanProj(); } catch (x) {} };
})();
}));

/* ■ 117_teppo
 * 依賴    : 111_katana_fx（G.KF）、77_moves（c.shoot／muzzle／hit）、78_mv_ranged（鐵砲招式）、83_skills／92_lab（鐵砲技、秘傳 _comp）、81_hiden（MV2.ghostAt）。
 */
G.MOD(1150, '117_teppo', (function () {
  'use strict';
/* ===== 原 78_mv_ranged.js 的鐵砲段（r3.545 搬入；逐字搬移，載入點從 78 移到這裡，期間沒有任何檔在載入時讀鐵砲招式資料） ===== */
try {
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H, HH = G.FN.hh, S = G.FN.depth; if (!MV2 || !VX) return;
  const mark = c => { c.a.mvx.hit = 1; MV2.onHit(c.a); };   // 不需命中的招式（裝填、穩神…）也算數
  const casing = c => { const k = c.hh; VX.shard({ x: c.x + c.f * 0.35 * k, y: c.y, z: 0.62, n: 1, col: '230,190,90', life: 26 }); };
  const loaded = (o) => { if (H.loaded > 0) { H.loaded--; o.m *= 1.4; o.col = '255,230,150'; VX.glow({ x: H.x, y: H.y, z: 0.62, r: 0.3, col: '255,210,120', life: 6 }); } return o; };
  const bullet = (c, o) => { c.muzzle(o.big, o.ang); casing(c); return c.shoot(o.k || 'bullet', loaded(Object.assign({ spd: 0.55, range: 8 }, o))); };
  const aimLine = (c, len, life, col) => VX.custom((o, ctx) => { const s = S(H.y), k = HH() * s, q = o.t / o.life, x0 = H.x + o.f * 0.95 * k, y0 = H.y - 0.62 * k;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(' + col + ',' + (0.25 + 0.6 * q) + ')'; ctx.lineWidth = (0.6 + 2.4 * q) * s; ctx.setLineDash([6 * s, 4 * s]); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + o.f * len * k, y0); ctx.stroke(); ctx.restore(); }, life, 'o', { f: c.f });
  const gather = (c, z, col, life) => VX.custom((o, ctx) => { const s = S(H.y), k = HH() * s, q = o.t / o.life, x = H.x + o.f * o.dx * k, y = H.y - z * k; ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 10; i++) { const a = i * 0.628 + o.t * 0.15, r = (1 - q) * k * 0.8; ctx.fillStyle = 'rgba(' + col + ',' + (0.3 + 0.6 * q) + ')'; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.6, 1.8 * s, 0, 6.283); ctx.fill(); }
      const g = ctx.createRadialGradient(x, y, 0, x, y, k * 0.25 * q + 2); g.addColorStop(0, 'rgba(255,255,255,' + q + ')'); g.addColorStop(1, 'rgba(' + col + ',0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, k * 0.25 * q + 2, 0, 6.283); ctx.fill(); ctx.restore(); }, life, 'o', { f: c.f, dx: G.WPN.curId() === 'teppo' ? 0.95 : 0.45 });
  /* 地面火線（火花斷進） */
  function fireLine(c, len, life, m) { const x0 = c.x + c.f * 0.4 * c.hh, y0 = c.y, f = c.f, L = len * c.hh;
    VX.custom((o, ctx) => { const s = S(y0), q = o.t / o.life, a = q < 0.85 ? 1 : (1 - q) / 0.15, grow = Math.min(1, o.t / 10); ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 16; i++) { const u = i / 15; if (u > grow) break; const x = x0 + f * u * L, h = (0.25 + 0.2 * Math.sin(o.t * 0.4 + i * 1.7)) * HH() * s, w = 0.09 * HH() * s;
        const g = ctx.createLinearGradient(x, y0, x, y0 - h); g.addColorStop(0, 'rgba(255,220,120,' + 0.9 * a + ')'); g.addColorStop(0.5, 'rgba(255,120,40,' + 0.6 * a + ')'); g.addColorStop(1, 'rgba(200,40,10,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - w, y0); ctx.quadraticCurveTo(x - w * 0.3, y0 - h * 0.6, x + Math.sin(o.t * 0.3 + i) * w, y0 - h); ctx.quadraticCurveTo(x + w * 0.3, y0 - h * 0.6, x + w, y0); ctx.closePath(); ctx.fill(); }
      ctx.restore(); }, life, 'g', { step: (o, t) => { if (t % 20 === 10) c.hit({ shape: 'line', x: x0, y: y0, len, w: 0.3, m, lv: 'light', kind: 'shot', col: '255,150,80' }); if (t % 9 === 0) VX.smoke({ x: x0 + f * Math.random() * L, y: y0, z: 0.3 * HH() * S(y0), n: 1, r: 0.1, life: 30, a: 0.3, col: '90,80,75' }); } }); }
  MV2.reg('teppo', {
    retreat_shot: { n: '後躍擊', cat: '起', T: 30, cx: 22, run(c, t) { if (t <= 10) c.move(-0.11, 0); if (t === 3) c.ghost(10); if (t === 9) bullet(c, { m: 1.1 }); } },
    point_shot: { n: '踏進射', cat: '起', T: 22, cx: 15, run(c, t) { if (t === 5) bullet(c, { m: 1.0, spd: 0.65 }); } },
    aim_shift: { n: '橫滾射', cat: '起', T: 30, cx: 22, run(c, t) { if (t === 1) { aimLine(c, 6, 14, '255,70,60'); G.BUFF.add('nextCrit', 100, 300); }
        if (t <= 10) c.move(0, (G.IN.my || 0.6) * 0.06); if (t === 14) bullet(c, { m: 0.6 }); } },
    pressure_shot: { n: '進逼連射', cat: '連', T: 34, cx: 26, run(c, t) { if (t === 6 || t === 12 || t === 18) bullet(c, { m: 0.62, ang: (Math.random() - 0.5) * 0.06 }); } },
    focused_shot: { n: '滑鏟轟', cat: '連', T: 30, cx: 23, run(c, t) { if (t === 1) aimLine(c, 8, 10, '255,240,200'); if (t === 11) bullet(c, { m: 1.45, spd: 0.8, col: '255,250,230', crit: Math.random() < 0.5, lv: 'mid' }); } },
    close_scatter: { n: '突肩散擊', cat: '連', T: 32, cx: 24, run(c, t) { if (t === 8) { c.muzzle(true); for (let i = 0; i < 7; i++) c.shoot('pellet', loaded({ m: 0.42, ang: (i - 3) * 0.17 + (Math.random() - 0.5) * 0.06, spd: 0.5, range: 3, kb: 0.8 })); casing(c); G.SC.shake = 3; c.move(-0.15, 0); } } },
    ramrod_load: { n: '旋身裝填', cat: '連', T: 30, cx: 22, noHit: 1, run(c, t) { if (t === 2) mark(c); if (t === 8 || t === 14) casing(c); if (t === 18) { H.loaded = 2; VX.glow({ x: c.x + c.f * 0.6 * c.hh, y: c.y, z: 0.6, r: 0.45, col: '255,215,120', life: 14 }); VX.spark({ x: c.x + c.f * 0.6 * c.hh, y: c.y, z: 0.6 * c.hh, n: 6, up: 2, spd: 2, col: '255,225,140' }); } } },
    denial_fire: { n: '躍空轟地', cat: '收', T: 34, cx: 28, run(c, t) { if (t === 8) { c.muzzle(true, -0.4); fireLine(c, 3, 120, 0.3); c.hit({ shape: 'line', len: 3.2, w: 0.35, m: 0.8, lv: 'mid', kind: 'shot', col: '255,150,80' }); } } },
    steady_rifle: { n: '滑步貫通', cat: '收', T: 46, cx: 40, run(c, t) { if (t === 1) { gather(c, 0.62, '255,200,120', 22); aimLine(c, 9, 22, '255,80,60'); }
        if (t === 23) { const p = bullet(c, { m: 2.2, spd: 0.95, range: 9, pierce: 3, lv: 'heavy', big: 1, col: '255,240,200', onHit: (e) => { VX.ring({ x: e.x, y: e.y, r1: 1.1, life: 14, col: '255,200,120' }); VX.smoke({ x: e.x, y: e.y, n: 3, r: 0.18, life: 30 }); } }); G.SC.shake = 5; }
        if (t >= 23 && t <= 28) c.move(-0.04, 0); } },
    rifle_retreat: { n: '折返擊', cat: '收', T: 36, cx: 30, inv: 10, run(c, t) { if (t <= 12) c.move(-0.12, 0); if (t === 2) c.ghost(12); if (t === 10) { c.muzzle(true); for (let i = 0; i < 5; i++) c.shoot('pellet', loaded({ m: 0.55, ang: (i - 2) * 0.16, spd: 0.5, range: 3.5, kb: 1 })); casing(c); } } },
    shoulder_guard: { n: '三列掃射', cat: '收', T: 34, cx: 30, run(c, t) { if (t === 1) VX.glow({ x: c.x + c.f * 0.4 * c.hh, y: c.y, z: 0.6, r: 0.35, col: '220,220,255', life: 10 }); if (t === 20) mark(c); },
      counter(c, e) { mark(c); bullet(c, { m: 1.5, spd: 0.8, big: 1, lv: 'heavy', pierce: 2 }); } },
    stock_deflect: { n: '槍托返擊', cat: '架', T: 28, cx: 22, run(c, t) { if (t <= 6) c.move(0.05, 0);
        if (t === 6) c.slash({ a0: -1.6, a1: 0.9, r: 0.9, w: 0.28, sq: 0.8, rot: 0.2, sw: 4, life: 12, col: '255,215,150', edge: '255,245,220', shat: 4, m: 1.0, lv: 'mid', kind: 'blunt', kb: 1.6, hr: 1.0, arc: 2 }); } }
  });
})();
} catch (e) { console.error('117_teppo 原78鐵砲段', e); }
/* ===== 原 82_ult.js 的鐵砲奧義「百連發」（r3.546 搬入；逐字搬移；必須在下面 83 段之前，維持 MV2.U.teppo 招式順序） ===== */
try {
(function () {
  const MV2 = G.MV2, VX = G.VX, W = G.WPN, HH = G.FN.hh, S = G.FN.depth; if (!MV2 || !VX) return;
  const TAU = 6.2832, rnd = G.FN.rnd, big = (c, o) => c.hit(Object.assign({ lv: 'hiden' }, o));
  /* ---------- 鐵砲・百連發：鐵砲隊幻影排成一列（6 人／Lv3 起 8 人），由前到後輪流齊射（釣瓶撃ち）2 輪（Lv3 起 3 輪），硝煙越疊越濃；Lv5 最後全隊一斉射擊 ---------- */
  const hyaku = { n: '百連發', T: 150, run(c, t) { const m = c.a.mvx, lv = m.lv || 1, k = c.hh, n = lv >= 3 ? 8 : 6, R = 3 + (lv >= 3 ? 1 : 0) + (lv >= 5 ? 1 : 0) + (lv >= 10 ? 2 : 0), T0 = 26, GAP = 26,   /* r3.633.0：等級越高齊射輪數越多（Lv1 3／Lv3 4／Lv5 5／Lv10 7 輪） */ END = T0 + R * GAP;
      c.a.T = END + (lv >= 5 ? 26 : 10);
      if (!m.g) { MV2.intro(c, '255,170,80', c.a.T); m.g = []; const per = n / 2; for (let i = 0; i < n; i++) { const rank = i < per ? 0 : 1, j = i % per; const sd = j % 2 ? 1 : -1, q = Math.floor(j / 2); m.g.push({ x: c.x - c.f * (0.55 + rank * 0.8 + q * 0.18) * k, y: c.y + sd * (0.42 + q * 0.42 + rank * 0.14) * k, i, rank }); } }   // r3.863.0：兩排站在主角後面兩側，不擋住主角
      if (t === 8) { m.fr = G.heroFrame && G.heroFrame(); m.u = W.unit && W.unit(); m.g.forEach((g, i) => phantom(c, g, 8 + i * 2, END + 8 - (8 + i * 2), m)); }
      for (let r = 0; r < R; r++) { const t0 = T0 + r * GAP; if (t === t0) { c.muzzle(true, 0); const SF = G.SLASHFX; if (SF && SF.ready()) { SF.rFire({ name: 'normal_1' }); SF.rShot(c, 'bullet', { m: 0.5, spd: 0.85, range: 9, lv: 'heavy' }, 0); } else c.shoot('bullet', { m: 0.5, spd: 0.85, range: 9, lv: 'heavy', col: '255,210,120' }); G.SC.shake = 4; }
        for (const rk of [0, 1]) if (t === t0 + rk * 13) { m.g.forEach(g => { if (g.rank === rk) volley(c, g, lv >= 3 ? 0.7 : 0.42); }); G.SC.shake = Math.max(G.SC.shake || 0, 5 + r); G.hitstop = Math.max(G.hitstop || 0, 3);   /* 一排接一排齊射：火光照亮地面，煙越疊越厚 */
            G.KF.use('tama', () => G.KF.light(c.x + c.f * 0.9 * k, c.y, 2.6 + r * 0.2, 11, 0.85, 0.5)); powder(c, 1 + (r > 2 ? 1 : 0), 0.42 + r * 0.06); } }
      if (lv >= 5 && t === END + 8) { c.muzzle(true, 0); m.g.forEach(g => volley(c, g, 0, 1)); G.SC.shake = 14; G.hitstop = Math.max(G.hitstop || 0, 11); G.KF.use('tama', () => { G.KF.light(c.x + c.f * 1.4 * k, c.y, 4.2, 20, 1, 0.6); G.KF.burst(c.x + c.f * 1.2 * k, c.y, 0.6, 3.4, c.f > 0 ? 0 : Math.PI); }); powder(c, 5, 0.85); const SF9 = G.SLASHFX; if (SF9 && SF9.stab) for (const dy of [-0.5, 0, 0.5]) SF9.stab('ng_C1', c.x + c.f * 0.8 * k, c.y + dy * k - 0.6 * k, c.f, 7 * k, 0, { big: 1.8, life: 460, noFx: 1 });   // r3.88.0：拿掉最後的橫向光束與白閃
        big(c, { shape: 'line', x: c.x, y: c.y, len: 10, w: 2.6, m: 2.5, kind: 'shot', kb: 2.5 }); } } };
  /* 硝煙：首頁的雲染成煙灰色，從槍口往前散開，一輪一輪疊厚 */
  const PWD = [['roll', '#8d837a'], ['haze', '#a89c8e'], ['saddle', '#7d746c']];
  function powder(c, n, al) { const f = c.f, k = HH() * S(c.y); for (let i = 0; i < n; i++) { const [nm, col] = PWD[Math.floor(Math.random() * 3)], x0 = c.x + f * rnd(0.9, 3.2) * k, y0 = c.y + rnd(-0.5, 0.5) * k, w = rnd(2.6, 4.2) * k, z = rnd(0.35, 0.9) * k, fl = Math.random() < 0.5, life = 120;
      G.KF.add(life, 'o', (ctx, u) => { const im = G.KF.cloud(nm, col); if (!im) return; const q = u / life, W = w * (0.7 + 0.5 * q), Hq = W * im.height / im.width * 1.25, a = Math.min(1, u / 8) * Math.pow(1 - q, 1.2) * al; ctx.globalAlpha = a; ctx.translate(x0 + f * q * 0.8 * k, y0 - z - q * 0.5 * k); if (fl) ctx.scale(-1, 1); ctx.drawImage(im, -W / 2, -Hq / 2, W, Hq); }); } }
  /* 幻影鐵砲手：主角的瞄準姿勢（半透明＋橘光），到時淡出 */
  function phantom(c, g, t0, life, m) { const f = c.f; VX.glow({ x: g.x, y: g.y, z: 0.6, r: 0.5, col: '255,170,80', life: 10 });
    VX.custom((o, ctx) => { const u = m.u, fr = m.fr; if (!u || !fr) return; const s = S(g.y), a = Math.min(1, o.t / 6) * Math.min(1, (o.life - o.t) / 10), sc = HH() * s / ((u.refH) || 130) * W.actK(c.a.name);
      ctx.save(); const eg = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, 0.5 * HH() * s); eg.addColorStop(0, 'rgba(0,0,0,' + 0.3 * a + ')'); eg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = eg; ctx.beginPath(); ctx.ellipse(g.x, g.y, 0.5 * HH() * s, 0.16 * HH() * s, 0, 0, TAU); ctx.fill();
      G.ANIM.draw(u, fr, g.x, g.y, sc, f < 0, a); ctx.restore(); }, life, 'o'); }   /* r3.534：分身與主角同樣外觀（不透明、無橘光） */
  function volley(c, g, m, quiet) { const k = HH() * S(g.y), x = g.x + c.f * 0.95 * k, SF = G.SLASHFX;
    if (SF && SF.gShot && SF.ready()) { SF.gFire(x, g.y - 0.6 * k, c.f, m ? 1 : 2); if (m) { const p = SF.gShot(x, g.y, 0.6 * k, c.f, 0, { spd: 0.85, range: 9, onHit: e => { G.damageOni(e, m * c.mul, true); G.WPN.gainProf(1); } }); if (p) p.vy = (c.y - g.y) * 0.05; } return; }   /* 子彈往前方中間集中 */   /* r3.534：與主角普攻同一套槍口／子彈效果 */
    VX.spr({ n: 'fx_tier_teppo_master', x: x + c.f * 0.35 * k, y: g.y, z: 0.6, w: 1.1, flip: c.f < 0, life: 14 }); if (!quiet) VX.smoke({ x, y: g.y, z: 0.6 * k, n: 2, vx: c.f * 0.6, r: 0.16, life: 60, a: 0.35 });
    if (m) VX.shot({ k: 'bullet', x, y: g.y, z: 0.6 * k, vx: c.f * 0.85 * k, vy: 0, range: 9 * k, col: '255,200,110', onHit: e => { G.damageOni(e, m * c.mul, true); VX.impact(e, 'heavy', 'shot'); G.WPN.gainProf(1); } }); }
  MV2.U.teppo = { ultimate_hyakuren: hyaku };
})();
} catch (e) { console.error('117_teppo 原82百連發段', e); }
/* ===== 原 81_hiden.js 的鐵砲秘傳段（r3.545 搬入；逐字搬移；intro/fall 用 81 匯出的同一個函式） ===== */
try {
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H, HH = G.FN.hh, S = G.FN.depth; if (!MV2 || !VX) return;
  const TAU = 6.2832, rnd = G.FN.rnd;
  const intro = MV2.intro, fall = MV2.fall, big = (c, o) => c.hit(Object.assign({ lv: 'hiden' }, o));
  const ghostAt = MV2.ghostAt;   /* r3.548：補上 81 的 clone 小工具（r3.545 搬移時漏帶；三段撃・極 第 4 格用到） */
  function clone(c, x, y, face, life, col) { ghostAt(x, y, face, life); VX.glow({ x, y, z: 0.6, r: 0.7, col, life: Math.min(life, 18) }); }
  const D = {};
  const TF = '255,160,70';
  D.teppo = [
    { id: 't_karyu', n: '破陣連轟', seq: ['pressure_shot', 'close_scatter', 'steady_rifle'], hint: '進逼，突肩，貫通', clip: 'ultimate_hyakuren_basic', T: 70,
      run(c, t) { if (t === 1) intro(c, TF, 70); if (t >= 6 && t <= 20 && t % 3 === 0) { c.muzzle(true, (Math.random() - 0.5) * 0.3); }
        if (t === 22) { const x0 = c.x + c.f * 0.95 * c.hh, y0 = c.y, f = c.f, k = c.hh, hd = tt => tt <= 0 ? [x0, y0, 0.62 * k] : [x0 + f * Math.min(1, tt / 30) * 5 * k, y0, (0.7 + Math.sin(tt * 0.3) * 0.35) * k];   // r3.36.0：火龍改光龍（龍身跟龍頭路徑）
          VX.spr({ n: 'fx_tier_teppo_master', x: x0 + f * 0.4 * k, y: y0, z: 0.62, w: 1.6, flip: f < 0, life: 18 });
          MV2.dragon(hd, { life: 50, len: 14, w: 0.42, pal: 'fire', fade: 36, step: (o, t) => { const hx = hd(t)[0]; if (t % 4 === 0 && t < 32) { VX.spark({ x: hx, y: y0, z: 0.6 * k, n: 4, spd: 3, col: '255,180,90' }); big(c, { shape: 'circle', x: hx, y: y0, r: 1.0, m: 0.8, kind: 'shot', lv: 'heavy', col: TF, skip: o.hit = o.hit || [] }).forEach(e => o.hit.push(e)); }
            if (t === 31) { VX.spr({ u: 'p_ibaraki_fx', n: 'flame_drop', x: hx, y: y0, w: 2.6, life: 24 }); VX.glow({ x: hx, y: y0, z: 0.6, r: 1.6, col: TF, life: 14 }); VX.ring({ x: hx, y: y0, r1: 2.2, life: 18, col: '255,200,120', lw: 0.12 }); VX.smoke({ x: hx, y: y0, n: 8, r: 0.25, life: 50, a: 0.45, col: '90,80,75' }); big(c, { shape: 'circle', x: hx, y: y0, r: 2.6, m: 1.6, kind: 'shot', kb: 2 }); VX.flash(2); G.SC.shake = 8; } } }); } } },
    { id: 't_sandan', n: '三段撃・極', seq: ['point_shot', 'focused_shot', 'steady_rifle'], hint: '踏進，滑鏟，貫通', clip: 'skill_rensha_master', T: 60,
      run(c, t) { if (t === 1) intro(c, TF, 60); const k = c.hh, P = [[-0.4, -0.45], [-0.4, 0.45], [0, 0]]; if (t === 4) P.slice(0, 2).forEach(([dx, dy]) => clone(c, c.x + c.f * dx * k, c.y + dy * k, c.f, 46, TF));
        [10, 24, 38].forEach(f0 => P.forEach(([dx, dy], i) => { if (t === f0 + i * 3) { const x = c.x + c.f * (dx + 0.95) * k, y = c.y + dy * k; VX.glow({ x, y, z: 0.62, r: 0.45, col: '255,190,90', life: 6 }); VX.smoke({ x, y, z: 0.62 * k, n: 3, vx: c.f * 0.8, r: 0.14, life: 50, a: 0.45 });
            VX.shot({ k: 'bullet', x, y, z: 0.62 * k, vx: c.f * 0.8 * k, vy: 0, range: 9 * k, col: '255,200,110', onHit: e => { G.damageOni(e, 0.4 * c.mul, true); VX.impact(e, 'heavy', 'shot'); } }); } }));
        if (t === 48) { VX.flash(1); G.SC.shake = 5; } } },
    { id: 't_namari', n: '鉛雨', seq: ['ramrod_load', 'close_scatter', 'rifle_retreat'], hint: '裝填，突肩，折返', clip: 'special_scatterback', T: 64,
      run(c, t) { if (t === 1) intro(c, TF, 64); if (t === 8) { c.muzzle(true, 1.2); for (let i = 0; i < 6; i++) VX.thrust({ x: c.x, y: c.y, face: c.f, len: 5, w: 0.05, cy: 0.7, ang: -1.35 + i * 0.05, ext: 2, life: 10, col: '255,200,110', edge: '255,250,230', lines: 0 }); }
        if (t >= 20 && t < 56 && t % 2 === 0) { const es = G.E.filter(e => e.st !== 'dead' && e.hp > 0 && Math.hypot(e.x - H.x, (e.y - H.y) * 1.6) < 5 * c.hh), e = es.length && Math.random() < 0.6 ? es[Math.floor(Math.random() * es.length)] : null, [x, y] = e ? [e.x + rnd(-0.3, 0.3) * c.hh, e.y] : [c.x + c.f * rnd(0.8, 4.5) * c.hh, c.y + rnd(-0.9, 0.9) * c.hh]; fall(c, x, y, { col: '255,200,110', h: 4, dx: -c.f * 0.4, life: 8, len: 1.0, w: 2, r: 0.6, m: 0.3 }); if (t % 6 === 0) VX.spark({ x, y, z: 2, n: 4, up: 2, spd: 3, col: '255,210,140' }); } } },
    { id: 't_raitou', n: '貫天筒', seq: ['aim_shift', 'ramrod_load', 'steady_rifle'], hint: '橫滾，裝填，貫通', clip: 'skill_sogeki_master', T: 54,
      run(c, t) { if (t === 1) intro(c, '190,210,255', 54); if (t > 2 && t < 22 && t % 2 === 0) VX.bolt({ x0: c.x, y0: c.y - 0.6 * c.hh, x1: c.x + c.f * 0.95 * c.hh, y1: c.y - (0.6 + rnd(-0.1, 0.1)) * c.hh, life: 4, w: 2, br: 0 });
        if (t === 24) { const x0 = c.x + c.f * 0.95 * c.hh, x1 = c.x + c.f * 9 * c.hh, y = c.y - 0.62 * c.hh; VX.bolt({ x0, y0: y, x1, y1: y, life: 16, w: 6, br: 4 }); VX.glow({ x: x0, y: c.y, z: 0.62, r: 0.8, col: '200,220,255', life: 10 });
          const hs = big(c, { shape: 'line', len: 9, w: 0.45, m: 2.0, kind: 'shot', stun: 60, col: '190,210,255' }); let prev = hs[0]; for (let j = 0; j < 3 && prev; j++) { const nx = G.E.find(e => e.st !== 'dead' && e.hp > 0 && !hs.includes(e) && Math.hypot(e.x - prev.x, e.y - prev.y) < 3 * c.hh); if (!nx) break; hs.push(nx); const p0 = prev; c.later(4 + j * 4, () => { VX.bolt({ x0: p0.x, y0: p0.y - 0.5 * c.hh, x1: nx.x, y1: nx.y - 0.5 * c.hh, life: 10, w: 3 }); G.damageOni(nx, 0.6 * c.mul, true); VX.impact(nx, 'heavy', 'shot', undefined, '190,210,255'); }); prev = nx; }
          VX.flash(2); G.SC.shake = 7; } } },
    { id: 't_horoku', n: '焙烙連爆', seq: ['stock_deflect', 'close_scatter', 'denial_fire'], hint: '槍托，突肩，躍空', clip: 'skill_horoku_master', T: 70,
      run(c, t) { if (t === 1) intro(c, TF, 70); [8, 14, 20].forEach((f, i) => { if (t === f) { const d = 1.5 + i * 1.1; VX.shot({ k: 'bomb', x: c.x + c.f * 0.5 * c.hh, y: c.y + (i - 1) * 0.3 * c.hh, z: 0.8 * c.hh, vx: c.f * d * c.hh / 26, vy: 0, grav: 0.55 * S(c.y), vz: -7 * S(c.y), range: 99 * c.hh,
              onLand: p => c.later(4 + (2 - i) * 4, () => { VX.glow({ x: p.x, y: p.y, z: 0.4, r: 1.3, col: TF, life: 12 }); VX.ring({ x: p.x, y: p.y, r1: 1.8, life: 18, col: '255,200,120', lw: 0.1 }); VX.spark({ x: p.x, y: p.y, z: 6, n: 14, up: 3, spd: 6, col: '255,190,100' }); VX.smoke({ x: p.x, y: p.y, n: 6, r: 0.22, life: 50, a: 0.5, col: '90,80,75' }); VX.crack({ x: p.x, y: p.y, r: 0.9, n: 7, col: TF });
                VX.custom((o, ctx) => { const s = S(p.y), k = HH() * s, a = 1 - o.t / o.life; ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let j = 0; j < 8; j++) { const an = j * 0.785 + o.t * 0.05, x = p.x + Math.cos(an) * 0.9 * k, y = p.y + Math.sin(an) * 0.35 * k, h = (0.2 + 0.1 * Math.sin(o.t * 0.4 + j)) * k; const g = ctx.createLinearGradient(x, y, x, y - h); g.addColorStop(0, 'rgba(255,200,110,' + 0.8 * a + ')'); g.addColorStop(1, 'rgba(255,80,20,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y - h / 2, 0.08 * k, h / 2, 0, 0, TAU); ctx.fill(); } ctx.restore(); }, 90, 'g');
                big(c, { shape: 'circle', x: p.x, y: p.y, r: 1.5, m: 0.9, kind: 'blunt', kb: 1.5, lv: i === 2 ? 'hiden' : 'heavy' }); if (i === 2) VX.flash(2); G.SC.shake = 6; }) }); } }); } }
  ];
  MV2.hiden('teppo', D.teppo);
})();
} catch (e) { console.error('117_teppo 原81鐵砲段', e); }
/* ===== 原 83_skills.js 的鐵砲技能段（r3.545 搬入；逐字搬移，含 83 的共用小工具副本） ===== */
try {
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H, HH = G.FN.hh, S = G.FN.depth; if (!MV2 || !VX) return;
  const TAU = 6.2832, rnd = G.FN.rnd, LV = G.FN.moveLv, BF = G.BUFF;
  const mark = G.FN.hitOnce;
  const stance = (c, col, life) => VX.custom((o, ctx) => { const s = S(H.y), k = HH() * s, a = Math.min(1, o.t / 6) * (1 - o.t / o.life), p = (o.t % 20) / 20; ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(' + col + ',' + 0.8 * a + ')'; ctx.lineWidth = 2.5 * s; ctx.beginPath(); ctx.ellipse(H.x + o.f * 0.35 * k, H.y - 0.6 * k, 0.25 * k, 0.75 * k, 0, -1.4, 1.4); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,' + 0.6 * a * (1 - p) + ')'; ctx.lineWidth = 1.5 * s; ctx.beginPath(); ctx.ellipse(H.x + o.f * 0.35 * k, H.y - 0.6 * k, 0.25 * k * (1 + p * 0.5), 0.75 * k * (1 + p * 0.2), 0, -1.4, 1.4); ctx.stroke(); ctx.restore(); }, life, 'o', { f: c.f });
  const buffFx = (c, col) => { VX.glyph({ x: c.x, y: c.y, r: 0.9, life: 40, col }); VX.glow({ x: c.x, y: c.y, z: 0.6, r: 0.8, col, life: 14 }); for (let i = 0; i < 10; i++) VX.spark({ x: c.x + rnd(-0.5, 0.5) * c.hh, y: c.y, z: 2, n: 1, ang: 1.57, spread: 0.2, spd: rnd(2, 4), g: -0.02, life: 26, col }); };
  const field = (c, x, y, r, life, m, col, kind) => { const fire = /^255,1[0-4][0-9],/.test(col) && VX.burn2 && VX.frames2('fx_burn'); if (fire) VX.burn2({ x, y, r: r * 1.1, life });   // r3.37.0：火系場地改用燃燒地面素材
    return VX.custom((o, ctx) => { if (fire) return; const s = S(y), k = HH() * s, a = Math.min(1, o.t / 8) * Math.min(1, (o.life - o.t) / 20); ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let j = 0; j < 10; j++) { const an = j * 0.628 + o.t * 0.04, rr = r * k * (0.3 + 0.7 * ((j * 37) % 10) / 10), px = x + Math.cos(an) * rr, py = y + Math.sin(an) * rr * 0.38, h = (0.18 + 0.1 * Math.sin(o.t * 0.4 + j)) * k;
        const g = ctx.createLinearGradient(px, py, px, py - h); g.addColorStop(0, 'rgba(' + col + ',' + 0.8 * a + ')'); g.addColorStop(1, 'rgba(' + col + ',0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(px, py - h / 2, 0.07 * k, h / 2, 0, 0, TAU); ctx.fill(); } ctx.restore(); }, life, 'g',
    { step: (o, t) => { if (t % 30 === 15) c.hit({ shape: 'circle', x, y, r, m, lv: 'light', kind: kind || 'blunt', col }); } }); };
  const U = {};
  const blt = (c, o) => { c.muzzle(o.big, o.ang); VX.shard({ x: c.x + c.f * 0.35 * c.hh, y: c.y, z: 0.62, n: 1, col: '230,190,90', life: 26 }); return c.shoot(o.k || 'bullet', Object.assign({ spd: 0.6, range: 8, lv: 'mid' }, o)); };
  U.teppo = {
    skill_horoku: { n: '焙烙玉', kind: 'skill', T: 36, run(c, t) { const lv = LV(c); if (t === 10) { const n = lv >= 3 ? 2 : 1; for (let i = 0; i < n; i++) { const d = 2.4 + i * 0.6;
            VX.shot({ k: 'bomb', x: c.x + c.f * 0.5 * c.hh, y: c.y + (i ? 0.3 : 0) * c.hh, z: 0.8 * c.hh, vx: c.f * d * c.hh / 26, vy: 0, grav: 0.55 * S(c.y), vz: -7 * S(c.y), range: 99 * c.hh,
              onLand: p => c.later(4, () => { VX.blast({ x: p.x, y: p.y, r: 1.15 }); VX.ring({ x: p.x, y: p.y, r1: 1.5, life: 16, col: '255,200,120', lw: 0.1 }); VX.crack({ x: p.x, y: p.y, r: 0.9, n: 7, col: '255,160,70' });
                c.hit({ shape: 'circle', x: p.x, y: p.y, r: 1.0, m: 2.0, lv: 'heavy', kind: 'blunt', kb: 1.2 }); G.SC.shake = 5; if (lv >= 5) field(c, p.x, p.y, 0.9, 180, 0.3, '255,140,60', 'shot'); }) }); } } } },
    skill_rensha: { n: '連射', kind: 'skill', T: 40, run(c, t) { const lv = LV(c), n = 3 + (lv >= 3 ? 2 : 0); for (let i = 0; i < n; i++) if (t === 4 + i * 7) blt(c, { m: 0.9, ang: rnd(-0.03, 0.03), kb: lv >= 5 && i === n - 1 ? 2 : 0, lv: lv >= 5 && i === n - 1 ? 'heavy' : 'mid' }); c.a.T = 12 + n * 7; } },
    skill_sandan: { n: '散彈', kind: 'skill', T: 46, run(c, t) { const lv = LV(c), gap = lv >= 3 ? 8 : 14; for (let r = 0; r < 3; r++) if (t === 4 + r * gap) { const last = r === 2 && lv >= 5, n = last ? 9 : 5, sp = last ? 1.22 : 0.87; c.muzzle(true); for (let i = 0; i < n; i++) c.shoot('pellet', { m: 1.0 / n * 2.2, ang: (i - (n - 1) / 2) * (sp / (n - 1)), spd: 0.5, range: 4, kb: last ? 1.5 : 0.4 }); VX.shard({ x: c.x + c.f * 0.35 * c.hh, y: c.y, z: 0.62, n: 1, col: '230,190,90', life: 26 }); G.SC.shake = 3; } c.a.T = 14 + gap * 2; } },
    skill_sogeki: { n: '狙擊', kind: 'skill', T: 56, run(c, t) { const lv = LV(c); if (t === 1) { VX.dim(40, 0.3); VX.custom((o, ctx) => { const s = S(H.y), k = HH() * s, q = o.t / o.life, x0 = H.x + o.f * 0.95 * k, y0 = H.y - 0.62 * k; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,60,50,' + (0.3 + 0.6 * q) + ')'; ctx.lineWidth = (0.6 + 2 * q) * s; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + o.f * 12 * k, y0); ctx.stroke();
            const e = MV2.near({ f: o.f }, 12); if (e) { const yy = e.y - k * 0.55 * (e.ratio || 1); ctx.strokeStyle = 'rgba(255,80,70,.9)'; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.arc(e.x, yy, (0.4 - 0.25 * q) * k, 0, TAU); ctx.moveTo(e.x - 0.5 * k, yy); ctx.lineTo(e.x + 0.5 * k, yy); ctx.moveTo(e.x, yy - 0.5 * k); ctx.lineTo(e.x, yy + 0.5 * k); ctx.stroke(); } ctx.restore(); }, 36, 'o', { f: c.f }); }
        if (t === 37) { blt(c, { m: 3.4, spd: 1.2, range: 12, big: 1, lv: 'heavy', pierce: lv >= 5 ? 5 : 1, crit: lv >= 5, col: '255,250,230' }); VX.thrust({ x: c.x + c.f * 0.95 * c.hh, y: c.y, face: c.f, len: 11, w: 0.04, cy: 0.62, ext: 1, life: 10, col: '255,230,180', edge: '255,255,255', lines: 0 }); G.SC.shake = 6; VX.flash(1); }
        if (t >= 37 && t < 42) c.move(-0.06, 0); } },
    special_guardshot: { n: '肩架反射', kind: 'guard', cat: '架', T: 52, run(c, t) { if (t === 1) stance(c, '230,220,200', 50); if (t === 40) mark(c); },
      counter(c, e) { mark(c); blt(c, { m: 1.5 * (LV(c) >= 5 ? 1.33 : 1), spd: 0.8, big: 1, lv: 'heavy', kb: LV(c) >= 5 ? 2 : 0.8 }); if (LV(c) >= 3) { const d = G.RPG.d(); d.qi = Math.min(100, d.qi + 10); } } },
    special_precision: { n: '穩膛貫擊', kind: 'skill', T: 30, run(c, t) { const lv = LV(c); if (t === 2) { mark(c); buffFx(c, '255,215,120'); BF.add('nextCrit', lv >= 3 ? 80 : 50, 600); VX.glow({ x: c.x + c.f * 0.6 * c.hh, y: c.y, z: 0.6, r: 0.5, col: '255,215,120', life: 20 }); } } },
    special_reloadshot: { n: '壓線回填', kind: 'skill', T: 34, run(c, t) { const lv = LV(c); if (t === 4 || t === 12) blt(c, { m: 0.8, pierce: lv >= 5 ? 3 : 1 }); if (t === 18) { for (let i = 0; i < 2; i++) VX.shard({ x: c.x + c.f * 0.35 * c.hh, y: c.y, z: 0.62, n: 1, col: '230,190,90', life: 26 }); VX.glow({ x: c.x + c.f * 0.6 * c.hh, y: c.y, z: 0.6, r: 0.4, col: '255,215,120', life: 12 }); if (lv >= 5) BF.add('freeShots', 3, 600); } } },
    special_scatterback: { n: '退步散擊', kind: 'skill', T: 32, run(c, t) { const lv = LV(c); if (t <= 10) c.move(-0.15, 0); if (t === 2) c.ghost(12); if (lv >= 5 && t < 10) c.inv(4); if (t === 8) { c.muzzle(true); const n = lv >= 3 ? 7 : 5; for (let i = 0; i < n; i++) c.shoot('pellet', { m: 0.6, ang: (i - (n - 1) / 2) * (1.05 / (n - 1)), spd: 0.5, range: 3.5, kb: 1 }); G.SC.shake = 3; } } }
  };
  for (const w in U) MV2.U[w] = Object.assign(MV2.U[w] || {}, U[w]);
})();
} catch (e) { console.error('117_teppo 原83鐵砲段', e); }
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H, SC = G.SC, W = G.WPN, TAU = 6.2832, rnd = G.FN.rnd;
  if (!MV2 || !VX) return;
  const KF = () => G.KF, E = fn => G.KF.use('ember', fn), K = G.FN.hhAt, eo3 = t => 1 - Math.pow(1 - t, 3), isT = () => W.curId() === 'teppo';
  const P = () => G.KF.PAL.ember, rgba = (c, a) => 'rgba(' + c + ',' + (a < 0 ? 0 : a > 1 ? 1 : a).toFixed(3) + ')';
  let skT = -1e9, pre = 0; const hitT = (c, o) => { skT = G.t; return c.hit(o); }; const LV = G.FN.moveLv, mk = c => { c.a.mvx.hit = 1; MV2.onHit(c.a); };
  const near = (c, r, n) => G.E.filter(e => e.st !== 'dead' && e.hp > 0 && !e.bb && Math.hypot(e.x - c.x, (e.y - c.y) * 1.6) < r * c.hh).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y)).slice(0, n || 99);
  const ahead = (c, d) => { const e = near(c, d + 1, 1)[0]; return e && (e.x - c.x) * c.f > 0 ? [e.x, e.y] : [c.x + c.f * d * c.hh, c.y]; };
  /* ---------- 素材片段播放（頭目素材包的 act／fx 都能用；loop 循環；開機不載，用到才載） ---------- */
  const A = G.ANIM, TK = 1000 / 60, asked = {};
  const pk = k => { const u = A.get(k); if (!u && !asked[k]) { asked[k] = 1; try { const q = A.load(k); if (q && q.catch) q.catch(() => { asked[k] = 0; }); } catch (x) { asked[k] = 0; } } return u; };
  const mw = r => r._mw || (r._mw = Math.max(...r.f.map(f => f[2])));
  /* o：u 素材包、n 片段、x y 地面、z 高度（H）、w 寬（H）、flip、rot、sy、add、a、l 圖層、life 格、loop、spd、fx() 跟隨位置 */
  function clip(o) { const u0 = pk(o.u); if (!u0) return null; const r = (u0.act && u0.act[o.n]) || (u0.fx && u0.fx[o.n]); if (!r) return null; const D = A.dur(r), life = o.life || Math.max(6, Math.round(D / TK));
    return VX.custom((q, ctx) => { const u = A.get(o.u); if (!u) return; const p = o.fx ? o.fx() : [o.x, o.y], k = K(p[1]), fr = o.loop ? A.frameAt(r, (q.t * TK * (o.spd || 1)) % D, D) : A.frameAt(r, Math.min(q.t, life - 1) * TK, life * TK), sc = (o.w || 1) * k / mw(r);
      const a = (o.a === undefined ? 1 : o.a) * Math.min(1, q.t / 3 + 0.34, (q.life - q.t) / Math.max(1, q.life * 0.25)); ctx.save(); if (o.add) ctx.globalCompositeOperation = 'lighter';
      ctx.translate(p[0], p[1] - (o.z || 0) * k); if (o.rot) ctx.rotate(o.rot); if (o.sy) ctx.scale(1, o.sy); A.draw(u, fr, 0, 0, sc, !!o.flip, a); ctx.restore(); }, life + (o.hold || 0), o.l || 'o', o.step ? { step: o.step } : undefined); }
  const smoke = (x, y, n, r, a) => VX.smoke({ x, y, z: 0.25 * K(y), n, r: r || 0.2, life: 50, a: a || 0.4, col: '70,62,58' });
  /* ====================== r3.192.0 火藥表現重做（寫實火藥火：白芯→橘黃火球→黑煙；全部自繪、帶深色收邊） ======================
   * 命中分三級：子彈＝火花＋破片＋一縷煙；炸裂彈＝小爆炸；砲擊／焙烙＝大爆炸＋黑煙＋焦痕。
   * 彈道：槍口到彈頭一道曳光（亮芯＋深色襯底）；槍口火光加大＋硝煙。地面火：焦黑底＋邊緣火舌＋火苗＋火星＋黑煙。 */
  const FD = '70,16,6', FR = '214,60,14', FO = '255,138,36', FY = '255,222,130', FW = '255,250,232';
  /* 柔邊光團：中心實、邊緣透明（火與煙都用這個疊，不留硬邊） */
  function blob(ctx, x, y, r, col, a, hard) { if (a <= 0.01 || r < 0.5) return; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(hard || 0.45, rgba(col, a * 0.8)); g.addColorStop(1, rgba(col, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
  /* r3.192.0：火苗改成「火團往上竄」——每簇火由幾顆柔邊火團組成：底部白黃、往上變橘、變紅、變小，最後化成一縷煙；
   * 每顆有自己的節奏與左右飄動，所以整簇火會不規則地跳動（不再是固定形狀的尖錐）。貼圖預先畫好，繪製只用貼圖，不卡。 */
  const TX = {}; function tex(col) { let c = TX[col]; if (c) return c; c = TX[col] = document.createElement('canvas'); c.width = c.height = 48; const g = c.getContext('2d'), gr = g.createRadialGradient(24, 24, 0, 24, 24, 24); gr.addColorStop(0, 'rgba(' + col + ',1)'); gr.addColorStop(0.4, 'rgba(' + col + ',0.75)'); gr.addColorStop(1, 'rgba(' + col + ',0)'); g.fillStyle = gr; g.fillRect(0, 0, 48, 48); return c; }
  const frac = v => v - Math.floor(v);
  /* 火苗：用手繪的火焰動畫素材（鬼王火堆），跟遊戲畫風一致；每簇的大小、播放進度、左右翻面都不同。素材還沒載好時才用火團代替 */
  function tongue(ctx, x, y, h, w, ph, a) { if (a <= 0.01 || h < 1) return; const u0 = pk('b_oni'), r = u0 && ((u0.act && u0.act.oniking_fire) || (u0.fx && u0.fx.oniking_fire));
    if (r && r.f && r.f.length) { const fr = r.f[Math.floor(G.t / 4 + ph * 2.7) % r.f.length], sc = h * 1.25 / (r._mh || (r._mh = Math.max(...r.f.map(f => f[3])))); ctx.save(); ctx.globalAlpha = 0.3 * a; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(tex(FO), x - h * 0.55, y - h * 0.75, h * 1.1, h * 1.1); ctx.globalAlpha = a; ctx.globalCompositeOperation = 'source-over'; try { A.draw(u0, fr, x, y + h * 0.08, sc, frac(ph * 1.3) > 0.5, a); } catch (e) {} ctx.restore(); return; }
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.6 * a; ctx.drawImage(tex(FO), x - w * 2, y - h, w * 4, h * 1.1); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  /* 火球：白閃→幾團橘黃火翻滾膨脹→轉成往上飄的黑煙；R＝判定半徑（身高倍），畫面大小約 R×0.55 */
  /* 焦痕：地面一塊焦黑＋幾點餘燼 */
  function scorch(x, y, R, life) { const Em = []; for (let i = 0; i < 6; i++) { const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * 0.8; Em.push([Math.cos(a) * r, Math.sin(a) * r, rnd(0, 6)]); }
    KF().add(life, 'g', (ctx, u) => { const k = K(y), a = Math.min(1, u / 6) * Math.min(1, (life - u) / 40), rx = R * k, ry = rx * 0.38, g = ctx.createRadialGradient(x, y, 0, x, y, rx); g.addColorStop(0, 'rgba(18,12,10,' + (0.72 * a).toFixed(3) + ')'); g.addColorStop(0.65, 'rgba(26,16,12,' + (0.5 * a).toFixed(3) + ')'); g.addColorStop(1, 'rgba(26,16,12,0)');
      ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.38); ctx.translate(-x, -y); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rx, 0, TAU); ctx.fill(); ctx.restore();
      for (const e of Em) { const gl = 0.5 + 0.5 * Math.sin(u * 0.2 + e[2]); ctx.fillStyle = rgba(FO, 0.8 * a * gl); ctx.beginPath(); ctx.arc(x + e[0] * rx, y + e[1] * ry, Math.max(1, k * 0.018), 0, TAU); ctx.fill(); } }); }
  /* 子彈命中：火花四濺＋破片＋一縷煙（不炸火球） */
  function hitSpark(x, y, z, f, pw) { const Sp = []; for (let i = 0; i < 8; i++) Sp.push([rnd(-1.3, 1.3), rnd(0.5, 1.2), rnd(0.5, 1)]);
    E(() => KF().add(12, 'o', (ctx, u) => { const k = K(y), q = u / 12, e = eo3(q), a = 1 - q * q, cy = y - z * k; ctx.translate(x, cy); ctx.scale(f, 1); ctx.lineCap = 'round';
      blob(ctx, -k * 0.04, -k * (0.06 + 0.16 * e), k * (0.1 + 0.14 * e) * pw, '110,100,92', 0.4 * a, 0.5);   /* 一縷煙 */
      ctx.globalCompositeOperation = 'lighter'; if (u < 5) { const a5 = 1 - u / 5; blob(ctx, 0, 0, k * 0.26 * pw, FO, 0.5 * a5, 0.3); blob(ctx, 0, 0, k * 0.11 * pw, FW, 0.8 * a5, 0.4); ctx.fillStyle = rgba(FW, a5); for (let r = 0; r < 2; r++) { ctx.save(); ctx.rotate(r * Math.PI / 2 + 0.4); ctx.beginPath(); ctx.moveTo(-0.24 * k * pw, 0); ctx.quadraticCurveTo(0, -0.022 * k, 0.24 * k * pw, 0); ctx.quadraticCurveTo(0, 0.022 * k, -0.24 * k * pw, 0); ctx.fill(); ctx.restore(); } }
      for (const s of Sp) { const d0 = k * 0.1 + k * 0.55 * e * s[1] * pw, d1 = d0 + k * 0.2 * s[2] * a * pw, cx = Math.cos(s[0]), sy = Math.sin(s[0]) + e * e * 0.5; ctx.strokeStyle = rgba(FO, 0.7 * a); ctx.lineWidth = Math.max(1.2, k * 0.022); ctx.beginPath(); ctx.moveTo(cx * d0, sy * d0); ctx.lineTo(cx * d1, sy * d1); ctx.stroke(); ctx.strokeStyle = rgba(FW, a); ctx.lineWidth = Math.max(0.7, k * 0.01); ctx.beginPath(); ctx.moveTo(cx * d0, sy * d0); ctx.lineTo(cx * d1, sy * d1); ctx.stroke(); } })); }
  /* 槍口火光：錐形火舌＋十字閃＋硝煙團 */
  function muzzleFx(x, y, f, ang, big) { const w0 = big ? 1.4 : 1, Pf = []; for (let i = 0; i < 4; i++) Pf.push([rnd(0.2, 0.7), rnd(-0.1, 0.1), rnd(0.1, 0.16)]);
    E(() => KF().add(22, 'o', (ctx, u) => { const k = K(y) * w0; ctx.translate(x, y); ctx.scale(f, 1); ctx.rotate(ang || 0);
      const q = u / 22, a2 = Math.min(1, u / 3) * (1 - q); for (const p of Pf) blob(ctx, k * (p[0] + q * 0.5), k * (p[1] - q * 0.25), k * p[2] * (0.8 + q * 1.4), '128,120,112', 0.4 * a2, 0.5);   /* 硝煙 */
      if (u < 5) { const a = 1 - u / 5, L = k * (0.46 + 0.1 * u); ctx.globalCompositeOperation = 'lighter'; blob(ctx, L * 0.25, 0, k * 0.3, FO, 0.4 * a, 0.3);
        const cone = (l, w, col, al) => { const g = ctx.createLinearGradient(0, 0, l, 0); g.addColorStop(0, rgba(col, al * a)); g.addColorStop(1, rgba(col, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-0.02 * k, 0); ctx.quadraticCurveTo(l * 0.3, -w, l, 0); ctx.quadraticCurveTo(l * 0.3, w, -0.02 * k, 0); ctx.fill(); };
        cone(L, k * 0.12, FR, 0.7); cone(L * 0.8, k * 0.08, FO, 0.7); cone(L * 0.55, k * 0.04, FW, 0.8);
        for (const sd of [-1, 1]) { ctx.save(); ctx.rotate(sd * 1.0); cone(k * 0.22, k * 0.03, FO, 0.95); ctx.restore(); } } })); }
  /* 彈道：槍口到彈頭的曳光（走實際路徑），彈頭一顆亮點；w＝粗細，heavy＝重槍多一圈氣浪 */
  function bulletFx(p, w, heavy) { const x0 = p.x, y0 = p.y - p.z, Pt = [[x0, y0]], d = Math.sign(p.vx) || 1, a0 = Math.atan2((p.vy || 0) * 0.6, Math.abs(p.vx) || 1); let fin = 0, hold = 0; muzzleFx(x0, y0, d, a0, w > 1.2);
    E(() => KF().add(240, 'o', (ctx, u) => { const n = Pt.length; if (n < 2) return; const k = K(p.y); ctx.lineCap = 'round';
      const pass = (ww, col, al) => { for (let i = 1; i < n; i++) { const v = Math.pow(i / (n - 1), 1.5); ctx.strokeStyle = rgba(col, al * v); ctx.lineWidth = Math.max(0.6, ww * k * w * (0.35 + 0.65 * v)); ctx.beginPath(); ctx.moveTo(Pt[i - 1][0], Pt[i - 1][1]); ctx.lineTo(Pt[i][0], Pt[i][1]); ctx.stroke(); } };
      pass(0.03, FD, 0.28); ctx.globalCompositeOperation = 'lighter'; pass(0.022, FO, 0.8); pass(0.009, FW, 1);
      if (!p.dead) blob(ctx, Pt[n - 1][0], Pt[n - 1][1], k * 0.12 * w, FY, 0.9, 0.3); ctx.globalCompositeOperation = 'source-over';
      if (heavy && u < 8) { const q = u / 8, a = 1 - q; ctx.save(); ctx.translate(x0, y0); ctx.scale(d, 1); ctx.rotate(a0); ctx.strokeStyle = rgba(FW, 0.8 * a); ctx.lineWidth = Math.max(1, k * 0.02 * a); for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.ellipse(k * (0.5 + i * 0.6 + q * 0.5), 0, k * 0.04 * (1 + q), k * (0.14 + i * 0.06) * (1 + q), 0, -1.2, 1.2); ctx.stroke(); } ctx.restore(); } },
      (o) => { if (!p.dead) { Pt.push([p.x, p.y - p.z]); if (Pt.length > 6) Pt.shift(); } else { if (!fin) { fin = 1; Pt.push([p.x, p.y - p.z]); hold = Pt.length <= 3 ? 3 : 1; } if (hold > 0) { hold--; return; } Pt.shift(); if (Pt.length > 3) Pt.shift(); if (Pt.length < 2) o.t = o.life; } })); }
  /* 地面火：焦黑底＋外圈火舌＋裡面零星火苗＋火星＋黑煙；R 身高倍，frames 持續 */
  function fireField(x, y, R, frames, o) { o = o || {}; if (G.NDFX && G.NDFX.field) { G.NDFX.field(x, y, K(y), R, frames, 0); return; }   /* r3.533：地面燃燒統一用野太刀地面火 */ const T2 = [], n = Math.max(4, Math.round(R * 5)); for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(-0.2, 0.2); T2.push([Math.cos(a) * 0.82, Math.sin(a) * 0.82, i % 3 === 0 ? rnd(0.42, 0.6) : rnd(0.2, 0.34), rnd(0, 6), rnd(0, 14)]); }
    for (let i = 0; i < Math.round(R * 2.5); i++) { const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * 0.6; T2.push([Math.cos(a) * r, Math.sin(a) * r, i % 2 ? rnd(0.5, 0.75) : rnd(0.25, 0.4), rnd(0, 6), rnd(4, 20)]); }
    T2.sort((a, b) => a[1] - b[1]);
    E(() => { if (!o.noScorch) scorch(x, y, R * 1.05, frames + 60); KF().add(frames, 'o', (ctx, u) => { const k = K(y), rx = R * k, ry = rx * 0.38, fa = Math.min(1, u / 8) * Math.min(1, (frames - u) / 20); ctx.globalCompositeOperation = 'lighter'; ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.4); blob(ctx, 0, 0, rx * 1.25, FR, 0.34 * fa * (0.85 + 0.15 * Math.sin(u * 0.3)), 0.5); ctx.restore(); ctx.globalCompositeOperation = 'source-over';   /* 地面火光 */
        for (const t of T2) { const a = Math.min(1, Math.max(0, (u - t[4]) / 8)) * Math.min(1, (frames - u) / 24); tongue(ctx, x + t[0] * rx, y + t[1] * ry, t[2] * k * 1.1, (0.07 + t[2] * 0.12) * k, t[3], a); } },
        (q, tt) => { if (tt % 9 === 0 && tt < frames - 20) KF().embers(x + rnd(-R, R) * K(y) * 0.7, y + rnd(-0.3, 0.3) * R * K(y), 0.2, 1, { sp: 0.5, life: 30 }); if (tt % 22 === 4 && tt < frames - 20) smoke(x + rnd(-R, R) * K(y) * 0.6, y, 1, 0.12, 0.25); }); }); }
  /* 火線：沿一條線燒過去（火舌排成一列，一段一段點燃） */
  function fireLine(x0, y0, f, len, frames) { const T2 = [], n = Math.round(len * 4); for (let i = 0; i < n; i++) T2.push([(i + rnd(0.1, 0.9)) / n, rnd(-0.1, 0.1), i % 3 === 0 ? rnd(0.5, 0.72) : rnd(0.22, 0.38), rnd(0, 6)]); T2.sort((a, b) => a[1] - b[1]);
    E(() => { KF().add(frames + 40, 'g', (ctx, u) => { const k = K(y0), a = Math.min(1, u / 10) * Math.min(1, (frames + 40 - u) / 30), L = len * k * Math.min(1, u / (len * 3)); const g = ctx.createLinearGradient(x0, 0, x0 + f * L, 0); g.addColorStop(0, 'rgba(20,13,10,' + (0.6 * a).toFixed(3) + ')'); g.addColorStop(1, 'rgba(20,13,10,' + (0.5 * a).toFixed(3) + ')'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x0 + f * L / 2, y0, L / 2, 0.11 * k, 0, 0, TAU); ctx.fill(); });   /* 燒黑的地面 */
      KF().add(frames, 'o', (ctx, u) => { const k = K(y0); ctx.globalCompositeOperation = 'lighter'; const L = len * k * Math.min(1, u / (len * 3)), fa = Math.min(1, (frames - u) / 20); ctx.save(); ctx.translate(x0 + f * L / 2, y0); ctx.scale(1, 0.3); blob(ctx, 0, 0, L * 0.6, FR, 0.3 * fa, 0.6); ctx.restore(); ctx.globalCompositeOperation = 'source-over';
        for (const t of T2) { const st = t[0] * len * 3, a = Math.min(1, Math.max(0, (u - st) / 6)) * Math.min(1, (frames - u) / 24); tongue(ctx, x0 + f * t[0] * len * k, y0 + t[1] * k, t[2] * k * 1.1, (0.07 + t[2] * 0.12) * k, t[3], a); } },
        (q, tt) => { if (tt % 8 === 0 && tt < frames - 20) KF().embers(x0 + f * rnd(0, len) * K(y0), y0, 0.2, 1, { sp: 0.5, life: 28 }); }); }); }
  /* ---------- 爆炸：素材火球 fx_blast＋地裂 fx_crack_glow＋煙 fx_smoke＋碎石 fx_debris；柔光與火星補色；m 有值才判定 ---------- */
  function boom(c, x, y, R, m, lv, o) { o = o || {};
    if (!o.spark && G.SFX) G.SFX.play('boom', { x, g: lv === 'hiden' ? 1.2 : lv === 'heavy' || !lv ? 1 : 0.6, gap: 0.08 });   /* r3.335.0 落地爆炸聲 */
    if (o.ne && G.NDFX && !o.spark) { const N = G.NDFX, k = K(y), sc = Math.min(2.2, R * 0.7); N.split(x, y, k, sc); N.chips(x, y, k, sc); N.dust(x, y, k, sc * 1.3); VX.s2('fx_smoke', { x, y, z: 0.2 * k, k: R * 0.7, life: 60, a: 0.8 }); E(() => KF().rocks && KF().rocks(x, y, 12, R * 0.8)); SC.shake = Math.max(SC.shake || 0, Math.min(14, 2 + R * 3)); }   /* r3.534：秘傳無屬性爆裂（碎石、裂地、煙，無火球） */
    else if (o.spark) hitSpark(x, y, o.z || 0.5, o.f || H.face, 1);   /* 子彈命中：只有火花，不炸火球（判定照舊） */
    else { VX.s2('fx_blast', { x, y, k: lv === 'hiden' ? Math.min(2.6, R * 0.85) : Math.min(1.5, R * 0.62), life: lv === 'hiden' ? 36 : 30 }); VX.s2('fx_smoke', { x: x + rnd(-0.2, 0.2) * K(y), y, z: 0.2 * K(y), k: R * 0.6, life: 54, a: 0.7 }); E(() => { scorch(x, y, R * 0.55, R >= 1.4 ? 260 : 150); KF().light(x, y, R * 1.3, 20, 0.5, 0.5); KF().embers(x, y, 0.3, 3 + Math.round(R * 3), { sp: 0.9 + R * 0.3 }); });   /* 爆炸用手繪素材（比原本小一點，不蓋住妖怪），地面留焦痕 */
      if (R >= 1.4) { VX.s2(R >= 2 ? 'fx_crack_glow_l' : 'fx_crack_glow_m', { x, y, k: R * 0.8, sy: 0.55, l: 'g', life: 60 }); VX.s2('fx_debris', { x, y, k: 0.5 + R * 0.2, life: 30 }); E(() => KF().rocks && KF().rocks(x, y, 8, R * 0.7)); }
      SC.shake = Math.max(SC.shake || 0, Math.min(12, 2 + R * 3)); }
    if (m) return hitT(c, { shape: 'circle', x, y, r: R, m, lv: lv || 'heavy', kind: 'blunt', kb: o.kb !== undefined ? o.kb : 1, ign: o.ign }); return []; }
  /* ---------- 燃燒地帶：地面火帶（刑部姬 fire_field）＋散落火堆（鬼王 fire），每 15 格判定 ---------- */
  function burnZone(c, x, y, R, frames, m) { fireField(x, y, R, frames);
    VX.custom(() => {}, frames, 'g', { step: (o, tt) => { if (tt % 15 === 8) hitT(c, { shape: 'circle', x, y, r: R, m, lv: 'light', kind: 'blunt', kb: 0 }); } }); }
  /* ---------- 彈道：子彈後方一道短而亮的光（跟著彈頭） ---------- */
  (function sh() { const s0 = VX.shot; VX.shot = function (o) { const p = s0.apply(this, arguments); if (p && isT() && o && !o.enemy && H.act && (o.k === 'bullet' || o.k === 'pellet')) Promise.resolve().then(() => { if (!p.sxr) bulletFx(p, o.k === 'bullet' ? (o.big || o.lv === 'heavy' || o.lv === 'hiden' ? 1.7 : 1) : 0.55, o.k === 'bullet' && (o.big || o.lv === 'heavy' || o.lv === 'hiden')); }); return p; }; })();
  /* ---------- 子彈／散彈 ---------- */
  const bullet = (c, o) => { c.muzzle(!!o.big); return c.shoot('bullet', Object.assign({ spd: 0.85, range: 9, lv: 'mid' }, o)); };
  const pellets = (c, n, spread, o) => { c.muzzle(true); for (let i = 0; i < n; i++) c.shoot('pellet', Object.assign({ m: 0.35, ang: (i - (n - 1) / 2) * (spread / Math.max(1, n - 1)) + rnd(-0.04, 0.04), spd: 0.55, range: 3.6, kb: 0.8, lv: 'mid' }, o)); SC.shake = Math.max(SC.shake || 0, 3); };
  const pierceShot = (c, o) => { const sk = new Set(); return bullet(c, Object.assign({ pierce: 99, onHit: e => { if (sk.has(e)) return; sk.add(e); E(() => KF().burst(e.x, e.y, (e.ratio || 1) * 0.5, 1.4, c.f > 0 ? 0 : Math.PI)); if (o.onEach) o.onEach(e); } }, o)); };
  /* ---------- 大筒：召喚砲台（木架、雙輪、鐵砲身、銅箍），開砲後座 ---------- */
  function drawCannon(ctx, x, y, k, f, rec, a, s) { s = s || 1; ctx.save(); ctx.translate(x, y); ctx.scale(f * s, s); ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(0, 0, 0.55 * k, 0.1 * k, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#5a3d26'; ctx.beginPath(); ctx.moveTo(-0.5 * k, -0.12 * k); ctx.lineTo(0.3 * k, -0.12 * k); ctx.lineTo(0.18 * k, -0.34 * k); ctx.lineTo(-0.38 * k, -0.3 * k); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#2e1f14'; ctx.lineWidth = 1.2; ctx.stroke();
    for (const wx of [-0.3, 0.12]) { ctx.fillStyle = '#4a3220'; ctx.beginPath(); ctx.arc(wx * k, -0.14 * k, 0.15 * k, 0, TAU); ctx.fill(); ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.strokeStyle = '#2e1f14'; for (let i = 0; i < 4; i++) { const an = i * Math.PI / 4; ctx.beginPath(); ctx.moveTo(wx * k - Math.cos(an) * 0.14 * k, -0.14 * k - Math.sin(an) * 0.14 * k); ctx.lineTo(wx * k + Math.cos(an) * 0.14 * k, -0.14 * k + Math.sin(an) * 0.14 * k); ctx.stroke(); } }
    ctx.translate(-rec * k, -0.38 * k); ctx.rotate(-0.14); const g = ctx.createLinearGradient(0, -0.1 * k, 0, 0.1 * k); g.addColorStop(0, '#5c5852'); g.addColorStop(0.45, '#2f2c29'); g.addColorStop(1, '#151311'); ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(-0.5 * k, -0.11 * k); ctx.lineTo(0.62 * k, -0.075 * k); ctx.lineTo(0.62 * k, 0.075 * k); ctx.lineTo(-0.5 * k, 0.11 * k); ctx.quadraticCurveTo(-0.62 * k, 0, -0.5 * k, -0.11 * k); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b08a3e'; for (const bx of [-0.36, 0.05, 0.5]) ctx.fillRect(bx * k, -0.1 * k, 0.05 * k, 0.2 * k); ctx.fillStyle = '#d8b466'; ctx.fillRect(0.6 * k, -0.09 * k, 0.04 * k, 0.18 * k); ctx.restore(); }
  /* o = x,y,f,shots:[{d,tx,ty,R,m,lv}],gap,first,life,s；回傳 shots 開火時間 */
  function cannon(c, o) { const s = o.s || 1, st = { rec: 0 }, x = o.x, y = o.y, f = o.f, life = o.first + o.shots.length * o.gap + 26;
    VX.s2('fx_smoke', { x, y, z: 0.1 * K(y), k: 0.9 * s, life: 40, a: 0.7 });
    VX.custom((q, ctx) => { const k = K(y), a = Math.min(1, q.t / 5, (q.life - q.t) / 10); st.rec *= 0.82; if (!VX.draw2(ctx, 'war_cannon', 0, x - f * st.rec * s * k, y, 1.05 * s, { a, flip: f < 0 })) drawCannon(ctx, x, y, k, f, st.rec * s, a, s); }, life, 'o');   // 合戰大筒素材
    o.shots.forEach((sh, i) => c.later(o.first + i * o.gap, () => { const k = K(y), mx = x + f * 0.66 * s * k, my = y - 0.4 * s * k; st.rec = 0.16; G.SFX && G.SFX.play('cannon', { x: mx, g: s > 1 ? 1.15 : 1, gap: 0.05 });
      if (!VX.muzzle2 || VX.muzzle2(mx, y, 0.4 * s, f, true, -0.12) === false) E(() => KF().glint(mx, y, (y - my) / k, 0.5 * s, 10)); VX.s2('fx_smoke', { x: mx + f * 0.3 * k, y, z: 0.35 * s * k, k: 0.8 * s, life: 44, a: 0.8 }); SC.shake = Math.max(SC.shake || 0, 4 * s);
      shell(c, mx, my, sh.tx, sh.ty, 12 + Math.round(Math.abs(sh.tx - mx) / k), () => boom(c, sh.tx, sh.ty, sh.R, sh.m, sh.lv || 'heavy', { kb: 1.2, ne: sh.ne })); })); }
  /* 砲彈：拋物線飛向落點，後拖火光 */
  function shell(c, x0, y0, tx, ty, T, on) { VX.custom((q, ctx) => { const u = Math.min(1, q.t / T), k = K(ty), x = x0 + (tx - x0) * u, yl = y0 + (ty - y0) * u - Math.sin(u * Math.PI) * 1.3 * k, C = P(); if (u >= 1) return; ctx.save(); ctx.globalCompositeOperation = 'screen';
      for (let i = 1; i <= 5; i++) { const v = Math.max(0, u - i * 0.03), px = x0 + (tx - x0) * v, py = y0 + (ty - y0) * v - Math.sin(v * Math.PI) * 1.3 * k; KF().spr(ctx, C.T.gm, px, py, k * (0.28 - i * 0.04), k * (0.28 - i * 0.04), 0.55 - i * 0.09); }
      ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#1e1b18'; ctx.beginPath(); ctx.arc(x, yl, 0.075 * k, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,200,120,.6)'; ctx.beginPath(); ctx.arc(x - 0.02 * k, yl - 0.02 * k, 0.025 * k, 0, TAU); ctx.fill(); ctx.restore(); }, T + 1, 'o');
    c.later(T, on); }
  G.TPFX = { boom: (x, y, R, lv, o) => boom(null, x, y, R, 0, lv, o), shell: (x0, y0, tx, ty, T, on) => shell({ later: (n, f) => G.TPFX.later(n, f) }, x0, y0, tx, ty, T, on), drawCannon, later: (n, f) => setTimeout(f, n * 16.7) };   /* r3.534：給 311 常駐大砲／鐵砲足輕用 */
  /* ---------- 焙烙：拋物線丟出、落地爆炸 ---------- */
  function lob(c, tx, ty, T, R, m, burn) { const mz = W.muzzle && W.muzzle(), x0 = mz ? mz[0] : c.x + c.f * 0.5 * c.hh, y0 = mz ? mz[1] : c.y - 0.6 * c.hh;
    VX.custom((q, ctx) => { const u = Math.min(1, q.t / T), k = K(ty), x = x0 + (tx - x0) * u, y = y0 + (ty - y0) * u - Math.sin(u * Math.PI) * 1.4 * k; if (u >= 1) return; if (!VX.draw2(ctx, 'fx_bomb', Math.floor(q.t / 3) % 3, x, y + 0.1 * k, 0.55, { rot: u * 6 })) { ctx.fillStyle = '#2a2420'; ctx.beginPath(); ctx.arc(x, y, 0.08 * k, 0, TAU); ctx.fill(); } }, T + 1, 'o');   // 焙烙玉素材
    c.later(T, () => { boom(c, tx, ty, R, m, 'heavy'); if (burn) burnZone(c, tx, ty, R * (burn > 1 ? 0.9 : 0.7), burn > 1 ? 180 : 120, 0.15); }); }
  /* ---------- 火焰噴流：從槍口往前的火焰，越遠越大、越暗 ---------- */
  function flame(c, frames, L, spread, m) { const a0 = c.a, mzp = () => { const mz = W.muzzle && W.muzzle(), k = K(H.y); return mz ? [mz[0], H.y, (H.y - mz[1]) / k] : [H.x + H.face * 0.9 * k, H.y, 0.6]; };   // 酒吞童子烈焰素材，每 6 格接一段，跟著槍口
    VX.custom(() => {}, frames, 'o', { step: (o, tt) => { if (H.act !== a0) { o.t = o.life; return; } const f = H.face, k = K(H.y);
        if (tt % 6 === 0) clip({ u: 'b_shuten', n: 'shuten_inferno', fx: () => { const p = mzp(); return [p[0] + f * L * 0.45 * k, p[1]]; }, z: mzp()[2] - 0.05, w: L * 0.95, flip: f < 0, life: 14, a: 0.95 });
        if (tt % 6 === 0) { hitT(c, { shape: 'sector', r: L, arc: spread * 2.4, m, lv: 'light', kind: 'blunt', kb: 0.2 }); if (tt % 12 === 0) smoke(H.x + f * L * 0.8 * k, H.y, 1, 0.2, 0.3); } } }); }
  /* ---------- 雷鏈：雷光由命中者跳到附近敵人 ---------- */
  function chain(c, e0, n, m, depth) { const seen = new Set([e0]); let front = [e0];
    for (let d = 0; d < depth; d++) c.later(4 + d * 6, () => { const nx = []; for (const a of front) { const ns = G.E.filter(q => q.st !== 'dead' && q.hp > 0 && !seen.has(q) && Math.hypot(q.x - a.x, (q.y - a.y) * 1.6) < 2.6 * c.hh).slice(0, n);
        for (const b of ns) { seen.add(b); nx.push(b); const ka = K(a.y), kb = K(b.y); KF().use('moon', () => { KF().bolt(a.x, a.y - (a.ratio || 1) * 0.55 * ka, b.x, b.y - (b.ratio || 1) * 0.55 * kb, 12, 3, 1); KF().glint(b.x, b.y, (b.ratio || 1) * 0.55, 0.35, 10); }); G.damageOni(b, m * c.mul, false, false); VX.impact(b, 'mid', 'shot'); c.a.mvx && (c.a.mvx.hit = 1); } } front = nx; }); }
  /* ---------- 鉛雨：落點範圍內子彈從天落下，地面揚塵；每 10 格判定 ---------- */
  function leadRain(c, px, py, R, frames, m) { const D = [];
    E(() => KF().add(frames + 20, 'o', (ctx) => { const C = P(); for (const d of D) { if (d.z <= 0) continue; const k = K(d.y), L = 0.5 * k, g = ctx.createLinearGradient(d.x, d.y - d.z * k - L, d.x, d.y - d.z * k); g.addColorStop(0, rgba(C.mid, 0)); g.addColorStop(1, rgba(C.lite, 0.95)); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(d.x - 0.012 * k, d.y - d.z * k - L); ctx.lineTo(d.x + 0.012 * k, d.y - d.z * k - L); ctx.lineTo(d.x, d.y - d.z * k + 0.03 * k); ctx.closePath(); ctx.fill(); } },
      (o, tt) => { if (tt < frames) for (let i = 0; i < 3; i++) { const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * R; D.push({ x: px + Math.cos(a) * r * c.hh, y: py + Math.sin(a) * r * 0.4 * c.hh, z: rnd(3.5, 4.5) }); }
        for (const d of D) { if (d.z <= 0) continue; d.z -= 0.45; if (d.z <= 0 && Math.random() < 0.5) E(() => { KF().motes(d.x, d.y, 0.05, 1, { sp: 0.7, life: 12, up: 0.2 }); if (Math.random() < 0.3) KF().embers(d.x, d.y, 0.05, 1, { sp: 0.5, life: 14 }); }); }
        while (D.length && D[0].z <= 0) D.shift(); if (tt < frames && tt % 10 === 5) hitT(c, { shape: 'circle', x: px, y: py, r: R, m, lv: 'light', kind: 'shot', kb: 0 }); })); }
  /* ---------- 火車：點燃的火藥桶滾出，沿路小爆、盡頭大爆 ---------- */
  function barrel(c, ang, dist, T, R, m) { pk('b_shuten'); const x0 = c.x + c.f * 0.5 * c.hh, y0 = c.y, f = c.f, sk = [];
    VX.custom((q, ctx) => { const u = Math.min(1, q.t / T), k = K(y0), d = dist * k * u, x = x0 + f * Math.cos(ang) * d, y = y0 + Math.sin(ang) * d * 0.5, roll = d / (0.16 * k); if (u >= 1) return; const bu = A.get('b_shuten'), br = bu && bu.act && bu.act.shuten_barrel; if (br) { const fr = br.f[0]; ctx.save(); ctx.translate(x, y - 0.2 * k); ctx.rotate(roll * 0.35 * f); ctx.translate(0, fr[5] * 0.45 * k / mw(br) * 0); A.draw(bu, fr, 0, 0.2 * k, 0.45 * k / mw(br), f < 0, 1); ctx.restore(); E(() => KF().spr(ctx, P().T.gl, x, y - 0.42 * k, k * 0.16, k * 0.16, 0.7 + 0.3 * Math.random())); return; }   // 酒吞童子酒桶素材
      ctx.save(); ctx.translate(x, y - 0.16 * k);
      const bw = 0.22 * k, bh = 0.15 * k; ctx.beginPath(); ctx.moveTo(-bw, -bh * 0.8); ctx.quadraticCurveTo(0, -bh * 1.15, bw, -bh * 0.8); ctx.lineTo(bw, bh * 0.8); ctx.quadraticCurveTo(0, bh * 1.15, -bw, bh * 0.8); ctx.closePath();   // 橫躺的木桶：側面＋滾動時橫箍往下捲
      const g = ctx.createLinearGradient(0, -bh, 0, bh); g.addColorStop(0, '#8a6440'); g.addColorStop(0.5, '#6a4a2c'); g.addColorStop(1, '#3e2a18'); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#2e1f14'; ctx.lineWidth = 1.2; ctx.stroke(); ctx.save(); ctx.clip(); ctx.fillStyle = '#3a3632';
      for (let i = 0; i < 3; i++) { const v = ((roll * 0.25 + i / 3) % 1), yy = -bh + v * bh * 2; ctx.fillRect(-bw, yy - bh * 0.09, bw * 2, bh * 0.18); } ctx.restore();
      ctx.restore(); E(() => KF().spr(ctx, P().T.gl, x, y - 0.36 * k, k * 0.16, k * 0.16, 0.7 + 0.3 * Math.random())); }, T + 1, 'o',
      { step: (q, tt) => { if (tt > T) return; const k = K(y0), d = dist * k * Math.min(1, tt / T), x = x0 + f * Math.cos(ang) * d, y = y0 + Math.sin(ang) * d * 0.5; if (tt % 3 === 0) { E(() => KF().embers(x, y, 0.3, 1, { sp: 0.4 })); smoke(x, y, 1, 0.1, 0.25); }
          if (tt % 5 === 0) hitT(c, { shape: 'circle', x, y, r: 0.55, m: m * 0.2, lv: 'light', kind: 'blunt', kb: 0.4, skip: sk }).forEach(e => sk.push(e)); } });
    c.later(T, () => { const k = K(y0), x = x0 + f * Math.cos(ang) * dist * k, y = y0 + Math.sin(ang) * dist * k * 0.5; boom(c, x, y, R, m, 'hiden'); burnZone(c, x, y, R * 0.7, 120, 0.12); }); }
  /* 前方燃燒火藥線 */
  function powderLine(c, len, frames, m) { const x0 = c.x + c.f * 0.5 * c.hh, y0 = c.y, f = c.f; fireLine(x0, y0, f, len, frames);   // 火藥線：沿線燒過去
    VX.custom(() => {}, frames, 'g', { step: (o, tt) => { if (tt % 15 === 8) hitT(c, { shape: 'line', x: x0, y: y0, len, w: 0.35, m: m / 2, lv: 'light', kind: 'blunt', kb: 0 }); } }); }
  (function b2() { if (!VX.burn2) return G.WAIT(b2, 50); const b0 = VX.burn2; VX.burn2 = function (o) { if (isT() && G.t <= denT) return {}; if (isT() && H.act) { fireField(o.x, o.y, (o.r || 1) * 0.8, o.life || 120); return {}; } return b0.apply(this, arguments); }; })();   /* 其他地面火也換成同一套 */
  /* ==================== 技・特技 ==================== */
  const RL = c => Math.max(6, Math.round(c.a.T * 0.35));
  const DU = {
    skill_horoku: { n: '焙烙火矢', run(c, t) { const lv = LV(c), n = lv >= 3 ? 5 : 3; if (t !== RL(c)) return; const k = c.hh, a0 = c.f > 0 ? 0 : Math.PI, sp = lv >= 3 ? 0.75 : 0.45, e0 = near(c, 6, 1)[0], dd = e0 && (e0.x - c.x) * c.f > 0 ? Math.min(3.4, Math.max(1.6, Math.abs(e0.x - c.x) / k)) : 2.6;   // r3.532：改為朝前方扇形拋出，落點對準前方敵人距離
        for (let i = 0; i < n; i++) { const an = a0 + (n > 1 ? (i / (n - 1) - 0.5) * 2 * sp : 0) * c.f + rnd(-0.06, 0.06), d = dd + rnd(-0.2, 0.2); let tx = c.x + Math.cos(an) * d * k, ty = c.y + Math.sin(an) * d * k * 0.5; if (!SC.walkable(tx, ty)) { tx = c.x + Math.cos(an) * d * k * 0.55; ty = c.y + Math.sin(an) * d * k * 0.28; }
          c.later(i * 2, () => lob(c, tx, ty, 14, 1.25, 1.4, lv >= 5 ? 2 : 1)); c.later(i * 2 + 14, () => { SC.shake = Math.max(SC.shake || 0, 7); }); } } },
    skill_rensha: { n: '早合連射', run(c, t) { const lv = LV(c), n = lv >= 3 ? 7 : 5, a = RL(c); c.a.T = Math.max(c.a.T, a + n * 4 + 10);
        for (let i = 0; i < n; i++) if (t === a + i * 4) { const last = i === n - 1; pierceShot(c, { m: 0.7, ang: rnd(-0.025, 0.025), spd: 1.1, range: 10, lv: last ? 'heavy' : 'mid', big: last, kb: last && lv >= 5 ? 1.5 : 0.2 }); if (i % 2 === 0) smoke(c.x + c.f * 0.9 * c.hh, c.y, 1, 0.12, 0.3); } } },
    skill_sandan: { n: '霰彈', run(c, t) { const lv = LV(c), a = RL(c), waves = lv >= 5 ? 3 : lv >= 3 ? 2 : 1; c.a.T = Math.max(c.a.T, a + waves * 10 + 10);
        const bs = c.a.mvx.bs = c.a.mvx.bs || new Set(); for (let w = 0; w < waves; w++) if (t === a + w * 10) { pellets(c, 12, 2.1, { m: 0.38, range: 4, kb: 1, onHit: w === 2 ? (e => { if (bs.has(e) || bs.size >= 4) return; bs.add(e); burnZone(c, e.x, e.y, 0.6, 90, 0.08); }) : undefined }); c.move(-0.12, 0); SC.shake = Math.max(SC.shake || 0, 6); G.hitstop = Math.max(G.hitstop || 0, 4); E(() => { KF().burst(c.x + c.f * 1.0 * c.hh, c.y, 0.6, 3.6, c.f > 0 ? 0 : Math.PI); KF().light(c.x + c.f * 1.2 * c.hh, c.y, 2.2, 14, 0.9, 0.6); }); for (let q = 0; q < 6; q++) smoke(c.x + c.f * rnd(0.8, 2.4) * c.hh, c.y + rnd(-0.4, 0.4) * c.hh, 2, 0.3, 0.45); } } },
    skill_sogeki: { n: '大筒', run(c, t) { const lv = LV(c), n = lv >= 3 ? 4 : 3; c.a.T = Math.max(c.a.T, 26 + n * 14);   // 身後召喚大砲，朝敵群連轟
        if (t === 4) { const es = near(c, 9, n), shots = []; for (let i = 0; i < n; i++) { const e = es[i % Math.max(1, es.length)], last = lv >= 5 && i === n - 1; const [tx, ty] = e ? [e.x + rnd(-0.2, 0.2) * c.hh, e.y] : [c.x + c.f * (3 + i * 0.8) * c.hh, c.y + rnd(-0.4, 0.4) * c.hh]; shots.push({ tx, ty, R: last ? 2.4 : 1.5, m: last ? 3.0 : 1.6, lv: last ? 'hiden' : 'heavy' }); }
          cannon(c, { x: c.x - c.f * 0.9 * c.hh, y: c.y + 0.15 * c.hh, f: c.f, shots, gap: 14, first: 10 }); } } },
    special_guardshot: { n: '托擊', counter(c, e) { mk(c); pellets(c, 10, 1.6, { m: 0.5, range: 3.4, kb: 1.4 }); c.later(4, () => { const [x, y] = [c.x + c.f * 1.2 * c.hh, c.y]; boom(c, x, y, 1.1, 1.2); }); } },
    special_precision: { n: '火蓋切', run(c, t) { const lv = LV(c); if (t === 2) { G.BUFF.add('nextCrit', lv >= 3 ? 80 : 50, 300); E(() => KF().charge(c.x + c.f * 0.9 * c.hh, c.y, 0.6, 10, 12)); }
        if (t === 12) { mk(c); bullet(c, { m: 1.4, spd: 1.0, range: 9, lv: 'heavy', big: 1, onHit: e => { boom(c, e.x, e.y, 1.5, 1.4); return false; }, onEnd: q => boom(c, q.x, q.y, 1.5, 1.4) }); } } },
    special_reloadshot: { n: '早合', run(c, t) { if (t === 3) E(() => KF().embers(c.x + c.f * 0.5 * c.hh, c.y, 0.6, 4, { sp: 0.5 }));
        if (t === 10) { H.loaded = 3; mk(c); bullet(c, { m: 1.0, spd: 1.0, range: 8, lv: 'mid', onHit: e => { boom(c, e.x, e.y, 1.2, 1.0); return false; }, onEnd: q => boom(c, q.x, q.y, 1.2, 1.0) }); } } },
    special_scatterback: { n: '退き口', run(c, t) { const lv = LV(c); if (t <= 10) { c.move(-0.13, 0); H.hop = Math.sin(t / 10 * Math.PI) * 0.25 * c.hh; if (lv >= 5) c.inv(4); } if (t === 11) H.hop = 0;
        if (t === 6) { pellets(c, 7 + (lv >= 3 ? 2 : 0), 1.5, { m: 0.45, range: 3.6, kb: 1.2 }); powderLine(c, 3, 150, 0.4); } } }
  };
  /* ==================== 秘傳（92 組合動作 _comp 的三段時間） ==================== */
  const HT = {
    t_karyu: { n: '火龍放射', f(c, t, C) { const [r1, r2, r3] = C.rel;
      if (t === r1) pierceShot(c, { m: 0.5 }); if (t === r2) pellets(c, 9, 1.4, { m: 0.3, range: 3.2 });
      if (t === r3) { flame(c, 60, 4.2, 0.36, 0.35); c.a.T = Math.max(c.a.T, r3 + 66); } } },
    t_sandan: { n: '國崩', f(c, t, C) { const [r1, r2, r3] = C.rel, k = c.hh;
      if (t === r1 || t === r2) pierceShot(c, { m: 0.6 });
      if (t === r3) { const [tx, ty] = ahead(c, 5); cannon(c, { x: c.x - c.f * 1.1 * k, y: c.y + 0.2 * k, f: c.f, s: 1.6, first: 12, gap: 0, shots: [{ tx, ty, R: 3.0, m: 3.0, lv: 'hiden', ne: 1 }] });
        c.later(12 + 14 + Math.round(Math.abs(tx - c.x) / k), () => { VX.custom(() => {}, 180, 'g', { step: (o, tt) => { if (tt % 15 === 8) hitT(c, { shape: 'circle', x: tx, y: ty, r: 2.0, m: 0.2, lv: 'light', kind: 'blunt', kb: 0 }); } }); E(() => KF().sweepDust(tx, ty, 1, 2.6, 0, TAU, 10, 1.4)); }); c.a.T = Math.max(c.a.T, r3 + 50); } } },
    t_namari: { n: '鉛雨', f(c, t, C) { const [r1, r2, r3] = C.rel;
      if (t === r1) E(() => KF().embers(c.x + c.f * 0.5 * c.hh, c.y, 0.6, 4)); if (t === r2) pellets(c, 9, 1.4, { m: 0.3, range: 3.2 });
      if (t === r3) { c.muzzle(true, -1.2); for (let i = 0; i < 5; i++) c.later(i, () => E(() => KF().qi({ x: c.x + c.f * (0.7 + i * 0.08) * c.hh, y: c.y, z: 1.6 + i * 0.2, ang: -1.45 + rnd(-0.08, 0.08), len: 1.4, w: 0.05, dur: 2, life: 8, motes: 1 }))); smoke(c.x, c.y, 4, 0.25, 0.5); const [px, py] = ahead(c, 3.5); c.later(10, () => leadRain(c, px, py, 2.6, 90, 0.3)); c.a.T = Math.max(c.a.T, r3 + 30); } } },
    t_raitou: { n: '雷神筒', f(c, t, C) { const [r1, r2, r3] = C.rel;
      if (t === r1) E(() => KF().charge(c.x + c.f * 0.9 * c.hh, c.y, 0.6, Math.max(6, r3 - r1), 16));
      if (t === r3) { const x0 = c.x + c.f * 0.9 * c.hh, z = 0.6 * c.hh; KF().use('moon', () => KF().bolt(x0, c.y - z, c.x + c.f * 8 * c.hh, c.y - z, 14, 5, 3)); SC.shake = Math.max(SC.shake || 0, 6);
        const hs = hitT(c, { shape: 'line', len: 8, w: 0.55, m: 2.0, lv: 'hiden', kind: 'shot' }); hs.forEach(e => chain(c, e, 3, 0.8, 2)); } } },
    t_horoku: { n: '火車', f(c, t, C) { const [r1, r2, r3] = C.rel;
      if (t === r2) pellets(c, 9, 1.4, { m: 0.3, range: 3.2 });
      if (t === r3) { [-0.38, 0, 0.38].forEach((a, i) => c.later(i * 3, () => barrel(c, a, 4.5, 28, 1.6, 1.8))); c.a.T = Math.max(c.a.T, r3 + 40); } } }
  };
  /* ====================== r3.193.0 秘傳演出層（暗場、運鏡、主視覺；判定與傷害照舊） ======================
   * 鐵砲＝火藥、轟炸、破壞：鏡頭以拉遠看爆炸和震動為主。 */
  const shot = (c, x, y, up, zoom, Tn, n) => MV2.mx.cam(c, x, y, up, zoom, n === undefined ? 9 : n, Tn);   /* 運鏡共用 77_moves */
  const cinit = (c, Tn, dim) => { const m = c.a.mvx; if (m.cin) return false; m.cin = 1; VX.dim(Tn, dim); return true; };
  const shk = G.FN.shake, hstop = G.FN.hitstop;
  /* 火龍：一條由火焰組成的龍身，從槍口蜿蜒往前衝到 L（身高倍），龍頭較大、帶兩撮火鬚；之後在原地翻騰到結束 */
  function fireDragon(c, L, frames) { const f = c.f, a0 = c.a;
    E(() => KF().add(frames, 'o', (ctx, u) => { if (H.act !== a0 && u > 4) return; const k = K(H.y), p = muzP(c), x0 = p[0], y0 = H.y - p[2] * k, g = eo3(Math.min(1, u / 16)), al = Math.min(1, u / 4) * Math.min(1, (frames - u) / 12), N = 12, hd = L * k * g;
        /* r3.197.0：火龍＝手繪的火蛇（原本一節一節火苗拼成），從槍口竄出、身體扭動 */
        if (G.AFX && G.AFX.fr('b_ezo', 'fx_serpent_straight', u > frames - 8 ? 3 : Math.floor(u / 5) % 3, x0, y0 + 0.1 * k, { size: Math.max(k * 0.8, hd * 1.15), by: 'w', anc: [0.04, 0.5], flip: f < 0, a: al })) return;
        for (let i = 0; i <= N; i++) { const v = i / N, d = hd * v, wv = Math.sin(v * 7 - u * 0.33) * 0.3 * k * (0.3 + 0.7 * v), hx = x0 + f * d, hy = y0 + wv * 0.6 + v * 0.25 * k, sz = (0.34 + 0.5 * v) * k * (i === N ? 1.5 : 1); tongue(ctx, hx, hy + sz * 0.5, sz, sz * 0.3, i * 1.37, al);   /* 身體：一節一節的火 */
          if (i === N) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.8 * al; ctx.drawImage(tex(FY), hx - sz * 0.6, hy - sz * 0.6, sz * 1.2, sz * 1.2); ctx.globalAlpha = al; ctx.drawImage(tex(FW), hx + f * sz * 0.1 - sz * 0.22, hy - sz * 0.25, sz * 0.44, sz * 0.44); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; } } },
      (q, tt) => { if (tt % 3 === 0) KF().embers(H.x + f * rnd(0.8, L) * K(H.y), H.y, 0.5, 1, { sp: 0.7, life: 26 }); })); }
  /* 蕈狀煙：爆心上方一根煙柱＋頂端翻滾的火與煙 */
  function mushroom(x, y, R, life, noHot) { const Bc = []; for (let i = 0; i < 9; i++) Bc.push([rnd(-1, 1), rnd(-0.4, 0.4), rnd(0.5, 0.9), rnd(0, 6)]);
    E(() => KF().add(life, 'o', (ctx, u) => { const k = K(y), q = u / life, up = eo3(Math.min(1, u / 26)) * R * k * 1.5, al = q < 0.55 ? Math.min(1, u / 5) : Math.max(0, 1 - (q - 0.55) / 0.45), hot = noHot ? 0 : Math.max(0, 1 - u / 30);
        for (let i = 0; i < 6; i++) { const v = i / 5; blob(ctx, x + Math.sin(u * 0.08 + i) * 0.06 * k, y - up * v, R * k * (0.34 - 0.1 * v), '70,60,54', 0.8 * al, 0.7); }   /* 煙柱 */
        for (const b of Bc) { const bx = x + b[0] * R * k * 0.5 * (0.6 + 0.4 * q), by = y - up + b[1] * R * k * 0.3 - Math.sin(u * 0.1 + b[3]) * 0.04 * k, r = R * k * 0.36 * b[2] * (0.8 + 0.5 * q); blob(ctx, bx, by, r * 1.25, '66,56,50', 0.85 * al, 0.7); if (hot > 0) { ctx.globalCompositeOperation = 'lighter'; blob(ctx, bx, by + r * 0.2, r * 0.9, FR, 0.8 * hot * al, 0.5); blob(ctx, bx, by + r * 0.25, r * 0.6, FO, 0.8 * hot * al, 0.5); blob(ctx, bx, by + r * 0.3, r * 0.3, FY, 0.7 * hot * al, 0.5); ctx.globalCompositeOperation = 'source-over'; } } })); }
  /* 天上的火點（朝天齊射後亮起） */
  const skyDots = (c, x, y, n, sp) => { for (let i = 0; i < n; i++) c.later(i, () => E(() => KF().glint(x + rnd(-sp, sp) * c.hh, y, rnd(4.8, 6), rnd(0.2, 0.42), 16))); };
  /* 鉛彈暴雨：斜落的彈痕（亮芯＋深色襯底）、落地塵柱與火花 */
  function leadStreaks(c, px, py, R, frames) { const f = c.f, D = []; E(() => KF().add(frames + 12, 'o', (ctx, u) => { const k = K(py); ctx.lineCap = 'round';
        for (const d of D) { const v = (u - d[2]) / 6; if (v < 0 || v > 1.4) continue; const hx = d[0] - f * (1 - Math.min(1, v)) * 1.6 * k, hy = d[1] - (1 - Math.min(1, v)) * 5.4 * k, tx = hx - f * 0.34 * k, ty = hy - 1.15 * k, a = v <= 1 ? 1 : 1 - (v - 1) / 0.4;
          for (const [w, col, al] of [[0.05, FD, 0.3], [0.028, FO, 0.9], [0.011, FW, 1]]) { const g = ctx.createLinearGradient(tx, ty, hx, hy); g.addColorStop(0, rgba(col, 0)); g.addColorStop(1, rgba(col, al * a)); ctx.strokeStyle = g; ctx.lineWidth = Math.max(0.8, w * k); ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke(); } } },
      (o, tt) => { if (tt < frames) for (let i = 0; i < 2; i++) { const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * R, x = px + Math.cos(a) * r * c.hh, y = py + Math.sin(a) * r * 0.4 * c.hh; D.push([x, y, tt]); c.later(6, () => { hitSpark(x, y, 0.03, 1, 0.8); if (Math.random() < 0.5) E(() => KF().puff(x, y, 0.45, 16)); }); } while (D.length && tt - D[0][2] > 10) D.shift(); if (tt % 9 === 0 && tt < frames) shk(3); })); }
  const HT0 = {}; for (const id in HT) HT0[id] = HT[id].f;
  /* 火龍放射：貫穿彈、散彈鋪墊 → 鏡頭拉遠，火龍從槍口竄出一路燒過去，地面留下一條火路 */
  HT.t_karyu.f = function (c, t, C) { const [r1, r2, r3] = C.rel, k = c.hh;
    if (cinit(c, c.a.T + 90, 0.9)) shot(c, c.x + c.f * 1.6 * k, c.y, 0.7, 1.3, r3);
    HT0.t_karyu(c, t, C);
    if (t === r3) { shot(c, c.x + c.f * 2.6 * k, c.y, 0.9, 1.9, 80); fireDragon(c, 4.4, 62); hstop(3); shk(8); c.later(8, () => fireLine(c.x + c.f * 0.9 * k, c.y, c.f, 3.8, 150)); }
    if (t > r3 && t < r3 + 60 && t % 6 === 0) shk(4); };
  /* 國崩：兩發貫穿彈 → 大筒登場特寫 → 開砲，鏡頭拉遠看落點：大爆炸、蕈狀煙、地裂、粉塵 */
  HT.t_sandan.f = function (c, t, C) { const [r1, r2, r3] = C.rel, k = c.hh;
    if (cinit(c, c.a.T + 110, 0.9)) shot(c, c.x + c.f * 1.6 * k, c.y, 0.7, 1.35, r3);
    HT0.t_sandan(c, t, C);
    if (t === r3) { const [tx, ty] = ahead(c, 5), fly = 14 + Math.round(Math.abs(tx - c.x) / k); c.later(12 + fly, () => E(() => KF().light(tx, ty, 4, 30, 1, 0.6))); c.a.T = Math.max(c.a.T, r3 + 12 + fly + 44); shot(c, c.x - c.f * 0.6 * k, c.y, 0.7, 0.7, 12, 7);   /* 大筒特寫 */
      c.later(12, () => { shot(c, (c.x + tx) / 2, ty, 1.4, 1.9, fly + 70, 4); shk(9); hstop(3); });
      c.later(12 + fly, () => { hstop(8); shk(16); mushroom(tx, ty, 3.0, 80); E(() => { KF().crack && KF().crack(tx, ty, 3.2, 120, true); for (let i = 0; i < 10; i++) { const an = i / 10 * TAU; KF().puff(tx + Math.cos(an) * 2.6 * k, ty + Math.sin(an) * 1.1 * k, 2.0); } KF().rocks && KF().rocks(tx, ty, 22, 2.8); }); }); } };
  /* 鉛雨：朝天齊射（鏡頭上抬）→ 天上一片火點 → 鉛彈像暴雨斜落，彈著的塵柱與火花鋪滿落點 */
  HT.t_namari.f = function (c, t, C) { const [r1, r2, r3] = C.rel, k = c.hh;
    if (cinit(c, c.a.T + 130, 0.9)) shot(c, c.x + c.f * 1.4 * k, c.y, 0.8, 1.35, r3);
    HT0.t_namari(c, t, C);
    if (t === r3) { const [px, py] = ahead(c, 3.5); c.a.T = Math.max(c.a.T, r3 + 100); shot(c, c.x + c.f * 0.6 * k, c.y, 1.8, 1.0, 12, 8); shk(8); hstop(3);
      const p = muzP(c); for (let i = 0; i < 7; i++) c.later(i, () => E(() => KF().qi({ x: p[0] + c.f * i * 0.05 * k, y: c.y, z: p[2] + 1.2, ang: -1.4 + rnd(-0.12, 0.12), len: 3.2, w: 0.07, dur: 2, life: 10, motes: 1 })));
      c.later(5, () => skyDots(c, px, py, 16, 2.6)); c.later(10, () => { shot(c, (c.x + px) / 2, py, 1.5, 1.9, 110, 5); leadStreaks(c, px, py, 2.6, 90); });
      c.later(100, () => { shk(9); E(() => KF().puff(px, py, 3)); }); } };
  /* 雷神筒：槍身纏電蓄力（鏡頭貼近）→ 一道粗雷光貫穿整個畫面 → 連鎖跳電 → 中雷者頭上再落一道雷 */
  HT.t_raitou.f = function (c, t, C) { const [r1, r2, r3] = C.rel, k = c.hh;
    if (cinit(c, c.a.T + 60, 0.92)) shot(c, c.x + c.f * 0.5 * k, c.y, 0.7, 1.12, r3 - 4);
    if (t > r1 && t < r3 && t % 3 === 0) { const p = muzP(c); KF().use('moon', () => KF().bolt(p[0] + rnd(-0.7, 0.2) * k * c.f, c.y - (p[2] + rnd(-0.3, 0.3)) * k, p[0] + rnd(-0.2, 0.3) * k * c.f, c.y - (p[2] + rnd(-0.25, 0.25)) * k, 5, 1.6, 1)); if (t % 9 === 0) shk(2); }   /* 槍身纏電 */
    if (t === r3 - 4) shot(c, c.x + c.f * 4.2 * k, c.y, 0.8, 2.25, 70);
    HT0.t_raitou(c, t, C);
    if (t === r3) { c.a.T = Math.max(c.a.T, r3 + 40); hstop(7); shk(14); const p = muzP(c), y0 = c.y - p[2] * k, es = G.E.filter(e => e.st !== 'dead' && (e.x - c.x) * c.f > 0 && Math.abs(e.x - c.x) < 8.5 * k && Math.abs(e.y - c.y) < 1.2 * k);
      KF().use('moon', () => { for (let i = 0; i < 3; i++) KF().bolt(p[0], y0 + (i - 1) * 0.1 * k, p[0] + c.f * 11 * k, y0 + (i - 1) * 0.16 * k, 16, 7, 3); KF().add(14, 'o', (ctx, u) => { const kk = K(c.y), a = 1 - u / 14, w = (0.26 - u * 0.012) * kk, Cm = KF().PAL.moon, x1 = p[0] + c.f * 11 * kk; ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(0, y0 - w, 0, y0 + w); g.addColorStop(0, rgba(Cm.mid, 0)); g.addColorStop(0.5, rgba('255,255,255', 0.95 * a)); g.addColorStop(1, rgba(Cm.mid, 0)); ctx.fillStyle = g; ctx.fillRect(Math.min(p[0], x1), y0 - w, Math.abs(x1 - p[0]), w * 2); }); });   /* 雷光束 */
      es.slice(0, 6).forEach((e, i) => c.later(16 + i * 3, () => { if (e.st === 'dead') return; const ke = K(e.y); KF().use('moon', () => { KF().bolt(e.x + rnd(-0.5, 0.5) * ke, e.y - 6.5 * ke, e.x, e.y - 0.3 * ke, 14, 5, 2); KF().light(e.x, e.y, 1.2, 14, 0.7, 0.6); KF().puff(e.x, e.y, 0.9); }); shk(6); })); } };   /* 落雷（演出） */
  /* 火車：三顆點燃的火藥桶滾成火輪，沿路留下火路，撞進妖怪群連環爆（鏡頭先對準滾動的方向） */
  HT.t_horoku.f = function (c, t, C) { const [r1, r2, r3] = C.rel, k = c.hh;
    if (cinit(c, c.a.T + 110, 0.9)) shot(c, c.x + c.f * 1.6 * k, c.y, 0.7, 1.35, r3);
    HT0.t_horoku(c, t, C);
    if (t === r3) { c.a.T = Math.max(c.a.T, r3 + 60); shot(c, c.x + c.f * 2.8 * k, c.y, 0.9, 2.1, 90); shk(6);
      c.a.mvx.p = [c.x + c.f * 4.2 * k, c.y]; [-0.38, 0, 0.38].forEach((a, i) => { const x0 = c.x + c.f * 0.5 * k, y0 = c.y, f = c.f; for (let j = 1; j <= 9; j += 2) c.later(i * 3 + j * 3, () => { const d = 4.5 * k * j / 9.4, x = x0 + f * Math.cos(a) * d, y = y0 + Math.sin(a) * d * 0.5; fireField(x, y, 0.34, 110 - j * 3); E(() => KF().add(10, 'o', (ctx, u) => { const kk = K(y); tongue(ctx, x, y - 0.1 * kk, 0.7 * kk, 0.2 * kk, j * 1.3 + i, 1 - u / 10); })); });   /* 火輪與火路 */
        c.later(i * 3 + 28, () => { hstop(i === 2 ? 8 : 4); shk(i === 2 ? 15 : 10); if (i === 2) { const p = c.a.mvx.p; E(() => KF().light(p[0], p[1], 3.2, 26, 0.9, 0.6)); } }); }); } };
  /* ==================== r3.534：秘傳改無屬性（火龍放射→破陣連轟、雷神筒→貫天筒；國崩去掉火柱；槍口／子彈與主角普攻同一套） ==================== */
  { const SF = () => G.SLASHFX && G.SLASHFX.ready() ? G.SLASHFX : null;
    const gun = (c, si, o) => { const sf = SF(), p = muzP(c), k = K(c.y); if (!sf) return bullet(c, o); sf.gFire(p[0], c.y - p[2] * k, c.f, si); return sf.gShot(p[0], c.y, p[2] * k, c.f, si, { spd: o.spd || 0.9, range: o.range || 9, pierce: o.pierce || 1, onHit: e => { G.damageOni(e, (o.m || 0.5) * c.mul, si === 2, false); if (o.kb) e.kb = c.f * o.kb * c.hh / 6 / (e.ratio || 1); mk(c); } }); };
    const hitNE = (e, sc) => { const G2 = G.NDFX, k = K(e.y); if (G2) { G2.split(e.x, e.y, k, sc); G2.chips(e.x, e.y, k, sc * 0.8); G2.dust(e.x, e.y, k, sc); } };
    HT.t_karyu.n = '破陣連轟';
    HT.t_karyu.f = function (c, t, C) { const [r1, r2, r3] = C.rel, k = c.hh, m = c.a.mvx;
      if (cinit(c, c.a.T + 90, 0.9)) shot(c, c.x + c.f * 1.6 * k, c.y, 0.7, 1.3, r3);
      if (t === r1) pierceShot(c, { m: 0.5 }); if (t === r2) pellets(c, 9, 1.4, { m: 0.3, range: 3.2 });
      if (t === r3) { c.a.T = Math.max(c.a.T, r3 + 66); shot(c, c.x + c.f * 2.6 * k, c.y, 0.9, 1.7, 70); hstop(3); shk(6); m.kq = new Set(); }
      if (t >= r3 && t < r3 + 60 && (t - r3) % 3 === 0) { const i = (t - r3) / 3; gun(c, i % 5 === 4 ? 2 : 1, { m: 0.36, spd: 1.0, range: 6, kb: 0.15 }); c.move(-0.015, 0); if (i % 2 === 0) shk(3);   /* 連轟：每 3 格一發，每 5 發一記重彈 */
        if (i % 4 === 0) hitT(c, { shape: 'sector', r: 4.2, arc: 0.85, m: 0.25, lv: 'light', kind: 'shot', kb: 0.15 }).forEach(e => { if (!m.kq.has(e) && m.kq.size < 6) { m.kq.add(e); hitNE(e, 0.7); } }); }
      if (t === r3 + 60) { gun(c, 2, { m: 1.2, spd: 1.1, range: 9, pierce: 9, kb: 1.2 }); const sf = SF(), p = muzP(c); if (sf) sf.stab('ng_C1', p[0], c.y - p[2] * K(c.y), c.f, 6 * K(c.y), 0, { big: 1.4, life: 420 }); shk(10); hstop(5); } };
    HT.t_raitou.n = '貫天筒';
    HT.t_raitou.f = function (c, t, C) { const [r1, r2, r3] = C.rel, k = c.hh;
      if (cinit(c, c.a.T + 60, 0.92)) shot(c, c.x + c.f * 0.5 * k, c.y, 0.7, 1.12, r3 - 4);
      if (t > r1 && t < r3 && t % 6 === 0) { const sf = SF(), p = muzP(c); if (sf) sf.RS('tp_A1', p[0] - c.f * 40 * sf.uAt(c.y), c.y - p[2] * K(c.y), { f: c.f, life: 120, s: 0.22, col: '#fff0c8', a: 0.9 }); if (t % 12 === 0) shk(2); }   /* 火門蓄壓 */
      if (t === r3 - 4) shot(c, c.x + c.f * 4.2 * k, c.y, 0.8, 2.0, 60);
      if (t === r3) { c.a.T = Math.max(c.a.T, r3 + 40); hstop(7); shk(14); const sf = SF(), p = muzP(c), y0 = c.y - p[2] * K(c.y);
        if (sf) { sf.gFire(p[0], y0, c.f, 2); sf.stab('ng_C1', p[0], y0, c.f, 9 * K(c.y), 0, { big: 2.2, life: 520 }); }   /* 一道貫穿整個畫面的巨彈氣 */
        const hs = hitT(c, { shape: 'line', len: 8, w: 0.55, m: 2.0, lv: 'hiden', kind: 'shot' });
        hs.slice(0, 6).forEach((e, i) => c.later(6 + i * 3, () => { if (e.st === 'dead') return; hitNE(e, 1.1); shk(5);   /* 中彈者腳下炸裂，再震出餘波打附近敵人 */
          G.E.filter(q => q !== e && q.st !== 'dead' && q.hp > 0 && Math.hypot(q.x - e.x, (q.y - e.y) * 1.6) < 2.2 * c.hh).slice(0, 3).forEach(q => { G.damageOni(q, 0.8 * c.mul, false, false); VX.impact(q, 'mid', 'shot'); mk(c); }); })); } };
    const mu0 = mushroom; mushroom = function (x, y, R, life) { return mu0(x, y, R, life, 1); };   /* 國崩：蕈狀煙只留煙，不再有火柱 */
  }
  /* ==================== 身法：子彈命中小爆、散彈多 2 顆 ==================== */
  /* r3.193.0：身法逐招區分（判定、傷害不動，只加表現）＋偏強的招式收招多幾格 */
  const SLOW = { retreat_shot: 3, point_shot: 3, aim_shift: 3, pressure_shot: 4, close_scatter: 4, denial_fire: 6, steady_rifle: 6, rifle_retreat: 6 };
  const muzP = c => { const mz = W.muzzle && W.muzzle(); return mz ? [mz[0], c.y, (c.y - mz[1]) / c.hh] : [c.x + c.f * 0.9 * c.hh, c.y, 0.6]; };
  function reticle(e) { E(() => KF().add(14, 'o', (ctx, u) => { if (e.st === 'dead') return; const k = K(e.y), q = u / 14, r = k * (0.5 - 0.3 * eo3(q)), a = 1 - q * q, x = e.x, y = e.y - (e.ratio || 1) * 0.55 * k; ctx.lineCap = 'round';
      for (const [w, col, al] of [[0.04, FD, 0.45], [0.02, FW, 1]]) { ctx.strokeStyle = rgba(col, al * a); ctx.lineWidth = Math.max(1, w * k); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); for (let i = 0; i < 4; i++) { const an = i * Math.PI / 2 + q * 0.8; ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * r * 0.6, y + Math.sin(an) * r * 0.6); ctx.lineTo(x + Math.cos(an) * r * 1.5, y + Math.sin(an) * r * 1.5); ctx.stroke(); } } })); }
  let denT = -1;
  function mvWrap(base, id) { const f = function (c, t) { const sh = c.shoot, ht = c.hit, gl = VX.glow, ld0 = H.loaded || 0; let shots = 0;
      if (t === 1 && SLOW[id] && !c.a.mvx.slw) { c.a.mvx.slw = 1; c.a.T += SLOW[id]; if (c.a.c && c.a.c.cx) c.a.c.cx = c.a.c.cx.map(v => v + SLOW[id]); }
      if (id === 'focused_shot' && t === 2) { const p = muzP(c); E(() => KF().charge(p[0], p[1], p[2], 12, 14)); }   /* 凝射：光點收進槍口 */
      if (id === 'ramrod_load' && t === 3) { const p = muzP(c); smoke(p[0], c.y, 2, 0.14, 0.4); E(() => KF().embers(p[0], c.y, p[2], 3, { sp: 0.4, life: 22 })); }   /* 裝填：倒火藥的煙與火星 */
      if (id === 'shoulder_guard') { VX.glow = () => ({}); if (t === 1) { const k = c.hh, x = c.x + c.f * 0.45 * k; E(() => { KF().add(12, 'o', (ctx, u) => { const kk = K(H.y), a = 1 - u / 12; ctx.translate(H.x + c.f * 0.42 * kk, H.y - 0.62 * kk); ctx.rotate(-0.5 * c.f); ctx.lineCap = 'round'; for (const [w, col, al] of [[0.07, '40,44,56', 0.5], [0.04, '200,210,226', 0.95], [0.014, FW, 1]]) { ctx.strokeStyle = rgba(col, al * a); ctx.lineWidth = Math.max(1, w * kk); ctx.beginPath(); ctx.moveTo(-0.42 * kk, 0); ctx.lineTo(0.42 * kk, 0); ctx.stroke(); } }); KF().glint(x, c.y, 0.62, 0.3, 10); }); } }   /* 肩架護膛：槍身橫擋的鋼光（取代白光球） */
      c.shoot = function (k, o) { o = Object.assign({}, o); shots++;
        if (k === 'bullet' && o.m) { const h0 = o.onHit, sk = new Set(), heavy = id === 'focused_shot' || id === 'steady_rifle'; if (heavy) o.big = 1;
          o.onHit = e => { const r = h0 ? h0(e) : undefined; if (!sk.has(e)) { sk.add(e); boom(c, e.x, e.y, 0.8, 0.35, 'mid', heavy ? { kb: 0.3 } : { kb: 0.3, spark: 1, z: (e.ratio || 1) * 0.5, f: c.f });   /* 凝射、穩膛＝炸裂彈；其餘子彈只有火花 */
              if (id === 'aim_shift') reticle(e); if (id === 'pressure_shot') E(() => KF().puff(e.x + rnd(-0.3, 0.3) * c.hh, e.y, 0.5, 18)); } return r; }; }
        if (k === 'pellet' && shots === 1) { const kk = c.hh; E(() => { for (let i = 0; i < 3; i++) KF().puff(c.x + c.f * (1.2 + i * 0.7) * kk, c.y + rnd(-0.3, 0.3) * kk, 0.5 + i * 0.15, 20); }); }   /* 散彈：前方一片揚塵 */
        if (k === 'pellet' && !o.__x && Math.abs(o.ang || 0) > 0.3) { const sg = Math.sign(o.ang); sh.call(c, k, Object.assign({}, o, { ang: o.ang + sg * 0.17, __x: 1 })); }
        return sh.call(c, k, o); };
      if (id === 'denial_fire') c.hit = function (o) { if (denT < G.t) { denT = G.t + 14; fireLine(c.x + c.f * 0.5 * c.hh, c.y, c.f, 3, 110); } return ht.call(c, o); };   /* 火花斷進：身前一條火藥線燒過去 */
      try { return base.apply(this, arguments); } finally { c.shoot = sh; c.hit = ht; VX.glow = gl;
        if (id === 'ramrod_load' && (H.loaded || 0) > ld0) { const p = muzP(c); hitSpark(p[0] - c.f * 0.25 * c.hh, c.y, p[2], c.f, 0.9); E(() => { KF().glint(p[0] - c.f * 0.3 * c.hh, c.y, p[2], 0.6, 14); KF().light(c.x, c.y, 1.2, 14, 0.5, 0.6); }); } } };   /* 裝好：槍身迸出火花、一閃 */
    f.__tp = 1; return f; }
  /* ---------- 名稱 ---------- */
  const SKN = G.DATA['117_teppo'].SKN;
  let named = 0;
  function rename() { const L = W.LIST && W.LIST.find(w => w.id === 'teppo'); if (!L) return; for (const s of L.sk) { const v = SKN[s.id]; if (v) { s.n = v[0]; s.d = v[1]; s.d3 = v[2]; s.d5 = v[3]; } } named = 1; }
  /* ---------- 掛上（92 會重建定義：每格對照，必要時補回） ---------- */
  const WRH = {};
  function patch() { const D = MV2.D.teppo, U = MV2.U.teppo, HD = MV2.HD && MV2.HD.teppo; if (!U) return;
    for (const k in DU) { const d = U[k], s = DU[k]; if (!d || (G.TPRW && G.TPRW.has(k))) continue; if (s.run && d.run !== s.run) d.run = s.run; if (s.counter && d.counter !== s.counter) d.counter = s.counter; if (d.n !== s.n) d.n = s.n; }
    if (D) for (const k in D) { const d = D[k]; if (d && d.run && !d.run.__tp) d.run = mvWrap(d.run, k); if (d && d.counter && !d.counter.__tp) d.counter = mvWrap(d.counter, k + '#c'); }
    if (HD) for (const h of HD) { const s = HT[h.id]; if (!s) continue; if (h.n !== s.n) h.n = s.n; if (h.run === WRH[h.id]) continue; const base = h.run;
      WRH[h.id] = h.run = function (c, t) { if (t === 1) { base.call(this, c, 1); return; } const C = c.a._comp; if (C && C.rel) s.f(c, t, C); else base.call(this, c, t); }; }
    if (!named) rename(); }
  const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0.apply(this, arguments); if (H.act && H.act.mvx && isT()) skT = G.t; if (isT() && !pre) { pre = 1; ['b_oni', 'b_osakabe', 'b_shuten'].forEach(pk); VX.x2 && VX.x2('x2_war'); } try { patch(); } catch (x) { console.warn('kf teppo', x); } };
  /* 命中：鐵砲改火藥色小火光＋火星（取代舊的星形命中圖） */
  const HT2 = { light: [1, 0], mid: [2, 1], heavy: [4, 3], hiden: [6, 5] };
  const im0 = VX.impact; VX.impact = function (e, lv, kind) { const A = H.act; if (A && A.mvx) skT = G.t; if (!isT() || !e || (!(A && A.mvx) && G.t - skT > 240) || (kind !== 'blunt' && kind !== 'shot' && kind !== 'pierce' && kind !== 'cut')) return im0.apply(this, arguments);
    const F = HT2[lv] || HT2.mid, k = K(e.y), z = (e.ratio || 1) * 0.5; G.hitstop = Math.max(G.hitstop || 0, F[0]); SC.shake = Math.max(SC.shake || 0, F[1]); e.flash = (e._vxf && G.playT - e._vxf < 8) ? 1 : 2; e._vxf = G.playT;
    if (kind === 'shot' || kind === 'pierce') hitSpark(e.x + H.face * 0.1 * k, e.y, z, H.face, lv === 'heavy' || lv === 'hiden' ? 1.5 : lv === 'light' ? 0.7 : 1); else E(() => KF().embers(e.x, e.y, z, lv === 'light' ? 1 : 3, { sp: 0.8, life: 20 })); };
  G.KF && (G.KF.boom = boom, G.KF.clip = clip);
  /* 燃燒狀態：拿掉身上火苗與橘色橢圓，只留少量上飄火星（88_rune 與茨木灼燒共用 G.FLAMES） */
  G.FLAMES = (e) => { const ph = e._fsd || (e._fsd = Math.random() * 12 | 0); if ((G.t + ph) % 8 === 0) E(() => { const ox = rnd(-0.28, 0.28) * (e.ratio || 1), hh = rnd(0.22, 0.36); KF().add(14, 'o', (ctx, u) => { const k = K(e.y); tongue(ctx, e.x + ox * k, e.y + 0.02 * k, hh * k, hh * k * 0.3, ph + ox * 9, Math.min(1, u / 3) * Math.min(1, (14 - u) / 5)); }); });   /* r3.192.0：腳邊小火苗 */
    if ((G.t + (e._fsd || (e._fsd = Math.random() * 12 | 0))) % 12 === 0) E(() => KF().embers(e.x, e.y, (e.ratio || 1) * 0.45, 1, { sp: 0.35, life: 24, rx: 0.15 * (e.ratio || 1) })); };
  /* r3.197.0：拿鐵砲時先備好火龍的手繪素材（已載入不重讀） */
  setInterval(() => { try { if (G.mode === 'play' && G.AFX && G.WPN && G.WPN.curId && G.WPN.curId() === 'teppo') G.AFX.pre(['b_ezo']); } catch (x) {} }, 2000);
})();
}));

/* ■ 320_teppo
 * 用途    : 鐵炮的技（召喚鐵炮隊、常駐大筒）、12 招、四特技移除、招式說明。
 * 負責範圍: 鐵炮 skill_rensha／skill_sogeki、MV2.D.teppo 12 招的 run、特技 guardshot／precision／reloadshot／scatterback 移除。
 *           （尚在 117_teppo：特效元件、焙烙火矢／霰彈、秘傳、命中與射擊表現；尚在共用檔：78 招式資料、81 秘傳資料、82 百連發、83 技資料）
 * 結構    : 第 1 段＝原 311（召喚物），第 2 段＝原 312（招式）；兩段各自包 try，一段出錯不影響另一段（與原本兩支檔分開載入時相同）。
 * 依賴    : 304_slashfx（gFire／gShot／rShot）、306（G.NDFX）、109（G.KT）、117_teppo（G.TPFX、G.TPRW 略過）、49_party、03_actors
 * 原檔    : js/_off/311_teppo_rework.js、js/_off/312_teppo_moves.js（停用保留，可還原）
 */
G.MOD(2910, '320_teppo', (function () {
  'use strict';
/* ===== 第 1 段：原 311_teppo_rework.js ===== */
try {
(function () {
  const H = G.H, SC = G.SC, A = G.ANIM, HH = G.FN.hh, S = G.FN.depth, TK = 1000 / 60;
  const rnd = G.FN.rnd;
  G.TPRW = new Set(['skill_rensha', 'skill_sogeki']);
  const SKT = {
    skill_rensha: ['召喚鐵炮隊', '召喚一名鐵砲足輕（主角 20% 能力）30 秒，原地上下移動對準敵人射擊，會被敵人攻擊', '足輕能力 50%', '足輕可自由移動追擊敵人', '足輕多 2 名', '足輕能力 80%'],
    skill_sogeki: ['大筒', '身後召喚大砲停留 10 秒（血量 300，會被敵人攻擊），期間持續朝敵人開砲', '開砲間隔縮短', '每第 4 發巨爆', '大砲血量 +50%', '每次開砲兩發'] };
  const UN = [];   // 場上的足輕＋大砲
  const Q = []; let fr = 0; const later = (n, f) => Q.push([fr + Math.max(1, n | 0), f]);
  const foes = () => G.E.filter(e => e && e.st !== 'dead' && e.hp > 0 && !e.ally && (e.delay || 0) <= 0 && e.alpha !== 0);   /* r3.541：訓練場叫出來的怪（e.train）也要打 */
  const nearFoe = (x, y, R) => { let b = null, bd = R; for (const e of foes()) { const d = Math.hypot(e.x - x, (e.y - y) * 1.4); if (d < bd) { bd = d; b = e; } } return b; };
  const isT = () => G.WPN.curId && G.WPN.curId() === 'teppo';
  const SF = () => G.SLASHFX && G.SLASHFX.ready && G.SLASHFX.ready() ? G.SLASHFX : null;
  const LV = c => (c.a.mvx && c.a.mvx.lv) || 1, RL = c => Math.max(6, Math.round(c.a.T * 0.35));
  function kill(u, quiet) { const i = UN.indexOf(u); if (i < 0) return; UN.splice(i, 1); G.NPC = G.NPC.filter(n => n !== u);
    if (!quiet) { const k = HH() * S(u.y); if (u.cannon && G.TPFX) G.TPFX.boom(u.x, u.y, 1.2, 'heavy'); else if (G.VX.smoke) G.VX.smoke({ x: u.x, y: u.y, z: 0.4 * k, n: 4, r: 0.3, life: 50, a: 0.5, col: '120,112,104' }); } }
  const clear = kind => { for (const u of UN.slice()) if (u[kind]) kill(u, 1); };
  /* ---------- 鐵砲足輕 ---------- */
  /* r3.539：鐵砲隊改用合戰鐵砲足輕（ashigun）的圖；只打同一橫線（子彈判定寬度內）的敵人，會先上下移動對齊 */
  const GUN = 'ashigun', GU = () => G.enemyUnit && G.enemyUnit(GUN), uRec = n => { const un = GU(); return un && un.act && un.act[n]; };
  const durT = r => r ? Math.max(8, Math.round(A.dur(r) / TK)) : 30;
  const laneOf = (u, e) => 15 * S(u.y) * Math.max(0.8, e.ratio || 1);   /* 比子彈判定（22×景深×體型）略窄，確保打得到 */
  function spawnGunner(c, lv) { clear('gunner'); if (!GU() && G.ASSET && G.ASSET.enemies) G.ASSET.enemies([GUN]);
    const pct = lv >= 10 ? 0.8 : lv >= 3 ? 0.5 : 0.2, n = lv >= 7 ? 3 : 1, k = HH() * S(H.y), hp = Math.max(10, Math.round((H.hpMax || 100) * pct));
    const pts = n === 1 ? [[0.6, -0.8]] : [[0.6, -0.9], [1.2, 0.9], [-0.7, -0.4]];
    for (const [dx, dy] of pts) { const x0 = H.x + H.face * dx * k, y0 = H.y + dy * k * 0.9, q = (SC.snap && SC.snap(x0, y0, 'walk', 80)) || [H.x, H.y];
      const u = { gunner: 1, tpUnit: 1, st: 'decoy', name: '', x: q[0], y: q[1], face: H.face, t: 0, life: 1800, hp, hpMax: hp, pct, move: lv >= 5, cst: 'idle', ms: 0, act: null, at: 0, wait: 20 + UN.length * 9, tg: null, hurtT: 0, stk: 0, ph: Math.random() * 1000 };
      UN.push(u); G.NPC.push(u); if (G.VX.smoke) G.VX.smoke({ x: u.x, y: u.y, z: 0.3 * k, n: 5, r: 0.3, life: 40, a: 0.55, col: '150,142,135' }); } }
  function gunFire(u) { const t = u.tg, k = HH() * S(u.y); if (!t) return; const sf = SF(), mx = u.x + u.face * k * 0.55, z = k * 0.52;
    const dmg = e => { G.damageOni(e, u.pct, false, false, { rune: 1, clone: 1 }); };
    if (sf) { sf.gFire(mx, u.y - z, u.face, 0); sf.gShot(mx, u.y, z, u.face, 0, { spd: 0.85, range: 9, onHit: dmg }); }
    else G.VX.shot({ k: 'bullet', x: mx, y: u.y, z, vx: u.face * k * 0.75, vy: 0, range: k * 9, pierce: 1, col: '255,230,190', onHit: dmg });
    if (G.SFX) G.SFX.play('gun', { x: mx, g: 0.5, gap: 0.05 }); }
  function walk(u, tx, ty, sp0) { const dx = tx - u.x, dy = ty - u.y, d = Math.hypot(dx, dy); if (d < 2) { u.cst = 'idle'; return; }
    const sp = Math.min(d, (sp0 || 3.2) * S(u.y)), nx = u.x + dx / d * sp, ny = u.y + dy / d * sp, x0 = u.x, y0 = u.y; if (SC.walkable(nx, ny)) { u.x = nx; u.y = ny; } else if (SC.walkable(u.x, ny)) u.y = ny; else if (SC.walkable(nx, u.y)) u.x = nx;
    if (Math.abs(dx) > 3) u.face = Math.sign(dx); u.cst = 'walk';
    if (Math.hypot(u.x - x0, u.y - y0) < sp * 0.3) { if (++u.stk > 24) { u.stk = 0; u.bad = u.tg; u.badT = u.t + 120; u.tg = null; u.cst = 'idle'; u.wait = 20; } } else u.stk = 0; }   /* 被擋 0.4 秒就換目標 */
  function stepGunner(u) { const k = HH() * S(u.y); u.ms += TK;
    if (u.act) { u.at++; if (!u.hit && u.at >= Math.round(u.act.T * 0.45)) { u.hit = 1; gunFire(u); } if (u.at >= u.act.T) { u.act = null; u.wait = 18; u.cst = 'idle'; } return; }
    if (u.wait > 0) u.wait--;
    if (!u.tg || u.tg.st === 'dead' || u.tg.hp <= 0 || u.t % 20 === 0) { let b = null, bd = k * (u.move ? 10 : 8); for (const e of foes()) { if (e === u.bad && u.t < u.badT) continue; const d = Math.abs(e.x - u.x) + Math.abs(e.y - u.y) * (u.move ? 1.5 : 4); if (d < bd) { bd = d; b = e; } } u.tg = b; }
    const e = u.tg; if (!e) { u.cst = 'idle'; if (u.move) { const hx = H.x - H.face * k * 0.8, hy = H.y + k * 0.3; if (Math.hypot(hx - u.x, hy - u.y) > k * 1.2) walk(u, hx, hy, 2.6); } return; }
    const dx = e.x - u.x, ady = Math.abs(e.y - u.y), inLane = ady < laneOf(u, e);
    if (!inLane) { walk(u, u.move && Math.abs(dx) > k * 5 ? e.x - Math.sign(dx || 1) * k * 3.5 : u.x, e.y, u.move ? 3.2 : 2.4); if (u.cst === 'idle') u.face = Math.sign(dx) || u.face; return; }   /* 先對齊橫線（Lv1 只上下移、不前進） */
    if (u.move && Math.abs(dx) > k * 6) { walk(u, e.x - Math.sign(dx) * k * 3.5, e.y, 3.2); return; }
    u.face = Math.sign(dx) || u.face; u.cst = 'idle';
    if (u.wait <= 0) { const r = uRec('attack'); u.act = { name: 'attack', r, T: durT(r) }; u.at = 0; u.hit = 0; } }
  /* ---------- 常駐大砲 ---------- */
  const CNK = [0.82, 0.72, 0.63, 0.57, 0.51, 0.52, 0.52, 0.45, 0.38, 0.3];   /* r3.832.0：逐級校正（10 秒總傷害 8 → 30 倍；原本 10 級 100 倍） */
  function spawnCannon(c, lv) { clear('cannon'); const k = HH() * S(H.y), x0 = H.x - H.face * 0.9 * k, y0 = H.y + 0.15 * k, q = (SC.snap && SC.snap(x0, y0, 'walk', 80)) || [H.x, H.y], hp = lv >= 7 ? 450 : 300;
    const u = { cannon: 1, tpUnit: 1, st: 'decoy', name: '', x: q[0], y: q[1], face: H.face, t: 0, life: 600, hp, hpMax: hp, lv, gap: lv >= 3 ? 40 : 55, cd: 14, n: 0, rec: 0, mul: (c.mul || 1) * CNK[Math.max(0, Math.min(9, lv - 1))], hurtT: 0 };
    UN.push(u); G.NPC.push(u); if (G.VX.s2) G.VX.s2('fx_smoke', { x: u.x, y: u.y, z: 0.1 * k, k: 0.9, life: 40, a: 0.7 }); }
  function cannonFire(u) { const k = HH() * S(u.y), e = nearFoe(u.x, u.y, k * 11); if (!e) return false; u.face = Math.sign(e.x - u.x) || u.face; u.n++;
    const big = u.lv >= 5 && u.n % 4 === 0, shots = u.lv >= 10 ? 2 : 1, mx = u.x + u.face * 0.66 * k, my = u.y - 0.4 * k; u.rec = 0.16;
    const sf = SF(); if (sf) sf.gFire(mx, my, u.face, 2); if (G.SFX) G.SFX.play('cannon', { x: mx, g: 1, gap: 0.05 }); SC.shake = Math.max(SC.shake || 0, 4);
    if (G.VX.s2) G.VX.s2('fx_smoke', { x: mx + u.face * 0.3 * k, y: u.y, z: 0.35 * k, k: 0.8, life: 44, a: 0.8 });
    for (let i = 0; i < shots; i++) { const tx = e.x + (i ? rnd(-0.6, 0.6) * k : 0), ty = e.y + (i ? rnd(-0.3, 0.3) * k : 0), R = big ? 2.2 : 1.3, m = big ? 2.6 : 0.9, T = 12 + Math.round(Math.abs(tx - mx) / k) + i * 4;
      const land = () => { if (G.TPFX) G.TPFX.boom(tx, ty, R, big ? 'hiden' : 'heavy'); for (const q of foes()) if (Math.hypot(q.x - tx, (q.y - ty) * 1.6) < R * HH() * S(ty)) { G.damageOni(q, m * u.mul, true, false, { rune: 1 }); q.kb = Math.sign(q.x - tx || 1) * 1.2 * HH() * S(q.y) / 6 / (q.ratio || 1); } };
      if (G.TPFX) G.TPFX.shell(mx, my, tx, ty, T, land); else later(T, land); }
    return true; }
  function stepCannon(u) { u.rec *= 0.82; if (--u.cd <= 0) u.cd = cannonFire(u) ? u.gap : 10; }
  /* ---------- 技：每格把 run 換成新的 ---------- */
  const RUN = {
    skill_rensha: { n: SKT.skill_rensha[0], run(c, t) { if (t === RL(c)) { c.muzzle && c.muzzle(true, 0); spawnGunner(c, LV(c)); } } },
    skill_sogeki: { n: SKT.skill_sogeki[0], run(c, t) { if (t === 4) spawnCannon(c, LV(c)); } } };
  function apply() { const U = G.MV2 && G.MV2.U && G.MV2.U.teppo; if (U) for (const k in RUN) { const d = U[k]; if (d && d.run !== RUN[k].run) { d.run = RUN[k].run; d.n = RUN[k].n; } } }
  let nt = 0;
  function texts() { const W = G.WPN, L = W.LIST && W.LIST.find(w => w.id === 'teppo'), B = W.cur && W.cur(); for (const o of [L, B]) if (o && o.sk) for (const s of o.sk) { const v = SKT[s.id]; if (!v) continue; if (s.n !== v[0]) s.n = v[0]; if (s.d !== v[1]) { s.d = v[1]; s.d3 = v[2]; s.d5 = v[3]; s.d7 = v[4]; s.d10 = v[5]; } } }
  (function hs() { if (!G.heroStep || !G.WPN || !G.WPN.LIST) return G.WAIT(hs, 60); const hs0 = G.heroStep; G.heroStep = function () { const r = hs0.apply(this, arguments);
      try { fr++; for (let i = Q.length - 1; i >= 0; i--) if (Q[i][0] <= fr) { const f = Q[i][1]; Q.splice(i, 1); try { f(); } catch (x) { } }
        if (isT()) apply(); if (G.t > nt) { nt = G.t + 30; texts(); }
        if (UN.length && !isT()) for (const u of UN.slice()) kill(u, 1);
        for (const u of UN.slice()) { u.t++; if (u.hurtT > 0) u.hurtT--; if (u.t >= u.life || u.hp <= 0) { kill(u); continue; } if (u.gunner) stepGunner(u); else stepCannon(u); } } catch (x) { console.warn('tp rework', x); }
      return r; }; })();
  if (G.TPFX) G.TPFX.later = later; else (function tl() { if (!G.TPFX) return G.WAIT(tl, 60); G.TPFX.later = later; })();
  /* ---------- 敵人會打召喚物 ---------- */
  (function py() { const PY = G.PARTY; if (!PY || !PY.targetOf || !PY.hurt) return G.WAIT(py, 80);
    const dc0 = G.DECOY; G.DECOY = () => (dc0 && dc0()) || UN[0] || null;
    const tg0 = PY.targetOf.bind(PY); PY.targetOf = e => { let b = null, bd = 1e9; for (const u of UN) { const d = Math.hypot(e.x - u.x, e.y - u.y); if (d < (u.cannon ? 450 : 300) && d < bd) { bd = d; b = u; } } return b || tg0(e); };
    const hu0 = PY.hurt.bind(PY); PY.hurt = function (P, dmg, ...r) { if (P && P.tpUnit) { if (UN.indexOf(P) >= 0) { P.hp -= Math.max(1, +dmg || 1); P.hurtT = 8; } return true; } return hu0(P, dmg, ...r); }; })();
  /* ---------- 畫 ---------- */
  let drawing = 0;
  function bar(ctx, u, k) { if (u.hp >= u.hpMax) return; const w = k * 0.5, x = u.x - w / 2, y = u.y - k * (u.cannon ? 0.75 : 1.12); ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(x - 1, y - 1, w + 2, 5); ctx.fillStyle = '#e0c060'; ctx.fillRect(x, y, w * Math.max(0, u.hp / u.hpMax), 3); }
  (function hd() { if (!G.drawNpc || !G.drawHero) return G.WAIT(hd, 60); const dn0 = G.drawNpc;
    G.drawNpc = function (n) { if (!n || !n.tpUnit) return dn0.apply(this, arguments); if (drawing) return; const u = n, ctx = G.ctx, s = S(u.y), k = HH() * s, fa = Math.min(1, u.t / 8) * Math.min(1, (u.life - u.t) / 20);
      if (G.shE) G.shE(ctx, u.x, u.y, k * (u.cannon ? 0.42 : 0.22), k * 0.07, null, .22);
      if (u.cannon) { ctx.save(); if (u.hurtT > 0) ctx.filter = 'brightness(1.6)'; if (!G.VX.draw2 || !G.VX.draw2(ctx, 'war_cannon', 0, u.x - u.face * u.rec * k, u.y, 1.05, { a: fa, flip: u.face < 0 })) { if (G.TPFX) G.TPFX.drawCannon(ctx, u.x, u.y, k, u.face, u.rec, fa, 1); } ctx.restore(); bar(ctx, u, k); return; }
      const un = GU(); if (!un) { if (G.ASSET && G.ASSET.enemies && !u._ld) { u._ld = 1; G.ASSET.enemies([GUN]); } return; }
      const base = HH() * s / (un.vm || un.refE || 140); let rec = null, fr = null;
      if (u.act && u.act.r) { rec = u.act.r; fr = A.frameAt(rec, u.at * TK, u.act.T * TK); }
      else if (u.cst === 'walk' && un.act.walk) { rec = un.act.walk; fr = A.frameAt(rec, G.t * TK + u.ph); }
      else if (u.wait > 0 && un.act.reload) { rec = un.act.reload; fr = A.frameAt(rec, (18 - u.wait) * TK, 18 * TK); }
      else { rec = un.act.idle || un.act.walk; fr = rec && (un.act.idle ? A.frameAt(rec, G.t * TK + u.ph) : rec.f[0]); }
      if (!rec || !fr) return; ctx.save(); if (u.hurtT > 0) ctx.filter = 'brightness(1.7)'; A.draw(un, fr, u.x, u.y, base * (rec.k || 1), u.face < 0, fa); ctx.restore();
      bar(ctx, u, k); }; })();
  (function en() { if (!G.STORY || !G.STORY.onEnter) return G.WAIT(en, 60); const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { for (const u of UN.slice()) kill(u, 1); Q.length = 0; return en0(id); }; })();
})();
} catch (e) { console.error('320_teppo 第1段（原311）', e); }
/* ===== 第 2 段：原 312_teppo_moves.js ===== */
try {
(function () {
  const DROP = new Set(['special_guardshot', 'special_precision', 'special_reloadshot', 'special_scatterback']);
  const MVD = G.DATA['320_teppo'].MVD;
  function boot() { const W = G.WPN, MV2 = G.MV2, KT = G.KT, SF = G.SLASHFX, NF = G.NDFX;
    if (!W || !W.BY || !W.BY.teppo || !W.LIST || !W.slots || !MV2 || !MV2.D || !MV2.D.teppo || !KT || !KT.ST || !SF || !SF.rShot || !SF.gFire || !NF || !NF.fly || !W.unit || !G.BUFF) return G.WAIT(boot, 80);
    const H = G.H, SC = G.SC, IN = G.IN, HH = G.FN.hh, S = G.FN.depth, K = G.FN.hhAt, lv = () => (W.mvLv ? W.mvLv() : 1);
    const rnd = G.FN.rnd;
    const stop = G.FN.hitstop, shake = G.FN.shake;
    const tag = (txt, col) => G.NUMS.push({ x: H.x, y: H.y - HH() * S(H.y) - 10, v: txt, t: 0, col: col || '#ffe9b8' });
    const unitAct = n => { const u = W.unit(); const r = u && u.act && u.act[n]; if (r && !r._p && W.patchAct) W.patchAct(n, r); return r; };
    const markE = (e, v, T) => { e.db = e.db || {}; e.db.mark = Math.max(e.db.mark || 0, v); e.db.markT = T; KT.tag && KT.tag(e, '標記', '#ff8a7a'); SF.fxSpr && SF.fxSpr('tp_D1', e.x, e.y - 0.6 * K(e.y), { life: 420, s: 0.25, mode: 'lighter', a: 0.9, ink: 0.3 }); };
    const slow = e => { e.db = e.db || {}; e.db.slow = 40; e.slowT = 150; };
    const qi = v => { const d = G.RPG.d(); d.qi = Math.min(100, (d.qi || 0) + v); };

    /* ================= 特技移除、說明 ================= */
    const clean = () => { const L = W.LIST.find(x => x.id === 'teppo'), B = W.BY.teppo;
      for (const o of [L, B]) if (o && o.sk && o.sk.some(s => DROP.has(s.id))) o.sk = o.sk.filter(s => !DROP.has(s.id));
      if (B && B.SK) for (const id of DROP) delete B.SK[id];
      const MD = MV2.D.teppo; for (const id in MVD) { if (MD[id] && MD[id].d !== MVD[id]) MD[id].d = MVD[id]; if (B && B.mv) for (const m of B.mv) if (m.id === id && m.d !== MVD[id]) m.d = MVD[id]; } };
    clean(); setInterval(clean, 1000);
    { const s0 = W.slots; W.slots = function () { const sl = s0.apply(this, arguments);
        try { if (sl && W.curId() === 'teppo') for (const k of ['A', 'B']) if (sl[k] && DROP.has(sl[k])) { sl[k] = null; const B = W.BY.teppo, nx = B.sk.find(s => s.t === '技' && W.lv(s.id) >= 1 && s.id !== sl.A && s.id !== sl.B); if (nx) sl[k] = nx.id; if (G.SAVE && G.SAVE.markDirty) G.SAVE.markDirty(); } } catch (e) { console.warn('tpmv', e); }
        return sl; }; }

    /* ================= 招式（12 招）：每招都帶身法；命中寬度用 hw 指定，子彈外形不變 ================= */
    const MX = MV2.mx, HW = [0.6, 0.6, 0.9], TAU = 6.2832, len = (c, T, cx, kp) => { c.a.T = T; if (c.a.c) c.a.c.cx = [cx, cx]; MX.keep(c, kp === undefined ? cx - 2 : kp); };
    const relOf = n => { const r = unitAct(n), ev = r && r.c && r.c.ev && r.c.ev[0], d = r && r.c && r.c.dur; return ev && d ? Math.max(0.2, Math.min(0.8, ev.at / d)) : 0.45; };
    const lift = (e, h) => { if (KT.lift && !e.boss && !e.bb && (e.ratio || 1) < 2.2) KT.lift(e, h); };
    const muz2 = c => (W.muzzle && W.muzzle()) || [H.x + c.f * 0.98 * c.hh, H.y - (H.hop || 0) - 0.62 * c.hh];
    /* 一發：si 0 輕／1 中／2 重；裝填加成；空中射出會先壓到胸口高度再平飛 */
    function fire(c, o, si, kind) { si = si || 0; o = Object.assign({ m: 1.0, spd: 0.8, range: 9, lv: si === 2 ? 'heavy' : 'mid', pierce: 2, hw: HW[si], ang: 0 }, o);
      if ((H.tpLd || 0) > 0 && kind !== 'pellet') { H.tpLd--; o.m *= 1.5; }
      const M = muz2(c); o.from = [(M[0] - H.x) * c.f / c.hh, (H.y - M[1]) / c.hh]; if ((H.hop || 0) > 6) { o.fall = 0.28; o.zf = 0.5; }
      SF.gFire(M[0], M[1], c.f, si); return SF.rShot(c, kind || 'bullet', o, si); }
    const scatter = (c, n, wide, o) => { for (let i = 0; i < n; i++) fire(c, Object.assign({ m: 0.3, ang: Math.asin(Math.max(-0.95, Math.min(0.95, ((i / (n - 1)) * 2 - 1) * wide / 1.1))) + rnd(-0.03, 0.03), spd: rnd(0.5, 0.62), range: 3.4, kb: 0.8, pierce: 1, hw: 0.36 }, o), i === (n >> 1) ? 1 : 0, 'pellet'); };
    const fr = (c, d) => [H.x + c.f * d * c.hh, H.y];
    const trail = (c, t, n, sc) => { if (t % n === 0) NF.dust(H.x - c.f * 0.35 * c.hh, H.y, c.hh, sc || 0.45); };
    const ring = (x, y, s) => SF.fxSpr('ym_E1', x, y, { life: 420, s: s || 0.8, sx0: 0.4, sx1: 1.25, sy: 0.75, mode: 'lighter', a: 0.8, ink: 0.4 });
    const spk = () => { const el = SF.curEl(); return el === 'none' || el === 'fire' ? undefined : SF.ramp(0.36); };   /* 火星的顏色：有屬性就跟屬性 */
    const sweepAll = (c, r, x, y) => SF.free({ x, y, f: c.f, hold: 20, a0: -2.6, a1: 3.65, r, w: 0.36, sq: 0.3, cy: 0.5, dur: 8, life: 12, lv: 'heavy' });
    /* 槍托／肩撞：前方短打 */
    function bash(c, r, m, o) { const x = H.x + c.f * 0.6 * c.hh, y = H.y; SF.fxSpr('tp_D3', x, y - 0.5 * c.hh, { f: c.f, ax: 0, life: 260, s: 0.42, sx0: 0.4, sx1: 1.25, mode: 'lighter', a: 0.85, ink: 0.5 }); SF.fxSpr('tp_B3', x + c.f * 0.15 * c.hh, y - 0.5 * c.hh, { life: 200, s: 0.5, rot: rnd(0, 3), mode: 'lighter', a: 1, ink: 0.5 });   /* 鈍擊：迸散碎屑＋打擊星芒（槍托、肩膀沒有刀刃，不用刀光） */
      const hs = c.hit(Object.assign({ shape: 'circle', x, y, r, m, lv: 'heavy', kind: 'blunt', kb: 1.0 }, o)) || []; if (hs.length) { NF.chips(x, y, c.hh, 0.7); NF.dust(x, y, c.hh, 0.7); } shake(4); return hs; }

    const RUN = {
      /* 後躍擊：往後躍起，最高點開槍，落地揚塵 */
      retreat_shot(c, t) { const L = lv(), k = c.hh, A = 17; if (t === 1) { len(c, L >= 5 ? 40 : 34, 24); NF.dust(H.x, H.y, k, 0.9); NF.chips(H.x + c.f * 0.2 * k, H.y, k, 0.45); }
        MX.go(c, t, 1, A, -1.55); if (t <= A) { c.hop(Math.sin(t / A * Math.PI) * 0.62); c.inv(L >= 3 ? 4 : t < 9 ? 3 : 0); } if (t === 4 || t === 8) c.ghost(12);
        MX.seg(c, t, [[1, 5, 'jump_start', 0.4, 1], [5, A, 'air', 0.3, 0.95], [A, 99, 'land', 0, 1]]); c.body(t < 9 ? -0.14 * t / 9 : t < A ? -0.3 + 0.3 * (t - 9) / (A - 9) : 0, 1, t >= A && t < A + 5 ? 0.92 : 1);
        if (t === 9) { fire(c, { m: 1.1, pierce: 2 }, 1); stop(2); } if (t === A) { c.hop(0); NF.dust(H.x, H.y, k, 1.0); shake(2); } if (L >= 5 && t === A + 5) fire(c, { m: 0.8 }, 1); },
      /* 踏進射：前踏一大步踩裂地面，開槍後被後座力頂回半步 */
      point_shot(c, t) { const L = lv(), k = c.hh, r = c.a.mvx.r0 || (c.a.mvx.r0 = relOf('normal_1')); if (t === 1) { len(c, 28, 18); c.ghost(10); }
        if (t <= 8) { const a = MX.eo((t - 1) / 8), b = MX.eo(t / 8); MX.adv(c, 1.0 * (b - a), 0.8); trail(c, t, 3, 0.4); } MX.go(c, t, 12, 18, -0.42);
        MX.seg(c, t, [[1, 9, 'slide', 0.15, 0.62], [9, 12, 'normal_1', r * 0.7, r], [12, 99, 'normal_1', r, 1]]); c.body(t < 9 ? 0.12 : t < 12 ? 0.02 : t < 20 ? -0.16 * (1 - (t - 12) / 8) : 0, 1, t >= 9 && t < 12 ? 0.94 : 1);
        if (t === 9) { const [x, y] = fr(c, 0.4); NF.split(x, y, k, 0.6); shake(4); } if (t === 11) { fire(c, { m: 1.0, spd: 0.9, crit: L >= 5 || (L >= 3 && Math.random() < 0.3) }, 1); stop(3); } if (t === 13) NF.dust(H.x, H.y, k, 0.6); },
      /* 橫滾射：滾到敵人那一排（已同排就往前滾），起身單膝開槍並標記 */
      aim_shift(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, A = 13; if (t === 1) { len(c, 34, 23); const e = MX.tgt(c, 9, 1.7, 0); let d = e ? e.y - H.y : (IN.my || 0) * 0.9 * k; m.y0 = H.y; m.y1 = Math.abs(d) < 0.3 * k ? H.y : MX.okY(H.y, Math.max(-1.6 * k, Math.min(1.6 * k, d))); m.fw = Math.abs(m.y1 - H.y) < 0.3 * k ? 1.1 : 0.35; NF.dust(H.x, H.y, k, 0.8); }
        if (t <= A) { const a = MX.eo((t - 1) / A), b = MX.eo(t / A); MX.adv(c, m.fw * (b - a), 0.8); const ny = H.y + (m.y1 - m.y0) * (b - a); if (SC.walkable(H.x, ny)) H.y = ny; c.hop(Math.sin(t / A * Math.PI) * 0.16); c.body(b * TAU, 1, 0.86); trail(c, t, 4, 0.45); c.inv(3); } else c.body(t >= 17 && t < 23 ? -0.1 * (1 - (t - 17) / 6) : 0);
        if (t === A + 1) c.hop(0); MX.seg(c, t, [[1, A + 1, 'getup', 0.42, 0.55], [A + 1, 17, 'thrust', 0.25, 0.5], [17, 99, 'thrust', 0.55, 1]]);
        if (t === 17) { const T = L >= 3 ? 600 : 360; let n = 0; fire(c, { m: 0.8, pierce: 2, onHit: e => { if (n < (L >= 5 ? 2 : 1)) { n++; markE(e, 20, T); } } }, 1); NF.dust(H.x, H.y, k, 0.5); } },
      /* 進逼連射：一步一槍往前壓 */
      pressure_shot(c, t) { const L = lv(), n = L >= 5 ? 5 : L >= 3 ? 4 : 3, s = 6, g = 8, k = c.hh; if (t === 1) len(c, s + (n - 1) * g + 14, s + (n - 1) * g + 5);
        for (let i = 0; i < n; i++) { const f0 = s + i * g; if (t >= f0 - 5 && t < f0) { MX.adv(c, 0.11, 0.9); c.body(0.07); c.hop(Math.sin((t - f0 + 6) / 6 * Math.PI) * 0.05); }
          if (t === f0) { c.hop(0); fire(c, { m: 0.6, ang: rnd(-0.05, 0.05), onHit: slow }, 1); c.move(-0.06, 0); c.body(-0.09); NF.dust(H.x + c.f * 0.25 * k, H.y, k, 0.45); shake(2); } }
        const q = ((t + 2) % (g * 2)) / (g * 2); MX.seg(c, t, [[1, s + (n - 1) * g + 3, 'dash_attack', 0.12 + 0.55 * q, 0.12 + 0.55 * q], [s + (n - 1) * g + 3, 99, 'dash_attack', 0.7, 1]]); if (t > s + (n - 1) * g + 2) c.body(0); },
      /* 滑鏟轟：低身滑進敵人腳下，槍口朝上轟爆、敵人浮空 */
      focused_shot(c, t) { const L = lv(), k = c.hh, R = 1.1 * (L >= 3 ? 1.3 : 1), A = 13; if (t === 1) { len(c, 38, 26); NF.dust(H.x, H.y, k, 0.8); }
        if (t <= A) { const a = MX.eo((t - 1) / A), b = MX.eo(t / A); MX.adv(c, 2.2 * (b - a), 0.35); trail(c, t, 2, 0.5); if (t % 3 === 0) for (let j = 0; j < 2; j++) SF.sprP('fire_ember', H.x + rnd(-0.3, 0.3) * k, H.y - rnd(0, 0.3) * k, rnd(-2, 2) * k / 100, -rnd(1, 2.5) * k / 100, { big: rnd(0.7, 1.2), col: spk() }); c.body(-0.34, 1, 0.84); c.inv(3); } else c.body(t < 17 ? -0.2 : t < 24 ? -0.28 * (1 - (t - 17) / 7) : 0, 1, t < 17 ? 0.9 : 1);
        MX.seg(c, t, [[1, A + 1, 'slide', 0.4, 0.6], [A + 1, 18, 'rising', 0.28, 0.5], [18, 99, 'rising', 0.5, 1]]);
        if (t === 17) { const [x, y] = fr(c, 0.6); SF.gFire(H.x + c.f * 0.55 * k, H.y - 0.95 * k, c.f, 2); SF.fxSpr('tp_D3', x, y - 0.5 * k, { rot: -Math.PI / 2, f: 1, ax: 0, life: 420, s: 0.75, sx0: 0.4, sx1: 1.2, mode: 'lighter', a: 0.95, ink: 0.5 });
          NF.blast(x, y, k, 0.85 * R); NF.split(x, y, k, 0.85 * R); for (const e of c.hit({ shape: 'circle', x, y, r: R, m: 1.5, lv: 'heavy', kind: 'blunt' }) || []) { lift(e, 1.7); if (L >= 5) NF.fly(e, 1.7, 2.4, c.f); } stop(6); shake(6); } },
      /* 突肩散擊：肩膀撞進懷裡，貼身散彈轟開，自己被震退 */
      close_scatter(c, t) { const L = lv(), k = c.hh, m = c.a.mvx; if (t === 1) { len(c, 38, 28); m.ct = 0; NF.dust(H.x, H.y, k, 0.8); c.ghost(10); }
        if (!m.ct) { const e = MX.adv(c, 0.19, 0.38); trail(c, t, 3, 0.4); c.body(0.2, 1, 0.95); MX.seg(c, t, [[1, 99, 'run', 0.1 + (t % 12) / 14, 0.1 + (t % 12) / 14]]); if (t === 5) c.ghost(10); if ((e && t > 2) || t >= 10) { m.ct = t; bash(c, 0.85, 0.35, { lv: 'mid', kb: 0.1 }); stop(4); len(c, t + 28, t + 17); } return; }
        const u = t - m.ct, r = m.r0 || (m.r0 = relOf('release')); MX.go(c, u, 7, 13, -0.6); MX.seg(c, u, [[0, 6, 'release', 0.1, r], [6, 99, 'release', r, 1]]); c.body(u < 6 ? 0.16 * (1 - u / 6) : u < 14 ? -0.2 * (1 - (u - 6) / 8) : 0);
        if (u === 6) { scatter(c, L >= 3 ? 9 : 7, 0.75, { kb: L >= 5 ? 2.4 : 1.2 }); const M = muz2(c); SF.gFire(M[0], M[1], c.f, 2); SF.fxSpr('tp_D2', M[0], M[1], { f: c.f, ax: 0, life: 380, s: 0.8, sx0: 0.4, sx1: 1.2, mode: 'lighter', a: 0.8, ink: 0.4 }); const [x, y] = fr(c, 1.5); NF.dust(x, y, k, 1.4); NF.chips(x, y, k, 0.9); stop(5); shake(6); } if (u === 9 || u === 12) NF.dust(H.x, H.y, k, 0.5); },
      /* 旋身裝填：繞敵人半圈，槍托掃開四周，同時裝好下一發 */
      ramrod_load(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, A = 14; if (t === 1) { len(c, L >= 3 ? 24 : 30, L >= 3 ? 17 : 21); const e = m.e = MX.tgt(c, 2.6, 0.9); m.f0 = c.f; m.x0 = H.x; m.y0 = H.y; if (e) { m.cx = e.x; m.cy = e.y; m.R = 0.8 * k + G.bodyX(e); m.dir = SC.walkable(e.x, e.y + 0.5 * k) ? 1 : -1; } m.hit = 1; MV2.onHit(c.a); }
        if (t <= A) { const q = MX.eo(t / A), th = q * Math.PI; if (m.e) { const w = Math.min(1, t / 5), px = m.cx - m.f0 * m.R * Math.cos(th), py = m.cy + m.dir * m.R * 0.6 * Math.sin(th); MX.put(m.x0 + (px - m.x0) * w, m.y0 + (py - m.y0) * w); } else MX.adv(c, 0.06, 0.7);
          const sp = Math.cos(t / A * TAU); c.body(0.05, Math.abs(sp) < 0.2 ? 0.2 * (sp < 0 ? -1 : 1) : sp, 0.96); trail(c, t, 3, 0.5); }
        if (t === A) { c.body(0); if (m.e) { c.turn(Math.sign(m.e.x - H.x) || -m.f0); } }
        MX.seg(c, t, [[1, A + 1, 'sweep', 0.25, 0.5], [A + 1, 99, 'maintenance', 0.45, 0.95]]);
        const ox = m.e ? m.cx : H.x, oy = m.e ? m.cy : H.y; if (t === 5) { sweepAll(c, 1.35, ox, oy); ring(ox, oy, 0.9); } if (t === 8) { for (const e of c.hit({ shape: 'circle', x: ox, y: oy, r: 1.5, m: 0.7, lv: 'mid', kind: 'blunt', kb: 0.4 }) || []) NF.chips(e.x, e.y, K(e.y), 0.5); shake(3); }
        if (t === (L >= 3 ? 15 : 19)) { H.tpLd = L >= 5 ? 2 : 1; tag(L >= 5 ? '下兩發 +50%' : '下一發 +50%'); const M = muz2(c); SF.gFire(M[0] - c.f * 0.3 * k, M[1], c.f, 0); G.KF.mine(() => G.KF.glint(M[0] - c.f * 0.3 * k, H.y, 0.62, 0.45, 12)); } },
      /* 躍空轟地：往前跳起，朝地面重轟，地裂爆炸震開一圈 */
      denial_fire(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, A = 13, B = 26; if (t === 1) { len(c, 42, 31); const e = MX.tgt(c, 3.4, 1.0), rel = e ? (e.x - H.x) * c.f / k : 0; m.D = e ? Math.max(0, Math.min(2.1, rel - 1.1)) : 1.4; m.ix = H.x + c.f * (m.D + 1.15) * k; m.iy = e ? H.y + (e.y - H.y) * 0.6 : H.y; NF.dust(H.x, H.y, k, 1.0); if (G.FXREAD && G.FXREAD.landPrev) G.FXREAD.landPrev(m.ix, m.iy, A); }
        MX.go(c, t, 1, A, m.D); if (t < A) c.hop(1.0 * MX.eo(t / A)); else if (t < B) { const q = (t - A) / (B - A); c.hop((1.0 + 0.55 * q) * (1 - q * q)); if (t < A + 8) c.move(-0.05, 0); } if (t === 4 || t === 9) c.ghost(12); if (t < A) c.inv(2);
        MX.seg(c, t, [[1, 5, 'jump_start', 0.3, 1], [5, B, 'air', 0.3, 0.95], [B, 99, 'land', 0, 1]]); c.body(t < A - 4 ? 0.05 : t < A ? 0.5 : t < B ? 0.5 * (1 - (t - A) / (B - A)) - 0.1 : 0, 1, t >= B && t < B + 5 ? 0.9 : 1);
        if (t === A) { const mx = H.x + c.f * 0.75 * k, my = H.y - H.hop - 0.25 * k, dx = m.ix - mx, dy = m.iy - my; SF.gFire(mx, my, c.f, 2); SF.stab('ng_C1', mx, my, c.f, Math.hypot(dx, dy), Math.atan2(dy, Math.abs(dx)), { big: 1.8, life: 260, noFx: 1 }); }
        if (t === A + 1) { const x = m.ix, y = m.iy, kk = K(y); NF.split(x, y, kk, 1.45); NF.blast(x, y, kk, 1.15); ring(x, y, 1.3); for (const e of c.hit({ shape: 'circle', x, y, r: 1.6, m: 1.7, lv: 'heavy', kind: 'blunt', stun: L >= 5 ? 60 : 0 }) || []) NF.fly(e, 0.9, L >= 3 ? 3.0 : 2.0, Math.sign(e.x - x) || c.f); stop(9); shake(9); }
        if (t === B) { c.hop(0); NF.dust(H.x, H.y, k, 1.0); shake(3); } },
      /* 滑步貫通：壓低滑行蓄力 0.5 秒，急停射穿整排；彈道下的地面依序裂開 */
      steady_rifle(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, F = 30, r = m.r0 || (m.r0 = relOf('normal_3')); if (t === 1) { len(c, L >= 5 ? 68 : 58, L >= 5 ? 54 : 44); m.mode = 'ch'; m.ch = 0; m.fl = F; NF.dust(H.x, H.y, k, 0.8); }
        if (t <= F) { m.ch = t; const a = MX.eo((t - 1) / F), b = MX.eo(t / F); MX.adv(c, 1.5 * (b - a), 1.1); trail(c, t, 4, 0.4 + 0.3 * t / F); if (L >= 3) G.BUFF.add('armor', 1, 4); if (t % 7 === 1) { const M = muz2(c); SF.RS && SF.RS('tp_A1', M[0] - c.f * 40 * SF.uAt(H.y), M[1], { f: c.f, life: 140, s: 0.16 + 0.12 * t / F, col: spk() || '#fff0c8', a: 0.95 }); } if (t % 2 === 0) { const M = muz2(c), a2 = rnd(0, TAU), R = rnd(0.35, 0.7) * k; SF.sprP('fire_ember', M[0] + Math.cos(a2) * R, M[1] + Math.sin(a2) * R, -Math.cos(a2) * R / 12, -Math.sin(a2) * R / 12, { big: rnd(0.35, 0.6), life: 200, col: spk() }); } c.body(0.1, 1, 0.92); }
        else { m.mode = 'go'; c.body(t < 34 ? -0.04 : t < 48 ? -0.2 * (1 - (t - 34) / 14) : 0, 1, t < 34 ? 0.94 : 1); }
        MX.seg(c, t, [[1, F + 1, 'charge', 0.18, 0.5], [F + 1, 34, 'normal_3', r * 0.8, r], [34, 99, 'normal_3', r, 0.75]]); MX.go(c, t, 35, 45, -0.85); if (t > 35 && t < 45 && t % 3 === 0) NF.dust(H.x + c.f * 0.3 * k, H.y, k, 0.7);
        if (t === F + 1) { const [x, y] = fr(c, 0.4); NF.split(x, y, k, 0.65); shake(3); G.KF.mine(() => G.KF.light(H.x, H.y, 1.0, 14, 0.5, 0.6)); }
        const go = (mm, big) => { fire(c, { m: mm, pierce: 99, range: 16, spd: 1.1, onHit: e => NF.fly(e, 1.0, 2.6, c.f) }, 2); const M = muz2(c); SF.stab('ng_C1', M[0], M[1], c.f, 7 * k, 0, { big: big ? 1.7 : 1.2, life: 420 }); stop(big ? 9 : 5); shake(big ? 9 : 5);
          if (big) { const x0 = H.x, y0 = H.y, f = c.f; for (let i = 0; i < 6; i++) c.later(1 + i * 2, () => { const x = x0 + f * (1.5 + i * 1.05) * k; if (SC.walkable(x, y0)) { NF.split(x, y0, k, 0.62 + i * 0.05); } }); } };
        if (t === 34) go(1.9, 1); if (L >= 5 && t === 46) go(1.1, 0); },
      /* 折返擊：衝過敵人身後，轉身回頭一槍 */
      rifle_retreat(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, A = 9; if (t === 1) { len(c, L >= 5 ? 42 : 34, L >= 5 ? 31 : 24); const e = m.e = MX.tgt(c, 3.6, 0.9, 0); m.D = e ? (e.x - H.x) * c.f / k + 1.15 + G.bodyX(e) / k : 1.8; m.x0 = H.x; m.ya = H.y; m.yb = e ? e.y : H.y; NF.dust(H.x, H.y, k, 0.9); }
        if (t <= A) { const x1 = H.x + c.f * m.D * k / A; if (!MX.put(x1, m.ya + (m.yb - m.ya) * t / A)) MX.put(x1, H.y); c.inv(4); if (t % 2 === 0) c.ghost(12); c.body(0.22, 1.05, 0.93); trail(c, t, 3, 0.5); }
        if (t === 5) { SF.stab('ng_C1', m.x0, m.ya - 0.45 * k, c.f, Math.max(0.6, m.D) * k, 0, { big: 0.8, life: 240, noFx: 1 }); for (const e of c.hit({ shape: 'line', x: m.x0, y: m.ya, len: m.D, w: 0.5, m: 0.4, lv: 'mid', kind: 'blunt', kb: 0, stun: L >= 3 ? 60 : 0 }) || []) NF.dust(e.x, e.y, K(e.y), 0.5); }
        if (t === A + 1 && m.e) c.turn(Math.sign(m.e.x - H.x) || -c.f); if (m.e) MX.go(c, t, A + 1, A + 6, -0.45); if (t === A + 2 || t === A + 5) NF.dust(H.x - c.f * 0.2 * k, H.y, k, 0.8);
        const r = m.r0 || (m.r0 = relOf('normal_2')); MX.seg(c, t, [[1, A + 1, 'slide', 0.45, 0.6], [A + 1, 16, 'normal_2', 0.05, r], [16, 99, 'normal_2', r, 1]]); if (t > A) c.body(t < 16 ? -0.14 : t < 23 ? -0.12 * (1 - (t - 16) / 7) : 0, 1, t < 14 ? 0.92 : 1);
        if (t === 16 || (L >= 5 && t === 24)) { fire(c, { m: t === 16 ? 1.4 : 0.9, pierce: 3, hw: 0.75, kb: 0.8 }, 1); stop(4); shake(4); } },
      /* 三列掃射：從上排跑到下排，每排一槍 */
      shoulder_guard(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, G0 = 9; if (t === 1) { len(c, L >= 5 ? 50 : 40, L >= 5 ? 40 : 30); m.y0 = H.y; m.Y = [MX.okY(H.y, -0.95 * k), H.y, MX.okY(H.y, 0.95 * k), H.y]; NF.dust(H.x, H.y, k, 0.7); c.ghost(10); }
        const n = L >= 5 ? 4 : 3, i = Math.floor((t - 1) / G0), u = (t - 1) % G0; if (i < n) { if (u < 7) { MX.lane(c, u, 0, 6, m.Y[i]); c.body(0.1, 1, 0.95); c.hop(Math.sin((u + 1) / 8 * Math.PI) * 0.1); if (u === 2 || u === 5) NF.dust(H.x, H.y, k, 0.5); if (u === 3) c.ghost(8); }
          if (u === 7) { c.hop(0); fire(c, { m: 1.25, pierce: L >= 3 ? 99 : 3, range: 11 }, 1); c.body(-0.12); c.move(-0.08, 0); stop(3); shake(4); const y = H.y, x0 = H.x, f = c.f; for (let j = 0; j < 3; j++) c.later(j * 2, () => NF.dust(x0 + f * (1.4 + j * 1.3) * k, y, k, 0.55)); } } else c.body(0);
        const q = 0.12 + 0.55 * (((t + 3) % 18) / 18); MX.seg(c, t, [[1, n * G0, 'dash_attack', q, q], [n * G0, 99, 'dash_attack', 0.7, 1]]); } };
    /* ---------- 槍托返擊（唯一反擊）：前踏頂出槍托；擋中＝重砸＋貼身爆轟，沒擋到也會打出去 ---------- */
    const SD = function (c, t) { const m = c.a.mvx, L = lv(), k = c.hh; m.t = t; if (t === 1) len(c, 32, 22, 0);
      if (m.ctr) { const u = t - m.c0; MX.seg(c, u, [[0, 9, 'sweep', 0.2, 0.42], [9, 99, 'release', 0.3, 1]]); c.body(u < 4 ? -0.1 : u < 9 ? 0.22 : u < 20 ? -0.22 * (1 - (u - 9) / 11) : 0); MX.go(c, u, 2, 5, 0.35); MX.go(c, u, 11, 18, -0.6);
        if (u === 4) { bash(c, 1.15, 1.6, { kb: 0.1, stun: L >= 3 ? 60 : 20 }); const [x, y] = fr(c, 0.6); NF.split(x, y, k, 0.8); stop(7); shake(6); }
        if (u === 10) { const [x, y] = fr(c, 1.0); NF.blast(x, y, k, 0.9); fire(c, { m: 1.9, kb: 2.4, pierce: 3 }, 2); stop(7); shake(8); } if (u === 13) NF.dust(H.x, H.y, k, 0.8); return; }
      if (t === 17) { c.a.kind = 'skill'; H.st = 'skill'; H.guard = false; }   /* 接招時機只有前 16 格 */
      MX.go(c, t, 1, 7, 0.4); MX.seg(c, t, [[1, 11, 'counter', 0.1, 0.4], [11, 18, 'sweep', 0.3, 0.5], [18, 99, 'release', 0.4, 1]]); c.body(t < 9 ? -0.06 : t < 14 ? 0.14 : 0); if (t === 2) NF.dust(H.x, H.y, k, 0.4);
      if (t === 12) bash(c, 1.0, 0.7, { kb: 0.3 }); if (t === 19) { fire(c, { m: 0.6 }, 0); c.move(-0.1, 0); } };
    const SDC = function (c, e) { const m = c.a.mvx, L = lv(); if (m.ctr || (m.t || 0) > 16) return; m.ctr = 1; m.c0 = m.t || 1; c.a.T = m.c0 + 34; if (c.a.c) c.a.c.cx = [m.c0 + 22, m.c0 + 22]; MX.keep(c, m.c0 + 14); c.inv(24); if (L >= 5) { qi(10); tag('氣力 +10'); } if (e) c.turn(Math.sign(e.x - H.x) || c.f); G.KF.mine(() => G.KF.light(H.x, H.y, 1.1, 14, 0.55, 0.6)); KT.tag && KT.tag(e, '擋', '#ffe9b8'); };
    const LN = { retreat_shot: 8, point_shot: 8, pressure_shot: 6, focused_shot: 8, close_scatter: 7, steady_rifle: 8 };   /* 出手前對準敵人那一排的格數 */
    for (const id in RUN) { RUN[id] = MX.from1(RUN[id], LN[id]); RUN[id].__tp = 1; } const SD1 = MX.from1(SD); SD1.__tp = 1; SDC.__tp = 1;
    const apply = () => { const D = MV2.D.teppo; if (!D) return; for (const id in RUN) if (D[id] && D[id].run !== RUN[id]) { D[id].run = RUN[id]; if (D[id].counter) delete D[id].counter; D[id].kind = undefined; D[id].noHit = 0; }
      const d = D.stock_deflect; if (d && d.run !== SD1) { d.run = SD1; d.counter = SDC; d.kind = 'guard'; } };
    apply(); { const hs1 = G.heroStep; G.heroStep = function () { if (W.curId() === 'teppo') try { apply(); } catch (e) { } return hs1.apply(this, arguments); }; }
  }
  boot();
})();
} catch (e) { console.error('320_teppo 第2段（原312）', e); }
}));
