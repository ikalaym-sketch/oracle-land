/* ==========================================================================
 * 神諭之地 重製版 — 78_mv_ranged.js
 * Version : r3.552.0  (2026-12-08)　JS整理⑧：停用 79/80/82（內容已全部搬走），共用小工具集中到 78
 * 舊版    : r3.547.0  (2026-12-08)　JS整理③：和弓招式/秘傳/技能/奧義資料從78/81/82/83搬到115
 * 舊版    : r3.545.0  (2026-12-08)　JS整理①：鐵炮招式/秘傳/技能資料從78/81/83搬到117
 * 舊版    : r3.34.0  (2026-11-17)
 * 變更    : r3.34.0 新增。鐵砲、和弓的 12 招（規格 VFX_SPEC v2.1 第四節）。
 *           鐵砲：槍口火光＋火花＋煙、曳光子彈、彈殼、命中火星；連發時煙越疊越多。
 *           和弓：程式畫的箭（箭身、箭頭、箭羽）＋殘影、弦光、命中插箭；追蹤箭為藍色彎曲尾。
 *           def：n 名稱、cat 起／連／收／架、T 總格數、cx 可接下一段的格、run(c, t) 時間軸、counter(c, e) 架勢反擊、noHit 不需命中也算數。
 *           r3.547 起：各武器招式資料都在各武器檔；本檔只剩共用小工具 MV2.near（找最近敵人）、MV2.mark（記命中）、MV2.delayLine（延遲斬痕）、MV2.leaves／swallow（落葉、燕形光；113 會換成新版）。
 * 依賴    : 76_vfx（G.VX）、77_moves（G.MV2.reg、執行環境 c）。
 * ========================================================================== */
'use strict';
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H, HH = () => G.HERO_H, S = y => G.SC.depth(y); if (!MV2 || !VX) return;
  const mark = c => { c.a.mvx.hit = 1; MV2.onHit(c.a); };   // 不需命中的招式（裝填、穩神…）也算數
  /* r3.545：鐵砲 12 招的資料已搬到 117_teppo.js（最前面一段） */
  /* r3.547：和弓 12 招已搬到 115_yumi.js */
  function near(c, rng) { let b = null, bd = 1e9; for (const e of G.E) { if (e.st === 'dead' || e.hp <= 0 || e.delay > 0) continue; const dx = (e.x - H.x) * c.f; if (dx < -20) continue; const d = Math.hypot(e.x - H.x, (e.y - H.y) * 1.6); if (d < rng * HH() * S(H.y) && d < bd) { bd = d; b = e; } } return b; }
  /* ---- r3.552：原 80_mv_blade 的延遲斬痕、原 79_mv_pole 的落葉／燕形光（逐字搬來；79、80、82 已無內容，停用） ---- */
  /* 延遲斬痕：沿直線 n 處依序爆開 */
  function delayLine(c, len, n, gap, m, col) { const x0 = c.x, y0 = c.y, f = c.f, k = c.hh;
    VX.custom((o, ctx) => { const a = 1 - o.t / o.life; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(' + col + ',' + 0.7 * a + ')'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x0, y0 - 0.5 * k); ctx.lineTo(x0 + f * len * k, y0 - 0.5 * k); ctx.stroke(); ctx.restore(); }, gap * n + 6, 'o');
    for (let i = 0; i < n; i++) c.later(gap * (i + 1), () => { const x = x0 + f * (i + 0.5) / n * len * k; VX.cut({ x, y: y0, z: 0.5, ang: (i % 2 ? 0.7 : -0.7), len: 0.9, w: 0.08, col: '255,255,255', glowC: col, life: 14 }); VX.spark({ x, y: y0, z: 0.5 * k, n: 5, spd: 4, col: '255,240,220' });
      c.hit({ shape: 'circle', x, y: y0, r: len / n * 0.75, m: m / n, lv: i === n - 1 ? 'mid' : 'light', kind: 'cut', skip: [] }); }); }
  MV2.delayLine = delayLine;
  /* 落葉、燕形光 */
  function leaves(c, n) { const s = G.SC.depth(H.y), k = G.HERO_H * s; for (let i = 0; i < n; i++) { const x0 = c.x + c.f * (Math.random() * 1.4) * k, z0 = (0.3 + Math.random() * 0.9) * k, vx = c.f * (0.5 + Math.random() * 1.5) * s, ph = Math.random() * 6;
      VX.custom((o, ctx) => { const q = o.t / o.life, x = x0 + vx * o.t, z = z0 - o.t * 0.6 * s + Math.sin(o.t * 0.2 + ph) * 4 * s; ctx.save(); ctx.translate(x, c.y - Math.max(0, z)); ctx.rotate(o.t * 0.15 + ph); ctx.globalAlpha = 1 - q; ctx.fillStyle = i % 2 ? '#8fd9a8' : '#c9e88a';
        ctx.beginPath(); ctx.ellipse(0, 0, 4 * s, 1.8 * s, 0, 0, 6.283); ctx.fill(); ctx.restore(); }, 30 + (i % 3) * 6, 'o'); } }
  function swallow(c, n) { const s = G.SC.depth(H.y), k = G.HERO_H * s; for (let i = 0; i < n; i++) { const x0 = c.x, f = c.f;
      VX.custom((o, ctx) => { const q = o.t / o.life, x = x0 + f * q * 2.2 * k, y = c.y - (0.7 + Math.sin(q * 3.14) * 0.3) * k; ctx.save(); ctx.translate(x, y); ctx.scale(f, 1); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(220,255,245,' + (1 - q) + ')';
        ctx.beginPath(); ctx.moveTo(10 * s, 0); ctx.quadraticCurveTo(-2 * s, -3 * s, -10 * s, -9 * s); ctx.quadraticCurveTo(-4 * s, -1 * s, -6 * s, 0); ctx.quadraticCurveTo(-4 * s, 1 * s, -10 * s, 9 * s); ctx.quadraticCurveTo(-2 * s, 3 * s, 10 * s, 0); ctx.fill(); ctx.restore(); }, 16, 'o'); } }
  MV2.leaves = leaves; MV2.swallow = swallow;
  MV2.near = near; MV2.mark = mark;
})();
