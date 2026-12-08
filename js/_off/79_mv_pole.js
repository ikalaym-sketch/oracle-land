/* ==========================================================================
 * 神諭之地 重製版 — 79_mv_pole.js
 * Version : r3.551.0  (2026-12-08)　JS整理⑦：長槍招式/秘傳/技能/奧義資料從79/81/82/83搬到116
 * 舊版    : r3.550.0  (2026-12-08)　JS整理⑥：薙刀招式/秘傳資料從79/81搬到113
 * 舊版    : r3.34.0  (2026-11-17)
 * 變更    : r3.34.0 新增。槍、薙刀的 12 招（規格 VFX_SPEC v2.1 第四節）。
 *           槍：直線突刺（錐形光＋槍尖金點＋速度線），刺擊命中＝光點＋貫穿速度線；橫掃用細刀幕。
 *           薙刀：長弧刀幕（青碧）＋風切線，迴旋＝環形刀幕；長柄攻擊範圍大、弧度大。
 * 依賴    : 76_vfx、77_moves（G.MV2）。
 * ========================================================================== */
'use strict';
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H; if (!MV2 || !VX) return;
  const YC = { col: '190,215,255', edge: '255,255,255', tip: '255,225,140' }, NC = { col: '150,235,205', edge: '235,255,248' };
  const th = (c, o) => c.thrust(Object.assign({ len: 1.8, w: 0.22, cy: 0.55, ext: 3, life: 12, col: YC.col, edge: YC.edge, tip: YC.tip, lv: 'light' }, o));
  const ys = (c, o) => c.slash(Object.assign({ r: 1.4, w: 0.18, sq: 0.42, sw: 5, life: 14, col: YC.col, edge: YC.edge, a0: -2.2, a1: 1.0 }, o));
  const ns = (c, o) => { c.slash(Object.assign({ r: 1.5, w: 0.34, sq: 0.42, sw: 6, life: 16, col: NC.col, edge: NC.edge, a0: -2.4, a1: 1.1, arc: 2.6 }, o)); if (o.wind !== false) VX.wind({ x: c.x, y: c.y, r: (o.r || 1.5) * 0.9, n: 4, life: 18, col: '200,255,235', face: c.f, spin: 0.3 }); };
  const ring = (c, o) => c.slash(Object.assign({ a0: -Math.PI, a1: Math.PI * 1.05, sq: 0.4, sw: 8, life: 18, trail: 4, shape: 'circle', hr: (o.r || 1.3) + 0.15 }, o));
  const mark = c => { c.a.mvx.hit = 1; MV2.onHit(c.a); };
  /* r3.551：長槍段已搬到 116_yari_fx.js */
  /* r3.550：薙刀段已搬到 113_naginata.js */
  /* 落葉、燕形光 */
  function leaves(c, n) { const s = G.SC.depth(H.y), k = G.HERO_H * s; for (let i = 0; i < n; i++) { const x0 = c.x + c.f * (Math.random() * 1.4) * k, z0 = (0.3 + Math.random() * 0.9) * k, vx = c.f * (0.5 + Math.random() * 1.5) * s, ph = Math.random() * 6;
      VX.custom((o, ctx) => { const q = o.t / o.life, x = x0 + vx * o.t, z = z0 - o.t * 0.6 * s + Math.sin(o.t * 0.2 + ph) * 4 * s; ctx.save(); ctx.translate(x, c.y - Math.max(0, z)); ctx.rotate(o.t * 0.15 + ph); ctx.globalAlpha = 1 - q; ctx.fillStyle = i % 2 ? '#8fd9a8' : '#c9e88a';
        ctx.beginPath(); ctx.ellipse(0, 0, 4 * s, 1.8 * s, 0, 0, 6.283); ctx.fill(); ctx.restore(); }, 30 + (i % 3) * 6, 'o'); } }
  function swallow(c, n) { const s = G.SC.depth(H.y), k = G.HERO_H * s; for (let i = 0; i < n; i++) { const x0 = c.x, f = c.f;
      VX.custom((o, ctx) => { const q = o.t / o.life, x = x0 + f * q * 2.2 * k, y = c.y - (0.7 + Math.sin(q * 3.14) * 0.3) * k; ctx.save(); ctx.translate(x, y); ctx.scale(f, 1); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(220,255,245,' + (1 - q) + ')';
        ctx.beginPath(); ctx.moveTo(10 * s, 0); ctx.quadraticCurveTo(-2 * s, -3 * s, -10 * s, -9 * s); ctx.quadraticCurveTo(-4 * s, -1 * s, -6 * s, 0); ctx.quadraticCurveTo(-4 * s, 1 * s, -10 * s, 9 * s); ctx.quadraticCurveTo(-2 * s, 3 * s, 10 * s, 0); ctx.fill(); ctx.restore(); }, 16, 'o'); } }
  MV2.leaves = leaves; MV2.swallow = swallow;
})();
