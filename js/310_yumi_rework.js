/* ==========================================================================
 * 神諭之地 重製版 — 310_yumi_rework.js
 * Version : r3.863.0  (2026-12-29)　六武器秘傳／奧義／技的特效與運鏡重做；14 張地圖改成分層（遠近縮放、建築不變形）；神社內殿與收容版同步
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.835.1  (2026-12-24)　弓和鐵砲：子彈與箭變形修正、特效配色統一跟武器與屬性（不再冒藍光）、直線招式出手前對準敵人那一排、爆炸跟屬性變色、折返擊 Lv3 暈眩 1 秒；槍點星舊紫色閃電換新
 * 舊版    : r3.835.0  (2026-12-24)　鐵砲、和弓 24 招重做（走位、躍起、翻滾、爆炸地裂、命中加寬、每把只留一招反擊）；貼身開槍打空修正；沉蓄、一點突改 0.75 秒蓄滿；勾玉屬性攻擊卡頓修正
 * 舊版    : r3.832.0  (2026-12-23)　戰鬥成長改制（裝備點數、會心、修練、武技係數）；白丸護衛改頭目減傷；困難以上舊章節敵人跟上主角等級；傷害數字重新設計；圖鑑補齊外傳與守護之龍；四套舊外觀換 400px
 * 舊版    : r3.714.0  (2026-12-12)　戰鬥第一輪：天羽羽矢標記算成功、連段長蓄快蓄、鐵砲太早／太晚＋落點、野太刀推進接招收住、薙刀車輪圈界閃避
 *           ・移除四個特技（移步回射、展弦封路、標位貫矢、凝神追點）。
 *           ・技：三連矢 → 破壞矢（蓄力一箭，飛過的地面依序炸裂）；追魂矢（蓄力擊退箭 → 後跳 → 多支追魂矢）；
 *                 爆裂矢補 Lv7／Lv10；天弓照舊。
 *           ・12 招重做＋招式 Lv3／Lv5＋說明；共用動作換掉；箭改用普攻同一套弓元件（304 rShot）。
 * 依賴    : 304_slashfx（rShot／rCharge／rFire）、306（G.NDFX）、109（G.KT）、13_weapons
 * ========================================================================== */
