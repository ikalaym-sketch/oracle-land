/* ==========================================================================
 * 檔案    : js/231_gaiden2.js
 * 版本    : r3.867.0  (2026-12-30)　人物站位、名牌與對話修正；21 位居民換新圖（頭身比例修正，阿紺、平八的娘、阿鈴、阿春、權太、小太郎、小六改用自己的圖，小六加半身像）；神木大小；外傳隊友台詞；測試頁新增立體模型感開關（預設關）
 * 舊版    : r3.861.0  (2026-12-29)　新鏡頭用到全部地圖（第 2～12 章、探索、任務、副本、外傳、守護之龍、終章；城鎮用等比例縮小）；橋的前排欄杆會遮住人、不能站在欄杆上；地面斜線不再有鋸齒、地圖兩端不再有對稱花紋；59 張地圖改名
 * 舊版    : r3.851.0  (2026-12-26)　第七批任務 45 件、獵魔人亞瑟與塞拉（主線、支線、同行）、道場每件一條規則、終章夜晚、擊退任務補怪
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.713.0  (2026-12-12)　報告收尾：開場先提失蹤、田埂、狐嫁停頓、筆跡伏筆、立約殿與尾聲精簡、城戰喘息、心結兩套門檻、外傳接回主線、守島碑、旅途日誌、雪與道滿等重逢後才在場
 * 舊版    : r3.562.0  (2026-12-08)　JS整理⑬：刪除 32 支檔裡宣告了卻沒人用的 59 個小函式
 * 說明    : 接 225 的 gd_m7（水晶殿解封）之後：
 *           gd_m8　世界樹的陰影（第 22 場黑影演出、第 23 場奧丁大廳真相 → 開放世界樹丘陵）
 *           gd_m9　世界樹丘陵（第 24 場：泉邊兀兒德、薇兒丹蒂；奧斯林墮落真身再戰）
 *           gd_m10a／b／c　三扇門（第 25 場：G14 芬里爾、G15 耶夢加得、G16 赫爾與加姆，順序自由；三處完成＝gd_beasts，G12 東側樹根移開）
 *           gd_m11　裂空之丘（第 26 場：G13 洛基）
 *           gd_m12　歸來（第 27 場奧丁、第 28 場神社後話；夥伴感想＝在隊或入隊過的人各說一段 → 外傳完）
 *           外傳後：神社「夥伴們的近況」（第二段＋夥伴互動，看過一次）。
 *           小雪進度對話：神社找小雪 →「聊聊外傳的事」，依最新外傳旗標說一段；說過的只說最後一句。
 *           神界傳送光：G09～G12 放傳送光，可往白鈴花田／水晶殿／奧丁大廳／世界樹丘陵／妖怪村（開過的才列）。
 * 旗標    : gd_dark、gd_truth、gd_spring、gd_oslin_end、gd_fenrir、gd_jorm、gd_hel、gd_beasts、gd_loki、gd_odin、gd_end、gd_after、gd_k（小雪說過的段）
 * 依賴    : 225_gaiden（第 13 章、半身像）、222～230（外傳頭目）、53_quest、58_forge（神社小雪選單 shrineCh）、49_party（joined）
 * ========================================================================== */
