/* ==========================================================================
 * 神諭之地 重製版 — 117_teppo.js
 * Version : r3.548.0  (2026-12-08)　JS整理④：打刀招式/秘傳/技能資料從80/81/83搬到109；補鐵炮秘傳漏帶的小工具
 * 舊版    : r3.546.0  (2026-12-08)　JS整理②：鐵炮奧義百連發從82搬到117
 * 舊版    : r3.545.0  (2026-12-08)　JS整理①：鐵炮招式/秘傳/技能資料從78/81/83搬到117
 * 舊版    : r3.535.0  (2026-12-06)　和弓/鐵炮不斜射、舊特效不再疊、鐵炮12招重做
 * 舊版    : r3.534.0  (2026-12-06)　鐵炮：秘傳無屬性、奧義分身同主角、鐵砲足輕、常駐大筒
 * 舊版    : r3.533  (2026-12-06)　鐵炮地面燃燒改用野太刀地面火
 * 變更    : r3.82.0 改用現成素材：大筒＝合戰大筒 war_cannon、爆炸＝fx_blast＋fx_crack_glow＋fx_smoke＋fx_debris、焙烙＝fx_bomb、燃燒地帶＝刑部姬地面火帶＋鬼王火堆、
 *                   火龍放射＝酒吞童子烈焰、火車＝酒吞童子酒桶、槍口火光＝fx_muzzle_big；新增 clip（播頭目素材包片段）；燃燒狀態拿掉身上火苗，只留火星（G.FLAMES）。
 *           r3.81.0 新增。鐵砲「殺傷力強大的遠距離＋大範圍清怪」（普攻、奧義百連發不動）。
 *           元件（火藥色 ember）：爆炸 boom（火球＋柔光爆＋火星＋碎石＋揚塵＋焦痕＋黑煙）、彈道 tracer、燃燒地帶 burnZone、
 *             大筒 cannon（召喚砲台：木架＋鐵砲身＋銅箍，開砲後座）、砲彈拋物線 shell、火焰噴流 flame、雷鏈 chain、鉛雨 leadRain、火藥桶 barrel。
 *           技：焙烙火矢（扇形 3/5 顆落地連爆，Lv5 燃燒）、早合連射（5/7 發貫穿彈）、霰彈（120° 扇形 12 顆，Lv3 兩波，Lv5 第三波燃燒）、大筒（召喚大砲連轟 3/4 發，Lv5 最後巨爆）。
 *           特技：托擊（擋下後近距霰彈＋爆炸）、火蓋切（立即打出炸裂彈＋下一發必暴）、早合（裝填＋炸裂彈、3 發免裝填）、退き口（後跳＋扇形散擊＋前方燃燒火藥線）。
 *           秘傳：火龍放射、國崩、鉛雨、雷神筒、火車。身法 12 式：子彈命中小爆炸、散彈多 2 顆。
 * 依賴    : 111_katana_fx（G.KF）、77_moves（c.shoot／muzzle／hit）、78_mv_ranged（鐵砲招式）、83_skills／92_lab（鐵砲技、秘傳 _comp）、81_hiden（MV2.ghostAt）。
 * ========================================================================== */
