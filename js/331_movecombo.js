/* ==========================================================================
 * 檔案    : js/331_movecombo.js
 * 版本    : r3.691.0  (2026-12-12)　新增：招式（12 招）連段系統第一批（依 claude/2026-12-12_0430_MOVE_COMBO_PLAN_v1）
 * 說明    : 讓招式一招接一招時敵人被「黏住」、連續挨打（格鬥遊戲連段感）。按鍵與冷卻不動。
 *           ・打中就能接：招式打中後 4 格即可按下一招（同鍵下一段或別的鍵）。
 *           ・連段：招式打中後 0.6 秒內再出招打中＝連段數 +1；連段中被打的敵人持續硬直。
 *           ・擊退：起手、連接招在連段中擊退 ×0.25（敵人留在刀的範圍內）；收尾招照原值。
 *           ・吸附：連段中出下一招，往被連段的敵人貼近（最多 0.8 個身高，分 5 格）。
 *           ・衝刺招撞到敵人就停（衝刺貼上，不再衝過頭揮空）：踏步引刃、推進重心、滑翼、側突、長驅。
 *           ・挑空：挑刃散勢、落脊、低葉、昇穗打中＝把敵人挑上天；空中被招式打中＝再挑一點（停空），可以一路追打。
 *           ・砸地：收尾重擊（落斬收勢、定地破、沉葉、石突）打到空中的敵人＝砸回地面＋地裂。
 *           ・越連越重：連段 3／5／8 招停頓 +1／+2／+3、震動加大；每多一招傷害 +5%（上限 +30%）；連段中打死＝慢動作。
 *           ・連段中後退的招改原地；長蓄力招（沉蓄、一點突、滿弦、穩膛）連段中快轉蓄力（約 0.5 秒）。
 * 依賴    : 03_actors（G.heroStep、H.act.mvx、canCancel 讀 a.c.cx）、77_moves（mvx、ctx.hit 先 damageOni 後設 kb）、110（G.KT.lift）、170（G.GRFX）
 * ========================================================================== */
