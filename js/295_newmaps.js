/* ==========================================================================
 * 檔案    : js/295_newmaps.js
 * 版本    : r3.501.0  (2026-12-06)　開場（城裡還沒談完）河岸町先不開
 * 舊版    : r3.500.0  (2026-12-06)　新增：兩岸城・河岸町（T_kawagishi）、雪見社跡（T_yukimi，道摩三百年的居所）
 * 說明    : 【河岸町】舊版兩岸城圖。兩岸城城南直接走過去（左上道路進出）；兩岸城淪陷到奪回之間封路（城南照舊是路線告示）。
 *             支線完成後的城裡居民（after2）、各章兩岸城支線委託人搬到這裡；商店、主線人物留在兩岸城。
 *           【雪見社跡】舊版神社圖，在妖怪村東邊，修煉場在它的東邊。
 *             第 9 章「谷底的道摩」完成前：往東的路被濃霧蓋住（妖怪村東邊、修煉場西邊都不開）；
 *               村長（天狗長者）＝「東邊的深谷」說明＋「我要過去看看」→ 送到山道：巨杉霧嶺 → 赤壁雲棧 → 修煉場；去過之後＝「送我去修煉場」。
 *             第 9 章之後回妖怪村：村長說濃霧散了 → 妖怪村東 ↔ 雪見社跡 ↔ 修煉場 直接走。
 *             支線「三百年的庵」（拜殿、偏殿、廊橋、石門）；結局後依道摩的下場有不同的東西；
 *             雪的歸來＋道滿與封務眾的復興委託都完成 → 「移居雪見社」：雪、道滿、封務眾住進來。
 *           【修煉場】進場不再自動問難度，改找天狗長老：開始訓練／回妖怪村。
 * 資料    : a/walk_extra.json（兩張圖的可走遮罩＋遮擋物；由舊圖層算出：建築只擋落地那一截，屋頂後方可走、走到後面時建築半透明）
 * 旗標    : ykTrain（去過修煉場）、yk_fog（濃霧散了）、yk_seen（三百年的庵）、yk_moved（移居）、yk_crane、yk_note
 * 依賴    : 25_walk、48_occlude、58_forge（G.TRAIN）、143_yaff（chiefX）、65_maps（城南）、53_quest、194_ng2（n_yuki／n_doman）、200_hwrhide（封務眾站位）
 * ========================================================================== */