'use strict';
/* ===== 原 78_mv_ranged.js 的鐵砲段（r3.545 搬入；逐字搬移，載入點從 78 移到這裡，期間沒有任何檔在載入時讀鐵砲招式資料） ===== */
try {
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H, HH = () => G.HERO_H, S = y => G.SC.depth(y); if (!MV2 || !VX) return;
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
    retreat_shot: { n: '退步側射', cat: '起', T: 30, cx: 22, run(c, t) { if (t <= 10) c.move(-0.11, 0); if (t === 3) c.ghost(10); if (t === 9) bullet(c, { m: 1.1 }); } },
    point_shot: { n: '點射', cat: '起', T: 22, cx: 15, run(c, t) { if (t === 5) bullet(c, { m: 1.0, spd: 0.65 }); } },
    aim_shift: { n: '瞄移', cat: '起', T: 30, cx: 22, run(c, t) { if (t === 1) { aimLine(c, 6, 14, '255,70,60'); G.BUFF.add('nextCrit', 100, 300); }
        if (t <= 10) c.move(0, (G.IN.my || 0.6) * 0.06); if (t === 14) bullet(c, { m: 0.6 }); } },
    pressure_shot: { n: '壓制射', cat: '連', T: 34, cx: 26, run(c, t) { if (t === 6 || t === 12 || t === 18) bullet(c, { m: 0.62, ang: (Math.random() - 0.5) * 0.06 }); } },
    focused_shot: { n: '凝射', cat: '連', T: 30, cx: 23, run(c, t) { if (t === 1) aimLine(c, 8, 10, '255,240,200'); if (t === 11) bullet(c, { m: 1.45, spd: 0.8, col: '255,250,230', crit: Math.random() < 0.5, lv: 'mid' }); } },
    close_scatter: { n: '近膛散擊', cat: '連', T: 32, cx: 24, run(c, t) { if (t === 8) { c.muzzle(true); for (let i = 0; i < 7; i++) c.shoot('pellet', loaded({ m: 0.42, ang: (i - 3) * 0.17 + (Math.random() - 0.5) * 0.06, spd: 0.5, range: 3, kb: 0.8 })); casing(c); G.SC.shake = 3; c.move(-0.15, 0); } } },
    ramrod_load: { n: '裝填', cat: '連', T: 30, cx: 22, noHit: 1, run(c, t) { if (t === 2) mark(c); if (t === 8 || t === 14) casing(c); if (t === 18) { H.loaded = 2; VX.glow({ x: c.x + c.f * 0.6 * c.hh, y: c.y, z: 0.6, r: 0.45, col: '255,215,120', life: 14 }); VX.spark({ x: c.x + c.f * 0.6 * c.hh, y: c.y, z: 0.6 * c.hh, n: 6, up: 2, spd: 2, col: '255,225,140' }); } } },
    denial_fire: { n: '火花斷進', cat: '收', T: 34, cx: 28, run(c, t) { if (t === 8) { c.muzzle(true, -0.4); fireLine(c, 3, 120, 0.3); c.hit({ shape: 'line', len: 3.2, w: 0.35, m: 0.8, lv: 'mid', kind: 'shot', col: '255,150,80' }); } } },
    steady_rifle: { n: '穩膛', cat: '收', T: 46, cx: 40, run(c, t) { if (t === 1) { gather(c, 0.62, '255,200,120', 22); aimLine(c, 9, 22, '255,80,60'); }
        if (t === 23) { const p = bullet(c, { m: 2.2, spd: 0.95, range: 9, pierce: 3, lv: 'heavy', big: 1, col: '255,240,200', onHit: (e) => { VX.ring({ x: e.x, y: e.y, r1: 1.1, life: 14, col: '255,200,120' }); VX.smoke({ x: e.x, y: e.y, n: 3, r: 0.18, life: 30 }); } }); G.SC.shake = 5; }
        if (t >= 23 && t <= 28) c.move(-0.04, 0); } },
    rifle_retreat: { n: '退膛', cat: '收', T: 36, cx: 30, inv: 10, run(c, t) { if (t <= 12) c.move(-0.12, 0); if (t === 2) c.ghost(12); if (t === 10) { c.muzzle(true); for (let i = 0; i < 5; i++) c.shoot('pellet', loaded({ m: 0.55, ang: (i - 2) * 0.16, spd: 0.5, range: 3.5, kb: 1 })); casing(c); } } },
    shoulder_guard: { n: '肩架護膛', cat: '架', T: 34, cx: 30, run(c, t) { if (t === 1) VX.glow({ x: c.x + c.f * 0.4 * c.hh, y: c.y, z: 0.6, r: 0.35, col: '220,220,255', life: 10 }); if (t === 20) mark(c); },
      counter(c, e) { mark(c); bullet(c, { m: 1.5, spd: 0.8, big: 1, lv: 'heavy', pierce: 2 }); } },
    stock_deflect: { n: '托擊', cat: '架', T: 28, cx: 22, run(c, t) { if (t <= 6) c.move(0.05, 0);
        if (t === 6) c.slash({ a0: -1.6, a1: 0.9, r: 0.9, w: 0.28, sq: 0.8, rot: 0.2, sw: 4, life: 12, col: '255,215,150', edge: '255,245,220', shat: 4, m: 1.0, lv: 'mid', kind: 'blunt', kb: 1.6, hr: 1.0, arc: 2 }); } }
  });
})();
} catch (e) { console.error('117_teppo 原78鐵砲段', e); }
/* ===== 原 82_ult.js 的鐵砲奧義「百連發」（r3.546 搬入；逐字搬移；必須在下面 83 段之前，維持 MV2.U.teppo 招式順序） ===== */
try {
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H, SC = G.SC, W = G.WPN, HH = () => G.HERO_H, S = y => SC.depth(y); if (!MV2 || !VX) return;
  const TAU = 6.2832, rnd = (a, b) => a + Math.random() * (b - a), big = (c, o) => c.hit(Object.assign({ lv: 'hiden' }, o));
  /* ---------- 鐵砲・百連發：鐵砲隊幻影排成一列（6 人／Lv3 起 8 人），由前到後輪流齊射（釣瓶撃ち）2 輪（Lv3 起 3 輪），硝煙越疊越濃；Lv5 最後全隊一斉射擊 ---------- */
  const hyaku = { n: '百連發', T: 150, run(c, t) { const m = c.a.mvx, lv = m.lv || 1, k = c.hh, n = lv >= 3 ? 8 : 6, R = lv >= 3 ? 3 : 2, T0 = 26, GAP = 30, END = T0 + R * GAP;
      c.a.T = END + (lv >= 5 ? 26 : 10);
      if (!m.g) { MV2.intro(c, '255,170,80', c.a.T); m.g = []; const per = n / 2; for (let i = 0; i < n; i++) { const rank = i < per ? 0 : 1, j = i % per; m.g.push({ x: c.x - c.f * (0.75 + rank * 0.7 + (j % 2) * 0.12) * k, y: c.y + (j - (per - 1) / 2) * 0.55 * k + rank * 0.25 * k, i }); } }   // 兩列橫隊排在主角身後
      if (t === 8) { m.fr = G.heroFrame && G.heroFrame(); m.u = W.unit && W.unit(); m.g.forEach((g, i) => phantom(c, g, 8 + i * 2, END + 8 - (8 + i * 2), m)); }
      for (let r = 0; r < R; r++) { const t0 = T0 + r * GAP; if (t === t0) { c.muzzle(true, 0); const SF = G.SLASHFX; if (SF && SF.ready()) { SF.rFire({ name: 'normal_1' }); SF.rShot(c, 'bullet', { m: 0.5, spd: 0.85, range: 9, lv: 'heavy' }, 0); } else c.shoot('bullet', { m: 0.5, spd: 0.85, range: 9, lv: 'heavy', col: '255,210,120' }); G.SC.shake = 4; }
        m.g.forEach((g, i) => { if (t === t0 + 2 + i * 2) volley(c, g, lv >= 3 ? 0.6 : 0.5); }); }
      if (t % 10 === 0 && t > T0 && t < END) VX.smoke({ x: c.x + c.f * 1.0 * k, y: c.y + rnd(-0.6, 0.6) * k, z: 0.55 * k, n: 2, vx: c.f * 0.3, r: 0.3, life: 80, a: 0.3, col: '150,142,135' });
      if (lv >= 5 && t === END + 8) { c.muzzle(true, 0); m.g.forEach(g => volley(c, g, 0, 1)); G.SC.shake = 9;   // r3.88.0：拿掉最後的橫向光束與白閃
        big(c, { shape: 'line', x: c.x, y: c.y, len: 10, w: 2.6, m: 2.5, kind: 'shot', kb: 2.5 }); } } };
  /* 幻影鐵砲手：主角的瞄準姿勢（半透明＋橘光），到時淡出 */
  function phantom(c, g, t0, life, m) { const f = c.f; VX.glow({ x: g.x, y: g.y, z: 0.6, r: 0.5, col: '255,170,80', life: 10 });
    VX.custom((o, ctx) => { const u = m.u, fr = m.fr; if (!u || !fr) return; const s = S(g.y), a = Math.min(1, o.t / 6) * Math.min(1, (o.life - o.t) / 10), sc = HH() * s / ((u.refH) || 130) * W.actK(c.a.name);
      ctx.save(); const eg = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, 0.5 * HH() * s); eg.addColorStop(0, 'rgba(0,0,0,' + 0.3 * a + ')'); eg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = eg; ctx.beginPath(); ctx.ellipse(g.x, g.y, 0.5 * HH() * s, 0.16 * HH() * s, 0, 0, TAU); ctx.fill();
      G.ANIM.draw(u, fr, g.x, g.y, sc, f < 0, a); ctx.restore(); }, life, 'o'); }   /* r3.534：分身與主角同樣外觀（不透明、無橘光） */
  function volley(c, g, m, quiet) { const k = HH() * S(g.y), x = g.x + c.f * 0.95 * k, SF = G.SLASHFX;
    if (SF && SF.gShot && SF.ready()) { SF.gFire(x, g.y - 0.6 * k, c.f, m ? 0 : 2); if (m) SF.gShot(x, g.y, 0.6 * k, c.f, 0, { spd: 0.85, range: 9, onHit: e => { G.damageOni(e, m * c.mul, true); G.WPN.gainProf(1); } }); return; }   /* r3.534：與主角普攻同一套槍口／子彈效果 */
    VX.spr({ n: 'fx_tier_teppo_master', x: x + c.f * 0.35 * k, y: g.y, z: 0.6, w: 1.1, flip: c.f < 0, life: 14 }); if (!quiet) VX.smoke({ x, y: g.y, z: 0.6 * k, n: 2, vx: c.f * 0.6, r: 0.16, life: 60, a: 0.35 });
    if (m) VX.shot({ k: 'bullet', x, y: g.y, z: 0.6 * k, vx: c.f * 0.85 * k, vy: 0, range: 9 * k, col: '255,200,110', onHit: e => { G.damageOni(e, m * c.mul, true); VX.impact(e, 'heavy', 'shot'); G.WPN.gainProf(1); } }); }
  MV2.U.teppo = { ultimate_hyakuren: hyaku };
})();
} catch (e) { console.error('117_teppo 原82百連發段', e); }
/* ===== 原 81_hiden.js 的鐵砲秘傳段（r3.545 搬入；逐字搬移；intro/fall 用 81 匯出的同一個函式） ===== */
try {
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H, SC = G.SC, HH = () => G.HERO_H, S = y => SC.depth(y); if (!MV2 || !VX) return;
  const TAU = 6.2832, rnd = (a, b) => a + Math.random() * (b - a);
  const intro = MV2.intro, fall = MV2.fall, big = (c, o) => c.hit(Object.assign({ lv: 'hiden' }, o));
  const ghostAt = MV2.ghostAt;   /* r3.548：補上 81 的 clone 小工具（r3.545 搬移時漏帶；三段撃・極 第 4 格用到） */
  function clone(c, x, y, face, life, col) { ghostAt(x, y, face, life); VX.glow({ x, y, z: 0.6, r: 0.7, col, life: Math.min(life, 18) }); }
  const D = {};
  const TF = '255,160,70';
  D.teppo = [
    { id: 't_karyu', n: '破陣連轟', seq: ['pressure_shot', 'close_scatter', 'steady_rifle'], hint: '壓制，散擊，穩膛', clip: 'ultimate_hyakuren_basic', T: 70,
      run(c, t) { if (t === 1) intro(c, TF, 70); if (t >= 6 && t <= 20 && t % 3 === 0) { c.muzzle(true, (Math.random() - 0.5) * 0.3); }
        if (t === 22) { const x0 = c.x + c.f * 0.95 * c.hh, y0 = c.y, f = c.f, k = c.hh, hd = tt => tt <= 0 ? [x0, y0, 0.62 * k] : [x0 + f * Math.min(1, tt / 30) * 5 * k, y0, (0.7 + Math.sin(tt * 0.3) * 0.35) * k];   // r3.36.0：火龍改光龍（龍身跟龍頭路徑）
          VX.spr({ n: 'fx_tier_teppo_master', x: x0 + f * 0.4 * k, y: y0, z: 0.62, w: 1.6, flip: f < 0, life: 18 });
          MV2.dragon(hd, { life: 50, len: 14, w: 0.42, pal: 'fire', fade: 36, step: (o, t) => { const hx = hd(t)[0]; if (t % 4 === 0 && t < 32) { VX.spark({ x: hx, y: y0, z: 0.6 * k, n: 4, spd: 3, col: '255,180,90' }); big(c, { shape: 'circle', x: hx, y: y0, r: 1.0, m: 0.8, kind: 'shot', lv: 'heavy', col: TF, skip: o.hit = o.hit || [] }).forEach(e => o.hit.push(e)); }
            if (t === 31) { VX.spr({ u: 'p_ibaraki_fx', n: 'flame_drop', x: hx, y: y0, w: 2.6, life: 24 }); VX.glow({ x: hx, y: y0, z: 0.6, r: 1.6, col: TF, life: 14 }); VX.ring({ x: hx, y: y0, r1: 2.2, life: 18, col: '255,200,120', lw: 0.12 }); VX.smoke({ x: hx, y: y0, n: 8, r: 0.25, life: 50, a: 0.45, col: '90,80,75' }); big(c, { shape: 'circle', x: hx, y: y0, r: 2.6, m: 1.6, kind: 'shot', kb: 2 }); VX.flash(2); G.SC.shake = 8; } } }); } } },
    { id: 't_sandan', n: '三段撃・極', seq: ['point_shot', 'focused_shot', 'steady_rifle'], hint: '點，凝，穩', clip: 'skill_rensha_master', T: 60,
      run(c, t) { if (t === 1) intro(c, TF, 60); const k = c.hh, P = [[-0.4, -0.45], [-0.4, 0.45], [0, 0]]; if (t === 4) P.slice(0, 2).forEach(([dx, dy]) => clone(c, c.x + c.f * dx * k, c.y + dy * k, c.f, 46, TF));
        [10, 24, 38].forEach(f0 => P.forEach(([dx, dy], i) => { if (t === f0 + i * 3) { const x = c.x + c.f * (dx + 0.95) * k, y = c.y + dy * k; VX.glow({ x, y, z: 0.62, r: 0.45, col: '255,190,90', life: 6 }); VX.smoke({ x, y, z: 0.62 * k, n: 3, vx: c.f * 0.8, r: 0.14, life: 50, a: 0.45 });
            VX.shot({ k: 'bullet', x, y, z: 0.62 * k, vx: c.f * 0.8 * k, vy: 0, range: 9 * k, col: '255,200,110', onHit: e => { G.damageOni(e, 0.4 * c.mul, true); VX.impact(e, 'heavy', 'shot'); } }); } }));
        if (t === 48) { VX.flash(1); G.SC.shake = 5; } } },
    { id: 't_namari', n: '鉛雨', seq: ['ramrod_load', 'close_scatter', 'rifle_retreat'], hint: '裝填，散擊，退膛', clip: 'special_scatterback', T: 64,
      run(c, t) { if (t === 1) intro(c, TF, 64); if (t === 8) { c.muzzle(true, 1.2); for (let i = 0; i < 6; i++) VX.thrust({ x: c.x, y: c.y, face: c.f, len: 5, w: 0.05, cy: 0.7, ang: -1.35 + i * 0.05, ext: 2, life: 10, col: '255,200,110', edge: '255,250,230', lines: 0 }); }
        if (t >= 20 && t < 56 && t % 2 === 0) { const es = G.E.filter(e => e.st !== 'dead' && e.hp > 0 && Math.hypot(e.x - H.x, (e.y - H.y) * 1.6) < 5 * c.hh), e = es.length && Math.random() < 0.6 ? es[Math.floor(Math.random() * es.length)] : null, [x, y] = e ? [e.x + rnd(-0.3, 0.3) * c.hh, e.y] : [c.x + c.f * rnd(0.8, 4.5) * c.hh, c.y + rnd(-0.9, 0.9) * c.hh]; fall(c, x, y, { col: '255,200,110', h: 4, dx: -c.f * 0.4, life: 8, len: 1.0, w: 2, r: 0.6, m: 0.3 }); if (t % 6 === 0) VX.spark({ x, y, z: 2, n: 4, up: 2, spd: 3, col: '255,210,140' }); } } },
    { id: 't_raitou', n: '貫天筒', seq: ['aim_shift', 'ramrod_load', 'steady_rifle'], hint: '瞄移，裝填，穩膛', clip: 'skill_sogeki_master', T: 54,
      run(c, t) { if (t === 1) intro(c, '190,210,255', 54); if (t > 2 && t < 22 && t % 2 === 0) VX.bolt({ x0: c.x, y0: c.y - 0.6 * c.hh, x1: c.x + c.f * 0.95 * c.hh, y1: c.y - (0.6 + rnd(-0.1, 0.1)) * c.hh, life: 4, w: 2, br: 0 });
        if (t === 24) { const x0 = c.x + c.f * 0.95 * c.hh, x1 = c.x + c.f * 9 * c.hh, y = c.y - 0.62 * c.hh; VX.bolt({ x0, y0: y, x1, y1: y, life: 16, w: 6, br: 4 }); VX.glow({ x: x0, y: c.y, z: 0.62, r: 0.8, col: '200,220,255', life: 10 });
          const hs = big(c, { shape: 'line', len: 9, w: 0.45, m: 2.0, kind: 'shot', stun: 60, col: '190,210,255' }); let prev = hs[0]; for (let j = 0; j < 3 && prev; j++) { const nx = G.E.find(e => e.st !== 'dead' && e.hp > 0 && !hs.includes(e) && Math.hypot(e.x - prev.x, e.y - prev.y) < 3 * c.hh); if (!nx) break; hs.push(nx); const p0 = prev; c.later(4 + j * 4, () => { VX.bolt({ x0: p0.x, y0: p0.y - 0.5 * c.hh, x1: nx.x, y1: nx.y - 0.5 * c.hh, life: 10, w: 3 }); G.damageOni(nx, 0.6 * c.mul, true); VX.impact(nx, 'heavy', 'shot', undefined, '190,210,255'); }); prev = nx; }
          VX.flash(2); G.SC.shake = 7; } } },
    { id: 't_horoku', n: '焙烙連爆', seq: ['stock_deflect', 'close_scatter', 'denial_fire'], hint: '托擊，散擊，斷進', clip: 'skill_horoku_master', T: 70,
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
  const MV2 = G.MV2, VX = G.VX, H = G.H, SC = G.SC, HH = () => G.HERO_H, S = y => SC.depth(y); if (!MV2 || !VX) return;
  const TAU = 6.2832, rnd = (a, b) => a + Math.random() * (b - a), LV = c => c.a.mvx.lv || 1, BF = G.BUFF;
  const mark = c => { c.a.mvx.hit = 1; };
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
  const MV2 = G.MV2, VX = G.VX, H = G.H, SC = G.SC, W = G.WPN, HH = () => G.HERO_H, S = y => SC.depth(y), TAU = 6.2832, rnd = (a, b) => a + Math.random() * (b - a);
  if (!MV2 || !VX) return;
  const KF = () => G.KF, E = fn => G.KF.use('ember', fn), K = y => HH() * S(y), cl = (v, a, b) => v < a ? a : v > b ? b : v, eo3 = t => 1 - Math.pow(1 - t, 3), isT = () => W.curId() === 'teppo';
  const P = () => G.KF.PAL.ember, rgba = (c, a) => 'rgba(' + c + ',' + (a < 0 ? 0 : a > 1 ? 1 : a).toFixed(3) + ')';
  let skT = -1e9, pre = 0; const hitT = (c, o) => { skT = G.t; return c.hit(o); }; const LV = c => c.a.mvx.lv || 1, mk = c => { c.a.mvx.hit = 1; MV2.onHit(c.a); };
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
  const FD = '70,16,6', FR = '214,60,14', FO = '255,138,36', FY = '255,222,130', FW = '255,250,232', SMK = '46,40,38';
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
  function fireball(x, y, R, o) { o = o || {}; const big = R >= 1.4, N = big ? 11 : R >= 0.9 ? 7 : 5, life = big ? 50 : 34, B = [], F = []; for (let i = 0; i < N; i++) { const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * 0.34; B.push([Math.cos(a) * r, Math.sin(a) * r * 0.7 - 0.1, rnd(0.3, 0.46), rnd(0, 6), rnd(0.7, 1.3)]); }
    for (let i = 0; i < (big ? 12 : 7); i++) F.push([rnd(-Math.PI, 0) * 1.1 + 0.15, rnd(0.6, 1.3), rnd(0.5, 1)]);
    E(() => { KF().add(life, 'o', (ctx, u) => { const k = K(y), S0 = R * k * 0.62, q = u / life, cy = y - S0 * 0.5;
        for (const b of B) { const g = eo3(Math.min(1, u / (9 * b[4]))), r = S0 * b[2] * (0.55 + 1.2 * g) * (1 + q * 0.6), bx = x + b[0] * S0 * (0.6 + 1.3 * g), by = cy + b[1] * S0 * (0.6 + 1.2 * g) - q * q * S0 * 1.7 * b[4], sm = Math.min(1, Math.max(0, (u - 5 * b[4]) / 9)), al = q < 0.5 ? 1 : Math.max(0, 1 - (q - 0.5) / 0.5);
          if (sm > 0) blob(ctx, bx, by, r * 1.1, '74,66,60', 0.2 * sm * al, 0.5); }   /* 黑煙在底層 */
        for (const b of B) { const g = eo3(Math.min(1, u / (9 * b[4]))), r = S0 * b[2] * (0.55 + 1.2 * g), bx = x + b[0] * S0 * (0.6 + 1.3 * g), by = cy + b[1] * S0 * (0.6 + 1.2 * g) - q * q * S0 * 1.2 * b[4], hot = Math.max(0, 1 - u / (13 * b[4])); if (hot > 0) blob(ctx, bx, by, r * 1.2, '150,40,10', 0.75 * hot, 0.6); }   /* 暗紅底：亮背景上也有火的體積 */
        ctx.globalCompositeOperation = 'lighter';
        for (const b of B) { const g = eo3(Math.min(1, u / (9 * b[4]))), r = S0 * b[2] * (0.55 + 1.2 * g), bx = x + b[0] * S0 * (0.6 + 1.3 * g), by = cy + b[1] * S0 * (0.6 + 1.2 * g) - q * q * S0 * 1.2 * b[4], hot = Math.max(0, 1 - u / (13 * b[4]));
          if (hot > 0) { blob(ctx, bx, by, r * 1.25, FR, 0.42 * hot, 0.45); blob(ctx, bx, by, r * 0.9, FO, 0.4 * hot, 0.45); blob(ctx, bx, by, r * 0.5, FY, 0.4 * hot, 0.4); } }
        if (u < 4) blob(ctx, x, cy, S0 * (0.45 + u * 0.1), FW, 0.9 * (1 - u / 4), 0.3);
        ctx.globalCompositeOperation = 'source-over';
        if (u < 12) { const a = 1 - u / 12, e = eo3(u / 12); ctx.lineCap = 'round'; for (const f of F) { const d0 = S0 * (0.4 + 1.0 * e) * f[1], d1 = d0 + S0 * 0.3 * f[2] * a, cx = Math.cos(f[0]), sy = Math.sin(f[0]) * 0.8; ctx.strokeStyle = rgba(FY, a); ctx.lineWidth = Math.max(1, k * 0.016); ctx.beginPath(); ctx.moveTo(x + cx * d0, cy + sy * d0); ctx.lineTo(x + cx * d1, cy + sy * d1); ctx.stroke(); } } });   /* 破片火線 */
      if (!o.noScorch) scorch(x, y, R * 0.55, big ? 260 : 150);
      KF().puff(x, y, 0.6 + R * 0.6); KF().light(x, y, R * 1.3, 18, 0.6, 0.5); KF().embers(x, y, 0.3, 3 + Math.round(R * 4), { sp: 0.9 + R * 0.35, life: 34 }); }); }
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
  function tracer(p, w) { E(() => KF().add(200, 'o', (ctx) => { if (p.dead) return; const k = K(p.y), d = Math.sign(p.vx) || 1, a = Math.atan2(p.vy || 0, Math.abs(p.vx) || 1) * d, L = k * 0.9, C = P(); ctx.translate(p.x, p.y - p.z); ctx.scale(d, 1); ctx.rotate(d > 0 ? a : -a);
      ctx.globalCompositeOperation = 'screen'; KF().spr(ctx, C.T.gm, -L * 0.4, 0, L * 1.2, k * 0.14 * (w || 1), 0.55); ctx.globalCompositeOperation = 'source-over';
      const g = ctx.createLinearGradient(-L, 0, 0, 0); g.addColorStop(0, rgba(C.mid, 0)); g.addColorStop(1, rgba(C.lite, 0.95)); ctx.fillStyle = g; const hw = k * 0.022 * (w || 1); ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(0, -hw); ctx.quadraticCurveTo(hw * 2, 0, 0, hw); ctx.closePath(); ctx.fill(); },
      (o) => { if (p.dead) o.t = o.life; })); }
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
  (function b2() { if (!VX.burn2) return setTimeout(b2, 50); const b0 = VX.burn2; VX.burn2 = function (o) { if (isT() && G.t <= denT) return {}; if (isT() && H.act) { fireField(o.x, o.y, (o.r || 1) * 0.8, o.life || 120); return {}; } return b0.apply(this, arguments); }; })();   /* 其他地面火也換成同一套 */
  /* ==================== 技・特技 ==================== */
  const RL = c => Math.max(6, Math.round(c.a.T * 0.35));
  const DU = {
    skill_horoku: { n: '焙烙火矢', run(c, t) { const lv = LV(c), n = lv >= 3 ? 5 : 3; if (t !== RL(c)) return; const k = c.hh, a0 = c.f > 0 ? 0 : Math.PI, sp = lv >= 3 ? 0.75 : 0.45, e0 = near(c, 6, 1)[0], dd = e0 && (e0.x - c.x) * c.f > 0 ? Math.min(3.4, Math.max(1.6, Math.abs(e0.x - c.x) / k)) : 2.6;   // r3.532：改為朝前方扇形拋出，落點對準前方敵人距離
        for (let i = 0; i < n; i++) { const an = a0 + (n > 1 ? (i / (n - 1) - 0.5) * 2 * sp : 0) * c.f + rnd(-0.06, 0.06), d = dd + rnd(-0.2, 0.2); let tx = c.x + Math.cos(an) * d * k, ty = c.y + Math.sin(an) * d * k * 0.5; if (!SC.walkable(tx, ty)) { tx = c.x + Math.cos(an) * d * k * 0.55; ty = c.y + Math.sin(an) * d * k * 0.28; }
          c.later(i * 2, () => lob(c, tx, ty, 14, 1.25, 1.4, lv >= 5 ? 2 : 1)); } } },
    skill_rensha: { n: '早合連射', run(c, t) { const lv = LV(c), n = lv >= 3 ? 7 : 5, a = RL(c); c.a.T = Math.max(c.a.T, a + n * 4 + 10);
        for (let i = 0; i < n; i++) if (t === a + i * 4) { const last = i === n - 1; pierceShot(c, { m: 0.7, ang: rnd(-0.025, 0.025), spd: 1.1, range: 10, lv: last ? 'heavy' : 'mid', big: last, kb: last && lv >= 5 ? 1.5 : 0.2 }); if (i % 2 === 0) smoke(c.x + c.f * 0.9 * c.hh, c.y, 1, 0.12, 0.3); } } },
    skill_sandan: { n: '霰彈', run(c, t) { const lv = LV(c), a = RL(c), waves = lv >= 5 ? 3 : lv >= 3 ? 2 : 1; c.a.T = Math.max(c.a.T, a + waves * 10 + 10);
        const bs = c.a.mvx.bs = c.a.mvx.bs || new Set(); for (let w = 0; w < waves; w++) if (t === a + w * 10) { pellets(c, 12, 2.1, { m: 0.38, range: 4, kb: 1, onHit: w === 2 ? (e => { if (bs.has(e) || bs.size >= 4) return; bs.add(e); burnZone(c, e.x, e.y, 0.6, 90, 0.08); }) : undefined }); c.move(-0.12, 0); E(() => KF().burst(c.x + c.f * 1.0 * c.hh, c.y, 0.6, 2.2, c.f > 0 ? 0 : Math.PI)); } } },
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
  const shot = (c, x, y, up, zoom, Tn) => { G.CAMFOCUS = { x, y: y - up * c.hh, until: G.t + Tn }; G.CAMZOOM = { k: zoom, until: G.t + Tn }; };
  const cinit = (c, Tn, dim) => { const m = c.a.mvx; if (m.cin) return false; m.cin = 1; VX.dim(Tn, dim); return true; };
  const shk = n => { SC.shake = Math.max(SC.shake || 0, n); }, hstop = n => { G.hitstop = Math.max(G.hitstop || 0, n); };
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
    if (t === r3) { const [tx, ty] = ahead(c, 5), fly = 14 + Math.round(Math.abs(tx - c.x) / k); c.a.T = Math.max(c.a.T, r3 + 12 + fly + 44); shot(c, c.x - c.f * 0.6 * k, c.y, 0.7, 1.15, 12);   /* 大筒特寫 */
      c.later(12, () => { shot(c, (c.x + tx) / 2, ty, 1.6, 2.2, fly + 70); shk(9); hstop(3); });
      c.later(12 + fly, () => { VX.flash && VX.flash(3); hstop(8); shk(16); mushroom(tx, ty, 3.0, 80); E(() => { KF().crack && KF().crack(tx, ty, 3.2, 120, true); for (let i = 0; i < 10; i++) { const an = i / 10 * TAU; KF().puff(tx + Math.cos(an) * 2.6 * k, ty + Math.sin(an) * 1.1 * k, 2.0); } KF().rocks && KF().rocks(tx, ty, 22, 2.8); }); }); } };
  /* 鉛雨：朝天齊射（鏡頭上抬）→ 天上一片火點 → 鉛彈像暴雨斜落，彈著的塵柱與火花鋪滿落點 */
  HT.t_namari.f = function (c, t, C) { const [r1, r2, r3] = C.rel, k = c.hh;
    if (cinit(c, c.a.T + 130, 0.9)) shot(c, c.x + c.f * 1.4 * k, c.y, 0.8, 1.35, r3);
    HT0.t_namari(c, t, C);
    if (t === r3) { const [px, py] = ahead(c, 3.5); c.a.T = Math.max(c.a.T, r3 + 100); shot(c, c.x + c.f * 0.6 * k, c.y, 2.6, 1.6, 12); shk(8); hstop(3);
      const p = muzP(c); for (let i = 0; i < 7; i++) c.later(i, () => E(() => KF().qi({ x: p[0] + c.f * i * 0.05 * k, y: c.y, z: p[2] + 1.2, ang: -1.4 + rnd(-0.12, 0.12), len: 3.2, w: 0.07, dur: 2, life: 10, motes: 1 })));
      c.later(5, () => skyDots(c, px, py, 16, 2.6)); c.later(10, () => { shot(c, (c.x + px) / 2, py, 1.8, 2.15, 110); leadStreaks(c, px, py, 2.6, 90); });
      c.later(100, () => { shk(9); E(() => KF().puff(px, py, 3)); }); } };
  /* 雷神筒：槍身纏電蓄力（鏡頭貼近）→ 一道粗雷光貫穿整個畫面 → 連鎖跳電 → 中雷者頭上再落一道雷 */
  HT.t_raitou.f = function (c, t, C) { const [r1, r2, r3] = C.rel, k = c.hh;
    if (cinit(c, c.a.T + 60, 0.92)) shot(c, c.x + c.f * 0.5 * k, c.y, 0.7, 1.12, r3 - 4);
    if (t > r1 && t < r3 && t % 3 === 0) { const p = muzP(c); KF().use('moon', () => KF().bolt(p[0] + rnd(-0.7, 0.2) * k * c.f, c.y - (p[2] + rnd(-0.3, 0.3)) * k, p[0] + rnd(-0.2, 0.3) * k * c.f, c.y - (p[2] + rnd(-0.25, 0.25)) * k, 5, 1.6, 1)); if (t % 9 === 0) shk(2); }   /* 槍身纏電 */
    if (t === r3 - 4) shot(c, c.x + c.f * 4.2 * k, c.y, 0.8, 2.25, 70);
    HT0.t_raitou(c, t, C);
    if (t === r3) { c.a.T = Math.max(c.a.T, r3 + 40); VX.flash && VX.flash(2); hstop(7); shk(14); const p = muzP(c), y0 = c.y - p[2] * k, es = G.E.filter(e => e.st !== 'dead' && (e.x - c.x) * c.f > 0 && Math.abs(e.x - c.x) < 8.5 * k && Math.abs(e.y - c.y) < 1.2 * k);
      KF().use('moon', () => { for (let i = 0; i < 3; i++) KF().bolt(p[0], y0 + (i - 1) * 0.1 * k, p[0] + c.f * 11 * k, y0 + (i - 1) * 0.16 * k, 16, 7, 3); KF().add(14, 'o', (ctx, u) => { const kk = K(c.y), a = 1 - u / 14, w = (0.26 - u * 0.012) * kk, Cm = KF().PAL.moon, x1 = p[0] + c.f * 11 * kk; ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(0, y0 - w, 0, y0 + w); g.addColorStop(0, rgba(Cm.mid, 0)); g.addColorStop(0.5, rgba('255,255,255', 0.95 * a)); g.addColorStop(1, rgba(Cm.mid, 0)); ctx.fillStyle = g; ctx.fillRect(Math.min(p[0], x1), y0 - w, Math.abs(x1 - p[0]), w * 2); }); });   /* 雷光束 */
      es.slice(0, 6).forEach((e, i) => c.later(16 + i * 3, () => { if (e.st === 'dead') return; const ke = K(e.y); KF().use('moon', () => { KF().bolt(e.x + rnd(-0.5, 0.5) * ke, e.y - 6.5 * ke, e.x, e.y - 0.3 * ke, 14, 5, 2); KF().light(e.x, e.y, 1.2, 14, 0.7, 0.6); KF().puff(e.x, e.y, 0.9); }); shk(6); })); } };   /* 落雷（演出） */
  /* 火車：三顆點燃的火藥桶滾成火輪，沿路留下火路，撞進妖怪群連環爆（鏡頭先對準滾動的方向） */
  HT.t_horoku.f = function (c, t, C) { const [r1, r2, r3] = C.rel, k = c.hh;
    if (cinit(c, c.a.T + 110, 0.9)) shot(c, c.x + c.f * 1.6 * k, c.y, 0.7, 1.35, r3);
    HT0.t_horoku(c, t, C);
    if (t === r3) { c.a.T = Math.max(c.a.T, r3 + 60); shot(c, c.x + c.f * 2.8 * k, c.y, 0.9, 2.1, 90); shk(6);
      [-0.38, 0, 0.38].forEach((a, i) => { const x0 = c.x + c.f * 0.5 * k, y0 = c.y, f = c.f; for (let j = 1; j <= 9; j += 2) c.later(i * 3 + j * 3, () => { const d = 4.5 * k * j / 9.4, x = x0 + f * Math.cos(a) * d, y = y0 + Math.sin(a) * d * 0.5; fireField(x, y, 0.34, 110 - j * 3); E(() => KF().add(10, 'o', (ctx, u) => { const kk = K(y); tongue(ctx, x, y - 0.1 * kk, 0.7 * kk, 0.2 * kk, j * 1.3 + i, 1 - u / 10); })); });   /* 火輪與火路 */
        c.later(i * 3 + 28, () => { hstop(i === 2 ? 8 : 4); shk(i === 2 ? 15 : 10); if (i === 2) VX.flash && VX.flash(2); }); }); } };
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
  const SKN = { skill_horoku: ['焙烙火矢', '朝前方扇形拋出焙烙，落地爆炸並留下燃燒 2 秒', '3 → 5 顆，扇形加寬', '燃燒範圍加大、延長到 3 秒'], skill_rensha: ['早合連射', '快速連發貫穿彈，每發打穿一列', '5 → 7 發', '最後一發擊退'],
    skill_sandan: ['霰彈', '前方 120° 扇形 12 顆鉛彈', '兩波', '第三波燃燒'], skill_sogeki: ['大筒', '身後召喚大砲朝敵群連轟', '3 → 4 發', '最後一發巨爆'],
    special_guardshot: ['托擊', '以槍托擋下，近距霰彈反擊', '擋下時回 10 氣力', '反擊附帶爆炸'], special_precision: ['火蓋切', '立即打出炸裂彈，下一發暴擊率上升', '+50% → +80%', '暴擊傷害 +50%'],
    special_reloadshot: ['早合', '裝填時打出炸裂彈，之後 3 發免裝填', '裝填時間 −30%', '炸裂範圍加大'], special_scatterback: ['退き口', '後跳扇形散擊，前方留下燃燒火藥線', '散彈 +2', '後撤無敵'] };
  let named = 0;
  function rename() { const L = W.LIST && W.LIST.find(w => w.id === 'teppo'); if (!L) return; for (const s of L.sk) { const v = SKN[s.id]; if (v) { s.n = v[0]; s.d = v[1]; s.d3 = v[2]; s.d5 = v[3]; } } const D9 = MV2.D.teppo; if (D9 && D9.stock_deflect) D9.stock_deflect.n = '槍托反擊'; if (L.mv) for (const q of L.mv) if (q.id === 'stock_deflect') q.n = '槍托反擊';   /* 跟特技「托擊」區分 */ named = 1; }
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
