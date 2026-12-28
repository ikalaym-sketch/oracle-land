/* ==========================================================================
 * 檔案    : js/210_yskill3.js
 * 版本    : r3.860.0  (2026-12-29)　第 1 章新鏡頭（遠近自然縮放，走路、劇情、頭目戰同一套）；78 張地圖改好懂的名字，台詞、任務、天下爭霸據點一起改；章末由小雪帶你一起回神社、直接接後山封印檢查；披肩、古錢當場說
 * 舊版    : r3.837.0  (2026-12-24)　天下爭霸招式重做：普攻62種三段連段、招式283招16池三級變化、玩家電腦敵將同招；頭目不走劇情機關；每招自己的卡面
 * 舊版    : r3.765.0  (2026-12-16)　史萊姆分裂：小史萊姆繼承母體的任務／事件／守點歸屬，兩隻都死才算擊殺 1 隻（修「河童的清淤」換成史萊姆後計數不動）
 * 舊版    : r3.560.0  (2026-12-08)　JS整理⑫：相鄰小檔合併 15→5（兩岸城攻防、夥伴心事、妖怪技能、主線補完、支線補完）
 * 舊版    : r3.511.0  (2026-12-06)　跳章依劇情順序重建（頭目／開章旗標清理、心事不完成、外傳旗標宣告）；外傳怪現身改時間鎖；外傳圖不出赤鬼；競技場連戰；主線追蹤依章節先後
 * 舊版    : r3.324.0  (2026-12-01)　妖怪第 4 批新圖（Y061～Y080，20 種＋鐵鼠小鼠）、15 種新招式與被動、主角新狀態（重／砂／暗／旱）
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
      if (G.mode === 'play' && SC.toScreen) { const L = Object.keys(STN).filter(k => ST[k] > 0); if (L.length) { const p = SC.toScreen(H.x, H.y - HH() * S(H.y) - 22, H.y), c = G.ctx; c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 12px ${G.FONT_S}`;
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
        if (c === 'Y055' && u && u.act.disguise && !(G.TK && G.TK.LIVE && G.TK.LIVE.on)) {   /* 天下爭霸：不扮村人（裝成路人時看不見也打不到，探索永遠清不完） */ e._dg = 1; e.delay = 1e9; }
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
  /* r3.765.0：小史萊姆死亡：同家族不是最後一隻＝這次不算任務擊殺（53_quest 計數看 e.qid）；導引照樣指到小史萊姆 */
  (function hkKl() { const R = G.RPG; if (!R || !R.onKill) return setTimeout(hkKl, 50); const k1 = R.onKill; R.onKill = function (e) { if (e && e._fam && !e._famD) { e._famD = 1; if (--e._fam.n > 0) { const q = e.qid; e.qid = null; try { return k1.apply(this, arguments); } finally { e.qid = q; } } } return k1.apply(this, arguments); }; })();
  (function hkDr() { if (!G.drawOni) return setTimeout(hkDr, 50); const dw = G.drawOni; G.drawOni = function (e) { if (e && e._hid) return; return dw.apply(this, arguments); }; })();
})();

/* ===== r3.560 合併：原 211_yskill4.js 全文（逐字搬入；本來就緊鄰載入，順序不變。原檔移到 js/_off 保留） ===== */
try {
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
    const ph = SC.toScreen(H.x, H.y - HH() * S(H.y) * 0.5, H.y); hole(ph.x, ph.y, D ? 70 : 95);
    if (D) for (const e of G.E) if (e._p4 === 'Y074' && e.st !== 'dead') { const k = k0(e), p = SC.toScreen(e.x + e.face * k * 0.25, e.y - k * (e.ratio || 1) * 0.55, e.y); hole(p.x, p.y, 150 + Math.sin(G.t * 0.2) * 6); }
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
} catch (e) { console.error('210_yskill3 原211段', e); }

