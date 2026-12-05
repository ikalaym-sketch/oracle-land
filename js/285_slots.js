/* ==========================================================================
 * 檔案    : js/285_slots.js
 * 版本    : r3.470.0  (2026-12-05)　新增：出手名額
 * 說明    : ・每個被打的對象同時只讓幾隻敵人出手（近戰、遠程分開算）：
 *             主角：近戰 3、遠程 2；建築、本陣：近戰 4、遠程 2；其他（夥伴、合戰士兵、英靈、守軍…）：近戰 2、遠程 1。
 *           ・敵人要先拿到名額才會起手（普攻、招式、放箭開槍）；拿到後保留 2 秒（涵蓋前搖到收招），再出手時續約。
 *             沒拿到就不出手、稍後再試（G.SLOT.ok 回 false），會去找別的目標（合戰）或在旁邊等。
 *           ・頭目、頭目戰小兵不受限。名額過期、敵人倒下自動釋放。
 * 依賴    : 03_actors（oniStep 普攻起手）、131_foes（遠程放箭）、139_foeai（招式 tryMove）、93_kassen／235_rg_war（合戰 foeStep）
 * ========================================================================== */
'use strict';
(function () {
  const RG = new Set(['ashiyumi', 'ashigun', 'bandit_archer', 'doma_archer', 'skelgun']);
  const isR = e => e._fc === 'ranged' || RG.has(e.type);
  const CAP = { hero: [3, 2], struct: [4, 2], unit: [2, 1] };
  const M = new WeakMap(), HOLD = 120;
  const kindOf = t => t === G.H || (t && t.hero) ? 'hero' : (t && (t.b || t.base || t.wo || t.camp)) ? 'struct' : 'unit';
  const keyOf = t => !t ? null : t.hero ? G.H : (t.u || t.b || t);
  function ok(e, t, rk) { if (!e || !t || e.boss || e.bb || e.elite === '霜巨人王') return true; const k = keyOf(t); if (!k || typeof k !== 'object') return true;
    let s = M.get(k); if (!s) M.set(k, s = { m: new Map(), r: new Map() }); const r = rk !== undefined ? rk : isR(e), L = r ? s.r : s.m, cap = CAP[kindOf(t)][r ? 1 : 0];
    for (const [o, x] of L) if (x < G.t || o.st === 'dead' || !(o.hp > 0)) L.delete(o);
    if (L.has(e) || L.size < cap) { L.set(e, G.t + HOLD); return true; }
    e.cd = Math.max(e.cd || 0, 20 + Math.random() * 20); return false; }
  G.SLOT = { ok, CAP, count: t => { const s = M.get(keyOf(t)); return s ? [s.m.size, s.r.size] : [0, 0]; } };
})();
