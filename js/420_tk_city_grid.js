/* ==========================================================================
 * 檔案    : js/420_tk_city_grid.js
 * 版本    : r3.826.0  (2026-12-22)　天下爭霸：招式卡與卡面、召喚與隱藏奧義（秘傳試煉）、武將技能分頁、探索用據點自己的地圖與妖怪；電腦後期出兵、買賣；宿場吸引浪人；後期結算與清單畫面加速
 * 舊版    : r3.825.0  (2026-12-21)　天下合戰：拿掉劇情模式介面、城門不變形、補兵輪替修正、雙方援兵、電腦守城與徵兵、戰報細節、調任武將、介面修正
 * 舊版    : r3.821.0  (2026-12-21)　天下爭霸：小路不佔格（細路、民居沿路、石板路加成）、軍事畫面改版、對話結尾不留空白；r3.825 Playtest_1 修正（存讀檔工程、零回收率、外交先查後付、城主補任、窄畫面排版、合戰器具指令等）
 * 舊版    : r3.820.0  (2026-12-21)　天下爭霸：接上地標、地形、底圖、道路、民居新圖；外交信用與結盟門檻；r3.821：小路不佔格——4 格內有大手道／大路就算接上，細路沿格子邊畫、民居沿路長、本丸 Lv3／5 升石板 +1%／+2%
 * 舊版    : r3.819.0  (2026-12-21)　天下爭霸：經濟新模型、17×17 城內與地形帶、自動小路與大路、組合町 30 種與 2×2 地標、測試頁、電腦治安與開發；r3.820：接上地標 450、地形 55、17×17 底圖、道路與橋、民居 75 張新圖；地標可壓過小路與可開墾地形
 * 舊版    : r3.818.0  (2026-12-21)　武將差事下回合回報（大成功／一般、出發與回報對話）、建設監工、武將成長與等級特性、修練所、同時施工與建築分類、天下爭霸戰鬥數值；r3.819：經濟新模型（商業／農業點數、城主政治、固定產出、區域加成）、17×17 城內格子與地形帶、自動小路與大路、組合町 30 種與 2×2 地標
 * 說明    : 天下爭霸——城內格子（純邏輯，不碰畫面）。畫面在 419。
 *           格子 13×13，(i,j) 為 0–12，本丸 3×3 在中央（d≤1，d＝max(|i−6|,|j−6|)）。原圖座標：x＝1440＋(i−j)×96、y＝288＋(i+j)×48。
 *           本丸影響範圍 R＝本丸 Lv＋1（d≤R）；大手道＝i＝6 或 j＝6 的格子；小路存在 x.rd（格子鍵陣列）；清掉的林存在 x.clr。
 *           地形格：依據點代號當種子隨機產生（同一座城固定），8 種：森林、竹林、小山、岩山、礦山、石場、湖泊（1 格或 2×2）、溫泉；權重依 numbers.terr 的地形。
 *           城牆：Lv1–2 一道（d＝R）、Lv3–4 兩道（2、R）、Lv5 三道（2、4、6）；最外道階＝城防 Lv，往內每道＋1（最高 5）。外側是湖泊、岩山的邊＝天然屏障，不蓋牆。
 *           地表階＝本丸 Lv − d ＋ 2（1–4）。町屋＝開放空地 × 人口／上限，從靠大手道的格子開始長。
 *           建築：x.b[i]＝{ k, lv, t:'i,j' }；上限 numbers.city.cap[本丸]；同種前 3 棟全額、第 4 棟起 dim（保底 50%）；沒接上道路（本丸、大手道、小路）× unlinked。
 *           第 2 期：相鄰加成 CG.bon（範圍內的組合、地塊特性、町屋、礦山／石場，合計上限 +25%，礦山石場另計）併入 CG.mul；拆除（退 30%）、移建／互換（1 命令＋20% 金木，當回合不產出）、清林。
 * 依賴    : 401（TK.D.N）、402（TK.MAP.rsty）、404（城內邏輯）
 * ========================================================================== */
