/* ==========================================================================
 * 檔案    : js/250_ol_mobs.js
 * 版本    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.838.0  (2026-12-24)　劇情模式特效全面換新：頭目 98、劍豪對決、龍篇、夥伴 8、一般妖怪改用天下爭霸同一套特效；裝備技 29 招照說明修正效果並換新特效；裝備技頁補說明、圖示、強度
 * 舊版    : r3.600.0  (2026-12-09)　希臘/吸血鬼/對馬怪：攻擊範圍、警示隨體型放大
 * 舊版    : r3.599.0  (2026-12-09)　大型怪特效倍率改依畫面實際身高（獨眼巨人 1.6→2.5、塔羅斯 4.0 等），超大型個別設上限；希臘、吸血鬼、對馬怪物特效一併放大
 * 舊版    : r3.573.0  (2026-12-09)　招式特效與投射物先用 Gemini 圖（205 ELFX.ext／prjAt），沒接到才播舊圖；弓箭維持舊圖
 * 舊版    : r3.511.0  (2026-12-06)　跳章依劇情順序重建（頭目／開章旗標清理、心事不完成、外傳旗標宣告）；外傳怪現身改時間鎖；外傳圖不出赤鬼；競技場連戰；主線追蹤依章節先後
 * 說明    : 一般魔物：
 *             鷹身女妖　羽刃：三枚扇形飛刃。　　　　海妖賽蓮　誘惑之歌：持續吟唱，主角被往她身邊拉，每 0.5 秒小傷。
 *             獨眼巨人兵　擲岩：拋物線岩石，落地碎石。　　龍牙兵　方陣：附近最多 3 名舉盾一起推進，撞到擊退。
 *             半人馬弓手　跑射：橫移中連射三箭。　　　　薩堤爾　排笛：附近同伴 5 秒加速（出招間隔減半）。
 *             石化戰士　正面受到的傷害 −50%；盾擊擊退。　斯廷法利斯怪鳥　銅羽齊射：三鳥各三枚。
 *             恩普莎　火焰突進：直線衝刺，路上留火 2 秒。
 *           精英：拉米亞　尾鞭、蛇尾束縛（定身 1.2 秒＋擠壓）、幻影雙分身。
 *                 青銅巨人塔羅斯　熱抱（近身重擊＋燙傷）、踏地震波；打右腳踝（弱點）傷害加倍。
 *                 克里特公牛　連續衝撞三次；咆哮噴鼻焰。　戈爾貢姊妹　凝視（面朝她們才會被石化 1 秒；背對、躲石像後安全）、翼風推開。
 * 依賴    : 139_foeai（G.FOEAI.U／MV）、205_yskill（G.YSK.tryS）、03_actors（mv.an／_an）、249_ol_base（G.OL.hidden 掩體）
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC, A = G.ANIM, TK = 1000 / 60, HH = () => G.HERO_H, S = y => SC.depth(y), ctx = G.ctx, rnd = (a, b) => a + Math.random() * (b - a);
  const IS = t => /^ol_/.test(t || ''), U = () => G.FOEAI && G.FOEAI.U, unit = e => G.enemyUnit && G.enemyUnit(e.type);
  const CK = () => (G.CURFOE && G.FOERK ? G.FOERK(G.CURFOE) : 1);   /* r3.600.0：判定、預警、出招距離跟特效一起依體型放大（目前在跑的那隻） */
  const kOf = y => HH() * S(y) * CK(), scOf = (u, y) => HH() * S(y) / (u.vm || 196);
  const FXL = [], PRJ = [], ZN = [];
  function fx(u, name, x, y, o) { const r = u && u.fx && u.fx[name]; if (!r) return null; o = o || {}; { const ce = G.CURFOE, rk = ce && G.FOERK ? G.FOERK(ce) : 1; if (rk > 1 && !o._rk) o = Object.assign({}, o, { k: (o.k || 1) * rk, sc: rk, _rk: 1 }); }   /* r3.599.0：特效依體型放大 */ { const EL = G.YSK && G.YSK.ELFX; if (EL && EL.ext && EL.ext(name, x, y, o)) return null; }   /* r3.573.0：先用 Gemini 特效（205 ELFX.ext），沒接到才播舊圖 */ const it = { u, r, x, y, t: 0, life: o.life || Math.ceil(A.dur(r) / TK), loop: o.loop, flip: !!o.flip, k: o.k || 1, a: o.a || 1, rot: o.rot || 0, follow: o.follow }; FXL.push(it); return it; }
  const msTo = (c, i) => { let s = 0; for (let k = 0; k < i && k < c.f.length; k++) s += c.f[k][6]; return s; };
  const evMs = (u, an, j) => { const c = u && u.act[an]; if (!c) return 500; const h = c.hit || [Math.floor(c.f.length / 2)]; return msTo(c, h[Math.min(j || 0, h.length - 1)]); };
  const durMs = (u, an) => { const c = u && u.act[an]; return c ? A.dur(c) : 1000; };
  const setMs = (m, ms) => { m.ak = 1; m.ta = m.t - ms / TK; };
  const play = m => { if (m.t <= m.W) setMs(m, m.E * m.t / m.W); else setMs(m, Math.min(m.D, m.E + (m.t - m.W) * TK)); return m.t >= m.W + (m.D - m.E) / TK; };
  const evT = (m, j) => { const u = m.u, c = u.act[m.an], h = c.hit || []; return m.W + Math.round((msTo(c, h[j] || 0) - m.E) / TK); };   /* 第 j 個事件在第幾格 */
  const busy = o => o.mv || o.st !== 'walk' || o.delay > 0 || o.stun > 0 || o.hp <= 0 || (o._an && o._an.u > G.t);
  const relP = (e, an) => { const u = unit(e), r = u && u.act[an] && u.act[an].rel, s = scOf(u || {}, e.y); return r ? [e.x + e.face * r[0] * s, r[1] * s] : [e.x + e.face * kOf(e.y) * 0.4, kOf(e.y) * 0.6]; };
  const T = () => U().tgt(), H = G.H;
  const proj = (e, an, ang, sp, o) => { const u = unit(e), p = relP(e, an); PRJ.push(Object.assign({ e, u, x: p[0], y: e.y, z: p[1], vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp * 0.6, t: 0, life: 80, m: 0.7, r: 0.35 }, o || {})); };
  const aimA = (e, dy) => Math.atan2((T().y - e.y) / 0.6, T().x - e.x) + (dy || 0);

  const MV = {
    /* 單事件招式：時間到 → m.hit(e,m,j)；多事件依 hit 陣列 */
    ol_do: { step(e, m) { if (m.glide && m.t <= m.W) { const q = m.t / m.W; U().glide(e, m, m.sx + (m.x1 - m.sx) * q, m.sy + (m.y1 - m.sy) * q, m.L, m.W); }
        const n = (m.u.act[m.an].hit || [0]).length; for (let j = 0; j < n; j++) if (m.t === evT(m, j) && m.fn) m.fn(e, m, j);
        if (m.ch && m.t > m.W && m.t < m.W + m.ch) { setMs(m, m.E + ((m.t - m.W) * TK) % 400); if (m.tick) m.tick(e, m); return false; }
        if (m.ch && m.t >= m.W + m.ch) { const q = m.t - m.W - m.ch; setMs(m, Math.min(m.D, m.E + q * TK)); return q * TK >= m.D - m.E; }
        return play(m); } } };
  (function hkMV() { const FA = G.FOEAI; if (!FA || !FA.MV) return setTimeout(hkMV, 60); Object.assign(FA.MV, MV); })();
  function begin(e, an, o) { const F = U(), u = unit(e), E = evMs(u, an), D = durMs(u, an), W = F.wk(e, Math.max(18, Math.round(E / TK * 1.25))); F.begin(e, 'ol_do', W, Object.assign({ E, D, u, an }, o || {})); e.mv.an = an; e.mv.ak = 1; e.mv.ta = 0; return W; }
  const hurt = (e, m, kb) => U().hurt(e, m, kb || 0);
  const inC = (x, y, r) => U().inCirc(x, y, r);

  function tryOl(e, d) { if (busy(e) || H.hp <= 0 || e.olClone) return false; const F = U(); if (!F || G.t < (e._tsCd || 0)) return false; const u = unit(e); if (!u || !u.act.skill) return false;
    const t = e.type, k = kOf(e.y), Tg = T(), cd = f => { e._tsCd = G.t + Math.round(f * (e.elite ? 0.7 : 1) * (e._haste > G.t ? 0.5 : 1)); };
    if (Math.abs(Tg.x - e.x) > 4) e.face = Math.sign(Tg.x - e.x);
    switch (t) {
      case 'ol_harpy': { if (d < 1.5 || d > 6) return false; const a0 = aimA(e), W = begin(e, 'skill', { fn: (e) => { for (const da of [-0.22, 0, 0.22]) proj(e, 'skill', a0 + da, 7, { fx: 'fx_feather_blade', m: 0.6 }); } });
        for (const da of [-0.22, 0, 0.22]) F.lane(e, e.x, e.y, e.x + Math.cos(a0 + da) * k * 6, e.y + Math.sin(a0 + da) * k * 6 * 0.6, k * 0.3, W); cd(360); return true; }
      case 'ol_siren': { if (d > 6) return false; begin(e, 'skill', { ch: 150, fn: (e) => fx(unit(e), 'fx_song_ripple', e.x, e.y - k * 0.8, { loop: 1, life: 150, k: 1.4 }), tick: (e, m) => { const dx = e.x - H.x, dy = e.y - H.y, dd = Math.hypot(dx, dy); if (dd > k * 0.9 && dd < k * 7) { const nx = H.x + dx / dd * 1.1, ny = H.y + dy / dd * 0.7; if (SC.walkable(nx, ny)) { H.x = nx; H.y = ny; } } if ((m.t - m.W) % 30 === 0 && dd < k * 7) G.hurtHero(e.atk * 0.15, e.x); } });
        if (!e._sirenT || G.t > e._sirenT) { e._sirenT = G.t + 900; G.UI.toast('海妖的歌聲——身體被拉過去了'); } cd(600); return true; }
      case 'ol_cyclops': { if (d < 2 || d > 7) return false; const p = SC.snap(Tg.x, Tg.y, 'walk', 60) || [Tg.x, Tg.y], W = begin(e, 'skill', { fn: (e) => { const q = relP(e, 'skill'); PRJ.push({ e, u: unit(e), k: 'arc', x0: q[0], y0: e.y, z0: q[1], x1: p[0], y1: p[1], t: 0, n: 36, h: k * 1.8, m: 1.2, r: 0.8, fx: 'fx_boulder', hitFx: 'fx_boulder_impact' }); } });
        F.circ(e, p[0], p[1], k * 0.8, W + 36); cd(480); return true; }
      case 'ol_spartoi': { if (d < 1.2 || d > 5 || G.E.some(o => o.mv && o.mv.olWall && o.st !== 'dead')) return false; const a = Math.atan2(Tg.y - e.y, Tg.x - e.x), L = k * 3;
        const team = [e].concat(G.E.filter(o => o !== e && o.type === t && !busy(o) && Math.hypot(o.x - e.x, o.y - e.y) < k * 3.5).slice(0, 2));
        team.forEach((o, i) => { const x1 = o.x + Math.cos(a) * L, y1 = o.y + Math.sin(a) * L * 0.6; o.face = Math.cos(a) < 0 ? -1 : 1; const W = begin(o, 'skill', { olWall: 1, glide: 1, sx: o.x, sy: o.y, x1, y1, L, fn: (o) => { if (inC(o.x + o.face * k * 0.4, o.y, k * 0.6)) hurt(o, 1.0, 0.8); } }); F.lane(o, o.x, o.y, x1, y1, k * 0.6, W); o._tsCd = G.t + 600 + i * 40; }); return true; }
      case 'ol_centaur': { if (d < 2.5 || d > 8) return false; const sd = Math.random() < 0.5 ? -1 : 1; begin(e, 'skill', { glide: 1, sx: e.x, sy: e.y, x1: e.x, y1: e.y + sd * k * 1.2, L: k * 1.2, fn: (e) => { proj(e, 'skill', aimA(e), 9, { fx: 'fx_arrow', m: 0.55, r: 0.3 }); } }); cd(420); return true; }
      case 'ol_satyr': { if (d > 5) return false; begin(e, 'skill', { fn: (e) => { fx(unit(e), 'fx_pipe_tune', e.x, e.y - k * 1.1, { loop: 1, life: 90 }); for (const o of G.E) if (o !== e && o.st !== 'dead' && Math.hypot(o.x - e.x, o.y - e.y) < k * 4) { o._haste = G.t + 300; o._tsCd = Math.min(o._tsCd || 0, G.t + 30); } } }); cd(720); return true; }
      case 'ol_stone_warrior': { if (d > 1.8) return false; const W = begin(e, 'skill', { fn: (e) => { if (inC(e.x + e.face * k * 0.6, e.y, k * 0.7)) hurt(e, 1.0, 1.0); } }); F.circ(e, e.x + e.face * k * 0.6, e.y, k * 0.7, W); cd(420); return true; }
      case 'ol_stymphalian': { if (d < 1.5 || d > 7) return false; const a0 = aimA(e), W = begin(e, 'skill', { fn: (e) => { const r = unit(e).act.skill, s = scOf(unit(e), e.y), mo = r.mo || [r.rel || [0, 60]], ang = (r.ang || [-13, 0, 13]).map(v => v * Math.PI / 180);
          for (const p of mo) for (const da of ang) PRJ.push({ e, u: unit(e), x: e.x + e.face * p[0] * s, y: e.y, z: p[1] * s, vx: Math.cos(a0 + da) * 7, vy: Math.sin(a0 + da) * 7 * 0.6, t: 0, life: 70, m: 0.35, r: 0.3, fx: 'fx_bronze_feather' }); } });
        F.lane(e, e.x, e.y, e.x + Math.cos(a0) * k * 6, e.y + Math.sin(a0) * k * 6 * 0.6, k * 1.0, W); cd(420); return true; }
      case 'ol_empusa': { if (d < 1.2 || d > 5) return false; const a = Math.atan2(Tg.y - e.y, Tg.x - e.x), L = k * 4, x1 = e.x + Math.cos(a) * L, y1 = e.y + Math.sin(a) * L * 0.6, W = begin(e, 'skill', { glide: 1, sx: e.x, sy: e.y, x1, y1, L, fn: (e, m) => { ZN.push({ e, x0: m.sx, y0: m.sy, x1, y1, t: 0, life: 120, m: 0.25, u: unit(e) }); } });
        F.lane(e, e.x, e.y, x1, y1, k * 0.6, W); cd(420); return true; }
      case 'ol_lamia': { if (!e._cl && e.hp < e.hpMax * 0.6 && u.act.skill2) { e._cl = 1; begin(e, 'skill2', { fn: (e) => { for (const sd of [-1, 1]) { const p = SC.snap(e.x + sd * k * 1.5, e.y, 'walk', 160); if (!p) continue; fx(unit(e), 'fx_illusion_shimmer', p[0], p[1]); const c = G.spawnOni(p[0], p[1], 10, e.lv, t); if (c) { c.olClone = G.t + 600; c.hp = c.hpMax = Math.round(e.hpMax * 0.12); c.alpha = 0.7; c._olI = 1; c._olR = 1; c._tsCd = G.t + 9999; } } } }); cd(300); return true; }
        if (d < 2.6) { const W = begin(e, 'skill', { fn: (e) => { if (inC(Tg.x, Tg.y, k * 0.9) && Math.hypot(Tg.x - e.x, Tg.y - e.y) < k * 2.8) { hurt(e, 0.6, 0); H._stn = Math.max(H._stn || 0, 72); e._bind = G.t + 72; G.UI.toast('被蛇尾纏住了'); } } }); F.circ(e, Tg.x, Tg.y, k * 0.9, W); cd(480); return true; } return false; }
      case 'ol_talos': { if (d < 1.4) { const W = begin(e, 'skill', { fn: (e) => { if (inC(e.x + e.face * k * 0.7, e.y, k * 0.8)) { hurt(e, 1.6, 0.5); ZN.push({ e, burn: 1, t: 0, life: 120, m: 0.12 }); } } }); F.circ(e, e.x + e.face * k * 0.7, e.y, k * 0.8, W); cd(420); return true; }
        if (d < 3 && u.act.skill2) { const W = begin(e, 'skill2', { fn: (e) => { fx(unit(e), 'fx_stomp_ring', e.x, e.y, { k: 1.3 }); SC.shake = Math.max(SC.shake || 0, 6); if (inC(e.x, e.y, k * 2.2)) hurt(e, 1.2, 0.9); } }); F.circ(e, e.x, e.y, k * 2.2, W); cd(540); return true; } return false; }
      case 'ol_cretan_bull': { if (d < 1.5 || d > 7) return false; const charge = (n) => { const Tg2 = T(), a = Math.atan2(Tg2.y - e.y, Tg2.x - e.x), L = k * 5, x1 = e.x + Math.cos(a) * L, y1 = e.y + Math.sin(a) * L * 0.6; e.face = Math.cos(a) < 0 ? -1 : 1;
          const W = begin(e, 'skill', { glide: 1, sx: e.x, sy: e.y, x1, y1, L, n, fn: (e, m) => { fx(unit(e), 'fx_charge_dust', e.x, e.y, { flip: e.face < 0 }); }, done: 1 }); e.mv.hitCk = 1; U().lane(e, e.x, e.y, x1, y1, k * 0.8, W); };
        e._bullN = 3; charge(3); cd(720); return true; }
      case 'ol_gorgon_sisters': { if (d < 4 && Math.random() < 0.5) { const W = begin(e, 'skill', { fn: (e) => { fx(unit(e), 'fx_gaze_cone', e.x + e.face * k * 0.4, e.y - k * 1.1, { flip: e.face < 0, k: 1.4 });
            const facing = Math.sign(e.x - H.x) === Math.sign(H.face || 1), hid = G.OL && G.OL.hidden(e.x, e.y, H.x, H.y); if (Math.hypot(H.x - e.x, H.y - e.y) < k * 7 && facing && !hid) { H._stn = Math.max(H._stn || 0, 60); fx(unit(e), 'fx_stone_crust', H.x, H.y); hurt(e, 0.3, 0); G.UI.toast('被石化了——背對牠們就不會中'); } } });
          if (!e._gzT || G.t > e._gzT) { e._gzT = G.t + 1200; G.UI.toast('戈爾貢的凝視——背對牠們，或躲到石像後面'); } cd(540); return true; }
        if (d < 3.5 && u.act.skill2) { const x1 = e.x + e.face * k * 4, W = begin(e, 'skill2', { fn: (e) => { fx(unit(e), 'fx_gorgon_gust', e.x + e.face * k * 0.4, e.y - k * 0.5, { flip: e.face < 0, k: 1.4 }); if (U().inLane(e.x, e.y, x1, e.y, k * 1.0)) hurt(e, 0.7, 1.6); } }); F.lane(e, e.x, e.y, x1, e.y, k * 1.0, W); cd(480); return true; } return false; }
    }
    return false; }
  (function hkY() { const Y = G.YSK; if (!Y || !Y.tryS) return setTimeout(hkY, 60); const t0 = Y.tryS.bind(Y);
    Y.tryS = function (e, d) { if (e && IS(e.type)) { if (!e._olI) { e._olI = 1; e._m2 = 1e12; e._m3 = 1e12; e._tsCd = G.t + 120 + Math.random() * 180; } return tryOl(e, d); } return t0(e, d); }; })();
  /* 公牛連撞：撞完再撞（最多 3 次）；撞到主角傷害＋擊退 */
  (function hkF() { const FA = G.FOEAI; if (!FA || !FA.MV || !FA.MV.ol_do) return setTimeout(hkF, 80); const st0 = FA.MV.ol_do.step;
    FA.MV.ol_do.step = function (e, m) { if (m.hitCk && !m.hit && m.t > m.W * 0.4 && Math.hypot(H.x - e.x, (H.y - e.y) * 1.6) < kOf(e.y) * 0.8) { m.hit = 1; U().hurt(e, 1.3, 1.2); } const r = st0.call(this, e, m);
      if (r && e.type === 'ol_cretan_bull' && --e._bullN > 0) { G.STORY.later(6, () => { if (e.st !== 'dead' && !e.mv && e.hp > 0) { const k = kOf(e.y), Tg = T(), a = Math.atan2(Tg.y - e.y, Tg.x - e.x), L = k * 5, x1 = e.x + Math.cos(a) * L, y1 = e.y + Math.sin(a) * L * 0.6; e.face = Math.cos(a) < 0 ? -1 : 1;
          const W = begin(e, 'skill', { glide: 1, sx: e.x, sy: e.y, x1, y1, L }); e.mv.hitCk = 1; U().lane(e, e.x, e.y, x1, y1, k * 0.8, W); } }); }
      return r; }; })();

  /* ============ 現身、咆哮、分身消散、加速、被動（石化戰士正面減傷、塔羅斯腳踝弱點） ============ */
  (function hkO() { if (!G.oniStep) return setTimeout(hkO, 60); const os0 = G.oniStep;
    G.oniStep = function (e) { if (e && IS(e.type) && e.st !== 'dead' && !(e.delay > 0)) { const u = unit(e);
        if (!e._olR) { e._olR = 1; const r = u && u.act.rise; if (r) { const n = Math.ceil(A.dur(r) / TK); e._an = { n: 'rise', t0: G.t, u: G.t + n }; G.ANLOCK(e, n); if (e.elite && u.act.roar) e._olRoar = G.t + n; } }
        if (u && e._olRoar && G.t >= e._olRoar) { e._olRoar = 0; const r = u.act.roar, n = Math.ceil(A.dur(r) / TK); e._an = { n: 'roar', t0: G.t, u: G.t + n }; G.ANLOCK(e, n); SC.shake = Math.max(SC.shake || 0, 4); if (e.type === 'ol_cretan_bull') fx(u, 'fx_nostril_flame', e.x + e.face * kOf(e.y) * 0.9, e.y - kOf(e.y) * 0.7, { flip: e.face < 0 }); }
        if (e.olClone && G.t > e.olClone) { e.olClone = 0; e.hp = 0; e.st = 'dead'; e.t = 0; e.noLoot = 1; }
        if (e._bind && G.t < e._bind && G.t % 24 === 0) G.hurtHero(e.atk * 0.15, e.x); }
      return os0.apply(this, arguments); }; })();
  (function hkDm() { if (!G.damageOni || !G.BOSS) return setTimeout(hkDm, 60); const d0 = G.damageOni; G.damageOni = function (e, mult) {
      if (e && !e.bb && e.type === 'ol_stone_warrior' && Math.sign(H.x - e.x) === e.face) arguments[1] = mult * 0.5;
      if (e && !e.bb && e.type === 'ol_talos') { const u = unit(e), c = u && u.act[e.mv && e.mv.an || 'idle'], ab = c && c.ab; let p = ab && ab[0]; if (!p && u && u.act.idle && u.act.idle.ab) p = u.act.idle.ab[0];
        if (p) { const s = scOf(u, e.y), bx = e.x + e.face * p[0] * s; if (Math.abs(H.x - bx) < kOf(e.y) * 0.9 && Math.sign(H.x - e.x) !== e.face) { arguments[1] = mult * 2; if (!e._abT || G.t > e._abT) { e._abT = G.t + 300; G.NUMS.push({ x: bx, y: e.y - kOf(e.y) * 0.3, v: '弱點！', gold: true, t: 0 }); } } } }
      return d0.apply(this, arguments); }; })();

  /* ============ 投射物、火焰地帶 ============ */
  function step() { const k = kOf(H.y);
    const c0 = G.CURFOE; for (let i = PRJ.length - 1; i >= 0; i--) { const p = PRJ[i]; G.CURFOE = p.e || null; p.t++;
      if (p.k === 'arc') { if (p.t >= p.n) { PRJ.splice(i, 1); if (Math.hypot(H.x - p.x1, (H.y - p.y1) / 0.42) < kOf(p.y1) * p.r) U().hurt(p.e, p.m, 0.5); if (p.hitFx) fx(p.u, p.hitFx, p.x1, p.y1); SC.shake = Math.max(SC.shake || 0, 5); } continue; }
      p.x += p.vx; p.y += p.vy; if (H.hp > 0 && Math.hypot(H.x - p.x, (H.y - p.y) / 0.42) < kOf(p.y) * p.r) { G.hurtHero(p.e.atk * p.m, p.x); PRJ.splice(i, 1); continue; } if (p.t > p.life || !SC.walkable(p.x, p.y)) PRJ.splice(i, 1); }
    G.CURFOE = c0;
    for (let i = ZN.length - 1; i >= 0; i--) { const z = ZN[i]; z.t++; if (z.t % 20 === 0 && H.hp > 0) { if (z.burn) G.hurtHero(z.e.atk * z.m, H.x); else { const dx = z.x1 - z.x0, dy = z.y1 - z.y0, L2 = dx * dx + dy * dy || 1, q = Math.max(0, Math.min(1, ((H.x - z.x0) * dx + (H.y - z.y0) * dy) / L2)); if (Math.hypot(H.x - (z.x0 + dx * q), (H.y - (z.y0 + dy * q)) * 1.6) < k * 0.4) G.hurtHero(z.e.atk * z.m, H.x); } } if (z.t >= z.life) ZN.splice(i, 1); }
    for (let i = FXL.length - 1; i >= 0; i--) if (++FXL[i].t >= FXL[i].life) FXL.splice(i, 1); }
  function draw() {
    for (const z of ZN) { if (z.burn || !z.u || !z.u.fx || !z.u.fx.fx_flame_trail) continue; const r = z.u.fx.fx_flame_trail, a = Math.min(1, (z.life - z.t) / 20); for (let q = 0.15; q < 1; q += 0.28) { const x = z.x0 + (z.x1 - z.x0) * q, y = z.y0 + (z.y1 - z.y0) * q; A.draw(z.u, A.frameAt({ f: r.f, loop: true }, (z.t + q * 100) * TK), x, y, scOf(z.u, y) * 0.6, z.x1 < z.x0, a); } }
    for (const p of PRJ) { const r = p.u && p.u.fx && p.u.fx[p.fx]; if (!r) continue; if (p.k === 'arc') { const q = Math.min(1, p.t / p.n), x = p.x0 + (p.x1 - p.x0) * q, y = p.y0 + (p.y1 - p.y0) * q, z = p.z0 * (1 - q) + 4 * p.h * q * (1 - q); { const EL = G.YSK && G.YSK.ELFX; if (EL && EL.prjAt && EL.prjAt(p.fx, p, x, y - z, y, p.x1 - p.x0, 0, p.t, p.n + 10, p.e)) continue; } A.draw(p.u, A.frameAt({ f: r.f, loop: true }, p.t * TK), x, y - z, scOf(p.u, y), false, 1); continue; }
      { const EL = G.YSK && G.YSK.ELFX; if (EL && EL.prjAt && EL.prjAt(p.fx, p, p.x, p.y - p.z, p.y, p.vx, p.vy, p.t, p.life, p.e)) continue; }   /* r3.573.0：弓箭（fx_arrow）不在表上 → 舊圖 */
      ctx.save(); ctx.translate(p.x, p.y - p.z); ctx.rotate(Math.atan2(p.vy, p.vx)); A.draw(p.u, A.frameAt({ f: r.f, loop: true }, p.t * TK), 0, 0, scOf(p.u, p.y), false, 1); ctx.restore(); }
    for (const it of FXL) { const fr = it.loop ? A.frameAt({ f: it.r.f, loop: true }, it.t * TK) : A.frameAt(it.r, it.t * TK); A.draw(it.u, fr, it.x, it.y, scOf(it.u, it.y) * it.k, it.flip, it.a * Math.min(1, (it.life - it.t) / 5)); } }
  (function hkH() { if (!G.heroStep) return setTimeout(hkH, 60); const hs0 = G.heroStep; G.heroStep = function () { if (PRJ.length || FXL.length || ZN.length) { try { step(); } catch (x) { PRJ.length = 0; FXL.length = 0; ZN.length = 0; } } return hs0.apply(this, arguments); }; })();
  (function hkFx() { if (!G.drawFx) return setTimeout(hkFx, 60); const df0 = G.drawFx; G.drawFx = function () { const r = df0.apply(this, arguments); if (PRJ.length || FXL.length || ZN.length) { try { draw(); } catch (x) {} } return r; }; })();
  (function hkE() { if (!G.STORY || !G.STORY.onEnter) return setTimeout(hkE, 60); const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function () { PRJ.length = 0; FXL.length = 0; ZN.length = 0; return en0.apply(this, arguments); }; })();
  G.OLMOB = { IS, PRJ, FXL, ZN, tryOl, fx };
})();
