/* ==========================================================================
 * 檔案    : js/282_gd_guard.js
 * 版本    : r3.841.0  (2026-12-25)　出怪改成隨機組合（每章 5～6 組、不連續重複）；第一章擊退赤鬼真的出赤鬼；鐵藏不再混在小怪裡；兩岸城橋未修好前橋上沒有人；外傳士兵會攻擊；白丸守門減傷恢復
 * 舊版    : r3.463.0  (2026-12-05)　新增：外傳守軍參戰
 * 說明    : ・峽谷吊橋「守住吊橋」（G02）、沿岸平原「守住路障」（G05）守的時候：士兵 2 名＋火槍兵 1 名一起打（281 地圖友軍）。
 *             士兵隊長沒有攻擊動作，照舊站著（270）。守住後士兵收回，回到原本站著聊天的樣子（270 的 NPC 再出現）。
 *           ・平時站崗：吊橋（斷掉前）、沿岸平原（守住路障後），妖怪走近就上前打，打完走回原位。
 *           ・數值：地圖等級（敵人等級）的成長曲線；會受傷不會死，低血量退回原位回血。
 * 依賴    : 281_mapally（G.MALLY）、53_quest（Q.hold）、270_gdscene（站崗 NPC，守的時候隱藏）
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC;
  const POS = { G02: { q: 'gd_m1', u: [['n_gd_soldier', 620, 650], ['n_gd_soldier', 560, 700], ['n_gd_soldier_gun', 470, 620, 1]] },
    G05: { q: 'gd_m2', u: [['n_gd_soldier', 1060, 560], ['n_gd_soldier', 960, 600], ['n_gd_soldier_gun', 760, 548, 1]] } };
  /* 平時：站崗的士兵，附近有妖怪就上前打，打完走回原位（站崗的人在 270，參戰時先收起） */
  const DUTY = { G02: { ok: () => !F().gd_bridge_broken, u: [['n_gd_soldier', 620, 650]] },
    G05: { ok: () => !!F().gd_barricade, u: [['n_gd_soldier', 1060, 560], ['n_gd_soldier_gun', 760, 548, 1]] } };
  const F = () => G.SAVE.data.flags || {}, mine = map => G.MALLY.list.filter(s => s.gdg && s.map === map);
  G.GDGUARD = { on: map => !!G.MALLY && G.MALLY.list.some(s => s.map === map && /^n_gd_soldier/.test(s.u)) };
  const R6 = () => G.HERO_H * 6, near = (x, y, r) => G.E.some(e => e.st !== 'dead' && e.hp > 0 && !e.ally && !e.train && (e.delay || 0) <= 0 && Math.hypot(e.x - x, (e.y - y) * 1.4) < r);
  const post = (x, y) => (SC.snap && SC.snap(x, y, 'walk', 120)) || [x, y];
  function put(L, o) { const lv = Math.max((SC.def && SC.def.lv) || 1, G.RPG.d().lv || 1);
    for (const [u, x, y, rg] of L) { const q = post(x, y); const s = G.MALLY.spawn(Object.assign({ map: SC.id, u, x: q[0], y: q[1], lv, rg: !!rg, hpK: 0.8, atkK: rg ? 1.2 : 1, leash: R6(), face: 1, name: rg ? '火槍兵' : '士兵' }, o)); s.gdg = 1; } }
  const drop = map => { const L = G.MALLY.list; for (let i = L.length - 1; i >= 0; i--) if (L[i].gdg && L[i].map === map) L.splice(i, 1); };
  let on = null, md = '', calm = 0;
  setInterval(() => { try { const Q = G.QST, M = G.MALLY; if (!Q || !M || G.mode !== 'play') return; const id = SC.id, P = POS[id], h = Q.hold, r = G.QSTAGE && G.QSTAGE.R;
      if (on && on !== id) { drop(on); on = null; }
      if (!P || SC.trans) return;
      const act = (h && h.q && h.q.id === P.q) || (r && r.o && r.o.map === id);   /* 守住吊橋／守住路障：新舊兩種守點都算 */
      if (act) { if (on !== id || md !== 'hold') { drop(id); put(P.u); on = id; md = 'hold'; } return; }
      if (on && md === 'hold') { drop(id); on = null; }
      const D = DUTY[id], boss = G.BOSS && G.BOSS.enc && !G.BOSS.enc.done;
      if (!on) { if (!D.ok() || boss || G.DLG.active() || G.GDGUARD.on(id)) return; if (D.u.some(([, x, y]) => near(x, y, R6() * 0.8))) { put(D.u); on = id; md = 'duty'; calm = 0; } return; }
      if (boss || !D.ok() || G.MALLY.list.some(s => !s.gdg && s.map === id && /^n_gd_soldier/.test(s.u))) { drop(id); on = null; return; }   /* 路障入侵另有守軍上場時，站崗的先退 */
      const L = mine(id); calm = L.some(s => s.tg || s.st === 'atk' || Math.hypot(s.x - s.hx, s.y - s.hy) > 12) ? 0 : calm + 1;
      if (calm > 4) { drop(id); on = null; } } catch (x) {} }, 500);
})();
