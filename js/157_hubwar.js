/* ==========================================================================
 * 神諭之地 重製版 — 157_hubwar.js
 * Version : r3.866.0  (2026-12-29)　五段一直跑的地圖（第7章追長壁姬、第10章逃往神社、外傳黑松林、終章地宮崩塌、龍的體內）、14張分層地圖縮圖修正
 * 舊版    : r3.865.0  (2026-12-29)　第11章逃出黃泉（一直跑的地圖、由右往左）、兩岸城夜間／戰火／戰場／重建與後山夜間改成地面＋物件分層、沒有居民的地圖對話泡泡修正
 * 舊版    : r3.863.0  (2026-12-29)　六武器秘傳／奧義／技的特效與運鏡重做；14 張地圖改成分層（遠近縮放、建築不變形）；神社內殿與收容版同步
 * 舊版    : r3.861.0  (2026-12-29)　新鏡頭用到全部地圖（第 2～12 章、探索、任務、副本、外傳、守護之龍、終章；城鎮用等比例縮小）；橋的前排欄杆會遮住人、不能站在欄杆上；地面斜線不再有鋸齒、地圖兩端不再有對稱花紋；59 張地圖改名
 * 舊版    : r3.860.0  (2026-12-29)　第 1 章新鏡頭（遠近自然縮放，走路、劇情、頭目戰同一套）；78 張地圖改好懂的名字，台詞、任務、天下爭霸據點一起改；章末由小雪帶你一起回神社、直接接後山封印檢查；披肩、古錢當場說
 * 舊版    : r3.858.0  (2026-12-28)　第 11 章照新順序（分藥、送亡魂、小雪失蹤、後山遺物、下黃泉）；漲潮重做、避潮台用得到；奪回兩岸城改 8 波；潮汐祭重做；同一張圖一次只打一件；說話與打鬥的人原地交接、同一人不再站兩個；普攻漏傷害補回；轉生後外傳不再直接開
 * 變更    : r3.159.0 新增。兩岸城攻防篇 第一批（劇本 2026-11-27_1840_HUB_WAR_SCRIPT_v1）：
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
 * ========================================================================== */
