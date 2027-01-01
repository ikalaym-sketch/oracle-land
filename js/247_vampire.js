/* ==========================================================================
 * 神諭之地 — 247_vampire.js
 * 版本    : r3.884.0  (2027-01-01)　新居民、兩座橋分層、夥伴轉向一條規則、劇情排同一條隊、新台詞、舊圖移到備用分支
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 吸血鬼外傳：地圖、怪、德古拉、劇情
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *           2270　245_vp_base
 *           2280　246_vp_dracula
 *           2290　247_vp_story
 *           2300　248_vp_mobs
 *           2720　290_vp_g06
 * ========================================================================== */

/* ■ 245_vp_base
 * 說明    : 一、地圖：E01 無名之島、E02 聖露西亞港、E03 霍爾頓村、E04 黑松林、E05 瓦拉克古堡前庭、E06 王座廳（world.json；陸路出口互通）。
 *               圖層（a/vp/layers.json）：E05 四座石像鬼（依 y 排序，G.VP.hide('E05','gargoyle_1') 可藏起）；
 *               E06 兩盞吊燈（地影畫在地板、燈體畫在角色上方）。
 *           二、聖露西亞港 E02：9 位居民＋亞瑟、塞拉站在定點，待機與專屬動作輪流播；點擊對話（vp_end 前後兩套台詞）。
 *           三、魔物（enemies.json vp_*）：E03 村民＋血蝙蝠、E04 狼人＋食屍鬼、E05 騎士＋石像鬼＋血蝙蝠；精英新娘、狼人首領偶爾出現。
 *               劇情（外傳二第 1～9 場）、獵人戰線、德古拉另外實作；目前從測試選單「地圖 › 外傳」進入。
 * 依賴    : 02_scene、12_anim、20_npc（AMB 圖集索引）、52_hub（marks）、226（OCC 排序）、03_actors（spawnOni／autoSpawn）
 */
G.MOD(2270, '245_vp_base', (function () {
  'use strict';
  const SC = G.SC, A = G.ANIM, ctx = G.ctx, HH = G.FN.hh, TK = 1000 / 60, F = G.FN.flags;
  const say = (who, text, pid) => ({ who, text, pid });
  /* ============================ 圖層 ============================ */
  let LAY = null; fetch('a/vp/layers.json?v=' + G.VER).then(r => r.json()).then(j => { LAY = j; }).catch(() => {});
  const IM = {}; const img = n => { let im = IM[n]; if (!im) { im = IM[n] = new Image(); im.src = 'a/vp/' + n + '.webp?v=' + G.VER; } return im.complete && im.naturalWidth ? im : null; };
  const HID = {};   /* 'E05:gargoyle_1' → true */
  const lay = role => (LAY && LAY[SC.id] || []).filter(l => l.role === role && !HID[SC.id + ':' + l.id]);
  const drawL = l => { const im = img(l.img); if (im) ctx.drawImage(im, l.pos[0] - l.anc[0], l.pos[1] - l.anc[1], l.size[0], l.size[1]); };
  (function hkO() { const O = G.OCC; if (!O || !O.add) return G.WAIT(hkO, 80); const oa = O.add.bind(O);
    O.add = function (L) { oa(L); for (const l of lay('perched_statue').concat(lay('ground_prop'))) L.push({ y: l.pos[1], oc: { fn: () => drawL(l) } });
      if (SC.id === 'E02') for (const r of RES) if (r.u && resOk(r.key)) L.push({ y: r.y, oc: { fn: () => drawRes(r) } }); }; })();
  const dl0 = G.drawLoot; G.drawLoot = function () { for (const l of lay('floor_shadow')) drawL(l); return dl0.apply(this, arguments); };
  const df0 = G.drawFx; G.drawFx = function () { const r = df0.apply(this, arguments); for (const l of lay('overhead_prop')) drawL(l); return r; };

  /* ============================ 聖露西亞港居民 ============================ */
  const end = () => !!F().vp_end;
  const R0 = G.DATA['245_vp_base'].R0;
  const RES = []; let resFor = null, talkN = 0;
  /* r3.392.0：居民依進度出現——船長與兩位水手 vp_wreck 後才在港口；獵人 vp_hunter 後（村莊、森林那段）與 vp_end 後；劇情步驟正用到的人物（任務 NPC）先藏起 */
  const Q = () => G.QST, qBusyU = (map, u) => { const QS = Q(); return !!(QS && QS.L && QS.L.some(q => { const s = QS.cur(q.id); return s && s.map === map && (s.u === u || (s.hid && s.hid.includes(u))); })); };   /* hid＝這一步的戲自己會放這幾個人，常駐的先收 */
  const qBusyMap = map => { const QS = Q(); return !!(QS && QS.L && QS.L.some(q => { const s = QS.cur(q.id); return s && s.map === map && /^v[phs]_/.test(q.id); })); };
  const qMark = key => { const QS = Q(), nm = (R0.find(r => r[0] === key) || [])[1]; return !!(QS && (QS.marks || []).some(m => !m.dead && m.x > -999 && ((m.n && m.n.u === key) || (nm && m.label === nm)))); };   /* r3.433.0：任務記號已經放了這個人（委託人）→ 居民版先藏，不會兩個伊莎貝拉 */
  function resOk(key) { const f = F(); if (qBusyU('E02', key) || qMark(key)) return false; if ((G.NPC || []).some(n => n && n.amb && n.u === key && n.x > -900 && n._evc)) return false;   /* 任務演完還留在原地的同一個人，離開畫面以後常駐的才回來 */ if (/isabella|erik|marco/.test(key)) return !!f.vp_wreck; if (/hunter/.test(key) && ((G.VHQ && G.VHQ.away()) || (G.SZFOL && G.SZFOL.on && G.SZFOL.on(/_f$/.test(key) ? 'vs' : 'vm')))) return false; if (/hunter/.test(key)) return !!(f.vp_end || (f.vp_hunter && !f.vp_forest)); return true; }
  function setupRes() { RES.length = 0; resFor = SC.id; const N = SC.def.nodes || {};
    for (const [u, nm, at, face, sp, pre, post, shop] of R0) { const p0 = typeof at === 'string' ? N[at] : at; if (!p0) continue; const p = (SC.snap && SC.snap(p0[0], p0[1], 'walk', 80)) || p0;
      const r = { u: null, key: u, nm, x: p[0], y: p[1], face: face || 1, sp, pre, post, shop, ph: Math.random() * 4000, t0: G.t };
      Promise.resolve(A.load(u)).then(() => { r.u = A.get(u); }).catch(() => {}); RES.push(r); } }
  function drawRes(r) { const u = r.u, X = u.act; let c = X.idle, ms = G.t * TK + r.ph;
    if (r.sp && X[r.sp]) { const cyc = 9000, m = ms % cyc; if (m > 5000) { c = X[r.sp]; ms = m - 5000; } }
    const fr = A.frameAt(c, ms, null, true) || c.f[0], s = HH() * SC.depth(r.y) / (u.refH || 130);
    if (G.shE) G.shE(ctx, r.x, r.y, HH() * 0.22, HH() * 0.07, null, .22);
    A.draw(u, fr, r.x, r.y, s, r.face < 0, 1); }
  setInterval(() => { try { if (SC.id !== 'E02') { if (resFor) { resFor = null; RES.length = 0; } return; } if (resFor !== 'E02' && !SC.trans) setupRes();
      const HB = G.HUB; if (!HB || !HB.marks || SC.trans) return;
      for (const r of RES) { const id = 'vpres_' + r.key, ok = resOk(r.key), has = HB.marks.some(m => m.id === id); if (!ok) { if (has) HB.marks = HB.marks.filter(m => m.id !== id); continue; } if (has) continue;
        HB.marks.push({ id, x: r.x, y: r.y - 4, label: r.nm, kind: 'talk', main: false, run: () => { const talk = () => { const L = end() ? r.post : r.pre; return [say(r.nm, L[(talkN++) % L.length], r.key.slice(2))]; }; if (r.shop && G.SHOPTALK) return shopTalk(r, talk); G.DLG.start(talk()); } }); } } catch (x) {} }, 700);
  /* r3.843.0：會做生意的居民（最後一欄 shop）：聊一句再選要看什麼；救回霍爾頓以後算便宜一成 */
  function shopTalk(r, talk) { const n = { name: r.nm, pid: r.key.slice(2), disc: end() ? 0.9 : 1 }; G.SHOPTALK(n, { chat: talk, acts: r.shop.map(([label, id]) => ({ label, run: () => G.SHOP.open(id, n) })) }); }

  /* ============================ 魔物 ============================ */
  const FOES = { E03: ['vp_villager_m', 'vp_villager_f', 'vp_bats'], E04: ['vp_werewolf', 'vp_ghoul', 'vp_bats'], E05: ['vp_knight', 'vp_gargoyle', 'vp_bats'] };
  const ELITE = { E03: 'vp_bride', E04: 'vp_wolf_alpha', E05: 'vp_bride' };
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en0(id); const L = FOES[id]; if (!L) return;
    G.ASSET.enemies(L.concat([ELITE[id]]));
    G.STORY.later(60, () => { if (SC.id !== id) return; const t0 = G.t; const wait = () => { if (SC.id !== id) return; if (!L.every(k => G.enemyUnit(k)) && G.t - t0 < 600) return G.STORY.later(20, wait);
        if (/main|first/.test(G.QST && G.QST.hush ? G.QST.hush(id) : '') || (G.VPH && G.VPH.line(id))) return;   /* r3.392.0：劇情步驟、獵人戰線時不自動出怪 */
        const def = SC.def; def.foes = L; def.safe = false; def.spawn = [3, 5]; SC.autoSpawn();
        if (Math.random() < 0.35 && G.enemyUnit(ELITE[id]) && !(G.QSTAGE && G.QSTAGE.Z && G.QSTAGE.Z.q0)) { const c = def.nodes.center, e = G.spawnOni(c[0] + 200, c[1], 30, def.lv || 106, ELITE[id]); if (e) { e.elite = ELITE[id] === 'vp_bride' ? '吸血鬼新娘' : '狼人首領'; e.hp = e.hpMax = e.hpMax * 3; e.ratio *= 1.0; } } };
      wait(); }); };

  /* 外傳二地圖不出日本的路邊事件（地藏、祠、寶箱事件） */
  (function he() { const EV = G.EV; if (!EV || !EV.enter) return G.WAIT(he, 80); const e0 = EV.enter; EV.enter = function (id) { if (/^E\d\d$/.test(id) && !(G.TK && G.TK.LIVE && G.TK.LIVE.on)) {   /* r3.826：天下爭霸的仗照常進場 */  EV.cur = null; EV.props = []; EV.wprops = []; G.NPC = G.NPC.filter(n => !n.wp); if (G.MYE && G.MYE.enter(id)) EV.cool = 1; return; }   /* r3.844.0：地圖上的妖怪（355）、堵路的東西（24）這裡也會有 */ return e0.apply(this, arguments); }; })();
  /* 半身像名稱 */
  (function bn() { const D = G.DLG; if (!D || !D.BN) return G.WAIT(bn, 60); Object.assign(D.BN, { '伊莎貝拉': 'ep_isabella', '埃里克': 'ep_erik', '馬可': 'ep_marco', '范・德・梅爾': 'ep_vandermeer', '衛兵隊長': 'ep_guard', '老漁夫': 'ep_fisher',
      '修女': 'ep_nun', '賣花少女': 'ep_flower', '酒館老闆': 'ep_tavern', '亞瑟': 'ep_hunter_m', '塞拉': 'ep_hunter_f' }); })();
  G.VP = { L: () => LAY, hide: (m, id) => { HID[m + ':' + id] = 1; }, show: (m, id) => { delete HID[m + ':' + id]; }, RES, FOES, ELITE, qBusyMap };
}));

/* ■ 246_vp_dracula
 * 說明    : 王座：平時德古拉坐在王座上（坐姿待機，座位鎖在椅墊 (1448,404)）；開場＝坐姿召喚（第 8 格召喚陣）→ 起身（第 4 格後解除座位鎖）→ 走下臺階到 (1418,548) 開打。
 *           一段（>60%）貴族：血刃二連斬（第 5、9 格，劍尖位置出血刃）、地獄火（第 6～8 格三發扇形 −18°／0°／+18°，落地爆焰）、斗篷消失 → 背後現身接血刃。
 *           二段（60～30%）伯爵：加上蝙蝠化（穿過主角飛到另一側）、召喚騎士（最多 2 隻）、吸血（第 5～9 格循環；循環中被打＝中斷、播受擊）。
 *           三段（30%）：人形變身 16 格 → 真身。爪擊（第 5、7 格）、火焰吐息（第 6～11 格持續）、翼風（第 7 格推開）、俯衝（鎖定落點，第 13 格落地）、
 *              血月（第 9 格：全畫面血月＋落下一盞吊燈，先左後右；落地第 7 格造成傷害並變成障礙，留到離開王座廳）。
 *           戰敗：真身 death（最後四格跪姿人形）→ 人形 defeat 化灰 → 結束。
 * 素材    : a/p/bosses.json b_vp_dracula（dr_＝人形、dt_＝真身、fx_＝特效；每格 sk＝掛點相對腳底，乘格比例）、b_vp_props（吊燈，地圖像素）、a/vp/bloodmoon_*.webp
 * 介面    : G.VPD = { throne, refight, CH, SEAT, STAND }
 * 依賴    : 26_boss、245_vp_base（G.VP.hide／show 圖層）、226（OCC 排序）
 */
