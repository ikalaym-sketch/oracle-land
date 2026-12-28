/* ============================================================
 * 檔名    : 185_evfix.js
 * Version : r3.860.0  (2026-12-29)　第 1 章新鏡頭（遠近自然縮放，走路、劇情、頭目戰同一套）；78 張地圖改好懂的名字，台詞、任務、天下爭霸據點一起改；章末由小雪帶你一起回神社、直接接後山封印檢查；披肩、古錢當場說
 * 舊版    : r3.828.0  (2026-12-22)　劇情模式水墨：頭目血條全部統一（本傳、外傳、終章、野外頭目、劍豪、龍篇），任務條、提示字、路人說話泡泡換新；修正外傳與終章頭目血條誤用多隻頭目的小字版；窄螢幕血條不再被小地圖蓋住
 * 舊版    : r3.564.0  (2026-12-09)　打怪節奏①：野外清空 6 秒再生、一波 ×1.35、剩 2 隻就補；野外 NPC 保護區
 * 舊版    : r3.435.0  (2026-12-05)　步驟標 spawnOk（打怪收集類）時不擋生怪
 * 舊版    : r3.374.0  (2026-12-01)　主線任務所在地圖：這一趟整趟不生怪（進行中的步驟或即將開始的主線第一步都算；進場前後各判一次），任務這一步做完也要換圖再進才生怪；進場 6 秒內判定到的已生小怪收掉；隨機事件、懸賞精英、妖怪委託精英同樣不生
 * 舊版    : r3.373.0  (2026-12-01)　第一次打頭目（章節頭目、副本小頭目）的那一趟，地圖不出小怪；打完後重新進圖才開始生怪
 * 內容    : ・先戰後查：地圖上有事件、任務波次、頭目戰、守點，或任何進行中的任務步驟落在這張圖時，不自動出怪；
 *             全部結束約 1 秒後恢復，3 秒後出第一批（跟世界事件同一套規則）。
 *           ・事件場次（B01）：世界事件開始／每格執行期間生出的人物記上場次；結束後（對話講完）淡出退場；
 *             載入較晚、場次已結束才登場的人直接退場；事件陣地物件（含大筒）一起淡出。
 *           ・分裂（B03）：分裂出來的子怪繼承事件歸屬（ev）與母體；救援類事件母體倒下後，子怪全倒才結算。
 *           ・守點（B04）：場上清空 1.5 秒就提早補一批（總時長不變，同屏最多 8 隻）；
 *             第 4 章鎮雷符（c4_m3）有耐久：妖怪優先攻擊符，主角靠近時轉向主角；耐久歸零＝重新貼符再守一次。
 * 依賴    : 02_scene（autoSpawn／respawnT）、22_event（EV.cur／WEV／wprops）、20_npc（AMB.add／remove）、53_quest（Q.L／hold／build）、
 *           61_qwave（QWAVE.on）、26_boss（BOSS.enc）、90_fix（SPAWNQ）、49_party（targetOf／hurt）、131_foes（分裂在 onKill 內生成）。
 * ============================================================ */
