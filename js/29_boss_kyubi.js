/* ==========================================================================
 * 神諭之地 重製版 — 29_boss_kyubi.js
 * Version : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.838.0  (2026-12-24)　劇情模式特效全面換新：頭目 98、劍豪對決、龍篇、夥伴 8、一般妖怪改用天下爭霸同一套特效；裝備技 29 招照說明修正效果並換新特效；裝備技頁補說明、圖示、強度
 * 舊版    : r3.762.0  (2026-12-15)　殺生石：最近的淨化樁標「往這裡」＋腳邊箭頭、進圈改「已入圈」；頭目卡提示列（殺生石倒數、狐火護盾還能擋幾下）
 * 舊版    : r3.619  (2026-12-10)　頭目特效第五批：白九尾、綿津見、大禍津日、雷獸王、鬼王；所有頭目普攻特效加強
 * 舊版    : r3.582.0  (2026-12-09)　原招特效大小逐一對照判定範圍放大（fxK）
 * 舊版    : r3.580.0  (2026-12-09)　樣本：普攻九尾短鞭、跳撲近身、爆發（遠近型：狐火→跳撲→迴旋鞭）、喘息依難度；反震＝咒陣結界
 * 變更    : r3.10.0 主角參照改為 G.BTGT（頭目依仇恨鎖定主角或夥伴；範圍招兩者都會判定）。
 * 變更    : r3.8.4 新增。第三章頭目「白九尾」（第三章頭目地圖 W_R03_07；原設定 W_R03_05 非本作頭目圖），P3 原圖（面向右，四足狐身）。
 *           ‧ 尾巴是獨立圖層：九條 → 血量 <66% 剩六條 → <33% 剩三條（換階不恢復）；分身數＝尾數 ÷3。
 *           ‧ 招式：狐火／九尾鞭／九尾連鞭／天狐光／幻影分身／狐火結界／魅惑／必殺・殺生石／無間・玉藻前九重。
 *           ‧ 分身：只有本體有倒影、分身不顯示血條；打中本體＝分身全散，打錯分身＝0.25 秒後爆炸。
 *           ‧ 原圖修正：奔跑第 3 格、掃尾第 3 格內含兩隻狐（切格錯誤）→ 奔跑刪該格、掃尾改用前一格。
 * 依賴    : 26_boss（G.BOSS.reg／api 與掛勾）、03_actors（hurtHero）。
 * ========================================================================== */
