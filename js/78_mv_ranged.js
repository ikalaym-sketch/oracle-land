/* ==========================================================================
 * 神諭之地 重製版 — 78_mv_ranged.js
 * Version : r3.547.0  (2026-12-08)　JS整理③：和弓招式/秘傳/技能/奧義資料從78/81/82/83搬到115
 * 舊版    : r3.545.0  (2026-12-08)　JS整理①：鐵炮招式/秘傳/技能資料從78/81/83搬到117
 * 舊版    : r3.34.0  (2026-11-17)
 * 變更    : r3.34.0 新增。鐵砲、和弓的 12 招（規格 VFX_SPEC v2.1 第四節）。
 *           鐵砲：槍口火光＋火花＋煙、曳光子彈、彈殼、命中火星；連發時煙越疊越多。
 *           和弓：程式畫的箭（箭身、箭頭、箭羽）＋殘影、弦光、命中插箭；追蹤箭為藍色彎曲尾。
 *           def：n 名稱、cat 起／連／收／架、T 總格數、cx 可接下一段的格、run(c, t) 時間軸、counter(c, e) 架勢反擊、noHit 不需命中也算數。
 *           r3.547 起：鐵砲資料在 117_teppo、和弓資料在 115_yumi；本檔只剩共用小工具 MV2.near（找最近敵人）、MV2.mark（記命中）。
 * 依賴    : 76_vfx（G.VX）、77_moves（G.MV2.reg、執行環境 c）。
 * ========================================================================== */
'use strict';
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H, HH = () => G.HERO_H, S = y => G.SC.depth(y); if (!MV2 || !VX) return;
  const mark = c => { c.a.mvx.hit = 1; MV2.onHit(c.a); };   // 不需命中的招式（裝填、穩神…）也算數
  /* r3.545：鐵砲 12 招的資料已搬到 117_teppo.js（最前面一段） */
  /* r3.547：和弓 12 招已搬到 115_yumi.js */
  function near(c, rng) { let b = null, bd = 1e9; for (const e of G.E) { if (e.st === 'dead' || e.hp <= 0 || e.delay > 0) continue; const dx = (e.x - H.x) * c.f; if (dx < -20) continue; const d = Math.hypot(e.x - H.x, (e.y - H.y) * 1.6); if (d < rng * HH() * S(H.y) && d < bd) { bd = d; b = e; } } return b; }
  MV2.near = near; MV2.mark = mark;
})();
