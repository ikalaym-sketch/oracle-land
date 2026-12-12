/* ==========================================================================
 * 檔案    : js/335_dojo_board.js
 * 版本    : r3.729.0  (2026-12-13)　稽古掛札移到新本館名札牆下
 * 舊版    : r3.707.0  (2026-12-12)　討伐令（敵方劍豪）：35% 換掉一張；到指定地圖單挑，或在合戰打倒他也算
 * 舊版    : r3.704.0  (2026-12-12)　新增：道場「稽古掛札」——可重複的道場委託
 * 說明    : 一、位置：玄武館本館，名札牆下（地上標記「稽古掛札」）。入門後開放。
 *           二、規則：一次掛 3 張，接幾張都可以；3 張都完成後自動換新的 3 張（不看時間）。
 *           三、種類：
 *               ・同行討伐：隨機一位弟子跟你到某張圖，打倒 N 隻妖怪（弟子跟著打，用 334 的同行者）。
 *               ・驅逐浪人：到某張圖，會出現浪人一群＋浪人頭，全部打倒。
 *               ・指導稽古：在道場跟指定弟子切磋並打贏。
 *               ・精英討伐：到某張圖，會出現一隻強化精英。
 *           四、地圖：只挑已走過、可戰鬥的章節地圖（同城裡告示牌的規則）；等級＝地圖等級。
 *           五、報酬：經驗、錢、妖玉（浪人／精英多一顆）。
 * 存檔    : rpg.dojo.bd = { gen, offer:[{ id, t, map, n, k, who, lv, acc, done }] }
 * 依賴    : 332_dojo、333_dojo_map（切磋 DJ.onSpar）、334_dojo_quest（同行者 DJ.bdBuddy）、52_hub（marks）、07_rpg（onKill）
 * ========================================================================== */
