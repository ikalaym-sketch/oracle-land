/* ==========================================================================
 * 神諭之地 重製版 — 197_slow.js
 * Version : r3.636.0  (2026-12-10)　增益改分來源計時、總和生效（上限 100）；燃燒 0.35／層、冰霜每層緩速 15%、感電受雷傷 +15%、流血每秒 0.36；頭目破韌改破防（硬直 0.5 秒、4 秒防禦歸零＋受傷 +30%）；刪追蹤會心
 * 舊版    : r3.635.0  (2026-12-10)　狀態特效 v2：新零件組裝冰凍／燃燒（層數＝火焰大小）／冰霜（身體變色）／感電／暈眩墨圈／流血／破甲＋頭上圖示列
 * 舊版    : r3.295.0  (2026-12-01)　新增。緩速真的有感
 * 內容    : ・緩速照招式寫的百分比：值 >1 當百分比（40＝40%）、0～1 當比例（0.2＝20%）、1（只標記有緩速）＝40%；限制在 15%～60%。
 *           ・不只走路：整個動作一起變慢（移動、出招前搖、攻擊動作、頭目招式計時），做法跟冰凍的「累積器」一樣——每格只跑 (1－緩速%) 格。
 *             原本各處「走路 ×0.5」拿掉（03_actors、131_foes、139_foeai、158_hubwar2），避免走路被減兩次。
 *           ・頭目也吃緩速，效果減半（40% → 20%）。
 *           ・看得到：身後一道藍色殘影、頭上小字「緩速」。
 *           ・被跳過的那幾格仍照常倒數狀態時間與受擊閃白，緩速持續秒數不會被拉長。
 * 依賴    : 03_actors（oniStep／drawOni）、15_skill（e.db.slow／slowT、enemyDebStep）、26_boss、88_rune（冰凍累積器）。
 * ========================================================================== */
'use strict';
(function () {
  const on = e => !!(e && e.db && e.db.slow > 0 && ((e.db.slowT || 0) > 0 || (e.slowT || 0) > 0 || (e.kzSlow || 0) > 0));
  /* r3.636.0：冰霜 1～2 層也算緩速（每層 15%，頭目減半），只影響動作快慢；畫面用 324 的身體變色，不畫藍色殘影 */
  const frP = e => { const s = e && e.st2; return s && s.fr > 0 && !(s.frz > 0) && e.st !== 'dead' ? 0.15 * Math.min(2, s.fr) * (e.bb || e.boss ? 0.5 : 1) : 0; };
  function pct(e) { return Math.max(pS(e), frP(e)); }
  function pS(e) { if (!on(e) || e.st === 'dead') return 0; const v = e.db.slow; let p = v > 1 ? v / 100 : v < 1 ? v : 0.4; p = Math.max(0.15, Math.min(0.6, p));
    return e.bb || e.boss ? p * 0.5 : p; }
  G.SLOW = { on, pct, k: e => 1 - pct(e) };
  const os0 = G.oniStep; G.oniStep = function (e) { const p = pct(e); if (!p) { if (e) e._slA = 0; return os0.apply(this, arguments); }
    e._slA = (e._slA || 0) + (1 - p); if (e._slA >= 1) { e._slA -= 1; return os0.apply(this, arguments); }
    if (e.flash > 0) e.flash--; G.enemyDebStep && G.enemyDebStep(e); };   // 跳過這一格：只倒數狀態
  const ctx = G.ctx, d0 = G.drawOni;
  G.drawOni = function (e) { const p = pS(e); if (!p || e.alpha === 0) return d0.apply(this, arguments);
    const s = G.SC.depth(e.y), f = e.face || 1; ctx.save(); ctx.translate(-f * (6 + 10 * p) * s, 0); ctx.globalAlpha = 0.5; try { ctx.filter = 'grayscale(1) sepia(1) hue-rotate(175deg) saturate(6) brightness(1.15)'; } catch (x) {}
    try { d0.apply(this, arguments); } catch (x) {} ctx.restore();
    const r = d0.apply(this, arguments);
    const y = e.y - G.HERO_H * (e.size || e.ratio || 1) * s - 6; if (!(G.STFX_V2 && G.STFX2)) { ctx.save(); ctx.globalAlpha = 0.85; G.txt('緩速', e.x, y, 10 * s + 3, '#8fd0ff', 'center', G.FONT_S, 900); ctx.restore(); }
    return r; };
})();
