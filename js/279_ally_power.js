/* ==========================================================================
 * 神諭之地 — 279_ally_power.js
 * 版本    : r3.891.0  (2027-01-02)　擊飛倒地與擊退煙塵；新招改成聚氣、重招改成停頓，地上紅框拿掉；修妖怪排隊不出手
 * 舊版    : r3.888.0  (2027-01-02)　外傳、守護之龍、終章的物件不能再穿過去，終章 53 張圖重擺物件；終章妖怪縮到跟本傳同級；諸神、德古拉、英靈隊長與天京六位新居民，走動、聊天、名牌跟本傳同一套；士兵會上前打妖怪；西域商人；頭目變身不再被震開打斷
 * 舊版    : r3.885.0  (2027-01-01)　所有人都會走動、開場不再衝到面前、名牌跟人不重疊、頭目兩段狂暴與免疫冰凍、招式警戒重做、全部招式音效與擊退、留守夥伴、神社守城戰、五個小任務
 * 舊版    : r3.884.0  (2027-01-01)　新居民、兩座橋分層、夥伴轉向一條規則、劇情排同一條隊、新台詞、舊圖移到備用分支
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 友軍：強度、地圖士兵、支援承傷、守護目標
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *           1750　190_defend
 *           2610　279_ally_power
 *           2630　281_mapally
 *           2680　286_support_hit
 * ========================================================================== */

/* ■ 190_defend
 * 內容    : ・G.DEF.start(o)：守護目標（有血條的角色）＋限時防守（東西兩側連續出兵）
 *             o = { map, title, sub, guards:[{u,name,x,y}], from:[[x,y]...], types:[...], secs, every, cap, elite:{t,name,at}, onWin, onFail }
 *             敵人優先打最近的守護目標；主角擋在面前時改打主角。任一目標倒下＝失敗。時間到＝勝利。
 *             開戰時其他 NPC 先離場（暫存），結束後放回；地圖暫時解除安全區，結束後還原。
 *           ・G.DEF.allies(list)：友軍士兵（自動找最近的敵人砍），G.DEF.clearAllies()。
 *           ・G.DEF.raid(n, why)：道摩軍搶玉——先搶追回的玉，沒有就搶守住的玉；被奪達門檻時魔化只往上鎖。
 *           ・任務：c10_def（妖怪村告急，排在 c10_m3 之前）、c11_def（神社的難民，排在 hw7 之前，戰後文也讀懂「伏脈」）。
 * 存檔    : flags.def_c10、flags.def_c11（'win'／'lose'）、flags.jw[c].raid、flags.jwMajin（只往上）。
 * 依賴    : 53_quest、157_hubwar（G.HW.startFight）、173_jewels（G.JW）、185_evfix（G.DECOY／PARTY.targetOf 掛勾方式）、AMB。
 */
