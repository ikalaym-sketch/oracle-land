/* ==========================================================================
 * 神諭之地 — 91_pfx.js
 * 版本    : r3.881.0  (2027-01-01)　圖集改用顯示卡直接讀的壓縮圖（記憶體約一半以下、手機不必解圖），修正換地圖後顯示卡記憶體沒放掉；縮小備份真的縮小畫時才做；弓、鎚追蹤；人物光；任務三波、妖怪依章節；人物不走進牆後、NPC 站位
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 夥伴招式特效
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *            900　91_pfx
 *           1180　120_pfx2
 *           1570　171_art2
 * ========================================================================== */

/* ■ 91_pfx
 * 說明    : 8 位夥伴招式特效重做（原本素材包特效太小、太淡，幾乎看不到）。
 *           ・不改招式數值與判定，只在每個事件結算時（G.PEV.run）疊一層看得清楚的特效；原素材特效保留在底下。
 *           ・每位夥伴一套色系與手法：
 *             白丸＝石色土黃（地裂、塵環、碎石）　颯＝青白風（風箭拖尾、風環）　葛葉＝狐火藍＋紙符（陰陽法陣、狐火）
 *             茨木＝鬼火赤（火爆、燃燒地面、重擊地裂）　汐音＝潮青（水波、水珠回復、霜環）　源賴光＝鋼白藍（刀幕弧光）
 *             建御雷＝雷金白（落雷、雷紋法陣）　役小角＝靈紫綠（役靈光球、法陣）
 *           ・事件對應：近擊＝命中閃光＋（刀系）刀幕；範圍／地面＝地裂＋塵環；投射＝依夥伴畫箭／水珠／紙符／靈光（含拖尾）；
 *             護擋＝主角腳下守護環＋盾光；嘲諷＝紅色脈衝環；標記＝準星；自身強化＝氣環；回復＝綠光柱＋上升水珠；淨化＝神社法陣；
 *             區域（守印／縛印／霜環／風路／加速）＝對應法陣持續到區域結束。
 *           ・大連攜（grandCombo／A6／B6）：畫面短暫壓暗＋夥伴專屬終結演出（白丸大地裂、颯光柱箭雨、葛葉六芒狐火陣、茨木炎柱、
 *             汐音大潮環、賴光十字斬光、建御雷天雷、役小角役靈陣）。
 * 依賴    : 50_party_kit（G.PEV.run／G.PKIT／G.PARTY.proj、zones）、76_vfx／84_fxkit／86_fx2（VX.*）。
 */
G.MOD(900, '91_pfx', (function () {
  'use strict';
  const PY = G.PARTY, PEV = G.PEV, VX = G.VX, H = G.H, HH = G.FN.hh, S = G.FN.depth, ctx = G.ctx, TAU = 6.2832;
  if (!PY || !PEV || !VX) return;
  const rnd = G.FN.rnd;
  const PAL = G.DATA['91_pfx'].PAL;
  const BIG = new Set(['grandCombo', 'A6', 'B6']);
  const sidOf = c => (c && c.sid) || '';
  const tgOf = (P, c) => { const e = c && c.tg && c.tg.st !== 'dead' ? c.tg : P.tg; return e && e.st !== 'dead' ? e : null; };

  /* ---------- 事件特效 ---------- */
  function onHit(P, ev, c) { const K = PAL[P.id]; if (!K) return; const e = tgOf(P, c), big = ev.big || BIG.has(sidOf(c));
    const x = ev.ranged && e ? e.x : e && Math.abs(e.x - P.x) < HH() * 2.5 ? e.x : P.x + P.face * HH() * 0.9, y = ev.ranged && e ? e.y : e ? e.y : P.y;
    if (K.blade) VX.ribbon && VX.ribbon({ x: P.x, y: P.y, face: P.face, r: big ? 1.6 : 1.15, w: big ? 0.5 : 0.32, sq: 0.55, rot: rnd(-0.25, 0.25), a0: -2.2, a1: 1.0, sw: 5, life: 14, col: K.c, edge: K.c2, trail: 2.4, shat: big ? 10 : 5 });
    if (e) VX.impact && VX.impact(e, big ? 'heavy' : 'mid', K.kind, 0, K.c);
    if (ev.r || ev.ground || ev.lane) { const r = Math.max(0.8, (ev.r || 100) / HH()) * 0.75;
      if (ev.lane) VX.streak && VX.streak({ x: P.x, y: P.y, face: P.face, len: (ev.r || 200) / HH(), n: 8, life: 12, col: K.c, cy: 0.5 });
      else { VX.ring && VX.ring({ x, y, r1: r * 1.3, life: 18, col: K.c, lw: 0.1 }); if (K.ground || K.fire || big) VX.crack && VX.crack({ x, y, r: Math.min(1.4, r) });
        if (K.fire) VX.burn2 && VX.burn2({ x, y, r: r * 0.8, life: 60 }); if (K.wind) VX.wind && VX.wind({ x, y, r, n: 5, life: 18, col: K.c, face: P.face, spin: 0.4 });
        if (K.thunder) { VX.bolt && VX.bolt({ x0: x, y0: y - HH() * 5, x1: x, y1: y, col: K.c, life: 14, w: 3.5 }); VX.sigil && VX.sigil({ x, y, kind: 'raiden', r: r, life: 26 }); }
        if (K.sigil && big) VX.sigil && VX.sigil({ x, y, kind: K.sigil, r: r * 1.1, life: 30 });
        if (K.water) VX.wind && VX.wind({ x, y, r, n: 4, life: 20, col: K.c, face: P.face, spin: 0.25 }); } }
    else if (K.thunder && ev.ranged && e) VX.bolt && VX.bolt({ x0: e.x, y0: e.y - HH() * 4.5, x1: e.x, y1: e.y, col: K.c, life: 12, w: 2.6 });
    else if (K.fire && e) VX.glow && VX.glow({ x: e.x, y: e.y, z: 0.6, r: 0.5, col: K.c, life: 10 });
    if (ev.dash) VX.streak && VX.streak({ x: P.x, y: P.y, face: P.face, len: 1.2, n: 5, life: 8, col: K.c, cy: 0.55 });
    if (big) G.SC.shake = Math.max(G.SC.shake || 0, 5); }
  /* r3.43.0：護擋改成「石獅結界」——半透明光罩（漸層、上緣高光、上升光點）＋腳下柔光，取代細線橢圓與 UI 圓環 */
  /* r3.49.0：同時只留一個光罩（重複觸發只延長時間，不疊加變成實心亮塊）；拿掉上緣實線高光 */
  function shield(K, dur) { const T = Math.max(30, dur | 0), L = (VX.L || []).filter(o => o.shd && o.t < o.life); if (L.length) { for (const o of L) o.life = Math.max(o.life, o.t + T); return; }
    VX.custom((o, c) => { const s = S(H.y), h = HH() * s, a = Math.min(1, o.t / 8, (o.life - o.t) / 16), rx = h * 0.8, ry = rx * 0.3; c.save(); c.globalCompositeOperation = 'lighter';
      c.translate(H.x, H.y); c.scale(1, ry / rx); const g = c.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, 'rgba(' + K.c + ',' + 0.32 * a + ')'); g.addColorStop(0.7, 'rgba(' + K.c + ',' + 0.14 * a + ')'); g.addColorStop(1, 'rgba(' + K.c + ',0)');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, TAU); c.fill();   // r3.104.2：拿掉繞圈的菱形小點
      c.restore(); }, T, 'g', { shd: 1 });
    VX.custom((o, c) => { const s = S(H.y), h = HH() * s, k = Math.min(1, 0.6 + o.t / 20), a = Math.min(1, o.t / 8, (o.life - o.t) / 16), rx = h * 0.6 * k, ry = h * 0.78 * k, cy = H.y - h * 0.52;
      if (G.SHFX) { G.SHFX.dome(c, H.x, cy, rx, ry, K.c, K.c2, o.t, a, null); return; }   // r3.104.2：改用 132 護罩（柔邊、氣流、無外框線）
      c.save(); c.globalCompositeOperation = 'lighter'; c.translate(H.x, cy); c.scale(1, ry / rx);
      const g = c.createRadialGradient(0, 0, rx * 0.55, 0, 0, rx); g.addColorStop(0, 'rgba(' + K.c + ',0)'); g.addColorStop(0.85, 'rgba(' + K.c + ',' + 0.16 * a + ')'); g.addColorStop(1, 'rgba(' + K.c + ',0)');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, TAU); c.fill();
      const sw = ((o.t * 1.6) % (rx * 2.6)) - rx * 1.3, b = c.createLinearGradient(0, sw - rx * 0.25, 0, sw + rx * 0.25); b.addColorStop(0, 'rgba(' + K.c2 + ',0)'); b.addColorStop(0.5, 'rgba(' + K.c2 + ',' + 0.12 * a + ')'); b.addColorStop(1, 'rgba(' + K.c2 + ',0)');
      c.fillStyle = b; c.beginPath(); c.arc(0, 0, rx * 0.97, 0, TAU); c.fill();
      if (o.t < 10) { c.strokeStyle = 'rgba(255,255,255,' + 0.5 * (1 - o.t / 10) + ')'; c.lineWidth = 2 * s; c.beginPath(); c.arc(0, 0, rx, 0, TAU); c.stroke(); }
      c.restore(); c.save(); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 5; i++) { const q = ((o.t + i * 23) % 70) / 70, x = H.x + Math.sin(i * 2.3 + o.t * 0.03) * rx * 0.6, y = H.y - h * 0.05 - q * h * 1.2; c.fillStyle = 'rgba(' + K.c2 + ',' + 0.6 * a * Math.sin(q * Math.PI) + ')'; c.beginPath(); c.arc(x, y, 1.8 * s, 0, TAU); c.fill(); }
      c.restore(); }, T, 'o', { shd: 1 }); }
  G.PFX_SHIELD = shield;
  function onGuard(P, ev) { shield(PAL[P.id] || PAL.shiro, Math.round((ev.dur || 3) * 60)); }
  function onTaunt(P, ev) { for (let i = 0; i < 2; i++) VX.ring && VX.ring({ x: P.x, y: P.y, r1: (ev.r || 200) / HH(), life: 22, d: i * 8, col: '255,90,70', lw: 0.08 }); }
  function onMark(P, ev, c) { const e = tgOf(P, c); if (e) VX.s2 && VX.s2('fx_mark', { fx: () => [e.x, e.y], z: (e.ratio || 1) * 0.6, k: 0.8, life: 20, hold: Math.round((ev.dur || 6) * 60) - 20, add: 1 }); }
  function onSelf(P, ev) { const K = PAL[P.id]; VX.ring && VX.ring({ x: P.x, y: P.y, r1: 1.0, life: 16, col: K ? K.c : '255,255,255', lw: 0.09 }); VX.glow && VX.glow({ x: P.x, y: P.y, z: 0.6, r: 0.7, col: K ? K.c : '255,255,255', life: 14 }); }
  function onHeal(P, ev) { const H = G.PARTY && G.PARTY.healTarget ? G.PARTY.healTarget() : G.H, s = S(H.y); VX.pillar && VX.pillar({ x: H.x, y: H.y, h: 2.2, wk: 0.5 });   /* r3.596.0：畫在被補的人身上 */
    for (let i = 0; i < 8; i++) { const ox = rnd(-0.4, 0.4), d = i * 3; VX.custom((o, c) => { const q = o.t / o.life, h = HH() * s; c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(150,255,200,' + (1 - q) + ')'; c.beginPath(); c.arc(H.x + ox * h, H.y - h * (0.2 + q * 1.2), 2.5 + 2 * (1 - q), 0, TAU); c.fill(); c.restore(); }, 40, 'o', { d }); }
    VX.glow && VX.glow({ x: H.x, y: H.y, z: 0.6, r: 0.7, col: '150,255,200', life: 24 }); }   // r3.43.0：拿掉 UI 圓環
  function onCleanse() { VX.sigil && VX.sigil({ x: H.x, y: H.y, kind: 'shrine', r: 0.9, life: 40 }); VX.glow && VX.glow({ x: H.x, y: H.y, z: 0.6, r: 0.6, col: '255,250,220', life: 16 }); }
  function onZone(P, ev, c) { const Z = PY.zones[PY.zones.length - 1]; if (!Z || Z.P !== P) return; const K = PAL[P.id] || PAL.kuzuha, r = (Z.r || 90) / HH(), life = Z.life;
    const kind = Z.z === 'ward' ? 'shrine' : Z.z === 'bind' ? 'onmyo' : Z.z === 'frost' ? null : Z.z === 'haste' ? 'shrine' : null;
    if (kind) VX.sigil && VX.sigil({ x: Z.x, y: Z.y, kind, r: r * 1.15, life, a: 0.55 });
    if (Z.z === 'frost') { VX.ring && VX.ring({ x: Z.x, y: Z.y, r1: r * 1.3, life: 30, col: '170,230,255', lw: 0.12 }); VX.custom((o, cx) => { const s = S(Z.y), a = Math.min(1, o.t / 10, (o.life - o.t) / 20); cx.save(); cx.globalCompositeOperation = 'lighter'; cx.fillStyle = 'rgba(170,230,255,' + 0.18 * a + ')'; cx.beginPath(); cx.ellipse(Z.x, Z.y, Z.r * s, Z.r * s * 0.42, 0, 0, TAU); cx.fill(); cx.restore(); }, life, 'g'); }
    if (Z.z === 'lane' || Z.z === 'tether') VX.wind && VX.wind({ x: Z.x, y: Z.y, r: r, n: 6, life: Math.min(life, 60), col: K.c, face: P.face, spin: 0.5 });
    if (ev.m) G.SC.shake = Math.max(G.SC.shake || 0, 4); }
  /* ---------- 大連攜：夥伴專屬終結演出 ---------- */
  function finale(P, c) { const K = PAL[P.id]; if (!K) return; const e = tgOf(P, c), x = e ? e.x : P.x + P.face * HH() * 1.5, y = e ? e.y : P.y; VX.dimA = 0.35; VX.dimT = 24;
    if (P.id === 'shiro') { VX.crack && VX.crack({ x, y, r: 1.6 }); VX.debris2 && VX.debris2({ x, y, n: 10 }); VX.ring && VX.ring({ x, y, r1: 2.4, life: 24, col: K.c, lw: 0.14 }); }
    else if (P.id === 'hayate') { for (let i = 0; i < 5; i++) G.STORY.later(i * 6, () => VX.pillar && VX.pillar({ x: x + rnd(-60, 60), y: y + rnd(-20, 20), h: 4, wk: 0.6 })); VX.wind && VX.wind({ x, y, r: 2, n: 8, life: 30, col: K.c, face: 1, spin: 0.6 }); }
    else if (P.id === 'kuzuha') { VX.sigil && VX.sigil({ x, y, kind: 'onmyo', r: 2.2, life: 60 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; VX.glow && VX.glow({ x: x + Math.cos(a) * HH() * 1.6, y: y + Math.sin(a) * HH() * 0.6, z: 0.5, r: 0.4, col: '120,170,255', life: 40 }); } }
    else if (P.id === 'ibaraki') { VX.blast && VX.blast({ x, y, r: 1.6 }); VX.burn2 && VX.burn2({ x, y, r: 1.4, life: 90 }); VX.pillar && VX.pillar({ x, y, h: 4, wk: 1.2 }); }
    else if (P.id === 'shion') { for (let i = 0; i < 3; i++) VX.ring && VX.ring({ x: H.x, y: H.y, r1: 1.6 + i * 0.6, life: 26, d: i * 6, col: K.c, lw: 0.12 }); VX.wind && VX.wind({ x: H.x, y: H.y, r: 2, n: 8, life: 30, col: K.c, face: 1, spin: 0.3 }); }
    else if (P.id === 'yorimitsu') { [-0.8, 0.8].forEach((rot, i) => VX.ribbon && VX.ribbon({ x, y, face: P.face, r: 2.0, w: 0.6, sq: 0.9, rot, a0: -2.4, a1: 1.2, sw: 4, life: 18, d: i * 5, col: K.c, edge: K.c2, trail: 2.8, shat: 12 })); VX.blast && VX.blast({ x, y, r: 1.0 }); }
    else if (P.id === 'takemikazuchi') { VX.sigil && VX.sigil({ x, y, kind: 'raiden', r: 2.0, life: 50 }); for (let i = 0; i < 4; i++) G.STORY.later(i * 5, () => VX.bolt && VX.bolt({ x0: x + rnd(-40, 40), y0: y - HH() * 6, x1: x + rnd(-30, 30), y1: y, col: K.c, life: 16, w: 4 })); VX.pillar && VX.pillar({ x, y, h: 5, wk: 1 }); }
    else if (P.id === 'enno') { VX.sigil && VX.sigil({ x, y, kind: 'onmyo', r: 2.0, life: 60 }); for (let i = 0; i < 4; i++) VX.glow && VX.glow({ x: x + rnd(-60, 60), y: y + rnd(-20, 20), z: 0.6, r: 0.5, col: i % 2 ? '190,140,255' : '150,255,200', life: 30, d: i * 5 }); }
    G.SC.shake = Math.max(G.SC.shake || 0, 7); }
  /* ---------- 掛勾：事件結算 ---------- */
  const run0 = PEV.run.bind(PEV); const done = new WeakSet();
  PEV.run = function (P, ev, c) { const r = run0(P, ev, c); if (P && G.PFX2 && G.PFX2.has(P.id)) return r;   // r3.85.0：第 3 批 5 位改由 120_pfx2
    try { if (ev.k === 'hit') onHit(P, ev, c); else if (ev.k === 'guard') onGuard(P, ev); else if (ev.k === 'taunt') onTaunt(P, ev); else if (ev.k === 'mark') onMark(P, ev, c); else if (ev.k === 'self') onSelf(P, ev);
      else if (ev.k === 'heal') onHeal(P, ev); else if (ev.k === 'cleanse') onCleanse(); else if (ev.k === 'zone') onZone(P, ev, c); else if (ev.k === 'armor') onSelf(P, ev);
      if (BIG.has(sidOf(c)) && c && !done.has(c)) { done.add(c); finale(P, c); } } catch (x) { console.warn('pfx', x); }
    return r; };
  /* ---------- 投射物：依夥伴畫箭／水珠／紙符／靈光（拖尾） ---------- */
  function drawProj() { for (const p of PY.proj) { const K = PAL[p.P.id]; if (!K || (G.PFX2 && G.PFX2.has(p.P.id))) continue; const s = S(p.gy), f = p.face || 1;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      if (p.P.id === 'hayate') { const big = p.m >= 1.5, L = HH() * s * (big ? 0.75 : 0.5); ctx.strokeStyle = 'rgba(' + K.c2 + ',.95)'; ctx.lineWidth = big ? 2.6 : 1.8; ctx.beginPath(); ctx.moveTo(p.x - f * L, p.y); ctx.lineTo(p.x, p.y); ctx.stroke(); ctx.fillStyle = 'rgba(' + K.c2 + ',.95)'; ctx.beginPath(); ctx.moveTo(p.x + f * 6, p.y); ctx.lineTo(p.x - f * 3, p.y - 3.5); ctx.lineTo(p.x - f * 3, p.y + 3.5); ctx.fill();
        const g = ctx.createLinearGradient(p.x - f * L * 2.2, 0, p.x, 0); g.addColorStop(0, 'rgba(' + K.c + ',0)'); g.addColorStop(1, 'rgba(' + K.c + ',.6)'); ctx.strokeStyle = g; ctx.lineWidth = big ? 4 : 2.5; ctx.beginPath(); ctx.moveTo(p.x - f * L * 2.2, p.y); ctx.lineTo(p.x, p.y); ctx.stroke(); }
      else { const r = HH() * s * (p.m >= 1.5 ? 0.22 : 0.15), g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 2); g.addColorStop(0, 'rgba(' + K.c2 + ',.95)'); g.addColorStop(0.35, 'rgba(' + K.c + ',.7)'); g.addColorStop(1, 'rgba(' + K.c + ',0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r * 2, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(' + K.c + ',.45)'; ctx.lineWidth = r * 0.9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p.x - f * r * 4, p.y + Math.sin(G.t * 0.4) * 2); ctx.lineTo(p.x, p.y); ctx.stroke();
        if (p.P.id === 'kuzuha') { ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = 'rgba(250,245,230,.95)'; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(G.t * 0.3); ctx.fillRect(-r * 0.45, -r * 0.8, r * 0.9, r * 1.6); ctx.fillStyle = 'rgba(200,40,40,.9)'; ctx.fillRect(-r * 0.15, -r * 0.5, r * 0.3, r); ctx.restore(); } }
      ctx.restore(); } }
  const df0 = G.drawFx; G.drawFx = function (Z) { const r = df0.apply(this, arguments); try { drawProj(); } catch (x) {} return r; };
}));