'use strict';
(function () {
  const Q = G.QST, SC = G.SC, F = () => G.SAVE.data.flags, DN = id => !!(Q && Q.isDone(id)), act = fn => ({ do: fn });
  const say = (who, text) => ({ who, text }), nar = t => say('', t), 蒼 = t => say('soma', t), 雪 = t => say('xue', t), 白 = t => say('shiro', t), 長 = t => say('tengu_elder', t);
  const KA = 'T_kawagishi', YK = 'T_yukimi';
  const kawaOpen = () => !(DN('hw1') && !DN('hw8')) && !(G.INTRO && G.INTRO.active && G.INTRO.active() && !F().introCity);   /* r3.501.0：開場城裡還沒談完前不開 */
  const fog = () => !!F().yk_fog;
  G.KAWA = { open: () => !!(G.D.scenes[KA] && kawaOpen()) };

  /* ============================ 場景註冊 ============================ */
  const SCN = {
    [KA]: { name: '潮綾兩岸城・河岸町', w: 1672, h: 941, outer: [[0, 0], [1672, 0], [1672, 941], [0, 941]], obstacles: [],
      nodes: { north_arrival: [152, 70], center: [1150, 300], plaza: [380, 560] }, start: [152, 70],
      portals: [{ id: 'north', to: 'hub_city', rect: [95, 0, 215, 22], arrival: [152, 70] }], meta: { ch: 0, region: 'wind', town: true, safe: true } },
    [YK]: { name: '雪見社跡', w: 1672, h: 941, outer: [[0, 0], [1672, 0], [1672, 941], [0, 941]], obstacles: [],
      nodes: { west_arrival: [70, 258], east_arrival: [1590, 352], hall: [800, 218], center: [800, 640] }, start: [70, 258],
      portals: [{ id: 'west', to: 'T_yokai', line: [[10, 215], [10, 300]], arrival: [70, 258] }, { id: 'east', to: 'D_TRAIN', line: [[1662, 300], [1662, 405]], arrival: [1590, 352] }],
      meta: { ch: 0, region: 'wind', town: true, safe: true } } };
  function decode(e) { const n = e.w * e.h, m = new Uint8Array(n); let i = 0, v = 0; for (const r of e.m.split(',')) { const L = parseInt(r, 36); if (v) m.fill(1, i, i + L); i += L; v ^= 1; } return m; }
  function reg(X) { const S = G.D.scenes, WD = G.WORLD, W = G.WALK;
    for (const id in SCN) { if (S[id]) continue; const d = Object.assign({}, SCN[id]), m = d.meta; delete d.meta; d.portals = d.portals.map(p => Object.assign({}, p)); S[id] = Object.assign(d, m); if (WD && WD.meta) WD.meta[id] = m;
      const e = X && X[id]; if (!e) continue;
      if (W && W.M) { const k = { w: e.w, h: e.h, s: e.s, m: decode(e), portals: {} }; k.d = W.dist(k.m, k.w, k.h); W.M[id] = k; W.apply(id); }
      if (G.OCC && G.OCC.D && e.occ) { G.OCC.D[id] = e.occ.map(o => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const P of o.p) for (const [x, y] of P) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return Object.assign(o, { x0, y0, x1, y1 }); }); } }
    relocate(); }
  const boot0 = G.ASSET.boot.bind(G.ASSET);
  G.ASSET.boot = () => boot0().then(r => fetch('a/walk_extra.json?v=' + G.VER).then(x => x.ok ? x.json() : null).catch(() => null).then(X => { try { reg(X); } catch (e) { console.warn('newmaps', e); } return r; }));

  /* ============================ 河岸町：居民與委託人搬過來 ============================ */
  const KEEP = /^(文也|冬馬|巡檢孫六|綾小路景綱|景綱|時雨|渡口・時雨|權六|鬼鍛冶權六)$/;
  const SPOT = [[330, 160], [450, 196], [330, 556], [432, 536], [300, 690], [44, 560], [550, 506], [1074, 218], [1180, 286], [1320, 300], [1470, 332], [972, 420], [1060, 560], [1230, 640], [1350, 652], [1560, 724]];
  let moved = 0;
  function relocate() { if (moved || !Q || !Q.L) return; moved = 1; let i = 0; const nx = () => SPOT[(i++) % SPOT.length].slice();
    for (const q of Q.L) { if (q.main || /^(hw|hwr|hwp|hwx|hwd)/.test(q.id)) continue;
      const a = q.after2 || q._a2; if (a && a.map === 'hub_city' && !KEEP.test(a.name || '')) { a.map = KA; a.at = nx(); }
      const g = q.giver; if (g && g.map === 'hub_city' && /^c\d+_s_/.test(q.id) && !KEEP.test(g.name || '')) { g.map = KA; g.at = nx(); delete g.dx; } } }
  /* 城南 ↔ 河岸町（走過去） */
  function cityPortal() { const d = G.D.scenes.hub_city; if (!d || !G.D.scenes[KA]) return; const P = d.portals = d.portals || [], has = P.find(p => p.id === 'south_kawa');
    if (kawaOpen() && !has) P.push({ id: 'south_kawa', to: KA, rect: [748, 900, 880, 941], arrival: [812, 858] }); else if (!kawaOpen() && has) d.portals = P.filter(p => p !== has); }

  /* ============================ 妖怪村東邊：濃霧、山道、修煉場 ============================ */
  let route = false;
  function setPortals(id, d0) { const S = G.D.scenes, d = d0 || S[id]; if (!d) return; const P = () => d.portals = d.portals || [];
    const put = o => { if (!P().some(p => p.id === o.id)) d.portals.push(o); }, del = fn => { d.portals = P().filter(p => !fn(p)); };
    if (id === 'T_yokai') { del(p => p.to === 'D_TRAIN' || p.to === YK); if (fog() && S[YK]) put({ id: 'east', to: YK, line: [[1648, 692], [1648, 744]], arrival: [1580, 718] }); }
    if (id === 'D_TRAIN') { del(p => p.to === 'T_yokai' || p.to === YK); if (fog() && S[YK]) { const b = d.start || [120, 480]; put({ id: 'west', to: YK, line: [[24, Math.max(0, b[1] - 60)], [24, b[1] + 60]], arrival: b }); } }
    if (id === 'Q_mountain_cedar') { del(p => /^rt_/.test(p.id)); if (route) { put({ id: 'rt_e', to: 'Q_mountain_redcliff', line: [[1650, 460], [1650, 600]], arrival: [1522, 530] }); put({ id: 'rt_w', to: 'T_yokai', rect: [0, 440, 30, 560], arrival: [150, 530] }); } }
    if (id === 'Q_mountain_redcliff') { del(p => /^rt_/.test(p.id)); if (route) { put({ id: 'rt_e', to: 'D_TRAIN', line: [[1650, 330], [1650, 470]], arrival: [1522, 400] }); put({ id: 'rt_w', to: 'Q_mountain_cedar', rect: [0, 330, 30, 470], arrival: [150, 400] }); } }
    if (id === 'hub_city' && !d0) cityPortal(); }
  const en0 = G.STORY.onEnter.bind(G.STORY);
  G.STORY.onEnter = function (id) { try { for (const k of ['T_yokai', 'D_TRAIN', 'Q_mountain_cedar', 'Q_mountain_redcliff', 'hub_city']) setPortals(k); } catch (e) {}
    const r = en0.apply(this, arguments);
    try { if (SC.def && SC.def !== G.D.scenes[id]) setPortals(id, SC.def); onEnter(id); } catch (e) { console.warn('newmaps enter', e); } return r; };
  function onEnter(id) {
    if (id === 'Q_mountain_cedar' && route) G.STORY.later(40, () => G.UI.banner('山道・往深谷', '一路往東走'));
    if (id === 'D_TRAIN') { if (route) { route = false; G.STORY.later(50, () => G.DLG.start([say('天狗長老', '喔？天狗長者讓你來的？……能從山道走下來，腳力不錯。'), say('天狗長老', '這裡是修行場。想練的時候，找我。回村子也找我。')])); }
      F().ykTrain = 1; G.SAVE.markDirty(); G.STORY.later(30, trainNpc); }
    if (id === 'T_yokai' && DN('c9_m3') && !fog()) G.STORY.later(110, () => { if (SC.id !== 'T_yokai' || G.DLG.active()) return; G.DLG.start([長('蒼真！你回來得正好。'), 長('東邊的濃霧……昨天夜裡，一下子全散了。'),
      長('霧後面那座老神社，看得清清楚楚。……像是有人終於放手了一樣。'), 長('往東走，就能直接到修行場。路上那座神社，你自己去看看吧。'), act(() => { F().yk_fog = 1; G.SAVE.markDirty(); setPortals('T_yokai'); setPortals('D_TRAIN'); G.UI.banner('濃霧散了', '妖怪村往東：雪見社跡 → 修煉場'); })]); });
    if (id === YK) G.STORY.later(45, yukimiCast); }
  /* 有些地圖進場後會換成另一份場景資料（探索圖）→ 每 0.3 秒確認目前這張的出口 */
  setInterval(() => { try { const id = SC.id; if (SC.trans || !SC.def || !['T_yokai', 'D_TRAIN', 'Q_mountain_cedar', 'Q_mountain_redcliff', 'hub_city'].includes(id)) return; if (SC.def !== G.D.scenes[id]) setPortals(id, SC.def); else setPortals(id); } catch (e) {} }, 300);
  /* 走到被霧擋住的邊緣：提示 */
  let tipT = 0; setInterval(() => { try { if (fog() || SC.trans || G.mode !== 'play' || Date.now() - tipT < 6000) return; const H = G.H;
      if ((SC.id === 'T_yokai' && H.x > 1600 && H.y > 660) || (SC.id === 'D_TRAIN' && H.x < 50)) { tipT = Date.now(); G.UI.toast('濃霧太重，看不見路……（問妖怪村的天狗長者）'); } } catch (e) {} }, 300);
  /* 村長選單 */
  (function cx() { const Y = G.YAFF; if (!Y) return setTimeout(cx, 200);
    Y.chiefX = orig => { const o = [{ label: '送禮與好感', then: [act(() => G.STORY.later(2, orig))] }];
      if (!fog()) { o.push({ label: '東邊的深谷', then: [act(() => G.STORY.later(2, deep))] }); if (F().ykTrain) o.push({ label: '送我去修煉場', then: [act(() => { SC.trans = { t: 0, to: 'D_TRAIN', at: null }; })] }); }
      else o.push({ label: '東邊的深谷', then: [長('霧散了。往東直接走，經過那座老神社，就是修行場。')] });
      o.push({ label: '離開', then: [] }); G.DLG.start([長('有什麼事？'), { choice: o }]); }; })();
  function deep() { G.DLG.start([長('村子東方過去的深谷裡，有一處充滿妖力的修行場所。'), 長('途中會經過一座老舊的神社。……很老了，老到村裡沒人知道是誰蓋的。'), 長('可是這陣子，往深谷的路被濃霧蓋住了。人類走進去，會迷路，回不來。'),
      長('要去的話，只能繞山道——從巨杉霧嶺翻過赤壁雲棧，下到谷底。'), { choice: [{ label: '我要過去看看', then: [長('好。我送你到山道口。路上小心，山裡的妖怪可不會因為你是客人就讓路。'), act(() => { route = true; setPortals('Q_mountain_cedar'); setPortals('Q_mountain_redcliff'); SC.trans = { t: 0, to: 'Q_mountain_cedar', at: [150, 530] }; })] }, { label: '之後再說', then: [長('想去的時候再來找我。')] }] }]); }
  /* 修煉場的天狗長老 */
  let tn = null;
  function trainNpc() { if (SC.id !== 'D_TRAIN' || !G.AMB || !G.AMB.add) return; if (tn && G.NPC.includes(tn)) return; const b = SC.def.start || [120, 480], p = (SC.snap && SC.snap(b[0] + 220, b[1] - 10, 'open', 200)) || [b[0] + 220, b[1]];
    G.AMB.add('n_t_tengu_elder', p[0], p[1], { name: '天狗長老', hold: true, pace: 0, px: p[0], py: p[1], fer: 1, onTalk: tengu, ferTalk: tengu }).then(n => { if (n && SC.id === 'D_TRAIN') tn = n; else if (n) G.AMB.remove(n); }).catch(() => {}); }
  function tengu() { const T = G.TRAIN; G.DLG.start([say('天狗長老', T && T.on ? '還要繼續嗎？' : '練功，還是回去？'), { choice: [{ label: T && T.on ? '換個難度' : '開始訓練', then: [act(() => G.STORY.later(2, () => T && T.ask && T.ask()))] },
      { label: '回妖怪村', then: [act(() => { if (T) T.on = false; SC.trans = { t: 0, to: 'T_yokai', at: [1500, 718] }; })] }, { label: '離開', then: [] }] }]); }

  /* ============================ 雪見社跡：支線「三百年的庵」 ============================ */
  const NG = () => !!F().ng2_done, majin = () => !!F().domaMajinEnd, clear = () => !!(F().gameClear || F().ending);
  if (Q && Q.add) {
    Q.add({ id: 'yk_m1', ch: 9, title: '三百年的庵', desc: '濃霧散去後，深谷裡露出一座比環谷神社更老的神社。', reward: { exp: 900, gold: 600 },
      giver: { map: YK, at: [800, 232], name: '荒廢的拜殿', need: fog, lines: [nar('（霧散了。山谷深處，一座比環谷神社更老的神社。拜殿的屋簷塌了一角，櫻花卻開得很好。）'), 雪('這裡……我好像來過。'), 白('……墨的味道。很舊，很淡。'), 蒼('進去看看。')] },
      steps: [
        { t: 'look', map: YK, at: [800, 232], label: '拜殿', text: '雪見社跡：拜殿', lines: [nar('（拜殿裡，四面牆上刻滿了短短的刻痕。五道一組，一組一組，從地板一直刻到天花板。）'), 蒼('這是……在數日子？'), 雪('三百年……一天一道。'),
          nar('（桌上一疊信。每一封都是同一個開頭：「雪」。沒有一封寄出去。）'), 雪('……道摩。')] },
        { t: 'look', map: YK, at: [200, 510], label: '偏殿', text: '雪見社跡：偏殿', lines: [nar('（偏殿裡放著三張舊席子。牆上掛著三樣東西：一疊燒焦的符、一面斷掉的旗、一雙磨破的草鞋。）'), 白('封務眾……他們住過這裡。'),
          nar('（席子下壓著一張紙。「玄朔，陰陽寮逐出。鐵藏，村毀，兵。朱鷺，賣身契，已燒。」）'), 雪('他們……都是被丟下的人。'), 蒼('道摩把他們撿回來了。')] },
        { t: 'look', map: YK, at: [1120, 318], label: '廊橋', text: '雪見社跡：廊橋', lines: [nar('（廊橋的欄杆上，掛滿了黑色的紙鶴。風一吹，全部一起轉向拜殿的方向。）'), 蒼('他摺這些……是為了看守？'), 雪('……不是。你看翅膀上的字。'),
          nar('（每一隻紙鶴的翅膀上，都寫著同一個字：「回」。）'), 雪('是想讓誰回來。')] },
        { t: 'look', map: YK, at: [992, 662], label: '石門', text: '雪見社跡：石門', lines: [nar('（石門下壓著一塊小石頭。石頭底下，埋著一個生鏽的鈴鐺。）'), 雪('……這個鈴。'),
          nar('（小雪把鈴鐺放在手心。她身上的護符，輕輕地響了一聲——同一個音。）'), 雪('是雪的鈴。三百年前，她就是在這裡……'), 蒼('……道摩一直守著這個地方。'), 雪('守著一個不會回來的人。'), 白('……那他現在呢？'),
          nar('（沒有人回答。山谷裡，只有風吹過紙鶴的聲音。）'), act(() => { F().yk_seen = 1; G.SAVE.markDirty(); })] }] });
    Q.add({ id: 'yk_move', ch: 12, title: '移居雪見社', desc: '道滿說，雪見社跡現在空著。', reward: { exp: 1500, gold: 800 },
      giver: { map: 'hub_shrine', at: [1010, 640], u: 'n_doman', name: '道滿', pid: 'doman', need: () => clear() && !majin() && NG() && F().yk_seen && ['hwd_doman', 'hwd_gensaku', 'hwd_tetsuzo', 'hwd_toki'].every(DN),
        lines: [say('doman', '……劍士。有件事。'), say('doman', '雪見社跡。你去過了吧。'), say('doman', '那裡……我住了三百年。現在空著。'), say('yuki|雪', '道滿想回去。……我也想。'), say('doman', '不是為了守。這次，是為了住。'),
          say('yuki|雪', '那三個孩子也說要一起。玄朔說要掃地，鐵藏說要修屋頂，朱鷺說——'), say('doman', '朱鷺說她要住廊橋。'), 雪('那我……可以常常去看你們嗎？'), say('yuki|雪', '當然。那裡本來，就是你的神社。')] },
      steps: [{ t: 'cut', map: YK, text: '到雪見社跡', lines: [nar('（雪見社跡。玄朔在掃落葉，鐵藏扛著木材爬上屋頂，朱鷺坐在廊橋的欄杆上晃著腳。）'), say('tetsuzo', '劍士！屋頂漏了三百年，今天補完！'), say('gensaku', '……地，掃好了。'),
        say('toki', '紙鶴我全拆了。……不，留了一隻。'), say('doman', '（看著牆上的刻痕）……不刻了。'), say('yuki|雪', '嗯。以後，不用數日子了。'), 雪('雪，道滿——歡迎回家。'), act(() => { F().yk_moved = 1; G.SAVE.markDirty(); G.STORY.later(20, yukimiCast); })] }] });
  }
  /* 住進來之後／結局後的雪見社跡 */
  const RES = [['雪', 'n_yuki', 0.96, [762, 250], ['這裡的櫻花，三百年前也是這樣開的。', '小雪常常來。她說這裡的茶比神社的好喝。……別告訴澄岳。', '道滿每天早上，會在石門那裡站一下。我知道他在想什麼。']],
    ['道滿', 'n_doman', 0.95, [870, 246], ['……刻痕我沒磨掉。那也是日子。', '病人還是會來找我。現在，在這裡看。', '劍士。……謝謝。這句話，我只說一次。']],
    ['玄朔', 'b_fumu_gensaku', 1.0, [430, 600], ['……掃地。', '……符，現在用來封漏水的屋頂。', '……這裡，很安靜。好。']],
    ['鐵藏', 'b_fumu_tetsuzo', 1.05, [330, 262], ['屋頂修好了！下雨也不怕！', '旗子？收起來了。現在掛的是曬衣繩！', '劍士！來比腕力！……贏了就幫我搬木頭。']],
    ['朱鷺', 'b_fumu_toki', 1.0, [1222, 452], ['廊橋是我的。誰都不准搶。', '紙鶴留了一隻。……翅膀上的字換了，叫「到」。', '……從這裡看得到整個神社。我喜歡。']]];
  let cast = [];
  function yukimiCast() { if (SC.id !== YK) return; for (const o of cast) G.NPC = G.NPC.filter(n => n !== o); cast = []; const HB = G.HUB; if (!HB || !HB.marks) return;
    HB.marks = HB.marks.filter(m => !/^ykc_/.test(m.id));
    if (F().yk_moved) for (const [nm, key, hk, at, L] of RES) { const p = (SC.snap && SC.snap(at[0], at[1], 'walk', 160)) || at, o = { anim: key, hk, nat: 1, name: nm, x: p[0], y: p[1], face: -1, _yk: 1 }; G.NPC = G.NPC.filter(n => n.name !== nm); G.NPC.push(o); cast.push(o);
      Promise.resolve(G.ANIM.load(key)).then(u => { if (!u || !u.act) return; o.u = u; const ks = Object.keys(u.act); o.clip = u.act.idle || u.act[ks.find(k => /idle/.test(k)) || ks[0]]; }, () => 0);
      let i = 0; HB.marks.push({ id: 'ykc_' + nm, x: p[0], y: p[1], label: nm, kind: 'talk', main: false, lh: 1.2, run: () => G.DLG.start([say(nm === '雪' ? 'yuki|雪' : nm, L[(i++) % L.length])]) }); }
    else if (clear() && majin() && !F().yk_crane) { const p = (SC.snap && SC.snap(800, 240, 'walk', 160)) || [800, 240]; HB.marks.push({ id: 'ykc_crane', x: p[0], y: p[1], label: '一隻黑紙鶴', kind: 'look', main: false, run: () => G.DLG.start([nar('（拜殿空著。桌上的信不見了，只剩一隻黑紙鶴。翅膀上寫著：「雪」。）'), 雪('……他到最後，都沒有回來。'), 白('……那這隻，我們帶回去吧。'), act(() => { F().yk_crane = 1; G.SAVE.markDirty(); HB.marks = HB.marks.filter(m => m.id !== 'ykc_crane'); })]) }); }
    else if (clear() && !majin() && !NG() && !F().yk_note) { const p = (SC.snap && SC.snap(800, 240, 'walk', 160)) || [800, 240]; HB.marks.push({ id: 'ykc_note', x: p[0], y: p[1], label: '桌上的字條', kind: 'look', main: false, run: () => G.DLG.start([nar('（拜殿的桌上，壓著一張新的紙條。）'), nar('「掃過了。——道摩」'), 雪('……他回來過。'), act(() => { F().yk_note = 1; G.SAVE.markDirty(); HB.marks = HB.marks.filter(m => m.id !== 'ykc_note'); })]) }); } }
  /* 搬走之後：神社的雪、道滿不再站在神社 */
  setInterval(() => { try { if (!F().yk_moved || SC.id !== 'hub_shrine') return; G.NPC = G.NPC.filter(n => !(n._ng2 && (n.name === '雪' || n.name === '道滿'))); } catch (e) {} }, 800);
  (function hs() { if (!G.STAGEHERE) return setTimeout(hs, 200); const s0 = G.STAGEHERE; G.STAGEHERE = () => { const L = s0(); if (SC.id === YK && F().yk_moved) L.push('雪', '道滿', '玄朔', '鐵藏', '朱鷺'); return L; }; })();
  G.NEWMAPS = { KA, YK, setPortals, route: () => route, relocate };
})();
