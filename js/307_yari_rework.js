/* ==========================================================================
 * 神諭之地 重製版 — 307_yari_rework.js
 * Version : r3.863.0  (2026-12-29)　六武器秘傳／奧義／技的特效與運鏡重做；14 張地圖改成分層（遠近縮放、建築不變形）；神社內殿與收容版同步
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.836.0  (2026-12-24)　近戰 48 招重做 31 招（打刀 7、野太刀 7、薙刀 9、槍 8：走位、躍起、翻滾、地裂掀岩、踢擊，每把只留一招反擊）；前一招殘留的火焰、延遲爆裂不再打斷下一招；野太刀火焰跟屬性變色；長虹突貫沿路貫穿的敵人一起炸開；秘傳提示與招式名稱更新
 * 舊版    : r3.835.1  (2026-12-24)　弓和鐵砲：子彈與箭變形修正、特效配色統一跟武器與屬性（不再冒藍光）、直線招式出手前對準敵人那一排、爆炸跟屬性變色、折返擊 Lv3 暈眩 1 秒；槍點星舊紫色閃電換新
 * 舊版    : r3.835.0  (2026-12-24)　鐵砲、和弓 24 招重做（走位、躍起、翻滾、爆炸地裂、命中加寬、每把只留一招反擊）；貼身開槍打空修正；沉蓄、一點突改 0.75 秒蓄滿；勾玉屬性攻擊卡頓修正
 * 舊版    : r3.832.0  (2026-12-23)　戰鬥成長改制（裝備點數、會心、修練、武技係數）；白丸護衛改頭目減傷；困難以上舊章節敵人跟上主角等級；傷害數字重新設計；圖鑑補齊外傳與守護之龍；四套舊外觀換 400px
 *           ・移除四個特技（回身刺、不動構、一文字、車返）；舊存檔裝在技能欄的特技自動換成已學會的技。
 *           ・技：一番槍（拿掉落雷，敵人頂在槍尖一路推）、槍花繚亂（改成槍影連擊：時間／距離／多方向）、
 *                 挑月（挑起→橫劈擊飛）、針山 → 一文字（沿直線貫穿、路上依序炸開）。除了奧義都沒有雷。
 *           ・奧義天沼矛：改用原本槍花繚亂的打法（電光不變）。
 *           ・12 招重做＋招式 Lv3／Lv5 效果＋說明（截擊＝移到最近敵人身邊橫掃）。
 * 依賴    : 304_slashfx（G.SLASHFX）、306_nod_rework（G.NDFX：揚塵／裂地／震飛）、169_yarifx（G.YFX.RUN）、116_yari_fx（patch 跳過 G.YRW）、109（G.KT.ST）
 * ========================================================================== */