G.MOD(1750, '190_defend', (function () {
  'use strict';
  const Q = G.QST, SC = G.SC, F = G.FN.flags; if (!Q || !SC) return;
  const nar = G.FN.nar, HK = G.FN.hhAt, deadE = e => !e || e.st === 'dead' || e.hp <= 0;
  const D = { on: null, allies: [], stash: [] };
  /* ---------- NPC 離場／回場 ---------- */
  const keep = n => n._def || n._jw || n.objd || n.portal || n.valve || n.deco || n._dec;
  /* r3.306.5：離場期間，名牌／任務記號／對話點也一起收起（原本人不見了，名牌還在、還能對話），各種泡泡也不冒 */
  function quiet() { const H = G.HUB, on = !!D.hid; if (H && H.marks) for (const m of H.marks) {
      if (on && !m._dh) { m._dh = 1; m._dh0 = !!m.hide; m.hide = 1; } else if (!on && m._dh) { m.hide = m._dh0 || undefined; delete m._dh; delete m._dh0; } }
    if (G.QST && G.QST.marks) for (const m of G.QST.marks) { if (on && !m._dh) { m._dh = 1; m._dh0 = !!m.hide; m.hide = 1; } else if (!on && m._dh) { m.hide = m._dh0 || undefined; delete m._dh; delete m._dh0; } }
    if (on) { if (G.UI && G.UI.near && (G.UI.near.amb || (H && H.marks.includes(G.UI.near)))) G.UI.near = null; if (G.AMB) G.AMB.bubs = []; if (G.NPCLIFE) { G.NPCLIFE.cur = null; G.NPCLIFE.bub = null; } } }
  (function hkQ() { if (!G.STORY || !G.STORY.step) return G.WAIT(hkQ, 60); const st0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st0(); if (D.hid) quiet(); }; })();
  function clearNpc() { if (G.STAGE && G.STAGE.clear) G.STAGE.clear();   /* 剛才說話的人先退場，不要跟居民一起收起來又放回來（道摩打完還站在那裡） */ D.hid = 1; D.stash = G.NPC.filter(n => !keep(n)); G.NPC = G.NPC.filter(keep); if (G.AMB) { D.amList = G.AMB.list; G.AMB.list = []; }   /* AMB.step 會把 AMB.list 的人補回 G.NPC：先換成空的 */
    if (G.AMB) { G.AMB.bubs = []; } if (G.BANTER) { G.BANTER.cur = null; } }
  function backNpc() { D.hid = 0; quiet(); if (G.AMB && D.amList) { G.AMB.list = D.amList.concat(G.AMB.list.filter(n => !n._def && !D.amList.includes(n))); D.amList = null; } for (const n of D.stash) if (!G.NPC.includes(n)) G.NPC.push(n); D.stash = []; }
  const unsafe = () => { const d = SC.def; if (!d._dfS) d._dfS = { safe: d.safe, town: d.town }; d.safe = false; d.town = false; };
  const resafe = () => { const d = SC.def; if (d && d._dfS) { d.safe = d._dfS.safe; d.town = d._dfS.town; delete d._dfS; } };
  /* ---------- 守護目標 ---------- */
  function addGuard(g) { const p = (SC.snap && SC.snap(g.x, g.y, 'open', 120)) || [g.x, g.y];
    const o = { def: 1, name: g.name, x: p[0], y: p[1], hp: 100, hpM: 100, inv: 0, fl: 0, st: 'idle', ward: 1, npc: null };
    if (G.AMB) G.AMB.add(g.u, p[0], p[1], { name: g.name, hold: 1, noMerge: 1 }).then(n => { if (!n) return; n.name = g.name; n._def = 1; n.hold = true; o.npc = n; if (!D.on) { const i = G.NPC.indexOf(n); if (i >= 0) G.NPC.splice(i, 1); } });
    return o; }
  const liveG = () => D.on ? D.on.G.filter(g => g.hp > 0) : [];
  function nearG(x, y) { let b = null, bd = 1e9; for (const g of liveG()) { const d = Math.hypot(g.x - x, (g.y - y) * 1.6); if (d < bd) { bd = d; b = g; } } return b; }
  /* ---------- 敵人瞄準：最近的守護目標（主角擋在面前時打主角） ---------- */
  (function hk(n) { n = n || 0; const PY = G.PARTY; if (!PY || !PY.targetOf || !PY.hurt || !G.DECOY) { if (n < 400) setTimeout(() => hk(n + 1), 60); return; }
    const dc0 = G.DECOY; G.DECOY = () => dc0() || (D.on ? nearG(G.H.x, G.H.y) : null);
    const tg0 = PY.targetOf; PY.targetOf = function (e) { if (D.on && e && e.dfq) { const k = HK(e.y), g = nearG(e.x, e.y);
        if (!g || Math.hypot(G.H.x - e.x, (G.H.y - e.y) * 1.6) < k * 1.3) return PY.list.length ? tg0.apply(this, arguments) : G.H; return g; }
      const t = tg0.apply(this, arguments); return t && t.def && !D.on ? G.H : t; };
    const hu0 = PY.hurt; PY.hurt = function (P) { if (P && P.def) { if (!D.on || P.inv > 0 || P.hp <= 0) return true; const dmg = D.on.dmg || 2.2; P.hp = Math.max(0, P.hp - dmg); P.inv = 16; P.fl = 8;
        G.NUMS.push({ x: P.x, y: P.y - HK(P.y) * 1.2, v: Math.round(dmg), hurt: true, t: 0 }); if (P.hp > 0 && P.hp <= 30 && !P.warn) { P.warn = 1; G.UI.toast(P.name + '快撐不住了！'); } return true; }
      return hu0.apply(this, arguments); }; })();
  /* ---------- 出兵 ---------- */
  function spawn(o, n) { const lv = Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1) - 1), live = G.E.filter(e => e.dfq && !deadE(e)).length; n = Math.min(n, (o.cap || 10) - live); if (n <= 0) return;
    for (let i = 0; i < n; i++) { const p = o.from[(o.fi = ((o.fi || 0) + 1)) % o.from.length], t = o.types[Math.floor(Math.random() * o.types.length)];
      const e = G.spawnOni(p[0] + (Math.random() - 0.5) * 60, p[1] + (Math.random() - 0.5) * 40, 10 + i * 12, lv, t); if (e) e.dfq = 1; } }
  function spawnElite(o) { const E = o.elite, p = o.from[0], lv = Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1)) + 2; Q.load([E.t]).then(() => { if (!D.on) return; const e = G.spawnOni(p[0], p[1], 20, lv, E.t);
      if (e) { e.dfq = 1; e.hp = e.hpMax = Math.round(e.hpMax * 4); e.atk = Math.round(e.atk * 1.3); e.ratio *= 1.12; e.elite = E.name; G.UI.banner(E.name, E.sub || '強敵出現'); } }); }
  function finish(win) { const o = D.on; if (!o) return; D.on = null; for (const e of G.E) if (e.dfq && !deadE(e)) { e.hp = 0; e.st = 'dead'; e.t = 0; }
    for (const g of o.G) if (g.npc) { if (G.AMB) G.AMB.remove(g.npc); else { const i = G.NPC.indexOf(g.npc); if (i >= 0) G.NPC.splice(i, 1); } }
    resafe(); backNpc(); const cb = win ? o.onWin : o.onFail; G.STORY.later(40, () => cb && cb()); }
  function tick() { const o = D.on; if (!o) return; if (SC.id !== o.map) { D.on = null; resafe(); D.stash = []; D.amList = null; return; }   /* 離開地圖：作廢，下次進來重打 */
    if (G.DLG.active() || G.MENU.open) return; o.t++;
    for (const g of o.G) { if (g.inv > 0) g.inv--; if (g.fl > 0) g.fl--; if (g.npc && !G.NPC.includes(g.npc) && g.hp > 0) G.NPC.push(g.npc); if (g.npc) { g.npc.x = g.x; g.npc.y = g.y; } }
    if (o.G.some(g => g.hp <= 0)) return finish(false);
    if (o.t >= o.T) return finish(true);
    if (o.t % (o.every || 150) === 1) spawn(o, 2);
    if (o.elite && !o.eliteOn && o.t >= (o.elite.at || o.T / 2)) { o.eliteOn = 1; spawnElite(o); } }
  G.DEF = { _D: D, start(o) { o = Object.assign({ t: 0, T: (o.secs || 180) * 60 }, o); clearNpc(); unsafe(); Q.load(o.types); D.on = o; o.G = o.guards.map(addGuard); G.UI.banner(o.title, o.sub || ''); },
    active: () => !!D.on,
    allies(list) { for (const [u, x, y, name] of list) { const a = { cd: 60 + Math.random() * 90, n: null }; D.allies.push(a); if (G.AMB) G.AMB.add(u, x, y, { name: name || '', hold: 1, noMerge: 1 }).then(n => { if (n) { n._def = 1; a.n = n; } }); } },
    clearAllies() { for (const a of D.allies) if (a.n) { if (G.AMB) G.AMB.remove(a.n); else { const i = G.NPC.indexOf(a.n); if (i >= 0) G.NPC.splice(i, 1); } } D.allies = []; } };
  /* 友軍士兵：找最近的敵人，走過去砍 */
  function stepAllies() { if (!D.allies.length) return; for (const a of D.allies) { const n = a.n; if (!n || !G.NPC.includes(n)) continue; if (a.cd > 0) { a.cd--; continue; }
      let e = null, bd = 380; for (const f of G.E) { if (!(f.dfq || f.hwq) || deadE(f) || f.delay > 0) continue; const d = Math.hypot(f.x - n.x, (f.y - n.y) * 1.4); if (d < bd) { bd = d; e = f; } }
      if (!e) continue; if (bd < 80) { a.cd = 150; G.damageOni(e, 0.6, false); G.FX.push({ k: 'dust', x: e.x, y: e.y, t: 0, life: 12 }); } else { a.cd = 2; const p = [n.x + Math.sign(e.x - n.x) * 1.8, n.y + Math.sign(e.y - n.y) * 0.9], s = SC.snap && SC.snap(p[0], p[1], 'open', 30); if (s) { n.x = s[0]; n.y = s[1]; } n.face = e.x > n.x ? 1 : -1; n.walking = true; } } }
  (function hkS() { if (!G.STORY || !G.STORY.step) return G.WAIT(hkS, 60); const s0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { s0(); try { tick(); stepAllies(); } catch (x) { console.warn('def', x); } }; })();
  /* 畫面：目標頭上的血條＋上方總覽 */
  (function hkW() { if (!G.drawWorld || !SC.toScreen) return G.WAIT(hkW, 60); const dw0 = G.drawWorld; G.drawWorld = function () { const r = dw0.apply(this, arguments); const o = D.on; if (!o || SC.id !== o.map) return r;
      const c = G.ctx, Z = SC.view().Z; c.save();
      const SU = G.SUMI, FS = G.FS(), lo = SU.low() + (G.UI.ban ? 60 : 34) * FS, up = [], bb = G.UI.bossBar(), nr = lo < 96 * FS, bL = nr ? bb.x : 150 * FS, bR = nr ? bb.x + bb.w : G.LW - 20 - Math.min(236, G.LW * .27);   /* 收到上緣時可以放的左右範圍：讓開狀態列、夥伴列、小地圖 */
      const gc = (g, x, y, w, R) => SU.card(x - w / 2, y - 22 * FS, w, { n: g.name, ns: 12, v: R, col: g.fl > 0 ? '#FFF0D0' : R > 0.3 ? '#7FD36B' : null });
      for (const g of o.G) { const k = HK(g.y), p = SC.toScreen(g.x, g.y - k * 1.6, g.y), w = Math.max(76, k * 1.0 * Z), R = g.hp / g.hpM;
        if (p.y + k * 1.6 * Z > 90 && p.y < lo) up.push([g, p.x, w, R]); else gc(g, p.x, p.y, w, R); }
      if (up.length) { up.sort((a, b) => a[1] - b[1]); const n = up.length, w = Math.min(up[0][2], (bR - bL - 30 * (n - 1)) / n); up.forEach((q, i) => { q[1] = Math.max(i ? up[i - 1][1] + w + 30 : bL + w / 2, q[1]); }); for (let i = n - 1, mx = bR - w / 2; i >= 0; i--) { up[i][1] = Math.min(mx, up[i][1]); mx = up[i][1] - w - 30; }   /* 人在畫面裡、血條卻超出上緣：往下收成一排，互不重疊 */
        for (const q of up) gc(q[0], q[1], lo, w, q[3]); SU.pad(lo + 18 * FS); }
      const left = Math.max(0, Math.ceil((o.T - o.t) / 60)), mm = Math.floor(left / 60), ss = ('0' + (left % 60)).slice(-2);
      D.hud = o.title + '　剩下 ' + mm + ':' + ss; c.restore(); return r; }; })();
  (function hkU() { if (!G.UI || !G.UI.draw) return G.WAIT(hkU, 60); const u0 = G.UI.draw; G.UI.draw = function () { const r = u0.apply(this, arguments); if (D.on && SC.id === D.on.map && D.hud && G.mode === 'play' && !G.DLG.active()) G.SUMI.note(D.hud); return r; }; })();
  const ob0 = G.STORY.objective && G.STORY.objective.bind(G.STORY); if (ob0) G.STORY.objective = function () { const o = D.on; if (!G._mainOnly && o && SC.id === o.map) return o.title + '　守住' + o.G.map(g => g.name).join('、'); return ob0(); };
  (function hkE() { if (!G.STORY || !G.STORY.onEnter) return G.WAIT(hkE, 60); const en0 = G.STORY.onEnter; G.STORY.onEnter = function () { if (D.on) { D.on = null; resafe(); D.stash = []; } if (D.amList) { D.amList = null; } if (D.hid) { D.hid = 0; quiet(); }   /* r3.307.1：防守中離開地圖（或重新開局），收起名牌的狀態沒解除 → 之後到哪都不能對話 */ D.allies = []; D.manual = 0; return en0.apply(this, arguments); }; })();

  /* ---------- 道摩軍搶玉 ---------- */
  function raid(n, why) { const J = G.JW; if (!J) return []; const got = [];
    for (let k = 0; k < n; k++) { let c = 0; for (let i = 1; i <= 11 && !c; i++) { const s = J.get(i); if (s && s.rec) c = i; } for (let i = 11; i >= 1 && !c; i--) { const s = J.get(i); if (s && s.s === 'safe' && !s.rec) c = i; }
      if (!c) break; const s = J.get(c); delete s.rec; delete s.ret; s.s = 'stolen'; s.r = why; s.raid = 1; got.push(c); }
    if (got.length && J.count().stolen >= J.TH) F().jwMajin = 1;   /* 魔化只往上鎖 */
    G.SAVE.markDirty && G.SAVE.markDirty(); return got; }
  G.DEF.raid = raid;
  G.DEF.pending = () => !!(Q.by.c10_def && !Q.isDone('c10_def') && Q.isDone('c10_m1') && !Q.isDone('c10_m3'));
  const whenFree = (fn, n) => { n = n || 0; if (G.DLG.active() && n < 200) return G.STORY.later(20, () => whenFree(fn, n + 1)); fn(); };
  const jn = c => (G.JW && G.JW.JW[c] ? G.JW.JW[c].n : '玉');

  /* ---------- 第 10 章　妖怪村告急 ---------- */
  function vilFight(q, done) { const intro = G.LN('190_defend.1');
    const go = () => G.DEF.start({ map: 'T_yokai', title: '守住礦坑前的玉', sub: '撐過三分鐘，別讓河童和狐狸倒下', secs: 180, every: 150, cap: 10, dmg: 2,
      guards: [{ u: 'n_t_kappa_mentor', name: '河童', x: 960, y: 375 }, { u: 'n_t_fox_elder', name: '狐狸', x: 1090, y: 380 }],   /* 村子上方的礦坑口前 */
      from: [[200, 660], [1040, 690], [160, 600], [1060, 620]], types: ['ashigun', 'yaribushi', 'ashiyumi', 'akaoni', 'shikome'], elite: { t: 'yaribushi', name: '道摩軍的組頭', at: 5400 },
      onWin: () => { F().def_c10 = 'win'; G.SAVE.markDirty(); G.DLG.start(G.LN('190_defend.2'), done); },
      onFail: () => { const got = raid(2, '妖怪村被道摩軍攻破，搶走了'); F().def_c10 = 'lose'; G.SAVE.markDirty();
        G.DLG.start([nar('（黑紙鶴叼著' + (got.length ? got.map(jn).join('、') : '玉') + '飛走了。）'), ...G.LN('190_defend.3')],
          () => { G.UI.banner('被奪走了：' + (got.length ? got.map(jn).join('、') : '—'), '被奪 ' + G.JW.count().stolen + '／' + G.JW.TH); done(); }); } });
    if (F().def_c10_in) return whenFree(go); whenFree(() => G.DLG.start(intro, () => { F().def_c10_in = 1; G.SAVE.markDirty(); go(); })); }
  Q.add({ id: 'c10_def', ch: 10, main: true, after: 'c10_m1', title: '妖怪村告急', desc: '道摩軍攻向妖怪村，要搶走已經拿回的玉。', reward: { exp: 440, gold: 320 },
    need: () => !Q.isDone('c10_m3'), steps: [{ t: 'fn', map: 'T_yokai', text: '回妖怪村，守住礦坑前的玉', run: vilFight }] });
  if (Q.by.c10_m3) Q.by.c10_m3.after = ['c10_m2', 'c10_def'];

  /* ---------- 第 11 章　神社的難民 ---------- */
  function shrineFight(q, done0) { const done = () => { done0(); if (G.QSTAGE && G.QSTAGE.decoRe) G.STORY.later(2, () => G.QSTAGE.decoRe('hub_shrine')); }, intro = G.LN('190_defend.4');
    const after = G.LN('190_defend.5');
    /* r3.847.0：第 11 章分到藥的人出來幫忙（F().c11med，54_story_c）：梅乃的熱粥、佐平的箭、熊五郎的車、阿銀的鼓、源爺的燈 */
    const M = F().c11med || {}, MD = Q.MED11 || {}, FROM = { left: [420, 820], right: [1180, 820], gate: [800, 880] }, CALL = { left: '左邊！左邊來了！', right: '右邊！右邊來了！', gate: '鳥居！從鳥居進來了！' }, sides = M.kuma ? ['gate', 'right'] : ['gate', 'left', 'right'];
    let ST = null; const helpers = f => { if (!G.QSTAGE || !Object.keys(M).length) return f(); G.QSTAGE.scene({ quiet: false }, S => { ST = S; const cry = (k, t) => G.UI.banner(MD[k][0], '「' + t + '」'), TT = 'a/p/objs/obj_tent_umeno.webp'; for (const k in MD) S.prop(TT, MD[k][3], MD[k][4], { wk: 1.55 });
          if (M.sahei) { const n = S.pet(MD.sahei[1], 905, 196, 1, { act: 'dialogue', noSh: 1, face: -1 }); let c = 100, k = 0; S.every(() => { if (--c > 0) return; const L = G.E.filter(e => e.hwq && !deadE(e) && !(e.delay > 0)); if (!L.length) { c = 20; return; } const e = L[Math.floor(Math.random() * L.length)]; n.face = e.x < n.x ? -1 : 1; if (!k++) cry('sahei', '這支，是上次那支的利息。'); G.HW.tracer(n.x, n.y - 40, e.x, e.y - 40, 'arrow', 0); S.later(9, () => { if (!deadE(e)) G.damageOni(e, 1.5, false, false, { party: { face: n.face } }); }); c = 110; }); }
          if (M.kuma) { S.prop('a/p/objs/obj_log_cart.webp', 470, 770, { wk: 2.0 }); S.who(MD.kuma[1], '熊五郎', 560, 752, { face: -1 }); S.later(200, () => cry('kuma', '這條路，停業了！')); }
          if (M.gin) { S.prop('a/p/objs/obj_war_drum.webp', 1150, 590, { wk: 0.46 }); const g = S.who(MD.gin[1], '阿銀', 1196, 588, { face: -1 }); G.BUFF && G.BUFF.add('atk', 12, 60 * 150); let c = 60; S.every(() => { if (--c > 0) return; c = 56; S.fx('b_raiju', 'raijuo_drum_ring', { x: 1150, y: 584, size: G.HERO_H * 1.5, by: 'w', layer: 'g', tpf: 4, a: 0.7 }); S.do(g, 'work'); }); }
          if (M.gen) { S.who(MD.gen[1], '源爺', 760, 560, { face: 1 }); S.pet('fx_c3fox', 798, 561, 0.34, { act: 'lantern', noSh: 1, z: 44 }); S.later(420, () => cry('gen', '燈我提著。你們只管往前看。')); }
          f(); }); };
    const wave = w => { if (!Object.keys(M).length) return; const f = G.HW.fight, s = sides[Math.floor(Math.random() * sides.length)], o = sides.filter(x => x !== s); if (f) f.from = [FROM[s], FROM[s], FROM[o[Math.floor(Math.random() * o.length)]]]; if (M.gin) G.UI.banner('阿銀', '「' + CALL[s] + '」');
      if (M.yuzu && w === 2 && ST && ST.on) { const S = ST; S.prop('a/p/objs/obj_big_pot.webp', 540, 616, { wk: 0.8 }); S.who('n_umeno', '梅乃婆婆', 484, 612, { pid: 'umeno', face: 1 }); S.later(80, () => G.UI.banner('梅乃', '「趁熱！柚吉說，要給打架的哥哥喝！」')); S.pt('soup', 540, 632, '熱粥', () => { S.rm('soup'); G.H.hp = Math.min(G.H.hpMax, G.H.hp + G.H.hpMax * 0.6); S.fx('fx_seal_big', 'mend', { x: G.H.x, y: G.H.y - 40, size: G.HERO_H * 1.8, by: 'w', tpf: 3, add: 1 }); G.UI.toast('體力恢復了'); }, { obj: null, free: 1 }); } };
    const go = () => { clearNpc(); D.manual = 1; G.DEF.allies([['n_t_human_guard', 700, 560, '神社士兵'], ['n_t_human_guard', 860, 560, '神社衛士'], ['n_t_human_guard', 780, 640, '神社守衛']]);   /* 同名會被去重，三人各取一名 */
      const end = () => { G.DEF.clearAllies(); backNpc(); if (ST) { ST.end(); ST = null; } }; helpers(() => {
      G.HW.startFight({ map: 'hub_shrine', el2: '道摩軍的先鋒', title: '守住神社的難民', sub: '別讓道摩軍衝進帳篷', guard: { x: 780, y: 575, r: M.gen ? 88 : 130, name: '避難所' }, from: sides.map(k => FROM[k]), onWave: wave,
        waves: [{ t: ['ashigun', 'yaribushi'], n: 5 }, { t: ['ashiyumi', 'akaoni', 'yaribushi'], n: 6 }, { t: ['ashigun', 'shikome'], n: 5, elite: '道摩軍的組頭', eliteT: 'yaribushi', eliteSub: '道摩親自點的兵' }],
        onWin: () => { end(); F().def_c11 = 'win'; G.SAVE.markDirty(); G.DLG.start([...G.LN('190_defend.6'), ...after], done); },
        onFail: () => { end(); const got = raid(1, '道摩軍衝進神社，從祭壇搶走了'); F().def_c11 = 'lose'; G.SAVE.markDirty();
          G.DLG.start([nar('（祭壇上的' + (got.length ? jn(got[0]) : '玉') + '被黑紙鶴叼走了。）'), ...G.LN('190_defend.7'), ...after],
            () => { G.UI.banner('被奪走了：' + (got.length ? jn(got[0]) : '—'), '被奪 ' + G.JW.count().stolen + '／' + G.JW.TH); done(); }); } }); }); };
    if (F().def_c11_in) return whenFree(go); whenFree(() => G.DLG.start(intro, () => { F().def_c11_in = 1; G.SAVE.markDirty(); go(); })); }
  Q.add({ id: 'c11_def', ch: 11, main: true, after: 'c11_after', title: '神社的難民', desc: '道摩軍攻向躲在神社的難民。', reward: { exp: 600, gold: 420 },
    need: () => !Q.isDone('hw7'), steps: [{ t: 'fn', map: 'hub_shrine', text: '回神社，守住避難的人', run: shrineFight }] });
  if (Q.by.hw7) Q.by.hw7.after = 'c11_def';
  G.DEF._run = { vilFight, shrineFight };
}));