'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, CG = TK.CG = {}, NN = 17, C = 8;   /* r3.819：13×13 → 17×17（外兩圈 d＝7、8 是地形帶，開墾後可蓋） */
  const N = () => TK.D.N, CN = () => N().city || {};
  const key = (i, j) => i + ',' + j, unkey = k => { const c = k.indexOf(','); return c > 0 ? [+k.slice(0, c), +k.slice(c + 1)] : k.split(',').map(Number); };
  const dOf = (i, j) => Math.max(Math.abs(i - C), Math.abs(j - C));
  CG.key = key; CG.unkey = unkey; CG.d = dOf; CG.NN = NN; CG.C = C;
  CG.pos = (i, j) => [1440 + (i - j) * 96, 864 + (i + j - 2 * C) * 48];   /* 本丸中心固定在原圖 (1440,864) */
  CG.Y0 = 864 - 2 * C * 48; CG.CK = key(C, C);
  CG.R = x => Math.min(6, (x.hm || 1) + 1);
  CG.reach = x => Math.min(C, CG.R(x) + 2);   /* 可蓋範圍＝城牆外再兩圈 */
  CG.axis = (i, j) => (i === C || j === C) && dOf(i, j) >= 2;
  CG.terOf = id => ((N().terr || {})[TK.D.S[id].r] || 'plain');
  const ID = new WeakMap(); CG.idOf = x => { let id = ID.get(x); if (!id) { id = Object.keys(TK.S.X).find(k => TK.S.X[k] === x); if (id) ID.set(x, id); } return id; };

  /* r3.826 效能：暫存只在一次計算期間有效（CG.hold 開始→結束就丟）。期間城的狀態不會變，所以結果跟逐格重算完全相同；
   * 期間不可以改 x（蓋、搬、開墾都在外面做）。原本後期一回合要花 2～3 秒，八成在這裡反覆查建築位置。 */
  let HM = null;
  CG.hold = function (id, fn) { if (HM && HM.id === id) return fn(); const p = HM; HM = { id, x: TK.S.X[id], b: null, h: null, hp: null, ln: null, tr: {}, cn: {}, lk: {}, bs: {}, ml: {}, ps: null }; try { return fn(); } finally { HM = p; } };
  const on = id => (HM && HM.id === id ? HM : null), onX = x => (HM && HM.x === x ? HM : null);

  /* ---------- 地形格（種子隨機） ---------- */
  const TT = ['forest', 'bamboo', 'hill', 'rock', 'mine', 'quarry', 'lake', 'onsen'];
  /* 地形帶（d≥7）：依地形權重分群（種子 Voronoi），留 2–3 成草地；可開墾的種類在 CLR（開墾得到的資源） */
  const BT = ['forest', 'grove', 'thicket', 'hill', 'rock', 'boulder', 'reed', 'wild', 'lake', 'bamboo', 'fallen', 'ruin', 'pond', 'cliff'];
  const BW = { plain: [2, 3, 1, 1, .5, 1, 1, 4, 1, 1, 1, 1, 1, .3], river: [2, 2, 1, .5, .5, 1, 4, 2, 2, 1, 1, .5, 2, .2], forest: [6, 3, 3, 1, 1, 1, .5, 1, .5, 2, 2, .5, .5, .5], harbor: [2, 2, 2, 1, 1, 2, 3, 2, 1, .5, .5, 1, 1, .5],
    snow: [4, 2, 2, 2, 2, 2, .5, 1, 1, 0, 1, 1, .5, 1.5], desert: [.5, .5, 3, 2, 3, 3, 0, 3, .5, 0, .3, 2, .2, 1], yokai: [4, 3, 2, 1, 1, 1, 2, 2, 1, 1, 1.5, 1.5, 1, .5], nordic: [5, 2, 2, 2, 2, 3, 1, 1, 1, 0, 1.5, .5, .5, 1.5] };
  const CLR = { forest: ['wood', 300], bamboo: ['wood', 250], grove: ['wood', 200], thicket: ['wood', 120], boulder: ['stone', 200], reed: ['food', 150], wild: ['food', 200], fallen: ['wood', 150], ruin: ['stone', 150] };
  CG.CLR = CLR;
  const WT = { plain: [3, 1, 2, 1, 1, 1, 2, .2], river: [2, 2, 1, 1, .5, 1, 3, .2], forest: [5, 2, 3, 3, 2, 2, 1, .5], harbor: [2, 1, 1, 2, .5, 1, 1, .2],
    snow: [3, 0, 2, 3, 2, 1, 1, 1], desert: [.5, 0, 2, 4, 2, 3, 1, 0], yokai: [3, 1, 2, 2, 1, 1, 2, .5], nordic: [4, 0, 2, 3, 2, 1, 2, 1] };
  const MAXN = { lake: 1, mine: 2, quarry: 2, onsen: 1 };
  CG.TN = { forest: '森林', bamboo: '竹林', hill: '小山', rock: '岩山', mine: '礦山', quarry: '石場', lake: '湖泊', onsen: '溫泉', grove: '林地', thicket: '灌木叢', boulder: '巨岩', reed: '蘆葦地', wild: '荒地', fallen: '倒木', ruin: '古蹟', pond: '池塘', cliff: '斷崖' };
  const TCACHE = {};
  function rng(s) { let r = (s % 2147483646) + 1; return () => (r = (r * 16807) % 2147483647) / 2147483647; }
  const seedOf = id => [...id].reduce((a, ch) => (a * 131 + ch.charCodeAt(0)) % 2147483647, 97);
  CG.terrain = function (id) { if (TCACHE[id]) return TCACHE[id];
    const R = rng(seedOf(id)), w = WT[CG.terOf(id)] || WT.plain, T = {}, cnt = {}, lakeL = [], tot = 14 + Math.floor(R() * 10);
    const free = (i, j) => i >= 0 && j >= 0 && i < NN && j < NN && dOf(i, j) >= 2 && dOf(i, j) <= 6 && !CG.axis(i, j) && !T[key(i, j)];
    const d2 = () => Object.keys(T).filter(k => dOf(...unkey(k)) === 2).length;
    const pick = () => { let s = 0; const ok = TT.map((t, i) => ((cnt[t] || 0) < (MAXN[t] || 99) ? w[i] : 0)); ok.forEach(v => (s += v)); let r = R() * s; for (let i = 0; i < TT.length; i++) { r -= ok[i]; if (r <= 0) return TT[i]; } return 'forest'; };
    const put = (i, j, t) => { if (!free(i, j) || (dOf(i, j) === 2 && d2() >= 2)) return false; T[key(i, j)] = t; return true; };
    let n = 0, guard = 0;
    while (n < tot && guard++ < 400) { const t = pick(), i = Math.floor(R() * NN), j = Math.floor(R() * NN); if (!free(i, j)) continue;
      if (t === 'lake' && R() < 0.6 && free(i + 1, j) && free(i, j + 1) && free(i + 1, j + 1) && Math.min(dOf(i, j), dOf(i + 1, j + 1)) >= 3) {   /* 2×2 大湖 */
        [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([a, b]) => { T[key(i + a, j + b)] = 'lake'; }); lakeL.push(key(i, j)); cnt.lake = 1; n += 4; continue; }
      if (!put(i, j, t)) continue; cnt[t] = (cnt[t] || 0) + 1; n++;
      if ((t === 'forest' || t === 'bamboo' || t === 'rock') && R() < 0.6) { const [a, b] = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(R() * 4)]; if (put(i + a, j + b, t)) { cnt[t]++; n++; } } }   /* 同類成群 */
    { const bw = BW[CG.terOf(id)] || BW.plain, sd = [], ns = 9 + Math.floor(R() * 6); let s0 = 0; bw.forEach(v => (s0 += v));   /* 地形帶 */
      for (let n2 = 0; n2 < ns; n2++) { let r = R() * s0, t = BT[0]; for (let k = 0; k < BT.length; k++) { r -= bw[k]; if (r <= 0) { t = BT[k]; break; } } sd.push([R() * NN, R() * NN, t]); }
      const gap = 0.2 + R() * 0.12, riv = CG.terOf(id) === 'river' ? Math.floor(R() * 4) : -1;   /* 河岸地形：地形帶一邊有一條溪（蘆葦） */
      for (let i = 0; i < NN; i++) for (let j = 0; j < NN; j++) { if (dOf(i, j) < 7 || CG.axis(i, j)) continue; const k = key(i, j); let bt = null, bd = 1e9;
        for (const [a, b, t] of sd) { const dd = (a - i) * (a - i) + (b - j) * (b - j); if (dd < bd) { bd = dd; bt = t; } }
        const h = ((i * 73856093) ^ (j * 19349663) ^ seedOf(id)) % 1000 / 1000; if (h < gap) continue;
        if (riv >= 0 && [i === 0, j === 0, i === NN - 1, j === NN - 1][riv] && h < 0.9) bt = 'reed';
        T[k] = bt; } }
    return (TCACHE[id] = { T, lakeL }); };
  CG.terAt = function (id, i, j) { const x = TK.S.X[id], k = key(i, j), t = CG.terrain(id).T[k]; if (!t) return null; if (CLR[t] && x && (x.clr || []).includes(k)) return null; return t; };
  CG.clrOf = (id, k) => CG.terrain(id).T[k] || null;   /* 開墾前是什麼（畫開墾後地表） */
  CG.isLakeL = (id, k) => CG.terrain(id).lakeL.includes(k);

  /* ---------- 建築、小路、格子種類 ---------- */
  CG.bAt = function (x) { const h = onX(x); return h ? h.b || (h.b = bAt0(x)) : bAt0(x); };
  const bAt0 = function (x) { const m = {}; (x.b || []).forEach((b, i) => { if (b && b.t) m[b.t] = i; }); (x.ft || []).forEach(q => { if (q.t) m[q.t] = -3; }); if (TK.ZONE) { const lt = TK.ZONE.tiles(x); for (const k in lt) m[k] = -4; }   /* −4＝地標（2×2） */   /* −3＝特色建築 */ for (const q of TK.qs(x)) if (q.k === 'b' && q.to === 1 && q.t) m[q.t] = -2; return m; };   /* 所有新建中的格子 */   /* −2＝施工中的新建物 */
  CG.inR = (x, i, j) => dOf(i, j) <= CG.R(x);
  CG.isRoad = (x, i, j) => CG.axis(i, j) && dOf(i, j) <= CG.R(x);
  CG.isRd = (x, i, j) => (x.rd || []).includes(key(i, j));
  CG.isRb = (x, i, j) => (x.rb || []).includes(key(i, j));   /* r3.819：大路（玩家自己鋪，石板） */
  const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  /* r3.820：接上道路＝4 格內（走格子距離）有大手道、大路或本丸；小路不再佔格，只是沿格子邊畫的細路（CG.lanes） */
  const RC = new WeakMap();
  CG.roadSet = function (x) { const sig = (x.hm || 1) + '|' + (x.rb || []).join(';'), c = RC.get(x); if (c && c.s === sig) return c.v; const v = [];
    for (let i = 0; i < NN; i++) for (let j = 0; j < NN; j++) if (dOf(i, j) <= 1 || CG.axis(i, j) || CG.isRb(x, i, j)) v.push([i, j]);   /* 大手道含城牆外那段 */ RC.set(x, { s: sig, v }); return v; };
  CG.roadDist = (x, i, j) => { let m = 99; for (const [a, b] of CG.roadSet(x)) { const d = Math.abs(a - i) + Math.abs(b - j); if (d < m) m = d; } return m; };
  CG.linked = function (id, i, j) { const h = on(id), q = i * NN + j; if (!h) return linked0(id, i, j); return q in h.lk ? h.lk[q] : (h.lk[q] = linked0(id, i, j)); };
  const linked0 = function (id, i, j) { const x = TK.S.X[id]; return CG.roadDist(x, i, j) <= ((CN().laneReach) || 4); };
  /* 細路：每棟沒貼著道路的建築，沿格子邊（格點）走到最近的道路格角；回傳線段 [[u0,v0,u1,v1], ...]（格點座標＝格子中心 ±0.5） */
  const LC = new WeakMap();
  CG.lanes = function (id) { const h = on(id); return h ? h.ln || (h.ln = lanes0(id)) : lanes0(id); };
  const lanes0 = function (id) { const x = TK.S.X[id]; if (!x || !x.b) return { seg: [], tiles: new Set(), served: new Set() };
    const sig = (x.b || []).map(b => (b && b.t ? b.t : '')).join(';') + '|' + (x.lm || []).map(l => l.t).join(';') + '|' + CG.roadSet(x).length + (x.rb || []).join(';'), c = LC.get(x); if (c && c.s === sig) return c.v;
    const RS = new Set(CG.roadSet(x).map(([a, b]) => key(a, b))), seg = [], segK = new Set(), tiles = new Set(), served = new Set(), V = (u, v) => u + ':' + v;
    const wet = (i, j) => { const t = CG.terAt(id, i, j); return t === 'lake' || t === 'pond'; };
    const goalV = (u, v) => [[u - 0.5, v - 0.5], [u + 0.5, v - 0.5], [u - 0.5, v + 0.5], [u + 0.5, v + 0.5]].some(([a, b]) => RS.has(key(a, b)));   /* 格點碰到道路格 */
    const T = (x.b || []).filter(b => b && b.t).map(b => b.t).concat((x.lm || []).map(l => l.t));
    for (const t of T) { const [ti, tj] = unkey(t); if (N4.some(([a, b]) => RS.has(key(ti + a, tj + b)))) continue;   /* 已經貼著道路 */
      const st = [[ti - 0.5, tj - 0.5], [ti + 0.5, tj - 0.5], [ti - 0.5, tj + 0.5], [ti + 0.5, tj + 0.5]], P = {}, Q = []; let end = null;
      for (const [u, v] of st) { P[V(u, v)] = null; Q.push([u, v]); } let qi = 0;
      while (qi < Q.length && qi < 600) { const [u, v] = Q[qi++]; if (goalV(u, v) || segK.has('n' + V(u, v))) { end = [u, v]; break; }
        for (const [a, b] of N4) { const nu = u + a, nv = v + b, k = V(nu, nv); if (nu < -0.5 || nv < -0.5 || nu > NN - 0.5 || nv > NN - 0.5 || k in P) continue;
          const t1 = a ? [u + a / 2, v - 0.5] : [u - 0.5, v + b / 2], t2 = a ? [u + a / 2, v + 0.5] : [u + 0.5, v + b / 2];   /* 這條邊兩側的格子 */
          if (wet(...t1) && wet(...t2)) continue; P[k] = [u, v]; Q.push([nu, nv]); } }
      if (!end) continue; served.add(t);
      for (let cur = end; P[V(...cur)]; cur = P[V(...cur)]) { const pr = P[V(...cur)], sk = [V(...pr), V(...cur)].sort().join('|'); if (!segK.has(sk)) { segK.add(sk); seg.push([pr[0], pr[1], cur[0], cur[1]]); }
        segK.add('n' + V(...cur)); segK.add('n' + V(...pr)); for (const [a, b] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) tiles.add(key(cur[0] + a, cur[1] + b)); } }
    const v = { seg, tiles, served }; LC.set(x, { s: sig, v }); return v; };
  /* 靠水：8 鄰格有湖；海港、河岸地形的範圍邊緣靠水那一側（海港：i 或 j 最小的那兩邊；河岸：i 最小那一邊） */
  CG.water = function (id, i, j) { const x = TK.S.X[id], R = CG.R(x), lo = C - R, ter = CG.terOf(id);
    if (N8.some(([a, b]) => CG.terAt(id, i + a, j + b) === 'lake')) return true;
    return (ter === 'harbor' && (i === lo || j === lo)) || (ter === 'river' && i === lo); };
  CG.trait = function (id, i, j) { const h = on(id), q = i + ',' + j; if (!h) return trait0(id, i, j); return h.tr[q] || (h.tr[q] = trait0(id, i, j)); };
  const trait0 = function (id, i, j) { const o = {}, x = TK.S.X[id];
    if (CG.water(id, i, j)) o.water = 1;
    N8.forEach(([a, b]) => { const t = CG.terAt(id, i + a, j + b); if (t === 'rock' || t === 'mine' || t === 'quarry') o.mount = 1; if (t === 'forest' || t === 'bamboo') o.wood = 1; if (t === 'mine') o.mine = 1; if (t === 'quarry') o.quarry = 1; if (t === 'onsen') o.onsen = 1; });
    if (N4.some(([a, b]) => CG.isRoad(x, i + a, j + b))) o.street = 1;
    if (N4.some(([a, b]) => CG.isRb(x, i + a, j + b))) o.big = 1;
    if (CG.terAt(id, i, j) === 'hill') o.hill = 1; return o; };
  /* 這一格能不能蓋 k（k 省略＝任何建物） */
  CG.can = function (id, i, j, k) { const h = on(id), q = i + ',' + j; let r; if (!h) r = can0(id, i, j); else r = q in h.cn ? h.cn[q] : (h.cn[q] = can0(id, i, j));
    if (r === true && k === 'minato' && (!TK.D.S[id].port || !CG.water(id, i, j))) return '港口要蓋在靠水的格子'; return r; };
  const can0 = function (id, i, j) { const x = TK.S.X[id]; if (i < 0 || j < 0 || i >= NN || j >= NN) return '格子外';
    if (dOf(i, j) <= 1) return '本丸'; if (CG.axis(i, j)) return '大手道'; if (dOf(i, j) > CG.reach(x)) return '還沒開拓';   /* 整張格子一開始都能蓋；本丸範圍只決定城牆 */
    if (CG.isRd(x, i, j)) return '小路'; if (CG.isRb(x, i, j)) return '大路'; const t = CG.terAt(id, i, j); if (t && t !== 'hill') return CG.TN[t];
    if (CG.bAt(x)[key(i, j)] !== undefined) return '已有建築';
    return true; };
  /* 新建築的預設位置（電腦、舊介面用）：接得上道路＞地塊適合＞離本丸近 */
  const SUIT = { ta: 'water', minato: 'water', ishi: 'quarry', kaji: 'mine', bassai: 'wood', ichi: 'street', souko: 'street', kenkyu: 'hill', heiei: 'hill' };
  CG.best = function (id, k) { return CG.hold(id, () => (k in HM.bs ? HM.bs[k] : (HM.bs[k] = best0(id, k)))); };
  const best0 = function (id, k) { let best = null, bs = -1e9;
    for (let i = 0; i < NN; i++) for (let j = 0; j < NN; j++) { if (CG.can(id, i, j, k) !== true) continue; const tr = CG.trait(id, i, j);
      const s = (CG.linked(id, i, j) ? 100 : 0) + CG.bon(id, k, key(i, j), 1).tot * 200 + (tr[SUIT[k]] ? 10 : 0) - dOf(i, j) * 3 - (Math.abs(i - C) + Math.abs(j - C)) * 0.1;   /* 電腦：吃得到的加成越多越好 */
      if (s > bs) { bs = s; best = key(i, j); } }
    return best; };

  /* ---------- 相鄰加成、地塊特性（第 2 期） ----------
   * 範圍：建築 Lv1–4 周圍 8 格、Lv5 周圍 2 格；本丸＝d＝2 那一圈。B 在 A 的範圍內 → A 得到加成。
   * 合計上限 +25%（礦山、石場那一項另計，不受上限）。只影響「這棟自己的產出」：金、糧、木、石、鐵、研發點（研究所）、訓練（校場）。 */
  const ADJ = [['shuku', 'ichi', 0.08], ['chaya', 'ichi', 0.05], ['kawara', 'ishi', 0.08], ['umaya', 'heiei', 0.10], ['iyaku', 'heiei', 0.08], ['jinja', 'kenkyu', 0.05], ['ichi', 'souko', 0.08], ['ichi', 'minato', 0.12], ['ichi', 'ichi', 0.05], ['ta', 'souko', 0.08], ['ta', 'ta', 0.05], ['bassai', 'souko', 0.08], ['ishi', 'souko', 0.08],
    ['kaji', 'ishi', 0.15], ['kenkyu', 'kojo', 0.10], ['kenkyu', 'honmaru', 0.05], ['kojo', 'heiei', 0.15], ['ichi', 'ishi', -0.05], ['kenkyu', 'kaji', -0.05]];
  const TRB = { water: [['ta', 'minato'], 0.10], mount: [['ishi', 'kaji'], 0.15], wood: [['bassai'], 0.15], street: [['ichi', 'souko'], 0.10], hill: [['kenkyu', 'heiei'], 0.10] };
  CG.ADJ = ADJ; CG.TRB = TRB;
  CG.rng = lv => (lv >= 5 ? 2 : 1);
  CG.inRange = (ti, tj, lv, i, j) => Math.max(Math.abs(i - ti), Math.abs(j - tj)) <= CG.rng(lv) && !(i === ti && j === tj);
  /* 這棟（或假設 k 蓋在 tile、等級 lv）能拿到的加成：回傳 { tot, uncap, src:[[說明, 值]] } */
  CG.bon = function (id, k, tile, lv, skipIdx) { const x = TK.S.X[id], [ti, tj] = unkey(tile), src = []; let tot = 0, unc = 0;
    const hh = on(id), PS = hh && hh.ps ? hh.ps : []; if (!(hh && hh.ps)) { (x.b || []).forEach((b, i) => { if (b && b.t) PS.push([b.k, ...unkey(b.t), i, b.t]); }); if (hh) hh.ps = PS; } const others = PS.filter(q => q[3] !== skipIdx && q[4] !== tile);
    for (const [a, bk, v] of ADJ) { if (a !== k) continue; let hit = false;
      if (bk === 'honmaru') hit = dOf(ti, tj) === 2; else hit = others.some(([ok, i, j]) => ok === bk && CG.inRange(ti, tj, lv, i, j));
      if (hit) { src.push([TK.D.N.bld[bk].n + '在範圍內', v * 0.5]); tot += v * 0.5; } }   /* r3.818.3：兩棟相鄰加成減半（改由區域加成為主） */
    const tr = CG.trait(id, ti, tj); for (const t in TRB) if (tr[t] && TRB[t][0].includes(k)) { src.push([{ water: '靠水', mount: '靠山', wood: '靠林', street: '主街', hill: '高台' }[t], TRB[t][1]]); tot += TRB[t][1]; }
    if ((k === 'ichi' || k === 'shuku' || k === 'chaya') && tr.big) { src.push(['面向大路', 0.03]); tot += 0.03; }
    if ((x.hm || 1) >= 3 && CG.lanes(id).served.has(tile)) { const v = (x.hm || 1) >= 5 ? 0.02 : 0.01; src.push(['石板路', v]); tot += v; }   /* r3.820：本丸 Lv3 起細路升石板 */
    if (k === 'bassai' && N8.some(([a, b]) => CG.terAt(id, ti + a, tj + b) === 'bamboo')) { src.push(['鄰近竹林', 0.05]); tot += 0.05; }
    const H = (k === 'ichi' || k === 'ta') ? housePos(id).filter(([i, j]) => CG.inRange(ti, tj, lv, i, j)).length : 0;
    if (k === 'ichi' && H >= 3) { src.push(['町屋 ' + H + ' 戶', 0.05]); tot += 0.05; }
    if (k === 'ta' && H) { const v = Math.min(0.06, H * 0.01); src.push(['町屋 ' + H + ' 戶', v]); tot += v; }
    tot = Math.min(tot, (CN().adjCap || 0.25));
    const scan = t => { const g = CG.rng(lv); for (let i = Math.max(0, ti - g); i <= Math.min(NN - 1, ti + g); i++) for (let j = Math.max(0, tj - g); j <= Math.min(NN - 1, tj + g); j++) if (CG.inRange(ti, tj, lv, i, j) && CG.terAt(id, i, j) === t) return true; return false; };
    { const z = CG.zoneAt(x, k, tile, skipIdx); if (z) { const up = (z.zc === 'mil' || z.zc === 'com') && TK.ZONE ? TK.ZONE.val(x, 'zoneUp') : 0; src.push([z.n + '（' + z.size + ' 棟相連）', z.k + up]); unc += z.k + up; } }   /* 區域加成（城下町再加） */
    if (k === 'kaji' && scan('mine')) { src.push(['礦山在範圍內', 0.30]); unc += 0.30; }
    if (k === 'ishi' && scan('quarry')) { src.push(['石場在範圍內', 0.30]); unc += 0.30; }
    return { tot: tot + unc, src }; };
  /* ---------- 區域加成：同類建築上下左右相連 n 棟（n≥3）＝ +10%×(n−2)，最多 +40% ---------- */
  const ZC = { ichi: 'com', shuku: 'com', minato: 'com', chaya: 'com', ta: 'agr', souko: 'agr', bassai: 'ind', ishi: 'ind', kaji: 'ind', kawara: 'ind', heiei: 'mil', kojo: 'mil', umaya: 'mil', kobo: 'mil', shinobi: 'mil', jinja: 'tem', iyaku: 'tem' };
  const ZN = { com: '商人町', agr: '農村', ind: '職人町', mil: '武家町', tem: '門前町' };
  CG.ZC = ZC; CG.ZN = ZN;
  CG.zoneAt = function (x, k, tile, skipIdx) { const zc = ZC[k], Z = (TK.D.N.city && TK.D.N.city.zone) || { min: 3, per: 0.1, max: 0.4 }; if (!zc || !tile) return null; const M = {};
    (x.b || []).forEach((b, i) => { if (b && b.t && i !== skipIdx && ZC[b.k] === zc && !(b.off && TK.S.t < b.off)) M[b.t] = 1; }); M[tile] = 1;
    const seen = { [tile]: 1 }, Q = [tile]; while (Q.length) { const [i, j] = unkey(Q.pop()); for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = key(i + a, j + c); if (M[q] && !seen[q]) { seen[q] = 1; Q.push(q); } } }
    const size = Object.keys(seen).length; if (size < Z.min) return null; return { zc, n: ZN[zc], size, k: Math.min(Z.max, Z.per * (size - Z.min + 1)) }; };
  /* 城裡已形成的町（給畫面標名）：[{ n, size, k, tiles }] */
  CG.zonesOf = function (x) { const out = [], done = {}; (x.b || []).forEach((b, i) => { if (!b || !b.t || done[b.t] || !ZC[b.k]) return; const z = CG.zoneAt(x, b.k, b.t, i); const zc = ZC[b.k], M = {}; (x.b || []).forEach(q => { if (q && q.t && ZC[q.k] === zc) M[q.t] = 1; });
      const seen = { [b.t]: 1 }, Q = [b.t]; while (Q.length) { const [a0, c0] = unkey(Q.pop()); for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = key(a0 + a, c0 + c); if (M[q] && !seen[q]) { seen[q] = 1; Q.push(q); } } }
      for (const t in seen) done[t] = 1; if (z) out.push(Object.assign({ tiles: Object.keys(seen) }, z)); }); return out; };
  /* 民居外觀：周圍 2 格內最多的那一類建築（同數取最近）；回傳 shoka 商家、noka 農家、shokunin 職人、buke 武家、monzen 門前 */
  const HT = { com: 'shoka', agr: 'noka', ind: 'shokunin', mil: 'buke', tem: 'monzen' };
  CG.houseType = function (x, i, j) { const c = {}; let best = null, bv = 0; (x.b || []).forEach(b => { if (!b || !b.t || !ZC[b.k]) return; const [a, d] = unkey(b.t), dd = Math.max(Math.abs(a - i), Math.abs(d - j)); if (dd > 2) return; c[ZC[b.k]] = (c[ZC[b.k]] || 0) + 3 - dd; });
    for (const z in c) if (c[z] > bv) { bv = c[z]; best = z; } return best ? HT[best] : null; };
  CG.bonOf = (x, idx) => { const b = x.b[idx], id = CG.idOf(x); return b && b.t && id ? CG.bon(id, b.k, b.t, b.lv, idx) : { tot: 0, src: [] }; };
  /* 城內某種建築的最高加成（研究所→研發點、校場→訓練） */
  CG.bestBon = (x, k) => Math.max(0, ...(x.b || []).map((b, i) => (b && b.k === k ? CG.bonOf(x, i).tot * CG.mul(x, i, 1) : 0)));

  /* ---------- 效果倍率：同種遞減、沒接道路 ---------- */
  CG.mul = function (x, idx, noBon) { const h = onX(x), q = idx + (noBon ? 'n' : ''); if (!h) return mul0(x, idx, noBon); return q in h.ml ? h.ml[q] : (h.ml[q] = mul0(x, idx, noBon)); };
  const mul0 = function (x, idx, noBon) { const b = x.b[idx]; if (!b) return 0; if (b.off && TK.S.t < b.off) return 0;   /* 移建中不產出 */ const c = CN(), dim = c.dim || [1, 1, 1, 0.8, 0.65, 0.5];
    const same = x.b.map((q, i) => [q, i]).filter(([q]) => q && q.k === b.k).sort((a, z) => z[0].lv - a[0].lv || a[1] - z[1]), r = same.findIndex(([, i]) => i === idx);
    let m = dim[Math.min(r, dim.length - 1)]; const id = CG.idOf(x);
    if (id && b.t) { const [i, j] = unkey(b.t); if (!CG.linked(id, i, j)) m *= (c.unlinked || 0.8); if (!noBon) m *= 1 + CG.bon(id, b.k, b.t, b.lv, idx).tot; }
    return m; };

  /* ---------- 城牆、地表、町屋 ---------- */
  CG.walls = function (id) { const x = TK.S.X[id], hm = x.hm || 1, R = CG.R(x), tier0 = Math.max(1, Math.min(5, (x.def && x.def.lv) || 1));
    const rs = hm >= 5 ? [6, 4, 2] : hm >= 3 ? [R, 2] : [R];   /* 由外到內 */
    return rs.map((r, li) => ({ r, li, tier: Math.min(5, tier0 + li), dmg: !!(x.wall && x.wall[li] && x.wall[li].some(v => v < 1)), br: !!(x.wall && x.wall[li] && x.wall[li].some(v => v < 0.5)) })); };
  /* 一道牆的格子邊：回傳 [{ a:[u,v], b:[u,v], gate, out:[i,j], side }]（u、v 為連續格子座標，格子中心是整數） */
  CG.wallEdges = function (id, r) { const lo = C - r - 0.5, hi = C + r + 0.5, E = [];
    for (let s = C - r; s <= C + r; s++) {
      E.push({ a: [s - 0.5, lo], b: [s + 0.5, lo], out: [s, C - r - 1], gate: s === C, side: 'ne' });   /* v＝lo（右上邊） */
      E.push({ a: [s - 0.5, hi], b: [s + 0.5, hi], out: [s, C + r + 1], gate: s === C, side: 'sw' });   /* 左下邊 */
      E.push({ a: [lo, s - 0.5], b: [lo, s + 0.5], out: [C - r - 1, s], gate: s === C, side: 'nw' });   /* 左上邊 */
      E.push({ a: [hi, s - 0.5], b: [hi, s + 0.5], out: [C + r + 1, s], gate: s === C, side: 'se' }); }   /* 右下邊 */
    return E.filter(e => { if (e.gate) return true; const t = CG.terAt(id, e.out[0], e.out[1]); return !(t === 'lake' || t === 'rock' || CG.isShore(id, e.out[0], e.out[1])); }); };
  /* 海港、河岸：範圍外靠水那一排是水（海港＝左上、右上兩邊；河岸＝左上一邊），城牆在那裡不蓋 */
  CG.isShore = function (id, i, j) { const ter = CG.terOf(id); if (ter !== 'harbor' && ter !== 'river') return false; const w = C - CG.R(TK.S.X[id]) - 1; return i === w || (ter === 'harbor' && j === w); };   /* 天然屏障 */
  CG.gTier = (x, d) => Math.max(1, Math.min(4, (x.hm || 1) - d + 2));
  CG.houses = id => housePos(id).map(([i, j]) => key(i, j));
  const housePos = function (id) { return CG.hold(id, () => HM.hp || (HM.hp = housePos0(id))); };
  const housePos0 = function (id) { const x = TK.S.X[id], L = [], pc = TK.popCap(x) || 1;
    for (let i = 0; i < NN; i++) for (let j = 0; j < NN; j++) if (dOf(i, j) <= CG.R(x) && CG.can(id, i, j) === true) L.push([i, j]);
    const LT = CG.lanes(id).tiles, on = ([i, j]) => (LT.has(key(i, j)) ? 0 : 1);   /* r3.820：民居先長在細路兩旁 */
    L.sort((p, q) => on(p) - on(q) || (Math.min(Math.abs(p[0] - C), Math.abs(p[1] - C)) - Math.min(Math.abs(q[0] - C), Math.abs(q[1] - C))) || dOf(p[0], p[1]) - dOf(q[0], q[1]) || p[0] - q[0] || p[1] - q[1]);
    const full = (TK.D.N.city && TK.D.N.city.houseFull) || 24000; return L.slice(0, Math.floor(L.length * Math.min(1, x.pop / pc, x.pop / full))); };   /* 町屋看人口絕對值（houseFull 才蓋滿），開局不再像發展好的城 */

  /* ---------- 小路（自動、免費）：新建築開工時，從那一格找最近的道路接過去；遇到湖、蘆葦就架橋 ---------- */
  CG.autoRoad = function (id, tile) { return;   /* r3.820：小路改成畫面上的細路（CG.lanes），不再佔格 */ const x = TK.S.X[id]; if (!x || !tile) return; const [ti, tj] = unkey(tile); if (CG.linked(id, ti, tj)) return;
    const goal = (i, j) => dOf(i, j) <= 1 || CG.isRoad(x, i, j) || CG.isRd(x, i, j) || CG.isRb(x, i, j), bAt = CG.bAt(x), Rv = CG.reach(x);
    const cost = (i, j) => { if (i < 0 || j < 0 || i >= NN || j >= NN || dOf(i, j) > Rv) return 0; const k = key(i, j); if (k === tile || bAt[k] !== undefined) return 0; const t = CG.terAt(id, i, j);
      if (t === 'lake' || t === 'reed' || t === 'pond') return 4; if (t && t !== 'hill') return 0; return 1; };   /* 樹林、岩山不能過；湖、蘆葦＝架橋 */
    const D = {}, P = {}, Q = [[0, tile]]; D[tile] = 0; let end = null;
    while (Q.length) { Q.sort((a, b) => a[0] - b[0]); const [dd, k] = Q.shift(); if (dd > D[k]) continue; const [i, j] = unkey(k);
      if (k !== tile && goal(i, j)) { end = k; break; }
      for (const [a, b] of N4) { const ni = i + a, nj = j + b, nk = key(ni, nj); if (ni < 0 || nj < 0 || ni >= NN || nj >= NN) continue; const g = goal(ni, nj) ? 0.5 : cost(ni, nj); if (!g) continue;
        if (D[nk] === undefined || dd + g < D[nk]) { D[nk] = dd + g; P[nk] = k; Q.push([dd + g, nk]); } } }
    if (!end) return; x.rd = x.rd || []; for (let k = P[end]; k && k !== tile; k = P[k]) if (!x.rd.includes(k)) x.rd.push(k); };
  /* 大路：玩家自己鋪（石板、比較寬），面向大路的市場、宿場、茶屋 +3% */
  CG.bigRoad = function (f, id, i, j) { const x = TK.S.X[id], k = key(i, j); if (!TK.own(x, f)) return '不是自己的領地';
    x.rb = x.rb || []; const at = x.rb.indexOf(k); if (at >= 0) { x.rb.splice(at, 1); return true; }
    const wasRd = CG.isRd(x, i, j); if (wasRd) x.rd.splice(x.rd.indexOf(k), 1); const ok = CG.can(id, i, j); if (ok !== true) { if (wasRd) x.rd.push(k); return ok; }
    const c = CN().bigRoad || 50; if (TK.S.F[f].res.gold < c) { if (wasRd) x.rd.push(k); return '資源不足：金' + c; } TK.S.F[f].res.gold -= c; x.rb.push(k); return true; };
  /* ---------- 小路（舊：手動鋪） ---------- */
  CG.road = function (f, id, i, j) { const x = TK.S.X[id], k = key(i, j); if (!TK.own(x, f)) return '不是自己的領地';
    x.rd = x.rd || []; const at = x.rd.indexOf(k); if (at >= 0) { x.rd.splice(at, 1); return true; }
    const ok = CG.can(id, i, j); if (ok !== true) return ok; const c = CN().road || 50; if (TK.S.F[f].res.gold < c) return '資源不足：金' + c;
    TK.S.F[f].res.gold -= c; x.rd.push(k); return true; };

  /* ---------- 拆除、移建、清林（第 2 期） ---------- */
  const cmd1 = f => { const s = TK.S.F[f]; if (s.cmd <= 0) return '命令不足'; s.cmd--; return true; };
  const pre = (f, x) => (!TK.own(x, f) ? '不是自己的領地' : (TK.S.pend || []).some(q => q.id === CG.idOf(x)) ? '城被包圍中' : TK.S.F[f].cmd <= 0 ? '命令不足' : true);
  CG.demoRefund = (x, b) => { const o = {}; for (let l = 1; l <= b.lv; l++) { const c = TK.bldCost(b.k, l, x); for (const r in c) o[r] = (o[r] || 0) + c[r]; } for (const r in o) o[r] = Math.round(o[r] * (CN().demoBack || 0.3)); return o; };
  CG.demolish = function (f, id, idx) { const x = TK.S.X[id], b = x.b[idx]; if (!b) return '沒有建築'; const ok = pre(f, x); if (ok !== true) return ok;
    const back = CG.demoRefund(x, b); cmd1(f); const res = TK.S.F[f].res; for (const r in back) res[r] = (res[r] || 0) + back[r]; x.b[idx] = null; if (f === TK.S.pf) TK.log(id, { k: 'demo', b: b.k }); return true; };
  CG.moveCost = (x, b) => { const c = TK.bldCost(b.k, b.lv, x), k = CN().moveK || 0.2; return { gold: Math.round((c.gold || 0) * k), wood: Math.round((c.wood || 0) * k) }; };
  CG.moveOk = function (id, idx, tile) { const x = TK.S.X[id], b = x.b[idx]; if (!b) return '沒有建築'; if (tile === b.t) return '原地';
    const j2 = CG.bAt(x)[tile]; const [i, j] = unkey(tile);
    if (j2 !== undefined) { if (j2 === -3) return '特色建築'; if (j2 < 0) return '施工中'; const o = x.b[j2]; if (b.k === 'minato' && !CG.water(id, i, j)) return '港口要靠水'; const [a, c] = unkey(b.t); if (o.k === 'minato' && !CG.water(id, a, c)) return '港口要靠水'; return 'swap'; }
    const saveT = b.t; b.t = '_'; const r = CG.can(id, i, j, b.k); b.t = saveT; return r; };
  CG.move = function (f, id, idx, tile) { const x = TK.S.X[id], b = x.b[idx], ok = CG.moveOk(id, idx, tile); if (ok !== true && ok !== 'swap') return ok; const p0 = pre(f, x); if (p0 !== true) return p0;
    const j2 = ok === 'swap' ? CG.bAt(x)[tile] : -1, cost = CG.moveCost(x, b); if (j2 >= 0) { const c2 = CG.moveCost(x, x.b[j2]); cost.gold += c2.gold; cost.wood += c2.wood; }
    if (!TK.afford(f, cost)) return '資源不足：' + TK.costTxt(cost); cmd1(f); TK.pay(f, cost);
    const t0 = b.t; b.t = tile; b.off = TK.S.t + 1; if (j2 >= 0) { x.b[j2].t = t0; x.b[j2].off = TK.S.t + 1; } if (f === TK.S.pf) TK.log(id, { k: 'mv', b: b.k, sw: j2 >= 0 ? x.b[j2].k : '' }); return true; };
  /* 電腦：每 12 回合每座城挑加成提升最多的一棟移建一次（提升 ≥5% 才搬） */
  CG.aiLayout = function (f) { for (const id of TK.citiesOf(f)) { const x = TK.S.X[id]; if (!x.b || x.q) continue; let bi = -1, bt = null, bg = 0.05;
      CG.hold(id, () => x.b.forEach((b, i) => { if (!b || !b.t || b.k === 'minato' || (b.off && TK.S.t < b.off)) return; const t2 = CG.best(id, b.k); if (!t2) return; const g = CG.bon(id, b.k, t2, b.lv, i).tot - CG.bonOf(x, i).tot; if (g > bg) { bg = g; bi = i; bt = t2; } }));   /* 只有找位置在暫存裡；搬家在外面 */
      if (bi >= 0 && CG.move(f, id, bi, bt) === true) { if (TK.S.F[f].cmd <= 0) return; } } };
  CG.clear = function (f, id, i, j) { const x = TK.S.X[id], t = CG.terAt(id, i, j); if (!CLR[t]) return '這格不能開墾'; if (dOf(i, j) > CG.reach(x)) return '本丸影響範圍外';
    if (!TK.own(x, f)) return '不是自己的領地'; const c = { gold: Math.round((CN().clearGold || 50) * (1 - (TK.ZONE ? TK.ZONE.val(x, 'clearC') : 0))) }; if (TK.S.F[f].cmd <= 0) return '命令不足'; if (!TK.afford(f, c)) return '資源不足：' + TK.costTxt(c);
    cmd1(f); TK.pay(f, c); const [rr, rv] = CLR[t]; TK.S.F[f].res[rr] = (TK.S.F[f].res[rr] || 0) + rv; (x.clr = x.clr || []).push(key(i, j)); if (f === TK.S.pf) TK.log(id, { k: 'clr', t, rr, rv }); return true; };
  CG.clearGain = t => CLR[t] || null;

  /* ---------- 舊存檔：沒有位置的建築依「離本丸由近到遠」放 ---------- */
  /* 特色建築：這座據點自己的（最多 2 座）；沒有的話放所在區的 1 座 */
  CG.feats = function (id) { const F = CN().feat || {}, r = TK.D.S[id].r, own = [id, id + '_b'].filter(c => F[c]); if (own.length) return own;
    const L = Object.keys(F).filter(c => c[0] !== '_' && TK.D.S[c.replace(/_b$/, '')] && TK.D.S[c.replace(/_b$/, '')].r === r); return L.slice(0, 1); };
  CG.featTile = function (id, c) { const port = (CN().featPort || []).includes(c); let best = null, bs = -1e9;
    for (let i = 0; i < NN; i++) for (let j = 0; j < NN; j++) { if (dOf(i, j) > 6 || CG.can(id, i, j) !== true || (port && !CG.water(id, i, j))) continue; const s = dOf(i, j) * 10 + (CG.linked(id, i, j) ? 5 : 0) - (i + j) * 0.01; if (s > bs) { bs = s; best = key(i, j); } }
    return best; };
  CG.fix = function (id) { const x = TK.S.X[id]; if (!x || !x.city || !x.b) return;
    if (!x.ft) x.ft = CG.feats(id).map(c => ({ id: c })); for (const q of x.ft) if (!q.t) { const t = CG.featTile(id, q.id); if (t) q.t = t; }
    for (const b of x.b) if (b && !b.t) { const t = CG.best(id, b.k === 'minato' && !TK.D.S[id].port ? 'ta' : b.k); if (t) b.t = t; }
    for (const q of TK.qs(x)) if (q.k === 'b' && !q.t) q.t = CG.best(id, q.b);
    for (const b of x.b) if (b && b.t && !b.ar) { b.ar = 1; CG.autoRoad(id, b.t); } };   /* 沒接上道路的舊建築補小路（每棟試一次） */
  /* r3.819：舊存檔（13×13）的格子鍵全部往外移 2 格 */
  const sh = k => { if (typeof k !== 'string' || k.indexOf(',') < 0) return k; const [i, j] = unkey(k); return key(i + 2, j + 2); };
  CG.migrate = function (id) { const x = TK.S.X[id]; if (!x || x.g17) return; x.g17 = 1;
    (x.b || []).forEach(b => { if (b && b.t) b.t = sh(b.t); }); (x.ft || []).forEach(q => { if (q.t) q.t = sh(q.t); }); if (x.rd) x.rd = x.rd.map(sh); if (x.clr) x.clr = x.clr.map(sh);
    for (const q of TK.qs(x)) if (q.t) q.t = sh(q.t); ((TK.S.CE || {})[id] || []).forEach(e => { if (e.tile) e.tile = sh(e.tile); }); };
  TK.cityFix = function () { for (const id in TK.S.X) { const x = TK.S.X[id]; if (x.rd && x.rd.length) x.rd = [];
      if (x.qs) { const seen = new Set(); x.qs = x.qs.filter(q => { if (!q) return false; const k = q.k + ':' + (q.k === 'b' ? (q.to === 1 ? 'n' + q.t : 'u' + q.i) : q.k === 'lm' ? q.z : '') + ':' + (q.to || ''); if (seen.has(k) || (q.left !== undefined && q.left < -1)) return false; seen.add(k); return true; });   /* r3.825：舊存檔裡重複登記、工期為負的工程清掉 */
        if (x.city) x.qs = x.qs.filter(q => q.k !== 'city'); x.q = x.qs[0] || null; } }   /* r3.820：舊的佔格小路清掉 */
    const old = !TK.S.g17; TK.S.g17 = 1; for (const id in TK.S.X) { const x = TK.S.X[id]; if (old) CG.migrate(id); else x.g17 = 1; if (x.city) CG.fix(id); } };
})();
