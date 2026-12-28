/* ============================================================
 * 檔名    : 190_defend.js
 * Version : r3.860.0  (2026-12-29)　第 1 章新鏡頭（遠近自然縮放，走路、劇情、頭目戰同一套）；78 張地圖改好懂的名字，台詞、任務、天下爭霸據點一起改；章末由小雪帶你一起回神社、直接接後山封印檢查；披肩、古錢當場說
 * 舊版    : r3.858.0  (2026-12-28)　第 11 章照新順序（分藥、送亡魂、小雪失蹤、後山遺物、下黃泉）；漲潮重做、避潮台用得到；奪回兩岸城改 8 波；潮汐祭重做；同一張圖一次只打一件；說話與打鬥的人原地交接、同一人不再站兩個；普攻漏傷害補回；轉生後外傳不再直接開
 * 舊版    : r3.847.0  (2026-12-26)　第 5 批任務改版：第 3、7、10、11、12 章的玩法與台詞；演出撞圖改排隊；城中一日不會卡住；水妖會搶竹筒
 * 舊版    : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
 * 舊版    : r3.828.0  (2026-12-22)　劇情模式水墨：頭目血條全部統一（本傳、外傳、終章、野外頭目、劍豪、龍篇），任務條、提示字、路人說話泡泡換新；修正外傳與終章頭目血條誤用多隻頭目的小字版；窄螢幕血條不再被小地圖蓋住
 * 舊版    : r3.307.1  (2026-12-01)　修：防守戰中離開地圖後，到哪都不能對話
 * 內容    : ・G.DEF.start(o)：守護目標（有血條的角色）＋限時防守（東西兩側連續出兵）
 *             o = { map, title, sub, guards:[{u,name,x,y}], from:[[x,y]...], types:[...], secs, every, cap, elite:{t,name,at}, onWin, onFail }
 *             敵人優先打最近的守護目標；主角擋在面前時改打主角。任一目標倒下＝失敗。時間到＝勝利。
 *             開戰時其他 NPC 先離場（暫存），結束後放回；地圖暫時解除安全區，結束後還原。
 *           ・G.DEF.allies(list)：友軍士兵（自動找最近的敵人砍），G.DEF.clearAllies()。
 *           ・G.DEF.raid(n, why)：道摩軍搶玉——先搶追回的玉，沒有就搶守住的玉；被奪達門檻時魔化只往上鎖。
 *           ・任務：c10_def（妖怪村告急，排在 c10_m3 之前）、c11_def（神社的難民，排在 hw7 之前，戰後文也讀懂「伏脈」）。
 * 存檔    : flags.def_c10、flags.def_c11（'win'／'lose'）、flags.jw[c].raid、flags.jwMajin（只往上）。
 * 依賴    : 53_quest、157_hubwar（G.HW.startFight）、173_jewels（G.JW）、185_evfix（G.DECOY／PARTY.targetOf 掛勾方式）、AMB。
 * ============================================================ */
