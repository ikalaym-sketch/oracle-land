/* ==========================================================================
 * 檔案    : js/210_yskill3.js
 * 版本    : r3.511.0  (2026-12-06)　跳章依劇情順序重建（頭目／開章旗標清理、心事不完成、外傳旗標宣告）；外傳怪現身改時間鎖；外傳圖不出赤鬼；競技場連戰；主線追蹤依章節先後
 * 舊版    : r3.324.0  (2026-12-01)　妖怪第 4 批新圖（Y061～Y080，20 種＋鐵鼠小鼠）、15 種新招式與被動、主角新狀態（重／砂／暗／旱）
 * 舊版    : r3.321.0  (2026-12-02)　妖怪第 3 批（Y041～Y060）技能、新妖怪行為、主角異常狀態
 * 說明    : 1. 主角異常狀態 H._ys（每格倒數）：
 *              rev 左右顛倒（天邪鬼）／sil 沉默：招式、技、奧義按不出來（以津真天）／mark 受傷 +30%（犬神）／
 *              noev 閃避無效：閃身沒有無敵（百目鬼）／psn 中毒：每 0.5 秒掉血（腐武者、牛鬼、山姥毒池）。
 *              頭上顯示狀態字（顛、默、印、眼、毒）。
 *           2. 新招式種類：heal 同伴回血（鬼巫女）、rally 同伴加攻（熊）、hex 對目標下咒（天邪鬼、犬神）、
 *              cone 前方吐息＋中毒（腐武者、牛鬼）、lob 拋物線丟出（山姥鍋＋毒池、山童大石）、
 *              burrow 鑽地從腳下竄出（野槌）、bite2 尾咬＋落雷（鵺）、seize 抓住（狒狒往後扔、餓者髑髏捏碎）、
 *              snare 髮手拉近（二口女）、gaze 百眼注視（百目鬼）。
 *           3. 新妖怪被動：無臉怪平常偽裝成路人（打不到），主角走近才翻臉突襲；餓者髑髏出場先從地底爬出；
 *              見越入道被主角正面看著時一段一段長大（最多 2 倍，攻擊跟著變強）；
 *              骨女第一次被打倒時倒下後再爬 5 秒（再打一下或爬完才真的死）；二口女普攻背後也有一口。
 *           ・參數表 SK3（以造型編號為鍵）併入 205 的 SK；要調整用 G.YK.OVR。
 *           ・效能：被動只對有該旗標的妖怪檢查；異常狀態只存在主角身上一個小物件。
 * 依賴    : 205_yskill（YSK.I 內部函式、KIND、SK）、139_foeai（MV、U）、03_actors（heroStep／oniStep／hurtHero／damageOni）、204_yokai（YK）
 * ========================================================================== */