G.MOD(2280, '246_vp_dracula', (function () {
  'use strict';
  const B = G.BOSS; if (!B || !B.api) return;
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { play, circle, lane, inCircle, inLane, hit, S, sgn, begin, end, walkTo, TK, HH } = B.api, rndA = B.api.rnd;
  const UK = 'b_vp_dracula', PK = 'b_vp_props', U = () => A.get(UK), UP = () => A.get(PK), R = G.FN.unit0, K = 0.3;
  const pick = G.FN.pick;
  const SEAT = [1448, 404], STAND = [1418, 548], ARENA = [1150, 640], LOOK = { x: 1390, y: 470 };   /* 王座在畫面上方：開場時鏡頭看向王座 */
  const CL = n => { const u = U(); return u && u.act[n]; };
  const sS = y => HH() * SC.depth(y) / (400 * K);
  /* 時間：第 i 格（0 起）開始的格數；整段長度 */
  const msTo = (c, i) => { let s = 0; for (let k = 0; k < i && k < c.f.length; k++) s += c.f[k][6]; return s; };
  const tAt = (n, i) => { const c = CL(n); return c ? Math.max(1, Math.round(msTo(c, i) / TK)) : 30; };
  const dur = n => { const c = CL(n); return c ? Math.round(A.dur(c) / TK) : 30; };
  const idxAt = (c, ms, loop) => { const n = c.f.length, tot = A.dur(c); let t = loop ? ms % tot : ms; if (t >= tot) return n - 1; for (let i = 0; i < n; i++) { t -= c.f[i][6]; if (t < 0) return i; } return n - 1; };
  const cn = (e, n) => e.actor + '_' + n;
  /* 掛點：目前動作、目前格 → 世界座標 */
  function sock(e, name, n, i) { n = n || cn(e, e.an); const c = CL(n); if (!c || !c.sk) return null; if (i === undefined) i = idxAt(c, e.at, e.aloop || c.loop);
    const o = c.sk[i] && c.sk[i][name]; if (!o) return null; const fs = c.f[i][8] || 1, s = sS(e.y); return [e.x + e.face * o[0] * fs * s, e.y + o[1] * fs * s]; }
  const fxP = (v, n, x, y, o) => { const f = Object.assign({ n, x, y, t: 0, face: 1, rot: 0, k: 1 }, o || {}), c = CL(n);
    if (B.fxNew && c && !f.old && B.fxNew(n, x, y, Math.max(...c.f.map(q => q[2] * (q[8] || 1))) * sS(y) * f.k * 0.8, f.face, Object.assign({}, f, { gy: y + Math.max(...c.f.map(q => (q[3] - q[5]) * (q[8] || 1))) * sS(y) * f.k * 0.92 }))) return f;   /* r3.592.0：元素特效換新版 */ v.fx.push(f); return f; };
  const IM = {}; const img = n => { let im = IM[n]; if (!im) { im = IM[n] = new Image(); im.src = 'a/vp/' + n + '.webp?v=' + G.VER; } return im.complete && im.naturalWidth ? im : null; };
  const toward = e => { e.face = sgn(H.x - e.x) || e.face; };

  /* ============================ 吊燈 ============================ */
  const CHD = { L: { floor: [559, 632], top: [559, -8], poly: [[448, 619], [481, 597], [637, 598], [672, 622], [637, 633], [481, 634]] },
    R: { floor: [1076, 648], top: [1076, -12], poly: [[959, 635], [993, 613], [1159, 614], [1195, 638], [1159, 649], [993, 650]] } };
  const CH = { L: { st: 'hang', t: 0 }, R: { st: 'hang', t: 0 } }; let OBS = [];
  function chReset() { for (const k in CH) { CH[k].st = 'hang'; CH[k].t = 0; } const d = G.D && G.D.scenes && G.D.scenes.E06; if (d) d.obstacles = d.obstacles.filter(o => !OBS.includes(o)); OBS = [];
    if (G.VP) for (const k of ['L', 'R']) G.VP.show('E06', 'chandelier_' + k + '_shadow'); }
  function chDrop(e) { const k = ['L', 'R'].find(s => CH[s].st === 'hang'); if (!k) return null; const c = CH[k]; c.st = 'fall'; c.t = 0; c.e = e; c.hit = 0;
    if (G.VP) G.VP.hide('E06', 'chandelier_' + k + '_shadow'); const u = UP(), imp = u ? Math.round(msTo(u.act[k + '_fall'], 6) / TK) : 54; circle(CHD[k].floor[0], CHD[k].floor[1], 120, imp, '220,40,40'); return k; }
  function chStep() { const u = UP(); if (!u) return; for (const k of ['L', 'R']) { const c = CH[k]; if (c.st !== 'fall') continue; c.t++; const fc = u.act[k + '_fall'], imp = Math.round(msTo(fc, 6) / TK);
      if (c.t === imp && !c.hit) { c.hit = 1; const [fx, fy] = CHD[k].floor; SC.shake = Math.max(SC.shake || 0, 9); if (c.e && inCircle(fx, fy, 120)) hit(c.e, 1.5);
        const P = CHD[k].poly.map(p => p.slice()); const d = G.D.scenes.E06; d.obstacles.push(P); OBS.push(P);
        if (G.inPoly(G.H.x, G.H.y, P)) { const p = SC.snap(G.H.x, G.H.y + 60, 'walk', 260); if (p) { G.H.x = p[0]; G.H.y = p[1]; } } }
      if (c.t >= Math.round(A.dur(fc) / TK)) { c.st = 'wreck'; c.e = null; } } }
  const chOn = () => SC.id === 'E06' && !!UP();
  /* 懸掛（畫在角色上方，取代原吊燈層）、墜落（角色上方）、殘骸（依地面 y 排序） */
  function chDrawTop() { if (!chOn()) return; const u = UP(); if (G.VP) { G.VP.hide('E06', 'chandelier_L'); G.VP.hide('E06', 'chandelier_R'); }
    for (const k of ['L', 'R']) { const c = CH[k]; if (c.st === 'hang') { const fc = u.act[k + '_hang']; A.draw(u, A.frameAt(fc, G.t * TK + (k === 'R' ? 600 : 0)), CHD[k].top[0], CHD[k].top[1], 1, false, 1); }
      else if (c.st === 'fall') { const fc = u.act[k + '_fall']; A.draw(u, A.frameAt(fc, c.t * TK), CHD[k].floor[0], CHD[k].floor[1], 1, false, 1); } } }
  (function hkO() { const O = G.OCC; if (!O || !O.add) return G.WAIT(hkO, 80); const oa = O.add.bind(O);
    O.add = function (L) { oa(L); if (SC.id !== 'E06') return; if (!UP()) { A.load(PK); return; } const u = UP();
      for (const k of ['L', 'R']) if (CH[k].st === 'wreck') L.push({ y: CHD[k].floor[1], oc: { fn: () => A.draw(u, u.act[k + '_wreck'].f[0], CHD[k].floor[0], CHD[k].floor[1], 1, false, 1) } });
      if (TH.vis()) L.push({ y: TH.y || SEAT[1] + 40, oc: { fn: thDraw } }); }; })();
  const df0 = G.drawFx; G.drawFx = function () { const r = df0.apply(this, arguments); try { chDrawTop(); } catch (x) {} return r; };
  const en0 = SC.enter.bind(SC); SC.enter = function (id) { if (SC.id === 'E06') G.CAMLOOK = null; chReset(); TH.st = 'seat'; TH.t0 = G.t; TH.gone = false; if (G.VP) { G.VP.show('E06', 'chandelier_L'); G.VP.show('E06', 'chandelier_R'); } return en0.apply(this, arguments); };

  /* ============================ 王座（開場） ============================ */
  /* st：seat（坐姿待機）、summon（坐姿召喚）、rise（起身）、walk（走下臺階）；gone＝本次進場已打完 */
  const TH = { st: 'seat', t0: 0, gone: false, ax: SEAT[0], ay: SEAT[1] + 40, y: SEAT[1] + 40, cb: null, ev: null,
    vis: () => SC.id === 'E06' && !TH.gone && !(B.enc && B.enc.id === 'vp_dracula') && !!U() };
  function thClip() { return TH.st === 'seat' ? 'dr_throne_idle' : TH.st === 'summon' ? 'dr_throne_summon' : TH.st === 'rise' ? 'dr_throne_rise' : 'dr_walk'; }
  function thStep() { if (!TH.vis()) return; const n = thClip(), c = CL(n); if (!c) return; const t = G.t - TH.t0, ms = t * TK;
    if (TH.st === 'summon') { if (t === tAt(n, 7) && TH.ev) TH.ev(); if (ms >= A.dur(c)) { TH.st = 'seatwait'; } }
    if (TH.st === 'rise' && ms >= A.dur(c)) { TH.st = 'walk'; TH.t0 = G.t; TH.wx = TH.ax; TH.wy = TH.ay; }
    if (TH.st === 'walk') { const q = Math.min(1, t / 50); TH.ax = TH.wx + (STAND[0] - TH.wx) * q; TH.ay = TH.wy + (STAND[1] - TH.wy) * q; TH.y = TH.ay; if (q >= 1) { TH.st = 'done'; const cb = TH.cb; TH.cb = null; if (cb) cb(); } } }
  function thDraw() { const u = U(); if (!u) return; const st = TH.st === 'seatwait' ? 'summon' : TH.st === 'done' ? 'walk' : TH.st; const n = st === 'seat' ? 'dr_throne_idle' : st === 'summon' ? 'dr_throne_summon' : st === 'rise' ? 'dr_throne_rise' : st === 'walk' && TH.st === 'done' ? 'dr_idle' : 'dr_walk';
    const c = CL(n); if (!c) return; const ms = TH.st === 'seatwait' ? A.dur(c) - 1 : (G.t - TH.t0) * TK, i = idxAt(c, ms, c.loop), fr = c.f[i], s = sS(SEAT[1] + 40);
    const lock = n === 'dr_throne_idle' || n === 'dr_throne_summon' || (n === 'dr_throne_rise' && i <= 3);
    if (lock && c.sk[i] && c.sk[i].seat) { const o = c.sk[i].seat, fs = fr[8] || 1; TH.ax = SEAT[0] + o[0] * fs * s; TH.ay = SEAT[1] - o[1] * fs * s; TH.y = TH.ay + 30; }   /* 朝左：鏡像後座位點對到椅墊 */
    A.draw(u, fr, TH.ax, TH.ay, s, true, 1); }
  (function hkH() { if (!G.heroStep) return G.WAIT(hkH, 60); const hs0 = G.heroStep; G.heroStep = function () { try { thStep(); } catch (x) {} return hs0.apply(this, arguments); }; })();
  /* 開場：召喚（第 8 格叫出 onSummon）→ 等 waitFn 成立 → 起身 → 走下臺階 → 開打 */
  TH.summon = (onSummon, cb) => { TH.st = 'summon'; TH.t0 = G.t; TH.ev = onSummon; TH.cb0 = cb; const c = CL('dr_throne_summon'); setTimeout(() => cb && cb(), c ? A.dur(c) + 50 : 1500); };
  TH.rise = cb => { TH.st = 'rise'; TH.t0 = G.t; TH.cb = cb; };
  /* 開場召喚陣（頭目戰外也要畫：地面層） */
  const SIG = TH.sig = [];
  const dl0 = G.drawLoot; G.drawLoot = function () { const u = U(), c = CL('fx_summon_sigil'); if (u && c && SC.id === 'E06') for (const g of SIG) A.draw(u, A.frameAt(c, (G.t - g.t0) * TK), g.x, g.y, sS(g.y), false, 1);
    for (let i = SIG.length - 1; i >= 0; i--) if (!c || (G.t - SIG[i].t0) * TK > A.dur(c)) SIG.splice(i, 1); return dl0.apply(this, arguments); };

  /* ============================ 招式 ============================ */
  const MV = {
    /* 血刃：逼近 → 二連斬（第 5、9 格；劍尖出血刃，繪製倍率 1.4） */
    blade: { go(e, m) { m.ap = !e.enc.v.nowalk; e.enc.v.nowalk = 0; if (m.ap) play(e, 'walk', true); else MV.blade.cut(e, m); },
      cut(e, m) { toward(e); play(e, 'blood_blade'); m.c = 1; m.t0 = m.t; const ev = CL('dr_blood_blade').evs; m.H = ev.map(i => tAt('dr_blood_blade', i)); m.L = dur('dr_blood_blade');
        m.cx = e.x + e.face * HH() * 1.0; m.cy = e.y; circle(m.cx, m.cy, HH() * 1.15, m.H[0], '230,40,60'); },
      step(e, m) { if (!m.c) { const near = Math.abs(H.x - e.x) < HH() * 1.4 && Math.abs(H.y - e.y) < 30; if (near || m.t > S(1.4) || walkTo(e, H.x - sgn(H.x - e.x) * HH() * 1.1, H.y, 2.8)) MV.blade.cut(e, m); return false; }
        const k = m.t - m.t0; if (m.H.includes(k)) { const i = CL('dr_blood_blade').evs[m.H.indexOf(k)], p = sock(e, 'tip', 'dr_blood_blade', i) || [m.cx, e.y - HH()];
          fxP(e.enc.v, 'fx_blood_arc', p[0], p[1], { face: e.face }); if (inCircle(m.cx, m.cy, HH() * 1.15)) hit(e, 1.0); }
        return k >= m.L; } },
    /* 地獄火：第 6～8 格各一發，扇角 −18°／0°／+18° */
    hellfire: { go(e, m) { toward(e); play(e, 'hellfire'); const c = CL('dr_hellfire'); m.H = c.evs.map(i => tAt('dr_hellfire', i)); m.L = dur('dr_hellfire'); m.a0 = Math.atan2((H.y - e.y) * 1.6, H.x - e.x);
        for (const d of [-18, 0, 18]) { const a = m.a0 + d * Math.PI / 180, L = HH() * 7; lane(e.x, e.y, e.x + Math.cos(a) * L, e.y + Math.sin(a) * L / 1.6, HH() * 0.4, m.H[0], '240,110,40'); } },
      step(e, m) { const j = m.H.indexOf(m.t); if (j >= 0) { const i = CL('dr_hellfire').evs[j], p = sock(e, 'rel', 'dr_hellfire', i) || [e.x + e.face * HH() * 0.5, e.y - HH()], a = m.a0 + [-18, 0, 18][j] * Math.PI / 180;
          e.enc.v.prj.push({ k: 'fire', e, x: p[0], y: e.y, z: e.y - p[1], vx: Math.cos(a) * 6.5, vy: Math.sin(a) * 6.5 / 1.6, t: 0, life: Math.round(HH() * 7 / 6.5) }); }
        return m.t >= m.L; } },
    /* 斗篷消失 → 主角背後現身 → 接血刃 */
    vanish: { go(e, m) { play(e, 'cape_vanish'); m.A = dur('dr_cape_vanish'); m.M = tAt('dr_cape_vanish', 3); m.W = m.A + S(0.45); },
      step(e, m) { const v = e.enc.v; if (m.t === m.M) { fxP(v, 'fx_red_mist', e.x, e.y - HH() * 0.6, { k: 0.8 }); if (B.smokeFx) { B.smokeFx(e.x, e.y, HH() * SC.depth(e.y) * 1.2, ['#c8203a', '#ffc8d0', '#1a0408']); B.inkFx('DV4', e.x, e.y - HH() * 0.6, HH() * 1.6, ['#c8203a', '#ffc8d0', '#1a0408'], { life: 380 }); } }   /* r3.617.0：化血霧消失 */
        if (m.t === m.A) { e.hid = 1; const sd = H.face ? -H.face : (Math.random() < 0.5 ? -1 : 1), p = SC.snap(H.x + sd * HH() * 1.3, H.y, 'walk', 160) || [H.x + sd * HH() * 1.3, H.y]; e.x = p[0]; e.y = p[1]; toward(e); }
        if (m.t === m.W) { e.hid = 0; toward(e); play(e, 'cape_appear'); fxP(v, 'fx_red_mist', e.x, e.y - HH() * 0.6, { k: 0.8 }); if (B.smokeFx) B.smokeFx(e.x, e.y, HH() * SC.depth(e.y) * 1.2, ['#c8203a', '#ffc8d0', '#1a0408']);   /* 背後現身 */ m.E = m.W + dur('dr_cape_appear'); }
        if (m.E && m.t >= m.E) { v.next = 'blade'; v.nowalk = 1; return true; } return false; }, stop(e) { e.hid = 0; } },
    /* 蝙蝠化：to_bats 末格 → 蝙蝠群穿過主角飛到另一側 → from_bats */
    bats: { go(e, m) { play(e, 'to_bats'); m.A = dur('dr_to_bats'); },
      step(e, m) { const v = e.enc.v;
        if (m.t === m.A) { e.hid = 1; const dx = H.x - e.x, dy = H.y - e.y, d = Math.hypot(dx, dy) || 1, L = d + HH() * 2.6; let x1 = e.x + dx / d * L, y1 = e.y + dy / d * L; const p = SC.snap(x1, y1, 'walk', 260); if (p) [x1, y1] = p;
          v.swarm = { x: e.x, y: e.y, x0: e.x, y0: e.y, x1, y1, t: 0, n: 48, hit: 0 }; if (B.inkFx) B.inkFx('DV4', e.x, e.y - HH() * 0.7, HH() * 1.8, ['#c8203a', '#ffc8d0', '#1a0408'], { life: 400 });   /* r3.617.0：炸散成蝙蝠 */ lane(e.x, e.y, x1, y1, HH() * 0.55, 10, '200,40,60'); m.B = m.t + 48; }
        if (v.swarm && m.B && m.t < m.B) { const s = v.swarm; s.t++; const q = s.t / s.n; s.x = s.x0 + (s.x1 - s.x0) * q; s.y = s.y0 + (s.y1 - s.y0) * q; e.x = s.x; e.y = s.y; if (s.t % 4 === 0 && B.inkFx) B.inkFx('BD4', s.x - (s.x1 - s.x0) / s.n * 6, s.y - HH() * 0.7, HH() * 1.5, ['#c8203a', '#ffc8d0', '#1a0408'], { f: s.x1 < s.x0 ? -1 : 1, life: 420, a: 0.75, grow: 0.2 });   /* 蝙蝠群拖出血色暗流 */ if (!s.hit && inCircle(s.x, s.y, HH() * 0.7)) s.hit = hit(e, 0.8) || 1; }
        if (m.B && m.t === m.B) { v.swarm = null; e.hid = 0; toward(e); play(e, 'from_bats'); if (B.inkFx) B.inkFx('DV4', e.x, e.y - HH() * 0.7, HH() * 1.8, ['#c8203a', '#ffc8d0', '#1a0408'], { life: 400 }); m.E = m.B + dur('dr_from_bats'); }
        return m.E && m.t >= m.E; }, stop(e) { e.hid = 0; e.enc.v.swarm = null; } },
    /* 召喚：第 8 格在主角兩側出召喚陣 → 吸血鬼騎士 */
    summon: { go(e, m) { toward(e); play(e, 'summon'); m.T = tAt('dr_summon', 7); m.L = dur('dr_summon'); },
      step(e, m) { if (m.t === m.T) { const v = e.enc.v; for (const sd of [-1, 1]) { const p = SC.snap(H.x + sd * HH() * 2.6, H.y + rndA(-20, 20), 'walk', 200); if (!p) continue; fxP(v, 'fx_summon_sigil', p[0], p[1], { under: 1 });
          const k = G.spawnOni(p[0], p[1], 24, e.lv, 'vp_knight'); if (k) k.vpSum = 1; } } return m.t >= m.L; } },
    /* 吸血：第 5～9 格循環（約 2.5 秒）；每 0.5 秒扣主角血、德古拉回血；循環中被打＝中斷 */
    drain: { go(e, m) { toward(e); play(e, 'drain'); const c = CL('dr_drain'); m.a0 = msTo(c, c.lr[0]); m.a1 = msTo(c, c.lr[1] + 1); m.L = S(2.5); m.ch = 0; },
      step(e, m) { if (!m.ch && e.at >= m.a0 && !m.done) { m.ch = 1; m.c0 = m.t; }
        if (m.ch) { if (e.at >= m.a1) e.at = m.a0 + (e.at - m.a1); const k = m.t - m.c0;
          if (k % 8 === 0 && B.streamFx) { const p = sock(e, 'palm') || [e.x + e.face * HH() * 0.5, e.y - HH() * 0.9]; B.streamFx(G.H.x, G.H.y - HH() * 0.6, p[0], p[1], ['#c8203a', '#ffc8d0', '#1a0408']); if (k % 24 === 0) B.inkFx('DV7', e.x, e.y - HH() * 0.8, HH() * 1.2, ['#c8203a', '#ffc8d0', '#1a0408'], { life: 500, rise: 30 }); }   /* r3.617.0：血絲從主角流向掌心＋回血光點 */
          if (k % 30 === 15) { if (Math.hypot(H.x - e.x, H.y - e.y) < HH() * 6 && hit(e, 0.3)) { const g = Math.round(e.hpMax * 0.012); e.hp = Math.min(e.hpMax, e.hp + g); G.NUMS.push({ x: e.x, y: e.y - HH() * 1.4, v: '+' + g, gold: true, t: 0 }); } }
          if (k >= m.L) { m.ch = 0; m.done = 1; e.at = m.a1; m.E = m.t + Math.round((A.dur(CL('dr_drain')) - m.a1) / TK); } return false; }
        return m.E && m.t >= m.E; } },
    /* 變身：人形 16 格 → 真身 */
    transform: { go(e, m) { play(e, 'transform'); m.L = dur('dr_transform'); SC.shake = 6; },
      step(e, m) { if (m.t === Math.round(m.L * 0.5)) SC.shake = 10; if (m.t >= m.L) { const v = e.enc.v; e.actor = 'dt'; e.size = 3; e.ratio = 3; e.vh = 360; v.ph = 3; v.tf = 2; G.UI.banner('德古拉　真身', '翼風會推開、俯衝會鎖定落點、血月會讓吊燈落下'); return true; } return false; } },
    /* 爪擊：逼近 → 第 5、7 格 */
    claw: { go(e, m) { play(e, 'walk', true); },
      cut(e, m) { toward(e); play(e, 'claw_swipe'); m.c = 1; m.t0 = m.t; m.H = CL('dt_claw_swipe').evs.map(i => tAt('dt_claw_swipe', i)); m.L = dur('dt_claw_swipe'); m.cx = e.x + e.face * HH() * 1.5; m.cy = e.y; circle(m.cx, m.cy, HH() * 1.7, m.H[0], '230,40,60'); },
      step(e, m) { if (!m.c) { const near = Math.abs(H.x - e.x) < HH() * 2.4 && Math.abs(H.y - e.y) < 40; if (near || m.t > S(1.6) || walkTo(e, H.x - sgn(H.x - e.x) * HH() * 1.8, H.y, 2.4)) MV.claw.cut(e, m); return false; }
        const k = m.t - m.t0; if (m.H.includes(k) && B.clawFx) B.clawFx(m.cx, m.cy - HH() * 0.8, HH() * 2.2, m.H.indexOf(k) % 2 ? -e.face : e.face, ['#c8203a', '#ffc8d0', '#1a0408'], m.H.indexOf(k) % 2 ? 'CL8' : 'CL2');   /* r3.617.0：巨爪撕裂 */
        if (m.H.includes(k) && inCircle(m.cx, m.cy, HH() * 1.7)) hit(e, 1.25); if (m.H[0] === k) SC.shake = 4; return k >= m.L; } },
    /* 火焰吐息：第 6～11 格從嘴部持續（約 2 秒），地面直線判定 */
    breath: { go(e, m) { toward(e); play(e, 'fire_breath'); const c = CL('dt_fire_breath'); m.a0 = msTo(c, c.lr[0]); m.a1 = msTo(c, c.lr[1] + 1); m.x0 = e.x + e.face * HH() * 0.9; m.x1 = e.x + e.face * HH() * 7; m.y = e.y;
        lane(m.x0, m.y, m.x1, m.y, HH() * 0.75, Math.round(m.a0 / TK), '240,100,30'); m.L = S(2); },
      step(e, m) { if (!m.on && e.at >= m.a0 && !m.done) { m.on = 1; m.c0 = m.t; m.nb = B.fxNew && B.fxNew('fx_fire_breath', m.x0, m.y, HH() * SC.depth(m.y) * 6.8, e.face, { life: m.L }); }   /* r3.592.0：噴火換新版（地面火舌一路燒過去） */
        if (m.on && m.nb && (m.t - m.c0) % 3 === 0) { const p = sock(e, 'mouth'), t5 = G.YSK && G.YSK.ELFX && G.YSK.ELFX.T; if (p && t5) { const gx = m.x0 + e.face * HH() * 0.8; for (let i = 0; i < 3; i++) { const q = Math.random(); t5.flame(p[0] + (gx - p[0]) * q, p[1] + (m.y - p[1]) * q + HH() * 0.3, HH() * SC.depth(m.y) * (0.45 + q * 0.5), ['#ff5a18', '#fff0c8', '#3a2418'], 280, 0, 0); } } }
        if (m.on) { if (e.at >= m.a1) e.at = m.a0 + (e.at - m.a1); const k = m.t - m.c0; if (k % 14 === 0 && inLane(m.x0, m.y, m.x1, m.y, HH() * 0.75)) hit(e, 0.4);
          if (k >= m.L) { m.on = 0; m.done = 1; e.at = m.a1; m.E = m.t + Math.round((A.dur(CL('dt_fire_breath')) - m.a1) / TK); } return false; }
        return m.E && m.t >= m.E; } },
    /* 翼風：第 7 格推開 */
    gust: { go(e, m) { toward(e); play(e, 'wing_gust'); m.T = tAt('dt_wing_gust', 6); m.L = dur('dt_wing_gust'); lane(e.x, e.y, e.x + e.face * HH() * 6.5, e.y, HH() * 1.1, m.T, '200,200,220'); },
      step(e, m) { if (m.t === m.T) { if (!(B.galeFx && B.galeFx(e.x + e.face * HH() * 0.3, e.y, e.face, 6.5, ['#b02040', '#ffd0d8', '#14040a'], 1.5))) fxP(e.enc.v, 'fx_wing_gust', e.x + e.face * HH() * 0.6, e.y - HH() * 0.4, { face: e.face, k: 1.3, old: 1 }); SC.shake = 5;   /* r3.617.0：翼風改風壓（原本被替換成火） */
          if (inLane(e.x, e.y, e.x + e.face * HH() * 6.5, e.y, HH() * 1.1)) { hit(e, 0.7); if (G.knockHero) G.knockHero(e.x, e.y, 2.2, [e.face, 0]); } } return m.t >= m.L; } },
    /* 俯衝：鎖定主角位置，第 13 格落地 */
    dive: { go(e, m) { play(e, 'dive'); m.T = tAt('dt_dive', 12); m.L = dur('dt_dive'); const p = SC.snap(H.x, H.y, 'walk', 120) || [H.x, H.y]; m.tx = p[0]; m.ty = p[1]; m.x0 = e.x; m.y0 = e.y; m.F = tAt('dt_dive', 4);
        circle(m.tx, m.ty, HH() * 1.6, m.T, '230,40,40'); },
      step(e, m) { if (m.t > m.F && m.t <= m.T) { const q = (m.t - m.F) / (m.T - m.F); e.x = m.x0 + (m.tx - m.x0) * q; e.y = m.y0 + (m.ty - m.y0) * q; e.face = sgn(m.tx - m.x0) || e.face; }
        if (m.t === m.T) { fxP(e.enc.v, 'fx_dive_impact', m.tx, m.ty, { under: 0, k: 1.2 }); SC.shake = 12; if (inCircle(m.tx, m.ty, HH() * 1.6)) hit(e, 1.6); } return m.t >= m.L; } },
    /* 血月：第 9 格；落一盞沒落過的燈（先左後右），兩盞都落完改成主角腳下血雨 */
    moon: { go(e, m) { play(e, 'blood_moon'); m.T = tAt('dt_blood_moon', 8); m.L = dur('dt_blood_moon'); m.ck = CH.L.st === 'hang' ? 'L' : CH.R.st === 'hang' ? 'R' : null;
        if (m.ck) circle(CHD[m.ck].floor[0], CHD[m.ck].floor[1], 120, m.T, '220,40,40'); else { m.px = H.x; m.py = H.y; circle(m.px, m.py, HH() * 1.4, m.T + S(0.6), '200,20,40'); } },
      step(e, m) { const v = e.enc.v; if (m.t === m.T) { v.moon = S(5); SC.shake = 6; if (m.ck) chDrop(e); else v.rain = { x: m.px, y: m.py, t: 0 }; }
        if (v.rain && m.t === m.T + S(0.6)) { if (inCircle(v.rain.x, v.rain.y, HH() * 1.4)) hit(e, 1.2); v.rain = null; } return m.t >= m.L + (m.ck ? 0 : S(0.6)); } },
    /* 戰敗：真身 death → 人形 defeat（化灰） */
    die: { go(e, m) { play(e, 'death'); m.L1 = dur('dt_death'); e.enc.v.prj = []; e.enc.v.swarm = null; },
      step(e, m) { if (m.t === m.L1) { e.actor = 'dr'; e.size = 1.2; e.ratio = 1.2; e.vh = 144; play(e, 'defeat'); m.L2 = m.L1 + dur('dr_defeat'); }
        if (m.L2 && m.t >= m.L2) { const v = e.enc.v; v.dead = 1; e.mv = null; e.hp = 0; e.st = 'dead'; e.t = 0; e.hid = 1; } return false; } } };

  function fxStep(enc) { const v = enc.v; for (const f of v.fx) f.t++; v.fx = v.fx.filter(f => { const c = CL(f.n); return c && (c.loop ? f.t < (f.life || 60) : f.t * TK < A.dur(c)); });
    for (const p of v.prj) { p.t++; if (B.ptr) B.ptr(p, p.e, p.z); p.x += p.vx; p.y += p.vy; p.z = Math.max(HH() * 0.45, p.z - 0.6);
      if (!p.dead && (inCircle(p.x, p.y, HH() * 0.45) || p.t >= p.life || !SC.walkable(p.x, p.y))) { p.dead = 1; if (inCircle(p.x, p.y, HH() * 0.6)) hit(p.e, 0.85); fxP(v, 'fx_hellfire_burst', p.x, p.y, { k: 0.9 }); } }
    v.prj = v.prj.filter(p => !p.dead); if (v.moon > 0) v.moon--; chStep(); }

  function director(enc) { const v = enc.v, e = R(enc); v.t++; if (enc.cd > 0) enc.cd--; for (const k in v.cd) if (v.cd[k] > 0) v.cd[k]--; fxStep(enc);
    if (e.st === 'dead' || v.dying || v.dead) return;
    if (v.ph === 1 && e.hp <= e.hpMax * 0.6 + 1) { v.ph = 2; v.cd.summon = 0; G.DLG.start(G.LN('246_vp_dracula.1')); enc.cd = S(0.8); return; }
    if (v.ph === 2 && !v.tf && e.hp <= e.hpMax * 0.3 + 1) { v.tf = 1; if (e.mv) end(e); e.st = 'walk'; if (G.TK && G.TK.LIVE && G.TK.LIVE.on) { begin(e, 'transform'); enc.cd = S(99); return; }   /* r3.824：天下爭霸合戰不播對話，直接變身（不然卡在 30%） */
      G.DLG.start(G.LN('246_vp_dracula.2'), () => begin(e, 'transform')); enc.cd = S(99); return; }
    if (v.tf === 2 && enc.cd > S(50)) enc.cd = S(1);
    if (v.ph === 3 && e.hp <= 1 && !v.dying) { v.dying = 1; if (e.mv) end(e); begin(e, 'die'); return; }
    if (e.mv || enc.cd > 0 || e.st === 'hurt' || v.tf === 1) return;
    if (v.next) { const k = v.next; v.next = null; begin(e, k); enc.cd = S(0.5); return; }
    const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5); let L;
    if (v.ph < 3) { L = d < HH() * 2.4 ? ['blade', 'blade', 'vanish', 'hellfire'] : ['hellfire', 'hellfire', 'vanish', 'blade'];
      if (v.ph === 2) { if (!(v.cd.summon > 0) && G.E.filter(o => o.vpSum && o.st !== 'dead' && o.hp > 0).length < 2) { L = ['summon']; v.cd.summon = S(18); }
        else { L = L.concat(['bats', 'drain']); if (v.cd.drain > 0) L = L.filter(k => k !== 'drain'); } } }
    else { L = d < HH() * 3 ? ['claw', 'claw', 'gust', 'breath'] : ['breath', 'dive', 'dive', 'gust']; if (!(v.cd.moon > 0)) { L = ['moon']; v.cd.moon = S(15); } }
    const k = pick(L); if (k === 'drain') v.cd.drain = S(10); begin(e, k); enc.cd = S(v.ph === 3 ? rndA(0.7, 1.2) : rndA(0.9, 1.4)); }

  /* ---------- 繪製 ---------- */
  function drawFx(v, under) { const u = U(); for (const f of v.fx) { if (!!f.under !== under) continue; const c = CL(f.n); if (!c) continue; const fr = A.frameAt(c, f.t * TK), s = sS(f.y) * f.k;
      ctx.save(); ctx.translate(f.x, f.y); if (f.rot) ctx.rotate(f.rot); A.draw(u, fr, 0, 0, s, f.face < 0, 1); ctx.restore(); } }
  function drawUnder(enc) { drawFx(enc.v, true); }
  function drawOver(enc) { const v = enc.v, u = U(), e = R(enc); if (!u || !e) return;
    for (const p of v.prj) { const c = CL('fx_hellfire_ball'); ctx.save(); ctx.translate(p.x, p.y - p.z); ctx.rotate(Math.atan2(p.vy - 0.3, p.vx)); A.draw(u, A.frameAt(c, p.t * TK), 0, 0, sS(p.y) * 0.8, false, 1); ctx.restore(); }
    if (v.swarm) { const c = CL('fx_bat_swarm'), s = v.swarm; if (c) A.draw(u, A.frameAt(c, s.t * TK), s.x, s.y - HH() * 0.7, sS(s.y) * 1.3, s.x1 < s.x0, 1); }   /* r3.617.0：蝙蝠群放大 */
    /* 吸血光束：掌心 ↔ 主角胸口 */
    if (e.mv && e.mv.k === 'drain' && e.mv.ch) { const p = sock(e, 'palm'), c = CL('fx_drain_stream'); if (p && c) { const tx = G.H.x, ty = G.H.y - HH() * SC.depth(G.H.y) * 0.55, d = Math.hypot(tx - p[0], ty - p[1]), s = sS(e.y);
        ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(Math.atan2(ty - p[1], tx - p[0])); ctx.scale(d / (c.len * s), 1); A.draw(u, A.frameAt(c, G.t * TK), 0, 0, s, false, 1); ctx.restore(); } }
    /* 火焰吐息：嘴部 */
    if (e.mv && e.mv.k === 'breath' && e.mv.on && !e.mv.nb) { const p = sock(e, 'mouth'), c = CL('fx_fire_breath'); if (p && c) A.draw(u, A.frameAt(c, G.t * TK), p[0], p[1], sS(e.y) * 1.25, e.face < 0, 1); }
    drawFx(v, false);
    if (v.rain) { ctx.save(); ctx.globalAlpha = 0.35 + 0.25 * Math.sin(G.t * 0.4); ctx.fillStyle = '#a0101e'; ctx.beginPath(); ctx.ellipse(v.rain.x, v.rain.y, HH() * 1.4, HH() * 1.4 / 1.6, 0, 0, 6.283); ctx.fill(); ctx.restore(); }
    if (v.moon > 0) { const im = img('bloodmoon_' + (Math.floor(G.t / 36) % 4)); if (im) { const V = SC.view(), a = Math.min(1, v.moon / 30, (S(5) - v.moon + 1) / 20) * 0.58; ctx.save(); ctx.globalAlpha = a; ctx.drawImage(im, SC.cam.x - V.vw / 2, SC.cam.y - V.vh / 2, V.vw, V.vh); ctx.restore(); } } }
  function drawSelf(e) { const u = U(); if (!u) return false; if (e.hid || e.st === 'dead') return true;
    let n = e.an === 'run' ? 'walk' : e.an; let c = CL(e.actor + '_' + n); if (!c) c = CL(e.actor + '_idle'); if (!c) return true;
    const i = idxAt(c, e.at, e.aloop || c.loop), fr = c.f[i], s = sS(e.y), fl = e.face < 0, a = e.alpha;
    const big = e.actor === 'dt', hov = e.an === 'dive' ? Math.max(0.2, 1 - Math.abs(e.y - (e.mv && e.mv.ty || e.y)) / 300) : 1;
    ctx.save(); ctx.fillStyle = `rgba(0,0,0,${0.28 * hov})`; ctx.beginPath(); ctx.ellipse(e.x, e.y, HH() * (big ? 1.3 : 0.4) * SC.depth(e.y), HH() * (big ? 0.3 : 0.12) * SC.depth(e.y), 0, 0, 6.283); ctx.fill(); ctx.restore();
    A.draw(u, fr, e.x, e.y, s, fl, a);
    if (e.flash > 0) { const w = A.white(u, fr), k = s * (fr[8] || 1); ctx.save(); ctx.globalAlpha = e.flash / 10 * a; if (fl) { ctx.translate(e.x * 2, 0); ctx.scale(-1, 1); } ctx.drawImage(w, e.x - fr[4] * k, e.y - fr[5] * k, fr[2] * k, fr[3] * k); ctx.restore(); }
    return true; }

  B.reg('vp_dracula', { kit: { melee: e => e.actor === 'dt' ? { an: 'claw_swipe', off: 1.5, r: 2.0, n: 2, part: 'SL2', w: 3.0, P: ['#c0203a', '#ffd0d8', '#2a0610'], m: 1.0 } : { an: 'blood_blade', off: 1.0, r: 1.5, n: 2, part: 'SL2', w: 2.2, P: ['#c0203a', '#ffd0d8', '#2a0610'], m: 0.8 }, close: e => e.actor === 'dt' ? null : { an: 'walk', at: 0.2, max: 4.0, v: 28 },
      burst: { name: '德古拉　血宴連擊！', seq: e => e.actor === 'dt' ? ['claw', 'gust', 'claw'] : ['blade', 'hellfire', 'blade'] } },   /* r3.590.0：普攻／近身／爆發 */
    name: '德古拉', sub: '瓦拉克古堡的主人', unit: UK, hpK: 24, atkK: 2.0, nat: 1, dir: 'r', vp: 1, foes: ['vp_knight'],
    actors: [{ id: 'dr', name: '德古拉', size: 1.2, moves: [] }], mv: MV, director, drawUnder, drawOver, drawSelf,
    idle: e => !!(e.hid || (e.enc && e.enc.v && (e.enc.v.tf === 1 || e.enc.v.dying))),
    preDamage(e) { const v = e.enc && e.enc.v; return !!(e.hid || (v && (v.dying || v.dead || (e.mv && e.mv.k === 'transform')))); },
    onDamage(e) { const m = e.mv; if (m && m.k === 'drain' && m.ch) { end(e); e.st = 'hurt'; e.t = 0; play(e, 'hurt'); G.UI.toast('吸血被打斷了'); return true; } return false; },
    floor: e => { const v = e.enc && e.enc.v; if (!v) return null; return v.ph < 3 ? e.hpMax * 0.3 : v.dead ? null : 1; },
    init(enc) { const e = R(enc); enc.name = '瓦拉克伯爵　德古拉'; e.face = -1; e.vh = 144; A.load(PK);
      enc.v = { ph: 1, t: 0, cd: { summon: S(6), moon: 0, drain: 0 }, fx: [], prj: [], swarm: null, moon: 0, rain: null, next: null, tf: 0 }; },
    finish(enc) { const v = enc.v; v.prj = []; v.swarm = null; v.rain = null; TH.gone = true; for (const o of G.E) if (o.vpSum && o.st !== 'dead') { o.hp = 0; G.damageOni(o, 99, true); } } });
  if (G.GDB) G.GDB.L.vp_dracula = { map: 'E06', at: STAND, name: '德古拉' };

  /* 直接開打（重打、測試）：起身 → 走下臺階 → 開打 */
  function fight(onWin) { return Promise.resolve(B.load('vp_dracula')).then(() => G.ASSET.enemies(['vp_knight'])).then(() => new Promise(res => { if (SC.id !== 'E06') return;
    TH.gone = false; G.CAMLOOK = { x: 1390, y: 470 }; TH.rise(() => { G.CAMLOOK = null; const lv = Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1) + 2); B.start('vp_dracula', { x: STAND[0], y: STAND[1], lv, onWin: () => { res(); onWin && onWin(); } }); }); })); }
  G.VPD = { TH, CH, SEAT, STAND, ARENA, LOOK, fight, chReset, sock };
}));