'use strict';
(function () {
  const rnd = (a, b) => a + Math.random() * (b - a), TK = 1000 / 60, PI = Math.PI;
  const DROP = new Set(['special_backshot', 'special_fan', 'special_marked', 'special_tracking']);
  const SKT = {
    skill_bakuretsu: ['爆裂矢', '射出一箭，命中時爆炸', '爆炸範圍 +30%', '爆炸後再分裂出小爆炸', '爆炸範圍再 +30%', '爆炸後再炸一次'],
    skill_sanrenya: ['破壞矢', '蓄力射出一支箭，箭飛過的地方地面依序炸裂', '炸裂範圍 +30%', '箭貫穿所有敵人', '炸裂變兩排', '箭的終點大爆炸'],
    skill_tsuikon: ['追魂矢', '蓄力射出一箭擊退敵人，再往後跳開，射出三支追魂矢追蹤敵人', '追魂矢 5 支', '被追魂矢射中的敵人受傷 +20%（6 秒）', '追魂矢 7 支', '追魂矢命中時炸開'] };
  const MVD = {
    moving_shot: '閃到敵人那一排，途中射一箭、站定再射一箭；招式 Lv3 側閃時無敵、Lv5 多射一箭',
    quick_shot: '往前跑，邊跑邊射三箭；招式 Lv3 變四箭、Lv5 最後一箭必定會心',
    covered_step: '往後空翻，在最高點射一箭；招式 Lv3 後翻距離 +50%、Lv5 下一擊必定會心',
    follow_shot: '弧線繞到敵人側後方，射出追蹤箭；招式 Lv3 變兩支、Lv5 命中的敵人受傷 +20%（6 秒）',
    fan_release: '往上一步放三箭，往下一步再放三箭；招式 Lv3 每次五箭、Lv5 命中擊退',
    spread_shot: '貼地滑過敵人身旁，轉身貼身射五箭；招式 Lv3 變七箭、Lv5 命中緩速',
    mark_aim: '踩著敵人躍起，在空中往下釘一箭並標記（受傷 +20%，6 秒）；招式 Lv3 標記兩隻、Lv5 受傷 +30%',
    piercing_shot: '前衝急停，射出貫穿六個敵人的長箭，降低防禦 15%；招式 Lv3 降防 30%、Lv5 判定加寬',
    full_aim: '躍上半空拉滿半秒，巨箭貫穿整排並震飛敵人，第一個命中處爆開；招式 Lv3 蓄力時不會被打斷、Lv5 再射一箭',
    denial_shot: '踏前轉身，用弓身掃開四周，再補一支擊退箭；招式 Lv3 擊退距離加大、Lv5 命中暈眩',
    steady_focus: '側身讓開；這時被打就閃到敵人背後回射必暴的一箭，沒被打也會射出一箭；招式 Lv3 發動時減傷 +15%（30 秒）、Lv5 回射兩箭',
    lower_retreat: '往前撲滾，起身貼地射一箭，敵人緩速；招式 Lv3 撲滾全程無敵、Lv5 射兩箭' };

  function boot() { const W = G.WPN, MV2 = G.MV2, KT = G.KT, SF = G.SLASHFX, NF = G.NDFX;
    if (!W || !W.BY || !W.BY.yumi || !W.LIST || !W.slots || !MV2 || !MV2.D || !MV2.D.yumi || !MV2.U || !MV2.U.yumi || !KT || !KT.ST || !SF || !SF.rShot || !NF || !NF.fly || !W.unit || !G.BUFF) return setTimeout(boot, 80);
    const H = G.H, SC = G.SC, IN = G.IN, HH = () => G.HERO_H, S = y => SC.depth(y), K = y => HH() * S(y), lv = () => (W.mvLv ? W.mvLv() : 1);
    const alive = e => e && e.st !== 'dead' && e.hp > 0, stop = n => { G.hitstop = Math.max(G.hitstop || 0, n); }, shake = n => { SC.shake = Math.max(SC.shake || 0, n); };
    const tag = (txt, col) => G.NUMS.push({ x: H.x, y: H.y - HH() * S(H.y) - 10, v: txt, t: 0, col: col || '#ffe9b8' });
    const unitAct = n => { const u = W.unit(); return u && u.act && u.act[n]; };
    const foes = () => G.E.filter(e => alive(e) && !(e.delay > 0) && !e.ally);
    const nearN = (c, n, R) => foes().filter(e => Math.hypot(e.x - H.x, (e.y - H.y) * 1.5) < (R || 9) * c.hh).sort((a, b) => Math.hypot(a.x - H.x, a.y - H.y) - Math.hypot(b.x - H.x, b.y - H.y)).slice(0, n);
    /* 一箭：si 0 輕／1 中／2 重 */
    G.YMRW = 1;   /* 115 不再替招式疊舊特效 */
    const shot = (c, o, si, dz) => { SF.rFire(c.a); return SF.rShot(c, si === 2 ? 'bigarrow' : 'arrow', Object.assign({ m: 1.0, spd: si === 2 ? 0.6 : 0.45, range: si === 2 ? 11 : 9, lv: si === 2 ? 'heavy' : 'mid' }, o), si || 0, dz); };
    const charge = c => SF.rCharge(c.a);
    const markE = (e, v) => { e.db = e.db || {}; e.db.mark = Math.max(e.db.mark || 0, v); e.db.markT = 360; KT.tag && KT.tag(e, '標記', '#ff8a7a'); };
    /* r3.863.0：爆炸用手繪爆炸圖（有屬性＝該屬性的光爆），白色那團縮小 */
    const boom = (x, y, k, sc) => { const el = SF.curEl(), hot = (el === 'none' || el === 'fire') && G.GRFX; if (hot) G.GRFX.boom(x, y, k, sc * 0.95); else SF.burst(x, y - 0.4 * k, 1.5 * sc); SF.fxSpr('fx_burst', x, y - 0.35 * k, { life: hot ? 200 : 380, s: (hot ? 0.3 : 0.55) * sc, mode: 'lighter', a: hot ? 0.7 : 0.95, ink: hot ? 0 : 0.45 }); G.KF.mine(() => G.KF.light(x, y, 1.4 * sc, 18, 0.8, 0.5)); NF.dust(x, y, k, 0.8 * sc); NF.chips(x, y, k, 0.8 * sc); shake(3); };

    /* ================= 特技移除、說明 ================= */
    const clean = () => { const L = W.LIST.find(x => x.id === 'yumi'), B = W.BY.yumi;
      for (const o of [L, B]) if (o && o.sk && o.sk.some(s => DROP.has(s.id))) o.sk = o.sk.filter(s => !DROP.has(s.id));
      if (B && B.SK) for (const id of DROP) delete B.SK[id];
      for (const o of [L, B]) if (o && o.sk) for (const s of o.sk) { const v = SKT[s.id]; if (!v) continue; if (s.n !== v[0]) s.n = v[0]; if (s.d !== v[1]) { s.d = v[1]; s.d3 = v[2]; s.d5 = v[3]; s.d7 = v[4]; s.d10 = v[5]; } }
      const U = MV2.U.yumi; for (const k in SKT) if (U[k] && U[k].n !== SKT[k][0]) U[k].n = SKT[k][0];
      const MD = MV2.D.yumi; for (const id in MVD) { if (MD[id] && MD[id].d !== MVD[id]) MD[id].d = MVD[id]; if (B && B.mv) for (const m of B.mv) if (m.id === id && m.d !== MVD[id]) m.d = MVD[id]; } };
    clean(); setInterval(clean, 1000);
    { const s0 = W.slots; W.slots = function () { const sl = s0.apply(this, arguments);
        try { if (sl && W.curId() === 'yumi') for (const k of ['A', 'B']) if (sl[k] && DROP.has(sl[k])) { sl[k] = null; const B = W.BY.yumi, nx = B.sk.find(s => s.t === '技' && W.lv(s.id) >= 1 && s.id !== sl.A && s.id !== sl.B); if (nx) sl[k] = nx.id; if (G.SAVE && G.SAVE.markDirty) G.SAVE.markDirty(); } } catch (e) { console.warn('ymrw', e); }
        return sl; }; }

    /* ================= 技 ================= */
    const LVS = c => c.a.mvx.lv || 1;
    const UR = {
      /* 爆裂矢：命中爆炸；Lv3 範圍、Lv5 分裂、Lv7 再大、Lv10 再炸一次 */
      skill_bakuretsu(c, t) { const lv = LVS(c), R = 1.2 * (lv >= 3 ? 1.3 : 1) * (lv >= 7 ? 1.3 : 1);
        if (t === 2) charge(c); if (t !== 12) return;
        const ex = (x, y) => { const k = K(y); boom(x, y, k, R / 1.2); c.hit({ shape: 'circle', x, y, r: R, m: 1.8, lv: 'heavy', kind: 'blunt' });
          if (lv >= 5) for (let i = 0; i < 3; i++) c.later(6 + i * 4, () => { const xx = x + rnd(-1, 1) * k, yy = y + rnd(-0.4, 0.4) * k; boom(xx, yy, k, 0.55); c.hit({ shape: 'circle', x: xx, y: yy, r: R * 0.55, m: 0.5, lv: 'mid', kind: 'blunt' }); });
          if (lv >= 10) c.later(16, () => { stop(5); shake(6); boom(x, y, k, R / 0.8); c.hit({ shape: 'circle', x, y, r: R, m: 1.2, lv: 'heavy', kind: 'blunt' }); }); };
        let done = 0; shot(c, { m: 0.4, onHit: e => { if (!done) { done = 1; ex(e.x, e.y); } }, onEnd: q => { if (!done) { done = 1; ex(q.x, q.y); } } }, 1); },
      /* 破壞矢：蓄力 → 一箭，飛過的地面依序炸裂 */
      skill_sanrenya(c, t) { const lv = LVS(c), m = c.a.mvx, R = 0.8 * (lv >= 3 ? 1.3 : 1);
        if (t === 1) { c.a.T = 50; const r = unitAct('charge'); if (r) c.a.r = r; }
        if (t === 2 || t === 12) charge(c);
        if (t === 22) { const r = unitAct('release'); if (r) c.a.r = r; c.a.animMs = undefined;   /* r3.537：裂地改成野太刀同款——沿箭道一格一格往前裂開（地裂元件＋碎石＋揚塵） */
          shot(c, { m: 1.6, pierce: lv >= 5 ? 99 : 4, spd: 0.55, range: 10 }, 2); stop(6); shake(5); const M = MV2.mx; for (let i = 0; i < 3; i++) c.later(i * 3, () => M.trail(c, H.x + c.f * (0.6 + i * 1.6) * c.hh, H.x + c.f * (3.4 + i * 1.6) * c.hh, H.y, { cy: 0.62, w: 0.42, sq: 0.03, hold: 170 }));   /* 箭後面拖一道長光尾 */
          const k = c.hh, x0 = H.x, y0 = H.y, f = c.f, n = 10, rows = lv >= 7 ? [-0.35, 0.35] : [0], sk = [];
          for (let i = 0; i < n; i++) c.later(2 + i * 2, () => { const x = x0 + f * (0.9 + i * 0.62) * k; for (const dy of rows) { const y = y0 + dy * k; if (!SC.walkable(x, y)) continue; NF.split(x, y, k, (0.75 + i * 0.06) * (lv >= 3 ? 1.3 : 1)); for (const e of c.hit({ shape: 'circle', x, y, r: R, m: 0.45, lv: 'mid', kind: 'blunt', skip: sk })) sk.push(e); } if (i % 2 === 0) shake(3);
              if (i === n - 1 && lv >= 10) { const ex = x, k2 = K(y0); NF.split(ex, y0, k2, 1.5); boom(ex, y0, k2, 1.8); c.hit({ shape: 'circle', x: ex, y: y0, r: 1.8, m: 1.6, lv: 'heavy', kind: 'blunt' }); stop(6); shake(7); } }); } },
      /* 追魂矢：蓄力擊退箭 → 後跳 → 多支追魂矢 */
      skill_tsuikon(c, t) { const lv = LVS(c), m = c.a.mvx, n = lv >= 7 ? 7 : lv >= 3 ? 5 : 3;
        if (t === 1) { c.a.T = 64; const r = unitAct('charge'); if (r) c.a.r = r; }
        if (t === 2) charge(c);
        if (t === 16) { const r = unitAct('release'); if (r) c.a.r = r; shot(c, { m: 1.2, kb: 2.0, lv: 'heavy' }, 1); stop(4); }
        if (t === 26) { const r = unitAct('backstep'); if (r) c.a.r = r; }
        if (t > 26 && t <= 36) { c.move(-0.12, 0); c.inv(4); if (t % 2) c.ghost(8); }
        if (t === 40) { const r = unitAct('release'); if (r) c.a.r = r; charge(c); }
        if (t === 46) { const T = nearN(c, n, 10); for (let i = 0; i < n; i++) { const tg = T.length ? T[i % T.length] : null; c.later(i * 2, () => { const p = shot(c, { m: 0.55, home: tg, turn: 0.16, ang: (i - (n - 1) / 2) * 0.2, spd: 0.4, range: 11, lv: 'mid',
              onHit: e => { if (lv >= 5) markE(e, 20); if (lv >= 10) { boom(e.x, e.y, K(e.y), 0.6); c.hit({ shape: 'circle', x: e.x, y: e.y, r: 0.8, m: 0.4, lv: 'mid', kind: 'blunt' }); } } }, 0); if (p) for (let j = 1; j < 60; j++) c.later(j, () => { if (!p.dead) G.KF.mine(() => { const kk = K(p.y); G.KF.glint(p.x, p.y, (p.z || 0) / kk, 0.24, 14); G.KF.motes(p.x, p.y, (p.z || 0) / kk, 1, { sp: 0.15, life: 20 }); }); }); }); } } } };   /* 每支拖一條光尾 */

    /* ================= 招式（12 招）：每招都帶身法；命中寬度用 hw 指定，箭的外形不變 ================= */
    const MX = MV2.mx, HW = [0.6, 0.6, 0.9], TAU = 6.2832, len = (c, T, cx, kp) => { c.a.T = T; if (c.a.c) c.a.c.cx = [cx, cx]; MX.keep(c, kp === undefined ? cx - 2 : kp); };
    const relOf = n => { const r = unitAct(n), ev = r && r.c && r.c.ev && r.c.ev[0], d = r && r.c && r.c.dur; return ev && d ? Math.max(0.2, Math.min(0.8, ev.at / d)) : 0.45; };
    const muz2 = c => (W.muzzle && W.muzzle()) || [H.x + c.f * 0.42 * c.hh, H.y - (H.hop || 0) - 0.68 * c.hh];
    /* 一箭：si 0 輕／1 中／2 重（巨箭）；空中射出會先壓到胸口高度再平飛 */
    const arrow = (c, o, si) => { si = si || 0; o = Object.assign({ m: 1.0, spd: si === 2 ? 0.62 : 0.48, range: si === 2 ? 11 : 9, lv: si === 2 ? 'heavy' : 'mid', pierce: 2, hw: HW[si] }, o); if (o.w) { o.ang = Math.asin(Math.max(-0.95, Math.min(0.95, o.w / 1.1))); delete o.w; }
      const M = o.at || muz2(c); delete o.at; o.from = [(M[0] - H.x) * c.f / c.hh, (H.y - M[1]) / c.hh]; if ((H.hop || 0) > 6) { o.fall = o.fall || 0.2; o.zf = 0.5; }
      SF.rFire(c.a, M, si); return SF.rShot(c, si === 2 ? 'bigarrow' : 'arrow', o, si); };
    const draw = c => SF.rCharge(c.a, muz2(c));
    const fr = (c, d) => [H.x + c.f * d * c.hh, H.y];
    const trail = (c, t, n, sc) => { if (t % n === 0) NF.dust(H.x - c.f * 0.35 * c.hh, H.y, c.hh, sc || 0.4); };
    const leaves = (z, n) => { try { G.KF.mine(() => G.KF.leaves(H.x, H.y, z || 0.5, n || 7, { sp: 1.6, life: 32, rx: 0.7 })); } catch (x) { } };
    const gust = (c, s) => SF.fxSpr('fx_gust', H.x - c.f * 0.5 * c.hh, H.y - (H.hop || 0) - 0.5 * c.hh, { f: c.f, life: 240, s: (s || 0.55) * 1.5, sx0: 0.5, sx1: 1.4, mode: 'lighter', a: 0.8, ink: 0.3 });
    const ring = (x, y, s) => SF.fxSpr('ym_E1', x, y, { life: 420, s: s || 0.8, sx0: 0.4, sx1: 1.25, sy: 0.75, mode: 'lighter', a: 0.8, ink: 0.4 });
    const spk = () => { const el = SF.curEl(); return el === 'none' || el === 'fire' ? undefined : SF.ramp(0.36); };   /* 蓄力火星的顏色：有屬性就跟屬性 */
    const slowE = e => { e.db = e.db || {}; e.db.slow = 40; e.slowT = 150; };

    const RUN = {
      /* 側閃雙矢：閃到敵人那一排，途中一箭、站定再一箭 */
      moving_shot(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, A = 12; if (t === 1) { len(c, L >= 5 ? 38 : 32, L >= 5 ? 28 : 22); const e = MX.tgt(c, 9, 1.7, 0); let d = e ? e.y - H.y : (IN.my || 0) * 0.8 * k; m.y0 = H.y; if (Math.abs(d) < 0.3 * k) { const up = Math.abs(MX.okY(H.y, -0.55 * k) - H.y), dn = Math.abs(MX.okY(H.y, 0.55 * k) - H.y); d = ((IN.my || 0) < -0.2 || up > dn ? -1 : 1) * 0.55 * k; } m.y1 = MX.okY(H.y, Math.max(-1.6 * k, Math.min(1.6 * k, d))); m.s = Math.sign(m.y1 - H.y) || 1; leaves(0.3, 6); NF.dust(H.x, H.y, k, 0.7); }
        if (t <= A) { const ny = m.y0 + (m.y1 - m.y0) * MX.eo(t / A); if (SC.walkable(H.x, ny)) H.y = ny; c.hop(Math.sin(t / A * PI) * 0.2); c.body(0.16 * m.s * Math.sin(t / A * PI)); if (L >= 3) c.inv(3); if (t === 3 || t === 7) c.ghost(12); } else c.body(t >= 16 && t < 22 ? -0.07 * (1 - (t - 16) / 6) : 0); if (t === A + 1) { c.hop(0); NF.dust(H.x, H.y, k, 0.55); }
        MX.seg(c, t, [[1, 9, 'dash_attack', 0.15, 0.5], [9, 16, 'dash_attack', 0.5, 0.42], [16, 99, 'dash_attack', 0.5, 1]]); if (t === 5 || t === 12) draw(c);
        if (t === 9) arrow(c, { m: 0.6 }, 0); if (t === 16) arrow(c, { m: 0.8 }, 1); if (L >= 5 && t === 22) arrow(c, { m: 0.6 }, 1); },
      /* 疾走連矢：往前跑，邊跑邊射 */
      quick_shot(c, t) { const L = lv(), k = c.hh, n = L >= 3 ? 4 : 3, s = 6, g = 7, E = s + (n - 1) * g; if (t === 1) { len(c, E + 13, E + 6); NF.dust(H.x, H.y, k, 0.8); }
        if (t <= E) { MX.adv(c, 0.085, 1.0); c.hop(Math.abs(Math.sin(t / g * PI)) * 0.07); c.body(0.1); if (t % 4 === 0) NF.dust(H.x - c.f * 0.3 * k, H.y, k, 0.4); if (t % 9 === 2) gust(c, 0.5); } else { c.hop(0); c.body(0); }
        const q = ((t - s + g * 4) % g) / g; MX.seg(c, t, [[1, s, 'dash_attack', 0.1, 0.42], [s, E + 1, 'dash_attack', 0.5 - 0.12 * q, 0.5 - 0.12 * q], [E + 1, 99, 'dash_attack', 0.52, 1]]);
        for (let i = 0; i < n; i++) if (t === s + i * g) arrow(c, { m: 0.55, w: (i % 2 ? 0.12 : -0.12), crit: L >= 5 && i === n - 1 }, i === n - 1 ? 1 : 0); },
      /* 後翻射：往後空翻，最高點放箭 */
      covered_step(c, t) { const L = lv(), k = c.hh, A = 21, D = 1.55 * (L >= 3 ? 1.5 : 1); if (t === 1) { len(c, 38, 26); leaves(0.4, 8); NF.dust(H.x, H.y, k, 1.0); }
        MX.go(c, t, 1, A - 2, -D); if (t < A) { c.hop(Math.sin(t / A * PI) * 1.0); c.inv(3); } if (t <= 11) c.body(-TAU * MX.eo(t / 11), 1, 0.95); else c.body(t < 13 ? 0.1 : t < A ? -0.12 : 0, 1, t >= A && t < A + 5 ? 0.9 : 1);
        MX.seg(c, t, [[1, 10, 'backstep', 0.35, 0.5], [10, 13, 'jump_start', 0.8, 1], [13, A, 'jump_start', 1, 1], [A, 99, 'land', 0.15, 1]]); if (t === 9) draw(c);
        if (t === 13) { arrow(c, { m: 1.2, fall: 0.24 }, 1); stop(3); gust(c, 0.6); if (L >= 5) { G.BUFF.add('nextCrit', 100, 300); tag('下一擊必暴'); } } if (t === A) { c.hop(0); NF.dust(H.x, H.y, k, 1.0); shake(2); } },
      /* 繞背追矢：弧線繞到敵人側後方，放出追蹤箭 */
      follow_shot(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, A = 15; if (t === 1) { len(c, 36, 25); const e = m.e = MX.tgt(c, 3.2, 1.3, 0.2); m.x0 = H.x; m.y0 = H.y; m.f0 = c.f; if (e) { m.R = 1.15 * k + G.bodyX(e); m.d = SC.walkable(e.x, e.y + 0.7 * k) && !(IN.my < -0.2 && SC.walkable(e.x, e.y - 0.7 * k)) ? 1 : -1; } else m.d = SC.walkable(H.x, H.y + 0.6 * k) ? 1 : -1; leaves(0.4, 6); NF.dust(H.x, H.y, k, 0.7); }
        if (t <= A) { const q = MX.eo(t / A); if (m.e) { const e = m.e, w = Math.min(1, t / 6), th = q * 2.25, px = e.x - m.f0 * m.R * Math.cos(th), py = e.y + m.d * m.R * 0.62 * Math.sin(th); MX.put(m.x0 + (px - m.x0) * w, m.y0 + (py - m.y0) * w); } else MX.put(m.x0 + m.f0 * 1.5 * k * q, m.y0 + m.d * Math.sin(q * PI) * 0.6 * k);
          c.body(0.14, 1, 0.94); if (t % 3 === 0) c.ghost(12); trail(c, t, 4, 0.45); if (t % 5 === 1) gust(c, 0.45); c.inv(2); } else c.body(t >= 18 && t < 25 ? -0.08 * (1 - (t - 18) / 7) : 0);
        if (t === A + 1 && m.e) c.turn(Math.sign(m.e.x - H.x) || -m.f0); const r = m.r0 || (m.r0 = relOf('normal_2')); MX.seg(c, t, [[1, A + 1, 'slide', 0.35, 0.6], [A + 1, 18, 'normal_2', r * 0.6, r], [18, 99, 'normal_2', r, 1]]); if (t === 13) draw(c);
        if (t === 18) { const T = nearN(c, 3, 9), n = L >= 3 ? 2 : 1; for (let i = 0; i < n; i++) arrow(c, { m: 1.0, home: (i === 0 && m.e && alive(m.e) ? m.e : T.filter(q => q !== m.e)[0]) || m.e || T[0] || null, turn: 0.16, ang: i ? -0.2 : 0.12, onHit: e => { if (L >= 5) markE(e, 20); } }, 1); stop(2); } },
      /* 換步扇矢：往上一步放三箭、往下一步再放三箭，蓋住整片 */
      fan_release(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, n = L >= 3 ? 5 : 3, gap = L >= 3 ? 0.24 : 0.36; if (t === 1) { len(c, 38, 26); m.y0 = H.y; m.up = MX.okY(H.y, -0.5 * k); m.dn = MX.okY(H.y, 0.5 * k); NF.dust(H.x, H.y, k, 0.6); leaves(0.3, 4); }
        if (t <= 6) { MX.lane(c, t, 1, 6, m.up); c.hop(Math.sin(t / 7 * PI) * 0.16); c.body(-0.1); } if (t >= 9 && t <= 16) { MX.lane(c, t, 9, 16, m.dn); c.hop(Math.sin((t - 8) / 9 * PI) * 0.2); c.body(0.12); if (t === 12) c.ghost(12); } if (t === 7 || t === 17) { c.hop(0); c.body(-0.05); NF.dust(H.x, H.y, k, 0.6); } if (t >= 21 && t <= 28) { MX.lane(c, t, 21, 28, m.y0); c.body(0); }
        const r = m.r0 || (m.r0 = relOf('sweep')); MX.seg(c, t, [[1, 8, 'sweep', r * 0.5, r], [8, 12, 'sweep', r, r + 0.12], [12, 18, 'sweep', r * 0.55, r], [18, 99, 'sweep', r, 1]]); if (t === 3 || t === 13) draw(c);
        if (t === 7 || t === 17) { for (let i = 0; i < n; i++) arrow(c, { m: L >= 3 ? 0.27 : 0.4, w: (i - (n - 1) / 2) * gap, hw: 0.36, kb: L >= 5 ? 1.6 : 0 }, 0); stop(2); } },
      /* 滑地散矢：貼地滑過敵人身旁，轉身貼身放箭 */
      spread_shot(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, A = 13, n = L >= 3 ? 7 : 5; if (t === 1) { len(c, 36, 25); const e = m.e = MX.tgt(c, 2.9, 0.9, 0); m.D = e ? (e.x - H.x) * c.f / k + 0.8 + G.bodyX(e) / k : 1.8; m.x0 = H.x; m.ya = H.y; m.yb = e ? e.y + (SC.walkable(e.x, e.y + 0.22 * k) ? 0.22 : 0) * k : H.y; NF.dust(H.x, H.y, k, 0.9); }
        if (t <= A) { const q = MX.eo(t / A); MX.put(m.x0 + c.f * m.D * k * q, m.ya + (m.yb - m.ya) * q); c.body(-0.3, 1.04, 0.8); trail(c, t, 2, 0.55); if (t % 4 === 1) NF.chips(H.x, H.y, k, 0.3); c.inv(3); if (t === 5 || t === 9) c.ghost(10); }
        else c.body(t < 17 ? 0.05 : t < 24 ? -0.12 * (1 - (t - 17) / 7) : 0, 1, t < 17 ? 0.92 : 1);
        if (t === 6) for (const e of c.hit({ shape: 'line', x: m.x0, y: m.ya, len: m.D, w: 0.5, m: 0.3, lv: 'light', kind: 'blunt', kb: 0 }) || []) NF.dust(e.x, e.y, K(e.y), 0.5);
        if (t === A + 1 && m.e) c.turn(Math.sign(m.e.x - H.x) || -c.f); const r = m.r0 || (m.r0 = relOf('multi')); MX.seg(c, t, [[1, A + 1, 'slide', 0.45, 0.62], [A + 1, 17, 'multi', r * 0.6, r], [17, 99, 'multi', r, 1]]); if (t === 14) draw(c);
        if (t === 17) { for (let i = 0; i < n; i++) arrow(c, { m: 0.3, w: (i - (n - 1) / 2) * (1.5 / n), hw: 0.34, range: 4, spd: 0.55, pierce: 1, onHit: L >= 5 ? slowE : undefined }, i === (n >> 1) ? 1 : 0); const [x, y] = fr(c, 0.9); SF.fxSpr('ym_D2', H.x + c.f * 0.4 * k, H.y - 0.6 * k, { f: c.f, ax: 0, life: 320, s: 0.8, sx0: 0.4, sx1: 1.2, mode: 'lighter', a: 0.75, ink: 0.5 }); NF.dust(x, y, k, 0.8); stop(3); shake(3); } },
      /* 踏敵標矢：踩著敵人躍起，在空中往下釘一箭並標記 */
      mark_aim(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, A = 8, B = 28; if (t === 1) { len(c, 42, 31); const e = m.e = MX.tgt(c, 3.0, 1.0, 0); m.x0 = H.x; m.y0 = H.y; m.h1 = e ? Math.min(1.25, 0.85 * (e.ratio || 1)) : 0.55; m.tx = e ? e.x - c.f * 0.1 * k : H.x + c.f * 0.5 * k; m.ty = e ? Math.min(e.y + 2, SC.y1 || 1e9) : H.y; NF.dust(H.x, H.y, k, 0.9); }
        if (t <= A) { const q = t / A; MX.put(m.x0 + (m.tx - m.x0) * q, m.y0 + (m.ty - m.y0) * q); c.hop(m.h1 * q + Math.sin(q * PI) * 0.35); c.inv(3); }
        else if (t < B) { const q = (t - A) / (B - A); c.hop(m.h1 * (1 - q) + Math.sin(q * PI) * 0.95 * (m.e ? 1 : 0.7)); c.inv(2); if (t <= A + 14) c.move(-0.07, 0); if (t % 4 === 0 && t < 20) c.ghost(12); }
        c.body(t <= A ? 0.12 : t < 15 ? -0.2 : t < 20 ? 0.42 : t < B ? 0.42 * (1 - (t - 20) / (B - 20)) : 0, 1, (t > A && t < A + 3) || (t >= B && t < B + 5) ? 0.9 : 1); MX.seg(c, t, [[1, A, 'jump_start', 0.1, 0.6], [A, 17, 'jump_start', 0.6, 1], [17, B, 'jump_start', 1, 1], [B, 99, 'land', 0.15, 1]]);
        if (t === A && m.e && alive(m.e)) { const e = m.e; SF.fxSpr('tp_B3', H.x, H.y - H.hop, { life: 180, s: 0.4, mode: 'lighter', a: 1, ink: 0.4 }); ring(e.x, e.y - H.hop * 0.9, 0.5); c.hit({ shape: 'circle', x: e.x, y: e.y, r: 0.45, m: 0.45, lv: 'mid', kind: 'blunt', kb: 0 }); NF.dust(e.x, e.y, K(e.y), 0.8); stop(5); shake(3); } if (t === 14) draw(c);
        if (t === 18) { const e = m.e && alive(m.e) ? m.e : null, x = e ? e.x : H.x + c.f * 1.7 * k, y = e ? e.y : H.y, kk = K(y); if (e) c.turn(Math.sign(e.x - H.x) || c.f); const M = [H.x + c.f * 0.35 * k, H.y - H.hop - 0.55 * k], dx = x - M[0], dy = y - 0.12 * kk - M[1]; SF.rFire(c.a, M, 1); SF.stab('ng_C1', M[0], M[1], c.f, Math.hypot(dx, dy), Math.atan2(dy, dx * c.f), { big: 1.5, life: 280, noFx: 1 });
          c.later(2, () => { NF.split(x, y, kk, 0.85); SF.fxSpr('ym_C3', x, y - 0.35 * kk, { life: 260, s: 0.45, mode: 'lighter', a: 0.95, ink: 0.4 }); const hs = c.hit({ shape: 'circle', x, y, r: 0.85, m: 0.9, lv: 'heavy', kind: 'arrow' }) || []; hs.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)); const T = hs.slice(0, L >= 3 ? 2 : 1); if (L >= 3 && T.length === 1) { const o = nearN(c, 4, 9).find(q => q !== T[0]); if (o) T.push(o); }
            for (const q of T) { markE(q, L >= 5 ? 30 : 20); SF.fxSpr('ym_E2', q.x, q.y - 0.3 * K(q.y), { life: 500, s: 0.35, mode: 'lighter', a: 0.8, ink: 0.3 }); } stop(5); shake(5); }); }
        if (t === B) { c.hop(0); NF.dust(H.x, H.y, k, 0.9); shake(2); } },
      /* 突進貫矢：壓低前衝，急停踩裂地面，長箭貫穿六人 */
      piercing_shot(c, t) { const L = lv(), k = c.hh, r = c.a.mvx.r0 || (c.a.mvx.r0 = relOf('thrust')); if (t === 1) { len(c, 40, 29); NF.dust(H.x, H.y, k, 1.0); }
        if (t <= 10) { const a = MX.eo((t - 1) / 10), b = MX.eo(t / 10); MX.adv(c, 2.0 * (b - a), 1.1); c.body(0.24, 1.03, 0.9); if (t % 3 === 0) c.ghost(12); trail(c, t, 2, 0.5); if (t === 4) gust(c, 0.7); c.inv(2); } else c.body(t < 17 ? -0.08 : t < 27 ? -0.16 * (1 - (t - 17) / 10) : 0, 1, t < 14 ? 0.9 : 1);
        MX.seg(c, t, [[1, 11, 'slide', 0.35, 0.6], [11, 17, 'thrust', r * 0.55, r], [17, 99, 'thrust', r, 1]]); if (t === 11) { const [x, y] = fr(c, 0.35); NF.split(x, y, k, 0.7); NF.dust(x, y, k, 0.9); shake(4); draw(c); } if (t === 14) draw(c); MX.go(c, t, 18, 24, -0.35);
        if (t === 17) { arrow(c, { m: 1.6, pierce: 6, range: 11, def: L >= 3 ? 30 : 15, hw: L >= 5 ? 1.2 : 0.9 }, 2); G.KF.mine(() => G.KF.qi({ x: H.x + c.f * 5.2 * k, y: H.y, z: 0.66, ang: 0, len: 10, w: 0.05, dur: 2, life: 14, motes: 4 })); stop(6); shake(5); } },
      /* 躍空滿弦：躍上半空拉滿半秒，巨箭命中爆開，後座力把人推回地面 */
      full_aim(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, U0 = 10, F = 37, B = 52, up = 1.3; if (t === 1) { len(c, 66, 54); m.mode = 'ch'; m.ch = 0; m.fl = F; NF.dust(H.x, H.y, k, 1.2); NF.chips(H.x, H.y, k, 0.6); leaves(0.3, 8); }
        if (t <= U0) { c.hop(up * MX.eo(t / U0)); MX.go(c, t, 1, U0, -0.35); if (t === 4 || t === 8) c.ghost(12); } else if (t <= F) c.hop(up + Math.sin((t - U0) * 0.22) * 0.03); else if (t < B) { const q = (t - F) / (B - F); c.hop(up * (1 - q * q)); MX.go(c, t, F + 1, B - 1, -1.3); }
        if (t < F) { m.ch = t; if (L >= 3) G.BUFF.add('armor', 1, 4); if (t > U0 && t % 7 === 0) draw(c); if (t > U0 && t % 2 === 0) { const M = muz2(c), a = rnd(0, TAU), R = rnd(0.4, 0.8) * k; SF.sprP('fire_ember', M[0] + Math.cos(a) * R, M[1] + Math.sin(a) * R, -Math.cos(a) * R / 12, -Math.sin(a) * R / 12, { big: rnd(0.35, 0.6), life: 200, col: spk() }); } } else m.mode = 'go';
        const r = m.r0 || (m.r0 = relOf('thrust')); MX.seg(c, t, [[1, 9, 'jump_start', 0.2, 1], [9, F, 'jump_start', 1, 1], [F, B, 'backstep', 0.5, 0.6], [B, 99, 'land', 0.15, 1]]); c.body(t <= U0 ? -0.1 : t < F ? 0.1 : t < B ? -0.4 * (1 - (t - F) / (B - F)) : 0, 1, t >= B && t < B + 6 ? 0.86 : 1);
        const go = (mm, big) => { let ex = 0; const M = muz2(c); arrow(c, { m: mm, pierce: 99, range: 16, spd: 0.75, fall: 0.26, onHit: e => { NF.fly(e, 1.2, 2.6, c.f); if (big && !ex) { ex = 1; const x = e.x, y = e.y, kk = K(y); NF.split(x, y, kk, 1.35); boom(x, y, kk, 1.5); ring(x, y, 1.1); c.hit({ shape: 'circle', x, y, r: 1.3, m: 0.6, lv: 'heavy', kind: 'blunt', skip: [e] }); shake(8); } } }, 2);
          SF.fxSpr('ym_C2', M[0], M[1], { f: c.f, rot: PI / 2, life: 340, s: big ? 0.9 : 0.6, sx0: 0.4, sx1: 1.5, mode: 'lighter', a: 0.9, ink: 0.4 }); stop(big ? 8 : 5); shake(big ? 6 : 3); };
        if (t === F) go(2.2, 1); if (L >= 5 && t === F + 7) go(1.3, 0); if (t === B) { c.hop(0); NF.split(H.x, H.y, k, 0.8); NF.dust(H.x, H.y, k, 1.3); shake(4); } },
      /* 迴身弓掃：踏前轉身，弓身掃開一圈，再補一支擊退箭 */
      denial_shot(c, t) { const L = lv(), k = c.hh, r = c.a.mvx.r0 || (c.a.mvx.r0 = relOf('counter')); if (t === 1) { len(c, 36, 26); NF.dust(H.x, H.y, k, 0.8); leaves(0.4, 6); }
        if (t <= 11) { MX.adv(c, 0.075, 0.5); const s = Math.cos(t / 11 * TAU); c.body(0.06, Math.abs(s) < 0.2 ? (s < 0 ? -0.2 : 0.2) : s, 0.96); } else c.body(t >= 19 && t < 26 ? -0.1 * (1 - (t - 19) / 7) : 0); MX.seg(c, t, [[1, 12, 'sweep', 0.35, 0.6], [12, 19, 'counter', r * 0.5, r], [19, 99, 'counter', r, 1]]);
        if (t === 3) { SF.free({ x: H.x, y: H.y, f: c.f, hold: 20, a0: -2.6, a1: 3.65, r: 1.5, w: 0.36, sq: 0.3, cy: 0.5, dur: 8, life: 12, lv: 'heavy' }); ring(H.x, H.y, 0.95); }
        if (t === 7) { for (const e of c.hit({ shape: 'circle', r: 1.55, m: 0.8, lv: 'mid', kind: 'blunt', kb: 0.8 }) || []) NF.chips(e.x, e.y, K(e.y), 0.5); NF.dust(H.x + c.f * 0.7 * k, H.y, k, 0.9); shake(4); } if (t === 13) draw(c);
        if (t === 19) { arrow(c, { m: 1.1, kb: L >= 3 ? 3.6 : 2.4, stun: L >= 5 ? 60 : 0, pierce: 3, hw: 0.75, onHit: e => { NF.dust(e.x, e.y, K(e.y), 0.9); NF.chips(e.x, e.y, K(e.y), 0.6); } }, 1); MX.go(c, 1, 1, 1, -0.12); stop(4); shake(4); } },
      /* 撲滾低矢：往前撲滾，起身貼地射出，一路揚塵，打腳緩速 */
      lower_retreat(c, t) { const L = lv(), k = c.hh, A = 13; if (t === 1) { len(c, L >= 5 ? 40 : 34, L >= 5 ? 29 : 23); NF.dust(H.x, H.y, k, 0.9); }
        if (t <= A) { const a = MX.eo((t - 1) / A), b = MX.eo(t / A); MX.adv(c, 1.7 * (b - a), 0.75); c.hop(Math.sin(t / A * PI) * 0.14); c.body(TAU * b, 1, 0.84); trail(c, t, 3, 0.5); c.inv(L >= 3 ? 5 : t < 9 ? 3 : 0); } else c.body(0, 1, t < 22 ? 0.92 : 1); if (t === A + 1) c.hop(0);
        MX.seg(c, t, [[1, A + 1, 'getup', 0.45, 0.6], [A + 1, 99, 'land', 0.3, 1]]); if (t === 14) draw(c);
        const low = m => { arrow(c, { m, at: [H.x + c.f * 0.45 * k, H.y - 0.27 * k], pierce: 3, hw: 0.75, onHit: e => { slowE(e); NF.dust(e.x, e.y, K(e.y), 0.6); } }, 1); const x0 = H.x, y0 = H.y, f = c.f; for (let i = 0; i < 6; i++) c.later(1 + i * 2, () => { const x = x0 + f * (1 + i * 0.95) * k; if (SC.walkable(x, y0)) NF.dust(x, y0, k, 0.55); }); stop(3); shake(3); };
        if (t === 17) low(1.5); if (L >= 5 && t === 24) low(1.0); } };
    /* 閃身返矢（唯一反擊）：側身讓開；被打＝閃到敵人背後回射，沒被打也會射 */
    const SFC = function (c, t) { const m = c.a.mvx, L = lv(), k = c.hh; m.t = t;
      if (t === 1) { len(c, 32, 22, 0); m.mode = 'hold'; m.y0 = H.y; const up = MX.okY(H.y, -0.45 * k), dn = MX.okY(H.y, 0.45 * k); m.y1 = (IN.my || 0) < -0.2 || Math.abs(dn - H.y) < Math.abs(up - H.y) ? up : dn; m.s = Math.sign(m.y1 - H.y) || 1; NF.dust(H.x, H.y, k, 0.6); leaves(0.5, 5); if (L >= 3) { G.BUFF.add('dr', 15, 1800); tag('減傷 +15%'); } }
      if (m.mode === 'ctr') { const u = t - m.c0; MX.seg(c, u, [[0, 9, 'shunpo', 0.6, 1], [9, 99, 'release', 0.05, 1]]); c.body(u < 8 ? -0.12 : u < 18 ? -0.16 * (1 - (u - 8) / 10) : 0, 1, u < 6 ? 0.9 : 1); MX.go(c, u, 1, 6, -0.3); if (u === 4) draw(c);
        if (u === 9 || (L >= 5 && u === 17)) { arrow(c, { m: u === 9 ? 2.0 : 1.2, crit: u === 9, kb: 1.6, pierce: 6 }, 2); stop(u === 9 ? 8 : 4); shake(5); } return; }
      if (t === 17) { c.a.kind = 'skill'; H.st = 'skill'; H.guard = false; }   /* 接招時機只有前 16 格 */
      if (t <= 8) { MX.lane(c, t, 1, 8, m.y1); c.body(0.16 * m.s * Math.sin(t / 8 * PI)); if (t === 3 || t === 6) c.ghost(12); } else c.body(0); const r = m.r0 || (m.r0 = relOf('counter')); MX.seg(c, t, [[1, 9, 'dodge', 0.3, 0.7], [9, 17, 'counter', r * 0.5, r], [17, 99, 'counter', r, 1]]); if (t === 12) draw(c);
      if (t === 17) { arrow(c, { m: 1.0 }, 1); c.move(-0.08, 0); stop(2); } };
    const SFCC = function (c, e) { const m = c.a.mvx, k = c.hh; if (m.mode === 'ctr' || (m.t || 0) > 16) return; m.mode = 'ctr'; m.c0 = m.t || 1; c.a.T = m.c0 + 36; if (c.a.c) c.a.c.cx = [m.c0 + 24, m.c0 + 24]; MX.keep(c, m.c0 + 12); c.inv(26); c.ghost(20); leaves(0.6, 12); gust(c, 0.8);
      if (e) { const s = Math.sign(e.x - H.x) || c.f, bx = e.x + s * (1.0 * k + G.bodyX(e)); if (Math.abs(e.x - H.x) < 4 * k && SC.walkable(bx, e.y)) { H.x = bx; H.y = e.y; } c.turn(Math.sign(e.x - H.x) || c.f); } NF.dust(H.x, H.y, k, 0.8); G.KF.mine(() => G.KF.light(H.x, H.y, 1.0, 14, 0.5, 0.6)); KT.tag && KT.tag(e, '閃', '#ffe9b8'); };

    const LN = { quick_shot: 5, covered_step: 10, piercing_shot: 10, full_aim: 10, denial_shot: 10 };   /* 出手前對準敵人那一排的格數 */
    for (const id in RUN) RUN[id] = MX.from1(RUN[id], LN[id]); const SF1 = MX.from1(SFC);
    /* 秘傳：射出的箭改用普攻同一套弓元件（屬性換色）；奧義不動 */
    const HDW = new Map(); const hdWrap = (fn) => { if (fn.__ymh) return fn; const w = function (c, t) { const sh = c.shoot; const rep = function (k, o) { c.shoot = sh; try { const big = /big|giant|huge/.test(k) || (o && (o.r || 0) > 1.2); return SF.rShot(c, k, o || {}, big ? 2 : 1); } finally { c.shoot = rep; } };
        c.shoot = rep; try { return fn.call(this, c, t); } finally { c.shoot = sh; } }; w.__ymh = 1; w.__wrp = fn.__wrp; w.__raw = fn; return w; };   /* r3.832.0：帶上 __wrp／__raw，115 才不會再包一層 */
    const apply = () => { const D = MV2.D.yumi, U = MV2.U.yumi; const HD = MV2.HD.yumi; if (HD) for (const h of HD) if (h.run && !h.run.__ymh) h.run = hdWrap(h.run); if (D) { for (const id in RUN) if (D[id] && D[id].run !== RUN[id]) D[id].run = RUN[id];
        const g = D.steady_focus; if (g && g.run !== SF1) { g.run = SF1; g.counter = SFCC; g.kind = 'guard'; g.noHit = 0; } }
      if (U) for (const id in UR) if (U[id] && U[id].run !== UR[id]) U[id].run = UR[id]; };
    apply(); { const hs1 = G.heroStep; G.heroStep = function () { if (W.curId() === 'yumi') try { apply(); } catch (e) { } return hs1.apply(this, arguments); }; }
  }
  boot();
})();
