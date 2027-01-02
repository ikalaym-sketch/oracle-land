/* ==========================================================================
 * 神諭之地 — 76_vfx.js
 * 版本    : r3.890.0  (2027-01-02)　妖怪在空中用受擊動作並傾斜、連段最後一下把空中的妖怪往後打飛、奧丁大廳與天京新居民三位、地圖障礙物試玩（測試頁開關）
 * 舊版    : r3.885.0  (2027-01-01)　所有人都會走動、開場不再衝到面前、名牌跟人不重疊、頭目兩段狂暴與免疫冰凍、招式警戒重做、全部招式音效與擊退、留守夥伴、神社守城戰、五個小任務
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 特效元件：程式特效、手繪特效素材、光龍、護罩、地面預警
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *            780　76_vfx
 *            830　84_fxkit
 *            850　86_fx2
 *           1280　132_shieldfx
 *           2030　221_warnfx
 * ========================================================================== */

/* ■ 76_vfx
 * 說明    : 程式繪製特效元件（規格 VFX_SPEC v2.1 第一節），全部以世界座標＋景深縮放繪製。
 *           元件：ribbon 刀幕／thrust 突刺／ring 衝擊環／crack 裂地／spark 火花／smoke 煙／glow 光暈／wind 風切／
 *                 bolt 雷／glyph 符陣／cut 斬痕（貼在敵人身上）／shard 碎片／beam 光柱／streak 速度線／dim 背景壓暗／ghost 殘影。
 *           飛行物：VX.shot（子彈、箭、焙烙玉…）自帶飛行、命中判定、命中回饋；箭命中後插在目標上。
 *           命中回饋 VX.impact(e, 強度, 種類, 方向)：命中停頓、震動、閃白、斬痕／刺痕／火星。
 *           繪製層：g＝地面（角色之前）、o＝上層（角色之後）；hitstop 期間不更新（停格）。上限 360 個，超過丟最舊的顆粒。
 * 依賴    : 03_actors（G.drawFx／G.drawLoot／G.fxStep／G.damageOni／G.FX ghost）、02_scene（SC.depth、SC.shake）。
 */