/* ■ 247_vp_story
 * 說明    : 外傳「來自遠方的神話」完（gd_end）後開放，任務章節＝第 15 組「外傳　戰慄的血腥魔物」（E01～E06）。台詞依 SCRIPT_v3。
 *           vp_p1～p3　前置（G06 港口：伊莎貝拉、埃里克、馬可；重點時刻 H）→ 出航
 *           vp_m1　漂流（第 1～2 場：E01 暴風、白骨海岸、修船、巨石）　※小島專屬怪物下一批到，暫用鷹身女妖
 *           vp_m2　聖露西亞港（第 3～4 場：抵達、船長的托付、酒館前的獵人）
 *           vp_m3　霍爾頓村（第 5 場：三波、吸血鬼新娘、日記）　vp_m4　黑松林（第 6 場：狼人首領、獵人小屋）
 *           vp_m5　古堡前庭（第 7 場：亞瑟、塞拉一起守三波）　vp_m6　王座廳（第 8 場：召喚 → 德古拉，重點時刻 I）　vp_m7　歸來（第 9 場）
 *           獵人（HUNTER_v5）：第 7 場同戰；vp_end 後 E05 必定、E03／E04 進圖 50% 出現「餘孽戰線」（每 15～25 秒湧出 2～4 隻，上限 8；倒地 5 秒起身，不會死）。
 *              劇情步驟、頭目戰進行中不出現。港口（E02）兩人由 245 居民負責對話。
 *           伊莎貝拉的船：G06（vp_open 後）↔ E01／E02；E02、E01 也能回 G06。王座廳：vp_dracula 後點王座可重打德古拉。
 * 旗標    : vp_p1 → vp_p2 → vp_open → vp_wreck → vp_island（ol_stone_seen）→ vp_port → vp_brief → vp_hunter → vp_village → vp_forest → vp_gate → vp_dracula → vp_end
 * 依賴    : 53_quest、245_vp_base（G.VP）、246_vp_dracula（G.VPD）、20_npc（AMB 泡泡）、226（OCC）、52_hub
 */