(function () {
  'use strict';
  const Y = G.YSK; if (!Y || !Y.I) return;
  const { startMv, ticks, evFx, inC, hurt, stunH, k0, unitOf, fxK, conf, nextAct, tgt } = Y.I;
  const SC = G.SC, A = G.ANIM, H = G.H, TK = 1000 / 60, HH = () => G.HERO_H, S = y => SC.depth(y), U = () => G.FOEAI && G.FOEAI.U;
  Object.assign(Y.SK, {
    Y041: { k: 'heal', W: 44, r: 3, hp: 0.15, cd: 600, rng: [0, 8] },
    Y042: { k: 'spin', W: 36, r: 1.0, m: 0.6, kb: 0.2, cd: 420, rng: [0, 1.5] },
    Y043: { k: 'hex', W: 40, r: 0.8, st: 'rev', dur: 120, cd: 720, rng: [0.8, 5] },
    Y044: { k: 'burrow', W: 30, r: 0.7, m: 1.3, kb: 0.8, cd: 600, rng: [1.5, 6] },
    Y045: { k: 'ground', W: 48, r: 0.65, m: 1.1, cd: 480, rng: [1, 6] },
    Y046: { k: 'cone', W: 42, L: 2.0, w: 1.0, m: 0.5, psn: 180, cd: 540, rng: [0, 2.2] },
    Y047: { k: 'cry', W: 44, r: 2.0, m: 0.3, st: 'sil', dur: 180, cd: 720, rng: [0, 2.4] },
    Y048: { k: 'hex', W: 40, r: 0.8, st: 'mark', dur: 300, cd: 720, rng: [0.8, 5] },
    Y049: { k: 'bite2', W: 40, r: 0.9, r2: 0.65, m: 0.9, m2: 1.4, cd: 540, rng: [0.5, 4] },
    Y050: { k: 'seize', W: 40, r: 0.6, m: 0.6, m2: 0.9, throw: 2.2, cd: 600, rng: [0, 1.6] },
    Y051: { k: 'cone', W: 44, L: 2.6, w: 1.2, m: 0.6, psn: 180, cd: 540, rng: [0, 2.8] },
    Y052: { k: 'lob', W: 40, m: 0.8, r: 0.6, pool: 240, pm: 0.25, cd: 600, rng: [1.5, 6] },
    Y053: { k: 'lob', W: 44, m: 1.3, r: 0.7, kb: 0.8, cd: 540, rng: [1.5, 6] },
    Y054: { k: 'rally', W: 44, r: 3, atk: 0.3, dur: 300, cd: 720, rng: [0, 8] },
    Y055: { k: 'reveal', W: 30, r: 0.8, m: 1.4, kb: 0.5, cd: 600, rng: [0, 1.4], wake: 1.7 },
    Y056: { k: 'seize', W: 46, r: 0.75, m: 0.5, m2: 2.0, cd: 600, rng: [0, 1.8] },
    Y057: { k: 'melee', W: 50, r: 1.0, cx: 0.8, m: 1.2, kb: 0.6, cd: 480, rng: [0, 1.8] },
    Y058: { k: 'snare', W: 40, L: 2.6, w: 0.6, m: 0.6, cd: 540, rng: [1, 2.8] },
    Y059: { k: 'melee', W: 34, r: 0.8, cx: 0.7, m: 1.0, cd: 420, rng: [0, 1.5], crawl: 300 },
    Y060: { k: 'gaze', W: 46, L: 4, w: 0.8, m: 0.4, st: 'noev', dur: 180, cd: 720, rng: [0.5, 4.5] } });
  /* ---------- 主角異常狀態 ---------- */
  const ST = H._ys || (H._ys = {}), STN = { rev: ['顛', '#c77dff'], sil: ['默', '#9aa4b8'], mark: ['印', '#ff6a55'], noev: ['眼', '#ffd06a'], psn: ['毒', '#7fd36b'] };
  const giveSt = (k, n, src) => { const T = tgt(); if (T !== G.H || !n) return; ST[k] = Math.max(ST[k] || 0, n); if (k === 'psn') ST.psnA = src ? src.atk * 0.12 : 4; };
  Y.status = ST; Y.STN = STN; Y.giveSt = giveSt;   /* r3.324.0：給 211 加狀態 */
  (function hkH() { if (!G.heroStep) return setTimeout(hkH, 50); const hs0 = G.heroStep; G.heroStep = function () { const IN = G.IN;
      for (const k in STN) if (ST[k] > 0) ST[k]--;
      if (ST.sil > 0 && IN) for (const k of ['c1', 'c2', 'c3', 'skA', 'skB', 'ult']) IN[k] = false;
      if (ST.psn > 0 && ST.psn % 30 === 0 && H.hp > 1) { const d = Math.max(1, Math.round(ST.psnA || 4)); H.hp = Math.max(1, H.hp - d); G.NUMS.push({ x: H.x, y: H.y - HH() * S(H.y) - 6, v: d, hurt: true, t: 0 }); }
      const flip = ST.rev > 0 && IN; if (flip) IN.mx = -IN.mx;
      let r; try { r = hs0.apply(this, arguments); } finally { if (flip) IN.mx = -IN.mx; }
      if (ST.noev > 0 && H.act && (H.act.kind === 'dodge' || H.act.kind === 'dash')) H.inv = 0;
      return r; }; })();
  (function hkHurt() { if (!G.hurtHero) return setTimeout(hkHurt, 50); const h0 = G.hurtHero; G.hurtHero = function (atk, srcX) { return h0.call(this, ST.mark > 0 ? atk * 1.3 : atk, srcX); }; })();
  (function hkUI() { if (!G.UI || !G.UI.draw) return setTimeout(hkUI, 80); const ud = G.UI.draw; G.UI.draw = function () { const r = ud.apply(this, arguments);
      if (G.mode === 'play' && SC.toScreen) { const L = Object.keys(STN).filter(k => ST[k] > 0); if (L.length) { const p = SC.toScreen(H.x, H.y - HH() * S(H.y) - 22), c = G.ctx; c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 12px ${G.FONT_S}`;
          L.forEach((k, i) => { const x = p.x + (i - (L.length - 1) / 2) * 18, y = p.y; c.fillStyle = 'rgba(14,10,8,.78)'; c.beginPath(); c.arc(x, y, 8, 0, 6.283); c.fill(); c.fillStyle = STN[k][1]; c.fillText(STN[k][0], x, y + 0.5); }); c.restore(); } }
      return r; }; })();
  /* ---------- 新招式 ---------- */
  const tick = (e, m) => { const T = ticks(e, m); return T; };
  const KIND = {
    heal: { start(e, c) { return startMv(e, c, 'heal', 'skill'); },
      step(e, m) { const T = tick(e, m); for (const v of T.ev) evFx(e, v, e.x, e.y); if (!m.h && m.t >= m.W) { m.h = 1; const k = k0(e); for (const o of G.E) if (o.st !== 'dead' && !o.bb && o.hp < o.hpMax && Math.hypot(o.x - e.x, (o.y - e.y) * 1.6) < k * m.c.r) { const d = Math.round(o.hpMax * m.c.hp); o.hp = Math.min(o.hpMax, o.hp + d); G.NUMS.push({ x: o.x, y: o.y - k * (o.ratio || 1) - 6, v: '+' + d, col: '#8fe388', t: 0 }); } } return m.t > m.end; } },
    rally: { start(e, c) { return startMv(e, c, 'rally', 'skill'); },
      step(e, m) { const T = tick(e, m); for (const v of T.ev) evFx(e, v, e.x, e.y); if (!m.h && m.t >= m.W) { m.h = 1; const k = k0(e); for (const o of G.E) if (o.st !== 'dead' && !o.bb && Math.hypot(o.x - e.x, (o.y - e.y) * 1.6) < k * m.c.r) { if (!(o._raT > G.t)) { o._ra0 = o.atk; o.atk = Math.round(o.atk * (1 + m.c.atk)); } o._raT = G.t + m.c.dur; } } return m.t > m.end; } },
    hex: { start(e, c) { if (!startMv(e, c, 'hex', 'skill')) return false; const m = e.mv; U().circ(e, m.tx, m.ty, HH() * S(m.ty) * c.r, m.W); return true; },
      step(e, m) { const T = tick(e, m), hit = T.hit && inC(m.tx, m.ty, HH() * S(m.ty) * m.c.r); for (const v of T.ev) if (hit || v.sp !== 'target_body') evFx(e, v, tgt().x, tgt().y); if (hit) giveSt(m.c.st, m.c.dur, e); return m.t > m.end; } },
    cone: { start(e, c) { if (!startMv(e, c, 'cone', 'skill')) return false; const k = k0(e), m = e.mv; m.x1 = e.x + e.face * k * c.L; U().lane(e, e.x, e.y, m.x1, e.y, k * c.w, m.W); return true; },
      step(e, m) { const T = tick(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty); for (let i = 0; i < T.hit; i++) if (U().inLane(e.x, e.y, m.x1, e.y, k0(e) * m.c.w)) { hurt(e, m.c); giveSt('psn', m.c.psn, e); } return m.t > m.end; } },
    gaze: { start(e, c) { if (!startMv(e, c, 'gaze', 'skill')) return false; const k = k0(e), m = e.mv; m.x1 = e.x + e.face * k * c.L; U().lane(e, e.x, e.y, m.x1, e.y, k * c.w, m.W); return true; },
      step(e, m) { const T = tick(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty); if (T.hit && U().inLane(e.x, e.y, m.x1, e.y, k0(e) * m.c.w)) { hurt(e, m.c); giveSt(m.c.st, m.c.dur, e); } return m.t > m.end; } },
    snare: { start(e, c) { if (!startMv(e, c, 'snare', 'skill')) return false; const k = k0(e), m = e.mv; m.x1 = e.x + e.face * k * c.L; U().lane(e, e.x, e.y, m.x1, e.y, k * c.w, m.W); return true; },
      step(e, m) { const T = tick(e, m); if (T.hit && U().inLane(e.x, e.y, m.x1, e.y, k0(e) * m.c.w)) { const tg = tgt(); for (const v of T.ev) evFx(e, v, tg.x, tg.y); hurt(e, m.c); m.pull = 14; m.px = e.x + e.face * k0(e) * 0.7; }
        if (m.pull > 0) { m.pull--; const tg = tgt(), nx = tg.x + (m.px - tg.x) * 0.2; if (SC.walkable(nx, tg.y)) tg.x = nx; } return m.t > m.end && !(m.pull > 0); } },
    /* 拋物線丟出：起手鎖定落點，飛 30 格；落地範圍傷害，山姥另留毒池 */
    lob: { start(e, c) { if (!startMv(e, c, 'lob', 'skill')) return false; U().circ(e, e.mv.tx, e.mv.ty, HH() * S(e.mv.ty) * c.r, e.mv.W + 30); return true; },
      step(e, m) { const T = tick(e, m), u = unitOf(e);
        for (const v of T.ev) { const r = u && u.fx && u.fx[v.fx]; if (r && v.sp !== 'impact_ground') { const [x, y] = Y.I.sock ? Y.I.sock(e, v.d || [0, 0]) : [e.x, e.y]; m.pj = { r, x0: x, y0: y, z0: e.y - y, t: 0 }; } }
        if (m.t >= m.W && !m.pj) { const r = u && u.fx && Object.values(u.fx).find(f => f.sp === 'projectile' || f.sp === 'caster'); if (r) m.pj = { r, x0: e.x + e.face * k0(e) * 0.4, y0: e.y, z0: k0(e) * 0.8, t: 0 }; }
        if (m.pj && !m.land) { m.pj.t++; if (m.pj.t >= 30) { m.land = 1; const k = HH() * S(m.ty); if (inC(m.tx, m.ty, k * m.c.r)) hurt(e, m.c); SC.shake = Math.max(SC.shake || 0, 3); G.FX.push({ k: 'dust', x: m.tx, y: m.ty, t: 0, life: 20 });
            const pr = u.fx.poison_pool; if (m.c.pool && pr) Y.ZN.push({ e, u, r: pr, x: m.tx, y: m.ty, t: 0, life: m.c.pool, rr: k * m.c.r * 1.3, m: m.c.pm, sc: fxK(e, u), flip: false, psn: 1 }); } }
        return m.land && m.t > m.end; },
      draw(e, m) { const p = m.pj; if (!p || m.land) return; const q = p.t / 30, x = p.x0 + (m.tx - p.x0) * q, gy = e.y + (m.ty - e.y) * q, z = p.z0 * (1 - q) + Math.sin(q * Math.PI) * k0(e) * 1.4, fr = A.frameAt({ f: p.r.f, loop: true }, p.t * TK); A.draw(unitOf(e), fr, x, gy - z, fxK(e, unitOf(e)) * 0.9, e.face < 0, 1); } },
    cry: { start(e, c) { if (!startMv(e, c, 'cry', 'skill')) return false; U().circ(e, e.x, e.y, k0(e) * c.r, e.mv.W); return true; },
      step(e, m) { const T = tick(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty); if (T.hit && inC(e.x, e.y, k0(e) * m.c.r)) { hurt(e, m.c); giveSt(m.c.st, m.c.dur, e); } return m.t > m.end; } },
    /* 鑽地：播技能→鑽地（藏起來、打不到）→移到目標腳下（預警）→竄出 */
    burrow: { start(e, c) { if (!startMv(e, c, 'burrow', 'skill')) return false; e.mv.nx = 1; return true; },
      step(e, m) { const u = unitOf(e), B = u.act.burrow, E = u.act.erupt; if (!B || !E) return m.t > m.end;
        const t1 = m.end, t2 = t1 + Math.ceil(A.dur(B) / TK), t3 = t2 + 36, t4 = t3 + Math.ceil(A.dur(E) / TK);
        if (m.t === t1) { m.an = 'burrow'; m.ta = m.t; m.ak = 1; evFx(e, { t: 'fx', fx: 'burrow_dust', sp: 'caster_ground' }, e.x, e.y); }
        if (m.t === t2) { e._hid = 1; const tg = tgt(); m.ex = tg.x; m.ey = tg.y; U().circ(e, m.ex, m.ey, HH() * S(m.ey) * m.c.r, 36); }
        if (m.t === t3) { if (SC.walkable(m.ex, m.ey)) { e.x = m.ex; e.y = m.ey; } e._hid = 0; m.an = 'erupt'; m.ta = m.t; m.ak = 1; }
        if (m.t > t3 && !m.hit && (m.t - t3) * TK >= (E.trgMs || 0)) { m.hit = 1; evFx(e, { t: 'fx', fx: 'eruption', sp: 'caster_ground' }, e.x, e.y); if (inC(e.x, e.y, k0(e) * m.c.r)) hurt(e, m.c); SC.shake = Math.max(SC.shake || 0, 4); }
        return m.t >= t4; } },
    /* 鵺：第一段尾蛇咬前方，第二段落雷打起手時鎖定的位置 */
    bite2: { start(e, c) { if (!startMv(e, c, 'bite2', 'skill')) return false; const m = e.mv; U().circ(e, m.tx, m.ty, HH() * S(m.ty) * c.r2, m.W + 24); return true; },
      step(e, m) { const T = tick(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty); for (let i = 0; i < T.hit; i++) { m.hn = (m.hn || 0) + 1; if (m.hn === 1) { if (inC(e.x + e.face * k0(e) * 0.8, e.y, k0(e) * m.c.r)) hurt(e, m.c); } else if (inC(m.tx, m.ty, HH() * S(m.ty) * m.c.r2)) hurt(e, m.c, m.c.m2 / m.c.m); } return m.t > m.end; } },
    /* 抓：起手到觸發格抓前方，抓到就播 grab（主角被定住），放手格扔到身後（狒狒）或捏碎（餓者髑髏） */
    seize: { start(e, c) { if (!startMv(e, c, 'seize', 'skill')) return false; U().circ(e, e.x + e.face * k0(e) * 0.7, e.y, k0(e) * c.r, e.mv.W); return true; },
      step(e, m) { const u = unitOf(e), G2 = u.act.grab, k = k0(e);
        if (!m.got && m.t === m.W) { if (G2 && tgt() === G.H && G.H.hp > 0 && inC(e.x + e.face * k * 0.7, e.y, k * m.c.r)) { m.got = m.t; m.an = 'grab'; m.ta = m.t; m.ak = 1; m.rec = G2; m.evi = 0; m.hi = 0; m.end = m.t + Math.ceil(A.dur(G2) / TK); stunH(m.end - m.t + 6); hurt(e, m.c); } }
        if (m.got) { const ft = (m.t - m.got) * TK, fi = i => (G2.f.slice(0, i).reduce((a, f) => a + f[6], 0)); if (!m.rl) { G.H.x = e.x + e.face * k * 0.55; G.H.y = e.y + 2; }
          for (const v of (G2.ev || [])) if (!m['e' + v.f] && ft >= v.ms) { m['e' + v.f] = 1; evFx(e, Object.assign({}, v, { ix: e.x - e.face * k * (m.c.throw || 0), iy: e.y }), e.x - e.face * k * (m.c.throw || 0), e.y); }
          if (G2.sq !== undefined && !m.sq && ft >= fi(G2.sq)) { m.sq = 1; hurt(e, m.c, m.c.m2 / m.c.m); SC.shake = Math.max(SC.shake || 0, 6); }
          if (G2.rel !== undefined && !m.rl && ft >= fi(G2.rel)) { m.rl = 1; if (m.c.throw) { const tx = e.x - e.face * k * m.c.throw; for (let i = 10; i >= 0; i--) { const x = e.x + (tx - e.x) * i / 10; if (SC.walkable(x, e.y)) { G.H.x = x; break; } } hurt(e, m.c, m.c.m2 / m.c.m); } G.H._stn = Math.min(G.H._stn || 0, 10); } }
        return m.t > m.end; } },
    /* 無臉怪：翻臉突襲（由偽裝觸發） */
    reveal: { start() { return false; },
      step(e, m) { const T = tick(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty); if (T.hit && inC(e.x + e.face * k0(e) * 0.6, e.y, k0(e) * m.c.r)) hurt(e, m.c); return m.t > m.end; } } };
  for (const k in KIND) Y.KIND[k] = KIND[k];
  (function reg() { const F = G.FOEAI; if (!F || !F.MV) return setTimeout(reg, 50); for (const k in KIND) { const st = KIND[k].step; F.MV['ys_' + k] = { step(e, m) { const r = st(e, m); if (r) { nextAct(e, m); e._hid = 0; } return r; } }; } })();
  /* 拋物線物體畫在角色層之上（跟投射物同層） */
  (function hkD() { if (!G.drawLoot) return setTimeout(hkD, 50); const d0 = G.drawLoot; G.drawLoot = function () { const r = d0.apply(this, arguments); for (const e of G.E) if (e.mv && e.mv.k === 'ys_lob') try { KIND.lob.draw(e, e.mv); } catch (x) {} return r; }; })();
  /* 火車、山姥毒池：ZN 的毒池讓主角中毒 */
  (function hkZ() { if (!G.heroStep) return setTimeout(hkZ, 50); const hs = G.heroStep; G.heroStep = function () { for (const z of Y.ZN) if (z.psn && z.t % 30 === 15 && Math.hypot(H.x - z.x, (H.y - z.y) / 0.42) < z.rr) giveSt('psn', 90, z.e); return hs.apply(this, arguments); }; })();
  /* ---------- 被動 ---------- */
  const des = e => { const Yk = G.YK, i = Yk && Yk.isNew(e.type) && Yk.of(e.type); return i ? i.d.code : ''; };
  const hidden = e => e._hid || e._dg;
  (function hkO() { if (!G.oniStep) return setTimeout(hkO, 50); const os0 = G.oniStep; G.oniStep = function (e) {
      if (!e || e.bb || e.boss) return os0.apply(this, arguments);
      if (!e._p3i) { e._p3i = 1; const c = des(e); e._p3 = c; const u = unitOf(e);
        if (c === 'Y055' && u && u.act.disguise) { e._dg = 1; e.delay = 1e9; }
        else if (c === 'Y056' && u && u.act.emerge && !e.wv) { const n = Math.ceil(A.dur(u.act.emerge) / TK); e._an = { n: 'emerge', t0: G.t, u: G.t + n }; G.ANLOCK(e, n); e._ivT = G.t + n; }
        else if (c === 'Y057') { e._g0 = e.r0 || e.ratio; e._gi = 0; e._ga = e.atk; } }
      const c = e._p3;
      if (c === 'Y055' && e._dg) { e._an = { n: 'disguise', t0: e._an && e._an.n === 'disguise' ? e._an.t0 : G.t, u: G.t + 2 };
        const k = k0(e); if (e.hp < e.hpMax || Math.hypot(H.x - e.x, (H.y - e.y) * 1.6) < k * Y.SK.Y055.wake) { e._dg = 0; e.delay = 0; e._an = null; e._seenT = G.t; e.face = Math.sign(H.x - e.x) || 1; const F = U(), cc = conf(e); if (F && cc) { startMv(e, cc, 'reveal', 'skill'); } }
        else return; }
      if (c === 'Y057' && e.st !== 'dead' && !e.mv) { const k = k0(e), see = Math.sign(e.x - H.x) === H.face && Math.hypot(H.x - e.x, H.y - e.y) < k * 7;
        if (see && e._gi < 7) { e._gw = (e._gw || 0) + 1; if (e._gw >= 40) { e._gw = 0; e._gi++; const R = [1, 1.1429, 1.2857, 1.4286, 1.5714, 1.7143, 1.8571, 2][e._gi]; e.ratio = e.r0 = e._g0 * R; e.atk = Math.round(e._ga * (1 + (R - 1) * 0.6)); SC.shake = Math.max(SC.shake || 0, 2); G.FX.push({ k: 'dust', x: e.x, y: e.y, t: 0, life: 20 }); } } }
      if (e._crT) { if (e.st === 'dead') return os0.apply(this, arguments); if (G.t > e._crT) { e._crT = 0; e.hp = 0; e.st = 'dead'; e.t = 0; if (G.RPG && G.RPG.onKill) G.RPG.onKill(e); if (G.STORY && G.STORY.onKill) G.STORY.onKill(e); return; }
        if (e._crS > G.t) return; const u = unitOf(e); e._an = { n: 'crawl', t0: e._crA || (e._crA = G.t), u: G.t + 2 }; const dx = H.x - e.x, dy = H.y - e.y, d = Math.hypot(dx, dy) || 1, sp = 0.55; e.face = Math.sign(dx) || e.face;
        if (d > k0(e) * 0.4) { const nx = e.x + dx / d * sp, ny = e.y + dy / d * sp * 0.6; if (SC.walkable(nx, ny)) { e.x = nx; e.y = ny; } } else if (!(e._crH > G.t)) { e._crH = G.t + 40; G.hurtHero(e.atk * 0.35, e.x); }
        if (e.flash > 0) e.flash--; return; }
      const r = os0.apply(this, arguments);
      /* 二口女：普攻第 6 格後腦咬（背後判定） */
      if (c === 'Y058' && e.st === 'atk' && !e.mv && e.atkHit && !e._rb) { const u = unitOf(e), R = u && u.act.attack, ms = R && R.hitMs && R.hitMs[1]; if (ms !== undefined && e.t * TK >= e.atkMs * 0.48 * (ms / (R.hitMs[0] || ms))) { e._rb = 1; const rx = (H.x - e.x) * e.face, k = k0(e); if (rx < 10 && rx > -k * 0.9 && Math.abs(H.y - e.y) < 30) G.hurtHero(e.atk * 0.8, e.x); } }
      if (e.st !== 'atk') e._rb = 0;
      /* 熊的加攻到期 */
      if (e._raT && G.t > e._raT) { e.atk = e._ra0 || e.atk; e._raT = 0; }
      return r; }; })();
  /* 骨女：第一次被打倒→倒下（無敵）→再爬 5 秒；藏起來、偽裝中打不到 */
  (function hkDm() { if (!G.damageOni) return setTimeout(hkDm, 50); const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) {
      if (!e || e.st === 'dead' || e.bb) return d0.apply(this, arguments); if (hidden(e)) return;
      if (e._p3 === undefined) e._p3 = des(e);
      if (e._p3 === 'Y059' && !e._cr1 && !e._crT) { e.hp += 1e9; let r; try { r = d0.apply(this, arguments); } finally { e.hp -= 1e9; }
        if (e.hp <= 0) { e._cr1 = 1; e.hp = 1; e.mv = null; e.st = 'walk'; const u = unitOf(e), n = u && u.act.death ? Math.ceil(A.dur(u.act.death) / TK) : 30; e._an = { n: 'death', t0: G.t, u: G.t + n }; e._crS = G.t + n; e._crT = G.t + n + (Y.SK.Y059.crawl || 300); e._ivT = G.t + n; }
        return r; }
      if (e._ivT > G.t) return; return d0.apply(this, arguments); }; })();
  /* 藏起來（鑽地中）不畫 */
  (function hkDr() { if (!G.drawOni) return setTimeout(hkDr, 50); const dw = G.drawOni; G.drawOni = function (e) { if (e && e._hid) return; return dw.apply(this, arguments); }; })();
})();