/* ■ 120_pfx2
 * 說明    : 第 3 批：一般夥伴 5 位（白丸／颯／葛葉／茨木童子／汐音）特效改用現成素材（照素材總表的夥伴配對）。
 *           ・拿掉：91_pfx 的疊加特效與投射光球、97 出招腳下色環、99 嘲諷／補血圓環、區域橢圓外框（這 5 位）；所有夥伴的 VX.ring 一律不畫。
 *           ・偏白的原素材換掉：白丸肩撞、護擋十字星、震地煙團；颯命中、標記、風徑；汐音回復主光（白色像素 45%～96%）。
 *           ・白丸：命中＝小地裂＋碎石；護衛＝主角腳邊揚塵＋碎石（拿掉白色十字星、白色煙團）；嘲諷＝弁慶立誓；大招＝千引石柱立起＋石屑；石門崩陣＝巨石落下（每塊配小碎石、揚塵）。
 *           ・颯：放箭弦光；回風牽線＝白虎撲擊風＋風刃；大招＝聚風＋風刃齊發（突刺殘影偏白，不用）；箭命中＝青葉碎風（原白色命中、標記拿掉）；四羽封徑＝風刃齊發＋青羽（千本櫻式飄落，碰到敵人切割；朱雀翼弧是火色，不用）。
 *             風刃：細長月牙刃，翻轉、搖擺地往前飛，後面拖長短不一的速度線。
 *           ・葛葉：符咒命中＝晴明符咒命中；淨化＝晴明封印閃光＋形代淨化；印（區域）＝晴明法陣（陣起→脈動→陣散）；大招＝大法陣＋陣內敵人依序符咒命中（九尾狐火偏白，不用）。
 *           ・茨木童子：炎腕＝茨木爪弧；大招＝斷臂爆發＋地裂碎石＋三道火柱（沿攻擊方向）＋鬼王火堆（衝擊波是白色圓環，不用）。
 *           ・汐音：回復＝河童瀑布水柱；冰（潮環凍步）＝冰潮＋凍結（取代霜環）；大招＝綿津見海嘯＋河童水柱；冰潮鳴奏＝冰潮連發。
 * 依賴    : 49_party（PARTY.list／step／dmg／zones）、50_party_kit（G.PEV.run／drawZones、G.PKIT）、91_pfx（G.PFX2 旗標）、111／117（G.KF.clip、KF 元件）。
 */
