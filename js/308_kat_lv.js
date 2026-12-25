/* ==========================================================================
 * 神諭之地 重製版 — 308_kat_lv.js
 * Version : r3.848.0  (2026-12-26)　身法改 8 系 27 招、身法天賦 7 項重做、劍聖判定補上；第一章加 5 種小型怪與等級調整；33 段任務開場；修幻步三閃飛到地圖邊、招式衝出邊界、合戰大將不下令
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.836.0  (2026-12-24)　近戰 48 招重做 31 招（打刀 7、野太刀 7、薙刀 9、槍 8：走位、躍起、翻滾、地裂掀岩、踢擊，每把只留一招反擊）；前一招殘留的火焰、延遲爆裂不再打斷下一招；野太刀火焰跟屬性變色；長虹突貫沿路貫穿的敵人一起炸開；秘傳提示與招式名稱更新
 * 舊版    : r3.738.0  (2026-12-13)　打刀刀光重寫：還原到換包前，交接元件改照交接表原圖顯示（不變形、寬×1.2且不超過普攻、照表不透明度與格數），上色照普攻（墨底＋屬性漸層＋乾筆墨紋＋亮芯）；各招在原呼叫處直接換交接元件；白色動作圖斬擊（03／207）兩個出口都擋；分支提示光跟屬性色；舊檔備份 js/_off/bak_r3737
 * 舊版    : r3.605.0  (2026-12-09)　打刀／野太刀刀光：每刀間距（打刀短、野太刀長）、一刀一刀收、每刀輕微變化、迴旋不在腳下
 * 舊版    : r3.527.0  (2026-12-08)　新增。打刀招式補上招式 Lv3／Lv5 效果與說明（原本只有踏步引刃、斜線截路、交鋒返脈有）：
 *           低探、挑刃散勢、回身分月、弧步、返織、落斬收勢、離刃、納刀退、見切；踏步引刃補 Lv5。
 *           做法：保留原本的招式（109／305），在出手格前後追加效果；每格對照，被換掉就寫回。
 * 依賴    : 109_katana（G.KT.ST）、305_kat_rework、304_slashfx（刀光走 KF.smear → 新刀光）、306（G.NDFX 揚塵／震飛）
 * ========================================================================== */
