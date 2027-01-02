/* ==========================================================================
 * 神諭之地 — 157_hubwar.js
 * 版本    : r3.894.0  (2027-01-03)　新手教學重做（五個人、選單教學、白丸陪練、鐵心強化）；任務追蹤全部任務共用一套指路；劇情走位被擋住時直接走過去；河童改用水妖叫聲
 * 舊版    : r3.889.0  (2027-01-02)　對話、閒聊、站在地圖上的人、物件圖全部用編號對應（半身像不再用名字找）；補人物與物件編號，發佈前檢查漏編號；妖怪與夥伴音效加大、音效大小改在最後輸出調；馬牛不能穿過；宙斯影子；妖怪村樹根；石像之庭三人與碎石；同行的人在場時任務說不到話修好
 * 舊版    : r3.888.0  (2027-01-02)　外傳、守護之龍、終章的物件不能再穿過去，終章 53 張圖重擺物件；終章妖怪縮到跟本傳同級；諸神、德古拉、英靈隊長與天京六位新居民，走動、聊天、名牌跟本傳同一套；士兵會上前打妖怪；西域商人；頭目變身不再被震開打斷
 * 舊版    : r3.887.0  (2027-01-01)　劇情人物都是居民：會走動、互相聊天、跟蒼真一來一往；同一個人不再出現兩個；人會找路，不走到水面、不穿過房子；河岸町可走範圍重做
 * 舊版    : r3.886.0  (2027-01-01)　四種結局與終章結局改成到各地實際演出、夥伴信物八件與晚上的小劇情、介面省電、第一章光柱拿掉、白丸休息一定在神社
 * 舊版    : r3.885.0  (2027-01-01)　所有人都會走動、開場不再衝到面前、名牌跟人不重疊、頭目兩段狂暴與免疫冰凍、招式警戒重做、全部招式音效與擊退、留守夥伴、神社守城戰、五個小任務
 * 說明    : 兩岸城攻防與復興
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *           1480　157_hubwar
 *           1490　160_hwside
 *           1830　198_hubrestore
 *           1840　199_hwrside
 *           1850　200_hwrhide
 *           2480　266_hwrcast
 * ========================================================================== */

/* ■ 157_hubwar
 * 說明    : 兩岸城攻防篇 第一批（劇本 2026-11-27_1840_HUB_WAR_SCRIPT_v1）：
 *           ・W1 兩岸城淪陷（過場：河水倒灌、亡者上岸、孫六死守、居民西撤、橋斷、城被罩住）
 *           ・W2 神社的燈火（守住避難所 3 波＋精英，避難所有耐久）
 *           ・W3 水車村的求救（救 4 處、每處一波；小妖抉擇；鬼女精英）
 *           ・W4 妖氣壁（城被封：只能到城南牆前）　・W5 晴明的破邪符（出雲）
 *           ・W6 反擊開始（破壁→戰場版西口 3 波＋般若→建立本陣）
 *           ・兩岸城外觀／可走範圍依進度：淪陷前＝原本、封鎖＝戰火（只剩城南牆前）、反擊後＝戰場（只剩西口一帶）、奪回後＝重建
 *           ・避難搬遷：封鎖期間城裡沒有居民；店家、景綱、孫六、冬馬、文也搬到神社；水車村多了甚藏
 *           ・第 11 章開場、黑暗的城、迷途的亡魂改寫成災後；城東守門併入之後的城內爭奪（不再單獨出現）
 *           ・舊存檔：已進第 11 章＝W1～W6 視為完成；已進第 12 章＝全部完成（城＝重建版）
 * 依賴    : 53_quest（Q.add／isDone／active／next）、52_hub（HUB.OP／travel／marks）、147_hubview（HUBV.state）、25_walk（WALK.M）、
 *           20_npc（AMB／NPCD.CAST）、59_stage（講話者登場）、22_event（wp 道具繪製）、03_actors（spawnOni）。
 */