G.MOD(1180, '120_pfx2', (function () {
  'use strict';
(function () {
  const PY = G.PARTY, PEV = G.PEV, VX = G.VX, H = G.H, SC = G.SC; if (!PY || !PEV || !VX) return;
  const NEW = G.PFX2 = new Set(['shiro', 'hayate', 'kuzuha', 'ibaraki', 'shion']);
  const KF = () => G.KF, HH = G.FN.hh, K = G.FN.hhAt, TAU = 6.2832, rnd = G.FN.rnd, cl = G.FN.clamp;
  const BIG = new Set(['grandCombo', 'A6', 'B6']), alive = G.FN.alive;
  const tgOf = (P, c) => { const e = c && alive(c.tg) ? c.tg : P.tg; return alive(e) ? e : null; };
  const clip = o => G.KF && G.KF.clip ? G.KF.clip(o) : null;
  const PACKS = { shiro: ['b_mb_genbu', 'b_mb_benkei', 'b_chigaeshi', 'b_oni'], hayate: ['b_mb_byakko', 'b_susanoo', 'b_mb_ise'], kuzuha: ['b_seimei', 'b_katashiro'], ibaraki: ['b_ibaraki', 'b_oni', 'b_ezo'], shion: ['b_kappa', 'b_watatsumi'] };
  const preloaded = {}; function preload() { for (const P of PY.list) for (const u of PACKS[P.id] || []) if (!preloaded[u]) { preloaded[u] = 1; try { const q = G.ANIM.load(u); if (q && q.catch) q.catch(() => { preloaded[u] = 0; }); } catch (x) { preloaded[u] = 0; } } }
  const near = (x, y, r, n) => G.E.filter(e => alive(e) && !e.bb && Math.hypot(e.x - x, (e.y - y) * 1.6) < r).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)).slice(0, n || 99);
  const dmg = (P, e, m, big) => { try { PY.dmg(P, e, m, { ch: 'pfx2', big }); } catch (x) {} };
  /* ======================= 夥伴的畫面：跟天下爭霸同一套招式圖（431 G.MFX、436 特效庫）=======================
   * PVF[夥伴][段名] = (X, o) => …　只畫畫面；傷害、時機照 50／本檔原本的程式。圖還沒到 → V() 回 false，走原本的畫面
   * 段名：hit 打擊、launch 出手、fly 飛行物、phit 飛行物打中、zone 區域、heal／cleanse／guard／taunt／mark／self／armor、fin 大招；其他是大招裡的零件
   * 原本是敵人的夥伴（茨木童子、源賴光、建御雷、役小角）屬性跟頭目版相同；$＝分支裡才用到的圖，先一起載 */
  const BX = () => G.TK.KZ.FXK.BX, CB = (X, y) => y - 0.5 * X.K(y);
  const PVF = {
    shiro: { $: 'eErup eCrk bNail eDust eOma hShield hShou eSlam b.rock hImp eBoul',
      hit(X, o) { const ev = o.ev || {}, f = X.f, y = X.s.y; if (ev.fx === 'claw_rift') { const L9 = o.r || 2.4; X.m('bNail', 0.9, 0.5, 2.1, { life: 20, s0: 0.7 }); for (let i = 0; i < 5; i++) X.at(i * 3, () => { const x = X.s.x + f * (0.6 + i * L9 / 4.4) * X.h; X.b('eErup', x, y, 1.2 + i * 0.16, { life: 28 }); X.g('eCrk', x, y, 1.5, { life: 70, fo: 26 }); X.bits('b.rock', x, y, 2, { p: 'stone', sp: 3.4, up: 2.4 }); }); if (o.sid === 'B4') X.at(12, () => X.b('eOma', X.s.x + f * L9 * 0.9 * X.h, y, 2.8, { life: 36 })); return; }
        if (o.big) return; const yc = CB(X, o.y); X.c('hShield', o.x - f * 0.15 * X.h, yc, o.sid === 'ordinary' ? 1.6 : 2.2, { life: 22, s0: 0.5 }); X.b('eDust', o.x, o.y, 1.3, { life: 26 }); X.bits('b.rock', o.x, yc, 4, { p: 'stone', sp: 4 }); if (o.sid !== 'ordinary') { X.c('hShou', o.x, yc, 2.0, { life: 20, wt: 2, s0: 0.5 }); X.g('eSlam', o.x, o.y, 1.9, { life: 26, s0: 0.3 }); } },
      guard(X, o) { const L9 = o.life || 180, at = o.at || (() => [o.x, o.y]), hp = () => { const q = at(); return q && [q[0], q[1] - 0.56 * X.h]; }; X.c('MA1', o.x, o.y, 2.05, { p: 'sand', life: L9, a: 0.62, s0: 0.4, sd: 10, at: hp }); X.g('P24', o.x, o.y, 2.0, { p: 'gold', life: L9, a: 0.7, at }); X.g('eSlam', o.x, o.y, 2.3, { life: 28, s0: 0.3 }); X.bits('b.rock', o.x, o.y, 6, { p: 'stone', sp: 3, up: 2.6 }); },
      taunt(X) { BX().roar(X, { el: 'beast' }); X.g('bHowl', X.s.x, X.s.y, 3.8, { life: 36, s0: 0.3, sd: 14, flat: 0.8 }); },
      fin(X, o) { if (o.sid === 'B6') { X.g('eSlam', o.x, o.y, 3.6, { life: 30, s0: 0.3 }); return; } X.b('hImp', o.x, o.y, 3.8, { life: 40 }); X.g('eCrk', o.x, o.y, 4.4, { life: 100, fo: 36, s0: 0.3, sd: 8 }); X.g('eSlam', o.x, o.y, 4.4, { life: 34, s0: 0.3, sd: 10 }); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; X.b('eErup', o.x + Math.cos(a) * 1.6 * X.h, o.y + Math.sin(a) * 0.72 * X.h, 1.3, { life: 30, wt: 4 + i % 3 * 2 }); } X.b('eOma', o.x, o.y, 2.8, { life: 36, wt: 5 }); X.bits('b.rock', o.x, o.y, 10, { p: 'stone', sp: 5, up: 3 }); },
      rock(X, o) { const T = o.T || 14, wt = o.wt || 0; X.c('eBoul', o.x, o.y, 1.25, { life: T + 1, wt, s0: 1, fi: 2, fo: 1, spin: 0.05, at: t => [o.x, o.y - 0.35 * X.h - (1 - Math.pow(Math.min(1, t / T), 2)) * 3.4 * X.h] }); },
      rockHit(X, o) { X.b('hImp', o.x, o.y, 2.2, { life: 36 }); X.g('eCrk', o.x, o.y, 2.2, { life: 80, fo: 30 }); X.b('eErup', o.x, o.y, 1.6, { life: 28, wt: 2 }); X.bits('b.rock', o.x, o.y, 5, { p: 'stone', sp: 4.4, up: 2.6 }); } },
    hayate: { $: 'kYumi kBow WI9 aFan aRing kHit WI3 kBowHit aSpin aWhirl kArrow aRib aTorn b.leaf',
      launch(X, o) { const big = /A3|A6|grand|command/.test(o.sid || ''); X.m('kYumi', 0.9, 0.58, 1.5, { life: 14, s0: 0.6 }); if (big) { X.m('kBow', 1.3, 0.58, 2.2, { life: 20, s0: 0.6, gl: 0.3 }); X.m('WI9', 1.7, 0.58, 2.6, { p: 'wind', life: 18, a: 0.8 }); } },
      fly(X, o) { X.c('aGale', o.x, o.y, 1.1, { life: o.life || 40, lp: 4, at: o.at, a: 0.8, s0: 0.8, fo: 3 }); },
      phit(X, o) { const yc = CB(X, o.y); X.c('kHit', o.x, yc, 1.5, { life: 18, s0: 0.5 }); X.c('WI3', o.x, yc, 1.1, { p: 'wind', life: 24, wt: 1, s0: 0.4 }); X.bits('b.leaf', o.x, yc, 3, { p: 'wind', sp: 3.4, g: 1 }); if (/A3|A6|grand|command/.test(o.sid || '')) X.c('kBowHit', o.x, yc, 2.0, { life: 22, s0: 0.4 }); },
      mark(X, o) { X.c('kMark', o.x, CB(X, o.y), 1.7, { life: 110, lp: 9, s0: 1.6, sd: 14, spin: 0.02, at: o.at }); },
      zone(X, o) { const L9 = o.life || 120, at = o.at; if ((o.ev || {}).z === 'tether') { X.c('aRib', (X.s.x + o.x) / 2, CB(X, o.y), 2.6, { life: 30 }); X.b('aTorn', o.x, o.y, 1.5, { life: 34 }); return; } X.g('aSpin', o.x, o.y, (o.r || 1.7) * 2.6, { life: L9, lp: 6, at, a: 0.85, s0: 0.4, sd: 14 }); X.b('aWhirl', o.x, o.y, 2.0, { life: L9, lp: 7, a: 0.45, at: at && (() => at()) }); for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + 0.6, dx = Math.cos(a) * (o.r || 1.7) * 1.1 * X.h, dy = Math.sin(a) * (o.r || 1.7) * 0.42 * X.h; X.c('kArrow', o.x, o.y, 1.0, { life: L9, lay: 's', wt: i * 3, rot: 1.25, s0: 1, at: () => { const q = at ? at() : [o.x, o.y]; return q && [q[0] + dx, q[1] + dy - 0.32 * X.h]; } }); } },
      blade(X, o) { X.c('aBlade', o.x, o.y, 0.95, { life: o.life || 40, lp: 4, at: o.at, s0: 0.7, fo: 4 }); },
      feath(X, o) { X.c('b.leaf', o.x, o.y, 0.36, { p: 'wind', life: o.life || 120, at: o.at, s0: 1, fi: 8, fo: 4 }); },
      fin(X, o) { X.g('aRing', X.s.x, X.s.y, 3.8, { life: 30, s0: 0.3, sd: 13 }); X.m('aFan', 1.8, 0.6, 3.2, { life: 26, s0: 0.6 }); X.b('aTorn', o.x, o.y, 2.2, { life: 44, wt: 8 }); X.bits('b.leaf', X.x(1.0), X.y(0.6), 10, { p: 'wind', sp: 5.4, g: 1 }); } },
    kuzuha: { $: 'rTal rTHit FI3 FI4 rBWard rClean P24 rArr uBarr rBar rStone rSix rBlue rStBr rOnm rFox b.flame',
      launch(X) { X.m('FI3', 0.5, 0.6, 0.7, { p: 'ghost', life: 14, s0: 0.4 }); },
      fly(X, o) { X.c('rTal', o.x, o.y, 1.2, { life: o.life || 40, lp: 4, at: o.at, s0: 0.8, fo: 3 }); },
      phit(X, o) { const yc = CB(X, o.y); X.c('rTHit', o.x, yc, 1.6, { life: 24, s0: 0.4 }); X.c('FI3', o.x, yc, 0.9, { p: 'ghost', life: 18, wt: 2 }); if (o.sid === 'B2') X.g('rBar', o.x, o.y, 1.7, { life: 48, lp: 8 }); },
      hit(X, o) { if (o.big) return; const yc = CB(X, o.y); X.c('rTHit', o.x, yc, 1.8, { life: 26, s0: 0.4 }); X.b('FI4', o.x, o.y, 1.1, { p: 'ghost', life: 30, wt: 2 }); X.bits('b.flame', o.x, yc, 4, { p: 'ghost', sp: 3, up: 1, g: 0.4 }); if (o.sid === 'B4') X.c('rBWard', o.x, yc, 1.9, { life: 44, s0: 1.5, sd: 10 }); },
      cleanse(X, o) { X.b('rClean', o.x, o.y, 2.0, { life: 50, lp: 8, at: o.at }); X.g('P24', o.x, o.y, 2.2, { p: 'ghost', life: 46, s0: 0.3, at: o.at }); X.bits('b.flame', o.x, o.y - 0.5 * X.h, 5, { p: 'ghost', sp: 2.4, up: 1.6, g: 0.2 }); },
      zone(X, o) { const L9 = o.life || 160, at = o.at, r = o.r || 1.2, z = (o.ev || {}).z; if (z === 'bind') { X.g('rBar', o.x, o.y, r * 2.2, { life: L9, lp: 8, at, s0: 0.3, sd: 12 }); if (o.sid === 'B6') { X.b('rBlue', o.x, o.y, r * 2.1, { life: Math.min(L9, 100), lp: 7, at }); X.c('rSix', o.x, o.y - 0.5 * X.h, r * 1.9, { life: L9, lp: 9, at: at && (() => { const q = at(); return q && [q[0], q[1] - 0.55 * X.h]; }), s0: 1.4, sd: 12 }); X.at(Math.min(L9, 100), () => { const q = at ? at() : [o.x, o.y]; if (q) X.b('rStBr', q[0], q[1], 2.2, { life: 34 }); }); } else X.b('rStone', o.x, o.y, 1.5, { life: L9, lp: 10, at }); return; }
        X.g('rArr', o.x, o.y, r * 2.2, { life: L9, lp: 8, at, s0: 0.3, sd: 12 }); X.b('uBarr', o.x, o.y, r * 1.9, { life: L9, lp: 10, at, a: 0.6 }); },
      fin(X, o) { if (o.sid === 'B6') return; X.g('rArr', o.x, o.y, 4.6, { life: 84, lp: 8, s0: 0.3, sd: 14 }); X.c('rOnm', o.x, o.y - 1.7 * X.h, 2.0, { life: 60, s0: 0.3, sd: 16, spin: 0.03, a: 0.85 }); X.shot('rFox', [0.4, 0.3], { x: o.x, y: o.y }, 1.3, { fly: 20, nr: 1, hy: 0.3, tr: ['b.flame', 0.26, 'ghost', 14] }); (o.L && o.L.length ? o.L : [o]).forEach((e, i) => X.at(22 + i * 5, () => { X.c('rTHit', e.x, CB(X, e.y), 1.7, { life: 24, s0: 0.4 }); X.b('FI4', e.x, e.y, 1.3, { p: 'ghost', life: 34 }); })); } },
    ibaraki: { $: 'fTail ktM01 eCrk fPil fErup fBlast bRed fHit hHeavy hKick eDust b.ember eGlow fGrd dShri eSlam EX3 eErup eStomp',
      hit(X, o) { const ev = o.ev || {}, f = X.f, yc = CB(X, o.y), k = ev.fx; if (k === 'stomp_dust') { BX().stomp(X, { x: X.s.x + f * 0.3 * X.h, y: X.s.y, r: o.r || 1.5, el: 'oni' }); return; }
        if (k === 'physical_sweep') { const w = o.sid === 'B6' ? 3.8 : 2.8; X.m('fTail', 1.0, 0.55, w, { life: 24, s0: 0.7, gl: 0.3 }); X.m('ktM01', 1.0, 0.5, w * 0.95, { p: 'crimson', life: 18, wipe: 'x', wd: 4, s0: 1 }); X.dust(X.x(1.1), X.s.y, 2.0); if (o.sid === 'B6') { X.g('eCrk', X.x(1.4), X.s.y, 3.2, { life: 90, fo: 30 }); X.g('eGlow', X.x(1.4), X.s.y, 2.6, { life: 60, flat: 0.5 }); } return; }
        if (k === 'flame_rise') { X.b('fPil', o.x, o.y, 0, { h: 2.8 * X.h, life: 36 }); X.b('fErup', o.x, o.y, 1.7, { life: 30, wt: 2 }); return; }
        if (k === 'flame_drop') { X.b('fBlast', o.x, o.y, 3.6, { life: 38 }); X.c('fHit', o.x, yc, 3.0, { life: 26, s0: 0.3 }); X.g('eCrk', o.x, o.y, 3.8, { life: 100, fo: 36 }); X.g('fGrd', o.x, o.y, 3.2, { life: 80, lp: 7 }); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + 0.4; X.b('fErup', o.x + Math.cos(a) * 1.4 * X.h, o.y + Math.sin(a) * 0.65 * X.h, 1.5, { life: 32, wt: 4 + i * 2 }); } X.shake(8); return; }
        if (k === 'flame_contact') { X.c('bRed', o.x, yc, 2.2, { life: 22, s0: 0.7, gl: 0.3 }); X.c('fHit', o.x, yc, 1.5, { life: 20, wt: 2, s0: 0.4 }); X.b('fErup', o.x, o.y, 1.3, { life: 28, wt: 3 }); X.bits('b.ember', o.x, yc, 6, { p: 'ember', sp: 4 }); return; }
        if (o.big && o.sid !== 'B6') { X.c('hKick', o.x, yc, 2.8, { life: 24, s0: 0.5 }); return; } if (o.sid === 'command' || o.sid === 'A3') { X.c('hKick', o.x - f * 0.3 * X.h, yc, 2.8, { life: 24, s0: 0.5, gl: 0.3 }); X.c('hHeavy', o.x, yc, 2.2, { life: 22, wt: 2 }); X.b('fBlast', o.x, o.y, 2.2, { life: 32, wt: 3 }); X.g('eCrk', o.x, o.y, 2.2, { life: 80, fo: 28, wt: 2 }); X.shake(5); return; }
        X.c('hHeavy', o.x, yc, o.sid === 'smallCombo' ? 2.2 : 1.7, { life: 20, s0: 0.5 }); X.c('EX3', o.x, yc, 1.1, { p: 'crimson', life: 16, s0: 0.4 }); X.b('eDust', o.x, o.y, 1.3, { life: 26 }); if (o.sid === 'smallCombo') X.g('eCrk', o.x, o.y, 1.8, { life: 70, fo: 26 }); },
      self(X, o) { X.b('fRage', X.s.x, X.s.y, 1.9, { life: o.life || 54, lp: 6, at: () => [X.s.x, X.s.y + 0.04 * X.h], a: 0.85 }); X.g('dShri', X.s.x, X.s.y, 2.6, { life: 40, flat: 0.45, s0: 0.3 }); },
      fin(X, o) { X.g('dShri', o.x, o.y, 4.4, { life: 60, flat: 0.45, spin: 0.03, s0: 0.3, sd: 14 }); X.b('fRage', X.s.x, X.s.y, 2.0, { life: 46, lp: 6 }); if (o.sid === 'grandCombo') { X.m('bRed', 1.1, 0.6, 3.2, { life: 26, s0: 0.7, gl: 0.3 }); X.at(6, () => { X.g('eCrk', o.x, o.y, 3.8, { life: 100, fo: 36 }); X.g('eGlow', o.x, o.y, 3.2, { life: 70, flat: 0.5 }); X.b('eStomp', o.x, o.y, 3.2, { life: 32 }); X.bits('b.rock', o.x, o.y, 8, { p: 'stone', sp: 5, up: 2.6 }); }); } },
      pil(X, o) { X.b('fPil', o.x, o.y, 0, { h: 3.4 * X.h, life: 40 }); X.b('fErup', o.x, o.y, 1.7, { life: 32, wt: 1 }); X.g('fGrd', o.x, o.y, 1.8, { life: 90, lp: 7, wt: 4 }); X.bits('b.ember', o.x, o.y - 0.4 * X.h, 5, { p: 'ember', sp: 3.4, up: 2.4 }); } },
    shion: { $: 'wCres iTouch wBul wSpl IC8 iSnap uHealM uShi uSong uNote iGrd iSpike iSpire b.snow wTid2 wSum wRing b.drop b.gem',
      launch(X, o) { if (o.sid === 'B2') X.m('iTouch', 0.6, 0.6, 1.0, { life: 14 }); else X.m('wCres', 0.7, 0.55, 1.3, { life: 16, s0: 0.5 }); },
      fly(X, o) { X.c(o.sid === 'B2' ? 'iTouch' : 'wBul', o.x, o.y, o.sid === 'B2' ? 1.0 : /grand|A6/.test(o.sid || '') ? 1.7 : 1.15, { life: o.life || 40, lp: 4, at: o.at, s0: 0.8, fo: 3 }); },
      phit(X, o) { const yc = CB(X, o.y); if (o.sid === 'B2') { X.c('IC8', o.x, yc, 1.4, { p: 'ice', life: 22, s0: 0.4 }); X.b('iSnap', o.x, o.y, 1.4, { life: 30 }); return; } X.b('wSpl', o.x, o.y, 1.6, { life: 28 }); X.c('wCres', o.x, yc, 1.5, { life: 20, s0: 0.5 }); X.bits('b.drop', o.x, yc, 5, { p: 'water', sp: 3.6, up: 1.6 }); },
      heal(X, o) { const L9 = o.L && o.L.length ? o.L : [o], ec = (o.ev || {}).echo; for (const q of L9) { const at = () => [q.x, q.y + 0.04 * X.h]; X.b('uHealM', q.x, q.y, ec ? 1.3 : 1.9, { life: 48, at, s0: 0.5 }); X.g('wRing', q.x, q.y, ec ? 1.7 : 2.5, { life: 36, s0: 0.3 }); X.c('uShi', q.x, q.y, 1.5, { life: ec ? 34 : 56, lp: 8, a: 0.9, at: () => [q.x, q.y - 0.5 * X.h] }); X.bits('b.drop', q.x, q.y - 0.5 * X.h, 4, { p: 'tide', sp: 1.8, up: 1.8, g: 0.3 }); } if (!ec) { X.m('uNote', 0.5, 0.75, 1.0, { life: 30, vx: X.f * 0.6 }); if (/A2|A3|grand|A6/.test(o.sid || '')) X.m('uSong', 0.9, 0.95, 2.0, { life: 44, a: 0.85 }); } },
      zone(X, o) { const L9 = o.life || 120, at = o.at, r = o.r || 1.4, n = o.sid === 'B6' ? 8 : 5; X.g('iGrd', o.x, o.y, r * 2.3, { life: L9, lp: 8, at, s0: 0.3, sd: 12 }); X.b('iSpire', o.x, o.y, r * 1.5, { life: 46 }); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + 0.3; X.at(3 + i * 2, () => X.b('iSpike', o.x + Math.cos(a) * r * 0.75 * X.h, o.y + Math.sin(a) * r * 0.34 * X.h, 1.1, { life: 44, f: i % 2 ? 1 : -1 })); } for (let i = 0; i < Math.min(8, L9 / 16); i++) X.at(6 + i * 14, () => X.bits('b.snow', o.x + X.rnd(-0.8, 0.8) * r * X.h, o.y - 0.6 * X.h, 3, { p: 'ice', sp: 1.6, up: 1.2, g: 0.6 })); X.bits('b.gem', o.x, o.y - 0.4 * X.h, 6, { p: 'ice', sp: 3.4, up: 1.6 }); },
      fin(X, o) { if (o.sid === 'B6') { X.b('iSpire', o.x, o.y, 3.6, { life: 50 }); X.g('iGrd', o.x, o.y, 4.4, { life: 70, lp: 8 }); return; } const x0 = X.s.x, y0 = X.s.y; X.g('wSum', x0, y0, 3.4, { life: 38 }); X.b('wTid2', x0, y0, 3.8, { life: 48, lp: 7, s0: 0.5, sd: 10, at: t => [x0 + X.f * (0.6 + 4 * Math.min(1, t / 38)) * X.h, y0 + 0.04 * X.h] }); for (let i = 1; i <= 3; i++) X.at(i * 10, () => X.b('wSpl', x0 + X.f * i * 1.4 * X.h, y0, 1.8, { life: 26 })); } },
    yorimitsu: { $: 'ktM07 ktM04 ktP08 SL3 sHit yrbeam SL9 sCyan sKat sFoll hStaff eDust WI9 eCrk eGlow ngB2 sCyOv b.star',
      cut(X, o) { const S9 = [['ktM07', 'y'], ['ktM04', '-y'], ['ktP08', 'y'], ['SL3', '']][o.i === undefined ? 0 : o.i % 4], w = (o.w || 1.4) * 1.45, yc = CB(X, o.y); X.c(S9[0], o.x, yc, w, Object.assign({ p: 'moon', f: o.f || X.f, rot: o.rot || 0, life: 17, s0: S9[1] ? 1 : 0.5, gl: 0.35 }, S9[1] ? { wipe: S9[1], wd: 4 } : {})); X.c('sHit', o.x, yc, w * 0.7, { f: o.f || X.f, life: 14, wt: 2 }); X.bits('b.star', o.x, yc, 4, { p: 'moon', sp: 4 }); },
      iai(X, o) { const w = (o.w || 2.4) * 1.1, yc = CB(X, o.y), f = o.f || X.f; X.c('yrbeam', o.x, yc, w * 1.35, { p: 'moon', f, life: 22, s0: 1, sy: 1.5, gl: 0.5 }); X.c('sCyan', o.x, yc, w, { f, life: 22, s0: 0.7, gl: 0.3 }); X.c('SL9', o.x, yc, w * 0.55, { p: 'moon', life: 20, wt: 4, s0: 0.4, gl: 0.4 }); X.bits('b.star', o.x, yc, 7, { p: 'moon', sp: 5 }); },
      self(X, o) { X.follow('CL9', 0, 0.52, 1.8, { p: 'moon', life: o.life || 40, spin: 0.12, a: 0.6 }); X.g('P24', X.s.x, X.s.y, 2.3, { p: 'moon', life: 44, s0: 0.3 }); X.follow('sCyOv', 0.35, 0.7, 1.5, { life: 24 }); },
      blunt(X, o) { const yc = CB(X, o.y); X.c('hStaff', o.x, yc, 1.8, { life: 22, s0: 0.5 }); X.b('eDust', o.x, o.y, 1.5, { life: 28 }); X.bits('b.star', o.x, yc, 5, { p: 'gold', sp: 4 }); },
      dash(X) { X.m('WI9', -0.5, 0.5, 2.6, { p: 'moon', life: 16, s0: 1, a: 0.85 }); X.dust(X.s.x, X.s.y, 1.5); },
      gate(X, o) { X.g('P24', X.s.x, X.s.y, 3.4, { p: 'moon', life: 100, s0: 0.2, sd: 18 }); X.g('ngB2', X.s.x, X.s.y, 4.2, { p: 'moon', life: 40, s0: 0.2, sd: 16 }); },
      fin(X) { X.follow('sCyan', 0, 0.5, 3.2, { life: 26, s0: 0.6, gl: 0.3 }); X.follow('CL9', 0, 0.5, 2.8, { p: 'moon', life: 34, spin: 0.35, s0: 0.5 }); X.g('ngB2', X.s.x, X.s.y, 4.4, { p: 'moon', life: 30, s0: 0.2, sd: 14 }); },
      end(X, o) { X.c('SL3', o.x, o.y - 0.6 * X.h, 4.0, { p: 'moon', life: 30, s0: 0.4, gl: 0.6 }); X.g('eCrk', o.x, o.y, 3.6, { life: 100, fo: 36 }); X.b('eDust', o.x, o.y, 2.6, { life: 34 }); X.shake(5); } },
    takemikazuchi: { $: 'tThun P19 TD9 eCrk sGram sRise sGold tDash tDrum tRing tCall tCloud hImp ngA3 eGlow b.bolt',
      bolt(X, o) { const w = o.w || 1; X.b('tThun', o.x, o.y, 0, { h: 4.3 * w * X.K(o.y), life: 22, fi: 1, gl: 0.3 }); X.g('P19', o.x, o.y, 1.8 * w, { p: 'bolt', life: 28 }); X.c('TD9', o.x, o.y - 0.35 * X.K(o.y), 1.5 * w, { p: 'bolt', life: 18, wt: 1, s0: 0.4 }); X.g('eCrk', o.x, o.y, 1.2 * w, { life: 56, fo: 24, wt: 2 }); X.bits('b.bolt', o.x, o.y - 0.3 * X.h, 4, { p: 'bolt', sp: 4.6, up: 1.4 }); },
      cut(X, o) { const n = ['sGram', 'sRise', 'sGold'][(o.i || 0) % 3], yc = CB(X, o.y); X.c(n, o.x, yc, (o.w || 1.5) * 1.45, { f: o.f || X.f, life: 20, s0: 0.7, gl: 0.35 }); X.c('TD9', o.x, yc, 1.0, { p: 'bolt', life: 14, wt: 2, s0: 0.4 }); X.bits('b.bolt', o.x, yc, 4, { p: 'bolt', sp: 4.4 }); },
      dash(X) { X.m('tDash', -0.6, 0.5, 2.6, { rc: 'bolt', life: 18, s0: 0.8 }); X.g('P19', X.s.x, X.s.y, 1.6, { p: 'bolt', life: 24 }); },
      drum(X) { X.c('tDrum', X.s.x, X.s.y, 1.7, { life: 46, s0: 0.6, spin: 0.05, at: () => [X.s.x, X.y(1.5)], gl: 0.2 }); X.g('tRing', X.s.x, X.s.y, 2.8, { rc: 'bolt', life: 30, s0: 0.3 }); },
      quake(X, o) { const r = o.r || 1.7; X.g('tRing', X.s.x, X.s.y, r * 2.3, { rc: 'bolt', life: 36, s0: 0.3, sd: 12 }); X.g('P19', X.s.x, X.s.y, r * 2.1, { p: 'bolt', life: 34, s0: 0.4 }); X.b('tCall', X.s.x, X.s.y, r * 1.5, { life: 30 }); X.g('eCrk', X.s.x, X.s.y, r * 1.4, { life: 70, fo: 26 }); X.shake(5); },
      cloud(X, o) { X.c('tCloud', o.x, o.y - 3.1 * X.h, 4.6, { life: 130, lp: 10, s0: 0.4, sd: 20, fi: 12, fo: 24, a: 0.92 }); X.g('tRing', o.x, o.y, 5.6, { rc: 'bolt', life: 120, lp: 8, a: 0.55 }); },
      ring(X, o) { X.g('tRing', o.x, o.y, 6.4, { rc: 'bolt', life: 40, s0: 0.2, sd: 14 }); X.g('P19', o.x, o.y, 5.4, { p: 'bolt', life: 40, s0: 0.3 }); X.b('hImp', o.x, o.y, 3.6, { life: 40 }); X.shake(8); },
      sky(X, o) { X.b('ngA3', o.x, o.y, 0, { h: 4.8 * X.h, p: 'bolt', life: 36, wipe: 'y', wd: 3, s0: 1, gl: 0.5 }); X.at(5, () => { X.b('hImp', o.x, o.y, 3.8, { life: 42 }); X.g('eGlow', o.x, o.y, 4.0, { life: 80, flat: 0.5 }); X.g('eCrk', o.x, o.y, 4.2, { life: 100, fo: 36 }); X.shake(9); }); } },
    enno: { $: 'kSoul kSoulH hStaff rOfu rSHit aWhirl MA1 uBarr aSpin uGrow MA3 sZen eBImp eGlow wSpl wJet wPour lPil b.leaf P24 dSoul b.flame',
      hit(X, o) { if (o.big) return; const yc = CB(X, o.y); X.c('hStaff', o.x, yc, 1.7, { life: 20, s0: 0.5 }); X.c('kSoulH', o.x, yc, 1.5, { life: 22, wt: 2, s0: 0.4 }); if (o.sid === 'command') { X.g('MA3', o.x, o.y, 2.2, { p: 'dusk', life: 60, flat: 0.8 }); for (let i = 0; i < 3; i++) X.c('dSoul', o.x + (i - 1) * 0.4 * X.h, yc, 0.8, { life: 34, wt: i * 4, vy: -1 }); } if ((o.ev || {}).stun) X.bits('b.leaf', o.x, yc, 6, { p: 'leaf', sp: 3.6 }); },
      launch(X) { X.m('kSoulH', 0.45, 0.65, 0.9, { life: 16, s0: 0.4 }); },
      fly(X, o) { X.c(o.sid === 'A2' ? 'rOfu' : 'kSoul', o.x, o.y, 1.25, { life: o.life || 40, lp: 4, at: o.at, s0: 0.8, fo: 3 }); },
      phit(X, o) { X.c(o.sid === 'A2' ? 'rSHit' : 'kSoulH', o.x, CB(X, o.y), 1.7, { life: 24, s0: 0.4 }); },
      blade(X, o) { X.c('kSoul', o.x, o.y, 0.8, { life: o.life || 40, lp: 4, at: o.at, a: 0.9, s0: 0.7, fo: 4 }); },
      bomb(X, o) { X.c(o.sid === 'A2' ? 'rOfu' : 'kSoul', o.x, o.y, 1.1, { life: o.life || 12, lp: 4, at: o.at, s0: 0.8, fo: 2 }); },
      self(X) { X.b('aWhirl', X.s.x, X.s.y, 1.8, { life: 34, a: 0.8 }); X.bits('b.leaf', X.s.x, X.y(0.4), 8, { p: 'leaf', sp: 3.6, up: 1.4, g: 1 }); },
      armor(X, o) { X.c('MA1', o.x, o.y, o.sid === 'B6' ? 3.0 : 2.0, { p: 'leaf', life: o.life || 120, a: 0.6, s0: 0.4, sd: 10, at: () => { const q = o.at ? o.at() : [o.x, o.y]; return q && [q[0], q[1] - 0.55 * X.h]; } }); X.g('P24', o.x, o.y, o.sid === 'B6' ? 3.2 : 2.2, { p: 'leaf', life: o.life || 120, a: 0.8, at: o.at }); },
      zone(X, o) { const L9 = o.life || 120, r = o.r || 1.4; X.g('aSpin', o.x, o.y, r * 2.4, { life: L9, lp: 6, at: o.at, s0: 0.3, sd: 12 }); X.b('uGrow', o.x, o.y, r * 1.2, { life: 44 }); for (let i = 0; i < 6; i++) X.at(10 + i * 18, () => X.bits('b.leaf', o.x + X.rnd(-0.8, 0.8) * r * X.h, o.y, 2, { p: 'leaf', sp: 2.4, up: 1.6, g: 0.8 })); },
      fin(X, o) { X.g('MA3', X.s.x, X.s.y, 3.8, { p: 'dusk', life: 84, s0: 0.3, sd: 16, flat: 0.8 }); if (o.sid === 'A6') X.at(10, () => X.b('lPil', X.x(2), X.s.y, 0, { h: 3.4 * X.h, life: 46 })); X.bits('b.flame', X.s.x, X.s.y, 8, { p: 'dusk', sp: 3, up: 2, g: 0.2 }); },
      zen(X, o) { const L9 = (o.L9 || 4) , f = o.f || X.f; X.g('P24', o.x, o.y, 2.6, { p: 'crimson', life: 40, s0: 0.3 }); X.c('sZen', o.x + f * L9 * 0.4 * X.h, o.y - 0.7 * X.h, 3.4, { f, life: 26, s0: 0.75, gl: 0.3 }); for (let i = 1; i <= 4; i++) X.at(i * 2, () => { const x = o.x + f * L9 * i / 4.4 * X.h; X.b('eBImp', x, o.y, 1.7 + i * 0.12, { life: 28 }); X.g('eGlow', x, o.y, 1.8, { life: 60, flat: 0.5 }); X.g('eCrk', x, o.y, 1.7, { life: 76, fo: 28 }); }); },
      pour(X, o) { X.c('wPour', o.x, o.y - 0.7 * X.h, 2.3, { f: o.f || X.f, life: 26 }); },
      water(X, o) { X.b('wJet', o.x, o.y, 2.0, { f: o.f || X.f, life: 30, s0: 0.6 }); X.b('wSpl', o.x, o.y, 1.5, { life: 28, wt: 4 }); } } };
  const von = P => { const M = G.MFX; return !!(P && PVF[P.id] && M && M.on && M.use('pt:' + P.id)); };
  const V = G.PFXV = (P, seg, o) => { if (!von(P)) return false; const f = PVF[P.id][seg]; if (f) G.MFX.run(P, 2, f, o || {}); return true; };   /* 有載好就一律回 true：沒寫的段名＝這一段不畫 */
  V.on = von; 
  /* 在場夥伴的圖先載好；離隊就放掉 */
  const vIn = new Set(); V.need = () => { const M = G.MFX; if (!M || !M.on) return; const now = new Set(PY.list.filter(P => P && PVF[P.id]).map(P => P.id)); for (const id of vIn) if (!now.has(id)) { M.free('pt:' + id); vIn.delete(id); } for (const id of now) { vIn.add(id); if (!M.on('pt:' + id, 1)) M.need('pt:' + id, PVF[id]); } };
  PY.nofx = (P, n) => von(P);   /* 50 的舊單張特效（光箭、符紙、命中…）：新畫面已經有了就不疊 */
  const HAT = () => [H.x, H.y], hu = r => r / HH();
  /* 事件 → 段名（八位共用）；回傳大招要用的位置 */
  V.ev = (P, ev, c, e, sid, big) => { const f = P.face || 1, o = { sid, ev, big, x: e ? e.x : P.x + f * 1.3 * HH(), y: e ? e.y : P.y, r: ev.r ? hu(ev.r) : 0 };
    if (ev.k === 'hit') { if (e || ev.r) V(P, 'hit', o); }
    else if (ev.k === 'proj') V(P, 'launch', o);
    else if (ev.k === 'zone') { const Z = PY.zones[PY.zones.length - 1]; if (Z && Z.P === P) V(P, 'zone', Object.assign(o, { x: Z.x, y: Z.y, r: hu(Z.r), life: Z.life, at: () => PY.zones.includes(Z) ? [Z.x, Z.y] : null })); }
    else if (ev.k === 'heal') { const T0 = PY.healTarget ? PY.healTarget() : H; V(P, 'heal', Object.assign(o, { L: ev.all ? [H].concat(PY.list.filter(q => q && q.st !== 'down')) : [T0] })); }
    else if (ev.k === 'guard') { const g = PY.hg; if (g && g.P === P) V(P, 'guard', Object.assign(o, { x: H.x, y: H.y, life: g.t, at: () => PY.hg === g && g.n > 0 ? [H.x, H.y] : null })); }
    else if (ev.k === 'cleanse') V(P, 'cleanse', Object.assign(o, { x: H.x, y: H.y, at: HAT }));
    else if (ev.k === 'mark') { if (e) V(P, 'mark', Object.assign(o, { at: () => alive(e) && e.mk > 0 ? [e.x, e.y - 0.5 * K(e.y)] : null })); }
    else if (ev.k === 'armor') V(P, 'armor', Object.assign(o, { x: H.x, y: H.y, life: PY.armorT || 120, at: HAT }));
    else if (ev.k === 'self') V(P, 'self', Object.assign(o, { life: Math.round((ev.dur || 1) * 60) }));
    else if (ev.k === 'taunt') V(P, 'taunt', o); return o; };
  /* ---------- 拿掉所有夥伴的圓環 ---------- */
  let pctx = 0; VX.ring = function () { return {}; };   // r3.87.0：整圈圓環全遊戲不畫（主角舊秘傳、鈍器命中、名物、世界事件也有）；ring0 保留備查
  const ps0 = PY.step; PY.step = function () { pctx++; try { return ps0.apply(this, arguments); } finally { pctx--; } };
  const pc0 = PY.cast; PY.cast = function () { pctx++; try { return pc0.apply(this, arguments); } finally { pctx--; } };   // 玩家按鈕／自動放招不在 PY.step 內
  const dz0 = PEV.drawZones.bind(PEV); PEV.drawZones = function () { const keep = PY.zones; PY.zones = keep.filter(Z => !(Z.P && NEW.has(Z.P.id))); try { return dz0(); } finally { PY.zones = keep; } };
  /* ---------- 素材換掉：葛葉縛環、汐音霜環 ---------- */
  function remap() { const PK = G.PKIT; if (!PK) return; const walk = (id, f) => { const k = PK[id] || (PK.K && PK.K[id]); if (k) for (const s in k) for (const ev of k[s].ev || []) f(ev); };
    const W0 = { shoulder_contact: '', guard_contact: '', heavy_quake: '', arrow_hit: '', read_mark: '', heavy_arrow: 'light_arrow', heal_main: '', wind_lane: '' };   // 偏白的原素材（白色像素 45%～96%）
    for (const id of NEW) walk(id, ev => { for (const f of ['fx', 'hitFx']) if (ev[f] in W0) ev[f] = W0[ev[f]]; });
    walk('kuzuha', ev => { if (ev.hitFx === 'bind_ring') ev.hitFx = 'seal_hit'; }); walk('shion', ev => { if (ev.fx === 'frost_ring') ev.fx = 'ice_tide'; }); }
  /* ---------- 風刃：細長月牙刃，翻轉、搖擺地往前飛，後拖長短不一的速度線；碰到敵人切割 ---------- */
  function windBlades(P, x0, y0, f, n, dist, spread, m, col, pj) { const B = [], hit = new Set(), C = col || '110,214,192', EL = G.YSK && G.YSK.ELFX, nv = von(P);   /* r3.601.0：pj＝改畫 205 投射物（役小角魂火）；nv＝新招式圖 */
    for (let i = 0; i < n; i++) B.push({ d: rnd(-0.3, 0.2), dy: rnd(-spread, spread), z: rnd(0.35, 0.95), sp: rnd(0.16, 0.22), ph: rnd(0, TAU), s: rnd(0.8, 1.25), t: -i * 3 });
    KF().add(80, 'o', (ctx) => { if (nv) return; const k = K(y0); for (const b of B) { if (b.t < 0 || b.dead) continue; const q = cl(b.t * b.sp / dist, 0, 1); if (q >= 1) continue; const x = x0 + f * (b.d + b.t * b.sp) * k, y = y0 + b.dy * k, z = (b.z + Math.sin(b.t * 0.25 + b.ph) * 0.08) * k, a = Math.min(1, b.t / 4, (1 - q) * 3), rot = Math.sin(b.t * 0.3 + b.ph) * 0.35, L = 0.62 * k * b.s;
        if (pj && EL && EL.on && EL.prjAt && EL.prjAt(pj, b, x, y - z, y, f * b.sp * k, 0, b.t, b.t + Math.max(4, Math.round((1 - q) * dist / b.sp)), null)) continue;
        ctx.save(); ctx.translate(x, y - z); ctx.scale(f, 1);
        for (const [dy, l, w] of [[-0.07, 1.8, 0.9], [0.0, 1.2, 0.75], [0.06, 2.4, 0.5], [0.12, 0.8, 0.6]]) { const g = ctx.createLinearGradient(-L * (0.3 + l), 0, -L * 0.25, 0); g.addColorStop(0, 'rgba(' + C + ',0)'); g.addColorStop(1, 'rgba(' + C + ',' + (0.55 * a * w).toFixed(3) + ')'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-L * (0.3 + l), dy * k); ctx.lineTo(-L * 0.25, dy * k - 1.2); ctx.lineTo(-L * 0.25, dy * k + 1.2); ctx.closePath(); ctx.fill(); }   // 速度線
        ctx.rotate(rot); ctx.fillStyle = 'rgba(' + C + ',' + (0.95 * a).toFixed(3) + ')'; ctx.beginPath(); ctx.moveTo(L * 0.5, 0); ctx.quadraticCurveTo(0, -L * 0.34, -L * 0.5, -L * 0.06); ctx.quadraticCurveTo(0, -L * 0.14, L * 0.5, 0); ctx.closePath(); ctx.fill();   // 月牙刃
        ctx.fillStyle = 'rgba(40,130,120,' + (0.7 * a).toFixed(3) + ')'; ctx.beginPath(); ctx.moveTo(L * 0.5, 0); ctx.quadraticCurveTo(0, -L * 0.14, -L * 0.5, -L * 0.06); ctx.quadraticCurveTo(0, -L * 0.04, L * 0.5, 0); ctx.closePath(); ctx.fill(); ctx.restore(); } },
      (o) => { const k = K(y0); for (const b of B) { b.t++; if (b.t < 0 || b.dead) continue; const x = x0 + f * (b.d + b.t * b.sp) * k, y = y0 + b.dy * k; if (nv && !b.v) { b.v = 1; V(P, 'blade', { x, y: y - b.z * k, life: Math.max(8, Math.round(dist / b.sp)), at: () => b.dead ? null : [x0 + f * (b.d + b.t * b.sp) * k, y0 + b.dy * k - (b.z + Math.sin(b.t * 0.25 + b.ph) * 0.08) * k] }); }
          for (const e of G.E) { if (!alive(e) || hit.has(e)) continue; if (Math.abs(e.x - x) < 0.3 * k * (e.ratio || 1) && Math.abs(e.y - y) < 0.35 * k) { hit.add(e); dmg(P, e, m, 0); KF().use('gale', () => KF().leaves(e.x, e.y, (e.ratio || 1) * 0.5, 2, { sp: 0.8, life: 26 })); } } } }); }
  /* ---------- 羽毛：千本櫻式（翻轉、搖擺、飄落），碰到敵人切割 ---------- */
  function featherFall(P, px, py, R, frames, m, col) { const F = [], C = col || '235,215,200', nv = von(P);
    KF().add(frames + 140, 'o', (ctx) => { if (nv) return; for (const p of F) { if (p.dead) continue; const k = K(p.y), sw = Math.sin(p.t * 0.08 + p.ph), fl = Math.cos(p.t * 0.2 + p.ph), L = p.L * k, x = p.x + sw * 0.3 * k, y = p.y - p.z * k;
        ctx.save(); ctx.translate(x, y); ctx.rotate(0.5 + sw * 0.6 + p.rot); ctx.scale(1, 0.35 + 0.65 * Math.abs(fl)); ctx.globalAlpha = p.a;
        ctx.fillStyle = 'rgba(' + C + ',.95)'; ctx.beginPath(); ctx.moveTo(-L * 0.5, 0); ctx.quadraticCurveTo(-L * 0.1, -L * 0.22, L * 0.5, -L * 0.02); ctx.quadraticCurveTo(-L * 0.1, L * 0.18, -L * 0.5, 0); ctx.fill();
        ctx.fillStyle = 'rgba(160,60,40,.75)'; ctx.fillRect(-L * 0.55, -0.6, L * 1.0, 1.2); ctx.restore(); } },
      (o, tt) => { if (tt < frames && tt % 3 === 0) for (let i = 0; i < 2; i++) { const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * R; F.push({ x: px + Math.cos(a) * r * HH(), y: py + Math.sin(a) * r * 0.4 * HH(), z: rnd(1.6, 2.6), sp: rnd(0.016, 0.026), ph: rnd(0, TAU), t: 0, L: rnd(0.26, 0.38), rot: rnd(-0.3, 0.3), a: 0 }); }
        for (const p of F) { if (p.dead) continue; if (nv && !p.v) { p.v = 1; V(P, 'feath', { x: p.x, y: p.y, life: Math.min(150, Math.round(p.z / p.sp) + 4), at: () => p.dead ? null : [p.x + Math.sin(p.t * 0.08 + p.ph) * 0.3 * K(p.y), p.y - p.z * K(p.y), 0.5 + Math.sin(p.t * 0.08 + p.ph) * 0.9 + p.rot] }); } p.t++; p.z -= p.sp; p.a = Math.min(1, p.t / 8); const k = K(p.y), sx = p.x + Math.sin(p.t * 0.08 + p.ph) * 0.3 * k; if (p.z <= 0) { p.dead = 1; continue; }
          for (const e of G.E) { if (!alive(e) || e.bb) continue; const ek = K(e.y), r = e.ratio || 1; if (Math.abs(e.x - sx) < 0.3 * ek * r && Math.abs(e.y - p.y) < 0.3 * ek && p.z * k < ek * r * 1.05) { p.dead = 1; if (!(G.t - (e.__fh || -99) < 14)) { e.__fh = G.t; dmg(P, e, m, 0); } KF().use('gale', () => KF().qi({ x: sx, y: e.y, z: p.z * k / ek, ang: rnd(-1, 1), len: 0.6, w: 0.05, dur: 2, life: 8, motes: 1 })); break; } } } }); }
  /* ---------- 落石：巨石從天落下，落地地裂＋小碎石＋揚塵 ---------- */
  function boulders(P, x0, y0, n, R, m) {
    for (let i = 0; i < n; i++) { const x = x0 + rnd(-R, R) * HH(), y = y0 + rnd(-R, R) * 0.35 * HH(), d = i * 6 + (i ? Math.floor(rnd(0, 4)) : 0), T = 14, s = rnd(0.8, 1.1), rot = rnd(-0.4, 0.4);
      VX.custom(() => {}, d + T + 1, 'o', { step: (q, tt) => { if (tt === d) { let t = 0; if (!V(P, 'rock', { x, y, T })) at('b_oni', 'oniking_falling_boulder', 0, 0, { fx: () => [x, y - (1 - Math.pow(Math.min(1, t / T), 2)) * 3.2 * K(y)], w: s, rot, life: T + 12, step: () => { t++; } }); }
        if (tt !== d + T) return; if (!V(P, 'rockHit', { x, y })) { VX.s2('fx_crack_m', { x, y, k: 0.9, sy: 0.55, l: 'g', life: 50 }); VX.s2('fx_debris', { x, y, k: 0.8, life: 30 }); VX.s2('fx_smoke', { x, y, z: 0.1 * K(y), k: 0.6, life: 36, a: 0.45 });
          KF().use('ember', () => KF().rocks(x, y, 6, 1.3)); } SC.shake = Math.max(SC.shake || 0, 5); for (const e of near(x, y, 0.9 * HH())) dmg(P, e, m, 1); } }); } }
  /* ---------- r3.576.0：茨木童子新版（Gemini 零件；120 後半段的 G.PFXN）：拳＝下砸＋火星、爪＝三爪痕留火、踏＝震地三段、凶氣、大掃 ---------- */
  function ibaHit(P, ev, sid, e, f) { const N = G.PFXN; if (!N || !N.T() || !N.T().ep('IM1')) return false; const PP = N.pal(N.PY.ibaraki), t = N.T(), y0 = P.y;
    if (ev.fx === 'stomp_dust') { ['IM2', 'IM3', 'IM4'].forEach((n, i) => t.later(i * 4, () => N.st(n, P.x, P.y, 2.6, f, PP, { g: 1, lift: 0, sy: 0.6, life: 320 }))); t.pt('fire_ember', P.x, P.y, N.KP(y0), 8, { sp: 6, rx: 1.2 }); return true; }
    if (ev.fx === 'physical_sweep') { const x = P.x + f * 0.9 * N.KP(y0); N.st(sid === 'B6' ? 'CN8' : 'SL2', x, P.y - 0.5 * N.KP(y0), sid === 'B6' ? 3.2 : 2.4, f, PP, { life: 320 }); t.pt('wind_dust', x, P.y, N.KP(y0), 6, { sp: 5, rx: 1.4 }); if (sid === 'B6') N.st('IM5', x + f * 0.5 * N.KP(y0), P.y, 3, f, N.CRK, { g: 1, life: 900 }); return true; }
    if (!e) return false; const ey = e.y - 0.5 * N.KP(e.y) * (e.ratio || 1);
    if (ev.fx === 'flame_rise') { N.st('FI4', e.x, e.y, 1.6, f, PP, { g: 1, lift: 0.45, life: 420 }); N.fireField(e.x, e.y, 0.6, 70); return true; }
    if (ev.fx === 'flame_drop') { N.st('EX8', e.x, e.y, 2.0, f, PP, { g: 1, lift: 0.4, life: 420 }); N.fireField(e.x, e.y, 0.8, 90); t.pt('fire_ember', e.x, e.y, N.KP(e.y), 10, { sp: 8 }); return true; }
    if (ev.fx === 'flame_contact') { N.st('CL1', e.x, ey, 1.7, f, PP, { life: 280 }); N.fireField(e.x, e.y, 0.45, 60); return true; }
    if (sid === 'A3') { ['EX2', 'EX3', 'EX4'].forEach((n, i) => t.later(i * 5, () => N.st(n, e.x, ey, 2.0, f, PP, { life: 300 }))); t.scorch(e.x, e.y, N.KP(e.y), 1.1, PP, 1400); return true; }
    if (ev.fx === 'heavy_hit' && sid === 'command') { N.st('DV4', e.x, ey, 1.9, f, PP, { life: 300 }); N.st('EX9', e.x, ey, 1.2, f, N.CRK, { life: 360 }); return true; }
    N.st(sid === 'smallCombo' ? 'IM5' : 'IM1', e.x, sid === 'smallCombo' ? e.y : ey + 0.3 * N.KP(e.y), sid === 'smallCombo' ? 2.2 : 1.5, f, sid === 'smallCombo' ? N.CRK : PP, { g: sid === 'smallCombo', life: 300 });
    t.pt('fire_ember', e.x, e.y, N.KP(e.y), 5, { sp: 5 }); return true; }
  /* ---------- r3.577.0：白丸（土黃・盾）／葛葉（狐火藍・符） ---------- */
  const SH = ['#c89a58', '#f2dcb0', '#2e1e0c'], KZ = ['#5aa0ff', '#dcebff', '#0c1a34'];
  function shiroHit(P, ev, sid, e, f) { const N = G.PFXN; if (!N || !N.T() || !N.T().ep('TH8')) return false; const PP = N.pal(SH), t = N.T();
    if (ev.fx === 'claw_rift') { const L = (ev.r || 150) / 64; for (let i = 0; i < 4; i++) t.later(i * 3, () => { const x = P.x + P.face * (0.6 + i * L / 4) * HH(); N.st('EA4', x, P.y, 1.1 + i * 0.12, f, PP, { g: 1, lift: 0.4, life: 520 }); t.pt('wind_dust', x, P.y, N.KP(P.y), 3, { sp: 4 }); });
      if (sid === 'B4') N.st('IM5', P.x + f * L * 0.5 * HH(), P.y, L * 1.1, f, N.CRK, { g: 1, life: 900 }); return true; }
    if (ev.fx === 'heavy_quake') return false;   /* 大招另由 finale 畫 */
    if (!e) return false; N.st('TH8', e.x - f * 0.2 * N.KP(e.y), e.y - 0.5 * N.KP(e.y), 0.5, f, PP, { life: 260 });   /* 盾波圖是直的：寬 0.5 ≈ 高 1.2 身高 */ KF().use('ember', () => KF().rocks(e.x, e.y, 3, 1)); return true; }
  function shiroGuard(P, proj) { const N = G.PFXN; if (!N || !N.T() || !N.T().ep('MA1')) return false; const PP = N.pal(SH);
    if (shiroGuard.on && !(G.t - (shiroGuard.hb || 0) < 12)) shiroGuard.on = 0;   /* r3.762.1：結界迴圈被清掉（換場、特效上限 360 時最舊的先被移除）就重開；原本 on 卡在 1，之後再也不畫結界，只剩碎殼（P4_9） */
    if (G.KF && G.KF.add && !shiroGuard.on) { shiroGuard.on = 1; shiroGuard.hb = G.t; let nx = 0; const tok = shiroGuard.tok = (shiroGuard.tok || 0) + 1;   /* r3.609.0：改回 Gemini 結界零件 MA1（r3.596 誤換成程式畫的漸層蛋），每 0.6 秒疊一層、跟著主角，護衛結束就停 */
      const at = () => [H.x, H.y - 0.56 * N.KP(H.y)];
      G.KF.add(2000, 'o', (ctx, u) => { if (tok !== shiroGuard.tok) return; shiroGuard.hb = G.t; const g = PY.hg; if (!g || g.n <= 0 || G.mode !== 'play') { shiroGuard.on = 0; shiroGuard.tok++; return; } if (u < nx) return; nx = u + 36;
        N.st('MA1', H.x, H.y, 1.7, 1, PP, { z: 0.56, life: 1100, a: 0.6, at }); }); }
    if (proj) N.st('P4_9', H.x + (P.face || 1) * 0.4 * N.KP(H.y), H.y - 0.6 * N.KP(H.y), 0.8, P.face || 1, PP, { life: 600 }); return true; }
  function shiroTaunt(P, f) { const N = G.PFXN; if (!N || !N.T()) return false; const PP = N.pal(SH); for (let i = 0; i < 2; i++) N.T().ring(P.x, P.y, N.KP(P.y), 1.6 + i * 0.5, PP, 460, -i * 120); return false; }   /* 嘲諷：土黃環兩圈，加在弁慶立誓上（不取代） */
  function shiroBig(P, x, y, f) { const N = G.PFXN; if (!N || !N.T() || !N.T().ep('EA4')) return false; const PP = N.pal(SH), t = N.T();
    ['IM2', 'IM3', 'IM4'].forEach((n, i) => t.later(i * 4, () => N.st(n, x, y, 3.2, f, PP, { g: 1, lift: 0, sy: 0.6, life: 360 })));
    for (let i = 0; i < 7; i++) t.later(6 + i * 2, () => { const a = i / 7 * TAU, px = x + Math.cos(a) * 1.3 * HH(), py = y + Math.sin(a) * 0.45 * HH(); N.st('EA4', px, py, 1.3, Math.cos(a) < 0 ? -1 : 1, PP, { g: 1, lift: 0.4, life: 700 }); });
    t.later(10, () => N.st('EA8', x, y, 1.6, f, PP, { g: 1, lift: 0.4, life: 700 })); KF().use('ember', () => KF().rocks(x, y, 10, 1.6)); SC.shake = Math.max(SC.shake || 0, 7); return true; }
  function kuzuHit(P, e, f) { const N = G.PFXN; if (!N || !N.T() || !N.T().ep('P2_5') || !e) return false; const PP = N.pal(KZ), ey = e.y - 0.5 * N.KP(e.y) * (e.ratio || 1);
    N.st('P2_5', e.x, ey, 0.7, f, PP, { life: 420 }); N.T().soul(e.x + 0.2 * N.KP(e.y), e.y, N.KP(e.y) * 0.4, PP, 480, 30); return true; }
  function kuzuCleanse() { const N = G.PFXN; if (!N || !N.T() || !N.T().ep('MA2')) return false; const PP = N.pal(KZ), t = N.T(); N.st('MA2', H.x, H.y, 1.1, 1, PP, { g: 1, lift: 0.45, life: 700, a: 0.6 });
    t.pt('wind_leaf', H.x, H.y, N.KP(H.y), 5, { sp: 3 }); return true; }
  /* 葛葉的陣：舊版晴明法陣（紫色五芒星）在淺色地面比較清楚 → 保留，只在陣內加狐火（魂火） */
  function kuzuZone(P, Z, f) { const N = G.PFXN; if (!N || !N.T()) return false; const PP = N.pal(KZ), t = N.T(), L = Math.max(40, Z.life);
    if (/bind/.test(Z.z || '')) for (let i = 0; i < 3; i++) t.later(i * 6, () => N.st('BD8', Z.x + rnd(-0.5, 0.5) * Z.r, Z.y, 0.9, f, PP, { g: 1, lift: 0.4, life: 700 }));
    t.loop(L, 8, 14, () => t.soul(Z.x + rnd(-0.7, 0.7) * Z.r, Z.y + rnd(-0.2, 0.2) * Z.r, N.KP(Z.y) * 0.35, PP, 520, 40)); return false; }
  function kuzuBig(P, x, y, f) { const N = G.PFXN; if (!N || !N.T() || !N.T().ep('MA3')) return false; const PP = N.pal(KZ), t = N.T();
    near(x, y, 2.2 * HH(), 6).forEach((q, i) => t.later(26 + i * 5, () => { if (!alive(q)) return; N.st('FI2', q.x, q.y - 0.5 * N.KP(q.y), 1.2, f, PP, { life: 360 }); })); return false; }   /* 大陣照舊（晴明法陣），陣內敵人另冒狐火三連 */
  /* ---------- r3.578.0：颯（青風・弓；箭本體維持舊圖，只疊氣流）／汐音（潮青・水／治療） ---------- */
  const HY = ['#6fdcc0', '#e0fff6', '#0c2a22'], SN = ['#4cc4e0', '#e0faff', '#0a2630'], ICE = ['#5aa8e0', '#cdeeff', '#10283a'];   /* 冰：不用純白，淺色地面上才不會一片白 */
  const HYW = new Set(['smallCombo', 'A3', 'A6', 'grandCombo']);
  function hayaProj(P, sid, f) { const N = G.PFXN; if (!N || !N.T() || !HYW.has(sid) || !N.T().ep('WI9')) return; const PP = N.pal(HY), k = N.KP(P.y), y = P.y - 0.55 * k;   /* 氣流感：箭出手時前方推風線＋風刃 */
    N.st('WI9', P.x + f * 1.4 * k, y, sid === 'A6' ? 3.0 : 2.2, f, PP, { life: 320, a: 0.8 }); N.st('WI1', P.x + f * 2.2 * k, y, sid === 'A6' ? 1.6 : 1.1, f, PP, { life: 300, a: 0.85 }); }
  function hayaMark(P, e) { const N = G.PFXN; if (!N || !N.T() || !e || !N.T().ep('P2_9')) return false; N.st('P2_9', e.x, e.y - 1.25 * N.KP(e.y) * (e.ratio || 1), 0.6, 1, N.pal(HY), { life: 900, a: 0.9 }); return true; }
  function hayaHitFx(P, e, ch) { const N = G.PFXN; if (!N || !N.T() || ch === 'ordinary' || !N.T().ep('WI3')) return; N.st('WI3', e.x, e.y - 0.5 * N.KP(e.y) * (e.ratio || 1), 0.9, 1, N.pal(HY), { life: 320, a: 0.8 }); }
  function hayaZone(P, Z, f) { const N = G.PFXN; if (!N || !N.T() || !N.T().ep('WI2')) return; const PP = N.pal(HY), t = N.T(), L = Math.max(40, Z.life);
    N.st('WI2', Z.x, Z.y, Math.max(1.2, Z.r * 1.6 / N.KP(Z.y)), f, PP, { g: 1, lift: 0.45, life: Math.min(1600, L * 16.7), a: 0.7 });
    if ((Z.r || 0) >= 110) for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.6, px = Z.x + Math.cos(a) * Z.r * 0.8, py = Z.y + Math.sin(a) * Z.r * 0.32; N.st('P4_2', px, py, 0.5, f, PP, { g: 1, lift: 0.4, rot: 0.5, life: Math.min(2000, L * 16.7), a: 0.9 }); }   /* 四羽插地 */
    t.loop(L, 9, 14, () => t.pt('wind_leaf', Z.x + rnd(-1, 1) * Z.r, Z.y, N.KP(Z.y), 2, { sp: 3 })); }
  function hayaBig(P, x, y, f) { const N = G.PFXN; if (!N || !N.T() || !N.T().ep('WI6')) return; const PP = N.pal(HY), t = N.T(); t.later(12, () => { N.st('WI6', P.x + f * 2.4 * N.KP(P.y), P.y - 0.6 * N.KP(P.y), 4.0, f, PP, { life: 420, a: 0.8 }); N.st('WI3', x, y - 0.6 * N.KP(y), 2.0, f, PP, { life: 420 }); }); }
  function shionHitFx(P, e, B2) { const N = G.PFXN; if (!N || !N.T() || !N.T().ep(B2 ? 'IC8' : 'P3_4')) return; N.st(B2 ? 'IC8' : 'P3_4', e.x, B2 ? e.y - 0.5 * N.KP(e.y) : e.y, B2 ? 1.0 : 1.1, 1, N.pal(B2 ? ICE : SN), { g: !B2, lift: 0.35, life: 320 }); }
  function shionHeal(P, sid) { const N = G.PFXN; if (!N || !N.T() || !N.T().ep('P4_7')) return false; const PP = N.pal(SN), t = N.T();
    const HT0 = PY.healTarget ? PY.healTarget() : H; for (const Q of [H].concat(PY.list)) { if (!Q || (Q !== H && Q.hp <= 0)) continue; if (Q !== HT0 && sid !== 'grandCombo' && sid !== 'A6') continue;   /* r3.596.0：特效畫在被補的人身上 */
      N.st('P4_7', Q.x, Q.y - 1.1 * N.KP(Q.y), 0.8, 1, PP, { sy: 1.5, life: 900, a: 0.6 }); for (let i = 0; i < 5; i++) t.later(i * 5, () => t.part(i % 2 ? 'P3_1' : 'P4_8', Q.x + rnd(-0.4, 0.4) * N.KP(Q.y), Q.y - rnd(0.1, 0.6) * N.KP(Q.y), N.KP(Q.y) * rnd(0.12, 0.22), { life: 700, col: PP[1], mode: 'lighter', a: 0.9, rise: 60, fi: 0.2 })); }
    if (/A2|A3/.test(sid)) for (const d of [-1, 1]) N.st('IL3', P.x + d * 0.5 * N.KP(P.y), P.y - 0.7 * N.KP(P.y), 1.1, d, PP, { life: 600, a: 0.8 });   /* 小曲／清歌：歌聲波紋 */
    return true; }
  function shionIce(P, x, y, R, f, big) { const N = G.PFXN; if (!N || !N.T() || !N.T().ep('IC7')) return false; const PP = N.pal(ICE), t = N.T(), r = R / N.KP(y) * 2.2;
    N.st('IC7', x, y, r, f, PP, { g: 1, lift: 0, sy: 0.55, life: 1400, a: 0.85 }); t.later(3, () => N.st('IC2', x, y, r * 0.85, f, PP, { g: 1, lift: 0.3, life: 500, a: 0.7 })); t.later(9, () => N.st('IC3', x, y, r * 0.9, f, PP, { g: 1, lift: 0.3, life: 900, a: 0.7 }));
    if (big) t.later(14, () => N.st('IC9', x, y, r * 1.1, f, PP, { g: 1, lift: 0.2, life: 1200, a: 0.6 })); t.pt('ice_snow', x, y, N.KP(y), 8, { sp: 4, rx: R / N.KP(y) }); return true; }
  function ibaSelf(P, f) { const N = G.PFXN; if (!N || !N.T()) return false; return N.st('CN9', P.x, P.y, 1.6, f, N.pal(N.PY.ibaraki), { g: 1, lift: 0.4, life: 700, a: 0.75 }); }   /* 鬼腕截陣／羅門護撤的架勢：凶氣 */
  /* ---------- 各夥伴：事件 ---------- */
  const at = (u, n, x, y, o) => clip(Object.assign({ u, n, x, y }, o || {}));
  function onEv(P, ev, c) { const id = P.id, sid = (c && c.sid) || '', e = tgOf(P, c), big = BIG.has(sid), f = P.face || 1, k = K(P.y);
    if (von(P)) { V.ev(P, ev, c, e, sid, big);   /* 新畫面；帶傷害的風刃照放 */
      if (ev.k === 'zone' && id === 'hayate') { const Z = PY.zones[PY.zones.length - 1]; if (Z && Z.P === P) { const w = Z.r * 2.3 / K(Z.y); windBlades(P, Z.x - f * w * 0.4 * K(Z.y), Z.y, f, 5, w * 0.9, 0.3, 0.25); } }
      if (big && c && !c.__pf2) { c.__pf2 = 1; finale(P, c, e, sid); } return; }
    if (ev.k === 'hit') {
      if (id === 'shiro' && shiroHit(P, ev, sid, e, f)) {}
      else if (id === 'shiro' && e) { VX.s2('fx_crack_s', { x: e.x, y: e.y, k: 0.7, sy: 0.55, l: 'g', life: 40 }); KF().use('ember', () => KF().rocks(e.x, e.y, 3, 1)); }
      if (id === 'ibaraki' && ibaHit(P, ev, sid, e, f)) {}   /* r3.575.1：新版零件 */
      else if (id === 'ibaraki' && e && /A2|A3|A4|B3|smallCombo/.test(sid)) at('b_ibaraki', 'ibaraki_claw_arc', e.x, e.y, { z: (e.ratio || 1) * 0.5, w: 1.5, flip: f < 0 });
      if (id === 'kuzuha' && kuzuHit(P, e, f)) {}
      else if (id === 'kuzuha' && e) at('b_seimei', 'fx_talisman_hit', e.x, e.y, { z: (e.ratio || 1) * 0.5, w: 0.9 }); }
    else if (ev.k === 'self' && id === 'ibaraki') ibaSelf(P, f);
    else if (ev.k === 'guard' && id === 'shiro' && !(PY.hg && PY.hg.P === P)) {}   /* r3.832.0：這次沒蓋盾（頭目戰間隔中）就不畫 */
    else if (ev.k === 'guard' && id === 'shiro' && shiroGuard(P, ev.proj)) {}
    else if (ev.k === 'guard' && id === 'shiro') { VX.s2('fx_smoke', { x: H.x, y: H.y, z: 0.05 * K(H.y), k: 0.5, life: 30, a: 0.55 }); KF().use('ember', () => KF().rocks(H.x, H.y, 4, 0.8)); }
    else if (ev.k === 'taunt' && id === 'shiro' && shiroTaunt(P, f)) {}
    else if (ev.k === 'taunt' && id === 'shiro') at('b_mb_benkei', 'benkei_vow_front', P.x, P.y, { z: 0.55, w: 1.6, flip: f < 0, life: 26 });
    else if (ev.k === 'heal' && id === 'shion' && shionHeal(P, sid)) {}
    else if (ev.k === 'heal' && id === 'shion') { const T0 = PY.healTarget ? PY.healTarget() : H; at('b_kappa', 'kappataisho_falls_column', T0.x, T0.y, { z: 1.0, w: 0.8, life: 30, a: 0.9 }); }
    else if (ev.k === 'cleanse' && id === 'kuzuha' && kuzuCleanse()) {}
    else if (ev.k === 'cleanse' && id === 'kuzuha') { at('b_seimei', 'fx_seal_flash', H.x, H.y, { z: 0.5, w: 1.4, life: 24 }); at('b_katashiro', 'katashiro_purify_calm', H.x, H.y, { z: 0.6, w: 1.1, life: 30 }); }
    else if (ev.k === 'mark' && id === 'hayate') hayaMark(P, e);
    else if (ev.k === 'proj' && id === 'hayate' && (hayaProj(P, sid, f), 0)) {}
    else if (ev.k === 'proj' && id === 'hayate') at('b_mb_ise', 'ise_yoshimori_string_glint', P.x + f * 0.4 * k, P.y, { z: 0.6, w: 0.9, flip: f < 0, life: 12 });
    else if (ev.k === 'zone') { const Z = PY.zones[PY.zones.length - 1]; if (!Z || Z.P !== P) return; const w = Z.r * 2.3 / K(Z.y), life = Z.life;
      if (id === 'kuzuha' && kuzuZone(P, Z, f)) {}
      else if (id === 'kuzuha') { at('b_seimei', 'fx_array_birth', Z.x, Z.y, { w, l: 'g', life: 20 }); VX.custom(() => {}, 20, 'g', { step: (q, tt) => { if (tt === 18) at('b_seimei', 'fx_array_pulse', Z.x, Z.y, { w, l: 'g', loop: 1, life: Math.max(20, life - 40) }); } }); VX.custom(() => {}, life, 'g', { step: (q, tt) => { if (tt === Math.max(30, life - 22)) at('b_seimei', 'fx_array_end', Z.x, Z.y, { w, l: 'g', life: 22 }); } }); }
      else if (id === 'hayate') { hayaZone(P, Z, f); at('b_mb_byakko', 'byakko_pounce_wind', Z.x, Z.y, { z: 0.4, w: Math.max(1.6, w * 0.8), flip: f < 0, life: 26 }); windBlades(P, Z.x - f * w * 0.4 * K(Z.y), Z.y, f, 5, w * 0.9, 0.3, 0.25); }
      else if (id === 'shion' && shionIce(P, Z.x, Z.y, Z.r, f, (Z.r || 0) >= 110)) {}
      else if (id === 'shion') { at('p_shion_fx', 'ice_tide', Z.x, Z.y, { z: 0.2, w: Math.max(1.4, w * 0.7), life: 30 }); at('p_shion_fx', 'freeze_snap', Z.x, Z.y, { z: 0.4, w: 1.1, life: 24 }); } }
    if (big && c && !c.__pf2) { c.__pf2 = 1; finale(P, c, e, sid); } }
  function finale(P, c, e, sid) { const id = P.id, f = P.face || 1, x = e ? e.x : P.x + f * HH() * 1.6, y = e ? e.y : P.y; VX.dimA = 0.3; VX.dimT = 22;
    if (V(P, 'fin', { x, y, sid, L: near(x, y, 2.2 * HH(), 6) })) {   /* 新畫面：只留帶傷害的部分 */
      if (id === 'shiro' && sid === 'B6') boulders(P, x, y, 5, 1.2, 0.8);
      else if (id === 'hayate') { if (sid === 'B6') { windBlades(P, P.x, P.y, f, 7, 5, 0.6, 0.3); featherFall(P, x, y, 2.0, 90, 0.3, '150,212,188'); } else VX.custom(() => {}, 20, 'o', { step: (q, tt) => { if (tt === 14) windBlades(P, P.x, P.y, f, 9, 6, 0.5, 0.35); } }); }
      else if (id === 'ibaraki') { SC.shake = Math.max(SC.shake || 0, 7); for (let i = 0; i < 3; i++) { const px = x + f * (i - 1) * 1.1 * HH(), py = y + (i - 1) * 0.12 * HH(); VX.custom(() => {}, i * 5 + 1, 'o', { step: (q, tt) => { if (tt === i * 5) { V(P, 'pil', { x: px, y: py }); for (const q2 of near(px, py, 0.8 * HH())) dmg(P, q2, 0.5, 1); } } }); } }
      return; }
    if (id === 'shiro') { if (sid === 'B6') boulders(P, x, y, 5, 1.2, 0.8); else if (shiroBig(P, x, y, f)) {} else { at('b_mb_benkei', 'benkei_vow_front', P.x, P.y, { z: 0.55, w: 1.8, flip: f < 0, life: 26 }); at('b_chigaeshi', 'chigaeshi_pillar_cracked', x, y, { w: 1.2, life: 60, hold: 0 }); VX.s2('fx_crack_m', { x, y, k: 1.1, sy: 0.55, l: 'g', life: 50 }); KF().use('ember', () => KF().rocks(x, y, 8, 1.5)); VX.s2('fx_smoke', { x, y, z: 0.1 * K(y), k: 1, life: 44, a: 0.6 }); } }
    else if (id === 'hayate') { if (sid !== 'B6') hayaBig(P, x, y, f); if (sid === 'B6') { windBlades(P, P.x, P.y, f, 7, 5, 0.6, 0.3); featherFall(P, x, y, 2.0, 90, 0.3, '150,212,188'); }
      else { at('b_susanoo', 'fx_wind_gather', P.x + f * 0.5 * K(P.y), P.y, { z: 0.6, w: 1.2, life: 18 }); VX.custom(() => {}, 20, 'o', { step: (q, tt) => { if (tt === 14) windBlades(P, P.x, P.y, f, 9, 6, 0.5, 0.35); } }); } }
    if (id === 'kuzuha' && sid !== 'B6') kuzuBig(P, x, y, f);
    if (id === 'kuzuha') { at('b_seimei', 'fx_array_birth', x, y, { w: 4.2, l: 'g', life: 24 }); VX.custom(() => {}, 24, 'g', { step: (q, tt) => { if (tt === 22) at('b_seimei', 'fx_array_pulse', x, y, { w: 4.2, l: 'g', loop: 1, life: 70 }); } });
      near(x, y, 2.2 * HH(), 6).forEach((q, i) => VX.custom(() => {}, 30 + i * 5, 'o', { step: (o, tt) => { if (tt === 24 + i * 5 && alive(q)) at('b_seimei', 'fx_talisman_hit', q.x, q.y, { z: (q.ratio || 1) * 0.5, w: 1.1 }); } })); }
    else if (id === 'ibaraki') { at('b_ibaraki', 'ibaraki_arm_burst', x, y, { z: 0.6, w: 2.6, life: 30 }); VX.s2('fx_crack_l', { x, y, k: 1.2, sy: 0.55, l: 'g', life: 60 }); KF().use('ember', () => { KF().rocks(x, y, 8, 1.4); KF().embers(x, y, 0.4, 14); });
      const N = G.PFXN, nw = N && N.T() && N.T().ep('FI4');   /* r3.576.0：火柱＝Gemini 火柱＋野太刀火焰地帶；沒載到用舊素材 */
      for (let i = 0; i < 3; i++) { const px = x + f * (i - 1) * 1.1 * HH(), py = y + (i - 1) * 0.12 * HH(); VX.custom(() => {}, i * 5 + 1, 'o', { step: (q, tt) => { if (tt === i * 5) { if (nw) { N.st('FI4', px, py, 1.9, f, N.pal(N.PY.ibaraki), { g: 1, lift: 0.45, life: 520 }); N.fireField(px, py, 0.7, 110); } else at('b_ezo', 'fx_fire_pillar', px, py, { w: 1.3, life: 40 }); for (const q2 of near(px, py, 0.8 * HH())) dmg(P, q2, 0.5, 1); } } }); }
      if (!nw) for (let i = 0; i < 4; i++) at('b_oni', 'oniking_fire', x + rnd(-1.2, 1.2) * HH(), y + rnd(-0.4, 0.4) * HH(), { w: rnd(0.45, 0.65), loop: 1, life: 90 }); SC.shake = Math.max(SC.shake || 0, 7); }
    else if (id === 'shion') { if (sid === 'B6' && shionIce(P, x, y, 1.6 * HH(), f, 1)) {} else if (sid === 'B6') { for (let i = 0; i < 3; i++) VX.custom(() => {}, i * 8 + 1, 'o', { step: (q, tt) => { if (tt === i * 8) at('p_shion_fx', 'ice_tide', x + f * (i - 1) * 1.1 * HH(), y, { z: 0.2, w: 2.0, flip: f < 0, life: 30 }); } }); }
      else { at('b_watatsumi', 'watatsumi_tsunami', x - f * 0.6 * HH(), y, { w: 3.6, flip: f < 0, life: 40 }); at('b_kappa', 'kappataisho_water_jet', P.x + f * 1.4 * K(P.y), P.y, { z: 0.5, w: 2.6, flip: f < 0, life: 26 }); } } }
  /* 颯的箭命中：原本白色命中特效拿掉，改成青葉碎風 */
  const dm0 = PY.dmg; PY.dmg = function (P, e, m, o) { const r = dm0.apply(this, arguments); try { if (von(P)) return r; if (P && P.id === 'hayate' && e && !(o && o.ch === 'pfx2') && KF()) { KF().use('gale', () => KF().leaves(e.x, e.y, (e.ratio || 1) * 0.55, 3, { sp: 0.9, life: 26 })); hayaHitFx(P, e, o && o.ch); }
    if (P && P.id === 'shion' && e && !(o && o.ch === 'pfx2') && !(e.__shT > G.t)) { e.__shT = G.t + 10; shionHitFx(P, e, P.cur && P.cur.sid === 'B2'); } } catch (x) {} return r; };   /* r3.578.0：颯非普攻命中加羽毛爆散；汐音命中加水花（霜音＝冰晶） */
  /* ---------- 掛上 ---------- */
  const run0 = PEV.run.bind(PEV); PEV.run = function (P, ev, c) { pctx++; let r; try { r = run0(P, ev, c); } finally { pctx--; } try { if (P && NEW.has(P.id)) onEv(P, ev, c); } catch (x) { console.warn('pfx2', x); } return r; };
  let rm = 0; const st0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { st0.apply(this, arguments); if (!rm && G.PKIT) { rm = 1; try { remap(); } catch (x) {} } if (G.t % 45 === 11) V.need(); if (G.t % 120 === 0) preload(); };
  G.PFX2F = { windBlades, featherFall, boulders };
})();