/* ===== r3.560 合併：原 212_yskill5.js 全文（逐字搬入；本來就緊鄰載入，順序不變。原檔移到 js/_off 保留） ===== */
try {
(function () {
  'use strict';
  const Y = G.YSK; if (!Y || !Y.I || !Y.STN) return;
  const { startMv, ticks, evFx, inC, hurt, stunH, k0, unitOf, nextAct, tgt, shoot } = Y.I;
  const SC = G.SC, A = G.ANIM, H = G.H, TK = 1000 / 60, HH = () => G.HERO_H, S = y => SC.depth(y), U = () => G.FOEAI && G.FOEAI.U, ST = Y.status;
  Object.assign(Y.STN, { pet: ['石', '#b8b2a4'], chill: ['冷', '#9fd8ff'] });
  Object.assign(Y.SK, {
    Y081: { k: 'haste', W: 36, r: 3, dur: 300, cd: 720, rng: [0, 5] },
    Y082: { k: 'bats', W: 30, r: 0.7, m: 1.1, heal: 0.5, cd: 660, rng: [1.5, 6] },
    Y083: { k: 'bomb', W: 36, m: 1.0, r: 0.7, kb: 0.5, cd: 540, rng: [1.5, 6] },
    Y084: { k: 'regen', W: 30, hp: 0.05, dur: 240, cd: 720, rng: [0, 8], low: 0.7 },
    Y085: { k: 'nova', W: 34, r: 1.1, m: 0.9, stn: 30, cd: 480, rng: [0, 1.5] },
    Y086: { k: 'proj', W: 34, m: 0.7, sp: 0.075, cd: 420, rng: [1.2, 6] },
    Y087: { k: 'stone2', W: 30, dur: 120, dr: 1, r: 1.0, m: 1.2, kb: 0.6, cd: 720, rng: [0, 2] },
    Y088: { k: 'nova', W: 50, r: 1.8, m: 1.2, kb: 0.7, cd: 540, rng: [0, 2] },
    Y089: { k: 'ground', W: 46, r: 0.7, m: 0.9, root: 75, cd: 540, rng: [1, 6] },
    Y090: { k: 'nova', W: 44, r: 2.0, m: 0.4, stn: 60, cd: 720, rng: [0, 2.2] },
    Y091: { k: 'leap', W: 40, r: 0.8, m: 1.1, kb: 0.4, cd: 480, rng: [1, 4] },
    Y092: { k: 'cone', W: 40, L: 2.4, w: 0.9, m: 1.0, cd: 540, rng: [0, 2.6] },
    Y093: { k: 'swoop', W: 46, r: 0.9, m: 1.2, kb: 0, lift: 45, throw: 1.6, cd: 600, rng: [1.5, 6] },
    Y094: { k: 'fan', W: 40, m: 0.5, sp: 0.08, cd: 480, rng: [1.2, 6] },
    Y095: { k: 'gaze', W: 44, L: 4, w: 0.8, m: 0.3, st: 'pet', dur: 180, cd: 660, rng: [0.5, 4.5] },
    Y096: { k: 'charge', W: 44, L: 4.5, m: 1.5, kb: 1.2, stn: 30, cd: 540, rng: [1.5, 5] },
    Y097: { k: 'boulder', W: 44, m: 1.5, r: 0.8, kb: 0.8, cd: 600, rng: [1.5, 6] },
    Y098: { k: 'medusa', W: 50, L: 4, w: 0.9, m: 0.3, stn: 90, cd: 660, rng: [0.5, 4.5] },
    Y099: { k: 'charge', W: 42, L: 5, m: 1.4, kb: 1.0, stn: 24, cd: 540, rng: [1.5, 5.5] },
    Y100: { k: 'cry', W: 46, r: 2.2, m: 0.7, st: 'chill', dur: 180, cd: 660, rng: [0, 2.4] } });
  /* ---------- 主角：石化、冷 → 變慢 ---------- */
  (function hkH() { if (!G.heroStep) return setTimeout(hkH, 50); const hs0 = G.heroStep; G.heroStep = function () { const IN = G.IN, f = (ST.pet > 0 ? 0.6 : 1) * (ST.chill > 0 ? 0.7 : 1);
      if (f < 1 && IN) { IN.mx *= f; IN.my *= f; } try { return hs0.apply(this, arguments); } finally { if (f < 1 && IN) { IN.mx /= f; IN.my /= f; } } }; })();
  (function hkSc() { if (!SC.enter) return setTimeout(hkSc, 50); const e0 = SC.enter; SC.enter = function () { ST.pet = 0; ST.chill = 0; return e0.apply(this, arguments); }; })();
  const front = (e, cx) => e.x + e.face * k0(e) * cx;
  const fireHit = () => { try { const a = G.MAGA && G.MAGA.AG && G.MAGA.AG(); return !!(a && a.cnt && a.cnt.fire > 0); } catch (x) { return false; } };
  const playAn = (m, n) => { m.an = n; m.ta = m.t; m.ak = 1; };
  /* 只留指定特效事件（拋物線類：炸彈本體飛出去，爆風落地才放） */
  const onlyEv = (m, keep) => { const R = m.rec; m.rec = Object.assign({}, R, { ev: (R.ev || []).filter(v => keep(v)) }); };
  const KIND = {
    /* 狼人：長嚎，自己和附近狼人攻速 ×1.5 */
    haste: { start(e, c) { return startMv(e, c, 'haste', 'skill'); },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, e.x, e.y); if (!m.h && m.t >= m.W) { m.h = 1; const k = k0(e); for (const o of G.E) if (o.st !== 'dead' && o.type === e.type && Math.hypot(o.x - e.x, (o.y - e.y) * 1.6) < k * m.c.r) o._hs = G.t + m.c.dur; } return m.t > m.end; } },
    /* 吸血鬼：化蝠（藏身）飛到目標背後 → 還原 → 爪擊吸血 */
    bats: { start(e, c) { if (!startMv(e, c, 'bats', 'skill')) return false; e.mv.nx = 1; return true; },
      step(e, m) { const u = unitOf(e), Tf = u.act.transform, Rs = u.act.restore; ticks(e, m); if (m.t < m.end) return false; const k = k0(e);
        if (!m.p) { m.p = 1; m.t1 = m.t; if (Tf) playAn(m, 'transform'); }
        const nT = Tf ? Math.ceil(A.dur(Tf) / TK) : 10, nR = Rs ? Math.ceil(A.dur(Rs) / TK) : 10, t2 = m.t1 + nT, t3 = t2 + 30, t4 = t3 + nR;
        if (m.t === t2) { e._hid = 1; e._ivT = t3 - m.t + G.t; const T = tgt(); m.sx = e.x; m.sy = e.y; m.x1 = T.x - (T.face || 1) * k * 0.8; m.y1 = T.y; if (!SC.walkable(m.x1, m.y1)) m.x1 = T.x + (T.face || 1) * k * 0.8;
          m.bt = Y.fx(e, 'bat_swarm', e.x, e.y - k * 0.6, { loop: 1, life: 32, at: () => { const q = Math.min(1, (m.t - t2) / 30); return [m.sx + (m.x1 - m.sx) * q, m.sy + (m.y1 - m.sy) * q - k * 0.6]; } }); }
        if (m.t === t3) { if (SC.walkable(m.x1, m.y1)) { e.x = m.x1; e.y = m.y1; } e._hid = 0; e.face = Math.sign(tgt().x - e.x) || e.face; if (Rs) playAn(m, 'restore'); U().circ(e, front(e, 0.5), e.y, k * m.c.r, nR); }
        if (m.t === t4) { if (inC(front(e, 0.5), e.y, k * m.c.r)) { const h0 = tgt().hp; hurt(e, m.c); const d = Math.max(0, h0 - tgt().hp); if (d) { e.hp = Math.min(e.hpMax, e.hp + Math.round(d * m.c.heal)); Y.fx(e, 'drain', front(e, 0.5), e.y - k * 0.5); } } }
        return m.t > t4 + 6; } },
    /* 哥布林炸彈、獨眼巨人大石：沿用 210 的拋物線，落地放爆風 */
    bomb: { start(e, c) { if (!Y.KIND.lob.start(e, c)) return false; e.mv.k = 'ys_bomb'; onlyEv(e.mv, v => v.fx !== 'blast'); return true; },
      step(e, m) { const r = Y.KIND.lob.step(e, m); if (m.land && !m.bl) { m.bl = 1; Y.fx(e, 'blast', m.tx, m.ty); SC.shake = Math.max(SC.shake || 0, 5); } return r; } },
    boulder: { start(e, c) { if (!Y.KIND.lob.start(e, c)) return false; e.mv.k = 'ys_boulder'; return true; },
      step(e, m) { return Y.KIND.lob.step(e, m); } },
    /* 巨魔：每秒回 5% 血、4 秒；被火屬性打中就中斷 */
    regen: { start(e, c) { if (e.hp > e.hpMax * c.low) return false; return startMv(e, c, 'regen', 'skill'); },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, e.x, e.y); if (!m.h && m.t >= m.W) { m.h = 1; e._rgT = G.t + m.c.dur; e._rgA = Math.round(e.hpMax * m.c.hp); } return m.t > m.end; } },
    /* 石像鬼：石化 2 秒（無敵）→ 碎石反擊 */
    stone2: { start(e, c) { if (!Y.KIND.stone.start(e, c)) return false; e.mv.k = 'ys_stone2'; return true; },
      step(e, m) { if (!m.cr) { const r = Y.KIND.stone.step(e, m); if (m.st0 && m.c.dr >= 1) e._ivT = G.t + 2; if (!r) return false; m.cr = m.t; e._ivT = 0; U().circ(e, e.x, e.y, k0(e) * m.c.r, 8); return false; }
        if (m.t === m.cr + 8) { Y.fx(e, 'stone_crack', e.x, e.y - k0(e) * 0.5); SC.shake = Math.max(SC.shake || 0, 4); if (inC(e.x, e.y, k0(e) * m.c.r)) hurt(e, m.c); }
        return m.t > m.cr + 20; } },
    /* 獅鷲：高空俯衝，命中就抓起來甩到後方 */
    swoop: { start(e, c) { if (!Y.KIND.leap.start(e, c)) return false; e.mv.k = 'ys_swoop'; return true; },
      step(e, m) { const r = Y.KIND.leap.step(e, m); if (m.hit && !m.sw) { m.sw = 1; const k = k0(e); if (tgt() === H && H.hp > 0 && inC(e.x, e.y, k * m.c.r)) { stunH(m.c.lift); m.lf = m.t; m.lx = H.x; m.tx2 = e.x - e.face * k * m.c.throw; } }
        if (m.lf) { const q = Math.min(1, (m.t - m.lf) / 24), x = m.lx + (m.tx2 - m.lx) * q; if (SC.walkable(x, H.y)) H.x = x; if (q >= 1) m.lf = 0; return false; } return r; } },
    /* 鷹身女妖：尖叫羽刃，扇形三支 */
    fan: { start(e, c) { return startMv(e, c, 'fan', 'skill'); },
      step(e, m) { const T = ticks(e, m), tg = tgt(); for (const v of T.ev) { const u = unitOf(e), r = u && u.fx[v.fx]; if (r && r.sp === 'projectile') for (const a of [-14, 0, 14]) shoot(e, Object.assign({}, v, { ang: (v.ang || 0) + a }), tg.x, tg.y, m.c.m); else evFx(e, v, tg.x, tg.y); } return m.t > m.end; } },
    /* 蛇髮女妖：石化凝視；背對她就躲得掉 */
    medusa: { start(e, c) { if (!startMv(e, c, 'medusa', 'skill')) return false; const m = e.mv; m.x1 = front(e, c.L); U().lane(e, e.x, e.y, m.x1, e.y, k0(e) * c.w, m.W); return true; },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty);
        if (T.hit && U().inLane(e.x, e.y, m.x1, e.y, k0(e) * m.c.w)) { const T2 = tgt(), back = T2 === H && H.face === Math.sign(H.x - e.x); if (!back) { hurt(e, m.c); stunH(m.c.stn); Y.giveSt('pet', m.c.stn, e); } } return m.t > m.end; } } };
  for (const k in KIND) Y.KIND[k] = KIND[k];
  (function reg() { const F = G.FOEAI; if (!F || !F.MV) return setTimeout(reg, 50); for (const k in KIND) { const st = KIND[k].step; F.MV['ys_' + k] = { step(e, m) { const r = st(e, m); if (r) { nextAct(e, m); e._hid = 0; } return r; } }; } })();
  /* 拋物線物體（炸彈、大石）畫在角色層之上 */
  (function hkD() { if (!G.drawLoot) return setTimeout(hkD, 50); const d0 = G.drawLoot; G.drawLoot = function () { const r = d0.apply(this, arguments); for (const e of G.E) if (e.mv && (e.mv.k === 'ys_bomb' || e.mv.k === 'ys_boulder')) try { Y.KIND.lob.draw(e, e.mv); } catch (x) {} return r; }; })();
  /* ---------- 被動 ---------- */
  const des = e => { const Yk = G.YK, i = Yk && Yk.isNew(e.type) && Yk.of(e.type); return i ? i.d.code : ''; };
  (function hkO() { if (!G.oniStep) return setTimeout(hkO, 50); const os0 = G.oniStep; G.oniStep = function (e) {
      if (!e || e.bb || e.boss) return os0.apply(this, arguments);
      if (e._p5 === undefined) { e._p5 = des(e); const u = unitOf(e);
        if (e._p5 === 'Y090' && u && u.act.emerge && !e._ns) { const n = Math.ceil(A.dur(u.act.emerge) / TK); e._an = { n: 'emerge', t0: G.t, u: G.t + n }; G.ANLOCK(e, n); e._ivT = G.t + n; } }
      if (e._spT && G.t >= e._spT && e.st !== 'dead') splitNow(e);
      const r = os0.apply(this, arguments); if (e.st === 'dead') return r;
      /* 狼人長嚎：攻速 ×1.5（隔格多跑一次普攻／走路，不碰招式） */
      if (e._hs > G.t && !e.mv && G.t % 2 === 0 && (e.st === 'atk' || e.st === 'walk')) os0.apply(this, arguments);
      /* 巨魔回血 */
      if (e._rgT > G.t && G.t % 60 === 0 && e.hp < e.hpMax) { e.hp = Math.min(e.hpMax, e.hp + e._rgA); G.NUMS.push({ x: e.x, y: e.y - k0(e) * (e.ratio || 1) - 6, v: '+' + e._rgA, heal: true, t: 0 }); if (G.t % 120 === 0) Y.fx(e, 'regrowth', e.x, e.y - k0(e) * 0.5); }
      return r; }; })();
  (function hkDm() { if (!G.damageOni) return setTimeout(hkDm, 50); const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) {
      if (!e || e.st === 'dead' || e.bb || e.boss) return d0.apply(this, arguments);
      if (e._p5 === undefined) e._p5 = des(e);
      if (e._rgT > G.t && fireHit()) { e._rgT = 0; G.UI.toast && G.UI.toast('火燒斷了巨魔的回血'); }
      if (e._p5 !== 'Y091' || e._ns) return d0.apply(this, arguments);
      /* 史萊姆：第一次被打倒 → 播分裂，換成 2 隻小的 */
      e.hp += 1e9; let r; try { r = d0.apply(this, arguments); } finally { e.hp -= 1e9; }
      if (e.hp > 0) return r;
      const u = unitOf(e), Sp = u && u.act.split, n = Sp ? Math.ceil(A.dur(Sp) / TK) : 20; e._ns = 1; e.hp = 1; e.mv = null; e.st = 'walk'; e._ivT = G.t + n + 2; e.stun = n + 2; e._an = { n: 'split', t0: G.t, u: G.t + n + 2 }; e.noLoot = 1;
      e._spT = G.t + n; return r; }; })();
  function splitNow(e) { e._spT = 0; const k = k0(e), fam = { n: 0 }; Y.fx(e, 'gel', e.x, e.y);
        for (const dx of [-0.45, 0.45]) { const x = e.x + dx * k * (e.ratio || 1), y = e.y; const o = G.spawnOni(SC.walkable(x, y) ? x : e.x, y, 0, e.lv, e.type); if (!o) continue;
          o._ns = 1; o._p5 = 'Y091'; o.ratio = o.r0 = (e.r0 || e.ratio) * 0.55; o.hp = o.hpMax = Math.max(1, Math.round(e.hpMax * 0.35)); o.atk = Math.round(e.atk * 0.6); o._seenT = G.t; o.delay = 0; o.train = e.train;
          /* r3.765.0：小史萊姆繼承母體歸屬（任務、事件、守點）；兩隻都死才算擊殺 1 隻 */ o._root = e._root || e; if (e.ev) o.ev = 1; if (e._evc) o._evc = e._evc; if (e.mud) o.mud = 1; if (e.qid) { o.qid = e.qid; o._fam = fam; fam.n++; } }
    e._gone = 1; e.hp = 0; e.st = 'dead'; e.t = 999; }
  (function hkDr() { if (!G.drawOni) return setTimeout(hkDr, 50); const dw = G.drawOni; G.drawOni = function (e) { if (e && e._gone) return; return dw.apply(this, arguments); }; })();
})();
} catch (e) { console.error('210_yskill3 原212段', e); }
