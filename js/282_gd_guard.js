/* ==========================================================================
 * 檔案    : js/282_gd_guard.js
 * 版本    : r3.463.0  (2026-12-05)　新增：外傳守軍參戰
 * 說明    : ・峽谷吊橋「守住吊橋」（G02）、沿岸平原「守住路障」（G05）守的時候：士兵 2 名＋火槍兵 1 名一起打（281 地圖友軍）。
 *             士兵隊長沒有攻擊動作，照舊站著（270）。守住後士兵收回，回到原本站著聊天的樣子（270 的 NPC 再出現）。
 *           ・數值：地圖等級（敵人等級）的成長曲線；會受傷不會死，低血量退回原位回血。
 * 依賴    : 281_mapally（G.MALLY）、53_quest（Q.hold）、270_gdscene（站崗 NPC，守的時候隱藏）
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC;
  const POS = { G02: { q: 'gd_m1', u: [['n_gd_soldier', 620, 650], ['n_gd_soldier', 560, 700], ['n_gd_soldier_gun', 470, 620, 1]] },
    G05: { q: 'gd_m2', u: [['n_gd_soldier', 1060, 560], ['n_gd_soldier', 960, 600], ['n_gd_soldier_gun', 760, 548, 1]] } };
  let on = null;
  setInterval(() => { try { const Q = G.QST, M = G.MALLY; if (!Q || !M || G.mode !== 'play') return; const P = POS[SC.id], h = Q.hold;
      const act = P && h && h.q && h.q.id === P.q;
      if (act && on !== SC.id) { on = SC.id; const lv = Math.max((SC.def && SC.def.lv) || 1, G.RPG.d().lv || 1);
        for (const [u, x, y, rg] of P.u) { const q = (SC.snap && SC.snap(x, y, 'walk', 120)) || [x, y]; M.spawn({ map: SC.id, u, x: q[0], y: q[1], lv, rg: !!rg, hpK: 0.8, atkK: rg ? 1.2 : 1, leash: G.HERO_H * 6, face: 1, name: rg ? '火槍兵' : '士兵' }); } }
      else if (!act && on) { M.clear(on); on = null; } } catch (x) {} }, 500);
})();