'use strict';
(function () {
  const Q = G.QST, HUB = G.HUB, SC = G.SC, H = G.H; if (!Q || !HUB || !Q.add) return;
  const F = () => G.SAVE.data.flags, say = (who, text) => ({ who, text }), act = fn => ({ do: fn }), nar = t => say('', t);
  const DN = id => Q.isDone(id), AC = id => Q.active(id);
  const inP = id => !!(G.PARTY && G.PARTY.list && G.PARTY.list.some(m => m.id === id));
  const P = (id, who, text) => inP(id) ? [say(who, text)] : [];
  const 雪 = t => say('xue', t), 丸 = t => say('shiro', t), 蒼 = t => say('soma', t);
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
  const AMB = G.AMB, CASTX = {
    shrine: { h: ['n_kagetsuna', 'n_t_human_guard', 'n_toma', 'n_fumiya'], s: [['n_hoan', 'med_city'], ['n_t_oni_veteran', 'smith_city'], ['n_suzuo', 'goods_city'], ['n_stall_vendor', 'tea_city'], ['n_t_human_clerk', 'warp_city']] },
    shrineShops: { h: [], s: [['n_hoan', 'med_city'], ['n_t_oni_veteran', 'smith_city'], ['n_suzuo', 'goods_city'], ['n_stall_vendor', 'tea_city'], ['n_t_human_clerk', 'warp_city']] },
    base: { h: ['n_kagetsuna', 'n_t_human_guard', 'n_toma', 'n_fumiya'], s: [], a: [] } };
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
  HW.run = (list, done) => { HW.sc = { q: list.slice(), done, b: null, t: 0 }; nextBeat(); };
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
      if (e._tx !== undefined) { const dx = e._tx - e.x, dy = e._ty - e.y, d = Math.hypot(dx, dy); if (d < 3) { e._tx = undefined; } else { const s = Math.min(d, e._sp); e.x += dx / d * s; e.y += dy / d * s; if (Math.abs(dx) > 1) e.face = Math.sign(dx); } } }
    HW.actors = HW.actors.filter(e => e.alpha > 0); }
  HW.clear = () => { G.E = G.E.filter(e => !e.hwa); HW.actors = []; };
  /* 主迴圈：過場的動作 beat 期間接管（鎖輸入、演員照常動） */
  (function hkStep() { if (!G.step || !G.mode) return setTimeout(hkStep, 30); const step0 = G.step; G.step = function () { const S = HW.sc;
    if (S && S.b && S.b.wait && G.mode === 'play' && !G.DLG.active() && !G.MENU.open && !G.SC.trans) { G.UI.step(); G.playT++; S.t++;
      const IN = G.IN; IN.stick = null; IN.mx = IN.my = 0; for (const k of ['atk', 'c1', 'c2', 'c3', 'skA', 'skB', 'm1', 'm2', 'ult']) IN[k] = false;
      actorTick(); if (AMB) AMB.bubs = []; try { S.b.tick && S.b.tick(S.t); } catch (e) { console.warn('hw tick', e); }
      G.NPCLIFE.step(); G.SC.step(); G.fxStep(); const ok = !!(S.b.until && (() => { try { return S.b.until(); } catch (e) { return false; } })());
      if (ok || S.t >= S.b.wait) { if (S.b.until && !ok && S.b.late) try { S.b.late(); } catch (e) { console.warn('hw late', e); } nextBeat(); } return; }
    return step0.apply(this, arguments); }; })();   /* 09_main 在本檔之後才定義 G.step */
  /* 居民演員：走到某處 */
  HW.npcGo = (n, x, y, sp, gone) => { if (!n) return; n.st = 'walk'; n.tx = x; n.ty = y; n.march = 1; n.hold = false; n.spd = sp || 2.2; n.onArrive = gone ? (m => AMB && (AMB.gone || AMB.remove)(m)) : (m => { m.hold = true; m.march = 0; }); };
  HW.add = (u, x, y, name, o) => AMB ? AMB.add(u, x, y, Object.assign({ name, hold: true }, o || {})) : Promise.resolve(null);

  /* ======================= 五、戰鬥導演（波次、守護目標、精英） ======================= */
  /* o：{ title, waves:[{ t:[types], n, elite, eliteT, eliteK }], from:[[x,y]...], guard:{x,y,r,name}, onWin, onFail } */
  HW.startFight = o => { HW.fight = Object.assign({ w: -1, gap: 60, dur: 100, alive: 0 }, o); const d = SC.def; if (!d._hwS) d._hwS = { safe: d.safe, town: d.town }; d.safe = false; d.town = false; G.UI.banner(o.title, o.sub || ''); };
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
    if (f.guard) { const g = f.guard; if (g.r > 0) for (const e of live) if (Math.hypot(e.x - g.x, (e.y - g.y) * 1.5) < g.r) f.dur -= 0.045; if (f.dur <= 0) { const cb = f.onFail; HW.fight = null; for (const e of live) { e.st = 'dead'; e.t = 0; e.hp = 0; } cb && cb(); return; } }
    if (f.w < 0 || (f.spawned && !live.length)) { if (--f.gap > 0) return; f.gap = 90; f.w++; if (f.w >= f.waves.length) { HW.fight = null; const cb = f.onWin; G.STORY.later(30, () => cb && cb()); return; } spawnWave(f); } }
  const ss0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { ss0(); try { fightStep(); } catch (e) { console.warn('hw fight', e); }
    if (G.t % 30 === 0) marksTick(); };
  const ob0 = G.STORY.objective.bind(G.STORY); G.STORY.objective = function () { const f = HW.fight; if (!G._mainOnly && f && SC.id === f.map) return f.title + '　第 ' + Math.max(1, Math.min(f.waves.length, f.w + 1)) + '／' + f.waves.length + ' 波'; return ob0(); };
  const ud0 = G.UI.draw; G.UI.draw = function () { ud0.apply(this, arguments); const f = HW.fight; if (!f || !f.guard || SC.id !== f.map) return; G.SUMI.task({ n: f.guard.name, r: '耐久 ' + Math.ceil(Math.max(0, f.dur)) + '%', rc: f.dur > 35 ? null : '#FF8A6A', v: f.dur / 100, col: f.dur > 35 ? '#7FD36B' : null }); };

  /* ======================= 六、W1　兩岸城淪陷 ======================= */
  const RUIN = { img: null };
  /* 過場前清場：任務標記、委託人、泡泡、夥伴閒聊都先收起來（只留劇情要用的人） */
  function quiet() { for (const m of Q.marks || []) if (m.n && AMB) AMB.remove(m.n); if (Q.marks) Q.marks.length = 0; if (HUB.marks) HUB.marks = HUB.marks.filter(m => !m.q && m.id !== 'south' ? false : m.id === 'south');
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
    open: () => [nar('（出了西口，梅乃拉著柚吉，落在逃難的人最後面。）'), say('umeno', '你們先走……我這把老骨頭，跑不動了。'), 蒼('婆婆，抓好柚吉。一起走。'), 雪('神社的燈還亮著。往那邊！')],
    start: ['快跑！', '往左，神社的方向'], shut: ['丟下的貨車擋住了路', '打倒撲過來的亡者'], go: ['推開了！', '快跑！亡者追上來了'], bar: ['離神社還有 # 步', '撲過來的還有 # 隻'],
    talk: [[1900, ['yuzu', '婆婆，後面那個人……沒有頭……'], ['ume', '別看！看前面的燈！']], [6200, ['ghost', '把燈……熄掉……把門……打開……'], ['xue', '不要聽。那已經不是城裡的人了。']], [10300, ['yuzu', '燈！我看到神社的燈了！'], ['xue', '再一下就到了！']]] };
  function w1(q, done) { if (HW.sc) return; if (F().hw1_run) return fleeRun(q, done); H.x = 760; H.y = 622; H.face = 1; quiet(); { const l = G.OCC.LAY.hub_city_ruin; Promise.all([G.ASSET.img('hw_ruin', 'a/m/hub_city_ruin_g.webp'), l.im || G.ASSET.img('hub_city_ruin_l', 'a/m/hub_city_ruin_l.webp')]).then(([i, im]) => { i._lay = 1; l.im = im; RUIN.img = i; }, () => 0); }   /* 戰火的城也是地面＋物件兩張（48_occlude），一起載好才換 */
    Q.load(['yomigun', 'skel', 'shikome', 'yaribushi', 'ashiyumi', 'ashigun']); load('fx_roof_fire_4f');
    const sol = [], foes = [], run = [];
    HW.run([
      { wait: 40 },
      { say: () => [say('fumiya', '蒼真！潮回來了，漁港的船今天全出海了。'), say('fumiya', '我把這件事寫進《神諭之地記》了——這一卷，就叫「三潮」。'), 雪('……文也，你聽。'),
          nar('（鐘聲。不是報時的鐘，是一聲接一聲、越敲越急。）'), say('fumiya', '這不是報時……是警鐘。'), 丸('（毛全豎起來）河。河的味道變了。跟後山封印石底下的味道一樣。')] },
      { wait: 90, tick: t => { HW.ink = Math.min(0.75, t / 110); SC.shake = t % 30 === 0 ? 2 : SC.shake; } },
      { say: () => [nar('（運河的水停了。接著，水面像墨汁一樣一層層變黑，往上游——往後山的方向——倒灌。）'),
          雪('上次在海邊，這條河往山上流……原來不是海神在拉它。是後山。是封印石在吸。'), 雪('（臉色發白）它吸不住了。現在……要吐出來了。'), nar('（黑水翻起。第一隻手從水裡伸出來，抓住了石岸。）')] },
      { wait: 70, fn: () => { SC.shake = 8;   /* r3.267.0：戰損背景改到守軍撤退、結界合起之後才換 */
          for (const [t, x, y] of [['yomigun', 1090, 600], ['yomigun', 1085, 640], ['skel', 1095, 560], ['yomigun', 1300, 600], ['skel', 1290, 640], ['yomigun', 1080, 470]]) { const e = HW.foe(t, x, y, { face: -1 }); if (e) { foes.push(e); HW.go(e, x - 120 - Math.random() * 60, y, 0.9); } }
          for (const [t, x, y] of [['shikome', 790, 300], ['shikome', 840, 310], ['akaoni', 812, 280]]) { const e = HW.foe(t, x, y, { face: 1 }); if (e) { foes.push(e); HW.go(e, x, y + 150, 1.1); } } },
        tick: t => { HW.fire = Math.min(1, t / 50); } },
      { wait: 50, fn: () => { [[880, 590, 'yaribushi'], [890, 625, 'yaribushi'], [880, 660, 'yaribushi'], [850, 575, 'ashiyumi'], [845, 650, 'ashiyumi'], [840, 612, 'ashigun']].forEach(([x, y, t], i) => { const e = HW.foe(t, 700 + i * 8, y, { face: 1, ratio: 1.05 }); if (e) { sol.push(e); HW.go(e, x, y, 2.4); } }); } },
      { say: () => [say('magoroku', '全員戒備！不是鬼族——是死人！死人從河裡爬上來了！'), say('magoroku', '冬馬！帶槍組封住大街！弓組上屋頂！鐵砲……鐵砲在哪？！'),
          say('toma', '隊長，鐵砲組還在奉行所——'), say('magoroku', '那就用槍頂住！一步都不准退！後面全是城裡的人！'),
          蒼('孫六，我們頂前面——'), say('magoroku', '你是神社的人，給我先把巫女帶走！她要是在這裡出事，整座城都完了！'), 雪('我不走。城裡的人——'),
          say('kagetsuna', '（從城門那邊跑來，袖子被燒掉一截）小雪姑娘，聽孫六的。'), say('kagetsuna', '城裡的人，我一個一個帶出去。西口通神社，往西撤！')] },
      { wait: 150, fn: () => { /* 居民往西撤 */ if (AMB) for (const n of AMB.list.slice()) { if (n.shop) { n.shop = null; n.onTalk = null; n.kzActs = null; HW.npcGo(n, 26 + Math.random() * 30, 604 + Math.random() * 30, 2.4 + Math.random() * 0.5, true); continue; }   /* 店家收了招牌，跟大家一起往西跑（原本叫他們離開沒有作用，一直站在店門口） */ if (n.an || /孫六|冬馬|景綱|文也|梅乃|柚吉|時雨/.test(n.name || '')) continue; HW.npcGo(n, 30 + Math.random() * 30, 600 + Math.random() * 40, 2.4 + Math.random() * 0.8, true); run.push(n); }
          [['n_t_human_townswoman', 640, 470], ['n_handcart_porter', 760, 820], ['n_p_kinu', 520, 600], ['n_jinpei', 980, 600]].forEach(([u, x, y]) => HW.add(u, x, y, '', { hold: false }).then(n => n && HW.npcGo(n, 20, 615, 2.6, true)));
          for (const e of foes) HW.go(e, e.x - 90, e.y + (e.y < 400 ? 160 : 0), 1.0); },
        tick: t => { if (t === 60) { const a = sol[0]; if (a) HW.hit(a); } if (t === 90 && foes[0]) HW.kill(foes[0]); if (t === 120 && sol[3]) HW.hit(sol[3]); if (t === 130 && foes[1]) HW.kill(foes[1]); } },
      { say: () => [say('yuzukichi', '婆婆！我的鞋——'), say('umeno', '鞋不要了！拉著我的手！'), nar('（一隻骸骨兵跳上岸，擋在柚吉面前。弓組的一箭把它射翻。）'), say('toma', '小孩快走！往西！'),
          say('shigure', '（推著一車帳冊和傳送符跑過）驛馬全跑了！傳送陣……傳送陣被黑水淹了！'), say('fumiya', '（抱著帳冊跑在最後）《神諭之地記》不能燒……不能燒……')] },
      { wait: 130, fn: () => { for (const n of G.NPC.filter(o => o.amb && /梅乃|柚吉|時雨|文也/.test(o.name || ''))) HW.npcGo(n, 25, 615, 2.6, true); const ak = foes.find(e => e.type === 'akaoni'); if (ak) HW.go(ak, 900, 610, 2.4); },
        tick: t => { const ak = foes.find(e => e.type === 'akaoni'); if (t === 45 && ak) HW.hit(ak); if (t === 50) { HW.kill(sol[0]); HW.kill(sol[1]); SC.shake = 6; } if (t === 95) { HW.kill(sol[3]); HW.kill(sol[4]); } } },
      { say: () => [nar('（赤鬼撞進槍陣。兩名槍足輕被掀翻，倒地不起。醜女從屋頂撲下，弓組的人一個接一個倒下。）'), say('toma', '隊長！右邊撐不住了！'), say('magoroku', '撐不住也要撐！再一刻鐘！等城裡的人走光！')] },
      { wait: 50, tick: t => { const ak = foes.find(e => e.type === 'akaoni'); if (t === 20 && ak) { HW.kill(ak); SC.shake = 7; G.FX.push({ k: 'dust', x: ak.x, y: ak.y, t: 0, life: 20 }); } } },
      { say: () => [蒼('（衝進去砍倒赤鬼，回頭）孫六！夠了，撤！'), say('magoroku', '……（看了一眼倒在地上的部下）……哼。被死人逼退，傳出去要被笑一輩子。'), say('magoroku', '——全員，往西口撤！把傷兵扛走！一個都不准留！'),
          nar('（孫六最後一個退。轉身時，一隻黃泉軍的矛刺進了他的肩膀。冬馬把他拖走。）')] },
      { wait: 110, fn: () => { for (const e of sol) if (e.st !== 'dead') HW.go(e, 40, e.y, 2.6); for (const n of G.NPC.filter(o => o.amb && /孫六|冬馬|景綱/.test(o.name || ''))) HW.npcGo(n, 25, 615, 2.4, true); },
        tick: t => { if (t === 60) { SC.shake = 12; HW.broke = 1; } if (t === 100 && RUIN.img) { SC.img = RUIN.img; G.HUBV.cur = 'ruin'; if (G.MMAP) G.MMAP.id = null; G.flash = 10; } HW.dome = Math.min(1, t / 100); } },
      { say: () => [nar('（下方的木橋被黑水裡伸出的巨大手臂抓住，從中間折斷。）'), nar('（城的上空，紫黑色的霧慢慢合起來，像一隻倒扣的碗。）'), 雪('（在西口回頭）……城，被關起來了。'), 丸('小雪，走。現在回頭，什麼都救不了。'),
          ...P('shion', '汐音', '……河是城的血脈。現在流的，是毒。'), ...P('ibaraki', '茨木', '這不是鬼族會做的事。這股味道……是陰陽師的術。')] }
    ], () => { HW.clear(); HW.ink = 0; HW.fire = 0; HW.dome = 0; if (AMB) AMB.chatT = 400; if (G.BANTER) G.BANTER.cd = 600; F().hw1_seen = 1; F().hw1_run = 1; G.SAVE.markDirty(); fleeRun(q, done); }); }

  /* ======================= 七、W2　神社的燈火 ======================= */
  const CAMP = () => { if (HW.props.some(n => n.hwimg === 'camp_shelter')) return; HW.prop('camp_shelter', 1400, 398, 520); HW.prop('camp_wounded', 1362, 432, 420); HW.prop('camp_wounded', 1432, 436, 420); HW.prop('camp_bundles', 1176, 770, 560); HW.prop('camp_pot', 1246, 796, 460); };   /* r3.863.0：靠邊放，廣場中間留給人走（傷患在後殿前、鍋灶在水車小屋旁；帳篷在左下，189） */
  function w2(q, done) { const intro = [
      say('hoan', '（替孫六換布）別動。肩膀再動一次，這隻手就拿不了刀了。'), say('magoroku', '……我帶出來的人，剩幾個？'), say('toma', '……二十四個出去，回來十一個。'),
      say('magoroku', '（沉默很久）……名字，記下來。一個都不准漏。'), say('fumiya', '（翻開帳冊）……我來記。'),
      say('umeno', '（抱著柚吉）神明保佑……蒼真大人，謝謝你。要不是你們，這孩子……'), say('yuzukichi', '（燒得滿臉通紅）婆婆……城裡的貓……小黑還在城裡……'),
      雪('（蹲下來摸摸柚吉的頭）小黑很聰明的。牠會等你回去。'), say('mohei', '（看著後山）……三百年前的舊冊上寫過。封印撐不住的那一夜，亡者會「順水而下」。老夫以為那是比喻。'),
      say('chogaku', '不是比喻。……來了。'), nar('（鳥居外的參道上，黑霧沿著石階往上爬。亡者跟著霧來了。）'),
      say('magoroku', '（硬撐著站起來）冬馬，帶還能拿槍的人守鳥居左邊。'), say('hoan', '你給我坐下！'), say('magoroku', '大夫，我坐著，他們就死了。')];
    const fight = () => HW.startFight({ map: 'hub_shrine', title: '守住避難所', sub: '別讓亡者衝進帳篷', guard: { x: 780, y: 575, r: 130, name: '避難所' }, from: [[800, 880], [420, 820], [1180, 820]],
      waves: [{ t: ['yomigun'], n: 4 }, { t: ['skel', 'skel', 'gaki'], n: 5, onElite: null }, { t: ['skel'], n: 3, elite: '赤骨武者', eliteT: 'skelred', eliteSub: '三百年前死在這裡的武士' }],
      onFail: () => G.DLG.start([nar('（亡者衝進了帳篷。孩子的哭聲響起來。）'), 雪('蒼真！先把它們擋在鳥居外——再一次！')], fight),
      onWin: () => { fightEnd(); G.DLG.start([say('chogaku', '（念完最後一句經）……退了。黑霧在鳥居前停下了。神社的結界還撐得住。'), 雪('……撐得住。可是後山的封印石，在哭。我聽得到。'),
        say('toma', '（從參道跑上來，滿身泥）隊長！西邊……水車村的方向，有火光！'), say('magoroku', '水車村？阿松她們不是前天才回村子——'), say('kagetsuna', '（站起來）我去。'),
        say('magoroku', '大人，你是城代。城代要是死在路上——'), say('kagetsuna', '城都沒了，還要城代做什麼。'), 蒼('景綱，你留下。神社需要一個能讓大家安心的人。……水車村我去。'),
        say('kagetsuna', '……（看著蒼真很久）……蒼真。拜託了。')], done); } });
    CAMP(); if (F().hw2_intro) { fight(); return; } G.DLG.start(intro, () => { F().hw2_intro = 1; G.SAVE.markDirty(); fight(); }); }

  /* ======================= 八、W3　水車村的求救 ======================= */
  function w3(q, done) { const d0 = SC.def; if (!d0._hwS) d0._hwS = { safe: d0.safe, town: d0.town }; d0.safe = false; d0.town = false; const f = F(), s3 = f.hw3 = f.hw3 || {};
    const wave = (t, n, cb) => HW.startFight2({ map: 'W_R01_01', title: '驅逐村裡的鬼', label: '第', from: [[H.x + 260, H.y], [H.x - 260, H.y + 10]], waves: [{ t, n }], onWin: cb });
    const spots = [
      ['home', 'home_stand', 0, '阿松的家', () => { const late = !!(s3.mill || s3.shed), L = [nar('（門口堆滿了木頭和碎瓦。你把木頭搬開。）')];   /* r3.710.0：依救援順序（先救別人 → 小太數了好幾輪） */
        if (late) L.push(nar('（水車邊，小太又從一數起。）'), say('matsu', '（衝出來抱住小太）數到幾了？'), say('kota', '第三次了。……我沒跑出去。'));
        else L.push(say('matsu', '（衝出來抱住小太）你數到幾了？'), say('kota', '……七十三。我有在數。'));
        if (DN('c8_s_kota')) L.push(say('kota', '我想跑出去，可是你說過，得先站穩。'));
        return L; }, ['onihei', 'akaoni'], 4],
      ['mill', 'mill_stand', 0, '水車小屋', () => [say('grandpa', '（從水車下面爬出來）水車還在轉……還在轉就好，還在轉，村子就還活著。')], ['kurooni', 'onihei'], 4],
      ['shed', 'herb_stand', 0, '倉庫', () => [nar('（倉庫裡沒有村民。柱子上綁著一隻小小的鬼，嘴被布塞住。）'), say('bound_imp', '（發抖）我、我沒有咬人……我只是……只是好怕……'),
        { choice: [{ label: '鬆綁，放牠走', then: [act(() => { F().hw_imp = 'free'; G.SAVE.markDirty(); }), nar('（小妖往山上跑了兩步，回頭鞠了一個躬。）')] },
          { label: '交給村民處置', then: [act(() => { F().hw_imp = 'keep'; G.SAVE.markDirty(); }), say('maho', '……謝謝你。我們會關好牠，等天亮再說。')] }] }], ['akaoni', 'onihei'], 3],
      ['chief', 'east_arrival', -120, '山路口', () => [say('village_chief', '（被人扶著）……不是鬼。最後那一個……不是鬼。是個穿紅衣的女人，頭上有角，她在哭。')], null, 0]];
    const left = () => spots.filter(x => !s3[x[0]]);
    function marks() { if (!HUB.marks || SC.id !== 'W_R01_01') return; HUB.marks = HUB.marks.filter(m => !m.hw3); if (HW.fight || HW.sc) return;
      if (!left().length) { if (AC('hw3') && (!HW.w3bz || G.t - HW.w3bz > 600)) { HW.w3bz = G.t; boss(); } return; }   /* r3.788.0：鬼女戰中斷（離開／倒下）回來後重新出現，避免四處救完卻卡關 */
      for (const [k, node, dx, label, lines, foes, n] of left()) { if (k === 'chief' && left().length > 1) continue; const p0 = (SC.def.nodes || {})[node] || SC.def.start, p = [p0[0] + dx, p0[1]];
        HUB.marks.push({ id: 'hw3:' + k, hw3: 1, x: p[0], y: p[1], label: '救人・' + label, kind: 'look', main: true, run: () => { if (s3[k] || HW.fight || G.DLG.active()) return; HUB.marks = HUB.marks.filter(m => !m.hw3); G.DLG.start(lines(), () => { s3[k] = 1; G.SAVE.markDirty();
          if (k === 'chief') return boss(); if (foes) wave(foes, n, marks); else marks(); }); } }); } }   /* r3.789.0：按下救人點就先收起全部標記，打怪時不能再重按同一處（阿松的家重複） */
    HW.w3marks = marks;
    function boss() { const p = (SC.def.nodes || {}).east_arrival || [1510, 665]; HW.w3bz = G.t; Q.load(['kijo']).then(() => {
      if (SC.id !== 'W_R01_01') return; for (let i = G.E.length - 1; i >= 0; i--) if (G.E[i].type === 'kijo' && G.E[i].elite === '鬼女') G.E.splice(i, 1);   /* r3.788.0：清掉前一次殘留的鬼女 */
      const e = HW.foe('kijo', p[0] - 40, p[1], { face: -1 }); if (e) { e.elite = '鬼女'; e.stun = 1e9; }
      G.DLG.start([nar('（鬼女從山路走下來，披頭散髮，手裡抓著一件小孩的衣服。）'), say('鬼女', '……還給我。我的孩子……被黑水捲走了。你們人類的河，把我的孩子捲走了……'),
        ...P('ibaraki', '茨木', '（擋在前面）……我認得妳。妳是住在杉影古道的那一家。'), ...P('ibaraki', '茨木', '妳的孩子要是被河捲走，那不是人類幹的。是黃泉。……可是妳現在要殺的，是人類的孩子。'),
        say('鬼女', '我不管！！')], () => { HW.actors = HW.actors.filter(x => x !== e); if (e) { e.stun = 0; e.hwa = 0; e.hwq = 1; e.hp = e.hpMax = Math.round(e.hpMax * 4); e.atk = Math.round(e.atk * 1.35); e.ratio *= 1.12; G.UI.banner('鬼女', '失去孩子的母親'); }
        HW.fight = { map: 'W_R01_01', title: '平息鬼女', waves: [{ t: [], n: 0 }], w: 0, spawned: 1, gap: 30, from: [p], onWin: end }; }); }); }
    function end() { G.DLG.start([nar('（鬼女跪在地上，抓著那件小衣服。）'),
        ...(inP('ibaraki') ? [say('ibaraki', '……走吧。回山裡去。等這一切結束，我陪妳去河下游找。')] : [雪('……等天亮，我們幫妳找。我答應妳。')]),
        nar('（鬼女看了你們很久，轉身往山裡走去。）'), say('village_chief', '蒼真大人……城裡那邊，你們回不去了吧。'), 蒼('什麼意思？'),
        say('village_chief', '傍晚有個從城裡逃出來的挑夫經過，說城的外面，罩著一層紫黑色的牆。人走進去，就再也沒出來。'),
        say('jinzo', '（從屋後走出來，渾身是灰）……是我說的。我親眼看到的。那牆……會說話。它在念經。'), 雪('……念經？不是黃泉之氣。是陰陽術。'), 丸('有人在利用這場災。')],
      () => { const kid = [];   /* r3.713.0：城戰喘息——建御雷／役小角在場時，先讓孩子笑出來 */
        if (inP('takemikazuchi')) kid.push(nar('（建御雷蹲在水車邊，離嚇壞的孩子們遠遠的。）'), say('takemikazuchi', '……我一開口就像打雷。誰去跟他們說，不用怕。'));
        if (inP('enno')) kid.push(say('enno', '前鬼、後鬼，去哄孩子。'), nar('（前鬼和後鬼為了誰比較會哄孩子，當場吵了起來。）'), say('前鬼', '我扮鬼臉！'), say('後鬼', '你本來就是鬼臉！'));
        if (kid.length) { kid.push(nar('（小太先笑了出來。其他孩子愣了一下，也跟著笑了。）')); if (inP('takemikazuchi')) kid.push(say('takemikazuchi', '……笑了。比打贏還難。')); }
        const go = () => { F().kijo_met = 1; fightEnd(); if (HUB.marks) HUB.marks = HUB.marks.filter(m => !m.hw3); HW.w3marks = null; G.SAVE.markDirty(); done(); }; if (kid.length) G.STORY.later(30, () => G.DLG.start(kid, go)); else go(); }); }
    const intro = [say('maho', '（回頭）……蒼真大人？！你們來了！'), say('maho', '鬼……好多鬼，從山上下來的！村長帶著男人們去堵山路，到現在都沒回來！'),
      say('kota', '（從水車後面探頭）蒼真哥！我娘還在屋裡！門被鬼堵住了，她推不開門！'), 蒼('小太，回水車後面。數到一百之前不准出來。'), say('kota', '……一、二、三……'),
      丸('這些鬼不是黃泉來的。它們身上沒有死人的味道。……是被趕下山的。'), 雪('黃泉之氣漫上山，山裡的鬼族待不住，往下逃——撞進了村子。'),
      ...P('ibaraki', '茨木', '（握緊拳頭）……鬼族的小崽子，被嚇得亂竄。這不是牠們的錯，可是傷了人，就是牠們的錯。')];
    if (s3.chief) return boss(); if (f.hw3_intro) return marks(); G.DLG.start(intro, () => { f.hw3_intro = 1; G.SAVE.markDirty(); marks(); }); }

  /* ======================= 九、W4　妖氣壁 ======================= */
  function w4(q, done) { H.x = 812; H.y = 890; H.face = -1; G.DLG.start([
      nar('（城南的街道盡頭，一道紫黑色的牆從地面升到天上，牆裡飄著黑色的符紙。）'), nar('（牆的另一邊，看得到城的屋頂在燒。聽得到聲音——有人在喊，有東西在笑。）'),
      蒼('（伸手碰牆，手被彈開，掌心燒出一道黑痕）……'), 丸('別碰！這東西吃人的力氣。'),
      雪('（閉上眼睛）牆上的符……是九字。臨、兵、鬥、者、皆、陣、列、在、前——每一個字，都是倒著寫的。'), 雪('倒著寫的九字，不是用來護身的。是用來「關門」的。把門關上，讓裡面的東西長大。'),
      ...P('kuzuha', '葛葉', '狐族的燈照不穿。……這種術，我只在一個人身上見過。'), ...(inP('kuzuha') ? [蒼('道摩。'), say('kuzuha', '不。比道摩粗暴。道摩的術是一張紙，這是一面牆。……用的人，力氣很大，心很急。')] : []),
      nar('（牆裡傳出一個男人的聲音，懶洋洋的：「神社的劍士？聽說你很能打。可惜，這座城現在不歡迎你。」）'),
      nar('（「慢慢在外面等吧。等裡面的門開好了，我會請你進來——當祭品。」）'),
      ...P('ibaraki', '茨木', '（一拳砸在牆上，被彈飛）……混帳！滾出來！'), 雪('沒用的。……蒼真，倒著的九字，只有一個人解得開。'), 雪('寫正九字的人。……陰陽寮的安倍晴明。他在出雲。'),
      雪('時雨大人在神社搭了臨時的傳送陣。回神社吧。')], done); }

  /* ======================= 十、W5　晴明的破邪符 ======================= */
  const IZ = () => !!F().boss_D_IZUMO_04;
  function w5a(q, done) { HW.w5mark = () => { if (SC.id !== 'hub_shrine' || !HUB.marks || HUB.marks.some(m => m.id === 'hw5')) return;
      HUB.marks.push({ id: 'hw5', x: 1110, y: 640, label: '臨時傳送陣・出雲', kind: 'look', main: true, run: () => G.DLG.start([
        say('shigure', '傳送陣只剩這一座能用了。城裡的那些……全被黑水淹了。'), say('shigure', IZ() ? '出雲大社的入口，晴明大人說他會在那裡等你們。' : '出雲大社……裡面還有很多妖怪。晴明大人在最深處。'),
        { choice: [{ label: '出發', then: [act(() => { HUB.marks = HUB.marks.filter(m => m.id !== 'hw5'); done(); HUB.travel(0, '傳送陣的光把你們包住——再睜眼時，已經是出雲的山門。', [], 'D_IZUMO_01'); })] }, { label: '再準備一下', then: [] }] }]) }); };
    HW.w5mark(); }
  const seimei = done => G.DLG.start([
      say('seimei', '（背對著你們，看著一盆水）兩岸城的方向，天是紫的。……你們是為那道牆來的。'), say('seimei', '倒九字。陰陽寮兩百年前就禁了。會用的人，我知道的只有一個門派——道摩的門下。'),
      say('seimei', '黑符……不，黑符沒這麼大的力氣。是他的雙胞胎哥哥，「玄符」。兩個人長得一模一樣，連陰陽寮的人都分不清。當年一起被除名的，就是這對兄弟。'),
      DN('c9_s_bounty') ? say('seimei', '你殺了黑符。玄符會恨你一輩子——你殺的，是他在這世上唯一的親人。……他越恨，越容易犯錯。') : say('seimei', '弟弟還在外面躲，哥哥卻自己出手。……玄符急了。他要的東西，就在城裡。'),
      蒼('他要什麼？'), say('seimei', '倒九字是「關門養東西」的術。他在城裡養一道門——第二道黃泉口。'),
      say('seimei', '後山的封印石碎了，黃泉的門只會開在後山。可是如果城裡也有一道，大禍津日就能從兩邊出來。'), 雪('……兩邊。後山一邊，城裡一邊。'),
      say('seimei', '（遞出一張符）正九字。貼在牆的正中央，我寫的字會把他的字一個一個翻回來。'), say('seimei', '……巫女，你的手。'), 雪('（把手藏到身後）……沒事。'),
      say('seimei', '你撐不了多久。快去。'), act(() => { F().hw_ofuda = 1; G.SAVE.markDirty(); G.UI.banner('獲得　晴明的破邪符', '貼在兩岸城的妖氣牆上'); })], done);
  function w5b(q, done) { seimei(done); }
  function w5c(q, done) { let st = null;   /* r3.284.0：劇情優先——不必先打倒晴明；晴明站在殿前直接對話（193 擋下這一趟的頭目） */
    const put = () => { const d = SC.def, c = (d.nodes && d.nodes.center) || [d.w / 2, d.h / 2], p = (SC.snap && SC.snap(c[0] + 120, c[1], 'open', 160)) || [c[0] + 120, c[1]];
      st = { anim: 'b_seimei', hk: 1.0, nat: 1, name: '安倍晴明', pid: 'seimei', x: p[0], y: p[1], face: -1, _jw: 1 }; G.NPC.push(st);
      const o = st; Promise.resolve(G.ANIM.load('b_seimei')).then(u => { if (!u || !u.act) return; const c = Object.keys(u.act).find(n => /idle/.test(n) && /left|right|3q/.test(n)) || Object.keys(u.act).find(n => /idle|stand|wait/.test(n)) || Object.keys(u.act)[0]; o.clip = u.act[c]; o.u = u; }, () => 0); };   /* r3.285.0：沒載動作圖時晴明不會畫出來 */
    const go = () => { if (SC.id !== 'D_IZUMO_04') return; if (G.E.some(e => e.bb && e.hp > 0) || G.DLG.active()) return G.STORY.later(60, go); if (!st && !IZ()) put();
      const first = IZ() ? [] : [say('seimei', '（轉過身）不用拔刀。今天，你們不是來跟我比試的。'), say('seimei', '比試，等這件事了結再說。')];
      if (first.length) G.DLG.start(first, () => seimei(done)); else seimei(done); }; if (G.BOSS && G.BOSS.load) Promise.resolve(G.BOSS.load('seimei')).catch(() => 0); go(); }

  /* ======================= 十一、W6　反擊開始 ======================= */
  function w6a(q, done) { H.x = 812; H.y = 890; H.face = -1; G.DLG.start([
      say('magoroku', '（在牆前等著，手臂吊著）神社的劍士。我們等你很久了。'), 蒼('你的手——'), say('magoroku', '還有一隻。夠了。……城裡還有人。躲在倉庫、躲在井裡。我數過，至少三十個沒逃出來。'),
      say('magoroku', '牆一破，我們就進去。'), nar('（你把晴明的符貼上牆。）'), nar('（符上的字一個一個亮起來。牆上倒著的九字開始轉，一個、兩個……轉正的字，像玻璃一樣碎掉。）'),
      nar('（牆破了一個洞。洞後面，是燒成焦土的城。）'), say('fumiya', '（站在隊伍最後，聲音發抖）……私塾。私塾不見了。')], () => {
      F().hw_break = 1; G.SAVE.markDirty(); SC.shake = 10; HW.pendNext = done; SC.trans = { t: 0, to: ID, at: [180, 612] }; }); }
  function w6b(q, done) { if (HW.fight) return; Q.load(['yomigun', 'shikome', 'skelgun', 'hannya']);
    const go = () => HW.startFight({ map: ID, title: '奪回西口', sub: '把亡者趕出西口', from: [[560, 600], [600, 640], [520, 570]],
      waves: [{ t: ['yomigun'], n: 5 }, { t: ['shikome', 'shikome', 'skelgun'], n: 5 }, { t: ['yomigun'], n: 4, elite: '般若', eliteT: 'hannya', eliteSub: '戴著祭典面具的影子',
        onElite: () => G.STORY.later(20, () => G.DLG.start([nar('（一個戴著般若面的影子從十字路口走來，面具底下流著黑水。）'), 雪('那個面……是城裡祭典用的面具。它戴著祭典的面具……它是城裡的人。'), 丸('……曾經是。')])) }],
      onWin: () => { HW.prop('fort_ours', 150, 600, 330); HW.wp('war_abatis', 340, 588, 0.9); HW.wp('war_abatis', 340, 644, 0.9); HW.wp('war_brazier', 250, 662, 0.9); HW.wp('war_banner_ours', 90, 566, 0.8);
        G.DLG.start([say('magoroku', '（把一面破旗插在西口）——這裡，從今天起是我們的。'), say('magoroku', '冬馬，拒馬兩座，擺在東邊。篝火生起來，傷兵輪流烤。'), say('toma', '是！'),
          say('kagetsuna', '（從神社趕來，帶著兩車兵糧）兵糧我帶來了。神社的人省下來的。'), say('kagetsuna', '孫六，這座本陣交給你。'), say('magoroku', '大人呢？'),
          say('kagetsuna', '我在城裡出生，在城裡長大。……城裡哪條巷子通哪裡，我比誰都清楚。我留下來畫地圖。'),
          雪('（看著城北的方向，臉色蒼白）……蒼真。那邊，城門前面。'), 雪('有一道門。不是城門。是在地底下開的門……跟後山一樣的味道，可是更新、更餓。'), 雪('玄符在餵它。用城裡的死人。'),
          蒼('那我們現在就去——'), 雪('（抓住他的袖子）不行。現在打進去，門會「吃」掉打進去的人。'), 雪('要先把後山那一道關上。兩道門是連著的。後山那道關上，這道就餓了。……那時候才打得贏。'),
          say('magoroku', '……所以，你們要下黃泉。'), say('magoroku', '去吧。這裡我守。……神社的劍士，回來的時候，記得從西口進城。我會在這裡。')], () => { fightEnd(); done(); }); } });
    const intro = () => G.DLG.start([say('toma', '（從倒塌的倉庫裡拖出一個人）隊長！有人！還活著！'), say('magoroku', '好！先扛去後面。——弓組！上屋頂，還站著的屋頂！')], go);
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
  if (HUB.OP && HUB.OP[11]) HUB.OP[11].lines = [
    雪('（神社的避難所。帳篷之間，人們輪流守夜。）'), 丸('風裡有死人的味道。……從城的方向，也從後山。'),
    雪('黃泉之氣不只灌進城裡。後山的封印石……已經撐不住了。'), say('magoroku', '（從城裡回來報信，滿身是灰）本陣守得住。可是城北那道門，每天都在變大。'),
    雪('所以，要先關上後山那一道。'), 雪('蒼真，黃泉的門也一樣。我跟你一起下去。'), 蒼('太危險了。'), 雪('黃泉的門，只有「器」打得開。……也只有「器」關得上。')];
  { const q = Q.by.c11_m1; if (q) { q.desc = '在本陣與避難所，看看大家。'; q.steps[0] = { t: 'fn', map: 'hub_shrine', text: '在避難所把三份藥分給大家', _si: 0, run: Q.refuge11, lines: [], spots: [   /* r3.291.0：_si＝對上 ch11 的 s0／spot 台詞；r3.847.0：五頂帳篷、三份藥（54_story_c） */
      { lines: [] }, { lines: [say('fumiya', '名字我都記下了。二十四個人，十三個名字。……剩下的，我會一個一個問回來。')] }, { lines: [say('kagetsuna', '城交給孫六，避難所交給我。……你去做你該做的事。')] }] }; } }
  { const q = Q.by.c11_s_souls; if (q) { q.desc = '亡魂跟著避難民來到了神社。'; q.giver = Object.assign({}, q.giver, { need: () => DN('c11_m1'), map: 'hub_shrine', at: [1060, 600], dy: 0, dx: 0, lines: [say('hoan', '黃泉的門開了，跟著避難民來的……還有很多找不到路的人。'), say('hoan', '老夫治得了病，治不了這個。神社的人，拜託了。')] });
      /* r3.796.0：亡魂在參道上漂，想從鳥居出去卻找不到路；追上去打散它們＝淨化（光柱＋魂往上升）；讓它們飄出鳥居就又迷路回來（356 chase purify） */
      q.steps = [{ t: 'fn', map: 'hub_shrine', at: [800, 820], text: '淨化參道上迷途的亡魂', run: (q2, done) => { if (!G.QSTAGE) return done();
        G.QSTAGE.chase({ map: 'hub_shrine', exit: [800, 900], runners: { foes: ['onryo', 'aoonryo'], n: 5 }, purify: 1, runSpd: 1.0, orb: 'wisp', orbTint: '170,200,255',
          title: '淨化迷途的亡魂', sub: '它們想出鳥居，卻找不到路', barLabel: '淨化亡魂', gotText: '淨化了一個', escTitle: '飄出鳥居又迷路了', doneTitle: '亡魂都走了',
          lines: { start: ['xue', '它們不是壞的……只是找不到路。送它們走吧。'], esc: ['xue', '……又飄回來了。'] } }, done); } },
        { t: 'talk', map: 'hub_shrine', at: [1060, 600], u: 'n_hoan', name: '蓬庵', pid: 'hoan', text: '回報蓬庵', lines: [say('hoan', '……他們走了。'), say('hoan', '老夫看見一個孩子對我揮手。是三十年前沒救回來的那個。')] }]; } }
  /* 第 11 章的順序：分藥 → 送走亡魂 → 茂兵衛爺的地圖、小雪半夜不見了 → 白丸帶路到後山、挖出遺物 →（回神社在燈下打開）→ 一起下黃泉。
   *  做過亡魂、遺物的存檔，那幾步自動跳過；已經下去過的（原本的第 2 步）接到最後一步，不會倒退 */
  { const q = Q.by.c11_m1, G1 = Q.by.c11_s_souls, L9 = v => (typeof v === 'function' ? v() : v) || []; if (q && G1 && Q.seek11 && Q.relic11a) { const meet = q.steps[1], down = () => { F().c11go = 1; G.SAVE.markDirty(); HUB.travel(11, '小雪領著你們走進後山。封印石的裂縫裡吹出冰冷的風，路，一直往下……', []); }, late = () => C9('c10_xue') === 'ask', C9 = k => Q.choice(k);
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
      for (const m of Q.marks) if (m.q && !/^hw|^c11_m/.test(m.q.id)) { if (m.n && AMB) AMB.remove(m.n); m.dead = 1; }
      Q.marks = Q.marks.filter(m => !m.dead); if (HUB.marks) HUB.marks = HUB.marks.filter(m => !m.dead && (m.q ? /^hw|^c11_m/.test(m.q.id) : m.hw)); } } catch (e) { console.warn('hw prune', e); } };
})();

