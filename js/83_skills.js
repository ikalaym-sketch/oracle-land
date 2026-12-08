/* ==========================================================================
 * 神諭之地 重製版 — 83_skills.js
 * Version : r3.549.0  (2026-12-08)　JS整理⑤：野太刀招式/秘傳/技能資料從80/81/83搬到112
 * 舊版    : r3.548.0  (2026-12-08)　JS整理④：打刀招式/秘傳/技能資料從80/81/83搬到109；補鐵炮秘傳漏帶的小工具
 * 舊版    : r3.547.0  (2026-12-08)　JS整理③：和弓招式/秘傳/技能/奧義資料從78/81/82/83搬到115
 * 舊版    : r3.545.0  (2026-12-08)　JS整理①：鐵炮招式/秘傳/技能資料從78/81/83搬到117
 * 舊版    : r3.37.0  (2026-11-17)  r3.37.0：火系場地改燃燒地面素材；  r3.36.0：昇龍改光龍往上衝天；天弓改素材落箭
 * 變更    : r3.35.0 新增。技／特技／奧義特效重做 49 招（打刀 7、野太刀 9、薙刀 9、槍 8、和弓 8、鐵砲 8；千本櫻、櫻花亂舞保留原樣）。
 *           ・全部改由 77 的時間軸引擎＋76 程式特效演出，取代 ChatGPT 序列圖；判定與特效共用同一份路徑。
 *           ・機制沿用原技能表（段數、距離、範圍、架勢、增益），傷害＝技能倍率（W.mult）×各段相對倍率。
 *           ・進化（Lv3）／極意（Lv5）：依原說明加強（距離、段數、範圍、追加一擊、殘留傷害…）。
 *           def：kind 'skill'｜'guard'（架勢，被打時 counter）｜'ult'；run(c, t)；c.a.mvx.lv＝技能等級。
 * 依賴    : 76_vfx、77_moves（MV2.U、執行環境 c）、78–82（共用：near、delayLine、leaves、swallow、fall、ghostAt、drawDragon、spineOf）。
 * ========================================================================== */