(function () {
  'use strict';
  const SC = G.SC, H = G.H, RT = 360;   /* 02_scene 的 RESPAWN_T（r3.564：1500 → 360） */
  /* ======================= 一、先戰後查 ======================= */
  function qBusy(id) { const Q = G.QST; if (!Q || !Q.L) return false; if (Q.hold && Q.hold.step && Q.hold.step.map === id) return true; const qs = G.SAVE.data.qs || {};
    return Q.L.some(q => { const s = qs[q.id]; if (!s || s.done) return false; const st = q.steps && q.steps[s.s]; return !!(st && st.map === id && st.t !== 'goto' && !st.spawnOk); }); }
  /* r3.373.0：第一次打頭目（章節頭目、副本小頭目）的那一趟，地圖不出小怪；打完後要重新進圖才開始生怪 */
  /* r3.374.0：主線任務在這張圖（進行中的這一步、或剛好要開始的主線第一步）→ 這一趟整趟不生怪（一經判定到離開地圖為止）；
   *  進場 6 秒內判定到的話，已經生出來的一般怪一起收掉。任務做完也要換圖再進來才生怪。 */
  let FIRST = null, NOQ = null, enT = 0;
  function mainPend(id) { const Q = G.QST; if (!Q || !Q.L) return false; const qs = G.SAVE.data.qs || {}, H = G.HUB;
    return Q.L.some(q => { if (!q.main) return false; const s = qs[q.id]; if (s && s.done) return false; let st = null;
      if (s) st = q.steps && q.steps[s.s];
      else { if (q.after && ![].concat(q.after).every(Q.isDone)) return false; let ok = !q.need; if (!ok) { try { ok = !!q.need(); } catch (x) {} } if (!ok && H && H.chOf && q.ch && H.chOf(id) === q.ch) ok = !q.postBoss; if (!ok) return false;
        st = (q.steps || []).find(x => !(x.skip && x.skip())); }
      return !!(st && st.map === id && st.t !== 'goto' && !st.spawnOk); }); }   /* r3.435.0：spawnOk＝這一步要靠打怪（收集神石），照常生怪 */
  G.SPAWNHOLD = id => !!id && (id === NOQ || id === FIRST);   /* 給懸賞／妖怪委託等進場生精英的模組查 */
  function sweep() { const n0 = G.E.length; G.E = G.E.filter(e => e.qid || e.bb || e.boss || e.ev || e.ally || e.train || e._osm || (e.st === 'dead')); if (G.E.length !== n0) G.SC.respawnT = 0; }
  (function hkF() { if (!G.STORY || !G.STORY.onEnter) return setTimeout(hkF, 60); const e0 = G.STORY.onEnter.bind(G.STORY);
    G.STORY.onEnter = function (id) { const d = G.D.scenes[id], fl = G.SAVE.data.flags || {}; FIRST = d && d.boss && !fl['boss_' + id] ? id : null; NOQ = mainPend(id) ? id : null; enT = G.t; const r = e0.apply(this, arguments); if (!NOQ && mainPend(id)) NOQ = id; return r; }; })();   /* 進場前後各判一次（章節旗標在進場時才設） */
  (function hkO() { if (!G.STORY || !G.STORY.autoSpawnOk) return setTimeout(hkO, 80); const a0 = G.STORY.autoSpawnOk; G.STORY.autoSpawnOk = function (id) { if (id && (id === NOQ || id === FIRST)) return false; return a0.apply(this, arguments); }; })();   /* 隨機事件、陣地、進場生怪都看這個 */
  function busy(id) { if (FIRST && FIRST === id) return 'first'; if (NOQ && NOQ === id) return 'main';
    if (id && !SC.trans && G.t % 15 === 0 && mainPend(id)) { NOQ = id; if (G.t - enT < 360) sweep(); return 'main'; }   /* 每 15 格查一次 */
    const c = G.EV && G.EV.cur; if (c && !c.done && !c.keepSpawn && !c.quiet) return 'ev';
    if (G.QWAVE && G.QWAVE.on) return 'qw'; const B = G.BOSS; if (B && B.enc && !B.enc.done) return 'boss'; return qBusy(id) ? 'q' : ''; }
  let HELD = null, relT = 0;
  (function hkA(n) { n = n || 0; if (!SC.autoSpawn || !G.EV || !G.QST || !G.NPCLIFE) { if (n < 400) setTimeout(() => hkA(n + 1), 50); return; }
    const as0 = SC.autoSpawn; SC.autoSpawn = function () { if (busy(SC.id)) { this.auto = false; HELD = SC.id; relT = 0; if (G.SPAWNQ) G.SPAWNQ.on = false; return; } return as0.apply(this, arguments); }; })();
  function gate() { const id = SC.id; if (!id || SC.trans) return;
    if (G.SPAWNQ && G.SPAWNQ.on && G.SPAWNQ.sid === id && busy(id)) { G.SPAWNQ.on = false; HELD = id; relT = 0; }   /* 90_fix 的進場延後出怪 */
    if (HELD && HELD !== id) { HELD = null; relT = 0; }
    if (!HELD) { if (SC.auto && busy(id)) { SC.auto = false; HELD = id; relT = 0; } return; }   /* 走到一半任務才開始 */
    if (busy(id) || G.DLG.active()) { relT = 0; return; }
    if (++relT < 60) return; HELD = null; relT = 0; const d = SC.def;
    if (d && !d.safe && d.spawn && G.STORY.autoSpawnOk(id)) { SC.auto = true; SC.respawnT = Math.max(SC.respawnT | 0, RT - 180); } }
  /* ======================= 二、事件場次（人物與陣地回收） ======================= */
  let CTX = null, SID = 0, LAST = null;
  const FO = 30, fading = [];
  function retire(n) { if (!n || n._fo) return; n._fo = FO; n.hold = true; fading.push(n); }
  (function hkAdd(n) { n = n || 0; const AM = G.AMB; if (!AM || !AM.add || !G.EV || !G.EV.WEV) { if (n < 400) setTimeout(() => hkAdd(n + 1), 50); return; }
    const add0 = AM.add; AM.add = function () { const c = CTX, p = add0.apply(this, arguments); if (!c || !p || !p.then) return p;
      return p.then(o => { if (o) { o._evc = c; if (c.done || G.EV.cur !== c) retire(o); } return o; }); };
    for (const k in G.EV.WEV) { const def = G.EV.WEV[k]; if (!def || !def.start || def.start._ev) continue; const s0 = def.start;
      def.start = function (c) { const pc = CTX; CTX = c; c._sid = ++SID; try { return s0.apply(this, arguments); } finally { CTX = pc; } }; def.start._ev = 1; } })();
  const deadE = e => !e || e.st === 'dead' || !(e.hp > 0);
  const kids = r => G.E.some(o => o._root === r && !deadE(o));
  function wrapStep(c) { const s0 = c.step; if (!s0 || s0._ev) return;
    const f = function () { if (c.e && deadE(c.e) && kids(c.e)) return;   /* B03：母體倒了、子怪還在 → 先不結算 */
      const pc = CTX; CTX = c; try { return s0.apply(this, arguments); } finally { CTX = pc; } }; f._ev = 1; c.step = f; }
  function evTick() { const EV = G.EV, c = EV && EV.cur;
    if (c && !c.done) { if (c.world) wrapStep(c); for (const n of EV.wprops || []) if (!n._evc) n._evc = c; }
    const out = L => { L._ret = 1; for (const n of (G.AMB && G.AMB.list || []).slice()) if (n._evc === L) retire(n);
      for (const n of G.NPC) if (n.wp && !n.ft && n._evc === L) { n.cannon = 0; retire(n); } };
    if (c && !c.done && c !== LAST) { if (LAST && !LAST._ret) out(LAST); LAST = c; }   /* 下一場已開始：上一場立刻收 */
    const L = LAST; if (L && !L._ret && (L.done || EV.cur !== L)) { if (G.DLG.active()) L._w = 0; else if ((L._w = (L._w || 0) + 1) >= 45) out(L); }   /* 結算對話講完再退場 */
    for (let i = fading.length - 1; i >= 0; i--) { const n = fading[i]; if (--n._fo > 0) continue; fading.splice(i, 1);
      if (G.AMB && G.AMB.list && G.AMB.list.includes(n)) { try { G.AMB.remove(n); } catch (x) {} }
      G.NPC = G.NPC.filter(o => o !== n); if (EV.wprops) EV.wprops = EV.wprops.filter(o => o !== n); } }
  (function hkDraw() { if (!G.drawNpc) return setTimeout(hkDraw, 60); const dn0 = G.drawNpc; G.drawNpc = function (n) { if (!n || !n._fo) return dn0.apply(this, arguments);
      const c = G.ctx; c.save(); c.globalAlpha *= Math.max(0, n._fo / FO); try { return dn0.apply(this, arguments); } finally { c.restore(); } }; })();
  /* 分裂子怪：繼承事件歸屬與母體（131_foes 在 onKill 裡生成） */
  let KILL = null;
  (function hkKill(n) { n = n || 0; const R = G.RPG; if (!R || !R.onKill || !G.spawnOni) { if (n < 400) setTimeout(() => hkKill(n + 1), 50); return; }
    const k0 = R.onKill; R.onKill = function (e) { const pk = KILL; KILL = e; try { return k0.apply(this, arguments); } finally { KILL = pk; } };
    const so0 = G.spawnOni; G.spawnOni = function () { const o = so0.apply(this, arguments), p = KILL; if (o && p && p !== o) { o._root = p._root || p; if (p.ev) o.ev = 1; if (p._evc) o._evc = p._evc; } return o; }; })();
  /* ======================= 三、守點：提早補波＋鎮雷符耐久 ======================= */
  const CAP = 8, WARD = { h: null, hp: 0, hpM: 100, x: 0, y: 0, inv: 0, fl: 0, st: 'idle', ward: 1 };
  const HK = y => G.HERO_H * SC.depth(y);
  function extra(h) { const st = h.step, types = st.foes || SC.def.foes || ['akaoni'], live = G.E.filter(e => e.qid === h.q.id && !deadE(e)).length, n = Math.min(st.n || 3, CAP - live); if (n <= 0) return;
    const lv = Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1) - 2); G.QST.load(types);
    for (let i = 0; i < n; i++) { const side = i % 2 ? 1 : -1, e = G.spawnOni(h.p[0] + side * (260 + i * 30), h.p[1] + (i % 3 - 1) * 40, 10 + i * 10, lv, types[i % types.length]); if (e) e.qid = h.q.id; }
    G.UI.toast('敵人又湧上來了'); }
  function holdTick() { const Q = G.QST, h = Q && Q.hold; if (!h || SC.id !== h.step.map) { WARD.h = null; return; }
    const live = G.E.some(e => e.qid === h.q.id && !deadE(e));
    if (!live && h.wave > 0 && h.t > 150 && !G.DLG.active()) { if (++h._clr >= 90) { h._clr = 0; extra(h); } } else h._clr = 0;
    if (h.q.id !== 'c4_m3') { WARD.h = null; return; }
    if (WARD.h !== h) { const v = G.NPC.find(o => o.valve); Object.assign(WARD, { h, hp: WARD.hpM, x: v ? v.x : h.p[0], y: v ? v.y + 30 : h.p[1], inv: 0, fl: 0, warn: 0 }); }
    if (WARD.inv > 0) WARD.inv--; if (WARD.fl > 0) WARD.fl--;
    if (WARD.hp <= 0) { WARD.h = null; Q.hold = null; for (const e of G.E) if (e.qid === h.q.id && !deadE(e)) { e.hp = 0; e.st = 'dead'; }
      G.UI.banner('鎮雷符被打破了', '重新貼一張符，再守一次'); G.STORY.later(150, () => { if (SC.id === h.step.map && Q.build) Q.build(); }); } }
  const wardOn = () => !!(WARD.h && WARD.hp > 0 && G.QST && G.QST.hold === WARD.h);
  (function hkT(n) { n = n || 0; const PY = G.PARTY; if (!PY || !PY.targetOf || !PY.hurt || !G.DECOY) { if (n < 400) setTimeout(() => hkT(n + 1), 50); return; }
    const dc0 = G.DECOY; G.DECOY = () => dc0() || (wardOn() ? WARD : null);
    const tg0 = PY.targetOf; PY.targetOf = function (e) { if (wardOn() && e && e.qid === WARD.h.q.id) { const k = HK(e.y);
        if (Math.hypot(H.x - e.x, (H.y - e.y) * 1.6) < k * 1.4 || Math.hypot(WARD.x - e.x, (WARD.y - e.y) * 1.6) > k * 6) return PY.list.length ? tg0.apply(this, arguments) : H;   /* 主角擋在面前／離符太遠：打主角 */
        return WARD; }
      const t = tg0.apply(this, arguments); return t === WARD && !wardOn() ? H : t; };
    const hu0 = PY.hurt; PY.hurt = function (P) { if (P === WARD) { if (WARD.inv > 0 || !wardOn()) return true; WARD.hp = Math.max(0, WARD.hp - 3); WARD.inv = 18; WARD.fl = 10;
        G.NUMS.push({ x: WARD.x, y: WARD.y - HK(WARD.y) * 1.2, v: 3, hurt: true, t: 0 }); if (WARD.hp > 0 && WARD.hp <= 30 && !WARD.warn) { WARD.warn = 1; G.UI.toast('鎮雷符快撐不住了！'); } return true; }
      return hu0.apply(this, arguments); }; })();
  (function hkW() { if (!G.drawWorld || !SC.toScreen) return setTimeout(hkW, 60); const dw0 = G.drawWorld; G.drawWorld = function () { const r = dw0.apply(this, arguments); if (!wardOn()) return r;
      const c = G.ctx, Z = SC.view().Z, k = HK(WARD.y), p = SC.toScreen(WARD.x, WARD.y - k * 1.55, WARD.y), w = Math.max(70, k * 1.1 * Z), R = WARD.hp / WARD.hpM;
      c.save(); G.SUMI.card(p.x - w / 2, p.y - 22 * G.FS(), w, { n: '鎮雷符', ns: 12, r: '', v: R, col: WARD.fl > 0 ? '#FFF0D0' : R > 0.3 ? '#E8BB60' : null }); c.restore(); return r; }; })();
  (function hkU() { if (!G.UI || !G.UI.draw) return setTimeout(hkU, 60); const u0 = G.UI.draw; G.UI.draw = function () { const r = u0.apply(this, arguments); if (wardOn() && G.mode === 'play' && !G.DLG.active()) { const R = WARD.hp / WARD.hpM; G.SUMI.task({ n: '鎮雷符', r: '耐久 ' + Math.ceil(R * 100) + '%', rc: R > 0.3 ? null : '#FF8A6A', v: R, col: R > 0.3 ? '#E8BB60' : null }); } return r; }; })();
  /* ======================= 每格 ======================= */
  (function hkL(n) { n = n || 0; if (!G.NPCLIFE || !G.NPCLIFE.step || !G.EV) { if (n < 400) setTimeout(() => hkL(n + 1), 50); return; }
    const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { try { evTick(); } catch (x) { console.warn('evfix', x); } const r = ls0.apply(this, arguments);
      try { gate(); holdTick(); } catch (x) { console.warn('evfix2', x); } return r; }; })();
  (function hkE() { if (!G.STORY || !G.STORY.onEnter) return setTimeout(hkE, 60); const en0 = G.STORY.onEnter; G.STORY.onEnter = function () { HELD = null; relT = 0; WARD.h = null; LAST = null; fading.length = 0; return en0.apply(this, arguments); }; })();
  G.EVFIX = { busy, WARD, held: () => HELD };
})();
