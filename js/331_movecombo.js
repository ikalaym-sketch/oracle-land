/* ==========================================================================
 * 檔案    : js/331_movecombo.js
 * 版本    : r3.836.0  (2026-12-24)　近戰 48 招重做 31 招（打刀 7、野太刀 7、薙刀 9、槍 8：走位、躍起、翻滾、地裂掀岩、踢擊，每把只留一招反擊）；前一招殘留的火焰、延遲爆裂不再打斷下一招；野太刀火焰跟屬性變色；長虹突貫沿路貫穿的敵人一起炸開；秘傳提示與招式名稱更新
 * 舊版    : r3.835.0  (2026-12-24)　鐵砲、和弓 24 招重做（走位、躍起、翻滾、爆炸地裂、命中加寬、每把只留一招反擊）；貼身開槍打空修正；沉蓄、一點突改 0.75 秒蓄滿；勾玉屬性攻擊卡頓修正
 * 舊版    : r3.714.0  (2026-12-12)　戰鬥第一輪：天羽羽矢標記算成功、連段長蓄快蓄、鐵砲太早／太晚＋落點、野太刀推進接招收住、薙刀車輪圈界閃避
 * 舊版    : r3.694.0  (2026-12-12)　刀光：迴轉招疊環形素材（回身分月 ng_B2、回身／環斜 SL4、反旋 ng_B1→SL4）；長槍刺擊圖分開（長驅 TH1、點星／側突 TH2、雙穗 yr_tip、一點突 yr_pierce、昇穗加 TH8、石突加 SL9）；野太刀長線 yr_beam。全部經 304 依屬性上色
 *           r3.693.0  (2026-12-12)　側突側跳改往前方敵人那一排靠（原本側跳離開、刺空）
 *           r3.692.0  (2026-12-12)　第二批：招式本身動作（13 招加追擊段、納刀退居合收尾慢動作）
 *           r3.691.0  (2026-12-12)　新增：招式（12 招）連段系統第一批（依 claude/2026-12-12_0430_MOVE_COMBO_PLAN_v1）
 * 說明    : 讓招式一招接一招時敵人被「黏住」、連續挨打（格鬥遊戲連段感）。按鍵與冷卻不動。
 *           ・打中就能接：招式打中後 4 格即可按下一招（同鍵下一段或別的鍵）。
 *           ・連段：招式打中後 0.6 秒內再出招打中＝連段數 +1；連段中被打的敵人持續硬直。
 *           ・擊退：起手、連接招在連段中擊退 ×0.25（敵人留在刀的範圍內）；收尾招照原值。
 *           ・吸附：連段中出下一招，往被連段的敵人貼近（最多 0.8 個身高，分 5 格）。
 *           ・衝刺招撞到敵人就停（衝刺貼上，不再衝過頭揮空）：踏步引刃、推進重心、滑翼、側突、長驅。
 *           ・挑空：挑刃散勢、落脊、低葉、昇穗打中＝把敵人挑上天；空中被招式打中＝再挑一點（停空），可以一路追打。
 *           ・砸地：收尾重擊（落斬收勢、定地破、沉葉、石突）打到空中的敵人＝砸回地面＋地裂。
 *           ・越連越重：連段 3／5／8 招停頓 +1／+2／+3、震動加大；每多一招傷害 +5%（上限 +30%）；連段中打死＝慢動作。
 *           ・刻意後退的招在連段中照做，下一招自動貼回敵人；沉步怒斬連段中蓄力加快（約 0.25 秒）。弓、鐵砲不吸附、後退照做。
 * 依賴    : 03_actors（G.heroStep、H.act.mvx、canCancel 讀 a.c.cx）、77_moves（mvx、ctx.hit 先 damageOni 後設 kb）、110（G.KT.lift）、170（G.GRFX）
 * ========================================================================== */
