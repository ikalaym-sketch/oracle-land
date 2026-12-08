/* ==========================================================================
 * 檔案    : js/211_yskill4.js
 * 版本    : r3.324.0  (2026-12-02)　妖怪第 4 批（Y061～Y080）技能、被動、主角新狀態
 * 說明    : 1. 主角新狀態（併入 210 的 G.YSK.status，頭上同樣顯示）：
 *              wt 重：子泣爺抱在背上，越抱越重、越走越慢（閃身甩掉、打牠一下也會放手）／
 *              blind 砂：砂婆撒砂，畫面變暗 2 秒／dark 暗：青行燈熄燈，周圍漆黑只剩燈光 4 秒／dry 旱：站在旱魃的乾旱地上不能回血。
 *           2. 新招式種類：coil 大百足繞圈收緊（定身）、cling 子泣爺抱住、sand 砂婆撒砂、drop3 釣瓶落連砸三次、
 *              ram 朧車直線衝撞（撞牆會暈）、combo2 手長足長抓住再踢飛、dream 獏吸走增益、roll 雪童子大雪球、
 *              dark 青行燈熄燈、inhale 饕餮吸入、chaos 混沌換位、split 管狐分身、harden 檮杌硬化、read 覺讀心、drought 旱魃乾旱。
 *              沿用舊招式：濡女尾纏（grab）、大蝦蟇毒霧（cone）、鐵鼠召小鼠（summon）、窮奇俯衝（leap）、刑天舉盾衝鋒（charge）。
 *           3. 被動：覺每 6 秒自動看穿一次攻擊（閃開）；檮杌每被打一下減傷 +6%（最多 60%，3 秒沒被打就歸零）；
 *              刑天正面被打時舉盾（4 秒一次，減傷 85%）；旱魃走過留下乾旱地；大蝦蟇普攻舌頭把人拉近；
 *              管狐分身打一下就散，只有真身會受傷。
 *           ・參數表以造型編號為鍵併入 205 的 SK；要調整用 G.YK.OVR。
 * 依賴    : 205_yskill（YSK.I、KIND、SK、ZN、fx）、210_yskill3（status、STN、giveSt）、139_foeai（MV、U）、03_actors、15_skill（G.BUFF）
 * ========================================================================== */