/* ■ 279_ally_power
 * 說明    : 友軍分兩類——
 *           一、支援友軍（跟著主角走）：友軍頭目（妖怪村支援、命運女神、劇情友軍頭目，26_boss allyStart 的 e.ally）、
 *               英靈降臨的英靈戰士（257 EIN，_ein）、劇情助陣（87 ALLY.cameo）。→ 本檔處理。
 *           二、地圖友軍（屬於地圖／戰場）：合戰士兵、丘陵英靈、希格倫主帥、劇情護衛 → 照地圖等級（各自檔案），本檔不動。
 *           夥伴（49）有自己的等級、技能樹、裝備；r3.832.0 起傷害再 × 主角實際加成 r × PKC（原本後期只剩主角的 2～6%，目標每位約 15～25%）。
 *           算法：
 *           ・主角實際加成倍率 r：記錄主角最近 20 下（非夥伴、沒打死的）實際傷害 ÷（面板攻擊 × 招式倍率 × 防禦係數），
 *             裝備增傷、勾玉、符文、暴擊、加攻狀態都會反映在 r 裡（限 1～8）。
 *           ・友軍一下 ＝ 面板攻擊 × r × 招式等級 × 角色係數（打頭目 ×0.7）；暴擊已含在 r，友軍不另外擲暴擊。
 *             招式等級＝頭目原本的招式倍率限在 1～2.5（輕招 1、大招 2～2.5）。
 *             角色係數：頭目級 0.8、英靈戰士 0.5（不看原本 2.2）、劇情助陣 1.0。
 *           ・取代 278 的「丘陵合戰助戰 ×2」（278 改為空檔）。
 * 依賴    : 03_actors（damageOni，掛在最外層：3 秒後才包）、26_boss、257_eqskill、87_story2（ALLY.cam）
 */
