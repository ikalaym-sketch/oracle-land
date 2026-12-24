/* ==========================================================================
 * 檔案    : js/432_tk_zone.js
 * 版本    : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.839.0  (2026-12-25)　天下爭霸：合戰高潮（突入、擊破、總攻、潰逃）與電腦指揮、士氣與城牆調整、戰前戰術；玩測報告修正；浪人來訪、具申提案人輪替；探索戰報、盟約到期、委任保留金；本丸升級鷹架
 * 舊版    : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
 * 舊版    : r3.822.0  (2026-12-21)　天下爭霸：天下動向、傳聞、家臣具申、大局連動；修武將回合與城內小事件沒在跑；攻城牆生命調整；全部程式重新載入
 * 舊版    : r3.820.0  (2026-12-21)　天下爭霸：接上地標、地形、底圖、道路、民居新圖；外交信用與結盟門檻；r3.822：接天下動向（434）
 * 舊版    : r3.819.0  (2026-12-21)　新增：組合町 30 種與 2×2 地標（成立判定、町加成、地標建造／升級／休眠、專屬功能）；r3.820：接上地標 450、地形 55、17×17 底圖、道路與橋、民居 75 張新圖；地標可壓過小路與可開墾地形
 * 說明    : 天下爭霸——組合町（純邏輯）。資料在 a/tk/zones.json。
 *           成立：同一個相連塊（上下左右相連的建築）裡各種建築的數量達到 need；城下町（_adj）＝武家町、商人町兩個單類町相鄰。
 *           町加成 zb：成立就生效；同一個鍵多個組合町只取最高。地標加成 lb：地標蓋好、組合町還在才生效，Lv2 ×1.5、Lv3 ×2，各地標相加。
 *           每個鍵總和上限 cap（100%）。地標存在 x.lm＝[{ z, lv, t:'i,j'（2×2 左上） }]；施工中在佇列 { k:'lm', z, to, t }。
 *           加成鍵：comK 商業、agrK 農業、gold、food、wood、stone、iron、goldF（宿場、港口的金）、autumn 秋收、popG 人口成長、popCap 人口上限、
 *                   sec 治安／回合、loy 忠誠／季、rp 研發、train 訓練、rec 兵力恢復、recC 徵兵費、cap 徵兵上限、def 城防、heal 傷兵、store 金庫、
 *                   costK 工坊費、costW 兵器費、fixC 修牆費、clearC 開墾費、shurenC 修煉費、plot 計略、cavAtk 騎兵攻擊、trade 交易、zoneUp 單類町再加。
 * 依賴    : 403、404、420（TK.CG）
 * ========================================================================== */
