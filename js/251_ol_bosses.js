/* ==========================================================================
 * 檔案    : js/251_ol_bosses.js
 * 版本    : r3.660.0  (2026-12-11)　宙斯魄力改造：雷槍粗雷光＋分叉＋落地雷爆、出手前手上聚雷；天雷改從上空劈下（畫面變暗＋閃白＋焦痕電紋）；雷踏地面放射電紋、擊飛加大、主角帶電；召雷三道巨雷、暴雨遠處雷閃；天譴加暗場；金鷹雷光尾跡；半血常駐電弧；王座待機不再忽大忽小並放慢淡入；共用神級特效 G.OLB.GX
 * 舊版    : r3.618  (2026-12-10)　頭目特效第四批：土蜘蛛、源義經、伊邪那美、美杜莎、宙斯補上每招特效
 * 舊版    : r3.616  (2026-12-10)　頭目特效第二批：窟之鬼王、米諾陶洛斯、雅典娜、波呂斐摩斯、斯芬克斯補上每招特效；暈眩星星、翼風、光槍、盾光錐共用
 * 舊版    : r3.615  (2026-12-10)　奇美拉蛇尾判定改框整條蛇尾（原本只框蛇頭、揮刀碰不到）
 * 舊版    : r3.614  (2026-12-10)　奇美拉蛇尾修正：掛點名稱錯誤導致蛇尾不畫、打不到；蛇咬補特效
 * 舊版    : r3.612  (2026-12-09)　頭目特效修正第一批：咆哮改音波錐、踏地改地裂碎石、衝擊不再是白圓；熊靈、奇美拉、茨木童子補爪咬拳特效
 * 說明    : 米諾陶洛斯：雙斧三連（第 4／8／12 格）、衝鋒（撞到牆或場邊＝撞牆暈眩，這段受傷 +50%）、震地。血量 50% 狂暴：攻擊 +30%、
 *               出招更快、加狂暴連斬（4 下）；同時升起兩道迷宮石牆（引誘衝鋒撞牆），15 秒後沉下、之後每 25 秒再升。
 *           美杜莎：毒箭、蛇髮三連射、凝視（第 7～11 格每格判定：主角面朝她、且沒有被 O02 的石像擋住＝石化 1.5 秒＋傷害，
 *               背對或躲石像後安全）。凝視後播悲慟，這段受傷 +50%。召喚：喚醒石化戰士 2 名（最多 3 名）。
 *           奇美拉：獅身、山羊、蛇尾各自一條血、各自的動作時鐘。山羊施法（落雷、冰柱、睡眠霧）；蛇尾守背後（咬擊、毒霧、纏住甩飛）。
 *               打部位：主角揮刀的落點在山羊或蛇尾的判定框內＝傷害改打那個部位（本體只吃 30%）。部位歸零＝斷落，本體換成斷羊／斷蛇／雙斷圖組。
 *               獅身：撲擊、咬、後踢（主角在背後）、咆哮推開、睡眠中撕咬（主角被睡眠霧睡著時）；雙斷後狂奔衝撞。
 * 素材    : a/p/bosses.json b_ol_minotaur（mn_）、b_ol_medusa（md_）、b_ol_chimera（cl_／cg_／cs_／cb_ 本體、g_ 山羊、s_ 蛇尾）；每格 sk＝掛點、hb＝部位判定框
 * 依賴    : 26_boss、249_ol_base（G.OL.hidden 掩體）、250_ol_mobs（ol_stone_warrior）
 * ========================================================================== */