'use strict';
(function () {
  const rnd = (a, b) => a + Math.random() * (b - a), TAU = 6.2832, PI = Math.PI, TK = 1000 / 60;
  const DROP = new Set(['special_backpierce', 'special_deny', 'special_lane', 'special_return']);
  const SKT = {
    skill_ryusei: ['一番槍', '往前突進，把撞到的敵人頂在槍尖一路推著走，接三連刺', '突進更遠；四連刺', '五連刺', '最後一刺把敵人擊飛', '連刺再 +2，最後一刺刺得更遠'],
    skill_senso: ['槍花繚亂', '原地快速連刺，前方一片槍影持續攻擊', '連擊時間更長', '攻擊距離增加', '連擊在前方扇形展開，範圍更寬', '連擊時間再延長、前方扇形更密，收尾一記重刺'],
    skill_shoryu: ['挑月', '由下往上把敵人挑起，再一記橫劈把敵人擊飛', '挑起後追加一刺', '橫劈範圍加大', '挑得更高、擊飛更遠', '擊飛後再補一記長刺'],
    skill_sorin: ['一文字', '沿直線一路貫穿，走過的路上依序炸開', '距離 +50%', '被貫穿的敵人變慢', '路上的炸開也造成傷害', '炸開變成一整排地裂'],
    ultimate_ryuga: ['天沼矛', '槍擺三下，接十連刺，最後一刺長距離穿透，連刺途中前方落下小雷', '收尾改成一道巨雷', '傷害 +25%'] };
  const MVD = {
    long_pierce: '往前衝到最近的敵人面前刺出一槍並擊退；招式 Lv3 衝刺距離 +30%、Lv5 刺穿後面的敵人',
    tip_probe: '往前小跑，邊跑邊快刺四下；招式 Lv3 變五下、Lv5 最後一下必定會心',
    intercept_thrust: '移到最近的敵人身邊，橫掃一擊；招式 Lv3 可移動的距離增加、Lv5 橫掃範圍加大',
    double_thrust: '刺一槍後從敵人側邊滑過去，在背後回身再刺；招式 Lv3 背後連刺兩下、Lv5 最後一刺擊退',
    side_gap: '往側邊跳一步再刺（推搖桿上下決定方向）；招式 Lv3 側跳時無敵、Lv5 落地再多刺一槍',
    rising_point: '挑起敵人，自己跟著躍上去追刺；招式 Lv3 挑得更高、Lv5 追加一刺把敵人刺落地面',
    ground_sweep: '槍身繞腰轉兩圈往前走，把周圍的敵人掃倒並緩速；招式 Lv3 範圍 +30%、Lv5 掃中倒地',
    shaft_break: '撐竿躍上高空，槍尾朝下砸進地面，敵人防禦下降；招式 Lv3 降防加倍、Lv5 落地震波擊退四周',
    focused_point: '轉身假退兩步，猛然回身一記長刺貫穿整排，把敵人震飛；招式 Lv3 假退時不會被打斷、Lv5 刺兩次',
    pulling_retreat: '槍鉤住前方敵人拉到身前，自己後退一步；招式 Lv3 鉤的距離 +50%、Lv5 拉回後暈眩',
    fixed_line: '插槍撐竿，從敵人頭頂飛過去，落地回身一刺；招式 Lv3 發動時減傷 +15%（30 秒）、Lv5 落地多刺一槍',
    shaft_gate: '槍桿頂出去，剛好擋下攻擊就滑到側面迴旋一掃；沒擋到也會掃出去；招式 Lv3 迴旋範圍更大、Lv5 擋下時回 10 氣力' };

  function boot() { const W = G.WPN, MV2 = G.MV2, KT = G.KT, SF = G.SLASHFX, YF = G.YFX, NF = G.NDFX;
    if (!W || !W.BY || !W.BY.yari || !W.LIST || !W.slots || !MV2 || !MV2.D || !MV2.D.yari || !KT || !KT.ST || !SF || !SF.free || !YF || !YF.RUN || !NF || !NF.fly || !W.unit || !G.BUFF) return setTimeout(boot, 80);
    const H = G.H, SC = G.SC, IN = G.IN, HH = () => G.HERO_H, S = y => SC.depth(y), K = y => HH() * S(y), lv = () => (W.mvLv ? W.mvLv() : 1);
    const alive = e => e && e.st !== 'dead' && e.hp > 0, stop = n => { G.hitstop = Math.max(G.hitstop || 0, n); }, shake = n => { SC.shake = Math.max(SC.shake || 0, n); };
    const U = y => SF.uAt(y), tag = (txt, col) => G.NUMS.push({ x: H.x, y: H.y - HH() * S(H.y) - 10, v: txt, t: 0, col: col || '#f3e6c0' });
    const unitAct = n => { const u = W.unit(); return u && u.act && u.act[n]; };
    /* ---------- 特效：直刺（探海長刺元件）、槍影連擊、橫掃（新刀光） ---------- */
    function stab(c, len, ang, big, o) { o = o || {}; const k = c.hh; SF.stab('ng_C1', H.x + c.f * 0.2 * k, H.y - (H.hop || 0) - (o.cy || 0.55) * k, c.f, len * k, ang || 0, { big: big || 1, life: 360, yr: o.yr }); }   /* r3.741.0 o.yr＝交接圖號（外形照長槍交接，畫法走原本刀光） */   /* r3.528.0：跟刀光同一套上色 */
    function combo(c, len, ang) { const k = c.hh, y = H.y; SF.stab('yr_combo', H.x + c.f * Math.cos(ang) * 0.15 * k, y - 0.55 * k + Math.sin(ang) * 0.1 * k, c.f, len * k, ang + rnd(-0.06, 0.06), { yr: 'S02', sy: rnd(0.3, 0.42), life: 200, sx0: 0.35, noFx: Math.random() < 0.7 }); }
    const sweep = (c, o) => SF.free(Object.assign({ x: H.x, y: H.y, f: c.f, cy: 0.5, sq: 0.36, rot: 0, r: 1.6, w: 0.36, dur: 5, life: 16, trail: 2.8, lv: 'heavy' }, o));
    const line = (c, o) => c.hit(Object.assign({ shape: 'line', len: 2.0, w: 0.4, m: 1.0, lv: 'mid', kind: 'pierce' }, o)) || [];
    const ST = c => KT.ST(c), S0 = c => { const m = c.a.mvx; if (m._s === undefined) m._s = Math.max(2, Math.min(ST(c), c.a.T - 3)); return m._s; };
    const swap = (c, n) => { const m = c.a.mvx; if (!m._r) { m._r = 1; const r = unitAct(n); if (r) c.a.r = r; } };
    const nearF = (c, R) => { let b = null, bd = 1e9; for (const e of G.E) { if (!alive(e) || e.delay > 0) continue; const dx = (e.x - H.x) * c.f, d = Math.hypot(e.x - H.x, (e.y - H.y) * 1.5); if (dx > -0.2 * c.hh && d < R * c.hh && d < bd) { bd = d; b = e; } } return b; };

    /* ================= 特技移除、說明 ================= */
    const clean = () => { const L = W.LIST.find(x => x.id === 'yari'), B = W.BY.yari;
      for (const o of [L, B]) if (o && o.sk && o.sk.some(s => DROP.has(s.id))) o.sk = o.sk.filter(s => !DROP.has(s.id));
      if (B && B.SK) for (const id of DROP) delete B.SK[id];
      for (const o of [L, B]) if (o && o.sk) for (const s of o.sk) { const v = SKT[s.id]; if (!v) continue; if (s.n !== v[0]) s.n = v[0]; s.d = v[1]; s.d3 = v[2]; s.d5 = v[3]; if (v[4]) { s.d7 = v[4]; s.d10 = v[5]; } }
      const U2 = MV2.U && MV2.U.yari; if (U2) for (const k in SKT) if (U2[k] && U2[k].n !== SKT[k][0]) U2[k].n = SKT[k][0];
      const MD = MV2.D.yari; for (const id in MVD) { if (MD[id] && MD[id].d !== MVD[id]) MD[id].d = MVD[id]; if (B && B.mv) for (const m of B.mv) if (m.id === id && m.d !== MVD[id]) m.d = MVD[id]; } };
    clean(); setInterval(clean, 1000);
    { const s0 = W.slots; W.slots = function () { const sl = s0.apply(this, arguments);
        try { if (sl && W.curId() === 'yari') for (const k of ['A', 'B']) if (sl[k] && DROP.has(sl[k])) { sl[k] = null; const B = W.BY.yari, nx = B.sk.find(s => s.t === '技' && W.lv(s.id) >= 1 && s.id !== sl.A && s.id !== sl.B); if (nx) sl[k] = nx.id; if (G.SAVE && G.SAVE.markDirty) G.SAVE.markDirty(); } } catch (e) { console.warn('yrrw', e); }
        return sl; }; }

    /* ================= 技（G.YFX.RUN 由 116 每格掛上） ================= */
    const R = YF.RUN, OLD_SENSO = R.skill_senso, LV = c => c.a.mvx.lv || 1, MXX = MV2.mx;
    /* 奧義天沼矛：原本槍花繚亂的打法（電光不變）。Lv1＝原 Lv7、Lv3＝原 Lv10（收尾巨雷）、Lv5 傷害 +25% */
    R.ultimate_ryuga = function (c, t) { const m = c.a.mvx, L = m._ul || (m._ul = m.lv || 1); if (t <= 1 && L >= 5 && !m._mu) { m._mu = 1; c.mul *= 1.25; } m.lv = L >= 3 ? 10 : 7; try { return OLD_SENSO.call(this, c, t); } finally { m.lv = L; } };
    /* 一番槍：蓄勢 → 突進（撞到的敵人頂在槍尖一路推）→ 連刺 */
    R.skill_ryusei = function (c, t) { const lv = LV(c), k = c.hh, m = c.a.mvx, n = 3 + (lv >= 3) + (lv >= 5) + (lv >= 10 ? 2 : 0), D = lv >= 3 ? 3.2 : 2.5, t0 = 12, t1 = t0 + 12, ts = t1 + 4;
      if (t === 1) { c.a.T = ts + n * 7 + 18; m.sk = []; m.bt = [[t0, 'pull', 'stab', 'stab', 11]]; for (let i = 0; i < n; i++) m.bt.push([ts + i * 7, 'pull', i % 2 ? 'stab2' : 'stab', 'stab2', i === n - 1 ? 6 : 4]); }
      MXX.beat(c, t, m.bt); if (t >= t0 && t < t1 && (t - t0) % 4 === 0) { MXX.beam(c, 1.9, 0, { w: 0.55, hold: 60 }); NF.cone(H.x + c.f * 1.0 * k, H.y - 0.52 * k, k, c.f, 1.1, 0.5); }   /* 槍尖頂著一道錐形槍芒往前推 */
      if (t < t0 && t % 3 === 0) NF.dust(H.x - c.f * 0.2 * k, H.y, k, 0.35);
      if (t >= t0 && t < t1) { { let st = D / 12;   /* r3.832.0：推不動的（頭目、背後沒路）擋在前面 → 停在槍尖距離（0.95 個身高），不再衝到背後讓連刺落空 */
          for (const e of G.E) { if (!alive(e) || !(e.boss || e.bb || e._yrStop === c.a) || Math.abs(e.y - H.y) > k * 0.6) continue; const gap = (e.x - H.x) * c.f / k; if (gap > 0) st = Math.min(st, Math.max(0, gap - 0.95)); } if (st > 0) c.move(st, 0); } c.inv(4); if (t % 2) c.ghost(8); if (t % 3 === 0) NF.dust(H.x - c.f * 0.3 * k, H.y, k, 0.45);
        for (const e of c.hit({ shape: 'circle', x: H.x + c.f * 0.8 * k, y: H.y, r: 0.75, m: 0.6, lv: 'mid', kind: 'pierce', stun: 70, skip: m.sk })) m.sk.push(e);
        for (const e of m.sk) if (alive(e) && !e.boss && !e.bb) { const tx = H.x + c.f * (0.85 + 0.25 * (e.ratio || 1)) * k; if (SC.walkable(tx, e.y)) e.x = tx; else e._yrStop = c.a; e.y += (H.y - e.y) * 0.25; e.kb = 0; e.stun = Math.max(e.stun || 0, 40); }   /* 頂在槍尖一路推 */
        if (t === t0) stab(c, 1.3, 0, 1.1, { yr: 'S01' }); }
      for (let i = 0; i < n; i++) if (t === ts + i * 7) { const last = i === n - 1, len = last && lv >= 10 ? 3.2 : 2.0, a = last ? 0 : Math.sin(i * 1.9) * 0.12; stab(c, len * 1.1, a, last ? 1.9 : 1.3, last ? {} : { yr: 'S02' }); MXX.beam(c, last ? len + 0.9 : len + 0.3, a, { w: last ? 0.62 : 0.36, hold: last ? 280 : 70 });
        const hs = line(c, { len, ang: a, m: last ? 1.2 : 0.5, lv: last ? 'heavy' : 'light', kb: last ? 2.4 : 0 }); if (last) { stop(6); shake(5); if (lv >= 7) for (const e of hs) NF.fly(e, 1.2, 2.6, c.f); } } };
    /* 槍花繚亂：槍影連擊（只打前方）。Lv3 時間 ×1.5、Lv5 距離 ×1.5、Lv7 前方扇形、Lv10 時間再 ×1.5＋扇形更密＋收尾重刺（r3.609.0） */
    R.skill_senso = function (c, t) { const lv = LV(c), k = c.hh, m = c.a.mvx, Dn = lv >= 10 ? 144 : lv >= 3 ? 96 : 64, len = lv >= 5 ? 3.15 : 2.1;
      const dirs = lv >= 10 ? [0, -0.3, 0.15, -0.15, 0.3] : lv >= 7 ? [0, -0.22, 0.22] : [0], t0 = 8, te = t0 + Dn;
      if (t === 1) { c.a.T = te + (lv >= 10 ? 26 : 14); m.i = 0; const r = unitAct('double_thrust'); if (r) c.a.r = r; }
      if (t < te) c.a.animMs = 150 + ((t * TK * 2.4) % 420);   /* 連刺動作循環 */
      if (t >= t0 && t < te && (t - t0) % 3 === 0) { const a = dirs[m.i++ % dirs.length]; const q = (t - t0) / Dn, sp = 0.05 + 0.24 * q; combo(c, len, a); for (let j = 0; j < (q > 0.5 ? 3 : 2); j++) combo(c, len * rnd(0.72, 1.02), a * (0.6 + 0.4 * q) + rnd(-sp, sp)); if ((t - t0) % 6 === 0) MXX.beam(c, len * rnd(0.9, 1.05), a + rnd(-sp, sp) * 0.6, { w: 0.2 + 0.12 * q, hold: 30, cy: 0.52 + rnd(-0.1, 0.1) });   /* 一大束槍影：由窄變寬、越刺越密 */
        line(c, { len, ang: a, w: 0.45, m: 0.16, lv: 'light' }); if ((t - t0) % 12 === 0) shake(1); }
      if (lv >= 10 && t === te + 6) { c.a.animMs = undefined; MXX.pose(c, 'stab'); stab(c, 4.4, 0, 2.1); MXX.beam(c, 4.8, 0, { w: 0.75, hold: 300 }); line(c, { len: 4.2, m: 1.4, lv: 'heavy', kb: 2.6 }); stop(8); shake(6); } };
    /* 挑月：上挑挑起 → 橫劈擊飛 */
    R.skill_shoryu = function (c, t) { const lv = LV(c), k = c.hh, m = c.a.mvx, hi = lv >= 7, tw = lv >= 3 ? 34 : 26;
      if (t === 1) { c.a.T = tw + 24 + (lv >= 10 ? 18 : 0); m.bt = [[11, 'rise0', 'rise', 'risen', 10]]; if (lv >= 3) m.bt.push([22, 'pull', 'stab', 'stab2', 6]); m.bt.push([tw, 'back', 'side', 'side', 9]); if (lv >= 10) m.bt.push([tw + 16, 'pull', 'stab', 'stab', 10]); } MXX.beat(c, t, m.bt);
      if (t === 11) sweep(c, { a0: 1.15, a1: -1.75, r: 2.3 + lv * 0.03, sq: 1.08, rot: 0, w: 0.72, cy: 0.8, dur: 4, hold: 240 });   /* 一道直立彎月 */
      if (t === 12) { m.up = c.hit({ shape: 'sector', r: 2.0, arc: 1.7, m: 1.1, lv: 'heavy', kind: 'cut', stun: 60 }) || []; for (const e of m.up) KT.lift && KT.lift(e, hi ? 1.6 : 1.1); G.SLASHFX.fxSpr('ng_E3', H.x + c.f * 1.1 * k, H.y - 0.7 * k, { life: 420, s: 0.42, mode: 'lighter', a: 0.9, ink: 0.4 }); shake(3); }
      if (lv >= 3 && t === 22) { stab(c, 2.2, -0.55, 1.5, { yr: 'M06' }); MXX.beam(c, 2.5, -0.55, { w: 0.42, hold: 90 }); line(c, { len: 2.0, ang: -0.55, m: 0.7, lv: 'mid' }); }
      if (t === tw) { sweep(c, { a0: -2.7, a1: 1.05, r: lv >= 5 ? 2.9 : 2.3, sq: 0.36, w: 0.8, dur: 4, hold: 240 }); stop(8); shake(6);
        for (const e of c.hit({ shape: 'sector', r: lv >= 5 ? 2.4 : 1.9, arc: 2.8, m: 1.3, lv: 'heavy', kind: 'cut' }) || []) NF.fly(e, hi ? 1.3 : 0.9, hi ? 3.2 : 2.4, c.f); }
      if (lv >= 10 && t === tw + 16) { stab(c, 3.6, 0, 1.9); MXX.beam(c, 4.0, 0, { w: 0.62, hold: 280 }); stop(5); line(c, { len: 3.4, m: 1.0, lv: 'heavy' }); shake(4); } };
    /* 一文字（取代針山）：瞄準線 → 沿直線貫穿 → 路上依序炸開 */
    R.skill_sorin = function (c, t) { const lv = LV(c), k = c.hh, m = c.a.mvx, D = 4 * (lv >= 3 ? 1.5 : 1);
      if (t === 1) { c.a.T = 66 + (lv >= 10 ? 14 : 0); m.sk = []; m.x0 = H.x; const x0 = H.x, y = H.y - 0.55 * k, f = c.f;
        if (SF.yr && G.KTSLASH !== false && G.YRMESH !== false) SF.yr('S08', x0, y, f, (D + 1.2) * k, 0, { life: 240, dur: 8 }); else G.KF.add(14, 'o', (ctx, u) => { const g = Math.min(1, u / 9); ctx.strokeStyle = 'rgba(250,244,228,' + (u > 10 ? 1 - (u - 10) / 4 : 0.85) + ')'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + f * (D + 1.2) * k * g, y); ctx.stroke(); });   /* r3.741.0 一文字路徑預示：交接 S08（原本白線） */ }
      MXX.beat(c, t, [[14, 'pull', 'stab', 'stab', 13], [40, 'stab2', 'stand', 'stand', 6]]); if (t === 26) { MXX.trail(c, m.x0 - c.f * 0.3 * k, H.x + c.f * 1.4 * k, H.y, { w: 0.5, cy: 0.5, hold: 560 }); stop(4); }   /* 一條橫跨全程的直線槍光，停一拍才炸 */
      if (t >= 14 && t <= 25) { c.move(D / 12, 0); c.inv(6); if (t % 2 === 0) c.ghost(10); if (t === 14) stab(c, 1.6, 0, 1.2, { yr: 'S01' }); if (t % 3 === 0) NF.dust(H.x - c.f * 0.3 * k, H.y, k, 0.4);
        for (const e of c.hit({ shape: 'circle', r: 0.8, m: 1.2, lv: 'mid', kind: 'pierce', skip: m.sk, slow: lv >= 5 ? 40 : 0, stun: 30 }) || []) m.sk.push(e); }
      if (t === 40) { const x1 = H.x, y0 = H.y, n = lv >= 3 ? 7 : 5; for (let i = 0; i < n; i++) { const x = m.x0 + (x1 - m.x0) * (i + 0.6) / n; c.later(i * 4, () => {
            if (lv >= 10) { NF.split(x, y0, k, 1.1); c.hit({ shape: 'circle', x, y: y0, r: 1.0, m: 0.5, lv: 'heavy', kind: 'blunt', launch: 30 }); shake(3); }
            else { G.SLASHFX.fxSpr('ng_E3', x, y0 - 0.5 * k, { life: 380, s: 0.4, mode: 'lighter', a: 0.95, ink: 0.45 }); NF.dust(x, y0, k, 0.6); if (lv >= 7) c.hit({ shape: 'circle', x, y: y0, r: 0.9, m: 0.4, lv: 'mid', kind: 'pierce' }); shake(2); } }); } } };

    /* ================= 招式 ================= */
    const MX = MV2.mx;
    /* 一刺：槍芒（外形不變）＋一道收尖的刺擊光，讓每一刺都看得清楚 */
    const poke = (c, len, ang, big, o) => { stab(c, len, ang, big, o); const k = c.hh, y = H.y - (H.hop || 0) - 0.55 * k, a = ang || 0; if (SF.hasIm('ep_SL6')) G.SLASHFX.fxSpr('ep_SL6', H.x + c.f * (0.35 + len * 0.5) * k * Math.cos(a), y + Math.sin(a) * (0.35 + len * 0.5) * k, { f: c.f, rot: a * c.f, life: 210, s: NF.wide('ep_SL6', (len + 0.2) * k, H.y), sy: 0.9 * (big || 1), sx0: 0.45, sx1: 1.08, mode: 'lighter', a: 0.8, ink: 0.35 }); };
    const RUN = {
      long_pierce(c, t) { swap(c, 'dash_attack'); const s = S0(c), L = lv(), k = c.hh, m = c.a.mvx;
        if (t <= 1 || m.tx === undefined) { const e = nearF(c, 2.8 * (L >= 3 ? 1.3 : 1)); m.tx = e ? e.x - c.f * (1.0 + 0.2 * (e.ratio || 1)) * k : H.x + c.f * 1.6 * k * (L >= 3 ? 1.3 : 1); }
        if (t < s) { const u = 1 / Math.max(1, s - t), nx = H.x + (m.tx - H.x) * u; if ((m.tx - H.x) * c.f > 0 && SC.walkable(nx, H.y)) H.x = nx; if (t % 2) c.ghost(8); }
        if (t === s) { const e = nearF(c, 3.2); let len = 2.2; if (L < 5 && e) len = Math.min(2.4, Math.abs(e.x - H.x) / k + 0.15); else if (L >= 5) len = 3.0; stab(c, len, 0, 1.2, { yr: 'M01' }); line(c, { len, m: 1.2, lv: 'heavy', kb: 2.2 }); NF.dust(H.x, H.y, k, 0.5); } },
      /* 追步連點：往前小跑，邊跑邊快刺；Lv3 五下、Lv5 最後一下必暴 */
      tip_probe(c, t) { const L = lv(), k = c.hh, n = L >= 3 ? 5 : 4, S = 5, g = 5, E = S + (n - 1) * g; if (t === 1) { MX.len(c, E + 14, E + 5); NF.dust(H.x, H.y, k, 0.6); }
        if (t < E) { MX.adv(c, 0.095, 0.95); if (t % 5 === 0) NF.dust(H.x - c.f * 0.3 * k, H.y, k, 0.4); if (t % 4 === 0) c.ghost(7); c.hop(Math.abs(Math.sin(t / 5 * PI)) * 0.05); } else c.hop(0);
        const q = t < S ? 0.1 + t / S * 0.2 : t < E ? 0.32 + ((t - S) % g) / g * 0.25 : 0.4 + (t - E) / 14 * 0.6; c.clip(t < E ? 'tip_probe' : 'thrust', q); c.body(t < E + 3 ? 0.12 : 0);
        for (let i = 0; i < n; i++) if (t === S + i * g) { const last = i === n - 1, a = [-0.07, 0.06, -0.03, 0.08, 0][i]; poke(c, last ? 2.1 : 1.8, last ? 0 : a, last ? 1.1 : 0.9, { yr: last ? 'M01' : i % 2 ? 'S02' : 'M02' }); line(c, { len: last ? 2.1 : 1.8, ang: last ? 0 : a, w: 0.6, m: last ? 0.8 : 0.4, lv: last ? 'mid' : 'light', crit: L >= 5 && last }); if (last) { stop(4); shake(2); } } },
      intercept_thrust(c, t) { swap(c, 'sweep'); const s = S0(c), L = lv(), k = c.hh, m = c.a.mvx;
        if (m.tx === undefined) { const e = nearF(c, L >= 3 ? 3.4 : 2.4); m.tx = e ? e.x - c.f * 0.8 * k : H.x; m.ty = e ? e.y : H.y; }
        if (t < s) { const u = 1 / Math.max(1, s - t), nx = H.x + (m.tx - H.x) * u, ny = H.y + (m.ty - H.y) * u; if (SC.walkable(nx, ny)) { H.x = nx; H.y = ny; } if (t % 2) c.ghost(8); }
        if (t === s) { const R = L >= 5 ? 2.1 : 1.6; sweep(c, { a0: -2.6, a1: 1.0, r: R * 0.95, yrs: 'M03' }); c.hit({ shape: 'sector', r: R, arc: 2.7, m: 1.2, lv: 'heavy', kind: 'cut', kb: 1.4 }); NF.dust(H.x + c.f * 0.6 * k, H.y, k, 0.6); } },
      /* 穿身雙刺：刺一槍，從敵人側邊滑過去，在背後回身再刺；Lv3 背後連刺兩下 */
      double_thrust(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, A = 5, B = 20, C = 27;
        if (t === 1) { MX.len(c, L >= 3 ? 44 : 37, L >= 3 ? 33 : 26); m.g0 = MX.goal(c, { gap: 1.0, D: 0.3, max: 0.7, X: 2.6, Y: 0.9 }); } MX.to(c, t, 1, A - 1, m.g0.x, m.g0.y);
        if (t === A) { poke(c, 2.0, 0, 1, { yr: 'M04' }); line(c, { len: 2.0, w: 0.6, m: 0.8, lv: 'mid', stun: 40 }); stop(3); } if (t === A + 4) { m.g = MX.goal(c, { past: 0.95, D: 1.7, max: 3.0, X: 2.6, Y: 1.0 }); m.y0 = H.y; m.dy = SC.walkable(H.x + c.f * k, H.y + 0.5 * k) ? 1 : -1; }
        if (m.g && t >= A + 4 && t <= B - 4) { MX.to(c, t, A + 4, B - 4, m.g.x, m.g.y); const q = (t - A - 4) / (B - 8 - A), oy = m.dy * Math.sin(q * PI) * 0.4 * k, d = oy - (m.oy || 0); if (SC.walkable(H.x, H.y + d)) { H.y += d; m.oy = oy; } c.inv(2); if (t % 2) c.ghost(9); if (t % 3 === 0) NF.dust(H.x - c.f * 0.3 * k, H.y, k, 0.5); }
        if (t === B - 3) { c.turn(-c.f); NF.dust(H.x, H.y, k, 0.8); } c.body(t < A ? 0.06 : t < B - 3 ? 0.18 : 0.06, 1, t > A + 3 && t < B - 3 ? 0.9 : 1); MX.seg(c, t, [[1, A, 'double_thrust', 0.03, 0.18], [A, A + 4, 'double_thrust', 0.22, 0.32], [A + 4, B - 3, 'slide', 0.2, 0.7], [B - 3, B, 'thrust', 0.15, 0.36], [B, C, 'thrust', 0.42, 0.7], [C, 99, 'thrust', 0.42, 1]]);
        const back = (last) => { poke(c, 2.2, last ? 0 : -0.04, 1.2, { yr: last ? 'M01' : 'M05' }); line(c, { len: 2.2, w: 0.6, m: last && L >= 3 ? 0.9 : 1.1, lv: 'heavy', kb: last && L >= 5 ? 2.4 : 0 }); stop(5); shake(3); }; if (t === B) back(L < 3); if (L >= 3 && t === C) back(1); },
      side_gap(c, t) { const s = S0(c), L = lv(), m = c.a.mvx;
        if (m.dy === undefined) { m.dy = (IN.my || 0) < -0.2 ? -1 : (IN.my || 0) > 0.2 ? 1 : (H.y > (SC.y0 + SC.y1) / 2 ? -1 : 1); if (L >= 5) c.a.T = Math.max(c.a.T, s + 10); }
        if (t < s) { c.move(0.01, m.dy * 0.045); if (L >= 3) c.inv(3); if (t % 2) c.ghost(8); }
        if (t === s) { poke(c, 2.0, 0, 1.1, { yr: 'M05' }); line(c, { len: 2.0, w: 0.7, m: 1.1, lv: 'heavy' }); }
        if (L >= 5 && t === s + 8) { poke(c, 2.0, 0.06, 1, { yr: 'S02' }); line(c, { len: 2.0, w: 0.7, ang: 0.06, m: 0.7, lv: 'mid' }); } },
      /* 挑穗追天：挑起敵人，自己跟著躍上去追刺；Lv5 再一刺把人釘回地面 */
      rising_point(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, U = 8, D = L >= 5 ? 34 : 30, top = L >= 3 ? 1.45 : 1.15;
        if (t === 1) { MX.len(c, D + 8, D + 1); m.g = MX.goal(c, { gap: 0.95, D: 0.5, max: 1.2, X: 2.6, Y: 0.9 }); } MX.to(c, t, 1, U - 2, m.g.x, m.g.y); MX.jump(c, t, U + 1, D, top); if (t > U && t < D && t % 4 === 0) c.ghost(11);
        MX.seg(c, t, [[1, U, 'rising_point', 0.05, 0.36], [U, U + 6, 'rising_point', 0.42, 0.65], [U + 6, U + 10, 'thrust', 0.2, 0.36], [U + 10, D - 6, 'thrust', 0.42, 0.7], [D - 6, D, 'fall', 0.2, 0.5], [D, 99, 'land', 0.1, 1]]); c.body(t < U ? 0.12 : t < U + 7 ? -0.3 : t < D - 6 ? -0.25 : 0, 1, t >= D && t < D + 5 ? 0.88 : 1);
        if (t === U) { poke(c, 2.0, -0.7, 1.15, { yr: 'M01' }); m.up = line(c, { len: 2.0, ang: 0, w: 0.6, m: 0.9, lv: 'heavy', kind: 'cut' }); for (const e of m.up) KT.lift && KT.lift(e, L >= 3 ? 2.0 : 1.4); NF.dust(H.x + c.f * 0.8 * k, H.y, k, 1.0); stop(4); shake(3); }
        const air = (a, len, mm, yr) => { poke(c, len, a, 1.1, { yr }); for (const e of m.up || []) if (alive(e) && Math.abs(e.x - H.x) < 2.8 * k) { G.hitN(c.a, () => G.damageOni(e, mm * c.mul, true, false)); G.VX.impact(e, 'heavy', 'pierce'); } stop(4); shake(3); };
        if (t === U + 10) air(-0.55, 2.0, 0.6, 'M05'); if (L >= 5 && t === U + 18) { air(0.5, 2.0, 0.8, 'M01'); for (const e of m.up || []) if (alive(e)) { e.lzv = -Math.abs(e.lzv || 0) - 26; c.later(4, () => { NF.split(e.x, e.y, K(e.y), 0.9); e.stun = Math.max(e.stun || 0, 40); }); } } if (t === D) { NF.dust(H.x, H.y, k, 1.0); shake(2); } },
      /* 盤槍掃：槍身繞腰轉兩圈往前走，把周圍掃倒 */
      ground_sweep(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, R = L >= 3 ? 2.1 : 1.65, A = 8, B = 19;
        if (t === 1) { MX.len(c, 36, 26); m.f0 = c.f; } if (t < B) { MX.adv(c, 0.055, 0.7); if (t % 4 === 0) NF.dust(H.x, H.y, k, 0.55); } if (t >= A - 2 && t < B + 4 && t % 4 === 0) { m.sf = -(m.sf || m.f0); H.face = m.sf; } if (t === B + 4) c.turn(m.f0);
        const go = (id, mm) => { H.face = m.f0; c.a.face0 = m.f0; sweep(c, { a0: PI, a1: -PI * 1.02, r: L >= 3 ? 1.65 : 1.4, sq: 0.3, cy: 0.35, dur: 7, life: 18, trail: 3.6, yrs: id }); if (G.HIMP) G.HIMP.onSwing(c.a, 0, 'slash'); NF.shockDust(H.x, H.y, k, R / 2.1); for (const e of c.hit({ shape: 'circle', r: R, m: mm, lv: 'mid', kind: 'cut', slow: 40 }) || []) if (L >= 5) { e.stun = Math.max(e.stun || 0, 70); KT.lift && KT.lift(e, 0.25); KT.tag && KT.tag(e, '倒地', '#f3e6c0'); } stop(3); shake(3); };
        if (t === A) go('M07', 0.75); if (t === B) go('A09', 0.85); MX.seg(c, t, [[1, A, 'ground_sweep', 0.05, 0.36], [A, B, 'ground_sweep', 0.42, 0.58], [B, 99, 'ground_sweep', 0.46, 1]]); c.body(t < B ? 0.06 : 0, 1, t < B + 4 ? 0.95 : 1); },
      /* 天墜石突：撐竿躍上高空，槍尾朝下砸進地面；Lv5 落地震波擊退四周 */
      shaft_break(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, U = 6, D = 28;
        if (t === 1) { MX.len(c, L >= 5 ? 48 : 42, L >= 5 ? 38 : 33); m.g = MX.goal(c, { gap: 0.4, D: 1.3, max: 2.4, X: 3.2, Y: 1.0 }); if (G.FXREAD && G.FXREAD.landPrev) G.FXREAD.landPrev(m.g.x + c.f * 0.4 * k, m.g.y, D); } if (t === U - 1) { NF.dust(H.x + c.f * 0.4 * k, H.y, k, 1.2); NF.split(H.x + c.f * 0.4 * k, H.y, k, 0.5); }
        MX.to(c, t, U, D - 3, m.g.x, m.g.y); MX.jump(c, t, U, D, 2.0); if (t > U && t < D - 4) { c.inv(2); if (t % 4 === 0) c.ghost(12); }
        MX.seg(c, t, [[1, U, 'shaft_break', 0.03, 0.15], [U, U + 8, 'jump_start', 0.7, 1], [U + 8, D - 3, 'shaft_break', 0.12, 0.34], [D - 3, D, 'shaft_break', 0.36, 0.44], [D, 99, 'shaft_break', 0.5, 1]]); c.body(t < U ? 0.15 : t < U + 9 ? -0.35 : t < D - 3 ? -0.1 : t < D + 4 ? 0.1 : 0, 1, t >= D && t < D + 8 ? 0.84 : 1);
        if (t === D) { const x = H.x + c.f * 0.4 * k, y = H.y; m.p = [x, y]; NF.bash(x, y, k, c.f, 1.4, 0.15); NF.split(x, y, k, 1.55); NF.heave(x, y, k, 0.75); NF.impact(x, y, k, 1.2); stop(9); shake(8); c.hit({ shape: 'circle', x, y, r: 1.4, m: 1.7, lv: 'heavy', kind: 'blunt', def: L >= 3 ? 40 : 20 }); }
        if (L >= 5 && t === D + 6) { const [x, y] = m.p; NF.shockDust(x, y, k, 1.5); NF.chips(x, y, k, 1.3); shake(5); for (const e of c.hit({ shape: 'circle', x, y, r: 2.1, m: 0.7, lv: 'heavy', kind: 'blunt' }) || []) e.kb = Math.sign(e.x - x || c.f) * 2.6 * K(e.y) / 6 / (e.ratio || 1); } },
      /* 回馬槍：轉身假退兩步，猛然回身一記長刺貫穿整排；Lv3 假退時不會被打斷、Lv5 刺兩次 */
      focused_point(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, B = 15, C = 20, E2 = C + 11, big = 4.2;
        if (t === 1) { MX.len(c, L >= 5 ? 56 : 44, L >= 5 ? 45 : 34); m.f0 = c.f; const e = MX.tgt(c, 4.5, 1.2, 0.3); m.ty = e ? e.y : H.y; c.turn(-m.f0); } if (t < C && L >= 3) G.BUFF.add('armor', 1, 4);
        if (t >= 2 && t < B - 2) { c.move(0.095, 0); c.hop(Math.abs(Math.sin((t - 2) / 5.5 * PI)) * 0.08); if (t === 7 || t === 12) NF.dust(H.x, H.y, k, 0.7); } if (t === B - 2) c.hop(0); if (t === B) { c.turn(m.f0); NF.dust(H.x, H.y, k, 1.1); G.KF.mine(() => G.KF.light(H.x, H.y, 0.9, 12, 0.5, 0.5)); }
        MX.lane(c, t, B, C - 1, m.ty); MX.seg(c, t, [[1, B - 2, 'run', 0.05, 0.75], [B - 2, B, 'slide', 0.3, 0.5], [B, C, 'focused_point', 0.12, 0.36], [C, L >= 5 ? E2 - 4 : 99, 'focused_point', 0.42, L >= 5 ? 0.62 : 1], [E2 - 4, E2, 'thrust', 0.15, 0.36], [E2, 99, 'thrust', 0.42, 1]]); c.body(t < B ? 0.16 : t < C ? -0.16 : t < C + 8 ? 0.16 : 0, t >= C && t < C + 5 ? 1.05 : 1, 1);
        const go = (mm, a, last) => { if (last < 2) { const e = MX.tgt(c, 3.2, 1.0, 0), room = e ? Math.max(0, (e.x - H.x) * c.f / k - 0.9) : 1.1; for (let j = 1; j <= 4; j++) c.later(j, () => c.move(Math.min(1.1, room) / 4, 0)); } poke(c, big, a, 1.5, { yr: 'M01' }); NF.cone(H.x + c.f * 1.5 * k, H.y - 0.55 * k, k, c.f, 1, 0.4); const hs = line(c, { len: big, ang: a, w: 0.8, m: mm, lv: 'heavy' }); if (last) for (const e of hs) NF.fly(e, 1.2, 3.0, c.f); NF.dust(H.x, H.y, k, 1.2); stop(9); shake(7); };
        if (t === C) go(2.4, 0, L < 5 ? 1 : 0); if (L >= 5 && t === E2) go(1.5, 0.03, 2); },
      pulling_retreat(c, t) { swap(c, 'backstep'); const s = S0(c), L = lv(), k = c.hh;
        if (t === s) { const len = L >= 3 ? 3.4 : 2.3; poke(c, len, 0, 1, { yr: 'A04' }); const hs = line(c, { len, w: 0.5, m: 1.0, lv: 'mid', stun: L >= 5 ? 60 : 20 }), f = c.f, x0 = H.x;
          for (const e of hs) { if (e.boss || e.bb) continue; for (let j = 1; j <= 8; j++) c.later(j, () => { if (!alive(e)) return; const tx = H.x + f * 0.75 * k; if (SC.walkable(e.x + (tx - e.x) * 0.35, e.y)) e.x += (tx - e.x) * 0.35; e.y += (H.y - e.y) * 0.3; e.kb = 0; }); }
          for (let j = 1; j <= 6; j++) c.later(j, () => { const nx = H.x - f * 0.5 * k / 6; if (SC.walkable(nx, H.y)) H.x = nx; }); if (L >= 5) for (const e of hs) KT.tag && KT.tag(e, '暈', '#f3e6c0'); } },
      /* 撐竿越：插槍撐竿，從敵人頭頂飛過去，落地回身一刺；Lv5 再補一槍 */
      fixed_line(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, U = 6, D = 26, S = D + 6, S2 = S + 8;
        if (t === 1) { MX.len(c, L >= 5 ? S2 + 14 : S + 14, L >= 5 ? S2 + 5 : S + 5); m.g = MX.goal(c, { past: 0.95, D: 2.0, max: 3.4, X: 3.0, Y: 1.0 }); if (L >= 3) { G.BUFF.add('dr', 15, 1800); tag('減傷 +15%'); } } if (t === U - 1) { NF.dust(H.x + c.f * 0.4 * k, H.y, k, 1.2); NF.split(H.x + c.f * 0.45 * k, H.y, k, 0.55); shake(2); }
        MX.to(c, t, U, D - 1, m.g.x, m.g.y, 1); MX.jump(c, t, U, D, 1.75); if (t > U && t < D) { c.inv(2); if (t % 3 === 0) c.ghost(12); } if (t === D) { NF.dust(H.x, H.y, k, 1.1); shake(3); } if (t === D + 2) c.turn(m.g.e ? Math.sign(m.g.e.x - H.x) || -c.f : c.f);
        const q = MX.cl((t - U) / (D - U)); c.body(t < U ? 0.12 : t < D ? -0.5 + q * 0.8 - Math.sin(q * PI) * 0.6 : t < S ? 0 : 0.1, 1, t >= D && t < D + 5 ? 0.86 : 1); MX.seg(c, t, [[1, U, 'fixed_line', 0.1, 0.4], [U, D - 4, 'jump_start', 0.7, 1], [D - 4, D, 'fall', 0.2, 0.5], [D, S - 3, 'land', 0.2, 0.7], [S - 3, S, 'thrust', 0.2, 0.36], [S, L >= 5 ? S2 - 3 : 99, 'thrust', 0.42, L >= 5 ? 0.6 : 1], [S2 - 3, S2, 'thrust', 0.3, 0.38], [S2, 99, 'thrust', 0.42, 1]]);
        const go = (yr, mm, last) => { poke(c, 2.4, 0, 1.2, { yr }); line(c, { len: 2.4, w: 0.6, m: mm, lv: 'heavy', kb: last ? 1.6 : 0 }); stop(6); shake(4); }; if (t === S) go('M01', 1.8, L < 5); if (L >= 5 && t === S2) go('M04', 1.0, 1); } };

for (const id of ['tip_probe', 'double_thrust', 'rising_point', 'ground_sweep', 'shaft_break', 'focused_point', 'fixed_line']) RUN[id] = MX.from1(RUN[id]);   /* 第 1 格才開始動 */
        /* 柄返（唯一反擊）：前 16 格槍桿頂出去接招，接到就滑到側面迴旋一掃；沒接到也會掃出去 */
    const SG = MX.from1(function (c, t) { const m = c.a.mvx, L = lv(), k = c.hh, R = L >= 3 ? 2.15 : 1.7; m.t = t; if (t === 1) { MX.len(c, 36, 26, 0); NF.dust(H.x, H.y, k, 0.5); }
      if (m.ctr) { const u = t - m.c0; if (u === 1) { NF.bash(H.x + c.f * 0.6 * k, H.y, k, c.f, 1.1); m.y1 = MX.okY(H.y, (SC.walkable(H.x, H.y + 0.6 * k) ? 1 : -1) * 0.5 * k); } if (u >= 1) MX.lane(c, u, 1, 6, m.y1); MX.go(c, u, 1, 6, 0.4); if (u < 7 && u % 2) c.ghost(9); MX.seg(c, u, [[0, 7, 'counter', 0.15, 0.4], [7, 99, 'ground_sweep', 0.44, 1]]);
        if (u === 7) { sweep(c, { a0: PI, a1: -PI * 1.02, r: L >= 3 ? 1.65 : 1.4, sq: 0.38, dur: 6, life: 18, trail: 3.6, yrs: 'A09' }); if (G.HIMP) G.HIMP.onSwing(c.a, 0, 'slash'); NF.shockDust(H.x, H.y, k, R / 1.7); for (const e of c.hit({ shape: 'circle', r: R, m: 2.6, lv: 'heavy', kind: 'cut', stun: 30 }) || []) e.kb = Math.sign(e.x - H.x || c.f) * 2.6 * K(e.y) / 6 / (e.ratio || 1); stop(9); shake(6); } return; }
      if (t === 17) { c.a.kind = 'skill'; H.st = 'skill'; H.guard = false; m.g = MX.goal(c, { gap: 0.8, D: 0.4, max: 1.1, X: 2.8, Y: 1.0 }); } MX.go(c, t, 2, 8, 0.25); if (m.g) MX.to(c, t, 17, 20, m.g.x, m.g.y); MX.seg(c, t, [[1, 17, 'shaft_gate', 0.08, 0.4], [17, 21, 'sweep', 0.2, 0.4], [21, 99, 'sweep', 0.45, 1]]); c.body(t < 9 ? 0.1 : 0);
      if (t === 21) { sweep(c, { a0: -2.6, a1: 1.0, r: 1.6, yrs: 'M03' }); if (G.HIMP) G.HIMP.onSwing(c.a, 0, 'slash'); c.hit({ shape: 'sector', r: 1.8, arc: 2.7, m: 1.4, lv: 'heavy', kind: 'cut', kb: 1.2 }); NF.dust(H.x + c.f * 0.7 * k, H.y, k, 0.8); stop(4); shake(3); } });
    const SGC = function (c, e) { const m = c.a.mvx; if (m.ctr || (m.t || 0) > 16) return; m.ctr = 1; m.c0 = m.t || 1; c.a.T = m.c0 + 32; if (c.a.c) c.a.c.cx = [m.c0 + 21, m.c0 + 21]; MX.keep(c, m.c0 + 14); c.inv(22); if (e) c.turn(Math.sign(e.x - H.x) || c.f); if (lv() >= 5) { const d = G.RPG.d(); if (d) d.qi = Math.min(100, (d.qi || 0) + 10); tag('氣力 +10'); } G.KF.mine(() => G.KF.light(H.x, H.y, 1.1, 14, 0.55, 0.6)); KT.tag && KT.tag(e, '擋', '#f3e6c0'); };
    /* 秘傳（不含奧義）：169 的雷槍氣（紫色電光）改成新刺擊元件，秘傳不帶屬性 */
    { const hdOn = () => { const A = H.act; return W.curId() === 'yari' && A && A.mvx && A.mvx.hd && SF.ready(); }, Y = YF;
      const wrap = (name, alt) => { const f0 = Y[name]; if (typeof f0 !== 'function') return; Y[name] = function () { if (hdOn()) { try { return alt.apply(this, arguments); } catch (e) { } } return f0.apply(this, arguments); }; };
      const yid = len => len < 2.2 ? 'M02' : len < 3.5 ? 'M04' : 'P05';   /* r3.741.0 秘傳刺光：依長度取交接圖（點星／雙穗／御手杵） */
      wrap('thrust', o => { const f = o.face || o.f || 1, k = K(o.y), big = o.big || 1; SF.stab('ng_C1', o.x + f * 0.1 * k, o.y - (o.cy || 0.55) * k, f, (o.len || 1.8) * k * 0.95, o.ang || 0, { big: 1.1 * big, life: 320, yr: yid(o.len || 1.8) }); });
      wrap('pierce', (x, y, f, ang, big) => { SF.fxSpr('ng_E3', x, y, { life: 320, s: 0.35 * (big || 1), mode: 'lighter', a: 0.95, ink: 0.4 }); });
      wrap('spark', (x, y) => { SF.fxSpr('ng_E3', x, y, { life: 300, s: 0.3, mode: 'lighter', a: 0.9, ink: 0.35 }); });
      wrap('rise', (x, y, d, s2) => { const k = K(y); SF.stab('ng_C1', x, y, 1, 2.6 * k * (s2 || 1), -PI / 2, { big: 1.2, life: 360 }); });
      wrap('strike', (x, y, k) => { SF.stab('ng_C1', x, y - 4.5 * k, 1, 4.4 * k, PI / 2, { big: 1.3, life: 300, noFx: 1 }); SF.fxSpr('ng_E3', x, y - 0.3 * k, { life: 360, s: 0.45, mode: 'lighter', a: 0.95, ink: 0.4 }); NF.dust(x, y, k, 0.8); });
      wrap('held', () => null); wrap('guard', () => null); wrap('tb', () => null);
      const VT = G.VX.thrust; G.VX.thrust = function (o) { const mv = o && H.act && H.act.mvx && !H.act.mvx.norm && W.curId() === 'yari';   /* 招式命中後的追擊刺（點星）也走新刀光，不再是固定紫色的舊雷槍 */
        if ((hdOn() || mv) && o) { try { const f = o.face || o.f || 1, k = K(o.y), big = o.big || 1; SF.stab('ng_C1', o.x + f * 0.1 * k, o.y - (o.cy || 0.55) * k, f, (o.len || 1.8) * k, o.ang || 0, { big: 1.1 * big, life: Math.max(240, (o.life || 10) * 30), yr: yid(o.len || 1.8) }); return null; } catch (e) { } }
        const A = H.act; if (o && A && W.curId() === 'yari' && A.kind === 'ult' && SF.yr && G.KTSLASH !== false && G.YRMESH !== false) { try { A._yrn = (A._yrn || 0) + 1; const f = o.face || o.f || 1, k = K(o.y); A._ndk = 1; SF.stab('ng_C1', o.x + f * 0.1 * k, o.y - (o.cy || 0.55) * k, f, (o.len || 1.8) * k, o.ang || 0, { big: o.big || 1, life: Math.max(240, (o.life || 10) * 30), yr: A._yrn % 10 === 0 ? 'U05' : 'U04' }); return null; } catch (e) { } }   /* r3.741.0 奧義天沼矛：前九刺 U04、第十刺 U05 */
        return VT.apply(this, arguments); }; }
    G.YRW = Object.assign({ fixed_line: 1, shaft_gate: 1 }, RUN);
    const apply = () => { const D = MV2.D && MV2.D.yari; if (!D) return; for (const id in RUN) if (D[id] && D[id].run !== RUN[id]) D[id].run = RUN[id];
      { const d = D.fixed_line; if (d && (d.counter || d.kind)) { delete d.counter; d.kind = undefined; } }   /* 撐竿越已改成攻擊招，不留架勢 */
      const h = D.shaft_gate; if (h && h.run !== SG) { h.run = SG; h.counter = SGC; h.kind = 'guard'; } };
    apply(); { const hs1 = G.heroStep; G.heroStep = function () { if (W.curId() === 'yari') try { apply(); } catch (e) { } return hs1.apply(this, arguments); }; }
  }
  boot();
})();
