/* ============================================================
 * 檔名    : 193_storyfirst.js
 * Version : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.284.0  (2026-12-01)　新增。副本頭目地圖「劇情優先」：任務要在頭目地圖見某人時，這一趟不開打，人站好直接演劇情
 * 內容    : ・G.BOSS.mapStart 外包一層：HOLD[地圖]() 為真＝這一趟不叫出頭目（下次再來照常可打）。
 *           ・出雲大社最深處（D_IZUMO_04）：城戰第 5 段「到最深處見安倍晴明」進行中 → 晴明站在殿前，直接對話（原本要先打倒晴明才說話）。
 *           ・寒風雪原（D_EZO_03）：「北方的織娘」「爐火與熊靈」進行中 → 不叫出熊靈試影，只打任務本身的敵人。
 * 依賴    : 26_boss（mapStart）、53_quest（STAT、qs）、157_hubwar（w5c 的晴明對話）
 * ============================================================ */
(function () {
  'use strict';
  const Q = G.QST; if (!Q) return;
  const qs = id => ((G.SAVE.data.qs || {})[id]) || null, onStep = (id, s) => { const x = qs(id); return !!(x && !x.done && x.s === s); };
  const HOLD = {
    D_IZUMO_04: () => onStep('hw5', 2),
    D_EZO_03: () => (Q.active && (Q.active('c9_m2') || Q.active('dg_ezo'))) };
  G.STORYFIRST = { HOLD, held: id => !!(HOLD[id] && HOLD[id]()) };
  if (Q.STAT && !Q.STAT['安倍晴明']) Q.STAT['安倍晴明'] = ['b_seimei', 1.0];
  (function hk(n) { n = n || 0; if (!G.BOSS || !G.BOSS.mapStart) { if (n < 300) setTimeout(() => hk(n + 1), 100); return; }
    const ms0 = G.BOSS.mapStart; G.BOSS.mapStart = function (id, d, o) { try { if (HOLD[id] && HOLD[id]()) return true; const Q9 = G.QST; if (Q9 && Q9.L.some(q => /^kga_/.test(q.id) && Q9.active(q.id) && (Q9.cur(q.id) || {}).map === id)) return true; /* r3.846.0：劍豪後續故事要在這張圖演 */ } catch (e) {} return ms0.apply(this, arguments); }; })();
})();
