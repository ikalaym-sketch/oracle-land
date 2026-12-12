/* ==========================================================================
 * 神諭之地 重製版 — 305_kat_rework.js
 * Version : r3.735.0  (2026-12-13)　打刀電光改手繪雷光（長槍同款），返脈・雷天雷改手繪落雷
 * 舊版    : r3.734.0  (2026-12-13)　打刀 12 招／技能／秘傳改用設計形狀的屬性網格刀光（居合斬照原本）；迴旋用整圈網格；千本櫻、櫻花亂舞維持櫻色
 * 舊版    : r3.731.0  (2026-12-13)　打刀技能 4、秘傳 5、奧義櫻花亂舞換新刀光（千本櫻／櫻花亂舞固定櫻色）
 * 舊版    : r3.730.0  (2026-12-13)　12 招期間只擋刀光類元件，揚塵等照畫
 * 舊版    : r3.728.0  (2026-12-13)　打刀 12 招換新刀光（主段＋Lv3／Lv5 追加＋首中追擊、架勢看穿／反擊），屬性上色；原弧形刀光於這 12 招期間不畫
 * 舊版    : r3.605.0  (2026-12-09)　打刀／野太刀刀光：每刀間距（打刀短、野太刀長）、一刀一刀收、每刀輕微變化、迴旋不在腳下
 * 舊版    : r3.527.0  (2026-12-06)　打刀補齊招式 Lv3/Lv5（低探、挑刃散勢、回身分月、弧步、返織、落斬收勢、離刃、納刀退、見切、踏步引刃 Lv5）；直刺（野太刀長線、長槍）跟勾玉屬性變色並噴屬性粒子；長槍秘傳點綴跟勾玉
 * 舊版    : r3.523.0  (2026-12-08)　交鋒返脈改蓄力架勢（不按鍵不移動就維持、5 秒後每 3 秒回 5% 生命、往上斜劈反擊；Lv3 減傷 +15% 30 秒、Lv5 可移動）
 * 舊版    : r3.522.0  (2026-12-08)　招式重做：踏步引刃橫斬（招式 Lv3 兩刀）、斜線截路（移動到位→橫斬大擊退，Lv3 退回原位、Lv5 擊退更遠）、低探貼地斬風波、回身分月左右翻轉＋旋轉氣流
 * 舊版    : r3.521.0  (2026-12-08)　新增。打刀重整：移除四個特技（一息截隙、半月歸鞘、返脈斷風、翻潮織刃）；舊存檔裝在技能欄的特技自動換成已學會的技；
 *                                     千本櫻、櫻花亂舞補上 Lv10 說明（範圍 +20%、多一段，原本有效果沒寫）。
 * 依賴    : 13_weapons（G.WPN.LIST／BY／slots／lv）、170_wskill（說明寫回在前）
 * ========================================================================== */
'use strict';
(function () {
  const DROP = new Set(['special_breath', 'special_home', 'special_return', 'special_tide']);
  const MVD = { step_cut: '踏步突進橫斬，拉近距離；招式 Lv3 反手再橫斬一刀、Lv5 突進距離 +50%', diagonal_lane: '沿斜線移動到位後橫斬，大幅擊退（推搖桿上下決定方向）；招式 Lv3 斬完退回原位、Lv5 擊退更遠', low_probe: '從腳前貼地推出斬風波，命中緩速 40%；招式 Lv3 斬風波射程 +50%、Lv5 打中的敵人暈眩 1 秒' };   /* r3.527.0：升級效果在 308 */
  const D10 = { sakura: '範圍 +20%，多一段迴旋斬', sakuramai: '範圍 +20%，多斬一次' };
  function boot() { const W = G.WPN; if (!W || !W.BY || !W.BY.katana || !W.LIST || !W.slots) return setTimeout(boot, 50);
    const clean = () => { const L = W.LIST.find(x => x.id === 'katana'), B = W.BY.katana;
      for (const o of [L, B]) if (o && o.sk && o.sk.some(s => DROP.has(s.id))) o.sk = o.sk.filter(s => !DROP.has(s.id));
      if (B && B.SK) for (const id of DROP) delete B.SK[id];
      for (const o of [L, B]) if (o && o.sk) for (const s of o.sk) if (D10[s.id] && s.d10 !== D10[s.id]) s.d10 = D10[s.id]
      const MD = G.MV2 && G.MV2.D && G.MV2.D.katana; for (const id in MVD) { if (MD && MD[id] && MD[id].d !== MVD[id]) MD[id].d = MVD[id]; if (B && B.mv) for (const m of B.mv) if (m.id === id && m.d !== MVD[id]) m.d = MVD[id]; } };
    clean(); setInterval(clean, 2000);   /* 170 會定時寫回說明，這裡跟著補 */
    const s0 = W.slots; W.slots = function () { const sl = s0.apply(this, arguments);
      try { if (sl && W.curId() === 'katana') for (const k of ['A', 'B']) if (sl[k] && DROP.has(sl[k])) { sl[k] = null; const B = W.BY.katana, nx = B.sk.find(s => s.t === '技' && W.lv(s.id) >= 1 && s.id !== sl.A && s.id !== sl.B); if (nx) sl[k] = nx.id; if (G.SAVE && G.SAVE.markDirty) G.SAVE.markDirty(); } } catch (e) { console.warn('katrw', e); }
      return sl; }; }
  boot();
})();
/* ---------- r3.522.0 招式重做：踏步引刃（橫斬，Lv3 兩刀）、斜線截路（沿路線移動→橫斬大擊退，Lv3 打完退回原位、Lv5 擊退更遠）、
 *            低探（從腳前貼地放出斬風波）、回身分月（左右翻轉轉身＋雙重旋轉氣流） ---------- */