G.MOD(2290, '247_vp_story', (function () {
  'use strict';
  const Q = G.QST; if (!Q || !Q.add) return;
  const F = G.FN.flags, SC = G.SC, act = Q.act, A = G.ANIM, ctx = G.ctx, TK = 1000 / 60, HH = G.FN.hh, H = G.H, S = G.FN.frames;
  const say = G.FN.say, nar = G.FN.nar, 蒼 = t => say('蒼真', t);
  const 亞 = t => say('亞瑟', t);
  const flag = k => Object.assign(act(() => { F()[k] = 1; G.SAVE.markDirty(); }), { _flag: k });   /* r3.488.0：_flag＝測試跳章補旗標用 */
  const go = (to, at) => act(() => { SC.trans = { t: 0, to, at: at || null }; });
  const PN = { shiro: '白丸', kuzuha: '葛葉', ibaraki: '茨木', hayate: '颯', shion: '汐音', yorimitsu: '源賴光', enno: '役小角', takemikazuchi: '建御雷' };
  const team = () => ((G.PARTY && G.PARTY.list) || []).map(P => P.id).filter(id => PN[id]);
  const any = (t, s) => () => { const L = team(), w = L.length ? PN[L[0]] : G.DOGHERE() ? '白丸' : G.SOLOWHO(); return say(w, w === '蒼真' && s || t); };   /* s＝換蒼真說時的句子（語氣不像他的才另外寫） */
  const moment = d => () => { const L = team().filter(i => d[i]); return L.length || G.DOGHERE() ? (L.length ? L : ['shiro']).map(i => say(PN[i], d[i])) : d.soma ? [say('蒼真', d.soma)] : []; };
  const L = (...a) => () => a.flatMap(x => typeof x === 'function' ? [].concat(x()) : [x]);
  const SPX = () => !!(G.BEAST && G.BEAST.set());   /* r3.406.0：吸血鬼三件同時裝備 */
  const VPM = ['E01', 'E02', 'E03', 'E04', 'E05', 'E06'];
  const pick = G.FN.pick, rnd = G.FN.rnd;

  /* ---------- 章節：第 15 組「外傳　戰慄的血腥魔物」 ---------- */
  (function hn() { const HB = G.HUB; if (!HB || !HB.chName || !HB.maxCh) return G.WAIT(hn, 80);
    const c0 = HB.chName, o0 = HB.open, ids0 = HB.ids, f0 = HB.firstOf, ch0 = HB.chOf, m0 = HB.maxCh;
    HB.chName = c => c === 15 ? '外傳　戰慄的血腥魔物' : c0(c); HB.open = c => c === 15 ? !!F().gd_end : o0(c);
    HB.ids = c => c === 15 ? VPM.filter(i => i !== 'E01' || F().vp_open) : ids0(c); HB.firstOf = c => c === 15 ? 'E02' : f0(c); HB.chOf = id => VPM.includes(id) ? 15 : ch0(id); HB.maxCh = () => F().gd_end ? Math.max(15, m0()) : m0(); })();
  (function bn() { const D = G.DLG; if (!D || !D.BN) return G.WAIT(bn, 60); D.BN['德古拉'] = 'vp_dracula'; })();

  /* ============================ 前置支線（G06 港口） ============================ */
  const ISA = { map: 'G06', at: 'center', dx: 420, u: 'n_ep_isabella', name: '伊莎貝拉' };
  Q.add({ id: 'vp_p1', ch: 15, main: true, title: '船長的委託', desc: '港口停著一艘外國帆船。女船長在甲板上指揮卸貨。', reward: { exp: 700, gold: 500 }, need: () => !!F().gd_end,
    steps: [
      Object.assign({ t: 'talk', text: '港口：外國帆船的船長', lines: L(...G.LN('vp_p1.1'), any('船長是女的耶。……而且很漂亮。', '……沒想到，船長是這麼漂亮的人。'), ...G.LN('vp_p1.2')) }, ISA),
      { t: 'kill', map: 'G07', at: 'center', text: '到海岸與崖清除撞船的海怪',   /* r3.485.0：原本在港口直接開打；台詞說的是港外礁石 → 海岸與崖 */ n: 5, foes: ['gd_sea_wyrmling', 'gd_sea_wyrmling', 'gd_draugr'] },
      Object.assign({ t: 'talk', text: '回報伊莎貝拉', lines: [...G.LN('vp_p1.3'), act(() => { F().vp_p1 = 1; G.SAVE.markDirty(); })] }, ISA)] });
  Q.add({ id: 'vp_p2', ch: 15, main: true, after: 'vp_p1', title: '水手的往事', desc: '碼頭的酒桶旁，兩個水手在賭骰子。', reward: { exp: 500, gold: 300 },
    steps: [{ t: 'talk', map: 'G06', at: 'center', dx: 300, u: 'n_ep_erik', name: '埃里克', text: '碼頭：賭骰子的水手', lines: L(...G.LN('vp_p2.1'), any('……兩個人都很愛講故事。'),
      ...G.LN('vp_p2.2'), flag('vp_p2')) }] });
  Q.add({ id: 'vp_p3', ch: 15, main: true, after: 'vp_p2', title: '故鄉的信', desc: '伊莎貝拉站在船頭，手裡捏著一封信。', reward: { exp: 700, gold: 500 },
    steps: [Object.assign({ t: 'talk', text: '船頭：伊莎貝拉', lines: L(...G.LN('vp_p3.1'),
      moment({ soma: '……我去。', shiro: '她的手在抖。……我去。', kuzuha: '喝血的妖怪？那、那個……不怕，我陪你們。', ibaraki: '吸血？跟鬼搶飯吃的傢伙。我倒想看看長什麼樣子。', hayate: '海那邊的風，聞起來是鐵鏽味。……是血的味道。',
        shion: '整個村子……一個晚上。那些人，一定很害怕。', yorimitsu: '異國之鬼。斬鬼之刀，不問國界。', enno: '前鬼說他想去看看西方的鬼長什麼樣子。後鬼說他想吃西方的點心。……我兩個都同意。', takemikazuchi: '天之下，皆是人間。哪裡有哭聲，就往哪裡去。' }),
      ...G.LN('vp_p3.2'),
      { choice: [{ label: '前往聖露西亞港', then: [...G.LN('vp_p3.3'), flag('vp_open'), go('E01', [600, 560])] }, { label: '再準備一下', then: [...G.LN('vp_p3.4'), flag('vp_open')] }] }) }, ISA)] });

  /* ============================ 第 1～2 場　無名之島 ============================ */
  Q.add({ id: 'vp_m1', ch: 15, main: true, after: 'vp_p3', title: '暴風與無名之島', desc: '航程第五天，天色忽然變黑。', reward: { exp: 800, gold: 560 },
    steps: [
      { t: 'cut', map: 'E01', lines: L(...G.LN('vp_m1.1'), any('沙灘上的柱子……是很老的石頭。比神社還老。'), flag('vp_wreck'),
        ...G.LN('vp_m1.2')) },
      { t: 'kill', map: 'E01', at: [1300, 520], text: '擊退鷹身女妖、收集木材', n: 8, foes: ['ol_harpy'] },
      { t: 'look', map: 'E01', at: 'boulder', label: '沙灘中央的巨石', text: '調查沙灘中央的巨石', lines: L(any('這些怪……上半身是人的樣子。好奇怪。'), ...G.LN('vp_m1.3'), any('像在叫誰。……不是叫我們。'), ...G.LN('vp_m1.4'), flag('ol_stone_seen')) },
      { t: 'talk', map: 'E01', at: 'ship', dx: 80, u: 'n_ep_erik', name: '埃里克', text: '海邊：把木材交給埃里克', lines: L(...G.LN('vp_m1.5'), flag('vp_island'), go('E02', [700, 760])) }] });

  /* ============================ 第 3～4 場　聖露西亞港 ============================ */
  Q.add({ id: 'vp_m2', ch: 15, main: true, after: 'vp_m1', title: '聖露西亞港', desc: '白色石牆、紅瓦屋頂。港口很熱鬧，可是每個人說話都很小聲。', reward: { exp: 800, gold: 560 },
    steps: [
      { t: 'cut', map: 'E02', lines: L(...G.LN('vp_m2.1'), any('好多石頭房子。地上也是石頭。……走起來腳好硬。', '石頭的房子，石頭的路。……跟我們那邊完全不一樣。'),
        ...G.LN('vp_m2.2'), flag('vp_port')) },
      { t: 'talk', map: 'E02', at: 'captain', u: 'n_ep_isabella', name: '伊莎貝拉', text: '碼頭：船長的托付', lines: L(...G.LN('vp_m2.3'), flag('vp_brief')) },
      { t: 'talk', map: 'E02', at: [440, 452], u: 'n_ep_hunter_m', name: '亞瑟', text: '酒館前：穿暗紅長大衣的男人', lines: L(...G.LN('vp_m2.4'), any('鞭子……跟魔法？好奇怪的組合。'), ...G.LN('vp_m2.5'), flag('vp_hunter')) }] });

  /* ============================ 第 5 場　霍爾頓村 ============================ */
  const SCN = (q, done, run, o) => (G.QSTAGE ? G.QSTAGE.scene(Object.assign({ q, done }, o || {}), run) : done()), OBJ = G.FN.objImg, ifp = (i, t) => (Q.ifp ? Q.ifp(i, t) : null), HK = G.FN.hhAt;
  Q.add({ id: 'vp_m3', ch: 15, main: true, after: 'vp_m2', title: '霍爾頓村', desc: '穿過北邊的石橋，往森林的方向。', reward: { exp: 850, gold: 600 },
    steps: [
      { t: 'cut', map: 'E03', lines: L(...G.LN('vp_m3.1'), any('沒有聲音。連蟲都不叫。'), ...G.LN('vp_m3.2'), any('他們的心跳……沒有了。')) },
      { t: 'hold', map: 'E03', at: [760, 560], text: '撐過村民的三波圍攻', sec: 45, waves: 3, n: 4, foes: ['vp_villager_m', 'vp_villager_f', 'vp_bats', 'vp_villager_m'] },
      { t: 'cut', map: 'E03', lines: G.LN('vp_m3.3') },
      { t: 'kill', map: 'E03', at: 'graveyard', text: '擊退吸血鬼新娘', n: 3, foes: ['vp_bride', 'vp_bats', 'vp_villager_f'], elite: '吸血鬼新娘', eliteSub: '伯爵的新娘' },
      { t: 'look', map: 'E03', at: 'church', label: '廢墟裡的日記', text: '翻看廢墟裡的日記', lines: L(...G.LN('vp_m3.4'), any('（看著井邊）那個女人的口袋裡，有一張照片。……跟馬可給我們的一樣。'), flag('vp_village')) },
      /* 一家一家敲門，找還活著的人 */
      { t: 'fn', map: 'E03', text: '一家一家看，有沒有人還活著', run: (q, done) => SCN(q, done, S => { const DR = [['a', 330, 432, '麵包店', '（烤爐還是溫的。麵包烤焦了，沒有人拿出來。）'], ['b', 640, 424, '有紅色窗簾的家', '（桌上擺著三副碗筷。湯只喝了一半。）'], ['c', 1140, 428, '教堂的地窖', '（門從裡面用長椅頂住。推開以後，沒有人。牆上刻著一道一道的線，刻到第十一道。）']]; let n = 0;
          S.say(Q.Lx(蒼('船長說，有人活著就帶他回去。'), ifp('shion', '……一家一家看吧。')), () => DR.forEach(([id, x, y, nm, t]) => S.pt(id, x, y, nm, () => S.say([nar(t)], () => { S.rm(id); if (++n < 3) return; S.pt('d', 800, 420, '最後一家', () => { S.rm('d'); S.say(G.LN('vp_m3.5'), () => { const c = S.pet('n_a_cat', 800, 408, 0.36, { face: -1, act: 'walk' }); S.go(c, 780, 440, () => { c.act = 'idle'; c.face = G.H.x < c.x ? -1 : 1; S.say(G.LN('vp_m3.6'), () => { const T = S.train({ gap: 0.7 }); T.add(c); S.pt('e', 130, 470, '往港口的石橋', () => { S.rm('e'); T.stop(); c.act = 'walk'; S.go(c, 96, 486, () => { c.act = 'idle'; c.face = 1; S.say(G.LN('vp_m3.7'), () => { F().vp_cat = 1; G.SAVE.markDirty(); S.end(); if (G.QSTAGE.decoRe) G.QSTAGE.decoRe('E03'); }); }, 1.6); }, { obj: null, free: 1 }); }); }, 1.2); }); }, { obj: null, free: 1 }); }), { obj: null, free: 1 }))); }) }] });
  { const go = () => { if (!(G.QSTAGE && G.QSTAGE.DECO)) return G.WAIT(go, 60); G.QSTAGE.DECO.push({ map: 'E03', when: () => !!F().vp_cat && !F().vp_end, pets: [['n_a_cat', 96, 486, 0.36, { face: 1 }]] }); G.QSTAGE.DECO.push({ map: 'E02', when: () => !!F().vp_cat && !!F().vp_end, pets: [['n_a_cat', 752, 724, 0.36, { face: -1 }]] }); }; go(); }

  /* ============================ 第 6 場　黑松林 ============================ */
  /* r3.866.0：被狼群追（一直跑的地圖，規則在 356）：往右跑到空地；倒下的樹擋住路的時候打倒圍上來的，再砍開 */
  (G.RUNMAPS = G.RUNMAPS || {}).Q_run_wood = { name: '黑松林・獸徑', dir: 1, from: 'E04', band: [548, 830], seq: ['a', 'b', 'a', 'b', 'a', 'b', 'a', 'b'], cam: { yt: 436, yb: 840, k: 420, sq: 0.8 }, units: ['x2_core'],
    rk: [['a/p/objs/run_rock_wood1.webp', 160], ['a/p/objs/run_rock_wood2.webp', 116, 0.9]], rocks: [[1300, 620, 1], [1850, 790, 2], [2400, 700, 1], [2950, 600, 1], [3400, 800, 2], [5250, 640, 1], [5750, 790, 1], [6300, 610, 2], [6800, 730, 1], [7350, 800, 1], [7850, 630, 1], [9800, 770, 1], [10300, 620, 1], [10800, 710, 2], [11300, 800, 1], [11800, 610, 1], [12300, 730, 1]],
    gates: [[4400, ['vp_werewolf', 'vp_ghoul', 'vp_bats', 'vp_ghoul']], [8950, ['vp_werewolf', 'vp_ghoul', 'vp_werewolf', 'vp_bats', 'vp_bats']]], cpt: [420, 3500, 4700, 8000, 9250],
    chase: { cl: ['#111920', '#1a252d', '#0c1217', '#26343d', '#080c10'], al: 0.92, pack: { k: 1, L: [['vp_werewolf', 70, 0], ['vp_werewolf', 200, 40], ['vp_werewolf', 130, 130], ['vp_werewolf', 250, 170]] }, grab: (S, x, y, n) => { for (let i = 0; i < Math.min(3, n); i++) S.fx('x2_core', 'fx_hit_cut', { x: x + (i - 1) * 24, y: y - HK(y) * (0.4 + i * 0.12), size: HK(y) * 1.5, by: 'w', tpf: 3, delay: i * 7, tint: '255,120,110' }); } },
    wall: { act: 'cut', hw: 190, P: [['a/p/objs/run_tree.webp', 460, 120, 0], ['a/p/objs/run_tree.webp', 440, 262, -40]], open: 'a/p/objs/run_tree_cut.webp' },
    fall: { kind: 'leap', pet: 'vp_werewolf', k: 1, tint: '255,120,100', hit: (S, x, y, k) => { S.fx('x2_core', 'fx_hit_cut', { x, y: y - k * 0.5, size: k * 1.9, by: 'w', tpf: 3 }); S.fx('x2_core', 'fx_dust', { x, y, size: k * 1.6, by: 'w', tpf: 3, a: 0.7, layer: 'g' }); } },
    fell: ['soma', '……還跑得動。走！'], start: ['快跑！', '往右，跑到林子裡的空地'], shut: ['倒下的樹擋住了路', '先打倒圍上來的'], go: ['砍開了！', '快跑！'], bar: ['離空地還有 # 步', '圍上來的還有 # 隻'],
    talk: [[1700, ['soma', '兩邊的樹叢裡也有。別停！']], [6100, ['ghost', '……獵物……伯爵的……獵物……'], ['soma', '牠們在把我們往前趕。']], [10100, ['soma', '前面有空地！']]] };
  Q.add({ id: 'vp_m4', ch: 15, main: true, after: 'vp_m3', title: '黑松林', desc: '針葉林裡的霧很重。', reward: { exp: 850, gold: 600 },
    steps: [
      { t: 'cut', map: 'E04', lines: L(...G.LN('vp_m4.1'), any('狼的嚎叫。不只一隻。'), ...G.LN('vp_m4.2')) },
      { t: 'fn', map: 'E04', text: '甩開狼群，跑到林子裡的空地', run: (q, done) => G.QSTAGE.runTo('Q_run_wood', q, () => { done(); SC.trans = { t: 0, to: 'E04', at: null }; }) },
      { t: 'cut', map: 'E04', lines: G.LN('vp_m4.3') },
      { t: 'kill', map: 'E04', at: 'clearing_center', text: '擊退狼人首領', n: 3, foes: ['vp_wolf_alpha', 'vp_werewolf', 'vp_ghoul'], elite: '狼人首領', eliteSub: '扯斷鎖鏈的銀鬃巨狼' },
      { t: 'look', map: 'E04', at: 'cabin', label: '獵人小屋的殘骸', text: '調查獵人小屋', lines: L(...G.LN('vp_m4.4'), Q.ifp ? Q.Lx(ifp('shion', '月亮下面……往月亮那邊走？'), () => (G.PARTY && G.PARTY.slots && G.PARTY.slots().includes('shion')) ? null : 蒼('月亮下面……往月亮那邊走。')) : null, flag('vp_forest')) },
      /* 照著月光走出霧 */
      { t: 'fn', map: 'E04', text: '照著月光走，離開這片林子', run: (q, done) => SCN(q, done, S => { let at = null; S.every(() => { if (S.t % 7 === 0) S.fx('x2_core', 'fx_smoke', { x: G.H.x + (Math.random() - 0.5) * 760, y: 480 + Math.random() * 330, size: 260 + Math.random() * 180, by: 'w', tpf: 9, a: 0.34, tint: '190,200,220' }); if (at && S.t % 26 === 0) { const [x, y] = at; for (let i = 0; i < 3; i++) S.fx('fx_common', 'skill_light_pillar_b', { x: x - i * 34 * Math.sign(x - 836 || 1), y: y + i * 14, size: HK(y) * 3.4, by: 'h', anc: 'b', tpf: 8, add: 1, a: 0.34, tint: '170,200,255' }); } });
          const X = [[230, 560, '左邊的樹縫'], [700, 480, '中間的樹縫'], [1430, 520, '右邊的樹縫']], ord = [0, 2, 1]; const W = ord.map((o, i) => ({ P: X.map(([x, y, nm], j) => [x, y, nm, j === o]), set: () => { at = X[o]; }, L: i === 0 ? G.LN('vp_m4.5') : null }));
          G.H.x = 836; G.H.y = 660; S.forks(W, { start: [836, 660], wrong: () => G.LN('vp_m4.6') }, () => { at = null; S.cam(1500, 380); S.later(40, () => S.say(G.LN('vp_m4.7'), () => { S.cam(); S.end(); })); }); }) }] });

  /* ============================ 第 7 場　古堡前庭（獵人同戰） ============================ */
  Q.add({ id: 'vp_m5', ch: 15, main: true, after: 'vp_m4', title: '瓦拉克古堡', desc: '吊橋放下著，像在等人。', reward: { exp: 900, gold: 640 },
    steps: [
      { t: 'cut', map: 'E05', lines: L(...G.LN('vp_m5.1'), any('門是開的。……他在等我們。'), ...G.LN('vp_m5.2')) },
      /* r3.796.0：石像鬼和騎士衝向城門前的前庭——守住吊橋口（上方「前庭」安危條與剩餘秒數，獵人照舊並肩作戰；356 ritual 守護，無施法者） */
      { t: 'fn', map: 'E05', at: [900, 640], text: '和獵人一起守住前庭', run: (q, done) => { if (!G.QSTAGE) return done();
        G.QSTAGE.ritual({ map: 'E05', p: [900, 640], caster: false, guard: 1, dur: 50, hitDmg: 3, foes: ['vp_knight', 'vp_gargoyle', 'vp_bats', 'vp_knight'], maxN: 5, every: 380, elite: true, dist: 380,
          sigil: 'fx_ally_circle', sigilU: 'x2_boss', sigK: 0.9, sigA: 0.75, tint: '220,180,255', aura: false, shards: false, inflow: false, marks: [], fin: 'calm', cam: 1.4, sfx: ['fx_foeorb', 'dark', '150,90,180', 1.0],
          title: '守住前庭', sub: '石像鬼醒了', barLabel: '前庭', failTitle: '前庭失守了', doneTitle: '城門開了', lines: { hit: '前庭被衝進來了！', near: '石像鬼撲向城門了！' } }, done); } },
      { t: 'cut', map: 'E05', lines: [...G.LN('vp_m5.3'), flag('vp_gate')] }] });

  /* ============================ 第 8 場　王座廳・德古拉 ============================ */
  const VPD = () => G.VPD;
  function throneFight(q, done) { const D = VPD(), B = G.BOSS; if (!D || !B) { done(); return; }
    Promise.resolve(B.load('vp_dracula')).then(() => G.ASSET.enemies(['vp_knight', 'vp_bats', 'vp_bride'])).then(() => { if (SC.id !== 'E06') return; const TH = D.TH; TH.gone = false; TH.st = 'seat'; TH.t0 = G.t; G.CAMLOOK = Object.assign({}, D.LOOK);
      G.DLG.start(L(...G.LN('247_vp_story.1'),
        () => SPX() ? G.LN('247_vp_story.2') : G.LN('247_vp_story.3') /* r3.406.0：吸血鬼三件同時裝備的特殊對話（259） */)(), () => {
        const lv = Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1) + 1), mobs = [];
        TH.summon(() => { const P = [[1180, 560, 'vp_knight'], [1240, 700, 'vp_knight'], [1050, 640, 'vp_bride'], [1120, 760, 'vp_bats'], [1300, 620, 'vp_bats']];
          for (const [x, y, k] of P) { const p = SC.snap(x, y, 'walk', 160) || [x, y]; TH.sig.push({ x: p[0], y: p[1], t0: G.t }); const e = G.spawnOni(p[0], p[1], 30, lv, k); if (e) { mobs.push(e); if (k === 'vp_bride') { e.hp = e.hpMax = e.hpMax * 3; e.elite = '吸血鬼新娘'; } } } }, () => { G.CAMLOOK = null; });
        const wait = setInterval(() => { if (SC.id !== 'E06') { clearInterval(wait); return; } if (TH.st !== 'seatwait' || !mobs.length || mobs.some(e => e.st !== 'dead' && e.hp > 0 && G.E.includes(e))) return; clearInterval(wait);
          G.DLG.start(G.LN('247_vp_story.4'), () => D.fight(() => G.STORY.later(40, done))); }, 300); }); }); }
  Q.add({ id: 'vp_m6', ch: 15, main: true, after: 'vp_m5', title: '王座廳', desc: '城門裡傳來管風琴的聲音。', reward: { exp: 1200, gold: 900 },
    steps: [
      { t: 'fn', map: 'E06', text: '擊敗德古拉', run: throneFight },
      { t: 'cut', map: 'E06', lines: L(...G.LN('vp_m6.1'), () => SPX() ? G.LN('vp_m6.4') : G.LN('vp_m6.5'), ...G.LN('vp_m6.2'),
        moment({ shiro: '天亮了。……村子的人，可以休息了。', kuzuha: '他最後的表情……好像有一點羨慕。', ibaraki: '活幾百年，最後只會說人類不可思議。……那就別一開始看不起人類啊。', hayate: '彩繪玻璃的光……變成白的了。風也乾淨了。',
          shion: '永遠，一點都不好。一個人活著，看大家一個一個走掉……', yorimitsu: '異國之鬼，斬了。……可是這次，沒有想像中痛快。', enno: '前鬼想把王座搬回去當椅子。後鬼說太醜。……後鬼的品味比較好。', takemikazuchi: '永遠活著的，不一定是神。也可能只是一個不肯死的人。' }),
        ...G.LN('vp_m6.3'), flag('vp_dracula')) }] });

  /* ============================ 第 9 場　歸來 ============================ */
  Q.add({ id: 'vp_m7', ch: 15, main: true, after: 'vp_m6', title: '歸來', desc: '港口傳來早晨的鐘聲。', reward: { exp: 1000, gold: 800 },
    steps: [{ t: 'talk', map: 'E02', at: 'captain', u: 'n_ep_isabella', name: '伊莎貝拉', text: '港口：回到伊莎貝拉身邊', lines: L(...G.LN('vp_m7.1'), () => F().vp_cat ? G.LN('vp_m7.3') : [],
      ...G.LN('vp_m7.2'), flag('vp_end'),
      act(() => G.UI.banner('外傳　戰慄的血腥魔物　完', '伊莎貝拉的船可往返日本港口、無名之島；王座廳可重打德古拉'))) }] });

  /* ============================ 海那邊的獵人（亞瑟、塞拉、艾琳）：主線 6 段＋支線 3 個＋路上遇到 8 種 ============================
   * 旗標 vh_：vh_open 開放（吸血鬼篇結束、回過日本這邊）、vh_rib 知道緞帶的事、vh_lamp 村裡的燈點起來了、vh_mid 緞帶那段的選擇（1 擋在中間 2 讓他們自己說）、vh_end 結束、vh_rec 可以同行、vh_ev 路上遇到過的
   * 艾琳的動作：idle、walk、talk、light 舉燈點火、turn_away 拉上兜帽（最後一格停住） */
  const ERIN = ['n_ep_erin', 'ep_erin', 'ep_erin_cry'];   /* 地圖人物、半身像、半身像（流淚） */
  const 艾 = t => ({ who: '艾琳', pid: ERIN[1], text: t }), 艾2 = t => ({ who: '艾琳', pid: ERIN[2], text: t });
  const setC = (k, v) => act(() => { F()[k] = v; G.SAVE.markDirty(); }), choice = (...O) => ({ choice: O.map(([label, then]) => ({ label, then })) });
  /* 兩位獵人當友軍時的動作和特效（劇情、同行、守城共用） */
  const wfx = (k, n, x, y, w, o) => G.QSTAGE && G.QSTAGE.play(k, n, Object.assign({ x, y, size: w, by: 'w', tpf: 3 }, o || {}));
  const HUN = { '亞瑟': { u: 'n_ep_hunter_m', cl: { idle: 'idle', walk: 'run', attack: 'attack', hurt: 'hurt' }, hfx: (s, e, k) => { s.cl.attack = s.cl.attack === 'attack' ? 'attack2' : 'attack'; wfx('n_ep_hunter_m', 'fx_whip_spark', e.x, e.y - k * 0.5, k * 1.1, { flip: s.face < 0 }); } },
    '塞拉': { u: 'n_ep_hunter_f', rg: 1, cl: { idle: 'idle', walk: 'run', attack: 'attack', hurt: 'hurt' }, hfx: (s, e, k) => { const b = s.cl.attack === 'attack2'; s.cl.attack = b ? 'attack' : 'attack2'; const x0 = s.x + s.face * k * 0.4, y0 = s.y - k * 0.75, x1 = e.x, y1 = e.y - k * 0.5, n = 9;
      wfx('n_ep_hunter_f', b ? 'fx_holy_bolt' : 'fx_light_needle', x0, y0, k * (b ? 0.7 : 0.6), { tpf: 3, loop: 3, flip: x1 < x0, at: u => u > n ? null : [x0 + (x1 - x0) * u / n, y0 + (y1 - y0) * u / n, 0] }); G.STORY.later(n, () => wfx('n_ep_hunter_f', 'fx_holy_hit', x1, y1, k * 1.1)); } } };
  G.VHUN = HUN;
  /* 現場的兩位：說話時是站著的人，開打時換成會打的友軍（同一個位置，看不出換過） */
  function duo(S) { const P = {}, me = { P, put(nm, x, y, o) { P[nm] = S.who(HUN[nm].u, nm, x, y, o); S.here(nm); return P[nm]; },
      arm() { for (const nm in P) { const h = P[nm], n = h.n; if (!n || h.a) continue; const D = HUN[nm], s = S.ally(nm, D.u, n.x, n.y, { cl: Object.assign({}, D.cl), rg: D.rg, hfx: D.hfx, atkK: 1.5 }); if (!s) continue; s.face = n.face; s._sig = G.t + 150; h.a = s; n.follow = false; n.x = -9999; } },
      disarm() { for (const nm in P) { const h = P[nm], n = h.n, s = h.a; if (!s) continue; h.a = null; const i = G.MALLY.list.indexOf(s); if (i >= 0) G.MALLY.list.splice(i, 1); if (n) { n.x = s.x; n.y = s.y; n.face = s.face; n.st = 'idle'; } } },
      fight(title, W, cb) { me.arm(); S.fight(title, W, () => S.later(24, () => { me.disarm(); cb(); })); } }; return me; }
  /* 艾琳手上的燈籠、村裡燈柱的光 */
  const lant = (S, h) => S.lamp(() => { const n = h.n; if (!n || n.x < -900) return null; const k = HK(n.y); return [n.x + (n.face < 0 ? -1 : 1) * k * 0.17, n.y - k * 0.5]; }, 1.7, 0.62), post9 = (S, p) => { const k = HK(p[1]); S.lamp([p[0] + k * 0.12, p[1] - k * 0.72], 2.3, 0.6); };
  const away = () => !!(F().vh_open && !F().vh_rec);   /* 主線進行中：兩人不在聖露西亞港（獵魔兌換改由修女代管） */
  { const e0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { if (F().vp_end && !F().vh_open && !/^E\d/.test(id)) { F().vh_open = 1; G.SAVE.markDirty(); } return e0.apply(this, arguments); }; }

  Q.add({ id: 'vh_1', ch: 15, main: true, after: 'vp_m7', title: '少了一副棺材', desc: '伊莎貝拉帶來口信：教堂的修女在等你，跟兩位獵人有關。', reward: { exp: 1000, gold: 700 }, need: () => !!F().vh_open,
    steps: [
      { t: 'talk', map: 'E02', at: 'church', u: 'n_ep_nun', name: '修女', text: '聖露西亞港：找教堂的修女', lines: L(...G.LN('vh_1.1')) },
      { t: 'fn', map: 'E05', at: [836, 640], text: '瓦拉克古堡：找亞瑟和塞拉', run: (q, done) => SCN(q, done, S => { const d = duo(S); d.put('亞瑟', 1010, 640, { face: 1 }); d.put('塞拉', 900, 700, { face: 1 }); S.here('修女');
          S.pt('m', 900, 660, '塞拉', () => { S.rm('m'); S.say(L(...G.LN('vh_1.2')), () => d.fight('地窖爬出來的東西', [{ t: ['vp_knight', 'vp_gargoyle'], n: 5 }, { t: ['vp_knight', 'vp_bats'], n: 5 }], find)); }, { obj: null, free: 1, kind: 'talk' });
          const find = () => S.say(L(...G.LN('vh_1.3')), () => {
            G.UI.banner('找痕跡', '前庭裡有三處'); let n = 0, saw = {}; S.follow(d.P['塞拉'], true); S.prop(OBJ('drag_marks'), 1330, 560, { wk: 3.2 }); S.prop(OBJ('wheel_tracks'), 620, 720, { wk: 3.4 }); S.prop(OBJ('seal_nail_pulled'), 1080, 800, { wk: 0.5 });
            const hit = k => { S.rm(k); saw[k] = 1; if (++n < 3) return; S.follow(d.P['塞拉'], false); S.later(20, thread); };
            S.pt('drag', 1330, 580, '長長的刮痕', () => S.say(L(...G.LN('vh_1.4'), any('很重。……可是拖的人很小心，一次都沒有撞到牆。')), () => hit('drag')), { obj: null, free: 1 });
            S.pt('wheel', 620, 740, '車輪的印子', () => S.say(G.LN('vh_1.5'), () => hit('wheel')), { obj: null, free: 1 });
            S.pt('nail', 1080, 816, '拔下來的釘子', () => S.say(G.LN('vh_1.6'), () => hit('nail')), { obj: null, free: 1 }); });
          const thread = () => { const a = d.P['亞瑟']; S.walk(a, 1040, 802, () => { S.face(a, 1); S.say(L(...G.LN('vh_1.7'), ifp('shion', '所以那條緞帶……是她的。'),
              ...G.LN('vh_1.8'), flag('vh_rib')), () =>
              S.ask(G.LN('vh_1.9'), [['進了森林', G.LN('vh_1.10'), false], ['上了船', [亞('……船。')], 1], ['還在城堡裡', G.LN('vh_1.11'), false]], () => S.say(G.LN('vh_1.12'), () => S.end()))); }, 1.6); }; }) }] });

  Q.add({ id: 'vh_2', ch: 15, main: true, after: 'vh_1', title: '港口來了兩個人', desc: '日本的港口，多了兩個外國人。大家都停下來看。', reward: { exp: 900, gold: 640 },
    steps: [
      { t: 'fn', map: 'G06', at: [904, 656], text: '日本的港口：幫塞拉打聽長箱子', run: (q, done) => SCN(q, done, S => { const d = duo(S); d.put('亞瑟', 980, 650, { face: -1 }); d.put('塞拉', 900, 670, { face: -1 }); let n = 0, ate = 0; const STALL = [420, 540]; S.prop(OBJ('fest_dango_stall_on'), STALL[0], STALL[1], { wk: 1.5 });
          const M = { a: ['n_t_human_carrier', '搬運工', 1500, 610], b: ['n_t_human_elder', '賣魚的婆婆', 660, 600], c: ['n_t_human_townswoman', '旅店老闆娘', 130, 610] }; for (const k in M) S.who(M[k][0], M[k][1], M[k][2], M[k][3], { face: 1 }); S.here('搬運工', '賣魚的婆婆', '旅店老闆娘');
          S.pt('m', 900, 690, '塞拉', () => { S.rm('m'); S.say(G.LN('vh_2.1'), () => {
              S.walk(d.P['亞瑟'], 60, 600, () => S.gone(d.P['亞瑟']), 2.2); S.follow(d.P['塞拉'], true); S.z.note = '問過的人　0／3'; const hit = () => { S.z.note = '問過的人　' + (++n) + '／3'; if (n === 3) S.later(20, fin); };
              const T = { a: G.LN('vh_2.2'), b: G.LN('vh_2.3'),
                c: G.LN('vh_2.4') };
              for (const k in T) S.pt(k, M[k][2], M[k][3] + 10, M[k][1], () => S.say(T[k], () => { S.rm(k); hit(); }), { obj: null, free: 1, kind: 'talk' });
              S.pt('d', STALL[0] + 20, STALL[1] + 26, '糰子攤', () => S.say(L(...G.LN('vh_2.5'), choice(['買一串給她', [...G.LN('vh_2.6'), act(() => { ate = 1; })]], ['先辦正事', G.LN('vh_2.7')])), () => S.rm('d')), { obj: null, free: 1 }); }); }, { obj: null, free: 1, kind: 'talk' });
          const fin = () => S.say(L(...G.LN('vh_2.8'), () => ate ? G.LN('vh_2.9') : G.LN('vh_2.10')), () => S.end()); }) },
      { t: 'talk', map: 'G06', at: 'center', dx: -260, u: 'n_gd_magistrate', name: '與力', text: '找與力查帳簿', lines: L(...G.LN('vh_2.11')) },
      { t: 'fn', map: 'hub_city', at: [640, 618], text: '兩岸城：亞瑟被衛兵攔下來了', run: (q, done) => SCN(q, done, S => { const d = duo(S); d.put('亞瑟', 600, 620, { face: 1 }); S.who('n_t_human_guard', '衛兵', 660, 614, { face: -1 }); S.who('n_t_human_guard', '衛兵', 548, 612, { face: 1 }); S.here('衛兵', '塞拉');
          S.pt('m', 630, 634, '亞瑟', () => { S.rm('m'); d.put('塞拉', H.x + (H.x < 630 ? -40 : 40), 636, { face: H.x < 630 ? 1 : -1 }); S.say(L(...G.LN('vh_2.12'),
              choice(['「他是我朋友。」', [setC('vh_vouch', 1), ...G.LN('vh_2.14')]], ['「鞭子我替他保管。」', [setC('vh_vouch', 2), ...G.LN('vh_2.15')]], ['「他找妹妹，找了三年。」', [setC('vh_vouch', 3), ...G.LN('vh_2.16')]]),
              ...G.LN('vh_2.13')), () => S.end()); }, { obj: null, free: 1, kind: 'talk' }); }) }] });

  /* 妖怪村的燈：六根燈柱的位置（點亮以後就一直亮著） */
  const LAMP = [[560, 330], [890, 345], [735, 505], [600, 590], [905, 622], [1075, 700]];
  Q.add({ id: 'vh_3', ch: 15, main: true, after: 'vh_2', title: '晚上才亮的燈', desc: '妖怪村來了一個新鄰居，只有晚上才出門。', reward: { exp: 900, gold: 640 },
    steps: [
      { t: 'talk', map: 'T_yokai', at: 'center', dx: -60, u: 'n_t_tengu_elder', name: '天狗長者', pid: 'tengu_elder', text: '妖怪村：問天狗長者', lines: L(...G.LN('vh_3.1')) },
      { t: 'fn', map: 'T_yokai', text: '晚上：遠遠跟著點燈的人', run: (q, done) => SCN(q, done, S => { S.here('艾琳', '獵戶', '亞瑟', '塞拉'); let e = null; const off = [], hood = on => S.act(e, n => { if (on) { n.act = 'turn_away'; n.lock = 'turn_away'; n.ms = 0; n.st = 'act'; n._hd = 1; } else if (n._hd) { n._hd = 0; n.lock = null; n.act = 'idle'; n.ms = 0; n.st = 'idle'; } });
          S.every(() => { const n = e && e.n; if (n && n._hd && !n._keepHd && Math.hypot(H.x - n.x, (H.y - n.y) * 1.4) / HK(n.y) > 2.6) hood(0); });   /* 退開以後，她把兜帽放下來 */
          const lit = i => () => { S.drop(off[i]); S.prop(OBJ('lantern_pole_on'), LAMP[i][0], LAMP[i][1], { wk: 0.42 }); post9(S, LAMP[i]); hood(0); S.do(e, 'light'); const k = HK(LAMP[i][1]); S.fx('fx_foeorb', 'fire', { x: LAMP[i][0] + 10, y: LAMP[i][1] - k * 0.8, size: k * 0.6, by: 'h', tpf: 4, add: 1 }); G.AU && G.AU.sfx && G.AU.sfx('ui'); };
          let near = 0; const O = { spd: 1.15, near: 2.1, far: 7.5, onNear: () => { S.face(e, H.x < e.n.x ? 1 : -1); hood(1); if (!near++) S.later(80, () => S.say([艾('……誰？'), ...G.LN('vh_3.2')])); else G.UI.toast('太近了，她不敢動'); }, onFar: () => G.UI.toast('她在等燈油燒旺。跟上去') };
          const at = i => [LAMP[i][0] + (i % 2 ? -34 : 34), LAMP[i][1] + 6, 46, lit(i)];
          S.fade(() => { S.sky({ night: 1 }); LAMP.forEach((p, i) => off.push(S.prop(OBJ('lantern_pole_off'), p[0], p[1], { wk: 0.42 }))); e = S.who(ERIN[0], '艾琳', 400, 300, { pid: ERIN[1], face: 1 }); lant(S, e); H.x = 250; H.y = 560; H.face = 1; }, () => S.say(G.LN('vh_3.3'), () => { G.UI.banner('跟著點燈的人', '保持一段距離，別嚇到她'); S.lead(e, [at(0), at(1), at(2)], O, mid); }));
          const mid = () => { const W = [S.who('n_t_human_carrier', '獵戶', 1000, 520, { face: -1 }), S.who('n_t_human_carrier', '獵戶', 1040, 556, { face: -1 })]; S.cam(860, 500); W.forEach((w, i) => S.walk(w, 850 + i * 40, 512 + i * 26, null, 1.8)); S.later(20, () => { S.face(e, -1); hood(1); if (e.n) e.n._keepHd = 1; }); S.later(100, () => S.say(G.LN('vh_3.4'), () => { S.cam(); W.forEach(w => S.gone(w));
              S.drive('抓人的獵戶', '打到他們跑就好', [{ t: 'nobushi', n: 2 }, { t: 'bushi', n: 1 }], () => { if (e.n) e.n._keepHd = 0; hood(0); S.face(e, H.x < e.n.x ? -1 : 1); S.say(L(艾('……謝謝。'), 艾('你身上，有聖水的味道。'), ...G.LN('vh_3.5'), 艾('……拿聖水的那個人。他的鞭子上，有沒有緞帶？'), ...G.LN('vh_3.6'), 艾('……他還留著。'), 艾('請告訴他，不要來。'), 艾('……不對。'), 艾('請告訴他，等我把燈點完。我在橋上等他。')), () => { O.near = 0; S.lead(e, [at(3), at(4), at(5)], O, fin); }); }); })); };
          const fin = () => { F().vh_lamp = 1; G.SAVE.markDirty(); S.say(G.LN('vh_3.7'), () => { S.walk(e, 1470, 708, null, 1.2); S.later(110, () => S.end()); }); }; }) }] });

  Q.add({ id: 'vh_4', ch: 15, main: true, after: 'vh_3', title: '白色的緞帶', desc: '妖怪村的橋上，有人提著燈籠在等。', reward: { exp: 900, gold: 640 },
    steps: [{ t: 'fn', map: 'T_yokai', at: [1200, 706], text: '妖怪村的橋：陪亞瑟去見她', run: (q, done) => SCN(q, done, S => { const d = duo(S); S.sky({ night: 1 }); const e = S.who(ERIN[0], '艾琳', 1480, 706, { pid: ERIN[1], face: -1 }); d.put('亞瑟', 1190, 702, { face: 1 }); d.put('塞拉', 1140, 718, { face: 1 }); S.here('艾琳', '天狗長者'); S.hide('天狗長者'); const a = d.P['亞瑟']; lant(S, e); LAMP.forEach(p => post9(S, p));
        const raise = on => S.act(a, n => { if (on) { n.act = 'attack'; n.lock = 'attack'; n.st = 'act'; n._fz = 260; } else { n._fz = -1; n.lock = null; n.act = 'idle'; n.ms = 0; n.st = 'idle'; } });
        S.pt('m', 1200, 712, '亞瑟', () => { S.rm('m'); S.walk(a, 1370, 704, () => S.later(16, () => S.say(L(艾('……哥哥。你的大衣，破了。'), ...G.LN('vh_4.1'), 艾('你瘦了。'), ...G.LN('vh_4.2'), 艾('嗯。停在那一天了。'), 艾('父親呢？'), ...G.LN('vh_4.3'), 艾('我知道。我在箱子裡，都聽見了。'), 艾('他也跟你說了我的事，對不對？'), ...G.LN('vh_4.4'), 艾('那就照你答應的做。我不會跑。')), () => { S.act(e, n => { n.act = 'turn_away'; n.lock = 'turn_away'; n.ms = 0; n.st = 'act'; }); let v = 0; S.later(76, () => raise(1)); S.later(100, () =>   /* 對話時畫面是停的：動作做完再接下一句 */
            S.say([...G.LN('vh_4.5'), choice(['擋在中間', [act(() => { v = 1; })]], ['讓他們自己說', [act(() => { v = 2; })]])], () => { F().vh_mid = v; G.SAVE.markDirty(); const go = v === 1 ? (() => { S.smoke(H.x, H.y, 0.7); H.x = 1420; H.y = 708; H.face = -1; return G.LN('vh_4.6'); })() : [...G.LN('vh_4.7'), 艾('嗯。'), ...G.LN('vh_4.8'), 艾('所以我現在，替別人點。')];
              S.say(go, () => { raise(0); S.act(e, n => { n.lock = null; n.act = 'idle'; n.ms = 0; n.st = 'idle'; }); S.later(20, () => S.say(L(...G.LN('vh_4.9'), 艾('可是哥哥，我已經不是人了。')), () => { const c = S.who('n_t_tengu_elder', '天狗長者', 1120, 706, { pid: 'tengu_elder', face: 1 }); S.walk(c, 1290, 708, null, 1.5); S.later(80, () => S.say(L(...G.LN('vh_4.10'),
                  moment({ kuzuha: '我媽媽也是妖怪。……她點的燈，我到現在都記得。', ibaraki: '我是鬼。先跟妳說，那個河童會一直送黃瓜，送到妳點頭為止。', shiro: '我以前是石頭。現在每天都有人叫我吃飯。', shion: '緞帶的事，原來是這樣。……太好了。她還在。' }),
                  艾2('……可以嗎？'), ...G.LN('vh_4.11'), 艾2('你還是一樣，只會說這種話。'), ...G.LN('vh_4.12'), 艾('等一下再還。還有一件事。'), 艾('伯爵的騎士長，在找我。他說，新娘要回到王座旁邊，等主人醒來。'), 艾('他的船，今天晚上會靠岸。'), ...G.LN('vh_4.13')), () => S.end())); })); }); })); })), 1.5); }, { obj: null, free: 1, kind: 'talk' }); }) }] });

  /* 村裡的老朋友：已經搬來的先，最多兩位；本來站在村裡的那一個先收起來 */
  const VFR = [['c1_b_patrol', '鎌鼬長兄', [1010, 590], { idle: 'kama1_idle_left3q', walk: 'kama1_run_left3q', atk: 'kama1_spin_left3q', dmg: 2.4, fx: e => G.YSK.ELFX.go(H, 'spin_gust', e.x, e.y, {}, 40) }, '風裡有鐵鏽味。……我去吹散它。'], ['c3_b_gift', '九尾', [900, 700], { idle: 'kyubih_idle_right3q', walk: 'kyubih_walk_right3q', atk: 'kyubih_cast_right3q', rg: 1, dmg: 2.6, fx: e => G.YSK.ELFX.go(H, 'silver_foxfire', e.x, e.y, {}, 46) }, '那孩子的燈，把我家門口也照亮了。誰都不准帶走。'],
    ['c4_b_guard', '雷獸', [880, 560], { idle: 'raijuo_idle_right3q', walk: 'raijuo_run_right3q', atk: 'raijuo_claw_right3q', dmg: 2.6, fx: e => G.YSK.ELFX.go(H, 'lightning_strike', e.x, e.y, {}, 40) }, '（低沉的雷聲）……吵醒我了。']];
  Q.add({ id: 'vh_5', ch: 15, main: true, after: 'vh_4', title: '來接新娘的人', desc: '黑色的船，今天晚上要靠岸。', reward: { exp: 1100, gold: 760 },
    steps: [
      { t: 'fn', map: 'G06', at: [904, 656], text: '日本的港口：等黑色的船', run: (q, done) => SCN(q, done, S => { const d = duo(S); S.sky({ night: 1 }); S.here('騎士長'); d.put('亞瑟', 960, 640, { face: 1 }); d.put('塞拉', 890, 690, { face: 1 });
          S.pt('m', 900, 660, '塞拉', () => { S.rm('m'); const K9 = [[1560, 600, 1.25], [1610, 660, 1], [1600, 540, 1], [1650, 620, 1]].map(([x, y, k], i) => S.pet('vp_knight', x, y, k, { face: -1, act: 'walk', ph: i * 160 })); K9.forEach((n, i) => S.go(n, 1250 + (i ? 70 + i * 26 : 0), n.y, () => { n.act = 'idle'; }, 1.3)); S.cam(1240, 580); S.later(190, () => S.say(G.LN('vh_5.1'), () => { S.cam(); K9.forEach(n => S.drop(n)); K9.forEach(n => S.smoke(n.x, n.y, 1.2)); d.fight('上岸的騎士', [{ t: ['vp_knight'], n: 4 }, { t: ['vp_knight', 'vp_bats'], n: 6 }], () => S.say(G.LN('vh_5.2'), () => S.end())); })); }, { obj: null, free: 1, kind: 'talk' }); }) },
      { t: 'fn', map: 'T_yokai', at: [1010, 650], text: '妖怪村：守住村口', run: (q, done) => SCN(q, done, S => { const d = duo(S); S.sky({ night: 1 }); S.here('騎士長', '艾琳', '天狗長者', '塞拉'); const fr = VFR.filter(v => F()['yv_' + v[0]]).slice(0, 2), nm = fr.map(v => v[1]), hid = G.NPC.filter(n => n.anim && n.hx !== undefined && nm.includes(n.name)); G.NPC = G.NPC.filter(n => !hid.includes(n)); S.onEnd(() => { if (SC.id === 'T_yokai') for (const n of hid) if (!G.NPC.includes(n)) G.NPC.push(n); });
          LAMP.forEach(p => { post9(S, p); if (!F().vh_lamp) S.prop(OBJ('lantern_pole_on'), p[0], p[1], { wk: 0.42 }); }); const s = S.who(HUN['塞拉'].u, '塞拉', 1010, 640, { face: 1 }), e = S.who(ERIN[0], '艾琳', 735, 520, { pid: ERIN[1], face: 1 }); lant(S, e); d.put('亞瑟', 1090, 700, { face: 1 });
          S.pt('m', 990, 656, '塞拉', () => { S.rm('m'); S.say(L(...G.LN('vh_5.3'), 艾('我也——'), ...G.LN('vh_5.4'), 艾('……嗯。')), () => { d.arm(); fr.forEach(v => S.friend(v[1], v[2][0], v[2][1], v[3])); let c = 0;
              const g = S.every(() => { if (++c % 150) return; const L9 = G.E.filter(o => o.st !== 'dead' && o.hp > 0 && !o.ally && !(o.delay > 0) && s.n && Math.hypot(o.x - s.n.x, o.y - s.n.y) < 420).slice(0, 3); if (!L9.length) return; S.do(s, 'skill'); for (const o of L9) { const k = HK(o.y); wfx('n_ep_hunter_f', 'fx_holy_cross', o.x, o.y - k * 0.4, k * 1.6); G.damageOni(o, 1.6, true, false, { party: { face: 1 } }); } });
              if (fr[0]) S.later(200, () => G.UI.toast(fr[0][1] + '：' + fr[0][4])); if (fr[1]) S.later(620, () => G.UI.toast(fr[1][1] + '：' + fr[1][4]));
              S.guard({ who: s, dur: 55, guard: 1, hitDmg: 4, keepHero: 1, foes: ['vp_knight', 'vp_gargoyle', 'vp_knight', 'vp_bats'], maxN: 6, every: 300, zones: [[1480, 706], [1440, 716], [140, 600]], elite: false, sigil: 'fx_sigil_shrine', sigK: 1.5, tint: '255,236,190', shards: false, inflow: false, marks: [33, 66], fin: 'calm', sfx: ['fx_foeorb', 'dark', '150,90,180', 1.0], title: '守住村口', sub: '別讓騎士碰到塞拉', barLabel: '塞拉的光', failTitle: '光熄了', doneTitle: '守住了', lines: { hit: '唔……還撐得住！', near: '騎士靠近塞拉了！', 33: '燈都還亮著。', 66: '再一下！' } }, () => { S.off(g); boss(); }); }); }, { obj: null, free: 1, kind: 'talk' });
          const boss = () => { S.say(G.LN('vh_5.5'), () => { G.UI.banner('騎士長', '伯爵的護衛'); S.mob([{ t: 'vp_knight', at: [1400, 706], k: 1.3, hp: 7, name: '騎士長' }], ([b]) => { if (!b) return after(1300, 706); let x = b.x, y = b.y; const f = S.every(() => { if (b.st !== 'dead' && b.hp > 0) { x = b.x; y = b.y; return; } S.off(f); S.later(40, () => after(x, y)); }); }); }); };
          const after = (x, y) => { d.disarm(); const kn = S.pet('vp_knight', x, y, 1.3, { lie: 1, face: x > 900 ? -1 : 1 }), a = d.P['亞瑟']; S.walk(e, Math.max(400, x - 90), y + 8, null, 2.4); S.walk(a, Math.max(340, x - 150), y - 6, null, 2.4); S.later(150, () => S.say(L(...G.LN('vh_5.6'), 艾('那是他的事。'), 艾('你也不用再等了。'), act(() => { let k = 1; const f = S.every(() => { k -= 0.02; kn.a = Math.max(0, k); if (S.t % 8 === 0) S.fx('fx_foeorb', 'wisp', { x: x + (Math.random() - 0.5) * 60, y: y - 14, size: 26, tpf: 5, add: 1, tint: '255,226,170' }); if (k <= 0) { S.off(f); S.drop(kn); } }); }), ...G.LN('vh_5.7'),
              () => fr.length ? [nar('（' + nm.join('和') + '收起爪子，看了看亮著的燈，各自回家了。）')] : [], ...G.LN('vh_5.8'), 艾('還沒有。'), ...G.LN('vh_5.9'), 艾('這個是他給我戴的。我要自己還他。'), ...G.LN('vh_5.10')), () => S.end())); }; }) }] });

  Q.add({ id: 'vh_6', ch: 15, main: true, after: 'vh_5', title: '不再等他的人', desc: '艾琳要親手把戒指還給伯爵。', reward: { exp: 1600, gold: 1200 },
    steps: [{ t: 'fn', map: 'E06', text: '王座廳：陪艾琳還戒指', run: (q, done) => { const D = VPD(), B = G.BOSS; if (!D || !B || !G.QSTAGE) return done(); Promise.resolve(B.load('vp_dracula')).then(() => A.load('b_vp_dracula')).catch(() => {}).then(() => G.ASSET.enemies(['vp_knight', 'vp_bats'])).then(() => { if (SC.id !== 'E06') return; const TH = D.TH; TH.gone = false; TH.st = 'seat'; TH.t0 = G.t; if (G.HUB) G.HUB.marks = G.HUB.marks.filter(m => m.id !== 'vpthrone');
          SCN(q, done, S => { const d = duo(S); d.put('亞瑟', 940, 600, { face: 1 }); d.put('塞拉', 900, 690, { face: 1 }); const e = S.who(ERIN[0], '艾琳', 760, 640, { pid: ERIN[1], face: 1 }); S.here('艾琳', '德古拉'); H.x = 1000; H.y = 650; H.face = 1; G.CAMLOOK = Object.assign({}, D.LOOK);
            const one = 亞('三年前你走進我家，我站在樓梯上，動都不敢動。'), hi = F().vh_mid === 2 ? [艾('我不是你的新娘。'), ...G.LN('vh_6.1'), 艾('所以我來還你。'), one, ...G.LN('vh_6.2')] : [one, ...G.LN('vh_6.3'), 艾('嗯。我來還你。')];
            S.later(30, () => S.say(L(...G.LN('vh_6.4'), ...hi, ...G.LN('vh_6.5')), () => { G.CAMLOOK = null; S.walk(e, 190, 560, null, 2.6); d.arm(); D.fight(() => S.later(50, win)); }));
            const win = () => { d.disarm(); const a = d.P['亞瑟'], s = d.P['塞拉']; S.act(e, n => { n.x = Math.max(n.x, 900); n.y = 600; }); S.walk(e, 1392, 556, () => { S.face(e, 1); S.say(L(...G.LN('vh_6.6'), 艾('你說，人活得太短，所以你給我永遠。'), 艾('那三年，我躺在箱子裡，聽哥哥從上面走過去。每天晚上，走過去，再走回來。'), 艾('永遠是什麼樣子，我知道了。……很安靜，也很冷。'), act(() => { try { G.YSK.ELFX.go(H, 'holy_glint', 1456, 432, {}, 50); } catch (x) {} G.AU && G.AU.sfx && G.AU.sfx('ui'); }), ...G.LN('vh_6.7'), 艾('你下次醒來，不會有人等你了。')), () => {
                S.walk(a, 1270, 600, null, 1.8); S.walk(s, 1210, 660, null, 1.8); S.walk(e, 1340, 596, null, 1.2); S.later(110, () => S.say(L(...G.LN('vh_6.8'), 艾2('要還我，人就要回來。'), ...G.LN('vh_6.9'), 艾('我要回村子了。今天的燈，還沒有點。'),
                  ...G.LN('vh_6.10'), () => F().vh_mid === 1 ? G.LN('vh_6.12') : G.LN('vh_6.13'), ...G.LN('vh_6.11'),
                  flag('vh_end'), flag('vh_rec'), choice(['一起走吧', [act(() => { if (G.SZFOL) { G.SZFOL.setFol('vm', 1, 1); G.SZFOL.setFol('vs', 1, 1); } }), 亞('走。')]], ['先回去休息吧', G.LN('vh_6.14')])), () => { S.end(); G.STORY.later(30, () => G.UI.banner('亞瑟、塞拉', '可以一起走了。選單「夥伴」的「同行」')); })); }); }, 1.6); }; }, { quiet: false }); }); } }] });

  /* ---------- 支線三個 ---------- */
  Q.add({ id: 'vs_flower', ch: 15, after: 'vh_6', title: '多的那一朵花', desc: '賣花的女孩，每次都多送塞拉一朵。', reward: { exp: 500, gold: 400 },
    steps: [
      { t: 'talk', map: 'E02', at: [500, 462], u: 'n_ep_hunter_f', name: '塞拉', text: '聖露西亞港：塞拉有事想問', lines: L(...G.LN('vs_flower.1')) },
      { t: 'talk', map: 'E02', at: 'fountain', u: 'n_ep_flower', name: '賣花少女', text: '問賣花的女孩', lines: L(...G.LN('vs_flower.2'), choice(['「要我告訴她嗎？」', G.LN('vs_flower.4')], ['「妳自己跟她說。」', G.LN('vs_flower.5')]),
        ...G.LN('vs_flower.3')) },
      { t: 'fn', map: 'E02', at: [560, 544], hid: ['n_ep_hunter_m', 'n_ep_hunter_f', 'n_ep_flower'], text: '把花放在塞拉坐的地方', run: (q, done) => SCN(q, done, S => { S.here('塞拉', '亞瑟', '諾拉', '賣花少女'); const P = [560, 544], FL = [690, 536], g = S.who('n_ep_flower', '賣花少女', FL[0], FL[1], { pid: 'ep_flower', face: -1 });
          S.pt('p', P[0], P[1], '塞拉坐的地方', () => { S.rm('p'); S.prop('a/p/objs/item_wild_chrysanthemum.webp', P[0], P[1], { wk: 0.6 }); const s = S.who(HUN['塞拉'].u, '塞拉', P[0] + 230, P[1] + 90, { face: -1 }), a = S.who(HUN['亞瑟'].u, '亞瑟', P[0] + 300, P[1] + 80, { face: -1 });
            S.walk(s, P[0] + 36, P[1] + 10, () => S.say(G.LN('vs_flower.6'), () => S.walk(s, FL[0] - 56, FL[1] + 4, () => { S.face(s, 1); S.face(g, -1); S.say(G.LN('vs_flower.7'), () => S.end()); }, 2.2)), 1.4); }, { obj: null, free: 1 }); }) }] });
  Q.add({ id: 'vs_run', ch: 15, after: 'vh_6', title: '先學會跑', desc: '道場的庭院裡，新八追著一個穿紅大衣的人。', reward: { exp: 500, gold: 400 },
    steps: [{ t: 'fn', map: 'T_dojo_yard', at: [800, 560], text: '玄武館的庭院：追上亞瑟', run: (q, done) => SCN(q, done, S => { S.here('亞瑟', '新八', '孩子', '塞拉'); const a = S.who(HUN['亞瑟'].u, '亞瑟', 860, 560, { face: -1 }), n8 = S.who('n_dj_shinpachi', '新八', 760, 570, { face: 1 }), k1 = S.who('n_yuzukichi', '孩子', 720, 600, { face: 1 }), k2 = S.who('n_renta', '孩子', 790, 610, { face: 1 }); const KD = [n8, k1, k2];
          S.pt('m', 820, 590, '新八', () => { S.rm('m'); S.say(G.LN('vs_run.1'), chase); }, { obj: null, free: 1, kind: 'talk' });
          const R9 = [[1300, 520], [1450, 640], [1180, 740], [820, 700], [420, 720], [260, 580], [480, 500], [860, 480]];
          const chase = () => { G.UI.banner('追上亞瑟', '抄近路，堵在他前面'); let i = 0; KD.forEach(h => S.act(h, n => { n._run = 1; })); 
            const f = S.every(() => { const n = a.n; if (!n) return; S.aim(n.x, n.y); const go = (m, x, y, v) => { const dx = x - m.x, dy = y - m.y, D = Math.hypot(dx, dy); if (D < v + 1) { m.st = 'idle'; m.tx = undefined; return 1; } m.x += dx / D * v; m.y += dy / D * v; if (Math.abs(dx) > 2) m.face = Math.sign(dx); m.st = 'walk'; m.tx = x; m.ty = y; m.spd = 0; m.act = m.un && m.un.act.run ? 'run' : m.act; };
                const dh = Math.hypot(H.x - n.x, (H.y - n.y) * 1.4) / HK(n.y); if (go(n, R9[i][0], R9[i][1], (dh < 3.5 ? 3.35 : 2.2) * SC.depth(n.y))) { i = (i + 1) % R9.length; if (i % 3 === 0) S.bub(a, ['腳抬高。', '別看我。看我要去的地方。', '太慢。'][(i / 3) % 3 | 0], 110); }
                KD.forEach((h, j) => { const m = h.n; if (m) go(m, n.x - n.face * (70 + j * 40), n.y + (j - 1) * 26, (1.9 + j * 0.1) * SC.depth(m.y)); }); if (S.t === 600 && n8.n) S.bub(n8, '蒼真哥，從那邊堵他！', 120);
                if (dh > 0.85) return; S.off(f); a.n.st = 'idle'; a.n.act = 'idle'; a.n.tx = undefined; catchIt(); }); };
          const catchIt = () => { const n = a.n; S.say(G.LN('vs_run.2'), () => { KD.forEach((h, j) => S.walk(h, n.x + [-34, 30, 4][j], n.y + [4, 6, 16][j], null, 3)); S.later(80, () => S.say(G.LN('vs_run.3'), () => { KD.forEach((h, j) => S.walk(h, n.x - 130 + j * 6, n.y - 24 + j * 24, () => S.face(h, 1), 2)); S.face(a, 1); S.later(70, () => { S.do(a, 'attack'); S.later(26, () => { S.cut(n.x + 110, n.y, 0.5); wfx('n_ep_hunter_m', 'fx_whip_spark', n.x + 110, n.y - 34, 70); });
                  S.later(80, () => { S.act(n8, m => { const X = m.un.act; S.do(n8, X.atk1 ? 'atk1' : X.attack ? 'attack' : 'talk'); }); S.later(50, () => S.say(G.LN('vs_run.4'), () => S.end())); }); }); })); }); }; }) }] });
  Q.add({ id: 'vs_red', ch: 15, after: 'vh_6', title: '院子裡的紅花', desc: '馬可想去霍爾頓，看表姊家的院子。', reward: { exp: 600, gold: 450 },
    steps: [
      { t: 'talk', map: 'E02', at: [870, 690], u: 'n_ep_marco', name: '馬可', text: '聖露西亞港：馬可下定決心了', lines: L(...G.LN('vs_red.1')) },
      { t: 'fn', map: 'E03', at: [500, 640], text: '霍爾頓村：陪馬可走到院子', run: (q, done) => SCN(q, done, S => { const d = duo(S), Y = [1290, 520]; S.here('馬可'); H.x = 240; H.y = 640; H.face = 1; const m = S.who('n_ep_marco', '馬可', 190, 650, { face: 1 }); d.put('亞瑟', 310, 610, { face: 1 }); d.put('塞拉', 150, 690, { face: 1 }); const fl = [S.prop(OBJ('rebirth_flower'), Y[0], Y[1], { wk: 3 }), S.prop(OBJ('rebirth_flower'), Y[0] + 150, Y[1] + 14, { wk: 2.5 })]; let on = 0;
          S.later(20, () => S.say(G.LN('vs_red.2'), () => { d.arm(); S.follow(m, true); on = 1; G.UI.banner('陪馬可走到院子', '教堂旁邊，那一片紅色'); S.pt('y', Y[0] - 60, Y[1] + 40, '開滿紅花的院子', () => { if (w >= 2 && on) arrive(); }, { obj: null, free: 1 }); })); let w = 0;
          const f = S.every(() => { if (!on || !m.n) return; if (w < 2 && H.x > [560, 940][w]) { w++; on = 0; S.fight(['屋子裡跑出來的東西', '墓園那邊的東西'][w - 1], [{ t: w === 1 ? ['vp_villager_m', 'vp_villager_f'] : ['vp_ghoul', 'vp_bats'], n: 5 }], () => S.later(16, () => S.say(w === 1 ? G.LN('vs_red.3') : G.LN('vs_red.4'), () => { on = 1; }))); return; }
            if (w >= 2 && S.near(Y[0] - 60, Y[1] + 40, 1.2)) arrive(); });
          const arrive = () => { { S.off(f); S.rm('y'); on = 0; S.follow(m, false); d.disarm(); S.walk(m, Y[0] - 40, Y[1] + 26, () => { S.face(m, 1); S.say(L(...G.LN('vs_red.5'), choice(['帶一株走', [setC('vs_red_v', 1), ...G.LN('vs_red.6')]], ['讓它們留在這裡', [setC('vs_red_v', 2), ...G.LN('vs_red.7')]])), () => S.end()); }, 1.4); } }; }) }] });

  /* ---------- 之後看得到的：村裡的燈、住下來的艾琳、院子裡的花、船邊的花 ---------- */
  { const go = () => { if (!(G.QSTAGE && G.QSTAGE.DECO)) return G.WAIT(go, 60); const D9 = G.QSTAGE.DECO; D9.push({ map: 'T_yokai', when: () => !!F().vh_lamp && !Q.active('vh_3'), props: LAMP.map(p => [OBJ('lantern_pole_on'), p[0], p[1], { wk: 0.42 }]) });
      D9.push({ map: 'T_yokai', when: () => !!F().vh_end, who: [[ERIN[0], '艾琳', 330, 286, ['太陽還沒下山。……我站在屋簷底下就好。', '河童今天又送了黃瓜。我排到第二排了。', '哥哥昨天來，站在那邊看我點燈，看了一個晚上。什麼都沒說。', '這裡的人，會問我今天睡得好不好。……好久沒有人問了。', '最後一盞燈，我都留到最後才點。這樣，走夜路的人就知道到家了。'], { pid: ERIN[1], face: 1 }]] });
      D9.push({ map: 'E03', when: () => Q.isDone('vs_red'), props: [[OBJ('rebirth_flower'), 1290, 520, { wk: 3 }], [OBJ('rebirth_flower'), 1440, 534, { wk: 2.5 }]] }); D9.push({ map: 'E02', when: () => F().vs_red_v === 1 && Q.isDone('vs_red'), props: [[OBJ('rebirth_flower'), 800, 706, { wk: 0.9 }]] }); }; go(); }

  /* ---------- 路上遇到 8 種（主線結束後；進圖一半機率，聽過就換下一種，八種都聽過再從頭） ---------- */
  { const M = HUN['亞瑟'].u, W = HUN['塞拉'].u, fol = k => !!(G.SZFOL && G.SZFOL.on && G.SZFOL.on(k)), two = (u, nm, dx, dy) => (e, n) => { const id = SC.id, p = SC.snap ? SC.snap(n.x + dx, n.y + dy, 'walk', 80) : [n.x + dx, n.y + dy]; if (p) G.HW.add(u, p[0], p[1], nm).then(k => { if (!k) return; if (SC.id !== id) return G.AMB.remove(k); k.face = dx > 0 ? -1 : 1; n.face = -k.face; k._evc = 1; k.mev = 1; }); };
    const EV8 = [
      { id: 'dango', map: 'hub_city', u: W, name: '塞拉', dx: -170, dy: 6, prop: ['fest_dango_stall_on', 60, -14, 1.5], L: () => [...G.LN('dango.1'), choice(['借她一文', G.LN('dango.2')], ['跟老闆說情', G.LN('dango.3')])] },
      { id: 'floor', map: 'T_dojo', u: M, name: '亞瑟', dx: 150, dy: 60, L: () => G.LN('floor.1') },
      { id: 'light', map: 'hub_shrine', u: W, name: '塞拉', dx: 170, dy: -90, L: () => G.LN('light.1') },
      { id: 'song', map: 'T_ashihomura', u: M, name: '亞瑟', dx: 130, dy: 40, prop: ['banquet_sake_set', 34, 8, 0.6], two: [W, '塞拉', -58, 10], L: () => G.LN('song.1') },
      { id: 'lamp', map: 'T_yokai', u: M, name: '亞瑟', dx: -350, dy: -262, L: () => [艾('哥哥，你走太快了。'), ...G.LN('lamp.1'), 艾('現在又太慢了。'), ...G.LN('lamp.2'), 艾('這樣剛好。')] },
      { id: 'arm', map: 'T_kayamori', u: M, name: '亞瑟', dx: 140, dy: 40, ok: () => !!(G.SAVE.data.party || F().ibarakiJoin || true), L: () => G.LN('arm.1') },
      { id: 'cat', map: 'T_kawagishi', u: M, name: '亞瑟', dx: -700, dy: 268, two: ['n_t_human_guard', '衛兵', 62, -4], L: () => G.LN('cat.1') },
      { id: 'boat', map: 'G06', u: W, name: '塞拉', dx: 260, dy: 20, two: [M, '亞瑟', 60, -6], L: () => [...G.LN('boat.1'), choice(['一起去', [亞('走。'), act(() => { if (G.SZFOL) { G.SZFOL.setFol('vm', 1, 1); G.SZFOL.setFol('vs', 1, 1); } SC.trans = { t: 0, to: 'E05', at: null }; })]], ['下次吧', G.LN('boat.2')])] }];
    let roll = null; const seen = () => { let v = F().vh_ev; if (!v || EV8.every(e => v[e.id])) v = F().vh_ev = {}; return v; };
    const e1 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { roll = F().vh_rec && Math.random() < 0.5 ? id : null; return e1.apply(this, arguments); };
    const go = () => { if (!G.MEV || !G.HW || !G.HW.add) return G.WAIT(go, 80); for (const e of EV8) G.MEV.add({ id: 'vh_' + e.id, u: e.u, name: e.name, dx: e.dx, dy: e.dy, on: id => id === e.map && roll === id, when: () => !!F().vh_rec && !seen()[e.id] && !(G.VPENC && G.VPENC !== e.id) && !(fol('vm') && (e.name === '亞瑟' || (e.two && e.two[1] === '亞瑟'))) && !(fol('vs') && (e.name === '塞拉' || (e.two && e.two[1] === '塞拉'))) && !Q.L.some(q => { const s = Q.cur(q.id); return s && s.map === e.map && (q.main || /^v/.test(q.id)); }),
        place: (o, n) => { if (e.prop) { const [k9, dx, dy, wk] = e.prop, src = OBJ(k9), k = 'zs_' + src.replace(/\W/g, '_'); G.ASSET.img(k, src).catch(() => {}); G.NPC.push({ qsimg: k, x: n.x + dx, y: n.y + dy, wk, base: 1, face: 1, name: '', deco: 1, hold: true, keep: 1, _qsKeep: 1 }); } if (e.two) two(...e.two)(o, n); },
        talk: () => { seen()[e.id] = 1; G.SAVE.markDirty(); G.DLG.start(e.L()); } }); }; go(); G.VHEV = { EV8, force: id => { roll = id; } }; }
  G.VHQ = { away, duo, HUN, LAMP };

  /* ---------- 伊莎貝拉的船：G06 ↔ E01／E02 ---------- */
  const sea = (label, to, at) => ({ label, then: [act(() => { SC.trans = { t: 0, to, at: at || null }; })] });
  const TRIP = {
    G06: [[1320, 700], '伊莎貝拉的船・出航', () => F().vp_open, () => [].concat(!F().vp_island ? [sea('前往聖露西亞港', 'E01', [600, 560])] : [sea('聖露西亞港', 'E02', [700, 760])]).concat(F().vp_end ? [sea('無名之島', 'E01', [600, 560])] : [])],
    E02: [[640, 780], '伊莎貝拉的船', () => F().vp_port, () => [sea('回日本的港口', 'G06')].concat(F().vp_end ? [sea('無名之島', 'E01', [600, 560])] : [])],
    E01: [[420, 470], '伊莎貝拉的船', () => F().vp_island, () => [sea('聖露西亞港', 'E02', [700, 760]), sea('回日本的港口', 'G06')]] };
  setInterval(() => { try { const HB = G.HUB, b = TRIP[SC.id]; if (!HB || !HB.marks || !b || SC.trans) return; const ok = b[2](), has = HB.marks.some(m => m.id === 'vptrip');
      if (!ok) { if (has) HB.marks = HB.marks.filter(m => m.id !== 'vptrip'); return; } if (has) return; const p = (SC.snap && SC.snap(b[0][0], b[0][1], 'walk', 220)) || b[0];
      HB.marks.push({ id: 'vptrip', x: p[0], y: p[1], label: b[1], kind: 'look', main: false, run: () => G.DLG.start([...G.LN('vptrip.1'), { choice: b[3]().concat([{ label: '留下', then: [] }]) }]) }); } catch (x) {} }, 1000);
  /* ---------- 王座：打倒後可重打 ---------- */
  setInterval(() => { try { const HB = G.HUB, D = VPD(); if (!HB || !HB.marks || SC.id !== 'E06' || SC.trans || !D) return; const ok = F().vp_dracula && !Q.active('vp_m6') && !Q.active('vh_6') && !(G.BOSS && G.BOSS.enc) && !D.TH.gone, has = HB.marks.some(m => m.id === 'vpthrone');
      if (!ok) { if (has) HB.marks = HB.marks.filter(m => m.id !== 'vpthrone'); return; } if (has) return;
      HB.marks.push({ id: 'vpthrone', x: D.STAND[0], y: D.STAND[1], label: '王座上的德古拉', kind: 'talk', main: false, run: () => { G.CAMLOOK = Object.assign({}, D.LOOK); G.DLG.start([...G.LN('vpthrone.1'), { choice: [{ label: '挑戰德古拉', then: [act(() => { HB.marks = HB.marks.filter(m => m.id !== 'vpthrone'); D.fight(() => { F().vp_refight = (F().vp_refight || 0) + 1; G.SAVE.markDirty(); }); })] }, { label: '離開', then: [act(() => { G.CAMLOOK = null; })] }] }]); } }); } catch (x) {} }, 900);

  /* ============================ 吸血鬼獵人：同戰／餘孽戰線 ============================ */
  const FOES = { E03: ['vp_villager_m', 'vp_villager_f', 'vp_bats'], E04: ['vp_werewolf', 'vp_ghoul', 'vp_bats'], E05: ['vp_knight', 'vp_gargoyle', 'vp_bats'] }, ELITE = { E03: 'vp_bride', E04: 'vp_wolf_alpha', E05: 'vp_bride' };
  const BUB = { E03: [['對不起了……你們已經不是人了。', '墓園那邊又有動靜。'], ['願你們在光裡安息。', '亞瑟，井邊！']], E04: [['月亮太亮了，狼會變多。', '這隻的爪子比上次的長。'], ['霧裡看不清楚……跟緊我的光。', '小心後面的樹！']],
    E05: [['又爬出來了。地窖到底連到哪裡？', '這隻是新的。比昨天的硬。'], ['光之十字——退開！', '不要被包圍……慢慢來。']], story: [['左邊交給我！'], ['光之十字——退開！', '不要被包圍……慢慢來。']] };
  const HU = { on: false, map: null, L: [], mode: null, P: [], FX: [], roll: {}, spT: 0, greet: 0 };
  const foes = () => G.E.filter(e => e.st !== 'dead' && e.hp > 0 && !(e.delay > 0) && !e.bb && !e.ally && e.alpha !== 0);
  const storyOn = () => SC.id === 'E05' && Q.active('vp_m5');
  const lineOn = id => !!(F().vp_end && !away() && FOES[id] && HU.roll[id] && !(G.VP && G.VP.qBusyMap(id)) && !(G.BOSS && G.BOSS.enc) && !Q.L.some(q => { const s = Q.cur(q.id); return s && s.map === id && (s.t === 'kill' || s.t === 'hold' || s.t === 'fn'); }));
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en0(id); HU.roll[id] = id === 'E05' ? true : (id === 'E03' || id === 'E04') ? Math.random() < 0.5 : false; huOff(); };
  const mk = (key, nm, dx) => { const p = SC.snap(H.x + dx, H.y + 8, 'walk', 220) || [H.x + dx, H.y]; A.load(key); return { key, nm, x: p[0], y: p[1], face: dx < 0 ? 1 : -1, an: 'idle', a0: G.t, cd: S(rnd(0.5, 1.5)), sk: S(rnd(4, 7)), hitN: 0, down: 0, bub: S(rnd(3, 6)), r: 1, un: { refH: 130 }, rg: key.endsWith('_f') }; };
  function huOn(mode) { HU.on = true; HU.map = SC.id; HU.mode = mode; HU.L = [mk('n_ep_hunter_m', '亞瑟', -HH() * 1.8), mk('n_ep_hunter_f', '塞拉', HH() * 1.8)].filter(h => !(mode === 'line' && G.SZFOL && G.SZFOL.on && G.SZFOL.on(h.rg ? 'vs' : 'vm')));   /* 正在同行的那位不再多站一個 */ HU.P = []; HU.FX = []; HU.spT = S(2); HU.greet = 0; }
  function huOff() { HU.on = false; HU.L = []; HU.P = []; HU.FX = []; }
  const playH = (h, an) => { h.an = an; h.a0 = G.t; };
  const dmg = (h, e, m) => { if (e && e.st !== 'dead' && e.hp > 0) G.damageOni(e, m, false, false, { party: h, atk: G.RPG.S.atk * 0.55, crit: 5, critD: 150 }); };
  const fxAdd = (h, n, x, y, face, k) => HU.FX.push({ key: h.key, n, x, y, face: face || 1, t: 0, k: k || 1 });
  function huAttack(h, tg) { const u = A.get(h.key); h.face = tg.x < h.x ? -1 : 1; let an;
    if (h.sk <= 0) { an = 'skill'; h.sk = S(rnd(6, 9)); } else if (!h.rg && Math.random() < 0.2 && u.act.throw_water) an = 'throw_water'; else an = Math.random() < 0.5 ? 'attack' : 'attack2';
    playH(h, an); h.busy = 1; h.tg = tg; const c = u.act[an], hs = (c.hit || [Math.floor(c.f.length / 2)]); h.hits = hs.map(i => { let s = 0; for (let k = 0; k < i; k++) s += c.f[k][6]; return Math.max(1, Math.round(s / TK)); }); h.cd = S(rnd(0.5, 0.9)); }
  function huHit(h) { const tg = h.tg, k = HH() * SC.depth(h.y), an = h.an;
    if (!h.rg) { if (an === 'skill') { for (const e of foes()) if (Math.hypot(e.x - h.x, (e.y - h.y) * 1.6) < k * 1.9) dmg(h, e, 0.9); fxAdd(h, 'fx_whip_spark', h.x + h.face * k * 0.8, h.y - k * 0.5, h.face, 1.2); }
      else if (an === 'throw_water') { if (tg) HU.P.push({ h, k: 'water', x: h.x + h.face * k * 0.4, y: h.y, z: k * 0.9, tg, tx: tg.x, ty: tg.y, t: 0, n: 30 }); }
      else if (tg && Math.hypot(tg.x - h.x, (tg.y - h.y) * 1.6) < k * 2.0) { dmg(h, tg, 0.75); fxAdd(h, 'fx_whip_spark', tg.x, tg.y - k * 0.5, h.face); } }
    else { if (an === 'skill') { if (tg) { fxAdd(h, 'fx_holy_cross', tg.x, tg.y, 1, 1); for (const e of foes()) if (Math.hypot(e.x - tg.x, (e.y - tg.y) * 1.6) < k * 1.6) dmg(h, e, 1.0); } }
      else if (tg) HU.P.push({ h, k: an === 'attack2' ? 'bolt' : 'needle', x: h.x + h.face * k * 0.4, y: h.y, z: k * 0.75, tg, t: 0 }); } }
  function huStep() { if (G.mode !== 'play' || (G.DLG && G.DLG.active())) return;
    const want = storyOn() ? 'story' : lineOn(SC.id) ? 'line' : null; if (!want) { if (HU.on) huOff(); return; } if (!HU.on || HU.map !== SC.id) huOn(want); HU.mode = want;
    const k = HH() * SC.depth(H.y), L = foes();
    for (const h of HU.L) { const u = A.get(h.key); if (!u) continue; const c = u.act[h.an] || u.act.idle, t = G.t - h.a0, D = A.dur(c) / TK; if (h.sk > 0) h.sk--; if (h.cd > 0) h.cd--;
      if (--h.bub <= 0) { h.bub = S(rnd(9, 15)); if (L.length && G.AMB) { const B0 = BUB[HU.mode === 'story' ? 'story' : SC.id] || BUB.story; G.AMB.bubble(h, pick(B0[h.rg ? 1 : 0]), 150); } }
      if (h.down > 0) { h.down--; if (h.down === S(0.9)) playH(h, 'rise'); if (h.down === 0) playH(h, 'idle'); continue; }
      if (h.busy) { if (h.hits && h.hits.includes(t)) huHit(h); if (t >= D) { h.busy = 0; playH(h, 'idle'); } continue; }
      if (h.an === 'hurt' && t < D) continue;
      /* 被圍：附近有怪就有機率吃一下；累積 6 下倒地 5 秒 */
      if (G.t % 60 === (h.rg ? 30 : 0) && L.some(e => Math.hypot(e.x - h.x, (e.y - h.y) * 1.6) < k * 0.9) && Math.random() < 0.3) { h.hitN++; if (h.hitN >= 6) { h.hitN = 0; h.down = S(5); playH(h, 'down'); continue; } playH(h, 'hurt'); continue; }
      let tg = null, bd = 1e9; for (const e of L) { const d = Math.hypot(e.x - h.x, (e.y - h.y) * 1.5); if (d < bd) { bd = d; tg = e; } }
      const reach = h.rg ? k * 4.2 : k * 1.5;
      if (tg && bd < k * 12) { if (bd > reach) { const dx = tg.x - h.x, dy = tg.y - h.y, d = Math.hypot(dx, dy) || 1, sp = 2.5 * SC.depth(h.y), nx = h.x + dx / d * sp, ny = h.y + dy / d * sp * 0.7; if (SC.walkable(nx, ny)) { h.x = nx; h.y = ny; } else if (SC.walkable(nx, h.y)) h.x = nx; h.face = dx < 0 ? -1 : 1; if (h.an !== 'run') playH(h, 'run'); }
        else if (h.cd <= 0) huAttack(h, tg); else if (h.an !== 'idle') playH(h, 'idle'); continue; }
      /* 沒有怪：跟在主角附近 */
      const hx = H.x + (h.rg ? 1 : -1) * k * 1.6, dd = Math.hypot(hx - h.x, H.y - h.y); if (dd > k * 2.2) { const dx = hx - h.x, dy = H.y - h.y, sp = 2.2 * SC.depth(h.y), nx = h.x + dx / dd * sp, ny = h.y + dy / dd * sp * 0.7; if (SC.walkable(nx, ny)) { h.x = nx; h.y = ny; } h.face = dx < 0 ? -1 : 1; if (h.an !== 'walk') playH(h, 'walk'); } else if (h.an !== 'idle') playH(h, 'idle'); }
    /* 投射物：塞拉的光針／聖光彈、亞瑟的聖水 */
    for (const p of HU.P) { p.t++; if (p.k === 'water') { if (p.t >= p.n) { p.dead = 1; fxAdd(p.h, 'fx_holy_water_burn', p.tx, p.ty, 1); for (const e of foes()) if (Math.hypot(e.x - p.tx, (e.y - p.ty) * 1.6) < k * 1.3) dmg(p.h, e, 0.8); } continue; }
      const e = p.tg; if (!e || e.st === 'dead' || !(e.hp > 0) || p.t > 80) { p.dead = 1; continue; } const tz = HH() * SC.depth(e.y) * 0.55, dx = e.x - p.x, dy = e.y - p.y, dz = tz - p.z, d = Math.hypot(dx, dy, dz), sp = 11;
      if (d < sp) { p.dead = 1; dmg(p.h, e, p.k === 'bolt' ? 0.9 : 0.6); fxAdd(p.h, 'fx_holy_hit', e.x, e.y - tz, 1); continue; } p.x += dx / d * sp; p.y += dy / d * sp; p.z += dz / d * sp; p.face = dx < 0 ? -1 : 1; }
    HU.P = HU.P.filter(p => !p.dead); for (const f of HU.FX) f.t++; HU.FX = HU.FX.filter(f => { const u = A.get(f.key), c = u && u.fx && u.fx[f.n]; return c && f.t * TK < A.dur(c); });
    /* 主角到場：打招呼一次 */
    if (HU.mode === 'line' && !HU.greet && HU.L.length && Math.hypot(HU.L[0].x - H.x, HU.L[0].y - H.y) < k * 4 && G.AMB) { HU.greet = 1; G.AMB.bubble(HU.L[0], '來得正好！', 120); setTimeout(() => HU.L[1] && G.AMB.bubble(HU.L[1], '東方的劍士！幫大忙了！', 140), 1800); }
    /* 戰線：每 15～25 秒湧出 2～4 隻，上限 8 */
    if (HU.mode === 'line' && --HU.spT <= 0) { HU.spT = S(rnd(15, 25)); const T = FOES[SC.id]; if (T && L.length < 8) { G.ASSET.enemies(T.concat([ELITE[SC.id]])); const n = Math.min(8 - L.length, 2 + Math.floor(Math.random() * 3)), lv = SC.def.lv || 106, c = HU.L[0] || H;
        for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, p = SC.snap(c.x + Math.cos(a) * k * 5, c.y + Math.sin(a) * k * 2, 'walk', 240); if (!p) continue; const el = i === 0 && Math.random() < 0.12 && G.enemyUnit(ELITE[SC.id]);
          const e = G.spawnOni(p[0], p[1], 20 + i * 14, lv, el ? ELITE[SC.id] : pick(T)); if (e && el) { e.hp = e.hpMax = e.hpMax * 3; e.elite = ELITE[SC.id] === 'vp_bride' ? '吸血鬼新娘' : '狼人首領'; } } } } }
  (function hkH() { if (!G.heroStep) return G.WAIT(hkH, 60); const hs0 = G.heroStep; G.heroStep = function () { try { huStep(); } catch (x) { console.warn('vp hunter', x); huOff(); } return hs0.apply(this, arguments); }; })();
  /* 畫：獵人（依地面 y 排序；亞瑟的鞭子圖層依 front 決定在身體前或後） */
  function huDraw(h) { const u = A.get(h.key); if (!u) return; const c = u.act[h.an] || u.act.idle, ms = (G.t - h.a0) * TK, n = c.f.length, tot = A.dur(c); let t = c.loop || h.an === 'idle' || h.an === 'run' || h.an === 'walk' ? ms % tot : Math.min(ms, tot - 1), i = 0;
    for (; i < n; i++) { t -= c.f[i][6]; if (t < 0) break; } i = Math.min(i, n - 1); const s = HH() * SC.depth(h.y) / (u.refH || 130), fl = h.face < 0, W = u.act['whip_' + h.an], wf = W && W.f[i];
    if (G.shE) G.shE(ctx, h.x, h.y, HH() * 0.22 * SC.depth(h.y), HH() * 0.07 * SC.depth(h.y), null, .22);
    if (wf && !W.front[i]) A.draw(u, wf, h.x, h.y, s, fl, 1); A.draw(u, c.f[i], h.x, h.y, s, fl, 1); if (wf && W.front[i]) A.draw(u, wf, h.x, h.y, s, fl, 1); }
  (function hkO() { const O = G.OCC; if (!O || !O.add) return G.WAIT(hkO, 80); const oa = O.add.bind(O); O.add = function (Ls) { oa(Ls); if (HU.on && HU.map === SC.id) for (const h of HU.L) Ls.push({ y: h.y, oc: { fn: () => huDraw(h) } }); }; })();
  (function hkD() { if (!G.drawFx) return G.WAIT(hkD, 60); const df0 = G.drawFx; G.drawFx = function () { const r = df0.apply(this, arguments); if (!HU.on) return r;
      for (const p of HU.P) { const u = A.get(p.h.key); if (!u || !u.fx) continue; const n = p.k === 'water' ? null : p.k === 'bolt' ? 'fx_holy_bolt' : 'fx_light_needle', s = HH() * SC.depth(p.y) / 130;
        if (p.k === 'water') { const q = p.t / p.n, x = p.x + (p.tx - p.x) * q, y = p.y + (p.ty - p.y) * q, z = p.z * (1 - q) + HH() * 1.6 * q * (1 - q) * 4, v = u.act.vial; if (v) { ctx.save(); ctx.translate(x, y - z); ctx.rotate(p.t * 0.4); A.draw(u, v.f[0], 0, 0, s, false, 1); ctx.restore(); } continue; }
        const c = u.fx[n]; if (c) A.draw(u, A.frameAt(c, p.t * TK), p.x, p.y - p.z, s, p.face < 0, 1); }
      for (const f of HU.FX) { const u = A.get(f.key), c = u && u.fx && u.fx[f.n]; if (c) A.draw(u, A.frameAt(c, f.t * TK), f.x, f.y, HH() * SC.depth(f.y) / 130 * f.k, f.face < 0, 1); }
      return r; }; })();
  G.VPH = { HU, line: lineOn, on: () => HU.on };
}));