'use strict';
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H, SC = G.SC, HH = () => G.HERO_H, S = y => SC.depth(y); if (!MV2 || !VX) return;
  const TAU = 6.2832, rnd = (a, b) => a + Math.random() * (b - a), LV = c => c.a.mvx.lv || 1, BF = G.BUFF;
  const mark = c => { c.a.mvx.hit = 1; };
  const K = { col: '190,220,255', edge: '255,255,255' }, ND = { col: '255,205,130', edge: '255,248,225' }, NG = { col: '150,235,205', edge: '235,255,248' }, YR = { col: '190,215,255', edge: '255,255,255', tip: '255,225,140' };
  const rib = (c, P, o) => c.slash(Object.assign({ r: 1.2, w: 0.3, sq: 0.45, sw: 4, life: 14, a0: -2.2, a1: 0.9, trail: 2.2, shat: 7, lv: 'mid' }, P, o));
  const thr = (c, o) => c.thrust(Object.assign({ len: 1.8, w: 0.22, cy: 0.55, ext: 3, life: 12, col: YR.col, edge: YR.edge, tip: YR.tip, lv: 'mid' }, o));
  const spin = (c, P, o) => rib(c, P, Object.assign({ a0: -Math.PI, a1: Math.PI * 1.03, sw: 7, life: 16, trail: 4.2, shape: 'circle', hr: (o.r || 1.3) + 0.15 }, o));
  const stance = (c, col, life) => VX.custom((o, ctx) => { const s = S(H.y), k = HH() * s, a = Math.min(1, o.t / 6) * (1 - o.t / o.life), p = (o.t % 20) / 20; ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(' + col + ',' + 0.8 * a + ')'; ctx.lineWidth = 2.5 * s; ctx.beginPath(); ctx.ellipse(H.x + o.f * 0.35 * k, H.y - 0.6 * k, 0.25 * k, 0.75 * k, 0, -1.4, 1.4); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,' + 0.6 * a * (1 - p) + ')'; ctx.lineWidth = 1.5 * s; ctx.beginPath(); ctx.ellipse(H.x + o.f * 0.35 * k, H.y - 0.6 * k, 0.25 * k * (1 + p * 0.5), 0.75 * k * (1 + p * 0.2), 0, -1.4, 1.4); ctx.stroke(); ctx.restore(); }, life, 'o', { f: c.f });
  const buffFx = (c, col) => { VX.glyph({ x: c.x, y: c.y, r: 0.9, life: 40, col }); VX.glow({ x: c.x, y: c.y, z: 0.6, r: 0.8, col, life: 14 }); for (let i = 0; i < 10; i++) VX.spark({ x: c.x + rnd(-0.5, 0.5) * c.hh, y: c.y, z: 2, n: 1, ang: 1.57, spread: 0.2, spd: rnd(2, 4), g: -0.02, life: 26, col }); };
  const crack = (c, x, r, col) => { VX.crack({ x, y: c.y, r, n: 9, col }); VX.ring({ x, y: c.y, r1: r * 1.2, life: 16, col: '255,230,180' }); VX.shard({ x, y: c.y, z: 0.05, n: 9, col: '150,130,110' }); VX.smoke({ x, y: c.y, z: 4, n: 4, r: 0.2, life: 32, a: 0.35, col: '160,145,125' }); G.SC.shake = Math.max(G.SC.shake || 0, 5); };
  const field = (c, x, y, r, life, m, col, kind) => { const fire = /^255,1[0-4][0-9],/.test(col) && VX.burn2 && VX.frames2('fx_burn'); if (fire) VX.burn2({ x, y, r: r * 1.1, life });   // r3.37.0：火系場地改用燃燒地面素材
    return VX.custom((o, ctx) => { if (fire) return; const s = S(y), k = HH() * s, a = Math.min(1, o.t / 8) * Math.min(1, (o.life - o.t) / 20); ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let j = 0; j < 10; j++) { const an = j * 0.628 + o.t * 0.04, rr = r * k * (0.3 + 0.7 * ((j * 37) % 10) / 10), px = x + Math.cos(an) * rr, py = y + Math.sin(an) * rr * 0.38, h = (0.18 + 0.1 * Math.sin(o.t * 0.4 + j)) * k;
        const g = ctx.createLinearGradient(px, py, px, py - h); g.addColorStop(0, 'rgba(' + col + ',' + 0.8 * a + ')'); g.addColorStop(1, 'rgba(' + col + ',0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(px, py - h / 2, 0.07 * k, h / 2, 0, 0, TAU); ctx.fill(); } ctx.restore(); }, life, 'g',
    { step: (o, t) => { if (t % 30 === 15) c.hit({ shape: 'circle', x, y, r, m, lv: 'light', kind: kind || 'blunt', col }); } }); };
  const U = {};
  /* r3.548：打刀段已搬到 109_katana.js */
  /* 浪頭：藍白弧形浪花往前翻 */
  function wave(c, len) { const x0 = c.x, y0 = c.y, f = c.f; VX.custom((o, ctx) => { const s = S(y0), k = HH() * s, q = o.t / o.life, a = 1 - q; ctx.save(); ctx.translate(x0, y0 - 0.3 * k); ctx.scale(f, 1); ctx.globalCompositeOperation = 'lighter';
      for (let j = 0; j < 3; j++) { const L = len * k * (0.5 + 0.5 * q) * (1 - j * 0.15), h = (0.35 + 0.1 * j) * k * Math.sin(Math.min(1, q * 2) * 1.57); ctx.strokeStyle = 'rgba(' + (j ? '120,190,255' : '235,250,255') + ',' + a * (0.9 - j * 0.25) + ')'; ctx.lineWidth = (3 - j) * s;
        ctx.beginPath(); ctx.moveTo(0.2 * k, 0.1 * k); ctx.quadraticCurveTo(L * 0.6, -h * 1.4, L, -h * 0.3); ctx.quadraticCurveTo(L * 1.05, h * 0.2, L * 0.85, h * 0.15); ctx.stroke(); }
      ctx.restore(); }, 16, 'o'); for (let i = 0; i < 6; i++) VX.spark({ x: x0 + f * len * c.hh * rnd(0.5, 1), y: y0, z: 0.3 * c.hh, n: 1, ang: 1.3, spread: 0.6, spd: rnd(2, 4), col: '200,235,255', life: 18 }); }
  /* r3.549：野太刀段已搬到 112_nodachi.js */
  /* 新月劍氣（月輪）：飛行 7HH，穿透；極意＝飛回來 */
  function crescent(c, dy, ret) { const x0 = c.x, y0 = c.y + dy * c.hh, f = c.f, k = c.hh, sk = [], R = 7 * k; let back = false;
    VX.custom((o, ctx) => { const s = S(y0), kk = HH() * s, u = o.t / 22, d = ret ? (u <= 1 ? u : 2 - u) : u, px = x0 + f * Math.max(0.3, d) * R, a = Math.min(1, (o.life - o.t) / 6); ctx.save(); ctx.translate(px, y0 - 0.6 * kk); ctx.scale(f, 1); ctx.globalCompositeOperation = 'lighter';
      for (const [r, col, al] of [[0.75, '255,190,110', 0.3], [0.6, '255,215,150', 0.7], [0.5, '255,250,230', 1]]) { ctx.fillStyle = 'rgba(' + col + ',' + al * a + ')'; ctx.beginPath(); ctx.arc(0, 0, r * kk, -1.2, 1.2); ctx.arc(-0.25 * kk, 0, r * kk * 0.9, 1.15, -1.15, true); ctx.closePath(); ctx.fill(); } ctx.restore(); }, ret ? 44 : 22, 'o',
      { step: (o, tt) => { const u = tt / 22, d = ret ? (u <= 1 ? u : 2 - u) : u, px = x0 + f * Math.max(0.3, d) * R; if (ret && u > 1 && !back) { back = true; sk.length = 0; } c.hit({ shape: 'circle', x: px, y: y0, r: 0.75, m: 1.6, lv: 'mid', kind: 'cut', skip: sk }).forEach(e => sk.push(e)); if (tt % 2 === 0) VX.spark({ x: px, y: y0, z: 0.6 * k, n: 1, spd: 1, g: 0.03, col: '255,220,160', life: 12 }); } }); }
  /* ================= 薙刀（青碧＋風） ================= */
  const ng = (c, o) => { rib(c, NG, Object.assign({ r: 1.5, w: 0.34, sw: 6, life: 16, a0: -2.4, a1: 1.1, arc: 2.6 }, o)); if (o.wind !== false) VX.wind({ x: c.x, y: c.y, r: (o.r || 1.5) * 0.9, n: 4, life: 18, col: '200,255,235', face: c.f, spin: 0.3 }); };
  U.naginata = {
    skill_arashi: { n: '嵐', kind: 'skill', T: 130, run(c, t) { const lv = LV(c), dur = lv >= 3 ? 180 : 120; c.a.T = dur + 10; if (t > dur) return;
        if (t % 6 === 0) { VX.wind({ x: H.x, y: H.y, r: 1.6, n: 6, life: 14, col: '200,255,235', face: c.f, spin: 0.55 }); MV2.leaves(c, 2); }
        if (t % 12 === 4) { const a = rnd(0, TAU); VX.ribbon({ x: H.x, y: H.y, face: Math.random() < 0.5 ? 1 : -1, a0: a, a1: a + rnd(2.4, 3.2), sq: rnd(0.35, 0.7), rot: rnd(-0.3, 0.3), r: 1.5, w: 0.28, sw: 4, life: 12, col: NG.col, edge: NG.edge, shat: 3 }); c.hit({ shape: 'circle', r: 1.6, m: 0.45, lv: 'light', kind: 'cut' }); }
        if (lv >= 5 && t === dur) field(c, H.x, H.y, 1.4, 120, 0.25, '190,255,230', 'cut'); } },
    skill_chidori: { n: '千鳥', kind: 'skill', T: 40, run(c, t) { const lv = LV(c), m = c.a.mvx; const dash = (t0) => { if (t === t0) m.x0 = c.x; if (t > t0 && t <= t0 + 8) { c.move(0.38, 0); c.inv(8); if (t % 2 === 0) { c.ghost(10); VX.bolt({ x0: c.x - c.f * 0.8 * c.hh, y0: c.y - rnd(0.3, 0.9) * c.hh, x1: c.x, y1: c.y - 0.6 * c.hh, life: 6, w: 2, br: 1 }); } }
          if (t === t0 + 9) { const x = c.x + c.f * 0.4 * c.hh; VX.bolt({ x0: x + rnd(-10, 10), y0: c.y - 4.5 * c.hh, x1: x, y1: c.y, life: 14, w: 4, br: 3 }); VX.ring({ x, y: c.y, r1: 1.2, life: 14, col: '200,220,255' }); c.hit({ shape: 'line', x: m.x0, y: c.y, len: Math.abs(c.x - m.x0) / c.hh + 0.6, w: 0.5, m: 1.6, lv: 'heavy', kind: 'cut', stun: 30, col: '190,210,255' }); } };
        dash(2); if (lv >= 3) { c.a.T = 54; if (t === 14) { H.face = -H.face; c.a.face0 = H.face; } dash(16); } } },
    skill_enbu: { n: '燕舞', kind: 'skill', T: 54, run(c, t) { const lv = LV(c), n = 5 + (lv >= 3 ? 2 : 0); for (let i = 0; i < n; i++) if (t === 4 + i * 6) { ng(c, { a0: i % 2 ? 1.1 : -2.4, a1: i % 2 ? -2.4 : 1.1, sq: 0.5 + (i % 3) * 0.15, rot: (i % 2 ? 0.2 : -0.2), r: 1.4, w: 0.3, sw: 4, m: 0.6, wind: false }); MV2.swallow(c, 1); c.move(0.04, 0); } c.a.T = 10 + n * 6; } },
    skill_senpu: { n: '旋風薙', kind: 'skill', T: 40, run(c, t) { const lv = LV(c), r = lv >= 3 ? 2.0 : 1.54; if (t === 9) { ng(c, { a0: -2.9, a1: 1.5, r, w: 0.42, sw: 7, m: 1.4, lv: 'heavy', arc: 3.1, wind: false });
          VX.custom((o, ctx) => { const s = S(c.y), k = HH() * s, a = 1 - o.t / o.life; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; for (let i = 0; i < 8; i++) { const rr = r * k * (1 - (o.t * 0.03 + i * 0.12) % 1), an = o.t * 0.35 + i * 0.8; ctx.strokeStyle = 'rgba(200,255,235,' + 0.6 * a + ')'; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.ellipse(c.x + c.f * 0.8 * k, c.y - 0.3 * k, rr, rr * 0.4, 0, an, an + 1.4); ctx.stroke(); } ctx.restore(); }, 30, 'o');
          if (lv >= 5) for (const e of G.E) if (e.st !== 'dead' && !e.bb && !e.boss && Math.hypot(e.x - c.x, (e.y - c.y) * 1.6) < 2.6 * c.hh) e.x += (c.x + c.f * 0.9 * c.hh - e.x) * 0.5; } } },
    special_current: { n: '環流回刃', kind: 'skill', T: 34, run(c, t) { const lv = LV(c), D = lv >= 3 ? 1.5 : 1; if (t <= 10) c.move(0, (G.IN.my || 0.6) * 0.1 * D); if (t === 3) c.ghost(12); if (lv >= 5 && t < 12) c.inv(4);
        if (t === 11) { spin(c, NG, { r: 1.5, w: 0.3, m: 1.2, lv: 'mid' }); VX.custom((o, ctx) => { const s = S(c.y), k = HH() * s, a = 1 - o.t / o.life; ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 14; i++) { const an = i * 0.45 + o.t * 0.25; ctx.fillStyle = 'rgba(190,240,255,' + a + ')'; ctx.beginPath(); ctx.arc(H.x + Math.cos(an) * 1.2 * k, H.y - 0.3 * k + Math.sin(an) * 0.45 * k, 2.5 * s, 0, TAU); ctx.fill(); } ctx.restore(); }, 18, 'o'); } } },
    special_double: { n: '雙向斷陣', kind: 'skill', T: 34, run(c, t) { const lv = LV(c); if (t === 7) { ng(c, { a0: -2.0, a1: 0.9, sq: 0.8, rot: -0.4, r: 1.2, m: 1.0, wind: false }); ng(c, { a0: -2.0, a1: 0.9, sq: 0.8, rot: -0.4, r: 1.2, m: 0, face: -c.f, x: c.x, wind: false }); c.hit({ shape: 'sector', face: -c.f, r: 1.4, arc: 2.2, m: 1.0, lv: 'mid', kind: 'cut' }); }
        if (lv >= 3 && t === 14) { ng(c, { a0: 2.0, a1: -0.9, sq: 0.8, rot: 0.4, r: 1.2, m: 1.0, wind: false }); }
        if (lv >= 5 && t === 20) { VX.ring({ x: c.x, y: c.y, r1: 1.6, life: 14, col: '200,255,235' }); c.hit({ shape: 'circle', r: 1.5, m: 0.8, lv: 'heavy', kind: 'cut' }); } } },
    special_openpath: { n: '引群開路', kind: 'skill', T: 38, run(c, t) { const lv = LV(c); if (t === 9) { ng(c, { a0: -2.6, a1: 1.3, r: 1.4, w: 0.4, m: 1.1, kb: lv >= 3 ? 4 : 2.7, lv: 'mid', wind: false }); VX.streak({ x: c.x + c.f * 0.6 * c.hh, y: c.y, face: c.f, len: 2.2, n: 8, life: 14, cy: 0.5, spread: 1.2, col: '210,255,240' }); VX.wind({ x: c.x + c.f * 1.4 * c.hh, y: c.y, r: 1.0, n: 5, life: 18, col: '200,255,235', face: c.f, spin: 0.5 }); if (lv >= 5) BF.add('spd', 30, 180); } } },
    special_upright: { n: '立架截飛', kind: 'guard', cat: '架', T: 124, run(c, t) { const lv = LV(c); c.a.T = lv >= 3 ? 184 : 124; if (t === 1) VX.custom((o, ctx) => { if (H.act !== c.a) { o.t = o.life; return; } const s = S(H.y), k = HH() * s, a = Math.min(1, o.t / 6); ctx.save(); ctx.globalCompositeOperation = 'lighter';
          for (let i = 0; i < 6; i++) { const x = H.x + o.f * (0.6 + i * 0.03) * k, ph = o.t * 0.3 + i; ctx.strokeStyle = 'rgba(190,255,230,' + a * (0.25 + 0.1 * i) + ')'; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(x + Math.sin(ph) * 4 * s, H.y - 1.5 * k); ctx.quadraticCurveTo(x - Math.sin(ph) * 9 * s, H.y - 0.75 * k, x + Math.sin(ph + 1) * 4 * s, H.y); ctx.stroke(); } ctx.restore(); }, 190, 'o', { f: c.f });
        if (t === 30) mark(c); },
      counter(c, e) { mark(c); ng(c, { m: 1.3, lv: 'heavy', kb: 1.4 }); } },
    ultimate_daikufu: { n: '大颶風', kind: 'ult', T: 250, run(c, t) { const lv = LV(c), m = c.a.mvx, dur = 240, k = c.hh;
        if (t === 1) { MV2.intro(c, '190,255,230', dur); m.p = [c.x + c.f * 1.5 * k, c.y]; m.ang = 0;
          VX.custom((o, ctx) => { const [px, py] = m.p, s = S(py), kk = HH() * s, a = Math.min(1, o.t / 20) * Math.min(1, (o.life - o.t) / 20); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
            for (let i = 0; i < 34; i++) { const u = i / 33, y = py - u * 5 * kk, r = (0.5 + 1.6 * u * u) * kk * (lv >= 3 ? 1.15 : 1), an = o.t * 0.45 - u * 6 + i; ctx.strokeStyle = 'rgba(' + (i % 3 ? '190,255,230' : '255,255,255') + ',' + a * (0.25 + 0.45 * (1 - u)) + ')'; ctx.lineWidth = (2.5 - u) * s; ctx.beginPath(); ctx.ellipse(px, y, r, r * 0.3, 0, an, an + 2.2); ctx.stroke(); }
            ctx.globalCompositeOperation = 'source-over'; for (let i = 0; i < 16; i++) { const an = o.t * 0.3 + i * 1.3, u = (i * 0.07 + o.t * 0.006) % 1, r = (0.6 + 1.4 * u) * kk, x = px + Math.cos(an) * r, y = py - u * 4.5 * kk + Math.sin(an) * r * 0.3; ctx.fillStyle = i % 2 ? 'rgba(120,100,80,' + a + ')' : 'rgba(143,217,168,' + a + ')'; ctx.save(); ctx.translate(x, y); ctx.rotate(an); ctx.fillRect(-3 * s, -1.5 * s, 6 * s, 3 * s); ctx.restore(); } ctx.restore(); }, dur, 'o'); }
        if (t > 1 && t < dur) { const tg = MV2.near(c, 8); const tx = m.follow || lv >= 3 ? H.x + c.f * 1.2 * k : tg ? tg.x : m.p[0], ty = lv >= 3 ? H.y : tg ? tg.y : m.p[1]; m.p[0] += (tx - m.p[0]) * 0.02; m.p[1] += (ty - m.p[1]) * 0.02;
          if (t % 15 === 0) { c.hit({ shape: 'circle', x: m.p[0], y: m.p[1], r: 1.8 * (lv >= 3 ? 1.15 : 1), m: 0.45, lv: 'mid', kind: 'cut' }); for (const e of G.E) if (e.st !== 'dead' && !e.bb && !e.boss && Math.hypot(e.x - m.p[0], (e.y - m.p[1]) * 1.6) < 2.6 * k) { e.x += (m.p[0] - e.x) * 0.15; e.y += (m.p[1] - e.y) * 0.15; } }
          if (t % 40 === 20) VX.bolt({ x0: m.p[0] + rnd(-1, 1) * k, y0: m.p[1] - 5 * k, x1: m.p[0] + rnd(-0.6, 0.6) * k, y1: m.p[1] - rnd(0.5, 2) * k, life: 8, w: 2, br: 1 }); }
        if (lv >= 5 && t === dur) { VX.ring({ x: m.p[0], y: m.p[1], r1: 3.2, life: 22, col: '200,255,235', lw: 0.14 }); c.hit({ shape: 'circle', x: m.p[0], y: m.p[1], r: 3, m: 2.0, lv: 'hiden', kind: 'cut', kb: 3 }); VX.flash(2); G.SC.shake = 8; } } }
  };
  /* ================= 槍（銀藍、槍尖金） ================= */
  U.yari = {
    skill_ryusei: { n: '流星突', kind: 'skill', T: 46, run(c, t) { const lv = LV(c), m = c.a.mvx; if (t === 2) { c.ghost(14); VX.streak({ x: c.x, y: c.y, ang: -1.57, face: 1, len: 1.8, n: 6, life: 10, cy: 1, col: '230,240,255' }); m.x0 = c.x; }
        if (t > 4 && t <= 18) c.move(2.5 / 14, 0);
        if (t === 12) VX.custom((o, ctx) => { const s = S(H.y), k = HH() * s, u = Math.min(1, o.t / 8), px = H.x + c.f * 0.2 * k, py = H.y - (2.4 - 2.2 * u) * k, a = 1 - Math.max(0, o.t - 8) / 6; ctx.save(); ctx.globalCompositeOperation = 'lighter';
            const g = ctx.createLinearGradient(px - c.f * 0.6 * k, py - 1.6 * k, px, py); g.addColorStop(0, 'rgba(255,220,140,0)'); g.addColorStop(1, 'rgba(255,250,230,' + a + ')'); ctx.strokeStyle = g; ctx.lineWidth = 10 * s; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(px - c.f * 0.6 * k, py - 1.6 * k); ctx.lineTo(px, py); ctx.stroke(); ctx.restore(); }, 14, 'o');
        if (t === 20) { const x = c.x + c.f * 0.4 * c.hh, r = lv >= 3 ? 1.3 : 1.0; crack(c, x, r * 1.2, '220,235,255'); VX.beam({ x, y: c.y, w: 0.25, h: 2.5, life: 14, col: '220,235,255' }); c.hit({ shape: 'circle', x, y: c.y, r, m: 2.0, lv: 'heavy', kind: 'pierce', kb: 1 }); if (lv >= 5) field(c, x, c.y, r, 180, 0.3, '200,225,255', 'pierce'); } } },
    skill_senso: { n: '旋槍', kind: 'skill', T: 50, run(c, t) { const lv = LV(c), n = 8 + (lv >= 3 ? 4 : 0); for (let i = 0; i < n; i++) if (t === 4 + i * 3) { thr(c, { len: (lv >= 5 && i === n - 1) ? 4 : 1.43, w: 0.16, ang: Math.sin(i * 1.9) * 0.12, cy: 0.55 + Math.cos(i * 1.9) * 0.08, ext: 1, life: 7, m: 0.35, lv: i === n - 1 ? 'heavy' : 'light', lines: 1 });
          VX.custom((o, ctx) => { const s = S(H.y), k = HH() * s, a = 1 - o.t / o.life; ctx.save(); ctx.translate(H.x + c.f * 0.9 * k, H.y - 0.55 * k); ctx.scale(c.f, 1); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(210,225,255,' + 0.7 * a + ')'; ctx.lineWidth = 1.5 * s; for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.ellipse(j * 0.2 * k, 0, 0.08 * k, (0.25 - j * 0.05) * k, 0, o.t * 0.8 + j, o.t * 0.8 + j + 4); ctx.stroke(); } ctx.restore(); }, 6, 'o'); } c.a.T = 10 + n * 3; } },
    skill_shoryu: { n: '昇龍', kind: 'skill', T: 46, run(c, t) { const lv = LV(c), m = c.a.mvx; if (t === 6) { thr(c, { len: 1.4, ang: -1.0, w: 0.26, m: 1.8, launch: 60, stun: 50, lv: 'heavy', hw: 0.6 }); const x0 = c.x + c.f * 0.9 * c.hh, y0 = c.y, f = c.f, k = c.hh;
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
  function spike(x, y, k) { VX.custom((o, ctx) => { const s = S(y), u = Math.min(1, o.t / 4), a = o.t > 20 ? (o.life - o.t) / (o.life - 20) : 1, h = 0.9 * k * u, w = 0.12 * k; ctx.save(); ctx.globalAlpha = a;
      const g = ctx.createLinearGradient(x - w, y, x + w, y); g.addColorStop(0, '#6d7a90'); g.addColorStop(0.5, '#e8eef8'); g.addColorStop(1, '#7c879c'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - w, y); ctx.lineTo(x, y - h); ctx.lineTo(x + w, y); ctx.closePath(); ctx.fill();
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,230,160,' + a + ')'; ctx.beginPath(); ctx.arc(x, y - h, 2.5 * s, 0, TAU); ctx.fill(); ctx.restore(); }, 30, 'o'); VX.shard({ x, y, z: 0.05, n: 3, col: '150,130,110' }); VX.smoke({ x, y, z: 3, n: 1, r: 0.12, life: 20, a: 0.3, col: '170,160,140' }); }
  /* r3.547：和弓技能已搬到 115_yumi.js */
  /* r3.545：鐵砲 8 招技能已搬到 117_teppo.js */
  for (const w in U) MV2.U[w] = Object.assign(MV2.U[w] || {}, U[w]);
})();
