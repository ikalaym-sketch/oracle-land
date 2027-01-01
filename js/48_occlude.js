/* ==========================================================================
 * 神諭之地 — 48_occlude.js
 * 版本    : r3.888.0  (2027-01-02)　外傳、守護之龍、終章的物件不能再穿過去，終章 53 張圖重擺物件；終章妖怪縮到跟本傳同級；諸神、德古拉、英靈隊長與天京六位新居民，走動、聊天、名牌跟本傳同一套；士兵會上前打妖怪；西域商人；頭目變身不再被震開打斷
 * 舊版    : r3.884.0  (2027-01-01)　新居民、兩座橋分層、夥伴轉向一條規則、劇情排同一條隊、新台詞、舊圖移到備用分支
 * 舊版    : r3.881.0  (2027-01-01)　圖集改用顯示卡直接讀的壓縮圖（記憶體約一半以下、手機不必解圖），修正換地圖後顯示卡記憶體沒放掉；縮小備份真的縮小畫時才做；弓、鎚追蹤；人物光；任務三波、妖怪依章節；人物不走進牆後、NPC 站位
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 前景遮擋與可走範圍修正
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *            480　48_occlude
 *           1210　125_scenefix
 * ========================================================================== */

/* ■ 48_occlude
 * 說明    : 前景遮擋：背景圖上的柱子、樹幹等「站在地上的高物件」，角色走到它後方時，
 *           從背景圖裁出該物件（多邊形剪裁）疊在角色上，看起來是走到物件後面。
 *           ‧ 可走範圍只擋物件腳（a/walk.json），柱身／樹幹本體改為可走。
 *           ‧ 每個遮擋物 { b: 腳底 y（深度線）, p: [多邊形…] }；與角色一起依 y 排序繪製（03_actors.drawWorld）。
 *           ‧ 效能：只有「有角色在它後方且水平靠近」時才畫，否則跳過（畫了也與背景相同）。
 * 依賴    : 02_scene（SC.img、世界座標＝背景圖像素座標）、03_actors（drawWorld 排序清單）。
 */
