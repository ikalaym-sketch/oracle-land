/* ==========================================================================
 * 檔案    : js/290_vp_g06.js
 * 版本    : r3.869.0  (2026-12-30)　打烊的店收掉名牌；屋前燈光不再忽然變暗；一個人一道影子、光從背景照過來；說話與大招換焦點；霧有前後
 * 舊版    : r3.491.0  (2026-12-06)　港口宴會進行中三人不畫（宴會場景自己畫）
 * 舊版    : r3.485.0  (2026-12-06)　新增：北歐港口（G06）的伊莎貝拉與兩位水手常駐
 * 說明    : ・「故鄉的信」之後（vp_open）：伊莎貝拉、埃里克、馬可站在港口她的船邊（原本只在任務時出現，對話完沒跟去就消失，出海只能找日本船長）。
 *           ・伊莎貝拉＝出海（267 把「伊莎貝拉的船」收進她的對話，不再掛在日本船長身上）＋聊聊；兩位水手可以聊天（依進度換台詞）。
 *           ・任務步驟正用到這三人（G06 的任務 NPC／任務記號）時，常駐版先藏起來，不會兩個伊莎貝拉。
 * 依賴    : 247_vp_story（TRIP vptrip 記號、vp_open／vp_end）、267_gdnpc（MERGE：vpisa 主持 vptrip）、53_quest（cur／marks）、48_occlude（OCC.add）、52_hub（marks）
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC, A = G.ANIM, ctx = G.ctx, F = () => G.SAVE.data.flags, HH = () => G.HERO_H, TK = 1000 / 60;
  const P = [
    { id: 'vpisa', u: 'n_ep_isabella', nm: '伊莎貝拉', at: [1320, 690], face: -1, sp: 'command',
      pre: ['船已經整好了。風向對了就走。', '霍爾頓的事……謝謝你肯聽我說。'], post: ['你救了我的故鄉。我的船，以後就是你的船。', '日本的港口很安靜。……我開始喜歡這裡了。'] },
    { id: 'vperik', u: 'n_ep_erik', nm: '埃里克', at: [1190, 705], face: 1, sp: 'drink',
      pre: ['北方的奶奶說，吸血鬼最怕的是勇氣。……我是不太信啦。', '你們東方的酒，比我家鄉的淡。'], post: ['我想回北方一趟。告訴奶奶，故事是真的。', '英靈殿的味道……你身上還是有。'] },
    { id: 'vpmarco', u: 'n_ep_marco', nm: '馬可', at: [1240, 728], face: -1, sp: 'dice',
      pre: ['表姊她……不，我不想說這個。', '來一局骰子？輸的人請喝酒。'], post: ['南方的海，今年我想去看看。', '埃里克又輸了三局。他說是骰子被詛咒了。'] }];
  const on = () => SC.id === 'G06' && !!F().vp_open;
  const QS = () => G.QST;
  const busy = p => { const Q = QS(); if (!Q) return false; if (G.PORTST && G.PORTST.feastOn()) return true; if (Q.L && Q.L.some(q => { const s = Q.cur(q.id); return s && s.map === 'G06' && s.u === p.u; })) return true;
    return (Q.marks || []).some(m => !m.dead && m.x > -999 && ((m.n && m.n.u === p.u) || m.label === p.nm)); };
  const U = {}; const unit = k => U[k] || (U[k] = A.get(k)) || (A.load(k).then(() => { U[k] = A.get(k); }).catch(() => {}), null);
  const pos = p => p._p || (p._p = (SC.snap && SC.snap(p.at[0], p.at[1], 'walk', 120)) || p.at);
  function draw(p) { const u = unit(p.u); if (!u) return; const X = u.act, q = pos(p); let c = X.idle, ms = G.t * TK + (p.ph || (p.ph = Math.random() * 4000));
    if (p.sp && X[p.sp]) { const m = ms % 9000; if (m > 5000) { c = X[p.sp]; ms = m - 5000; } } if (!c) return;
    const fr = A.frameAt(c, ms, null, true) || c.f[0], s = HH() * SC.depth(q[1]) / (u.refH || 130);
    if (G.shE) G.shE(ctx, q[0], q[1], HH() * 0.22, HH() * 0.07, null, .22);
    A.draw(u, fr, q[0], q[1], s, G.H.x < q[0], 1); }   /* 面向主角 */
  (function hk() { const O = G.OCC; if (!O || !O.add) return setTimeout(hk, 80); const oa = O.add.bind(O);
    O.add = function (L) { oa(L); if (!on()) return; for (const p of P) if (!busy(p)) L.push({ y: pos(p)[1], oc: { fn: () => draw(p) } }); }; })();
  const ix = {}; const chat = p => () => { const L = F().vp_end ? p.post : p.pre; G.DLG.start([{ who: p.nm, text: L[(ix[p.id] = ((ix[p.id] || 0) + 1)) % L.length] }]); };
  setInterval(() => { try { const HB = G.HUB; if (!HB || !HB.marks || SC.trans) return; if (SC.id !== 'G06') { for (const p of P) p._p = null; return; }
      for (const p of P) { const has = HB.marks.find(m => m.id === p.id), ok = on() && !busy(p);
        if (!ok) { if (has) HB.marks = HB.marks.filter(m => m.id !== p.id); continue; }
        if (!has) { const q = pos(p); HB.marks.push({ id: p.id, x: q[0], y: q[1], label: p.nm, kind: 'talk', main: false, lh: 1.3, run: chat(p) }); } } } catch (x) {} }, 500);
  G.VPG06 = { P, on };
})();