'use strict';
(function () {
  const B = G.BOSS; if (!B || !B.api) return;
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { play, circle, lane, inCircle, inLane, hit, S, sgn, begin, end, walkTo, TK, HH } = B.api, rndA = B.api.rnd;
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const msTo = (c, i) => { let s = 0; for (let k = 0; k < i && k < c.f.length; k++) s += c.f[k][6]; return s; };
  const idxAt = (c, ms, loop) => { const n = c.f.length, tot = A.dur(c); let t = loop ? ms % tot : ms; if (t >= tot) return n - 1; for (let i = 0; i < n; i++) { t -= c.f[i][6]; if (t < 0) return i; } return n - 1; };
  /* 每位頭目的共用工具 */
  function kit(UK, SM) { SM = SM || 1; const U = () => A.get(UK), CL = n => { const u = U(); return u && u.act[n]; }, K = () => (U() && U().K) || 0.3;
    const sS = y => SM * HH() * SC.depth(y) / (400 * K()), tAt = (n, i) => { const c = CL(n); return c ? Math.max(1, Math.round(msTo(c, i) / TK)) : 30; }, dur = n => { const c = CL(n); return c ? Math.round(A.dur(c) / TK) : 30; };
    const sock = (e, name, n, i, x, y, face) => { const c = CL(n); if (!c || !c.sk) return null; if (i === undefined) i = idxAt(c, e.at, e.aloop || c.loop); const o = c.sk[i] && c.sk[i][name]; if (!o) return null; const fs = c.f[i][8] || 1, s = sS(e.y), f = face || e.face; return [(x === undefined ? e.x : x) + f * o[0] * fs * s, (y === undefined ? e.y : y) + o[1] * fs * s]; };
    const fxs = [], fxP = (n, x, y, o) => { const c = CL(n); if (B.fxNew && c && !(o && o.old) && B.fxNew(n, x, y, Math.max(...c.f.map(q => q[2] * (q[8] || 1))) * sS(y) * ((o && o.k) || 1) * 0.8, (o && o.face) || 1, Object.assign({}, o, { gy: y + Math.max(...c.f.map(q => (q[3] - q[5]) * (q[8] || 1))) * sS(y) * ((o && o.k) || 1) * 0.92 }))) return;   /* r3.592.0：元素特效換新版 */
      fxs.push(Object.assign({ n, x, y, t: 0, face: 1, k: 1, rot: 0 }, o || {})); };
    const fxStep = () => { for (const f of fxs) f.t++; for (let i = fxs.length - 1; i >= 0; i--) { const c = CL(fxs[i].n); if (!c || (c.loop ? fxs[i].t > (fxs[i].life || 60) : fxs[i].t * TK > A.dur(c))) fxs.splice(i, 1); } };
    const fxDraw = under => { const u = U(); for (const f of fxs) { if (!!f.under !== !!under) continue; const c = CL(f.n); if (!c) continue; ctx.save(); ctx.translate(f.x, f.y); if (f.rot) ctx.rotate(f.rot); A.draw(u, A.frameAt(c, f.t * TK), 0, 0, sS(f.y) * f.k, f.face < 0, 1); ctx.restore(); } };
    function drawBody(e, shadowW) { const u = U(); if (!u) return false; if (e.hid || (e.st === 'dead' && e.gone)) return true; let n = e.an === 'run' ? 'walk' : e.an, c = CL(e.actor + '_' + n); if (!c) c = CL(e.actor + '_idle'); if (!c) return true;
      const i = idxAt(c, e.at, e.aloop || c.loop), fr = c.f[i], s = sS(e.y), fl = e.face < 0, a = e.alpha;
      ctx.save(); /* r3.596.0：拿掉頭目腳下的硬邊影子 */ ctx.restore();
      A.draw(u, fr, e.x, e.y, s, fl, a); if (e.flash > 0) { const w = A.white(u, fr), k = s * (fr[8] || 1); ctx.save(); ctx.globalAlpha = e.flash / 10 * a; if (fl) { ctx.translate(e.x * 2, 0); ctx.scale(-1, 1); } ctx.drawImage(w, e.x - fr[4] * k, e.y - fr[5] * k, fr[2] * k, fr[3] * k); ctx.restore(); } return { c, i, s }; }
    return { U, CL, K, sS, tAt, dur, sock, fxs, fxP, fxStep, fxDraw, drawBody }; }
  const toward = e => { e.face = sgn(H.x - e.x) || e.face; };
  const kk = e => HH() * SC.depth(e.y);
  const prjStep = (v, fxP) => { for (const p of v.prj) { p.t++; p.x += p.vx; p.y += p.vy; if (!p.dead && inCircle(p.x, p.y, HH() * 0.4)) { p.dead = 1; hit(p.e, p.m); if (p.hitFx) fxP(p.hitFx, p.x, p.y); if (p.onHit && B.inkFx) { B.inkFx('P3_4', p.x, p.y - HH() * 0.5, HH() * 1.0, ['#62d23c', '#ecffcc', '#22361a'], { life: 380 }); B.impactFx(p.x, p.y, 0.6, ['#62d23c', '#ecffcc', '#22361a']); } } if (p.t > p.life || !SC.walkable(p.x, p.y)) p.dead = 1; } v.prj = v.prj.filter(p => !p.dead); };
  /* 死亡：播完 death 停在指定格（不交給框架的 down） */
  function dieMove(name, hold) { return { go(e, m) { play(e, 'death'); m.L = name.dur(e.actor + '_death'); },
    step(e, m) { if (m.t >= m.L) { e.enc.v.dead = 1; e.mv = null; e.hp = 0; e.st = 'dead'; e.t = 0; e.at = 1e9; e.aloop = false; } return false; } }; }

  /* ============================ 米諾陶洛斯 ============================ */
  const MN = kit('b_ol_minotaur', 0.85), WALLS = [];
  function wallUp(enc) { const e = enc.units[0], cx = SC.def.nodes.arena_center || [846, 630], k = kk(e);
    for (const [dx, dy] of [[-3.2, -0.9], [2.6, 1.0]]) { const x = cx[0] + dx * k, y = cx[1] + dy * k, w = k * 1.6; if (B.stompFx) B.stompFx(x, y, 1.0); const P = [[x - w / 2, y - 8], [x + w / 2, y - 8], [x + w / 2, y + 8], [x - w / 2, y + 8]]; SC.def.obstacles.push(P); WALLS.push({ x, y, P, t: 0, st: 'rise' }); }
    MN.fxs.length; SC.shake = Math.max(SC.shake || 0, 6); G.UI.toast('迷宮的石牆升起來了——引牠撞牆'); }
  function wallDown() { for (const w of WALLS) { w.st = 'sink'; w.t = 0; SC.def.obstacles = SC.def.obstacles.filter(o => o !== w.P); } }
  const mnMV = {
    combo: { go(e, m) { play(e, 'walk', true); },
      cut(e, m, n) { toward(e); play(e, n); m.c = n; m.t0 = m.t; const c = MN.CL('mn_' + n); m.H = (c.evs || [3, 7, 11]).map(i => MN.tAt('mn_' + n, i)); m.L = MN.dur('mn_' + n); const k = kk(e); m.cx = e.x + e.face * k * 1.6; m.cy = e.y; circle(m.cx, m.cy, k * 1.7, m.H[0], '230,60,40'); },
      step(e, m) { const k = kk(e); if (!m.c) { if ((Math.abs(H.x - e.x) < k * 2.2 && Math.abs(H.y - e.y) < 40) || m.t > S(1.4) || walkTo(e, H.x - sgn(H.x - e.x) * k * 1.8, H.y, 2.6)) mnMV.combo.cut(e, m, m.berserk ? 'berserk_slash' : 'axe_combo'); return false; }
        const q = m.t - m.t0, j = m.H.indexOf(q); if (j >= 0) { const c = MN.CL('mn_' + m.c), ev = c.evs[j], side = c.sk[ev] && (j % 2 ? 'axe_left_tip' : 'axe_right_tip'), p = MN.sock(e, side, 'mn_' + m.c, ev) || [m.cx, e.y - k];
          MN.fxP('fx_axe_arc', p[0], p[1], { face: e.face, k: 1.2 }); if (B.slashFx) { B.slashFx(m.cx, m.cy - k * 0.8, k * 1.9, j % 2 ? -e.face : e.face, m.berserk ? ['#e8402a', '#ffd0b0', '#2a0806'] : null, j % 2 ? 'SL2' : 'SL1', j % 2 ? 0.25 : -0.2); B.impactFx(m.cx, m.cy, 1.0); }   /* r3.616.0：巨斧斬弧＋落點塵 */
          if (inCircle(m.cx, m.cy, k * 1.7)) hit(e, m.berserk ? 1.0 : 1.15); }
        return q >= m.L; } },
    charge: { go(e, m) { toward(e); play(e, 'charge'); const c = MN.CL('mn_charge'), k = kk(e); m.A = MN.tAt('mn_charge', 3); m.Bt = MN.tAt('mn_charge', 9); m.L = MN.dur('mn_charge');
        const dx = H.x - e.x, dy = H.y - e.y, d = Math.hypot(dx, dy) || 1; m.ux = dx / d; m.uy = dy / d * 0.7; m.x0 = e.x; m.y0 = e.y; lane(e.x, e.y, e.x + m.ux * k * 7, e.y + m.uy * k * 7, k * 0.9, m.A, '230,90,60'); },
      step(e, m) { const k = kk(e); if (m.t > m.A && m.t <= m.Bt && !m.wall) { const sp = k * 7 / (m.Bt - m.A), nx = e.x + m.ux * sp, ny = e.y + m.uy * sp;
          if (!SC.walkable(nx + m.ux * k * 0.8, ny)) { m.wall = 1; if (B.stompFx) B.stompFx(e.x + m.ux * k * 0.9, e.y, 1.5); begin(e, 'stun'); SC.shake = 10; return false; } e.x = nx; e.y = ny; if ((m.t & 3) === 0 && B.impactFx) B.impactFx(e.x - m.ux * k * 0.8, e.y, 0.8);   /* r3.616.0：衝鋒塵浪、撞牆碎石 */
          if (!m.hit && inCircle(e.x + e.face * k * 0.6, e.y, k * 0.9)) { m.hit = hit(e, 1.4) || 1; if (B.impactFx) B.impactFx(H.x, H.y, 1.0); } }
        return m.t >= m.L; } },
    stun: { go(e, m) { play(e, 'wall_stun'); const c = MN.CL('mn_wall_stun'); m.a0 = msTo(c, 3); m.a1 = msTo(c, 8); m.L = S(2.2); e.vuln = 1; G.UI.toast('撞牆了！趁現在'); },
      step(e, m) { if (m.t < m.L) { if (e.at >= m.a1) e.at = m.a0 + (e.at - m.a1); if (m.t % 14 === 0 && B.dazeFx) { const c = MN.CL('mn_wall_stun'), f = c && c.f[idxAt(c, e.at, false)]; B.dazeFx(e, kk(e), f ? [e.x, e.y - f[5] * (f[8] || 1) * MN.sS(e.y) * 0.9] : null); }   /* 星星繞在頭頂（用畫面上的實際高度） */ return false; } if (!m.out) { m.out = 1; e.at = m.a1; m.E = m.t + Math.round((A.dur(MN.CL('mn_wall_stun')) - m.a1) / TK); } return m.t >= m.E; }, stop(e) { e.vuln = 0; } },
    slam: { go(e, m) { play(e, 'ground_slam'); m.T = MN.tAt('mn_ground_slam', 7); m.L = MN.dur('mn_ground_slam'); circle(e.x, e.y, kk(e) * 2.3, m.T, '230,60,40'); },
      step(e, m) { if (m.t === m.T) { if (!(B.stompFx && B.stompFx(e.x + e.face * kk(e) * 0.6, e.y, 2.3))) MN.fxP('fx_slam_crack', e.x, e.y, { under: 1, k: 1.3 }); SC.shake = 9;   /* r3.616.0：砸地＝大地裂＋碎石 */ if (inCircle(e.x, e.y, kk(e) * 2.3)) hit(e, 1.3); } return m.t >= m.L; } },
    frenzy: { go(e, m) { play(e, 'frenzy'); m.T = MN.tAt('mn_frenzy', 7); m.L = MN.dur('mn_frenzy'); }, step(e, m) { if (m.t === m.T) { const v = e.enc.v; v.berserk = 1; e.atk = Math.round(e.atk * 1.3); SC.shake = 8; if (B.roarFx) B.roarFx(e, ['#e8402a', '#ffd0b0', '#2a0806'], e.face); wallUp(e.enc);   /* r3.616.0：狂暴怒吼 */ v.wallT = S(15); G.UI.banner('米諾陶洛斯　狂暴', '攻擊更快、更痛；引牠撞上石牆'); } return m.t >= m.L; } },
    intro: { go(e, m) { play(e, 'entrance'); m.L = MN.dur('mn_entrance'); }, step(e, m) { return m.t >= m.L; } },
    die: dieMove(MN) };
  B.reg('ol_minotaur', { kit: { melee: { an: 'axe_combo', off: 1.4, r: 1.9, n: 2, part: 'SL2', w: 2.8, P: ['#d8c8a8', '#fff4e0', '#2a2218'], m: 0.95, kb: 1.2 }, close: { an: 'walk', at: 0.3, max: 4.0, v: 24 }, burst: { name: '米諾陶洛斯　狂斧三連！', seq: ['combo', 'slam', 'combo'] } },   /* r3.590.0：普攻／近身／爆發 */
    name: '米諾陶洛斯', sub: '迷宮的囚徒', unit: 'b_ol_minotaur', hpK: 22, atkK: 2.0, nat: 1, dir: 'r', ol: 1, foes: [],
    actors: [{ id: 'mn', name: '米諾陶洛斯', size: 2.4, moves: [] }], mv: mnMV,
    director(enc) { const v = enc.v, e = enc.units[0]; v.t++; if (enc.cd > 0) enc.cd--; MN.fxStep();
      for (const w of WALLS) w.t++; for (let i = WALLS.length - 1; i >= 0; i--) if (WALLS[i].st === 'sink' && WALLS[i].t > 50) WALLS.splice(i, 1);
      if (v.berserk && v.wallT > 0 && --v.wallT === 0) { wallDown(); v.wallCd = S(25); } if (v.berserk && v.wallCd > 0 && --v.wallCd === 0) { wallUp(enc); v.wallT = S(15); }
      if (e.st === 'dead' || v.dying || v.dead) return; if (e.hp <= 1 && !v.dying) { v.dying = 1; wallDown(); if (e.mv) end(e); begin(e, 'die'); return; }
      if (!v.intro) { v.intro = 1; begin(e, 'intro'); enc.cd = S(0.5); return; }
      if (!v.berserk && !v.fz && e.hp <= e.hpMax * 0.5) { v.fz = 1; if (e.mv) end(e); begin(e, 'frenzy'); enc.cd = S(0.6); return; }
      if (e.mv || enc.cd > 0 || e.st === 'hurt') return; const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), k = kk(e);
      const L = d < k * 2.6 ? ['combo', 'combo', 'slam'] : ['charge', 'charge', 'combo']; const kx = pick(L); begin(e, kx, kx === 'combo' ? { berserk: v.berserk } : undefined); enc.cd = S(v.berserk ? rndA(0.5, 0.9) : rndA(0.9, 1.4)); },
    drawUnder(enc) { MN.fxDraw(true); const u = MN.U(), cr = MN.CL('fx_wall_rise'), cs = MN.CL('fx_wall_sink'); },
    drawOver(enc) { MN.fxDraw(false); },
    drawSelf(e) { return !!MN.drawBody(e, 1.0); },
    idle: e => !!(e.enc && e.enc.v && e.enc.v.dying),
    preDamage(e) { const v = e.enc && e.enc.v; return !!(v && (v.dying || v.dead || (e.mv && e.mv.k === 'intro'))); },
    onDamage(e, d) { if (e.vuln) { e.hp = Math.max(1, e.hp - d * 0.5); } return false; },
    floor: e => { const v = e.enc && e.enc.v; return v && !v.dead ? 1 : null; },
    init(enc) { const e = enc.units[0]; enc.name = '迷宮的囚徒　米諾陶洛斯'; e.face = -1; e.vh = 120 * 2.4; WALLS.length = 0; enc.v = { t: 0, prj: [] }; },
    finish() { wallDown(); } });
  /* 石牆：依 y 排序畫（升起／停住／沉下） */
  (function hkO() { const O = G.OCC; if (!O || !O.add) return setTimeout(hkO, 80); const oa = O.add.bind(O); O.add = function (L) { oa(L); if (SC.id !== 'O01' || !WALLS.length) return; const u = MN.U(); if (!u) return;
      for (const w of WALLS) L.push({ y: w.y, oc: { fn: () => { const c = MN.CL(w.st === 'sink' ? 'fx_wall_sink' : 'fx_wall_rise'); if (!c) return; const fr = w.st === 'rise' && w.t * TK >= A.dur(c) ? c.f[c.f.length - 1] : A.frameAt(c, w.t * TK); A.draw(u, fr, w.x, w.y, MN.sS(w.y) * 1.1, false, 1); } } }); }; })();

  /* ============================ 美杜莎 ============================ */
  const MD = kit('b_ol_medusa');
  const mdArrow = (e, p, ang, o) => { const q = Object.assign({ e, x: p[0], y: e.y, z: e.y - p[1], vx: Math.cos(ang) * 7.5, vy: Math.sin(ang) * 7.5 * 0.6, t: 0, life: 90, m: 0.8, rot: ang }, o || {}); e.enc.v.prj.push(q);
    if (B.T5 && B.T5() && B.T5().ep('PR5') && B.T5().ep('SL6')) { const T = B.T5(), at = () => q.dead ? null : [q.x, q.y - q.z], r = Math.atan2(q.vy, q.vx), k = kk(e);   /* r3.618.0：毒箭（箭身＋綠色拖光），命中濺毒 */
      T.part('SL6', q.x, q.y - q.z, k * 1.6, { rot: r, life: 1500, mode: 'lighter', col: '#7bd860', a: 0.85, at, sy: 0.5, fi: 0.02, fp: 6 }); T.part('PR5', q.x, q.y - q.z, k * 0.9, { rot: r, life: 1500, mode: 'source-over', col: '#d8e8c8', a: 1, at, fi: 0.02, fp: 6 }); }
    q.onHit = 1; return q; };
  const mdMV = {
    bow: { go(e, m) { toward(e); play(e, 'bow_shot'); m.T = MD.tAt('md_bow_shot', 5); m.L = MD.dur('md_bow_shot'); m.a = Math.atan2((H.y - e.y) / 0.6, H.x - e.x); lane(e.x, e.y, e.x + Math.cos(m.a) * kk(e) * 7, e.y + Math.sin(m.a) * kk(e) * 7 * 0.6, kk(e) * 0.35, m.T, '120,200,90'); },
      step(e, m) { if (m.t === m.T) { const p = MD.sock(e, 'bow', 'md_bow_shot', 5) || [e.x, e.y - kk(e)]; mdArrow(e, p, m.a, { m: 0.9 }); } return m.t >= m.L; } },
    volley: { go(e, m) { toward(e); play(e, 'snake_volley'); m.T = MD.tAt('md_snake_volley', 6); m.L = MD.dur('md_snake_volley'); m.a = Math.atan2((H.y - e.y) / 0.6, H.x - e.x); for (const da of [-0.25, 0, 0.25]) lane(e.x, e.y, e.x + Math.cos(m.a + da) * kk(e) * 7, e.y + Math.sin(m.a + da) * kk(e) * 7 * 0.6, kk(e) * 0.3, m.T, '120,200,90'); },
      step(e, m) { if (m.t === m.T) ['snake_1', 'snake_2', 'snake_3'].forEach((sn, i) => { const p = MD.sock(e, sn, 'md_snake_volley', 6) || [e.x, e.y - kk(e)]; mdArrow(e, p, m.a + [-0.25, 0, 0.25][i], { m: 0.6 }); }); return m.t >= m.L; } },
    gaze: { go(e, m) { toward(e); play(e, 'gaze'); const c = MD.CL('md_gaze'); m.F = [6, 7, 8, 9, 10].map(i => MD.tAt('md_gaze', i)); m.L = MD.dur('md_gaze'); m.done = 0;
        if (!e.enc.v.hint) { e.enc.v.hint = 1; G.UI.banner('美杜莎的凝視', '背對她，或躲到石像後面'); } else G.UI.toast('凝視——背對她或躲到石像後面'); },
      step(e, m) { if (m.F.includes(m.t)) { const p = MD.sock(e, 'eye', 'md_gaze', m.F.indexOf(m.t) + 6) || [e.x, e.y - kk(e) * 1.2]; MD.fxP('fx_gaze_cone', p[0], p[1], { face: e.face, k: 1.3 });
          const facing = Math.sign(e.x - G.H.x) === Math.sign(G.H.face || 1), hid = G.OL && G.OL.hidden(e.x, e.y, G.H.x, G.H.y);
          if (!m.done && facing && !hid && Math.hypot(G.H.x - e.x, G.H.y - e.y) < kk(e) * 9) { m.done = 1; G.H._stn = Math.max(G.H._stn || 0, 90); MD.fxP('fx_petrify', G.H.x, G.H.y); hit(e, 0.9); G.UI.toast('被石化了！'); } }
        if (m.t >= m.L) { begin(e, 'sorrow'); return false; } return false; } },
    sorrow: { go(e, m) { play(e, 'sorrow'); m.L = MD.dur('md_sorrow'); e.vuln = 1; }, step(e, m) { if (m.t % 18 === 0 && B.inkFx) B.inkFx('SP7', e.x + (Math.random() - 0.5) * kk(e) * 0.6, e.y - kk(e) * 0.9, kk(e) * 1.4, ['#6aa078', '#e0f0e4', '#101c14'], { life: 900, rise: 40, a: 0.8 }); return m.t >= m.L; },   /* r3.618.0：悲嘆——青灰哀煙升起（破綻期） */ stop(e) { e.vuln = 0; } },
    summon: { go(e, m) { play(e, 'summon_statues'); m.T = MD.tAt('md_summon_statues', 7); m.L = MD.dur('md_summon_statues'); },
      step(e, m) { if (m.t === m.T) { const n = G.E.filter(o => o.olSum && o.st !== 'dead' && o.hp > 0).length; const L = (G.OL && G.OL.L() && G.OL.L().O02 && G.OL.L().O02.covers) || []; let c = 0;
          for (const cv of L) { if (n + c >= 3 || c >= 2) break; const p = SC.snap(cv.pos[0] + 30, cv.pos[1] + 20, 'walk', 120); if (!p) continue; const o = G.spawnOni(p[0], p[1], 10, e.lv, 'ol_stone_warrior'); if (o) { o.olSum = 1; c++; } } } return m.t >= m.L; } },
    intro: { go(e, m) { play(e, 'entrance'); m.L = MD.dur('md_entrance'); }, step(e, m) { return m.t >= m.L; } },
    die: dieMove(MD) };
  B.reg('ol_medusa', { kit: { burst: { name: '美杜莎　蛇髮連射！', seq: ['bow', 'volley', 'bow'] } },   /* r3.590.0：普攻／近身／爆發 */
    name: '美杜莎', sub: '石像之庭的女主人', unit: 'b_ol_medusa', hpK: 20, atkK: 1.9, nat: 1, dir: 'r', ol: 1, foes: ['ol_stone_warrior'],
    actors: [{ id: 'md', name: '美杜莎', size: 1.3, moves: [] }], mv: mdMV,
    director(enc) { const v = enc.v, e = enc.units[0]; v.t++; if (enc.cd > 0) enc.cd--; MD.fxStep(); prjStep(v, MD.fxP); for (const k in v.cd) if (v.cd[k] > 0) v.cd[k]--;
      if (e.st === 'dead' || v.dying || v.dead) return; if (e.hp <= 1 && !v.dying) { v.dying = 1; if (e.mv) end(e); begin(e, 'die'); return; }
      if (!v.intro) { v.intro = 1; begin(e, 'intro'); enc.cd = S(0.5); return; }
      if (e.mv || enc.cd > 0 || e.st === 'hurt') return; let L = ['bow', 'volley', 'bow'];
      if (!(v.cd.gaze > 0)) { L = ['gaze']; v.cd.gaze = S(e.hp < e.hpMax * 0.5 ? 9 : 13); } else if (!(v.cd.sum > 0) && e.hp < e.hpMax * 0.75) { L = ['summon']; v.cd.sum = S(22); }
      begin(e, pick(L)); enc.cd = S(rndA(0.9, 1.4)); },
    drawUnder() { MD.fxDraw(true); },
    drawOver(enc) { const u = MD.U(); for (const p of enc.v.prj) { const c = MD.CL('fx_venom_arrow'); if (!c) continue; ctx.save(); ctx.translate(p.x, p.y - p.z); ctx.rotate(Math.atan2(p.vy, p.vx)); A.draw(u, A.frameAt(c, p.t * TK), 0, 0, MD.sS(p.y), false, 1); ctx.restore(); } MD.fxDraw(false); },
    drawSelf(e) { return !!MD.drawBody(e, 0.32); },
    idle: e => !!(e.enc && e.enc.v && e.enc.v.dying),
    preDamage(e) { const v = e.enc && e.enc.v; return !!(v && (v.dying || v.dead || (e.mv && e.mv.k === 'intro'))); },
    onDamage(e, d) { if (e.vuln) e.hp = Math.max(1, e.hp - d * 0.5); return false; },
    floor: e => { const v = e.enc && e.enc.v; return v && !v.dead ? 1 : null; },
    init(enc) { const e = enc.units[0]; enc.name = '石像之庭的女主人　美杜莎'; e.face = -1; e.vh = 156; enc.v = { t: 0, prj: [], cd: { gaze: S(5), sum: 0 } }; },
    finish() { for (const o of G.E) if (o.olSum && o.st !== 'dead') { o.hp = 0; G.damageOni(o, 99, true); } } });

  /* ============================ 奇美拉 ============================ */
  const CH = kit('b_ol_chimera', 0.75);
  const bodyPre = v => v.goat.alive && v.serp.alive ? 'cl' : !v.goat.alive && v.serp.alive ? 'cg' : v.goat.alive ? 'cs' : 'cb';
  const pset = (P, an) => { P.an = an; P.t0 = G.t; };
  const pClip = P => CH.CL(P.an), pDone = P => { const c = pClip(P); return !c || c.loop ? false : (G.t - P.t0) * TK >= A.dur(c); };
  /* 部位掛點（本體目前格的 goat_mount／serpent_mount）＋判定框（世界座標） */
  function mountOf(e, key) { const sk = (key === 'serp' ? 'serpent' : key) + '_mount'; return CH.sock(e, sk, e.actor + '_' + (e.an === 'run' ? 'walk' : e.an)) || CH.sock(e, sk, 'cl_idle', 0); }   /* r3.614.0：蛇尾掛點名是 serpent_mount（原本找 serp_mount 找不到 → 蛇尾不畫、也打不到） */
  function partBox(e, P, key) { const c = pClip(P), M = mountOf(e, key); if (!c || !c.hb || !M) return null; const i = idxAt(c, (G.t - P.t0) * TK, c.loop); let b = c.hb[i]; if (!b) return null;
    if (key === 'serp') { const f = c.f[i]; b = [Math.min(b[0], -f[4]), Math.min(b[1], -f[5]), Math.max(b[2], f[2] - f[4]), Math.max(b[3], f[3] - f[5])]; }   /* r3.614.0：蛇尾判定原本只框蛇頭（36×27、在背上高處，揮刀碰不到）→ 改框整條蛇尾 */ const s = CH.sS(e.y) * (c.f[i][8] || 1), xs = [M[0] + e.face * b[0] * s, M[0] + e.face * b[2] * s];
    return [Math.min(...xs), M[1] + b[1] * s, Math.max(...xs), M[1] + b[3] * s]; }
  B._chPB = (e, key) => partBox(e, e.enc.v[key], key);   /* 測試用 */
  function sever(e, key) { const v = e.enc.v, P = v[key]; P.alive = false; P.dying = 1; pset(P, key === 'goat' ? 'g_severed' : 's_severed'); e.actor = bodyPre(v); SC.shake = 8;
    G.UI.banner(key === 'goat' ? '山羊頭斷落' : '蛇尾斷落', !v.goat.alive && !v.serp.alive ? '奇美拉發狂了' : '另一個部位還在'); if (key === 'serp' && v.held) { v.held = 0; G.H._stn = 0; } }
  const chMV = {
    pounce: { go(e, m) { toward(e); play(e, 'pounce'); m.T = CH.tAt(e.actor + '_pounce', 8); m.J0 = CH.tAt(e.actor + '_pounce', 3); m.L = CH.dur(e.actor + '_pounce'); m.x0 = e.x; m.y0 = e.y;
        const p = SC.snap(H.x - e.face * kk(e) * 1.2, H.y, 'walk', 160) || [H.x, H.y]; m.tx = p[0]; m.ty = p[1]; circle(H.x, H.y, kk(e) * 1.4, m.T, '230,60,40'); m.hx = H.x; m.hy = H.y; },
      step(e, m) { if (m.t > m.J0 && m.t <= m.T) { const q = (m.t - m.J0) / (m.T - m.J0); e.x = m.x0 + (m.tx - m.x0) * q; e.y = m.y0 + (m.ty - m.y0) * q; } if (m.t === m.T) { SC.shake = 8; if (B.stompFx) { B.stompFx(m.tx, m.ty, 1.3); B.clawFx(m.tx + e.face * kk(e) * 0.6, m.ty - kk(e) * 0.5, kk(e) * 1.2, e.face, null, 'CL2'); }   /* r3.612.0：落地地裂＋爪痕 */
          if (inCircle(m.hx, m.hy, kk(e) * 1.4)) hit(e, 1.4); } return m.t >= m.L; } },
    bite: { go(e, m) { play(e, 'walk', true); }, cut(e, m) { toward(e); play(e, 'bite'); m.c = 1; m.t0 = m.t; m.T = CH.tAt(e.actor + '_bite', 5); m.L = CH.dur(e.actor + '_bite'); m.cx = e.x + e.face * kk(e) * 2.2; circle(m.cx, e.y, kk(e) * 1.2, m.T, '230,60,40'); },
      step(e, m) { if (!m.c) { if ((Math.abs(H.x - e.x) < kk(e) * 2.8 && Math.abs(H.y - e.y) < 40) || m.t > S(1.3) || walkTo(e, H.x - sgn(H.x - e.x) * kk(e) * 2.4, H.y, 2.4)) chMV.bite.cut(e, m); return false; }
        const q = m.t - m.t0; if (q === m.T) { if (B.biteFx) B.biteFx(m.cx, e.y - kk(e) * 0.55, kk(e) * 1.3, e.face); if (inCircle(m.cx, e.y, kk(e) * 1.2)) hit(e, 1.2); } return q >= m.L; } },   /* r3.612.0：咬合 */
    kick: { go(e, m) { play(e, 'back_kick'); m.T = CH.tAt(e.actor + '_back_kick', 5); m.L = CH.dur(e.actor + '_back_kick'); m.cx = e.x - e.face * kk(e) * 2.2; circle(m.cx, e.y, kk(e) * 1.2, m.T, '230,60,40'); },
      step(e, m) { if (m.t === m.T && B.impactFx) { B.impactFx(m.cx, e.y, 1.1); B.clawFx(m.cx, e.y - kk(e) * 0.35, kk(e) * 1.1, -e.face, null, 'CL5'); }   /* r3.612.0：後踢塵爆（不再是白色地爆） */
        if (m.t === m.T && inCircle(m.cx, e.y, kk(e) * 1.2)) { hit(e, 1.2); if (G.knockHero) G.knockHero(e.x, e.y, 1.6); } return m.t >= m.L; } },
    roar: { go(e, m) { toward(e); play(e, 'roar_knockback'); m.T = CH.tAt(e.actor + '_roar_knockback', 6); m.L = CH.dur(e.actor + '_roar_knockback'); lane(e.x, e.y, e.x + e.face * kk(e) * 6, e.y, kk(e) * 1.2, m.T, '220,200,160'); },
      step(e, m) { if (m.t === m.T) { const p = CH.sock(e, 'mouth') || [e.x + e.face * kk(e) * 2, e.y - kk(e) * 1.5]; CH.fxP('fx_roar_wave', p[0], e.y - kk(e) * 0.8, { face: e.face, k: 1.2 }); SC.shake = 6;
          if (inLane(e.x, e.y, e.x + e.face * kk(e) * 6, e.y, kk(e) * 1.2)) { hit(e, 0.8); if (G.knockHero) G.knockHero(e.x, e.y, 2.2, [e.face, 0]); } } return m.t >= m.L; } },
    maul: { go(e, m) { toward(e); e.x = G.H.x - e.face * kk(e) * 2; play(e, 'sleep_maul'); m.H = [5, 8].map(i => CH.tAt(e.actor + '_sleep_maul', i)); m.L = CH.dur(e.actor + '_sleep_maul'); },
      step(e, m) { if (m.H.includes(m.t) && B.clawFx) B.clawFx(e.x + e.face * kk(e) * 2, e.y - kk(e) * 0.6, kk(e) * 1.4, m.t === m.H[0] ? e.face : -e.face, null, m.t === m.H[0] ? 'CL8' : 'CL2');   /* r3.612.0：兩下撕抓 */
        if (m.H.includes(m.t) && inCircle(e.x + e.face * kk(e) * 2, e.y, kk(e) * 1.3)) hit(e, 1.3); return m.t >= m.L; } },
    rampage: { go(e, m) { toward(e); play(e, 'last_rampage', true); m.x0 = e.x; m.y0 = e.y; const dx = H.x - e.x, dy = H.y - e.y, d = Math.hypot(dx, dy) || 1; m.ux = dx / d; m.uy = dy / d * 0.7; m.L = S(1.1); lane(e.x, e.y, e.x + m.ux * kk(e) * 8, e.y + m.uy * kk(e) * 8, kk(e) * 1.0, S(0.5), '230,60,40'); },
      step(e, m) { if (m.t > S(0.5) && m.t < m.L) { const sp = kk(e) * 8 / (m.L - S(0.5)), nx = e.x + m.ux * sp, ny = e.y + m.uy * sp; if (SC.walkable(nx, ny)) { e.x = nx; e.y = ny; } if ((m.t & 7) === 0 && B.impactFx) B.impactFx(e.x - m.ux * kk(e) * 0.8, e.y, 0.8);   /* r3.612.0：狂奔塵浪 */ if (!m.hit && inCircle(e.x + e.face * kk(e), e.y, kk(e) * 1.2)) m.hit = hit(e, 1.5) || 1; } return m.t >= m.L; } },
    intro: { go(e, m) { play(e, 'entrance'); m.L = CH.dur('cl_entrance'); }, step(e, m) { return m.t >= m.L; } },
    die: dieMove(CH) };
  /* 山羊、蛇尾的 AI（各自的時鐘） */
  function partsStep(enc) { const v = enc.v, e = enc.units[0], k = kk(e); if (e.st === 'dead') return;
    const g = v.goat, s = v.serp;
    if (g.alive && !v.dying) { if (pDone(g)) pset(g, 'g_idle');
      if (g.an === 'g_idle' && --g.cd <= 0) { const opt = ['g_cast_lightning', 'g_cast_ice'].concat(G.H._stn > 0 ? [] : ['g_cast_sleep']), an = pick(opt); pset(g, an); g.cd = S(rndA(4.5, 6.5)); g.tx = G.H.x; g.ty = G.H.y; g.fired = 0;
        const T = Math.round(msTo(CH.CL(an), an === 'g_cast_sleep' ? 8 : 7) / TK); g.T = T; circle(g.tx, g.ty, k * (an === 'g_cast_sleep' ? 1.3 : 0.9), T, an === 'g_cast_ice' ? '120,190,255' : an === 'g_cast_sleep' ? '200,170,255' : '255,230,120'); }
      if (g.an !== 'g_idle' && !g.fired && g.T && G.t - g.t0 >= g.T && /cast/.test(g.an)) { g.fired = 1;
        if (g.an === 'g_cast_lightning') { CH.fxP('fx_lightning', g.tx, g.ty, { k: 1.1 }); if (inCircle(g.tx, g.ty, k * 0.9)) hit(e, 1.0); }
        else if (g.an === 'g_cast_ice') { CH.fxP('fx_ice_spike', g.tx, g.ty, { k: 1.1 }); if (inCircle(g.tx, g.ty, k * 0.9)) { hit(e, 0.9); } }
        else { CH.fxP('fx_sleep_mist', g.tx, g.ty - k * 0.4, { k: 1.4 }); if (inCircle(g.tx, g.ty, k * 1.3)) { G.H._stn = Math.max(G.H._stn || 0, S(2)); v.sleep = G.t + S(2); G.UI.toast('睡著了——快醒醒！'); } } } }
    else if (g.dying && pDone(g)) g.dying = 0;
    if (s.alive && !v.dying) { if (pDone(s)) { if (s.an === 's_grab_throw' && v.held) { v.held = 0; } pset(s, 's_idle'); }
      const behind = Math.sign(G.H.x - e.x) === -e.face && Math.abs(G.H.x - e.x) < k * 4 && Math.abs(G.H.y - e.y) < 50;
      if (s.an === 's_idle' && --s.cd <= 0 && behind) { const an = pick(['s_strike', 's_strike', 's_miasma', 's_grab_throw']); pset(s, an); s.cd = S(rndA(2.5, 4)); s.fired = []; s.hx = e.x - e.face * k * 2.6; circle(s.hx, e.y, k * 1.1, Math.round(msTo(CH.CL(an), an === 's_miasma' ? 6 : 5) / TK), '150,220,100'); }
      const c = pClip(s), tt = G.t - s.t0; if (c && c.evs && s.fired) c.evs.forEach((i, j) => { const T = Math.round(msTo(c, i) / TK); if (tt === T && !s.fired[j]) { s.fired[j] = 1;
          if (s.an === 's_strike' && B.biteFx) B.biteFx(s.hx, e.y - k * 0.6, k * 1.2, -e.face, ['#7bc96f', '#e6ffd0', '#14280c']);   /* r3.614.0：蛇咬（綠） */
          if (s.an === 's_strike' && inCircle(s.hx, e.y, k * 1.1)) hit(e, 1.0);
          if (s.an === 's_miasma') { CH.fxP('fx_miasma', s.hx, e.y, { loop: 1, life: S(3), under: 1 }); v.mi = { x: s.hx, y: e.y, t: S(3) }; }
          if (s.an === 's_grab_throw') { if (j === 0 && inCircle(s.hx, e.y, k * 1.1)) { v.held = 1; G.H._stn = Math.max(G.H._stn || 0, S(1)); G.UI.toast('被蛇尾纏住了'); } if (j === 1 && v.held) { v.held = 0; hit(e, 1.2); if (B.impactFx) B.impactFx(G.H.x, G.H.y, 1.0); if (G.knockHero) G.knockHero(e.x, e.y, 2.5, [e.face, 0]); } } } }); }
    else if (s.dying && pDone(s)) s.dying = 0;
    if (v.mi && v.mi.t > 0) { v.mi.t--; if (v.mi.t % 30 === 0 && inCircle(v.mi.x, v.mi.y, k * 1.2)) hit(e, 0.3); } }
  function drawPart(e, P, key) { const c = pClip(P); if (!c) return; if (!P.alive && !P.dying && !P.rest) return; const M = mountOf(e, key); if (!M) return; const i = idxAt(c, (G.t - P.t0) * TK, c.loop); A.draw(CH.U(), c.f[i], M[0], M[1], CH.sS(e.y), e.face < 0, e.alpha);
    if (P.flash > 0) { P.flash--; const fr = c.f[i], w = A.white(CH.U(), fr), s2 = CH.sS(e.y) * (fr[8] || 1); ctx.save(); ctx.globalAlpha = P.flash / 8; if (e.face < 0) { ctx.translate(M[0] * 2, 0); ctx.scale(-1, 1); } ctx.drawImage(w, M[0] - fr[4] * s2, M[1] - fr[5] * s2, fr[2] * s2, fr[3] * s2); ctx.restore(); } }
  B.reg('ol_chimera', { kit: { melee: { an: 'bite', off: 1.4, r: 1.8, n: 2, part: 'SL2', w: 2.6, P: ['#ff5a18', '#ffe0b0', '#3a1408'], m: 0.9 }, close: { an: 'walk', at: 0.3, max: 4.4, v: 28, jump: 1, stop: 1.4 }, burst: { name: '奇美拉　三頭亂咬！', seq: ['bite', 'pounce', 'kick'] } },   /* r3.590.0：普攻／近身／爆發 */
    name: '奇美拉', sub: '呂基亞的三頭獸', unit: 'b_ol_chimera', hpK: 24, atkK: 2.0, nat: 1, dir: 'r', ol: 1, foes: [],
    actors: [{ id: 'cl', name: '奇美拉', size: 2.2, moves: [] }], mv: chMV,
    director(enc) { const v = enc.v, e = enc.units[0]; v.t++; if (enc.cd > 0) enc.cd--; CH.fxStep(); partsStep(enc);
      if (e.st === 'dead' || v.dying || v.dead) return; if (e.hp <= 1 && !v.dying) { v.dying = 1; if (e.mv) end(e); for (const P of [v.goat, v.serp]) if (P.alive) { pset(P, P === v.goat ? 'g_death_rest' : 's_death_rest'); P.rest = 1; } begin(e, 'die'); return; }
      if (!v.intro) { v.intro = 1; begin(e, 'intro'); enc.cd = S(0.5); return; }
      if (e.mv || enc.cd > 0 || e.st === 'hurt') return; const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), k = kk(e), behind = Math.sign(H.x - e.x) === -e.face && Math.abs(H.x - e.x) < k * 3;
      let L; if (v.sleep > G.t) L = ['maul']; else if (!v.goat.alive && !v.serp.alive) L = d > k * 2.5 ? ['rampage', 'rampage', 'pounce'] : ['bite', 'roar', 'rampage'];
      else L = behind && !v.serp.alive ? ['kick'] : behind ? ['kick', 'roar'] : d > k * 3.5 ? ['pounce', 'pounce', 'roar'] : ['bite', 'bite', 'roar', 'pounce'];
      begin(e, pick(L)); enc.cd = S(!v.goat.alive && !v.serp.alive ? rndA(0.5, 0.9) : rndA(0.9, 1.4)); },
    drawUnder() { CH.fxDraw(true); },
    drawOver(enc) { CH.fxDraw(false); },
    drawSelf(e) { const v = e.enc.v; if (e.hid) return true; const r = CH.drawBody(e, 1.2); if (!r) return false; const parts = [['serp', v.serp], ['goat', v.goat]].sort((a, b) => ((pClip(a[1]) || {}).z || [1])[0] - ((pClip(b[1]) || {}).z || [1])[0]);
      for (const [key, P] of parts) drawPart(e, P, key); return true; },
    idle: e => !!(e.enc && e.enc.v && e.enc.v.dying),
    preDamage(e) { const v = e.enc && e.enc.v; return !!(v && (v.dying || v.dead || (e.mv && e.mv.k === 'intro'))); },
    /* 部位：主角揮刀的落點在判定框內 → 傷害改打部位（本體只吃 30%） */
    onDamage(e, d) { const v = e.enc.v, Hh = G.H, k = kk(e), px = Hh.x + (Hh.face || 1) * k * 0.9, py = Hh.y - k * 0.7;
      for (const [key, P] of [['goat', v.goat], ['serp', v.serp]]) { if (!P.alive) continue; const b = partBox(e, P, key); if (b && px >= b[0] - k * 0.3 && px <= b[2] + k * 0.3 && py >= b[1] - k * 0.5 && py <= b[3] + k * 0.5) {
          e.hp = Math.min(e.hpMax, e.hp + d * 0.7); P.hp -= d; P.flash = 6; if (P.an === (key === 'goat' ? 'g_idle' : 's_idle')) pset(P, key === 'goat' ? 'g_hurt' : 's_hurt'); if (P.hp <= 0) sever(e, key); return false; } }
      return false; },
    floor: e => { const v = e.enc && e.enc.v; return v && !v.dead ? 1 : null; },
    init(enc) { const e = enc.units[0]; enc.name = '呂基亞的三頭獸　奇美拉'; e.face = -1; e.vh = 120 * 2.2; const ph = e.hpMax * 0.28;
      enc.v = { t: 0, prj: [], goat: { alive: true, hp: ph, hpMax: ph, an: 'g_idle', t0: G.t, cd: S(3) }, serp: { alive: true, hp: ph, hpMax: ph, an: 's_idle', t0: G.t, cd: S(2) }, sleep: 0 }; },
    finish(enc) { if (enc.v.held) G.H._stn = 0; } });
  /* 部位血條：頭目血條下方兩條小條 */
  (function hkUI() { const U0 = G.UI && G.UI.draw; if (!U0) return setTimeout(hkUI, 80); const ui0 = G.UI.draw.bind(G.UI); G.UI.draw = function () { ui0(); const enc = B.enc; if (!enc || enc.id !== 'ol_chimera' || enc.done || G.mode !== 'play') return; const v = enc.v, c = G.ctx, W = G.LW;
      [['山羊', v.goat], ['蛇尾', v.serp]].forEach(([n, P], i) => { const x = W / 2 - 170 + i * 180, y = 92; c.save(); c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(x, y, 160, 9); c.fillStyle = P.alive ? (i ? '#7bc96f' : '#e0c46a') : '#555'; c.fillRect(x + 1, y + 1, 158 * Math.max(0, P.hp / P.hpMax), 7); c.restore(); G.txt(n + (P.alive ? '' : '（斷）'), x, y - 4, 10, '#f3ead8', 'left', G.FONT, 700); }); }; })();

  if (G.GDB) { G.GDB.L.ol_minotaur = { map: 'O01', at: [846, 630], name: '米諾陶洛斯' }; G.GDB.L.ol_medusa = { map: 'O02', at: [828, 648], name: '美杜莎' }; G.GDB.L.ol_chimera = { map: 'O03', at: [834, 612], name: '奇美拉' }; }
  /* ---------- r3.660.0：神級特效 GX（宙斯起；北歐之後共用）：鋸齒雷電、天雷、地面電紋、焦痕、手上聚雷、畫面閃白／變暗 ---------- */
  const GX = { Z: [], S: [], fl: 0, flC: '255,250,230', dim: 0, dimT: 0 };
  const TH0 = ['#8fb8ff', '#f0f6ff', '#141c3a'];
  function jag(z) { const n = z.seg, dx = z.x1 - z.x0, dy = z.y1 - z.y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, P = [[z.x0, z.y0]];
    for (let i = 1; i < n; i++) { const t = i / n, o = (Math.random() * 2 - 1) * z.amp * L * Math.sin(Math.PI * t) * (z.taper ? 1 - t * 0.5 : 1); P.push([z.x0 + dx * t + nx * o, z.y0 + dy * t + ny * o * (z.sy || 1)]); }
    P.push([z.x1, z.y1]); z.p = P; z.b = [];
    for (let j = 0; j < z.br; j++) { const i = 1 + Math.floor(Math.random() * (n - 2)), q = P[i], a = Math.atan2(dy, dx) + (Math.random() < 0.5 ? -1 : 1) * (0.4 + Math.random() * 0.6), l = L * (0.15 + Math.random() * 0.25), B2 = [q];
      for (let k = 1; k <= 4; k++) B2.push([q[0] + Math.cos(a) * l * k / 4 + (Math.random() - 0.5) * l * 0.25, q[1] + Math.sin(a) * l * k / 4 * (z.sy || 1) + (Math.random() - 0.5) * l * 0.25]); z.b.push(B2); } }
  GX.zap = (x0, y0, x1, y1, o) => { const z = Object.assign({ x0, y0, x1, y1, t: 0, life: 12, w: 6, col: '255,222,120', core: '255,255,250', br: 2, seg: 12, amp: 0.1, rs: 2, a: 1 }, o || {}); GX.Z.push(z); if (GX.Z.length > 140) GX.Z.shift(); return z; };
  GX.flash = (a, col) => { GX.fl = Math.max(GX.fl, a); GX.flC = col || '255,250,230'; };
  GX.darken = (a, t) => { GX.dim = Math.max(GX.dimT > 0 ? GX.dim : 0, a); GX.dimT = Math.max(GX.dimT, t); };
  GX.scar = (x, y, r, life) => { if (GX.S.length > 24) GX.S.shift(); const cr = []; for (let i = 0; i < 7; i++) { const a = Math.random() * 6.283, L = r * (0.5 + Math.random() * 0.6), P = [[0, 0]]; for (let k = 1; k <= 4; k++) P.push([Math.cos(a) * L * k / 4 + (Math.random() - 0.5) * r * 0.15, (Math.sin(a) * L * k / 4 + (Math.random() - 0.5) * r * 0.15) * 0.5]); cr.push(P); }
    GX.S.push({ x, y, r, t: 0, life: life || S(1.6), cr }); };
  /* 地面放射電紋：n 道，沿地面（y 壓扁） */
  GX.cracks = (x, y, R, n, o) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * 0.4, l = R * (0.7 + Math.random() * 0.4); GX.zap(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l * 0.5, Object.assign({ w: R * 0.03, life: 16, br: 1, seg: 8, amp: 0.16, sy: 0.5, taper: 1 }, o || {})); } };
  /* 天雷：從上空劈下（有元素特效就疊 ELFX 落雷）＋閃白＋焦痕＋電紋 */
  GX.godBolt = (x, y, s, o) => { o = o || {}; const k = HH() * SC.depth(y) * (s || 1), EL = G.YSK && G.YSK.ELFX;
    if (EL && EL.KIND && EL.on) EL.KIND.strike(null, {}, o.P || TH0, x, y, k * 0.8, 30, y, 0.9);
    const top = y - k * 7; for (let i = 0; i < 2; i++) GX.zap(x + (Math.random() - 0.5) * k * 0.6, top, x, y - k * 0.1, { w: k * (i ? 0.03 : 0.065), life: 14, br: 3, seg: 18, amp: 0.07, rs: 2, col: o.col || '200,220,255' });
    GX.cracks(x, y, k * 1.3, 6, { col: o.col || '200,220,255' }); GX.scar(x, y, k * 0.9); GX.flash(o.fl == null ? 0.35 : o.fl); SC.shake = Math.max(SC.shake || 0, o.sh || 10); };
  /* 手上聚雷：在 fn() 給的位置一直冒短電弧（fn 回 null＝結束） */
  GX.charge = (fn, life, r, col) => { const c = { t: 0, life, fn, r, col: col || '255,226,130', ch: 1 }; GX.Z.push(c); return c; };
  GX.step = () => { for (const z of GX.Z) { z.t++; if (z.ch && z.t % 2 === 0) { const p = z.fn(); if (!p) { z.t = z.life; continue; } const r = z.r * (0.6 + 0.4 * Math.min(1, z.t / 12)); for (let i = 0; i < 2; i++) { const a = Math.random() * 6.283, b = a + (Math.random() - 0.5) * 2; GX.zap(p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, p[0] + Math.cos(b) * r * 0.2, p[1] + Math.sin(b) * r * 0.2, { w: r * 0.08, life: 4, br: 0, seg: 5, amp: 0.25, col: z.col }); } } }
    GX.Z = GX.Z.filter(z => z.t < z.life); for (const q of GX.S) q.t++; GX.S = GX.S.filter(q => q.t < q.life); GX.fl *= 0.82; if (GX.fl < 0.02) GX.fl = 0; if (GX.dimT > 0 && --GX.dimT === 0) GX.dim = 0; };
  const path = P => { ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) ctx.lineTo(P[i][0], P[i][1]); ctx.stroke(); };
  GX.drawUnder = () => { if (!GX.S.length) return; ctx.save(); for (const q of GX.S) { const a = Math.min(1, (q.life - q.t) / S(0.6)) * 0.75; ctx.translate(q.x, q.y); ctx.globalAlpha = a;
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, q.r); g.addColorStop(0, 'rgba(30,22,16,.55)'); g.addColorStop(0.6, 'rgba(40,30,22,.22)'); g.addColorStop(1, 'rgba(30,24,20,0)'); ctx.fillStyle = g; ctx.scale(1, 0.45); ctx.beginPath(); ctx.arc(0, 0, q.r, 0, 6.283); ctx.fill(); ctx.scale(1, 1 / 0.45);
      ctx.strokeStyle = 'rgba(40,26,18,.5)'; ctx.lineWidth = Math.max(1, q.r * 0.018); for (const P of q.cr) path(P); if (q.t < S(0.5)) { ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(255,200,120,${0.6 * (1 - q.t / S(0.5))})`; ctx.lineWidth = Math.max(1, q.r * 0.03); for (const P of q.cr) path(P); ctx.globalCompositeOperation = 'source-over'; }
      ctx.translate(-q.x, -q.y); } ctx.restore(); };
  GX.draw = () => { if (!GX.Z.length) return; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = ctx.lineJoin = 'round';
    for (const z of GX.Z) { if (z.ch) continue; if (!z.p || z.t % z.rs === 0) jag(z); const f = 1 - z.t / z.life, a = z.a * (z.t < 2 ? 1 : f * (0.55 + 0.45 * Math.random()));
      ctx.strokeStyle = `rgba(${z.col},${0.22 * a})`; ctx.lineWidth = z.w * 2.6; path(z.p); ctx.strokeStyle = `rgba(${z.col},${0.85 * a})`; ctx.lineWidth = z.w; path(z.p); ctx.strokeStyle = `rgba(${z.core},${a})`; ctx.lineWidth = Math.max(1, z.w * 0.35); path(z.p);
      ctx.strokeStyle = `rgba(${z.col},${0.7 * a})`; ctx.lineWidth = Math.max(1, z.w * 0.45); for (const P of z.b) path(P); } ctx.restore(); };
  GX.drawScreen = () => { if (!GX.fl && !GX.dimT) return; const V = SC.view(), x = SC.cam.x - V.vw / 2, y = SC.cam.y - V.vh / 2; ctx.save();
    if (GX.dimT) { ctx.fillStyle = `rgba(8,10,24,${GX.dim * Math.min(1, GX.dimT / 8)})`; ctx.fillRect(x, y, V.vw, V.vh); } if (GX.fl) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(${GX.flC},${GX.fl})`; ctx.fillRect(x, y, V.vw, V.vh); } ctx.restore(); };
  G.OLB = { MN, MD, CH, WALLS, sever, partBox, kit, toward, kk, prjStep, dieMove, idxAt, msTo, GX };
})();