G.MOD(480, '48_occlude', (function () {
  'use strict';
  const D = G.DATA['48_occlude'].D;
  /* ---------- 橋前面那排欄杆 ----------
     過橋的人走在欄杆後面：欄杆一直是實心的，蓋住腿（打鬥時也一樣，只到腰以下，不會看不到人）；欄杆外緣走不出去（125_scenefix 的 BLOCK）。
     每一段各有自己的底線 b（柱腳），站到柱子外側、比柱腳更前面的人不會被蓋到。 */
  const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const FRONT = {
    /* 神社東邊的木橋：前排、後排各一 */
    hub_shrine: [
      { b: 605, p: [R(1318, 561, 1336, 605), R(1582, 560, 1600, 605), R(1336, 574, 1582, 583), R(1336, 590, 1582, 599), R(1364, 582, 1373, 591), R(1400, 582, 1409, 591), R(1452, 582, 1461, 591), R(1504, 582, 1513, 591), R(1542, 582, 1551, 591)] },
      { b: 481, p: [R(1335, 445, 1350, 481), R(1553, 444, 1568, 481), R(1350, 457, 1553, 464), R(1350, 468, 1553, 475), R(1372, 463, 1380, 479), R(1404, 463, 1413, 479), R(1448, 463, 1457, 479), R(1493, 463, 1502, 479), R(1523, 463, 1532, 479)] }
    ]
  };
  /* 分層地圖（r3.863.0）：地面一張（a/m/<代號>_g）＋房子、樹、欄杆一張（_l），每件的每一段釘在自己的著地線上立著畫（56_camera P3.stand），房子不會歪、也不會跟地面滑開。
     yt 牆腳線、yb 前排線、k 遠近（越大越緩）、sq 地面壓縮；o 每列＝圖集x,y,寬,高, 地圖x,y, 著地線（照這一排的比例畫）, 1＝高的東西（主角、夥伴走到後面會半透明）, 前後線（人的腳在這條線以下就站在它前面；斜著蓋的房子每一段不一樣：[從第幾點開始, 線]）, 著地線折線 [[第幾點, y],…]（沒寫＝用前面的著地線；正面朝前的房子一律平的，只有斜著蓋的才折——正面的房子折了，欄杆、屋簷會跟著歪）, 往後躺的比例（0 直立／0.1 房子／0.5 圍牆院子、船；越大越貼地面，但離畫面中間遠時會越斜）。打包：tools/mk_maplay.py */
  const LAY = G.DATA['48_occlude'].LAY;
  LAY.E02_2 = LAY.Q_reef_naval_base; LAY.E02_2.id = 'Q_reef_naval_base';   /* 探索・水軍礁島用同一張 */
  /* 只有白天的圖拆好了：夜間、戰火、重建那幾張還是一整張，維持平面 */
  /* 兩岸城（夜間、戰火、戰場、重建）、後山（夜間）：LAY.hub_city、LAY.hub_mountain 自動換成現在那個樣子的資料。
   * 看的是「現在載進來的那張圖」（HUBV.cur、HILLN.cur），劇情旗標先變、圖還沒換時不會對不上。沒有資料的樣子＝一整張圖，維持平面 */
  const VAR = {}; for (const [id, cur] of [['hub_city', () => G.HUBV && G.HUBV.cur], ['hub_mountain', () => G.HILLN && G.HILLN.cur]]) { const day = LAY[id]; day.ok = () => !cur(); VAR[id] = () => [day].concat(Object.keys(LAY).filter(k => k.startsWith(id + '_')).map(k => LAY[k])); Object.defineProperty(LAY, id, { get: () => (cur() && LAY[id + '_' + cur()]) || day, enumerable: true }); }
  const dropL = (l, n) => { const im = l.im; if (!im) return; G.PACK.drop(im); im.src = ''; delete G.IMG[n + '_l']; l.im = null; l.px = null; };
  const swapL = id => { if (VAR[id]) for (const l of VAR[id]()) if (l !== LAY[id]) dropL(l, l.id || id); };   /* 換樣子：原本那張物件圖放掉 */
  const BOOTL = { hub_shrine: 1, W_R01_03: 1 }, layOn = id => { const l = LAY[id]; if (l && !l.im && BOOTL[id]) { l.im = G.IMG[id + '_l']; if (G.IMG[id]) G.IMG[id]._lay = 1; }   /* 神社、杉林溪橋開機就載好（00_core） */ return l && l.im && G.SC.img && G.SC.img._lay ? l : null; };
  /* 圖集的透明度縮成 1/4 存起來：人的身體有沒有被這一件擋到 */
  function maskOf(l) { if (l.px) return l.px; const c = document.createElement('canvas'), im = l.im; c.width = Math.ceil(im.width / 4); c.height = Math.ceil(im.height / 4); const g = c.getContext('2d'); g.drawImage(im, 0, 0, c.width, c.height); const d = g.getImageData(0, 0, c.width, c.height).data, a = new Uint8Array(c.width * c.height); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3]; return (l.px = { a, w: c.width }); }
  /* 遠近鏡頭下，人身上的一點（離地 up）對到這一件圖上的哪裡：畫的時候每一段縮放不同，反過來要試幾次才會準 */
  function onPic(o, q, p, up) { const P3 = G.SC.P3; let x = p.x, y = p.y - up; if (!(P3 && P3.w > 0.002)) return [x, y]; const a = P3.scr(x, y, p.y); for (let n = 0; n < 5; n++) { const g = P3.foot(o, x - o[4], y, q.ft, q.lie), v = P3.pin(x, y, g); x += (a.x - v[0]) / v[2]; y += (a.y - v[1]) / v[2]; } return [x, y]; }
  const lineAt = C => x => { let i = 0; while (i < C.length - 2 && x > C[i + 1][0]) i++; const a = C[i], b = C[i + 1]; return x <= a[0] ? a[1] : x >= b[0] ? b[1] : a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); };
  /* 每一件拆成一段一段，各有自己的前後線 */
  function prep(l) {
    if (!l.q) l.q = l.o.map(o => { const q = { al: 1, lie: o[10] || 0, bend: !!o[9], ft: o[9] ? lineAt(o[9]) : () => o[6] }, A = Array.isArray(o[8]) ? o[8] : [[0, o[8] || o[6]]]; q.at = x => { let v = A[0][1]; for (const a of A) if (x - o[4] >= a[0]) v = a[1]; return v; };
      q.s = A.map(([x0, y], i) => { const x1 = i < A.length - 1 ? A[i + 1][0] : o[2]; return { y, ry: o[6], get rz() { const d = o[6] - G.H.y; return l.nf && d > 0 ? G.H.y + Math.max(0, d - l.nf) : 0; },   /* l.nf：貼在人前面這麼近的欄杆跟人一樣清楚，不當成前景糊掉 */
        oc: { st: 1, fn: () => { const c = G.ctx, P3 = G.SC.P3; c.save(); c.globalAlpha *= q.al; if (P3 && P3.w > 0.002) { P3.stand(l.im, o, x0, x1, q.ft, q.lie, q.bend); } else c.drawImage(l.im, o[0] + x0, o[1], x1 - x0, o[3], o[4] + x0, o[5], x1 - x0, o[3]); c.restore(); } } }; }); return q; });
  }
  function layAdd(L, l) { if (!l.im) return; const m = maskOf(l), H0 = G.H, hit1 = (o, q, up, dx) => { const [x, y] = onPic(o, q, { x: H0.x + dx, y: H0.y }, up); return x >= o[4] && y >= o[5] && x < o[4] + o[2] && y < o[5] + o[3] && m.a[((o[1] + y - o[5]) >> 2) * m.w + ((o[0] + x - o[4]) >> 2)] > 100; }, hit = (o, q, up, k) => hit1(o, q, up, -k * 0.2) && hit1(o, q, up, k * 0.2);   /* 只碰到邊緣不算在後面 */
    prep(l);
    /* 主角真的走到高的東西後面、身體被擋住，那一件才變半透明（夥伴、居民被擋住不算，不然站在旁邊房子也會變透明） */
    l.o.forEach((o, i) => { const q = l.q[i]; let t = q.t; if (!t || !(G.t + i & 3)) { t = 1; if (o[7] && H0.y < q.at(H0.x) - 4) { const k = G.HERO_H * G.SC.depth(H0.y); if (hit(o, q, k * 0.45, k) || hit(o, q, k * 0.75, k)) t = 0.5; } q.t = t; }   /* 每 4 格看一次就夠 */ q.al += (t - q.al) * 0.14; if (t === 1 && q.al > 0.985) q.al = 1; for (const s of q.s) L.push(s); }); }
  const scr0 = (x, y) => { const p = G.SC.toScreen(x, y); return [p.x, p.y, G.SC.zAt(y)]; };
  const boxOf = o => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const poly of o.p) for (const [x, y] of poly) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } o.x0 = x0; o.y0 = y0; o.x1 = x1; o.y1 = y1; };
  for (const id in FRONT) for (const o of FRONT[id]) { boxOf(o); o.al = 1; }
  for (const id in D) for (const o of D[id]) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const poly of o.p) for (const [x, y] of poly) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    o.x0 = x0; o.y0 = y0; o.x1 = x1; o.y1 = y1; }
  /* ---------- 規則（重寫） ----------
     1. 只有人真的走到東西後面才遮：身體中間在這個東西的形狀裡、腳又比它的底線遠。站在旁邊、只碰到邊，不算後面。
     2. 遮的時候整個東西一起變半透明，看得到後面的人；主角、夥伴、路人、敵人都一樣。不會切成一條一條。
     3. 附近有敵人就完全不遮，打鬥時誰都不會被切掉。
     4. 只有高的東西（屋頂、樹、鳥居）才遮；石岸、水面不遮。橋前面的欄杆另外列在上面的 FRONT。
     自動依可走範圍切出來的遮擋（兩岸城）拿掉：切出來的都是「站在旁邊」的那一條。河岸町、雪見舊神社的遮擋是 48px 一條，同一間屋子先併成一組，並且要腳下也還在它的形狀裡才算後面。 */
  const GR = {}, TALL = 90;
  function groups(id) { const a = D[id]; if (!a) return null; const g0 = GR[id]; if (g0 && g0.a === a && g0.n === a.length) return g0.L; const strict = a.length > 20, P = a.map((_, i) => i), root = i => P[i] === i ? i : (P[i] = root(P[i]));
    if (strict) for (let i = 0; i < a.length; i++) for (let k = i + 1; k < a.length; k++) { const p = a[i], q = a[k]; if (Math.abs(p.x1 - q.x0) < 3 || Math.abs(q.x1 - p.x0) < 3) if (Math.abs(p.b - q.b) < 60 && Math.min(p.y1, q.y1) - Math.max(p.y0, q.y0) > 20) P[root(i)] = root(k); }
    const M = new Map(); a.forEach((o, i) => { const r = root(i); if (!M.has(r)) M.set(r, { m: [], strict, al: 0, x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9, b: -1e9 }); const g = M.get(r); g.m.push(o); g.x0 = Math.min(g.x0, o.x0); g.y0 = Math.min(g.y0, o.y0); g.x1 = Math.max(g.x1, o.x1); g.y1 = Math.max(g.y1, o.y1); g.b = Math.max(g.b, o.b); });
    const L = [...M.values()].filter(g => g.y1 - g.y0 >= TALL); GR[id] = { a, n: a.length, L }; return L; }
  const inP = (g, x, y) => x >= g.x0 && x <= g.x1 && y >= g.y0 && y <= g.y1 && g.m.some(o => x >= o.x0 && x <= o.x1 && y >= o.y0 && y <= o.y1 && o.p.some(q => G.inPoly(x, y, q)));
  function behind(g, p) { const x = p.x, y = p.y; if (!(y < g.b - 4) || x < g.x0 || x > g.x1 || y < g.y0 || y - 60 > g.y1) return false; const k = G.HERO_H * G.SC.depth(y); return (inP(g, x, y - k * 0.45) || inP(g, x, y - k * 0.75)) && (!g.strict || inP(g, x, y + 14)); }
  const foeNear = () => (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) || G.E.some(e => e.st !== 'dead' && e.hp > 0 && !e.ally && !e.train && !(e.delay > 0) && Math.abs(e.x - G.H.x) < 620 && Math.abs(e.y - G.H.y) < 420);
  const O = G.OCC = { D, groups, LAY, on: layOn, maskOf,
    /* 進圖前先載好物件圖（18_world）；小地圖也要把房子畫上去（108_route） */
    load(id) { const l = LAY[id], n = l && (l.id || id); swapL(id); return !l || l.im || (l.ok && !l.ok()) ? Promise.resolve() : G.ASSET.img(n + '_l', 'a/m/' + n + '_l.webp').then(im => { l.im = im; }); },
    /* 離開很久的圖：物件圖也放掉（18_world trim） */
    free(id) { if (G.SC.id === id) return; for (const l of VAR[id] ? VAR[id]() : [LAY[id]]) if (l && LAY[G.SC.id] !== l) dropL(l, l.id || id); },
    /* r3.866.0：縮圖用——地面＋物件合成一張（行旅繪圖、路線、驛站共用）；兩岸城、後山照現在的劇情取白天／夜間／戰火／重建。key(id)＝哪一個樣子（沒有分層＝空字串） */
    key(id) { const st = id === 'hub_city' ? G.HUBV && G.HUBV.state() : id === 'hub_mountain' ? G.HILLN && G.HILLN() && 'n' : ''; return LAY[id] ? (st && LAY[id + '_' + st] ? id + '_' + st : id) : ''; },
    flat(id) { const k = this.key(id), l = k === id && VAR[id] ? VAR[id]()[0] : LAY[k], n = l.id || id, get = s => { const i = new Image(), u = 'a/m/' + n + s + '.webp'; return (G.PACK ? G.PACK.src(u).catch(() => u) : Promise.resolve(u)).then(v => new Promise((ok, no) => { i.onload = () => ok(i); i.onerror = no; i.src = v; })); };
      return Promise.all([get('_g'), get('_l')]).then(([a, b]) => { const c = document.createElement('canvas'); c.width = a.width; c.height = a.height; const g = c.getContext('2d'), q = a.width / 1672; g.drawImage(a, 0, 0); g.scale(q, q); for (const o of l.o) g.drawImage(b, o[0], o[1], o[2], o[3], o[4], o[5], o[2], o[3]); return c; }); },
    paint(g, id) { const l = layOn(id); if (l) for (const o of l.o) g.drawImage(l.im, o[0], o[1], o[2], o[3], o[4], o[5], o[2], o[3]); },
    /* 人站在這裡，身體被前面的房子、牆、樹擋住多少（0～1）：要讓人看得到、點得到的位置先問這個 */
    hid(x, y) { const v9 = G.STAND && G.STAND.veil ? G.STAND.veil(x, y) : 0, l = layOn(G.SC.id); if (v9 > 0.3 || !l || !l.im) return v9; const m = maskOf(l), k = G.HERO_H * G.SC.depth(y); prep(l); let n = 0; for (const up of [0.15, 0.4, 0.65, 0.9]) for (const dx of [-0.14, 0.14]) { const X = x + dx * k, Y = y - up * k; if (l.o.some((o, i) => y < l.q[i].at(x) - 2 && X >= o[4] && Y >= o[5] && X < o[4] + o[2] && Y < o[5] + o[3] && m.a[((o[1] + Y - o[5]) >> 2) * m.w + ((o[0] + X - o[4]) >> 2)] > 100)) n++; } return n / 8; },
    /* 把需要的遮擋物放進 drawWorld 的排序清單（只有正在變透明的才畫；沒人在後面時跟背景一樣，不用畫） */
    FRONT,
    add(L) { const ly = layOn(G.SC.id); if (ly) return layAdd(L, ly); const a = groups(G.SC.id), img = G.SC.img, fr = FRONT[G.SC.id]; if (fr && img && img.width) for (const o of fr) L.push({ y: o.b, oc: o }); if (!a || !img || !img.width) return; const off = foeNear(), P = off ? null : [G.H].concat(G.NPC.filter(n => n.x > -900 && !n.deco && (n.name || n.u)), (G.PARTY && G.PARTY.list) || []);
      for (const g of a) { const t = !off && P.some(p => p && behind(g, p)) ? 0.5 : 0; g.al = Math.abs(t - g.al) < 0.02 ? t : g.al + (t - g.al) * 0.14; if (g.al > 0.02) for (const o of g.m) { o.al = g.al; L.push({ y: g.b, oc: o }); } } },
    /* 圖上的一點（燈、窗）現在在畫面哪裡：在哪一件立著的東西上就跟著那一件，不然跟著地面或背景。回傳 { f(x, y)→[畫面 X, 畫面 Y, 倍率], g 著地的 y, o 哪一件（沒有＝背景）, y 那一件的前後線 } */
    spot(cx, cy) { const id = G.SC.id, l = layOn(id), P3 = G.SC.P3; if (l && l.im && l.q) { const m = maskOf(l); let b = -1; l.o.forEach((o, i) => { if (cx < o[4] || cy < o[5] || cx >= o[4] + o[2] || cy >= o[5] + o[3] || (b >= 0 && l.o[b][6] > o[6])) return; if (m.a[((o[1] + cy - o[5]) >> 2) * m.w + ((o[0] + cx - o[4]) >> 2)] > 100) b = i; });
        if (b >= 0) { const o = l.o[b], q = l.q[b]; return { o, g: o[6], y: q.at(cx), f: (x, y) => P3 && P3.w > 0.002 ? P3.pin(x, y, P3.foot(o, x - o[4], y, q.ft, q.lie)) : scr0(x, y) }; } }
      return { g: Math.max(cy, (P3 && P3.w > 0.002 && P3.yt) || 0), f: scr0 }; },
    /* 沒拆開的圖：後面的房子跟遠山是同一張，會一起糊掉。把房子那一塊標成近一點（邊緣慢慢淡出），房子清楚、遠山照樣糊。[中心 x, 中心 y, 半寬, 半高] */
    NEAR: G.DATA['48_occlude']['OCC.NEAR'],
    near() { const L = this.NEAR[G.SC.id], P3 = G.SC.P3; if (!L || !(P3 && P3.w > 0.002)) return; if (!this.nm) { const m = this.nm = document.createElement('canvas'); m.width = m.height = 64; const q = m.getContext('2d'), r = q.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(0.62, '#fff'); r.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = r; q.fillRect(0, 0, 64, 64); } const c = G.ctx, t = c.getTransform(), k = G.cv.width / G.LW, g = this.nm; c.save(); c.setTransform(k, 0, 0, k, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      for (const [x, y, w, h] of L) { const a = P3.scr(x, y), z = P3.Z * P3.s(y), W = w * 1.3 * z, H = h * 1.3 * z; if (a.x + W < 0 || a.x - W > G.LW || a.y + H < 0 || a.y - H > G.LH) continue; G.GLR.depth(y, 0.62, () => c.drawImage(g, a.x - W, a.y - H, W * 2, H * 2)); } c.restore(); c.setTransform(t); },
    /* 立體模型感（219）：分層地圖的房子、樹，外形壓扁往前倒，當成照在地上的影子；方向跟人影一樣（219 skyV） */
    cast() { const l = layOn(G.SC.id), P3 = G.SC.P3, R = G.GLR; if (!l || !l.im || !R || !R.castOn() || !(P3 && P3.w > 0.002) || !R.quadOk(l.im)) return; const d = G.cv.width / G.LW, P = [0, 0, 0, 0, 0, 0, 0, 0], U = [0, 0, 0, 0, 0, 0, 0, 0], night = R.moonOn(), c0 = G.ctx.globalAlpha, sa = R.skyA(); if (sa < 0.03) return;
      R.shade(() => { G.ctx.globalAlpha = c0 * sa; for (const o of l.o) { if (o[3] < 60) continue; const V = R.skyV(o[4]), top = Math.max(1, o[6] - o[5]), cut = Math.min(1, 62 / (top * V[1])); if (night && R.hd.ls.some(L => L.s !== 'fx' && Math.abs(L.x - o[4] - o[2] / 2) < o[2] / 2 + L.R * 0.6 && L.g > o[6] - 40 && L.g < o[6] + 90)) continue;   /* 影子最多往前 62，不蓋掉整個廣場；門口有燈的，晚上燈把影子照掉 */ const lx = V[0] * cut, ly = V[1] * cut, s = P3.s(o[6]) * P3.Z, A = P3.scr(o[4], o[6]), up = o[6] - o[5], dn = up - o[3]; for (const [i, dx, h] of [[0, 0, up], [2, o[2], up], [4, 0, dn], [6, o[2], dn]]) { P[i] = d * (A.x + (dx + h * lx) * s); P[i + 1] = d * (A.y + h * ly * s); }
        if (Math.max(P[0], P[2], P[4], P[6]) < 0 || Math.min(P[0], P[2], P[4], P[6]) > G.cv.width || Math.min(P[1], P[5]) > G.cv.height || Math.max(P[1], P[5]) < 0) continue; U[0] = U[4] = o[0]; U[2] = U[6] = o[0] + o[2]; U[1] = U[3] = o[1]; U[5] = U[7] = o[1] + o[3]; R.quad(l.im, P, U); } G.ctx.globalAlpha = c0; }); },
    draw(o) { if (o.fn) return o.fn(); const c = G.ctx, img = G.SC.img;
      /* r3.361.0：多邊形遮擋物先裁成一張小圖快取（不再每格 clip）——WebGL 模式下 clip 會退回上層 2D，蓋過前面的角色 */
      if (!img || !img.complete || !img.naturalWidth) return; if (!o.pcv || o.pimg !== img) { const w = Math.max(1, Math.ceil(o.x1 - o.x0)), h = Math.max(1, Math.ceil(o.y1 - o.y0)), cv = o.pcv || document.createElement('canvas'); cv.__w = 1; cv.width = w; cv.height = h; const g = cv.getContext('2d'); g.beginPath();
        for (const poly of o.p) { poly.forEach(([x, y], i) => i ? g.lineTo(x - o.x0, y - o.y0) : g.moveTo(x - o.x0, y - o.y0)); g.closePath(); } g.clip(); g.drawImage(img, o.x0, o.y0, w, h, 0, 0, w, h); o.pcv = cv; o.pimg = img; }
      c.save(); c.globalAlpha *= o.al || 0; c.drawImage(o.pcv, o.x0, o.y0); c.restore(); }
  };
}));

