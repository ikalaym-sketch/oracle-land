/* ==========================================================================
 * 檔案    : js/212_yskill5.js
 * 版本    : r3.511.0  (2026-12-06)　跳章依劇情順序重建（頭目／開章旗標清理、心事不完成、外傳旗標宣告）；外傳怪現身改時間鎖；外傳圖不出赤鬼；競技場連戰；主線追蹤依章節先後
 * 舊版    : r3.325.0  (2026-12-02)　妖怪第 5 批（Y081～Y100 西方妖怪）技能、被動、主角新狀態
 * 說明    : 1. 西方妖怪先不放一般地圖，只在訓練場「挑戰不明妖氣」出現（58_forge）。
 *           2. 主角新狀態（併入 210 的 G.YSK.status）：石：被雞蛇看到逐漸石化，移動變慢 4 成／冷：報喪女妖哀嚎，移動變慢 3 成。
 *              蛇髮女妖的石化凝視：背對她就沒事；正面被看到直接定住 1.5 秒。
 *           3. 新招式種類：haste 狼人長嚎（自己和附近狼人攻速 ×1.5，5 秒）、bats 吸血鬼化蝠繞到背後吸血、
 *              bomb 哥布林丟炸彈（拋物線＋爆風）、boulder 獨眼巨人丟大石、regen 巨魔回血（被火屬性打斷）、
 *              stone2 石像鬼石化（無敵 2 秒）後碎石反擊、swoop 獅鷲俯衝抓起、fan 鷹身女妖羽刃三連、medusa 蛇髮女妖凝視。
 *              沿用舊招式：蜥蜴人掃腳（nova＋倒地）、小惡魔火球（proj）、魔像跺地（nova）、樹人樹根（ground＋定身）、
 *              曼德拉草尖叫（nova＋暈）、史萊姆撲壓（leap）、地獄犬噴火（cone）、雞蛇凝視（gaze）、米諾陶／無頭騎士衝撞（charge）、報喪女妖哀嚎（cry）。
 *           4. 被動：曼德拉草出場先從土裡拔出；史萊姆第一次被打倒時分裂成 2 隻小的（小的不會再分裂）。
 * 依賴    : 205_yskill（YSK.I、KIND、SK）、210_yskill3（status、STN、giveSt、KIND.lob/cone/gaze/cry）、139_foeai、129_magatama（火屬性判定）
 * ========================================================================== */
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
  function splitNow(e) { e._spT = 0; const k = k0(e); Y.fx(e, 'gel', e.x, e.y);
        for (const dx of [-0.45, 0.45]) { const x = e.x + dx * k * (e.ratio || 1), y = e.y; const o = G.spawnOni(SC.walkable(x, y) ? x : e.x, y, 0, e.lv, e.type); if (!o) continue;
          o._ns = 1; o._p5 = 'Y091'; o.ratio = o.r0 = (e.r0 || e.ratio) * 0.55; o.hp = o.hpMax = Math.max(1, Math.round(e.hpMax * 0.35)); o.atk = Math.round(e.atk * 0.6); o._seenT = G.t; o.delay = 0; o.train = e.train; }
    e._gone = 1; e.hp = 0; e.st = 'dead'; e.t = 999; }
  (function hkDr() { if (!G.drawOni) return setTimeout(hkDr, 50); const dw = G.drawOni; G.drawOni = function (e) { if (e && e._gone) return; return dw.apply(this, arguments); }; })();
})();