'use strict';
(function () {
  const DJ = G.DOJO, SC = G.SC, H = G.H, HUB = G.HUB, R = G.RPG; if (!DJ || !HUB || !R) return;
  const say = (who, text) => ({ who, text }), act = fn => ({ do: fn }), DM = 'T_dojo', AT = [985, 318];
  const N = { katada: '堅田', onizuka: '鬼塚', chizuru: '千鶴', shinpachi: '新八' }, DIS = Object.keys(N);
  const TN = { kill: '同行討伐', ronin: '驅逐浪人', spar: '指導稽古', elite: '精英討伐', kengo: '討伐令' };
  const rnd = a => a[Math.floor(Math.random() * a.length)];
  const BD = () => { const o = DJ.st(); return o.bd || (o.bd = { gen: 0, offer: [] }); };
  const nm = id => (G.D.scenes[id] && G.D.scenes[id].name) || id;

  function pool() { const P = Math.min(12, HUB.cur ? HUB.cur() : 1), seen = G.SAVE.data.seen || {}, out = [];
    for (const id of ['W_R01_03', 'W_R01_04']) if (seen[id] || P > 1) out.push(id);
    for (let c = 2; c <= P; c++) for (const id of ((G.WORLD.chapters || {})[c] || [])) { const d = G.D.scenes[id]; if (d && !d.boss && !d.safe && !d.dungeon && seen[id]) out.push(id); }
    return out.filter(id => G.D.scenes[id]); }
  function make() { const b = BD(), P = pool(); b.gen++; b.offer = [];
    const kinds = ['kill', 'ronin', 'spar', 'elite'].sort(() => Math.random() - 0.5).slice(0, 3);
    kinds.forEach((t, i) => { const map = t === 'spar' ? DM : rnd(P.length ? P : ['W_R01_03']), lv = Math.max(1, (G.D.scenes[map] || {}).lv || 1);
      b.offer.push({ id: b.gen + '_' + i, t, map, lv, who: rnd(DIS), n: t === 'kill' ? 8 + Math.floor(Math.random() * 5) : t === 'ronin' ? 6 : 1, k: 0, acc: 0, done: 0 }); });
    const EK = DJ.kengoPool ? DJ.kengoPool() : [];   /* 339：敵方劍豪討伐令，35% 換掉一張 */
    if (EK.length && Math.random() < 0.35) { const o = b.offer[b.offer.length - 1]; o.t = 'kengo'; o.who = rnd(EK); o.map = rnd(P.length ? P : ['W_R01_03']); o.lv = Math.max(1, (G.D.scenes[o.map] || {}).lv || 1); o.n = 1; }
    G.SAVE.markDirty(); }
  const ensure = () => { const b = BD(); if (!b.offer.length || b.offer.every(o => o.done)) make(); return b; };
  const desc = o => o.t === 'kengo' ? '敵方劍豪「' + (G.KENGO && G.KENGO.NAME[o.who] || o.who) + '」：到「' + nm(o.map) + '」單挑，或在下一場合戰打倒他' : o.t === 'kill' ? '和' + N[o.who] + '到「' + nm(o.map) + '」打倒妖怪 ' + o.n + ' 隻'
    : o.t === 'ronin' ? '到「' + nm(o.map) + '」趕走浪人一群（含浪人頭）' : o.t === 'spar' ? '在道場跟' + N[o.who] + '切磋並打贏' : '到「' + nm(o.map) + '」打倒出沒的精英';
  const act0 = () => BD().offer.filter(o => o.acc && !o.done);

  /* ---------- 報酬、進度 ---------- */
  function reward(o) { const d = R.d(), lv = Math.max(o.lv, Math.min(d.lv || 1, o.lv + 6)), k = o.t === 'kengo' ? 24 : o.t === 'elite' ? 16 : o.t === 'ronin' ? 14 : o.t === 'spar' ? 8 : 10 + o.n * 0.4;
    const exp = Math.round((10 + lv * 6) * k), gold = Math.round((20 + lv * 8) * (k / 3)), jade = o.t === 'kengo' ? 4 : o.t === 'ronin' || o.t === 'elite' ? 2 : 1;
    R.gainExp(exp); d.gold = (d.gold || 0) + gold; d.mats = d.mats || {}; d.mats.jade = (d.mats.jade || 0) + jade; G.SAVE.markDirty();
    return '經驗 +' + exp + '　錢 +' + gold + '　妖玉 +' + jade; }
  function done(o) { o.done = 1; o.k = o.n; HUB.marks = (HUB.marks || []).filter(m => m.djb !== o.id); G.UI.banner('稽古掛札完成　' + TN[o.t], reward(o));
    const b = BD(); if (b.offer.every(x => x.done)) { make(); G.STORY.later(120, () => G.UI.toast('稽古掛札換上了新的三張')); } G.SAVE.markDirty(); }
  function prog(o) { o.k++; G.SAVE.markDirty(); if (o.k >= o.n) done(o); else G.UI.toast(TN[o.t] + '　' + o.k + '／' + o.n); }
  { const k0 = R.onKill.bind(R); R.onKill = function (e) { k0(e); if (!e || e.qid || e.train || e._dj) return;
      for (const o of act0()) { if (e.djb === o.id) prog(o); else if (o.t === 'kill' && SC.id === o.map && !e.djb) prog(o); } }; }
  DJ.onSpar = k => { for (const o of act0()) if (o.t === 'spar' && o.who === k) done(o); };
  DJ.bdBuddy = () => { const o = act0().find(x => x.t === 'kill' && x.map === SC.id); return o ? o.who : null; };

  /* ---------- 目標地圖：浪人、精英 ---------- */
  const spawned = {};
  DJ.bdKengoWin = id => { for (const o of act0()) if (o.t === 'kengo' && o.who === id) done(o); };
  DJ.bdKengoWant = () => { const o = act0().find(x => x.t === 'kengo'); return o ? o.who : null; };
  function setup() { for (const o of act0()) { if (o.t === 'kengo' && o.map === SC.id && spawned[o.id] !== SC.id && G.KENGO && !G.KENGO.on && G.mode === 'play' && !G.DLG.active()) { spawned[o.id] = SC.id;
        G.STORY.later(60, () => { if (SC.id === o.map && !G.KENGO.on) G.KENGO.start(o.who, { di: 2, open: G.KENGO.RE[o.who], onWin: () => { if (G.KENGO.won) G.KENGO.won(o.who); DJ.win(o.who, 2); done(o); } }); }); continue; }
      if (o.map !== SC.id || (o.t !== 'ronin' && o.t !== 'elite') || spawned[o.id] === SC.id) continue; spawned[o.id] = SC.id;
      const c = (SC.def.nodes && SC.def.nodes.center) || [SC.def.w / 2, SC.def.h * 0.6], n = o.n - o.k, lv = Math.max(o.lv, (R.d().lv || 1) - 2);
      const types = o.t === 'ronin' ? ['nobushi', 'bushi', 'yaribushi'] : null;
      const go = () => { if (SC.id !== o.map) return; for (let i = 0; i < n; i++) { const a = i / Math.max(1, n) * 6.283, e = G.spawnOni(c[0] + Math.cos(a) * 140, c[1] + Math.sin(a) * 50, 20 + i * 12, lv, types ? types[i % 3] : undefined); if (!e) continue; e.djb = o.id;
          if ((o.t === 'elite' || (o.t === 'ronin' && i === 0 && o.k === 0))) { e.hp = e.hpMax = Math.round(e.hpMax * 4); e.atk = Math.round(e.atk * 1.4); e.ratio *= 1.15; e.elite = o.t === 'ronin' ? '浪人頭' : '精英'; e.name = e.elite; } }
        G.UI.banner(o.t === 'ronin' ? '踢館浪人' : '精英出沒', '稽古掛札・' + TN[o.t]); };
      if (types && G.QST && G.QST.load) G.QST.load(types).then(go, go); else G.STORY.later(60, go); } }
  function mark() { if (SC.id !== DM || !DJ.st().on || DJ.st().r < 0) return; HUB.marks = (HUB.marks || []).filter(m => m.id !== 'djbd');
    HUB.marks.push({ id: 'djbd', x: AT[0], y: AT[1], label: '稽古掛札', kind: 'look', main: false, run: open }); }
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en0(id); for (const k in spawned) delete spawned[k]; G.STORY.later(50, () => { mark(); setup(); }); };   /* 換圖就清掉「已生過」，再進來會補剩下的 */
  /* 任務系統重建記號時會清掉非任務記號以外的東西？——每 60 格補一次 */
  /* 同行討伐：地圖上沒有活著的妖怪超過 3 秒，就補 4 隻（有的地圖劇情結束後不自動生怪，避免卡住） */
  let idle = 0;
  { const s0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { s0(); if (G.t % 60 === 0) { if (SC.id === DM && !(HUB.marks || []).some(m => m.id === 'djbd')) mark(); if (G.mode === 'play' && !SC.trans) setup(); }
      if (G.mode !== 'play' || G.DLG.active() || SC.trans) return; const o = act0().find(x => x.t === 'kill' && x.map === SC.id); if (!o) { idle = 0; return; }
      if (G.E.some(e => !e.ally && e.st !== 'dead' && e.hp > 0)) { idle = 0; return; } if (++idle < 180) return; idle = 0;
      const n = Math.min(4, o.n - o.k), lv = Math.max(o.lv, (R.d().lv || 1) - 2); for (let i = 0; i < n; i++) { for (let t = 0; t < 30; t++) { const x = 120 + Math.random() * (SC.def.w - 240), y = SC.y0 + Math.random() * (SC.y1 - SC.y0);
          if (SC.walkable(x, y) && Math.hypot(x - H.x, y - H.y) > 260) { G.spawnOni(x, y, 30 + i * 40, lv); break; } } } }; }

  /* ---------- 看板（對話選單） ---------- */
  function open() { const b = ensure(), L = b.offer.map((o, i) => { const tag = o.done ? '【完成】' : o.acc ? '【進行中 ' + (o.t === 'kill' || o.t === 'ronin' ? o.k + '／' + o.n : '') + '】' : '【接下】';
      return { label: tag + TN[o.t] + '：' + desc(o), then: o.done || o.acc ? [act(() => G.STORY.later(1, open))] : [act(() => { o.acc = 1; G.SAVE.markDirty(); G.UI.toast('接下：' + TN[o.t]); spawned[o.id] = null; if (o.map === SC.id) setup(); G.STORY.later(1, open); })] }; });
    L.push({ label: '關上', then: [] });
    G.DLG.start([say('', '（牆上掛著三張木札。三張都完成，就會換上新的。）'), { choice: L }]); }
  DJ.board = { BD, make, open, act: act0 };

  /* ---------- 測試頁 ---------- */
  (function hkT() { const I = G.ID; if (!I || !I.page || !I.page._dj3) return setTimeout(hkT, 500); if (I.page._dj4) return; const p0 = I.page; I.page = function (k, u, btn) { const r = p0.apply(this, arguments); if (k !== 'tools') return r;
    try { u.grid([['稽古掛札：換新 3 張', () => { make(); G.UI.toast('稽古掛札已換新'); }], ['稽古掛札：全部完成', () => { for (const o of ensure().offer.slice()) if (!o.done) { o.acc = 1; done(o); } }]], u.cols, ([n, f], bx, by, bw) => btn(bx, by, bw, u.RH, n, f)); } catch (x) {}
    return r; }; I.page._dj4 = 1; I.page._dj3 = 1; I.page._dj2 = 1; I.page._dj = 1; })();
})();
