/* ==========================================================================
 * 神諭之地 重製版 — 81_hiden.js
 * Version : r3.551.0  (2026-12-08)　JS整理⑦：長槍招式/秘傳/技能/奧義資料從79/81/82/83搬到116
 * 舊版    : r3.550.0  (2026-12-08)　JS整理⑥：薙刀招式/秘傳資料從79/81搬到113
 * 舊版    : r3.549.0  (2026-12-08)　JS整理⑤：野太刀招式/秘傳/技能資料從80/81/83搬到112
 * 舊版    : r3.548.0  (2026-12-08)　JS整理④：打刀招式/秘傳/技能資料從80/81/83搬到109；補鐵炮秘傳漏帶的小工具
 * 舊版    : r3.547.0  (2026-12-08)　JS整理③：和弓招式/秘傳/技能/奧義資料從78/81/82/83搬到115
 * 舊版    : r3.545.0  (2026-12-08)　JS整理①：鐵炮招式/秘傳/技能資料從78/81/83搬到117
 * 變更    : r3.34.0 新增。秘傳連技 30 招（每把武器 5 招；規格 VFX_SPEC v2.1 第三、四節）。
 *           共通演出：背景壓暗、主角光暈 → 主體（瞬移／分身／巨型刀幕／箭雨…）→ 命中定格（hitstop 10～18）＋震動 → 餘韻（碎光、煙、裂地）。
 *           每招：id、n 名稱、seq 三招順序、hint 提示文字、clip 動作圖、T 總格數、run(c, t)。命中強度一律 'hiden'。
 * 依賴    : 76_vfx、77_moves（G.MV2.hiden、執行環境 c）、78–80（共用小工具 MV2.near／delayLine／leaves／swallow）。
 * ========================================================================== */
'use strict';
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H, SC = G.SC, HH = () => G.HERO_H, S = y => SC.depth(y); if (!MV2 || !VX) return;
  const TAU = 6.2832, rnd = (a, b) => a + Math.random() * (b - a);
  /* ---------- 共用 ---------- */
  const tgt = (c, r) => MV2.near(c, r || 10) || null;
  const ptAhead = (c, d) => [c.x + c.f * d * c.hh, c.y];
  const tp = (x, y) => { if (SC.walkable(x, y)) { H.x = x; H.y = y; } else { const p = SC.snap && SC.snap(x, y, 'walk', 120); if (p) { H.x = p[0]; H.y = p[1]; } } };
  function intro(c, col, T) { VX.dim(T || 60, 0.5); VX.glow({ x: c.x, y: c.y, z: 0.6, r: 1.0, col, life: 14 }); VX.ring({ x: c.x, y: c.y, r1: 1.4, life: 16, col }); G.SC.shake = 3; }
  const big = (c, o) => c.hit(Object.assign({ lv: 'hiden' }, o));
  const ghostAt = (x, y, face, life, alpha) => { const u = G.WPN.unit && G.WPN.unit(), fr = G.heroFrame && G.heroFrame(); if (u && fr) G.FX.push({ k: 'ghost', u: u.key, fr, x, y, face, s: S(y) * G.WPN.actK(H.act && H.act.name), t: 0, life: life || 16 }); };
  /* 巨型垂直刀幕＋光柱＋裂地 */
  function giantChop(c, x, y, col, r) { VX.ribbon({ x, y, face: c.f, a0: -2.0, a1: 0.9, sq: 1, r: r || 2.2, w: 0.75, cy: (r || 2.2) * 0.6, sw: 4, life: 22, col, edge: '255,255,255', trail: 2.6, shat: 16, ew: 2 });
    c.later(3, () => { VX.beam({ x: x + c.f * 0.6 * c.hh, y, w: 0.35, h: 4, life: 18, col }); VX.crack({ x: x + c.f * 0.6 * c.hh, y, r: 1.8, n: 12, col }); VX.ring({ x: x + c.f * 0.6 * c.hh, y, r1: 2.2, life: 20, col: '255,240,220' }); VX.shard({ x: x + c.f * 0.6 * c.hh, y, z: 0.05, n: 14, col: '150,130,110' }); VX.flash(2); G.SC.shake = 8; }); }
  /* 天上落下的東西（流星箭、流星槍）：從 (x+dx, 高 h) 斜落到 (x, y) */
  function fall(c, x, y, o) { const life = o.life || 14, dx = (o.dx || -1.2) * c.hh, h = (o.h || 5) * c.hh, s = S(y);
    VX.custom((q, ctx) => { const u = Math.min(1, q.t / life), px = x + dx * (1 - u), pz = h * (1 - u), ang = Math.atan2(h, -dx); ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const L = (o.len || 1.4) * c.hh, g = ctx.createLinearGradient(px, y - pz, px - Math.cos(ang) * L * Math.sign(-dx || 1), y - pz - Math.sin(ang) * L); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(' + o.col + ',.8)'); g.addColorStop(1, 'rgba(' + o.col + ',0)');
      ctx.strokeStyle = g; ctx.lineWidth = (o.w || 3) * s; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(px, y - pz); ctx.lineTo(px - (dx / Math.hypot(dx, h)) * L, y - pz - (h / Math.hypot(dx, h)) * L); ctx.stroke();
      if (o.arrow) { ctx.globalCompositeOperation = 'source-over'; ctx.translate(px, y - pz); ctx.rotate(Math.atan2(h, -dx)); VX.arrowShape(c.hh * (o.big ? 1.2 : 0.55), c.hh * (o.big ? 0.04 : 0.018), o.col, !!o.big); }
      ctx.restore(); }, life, 'o');
    c.later(life, () => { VX.glow({ x, y, z: 0.1, r: o.big ? 1.2 : 0.6, col: o.col, life: 10 }); VX.ring({ x, y, r1: o.big ? 2.0 : 0.8, life: 14, col: o.col }); VX.smoke({ x, y, n: o.big ? 4 : 2, r: 0.15, life: 26, a: 0.3, col: '170,160,150' }); if (o.big) VX.crack({ x, y, r: 1.4, n: 10, col: o.col });
      big(c, { shape: 'circle', x, y, r: o.r || 0.8, m: o.m || 0.5, kind: o.arrow ? 'arrow' : 'blunt', col: o.col }); if (o.on) o.on(x, y); }); }
  /* 分身（停在定點的主角殘影，帶顏色光暈） */
  function clone(c, x, y, face, life, col) { ghostAt(x, y, face, life); VX.glow({ x, y, z: 0.6, r: 0.7, col, life: Math.min(life, 18) }); }
  const D = {};
  for (const w of ['katana', 'nodachi', 'naginata', 'yari', 'yumi', 'teppo']) if (!(w in MV2.HD)) MV2.HD[w] = undefined;   /* r3.548：秘傳已分到各武器檔，先佔好原本的武器順序（94_gojo 依這個順序掉秘傳提示） */
  /* r3.548：打刀段已搬到 109_katana.js */
  /* r3.549：野太刀段已搬到 112_nodachi.js */
  /* r3.550：薙刀段已搬到 113_naginata.js */
  /* r3.551：長槍段已搬到 116_yari_fx.js */
  /* r3.547：和弓 5 招秘傳已搬到 115_yumi.js */
  /* r3.545：鐵砲 5 招秘傳已搬到 117_teppo.js */
  for (const w in D) MV2.hiden(w, D[w]);
  MV2.fall = fall; MV2.intro = intro; MV2.ghostAt = ghostAt; MV2.tp = tp;
})();
