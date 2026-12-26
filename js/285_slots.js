/* ==========================================================================
 * 檔案    : js/285_slots.js
 * 版本    : r3.853.0  (2026-12-26)　攻寨重新設計：白天／晚上、五波增援、士兵會被打與退回本陣、本陣旗、撞門車會壞；任務人物遇妖怪躲避與退後；任務點不再多補人；天下爭霸卡片文字小修
 * 舊版    : r3.832.0  (2026-12-23)　戰鬥成長改制（裝備點數、會心、修練、武技係數）；白丸護衛改頭目減傷；困難以上舊章節敵人跟上主角等級；傷害數字重新設計；圖鑑補齊外傳與守護之龍；四套舊外觀換 400px
 * 舊版    : r3.812.0  (2026-12-19)　終章：等名額繞圈、包抄、遠程放箭都改看目前目標（盟友），不再一律衝主角
 * 舊版    : r3.807.0  (2026-12-18)　困難以上近戰名額+1；外圈繞得更近
 * 舊版    : r3.565.0  (2026-12-09)　打怪節奏②：敵人出手更快更頻繁（各難度同比例）
 * 舊版    : r3.564.0  (2026-12-09)　打怪節奏①：野外清空 6 秒再生、一波 ×1.35、剩 2 隻就補；野外 NPC 保護區
 * 說明    : ・每個被打的對象同時只讓幾隻敵人出手（近戰、遠程分開算）：
 *             主角：近戰 3、遠程 2；建築、本陣：近戰 4、遠程 2；其他（夥伴、合戰士兵、英靈、守軍…）：近戰 2、遠程 1。
 *           ・敵人要先拿到名額才會起手（普攻、招式、放箭開槍）；拿到後保留 2 秒（涵蓋前搖到收招），再出手時續約。
 *             沒拿到就不出手、稍後再試（G.SLOT.ok 回 false），會去找別的目標（合戰）或在旁邊等。
 *           ・頭目、頭目戰小兵不受限。名額過期、敵人倒下自動釋放。
 *           ・r3.471.0：等不到名額的敵人退到外圈繞（起步錯開、速度方向不同、偶爾停下換向），每隔一陣子看有沒有空位；外圈半徑、主角名額、重試間隔隨難度。
 * 依賴    : 03_actors（oniStep 普攻起手）、131_foes（遠程放箭）、139_foeai（招式 tryMove）、93_kassen／235_rg_war（合戰 foeStep）
 * ========================================================================== */
