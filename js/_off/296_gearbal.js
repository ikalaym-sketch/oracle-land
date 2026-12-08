/* ==========================================================================
 * 檔案    : js/296_gearbal.js
 * 版本    : r3.509.0  (2026-12-06)　名物／兌換品：詞條、基礎、靈紋強度往上加且無上限；外傳兌換費×5、名物售價×10
 * 舊版    : r3.507.1  (2026-12-06)　說明跟著店舖等級、去掉使用位置說明、探索等級底線、增益浮窗、頭像放大、修煉場對話改寫
 * 舊版    : r3.506.0  (2026-12-06)　新增：單一詞條上限、妖怪訓練場掉落
 * 說明    : ・單一詞條上限：每一條詞條算上品質與淬鍊後的實際數值，超過 CAPA 就以上限計（高等級、巔峰等級不會破百）。
 *             顯示與實際加成用同一個算法（R.affShow）。勾玉詞綴另外算，不在這裡。
 *           ・妖怪訓練場（D_TRAIN，訓練中）：不掉裝備、勾玉、一般素材；每隻＝道具（一次一種）或錢。
 *             道具機率：普通 30%，困難／修羅／無間每段 +5%；稀有強化道具只在較高難度出現。
 * 依賴    : 07_rpg（itemStats／onKill／MATS）、58_forge（G.FORGE.QM、G.TRAIN）、105_forge2（affX）、127_forge3（aq、rpg.fm.stone）、
 *           129_magatama（rpg.mg.it／dust）、134_econ（LOOT kind 'dm'）
 * ========================================================================== */