/* ■ 248_vp_mobs
 * 說明    : 一、現身：vp_* 出現先播 spawn（不動也不出手）；精英接著播 roar。
 *           二、招式（走 139_foeai 出招流程；招式動作用素材的 skill／skill2，事件格＝判定時間，預警依事件格長度）：
 *              村民・男　騰身咬住：撲向主角，咬中後再流血 2 次。　　村民・女　尖嘯：身邊一圈，打中＝移動變慢 3 秒。
 *              血蝙蝠群　散開包圍：飛到主角腳下，落點判定。　　　　　食屍鬼　爬行飛撲：直線撲咬。
 *              狂暴狼人　恐懼嚎叫：大範圍，打中＝移動變慢 2 秒（恐懼）。吸血鬼騎士　血刃橫掃：前方直線。
 *              石像鬼　石化俯衝：蓄力時化石（受到的傷害 −70%），跳到主角位置落地重擊、擊退。
 *              吸血鬼新娘（精英）　血花瓣：遠距三枚扇形；魅惑之吻：主角被拉向新娘 1.5 秒；血霧雙分身：左右各出一個分身（10 秒後消散）。
 *              狼人首領（精英）　鎖鏈爪：普攻加特效；呼喚：叫出兩隻狂暴狼人（場上狼人最多 4 隻）；月下狂暴：8 秒內出招間隔減半、攻擊 +30%。
 * 依賴    : 139_foeai（G.FOEAI.U／MV）、205_yskill（G.YSK.tryS 入口）、03_actors（mv.an 播動作、_an 播現身）、16_growth（spdBonus）
 */
