/* ==========================================================================
 * 檔案    : js/433_tk_test.js
 * 版本    : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.826.0  (2026-12-22)　天下爭霸：招式卡與卡面、召喚與隱藏奧義（秘傳試煉）、武將技能分頁、探索用據點自己的地圖與妖怪；電腦後期出兵、買賣；宿場吸引浪人；後期結算與清單畫面加速
 * 舊版    : r3.825.0  (2026-12-21)　天下合戰：拿掉劇情模式介面、城門不變形、補兵輪替修正、雙方援兵、電腦守城與徵兵、戰報細節、調任武將、介面修正
 * 舊版    : r3.819.0  (2026-12-21)　新增：天下爭霸測試頁（系統 3 秒內連點 5 次開啟；test.html 一律開）；r3.825 Playtest_1 修正（存讀檔工程、零回收率、外交先查後付、城主補任、窄畫面排版、合戰器具指令等）
 * 說明    : 分頁：資源、回合、武將、城、軍事、外交、事件、結局。會改存檔的按鈕按一次變「再按一次」，2 秒內再按才執行。
 * 依賴    : 413（TK.UI、U.ext、U.kit）、403–432
 * ========================================================================== */
'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK; (function wait() { if (!TK.UI || !TK.UI.ext || !TK.UI.kit) return setTimeout(wait, 100); init(); })();
  function init() {
    const U = TK.UI, X = U.kit, S = () => TK.S, pf = () => TK.S.pf, H = n => TK.S.H[n];
    const TABS = ['資源', '時間', '武將', '城', '組合町', '軍事', '外交', '事件', '結局'];
    let conf = null, confT = 0;
    const cap = () => S().F[pf()].capId, capX = () => S().X[cap()], foes = () => Object.keys(S().F).filter(g => g !== pf() && S().F[g].alive !== false && TK.sitesOf(g).length);
    const near = () => { const r0 = TK.D.S[cap()].r; return foes().sort((a, b) => TK.path(r0, TK.D.S[S().F[a].capId].r).length - TK.path(r0, TK.D.S[S().F[b].capId].r).length)[0]; };
    const lvUp = (n, k) => { const h = H(n); for (let i = 0; i < k && h.lv < 50; i++) TK.gainXp(n, (TK.D.N.hero && TK.D.N.hero.xpNeed) || 200); };
    const turns = n => { const t0 = S().t; for (let i = 0; i < n; i++) { const t1 = S().t; TK.endTurn(); if (S().end || S().t === t1) break; } const d = S().t - t0; if (d >= n) { TK.save('auto'); return '過了 ' + d * 10 + ' 天（已自動存檔）'; } const pd = (S().pend || []).length; return '過了 ' + d * 10 + '／' + n * 10 + ' 天' + (pd ? '，有 ' + pd + ' 場待決戰鬥要先處理' : S().end ? '，天下爭霸已結束' : ''); };   /* r3.825：照實際前進的回合數回報 */
    const A = {
      資源: [['五種資源 +10000', () => { const r = S().F[pf()].res; for (const k in r) r[k] += 10000; }], ['名物 +3（隨機）', () => { const own = new Set(S().F[pf()].items), L = TK.D.IT.list.filter(q => !own.has(q.n)); for (let i = 0; i < 3 && L.length; i++) S().F[pf()].items.push(L.splice(Math.floor(Math.random() * L.length), 1)[0].n); }],
        ['合戰道具各 +3', () => { const s = S().F[pf()], WL = (TK.D.N.warItem || {}).list || {}; s.wi = s.wi || {}; for (const k in WL) s.wi[k] = Math.min(9, (s.wi[k] || 0) + 3); }], ['研發點 +500', () => TK.studyAdd(pf(), 500)]],
      時間: [['過 10 天', () => turns(1), 1], ['快轉 100 天', () => turns(10), 1], ['快轉 1 年', () => turns(36), 1], ['跳到下一季', () => turns(9 - S().t % 9), 1]],
      武將: [['我方全員 Lv +10', () => TK.heroesOf(pf()).forEach(n => lvUp(n, 10))], ['我方全員忠誠 100', () => TK.heroesOf(pf()).forEach(n => { H(n).loy = 100; })], ['在野武將全部登用', () => { for (const n in S().H) { const h = S().H[n]; if (!h.f && !h.dead) { h.f = pf(); h.at = cap(); h.loy = 70; } } TK.hBump && TK.hBump(); }, 1],
        ['修練次數重置', () => TK.heroesOf(pf()).forEach(n => { H(n).ts = 0; })], ['解除行動中', () => TK.heroesOf(pf()).forEach(n => { const h = H(n); h.busy = 0; h.learn = 0; })], ['特性領悟（Lv10、30、50）', () => TK.heroesOf(pf()).slice(0, 3).forEach(n => { const h = H(n); if (h.lv < 10) lvUp(n, 10 - h.lv); })]],
      城: [['主城開發全滿', () => { const x = capX(); x.dev.agr = x.dev.com = x.dev.tec = TK.devCap('agr'); x.dev.sec = TK.devCap('sec'); }], ['主城本丸 +1', () => { const x = capX(); x.hm = Math.min(5, (x.hm || 1) + 1); }], ['主城建築全部升到上限', () => { const x = capX(); x.b.forEach(b => { if (b) b.lv = Math.min(TK.D.N.bld[b.k].max, x.hm || 1); }); }],
        ['施工全部完成', () => { const x = capX(); for (let i = 0; i < 12 && TK.qs(x).length; i++) for (const q of TK.workStep(x)) if (TK.JOB) TK.JOB.built(cap(), q); }], ['人口補滿', () => { const x = capX(); x.pop = TK.popCap(x); }], ['治安 20（測試一揆）', () => { capX().dev.sec = 20; }]],
      組合町: [['主城蓋出樂市町', () => mk(['ichi', 'ichi', 'ichi', 'shuku'])], ['主城蓋出穀倉地帶', () => mk(['ta', 'ta', 'ta', 'ta', 'ta', 'souko'])], ['主城蓋出武家町', () => mk(['heiei', 'kojo', 'umaya'])], ['主城蓋出門前町', () => mk(['jinja', 'chaya', 'iyaku'])],
        ['地標全部升到 Lv3', () => { (capX().lm || []).forEach(l => { l.lv = 3; }); }], ['季、年效果立即觸發', () => { const t0 = S().t; for (const t of [0, 18]) { S().t = t; TK.ZONE.tick(); } S().t = t0; }]],
      軍事: [['主城兵力各 +20 隊', () => { const x = capX(); x.tr = x.tr || {}; for (const k in TK.D.N.mil.types) x.tr[k] = (x.tr[k] || 0) + 20; }], ['野戰測試', () => fight('field'), 1], ['新介面：軍備', () => { U.V.pnl = { k: 'v2arms', id: cap(), back: { k: 'tktest', back: { k: 'sys' } } }; }, 1], ['新介面：出征', () => { const g = near(); if (!g) return '沒有敵方'; const t = TK.sitesOf(g).find(id => TK.path(TK.D.S[cap()].r, TK.D.S[id].r)); U.V.pnl = { k: 'v2march', tgt: t, back: null }; }, 1], ['敵軍來襲主城', () => { const g = near(); if (!g) return '沒有敵方'; const gx = S().F[g].capId, x = S().X[gx]; x.tr = x.tr || {}; x.tr.yari = (x.tr.yari || 0) + 12; const hs = TK.heroesOf(g).filter(n => !H(n).busy && !H(n).arm).slice(0, 2); if (!hs.length) return '敵方沒有武將';
        const r = TK.march(g, gx, cap(), hs.map((n, i) => ({ n, k: 'yari', c: 6 })), 'atk', null, 1); return r && typeof r === 'object' ? true : r === true ? true : String(r); }, 1]],
      外交: [['最近的敵方來提停戰', () => prop('truce')], ['最近的敵方來提同盟', () => prop('ally')], ['最近的敵方來提通商', () => prop('trade')], ['與最近的敵方開戰', () => { const g = near(); if (g) TK.onAttack(pf(), g); }], ['友好 +20（全部）', () => foes().forEach(g => { const r = TK.rel(pf(), g); r.fr = Math.min(100, r.fr + 20); })], ['友好 −20（全部）', () => foes().forEach(g => { const r = TK.rel(pf(), g); r.fr = Math.max(0, r.fr - 20); })]],
      事件: [['主城居民事件', () => { const r = TK.CL.testEv(cap()); return r && r.length > 8 ? r : true; }], ['主城浪人來訪', () => TK.CL.testEv(cap(), 'ronin')]],
      結局: [['統一結局', () => { S().end = { k: 'unify', rank: 1, t: S().t, pv: 1 }; U.V.pnl = { k: 'ending' }; }, 1], ['滅亡結局', () => { S().end = { k: 'fall', rank: 0, t: S().t, pv: 1 }; U.V.pnl = { k: 'ending' }; }, 1], ['五十年結局', () => { S().end = { k: '50y', rank: 2, t: S().t, pv: 1 }; U.V.pnl = { k: 'ending' }; }, 1]] };
    function mk(L) { const id = cap(), x = capX(), CG = TK.CG; const put = []; x.hm = Math.max(x.hm || 1, 3);
      for (const k of L) { let t = null; const from = put.slice().reverse();
        for (const f0 of from) { const [i, j] = CG.unkey(f0); for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) if (!t && CG.can(id, i + a, j + b, k) === true) t = CG.key(i + a, j + b); if (t) break; }
        if (!t && !put.length) for (let i = 0; i < CG.NN && !t; i++) for (let j = 0; j < CG.NN && !t; j++) { const d = CG.d(i, j); if (d >= 2 && d <= 5 && CG.can(id, i, j, k) === true && [[1, 0], [0, 1], [-1, 0], [0, -1]].filter(([a, b]) => CG.can(id, i + a, j + b) === true).length >= 3) t = CG.key(i, j); }
        if (!t) return '沒有空格'; const s = TK.freeSlot(x); if (s < 0) return '建築已滿'; x.b[s] = { k, lv: 1, t }; CG.autoRoad(id, t); put.push(t); } return true; }
    function prop(act) { const g = near(); if (!g) return '沒有敵方'; if (act === 'truce') TK.onAttack(g, pf()); const s = S(); (s.prop = s.prop || []).push({ f: g, act, t: s.t, deal: TK.DEAL ? TK.DEAL.offer(g, pf(), act) : null }); return true; }
    function fight(k) { const s = S(), en = near(); if (!en) return '沒有敵方'; const r = TK.D.S[cap()].r, mh = TK.heroesOf(pf()).filter(n => !TK.isLord(n)).slice(0, 2), eh = TK.heroesOf(en).slice(0, 2); if (!mh.length || !eh.length) return '武將不足';
      s.A.push({ id: 9901, f: pf(), tr: { yari: 6, yumi: 4 }, H: mh, u: mh.map((n, i) => ({ n, k: i ? 'yumi' : 'yari', c: i ? 4 : 6 })), path: [r], i: 0 }, { id: 9902, f: en, tr: { yari: 6, yumi: 4 }, H: eh, u: eh.map((n, i) => ({ n, k: i ? 'yumi' : 'yari', c: i ? 4 : 6 })), path: [r], i: 0 });
      U.V.pnl = null; TK.LIVE.fromBattle({ k, A: 9901, B: 9902, r }, () => { s.A = s.A.filter(a => a.id !== 9901 && a.id !== 9902); }); return true; }
    TK.TEST = { A, mk };   /* 自動測試用 */
    U.ext.tktest = function (p) { const f = X.frame('測試', Math.min(620, G.LW - 30), G.LH - 30), x0 = f.x + 14, W = f.w - 28; p.tab = p.tab || 0;
      const tw = Math.min(64, (W + 6) / TABS.length - 6); TABS.forEach((t, i) => X.btn(x0 + i * (tw + 6), f.y + 40, tw, 28, t, () => { p.tab = i; }, { fs: 12, main: p.tab === i }));
      const L = A[TABS[p.tab]] || [], cols = W > 480 ? 3 : 2, bw = (W - (cols - 1) * 8) / cols, bh = Math.round(Math.max(36, 36 * G.FS()));
      L.forEach(([t, fn, risky], i) => { const bx = x0 + (i % cols) * (bw + 8), by = f.y + 80 + Math.floor(i / cols) * (bh + 8), wait = conf === t && G.t - confT < 120;
        X.btn(bx, by, bw, bh, wait ? '再按一次確認' : t, () => { if (risky && !wait) { conf = t; confT = G.t; return; } conf = null; let r; try { r = fn(); } catch (e) { r = '錯誤：' + e.message; } X.toast(typeof r === 'string' ? r : t + ' 完成'); }, { fs: 13, main: !!wait }); }); };
  }
})();