G.MOD(2610, '279_ally_power', (function () {
  'use strict';
  const AP = G.ALLYPOW = { r: 2, L: [] };
  const PKC = { shiro: 1.25, hayate: 0.9, kuzuha: 1.2, ibaraki: 1, shion: 1.25, yorimitsu: 0.75, takemikazuchi: 0.75, enno: 0.8 };   /* 補血、坦的夥伴補多一點，攻擊型少一點 */
  const push = v => { const L = AP.L; L.push(v); if (L.length > 20) L.shift(); AP.r = Math.max(1, Math.min(8, L.reduce((a, b) => a + b, 0) / L.length)); };
  setTimeout(function hk() { if (!G.damageOni || !G.RPG) return G.WAIT(hk, 200); const d0 = G.damageOni;
    G.damageOni = function (e, mult, big, fc, opt) { const P = opt && opt.party;
      if (!P) {   /* 主角出手：量實際加成倍率 */
        if (!e || e.st === 'dead' || !(mult > 0)) return d0.apply(this, arguments); const h0 = e.hp, S = G.RPG.S, def = e.def || 0; G._calk = 1;
        const r = d0.apply(this, arguments); const dd = h0 - e.hp; if (dd > 0 && e.hp > 0 && S && S.atk > 0 && !(G.CHEAT && G.CHEAT.on && G.CHEAT.on.kill)) push(dd / (S.atk * mult * (G._calk || 1) * (1 - def / (def + 80)))); return r; }   /* r3.832.0：扣掉武器／武技校正（131），只留加成 */
      const cam = G.ALLY && G.ALLY.cam && G.ALLY.cam.includes(P), kind = P._ein ? 0.5 : (P.ally && P.allyU) ? 0.8 : cam ? 1.0 : 0;
      if (!kind && e && PKC[P.id] && G.PARTY && G.PARTY.list.includes(P)) { const a = Array.prototype.slice.call(arguments); a[1] = mult * AP.r * PKC[P.id]; return d0.apply(this, a); }
      if (!kind || !e) return d0.apply(this, arguments);
      const S = G.RPG.S, bossT = !!(e.bb || e.boss);
      let lvl; if (P._ein) lvl = 1; else if (P.ally && P.allyU) lvl = mult / 1.2 / (bossT ? 0.5 : 1); else lvl = mult;   /* 還原頭目原本招式倍率 */
      lvl = Math.max(1, Math.min(2.5, lvl || 1));
      const m2 = lvl * kind * AP.r * (bossT ? 0.7 : 1), o2 = Object.assign({}, opt, { atk: (S && S.atk) || opt.atk, crit: 0, critD: 100 });
      return d0.call(this, e, m2, big, fc, o2); }; }, 3000);
}));

/* ■ 281_mapally
 * 說明    : ・地圖友軍＝屬於地圖／事件的士兵（外傳吊橋、沿岸平原路障的守軍；世界事件「士兵討伐精英」的士兵）。
 *           ・數值照地圖等級（03 G.LVS 成長曲線 × 全域難度）：生命＝LVS.hp × EHP × hpK、攻擊＝LVS.atk × atkK，跟合戰士兵同一套。
 *           ・行為：在守備範圍（home 周圍 leash）內找最近的敵人 → 走過去 → 播攻擊動作，命中格打一下（火槍兵＝遠距開槍）；
 *             沒有敵人就回原位待機。敵人靠近時會受傷（每 1.5 秒，依該敵人的攻擊）；
 *             mortal＝0（守軍）：血量低於 25% 退回原位、每秒回 3%，回到 70% 再上；mortal＝1（事件士兵）：歸零就倒下退場。
 *           ・畫法：動作圖（有 attack／hurt 的士兵圖），跟著場景前後排序（48 OCC），頭上小血條。
 * 介面    : G.MALLY.spawn(o) → 單位；o = { map, x, y, u（圖集）, lv, hpK, atkK, rg（遠距）, leash, mortal, name, hk（身高倍率） }
 *           G.MALLY.take(name) 收掉並回傳、G.MALLY.leave(s) 淡出離開；s.fi＝從哪一格開始淡入
 *           居民的 war＝遇到妖怪會上前打；G.MALLY.rally(o) 這張圖會打的居民一起上、G.MALLY.home(n) 他要離開這張圖了
 *           G.SEEN(name) 剛剛在哪裡看得到他、G.EDGEIN(o, x, y) 畫面外的人從畫面邊進來
 *           G.MALLY.clear(map)、G.MALLY.hurt(s, d)、G.MALLY.list
 * 依賴    : 03_actors（damageOni、LVS、EHP）、12_anim、48_occlude（OCC.add）、73_diff（GDIFF）
 */