'use strict';
(function () {
  const MVD = {
    step_cut: '踏步突進橫斬，拉近距離；招式 Lv3 反手再橫斬一刀、Lv5 突進距離 +50%',
    low_probe: '壓低身子從敵人腳邊滑過，沿路斬腿，緩速 40%；招式 Lv3 滑得更遠、Lv5 斬中的敵人暈眩 1 秒',
    rising_disrupt: '貼近後旋身上挑，跟敵人一起躍上半空（接「落月斬」可把空中的敵人砸回地面）；招式 Lv3 挑得更高、Lv5 空中追加一斬',
    turning_sweep: '踏步斬前方，再踏一步轉身斬身後；招式 Lv3 範圍 +30%、Lv5 回頭多斬一刀',
    arc_step: '弧線繞到敵人背後再斬，背擊必定會心；招式 Lv3 背擊後敵人暈眩 1 秒、Lv5 背擊後追加一刀',
    return_weave: '斬著穿過敵人，回身再斬著穿回來，第二斬破防 15%；招式 Lv3 破防提高到 30%、Lv5 追加第三斬並擊退',
    downward_finish: '躍過敵人頭頂，轉身劈落，打中暈眩；空中的敵人必定會心並被砸回地面；招式 Lv3 落地震波打四周、Lv5 震波把敵人震飛',
    leaving_cut: '斬完立刻後退，0.4 秒後原地月牙爆裂；招式 Lv3 爆裂範圍 +50%、Lv5 再爆裂一次',
    sheathed_retreat: '左、右、正面各閃一次，各斬一刀；下一擊必暴；招式 Lv3 閃身時無敵、Lv5 最後放出一道斬風波',
    blade_receive: '踹開敵人，借力往後空翻，落地揮出斬風波追過去；招式 Lv3 發動時減傷 +15%（30 秒）、Lv5 斬風波變兩道',
    open_guard: '看穿出手：架起後 0.25 秒內被打→瞬間繞到敵人背後，必暴一刀並擊暈 1 秒；太晚才被打→一般反擊；沒被打→收架補斬；招式 Lv3 看穿的時間放寬到 0.4 秒、Lv5 看穿後再追加一刀' };
  function boot() { const MV2 = G.MV2, KT = G.KT, W = G.WPN, NF = G.NDFX; if (!MV2 || !MV2.D || !MV2.D.katana || !KT || !KT.ST || !G.KF || !G.KF.smear || !W || !W.BY || !W.BY.katana || !NF || !NF.fly) return setTimeout(boot, 80);
    const H = G.H, SC = G.SC, HH = () => G.HERO_H, S = y => SC.depth(y), K = y => HH() * S(y), lv = () => (W.mvLv ? W.mvLv() : 1), ST = c => KT.ST(c), PI = Math.PI;
    const alive = e => e && e.st !== 'dead' && e.hp > 0, stop = n => { G.hitstop = Math.max(G.hitstop || 0, n); }, shake = n => { SC.shake = Math.max(SC.shake || 0, n); };
    const sw = (c, o) => { const O = Object.assign({ r: 1.3, w: 0.34, sq: 0.32, sw: 4, life: 13, a0: -2.6, a1: 1.0, trail: 2.4, hf: 0, lv: 'mid', arc: 2.6 }, o);
      if (O.kt && KT.on && KT.on()) KT.kts(O.kt, H.x, H.y, O.ktf || c.f); else G.KF.smear({ x: H.x, y: H.y, cy: 0.55, f: c.f, r: O.r, sq: O.sq, rot: O.rot || 0, a0: O.a0, a1: O.a1, w: O.w * 1.2, dur: Math.max(3, O.sw), life: O.life + 4, trail: O.trail, tier: O.lv === 'heavy' ? 1 : 0, lit: 1 });   /* r3.738.0：o.kt＝打刀交接元件 */
      return c.slash(Object.assign({}, O, { life: 0, shat: 0 })) || []; };
    const kton = () => !!(KT.on && KT.on());
    const FX = (img, x, y, o) => G.SLASHFX && G.SLASHFX.fxSpr && G.SLASHFX.fxSpr(img, x, y, o);
    const S0 = c => { const m = c.a.mvx; if (m._s0 === undefined) m._s0 = ST(c); return m._s0; };
    /* ================= 重做的 7 招（r3.836.0）：每招都有身法；刀光用原本的交接外形，只換擺放位置 ================= */
    const MX = MV2.mx, TAU = PI * 2, FXS = (img, x, y, o) => G.SLASHFX.fxSpr(img, x, y, o);
    /* 一刀：刀光（id＝交接外形）＋判定；空中出刀跟著人的高度 */
    const cut = (c, id, h, f) => { f = f || c.f; const y = H.y - (H.hop || 0); if (kton()) KT.kts(id, H.x, y, f); else G.KF.smear({ x: H.x, y, cy: 0.55, f, r: 1.3, sq: 0.4, rot: 0, a0: -2.6, a1: 1.0, w: 0.4, dur: 4, life: 17, trail: 2.4, tier: 1, lit: 1 });
      if (G.HIMP) G.HIMP.onSwing(c.a, 0, 'slash'); return h ? c.hit(Object.assign({ shape: 'sector', r: 1.5, arc: 2.6, m: 1.0, lv: 'mid', kind: 'cut', face: f, kbDir: f }, h)) || [] : []; };
    const trail = (c, t, n, s) => { if (t % n === 0) NF.dust(H.x - c.f * 0.3 * c.hh, H.y, c.hh, s || 0.45); };
    /* 往前推出去的斬風波（貼地）：外形用打刀的地面斬風 */
    const wave = (c, f, len, h) => { const k = c.hh, x0 = H.x, y = H.y, n = Math.max(1, Math.round(len / 1.25)); for (let i = 0; i < n; i++) c.later(i * 3, () => { const x = x0 + f * (0.1 + i * 1.15) * k; if (kton()) KT.kts('M03', x, y, f); else FXS('ng_D1', x, y - 0.04 * k, { f, life: 420, s: 0.6, sy: 0.75, sx0: 0.35, sx1: 1.25, ax: 0, mode: 'lighter', a: 0.9, ink: 0.5 }); NF.dust(x + f * 0.8 * k, y, k, 0.5); });
      return c.hit(Object.assign({ shape: 'line', x: x0, y, len, w: 0.5, m: 1.0, lv: 'mid', kind: 'cut', face: f, kbDir: f }, h)) || []; };
    const RUN = {
      /* 潛身斬：壓低從敵人腳邊滑過去，沿路斬腿，滑到身後回身 */
      low_probe(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, A = 13;
        if (t === 1) { MX.len(c, 28, 19); m.g = MX.goal(c, { past: L >= 3 ? 1.2 : 0.75, D: L >= 3 ? 2.85 : 1.9, max: L >= 3 ? 3.9 : 2.6, X: L >= 3 ? 3.4 : 2.4, Y: 0.9 }); m.sk = []; NF.dust(H.x, H.y, k, 0.9); }
        MX.seg(c, t, [[1, 4, 'low_probe', 0.1, 0.3], [4, A + 1, 'slide', 0.2, 0.75], [A + 1, 99, 'low_probe', 0.5, 1]]); MX.to(c, t, 2, A, m.g.x, m.g.y);
        if (t <= A) { c.body(0.1, 1.05, 0.8); c.inv(2); trail(c, t, 2, 0.45); if (t % 3 === 0) c.ghost(10); if (t >= 4) for (const e of c.hit({ shape: 'circle', r: 0.85, m: 1.0, lv: 'mid', kind: 'cut', slow: 40, stun: L >= 5 ? 60 : 0, skip: m.sk }) || []) { m.sk.push(e); NF.dust(e.x, e.y, K(e.y), 0.6); KT.tag && KT.tag(e, L >= 5 ? '暈' : '緩速', '#9fd0ff'); } } else c.body(0);
        if (t === 4) cut(c, 'M03'); if (t === 8) cut(c, 'M06'); if (t === A + 2) { NF.dust(H.x, H.y, k, 0.8); MX.face(c, m.g.e); } },
      /* 昇月斬：貼近旋身上挑，自己跟敵人一起騰空；Lv5 空中再劈一刀 */
      rising_disrupt(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, U = 7, top = L >= 3 ? 1.2 : 0.95, D = L >= 3 ? 27 : 25;
        if (t === 1) { MX.len(c, D + 8, D + 1); m.g = MX.goal(c, { gap: 0.5, D: 0.7, max: 1.3, X: 2.2, Y: 0.8 }); }
        MX.to(c, t, 1, U - 1, m.g.x, m.g.y); MX.jump(c, t, U, D, top);
        MX.seg(c, t, [[1, U, 'rising_disrupt', 0.08, 0.36], [U, U + 8, 'rising_disrupt', 0.42, 0.72], [U + 8, D - 6, 'air', 0.2, 0.6], [D - 6, D, 'fall', 0.2, 0.5], [D, 99, 'land', 0.1, 1]]);
        c.body(t < U ? 0.14 : t < U + 8 ? -0.2 : t < D ? -0.2 * (1 - (t - U - 8) / (D - U - 8)) : 0, 1, t < U ? 0.94 : t >= D && t < D + 5 ? 0.88 : 1);
        if (t === U) { m.up = cut(c, 'M04', { r: 1.5, arc: 2.4, m: 1.2, lv: 'heavy' }); for (const e of m.up) KT.lift && KT.lift(e, L >= 3 ? 1.9 : 1.3); NF.dust(H.x, H.y, k, 1.1); stop(4); shake(3); } if (t === U + 3 || t === U + 6) c.ghost(12);
        if (L >= 5 && t === U + 11) { c.clip('attack_2', 0.5); cut(c, 'A07', { r: 1.6, arc: 2.6, m: 1.1, lv: 'heavy' }); stop(5); shake(3); }
        if (t === D) { NF.dust(H.x, H.y, k, 1.0); shake(2); } },
      /* 旋步分月：踏步斬前方，再踏一步轉身斬身後；Lv5 回頭再補一刀 */
      turning_sweep(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, R = L >= 3 ? 1.95 : 1.5, A = 8, B = 18, C = 28;
        if (t === 1) { MX.len(c, L >= 5 ? 40 : 30, L >= 5 ? 32 : 22); m.f0 = c.f; m.g = MX.goal(c, { gap: 0.5, D: 0.75, max: 1.4, X: 2.6, Y: 0.9 }); NF.dust(H.x, H.y, k, 0.6); }
        MX.to(c, t, 1, A - 1, m.g.x, m.g.y); if (t === A + 1) m.g2 = MX.goal(c, { past: 0.3, D: 0.6, max: 1.3, X: 1.6, Y: 0.8 }); if (m.g2) MX.to(c, t, A + 1, B - 3, m.g2.x, m.g2.y);
        MX.seg(c, t, [[1, A, 'turning_sweep', 0.05, 0.36], [A, A + 5, 'turning_sweep', 0.42, 0.6], [A + 5, B, 'attack_2', 0.1, 0.4], [B, L >= 5 ? C - 4 : 99, 'attack_2', 0.45, 1], [C - 4, C, 'attack_1', 0.1, 0.4], [C, 99, 'attack_1', 0.45, 1]]);
        if (t === A) { cut(c, 'M01', { r: R, arc: 2.6, m: 1.0 }); NF.dust(H.x + c.f * 0.6 * k, H.y, k, 0.6); stop(3); } if (t > A && t < B - 2 && t % 3 === 0) c.ghost(8);
        if (t === B - 3) c.turn(-m.f0); if (t === B) { cut(c, 'M02', { r: R, arc: 2.8, m: 1.2, lv: 'heavy', kb: 0.6 }); NF.dust(H.x + c.f * 0.6 * k, H.y, k, 0.8); stop(4); shake(3); }
        if (L >= 5 && t === C - 3) c.turn(m.f0); if (L >= 5 && t === C) { cut(c, 'A09', { r: R, arc: 2.8, m: 1.1, lv: 'heavy' }); stop(5); shake(3); }
        c.body(t < A ? 0.08 : t < B - 3 ? 0.05 : 0); },
      /* 交錯返織：斬著穿過敵人，回身再斬著穿回來，兩刀交叉；Lv5 站定補第三刀 */
      return_weave(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, df = L >= 3 ? 30 : 15;
        if (t === 1) { MX.len(c, L >= 5 ? 42 : 31, L >= 5 ? 33 : 23); m.f0 = c.f; m.g = MX.goal(c, { past: 0.8, D: 1.6, max: 2.6, X: 2.4, Y: 0.9 }); }
        MX.to(c, t, 3, 9, m.g.x, m.g.y); if (t === 12) { c.turn(-m.f0); m.g2 = MX.goal(c, { past: 0.8, D: 1.6, max: 2.6, X: 2.4, Y: 0.9 }); } if (m.g2) MX.to(c, t, 14, 20, m.g2.x, m.g2.y);
        MX.seg(c, t, [[1, 5, 'return_weave', 0.02, 0.2], [5, 12, 'return_weave', 0.25, 0.42], [12, 16, 'return_weave', 0.45, 0.55], [16, 26, 'return_weave', 0.6, 0.85], [26, 99, 'attack_3', 0.2, 1]]);
        if (t >= 3 && t <= 9 || t >= 14 && t <= 20) { c.body(0.16); c.inv(2); if (t % 2) c.ghost(9); trail(c, t, 3, 0.4); } else c.body(0);
        if (t === 2) { cut(c, 'M07', { shape: 'line', len: 1.9, w: 0.7, back: 0.3, m: 0.9 }); stop(3); } if (t === 13) { cut(c, 'M09', { shape: 'line', len: 1.9, w: 0.7, back: 0.3, m: 1.1, lv: 'heavy', def: df }); stop(5); shake(3); }
        if (t === 23) { const e = m.g.e || m.g2.e; if (alive(e)) MX.face(c, e); else c.turn(m.f0); }
        if (L >= 5 && t === 31) { cut(c, 'A09', { r: 1.6, m: 1.3, lv: 'heavy', kb: 2.4 }); NF.dust(H.x + c.f * 0.8 * k, H.y, k, 0.9); stop(6); shake(4); } },
      /* 落月斬：躍過敵人頭頂，空中轉身劈落；空中的敵人被砸回地面 */
      downward_finish(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, U = 5, D = 23;
        if (t === 1) { MX.len(c, L >= 3 ? 44 : 38, L >= 3 ? 35 : 30); m.f0 = c.f; m.g = MX.goal(c, { past: 0.55, D: 1.3, max: 2.9, X: 2.8, Y: 0.9 }); NF.dust(H.x, H.y, k, 1.0); }
        MX.to(c, t, U, D - 1, m.g.x, m.g.y, 1); MX.jump(c, t, U, D, 1.55); if (t > U && t < D - 3) { c.inv(2); if (t % 4 === 0) c.ghost(12); }
        if (t === 14 && m.g.e) c.turn(Math.sign(m.g.e.x - m.g.x) || c.f);   /* 越過頭頂：轉身面向敵人再劈 */
        MX.seg(c, t, [[1, U, 'jump_start', 0.1, 0.7], [U, 12, 'jump_start', 0.8, 1], [12, D - 3, 'downward_finish', 0.1, 0.34], [D - 3, 99, 'downward_finish', 0.42, 1]]);
        c.body(t < U ? 0 : t < 12 ? 0.12 : t < D - 3 ? -0.22 : t < D + 2 ? 0.2 : 0, 1, t < U ? 0.88 : t >= D && t < D + 6 ? 0.88 : 1);
        if (t === D - 2) cut(c, 'M07');
        if (t === D) { const x = H.x + c.f * 0.75 * k, y = H.y; NF.split(x, y, k, 1.25); NF.shockDust(x, y, k, 0.7); NF.impact(x, y, k, 0.9); stop(8); shake(6); const air = G.E.filter(e => alive(e) && (e.lz || 0) > 4), h = { shape: 'circle', x, y, r: 1.25, m: 1.7, lv: 'heavy', kind: 'cut', stun: 45, crit: !!c.fin, def: c.fin ? 15 : undefined };
          c.hit(Object.assign({}, h, { crit: true, skip: G.E.filter(e => !air.includes(e)) })); c.hit(Object.assign({}, h, { skip: air })); m.p = [x, y]; }
        if (L >= 3 && t === D + 6) { const [x, y] = m.p; NF.shockDust(x, y, k, 1.3); NF.chips(x, y, k, 1.2); shake(5); for (const e of c.hit({ shape: 'circle', x, y, r: 1.9, m: 0.8, lv: 'heavy', kind: 'blunt' }) || []) if (L >= 5) NF.fly(e, 1.1, 2.4, Math.sign(e.x - x) || c.f); } },
      /* 幻步三閃：敵人左前、右前、正面各閃一次各斬一刀；下一擊必暴 */
      sheathed_retreat(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, P = [5, 13, 22], OFF = [[0.75, -0.55], [0.7, 0.55], [0.5, 0]];
        if (t === 1) { MX.len(c, L >= 5 ? 44 : 38, L >= 5 ? 36 : 30); m.e = MX.tgt(c, 2.8, 1.1, 0.5); m.x0 = m.e ? m.e.x - c.f * G.bodyX(m.e) : H.x + c.f * 1.2 * k; m.y0 = m.e ? m.e.y : H.y; }
        for (let i = 0; i < 3; i++) { const p = P[i]; if (t === p - 4) { const e = alive(m.e) ? m.e : (m.e = MX.tgt(c, 2.8, 1.1, 0.5)); if (e) { m.x0 = e.x - c.f * G.bodyX(e); m.y0 = e.y; } const ex = m.x0, ey = m.y0;   /* 目標中途倒下：改找旁邊的，沒有就留在原地附近（原本會退回 x＝0，飛到地圖最左邊） */ m.tx = ex - c.f * OFF[i][0] * k; m.ty = MX.okY(H.y, ey + OFF[i][1] * k - H.y); }
          MX.to(c, t, p - 4, p - 1, m.tx, m.ty); if (t >= p - 4 && t < p) { c.ghost(14); if (L >= 3) c.inv(3); }
          if (t === p) { const last = i === 2; cut(c, ['A02', 'A03', 'A01'][i], { r: 1.6, arc: 2.9, m: last ? 1.3 : 0.7, lv: last ? 'heavy' : 'mid', kb: last ? 1.0 : 0, crit: !!c.fin, def: c.fin ? 15 : undefined }); NF.dust(H.x, H.y, k, 0.6); stop(last ? 8 : 3); if (last) { G.slowT = Math.max(G.slowT || 0, 10); shake(4); G.BUFF.add('nextCrit', 100, 300); } } }
        MX.seg(c, t, [[1, 5, 'iai_basic', 0.05, 0.3], [5, 9, 'iai_basic', 0.4, 0.55], [9, 13, 'attack_2', 0.1, 0.4], [13, 18, 'attack_2', 0.45, 0.65], [18, 22, 'iai_master', 0.1, 0.35], [22, 99, 'iai_master', 0.42, 1]]); c.body(t < 22 ? 0.1 : 0);
        if (L >= 5 && t === 29) { c.clip('attack_1', 0.5); wave(c, c.f, 3.2, { m: 1.1 }); shake(3); } },
      /* 踢月翻斬：一腳踹開敵人，借力後空翻，落地揮出斬風波追過去 */
      blade_receive(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, A = 6, U = 9, D = 23, E = 27;
        if (t === 1) { MX.len(c, L >= 5 ? 48 : 40, L >= 5 ? 40 : 32); m.g = MX.goal(c, { gap: 0.4, D: 0.8, max: 1.6, X: 2.4, Y: 0.9 }); if (L >= 3) { G.BUFF.add('dr', 15, 1800); G.NUMS.push({ x: H.x, y: H.y - K(H.y) - 10, v: '減傷 +15%', t: 0, col: '#bfe0ff' }); } NF.dust(H.x, H.y, k, 0.6); }
        MX.to(c, t, 1, A - 1, m.g.x, m.g.y); if (t >= U && t < D) { c.inv(2); if (t % 3 === 0) c.ghost(12); } MX.go(c, t, U, D - 1, -1.25); MX.jump(c, t, U, D, 1.05);
        c.body(t < A ? 0.12 : t < U ? -0.34 : t < D ? -0.34 - (TAU - 0.34) * MX.eo((t - U) / (D - U)) : 0, 1, t >= D && t < D + 4 ? 0.88 : 1);
        MX.seg(c, t, [[1, A, 'dash_attack', 0.1, 0.3], [A, U, 'backstep', 0.1, 0.25], [U, D, 'jump_start', 0.7, 1], [D, E - 2, 'land', 0.2, 0.7], [E - 2, 99, 'combo_finish_1', 0.3, 1]]);
        if (t === A) { NF.bash(H.x + c.f * 0.65 * k, H.y, k, c.f, 1); for (const e of c.hit({ shape: 'circle', x: H.x + c.f * 0.6 * k, y: H.y, r: 1.0, m: 0.7, lv: 'heavy', kind: 'blunt', kb: 1.3, stun: 40 }) || []) NF.dust(e.x, e.y, K(e.y), 0.7); stop(6); shake(4); }
        if (t === D) { NF.dust(H.x, H.y, k, 1.0); shake(2); }
        if (t === E) { cut(c, 'M01'); wave(c, c.f, 3.6, { m: 1.3, lv: 'heavy', crit: !!c.fin, def: c.fin ? 15 : undefined }); stop(3); shake(3); } if (L >= 5 && t === E + 9) { c.clip('attack_2', 0.45); cut(c, 'M02'); wave(c, c.f, 3.6, { m: 0.9 }); shake(3); } } };
    /* 每招：pre＝原本招式之前、post＝原本招式之後（同一格） */
    const X = {
      step_cut: { pre(c, t) { const s = S0(c); if (lv() >= 5 && t >= 1 && t < s) c.move(0.6 / Math.max(1, s - 1), 0); } },
      arc_step: { pre(c, t) { const s = S0(c); if (t === 1 && lv() >= 5) c.a.T = Math.max(c.a.T, s + 12); },
        post(c, t) { const s = S0(c), L = lv(), m = c.a.mvx;
          if (t === s && m.e && alive(m.e) && L >= 3) { m.e.stun = Math.max(m.e.stun || 0, 60); KT.tag && KT.tag(m.e, '暈', '#ffd76a'); }
          if (L >= 5 && t === s + 4 && m.e) { sw(c, { a0: 1.0, a1: -2.0, sq: 0.6, rot: 0.2, r: 1.25, m: 1.6, lv: 'heavy', crit: true, kt: 'M04' }); stop(5); } } },
      leaving_cut: { pre(c, t) { const s = S0(c); if (t === 1 && lv() >= 5) c.a.T = Math.max(c.a.T, s + 40); },
        post(c, t) { const s = S0(c), L = lv(), m = c.a.mvx, k = c.hh, tb = Math.min(s + 24, c.a.T - 2); if (!m.p) return; const [x, y] = m.p;
          if (L >= 3 && t === tb) { c.hit({ shape: 'ring', x, y, r: 1.5, r0: 1.0, m: 1.2, lv: 'heavy', kind: 'cut' }); NF.dust(x, y, k, 1.2); }
          if (L >= 5 && t === tb + 12) { if (kton()) KT.kts('M08', 0, 0, -c.f, { at: [x, y - 0.56 * k] }); else FX('ng_B3', x, y - 0.5 * k, { life: 420, s: 0.55, grow: 0.5, mode: 'lighter', a: 0.85, ink: 0.4, spin: 0.03 }); c.hit({ shape: 'circle', x, y, r: L >= 3 ? 1.5 : 1.0, m: 1.6, lv: 'heavy', kind: 'cut' }); NF.dust(x, y, k, 1.2); stop(4); shake(4); } } },
      open_guard: {} };
    const MINE = {}, ORIG = {}, OCTR = { f: null };
    for (const id in X) { const x = X[id]; MINE[id] = function (c, t) { if (x.pre) try { x.pre(c, t); } catch (e) { console.warn('katlv', id, e); } const o = ORIG[id], r = o ? o.call(this, c, t) : undefined; if (x.post) try { x.post(c, t); } catch (e) { console.warn('katlv', id, e); } return r; }; }
    /* 見切：Lv3 看穿時間 0.25 → 0.4 秒；Lv5 看穿後追加一刀 */
    const MYCTR = function (c, e) { const L = lv(), t0 = H.t, perfect = t0 <= (L >= 3 ? 24 : 15); if (perfect && t0 > 15) H.t = 15; let r; try { r = OCTR.f && OCTR.f.call(this, c, e); } finally { if (H.t === 15 && t0 > 15) H.t = t0; }
      if (perfect && L >= 5 && e) { c.a.T = Math.max(c.a.T, (c.a.mvx._ct = H.t) + 16); c.later(10, () => { sw(c, { a0: 1.0, a1: -2.2, sq: 0.6, r: 1.35, m: 2.0, lv: 'heavy', crit: true, stun: 30, kt: 'M04' }); stop(6); shake(4); }); } return r; };
    for (const id in RUN) RUN[id] = MX.from1(RUN[id]);
    const apply = () => { const D = MV2.D.katana; for (const id in RUN) { const d = D[id]; if (d && d.run !== RUN[id]) { d.run = RUN[id]; if (d.counter) delete d.counter; d.kind = undefined; } } for (const id in MINE) { const d = D[id]; if (!d) continue; if (d.run !== MINE[id]) { ORIG[id] = d.run; d.run = MINE[id]; } }
      const g = D.open_guard; if (g && g.counter && g.counter !== MYCTR) { OCTR.f = g.counter; g.counter = MYCTR; }
      const B = W.BY.katana; for (const id in MVD) { if (D[id] && D[id].d !== MVD[id]) D[id].d = MVD[id]; if (B && B.mv) for (const m of B.mv) if (m.id === id && m.d !== MVD[id]) m.d = MVD[id]; } };
    apply(); setInterval(() => { try { apply(); } catch (e) { } }, 1000);
    { const hs0 = G.heroStep; G.heroStep = function () { if (W.curId() === 'katana') try { apply(); } catch (e) { } return hs0.apply(this, arguments); }; }
  }
  boot();
})();