(function () {
  function boot() { const MV2 = G.MV2, KT = G.KT; if (!MV2 || !MV2.D || !MV2.D.katana || !KT || !KT.ST || !G.KF || !G.KF.smear) return setTimeout(boot, 60);
    const D = MV2.D.katana, H = G.H, SC = G.SC, HH = () => G.HERO_H, S = y => SC.depth(y), lv = () => (G.WPN.mvLv ? G.WPN.mvLv() : 1), FX = (img, x, y, o) => G.SLASHFX && G.SLASHFX.fxSpr && G.SLASHFX.fxSpr(img, x, y, o);
    const sw = (c, o) => { const O = Object.assign({ r: 1.3, w: 0.34, sq: 0.32, sw: 4, life: 13, a0: -2.6, a1: 1.0, trail: 2.4, hf: 0, lv: 'mid', arc: 2.6 }, o);   /* 橫斬：扁平大弧＋判定 */
      G.KF.smear({ x: H.x, y: H.y, cy: 0.55, f: c.f, r: O.r, sq: O.sq, rot: O.rot || 0, a0: O.a0, a1: O.a1, w: O.w * 1.2, dur: Math.max(3, O.sw), life: O.life + 4, trail: O.trail, tier: O.lv === 'heavy' ? 1 : 0, lit: 1 });
      c.slash(Object.assign({}, O, { life: 0, shat: 0 })); };
    const walk = (x, y) => SC.walkable(x, y);
    if (D.step_cut) D.step_cut.run = function (c, t) { const s = KT.ST(c), two = lv() >= 3; if (t === 1 && two) c.a.T = Math.max(c.a.T, s + 12);
      if (t >= 1 && t < s) { c.move(1.2 / (s - 1), 0); if (t % 2) c.ghost(10); }
      if (t === s) sw(c, { a0: -2.6, a1: 1.0, m: 1.7, kb: 1.0 });
      if (two && t === s + 4) sw(c, { a0: 1.0, a1: -2.6, rot: 0.08, m: 1.1, kb: 1.2 }); };   /* Lv3：反手再橫斬一刀 */
    if (D.diagonal_lane) D.diagonal_lane.run = function (c, t) { const s = KT.ST(c), m = c.a.mvx, L = lv();
      if (t === 1) { const k = c.hh; m.p0 = [H.x, H.y]; m.dy = (G.IN.my || 0) > 0.2 ? 1 : (G.IN.my || 0) < -0.2 ? -1 : (H.y > (SC.y0 + SC.y1) / 2 ? -1 : 1); if (L >= 3) c.a.T = Math.max(c.a.T, s + 16);
        let e = null, bd = 1e9; for (const q of G.E) { if (q.st === 'dead' || q.delay > 0) continue; const dx = (q.x - H.x) * c.f, d = Math.hypot(q.x - H.x, (q.y - H.y) * 1.5); if (dx > 0 && d < 2.8 * k && d < bd) { bd = d; e = q; } }
        m.tx = e ? e.x - c.f * 0.8 * k : H.x + c.f * 1.3 * k; m.ty = e ? e.y + m.dy * 0.12 * k : H.y + m.dy * 0.45 * k; }   /* 斜線停在最近敵人的斬擊距離 */
      if (t >= 2 && t < s) { const u = 1 / (s - t), nx = H.x + (m.tx - H.x) * u, ny = H.y + (m.ty - H.y) * u; if (walk(nx, ny)) { H.x = nx; H.y = ny; } if (t % 2) c.ghost(8); }   /* 沿斜線移動（不打人） */
      if (t === s) { sw(c, { a0: -2.7, a1: 1.05, r: 1.45, m: 1.8, kb: L >= 5 ? 4.2 : 2.8, lv: 'heavy' }); KT.dust && KT.dust(H.x + c.f * 0.6 * c.hh, H.y, 0.5, 8, 1.2); G.SC.shake = Math.max(G.SC.shake || 0, 3); }   /* 到位後橫斬＋大擊退 */
      if (L >= 3 && t > s + 3 && t <= s + 13) { const [x0, y0] = m.p0, u = 1 / (s + 14 - t), nx = H.x + (x0 - H.x) * u, ny = H.y + (y0 - H.y) * u; if (walk(nx, ny)) { H.x = nx; H.y = ny; } if (t % 2) c.ghost(8); } };   /* Lv3：退回原位 */
    if (D.low_probe) D.low_probe.run = function (c, t) { const s = KT.ST(c);
      if (t === s) { const k = c.hh; FX('ng_D1', H.x + c.f * 0.15 * k, H.y - 0.04 * k, { f: c.f, life: 420, s: 0.62, sy: 0.75, sx0: 0.35, sx1: 1.25, ax: 0, mode: 'lighter', a: 0.9, ink: 0.55 });   /* 從腳前貼地推出斬風波 */
        FX('ng_D2', H.x + c.f * 0.9 * k, H.y - 0.08 * k, { f: c.f, t: -40, life: 620, s: 0.5, grow: 0.4, rise: 8, mode: 'source-over', col: '#b5a27c', a: 0.55 });
        const hs = c.hit({ shape: 'line', len: 1.9, w: 0.4, m: 1.5, slow: 40, lv: 'light', kind: 'pierce' }) || []; for (const e of hs) { G.KF.frost && G.KF.frost(e, 120); KT.tag && KT.tag(e, '緩速', '#9fd0ff'); } } };
    if (D.turning_sweep) D.turning_sweep.run = function (c, t) { const s = KT.ST(c), m = c.a.mvx;
      if (t === 1) { m.f0 = H.face; }   /* r3.605.0：拿掉腳下旋轉氣流（迴旋不在腳下） */
      if (t > 1 && t < s) { if (t % 3 === 0) { H.face = -H.face; c.a.face0 = H.face; } }   /* 左右翻轉＝轉身 */
      if (t === s) { H.face = m.f0; c.a.face0 = m.f0; sw(c, { a0: Math.PI, a1: -Math.PI * 1.02, shape: 'circle', hr: 1.45, sq: 0.38, r: 1.35, sw: 7, life: 16, trail: 3.6, m: 2.1 });
        KT.dust && KT.dust(H.x, H.y, 0.5, 8, 1.3); } };
  }
  boot();
})();
/* ---------- r3.523.0 交鋒返脈＝蓄力架勢：按下後不按其他鍵、不移動就一直架著；被打中往上斜劈反擊（擊暈）；
 *            蓄力超過 5 秒起每 3 秒回 5% 生命；招式 Lv3 進入架勢時減傷 +15%（30 秒）；Lv5 架勢中可移動 ---------- */