/* ===== r3.556 合併：原 121_pfx3.js 全文（隱藏夥伴 3 位特效；逐字搬入，兩檔本來就緊鄰載入，順序不變。原檔移到 js/_off 保留） ===== */
try {
(function () {
  const PY = G.PARTY, PEV = G.PEV, VX = G.VX, SC = G.SC; if (!PY || !PEV || !VX || !G.PFX2) return;
  const IDS = ['enno', 'takemikazuchi', 'yorimitsu']; IDS.forEach(id => G.PFX2.add(id));
  const KF = () => G.KF, F2 = () => G.PFX2F || {}, HH = G.FN.hh, S = G.FN.depth, K = G.FN.hhAt, TK = 1000 / 60;
  const rnd = G.FN.rnd, alive = G.FN.alive;
  const clip = o => G.KF && G.KF.clip ? G.KF.clip(o) : null, at = (u, n, x, y, o) => clip(Object.assign({ u, n, x, y }, o || {}));
  const later = (d, fn) => { if (d <= 0) return fn(); VX.custom(() => {}, d + 1, 'o', { step: (q, tt) => { if (tt === d) { try { fn(); } catch (x) { console.warn('pfx3', x); } } } }); };
  const dmg = (P, e, m, big) => { try { PY.dmg(P, e, m, { ch: 'pfx2', big }); } catch (x) {} };
  const near = (x, y, r, n) => G.E.filter(e => alive(e) && !e.bb && Math.hypot(e.x - x, (e.y - y) * 1.6) < r).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)).slice(0, n || 99);
  const inLane = (x0, y0, f, len, w) => G.E.filter(e => alive(e) && !e.bb && (e.x - x0) * f > -0.2 * HH() && (e.x - x0) * f < len && Math.abs(e.y - y0) < w);
  const tgOf = (P, c) => { const e = c && alive(c.tg) ? c.tg : P.tg; return alive(e) ? e : null; };
  const durF = (u, n) => { const U = G.ANIM.get(u), r = U && ((U.act && U.act[n]) || (U.fx && U.fx[n])); return r ? Math.round(G.ANIM.dur(r) / TK) : 30; };
  const PACKS = { enno: ['b_ezo', 'b_ibaraki', 'b_mb_zenki', 'b_mb_goki', 'b_susanoo'], takemikazuchi: ['b_raiju', 'b_susanoo'], yorimitsu: ['b_yoshitsune', 'b_susanoo'] };
  const asked = {}; function preload() { for (const P of PY.list) for (const u of PACKS[P.id] || []) if (!asked[u] && !G.ANIM.get(u)) { asked[u] = 1; try { const q = G.ANIM.load(u); if (q && q.catch) q.catch(() => { asked[u] = 0; }); } catch (x) { asked[u] = 0; } } }
  const BIG = new Set(['grandCombo', 'A6', 'B6']), V = G.PFXV, PX = id => PY.list.find(q => q && q.id === id), nvx = id => { const P = PX(id); return V.on(P) ? P : null; };

  /* ======================= 役小角 ======================= */
  /* 新畫面：綠魂火飛過去炸開（傷害、時間同 soulBomb） */
  function vBomb(P, e, m, sid) { const x0 = P.x, y0 = P.y, Tn = 12; let ex = e.x, ey = e.y; V(P, 'bomb', { x: x0, y: y0, sid, life: Tn + 1, at: t => { if (alive(e)) { ex = e.x; ey = e.y; } const u = Math.min(1, t / Tn); return [x0 + (ex - x0) * u, y0 + (ey - y0) * u - 0.6 * K(y0) - Math.sin(u * Math.PI) * 0.7 * K(y0)]; } });
    later(Tn, () => { V(P, 'phit', { x: ex, y: ey, sid }); for (const q of near(ex, ey, 0.9 * HH())) if (q !== e) dmg(P, q, m, 0); }); }
  function fireBomb(P, e, m) { const x0 = P.x, y0 = P.y, z0 = 0.9, T = 12; let t = 0, ex = e.x, ey = e.y;
    at('b_ezo', 'fx_firebolt', 0, 0, { fx: () => { if (alive(e)) { ex = e.x; ey = e.y; } const u = Math.min(1, t / T); return [x0 + (ex - x0) * u, y0 + (ey - y0) * u - Math.sin(u * Math.PI) * 0.9 * K(y0)]; }, z: z0 * 0.6, w: 0.7, flip: ex < x0, life: T, step: () => { t++; } });
    later(T, () => { at('b_ezo', 'fx_firebolt_hit', ex, ey, { z: 0.45, w: 1.1 }); at('b_ezo', 'fx_ember_burst', ex, ey, { z: 0.35, w: 1.3 }); KF().use('ember', () => KF().embers(ex, ey, 0.4, 10));
      for (const q of near(ex, ey, 0.9 * HH())) if (q !== e) dmg(P, q, m, 0); }); }
  /* r3.601.0：役小角的「火彈」改魂火（綠；朱行逐影＝赤），傷害照舊 */
  const AKA = ['#e05a3a', '#ffd8c0', '#2a0a04'];
  function ennoHitFx(e, sid) { const t = T(); if (!t || !e) return false; const G1 = pal(sid === 'A2' ? AKA : PY_.enno), V = pal(PY_.ennoS), k = KP(e.y);
    t.soul(e.x, e.y, k * 0.6, G1, 480, 30); t.part('P2_4', e.x, e.y, k * 1.1, { sy: 0.42, life: 520, col: V[0], mode: 'lighter', a: 0.6, spin: 0.004, fi: 0.1 }); return true; }
  function soulBomb(P, e, m, sid) { if (V.on(P)) return vBomb(P, e, m, sid); const EL = G.YSK && G.YSK.ELFX; if (!EL || !EL.on || !EL.prjAt || !T()) return fireBomb(P, e, m);
    const x0 = P.x, y0 = P.y, Tn = 12, h = {}; let t = 0, ex = e.x, ey = e.y;
    VX.custom((o, ctx) => { const u = Math.min(1, t / Tn), x = x0 + (ex - x0) * u, gy = y0 + (ey - y0) * u, y = gy - 0.6 * K(gy) - Math.sin(u * Math.PI) * 0.7 * K(y0);
      EL.prjAt(sid === 'A2' ? 'p_enno_aka' : 'p_enno', h, x, y, gy, (ex - x0) / Tn, 0, t, Tn + 6, null); }, Tn + 1, 'o', { step: () => { t++; if (alive(e)) { ex = e.x; ey = e.y; } } });
    later(Tn, () => { ennoHitFx({ x: ex, y: ey }, sid); for (const q of near(ex, ey, 0.9 * HH())) if (q !== e) dmg(P, q, m, 0); }); }
  /* r3.601.0：汐音／役小角飛行中的投射物改 205 零件（水彈／魂火），命中特效在實際命中時播 */
  PY.projDraw = p => { if (V.on(p.P)) { if (!p._v) { p._v = 1; V(p.P, 'fly', { x: p.x, y: p.y, sid: p.sid, life: Math.max(6, p.life + 4), at: () => p.life > 0 && PY.proj.includes(p) ? [p.x, p.y] : null }); } if (p.P.id !== 'hayate') return true; }   /* 颯的箭本體照舊圖，只加風尾 */
    const EL = G.YSK && G.YSK.ELFX, id = p.P && p.P.id; if (!EL || !EL.on || !EL.prjAt || (id !== 'shion' && id !== 'enno')) return false;
    const n = id === 'shion' ? 'p_shion' : p.sid === 'A2' ? 'p_enno_aka' : 'p_enno'; p._dt = (p._dt || 0) + 1; return EL.prjAt(n, p, p.x, p.y, p.gy, p.vx, 0, p._dt, p._dt + Math.max(0, p.life), null); };
  PY.onProjHit = (p, e) => { if (V(p.P, 'phit', { x: e.x, y: e.y, sid: p.sid })) return true; const id = p.P && p.P.id; if (!T()) return false; if (id === 'shion') return true; if (id === 'enno') return ennoHitFx(e, p.sid); return false; };   /* 汐音的水花由 dmg 掛鉤（shionHitFx）放 */
  function zenki(P, f, big) { const k = K(P.y), x = P.x + f * 0.9 * k, y = P.y, T = durF('b_mb_zenki', 'zenki_cleave_right3q'), hitT = Math.round(T * 0.55), L = (big ? 5 : 4) * HH();
    const nv = V.on(P); if (!nv) at('b_mb_zenki', 'zenki_vow_sigil', x, y, { w: 2.2, l: 'g', life: T + 10, a: 0.85 });
    at('b_mb_zenki', 'zenki_cleave_right3q', x, y, { w: big ? 2.6 : 2.2, flip: f < 0, life: T + 6 });
    later(hitT, () => { const cx = x + f * L * 0.45; if (nv) V(P, 'zen', { x, y, f, L9: L / HH() }); else { at('b_ibaraki', 'ibaraki_claw_arc', cx, y, { z: 0.5, w: L / HH() * 0.75, flip: f < 0, life: 22 });   // 前鬼劈斬原圖偏白（39%），改用赤色爪弧
      for (let i = 1; i <= 4; i++) { const px = x + f * L * i / 4.4; later(i * 2, () => { VX.s2('fx_crack_m', { x: px, y, k: 1.0, sy: 0.55, l: 'g', life: 60 }); KF().use('ember', () => KF().rocks(px, y, 5, 1.3)); }); }
      at('b_mb_zenki', 'zenki_rush_dust', x + f * L * 0.3, y, { w: 2.4, flip: f < 0, life: 26, a: 0.8 }); } SC.shake = Math.max(SC.shake || 0, 9);
      for (const e of inLane(x, y, f, L, 0.9 * k)) dmg(P, e, big ? 1.6 : 1.2, 1); }); return T; }
  function goki(P, f, d) { later(d, () => { const k = K(P.y), x = P.x - f * 0.2 * k, y = P.y + 0.15 * k, T = durF('b_mb_goki', 'goki_pour_right3q'), L = 7 * HH(), hit = new Set();
    at('b_mb_goki', 'goki_pour_right3q', x, y, { w: 2.2, flip: f < 0, life: T + 6 }); at('b_mb_goki', 'goki_vessel_cue', x + f * 0.5 * k, y, { z: 1.0, w: 1.0, life: 20 });
    later(Math.round(T * 0.45), () => { if (!V(P, 'pour', { x: x + f * 1.0 * k, y, f })) at('b_mb_goki', 'goki_pour_arc', x + f * 1.0 * k, y, { z: 0.6, w: 2.2, flip: f < 0, life: 24 });
      for (let i = 0; i < 6; i++) later(i * 4, () => { const px = x + f * (1.4 + i * 1.05) * HH(); if (!V(P, 'water', { x: px, y, f })) at('b_mb_goki', 'goki_water_line', px, y, { w: 1.7, flip: f < 0, life: 30, l: 'g' });
        for (const e of G.E) if (alive(e) && !e.bb && !hit.has(e) && Math.abs(e.x - px) < 0.7 * HH() && Math.abs(e.y - y) < 0.9 * k) { hit.add(e); dmg(P, e, 1.2, 1); } }); }); }); }
  /* r3.576.0：役小角新版（綠＝行法、紫＝役靈）：杖擊＝綠色下砸＋光點；投射＝紫魂火起手；指令＝目標咒陣；退步＝小旋風；護甲＝符文護盾；回風路＝落葉旋渦 */
  function ennoNew(P, ev, c, e, sid, f) { const t = T(); if (!t || !t.ep('IM1')) return false; const G1 = pal(PY_.enno), V = pal(PY_.ennoS);
    if (ev.k === 'self') { st('WI2', P.x, P.y, 1.3, f, G1, { g: 1, lift: 0.45, life: 420 }); t.pt('wind_leaf', P.x, P.y, KP(P.y), 6, { sp: 4 }); return true; }
    if (ev.k === 'armor') { st('MA4', P.x, P.y - 0.6 * KP(P.y), sid === 'B6' ? 2.0 : 1.5, f, G1, { life: 900, a: 0.8 }); if (sid === 'B6') st('MA1', P.x, P.y - 0.5 * KP(P.y), 3.0, f, G1, { life: 1400, a: 0.5 }); return true; }
    if (ev.k === 'zone') { const Z = PY.zones[PY.zones.length - 1]; if (!Z || Z.P !== P) return true; st('WI8', Z.x, Z.y, Z.r * 2.2 / KP(Z.y), f, G1, { g: 1, lift: 0.3, life: Math.min(Z.life, 120) * TK, a: 0.7 });
      t.loop(Math.min(Z.life, 180), 8, 12, () => t.pt('wind_leaf', Z.x + rnd(-1, 1) * Z.r, Z.y, KP(Z.y), 2, { sp: 3 })); return true; }
    if (ev.k === 'proj') { t.soul(P.x + f * 0.4 * KP(P.y), P.y - 0.3 * KP(P.y), KP(P.y) * 0.6, V, 420, 30); return false; }   /* r3.601.0：命中特效改在實際命中時（PY.onProjHit） */   /* 風刃（帶傷害）照舊 */
    if (ev.k !== 'hit' || BIG.has(sid)) return false;
    if (sid === 'command' && e) { t.part('P2_4', e.x, e.y, KP(e.y) * 2.0, { sy: 0.42, life: 900, col: V[0], mode: 'lighter', a: 0.9, spin: 0.003, fi: 0.1 }); for (let i = 0; i < 4; i++) t.later(i * 4, () => t.soul(e.x + rnd(-0.5, 0.5) * KP(e.y), e.y, KP(e.y) * 0.45, V, 520, 40)); return false; }
    if (!e) return false; st('IM1', e.x, e.y - 0.2 * KP(e.y), 1.4, f, G1, { life: 280 }); for (let i = 0; i < 3; i++) t.part('P4_8', e.x + rnd(-0.3, 0.3) * KP(e.y), e.y - rnd(0.2, 0.8) * KP(e.y), KP(e.y) * 0.22, { life: 500, col: G1[1], mode: 'lighter', a: 0.9, rise: 40, fi: 0.2 });
    if (ev.stun) t.pt('wind_leaf', e.x, e.y, KP(e.y), 4, { sp: 4 }); return false; }   /* 打擊後照舊放火彈（帶濺射傷害） */
  function enno(P, ev, c, e, sid, f) { if (V.on(P)) V.ev(P, ev, c, e, sid, BIG.has(sid)); else if (ennoNew(P, ev, c, e, sid, f)) return;
    if (ev.k === 'proj') { const pw = F2().windBlades; if (pw) pw(P, P.x, P.y, f, 4, 6, 0.4, 0.25, undefined, 'p_enno_s'); return; }
    if (ev.k === 'hit' && e && !BIG.has(sid) && (ev.fx || sid !== 'ordinary')) soulBomb(P, e, 0.35, sid);
    if (ev.k === 'zone' && !V.on(P)) { const Z = PY.zones[PY.zones.length - 1]; if (Z && Z.P === P) at('b_susanoo', 'fx_wind_path', Z.x, Z.y, { w: Z.r * 2.4 / K(Z.y), l: 'g', life: Math.min(Z.life, 90), a: 0.85 }); } }
  function ennoBig(P, c, sid, f) { if (V(P, 'fin', { x: P.x, y: P.y, sid })) {} else if (T()) { st('MA3', P.x, P.y, 3.0, f, pal(PY_.ennoS), { g: 1, lift: 0, sy: 0.6, life: 1400, a: 0.9 }); if (sid === 'A6') later(10, () => st('P4_7', P.x + f * 2 * HH(), P.y - 1.2 * KP(P.y), 1.6, f, pal(PY_.enno), { sy: 1.6, life: 900, a: 0.7 })); }   /* 起手召喚陣（紫）；兩界渡加光柱 */
    if (sid === 'B6') { zenki(P, f, 0); return; } const T = zenki(P, f, sid === 'grandCombo'); goki(P, f, Math.round(T * 0.5)); }

  /* ======================= r3.575.0：Gemini 零件（205 ELFX.T）共用 ======================= */
  const T = () => G.YSK && G.YSK.ELFX && G.YSK.ELFX.on && G.YSK.ELFX.T;
  const PY_ = { yorimitsu: ['#7fa6e0', '#e6f0ff', '#121a2a'], takemikazuchi: ['#ffc23a', '#fff3c8', '#3a2806'], bolt: ['#ffd24a', '#fffbe8', '#2a2010'] };
  const KP = y => HH() * S(y) * 1.2;   /* 夥伴特效基準：身高 ×1.2（原本素材多半只有 0.8～1.1 倍，太小） */
  /* 單格圖（三層：墨底／主色／淡核心）；n＝零件名，w＝身高倍，o.rot／o.g（貼地，往上抬半張） */
  function st(n, x, y, w, f, P, o) { const t = T(); if (!t || !t.ep(n)) return false; o = o || {}; const k = KP(y), W = w * k, yy = o.g ? y - t.hOf(n, W) * (o.lift === undefined ? 0.35 : o.lift) : y - (o.z || 0) * k;
    t.inked(n, x, yy, W, Object.assign({ f, rot: o.rot || 0, life: o.life || 300, mode: 'lighter', fi: 0.05, fp: 2, sy: o.sy || 1 }, o.at ? { at: o.at, fi: 0.25, fp: 1.4 } : {}), P, o.a || 0.85); return true; }
  const P_ = (P) => { const t = T(), c = PY_[P.id]; return c && t ? [c[0], t.mix(c[0], '#ffffff', 0.25), c[2]] : c; };   /* 中心只混 25% 白：淺色地面上不會一片白 */
  const CRK = ['#6a5038', '#a88a66', '#1a120a'];   /* 地裂用土色（白色地裂看起來像閃電） */
  PY_.ibaraki = ['#e2452a', '#ffd0a0', '#2a0a04']; PY_.enno = ['#7fd860', '#e4ffd2', '#12260a']; PY_.ennoS = ['#b07cff', '#efe2ff', '#1e1030'];
  const pal = c => { const t = T(); return t ? [c[0], t.mix(c[0], '#ffffff', 0.25), c[2]] : c; };
  /* 燃燒地帶（野太刀火焰零件）：R＝身高倍半徑，life＝格 */
  const fireField = (x, y, R, life) => { const EL = G.YSK && G.YSK.ELFX; if (EL && EL.KIND && T()) EL.KIND.field(null, {}, EL.PAL.fire, x, y, KP(y), life, y, R); };
  G.PFXN = { st, KP, T, pal, PY: PY_, CRK, fireField };   /* 前半段（白丸／茨木／…）共用 */

  /* ======================= 建御雷 ======================= */
  /* 錨點在上緣的素材（落雷）：往上抬一整個圖高，讓雷尖落在目標腳下 */
  const hz = (u, n, w) => { const U = G.ANIM.get(u), r = U && ((U.act && U.act[n]) || (U.fx && U.fx[n])); if (!r) return 0; return w * Math.max(...r.f.map(f => f[3])) / Math.max(...r.f.map(f => f[2])); };
  /* 落雷：新版＝雷電零件三段（主幹→細枝→落地電爆＋電地紋），金色；零件沒載到退回舊素材 */
  const bolt = (x, y, w) => { w = w || 1.0; { const P0 = nvx('takemikazuchi'); if (P0) { V(P0, 'bolt', { x, y, w }); return; } } const EL = G.YSK && G.YSK.ELFX, t = T();
    if (t && EL.KIND && EL.KIND.strike && t.ep('P1_1')) { const c = PY_.bolt, P = [c[0], t.mix(c[0], '#ffffff', 0.5), c[2]]; if (EL.KIND.strike(null, {}, P, x, y, KP(y) * w, 0, y, 0.7 * w) !== false) return; }
    at('b_raiju', 'raijuo_bolt', x, y, { z: hz('b_raiju', 'raijuo_bolt', w) * 0.97, w, life: 18 }); at('b_susanoo', 'fx_lightning_hit', x, y, { z: 0.3, w: 0.8, life: 14 }); };
  function boltRain(P, x, y, R, n, gap, m) { for (let i = 0; i < n; i++) later(i * gap, () => { const q = near(x, y, R * HH()), t = q.length && Math.random() < 0.7 ? q[Math.floor(Math.random() * q.length)] : null;
      const bx = t ? t.x : x + rnd(-R, R) * HH(), by = t ? t.y : y + rnd(-R, R) * 0.35 * HH(); bolt(bx, by, 1.0); for (const e of near(bx, by, 0.7 * HH())) dmg(P, e, m, 1); SC.shake = Math.max(SC.shake || 0, 4); }); }
  function boltLine(P, f, n, gap, step, m) { const x0 = P.x, y0 = P.y, hit = new Set(), PP = P_(P);
    for (let i = 0; i < n; i++) later(i * gap, () => { const x = x0 + f * (0.8 + i * step) * HH(); bolt(x, y0, 0.95); if (!V.on(P) && !st('P1_4', x - f * 0.45 * step * HH(), y0 - 0.15 * KP(y0), step * 1.1, f, PP, { life: 220 })) at('b_raiju', 'raijuo_ground_impact', x, y0, { w: 1.3, l: 'g', life: 24 });
      for (const e of G.E) if (alive(e) && !e.bb && !hit.has(e) && Math.abs(e.x - x) < step * 0.6 * HH() && Math.abs(e.y - y0) < 0.9 * K(y0)) { hit.add(e); dmg(P, e, m, 1); } SC.shake = Math.max(SC.shake || 0, 5); }); }
  /* 近身刀光（金）：三連依序劈／掃／交叉；命中加電火花 */
  const SLN = ['SL1', 'SL2', 'SL3'];
  function tSlash(P, e, f, i, w) { if (V(P, 'cut', { x: e.x, y: e.y, f, i, w })) return; const PP = P_(P), x = e.x - f * 0.1 * KP(e.y), y = e.y - 0.5 * KP(e.y) * (e.ratio || 1); st(SLN[i % 3], x, y, w || 1.5, f, PP, { life: 240 }); const t = T(); if (t) { t.part('P1_5', e.x, y, KP(e.y) * 0.7, { life: 200, col: PP[1], mode: 'lighter', a: 1, fi: 0.05 }); t.pt('thunder_spark', e.x, e.y, KP(e.y), 5, { sp: 6 }); } }
  function take(P, ev, c, e, sid, f) { if (ev.k !== 'hit') return; const PP = P_(P);
    if (sid === 'command') { boltLine(P, f, 5, 3, 0.9, 0.3); return; }
    if (sid === 'B3') { const t = T(); if (V(P, 'drum', {})) {} else if (t && t.ep('P1_8')) t.part('P1_8', P.x, P.y - 1.6 * KP(P.y), KP(P.y) * 1.0, { life: 420, col: PP[0], mode: 'lighter', a: 0.9, grow: 0.2, fi: 0.1 });   /* 雷鼓：頭上聚電球，每拍一道小雷 */
      for (const q of near(e ? e.x : P.x, e ? e.y : P.y, 1.6 * HH(), 4)) bolt(q.x, q.y, 0.7); return; }
    if (sid === 'B6') { const x = e ? e.x : P.x + f * 2 * HH(), y = e ? e.y : P.y; for (const q of near(x, y, 3 * HH(), 8)) later(rnd(0, 8) | 0, () => alive(q) && bolt(q.x, q.y, 0.9)); SC.shake = Math.max(SC.shake || 0, 5); return; }
    if (sid === 'B2' || sid === 'B4') { if (V(P, 'quake', { r: (ev.r || 110) / HH() })) return; const t = T(); if (t && t.ep('P1_9')) { const R = (ev.r || 110) / 64; t.part('P1_9', P.x, P.y, KP(P.y) * R * 1.6, { sy: 0.55, life: 600, col: PP[0], mode: 'lighter', a: 0.9, grow: 0.25, fi: 0.05, fp: 2 }); t.part('P1_3', P.x, P.y - 0.1 * KP(P.y), KP(P.y) * R * 1.2, { sy: 0.7, life: 320, col: PP[1], mode: 'lighter', a: 1, grow: 0.3, fi: 0.04 }); } return; }
    if (BIG.has(sid) || !e) return;
    if (ev.dash) { if (!V(P, 'dash', {})) st('TD5', P.x - f * 0.6 * KP(P.y), P.y - 0.5 * KP(P.y), 2.2, f, PP, { life: 260 }); tSlash(P, e, f, 2, 1.6); return; }   /* 雷步／霹靂追刃：雷光突進殘影 */
    if (ev.ranged) { bolt(e.x, e.y, 1.0); return; }
    tSlash(P, e, f, Math.round((ev.t || 0) / 260), ev.charge ? 1.8 : 1.4); }
  function takeBig(P, c, sid, f, e) { const x = e ? e.x : P.x + f * 2 * HH(), y = e ? e.y : P.y, PP = P_(P), t = T();
    if (sid === 'grandCombo') { if (!V(P, 'cloud', { x, y }) && !(t && t.ep('P1_6') && (t.part('P1_6', x, y - 2.8 * KP(y), KP(y) * 5, { life: 2200, col: '#b8a060', mode: 'lighter', a: 0.75, grow: 0.12, fi: 0.12 }), 1))) at('b_raiju', 'raijuo_storm_cloud', x, y, { z: 2.3, w: 5.5, loop: 1, life: 130, a: 0.9 });
      boltRain(P, x, y, 4, 8, 11, 0.6); later(90, () => { if (!V(P, 'ring', { x, y }) && !(t && t.part('P1_9', x, y, KP(y) * 6, { sy: 0.5, life: 900, col: PP[0], mode: 'lighter', a: 0.9, grow: 0.2, fi: 0.04 }))) at('b_raiju', 'raijuo_ground_impact', x, y, { w: 2.6, l: 'g', life: 30 }); }); }
    else if (sid === 'A6') { const nv = V(P, 'sky', { x, y }); if (!nv) st('SL1', x, y - 1.2 * KP(y), 3.6, f, PP, { rot: -1.2 * f, life: 340 }); later(6, () => { bolt(x, y, 1.3); if (!nv) st('IM5', x, y, 3.2, f, CRK, { g: 1, life: 900 }); }); boltLine(P, f, 8, 2, 0.9, 0.9); } }

  /* ======================= 源賴光 ======================= */
  let flipT = 0;
  /* 居合一閃：新版＝刀氣飛斬（SL8）＋交叉命中星；w＝身高倍 */
  function iai(P, x, y, f, w) { if (V(P, 'iai', { x, y, f, w })) return; const PP = P_(P); if (st('SL8', x, y - 0.5 * KP(y), w * 0.9, f, PP, { life: 300 })) { st('SL9', x, y - 0.5 * KP(y), w * 0.45, f, PP, { life: 220 }); return; } at('b_yoshitsune', 'fx_yoshitsune_iai_slash', x, y, { z: 0.5, w, flip: f < 0, life: 18 }); }
  function streak(P, x, y, f, w, i, rot) { if (V(P, 'cut', { x, y, f, w, i, rot })) return; const PP = P_(P); if (st(SLN[i % 3], x, y - 0.5 * KP(y), w * 1.25, f, PP, { rot: rot || 0, life: 240 })) return; at('b_yoshitsune', 'fx_yoshitsune_combo_streaks', x, y, { z: 0.5, w, flip: f < 0, rot: rot || 0, life: 14 }); }
  function yori(P, ev, c, e, sid, f) { const PP = P_(P);
    if (ev.k === 'self') { if (V(P, 'self', { life: Math.round((ev.dur || 1) * 60) })) return; const t = T(); if (t && t.ep('MA1')) t.part('MA1', P.x, P.y - 0.55 * KP(P.y), KP(P.y) * 1.5, { life: 700, col: PP[0], mode: 'lighter', a: 0.55, sx0: 0.8, sx1: 1, fi: 0.1 }); return; }   /* 架勢：身上結界 */
    if (ev.k !== 'hit') return;
    const nv = V.on(P); if (sid === 'B6') { if (ev.t >= 1500) { if (!nv) at('b_susanoo', 'fx_parry_spark', P.x + f * 0.4 * K(P.y), P.y, { z: 0.6, w: 1.1, life: 16 }); const L = 3 * HH();
        later(4, () => { iai(P, P.x + f * L * 0.5, P.y, f, 3.4); if (!nv) st('SL4', P.x + f * L * 0.5, P.y - 0.5 * KP(P.y), 2.6, f, PP, { life: 320 }); for (const q of inLane(P.x, P.y, f, L, 0.9 * K(P.y))) dmg(P, q, 1.0, 1); SC.shake = Math.max(SC.shake || 0, 6); }); }
      else if (e) { iai(P, e.x, e.y, f, 2.2); const t = T(); if (nv) V(P, 'gate', {}); else if (t && t.ep('P2_4')) t.part('P2_4', P.x, P.y, KP(P.y) * 2.4, { sy: 0.42, life: 1400, col: PP[0], mode: 'lighter', a: 0.8, spin: 0.002, fi: 0.1 }); } return; }   /* 鎮惡門：先斬＋腳下架勢陣 */
    if (BIG.has(sid) || !e) return;
    if (sid === 'B2') { if (V(P, 'blunt', { x: e.x, y: e.y })) return; st('IM1', e.x, e.y, 1.5, f, ['#c49a5a', '#f0d9ad', '#2e2010'], { g: 1, life: 260 }); const t = T(); if (t) t.pt('wind_dust', e.x, e.y, KP(e.y), 4, { sp: 4 }); return; }   /* 鞘打＝鈍擊 */
    if (ev.dash) { if (!V(P, 'dash', {})) st('TH3', P.x - f * 0.5 * KP(P.y), P.y, 2.0, f, PP, { g: 1, life: 260 }); }   /* 追隙／影步：踏步殘影 */
    if (ev.big || ev.useMikiri) { iai(P, e.x, e.y, f, 2.6); return; }
    if (sid === 'A4' && ev.t >= 800) { if (V(P, 'cut', { x: e.x, y: e.y, f, w: 2.0, i: 3 })) return; st('SL3', e.x, e.y - 0.5 * KP(e.y), 2.2, f, PP, { life: 280 }); return; }
    if (sid === 'smallCombo' || sid === 'B4') { if (V(P, 'cut', { x: e.x, y: e.y, f, w: 2.0, i: 0 })) return; st('SL2', e.x, e.y - 0.5 * KP(e.y), 2.3, f, PP, { life: 280 }); if (sid === 'B4') { const t = T(); if (t) t.pt('wind_dust', P.x, P.y, KP(P.y), 4, { sp: 4 }); } return; }
    if (ev.fx || sid === 'ordinary') streak(P, e.x, e.y, (flipT++ % 2) ? -f : f, 1.3, Math.round((ev.t || 0) / 260), rnd(-0.25, 0.25)); }
  function yoriBig(P, c, sid, f) { if (sid === 'B6') return; const PP = P_(P), nv = V(P, 'fin', {}); if (!nv) at('b_yoshitsune', 'fx_yoshitsune_sword_aura', 0, 0, { fx: () => [P.x, P.y], z: 0.5, w: 1.6, life: 30, a: 0.9 });
    if (!nv) st('SL4', P.x, P.y - 0.5 * KP(P.y), 3.0, f, PP, { life: 360 });   /* 起手：迴旋斬環 */
    const L = near(P.x + f * 2 * HH(), P.y, 4 * HH(), 6); L.forEach((q, i) => later(14 + i * 5, () => { if (!alive(q)) return; const ff = Math.sign(q.x - P.x) || f;
      iai(P, q.x, q.y, ff, 2.8); streak(P, q.x, q.y, ff, 2.0, i, rnd(-0.4, 0.4)); dmg(P, q, sid === 'grandCombo' ? 1.0 : 0.8, 1); SC.shake = Math.max(SC.shake || 0, 4); }));
    later(14 + L.length * 5 + 6, () => { if (V(P, 'end', { x: P.x + f * 1.5 * HH(), y: P.y })) return; st('IM5', P.x + f * 1.5 * HH(), P.y, 3.0, f, CRK, { g: 1, life: 900 }); }); }   /* 收尾：地裂 */

  /* ======================= 掛上 ======================= */
  const run0 = PEV.run.bind(PEV); PEV.run = function (P, ev, c) { const r = run0(P, ev, c);
    try { if (P && IDS.includes(P.id)) { const sid = (c && c.sid) || '', e = tgOf(P, c), f = P.face || 1;
        if (P.id === 'enno') enno(P, ev, c, e, sid, f); else if (P.id === 'takemikazuchi') take(P, ev, c, e, sid, f); else yori(P, ev, c, e, sid, f);
        if (BIG.has(sid) && c && !c.__pf3) { c.__pf3 = 1; VX.dimA = 0.32; VX.dimT = 26; if (P.id === 'enno') ennoBig(P, c, sid, f); else if (P.id === 'takemikazuchi') takeBig(P, c, sid, f, e); else yoriBig(P, c, sid, f); } } }
    catch (x) { console.warn('pfx3', x); } return r; };
  const st0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { st0.apply(this, arguments); if (G.t % 120 === 7) preload(); };
})();
} catch (e) { console.error('120_pfx2 原121段', e); }
}));

