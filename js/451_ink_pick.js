/* ============================================================
 * 檔名    : 451_ink_pick.js
 * Version : r3.827.0  (2026-12-22)　新增：原本塞在對話框裡的多選項，改成水墨頁
 * 內容    : ・IP.olympus(tab)：奧林匹斯——競技場對手／三處失控的地方（雅典娜、挑戰者之門）
 *           ・IP.odin()：奧丁的試煉——挑選對手
 *           ・IP.trips(L)：時雨——送我去任務的地方（超過兩處時）
 *           ・IP.testify(o)：對照證詞（第五章，找出說謊的人）
 *           ・IP.xueTrip(L)：小雪——聊聊旅途的事（超過三段時）
 * 說明    : 只管畫面；開打、傳送、對話沿用 232_gd_after、253_ol_arena、254_ol_story、52_hub、149_main1、255_xue_trip。
 * 依賴    : 438_ink_page（rematch、board、cols、art）、108_route（thumb）、256_items（貨幣）
 * ============================================================ */
'use strict';
(function () {
  const IP = G.INKP, M = G.MENU; if (!IP) return; const C = IP.C, F = () => G.SAVE.data.flags, D = () => G.RPG.d(), lv = () => (G.RPG.effLv ? G.RPG.effLv() : D().lv || 1), nm = id => ((G.D.scenes[id] || {}).name) || id;
  const BN = n => ((G.DLG && G.DLG.BN) || {})[n];
  /* 今天已經拿了多少（跟 256、232 的每日上限同一組旗標） */
  const today = k => (F()[k + 'Day'] === new Date().toDateString() ? F()[k + 'Today'] || 0 : 0), CAP = 50;

  /* ---------- 奧林匹斯 ---------- */
  const OLK = (id, first) => { const f = F(), won = f['olk_' + id], d1 = f.olkD1 === new Date().toDateString(); return [['神諭石', won ? '+' + (d1 ? 3 : 5) + (d1 ? '' : '（今天第一次）') : '初次 +' + first, won ? C.ink : C.red], ['今天已拿', Math.min(CAP, today('olk')) + '／' + CAP]]; };
  IP.olympus = function (tab) { const A = G.OLA, S = G.OLS; if (!A || !S) return false; const f = F(), open = f.ol_arena || f.ol_end, n = f.ol_ar || 0;
    const ar = () => !open ? [] : A.AR.slice(0, f.ol_end ? 5 : Math.min(5, n + 1)).map((c, i) => ({ k: i, id: c.id, n: c.nm, tag: i < n || f.ol_end ? '勝過' : '第' + '一二三四五'[i] + '戰', tagc: i < n || f.ol_end ? C.sub : C.red }));
    const fd = () => S.FD.map(([m, place, id]) => ({ m, place, id, n: (G.BOSS.DEF[id] || {}).name || place, tag: f[id] ? '平息' : '失控', tagc: f[id] ? C.sub : C.red }));
    const T = [{ t: '競技場', head: '挑戰者之門', items: ar, rows: it => [['地點', '奧林匹斯競技場'], ['等級', 'Lv ' + Math.max(124, (D().lv || 1) + 3)]].concat(OLK(it.id, 15), [['出戰方式', '主角與夥伴']]), go: it => G.OLAR.go(it.k) },
      { t: '三處地方', head: '失控的怪物', items: fd, rows: it => [['地點', it.place]].concat(f[it.id] ? [['狀況', '已經平息'], ['出沒', '一般怪物，偶爾有精英']] : [['狀況', '還在失控', C.red]].concat(OLK(it.id, 10))), btn: '前往　〉', go: it => S.go(it.m) }];
    return IP.rematch({ icon: 'battle', title: '奧林匹斯', host: open ? null : 'ol_athena', tabs: tab ? [T[1], T[0]] : T, stat: () => ['神諭石', String(D().olk || 0)], art: it => IP.boss(it.id, it.n) }); };

  /* ---------- 奧丁的試煉 ---------- */
  IP.odin = function () { const S = G.GDSHOP; if (!S || !S.TR) return false; const f = F(), done = id => !!f['gd_tr_' + id];
    return IP.rematch({ icon: 'battle', title: '奧丁的試煉', host: BN('奧丁'), stat: () => ['英靈之證', String(D().eiyu || 0)], tabs: [{ t: '試煉', head: '要試的命運', items: () => S.TR.filter(t => f[t[2]] || t[0] === 'gd_norns').map(t => ({ id: t[0], n: t[1], tag: done(t[0]) ? '勝過' : '', tagc: C.sub })) }],
      rows: it => [['地點', nm(((G.GDB && G.GDB.L[it.id]) || {}).map)], ['等級', 'Lv ' + (lv() + 3)], ['英靈之證', !f['gd_win_' + it.id] ? '初次擊敗 +30' : done(it.id) ? '+' + Math.max(0, Math.min(5, CAP - today('eiyu'))) : '試煉首勝 +20', done(it.id) ? C.ink : C.red], ['今天已拿', Math.min(CAP, today('eiyu')) + '／' + CAP], ['出戰方式', '主角與夥伴']],
      note: () => '試煉勝過　' + S.TR.filter(t => done(t[0])).length + '／' + S.TR.length, art: it => IP.boss(it.id, it.n), go: it => S.challenge(it.id) }); };

  /* ---------- 時雨：送我去任務的地方 ---------- */
  IP.trips = function (L) { const Q = G.QST, qs = G.SAVE.data.qs || {}, on = to => Q.L.filter(q => { const s = qs[q.id]; if (!s || s.done) return false; const st = q.steps[s.s]; return st && st.map === to; });
    IP.board({ icon: 'quest', title: '任務傳送', host: 'shigure', head: '任務要去的地方', stat: () => ['共', L.length + ' 處'], tabs: [{ t: '', items: () => L.map(m => { const to = m.id.replace(/^(trip|qtp):/, ''), q = on(to)[0], st = q && q.steps[qs[q.id].s];
      return { id: to, n: nm(to), map: to, tag: '', seal: q && q.main ? '主線' : q ? '任務' : null, rows: q ? [['任務', q.title]] : [], text: (st && typeof st.text === 'string' && st.text) || '', btns: [{ t: '出發　〉', f: () => { M.close(); m.trip(); } }] }; }) }] }); };

  /* ---------- 第五章：對照證詞 ---------- */
  /* o = { L:[[名字, 證詞, 種類]], pick(i) }；沒選就關掉＝回到小雪的提問 */
  IP.testify = function (o) { let cur = 0, done = 0; IP.open({ icon: 'quest', title: '對照證詞', host: 'xue', onClose: () => { if (!done && o.back) o.back(); }, note: () => '其中一個人說的話，跟你看到的對不上。', draw(a) { const z = a.z, { lw, rx, rw, hy } = IP.cols(a), it = o.L[cur], bh = IP.BH(), by = a.bot - bh - 4 * z;
      const top = IP.head('五戶人家', a.x, hy, lw); IP.list('inktes', a.x, top, lw, a.bot - top - 14 * z, o.L.map(q => ({ n: q[0] })), cur, i => { cur = i; });
      if (BN(it[0])) IP.art({ b: [BN(it[0])] }, a.x + lw + 2 * z, a.y + 34 * z, rx - a.x - lw - 10 * z, a.h - 32 * z);
      const y = IP.name(it[0], rx, a.y + 48 * z, rw, '證詞'); IP.scroll('inktes' + cur, rx, y, rw, by - y - 6 * z, q => IP.para(it[1], rx, q + 4 * z, rw, 15, C.ink, 25));
      const bw = Math.min(rw, 176 * z); IP.btn(rx + (rw - bw) / 2, by, bw, bh, '這句對不上', () => { done = 1; M.close(); o.pick(cur); }, 'main'); } }); };

  /* ---------- 小雪：聊聊旅途的事 ---------- */
  const TRIP = { '北歐': ['G09', /^G\d\d$/], '對馬・壹岐': ['T01', /^T0\d$/], '吸血鬼': ['E03', /^E0\d$/], '希臘': ['O04', /^O0\d$/] };
  IP.xueTrip = function (L) { const seen = G.SAVE.data.seen || {}; IP.board({ icon: 'journey', title: '旅途', host: 'xue', head: '想聊的事', tabs: [{ t: '', items: () => L.map(o => { const t = TRIP[o.label], ids = t ? Object.keys(G.D.scenes).filter(k => t[1].test(k)) : [];
      return { id: o.label, n: o.label, map: t ? t[0] : 'hub_shrine', rows: t ? [['走過的地方', ids.filter(k => seen[k]).length + '／' + ids.length]] : [], text: t ? '' : '小雪把聽來的、看過的，都記在一本小冊子裡。', btns: [{ t: '聊聊', f: () => { M.close(); G.STORY.later(2, () => G.DLG.start(o.then)); } }] }; }) }] }); };
})();