(function () {
  function boot() { const MV2 = G.MV2, KT = G.KT; if (!MV2 || !MV2.D || !MV2.D.katana || !MV2.D.katana.blade_receive || !KT || !G.KF || !G.WPN.unit) return setTimeout(boot, 60);
    const D = MV2.D.katana.blade_receive, H = G.H, IN = G.IN, SC = G.SC, lv = () => (G.WPN.mvLv ? G.WPN.mvLv() : 1), TKM = 1000 / 60;
    let OTH = 0; const other = () => OTH;
    const hs0 = G.heroStep; G.heroStep = function () { OTH = !!(IN.atk || IN.skA || IN.skB || IN.ult || IN.c1 || IN.c2 || IN.c3 || IN.m1 || IN.m2); return hs0.apply(this, arguments); };   /* 按鍵在本格被消耗前先記下 */
    D.kind = 'guard';
    D.run = function (c, t) { const m = c.a.mvx, L = lv(); m.t = t;
      if (t === 1) { m.mode = 'hold'; m.hold = 0; m.r0 = c.a.r; if (L >= 3) { G.BUFF.add('dr', 15, 1800); G.NUMS.push({ x: H.x, y: H.y - G.HERO_H * SC.depth(H.y) - 10, v: '減傷 +15%', t: 0, col: '#bfe0ff' }); } }
      if (m.mode === 'hold') { const mv = Math.abs(IN.mx || 0) + Math.abs(IN.my || 0) > 0.2;
        if (t > 4 && (other() || (mv && L < 5))) { c.a.T = t; c.a.animMs = undefined; return; }   /* 按其他鍵或移動（Lv5 以下）就收架 */
        c.a.T = t + 12; m.hold++; const nat = (c.a.r && G.ANIM && G.ANIM.dur) ? G.ANIM.dur(c.a.r) : 800; c.a.animMs = Math.min(nat - 1, t * TKM);   /* 停在架刀姿勢 */
        if (mv && L >= 5) { const sp = G.HERO_H * SC.depth(H.y) * 0.025, nx = H.x + (IN.mx || 0) * sp, ny = H.y + (IN.my || 0) * sp * 0.6; if (SC.walkable(nx, ny)) { H.x = nx; H.y = ny; } if (Math.abs(IN.mx || 0) > 0.2) { H.face = Math.sign(IN.mx); c.a.face0 = H.face; } }   /* Lv5：架著移動 */
        if (t % 20 === 1) KT.stance && KT.stance(26);
        if (m.hold >= 300 && (m.hold - 300) % 180 === 0) { const v = Math.max(1, Math.round(H.hpMax * 0.05)); H.hp = Math.min(H.hpMax, H.hp + v); G.NUMS.push({ x: H.x, y: H.y - G.HERO_H * SC.depth(H.y) - 10, v: '+' + v, t: 0, col: '#7fe08a' }); G.KF.light && G.KF.light(H.x, H.y, 0.8, 14, 0.4, 0.4); }   /* 5 秒後每 3 秒回 5% */
        return; }
      if (m.mode === 'ctr') { const u = t - m.c0; c.a.animMs = u * TKM;
        if (u === 12) { const sw = { a0: 1.25, a1: -1.45, sq: 0.85, rot: -0.35, r: 1.45, w: 0.44, sw: 3, life: 14, trail: 2.4, hf: 0, lv: 'heavy', arc: 2.4, m: 3.0, stun: 50, kb: 0.6 };   /* 往上斜劈 */
          G.KF.smear({ x: H.x, y: H.y, cy: 0.55, f: c.f, r: sw.r, sq: sw.sq, rot: sw.rot, a0: sw.a0, a1: sw.a1, w: sw.w * 1.2, dur: 3, life: 18, trail: 2.4, tier: 1, lit: 1 }); c.slash(Object.assign({}, sw, { life: 0, shat: 0 })); KT.stop && KT.stop(8); SC.shake = Math.max(SC.shake || 0, 4); } } };
    D.counter = function (c, e) { const m = c.a.mvx; if (m.mode === 'ctr') return; m.mode = 'ctr'; m.c0 = m.t || 1; const u = G.WPN.unit(), R = u && u.act && u.act.counter; if (R) c.a.r = R; c.a.T = m.c0 + 34; KT.tag && KT.tag(e, '返', '#bfe0ff'); };   /* 換成反擊動作 */
    const MVD = '按下後不按其他鍵、不移動就一直架著蓄力；被打中往上斜劈反擊並擊暈；架超過 5 秒起每 3 秒回復 5% 生命；招式 Lv3 進入架勢時減傷 +15%（30 秒）、Lv5 架勢中可移動';
    setInterval(() => { if (D.d !== MVD) D.d = MVD; const B = G.WPN.BY.katana; if (B && B.mv) for (const q of B.mv) if (q.id === 'blade_receive' && q.d !== MVD) q.d = MVD; }, 2000); }
  boot();
})();
/* ---------- r3.727.1 打刀 12 招換新刀光（打刀刀光完整交接 p.4～6）：
 *  招式期間原本的弧形刀光（KF.smear、fxSpr、KF.stab）不畫，改依「主節點 S」出新元件；Lv3／Lv5 追加段與首次命中追擊各自排程；
 *  全部白色遮罩由 304 ktSpr 依勾玉屬性上色。判定、傷害、位移照原招式。G.KTSLASH = false 可切回舊版。 ---------- */
