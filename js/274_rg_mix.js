/* ==========================================================================
 * 檔案    : js/274_rg_mix.js
 * 版本    : r3.446.0  (2026-12-05)　外傳結束後就有「異國入侵」（GAIDEN_STORY 第六節）：平時 10%，諸神黃昏期間 15%
 * 舊版    : r3.445.0  (2026-12-05)　新增：諸神黃昏期間，各章野外地圖偶爾混入北歐怪
 * 說明    : ・期間：諸神黃昏開始（rg_open）到最終決戰打完（rg_final）前。
 *           ・地點：第 1～12 章野外地圖（W_Rxx_xx），安全區、這張圖有劇情步驟、頭目戰中不出。
 *           ・機率：每次進圖 15%，混入一小隊北歐怪 3～4 隻（屍鬼、黑暗精靈、狼皮戰士、女巫），地圖原本的妖怪照常出。
 *           ・冰火巨人只在 234 的「冰火巨人入侵」事件出現，這裡不出。
 * 依賴    : 234_ragnarok（旗標）、264_gdroam（busy）、02_scene（snap）、03_actors（spawnOni）、01_assets（enemies）
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC, F = () => G.SAVE.data.flags, RATE = 0.15, L = ['gd_draugr', 'gd_dark_elf', 'gd_ulfhednar', 'gd_volva'];
  const rgOn = () => { const f = F(); return !!(f.rg_open && !f.rg_final); }, on = () => !!F().gd_end, rate = () => rgOn() ? RATE : 0.10;
  const busy = id => { try { return G.GDROAM && G.GDROAM.busy ? G.GDROAM.busy(id) : false; } catch (e) { return true; } };
  function mix(id) { const d = SC.def; if (SC.id !== id || !d || d.safe || busy(id)) return; const H = G.H, n = 3 + (Math.random() < 0.5 ? 1 : 0);
    const bx = H.x + (H.x < 800 ? 1 : -1) * 320, lv = d.lv || (G.RPG.d().lv || 1);
    for (let i = 0; i < n; i++) { const p = (SC.snap && SC.snap(bx + (i - 1.5) * 50, H.y + (i % 2 ? 26 : -26), 'walk', 200)) || [bx, H.y]; const e = G.spawnOni(p[0], p[1], 30 + i * 15, lv, L[Math.floor(Math.random() * L.length)]); if (e) e._rgmix = 1; }
    G.UI.toast(rgOn() ? '雪地裡混著不屬於這裡的怪物——北歐的怪物' : '異國入侵——西方的怪物出現在這裡'); }
  (function hk() { if (!G.STORY || !G.STORY.onEnter) return setTimeout(hk, 80); const en0 = G.STORY.onEnter.bind(G.STORY);
    G.STORY.onEnter = function (id) { const r = en0.apply(this, arguments);
      try { if (on() && /^W_R\d\d_\d\d$/.test(id) && Math.random() < rate()) Promise.resolve(G.ASSET.enemies(L)).then(() => G.STORY.later(120, () => mix(id))); } catch (e) {}
      return r; }; })();
  G.RGMIX = { mix, RATE };
})();