G.MOD(780, '76_vfx', (function () {
  'use strict';
  const ctx = G.ctx, SC = G.SC, H = G.H, HH = G.FN.hh, TAU = 6.2832;
  const VX = G.VX = { L: [], dimA: 0, dimT: 0 };
  const fxn = n => Math.max(1, Math.round(n * (G.FXK || 1)));   /* r3.309.0：畫質中／低只減火花、煙、碎片這類裝飾粒子 */
  const rnd = G.FN.rnd, clamp = G.FN.clamp;
  const S = G.FN.depth, push = o => { o.t = 0; o.d = o.d || 0; VX.L.push(o); if (VX.L.length > 360) { let i = VX.L.findIndex(q => q.p); if (i < 0) i = VX.L.findIndex(q => !q.keep); if (i >= 0) VX.L.splice(i, 1); }   /* r3.653.0：keep＝刀光驅動層，不丟 */ return o; };
  const rgba = (c, a) => 'rgba(' + c + ',' + clamp(a, 0, 1).toFixed(3) + ')';
  /* ---------- 元件 ---------- */
  /* 刀幕：繞 (x, y−cy) 的弧，a0→a1 掃過 sw 格；r 半徑、w 厚（HH 倍）；sq 透視壓扁（0.45＝水平斬，1＝垂直面）；rot 旋轉弧面；
     col 主色、edge 前緣色；trail 尾長（弧度）；life 總長；shat 結束碎裂片數 */
  VX.ribbon = o => push(Object.assign({ k: 'ribbon', l: 'o', r: 1.2, w: 0.32, sq: 0.5, rot: 0, cy: 0.55, sw: 5, life: 16, col: '220,235,255', edge: '255,255,255', trail: 2.2, shat: 8, face: 1 }, o));
  VX.thrust = o => push(Object.assign({ k: 'thrust', l: 'o', len: 1.6, w: 0.22, cy: 0.55, ang: 0, ext: 3, life: 12, col: '200,225,255', edge: '255,255,255', lines: 3, face: 1 }, o));
  VX.ring = o => push(Object.assign({ k: 'ring', l: 'g', r0: 0.2, r1: 1.4, lw: 0.08, life: 18, col: '255,240,210' }, o));
  VX.crack = o => push(Object.assign({ k: 'crack', l: 'g', r: 1.2, n: 9, life: 50, col: '255,200,120', seed: Math.random() * 1000 }, o));
  VX.spark = o => { const n = fxn(o.n || 8), s = S(o.y); for (let i = 0; i < n; i++) { const a = (o.ang !== undefined ? o.ang + rnd(-(o.spread || 0.9), o.spread || 0.9) : rnd(0, TAU)), v = rnd(0.5, 1) * (o.spd || 5) * s;
      push({ k: 'spark', l: 'o', p: 1, x: o.x, y: o.y, z: o.z || HH() * 0.5 * s, vx: Math.cos(a) * v, vz: -Math.sin(a) * v + (o.up || 0) * s, g: (o.g === undefined ? 0.25 : o.g) * s, life: o.life || rnd(10, 18), col: o.col || '255,220,150', len: o.len || 3 }); } };
  VX.smoke = o => { const n = fxn(o.n || 4), s = S(o.y); for (let i = 0; i < n; i++) push({ k: 'smoke', l: 'o', p: 1, x: o.x + rnd(-6, 6) * s, y: o.y, z: (o.z || HH() * 0.5 * s) + rnd(-4, 4) * s, vx: (o.vx || 0) * s + rnd(-0.4, 0.4) * s, vz: -rnd(0.2, 0.6) * s * (o.rise || 1), r0: (o.r || 0.12) * HH() * s, life: o.life || rnd(30, 50), col: o.col || '150,145,140', a: o.a || 0.5, d: i * 2 }); };
  VX.glow = o => push(Object.assign({ k: 'glow', l: 'o', r: 0.4, life: 8, col: '255,240,200', z: 0.55, a: 1 }, o));
  VX.wind = o => push(Object.assign({ k: 'wind', l: 'o', r: 1.2, n: 4, life: 20, col: '210,255,240', cy: 0.45, spin: 0.35, face: 1, sq: 0.45 }, o));
  VX.bolt = o => push(Object.assign({ k: 'bolt', l: 'o', life: 14, col: '200,220,255', w: 3, br: 2 }, o));
  VX.glyph = o => push(Object.assign({ k: 'glyph', l: 'g', r: 0.9, life: 40, col: '255,215,120', spin: 0.04 }, o));
  VX.cut = o => { const q = Object.assign({ k: 'cut', l: 'o', len: 0.7, w: 0.07, ang: -0.6, life: 14, col: '255,255,255', glowC: '255,120,120', z: 0.55 }, o), m = 0.9 + Math.random() * 0.25; q.len *= m; q.w *= m; return push(q); };   /* r3.514.0：斬痕隨機縮放 0.9～1.15 */
  VX.shard = o => { const n = fxn(o.n || 6), s = S(o.y); for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(1.5, 4) * s;
      push({ k: 'shard', l: 'o', p: 1, x: o.x, y: o.y, z: (o.z || 0.55) * HH() * s, vx: Math.cos(a) * v, vz: -Math.abs(Math.sin(a)) * v - 1.5 * s, g: 0.22 * s, rot: rnd(0, TAU), vr: rnd(-0.4, 0.4), sz: rnd(0.04, 0.09) * HH() * s, life: o.life || rnd(16, 26), col: o.col || '230,235,255' }); } };
  VX.beam = o => push(Object.assign({ k: 'beam', l: 'o', w: 0.5, h: 4, life: 20, col: '255,230,160', edge: '255,255,255' }, o));
  VX.streak = o => push(Object.assign({ k: 'streak', l: 'o', n: 5, len: 1.2, life: 8, col: '255,255,255', ang: 0, face: 1, cy: 0.55, spread: 0.35 }, o));
  VX.dim = (t, a) => { VX.dimT = Math.max(VX.dimT, t); VX.dimA = Math.max(VX.dimA, a || 0.45); };
  VX.ghost = (life, tint) => { const u = G.WPN.unit && G.WPN.unit(), fr = G.heroFrame && G.heroFrame(); if (u && fr) G.FX.push({ k: 'ghost', u: u.key, fr, x: H.x, y: H.y - (H.hop || 0), face: H.face, s: S(H.y) * G.WPN.actK(H.act && (H.act.cn || H.act.name)), t: 0, life: life || 14, tint }); };
  VX.flash = n => { VX.wf = Math.max(VX.wf || 0, Math.min(3, n || 2)); };   // 全螢幕白閃（≤3 格）
  /* ---------- 命中回饋 ---------- */
  const HF = { light: { hs: 3, sh: 0 }, mid: { hs: 4, sh: 2 }, heavy: { hs: 6, sh: 3 }, hiden: { hs: 12, sh: 7 } };
  VX.impact = function (e, lv, kind, ang, col) { const f = HF[lv] || HF.light, s = S(e.y), z = (e.ratio || 1) * 0.5, ex = e.x, ey = e.y;
    G.hitstop = Math.max(G.hitstop, f.hs); if (f.sh) SC.shake = Math.max(SC.shake || 0, f.sh); e.flash = (e._vxf && G.playT - e._vxf < 8) ? 2 : (lv === 'light' ? 3 : 5); e._vxf = G.playT;   // 蓋掉 damageOni 的 8 格閃白：連續命中只閃一下，避免整隻變白
    const a = ang === undefined ? (H.face > 0 ? -0.5 : Math.PI + 0.5) : ang;
    if (kind === 'cut') { VX.cut({ x: ex, y: ey, ang: a + rnd(-0.25, 0.25), len: lv === 'light' ? 0.7 : lv === 'hiden' ? 1.4 : 1.0, w: lv === 'light' ? 0.05 : 0.08, z, col: '255,255,255', glowC: col || '255,170,150', life: lv === 'hiden' ? 22 : 12 }); VX.spark({ x: ex, y: ey, z: z * HH() * s, n: lv === 'light' ? 5 : 9, ang: a, spread: 0.6, spd: 6, col: col || '255,230,190' }); }
    else if (kind === 'pierce') { VX.glow({ x: ex, y: ey, z, r: lv === 'light' ? 0.25 : 0.4, col: col || '220,235,255', life: 7 }); VX.streak({ x: ex - H.face * HH() * 0.2 * s, y: ey, cy: z, ang: 0, face: H.face, len: 0.8, n: 4, life: 7, col: col || '230,240,255' }); VX.spark({ x: ex, y: ey, z: z * HH() * s, n: 6, ang: H.face > 0 ? 0 : Math.PI, spread: 0.5, spd: 6, col: '255,240,210' }); }
    else if (kind === 'blunt') { VX.ring({ x: ex, y: ey, r0: 0.2, r1: lv === 'light' ? 0.7 : 1.1, life: 12, col: col || '255,230,190' }); VX.spark({ x: ex, y: ey, z: z * HH() * s, n: 7, spd: 5, col: '255,220,170' }); VX.smoke({ x: ex, y: ey, z: 6 * s, n: 2, r: 0.15, life: 24, a: 0.35, col: '170,160,150' }); }
    else if (kind === 'shot') { VX.glow({ x: ex, y: ey, z, r: 0.3, col: '255,210,140', life: 6 }); VX.spark({ x: ex, y: ey, z: z * HH() * s, n: 7, ang: H.face > 0 ? Math.PI : 0, spread: 0.9, spd: 5, col: '255,200,120' }); VX.smoke({ x: ex, y: ey, z: z * HH() * s, n: 1, r: 0.1, life: 18, a: 0.3 }); }
    else if (kind === 'arrow') { VX.glow({ x: ex, y: ey, z, r: 0.25, col: col || '255,245,210', life: 6 }); VX.spark({ x: ex, y: ey, z: z * HH() * s, n: 4, ang: H.face > 0 ? Math.PI : 0, spread: 0.7, spd: 4, col: '255,240,200' }); }
    if (lv === 'heavy' || lv === 'hiden') VX.ring({ x: ex, y: ey, r0: 0.15, r1: lv === 'hiden' ? 1.6 : 1.0, life: 14, col: col || '255,240,220', lw: 0.06 }); };
  /* 範圍判定（招式與秘傳共用）：shape＝sector／line／circle／ring；回傳打到的敵人 */
  VX.area = function (o) { const out = [], f = o.face || H.face, ox = o.x === undefined ? H.x : o.x, oy = o.y === undefined ? H.y : o.y, s = S(oy), R = (o.r || 1.2) * HH() * s;
    if (VX.showHit) push({ k: 'hbox', l: 'o', life: 12, o: Object.assign({}, o, { f, ox, oy, R }) });   // 測試頁「判定框」
    for (const e of G.E) { if (e.st === 'dead' || e.delay > 0 || e.hp <= 0 || (o.skip && o.skip.includes(e))) continue; const dx = (e.x - ox) * f, dy = (e.y - oy) * 1.6, d = Math.hypot(dx, dy), pad = 14 * (e.ratio || 1) + (G.bodyX ? G.bodyX(e) : 0);
      let ok = false;
      if (o.shape === 'circle') ok = d < R + pad;
      else if (o.shape === 'ring') ok = d < R + pad && d > (o.r0 || 0) * HH() * s - pad;
      else if (o.shape === 'line') { const L = (o.len || 2) * HH() * s, W = (o.w || 0.5) * HH() * s, a = o.ang || 0, px = dx * Math.cos(a) + dy * Math.sin(a), py = -dx * Math.sin(a) + dy * Math.cos(a); ok = px > -pad - (o.back || 0) * HH() * s && px < L + pad && Math.abs(py) < W + pad; }
      else { if (d < R + pad && d > 0.0001) { let a = Math.atan2(dy, dx) - (o.ang || 0); a = Math.atan2(Math.sin(a), Math.cos(a)); ok = Math.abs(a) < (o.arc || 2) / 2 + 0.25 || d < pad * 1.5; } else ok = d < pad * 1.5; }
      if (ok) out.push(e); }
    return out; };
  /* ---------- 飛行物 ---------- */
  /* kind：bullet 子彈（曳光）／pellet 散彈／arrow 箭／bigarrow 重箭／bomb 焙烙玉（拋物線）／bolt 雷彈；
     o：x y z（高度）vx vy（地面座標速度）range、pierce、onHit(e,p)、col、home（追蹤目標）、grav、life */
  VX.P = [];
  VX.shot = o => { const p = Object.assign({ k: 'bullet', z: HH() * 0.6 * S(o.y), vz: 0, pierce: 1, hits: [], t: 0, dist: 0, range: HH() * 8, col: '255,200,110' }, o); VX.P.push(p); return p; };
  function projStep() { for (const p of VX.P) { if (p.dead) continue; p.t++;
      if (p.home && (p.home.st === 'dead' || !(p.home.hp > 0))) { let best = null, bd = HH() * 6; for (const e of G.E) { if (e.st === 'dead' || e.delay > 0 || e.hp <= 0 || p.hits.includes(e)) continue; const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < bd) { bd = d; best = e; } } if (best) p.home = best; }   /* r3.190.0：目標死了就改追最近的 */
      if (p.home && p.home.st !== 'dead' && p.home.hp > 0) { const sp = p.sp0 || (p.sp0 = Math.hypot(p.vx, p.vy)) || 1, dx = p.home.x - p.x, dy = (p.home.y - p.y), d = Math.hypot(dx, dy) || 1, k = Math.min(0.6, (p.turn || 0.12) + p.t * 0.008); p.vx += (dx / d * sp - p.vx) * k; p.vy += (dy / d * sp - p.vy) * k;
        const v = Math.hypot(p.vx, p.vy); if (v > 0.001) { p.vx *= sp / v; p.vy *= sp / v; } else { p.vx = dx / d * sp; p.vy = dy / d * sp; } }   /* r3.190.0：轉彎時維持原速（原本轉大彎會越轉越慢、停在半空），越飛轉得越急（不再繞圈） */
      p.x += p.vx; p.y += p.vy; p.dist += Math.hypot(p.vx, p.vy);
      if (p.fall && p.z > p.zf) p.z = Math.max(p.zf, p.z - p.fall);   /* 空中射出：先往下壓到胸口高度再平飛 */
      if (p.grav) { p.vz += p.grav; p.z -= p.vz; if (p.z <= 0) { p.z = 0; p.dead = 1; if (p.onLand) p.onLand(p); continue; } }
      if (p.trail) { p.tr = p.tr || []; p.tr.push([p.x, p.y, p.z]); if (p.tr.length > p.trail) p.tr.shift(); }
      /* 掃過的整段都算命中（貼身時槍口已經超過敵人，舊算法第一格就飛過頭打空）；同一格掃到多個先打近的 */
      const xa = p.bx !== undefined ? p.bx : p.x - p.vx, lo = Math.min(xa, p.x), hi = Math.max(xa, p.x); p.bx = undefined; let HL = null;
      if (!p.grav) for (const e of G.E) { if (e.st === 'dead' || e.delay > 0 || e.hp <= 0 || p.hits.includes(e)) continue; const s = S(e.y), er = e.ratio || 1;   /* p.hw＝上下判定半寬（身高倍數；沒設＝舊值 0.34） */
        if (Math.abs(e.y - p.y) < (p.hw ? p.hw * HH() : 22) * s * er && ((e.x > lo - 18 * er && e.x < hi + 18 * er) || Math.abs(e.x - p.x) < (18 + Math.abs(p.vx) * 0.5) * er)) (HL || (HL = [])).push(e); }
      if (HL) { if (HL.length > 1) HL.sort((a, b) => Math.abs(a.x - xa) - Math.abs(b.x - xa)); for (const e of HL) { if (e.st === 'dead' || e.hp <= 0) continue; { p.hits.push(e); if (p.onHit) p.onHit(e, p);
          if ((p.k === 'arrow' || p.k === 'bigarrow') && e.st !== 'dead') push({ k: 'stuck', l: 'o', e, ox: (p.x - e.x) * 0.5, oz: p.z, ang: Math.atan2(p.vy * 0.6, p.vx), life: 24, big: p.k === 'bigarrow' });
          if (p.hits.length >= p.pierce) { p.dead = 1; break; } } } }
      if (p.dist > p.range || !SC.walkable(p.x, p.y) && p.dist > HH() || (!p.grav && !p.dead && /^(arrow|bigarrow|bullet|pellet|tb|tp)$/.test(p.k) && G.OBST && G.OBST.shot(p.x, p.y, p.z))) { p.dead = 1; if (p.onEnd) p.onEnd(p); } }
    VX.P = VX.P.filter(p => !p.dead); }
  function drawProj(p) { if (p.gdA && G.GDFX && G.GDFX.ok()) return;   /* r3.474.0：名物投射物由 241 畫專屬圖 */ const s = S(p.y), x = p.x, y = p.y - p.z, ang = Math.atan2(p.vy * 0.6 - (p.grav ? p.vz : 0) * 0, p.vx); ctx.save();
    if (p.k === 'bullet' || p.k === 'pellet') { const L = HH() * s * (p.k === 'bullet' ? 1.0 : 0.5), w = HH() * s * (p.k === 'bullet' ? 0.05 : 0.035);
      ctx.translate(x, y); ctx.rotate(ang); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(-L, 0, 0, 0); g.addColorStop(0, rgba(p.col, 0)); g.addColorStop(0.7, rgba(p.col, 0.55)); g.addColorStop(1, 'rgba(255,250,225,1)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(0, -w); ctx.lineTo(w * 1.5, 0); ctx.lineTo(0, w); ctx.closePath(); ctx.fill();
      const rg = ctx.createRadialGradient(0, 0, 0, 0, 0, w * 4); rg.addColorStop(0, 'rgba(255,245,210,.9)'); rg.addColorStop(1, rgba(p.col, 0)); ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(0, 0, w * 4, 0, TAU); ctx.fill(); }
    else if (p.k === 'arrow' || p.k === 'bigarrow') { const big = p.k === 'bigarrow', L = HH() * s * (big ? 0.6 : 0.42), w = HH() * s * (big ? 0.03 : 0.018);
      if (p.tr) { ctx.globalCompositeOperation = 'lighter'; for (let i = 1; i < p.tr.length; i++) { const a = p.tr[i - 1], b = p.tr[i]; ctx.strokeStyle = rgba(p.col, 0.5 * i / p.tr.length); ctx.lineWidth = w * (big ? 3 : 2) * i / p.tr.length; ctx.beginPath(); ctx.moveTo(a[0], a[1] - a[2]); ctx.lineTo(b[0], b[1] - b[2]); ctx.stroke(); } ctx.globalCompositeOperation = 'source-over'; }
      ctx.translate(x, y); ctx.rotate(ang); arrowShape(L, w, p.col, big); }
    else if (p.k === 'bomb' && VX.bomb2 && VX.bomb2(ctx, x, y, s, p.t || 0)) { ctx.translate(x, y); ctx.globalCompositeOperation = 'lighter'; const r = HH() * s * 0.09, f = r * (0.6 + Math.random() * 0.5), g = ctx.createRadialGradient(r * 0.2, -r * 1.3, 0, r * 0.2, -r * 1.3, f * 1.6); g.addColorStop(0, 'rgba(255,240,180,1)'); g.addColorStop(1, 'rgba(255,120,30,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(r * 0.2, -r * 1.3, f * 1.6, 0, TAU); ctx.fill(); }   // r3.37.0：焙烙玉素材＋引信火花
    else if (p.k === 'bomb') { const r = HH() * s * 0.09; ctx.translate(x, y); ctx.fillStyle = '#2a2420'; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); ctx.strokeStyle = '#6a5a48'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.globalCompositeOperation = 'lighter'; const f = r * (0.6 + Math.random() * 0.5); const g = ctx.createRadialGradient(r * 0.7, -r * 0.9, 0, r * 0.7, -r * 0.9, f * 2); g.addColorStop(0, 'rgba(255,240,180,1)'); g.addColorStop(1, 'rgba(255,120,30,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(r * 0.7, -r * 0.9, f * 2, 0, TAU); ctx.fill(); }
    else if (p.k === 'orb') { const r = HH() * s * (p.r || 0.15); ctx.translate(x, y); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, rgba(p.col, 0.9)); g.addColorStop(1, rgba(p.col, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 2, 0, TAU); ctx.fill(); }
    ctx.restore(); if (p.k === 'bullet' && p.t % 2 === 0 && Math.random() < 0.3) VX.spark({ x: p.x, y: p.y, z: p.z, n: 1, spd: 1, g: 0.1, life: 8, col: p.col }); }
  /* r3.36.0：箭改用素材箭（projectile_arrow_a／b），長度＝L、箭尖在原點；素材未就緒才用向量箭 */
  function arrowShape(L, w, col, big) { if (VX.arrow2 && VX.arrow2(ctx, L, col, big)) return;   // r3.37.0：第二代素材箭
    const u = G.ANIM.get('fx_common'), r = u && u.fx[big ? 'projectile_arrow_b' : 'projectile_arrow_a'];
    if (r) { const fr = r._big || (r._big = r.f.reduce((m, f) => f[2] > m[2] ? f : m)), sc = L / fr[2]; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(0, 0, 0, 0, 0, L * 0.18); g.addColorStop(0, rgba(col, big ? 0.6 : 0.35)); g.addColorStop(1, rgba(col, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, L * 0.18, 0, TAU); ctx.fill(); ctx.restore();
      G.ANIM.draw(u, fr, -fr[2] * sc + fr[4] * sc, 0 - fr[3] * sc / 2 + fr[5] * sc, sc, false); return; }
    arrowShape0(L, w, col, big); }
  function arrowShape0(L, w, col, big) { ctx.fillStyle = '#6b4a2e'; ctx.fillRect(-L, -w / 2, L, w);   // 箭身
    ctx.fillStyle = '#d9dde6'; ctx.beginPath(); ctx.moveTo(w * 5, 0); ctx.lineTo(0, -w * 2); ctx.lineTo(0, w * 2); ctx.closePath(); ctx.fill();   // 箭頭
    ctx.fillStyle = big ? '#f0d58a' : '#ece6da'; for (const sg of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(-L + w * 7, 0); ctx.lineTo(-L + w * 4, sg * w * 3); ctx.lineTo(-L - w, sg * w * 3); ctx.closePath(); ctx.fill(); }   // 箭羽
    ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(w * 2, 0, 0, w * 2, 0, w * (big ? 7 : 4)); g.addColorStop(0, rgba(col, 0.8)); g.addColorStop(1, rgba(col, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(w * 2, 0, w * (big ? 7 : 4), 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
  VX.arrowShape = arrowShape;
  /* ---------- 繪製 ---------- */
  function pt(o, a, r, sq) { const s = S(o.y), R = r * HH() * s, lx = Math.cos(a) * R, ly = Math.sin(a) * R * sq, c = Math.cos(o.rot), sn = Math.sin(o.rot), rx = lx * c - ly * sn, ry = lx * sn + ly * c;
    return [o.x + rx * o.face, o.y - o.cy * HH() * s + ry]; }
  const DR = {
    ribbon(o, q) { const s = S(o.y), dir = Math.sign(o.a1 - o.a0) || 1, swq = clamp(o.t / Math.max(1, o.sw), 0, 1), head = o.a0 + (o.a1 - o.a0) * swq, tailA = Math.max(0, Math.abs(head - o.a0) - o.trail),
        fade = o.t > o.sw ? clamp(1 - (o.t - o.sw) / Math.max(1, o.life - o.sw), 0, 1) : 1, tail = o.a0 + dir * (tailA + (o.t > o.sw ? (Math.abs(o.a1 - o.a0) - tailA) * (1 - fade) : 0)), N = 18, W = o.w;
      if (Math.abs(head - tail) < 0.01) return; ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < N; i++) { const u0 = i / N, u1 = (i + 1) / N, a0 = tail + (head - tail) * u0, a1 = tail + (head - tail) * u1, th0 = W * Math.sin(Math.PI * clamp(u0 * 0.85 + 0.15, 0, 1)) * (0.35 + 0.65 * u0), th1 = W * Math.sin(Math.PI * clamp(u1 * 0.85 + 0.15, 0, 1)) * (0.35 + 0.65 * u1);
        const A = pt(o, a0, o.r, o.sq), B = pt(o, a1, o.r, o.sq), C = pt(o, a1, o.r - th1, o.sq), D = pt(o, a0, o.r - th0, o.sq);
        ctx.fillStyle = rgba(o.col, (0.08 + 0.55 * u1 * u1) * fade); ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.lineTo(C[0], C[1]); ctx.lineTo(D[0], D[1]); ctx.closePath(); ctx.fill(); }
      ctx.lineCap = 'round'; for (let i = 0; i < N; i++) { const u0 = i / N, u1 = (i + 1) / N; if (u1 < 0.45) continue; const A = pt(o, tail + (head - tail) * u0, o.r, o.sq), B = pt(o, tail + (head - tail) * u1, o.r, o.sq);
        ctx.strokeStyle = rgba(o.edge, (u1 - 0.45) / 0.55 * fade); ctx.lineWidth = (1 + 2.6 * u1) * s * (o.ew || 1); ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke(); }   // 前緣亮線
      if (swq < 1) { const P = pt(o, head, o.r - W * 0.3, o.sq), rg = ctx.createRadialGradient(P[0], P[1], 0, P[0], P[1], W * HH() * s * 0.9); rg.addColorStop(0, rgba(o.edge, 0.85)); rg.addColorStop(1, rgba(o.col, 0)); ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(P[0], P[1], W * HH() * s * 0.9, 0, TAU); ctx.fill(); }
      ctx.restore();
      if (o.t === o.life - 4 && o.shat) for (let i = 0; i < o.shat; i++) { const a = o.a0 + (o.a1 - o.a0) * Math.random(), P = pt(o, a, o.r - W * 0.4, o.sq);
        push({ k: 'shard', l: 'o', p: 1, x: P[0], y: o.y, z: o.y - P[1], vx: rnd(-1, 1) * s, vz: -rnd(0.2, 1.2) * s, g: 0.08 * s, rot: rnd(0, TAU), vr: rnd(-0.3, 0.3), sz: rnd(0.025, 0.05) * HH() * s, life: rnd(10, 18), col: o.col, glow: 1 }); } },
    thrust(o) { const s = S(o.y), q = o.t / o.life, ext = clamp(o.t / o.ext, 0, 1), L = o.len * HH() * s * (0.3 + 0.7 * ext), w = o.w * HH() * s * (1 - q * 0.6), a = 1 - clamp((o.t - o.ext) / (o.life - o.ext), 0, 1);
      ctx.save(); ctx.translate(o.x, o.y - o.cy * HH() * s); ctx.scale(o.face, 1); ctx.rotate(o.ang); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(0, 0, L, 0); g.addColorStop(0, rgba(o.col, 0)); g.addColorStop(0.6, rgba(o.col, 0.55 * a)); g.addColorStop(1, rgba(o.edge, a));
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -w * 0.3); ctx.quadraticCurveTo(L * 0.6, -w, L, 0); ctx.quadraticCurveTo(L * 0.6, w, 0, w * 0.3); ctx.closePath(); ctx.fill();
      const rg = ctx.createRadialGradient(L, 0, 0, L, 0, w * 2.2); rg.addColorStop(0, rgba(o.tip || o.edge, a)); rg.addColorStop(1, rgba(o.col, 0)); ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(L, 0, w * 2.2, 0, TAU); ctx.fill();
      ctx.strokeStyle = rgba(o.edge, 0.7 * a); ctx.lineWidth = 1.2 * s; for (let i = 0; i < o.lines; i++) { const yy = (i - (o.lines - 1) / 2) * w * 1.3, x0 = L * (0.15 + 0.2 * ((i * 37) % 3) / 3) + q * L * 0.3; ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x0 + L * 0.35, yy); ctx.stroke(); }
      ctx.restore(); },
    ring(o) { const s = S(o.y), q = o.t / o.life, e = 1 - Math.pow(1 - q, 2.2), r = Math.max(2, (o.r0 + (o.r1 - o.r0) * e) * HH() * s), a = 1 - q, bw = Math.min(0.5, Math.max(0.16, (o.lw || 0.1) * 2.2 * HH() * s / r + 0.12));   /* r3.195.0：擴散環改成柔邊衝擊波（外緣亮、往內淡出、底下一層淡暗影），不再是等寬實線橢圓 */
      ctx.save(); ctx.translate(o.x, o.y - (o.z || 0) * HH() * s); ctx.scale(1, o.sq || 0.38);
      const band = (col, al, i0) => { const g = ctx.createRadialGradient(0, 0, r * Math.max(0, 1 - bw * i0), 0, 0, r); g.addColorStop(0, rgba(col, 0)); g.addColorStop(0.7, rgba(col, al * 0.35)); g.addColorStop(0.93, rgba(col, al)); g.addColorStop(1, rgba(col, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); };
      band('24,16,12', 0.22 * a, 1.3); ctx.globalCompositeOperation = 'lighter'; band(o.col, 0.8 * a, 1); band('255,255,255', 0.35 * a * a, 0.45); ctx.restore(); },
    crack(o) { const s = S(o.y), q = o.t / o.life, grow = clamp(o.t / 6, 0, 1), a = q < 0.6 ? 1 : 1 - (q - 0.6) / 0.4; let sd = o.seed; const R = () => { sd = (sd * 9301 + 49297) % 233280; return sd / 233280; };
      ctx.save(); ctx.lineCap = 'round';
      for (let i = 0; i < o.n; i++) { let ang = (i / o.n) * TAU + R() * 0.5, x = o.x, y = o.y; const L = o.r * HH() * s * (0.5 + R() * 0.5) * grow, segs = 4;
        if (o.dir !== undefined) ang = o.dir + (R() - 0.5) * 0.5;
        ctx.beginPath(); ctx.moveTo(x, y); for (let k = 1; k <= segs; k++) { ang += (R() - 0.5) * 0.7; x += Math.cos(ang) * L / segs; y += Math.sin(ang) * L / segs * 0.4; ctx.lineTo(x, y); }
        ctx.strokeStyle = 'rgba(30,22,18,' + (0.75 * a) + ')'; ctx.lineWidth = 3 * s; ctx.stroke(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = rgba(o.col, 0.7 * a * (1 - q)); ctx.lineWidth = 1.4 * s; ctx.stroke(); ctx.globalCompositeOperation = 'source-over'; }
      ctx.restore(); },
    spark(o) { const q = o.t / o.life; o.x += o.vx; o.z -= o.vz; o.vz -= o.g; if (o.z < 0) { o.z = 0; o.vz *= -0.3; o.vx *= 0.6; } ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = rgba(o.col, 1 - q); ctx.lineWidth = 1.6 * S(o.y);
      ctx.beginPath(); ctx.moveTo(o.x, o.y - o.z); ctx.lineTo(o.x - o.vx * o.len * 0.6, o.y - o.z + o.vz * o.len * 0.6); ctx.stroke(); ctx.restore(); },
    smoke(o) { const q = o.t / o.life; o.x += o.vx; o.z -= o.vz; o.vx *= 0.97; const r = o.r0 * (1 + q * 1.8); ctx.save(); const g = ctx.createRadialGradient(o.x, o.y - o.z, 0, o.x, o.y - o.z, r); g.addColorStop(0, rgba(o.col, o.a * (1 - q))); g.addColorStop(1, rgba(o.col, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(o.x, o.y - o.z, r, 0, TAU); ctx.fill(); ctx.restore(); },
    glow(o) { const s = S(o.y), q = o.t / o.life, r = o.r * HH() * s * (0.7 + 0.5 * q), x = o.x, y = o.y - o.z * HH() * s; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba('255,255,255', o.a * (1 - q))); g.addColorStop(0.35, rgba(o.col, 0.8 * o.a * (1 - q))); g.addColorStop(1, rgba(o.col, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.restore(); },
    wind(o) { const s = S(o.y), q = o.t / o.life; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      for (let i = 0; i < o.n; i++) { const r = o.r * HH() * s * (0.55 + 0.45 * i / Math.max(1, o.n - 1)) * (0.8 + 0.3 * q), a0 = i * 1.7 + o.t * o.spin * (o.face || 1), len = 1.2 + 0.4 * (i % 2);
        ctx.strokeStyle = rgba(o.col, (1 - q) * (0.35 + 0.4 * (i % 2))); ctx.lineWidth = (1.2 + 1.5 * (1 - q)) * s; ctx.beginPath(); ctx.ellipse(o.x, o.y - o.cy * HH() * s, r, r * o.sq, 0, a0, a0 + len); ctx.stroke(); }
      ctx.restore(); },
    bolt(o) { const q = o.t / o.life; if (!o.pts || o.t % 2 === 0) { o.pts = []; const n = 8; for (let i = 0; i <= n; i++) { const u = i / n, j = i === 0 || i === n ? 0 : rnd(-1, 1) * 14 * S(o.y1 || o.y0); o.pts.push([o.x0 + (o.x1 - o.x0) * u + j, o.y0 + (o.y1 - o.y0) * u + j * 0.3]); } }
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round'; for (const [lw, al] of [[o.w * 4, 0.25], [o.w, 1]]) { ctx.strokeStyle = rgba(al === 1 ? '255,255,255' : o.col, al * (1 - q)); ctx.lineWidth = lw; ctx.beginPath(); o.pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); }
      for (let b = 0; b < o.br; b++) { const P = o.pts[2 + b * 2] || o.pts[2]; ctx.strokeStyle = rgba(o.col, 0.7 * (1 - q)); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(P[0], P[1]); ctx.lineTo(P[0] + rnd(-25, 25), P[1] + rnd(5, 30)); ctx.stroke(); }
      ctx.restore(); },
    glyph(o) { const s = S(o.y), q = o.t / o.life, a = q < 0.15 ? q / 0.15 : q > 0.8 ? (1 - q) / 0.2 : 1, R = o.r * HH() * s * (0.85 + 0.15 * Math.min(1, q * 4)), z = (o.z || 0) * HH() * s;
      ctx.save(); ctx.translate(o.x, o.y - z); ctx.scale(1, o.flat === false ? 1 : 0.38); ctx.rotate(o.t * o.spin); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = rgba(o.col, 0.8 * a); ctx.lineWidth = 2 * s;
      ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, R * 0.78, 0, TAU); ctx.stroke();
      for (let i = 0; i < 12; i++) { const an = i * TAU / 12; ctx.beginPath(); ctx.moveTo(Math.cos(an) * R * 0.8, Math.sin(an) * R * 0.8); ctx.lineTo(Math.cos(an) * R * 0.97, Math.sin(an) * R * 0.97); ctx.stroke(); }
      ctx.beginPath(); for (let i = 0; i < 6; i++) { const an = i * TAU / 6 * 2; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(an) * R * 0.7, Math.sin(an) * R * 0.7); } ctx.closePath(); ctx.stroke(); ctx.restore(); },
    cut(o) { const s = S(o.y), q = o.t / o.life, L = o.len * HH() * s * (o.t < 3 ? o.t / 3 : 1), x = o.x, y = o.y - o.z * HH() * s; ctx.save(); ctx.translate(x, y); ctx.rotate(o.ang); ctx.globalCompositeOperation = 'lighter';
      const w = o.w * HH() * s * (1 - q * 0.5); ctx.fillStyle = rgba(o.glowC, 0.6 * (1 - q)); ctx.beginPath(); ctx.ellipse(0, 0, L / 2 * 1.1, w * 2.5, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = rgba(o.col, 1 - q); ctx.beginPath(); ctx.moveTo(-L / 2, 0); ctx.quadraticCurveTo(0, -w, L / 2, 0); ctx.quadraticCurveTo(0, w, -L / 2, 0); ctx.fill(); ctx.restore(); },
    shard(o) { const q = o.t / o.life; o.x += o.vx; o.z -= o.vz; o.vz -= o.g; o.rot += o.vr; if (o.z < 0) { o.z = 0; o.vz *= -0.25; o.vx *= 0.5; }
      ctx.save(); ctx.translate(o.x, o.y - o.z); ctx.rotate(o.rot); if (o.glow) ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rgba(o.col, (1 - q) * (o.glow ? 0.9 : 1)); ctx.beginPath(); ctx.moveTo(-o.sz, -o.sz * 0.3); ctx.lineTo(o.sz * 0.2, -o.sz * 0.6); ctx.lineTo(o.sz, o.sz * 0.2); ctx.lineTo(-o.sz * 0.3, o.sz * 0.5); ctx.closePath(); ctx.fill(); ctx.restore(); },
    beam(o) { const s = S(o.y), q = o.t / o.life, grow = clamp(o.t / 4, 0, 1), a = q < 0.7 ? 1 : (1 - q) / 0.3, w = o.w * HH() * s * (q < 0.2 ? 1 + (0.2 - q) * 2 : 1), h = o.h * HH() * s * grow;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(o.x - w, 0, o.x + w, 0); g.addColorStop(0, rgba(o.col, 0)); g.addColorStop(0.35, rgba(o.col, 0.6 * a)); g.addColorStop(0.5, rgba(o.edge, a)); g.addColorStop(0.65, rgba(o.col, 0.6 * a)); g.addColorStop(1, rgba(o.col, 0));
      ctx.fillStyle = g; ctx.fillRect(o.x - w, o.y - h, w * 2, h); const rg = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, w * 2.5); rg.addColorStop(0, rgba(o.edge, 0.8 * a)); rg.addColorStop(1, rgba(o.col, 0)); ctx.fillStyle = rg; ctx.save(); ctx.translate(o.x, o.y); ctx.scale(1, 0.38); ctx.beginPath(); ctx.arc(0, 0, w * 2.5, 0, TAU); ctx.fill(); ctx.restore(); ctx.restore(); },
    streak(o) { const s = S(o.y), q = o.t / o.life; ctx.save(); ctx.translate(o.x, o.y - o.cy * HH() * s); ctx.scale(o.face, 1); ctx.rotate(o.ang); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      for (let i = 0; i < o.n; i++) { const yy = (i / Math.max(1, o.n - 1) - 0.5) * o.spread * HH() * s, x0 = -o.len * HH() * s * (0.4 + ((i * 53) % 7) / 10) + q * o.len * HH() * s * 0.5, L = o.len * HH() * s * (0.5 + ((i * 31) % 5) / 10);
        ctx.strokeStyle = rgba(o.col, 0.7 * (1 - q)); ctx.lineWidth = 1.4 * s; ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x0 + L, yy); ctx.stroke(); } ctx.restore(); },
    stuck(o) { const e = o.e; if (!e || e.st === 'dead' || e.alpha <= 0) { o.t = o.life; return; } const s = S(e.y), L = HH() * s * (o.big ? 0.6 : 0.42) * 0.65, w = HH() * s * (o.big ? 0.03 : 0.018);
      ctx.save(); ctx.globalAlpha = Math.min(1, (o.life - o.t) / 6); ctx.translate(e.x + o.ox, e.y - o.oz); ctx.rotate(o.ang + Math.sin(o.t * 0.5) * 0.05 * (1 - o.t / o.life)); ctx.translate(w * 3, 0);
      ctx.fillStyle = '#6b4a2e'; ctx.fillRect(-L, -w / 2, L, w); ctx.fillStyle = o.big ? '#f0d58a' : '#ece6da'; for (const sg of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(-L + w * 7, 0); ctx.lineTo(-L + w * 4, sg * w * 3); ctx.lineTo(-L - w, sg * w * 3); ctx.closePath(); ctx.fill(); } ctx.restore(); },
    hbox(q) { const o = q.o, s = S(o.oy), a = 1 - q.t / q.life; ctx.save(); ctx.strokeStyle = 'rgba(80,255,120,' + a + ')'; ctx.lineWidth = 1.5; ctx.translate(o.ox, o.oy); ctx.scale(o.f, 1 / 1.6);
      if (o.shape === 'circle' || o.shape === 'ring') { ctx.beginPath(); ctx.arc(0, 0, o.R, 0, TAU); ctx.stroke(); }
      else if (o.shape === 'line') { const L = (o.len || 2) * HH() * s, W = (o.w || 0.5) * HH() * s * 1.6; ctx.rotate(o.ang || 0); ctx.strokeRect(-(o.back || 0) * HH() * s, -W, L + (o.back || 0) * HH() * s, W * 2); }
      else { const h = (o.arc || 2) / 2 + 0.25; ctx.rotate(o.ang || 0); ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, o.R, -h, h); ctx.closePath(); ctx.stroke(); } ctx.restore(); },
    fn(o) { if (o.draw) o.draw(o, ctx); }   // 自訂繪製（秘傳用）；判定一律放在 extra.step（每格一次，hitstop 時暫停），不可放在 draw
  };
  VX.custom = (draw, life, l, extra) => push(Object.assign({ k: 'fn', l: l || 'o', draw, life }, extra || {}));
  /* 人物後面、地上的招式圖（月亮、太陽、法陣）：自己發光，不吃夜色、霧、遠景的糊（原本被當成地上的預警圈，月亮變成灰灰一片） */
  function drawLayer(l) { const R = l === 'g' && G.GLR && G.GLR.hd && G.GLR.hd.on ? G.GLR : null; if (R) R.noLit(1); for (const o of VX.L) if (o.l === l && o.t >= o.d && DR[o.k]) { const tt = o.t; o.t = tt - o.d; if (R) R.zset(o.up === undefined ? H.y : typeof o.up === 'function' ? o.up() : o.up, 2); try { if (o.up !== undefined && G.SC.row) G.SC.row(typeof o.up === 'function' ? o.up() : o.up, () => DR[o.k](o)); else DR[o.k](o); /* up＝畫在人物後面、但是立起來的東西（月亮、大光柱）：照站在 up 那一排的人來縮放，不貼到地上 */ } catch (x) { o.t = o.life + o.d; console.warn('vx', o.k, x); } o.t = tt; } if (R) { R.zset(H.y, 3); R.noLit(0); } }
  /* 掛勾：地面層在戰利品前、上層在特效後；更新在 fxStep（hitstop 時停格） */
  (function wait() { if (!(G.drawFx && G.drawLoot && G.fxStep)) return G.WAIT(wait, 20);
    const dl0 = G.drawLoot; G.drawLoot = function (Z) { if (VX.dimT > 0) { /* 背景壓暗畫在地面層之下的整個畫面 */ } drawLayer('g'); return dl0.apply(this, arguments); };
    const df0 = G.drawFx; G.drawFx = function (Z) { const r = df0.apply(this, arguments); for (const p of VX.P) drawProj(p); drawLayer('o'); return r; };
    const fs0 = G.fxStep; G.fxStep = function () { fs0.apply(this, arguments); projStep(); for (const o of VX.L) { if (o.step && o.t >= o.d) { try { o.step(o, o.t - o.d); } catch (x) { console.warn('vx step', x); o.step = null; } } if (o.hold > 0) o.hold--; else o.t++; }   /* r3.316.0：hold＝命中時刀光定住幾格（207） */ VX.L = VX.L.filter(o => o.t < o.life + o.d); if (VX.dimT > 0) VX.dimT--; else VX.dimA = 0; if (VX.wf > 0) VX.wf--; };
    const dw0 = G.drawWorld; G.drawWorld = function () { const r = dw0.apply(this, arguments); if (VX.wf > 0) { ctx.fillStyle = 'rgba(255,255,255,' + (VX.wf / 4) + ')'; ctx.fillRect(0, 0, G.LW, G.LH); } return r; };
    const sc0 = G.SC.enter ? G.SC.enter.bind(G.SC) : null; if (sc0) G.SC.enter = function () { VX.L = []; VX.P = []; VX.dimT = 0; if (G.SLASHFX && G.SLASHFX.wipe) G.SLASHFX.wipe(); return sc0.apply(this, arguments); }; })();
  /* 背景壓暗：在角色與特效之前蓋一層（秘傳用）—— 掛在 drawLoot 前面 */
  (function wait2() { if (!G.drawLoot) return G.WAIT(wait2, 20); const dl = G.drawLoot; G.drawLoot = function (Z) { if (VX.dimT > 0 && VX.dimA > 0) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = 'rgba(8,6,12,' + ((G.TK && G.TK.LIVE && G.TK.LIVE.on ? Math.min(0.3, VX.dimA) : VX.dimA) * Math.min(1, VX.dimT / 10)) + ')'; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        /* 鏡頭抬到地圖上緣外面時（02 P3.fr）：從上緣往下淡出成全黑，看不到圖的邊 */
        { const P = G.SC.P3; if (P && P.fr > 0.001 && P.w > 0.5 && P.Y) { const q = ctx.canvas.height / G.LH, y = P.Y(0) * q, h = 150 * q; if (y > 0) { const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(8,6,12,1)'); g.addColorStop(1, 'rgba(8,6,12,0)'); ctx.fillStyle = 'rgb(8,6,12)'; ctx.fillRect(0, 0, ctx.canvas.width, y + 1); ctx.fillStyle = g; ctx.fillRect(0, y, ctx.canvas.width, h); } } }
        ctx.restore(); } return dl.apply(this, arguments); }; })();
}));

/* ■ 84_fxkit
 * 說明    : 手繪特效素材接入＋光龍。
 *           ・VX.spr：把素材包裡的手繪特效（共用包 fx_common、白丸／疾風／茨木的特效包）放進程式特效系統，可旋轉、壓扁、加亮、跟隨。
 *           ・地面碎裂改用素材：VX.crack 改畫「白丸震地塵環＋地裂」，大範圍再加「金棒土塊飛濺」；原本的向量裂紋不再使用。
 *           ・VX.sigil：發光法陣（skill_light_glyph）貼地；VX.pillar：光柱（skill_light_pillar）。
 *           ・MV2.glowDragon：光龍（不填色、不描邊，全部是發光筆觸）：頭（角、鬃、顎、鬚、眼）、鱗光、背焰、四爪、漸細龍尾＋尾焰。
 *             龍身＝龍頭走過的路徑（MV2.dragonPath），龍身自然跟著龍頭擺動。
 *           ・MV2.fallArrow：天降箭（素材箭＋光痕，落地插地；光柱版每箭帶光柱）。
 * 依賴    : 12_anim（G.ANIM）、76_vfx（VX.custom）、77_moves（MV2）。
 */
G.MOD(830, '84_fxkit', (function () {
  'use strict';
  const VX = G.VX, MV2 = G.MV2, A = G.ANIM, HH = G.FN.hh, S = G.FN.depth, TK = 1000 / 60, TAU = 6.2832; if (!VX || !MV2) return;
  /* ---------- 素材包：用到時才下載（共用包開機就有） ---------- */
  const PK = ['p_shiro_fx', 'p_hayate_fx', 'p_ibaraki_fx'], asked = {};
  const unit = k => { const u = A.get(k); if (!u && !asked[k]) { asked[k] = 1; try { const p = A.load(k); if (p && p.catch) p.catch(() => {}); } catch (x) {} setTimeout(() => { asked[k] = 0; }, 3000); } return u; };
  VX.preload = () => PK.forEach(unit);
  (function w() { if (!A.IDX) return G.WAIT(w, 200); setTimeout(VX.preload, 1500); })();
  const mw = r => r._mw || (r._mw = Math.max(...r.f.map(f => f[2])));
  /* o：u 素材包、n 名稱、x y（地面）、z（高度，HH）、w（寬，HH）、rot、flip、add（加亮）、sy（垂直壓扁）、life（格；整段動畫縮放到此長度）、a、l（'g' 地面層｜'o' 上層）、hold（停在最後一格） */
  VX.spr = o => { const u0 = unit(o.u || 'fx_common'); if (!u0 || !u0.fx || !u0.fx[o.n]) return null; const r = u0.fx[o.n], life = o.life || Math.max(6, Math.round(A.dur(r) / TK));
    return VX.custom((q, ctx) => { const u = A.get(o.u || 'fx_common'); if (!u) return; const x = o.fx ? o.fx() : [o.x, o.y], s = S(x[1]), k = HH() * s, fr = A.frameAt(r, Math.min(q.t, life - 1) * TK, life * TK), sc = (o.w || 1) * k / mw(r);
      const a = (o.a === undefined ? 1 : o.a) * Math.min(1, (q.life - q.t) / Math.max(1, q.life * 0.25)); ctx.save(); if (o.add) ctx.globalCompositeOperation = 'lighter';
      ctx.translate(x[0], x[1] - (o.z || 0) * k); if (o.rot) ctx.rotate(o.rot); if (o.sy) ctx.scale(1, o.sy); A.draw(u, fr, 0, 0, sc, !!o.flip, a); ctx.restore(); }, life + (o.hold || 0), o.l || 'o'); };
  /* ---------- 光龍 ---------- */
  const PAL = { gold: ['255,170,60', '255,215,130', '255,250,230', '255,120,40'], azure: ['80,150,255', '170,210,255', '240,250,255', '120,190,255'], fire: ['255,80,20', '255,150,60', '255,240,200', '255,60,10'] };
  function glowDragon(ctx, P, k, t, a, o) { o = o || {}; const N = P.length; if (N < 8 || a <= 0) return; const [C1, C2, C3, CF] = PAL[o.pal || 'gold'], W = (o.w || 0.42) * k, rg = (c, al) => 'rgba(' + c + ',' + Math.max(0, al) * a + ')';
    const wid = u => u < 0.08 ? 0.7 + u * 3.5 : u < 0.5 ? 1 : Math.max(0.1, 1 - (u - 0.5) / 0.5 * 0.92);
    const D = []; for (let i = 0; i < N; i++) { const p0 = P[Math.max(0, i - 1)], p1 = P[Math.min(N - 1, i + 1)], dx = p0[0] - p1[0], dy = p0[1] - p1[1], L = Math.hypot(dx, dy) || 1; D.push([dx / L, dy / L]); }   // 朝頭的方向
    const nrm = i => { const d = D[i]; let nx = -d[1], ny = d[0]; if (ny > 0) { nx = -nx; ny = -ny; } return [nx, ny]; };   // 背＝朝上
    const edge = (i, sg, f) => { const n = nrm(i), w = wid(i / (N - 1)) * W * (f || 1); return [P[i][0] + n[0] * w * sg, P[i][1] + n[1] * w * sg]; };
    ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    /* 四爪（身後先畫）：上臂→前臂→三爪，全部發光筆觸 */
    const claw = (u, sg, ph) => { const i = Math.round(u * (N - 1)), n = nrm(i), d = D[i], base = edge(i, -1, 0.6), sw = Math.sin(t * 0.35 + ph) * 0.35, L1 = W * 1.0, L2 = W * 0.8;
      const e1 = [base[0] - n[0] * L1 * 0.7 - d[0] * L1 * (0.6 + sw), base[1] - n[1] * L1 * 0.7 - d[1] * L1 * (0.6 + sw) + sg * W * 0.15], e2 = [e1[0] + d[0] * L2 * (0.9 - sw) - n[0] * L2 * 0.4, e1[1] + d[1] * L2 * (0.9 - sw) - n[1] * L2 * 0.4];
      ctx.globalCompositeOperation = 'lighter'; for (const [lw, c, al] of [[W * 0.62, C1, 0.12], [W * 0.4, C1, 0.2], [W * 0.24, C2, 0.3], [W * 0.09, C3, 0.4]]) { ctx.strokeStyle = rg(c, al * (sg > 0 ? 1 : 0.55)); ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(base[0], base[1]); ctx.lineTo(e1[0], e1[1]); ctx.lineTo(e2[0], e2[1]); ctx.stroke(); }
      for (let j = 0; j < 3; j++) { const L4 = W * (0.5 + 0.15 * Math.sin(t * 0.6 + j + ph)); ctx.strokeStyle = rg(CF, 0.35); ctx.lineWidth = W * 0.08; ctx.beginPath(); ctx.moveTo(e1[0], e1[1]); ctx.quadraticCurveTo(e1[0] - d[0] * L4 * 0.6 + n[0] * (j - 1) * W * 0.2, e1[1] - d[1] * L4 * 0.6 + n[1] * (j - 1) * W * 0.2, e1[0] - d[0] * L4 - n[0] * L4 * 0.3, e1[1] - d[1] * L4 - n[1] * L4 * 0.3); ctx.stroke(); }   // 肘毛
      for (let j = -1; j <= 1; j++) { const an = Math.atan2(d[1], d[0]) + j * 0.45 + 0.4, L3 = W * 0.36; ctx.strokeStyle = rg(C2, 0.75 * (sg > 0 ? 1 : 0.55)); ctx.lineWidth = W * 0.08; ctx.beginPath(); ctx.moveTo(e2[0], e2[1]); ctx.quadraticCurveTo(e2[0] + Math.cos(an) * L3, e2[1] + Math.sin(an) * L3, e2[0] + Math.cos(an + 0.7) * L3 * 1.1, e2[1] + Math.sin(an + 0.7) * L3 * 1.1); ctx.stroke(); } };
    claw(0.2, -1, 1.5); claw(0.52, -1, 3.1);
    /* 龍身：外形輪廓（兩側邊線）分三層半透明發光疊上去（外暈／身／芯），不描邊、不塗實 */
    const body = (f) => { ctx.beginPath(); for (let i = 0; i < N; i++) { const p = edge(i, 1, f); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); } for (let i = N - 1; i >= 0; i--) { const p = edge(i, -1, f); ctx.lineTo(p[0], p[1]); } ctx.closePath(); };
    ctx.globalCompositeOperation = 'lighter'; for (const [f, c, al] of [[1.45, C1, 0.13], [1.0, C1, 0.2], [0.68, C2, 0.28], [0.32, C3, 0.42]]) { body(f); ctx.fillStyle = rg(c, al); ctx.fill(); }
    /* 鱗光：每節三排月牙弧（背、身、腹），由頭往尾一波波閃過 */
    for (let i = 3; i < N * 0.88; i += 1.5) { const ii = Math.round(i), u = ii / (N - 1), n = nrm(ii), d = D[ii], w = wid(u) * W, an = Math.atan2(d[1], d[0]), sh = 0.5 + 0.5 * Math.sin(t * 0.35 - ii * 0.5);
      for (const [sg, al] of [[0.55, 0.5], [0.05, 0.75], [-0.5, 0.35]]) { const off = (Math.round(i * 2) % 2) * 0.12, cx = P[ii][0] + n[0] * w * (sg + off), cy = P[ii][1] + n[1] * w * (sg + off); ctx.strokeStyle = rg(C3, al * (0.25 + 0.75 * sh)); ctx.lineWidth = Math.max(0.8, w * 0.07); ctx.beginPath(); ctx.arc(cx, cy, w * 0.26, an + 1.1, an + 2.5); ctx.stroke(); } }
    /* 腹甲：腹側一條細光帶 */
    ctx.strokeStyle = rg(C3, 0.35); ctx.lineWidth = Math.max(1, W * 0.06); ctx.beginPath(); for (let i = 2; i < N * 0.85; i++) { const p = edge(i, -1, 0.7); i > 2 ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); } ctx.stroke();
    /* 背焰：沿背脊往尾巴方向飄 */
    for (let i = 4; i < N * 0.8; i += 4) { const u = i / (N - 1), b = edge(i, 1, 0.95), n = nrm(i), d = D[i], L = wid(u) * W * (0.7 + 0.25 * Math.sin(t * 0.5 + i)), fl = Math.sin(t * 0.6 + i * 0.8) * 0.3;
      const tip = [b[0] + n[0] * L - d[0] * L * (0.9 + fl), b[1] + n[1] * L - d[1] * L * (0.9 + fl)]; for (const [lw, c, al] of [[W * 0.2, CF, 0.25], [W * 0.06, C2, 0.7]]) { ctx.strokeStyle = rg(c, al); ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.quadraticCurveTo(b[0] + n[0] * L * 0.8, b[1] + n[1] * L * 0.8, tip[0], tip[1]); ctx.stroke(); } }
    claw(0.22, 1, 0); claw(0.55, 1, 2.0);
    /* 龍尾：尾鰭兩小片＋尾焰一束 */
    const it = Math.round((N - 1) * 0.9); for (const sg of [-1, 1]) { const b = P[it], n = nrm(it), d = D[it], L = W * 0.7; ctx.strokeStyle = rg(C2, 0.55); ctx.lineWidth = W * 0.08; ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.quadraticCurveTo(b[0] + n[0] * sg * L * 0.6 - d[0] * L * 0.3, b[1] + n[1] * sg * L * 0.6 - d[1] * L * 0.3, b[0] + n[0] * sg * L * 0.4 - d[0] * L, b[1] + n[1] * sg * L * 0.4 - d[1] * L); ctx.stroke(); }
    { const e = P[N - 1], d = D[N - 1], n = nrm(N - 1); for (let j = 0; j < 7; j++) { const sp = (j - 3) / 3, L = W * (2.2 - Math.abs(sp) * 0.8) * (0.85 + 0.25 * Math.sin(t * 0.7 + j * 1.7)), wav = Math.sin(t * 0.5 + j) * W * 0.4;
        const tx = e[0] - d[0] * L + n[0] * (sp * W * 1.1 + wav), ty = e[1] - d[1] * L + n[1] * (sp * W * 1.1 + wav); for (const [lw, c, al] of [[W * 0.3, CF, 0.25], [W * 0.1, C2, 0.75], [W * 0.035, C3, 0.9]]) { ctx.strokeStyle = rg(c, al * (1 - Math.abs(sp) * 0.4)); ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(e[0], e[1]); ctx.quadraticCurveTo(e[0] - d[0] * L * 0.5 + n[0] * sp * W * 0.3, e[1] - d[1] * L * 0.5 + n[1] * sp * W * 0.3, tx, ty); ctx.stroke(); } } }
    /* 頭：頭形輪廓（額、吻、張開的上下顎）三層發光；牙、角、鬃、鬚、眼 */
    { const h = P[0], d = D[0], n = nrm(0), Wh = W * 1.45, gap = 0.22 + 0.12 * Math.sin(t * 0.25), L = (f, u) => [h[0] + d[0] * f * Wh + n[0] * u * Wh, h[1] + d[1] * f * Wh + n[1] * u * Wh];
      const up = [[-0.9, 0.85], [-0.1, 0.95], [0.5, 0.7], [1.3, 0.5], [1.95, 0.25], [2.0, 0.02], [1.6, -0.08], [0.6, -0.1]], lo = [[0.6, -0.12], [1.5, -0.32 - gap * 1.6], [1.6, -0.5 - gap * 1.6], [0.7, -0.7], [-0.6, -0.85]];
      const shape = (pts, sc) => { ctx.beginPath(); pts.forEach(([f, u], i) => { const p = L(f * sc + (1 - sc) * 0.4, u * sc); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); ctx.closePath(); };
      for (const [sc, c, al] of [[1.25, C1, 0.14], [1.0, C1, 0.22], [0.75, C2, 0.32], [0.45, C3, 0.42]]) { ctx.fillStyle = rg(c, al); shape(up.concat(lo.slice(3)), sc); ctx.fill(); shape(lo, sc); ctx.fill(); }
      ctx.strokeStyle = rg(C3, 0.9); ctx.lineWidth = Math.max(1, Wh * 0.05); for (let j = 0; j < 3; j++) { const f = 1.0 + j * 0.3, a0 = L(f, -0.06), b0 = L(f, -0.06 - 0.11), a1 = L(f + 0.05, -0.3 - gap * 1.6 * (f / 1.6)), b1 = L(f + 0.05, -0.2 - gap * 1.6 * (f / 1.6)); ctx.beginPath(); ctx.moveTo(a0[0], a0[1]); ctx.lineTo(b0[0], b0[1]); ctx.moveTo(a1[0], a1[1]); ctx.lineTo(b1[0], b1[1]); ctx.stroke(); }   // 牙
      for (const [f0, L0, sp] of [[0.1, 1.7, 0.45], [-0.2, 1.4, 0.2]]) { const b = L(f0, 0.85), c1 = L(f0 - L0 * 0.35, 0.85 + L0 * 0.55), e = L(f0 - L0, 0.85 + L0 * sp); for (const [lw, c, al] of [[Wh * 0.22, C1, 0.3], [Wh * 0.09, C3, 0.9]]) { ctx.strokeStyle = rg(c, al); ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.quadraticCurveTo(c1[0], c1[1], e[0], e[1]); ctx.stroke(); } }   // 角
      for (let j = 0; j < 7; j++) { const sp = (j - 3) / 3, b = L(-0.6, 0.3 + sp * 0.5), Lm = 1.5 + 0.4 * Math.sin(t * 0.5 + j), fl = Math.sin(t * 0.55 + j * 1.3) * 0.3, m1 = L(-0.6 - Lm * 0.5, 0.4 + sp * 0.9 + fl), e = L(-0.6 - Lm, 0.3 + sp * 1.3 - fl);
        ctx.strokeStyle = rg(j % 2 ? CF : C2, 0.45); ctx.lineWidth = Wh * 0.12; ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.quadraticCurveTo(m1[0], m1[1], e[0], e[1]); ctx.stroke(); }   // 鬃
      for (const sg of [1, -1]) { const b = L(1.8, sg > 0 ? 0.15 : -0.05); ctx.strokeStyle = rg(C3, 0.7); ctx.lineWidth = Math.max(1, Wh * 0.045); ctx.beginPath(); ctx.moveTo(b[0], b[1]);
        for (let j = 1; j <= 10; j++) { const u = j / 10, p = L(1.8 - u * 4.2, (sg > 0 ? 0.15 : -0.05) + sg * 0.2 + Math.sin(t * 0.4 + u * 6) * 0.5 * u - u * 0.4); ctx.lineTo(p[0], p[1]); } ctx.stroke(); }   // 鬚
      const ep = L(0.65, 0.45), eg = ctx.createRadialGradient(ep[0], ep[1], 0, ep[0], ep[1], Wh * 0.3); eg.addColorStop(0, 'rgba(255,255,255,' + a + ')'); eg.addColorStop(0.4, rg(CF, 0.8)); eg.addColorStop(1, rg(CF, 0)); ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(ep[0], ep[1], Wh * 0.3, 0, TAU); ctx.fill(); }
    ctx.restore(); }
  MV2.glowDragon = glowDragon;
  /* 龍身取樣：head(tt) 回傳 [x, y(地面), z(高度 px)]；取 tt…tt−len 的路徑當龍身（頭在前） */
  MV2.dragonPath = (head, tt, len, n) => { const P = []; for (let i = 0; i < n; i++) { const q = head(tt - i * len / n); P.push([q[0], q[1] - q[2]]); } return P; };
  /* 光龍特效：head(tt) 決定龍頭路徑；o：life、len（龍身長，格）、pal、w、fade（開始淡出的格） */
  MV2.dragon = (head, o) => VX.custom((q, ctx) => { const s = S(head(q.t)[1]), k = HH() * s, a = q.t < 4 ? q.t / 4 : q.t > (o.fade || q.life - 10) ? (q.life - q.t) / (q.life - (o.fade || q.life - 10)) : 1;
    glowDragon(ctx, MV2.dragonPath(head, q.t, o.len || 18, 44), k, q.t, a, o); if (q.t % 2 === 0 && a > 0.3) { const p = head(q.t - Math.random() * (o.len || 18)); VX.spark({ x: p[0], y: p[1], z: p[2], n: 1, spd: 1.5, g: -0.02, life: 18, col: PAL[o.pal || 'gold'][1] }); } }, o.life || 50, 'o', o.step ? { step: o.step } : undefined);
  /* ---------- 天降箭：素材箭從天斜落，插地＋命中花；pillar＝每箭帶光柱 ---------- */
  MV2.fallArrow = function (c, x, y, o) { o = o || {}; const life = o.life || 12, f = o.dx === undefined ? -c.f : Math.sign(o.dx) || -1, h = (o.h || 5), dx = (o.dx === undefined ? 0.8 : Math.abs(o.dx));
    VX.custom((q, ctx) => { const s = S(y), k = HH() * s, u = Math.min(1, q.t / life), px = x + f * dx * k * (1 - u), pz = h * k * (1 - u); if (u >= 1) return; ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const L = 1.4 * k, ux = -f * dx / Math.hypot(dx, h), uz = h / Math.hypot(dx, h), g = ctx.createLinearGradient(px, y - pz, px - ux * L, y - pz - uz * L); g.addColorStop(0, 'rgba(255,255,240,.9)'); g.addColorStop(1, 'rgba(' + (o.col || '255,225,150') + ',0)');
      ctx.strokeStyle = g; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(px, y - pz); ctx.lineTo(px - ux * L, y - pz - uz * L); ctx.stroke(); ctx.globalCompositeOperation = 'source-over';
      ctx.translate(px, y - pz); ctx.rotate(Math.atan2(h, -f * dx)); VX.arrowShape(0.42 * k, 0.018 * k, o.col || '255,225,150', !!o.big); ctx.restore(); }, life, 'o');
    c.later(life, () => { VX.spr({ u: 'p_hayate_fx', n: 'arrow_hit', x, y, z: 0.15, w: 1.1, life: 14 });
      VX.custom((q, ctx) => { const s = S(y), k = HH() * s; ctx.save(); ctx.translate(x, y - 0.04 * k); ctx.rotate(Math.atan2(h, -f * dx)); ctx.globalAlpha = Math.min(1, (q.life - q.t) / 12); VX.arrowShape(0.3 * k, 0.018 * k, o.col || '255,225,150', false); ctx.restore(); }, 40, 'g');   // 插地
      VX.smoke({ x, y, n: 1, r: 0.12, life: 22, a: 0.25, col: '170,160,150' });
      if (o.pillar) { VX.pillar({ x, y, h: 5, w: 1.6, big: 1.3, life: 36 }); VX.sigil({ x, y, r: 0.9, life: 36 }); }   /* r3.633.0：光柱加大、停留久一點 */
      { const SF = G.SLASHFX; if (SF && SF.v2 && SF.v2() && Math.random() < (o.pillar ? 0.8 : 0.45)) SF.burst(x, y - 0.3 * G.HERO_H, o.pillar ? 0.9 : 0.55); }   /* v2：天降箭落地炸該屬性效果 */
      c.hit({ shape: 'circle', x, y, r: o.r || 0.75, m: o.m || 0.5, lv: o.pillar ? 'heavy' : 'mid', kind: 'arrow', col: o.col }); if (o.on) o.on(x, y); }); };
}));

/* ■ 86_fx2
 * 說明    : 第二代手繪特效素材（ChatGPT 交付 1～87 號，tools/build_fx2.py 轉成圖集）接入。
 *           ・圖集：x2_core（武器打擊類，開機載入）、x2_boss（預警、大蛇吐息）、x2_ling（靈紋、式神）、x2_ui（圖示、家紋）、x2_obj（調查點物件）、x2_war（合戰）。
 *             圖集內 1H＝pph 像素（160），錨點已依素材索引對好（地面物件＝腳底、箭＝箭尖、槍口火焰＝槍口、法陣＝圓心）。
 *           ・VX.s2(名稱, o)：畫第二代素材；o＝{x,y,z(H),k(倍率),rot,flip,add,life,a,l,sy,loop,hold,fx(跟隨)}。
 *           ・本批取代：地裂（含發光層）、碎石（會拋出彈跳）、塵環、箭、槍口火焰、硝煙、爆炸、命中閃光、法陣、光柱、焙烙玉、燃燒地面、標記準星。
 *             舊的臨時素材（白丸塵環／地裂、金棒土塊、鐵砲槍火、茨木火爆）呼叫一律轉到新圖。
 * 依賴    : 12_anim（G.ANIM）、76_vfx（VX.custom 等）、77_moves、84_fxkit（VX.spr，本檔包一層對照表）。
 */
G.MOD(850, '86_fx2', (function () {
  'use strict';
  const VX = G.VX, A = G.ANIM, SC = G.SC, HH = G.FN.hh, S = G.FN.depth, TAU = 6.2832, rnd = G.FN.rnd; if (!VX) return;
  const asked = {}, need = k => { const u = A.get(k); if (!u && !asked[k]) { asked[k] = 1; A.load(k).catch(() => { asked[k] = 0; }); } return u; };
  (function w() { if (!A.IDX) return G.WAIT(w, 100); need('x2_core'); })();
  VX.x2 = need;
  const rec = (k, n) => { const u = need(k); return u && u.fx && u.fx[n] ? [u, u.fx[n]] : null; };
  const which = n => /^(boss_|fx_warn|fx_ally)/.test(n) ? 'x2_boss' : /^(fx_magatama|fx_yomi|fx_hikagami|shiki_|fx_ice_shell)/.test(n) ? 'x2_ling' : /^(fx_ico_|ico_|kamon)/.test(n) ? 'x2_ui' : /^obj_/.test(n) ? 'x2_obj' : /^war_/.test(n) ? 'x2_war' : 'x2_core';
  /* 畫一格：sc＝(畫面 1H 像素 × k) ÷ pph */
  VX.draw2 = (ctx, n, fi, x, y, k, o) => { const r = rec(o && o.u || which(n), n); if (!r) return false; const [u, R] = r, fr = R.f[Math.min(R.f.length - 1, fi)], sc = HH() * S(o && o.sy0 !== undefined ? o.sy0 : y) * (k || 1) / (u.pph || 160);
    ctx.save(); if (o && o.add) ctx.globalCompositeOperation = 'lighter'; if (o && o.a !== undefined) ctx.globalAlpha *= o.a; ctx.translate(x, y); if (o && o.rot) ctx.rotate(o.rot); if (o && o.flip) ctx.scale(-1, 1); if (o && o.sy) ctx.scale(1, o.sy);
    ctx.drawImage(u.imgs[fr[7] || 0], fr[0], fr[1], fr[2], fr[3], -fr[4] * sc, -fr[5] * sc, fr[2] * sc, fr[3] * sc); ctx.restore(); return true; };
  VX.frames2 = n => { const r = rec(which(n), n); return r ? r[1].f.length : 0; };
  VX.s2 = (n, o) => { o = o || {}; const nf = VX.frames2(n); if (!nf) return null; const life = o.life || Math.max(8, nf * 4), fi0 = o.fi;
    return VX.custom((q, ctx) => { const p = o.fx ? o.fx() : [o.x, o.y], s = S(p[1]), k = HH() * s, fi = fi0 !== undefined ? fi0 : o.loop ? Math.floor(q.t / (o.loop)) % nf : Math.min(nf - 1, Math.floor(q.t / life * nf)),
        fade = o.hold ? Math.min(1, (q.life - q.t) / 12) : (o.loop ? Math.min(1, q.t / 6, (q.life - q.t) / 10) : 1);
      VX.draw2(ctx, n, fi, p[0], p[1] - (o.z || 0) * k, o.k, { add: o.add, a: (o.a === undefined ? 1 : o.a) * fade, rot: o.rot, flip: o.flip, sy: o.sy, sy0: p[1] }); }, life + (o.hold || 0), o.l || 'o', o.step ? { step: o.step } : undefined); };
  /* ---------- 碎石：拋出、旋轉、落地彈一下 ---------- */
  VX.debris2 = o => { const n = o.n || 6, s0 = S(o.y);
    for (let i = 0; i < n; i++) { const fi = Math.floor(Math.random() * 6), vx = rnd(-1, 1) * (o.spd || 1) * HH() * s0 * 0.05, vy = rnd(-0.3, 0.3) * HH() * s0 * 0.02, vz0 = rnd(0.06, 0.12) * HH() * s0 * (o.up || 1), rs = rnd(-0.3, 0.3), k = rnd(0.7, 1.3) * (o.k || 1);
      let x = o.x, y = o.y, z = (o.z || 0.05) * HH() * s0, vz = vz0, rot = rnd(0, TAU), b = 0;
      VX.custom((q, ctx) => { VX.draw2(ctx, 'fx_debris', fi, x, y - z, k, { rot, a: Math.min(1, (q.life - q.t) / 12) }); }, 56, 'o',
        { step: () => { x += vx * (b ? 0.4 : 1); y += vy; z += vz; vz -= HH() * s0 * 0.008; rot += rs * (b ? 0.3 : 1); if (z < 0) { z = 0; if (b < 1 && vz < -1) { vz = -vz * 0.3; b++; } else vz = 0; } } }); } };
  /* ---------- 地裂（圖還沒載好時用 76 的線條版） ---------- */
  const crack0 = VX.crack;
  const fiery = col => !!col && /^255,(1[0-9]{2}|2[0-2][0-9]|[0-9]{1,2}),/.test(col);
  VX.crack = o => { const r = o.r || 1.2, x = o.x, y = o.y, v = r < 0.9 ? 's' : r < 1.4 ? 'm' : 'l', base = { s: 1.2, m: 2, l: 3 }[v], k = r * 2.2 / base;
    if (!VX.frames2('fx_crack_' + v)) return crack0(o);
    VX.s2('fx_crack_' + v, { x, y, k, l: 'g', life: 50, hold: 30, flip: Math.random() < 0.5 });
    if (o.glow || fiery(o.col)) VX.s2('fx_crack_glow_' + v, { x, y, k, l: 'g', add: 1, life: 40, a: 0.9 });
    VX.s2('fx_dust', { x, y, k: r * 0.75, l: 'g', life: 26, a: 0.8 });
    VX.debris2({ x, y, n: Math.round(3 + r * 3), spd: r, k: Math.min(1.6, 0.7 + r * 0.4) }); };
  /* ---------- 法陣、光柱、準星、燃燒地面 ---------- */
  VX.sigil = o => VX.s2(o.kind === 'onmyo' ? 'fx_sigil_onmyo' : o.kind === 'raiden' ? 'fx_sigil_raiden' : 'fx_sigil_shrine', { x: o.x, y: o.y, k: (o.r || 1), sy: o.sy || 0.42, add: 1, l: 'g', life: o.life || 40, a: o.a === undefined ? 0.6 : o.a, fi: 0 });
  VX.pillar = o => VX.s2('fx_pillar', { x: o.x, y: o.y, k: (o.h || 2) / 4 * (o.wk || 1.2), add: 1, life: o.life || 24 });
  VX.burn2 = o => VX.s2('fx_burn', { x: o.x, y: o.y, k: (o.r || 1) / 1, l: 'g', add: 1, loop: 5, life: o.life || 120, a: 0.95 });
  VX.mark2 = o => VX.s2('fx_mark', { fx: o.fx, x: o.x, y: o.y, z: o.z || 0, k: o.k || 0.5, add: 1, life: o.life || 60, fi: 0, step: o.step });
  /* ---------- 爆炸：火球＋碎石＋塵環＋小地裂 ---------- */
  VX.blast = o => { const r = o.r || 1, x = o.x, y = o.y; VX.s2('fx_blast', { x, y, k: r * 0.9, life: 30 }); VX.glow({ x, y, z: 0.4, r: r * 0.9, col: '255,170,80', life: 10 });
    VX.s2('fx_dust', { x, y, k: r * 0.6, l: 'g', life: 26, a: 0.7 }); VX.debris2({ x, y, n: Math.round(3 + r * 3), spd: r * 1.2, up: 1.3 }); if (r >= 1) VX.s2('fx_crack_glow_s', { x, y, k: r * 0.9, l: 'g', add: 1, life: 36, a: 0.8 }); SC.shake = Math.max(SC.shake || 0, 3 + r * 3); };
  /* ---------- 命中閃光（疊在 76 的命中回饋上） ---------- */
  const imp0 = VX.impact; VX.impact = function (e, lv, kind, ang, col) { imp0.apply(this, arguments); const s = S(e.y), z = (e.ratio || 1) * 0.5, n = kind === 'cut' ? 'fx_hit_cut' : kind === 'blunt' || kind === 'shot' ? 'fx_hit_blunt' : 'fx_hit_pierce', k = lv === 'light' ? 0.6 : lv === 'mid' ? 0.8 : lv === 'heavy' ? 1.05 : 1.4;
    VX.s2(n, { x: e.x, y: e.y, z, k, add: 1, life: lv === 'hiden' ? 14 : 10, flip: G.H.face < 0, rot: kind === 'cut' ? rnd(-0.3, 0.3) : 0 }); };
  /* ---------- 箭（76 的 arrowShape 會先問這裡）：L＝畫面長度，箭尖在原點 ---------- */
  VX.arrow2 = (ctx, L, col, big) => { const n = big ? 'fx_arrow_h' : /^(1[0-9]{2}|[0-9]{1,2}),(1[0-9]{2}|2[0-9]{2}),255/.test(col || '') ? 'fx_arrow_s' : /^255,(1[0-6][0-9]|[0-9]{1,2}),/.test(col || '') ? 'fx_arrow_f' : 'fx_arrow_n', r = rec('x2_core', n); if (!r) return false;
    const [u, R] = r, fr = R.f[0], sc = L / fr[2]; ctx.drawImage(u.imgs[fr[7] || 0], fr[0], fr[1], fr[2], fr[3], -fr[4] * sc, -fr[5] * sc, fr[2] * sc, fr[3] * sc); return true; };
  /* ---------- 焙烙玉本體（76 的 bomb 會先問這裡） ---------- */
  VX.bomb2 = (ctx, x, y, s, t) => { const r = rec('x2_core', 'fx_bomb'); if (!r) return false; const [u, R] = r, fr = R.f[0], sc = HH() * s / (u.pph || 160);
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.25); ctx.drawImage(u.imgs[fr[7] || 0], fr[0], fr[1], fr[2], fr[3], -fr[4] * sc, -fr[5] * sc, fr[2] * sc, fr[3] * sc); ctx.restore(); return true; };
  /* ---------- 槍口：火焰＋硝煙（77 c.muzzle 鐵砲分支呼叫） ---------- */
  VX.muzzle2 = (x, y, zH, f, big, ang) => { if (!VX.frames2('fx_muzzle')) return false; VX.s2(big ? 'fx_muzzle_big' : 'fx_muzzle', { x, y, z: zH, k: 1, flip: f < 0, rot: (ang || 0) * f, add: 1, life: big ? 12 : 9 });
    VX.s2('fx_smoke', { x: x + f * 0.05 * HH() * S(y), y, z: zH, k: big ? 1.1 : 0.8, flip: f < 0, life: big ? 48 : 36, a: 0.55 }); return true; };
  /* ---------- 舊臨時素材 → 新圖（84 VX.spr 包一層） ---------- */
  const spr0 = VX.spr; VX.spr = o => { const n = o.n, f = o.flip ? -1 : 1;
    if (n === 'fx_tier_teppo_master' || n === 'fx_tier_teppo_evolved') { const k = HH() * S(o.y); return VX.muzzle2(o.x - f * 0.35 * k, o.y, o.z || 0.6, f, n === 'fx_tier_teppo_master') ? 1 : spr0(o); }
    if (n === 'fx_tier_kanabo_master' || n === 'fx_tier_kanabo_evolved') { VX.debris2({ x: o.x, y: o.y, n: n.endsWith('master') ? 7 : 4, spd: (o.w || 1.3) * 0.8 }); return 1; }
    if (n === 'flame_drop') { VX.blast({ x: o.x, y: o.y, r: (o.w || 2) / 2 }); return 1; }
    if (n === 'heavy_quake' && o.u === 'p_shiro_fx') { if (VX.frames2('fx_dust')) return VX.s2('fx_dust', { x: o.x, y: o.y, k: (o.w || 2) / 3.2, l: 'g', life: o.life || 26, a: 0.8 }); }
    return spr0(o); };
}));

/* ■ 132_shieldfx
 * 說明    : 護罩特效（程式繪製，照美術規範：沒有外框實線、沒有單一橢圓圈）。
 *           ・G.SHFX.dome(ctx, x, cy, rx, ry, 色, 亮色, t, 透明度, 受擊)：
 *             1. 罩體：中心透明 → 外緣半透明藍 → 邊緣淡出（柔邊，不描線）。
 *             2. 氣流：4 條沿罩面流動的柔光帶（整條填色、頭尾漸細漸淡、帶波動），前半面較亮；整體「呼吸」縮放。
 *             3. 掃光：一道柔和亮帶由下往上掃過罩面。
 *             4. 受擊：打中的那一側出現擴散的柔光漣漪，罩體短暫變亮、微縮。
 *           ・G.SHFX.shatter(x, cy, rx, ry, 色)：碎裂——罩面切成 16 片不規則多邊形碎片，往外飛散、旋轉、受重力下墜後淡出；
 *             同時一圈快速擴散淡出的閃光（漸層，不描線）＋碎冰片素材（130_icons）。
 *           ・效能：每個護罩每格約 30 次路徑繪製；碎片 40 格後清除；不建立任何畫布。
 * 依賴    : 76_vfx（VX.custom）、130_icons（ICO.burst）。
 */
G.MOD(1280, '132_shieldfx', (function () {
  'use strict';
  const TAU = 6.2832, rnd = G.FN.rnd;
  const rgba = (c, a) => 'rgba(' + c + ',' + Math.max(0, Math.min(1, a)).toFixed(3) + ')';
  function dome(c, x, cy, rx, ry, col, col2, t, a, hit) { if (!(a > 0.01)) return; const br = 1 + 0.025 * Math.sin(t * 0.09), hk = hit ? Math.max(0, 1 - hit.age / 16) : 0;
    const RX = rx * br * (1 - 0.04 * hk), RY = ry * br * (1 - 0.04 * hk); c.save(); c.globalCompositeOperation = 'lighter'; c.translate(x, cy);
    /* 1. 罩體（柔邊） */
    c.save(); c.scale(1, RY / RX); const g = c.createRadialGradient(0, -RX * 0.15, RX * 0.2, 0, 0, RX);
    g.addColorStop(0, rgba(col, 0.03 * a)); g.addColorStop(0.55, rgba(col, (0.07 + 0.08 * hk) * a)); g.addColorStop(0.8, rgba(col, (0.15 + 0.15 * hk) * a)); g.addColorStop(0.93, rgba(col, 0.06 * a)); g.addColorStop(1, rgba(col, 0));
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, RX, 0, TAU); c.fill();
    /* 3. 掃光 */
    const sw = RX - ((t * 1.4) % (RX * 3)), b = c.createLinearGradient(0, sw - RX * 0.3, 0, sw + RX * 0.3); b.addColorStop(0, rgba(col2, 0)); b.addColorStop(0.5, rgba(col2, 0.1 * a)); b.addColorStop(1, rgba(col2, 0));
    c.fillStyle = b; c.beginPath(); c.arc(0, 0, RX * 0.95, 0, TAU); c.fill(); c.restore();
    /* 2. 氣流：沿罩面流動的柔光帶（整條一次填色，頭尾漸細漸淡，沒有接縫亮點） */
    for (let i = 0; i < 4; i++) { const sp = [0.03, -0.024, 0.038, -0.033][i], th0 = t * sp + i * 1.57, L = 1.25, N = 14, out = [], inn = [];
      for (let k = 0; k <= N; k++) { const u = k / N, th = th0 + u * L, wob = 0.86 + 0.05 * Math.sin(th * 3 + t * 0.05 + i), px = Math.cos(th) * RX * wob, py = Math.sin(th) * RY * wob, nx = Math.cos(th), ny = Math.sin(th) * RX / RY, nl = Math.hypot(nx, ny) || 1, w = RX * 0.11 * Math.sin(u * Math.PI);
        out.push([px + nx / nl * w / 2, py + ny / nl * w / 2]); inn.push([px - nx / nl * w / 2, py - ny / nl * w / 2]); }
      const front = 0.45 + 0.55 * Math.max(0, Math.sin(th0 + L / 2)), p0 = out[0], p1 = out[N], lg = c.createLinearGradient(p0[0], p0[1], p1[0], p1[1]);
      lg.addColorStop(0, rgba(col, 0)); lg.addColorStop(0.55, rgba(col2, 0.26 * a * front)); lg.addColorStop(0.8, rgba(col, 0.16 * a * front)); lg.addColorStop(1, rgba(col, 0));
      c.fillStyle = lg; c.beginPath(); c.moveTo(out[0][0], out[0][1]); for (let k = 1; k <= N; k++) c.lineTo(out[k][0], out[k][1]); for (let k = N; k >= 0; k--) c.lineTo(inn[k][0], inn[k][1]); c.closePath(); c.fill(); }
    /* 4. 受擊漣漪 */
    if (hk > 0) { const hx = hit.side * RX * 0.8, hy = -RY * 0.15, rr = RX * (0.2 + 0.7 * (1 - hk)), q = c.createRadialGradient(hx, hy, 0, hx, hy, rr);
      q.addColorStop(0, rgba(col2, 0.5 * hk * a)); q.addColorStop(0.6, rgba(col, 0.22 * hk * a)); q.addColorStop(1, rgba(col, 0)); c.fillStyle = q; c.beginPath(); c.arc(hx, hy, rr, 0, TAU); c.fill(); }
    c.restore(); }
  /* 碎裂 */
  function shatter(x, cy, rx, ry, col) { const VX = G.VX; if (!VX || !VX.custom) return; const P = [];
    for (let i = 0; i < 16; i++) { const th = (i / 16) * TAU + rnd(-0.15, 0.15), r = rnd(0.55, 0.95), px = Math.cos(th) * rx * r, py = Math.sin(th) * ry * r, n = 3 + (Math.random() < 0.5 ? 1 : 0), sz = rx * rnd(0.12, 0.22), pts = [];
      for (let k = 0; k < n; k++) { const a = (k / n) * TAU + rnd(-0.4, 0.4); pts.push([Math.cos(a) * sz * rnd(0.5, 1.1), Math.sin(a) * sz * rnd(0.5, 1.1)]); }
      P.push({ x: px, y: py, vx: Math.cos(th) * rx * rnd(0.04, 0.08), vy: Math.sin(th) * ry * rnd(0.03, 0.06) - rx * 0.03, r: rnd(0, TAU), vr: rnd(-0.25, 0.25), pts }); }
    VX.custom((o, c) => { const q = o.t / o.life, a = 1 - q; c.save(); c.translate(x, cy); c.globalCompositeOperation = 'lighter';
      if (o.t < 12) { const k = o.t / 12, R = rx * (1 + 0.5 * k), g = c.createRadialGradient(0, 0, R * 0.5, 0, 0, R); g.addColorStop(0, rgba(col, 0)); g.addColorStop(0.8, rgba(col, 0.35 * (1 - k))); g.addColorStop(1, rgba(col, 0));
        c.save(); c.scale(1, ry / rx); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill(); c.restore(); }
      for (const p of P) { c.save(); c.translate(p.x, p.y); c.rotate(p.r); const lg = c.createLinearGradient(-rx * 0.1, -rx * 0.1, rx * 0.1, rx * 0.1); lg.addColorStop(0, rgba('225,242,255', 0.55 * a)); lg.addColorStop(1, rgba(col, 0.25 * a));
        c.fillStyle = lg; c.beginPath(); c.moveTo(p.pts[0][0], p.pts[0][1]); for (let k = 1; k < p.pts.length; k++) c.lineTo(p.pts[k][0], p.pts[k][1]); c.closePath(); c.fill(); c.restore(); }
      c.restore(); }, 40, 'o', { step: () => { for (const p of P) { p.x += p.vx; p.y += p.vy; p.vy += rx * 0.006; p.vx *= 0.97; p.r += p.vr; } } });
    if (G.ICO) G.ICO.burst({ x, y: cy + ry }, 'fxp_ice_shard', 5, { z: 0.5 }); }
  G.SHFX = { dome, shatter };
}));

/* ■ 221_warnfx
 * 說明    : A. 地面預警底色（圈、直線）：原本在 2D 層用路徑填色，WebGL 開啟後會蓋在角色身上。改成先在小畫布（約 1/2～1/3 解析度）
 *              把同色的形狀合成一塊（重疊不會越疊越深），再整張交給 WebGL 畫在地面層（角色之下）。WebGL 關閉時照舊直接畫。
 *           B. 一般敵人起手：原本身上一團紅色漸層氣焰（每隻每格建漸層），WebGL 時改成輪廓紅色邊緣光，越接近出手越亮，最後 3 格閃白。
 *           C. 由內往外填滿：每個預警多一層「進度」底色，從中心長到邊緣，填滿的那一刻就是命中。
 *           D. 最後 0.2 秒（12 格）：外框加亮並快速脈動（139／26 的 drawWarn 讀 G.WARNFX.pulse）。
 * 依賴    : 219_glr（G.GLR.on／pass／rim）、220_glfx（G.GLFX.rimSet）、139_foeai（一般敵人預警）、26_boss（頭目預警）
 */
G.MOD(2030, '221_warnfx', (function () {
  'use strict';
  const cv = G.cv, OC = document.createElement('canvas'), OG = OC.getContext('2d');
  const WB = [1e9, 1e9, -1e9, -1e9], wb = (x, y) => { if (x < WB[0]) WB[0] = x; if (y < WB[1]) WB[1] = y; if (x > WB[2]) WB[2] = x; if (y > WB[3]) WB[3] = y; }, WCC = [document.createElement('canvas'), document.createElement('canvas')]; let wcI = 0;   /* r3.639.0：預警範圍（世界座標） */
  const P3on = () => { const P = G.SC && G.SC.P3; return !!(P && P.w > 0.002 && !P.rz && P.lay()); };
  const GRP = new Map();   /* key＝顏色|層 → { p: Path2D, a } */
  const WF = G.WARNFX = {
    begin() { GRP.clear(); WB[0] = WB[1] = 1e9; WB[2] = WB[3] = -1e9; },
    grp(col, layer, a) { const k = col + '|' + layer; let g = GRP.get(k); if (!g) { g = { col, layer, p: new Path2D(), a: 0 }; GRP.set(k, g); } g.a = Math.max(g.a, a); return g.p; },
    ell(col, layer, a, x, y, rx, ry) { if (rx <= 0.5) return; const p = WF.grp(col, layer, a); wb(x - rx, y - ry); wb(x + rx, y + ry); p.moveTo(x + rx, y); p.ellipse(x, y, rx, ry, 0, 0, 6.283); p.closePath(); },
    lane(col, layer, a, x0, y0, x1, y1, hw) { const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L * hw, ny = dx / L * hw, p = WF.grp(col, layer, a); wb(x0 - nx, y0 - ny); wb(x0 + nx, y0 + ny); wb(x1 - nx, y1 - ny); wb(x1 + nx, y1 + ny);
      p.moveTo(x0 - nx, y0 - ny); p.lineTo(x1 - nx, y1 - ny); p.lineTo(x1 + nx, y1 + ny); p.lineTo(x0 + nx, y0 + ny); p.closePath(); },
    /* 進度：0→1 的緩動（前段快、後段慢，接近命中時看得出「快滿了」） */
    prog: q => 1 - Math.pow(1 - Math.max(0, Math.min(1, q)), 1.6),
    /* D：最後 12 格外框倍率 */
    pulse(t) { const r = t.life - t.t; if (r > 12) return 1; return 1.35 + 0.45 * Math.sin(t.t * 1.3) + (r <= 3 ? 0.5 : 0); },
    flush(ctx) { if (!GRP.size) return; const L = [...GRP.values()].sort((a, b) => a.layer - b.layer), R = G.GLR;
      if (!(R && R.on && R.pass)) { for (const g of L) { ctx.save(); ctx.fillStyle = `rgba(${g.col},${g.a.toFixed(3)})`; ctx.fill(g.p, 'nonzero'); ctx.restore(); } GRP.clear(); return; }
      if (P3on()) {   /* 遠近鏡頭：在地面座標畫好有預警的那一塊，當成貼地的圖交給鏡頭換算（畫面上方看得到的範圍比平面鏡頭大，不能用畫面大小的畫布） */
        const V = G.SC.P3.vis(), x0 = Math.max(WB[0] - 6, V[0]), y0 = Math.max(WB[1] - 6, V[1]), w = Math.min(WB[2] + 6, V[2]) - x0, h = Math.min(WB[3] + 6, V[3]) - y0;
        if (isFinite(w) && w > 1 && h > 1) { const m = ctx.getTransform(), q = Math.min(m.a * 0.5, Math.sqrt(500000 / (w * h))), W = Math.ceil(w * q), H = Math.ceil(h * q), c = WCC[wcI = 1 - wcI], cw = Math.ceil(W / 64) * 64, ch = Math.ceil(H / 64) * 64;
          if (c.width < cw || c.height < ch || c.width > cw * 2 || c.height > ch * 2) { c.width = cw; c.height = ch; } const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(q, 0, 0, q, -x0 * q, -y0 * q);
          for (const p of L) { g.fillStyle = `rgba(${p.col},${p.a.toFixed(3)})`; g.fill(p.p, 'nonzero'); } g.setTransform(1, 0, 0, 1, 0, 0);
          ctx.save(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(c, 0, 0, W, H, x0, y0, W / q, H / q); ctx.restore(); }
        GRP.clear(); WB[0] = WB[1] = 1e9; WB[2] = WB[3] = -1e9; return; }
      const f = Math.min(0.5, Math.sqrt(450000 / (cv.width * cv.height))), W = Math.max(1, Math.round(cv.width * f)), H = Math.max(1, Math.round(cv.height * f));
      if (OC.width !== W || OC.height !== H) { OC.width = W; OC.height = H; } else { OG.setTransform(1, 0, 0, 1, 0, 0); OG.clearRect(0, 0, W, H); }
      const m = ctx.getTransform(); OG.setTransform(m.a * f, m.b * f, m.c * f, m.d * f, m.e * f, m.f * f);
      for (const g of L) { OG.fillStyle = `rgba(${g.col},${g.a.toFixed(3)})`; OG.fill(g.p, 'nonzero'); }
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      /* r3.639.0：只裁有畫的範圍交給 WebGL（原本整張 422×195 有預警就每格上傳） */
      const T = OG.getTransform(), cx = [WB[0], WB[2], WB[0], WB[2]], cy = [WB[1], WB[1], WB[3], WB[3]]; let X0 = 1e9, Y0 = 1e9, X1 = -1e9, Y1 = -1e9;
      for (let i = 0; i < 4; i++) { const X = T.a * cx[i] + T.c * cy[i] + T.e, Y = T.b * cx[i] + T.d * cy[i] + T.f; X0 = Math.min(X0, X); Y0 = Math.min(Y0, Y); X1 = Math.max(X1, X); Y1 = Math.max(Y1, Y); }
      const x0 = Math.max(0, Math.floor(X0) - 2), y0 = Math.max(0, Math.floor(Y0) - 2), x1 = Math.min(W, Math.ceil(X1) + 2), y1 = Math.min(H, Math.ceil(Y1) + 2), kx = cv.width / W, ky = cv.height / H;
      if (isFinite(X0) && x1 > x0 && y1 > y0 && (x1 - x0) * (y1 - y0) < W * H * 0.6) { const w = x1 - x0, h = y1 - y0, c = WCC[wcI = 1 - wcI], cw = Math.min(W, Math.ceil(w / 32) * 32), ch = Math.min(H, Math.ceil(h / 32) * 32);
        if (c.width < cw || c.height < ch || c.width > cw * 2 || c.height > ch * 2) { c.width = cw; c.height = ch; } const g = c.getContext('2d'); g.clearRect(0, 0, w + 1, h + 1); g.drawImage(OC, x0, y0, w, h, 0, 0, w, h); ctx.drawImage(c, 0, 0, w, h, x0 * kx, y0 * ky, w * kx, h * ky); }
      else if (x1 > x0 && y1 > y0) ctx.drawImage(OC, 0, 0, cv.width, cv.height);
      ctx.restore(); GRP.clear(); WB[0] = WB[1] = 1e9; WB[2] = WB[3] = -1e9; },
    /* r3.365.0：頭目地面標記共用畫法（取代平塗＋硬描邊）
     *  soft：柔邊橢圓（中心→邊緣漸淡）；ring：柔光外框（寬淡＋細亮兩道）；mark：場地標記（平常只有底部微光，on 時亮圈＋文字）；
     *  fan：扇形預警（淡底＋由內往外填滿＋最後 12 格脈動，呼叫端先 translate／scale 到扇心） */
    soft(c, x, y, rx, ry, col, a) { if (rx <= 0.5 || a <= 0.005) return; c.save(); c.translate(x, y); c.scale(1, ry / rx); const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
      g.addColorStop(0, `rgba(${col},${a.toFixed(3)})`); g.addColorStop(0.7, `rgba(${col},${(a * 0.75).toFixed(3)})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, 6.283); c.fill(); c.restore(); },
    ring(c, x, y, rx, ry, col, a, lw, a0, a1) { if (rx <= 0.5 || a <= 0.005) return; lw = lw || 2; c.save(); c.lineCap = 'round'; for (const [w, k] of [[lw * 3.2, 0.22], [lw, 1]]) { c.strokeStyle = `rgba(${col},${(a * k).toFixed(3)})`; c.lineWidth = w; c.beginPath(); c.ellipse(x, y, rx, ry, 0, a0 === undefined ? 0 : a0, a1 === undefined ? 6.283 : a1); c.stroke(); } c.restore(); },
    mark(c, x, y, rx, ry, col, on, label, t) { const g = 0.8 + 0.2 * Math.sin((t === undefined ? G.t : t) * 0.2);
      if (!on) { WF.soft(c, x, y, rx * 0.4, ry * 0.4, col, 0.22 * g); return; }
      WF.soft(c, x, y, rx, ry, col, 0.34 * g); WF.ring(c, x, y, rx * 0.97, ry * 0.97, col, 0.6 * g, 1.6); if (label && G.txt) G.txt(label, x, y + ry + 12, 11, `rgb(${col})`, 'center'); },
    fan(c, f, r, a0, a1, col) { const q = f.life ? Math.min(1, f.t / f.life) : 1, pu = WF.pulse(f), pr = r * WF.prog(q);
      const sec = (R, st) => { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R, a0, a1); c.closePath(); c.fillStyle = st; c.fill(); };
      sec(r, `rgba(${col},0.1)`); if (pr > 1) { const g = c.createRadialGradient(0, 0, 0, 0, 0, pr); g.addColorStop(0, `rgba(${col},0.12)`); g.addColorStop(1, `rgba(${col},${(0.24 + 0.12 * q).toFixed(3)})`); sec(pr, g); }
      c.save(); c.lineJoin = 'round'; for (const [w, k] of [[4.5, 0.18], [1.4, 0.7]]) { c.strokeStyle = `rgba(${col},${Math.min(1, k * pu).toFixed(3)})`; c.lineWidth = w; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, a0, a1); c.closePath(); c.stroke(); } c.restore(); },
    /* B：起手邊緣光——139 的 halo 每格標記，drawOni 時套上 */
    on: () => !!(G.GLR && G.GLR.on && G.GLR.pass && G.GLFX)
  };
  /* ---------- r3.594.0：預警統一（一般怪＋頭目） ----------
   * 顏色：危險一律紅；安全／該去的地方一律藍（柔光，不走低解析小畫布）。
   * 近戰圓：紅框，半透明紅由外圈往中心收，填滿＝出招（不畫中心 X）。
   * 飛行（從施放者出發、細的長條）：整條先亮，從施放者那端往目標逐漸消失，消失完＝出招。
   * 地面長條（寬的、衝刺、落點路徑）：從起點往終點填滿＝出招。
   * 同一人同一瞬間 3 個以上落點且排成一線 → 合成一條長條（以第一個落下的時間填滿）；不在一線上維持多落點。
   * 扇形：由中心往外填滿（WF.fan）。 */
  const RED = '232,58,42', SAFE = new Set(['255,255,255', '140,210,255', '150,230,255', '160,230,180', '170,230,200', '255,236,170', '255,190,200', '120,220,200']);
  const isSafe = t => t.safe || SAFE.has(t.col);
  const HHk = y => G.HERO_H * (G.SC && G.SC.depth ? G.SC.depth(y) : 1);
  /* 合併：同一施放者、出現時間差 6 格內的圓 ≥3 且排成一線 */
  function merge(L) { const out = [], used = new Set(), byE = new Map();
    for (const t of L) { if (t.k !== 'circle' || !t.e || t.one || isSafe(t)) continue; const b = G.t - t.t; let g = byE.get(t.e); if (!g) byE.set(t.e, g = []); g.push([t, b]); }
    for (const g of byE.values()) { if (g.length < 3) continue; g.sort((p, q) => p[1] - q[1]); const groups = []; for (const it of g) { const last = groups[groups.length - 1]; if (last && it[1] - last[0][1] <= 6) last.push(it); else groups.push([it]); }
      for (const gr of groups) { if (gr.length < 3) continue; const T = gr.map(p => p[0]); let a = T[0], b = T[0], dm = -1;
        for (const p of T) for (const q of T) { const d = Math.hypot(p.x - q.x, p.y - q.y); if (d > dm) { dm = d; a = p; b = q; } }
        const rM = Math.max(...T.map(p => p.r)), L2 = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / L2, uy = (b.y - a.y) / L2;
        if (L2 < rM * 2) continue; if (!T.every(p => Math.abs((p.x - a.x) * uy - (p.y - a.y) * ux) < rM * 0.9)) continue;
        const q = Math.max(...T.map(p => p.t / p.life)), vis = Math.max(...T.map(p => p._v === undefined ? 1 : p._v));
        T.forEach(p => used.add(p)); out.push({ k: 'lane', ground: 1, x0: a.x - ux * rM, y0: a.y - uy * rM, x1: b.x + ux * rM, y1: b.y + uy * rM, w: rM * 2 / 0.6, t: q, life: 1, _v: vis, e: a.e }); } }
    for (const t of L) if (!used.has(t)) out.push(t); return out; }
  /* 飛行判定：從施放者腳下出發、寬度不到 0.75 身 */
  const isShot = t => !t.ground && t.k === 'lane' && t.e && Math.hypot(t.x0 - t.e.x, (t.y0 - t.e.y) * 1.5) < HHk(t.y0) * 0.9 && t.w * 0.6 < HHk(t.y0) * 0.75;
  function safeDraw(c, x, y, rx, ry, a, label) { const g = 0.85 + 0.15 * Math.sin(G.t * 0.12); c.save();
    const gr = c.createRadialGradient(x, y, 0, x, y, rx); gr.addColorStop(0, `rgba(120,200,255,${(0.30 * a * g).toFixed(3)})`); gr.addColorStop(0.65, `rgba(90,170,255,${(0.22 * a * g).toFixed(3)})`); gr.addColorStop(1, 'rgba(70,150,255,0)');
    c.translate(x, y); c.scale(1, ry / rx); c.translate(-x, -y); c.fillStyle = gr; c.beginPath(); c.arc(x, y, rx, 0, 6.283); c.fill(); c.restore();
    c.save(); c.lineCap = 'round'; for (const [w, k] of [[6, 0.18], [2, 0.9]]) { c.strokeStyle = `rgba(${k > 0.5 ? '200,235,255' : '90,170,255'},${(k * a * g).toFixed(3)})`; c.lineWidth = w; c.beginPath(); c.ellipse(x, y, rx * 0.96, ry * 0.96, 0, 0, 6.283); c.stroke(); }
    const s = (G.t * 0.02) % 1; c.strokeStyle = `rgba(200,235,255,${(0.5 * a * (1 - s)).toFixed(3)})`; c.lineWidth = 1.5; c.beginPath(); c.ellipse(x, y, rx * (0.4 + 0.55 * s), ry * (0.4 + 0.55 * s), 0, 0, 6.283); c.stroke(); c.restore();
    if (label && G.txt) G.txt(label, x, y + ry + 12, 11, 'rgb(190,230,255)', 'center'); }
  /* L：預警清單（k、x/y/r 或 x0..y1/w、t、life、e、col；_v＝可見度 0..1） */
  WF.draw = function (ctx, L) { if (!L.length) return; const M = merge(L), D = [], S = [];
    for (const t of M) { if (t.life && t.life < 18 && !t.ground && !isSafe(t)) continue; (isSafe(t) ? S : D).push(t); }   /* 不到 0.3 秒的短招不畫 */
    /* 危險：底色合成一塊（不越疊越深）＋進度＋外框 */
    for (const t of D) { const v = t._v === undefined ? 1 : t._v, q = Math.min(1, t.t / t.life); if (v <= 0) continue;
      if (t.k === 'lane') { const hw = t.w * 0.3, pq = WF.prog(q); if (isShot(t)) { const s0 = pq; WF.lane(RED, 0, 0.16 * v, t.x0 + (t.x1 - t.x0) * s0, t.y0 + (t.y1 - t.y0) * s0, t.x1, t.y1, hw); }
        else { WF.lane(RED, 0, 0.07 * v, t.x0, t.y0, t.x1, t.y1, hw); WF.lane(RED, 1, (0.16 + 0.16 * q) * v, t.x0, t.y0, t.x0 + (t.x1 - t.x0) * pq, t.y0 + (t.y1 - t.y0) * pq, hw); } }
      else { WF.ell(RED, 0, 0.07 * v, t.x, t.y, t.r, t.r * 0.42); } }
    WF.flush(ctx);
    for (const t of D) { const v = t._v === undefined ? 1 : t._v, q = Math.min(1, t.t / t.life), pu = WF.pulse(t.life ? t : { t: 0, life: 99 }); if (v <= 0) continue; ctx.save();
      if (t.k === 'lane') { const hw = t.w * 0.3, sh = isShot(t), s0 = sh ? WF.prog(q) : 0, x0 = t.x0 + (t.x1 - t.x0) * s0, y0 = t.y0 + (t.y1 - t.y0) * s0, dx = t.x1 - x0, dy = t.y1 - y0, Ln = Math.hypot(dx, dy) || 1, nx = -dy / Ln * hw, ny = dx / Ln * hw;
        ctx.lineJoin = 'round'; for (const [w, k] of [[4, 0.16], [1.6, 0.75]]) { ctx.strokeStyle = `rgba(${RED},${Math.min(1, k * v * pu).toFixed(3)})`; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0 - nx, y0 - ny); ctx.lineTo(t.x1 - nx, t.y1 - ny); ctx.lineTo(t.x1 + nx, t.y1 + ny); ctx.lineTo(x0 + nx, y0 + ny); ctx.closePath(); ctx.stroke(); } }
      else { const pq = WF.prog(q), w = t.r * pq;   /* 由外往內收：外圈畫一圈寬度＝已填的厚度 */
        if (w > 0.5) { ctx.save(); ctx.translate(t.x, t.y); ctx.scale(1, 0.42); ctx.strokeStyle = `rgba(${RED},${((0.2 + 0.14 * q) * v).toFixed(3)})`; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(0, 0, Math.max(0.5, t.r - w / 2), 0, 6.283); ctx.stroke(); ctx.restore(); }
        for (const [lw, k] of [[4, 0.16], [1.6, 0.8]]) { ctx.strokeStyle = `rgba(${RED},${Math.min(1, k * v * pu).toFixed(3)})`; ctx.lineWidth = lw; ctx.beginPath(); ctx.ellipse(t.x, t.y, t.r, t.r * 0.42, 0, 0, 6.283); ctx.stroke(); } }
      ctx.restore(); }
    /* 安全：藍色柔光圈 */
    for (const t of S) { const v = t._v === undefined ? 1 : t._v; if (t.k === 'circle') safeDraw(ctx, t.x, t.y, t.r, t.r * 0.42, v); } };
  /* r3.885.0：一招好幾下 → 地上該畫什麼形狀。H＝[{t, x, y, r}…]，o.from＝[x,y]（衝刺：從哪裡出發）——一路都打得到的畫長條；跳過去、瞬移過去、從地下鑽出來的只畫落點。
   * 先照時間分波（隔 22 格以上算下一波），每一波挑「蓋得住又不多蓋」的：一個圓 → 一條長條 → 照方向分幾條／照連在一起的分幾塊 → 各畫各的。
   * 回傳 [{ k:'circle', x, y, r, t0, t1, w } | { k:'lane', x0, y0, x1, y1, w, … }]，t0／t1＝第一下、最後一下的時間，w＝第幾波 */
  WF.shape = (H, o) => { const out = [], Q = .42, L = H.map(h => ({ t: h.t, x: h.x, y: h.y / Q, r: h.r })).sort((a, b) => a.t - b.t), wv = []; for (const h of L) { const w = wv[wv.length - 1]; if (w && h.t - w[w.length - 1].t <= 22) w.push(h); else wv.push([h]); }
    const inn = (h, q) => Math.hypot(q.x - h.x, q.y - h.y) + h.r <= q.r * 1.02 + .01;
    const area = G0 => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const h of G0) { x0 = Math.min(x0, h.x - h.r); x1 = Math.max(x1, h.x + h.r); y0 = Math.min(y0, h.y - h.r); y1 = Math.max(y1, h.y + h.r); } const N = 22, dx = (x1 - x0) / N, dy = (y1 - y0) / N; let n = 0; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = x0 + (i + .5) * dx, y = y0 + (j + .5) * dy; for (const h of G0) if ((h.x - x) ** 2 + (h.y - y) ** 2 < h.r * h.r) { n++; break; } } return n * dx * dy; };
    const cir = G0 => { let x = 0, y = 0; for (const h of G0) { x += h.x / G0.length; y += h.y / G0.length; } let R = 0; for (let n = 0, k = .5; n < 24; n++, k *= .86) { let f = null, d = -1; for (const h of G0) { const q = Math.hypot(h.x - x, h.y - y) + h.r; if (q > d) { d = q; f = h; } } R = d; x += (f.x - x) * k * .5; y += (f.y - y) * k * .5; } R = 0; for (const h of G0) R = Math.max(R, Math.hypot(h.x - x, h.y - y) + h.r); return { k: 'circle', x, y, r: R, A: Math.PI * R * R }; };
    const lan = (G0, from) => { let a = G0[0], b = a, dm = -1; const P = from ? G0.concat([{ x: from[0], y: from[1] / Q, r: 0 }]) : G0; for (const p of P) for (const q of P) { const d = Math.hypot(p.x - q.x, p.y - q.y); if (d > dm) { dm = d; a = p; b = q; } } if (dm < .01) return null; if (from && b.r === 0) [a, b] = [b, a]; else if (!from && a.t > b.t) [a, b] = [b, a]; const ux = (b.x - a.x) / dm, uy = (b.y - a.y) / dm; let s0 = 1e9, s1 = -1e9, v0 = 1e9, v1 = -1e9; for (const p of P) { const s = (p.x - a.x) * ux + (p.y - a.y) * uy, v = -(p.x - a.x) * uy + (p.y - a.y) * ux; s0 = Math.min(s0, s - p.r); s1 = Math.max(s1, s + p.r); v0 = Math.min(v0, v - p.r); v1 = Math.max(v1, v + p.r); }
      const vm = (v0 + v1) / 2, R = (v1 - v0) / 2; if (!from) { /* 長條只給「一路打過去」的：越後面的越遠、左右不歪 */ const rm = Math.max(...G0.map(h => h.r)), T = G0.map(h => [(h.x - a.x) * ux + (h.y - a.y) * uy, h.t]).sort((p, q) => p[0] - q[0]); if (R > rm * (G0.length > 4 ? 1.5 : 1.25)) return null; const ox0 = a.x - uy * vm, oy0 = a.y + ux * vm; let bad = 0; for (let i = 1; i < T.length; i++) if (T[i][1] < T[i - 1][1] - 1) bad++; if (o && o.at ? !(Math.abs(-(o.at[0] - ox0) * uy + (o.at[1] / Q - oy0) * ux) < Math.min(rm * .7, .8 * (o.k || 1)) && dm > rm * .6) : bad > T.length * .34) return null; } const ox = a.x - uy * vm, oy = a.y + ux * vm; return { k: 'lane', a: [ox + ux * s0, oy + uy * s0], b: [ox + ux * s1, oy + uy * s1], R, A: (s1 - s0) * R * 2 }; };
    wv.forEach((W0, wi) => { const t0 = W0[0].t, t1 = W0[W0.length - 1].t, F0 = o && o.from, f1 = F0 && W0[0], path = F0 && W0.length > 1 && Math.hypot(f1.x - F0[0], f1.y - F0[1] / Q) - f1.r < .6 * (o.k || 1) && (D9 => D9 > .8 * (o.k || 1) && Math.hypot(f1.x - F0[0], f1.y - F0[1] / Q) < D9 * .62)(Math.max(...W0.map(h => Math.hypot(h.x - F0[0], h.y - F0[1] / Q)))), from = path && !wi ? F0 : null, spot = F0 && !path, put = (G1, s) => { const G0 = W0.filter(h => G1.includes(h) || G1.some(g => inn(h, g))), q = { k: s.k, t0: Math.min(...G0.map(h => h.t)), t1: Math.max(...G0.map(h => h.t)), w: wi, n: G0.length, A: s.A };   /* 被同一塊蓋住的那幾下也算進時間 */ if (s.k === 'circle') Object.assign(q, { x: s.x, y: s.y * Q, r: s.r }); else { const x0 = s.a[0], y0 = s.a[1] * Q, x1 = s.b[0], y1 = s.b[1] * Q, d = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / d, uy = (y1 - y0) / d; Object.assign(q, { x0, y0, x1, y1, w0: 1, lw: s.R * Math.hypot(uy, Q * ux) / .3 }); } out.push(q); };
      /* 完全被大圈蓋住的不算；同一個圓心越來越大的只留最大的 */
      const big = G0 => { const K = []; for (const h of G0.slice().sort((a, b) => b.r - a.r)) if (!K.some(q => inn(h, q))) K.push(h); return K.sort((a, b) => a.t - b.t); }, best = (G0, lim, fr) => { const K = big(G0), U = area(K), c = cir(K), l = spot ? null : lan(K, fr); if (fr && l) return l; if (c.A <= U * (l ? lim : Math.max(lim, 1.9)) && !(l && l.A < c.A * .8)) return c; return l && l.A <= U * lim ? l : null; };
      if (from) { /* 衝刺：路上的用長條；最後那一下特別大（落地爆開）另外一個圓 */ const rs = W0.map(h => h.r).sort((a, b) => a - b), rm = rs[Math.floor((rs.length - 1) / 2)], A = W0.filter(h => h.r <= rm * 1.35), B = W0.filter(h => h.r > rm * 1.35); put(A, lan(A, from)); if (B.length) { const s = best(B, 1.6); if (s) put(B, s); else for (const h of big(B)) put([h], cir([h])); } return; }
      let s = best(W0, 1.45); if (s) { put(W0, s); return; }
      const K = big(W0), T = []; if (o && o.at) { const at = o.at, an = h => Math.atan2(h.y - at[1] / Q, h.x - at[0]), S9 = K.slice().sort((a, b) => an(a) - an(b)); let g = null; for (const h of S9) { if (g && an(h) - an(g[g.length - 1]) < .14) g.push(h); else T.push(g = [h]); } }
      if (T.length > 1 && T.length < K.length && T.every(g => g.length > 1 && (g._s = best(g, 1.5)))) { for (const g of T) put(g, g._s); return; }
      /* 連在一起的分一塊 */ const C = [], seen = new Set(); for (const h of K) { if (seen.has(h)) continue; const g = [h], st = [h]; seen.add(h); while (st.length) { const p = st.pop(); for (const q of K) if (!seen.has(q) && Math.hypot(p.x - q.x, p.y - q.y) < (p.r + q.r) * .8) { seen.add(q); g.push(q); st.push(q); } } C.push(g); }
      for (const g of C) { const s9 = best(g, 1.6); if (s9) put(g, s9); else for (const h of g) put([h], cir([h])); } });
    return out; };
  /* 扇形：一律紅（由中心往外填滿）；場地標記（安全、點火、高處…）：一律藍 */
  { const fan0 = WF.fan; WF.fan = (c, f, r, a0, a1) => fan0(c, f, r, a0, a1, RED); WF.mark = (c, x, y, rx, ry, col, on, label, t) => { if (!on) { safeDraw(c, x, y, rx * 0.45, ry * 0.45, 0.6); return; } safeDraw(c, x, y, rx, ry, 1, label); }; }

  /* r3.363.0：地面層路徑繪製改走 WebGL——頭目 drawUnder（河童淹水、各頭目地面陣）與 drawGround 原本用 2D 路徑填色，
   *  WebGL 開啟時落在上層、蓋住角色（白色半透明方塊）。cap(fn) 期間把路徑／填色指令轉畫到小畫布，遇到貼圖或結束時整張交給 WebGL（保持先後順序） */
  const PC = document.createElement('canvas'), PG = PC.getContext('2d'), FWD = ['beginPath', 'closePath', 'moveTo', 'lineTo', 'arc', 'arcTo', 'ellipse', 'rect', 'roundRect', 'quadraticCurveTo', 'bezierCurveTo', 'fill', 'stroke', 'fillRect', 'strokeRect'];   /* 文字不轉（小畫布解析度低會糊），照舊畫在 2D 層 */
  const ST = ['globalAlpha', 'globalCompositeOperation', 'fillStyle', 'strokeStyle', 'lineWidth', 'lineCap', 'lineJoin', 'font', 'textAlign', 'textBaseline', 'filter'];
  let pf = 1, pDirty = false, capN = 0, PV = null;   /* PV＝遠近鏡頭時小畫布對到的那塊地 { x, y, k（每單位幾像素）, B（鏡頭矩陣） } */
  /* r3.639.0：記錄畫到的範圍（小畫布座標），交給 WebGL 時只裁那一塊上傳（原本整張 506×234 每格上傳 2～3 次） */
  let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9, bFull = false; const bRst = () => { bx0 = by0 = 1e9; bx1 = by1 = -1e9; bFull = false; };
  const PTS = { moveTo: [0], lineTo: [0], quadraticCurveTo: [0, 2], bezierCurveTo: [0, 2, 4], arcTo: [0, 2] };
  function bAdd(k, a) { const m = PG.getTransform(), sc = Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d)), lw = (PG.lineWidth || 1) * sc + 3, pt = (x, y, r) => { if (!isFinite(x) || !isFinite(y)) { bFull = true; return; } const X = m.a * x + m.c * y + m.e, Y = m.b * x + m.d * y + m.f, e = r * sc + lw; if (X - e < bx0) bx0 = X - e; if (Y - e < by0) by0 = Y - e; if (X + e > bx1) bx1 = X + e; if (Y + e > by1) by1 = Y + e; };
    if (k === 'rect' || k === 'fillRect' || k === 'strokeRect' || k === 'roundRect') { const [x, y, w, h] = a; pt(x, y, 0); pt(x + w, y, 0); pt(x, y + h, 0); pt(x + w, y + h, 0); return; }
    if (k === 'arc') { pt(a[0], a[1], a[2]); return; } if (k === 'ellipse') { pt(a[0], a[1], Math.max(a[2], a[3])); return; }
    const P = PTS[k]; if (P) { for (const i of P) pt(a[i], a[i + 1], k === 'arcTo' ? a[4] || 0 : 0); return; }
    if ((k === 'fill' || k === 'stroke') && a.length && typeof a[0] === 'object') bFull = true; }
  const CC = [document.createElement('canvas'), document.createElement('canvas')]; let ccI = 0; for (const c of [PC, OC].concat(CC, WCC)) c.__w = 1;   /* 地面座標的圖：蓋滿畫面時也要照地面變形（56_camera） */
  function pSync(ctx) { const m = ctx.getTransform(); if (PV) { const r = PV.k / PV.B.a; PG.setTransform(m.a * r, m.b * r, m.c * r, m.d * r, (m.e - PV.B.e) * r - PV.x * PV.k, (m.f - PV.B.f) * r - PV.y * PV.k); } else PG.setTransform(m.a * pf, m.b * pf, m.c * pf, m.d * pf, m.e * pf, m.f * pf); for (const k of ST) { const v = ctx[k]; if (PG[k] !== v) PG[k] = v; } const d = ctx.getLineDash(); if (d.length || PG.getLineDash().length) { PG.setLineDash(d); PG.lineDashOffset = ctx.lineDashOffset; } }
  function pFlush(ctx, di) { if (!pDirty) return; pDirty = false; const sv = { a: ctx.globalAlpha, o: ctx.globalCompositeOperation, f: ctx.filter, m: ctx.getTransform() };
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none'; if (PV) ctx.setTransform(PV.B);
    const W = PC.width, H = PC.height, x0 = Math.max(0, Math.floor(bx0)), y0 = Math.max(0, Math.floor(by0)), x1 = Math.min(W, Math.ceil(bx1)), y1 = Math.min(H, Math.ceil(by1)), kx = cv.width / W, ky = cv.height / H, P3 = G.SC.P3, rz0 = PV ? P3.rz : 0, put = (c, sx, sy, w, h) => { if (PV) di.call(ctx, c, sx, sy, w, h, PV.x + x0 / PV.k, PV.y + y0 / PV.k, w / PV.k, h / PV.k); else di.call(ctx, c, sx, sy, w, h, x0 * kx, y0 * ky, w * kx, h * ky); };
    if (PV) P3.rz = 0;   /* 貼地的圖一律照地面換算（就算是在畫某個掉落物的途中送出） */
    if (!bFull && x1 > x0 && y1 > y0 && (x1 - x0) * (y1 - y0) < W * H * 0.6) { const w = x1 - x0, h = y1 - y0, c = CC[ccI = 1 - ccI], cw = Math.min(W, Math.ceil(w / 32) * 32), ch = Math.min(H, Math.ceil(h / 32) * 32);
      if (c.width < cw || c.height < ch || c.width > cw * 2 || c.height > ch * 2) { c.width = cw; c.height = ch; } const g = c.getContext('2d'); g.clearRect(0, 0, w + 1, h + 1); g.drawImage(PC, x0, y0, w, h, 0, 0, w, h);
      put(c, 0, 0, w, h); }
    else if (x1 > x0 && y1 > y0 || bFull) { if (!PV) di.call(ctx, PC, 0, 0, cv.width, cv.height); else di.call(ctx, PC, 0, 0, W, H, PV.x, PV.y, W / PV.k, H / PV.k); }
    if (PV) P3.rz = rz0;
    ctx.setTransform(sv.m); ctx.globalAlpha = sv.a; ctx.globalCompositeOperation = sv.o; ctx.filter = sv.f; PG.setTransform(1, 0, 0, 1, 0, 0); PG.clearRect(0, 0, PC.width, PC.height); bRst(); }
  WF.cap = function (fn) { const ctx = G.ctx; if (capN || !WF.on()) return fn();
    PV = null; pf = Math.min(0.6, Math.sqrt(700000 / (cv.width * cv.height))); let W = Math.max(1, Math.round(cv.width * pf)), H = Math.max(1, Math.round(cv.height * pf));
    if (P3on()) { const V = G.SC.P3.vis(), B = G.SC.P3.B(), w = V[2] - V[0], h = V[3] - V[1], k = Math.min(B.a * pf, Math.sqrt(1100000 / (w * h))); PV = { x: V[0], y: V[1], k, B }; W = Math.ceil(w * k / 32) * 32; H = Math.ceil(h * k / 32) * 32; }
    if (PC.width !== W || PC.height !== H) { PC.width = W; PC.height = H; } else { PG.setTransform(1, 0, 0, 1, 0, 0); PG.clearRect(0, 0, W, H); } bRst();
    const own = {}, di = ctx.drawImage; for (const k of FWD) { own[k] = Object.prototype.hasOwnProperty.call(ctx, k) ? ctx[k] : undefined; const pk = PG[k]; if (typeof pk !== 'function') continue;
      ctx[k] = function () { if (PV) { const m = ctx.getTransform(); if (G.SC.P3.rz || (!m.b && !m.c && !m.e && !m.f && (m.a < PV.B.a * 0.99 || m.a === 1 || Math.abs(m.a * G.SC.P3.Z - PV.B.a) < 1e-4))) {   /* 整片染色（用畫面座標畫的）、已經換到某一排的東西：不再經過地面換算 */
            pFlush(ctx, di); const v = PV; PV = null; try { pSync(ctx); { const qx = PC.width / cv.width, qy = PC.height / cv.height; PG.setTransform(m.a * qx, m.b * qy, m.c * qx, m.d * qy, m.e * qx, m.f * qy); } if (/^(fill|stroke)/.test(k)) pDirty = true; bAdd(k, arguments); const r = pk.apply(PG, arguments); pFlush(ctx, di); return r; } finally { PV = v; } } }
        pSync(ctx); if (/^(fill|stroke)/.test(k)) pDirty = true; bAdd(k, arguments); return pk.apply(PG, arguments); }; }
    const ownDI = Object.prototype.hasOwnProperty.call(ctx, 'drawImage') ? ctx.drawImage : undefined; ctx.drawImage = function () { pFlush(ctx, di); return di.apply(ctx, arguments); };
    capN = 1; try { return fn(); } finally { capN = 0; for (const k of FWD) { if (own[k] === undefined) delete ctx[k]; else ctx[k] = own[k]; } if (ownDI === undefined) delete ctx.drawImage; else ctx.drawImage = ownDI; pFlush(ctx, di); PV = null; } };
  /* r3.360.0：妖怪招式殘留清理——頭目戰結束、換地圖時清掉；平常場上沒有敵人超過 2 秒也清（原本頭目被移走後，地面區／投射物沒人收） */
  G.CLEARFOEFX = function () { const Y = G.YSK, F = G.FOEAI; if (Y) { Y.FXL.length = 0; Y.PRJ.length = 0; Y.ZN.length = 0; } if (F) { F.W.length = 0; F.ORB.length = 0; } if (G.GLR && G.GLR.fxs) { G.GLR.fxs.rings.length = 0; G.GLR.fxs.monoT = 0; } };
  (function hkL() { if (!G.drawLoot || !G.BOSS || !G.BOSS.DEF) return G.WAIT(hkL, 100); const l0 = G.drawLoot; G.drawLoot = function () { const a = arguments, self = this; return WF.cap(() => l0.apply(self, a)); }; })();
  let idleT = 0; (function hkS() { if (!G.UI || !G.UI.step) return G.WAIT(hkS, 100); const us = G.UI.step; G.UI.step = function () { const r = us.apply(this, arguments);
      try { if (G.mode === 'play' && !(G.BOSS && G.BOSS.enc) && !G.E.some(e => e && e.st !== 'dead' && e.hp > 0 && !e.ally)) { if (++idleT === 120) { const Y = G.YSK; if (Y && (Y.ZN.length || Y.PRJ.length)) { Y.ZN.length = 0; Y.PRJ.length = 0; } } } else idleT = 0; } catch (x) {}
      return r; }; })();
  (function hk() { if (!G.drawOni || !G.GLFX) return G.WAIT(hk, 100); const d0 = G.drawOni; G.drawOni = function (e) { const w = e && e._wr;
      if ((!w || G.t - w.t > 1 || e.st !== 'atk') && e && (e._hu || e._lo) && e._fx3 && WF.on() && e.st !== 'dead' && e.hp > 0) { const a9 = arguments, me = this, hv = e._lo === 2, p9 = 0.5 + 0.5 * Math.sin(G.t * (hv ? 0.3 : 0.18) + (e.x || 0)); return G.GLR.rim(G.GLFX.rimSet(e._fx3[0]), hv ? [1, 0.1, 0.08] : [1, 0.36, 0.12], hv ? 0.45 + 0.45 * p9 : 0.25 + 0.3 * p9, () => d0.apply(me, a9)); }   /* r3.885.0：變急的敵人身上一圈會呼吸的光——一般敵人、發怒的頭目橘紅，狂暴的頭目深紅又快 */
      if (!w || G.t - w.t > 1 || !e._fx3 || !WF.on() || e.st !== 'atk') return d0.apply(this, arguments);
      const args = arguments, self = this, white = w.left <= 3, c = white ? [1, 1, 1] : [1, 0.22 + 0.25 * w.q, 0.12], s = white ? 1 : 0.25 + 0.75 * w.q * w.q;
      return G.GLR.rim(G.GLFX.rimSet(e._fx3[0]), c, s, () => d0.apply(self, args)); }; })();
}));