'use strict';
(function () {
  const R = G.RPG; if (!R || !R.itemStats) return;
  /* ---------- 單一詞條上限（實際數值：品質、淬鍊都算進去） ---------- */
  const CAPA = { atk: 80, def: 60, hp: 400, crit: 8, critD: 40, spd: 8, cdr: 8, ls: 3, mf: 40, gf: 50, gdr: 4, gsdr: 6, gdmg: 8, gboss: 10, gelite: 10 };
  const QMOf = it => { const Q = G.FORGE && G.FORGE.QM; return Q ? Q[it.q] || 1 : 1; };
  R.AFFCAP = CAPA;
  R.affLine = (it, i) => { const a = i === 'x' ? it.affX : (it.aff || [])[i]; if (!a) return 0; const L = i === 'x' ? 0 : ((it.aq || [])[i] || 0); return a[1] * (QMOf(it) + 0.1 * L); };
  R.affShow = (it, i) => { const a = i === 'x' ? it.affX : (it.aff || [])[i]; if (!a) return 0; const c = it.uq ? 0 : CAPA[a[0]], v = R.affLine(it, i); return Math.round((c ? Math.min(c, v) : v) * 10) / 10; };
  const is0 = R.itemStats; R.itemStats = function (it) { const o = is0.apply(this, arguments); if (!it || !it.aff || it.uq) return o;   /* r3.509.0：名物、兌換品沒有上限 */
    const idx = it.aff.map((a, i) => i); if (it.affX) idx.push('x');
    for (const i of idx) { const a = i === 'x' ? it.affX : it.aff[i], c = CAPA[a[0]]; if (!c) continue; const v = R.affLine(it, i); if (v > c && o[a[0]] != null) o[a[0]] = Math.round((o[a[0]] - (v - c)) * 10) / 10; }
    return o; };

  /* ---------- 妖怪訓練場：掉落只有道具或錢 ---------- */
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pick = L => L[Math.floor(Math.random() * L.length)];
  /* [名稱, 最低難度, 權重, 給法] 難度：0 普通／1 困難／2 修羅／3 無間 */
  const mg = () => { const d = R.d(); return d.mg && d.mg.on ? d.mg : null; };
  const giveMg = (k, n) => () => { const m = mg(); if (!m) return null; m.it[k] = (m.it[k] || 0) + n; return n; };
  const POOL = [
    ['精煉石', 0, 30, () => { const d = R.d(), f = d.fm || (d.fm = { stone: 0, guard: 0, luck: 0 }); const n = rnd(1, 2); f.stone += n; return n; }],
    ['素材', 0, 30, (e) => { const k = pick(Object.keys(R.MATS)), n = rnd(2, 4); G.LOOT.push({ x: e.x, y: e.y, t: 0, kind: 'mat', id: k, n }); return -1; }],
    ['玉屑', 0, 20, () => { const m = mg(); if (!m) return null; const n = rnd(5, 12); m.dust = (m.dust || 0) + n; return n; }],
    ['玉砥石', 0, 14, giveMg('whet', 1)], ['洗玉水', 0, 10, giveMg('wash', 1)], ['純化香', 0, 8, giveMg('incense', 1)],
    ['玉髓', 1, 8, giveMg('marrow', 1)], ['合玉符', 1, 6, giveMg('fuse', 1)], ['護玉符', 1, 5, giveMg('guard', 1)],
    ['妖玉', 1, 6, () => { const d = R.d(); d.yg = (d.yg || 0) + 1; return 1; }],
    ['轉銘印', 2, 3, giveMg('seal', 1)],
    ['靈砂', 1, 5, e => { G.LOOT.push({ x: e.x, y: e.y, t: 0, kind: 'dm', id: 'reisa', n: 1 }); return -1; }],
    ['妖晶', 2, 3, e => { G.LOOT.push({ x: e.x, y: e.y, t: 0, kind: 'dm', id: 'yosho', n: 1 }); return -1; }],
    ['修羅之魂', 3, 1.5, e => { G.LOOT.push({ x: e.x, y: e.y, t: 0, kind: 'dm', id: 'shura', n: 1 }); return -1; }],
    ['穿玉錐', 3, 0.3, giveMg('awl', 1)]];
  function trainDrop(e) { const T = G.TRAIN, d = T ? T.d || 0 : 0, lv = e.lv || R.d().lv;
    if (Math.random() < 0.30 + 0.05 * d) { const L = POOL.filter(p => p[1] <= d), tot = L.reduce((a, p) => a + p[2], 0);
      for (let k = 0; k < 6; k++) { let x = Math.random() * tot, p = L[0]; for (const q of L) { if ((x -= q[2]) <= 0) { p = q; break; } }
        const n = p[3](e); if (n == null) continue; if (n > 0) G.UI.toast(p[0] + ' +' + n); G.SAVE.markDirty(); return; } }
    G.LOOT.push({ x: e.x, y: e.y, t: 0, kind: 'gold', v: Math.round((rnd(4, 8) + lv * 3) * (1 + ((R.S && R.S.gf) || 0) / 100)) }); }
  /* 最後一層包裝：訓練中的擊殺，把其他系統這一下丟出來的掉落收掉，改成上面的規則 */
  (function hk(n) { n = n || 0; if (!G.TRAIN || !G.LOOT) { if (n < 200) setTimeout(() => hk(n + 1), 100); return; }
    setTimeout(() => { const k0 = R.onKill; R.onKill = function (e) { const T = G.TRAIN; if (!(e && e.train && T && T.on && G.SC.id === 'D_TRAIN')) return k0.apply(this, arguments);
      const n0 = G.LOOT.length, r = k0.apply(this, arguments); G.LOOT.splice(n0); try { trainDrop(e); } catch (x) { console.warn('train drop', x); } return r; }; }, 3000); })();
  /* ---------- 茶點放進背包「道具」頁（101 買、256 使用） ---------- */
  (function tea(n) { n = n || 0; const I = G.ITEMS, S2 = G.SHOP2; if (!I || !I.IT || !S2 || !S2.TEA) { if (n < 200) setTimeout(() => tea(n + 1), 120); return; }
    for (const f of S2.TEA) I.IT['tea_' + f.k] = { n: f.n, e: 'tea', tea: f.k, get d() { return (S2.txt ? S2.txt(f) : f.u) + '，' + (S2.mins ? S2.mins() : 10) + ' 分鐘（' + (f.c === 'food' ? '食物' : '飲品') + '同時只能有一種）'; }, ic: f.ic }; })();
  G.GEARBAL = { CAPA, POOL, trainDrop };
})();