'use strict';
(function () {
  const Q = G.QST; if (!Q || !Q.add) return;
  const F = () => G.SAVE.data.flags, SC = G.SC, act = Q.act;
  const say = (who, text) => ({ who, text }), nar = t => ({ who: '', text: t }), 蒼 = t => say('蒼真', t);
  const 芙 = t => say('芙蕾雅', t), 詩 = t => say('詩蔻蒂', t), 阿 = t => say('阿斯蒙德', t), 奧 = t => say('奧斯林', t), 丁 = t => say('奧丁', t), 雪 = t => say('小雪', t);
  const gdTrue = () => !!((F().endSeen_true || F().ending === 'true') && F().ng2_done);   /* r3.713.0：雪與道滿要等「雪的歸來」之後才在場 */
  const flag = k => Object.assign(act(() => { F()[k] = 1; G.SAVE.markDirty(); }), { _flag: k });   /* r3.488.0：_flag＝測試跳章補旗標用 */
  const go = (to, at) => act(() => { SC.trans = { t: 0, to, at: at || null }; });
  const PN = { shiro: '白丸', kuzuha: '葛葉', ibaraki: '茨木', hayate: '颯', shion: '汐音', yorimitsu: '源賴光', enno: '役小角', takemikazuchi: '建御雷' };
  const team = () => ((G.PARTY && G.PARTY.list) || []).map(P => P.id).filter(id => PN[id]);
  const joined = id => G.PARTY && G.PARTY.joined ? G.PARTY.joined(id) : team().includes(id);
  const T = d => () => { const L = team(); const id = L.find(i => d[i]); return id ? say(PN[id], d[id]) : say(G.DOGHERE() ? '白丸' : G.SOLOWHO(), d.shiro); };
  const L = (...a) => () => a.flatMap(x => typeof x === 'function' ? [].concat(x()) : [x]);
  /* 外傳後半的地圖加進行旅繪圖（第 13 組） */
  if (G.GDMAPS) for (const m of ['G11', 'G12', 'G13', 'G14', 'G15', 'G16']) if (!G.GDMAPS.includes(m)) G.GDMAPS.push(m);

  /* 頭目步驟（同 225；post＝開打後調整，例如再戰直接從某階段開始） */
  const bossStep = (map, id, post) => ({ t: 'fn', map, text: '擊退' + ((G.BOSS && G.BOSS.DEF[id] && G.BOSS.DEF[id].name) || '頭目'), run(q, done) {
      const B = G.BOSS, D = B && B.DEF[id]; if (!D) { done(); return; }
      Promise.resolve(B.load(id)).then(() => G.ASSET.enemies(D.foes || [])).then(() => { if (SC.id !== map) return; const c = SC.def.nodes && SC.def.nodes.center || [G.H.x, G.H.y];
        const enc = B.start(id, { x: c[0] + 180, y: c[1], lv: Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1) + 2), onWin: () => G.STORY.later(30, done) }); if (enc && post) post(enc); }); } });
  const beastsDone = () => ['gd_fenrir', 'gd_jorm', 'gd_hel'].filter(k => F()[k]).length;
  const beastFlag = k => Object.assign(act(() => { F()[k] = 1; const n = beastsDone(); if (n >= 3) { F().gd_beasts = 1; G.UI.banner('三扇門都關上了', '世界樹丘陵東側的樹根退開了'); } else G.UI.toast('三扇門 ' + n + '／3'); G.SAVE.markDirty(); }), { _flag: k });

  /* ============================ 第三幕　神界篇（後半） ============================ */
  Q.add({ id: 'gd_m8', ch: 13, main: true, after: 'gd_m7', title: '世界樹的陰影', desc: '詩蔻蒂醒了。可是，有什麼東西也跟著醒了。', reward: { exp: 650, gold: 480 },
    steps: [
      { t: 'cut', map: 'G10', lines: [act(() => { G.GD_SHADOW = { t0: G.t }; }), nar('（——世界樹的根部，黑暗之中。一道黑影輕笑。）'), say('黑影', '項鍊的力量，終於用掉了。'), say('黑影', '謝謝妳啊，芙蕾雅。一個封印解開了……'), say('黑影', '另一個，也跟著鬆了。'),
        nar('（樹根下傳來三聲低吼：狼、海、冥。）'), act(() => { if (G.GD_SHADOW) G.GD_SHADOW.out = G.t; }), nar('（——水晶殿。詩蔻蒂按住胸口。）'), 詩('……我醒來的那一刻，就看見了。'), 詩('三條線，正在斷。'), 芙('到大廳去。這裡說不清楚。'), flag('gd_dark'), go('G11')] },
      { t: 'choice', map: 'G11', at: 'center', dx: -120, u: 'n_gd_freyja', name: '芙蕾雅', key: 'gd_truth', text: '奧丁大廳：聽芙蕾雅說明', lines: L(
        芙('洛基的三個孩子。眾神封住牠們的時候，請我們把封印織進命運：「直到諸神黃昏之日。」'), 詩('我是未來。我睡著的時候，未來不會來，封印就不會開。'), 詩('我一醒……未來又開始走了。'),
        蒼('所以，從一開始，就有人想讓妳醒來。'), 芙('洛基。讓她犯禁忌的是他，偷走項鍊的是他，在人間對那個術士說話的……大概也是他。'), 芙('他要的不是她醒來。是他的孩子自由。'),
        T({ shiro: '繞了這麼大一圈，就為了放出自己的孩子。' }), 芙('神界的主人有危險。我們還沒有恢復力量……'), 芙('蒼真。可以再借我們一次你的刀嗎？')),
        opts: [{ label: '當然', v: 'go', lines: [詩('世界樹的丘陵。三個孩子，在樹根底下。'), nar('（大廳的傳送光，現在也能通往世界樹丘陵。）'), flag('gd_truth')] }] }] });

  Q.add({ id: 'gd_m9', ch: 13, main: true, after: 'gd_m8', title: '世界樹丘陵', desc: '三扇門在樹根那邊。丘陵上，有人在等你。', reward: { exp: 650, gold: 480 },
    steps: [
      { t: 'look', map: 'G12', at: 'center', dx: -480, label: '泉水旁的兩位女子', text: '世界樹丘陵：泉水旁', lines: [say('兀兒德', '……來了啊，外面的孩子。'), say('薇兒丹蒂', '別緊張。我們只是看線的人。'),
        say('兀兒德', '線一旦動了，就回不去了。過去，不會因為你後悔而改變。'), say('薇兒丹蒂', '但此刻，還來得及。'), say('兀兒德', '去吧。三扇門在樹根那邊。……打完記得回來，我們給你泡茶。'), flag('gd_spring')] },
      { t: 'goto', map: 'G12', text: '往丘陵中段走', lines: L(nar('（紫霧聚攏，奧斯林的墮落真身重新成形，眼神空洞。）'), say('黑影的聲音', '還能用的棋子，別浪費。'), 奧('……詩……蔻……'), T({ shiro: '他已經不是他了。' })) },
      bossStep('G12', 'gd_oslin', enc => { const e = enc.units[0], v = enc.v; v.rm = 1; v.crystal = null; e.hp = e.hpMax * 0.6; }),   /* 再戰：一開打就變墮落真身，沒有封印段 */
      { t: 'cut', map: 'G12', lines: [{ who: '奧斯林', pid: 'gd_oslin_fallen', text: '（人臉那半邊，最後一次清醒）……替我……告訴她……' }, { who: '奧斯林', pid: 'gd_oslin_fallen', text: '……不，算了。她不需要知道。' }, nar('（奧斯林消散了。樹根那邊，三扇門正在發光。）'), flag('gd_oslin_end')] }] });

  /* 三扇門：並行，順序自由 */
  const GATES = [
    ['a', 'G14', 'gd_fenrir', '湖中孤島・芬里爾', [nar('（冰藍色的門後，是一座湖中孤島。中央的巨岩上，三條魔繩拴著一頭巨狼。）')], [nar('（魔繩重新束緊，巨狼被拖回巨岩旁，蜷著身體睡著了。）')]],
    ['b', 'G15', 'gd_jorm', '暴風海・耶夢加得', [nar('（海綠色的門後，是暴風中的礁岩。海面翻湧。）'), nar('「……很重。很冷。這個世界，太緊了。」')], [nar('「……再睡一下。咬著尾巴……再睡一下。」')]],
    ['c', 'G16', 'gd_hel', '冥界之門・赫爾與加姆', [nar('（冥灰色的門後，是一座巨大的門扉。骨王座上，坐著一名半邊臉青黑的女子。）')], [nar('（冥界之門關上了。）')]]];
  const SCN = (q, done, run, o) => (G.QSTAGE ? G.QSTAGE.scene(Object.assign({ q, done }, o || {}), run) : done()), OBJ = n => 'a/p/objs/obj_' + n + '.webp', ifp = (i, t) => (Q.ifp ? Q.ifp(i, t) : null), HK = y => G.HERO_H * SC.depth(y);
  /* 湖中孤島：打贏以後，三條魔繩要重新綁好 */
  const KNOT = { t: 'fn', map: 'G14', text: '把三條魔繩重新綁好', run: (q, done) => SCN(q, done, S => { const W = S.pet('b_gd_fenrir', 836, 560, 1.9, { act: 'fen_down', fz: 0, face: -1, shk: 1.6 }), P = [[640, 640], [836, 700], [1030, 640]]; let n = 0; const ln = P.map(([x, y], i) => { S.prop(OBJ('gate_post_rope'), x, y, { wk: 0.4 }); let L = null; L = S.line('a/p/objs/silk_line.webp', () => [x, y - HK(y) * 0.6], () => [836 + (i - 1) * 46, 560 - HK(560) * (0.5 + (L && L.ok ? 0 : 0.1 * Math.sin(S.t * 0.2 + i)))], { th: 0.13 }); return L; });
      const pt = i => S.pt('k' + i, P[i][0], P[i][1] + 10, '打結', () => { S.rm('k' + i); ln[i].ok = 1; S.fx('fx_seal_big', 'mend', { x: P[i][0], y: P[i][1] - 30, size: HK(P[i][1]) * 1.3, by: 'w', tpf: 3, add: 1, tint: '170,215,255' }); n++; if (n < 3) return; S.cam(836, 560); S.later(30, () => S.say(Q.Lx(ifp('shiro', '……鬆一格吧。牠脖子都磨破了。'), nar('（蒼真把最後一個結放鬆了一點。巨狼看了他很久，閉上眼睛。）')), () => { W.act = 'fen_sleep'; W.fz = undefined; S.later(60, () => { S.cam(); S.end(); }); })); }, { obj: null, free: 1 });
      S.say([nar('（巨狼睜著眼睛，看你打結。牠沒有動。）')], () => [0, 1, 2].forEach(pt)); }) };
  /* 暴風海：看準浪退下去的時候，跑過礁岩 */
  const REEF = { t: 'fn', map: 'G15', text: '看準浪退的時候，跑到礁岩另一頭', run: (q, done) => SCN(q, done, S => { const H = G.H, SAFE = [[292, 331], [500, 330], [740, 330]], GAP = [[352, 440], [560, 680], [800, 900]], GO = [980, 330]; let t = 0, at = 0, over = 0; H.x = SAFE[0][0]; H.y = SAFE[0][1]; H.face = 1; for (const [x, y] of SAFE.slice(1)) { S.prop(OBJ('mossy_boulder'), x + 46, y - 34, { wk: 0.9 }); }
      const T = 210, up = () => t % T < 112, warn = () => t % T > T - 34;
      S.every(() => { if (over) return; t++; S.z.note = up() ? '浪打上來了' : warn() ? '浪要來了' : '浪退下去了'; if (up() && S.t % 9 === 0) GAP.forEach(([a, b]) => { const x = a + Math.random() * (b - a), y = 240 + Math.random() * 140; S.fx('b_kappa', 'kappataisho_tide_wave', { x, y, size: HK(y) * 1.7, by: 'w', anc: 'b', tpf: 4, a: 0.9 }); if (Math.random() < 0.4) S.fx('b_gd_jorm', 'jor_fx_splash', { x, y, size: HK(y) * 1.8, by: 'w', anc: 'b', tpf: 3 }); });
        SAFE.forEach(([x], i) => { if (Math.abs(H.x - x) < 60) at = Math.max(at, i); }); const g = GAP.find(([a, b]) => H.x > a && H.x < b); if (up() && t % T > 10 && g) { G.UI.toast('被浪打回來了'); S.fx('b_gd_jorm', 'jor_fx_splash', { x: H.x, y: H.y, size: HK(H.y) * 2, by: 'w', anc: 'b', tpf: 3 }); SC.shake = 5; const p = SAFE[at]; H.x = p[0]; H.y = p[1]; H.act = null; }
        if (H.x > GO[0] - 40) { over = 1; S.z.note = null; S.end(); } });
      S.cam(640, 320); S.later(70, () => { S.cam(); S.say(Q.Lx(nar('（浪打上礁岩，又退下去。水退的時候，看得見底下有鱗片在動。）'), ifp('shion', '牠在呼吸。……浪是牠的呼吸。'))); }); }) };
  /* 冥界之門：赫爾拜託的事 */
  const HEIZA = { t: 'fn', map: 'G16', text: '幫忘了名字的人找回名字', run: (q, done) => SCN(q, done, S => { const H = G.H, side = H.x > 565 ? 1 : -1, HX = 565 + side * 130, MX = 565 + side * 270, he = S.star('赫爾', HX, 440, { face: side }), 赫 = t => say('赫爾', t), 士 = t => say('port_samurai|武士', t), m = S.pet('n_gd_soldier', MX, 500, 1, { a: 0.72, noSh: 1, face: -side }); S.here('赫爾', '武士'); S.every(() => { if (S.t % 34 === 0) S.fx('fx_foeorb', 'wisp', { x: m.x, y: m.y - HK(m.y) * 0.8, size: HK(m.y) * 0.3, tpf: 5, loop: 2, add: 1, tint: '190,220,255' }); const n = he.n; if (n && n.u && !n._k) { n._k = 1; n.clip = n._idle = n.u.act.hel_talk || n._idle; } });
      S.say([赫('等一下。……那邊有一個人，忘了自己的名字。站很久了。'), nar('（一名穿著港口武士衣服的男子，呆呆地看著自己的手。）')], () => S.pt('a', MX, 512, '他的衣襟', () => { S.rm('a'); S.say([nar('（衣襟裡面縫著字：「平左。早點回來吃飯。」）'), 蒼('平左。有人在等你吃飯。'), 士('……平左。對。我是平左。'), 赫('走吧。你可以過去了。')], () => { F().gd_heiza = 1; G.SAVE.markDirty(); m.act = 'walk'; S.go(m, 565 + side * 100, 400, () => { let a = 0.72; const f = S.every(() => { a -= 0.012; m.a = Math.max(0, a); m.y -= 0.2; if (a > 0) return; S.off(f); S.end(); }); }, 1.3); }); }, { obj: null, free: 1 })); }) };
  GATES.forEach(([k, map, id, title, pre, post]) => Q.add({ id: 'gd_m10' + k, ch: 13, main: true, after: 'gd_m9', title: '三扇門・' + title, desc: '樹根底下的三扇門之一。', reward: { exp: 600, gold: 450 },
    mig: { v: 1, m: k === 'b' ? [0, 1, 3] : [0, 1, 2] },
    steps: [{ t: 'goto', map, text: '穿過世界樹丘陵的門：' + title, lines: pre }, ...(k === 'b' ? [REEF] : []), bossStep(map, id), ...(k === 'a' ? [KNOT] : k === 'c' ? [HEIZA] : []), { t: 'cut', map, lines: [...post, beastFlag(id)] }] }));

  Q.add({ id: 'gd_m11', ch: 13, main: true, after: ['gd_m10a', 'gd_m10b', 'gd_m10c'], title: '世界樹頂', desc: '樹根退開了。樹頂上，有人在笑。', reward: { exp: 800, gold: 600 },
    steps: [
      { t: 'goto', map: 'G13', text: '從世界樹丘陵東側登上樹頂', lines: L(nar('（樹頂。天空裂開。紅金色頭髮的男子坐在樹根上，拋著短刀。）'), say('洛基', '哎呀，全部被你們打回去了？'), say('洛基', '我家孩子都很怕生的，真是辛苦你們了。'),
        蒼('你就是洛基。'), say('洛基', '猜對了。獎品是——（刀尖指向你）跟我玩一場。'), say('洛基', '別緊張，我只是來看熱鬧的……順便，拿點東西。')) },
      bossStep('G13', 'gd_loki'),
      { t: 'cut', map: 'G13', lines: [nar('（樹根從地底竄出，把洛基拖了下去。頭頂，一條巨蛇的影子緩緩垂下。）'), nar('（天空的裂縫闔上了。）'), flag('gd_loki')] }] });

  /* 第 28 場：夥伴感想（在隊或入隊過的人各一段） */
  const FEEL = {
    shiro: ['世界樹很大。大到我聞不到它的頂。', '可是那裡的風沒有味道。神社的樹，有你們的味道。', '……那個哥哥，等了很久。跟我一樣。'],
    kuzuha: ['神界的天好藍喔！雲是金色的，連風都香香的！', '還有芙蕾雅大人腳邊那兩隻大貓……毛好蓬，好想摸……', '（耳朵垂下來）……可是，莉莉安變成大人以後，就不能牽我的手了。', '她在船上偷偷跟我說，狐狸的尾巴很暖。……我記住了。'],
    ibaraki: ['單戀單到把自己變成怪物，人類真可怕。', '……不過，那個術士最後那一眼，我看懂了。被一個人看不見，比被全世界討厭還痛。', '那個哥哥倒是不錯。等了幾百年，見到人只說「我在」。夠爽快。', '還有那個叫洛基的。笑得那麼開心，打起來那麼髒。……我討厭這種人。'],
    hayate: ['世界盡頭的風，我被吹了三次。三次！', '下次我要在山頂跟牠比，看是牠的翅膀快，還是天狗的翅膀快。', '……說起來，女武神也有翅膀。光做的翅膀。好漂亮。', '師父以前說，天上還有別的天。原來是真的。'],
    shion: ['那條大蛇……一直咬著自己的尾巴。', '牠說「這個世界太緊了」。我聽得懂。被海包住的時候，我也這樣想過。', '可是牠最後說「再睡一下」。……我想，牠只是累了。', '詩蔻蒂說，人類的「不知道」很好。我覺得也是。不知道明天的海，才會想出海。'],
    yorimitsu: ['一位女神、一名戰士、一個術士。三人各有各的執念。', '執念這種東西，刀是斬不斷的。我斬過酒吞，最清楚。', '那個術士，若早一點有人對他說「夠了」，也許不會走到那一步。', '……奧丁說人間的刀很直。這句話，我會記一輩子。'],
    enno: ['前鬼說他要去神界當英靈。', '後鬼說他會第一天就被踢出來。', '（嘆氣）然後他們兩個在世界樹下面打了一架，被松鼠笑。', '……不過，詩蔻蒂說「看了未來就會想改」。我很懂。我也常常想偷看這兩個笨蛋的未來。'],
    takemikazuchi: ['異國的雷神……我在神界聽到他的名字了。', '拿著大鎚的那位。下次，想跟他比一比誰的雷大。', '奧丁只有一隻眼睛，卻看得比誰都遠。……我們這邊的神，也該多看看人間。', '（看向小雷獸）你也想去？……等你長大。'] };
  const FEEL2 = { shiro: '他等到了。所以我知道，等是有用的。', kuzuha: '下次要是見到她，我要用狐火幫她暖手。神界一定很冷。', ibaraki: '下次那個紅盔甲的來港口，我要跟他打一場。英靈殿的劍，我想見識。',
    hayate: '如果我飛得夠高，會不會看到神界的花原？……我去試試看。', shion: '我把世界蛇的事，編成歌了。要聽嗎？……很短。', yorimitsu: '英靈殿的戰士，死後還在練劍。我們這些活著的，更沒有理由偷懶。',
    enno: '放心，我沒看。看了，就捨不得罵他們了。', takemikazuchi: '天外有天。這次是真的看到了。' };
  const PAIR = [['kuzuha', 'ibaraki', [['茨木', '妳還在想那兩隻貓？'], ['葛葉', '才、才沒有！……好啦，有。'], ['茨木', '……其實我也有點想摸。']]],
    ['shiro', 'hayate', [['颯', '白丸，你說等是有用的。那我師父等的人，也等到了嗎？'], ['白丸', '……他等到你了。']]],
    ['shion', 'yorimitsu', [['汐音', '賴光大人，執念真的斬不斷嗎？'], ['源賴光', '斬不斷。只能放下。'], ['汐音', '那……放下的人，會比較輕鬆嗎？'], ['源賴光', '會比較輕。不一定比較輕鬆。']]],
    ['enno', 'takemikazuchi', [['役小角', '雷神大人，北歐的雷神比較大，還是你比較大？'], ['建御雷', '……'], ['役小角', '前鬼說你在生氣。'], ['建御雷', '沒有。（遠方打了一聲雷）']]]];
  const who = () => Object.keys(PN).filter(id => id === 'shiro' || joined(id));
  const feelings = () => who().flatMap(id => FEEL[id].map(t => say(PN[id], t)));

  Q.add({ id: 'gd_m12', ch: 13, main: true, after: 'gd_m11', title: '歸來', desc: '奧丁在大廳等你。', reward: { exp: 1000, gold: 800 },
    steps: [
      { t: 'talk', map: 'G11', at: 'center', dx: 260, u: 'n_gd_odin', name: '奧丁', text: '奧丁大廳：謁見奧丁', lines: [nar('（王座上，一名戴寬簷帽、獨眼的老人。兩隻渡鴉停在肩上。）'), 丁('……你們做得很好。'), 丁('我的渡鴉一路跟著你們。牠們說，人間的刀，很直。'),
        丁('（看向詩蔻蒂）妳醒了。'), 詩('是。對不起。'), 丁('不。是我讓妳睡得太久了。'), 丁('未來已經開始走了。那就讓它走得好一點。'), 丁('詩蔻蒂、阿斯蒙德。你們去人間，把那些怪物收拾乾淨。這是罰，也是賞。'),
        阿('（單膝跪下）遵命。'), 芙('（對你們微笑）謝謝你們。……小雪，妳做的飯糰很好吃。'), 丁('去吧，人間的劍士。你的地方在等你。'), flag('gd_odin'), go('hub_shrine')] },
      { t: 'talk', map: 'hub_shrine', at: 'xue_stand', name: '小雪', pid: 'xue', text: '神社：和小雪回到神社', lines: L(雪('回到家了……莉莉安，原來是女神。'), 蒼('嗯。還比我們大好幾千歲。'), 雪('我還給她梳過頭髮……'),
        () => gdTrue() ? say('雪', '（輕笑）她一定很喜歡。') : say('白丸', '她一直讓你梳。'), 雪('那位術士……從頭到尾，都沒被她看見過嗎？'),
        () => gdTrue() ? [say('道滿', '三百年等一個人，我懂。……但他用錯了方法。'), say('雪', '你也是。'), say('道滿', '……我知道。')] : say('白丸', '他等錯了方向。'),
        feelings, 雪('不過，大家都平安回來了。'), 雪('……我們回家了，蒼真。'), act(() => { F().gd_end = 1; G.SAVE.markDirty(); G.STORY.later(30, () => G.UI.banner('外傳　來自遠方的神話　完', '神界大廳、白鈴花田、港口都有後續')); })) }] });

  /* ---------- 外傳後：神社「夥伴們的近況」（第二段＋兩人都入隊過的互動，看一次） ---------- */
  setInterval(() => { try { const H = G.HUB; if (!H || !H.marks || SC.id !== 'hub_shrine' || SC.trans) return; const want = F().gd_end && !F().gd_after, has = H.marks.some(m => m.id === 'gdafter');
      if (!want) { if (has) H.marks = H.marks.filter(m => m.id !== 'gdafter'); return; } if (has) return; const n = SC.def.nodes && SC.def.nodes.xue_stand || SC.def.start;
      H.marks.push({ id: 'gdafter', x: n[0] - 160, y: n[1] + 20, label: '夥伴們的近況', kind: 'talk', main: false, run: () => G.DLG.start([...who().map(id => say(PN[id], FEEL2[id])),
        ...PAIR.filter(p => joined(p[0]) && joined(p[1])).flatMap(p => p[2].map(([w, t]) => say(w, t)))], () => { F().gd_after = 1; G.SAVE.markDirty(); }) }); } catch (x) {} }, 1000);

  /* ---------- 小雪・外傳進度對話 K01～K26（神社找小雪 →「聊聊外傳的事」） ---------- */
  const t = (s) => s.split('／').map(x => { const m = x.match(/^(〔真〕)?([^：]+)：(.*)$/); if (!m) return nar(x); return m[1] ? (gdTrue() ? say(m[2], m[3]) : null) : say(m[2], m[3]); }).filter(Boolean);
  const leyN = () => [1, 2, 3, 4, 5, 6].filter(i => Q.isDone && Q.isDone('gd_ley' + i)).length;
  const K = [
    ['K26', () => F().gd_end, '小雪：外傳的事，我都寫進神社的日誌了。／小雪：「異國的女神，在神社吃了三碗飯。」……這句會不會太失禮？／小雪：芙蕾雅大人說我的飯糰好吃？真、真的嗎？／小雪：（小聲）……下次她來，我要做更大的。／〔真〕雪：那就做四個。一個給她，一個給她的貓。／小雪：貓有兩隻喔！'],
    ['K25', () => F().gd_beasts, '小雪：三個都打回去了。剩下那個笑的人了。／小雪：（拿出新的護符）這是我照著神界的花，重新畫的。不知道有沒有用……帶著吧。'],
    ['K24', () => beastsDone() > 0, '小雪：巨狼、大蛇、冥界的女王……你打完還在問晚餐吃什麼，好像去郊遊一樣。／小雪：……可是我們都平安回來了。下一個也要平安回來。'],
    ['K23', () => F().gd_truth, '小雪：未來停住，封印就不會開……可是詩蔻蒂醒了，未來就開始動。／小雪：要讓一個人一直睡著，大家才安全……這種事，我不喜歡。／小雪：我也曾經被說過，「為了大家，妳一個人承受就好」。／小雪：蒼真，去把那個在背後笑的人打倒。這次，不要讓任何人一個人承受。'],
    ['K22', () => F().gd_unseal, '小雪：莉莉安她……是女神？！／小雪：我、我還給她梳過頭髮，還讓她幫我切菜……她切得好爛……／小雪：（停頓）……可是她說，當妹妹的這幾年很開心。那我們一起吃飯的時候，她也是開心的吧。'],
    ['K21', () => F().gd_crystal, '小雪：奧斯林最後說的那句話，我一直忘不掉。／小雪：「她從來沒有看過我一眼」……／小雪：……好可憐。可是，他傷害了好多人。可憐，跟原諒，是兩件事。'],
    ['K20', () => F().gd_meadow, '小雪：白色的花原……那些花瓣，原來是從這裡來的。／小雪：女武神背上的光翅膀，我看得都忘了眨眼。／小雪：阿斯蒙德說「在那裡開始」……開始什麼呢？（臉紅）啊，我好像猜到了。'],
    ['K19', () => F().gd_brother_back, '小雪：那個哥哥……阿斯蒙德，他看起來好累。／小雪：一個人追了這麼久，都沒有人陪他。／小雪：去吧，蒼真。這次換我們陪他。／〔真〕雪：他在想著一個人。很久了。比我等道滿的時間還久。／〔真〕道滿：……別拿我比。'],
    ['K18', () => leyN() >= 6, '小雪：白色的小花，附近沒有長……／小雪：（聞了聞）好香。像下雪前的空氣。這是哪裡的花呢。'],
    ['K17', () => leyN() >= 5, '小雪：那隻烏鴉，一路都跟著我們。／小雪：烏鴉在神社的書裡是神的使者。……被誰看著呢。'],
    ['K16', () => leyN() >= 4, '小雪：又找到她的羽毛了！／小雪：她在路上留記號給我們。……她在等我們。'],
    ['K15', () => leyN() >= 3, '小雪：怪物化成霧往東飄……東邊？城的東邊有什麼？／小雪：……妖怪村？不、不會吧。'],
    ['K14', () => leyN() >= 2, '小雪：靈脈被吸乾了……那片土地，接下來幾年都長不好莊稼了。／小雪：等事情結束，我去那裡祈福。'],
    ['K13', () => leyN() >= 1, '小雪：所有怪物身上，都有一樣的紫色印記。／小雪：同一個人……一個人做出這麼多東西。他到底花了多少時間？'],
    ['K12', () => F().gd_kidnap, '小雪：（握著那根鷹羽）這是她斗篷上的。／小雪：她還活著。我感覺得到——這根羽毛還是暖的。／小雪：靈脈的地圖我畫好了。一個一個找，一定找得到。'],
    ['K11', () => F().gd_wake, '小雪：她一個人偷偷去找那個術士了……／小雪：為什麼……明明我們都在。／小雪：……也許是因為她覺得，這是她自己的事。我懂那種心情。可是，那樣是不對的。／小雪：蒼真，我們去把她帶回來。我要罵她。'],
    ['K10', () => F().gd_ship, '小雪：你倒下去的時候，我真的嚇死了。傷呢？再給我看一次！／小雪：……沒事就好。真的、真的沒事就好。／小雪：那個術士，叫奧斯林。我記住這個名字了。'],
    ['K09', () => F().gd_boat, '小雪：要上那艘船了呢。／小雪：（打開一包東西）飯糰。三個給你，兩個給她，一個……給她哥哥。我的，我自己拿著。／小雪：救到人的時候，肚子一定會餓的。'],
    ['K08', () => F().gd_brother_taken, '小雪：金頭髮的年輕人被抓走了……是她的哥哥吧。／小雪：她一定嚇壞了，卻還一直對我們說「沒事」。／小雪：我以前也很常說「沒事」。說的時候，其實最有事。'],
    ['K07', () => F().gd_port, '小雪：船長說，那些怪物在找有靈氣的地方？／小雪：……那神社，是不是也會被盯上？／〔真〕道滿：讓牠們來。三百年來想動這裡的東西，我都見過了。／小雪：（小聲）道滿大人難得這麼可靠。'],
    ['K06', () => F().gd_barricade, '小雪：港口的士兵說，派出去的武士都沒回來……／小雪：蒼真，答應我，打不贏就退。我們一起回來，比打贏重要。'],
    ['K05', () => F().gd_forest, '小雪：她身上一直發光，怪物才一直往我們這邊來。／小雪：那不是她的錯。力量大的人，不一定管得住自己的力量。……我手變透明的時候，也是這樣。／小雪：她一直在跟我們道歉。下次我要先跟她說：不用道歉。'],
    ['K04', () => F().gd_summit, '小雪：「我現在的哥哥」……她剛剛是這樣說的吧？／小雪：現在的……那以前的呢？／小雪：……也許有些事，她自己也還沒準備好說。我們等她。'],
    ['K03', () => F().gd_bridge_broken, '小雪：那隻會說話的大鳥，一口氣就把吊橋吹斷了……／小雪：（翻舊書）神社的書裡，沒有這種鳥。……白丸，你聽過嗎？／白丸：沒有。牠的味道，是從很北的地方來的。／小雪：繞山頂的話風很大。防風的護符，我多畫了幾張，大家都帶著。'],
    ['K02', () => F().gd_village, '小雪：那個女孩……金頭髮、藍眼睛，是從海的那邊來的吧。／小雪：她一個人走到這麼遠的地方，抓著我袖子的手一直在發抖。／小雪：下次帶她回神社吧。我煮味噌湯給她喝。……不知道她吃不吃得慣。'],
    ['K01', () => F().gd_open, '小雪：港口的事，我已經寫信給兩岸城的時雨了，渡口那邊會幫我們留船。／小雪：神社這幾天，就拜託文也幫忙看著。蒼真，這次的東西……我一點都感覺不到它在想什麼。我們都小心一點。／〔真〕雪：她說得對。沒有恨、沒有餓……只是冷。']];
  function xueLines() { const k = K.find(x => x[1]()); if (!k) return null; const seen = F().gd_k = F().gd_k || {}, L0 = t(k[2]);
    if (seen[k[0]]) return [L0.filter(x => x.who === '小雪').pop() || L0[L0.length - 1]]; seen[k[0]] = 1; G.SAVE.markDirty(); return L0; }
  (function hk() { const FG = G.FORGE; if (!FG || !FG.shrineCh) return setTimeout(hk, 80); const ch0 = FG.shrineCh.bind(FG);
    FG.shrineCh = function () { const L0 = ch0.apply(this, arguments); if (!(G.GDOPEN ? G.GDOPEN() : F().gameClear) || !K.some(x => x[1]())) return L0; return [{ label: '聊聊外傳的事', then: [{ do: () => { const l = xueLines(); if (l) G.DLG.start(l); } }] }].concat(L0); }; })();

  /* ---------- G11 奧丁大廳擺設（王座、渡鴉棲木、芙蕾雅商店）：平時也擺著，跟角色依地面 y 排序；戰鬥中由 230 自己擺 ---------- */
  const PROPS = [['odin_throne', 1470, 468], ['raven_perch', 1247, 486], ['freya_shop', 415, 478]];
  (function hkO() { const O = G.OCC, A = G.ANIM; if (!O || !O.add || !A) return setTimeout(hkO, 80); const oa = O.add.bind(O);
    O.add = function (L) { oa(L); if (SC.id !== 'G11' || (G.BOSS && G.BOSS.enc)) return; const u = A.get('b_gd_norns'); if (!u) { if (!hkO.ld) { hkO.ld = 1; Promise.resolve(A.load('b_gd_norns')).catch(() => {}).then(() => { hkO.ld = 0; }); } return; }
      for (const [n, x, y] of PROPS) { const c = u.act['nr_prop_' + n]; if (c) L.push({ y, oc: { fn: () => A.draw(u, c.f[0], x, y, 0.471 / c.k, false, 1) } }); } }; })();

  /* ---------- 神界傳送光：G09～G12 可互相往來（開過的才列）；G12 東側樹根＝三扇門都關上才通往 G13 ---------- */
  const DEST = [['G09', '白鈴花田', () => F().gd_meadow_enter], ['G10', '水晶殿', () => F().gd_meadow], ['G11', '奧丁大廳', () => F().gd_dark], ['G12', '世界樹丘陵', () => F().gd_truth], ['T_yokai', '妖怪村', () => true]];
  const SPOT = { G09: [180, 640], G10: [260, 700], G11: [300, 720], G12: [260, 640] };
  setInterval(() => { try { const H = G.HUB; if (!H || !H.marks || SC.trans) return; const p0 = SPOT[SC.id];
      if (SC.id === 'G12') SC.lock.p13 = F().gd_beasts ? null : '樹根擋住了去路，要先關上三扇門';
      if (!p0 || H.marks.some(m => m.id === 'gdlight')) return; const p = (SC.snap && SC.snap(p0[0], p0[1], 'walk', 200)) || p0;
      H.marks.push({ id: 'gdlight', x: p[0], y: p[1], label: '傳送光', kind: 'look', main: false, run: () => { const opts = DEST.filter(d => d[0] !== SC.id && d[2]()).map(d => ({ label: d[1], then: [go(d[0])] }));
        G.DLG.start([nar('（要去哪裡？）'), { choice: opts.concat([{ label: '留下', then: [] }]) }]); } }); } catch (x) {} }, 1000);
})();