(function () {
  function boot() { const MV2 = G.MV2, KT = G.KT, SX = G.SLASHFX; if (!MV2 || !MV2.D || !MV2.D.katana || !KT || !KT.ST || !G.KF || !G.KF.smear || !SX || !SX.ktSpr || !G.heroStep || !G.damageOni) return setTimeout(boot, 80);
    const D = MV2.D.katana, H = G.H, SC = G.SC, W = G.WPN, lv = () => (W.mvLv ? W.mvLv() : 1), Hh = y => G.HERO_H * SC.depth(y);
    const on = () => G.KTSLASH !== false && W.curId() === 'katana' && SX.hasIm && SX.hasIm('kt_M01');
    const kid = a => { if (!a || !a.mvx || a.mvx.hiden) return null; if (a._kid === undefined) a._kid = Object.keys(D).find(k => D[k] === a.mvx.def) || null; return a._kid; };
    const MV = new Set(['step_cut', 'diagonal_lane', 'low_probe', 'rising_disrupt', 'turning_sweep', 'arc_step', 'return_weave', 'downward_finish', 'leaving_cut', 'sheathed_retreat', 'blade_receive', 'open_guard']);
    const mine = () => { const a = H.act; return on() && a && (a._slx || MV.has(kid(a))); };
    /* 原本畫法關掉（只在這 12 招／分支期間） */
    { const KF = G.KF; for (const nm of ['smear', 'stab']) { const f0 = KF[nm]; if (!f0 || f0._kt) continue; KF[nm] = function () { if (mine()) return {}; return f0.apply(this, arguments); }; KF[nm]._kt = 1; }
      const SLI = new Set(['ng_D1', 'ng_B3', 'ng_B1', 'ng_B2']);   /* 只擋刀光／風波類元件；揚塵（ng_D2）等照畫 */
      const fs0 = SX.fxSpr; SX.fxSpr = function (img) { if (mine() && SLI.has(img)) return; return fs0.apply(this, arguments); }; }
    const sp = (id, o) => SX.ktSpr(id, H.x, H.y, H.face || 1, o);
    const ring = (r, dr) => SX.free && SX.free({ x: H.x, y: H.y, f: H.face || 1, a0: Math.PI + (dr || 0), a1: -Math.PI * 1.02 + (dr || 0), r, sq: 0.38, sw: 7, life: 16, trail: 3.6, cy: 0.54, lv: 'heavy' });   /* 迴旋：整圈網格（後半圈在人物後面、屬性效果同普攻） */
    const atP = (x, y, id, o) => SX.ktSpr(id, 0, 0, H.face || 1, Object.assign({ at: [x, y] }, o || {}));
    const onE = (e, id, o) => atP(e.x, e.y - Hh(e.y) * 0.55, id, o);
    /* 主段與升級段：回傳 [[相對 S 的格, 函式]] */
    const PLAN = {
      step_cut: L => [[0, () => sp('M01', { sx0: 0.45, sx1: 1 })]].concat(L >= 3 ? [[4, () => sp('M02', { sx0: 1, sx1: 0.4 })]] : []),
      diagonal_lane: () => [[0, () => sp('A01', { sx0: 0.5, sx1: 1 })]],
      low_probe: L => [[0, a => { sp('M03', { sx0: 0.4, sx1: 1 }); if (L >= 3) sp('M03', { k: 0.8, at: [H.x + (H.face || 1) * 1.9 * Hh(H.y), H.y - 0.15 * Hh(H.y)] }); }]],
      rising_disrupt: L => [[0, () => sp('M04', { sx0: 0.5, sx1: 1 })]].concat(L >= 5 ? [[6, () => sp('A07')]] : []),
      turning_sweep: L => [[0, () => ring(L >= 3 ? 1.85 : 1.45)]].concat(L >= 5 ? [[5, () => ring(2.0, 0.3)]] : []),
      arc_step: L => [[0, a => { sp('M06', { sx0: 0.5, sx1: 1 }); a._ktLock = !!(a.mvx && a.mvx.e); }]].concat(L >= 5 ? [[4, a => { if (a._ktLock) sp('M04'); }]] : []),
      return_weave: L => [[-4, () => sp('A02', { sx0: 0.5, sx1: 1, lk: 3 })], [3, () => sp('A03', { sx0: 0.5, sx1: 1 })]].concat(L >= 5 ? [[5, () => sp('A09')]] : []),
      downward_finish: L => [[0, a => { sp('M07', { sx0: 0.5, sx1: 1 }); const x = H.x + (H.face || 1) * 0.75 * Hh(H.y); a._ktG = [x, H.y]; atP(x, H.y - 0.27 * Hh(H.y), 'F06', { lk: 3 }); }]].concat(L >= 3 ? [[3, a => { const g = a._ktG; if (g) atP(g[0], g[1] - 0.27 * Hh(g[1]), 'F06', { k: 1.35, lk: 3 }); }]] : []),
      leaving_cut: L => { const P = [[0, a => { sp('M06', { sx0: 0.5, sx1: 1 }); a._ktP = [H.x + (H.face || 1) * 0.85 * Hh(H.y), H.y, H.face || 1]; }]];
        const boom = (a, rev) => { const p = a._ktP; if (!p) return; SX.ktSpr('M08', 0, 0, rev ? -p[2] : p[2], { at: [p[0], p[1] - 0.56 * Hh(p[1])], k: L >= 3 ? 1.5 : 1, lk: 3 }); };
        P.push(['boom', a => boom(a, 0)]); if (L >= 5) P.push(['boom12', a => boom(a, 1)]); return P; },
      sheathed_retreat: L => [[0, () => { sp('A04', { sx0: 0.5, sx1: 1 }); if (L >= 5) sp('M03', { sx0: 0.4, sx1: 1 }); }], ['end6', () => sp('F01', { k: 1.8, lk: 3 })]],
      blade_receive: () => [['end6', a => { if (!a.mvx.ctr) sp('M02', { sx0: 0.5, sx1: 1 }); }]],
      open_guard: () => [['end6', a => { if (!a.mvx.ctr) sp('M02', { sx0: 0.5, sx1: 1, k: 0.85 }); }]] };
    const FH = { diagonal_lane: [[6, (a, e) => sp('M02', { k: 0.85 })]], low_probe: [[6, (a, e) => sp('M04', { k: 0.8 })]], turning_sweep: [[7, a => SX.ktSpr('M02', H.x, H.y, -(a._ktF0 || H.face || 1), { k: 0.78 })]],
      arc_step: [[7, (a, e) => { sp('M06', { k: 0.78 }); if (e && e.st !== 'dead') onE(e, 'F02', { k: 1.4 }); }]], return_weave: [[8, (a, e) => e && onE(e, 'F03', { k: 1.2 })]],
      leaving_cut: [[7, (a, e) => e && onE(e, 'F04', { k: 1.3 })], [13, (a, e) => e && onE(e, 'F05', { k: 1.3 })]] };
    /* 排程：每格看目前的招式 */
    const s0 = G.heroStep; G.heroStep = function () { const r = s0.apply(this, arguments);
      try { const a = H.act, id = kid(a); if (a && id && MV.has(id) && on()) { const t = H.t;
          if (!a._ktQ) { const S = KT.ST({ a }), L = lv(), T = a.T || 30; a._ktF0 = a.face0 || H.face; a._ktQ = (PLAN[id] ? PLAN[id](L) : []).map(([k, fn]) => ({ at: k === 'end6' ? T - 6 : k === 'boom' ? Math.min(S + 24, T - 2) : k === 'boom12' ? Math.min(S + 24, T - 2) + 12 : S + k, fn })); a._ktFH = [];
            for (const q of a._ktQ) if (q.at >= T - 1) { q.done = 1; G.STORY.later(Math.max(1, q.at - t), () => { try { if (on()) q.fn(a); } catch (x) {} }); } }   /* 招式結束後才到的段（離刃 Lv5 反向月牙）改用計時 */
          for (const q of a._ktQ) if (!q.done && t >= q.at) { q.done = 1; try { q.fn(a); } catch (x) { console.warn('kt mv', x); } }
          for (const q of a._ktFH) if (!q.done && t >= q.at) { q.done = 1; try { q.fn(a, q.e); } catch (x) { console.warn('kt fh', x); } } }
        /* 離刃的延遲爆裂可能在招式結束後：交給 later */
      } catch (x) { console.warn('kt dir', x); } return r; };
    /* 首次有效命中：登記追擊（每招一次） */
    const d0 = G.damageOni; G.damageOni = function (e) { const a = H.act, r = d0.apply(this, arguments);
      try { const id = kid(a); if (a && id && FH[id] && on() && a._ktFH && !a._ktHit && e && !e.ally) { a._ktHit = 1; const t = H.t; for (const [dt, fn] of FH[id]) { const q = { at: t + dt, fn, e }; if (dt + t >= (a.T || 99)) G.STORY.later(dt, () => { try { if (on()) fn(a, e); } catch (x) {} }); else a._ktFH.push(q); } } } catch (x) {}
      return r; };
    /* 架勢：擋下＝看穿一閃 F08；交鋒返脈反擊 M09；見切完美＝繞背 A05（Lv5 再 +10 格 M04），太晚＝小 M02 */
    for (const id of ['blade_receive', 'open_guard']) { const d = D[id]; if (!d || !d.counter || d.counter._kt) continue; const c0 = d.counter;
      d.counter = function (c, e) { const perfect = H.t <= (lv() >= 3 && id === 'open_guard' ? 24 : 15), r = c0.apply(this, arguments);
        try { if (on()) { sp('F08', { k: 1.4, lk: 3 }); if (id === 'blade_receive') { G.STORY.later(2, () => sp('M09', { sx0: 0.5, sx1: 1 })); if (e) G.STORY.later(4, () => onE(e, 'F02', { k: 1.4 })); }
            else if (perfect && e) { G.STORY.later(2, () => sp('A05', { sx0: 0.5, sx1: 1 })); if (lv() >= 5) G.STORY.later(10, () => sp('M04')); } else G.STORY.later(2, () => sp('M02', { k: 0.85 })); } } catch (x) {}
        return r; }; d.counter._kt = 1; } }
  boot();
})();
/* ---------- r3.731.0 打刀技能／秘傳／奧義換新刀光（交接 p.7～11）：
 *  技能：居合斬（A02／A03 前斬 → S02 主拔斬、Lv10 反手 A09）、一閃（每趟 S03＋T02，結算 F04→F05→F09）、燕返（S07 挑、S08 落、Lv3 S09、Lv10 S02）、
 *        千本櫻（S04 起圈／中圈、S05 末圈，固定櫻色；花瓣粒子照原本）。
 *  秘傳：燕返・真（P08／P07 落挑、M07＋P01 月牙飛斬）、一閃・朧（S03 穿行、P02 分身、F01、P03＋F03）、月下分身（P04、S03、P05＋F09）、
 *        返脈・雷（P06、F02 連鎖、F06＋F09 落雷）、千鳥十字（T01、P07、P08＋P09、F09）。
 *  奧義 櫻花亂舞（固定櫻色）：U01 聚櫻、U02／U03 交錯、U04 換位殘尾、U05 中段旋身、U09 倒數第二刀、U06＋U08 末斬、U07 落櫻點綴。 ---------- */