'use strict';
(function () {
  const RG = new Set(['ashiyumi', 'ashigun', 'bandit_archer', 'doma_archer', 'skelgun']);
  const isR = e => e._fc === 'ranged' || RG.has(e.type);
  const CAP = { hero: [3, 2], struct: [4, 2], unit: [2, 1] };
  /* r3.471.0：難度影響——主角名額（輕鬆 2/1、普通 3/2、困難 3/2、修羅 4/2、無間 4/3）、外圈半徑、等待多久再試 */
  const di = () => { const v = G.SAVE && G.SAVE.data ? G.SAVE.data.gdiff : 1; return v === undefined ? 1 : Math.max(0, Math.min(4, v)); };
  const HCAP = [[3, 1], [4, 2], [5, 2], [6, 2], [6, 3]], RK = [2.0, 1.6, 1.5, 1.4, 1.3],   /* r3.807.0：困難以上近戰名額 +1；外圈繞得更近 */ RT = [49, 35, 27, 20, 14];   /* r3.564：各難度近戰名額 +1、等待反應 ×0.7（難度之間比例不變） */
  const M = new WeakMap(), HOLD = 120, GAP = [18, 12, 0, 0, 0];
  const kindOf = t => t === G.H || (t && t.hero) ? 'hero' : (t && (t.b || t.base || t.wo || t.camp)) ? 'struct' : 'unit';
  const keyOf = t => !t ? null : t.hero ? G.H : t._cu ? t : (t.u || t.b || t);
  function ok(e, t, rk) { if (!e || !t || e.boss || e.bb || e.elite === '霜巨人王') return true; const k = keyOf(t); if (!k || typeof k !== 'object') return true;
    let s = M.get(k); if (!s) M.set(k, s = { m: new Map(), r: new Map() }); const r = rk !== undefined ? rk : isR(e), L = r ? s.r : s.m, kd = kindOf(t), cap = (kd === 'hero' ? HCAP[di()] : CAP[kd])[r ? 1 : 0];
    for (const [o, x] of L) if (x < G.t || o.st === 'dead' || !(o.hp > 0)) L.delete(o);
    /* r3.832.0：輕鬆、普通——圍著主角的敵人錯開出手（輕鬆 18 格、普通 12 格）；困難以上不錯開，保留包圍壓力 */
    const gp = kd === 'hero' ? GAP[di()] : 0; if (gp && G.t - (s.last || -99) < gp && s.lastE !== e) { e.cd = Math.max(e.cd || 0, gp - (G.t - s.last) + Math.random() * 4); return false; }
    if (L.has(e) || L.size < cap) { L.set(e, G.t + HOLD); s.last = G.t; s.lastE = e; return true; }
    e.cd = Math.max(e.cd || 0, 20 + Math.random() * 20); if (!e.kz && !e._rg && !(e._wt > G.t)) { e._wt = G.t + 99999; e._wd = G.t + Math.random() * 36; e._rt = G.t + RT[di()] * (0.7 + Math.random() * 0.6); e._ang = null; } return false; }
  function free(e, t, rk) { const k = keyOf(t); if (!k || typeof k !== 'object') return true; const s = M.get(k); if (!s) return true; const r = rk !== undefined ? rk : isR(e), L = r ? s.r : s.m, kd = kindOf(t), cap = (kd === 'hero' ? HCAP[di()] : CAP[kd])[r ? 1 : 0];
    let n = 0; for (const [o, x] of L) if (x >= G.t && o.st !== 'dead' && o.hp > 0 && o !== e) n++; return n < cap; }
  /* ---------- 沒拿到名額：退到外圈、慢慢繞（各自起步時間、速度、方向、停頓都不同），每隔一陣子看有沒有空位 ---------- */
  const tgtOf = e => (G.PARTY && (G.PARTY.list.length || (G.DECOY && G.DECOY()) || (G.SUPT && G.SUPT().length) || (G.QLURE && G.QLURE(e))) ? G.PARTY.targetOf(e) : G.H);   /* r3.812.0：補上 QLURE（終章盟友、任務保護對象），等名額時繞目前的目標，不再一律繞主角 */
  function circle(e) { e.t++; if (e.flash > 0) e.flash--; G.enemyDebStep && G.enemyDebStep(e); const T = tgtOf(e); if (!T) { e._wt = 0; return; }
    if (e.cd > 0) e.cd--; const SC = G.SC, k = G.HERO_H * SC.depth(T.y), dx = e.x - T.x, dy = e.y - T.y;
    if (G.t >= e._rt) { e._rt = G.t + RT[di()] * (0.7 + Math.random() * 0.6); if (free(e, T) && Math.random() < 0.4 + 0.12 * di()) { e._wt = 0; return; } }   /* 有空位也不一定馬上上，錯開輪替 */
    e.face = Math.sign(-dx) || e.face; if (G.t < e._wd) { e.mv = 0; return; }   /* 起步錯開：先在原地站一下 */
    if (e._ang == null) { e._ang = Math.atan2(dy / 0.45, dx); e._av = (Math.random() < 0.5 ? -1 : 1) * (0.004 + Math.random() * 0.01); e._rr = RK[di()] * (0.85 + Math.random() * 0.3); e._pz = 0; }
    if (e._pz > 0) { e._pz--; e.mv = 0; return; } if (Math.random() < 0.006) { e._pz = 20 + Math.random() * 50; if (Math.random() < 0.4) e._av = -e._av; }   /* 偶爾停下、換方向 */
    e._ang += e._av; const R = e._rr * k + (G.bodyX ? G.bodyX(e) * 1.6 : 0) * (1 + 0.15 * (4 - di()) / 4), px = T.x + Math.cos(e._ang) * R, py = T.y + Math.sin(e._ang) * R * 0.45, mx = px - e.x, my = py - e.y, d = Math.hypot(mx, my);
    if (d < 4) { e.mv = 0; return; } const sp = (d > k * 0.8 ? 1.25 : e.sm ? 1.0 : 0.85) * Math.min(1, d / 20); if (G.tryMove) G.tryMove(e, mx / d * sp, my / d * sp * 0.6); e.face = Math.sign(-dx) || e.face; }
  (function hk() { if (!G.oniStep || !G.tryMove) return setTimeout(hk, 60); const o0 = G.oniStep;
    G.oniStep = function (e) { if (e && e._ent && e.st !== 'dead' && e.hp > 0) return e._ent(e);   /* 攻寨：進場走位，走完才開始打 */ const r = (e && e._wt > G.t && e.st === 'walk' && !e.kz && !e._rg && !e.boss && !e.bb && !(e.delay > 0) && !(e.stun > 0) && !e.kb && e.hp > 0) ? circle(e) : o0.apply(this, arguments); if (G.EGUARD && e && !e.kz && !e._rg) G.EGUARD(e); return r; }; })();   /* r3.564：出口、NPC 保護區（03 的 G.EGUARD） */
  G.SLOT = { ok, free, CAP, HCAP, count: t => { const s = M.get(keyOf(t)); return s ? [s.m.size, s.r.size] : [0, 0]; } };
})();
