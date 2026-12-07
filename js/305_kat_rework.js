/* ==========================================================================
 * 神諭之地 重製版 — 305_kat_rework.js
 * Version : r3.521.0  (2026-12-08)　新增。打刀重整：移除四個特技（一息截隙、半月歸鞘、返脈斷風、翻潮織刃）；舊存檔裝在技能欄的特技自動換成已學會的技；
 *                                     千本櫻、櫻花亂舞補上 Lv10 說明（範圍 +20%、多一段，原本有效果沒寫）。
 * 依賴    : 13_weapons（G.WPN.LIST／BY／slots／lv）、170_wskill（說明寫回在前）
 * ========================================================================== */
'use strict';
(function () {
  const DROP = new Set(['special_breath', 'special_home', 'special_return', 'special_tide']);
  const D10 = { sakura: '範圍 +20%，多一段迴旋斬', sakuramai: '範圍 +20%，多斬一次' };
  function boot() { const W = G.WPN; if (!W || !W.BY || !W.BY.katana || !W.LIST || !W.slots) return setTimeout(boot, 50);
    const clean = () => { const L = W.LIST.find(x => x.id === 'katana'), B = W.BY.katana;
      for (const o of [L, B]) if (o && o.sk && o.sk.some(s => DROP.has(s.id))) o.sk = o.sk.filter(s => !DROP.has(s.id));
      if (B && B.SK) for (const id of DROP) delete B.SK[id];
      for (const o of [L, B]) if (o && o.sk) for (const s of o.sk) if (D10[s.id] && s.d10 !== D10[s.id]) s.d10 = D10[s.id]; };
    clean(); setInterval(clean, 2000);   /* 170 會定時寫回說明，這裡跟著補 */
    const s0 = W.slots; W.slots = function () { const sl = s0.apply(this, arguments);
      try { if (sl && W.curId() === 'katana') for (const k of ['A', 'B']) if (sl[k] && DROP.has(sl[k])) { sl[k] = null; const B = W.BY.katana, nx = B.sk.find(s => s.t === '技' && W.lv(s.id) >= 1 && s.id !== sl.A && s.id !== sl.B); if (nx) sl[k] = nx.id; if (G.SAVE && G.SAVE.markDirty) G.SAVE.markDirty(); } } catch (e) { console.warn('katrw', e); }
      return sl; }; }
  boot();
})();