G.MOD(1480, '157_hubwar', (function () {
  'use strict';
(function () {
  const Q = G.QST, HUB = G.HUB, SC = G.SC, H = G.H; if (!Q || !HUB || !Q.add) return;
  const F = G.FN.flags, say = G.FN.say, act = G.FN.act, nar = G.FN.nar;
  const DN = G.FN.isDone, AC = id => Q.active(id);
  const inP = id => !!(G.PARTY && G.PARTY.list && G.PARTY.list.some(m => m.id === id));
  const P = (id, who, text) => inP(id) ? [say(who, text)] : [];
  const TK = 16.7, ID = 'hub_city';
  const HW = G.HW = { actors: [], props: [], fire: 0, ink: 0, dome: 0, fight: null, sc: null };

  /* ======================= 一、進度與城的狀態 ======================= */
  HW.phase = () => { if (DN('hw8')) return 'retaken'; if (AC('hw7') || DN('hw7') || AC('hw8')) return 'battle'; if (DN('hw6')) return 'base';
    if (F().hw_break) return 'w6'; if (DN('hw1')) return 'sealed'; return ''; };
  const V = G.HUBV;
  if (V) { const st0 = V.state.bind(V); V.state = function () { if (V.force != null) return V.force; const p = HW.phase();
    if (p === 'retaken') return 'rebuild'; if (p === 'battle' || p === 'base' || p === 'w6') return 'war'; if (p === 'sealed') return 'ruin';
    const s = st0(); return s === 'ruin' ? '' : s; }; }   /* 原本「第 11 章＝戰火」改由攻防進度決定 */
  /* 可走範圍限制：封鎖＝只剩城南牆前；反擊～本陣＝只剩西口一帶 */
  const ZONE = { sealed: { r: [745, 812, 880, 941], at: [812, 890] }, w6: { r: [0, 0, 640, 941], at: [180, 612] }, base: { r: [0, 0, 640, 941], at: [180, 612] } };
  function zone() { if (SC.id !== ID) return null; const z = ZONE[HW.phase()]; return z && !(V && V.force != null) ? z : null; }
  const wk0 = SC.walkable.bind(SC), rm0 = SC.room.bind(SC);
  SC.walkable = function (x, y) { const z = zone(); if (z && (x < z.r[0] || x > z.r[2] || y < z.r[1] || y > z.r[3])) return false; return wk0(x, y); };
  SC.room = function (x, y) { const z = zone(); if (z && (x < z.r[0] || x > z.r[2] || y < z.r[1] || y > z.r[3])) return 0; return rm0(x, y); };
  function limit() { const z = zone(); if (!z) return; if (!SC.walkable(H.x, H.y)) { H.x = z.at[0]; H.y = z.at[1]; } }
  HW.limit = limit;

  /* ======================= 二、避難搬遷（居民名單） ======================= */
  const AMB = G.AMB, CASTX = G.DATA['157_hubwar'].CASTX;
  if (AMB && G.NPCD) { const ae0 = AMB.enter; AMB.enter = function (id) { const C = G.NPCD.CAST, p = HW.phase(), keep = C[id]; let tmp = null;
      if (id === ID && (p === 'sealed' || p === 'w6')) tmp = { h: [], s: [], a: [] };
      else if (id === ID && (p === 'base' || p === 'battle')) tmp = CASTX.base;
      else if (id === 'hub_shrine' && keep && (p === 'sealed' || p === 'w6' || p === 'base' || p === 'battle')) { const x = p === 'sealed' || p === 'w6' ? CASTX.shrine : CASTX.shrineShops;
        tmp = { h: (keep.h || []).concat(x.h), s: (keep.s || []).concat(x.s), a: keep.a || [] }; }
      else if (id === 'W_R01_01' && keep && AC('hw3')) tmp = { h: [], s: [], a: [] };
      else if (id === 'W_R01_01' && keep && (p === 'sealed' || p === 'w6' || p === 'base' || p === 'battle')) tmp = { h: (keep.h || []).concat(['n_jinzo']), s: keep.s || [], a: keep.a || [] };
      if (tmp) C[id] = tmp; try { return ae0.apply(this, arguments); } finally { if (tmp) C[id] = keep; } }; }

  /* ======================= 三、素材與道具 ======================= */
  const IMG = k => G.IMG['hw_' + k], load = k => G.ASSET.img('hw_' + k, 'a/war/' + k + '.webp').catch(() => null);
  HW.prop = (k, x, y, w, o) => { const n = Object.assign({ hwimg: k, x, y, w, name: '' }, o || {}); load(k); G.NPC.push(n); HW.props.push(n); return n; };
  HW.wp = (s, x, y, k, face) => { const n = { wp: 1, s, x, y, k: k || 0.9, face: face || 1, hw: 1 }; G.NPC.push(n); HW.props.push(n); return n; };
  function clearProps() { G.NPC = G.NPC.filter(n => !HW.props.includes(n)); HW.props = []; }
  const dn0 = G.drawNpc; G.drawNpc = function (n) { if (!n.hwimg) return dn0.apply(this, arguments); const im = IMG(n.hwimg); if (!im) return; const s = SC.depth(n.y), w = n.w * s, h = w * im.height / im.width;
    G.ctx.drawImage(im, n.x - w / 2, n.y - h * (n.base || 0.92), w, h); };
  /* 畫面覆蓋：河水變黑、屋頂火焰、城外的紫黑罩、妖氣牆（世界座標轉畫面） */
  const ROOF = [[420, 470], [600, 380], [980, 330], [1440, 380], [330, 700], [1010, 760], [1560, 720], [250, 330]];
  const CANAL = [[1105, 300, 1270, 560], [1110, 680, 1350, 941], [1200, 120, 1330, 300]];
  const WALLS = { sealed: [[742, 812, 884, 'h']], w6: [[652, 540, 680, 'v']], base: [[652, 540, 680, 'v']] };
  ['wall_miasma', 'fx_roof_fire_4f', 'fort_ours', 'camp_shelter', 'camp_bundles', 'camp_pot', 'camp_wounded'].forEach(k => G.ASSET && G.ASSET.img && setTimeout(() => load(k), 4000));
  const dw0 = G.drawWorld; G.drawWorld = function () { dw0.apply(this, arguments); try { overlay(); } catch (e) { console.warn('hw', e); } };
  /* 妖氣牆：橫的一片、直的切成一段一段照遠近縮（鏡頭有遠近時，遠的那頭會窄、會往中間靠） */
  const wallH = HW.wallH = (c, wm, x0, x1, y, h) => { const p = SC.toScreen(x0, y), q = SC.toScreen(x1, y), hh = h * SC.zAt(y); c.drawImage(wm, p.x, p.y - hh, q.x - p.x, hh); };
  const wallV = HW.wallV = (c, wm, x, y0, y1, w, h) => { const P3 = SC.P3 && SC.P3.w > 0.002, N = P3 ? Math.max(2, Math.ceil((y1 - y0) / 24)) : 1, H9 = h + y1 - y0, iw = wm.naturalWidth || wm.width, ih = wm.naturalHeight || wm.height, a = SC.toScreen(x, y0), z0 = SC.zAt(y0);
    c.drawImage(wm, 0, 0, iw, h / H9 * ih, a.x - w * z0 / 2, a.y - h * z0, w * z0, h * z0 + 0.5);
    for (let i = 0; i < N; i++) { const ya = y0 + (y1 - y0) * i / N, yb = y0 + (y1 - y0) * (i + 1) / N, z = SC.zAt((ya + yb) / 2), p = SC.toScreen(x, ya), q = SC.toScreen(x, yb), dy = q.y - p.y; if (dy <= 0) continue; c.save(); c.transform(1, 0, (q.x - p.x) / dy, 1, p.x, p.y); c.drawImage(wm, 0, (h + ya - y0) / H9 * ih, iw, (yb - ya) / H9 * ih, -w * z / 2, 0, w * z, dy + 0.5); c.restore(); } };
  function overlay() { const c = G.ctx;
    if (SC.id === ID && HW.ink > 0) { c.save(); c.globalAlpha = HW.ink; c.fillStyle = '#120a1c'; for (const [x0, y0, x1, y1] of CANAL) { const N = 8, at = (x, i) => SC.toScreen(x, y0 + (y1 - y0) * i / N); c.beginPath(); for (let i = 0; i <= N; i++) { const p = at(x0, i); if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); } for (let i = N; i >= 0; i--) { const p = at(x1, i); c.lineTo(p.x, p.y); } c.closePath(); c.fill(); } c.restore(); }
    const fi = IMG('fx_roof_fire_4f'); if (SC.id === ID && G.HUBV && G.HUBV.cur === 'war' && fi) { const fw = fi.width / 4; for (const [x, y, k] of [[378, 96, 86], [1190, 122, 92]]) { const p = SC.toScreen(x, y), s = k * SC.zAt(y), fr = Math.floor(G.t / 7 + x) % 4; c.drawImage(fi, fr * fw, 0, fw, fi.height, p.x - s / 2, p.y - s * 0.85, s, s); } }   /* 戰場那張：王城裡兩處還在燒（圖上的火拿掉了，改用會動的） */
    if (SC.id === ID && HW.fire > 0 && fi) { const fr = Math.floor(G.t / 7) % 4, fw = fi.width / 4;
      c.save(); c.globalAlpha = Math.min(1, HW.fire); for (const [x, y] of ROOF) { const p = SC.toScreen(x, y), s = 120 * SC.zAt(y); c.drawImage(fi, fr * fw, 0, fw, fi.height, p.x - s / 2, p.y - s * 0.85, s, s); } c.restore(); }
    const wm = IMG('wall_miasma'), wl = SC.id === ID && WALLS[HW.phase()]; if (wm && wl && !HW.sc) for (const [a, b, d, o] of wl) { c.save(); c.globalAlpha = 0.85 + 0.1 * Math.sin(G.t * 0.05);
      if (o === 'h') wallH(c, wm, a, d, b, 170); else wallV(c, wm, a, b, d, 90, 120);
      c.restore(); }
    if (HW.dome > 0) { const g = c.createRadialGradient(G.LW / 2, G.LH * 0.7, G.LH * 0.2, G.LW / 2, G.LH * 0.5, G.LW * 0.7); g.addColorStop(0, 'rgba(60,20,80,0)'); g.addColorStop(1, `rgba(40,10,60,${0.55 * HW.dome})`); c.fillStyle = g; c.fillRect(0, 0, G.LW, G.LH); } }

  /* ======================= 四、過場導演（可移動的演員、無法操作） ======================= */
  /* beat：{ say:[...] }＝對話（世界暫停）；{ wait:n, fn, tick(t) }＝動作（演員移動、倒下、敵人行走）。 */
  /* 時間到了，可是還有人在往定點走、而且真的有前進：再等一下（最多再五次），不直接把他搬過去 */
  const going = () => { let g = 0; for (const n of (AMB && AMB.list) || []) if (n.march && n.x > -900) { if (!(Math.hypot(n.x - n._ltx, n.y - n._lty) < 12)) g = 1; n._ltx = n.x; n._lty = n.y; } return g; };
  HW.run = (list, done) => { if (AMB && AMB.endConv) AMB.endConv(); if (G.STANDALL) G.STANDALL(); HW.sc = { q: list.slice(), done, b: null, t: 0 }; nextBeat(); };
  function nextBeat() { const S = HW.sc; if (!S) return; const b = S.q.shift(); if (!b) { HW.sc = null; S.done && S.done(); return; } S.b = b; S.t = 0;
    try { b.fn && b.fn(); } catch (e) { console.warn('hw beat', e); }
    if (b.say) { S.b = null; G.DLG.start(typeof b.say === 'function' ? b.say() : b.say, nextBeat); return; }
    if (b.until && !b.wait) b.wait = 600;   /* r3.767.0：until＝等條件成立（人到齊、圖載好）才往下；wait＝最多等幾格，逾時先叫 late（把人直接放到定點）再往下 */
    if (!b.wait) nextBeat(); }
  HW.foe = (type, x, y, o) => { const e = G.spawnOni(x, y, 0, Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1) - 2), type); if (!e) return null; e.delay = 0; e.stun = 1e9; e.hwa = 1; e.st = 'walk'; e.face = (o && o.face) || -1;
    if (o) Object.assign(e, o); HW.actors.push(e); return e; };
  HW.arrived = (...L) => L.every(n => { const o = typeof n === 'function' ? n() : n; return !!(o && !o.march && (o.u || o.npc || o.anim)); });   /* r3.767.0：人都生出來、圖載好、走到定點（npcGo 到了會把 march 歸 0） */
  HW.go = (e, x, y, sp) => { if (e) { e._tx = x; e._ty = y; e._sp = sp || 1.6; } };
  HW.kill = e => { if (e && e.st !== 'dead') { e.st = 'dead'; e.t = 0; e.hold = undefined; e.hp = 0; } };
  HW.hit = e => { if (e && e.st !== 'dead') { e.st = 'atk'; e.t = 0; e.atkMs = 900; e.atkHit = true; } };
  function actorTick() { for (const e of HW.actors) { if (!e) continue;
      if (e.st === 'dead') { e.t++; if (e.t > 34) e.alpha = Math.max(0, 1 - (e.t - 34) / 30); continue; }
      if (e.st === 'atk') { e.t++; if (e.t * TK > e.atkMs) { e.st = 'walk'; e.t = 0; } }
      if (e._tx !== undefined) { const dx = e._tx - e.x, dy = e._ty - e.y, d = Math.hypot(dx, dy); if (d < 3) { e._tx = undefined; } else { const s = Math.min(d, e._sp); if (!G.goStep(e, e._tx, e._ty, s)) { e.x += dx / d * s; e.y += dy / d * s; } if (Math.abs(dx) > 1) e.face = Math.sign(dx); } } }
    HW.actors = HW.actors.filter(e => e.alpha > 0); }
  HW.clear = () => { G.E = G.E.filter(e => !e.hwa); HW.actors = []; };
  /* 主迴圈：過場的動作 beat 期間接管（鎖輸入、演員照常動） */
  (function hkStep() { if (!G.step || !G.mode) return G.WAIT(hkStep, 30); const step0 = G.step; G.step = function () { const S = HW.sc;
    if (S && S.b && S.b.wait && G.mode === 'play' && !G.DLG.active() && !G.MENU.open && !G.SC.trans) { G.UI.step(); G.playT++; S.t++; if (!G.H.act && G.H.st === 'idle') G.H.ms += 16.7;
      const IN = G.IN; IN.stick = null; IN.mx = IN.my = 0; for (const k of ['atk', 'c1', 'c2', 'c3', 'skA', 'skB', 'm1', 'm2', 'ult']) IN[k] = false;
      actorTick(); if (AMB) AMB.bubs = []; try { S.b.tick && S.b.tick(S.t); } catch (e) { console.warn('hw tick', e); }
      G.NPCLIFE.step(); G.SC.step(); G.fxStep(); const ok = !!(S.b.until && (() => { try { return S.b.until(); } catch (e) { return false; } })());
      if (ok || S.t >= S.b.wait) { if (S.b.until && !ok && S.b.late) { if (going() && (S.b._mr = (S.b._mr || 0) + 1) < 6) { S.t = Math.max(0, S.b.wait - 150); return; } try { S.b.late(); } catch (e) { console.warn('hw late', e); } } nextBeat(); } return; }
    return step0.apply(this, arguments); }; })();   /* 09_main 在本檔之後才定義 G.step */
  /* 居民演員：走到某處 */
  HW.npcGo = (n, x, y, sp, gone) => { if (!n) return; if (AMB && AMB.endConv) AMB.endConv(n); n.st = 'walk'; n.tx = x; n.ty = y; n.march = 1; n.hold = false; n.spd = sp || 2.2; n.onArrive = gone ? (m => AMB && (AMB.gone || AMB.remove)(m)) : (m => { m.hold = true; m.march = 0; }); };
  /* 同一個人剛剛還看得到（同行的、住在這裡的、上一段戲的）：從他站的地方接著走到戲裡的位置，不在別處憑空出現；同行的那一位同時收掉 */
  HW.add = (u, x, y, name, o) => { if (!AMB) return Promise.resolve(null); const M = G.MALLY, far = p => p && Math.hypot(p.x - x, p.y - y) > 40, s9 = name && !(o && o.act9) && G.SEEN ? G.SEEN(name) : null, go = far(s9) ? s9 : null;
    return AMB.add(u, go ? go.x : x, go ? go.y : y, Object.assign({ name, hold: true }, o || {})).then(n => { if (!n) return n; const a = name && M && M.take ? M.take(name) : null; if (n._dw && !go && far(n) && n.x > -900) { n.x = x; n.y = y; } const g9 = go || (a && !(o && o.act9) && far(a) ? a : null); if (g9 && !go) { n.x = g9.x; n.y = g9.y; } if (a && g9) n.face = a.face; if (g9 || a) { n.alpha = 1; n._tk9 = 1; }   /* 圖載好的時候再看一次：這段時間裡同行的那位可能剛出來 */
      if (g9 && far(n) && !n.march) { if (G.EDGEIN) G.EDGEIN(n, x, y); HW.npcGo(n, x, y, 2.6); } return n; }); };   /* 本來就住在這張圖的劇情人物：戲要他站哪裡，就讓他本人站過去 */

  /* ======================= 五、戰鬥導演（波次、守護目標、精英） ======================= */
  /* o：{ title, waves:[{ t:[types], n, elite, eliteT, eliteK }], from:[[x,y]...], guard:{x,y,r,name}, onWin, onFail } */
  HW.startFight = o => { if (o.map === 'hub_shrine' && G.HEART && G.HEART.shrineFight) o = G.HEART.shrineFight(o);   /* r3.885.0：留守神社的夥伴一起打、敵人變多（163_stay） */ HW.fight = Object.assign({ w: -1, gap: 60, dur: 100, alive: 0 }, o); const d = SC.def; if (!d._hwS) d._hwS = { safe: d.safe, town: d.town }; d.safe = false; d.town = false; G.UI.banner(o.title, o.sub || ''); };
  HW.startFight2 = o => { HW.fight = Object.assign({ w: -1, gap: 60, dur: 100, alive: 0 }, o); G.UI.banner(o.title, o.sub || ''); };
  function fightEnd() { const d = SC.def; if (d && d._hwS) { d.safe = d._hwS.safe; d.town = d._hwS.town; delete d._hwS; } }
  function spawnWave(f) { const W = f.waves[f.w], lv = Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1) - 1) + (W.lv || 0), list = [].concat(W.t), ty = [...list, W.eliteT, ...(W.els || []).map(x => x[1])].filter(Boolean);
    /* r3.801.0：W.zones＝出現區（矩形 [x0,y0,x1,y1] 輪流抽點）、W.batch＝分幾批湧上來（每批隔 W.gap 格，場上超過 f.cap 隻就等）、f.onSpawn(x,y,e)＝出場演出、f.onWave(第幾波)；沒給就照舊 */
    const pt = i => { if (W.zones && W.zones.length) { const z = W.zones[i % W.zones.length]; for (let k = 0; k < 12; k++) { const x = z[0] + Math.random() * (z[2] - z[0]), y = z[1] + Math.random() * (z[3] - z[1]); if (!SC.walkable || SC.walkable(x, y)) return [x, y]; } return [(z[0] + z[2]) / 2, (z[1] + z[3]) / 2]; } const p = f.from[i % f.from.length]; return [p[0] + (Math.random() - 0.5) * 80, p[1] + (Math.random() - 0.5) * 40]; };
    /* W.hpK、W.atkK＝這一波的血、攻倍率；W.els＝[[名字, 種類, 血倍率]…] 這一波帶幾隻有名字的強敵 */
    const one = f.mk = (i, dl) => { const p = pt(i), e = G.spawnOni(p[0], p[1], dl, lv, list[i % list.length]); if (e) { e.hwq = 1; if (W.hpK) e.hp = e.hpMax = Math.round(e.hpMax * W.hpK); if (W.atkK) e.atk = Math.round(e.atk * W.atkK); if (f.onSpawn) try { f.onSpawn(p[0], p[1], e); } catch (x) {} } };
    if (f.onWave) try { f.onWave(f.w + 1, f); } catch (x) {}
    Q.load(ty).then(() => { if (HW.fight !== f) return; const nb = Math.max(1, W.batch || 1), per = Math.ceil(W.n / nb); f.pend = [];
      for (let b = 0; b < nb; b++) { const ids = []; for (let i = b * per; i < Math.min(W.n, (b + 1) * per); i++) ids.push(i); if (!b) ids.forEach((i, j) => one(i, 10 + j * 8)); else f.pend.push({ at: G.t + b * (W.gap || 240), ids }); }
      if (W.elite) { const p = f.from[0], e = G.spawnOni(p[0], p[1], 30, lv + 2, W.eliteT); if (e) { e.hwq = 1; e.hp = e.hpMax = Math.round(e.hpMax * (W.eliteK || 4)); e.atk = Math.round(e.atk * 1.35); e.ratio *= 1.12; e.elite = W.elite; G.UI.banner(W.elite, W.eliteSub || '強敵出現'); if (W.onElite) W.onElite(e); } }
      (W.els || []).forEach(([nm, ty9, k], i) => { const p = pt(i), e = G.spawnOni(p[0], p[1], 40 + i * 30, lv + 2, ty9); if (e) { e.hwq = 1; e._nel = 1; e.hp = e.hpMax = Math.round(e.hpMax * k); e.atk = Math.round(e.atk * 1.4); e.ratio *= 1.12; e.elite = nm; } }); if (W.els) G.UI.banner(W.els[0][0], W.elSub || '強敵出現');
      f.spawned = f.pend.length ? 0 : 1; }); f.spawned = 0; G.UI.toast((f.label || '第') + ' ' + (f.w + 1) + '／' + f.waves.length + ' 波'); }
  function fightStep() { const f = HW.fight; if (!f) return; if (SC.id !== f.map) { HW.fight = null; return; }
    const live = G.E.filter(e => e.hwq && e.st !== 'dead' && e.hp > 0); f.alive = live.length;
    if (f.pend && f.pend.length) { const P = f.pend[0]; if (G.t >= P.at && live.length < (f.cap || 99)) { f.pend.shift(); P.ids.forEach((i, j) => f.mk(i, 10 + j * 8)); if (!f.pend.length) f.spawned = 1; } }   /* r3.801.0：後面幾批 */
    if (f.guard) { const g = f.guard; if (g.r > 0) for (const e of live) if (Math.hypot(e.x - g.x, (e.y - g.y) * 1.5) < g.r) f.dur -= f.dr || 0.045; if (f.dur <= 0) { const cb = f.onFail; HW.fight = null; for (const e of live) { e.st = 'dead'; e.t = 0; e.hp = 0; } cb && cb(); return; } }
    if (f.w < 0 || (f.spawned && !live.length)) { if (--f.gap > 0) return; f.gap = 90; f.w++; if (f.w >= f.waves.length) { HW.fight = null; const cb = f.onWin; G.STORY.later(30, () => cb && cb()); return; } spawnWave(f); } }
  const ss0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { ss0(); try { fightStep(); } catch (e) { console.warn('hw fight', e); }
    if (G.t % 30 === 0) marksTick(); };
  const ob0 = G.STORY.objective.bind(G.STORY); G.STORY.objective = function () { const f = HW.fight; if (!G._mainOnly && f && SC.id === f.map) return f.title + '　第 ' + Math.max(1, Math.min(f.waves.length, f.w + 1)) + '／' + f.waves.length + ' 波'; return ob0(); };
  const ud0 = G.UI.draw; G.UI.draw = function () { ud0.apply(this, arguments); const f = HW.fight; if (!f || !f.guard || SC.id !== f.map) return; G.SUMI.task({ n: f.guard.name, r: '耐久 ' + Math.ceil(Math.max(0, f.dur)) + '%', rc: f.dur > 35 ? null : '#FF8A6A', v: f.dur / 100, col: f.dur > 35 ? '#7FD36B' : null }); };

  /* ======================= 六、W1　兩岸城淪陷 ======================= */
  const RUIN = { img: null };
  /* 過場前清場：任務標記、委託人、泡泡、夥伴閒聊都先收起來（只留劇情要用的人） */
  function quiet() { for (const m of Q.marks || []) Q.drop(m); if (Q.marks) Q.marks.length = 0; if (HUB.marks) HUB.marks = HUB.marks.filter(m => !m.q && m.id !== 'south' ? false : m.id === 'south');
    if (AMB) { AMB.bubs = []; AMB.chatT = 99999; } if (G.BANTER) { G.BANTER.cur = null; G.BANTER.cd = 99999; } }
  /* r3.866.0：出了西口，帶著落在後面的人往神社跑（一直跑的地圖，規則在 356）。跑到一半關掉遊戲，回來從這一段接著跑 */
  const fleeRun = (q, done) => G.QSTAGE.runTo('Q_run_rice', q, () => { delete F().hw1_run; G.SAVE.markDirty(); done(); HUB.travel(0, '那一夜，兩岸城淪陷了。', [], 'hub_shrine'); }), deadUp = (S, x, y, k) => S.fx('b_gd_hel', 'hel_fx_dead_hand', { x, y, size: G.HERO_H * SC.depth(y) * k, by: 'w', anc: 'b', tpf: 5 });
  (G.RUNMAPS = G.RUNMAPS || {}).Q_run_rice = { name: '往神社的田埂路', dir: -1, from: 'hub_city', band: [584, 786], seq: ['a', 'b', 'a', 'b', 'a', 'b', 'a', 'b'], cam: { yt: 560, yb: 800, k: 420, sq: 0.8 }, units: ['b_gd_hel', 'fx_common'], lamps: [[60, 600, 6, 0.8], [200, 590, 3, 0.7]],
    rk: [['a/p/objs/run_bag.webp', 74], ['a/p/objs/run_crate.webp', 96]], rocks: [[1300, 630, 1], [1850, 760, 2], [2400, 690, 1], [2950, 620, 2], [3400, 764, 1], [5200, 640, 1], [5700, 760, 2], [6250, 624, 1], [6750, 700, 1], [7300, 766, 1], [7800, 630, 2], [9700, 750, 1], [10200, 630, 1], [10700, 696, 2], [11250, 766, 1], [11750, 626, 1], [12250, 700, 1]],
    gates: [[4400, ['skel', 'skel', 'shikome', 'skel']], [8900, ['skel', 'shikome', 'skel', 'shikome', 'skel']]], cpt: [420, 3500, 4600, 8000, 9100],
    chase: { cl: ['#16131d', '#201a29', '#100d16', '#2a2233', '#0c0a11'], ev: 20, pack: { k: 1, L: [['yomigun', 40, 0], ['skel', 150, 30], ['shikome', 90, 120], ['yomigun', 190, 150], ['skel', 60, 230]] }, amb: (S, x, y) => deadUp(S, x, y, 0.7 + Math.random() * 0.4), grab: (S, x, y, n, r) => G.QSTAGE.deadHands(S, x, y, n, r, [588, 784]) },
    wall: { act: 'push', hw: 130, P: [['a/p/objs/run_cart1.webp', 250, 40, 20], ['a/p/objs/run_crate.webp', 104, 86, -70], ['a/p/objs/run_cart2.webp', 230, 128, 0], ['a/p/objs/run_bag.webp', 78, 160, 84], ['a/p/objs/run_crate.webp', 108, 196, -30], ['a/p/objs/run_bag.webp', 80, 198, 66]] },
    fall: { kind: 'fx', tint: '255,150,60', hit: (S, x, y, k) => { S.fx('fx_common', 'skill_fire_ground_a', { x, y, size: k * 2.4, by: 'w', anc: 'b', tpf: 3, add: 1 }); S.fx('fx_common', 'skill_fire_ball_b', { x, y: y - k * 0.6, size: k * 1.7, by: 'w', tpf: 3, add: 1 }); } },
    mates: [{ id: 'xue', npc: 'xue', name: '小雪', bk: 82, dy: 12 }, { id: 'ume', u: 'n_umeno', name: '梅乃', pid: 'umeno', bk: 138, dy: -26 }, { id: 'yuzu', u: 'n_yuzukichi', name: '柚吉', pid: 'yuzukichi', bk: 176, dy: 22 }], fell: ['xue', '蒼真！站起來，快到了！'],
    open: () => G.LN('157_hubwar.1'),
    start: ['快跑！', '往左，神社的方向'], shut: ['丟下的貨車擋住了路', '打倒撲過來的亡者'], go: ['推開了！', '快跑！亡者追上來了'], bar: ['離神社還有 # 步', '撲過來的還有 # 隻'],
    talk: [[1900, ['yuzu', '婆婆，後面那個人……沒有頭……'], ['ume', '別看！看前面的燈！']], [6200, ['ghost', '把燈……熄掉……把門……打開……'], ['xue', '不要聽。那已經不是城裡的人了。']], [10300, ['yuzu', '燈！我看到神社的燈了！'], ['xue', '再一下就到了！']]] };
  function w1(q, done) { if (HW.sc) return; if (F().hw1_run) return fleeRun(q, done); H.x = 760; H.y = 622; H.face = 1; quiet(); { const l = G.OCC.LAY.hub_city_ruin; Promise.all([G.ASSET.img('hw_ruin', 'a/m/hub_city_ruin_g.webp'), l.im || G.ASSET.img('hub_city_ruin_l', 'a/m/hub_city_ruin_l.webp')]).then(([i, im]) => { i._lay = 1; l.im = im; RUIN.img = i; }, () => 0); }   /* 戰火的城也是地面＋物件兩張（48_occlude），一起載好才換 */
    Q.load(['yomigun', 'skel', 'shikome', 'yaribushi', 'ashiyumi', 'ashigun']); load('fx_roof_fire_4f');
    const sol = [], foes = [], run = [];
    HW.run([
      { wait: 40 },
      { say: () => G.LN('157_hubwar.2') },
      { wait: 90, tick: t => { HW.ink = Math.min(0.75, t / 110); SC.shake = t % 30 === 0 ? 2 : SC.shake; } },
      { say: () => G.LN('157_hubwar.3') },
      { wait: 70, fn: () => { SC.shake = 8;   /* r3.267.0：戰損背景改到守軍撤退、結界合起之後才換 */
          for (const [t, x, y] of [['yomigun', 1090, 600], ['yomigun', 1085, 640], ['skel', 1095, 560], ['yomigun', 1300, 600], ['skel', 1290, 640], ['yomigun', 1080, 470]]) { const e = HW.foe(t, x, y, { face: -1 }); if (e) { foes.push(e); HW.go(e, x - 120 - Math.random() * 60, y, 0.9); } }
          for (const [t, x, y] of [['shikome', 790, 300], ['shikome', 840, 310], ['akaoni', 812, 280]]) { const e = HW.foe(t, x, y, { face: 1 }); if (e) { foes.push(e); HW.go(e, x, y + 150, 1.1); } } },
        tick: t => { HW.fire = Math.min(1, t / 50); } },
      { wait: 50, fn: () => { [[880, 590, 'yaribushi'], [890, 625, 'yaribushi'], [880, 660, 'yaribushi'], [850, 575, 'ashiyumi'], [845, 650, 'ashiyumi'], [840, 612, 'ashigun']].forEach(([x, y, t], i) => { const e = HW.foe(t, 700 + i * 8, y, { face: 1, ratio: 1.05 }); if (e) { sol.push(e); HW.go(e, x, y, 2.4); } }); } },
      { say: () => G.LN('157_hubwar.4') },
      { wait: 150, fn: () => { /* 居民往西撤 */ if (AMB) for (const n of AMB.list.slice()) { if (n.shop) { n.shop = null; n.onTalk = null; n.kzActs = null; HW.npcGo(n, 26 + Math.random() * 30, 604 + Math.random() * 30, 2.4 + Math.random() * 0.5, true); continue; }   /* 店家收了招牌，跟大家一起往西跑（原本叫他們離開沒有作用，一直站在店門口） */ if (n.an || /孫六|冬馬|景綱|文也|梅乃|柚吉|時雨/.test(n.name || '')) continue; HW.npcGo(n, 30 + Math.random() * 30, 600 + Math.random() * 40, 2.4 + Math.random() * 0.8, true); run.push(n); }
          [['n_t_human_townswoman', 640, 470], ['n_handcart_porter', 760, 820], ['n_p_kinu', 520, 600], ['n_jinpei', 980, 600]].forEach(([u, x, y]) => HW.add(u, x, y, '', { hold: false }).then(n => n && HW.npcGo(n, 20, 615, 2.6, true)));
          for (const e of foes) HW.go(e, e.x - 90, e.y + (e.y < 400 ? 160 : 0), 1.0); },
        tick: t => { if (t === 60) { const a = sol[0]; if (a) HW.hit(a); } if (t === 90 && foes[0]) HW.kill(foes[0]); if (t === 120 && sol[3]) HW.hit(sol[3]); if (t === 130 && foes[1]) HW.kill(foes[1]); } },
      { say: () => G.LN('157_hubwar.5') },
      { wait: 130, fn: () => { for (const n of G.NPC.filter(o => o.amb && /梅乃|柚吉|時雨|文也/.test(o.name || ''))) HW.npcGo(n, 25, 615, 2.6, true); const ak = foes.find(e => e.type === 'akaoni'); if (ak) HW.go(ak, 900, 610, 2.4); },
        tick: t => { const ak = foes.find(e => e.type === 'akaoni'); if (t === 45 && ak) HW.hit(ak); if (t === 50) { HW.kill(sol[0]); HW.kill(sol[1]); SC.shake = 6; } if (t === 95) { HW.kill(sol[3]); HW.kill(sol[4]); } } },
      { say: () => G.LN('157_hubwar.6') },
      { wait: 50, tick: t => { const ak = foes.find(e => e.type === 'akaoni'); if (t === 20 && ak) { HW.kill(ak); SC.shake = 7; G.FX.push({ k: 'dust', x: ak.x, y: ak.y, t: 0, life: 20 }); } } },
      { say: () => G.LN('157_hubwar.7') },
      { wait: 110, fn: () => { for (const e of sol) if (e.st !== 'dead') HW.go(e, 40, e.y, 2.6); for (const n of G.NPC.filter(o => o.amb && /孫六|冬馬|景綱/.test(o.name || ''))) HW.npcGo(n, 25, 615, 2.4, true); },
        tick: t => { if (t === 60) { SC.shake = 12; HW.broke = 1; } if (t === 100 && RUIN.img) { SC.img = RUIN.img; G.HUBV.cur = 'ruin'; if (G.MMAP) G.MMAP.id = null; G.flash = 10; } HW.dome = Math.min(1, t / 100); } },
      { say: () => [...G.LN('157_hubwar.8'),
          ...P('shion', '汐音', '……河是城的血脈。現在流的，是毒。'), ...P('ibaraki', '茨木', '這不是鬼族會做的事。這股味道……是陰陽師的術。')] }
    ], () => { HW.clear(); HW.ink = 0; HW.fire = 0; HW.dome = 0; if (AMB) AMB.chatT = 400; if (G.BANTER) G.BANTER.cd = 600; F().hw1_seen = 1; F().hw1_run = 1; G.SAVE.markDirty(); fleeRun(q, done); }); }

  /* ======================= 七、W2　神社的燈火 ======================= */
  const CAMP = () => { if (HW.props.some(n => n.hwimg === 'camp_shelter')) return; HW.prop('camp_shelter', 1400, 398, 520); HW.prop('camp_wounded', 1362, 432, 420); HW.prop('camp_wounded', 1432, 436, 420); HW.prop('camp_bundles', 1176, 770, 560); HW.prop('camp_pot', 1246, 796, 460); };   /* r3.863.0：靠邊放，廣場中間留給人走（傷患在後殿前、鍋灶在水車小屋旁；帳篷在左下，189） */
  function w2(q, done) { const intro = G.LN('157_hubwar.9');
    const fight = () => HW.startFight({ map: 'hub_shrine', el2: '黃泉的先鋒', title: '守住避難所', sub: '別讓亡者衝進帳篷', guard: { x: 780, y: 575, r: 130, name: '避難所' }, from: [[800, 880], [420, 820], [1180, 820]],
      waves: [{ t: ['yomigun'], n: 4 }, { t: ['skel', 'skel', 'gaki'], n: 5, onElite: null }, { t: ['skel'], n: 3, elite: '赤骨武者', eliteT: 'skelred', eliteSub: '三百年前死在這裡的武士' }],
      onFail: () => G.DLG.start(G.LN('157_hubwar.10'), fight),
      onWin: () => { fightEnd(); G.DLG.start(G.LN('157_hubwar.11'), done); } });
    CAMP(); if (F().hw2_intro) { fight(); return; } G.DLG.start(intro, () => { F().hw2_intro = 1; G.SAVE.markDirty(); fight(); }); }

  /* ======================= 八、W3　水車村的求救 ======================= */
  function w3(q, done) { const d0 = SC.def; if (!d0._hwS) d0._hwS = { safe: d0.safe, town: d0.town }; d0.safe = false; d0.town = false; const f = F(), s3 = f.hw3 = f.hw3 || {};
    const wave = (t, n, cb) => HW.startFight2({ map: 'W_R01_01', title: '驅逐村裡的鬼', label: '第', from: [[H.x + 260, H.y], [H.x - 260, H.y + 10]], waves: [{ t, n }], onWin: cb });
    const spots = [
      ['home', 'home_stand', 0, '阿松的家', () => { const late = !!(s3.mill || s3.shed), L = G.LN('157_hubwar.12');   /* r3.710.0：依救援順序（先救別人 → 小太數了好幾輪） */
        if (late) L.push(...G.LN('157_hubwar.13'));
        else L.push(...G.LN('157_hubwar.14'));
        if (DN('c8_s_kota')) L.push(say('kota', '我想跑出去，可是你說過，得先站穩。'));
        return L; }, ['onihei', 'akaoni'], 4],
      ['mill', 'mill_stand', 0, '水車小屋', () => G.LN('157_hubwar.15'), ['kurooni', 'onihei'], 4],
      ['shed', 'herb_stand', 0, '倉庫', () => [...G.LN('157_hubwar.16'),
        { choice: [{ label: '鬆綁，放牠走', then: [act(() => { F().hw_imp = 'free'; G.SAVE.markDirty(); }), ...G.LN('157_hubwar.17')] },
          { label: '交給村民處置', then: [act(() => { F().hw_imp = 'keep'; G.SAVE.markDirty(); }), ...G.LN('157_hubwar.18')] }] }], ['akaoni', 'onihei'], 3],
      ['chief', 'east_arrival', -120, '山路口', () => G.LN('157_hubwar.19'), null, 0]];
    const left = () => spots.filter(x => !s3[x[0]]);
    function marks() { if (!HUB.marks || SC.id !== 'W_R01_01') return; HUB.marks = HUB.marks.filter(m => !m.hw3); if (HW.fight || HW.sc) return;
      if (!left().length) { if (AC('hw3') && (!HW.w3bz || G.t - HW.w3bz > 600)) { HW.w3bz = G.t; boss(); } return; }   /* r3.788.0：鬼女戰中斷（離開／倒下）回來後重新出現，避免四處救完卻卡關 */
      for (const [k, node, dx, label, lines, foes, n] of left()) { if (k === 'chief' && left().length > 1) continue; const p0 = (SC.def.nodes || {})[node] || SC.def.start, p = [p0[0] + dx, p0[1]];
        HUB.marks.push({ id: 'hw3:' + k, hw3: 1, gq: 'hw3', x: p[0], y: p[1], label: '救人・' + label, kind: 'look', main: true, run: () => { if (s3[k] || HW.fight || G.DLG.active()) return; HUB.marks = HUB.marks.filter(m => !m.hw3); G.DLG.start(lines(), () => { s3[k] = 1; G.SAVE.markDirty();
          if (k === 'chief') return boss(); if (foes) wave(foes, n, marks); else marks(); }); } }); } }   /* r3.789.0：按下救人點就先收起全部標記，打怪時不能再重按同一處（阿松的家重複） */
    HW.w3marks = marks;
    function boss() { const p = (SC.def.nodes || {}).east_arrival || [1510, 665]; HW.w3bz = G.t; Q.load(['kijo']).then(() => {
      if (SC.id !== 'W_R01_01') return; for (let i = G.E.length - 1; i >= 0; i--) if (G.E[i].type === 'kijo' && G.E[i].elite === '鬼女') G.E.splice(i, 1);   /* r3.788.0：清掉前一次殘留的鬼女 */
      const e = HW.foe('kijo', p[0] - 40, p[1], { face: -1 }); if (e) { e.elite = '鬼女'; e.stun = 1e9; }
      G.DLG.start([...G.LN('157_hubwar.20'),
        ...P('ibaraki', '茨木', '（擋在前面）……我認得妳。妳是住在杉影古道的那一家。'), ...P('ibaraki', '茨木', '妳的孩子要是被河捲走，那不是人類幹的。是黃泉。……可是妳現在要殺的，是人類的孩子。'),
        ...G.LN('157_hubwar.21')], () => { HW.actors = HW.actors.filter(x => x !== e); if (e) { e.stun = 0; e.hwa = 0; e.hwq = 1; e.hp = e.hpMax = Math.round(e.hpMax * 4); e.atk = Math.round(e.atk * 1.35); e.ratio *= 1.12; G.UI.banner('鬼女', '失去孩子的母親'); }
        HW.fight = { map: 'W_R01_01', title: '平息鬼女', waves: [{ t: [], n: 0 }], w: 0, spawned: 1, gap: 30, from: [p], onWin: end }; }); }); }
    function end() { G.DLG.start([...G.LN('157_hubwar.22'),
        ...(inP('ibaraki') ? G.LN('157_hubwar.24') : G.LN('157_hubwar.25')),
        ...G.LN('157_hubwar.23')],
      () => { const kid = [];   /* r3.713.0：城戰喘息——建御雷／役小角在場時，先讓孩子笑出來 */
        if (inP('takemikazuchi')) kid.push(...G.LN('157_hubwar.26'));
        if (inP('enno')) kid.push(...G.LN('157_hubwar.27'));
        if (kid.length) { kid.push(nar('（小太先笑了出來。其他孩子愣了一下，也跟著笑了。）')); if (inP('takemikazuchi')) kid.push(say('takemikazuchi', '……笑了。比打贏還難。')); }
        const go = () => { F().kijo_met = 1; fightEnd(); if (HUB.marks) HUB.marks = HUB.marks.filter(m => !m.hw3); HW.w3marks = null; G.SAVE.markDirty(); done(); }; if (kid.length) G.STORY.later(30, () => G.DLG.start(kid, go)); else go(); }); }
    const intro = [...G.LN('157_hubwar.28'),
      ...P('ibaraki', '茨木', '（握緊拳頭）……鬼族的小崽子，被嚇得亂竄。這不是牠們的錯，可是傷了人，就是牠們的錯。')];
    if (s3.chief) return boss(); if (f.hw3_intro) return marks(); G.DLG.start(intro, () => { f.hw3_intro = 1; G.SAVE.markDirty(); marks(); }); }

  /* ======================= 九、W4　妖氣壁 ======================= */
  function w4(q, done) { H.x = 812; H.y = 890; H.face = -1; G.DLG.start([
      ...G.LN('157_hubwar.29'),
      ...P('kuzuha', '葛葉', '狐族的燈照不穿。……這種術，我只在一個人身上見過。'), ...(inP('kuzuha') ? G.LN('157_hubwar.32') : []),
      ...G.LN('157_hubwar.30'),
      ...P('ibaraki', '茨木', '（一拳砸在牆上，被彈飛）……混帳！滾出來！'), ...G.LN('157_hubwar.31')], done); }

  /* ======================= 十、W5　晴明的破邪符 ======================= */
  const IZ = () => !!F().boss_D_IZUMO_04;
  function w5a(q, done) { HW.w5mark = () => { if (SC.id !== 'hub_shrine' || !HUB.marks || HUB.marks.some(m => m.id === 'hw5')) return;
      HUB.marks.push({ id: 'hw5', gq: 'hw5', x: 1110, y: 640, label: '臨時傳送陣・出雲', kind: 'look', main: true, run: () => G.DLG.start([
        ...G.LN('hw5.1'), say('shigure', IZ() ? '出雲大社的入口，晴明大人說他會在那裡等你們。' : '出雲大社……裡面還有很多妖怪。晴明大人在最深處。'),
        { choice: [{ label: '出發', then: [act(() => { HUB.marks = HUB.marks.filter(m => m.id !== 'hw5'); done(); HUB.travel(0, '傳送陣的光把你們包住——再睜眼時，已經是出雲的山門。', [], 'D_IZUMO_01'); })] }, { label: '再準備一下', then: [] }] }]) }); };
    HW.w5mark(); }
  const seimei = done => G.DLG.start([
      ...G.LN('157_hubwar.33'),
      DN('c9_s_bounty') ? say('seimei', '你殺了黑符。玄符會恨你一輩子——你殺的，是他在這世上唯一的親人。……他越恨，越容易犯錯。') : say('seimei', '弟弟還在外面躲，哥哥卻自己出手。……玄符急了。他要的東西，就在城裡。'),
      ...G.LN('157_hubwar.34'), act(() => { F().hw_ofuda = 1; G.SAVE.markDirty(); G.UI.banner('獲得　晴明的破邪符', '貼在兩岸城的妖氣牆上'); })], done);
  function w5b(q, done) { seimei(done); }
  function w5c(q, done) { let st = null;   /* r3.284.0：劇情優先——不必先打倒晴明；晴明站在殿前直接對話（193 擋下這一趟的頭目） */
    const put = () => { const d = SC.def, c = (d.nodes && d.nodes.center) || [d.w / 2, d.h / 2], p = (SC.snap && SC.snap(c[0] + 120, c[1], 'open', 160)) || [c[0] + 120, c[1]];
      st = { anim: 'b_seimei', hk: 1.0, nat: 1, name: '安倍晴明', pid: 'seimei', x: p[0], y: p[1], face: -1, _jw: 1 }; G.NPC.push(st);
      const o = st; Promise.resolve(G.ANIM.load('b_seimei')).then(u => { if (!u || !u.act) return; const c = Object.keys(u.act).find(n => /idle/.test(n) && /left|right|3q/.test(n)) || Object.keys(u.act).find(n => /idle|stand|wait/.test(n)) || Object.keys(u.act)[0]; o.clip = u.act[c]; o.u = u; }, () => 0); };   /* r3.285.0：沒載動作圖時晴明不會畫出來 */
    const go = () => { if (SC.id !== 'D_IZUMO_04') return; if (G.E.some(e => e.bb && e.hp > 0) || G.DLG.active()) return G.STORY.later(60, go); if (!st && !IZ()) put();
      const first = IZ() ? [] : G.LN('157_hubwar.35');
      if (first.length) G.DLG.start(first, () => seimei(done)); else seimei(done); }; if (G.BOSS && G.BOSS.load) Promise.resolve(G.BOSS.load('seimei')).catch(() => 0); go(); }

  /* ======================= 十一、W6　反擊開始 ======================= */
  function w6a(q, done) { H.x = 812; H.y = 890; H.face = -1; G.DLG.start(G.LN('157_hubwar.36'), () => {
      F().hw_break = 1; G.SAVE.markDirty(); SC.shake = 10; HW.pendNext = done; SC.trans = { t: 0, to: ID, at: [180, 612] }; }); }
  function w6b(q, done) { if (HW.fight) return; Q.load(['yomigun', 'shikome', 'skelgun', 'hannya']);
    const go = () => HW.startFight({ map: ID, title: '奪回西口', sub: '把亡者趕出西口', from: [[560, 600], [600, 640], [520, 570]],
      waves: [{ t: ['yomigun'], n: 5 }, { t: ['shikome', 'shikome', 'skelgun'], n: 5 }, { t: ['yomigun'], n: 4, elite: '般若', eliteT: 'hannya', eliteSub: '戴著祭典面具的影子',
        onElite: () => G.STORY.later(20, () => G.DLG.start(G.LN('157_hubwar.37'))) }],
      onWin: () => { HW.prop('fort_ours', 150, 600, 330); HW.wp('war_abatis', 340, 588, 0.9); HW.wp('war_abatis', 340, 644, 0.9); HW.wp('war_brazier', 250, 662, 0.9); HW.wp('war_banner_ours', 90, 566, 0.8);
        G.DLG.start(G.LN('157_hubwar.38'), () => { fightEnd(); done(); }); } });
    const intro = () => G.DLG.start(G.LN('157_hubwar.39'), go);
    G.STORY.later(30, intro); }

  /* ======================= 十二、任務登錄 ======================= */
  const T = (map, text, run, o) => Object.assign({ t: 'fn', map, text, run }, o || {});
  Q.add({ id: 'hw1', ch: 10, main: true, postBoss: true, after: 'c10_after', title: '兩岸城淪陷', desc: '城裡的警鐘響了。', reward: { exp: 300 },
    steps: [T(ID, '回兩岸城', w1)] });
  Q.add({ id: 'hw2', ch: 10, main: true, postBoss: true, after: 'hw1', title: '神社的燈火', desc: '亡者追到了神社。', reward: { exp: 420, gold: 300 },
    steps: [T('hub_shrine', '守住神社的避難所', w2)] });
  Q.add({ id: 'hw3', ch: 10, main: true, postBoss: true, after: 'hw2', title: '水車村的求救', desc: '西邊的水車村燃起火光。', reward: { exp: 440, gold: 320 },
    steps: [T('W_R01_01', '到水車村救人', w3)] });
  Q.add({ id: 'hw4', ch: 10, main: true, postBoss: true, after: 'hw3', title: '妖氣壁', desc: '兩岸城被一道紫黑色的牆罩住了。', reward: { exp: 200 },
    steps: [T(ID, '到兩岸城城南查看', w4)] });
  Q.add({ id: 'hw5', ch: 10, main: true, postBoss: true, after: 'hw4', title: '晴明的破邪符', desc: '只有寫正九字的人，解得開倒九字。', reward: { exp: 420, gold: 300 },
    steps: [T('hub_shrine', '用神社的臨時傳送陣前往出雲', w5a), T('D_IZUMO_01', '在出雲山門見安倍晴明', w5b, { skip: () => !IZ() }), T('D_IZUMO_04', '突破出雲大社，到最深處見安倍晴明', w5c, { skip: () => !!F().hw_ofuda })] });
  Q.add({ id: 'hw6', ch: 10, main: true, postBoss: true, after: 'hw5', title: '反擊開始', desc: '帶著破邪符回到兩岸城。', reward: { exp: 480, gold: 360 },
    steps: [T(ID, '到兩岸城城南，用破邪符打開妖氣牆', w6a), T(ID, '奪回西口', w6b)] });
  HW.QIDS = ['hw1', 'hw2', 'hw3', 'hw4', 'hw5', 'hw6'];

  /* ======================= 十三、既有劇情改寫（第 11 章） ======================= */
  if (HUB.OP && HUB.OP[11]) HUB.OP[11].lines = G.LN('157_hubwar.40');
  { const q = Q.by.c11_m1; if (q) { q.desc = '在本陣與避難所，看看大家。'; q.steps[0] = { t: 'fn', map: 'hub_shrine', text: '在避難所把三份藥分給大家', _si: 0, run: Q.refuge11, lines: [], spots: [   /* r3.291.0：_si＝對上 ch11 的 s0／spot 台詞；r3.847.0：五頂帳篷、三份藥（54_story_c） */
      { lines: [] }, { lines: G.LN('157_hubwar.41') }, { lines: G.LN('157_hubwar.42') }] }; } }
  { const q = Q.by.c11_s_souls; if (q) { q.desc = '亡魂跟著避難民來到了神社。'; q.giver = Object.assign({}, q.giver, { need: () => DN('c11_m1'), map: 'hub_shrine', at: [1060, 600], dy: 0, dx: 0, lines: G.LN('157_hubwar.43') });
      /* r3.796.0：亡魂在參道上漂，想從鳥居出去卻找不到路；追上去打散它們＝淨化（光柱＋魂往上升）；讓它們飄出鳥居就又迷路回來（356 chase purify） */
      q.steps = [{ t: 'fn', map: 'hub_shrine', at: [800, 820], text: '淨化參道上迷途的亡魂', run: (q2, done) => { if (!G.QSTAGE) return done();
        G.QSTAGE.chase({ map: 'hub_shrine', exit: [800, 900], runners: { foes: ['onryo', 'aoonryo'], n: 5 }, purify: 1, runSpd: 1.0, orb: 'wisp', orbTint: '170,200,255',
          title: '淨化迷途的亡魂', sub: '它們想出鳥居，卻找不到路', barLabel: '淨化亡魂', gotText: '淨化了一個', escTitle: '飄出鳥居又迷路了', doneTitle: '亡魂都走了',
          lines: { start: ['xue', '它們不是壞的……只是找不到路。送它們走吧。'], esc: ['xue', '……又飄回來了。'] } }, done); } },
        { t: 'talk', map: 'hub_shrine', at: [1060, 600], u: 'n_hoan', name: '蓬庵', pid: 'hoan', text: '回報蓬庵', lines: G.LN('157_hubwar.44') }]; } }
  /* 第 11 章的順序：分藥 → 送走亡魂 → 茂兵衛爺的地圖、小雪半夜不見了 → 白丸帶路到後山、挖出遺物 →（回神社在燈下打開）→ 一起下黃泉。
   *  做過亡魂、遺物的存檔，那幾步自動跳過；已經下去過的（原本的第 2 步）接到最後一步，不會倒退 */
  { const q = Q.by.c11_m1, G1 = Q.by.c11_s_souls, L9 = v => (typeof v === 'function' ? v() : v) || []; if (q && G1 && Q.seek11 && Q.relic11a) { const meet = q.steps[1], down = () => { F().c11go = 1; G.SAVE.markDirty(); HUB.travel(11, '小雪領著你們走進後山。封印石的裂縫裡吹出冰冷的風，路，一直往下……', []); }, late = () => C9('c10_xue') === 'ask', C9 = G.FN.choice;
      const last = (id, done) => { Q.close(id); done(); };
      q.steps = [q.steps[0],
        { t: 'fn', _si: 'g', map: 'hub_shrine', at: [800, 820], text: '送走參道上迷途的亡魂', skip: () => DN('c11_s_souls'), run: (q2, done) => G.STORY.later(30, () => G.DLG.start(L9(G1.giver.lines), () => G.DLG.start(L9(G1.steps[0].lines), () => G1.steps[0].run(q2, () => G.STORY.later(30, () => G.DLG.start(L9(G1.steps[1].lines), () => last('c11_s_souls', done))))))) },
        { t: 'fn', _si: 'x', map: 'hub_shrine', text: '回帳篷休息', skip: () => DN('c11_s_relic'), run: (q2, done) => Q.seek11(q2, () => { done(); HUB.travel(0, '白丸跑在前面，一次都沒有回頭……', [], 'Q_field_seal_forest'); }) },
        { t: 'fn', _si: 'r1', map: 'Q_field_seal_forest', text: '跟著白丸到後山找小雪', skip: () => DN('c11_s_relic'), run: (q2, done) => Q.relic11a(q2, () => { if (!late()) return done(); last('c11_s_relic', done); down(); }, 1) },
        { t: 'fn', _si: 'r2', map: 'hub_shrine', text: '回神社，在燈下打開匣子', skip: () => DN('c11_s_relic') || late(), run: (q2, done) => Q.relic11b(q2, () => { last('c11_s_relic', done); down(); }) },
        Object.assign(meet, { _si: 1, text: '和小雪走進黃泉' })];
      q.mig = { v: 1, m: [0, 5] }; q.desc = '分藥、送亡魂。夜深以後，小雪不見了。'; } }

  /* ======================= 十四、舊存檔與進場處理 ======================= */
  function legacy() { const f = F(), qs = G.SAVE.data.qs = G.SAVE.data.qs || {}; if (f.hw_legacy) return;
    const mark = L => L.forEach(id => { if (!qs[id] || !qs[id].done) qs[id] = { s: 0, k: 0, done: 1, t: Date.now() }; });
    if (f.ch12 || f.op12 || f.end) { mark(HW.QIDS.concat(['hw7', 'hw8', 'hw9'])); f.hw_break = 1; f.hw7s = { south: 1, east: 1 }; f.hw_reloc = 1; f.hw_legacy = 2; }
    else if (f.ch11 || f.op11) { mark(HW.QIDS); f.hw_break = 1; f.hw_legacy = 1; }
    else f.hw_legacy = 0.5;
    G.SAVE.markDirty(); }
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { try { if (G.SAVE.data && !F().hw_legacy) legacy(); } catch (e) {}
    clearProps(); HW.fight = null; en0(id); limit(); if (SC.def && SC.def._hwS) fightEnd();
    if (id === 'hub_shrine' && (HW.phase() === 'sealed' || HW.phase() === 'w6' || HW.phase() === 'base' || HW.phase() === 'battle') && DN('hw1')) CAMP();
    if (id === ID && (HW.phase() === 'base' || HW.phase() === 'battle')) { HW.prop('fort_ours', 150, 600, 330); HW.wp('war_abatis', 340, 588, 0.9); HW.wp('war_abatis', 340, 644, 0.9); HW.wp('war_brazier', 250, 662, 0.9); HW.wp('war_banner_ours', 90, 566, 0.8); }
    HW.prune && HW.prune();
    if (HW.pendNext && id === ID) { const d = HW.pendNext; HW.pendNext = null; G.STORY.later(10, d); } };
  function marksTick() { HW.prune && HW.prune(); if (HW.w5mark && AC('hw5') && Q.state('hw5') && Q.state('hw5').s === 0) HW.w5mark();
    if (HW.w3marks && AC('hw3') && SC.id === 'W_R01_01' && HUB.marks && !HUB.marks.some(m => m.hw3) && !HW.fight && !HW.sc && !G.DLG.active()) HW.w3marks(); }
  /* 封鎖～奪回前：城裡只留攻防篇的標記（其他委託人跟居民一起避難去了）；r3.793.0：城南告示牌也收掉 */
  const WAR = () => { const p = HW.phase(); return p === 'sealed' || p === 'w6' || p === 'base' || p === 'battle'; };
  HW.prune = function () { try { if (SC.id === ID && WAR()) {
      for (const m of Q.marks) if (m.q && !/^hw|^c11_m/.test(m.q.id)) { Q.drop(m); m.dead = 1; }
      Q.marks = Q.marks.filter(m => !m.dead); if (HUB.marks) HUB.marks = HUB.marks.filter(m => !m.dead && (m.q ? /^hw|^c11_m/.test(m.q.id) : m.hw)); } } catch (e) { console.warn('hw prune', e); } };
})();

