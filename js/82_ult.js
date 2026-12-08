/* ==========================================================================
 * 神諭之地 重製版 — 82_ult.js
 * Version : r3.546.0  (2026-12-08)　JS整理②：鐵炮奧義百連發從82搬到117
 * 舊版    : r3.534.0  (2026-12-06)　鐵炮：秘傳無屬性、奧義分身同主角、鐵砲足輕、常駐大筒
 * 舊版    : r3.530.0  (2026-12-06)　和弓重整：移除四特技；三連矢改破壞矢、追魂矢改蓄力擊退→後跳→多支追魂矢、爆裂矢補 Lv7/10；12 招重做＋Lv3/Lv5＋說明；奧義落箭加倍；薙刀技能說明不再亂跳；金戒指分身出手補上刀光
 * 舊版    : r3.88.0  (2026-11-25)　r3.88.0：百連發 Lv5 最後一斉射擊拿掉橫向光束與白閃（保留齊射槍火、震動、直線傷害）
 * 舊版    : r3.37.0  (2026-11-17)　r3.37.0：槍火、光柱、法陣、爆炸改第二代素材；r3.36.0：龍牙改回光龍（84 glowDragon，不填色不描邊、加龍尾／四爪／鱗光），主角只衝 4 身高、龍自己飛；百連發改鐵砲隊幻影輪流齊射；天穹萬矢改素材箭＋光法陣，Lv5 每箭光柱
 * 舊版    : r3.35.0、r3.34.0
 * 變更    : r3.34.0 新增。奧義重做（規格 VFX_SPEC v2.1 第一節品質標準）：槍「龍牙」、鐵砲「百連發」、和弓「天穹萬矢」。
 *           取代原本 ChatGPT 序列圖特效；傷害倍率沿用技能表（W.mult），各段 m 為相對倍率。進化／極意：Lv3 起強化、Lv5 收尾爆發。
 * 依賴    : 76_vfx、77_moves（MV2.U、begin）、81_hiden（MV2.fall／intro／ghostAt）。
 * ========================================================================== */
'use strict';
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H, SC = G.SC, W = G.WPN, HH = () => G.HERO_H, S = y => SC.depth(y); if (!MV2 || !VX) return;
  const TAU = 6.2832, rnd = (a, b) => a + Math.random() * (b - a), big = (c, o) => c.hit(Object.assign({ lv: 'hiden' }, o));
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
  /* ---------- 和弓・天穹萬矢：射箭上天 → 目標地面展開光法陣 → 4 秒箭雨（素材箭斜落插地）；Lv5：每一箭都是光柱 ---------- */
  const tenkyu = { n: '天穹萬矢', T: 250, run(c, t) { const m = c.a.mvx, lv = m.lv || 1, k = c.hh;
      if (t === 1) { MV2.intro(c, '255,225,150', 250); const e = MV2.near(c, 8); m.p = e ? [e.x, e.y] : [c.x + c.f * 3 * k, c.y]; }
      if (t === 6) { c.muzzle(); c.shoot('bigarrow', { m: 0, ang: -1.3, spd: 0.9, range: 6, trail: 10, col: '255,230,160' }); }
      if (t === 14) { const [px, py] = m.p; VX.sigil({ x: px, y: py, r: 3.2, big: 1, life: 236, a: 0.38 }); VX.sigil({ x: px, y: py, r: 1.4, kind: 'raiden', life: 236, a: 0.3 });
        VX.custom((o, ctx) => { const a = Math.sin(Math.min(1, o.t / o.life) * 3.14); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(0, 0, 0, ctx.canvas.height * 0.5); g.addColorStop(0, 'rgba(255,215,140,' + 0.35 * a + ')'); g.addColorStop(1, 'rgba(255,215,140,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height * 0.5); ctx.restore(); }, 230, 'o'); }
      const n = lv >= 3 ? 72 : 48, T0 = 24, T1 = 240,   /* r3.530.0：落下的箭加倍 */ gap = Math.max(2, Math.floor((T1 - T0) / n));
      if (t >= T0 && t < T1 && (t - T0) % gap === 0) { const [px, py] = m.p, es = G.E.filter(e => e.st !== 'dead' && e.hp > 0 && Math.hypot(e.x - px, (e.y - py) * 1.6) < 3.2 * k), e = es.length && Math.random() < 0.65 ? es[Math.floor(Math.random() * es.length)] : null;
        const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * 3 * k, [x, y] = e ? [e.x + rnd(-0.25, 0.25) * k, e.y] : [px + Math.cos(a) * r, py + Math.sin(a) * r * 0.4];
        if (SC.walkable(x, y)) MV2.fallArrow(c, x, y, { col: '255,230,160', h: rnd(4.5, 6), dx: -c.f * rnd(0.6, 1.1), life: 12, r: 0.75, m: lv >= 5 ? 0.6 : 0.5, pillar: lv >= 5 }); } } };
  MV2.U.yari = { ultimate_ryuga: ryuga }; MV2.U.yumi = { ultimate_tenkyu: tenkyu };   /* r3.546：鐵砲百連發已搬到 117_teppo.js */
})();