(function () {
  function boot() { const SX = G.SLASHFX, KF = G.KF, W = G.WPN; if (!SX || !SX.ktSpr || !KF || !KF.smear || !G.WFX || !G.WFX.arc || !G.spawnFx || !G.heroStep || !G.damageOni || !W) return setTimeout(boot, 80);
    const H = G.H, SC = G.SC, Hh = y => G.HERO_H * SC.depth(y), on = () => G.KTSLASH !== false && W.curId() === 'katana' && SX.hasIm && SX.hasIm('kt_S02');
    const skId = () => { const a = H.act; return a && a.sk && a.sk.id; }, hdId = () => { const a = H.act; return a && a.mvx && a.mvx.hiden && a.mvx.def && a.mvx.def.id; };
    const SK = new Set(['iai', 'issen', 'tsubame', 'sakura']), HD = new Set(['k_tsubame', 'k_issen', 'k_bunshin', 'k_raimyaku', 'k_chidori']);
    const sp = (id, o) => SX.ktSpr(id, H.x, H.y, H.face || 1, o), spAt = (id, x, y, f, o) => SX.ktSpr(id, x, y, f, o);
    const foc = (id, x, y, f, o) => SX.ktSpr(id, 0, 0, f, Object.assign({ at: [x, y - 0.57 * Hh(y)] }, o || {})), onE = (e, id, o) => foc(id, e.x, e.y, H.face || 1, o);
    const lvOf = id => W.lv(id) || 1;
    /* ---- 技能：攔下弧形刀光（WFX.arc），依參數換成對應元件 ---- */
    { const a0 = G.WFX.arc; G.WFX.arc = function (o) { const id = skId(); if (!o || !id || !SK.has(id) || id === 'sakura' || id === 'iai' || !on()) return a0.apply(this, arguments);   /* r3.734.0：居合斬用原本的刀光（屬性網格） */
        const A = H.act, f = o.f || H.face || 1, a = o.a0;
        try {
          if (id === 'iai') { if (a === -1.9) spAt('A02', o.x, o.y, f, { sx0: 0.5, sx1: 1 }); else if (a === 0.95) spAt('A03', o.x, o.y, f, { sx0: 0.5, sx1: 1 }); else if (a === 0.7) spAt('A09', o.x, o.y, f, { sx0: 1, sx1: 0.4 }); else spAt('S02', o.x, o.y, f, { k: (o.r || 2.6) / 2.6, sx0: 0.35, sx1: 1, lk: 2.6 }); return; }
          if (id === 'tsubame') { spAt(a === 1.2 ? 'S07' : a === -2.1 ? 'S08' : a === -2.4 ? 'S09' : 'S02', o.x, o.y, f, { sx0: 0.5, sx1: 1, k: a === -2.75 ? 1.2 : 1 }); return; }
          if (id === 'issen') { if (o.sq === 0.2 && a === -2.75) { foc('A01', o.x, o.y, f, { k: 1.1 }); foc('T02', o.x, o.y, f, { lk: 3.5 }); } return; }   /* 結算時的斬痕改由下方 F04／F05／F09 */
        } catch (x) { console.warn('kt sk', x); }
        return a0.apply(this, arguments); }; }
    /* 一閃結算：每個被穿過的敵人依穿過次數 F04 → F05 → F09（間隔 5 格） */
    const s0 = G.heroStep; G.heroStep = function () { const r = s0.apply(this, arguments);
      try { const a = H.act; if (a && on()) { const id = skId(), hd = hdId(), t = H.t, m = a.mvx || {};
          if (id === 'issen') { const pass = lvOf('issen') >= 10 ? 3 : lvOf('issen') >= 7 ? 2 : 1, tb = 22 + pass * 12 + 12; if (t === tb && !a._ktIs) { a._ktIs = 1; for (const e of m.sk || []) { const k2 = (m.n && m.n.get(e)) || 1; ['F04', 'F05', 'F09'].slice(0, k2).forEach((fid, j) => { const go = () => { if (e.st !== 'dead') onE(e, fid, { k: 2, lk: 3 }); }; if (j) G.STORY.later(j * 5, go); else go(); }); } } }
          if (id === 'sakuramai' && t === 2 && !a._ktU1) { a._ktU1 = 1; sp('U01', { pink: 1, lk: 3, k: 1.6 }); }
          if (hd === 'k_issen') { if (t === 6 && m.cx !== undefined) foc('A01', (H.x + m.cx) / 2, m.cy, H.face || 1, {}); if (t === 52) sp('F01', { k: 2, lk: 3 }); if (t === 60 && m.cx !== undefined) foc('S02', m.cx, m.cy, H.face || 1, { k: 1.3 }); }
          if (hd === 'k_bunshin' && m.p) { if (t === 66) foc('A01', m.p[0], m.p[1], H.face || 1, {}); if (t === 76) foc('P05', m.p[0], m.p[1], H.face || 1, { k: 1.4, lk: 3 }); }
          if (hd === 'k_raimyaku' && t === 34 && G.YFX && G.YFX.strike) { const e = (m.L || [])[0], x = e ? e.x : H.x + (H.face || 1) * 1.4 * Hh(H.y), y = e ? e.y : H.y, k = Hh(y); G.YFX.strike(x, y, k, { sc: 2.0, warn: 0 }); G.YFX.strike(x + (H.face || 1) * 0.5 * k, y, k, { sc: 1.1, warn: 0, d0: 5 }); G.YFX.strike(x - (H.face || 1) * 0.5 * k, y, k, { sc: 1.0, warn: 0, d0: 9 }); }
          if (hd === 'k_raimyaku' && t === 34) { const e = (m.L || [])[0], x = e ? e.x : H.x + (H.face || 1) * 1.4 * Hh(H.y), y = e ? e.y : H.y; SX.ktSpr('F06', 0, 0, H.face || 1, { at: [x, y - 0.27 * Hh(y)], k: 1.4, lk: 3 }); }
          if (hd === 'k_chidori' && t === 22 && m.p) G.STORY.later(2, () => foc('P09', m.p[0], m.p[1], H.face || 1, { k: 1.6, lk: 3.5 })); } } catch (x) { console.warn('kt sk2', x); }
      return r; };
    /* ---- 秘傳：攔下 KF.smear（arcBlade）／qi 直線刀氣／月牙，依招式與格數換元件 ---- */
    { const sm0 = KF.smear; KF.smear = function (o) { const hd = hdId(); if (!o || !hd || !HD.has(hd) || !on()) return sm0.apply(this, arguments);
        const a = H.act, m = a.mvx, t = H.t, f = o.f || H.face || 1; a._ktN = (a._ktN || 0) + 1;
        try {
          if (hd === 'k_tsubame') { if (t >= 58) { sp('M07', { sx0: 0.5, sx1: 1 }); const L = 5.2 * Hh(H.y); SX.ktSpr('P01', H.x, H.y, f, { mx: f * L, mxq: 0.75, lk: 3, k: 1.6 }); } else if (!m.e || t === 20) sp('M06', { sx0: 0.5, sx1: 1 }); else sp(o.a0 > 0 ? 'P07' : 'P08', { sx0: 0.5, sx1: 1 }); }
          else if (hd === 'k_issen') foc('P02', o.x, o.y, f, { sx0: 0.4, sx1: 1 });
          else if (hd === 'k_bunshin') { if (t < 70) foc('P02', o.x, o.y, f, { fl: a._ktN % 2 ? 1 : 0 }); }
          else if (hd === 'k_raimyaku') { if (t < 30) sp('M07', {}); }
          else if (hd === 'k_chidori') { if (t <= 9) sp('M03', { k: 0.85 }); else sp(t < 18 ? 'P07' : 'P08', {}); }
        } catch (x) { console.warn('kt hd', x); }
        return {}; };
      /* r3.735.0：打刀的電光不再用程式畫的折線——改用長槍同一套手繪雷光（G.YFX.tb）；返脈・雷的天雷改手繪落雷（G.YFX.strike） */
      { const b0 = KF.bolt; if (b0 && !b0._kt) { KF.bolt = function (x0, y0, x1, y1, life, w, br) { const Y = G.YFX; if (!on() || !Y || !Y.tb) return b0.apply(this, arguments);
            if (hdId() === 'k_raimyaku' && H.t >= 34) return;   /* 天雷由手繪落雷接手 */
            const L = life || 12, sd = Math.random() * 1e3, len = Math.hypot(x1 - x0, y1 - y0); KF.add(L, 'o', (ctx, u) => Y.tb(ctx, x0, y0, x1, y1, sd + Math.floor(u / 3) * 5.7, 1 - Math.pow(Math.min(1, u / L), 2), (w || 2) * 1.4, len * 0.14, br || 1, 2)); }; KF.bolt._kt = 1; } }
      for (const nm of ['qi', 'moonShape']) { const f0 = KF[nm]; if (!f0) continue; KF[nm] = function () { const hd = hdId(); if (hd && HD.has(hd) && on()) return; return f0.apply(this, arguments); }; } }
    /* ---- 命中光：秘傳收尾、返脈連鎖；技能與奧義的白色通用斬擊圖換成屬性（櫻）色碎光 ---- */
    const d0 = G.damageOni; G.damageOni = function (e) { const r = d0.apply(this, arguments);
      try { const hd = hdId(), a = H.act, t = H.t; if (hd && HD.has(hd) && on() && e && !e.ally) { a._ktE = a._ktE || new Set();
          if (hd === 'k_raimyaku' && t < 32) onE(e, 'F02', { k: 1.6 });
          else if (((hd === 'k_issen' && t >= 60) || (hd === 'k_bunshin' && t >= 76) || (hd === 'k_raimyaku' && t >= 34) || (hd === 'k_chidori' && t >= 40) || (hd === 'k_tsubame' && t >= 60)) && !a._ktE.has(e)) { a._ktE.add(e); onE(e, hd === 'k_issen' ? 'F03' : 'F09', { k: 1.6, lk: 3 }); } } } catch (x) {}
      return r; };
    { const sf0 = G.spawnFx; let cnt = 0, lastA = null, lastP = null; G.spawnFx = function (name, tier, x, y, face, s) { const id = skId(); if (!on() || !id) return sf0.apply(this, arguments);
        const a = H.act; if (a !== lastA) { lastA = a; cnt = 0; lastP = null; }
        try {
          if (name === 'weapon_cut_a' && (SK.has(id) || id === 'sakuramai')) { foc('F02', x, y + 0.57 * Hh(y) - 0.0, face || H.face || 1, { k: 1.6, pink: id === 'sakura' || id === 'sakuramai' ? 1 : 0 }); return null; }
          if (name === 'hero_katana_sakura_fx_a' && id === 'sakura') { const rings = lvOf('sakura') >= 10 ? 5 : 4; cnt++; sp(cnt >= rings ? 'S05' : 'S04', { pink: 1, k: lvOf('sakura') >= 10 ? 1.45 : 1.2, lk: 2.6, a: 1.15 }); return sf0.apply(this, arguments); }   /* 花瓣照原本 */
          if (name === 'hero_katana_sakura_fx_b' && id === 'sakuramai') { const L = lvOf('sakuramai'), n = L >= 10 ? 12 : L >= 3 ? 11 : 8, f = H.face || 1; cnt++;
            if (lastP) SX.ktSpr('U04', lastP[0], lastP[1], lastP[2], { pink: 1, k: 1.8 }); lastP = [H.x, H.y, f];
            if (cnt === Math.round(n / 2)) sp('U05', { pink: 1, k: 1.6 });
            if (cnt === n - 1) sp('U09', { pink: 1, sx0: 0.4, sx1: 1, k: 1.8, a: 1.2 }); else if (cnt >= n) { foc('U06', x, y + 0.57 * Hh(y), f, { pink: 1, k: 2.2, lk: 3, a: 1.2 }); foc('U08', x, y + 0.57 * Hh(y), f, { pink: 1, k: 2.4, lk: 3 }); sp('U07', { pink: 1, lk: 2, k: 1.8 }); }
            else sp(cnt % 2 ? 'U02' : 'U03', { pink: 1, sx0: 0.4, sx1: 1, k: 1.8, a: 1.2 });
            return null; }   /* 原本的白色斬線不畫 */
        } catch (x) { console.warn('kt fx', x); }
        return sf0.apply(this, arguments); }; } }
  boot();
})();
