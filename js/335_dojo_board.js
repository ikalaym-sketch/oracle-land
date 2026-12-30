/* ==========================================================================
 * 檔案    : js/335_dojo_board.js
 * 版本    : r3.875.0  (2026-12-31)　所有地圖屋簷滴水、室內不再下雨；攻寨守軍看到人就動；道場升段改成只看任務（新增 8 件）、第一次見面重做、劍豪來訪有事做；稱呼修正；怪物分配、第 5 章鬼王加大；河岸町小路
 * 舊版    : r3.858.0  (2026-12-28)　第 11 章照新順序（分藥、送亡魂、小雪失蹤、後山遺物、下黃泉）；漲潮重做、避潮台用得到；奪回兩岸城改 8 波；潮汐祭重做；同一張圖一次只打一件；說話與打鬥的人原地交接、同一人不再站兩個；普攻漏傷害補回；轉生後外傳不再直接開
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.827.0  (2026-12-22)　劇情模式水墨介面：對話框、選單、店舖、圖鑑、合戰面板；城內縮放移動修正；百鬼夜行兩隻快妖會停下喘氣
 * 舊版    : r3.752.0  (2026-12-14)　稽古掛札：每張委託抽一套劇情（委託人、接下、到現場、頭目台詞、結尾），怪改成分波、最後一波帶名牌頭目，只算委託生的怪
 * 舊版    : r3.748.0  (2026-12-14)　赤糸威大鎧反彈改紅光回擊、測試頁重整 8 頁、素材總表＋14 張素材圖、任務頁頁籤合併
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
  const say = (who, text) => ({ who, text }), act = fn => ({ do: fn }), DM = 'T_dojo', AT = [470, 300];
  const N = { katada: '堅田', onizuka: '鬼塚', chizuru: '千鶴', shinpachi: '新八' }, DIS = Object.keys(N);
  const TN = { kill: '同行討伐', ronin: '驅逐浪人', spar: '指導稽古', elite: '精英討伐', kengo: '討伐令' };
  const rnd = a => a[Math.floor(Math.random() * a.length)];
  const BD = () => { const o = DJ.st(); return o.bd || (o.bd = { gen: 0, offer: [] }); };
  const nm = id => (G.D.scenes[id] && G.D.scenes[id].name) || id;

  function pool() { const P = Math.min(12, HUB.cur ? HUB.cur() : 1), seen = G.SAVE.data.seen || {}, out = [];
    for (const id of ['W_R01_03', 'W_R01_04']) if (seen[id] || P > 1) out.push(id);
    for (let c = 2; c <= P; c++) for (const id of ((G.WORLD.chapters || {})[c] || [])) { const d = G.D.scenes[id]; if (d && !d.boss && !d.safe && !d.dungeon && seen[id]) out.push(id); }
    return out.filter(id => G.D.scenes[id]); }
  /* r3.752.0：每張委託從同類的幾套劇情裡抽一套（委託人、接下、到現場、頭目、結尾）；怪改成分波，最後一波帶名牌頭目。台詞依 DOJO_QUEST_SCRIPT_v3 第三節 */
  const TPL = {
    kill: [{ c: '農夫', o: ['田裡每晚都被妖怪踩爛……今年的收成要沒了。', '@我去！蒼真也來！'], a: '就是那邊的林子！牠們天一暗就出來。', b: '踩田的妖頭', e: '今年的米，分你們一袋！' },
      { c: '樵夫', o: ['山上砍柴的路，被妖怪佔了。', '@柴燒不了，冬天會冷死人的。'], a: '斧頭還插在那棵樹上……我是逃回來的。', b: '山道之主', e: '斧頭拿回來了！謝謝！' },
      { c: '茶屋老闆娘', o: ['客人都不敢走這條路了……', '@茶屋的糰子很好吃，不能讓它倒！'], a: '牠們就在橋那頭，一群一群的。', b: '街道的禍首', e: '糰子，免費！想吃多少都行！' },
      { c: '巡邏的捕快', o: ['人手不夠，奉行所想借道場的人。', '@這是道場的面子。'], a: '我守這邊，你們往前推。', b: '妖群之首', e: '回去我會跟奉行說，玄武館靠得住。' },
      { c: '小孩', o: ['妖怪把我的狗嚇跑了……', '@……好，我們去找。'], a: '牠叫小白！白白的，很好認！', b: '追狗的妖怪', e: '（一隻白狗衝過來）小白！小白！謝謝大哥哥！' }],
    ronin: [{ c: '旅籠老闆', o: ['浪人住了不付錢，還打傷了掌櫃。'], b: '付錢？刀就是我的錢。', e: '這下總算能做生意了。' },
      { c: '村長', o: ['一群浪人說要「保護」村子，每個月收米。'], b: '沒有我們，妖怪早就把村子吃了。', e: '……今年的米，留給村裡人吃。' },
      { c: '渡船頭', o: ['浪人佔了渡口，過河要收三倍的錢。'], b: '河是大家的，船是我的。', e: '渡錢恢復原價！' },
      { c: '小道場的館主', o: ['他們來我們道場踢館，把匾額拿走了……'], b: '匾額？拿去當柴燒了。', e: '（匾額找回來了）……謝謝。玄武館的恩，記住了。' }],
    elite: [{ c: '獵戶', o: ['有一頭大傢伙，獵犬都不敢靠近。'], b: '（低吼。周圍的妖怪都退開了。）', e: '這麼大一頭……你們真的是木刀道場的？' },
      { c: '神社的巫女', o: ['結界外有一隻很強的妖怪在徘徊。'], b: '……人類的劍士？有趣。', e: '結界穩了。請收下這張符。' },
      { c: '商隊領隊', o: ['商隊被一隻妖怪擋了三天了。'], b: '（撞翻貨車衝了出來！）', e: '三天的貨，總算能送出去了！' },
      { c: '瞭望台的哨兵', o: ['哨兵看見一隻帶頭的大妖，在聚集同伴。'], b: '（仰天長嚎，召來同伴！）', e: '群首倒了，其他的都散了！' }],
    spar: { katada: ['看看你最近有沒有偷懶。', '……很好。但不准驕傲。'], onizuka: ['今天我一定贏！', '再一場！再一場就好！'], chizuru: ['不准放水。', '……下次我會贏。'], shinpachi: ['蒼、蒼真哥，請多指教！', '我又學到一招了！'] } };
  const WV = { kill: [7, 7], ronin: [6, 7], elite: [7] };   /* 每波數量（最後一波含頭目） */
  const tpl = o => { const L = TPL[o.t]; if (!Array.isArray(L)) return null; if (o.v === undefined || !L[o.v]) { o.v = Math.floor(Math.random() * L.length); G.SAVE.markDirty(); } return L[o.v]; };
  const sayL = (o, t) => t[0] === '@' ? say(N[o.who] || '弟子', t.slice(1)) : say(tpl(o).c, t);
  function make() { const b = BD(), P = pool(); b.gen++; b.offer = [];
    const kinds = ['kill', 'ronin', 'spar', 'elite'].sort(() => Math.random() - 0.5).slice(0, 3);
    kinds.forEach((t, i) => { const P1 = P.filter(m => !b.offer.some(o => o.map === m)), map = t === 'spar' ? DM : rnd(P1.length ? P1 : P.length ? P : ['W_R01_03']),   /* 三張不抽同一張圖 */ lv = Math.max(1, (G.D.scenes[map] || {}).lv || 1), L = TPL[t];
      b.offer.push({ id: b.gen + '_' + i, t, map, lv, who: rnd(DIS), n: WV[t] ? WV[t].reduce((a, c) => a + c, 0) : 1, v: Array.isArray(L) ? Math.floor(Math.random() * L.length) : 0, k: 0, acc: 0, done: 0 }); });
    const EK = DJ.kengoPool ? DJ.kengoPool() : [];   /* 339：敵方劍豪討伐令，35% 換掉一張 */
    if (EK.length && Math.random() < 0.35) { const o = b.offer[b.offer.length - 1]; o.t = 'kengo'; o.who = rnd(EK); const P2 = P.filter(m => !b.offer.some(x => x !== o && x.map === m)); o.map = rnd(P2.length ? P2 : P.length ? P : ['W_R01_03']); o.lv = Math.max(1, (G.D.scenes[o.map] || {}).lv || 1); o.n = 1; }
    G.SAVE.markDirty(); }
  const ensure = () => { const b = BD(); if (!b.offer.length || b.offer.every(o => o.done)) make(); for (const o of b.offer) if (WV[o.t] && !o.done) { const n = WV[o.t].reduce((p, c) => p + c, 0); if (o.n !== n) { o.n = n; o.k = Math.min(o.k, n - 1); G.SAVE.markDirty(); } } return b; };   /* 舊存檔的委託換成新的波數 */
  const desc = o => { const T = tpl(o), cl = T ? T.c + '的委託：' : ''; return o.t === 'kengo' ? '敵方劍豪「' + (G.KENGO && G.KENGO.NAME[o.who] || o.who) + '」：到「' + nm(o.map) + '」單挑，或在下一場合戰打倒他'
    : o.t === 'kill' ? cl + '和' + N[o.who] + '到「' + nm(o.map) + '」打退妖怪' : o.t === 'ronin' ? cl + '到「' + nm(o.map) + '」趕走浪人一群' : o.t === 'spar' ? '在道場跟' + N[o.who] + '切磋並打贏' : cl + '到「' + nm(o.map) + '」打倒出沒的精英'; };
  const act0 = () => ensure().offer.filter(o => o.acc && !o.done);

  /* ---------- 報酬、進度 ---------- */
  function reward(o) { const d = R.d(), lv = Math.max(o.lv, Math.min(d.lv || 1, o.lv + 6)), k = o.t === 'kengo' ? 24 : o.t === 'elite' ? 16 : o.t === 'ronin' ? 14 : o.t === 'spar' ? 8 : 10 + o.n * 0.4;
    const exp = Math.round((10 + lv * 6) * k), gold = Math.round((20 + lv * 8) * (k / 3)), jade = o.t === 'kengo' ? 4 : o.t === 'ronin' || o.t === 'elite' ? 2 : 1;
    R.gainExp(exp); d.gold = (d.gold || 0) + gold; d.mats = d.mats || {}; d.mats.jade = (d.mats.jade || 0) + jade; G.SAVE.markDirty();
    return '經驗 +' + exp + '　錢 +' + gold + '　妖玉 +' + jade; }
  function done(o) { o.done = 1; o.k = o.n; HUB.marks = (HUB.marks || []).filter(m => m.djb !== o.id); G.UI.banner('稽古掛札完成　' + TN[o.t], reward(o));
    const T = tpl(o); if (T && T.e && o.map === SC.id) G.STORY.later(50, () => G.DLG.start([say(T.c, T.e)]));
    const b = BD(); if (b.offer.every(x => x.done)) { make(); G.STORY.later(120, () => G.UI.toast('稽古掛札換上了新的三張')); } G.SAVE.markDirty(); }
  const wEnd = o => { const W = WV[o.t] || [o.n]; let a = 0; for (let i = 0; i < W.length; i++) { a += W[i]; if (o.k < a) return [i, a]; } return [W.length - 1, a]; };
  function prog(o) { o.k++; G.SAVE.markDirty(); if (o.k >= o.n) return done(o); G.UI.toast(TN[o.t] + '　' + o.k + '／' + o.n);
    const W = WV[o.t]; if (W && W.length > 1 && o.k === W[0]) G.STORY.later(50, () => { if (SC.id === o.map && !o.done) wave(o); }); }
  { const k0 = R.onKill.bind(R); R.onKill = function (e) { k0(e); if (!e || e.qid || e.train || e._dj) return; for (const o of act0()) if (e.djb === o.id) prog(o); }; }   /* r3.752.0：只算委託生出來的怪 */
  G.QST && G.QST.extra && G.QST.extra.push(() => act0().map(o => ({ kind: '稽古掛札', title: TN[o.t], text: desc(o) + (o.t === 'kill' || o.t === 'ronin' || o.t === 'elite' ? '（' + o.k + '／' + o.n + '）' : ''), map: o.t === 'spar' ? DM : o.map })));   /* r3.743.0：接下的掛札列進任務頁 */
  DJ.onSpar = k => { for (const o of act0()) if (o.t === 'spar' && o.who === k) { done(o); if (TPL.spar[k]) G.STORY.later(60, () => G.DLG.start([say(N[k], TPL.spar[k][1])])); } };
  DJ.sparLine = k => { const o = act0().find(x => x.t === 'spar' && x.who === k); return o && TPL.spar[k] ? TPL.spar[k] : null; };
  DJ.bdBuddy = () => { const o = act0().find(x => x.t === 'kill' && x.map === SC.id); return o ? o.who : null; };
  const PEND = [];
  function accept(o) { const T = tpl(o), L = o.t === 'spar' ? [say(N[o.who], (TPL.spar[o.who] || ['請多指教。'])[0])] : T ? T.o.map(t => sayL(o, t)) : []; return L; }

  /* ---------- 目標地圖：分波生怪（第一次到現場先播一句） ---------- */
  const spawned = {};
  DJ.bdKengoWin = id => { for (const o of act0()) if (o.t === 'kengo' && o.who === id) done(o); };
  DJ.bdKengoWant = () => { const o = act0().find(x => x.t === 'kengo'); return o ? o.who : null; };
  function wave(o) { if (G.t - (o._wt || -9999) < 240) return; o._wt = G.t; const [wi, end] = wEnd(o), W = WV[o.t] || [o.n], last = wi === W.length - 1, n = end - o.k, T = tpl(o) || {}, c = (SC.def.nodes && SC.def.nodes.center) || [SC.def.w / 2, SC.def.h * 0.6], lv = Math.max(o.lv, (R.d().lv || 1) - 2);
    const types = o.t === 'ronin' ? ['nobushi', 'bushi', 'yaribushi'] : null, bossN = o.t === 'ronin' ? '浪人頭' : o.t === 'elite' ? '精英' : T.b || '妖群之首';
    const go = () => { if (SC.id !== o.map || o.done) return; for (let i = 0; i < n; i++) { const a = i / Math.max(1, n) * 6.283, e = G.spawnOni(c[0] + Math.cos(a) * 160, c[1] + Math.sin(a) * 60, 20 + i * 12, lv, types ? types[i % 3] : undefined); if (!e) continue; e.djb = o.id;
        if (last && i === 0) { e.hp = e.hpMax = Math.round(e.hpMax * 4); e.atk = Math.round(e.atk * 1.4); e.ratio *= 1.25; e.elite = bossN; e.name = bossN; } }
      G.UI.banner(last ? bossN : o.t === 'ronin' ? '踢館浪人' : '妖怪來了', '稽古掛札・' + TN[o.t]);
      if (last && (o.t === 'ronin' || o.t === 'elite') && T.b) G.STORY.later(30, () => G.DLG.start([say(bossN, T.b)])); };
    if (types && G.QST && G.QST.load) G.QST.load(types).then(go, go); else G.STORY.later(20, go); }
  const turn = o => !G.TURN || G.TURN('djb:' + o.id, { pr: () => 4, alive: () => !!o.acc && !o.done && BD().offer.includes(o) });   /* 同一張圖的打鬥排隊（53 TURN） */
  function setup() { for (const o of act0()) { if (o.t === 'kengo' && o.map === SC.id && spawned[o.id] !== SC.id && G.KENGO && !G.KENGO.on && G.mode === 'play' && !G.DLG.active()) { if (!turn(o)) continue; spawned[o.id] = SC.id;
        G.STORY.later(60, () => { if (SC.id === o.map && !G.KENGO.on) G.KENGO.start(o.who, { di: 2, open: G.KENGO.RE[o.who], onWin: () => { if (G.KENGO.won) G.KENGO.won(o.who); DJ.win(o.who, 2); done(o); } }); }); continue; }
      if (o.map !== SC.id || !WV[o.t] || spawned[o.id] === SC.id || G.DLG.active() || !turn(o)) continue; spawned[o.id] = SC.id;
      const T = tpl(o); if (!o.ar && T && T.a) { o.ar = 1; G.SAVE.markDirty(); G.DLG.start([say(T.c, T.a)], () => G.STORY.later(20, () => wave(o))); } else wave(o); } }
  function mark() { if (SC.id !== DM || !DJ.st().on || DJ.st().r < 0) return; HUB.marks = (HUB.marks || []).filter(m => m.id !== 'djbd');
    HUB.marks.push({ id: 'djbd', x: AT[0], y: AT[1], label: '稽古掛札', kind: 'look', main: false, _obj: 1, run: open }); }
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en0(id); for (const k in spawned) delete spawned[k]; G.STORY.later(50, () => { mark(); setup(); }); };   /* 換圖就清掉「已生過」，再進來會補這一波剩下的 */
  /* 卡關保險：委託地圖上沒有委託生的怪超過 3 秒，就把這一波剩下的補回來 */
  let idle = 0;
  { const s0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { s0(); if (G.t % 60 === 0) { if (SC.id === DM && !(HUB.marks || []).some(m => m.id === 'djbd')) mark(); if (G.mode === 'play' && !SC.trans) setup(); }
      if (G.mode !== 'play' || G.DLG.active() || SC.trans) return; const o = act0().find(x => WV[x.t] && x.map === SC.id && spawned[x.id] === SC.id); if (!o) { idle = 0; return; }
      if (G.E.some(e => e.djb === o.id && e.st !== 'dead' && e.hp > 0)) { idle = 0; return; } if (++idle < 180) return; idle = 0; wave(o); }; }

  /* ---------- 看板：r3.827.0 改水墨頁（438 IP.board），跟兩岸城委託同一種畫面 ---------- */
  const est = o => { const d = R.d(), lv = Math.max(o.lv, Math.min(d.lv || 1, o.lv + 6)), k = o.t === 'kengo' ? 24 : o.t === 'elite' ? 16 : o.t === 'ronin' ? 14 : o.t === 'spar' ? 8 : 10 + o.n * 0.4;
    return { exp: Math.round((10 + lv * 6) * k), gold: Math.round((20 + lv * 8) * (k / 3)), jade: o.t === 'kengo' ? 4 : o.t === 'ronin' || o.t === 'elite' ? 2 : 1 }; };
  function open() { ensure(); const IP = G.INKP, C = IP.C;
    IP.board({ title: '稽古掛札', host: 'dj_gensai', head: '今天的掛札', stat: () => ['完成', BD().offer.filter(o => o.done).length + '／' + BD().offer.length], note: () => '三張都完成就換新',
      onClose: () => { if (PEND.length) { const L = [].concat(...PEND.splice(0).map(accept)); if (L.length) G.STORY.later(5, () => G.DLG.start(L)); } },   /* r3.752.0：關掉看板後才播接下委託的對話 */
      tabs: [{ t: '掛札', items: () => ensure().offer.map(o => { const r = est(o), busy = o.acc && !o.done, cnt = o.k + '／' + o.n; return { id: o.id, n: TN[o.t], map: o.map, seal: o.done ? '完成' : busy ? '進行中' : null, tag: o.done ? '完成' : busy ? cnt : '', tagc: o.done ? C.up : C.red, text: desc(o),
        rows: [['地點', nm(o.map)]].concat(o.t === 'kill' || o.t === 'spar' ? [[o.t === 'spar' ? '對手' : '同行', N[o.who]]] : [], [['等級', 'Lv ' + o.lv], ['經驗', String(r.exp)], ['錢・妖玉', r.gold + '・' + r.jade]]),
        btns: [o.done || busy ? { t: o.done ? '已完成' : '進行中　' + cnt, k: 'off', f: null } : { t: '接下', f: () => { o.acc = 1; G.SAVE.markDirty(); G.UI.toast('接下：' + TN[o.t]); spawned[o.id] = null; PEND.push(o); if (o.map === SC.id) setup(); } }] }; }) }] }); }
  DJ.board = { BD, make, open, act: act0 };

  /* ---------- 測試頁 ---------- */
  (function hkT() { const I = G.ID; if (!I || !I.page || !I.page._dj3) return setTimeout(hkT, 500); if (I.page._dj4) return; const p0 = I.page; I.page = function (k, u, btn) { const r = p0.apply(this, arguments); if (k !== 'dojo') return r;
    try { u.grid([['稽古掛札：換新 3 張', () => { make(); G.UI.toast('稽古掛札已換新'); }], ['稽古掛札：全部完成', () => { for (const o of ensure().offer.slice()) if (!o.done) { o.acc = 1; done(o); } }]], u.cols, ([n, f], bx, by, bw) => btn(bx, by, bw, u.RH, n, f)); } catch (x) {}
    return r; }; I.page._dj4 = 1; I.page._dj3 = 1; I.page._dj2 = 1; I.page._dj = 1; })();
})();
