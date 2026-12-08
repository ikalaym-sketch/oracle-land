/* ==========================================================================
 * 檔案    : js/312_teppo_moves.js
 * 版本    : r3.535.0  (2026-12-08)　新增：鐵炮 12 招重做＋招式 Lv3／Lv5＋說明；移除四特技；招式子彈改普攻同一套（304 gFire／rShot，不斜射）
 * 說明    : ・特技 guardshot／precision／reloadshot／scatterback 從清單與技能槽移除。
 *           ・12 招每格把 run 換成這裡的（標 __tp，117 不再包舊表現）；火花斷進改用 counter 動作、肩架護膛改用 guard 動作。
 *           ・子彈：槍口效果 gFire、彈道／命中 rShot（主角普攻同一套），沒指定角度時對準前方最近的敵人。
 *           ・架勢：穩膛（按住蓄力）、肩架護膛（被打反擊）、槍托反擊（擋下反擊）用 kind guard＋counter。
 * 依賴    : 304_slashfx、306（G.NDFX）、109（G.KT）、55_wpn_v2（mvLv）、117_teppo
 * ========================================================================== */
'use strict';
(function () {
  const DROP = new Set(['special_guardshot', 'special_precision', 'special_reloadshot', 'special_scatterback']);
  const MVD = {
    retreat_shot: '後退一步射擊；招式 Lv3 後退時無敵、Lv5 射兩發',
    point_shot: '精準一發；招式 Lv3 暴擊率 +30%、Lv5 必定暴擊',
    aim_shift: '側移對準敵人所在的橫線後射擊，命中的敵人被標記（受傷 +20%，6 秒）；招式 Lv3 標記 10 秒、Lv5 標記兩隻',
    pressure_shot: '連射三發壓制，命中緩速；招式 Lv3 四發、Lv5 五發',
    focused_shot: '蓄力一發炸裂彈；招式 Lv3 炸裂範圍 +30%、Lv5 擊退',
    close_scatter: '近距離散彈；招式 Lv3 彈數 +2、Lv5 命中擊退',
    ramrod_load: '快速裝填，下一發威力 +50%；招式 Lv3 裝填更快、Lv5 下兩發威力 +50%',
    denial_fire: '擊退彈，阻止敵人靠近；招式 Lv3 擊退加大、Lv5 命中暈眩',
    steady_rifle: '按下後不按其他鍵、不移動就蓄力，放開（按其他鍵或移動）射出貫穿彈；蓄滿 3 秒巨彈貫穿全場並把敵人震飛；招式 Lv3 蓄力時不會被打斷、Lv5 射兩發',
    rifle_retreat: '往後跳開時射擊；招式 Lv3 跳退距離 +50%、Lv5 落地再射一發',
    shoulder_guard: '按下後不按其他鍵、不移動就架著槍；被打時近距離轟擊反擊並擊退；招式 Lv3 架起時減傷 +15%（30 秒）、Lv5 架著時可以移動',
    stock_deflect: '槍托擋住攻擊，擋下後槍托重擊加近距一槍；招式 Lv3 擋下的敵人暈眩、Lv5 擋下回 10 氣力' };
  function boot() { const W = G.WPN, MV2 = G.MV2, KT = G.KT, SF = G.SLASHFX, NF = G.NDFX;
    if (!W || !W.BY || !W.BY.teppo || !W.LIST || !W.slots || !MV2 || !MV2.D || !MV2.D.teppo || !KT || !KT.ST || !SF || !SF.rShot || !SF.gFire || !NF || !NF.fly || !W.unit || !G.BUFF) return setTimeout(boot, 80);
    const H = G.H, SC = G.SC, IN = G.IN, HH = () => G.HERO_H, S = y => SC.depth(y), K = y => HH() * S(y), lv = () => (W.mvLv ? W.mvLv() : 1), TK = 1000 / 60;
    const rnd = (a, b) => a + Math.random() * (b - a);
    const stop = n => { G.hitstop = Math.max(G.hitstop || 0, n); }, shake = n => { SC.shake = Math.max(SC.shake || 0, n); };
    const tag = (txt, col) => G.NUMS.push({ x: H.x, y: H.y - HH() * S(H.y) - 10, v: txt, t: 0, col: col || '#ffe9b8' });
    const unitAct = n => { const u = W.unit(); const r = u && u.act && u.act[n]; if (r && !r._p && W.patchAct) W.patchAct(n, r); return r; };
    const swap = (c, n) => { const m = c.a.mvx; if (!m._r) { m._r = 1; const r = unitAct(n); if (r) { c.a.r = r; c.a.animMs = undefined; } } };
    const S0 = c => { const m = c.a.mvx; if (m._s === undefined) m._s = Math.max(2, Math.min(KT.ST(c), c.a.T - 3)); return m._s; };
    const foes = () => G.E.filter(e => e && e.st !== 'dead' && e.hp > 0 && !(e.delay > 0) && !e.ally);
    const near = (c, n, R) => foes().filter(e => Math.hypot(e.x - H.x, (e.y - H.y) * 1.5) < (R || 9) * c.hh).sort((a, b) => Math.hypot(a.x - H.x, a.y - H.y) - Math.hypot(b.x - H.x, b.y - H.y)).slice(0, n);
    const aim = c => 0;   /* 不斜射：一律朝正前方 */
    const muz = c => { const mz = W.muzzle && W.muzzle(); return mz || [H.x + c.f * 0.9 * c.hh, H.y - 0.62 * c.hh]; };
    let OTH = 0; { const hs0 = G.heroStep; G.heroStep = function () { OTH = !!(IN.atk || IN.skA || IN.skB || IN.ult || IN.c1 || IN.c2 || IN.c3 || IN.m1 || IN.m2); return hs0.apply(this, arguments); }; }
    const moving = () => Math.abs(IN.mx || 0) + Math.abs(IN.my || 0) > 0.2;
    /* 一發：si 0 輕／1 中／2 重；裝填加成；沒指定角度就瞄準 */
    function fire(c, o, si, kind) { o = Object.assign({ m: 1.0, spd: 0.8, range: 9, lv: si === 2 ? 'heavy' : 'mid' }, o); if (o.ang === undefined) o.ang = 0;
      if ((H.tpLd || 0) > 0 && kind !== 'pellet') { H.tpLd--; o.m *= 1.5; }
      const [mx, my] = muz(c); SF.gFire(mx, my, c.f, si || 0); return SF.rShot(c, kind || 'bullet', o, si || 0); }
    const scatter = (c, n, spread, o) => { const a0 = aim(c); for (let i = 0; i < n; i++) fire(c, Object.assign({ m: 0.42, ang: a0 + (i - (n - 1) / 2) * (spread / Math.max(1, n - 1)) + rnd(-0.03, 0.03), spd: 0.55, range: 3.4, kb: 0.8 }, o), 1, 'pellet'); shake(3); };
    const markE = (e, v, T) => { e.db = e.db || {}; e.db.mark = Math.max(e.db.mark || 0, v); e.db.markT = T; KT.tag && KT.tag(e, '標記', '#ff8a7a'); SF.fxSpr && SF.fxSpr('tp_D1', e.x, e.y - 0.6 * K(e.y), { life: 420, s: 0.25, mode: 'lighter', a: 0.9, ink: 0.3 }); };
    const slow = e => { e.db = e.db || {}; e.db.slow = 40; e.slowT = 150; };
    const qi = v => { const d = G.RPG.d(); d.qi = Math.min(100, (d.qi || 0) + v); };
    const blast = (x, y, R) => { const k = K(y); NF.split(x, y, k, R * 0.8); NF.chips(x, y, k, R * 0.7); NF.dust(x, y, k, R); };

    /* ================= 特技移除、說明 ================= */
    const clean = () => { const L = W.LIST.find(x => x.id === 'teppo'), B = W.BY.teppo;
      for (const o of [L, B]) if (o && o.sk && o.sk.some(s => DROP.has(s.id))) o.sk = o.sk.filter(s => !DROP.has(s.id));
      if (B && B.SK) for (const id of DROP) delete B.SK[id];
      const MD = MV2.D.teppo; for (const id in MVD) { if (MD[id] && MD[id].d !== MVD[id]) MD[id].d = MVD[id]; if (B && B.mv) for (const m of B.mv) if (m.id === id && m.d !== MVD[id]) m.d = MVD[id]; } };
    clean(); setInterval(clean, 1000);
    { const s0 = W.slots; W.slots = function () { const sl = s0.apply(this, arguments);
        try { if (sl && W.curId() === 'teppo') for (const k of ['A', 'B']) if (sl[k] && DROP.has(sl[k])) { sl[k] = null; const B = W.BY.teppo, nx = B.sk.find(s => s.t === '技' && W.lv(s.id) >= 1 && s.id !== sl.A && s.id !== sl.B); if (nx) sl[k] = nx.id; if (G.SAVE && G.SAVE.markDirty) G.SAVE.markDirty(); } } catch (e) { console.warn('tpmv', e); }
        return sl; }; }

    /* ================= 招式 ================= */
    const RUN = {
      retreat_shot(c, t) { const s = S0(c), L = lv(); if (t === 1 && L >= 5) c.a.T = Math.max(c.a.T, s + 10);
        if (t <= 10) { c.move(-0.11, 0); if (L >= 3) c.inv(3); if (t % 3 === 0) c.ghost(10); }
        if (t === s) fire(c, { m: 1.1 }, 0); if (L >= 5 && t === s + 7) fire(c, { m: 0.8 }, 0); },
      point_shot(c, t) { const s = S0(c), L = lv(); if (t === s) fire(c, { m: 1.0, spd: 0.9, crit: L >= 5 || (L >= 3 && Math.random() < 0.3) }, 1); },
      aim_shift(c, t) { const s = S0(c), L = lv(), m = c.a.mvx; if (m.dy === undefined) { const e = near(c, 9, 9).find(q => (q.x - H.x) * (H.face || 1) > 0); m.ty = e ? e.y : null; m.dy = e ? Math.sign(e.y - H.y) : (IN.my || 0) < -0.2 ? -1 : (IN.my || 0) > 0.2 ? 1 : (H.y > (SC.y0 + SC.y1) / 2 ? -1 : 1); }
        if (t < s && !(m.ty !== null && Math.abs(H.y - m.ty) < 4)) { const y0 = H.y; c.move(0, m.dy * 0.05); if (m.ty !== null && (H.y - m.ty) * (y0 - m.ty) < 0) H.y = m.ty; }   /* 側移對齊敵人所在的橫線 */
        if (t === s) { const T = L >= 3 ? 600 : 360; let n = 0; fire(c, { m: 0.8, onHit: e => { if (n < (L >= 5 ? 2 : 1)) { n++; markE(e, 20, T); if (L >= 5) { const o = near(c, 3, 9).find(q => q !== e); if (o) markE(o, 20, T); n = 9; } } } }, 1); } },
      pressure_shot(c, t) { const s = S0(c), L = lv(), n = L >= 5 ? 5 : L >= 3 ? 4 : 3; if (t === 1) c.a.T = Math.max(c.a.T, s + (n - 1) * 5 + 8);
        for (let i = 0; i < n; i++) if (t === s + i * 5) { fire(c, { m: 0.6, ang: aim(c) + rnd(-0.04, 0.04), onHit: slow }, 1); c.move(-0.02, 0); } },
      focused_shot(c, t) { const s = S0(c), L = lv(), R = 1.0 * (L >= 3 ? 1.3 : 1); if (t === s - 8) { const [mx, my] = muz(c); SF.RS && SF.RS('tp_A1', mx - c.f * 40 * SF.uAt(H.y), my, { f: c.f, life: 140, s: 0.2, col: '#fff0c8', a: 0.9 }); }
        if (t === s) { let done = 0; const ex = (x, y) => { if (done) return; done = 1; blast(x, y, R); c.hit({ shape: 'circle', x, y, r: R, m: 0.9, lv: 'heavy', kind: 'blunt', kb: L >= 5 ? 2.2 : 0.3 }); shake(4); };
          fire(c, { m: 1.3, spd: 0.85, onHit: e => ex(e.x, e.y), onEnd: q => ex(q.x, q.y) }, 2); stop(3); } },
      close_scatter(c, t) { const s = S0(c), L = lv(); if (t === s) { scatter(c, L >= 3 ? 9 : 7, 1.0, { kb: L >= 5 ? 2.0 : 0.8 }); c.move(-0.15, 0); } },
      ramrod_load(c, t) { const s = S0(c), L = lv(); if (t === 1 && L >= 3) c.a.T = Math.max(8, Math.round(c.a.T * 0.7)); if (t === 2) { c.a.mvx.hit = 1; MV2.onHit(c.a); }
        if (t === Math.min(c.a.T - 2, L >= 3 ? 10 : 16)) { H.tpLd = L >= 5 ? 2 : 1; tag(L >= 5 ? '下兩發 +50%' : '下一發 +50%'); const [mx, my] = muz(c); SF.gFire(mx - c.f * 0.3 * c.hh, my, c.f, 0); } },
      denial_fire(c, t) { swap(c, 'counter'); const s = S0(c), L = lv(); if (t === s) { fire(c, { m: 1.0, kb: L >= 3 ? 3.6 : 2.4, stun: L >= 5 ? 60 : 0, lv: 'mid', onHit: e => NF.dust(e.x, e.y, K(e.y), 0.7) }, 2); stop(3); shake(4); c.move(-0.08, 0); } },
      steady_rifle(c, t) { const L = lv(), m = c.a.mvx, FULL = 180;
        if (!m.mode) { m.mode = 'ch'; m.ch = 0; }
        if (m.mode === 'ch') { if (t > 4 && (OTH || moving()) || m.ch >= FULL) { m.mode = 'go'; m.g0 = t; m.full = m.ch >= FULL; c.a.animMs = undefined; c.a.T = t + 22 + (L >= 5 ? 10 : 0); }
          else { m.ch++; c.a.T = t + 30; const nat = (c.a.r && G.ANIM && G.ANIM.dur) ? G.ANIM.dur(c.a.r) : 800; c.a.animMs = Math.min(nat * 0.45, m.ch * TK); if (L >= 3) G.BUFF.add('armor', 1, 4);
            if (m.ch % 24 === 1) { const [mx, my] = muz(c); SF.RS && SF.RS('tp_A1', mx - c.f * 40 * SF.uAt(H.y), my, { f: c.f, life: 140, s: 0.2, col: '#fff0c8', a: 0.9 }); }
            if (m.ch === FULL - 1) { tag('蓄滿！'); G.KF.light && G.KF.light(H.x, H.y, 1.0, 16, 0.5, 0.5); } return; } }
        const u = t - m.g0; const go = mm => { const ch = Math.min(1, m.ch / FULL); fire(c, { m: mm * (1 + ch) * (m.full ? 1.4 : 1), pierce: m.full ? 99 : 3, range: m.full ? 16 : 10, spd: 1.0, lv: 'heavy', onHit: e => { if (m.full) NF.fly(e, 1.2, 2.8, c.f); } }, 2);
          if (m.full) { const [mx, my] = muz(c); SF.stab('ng_C1', mx, my, c.f, 7 * K(H.y), aim(c) * 0.6, { big: 1.6, life: 420 }); } stop(m.full ? 8 : 4); shake(m.full ? 8 : 4); c.move(-0.1, 0); };
        if (u === 2) go(1.6); if (L >= 5 && u === 12) go(1.0); },
      rifle_retreat(c, t) { const s = S0(c), L = lv(), k = L >= 3 ? 1.5 : 1; if (t === 1 && L >= 5) c.a.T = Math.max(c.a.T, 22);
        if (t <= 12) { c.move(-0.12 * k, 0); c.inv(3); if (t % 3 === 0) c.ghost(10); }
        if (t === Math.min(s, 10)) scatter(c, 5, 0.7, { m: 0.55, kb: 1 }); if (L >= 5 && t === 16) fire(c, { m: 1.0 }, 1); } };
    /* ---------- 肩架護膛：架著 → 被打近距轟擊反擊 ---------- */
    const SG = function (c, t) { const m = c.a.mvx, L = lv(); m.t = t;
      if (!m.mode) { m.mode = 'hold'; const r = unitAct('guard'); if (r) c.a.r = r; if (L >= 3) { G.BUFF.add('dr', 15, 1800); tag('減傷 +15%'); } }
      if (m.mode === 'hold') { const mv = moving(); if (t > 4 && (OTH || (mv && L < 5))) { c.a.T = t; c.a.animMs = undefined; return; }
        c.a.T = t + 12; const nat = (c.a.r && G.ANIM && G.ANIM.dur) ? G.ANIM.dur(c.a.r) : 600; c.a.animMs = Math.min(nat * 0.6, t * TK);
        if (mv && L >= 5) { const sp = K(H.y) * 0.025, nx = H.x + (IN.mx || 0) * sp, ny = H.y + (IN.my || 0) * sp * 0.6; if (SC.walkable(nx, ny)) { H.x = nx; H.y = ny; } if (Math.abs(IN.mx || 0) > 0.2) { H.face = Math.sign(IN.mx); c.a.face0 = H.face; } } return; }
      if (m.mode === 'ctr') { const u = t - m.c0; c.a.animMs = undefined; if (u === 4) { scatter(c, 9, 0.9, { m: 0.6, range: 3, kb: 2.4 }); fire(c, { m: 1.2, kb: 2.0, noAim: 1, ang: 0 }, 2); stop(5); shake(6); c.move(-0.12, 0); } } };
    const SGC = function (c, e) { const m = c.a.mvx; if (m.mode === 'ctr') return; m.mode = 'ctr'; m.c0 = m.t || 1; const r = unitAct('counter'); if (r) c.a.r = r; c.a.T = m.c0 + 24; c.inv(20); if (e) { H.face = Math.sign(e.x - H.x) || H.face; c.a.face0 = H.face; } KT.tag && KT.tag(e, '擋', '#ffe9b8'); };
    /* ---------- 槍托反擊：開頭擋招窗口 → 槍托重擊；擋下時再補近距一槍 ---------- */
    const SD = function (c, t) { const m = c.a.mvx, s = S0(c), L = lv(); m.t = t;
      if (m.ctr) { const u = t - m.c0; if (u === 3) bash(c, L, 1); if (u === 9) { fire(c, { m: 1.2, kb: 1.5, noAim: 1, ang: 0 }, 2); stop(4); } return; }
      if (t <= 6) c.move(0.05, 0); if (t === s) bash(c, L, 0); };
    function bash(c, L, ctr) { const k = c.hh, x = H.x + c.f * 0.8 * k, y = H.y; SF.spawnK && SF.spawnK('normal_2', x, y, c.f, 1);
      const hs = c.hit({ shape: 'sector', r: 1.1, arc: 1.6, m: ctr ? 1.4 : 1.0, lv: 'heavy', kind: 'blunt', kb: 1.6 }); if (hs && hs.length) { NF.chips(x, y, K(y), 0.7); NF.dust(x, y, K(y), 0.7); if (ctr && L >= 3) for (const e of hs) e.stun = Math.max(e.stun || 0, 60); } shake(4); }
    const SDC = function (c, e) { const m = c.a.mvx, L = lv(); if (m.ctr || (m.t || 0) > S0(c)) return; m.ctr = 1; m.c0 = m.t || 1; c.a.T = m.c0 + 22; c.inv(16); if (L >= 5) { qi(10); tag('氣力 +10'); } if (e) { H.face = Math.sign(e.x - H.x) || H.face; c.a.face0 = H.face; } KT.tag && KT.tag(e, '擋', '#ffe9b8'); };
    for (const f of Object.values(RUN).concat([SG, SD])) f.__tp = 1; SGC.__tp = SDC.__tp = 1;
    const apply = () => { const D = MV2.D.teppo; if (!D) return; for (const id in RUN) if (D[id] && D[id].run !== RUN[id]) D[id].run = RUN[id];
      const g = D.shoulder_guard; if (g && g.run !== SG) { g.run = SG; g.counter = SGC; g.kind = 'guard'; g.noHit = 0; }
      const d = D.stock_deflect; if (d && d.run !== SD) { d.run = SD; d.counter = SDC; d.kind = 'guard'; } };
    apply(); { const hs1 = G.heroStep; G.heroStep = function () { if (W.curId() === 'teppo') try { apply(); } catch (e) { } return hs1.apply(this, arguments); }; }
  }
  boot();
})();