G.MOD(2300, '248_vp_mobs', (function () {
  'use strict';
  const SC = G.SC, A = G.ANIM, TK = 1000 / 60, HH = G.FN.hh, S = G.FN.depth, ctx = G.ctx, rnd = G.FN.rnd;
  const IS = t => /^vp_/.test(t || '') && t !== 'vp_dracula', U = () => G.FOEAI && G.FOEAI.U, unit = e => G.enemyUnit && G.enemyUnit(e.type);
  const CK = () => (G.CURFOE && G.FOERK ? G.FOERK(G.CURFOE) : 1);   /* r3.600.0：判定、預警、出招距離跟特效一起依體型放大（目前在跑的那隻） */
  const kOf = y => HH() * S(y) * CK(), scOf = (u, y) => HH() * S(y) / (u.vm || 196);
  const FXL = [], PRJ = []; const ST = { slowT: 0, slow: 0, pullT: 0, pullE: null };
  function fx(u, name, x, y, o) { const r = u && u.fx && u.fx[name]; if (!r) return null; o = o || {}; { const ce = G.CURFOE, rk = ce && G.FOERK ? G.FOERK(ce) : 1; if (rk > 1 && !o._rk) o = Object.assign({}, o, { k: (o.k || 1) * rk, sc: rk, _rk: 1 }); }   /* r3.599.0：特效依體型放大 */ { const EL = G.YSK && G.YSK.ELFX; if (EL && EL.ext && EL.ext(name, x, y, o)) return null; }   /* r3.573.0：先用 Gemini 特效（205 ELFX.ext），沒接到才播舊圖 */ const it = { u, r, x, y, t: 0, life: o.life || Math.ceil(A.dur(r) / TK), loop: o.loop, flip: !!o.flip, k: o.k || 1, a: o.a || 1, follow: o.follow || null, rot: o.rot || 0 }; FXL.push(it); return it; }
  const msTo = (c, i) => { let s = 0; for (let k = 0; k < i && k < c.f.length; k++) s += c.f[k][6]; return s; };
  const evMs = (u, an, j) => { const c = u && u.act[an]; if (!c) return 500; const h = c.hit || [Math.floor(c.f.length / 2)]; return msTo(c, h[Math.min(j || 0, h.length - 1)]); };
  const durMs = (u, an) => { const c = u && u.act[an]; return c ? A.dur(c) : 1000; };
  const setMs = (m, ms) => { m.ak = 1; m.ta = m.t - ms / TK; };
  /* 動作時間：事件前拉長到預警格數 W，事件後照原速播完 */
  const play = (m, u) => { const E = m.E, D = m.D; if (m.t <= m.W) setMs(m, E * m.t / m.W); else setMs(m, Math.min(D, E + (m.t - m.W) * TK)); return m.t >= m.W + (D - E) / TK; };
  const busy = o => o.mv || o.st !== 'walk' || o.delay > 0 || o.stun > 0 || o.hp <= 0 || (o._an && o._an.u > G.t);
  const slow = (v, t) => { ST.slow = Math.max(ST.slow, v); ST.slowT = Math.max(ST.slowT, t); };

  /* ============ 招式（每招：E＝事件毫秒、D＝動作長度、W＝預警格數） ============ */
  const MV = {
    /* 撲擊／飛撲：事件前沿直線滑過去，事件格判定 */
    vp_lunge: { step(e, m) { const F = U(), k = kOf(e.y); if (m.t > m.W * 0.45 && m.t <= m.W) { const q = (m.t - m.W * 0.45) / (m.W * 0.55); F.glide(e, m, m.sx + (m.x1 - m.sx) * q, m.sy + (m.y1 - m.sy) * q, m.L, Math.round(m.W * 0.55)); }
        if (m.t === m.W && !m.hit && F.inCirc(e.x + e.face * k * 0.3, e.y, k * m.r)) { m.hit = 1; F.hurt(e, m.mul, m.kb || 0.3); if (m.bite) { m.bite = 2; } }
        if (m.bite && m.hit && (m.t === m.W + 30 || m.t === m.W + 60)) { const H = G.H; if (H.hp > 0 && Math.hypot(H.x - e.x, H.y - e.y) < k * 1.2) { G.hurtHero(e.atk * 0.25, e.x); } }
        return play(m) && (!m.bite || m.t > m.W + 62); } },
    /* 原地範圍：尖嘯、嚎叫 */
    vp_ring: { step(e, m) { const F = U(), u = unit(e); if (m.t === m.W) { if (m.fx) fx(u, m.fx, e.x, e.y - (m.fz || 0) * kOf(e.y), { k: m.fk || 1, flip: e.face < 0 }); if (F.inCirc(e.x, e.y, m.r)) { F.hurt(e, m.mul, 0.2); if (m.slow) slow(m.slow, m.st); } } return play(m); } },
    /* 前方直線：血刃橫掃 */
    vp_arc: { step(e, m) { const F = U(), u = unit(e), k = kOf(e.y); if (m.t === m.W) { fx(u, 'fx_blood_arc', e.x + e.face * k * 0.9, e.y - k * 0.5, { k: 1.2, flip: e.face < 0 }); if (F.inLane(e.x, e.y, m.x1, m.y1, k * 0.9)) F.hurt(e, 1.2, 0.5); } return play(m); } },
    /* 蝙蝠群：飛到主角腳下 */
    vp_swarm: { step(e, m) { const F = U(), k = kOf(e.y); if (m.t <= m.W) { const q = m.t / m.W; F.glide(e, m, m.sx + (m.tx - m.sx) * q, m.sy + (m.ty - m.sy) * q, m.L, m.W); }
        if (m.t === m.W && F.inCirc(m.tx, m.ty, k * 0.8)) F.hurt(e, 0.8, 0.2); return play(m); } },
    /* 石像鬼：化石蓄力（減傷）→ 跳到落點 → 重擊 */
    vp_dive: { step(e, m) { const F = U(), u = unit(e), k = kOf(e.y); e._stone = m.t < m.W * 0.5;
        if (m.t > m.W * 0.5 && m.t <= m.W) { const q = (m.t - m.W * 0.5) / (m.W * 0.5); e.x = m.sx + (m.tx - m.sx) * q; e.y = m.sy + (m.ty - m.sy) * q; }
        if (m.t === m.W) { fx(u, 'fx_stone_slam', m.tx, m.ty, { k: 1.3 }); SC.shake = Math.max(SC.shake || 0, 6); if (F.inCirc(m.tx, m.ty, k * 1.1)) F.hurt(e, 1.4, 0.9, m.tx, m.ty); }
        const r = play(m); if (r) e._stone = 0; return r; } },
    /* 新娘・血花瓣（普攻動作，三枚扇形） */
    vp_petal: { step(e, m) { const u = unit(e), k = kOf(e.y); if (m.t === m.W) for (const d of [-12, 0, 12]) { const a = m.a + d * Math.PI / 180; PRJ.push({ e, u, k: 'petal', x: e.x + e.face * k * 0.4, y: e.y, z: k * 0.75, vx: Math.cos(a) * 5.5, vy: Math.sin(a) * 5.5 * 0.6, t: 0, life: 70 }); } return play(m); } },
    /* 新娘・魅惑之吻：主角腳下霧，打中＝被拉向新娘 */
    vp_charm: { step(e, m) { const F = U(), u = unit(e), k = kOf(e.y); if (m.t === m.W) { fx(u, 'fx_charm_mist', m.tx, m.ty - k * 0.5, { k: 1.2 }); if (F.inCirc(m.tx, m.ty, k * 0.9)) { F.hurt(e, 0.6, 0); ST.pullT = 90; ST.pullE = e; G.HDEB && G.HDEB.set('charm', 90); G.UI.toast('被魅惑了——身體不由自主地走過去'); } } return play(m); } },
    /* 新娘・血霧雙分身 */
    vp_clone: { step(e, m) { const u = unit(e), k = kOf(e.y); if (m.t === m.W) for (const sd of [-1, 1]) { const p = SC.snap(e.x + sd * k * 1.4, e.y, 'walk', 160); if (!p) continue; fx(u, 'fx_mist_clone', p[0], p[1], { k: 1 });
          const c = G.spawnOni(p[0], p[1], 10, e.lv, e.type); if (c) { c.vpClone = G.t + 600; c.hp = c.hpMax = Math.round(e.hpMax * 0.12); c.alpha = 0.7; c._vpI = 1; c._vpR = 1; c._tsCd = G.t + 9999; } } return play(m); } },
    /* 狼人首領・呼喚 */
    vp_call: { step(e, m) { const k = kOf(e.y); if (m.t === m.W) { const n = G.E.filter(o => o.type === 'vp_werewolf' && o.st !== 'dead' && o.hp > 0).length; for (const sd of [-1, 1]) { if (n >= 4) break; const p = SC.snap(e.x + sd * k * 2.6, e.y + rnd(-10, 10), 'walk', 160); if (p) G.spawnOni(p[0], p[1], 20, e.lv, 'vp_werewolf'); } } return play(m); } },
    /* 狼人首領・月下狂暴 */
    vp_frenzy: { step(e, m) { if (m.t === m.W) { e._fz = G.t + 480; if (!e._atk0) e._atk0 = e.atk; e.atk = Math.round(e._atk0 * 1.3); fx(unit(e), 'fx_moon_frenzy', e.x, e.y, { loop: 1, life: 480, follow: e }); G.UI.toast('狼人首領進入月下狂暴'); } return play(m); } } };
  (function hkMV() { const FA = G.FOEAI; if (!FA || !FA.MV) return G.WAIT(hkMV, 60); Object.assign(FA.MV, MV); })();

  function begin(e, k, an, o) { const F = U(), u = unit(e), E = evMs(u, an), D = durMs(u, an), Wf = F.wk(e, Math.max(18, Math.round(E / TK * 1.25))); F.begin(e, k, Wf, Object.assign({ E, D }, o || {})); e.mv.an = an; e.mv.ak = 1; e.mv.ta = 0; return Wf; }
  const cdK = e => e._fz > G.t ? 0.5 : 1;
  /* 出招判斷：d＝與主角距離（身高倍數） */
  function tryVp(e, d) { if (busy(e) || G.H.hp <= 0 || e.vpClone) return false; const F = U(); if (!F || G.t < (e._tsCd || 0)) return false; const T = F.tgt(), k = kOf(e.y), t = e.type, u = unit(e); if (!u || !u.act.skill) return false;
    const cd = f => { e._tsCd = G.t + Math.round(f * cdK(e) * (e.elite ? 0.7 : 1)); };
    const lunge = (L0, r, mul, o) => { const a = Math.atan2(T.y - e.y, T.x - e.x), L = Math.min(k * L0, Math.hypot(T.x - e.x, T.y - e.y)), x1 = e.x + Math.cos(a) * L, y1 = e.y + Math.sin(a) * L * 0.6;
      const W = begin(e, 'vp_lunge', 'skill', Object.assign({ sx: e.x, sy: e.y, x1, y1, L, r, mul }, o || {})); F.lane(e, e.x, e.y, x1, y1, k * 0.6, W); };
    if (t === 'vp_villager_m') { if (d < 1 || d > 3.2) return false; lunge(2.8, 0.55, 0.9, { bite: 1 }); cd(420); return true; }
    if (t === 'vp_ghoul') { if (d < 1.2 || d > 4) return false; lunge(3.4, 0.55, 1.1); cd(380); return true; }
    if (t === 'vp_villager_f') { if (d > 1.8) return false; const W = begin(e, 'vp_ring', 'skill', { r: k * 1.6, mul: 0.5, fx: 'fx_shriek', fz: 0.8, fk: 1.4, slow: 35, st: 180 }); F.circ(e, e.x, e.y, k * 1.6, W); cd(540); return true; }
    if (t === 'vp_werewolf') { if (d > 2.4) return false; const W = begin(e, 'vp_ring', 'skill', { r: k * 2.2, mul: 0.45, fx: 'fx_howl_ring', fk: 1.6, slow: 40, st: 120 }); F.circ(e, e.x, e.y, k * 2.2, W); cd(600); return true; }
    if (t === 'vp_bats') { if (d < 1.2 || d > 5) return false; const p = SC.snap(T.x, T.y, 'walk', 60) || [T.x, T.y], W = begin(e, 'vp_swarm', 'skill', { sx: e.x, sy: e.y, tx: p[0], ty: p[1], L: Math.hypot(p[0] - e.x, p[1] - e.y) }); F.circ(e, p[0], p[1], k * 0.8, W); cd(360); return true; }
    if (t === 'vp_knight') { if (d > 2.6) return false; if (Math.abs(T.x - e.x) > 4) e.face = Math.sign(T.x - e.x); const x1 = e.x + e.face * k * 2.4, W = begin(e, 'vp_arc', 'skill', { x1, y1: e.y }); F.lane(e, e.x, e.y, x1, e.y, k * 0.9, W); cd(420); return true; }
    if (t === 'vp_gargoyle') { if (d < 1.5 || d > 6) return false; const p = SC.snap(T.x, T.y, 'walk', 60) || [T.x, T.y], W = begin(e, 'vp_dive', 'skill', { sx: e.x, sy: e.y, tx: p[0], ty: p[1] }); F.circ(e, p[0], p[1], k * 1.1, W); cd(560); return true; }
    if (t === 'vp_bride') { const r = Math.random();
      if (!e._cl && e.hp < e.hpMax * 0.7 && u.act.skill2) { e._cl = 1; begin(e, 'vp_clone', 'skill2'); cd(300); return true; }
      if (d < 3.2 && r < 0.45) { const p = SC.snap(T.x, T.y, 'walk', 60) || [T.x, T.y], W = begin(e, 'vp_charm', 'skill', { tx: p[0], ty: p[1] }); F.circ(e, p[0], p[1], k * 0.9, W); cd(480); return true; }
      if (d > 1.6 && d < 7) { const a = Math.atan2((T.y - e.y) / 0.6, T.x - e.x), W = begin(e, 'vp_petal', 'attack', { a }); for (const dd of [-12, 0, 12]) { const b = a + dd * Math.PI / 180; F.lane(e, e.x, e.y, e.x + Math.cos(b) * k * 6, e.y + Math.sin(b) * k * 6 * 0.6, k * 0.35, W); } cd(260); return true; }
      return false; }
    if (t === 'vp_wolf_alpha') { if (!(e._fz > G.t) && e.hp < e.hpMax * 0.6 && u.act.skill2 && !(e._fzCd > G.t)) { e._fzCd = G.t + 1200; begin(e, 'vp_frenzy', 'skill2'); cd(240); return true; }
      if (!(e._callCd > G.t)) { e._callCd = G.t + 900; begin(e, 'vp_call', 'skill'); cd(300); return true; } return false; }
    return false; }
  (function hkY() { const Y = G.YSK; if (!Y || !Y.tryS) return G.WAIT(hkY, 60); const t0 = Y.tryS.bind(Y);
    Y.tryS = function (e, d) { if (e && IS(e.type)) { if (!e._vpI) { e._vpI = 1; e._m2 = 1e12; e._m3 = 1e12; e._tsCd = G.t + 120 + Math.random() * 180; } return tryVp(e, d); } return t0(e, d); }; })();

  /* ============ 現身、精英咆哮、分身消散、狂暴結束 ============ */
  (function hkO() { if (!G.oniStep) return G.WAIT(hkO, 60); const os0 = G.oniStep;
    G.oniStep = function (e) { if (e && IS(e.type) && e.st !== 'dead' && !(e.delay > 0)) { const u = unit(e);
        if (!e._vpR) { e._vpR = 1; const r = u && u.act.rise; if (r) { const n = Math.ceil(A.dur(r) / TK); e._an = { n: 'rise', t0: G.t, u: G.t + n }; G.ANLOCK(e, n); if (e.elite && u.act.roar) e._vpRoar = G.t + n; } }
        if (e._vpRoar && G.t >= e._vpRoar) { e._vpRoar = 0; const r = u.act.roar, n = Math.ceil(A.dur(r) / TK); e._an = { n: 'roar', t0: G.t, u: G.t + n }; G.ANLOCK(e, n); SC.shake = Math.max(SC.shake || 0, 4); }
        if (e.vpClone && G.t > e.vpClone) { e.vpClone = 0; e.hp = 0; e.st = 'dead'; e.t = 0; e.noLoot = 1; }
        if (e._fz && G.t > e._fz) { e._fz = 0; if (e._atk0) e.atk = e._atk0; } }
      return os0.apply(this, arguments); }; })();
  /* 石化中減傷 70% */
  (function hkD() { if (!G.damageOni || !G.BOSS) return G.WAIT(hkD, 60); const d0 = G.damageOni; G.damageOni = function (e, mult) { if (e && e._stone && !e.bb) arguments[1] = mult * 0.3; return d0.apply(this, arguments); }; })();
  /* 主角：緩速（spdBonus 減）、被魅惑拉過去 */
  (function hkS() { const GR = G.GROW; if (!GR || !GR.spdBonus) return G.WAIT(hkS, 80); const s0 = GR.spdBonus; GR.spdBonus = function () { return s0.apply(this, arguments) - (ST.slowT > 0 ? ST.slow : 0); }; })();
  function step() { if (ST.slowT > 0 && --ST.slowT <= 0) ST.slow = 0;
    if (ST.pullT > 0) { ST.pullT--; const e = ST.pullE, H = G.H; if (!e || e.st === 'dead' || e.hp <= 0) ST.pullT = 0; else { const dx = e.x - H.x, dy = e.y - H.y, d = Math.hypot(dx, dy); if (d > kOf(H.y) * 0.8) { const nx = H.x + dx / d * 1.4, ny = H.y + dy / d * 0.9; if (SC.walkable(nx, ny)) { H.x = nx; H.y = ny; } } } }
    const c0 = G.CURFOE; for (let i = PRJ.length - 1; i >= 0; i--) { const p = PRJ[i]; G.CURFOE = p.e || null; p.t++; p.x += p.vx; p.y += p.vy; const H = G.H;
      if (H.hp > 0 && Math.hypot(H.x - p.x, (H.y - p.y) / 0.42) < kOf(p.y) * 0.4) { G.hurtHero(p.e.atk * 0.55, p.x); PRJ.splice(i, 1); continue; } if (p.t > p.life || !SC.walkable(p.x, p.y)) PRJ.splice(i, 1); }
    for (let i = FXL.length - 1; i >= 0; i--) { const f = FXL[i]; if (f.follow) { if (f.follow.st === 'dead' || !(f.follow._fz > G.t)) { FXL.splice(i, 1); continue; } f.x = f.follow.x; f.y = f.follow.y; } if (++f.t >= f.life) FXL.splice(i, 1); }  G.CURFOE = c0; }
  function draw() { for (const p of PRJ) { const r = p.u.fx && p.u.fx.fx_blood_petal; if (!r) continue; { const EL = G.YSK && G.YSK.ELFX; if (EL && EL.prjAt && EL.prjAt('fx_blood_petal', p, p.x, p.y - p.z, p.y, p.vx, p.vy, p.t, p.life || 60, p.e)) continue; }   /* r3.573.0 */ ctx.save(); ctx.translate(p.x, p.y - p.z); ctx.rotate(Math.atan2(p.vy, p.vx)); A.draw(p.u, A.frameAt({ f: r.f, loop: true }, p.t * TK), 0, 0, scOf(p.u, p.y) * 1.3, false, 1); ctx.restore(); }
    for (const it of FXL) { const fr = it.loop ? A.frameAt({ f: it.r.f, loop: true }, it.t * TK) : A.frameAt(it.r, it.t * TK); A.draw(it.u, fr, it.x, it.y, scOf(it.u, it.y) * it.k, it.flip, it.a * Math.min(1, (it.life - it.t) / 5)); } }
  (function hkH() { if (!G.heroStep) return G.WAIT(hkH, 60); const hs0 = G.heroStep; G.heroStep = function () { try { step(); } catch (x) { PRJ.length = 0; FXL.length = 0; } return hs0.apply(this, arguments); }; })();
  (function hkF() { if (!G.drawFx) return G.WAIT(hkF, 60); const df0 = G.drawFx; G.drawFx = function () { const r = df0.apply(this, arguments); if (PRJ.length || FXL.length) { try { draw(); } catch (x) {} } return r; }; })();
  (function hkE() { if (!G.STORY || !G.STORY.onEnter) return G.WAIT(hkE, 60); const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function () { PRJ.length = 0; FXL.length = 0; ST.slowT = 0; ST.pullT = 0; return en0.apply(this, arguments); }; })();
}));