'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, Z = TK.ZONE = {}, ZN = {}, CC = new WeakMap(); let ZD = null;
  fetch('a/tk/zones.json?v=' + G.VER).then(r => r.json()).then(j => { ZD = TK.ZD = j; j.list.forEach(z => { ZN[z.id] = z; }); }).catch(() => {});
  const CG = () => TK.CG, S = () => TK.S, N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  Z.ready = () => !!ZD; Z.of = id => ZN[id]; Z.list = () => (ZD ? ZD.list : []); Z.D = () => ZD;
  const act = b => b && b.t && !(b.off && S().t < b.off);
  Z.sig = x => (x.b || []).map(b => (act(b) ? b.k + b.t + b.lv : '')).join('|') + '#' + (x.lm || []).map(l => l.z + l.lv + l.t).join('|');

  /* 這座城成立的組合町：[{ z, tiles, lm（蓋好的地標或 null） }] */
  Z.combos = function (x) { if (!ZD || !x || !x.city || !x.b) return []; const s = Z.sig(x), c = CC.get(x); if (c && c.s === s) return c.v;
    const M = {}; x.b.forEach(b => { if (act(b)) M[b.t] = b.k; }); const seen = {}, comps = [];
    for (const t in M) { if (seen[t]) continue; const Q = [t], tl = []; seen[t] = 1; while (Q.length) { const k = Q.pop(); tl.push(k); const [i, j] = CG().unkey(k); for (const [a, b] of N4) { const q = CG().key(i + a, j + b); if (M[q] && !seen[q]) { seen[q] = 1; Q.push(q); } } } comps.push(tl); }
    const out = [], got = {};
    for (const z of ZD.list) { if (z.need._adj) continue;
      for (const tl of comps) { const cnt = {}; tl.forEach(k => { cnt[M[k]] = (cnt[M[k]] || 0) + 1; }); if (Object.keys(z.need).every(k => (cnt[k] || 0) >= z.need[k])) { got[z.id] = 1; out.push({ z, tiles: tl.filter(k => z.need[M[k]]) }); break; } } }
    { const sz = CG().zonesOf ? CG().zonesOf(x, 1) : [];   /* 城下町：兩個單類町相鄰 */
      for (const z of ZD.list) { if (!z.need._adj) continue; const [a, b] = z.need._adj, A = sz.filter(q => q.zc === a), B = sz.filter(q => q.zc === b); let hit = null;
        for (const p of A) for (const q of B) if (p.tiles.some(t => { const [i, j] = CG().unkey(t); return N4.some(([u, v]) => q.tiles.includes(CG().key(i + u, j + v))); })) hit = p.tiles.concat(q.tiles);
        if (hit) out.push({ z, tiles: hit }); } }
    for (const o of out) o.lm = (x.lm || []).find(l => l.z === o.z.id) || null;
    CC.set(x, { s, v: out }); return out; };
  /* 還差幾棟（看最接近的那一塊）、差哪些 */
  const best = (x, z) => { const M = {}; (x.b || []).forEach(b => { if (act(b)) M[b.t] = b.k; }); const seen = {}; let bm = null, bn = 99;
    const ev = cnt => { let m = 0; const L = []; for (const k in z.need) { const d = Math.max(0, z.need[k] - (cnt[k] || 0)); m += d; if (d) L.push([k, d]); } if (m < bn) { bn = m; bm = L; } };
    ev({}); for (const t in M) { if (seen[t]) continue; const Q = [t], cnt = {}; seen[t] = 1; while (Q.length) { const k = Q.pop(); cnt[M[k]] = (cnt[M[k]] || 0) + 1; const [i, j] = CG().unkey(k); for (const [a, c] of N4) { const q = CG().key(i + a, j + c); if (M[q] && !seen[q]) { seen[q] = 1; Q.push(q); } } } ev(cnt); }
    return [bn, bm || []]; };
  Z.miss = (x, z) => (z.need._adj ? 99 : best(x, z)[0]);
  Z.needTxt = (x, z) => best(x, z)[1].map(([k, d]) => TK.D.N.bld[k].n + (d > 1 ? ' ×' + d : '')).join('、');
  Z.active = (x, zid) => Z.combos(x).some(o => o.z.id === zid);
  /* 加成：町加成同鍵取最高；地標加成相加；總和上限 cap */
  const LK = [1, 1.5, 2];
  Z.val = function (x, k) { let zb = 0, lb = 0; for (const o of Z.combos(x)) { const v = o.z.zb[k] || 0; if (v > zb) zb = v; if (o.lm && o.z.lb[k]) lb += o.z.lb[k] * LK[Math.min(2, (o.lm.lv || 1) - 1)]; }
    const t = zb + lb + (k === 'zoneUp' && Z.fn(x, 'zoneUp2') ? 0.05 : 0); return k === 'sec' || k === 'loy' ? t : Math.min((ZD && ZD.cap) || 1, t); };
  /* 地標專屬功能：這座城（或這一家任何一座城）有沒有 */
  Z.fn = (x, code) => Z.combos(x).some(o => o.lm && o.z.fn === code);
  Z.ffn = (f, code) => !!f && TK.citiesOf(f).some(id => Z.fn(S().X[id], code));

  /* ---------- 地標：佔 2×2 ---------- */
  Z.cells = t => { const [i, j] = CG().unkey(t); return [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]].map(([a, b]) => CG().key(a, b)); };
  Z.lmQ = x => TK.qs(x).filter(q => q.k === 'lm');
  Z.lmCount = x => (x.lm || []).length + Z.lmQ(x).filter(q => q.to === 1).length;
  Z.lmMax = x => ((ZD && ZD.lmCap) || [1, 1, 2, 2, 3, 3])[Math.min(5, x.hm || 1)];
  Z.cost = lv => Object.assign({}, ((ZD && ZD.lmCost) || [])[lv - 1] || { gold: 3000 });
  Z.time = (lv, x) => Math.max(1, (((ZD && ZD.lmTime) || [4, 5, 6])[lv - 1] || 4) - (Z.ffn(x.o, 'buildFast') ? 1 : 0));
  Z.tileOk = function (id, zid, t) { const x = S().X[id], o = Z.combos(x).find(q => q.z.id === zid); if (!o) return '組合町還沒成立';
    const cs = Z.cells(t); for (const k of cs) { const [i, j] = CG().unkey(k); if (Z.cellOk(id, i, j)) continue; const r = CG().can(id, i, j); if (r !== true) return r; }
    const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    const adj = cs.some(k => { const [i, j] = CG().unkey(k); return N8.some(([a, b]) => o.tiles.includes(CG().key(i + a, j + b))); }); return adj ? true : '要靠近' + o.z.n; };
  /* 地標可以壓過小路、可開墾的地形（蓋的時候自動開墾、小路改道） */
  Z.cellOk = function (id, i, j) { const x = S().X[id], k = CG().key(i, j); if (CG().d(i, j) <= 1 || CG().axis(i, j) || CG().d(i, j) > CG().reach(x)) return false; if (CG().bAt(x)[k] !== undefined || CG().isRb(x, i, j)) return false;
    if (CG().isRd(x, i, j)) return true; const t = CG().terAt(id, i, j); return !!(t && CG().CLR[t]); };
  Z.prep = function (id, t) { const x = S().X[id]; for (const k of Z.cells(t)) { const [i, j] = CG().unkey(k); if (CG().isRd(x, i, j)) x.rd.splice(x.rd.indexOf(k), 1); const tt = CG().terAt(id, i, j); if (tt && CG().CLR[tt]) (x.clr = x.clr || []).push(k); }
    (x.b || []).forEach(b => { if (b && b.t) { b.ar = 0; } }); };
  Z.canBuild = function (f, id, zid) { const x = S().X[id], z = ZN[zid]; if (!z) return '沒有這種地標'; if (!TK.own(x, f)) return '不是自己的領地'; if (!Z.active(x, zid)) return z.n + '還沒成立';
    if ((x.lm || []).some(l => l.z === zid) || Z.lmQ(x).some(q => q.z === zid)) return '這座城已經有' + z.ln; if (Z.lmCount(x) >= Z.lmMax(x)) return '本丸等級不足（地標上限 ' + Z.lmMax(x) + ' 座）';
    if (TK.freeSlot(x) < 0) return '建築已達上限'; if (TK.qFull(x)) return '同時施工已滿'; return true; };
  Z.build = function (f, id, zid, t, sup) { const x = S().X[id], ok = Z.canBuild(f, id, zid); if (ok !== true) return ok; const tk = Z.tileOk(id, zid, t); if (tk !== true) return tk;
    const c = Z.cost(1); if (!TK.afford(f, c)) return '資源不足：' + TK.costTxt(c); if (S().F[f].cmd <= 0) return '命令不足';
    S().F[f].cmd--; TK.pay(f, c); Z.prep(id, t); const q = { k: 'lm', z: zid, to: 1, left: Z.time(1, x), t }; TK.qAdd(x, q); CG().autoRoad(id, t); (x.b || []).forEach(b => { if (b && b.t) CG().autoRoad(id, b.t); }); if (TK.JOB && sup) TK.JOB.sup(f, q, sup, c); if (f === S().pf) TK.log(id, { k: 'lmst', z: zid }); return true; };
  Z.upNeed = (x, l) => { const o = Z.combos(x).find(q => q.z.id === l.z); if (!o) return 99; const L = o.tiles.map(t => (x.b.find(b => b && b.t === t) || {}).lv || 1); return L.reduce((a, b) => a + b, 0) / Math.max(1, L.length); };
  Z.canUp = function (f, id, zid) { const x = S().X[id], l = (x.lm || []).find(q => q.z === zid); if (!l) return '還沒蓋'; if (l.lv >= 3) return '最高等級'; if (!Z.active(x, zid)) return '休眠中';
    if (Z.lmQ(x).some(q => q.z === zid)) return '工程中'; const need = ((ZD && ZD.lmUp) || [2, 4])[l.lv - 1]; if (Z.upNeed(x, l) < need) return '町內建築平均要 Lv' + need; if (TK.qFull(x)) return '同時施工已滿'; return true; };
  Z.up = function (f, id, zid, sup) { const x = S().X[id], ok = Z.canUp(f, id, zid); if (ok !== true) return ok; const l = x.lm.find(q => q.z === zid), c = Z.cost(l.lv + 1);
    if (!TK.afford(f, c)) return '資源不足：' + TK.costTxt(c); if (S().F[f].cmd <= 0) return '命令不足'; S().F[f].cmd--; TK.pay(f, c);
    const q = { k: 'lm', z: zid, to: l.lv + 1, left: Z.time(l.lv + 1, x), t: l.t }; TK.qAdd(x, q); if (TK.JOB && sup) TK.JOB.sup(f, q, sup, c); return true; };
  Z.done = function (x, q) { x.lm = x.lm || []; const l = x.lm.find(o => o.z === q.z); if (l) l.lv = q.to; else { x.lm.push({ z: q.z, lv: 1, t: q.t }); if (TK.NEWS && x.o) TK.NEWS.lm(x.o, CG().idOf(x), q.z); } };
  /* 格子：地標佔的 4 格（含施工中）→ 回傳 { tile: zid } */
  Z.tiles = function (x) { const m = {}; (x.lm || []).forEach(l => Z.cells(l.t).forEach(k => { m[k] = l.z; })); Z.lmQ(x).forEach(q => { if (q.to === 1) Z.cells(q.t).forEach(k => { m[k] = q.z; }); }); return m; };
  Z.at = (x, k) => { const m = Z.tiles(x); return m[k] || null; };

  /* ---------- 電腦：組合町成立、有空就蓋地標 ---------- */
  Z.ai = function (f) { if (!ZD) return; for (const id of TK.citiesOf(f)) { const x = S().X[id]; for (const o of Z.combos(x)) { if (Z.canBuild(f, id, o.z.id) !== true) continue;
    let best = null; for (const t0 of o.tiles) { const [i, j] = CG().unkey(t0); for (const [a, b] of [[1, 0], [-2, 0], [0, 1], [0, -2], [1, -1], [-2, 1], [1, 1], [-2, -2]]) { const t = CG().key(i + a, j + b); if (Z.tileOk(id, o.z.id, t) === true) { best = t; break; } } if (best) break; }
    if (best && Z.build(f, id, o.z.id, best) === true) return; } } };

  /* ---------- 地標專屬功能：勢力效果（併進 410 TK.tvAll） ---------- */
  Z.tv = function (f, o) { if (!ZD || !f) return; const C = TK.citiesOf(f).map(id => S().X[id]), mx = k => Math.max(0, ...C.map(x => Z.val(x, k)));
    o.rp = (o.rp || 0) + mx('rp') * 0.5; o.trainK = (o.trainK || 0) + mx('train') * 0.5 + (Z.ffn(f, 'gunUp') ? 0.2 : 0); o.woundK = (o.woundK || 0) + mx('rec');
    o.wallFix = (o.wallFix || 0) + mx('fixC') * 0.5 + (Z.ffn(f, 'siegeHp') ? 0.2 : 0); o.march = (o.march || 0) + (Z.ffn(f, 'march1') ? 0.25 : 0) + (Z.ffn(f, 'ship') ? 0.15 : 0); };
  /* ---------- 地標專屬功能：每季、每年 ---------- */
  const IT = () => TK.D.IT || { list: [] }, rnd = () => TK.rnd();
  const owned = () => new Set([].concat(...Object.values(S().F).map(s => s.items || []), ...Object.values(S().H).map(h => h.it || [])));
  const give = (f, src, rk) => { const own = owned(), L = IT().list.filter(q => (src ? q.src === src : !q.src) && (!rk || q.r === rk) && !own.has(q.n)); if (!L.length) return null; const it = L[Math.floor(rnd() * L.length)]; (S().F[f].items = S().F[f].items || []).push(it.n); return it.n; };
  const say = (f, id, t) => { if (f === S().pf) TK.log(id, { k: 'lmfn', s: t }); };
  Z.tick = function () { if (!ZD) return; const s = S(), sea0 = s.t % 9 === 0, yr0 = s.t % 36 === 0, aut0 = s.t % 36 === 18;
    for (const id in s.X) { const x = s.X[id]; if (!x.city || !x.o) continue; const f = x.o, fs = s.F[f]; if (!fs) continue;
      if (sea0) { const lv = Math.round(Z.val(x, 'loy')); if (lv) for (const n in s.H) { const h = s.H[n]; if (h.f === f && h.at === id && !h.dead && h.loy !== undefined) h.loy = Math.min(TK.loyCap ? TK.loyCap(n) : 100, h.loy + lv); }
        if (Z.fn(x, 'yakuhin')) { fs.wi = fs.wi || {}; if ((fs.wi.pill || 0) < 9) { fs.wi.pill = (fs.wi.pill || 0) + 1; say(f, id, '御藥園：兵糧丸 +1'); } }
        if (Z.fn(x, 'chinpin')) { const n = give(f, null, '珍品'); if (n) say(f, id, '商人座進貨「' + n + '」'); }
        if (Z.fn(x, 'intelEv') && !(fs.spyOn && fs.spyOn.u > s.t)) { const L = Object.keys(s.F).filter(g => g !== f && TK.citiesOf(g).length); if (L.length) { const g = L[Math.floor(rnd() * L.length)]; fs.spyOn = { f: g, u: s.t + 9 }; say(f, id, '遊廓大門：打聽到' + ((TK.D.FB || {})[g] || {}).n + '的情報'); } }
        x.nb = 0; x.kt = x.kt || 0; }
      if (yr0) { if (Z.fn(x, 'meiba')) { const n = give(f, '名馬'); if (n) say(f, id, '御牧產出名馬「' + n + '」'); }
        if (Z.fn(x, 'devPlus')) { x.devX = Math.min(500, (x.devX || 0) + 50); say(f, id, '開墾奉行所：開發上限 +50'); } x.kt = 0; }
      if (aut0 && Z.fn(x, 'festival')) { x.dev.sec = Math.min(TK.devCap('sec'), x.dev.sec + 10); for (const n in s.H) { const h = s.H[n]; if (h.f === f && h.at === id && !h.dead && h.loy !== undefined) h.loy = Math.min(TK.loyCap ? TK.loyCap(n) : 100, h.loy + 5); } say(f, id, '秋祭：治安 +10、在城武將忠誠 +5'); } } };
  /* 刀鍛冶工房：每年打造一把名刀；南蠻寺：每季買一件南蠻貨；兩替商：糧換金 */
  Z.KAT = { gold: 3000, iron: 500 }; Z.NB = { gold: 2500 }; Z.FX = [1000, 400];
  Z.craft = function (f, id) { const x = S().X[id]; if (!Z.fn(x, 'katana')) return '沒有刀鍛冶工房'; if (x.kt) return '今年已經打造過了'; if (!TK.afford(f, Z.KAT)) return '資源不足：' + TK.costTxt(Z.KAT);
    const own = owned(); if (!IT().list.some(q => q.src === '名刀' && !own.has(q.n))) return '名刀都已經打造完了'; TK.pay(f, Z.KAT); x.kt = 1; const n = give(f, '名刀'); say(f, id, '打造名刀「' + n + '」'); return n; };
  Z.nanban = function (f, id) { const x = S().X[id]; if (!Z.fn(x, 'nanban')) return '沒有南蠻寺'; if (x.nb) return '這一季已經買過了'; if (!TK.afford(f, Z.NB)) return '資源不足：' + TK.costTxt(Z.NB);
    const own = owned(); if (!IT().list.some(q => !q.src && q.r === '珍品' && !own.has(q.n))) return '沒有貨了'; TK.pay(f, Z.NB); x.nb = 1; const n = give(f, null, '珍品'); say(f, id, '南蠻寺購入「' + n + '」'); return n; };
  Z.fx = function (f, id) { const x = S().X[id]; if (!Z.fn(x, 'fx')) return '沒有兩替商'; const fs = S().F[f]; if ((fs.res.food || 0) < Z.FX[0]) return '糧不足'; fs.res.food -= Z.FX[0]; fs.res.gold += Z.FX[1]; return true; };

  /* ---------- 電腦：依個性挑一個組合町當目標，回傳下一棟要蓋的 [建築, 格子] ---------- */
  const AIZ = { war: ['buke', 'teppo', 'ashigaru', 'kaji'], plot: ['kakurezato', 'gakumon', 'rakuichi', 'nanban'], calm: ['rakuichi', 'kokuso', 'shukuba', 'monzen'], guard: ['kokuso', 'ashigaru', 'kawaramachi', 'monzen'] };
  /* 這個町還差的那一棟放哪裡：[建物, 格子]，放不了回 null（具申、電腦共用，說的跟蓋的才會一樣） */
  Z.place = function (id, z) { const x = S().X[id], [, miss] = best(x, z); if (!miss.length) return null; const k = miss[0][0]; if (TK.D.N.bld[k].port && !TK.D.S[id].port) return null;
    const T = [], add = q => { if (q && !T.includes(q)) T.push(q); }; for (const b of x.b || []) if (b && act(b) && z.need[b.k]) { const [i, j] = CG().unkey(b.t); for (const [p, q] of N4) if (CG().can(id, i + p, j + q, k) === true) add(CG().key(i + p, j + q)); } add(CG().best(id, k));
    for (const t of T) { const n = { k, lv: 1, t }; x.b.push(n); let ok = false; try { ok = Z.active(x, z.id); } finally { x.b.splice(x.b.indexOf(n), 1); } if (ok) return [k, t]; } return null; };   /* 先試放一次：蓋了真的會成立才算 */
  Z.aiNext = function (f, id, pers) { if (!ZD) return null; const x = S().X[id];
    for (const zid of AIZ[pers] || AIZ.calm) { const z = ZN[zid]; if (!z || Z.active(x, zid)) continue; const [, miss] = best(x, z); if (!miss.length) continue; const k = miss[0][0];
      if (TK.D.N.bld[k].port && !TK.D.S[id].port) continue;
      const M = {}; (x.b || []).forEach(b => { if (act(b) && z.need[b.k]) M[b.t] = 1; }); let tile = null;
      for (const t in M) { const [i, j] = CG().unkey(t); for (const [a, c] of N4) if (!tile && CG().can(id, i + a, j + c, k) === true) tile = CG().key(i + a, j + c); if (tile) break; }
      return [k, tile || CG().best(id, k)]; } return null; };
  /* ---------- 剛成立的町（給畫面跳一次橫幅）：回傳還沒看過的 [{ n, t }]，並記下來 ---------- */
  Z.fresh = function (x) { if (!ZD) return []; x.zs = x.zs || {}; const out = [];
    for (const o of Z.combos(x)) if (!x.zs[o.z.id]) { x.zs[o.z.id] = 1; const b = Object.entries(o.z.zb).map(([k, v]) => Z.kn(k, v)).join('、'); out.push({ n: o.z.n + '成立', t: b }); }
    for (const q of (CG().zonesOf ? CG().zonesOf(x) : [])) { const k = q.n + Math.round(q.k * 100); if (!x.zs[k]) { x.zs[k] = 1; out.push({ n: q.n + '成立', t: '加成 +' + Math.round(q.k * 100) + '%' }); } }
    return out; };
  const KN = { comK: '商業', agrK: '農業', gold: '金', food: '糧', wood: '木', stone: '石', iron: '鐵', goldF: '宿場港口金', autumn: '秋收', popG: '人口成長', popCap: '人口上限', sec: '治安／月', loy: '忠誠／季',
    rp: '研發', train: '訓練', rec: '兵力恢復', recC: '補兵費', cap: '補兵速度', def: '城防', heal: '傷兵恢復', store: '倉儲上限', costK: '工坊費', costW: '鐵砲盾隊補兵費', fixC: '修牆費', clearC: '開墾費', shurenC: '修煉費', plot: '計略', cavAtk: '騎兵攻擊', trade: '交易', zoneUp: '兩個町加成' };
  const NEG = { recC: 1, costK: 1, costW: 1, fixC: 1, clearC: 1, shurenC: 1 };
  Z.kn = (k, v) => (KN[k] || k) + (k === 'sec' || k === 'loy' ? ' +' + v : (NEG[k] ? ' −' : ' +') + Math.round(v * 100) + '%');
})();
