/* ==========================================================================
 * 檔案    : js/267_gdnpc.js
 * 版本    : r3.435.0  (2026-12-05)　同一人同時有任務版與居民版時，居民版先收起
 * 舊版    : r3.434.0  (2026-12-05)　任務委託人與其他人太近時自動錯開；小雪進圖疊到人時挪開
 * 舊版    : r3.433.0  (2026-12-05)　新增：外傳 NPC 整理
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
  /* r3.434.0：人擠在一起時錯開（任務委託人和店家、居民、其他記號距離太近 → 委託人往旁邊挪；小雪剛進圖時疊到人 → 小雪往旁邊挪） */
  const vis = o => o && o.x > -999 && o.x < 1e5, lab = o => (o.label || o.name || '').replace(/^[◇談・]+/, '');
  const near = (a, b) => Math.abs(a.x - b.x) < 70 && Math.abs(a.y - b.y) < 28;
  let enterT = 0, lastId = null;
  function others(skip) { const L = []; const HB = G.HUB, QS = G.QST;
    for (const m of (HB && HB.marks) || []) if (vis(m) && lab(m) && !skip.includes(m)) L.push(m);
    for (const n of G.NPC) if (vis(n) && n.name && !skip.includes(n)) L.push(n);
    for (const m of (QS && QS.marks) || []) if (vis(m) && !m.dead && !skip.includes(m) && !skip.includes(m.n)) L.push(m); return L; }
  function shift(objs, from, x0) { const dir = Math.sign(x0 - from.x) || (x0 < 400 ? 1 : -1); for (const d of [1, -1]) { const nx = from.x + dir * d * 84; if (SC.walkable && SC.walkable(nx, objs[0].y)) { for (const o of objs) { o.x = nx; if (o.px !== undefined) o.px = nx; } return true; } } return false; }
  setInterval(() => { try { if (SC.trans || G.DLG.active()) return; if (SC.id !== lastId) { lastId = SC.id; enterT = G.t; }
      const QS = G.QST, HB = G.HUB;
      for (const m of (QS && QS.marks) || []) { if (m._dc || m.dead || !vis(m) || !m.n) continue; if (G.t - enterT < 40) continue; m._dc = 1;
        const twin = ((HB && HB.marks) || []).filter(h => h !== m && lab(h) === lab(m) && Math.abs(h.x - m.x) < 6), skip = [m, m.n].concat(twin), X = G.XUE && G.XUE.o;
        const o = others(skip).find(q => q !== X && near(q, m)); if (o) shift([m, m.n].concat(twin), o, m.x); }
      const X = G.XUE && G.XUE.o; if (X && vis(X) && G.t - enterT > 20 && G.t - enterT < 200 && !X._dc) { const o = others([X]).find(q => near(q, X)); if (o) { X._dc = 1; shift([X], o, X.x); } }
      if (X && G.t - enterT >= 200) X._dc = 0;
      /* r3.435.0：同一個人同時有「任務版」和「居民版」→ 居民版先收起來（任務結束後放回） */
      const QN = new Set(((QS && QS.marks) || []).filter(m => !m.dead && m.n && vis(m.n)).map(m => m.n.name).filter(Boolean)), QO = new Set(((QS && QS.marks) || []).map(m => m.n).filter(Boolean));
      for (const n of G.NPC) { if (!n || QO.has(n) || !n.name) continue; if (QN.has(n.name) && vis(n)) { n._hx = n.x; n.x = -99999; } else if (n._hx !== undefined && !QN.has(n.name)) { n.x = n._hx; n._hx = undefined; } } } catch (e) {} }, 250);
})();