G.MOD(2630, '281_mapally', (function () {
  'use strict';
  const A = G.ANIM, SC = G.SC, HH = G.FN.hh, TK = 1000 / 60, L = [];
  const gd = G.FN.diffMul;
  const unit = k => A.get(k) || (G.enemyUnit && G.enemyUnit(k));
  /* 每個有名字的人最後一次看得到的位置（每畫一格記一次）：換成另一種身分出場時（同行←→劇情），從那裡接著走 */
  const SN = {}; const seen = (nm, o) => { const p = SN[nm] || (SN[nm] = {}); if (p.t === G.t && p.o !== o) p.dup = G.t;   /* 同一格有兩個同名的（挑夫、士兵）：不是同一個人，不接手 */ p.o = o; p.x = o.x; p.y = o.y; p.face = o.face || 1; p.t = G.t; p.m = SC.id; };
  G.SEEN = (nm, gap) => { const p = SN[nm]; return p && p.m === SC.id && G.t - p.t <= (gap || 40) && !(p.dup > G.t - 300) ? p : null; };
  /* 畫面外的人要過來：從靠他那一邊的畫面邊走進來（已經在畫面裡就不動）。回傳 1＝放好了 */
  G.EDGEIN = (o, tx, ty) => { const v = SC.view().vw / 2, cx = SC.cam.x; if (Math.abs(o.x - cx) < v + 24) return 1; if (Math.abs(tx - cx) > v + 24) { o.x = tx; o.y = ty; return 1; } const s0 = o.x >= cx ? 1 : -1; for (const sd of [s0, -s0]) { const x = cx + sd * (v + 30); if (x < 20 || x > SC.def.w - 20) continue; const q = SC.snap ? SC.snap(x, ty, 'walk', 140) : [x, ty]; if (q && Math.abs(q[0] - cx) > v && Math.hypot(q[0] - tx, q[1] - ty) < Math.hypot(o.x - tx, o.y - ty)) { o.x = q[0]; o.y = q[1]; return 1; } } return 0; };
  /* 收掉同名的友軍，回傳他（位置給接手的人用）；leave＝淡出離開 */
  const take = nm => { const i = L.findIndex(s => s.name === nm && s.map === SC.id && s.st !== 'dead'); return i < 0 ? null : L.splice(i, 1)[0]; };
  const leave = s => { if (s && s.st !== 'dead') { s.st = 'dead'; s.t = 0; s._fo = 1; } };
  function spawn(o) { const lv = Math.max(1, o.lv || 1), fk = !o.rg && G.BAL && G.BAL.foeK && !(G.WARLITE && G.WARLITE()) && !(G.TK && G.TK.KZ && (G.TK.KZ.on === true || G.TK.KZ.c)) ? G.BAL.foeK(lv) : [1, 1],   /* r3.832.0：跟著同圖敵人的血、攻放大（敵人攻高→友軍血厚，敵人血厚→友軍攻高） */
      hp = o.hp || G.LVS.hp(lv) * (G.EHP || 2.5) * (o.hpK || 0.6) * gd().hp * fk[1];
    const s = { map: o.map || SC.id, x: o.x, y: o.y, hx: o.x, hy: o.y, u: o.u, lv, hp, hpMax: hp, atk: G.LVS.atk(lv) * (o.atkK || 1) * gd().atk * fk[0], rg: !!o.rg, leash: o.leash || HH() * 5,
      mortal: !!o.mortal, name: o.name || '士兵', hk: o.hk || 1, cl: o.cl || null, fitH: o.fitH || 0, nat: o.nat || 1, atkFn: o.atkFn || null, hfx: o.hfx || null, sw: o.sw || null, ak: o.ak || 1, face: o.face || 1, st: 'idle', t: 0, cd: 30 + Math.random() * 40, hurtCd: 0, tg: null, ph: Math.random() * 999, back: 0, ret: 0 };
    if (!A.get(o.u) && !(G.enemyUnit && G.enemyUnit(o.u))) { if (/^n_/.test(o.u)) A.load(o.u).catch(() => {}); else if (G.ASSET && G.ASSET.enemies) G.ASSET.enemies([o.u]); }
    L.push(s); return s; }
  const foes = () => { const L = G.E.filter(e => e.st !== 'dead' && e.hp > 0 && !e.ally && !e.train && !e.hOnly && !e.tkHold && !(e.body && e.body.tkHold) && (e.delay || 0) <= 0 && e.alpha !== 0);
    const B = G.BOSS && G.BOSS.enc; if (B && !B.done && B.units) for (const u of B.units) if (u && !u.ally && !u.tkHold && u.st !== 'dead' && u.hp > 0 && u.alpha !== 0 && !L.includes(u)) L.push(u);   /* r3.806.0：頭目也算目標（原本頭目不在 G.E，盟友完全不打頭目） */
    return L; };
  const clip0 = (un, n) => un && un.act && (un.act[n] || (n === 'attack' && (un.act.atk || un.act.attack_1)) || (n === 'hurt' && un.act.hit));
  const clip = (un, n, s) => (s && s.cl && un && un.act && un.act[s.cl[n]]) || clip0(un, n);   /* r3.483.0：o.cl＝動作名對照（外傳頭目圖集 sku_idle 等） */
  function hurt(s, d, src) { if (s.hp <= 0 || s.off || s.tkInv > G.t) return; if (s.tkSh > G.t) d *= 0.6;   /* 閃身無敵 */   /* 天下爭霸・加盾 */ if (s._fol && G.CHEAT && G.CHEAT.on.god) d = Math.min(d, 1);   /* 同行的人：測試頁「不扣血」 */ s.hp -= d; s.fl = 6; if (s.onHurt) try { s.onHurt(s, d); } catch (x) {}
    if (s.hp <= 0) { if (s.onDown) { s.hp = 1; try { s.onDown(s); } catch (x) {} } else if (s.mortal) { s.hp = 0; s.st = 'dead'; s.t = 0; } else { s.hp = 1; s.ret = 1; } } else if (!s.mortal && !s.onDown && s.hp < s.hpMax * 0.25) s.ret = 1;   /* r3.801.0：onDown＝沒血時交給呼叫端（363 守結界：退回結界裡） */
    if (s.st !== 'atk' && s.st !== 'dead' && !(s.name && s.name !== '士兵' && s.hp > s.hpMax * 0.3)) { s.st = 'hurt'; s.t = 0; } }   /* 有名字的盟友：血多時被打只閃一下、不中斷動作 */
  function step(s) { s.t++; if (s.fl > 0) s.fl--; const un = unit(s.u); if (s.st === 'dead') return; const k = HH() * SC.depth(s.y);
    if (s.air || s._kbT > G.t) { s.mv = 0; if (s.st === 'atk') { s.st = 'idle'; s.t = 0; } return; }   /* 被擊退／震飛 */
    if (s.kn > 0) { s.kn--; s.mv = 0; s.st = 'idle'; return; }   /* 攻寨：倒下跪著，等一下才退回本陣 */
    if (s.st === 'hurt') { if (s.t > 14) { s.st = 'idle'; s.t = 0; } return; }
    const nm = s.name && s.name !== '士兵'; if (nm && s.st === 'atk' && s.cd > 0) s.cd--;   /* 有名字的盟友：冷卻跟夥伴一樣從出手就開始算 */
    if (s.st === 'atk') { const c = clip(un, 'attack', s), dur = c ? Math.max(500, A.dur(c)) : 600, ms = s.t * TK * (s._asp || 1);
      if (!s.hit && ms >= dur * (s.rg ? 0.55 : 0.45)) { s.hit = 1; const e = s.tg; if (G.SFX && s.rg) G.SFX.ally9(s.x, s.y, 0, /gun|teppo/.test(s.u || '') ? 'e05' : 'e01', 1, s.u);
        if (!s.rg && G.TK && G.TK.LIVE && G.TK.LIVE.on) { const R = k * 1.9 * (1 + ((s.tks && s.tks.hx && s.tks.hx.genReach) || 0)), L = foes().filter(o => o.st !== 'dead' && o.hp > 0 && (o.x - s.x) * s.face > -k * 0.3 && (o.x - s.x) * s.face < R && Math.abs(o.y - s.y) < k * 0.75);   /* 天下爭霸：普攻照刀光的範圍（面向前方的扇面）打，不是只打鎖定的那一個 */
          for (const o of L) G.damageOni(o, (s._rk || 1) * (s.tkAtkB > G.t ? 1.25 : 1) * s.ak * (o.bb || o.boss ? 0.15 : 1), false, false, { party: { face: s.face, mally: 1, x: s.x, y: s.y, u: s.u }, atk: s.atkFn ? s.atkFn() : s.atk, crit: s.atkFn ? 0 : 5, critD: 150 });
          if (s.sw) { try { s.sw(s, L, k); } catch (x) {} } else if (L.length && s.hfx) { try { s.hfx(s, L[0], k); } catch (x) {} } else if (L.length && s.cmb && G.spawnFx) G.spawnFx(['weapon_cut_a', 'weapon_cut_b', 'weapon_thrust_a'][s._rq || 0], 0, L[0].x, L[0].y - k * 0.45, s.face, SC.depth(L[0].y) * (s._rq === 2 ? 1.5 : 1.15));   /* r3.824：天下爭霸武將普攻三段，每段有刀光 */ }
        else if (s.rg && s.hfx && s.hfx.fly && G.TK && G.TK.LIVE && G.TK.LIVE.on) { const ok = e && e.st !== 'dead' && e.hp > 0, tx = ok ? e : { x: s.x + s.face * k * 5, y: s.y }, rk = s._rk || 1; try { s.hfx(s, tx, k); } catch (x) {}   /* 天下爭霸遠程普攻：飛到才算傷害；沒有目標也打得出來 */
          if (ok) G.TK.KZ.later(s.hfx.fly, () => { if (e.st !== 'dead' && e.hp > 0) G.damageOni(e, 1.4 * rk * (s.tkAtkB > G.t ? 1.25 : 1) * s.ak * (e.bb || e.boss ? 0.15 : 1), false, false, { party: { face: s.face, mally: 1, x: s.x, y: s.y, u: s.u }, atk: s.atk, crit: 5, critD: 150 }); }); }
        else if (s.rg && !s.hfx && e && e.st !== 'dead' && e.hp > 0 && G.CAMP && G.CAMP.on && G.CAMP.arrow) G.CAMP.arrow(s, e, () => { if (e.st !== 'dead' && e.hp > 0) G.damageOni(e, 1.4 * s.ak * (e.bb || e.boss ? 0.15 : 1), false, false, { party: { face: s.face, mally: 1, x: s.x, y: s.y, u: s.u }, atk: s.atk, crit: 5, critD: 150 }); });   /* 攻寨：看得到箭，飛到才算 */
        else if (e && e.st !== 'dead' && e.hp > 0) {
          G.damageOni(e, (s.rg ? 1.4 : 1) * (s._rk || 1) * (s.tkAtkB > G.t ? 1.25 : 1) * s.ak * (e.bb || e.boss ? 0.15 : 1), false, false, { party: { face: s.face, mally: 1, x: s.x, y: s.y, u: s.u }, atk: s.atkFn ? s.atkFn() : s.atk, crit: s.atkFn ? 0 : 5, critD: 150 });
          if (s.hfx) { try { s.hfx(s, e, k); } catch (x) {} } else if (s.rg && G.spawnFx) G.spawnFx('feedback_hit_a', 0, e.x, e.y - k * 0.5, 1, SC.depth(e.y)); } }   /* r3.626.0：o.hfx＝自訂命中特效（外傳清怪 NPC） */
      if (ms >= dur) { s.st = 'idle'; s.t = 0; if (!nm) s.cd = (s.rg ? 110 : 60) + Math.random() * 40; } return; }   /* 有名字的盟友（劇情、隨行、協戰）出手間隔縮短 */
    if (s.cd > 0) s.cd--;
    if (s.tkCtl) { const c = s.tkCtl; if (c.k && s.cd <= 0) { c.k = null; let b = null, bd = 1e9; for (const e of foes()) { const d = Math.hypot(e.x - s.x, (e.y - s.y) * 1.4); if (d < bd) { bd = d; b = e; } }   /* 天下爭霸（431）：玩家操作——按鍵出手打最近的敵人，搖桿移動 */
        if (b && bd < k * (s.rg ? 6 : 2.2)) { s.tg = b; s.face = b.x >= s.x ? 1 : -1; } else s.tg = s.rg ? null : s.tg; const lv9 = !!(G.TK && G.TK.LIVE && G.TK.LIVE.on);   /* 按了就出手：附近有敵人轉過去，沒有就照面向揮 */
        if (!s.rg || s.tg || lv9) { if (s.rg && s.hfx && s.hfx.pre) try { s.hfx.pre(s); } catch (x) {} s.st = 'atk'; s.t = 0; s.hit = 0; s.mv = 0; s.cd = 18; if (s.cmb) { rot(s, un); if (s._rq < 2) s.cd = 8; } return; } }
      c.k = null; if (Math.hypot(c.vx, c.vy) > 0.15) { move(s, s.x + c.vx * 80, s.y + c.vy * 80, k, 0, 'me'); s.hx = s.x; s.hy = s.y; } else s.mv = 0; return; }
    /* 守軍：低血量退回原位回血 */
    if (s.off) { s.tg = null; move(s, s.hx, s.hy, k, 1); return; }   /* r3.801.0：退場（363）：走回結界裡待著，不參戰 */
    if (s.ret) { if (s.hp < s.hpMax && s.t % 60 === 0) s.hp = Math.min(s.hpMax, s.hp + s.hpMax * 0.03); if (s.hp >= s.hpMax * 0.7) s.ret = 0; else { move(s, s.hx, s.hy, k, 1); return; } }
    /* 找目標：守備範圍內最近 */
    if (!s.tg || s.tg.st === 'dead' || s.tg.hp <= 0 || s.t % 15 === 0) { let b = null, bd = 1e9; for (const e of foes()) { if (s.rg && G.CAMP && G.CAMP.on && G.CAMP.see && s.map === SC.id && !G.CAMP.see(s, e)) continue; if (Math.hypot(e.x - s.hx, (e.y - s.hy) * 1.4) > s.leash * (e.bb || e.boss ? 2.5 : 1)) continue;   /* r3.806.0：頭目站得遠，守備範圍放寬 */ const d = Math.hypot(e.x - s.x, (e.y - s.y) * 1.4) + (G.MALLY.bias ? G.MALLY.bias(s, e) : 0); if (d < bd) { bd = d; b = e; } } s.tg = b; }   /* bias：天下爭霸各武將分開找敵人（431） */
    let e = s.tg; if (!e) { move(s, s.hx, s.hy, k, 1); return; }
    if (G.TK && G.TK.SG && G.TK.SG.viaM) { const v = G.TK.SG.viaM(s, e); if (v && v.mp) { move(s, v.x, v.y, k); if (v.cross) v.cross(s); return; } if (v) e = s.tg = v; }
    if (G.CAMP && G.CAMP.on && s.map === SC.id) { const v = G.CAMP.via(s, e); if (v && v.mp) { move(s, v.x, v.y, k); return; } if (v) e = s.tg = v; }   /* 攻寨：牆擋住就走缺口，沒有缺口就打門 */   /* 天下爭霸攻城戰：牆擋住改走破口／雲梯、打牆、守牆內側 */
    const bx = G.bodyX ? G.bodyX(e) : k * 0.3, fr9 = !(G.TK && G.TK.LIVE && G.TK.LIVE.on) && !(G.CAMP && G.CAMP.on), reach = s.rg ? k * 4 : k * (fr9 ? 0.9 : 0.7) + bx,   /* 站位點在 0.5，命中判定放寬到 0.7（原本 0.55，小景深時站到定點也搆不到，就一直站著等） */ dx = e.x - s.x, dy = e.y - s.y, d = Math.hypot(dx, dy * 1.4);
    const fe = d < k * 2.5 ? dx || s.face : 0; if (fe) G.STAND.turn(s, fe);   /* 靠近敵人後一直看著敵人，不跟著挪位置轉來轉去 */
    const p9 = fr9 && !s.rg ? G.STAND.SPOT(s, e, k * 0.5 + bx) : null;
    if (d <= reach && (s.rg || Math.abs(dy) < Math.max(30, fr9 ? k * 0.45 : 0)) && !(p9 && s.cd > 12 && Math.hypot(p9[0] - s.x, p9[1] - s.y) > k * 0.3)) { s.mv = 0; if (s.cd <= 0) { G.STAND.turn(s, dx, 1); if (s.rg && s.hfx && s.hfx.pre) try { s.hfx.pre(s); } catch (x) {} s.st = 'atk'; s.t = 0; s.hit = 0; if (nm) { s.cd = (s.rg ? 60 : 42) + Math.random() * 10; rot(s, un); } } }   /* 夥伴普攻 40～60 格一次 */
    else if (p9) move(s, p9[0], p9[1], k, 0, fe); else move(s, e.x - Math.sign(dx || 1) * (s.rg ? k * 3 : k * 0.5 + bx), e.y + ((s.ph % 3) - 1) * 6, k, 0, fe);
    /* 被附近的敵人打 */
    if (!s.noTick && --s.hurtCd <= 0) { s.hurtCd = 90; const near = foes().filter(o => Math.hypot(o.x - s.x, (o.y - s.y) * 1.4) < k * 1.1); if (near.length) { const o = near[Math.floor(Math.random() * near.length)]; hurt(s, (o.atk || 10) * 0.7 * (0.85 + Math.random() * 0.3)); if ((o.elite || o.bb || o.boss) && G.knockAlly) G.knockAlly(s, o.x, o.y, o.bb || o.boss ? 1.4 : 1.0, 0); } } }
  /* 有名字的盟友：普攻輪流用 atk1→atk2→atk3（圖集有才用；o.hfx 自己換招的不動），第三段傷害 ×1.6 */
  const RQ = ['atk1', 'atk2', 'atk3'];
  function rot(s, un) { if (s.cmb && un && un.act) { const L = s.cmb.filter(n => un.act[n]); s._rq = ((s._rq === undefined ? -1 : s._rq) + 1) % 3; if (L.length) s.cl = Object.assign({}, s.cl || {}, { attack: L[s._rq % L.length] }); s._asp = L.length >= 3 ? 1 : [1, 1.3, 0.8][s._rq]; if (s.tkN) { const c9 = clip(un, 'attack', s), d9 = c9 ? Math.max(500, A.dur(c9)) : 600; s._asp = Math.max(0.8, Math.min(2.4, d9 / ((s.rg ? [30, 28, 40] : [26, 24, 36])[s._rq] * TK))); }   /* 天下爭霸：三段普攻照企劃的節奏（輕、輕、重），不受原圖動作長短影響 */ s._rk = s._rq === 2 ? 1.6 : 1; if (s._rq < 2) s.cd = 14; return; }   /* r3.824：天下爭霸武將：普攻三段（招式表的普攻動作輪流；只有一段的用不同快慢），前兩段接得快、第三段 ×1.6 */
    if (s.hfx || !s.cl || !un || !un.act) return; const L = RQ.filter(k => un.act[k]); if (L.length < 2) return; s._rq = ((s._rq || 0) + 1) % L.length; s.cl = Object.assign({}, s.cl, { attack: L[s._rq] }); s._rk = L[s._rq] === 'atk3' ? 1.6 : 1; }
  /* 走去某一點：攻寨時目的地在牆的另一邊，先走到缺口再過去（原本只有找到敵人才會繞，沒敵人就直直撞牆、卡在門口） */
  /* soft＝跟著隊伍、走回原位：步態同 20（不會走一下停一下）；追敵人、玩家操作照舊 */
  /* fe＝已經在看敵人，走位時不改方向；'me'＝玩家操作，馬上轉 */
  function move(s, tx, ty, k, soft, fe) { if (G.CAMP && G.CAMP.on && s.map === SC.id && G.CAMP.way) { const w = G.CAMP.way(s, tx); if (w) { tx = w[0]; ty = w[1]; } } const dx = tx - s.x, dy = ty - s.y, d = Math.hypot(dx, dy); if (soft ? !G.AMB.gait(s, d, 6, k * 0.35, 24) : d < 6) { s.mv = 0; return; } const sp = (soft ? Math.min(d, 2.4 + Math.max(0, Math.min(1, (d - k * 1.5) / k)), Math.max(0.5, d * 0.08)) : d > k * 3 ? 3.4 : 2.4) * SC.depth(s.y);
    s.wm = (s.wm || 0) + TK * G.AMB.pace(sp, k); s._wt = G.t; if (soft && d < 1) { s.mv = 1; return; } const   /* 原 1.6（主角跑 3.1、夥伴 2.4）：平常跟夥伴一樣快，離太遠追上主角 */ nx = s.x + dx / d * sp, ny = s.y + dy / d * sp * 0.7;
    const B9 = (x, y) => SC.walkable(x, y) && !G.STAND.block(s.x, s.y, x, y); if (B9(nx, ny)) { s.x = nx; s.y = ny; } else if (B9(nx, s.y)) s.x = nx; else { const u = sp * 0.8, a = Math.sign(dy) || 1; if (SC.walkable(s.x, s.y + a * u)) s.y += a * u; else if (SC.walkable(s.x, s.y - a * u)) s.y -= a * u; }   /* 前面擋住：貼著邊滑過去 */ if (fe === 'me' ? dx : !fe && (!soft || Math.abs(dx) > 6)) G.STAND.turn(s, dx, fe === 'me'); s.mv = 1; }
  function draw(s) { const inSc = G.SZSTORY && G.SZSTORY.scene && G.SZSTORY.scene(); if (s.scHide && inSc) return;   /* r3.801.0：scHide＝劇情演出時一律不畫（守結界的盟友，劇情另有站位） */ if (s.szHide) { if (inSc) return; s.szHide = 0; }   /* r3.800.0：終章劇情演出中被打飛／退場的同伴先不畫，劇情結束再出現 */ const un = unit(s.u); if (!un) return; const X = un.act, sd = SC.depth(s.y);
    const I = clip(un, 'idle', s) || X.idle, c = s._fo ? I || X.walk : s.kn > 0 ? X.kneel || X.death || X.down || clip(un, 'hurt', s) || I : s.st === 'dead' ? (X.death || clip(un, 'hurt', s) || I) : s.st === 'atk' ? clip(un, 'attack', s) || I : s.st === 'hurt' ? clip(un, 'hurt', s) || I : s.mv ? clip(un, 'walk', s) || X.walk || X.run || I : I || X.walk;
    const az = s.air ? s.air.z : 0, koN = s._fo || s.kn > 0 || s.st === 'dead', kq = G.KOP(s, !!s.air && !koN, s.st === 'hurt' ? s.t : 99), ko = koN ? (s._koD = 0, null) : s.air ? ['hurt', kq] : G.KOD(s) || (g => g === null ? null : ['hurt', g])(kq !== null ? kq : s.kbv ? G.KOG(s, Math.abs(s.kbv.x) + Math.abs(s.kbv.y), G.t - s._kb0, 10) : null), kf = ko && (ko[0] === 'hurt' ? (r => r && A.frameAt(r, ko[1] * A.dur(r), A.dur(r)))(clip(un, 'hurt', s)) : G.KOR(un, ko, '')), lf = !!kf && ko[0] !== 'hurt' && G.KOR.fl;   /* 被打飛：跟主角、妖怪同一套（03 G.KOP／KOD） */
    if (!c) return; const fr = kf || s.kn > 0 ? kf || A.frameAt(Object.assign({}, c, { loop: false }), Math.min(50 - s.kn, s.kn, 25) / 25 * Math.max(1, A.dur(c) - 1)) : A.frameAt(c, s.st !== 'atk' && s.st !== 'hurt' && s.st !== 'dead' && s.mv && G.t - s._wt < 3 ? s.wm + s.ph : s.st === 'idle' || s.mv ? G.t * TK + s.ph : s.t * TK * (s.st === 'atk' ? (s._asp || 1) : 1)); const ref = un.refH || un.vm || un.refE || 140;
    const al = s._fo ? Math.max(0, 1 - s.t / 24) : s.st === 'dead' ? Math.max(0, 1 - s.t / 60) : s.off && !s._cu ? 0.55 : s.fi !== undefined ? Math.min(1, Math.max(0, (G.t - s.fi) / 20)) : 1; let sc = HH() * sd * s.hk * (un.ratio && !un.refH ? un.ratio : 1) / ref * (c.k || 1);
    if (s.fitH) { if (!s._ih) { const ic = I || c; let h = 0; for (const q of ic.f) h = Math.max(h, q[3] * (q[8] || 1)); s._ih = h || 100; } sc = HH() * sd * s.fitH / s._ih; }   /* r3.483.0：fitH＝照待機實際人形高度定身高 */
    const W = c.wp === undefined ? (c.wp = X['whip_' + Object.keys(X).find(k => X[k] === c)] || null) : c.wp, wi = W ? c.f.indexOf(fr) : -1, wf = wi >= 0 && W.f[wi], yy = s.y - az, fl = (s.face * s.nat < 0) !== lf;   /* 亞瑟的鞭子是另一層圖：依每格的前後畫在身體前面或後面 */
    G.TILT(s, az, HH() * sd * s.hk, () => { if (wf && !W.front[wi]) A.draw(un, wf, s.x, yy, sc, fl, al); A.draw(un, fr, s.x, yy, sc, fl, al); if (wf && W.front[wi]) A.draw(un, wf, s.x, yy, sc, fl, al); });
    if (s.tag && s.st !== 'dead') { const w = 34 * sd, y = (s._top === undefined ? s.y - HH() * 1.1 * sd : s._top) - 8 * sd, ctx = G.ctx; G.NTAG(s, s.name, { z: 10, col: s.off ? '#b8b0a0' : '#F2E6CC', dy: -4 * sd });   /* r3.801.0：tag＝頭上名字＋血條（守結界的盟友） */
      ctx.save(); ctx.globalAlpha = s.off ? 0.6 : 1; ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(s.x - w / 2, y, w, 4); ctx.fillStyle = s.off ? '#7a7466' : s.hp < s.hpMax * 0.3 ? '#e0705a' : '#8fd38f'; ctx.fillRect(s.x - w / 2, y, w * Math.max(0, s.hp / s.hpMax), 4); ctx.restore(); }
    else if (s.st !== 'dead' && s.hp < s.hpMax) { const w = 26 * sd, y = s.y - HH() * 1.2 * sd * s.hk, ctx = G.ctx; ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(s.x - w / 2, y, w, 3); const rs = s.off && s._cu; ctx.fillStyle = s.ret || rs ? '#e0b060' : '#8fd38f'; ctx.fillRect(s.x - w / 2, y, w * Math.max(0, rs ? Math.min(1, (s.rt || 0) / 900) : s.hp / s.hpMax), 3); }   /* 攻寨退回本陣休息的人：黃條＝還要休息多久 */ }
  /* ---------- 會打的居民（r3.888.0）：守關的士兵、北歐站崗的兵 ----------
   * 居民身上有 war（{ hpK, atkK, rg 遠距, leash }）的：附近有妖怪就從他站的地方上前打；附近沒有妖怪了，從打完的地方變回居民，接著走。全程同一個人，位置不跳。
   * rally(o)＝這張圖會打的人一起上（守關事件），o.keep() 成立時不回去 */
  const engage = (n, o) => { const w = Object.assign({}, n.war === 1 ? null : n.war, o), un = A.get(n.u); if (G.AMB.endConv) G.AMB.endConv(n);
    const s = spawn({ map: SC.id, u: n.u, x: n.x, y: n.y, lv: w.lv || Math.max((SC.def && SC.def.lv) || 1, G.RPG.d().lv || 1), hpK: (w.hpK || 0.8) * (o && n.war.lead || 1), atkK: w.atkK || 1, rg: !!w.rg, leash: w.leash || HH() * 7, face: n.face, name: n.many ? '士兵' : n.name, hk: n.r || 1, cl: w.cl || (un && un.act && !un.act.attack && un.act.atk1 ? { attack: 'atk1' } : null) });
    s.hm = n; s.keep = w.keep; s.calm = 0; s.cd = 10; n._wr = s; n.st = 'idle'; n._lw = 0; n.run = 0; n.x = -9999; for (const m of (G.HUB && G.HUB.marks) || []) if (m.n === n) m.x = -9999; return s; };
  const goBack = s => { const n = s.hm, i = L.indexOf(s); if (!n) return leave(s); n._wr = null; if (!G.AMB.list.includes(n)) { s.hm = null; return leave(s); } if (i >= 0) L.splice(i, 1); n.x = s.x; n.y = s.y; n.face = s.face; n.alpha = n._fa = 1; n.st = 'idle'; n.t = 40 + Math.random() * 60; for (const m of (G.HUB && G.HUB.marks) || []) if (m.n === n) [m.x, m.y] = G.AMB.at(n); };
  const canWar = n => n.war && !n._wr && n.x > -900 && n.un && !(n.alpha < 0.5) && !n._call && !n.follow && !n.march && !n._qsKeep && !n.evOff && !n.hide && !n.chat && !n.sit;
  const rally = o => G.AMB.list.filter(canWar).map(n => engage(n, o)), home = n => { if (n._wr) { const s = n._wr; n._wr = null; s.hm = null; leave(s); } };
  function guard() { if (G.t % 10 || !G.AMB || !G.AMB.list || SC.trans || (G.TK && G.TK.LIVE && G.TK.LIVE.on)) return; const W = G.AMB.list.some(n => n.war); if (!W) return; const F9 = foes(), near = (o, r) => F9.some(e => Math.hypot(e.x - o.x, (e.y - o.y) * 1.4) < r);
    if (F9.length && !G.AMB.still()) for (const n of G.AMB.list) if (canWar(n) && near(n, HH() * 6)) engage(n);
    for (const s of L.slice()) if ((s.hm || s.keep) && s.map === SC.id) { s.calm = s.st === 'atk' || near(s, HH() * 7.5) || (s.keep && s.keep()) ? 0 : s.calm + 1; if (s.calm > 3 && s.st !== 'dead') goBack(s); } }
  const fs0 = G.fxStep; G.fxStep = function () { fs0(); try { guard(); } catch (x) { console.warn('guard', x); } for (let i = L.length - 1; i >= 0; i--) { const s = L[i]; if (s.map !== SC.id || (s.st === 'dead' && s.t > (s._fo ? 24 : 60))) { if (s.map !== SC.id || s.st === 'dead') L.splice(i, 1); continue; } if (s.st === 'dead') { s.t++; continue; } step(s); } };
  (function hk() { const O = G.OCC; if (!O || !O.add) return G.WAIT(hk, 80); const oa = O.add.bind(O);
    O.add = function (Ls) { oa(Ls); for (const n of G.NPC) if (n.name && n.x > -900 && !n.evOff && !n.hide && !(n.alpha < 0.3)) seen(n.name, n); for (const s of L) if (s.name && s.name !== '士兵' && s.map === SC.id && s.st !== 'dead' && !s.szHide) seen(s.name, s);
      for (const s of L) if (s.map === SC.id) Ls.push({ y: s.y, oc: { ma: s, fn: () => G.NTOP(s, () => draw(s)) } }); }; })();
  G.MALLY = { spawn, hurt, take, leave, rally, home, list: L, clear: map => { for (let i = L.length - 1; i >= 0; i--) if (!map || L[i].map === map) L.splice(i, 1); }, on: map => L.some(s => s.map === (map || SC.id) && s.st !== 'dead') };
}));

