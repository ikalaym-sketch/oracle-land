/* ==========================================================================
 * 檔案    : js/236_ts_mobs.js
 * 版本    : r3.869.0  (2026-12-30)　打烊的店收掉名牌；屋前燈光不再忽然變暗；一個人一道影子、光從背景照過來；說話與大招換焦點；霧有前後
 * 舊版    : r3.600.0  (2026-12-09)　希臘/吸血鬼/對馬怪：攻擊範圍、警示隨體型放大
 * 舊版    : r3.599.0  (2026-12-09)　大型怪特效倍率改依畫面實際身高（獨眼巨人 1.6→2.5、塔羅斯 4.0 等），超大型個別設上限；希臘、吸血鬼、對馬怪物特效一併放大
 * 舊版    : r3.573.0  (2026-12-09)　招式特效與投射物先用 Gemini 圖（205 ELFX.ext／prjAt），沒接到才播舊圖；弓箭維持舊圖
 * 舊版    : r3.511.0  (2026-12-06)　跳章依劇情順序重建（頭目／開章旗標清理、心事不完成、外傳旗標宣告）；外傳怪現身改時間鎖；外傳圖不出赤鬼；競技場連戰；主線追蹤依章節先後
 * 舊版    : r3.383.0  (2026-12-04)　新增：對馬・壹岐篇 N30 元軍怨靈兵（長槍／弓／震天雷）專屬招式、爬出沙地登場
 * 說明    : 一、登場：怨靈兵出現時先播「爬出沙地」（約 1.2 秒，這段不動也不出手）。死亡動作已含化成海沫。
 *           二、長槍兵・盾槍陣：附近最多 3 名長槍兵一起舉盾推進（進場 → 持盾推進循環 → 收勢），推進路線先亮預警，被撞到會擊退。
 *           三、弓兵・三人齊射：附近最多 3 名弓兵同時拋射，每支箭的落點先亮預警圈，箭落地才判定。普攻＝一般遠程單發。
 *           四、震天雷手・投擲陶彈：拋物線丟出旋轉的陶彈，落點先亮預警，落地爆炸。普攻＝近身揮刀。
 *           ・招式都走 139_foeai 的出招流程（e.mv），畫面動作由 03_actors 的 e.mv.an 播；職業本身的第二招關掉，避免跟專屬招式重疊。
 * 依賴    : 139_foeai（G.FOEAI.U／MV、YSK.tryS 入口）、205_yskill（G.YSK）、03_actors（drawOni 的 mv.an／_an）、12_anim
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC, A = G.ANIM, TK = 1000 / 60, HH = () => G.HERO_H, S = y => SC.depth(y), ctx = G.ctx, rnd = (a, b) => a + Math.random() * (b - a);
  const IS = t => /^ts_yuan_/.test(t || ''), U = () => G.FOEAI && G.FOEAI.U, unit = e => G.enemyUnit && G.enemyUnit(e.type);
  const FXL = [], PRJ = [];
  const CK = () => (G.CURFOE && G.FOERK ? G.FOERK(G.CURFOE) : 1);   /* r3.600.0：判定、預警、出招距離跟特效一起依體型放大（目前在跑的那隻） */
  const kOf = y => HH() * S(y) * CK();
  const scOf = (u, y) => HH() * S(y) / (u.vm || 196);   /* 特效與角色同一套像素比例 */
  function fx(u, name, x, y, o) { const r = u && u.fx && u.fx[name]; if (!r) return null; o = o || {}; { const ce = G.CURFOE, rk = ce && G.FOERK ? G.FOERK(ce) : 1; if (rk > 1 && !o._rk) o = Object.assign({}, o, { k: (o.k || 1) * rk, sc: rk, _rk: 1 }); }   /* r3.599.0：特效依體型放大 */ { const EL = G.YSK && G.YSK.ELFX; if (EL && EL.ext && EL.ext(name, x, y, o)) return null; }   /* r3.573.0：先用 Gemini 特效（205 ELFX.ext），沒接到才播舊圖 */ const it = { u, r, x, y, t: 0, life: o.life || Math.ceil(A.dur(r) / TK), loop: o.loop, flip: !!o.flip, k: o.k || 1, a: o.a || 1 }; FXL.push(it); return it; }
  const rel = (e, rec) => { const r = rec && rec.rel, s = e._sc || scOf(unit(e) || {}, e.y); return r ? [e.x + e.face * r[0] * s, r[1] * s] : [e.x + e.face * kOf(e.y) * 0.3, kOf(e.y) * 0.6]; };
  /* 動作時間：直接指定這一格要播到第幾毫秒 */
  const setMs = (m, ms) => { m.ak = 1; m.ta = m.t - ms / TK; };
  const busy = o => o.mv || o.st !== 'walk' || o.delay > 0 || o.stun > 0 || o.hp <= 0;
  const mates = (e, n, r) => G.E.filter(o => o !== e && o.type === e.type && !busy(o) && Math.hypot(o.x - e.x, o.y - e.y) < r).sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y)).slice(0, n);

  /* ============ 招式 ============ */
  const MV = {
    /* 長槍：盾槍陣（進場 0～300ms、推進循環 300～700ms、收勢 700～1000ms） */
    ts_wall: { step(e, m) { const F = U(), k = kOf(e.y);
        if (m.t <= m.W) { setMs(m, 300 * m.t / m.W); return false; }
        const q = m.t - m.W;
        if (q <= m.n) { setMs(m, 300 + (q * TK) % 400); const u = Math.min(1, q / m.n); F.glide(e, m, m.sx + (m.x1 - m.sx) * u, m.sy + (m.y1 - m.sy) * u, m.L, m.n);
          if (!m.hit && F.inCirc(e.x + e.face * k * 0.45, e.y, k * 0.55)) { m.hit = 1; F.hurt(e, 1.0, 0.6); }
          if (q % 12 === 0) F.dust(e.x - e.face * k * 0.2, e.y); return false; }
        setMs(m, Math.min(1000, 700 + (q - m.n) * TK)); return q - m.n > 300 / TK + 6; } },
    /* 弓：三人齊射（拉弓到第 6 格放箭＝500ms） */
    ts_volley: { step(e, m) { const u = unit(e);
        if (m.t <= m.W) { setMs(m, 500 * m.t / m.W); if (m.t === m.W) { const p = rel(e, u && u.act.skill); PRJ.push({ k: 'arrow', e, u, x0: p[0], y0: e.y, z0: p[1], x1: m.tx, y1: m.ty, t: 0, n: 40, h: kOf(m.ty) * 2.6, r: kOf(m.ty) * 0.55, m: 0.9, warn: m.warn }); } return false; }
        setMs(m, Math.min(1000, 500 + (m.t - m.W) * TK)); return m.t > m.W + 500 / TK + 4; } },
    /* 震天雷：投擲陶彈（第 6 格放手＝500ms） */
    ts_bomb: { step(e, m) { const u = unit(e);
        if (m.t <= m.W) { setMs(m, 500 * m.t / m.W); if (m.t === m.W) { const p = rel(e, u && u.act.skill); PRJ.push({ k: 'bomb', e, u, x0: p[0], y0: e.y, z0: p[1], x1: m.tx, y1: m.ty, t: 0, n: 36, h: kOf(m.ty) * 1.8, r: kOf(m.ty) * 0.8, m: 1.2, warn: m.warn }); } return false; }
        setMs(m, Math.min(1000, 500 + (m.t - m.W) * TK)); return m.t > m.W + 500 / TK + 4; } } };
  (function hkMV() { const FA = G.FOEAI; if (!FA || !FA.MV) return setTimeout(hkMV, 60); Object.assign(FA.MV, MV); })();

  function begin(e, k, Wf, o) { const F = U(); F.begin(e, k, Wf, o); e.mv.an = 'skill'; e.mv.ak = 1; e.mv.ta = 0; }
  /* 出招判斷：d＝與主角距離（身高倍數） */
  function tryTs(e, d) { if (busy(e) || G.H.hp <= 0) return false; const F = U(); if (!F) return false; if (G.t < (e._tsCd || 0)) return false; const T = F.tgt(), k = kOf(e.y);
    if (e.type === 'ts_yuan_spear') { if (d < 1.4 || d > 5) return false; if (G.E.some(o => o.mv && o.mv.k === 'ts_wall' && o.st !== 'dead')) return false;
      const team = [e].concat(mates(e, 2, k * 3.5)), a = Math.atan2(T.y - e.y, T.x - e.x), L = k * Math.min(3.2, d + 0.8), Wf = F.wk(e, 34);
      team.forEach((o, i) => { const sx = o.x, sy = o.y, x1 = sx + Math.cos(a) * L, y1 = sy + Math.sin(a) * L * 0.6, n = Math.max(30, Math.round(L / (2.75 * 0.7 * S(o.y))));
        begin(o, 'ts_wall', Wf, { sx, sy, x1, y1, L, n }); o.face = Math.cos(a) < 0 ? -1 : 1; F.lane(o, sx, sy, x1, y1, k * 0.6, Wf); o._tsCd = G.t + 600 + i * 40; });
      return true; }
    if (e.type === 'ts_yuan_bow') { if (d < 2.2 || d > 7.5) return false;
      const team = [e].concat(mates(e, 2, k * 4)), Wf = F.wk(e, 40), life = Wf + 44;
      team.forEach((o, i) => { const tx = T.x + (i ? rnd(-0.7, 0.7) * k : 0), ty = T.y + (i ? rnd(-14, 14) : 0), p = (SC.snap && SC.snap(tx, ty, 'walk', 60)) || [tx, ty];
        const warn = { x: p[0], y: p[1], t: 0, life, u: unit(o) }; WARN.push(warn); F.circ(null, p[0], p[1], k * 0.55, life);
        begin(o, 'ts_volley', Wf, { tx: p[0], ty: p[1], warn }); o.face = p[0] < o.x ? -1 : 1; o._tsCd = G.t + 540 + i * 30; });
      return true; }
    if (e.type === 'ts_yuan_bomb') { if (d < 2 || d > 6.5) return false; const Wf = F.wk(e, 42), life = Wf + 40, p = (SC.snap && SC.snap(T.x, T.y, 'walk', 60)) || [T.x, T.y];
      const warn = { x: p[0], y: p[1], t: 0, life, u: null }; F.circ(null, p[0], p[1], k * 0.8, life); begin(e, 'ts_bomb', Wf, { tx: p[0], ty: p[1], warn }); e._tsCd = G.t + 480; return true; }
    return false; }
  const WARN = [];
  (function hkY() { const Y = G.YSK; if (!Y || !Y.tryS) return setTimeout(hkY, 60); const t0 = Y.tryS.bind(Y);
    Y.tryS = function (e, d) { if (e && IS(e.type)) { if (!e._tsI) { e._tsI = 1; e._m2 = 1e12; e._m3 = 1e12; e._tsCd = G.t + 120 + Math.random() * 180; } return tryTs(e, d); } return t0(e, d); }; })();

  /* ============ 登場：爬出沙地 ============ */
  (function hkO() { if (!G.oniStep) return setTimeout(hkO, 60); const os0 = G.oniStep;
    G.oniStep = function (e) { if (e && IS(e.type) && !e._tsR && !(e.delay > 0) && e.st !== 'dead') { e._tsR = 1; const u = unit(e), r = u && u.act.rise;
        if (r && e.noRise !== true) { const n = Math.ceil(A.dur(r) / TK); e._an = { n: 'rise', t0: G.t, u: G.t + n }; G.ANLOCK(e, n); if (G.FX) G.FX.push({ k: 'dust', x: e.x, y: e.y, t: 0, life: 24 }); } }
      return os0.apply(this, arguments); }; })();

  /* ============ 投射物：拋物線（箭、陶彈） ============ */
  function prjStep() { const c0 = G.CURFOE; try { for (let i = PRJ.length - 1; i >= 0; i--) { const p = PRJ[i]; G.CURFOE = p.e || null; p.t++; const q = Math.min(1, p.t / p.n);
      if (q < 1) continue; PRJ.splice(i, 1); if (p.warn) p.warn.t = p.warn.life;
      const H = G.H, inR = (T) => Math.hypot(T.x - p.x1, (T.y - p.y1) / 0.42) < p.r;
      if (H.hp > 0 && inR(H)) { const hp0 = H.hp; G.hurtHero(p.e.atk * p.m, p.x1); if (p.k === 'bomb' && H.hp < hp0 && G.knockHero) G.knockHero(p.x1, p.y1, 0.5); }
      const P = G.PARTY && G.PARTY.list; if (P) for (const t of P) if (t.hp > 0 && t.st !== 'down' && inR(t)) G.PARTY.hurt(t, p.e.atk * p.m * 0.8, p.x1, p.e);
      if (p.k === 'bomb') { fx(p.u, 'fx_bomb_burst', p.x1, p.y1, { k: 2 }); SC.shake = Math.max(SC.shake || 0, 6); if (G.AU) G.AU.sfx && G.AU.sfx('boom'); }
      else if (G.FX) G.FX.push({ k: 'dust', x: p.x1, y: p.y1, t: 0, life: 14 }); } } finally { G.CURFOE = c0; }
    for (let i = WARN.length - 1; i >= 0; i--) if (++WARN[i].t >= WARN[i].life) WARN.splice(i, 1);
    for (let i = FXL.length - 1; i >= 0; i--) if (++FXL[i].t >= FXL[i].life) FXL.splice(i, 1); }
  function pos(p) { const q = Math.min(1, p.t / p.n), x = p.x0 + (p.x1 - p.x0) * q, y = p.y0 + (p.y1 - p.y0) * q, z = p.z0 * (1 - q) + 4 * p.h * q * (1 - q); return [x, y, z]; }
  function draw() {
    for (const w of WARN) { if (!w.u || !w.u.fx || !w.u.fx.fx_volley_warning) continue; const r = w.u.fx.fx_volley_warning, fr = A.frameAt({ f: r.f, loop: true }, w.t * TK), a = Math.min(1, w.t / 8, (w.life - w.t) / 4);
      A.draw(w.u, fr, w.x, w.y, scOf(w.u, w.y) * 1.1, false, a * 0.9); }
    for (const p of PRJ) { const [x, y, z] = pos(p), sc = scOf(p.u, y);
      /* 影子 */ if (G.shE) G.shE(ctx, x, y, 6 * S(y), 2.4 * S(y), null, .22);
      if (p.k === 'arrow') { const r = p.u.fx && p.u.fx.arrow; if (!r) continue; const p2 = pos({ x0: p.x0, y0: p.y0, z0: p.z0, x1: p.x1, y1: p.y1, h: p.h, n: p.n, t: p.t + 1 }), ang = Math.atan2((p2[1] - p2[2]) - (y - z), p2[0] - x);
        ctx.save(); ctx.translate(x, y - z); ctx.rotate(ang); A.draw(p.u, r.f[0], 0, 0, sc * 2, false, 1); ctx.restore(); }
      else { const r = p.u.fx && p.u.fx.fx_ceramic_bomb; if (!r) continue; { const EL = G.YSK && G.YSK.ELFX; if (EL && EL.prjAt && EL.prjAt('fx_ceramic_bomb', p, x, y - z, y, p.x1 - p.x0, 0, p.t, p.n + 10, p.e)) continue; }   /* r3.573.0 */ A.draw(p.u, A.frameAt({ f: r.f, loop: true }, p.t * TK), x, y - z, sc * 2.2, false, 1); } }
    for (const it of FXL) { const fr = it.loop ? A.frameAt({ f: it.r.f, loop: true }, it.t * TK) : A.frameAt(it.r, it.t * TK); A.draw(it.u, fr, it.x, it.y, scOf(it.u, it.y) * it.k, it.flip, it.a * Math.min(1, (it.life - it.t) / 5)); } }
  (function hkH() { if (!G.heroStep) return setTimeout(hkH, 60); const hs0 = G.heroStep; G.heroStep = function () { if (PRJ.length || WARN.length || FXL.length) { try { prjStep(); } catch (x) { PRJ.length = 0; } } return hs0.apply(this, arguments); }; })();
  (function hkD() { if (!G.drawFx) return setTimeout(hkD, 60); const df0 = G.drawFx; G.drawFx = function () { const r = df0.apply(this, arguments); if (PRJ.length || WARN.length || FXL.length) { try { draw(); } catch (x) {} } return r; }; })();
  /* 換圖清空 */
  (function hkE() { if (!G.STORY || !G.STORY.onEnter) return setTimeout(hkE, 60); const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function () { PRJ.length = 0; WARN.length = 0; FXL.length = 0; return en0.apply(this, arguments); }; })();
  G.TSMOB = { IS, PRJ, WARN, FXL, tryTs };
})();