/* ■ 290_vp_g06
 * 說明    : ・「故鄉的信」之後（vp_open）：伊莎貝拉、埃里克、馬可站在港口她的船邊（原本只在任務時出現，對話完沒跟去就消失，出海只能找日本船長）。
 *           ・伊莎貝拉＝出海（267 把「伊莎貝拉的船」收進她的對話，不再掛在日本船長身上）＋聊聊；兩位水手可以聊天（依進度換台詞）。
 *           ・任務步驟正用到這三人（G06 的任務 NPC／任務記號）時，常駐版先藏起來，不會兩個伊莎貝拉。
 * 依賴    : 247_vp_story（TRIP vptrip 記號、vp_open／vp_end）、267_gdnpc（MERGE：vpisa 主持 vptrip）、53_quest（cur／marks）、48_occlude（OCC.add）、52_hub（marks）
 */
G.MOD(2720, '290_vp_g06', (function () {
  'use strict';
  const SC = G.SC, A = G.ANIM, ctx = G.ctx, F = G.FN.flags, HH = G.FN.hh, TK = 1000 / 60;
  const P = G.DATA['290_vp_g06'].P;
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
  (function hk() { const O = G.OCC; if (!O || !O.add) return G.WAIT(hk, 80); const oa = O.add.bind(O);
    O.add = function (L) { oa(L); if (!on()) return; for (const p of P) if (!busy(p)) L.push({ y: pos(p)[1], oc: { fn: () => draw(p) } }); }; })();
  const ix = {}; const chat = p => () => { const L = F().vp_end ? p.post : p.pre; G.DLG.start([{ who: p.nm, text: L[(ix[p.id] = ((ix[p.id] || 0) + 1)) % L.length] }]); };
  setInterval(() => { try { const HB = G.HUB; if (!HB || !HB.marks || SC.trans) return; if (SC.id !== 'G06') { for (const p of P) p._p = null; return; }
      for (const p of P) { const has = HB.marks.find(m => m.id === p.id), ok = on() && !busy(p);
        if (!ok) { if (has) HB.marks = HB.marks.filter(m => m.id !== p.id); continue; }
        if (!has) { const q = pos(p); HB.marks.push({ id: p.id, x: q[0], y: q[1], label: p.nm, kind: 'talk', main: false, lh: 1.3, run: chat(p) }); } } } catch (x) {} }, 500);
  G.VPG06 = { P, on };
}));
