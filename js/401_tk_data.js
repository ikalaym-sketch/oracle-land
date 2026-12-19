/* ==========================================================================
 * 檔案    : js/401_tk_data.js
 * 版本    : r3.814.0  (2026-12-19)　天下爭霸：載入 techs.json（D.T 研發）；英雄系統（412）接入
 * 舊版    : r3.813.0  (2026-12-19)　新增：天下爭霸資料載入；載入 yokai.json（D.YT）；載入 techs.json（D.T 研發）
 * 說明    : 天下爭霸——資料載入。讀 a/tk/ 的 map／sites／factions／heroes／numbers／skills 六個 JSON，建立索引（skills＝武將招式表，2B-3b）。
 *           TK.load() → Promise（只讀一次，之後直接回快取）；TK.setData(...) 給 node 模擬直接塞資料。
 *           D.R 區（31 區：C、01–28、D 道摩領、W 風之海岸）、D.S 據點、D.F 勢力陣列、D.FB 勢力索引、D.H 武將、D.HB 武將索引、D.N 數值。
 * 依賴    : 00_core（G.VER）
 * ========================================================================== */
'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK;
  let pend = null;
  TK.setData = function (map, sites, fac, heroes, num, skl, yk, tech, trt, itm) {   /* skl：武將招式表（2B-3b） */
    const D = { map, R: map.regions, S: sites, F: fac, FB: {}, H: heroes, HB: {}, N: num, RS: {} };
    fac.forEach(f => { D.FB[f.id] = f; });
    heroes.forEach(h => { D.HB[h.n] = h; });
    for (const id in sites) { const r = sites[id].r; (D.RS[r] = D.RS[r] || []).push(id); }   // 區 → 據點代號
    D.SKL = skl || {}; D.YT = (yk && yk.reg) || {}; D.T = tech || { list: [], br: [], cost: { rp: 120, tk: 1.3, lk: 1.6, gold: 150 }, kc: [0.3, 1, 1.3, 1.6, 1.9, 2.2], hk: 1.5, pri: {} }; D.TR = trt || { gen: [], sp: [], cats: {}, need: 60, learnGold: 1000, learnT: 3, max: 3, lvAt: [10, 20, 30] }; D.IT = itm || { list: [], loy: {}, max: 2 }; TK.D = D; return D;   /* T：研發（410）；TR 特性、IT 名物（412） */   /* YT：地方妖怪兵（區→種類） */
  };
  TK.load = function () {
    if (TK.D) return Promise.resolve(TK.D);
    if (pend) return pend;
    const f = n => fetch('a/tk/' + n + '.json?v=' + G.VER).then(r => { if (!r.ok) throw new Error(n + '.json ' + r.status); return r.json(); });
    pend = Promise.all(['map', 'sites', 'factions', 'heroes', 'numbers', 'skills', 'yokai', 'techs', 'traits', 'items'].map(f)).then(a => TK.setData.apply(null, a));
    pend.catch(() => { pend = null; });
    return pend;
  };
})();