/* ■ 171_art2
 * 內容    : ・圖集 x2_pt（a/p/x2_pt.json＋兩頁圖）：夥伴動作放在 act、特效放在 fx。
 *           ・夥伴動作：只接在第一階外型（p_<id>_1）——補圖是照第一階外型畫的，Lv25、Lv50 換裝後沿用原本動作。
 *             把動作格複製進夥伴自己的圖集（另開圖片物件，避免圖集被回收時互相影響），依招式的判定時點重排每格時間：
 *             命中格對齊第一個判定；判定拖得久的招式（治療、護衛）中段兩格來回停留，不會提早收招。
 *             白丸：普攻＝撲咬／前爪輪流、留門護側與迎矢護肩＝架盾、仁王留門＝長嚎；汐音：普攻＝撥弦、治療類＝祈唱、連攜＝甩尾；
 *             茨木：普攻第三段＝鬼臂橫掃（由 167 呼叫）、有界共擔＝躍起砸地；葛葉：普攻＝揮扇、祓除與印位＝展扇結印。
 *           ・小雷獸：跟隨寵物與心事關卡改用小雷獸自己的圖（原本用雷獸王縮小）。
 *           ・心事調查點：木屐、石塔、舊灶、井（a/p/objs），用 G.OBJX 依標籤擺上。
 *           ・信物：心事完成後，夥伴頁「心事」顯示信物圖與名稱。
 *           ・G.ART2.fx(名稱, 參數)：播 x2_pt 的特效；圖集還沒載好時回傳 false，呼叫端用原本的特效頂著。
 * 依賴    : 12_anim、49_party（PY.cast／DEF）、88_rune（G.AFX）、89_obj（G.OBJX）、163_heart（G.HEART.page）。
 */