/* ===== r3.560 合併：原 158_hubwar2.js 全文（逐字搬入；本來就緊鄰載入，順序不變。原檔移到 js/_off 保留） ===== */
try {
(function () {
  const HW = G.HW, Q = G.QST, SC = G.SC, H = G.H, A = G.ANIM, ctx = G.ctx; if (!HW || !Q || !Q.add) return;
  const F = G.FN.flags, say = G.FN.say, act = G.FN.act;
  const DN = G.FN.isDone, TK = 1000 / 60, HH = G.FN.hh, S = G.FN.depth, ID = 'hub_city';
  const inP = id => !!(G.PARTY && G.PARTY.list && G.PARTY.list.some(m => m.id === id)), P = (id, who, t) => inP(id) ? [say(who, t)] : [];
  const S7 = () => (F().hw7s = F().hw7s || {});
  const VX = () => G.VX;

  /* ======================= 一、地圖配置 ======================= */
  const BASE = { x: 200, y: 612 }, BRZ = { x: 250, y: 662 };
  const ROUTE = { s: [[800, 845], [800, 720], [800, 612], [560, 612], [330, 612]], e: [[1450, 520], [1330, 330], [1090, 330], [960, 450], [800, 612], [560, 612], [330, 612]] };
  const FORT = { s: { x: 800, y: 905, img: 'fort_doma', w: 300, core: [800, 880], ab: [[738, 812], [800, 806], [862, 812]], ban: [[712, 858], [888, 858]], spawn: [800, 850] },
    e: { x: 1470, y: 500, img: 'fort_yokai', w: 470, core: [1470, 478], ban: [[1385, 440], [1560, 440]], spawn: [1450, 520] },
    n: { x: 800, y: 292, img: 'fort_yokai', w: 470 } };
  const FOES = { s: ['doma_spear_soldier', 'doma_shield_soldier', 'doma_archer', 'yaribushi'], e: ['yomigun', 'shikome', 'skelgun', 'gaki'], oni: ['akaoni', 'kurooni', 'onihei'] };
  const RANGED = new Set(['doma_archer', 'skelgun', 'ashiyumi', 'ashigun']);
  const lv = () => Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1) - 1);
  const gd = G.FN.diffMul;
  const refHp = () => (70 + 30 * (lv() - 1)) * (G.EHP || 1) * gd().hp, refAtk = () => (10 + 4 * (lv() - 1)) * gd().atk;
  const opt = (e, frac, face) => ({ party: { face }, atk: refHp() * frac / Math.max(0.05, 1 - (e.def || 0) / ((e.def || 0) + 80)), crit: 5, critD: 150 });
  const dist = G.FN.dist14;
  const live = G.FN.alive;

  /* ======================= 二、戰況 ======================= */
  const W = HW.w7 = { on: false, ph: 0, rice: 0, dur: 100, units: [], objs: [], allies: [], fx: [], bolts: [], warns: [], boss: null, sp: { s: 300, e: 600 }, ord: 'hold', t: 0, done: null, bt: [], bossDone: 0 };
  const foes = () => G.E.filter(e => e.hw7 && !e.hwObj && live(e));
  function safeOff() { const d = SC.def; if (!d._hwS) d._hwS = { safe: d.safe, town: d.town }; d.safe = false; d.town = false; if (W.lv0 === undefined) { W.lv0 = d.lv; d.lv = lv(); } if (G.AMB) { G.AMB.bubs = []; G.AMB.chatT = 99999; } }
  function safeOn() { const d = SC.def; if (d && d._hwS) { d.safe = d._hwS.safe; d.town = d._hwS.town; delete d._hwS; } if (d && W.lv0 !== undefined) { d.lv = W.lv0; W.lv0 = undefined; } if (G.AMB) G.AMB.chatT = 400; }
  function reset(keepA) { G.E = G.E.filter(e => !e.hw7); W.units = []; if (!keepA) { for (const a of W.allies) { if (a.amb && G.AMB) G.AMB.remove(a.amb); } G.NPC = G.NPC.filter(n => !n.hwA); W.allies = []; } W.objs = []; W.fx = []; W.bolts = []; W.warns = [];
    W.boss = null; W.on = false; W.bt = []; G.CAMLOOK = null; }

  /* ---------- 據點物件（打得到的拒馬、核心）---------- */
  function obj(kind, fort, x, y, hpK, o) { const e = G.spawnOni(x, y, 0, lv(), 'yomigun'); if (!e) return null;
    Object.assign(e, { hwObj: kind, fort, wo: 'hw', kz: 1, hw7: 1, hp: refHp() * hpK, hpMax: refHp() * hpK, atk: 0, st: 'walk', stun: 1e9, face: -1, ratio: kind === 'core' ? 1.3 : 1, delay: 0, alpha: 1 }, o || {}); W.objs.push(e); return e; }
  const abLeft = f => W.objs.some(o => o.hwObj === 'abatis' && o.fort === f && live(o));
  function forts() { const s = S7();
    if (!s.south) { for (const [x, y] of FORT.s.ab.slice(W.ph === 1 && camp('c4') ? 1 : 0)) obj('abatis', 's', x, y, 7); obj('core', 's', FORT.s.core[0], FORT.s.core[1], 30, { inv: () => abLeft('s') ? '先打壞前面的拒馬' : W.boss ? '玄符的結界' : null }); }
    if (!s.east) obj('core', 'e', FORT.e.core[0], FORT.e.core[1], 160, { inv: () => W.ph < 2 ? '妖氣太濃，打不進去' : null }); }
  /* 城的布景：三座敵據點（攻下＝被攻破版＋我方旗） */
  HW.forts7 = function () { const s = S7(), ph = HW.phase(); if (SC.id !== ID || (ph !== 'battle')) return;
    HW.prop(FORT.s.img + (s.south ? '_off' : '_on'), FORT.s.x, FORT.s.y, FORT.s.w, { hwF: 's' }); for (const [x, y] of FORT.s.ban) HW.wp(s.south ? 'war_banner_ours' : 'war_banner_enemy', x, y, 0.75).hwF = 's';
    HW.prop(FORT.e.img + (s.east ? '_off' : '_on'), FORT.e.x, FORT.e.y, FORT.e.w, { hwF: 'e' }); for (const [x, y] of FORT.e.ban) HW.wp(s.east ? 'war_banner_ours' : 'war_banner_enemy', x, y, 0.75).hwF = 'e';
    if (!DN('hw8')) HW.prop(FORT.n.img + '_on', FORT.n.x, FORT.n.y, FORT.n.w, { hwF: 'n' }); };
  function capture(f) { const s = S7(); s[f === 's' ? 'south' : 'east'] = 1; G.SAVE.markDirty();
    for (const n of HW.props) if (n.hwF === f) { if (n.hwimg) n.hwimg = n.hwimg.replace('_on', '_off'); if (n.wp) n.s = 'war_banner_ours'; }
    G.E = G.E.filter(e => !(e.hwObj && e.fort === f)); W.objs = W.objs.filter(o => o.fort !== f); W.rice += 200; G.NUMS.push({ x: H.x, y: H.y - 90, v: '兵糧 +200', t: 0 });
    for (const u of W.units) if (u.ord === f) u.ord = 'hold'; if (W.ord === f) W.ord = 'hold';
    G.UI.banner(f === 's' ? '攻下　南方道摩軍本陣' : '攻下　東方妖穴', f === 's' ? '旗子換成了我們的' : '只剩北面'); }

  /* ======================= 三、敵兵：沿街道進攻 ======================= */
  const CAP = 32;
  function elite(e) { e.hp = e.hpMax = Math.round(e.hpMax * 4); e.atk = Math.round(e.atk * 1.35); e.ratio *= 1.12; e.elite = '精英'; }
  function spawnSquad(f, o) { o = o || {}; if (foes().length >= CAP && !o.force) return; const L = FOES[f], p = FORT[f].spawn, n = o.n || 5 + Math.floor(Math.random() * 3), ne = o.el !== undefined ? o.el : (W.sq = (W.sq || 0) + 1) % 2 === 0 ? 1 : 0;   /* 一隊 5～7；每第 2 隊帶 1 隻精英 */
    const fk = ne && f === 's' && G.FUMU ? G.FUMU.KEYS[(W.fkI = ((W.fkI == null ? -1 : W.fkI) + 1)) % 3] : null;   /* r3.257.0：南方道摩軍的精英隊由封務眾輪流帶隊 */
    Q.load(fk ? L.concat([fk]) : L).then(() => { if (!W.on) return; for (let i = 0; i < n; i++) { const e = G.spawnOni(p[0] + (Math.random() - 0.5) * 80, p[1] + (Math.random() - 0.5) * 34, 10 + i * 16, lv(), fk && i === 0 && G.FUMU.ok(fk) ? fk : L[Math.floor(Math.random() * L.length)]); if (e) { Object.assign(e, { hw7: 1, kz: 1, route: f, ri: 0 }); if (i < ne) { elite(e); if (fk && i === 0 && e.type === fk) { e.elite = G.FUMU.name(fk); G.FUMU.tag(e, fk, 0, 1); } } } } }); }
  function heroT(e) { return { x: H.x, y: H.y, hero: 1, hurt: d => G.hurtHero(d, e.x), alive: () => H.hp > 0 }; }
  function unitT(u) { return { x: u.x, y: u.y, r: 6, hurt: d => hurtUnit(u, d), alive: () => u.hp > 0 }; }
  const baseT = { x: BASE.x + 40, y: BASE.y, r: 40, base: 1, hurt: d => { if (W.res) return; W.dur -= d; W.bflash = 12; }, alive: () => W.dur > 0 };
  function pick(e) { const rg = RANGED.has(e.type), dh = dist(H, e);
    if (H.hp > 0 && dh < (rg ? 250 : 200)) return rg ? heroT(e) : null;
    if (G.PARTY && G.PARTY.list.some(p => p.hp > 0 && p.st !== 'down' && dist(p, e) < 150)) return null;
    let best = null, bd = 170; for (const u of W.units) { if (u.hp <= 0) continue; const d = dist(u, e); if (d < bd) { bd = d; best = u; } } if (best) return unitT(best);
    if (dist(e, BASE) < 130) return baseT; return { march: 1 }; }
  const os0 = G.oniStep;
  function foeAI(e) {
    if (e.delay > 0 || e.st === 'dead' || e.st === 'hurt' || e.stun > 0) return os0(e);
    if (e.st === 'walk' && (e.kt === undefined || G.t % 15 === (e.ph | 0) % 15)) e.kt = pick(e);
    const T = e.kt; if (!T) return os0(e);
    e.t++; if (e.flash > 0) e.flash--; if (e.kb) { const nx = e.x + e.kb; if (SC.walkable(nx, e.y)) e.x = nx; e.kb *= 0.8; if (Math.abs(e.kb) < 0.2) e.kb = 0; }
    G.enemyDebStep && G.enemyDebStep(e);
    const sp = (e.sm ? 1.25 : 1.05) /* r3.295.0 緩速改由 197_slow 整體放慢 */;
    if (T.march) { const R = ROUTE[e.route] || ROUTE.s, q = R[Math.min(e.ri, R.length - 1)], dx = q[0] - e.x, dy = q[1] - e.y;
      if (Math.hypot(dx, dy) < 26) { if (e.ri < R.length - 1) e.ri++; else e.kt = baseT; return; }
      if (Math.abs(dx) > 3) e.face = Math.sign(dx); const ox = e.x, oy = e.y; G.tryMove(e, Math.abs(dx) > 4 ? Math.sign(dx) * sp : 0, Math.abs(dy) > 4 ? Math.sign(dy) * sp * 0.7 : 0);
      if (ox === e.x && oy === e.y && G.t % 40 === 0) e.ri = Math.min(R.length - 1, e.ri + 1); return; }   /* 卡住就跳下一個節點 */
    const rg = RANGED.has(e.type), reach = rg ? 230 : (T.r || 20) + 34 + G.bodyX(e), dx = T.x - e.x, dy = T.y - e.y, dd = Math.hypot(dx, dy * 1.4);
    if (e.st === 'walk') { if (Math.abs(dx) > 4) e.face = Math.sign(dx); e.cd--;
      if (dd <= reach) { if (e.cd <= 0) { e.st = 'atk'; e.t = 0; e.atkHit = false; const r = G.enemyUnit(e.type), rec = r && (r.act.attack || r.act.atk); e.atkMs = (rec ? Math.max(600, A.dur(rec)) : 966) * 1.6; } }
      else G.tryMove(e, Math.abs(dx) > 4 ? Math.sign(dx) * sp : 0, Math.abs(dy) > 6 ? Math.sign(dy) * sp * 0.6 : 0); }
    else if (e.st === 'atk') { const ms = e.t * TK;
      if (!e.atkHit && ms >= e.atkMs * (rg ? sT(e.type, 0.48) : 0.48)) { e.atkHit = true; if (T.alive() && dd <= reach * 1.3) { if (rg) tracer(...sxy(e.type, e, e.ratio), T.x, T.y - 18, e.type === 'skelgun' ? 'gun' : 'arrow', 0);
          T.hurt(T.base ? (e.elite ? 4 : 1.6) : e.atk * (T.hero ? 1 : 1.2)); if (!rg) G.FX.push({ k: 'dust', x: T.x, y: T.y, t: 0, life: 16 }); } }
      if (ms >= e.atkMs) { e.st = 'walk'; e.t = 0; e.cd = 60 + Math.random() * 60; } } }
  G.oniStep = function (e) { if (e && e.hwObj) { e.kb = 0; if (e.flash > 0) e.flash--; e.t++; if (e.st === 'hurt') e.st = 'walk'; return; }
    if (e && e.hw7 && W.on && SC.id === ID && !e.hwBoss) return foeAI(e); return os0.apply(this, arguments); };
  /* 打不動的據點：不扣血，只跳提示 */
  const dm0 = G.damageOni; G.damageOni = function (e) { if (e && e.hwObj && e.inv) { const why = e.inv(); if (why) { if (!e._ivT || G.t - e._ivT > 45) { e._ivT = G.t; G.NUMS.push({ x: e.x, y: e.y - 70, v: why, t: 0 }); } return; } } return dm0.apply(this, arguments); };

  /* ======================= 四、我方士兵 ======================= */
  const UN = () => (G.KASSEN && G.KASSEN.UNIT) || {};
  const DEFS = [['spear', 372, 582], ['spear', 384, 614], ['spear', 372, 646], ['bow', 292, 590], ['bow', 292, 640], ['gun', 262, 615]];
  function mkUnit(k, x, y, o) { const U = UN()[k]; if (!U) return null; const hp = refAtk() * U.hp * 1.6; const u = Object.assign({ k, U, x, y, hx: x, hy: y, hp, hpMax: hp, st: 'walk', t: 0, cd: 30, face: 1, alpha: 0, ph: Math.random() * 999, fl: 0, ord: 'hold', ri: 0 }, o || {}); W.units.push(u); return u; }
  function defenders() { DEFS.forEach(([k, x, y], i) => mkUnit(k, x, y, { def: i })); }
  function hurtUnit(u, d) { if (u.hp <= 0) return; u.hp -= d; u.fl = 8; if (u.st !== 'atk') { u.st = 'hurt'; u.t = 0; } if (u.hp <= 0) { u.hp = 0; u.st = 'dead'; u.t = 0; if (u.def !== undefined) W.resp = (W.resp || []).concat([{ i: u.def, t: W.t + 1800 }]); } }
  const COST = { spear: 60, bow: 70, gun: 100 };
  /* 前面幫過的忙，奪回兩岸城南邊時看得到：守過紅葉河原＝多一隊槍兵、守過月夜城＝多一隊弓兵、搶回兩村的米＝兵糧多 200、救出礦工＝敵人的拒馬少一座 */
  const held = id => !!(G.KSTORY && G.KSTORY.won(id)), camp = id => !!((G.SAVE.data.camp || {})[id] || {}).n;
  function extra() { if (W.ph !== 1) return; const sq = (k, y) => { for (let j = 0; j < 3; j++) mkUnit(k, BASE.x + 74 + j * 22, y + j * 20, { ord: W.ord, xt: 1, cd: 20 + j * 20 }); }; if (held('mo')) sq('spear', BASE.y - 34); if (held('mn')) sq('bow', BASE.y + 26); }
  const extraSay = () => [held('mo') && G.LN('157_hubwar.45'), held('mn') && G.LN('157_hubwar.46'), held('mo') && held('mn') && G.LN('157_hubwar.47'), camp('c2') && G.LN('157_hubwar.48'), camp('c4') && G.LN('157_hubwar.49')].filter(Boolean).flat();
  function deploy(k) { if (!W.on) return; const n = W.units.filter(u => u.def === undefined && !u.xt && u.hp > 0).length; if (n >= 12) return G.UI.toast('出擊的兵已經滿了（最多 12 名）');
    if (W.rice < COST[k]) return G.UI.toast('兵糧不夠'); W.rice -= COST[k]; for (let j = 0; j < 3 && n + j < 12; j++) mkUnit(k, BASE.x + 60 + j * 20, BASE.y - 20 + j * 22, { ord: W.ord, cd: 20 + j * 20 });
    G.UI.toast('出兵：' + UN()[k].n + '一隊'); }
  function setOrd(o) { if (o === 's' && S7().south) return G.UI.toast('南方本陣已經攻下了'); if (o === 'e' && S7().east) return G.UI.toast('東方妖穴已經攻下了');
    W.ord = o; for (const u of W.units) if (u.def === undefined) { u.ord = o; u.ri = 0; } G.UI.toast(o === 'hold' ? '出擊的兵：守本陣' : o === 's' ? '出擊的兵：進攻南方本陣' : '出擊的兵：進攻東方妖穴'); }
  function targetFor(u) { const home = u.ord === 'hold' || u.def !== undefined, cx = home ? u.hx : u.x, cy = home ? u.hy : u.y, R = home ? 280 : 230; let best = null, bd = 1e9;
    for (const e of G.E) { if (!e.hw7 || e.hwObj || !live(e) || e.delay > 0) continue; const d = Math.hypot(e.x - cx, (e.y - cy) * 1.4); if (d < R && d < bd) { bd = d; best = e; } }
    if (best || home) return best; const f = u.ord, near = Math.hypot(u.x - FORT[f].core[0], u.y - FORT[f].core[1]) < 170;
    if (near) for (const o of W.objs) if (o.fort === f && live(o) && !(o.inv && o.inv())) { const d = dist(o, u); if (d < bd) { bd = d; best = o; } } return best; }
  function stepUnits() {
    for (const u of W.units) { u.t++; if (u.fl > 0) u.fl--; if (u.alpha < 1 && u.hp > 0) u.alpha = Math.min(1, u.alpha + 0.06);
      if (u.st === 'dead') { u.alpha = Math.max(0, 1 - u.t / 50); continue; } if (u.st === 'hurt') { if (u.t > 14) { u.st = 'walk'; u.t = 0; } continue; }
      const U = u.U; if (!u.tg || !live(u.tg) || G.t % 20 === (u.ph | 0) % 20) u.tg = targetFor(u);
      const e = u.tg, rg = U.rg, reach = e ? (rg ? U.reach : U.reach + G.bodyX(e) + (e.hwObj ? 20 : 0)) : 0;
      if (u.st === 'walk') { u.cd--;
        if (!e) { let hx = u.hx, hy = u.hy; if (u.def === undefined && u.ord === 'hold') { const i = W.units.indexOf(u) % 12; hx = 440 + (i % 4) * 26; hy = 575 + Math.floor(i / 4) * 34; }
          else if (u.def === undefined) { const R = ROUTE[u.ord].slice().reverse(); if (!u.ri) { let bi = 0, bd = 1e9; R.forEach((q, i) => { const d = Math.hypot(q[0] - u.x, q[1] - u.y); if (d < bd) { bd = d; bi = i; } }); u.ri = bi + 1; }
            const q = R[Math.min(u.ri - 1, R.length - 1)]; hx = q[0] + ((u.ph | 0) % 3 - 1) * 22; hy = q[1] + ((u.ph | 0) % 2 ? 14 : -10); if (Math.hypot(hx - u.x, hy - u.y) < 24 && u.ri < R.length) u.ri++; }
          if (!(G.troopWalk ? G.troopWalk(u, hx, hy, U.sp) : 0)) u.face = u.def !== undefined ? 1 : u.face; continue; }   /* r3.299.0：走位自然化 */
        const dx = e.x - u.x, dy = e.y - u.y, dd = Math.hypot(dx, dy * 1.4); if (Math.abs(dx) > 3) u.face = Math.sign(dx);
        if (dd <= reach && Math.abs(dy) < (rg ? 400 : 30 + G.bodyX(e) * 0.3)) { u.mv = 0; if (u.cd <= 0) { u.st = 'atk'; u.t = 0; u.hit = false; const r = rec(u, 'attack'); u.atkMs = r ? Math.max(500, A.dur(r)) * (G.enemyUnit(u.U.u) && G.enemyUnit(u.U.u).v2 ? 1 : 1.25) : 1000;   /* r3.298.0：新圖照原速播 */ } }
        else { u.mv = 1; G.tryMove(u, Math.abs(dx) > reach * 0.7 ? Math.sign(dx) * U.sp * (u.spk || 1) : 0, Math.abs(dy) > 5 ? Math.sign(dy) * U.sp * (u.spk || 1) * 0.6 : 0); } }
      else if (u.st === 'atk') { const ms = u.t * TK;
        if (!u.hit && ms >= u.atkMs * (rg ? sT(u.U.u, 0.45) : 0.45)) { u.hit = true; if (e && live(e)) { if (rg) tracer(...sxy(u.U.u, u, 1), e.x, e.y - HH() * 0.5 * S(e.y), u.k === 'gun' ? 'gun' : 'arrow', 0); else G.FX.push({ k: 'dust', x: e.x, y: e.y, t: 0, life: 10 });
            G.damageOni(e, 1, false, false, opt(e, U.atk * 1.15, u.face)); } }
        if (ms >= u.atkMs) { u.st = 'walk'; u.t = 0; u.cd = u.k === 'gun' ? 120 : u.k === 'bow' ? 70 : 46; } } }
    if (G.t % 120 === 0) W.units = W.units.filter(u => u.hp > 0 || u.alpha > 0);
    if (W.resp) W.resp = W.resp.filter(r => { if (W.t < r.t) return true; const [k, x, y] = DEFS[r.i]; mkUnit(k, BASE.x - 60, y, { def: r.i, hx: x, hy: y }); return false; }); }
  function rec(u, n) { const un = G.enemyUnit(u.U.u); if (!un) return null; const X = un.act; return n === 'attack' ? X.attack || X.atk : n === 'hurt' ? X.hit || X.hurt : n === 'dead' ? X.death || X.fall || X.hit : X.walk || X.idle; }
  function drawUnit(u) { const un = G.enemyUnit(u.U.u); if (!un) return; const s = S(u.y), base = HH() * s / (un.vm || un.refE || 140); let r = rec(u, 'walk'), fr; if (!r) return;
    if (u.st === 'atk') { const q = rec(u, 'attack'); if (q) { r = q; fr = A.frameAt(q, u.t * TK, u.atkMs); } } else if (u.st === 'hurt') { const q = rec(u, 'hurt'); if (q) { r = q; fr = A.frameAt(q, u.t * TK); } } else if (u.st === 'dead') { const q = rec(u, 'dead'); if (q) { r = q; fr = A.frameAt(q, u.t * TK); } }
    if (!fr) { const id = !u.mv && un.act.idle; if (id) { r = un.act.idle; fr = A.frameAt(r, G.t * TK + u.ph); } else fr = u.mv ? A.frameAt(r, G.t * TK + u.ph) : r.f[0]; }   /* r3.298.0：站著播待機 */
    if (u.hp > 0 && VX()) VX().draw2(ctx, 'fx_ally_circle', 0, u.x, u.y, 0.3, { sy: 0.32, a: 0.55 * u.alpha });
    A.draw(un, fr, u.x, u.y, base * (r.k || 1), u.face < 0, u.alpha);
    if (u.hp > 0 && u.hp < u.hpMax) { const w = 26 * s, y = u.y - HH() * s - 4; ctx.fillStyle = 'rgba(10,8,12,.7)'; ctx.fillRect(u.x - w / 2 - 1, y - 1, w + 2, 4); ctx.fillStyle = '#5aa0e8'; ctx.fillRect(u.x - w / 2, y, w * u.hp / u.hpMax, 2); } }
  const sxy = (type, o, ratio) => { const q = G.shotXY && G.shotXY(type, o.x, o.y, o.face, ratio); return q || [o.x, o.y - HH() * 0.55 * S(o.y)]; };   /* r3.298.1：放箭點／槍口 */
  const sT = (type, def) => { const u = G.enemyUnit(type); return u && u.shot ? u.shot.t : def; };
  HW.tracer = (...a) => tracer(...a);
  function tracer(x0, y0, x1, y1, k, col) { if (!VX() || !VX().custom) return; const life = k === 'gun' ? 7 : k === 'orb' ? 22 : 12;
    VX().custom((o, g) => { const a = 1 - o.t / o.life, p = Math.min(1, o.t / (life * 0.7)), x = x0 + (x1 - x0) * p, y = y0 + (y1 - y0) * p - (k === 'arrow' ? Math.sin(p * Math.PI) * 22 : 0); g.save();
      if (k === 'gun') { g.strokeStyle = 'rgba(255,200,120,' + 0.8 * a + ')'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x, y); g.stroke(); }
      else if (k === 'orb') { g.globalCompositeOperation = 'lighter'; const c = col || '120,200,255'; g.fillStyle = 'rgba(' + c + ',' + 0.35 * a + ')'; g.beginPath(); g.arc(x, y, 11, 0, 6.283); g.fill(); g.fillStyle = 'rgba(255,255,255,' + 0.8 * a + ')'; g.beginPath(); g.arc(x, y, 4, 0, 6.283); g.fill(); }
      else { g.strokeStyle = 'rgba(250,240,220,' + a + ')'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - Math.sign(x1 - x0) * 14, y); g.lineTo(x, y); g.stroke(); }
      g.restore(); }, life, 'o'); }

  /* ======================= 五、玄符（南方頭目） ======================= */
  function bossLines() { const k = DN('c9_s_bounty'), tide = Q.choice ? Q.choice('c10_tide') : null;
    return [...G.LN('157_hubwar.50'),
      ...(k ? G.LN('157_hubwar.52')
        : G.LN('157_hubwar.53')),
      ...(tide === 'refuse' ? G.LN('157_hubwar.54')
        : G.LN('157_hubwar.55')),
      ...G.LN('157_hubwar.51')]; }
  function spawnBoss() { const c = FORT.s.core; Q.load(['kuroonmyo'].concat(FOES.oni)).then(() => { if (!W.on) return; const e = G.spawnOni(c[0], c[1] - 50, 0, lv() + 3, 'kuroonmyo'); if (!e) return;
      Object.assign(e, { hw7: 1, hwBoss: 1, boss: true, elite: '玄符', kz: 1 }); e.hp = e.hpMax = Math.round(e.hpMax * 26); e.atk = Math.round(e.atk * 1.6); e.ratio *= 1.2; e.sumT = 480; e.boltT = 240; e.pilT = 420; W.boss = e;
      G.UI.banner('玄符', '黑符的雙胞胎哥哥'); }); }
  function bossStep(e) { if (!live(e)) return; const half = e.hp < e.hpMax * 0.5;
    if (--e.sumT <= 0) { e.sumT = half ? 780 : 1200; for (let i = 0; i < (half ? 4 : 3); i++) { const t = FOES.oni[(W.t / 60 + i) % 3 | 0], q = G.spawnOni(e.x + [-70, 70, -130, 130][i], e.y + 20, 20, lv(), t); if (q) Object.assign(q, { hw7: 1, kz: 1, route: 's', ri: 1 }); }
      G.FX.push({ k: 'dust', x: e.x, y: e.y, t: 0, life: 24 }); G.NUMS.push({ x: e.x, y: e.y - 110, v: '召鬼', t: 0 }); }
    if (--e.boltT <= 0 && H.hp > 0) { e.boltT = half ? 200 : 280; const a0 = Math.atan2((H.y - e.y) * 1.4, H.x - e.x); for (const da of [-0.25, 0, 0.25]) W.bolts.push({ x: e.x, y: e.y - 40, vx: Math.cos(a0 + da) * 4.2, vy: Math.sin(a0 + da) * 4.2 / 1.4, life: 120, atk: e.atk * 0.7 }); }
    if (--e.pilT <= 0 && H.hp > 0) { e.pilT = half ? 360 : 520; W.warns.push({ x: H.x, y: H.y, t: 0, fire: 60, r: 58, atk: e.atk * 1.15 }); } }
  function hazards() { for (const b of W.bolts) { b.x += b.vx; b.y += b.vy; b.life--; if (H.hp > 0 && Math.hypot(b.x - H.x, (b.y + 40 - H.y) * 1.4) < 26) { G.hurtHero(b.atk, b.x); b.life = 0; } } W.bolts = W.bolts.filter(b => b.life > 0 && SC.walkable(b.x, b.y + 40));
    for (const w of W.warns) { w.t++; if (w.t === w.fire) { SC.shake = 5; if (H.hp > 0 && Math.hypot(H.x - w.x, (H.y - w.y) * 1.4) < w.r) G.hurtHero(w.atk, w.x); } } W.warns = W.warns.filter(w => w.t < w.fire + 24); }

  /* ======================= 六、東面援軍 ======================= */
  const ALLY = G.DATA['157_hubwar'].ALLY;
  const VH = {};
  function vh(u, D) { const k = D.pre; if (VH[k]) return VH[k]; const r = u.act[D.pre + 'idle' + D.suf]; if (!r) return 200; const L = r.f.map(f => f[5]).sort((p, q) => p - q); return (VH[k] = L[L.length >> 1]); }
  function addAlly(id, x, y) { const D = ALLY[id]; A.load && Promise.resolve(A.load(D.key)).catch(() => 0); const a = { hwA: 1, id, D, x, y, face: -1, clip: 'idle', ft: 0, cd: 60 + Math.random() * 60, name: id === 'kama1' ? '鎌鼬' : id === 'kappa' ? '河童大將' : '' };   /* 講話的人用同名，避免對話時另外生一個 */ G.NPC.push(a); W.allies.push(a); return a; }
  function addAmbAlly(u, x, y, name, kind) { const a = { amb: null, kind, x, y, cd: 90 + Math.random() * 90 }; W.allies.push(a); HW.add(u, x, y, name).then(n => { if (!n) return; a.amb = n; n.hwAlly = 1; n.face = -1; }); return a; }
  function aFx(key, name, x, y, s, life) { const u = A.get(key), r = u && u.act[name]; if (!r) return; W.fx.push({ key, r, x, y, s, t: 0, life: life || r.f.length * 4 }); }
  function nearFoe(x, y, R) { let best = null, bd = R; for (const e of G.E) { if (!(e.hw7 || e.hwq) || !live(e) || e.delay > 0 || (e.hwObj && e.inv && e.inv())) continue; const d = Math.hypot(e.x - x, (e.y - y) * 1.4) - (e.hwObj ? 120 : 0); if (d < bd) { bd = d; best = e; } } return best; }
  function stepAllies() { const k = HH();
    for (const a of W.allies) { if (a.cd > 0) a.cd--;
      if (a.kind) { const n = a.amb; if (!n || a.cd > 0 || !G.NPC.includes(n)) continue; const e = nearFoe(n.x, n.y, 420); if (!e) continue; a.cd = 180;   /* 狐火／鬼族的刀 */
        if (a.kind === 'fox') { tracer(n.x, n.y - k * S(n.y) * 0.8, e.x, e.y - k * S(e.y) * 0.5, 'orb', '140,210,255'); G.STORY.later(14, () => { if (live(e)) G.damageOni(e, 1, false, false, opt(e, e.hwObj ? 0.08 : e.bb || e.boss ? 0.02 : 0.4, Math.sign(e.x - n.x) || 1)); }); }
        else if (Math.hypot(e.x - n.x, e.y - n.y) < 90) { G.damageOni(e, 1, true, false, opt(e, 0.6, Math.sign(e.x - n.x) || 1)); G.FX.push({ k: 'dust', x: e.x, y: e.y, t: 0, life: 14 }); } else { a.cd = 10; n.x += Math.sign(e.x - n.x) * 1.6; n.y += Math.sign(e.y - n.y) * 0.8; n.walking = true; } continue; }
      const D = a.D, u = A.get(D.key); a.ft++; if (!u) continue; if (a.busy > 0 && --a.busy === 0) { a.clip = 'idle'; a.ft = 0; }
      if (D.heal) { const L = [H].concat((G.PARTY && G.PARTY.list || []).filter(p => p.hp > 0 && p.st !== 'down')); if (!(a.busy > 0)) { const tx = H.x + 70, ty = H.y + 16, dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy);
          if (d > 30) { a.x += dx / d * 2.4; a.y += dy / d * 2.4; a.face = dx > 0 ? 1 : -1; a.clip = D.run; } else a.clip = 'idle'; }
        if (a.cd <= 0 && L.some(q => q.hp < q.hpMax) && Math.hypot(a.x - H.x, a.y - H.y) < 120) { a.cd = D.cd; a.busy = 40; a.clip = 'heal'; a.ft = 0; aFx(D.key, D.fx, H.x, H.y, 1, 40);
          for (const q of L) { const v = Math.round(q.hpMax * 0.06); q.hp = Math.min(q.hpMax, q.hp + v); } for (const q of W.units) if (q.hp > 0 && Math.hypot(q.x - H.x, q.y - H.y) < 160) q.hp = Math.min(q.hpMax, q.hp + q.hpMax * 0.2); } continue; }
      if (a.busy > 0) continue; const e = nearFoe(a.x, a.y, 520); if (!e) { a.clip = 'idle'; continue; }
      const side = a.x < e.x ? -1 : 1, tx = e.x + side * k * S(e.y) * (e.hwObj ? 1.0 : 0.6), ty = e.y + 8, dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy);
      if (d > 6) { const sp = k * S(a.y) * 0.06; a.x += dx / d * Math.min(d, sp); a.y += dy / d * Math.min(d, sp); a.face = dx > 0 ? 1 : -1; if (a.clip !== D.run) { a.clip = D.run; a.ft = 0; } continue; }
      a.face = -side; if (a.cd > 0) { if (a.clip !== 'idle') { a.clip = 'idle'; a.ft = 0; } continue; }
      a.cd = D.cd; a.busy = 32; a.clip = D.atk; a.ft = 0; aFx(D.key, D.fx, e.x, e.y, 1.05, 32); const R = k * S(e.y) * D.r, ex = e.x, ey = e.y;
      const hit = () => { for (const q of G.E) if ((q.hw7 || q.hwq) && live(q) && Math.hypot(q.x - ex, (q.y - ey) * 1.6) < R + (q.hwObj ? 60 : 0)) G.damageOni(q, 1, true, false, opt(q, q.hwObj ? D.m * 0.25 : q.bb || q.boss ? D.m * 0.05 : D.m, -side));   /* 援軍打頭目只算一點（主角才是主力） */ };
      if (D.hits) for (let i = 0; i < D.hits; i++) G.STORY.later(4 + i * 9, hit); else hit(); SC.shake = Math.max(SC.shake || 0, 3); } }
  function clipOf(u, a) { const D = a.D; return u.act[D.pre + a.clip + D.suf] || u.act[D.pre + D.run + D.suf] || u.act[D.pre + 'idle' + D.suf]; }
  function drawAlly(a) { const u = A.get(a.D.key); if (!u) return; const r = clipOf(u, a); if (!r) return; const f = r.f[Math.floor(a.ft / 4) % r.f.length], s = S(a.y), sc = HH() * s * a.D.sz / vh(u, a.D);
    if (G.shE) G.shE(ctx, a.x, a.y, HH() * s * 0.22, HH() * s * 0.06, null, 0.3);
    A.draw(u, f, a.x, a.y, sc, a.face * a.D.nat < 0, 1); }

  /* ======================= 七、每格 ======================= */
  function step() { if (!W.on) return; if (SC.id !== ID) { reset(); safeOn(); return; } if (HW.sc || G.DLG.active()) return; W.t++;
    if (W.t % 60 === 0) { W.rice += 2; for (const q of [H].concat((G.PARTY && G.PARTY.list) || []).concat(W.units)) if (q && q.hp > 0 && Math.hypot(q.x - BRZ.x, (q.y - BRZ.y) * 1.4) < 110) { q.hp = Math.min(q.hpMax, q.hp + q.hpMax * 0.02); if (q === H && G.t % 120 === 0) G.NUMS.push({ x: H.x, y: H.y - 80, v: '篝火', t: 0, col: '#ffb070' }); } }
    for (const e of G.E) if (e.hw7 && !e.hwObj && e.st === 'dead' && !e._rc) { e._rc = 1; W.rice += e.elite ? 20 : 5; }
    const s = S7(); if (!s.south && !W.sOff && --W.sp.s <= 0) { W.sp.s = 680; spawnSquad('s'); } if (!s.east && --W.sp.e <= 0) { W.sp.e = W.ph < 2 ? 1020 : 680; spawnSquad('e'); }
    /* 東方妖穴每掉 25%：噴出一波（2 精英＋4 隻） */ const ce0 = W.ph === 2 && W.objs.find(o => o.hwObj === 'core' && o.fort === 'e'); if (ce0 && live(ce0)) { const q = Math.floor((1 - ce0.hp / ce0.hpMax) * 4); if (q > (W.eq || 0) && q < 4) { W.eq = q; spawnSquad('e', { n: 6, el: 2, force: 1 }); G.UI.banner('妖穴噴出了黑霧', '裂口在吐出更多東西'); SC.shake = 8; } }
    stepUnits(); stepAllies(); hazards(); if (W.boss) bossStep(W.boss); if (W.bflash > 0) W.bflash--;
    /* 南方核心倒下 → 玄符 */
    const cs = W.objs.find(o => o.hwObj === 'core' && o.fort === 's'); if (cs && cs.st === 'dead' && !W.boss && !W.bossDone && !W.bossT) { W.bossT = 1; W.sOff = 1; G.DLG.start(bossLines(), spawnBoss); }
    if (W.boss && !live(W.boss) && !W.fail) { W.res = 'win'; W.boss = null; W.bossDone = 1; W.bolts = []; W.warns = []; G.STORY.later(50, () => G.DLG.start(bossEnd(), () => { capture('s'); const d = W.done; W.done = null; end(false); d && d(); })); }
    const ce = W.objs.find(o => o.hwObj === 'core' && o.fort === 'e'); if (ce && ce.st === 'dead' && !W.eT && !W.fail) { W.eT = 1; W.res = 'win'; G.STORY.later(40, () => W.res === 'win' && G.DLG.start(eastEnd(), () => { capture('e'); const d = W.done; W.done = null; end(true); d && d(); })); }
    if (W.dur <= 0 && !W.fail && !W.res) { W.fail = 1; W.res = 'fail'; const again = W.again; end(true); G.DLG.start(G.LN('157_hubwar.56'), () => { H.x = 180; H.y = 612; H.face = 1; again && G.STORY.later(30, again); }); } }
  function end(keepAllies) { W.on = false; G.E = G.E.filter(e => !e.hw7); W.units = []; W.objs = []; W.bolts = []; W.warns = []; W.boss = null; if (!keepAllies) { for (const a of W.allies) if (a.amb && G.AMB) G.AMB.remove(a.amb); G.NPC = G.NPC.filter(n => !n.hwA); W.allies = []; } safeOn(); }
  function start(ph, done, again, keepA) { reset(keepA); W.on = true; W.ph = ph; W.done = done; W.again = again; W.rice = ph === 2 ? 360 : 300 + (camp('c2') ? 200 : 0); W.eq = 0; W.sq = 0; W.dur = 100; W.t = 0; W.sp = { s: 360, e: ph === 2 ? 240 : 900 }; W.sOff = 0; W.bossT = 0; W.bossDone = 0; W.eT = 0; W.fail = 0; W.res = 0; W.resp = []; W.ord = 'hold';
    safeOff(); Q.load(['yaribushi', 'ashiyumi', 'ashigun', 'yomigun'].concat(ph === 1 ? FOES.s : FOES.e)).then(() => { if (!W.on) return; defenders(); extra(); forts(); }); }

  /* ======================= 八、畫面 ======================= */
  (function hook() { if (!(G.OCC && G.OCC.add && G.drawFx && G.PARTY && G.PARTY.tap && G.drawNpc && G.drawOni)) return G.WAIT(hook, 40);
    const oa0 = G.OCC.add; G.OCC.add = function (L) { oa0.call(this, L); if (W.on && SC.id === ID) for (const u of W.units) if (u.alpha > 0) L.push({ y: u.y, oc: { hwU: u } }); };
    const od0 = G.OCC.draw; G.OCC.draw = function (o) { if (o && o.hwU) { try { drawUnit(o.hwU); } catch (x) { console.warn('hw7u', x); } return; } return od0.call(this, o); };
    const dn0 = G.drawNpc; G.drawNpc = function (n) { if (n && n.hwA) { try { drawAlly(n); } catch (x) { console.warn('hw7a', x); } return; } return dn0.apply(this, arguments); };
    const do0 = G.drawOni; G.drawOni = function (e) { if (e && e.hwObj) return e.odraw ? e.odraw(e) : drawObj(e); if (e && e.hwBoss && e.st !== 'dead') { const s = S(e.y), r = HH() * s * 0.9, pu = 0.5 + 0.25 * Math.sin(G.t * 0.09);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(e.x, e.y, r * 0.1, e.x, e.y, r * 1.2); g.addColorStop(0, `rgba(140,50,200,${0.5 * pu})`); g.addColorStop(1, 'rgba(60,10,90,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(e.x, e.y, r * 1.2, r * 0.42, 0, 0, 6.283); ctx.fill();
        /* r3.196.0：拿掉紫色實線橢圓，只留柔光 */ ctx.restore(); }
      return do0.apply(this, arguments); };
    const fx0 = G.drawFx; G.drawFx = function () { const r = fx0.apply(this, arguments); try { if (SC.id === ID) drawFx(); } catch (x) { console.warn('hw7fx', x); } return r; };
    const tp0 = G.PARTY.tap; G.PARTY.tap = function (p) { if (W.on && SC.id === ID && !G.DLG.active()) for (let i = W.bt.length - 1; i >= 0; i--) { const b = W.bt[i]; if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { b.f(); return true; } } return tp0.call(this, p); }; })();
  function drawObj(e) { if (e.st === 'dead' && e.hwObj === 'abatis') { VX() && VX().draw2(ctx, 'war_abatis', 2, e.x, e.y, 1.0, { a: 0.6 }); return; } if (e.st === 'dead') return;
    if (e.hwObj === 'abatis') { VX() && VX().draw2(ctx, 'war_abatis', e.hp < e.hpMax * 0.5 ? 1 : 0, e.x, e.y, 1.0); if (e.flash > 0 && VX()) { ctx.save(); ctx.globalAlpha = 0.3; VX().draw2(ctx, 'war_abatis', 0, e.x, e.y, 1.0, { add: 1 }); ctx.restore(); } }
    const w = e.hwObj === 'core' ? 70 : 40, y = e.y + (e.hwObj === 'core' ? -HH() * S(e.y) * 1.25 : 10), inv = e.inv && e.inv();
    if (e.hwObj === 'core' || e.hp < e.hpMax) { ctx.fillStyle = 'rgba(10,8,12,.75)'; ctx.fillRect(e.x - w / 2 - 1, y - 1, w + 2, 6); ctx.fillStyle = inv ? '#7a6a8a' : '#e0705a'; ctx.fillRect(e.x - w / 2, y, w * Math.max(0, e.hp) / e.hpMax, 4); } }
  function drawFx() { for (let i = W.fx.length - 1; i >= 0; i--) { const q = W.fx[i]; q.t++; if (q.t > q.life) { W.fx.splice(i, 1); continue; } const u = A.get(q.key); if (!u) continue;
      const f = q.r.f[Math.min(q.r.f.length - 1, Math.floor(q.t / q.life * q.r.f.length))], s = S(q.y), sz = HH() * s * q.s * 1.25 / vh(u, q.key === 'b_kappa' ? ALLY.kappa : ALLY.kama1), al = Math.min(1, (q.life - q.t) / 8);
      A.draw(u, f, q.x, q.y, sz, false, al); ctx.save(); ctx.globalCompositeOperation = 'lighter'; A.draw(u, f, q.x, q.y, sz, false, al * 0.5); ctx.restore(); }
    for (const b of W.bolts) { ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(Math.atan2(b.vy, b.vx)); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(150,70,220,.45)'; ctx.fillRect(-12, -7, 24, 14); ctx.restore();
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(Math.atan2(b.vy, b.vx)); ctx.fillStyle = '#2a1a30'; ctx.fillRect(-8, -4, 16, 8); ctx.fillStyle = '#c8a0ff'; ctx.fillRect(-5, -1, 10, 2); ctx.restore(); }
    for (const w of W.warns) { const s = S(w.y), p = Math.min(1, w.t / w.fire); ctx.save();
      if (w.t < w.fire) { ctx.strokeStyle = `rgba(190,90,255,${0.5 + 0.4 * p})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(w.x, w.y, w.r, w.r * 0.36, 0, 0, 6.283); ctx.stroke(); ctx.fillStyle = `rgba(120,40,170,${0.25 * p})`; ctx.beginPath(); ctx.ellipse(w.x, w.y, w.r * p, w.r * 0.36 * p, 0, 0, 6.283); ctx.fill(); }
      else { const a = 1 - (w.t - w.fire) / 24, h = HH() * s * 2.2; const g = ctx.createLinearGradient(0, w.y - h, 0, w.y); g.addColorStop(0, 'rgba(60,10,90,0)'); g.addColorStop(1, `rgba(170,80,255,${0.75 * a})`); ctx.fillStyle = g; ctx.globalCompositeOperation = 'lighter'; ctx.fillRect(w.x - w.r * 0.55, w.y - h, w.r * 1.1, h); }
      ctx.restore(); } }
  /* HUD：上方本陣耐久＋兵糧；左側出兵／指令 */
  const ud0 = G.UI.draw; G.UI.draw = function () { ud0.apply(this, arguments); if (!W.on || SC.id !== ID || HW.sc) return; try { hud(); } catch (x) { console.warn('hw7hud', x); } };
  function btn(x, y, w, h, label, sub, f, on, off) { const SU = G.SUMI; ctx.save(); if (off) ctx.globalAlpha *= .5; if (on) SU.one('red', x - 3, y, w + 6, h, 9); else { ctx.fillStyle = 'rgba(255,240,208,.09)'; G.rr(x, y + 1, w, h - 2, 4); ctx.fill(); }
    SU.fit(label, sub ? x + 8 : x + w / 2, y + h / 2 + 1, sub ? w * .55 : w - 4, 13, SU.COL.txt, sub ? 'left' : 'center'); if (sub) G.txt(sub, x + w - 8, y + h / 2 + 1, 12, SU.COL.gold, 'right', G.FONT_S, 900); ctx.restore(); W.bt.push({ x, y, w, h, f }); }
  function hud() { W.bt = []; const SU = G.SUMI; SU.task({ n: '本陣', r: '兵糧 ' + Math.floor(W.rice), v: Math.max(0, W.dur) / 100, col: W.bflash > 0 ? '#FF8A6A' : W.dur > 35 ? '#7FD36B' : null });
    const sl = (G.SAFE && G.SAFE.l) || 0, w = 100, L = ['spear', 'bow', 'gun'].filter(k => UN()[k]), hOf = h => 22 + L.length * (h + 4) + 20 + h + 8, end = G.LH - 6 - G.SAFE.b, y1 = (SU.bot || G.LH * 0.3) + 10; let h = 28, x = 14 + sl, y = y1; while (h > 23 && y + hOf(h) > end) h--;   /* 排在夥伴列下面；放不下先壓扁按鈕，再放不下就移到夥伴列右邊 */
    if (y + hOf(h) > end) { h = 28; x = 160 * G.FS() + sl; y = Math.min(Math.max(G.LH * 0.3, SU.low() + 10), end - hOf(h)); } const H0 = hOf(h);
    SU.block(x - 10, y - 8, w + 20, H0 + 10); G.txt('出兵', x, y + 9, 13, SU.COL.gold, 'left', G.FONT_S, 900); G.txt('3 人一隊', x + w, y + 9, 11, SU.COL.sub, 'right', G.FONT_S, 700); y += 22;
    for (const k of L) { btn(x, y, w, h, UN()[k].n.replace('足輕', ''), String(COST[k]), () => deploy(k), false, W.rice < COST[k]); y += h + 4; }
    G.txt('指令', x, y + 9, 13, SU.COL.gold, 'left', G.FONT_S, 900); y += 20; const s = S7(), ow = (w - 6) / 3;
    btn(x, y, ow, h, '守', null, () => setOrd('hold'), W.ord === 'hold'); btn(x + ow + 3, y, ow, h, '攻南', null, () => setOrd('s'), W.ord === 's', s.south); btn(x + (ow + 3) * 2, y, ow, h, '攻東', null, () => setOrd('e'), W.ord === 'e', s.east); }

  /* ======================= 九、劇情 ======================= */
  const bossEnd = () => { const k = DN('c9_s_bounty'), tide = Q.choice ? Q.choice('c10_tide') : null;
    return [...G.LN('157_hubwar.57'),
      k ? say('kurofu', '……弟弟。哥哥……還是沒替你打贏。') : say('kurofu', '……黑符，別回來。這座城……不是我們的。'),
      ...G.LN('157_hubwar.58'),
      ...(tide === 'refuse' ? G.LN('157_hubwar.60') : []),
      ...G.LN('157_hubwar.59')]; };
  const eastEnd = () => G.LN('157_hubwar.61');
  function w7a(q, done) { G.DLG.start([
      ...G.LN('157_hubwar.62'), ...P('ibaraki', '茨木', '（看著東邊的黑霧）……東邊那個洞，連鬼族都不想靠近。'),
      ...G.LN('157_hubwar.63')], done); }
  function w7b(q, done) { if (S7().south) return done(); const go = () => start(1, done, () => w7b(q, done));
    if (F().hw7b_intro) return go(); G.DLG.start([
      ...G.LN('157_hubwar.64'), ...extraSay(), ...G.LN('157_hubwar.65'), say('magoroku', '南方的本陣前面有' + (camp('c4') ? '兩' : '三') + '座拒馬。不先打壞，碰不到他們的幕。'),
      ...G.LN('157_hubwar.66'), act(() => { F().hw7b_intro = 1; G.SAVE.markDirty(); })], go); }
  function w7c(q, done) { if (S7().east) return done(); const go = () => { start(2, done, () => w7c(q, done)); placeAllies(); };
    if (F().hw7c_intro) return go(); reset(); W.on = false; H.x = 1000; H.y = 430; H.face = 1; G.CAMLOOK = { x: 1400, y: 540 };
    const ld = ['b_kama', 'b_kappa'].map(k => Promise.resolve(A.load && A.load(k)).catch(() => 0)); let k1, k2, k3, kp;
    Promise.all(ld).then(() => { k1 = addAlly('kama1', 1650, 540); k2 = addAlly('kama2', 1660, 590); k3 = addAlly('kama3', 1650, 640); for (const a of [k1, k2, k3]) a.clip = 'run';
      HW.run([{ wait: 30 }, { say: G.LN('157_hubwar.67') },
        { wait: 90, tick: t => { for (const [a, x, y] of [[k1, 1430, 560], [k2, 1480, 610], [k3, 1530, 650]]) { const dx = x - a.x, dy = y - a.y, d = Math.hypot(dx, dy); if (d > 3) { a.x += dx / d * 3.2; a.y += dy / d * 3.2; a.face = -1; a.ft++; } else a.clip = 'idle'; } } },
        { say: G.LN('157_hubwar.68'), fn: () => { k2.clip = 'storm'; k2.ft = 0; aFx('b_kama', 'kama_storm_cuts', 1420, 600, 1.1, 34); } },
        { wait: 40, fn: () => { kp = addAlly('kappa', 1300, 700); kp.clip = 'idle'; aFx('b_kappa', 'kappataisho_water_splash', 1300, 700, 1.2, 36); }, tick: t => { if (kp) { kp.y = 700 - Math.min(40, t) * 1.2; } } },
        { say: () => G.LN('157_hubwar.69') },
        { wait: 60, fn: () => { addAmbAlly('n_t_fox_elder', 1600, 600, '狐族長者', 'fox'); addAmbAlly('n_sagitsune', 1630, 650, '砂狐', 'fox'); if (F().oniFriend) addAmbAlly('n_t_oni_veteran', 1560, 700, '鬼鍛冶權六', 'oni'); } },
        { say: () => [...G.LN('157_hubwar.70'),
          ...(F().foxFriend ? G.LN('157_hubwar.72') : []), ...(F().kappaFriend ? G.LN('157_hubwar.73') : []),
          ...(F().oniFriend ? G.LN('157_hubwar.74') : []),
          ...(!F().foxFriend && !F().kappaFriend && !F().oniFriend ? G.LN('157_hubwar.75') : []),
          ...P('ibaraki', '茨木', '（看著妖怪們擺開陣勢）……人和妖，站在同一條街上。三百年了，我第一次看到。'), ...G.LN('157_hubwar.71'), act(() => { F().hw7c_intro = 1; G.SAVE.markDirty(); })] }
      ], () => { G.CAMLOOK = null; start(2, done, () => w7c(q, done), true); }); }); }
  function placeAllies() { if (W.allies.length) return; Promise.all(['b_kama', 'b_kappa'].map(k => Promise.resolve(A.load && A.load(k)).catch(() => 0))).then(() => { if (!W.on || W.allies.length) return;
      addAlly('kama1', 1430, 560); addAlly('kama2', 1480, 610); addAlly('kama3', 1530, 650); addAlly('kappa', 1300, 660); addAmbAlly('n_t_fox_elder', 1600, 600, '狐族長者', 'fox'); addAmbAlly('n_sagitsune', 1630, 650, '砂狐', 'fox'); if (F().oniFriend) addAmbAlly('n_t_oni_veteran', 1560, 700, '鬼鍛冶權六', 'oni'); }); }

  /* ======================= 十、任務登錄與掛鉤 ======================= */
  const T = (map, text, run, o) => Object.assign({ t: 'fn', map, text, run }, o || {});
  Q.add({ id: 'hw7', ch: 11, main: true, postBoss: true, after: 'c11_after', title: '城內爭奪', desc: '後山的門關上了。城北那一道，現在餓了。', reward: { exp: 900, gold: 700 },
    steps: [T(ID, '回兩岸城西口的本陣', w7a), T(ID, '攻下南方道摩軍本陣', w7b, { skip: () => !!S7().south }), T(ID, '和援軍一起攻下東方妖穴', w7c, { skip: () => !!S7().east })] });
  const st0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st0(); try { step(); } catch (e) { console.warn('hw7', e); } };
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { if (W.on || W.allies.length) { reset(); } en0(id); if (id === ID) HW.forts7(); };
  /* 戰火～奪回前：軍奉行不進城（他和孫六用同一張圖） */
  if (G.AMB) { const aa0 = G.AMB.add; G.AMB.add = function (u, x, y, o) { if (o && o.kzb && SC.id === ID) { const p = HW.phase(); if (p === 'sealed' || p === 'w6' || p === 'base' || p === 'battle') return Promise.resolve(null); } return aa0.apply(this, arguments); }; }
  /* 世界事件：戰火～奪回前不在兩岸城發生（城裡已是戰場） */
  (function hkEV() { if (!G.EV || !G.EV.world) return G.WAIT(hkEV, 60); const w0 = G.EV.world; G.EV.world = function () { const w = w0.apply(this, arguments), p = HW.phase();
      if (w && w.map === ID && !w.done && (p === 'sealed' || p === 'w6' || p === 'base' || p === 'battle')) { w.done = 1; w.until = Math.min(w.until || 0, Date.now() + 120000); } return w; }; })();
  HW.W7 = { start, deploy, setOrd, capture, w7a, w7b, w7c, reset, addAlly, addAmbAlly, aFx, stepAllies, drawFx, W };
})();
} catch (e) { console.error('157_hubwar 原158段', e); }

/* ===== r3.560 合併：原 159_hubwar3.js 全文（逐字搬入；本來就緊鄰載入，順序不變。原檔移到 js/_off 保留） ===== */
try {
(function () {
  const HW = G.HW, Q = G.QST, SC = G.SC, H = G.H, A = G.ANIM, ctx = G.ctx, HUB = G.HUB; if (!HW || !HW.W7 || !Q || !Q.add) return;
  const F = G.FN.flags, say = G.FN.say, nar = G.FN.nar, act = G.FN.act;
  const DN = G.FN.isDone, HH = G.FN.hh, S = G.FN.depth, ID = 'hub_city';
  const inP = id => !!(G.PARTY && G.PARTY.list && G.PARTY.list.some(m => m.id === id)), P = (id, who, t) => inP(id) ? [say(who, t)] : [];
  const 雪 = t => say('xue', t);
  const W7 = HW.W7, live = G.FN.alive;

  /* ======================= 一、W8 狀態與場地 ======================= */
  const W8 = HW.w8 = { zone: false, fight: false, boss: null, read: 0, shadows: [], shout: null, dawn: 0, lastW: -2 };
  const ZR = [612, 238, 1000, 642];   /* 城門前廣場：四個路口被妖氣牆封住 */
  const wk0 = SC.walkable.bind(SC), rm0 = SC.room.bind(SC), inZ = (x, y) => x >= ZR[0] && x <= ZR[2] && y >= ZR[1] && y <= ZR[3];
  SC.walkable = function (x, y) { if (W8.zone && SC.id === ID && !inZ(x, y)) return false; return wk0(x, y); };
  SC.room = function (x, y) { if (W8.zone && SC.id === ID && !inZ(x, y)) return 0; return rm0(x, y); };
  function safeOff() { const d = SC.def; if (!d._hwS) d._hwS = { safe: d.safe, town: d.town }; d.safe = false; d.town = false; if (W8.lv0 === undefined) { W8.lv0 = d.lv; d.lv = Math.max(d.lv || 1, (G.RPG.d().lv || 1) - 1); } if (G.AMB) { G.AMB.bubs = []; G.AMB.chatT = 99999; } }
  function safeOn() { const d = SC.def; if (d && d._hwS) { d.safe = d._hwS.safe; d.town = d._hwS.town; delete d._hwS; } if (d && W8.lv0 !== undefined) { d.lv = W8.lv0; W8.lv0 = undefined; } if (G.AMB) G.AMB.chatT = 400; }
  function stopAll() { if (W8.shadows.length) { G.CAMLOOK = null; shRm(); } W8.gOn = 0; W8.zone = false; W8.fight = false; W8.boss = null; W8.shadows = []; W8.shout = null; HW.fight = null; G.E = G.E.filter(e => !e.hwq && !e.hw8); safeOn(); }
  const shout = (who, text) => { W8.shout = { who: G.ID.who({ who }), text, t: 200 }; };
  const loadAllies = () => Promise.all(['b_kama', 'b_kappa'].map(k => Promise.resolve(A.load && A.load(k)).catch(() => 0)));
  function allies(at) { const W = W7.W, [x, y] = at; if (W.allies.length) { W.allies.forEach((a, i) => { const o = a.amb || a; if (!o) return; o.x = x + (i % 2 ? 1 : -1) * (80 + i * 22); o.y = y + (i % 3 - 1) * 26; }); return; }
    W7.addAlly('kama1', x - 90, y - 30); W7.addAlly('kama2', x - 120, y + 10); W7.addAlly('kama3', x - 60, y + 30); W7.addAlly('kappa', x + 110, y + 10);
    W7.addAmbAlly('n_t_fox_elder', x + 150, y - 30, '狐族長者', 'fox'); W7.addAmbAlly('n_sagitsune', x + 180, y + 20, '砂狐', 'fox'); }

  /* ======================= 二、W8 劇情 ======================= */
  function w8a(q, done) { H.x = 260; H.y = 620; H.face = 1; loadAllies().then(() => { allies([460, 610]);
    G.DLG.start([...G.LN('157_hubwar.76'),
      Q.xue && Q.xue() >= 6 ? 雪('可是我不怕。你在旁邊。') : 雪('……我會站在你後面。這一次，我不躲。'), ...P('ibaraki', '茨木', '（把拳頭握得喀喀響）大禍津日神是吧。……三百年前欠的帳，今天先討一點利息。'), ...P('shion', '汐音', '（看著城裡的運河）河在城裡繞了一整圈才出海。……今晚，我想讓它乾乾淨淨地流出去。'),
      ...G.LN('157_hubwar.77')], done); }); }
  /* 八道浪、共 97 隻（原本五道、27 隻，同時最多 6 隻）。出現的地方：城門、左右兩條巷子；每道分 2～3 批，場上最多 13 隻 */
  const Z8 = { g: [690, 296, 910, 344], l: [624, 400, 690, 560], r: [915, 400, 988, 560], b: [700, 600, 900, 634] };
  const WAVES = [{ t: ['shikome', 'shikome', 'ushioni', 'gaki'], n: 10, batch: 2, gap: 260, zones: [Z8.g], hpK: 1.15, atkK: 1.1, lv: 1 },
    { t: ['kasha', 'kasha', 'nue'], n: 12, batch: 2, gap: 300, zones: [Z8.l, Z8.g], hpK: 1.2, atkK: 1.15, lv: 1 },
    { t: ['hannya', 'yomigun', 'yomigun', 'hannya'], n: 12, batch: 3, gap: 280, zones: [Z8.g, Z8.g, Z8.r], hpK: 1.25, atkK: 1.15, lv: 2 },
    { t: ['ushioni', 'nue', 'kasha', 'shikome'], n: 12, batch: 3, gap: 260, zones: [Z8.r, Z8.r, Z8.g], hpK: 1.25, atkK: 1.2, lv: 2, els: [['牛鬼・巷口', 'ushioni', 4]], elSub: '從右邊的巷子撞出來了' },
    { t: ['yomigun', 'skelgun', 'yomigun', 'shikome'], n: 14, batch: 3, gap: 260, zones: [Z8.l, Z8.r], hpK: 1.3, atkK: 1.2, lv: 2 },
    { t: ['nue', 'hannya', 'kasha', 'ushioni'], n: 12, batch: 2, gap: 320, zones: [Z8.b, Z8.g], hpK: 1.35, atkK: 1.2, lv: 3, els: [['鵺・雷鳴', 'nue', 4], ['火車・城火', 'kasha', 4]], elSub: '後面也來了' },
    { t: ['hannya', 'yomigun', 'ushioni', 'gaki', 'shikome'], n: 15, batch: 3, gap: 260, zones: [Z8.g, Z8.l, Z8.r], hpK: 1.4, atkK: 1.25, lv: 3 },
    { t: ['yomigun', 'hannya'], n: 10, batch: 2, gap: 420, zones: [Z8.l, Z8.r], hpK: 1.4, atkK: 1.25, lv: 4, els: [['赤般若', 'akahannya', 5], ['赤般若', 'akahannya', 5]], elSub: '門前的守衛' }];
  const CRY = [['kamaitachi', '左邊！'], ['kappa_general', '火車怕水！讓開——'], ['magoroku', '弓組，射般若的面！'], ['kagetsuna', '城門右邊的巷子！它們從井裡出來了！'], ['toma', '隊長，兩邊都有！'], ['magoroku', '後面！護住小雪姑娘！'], ['kamaitachi', '還有這麼多啊……風，再吹一次！'], ['xue', '門……在發抖。它怕了！']];
  function w8b(q, done) { const go = () => { stopAll(); H.x = 800; H.y = 560; H.face = -1; W8.zone = true; W8.fight = true; W8.done = done; W8.lastW = -2; safeOff();
      Q.load(['ushioni', 'shikome', 'nue', 'kasha', 'hannya', 'yomigun', 'akahannya', 'gaki', 'skelgun']); loadAllies().then(() => allies([800, 600]));
      HW.startFight2({ map: ID, title: '奪回兩岸城', sub: '城門前的八道浪', label: '第', cap: 9, from: [[800, 300], [700, 330], [900, 330]], waves: WAVES.map(w => Object.assign({}, w)),
        onWin: () => G.DLG.start(faceLines(), startBoss) }); };
    G.DLG.start(G.LN('157_hubwar.78'), go); }
  /* 每波：援軍喊話；第 2 波河童大將噴水 */
  function waveTick() { const f = HW.fight; if (!f || !W8.fight || SC.id !== ID) return; if (f.w === W8.lastW || f.w < 0) return; W8.lastW = f.w; const c = CRY[f.w]; if (c) G.STORY.later(100, () => shout(c[0], c[1]));
    if (f.w === 1) G.STORY.later(300, () => { const L = G.E.filter(e => e.hwq && e.type === 'kasha' && live(e)); for (const e of L) { e.stun = Math.max(e.stun || 0, 180); W7.aFx('b_kappa', 'kappataisho_water_jet', e.x, e.y, 1, 40); } if (L.length) G.NUMS.push({ x: H.x, y: H.y - 90, v: '火車熄火', t: 0 }); }); }
  const faceLines = () => G.LN('157_hubwar.79');
  function startBoss() { const B = G.BOSS; if (!B || !B.load) return winBoss(); Promise.resolve(B.load('omagatsuhi')).then(() => { if (SC.id !== ID || !W8.fight) return;
      const enc = B.start('omagatsuhi', { x: 800, y: 380, lv: Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1)) + 2, sub: '三百年前的影子', onWin: winBoss }); if (!enc) return winBoss();
      enc.name = '大禍津日神・幻影'; const e = enc.units[0]; e.alpha = 0.72; e.hp = e.hpMax = Math.round(e.hpMax * 1.5); e.atk = Math.round(e.atk * 1.3); W8.gate = 0; W8.gOn = 0; e.hwPh = 1; e.hwq = 1; enc.v.H2 = -1e12; W8.boss = e; W8.enc = enc;   /* 不轉真身（第二段門檻設到碰不到） */
      G.UI.banner('大禍津日神・幻影', '三百年前的影子，不會累'); }, () => winBoss()); }
  /* 50%：屋頂上的黑影＝沒救到的人；文也念名字驅散 */
  const SHD = [[652, 372], [688, 430], [650, 492], [948, 372], [912, 430], [950, 492], [748, 318], [872, 318]];   /* 廣場兩側的屋簷下、城門階前 */
  const NAMES = ['茂作', '阿春', '清吉', '小六', '阿鶴', '源三', '彌助', '阿文'];
  /* r3.793.0：黑影改用城裡居民的真人剪影（原本畫的是頭＋鐘形色塊） */
  const SHU = ['n_t_human_carrier', 'n_t_human_townswoman', 'n_t_human_elder', 'n_t_human_guard', 'n_t_human_townswoman', 'n_t_human_carrier', 'n_t_human_clerk', 'n_t_human_elder'];
  const shRm = () => { const L = W8.shadows.map(o => o.n).filter(Boolean); if (!L.length) return; G.NPC = G.NPC.filter(n => !L.includes(n)); if (G.AMB) G.AMB.list = G.AMB.list.filter(n => !L.includes(n)); };
  function readNames() { W8.shadows = SHD.map(([x, y], i) => { const o = { x, y, a: 0, go: 0, n: null }; HW.add(SHU[i], x, y, '', { shade: 0.001, face: x < 800 ? 1 : -1 }).then(n => { if (n) { if (W8.shadows.includes(o)) o.n = n; else { G.NPC = G.NPC.filter(q => q !== n); if (G.AMB) G.AMB.list = G.AMB.list.filter(q => q !== n); } } }); return o; }); G.CAMLOOK = { x: 800, y: 430 };   /* 鏡頭拉遠：看得到兩側的黑影 */ const pop = () => { const s = W8.shadows.find(o => !o.go); if (s) s.go = 1; };
    G.DLG.start([...G.LN('157_hubwar.80'),
      ...NAMES.flatMap(n => [say('fumiya', n + '——'), act(pop)]), ...G.LN('157_hubwar.81')], () => { shRm(); W8.shadows = []; G.CAMLOOK = null; }); }
  function winBoss() { const done = W8.done; W8.done = null; W8.fight = false; W8.boss = null; HW.fight = null;
    G.DLG.start([...G.LN('157_hubwar.82'), act(() => { W8.zone = false; W8.dawn = 1; for (const n of HW.props) if (n.hwF === 'n' && n.hwimg) n.hwimg = n.hwimg.replace('_on', '_off'); }),
      ...G.LN('157_hubwar.83'), ...P('shion', '汐音', '（聽著遠處的水聲）……運河又在流了，往海那邊。娘，城回來了。'), ...G.LN('157_hubwar.84')],
      () => { stopAll(); W7.reset(); done && done(); HUB.travel(0, '三天後。', [], ID); }); }
  function w8step() { if (SC.id !== ID) { if (W8.fight || W8.zone) stopAll(); return; } if (!W8.fight) return; waveTick(); if (!HW.sc && !G.DLG.active()) W7.stepAllies();
    if (W8.shout && --W8.shout.t <= 0) W8.shout = null;
    const e = W8.boss; if (e) { if (e.st !== 'dead' && e.hp <= e.hpMax * 0.04 && !G.DLG.active()) { e.hp = 0; e.st = 'dead'; e.t = 0; e.mv = null; }   /* 第一段原本打不死（墊血）：見底就倒下 */
      if (!W8.read && live(e) && e.hp <= e.hpMax * 0.5 && !G.DLG.active()) { W8.read = 1; readNames(); }
      for (const [k, pc] of [[1, 0.75], [2, 0.25]]) if ((W8.gate || 0) < k && live(e) && e.hp <= e.hpMax * pc && !G.DLG.active()) { W8.gate = k; e.hp = Math.max(e.hp, e.hpMax * pc); gateOn(k); }
      if (W8.gOn) { e.inv = 3; e.hwGate = 1; W8.gT++; if (W8.gT > 90 && !G.E.some(q => q.hwG && live(q))) { if (W8.gW < 3) { W8.gW++; W8.gT = 0; spawnGate(W8.gate, W8.gW); shout('文也', '又來了……還有！'); } else { W8.gOn = 0; e.hwGate = 0; G.UI.banner('影子散了', '幻影的本體露出來了'); } } } } }
  /* 75%／25%：幻影把自己藏進影子裡，召出一波強妖；打完才打得到本體 */
  function gateOn(k) { W8.gOn = 1; W8.gT = 0; W8.gW = 1; spawnGate(k, 1);
    G.UI.banner(k === 1 ? '幻影沉進影子裡' : '幻影最後的影子', '打倒召出的妖怪，才打得到本體'); shout(k === 1 ? '孫六' : '小雪', k === 1 ? '它躲起來了！先清掉身邊那些！' : '最後一次了……它在怕！'); }
  function spawnGate(k, w) { const lv = Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1) - 1) + 1, L = k === 1 ? ['ushioni', 'nue', 'kasha', 'hannya'] : ['akahannya', 'ushioni', 'nue', 'hannya'];
    Q.load(L).then(() => { if (!W8.fight) return; [[720, 330], [880, 330], [660, 450], [940, 450], [700, 560], [900, 560]].forEach(([x, y], i) => { const e = G.spawnOni(x, y, 20 + i * 12, lv, L[i % L.length]); if (!e) return; e.hwq = 1; e.hwG = 1; e.hp = e.hpMax = Math.round(e.hpMax * 1.3); e.atk = Math.round(e.atk * 1.15); if (i < 2) { e.hp = e.hpMax = Math.round(e.hpMax * 4); e.atk = Math.round(e.atk * 1.35); e.ratio *= 1.12; e.elite = '影之精英'; } }); }); }   /* 每段三波 */

  /* ======================= 三、重建（hw9）與妖怪頭目搬家 ======================= */
  function w9(q, done) { F().hw_reloc = 1; G.SAVE.markDirty(); spawnRes(); H.x = 812; H.y = 560;
    G.DLG.start([...G.LN('157_hubwar.85') /* r3.302.0：改成清理期——鷹架、店家回城移到全破後的「兩岸城復興」 */,
      ...(DN('c9_s_cat') ? G.LN('157_hubwar.87') : []), ...G.LN('157_hubwar.86'),
      act(() => G.UI.banner('兩岸城　開始清理', '鍛冶、傳送役在城裡；其他店家暫時留在神社'))], done); }
  /* 搬進城的妖怪頭目（與 58_forge 妖怪村住民同格式：n.anim／hx） */
  const RES = [['鎌鼬長兄', 'b_kama', 'kama1_idle_left3q', -1, 1.1, [1500, 560], ['屋頂綁好了。風一吹，瓦片就不會掉。', '這座城的風，比山裡亂。……可是不討厭。', '弟弟們又去偷晒的柿子了。']],
    ['鎌鼬次兄', 'b_kama', 'kama2_idle_left3q', -1, 1.0, [1560, 600], ['巡城的路線，我記好了。', '……風玉要是回來了，城裡的風會更安靜。']],
    ['鎌鼬三弟', 'b_kama', 'kama3_idle_left3q', -1, 0.95, [1470, 620], ['受傷的人，來找我塗藥。', '城裡的飯糰，也很好吃。']],
    ['河童大將', 'b_kappa', 'kappataisho_idle_right3q', 1, 1.1, [1395, 760], ['運河的淤泥，今天清到這裡。', '要不要來比一場相撲？碼頭這裡夠寬。', '黃瓜……城裡的黃瓜比較貴。']]];
  const RESN = RES.map(r => r[0]), LIVE = [];
  function spawnRes() { if (SC.id !== ID || LIVE.length) return; for (const [n, key, ci, nat, hk, p, lines] of RES) { let [x, y] = p; const q = SC.snap && SC.snap(x, y, 'open', 160); if (q) [x, y] = q;
      const o = { anim: key, hk, nat, name: n, x, y, hx: x, hy: y, face: nat, t: 0, lines, hwRes: 1 }; G.NPC.push(o); LIVE.push(o);
      Promise.resolve(A.load(key)).then(u => { u = u || A.get(key); if (!u || SC.id !== ID) return; o.u = u; o.clip = u.act[ci]; }, () => 0); } }
  function resStep() { if (SC.id !== ID) return; for (const o of LIVE) { if (!o.u) continue; o.t++; if (o.say && --o.sayT <= 0) o.say = null; if (!o.say && Math.random() < 0.0015) { o.say = o.lines[Math.floor(Math.random() * o.lines.length)]; o.sayT = 220; } } }
  const ud0 = G.UI.draw; G.UI.draw = function () { ud0.apply(this, arguments); try { hud(); } catch (x) { console.warn('hw8hud', x); } };
  function hud() { if (SC.id !== ID) return;
    for (const o of LIVE) { if (!o.say || !o.u || G.DLG.active() || !G.NPC.includes(o)) continue; const s = S(o.y), p = SC.overPt(o, HH() * s * o.hk * 1.35); if (p.x < 0 || p.x > G.LW || p.y < 0) continue;
      G.SUMI.bub(p.x, p.y, o.say, { a: o.sayT / 20, keep: 1 }); }
    const sh = W8.shout; if (sh && !G.DLG.active()) { ctx.save(); ctx.globalAlpha = Math.min(1, sh.t / 20); G.SUMI.note(sh.who + '：' + sh.text); ctx.restore(); } }
  /* 妖怪村：搬走的頭目不在村裡；「頭目失控」抽到他們 → 從兩岸城趕過來 */
  G.HWR = { moved: n => !!F().hw_reloc && RESN.includes(n),
    visitor(r) { if (!this.moved(r[0])) return null; const R = RES.find(x => x[0] === r[0]); if (!R) return null; const [n, key, ci, nat, hk] = R, x = H.x + 140, y = H.y;
      const o = { anim: key, hk, nat, name: n, x, y, hx: x, hy: y, face: -1, t: 0, lines: [], hwVis: 1 }; G.NPC.push(o); Promise.resolve(A.load(key)).then(u => { u = u || A.get(key); if (u) { o.u = u; o.clip = u.act[ci]; } }, () => 0);
      G.NUMS.push({ x, y: y - 90, v: n + '從兩岸城趕來了', t: 0 }); return o; } };

  /* ======================= 四、支線：河下游的孩子（鬼女） ======================= */
  Q.add({ id: 'hw_kijo', ch: 12, title: '河下游的孩子', desc: '鬼女的孩子被黑水捲走了。天亮了，該去找了。', reward: { exp: 900, gold: 800 },
    giver: { map: 'W_R01_01', at: 'east_arrival', dx: -120, u: null, name: '鬼女', need: () => DN('hw9') && !!F().kijo_met, lines: () => [...G.LN('hw_kijo.1'),
      ...P('ibaraki', '茨木', '我說過的話，我會做到。'), ...G.LN('hw_kijo.2')] },
    steps: [{ t: 'talk', map: 'W_R02_06', at: 'center', u: 'n_t_kappa_mentor', name: '河童長者', pid: 'kappa_elder', text: '在共岸河灣打聽', lines: G.LN('hw_kijo.3') },
      { t: 'talk', map: 'T_higashimura', at: 'center', u: 'n_p_gohei', name: '五平', pid: 'gohei', text: '到東村打聽', lines: G.LN('hw_kijo.4') },
      { t: 'talk', map: 'W_R10_01', at: 'center', u: 'n_migiwae', name: '汀江', pid: 'migiwae', text: '到泊岸漁港找孩子', lines: G.LN('hw_kijo.5') },
      { t: 'kill', map: 'W_R01_01', at: 'east_arrival', n: 6, foes: ['yomigun', 'skel'], text: '護送孩子回水車村' },
      { t: 'talk', map: 'W_R01_01', at: 'east_arrival', dx: -120, u: null, name: '鬼女', text: '把孩子交還給鬼女', lines: () => [...G.LN('hw_kijo.6'),
        act(() => { F().kijo_guard = 1; F().oniFriend = 1; G.SAVE.markDirty(); G.UI.banner('鬼族友好 +1', '鬼女一家從此守著水車村的山路'); })] }],
    after2: { map: 'W_R01_01', at: 'east_arrival', dx: -150, u: null, name: '鬼女', lines: () => [say('kijo', ['山路很安靜。今天沒有東西下來。', '孩子在學磨刀了。……跟你們人類的孩子一起。', '你又要出門了？路上小心。', '（孩子在旁邊數石頭）……七十一、七十二……他說是小太教的。', '那件小衣服，我洗乾淨收起來了。……留著，提醒自己。', '河還是往下流。可是我現在知道，往上走的路了。'][Math.floor(Math.random() * 6)])] } });

  /* ======================= 五、任務登錄與掛鉤 ======================= */
  const T = (map, text, run, o) => Object.assign({ t: 'fn', map, text, run }, o || {});
  Q.add({ id: 'hw8', ch: 11, main: true, postBoss: true, after: 'hw7', title: '奪回兩岸城', desc: '城北的門，是最後一個。', reward: { exp: 1200, gold: 900 },
    steps: [T(ID, '深夜，回本陣和大家會合', w8a), T(ID, '打開城門前的妖穴，奪回兩岸城', w8b)] });
  Q.add({ id: 'hw9', ch: 11, main: true, postBoss: true, silent: true, after: 'hw8', title: '重建', desc: '三天後的兩岸城。', reward: { exp: 400 }, steps: [T(ID, '看看重建中的兩岸城', w9)] });
  const st0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st0(); try { w8step(); resStep(); } catch (e) { console.warn('hw8', e); } };
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { stopAll(); W8.read = 0; W8.dawn = 0; LIVE.length = 0; en0(id);
    if (id === ID && F().hw_reloc) spawnRes();
    if (id === 'T_yokai' && F().hw_reloc) G.STORY.later(5, () => { G.NPC = G.NPC.filter(n => !(n.anim && n.hx !== undefined && RESN.includes(n.name))); }); };   /* 妖怪村：搬走的頭目不在 */
  /* 黑影、天亮、妖氣牆（廣場四周） */
  const dw0 = G.drawWorld; G.drawWorld = function () { dw0.apply(this, arguments); if (SC.id !== ID) return; try { over(); } catch (x) { console.warn('hw8d', x); } };
  function over() { const c = ctx, wm = G.IMG.hw_wall_miasma;
    if (W8.zone && wm) { c.save(); c.globalAlpha = 0.55 + 0.1 * Math.sin(G.t * 0.05);
      HW.wallV(c, wm, ZR[0] - 10, 520, 660, 46, 70); HW.wallV(c, wm, ZR[2] + 10, 300, 660, 46, 70); HW.wallH(c, wm, ZR[0] - 10, ZR[2] + 10, ZR[3] + 22, 80); c.restore(); }
    for (const s of W8.shadows) { if (s.go) s.a = Math.max(0, s.a - 0.025); else s.a = Math.min(1, s.a + 0.03); if (s.n) s.n.shade = Math.max(0.001, s.a); }   /* 黑影本體由 20_npc 畫（真人剪影），這裡只管淡入淡出 */
    if (W8.dawn > 0) { W8.dawn = Math.min(1.6, W8.dawn + 0.004); const a = Math.max(0, Math.min(1, W8.dawn) * (W8.dawn > 1.2 ? (1.6 - W8.dawn) / 0.4 : 1)), g = c.createLinearGradient(0, 0, 0, G.LH);
      g.addColorStop(0, `rgba(255,190,120,${0.35 * a})`); g.addColorStop(1, 'rgba(255,220,170,0)'); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(0, 0, G.LW, G.LH); c.restore(); } }
  /* 幻影：紫色殘影 */
  (function hkD() { if (!G.drawOni) return G.WAIT(hkD, 50); const d0 = G.drawOni; G.drawOni = function (e) { if (e && e.hwPh && e.st !== 'dead') { const s = S(e.y), r = HH() * s * 1.3, pu = (0.5 + 0.3 * Math.sin(G.t * 0.06)) * (e.hwGate ? 2 : 1);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(e.x, e.y, r * 0.1, e.x, e.y, r * 1.3); g.addColorStop(0, `rgba(130,40,190,${0.45 * pu})`); g.addColorStop(1, 'rgba(50,10,80,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(e.x, e.y, r * 1.3, r * 0.45, 0, 0, 6.283); ctx.fill(); ctx.restore(); }
      return d0.apply(this, arguments); }; })();
  setTimeout(() => G.ASSET && G.ASSET.img && G.ASSET.img('hw_wall_miasma', 'a/war/wall_miasma.webp').catch(() => 0), 4500);
  /* ======================= 六、一致性修正（2026-11-27_2045_STORY_AUDIT_v1 A 級） ======================= */
  /* 城被封期間（封鎖～城內爭奪），原本要「回兩岸城找人」的第 10～11 章任務改在神社避難所 */
  const WARP = () => { const p = HW.phase(); return p === 'sealed' || p === 'w6' || p === 'base' || p === 'battle'; };
  /* r3.842.0：河岸町（城封住時也封路）的人同樣改到避難所；地點改寫時座標一起換（原本 map 改不動、at 卻改了，汀江、梢葉會站到兩岸城奇怪的地方） */
  function dyn(o) { if (!o || o._dyn) return; o._dyn = 1; const V = { map: o.map, at: o.at, dx: o.dx, dy: o.dy }, V0 = Object.assign({}, V), W = () => (V.map === ID || V.map === 'T_kawagishi') && WARP();
    for (const k of ['map', 'at', 'dx', 'dy']) Object.defineProperty(o, k, { get: () => (W() ? (k === 'map' ? 'hub_shrine' : V0[k]) : V[k]), set(v) { V[k] = v; }, configurable: true, enumerable: true }); }
  function preLines(o, pre) { if (!o || o._pre) return; o._pre = 1; let v = o.lines; Object.defineProperty(o, 'lines', { get: () => () => { const L = typeof v === 'function' ? v() : (v || []); return WARP() ? [pre].concat(L) : L; }, set(x) { v = x; }, configurable: true, enumerable: true }); }
  function fixes() { const B = Q.by;
    if (B.c10_b_fest) { const s = B.c10_b_fest.steps[0]; dyn(s); preLines(s, nar('（神社的避難所裡，花澄在帳篷之間練舞步。城裡的舞台燒了。）')); }
    for (const id of ['c10_s2_b']) { const q = B[id]; if (!q) continue; dyn(q.giver); dyn(q.after2); q.steps.forEach(dyn); preLines(q.giver, nar('（城被封住了。委託人跟著大家逃到了神社的避難所。）')); }
    if (B.c11_s2_a && B.c11_s2_a.steps[1]) B.c11_s2_a.steps[1].map = 'hub_shrine';   /* 冬乃逃難到神社，不在黃泉石室回報 */
    if (B.c11_m1) B.c11_m1.title = '避難所的夜'; }
  { const bt0 = G.ASSET.boot.bind(G.ASSET); G.ASSET.boot = () => bt0().then(r => { try { fixes(); } catch (e) { console.warn('hwfix', e); } return r; }); }
  HW.W8 = { w8a, w8b, w9, startBoss, readNames, winBoss, stopAll, spawnRes };
})();
} catch (e) { console.error('157_hubwar 原159段', e); }
}));

/* ■ 160_hwside
 * 說明    : 兩岸城重建後的支線（劇本 2026-11-27_2110_HUB_REBUILD_SIDE_v1）：
 *           ・hw_names「門柱上的名字」：13 名陣亡足輕裡，有 3 個人名字下面不知道該刻什麼 → 去水車村、葦穗村、神社找認識他們的人
 *             → 私塾門柱刻字過場；孫六念完名字，把隊長交給冬馬
 *           ・hw_kuro「小黑回家」：柚吉的貓每晚溜出去 → 城東廢屋裡有 3 隻失去主人的小貓；做過「貓又的主人」時貓又現身
 *           ・城中送禮：重建後在兩岸城直接找鎌鼬長兄、河童大將說話、送禮（好感照算；第一次有搬家感言）
 * 依賴    : 53_quest（Q.add）、143_yaff（YAFF.gifts／addAff／GIFT）、159_hubwar3（hwRes 住民、HW.phase）、52_hub（marks）
 */
G.MOD(1490, '160_hwside', (function () {
  'use strict';
  const Q = G.QST, SC = G.SC, HUB = G.HUB, HW = G.HW; if (!Q || !Q.add || !HW) return;
  const F = G.FN.flags, say = G.FN.say, act = G.FN.act;
  const DN = G.FN.isDone, ID = 'hub_city';
  const inP = id => !!(G.PARTY && G.PARTY.list && G.PARTY.list.some(m => m.id === id)), P = (id, who, t) => inP(id) ? [say(who, t)] : [];
  const 蒼 = t => say('soma', t);
  const after9 = () => DN('hw9');

  /* ======================= 一、門柱上的名字 ======================= */
  const FALLEN = ['源三', '茂作', '清吉', '小六', '彌助', '與平', '松吉', '喜三郎', '半次', '伊之助', '辰五郎', '留吉', '才藏'];
  Q.add({ id: 'hw_names', ch: 12, title: '門柱上的名字', desc: '文也要把十三個名字刻上私塾的門柱。每個名字下面，還要刻一句話。', reward: { exp: 900, gold: 600 },
    giver: { map: ID, at: 'center', dx: -220, u: 'n_fumiya', name: '文也', pid: 'fumiya', need: after9, lines: () => G.LN('hw_names.1') },
    steps: [
      { t: 'talk', map: 'W_R01_01', at: 'center', dx: 160, u: 'n_vendor_human', name: '賣糰子的與吉', text: '到水車村，打聽源三', lines: () => [
        ...G.LN('hw_names.2'),
        say('yokichi', Q.choice('c8_feast') !== 'peace' ? '……結果呢？宵禁那陣子，有個鬼族的孩子躲在城裡，他還偷偷塞了一串糰子給人家。我看見的。' : '……結果呢？人鬼夜市那晚，鬼族的孩子擠到他攤子前，他二話不說，塞了一串最大的。我看見的。'), ...G.LN('hw_names.3')] },
      { t: 'talk', map: 'T_higashimura', at: 'center', dx: -140, u: 'n_t_human_carrier', name: '茂作的哥哥', text: '到東村打聽茂作', lines: () => [
        ...G.LN('hw_names.4'),
        ...P('shiro', '白丸', '……記住了。「替怕黑的人點燈」。')] },
      { t: 'talk', map: 'hub_shrine', at: 'center', dx: 180, u: 'n_chogaku', name: '澄岳', pid: 'chogaku', text: '回神社，打聽清吉', lines: () => G.LN('hw_names.5') },
      { t: 'talk', map: ID, at: 'center', dx: -220, u: 'n_fumiya', name: '文也', pid: 'fumiya', text: '回私塾，把三句話告訴文也', lines: () => [
        ...G.LN('hw_names.6'), act(() => { G.UI.banner('私塾的門柱', FALLEN.join('・')); }),
        say('magoroku', FALLEN.slice(0, 7).join('。') + '。'), say('magoroku', FALLEN.slice(7).join('。') + '。'),
        ...G.LN('hw_names.7'),
        act(() => { F().toma_captain = 1; G.SAVE.markDirty(); })] }],
    after2: { map: ID, at: 'center', dx: -220, u: 'n_fumiya', name: '文也', pid: 'fumiya', lines: () => [say('fumiya', ['孩子們上學前，會先摸一下門柱。不知道是誰教的。', '孫六大人的字真的很醜。可是他記得比我還仔細。', '名字刻下去，就不會被奪走了。……我是這麼相信的。'][Math.floor(Math.random() * 3)])] } });

  /* ======================= 二、小黑回家 ======================= */
  Q.add({ id: 'hw_kuro', ch: 12, title: '小黑回家', desc: '柚吉的貓小黑，每天晚上都會溜出去，天亮才回來。', reward: { exp: 700, gold: 400 },
    giver: { map: ID, at: 'center', dx: 260, u: 'n_yuzukichi', name: '柚吉', pid: 'yuzukichi', need: after9, lines: () => G.LN('hw_kuro.1') },
    steps: [
      { t: 'look', map: ID, at: 'east_arrival', dx: -180, label: '城東的廢屋', text: '夜裡，跟著小黑到城東', lines: () => [
        ...G.LN('hw_kuro.2'),
        ...(DN('c9_s_cat') ? G.LN('hw_kuro.4')
          : G.LN('hw_kuro.5')),
        ...G.LN('hw_kuro.3')] },
      { t: 'talk', map: ID, at: 'center', dx: 260, u: 'n_yuzukichi', name: '柚吉', pid: 'yuzukichi', text: '把小貓帶回柚吉家', lines: () => [
        ...G.LN('hw_kuro.6'),
        ...(DN('c9_s_cat') ? G.LN('hw_kuro.7') : []),
        act(() => { F().kuro_home = 1; G.SAVE.markDirty(); })] }],
    after2: { map: ID, at: 'center', dx: 260, u: 'n_yuzukichi', name: '柚吉', pid: 'yuzukichi', lines: () => [say('yuzukichi', ['三隻老德今天都吃完了！小黑都讓牠們先吃。', '婆婆說老德們很吵。可是她每天都偷偷多放一條魚。', '蒼真大人，你要摸摸看嗎？最小的那隻會咬人。'][Math.floor(Math.random() * 3)])] } });

  /* ======================= 三、城中送禮（鎌鼬長兄、河童大將） ======================= */
  const MOVE = { '鎌鼬長兄': G.LN('160_hwside.1'),
    '河童大將': G.LN('160_hwside.2') };
  const IDLE = { '鎌鼬長兄': ['屋頂綁好了。風一吹，瓦片就不會掉。', '弟弟們又去偷晒的柿子了……這次是人家請他們吃的。'], '河童大將': ['今天撈到一個鍋，洗乾淨送給隔壁了。', '城裡的黃瓜比較貴……可是阿常婆婆每天送一條。'] };
  function talkRes(n) { const Y = G.YAFF; if (!Y) return; const k = 'reloc_' + (n === '鎌鼬長兄' ? 'kama' : 'kappa'), first = !F()[k], g = Y.gifts(), have = (g[n] || 0) > 0, lv = Y.lvOf(Y.aff(n));
    const base = first ? MOVE[n].concat([act(() => { F()[k] = 1; G.SAVE.markDirty(); })]) : [say(n, IDLE[n][Math.floor(Math.random() * IDLE[n].length)])];
    G.DLG.start(base.concat([say('', '好感 Lv' + lv + '（' + Y.aff(n) + '）'), { choice: [
      { label: have ? '送禮・' + Y.GIFT[n] + ' ×' + g[n] : '送禮（身上沒有' + Y.GIFT[n] + '）', then: have ? [act(() => { g[n]--; Y.addAff(n, 3); G.SAVE.markDirty(); }), 蒼('這是給你的，' + Y.GIFT[n] + '。'),
        say(n, n === '鎌鼬長兄' ? '……飯糰。城裡的米比山裡的白。三弟一定會很高興。……我也是。' : '黃瓜！你果然懂我！……城裡的黃瓜，貴得要命呢。')]
        : [say(n, n === '鎌鼬長兄' ? '不用帶東西。……來坐就好。' : '沒黃瓜也沒關係！來比相撲！')] },
      { label: '離開', then: [] }] }])); }
  function resMarks() { if (SC.id !== ID || !F().hw_reloc || HW.phase() !== 'retaken' || !HUB.marks) return; if (Q.active('c12_m2')) { HUB.marks = HUB.marks.filter(m => !/^res:/.test(m.id)); return; }   /* 全境動員來請人時，先不出送禮標記（不重疊） */
    for (const o of G.NPC) { if (!o.hwRes || !o.u || !(o.name === '鎌鼬長兄' || o.name === '河童大將')) continue; const id = 'res:' + o.name;
      if (HUB.marks.some(m => m.id === id)) continue; HUB.marks.push({ id, hw: 1, x: o.x, y: o.y, n: o, label: o.name + '・說話／送禮', kind: 'talk', run: () => talkRes(o.name) }); } }
  const st0 = G.STORY.step.bind(G.STORY); let tk = 0; G.STORY.step = function () { st0(); if (++tk % 45 === 0) try { resMarks(); } catch (e) { console.warn('hwside', e); } };
  /* ======================= 四、全境動員：城東的鎌鼬、碼頭的河童大將 ======================= */
  { const q = Q.by.c12_m2; if (q && !q._hw) { q._hw = 1; const sk = () => !F().hw_reloc;
    q.steps.push({ t: 'talk', map: ID, at: 'east_arrival', dx: -110, u: null, name: '鎌鼬三兄弟', text: '到城東請鎌鼬三兄弟助陣', skip: sk, lines: () => [
        ...G.LN('160_hwside.3'),
        ...P('kuzuha', '葛葉', '鎌鼬跟狐族，終於站在同一邊了。……山裡的老傢伙們聽到，大概會嚇一跳。'),
        act(() => { F().kama12 = 1; G.SAVE.markDirty(); G.UI.banner('鎌鼬三兄弟', '決戰時會趕來助陣'); })] });
    q.steps.push({ t: 'talk', map: ID, at: 'east_arrival', dx: -200, dy: 136, u: null, name: '碼頭的河童大將', text: '到運河碼頭請河童大將助陣', skip: sk, lines: () => [
        ...G.LN('160_hwside.4'),
        act(() => { F().kappaGen12 = 1; G.SAVE.markDirty(); })] });
    if (Q.post12) q.steps.push({ t: 'fn', _si: 'n1', map: 'hub_shrine', text: '回神社，分配誰守哪裡', run: Q.post12 }); } }   /* r3.847.0：54_story_c */
}));

/* ■ 198_hubrestore
 * 內容    : ・階段（奪回 hw8 之後才有）：flags.hwr＝0 清理期（戰損圖＋城中帳篷）／1 重建期（鷹架圖）／2 落成（原本白天圖）。
 *           ・清理期：城裡只有孫六、冬馬、文也、景綱，鍛冶（權六）與傳送役（時雨）在城裡營業；藥鋪、雜貨、茶屋留在神社避難所。
 *           ・全破（任一結局）後出現「復興・其一」（孫六：鐵砂、靈布、錢）→ 重建期；
 *             「復興・其二」（權六：鐵砂、勾玉原石、鬼火炭、錢；要先完成任 3 條復興委託）→ 落成。
 *           ・城裡 NPC（孫六、冬馬、文也、梅乃婆婆、柚吉、權六、時雨、蓬庵、景綱）與搬進城的鎌鼬、河童大將，台詞依階段換。
 *           ・復興委託（夥伴、小雪、雪、道摩、封務眾）在第二、三批加入 HWR3.SIDE。
 * 存檔    : flags.hwr（0／1／2）；任務 hwr1、hwr2。
 * 依賴    : 157_hubwar（HW.phase／prop）、147_hubview（HUBV.state）、20_npc（AMB.enter、G.NPCOVR）、53_quest（Q.add、talk 的 need／lack）。
 */
G.MOD(1830, '198_hubrestore', (function () {
  'use strict';
  const HW = G.HW, Q = G.QST, V = G.HUBV, AMB = G.AMB, H = G.H; if (!HW || !Q || !Q.add || !V) return;
  const ID = 'hub_city', F = G.FN.flags, DN = G.FN.isDone;
  const nar = G.FN.nar, act = G.FN.act;
  const retaken = () => HW.phase() === 'retaken';
  const cleared = () => { const f = F(); return !!(f.end || f.ending || f.gameClear); };
  const stage = () => (F().hwr | 0);
  const R3 = G.HWR3 = { SIDE: [], stage, cleared };
  R3.sideDone = () => R3.SIDE.filter(id => DN(id)).length;

  /* ---------- 地圖外觀：清理期＝戰損、重建期＝鷹架、落成＝原本 ---------- */
  const st0 = V.state.bind(V);
  V.state = function () { if (V.force != null) return V.force; if (retaken()) { const s = stage(); return s >= 2 ? (V.dark() ? 'night' : '') : s === 1 ? 'rebuild' : 'ruin'; } return st0(); };

  /* ---------- 人與店：清理期城裡只有守城的人＋鍛冶、傳送；其餘店家在神社 ---------- */
  const CITY0 = { h: ['n_t_human_guard', 'n_toma', 'n_fumiya', 'n_kagetsuna'], s: [['n_t_oni_veteran', 'smith_city'], ['n_t_human_clerk', 'warp_city']], a: [] };
  const SHRINE0 = [['n_hoan', 'med_city'], ['n_suzuo', 'goods_city'], ['n_stall_vendor', 'tea_city']];
  if (AMB && G.NPCD) { const ae0 = AMB.enter; AMB.enter = function (id) { const C = G.NPCD.CAST, keep = C[id]; let tmp = null;
      if (retaken() && stage() < 1) { if (id === ID) tmp = CITY0; else if (id === 'hub_shrine' && keep) tmp = { h: (keep.h || []).concat(['n_umeno', 'n_yuzukichi'].filter(u => !(keep.h || []).includes(u))), s: (keep.s || []).concat(SHRINE0), a: keep.a || [] }; }
      if (tmp) C[id] = tmp; try { return ae0.apply(this, arguments); } finally { if (tmp) C[id] = keep; } }; }
  /* 清理期：城門口的帳篷與火堆 */
  const en0 = G.STORY.onEnter.bind(G.STORY);
  G.STORY.onEnter = function (id) { en0(id); if (id === ID && retaken() && stage() < 1) { HW.prop('camp_shelter', 690, 548, 250); HW.prop('camp_bundles', 820, 600, 150); HW.prop('camp_pot', 950, 566, 170); }
    if (id === ID && retaken()) resLines(); };

  /* ---------- 任務：復興・其一、其二 ---------- */
  const lv = () => (G.RPG.d().lv || 1);
  const COST = { 1: () => ({ iron: 40, cloth: 40, gold: lv() * 300 }), 2: () => ({ iron: 60, jade: 20, ember: 30, gold: lv() * 500 }) };
  const MN = { iron: '鐵砂', cloth: '靈布', jade: '勾玉原石', ember: '鬼火炭', gold: '錢' };
  const have = k => k === 'gold' ? (G.RPG.d().gold || 0) : ((G.RPG.d().mats || {})[k] || 0);
  const enough = c => Object.keys(c).every(k => have(k) >= c[k]);
  const lackTxt = c => Object.keys(c).filter(k => have(k) < c[k]).map(k => MN[k] + ' ' + have(k) + '／' + c[k]).join('、');
  const needTxt = c => Object.keys(c).map(k => MN[k] + ' ' + c[k]).join('、');
  const pay = c => { const d = G.RPG.d(); for (const k in c) { if (k === 'gold') d.gold -= c[k]; else d.mats[k] = (d.mats[k] || 0) - c[k]; } G.SAVE.markDirty(); };
  const toStage = s => { F().hwr = s; G.SAVE.markDirty(); G.SC.trans = { t: 0, to: ID, at: [H.x, H.y] }; };

  Q.add({ id: 'hwr1', ch: 12, title: '復興・其一　瓦礫與鷹架', desc: '仗打完了，城還是燒過的樣子。孫六說，要先清瓦礫、搭鷹架。', reward: { exp: 1200, gold: 0 },
    giver: { map: ID, at: 'center', dx: -120, u: 'n_t_human_guard', name: '巡檢孫六', pid: 'magoroku', need: () => retaken() && cleared() && stage() < 1, lines: () => [
      ...G.LN('hwr1.1'),
      nar('（需要：' + needTxt(COST[1]()) + '）'), ...G.LN('hwr1.2')] },
    steps: [{ t: 'talk', map: ID, at: 'center', dx: -120, u: 'n_t_human_guard', name: '巡檢孫六', pid: 'magoroku', text: '把鐵砂、靈布和錢交給孫六',
      need: () => enough(COST[1]()), lack: () => [...G.LN('hwr1.3'), nar('（還缺：' + lackTxt(COST[1]()) + '）')],
      lines: () => [act(() => pay(COST[1]())), ...G.LN('hwr1.4'),
        act(() => { G.UI.banner('兩岸城　重建開始', '店家都回來了。夥伴們也許會想幫忙'); toStage(1); })] }] });

  Q.add({ id: 'hwr2', ch: 12, title: '復興・其二　落成祭', desc: '最後一根樑要用好木頭。上樑的那天，要把幫過忙的人都請來。', reward: { exp: 2400, gold: 0 },
    giver: { map: ID, at: 'center', dx: 80, u: 'n_t_oni_veteran', name: '鬼鍛冶權六', pid: 'gonroku', need: () => retaken() && stage() === 1 && DN('hwr1') && R3.sideDone() >= 3, lines: () => [
      ...G.LN('hwr2.1'),
      nar('（需要：' + needTxt(COST[2]()) + '）'), ...G.LN('hwr2.2')] },
    steps: [{ t: 'talk', map: ID, at: 'center', dx: 80, u: 'n_t_oni_veteran', name: '鬼鍛冶權六', pid: 'gonroku', text: '把上樑用的東西交給權六',
      need: () => enough(COST[2]()), lack: () => [...G.LN('hwr2.3'), nar('（還缺：' + lackTxt(COST[2]()) + '）')],
      lines: () => [act(() => pay(COST[2]())), ...G.LN('hwr2.4'),
        ...(R3.festLines ? R3.festLines() : []),
        ...G.LN('hwr2.5'),
        ...(F().ending === 'true' ? G.LN('hwr2.6') : []),
        act(() => { G.UI.banner('兩岸城　落成', '城回來了'); toStage(2); })] }] });

  /* ---------- NPC 依階段的台詞 ---------- */
  const L = G.DATA['198_hubrestore'].L;
  const KEY = n => { const nm = n && n.name || ''; for (const k in L) if (nm.indexOf(k) >= 0) return k; return null; };
  const prevO = G.NPCOVR;
  G.NPCOVR = function (n, sid) { if (sid === ID && retaken() || (sid === 'hub_shrine' && retaken() && stage() < 1)) { const k = KEY(n); if (k && !n.shop) { const A = L[k][Math.min(2, stage())]; n._hwrI = ((n._hwrI || 0) + 1) % A.length; return [{ who: n.name, text: A[n._hwrI] }]; } }
    return prevO ? prevO(n, sid) : null; };
  /* 搬進城的鎌鼬、河童大將：泡泡台詞依階段 */
  const RESL = { '鎌鼬長兄': [['風幫你們把灰吹走。……吹到別人家，別怪我。', '燒焦的瓦片，掃了三天還沒掃完。'], ['屋頂綁好了。風一吹，瓦片就不會掉。', '弟弟們又去偷晒的柿子了。'], ['這座城的風，比山裡亂。……可是不討厭。', '屋頂上看得到整座城的燈。']],
    '鎌鼬次兄': [['巡城的路線，我記好了。', '夜裡有野狗翻倉庫。我趕走了。'], ['……風玉要是回來了，城裡的風會更安靜。', '鷹架晃的時候，我在下面。'], ['巡城的路線，又多了三條街。']],
    '鎌鼬三弟': [['受傷的人，來找我塗藥。', '燒傷的藥，我做了一大罐。'], ['城裡的飯糰，也很好吃。'], ['藥罐空了。……沒人受傷，罐子才會空。']],
    '河童大將': [['河堵了。……先撈，撈完再說。', '撈到一扇門板。不知道是誰家的。'], ['運河的淤泥，今天清到這裡。', '船回來了三艘！'], ['要不要來比一場相撲？碼頭這裡夠寬。', '黃瓜……城裡的黃瓜比較貴。']] };
  function resLines() { G.STORY.later(30, () => { for (const o of G.NPC) if (o.hwRes && RESL[o.name]) o.lines = RESL[o.name][Math.min(2, stage())]; }); }
}));

/* ■ 199_hwrside
 * 說明    : 兩岸城復興・夥伴委託 8 條（重建期開放；只有加入過的夥伴才出現）。
 *           完成的委託記在 G.HWR3.SIDE，落成祭（hwr2）依完成的委託加夥伴台詞。
 * 依賴    : 198_hubrestore（G.HWR3）、53_quest（Q.add、talk／look／gather／kill）、49_party（PARTY.joined）
 */
G.MOD(1840, '199_hwrside', (function () {
  const R3 = G.HWR3, Q = G.QST, PY = G.PARTY; if (!R3 || !Q || !Q.add || !PY) return;
  const ID = 'hub_city', DN = G.FN.isDone;
  const say = G.FN.say, nar = G.FN.nar;
  const open = pid => () => R3.stage() >= 1 && DN('hwr1') && PY.joined(pid);
  const peace = () => Q.choice && Q.choice('c8_feast') === 'peace';
  const gift = (m) => () => { const d = G.RPG.d(); d.mats = d.mats || {}; for (const k in m) d.mats[k] = (d.mats[k] || 0) + m[k]; G.SAVE.markDirty(); };
  const FEST = {};
  const add = (pid, o, fest) => { R3.SIDE.push(o.id); FEST[o.id] = fest; o.ch = 12; o.reward = o.reward || { exp: 800, gold: 0 };
    o.giver.map = ID; o.giver.need = open(pid); o.steps.forEach(s => { s.map = s.map || ID; }); Q.add(o); };

  /* ---------- 白丸：守夜的門 ---------- */
  const GATEW = (i, foes, dur, text, sub) => ({ t: 'fn', at: [810, 360], text, run: (q, done) => { if (!G.QSTAGE) return done();
    G.QSTAGE.ritual({ map: ID, p: [810, 372], caster: false, guard: 1, dur, hitDmg: 6, foes, maxN: 4, every: 300, elite: i === 1, marks: [], shards: false, inflow: false, aura: false, fin: 'calm', cam: 1.6,
      sigil: 'fx_ally_circle', sigilU: 'x2_boss', sigK: 0.7, sigA: 0.8, tint: '255,220,160', title: text, sub, barLabel: '城門', failTitle: '倉庫又被翻了', doneTitle: i ? '天快亮了' : '小妖退了', voice: 'shiro',
      lines: { start: { who: 'shiro', text: i ? '……又來了。這次是一群。' : '來了。站著，看，有東西來就咬。' }, hit: { who: 'shiro', text: '木樁被撞了！' }, near: '有東西衝向城門了！' } }, done); } });
  add('shiro', { id: 'hwp_shiro', title: '復興・守夜的門', desc: '清理中的倉庫夜裡常被翻。景綱想請白丸守一晚城門。', done: gift({ iron: 10, bone: 10 }),
    giver: { at: [810, 330], u: 'n_kagetsuna', name: '景綱', pid: 'kagetsuna', lines: () => G.LN('hwp_shiro.1') },
    steps: [
      /* r3.796.0：真的守門——小妖、狸衝向頂著門的木樁；上方「城門」安危條與剩餘秒數；第二波狸群裡有一隻帶頭的（356 ritual 守護模式，無施法者） */
      GATEW(0, ['gaki', 'chochin'], 25, '守住城門・第一波', '小妖來翻倉庫了'), GATEW(1, ['banditanuki', 'inugami'], 30, '守住城門・第二波', '一群狸，帶頭的那隻最大'),
      { t: 'talk', at: [810, 330], u: 'n_kagetsuna', name: '景綱', pid: 'kagetsuna', text: '天亮了，回報景綱', lines: () => G.LN('hwp_shiro.2') }] },
    say('shiro', '……新門比舊門重。正好。'));

  /* ---------- 颯：屋頂上的眼睛 ---------- */
  add('hayate', { id: 'hwp_hayate', title: '復興・屋頂上的眼睛', desc: '城裡還有沒回來的人。颯想從高處看清楚。', done: gift({ cloth: 10, jade: 4 }),
    giver: { at: [600, 640], u: 'n_toma', name: '冬馬', pid: 'toma', lines: () => G.LN('hwp_hayate.1') },
    steps: [
      { t: 'gather', text: '在高處架瞭望竿', label: '架瞭望竿', spots: [
        { at: [380, 420], lines: G.LN('hwp_hayate.2') },
        { at: [1180, 420], lines: G.LN('hwp_hayate.3') },
        { at: [820, 300], lines: G.LN('hwp_hayate.4') },
        { at: [260, 700], lines: G.LN('hwp_hayate.5') }] },
      { t: 'talk', at: [300, 600], u: 'n_old_man', name: '老鐵匠・又兵衛', text: '去鍛冶街的廢屋', lines: () => G.LN('hwp_hayate.6') }] },
    say('hayate', '從上面看，城的燈連成一條河。'));

  /* ---------- 葛葉：狐火燈籠 ---------- */
  add('kuzuha', { id: 'hwp_kuzuha', title: '復興・狐火燈籠', desc: '工地晚上沒有燈，搬東西的人常常跌倒。葛葉說她有辦法。', done: gift({ ember: 8, cloth: 6 }),
    giver: { at: [1000, 640], u: 'n_fumiya', name: '文也', pid: 'fumiya', lines: () => G.LN('hwp_kuzuha.1') },
    steps: [
      { t: 'gather', text: '把狐火燈籠掛到工地', label: '掛燈籠', spots: [
        { at: [440, 560], lines: G.LN('hwp_kuzuha.2') },
        { at: [640, 500], lines: G.LN('hwp_kuzuha.3') },
        { at: [980, 520], lines: G.LN('hwp_kuzuha.4') },
        { at: [1160, 640], lines: G.LN('hwp_kuzuha.5') },
        { at: [1300, 560], lines: G.LN('hwp_kuzuha.6') },
        { at: [820, 760], lines: G.LN('hwp_kuzuha.7') }] },
      { t: 'talk', at: [520, 720], u: 'n_yuzukichi', name: '柚吉', pid: 'yuzukichi', text: '最後一盞燈籠', lines: () => G.LN('hwp_kuzuha.8') }] },
    say('kuzuha', '燈不用一直亮。有人等的時候亮就好。'));

  /* ---------- 茨木：鬼的力氣 ---------- */
  add('ibaraki', { id: 'hwp_ibaraki', title: '復興・鬼的力氣', desc: '奉行所的大樑，十個人抬不動。權六說：叫茨木來。', done: gift({ iron: 12, bone: 8 }),
    giver: { at: [900, 560], u: 'n_t_oni_veteran', name: '鬼鍛冶權六', pid: 'gonroku', lines: () => [
      ...G.LN('hwp_ibaraki.1'),
      ...(peace() ? G.LN('hwp_ibaraki.3') : G.LN('hwp_ibaraki.4')),
      ...G.LN('hwp_ibaraki.2')] },
    steps: [
      { t: 'look', at: [880, 604], label: '大樑', text: '和茨木一起抬起大樑', lines: () => [
        ...G.LN('hwp_ibaraki.5'), ...(peace() ? G.LN('hwp_ibaraki.7') : G.LN('hwp_ibaraki.8')),
        ...G.LN('hwp_ibaraki.6'),
        ...(Q.isDone('pt_yorimitsu') ? G.LN('hwp_ibaraki.9') : [])] },   /* r3.712.0 */
      { t: 'talk', at: [700, 700], u: 'n_umeno', name: '梅乃婆婆', pid: 'umeno', text: '梅乃婆婆在叫你們', lines: () => G.LN('hwp_ibaraki.10') }] },
    say('ibaraki', '……茶很燙。可是，不討厭。'));

  /* ---------- 汐音：潮與運河 ---------- */
  add('shion', { id: 'hwp_shion', title: '復興・潮與運河', desc: '運河堵了，船進不來。汐音說要等大潮。', done: gift({ jade: 6, cloth: 6 }),
    giver: { at: [1250, 700], u: 'n_t_human_carrier', name: '船頭・與作', lines: () => G.LN('hwp_shion.1') },
    steps: [
      { t: 'gather', text: '清開水門前的淤塞', label: '清淤', spots: [
        { at: [1340, 620], lines: G.LN('hwp_shion.2') },
        { at: [1460, 700], lines: G.LN('hwp_shion.3') },
        { at: [1380, 800], lines: G.LN('hwp_shion.4') }] },
      { t: 'talk', at: [1395, 740], name: '河童大將', pid: 'kappa_general', text: '大潮那晚，到碼頭找河童大將', lines: () => G.LN('hwp_shion.5') }] },
    say('shion', '潮回來了。船也會回來。'));

  /* ---------- 源賴光（隱藏）：斬鬼者的木刀 ---------- */
  add('yorimitsu', { id: 'hwp_yorimitsu', title: '復興・斬鬼者的木刀', desc: '私塾舊址前，孩子們拿著樹枝揮來揮去。', done: gift({ iron: 8, jade: 4 }),
    giver: { at: [440, 520], u: 'n_p_kinu', name: '阿絹', pid: 'okinu', lines: () => G.LN('hwp_yorimitsu.1') },
    steps: [
      { t: 'talk', at: [900, 560], u: 'n_t_oni_veteran', name: '鬼鍛冶權六', pid: 'gonroku', text: '請權六削木刀', lines: () => G.LN('hwp_yorimitsu.2') },
      { t: 'look', at: [440, 560], label: '私塾舊址', text: '把木刀帶回私塾舊址', lines: () => [
        ...G.LN('hwp_yorimitsu.3'),
        ...(PY.joined('ibaraki') ? G.LN('hwp_yorimitsu.5') : []),
        ...G.LN('hwp_yorimitsu.4')] }] },
    say('yorimitsu', '刀是用來保護的。……對誰都一樣。'));

  /* ---------- 建御雷（隱藏）：落雷之後 ---------- */
  add('takemikazuchi', { id: 'hwp_take', title: '復興・落雷之後', desc: '城裡的樹，在戰火裡都燒斷了。建御雷站在一截焦黑的樹樁前。', done: gift({ jade: 6, ember: 6 }),
    giver: { at: [760, 520], u: 'n_hoan', name: '蓬庵', pid: 'hoan', lines: () => G.LN('hwp_take.1') },
    steps: [
      { t: 'gather', text: '把樹苗種回城裡', label: '種樹苗', spots: [
        { at: [700, 560], lines: G.LN('hwp_take.2') },
        { at: [480, 660], lines: G.LN('hwp_take.3') },
        { at: [1080, 700], lines: G.LN('hwp_take.4') }] },
      { t: 'talk', at: [760, 520], u: 'n_hoan', name: '蓬庵', pid: 'hoan', text: '回報蓬庵', lines: () => G.LN('hwp_take.5') }] },
    say('takemikazuchi', '十年後，這裡會有樹蔭。'));

  /* ---------- 役小角（隱藏）：前鬼與後鬼的工錢 ---------- */
  const meal = () => (G.RPG.d().lv || 1) * 30;
  add('enno', { id: 'hwp_enno', title: '復興・前鬼與後鬼的工錢', desc: '兩個大個子在搬石頭，搬到一半坐在地上不動了。', done: gift({ bone: 10, iron: 6 }),
    giver: { at: [1100, 440], u: 'n_handcart_porter', name: '石工頭・權太', lines: () => G.LN('hwp_enno.1') },
    steps: [
      { t: 'talk', at: [760, 720], u: 'n_stall_vendor', name: '茶食攤', text: '到茶食攤張羅一頓飯',
        need: () => (G.RPG.d().gold || 0) >= meal(), lack: () => [...G.LN('hwp_enno.2'), nar('（需要：錢 ' + meal() + '）')],
        lines: () => [{ do: () => { G.RPG.d().gold -= meal(); G.SAVE.markDirty(); } },
          ...G.LN('hwp_enno.3')] },
      { t: 'talk', at: [1100, 440], u: 'n_handcart_porter', name: '石工頭・權太', text: '把飯送到城牆邊', lines: () => G.LN('hwp_enno.4') }] },
    say('enno', '山裡安靜。城裡吵。……偶爾吵一點也好。'));

  /* ---------- 落成祭：完成的委託各說一句 ---------- */
  const prev = R3.festLines;
  R3.festLines = () => { const out = G.LN('199_hwrside.1');
    for (const id of R3.SIDE) if (DN(id) && FEST[id]) out.push(FEST[id]);
    return out.concat(prev ? prev() : []); };
  R3.FEST = FEST;
}));

/* ■ 200_hwrhide
 * 說明    : 兩岸城復興・小雪（依結局 4 種）、雪（雪的歸來完成）、道摩（沒被寶珠吞掉）＋封務眾三家臣。
 *           家臣任務做完後常駐：玄朔＝兩岸城私塾旁、鐵藏＝兩岸城城門口、朱鷺＝水車村。
 *           道摩被吞掉：沒有任務，落成祭有黑紙鶴。
 * 依賴    : 198_hubrestore（G.HWR3、festLines）、199_hwrside（落成祭串接）、53_quest、12_anim（G.ANIM.load）
 */
G.MOD(1850, '200_hwrhide', (function () {
  const R3 = G.HWR3, Q = G.QST, SC = G.SC; if (!R3 || !Q || !Q.add) return;
  const ID = 'hub_city', F = G.FN.flags, DN = G.FN.isDone;
  const say = G.FN.say, nar = G.FN.nar, 蒼 = t => say('soma', t);
  const open = () => R3.stage() >= 1 && DN('hwr1');
  const endK = () => F().endBreak ? 'break' : (F().ending || '');
  const doma = () => R3.cleared() && !F().domaMajinEnd;
  const gift = m => () => { const d = G.RPG.d(); d.mats = d.mats || {}; for (const k in m) d.mats[k] = (d.mats[k] || 0) + m[k]; G.SAVE.markDirty(); };
  const FEST = {};
  const NG = () => !!(G.SAVE.data && G.SAVE.data.flags && G.SAVE.data.flags.ng2_done), DM = () => NG() ? '道滿' : '道摩';   /* r3.305.1：沒解「雪的歸來」＝還是道摩（原本的半身像、原本的樣子） */
  const add = (o, need, fest, count) => { if (count !== false) R3.SIDE.push(o.id); FEST[o.id] = fest; o.ch = 12; o.reward = o.reward || { exp: 800, gold: 0 };
    if (!('map' in o.giver)) o.giver.map = ID; o.giver.need = () => open() && need(); o.steps.forEach(s => { s.map = s.map || ID; }); Q.add(o); };

  /* ---------- 站著的人（不在一般 NPC 名冊裡的：雪、道滿、封務眾） ---------- */
  const STANDS = [];
  function stand(name, key, hk, x, y, face) { G.NPC = G.NPC.filter(o => o.name !== name); const p = (SC.snap && SC.snap(x, y, 'walk', 160)) || [x, y];
    const o = { anim: key, hk, nat: 1, name, x: p[0], y: p[1], face: face || -1, _hwrS: 1 }; G.NPC.push(o);
    Promise.resolve(G.ANIM.load(key)).then(u => { if (!u || !u.act) return; o.u = u; const ks = Object.keys(u.act); o.clip = u.act.idle || u.act[ks.find(k => /idle/.test(k)) || ks[0]]; }, () => 0); return o; }
  const pos = (map, at) => { if (Array.isArray(at)) return at; const n = (SC.def && SC.def.nodes) || {}; const c = n.center || [836, 700]; return [c[0] + (at || 0), c[1]]; };
  const en0 = G.STORY.onEnter.bind(G.STORY);
  G.STORY.onEnter = function (id) { const r = en0(id); G.STORY.later(45, () => { if (SC.id !== id) return;
      for (const s of STANDS) if (s.map === id && !s.talk && s.when()) { const p = pos(id, s.at); stand(s.name, s.key, s.hk, p[0], p[1], s.face); }   /* 有固定台詞的人＝住在這裡，交給 live() */
    }); return r; };
  /* 住下來的人（道摩、玄朔、鐵藏、朱鷺）：跟其他居民一樣走動、聊天；固定的話和閒聊輪流說 */
  let ti = {};
  const lineOf = (o, talk) => { const d = Math.random() < 0.6 && G.AMB.dayLine ? G.AMB.dayLine(o.n) : null; if (d) return d; const L = talk(); if (!Array.isArray(L) || !L.length) return null; return L[ti[o.name] = ((ti[o.name] || 0) + 1) % L.length]; };
  function live() { const id = SC.id; if (!G.AMB || !G.AMB.dwell || SC.trans || !SC.def) return;
    for (const s of STANDS) { if (!s.talk) continue; const on = s.map === id && s.when(); let o = s._o; if (!on && !(o && o.n)) continue;
      if (!o) { const p = pos(id, s.at); o = s._o = { id: 'hwrs:' + s.name + ':' + s.map, u: s.key, name: s.name, x: p[0], y: p[1], face: s.face, run: () => { const L = lineOf(o, s.talk); if (L) G.DLG.start(L); } }; }
      G.AMB.dwell(o, on); } }
  if (G.AMB && G.AMB.folk) G.AMB.folk(live);
  const sg = () => R3.stage() >= 2 ? 2 : 1;
  const atQ = (qid, n) => () => Q.active(qid) && !DN(qid) && (n == null || (G.SAVE.data.qs[qid] || {}).s === n);

  /* ================= 小雪（依結局） ================= */
  add({ id: 'hwx_true', title: '復興・名字的門牌', desc: '新屋蓋好了，門牌還是空的。小雪說，她想親手寫。', done: gift({ cloth: 8, jade: 4 }),
    giver: { at: [560, 600], u: 'n_xue', name: '小雪', pid: 'xue', lines: () => G.LN('hwx_true.1') },
    steps: [
      { t: 'gather', text: '陪小雪一家一家問名字', label: '問名字', spots: [
        { at: [420, 640], lines: G.LN('hwx_true.2') },
        { at: [700, 720], lines: G.LN('hwx_true.3') },
        { at: [1060, 600], lines: G.LN('hwx_true.4') },
        { at: [1240, 720], lines: G.LN('hwx_true.5') }] },
      { t: 'talk', at: [440, 520], u: 'n_xue', name: '小雪', pid: 'xue', text: '最後一塊門牌', lines: () => [
        ...G.LN('hwx_true.6'),
        { choice: [{ label: '把門牌掛上去', then: G.LN('hwx_true.7') }] }] }] },
    () => endK() === 'true', say('xue', '門牌都掛好了。……每一塊，我都記得是誰家的。'));

  add({ id: 'hwx_break', title: '復興・遠方的信', desc: '文也收到一封信。信封上的字，蒼真認得。', done: gift({ jade: 6 }),
    giver: { at: [1000, 640], u: 'n_fumiya', name: '文也', pid: 'fumiya', lines: () => G.LN('hwx_break.1') },
    steps: [
      { t: 'look', at: [440, 580], label: '私塾門口', text: '把種子種在私塾門口', lines: () => G.LN('hwx_break.2') }] },
    () => endK() === 'break', say('fumiya', '（念著信）「等花開了，我就回來看。」'));

  add({ id: 'hwx_nameless', title: '復興・叫不出名字的人', desc: '梅乃婆婆說，常有個巫女來幫忙。可是誰都叫不出她的名字。', done: gift({ cloth: 6, jade: 4 }),
    giver: { at: [700, 700], u: 'n_umeno', name: '梅乃婆婆', pid: 'umeno', lines: () => G.LN('hwx_nameless.1') },
    steps: [
      { t: 'gather', text: '找她留下的痕跡', label: '看看', spots: [
        { at: [520, 560], lines: G.LN('hwx_nameless.2') },
        { at: [960, 600], lines: G.LN('hwx_nameless.3') },
        { at: [720, 760], lines: G.LN('hwx_nameless.4') }] },
      { t: 'look', at: [430, 560], label: '私塾門柱', text: '把她的名字寫在私塾門柱上', lines: () => G.LN('hwx_nameless.5') }] },
    () => endK() === 'nameless', nar('（神社方向的燈，亮了一下。）'));

  add({ id: 'hwx_storm', title: '復興・留燈', desc: '權六打好了城裡的第一盞新燈。蒼真知道該掛在哪裡。', done: gift({ ember: 8 }),
    giver: { at: [900, 560], u: 'n_t_oni_veteran', name: '鬼鍛冶權六', pid: 'gonroku', lines: () => G.LN('hwx_storm.1') },
    steps: [
      { t: 'look', map: 'hub_shrine', at: 'center', label: '神社門口的燈', text: '把新燈帶去神社門口', lines: () => [
        ...G.LN('hwx_storm.2'), { choice: [{ label: '用舊燈的火點新燈', then: G.LN('hwx_storm.4') }] },
        ...G.LN('hwx_storm.3')] }] },
    () => endK() === 'storm', 蒼('……門口的燈，我換新的了。'));

  /* ================= 雪（雪的歸來完成） ================= */
  add({ id: 'hwx_yuki', title: '復興・三百年後的城', desc: '雪站在運河邊，看著這座城。', done: gift({ jade: 8 }),
    giver: { map: 'hub_shrine', at: 'hall_stand', dx: -150, dy: 70, name: '雪', pid: 'yuki', lines: () => G.LN('hwx_yuki.1') },
    steps: [
      { t: 'look', at: [1460, 830], label: '河邊的舊石', text: '在河邊找渡口的界石', lines: () => G.LN('hwx_yuki.2') },
      { t: 'talk', at: [810, 330], u: 'n_t_oni_veteran', name: '鬼鍛冶權六', pid: 'gonroku', text: '請權六把界石砌進城門', lines: () => G.LN('hwx_yuki.3') }] },
    () => NG(), say('yuki', '這一次，我會記得每一個名字。'));

  /* ================= 道摩（沒被寶珠吞掉） ================= */
  STANDS.push({ map: ID, get name() { return DM(); }, get pid() { return NG() ? 'doman' : 'doma'; }, get key() { return NG() ? 'n_doman' : 'b_doma'; }, get hk() { return NG() ? 0.95 : 1.0; }, at: [1540, 820], face: -1, when: atQ('hwd_doman', 0) });
  STANDS.push({ map: 'T_ashihomura', name: '道摩', pid: 'doma', key: 'b_doma', hk: 1.0, at: [1340, 560], face: -1, when: () => doma() && !NG(), talk: () => [
    [say(NG() ? 'doman' : 'doma', '這座橋，以前我替村裡的人擔保過一次。'), say(NG() ? 'doman' : 'doma', '……他們不記得了。也好。')],
    [say(NG() ? 'doman' : 'doma', '我在這裡替人看病。不收錢，收米。'), say(NG() ? 'doman' : 'doma', '米收多了，就分給橋下那戶孩子多的。')],
    DN('hwd_toki') ? [say(NG() ? 'doman' : 'doma', '那三個人，聽說都回去了。'), say(NG() ? 'doman' : 'doma', '……謝謝你。')] : [say(NG() ? 'doman' : 'doma', '兩岸城，蓋得怎麼樣了？'), say(NG() ? 'doman' : 'doma', '……我不去。去了，有人會想起不好的事。')]] });
  add({ id: 'hwd_doman', title: '復興・河邊的醫者', desc: '有人說，夜裡有個穿黑衣的人來替傷兵換藥，不收錢。', done: gift({ bone: 8, cloth: 6 }),
    giver: { at: [620, 560], u: 'n_t_human_guard', name: '巡檢孫六', pid: 'magoroku', lines: () => G.LN('hwd_doman.1') },
    steps: [
      { t: 'talk', at: [1540, 820], get name() { return DM(); }, get pid() { return NG() ? 'doman' : 'doma'; }, text: '夜裡，到河邊的救護棚看看', lines: () => [
        ...G.LN('hwd_doman.2'), say(NG() ? 'doman' : 'doma', '……你還是來了。'),
        ...G.LN('hwd_doman.3'), ...(NG() ? [say(NG() ? 'doman' : 'doma', '那個名字，我不用了。叫我道滿就好。')] : G.LN('hwd_doman.5')),
        say(NG() ? 'doman' : 'doma', '寶珠的事結束以後，我在各地走。走到哪，就看到哪裡有人受傷。'), say(NG() ? 'doman' : 'doma', '……很多傷，是我的兵留下的。'),
        ...G.LN('hwd_doman.4'), say(NG() ? 'doman' : 'doma', '換藥不能贖什麼。只是手閒著，會想事情。'),
        say(NG() ? 'doman' : 'doma', '你要帶我去見那個巡檢？……也好。該見的人，總要見。')] },
      { t: 'talk', at: [620, 560], u: 'n_t_human_guard', name: '巡檢孫六', pid: 'magoroku', get text() { return '帶' + DM() + '去見孫六'; }, lines: () => [
        nar('（天剛亮。孫六站在救護棚前，' + DM() + '站在他對面。）'), ...G.LN('hwd_doman.6'), say(NG() ? 'doman' : 'doma', '我知道。'),
        ...G.LN('hwd_doman.7'), say(NG() ? 'doman' : 'doma', '我也沒想要。'),
        ...G.LN('hwd_doman.8'),
        say(NG() ? 'doman' : 'doma', '（愣了一下，低頭）……好。'),
        say(NG() ? 'doman' : 'doma', '劍士。我還有三個不聽話的家臣，散在各地。'), say(NG() ? 'doman' : 'doma', '叫他們回來幫忙，算是我欠這座城的。……可是他們不會聽我的了。'),
        say(NG() ? 'doman' : 'doma', '你去吧。他們也許會聽你的。')] }] },
    doma, () => [nar('（' + DM() + '遠遠站在河邊，沒有走近。）'), say(NG() ? 'doman' : 'doma', '我只是來看看。……城，很好。')]);

  /* ---- 封務眾：玄朔 ---- */
  STANDS.push({ map: 'W_R12_03', name: '玄朔', pid: 'gensaku', key: 'b_fumu_gensaku', hk: 1.0, at: 120, face: -1, when: atQ('hwd_gensaku', 0) });
  STANDS.push({ map: ID, name: '玄朔', pid: 'gensaku', key: 'b_fumu_gensaku', hk: 1.0, at: [360, 600], face: 1, when: () => (DN('hwd_gensaku') || !!F().fumuWake) && !F().yk_moved, talk: () => sg() < 2 ? [
    G.LN('200_hwrhide.1'), G.LN('200_hwrhide.2'), G.LN('200_hwrhide.3')] : [
    G.LN('200_hwrhide.4'), G.LN('200_hwrhide.5')] });
  add({ id: 'hwd_gensaku', title: '復興・封符的另一種用法', get desc() { return DM() + '說，玄朔在月下小社替亡者封靈。'; }, done: gift({ jade: 6, ember: 4 }),
    giver: { get map() { return NG() ? 'hub_shrine' : 'T_ashihomura'; }, get at() { return NG() ? 'hall_stand' : [1340, 560]; }, get dx() { return NG() ? -230 : 0; }, get dy() { return NG() ? 90 : 0; }, get name() { return DM(); }, get pid() { return NG() ? 'doman' : 'doma'; }, lines: () => [
      say(NG() ? 'doman' : 'doma', '玄朔在月下小社。仗打完以後，他一個人留在那裡，替死在那裡的人封靈。'),
      say(NG() ? 'doman' : 'doma', '他話少，符用得比我好。……你跟他說，城裡需要符。'), 蒼('城裡需要符？'), say(NG() ? 'doman' : 'doma', '他會懂的。')] },
    steps: [
      { t: 'talk', map: 'W_R12_03', at: 'center', dx: 120, name: '玄朔', pid: 'gensaku', text: '到月下小社找玄朔', lines: () => [
        ...G.LN('hwd_gensaku.1'), 蒼(DM() + '叫你回城。'),
        ...G.LN('hwd_gensaku.2')] },
      { t: 'gather', text: '和玄朔把護宅符貼上新屋的樑', label: '貼護宅符', spots: [
        { at: [460, 620], lines: G.LN('hwd_gensaku.3') },
        { at: [760, 700], lines: G.LN('hwd_gensaku.4') },
        { at: [1100, 640], lines: G.LN('hwd_gensaku.5') }] },
      { t: 'look', at: [430, 560], label: '私塾', text: '玄朔還有一張符', lines: () => G.LN('hwd_gensaku.6') }] },
    () => doma() && DN('hwd_doman'), null);

  /* ---- 封務眾：鐵藏 ---- */
  STANDS.push({ map: 'W_R12_01', name: '鐵藏', pid: 'tetsuzo', key: 'b_fumu_tetsuzo', hk: 1.05, at: 160, face: -1, when: atQ('hwd_tetsuzo') });
  STANDS.push({ map: ID, name: '鐵藏', pid: 'tetsuzo', key: 'b_fumu_tetsuzo', hk: 1.05, at: [930, 330], face: -1, when: () => (DN('hwd_tetsuzo') || !!F().fumuWake) && !F().yk_moved, talk: () => sg() < 2 ? [
    G.LN('200_hwrhide.6'), G.LN('200_hwrhide.7'), G.LN('200_hwrhide.8')] : [
    G.LN('200_hwrhide.9'), G.LN('200_hwrhide.10')] });
  add({ id: 'hwd_tetsuzo', title: '復興・旗竿與鷹架', desc: '月下鳥居一帶，有一群浪人在搶米。帶頭的扛著一根大旗竿。', done: gift({ iron: 12, bone: 6 }),
    giver: { get map() { return NG() ? 'hub_shrine' : 'T_ashihomura'; }, get at() { return NG() ? 'hall_stand' : [1340, 560]; }, get dx() { return NG() ? -230 : 0; }, get dy() { return NG() ? 90 : 0; }, get name() { return DM(); }, get pid() { return NG() ? 'doman' : 'doma'; }, lines: () => [
      say(NG() ? 'doman' : 'doma', '鐵藏在月下鳥居。聽說他帶著一群沒地方去的浪人，在山裡搶米。'),
      say(NG() ? 'doman' : 'doma', '……他不會傷人。他只是不知道，仗打完了要做什麼。'), say(NG() ? 'doman' : 'doma', '他嗓門大，脾氣直。先打一場，他才肯聽。')] },
    steps: [
      { t: 'kill', map: 'W_R12_01', at: 'center', n: 5, foes: ['nobushi', 'bandit_knife'], text: '在月下鳥居打退搶米的浪人' },
      { t: 'talk', map: 'W_R12_01', at: 'center', dx: 160, name: '鐵藏', pid: 'tetsuzo', text: '找扛旗的鐵藏', lines: () => [
        ...G.LN('hwd_tetsuzo.1'),
        蒼(DM() + '叫你回城。'), ...(NG() ? G.LN('hwd_tetsuzo.3') : G.LN('hwd_tetsuzo.4')),
        ...G.LN('hwd_tetsuzo.2')] },
      { t: 'look', at: [820, 420], label: '最高的鷹架', text: '回城，看鐵藏扛木頭', lines: () => G.LN('hwd_tetsuzo.5') }] },
    () => doma() && DN('hwd_gensaku'), null);

  /* ---- 封務眾：朱鷺 ---- */
  STANDS.push({ map: ID, name: '朱鷺', pid: 'toki', key: 'b_fumu_toki', hk: 1.0, at: [1470, 420], face: -1, when: atQ('hwd_toki') });
  STANDS.push({ map: 'W_R01_01', name: '朱鷺', pid: 'toki', key: 'b_fumu_toki', hk: 1.0, at: -260, face: 1, when: () => (DN('hwd_toki') || !!F().fumuWake) && !F().yk_moved, talk: () => [
    G.LN('200_hwrhide.11'), G.LN('200_hwrhide.12'), G.LN('200_hwrhide.13')] });
  add({ id: 'hwd_toki', title: '復興・屋頂上的貓', get desc() { return DM() + '說，朱鷺一直在城東的屋頂上看著。'; }, done: gift({ cloth: 8, bone: 6 }),
    giver: { get map() { return NG() ? 'hub_shrine' : 'T_ashihomura'; }, get at() { return NG() ? 'hall_stand' : [1340, 560]; }, get dx() { return NG() ? -230 : 0; }, get dy() { return NG() ? 90 : 0; }, get name() { return DM(); }, get pid() { return NG() ? 'doman' : 'doma'; }, lines: () => [
      say(NG() ? 'doman' : 'doma', '朱鷺不用找。她一直都在。'), say(NG() ? 'doman' : 'doma', '城東的屋頂上。從城開始清理那天，她就在那裡看。'),
      say(NG() ? 'doman' : 'doma', '……嘴巴很壞。別當真。')] },
    steps: [
      { t: 'talk', at: [1470, 420], name: '朱鷺', pid: 'toki', text: '到城東的屋頂下', lines: () => [
        ...G.LN('hwd_toki.1'), 蒼(DM() + '叫你回城幫忙。'),
        ...G.LN('hwd_toki.2')] },
      { t: 'look', at: [600, 740], label: '柚吉家的牆角', text: '夜裡，柚吉說屋頂上有人', lines: () => G.LN('hwd_toki.3') },
      { t: 'talk', at: [700, 700], u: 'n_umeno', name: '梅乃婆婆', pid: 'umeno', text: '梅乃婆婆聽到聲音出來了', lines: () => G.LN('hwd_toki.4') }] },
    () => doma() && DN('hwd_tetsuzo'), null);

  /* ---------- 落成祭 ---------- */
  const prev = R3.festLines;
  R3.festLines = () => { let out = prev ? prev() : [];
    for (const id in FEST) if (DN(id) && FEST[id]) out = out.concat(typeof FEST[id] === 'function' ? FEST[id]() : FEST[id]);
    if (DN('hwd_gensaku') && DN('hwd_tetsuzo') && DN('hwd_toki')) out.push(nar('（玄朔、鐵藏、朱鷺走到河邊，站在' + DM() + '面前。）'), ...G.LN('200_hwrhide.14'), say(NG() ? 'doman' : 'doma', '（很久沒有說話）……嗯。'));
    if (R3.cleared() && F().domaMajinEnd) out.push(nar('（一隻黑色的紙鶴，停在新城門的樑上。）'));
    return out; };
  R3.FEST2 = FEST;
}));

/* ■ 266_hwrcast
 * 說明    : ・198 的設定：奪回之後、「復興・其一」完成前（flags.hwr＜1）是清理期，城裡只有守城的人（孫六、冬馬、文也、景綱）＋鍛冶、傳送役；其他人在神社避難。
 *           ・但各章支線完成後的「後日」居民（53 的 after2：多吉、阿常婆婆、鷺狐……共十幾位）照樣站在城裡 → 戰損的城擠滿人。
 *           ・修正：清理期進兩岸城時，after2 在兩岸城、又不是守城那幾位的，先收起來；重建期以後放回。
 * 依賴    : 53_quest（Q.L、after2）、157_hubwar（HW.phase）、198_hubrestore（G.HWR3.stage）、02_scene（SC.enter）
 */
G.MOD(2480, '266_hwrcast', (function () {
  'use strict';
  const Q = G.QST, SC = G.SC; if (!Q || !SC) return;
  const KEEP = /^(文也|冬馬|巡檢孫六|綾小路景綱|景綱)$/;
  /* r3.793.0：封城～奪回作戰期間（sealed／w6／base／battle）也一樣——居民都在神社避難，城裡只留攻防篇的人 */
  const ruin = () => { try { const p = G.HW && G.HW.phase(); return /^(sealed|w6|base|battle)$/.test(p) || (p === 'retaken' && G.HWR3 && G.HWR3.stage() < 1); } catch (e) { return false; } };
  function sync() { const r = ruin(); for (const q of Q.L) { const a = q.after2 || q._a2; if (!a || a.map !== 'hub_city' || KEEP.test(a.name || '')) continue;
      if (r && q.after2) { q._a2 = q.after2; q.after2 = null; } else if (!r && q._a2) { q.after2 = q._a2; q._a2 = null; } } }
  const en0 = SC.enter.bind(SC); SC.enter = function () { try { sync(); } catch (e) {} return en0.apply(this, arguments); };
}));