/* ■ 286_support_hit
 * 說明    : ・可被打的支援：友軍頭目（妖怪村支援頭目、命運女神、劇情友軍頭目：26_boss allyStart 的 allyU 單位）、英靈降臨的 3 名英靈（257 G.EINS）。
 *           ・選目標：一般戰鬥（49 PY.targetOf）、合戰（93 pick）、丘陵合戰（235 target）——支援比原本的目標近、而且還有出手名額，就改打支援。
 *             名額照 285（支援算「其他」：近戰 2、遠程 1）。
 *           ・受傷：敵人攻擊 ×（1 − 30%）。英靈戰士第一次被打時給血量＝主角最大生命 60%，打倒就提早消失；
 *             友軍頭目血量用頭目引擎原本的（主角生命 ×3 × hpk），打倒就提前結束支援（跳提示）。
 * 依賴    : 26_boss（allyEnd）、257_eqskill（G.EINS）、49_party（targetOf／hurt）、285_slots（G.SLOT）、03_actors（T 判斷含 G.SUPT）
 */
G.MOD(2680, '286_support_hit', (function () {
  'use strict';
  const WR = new WeakMap();
  const isAB = n => n && n.allyU && n.hp > 0 && n.enc && !n.enc.done && G.BOSS && G.BOSS.allies && G.BOSS.allies.includes(n.enc);
  function wrap(o) { let w = WR.get(o); if (w) return w;
    w = { sup: 1, u: o, r: 16, get x() { return o.x; }, get y() { return o.y; }, get st() { return o.hp > 0 ? 'ok' : 'down'; }, alive: () => o.hp > 0 && (o._ein ? o.life > 0 : isAB(o)), hurt: (d, e) => hurt(o, d, e) };
    WR.set(o, w); return w; }
  function hurt(o, d, e) { if (!(o.hp > 0)) return false; if (o._ein && o.hpMax === undefined) o.hp = o.hpMax = Math.round((G.H.hpMax || 200) * 0.6);
    const v = Math.max(1, Math.round(d * 0.7 * (0.9 + Math.random() * 0.2))); o.hp -= v; o.flash = 8; G.NUMS.push({ x: o.x, y: o.y - G.HERO_H * 1.1 * G.SC.depth(o.y), v, t: 0, c: '#ff9a7a' });
    if (o.hp <= 0) { o.hp = 0; if (o._ein) { o.life = 0; G.UI.toast('英靈戰士倒下了'); } else if (o.enc && G.BOSS.allyEnd) { const n = o.enc.name || '支援'; G.BOSS.allyEnd(o.enc); G.UI.toast(n + ' 撐不住，退下了'); } }
    return true; }
  G.SUPT = function () { const L = []; for (const n of G.NPC || []) if (isAB(n)) L.push(wrap(n)); for (const u of G.EINS || []) { if (u.life > 0) { if (u.hpMax === undefined) u.hp = u.hpMax = Math.round((G.H.hpMax || 200) * 0.6); if (u.hp > 0) L.push(wrap(u)); } } return L; };
  const d2 = G.FN.dist14;
  G.SUPT.near = function (e, than, R) { let b = null, bd = Math.min(than, R || 1e9); for (const w of G.SUPT()) { const d = d2(w, e); if (d < bd && (!G.SLOT || G.SLOT.free(e, w))) { bd = d; b = w; } } return b; };
  /* 一般戰鬥：PY.targetOf 外掛＋PY.hurt 接到支援 */
  (function hk() { const PY = G.PARTY; if (!PY || !PY.targetOf || !PY.hurt) return G.WAIT(hk, 80); const t0 = PY.targetOf, h0 = PY.hurt;
    PY.targetOf = function (e) { const t = PY.list.length || (G.DECOY && G.DECOY()) ? t0.apply(this, arguments) : G.H; if (!e || e.bb || e.boss) return t; const w = G.SUPT.near(e, d2(t, e) * 0.9, 300); return w || t; };
    PY.hurt = function (P, atk, sx, src) { if (P && P.sup) return P.hurt(atk, src); return h0.apply(this, arguments); }; })();
}));
