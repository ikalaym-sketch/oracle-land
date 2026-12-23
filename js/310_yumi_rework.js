/* ==========================================================================
 * 神諭之地 重製版 — 310_yumi_rework.js
 * Version : r3.832.0  (2026-12-23)　戰鬥成長改制（裝備點數、會心、修練、武技係數）；白丸護衛改頭目減傷；困難以上舊章節敵人跟上主角等級；傷害數字重新設計；圖鑑補齊外傳與守護之龍；四套舊外觀換 400px
 * 舊版    : r3.714.0  (2026-12-12)　戰鬥第一輪：天羽羽矢標記算成功、連段長蓄快蓄、鐵砲太早／太晚＋落點、野太刀推進接招收住、薙刀車輪圈界閃避
 * 舊版    : r3.562.0  (2026-12-08)　JS整理⑬：刪除 32 支檔裡宣告了卻沒人用的 59 個小函式
 * 舊版    : r3.537.0  (2026-12-06)　破壞矢裂地改野太刀同款
 * 舊版    : r3.535.0  (2026-12-06)　和弓/鐵炮不斜射、舊特效不再疊、鐵炮12招重做
 * 舊版    : r3.531.0  (2026-12-06)　秘傳刀光：薙刀（月牙改新刀光元件、雷改直劈、龍捲改旋渦刀風）、長槍（紫色槍氣改新刺擊元件，只有奧義保留電光）、和弓（射出的箭改普攻弓元件、光色跟勾玉）；狐之舞／金戒指分身出手畫普攻刀光
 *           ・移除四個特技（移步回射、展弦封路、標位貫矢、凝神追點）。
 *           ・技：三連矢 → 破壞矢（蓄力一箭，飛過的地面依序炸裂）；追魂矢（蓄力擊退箭 → 後跳 → 多支追魂矢）；
 *                 爆裂矢補 Lv7／Lv10；天弓照舊。
 *           ・12 招重做＋招式 Lv3／Lv5＋說明；共用動作換掉；箭改用普攻同一套弓元件（304 rShot）。
 * 依賴    : 304_slashfx（rShot／rCharge／rFire）、306（G.NDFX）、109（G.KT）、13_weapons
 * ========================================================================== */