'use strict';
(function () {
  const B = G.BOSS; if (!B) return;
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { play, sc, fx, lane, circle, inLane, inCircle, hit, walkTo, S, rnd, sgn, begin, end, TK, HH } = B.api;
  const N = 'kyubi', U = () => A.get('b_kyubi');
  const mouth = e => [e.x + e.face * HH() * e.size * 0.42 * SC.depth(e.y), e.y - HH() * e.size * 0.6 * SC.depth(e.y)];
  const tails = e => e.enc.v.tails;
  const real = enc => enc.units[0];
  const smoke = (e, x, y) => B.mf(e, 'smoke', { x, y }) || fx(e, N + '_clone_smoke', x, y, { s: sc(e) * 1.1, nat: 1 });
  /* r3.294.0 人形法術：特效片段在 b_kyubi_h（kh_*，已縮 0.42，與人物同比例 → 畫的倍率＝sc(e)） */
  const HU = () => A.get('b_kyubi_h');
  const tip = e => [e.x + e.face * 117 * sc(e), 129 * sc(e)];   // 揮扇第 13 格扇尖（相對腳底）
  const seg = (r, a, ms) => { let t = ms; for (let i = a; i < a + 4; i++) { t -= r.f[i][6]; if (t < 0) return r.f[i]; } return r.f[a + 3]; };   // 起／收段（各 4 格）
  const segD = (r, a) => r.f.slice(a, a + 4).reduce((s, f) => s + f[6], 0);
  const ffire = (e, x, y, vx, vy, o) => e.enc.v.proj.push(Object.assign({ e, x, y, vx, vy, t: 0, life: S(1.6), hit: 0, fake: !!(o && o.fake) }, o || {})) && boltVf(e.enc.v.proj[e.enc.v.proj.length - 1]);

  /* ================= 招式畫面（B.mf 呼叫；圖用 431 特效庫，狐火一律青藍 ghost）=================
   * X.wr(o.r)＝剛好蓋滿紅圈的寬；X.L 等級：1 第一階段、2 第二階段起、3 修羅與無間。人形的火柱、龍捲、護盾、狐靈沿用原本的圖，只加外圍 */
  const VF = {
    /* 起手：狐火往嘴邊（人形＝扇尖）聚 */
    pre(X, o) { X.gather('b.flame', 6 + X.L * 2, o.t || 36, 1.5, { p: 'ghost' }); X.g('P24', X.s.x, X.s.y, 2.6, { p: 'ghost', life: (o.t || 36) + 6, spin: 0.012, flat: 0.45, a: 0.9 }); },
    /* 尾巴展開（鞭擊類的起手）：畫在身後 */
    tails(X, o) { X.b('bTails', X.x(-0.35), X.s.y, 2.5, { life: o.t || 40, s0: 0.35, sd: 14, lp: 9, zy: -4, a: 0.95 }); },
    /* 狐火：每顆自己帶火尾；出手噴一圈火 */
    muzzle(X, o) { X.c('FI3', o.x, o.y, 1.1, { p: 'ghost', life: 20, s0: 0.4 }); X.bits('b.flame', o.x, o.y, 8, { p: 'ghost', sp: 3.4, up: 0.5, g: -0.5 }); X.shake(2); },
    bolt(X, o) { X.c('FI1', 0, 0, o.w || 1.15, { p: 'ghost', life: o.life, s0: 0.5, fo: 8, a: o.a || 1, gl: 0.25, at: o.at, f: o.f }); },
    spark(X, o) { X.c('b.flame', o.x + X.rnd(-0.06, 0.06) * X.h, o.y + X.rnd(-0.16, 0.16) * X.h, X.rnd(0.16, 0.3), { p: 'ghost', life: 15, s0: 1, grow: -0.7, fo: 11, a: (o.a || 1) * 0.8, rot: X.rnd(-0.5, 0.5), vy: -0.5 }); },
    burst(X, o) { X.c('FI3', o.x, o.y - 0.5 * X.h, 1.5, { p: 'ghost', life: 20, s0: 0.4 }); X.bits('b.flame', o.x, o.y - 0.5 * X.h, 6, { p: 'ghost', sp: 3.4, up: 0.8, g: -0.4 }); X.shake(3); },
    /* 九尾鞭：白尾由上往下掃、第二條反向補上；二階多一條、修羅沿弧線燒起狐火 */
    whip(X, o) { const W = X.wr(o.r), y0 = o.y - 0.55 * X.h; X.c('bWhip', o.x, y0, W * 0.95, { life: 26, wipe: 'x', wd: 6, s0: 1, gl: 0.25 }); X.c('bWhip', o.x, y0, W * 0.85, { life: 24, wt: 4, sy: -1, wipe: 'x', wd: 6, s0: 1, a: 0.9 }); X.b('eTail', o.x, o.y, W * 0.8, { life: 34, wt: 2, a: 0.85 });
      X.at(5, () => { X.c('hHit', o.x + X.f * 0.5 * X.h, y0, 1.5, { life: 15 }); X.bits('b.flame', o.x, y0, 8, { p: 'ghost', sp: 3.6, up: 0.6, g: -0.3 }); X.shake(5); }); if (X.L > 1) X.c('bFox', o.x, y0 - 0.25 * X.h, W * 0.95, { life: 24, wt: 7, s0: 0.6 });
      if (X.L > 2) for (let i = 0; i < 6; i++) { const a = -1.2 + i * 0.48; X.b('FI4', o.x + X.f * Math.cos(a) * o.r * 0.7 * X.h, o.y + Math.sin(a) * o.r * 0.36 * X.h, 1.2, { p: 'ghost', life: 40, wt: 5 + i * 2 }); } },
    /* 天狐光：嘴前光球越聚越大 → 狐火光束貫穿整條紅線，盡頭爆開；修羅光束加粗 */
    charge(X, o) { X.c('b.ball', 0, 0, 0.95, { p: 'star', life: o.t, s0: 0.15, sd: o.t, fo: 3, gl: 0.4, at: o.at }); X.c('WM7', 0, 0, 1.5, { p: 'ghost', life: o.t, s0: 0.2, sd: o.t, fo: 3, spin: 0.05, at: o.at }); X.gather('b.star', 8 + X.L * 3, o.t, 1.7, { p: 'star' }); },
    beam(X, o) { const D = Math.hypot(o.x1 - o.x, o.y1 - o.y) / (X.h * X.zz), rot = Math.atan2(o.y1 - o.y, Math.abs(o.x1 - o.x) || 1), k = X.L > 2 ? 1.4 : X.L > 1 ? 1.2 : 1, a = o.fake ? 0.4 : 1, B9 = { an: 'l', f: o.x1 >= o.x ? 1 : -1, rot, a };
      X.c('fBeam', o.x, o.y, D * 1.06, Object.assign({ rc: 'ghost', life: o.life + 12, lp: 4, s0: 1, wipe: 'x', wd: 5, sy: 0.78 * k, fo: 14, gl: 0.35 }, B9)); X.c('fBeam', o.x, o.y, D * 1.02, Object.assign({ rc: 'snow', life: o.life + 8, lp: 3, s0: 1, wipe: 'x', wd: 4, sy: 0.4 * k, fo: 10, gl: 0.6 }, B9));
      X.c('b.ball', o.x, o.y, 0.8 * k, { p: 'ghost', life: o.life + 4, a: a * 0.95, s0: 0.6, fo: 8, gl: 0.5 }); X.c('lStar', o.x, o.y, 1.7 * k, { rc: 'ghost', life: o.life, a: a * 0.8, fo: 10 });
      if (o.fake) return; for (let i = 0; i < Math.floor(o.life / 9); i++) X.at(4 + i * 9, () => { const u = X.rnd(0.2, 0.95), ux = o.x + (o.x1 - o.x) * u, uy = o.y + (o.y1 - o.y) * u; X.bits('b.flame', ux, uy, 3, { p: 'ghost', sp: 3, g: 0, up: 0.4 }); X.c('FI3', o.x1, o.y1, 1.8 * k, { p: 'ghost', life: 18, rot: X.rnd(0, 6), s0: 0.5 }); X.g('WI6', ux, uy + 0.5 * X.h, 1.6, { p: 'dust', life: 18, a: 0.5, f: B9.f, flat: 0.6 }); X.shake(4); }); X.shake(7); },
    /* 分身換位的煙＋狐火；分身爆炸 */
    smoke(X, o) { for (let i = 0; i < 3; i++) X.c(i % 2 ? 'tpE1' : 'tpA2', o.x + (i - 1) * 0.42 * X.h, o.y - (i === 1 ? 1.0 : 0.5) * X.h, 1.5, { p: 'silver', life: 42, wt: i * 2, s0: 0.4, sd: 12, grow: 0.4, fo: 20 }); X.c('SP3', o.x, o.y - 0.8 * X.h, 1.2, { p: 'ghost', life: 34, vy: -0.7, s0: 0.5, a: 0.85 }); X.bits('b.flame', o.x, o.y - 0.5 * X.h, 7, { p: 'ghost', sp: 2.2, up: 1, g: -0.6 }); },
    boom(X, o) { const W = X.wr(o.r); X.c('FI3', o.x, o.y - 0.45 * X.h, W * 0.85, { p: 'ghost', life: 28, s0: 0.35 }); X.b('FI6', o.x, o.y, W * 0.9, { p: 'ghost', life: 40, wt: 3 }); X.g('ngB2', o.x, o.y, W, { p: 'ghost', life: 26, s0: 0.3, sd: 12, flat: 0.45 }); X.shake(6); },
    /* 狐火結界：八朵直立的狐火繞身往外擴 */
    ring(X, o) { for (let i = 0; i < 8; i++) X.b(i % 2 ? 'FI4' : 'FI8', 0, 0, 0.95, { p: 'ghost', life: o.life, fi: 10, fo: 16, s0: 0.4, sd: 14, zy: 2, gl: 0.15, at: t => o.at(i, t) }); X.g('MA3', X.s.x, X.s.y, 3.2, { p: 'ghost', life: 60, flat: 1, a: 0.9 }); },
    /* 魅惑：粉紅法陣鋪滿紅圈，花瓣一圈圈往外飄 */
    charm(X, o) { const W = X.wr(o.r); X.g('P24', o.x, o.y, W * 0.98, { p: 'rose', life: 80, spin: 0.01, flat: 0.45, s0: 0.3, sd: 16 }); X.g('MA6', o.x, o.y, W * 0.6, { p: 'rose', life: 74, spin: -0.04, flat: 0.45, s0: 0.3, sd: 16, a: 0.75 });
      for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; X.c('aPet', o.x, o.y, 1.15, { life: 66, wt: 3 + i * 2, f: Math.cos(a) < 0 ? -1 : 1, s0: 0.4, a: 0.95, at: t => { const q = o.r * (0.25 + 0.6 * Math.min(1, t / 46)), b = a + t * 0.012; return [o.x + Math.cos(b) * q * X.h, o.y - 0.4 * X.h + Math.sin(b) * q * 0.42 * X.h]; } }); } X.bits('ktU07', o.x, o.y - 0.6 * X.h, 14, { p: 'rose', sp: 5, up: 0.8, g: 0.5, sz: 2.4, lf: 1.8 }); },
    charmed(X, o) { X.bits('ktU07', o.x, o.y - 0.7 * X.h, 1, { p: 'rose', sp: 1.2, up: 0.8, g: 0.3, sz: 1.8 }); },
    /* 殺生石：石頭砸下、毒煙從石縫往外湧，全場起霧；躲進樁裡的人外面罩一層光 */
    stone(X, o) { X.b('hImp', o.x, o.y, 3.0, { life: 38 }); X.g('eCrk', o.x, o.y, 3.0, { life: 150, fo: 40 }); X.g('dShock', o.x, o.y, 3.4, { life: 50, s0: 0.3, sd: 14 }); X.shake(9); for (let i = 0; i < 9; i++) X.c('oSleep', o.x, o.y - 0.4 * X.h, 1.5, { life: 54, wt: 14 + i * 9, s0: 0.35, sd: 24, a: 0.8, grow: 0.7, fo: 26, f: i % 2 ? 1 : -1, vx: (i % 2 ? 1 : -1) * X.rnd(0.6, 1.8), vy: -X.rnd(0.1, 0.7) }); X.c('dRoar', o.x, o.y - 0.6 * X.h, 2.7, { life: 118, spin: 0.05, s0: 0.3, sd: 60, a: 0.85, fo: 14 }); },
    mist(X, o) { for (let i = 0; i < 9; i++) { const x = o.x + (i % 3 - 1) * 3.0 * X.h + X.rnd(-0.6, 0.6) * X.h, y = o.y + (Math.floor(i / 3) - 1) * 0.9 * X.h; X.c(i % 2 ? 'dMist' : 'oSleep', x, y - 0.5 * X.h, 3.3, { life: o.life, wt: i * 2, a: 0.62, fi: 14, fo: 30, s0: 0.7, sd: 26, grow: 0.15, vx: X.rnd(-0.6, 0.6), f: i % 2 ? 1 : -1 }); } },
    ward(X, o) { X.b('uBarr', o.x, o.y, X.wr(o.r) * 1.06, { life: o.life, s0: 0.5, sd: 8, gl: 0.35 }); X.g('ngB2', o.x, o.y, X.wr(o.r), { p: 'holy', life: o.life, flat: 0.45 }); },
    /* 人形：火柱外圍的地火、扇尖聚火 */
    fan(X, o) { X.c('WM7', o.x, o.y, 0.8, { p: 'ghost', life: o.t, s0: 0.2, sd: o.t, spin: 0.06, fo: 4 }); X.gather('b.flame', 7, o.t, 1.3, { p: 'ghost' }); },
    pil(X, o) { const W = X.wr(o.r); X.b('FI5', o.x, o.y, W * 1.0, { p: 'ghost', life: 44 }); X.g('eCrk', o.x, o.y, W * 0.8, { life: 70 }); X.bits('b.flame', o.x, o.y - 0.4 * X.h, 9, { p: 'ghost', sp: 3.2, up: 2.4, g: -0.4 }); if (X.L > 2) for (const d of [-1, 1]) X.b('FI4', o.x + d * o.r * 0.8 * X.h, o.y, 1.5, { p: 'ghost', life: 40, wt: 4 }); },
    /* 震開：狐火法陣炸開，九條尾巴往外一甩 */
    shock(X, o) { const W = X.wr(o.r); X.g('P24', o.x, o.y, W, { p: 'ghost', life: 46, s0: 0.3, sd: 10, flat: 0.45 }); X.g('ngB2', o.x, o.y, W * 1.05, { p: 'ghost', life: 28, s0: 0.25, sd: 14, flat: 0.45 }); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; X.b('FI4', o.x + Math.cos(a) * o.r * 0.72 * X.h, o.y + Math.sin(a) * o.r * 0.33 * X.h, 1.35, { p: 'ghost', life: 34, wt: 2 + i % 3 }); } X.c('bWhip', o.x, o.y - 0.5 * X.h, W * 0.8, { life: 22, spin: 0.2 }); X.bits('b.flame', o.x, o.y - 0.5 * X.h, 12, { p: 'ghost', sp: 5, g: -0.2 }); },
    /* 普攻、撲擊落地、爆發開場 */
    jab(X, o) { const W = X.wr(o.r) * 0.92, y0 = o.y - 0.55 * X.h; X.b('bTails', X.x(-0.35), X.s.y, 2.0, { life: 26, s0: 0.6, zy: -4 }); X.c('bWhip', o.x, y0, W, { life: 22, wipe: 'x', wd: 5, s0: 1, sy: o.i % 2 ? -1 : 1, gl: 0.2 }); X.at(3, () => X.bits('b.flame', o.x, y0, 5, { p: 'ghost', sp: 3, g: -0.3 })); if (o.last) X.at(3, () => { X.c('FI3', o.x + X.f * 0.3 * X.h, y0, 1.7, { p: 'ghost', life: 20 }); X.shake(4); }); },
    land(X, o) { X.b('bLand', o.x, o.y, 2.2, { life: 26 }); X.c('bNail', o.x + X.f * 0.5 * X.h, o.y - 0.5 * X.h, 1.9, { life: 20, s0: 0.7, gl: 0.2 }); X.dust(o.x, o.y, 1.8); X.bits('b.flame', o.x, o.y - 0.3 * X.h, 6, { p: 'ghost', sp: 3 }); },
    cue(X) { X.b('bTails', X.x(-0.35), X.s.y, 3.0, { life: 54, s0: 0.3, sd: 14, lp: 9, zy: -4 }); X.b('FI6', X.s.x, X.s.y, 2.6, { p: 'ghost', life: 46 }); X.c('SP3', X.s.x, X.y(1.1), 2.2, { p: 'ghost', life: 46, vy: -0.6 }); }
  };
  const mf = (e, k, o) => B.mf(e, k, o);
  /* 飛行中的狐火：圖跟著 p 走（p 結束或打中就收掉） */
  const boltVf = p => { const a = p.fake ? 0.45 : 1; p.vf = mf(p.e, 'bolt', { life: p.life, w: p.hb ? 1.5 : 1.35, a, f: p.vx < 0 ? -1 : 1, at: () => (p.t >= p.life || p.hit ? null : [p.x, p.y - (p.hb ? p.h : HH() * 0.5), Math.atan2(p.vy, Math.abs(p.vx) || 1)]) }); };

  /* ---------- 招式 ---------- */
  const MV = {
    /* 狐火：預兆 0.7s（扇形紅線）→ 本體 5 發扇形、分身各 3 發 → 收招 0.6s */
    fire: { go(e, m) { e.face = sgn(H.x - e.x); play(e, 'cast'); m.ang = Math.atan2((H.y - e.y) * 1.6, H.x - e.x); m.n = e.clone ? 3 : 5;
        for (let i = 0; i < m.n; i++) { const a = m.ang + (i - (m.n - 1) / 2) * 0.22, L = HH() * 6; lane(e.x, e.y, e.x + Math.cos(a) * L, e.y + Math.sin(a) * L / 1.6, HH() * 0.32, S(0.7), '240,170,120'); } if (!e.clone) mf(e, 'pre', { t: S(0.65) }); },
      step(e, m) { if (m.t < S(0.7)) { e.at = Math.min(e.at, 380); return false; }
        if (m.t === S(0.7)) { e.at = 420; { const [mx, my] = mouth(e); if (!e.clone) mf(e, 'muzzle', { x: mx, y: my }); } for (let i = 0; i < m.n; i++) { const a = m.ang + (i - (m.n - 1) / 2) * 0.22; ffire(e, e.x, e.y, Math.cos(a) * 5.2, Math.sin(a) * 5.2 / 1.6, { fake: e.clone && e.enc.v.tama }); } }
        return m.t > S(0.7) + S(0.6); } },
    /* r3.580.0：普攻（九尾短鞭，無地面警示）／跳撲近身／爆發（遠近型：狐火 → 跳撲 → 短鞭） */
    tail: { go() {}, step: (e, m) => B.kit.melee(e, m, { an: 'whip', off: 0.9, r: 1.7, part: 'SL2', P: ['#5aa0ff', '#dcebff', '#0c1a34'], m: 0.9, w: 2.4 }) },
    pounce: { go() {}, step: (e, m) => B.kit.close(e, m, { an: 'run', jump: 1, at: 0.32, max: 3.6, then: 'tail' }) },
    kburst: { go(e, m) { B.kit.burstCue(e, '白九尾　連擊！'); m.i = 0; m.sub = { t: 0 }; MV.fire.go(e, m.sub); },
      step(e, m) { if (m.i === 0) { m.sub.t++; if (m.sub.t < S(0.7) - 1 && m.t % 3 === 0) m.sub.t++; if (!MV.fire.step(e, m.sub)) return false; m.i = 1; m.sub = { t: 0 }; return false; }   /* 狐火預兆縮成約 0.5 秒 */
        if (m.i === 1) { m.sub.t++; const r = B.kit.close(e, m.sub, { an: 'run', jump: 1, at: 0.2, max: 4, then: '__x' }); if (e.mv && e.mv.k === '__x') { e.mv = m; m.i = 2; m.sub = { t: 0 }; } return false; }
        m.sub.t++; if (!B.kit.melee(e, m.sub, { an: 'whip', off: 0.9, r: 1.8, part: 'SL4', P: ['#5aa0ff', '#dcebff', '#0c1a34'], m: 1.1, w: 2.8, n: 2, kb: 1.6 })) return false; B.kit.breach(e, 1.8); return true; } },
    /* 九尾鞭：預兆 0.7s（前方半圓）→ 0.25s 後掃尾（判定一次）→ 收招 0.3s */
    whip: { go(e, m) { e.face = sgn(H.x - e.x); play(e, 'whip'); m.tl = m.tl || 0.7; circle(e.x + e.face * HH() * 0.9, e.y, HH() * 1.8, S(m.tl)); mf(e, 'tails', { t: S(m.tl) + 26 }); },
      step(e, m) { const T = S(m.tl);
        if (m.t < T) { e.at = Math.min(e.at, 130); return false; }
        if (m.t === T) e.at = 140;
        if (m.t === T + S(0.25)) { if (!mf(e, 'whip', { x: e.x + e.face * HH() * 0.9, y: e.y, r: 1.8 })) fx(e, N + '_whip_arc', e.x + e.face * HH() * 0.9, e.y, { s: sc(e) * 1.5, nat: 1 }); if (!e.fakeHit && inCircle(e.x + e.face * HH() * 0.9, e.y, HH() * 1.8)) hit(e, 1.3); }
        return m.t > T + S(0.25) + S(m.rec || 0.3); } },
    /* 九尾連鞭（二階）：鞭 → 快鞭 → 鞭（預兆 0.7／0.5／0.5s，快鞭收招 0.15s） */
    whip3: { go(e, m) { m.i = 0; m.sub = { t: 0, tl: 0.7 }; MV.whip.go(e, m.sub); },
      step(e, m) { m.sub.t++; if (!MV.whip.step(e, m.sub)) return false; if (++m.i >= 3) return true; m.sub = { t: 0, tl: 0.5, rec: m.i === 1 ? 0.15 : 0.3 }; MV.whip.go(e, m.sub); return false; } },
    /* 天狐光：預兆 0.95s（直線）→ 口部光束 0.9s（判定一次）→ 收招 1.0s */
    beam: { go(e, m) { e.face = sgn(H.x - e.x); play(e, 'beam'); const [mx] = mouth(e); m.x0 = mx; m.y0 = e.y;
        let dx = H.x - mx, dy = H.y - e.y; const d = Math.hypot(dx, dy) || 1; dx /= d; dy = Math.max(-0.35, Math.min(0.35, dy / d)); dx = e.face * Math.max(0.5, Math.abs(dx)); const n = Math.hypot(dx, dy); dx /= n; dy /= n;   // 只朝面向那側、上下最多約 20°
        m.L = HH() * (m.len || 8.5); m.x1 = mx + dx * m.L; m.y1 = e.y + dy * m.L; m.tl = m.tl || 0.95;
        lane(m.x0, m.y0, m.x1, m.y1, HH() * 0.55, S(m.tl), m.fake ? '230,60,40' : '230,60,40'); mf(e, 'charge', { t: S(m.tl), at: () => mouth(e) }); },
      step(e, m) { const T = S(m.tl), Bm = S(m.dur || 0.9);
        if (m.t < T) { e.at = Math.min(e.at, 400); return false; }
        if (m.t < T + Bm) { e.at = 520; if (m.t === T) { const [mx, my] = mouth(e); e.enc.v.beams.push({ e, x: mx, y: my, x1: m.x1, y1: m.y1 - (e.y - my), t: 0, life: Bm, fake: m.fake, vf: mf(e, 'beam', { x: mx, y: my, x1: m.x1, y1: m.y1 - HH() * 0.45, life: Bm, fake: m.fake }) }); }
          if (!m.fake && !m.hit && m.t > T + 4 && inLane(m.x0, m.y0, m.x1, m.y1, HH() * 0.55)) m.hit = hit(e, 1.6); return false; }
        return m.t > T + Bm + S(m.after || 1.0); } },
    /* 幻影分身：嘯聲 0.6s → 煙霧換位，分身數＝尾數÷3，持續 14s，分身每 1.6s 放狐火 */
    clone: { go(e, m) { play(e, 'cast'); },
      step(e, m) { if (m.t === S(0.6)) spawnClones(e.enc, Math.max(1, tails(e) / 3), S(14)); return m.t > S(0.9); } },
    /* 狐火結界（二階）：預兆 0.8s → 八枚狐火繞身擴張（半徑 0.6→2.9 身，4s） */
    ring: { go(e, m) { play(e, 'cast'); circle(e.x, e.y, HH() * 2.9, S(0.8), '240,170,120'); mf(e, 'pre', { t: S(0.75) }); },
      step(e, m) { if (m.t < S(0.8)) { e.at = Math.min(e.at, 380); return false; }
        if (m.t === S(0.8)) { const r = e.enc.v.ring = { e, t: 0, life: S(4), hitT: 0 }; r.vf = mf(e, 'ring', { life: S(4), at: i => { if (e.enc.v.ring !== r) return null; const R = HH() * (0.6 + Math.min(2.3, r.t / 60 * 0.78)), a = r.t * 0.05 + i * Math.PI / 4; return [e.x + Math.cos(a) * R, e.y + Math.sin(a) * R * 0.45]; } }); }
        return m.t > S(0.8) + S(0.6); } },
    /* 魅惑（二階）：長嘯預兆 0.8s（大圈）→ 圈內 2 秒移動減半、粉色花瓣（不反轉方向） → 收招 0.5s */
    charm: { go(e, m) { play(e, 'howl'); circle(e.x, e.y, HH() * 3.2, S(0.8), '240,120,200'); },
      step(e, m) { if (m.t === S(0.8)) { if (!mf(e, 'charm', { x: e.x, y: e.y, r: 3.2 })) fx(e, N + '_charm_motes', e.x, e.y - HH() * 0.4, { s: sc(e) * 2.2, nat: 1 }); if (inCircle(e.x, e.y, HH() * 3.2)) { e.enc.v.charm = S(2); G.UI.toast('被魅惑了！移動變慢'); } }
        return m.t > S(0.8) + S(0.5); } },
    /* 必殺・殺生石（三階）：長嘯 → 殺生石落地、三根淨化樁亮起 → 毒霧 2s 後覆蓋全場 2.6s；站在樁旁（半徑 0.9 身）才安全 */
    ult: { go(e, m) { play(e, 'howl'); const v = e.enc.v, c = [e.x - e.face * HH() * 1.2, e.y]; v.stone = { x: c[0], y: c[1], t: 0 }; mf(e, 'stone', { x: c[0], y: c[1] });
        v.stakes = []; for (let i = 0; i < 3; i++) { const p = SC.randSpot('open', null, v.stakes.map(s => [s.x, s.y]).concat([[H.x, H.y]]), HH() * 2.2) || [H.x + (i - 1) * HH() * 3, H.y]; v.stakes.push({ x: p[0], y: p[1], t: 0 }); }
        G.UI.banner('必殺・殺生石', '毒霧要來了——躲進淨化樁的光圈！'); },
      step(e, m) { const v = e.enc.v;
        if (m.t === S(2.0)) { v.mist = { t: 0, life: S(2.6), vf: mf(e, 'mist', { x: H.x, y: H.y, life: S(2.5) }) }; for (const s of v.stakes) mf(e, 'ward', { x: s.x, y: s.y, r: 0.9, life: S(2.5) }); }
        if (m.t === S(2.25)) { const safe = v.stakes.some(s => Math.hypot(H.x - s.x, (H.y - s.y) * 1.6) < HH() * 0.9); if (!safe) hit(e, 2.2); else G.UI.toast('淨化樁擋住了毒霧'); if (!v.mist || !v.mist.vf) for (const s of v.stakes) fx(e, N + '_ward_glow', s.x, s.y - HH() * 0.3, { s: sc(e), nat: 1 }); }
        if (m.t > S(2.0 + 2.6)) { v.stone = null; v.stakes = []; return m.t > S(5.2); } return false; },
      stop(e) { const v = e.enc.v; v.stone = null; v.stakes = []; v.mist = null; } },
    /* 無間・玉藻前九重（四階）：沒有分身就先叫 2 隻 → 狐火 → 鞭 → 天狐光 → 全部分身＋本體同時光束（只有本體是真的） */
    tamamo: { go(e, m) { m.i = 0; const v = e.enc.v; if (!v.clones.length) spawnClones(e.enc, 2, S(20)); v.tama = 1; m.sub = null; G.UI.banner('玉藻前・九重', '真身只有一隻——看倒影'); },
      step(e, m) { const v = e.enc.v, seq = v.human ? ['hbolt', 'pillar', 'hbolt', 'cp'] : ['fire', 'whip', 'beam', 'cb'];
        if (!m.sub) { const k = seq[m.i]; if (!k) { v.tama = 0; return true; } m.sub = { t: 0, k };
          if (k === 'cb') { m.sub.tl = 0.8; for (const c of v.clones) if (c.st !== 'dead') { if (c.mv) end(c); begin(c, 'beam', { tl: 0.8, len: 7.8, dur: 0.6, fake: 1, after: 0.2 }); } Object.assign(m.sub, { tl: 0.8, len: 7.8, dur: 0.6, after: 1.4 }); MV.beam.go(e, m.sub); }
          else if (k === 'cp') { for (const c of v.clones) if (c.st !== 'dead') { if (c.mv) end(c); begin(c, 'pillar', { fake: 1 }); } MV.pillar.go(e, m.sub); }
          else { if (k === 'beam') Object.assign(m.sub, { tl: 0.7 }); if (k !== 'beam') m.sub.tl = 0.55; MV[k].go(e, m.sub); } return false; }
        m.sub.t++; if ((m.sub.k === 'cb' ? MV.beam : m.sub.k === 'cp' ? MV.pillar : MV[m.sub.k]).step(e, m.sub)) { m.sub = null; m.i++; } return false; },
      stop(e) { e.enc.v.tama = 0; } },
    /* r3.294.0 狐火彈（人形）：扇尖聚火、預兆 0.6s（直線）→ 出手射出（二階起三發扇形）；命中播爆炸 */
    hbolt: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'cast'); m.n = e.clone ? 1 : tails(e) <= 6 ? 3 : 1;
        const [tx] = tip(e); m.ang = Math.atan2((H.y - e.y) * 1.6, H.x - tx); if (Math.cos(m.ang) * e.face < 0.4) m.ang = e.face > 0 ? Math.max(-1.16, Math.min(1.16, m.ang)) : (m.ang > 0 ? Math.max(1.98, m.ang) : Math.min(-1.98, m.ang));
        for (let i = 0; i < m.n; i++) { const a = m.ang + (i - (m.n - 1) / 2) * 0.24, L = HH() * 7; lane(tx, e.y, tx + Math.cos(a) * L, e.y + Math.sin(a) * L / 1.6, HH() * 0.3, S(0.6), '255,150,90'); } },
      step(e, m) { const T = S(0.6);
        if (m.t === S(0.22)) { const [tx, th] = tip(e); fx(e, 'kh_charge', tx, e.y - th); mf(e, 'fan', { x: tx, y: e.y - th, t: S(0.4) }); }
        if (m.t < T) { e.at = Math.min(e.at, 300); return false; }
        if (m.t === T + 5) { const [tx, th] = tip(e), v = 1950 * 0.42 * sc(e) / 60; if (!e.clone) mf(e, 'muzzle', { x: tx, y: e.y - th });
          for (let i = 0; i < m.n; i++) { const a = m.ang + (i - (m.n - 1) / 2) * 0.24; ffire(e, tx, e.y, Math.cos(a) * v, Math.sin(a) * v / 1.6, { hb: 1, h: th, fake: e.clone && e.enc.v.tama }); } }
        return m.t > T + S(0.55); } },
    /* r3.294.0 地湧狐火（人形）：目標腳下法陣＋紅圈 0.8s → 火柱＋貼地震波（判定一次）；二階起三處接連噴發 */
    pillar: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'cast'); const n = !m.fake && tails(e) <= 6 ? 3 : 1, o = m.fake ? rnd(-1.6, 1.6) * HH() : 0;
        m.p = []; for (let i = 0; i < n; i++) { const dx = i === 0 ? o : (i === 1 ? -1 : 1) * HH() * 1.5, p = (SC.snap && SC.snap(H.x + dx, H.y, 'open', 120)) || [H.x + dx, H.y]; m.p.push({ x: p[0], y: p[1], d: i * S(0.22) }); } },
      step(e, m) { const W = S(0.8);
        for (const p of m.p) { const t = m.t - p.d;
          if (t === 0) { circle(p.x, p.y, HH() * 0.85, W, '255,150,90'); fx(e, 'kh_sigil', p.x, p.y, { life: W }); }
          if (t === W) { fx(e, 'kh_pillar', p.x, p.y); if (!m.fake) mf(e, 'pil', { x: p.x, y: p.y, r: 0.85 }); if (!m.fake && B.pillarFx) B.pillarFx(p.x, p.y, 2.6, ['#35b4ff', '#e4f8ff', '#14303e']); }   /* r3.619.0：狐火柱（藍色高火柱） */
          if (t === W + 4) { fx(e, 'kh_burst', p.x, p.y); SC.shake = Math.max(SC.shake || 0, 3); }
          if (t === W + 5 && !m.fake && inCircle(p.x, p.y, HH() * 0.85)) hit(e, 1.4); }
        if (m.t < S(0.45)) e.at = Math.min(e.at, 300);
        return m.t > m.p[m.p.length - 1].d + W + S(0.55); } },
    /* r3.294.0 大型狐火龍捲（人形二階）：落點紅圈 0.6s → 龍捲 4.5s 緩慢追人、每 0.6s 捲一次、外緣火刃，靠近會被吸 */
    vortex: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'cast'); const p = (SC.snap && SC.snap(H.x, H.y, 'open', 160)) || [H.x, H.y]; m.x = p[0]; m.y = p[1]; circle(m.x, m.y, HH() * 0.8, S(0.6), '255,150,90'); },
      step(e, m) { if (m.t < S(0.36)) e.at = Math.min(e.at, 300);
        if (m.t === S(0.6)) e.enc.v.vort = { e, x: m.x, y: m.y, t: 0, life: S(4.5), hitT: S(0.3), shT: 0 };
        return m.t > S(1.0); } },
    /* r3.294.0 狐火護盾（人形二階）：0.19s 由腳往上包覆 → 擋 3 下或 6 秒後消散 */
    shield: { go(e, m) { play(e, 'cast'); },
      step(e, m) { if (m.t === S(0.19)) { e.enc.v.sh = { t: 0, life: S(6), hp: 3, rel: -1 }; G.UI.toast('狐火護盾——打三下就會碎'); } return m.t > S(0.86); } },
    /* r3.292.0 召喚狐靈（人形）：揮扇 → 0.31s 開召喚門 → 0.63s 狐靈現身（2 隻；只剩三尾時 3 隻） */
    summon: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'cast'); const n = tails(e) <= 3 ? 3 : 2; m.sp = [];
        for (let i = 0; i < n; i++) { const x = e.x + e.face * HH() * (1.1 + 0.4 * i), y = e.y + (i - (n - 1) / 2) * HH() * 0.9; m.sp.push((SC.snap && SC.snap(x, y, 'open', 200)) || [x, y]); } },
      step(e, m) { if (m.t < S(0.31)) { e.at = Math.min(e.at, 300); return false; }
        if (m.t === S(0.31)) { e.at = 420; for (const p of m.sp) fx(e, 'sfox_gate', p[0], p[1], { s: sc(e), nat: 1 }); }
        if (m.t === S(0.63)) for (const p of m.sp) spawnFox(e.enc, p);
        return m.t > S(1.1); } },
    /* 狐靈撲咬：咬向前方，0.233s 撕咬刀光、0.347s 命中一次；收招後身體留在撲出去的位置 */
    bite: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'bite'); m.cx = () => e.x + e.face * 160 * sc(e); },
      step(e, m) { const y = e.y - 55 * sc(e);
        if (m.t === S(0.233)) fx(e, 'sfox_slash', m.cx(), y, { s: sc(e) * 0.9, nat: 1 });
        if (m.t === S(0.347) && inCircle(m.cx(), e.y, HH() * 0.75)) hit(e, 0.8);
        if (m.t >= S(0.744)) { const nx = e.x + e.face * 71 * sc(e); if (!SC.walkable || SC.walkable(nx, e.y)) e.x = nx; return true; } return false; } }
  };

  /* ---------- 分身 ---------- */
  function spawnClones(enc, n, life) { const e = real(enc), v = enc.v; killClones(enc, true);
    const spots = []; for (let i = 0; i <= n; i++) { const a = (i / (n + 1)) * Math.PI * 2 + rnd(0, 1), p = SC.snap(H.x + Math.cos(a) * HH() * 3.2, H.y + Math.sin(a) * HH() * 1.4, 'open', 200) || [e.x, e.y]; spots.push(p); }
    spots.sort(() => Math.random() - 0.5);
    smoke(e, e.x, e.y); [e.x, e.y] = spots[0]; smoke(e, e.x, e.y); e.face = sgn(H.x - e.x);
    for (let i = 1; i <= n; i++) { const c = Object.assign({}, e, { clone: 1, x: spots[i][0], y: spots[i][1], hp: 1, hpMax: 1, mv: null, st: 'walk', nobar: 1, boss: false, fireT: S(rnd(0.6, 1.6)), t: 0, flash: 0, kb: 0, alpha: 1, idx: 10 + i });
      c.face = sgn(H.x - c.x); play(c, 'idle', true); smoke(e, c.x, c.y); v.clones.push(c); G.E.push(c); }
    e.nobar = 1; v.cloneT = life; }
  function killClones(enc, quiet) { const v = enc.v; for (const c of v.clones) { if (!quiet) smoke(real(enc), c.x, c.y); c.alpha = 0; c.st = 'dead'; } v.clones = []; real(enc).nobar = 0; v.cloneT = 0; }

  /* ---------- 狐靈（r3.292.0：人形召喚；每隻 1 下就散，最多存在 10 秒） ---------- */
  const med = a => a.slice().sort((p, q) => p - q)[a.length >> 1];
  function spawnFox(enc, p) { const e = real(enc), v = enc.v, u = A.get('b_kyubi_h'); if (!e || !u || e.st === 'dead') return; const r = u.act.sfox_idle_right3q;
    const c = Object.assign({}, e, { sfox: 1, clone: 0, unit: 'b_kyubi_h', actor: 'sfox', vh: med(r.f.map(f => f[5])), size: 0.8, ratio: 0.8, x: p[0], y: p[1], hp: 1, hpMax: 1, mv: null, st: 'walk', nobar: 1, boss: false,
      t: 0, flash: 0, kb: 0, alpha: 1, life: S(10), biteT: S(0.5), idx: 40 + v.foxes.length, atk: e.atk * 0.6 });
    c.face = sgn(H.x - c.x) || 1; play(c, 'idle', true); v.foxes.push(c); G.E.push(c); }
  function killFox(enc, f, quiet) { if (f.st === 'dead') return; f.st = 'dead'; f.alpha = 0; if (!quiet) smoke(real(enc), f.x, f.y); enc.v.foxes = enc.v.foxes.filter(x => x !== f); }
  function foxIdle(e) { const dx = H.x - e.x, dy = H.y - e.y, reach = 160 * sc(e), want = H.x - sgn(dx || 1) * reach;
    e.face = sgn(dx) || e.face;
    if (Math.abs(e.x - want) < HH() * 0.5 && Math.abs(dy) < 26) { if (--e.biteT <= 0) { e.biteT = S(1.4); begin(e, 'bite'); return true; } if (e.an !== 'idle') play(e, 'idle', true); return true; }
    if (e.an !== 'walk') play(e, 'walk', true); walkTo(e, want, H.y, 2.4); e.face = sgn(dx) || e.face; return true; }
  /* 變成人形（血量 50%）：煙霧一起，換人形圖集；血量不回 */
  function human(enc) { const e = real(enc), v = enc.v, u = A.get('b_kyubi_h'); if (!u) return false; killClones(enc, true); smoke(e, e.x, e.y);
    v.ring = null; v.beams = []; v.proj = []; v.human = 1; e.unit = 'b_kyubi_h'; e.actor = 'kyubih'; e.vh = med(u.act.kyubih_idle_right3q.f.map(f => f[5])); e.inv = S(2); play(e, 'howl');
    G.UI.banner('白九尾', '現出人形——狐靈要來了'); enc.cd = S(2); v.cd.summon = S(2.5); return true; }

  /* ---------- 指揮 ---------- */
  function director(enc) {
    const e = real(enc), v = enc.v; if (!e || e.st === 'dead') return;
    v.t++; if (e.inv > 0) e.inv--; for (const k in v.cd) if (v.cd[k] > 0) v.cd[k]--;
    if (v.charm > 0) { v.charm--; if (v.charm % 5 === 0) mf(e, 'charmed', { x: H.x, y: H.y }); if (v.px !== undefined && !H.act) { H.x = v.px + (H.x - v.px) * 0.5; H.y = v.py + (H.y - v.py) * 0.5; } } v.px = H.x; v.py = H.y;
    stepFx(enc);
    if (v.clones.length && --v.cloneT <= 0) killClones(enc);
    for (const f of v.foxes.slice()) if (--f.life <= 0) killFox(enc, f);
    if (!v.human && e.hp / e.hpMax < 0.5 && !e.mv && human(enc)) return;
    for (const x of v.boom) { x.t++; if (x.t === S(0.25)) { if (!mf(e, 'boom', { x: x.x, y: x.y, r: 1.4 })) fx(e, N + '_clone_smoke', x.x, x.y, { s: sc(e) * 1.6, nat: 1 }); if (inCircle(x.x, x.y, HH() * 1.4)) hit(e, 1.2); SC.shake = 5; } } v.boom = v.boom.filter(x => x.t <= S(0.25));
    const hp = e.hp / e.hpMax, ph = enc.diff >= 3 && hp < 0.15 ? 4 : hp < 0.33 ? 3 : hp < 0.66 ? 2 : 1;
    if (ph > v.ph && !e.mv) { v.ph = ph; e.inv = S(2); play(e, 'howl'); v.tails = ph >= 3 ? 3 : ph >= 2 ? 6 : 9; if (ph >= 2 && v.prevTails !== v.tails) { G.UI.toast(['', '', '尾巴斷了三條——剩六條', v.human ? '狐靈躁動——一次會召來三隻' : '只剩三條尾巴了', '九重之怨　覺醒'][ph]); v.prevTails = v.tails; }
      killClones(enc); if (ph === 3) v.cd.ult = S(2.4); if (ph === 4) v.cd.tama = S(2.4); enc.cd = S(2.4); return; }
    if (e.mv || e.st === 'hurt') return;
    if (enc.cd > 0) { enc.cd--; keep(e); return; }
    let k;
    if (v.ph >= 4 && !(v.cd.tama > 0)) { k = 'tamamo'; v.cd.tama = S(22); }
    else if (v.ph >= 3 && !(v.cd.ult > 0)) { k = 'ult'; v.cd.ult = S(26); }
    else if (!v.human && !(v.cd.burst > 0) && v.t > S(8)) { k = 'kburst'; v.cd.burst = S((G.GDIFF && G.GDIFF.i && G.GDIFF.i() >= 3) ? 14 : 21); }   /* r3.580.0：爆發 */
    else if (!v.human && Math.hypot(H.x - e.x, H.y - e.y) > HH() * 3.6 && !(v.cd.pounce > 0)) { k = 'pounce'; v.cd.pounce = S(5); }   /* 跳撲近身 */
    else if (!v.human && Math.abs(H.x - e.x) < HH() * 2 && Math.abs(H.y - e.y) < 40 && Math.random() < 0.55) k = 'tail';   /* 近身普攻 */
    else { const near = Math.abs(H.x - e.x) < HH() * 2.6 && Math.abs(H.y - e.y) < 40, L = v.human ? (near ? ['hbolt', 'hbolt', 'pillar'] : ['hbolt', 'pillar', 'pillar']) : near ? ['whip', 'whip', 'fire', 'beam'] : ['fire', 'beam', 'fire'];
      if (!v.clones.length && !(v.cd.clone > 0)) L.push('clone', 'clone');
      if (v.human && !v.foxes.length && !(v.cd.summon > 0)) L.push('summon', 'summon', 'summon');
      if (v.ph >= 2) { if (v.human) { if (!v.vort) L.push('vortex', 'vortex'); if (!v.sh && !(v.cd.shield > 0)) L.push('shield'); } else L.push(near ? 'whip3' : 'ring', 'ring'); if (!(v.cd.charm > 0)) L.push('charm'); }
      k = L[Math.floor(Math.random() * L.length)]; if (k === 'shield') v.cd.shield = S(16); if (k === 'clone') v.cd.clone = S(24); if (k === 'charm') v.cd.charm = S(14); if (k === 'summon') v.cd.summon = S(12); }
    begin(e, k); const br = [1.3, 1.0, 0.9, 0.75, 0.6][Math.max(0, Math.min(4, G.GDIFF && G.GDIFF.i ? G.GDIFF.i() : 1))]; enc.cd = k === 'tail' || k === 'pounce' ? S(rnd(0.3, 0.5)) : k === 'kburst' ? S(0.3) : S((v.ph === 1 ? rnd(0.9, 1.4) : rnd(0.6, 1.1)) * br);   /* r3.580.0 */
  }
  function keep(e) { const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), want = HH() * 3;   // 保持中距離繞行
    if (Math.abs(d - want) > HH() * 0.8) { if (e.an !== 'run') play(e, 'run', true); const k = d > want ? 1 : -1; walkTo(e, e.x + (H.x - e.x) / d * HH() * k, e.y + (H.y - e.y) / d * HH() * k, 2.6); }
    else if (e.an !== 'idle') { play(e, 'idle', true); } if (e.an === 'idle') e.face = sgn(H.x - e.x); }
  /* 分身待機：每 1.6s 放狐火（玉藻前期間由本體指揮） */
  function idle(e) { if (e.sfox) return foxIdle(e); if (!e.clone) return false; const v = e.enc.v; if (e.an !== 'idle') play(e, 'idle', true); e.face = sgn(H.x - e.x);
    if (!v.tama && --e.fireT <= 0) { e.fireT = S(1.6); begin(e, v.human ? 'hbolt' : 'fire'); } return true; }

  /* ---------- 投射物、光束、結界、毒霧 ---------- */
  function stepFx(enc) { const v = enc.v, e = real(enc);
    for (const p of v.proj) { if (p.vf) { if (p.t % 3 === 0) mf(e, 'spark', { x: p.x, y: p.y - (p.hb ? p.h : HH() * 0.5), a: p.fake ? 0.45 : 1 }); } else if (!p.hb && p.t % 8 === 0 && B.inkFx) B.inkFx('P2_1', p.x, p.y - HH() * 0.5, HH() * 0.5, ['#35b4ff', '#e4f8ff', '#14303e'], { life: 260, rot: Math.atan2(p.vy, p.vx) + 1.57, a: p.fake ? 0.45 : 0.95 });   /* r3.619.0：狐火（藍焰） */ p.t++; p.x += p.vx; p.y += p.vy;   // 狐火會飛越障礙
      if (!p.fake && !p.hit && Math.abs(H.x - p.x) < HH() * 0.35 && Math.abs(H.y - p.y) < 20) { p.hit = hit(e, p.hb ? 1.0 : 0.9) ? 1 : 0; if (p.hit && !(G.t - (v.bst || 0) < 6)) { v.bst = G.t; mf(e, 'burst', { x: p.x, y: p.y }); } if (p.hb) { fx(e, 'kh_impact', p.x, p.y - p.h); p.t = p.life; } } }
    v.proj = v.proj.filter(p => p.t < p.life);
    for (const b of v.beams) { if (!b.vf && b.t % 3 === 0 && B.inkFx && !b.fake) { const L = Math.hypot(b.x1 - b.x, b.y1 - b.y); B.inkFx('SL6', (b.x + b.x1) / 2, (b.y + b.y1) / 2, L * 1.05, ['#9ad8ff', '#ffffff', '#14303e'], { rot: Math.atan2(b.y1 - b.y, b.x1 - b.x), life: 160, sy: 1.1, fi: 0.1 }); if (b.t % 6 === 0) B.inkFx('SL9', b.x1, b.y1, HH() * 1.2, ['#35b4ff', '#e4f8ff', '#14303e'], { life: 200 }); } b.t++; }   /* r3.619.0：天狐光（光束本體加粗＋盡頭爆光） */ v.beams = v.beams.filter(b => b.t < b.life);
    const r = v.ring; if (r) { r.t++; r.hitT--; const R = HH() * (0.6 + Math.min(2.3, r.t / 60 * 0.78)); if (!r.vf && r.t % 5 === 0 && B.inkFx) for (let i = 0; i < 2; i++) { const a = r.t * 0.08 + i * 3.14 + Math.random() * 0.5; B.inkFx('P2_1', r.e.x + Math.cos(a) * R, r.e.y + Math.sin(a) * R * 0.35 - HH() * 0.4, HH() * 0.8, ['#35b4ff', '#e4f8ff', '#14303e'], { life: 360, rise: 16 }); }   /* r3.619.0：狐火環（一圈藍焰往外擴） */
      for (let i = 0; i < 8; i++) { const a = r.t * 0.05 + i * Math.PI / 4, x = r.e.x + Math.cos(a) * R, y = r.e.y + Math.sin(a) * R * 0.45; if (r.hitT <= 0 && Math.abs(H.x - x) < HH() * 0.35 && Math.abs(H.y - y) < 18 && hit(e, 0.7)) r.hitT = 30; }
      if (r.t > r.life) v.ring = null; }
    const w = v.vort; if (w) { w.t++; w.hitT--; const d = Math.hypot(H.x - w.x, (H.y - w.y) * 1.6), on = w.t < w.life;
      if (on) { const k = 0.7 / (d || 1); if (d > 2) { const nx = w.x + (H.x - w.x) * k, ny = w.y + (H.y - w.y) * k * 0.6; if (!SC.walkable || SC.walkable(nx, ny)) { w.x = nx; w.y = ny; } }
        if (d < HH() * 2.2 && d > HH() * 0.3 && !H.act) { H.x += (w.x - H.x) * 0.012; H.y += (w.y - H.y) * 0.012; }   // 吸力
        if (w.hitT <= 0 && inCircle(w.x, w.y, HH() * 0.75)) { if (hit(e, 0.6)) w.hitT = S(0.6); }
        if (++w.shT >= S(0.224)) { w.shT = 0; const u = HU(); if (u) fx(e, 'kh_shear', w.x + rnd(-8, 8), w.y - u.act.kh_vortex.f[0][5] * sc(e) * rnd(0.25, 0.7)); } }
      const u = HU(); if (!u || w.t > w.life + segD(u.act.kh_vlife, 4) / TK) v.vort = null; }
    const sh = v.sh; if (sh) { sh.t++; if (sh.rel < 0 && sh.t > sh.life) sh.rel = 0; if (sh.rel >= 0 && ++sh.rel > 40) v.sh = null; }
    if (v.mist) { v.mist.t++; if (v.mist.t > v.mist.life) v.mist = null; }
    if (v.stone) v.stone.t++; for (const s of v.stakes) s.t++;
  }

  /* ---------- 繪製 ---------- */
  function underBody(e, fr, s, fl, a) { const u = U(); if (!u) return; const r = u.act[N + '_tail_sway']; if (!r) return; if (e.sfox) return;
    if (e.actor !== N) { refl(e, fr, s, fl, a); return; }   /* r3.292.0：人形的尾巴已經畫在人物圖裡 */
    const n = tails(e), lx = fr[2] * 0.2, ly = fr[3] * 0.4, bx = e.x + (fl ? -1 : 1) * (lx - fr[4]) * s, by = e.y - (fr[5] - ly) * s;   // 臀部（原圖面右：左側 20%、高 40%）
    for (let i = 0; i < n; i++) { const t = n === 1 ? 0 : i / (n - 1), ang = (-75 + t * 85) * Math.PI / 180, f2 = A.frameAt(Object.assign({}, r, { loop: true }), G.t * TK + i * 110 + e.ph);
      ctx.save(); ctx.translate(bx, by); if (fl) ctx.scale(-1, 1); ctx.rotate(ang); ctx.globalAlpha = a; const k = s * 0.62;
      ctx.drawImage(u.imgs[f2[7]], f2[0], f2[1], f2[2], f2[3], -f2[4] * k, -f2[5] * k, f2[2] * k, f2[3] * k); ctx.restore(); }
    refl(e, fr, s, fl, a); }
  function refl(e, fr, s, fl, a) { const u = A.get(e.unit); if (!u || !e.enc.v.clones.length || e.clone) return; ctx.save(); ctx.globalAlpha = 0.22 * a; ctx.translate(e.x, e.y); ctx.scale(fl ? -1 : 1, -0.45); s *= fr[8] || 1;   // 本體倒影（跟本體一樣大）
      ctx.drawImage(u.imgs[fr[7]], fr[0], fr[1], fr[2], fr[3], -fr[4] * s, -fr[5] * s, fr[2] * s, fr[3] * s); ctx.restore(); }
  /* r3.762.0：殺生石跑位提示——最近的淨化樁標「往這裡」（雙框＋主角腳邊箭頭），進圈後改「已入圈」；三根都有效，不鎖方向 */
  function stakeSt(v) { let inI = -1, nI = -1, nd = 1e9; v.stakes.forEach((s, i) => { const d = Math.hypot(H.x - s.x, (H.y - s.y) * 1.6); if (d < HH() * 0.9 && inI < 0) inI = i; if (d < nd) { nd = d; nI = i; } }); return { inI, nI }; }
  function stakeRec(v, s, i, st) { if (st.inI >= 0 || i !== st.nI) return; const k = 0.5 + 0.5 * Math.sin(G.t * 0.2); ctx.save(); ctx.strokeStyle = `rgba(150,210,255,${0.55 + 0.45 * k})`; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(s.x, s.y, HH() * 0.9 + 6 + 3 * k, (HH() * 0.9 + 6 + 3 * k) * 0.42, 0, 0, 6.283); ctx.stroke(); ctx.restore(); }
  function heroArrow(v, st) { if (st.inI >= 0 || st.nI < 0) return; const s = v.stakes[st.nI], an = Math.atan2((s.y - H.y) * 1.6, s.x - H.x), r = HH() * 0.45; ctx.save(); ctx.translate(H.x + Math.cos(an) * r, H.y + Math.sin(an) * r * 0.42); ctx.rotate(Math.atan2(Math.sin(an) * 0.42, Math.cos(an)));
    ctx.globalAlpha = 0.7 + 0.3 * Math.sin(G.t * 0.25); ctx.fillStyle = '#9fd8ff'; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-4, -8); ctx.lineTo(0, 0); ctx.lineTo(-4, 8); ctx.closePath(); ctx.fill(); ctx.restore(); }
  if (G.BOSS && G.BOSS.HINTS) { G.BOSS.HINTS['kyubi:ult'] = (e, m) => { const v = e.enc.v; if (!v.stakes.length || m.t >= S(2.25)) return null; const st = stakeSt(v); return { n: '殺生石', a: st.inI >= 0 ? '已入圈，保持位置' : '進入任一淨化樁光圈', left: S(2.25) - m.t, tot: S(2.25) }; };
    G.BOSS.CSTAT.kyubi = enc => { const sh = enc.v && enc.v.sh; return sh && sh.rel < 0 && sh.hp > 0 ? { n: '狐火護盾', a: '還能擋 ' + sh.hp + ' 下', pips: [sh.hp, 3] } : null; }; }
  function drawUnder(enc) { const v = enc.v, u = U(), e = real(enc); if (!u || !e) return;
    if (v.stone) { const r = u.act[N + '_sessho']; A.draw(u, r.f[0], v.stone.x, v.stone.y, sc(e) * 1.1, false, Math.min(1, v.stone.t / 15)); }
    if (v.stakes.length) { const st = stakeSt(v); v.stakes.forEach((s, i) => { stakeRec(v, s, i, st); G.WARNFX.mark(ctx, s.x, s.y, HH() * 0.9, HH() * 0.9 * 0.42, '255,236,170', true, i === st.inI ? '已入圈' : st.inI < 0 && i === st.nI ? '往這裡' : '安全', s.t); A.draw(u, u.act[N + '_stake'].f[0], s.x, s.y, sc(e) * 0.8, false, 1); }); heroArrow(v, st); } }
  function drawOver(enc) { const v = enc.v, u = U(), e = real(enc); if (!u || !e) return;
    const fr0 = u.act[N + '_fox_fire'];
    const hu = HU();
    if (hu) { const k = sc(e);
      const dr = (f, a) => { ctx.globalAlpha = a; ctx.drawImage(hu.imgs[f[7]], f[0], f[1], f[2], f[3], -f[4] * k, -f[5] * k, f[2] * k, f[3] * k); };
      for (const p of v.proj) if (p.hb && !p.vf) { const ang = Math.atan2(p.vy * 1.6, p.vx), a = Math.min(1, (p.life - p.t) / 10);
        ctx.save(); ctx.translate(p.x, p.y - p.h); ctx.rotate(ang); dr(A.frameAt(Object.assign({}, hu.act.kh_jet, { loop: true }), p.t * TK), a * 0.9); dr(A.frameAt(hu.act.kh_bolt, p.t * TK), a); ctx.restore(); }
      const w = v.vort; if (w) { const L = hu.act.kh_vlife, ms = w.t * TK, f0 = segD(L, 0), fr = ms < f0 ? seg(L, 0, ms) : w.t < w.life ? A.frameAt(hu.act.kh_vortex, ms - f0) : seg(L, 4, (w.t - w.life) * TK);
        A.draw(hu, fr, w.x, w.y, k, false, 1); }
      const sh = v.sh; if (sh && e.st !== 'dead') { const L = hu.act.kh_slife, ms = sh.t * TK, f0 = segD(L, 0), fr = sh.rel >= 0 ? seg(L, 4, sh.rel * TK) : ms < f0 ? seg(L, 0, ms) : A.frameAt(hu.act.kh_shield, ms - f0);
        A.draw(hu, fr, e.x, e.y, k, e.face < 0, sh.flash > 0 ? (sh.flash--, 1) : 0.95); } }
    for (const p of v.proj) { if (p.hb || p.vf) continue; const f = A.frameAt(Object.assign({}, fr0, { loop: true }), 135 + (p.t * TK) % 270), ang = Math.atan2(p.vy * 1.6, p.vx), k = sc(e) * 0.55;
      ctx.save(); ctx.translate(p.x, p.y - HH() * 0.45); ctx.rotate(ang); ctx.globalAlpha = Math.min(1, (p.life - p.t) / 10); ctx.drawImage(u.imgs[f[7]], f[0], f[1], f[2], f[3], -f[2] * k * 0.8, -f[3] * k / 2, f[2] * k, f[3] * k); ctx.restore(); }
    const br = u.act[N + '_celestial_beam'];
    for (const b of v.beams) { if (b.vf) continue; const f = A.frameAt(Object.assign({}, br, { loop: true }), 135 + (b.t * TK) % 270), L = Math.hypot(b.x1 - b.x, b.y1 - b.y), h = HH() * 0.9, a = Math.min(1, (b.life - b.t) / 8, b.t / 3);
      ctx.save(); ctx.globalAlpha = a; ctx.translate(b.x, b.y); ctx.rotate(Math.atan2(b.y1 - b.y, b.x1 - b.x)); ctx.drawImage(u.imgs[f[7]], f[0], f[1], f[2], f[3], 0, -h / 2, L, h); ctx.restore(); }
    if (v.ring && !v.ring.vf) { const r = v.ring, R = HH() * (0.6 + Math.min(2.3, r.t / 60 * 0.78)), a = Math.min(1, (r.life - r.t) / 15);
      for (let i = 0; i < 8; i++) { const ang = r.t * 0.05 + i * Math.PI / 4, x = r.e.x + Math.cos(ang) * R, y = r.e.y + Math.sin(ang) * R * 0.45, f = A.frameAt(Object.assign({}, fr0, { loop: true }), 135 + (r.t * TK + i * 60) % 270);
        A.draw(u, f, x, y - HH() * 0.3, sc(e) * 0.45, Math.sin(ang) > 0, a); } }
    if (v.mist) { const m = v.mist, a = Math.min(1, m.t / 15, (m.life - m.t) / 20), f = A.frameAt(u.act[N + '_poison_mist'], Math.min(400, m.t * TK)), s = SC.def.w / f[2] * 0.36;
      for (let x = 120; x < SC.def.w; x += f[2] * s * 0.8) for (const y of [SC.y0 + 30, (SC.y0 + SC.y1) / 2, SC.y1]) A.draw(u, f, x, y, s, false, 0.85 * a);
      { const st = stakeSt(v); v.stakes.forEach((s, i) => stakeRec(v, s, i, st)); heroArrow(v, st); }
      for (const s of v.stakes) { ctx.save(); ctx.strokeStyle = 'rgba(255,240,190,.95)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(s.x, s.y, HH() * 0.9, HH() * 0.9 * 0.42, 0, 0, 6.283); ctx.stroke(); ctx.restore(); A.draw(u, u.act[N + '_stake'].f[0], s.x, s.y, sc(e) * 0.8, false, 1); } }   // 淨化樁在毒霧上方仍看得見
    if (v.charm > 0 && G.t % 20 < 10) G.txt('魅惑', H.x, H.y - HH() * 1.2, 11, '#ff9ad5', 'center');
  }

  const DK = { fxK: { whip_arc: 1.35, charm_motes: 1.4, clone_smoke: 1.2 },   /* r3.582.0：原招特效逐一比對判定範圍後放大 */
    name: '白九尾', sub: '狐路的主人', unit: 'b_kyubi', hpK: 12, atkK: 1.6, nat: 1, dir: 'right3q', map: ['W_R03_07'], extra: ['b_kyubi_h'],
    actors: [{ id: N, name: '白九尾', size: 1.25, moves: [] }], mv: MV, vf: VF, director, idle, underBody, drawUnder, drawOver,
    init(enc) { enc.v = { ph: 1, tails: 9, cd: { clone: S(6) }, proj: [], beams: [], clones: [], foxes: [], boom: [], stakes: [], stone: null, mist: null, ring: null, charm: 0, t: 0 }; enc.cd = S(1.2); A.load('b_kyubi_h'); A.load('b_kyubi'); },
    finish(enc) { killClones(enc, true); const v = enc.v; for (const f of (v.foxes || []).slice()) killFox(enc, f, true); v.proj = []; v.beams = []; v.ring = null; v.mist = null; v.vort = null; v.sh = null; v.stone = null; v.stakes = []; },
    preDamage(e, big) { const enc = e.enc, v = enc.v; if (e.sfox) { killFox(enc, e); return true; }
      if (e.clone) { if (e.st === 'dead') return true; e.st = 'dead'; e.alpha = 0; v.clones = v.clones.filter(c => c !== e); smoke(real(enc), e.x, e.y); v.boom.push({ x: e.x, y: e.y, t: 0 }); circle(e.x, e.y, HH() * 1.4, S(0.25)); G.UI.toast('是分身！'); if (!v.clones.length) real(enc).nobar = 0; return true; }
      if (v.clones.length && !v.tama) { killClones(enc); G.UI.toast('識破真身！'); }
      const sh = v.sh, u = HU(); if (sh && sh.rel < 0 && u && sh.t * TK > segD(u.act.kh_slife, 0) * 0.6) { sh.flash = 6; if (--sh.hp <= 0) { sh.rel = 0; G.UI.toast('狐火護盾碎了！'); } return true; }   // r3.294.0 護盾擋下
      return false; } };
  DK.stage = { names: ['九尾', '白九尾'], unit: 'b_kyubi_h', cn: 'kyubih_idle_right3q', hk: 1.1, after: () => !!G.SAVE.data.flags.boss_W_R03_07 };
  B.reg('kyubi', DK);
  /* r3.292.0：人形九尾（五條大橋再戰、世界事件「狐火月夜」）：一開始就是人形，會召喚狐靈 */
  B.reg('kyubi_h', Object.assign({}, DK, { name: '白九尾・人形', sub: '五條大橋', unit: 'b_kyubi_h', hpK: 9, map: [], extra: ['b_kyubi'], actors: [{ id: 'kyubih', name: '白九尾', size: 1.25, moves: [] }],
    init(enc) { DK.init(enc); enc.v.human = 1; enc.v.cd.summon = S(3); } }));
  /* 非戰鬥場合（劇情、對話、任務標記）的九尾一律用人形，尾巴畫在人物圖裡 */
  (function st() { if (!G.QST || !G.QST.STAT) return setTimeout(st, 100); for (const n of ['九尾', '白九尾']) G.QST.STAT[n] = ['b_kyubi_h', 1.1, 'kyubih_idle_right3q', 1]; })();
})();
