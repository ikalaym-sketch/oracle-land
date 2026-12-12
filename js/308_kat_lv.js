/* ==========================================================================
 * 神諭之地 重製版 — 308_kat_lv.js
 * Version : r3.738.0  (2026-12-13)　打刀刀光重寫：還原到換包前，交接元件改照交接表原圖顯示（不變形、寬×1.2且不超過普攻、照表不透明度與格數），上色照普攻（墨底＋屬性漸層＋乾筆墨紋＋亮芯）；各招在原呼叫處直接換交接元件；白色動作圖斬擊（03／207）兩個出口都擋；分支提示光跟屬性色；舊檔備份 js/_off/bak_r3737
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
    low_probe: '從腳前貼地推出斬風波，命中緩速 40%；招式 Lv3 斬風波射程 +50%、Lv5 打中的敵人暈眩 1 秒',
    rising_disrupt: '由下往上挑，把敵人挑上空中（接「落斬收勢」可把空中的敵人砸回地面）；招式 Lv3 挑得更高、Lv5 追加一斬打空中的敵人',
    turning_sweep: '原地迴身一圈，前後敵人同時斬中；招式 Lv3 範圍 +30%、Lv5 多轉一圈',
    arc_step: '弧線繞到敵人背後再斬，背擊必定暴擊；招式 Lv3 背擊後敵人暈眩 1 秒、Lv5 背擊後追加一刀',
    return_weave: '往返兩斬，第二斬破防 15%；招式 Lv3 破防提高到 30%、Lv5 追加第三斬並擊退',
    downward_finish: '躍起下劈，擊暈 0.5 秒；空中的敵人額外受一次會心並被砸回地面；招式 Lv3 落地震波打四周、Lv5 震波把敵人震飛',
    leaving_cut: '斬完立刻後退，0.4 秒後原地月牙爆裂；招式 Lv3 爆裂範圍 +50%、Lv5 再爆裂一次',
    sheathed_retreat: '一刀後退步收刀：下一擊必暴、氣 +5；招式 Lv3 氣改成 +10、Lv5 收刀時放出一道斬風波',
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
    /* 每招：pre＝原本招式之前、post＝原本招式之後（同一格） */
    const X = {
      step_cut: { pre(c, t) { const s = S0(c); if (lv() >= 5 && t >= 1 && t < s) c.move(0.6 / Math.max(1, s - 1), 0); } },
      low_probe: { post(c, t) { const s = S0(c), L = lv(), k = c.hh; if (t !== s || L < 3) return;
          if (kton()) KT.kts('M03', H.x + c.f * 0.95 * k, H.y, c.f); else FX('ng_D1', H.x + c.f * 1.7 * k, H.y - 0.04 * k, { f: c.f, life: 420, s: 0.5, sy: 0.7, sx0: 0.3, sx1: 1.2, ax: 0, mode: 'lighter', a: 0.85, ink: 0.5 });
          const hs = c.hit({ shape: 'line', x: H.x + c.f * 1.6 * k, len: 1.2, w: 0.4, m: 0.9, slow: 40, lv: 'light', kind: 'pierce' }) || [];
          if (L >= 5) for (const e of G.E) if (alive(e) && e.db && e.db.slow && Math.abs(e.y - H.y) < 0.5 * k && (e.x - H.x) * c.f > 0 && (e.x - H.x) * c.f < 3.0 * k) { e.stun = Math.max(e.stun || 0, 60); KT.tag && KT.tag(e, '暈', '#bfe0ff'); } } },
      rising_disrupt: { pre(c, t) { const s = S0(c); if (t === 1 && lv() >= 5) c.a.T = Math.max(c.a.T, s + 16); },
        post(c, t) { const s = S0(c), L = lv(), k = c.hh, m = c.a.mvx;
          if (t === s + 1) { m.up = G.E.filter(e => alive(e) && (e.lz || 0) > 0 && Math.abs(e.x - H.x) < 2.0 * k); if (L >= 3) for (const e of m.up) KT.lift && KT.lift(e, 1.5); }
          if (L >= 5 && t === s + 6) { sw(c, { a0: -1.4, a1: 1.1, sq: 0.9, rot: -0.3, r: 1.35, m: 1.3, lv: 'heavy', kt: 'A07' }); stop(5); shake(3); } } },
      turning_sweep: { pre(c, t) { const s = S0(c); if (t === 1 && lv() >= 5) c.a.T = Math.max(c.a.T, s + 14); },
        post(c, t) { const s = S0(c), L = lv(), k = c.hh;
          if (L >= 3 && t === s) { c.hit({ shape: 'ring', r: 1.9, r0: 1.4, m: 1.2, lv: 'mid', kind: 'cut' }); }
          if (L >= 5 && t === s + 5) { sw(c, { a0: PI, a1: -PI * 1.02, shape: 'circle', hr: L >= 3 ? 1.9 : 1.45, sq: 0.38, r: L >= 3 ? 1.6 : 1.35, sw: 7, life: 16, trail: 3.6, m: 1.5, kt: 'A08' }); NF.dust(H.x, H.y, k, 1.0); shake(3); } } },
      arc_step: { pre(c, t) { const s = S0(c); if (t === 1 && lv() >= 5) c.a.T = Math.max(c.a.T, s + 12); },
        post(c, t) { const s = S0(c), L = lv(), m = c.a.mvx;
          if (t === s && m.e && alive(m.e) && L >= 3) { m.e.stun = Math.max(m.e.stun || 0, 60); KT.tag && KT.tag(m.e, '暈', '#ffd76a'); }
          if (L >= 5 && t === s + 4 && m.e) { sw(c, { a0: 1.0, a1: -2.0, sq: 0.6, rot: 0.2, r: 1.25, m: 1.6, lv: 'heavy', crit: true, kt: 'M04' }); stop(5); } } },
      return_weave: { pre(c, t) { const s = S0(c); if (t === 1 && lv() >= 5) c.a.T = Math.max(c.a.T, s + 14); },
        post(c, t) { const s = S0(c), L = lv();
          if (L >= 3 && t === s + 3) c.hit({ shape: 'sector', r: 1.3, arc: 2.4, m: 0.2, lv: 'light', kind: 'cut', def: 30 });
          if (L >= 5 && t === s + 5) { sw(c, { a0: -2.6, a1: 1.0, r: 1.4, sq: 0.32, m: 1.4, lv: 'heavy', kb: 2.4, kt: 'A09' }); stop(5); shake(3); } } },
      downward_finish: { pre(c, t) { const s = S0(c); if (t === 1 && lv() >= 3) c.a.T = Math.max(c.a.T, s + 10); },
        post(c, t) { const s = S0(c), L = lv(), k = c.hh; if (L < 3 || t !== s + 3) return; const x = H.x + c.f * 0.75 * k, y = H.y; NF.dust(x, y, k, 1.4); NF.chips(x, y, k, 0.9); shake(4);
          for (const e of c.hit({ shape: 'circle', x, y, r: 1.7, m: 0.9, lv: 'heavy', kind: 'blunt' }) || []) if (L >= 5) NF.fly(e, 1.0, 2.2, Math.sign(e.x - x) || c.f); } },
      leaving_cut: { pre(c, t) { const s = S0(c); if (t === 1 && lv() >= 5) c.a.T = Math.max(c.a.T, s + 40); },
        post(c, t) { const s = S0(c), L = lv(), m = c.a.mvx, k = c.hh, tb = Math.min(s + 24, c.a.T - 2); if (!m.p) return; const [x, y] = m.p;
          if (L >= 3 && t === tb) { c.hit({ shape: 'ring', x, y, r: 1.5, r0: 1.0, m: 1.2, lv: 'heavy', kind: 'cut' }); NF.dust(x, y, k, 1.2); }
          if (L >= 5 && t === tb + 12) { if (kton()) KT.kts('M08', 0, 0, -c.f, { at: [x, y - 0.56 * k] }); else FX('ng_B3', x, y - 0.5 * k, { life: 420, s: 0.55, grow: 0.5, mode: 'lighter', a: 0.85, ink: 0.4, spin: 0.03 }); c.hit({ shape: 'circle', x, y, r: L >= 3 ? 1.5 : 1.0, m: 1.6, lv: 'heavy', kind: 'cut' }); NF.dust(x, y, k, 1.2); stop(4); shake(4); } } },
      sheathed_retreat: { post(c, t) { const s = S0(c), L = lv(), k = c.hh;
          if (L >= 3 && t === c.a.T - 6) { const d = G.RPG.d(); d.qi = Math.min(100, (d.qi || 0) + 5); }
          if (L >= 5 && t === s) { if (!kton()) FX('ng_D1', H.x + c.f * 0.4 * k, H.y - 0.3 * k, { f: c.f, life: 460, s: 0.6, sy: 0.6, sx0: 0.3, sx1: 1.3, ax: 0, mode: 'lighter', a: 0.9, ink: 0.5 });   /* r3.738.0：有交接元件時不疊第二道（A04 已是同方向直線斬） */ c.hit({ shape: 'line', len: 3.0, w: 0.45, m: 1.2, lv: 'mid', kind: 'cut' }); } } },
      open_guard: {} };
    const MINE = {}, ORIG = {}, OCTR = { f: null };
    for (const id in X) { const x = X[id]; MINE[id] = function (c, t) { if (x.pre) try { x.pre(c, t); } catch (e) { console.warn('katlv', id, e); } const o = ORIG[id], r = o ? o.call(this, c, t) : undefined; if (x.post) try { x.post(c, t); } catch (e) { console.warn('katlv', id, e); } return r; }; }
    /* 見切：Lv3 看穿時間 0.25 → 0.4 秒；Lv5 看穿後追加一刀 */
    const MYCTR = function (c, e) { const L = lv(), t0 = H.t, perfect = t0 <= (L >= 3 ? 24 : 15); if (perfect && t0 > 15) H.t = 15; let r; try { r = OCTR.f && OCTR.f.call(this, c, e); } finally { if (H.t === 15 && t0 > 15) H.t = t0; }
      if (perfect && L >= 5 && e) { c.a.T = Math.max(c.a.T, (c.a.mvx._ct = H.t) + 16); c.later(10, () => { sw(c, { a0: 1.0, a1: -2.2, sq: 0.6, r: 1.35, m: 2.0, lv: 'heavy', crit: true, stun: 30, kt: 'M04' }); stop(6); shake(4); }); } return r; };
    const apply = () => { const D = MV2.D.katana; for (const id in MINE) { const d = D[id]; if (!d) continue; if (d.run !== MINE[id]) { ORIG[id] = d.run; d.run = MINE[id]; } }
      const g = D.open_guard; if (g && g.counter && g.counter !== MYCTR) { OCTR.f = g.counter; g.counter = MYCTR; }
      const B = W.BY.katana; for (const id in MVD) { if (D[id] && D[id].d !== MVD[id]) D[id].d = MVD[id]; if (B && B.mv) for (const m of B.mv) if (m.id === id && m.d !== MVD[id]) m.d = MVD[id]; } };
    apply(); setInterval(() => { try { apply(); } catch (e) { } }, 1000);
    { const hs0 = G.heroStep; G.heroStep = function () { if (W.curId() === 'katana') try { apply(); } catch (e) { } return hs0.apply(this, arguments); }; }
  }
  boot();
})();