/* ===== r3.560 合併：原 158_hubwar2.js 全文（逐字搬入；本來就緊鄰載入，順序不變。原檔移到 js/_off 保留） ===== */
try {
(function () {
  const HW = G.HW, Q = G.QST, SC = G.SC, H = G.H, A = G.ANIM, ctx = G.ctx; if (!HW || !Q || !Q.add) return;
  const F = () => G.SAVE.data.flags, say = (who, text) => ({ who, text }), nar = t => say('', t), act = fn => ({ do: fn });
  const DN = id => Q.isDone(id), AC = id => Q.active(id), TK = 1000 / 60, HH = () => G.HERO_H, S = y => SC.depth(y), ID = 'hub_city';
  const inP = id => !!(G.PARTY && G.PARTY.list && G.PARTY.list.some(m => m.id === id)), P = (id, who, t) => inP(id) ? [say(who, t)] : [];
  const 雪 = t => say('xue', t), 丸 = t => say('shiro', t), 蒼 = t => say('soma', t);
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
  const gd = () => (G.GDIFF && G.GDIFF.cur ? G.GDIFF.cur() : { hp: 1, atk: 1 });
  const refHp = () => (70 + 30 * (lv() - 1)) * (G.EHP || 1) * gd().hp, refAtk = () => (10 + 4 * (lv() - 1)) * gd().atk;
  const opt = (e, frac, face) => ({ party: { face }, atk: refHp() * frac / Math.max(0.05, 1 - (e.def || 0) / ((e.def || 0) + 80)), crit: 5, critD: 150 });
  const dist = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 1.4);
  const live = e => e && e.st !== 'dead' && e.hp > 0;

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
  const extraSay = () => [held('mo') && [say('槍足輕', '紅葉河原那天，我也在！')], held('mn') && [say('弓足輕', '月夜城的門修好了，我們就過來了。')], held('mo') && held('mn') && [say('toma', '隊長，今晚不只七個半了！'), say('magoroku', '……少囉唆。站好。')], camp('c2') && [say('五平', '米！兩個村子湊的！'), say('真穗', '他那邊三袋，我們這邊四袋。'), say('五平', '三袋半！')], camp('c4') && [say('heihachi', '南大街的拒馬，我們昨晚挖鬆了一座。一推就倒。')]].filter(Boolean).flat();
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
    return [nar('（核心的帷幕被撕開。一個男人踩著碎掉的本陣幕走出來，臉——跟黑符一模一樣。）'), say('kurofu', '……進來了啊。晴明那個老頭，還活著。'),
      ...(k ? [蒼('（愣住）……黑符？你不是——'), say('kurofu', '死了？對，我弟弟死了。死在共岸的河灣，被一個神社的小鬼砍死。'), say('kurofu', '我們同一天出生，同一天被逐出陰陽寮。他的字寫得比我好……從小，就是我替他打架。'), say('kurofu', '今天，我也替他打這一場。')]
        : [蒼('……黑符？'), say('kurofu', '認錯人了。我是他哥哥。那傢伙膽子小，到現在還在外面躲。……也好，這座城的功勞，我一個人拿。')]),
      ...(tide === 'refuse' ? [say('kurofu', '（舉起半顆發光的碎片）你們藏在奉行所的東西，我拿到了。這就是門的「鑰匙」。'), say('kagetsuna', '（從後面追上來，臉色發白）……那是我收著的。對不起。')]
        : [say('kurofu', '碎片給了海神？……沒關係。死人夠多，門自己也長得出來。')]),
      蒼('城裡的人，是你殺的。'), say('kurofu', '是黃泉殺的。我只是……沒攔著。'), say('kurofu', '（撒出一把黑符）起來吧，鬼族的孩子們。這座城，從今天起是你們的了。')]; }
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
  const ALLY = { kama1: { key: 'b_kama', pre: 'kama1_', suf: '_left3q', nat: -1, sz: 1.0, run: 'run', atk: 'spin', fx: 'kama_spin_wake', cd: 170, m: 0.55, r: 1.2 },
    kama2: { key: 'b_kama', pre: 'kama2_', suf: '_left3q', nat: -1, sz: 0.95, run: 'run', atk: 'storm', fx: 'kama_storm_cuts', cd: 150, m: 0.3, r: 1.2, hits: 3 },
    kama3: { key: 'b_kama', pre: 'kama3_', suf: '_left3q', nat: -1, sz: 0.85, run: 'run', atk: 'heal', fx: 'kama_medicine_fog', cd: 420, heal: 1 },
    kappa: { key: 'b_kappa', pre: 'kappataisho_', suf: '_right3q', nat: 1, sz: 1.15, run: 'walk', atk: 'push', fx: 'kappataisho_water_splash', cd: 200, m: 0.7, r: 1.3 } };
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
    ctx.save(); ctx.globalAlpha = 0.3; ctx.fillStyle = '#140e08'; ctx.beginPath(); ctx.ellipse(a.x, a.y, HH() * s * 0.22, HH() * s * 0.06, 0, 0, 6.283); ctx.fill(); ctx.restore();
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
    if (W.dur <= 0 && !W.fail && !W.res) { W.fail = 1; W.res = 'fail'; const again = W.again; end(true); G.DLG.start([nar('（本陣的旗倒了。拒馬被衝開，傷兵往神社的方向退。）'), say('magoroku', '……退！全員退到西口外面！'), say('magoroku', '（喘著氣）神社的劍士，再來一次。這一次，本陣我親自守。')], () => { H.x = 180; H.y = 612; H.face = 1; again && G.STORY.later(30, again); }); } }
  function end(keepAllies) { W.on = false; G.E = G.E.filter(e => !e.hw7); W.units = []; W.objs = []; W.bolts = []; W.warns = []; W.boss = null; if (!keepAllies) { for (const a of W.allies) if (a.amb && G.AMB) G.AMB.remove(a.amb); G.NPC = G.NPC.filter(n => !n.hwA); W.allies = []; } safeOn(); }
  function start(ph, done, again, keepA) { reset(keepA); W.on = true; W.ph = ph; W.done = done; W.again = again; W.rice = ph === 2 ? 360 : 300 + (camp('c2') ? 200 : 0); W.eq = 0; W.sq = 0; W.dur = 100; W.t = 0; W.sp = { s: 360, e: ph === 2 ? 240 : 900 }; W.sOff = 0; W.bossT = 0; W.bossDone = 0; W.eT = 0; W.fail = 0; W.res = 0; W.resp = []; W.ord = 'hold';
    safeOff(); Q.load(['yaribushi', 'ashiyumi', 'ashigun', 'yomigun'].concat(ph === 1 ? FOES.s : FOES.e)).then(() => { if (!W.on) return; defenders(); extra(); forts(); }); }

  /* ======================= 八、畫面 ======================= */
  (function hook() { if (!(G.OCC && G.OCC.add && G.drawFx && G.PARTY && G.PARTY.tap && G.drawNpc && G.drawOni)) return setTimeout(hook, 40);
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
    return [nar('（玄符跪在地上。身上的符紙一張一張燒起來。）'), say('kurofu', '……門……還沒開好……道摩大人……'),
      k ? say('kurofu', '……弟弟。哥哥……還是沒替你打贏。') : say('kurofu', '……黑符，別回來。這座城……不是我們的。'),
      say('kurofu', '你們以為打倒我就結束了？……北邊的門，現在不靠我也活得下去。它餓了，它會自己找吃的。'), nar('（玄符化成一堆黑符，被風吹散。）'),
      ...(tide === 'refuse' ? [nar('（碎片滾到景綱腳邊。景綱彎腰撿起來，握得很緊。）'), say('kagetsuna', '這次，我親手交給神社。')] : []),
      say('toma', '（從南大街跑上來，揮著槍）隊長！南邊……南邊的旗子倒了！'), say('magoroku', '（遠遠地）把我們的旗插上去！快！')]; };
  const eastEnd = () => [nar('（妖穴的核心碎了。裂口還在冒黑霧。）'), 雪('（走到裂口前，把手按在地上）……這裡不是門。是門的「根」。'),
    nar('（白光從小雪的掌心往外擴散，黑霧一層層退開。妖穴變成了一片焦土。）'), 雪('（站起來，看向北方）……還有一條根，在北邊。'),
    say('kappa_general', '（從運河裡探出頭）哈！東邊乾淨了！人類，下一個在哪？'), say('magoroku', '……北面。城門前。'), say('magoroku', '今晚先休息。天亮之前，我們打最後一場。')];
  function w7a(q, done) { G.DLG.start([
      say('toma', '（看見你們從西口走來，愣住，然後大喊）隊長！神社的劍士回來了！他們回來了！'), say('magoroku', '（從拒馬後面站起來，手臂的布換過三次了）……慢。'), say('magoroku', '你們走了七天。七天，這座本陣被打了二十一次。'),
      蒼('守住了。'), say('magoroku', '（哼了一聲，嘴角卻在笑）廢話。'), 雪('後山的門關上了。……城北那一道，現在餓了。'),
      say('kagetsuna', '（攤開一張手畫的地圖）城北的門，玄符的人守著兩條路：南大街，還有東邊的焦土。'), say('kagetsuna', '南大街上是道摩軍的本陣。東邊……是妖穴。黃泉之氣從地底噴出來的地方，一直有東西爬出來。'),
      say('kagetsuna', '先打南。玄符在南邊。打下南邊，城北的門就沒人餵了。'), ...P('ibaraki', '茨木', '（看著東邊的黑霧）……東邊那個洞，連鬼族都不想靠近。'),
      say('fumiya', '（抱著帳冊，眼睛很紅）……蒼真。我把名字都問回來了。二十四個人，二十四個名字。'), say('fumiya', '等城回來，我要把它們刻在私塾的門柱上。')], done); }
  function w7b(q, done) { if (S7().south) return done(); const go = () => start(1, done, () => w7b(q, done));
    if (F().hw7b_intro) return go(); G.DLG.start([
      say('magoroku', '本陣的兵，分你一半指揮。'), ...extraSay(), say('magoroku', '兵糧在這裡。看到左邊的令牌了嗎——槍、弓、鐵砲。有兵糧，就能叫出一隊。'), say('magoroku', '下令「攻南」，他們就沿著大街打過去；「守」，就守在拒馬後面。'),
      say('toma', '篝火旁邊站一會兒，傷會好得快。……隊長說的。'), say('magoroku', '我沒說過。'), say('magoroku', '南方的本陣前面有' + (camp('c4') ? '兩' : '三') + '座拒馬。不先打壞，碰不到他們的幕。'),
      say('magoroku', '還有——本陣要是被衝破，就全部退回西口外面。別逞強。'), 蒼('知道了。'), act(() => { F().hw7b_intro = 1; G.SAVE.markDirty(); })], go); }
  function w7c(q, done) { if (S7().east) return done(); const go = () => { start(2, done, () => w7c(q, done)); placeAllies(); };
    if (F().hw7c_intro) return go(); reset(); W.on = false; H.x = 1000; H.y = 430; H.face = 1; G.CAMLOOK = { x: 1400, y: 540 };
    const ld = ['b_kama', 'b_kappa'].map(k => Promise.resolve(A.load && A.load(k)).catch(() => 0)); let k1, k2, k3, kp;
    Promise.all(ld).then(() => { k1 = addAlly('kama1', 1650, 540); k2 = addAlly('kama2', 1660, 590); k3 = addAlly('kama3', 1650, 640); for (const a of [k1, k2, k3]) a.clip = 'run';
      HW.run([{ wait: 30 }, { say: [nar('（東邊的焦土上，妖穴噴出的黑霧，突然被一陣風吹散。）'), nar('（風裡，三道翠綠的影子。）')] },
        { wait: 90, tick: t => { for (const [a, x, y] of [[k1, 1430, 560], [k2, 1480, 610], [k3, 1530, 650]]) { const dx = x - a.x, dy = y - a.y, d = Math.hypot(dx, dy); if (d > 3) { a.x += dx / d * 3.2; a.y += dy / d * 3.2; a.face = -1; a.ft++; } else a.clip = 'idle'; } } },
        { say: [say('kamaitachi', '（長兄落在東面街口，背上的藥袋晃了晃）風乾淨了。……還差一點。'), nar('（次兄沒有說話。刀光一閃，撲上來的醜女被切成兩半。）')], fn: () => { k2.clip = 'storm'; k2.ft = 0; aFx('b_kama', 'kama_storm_cuts', 1420, 600, 1.1, 34); } },
        { wait: 40, fn: () => { kp = addAlly('kappa', 1300, 700); kp.clip = 'idle'; aFx('b_kappa', 'kappataisho_water_splash', 1300, 700, 1.2, 36); }, tick: t => { if (kp) { kp.y = 700 - Math.min(40, t) * 1.2; } } },
        { say: () => [nar('（運河裡冒出一排綠色的頭。）'), say('kappa_general', '喂——！人類！河是我們的地盤！誰准你們把河弄髒的！')] },
        { wait: 60, fn: () => { addAmbAlly('n_t_fox_elder', 1600, 600, '狐族長者', 'fox'); addAmbAlly('n_sagitsune', 1630, 650, '砂狐', 'fox'); if (F().oniFriend) addAmbAlly('n_t_oni_veteran', 1560, 700, '鬼鍛冶權六', 'oni'); } },
        { say: () => [say('fox_elder', '（砂狐扶著狐族長者，從東面入口走進來）人類守城西，我們妖怪守城東。……當年說好的。'), say('sagitsune', '（對蒼真眨眼）珍品攤我暫時收了。現在賣的是狐火，一盞不收錢。'),
          ...(F().foxFriend ? [say('fox_elder', '九尾大人說，那個巫女的城，就是狐族的城。')] : []), ...(F().kappaFriend ? [say('kappa_general', '恩人的城！河童一族，一步都不退！')] : []),
          ...(F().oniFriend ? [nar('（北面的巷子裡傳來一聲大吼：「鬼族的刀，借你們用！」權六扛著大槌殺了出來。）'), say('magoroku', '（看著權六身後的鬼族，沉默了很久）……炭里那份文書，「鬼族盜火」，是我寫的。'),
            say('magoroku', '我錯了。這句話，我欠了很久。'), say('gonroku', '……哼。那就用槍還。今晚別讓我們的刀白跑一趟。')] : []),
          ...(!F().foxFriend && !F().kappaFriend && !F().oniFriend ? [say('fox_elder', '……我們跟人類不熟。可是黃泉，是所有活著的東西的敵人。')] : []),
          ...P('ibaraki', '茨木', '（看著妖怪們擺開陣勢）……人和妖，站在同一條街上。三百年了，我第一次看到。'), 雪('伊邪那美大人說的……「只要有人願意分擔」。'),
          say('kamaitachi', '妖穴交給我們。你們顧好自己的本陣。'), act(() => { F().hw7c_intro = 1; G.SAVE.markDirty(); })] }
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
  (function hkEV() { if (!G.EV || !G.EV.world) return setTimeout(hkEV, 60); const w0 = G.EV.world; G.EV.world = function () { const w = w0.apply(this, arguments), p = HW.phase();
      if (w && w.map === ID && !w.done && (p === 'sealed' || p === 'w6' || p === 'base' || p === 'battle')) { w.done = 1; w.until = Math.min(w.until || 0, Date.now() + 120000); } return w; }; })();
  HW.W7 = { start, deploy, setOrd, capture, w7a, w7b, w7c, reset, addAlly, addAmbAlly, aFx, stepAllies, drawFx, W };
})();
} catch (e) { console.error('157_hubwar 原158段', e); }

/* ===== r3.560 合併：原 159_hubwar3.js 全文（逐字搬入；本來就緊鄰載入，順序不變。原檔移到 js/_off 保留） ===== */
try {
(function () {
  const HW = G.HW, Q = G.QST, SC = G.SC, H = G.H, A = G.ANIM, ctx = G.ctx, HUB = G.HUB; if (!HW || !HW.W7 || !Q || !Q.add) return;
  const F = () => G.SAVE.data.flags, say = (who, text) => ({ who, text }), nar = t => say('', t), act = fn => ({ do: fn });
  const DN = id => Q.isDone(id), AC = id => Q.active(id), HH = () => G.HERO_H, S = y => SC.depth(y), ID = 'hub_city';
  const inP = id => !!(G.PARTY && G.PARTY.list && G.PARTY.list.some(m => m.id === id)), P = (id, who, t) => inP(id) ? [say(who, t)] : [];
  const 雪 = t => say('xue', t), 丸 = t => say('shiro', t), 蒼 = t => say('soma', t);
  const W7 = HW.W7, live = e => e && e.st !== 'dead' && e.hp > 0;

  /* ======================= 一、W8 狀態與場地 ======================= */
  const W8 = HW.w8 = { zone: false, fight: false, boss: null, read: 0, shadows: [], shout: null, dawn: 0, lastW: -2 };
  const ZR = [612, 238, 1000, 642];   /* 城門前廣場：四個路口被妖氣牆封住 */
  const wk0 = SC.walkable.bind(SC), rm0 = SC.room.bind(SC), inZ = (x, y) => x >= ZR[0] && x <= ZR[2] && y >= ZR[1] && y <= ZR[3];
  SC.walkable = function (x, y) { if (W8.zone && SC.id === ID && !inZ(x, y)) return false; return wk0(x, y); };
  SC.room = function (x, y) { if (W8.zone && SC.id === ID && !inZ(x, y)) return 0; return rm0(x, y); };
  function safeOff() { const d = SC.def; if (!d._hwS) d._hwS = { safe: d.safe, town: d.town }; d.safe = false; d.town = false; if (W8.lv0 === undefined) { W8.lv0 = d.lv; d.lv = Math.max(d.lv || 1, (G.RPG.d().lv || 1) - 1); } if (G.AMB) { G.AMB.bubs = []; G.AMB.chatT = 99999; } }
  function safeOn() { const d = SC.def; if (d && d._hwS) { d.safe = d._hwS.safe; d.town = d._hwS.town; delete d._hwS; } if (d && W8.lv0 !== undefined) { d.lv = W8.lv0; W8.lv0 = undefined; } if (G.AMB) G.AMB.chatT = 400; }
  function stopAll() { if (W8.shadows.length) { G.CAMLOOK = null; shRm(); } W8.gOn = 0; W8.zone = false; W8.fight = false; W8.boss = null; W8.shadows = []; W8.shout = null; HW.fight = null; G.E = G.E.filter(e => !e.hwq && !e.hw8); safeOn(); }
  const shout = (who, text) => { W8.shout = { who, text, t: 200 }; };
  const loadAllies = () => Promise.all(['b_kama', 'b_kappa'].map(k => Promise.resolve(A.load && A.load(k)).catch(() => 0)));
  function allies(at) { const W = W7.W, [x, y] = at; if (W.allies.length) { W.allies.forEach((a, i) => { const o = a.amb || a; if (!o) return; o.x = x + (i % 2 ? 1 : -1) * (80 + i * 22); o.y = y + (i % 3 - 1) * 26; }); return; }
    W7.addAlly('kama1', x - 90, y - 30); W7.addAlly('kama2', x - 120, y + 10); W7.addAlly('kama3', x - 60, y + 30); W7.addAlly('kappa', x + 110, y + 10);
    W7.addAmbAlly('n_t_fox_elder', x + 150, y - 30, '狐族長者', 'fox'); W7.addAmbAlly('n_sagitsune', x + 180, y + 20, '砂狐', 'fox'); }

  /* ======================= 二、W8 劇情 ======================= */
  function w8a(q, done) { H.x = 260; H.y = 620; H.face = 1; loadAllies().then(() => { allies([460, 610]);
    G.DLG.start([nar('（深夜。本陣的篝火燒得很旺。孫六、冬馬、景綱、文也，還有東面來的妖怪們，全都圍在火堆旁。）'),
      say('magoroku', '所有人聽好。城北的門，是最後一個。'), say('magoroku', '……打完這一場，天就亮了。我保證。'), say('toma', '隊長，你從來不保證任何事。'), say('magoroku', '所以這一次，算數。'),
      say('kappa_general', '（把一桶水往火堆旁一放）火車那種東西，交給河童。牠們怕水怕得要命。'), say('kamaitachi', '風會把妖氣吹開一條路。……我們走在最前面。'),
      say('fumiya', '（把《神諭之地記》放進懷裡）……我也要去。'), 蒼('文也，你不會打——'), say('fumiya', '我不打。我要看。……三百年後有人問「兩岸城是怎麼回來的」，總要有人寫得出來。'),
      say('kagetsuna', '（拍了拍文也的肩膀）讓他去。這座城的事，該有人記著。'), 雪('（走到蒼真身邊，小聲）……蒼真。門的後面，有一個很大的東西在看著我們。'), 雪('它在等我。'),
      Q.xue && Q.xue() >= 6 ? 雪('可是我不怕。你在旁邊。') : 雪('……我會站在你後面。這一次，我不躲。'), ...P('ibaraki', '茨木', '（把拳頭握得喀喀響）大禍津日神是吧。……三百年前欠的帳，今天先討一點利息。'), ...P('shion', '汐音', '（看著城裡的運河）河在城裡繞了一整圈才出海。……今晚，我想讓它乾乾淨淨地流出去。'),
      丸('走吧。天亮之前。')], done); }); }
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
  const CRY = [['鎌鼬', '左邊！'], ['河童大將', '火車怕水！讓開——'], ['孫六', '弓組，射般若的面！'], ['景綱', '城門右邊的巷子！它們從井裡出來了！'], ['冬馬', '隊長，兩邊都有！'], ['孫六', '後面！護住小雪姑娘！'], ['鎌鼬', '還有這麼多啊……風，再吹一次！'], ['小雪', '門……在發抖。它怕了！']];
  function w8b(q, done) { const go = () => { stopAll(); H.x = 800; H.y = 560; H.face = -1; W8.zone = true; W8.fight = true; W8.done = done; W8.lastW = -2; safeOff();
      Q.load(['ushioni', 'shikome', 'nue', 'kasha', 'hannya', 'yomigun', 'akahannya', 'gaki', 'skelgun']); loadAllies().then(() => allies([800, 600]));
      HW.startFight2({ map: ID, title: '奪回兩岸城', sub: '城門前的八道浪', label: '第', cap: 9, from: [[800, 300], [700, 330], [900, 330]], waves: WAVES.map(w => Object.assign({}, w)),
        onWin: () => G.DLG.start(faceLines(), startBoss) }); };
    G.DLG.start([nar('（城門前的廣場。四個路口同時升起紫黑色的牆，把你們關在裡面。）'), nar('（城門下，北方的妖穴張開了口——裡面爬出來的，不是一隻、兩隻。）'), say('magoroku', '退路沒了。……正好。'), 雪('來了！')], go); }
  /* 每波：援軍喊話；第 2 波河童大將噴水 */
  function waveTick() { const f = HW.fight; if (!f || !W8.fight || SC.id !== ID) return; if (f.w === W8.lastW || f.w < 0) return; W8.lastW = f.w; const c = CRY[f.w]; if (c) G.STORY.later(100, () => shout(c[0], c[1]));
    if (f.w === 1) G.STORY.later(300, () => { const L = G.E.filter(e => e.hwq && e.type === 'kasha' && live(e)); for (const e of L) { e.stun = Math.max(e.stun || 0, 180); W7.aFx('b_kappa', 'kappataisho_water_jet', e.x, e.y, 1, 40); } if (L.length) G.NUMS.push({ x: H.x, y: H.y - 90, v: '火車熄火', t: 0 }); }); }
  const faceLines = () => [nar('（最後一隻赤般若倒下。廣場安靜了一瞬。）'), nar('（妖穴的裂口張開。從裡面升起來的，不是妖怪，是一張臉。一張比城門還大的、沒有表情的臉。）'),
    say('大禍津日神・幻影', '……守珠的巫女。'), say('大禍津日神・幻影', '三百年。你們人類，換了十一個器。每一個都說「這次不一樣」。'),
    丸('（擋在小雪前面，全身的毛炸開）……我記得你。三百年前，你也是這樣說話的。'), say('大禍津日神・幻影', '狛犬。你又活下來了。……真可憐。'), 蒼('這座城不是你的。'), say('大禍津日神・幻影', '這座城的死人，是我的。')];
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
    G.DLG.start([say('大禍津日神・幻影', '（城裡所有的屋頂上，站起一排黑色的人影）……看看。這些都是你沒救到的人。'), 雪('……那件衣服，是城東染坊的……'),
      say('magoroku', '（大喊）不要看！那不是他們！他們的名字，文也記著！記著的人，就沒有被奪走！'), say('fumiya', '（翻開帳冊，手在抖，聲音卻越來越大）……'),
      ...NAMES.flatMap(n => [say('fumiya', n + '——'), act(pop)]), nar('（每念一個名字，一個黑影就散掉。最後一個黑影散掉時，幻影的臉裂開了一道縫。）'), say('fumiya', '……一個都沒漏。')], () => { shRm(); W8.shadows = []; G.CAMLOOK = null; }); }
  function winBoss() { const done = W8.done; W8.done = null; W8.fight = false; W8.boss = null; HW.fight = null;
    G.DLG.start([say('大禍津日神・幻影', '……有趣。人類，用「名字」來對付我。'), say('大禍津日神・幻影', '我在終焉高台等你們。到那時……你們還記得多少名字？'),
      nar('（臉碎裂了。北方的妖穴被白光吞沒。）'), act(() => { W8.zone = false; W8.dawn = 1; for (const n of HW.props) if (n.hwF === 'n' && n.hwimg) n.hwimg = n.hwimg.replace('_on', '_off'); }),
      nar('（紫黑色的碗，從城的上空裂開。第一道陽光照在城門前的石階上。）'), say('toma', '……天亮了。隊長，天亮了！'), ...P('shion', '汐音', '（聽著遠處的水聲）……運河又在流了，往海那邊。娘，城回來了。'), say('magoroku', '（坐倒在石階上，看著天）……哼。我說了，算數。'),
      say('kagetsuna', '（走到城門前，把城代的印舉起來）……兩岸城的各位。'), say('kagetsuna', '城，回來了。'), nar('（西口傳來歡呼。神社和水車村的人，正排著隊走進城。）')],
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
    G.DLG.start([nar('（三天後。城裡還在冒煙。燒黑的樑木橫在街上，城門口搭起了第一頂帳篷。）'),   /* r3.302.0：改成清理期——鷹架、店家回城移到全破後的「兩岸城復興」 */
      say('gonroku', '（把鐵砧從瓦礫裡拖出來）先打釘子。房子，等瓦礫清完再說。'), say('kamaitachi', '（三兄弟在屋頂上把燒焦的瓦片掃下來）風會幫你們把灰吹走。'), say('kappa_general', '（在運河裡撈出一塊門板）河堵了。……先撈，撈完再說。'),
      say('umeno', '（被冬馬扶著，站在家門口看了很久）……門燒了，牆還在。'), say('umeno', '我先回神社。等這裡能住人了，再帶柚吉回來。'), say('yuzukichi', '小黑！'), nar('（一隻黑貓從燒黑的屋簷上跳下來，蹭了蹭柚吉的腳。）'),
      ...(DN('c9_s_cat') ? [say('nekomata', '……喵。我說過，牠會等你。')] : []), say('shigure', '（重新畫傳送陣）傳送陣修好了。行旅繪圖也重畫了——這次，把東面的妖怪町也畫進去。'),
      say('fumiya', '（坐在私塾的廢墟上寫字）《神諭之地記》新的一卷，我想好名字了。'), say('fumiya', '「名字」。'), say('magoroku', '（手臂還吊著，站在城門口）神社的劍士。'),
      say('magoroku', '……你下一次要去的地方，叫什麼？'), 蒼('立約殿。'), say('magoroku', '……那就去吧。城，我們守。這一次，換你回來的時候，城會比你走的時候更好。'),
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
    for (const o of LIVE) { if (!o.say || !o.u || G.DLG.active() || !G.NPC.includes(o)) continue; const s = S(o.y), p = SC.toScreen(o.x, o.y - HH() * s * o.hk * 1.35); if (p.x < 0 || p.x > G.LW || p.y < 0) continue;
      G.SUMI.bub(p.x, p.y, o.say, { a: o.sayT / 20, keep: 1 }); }
    const sh = W8.shout; if (sh && !G.DLG.active()) { ctx.save(); ctx.globalAlpha = Math.min(1, sh.t / 20); G.SUMI.note(sh.who + '：' + sh.text); ctx.restore(); } }
  /* 妖怪村：搬走的頭目不在村裡；「頭目失控」抽到他們 → 從兩岸城趕過來 */
  G.HWR = { moved: n => !!F().hw_reloc && RESN.includes(n),
    visitor(r) { if (!this.moved(r[0])) return null; const R = RES.find(x => x[0] === r[0]); if (!R) return null; const [n, key, ci, nat, hk] = R, x = H.x + 140, y = H.y;
      const o = { anim: key, hk, nat, name: n, x, y, hx: x, hy: y, face: -1, t: 0, lines: [], hwVis: 1 }; G.NPC.push(o); Promise.resolve(A.load(key)).then(u => { u = u || A.get(key); if (u) { o.u = u; o.clip = u.act[ci]; } }, () => 0);
      G.NUMS.push({ x, y: y - 90, v: n + '從兩岸城趕來了', t: 0 }); return o; } };

  /* ======================= 四、支線：河下游的孩子（鬼女） ======================= */
  Q.add({ id: 'hw_kijo', ch: 12, title: '河下游的孩子', desc: '鬼女的孩子被黑水捲走了。天亮了，該去找了。', reward: { exp: 900, gold: 800 },
    giver: { map: 'W_R01_01', at: 'east_arrival', dx: -120, u: null, name: '鬼女', need: () => DN('hw9') && !!F().kijo_met, lines: () => [say('鬼女', '（坐在山路口的石頭上，手裡還抓著那件小衣服）……你們說過，等天亮幫我找。'), say('鬼女', '……天亮很久了。'),
      ...P('ibaraki', '茨木', '我說過的話，我會做到。'), 雪('河往下流……我們順著河找。'), 蒼('從共岸的河灣開始。')] },
    steps: [{ t: 'talk', map: 'W_R02_06', at: 'center', u: 'n_t_kappa_mentor', name: '河童長者', pid: 'kappa_elder', text: '在共岸河灣打聽', lines: [nar('（河灘上有一隻小小的木屐。鞋帶是鬼族的結法。）'),
        say('kappa_elder', '三天前，有個鬼族的小娃被沖到這裡。河童們把他撈起來了……'), say('kappa_elder', '可是他不肯說話，一直往下游跑。')] },
      { t: 'talk', map: 'T_higashimura', at: 'center', u: 'n_p_gohei', name: '五平', pid: 'gohei', text: '到東村打聽', lines: [say('gohei', '有個長角的小孩，在我家的牛棚裡睡了兩晚。我餵他吃飯糰，他吃完就走了。'),
        say('gohei', '說要去「海那邊」找娘。……不對，他說娘在山上，可是山上很黑，他不敢回去。')] },
      { t: 'talk', map: 'W_R10_01', at: 'center', u: 'n_migiwae', name: '汀江', pid: 'migiwae', text: '到泊岸漁港找孩子', lines: [say('migiwae', '那孩子坐在棧橋上看海，看了一整天。'), say('migiwae', '我問他在等誰，他說：「等河把我送回家。」'),
        say('oni_child', '（抱著膝蓋）……娘說，迷路了就順著河走。可是河一直往下流，越流越遠……'), 雪('河往下流，可是人可以往上走。……我們帶你回去。')] },
      { t: 'kill', map: 'W_R01_01', at: 'east_arrival', n: 6, foes: ['yomigun', 'skel'], text: '護送孩子回水車村' },
      { t: 'talk', map: 'W_R01_01', at: 'east_arrival', dx: -120, u: null, name: '鬼女', text: '把孩子交還給鬼女', lines: () => [nar('（鬼女抱住孩子，很久沒有說話。）'),
        say('鬼女', '……人類。對不起。那一晚，我想殺你們的孩子。'), say('matsu', '……小太也是被你們救回來的。那時候，鎌鼬把他藏起來，不讓赤鬼抓走。……扯平了。'),
        say('鬼女', '之後村子的山路，我們家來守。'), say('oni_child', '（躲在鬼女身後，探出頭）……人類的哥哥。謝謝。'), 雪('（蹲下來）下次迷路，就往山上走。山上有人等你。'),
        act(() => { F().kijo_guard = 1; F().oniFriend = 1; G.SAVE.markDirty(); G.UI.banner('鬼族友好 +1', '鬼女一家從此守著水車村的山路'); })] }],
    after2: { map: 'W_R01_01', at: 'east_arrival', dx: -150, u: null, name: '鬼女', lines: () => [say('鬼女', ['山路很安靜。今天沒有東西下來。', '孩子在學磨刀了。……跟你們人類的孩子一起。', '你又要出門了？路上小心。', '（孩子在旁邊數石頭）……七十一、七十二……他說是小太教的。', '那件小衣服，我洗乾淨收起來了。……留著，提醒自己。', '河還是往下流。可是我現在知道，往上走的路了。'][Math.floor(Math.random() * 6)])] } });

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
  (function hkD() { if (!G.drawOni) return setTimeout(hkD, 50); const d0 = G.drawOni; G.drawOni = function (e) { if (e && e.hwPh && e.st !== 'dead') { const s = S(e.y), r = HH() * s * 1.3, pu = (0.5 + 0.3 * Math.sin(G.t * 0.06)) * (e.hwGate ? 2 : 1);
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