'use strict';
(function () {
  const rnd = (a, b) => a + Math.random() * (b - a), TK = 1000 / 60;
  const DROP = new Set(['special_backshot', 'special_fan', 'special_marked', 'special_tracking']);
  const SKT = {
    skill_bakuretsu: ['爆裂矢', '射出一箭，命中時爆炸', '爆炸範圍 +30%', '爆炸後再分裂出小爆炸', '爆炸範圍再 +30%', '爆炸後再炸一次'],
    skill_sanrenya: ['破壞矢', '蓄力射出一支箭，箭飛過的地方地面依序炸裂', '炸裂範圍 +30%', '箭貫穿所有敵人', '炸裂變兩排', '箭的終點大爆炸'],
    skill_tsuikon: ['追魂矢', '蓄力射出一箭擊退敵人，再往後跳開，射出三支追魂矢追蹤敵人', '追魂矢 5 支', '被追魂矢射中的敵人受傷 +20%（6 秒）', '追魂矢 7 支', '追魂矢命中時炸開'] };
  const MVD = {
    moving_shot: '側移對準前方敵人所在的橫線後射一箭（沒有敵人時推搖桿上下決定方向）；招式 Lv3 側移時無敵、Lv5 射兩箭',
    quick_shot: '快速連射兩箭；招式 Lv3 變三箭、Lv5 最後一箭必定暴擊',
    covered_step: '往後跳開短暫無敵，落地回身射一箭；招式 Lv3 後跳距離 +50%、Lv5 下一擊必定暴擊',
    follow_shot: '射出一支追蹤箭；招式 Lv3 變兩支、Lv5 命中的敵人受傷 +20%（6 秒）',
    fan_release: '扇形射出三箭；招式 Lv3 變五箭、Lv5 命中擊退',
    spread_shot: '近距離散射五箭；招式 Lv3 變七箭、Lv5 命中緩速',
    mark_aim: '標記最近的敵人，受傷 +20%（6 秒）；招式 Lv3 標記兩隻、Lv5 受傷 +30%',
    piercing_shot: '射出貫穿六個敵人的長箭，降低防禦 15%；招式 Lv3 降防 30%、Lv5 箭變粗、判定變大',
    full_aim: '按下後不按其他鍵、不移動就一直拉弓蓄力，放開（按其他鍵或移動）射出巨箭；蓄滿 3 秒巨箭貫穿全場並把敵人震飛；招式 Lv3 蓄力時不會被打斷、Lv5 射兩箭',
    denial_shot: '射出擊退箭；招式 Lv3 擊退距離加大、Lv5 命中暈眩',
    steady_focus: '按下後不按其他鍵、不移動就一直凝神；被打時自動閃開並回射一箭；招式 Lv3 進入凝神時減傷 +15%（30 秒）、Lv5 凝神時可移動',
    lower_retreat: '往後撤時貼地平射一箭，敵人緩速；招式 Lv3 後撤時無敵、Lv5 平射兩箭' };

  function boot() { const W = G.WPN, MV2 = G.MV2, KT = G.KT, SF = G.SLASHFX, NF = G.NDFX;
    if (!W || !W.BY || !W.BY.yumi || !W.LIST || !W.slots || !MV2 || !MV2.D || !MV2.D.yumi || !MV2.U || !MV2.U.yumi || !KT || !KT.ST || !SF || !SF.rShot || !NF || !NF.fly || !W.unit || !G.BUFF) return setTimeout(boot, 80);
    const H = G.H, SC = G.SC, IN = G.IN, HH = () => G.HERO_H, S = y => SC.depth(y), K = y => HH() * S(y), lv = () => (W.mvLv ? W.mvLv() : 1);
    const alive = e => e && e.st !== 'dead' && e.hp > 0, stop = n => { G.hitstop = Math.max(G.hitstop || 0, n); }, shake = n => { SC.shake = Math.max(SC.shake || 0, n); };
    const tag = (txt, col) => G.NUMS.push({ x: H.x, y: H.y - HH() * S(H.y) - 10, v: txt, t: 0, col: col || '#ffe9b8' });
    const unitAct = n => { const u = W.unit(); return u && u.act && u.act[n]; };
    const swap = (c, n) => { const m = c.a.mvx; if (!m._r) { m._r = 1; const r = unitAct(n); if (r) c.a.r = r; } };
    const S0 = c => { const m = c.a.mvx; if (m._s === undefined) m._s = Math.max(2, Math.min(KT.ST(c), c.a.T - 3)); return m._s; };
    const foes = () => G.E.filter(e => alive(e) && !(e.delay > 0) && !e.ally);
    const nearN = (c, n, R) => foes().filter(e => Math.hypot(e.x - H.x, (e.y - H.y) * 1.5) < (R || 9) * c.hh).sort((a, b) => Math.hypot(a.x - H.x, a.y - H.y) - Math.hypot(b.x - H.x, b.y - H.y)).slice(0, n);
    /* 一箭：si 0 輕／1 中／2 重 */
    G.YMRW = 1;   /* 115 不再替招式疊舊特效 */
    const shot = (c, o, si, dz) => { SF.rFire(c.a); return SF.rShot(c, si === 2 ? 'bigarrow' : 'arrow', Object.assign({ m: 1.0, spd: si === 2 ? 0.6 : 0.45, range: si === 2 ? 11 : 9, lv: si === 2 ? 'heavy' : 'mid' }, o), si || 0, dz); };
    const charge = c => SF.rCharge(c.a);
    const markE = (e, v) => { e.db = e.db || {}; e.db.mark = Math.max(e.db.mark || 0, v); e.db.markT = 360; KT.tag && KT.tag(e, '標記', '#ff8a7a'); };
    const boom = (x, y, k, sc) => { SF.fxSpr('fx_burst', x, y - 0.35 * k, { life: 380, s: 0.55 * sc, mode: 'lighter', a: 0.95, ink: 0.45 }); NF.dust(x, y, k, 0.8 * sc); NF.chips(x, y, k, 0.8 * sc); shake(3); };
    let OTH = 0; { const hs0 = G.heroStep; G.heroStep = function () { OTH = !!(IN.atk || IN.skA || IN.skB || IN.ult || IN.c1 || IN.c2 || IN.c3 || IN.m1 || IN.m2); return hs0.apply(this, arguments); }; }
    const moving = () => Math.abs(IN.mx || 0) + Math.abs(IN.my || 0) > 0.2;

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
          if (lv >= 10) c.later(16, () => { boom(x, y, k, R / 1.0); c.hit({ shape: 'circle', x, y, r: R, m: 1.2, lv: 'heavy', kind: 'blunt' }); }); };
        let done = 0; shot(c, { m: 0.4, onHit: e => { if (!done) { done = 1; ex(e.x, e.y); } }, onEnd: q => { if (!done) { done = 1; ex(q.x, q.y); } } }, 1); },
      /* 破壞矢：蓄力 → 一箭，飛過的地面依序炸裂 */
      skill_sanrenya(c, t) { const lv = LVS(c), m = c.a.mvx, R = 0.8 * (lv >= 3 ? 1.3 : 1);
        if (t === 1) { c.a.T = 50; const r = unitAct('charge'); if (r) c.a.r = r; }
        if (t === 2 || t === 12) charge(c);
        if (t === 22) { const r = unitAct('release'); if (r) c.a.r = r; c.a.animMs = undefined;   /* r3.537：裂地改成野太刀同款——沿箭道一格一格往前裂開（地裂元件＋碎石＋揚塵） */
          shot(c, { m: 1.6, pierce: lv >= 5 ? 99 : 4, spd: 0.55, range: 10 }, 2); stop(4); shake(3);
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
        if (t === 46) { const T = nearN(c, n, 10); for (let i = 0; i < n; i++) { const tg = T.length ? T[i % T.length] : null; c.later(i * 2, () => shot(c, { m: 0.55, home: tg, turn: 0.16, ang: (i - (n - 1) / 2) * 0.12, spd: 0.4, range: 11, lv: 'mid',
              onHit: e => { if (lv >= 5) markE(e, 20); if (lv >= 10) { boom(e.x, e.y, K(e.y), 0.6); c.hit({ shape: 'circle', x: e.x, y: e.y, r: 0.8, m: 0.4, lv: 'mid', kind: 'blunt' }); } } }, 0)); } } } };

    /* ================= 招式 ================= */
    const RUN = {
      moving_shot(c, t) { const s = S0(c), L = lv(), m = c.a.mvx; if (m.dy === undefined) { const e = nearN(c, 9, 9).find(q => (q.x - H.x) * (H.face || 1) > 0); m.ty = e ? e.y : null; m.dy = e && Math.abs(e.y - H.y) > 4 ? Math.sign(e.y - H.y) : (IN.my || 0) < -0.2 ? -1 : (IN.my || 0) > 0.2 ? 1 : (H.y > (SC.y0 + SC.y1) / 2 ? -1 : 1); if (L >= 5) c.a.T = Math.max(c.a.T, s + 10); }
        if (t < s) { if (!(m.ty !== null && Math.abs(H.y - m.ty) < 4)) { const y0 = H.y; c.move(0, m.dy * 0.045); if (m.ty !== null && (H.y - m.ty) * (y0 - m.ty) < 0) H.y = m.ty; } if (L >= 3) c.inv(3); }   /* 側移對齊敵人橫線再射（不斜射） */ if (t === s - 6) charge(c);
        if (t === s) shot(c, { m: 1.0, ang: 0 }, 0); if (L >= 5 && t === s + 7) shot(c, { m: 0.7, ang: 0.03 }, 0); },
      quick_shot(c, t) { const s = S0(c), L = lv(), n = L >= 3 ? 3 : 2; if (t === 1) c.a.T = Math.max(c.a.T, s + (n - 1) * 6 + 8);
        for (let i = 0; i < n; i++) if (t === s + i * 6) shot(c, { m: 0.7, ang: (i - (n - 1) / 2) * 0.03, crit: L >= 5 && i === n - 1 }, 0); },
      covered_step(c, t) { const s = S0(c), L = lv(); if (t === 1) c.a.T = Math.max(c.a.T, 26);
        if (t <= 12) { c.move(-0.06 * (L >= 3 ? 1.5 : 1), 0); c.inv(3); if (t % 3 === 0) c.ghost(8); }
        if (t === 14) { charge(c); } if (t === 20) { shot(c, { m: 1.0, ang: 0 }, 1); if (L >= 5) { G.BUFF.add('nextCrit', 100, 300); tag('下一擊必暴'); } } },
      follow_shot(c, t) { swap(c, 'release'); const s = S0(c), L = lv(); if (t === s - 6) charge(c);
        if (t === s) { const T = nearN(c, 2, 9); const n = L >= 3 ? 2 : 1; for (let i = 0; i < n; i++) shot(c, { m: 1.25, home: T[i % Math.max(1, T.length)] || null, turn: 0.14, ang: i ? -0.15 : 0, onHit: e => { if (L >= 5) markE(e, 20); } }, 1); } },
      fan_release(c, t) { const s = S0(c), L = lv(), n = L >= 3 ? 5 : 3; if (t === s - 6) charge(c);
        if (t === s) for (let i = 0; i < n; i++) shot(c, { m: 0.75, ang: (i - (n - 1) / 2) * 0.18, kb: L >= 5 ? 1.6 : 0 }, 0); },
      spread_shot(c, t) { swap(c, 'multi'); const s = S0(c), L = lv(), n = L >= 3 ? 7 : 5;
        if (t === s) for (let i = 0; i < n; i++) shot(c, { m: 0.5, ang: (i - (n - 1) / 2) * 0.16, range: 4, spd: 0.5, onHit: e => { if (L >= 5) { e.db = e.db || {}; e.db.slow = 40; e.slowT = 120; } } }, 0); },
      mark_aim(c, t) { swap(c, 'cast'); const s = S0(c), L = lv();
        if (t === s) { const T = nearN(c, L >= 3 ? 2 : 1, 9); for (const e of T) { markE(e, L >= 5 ? 30 : 20); SF.fxSpr('ym_E2', e.x, e.y - 0.6 * K(e.y), { life: 500, s: 0.4, mode: 'lighter', a: 0.9, ink: 0.3 }); }
          if (T.length) { const MV = G.MV2, h = MV && MV.hist[MV.hist.length - 1]; if (h && h.a === c.a) h.hit = 1; } } },   /* r3.714.0：標記到有效目標＝這一手算成功（同時標兩隻也只算一次；空放不算） */
      piercing_shot(c, t) { const s = S0(c), L = lv(); if (t === s - 8) charge(c);
        if (t === s) shot(c, { m: 1.6, pierce: 6, range: 11, spd: 0.55, def: L >= 3 ? 30 : 15, lv: 'mid', r: L >= 5 ? 1.8 : undefined }, L >= 5 ? 2 : 1); },
      full_aim(c, t) { const L = lv(), m = c.a.mvx, FULL = 180;
        if (!m.mode) { m.mode = 'ch'; m.ch = 0; const r = unitAct('charge'); if (r) c.a.r = r; }
        if (m.mode === 'ch') { if (t > 4 && (OTH || moving()) || m.ch >= FULL) { m.mode = 'go'; m.g0 = t; m.full = m.ch >= FULL; const r = unitAct('release'); if (r) c.a.r = r; c.a.animMs = undefined; c.a.T = t + 20 + (L >= 5 ? 10 : 0); }
          else { m.ch++; c.a.T = t + 30; const nat = (c.a.r && G.ANIM && G.ANIM.dur) ? G.ANIM.dur(c.a.r) : 500; c.a.animMs = Math.min(nat - 1, m.ch * TK); if (L >= 3) G.BUFF.add('armor', 1, 4); if (m.ch % 20 === 1) charge(c);
            if (m.ch === FULL - 1) { tag('蓄滿！'); G.KF.light && G.KF.light(H.x, H.y, 1.0, 16, 0.5, 0.5); } return; } }
        const u = t - m.g0; const go = mm => { shot(c, { m: mm * (m.full ? 1.8 : 1), pierce: m.full ? 99 : 3, range: m.full ? 16 : 12, spd: 0.7, lv: 'heavy', onHit: e => { if (m.full) NF.fly(e, 1.2, 2.8, c.f); } }, 2); stop(m.full ? 8 : 5); shake(m.full ? 6 : 3); c.move(-0.1, 0); };
        if (u === 3) go(2.4); if (L >= 5 && u === 13) go(1.4); },
      denial_shot(c, t) { swap(c, 'counter'); const s = S0(c), L = lv(); if (t === s - 6) charge(c);
        if (t === s) shot(c, { m: 1.0, kb: L >= 3 ? 3.6 : 2.4, stun: L >= 5 ? 60 : 0, lv: 'mid', onHit: e => NF.dust(e.x, e.y, K(e.y), 0.6) }, 1); },
      lower_retreat(c, t) { swap(c, 'backstep'); const s = S0(c), L = lv(); if (t === 1 && L >= 5) c.a.T = Math.max(c.a.T, s + 8);
        if (t <= 12) { c.move(-0.05, 0); if (L >= 3) c.inv(3); }
        const low = (a) => shot(c, { m: 0.9, ang: a, onHit: e => { e.db = e.db || {}; e.db.slow = 40; e.slowT = 150; } }, 0, -0.35);
        if (t === s) low(0); if (L >= 5 && t === s + 6) low(0.03); } };
    /* 穩神：凝神架勢 → 被打自動閃開並回射 */
    const SFC = function (c, t) { const m = c.a.mvx, L = lv(); m.t = t;
      if (!m.mode) { m.mode = 'hold'; if (L >= 3) { G.BUFF.add('dr', 15, 1800); tag('減傷 +15%'); } }
      if (m.mode === 'hold') { const mv = moving(); if (t > 4 && (OTH || (mv && L < 5))) { c.a.T = t; c.a.animMs = undefined; return; }
        c.a.T = t + 12; const nat = (c.a.r && G.ANIM && G.ANIM.dur) ? G.ANIM.dur(c.a.r) : 600; c.a.animMs = Math.min(nat - 1, t * TK); if (t % 30 === 2) charge(c);
        if (mv && L >= 5) { const sp = K(H.y) * 0.025, nx = H.x + (IN.mx || 0) * sp, ny = H.y + (IN.my || 0) * sp * 0.6; if (SC.walkable(nx, ny)) { H.x = nx; H.y = ny; } if (Math.abs(IN.mx || 0) > 0.2) { H.face = Math.sign(IN.mx); c.a.face0 = H.face; } } return; }
      if (m.mode === 'ctr') { const u = t - m.c0; c.a.animMs = undefined; if (u <= 8) { c.move(-0.1, 0); c.inv(6); if (u % 2) c.ghost(8); } if (u === 12) { shot(c, { m: 1.6, lv: 'heavy', kb: 1.4 }, 1); stop(5); } } };
    const SFCC = function (c, e) { const m = c.a.mvx; if (m.mode === 'ctr') return; m.mode = 'ctr'; m.c0 = m.t || 1; const r = unitAct('backstep'); if (r) c.a.r = r; c.a.T = m.c0 + 26; if (e) { H.face = Math.sign(e.x - H.x) || H.face; c.a.face0 = H.face; } KT.tag && KT.tag(e, '閃', '#ffe9b8'); };

    /* 秘傳：射出的箭改用普攻同一套弓元件（屬性換色）；奧義不動 */
    const HDW = new Map(); const hdWrap = (fn) => { if (fn.__ymh) return fn; const w = function (c, t) { const sh = c.shoot; const rep = function (k, o) { c.shoot = sh; try { const big = /big|giant|huge/.test(k) || (o && (o.r || 0) > 1.2); return SF.rShot(c, k, o || {}, big ? 2 : 1); } finally { c.shoot = rep; } };
        c.shoot = rep; try { return fn.call(this, c, t); } finally { c.shoot = sh; } }; w.__ymh = 1; w.__wrp = fn.__wrp; w.__raw = fn; return w; };   /* r3.832.0：帶上 __wrp／__raw，115 才不會再包一層 */
    const apply = () => { const D = MV2.D.yumi, U = MV2.U.yumi; const HD = MV2.HD.yumi; if (HD) for (const h of HD) if (h.run && !h.run.__ymh) h.run = hdWrap(h.run); if (D) { for (const id in RUN) if (D[id] && D[id].run !== RUN[id]) D[id].run = RUN[id];
        const g = D.steady_focus; if (g && g.run !== SFC) { g.run = SFC; g.counter = SFCC; g.kind = 'guard'; g.noHit = 0; } }
      if (U) for (const id in UR) if (U[id] && U[id].run !== UR[id]) U[id].run = UR[id]; };
    apply(); { const hs1 = G.heroStep; G.heroStep = function () { if (W.curId() === 'yumi') try { apply(); } catch (e) { } return hs1.apply(this, arguments); }; }
  }
  boot();
})();