(function () {
  'use strict';
  const Q = G.QST, SC = G.SC, F = () => G.SAVE.data.flags; if (!Q || !SC) return;
  const say = (who, text) => ({ who, text }), nar = t => say('', t), HK = y => G.HERO_H * SC.depth(y), deadE = e => !e || e.st === 'dead' || e.hp <= 0;
  const D = { on: null, allies: [], stash: [] };
  /* ---------- NPC 離場／回場 ---------- */
  const keep = n => n._def || n._jw || n.objd || n.portal || n.valve || n.deco || n._dec;
  /* r3.306.5：離場期間，名牌／任務記號／對話點也一起收起（原本人不見了，名牌還在、還能對話），各種泡泡也不冒 */
  function quiet() { const H = G.HUB, on = !!D.hid; if (H && H.marks) for (const m of H.marks) {
      if (on && !m._dh) { m._dh = 1; m._dh0 = !!m.hide; m.hide = 1; } else if (!on && m._dh) { m.hide = m._dh0 || undefined; delete m._dh; delete m._dh0; } }
    if (G.QST && G.QST.marks) for (const m of G.QST.marks) { if (on && !m._dh) { m._dh = 1; m._dh0 = !!m.hide; m.hide = 1; } else if (!on && m._dh) { m.hide = m._dh0 || undefined; delete m._dh; delete m._dh0; } }
    if (on) { if (G.UI && G.UI.near && (G.UI.near.amb || (H && H.marks.includes(G.UI.near)))) G.UI.near = null; if (G.AMB) G.AMB.bubs = []; if (G.NPCLIFE) { G.NPCLIFE.cur = null; G.NPCLIFE.bub = null; } } }
  G.DEF_HID = () => !!D.hid;
  (function hkQ() { if (!G.STORY || !G.STORY.step) return setTimeout(hkQ, 60); const st0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st0(); if (D.hid) quiet(); }; })();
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
  (function hkS() { if (!G.STORY || !G.STORY.step) return setTimeout(hkS, 60); const s0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { s0(); try { tick(); stepAllies(); } catch (x) { console.warn('def', x); } }; })();
  /* 畫面：目標頭上的血條＋上方總覽 */
  (function hkW() { if (!G.drawWorld || !SC.toScreen) return setTimeout(hkW, 60); const dw0 = G.drawWorld; G.drawWorld = function () { const r = dw0.apply(this, arguments); const o = D.on; if (!o || SC.id !== o.map) return r;
      const c = G.ctx, Z = SC.view().Z; c.save();
      const SU = G.SUMI, FS = G.FS(), lo = SU.low() + (G.UI.ban ? 60 : 34) * FS, up = [], bb = G.UI.bossBar(), nr = lo < 96 * FS, bL = nr ? bb.x : 150 * FS, bR = nr ? bb.x + bb.w : G.LW - 20 - Math.min(236, G.LW * .27);   /* 收到上緣時可以放的左右範圍：讓開狀態列、夥伴列、小地圖 */
      const gc = (g, x, y, w, R) => SU.card(x - w / 2, y - 22 * FS, w, { n: g.name, ns: 12, v: R, col: g.fl > 0 ? '#FFF0D0' : R > 0.3 ? '#7FD36B' : null });
      for (const g of o.G) { const k = HK(g.y), p = SC.toScreen(g.x, g.y - k * 1.6, g.y), w = Math.max(76, k * 1.0 * Z), R = g.hp / g.hpM;
        if (p.y + k * 1.6 * Z > 90 && p.y < lo) up.push([g, p.x, w, R]); else gc(g, p.x, p.y, w, R); }
      if (up.length) { up.sort((a, b) => a[1] - b[1]); const n = up.length, w = Math.min(up[0][2], (bR - bL - 30 * (n - 1)) / n); up.forEach((q, i) => { q[1] = Math.max(i ? up[i - 1][1] + w + 30 : bL + w / 2, q[1]); }); for (let i = n - 1, mx = bR - w / 2; i >= 0; i--) { up[i][1] = Math.min(mx, up[i][1]); mx = up[i][1] - w - 30; }   /* 人在畫面裡、血條卻超出上緣：往下收成一排，互不重疊 */
        for (const q of up) gc(q[0], q[1], lo, w, q[3]); SU.pad(lo + 18 * FS); }
      const left = Math.max(0, Math.ceil((o.T - o.t) / 60)), mm = Math.floor(left / 60), ss = ('0' + (left % 60)).slice(-2);
      D.hud = o.title + '　剩下 ' + mm + ':' + ss; c.restore(); return r; }; })();
  (function hkU() { if (!G.UI || !G.UI.draw) return setTimeout(hkU, 60); const u0 = G.UI.draw; G.UI.draw = function () { const r = u0.apply(this, arguments); if (D.on && SC.id === D.on.map && D.hud && G.mode === 'play' && !G.DLG.active()) G.SUMI.note(D.hud); return r; }; })();
  const ob0 = G.STORY.objective && G.STORY.objective.bind(G.STORY); if (ob0) G.STORY.objective = function () { const o = D.on; if (!G._mainOnly && o && SC.id === o.map) return o.title + '　守住' + o.G.map(g => g.name).join('、'); return ob0(); };
  (function hkE() { if (!G.STORY || !G.STORY.onEnter) return setTimeout(hkE, 60); const en0 = G.STORY.onEnter; G.STORY.onEnter = function () { if (D.on) { D.on = null; resafe(); D.stash = []; } if (D.amList) { D.amList = null; } if (D.hid) { D.hid = 0; quiet(); }   /* r3.307.1：防守中離開地圖（或重新開局），收起名牌的狀態沒解除 → 之後到哪都不能對話 */ D.allies = []; D.manual = 0; return en0.apply(this, arguments); }; })();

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
  function vilFight(q, done) { const intro = [nar('（妖怪村的鐘被敲響。住進村裡的頭目，都被道摩軍引去了別處。）'),
      say('河童長老', '東邊、西邊都有人來了！玉在礦坑那裡，河童和狐狸守著！'), say('doma', '（站在村口）交出拿回去的玉。這回，不跟你們商量。'),
      say('xue', '你以前會先說理由的。'), say('doma', '理由，說了三百年。沒有人聽。'), nar('（道摩轉身離開，留下他的軍隊。）')];
    const go = () => G.DEF.start({ map: 'T_yokai', title: '守住礦坑前的玉', sub: '撐過三分鐘，別讓河童和狐狸倒下', secs: 180, every: 150, cap: 10, dmg: 2,
      guards: [{ u: 'n_t_kappa_mentor', name: '河童', x: 960, y: 375 }, { u: 'n_t_fox_elder', name: '狐狸', x: 1090, y: 380 }],   /* 村子上方的礦坑口前 */
      from: [[200, 660], [1040, 690], [160, 600], [1060, 620]], types: ['ashigun', 'yaribushi', 'ashiyumi', 'akaoni', 'shikome'], elite: { t: 'yaribushi', name: '道摩軍的組頭', at: 5400 },
      onWin: () => { F().def_c10 = 'win'; G.SAVE.markDirty(); G.DLG.start([say('狐族使者', '守住了……可是那個人，剛才連看都沒看我們一眼。'),
        say('河童長老', '（盯著道摩離開的方向）那是……以前救我的那個人嗎……'), say('河童長老', '不是的……不是的……')], done); },
      onFail: () => { const got = raid(2, '妖怪村被道摩軍攻破，搶走了'); F().def_c10 = 'lose'; G.SAVE.markDirty();
        G.DLG.start([nar('（黑紙鶴叼著' + (got.length ? got.map(jn).join('、') : '玉') + '飛走了。）'), say('河童長老', '他把玉吞了……三百年前，他連一滴河水都不肯多拿……'), say('shiro', '……他越吞，越不像他。')],
          () => { G.UI.banner('被奪走了：' + (got.length ? got.map(jn).join('、') : '—'), '被奪 ' + G.JW.count().stolen + '／' + G.JW.TH); done(); }); } });
    if (F().def_c10_in) return whenFree(go); whenFree(() => G.DLG.start(intro, () => { F().def_c10_in = 1; G.SAVE.markDirty(); go(); })); }
  Q.add({ id: 'c10_def', ch: 10, main: true, after: 'c10_m1', title: '妖怪村告急', desc: '道摩軍攻向妖怪村，要搶走已經拿回的玉。', reward: { exp: 440, gold: 320 },
    need: () => !Q.isDone('c10_m3'), steps: [{ t: 'fn', map: 'T_yokai', text: '回妖怪村，守住礦坑前的玉', run: vilFight }] });
  if (Q.by.c10_m3) Q.by.c10_m3.after = ['c10_m2', 'c10_def'];

  /* ---------- 第 11 章　神社的難民 ---------- */
  function shrineFight(q, done0) { const done = () => { done0(); if (G.QSTAGE && G.QSTAGE.decoRe) G.STORY.later(2, () => G.QSTAGE.decoRe('hub_shrine')); }, intro = [nar('（神社前，躲在這裡的難民被道摩軍圍住。其他人先退進拜殿。）'), say('神社士兵', '這裡交給我們！巫女大人，退後！'),
      say('doma', '（站在鳥居外）讓開。立約殿就快準備好了。'), say('xue', '伊邪那美說過，可以分擔——'), say('doma', '三百年來，沒有人肯。')];
    const after = [nar('（文也抱著舊冊，從拜殿裡走出來。）'), say('fumiya', '我讀懂了。「伏脈」，是地脈。'),
      say('fumiya', '你們想想，玉放在哪裡？河底、鳥居、雷原、爐底……全是地脈經過的地方。'), say('fumiya', '玉留在那裡三百年，都沒事。一離開，地方就亂了。'),
      say('fumiya', '古約一開始就寫了——「求諸伏脈，庶幾長闔」。只是三百年來，沒有人讀懂。'), say('xue', '那道摩照那張假紙去做呢？'),
      say('fumiya', '把十二顆聚到一個人身上……那不是關門，是開門。寫那張紙的人，想要的就是開門。'), say('soma', '他信的是假的。'), say('xue', '那就去告訴他。用真的古約。')];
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
      G.HW.startFight({ map: 'hub_shrine', title: '守住神社的難民', sub: '別讓道摩軍衝進帳篷', guard: { x: 780, y: 575, r: M.gen ? 88 : 130, name: '避難所' }, from: sides.map(k => FROM[k]), onWave: wave,
        waves: [{ t: ['ashigun', 'yaribushi'], n: 5 }, { t: ['ashiyumi', 'akaoni', 'yaribushi'], n: 6 }, { t: ['ashigun', 'shikome'], n: 5, elite: '道摩軍的組頭', eliteT: 'yaribushi', eliteSub: '道摩親自點的兵' }],
        onWin: () => { end(); F().def_c11 = 'win'; G.SAVE.markDirty(); G.DLG.start([say('xue', '在鳥居外跟我道歉的那個人……去哪裡了？'), say('shiro', '他還在裡面。只是越來越小聲了。'), ...after], done); },
        onFail: () => { end(); const got = raid(1, '道摩軍衝進神社，從祭壇搶走了'); F().def_c11 = 'lose'; G.SAVE.markDirty();
          G.DLG.start([nar('（祭壇上的' + (got.length ? jn(got[0]) : '玉') + '被黑紙鶴叼走了。）'), say('xue', '他連神社都……'), ...after],
            () => { G.UI.banner('被奪走了：' + (got.length ? jn(got[0]) : '—'), '被奪 ' + G.JW.count().stolen + '／' + G.JW.TH); done(); }); } }); }); };
    if (F().def_c11_in) return whenFree(go); whenFree(() => G.DLG.start(intro, () => { F().def_c11_in = 1; G.SAVE.markDirty(); go(); })); }
  Q.add({ id: 'c11_def', ch: 11, main: true, after: 'c11_after', title: '神社的難民', desc: '道摩軍攻向躲在神社的難民。', reward: { exp: 600, gold: 420 },
    need: () => !Q.isDone('hw7'), steps: [{ t: 'fn', map: 'hub_shrine', text: '回神社，守住避難的人', run: shrineFight }] });
  if (Q.by.hw7) Q.by.hw7.after = 'c11_def';
  G.DEF._run = { vilFight, shrineFight };
})();