/* ■ 125_scenefix
 * 說明    : 場景遮擋與可走範圍修正（沿用 48_occlude 的鳥居式透視）。
 *           ・環谷神社（hub_shrine）左下手水舍：屋頂、柱子、水盤改成遮擋物；底下可走（走到後面時半透明）。
 *           ・妖怪村（T_yokai）中間的松樹：樹冠、樹幹、樹根改成遮擋物（走到樹後時半透明）。
 *           ・可走範圍修正只在遊戲開始載入遮罩後做一次（填格子＋重算離邊距離），不影響每格效能。
 * 依賴    : 48_occlude（G.OCC.D）、25_walk（G.WALK.M／dist）、02_scene（G.inPoly）。
 */
G.MOD(1210, '125_scenefix', (function () {
  'use strict';
(function () {
  const OCC = G.DATA['125_scenefix'].OCC;
  /* 可走範圍：多邊形內的格子設為可走 */
  const FILL = { hub_shrine: [[[190, 575], [420, 575], [424, 638], [190, 638]]] };
  /* r3.100.0：兩岸城以十字道路為主：攤販、店面、建築本體改成不可走 */
  /* 橋的欄杆：前排外緣、後排整條都不能踩（自動描的可走範圍把欄杆也算成橋面，人會站在欄杆上、路邊的東西也會長在欄杆上） */
  const BLOCK = {
    W_R01_03: [[[598, 625], [1234, 625], [1234, 672], [598, 672]], [[636, 494], [1206, 494], [1206, 537], [636, 537]]],
    T_ashihomura: [[[1148, 566], [1458, 591], [1458, 620], [1148, 626]]],
    hub_shrine: [[[1318, 589], [1604, 589], [1604, 614], [1318, 614]], [[1396, 460], [1570, 460], [1570, 481], [1396, 481]]]
  };
  /* r3.100.0：妖怪村可走範圍重畫（沿泥土地；房屋、樹幹、河岸草叢不可走；房屋下方小路可走） */
  const POLY = G.DATA['125_scenefix'].POLY;
  /* 牆腳、屋腳：可走範圍以前畫進去了，人（主角、路人、任務的人）會走進牆裡、站到牆後面。照分層地圖每一件的著地線算出來 */
  const WALL = G.DATA['125_scenefix'].WALL;

  if (G.OCC && G.OCC.D) for (const id in OCC) for (const o of OCC[id]) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const poly of o.p) for (const [x, y] of poly) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    o.x0 = x0; o.y0 = y0; o.x1 = x1; o.y1 = y1; (G.OCC.D[id] = G.OCC.D[id] || []).push(o); }

  function apply() { const M = G.WALK && G.WALK.M; if (!M) return;
    for (const id in FILL) { const k = M[id]; if (!k || k._fix125) continue; k._fix125 = 1;
      for (const P of FILL[id]) for (let j = 0; j < k.h; j++) for (let i = 0; i < k.w; i++) if (G.inPoly((i + 0.5) * k.s, (j + 0.5) * k.s, P)) k.m[j * k.w + i] = 1;
      if (G.WALK.dist) k.d = G.WALK.dist(k.m, k.w, k.h); }
    for (const id in BLOCK) { const k = M[id]; if (!k || k._blk125) continue; k._blk125 = 1;
      for (const P of BLOCK[id]) for (let j = 0; j < k.h; j++) for (let i = 0; i < k.w; i++) if (G.inPoly((i + 0.5) * k.s, (j + 0.5) * k.s, P)) k.m[j * k.w + i] = 0;
      if (G.WALK.dist) k.d = G.WALK.dist(k.m, k.w, k.h); }
    for (const id in WALL) { const k = M[id]; if (!k || k._wall125) continue; k._wall125 = 1;
      for (const [x0, y0, x1, y1] of WALL[id]) for (let y = y0 + k.s / 2; y < y1; y += k.s) for (let x = x0 + k.s / 2; x < x1; x += k.s) { const i = ((y / k.s) | 0) * k.w + ((x / k.s) | 0); if (i < k.m.length) k.m[i] = 0; }
      if (G.WALK.dist) k.d = G.WALK.dist(k.m, k.w, k.h); }
    for (const id in POLY) { const d = G.D.scenes[id]; if (d && !d._poly125) { d._poly125 = 1; d.outer = POLY[id].outer; d.obstacles = POLY[id].obstacles; } } }
  const boot0 = G.ASSET.boot.bind(G.ASSET); G.ASSET.boot = () => boot0().then(r => { try { apply(); } catch (x) { console.warn('scenefix', x); } return r; });
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { try { apply(); } catch (x) {} return en0(id); };   // 後註冊的場景（妖怪村）進場時補套
})();
/* r3.292.1：怪物出生點保護。
 *  ・很多出怪點是「主角位置＋偏移」（隨機事件、伏擊、援軍），沒有檢查可走範圍；地圖下緣有凹角的（古都的屋頂、竹籬）就會生在外面、走不進來。
 *  ・出生時不在可走範圍 → 拉到最近的可走點；活著的怪在範圍外連續 1.5 秒（例如被吸過去）→ 也拉回來。 */
(function () {
  const ok = (x, y) => { const SC = G.SC; return !SC.def || SC.walkable(x, y); };
  const near = (x, y) => { const SC = G.SC; return (SC.snap && (SC.snap(x, y, 'walk', 260) || SC.snap(x, y, 'walk', 600))) || null; };
  (function hk() { if (!G.spawnOni || !G.oniStep) return G.WAIT(hk, 50);
    const sp0 = G.spawnOni; G.spawnOni = function (x, y) { if (typeof x === 'number' && !ok(x, y)) { const q = near(x, y); if (q) { arguments[0] = q[0]; arguments[1] = q[1]; } } return sp0.apply(this, arguments); };
    const os0 = G.oniStep; G.oniStep = function (e) { const r = os0.apply(this, arguments);
      if (e && e.st !== 'dead' && e.hp > 0 && e.alpha !== 0 && !e.fly) { if (ok(e.x, e.y)) e._out = 0; else if ((e._out = (e._out || 0) + 1) > 90) { const q = near(e.x, e.y); if (q) { e.x = q[0]; e.y = q[1]; } e._out = 0; } }
      return r; }; })();
})();
}));
