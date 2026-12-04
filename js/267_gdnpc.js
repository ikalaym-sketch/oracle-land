/* ==========================================================================
 * 檔案    : js/267_gdnpc.js
 * 版本    : r3.433.0  (2026-12-05)　新增：外傳 NPC 整理
 * 說明    : ・聖露西亞港（E02）：「獵魔兌換」原本是塞拉旁邊另一個點 → 收進亞瑟本人（外傳二結束後，跟亞瑟說話可選「聊聊／獵魔兌換」）。
 * 依賴    : 245_vp_base（居民記號 vpres_n_ep_hunter_m）、256_items（vpk_shop、ITEMS.shopVP）、04_hub（HUB.marks）
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC, F = () => G.SAVE.data.flags;
  setInterval(() => { try { const HB = G.HUB; if (!HB || !HB.marks || SC.id !== 'E02' || SC.trans) return;
      if (HB.marks.some(m => m.id === 'vpk_shop')) HB.marks.forEach(m => { if (m.id === 'vpk_shop') { m.x = -9999; } });   /* 留著（移到畫面外），256 才不會一直補回 */
      const a = HB.marks.find(m => m.id === 'vpres_n_ep_hunter_m'); if (!a || a._shop || !F().vp_end) return; const r0 = a.run; a._shop = 1;
      a.run = () => G.DLG.start([{ who: '亞瑟', text: '……東方的劍士。有事？' }, { choice: [{ label: '聊聊', then: [{ do: () => r0() }] },
        { label: '獵魔兌換', then: [{ do: () => G.ITEMS && G.ITEMS.shopVP && G.ITEMS.shopVP() }] }, { label: '離開', then: [] }] }]); } catch (e) {} }, 500);
})();