'use strict';
(function () {
  const H = G.H, SC = G.SC, HH = () => G.HERO_H, S = y => SC.depth(y);
  const MC = G.MCOMBO = { on: true, n: 0, last: -99, tk: 0, tg: new Set() };
  const DASH = new Set(['step_cut', 'advancing_weight', 'gliding_wing', 'side_gap', 'long_pierce']);
  const LAUNCH = { rising_disrupt: 1.6, falling_ridge: 1.8, low_leaf: 1.7, rising_point: 1.7 };
  const SLAM = new Set(['downward_finish', 'planted_break', 'sinking_leaf', 'shaft_break']);
  const LONG = new Set(['sinking_charge', 'focused_point', 'full_aim', 'steady_rifle']);
  const GAP = 36;   // 0.6 秒
  const isMv = a => a && a.mvx && !a.mvx.hiden && a.chainK !== undefined;
  const catOf = a => (a && a.mvx && a.mvx.def && a.mvx.def.cat) || '';
  const idOf = a => (a && a.name) || '';
  const inChain = () => MC.n > 0 && MC.tk - MC.last <= GAP;
  const canLift = e => e && e.st !== 'dead' && !e.boss && !e.bb && (e.ratio || 1) < 2.2;
  const lift = (e, h) => { if (G.KT && G.KT.lift) G.KT.lift(e, h); };
  /* ---------- 命中：連段計數、硬直、傷害加成、停頓、挑空／砸地、可提早接招 ---------- */
  (function hk() { if (!G.damageOni) return setTimeout(hk, 100); const d0 = G.damageOni; G.damageOni = function (e, mult) { const a = H.act;
      if (!MC.on || !isMv(a) || !e || e.st === 'dead') return d0.apply(this, arguments);
      if (!a._mc) { a._mc = { hit: 0, L: new Set() }; if (inChain()) MC.n++; else { MC.n = 1; MC.tg.clear(); } }
      const n = MC.n; if (typeof mult === 'number' && n > 1) arguments[1] = mult * (1 + Math.min(0.3, 0.05 * (n - 1)));
      const r = d0.apply(this, arguments);
      try { a._mc.hit++; MC.last = MC.tk; MC.tg.add(e); e._mcT = MC.tk; e._mcCat = catOf(a); e._mcA = a;
        /* 提早接招：打中後 4 格 */
        const c = a.c || (a.c = {}), t4 = H.t + 4; c.cx = [Math.min((c.cx && c.cx[0]) || a.T, t4), Math.min((c.cx && c.cx[1]) || a.T, t4)];
        /* 硬直（頭目不鎖） */
        if (!e.boss && !e.bb) e.stun = Math.max(e.stun || 0, GAP);
        /* 停頓：起 3、連 4、收 10；連段加成 */
        const cat = catOf(a), base = cat === '收' ? 10 : cat === '連' ? 4 : 3, bonus = n >= 8 ? 3 : n >= 5 ? 2 : n >= 3 ? 1 : 0; G.hitstop = Math.max(G.hitstop || 0, base + bonus);
        SC.shake = Math.max(SC.shake || 0, (cat === '收' ? 6 : 2) + bonus);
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
      if (isMv(a) && !a._mcs) { a._mcs = 1; const ch = inChain(); a._mcChain = ch; const id = idOf(a);
        if (ch && catOf(a) !== '架') { let best = null, bd = 1e9; for (const e of MC.tg) if (e.st !== 'dead' && G.E.includes(e)) { const d = Math.abs(e.x - H.x) + Math.abs(e.y - H.y) * 1.5; if (d < bd) { bd = d; best = e; } }
          if (best) { const k = HH() * S(H.y), want = best.x - Math.sign(best.x - H.x || H.face) * (k * 0.4 + G.bodyX(best)), dx = want - H.x, cap = k * 0.8; H.face = Math.sign(best.x - H.x) || H.face; a.face0 = H.face; a._mag = { dx: Math.max(-cap, Math.min(cap, dx)) / 5, dy: Math.max(-k * 0.3, Math.min(k * 0.3, best.y - H.y)) / 5, n: 5 }; } }
        if (LONG.has(id) && ch) a._fast = 1; }
      if (a && a._mag && a._mag.n > 0) { H.x += a._mag.dx; H.y += a._mag.dy; a._mag.n--; }
      const x0 = H.x, hit0 = new Map(); for (const e of G.E) hit0.set(e, e.kb);
      let r = s0.apply(this, arguments);
      /* 長蓄力：連段中快轉到出手前 */
      if (a && a._fast && H.act === a) { for (let i = 0; i < 7 && H.act === a && !(a._mc && a._mc.hit) && H.t < a.T - 30; i++) s0.apply(this, arguments); }
      if (a && H.act === a && isMv(a)) { const k = HH() * S(H.y), id = idOf(a), dx = H.x - x0;
        /* 後退招在連段中改原地 */
        if (a._mcChain && dx * (a.face0 || H.face) < 0) H.x = x0;
        /* 衝刺撞到敵人就停 */
        if (DASH.has(id) && dx * (a.face0 || H.face) > 0) for (const e of G.E) { if (e.st === 'dead' || e.delay > 0 || e.ally) continue; const f = a.face0 || H.face, rel = (e.x - H.x) * f;
          const bx = G.bodyX(e); if (Math.abs(e.y - H.y) < k * 0.5 && rel > -k * 0.2 && rel < k * 0.4 + bx && (e.x - x0) * f > 0) { H.x = e.x - f * (k * 0.4 + bx); break; } }
        /* 連段中起手／連接招擊退縮小 */
        if (catOf(a) !== '收') for (const e of G.E) if (e._mcT === MC.tk && e._mcA === a && e.kb && e.kb !== hit0.get(e)) e.kb *= 0.25; }
      return r; }; })();
  /* ---------- 連段數顯示：沿用既有 COMBO 墨字（G.COMBO.n 若存在就同步） ---------- */
})();