'use strict';
(function () {
  const H = G.H, SC = G.SC, HH = () => G.HERO_H, S = y => SC.depth(y);
  const MC = G.MCOMBO = { on: true, n: 0, last: -99, tk: 0, tg: new Set() };
  const DASH = new Set(['step_cut', 'advancing_weight', 'gliding_wing', 'side_gap', 'long_pierce']);
  const LAUNCH = { falling_ridge: 1.8 };   /* 昇月斬、撩天翼、挑穗追天：高度跟招式等級走，由招式自己挑 */
  const SLAM = new Set(['downward_finish', 'sinking_leaf', 'shaft_break']);
  const LONG = new Set(['sinking_charge']);
  const RNG = () => /yumi|teppo/.test((G.WPN && G.WPN.curId && G.WPN.curId()) || '');   /* 弓、鐵砲的招式自己會走位：不吸附貼身、後退照做 */
  const GAP = 36;   // 0.6 秒
  /* ---------- 第二批：招式追擊段（第一下打中後才接，沿用原招方向的刀幕＝新刀光＋屬性）；d＝第一下後第幾格 ---------- */
  const SL = (d, a0, a1, o) => Object.assign({ d, k: 's', a0, a1, r: 1.3, w: 0.4, sq: 1, sw: 4, life: 14, m: 0.45, lv: 'mid', arc: 2.4, kb: 0.4, hf: 2 }, o || {});
  const HT = (d, o) => Object.assign({ d, k: 'h', shape: 'circle', r: 1.2, m: 0.5, lv: 'heavy', kb: 0.5 }, o || {});
  const FU = {
    diagonal_lane: [SL(6, 1.0, -2.1, { sq: 0.8, rot: 0.25 })],                    // 斜線截路：斜下後反手斜上補一刀
    arc_step: [SL(7, -2.0, 0.9, { r: 1.35 })],                                    // 弧步：繞側再斬
    leaving_cut: [HT(7, { m: 0.45, lv: 'mid' }), HT(13, { m: 0.6 })],             // 離刃：延遲斬連爆
    side_wave: [SL(7, 1.0, -2.2, { r: 1.6, sq: 0.55, w: 0.45 })],                // 側浪：回掃
  };
  function follow(a, e) { const L = FU[idOf(a)], c = a.mvx && a.mvx.c; if (!L || !c) return; const t0 = H.t;
    a._mcMin = Math.min(a.T, t0 + L[L.length - 1].d + 4);
    for (const s of L) G.STORY.later(s.d, () => { if (H.act !== a && H.act) return; try {
      if (s.k === 's') c.slash(Object.assign({}, s, { face: s.back ? -a.face0 : a.face0, col: '255,255,255', edge: '255,255,255' }));
      else if (s.k === 'h') { const k = HH() * S(H.y), x = e && e.st !== 'dead' ? e.x : H.x + a.face0 * k; c.hit(Object.assign({}, s, { x, y: e ? e.y : H.y })); }
    } catch (x) { console.warn('mcombo fu', x); } }); }
  const isMv = a => a && a.mvx && !a.mvx.hiden && a.chainK !== undefined;
  const catOf = a => (a && a.mvx && a.mvx.def && a.mvx.def.cat) || '';
  const idOf = a => (a && a.name) || '';
  const inChain = () => MC.n > 0 && MC.tk - MC.last <= GAP;
  const canLift = e => e && e.st !== 'dead' && !e.boss && !e.bb && (e.ratio || 1) < 2.2;
  const lift = (e, h) => { if (G.KT && G.KT.lift) G.KT.lift(e, h); };
  /* ---------- 命中：連段計數、硬直、傷害加成、停頓、挑空／砸地、可提早接招 ---------- */
  (function hk() { if (!G.damageOni) return setTimeout(hk, 100); const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { const a = H.act, own = !(opt && opt.party) && !G.EXTD(opt);
      /* 上一招留下來的傷害（火痕、延遲爆裂、還在飛的箭）：記在上一招頭上，不能讓現在這招還沒出手就被接掉，也不停頓 */
      const src = G.HITA, late = MC.on && src && src !== a && isMv(src) && e && e.st !== 'dead';
      if (late) { if (!src._mc) { src._mc = { hit: 0, L: new Set() }; if (inChain()) MC.n++; else { MC.n = 1; MC.tg.clear(); } } if (typeof mult === 'number' && MC.n > 1) arguments[1] = mult * (1 + Math.min(0.3, 0.05 * (MC.n - 1)));
        const r = d0.apply(this, arguments); src._mc.hit++; MC.last = MC.tk; MC.tg.add(e); e._mcT = MC.tk; e._mcCat = catOf(src); e._mcA = src; if (!e.boss && !e.bb) e.stun = Math.max(e.stun || 0, GAP); return r; }
      if (!MC.on || !isMv(a) || !e || e.st === 'dead') return d0.apply(this, arguments);
      if (!a._mc) { a._mc = { hit: 0, L: new Set() }; if (inChain()) MC.n++; else { MC.n = 1; MC.tg.clear(); } }
      const n = MC.n; if (typeof mult === 'number' && n > 1) arguments[1] = mult * (1 + Math.min(0.3, 0.05 * (n - 1)));
      const r = d0.apply(this, arguments);
      try { a._mc.hit++; MC.last = MC.tk; MC.tg.add(e); e._mcT = MC.tk; e._mcCat = catOf(a); e._mcA = a;
        /* 提早接招：打中後 4 格 */
        if (a._mc.hit === 1) follow(a, e);
        const c = a.c || (a.c = {}), t4 = Math.max(H.t + 4, a._mcMin || 0); c.cx = a._mcMin ? [a._mcMin, a._mcMin] : [Math.min((c.cx && c.cx[0]) || a.T, t4), Math.min((c.cx && c.cx[1]) || a.T, t4)];
        /* 硬直（頭目不鎖） */
        if (!e.boss && !e.bb) e.stun = Math.max(e.stun || 0, GAP);
        /* 停頓：起 3、連 4、收 10；連段加成 */
        const cat = catOf(a), base = cat === '收' ? 10 : cat === '連' ? 4 : 3, bonus = n >= 8 ? 3 : n >= 5 ? 2 : n >= 3 ? 1 : 0; if (own) G.hitstop = Math.max(G.hitstop || 0, base + bonus);
        if (own) SC.shake = Math.max(SC.shake || 0, (cat === '收' ? 6 : 2) + bonus);
        /* 挑空／空中追擊／砸地 */
        const id = idOf(a), airborne = (e.lz || 0) > 4;
        if (canLift(e)) { if (LAUNCH[id] && !a._mc.L.has(e)) { a._mc.L.add(e); lift(e, LAUNCH[id]); }
          else if (SLAM.has(id) && airborne) { e.lzv = -Math.abs(e.lzv || 0) - 9; e.stun = Math.max(e.stun || 0, 40); const GR = G.GRFX, k = HH() * S(e.y); if (GR && !a._mc.slam) { a._mc.slam = 1; G.STORY.later(6, () => { try { GR.crack(e.x, e.y, k, 1.1, 120); GR.boom(e.x, e.y, k, 0.8, 0); } catch (x) {} }); } G.hitstop = Math.max(G.hitstop || 0, 12); }
          else if (airborne && cat !== '收') lift(e, 0.35 + Math.min(0.3, (e.lz || 0) / (HH() * S(e.y)) * 0.1)); }
        if ((e.hp <= 0 || e.st === 'dead') && n >= 3) G.slowT = Math.max(G.slowT || 0, 16);
      } catch (x) { console.warn('mcombo', x); }
      return r; }; })();
  /* ---------- 每格：吸附、衝刺貼上、後退改原地、擊退縮小、長蓄快轉 ---------- */
  (function hs() { if (!G.heroStep) return setTimeout(hs, 60); const s0 = G.heroStep; G.heroStep = function () { MC.tk++; const a = H.act;
      if (!MC.on) return s0.apply(this, arguments);
      /* 新招開始 */
      if (isMv(a) && !a._mcs) { a._mcs = 1; const ch = inChain(), pa = MC.pa, back = !!(pa && (H.x - pa.x) * pa.f < -HH() * S(H.y) * 0.5); MC.pa = { x: H.x, f: a.face0 || H.face };   /* 上一招往後退了半個身高以上 → 這一招貼得更遠，連段不會斷 */ a._mcChain = ch; const id = idOf(a), pv = MC.prevId; MC.prevId = id;
        const PUSH = ch && pv === 'advancing_weight';   /* r3.714.0：野太刀推進後接招——先收住被推遠的敵人，再多補一步（單發推進照舊推遠） */
        if (PUSH) for (const e of MC.tg) if (e.st !== 'dead' && !e.boss && !e.bb) e.kb = (e.kb || 0) * 0.2;
        if (ch && catOf(a) !== '架') { let best = null, bd = 1e9; for (const e of MC.tg) if (e.st !== 'dead' && G.E.includes(e)) { const d = Math.abs(e.x - H.x) + Math.abs(e.y - H.y) * 1.5; if (d < bd) { bd = d; best = e; } }
          if (best && !RNG()) { const k = HH() * S(H.y), want = best.x - Math.sign(best.x - H.x || H.face) * (k * 0.4 + G.bodyX(best)), dx = want - H.x, cap = k * (PUSH ? 1.8 : back ? 2.0 : 0.8); H.face = Math.sign(best.x - H.x) || H.face; a.face0 = H.face; a._mag = { dx: Math.max(-cap, Math.min(cap, dx)) / 5, dy: Math.max(-k * 0.3, Math.min(k * 0.3, best.y - H.y)) / 5, n: 5 }; } }
        if (LONG.has(id) && ch) a._fast = 1; }
      if (a && a._mag && a._mag.n > 0) { H.x += a._mag.dx; H.y += a._mag.dy; a._mag.n--; }
      const x0 = H.x, y0 = H.y, hit0 = new Map(); for (const e of G.E) hit0.set(e, e.kb);
      let r = s0.apply(this, arguments);
      /* 長蓄力：連段中快轉到出手前 */
      if (a && a._fast && H.act === a) { const chg = () => !!(a.mvx && a.mvx.mode === 'ch');   /* r3.714.0：蓄力中 a.T 每格改成 t+30，舊條件永遠不成立 → 連段裡要等滿 3 秒；改成蓄力階段一律快轉（約 0.4 秒蓄滿） */
        if (chg() && !a._fastTag) { a._fastTag = 1; G.NUMS && G.NUMS.push({ x: H.x, y: H.y - HH() * S(H.y) - 12, v: '快蓄', t: 0, col: '#ffd76a' }); }
        for (let i = 0; i < 2 && H.act === a && !(a._mc && a._mc.hit) && (chg() || H.t < a.T - 30); i++) s0.apply(this, arguments); }
      if (a && H.act === a && isMv(a)) { const k = HH() * S(H.y), id = idOf(a), dx = H.x - x0;
        /* 側突：側跳改成往前方最近敵人那一排靠（跳完槍頭對準），沒有敵人才照原方向側跳 */
        if (id === 'side_gap' && H.t <= 10) { let tg = null, bd = 1e9; for (const e of G.E) { if (e.st === 'dead' || e.delay > 0 || e.ally) continue; const rel = (e.x - H.x) * (a.face0 || H.face), dy = Math.abs(e.y - y0); if (rel > -k * 0.2 && rel < k * 2.6 && dy < k * 1.2 && rel + dy * 2 < bd) { bd = rel + dy * 2; tg = e; } }
          if (tg) H.y = y0 + (tg.y - y0) * 0.35; }
        /* 衝刺撞到敵人就停 */
        if (DASH.has(id) && dx * (a.face0 || H.face) > 0) for (const e of G.E) { if (e.st === 'dead' || e.delay > 0 || e.ally) continue; const f = a.face0 || H.face, rel = (e.x - H.x) * f;
          const bx = G.bodyX(e); if (Math.abs(e.y - H.y) < k * 0.5 && rel > -k * 0.2 && rel < k * 0.4 + bx && (e.x - x0) * f > 0) { H.x = e.x - f * (k * 0.4 + bx); break; } }
        /* 連段中起手／連接招擊退縮小 */
        if (catOf(a) !== '收') for (const e of G.E) if (e._mcT === MC.tk && e._mcA === a && e.kb && e.kb !== hit0.get(e)) e.kb *= 0.25; }
      return r; }; })();
  /* ---------- 直刺：長驅、側突、長虹突貫各用各的刺光圖（沒有交接外形時的替代）；走 304 上色（跟屬性） ---------- */
  const STAB = { long_pierce: 'ep_TH1', side_gap: 'ep_TH2', long_line: 'yr_beam' };
  (function fxb() { const SF = G.SLASHFX; if (!SF || !SF.addIm || !SF.stab) return setTimeout(fxb, 80);
    for (const n of ['TH1', 'TH2']) { const im = new Image(); im.onload = () => SF.addIm('ep_' + n, im); im.src = 'a/p/ep/' + n + '.webp'; }
    const st0 = SF.stab; SF.stab = function (img, x0, y, f, L, ang, o) { const a = H.act, id = a && a.mvx && !a.mvx.hiden ? a.name : ''; if (img === 'ng_C1' && STAB[id] && SF.hasIm(STAB[id])) img = STAB[id]; return st0.call(this, img, x0, y, f, L, ang, o); };
  })();
  /* ---------- 連段數顯示：沿用既有 COMBO 墨字（G.COMBO.n 若存在就同步） ---------- */
})();