(function () {
  'use strict';
  const Y = G.YSK; if (!Y || !Y.I || !Y.STN) return;
  const { startMv, ticks, evFx, inC, hurt, stunH, k0, unitOf, fxK, nextAct, tgt } = Y.I;
  const SC = G.SC, A = G.ANIM, H = G.H, TK = 1000 / 60, HH = () => G.HERO_H, S = y => SC.depth(y), U = () => G.FOEAI && G.FOEAI.U, ST = Y.status;
  Object.assign(Y.STN, { wt: ['重', '#c9a46a'], blind: ['砂', '#e0c27a'], dark: ['暗', '#8fb0ff'], dry: ['旱', '#ff8a4a'] });
  Object.assign(Y.SK, {
    Y061: { k: 'coil', W: 46, r: 0.9, m: 1.0, stn: 60, cd: 600, rng: [1, 4.5] },
    Y062: { k: 'cling', W: 30, r: 0.6, m: 0.15, hold: 300, cd: 660, rng: [0, 1.3] },
    Y063: { k: 'sand', W: 36, L: 2.2, w: 0.9, m: 0.3, dur: 120, cd: 600, rng: [0, 2.4] },
    Y064: { k: 'drop3', W: 30, r: 0.7, m: 1.0, kb: 0.4, n: 3, cd: 660, rng: [0.5, 6] },
    Y065: { k: 'ram', W: 44, L: 6, m: 1.4, kb: 1.0, stn: 20, ws: 90, cd: 600, rng: [1.5, 6] },
    Y066: { k: 'combo2', W: 40, r: 0.75, cx: 0.8, m: 0.4, m2: 1.4, kb: 1.6, cd: 540, rng: [0, 1.7] },
    Y067: { k: 'grab', W: 40, r: 0.8, cx: 0.9, m: 0.35, n: 3, heal: 0, hold: 72, cd: 600, rng: [0, 1.8] },
    Y068: { k: 'cone', W: 44, L: 2.4, w: 1.1, m: 0.6, psn: 180, cd: 600, rng: [0, 2.6], pull: 2.4 },
    Y069: { k: 'read', W: 30, cd: 480, rng: [0, 4], dcd: 360 },
    Y070: { k: 'summon', W: 40, n: 3, max: 6, cd: 720, rng: [1, 7] },
    Y071: { k: 'split', W: 36, n: 2, cd: 720, rng: [0, 6] },
    Y072: { k: 'dream', W: 40, L: 3, w: 0.8, m: 0.4, cd: 600, rng: [0, 3] },
    Y073: { k: 'roll', W: 40, m: 1.2, kb: 1.0, r: 0.55, sp: 0.05, cd: 720, rng: [1, 7] },
    Y074: { k: 'dark', W: 44, r: 6, dur: 240, cd: 900, rng: [0, 6] },
    Y075: { k: 'leap', W: 46, r: 0.9, m: 1.4, kb: 0.6, cd: 540, rng: [1.5, 6] },
    Y076: { k: 'inhale', W: 40, R: 5, dur: 120, m: 1.5, kb: 0.8, cd: 660, rng: [0, 5] },
    Y077: { k: 'harden', W: 36, n: 4, cd: 600, rng: [0, 4] },
    Y078: { k: 'chaos', W: 44, r: 3.2, stn: 20, cd: 780, rng: [0, 3] },
    Y079: { k: 'drought', W: 42, r: 1.4, m: 0.8, cd: 600, rng: [0, 1.8] },
    Y080: { k: 'charge', W: 44, L: 3.5, m: 1.3, kb: 1.0, stn: 30, cd: 540, rng: [1.2, 4.5] } });
  const giveSt = (k, n, src) => Y.giveSt(k, n, src);
  const sk = c => Y.SK[c] || {};
  /* ---------- 主角：子泣爺的重量（移動變慢）、乾旱地不能回血 ---------- */
  (function hkH() { if (!G.heroStep) return setTimeout(hkH, 50); const hs0 = G.heroStep; G.heroStep = function () { const IN = G.IN, f = ST.wt > 0 ? Math.max(0.4, 1 - 0.15 * (ST.wtn || 1)) : 1;
      for (const z of Y.ZN) if (z.dry && Math.hypot(H.x - z.x, (H.y - z.y) / 0.42) < z.rr) { ST.dry = Math.max(ST.dry || 0, 20); break; }
      try { rlStep(); } catch (x) { console.warn('roll', x); }
      const hp0 = H.hp; if (f < 1 && IN) { IN.mx *= f; IN.my *= f; }
      let r; try { r = hs0.apply(this, arguments); } finally { if (f < 1 && IN) { IN.mx /= f; IN.my /= f; } }
      if (ST.dry > 0 && H.hp > hp0 && hp0 > 0) H.hp = hp0; return r; }; })();
  /* ---------- 畫面變暗：砂婆（整片砂黃）、青行燈（漆黑，只留燈和主角身邊一圈） ---------- */
  let cv = null;
  function shade() { const B = ST.blind > 0, D = ST.dark > 0; if (!B && !D || G.mode !== 'play' || !SC.toScreen) return; const c = G.ctx, W = G.LW, Hh = G.LH;
    if (!cv) cv = document.createElement('canvas'); if (cv.width !== W || cv.height !== Hh) { cv.width = W; cv.height = Hh; } const o = cv.getContext('2d');
    o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, W, Hh);
    const a = D ? Math.min(1, ST.dark / 20, (sk('Y074').dur - ST.dark + 1) / 12) : Math.min(1, ST.blind / 15, (sk('Y063').dur - ST.blind + 1) / 8);
    o.fillStyle = D ? `rgba(4,6,14,${0.9 * a})` : `rgba(58,40,14,${0.78 * a})`; o.fillRect(0, 0, W, Hh); o.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r) => { const g = o.createRadialGradient(x, y, r * 0.25, x, y, r); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); o.fillStyle = g; o.beginPath(); o.arc(x, y, r, 0, 6.283); o.fill(); };
    const ph = SC.toScreen(H.x, H.y - HH() * S(H.y) * 0.5); hole(ph.x, ph.y, D ? 70 : 95);
    if (D) for (const e of G.E) if (e._p4 === 'Y074' && e.st !== 'dead') { const k = k0(e), p = SC.toScreen(e.x + e.face * k * 0.25, e.y - k * (e.ratio || 1) * 0.55); hole(p.x, p.y, 150 + Math.sin(G.t * 0.2) * 6); }
    c.drawImage(cv, 0, 0, W, Hh); }
  (function hkUI() { if (!G.UI || !G.UI.draw) return setTimeout(hkUI, 80); const ud = G.UI.draw; G.UI.draw = function () { try { shade(); } catch (x) { console.warn('shade', x); } return ud.apply(this, arguments); }; })();
  /* ---------- 雪童子大雪球（滾動物，畫在角色層之上） ---------- */
  const RL = Y.RL = [];
  function rlStep() { for (let i = RL.length - 1; i >= 0; i--) { const b = RL[i]; b.t++; const k = HH() * S(b.y), nx = b.x + b.d * k * b.c.sp;
      if (!SC.walkable(nx, b.y) || b.t > 200) { G.FX.push({ k: 'dust', x: b.x, y: b.y, t: 0, life: 20 }); RL.splice(i, 1); continue; } b.x = nx;
      const T = tgt(); if (T && T.hp > 0 && Math.hypot(T.x - b.x, (T.y - b.y) / 0.42) < k * b.c.r) { hurt(b.e, b.c); SC.shake = Math.max(SC.shake || 0, 5); G.FX.push({ k: 'dust', x: b.x, y: b.y, t: 0, life: 20 }); RL.splice(i, 1); } } }
  function rlDraw() { for (const b of RL) { const u = unitOf(b.e); if (!u || !b.r) continue; const fr = A.frameAt({ f: b.r.f, loop: true }, b.t * TK), k = HH() * S(b.y); A.draw(u, fr, b.x, b.y + k * 0.05, fxK(b.e, u) * 0.55 * Math.min(1, 0.5 + b.t / 30), b.d < 0, 1); } }
  (function hkD() { if (!G.drawLoot) return setTimeout(hkD, 50); const d0 = G.drawLoot; G.drawLoot = function () { const r = d0.apply(this, arguments); try { rlDraw(); } catch (x) { console.warn('roll', x); } return r; }; })();
  (function hkSc() { if (!SC.enter) return setTimeout(hkSc, 50); const e0 = SC.enter; SC.enter = function () { RL.length = 0; for (const k of ['wt', 'blind', 'dark', 'dry']) ST[k] = 0; return e0.apply(this, arguments); }; })();
  /* ---------- 新招式 ---------- */
  const front = (e, cx) => e.x + e.face * k0(e) * cx;
  const KIND = {
    /* 大百足：鑽到目標位置繞一圈，收緊時定身 */
    coil: { start(e, c) { const T = tgt(); if (!SC.walkable(T.x, T.y)) return false; if (!startMv(e, c, 'coil', 'skill', { sx: e.x, sy: e.y })) return false; const m = e.mv; m.x1 = T.x; m.y1 = T.y; U().circ(e, T.x, T.y, HH() * S(T.y) * c.r, m.W); return true; },
      step(e, m) { const T = ticks(e, m), w0 = Math.round(m.W * 0.4); if (m.t >= w0 && m.t <= m.W) { const q = (m.t - w0) / Math.max(1, m.W - w0); e.x = m.sx + (m.x1 - m.sx) * q; e.y = m.sy + (m.y1 - m.sy) * q; }
        for (const v of T.ev) evFx(e, Object.assign({}, v, { lock: 1 }), m.x1, m.y1);
        if (T.hit && !m.hit) { m.hit = 1; if (inC(m.x1, m.y1, HH() * S(m.y1) * m.c.r)) { hurt(e, m.c); stunH(m.c.stn); } SC.shake = Math.max(SC.shake || 0, 4); } return m.t > m.end; } },
    /* 子泣爺：抱上背，越抱越重；閃身或被打會放手 */
    cling: { start(e, c) { if (!startMv(e, c, 'cling', 'skill')) return false; U().circ(e, front(e, 0.5), e.y, k0(e) * c.r, e.mv.W); return true; },
      step(e, m) { const k = k0(e), u = unitOf(e);
        if (!m.got && m.t === m.W) { if (tgt() === H && H.hp > 0 && !(H.inv > 0) && inC(front(e, 0.5), e.y, k * m.c.r)) { m.got = m.t; e._cl = 1; if (u.act.grab) { m.an = 'grab'; m.ta = m.t; m.ak = 1; } m.end = m.t + m.c.hold; } }
        if (!m.got) return m.t > m.end;
        const dt = m.t - m.got, rel = !e._cl || H.hp <= 0 || (H.act && /dodge|dash/.test(H.act.kind)) || dt >= m.c.hold;
        if (rel) { e._cl = 0; ST.wt = 0; ST.wtn = 0; const x = H.x - H.face * k * 0.8; if (SC.walkable(x, H.y)) e.x = x; e.stun = Math.max(e.stun || 0, 30); return true; }
        e.x = H.x - H.face * k * 0.2; e.y = H.y - 1; e.face = H.face; ST.wt = 4; ST.wtn = Math.min(4, 1 + Math.floor(dt / 60));
        if (dt % 60 === 30) { G.hurtHero(e.atk * m.c.m * ST.wtn, e.x); Y.fx(e, 'weight', H.x, H.y); } return false; } },
    /* 砂婆：前方撒砂，打中畫面變暗 2 秒 */
    sand: { start(e, c) { if (!startMv(e, c, 'sand', 'skill')) return false; const m = e.mv; m.x1 = front(e, c.L); U().lane(e, e.x, e.y, m.x1, e.y, k0(e) * c.w, m.W); return true; },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, tgt().x, tgt().y);
        if (!m.h && m.t >= m.W) { m.h = 1; if (!(m.rec.ev || []).length) Y.fx(e, 'sand_blind', front(e, 0.9), e.y - k0(e) * 0.4);
          if (U().inLane(e.x, e.y, m.x1, e.y, k0(e) * m.c.w)) { hurt(e, m.c); giveSt('blind', m.c.dur, e); } } return m.t > m.end; } },
    /* 釣瓶落：升上樹梢→移到目標頭上（預警）→砸下，連三次 */
    drop3: { start(e, c) { if (!startMv(e, c, 'drop3', 'skill')) return false; e.mv.nx = 1; return true; },
      step(e, m) { const u = unitOf(e), D = u.act.drop, R = u.act.rise; if (!D || !R) return m.t > m.end; const nD = Math.ceil(A.dur(D) / TK), nR = Math.ceil(A.dur(R) / TK), P = 30 + nD + nR, hm = Math.round(((D.hitMs && D.hitMs[0]) || A.dur(D) * 0.8) / TK);
        const t = m.t - m.end; if (t < 0) return false; const i = Math.floor(t / P), q = t % P; if (i >= m.c.n) { e._hid = 0; return true; }
        if (q === 0) { e._hid = 1; const T = tgt(); m.x1 = T.x; m.y1 = T.y; U().circ(e, m.x1, m.y1, HH() * S(m.y1) * m.c.r, 30); }
        if (q === 30) { if (SC.walkable(m.x1, m.y1)) { e.x = m.x1; e.y = m.y1; } e._hid = 0; m.an = 'drop'; m.ta = m.t; m.ak = 1; m.dh = 0; }
        if (q === 30 + hm && !m.dh) { m.dh = 1; evFx(e, { t: 'fx', fx: 'drop_dust', sp: 'caster_ground' }, e.x, e.y); if (inC(e.x, e.y, k0(e) * m.c.r)) hurt(e, m.c); SC.shake = Math.max(SC.shake || 0, 4); }
        if (q === 30 + nD) { m.an = 'rise'; m.ta = m.t; m.ak = 1; } return false; } },
    /* 朧車：直線全力衝撞；撞到牆就暈（這段可以放心打） */
    ram: { start(e, c) { const T = tgt(), a = Math.atan2(T.y - e.y, T.x - e.x); if (!startMv(e, c, 'ram', 'skill')) return false; const m = e.mv, k = k0(e); m.dx = Math.cos(a); m.dy = Math.sin(a) * 0.6; m.go = 0;
        U().lane(e, e.x, e.y, e.x + m.dx * k * c.L, e.y + m.dy * k * c.L, k * 0.6, m.W); return true; },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, Object.assign({}, v, { lock: 1 }), e.x, e.y); if (m.t < m.W) return false; const k = k0(e), u = unitOf(e);
        if (m.ws) { return m.t > m.ws + m.c.ws; }
        const nx = e.x + m.dx * k * 0.11, ny = e.y + m.dy * k * 0.11; m.go += k * 0.11;
        if (!SC.walkable(nx, ny)) { m.ws = m.t; if (u.act.wall_stun) { m.an = 'wall_stun'; m.ta = m.t; m.ak = 1; } Y.fx(e, 'cart_crash', front(e, 0.6), e.y - k * 0.5); SC.shake = Math.max(SC.shake || 0, 7); e._dmgUp = G.t + m.c.ws; return false; }
        e.x = nx; e.y = ny; if (m.t % 6 === 0) G.FX.push({ k: 'dust', x: e.x - e.face * k * 0.4, y: e.y, t: 0, life: 16 });
        if (!m.hit && inC(front(e, 0.4), e.y, k * 0.6)) { m.hit = 1; hurt(e, m.c); stunH(m.c.stn); }
        return m.go >= k * m.c.L; } },
    /* 手長足長：第 5 格長手抓住、第 7 格長腳踢飛 */
    combo2: { start(e, c) { if (!startMv(e, c, 'combo2', 'skill')) return false; U().circ(e, front(e, c.cx), e.y, k0(e) * c.r, e.mv.W); return true; },
      step(e, m) { const T = ticks(e, m), k = k0(e); for (const v of T.ev) evFx(e, v, m.tx, m.ty);
        for (let i = 0; i < T.hit; i++) { m.hn = (m.hn || 0) + 1; if (m.hn === 1) { if (inC(front(e, m.c.cx), e.y, k * m.c.r)) { m.g = 1; hurt(e, m.c, 1); stunH(20); if (tgt() === H) { H.x = front(e, 0.6); } } }
          else if (m.g || inC(front(e, m.c.cx), e.y, k * m.c.r)) { U().hurt(e, m.c.m2, m.c.kb); SC.shake = Math.max(SC.shake || 0, 5); } } return m.t > m.end; } },
    /* 獏：鼻子吸夢，吸走主角身上的增益，每吸一種自己回 5% 血 */
    dream: { start(e, c) { if (!startMv(e, c, 'dream', 'skill')) return false; const m = e.mv; m.x1 = front(e, c.L); U().lane(e, e.x, e.y, m.x1, e.y, k0(e) * c.w, m.W); return true; },
      step(e, m) { const T = ticks(e, m); if (!m.h && m.t >= m.W) { m.h = 1; if (U().inLane(e.x, e.y, m.x1, e.y, k0(e) * m.c.w)) { hurt(e, m.c); const B = G.BUFF;
            if (tgt() === H && B) { const n = Object.keys(B.t).filter(k => B.t[k] > 0).length; B.clear(); Y.fx(e, 'dream_drain', H.x, H.y - HH() * S(H.y) * 0.5); if (n) { const d = Math.round(e.hpMax * 0.05 * n); e.hp = Math.min(e.hpMax, e.hp + d); G.NUMS.push({ x: e.x, y: e.y - k0(e) * (e.ratio || 1) - 6, v: '+' + d, heal: true, t: 0 }); G.UI.toast && G.UI.toast('增益被獏吸走了'); } } } }
        for (const v of T.ev) evFx(e, v, m.tx, m.ty); return m.t > m.end; } },
    /* 雪童子：一組只滾一顆大雪球，直線滾到撞人或撞牆 */
    roll: { start(e, c) { if (RL.some(b => Math.hypot(b.x - e.x, b.y - e.y) < k0(e) * 8)) return false; if (!startMv(e, c, 'roll', 'skill')) return false; U().lane(e, e.x, e.y, front(e, 6), e.y, k0(e) * c.r, e.mv.W); return true; },
      step(e, m) { const T = ticks(e, m), u = unitOf(e);
        if (!m.go && m.t >= m.W) { m.go = 1; if (u && u.fx.giant_snowball && !RL.some(b => Math.hypot(b.x - e.x, b.y - e.y) < k0(e) * 8)) RL.push({ e, c: m.c, r: u.fx.giant_snowball, x: front(e, 0.6), y: e.y, d: e.face, t: 0 });
          for (const o of G.E) if (o !== e && o.type === e.type && o.st !== 'dead' && Math.hypot(o.x - e.x, o.y - e.y) < k0(e) * 3) { o.face = e.face; o._an = { n: 'skill', t0: G.t, u: G.t + 20 }; } }
        for (const v of T.ev) if (v.fx !== 'giant_snowball') evFx(e, v, m.tx, m.ty); return m.t > m.end; } },
    /* 青行燈：熄燈，周圍漆黑 4 秒，只剩牠的燈和主角身邊一圈 */
    dark: { start(e, c) { return startMv(e, c, 'dark', 'skill'); },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty); if (!m.h && m.t >= m.W) { m.h = 1; if (Math.hypot(H.x - e.x, H.y - e.y) < k0(e) * m.c.r) giveSt('dark', m.c.dur, e); } return m.t > m.end; } },
    /* 饕餮：張口吸入，把主角吸到嘴邊咬一口 */
    inhale: { start(e, c) { if (!startMv(e, c, 'inhale', 'skill')) return false; e.mv.nx = 1; U().circ(e, front(e, 0.7), e.y, k0(e) * 1.2, e.mv.W); return true; },
      step(e, m) { ticks(e, m); if (m.t < m.end) return false; const u = unitOf(e), k = k0(e);
        if (!m.ih) { m.ih = m.t; if (u.act.inhale) { m.an = 'inhale'; m.ta = m.t; m.ak = 1; } m.vx = Y.fx(e, 'inward_vortex', front(e, 0.9), e.y - k * (e.ratio || 1) * 0.35, { loop: 1, life: m.c.dur }); }
        const dt = m.t - m.ih, T = tgt(), mx = front(e, 0.7), d = Math.hypot(T.x - mx, (T.y - e.y) / 0.6);
        if (!m.bit && T.hp > 0 && d < k * m.c.R) { const p = k * 0.035 * (1.2 - d / (k * m.c.R)), nx = T.x + (mx - T.x) / (d || 1) * p, ny = T.y + (e.y - T.y) / (d || 1) * p * 0.6; if (SC.walkable(nx, ny)) { T.x = nx; T.y = ny; } }
        if (!m.bit && d < k * 0.75) { m.bit = 1; hurt(e, m.c); SC.shake = Math.max(SC.shake || 0, 6); if (m.vx) m.vx.life = m.vx.t + 6; return false; }
        if (m.bit) { if (!m.bt) m.bt = dt + 20; return dt >= m.bt; } return dt >= m.c.dur; } },
    /* 混沌：周圍敵我隨機換位置 */
    chaos: { start(e, c) { if (!startMv(e, c, 'chaos', 'skill')) return false; U().circ(e, e.x, e.y, k0(e) * c.r, e.mv.W); return true; },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty);
        if (!m.h && m.t >= m.W) { m.h = 1; const k = k0(e), R = k * m.c.r, L = [], P = G.PARTY && G.PARTY.list;
          if (H.hp > 0 && Math.hypot(H.x - e.x, H.y - e.y) < R) L.push(H); if (P) for (const q of P) if (q.hp > 0 && q.st !== 'down' && Math.hypot(q.x - e.x, q.y - e.y) < R) L.push(q);
          for (const o of G.E) if (o !== e && o.st !== 'dead' && !o.bb && !o.boss && !o._hid && Math.hypot(o.x - e.x, o.y - e.y) < R) L.push(o);
          if (L.length >= 2) { const pos = L.map(o => [o.x, o.y]); for (let i = pos.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * i); [pos[i], pos[j]] = [pos[j], pos[i]]; }
            L.forEach((o, i) => { o.x = pos[i][0]; o.y = pos[i][1]; Y.fx(e, 'chaos_swap', o.x, o.y - k * 0.5); }); stunH(m.c.stn); SC.shake = Math.max(SC.shake || 0, 4); } }
        return m.t > m.end; } },
    /* 管狐：分出 2 隻分身，分身打一下就散 */
    split: { start(e, c) { if (e._dec || G.E.some(o => o._dec && o.ysm === e && o.st !== 'dead')) return false; return startMv(e, c, 'split', 'skill'); },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty);
        if (!m.h && m.t >= m.W) { m.h = 1; const k = k0(e), L = [e];
          for (let i = 0; i < m.c.n; i++) { const x = e.x + (i ? -1 : 1) * k * 0.9, y = e.y + (i ? 20 : -20); if (!SC.walkable(x, y)) continue; const o = G.spawnOni(x, y, 0, e.lv, e.type);
            if (o) { o._dec = 1; o.ysm = e; o.die = G.t + 480; o.hp = o.hpMax = 1; o.atk = Math.round(e.atk * 0.3); o._ysk = null; o.noLoot = 1; o._seenT = G.t; o.delay = 0; L.push(o); } }
          if (L.length > 1) { const j = Math.floor(Math.random() * L.length), o = L[j]; if (o !== e) { const x = e.x, y = e.y; e.x = o.x; e.y = o.y; o.x = x; o.y = y; } }
          if (!(m.rec.ev || []).length) for (const o of L) Y.fx(e, 'fox_split', o.x, o.y - k * 0.4); } return m.t > m.end; } },
    /* 檮杌：硬化，一次疊 4 層減傷 */
    harden: { start(e, c) { return startMv(e, c, 'harden', 'skill'); },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty); if (!m.h && m.t >= m.W) { m.h = 1; stack(e, m.c.n); if (!(m.rec.ev || []).length) Y.fx(e, 'hide_harden', e.x, e.y - k0(e) * (e.ratio || 1) * 0.5); } return m.t > m.end; } },
    /* 覺：讀心，下一招一定看穿 */
    read: { start(e, c) { if (!startMv(e, c, 'read', 'skill')) return false; e.mv.nx = 1; return true; },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty); if (!m.h && m.t >= m.W) { m.h = 1; e._rdC = 0; Y.fx(e, 'mind_read', e.x, e.y - k0(e) * (e.ratio || 1) * 0.7); } return m.t > m.end; } },
    /* 旱魃：熱浪，身邊一圈留下乾旱地 */
    drought: { start(e, c) { if (!startMv(e, c, 'drought', 'skill')) return false; U().circ(e, e.x, e.y, k0(e) * c.r, e.mv.W); return true; },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty);
        if (!m.h && m.t >= m.W) { m.h = 1; const k = k0(e); if (inC(e.x, e.y, k * m.c.r)) hurt(e, m.c); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; dry(e, e.x + Math.cos(a) * k * 0.9, e.y + Math.sin(a) * k * 0.4, 300); } } return m.t > m.end; } } };
  for (const k in KIND) Y.KIND[k] = KIND[k];
  (function reg() { const F = G.FOEAI; if (!F || !F.MV) return setTimeout(reg, 50); for (const k in KIND) { const st = KIND[k].step; F.MV['ys_' + k] = { step(e, m) { const r = st(e, m); if (r) { nextAct(e, m); e._hid = 0; e._cl = 0; } return r; } }; } })();
  /* ---------- 被動 ---------- */
  function stack(e, n) { e._st4 = Math.min(10, (e._drT > G.t && e._st4 ? e._st4 : 0) + n); e._dr = e._st4 * 0.06; e._drT = G.t + 180; }
  function dry(e, x, y, life) { const u = unitOf(e), r = u && u.fx && u.fx.drought; if (!r || !SC.walkable(x, y)) return; if (Y.ZN.filter(z => z.dry).length > 40) return;
    Y.ZN.push({ e, u, r, x, y, t: 0, life, rr: k0(e) * 0.45, m: 0.1, sc: fxK(e, u) * 0.75, flip: Math.random() < 0.5, dry: 1 }); }
  const des = e => { const Yk = G.YK, i = Yk && Yk.isNew(e.type) && Yk.of(e.type); return i ? i.d.code : ''; };
  (function hkO() { if (!G.oniStep) return setTimeout(hkO, 50); const os0 = G.oniStep; G.oniStep = function (e) {
      if (!e || e.bb || e.boss) return os0.apply(this, arguments);
      if (e._p4 === undefined) e._p4 = des(e);
      const c = e._p4, a0 = e.atkHit; const r = os0.apply(this, arguments); if (e.st === 'dead') return r;
      /* 旱魃：走過留下乾旱地 */
      if (c === 'Y079' && G.t % 24 === 0 && !e.mv && (e.st === 'walk' || e.st === 'chase')) { const p = e._dp; if (!p || Math.hypot(p[0] - e.x, p[1] - e.y) > k0(e) * 0.5) { e._dp = [e.x, e.y]; dry(e, e.x, e.y, 240); } }
      /* 大蝦蟇：普攻舌頭命中把主角拉近 */
      if (c === 'Y068' && e.st === 'atk' && !a0 && e.atkHit) { const k = k0(e), rx = (H.x - e.x) * e.face; if (rx > 0 && rx < k * sk('Y068').pull && Math.abs(H.y - e.y) < 34 && H.hp > 0) { const x = front(e, 0.7); if (SC.walkable(x, H.y)) H.x = x; G.H._stn = Math.max(G.H._stn || 0, 12); } }
      return r; }; })();
  (function hkDm() { if (!G.damageOni) return setTimeout(hkDm, 50); const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) {
      if (!e || e.st === 'dead' || e.bb || e.boss) return d0.apply(this, arguments);
      if (e._p4 === undefined) e._p4 = des(e); const c = e._p4;
      /* 管狐分身：打一下就散 */
      if (e._dec) { Y.fx(e, 'fox_split', e.x, e.y - k0(e) * 0.4); e.hp = 0; e.st = 'dead'; e.t = 0; e.noLoot = 1; return; }
      if (e._cl) e._cl = 0;   // 子泣爺被打就放手
      /* 覺：每 6 秒看穿一次 */
      const busy = e.mv && /^ys_/.test(e.mv.k);
      if (c === 'Y069' && !busy && !(e._rdC > G.t)) { e.mv = null; e.st = 'walk'; const u = unitOf(e), k = k0(e); e._rdC = G.t + (sk('Y069').dcd || 360);
        if (u && u.act.dodge) { const n = Math.ceil(A.dur(u.act.dodge) / TK); e._an = { n: 'dodge', t0: G.t, u: G.t + n }; e.stun = Math.max(e.stun || 0, n); e._ivT = G.t + n; }
        const x = e.x - Math.sign(H.x - e.x || 1) * k * 0.9; if (SC.walkable(x, e.y)) e.x = x; Y.fx(e, 'mind_read', e.x, e.y - k * (e.ratio || 1) * 0.6); return; }
      /* 刑天：正面被打舉盾 */
      if (c === 'Y080' && !busy && !(e._gdC > G.t) && Math.sign(H.x - e.x) === e.face) { const u = unitOf(e); e._gdC = G.t + 240;
        if (u && u.act.guard) { const n = Math.ceil(A.dur(u.act.guard) / TK); e._an = { n: 'guard', t0: G.t, u: G.t + n }; e.stun = Math.max(e.stun || 0, n); e._dr = 0.85; e._drT = G.t + n; }
        Y.fx(e, 'shield_contact', front(e, 0.5), e.y - k0(e) * 0.6); }
      if (e._dmgUp > G.t) mult *= 1.3;   // 朧車撞牆暈住：多吃 30%
      const hp0 = H.hp, eh = e.hp, r = d0.call(this, e, mult, big, fc, opt);
      if (ST.dry > 0 && H.hp > hp0) H.hp = hp0;   // 乾旱：吸血無效
      if (c === 'Y077' && e.hp < eh && e.st !== 'dead') { stack(e, 1); if (e._st4 % 3 === 0) Y.fx(e, 'hide_harden', e.x, e.y - k0(e) * (e.ratio || 1) * 0.5); }
      return r; }; })();
  (function hkDr() { if (!G.drawOni) return setTimeout(hkDr, 50); const dw = G.drawOni; G.drawOni = function (e) { if (e && e._dec && e.st !== 'dead') { const c = G.ctx, a = c.globalAlpha; c.globalAlpha = a * 0.78; try { return dw.apply(this, arguments); } finally { c.globalAlpha = a; } } return dw.apply(this, arguments); }; })();
})();
