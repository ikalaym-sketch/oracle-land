/* ==========================================================================
 * 檔案    : js/248_vp_mobs.js
 * 版本    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.637.0  (2026-12-10)　主角增益／減益圖示：名字右邊一排換新圖（S4～S6），剩 2 秒閃爍；新增主角減益（詛咒、束縛、被咬住、魅惑、緩速、定身）；點血條浮窗加圖示、減益排最前
 * 舊版    : r3.600.0  (2026-12-09)　希臘/吸血鬼/對馬怪：攻擊範圍、警示隨體型放大
 * 舊版    : r3.599.0  (2026-12-09)　大型怪特效倍率改依畫面實際身高（獨眼巨人 1.6→2.5、塔羅斯 4.0 等），超大型個別設上限；希臘、吸血鬼、對馬怪物特效一併放大
 * 舊版    : r3.573.0  (2026-12-09)　招式特效與投射物先用 Gemini 圖（205 ELFX.ext／prjAt），沒接到才播舊圖；弓箭維持舊圖
 * 舊版    : r3.511.0  (2026-12-06)　跳章依劇情順序重建（頭目／開章旗標清理、心事不完成、外傳旗標宣告）；外傳怪現身改時間鎖；外傳圖不出赤鬼；競技場連戰；主線追蹤依章節先後
 * 說明    : 一、現身：vp_* 出現先播 spawn（不動也不出手）；精英接著播 roar。
 *           二、招式（走 139_foeai 出招流程；招式動作用素材的 skill／skill2，事件格＝判定時間，預警依事件格長度）：
 *              村民・男　騰身咬住：撲向主角，咬中後再流血 2 次。　　村民・女　尖嘯：身邊一圈，打中＝移動變慢 3 秒。
 *              血蝙蝠群　散開包圍：飛到主角腳下，落點判定。　　　　　食屍鬼　爬行飛撲：直線撲咬。
 *              狂暴狼人　恐懼嚎叫：大範圍，打中＝移動變慢 2 秒（恐懼）。吸血鬼騎士　血刃橫掃：前方直線。
 *              石像鬼　石化俯衝：蓄力時化石（受到的傷害 −70%），跳到主角位置落地重擊、擊退。
 *              吸血鬼新娘（精英）　血花瓣：遠距三枚扇形；魅惑之吻：主角被拉向新娘 1.5 秒；血霧雙分身：左右各出一個分身（10 秒後消散）。
 *              狼人首領（精英）　鎖鏈爪：普攻加特效；呼喚：叫出兩隻狂暴狼人（場上狼人最多 4 隻）；月下狂暴：8 秒內出招間隔減半、攻擊 +30%。
 * 依賴    : 139_foeai（G.FOEAI.U／MV）、205_yskill（G.YSK.tryS 入口）、03_actors（mv.an 播動作、_an 播現身）、16_growth（spdBonus）
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC, A = G.ANIM, TK = 1000 / 60, HH = () => G.HERO_H, S = y => SC.depth(y), ctx = G.ctx, rnd = (a, b) => a + Math.random() * (b - a);
  const IS = t => /^vp_/.test(t || '') && t !== 'vp_dracula', U = () => G.FOEAI && G.FOEAI.U, unit = e => G.enemyUnit && G.enemyUnit(e.type);
  const CK = () => (G.CURFOE && G.FOERK ? G.FOERK(G.CURFOE) : 1);   /* r3.600.0：判定、預警、出招距離跟特效一起依體型放大（目前在跑的那隻） */
  const kOf = y => HH() * S(y) * CK(), scOf = (u, y) => HH() * S(y) / (u.vm || 196);
  const FXL = [], PRJ = []; const ST = { slowT: 0, slow: 0, pullT: 0, pullE: null };
  function fx(u, name, x, y, o) { const r = u && u.fx && u.fx[name]; if (!r) return null; o = o || {}; { const ce = G.CURFOE, rk = ce && G.FOERK ? G.FOERK(ce) : 1; if (rk > 1 && !o._rk) o = Object.assign({}, o, { k: (o.k || 1) * rk, sc: rk, _rk: 1 }); }   /* r3.599.0：特效依體型放大 */ { const EL = G.YSK && G.YSK.ELFX; if (EL && EL.ext && EL.ext(name, x, y, o)) return null; }   /* r3.573.0：先用 Gemini 特效（205 ELFX.ext），沒接到才播舊圖 */ const it = { u, r, x, y, t: 0, life: o.life || Math.ceil(A.dur(r) / TK), loop: o.loop, flip: !!o.flip, k: o.k || 1, a: o.a || 1, follow: o.follow || null, rot: o.rot || 0 }; FXL.push(it); return it; }
  const msTo = (c, i) => { let s = 0; for (let k = 0; k < i && k < c.f.length; k++) s += c.f[k][6]; return s; };
  const evMs = (u, an, j) => { const c = u && u.act[an]; if (!c) return 500; const h = c.hit || [Math.floor(c.f.length / 2)]; return msTo(c, h[Math.min(j || 0, h.length - 1)]); };
  const durMs = (u, an) => { const c = u && u.act[an]; return c ? A.dur(c) : 1000; };
  const setMs = (m, ms) => { m.ak = 1; m.ta = m.t - ms / TK; };
  /* 動作時間：事件前拉長到預警格數 W，事件後照原速播完 */
  const play = (m, u) => { const E = m.E, D = m.D; if (m.t <= m.W) setMs(m, E * m.t / m.W); else setMs(m, Math.min(D, E + (m.t - m.W) * TK)); return m.t >= m.W + (D - E) / TK; };
  const busy = o => o.mv || o.st !== 'walk' || o.delay > 0 || o.stun > 0 || o.hp <= 0 || (o._an && o._an.u > G.t);
  const slow = (v, t) => { ST.slow = Math.max(ST.slow, v); ST.slowT = Math.max(ST.slowT, t); };

  /* ============ 招式（每招：E＝事件毫秒、D＝動作長度、W＝預警格數） ============ */
  const MV = {
    /* 撲擊／飛撲：事件前沿直線滑過去，事件格判定 */
    vp_lunge: { step(e, m) { const F = U(), k = kOf(e.y); if (m.t > m.W * 0.45 && m.t <= m.W) { const q = (m.t - m.W * 0.45) / (m.W * 0.55); F.glide(e, m, m.sx + (m.x1 - m.sx) * q, m.sy + (m.y1 - m.sy) * q, m.L, Math.round(m.W * 0.55)); }
        if (m.t === m.W && !m.hit && F.inCirc(e.x + e.face * k * 0.3, e.y, k * m.r)) { m.hit = 1; F.hurt(e, m.mul, m.kb || 0.3); if (m.bite) { m.bite = 2; } }
        if (m.bite && m.hit && (m.t === m.W + 30 || m.t === m.W + 60)) { const H = G.H; if (H.hp > 0 && Math.hypot(H.x - e.x, H.y - e.y) < k * 1.2) { G.hurtHero(e.atk * 0.25, e.x); } }
        return play(m) && (!m.bite || m.t > m.W + 62); } },
    /* 原地範圍：尖嘯、嚎叫 */
    vp_ring: { step(e, m) { const F = U(), u = unit(e); if (m.t === m.W) { if (m.fx) fx(u, m.fx, e.x, e.y - (m.fz || 0) * kOf(e.y), { k: m.fk || 1, flip: e.face < 0 }); if (F.inCirc(e.x, e.y, m.r)) { F.hurt(e, m.mul, 0.2); if (m.slow) slow(m.slow, m.st); } } return play(m); } },
    /* 前方直線：血刃橫掃 */
    vp_arc: { step(e, m) { const F = U(), u = unit(e), k = kOf(e.y); if (m.t === m.W) { fx(u, 'fx_blood_arc', e.x + e.face * k * 0.9, e.y - k * 0.5, { k: 1.2, flip: e.face < 0 }); if (F.inLane(e.x, e.y, m.x1, m.y1, k * 0.9)) F.hurt(e, 1.2, 0.5); } return play(m); } },
    /* 蝙蝠群：飛到主角腳下 */
    vp_swarm: { step(e, m) { const F = U(), k = kOf(e.y); if (m.t <= m.W) { const q = m.t / m.W; F.glide(e, m, m.sx + (m.tx - m.sx) * q, m.sy + (m.ty - m.sy) * q, m.L, m.W); }
        if (m.t === m.W && F.inCirc(m.tx, m.ty, k * 0.8)) F.hurt(e, 0.8, 0.2); return play(m); } },
    /* 石像鬼：化石蓄力（減傷）→ 跳到落點 → 重擊 */
    vp_dive: { step(e, m) { const F = U(), u = unit(e), k = kOf(e.y); e._stone = m.t < m.W * 0.5;
        if (m.t > m.W * 0.5 && m.t <= m.W) { const q = (m.t - m.W * 0.5) / (m.W * 0.5); e.x = m.sx + (m.tx - m.sx) * q; e.y = m.sy + (m.ty - m.sy) * q; }
        if (m.t === m.W) { fx(u, 'fx_stone_slam', m.tx, m.ty, { k: 1.3 }); SC.shake = Math.max(SC.shake || 0, 6); if (F.inCirc(m.tx, m.ty, k * 1.1)) F.hurt(e, 1.4, 0.9, m.tx, m.ty); }
        const r = play(m); if (r) e._stone = 0; return r; } },
    /* 新娘・血花瓣（普攻動作，三枚扇形） */
    vp_petal: { step(e, m) { const u = unit(e), k = kOf(e.y); if (m.t === m.W) for (const d of [-12, 0, 12]) { const a = m.a + d * Math.PI / 180; PRJ.push({ e, u, k: 'petal', x: e.x + e.face * k * 0.4, y: e.y, z: k * 0.75, vx: Math.cos(a) * 5.5, vy: Math.sin(a) * 5.5 * 0.6, t: 0, life: 70 }); } return play(m); } },
    /* 新娘・魅惑之吻：主角腳下霧，打中＝被拉向新娘 */
    vp_charm: { step(e, m) { const F = U(), u = unit(e), k = kOf(e.y); if (m.t === m.W) { fx(u, 'fx_charm_mist', m.tx, m.ty - k * 0.5, { k: 1.2 }); if (F.inCirc(m.tx, m.ty, k * 0.9)) { F.hurt(e, 0.6, 0); ST.pullT = 90; ST.pullE = e; G.HDEB && G.HDEB.set('charm', 90); G.UI.toast('被魅惑了——身體不由自主地走過去'); } } return play(m); } },
    /* 新娘・血霧雙分身 */
    vp_clone: { step(e, m) { const u = unit(e), k = kOf(e.y); if (m.t === m.W) for (const sd of [-1, 1]) { const p = SC.snap(e.x + sd * k * 1.4, e.y, 'walk', 160); if (!p) continue; fx(u, 'fx_mist_clone', p[0], p[1], { k: 1 });
          const c = G.spawnOni(p[0], p[1], 10, e.lv, e.type); if (c) { c.vpClone = G.t + 600; c.hp = c.hpMax = Math.round(e.hpMax * 0.12); c.alpha = 0.7; c._vpI = 1; c._vpR = 1; c._tsCd = G.t + 9999; } } return play(m); } },
    /* 狼人首領・呼喚 */
    vp_call: { step(e, m) { const k = kOf(e.y); if (m.t === m.W) { const n = G.E.filter(o => o.type === 'vp_werewolf' && o.st !== 'dead' && o.hp > 0).length; for (const sd of [-1, 1]) { if (n >= 4) break; const p = SC.snap(e.x + sd * k * 2.6, e.y + rnd(-10, 10), 'walk', 160); if (p) G.spawnOni(p[0], p[1], 20, e.lv, 'vp_werewolf'); } } return play(m); } },
    /* 狼人首領・月下狂暴 */
    vp_frenzy: { step(e, m) { if (m.t === m.W) { e._fz = G.t + 480; if (!e._atk0) e._atk0 = e.atk; e.atk = Math.round(e._atk0 * 1.3); fx(unit(e), 'fx_moon_frenzy', e.x, e.y, { loop: 1, life: 480, follow: e }); G.UI.toast('狼人首領進入月下狂暴'); } return play(m); } } };
  (function hkMV() { const FA = G.FOEAI; if (!FA || !FA.MV) return setTimeout(hkMV, 60); Object.assign(FA.MV, MV); })();

  function begin(e, k, an, o) { const F = U(), u = unit(e), E = evMs(u, an), D = durMs(u, an), Wf = F.wk(e, Math.max(18, Math.round(E / TK * 1.25))); F.begin(e, k, Wf, Object.assign({ E, D }, o || {})); e.mv.an = an; e.mv.ak = 1; e.mv.ta = 0; return Wf; }
  const cdK = e => e._fz > G.t ? 0.5 : 1;
  /* 出招判斷：d＝與主角距離（身高倍數） */
  function tryVp(e, d) { if (busy(e) || G.H.hp <= 0 || e.vpClone) return false; const F = U(); if (!F || G.t < (e._tsCd || 0)) return false; const T = F.tgt(), k = kOf(e.y), t = e.type, u = unit(e); if (!u || !u.act.skill) return false;
    const cd = f => { e._tsCd = G.t + Math.round(f * cdK(e) * (e.elite ? 0.7 : 1)); };
    const lunge = (L0, r, mul, o) => { const a = Math.atan2(T.y - e.y, T.x - e.x), L = Math.min(k * L0, Math.hypot(T.x - e.x, T.y - e.y)), x1 = e.x + Math.cos(a) * L, y1 = e.y + Math.sin(a) * L * 0.6;
      const W = begin(e, 'vp_lunge', 'skill', Object.assign({ sx: e.x, sy: e.y, x1, y1, L, r, mul }, o || {})); F.lane(e, e.x, e.y, x1, y1, k * 0.6, W); };
    if (t === 'vp_villager_m') { if (d < 1 || d > 3.2) return false; lunge(2.8, 0.55, 0.9, { bite: 1 }); cd(420); return true; }
    if (t === 'vp_ghoul') { if (d < 1.2 || d > 4) return false; lunge(3.4, 0.55, 1.1); cd(380); return true; }
    if (t === 'vp_villager_f') { if (d > 1.8) return false; const W = begin(e, 'vp_ring', 'skill', { r: k * 1.6, mul: 0.5, fx: 'fx_shriek', fz: 0.8, fk: 1.4, slow: 35, st: 180 }); F.circ(e, e.x, e.y, k * 1.6, W); cd(540); return true; }
    if (t === 'vp_werewolf') { if (d > 2.4) return false; const W = begin(e, 'vp_ring', 'skill', { r: k * 2.2, mul: 0.45, fx: 'fx_howl_ring', fk: 1.6, slow: 40, st: 120 }); F.circ(e, e.x, e.y, k * 2.2, W); cd(600); return true; }
    if (t === 'vp_bats') { if (d < 1.2 || d > 5) return false; const p = SC.snap(T.x, T.y, 'walk', 60) || [T.x, T.y], W = begin(e, 'vp_swarm', 'skill', { sx: e.x, sy: e.y, tx: p[0], ty: p[1], L: Math.hypot(p[0] - e.x, p[1] - e.y) }); F.circ(e, p[0], p[1], k * 0.8, W); cd(360); return true; }
    if (t === 'vp_knight') { if (d > 2.6) return false; if (Math.abs(T.x - e.x) > 4) e.face = Math.sign(T.x - e.x); const x1 = e.x + e.face * k * 2.4, W = begin(e, 'vp_arc', 'skill', { x1, y1: e.y }); F.lane(e, e.x, e.y, x1, e.y, k * 0.9, W); cd(420); return true; }
    if (t === 'vp_gargoyle') { if (d < 1.5 || d > 6) return false; const p = SC.snap(T.x, T.y, 'walk', 60) || [T.x, T.y], W = begin(e, 'vp_dive', 'skill', { sx: e.x, sy: e.y, tx: p[0], ty: p[1] }); F.circ(e, p[0], p[1], k * 1.1, W); cd(560); return true; }
    if (t === 'vp_bride') { const r = Math.random();
      if (!e._cl && e.hp < e.hpMax * 0.7 && u.act.skill2) { e._cl = 1; begin(e, 'vp_clone', 'skill2'); cd(300); return true; }
      if (d < 3.2 && r < 0.45) { const p = SC.snap(T.x, T.y, 'walk', 60) || [T.x, T.y], W = begin(e, 'vp_charm', 'skill', { tx: p[0], ty: p[1] }); F.circ(e, p[0], p[1], k * 0.9, W); cd(480); return true; }
      if (d > 1.6 && d < 7) { const a = Math.atan2((T.y - e.y) / 0.6, T.x - e.x), W = begin(e, 'vp_petal', 'attack', { a }); for (const dd of [-12, 0, 12]) { const b = a + dd * Math.PI / 180; F.lane(e, e.x, e.y, e.x + Math.cos(b) * k * 6, e.y + Math.sin(b) * k * 6 * 0.6, k * 0.35, W); } cd(260); return true; }
      return false; }
    if (t === 'vp_wolf_alpha') { if (!(e._fz > G.t) && e.hp < e.hpMax * 0.6 && u.act.skill2 && !(e._fzCd > G.t)) { e._fzCd = G.t + 1200; begin(e, 'vp_frenzy', 'skill2'); cd(240); return true; }
      if (!(e._callCd > G.t)) { e._callCd = G.t + 900; begin(e, 'vp_call', 'skill'); cd(300); return true; } return false; }
    return false; }
  (function hkY() { const Y = G.YSK; if (!Y || !Y.tryS) return setTimeout(hkY, 60); const t0 = Y.tryS.bind(Y);
    Y.tryS = function (e, d) { if (e && IS(e.type)) { if (!e._vpI) { e._vpI = 1; e._m2 = 1e12; e._m3 = 1e12; e._tsCd = G.t + 120 + Math.random() * 180; } return tryVp(e, d); } return t0(e, d); }; })();

  /* ============ 現身、精英咆哮、分身消散、狂暴結束 ============ */
  (function hkO() { if (!G.oniStep) return setTimeout(hkO, 60); const os0 = G.oniStep;
    G.oniStep = function (e) { if (e && IS(e.type) && e.st !== 'dead' && !(e.delay > 0)) { const u = unit(e);
        if (!e._vpR) { e._vpR = 1; const r = u && u.act.rise; if (r) { const n = Math.ceil(A.dur(r) / TK); e._an = { n: 'rise', t0: G.t, u: G.t + n }; G.ANLOCK(e, n); if (e.elite && u.act.roar) e._vpRoar = G.t + n; } }
        if (e._vpRoar && G.t >= e._vpRoar) { e._vpRoar = 0; const r = u.act.roar, n = Math.ceil(A.dur(r) / TK); e._an = { n: 'roar', t0: G.t, u: G.t + n }; G.ANLOCK(e, n); SC.shake = Math.max(SC.shake || 0, 4); }
        if (e.vpClone && G.t > e.vpClone) { e.vpClone = 0; e.hp = 0; e.st = 'dead'; e.t = 0; e.noLoot = 1; }
        if (e._fz && G.t > e._fz) { e._fz = 0; if (e._atk0) e.atk = e._atk0; } }
      return os0.apply(this, arguments); }; })();
  /* 石化中減傷 70% */
  (function hkD() { if (!G.damageOni || !G.BOSS) return setTimeout(hkD, 60); const d0 = G.damageOni; G.damageOni = function (e, mult) { if (e && e._stone && !e.bb) arguments[1] = mult * 0.3; return d0.apply(this, arguments); }; })();
  /* 主角：緩速（spdBonus 減）、被魅惑拉過去 */
  (function hkS() { const GR = G.GROW; if (!GR || !GR.spdBonus) return setTimeout(hkS, 80); const s0 = GR.spdBonus; GR.spdBonus = function () { return s0.apply(this, arguments) - (ST.slowT > 0 ? ST.slow : 0); }; })();
  function step() { if (ST.slowT > 0 && --ST.slowT <= 0) ST.slow = 0;
    if (ST.pullT > 0) { ST.pullT--; const e = ST.pullE, H = G.H; if (!e || e.st === 'dead' || e.hp <= 0) ST.pullT = 0; else { const dx = e.x - H.x, dy = e.y - H.y, d = Math.hypot(dx, dy); if (d > kOf(H.y) * 0.8) { const nx = H.x + dx / d * 1.4, ny = H.y + dy / d * 0.9; if (SC.walkable(nx, ny)) { H.x = nx; H.y = ny; } } } }
    const c0 = G.CURFOE; for (let i = PRJ.length - 1; i >= 0; i--) { const p = PRJ[i]; G.CURFOE = p.e || null; p.t++; p.x += p.vx; p.y += p.vy; const H = G.H;
      if (H.hp > 0 && Math.hypot(H.x - p.x, (H.y - p.y) / 0.42) < kOf(p.y) * 0.4) { G.hurtHero(p.e.atk * 0.55, p.x); PRJ.splice(i, 1); continue; } if (p.t > p.life || !SC.walkable(p.x, p.y)) PRJ.splice(i, 1); }
    for (let i = FXL.length - 1; i >= 0; i--) { const f = FXL[i]; if (f.follow) { if (f.follow.st === 'dead' || !(f.follow._fz > G.t)) { FXL.splice(i, 1); continue; } f.x = f.follow.x; f.y = f.follow.y; } if (++f.t >= f.life) FXL.splice(i, 1); }  G.CURFOE = c0; }
  function draw() { for (const p of PRJ) { const r = p.u.fx && p.u.fx.fx_blood_petal; if (!r) continue; { const EL = G.YSK && G.YSK.ELFX; if (EL && EL.prjAt && EL.prjAt('fx_blood_petal', p, p.x, p.y - p.z, p.y, p.vx, p.vy, p.t, p.life || 60, p.e)) continue; }   /* r3.573.0 */ ctx.save(); ctx.translate(p.x, p.y - p.z); ctx.rotate(Math.atan2(p.vy, p.vx)); A.draw(p.u, A.frameAt({ f: r.f, loop: true }, p.t * TK), 0, 0, scOf(p.u, p.y) * 1.3, false, 1); ctx.restore(); }
    for (const it of FXL) { const fr = it.loop ? A.frameAt({ f: it.r.f, loop: true }, it.t * TK) : A.frameAt(it.r, it.t * TK); A.draw(it.u, fr, it.x, it.y, scOf(it.u, it.y) * it.k, it.flip, it.a * Math.min(1, (it.life - it.t) / 5)); } }
  (function hkH() { if (!G.heroStep) return setTimeout(hkH, 60); const hs0 = G.heroStep; G.heroStep = function () { try { step(); } catch (x) { PRJ.length = 0; FXL.length = 0; } return hs0.apply(this, arguments); }; })();
  (function hkF() { if (!G.drawFx) return setTimeout(hkF, 60); const df0 = G.drawFx; G.drawFx = function () { const r = df0.apply(this, arguments); if (PRJ.length || FXL.length) { try { draw(); } catch (x) {} } return r; }; })();
  (function hkE() { if (!G.STORY || !G.STORY.onEnter) return setTimeout(hkE, 60); const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function () { PRJ.length = 0; FXL.length = 0; ST.slowT = 0; ST.pullT = 0; return en0.apply(this, arguments); }; })();
  G.VPMOB = { IS, PRJ, FXL, ST, tryVp };
})();
