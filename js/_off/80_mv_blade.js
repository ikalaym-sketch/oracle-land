/* ==========================================================================
 * 神諭之地 重製版 — 80_mv_blade.js
 * Version : r3.549.0  (2026-12-08)　JS整理⑤：野太刀招式/秘傳/技能資料從80/81/83搬到112
 * 舊版    : r3.548.0  (2026-12-08)　JS整理④：打刀招式/秘傳/技能資料從80/81/83搬到109；補鐵炮秘傳漏帶的小工具
 * 舊版    : r3.34.0  (2026-11-17)
 * 變更    : r3.34.0 新增。野太刀、打刀的 12 招（規格 VFX_SPEC v2.1 第四節）。
 *           野太刀：厚重琥珀刀幕、殘影長、落地裂地＋碎石；出手慢、範圍大。
 *           打刀：鋼白淡藍刀幕、快、斬痕清楚；納刀類為「鍔鳴」小光點後延遲斬痕爆開。
 * 依賴    : 76_vfx、77_moves（G.MV2）。
 * ========================================================================== */
'use strict';
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H; if (!MV2 || !VX) return;
  const NC = { col: '255,205,130', edge: '255,248,225' }, KC = { col: '190,220,255', edge: '255,255,255' };
  const nd = (c, o) => c.slash(Object.assign({ r: 1.45, w: 0.48, sq: 0.45, sw: 7, life: 18, col: NC.col, edge: NC.edge, a0: -2.3, a1: 1.0, trail: 2.6, shat: 10, ew: 1.4, arc: 2.4 }, o));
  const kt = (c, o) => c.slash(Object.assign({ r: 1.2, w: 0.3, sq: 0.45, sw: 4, life: 13, col: KC.col, edge: KC.edge, a0: -2.2, a1: 0.9, trail: 2.2, shat: 7 }, o));
  const crack = (c, dx, r, col) => { const x = c.x + c.f * dx * c.hh; VX.crack({ x, y: c.y, r: r || 1.2, n: 9, col: col || '255,190,110' }); VX.ring({ x, y: c.y, r1: (r || 1.2) * 1.2, life: 16, col: '255,225,170' }); VX.shard({ x, y: c.y, z: 0.05, n: 9, col: '150,130,110' }); VX.smoke({ x, y: c.y, z: 4, n: 5, r: 0.2, life: 34, a: 0.35, col: '160,145,125' }); G.SC.shake = Math.max(G.SC.shake || 0, 5); };
  const mark = c => { c.a.mvx.hit = 1; MV2.onHit(c.a); };
  /* 延遲斬痕：沿直線 n 處依序爆開 */
  function delayLine(c, len, n, gap, m, col) { const x0 = c.x, y0 = c.y, f = c.f, k = c.hh;
    VX.custom((o, ctx) => { const a = 1 - o.t / o.life; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(' + col + ',' + 0.7 * a + ')'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x0, y0 - 0.5 * k); ctx.lineTo(x0 + f * len * k, y0 - 0.5 * k); ctx.stroke(); ctx.restore(); }, gap * n + 6, 'o');
    for (let i = 0; i < n; i++) c.later(gap * (i + 1), () => { const x = x0 + f * (i + 0.5) / n * len * k; VX.cut({ x, y: y0, z: 0.5, ang: (i % 2 ? 0.7 : -0.7), len: 0.9, w: 0.08, col: '255,255,255', glowC: col, life: 14 }); VX.spark({ x, y: y0, z: 0.5 * k, n: 5, spd: 4, col: '255,240,220' });
      c.hit({ shape: 'circle', x, y: y0, r: len / n * 0.75, m: m / n, lv: i === n - 1 ? 'mid' : 'light', kind: 'cut', skip: [] }); }); }
  MV2.delayLine = delayLine;
  /* r3.549：野太刀段已搬到 112_nodachi.js */
  /* r3.548：打刀段已搬到 109_katana.js */
})();
