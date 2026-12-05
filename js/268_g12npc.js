/* ==========================================================================
 * 檔案    : js/268_g12npc.js
 * 版本    : r3.484.0  (2026-12-01)　外傳兌換店改商店頁；場景人物對話不再多生一個；世界樹詩蔻蒂通關後撤
 * 舊版    : r3.440.0  (2026-12-05)　新增：世界樹丘陵改由人物帶路
 * 說明    : ・英靈合戰開戰：地上的「英靈營地：開戰」光圈 → 改成英靈隊長本人站在那裡（RAGNAROK_PLAN 第 4 段的英靈隊長），跟他說話開戰。
 *           ・三扇門（芬里爾／耶夢加得／赫爾）：拱門與傳點全部拿掉 → 詩蔻蒂站在原本三扇門中間，跟她說話選要去哪一扇。
 *             外傳「三扇門」任務開放後（gd_m9 完成）才能選；打過的標「已平定」，可以再去。
 *             這張圖有劇情步驟、合戰進行中時，詩蔻蒂不出現（避免跟劇情裡的她重複）。
 * 依賴    : 264_gdroam（G12 三扇門圖、busy）、234_ragnarok（rgwar 記號）、231_gaiden2（gd_m10a～c）、48_occlude（OCC 排序繪製）、
 *           b_gd_norns（sku_idle）、enemies rg_einherjar_sword（idle）
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC, A = G.ANIM, HH = () => G.HERO_H, TK = 1000 / 60, F = () => G.SAVE.data.flags;
  const GATES = ['p14', 'p15', 'p16'], NAME = { G14: '湖中孤島・芬里爾', G15: '暴風海・耶夢加得', G16: '冥界之門・赫爾' }, QID = { G14: 'gd_m10a', G15: 'gd_m10b', G16: 'gd_m10c' };
  const war = () => { const W = G.RGWAR && G.RGWAR.W && G.RGWAR.W(); return !!(W && !W.done); };
  const done = id => { try { return G.QST.isDone(id); } catch (e) { return false; } };
  /* 傳點：三扇門永遠不在地上（存在 d._gates，給詩蔻蒂用） */
  setInterval(() => { try { const d = G.D.scenes.G12; if (!d) return; const L = d._gp || d.portals; if (!d._gates) d._gates = L.filter(p => GATES.includes(p.id));
      for (const k of ['portals', '_gp']) if (d[k] && d[k].some(p => GATES.includes(p.id))) d[k] = d[k].filter(p => !GATES.includes(p.id)); } catch (e) {} }, 300);
  function backAt(to) { const B = G.D.scenes[to]; const q = B && (B.portals || []).find(p => p.to === 'G12'); return q && q.arrival ? q.arrival.slice() : null; }
  function skuldTalk() { const d = G.D.scenes.G12, open = done('gd_m9');
    if (!open) return G.DLG.start([{ who: '詩蔻蒂', text: '樹根底下的門……還沒到打開的時候。' }]);
    const opts = (d._gates || []).map(p => ({ label: NAME[p.to] + (done(QID[p.to]) ? '（已平定）' : ''), then: [{ do: () => { SC.trans = { t: 0, to: p.to, at: backAt(p.to) }; } }] }));
    opts.push({ label: '離開', then: [] });
    G.DLG.start([{ who: '詩蔻蒂', text: '三扇門，都在樹根底下。……你要去哪一扇？' }, { choice: opts }]); }
  /* 記號＋人物 */
  const SK = { x: 982, y: 560 }; let skP = null;
  setInterval(() => { try { const HB = G.HUB; if (!HB || !HB.marks || SC.id !== 'G12' || SC.trans) { skP = null; return; }
      const busy = war() || (G.GDROAM && G.GDROAM.busy && G.GDROAM.busy('G12')) || !F().gd_truth || F().gd_end || (done('gd_m10a') && done('gd_m10b') && done('gd_m10c')), has = HB.marks.find(m => m.id === 'g12sku');   /* r3.484.0：三扇門都平定／北歐主線結束後，傳送的詩蔻蒂不再出現 */
      if (busy) { if (has) HB.marks = HB.marks.filter(m => m.id !== 'g12sku'); skP = null; }
      else if (!has) { const p = (SC.snap && SC.snap(SK.x, SK.y, 'walk', 160)) || [SK.x, SK.y]; skP = p; HB.marks.push({ id: 'g12sku', x: p[0], y: p[1], label: '詩蔻蒂', kind: 'talk', main: false, lh: 1.25, run: skuldTalk }); }
      const rw = HB.marks.find(m => m.id === 'rgwar'); if (rw && !rw._cap) { rw._cap = 1; rw.label = '英靈隊長'; rw.kind = 'talk'; rw.lh = 1.3; }   /* 開戰：地上的光圈改成英靈隊長 */
    } catch (e) {} }, 300);
  let nu = null, nask = 0; const norns = () => { if (nu) return nu; nu = A.get('b_gd_norns'); if (!nu && !nask) { nask = 1; Promise.resolve(G.BOSS && G.BOSS.load ? G.BOSS.load('gd_norns') : A.load('b_gd_norns')).catch(() => { nask = 0; }); } return nu; };
  function drawSku() { const u = norns(); if (!u || !skP) return; const c = u.act.sku_idle || u.act.sku_talk; if (!c) return; const fr = A.frameAt(c, G.t * TK), s = SC.depth(skP[1]);
    A.draw(u, fr, skP[0], skP[1], HH() * 1.08 * s / (c.cell ? c.cell[1] * (c.k || 1) : fr[3]), G.H.x < skP[0], 1); }
  function drawCap(m) { const u = G.enemyUnit && G.enemyUnit('rg_einherjar_sword'); if (!u) { G.ASSET && G.ASSET.enemies && G.ASSET.enemies(['rg_einherjar_sword']); return; } const c = u.act.idle; if (!c) return;
    const fr = A.frameAt(c, G.t * TK), s = SC.depth(m.y); A.draw(u, fr, m.x, m.y, HH() * 1.05 * (u.ratio || 1) * s / (u.vm || u.refE || 140), G.H.x < m.x, 1); }
  (function hk() { const O = G.OCC; if (!O || !O.add) return setTimeout(hk, 80); const oa = O.add.bind(O);
    O.add = function (L) { oa(L); if (SC.id !== 'G12') return; const HB = G.HUB; if (skP && HB && HB.marks.some(m => m.id === 'g12sku')) L.push({ y: skP[1], oc: { fn: drawSku } });
      const rw = HB && HB.marks && HB.marks.find(m => m.id === 'rgwar' && m.x > -999); if (rw) L.push({ y: rw.y, oc: { fn: () => drawCap(rw) } }); }; })();
  G.G12NPC = { skuldTalk };
})();