G.MOD(1570, '171_art2', (function () {
  'use strict';
  const A = G.ANIM, PY = G.PARTY, SC = G.SC; if (!A || !PY || !PY.DEF) return;
  const UNIT = 'x2_pt'; let X = null, asked = 0;
  const need = () => { if (X && A.get(UNIT) === X) return X; const u = A.get(UNIT); if (u) return (X = u); X = null; if (!asked && A.IDX) { asked = 1; const q = A.load(UNIT); if (q && q.then) q.then(() => { asked = 0; }, () => { asked = 0; }); } return null; };
  /* 動作：[命中格, 可停留的格] */
  const MOT = { bite: [3, []], paw: [3, []], guard: [2, [3, 4]], howl: [3, [4, 5]], strum: [3, []], heal: [3, [4, 5]], tailslap: [3, []], sweep: [3, []], slam: [5, [6, 7]], roar: [3, [4]], fanthrow: [3, []], seal: [4, [5, 6]] };
  const SID = { shiro: { ordinary: ['bite', 'paw'], command: 'guard', A2: 'guard', A3: 'howl' }, shion: { ordinary: 'strum', B2: 'strum', autonomous: 'heal', command: 'heal', A2: 'heal', A3: 'heal', smallCombo: 'tailslap', B4: 'tailslap' },
    ibaraki: { grandCombo: 'slam' }, kuzuha: { ordinary: 'fanthrow', B2: 'fanthrow', autonomous: 'seal', command: 'seal', A2: 'seal', A3: 'seal', B3: 'seal' } };
  function inject(id) { const u = A.get('p_' + id + '_1'), x = need(); if (!u || !x || !x.act) return null; if (u._pt === 2) return u; if (u._pt === 1) return null; u._pt = 1;
    const base = u.imgs.length, ims = x.imgs.map(im => { if (im.__az) return im; const n = new Image(); n.decoding = 'async'; return n; }); let left = ims.length;   /* 壓縮圖直接共用同一份 */
    const ok = () => { if (--left > 0 || A.get('p_' + id + '_1') !== u) return; for (const im of ims) u.imgs.push(im); for (const c in x.act) if (c.indexOf(id + '_') === 0) u.act['pt_' + c.slice(id.length + 1)] = { loop: false, f: x.act[c].f.map(f => { const g = f.slice(); g[7] = base + (f[7] || 0); return g; }) }; u._pt = 2; };
    ims.forEach((n, i) => { if (n.__az) return ok(); n.onload = ok; n.onerror = () => { u._pt = 0; }; n.src = x.imgs[i].src; }); return null; }
  /* 依判定時點重排每格時間 */
  function fit(u, m, sid, evs) { const key = 'pt_' + m + '@' + sid; if (u.act[key]) return key; const src = u.act['pt_' + m], d = MOT[m]; if (!src || !d) return null; const F = src.f, I = d[0], hold = d[1], first = Math.max(60, evs[0] || 240), last = evs[evs.length - 1] || first, out = [];
    const put = (i, ms) => { const g = F[i].slice(); g[6] = Math.round(ms); out.push(g); }; let t = 0;
    for (let i = 0; i < I; i++) { put(i, Math.max(45, first / I)); t += Math.max(45, first / I); } put(I, 110); t += 110;
    if (hold.length) { let j = 0; do { put(hold[j % hold.length], 130); t += 130; j++; } while (t < last + 160 && j < 60); }
    for (let i = Math.max(I, hold.length ? hold[hold.length - 1] : I) + 1; i < F.length; i++) put(i, 80);
    u.act[key] = { loop: false, f: out }; return key; }
  const stage1 = P => { try { return PY.DEF[P.id].unit(P) === 'p_' + P.id + '_1'; } catch (e) { return false; } };
  const clip = (P, m, sid, evs) => { if (!stage1(P)) return null; const u = inject(P.id); return u ? fit(u, m, sid, evs) : null; };
  let alt = 0; const c0 = PY.cast; PY.cast = function (P, ch, why) { let back = null;
    try { const map = SID[P.id], kit = G.PKIT && G.PKIT[P.id]; if (map && kit) { const sid = PY.variant ? PY.variant(P.id, ch) : ch, sk = kit[sid] || kit[ch]; let m = map[kit[sid] ? sid : ch];
        if (m && sk && sk.ev && sk.ev.length) { if (Array.isArray(m)) m = m[alt++ % m.length]; const nm = clip(P, m, sid, sk.ev.filter(e => !e.after).map(e => e.t)); if (nm) { back = [sk, sk.clip]; sk.clip = nm; } } } } catch (x) { }
    const r = c0.apply(this, arguments); if (back) back[0].clip = back[1]; return r; };
  /* 特效 */
  const fx = (n, o) => { const x = need(), AF = G.AFX; if (!x || !AF || !x.fx[n]) return false; return AF.play(UNIT, n, o || {}); };
  const fr = (n, i, x, y, o) => { const q = need(), AF = G.AFX; return !!(q && AF && q.fx[n] && AF.fr(UNIT, n, i, x, y, o)); };
  G.ART2 = { fx, fr, clip, need, UNIT, ok: n => { const x = need(); return !!(x && (x.fx[n] || x.act[n])); } };
  /* 心事調查點的物件 */
  const OB = [[/折斷的木屐/, 'img:obj_broken_geta'], [/路邊的石塔/, 'img:obj_five_stupas'], [/塌了一半的舊屋/, 'img:obj_ruined_hut']], ox0 = G.OBJX;
  G.OBJX = function (l) { for (const [re, n] of OB) if (re.test(l)) return n; if (SC.id === 'W_R11_03' && /^井邊$|井蓋上的野菊/.test(l)) return 'img:obj_well_kiku'; return ox0 ? ox0(l) : null; };
  /* 信物：心事完成後顯示在夥伴頁 */
  const KEEP = { shiro: ['item_old_gate_bell', '舊門的鈴'], shion: ['item_crooked_robe', '歪袖的巫女服'], ibaraki: ['item_wild_chrysanthemum', '野菊'], kuzuha: ['item_borrowed_charcoal', '借來的炭'], hayate: ['item_arashi_feather', '嵐丸的白羽'], yorimitsu: ['item_blank_stupa', '沒刻字的石塔'], enno: ['item_three_onigiri', '三個飯糰'] }, KIM = {};
  G.ART2.keepsake = pid => { const k = KEEP[pid]; if (!k) return null; let im = KIM[k[0]]; if (!im) { im = KIM[k[0]] = new Image(); im.src = 'a/p/objs/' + k[0] + '.webp?v=' + G.VER; } return { n: k[1], im }; };
  /* 拿到夥伴就先載圖集 */
  setInterval(() => { try { if (G.mode !== 'play') return; const L = PY.list || []; if (L.length) need(); for (const P of L) if (P && SID[P.id] && stage1(P)) inject(P.id); const x = A.get(UNIT); if (x) x.lu = performance.now(); } catch (e) { } }, 1500);
}));
