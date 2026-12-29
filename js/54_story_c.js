/* ==========================================================================
 * 神諭之地 重製版 — 54_story_c.js
 * Version : r3.865.0  (2026-12-29)　第11章逃出黃泉（一直跑的地圖、由右往左）、兩岸城夜間／戰火／戰場／重建與後山夜間改成地面＋物件分層、沒有居民的地圖對話泡泡修正
 * 舊版    : r3.861.0  (2026-12-29)　新鏡頭用到全部地圖（第 2～12 章、探索、任務、副本、外傳、守護之龍、終章；城鎮用等比例縮小）；橋的前排欄杆會遮住人、不能站在欄杆上；地面斜線不再有鋸齒、地圖兩端不再有對稱花紋；59 張地圖改名
 * 舊版    : r3.860.0  (2026-12-29)　第 1 章新鏡頭（遠近自然縮放，走路、劇情、頭目戰同一套）；78 張地圖改好懂的名字，台詞、任務、天下爭霸據點一起改；章末由小雪帶你一起回神社、直接接後山封印檢查；披肩、古錢當場說
 * 舊版    : r3.858.0  (2026-12-28)　第 11 章照新順序（分藥、送亡魂、小雪失蹤、後山遺物、下黃泉）；漲潮重做、避潮台用得到；奪回兩岸城改 8 波；潮汐祭重做；同一張圖一次只打一件；說話與打鬥的人原地交接、同一人不再站兩個；普攻漏傷害補回；轉生後外傳不再直接開
 * 舊版    : r3.848.0  (2026-12-26)　身法改 8 系 27 招、身法天賦 7 項重做、劍聖判定補上；第一章加 5 種小型怪與等級調整；33 段任務開場；修幻步三閃飛到地圖邊、招式衝出邊界、合戰大將不下令
 * 舊版    : r3.847.0  (2026-12-26)　第 5 批任務改版：第 3、7、10、11、12 章的玩法與台詞；演出撞圖改排隊；城中一日不會卡住；水妖會搶竹筒
 * 變更    : r3.11.1 神社「名冊」改稱「舊冊」（與第一章尋人告示區分）。
 * 變更    : r3.11.0 新增。第九～十二章主線、抉擇、支線、委託、結局分歧。
 *           頭目：第九章 土蜘蛛｜第十章 綿津見大神｜第十一章 伊邪那美｜第十二章 道摩（立約殿）→ 大禍津日神（終焉高台）。
 *           結局：依小雪好感、人妖關係（各章抉擇）、夥伴心事判定 → 真結局／無名的守護者／暴雨歸來。
 * 依賴    : 53_quest（G.QST）、54_story_a／b。
 * ========================================================================== */
'use strict';
(function () {
  const Q = G.QST, say = Q.say, act = Q.act, F = () => G.SAVE.data.flags, C = k => Q.choice(k), D = id => Q.isDone(id);
  const T = (who, ...ls) => ls.map(l => say(who, l));
  const 蒼 = (...l) => T('蒼真', ...l), 雪 = (...l) => T('小雪', ...l), 丸 = (...l) => T('白丸', ...l);
  /* 人妖關係：偏向妖怪 +1、偏向人類 −1（只算有明確立場的抉擇） */
  Q.bond = () => { let b = 0; const v = { c2_stone: { kappa: 1, east: -1 }, c5_truth: { truth: 1, silence: -1 }, c8_feast: { peace: 1, raid: -1 }, c9_spider: { spare: 1, purge: -1 }, c10_tide: { refuse: 1, offer: -1 } };
    for (const k in v) { const c = C(k); if (c && v[k][c]) b += v[k][c]; } return b; };
  /* r3.709.0：第 5 章明知權太無辜仍讓他頂罪 −1（原本是推理猜錯扣分） */
  Q.xue = () => (G.SAVE.data.xueLove || 0) - (C('c5_truth') === 'silence' ? 1 : 0) + (C('c6_confess') === 'confess' ? 2 : 0) + (C('c10_xue') === 'refuse' ? 2 : 0) + (D('c11_s_relic') ? 1 : 0) + (D('c7_s_xue') ? 1 : 0) + (D('c9_s_song') ? 1 : 0);

  /* r3.843.0：任務現場（356 G.QSTAGE.scene）、台詞過濾（Q.Lx）、那位夥伴同行才說的話（ifp） */
  const nar = t => say('', t), ifp = Q.ifp, Lx = Q.Lx, OBJ = n => 'a/p/objs/obj_' + n + '.webp', SILK = 'a/p/objs/silk_line.webp', SCENE = (q, done, run, o) => G.QSTAGE ? G.QSTAGE.scene(Object.assign({ q, done }, o || {}), run) : done();
  const DECO = d => { const go = () => (G.QSTAGE && G.QSTAGE.DECO ? G.QSTAGE.DECO.push(d) : setTimeout(go, 60)); go(); }, HHY = y => G.HERO_H * G.SC.depth(y);

  /* ======================= 第九章　八絃蛛窟 ======================= */
  /* r3.843.0：染坊倒染料認出真的那條絲 → 布街先救人再剪 → 稻架農家不剪，綁起來留著帶路（台詞在 a/text/ch09.json） */
  const RACK = [[520, 590], [810, 590], [1100, 590]], TIE0 = [1400, 612], top3 = (p, k) => () => [p[0], p[1] - HHY(p[1]) * k];
  Q.add({ id: 'c9_m1', ch: 9, main: true, title: '三條封印絲', desc: '三條粗絲，連著三個地方的封印。', reward: { exp: 380, gold: 260 }, need: () => F().ch9,
    steps: [{ t: 'talk', _si: 0, map: 'W_R09_01', at: 'center', u: 'n_sasane', name: '笹音', pid: 'sasane', text: '在織布工坊問織工', lines: [say('sasane', '織娘大人被拖走的那天，工房裡的線全都自己動了起來。'), say('sasane', '有三條最粗的，一條往雨廊，一條往狐路，一條……往這裡的染坊。'), ...雪('這三條線，連著三個地方的封印。')] },
      { t: 'fn', _si: 1, map: 'W_R09_03', text: '在瀑布染坊找出吸走靈氣的那條絲', lines: [nar('（染坊裡繃著三條絲，粗細都一樣。染缸裡的水，一圈一圈往下沉。）')], run: (q, done) => SCENE(q, done, S => {
        const X = [[470, 640], [836, 612], [1210, 640]], ok = Math.floor(Math.random() * 3), silk = X.map(([x, y]) => S.prop(OBJ('big_silk'), x, y)), tub = S.prop(OBJ('dye_tub'), 836, 770); let busy = 0;
        const cut = i => { const [x, y] = X[i]; S.cut(x, y, 0.8); S.drop(silk[i]); S.prop(OBJ('big_silk_cut'), x, y); S.smoke(x, y, 1.4); };
        const pick = () => X.forEach(([x, y], i) => { if (silk[i].gone) return; S.pt('s' + i, x, y + 14, '蛛絲', () => { if (busy) return; busy = 1; S.rm('s' + i); silk[i].gone = 1; cut(i);
          S.later(24, () => { if (i === ok) return S.say([nar('（變紅的絲斷了。染缸裡的水停住，慢慢漲了回來。）'), ...雪('封印就是這樣鬆的……力氣一點一點被吸走。')], () => S.end());
            S.say([nar('（絲一斷，上頭掉下一窩小蜘蛛。）'), ...雪('這條沒有變色，不是它！')], () => S.fight('小蜘蛛掉下來了', [{ t: ['kogumo'], n: 5 }], () => { busy = 0; })); }); }, { obj: null, free: 1 }); });
        S.say(Q.sl(q, 1), () => S.pt('d', 836, 786, '染料桶', () => { S.rm('d'); S.drop(tub); S.prop(OBJ('dye_tub_spill'), 836, 770); let t = 0; const [x, y] = X[ok];
          /* 紅色順著地面流向真的那條，再一路爬上去 */
          const f = S.every(() => { t++; const k = HHY(700); if (t < 80 && t % 5 === 0) S.fx('fx_foeorb', 'wisp', { x: 836 + (x - 836) * t / 80, y: 770 + (y - 770) * t / 80, size: k * 0.5, tpf: 5, tint: '255,70,50', layer: 'g' });
            if (t === 80) { S.drop(silk[ok]); silk[ok] = S.prop(OBJ('big_silk_red'), x, y, { a: 0 }); S.prop(OBJ('big_silk'), x, y - 0.5); } if (t > 80) silk[ok].a = Math.min(1, (t - 80) / 50);
            if (t === 140) { S.off(f); S.say([nar('（紅色順著水道流過去，被吸進其中一條絲裡。）'), ...雪('變紅了！是那一條！')], pick); } }); }, { obj: null, free: 1 })); }) },
      { t: 'fn', _si: 2, map: 'W_R07_03', text: '在布行街救出被布捲走的人，再剪斷絲', lines: [nar('（掛著的布全被扯向同一邊。布堆裡有人在喊。）'), say('阿紺', '救命！布自己捲起來了！')], run: (q, done) => SCENE(q, done, S => {
        const W = [['n_jinpei', '買布的客人', '我、我只是來挑一塊布……'], ['n_renta', '跑腿的孩子', '鞋子！我的鞋子還在裡面！'], ['n_t_human_townswoman', '阿紺', '我掛了二十年的布，第一次看見它們自己走路。']], P = [[420, 650], [760, 690], [1080, 650]], S0 = [1440, 640];
        S.prop(OBJ('big_silk'), S0[0], S0[1]); let n = 0; const L = P.map(([x, y]) => ({ x0: x, y, p: S.prop(OBJ('cloth_wrapped'), x, y), l: null }));
        L.forEach(o => { o.l = S.line(SILK, () => [o.p.x + 10, o.y - HHY(o.y) * 0.7], () => [S0[0] - 8, S0[1] - HHY(S0[1]) * 0.8], { th: 0.05, y: 600 }); });
        /* 被絲一點一點往外拖 */
        S.every(() => { for (const o of L) if (!o.ok && o.p.x < o.x0 + 170) { o.p.x += 0.22; o.p.jit = Math.sin(S.t * 0.6) * 1.2; if (o.m) o.m.x = o.p.x; } });
        const tail = () => { S.rm('z'); S.cut(S0[0], S0[1], 0.8); S.z.props.filter(z => z.x === S0[0]).forEach(z => S.drop(z)); S.prop(OBJ('big_silk_cut'), S0[0], S0[1]); S.smoke(S0[0], S0[1], 1.4); S.later(20, () => S.say([nar('（絲一斷，整條街的布一起落了下來。）'), ...蒼('兩條了。')], () => S.end())); };
        S.say(Q.sl(q, 2), () => L.forEach((o, i) => { o.m = S.pt('p' + i, o.p.x, o.y + 12, '被布捲住的人', () => { S.rm('p' + i); o.ok = 1; const w = W[n++], x = o.p.x; S.cut(x, o.y, 0.6); S.drop(o.l); S.drop(o.p); S.prop(OBJ('cloth_wrapped_open'), x, o.y); const h = S.who(w[0], w[1], x + 40, o.y + 16, {});
          S.later(16, () => S.say([say(w[1], w[2])], () => { S.walk(h, 150, 740, () => S.gone(h), 2.2); if (n >= 3) S.fight('別讓牠們再捲走人', [{ t: ['kogumo', 'jorogumo'], n: 4 }], () => S.pt('z', S0[0], S0[1] + 14, '粗蛛絲', tail, { obj: null, free: 1 })); })); }, { obj: null, free: 1 }); })); }) },
      { t: 'fn', _si: 3, map: 'W_R03_03', text: '在稻架農家把絲綁上稻架', lines: [nar('（粗絲穿過稻架，拉得架上的草輕輕晃動。）')], run: (q, done) => SCENE(q, done, S => { const R = RACK.map(([x, y]) => S.prop(OBJ('rice_rack'), x, y)); S.prop(OBJ('big_silk'), TIE0[0], TIE0[1]); let i = 2;
        S.every(() => { R.forEach((r, k) => { r.jit = k > i ? 0 : Math.sin(S.t * 0.5 + k) * 1.6; }); });
        const next = () => { if (i < 0) return S.later(20, () => S.say([nar('（絲繃得緊緊的，稻架嘎吱作響，可是沒有再往外滑。）'), ...蒼('往北走。')], () => { F().c9tie = 1; G.SAVE.markDirty(); S.end(); if (G.QSTAGE.decoRe) G.QSTAGE.decoRe('W_R03_03'); }));
          const p = RACK[i], from = i === 2 ? TIE0 : RACK[i + 1]; S.pt('t', p[0], p[1] + 14, '綁上稻架', () => { S.rm('t'); S.line(SILK, top3(from, i === 2 ? 0.9 : 0.95), top3(p, 0.95), { th: 0.08, y: 592 }); G.SC.shake = 3; i--; const w = i; S.fight('擋住來搶絲的蜘蛛兵', [{ t: ['kogumo', 'kumohei'], n: w === 1 ? 3 : 4 }], next); }, { obj: null, free: 1 }); };
        S.say(Q.sl(q, 3), next); }) }] });
  /* 綁著的絲留在稻架農家，一直到谷底那一聲「錚」 */
  DECO({ map: 'W_R03_03', when: () => !!F().c9tie && !D('c9_m3'), props: RACK.map(([x, y]) => [OBJ('rice_rack'), x, y]).concat([[OBJ('big_silk'), TIE0[0], TIE0[1]]]),
    get lines() { return [[SILK, top3(TIE0, 0.9)(), top3(RACK[2], 0.95)(), { th: 0.08, y: 592 }], [SILK, top3(RACK[2], 0.95)(), top3(RACK[1], 0.95)(), { th: 0.08, y: 592 }], [SILK, top3(RACK[1], 0.95)(), top3(RACK[0], 0.95)(), { th: 0.08, y: 592 }]]; } });
  DECO({ map: 'W_R03_03', when: () => !!F().c9tie && D('c9_m3') && !D('c9_b_thread'), props: RACK.map(([x, y]) => [OBJ('rice_rack'), x, y]).concat([[OBJ('big_silk_cut'), TIE0[0], TIE0[1]]]) });
  Q.add({ id: 'c9_m2', ch: 9, main: true, after: 'c9_m1', title: '北方的織娘', desc: '絲線指向北方的雪原。', reward: { exp: 380, gold: 260 }, mig: { v: 1, m: [0, 1, 3] },
    steps: [{ t: 'talk', _si: 0, map: 'hub_city', at: 'center', dx: 150, dy: -4, u: null, name: '時雨', pid: 'shigure', text: '回渡口找時雨，前往雪原', lines: [say('shigure', '這幾夜港口都封了。你那團線上結的是北岸的霜，我認得那片淺灘。'), say('shigure', '……不過，絲線指著那裡的話，我就破例一次。')] },
      /* r3.843.0：先沿著雪裡的絲一路找過去 */
      { t: 'fn', _si: 1, map: 'D_EZO_03', text: '沿著雪裡的絲找人', lines: [nar('（雪地裡的絲線繃向前方，蒼真停住腳步。）')], run: (q, done) => SCENE(q, done, S => { S.prop(OBJ('snow_cocoon'), 836, 600); corners(S);
        S.say(Q.sl(q, 1), () => S.pt('a', 330, 640, '雪底下的絲', () => S.say([nar('（絲埋在雪底下，拉起來還在動。）'), ...蒼('往裡面去了。')], () => { S.rm('a');
          S.pt('b', 560, 742, '掉在雪上的梭子', () => S.say([nar('（雪上有拖過的痕跡，旁邊掉著一支織布的梭子。）'), ...雪('是織娘的東西……她一路都在留記號。')], () => { S.rm('b');
            S.pt('c', 700, 660, '前面的雪地', () => { S.cam(800, 560); S.later(40, () => S.say([nar('（前面的雪地中央，立著一個白色的繭。）'), ...雪('蒼真，那裡面有人！')], () => { S.cam(); S.end(); })); }, { obj: null, free: 1 }); }), { obj: 'img:obj_shuttle', free: 1 }); }), { obj: 'img:obj_snow_stake', free: 1 })); }) },
      /* r3.796.0：靠近她才能割斷絲線（進度條），蜘蛛兵一直撲上來重新纏絲；過半時絡新婦現身；割完繭破、織娘脫身 */
      { t: 'fn', _si: 'n0', map: 'D_EZO_03', at: 'center', text: '割斷蛛絲，救出織娘', run: (q, done) => SCENE(q, done, S => { corners(S);
        S.guard({ p: [836, 600], prop: { k: 'snow_cocoon', src: OBJ('snow_cocoon'), wk: COC, base: 1 }, channel: 1, dur: 32, foes: ['kumohei', 'jorogumo'], maxN: 5, every: 420, sigil: false, aura: false, shards: false, inflow: false, marks: [25, 50, 75], fin: 'free', cam: 1.4,
          title: '救出織娘', sub: '靠近她，割斷蛛絲', barLabel: '割斷蛛絲', doneTitle: '救出織娘了', voice: 'xue',
          lines: { far: '靠近織娘才能割斷蛛絲！', near: '蜘蛛又在纏絲了！', hit: { who: 'xue', text: '絲又纏上來了！' }, 25: { who: 'xue', text: '斷了一根！再來！' }, 50: { who: 'shiro', text: '大的來了。……絡新婦。' }, 75: { who: 'xue', text: '快好了，撐住！' } } }, () => { F().c9coc = 1; G.SAVE.markDirty(); S.end(); if (G.QSTAGE.decoRe) G.QSTAGE.decoRe('D_EZO_03'); }); }) },
      { t: 'talk', _si: 2, map: 'D_EZO_03', at: 'center', dx: -100, dy: 40, u: 'n_chikage', name: '織娘・八絃', text: '和織娘說話', lines: [say('yatsuo', '……你們來了。'), say('yatsuo', '土蜘蛛要我織一張網，網住全國的封印，把力量全部拉到一個地方。'), say('yatsuo', '那個地方是深山的谷底盆地。……道摩在那裡等著。')] },
      /* r3.843.0：送她回城，母女見面 */
      { t: 'fn', _si: 'n1', map: 'hub_city', text: '送織娘回兩岸城', run: (q, done) => SCENE(q, done, S => { const g = S.who('n_yuzukichi', '織娘之女', 1010, 640, { pid: 'weaver_girl', face: -1 }), m = S.who('n_chikage', '織娘・八絃', 740, 640, { pid: 'yatsuo', face: 1 });
        S.cam(860, 600); S.later(50, () => S.walk(g, 768, 644, () => { S.face(g, -1); S.later(12, () => S.say([nar('（女孩丟下手裡的絲，撲進八絃懷裡。）'), say('weaver_girl', '娘！'), say('yatsuo', '手怎麼都是傷……妳一直抓著那團線？'), say('weaver_girl', '我怕一放手，就找不到妳了。'), say('yatsuo', '……不用抓了。娘回來了。'), say('yatsuo', '蒼真，去蛛窟的時候叫我。那裡的小傢伙認得我。')], () => { S.cam(); S.end(); })); }, 2.6)); }, { quiet: false }) }] });
  const COC = 259 / 256, corners = S => { for (const [x, y] of [[640, 560], [1040, 560], [620, 690], [1060, 690]]) { S.prop(OBJ('snow_stake'), x, y, { wk: 0.8 }); S.line(SILK, () => [x, y - HHY(y) * 0.6], () => [836 + (x < 836 ? -14 : 14), 600 - HHY(600) * 0.8], { th: 0.05 }); } };
  DECO({ map: 'D_EZO_03', when: () => !!F().c9coc, props: [[OBJ('snow_cocoon_open'), 836, 600]] });
  Q.add({ id: 'c9_m3', ch: 9, main: true, after: 'c9_m2', title: '谷底的道摩', desc: '第一次正面面對道摩。', reward: { exp: 420, gold: 300 },
    steps: [{ t: 'cut', map: 'Q_mountain_valley', lines: [say('doma', '（谷底盆地的中央，一個穿黑衣的陰陽師靜靜站著。）……終於見面了，守珠者的守護者。'), say('doma', '我叫道摩。三百年前，我也是神社的人。'), say('doma', '我親眼看著初代的器走進寶珠，消失。……那時候，誰也沒有救她。'), say('doma', '所以這一次，我要自己成為器。讓那個孩子……活下去。'), ...雪('……什麼？'), say('doma', '可惜，你們不會相信我。')] },
      { t: 'kill', map: 'Q_mountain_valley', at: 'center', n: 1, foes: ['kuroonmyo'], elite: '道摩（分身）', eliteSub: '打倒分身，救回小雪', text: '擊退道摩的分身', cutAt: /「錚」的一聲/ },
      { t: 'cut', map: 'Q_mountain_valley', lines: [say('doma', '……不錯。'), say('doma', '我們會在立約殿再見。到時候，你得選——讓她消失，還是讓我取代她。'), ...雪('（小雪跪在地上，手指透明得能看見地板。）……蒼真，他說的……是真的嗎？')] }] });
  Q.add({ id: 'c9_m4', ch: 9, main: true, after: 'c9_m3', title: '蛛窟的抉擇', desc: '土蜘蛛的巢裡，還有許多幼蛛。', reward: { exp: 200 }, mig: { v: 1, m: [2] },
    /* r3.843.0：湖畔水閘看絲往哪裡去 → 守住八絃哼歌安撫小蜘蛛 → 原本的抉擇 */
    steps: [{ t: 'look', _si: 'n0', map: 'W_R09_06', at: [1240, 540], pin: 1, obj: null, label: '纏滿蛛絲的絞盤', text: '在湖畔水閘看絲往哪裡去', lines: [nar('（絞盤上纏滿了蛛絲。絲的另一頭，往東邊的山崖去了。）'), ...雪('三條絲都從這裡過去……再往前，就是牠的窩。'), ...蒼('收力氣的走了。剩下扯線的。')] },
      { t: 'fn', _si: 'n1', map: 'W_R09_07', text: '在崖邊茶屋守住八絃', run: (q, done) => SCENE(q, done, S => { const h = S.who('n_chikage', '織娘・八絃', 900, 700, { pid: 'yatsuo', face: 1 }), K = []; let calm = 0;
        for (let i = 0; i < 11; i++) K.push(S.pet('kogumo', 1180 + (i % 4) * 78 + (i % 2) * 20, 625 + Math.floor(i / 4) * 62 + (i % 3) * 8, 0.32 + (i % 3) * 0.05));
        S.every(() => { const k = calm * K.length; K.forEach((n, i) => { if (i >= k) return; const a = i / K.length * 6.283, tx = 900 + Math.cos(a) * (70 + (i % 3) * 22), ty = 712 + Math.sin(a) * 34, dx = tx - n.x, dy = ty - n.y, d = Math.hypot(dx, dy); if (d > 3) { n.x += dx / d * 1.5; n.y += dy / d * 1.1; n.face = Math.sign(dx) || 1; } }); if (G.QSTAGE.R) calm = Math.max(calm, G.QSTAGE.R.prog >= 75 ? 0.75 : G.QSTAGE.R.prog >= 50 ? 0.5 : G.QSTAGE.R.prog >= 25 ? 0.25 : 0); });
        S.say([nar('（洞口擠滿了小蜘蛛，一隻疊著一隻，擋著不讓人過。）'), ...蒼('……牠們不是要咬人。在發抖。'), say('yatsuo', '裡面那隻，是帶大牠們的。牠們以為你們是來殺牠的。'), say('yatsuo', '讓我哼首歌。牠們在工房聽過，會認得。')], () =>
          S.guard({ who: h, dur: 34, foes: ['kumohei', 'jorogumo'], maxN: 4, every: 330, dist: 380, side: -1, sigil: false, aura: false, shards: false, inflow: false, fin: 'calm', cam: 0.8, title: '守住八絃', sub: '別讓被黑符控制的蜘蛛靠近她', barLabel: '哼歌', doneTitle: '小蜘蛛安靜下來了',
            lines: { near: '大蜘蛛靠近八絃了！', hit: '……！別過來、別嚇到牠們！', 25: '……乖，不怕。', 50: '對，到我這邊來。', 75: '再一下，牠們快睡著了。' } }, () => { calm = 1; S.later(110, () => S.say([nar('（小蜘蛛一隻一隻安靜下來，退到八絃腳邊。）')], () => S.end())); })); }) },
      { t: 'choice', _si: 0, map: 'W_R09_07', at: 'west_arrival', dx: 160, u: 'n_chikage', name: '織娘・八絃', key: 'c9_spider', text: '要怎麼處理蛛窟裡的幼蛛？', lines: [say('yatsuo', '土蜘蛛被道摩利用了。巢裡的幼蛛……什麼都不知道。'), say('magoroku|巡檢孫六', '全燒了！留著遲早是禍害！')],
      opts: [{ label: '放過幼蛛，讓八絃照顧', v: 'spare', lines: [say('yatsuo', '……我會教牠們織布，而不是織網。')] }, { label: '全部清除', v: 'purge', lines: [say('magoroku|巡檢孫六', '這才對。'), say('yatsuo', '（八絃別過頭去。）')] }] }] });
  Q.add({ id: 'c9_s_hayate', ch: 9, title: '天狗族的叛徒', desc: '颯的師父被說成是天狗族的叛徒。', reward: { exp: 360, item: [11, 3] },
    giver: { map: 'W_R04_04', at: 'center', dx: 100, u: 'n_t_tengu_elder', name: '天狗長者', pid: 'tengu_elder', need: () => F().ch9, lines: [say('tengu_elder', '颯的師父……三百年前，被族裡當成叛徒趕出去。'), say('tengu_elder', '因為他幫了一個人類女子。……那個女子，就是三百年前走進寶珠的巫女。')] },
    steps: [{ t: 'talk', map: 'Q_field_seal_forest', at: 'center', u: null, name: '颯', pid: 'hayate', text: '到神社後山找颯', lines: [say('hayate', '……我聽說了。'), say('hayate', '族裡說他是叛徒。……可是他只是想救她。'), say('hayate', '跟現在的你一樣。')] }] });
  Q.add({ id: 'c9_s_song', ch: 9, title: '織女的歌', desc: '八絃想把一首歌織進布裡，送給小雪。', reward: { exp: 300, mat: { cloth: 5 } },
    giver: { map: 'W_R09_01', at: 'center', dx: 120, u: 'n_chikage', name: '織娘・八絃', need: () => D('c9_m2'), lines: [say('yatsuo', '我想織一條披肩給那位巫女。'), say('yatsuo', '可是要織進「歌」，得有月下芒草的絲。')] },
    steps: [{ t: 'gather', map: 'Q_night_susuki', text: '到月夜芒草溪收集發光的芒草絲', spots: [{ at: 'west_arrival', dx: 140, label: '芒草絲' }, { at: 'east_arrival', dx: -140, label: '芒草絲' }] },
      { t: 'talk', map: 'W_R09_01', at: 'center', dx: 120, u: 'n_chikage', name: '織娘・八絃', text: '把芒草絲交給八絃', lines: [say('yatsuo', '月下的芒草……好，就是這個光。你們坐一下，很快。'), nar('（梭子來來回回。發光的絲，一點一點變成了布。）'), say('yatsuo', '好了。小巫女，過來。這條是給妳的。'), nar('（小雪披上披肩，淡淡的歌聲從肩頭傳來。）'), ...雪('……好暖。', '蒼真，你聽，是那首歌。', '「河啊河，你從山上來」。')] }] });
  Q.add({ id: 'c9_s_bounty', ch: 9, title: '賞金首・黑符陰陽師之首', desc: '奉行所懸賞道摩的副手。', reward: { gold: 500, exp: 400 },
    giver: { map: 'hub_city', at: 'gate', dx: 60, u: 'n_t_human_guard', name: '巡檢孫六', pid: 'magoroku', need: () => D('c9_m3'), lines: [say('magoroku', '道摩的副手，綽號「黑符」，出現在共岸的河灣。'), say('magoroku', '賞金五百。……拜託了，城裡的人都怕了。')] },
    steps: [{ t: 'kill', map: 'W_R02_06', at: 'center', n: 4, foes: ['kuroonmyo', 'kageshinobi'], elite: '黑符', text: '討伐黑符' }] });
  Q.add({ id: 'c9_s_cat', ch: 9, title: '貓又的主人', desc: '城東的貓又，在找三百年前的主人。', reward: { gold: 200, exp: 260 },
    giver: { map: 'hub_city', at: 'east_arrival', dx: -240, u: 'n_a_cat', name: '貓又', pid: 'nekomata', need: () => F().karakasaHome, lines: [say('nekomata', '喵。……人類，你身上有神社的味道。'), say('nekomata', '我的主人是神社的巫女。三百年前，她說「等我回來」。')] },
    steps: [{ t: 'talk', map: 'hub_shrine', at: 'archive_stand', u: 'n_t_human_elder', name: '茂兵衛爺', pid: 'mohei', text: '到神社舊冊查巫女的名字', lines: [say('mohei', '三百年前的巫女……舊冊上只寫了一個字：「器」。'), say('mohei', '名字的地方，是空白的。'), say('mohei', '她沒有名字。器，是不需要名字的。')] },
      { t: 'talk', map: 'hub_city', at: 'east_arrival', dx: -240, u: 'n_a_cat', name: '貓又', pid: 'nekomata', text: '告訴貓又', lines: [say('nekomata', '……沒有名字？'), say('nekomata', '不對。她有名字。她叫我「小黑」的時候，我也叫過她的名字。'), say('nekomata', '……她叫「雪」。')] }] });
  Q.add({ id: 'c9_after', ch: 9, main: true, postBoss: true, silent: true, title: '後日談・網', need: () => F().boss_W_R09_07, reward: { exp: 300 },
    steps: [{ t: 'cut', home: 1, map: 'hub_shrine', text: '和小雪一起回神社', lines: () => [...雪('蒼真。道摩說的話……我想了很久。', '如果他取代我成為器，我就能活下來。', '可是那樣，他會變成什麼？'), D('c9_s_cat') ? say('soma', '……貓又說，三百年前那位巫女，名字也叫「雪」。') : say('soma', '……我不知道。'), ...雪('……')] }] });
  Q.add({ id: 'c9_b_thread', ch: 9, boss: true, postBoss: true, title: '絲線修補', desc: '八絃要修補各地被扯壞的封印絲。', reward: { gold: 360, exp: 380 },
    giver: { map: 'W_R09_05', at: 'center', u: 'n_chikage', name: '織娘・八絃', need: () => F().boss_W_R09_07, lines: [say('yatsuo', '網拆掉了，可是各地的封印絲也斷得一塌糊塗。'), say('yatsuo', '幫我把斷絲接回去吧。')] },
    /* r3.843.0：爐殿先放下擋板、書庫先撐住書架，才接得上 */
    steps: [{ t: 'fn', _si: 0, map: 'W_R05_04', text: '接回炭里爐殿的封印絲', lines: [say('soma', '（你把絲線繞回柱上，絲線發出一聲輕響。）')], run: (q, done) => SCENE(q, done, S => { const P = [960, 610], cut = S.prop(OBJ('seal_silk_cut'), P[0], P[1]); let shut = 0;
        S.every(() => { if (shut || S.t % 26) return; const k = HHY(560); S.fx('fx_common', 'skill_fire_ground_a', { x: 836 + (Math.random() - 0.5) * 30, y: 560, size: k * (1.1 + Math.random() * 0.5), by: 'w', anc: 'b', tpf: 4, add: 1 }); });
        S.pt('s', P[0], P[1] + 14, '斷掉的封印絲', () => { if (!shut) return S.say([nar('（斷掉的絲垂在爐口上方。火一竄起來，絲就往後縮。）'), ...蒼('火太大，一靠近就燒焦了。先把擋板放下來。')]); S.rm('s'); S.drop(cut); S.prop(OBJ('seal_silk_cut_fixed'), P[0], P[1]); S.later(16, () => S.say(Q.sl(q, 0), () => S.end())); }, { obj: null, free: 1 });
        S.pt('b', 836, 586, '爐口的擋板', () => { S.rm('b'); shut = 1; S.smoke(836, 560, 2); G.SC.shake = 3; S.say([nar('（擋板落下來，火一下子變小了。）')]); }, { obj: null, free: 1 }); }, { quiet: false }) },
      { t: 'fn', _si: 1, map: 'W_R06_03', text: '接回雲上書庫的封印絲', lines: [say('soma', '（書庫的書架輕輕一震，回到原位。）')], run: (q, done) => SCENE(q, done, S => { const P = [836, 650], cut = S.prop(OBJ('seal_silk_cut'), P[0], P[1]), B = [[560, 640, 'shelf_heaven'], [1110, 640, 'shelf_human']].map(([x, y, n]) => S.prop(OBJ(n), x, y)); let n = 0;
        S.every(() => { for (const b of B) b.jit = b.ok ? 0 : Math.sin(S.t * 0.35 + b.x) * 3.2; });
        S.pt('s', P[0], P[1] + 14, '斷掉的封印絲', () => { if (n < 2) return S.say([nar('（書架一直晃。絲一拉，整排都會倒。）'), ...雪('先把兩邊撐住，再來接。')]); S.rm('s'); S.drop(cut); S.prop(OBJ('seal_silk_cut_fixed'), P[0], P[1]); S.later(16, () => S.say(Q.sl(q, 1), () => S.end())); }, { obj: null, free: 1 });
        B.forEach((b, i) => S.pt('b' + i, b.x, b.y + 14, '搖晃的書架', () => { S.rm('b' + i); b.ok = 1; n++; S.smoke(b.x, b.y, 1); G.SC.shake = 2; }, { obj: null, free: 1 })); }, { quiet: false }) },
      { t: 'talk', _si: 2, map: 'W_R09_05', at: 'center', u: 'n_chikage', name: '織娘・八絃', text: '回報八絃', lines: [say('yatsuo', '接好了。……這張網，以後只用來保護人。')] }] });

  Q.trip.D_EZO_03 = { label: '驛馬・寒風雪原', who: '時雨', ask: '絲線指著北方的雪原。要出發嗎？', text: '你們順著絲線，一路往北……', need: () => Q.active('c9_m2') && Q.cur('c9_m2') && Q.cur('c9_m2').map === 'D_EZO_03' };

  /* ======================= 第十章　珊瑚海灘 ======================= */
  const LOG = OBJ('drift_log'), SPL = (S, x, y, k) => S.fx('b_gd_jorm', 'jor_fx_splash', { x, y: y + 6, size: HHY(y) * (k || 1.2), by: 'w', anc: 'b', tpf: 3 });
  /* 三種潮：0 早潮（往海裡）、1 午潮（推回東岸）、2 夜潮（帶到西岸）；水道 x 626～1276 */
  function tide10(q, done) { SCENE(q, done, S => { S.noTide(); const H = G.H, L0 = 640, R0 = 1262, S0 = [1430, 690], LEN = [300, 300, 460], im = S.img('a/p/objs/tide_water.webp'); let ph = 1, t = 0, bad = 0, over = 0, wet = 0, a = 1; H.x = S0[0]; H.y = S0[1]; H.face = -1;
      const mi = S.who('n_migiwae', '汀江', 1530, 660, { pid: 'migiwae', face: -1 }); S.z.tide = () => [ph, over];
      S.draw('g', c => { const m = im(); if (!m || a <= 0) return; c.globalAlpha = a * (0.93 + 0.07 * Math.sin(G.t * 0.04)); c.drawImage(m, 560 + Math.sin(G.t * 0.03) * 5, 474, 780, 440); });
      const W = [[720, 560], [860, 700], [1000, 590], [1130, 740], [790, 800], [1180, 620]].map(([x, y]) => S.prop(LOG, x, y, { wk: 0.62, a: 0 }));
      S.every(() => { if (over === 2) { a = Math.max(0, a - 1 / 80); W.forEach(n => { n.a = Math.min(n.a, a); }); return; } const inW = H.x > L0 && H.x < R0; if (!(ph === 2 && inW)) t++; if (t > LEN[ph]) { t = 0; ph = (ph + 1) % 3; }
        const d = [[0.1, -1.0], [1.7, 0], [-1.7, 0]][ph]; for (const n of W) { n.x += d[0]; n.y += d[1] * 0.8; if (n.x < L0 + 20) n.x = R0 - 30; if (n.x > R0 - 20) n.x = L0 + 30; if (n.y < 500) n.y = 850; n.face = d[0] > 0 ? -1 : 1; const e = Math.min(1, (n.x - L0) / 60, (R0 - n.x) / 60, (n.y - 490) / 40, (870 - n.y) / 40); n.a += (Math.max(0, e) - n.a) * 0.08; n.z = Math.sin(G.t * 0.06 + n.x) * 2; }
        if (S.t % 22 === 0) { const x = L0 + 60 + Math.random() * (R0 - L0 - 120), y = 540 + Math.random() * 290, k = HHY(y), vx = d[0] * 1.5, vy = d[1] * 1.3; S.fx('b_kappa', 'kappataisho_tide_wave', { x, y, size: k * 1.1, by: 'w', anc: 'b', tpf: 7, a: 0.75, flip: d[0] < 0, at: u => [x + vx * u, y + vy * u, 0] }); }
        if (over) return; if (!inW) { wet = 0; if (H.x <= L0 && !over) { over = 1; far(); } return; }
        if (++wet % 14 === 1) SPL(S, H.x, H.y, 0.7); if (ph === 2) { H.x -= 0.9 * G.SC.depth(H.y); return; }
        /* 潮不對：被沖回來 */
        over = 1; bad++; SPL(S, H.x, H.y, 2.2); G.SC.shake = 7; const x0 = H.x, y0 = H.y; let k = 0; const f = S.every(() => { k++; const u = Math.min(1, k / 34); H.x = x0 + (S0[0] - x0) * u; H.y = y0 + (S0[1] - y0) * u; if (k % 6 === 0) SPL(S, H.x, H.y, 1.1); if (u < 1) return; S.off(f); over = 0; wet = 0; H.face = -1;
          const L = Lx(bad === 1 ? ifp('hayate', '哈！你剛剛像一根木頭！') : bad === 2 ? ifp('shiro', '……看浮木。它往哪漂，水就往哪走。') : null)(); if (L.length) S.say(L); }); });
      const far = () => { S.prop(OBJ('miko_plaques_old'), 330, 560, { wk: 1.5 }); S.prop(OBJ('tide_rocks'), 520, 800, { wk: 1.1 }); S.prop(OBJ('rope_pile'), 522, 803, { wk: 0.5 }); S.act(mi, n => { n.x = 700; n.y = 700; }); S.walk(mi, 470, 640, null, 1.6);
        S.pt('k', 330, 580, '六塊木牌', () => { S.rm('k'); S.walk(mi, 410, 610, null, 1.6); S.say(Lx(nar('（礁石下的木架上，掛著六塊木牌。字被海風磨得很淡。）'), 雪('（一塊一塊擦乾淨）阿波。小夜。源太……這是人的名字。'), say('migiwae', '……以前潮亂的時候，送出去的人。'), 蒼('潮有因為這樣變好嗎？'), say('migiwae', '……沒有。所以才有六塊。'),
            ifp('shion', '（從頭看到尾，又看了一遍）……沒有我娘的名字。'), { who: 'xue', text: '汐音……', cond: { party: 'shion' } }, ifp('shion', '沒事。我只是，先記著。')), () =>
          S.pt('r', 522, 818, '船繩', () => { S.rm('r'); S.say(Lx(nar('（礁石上綁著一條新的船繩。打的是水軍的結。）'), 蒼('碎片是從這裡被運走的。去找水軍。')), () => { over = 2; S.later(80, () => S.end()); }); }, { obj: null, free: 1 })); }, { obj: null, free: 1 }); };
    }); }
  Q.add({ id: 'c10_m1', ch: 10, main: true, title: '三種潮汐', desc: '漁港的潮汐亂了。', reward: { exp: 420, gold: 300 }, need: () => F().ch10,
    steps: [{ t: 'talk', map: 'W_R10_01', at: 'center', u: 'n_migiwae', name: '汀江', pid: 'migiwae', text: '在泊岸漁港聽漁民說明', lines: [say('migiwae', '早潮、午潮、夜潮，三種潮汐全都亂了。'), say('migiwae', '船出不去，魚也不來。祭司說，海神要祭品。'), say('shion', '……我娘當年，就是這樣被帶走的。')] },
      { t: 'gather', _si: 1, map: 'W_R10_04', text: '在潮見舞台觀察三種潮', spots: [{ at: 'west_arrival', dx: 160, label: '早潮之柱', lines: [say('soma', '（早潮的柱子上，刻著一條斷掉的鎖鏈。）')] }, { at: 'center', label: '午潮之柱', lines: [say('soma', '（午潮的柱子上，貼著一張黑符。）')] }, { at: 'east_arrival', dx: -160, label: '夜潮之柱', lines: [say('soma', '（夜潮的柱子已經裂開，裡面空空的。）'), ...雪('原本鎮住潮汐的……是寶珠的碎片。被拿走了。')] }] },
      /* r3.847.0：曬網礁岸——看浮木往哪漂，等「帶人過」的那種潮走到對面；走錯會被沖回來。對面有六塊舊木牌、水軍的船繩 */
      { t: 'fn', _si: 'n1', map: 'W_R10_03', text: '看浮木往哪裡漂，走到對面的礁石', run: tide10 }] });
  { const step = () => Q.active('c10_m1') && Q.cur('c10_m1') && Q.cur('c10_m1')._si === 1;   /* 三根柱子後面的海：浮木各往一邊漂 */
    DECO({ map: 'W_R10_04', when: step, props: [[LOG, 1070, 300, { wk: 0.3 }], [LOG, 1242, 300, { wk: 0.3 }], [LOG, 1410, 300, { wk: 0.3 }]], who: [['n_migiwae', '汀江', 350, 590, ['早潮送人走，午潮推人回，夜潮帶人過。'], { pid: 'migiwae', face: -1 }]],
      tick: L => { const t = (G.t % 300) / 300, a = Math.min(1, t * 5, (1 - t) * 5); L.forEach((n, i) => { n.a = a; const x = [1070, 1242, 1410][i]; if (i === 0) { n.x = x + 14; n.y = 318 - 62 * t; } else if (i === 1) { n.x = x; n.y = 262 + 58 * t; } else { n.x = x + 90 - 190 * t; n.y = 300; } }); } }); }
  Q.add({ id: 'c10_m2', ch: 10, main: true, after: 'c10_m1', title: '礁島水軍', desc: '寶珠碎片落到了水軍手上。', reward: { exp: 420, gold: 320 },
    steps: [{ t: 'kill', map: 'Q_reef_naval_base', at: 'center', n: 7, foes: ['bandit_knife', 'nobushi', 'bandit_archer'], eliteT: 'bandit_leader', elite: '水軍大將', text: '登上水軍礁島，擊退水軍' },
      { t: 'look', map: 'Q_reef_naval_base', at: 'center', dx: 120, label: '水軍的寶箱', text: '調查寶箱', lines: [say('soma', '（寶箱裡是半顆寶珠碎片，和一封信：「以碎片換千扇紙，道摩」。）'), say('shion', '……長壁姬的紙，是用這個換的。')] }] });
  function shore10(q, done) { SCENE(q, done, S => { S.noTide(); const H = G.H, off = C('c10_tide') === 'offer', w = S.sea(0, 474, 884); let up = 0, wave = 0; if (H.x < 1180) { H.x = 1420; H.y = 640; H.face = -1; }
      const STAIR = [[1530, 470], [1560, 392], [1508, 318], [1462, 262]], SP = [[1462, 262], [1486, 292], [1512, 326], [1542, 362]], BO = [[880, 545, 1], [1060, 640, -1], [560, 590, 1]].map(([x, y, f]) => S.prop(OBJ('carrier_boat'), x, y, { wk: 1.5, face: f })); S.prop(OBJ('fish_ground'), 700, 660, { wk: 0.9 }); S.prop(OBJ('fish_ground'), 560, 770, { wk: 0.8, face: -1 }); S.prop(OBJ('fish_basket'), 660, 640, { wk: 0.5 });
      const P = [['f', 'n_sumi', '漁婦', 770, 650, [say('漁婦', '你看！魚都留在地上了！這麼大一條！'), ...蒼('魚明天還有。先上石階。')]], ['o', 'n_gen', '老漁夫', 1010, 760, [say('老漁夫', '我在海邊住了六十年，沒看過水退這麼遠。'), ...蒼('那怎麼不走？'), say('老漁夫', '……腿在抖啊。你扶我一下。')]],
        ['b', 'n_renta', '哥哥', 420, 640, [say('哥哥', '我妹的貝殼還在那邊！'), ...雪('貝殼我幫你記著。先牽好妹妹。')]], ['s', 'n_yuzukichi', '妹妹', 330, 720, [say('妹妹', '姊姊，海去哪裡了？'), ...雪('……去跑步。等一下就跑回來了。我們先到上面等它。')]]];
      const go = P.map(([id, u, n, x, y, L], i) => { const h = S.who(u, n, x, y, { face: -1 }), g = { h, on: 0, up: 0, i }; S.pt(id, x, y + 4, n, () => { S.rm(id); S.face(h, H.x < x ? -1 : 1); S.say(L, () => { g.on = 1; S.follow(h, true); G.UI.toast('帶大家走上石階'); }); }, { obj: null, kind: 'talk' }); return g; });
      const climb = g => { g.up = 1; const n = up++, e = SP[n]; S.follow(g.h, false); const leg = k => { const p = STAIR[k]; if (!p || p[1] <= e[1]) return S.walk(g.h, e[0], e[1], () => { S.face(g.h, -1); g.ok = 1; if (go.every(z => z.ok)) S.later(20, crash); }, 1.5); S.walk(g.h, p[0], p[1], () => leg(k + 1), 1.5); }; leg(0); };
      S.every(() => { if (!wave) { w.x = Math.min(240, S.t * 0.09); } for (const g of go) if (g.on && !g.up && g.h.n && Math.hypot(g.h.n.x - 1500, (g.h.n.y - 500) * 1.2) < 210 && H.x > 1330) climb(g); if (wave && off) BO.forEach((n, i) => { if (w.x > n.x + 40) { n.z = 5 + Math.sin(G.t * 0.05 + i) * 4; n.x += Math.sin(G.t * 0.02 + i) * 0.12; } }); });
      /* 浪回來：獻＝停在石階前，擱淺的船浮起來；拒＝打過整片礁石灘，水花噴到石階上 */
      const crash = () => { wave = 1; H.face = -1; if (H.x < 1440) { S.smoke(H.x, H.y, 0.8); H.x = 1480; H.y = 520; } S.cam(1120, 560); G.SC.shake = 5; let t = 0; const X1 = off ? 1370 : 1430, f = S.every(() => { t++; w.x = Math.min(X1, w.x + (off ? 5.2 : 8.5)); if (t % 9 === 0 && w.x < X1) for (const y of [560, 690, 820]) { const k = HHY(y), y1 = y + Math.random() * 30; S.fx('b_gd_jorm', 'jor_fx_tidal_wave', { x: w.x - 30, y: y1, size: k * (off ? 2.0 : 3.0), by: 'w', anc: 'b', tpf: 4, a: 0.95 }); }
          if (!off && w.x < X1) { G.SC.shake = Math.max(G.SC.shake || 0, 5); BO.forEach((n, i) => { if (w.x > n.x) { n.x += 2.4; n.z = 6; n.rot = 0; } }); }
          if (w.x >= X1 && !w.hit) { w.hit = 1; for (const [x, y, k] of off ? [[1400, 540, 1.4], [1390, 700, 1.6]] : [[1440, 470, 2.6], [1530, 400, 2.4], [1420, 620, 3], [1500, 520, 2.4]]) SPL(S, x, y, k); G.SC.shake = off ? 4 : 12;
            S.later(off ? 90 : 60, () => S.say(off ? [nar('（一整片浪湧上來，停在石階前。擱淺的船，一艘一艘浮了起來。）'), say('漁婦', '……船。船浮起來了！')] : [nar('（浪打過整片礁石灘，水花一直噴到石階上。）'), say('老漁夫', '……我剛才，就站在那裡。')], () => { S.off(f); S.cam(); const g = S.every(() => { w.x -= 6; if (w.x < 0) { S.off(g); S.end(); } }); })); } }); }; }); }
  Q.add({ id: 'c10_m3', ch: 10, main: true, after: 'c10_m2', title: '海神的要求', desc: '海神出現在珊瑚海灘。', reward: { exp: 440, gold: 320 }, mig: { v: 1, m: [0, 2] },
    steps: [{ t: 'choice', _si: 0, map: 'W_R10_05', at: 'center', u: 'n_migiwae', name: '汀江', pid: 'migiwae', key: 'c10_tide', text: '要把寶珠碎片獻給海神嗎？', lines: [say('watatsumi', '（海面上浮出一個巨大的影子。）人類。把碎片還來，潮汐就會回來。'), say('migiwae', '獻了吧！漁港的人快撐不下去了！'), ...雪('碎片給了海神，道摩就拿不到。可是封印……就少了一角。')],
      opts: [{ label: '獻給海神', v: 'offer', lines: [say('watatsumi', '……善。'), say('migiwae', '潮回來了！')] }, { label: '拒絕，與海神談判', v: 'refuse', lines: [say('watatsumi', '……人類，竟敢拒絕我？'), say('shion', '海神大人，請聽我說！')] }] },
      /* r3.847.0：海水先退得很遠再打回來——把礁石灘上的四個人帶上石階 */
      { t: 'fn', _si: 'n1', map: 'W_R10_03B', text: '把礁石灘上的人帶上石階', run: shore10 },
      { t: 'choice', _si: 1, map: 'W_R10_05', at: 'center', dx: 120, u: null, name: '綿津見', pid: 'watatsumi', key: 'c10_xue', text: '海神提出另一個條件', lines: [say('watatsumi', '……那孩子。'), say('watatsumi', '守珠的巫女。讓她留在海裡，代替寶珠鎮住潮汐。這樣，誰都不用打仗。'), ...雪('……我？')],
      opts: [{ label: '拒絕', v: 'refuse', lines: [...蒼('不行。'), ...雪('……蒼真。')] }, { label: '讓小雪自己決定', v: 'ask', lines: [...雪('……我不想留在海裡。', '我想跟大家一起回去。'), say('watatsumi', '……哼。')] }] }] });
  Q.add({ id: 'c10_m4', ch: 10, main: true, after: 'c10_m3', title: '夕照潮池', desc: '海神在夕照潮池等著。', reward: { exp: 220 },
    /* r3.847.0：開打前，海神最後再問小雪一次 */
    steps: [{ t: 'fn', _si: 0, map: 'W_R10_07', text: '前往夕照潮池', run: (q, done) => { const L = Lx(Q.sl(q, 0))(), i0 = L.findIndex(l => /守得了多久/.test(l.text || '')), i = i0 >= 0 ? i0 : L.length;
        G.DLG.start(L.slice(0, i).concat([say('watatsumi', '小雪。最後問一次。海裡不會餓，不會老，也不會有人忘記妳。'), nar('（小雪沒有馬上回答。她看了蒼真一眼。）'), { choice: [
          { label: '替她回答', then: [...蒼('她不留。'), say('watatsumi', '我問的是她。'), ...雪('（拉住蒼真的袖子）……謝謝。可是這句，我想自己說。', '我不留。')] },
          { label: '什麼都不說，等她', then: [...雪('海很漂亮。可是，海裡沒有人會叫我吃慢一點。', '我要回家。'), say('watatsumi', '……這種理由，三百年來第一次聽到。')] }] }], L.slice(i)), done); }, lines: () => C('c10_tide') === 'offer' ? [say('watatsumi', '碎片我收下了。可是，那個巫女的事……我還沒放棄。'), say('watatsumi', '證明給我看，人類守得住她。')] : [say('watatsumi', '拒絕我的人類……三百年來，你是第一個。'), say('watatsumi', '來吧。')] }] });
  Q.bossMod.W_R10_07 = () => C('c10_tide') === 'offer' ? { hp: 0.8, msg: '海神收下碎片，出手留了情' } : { hp: 1.1, msg: '海神的潮水全力湧來' };
  Q.add({ id: 'c10_s_shion', ch: 10, title: '汐音的母親', desc: '汐音想知道母親被帶走那天的事。', reward: { exp: 420, item: [12, 3] },
    giver: { map: 'W_R10_01', at: 'west_arrival', dx: 160, u: 'n_migiwae', name: '汀江', pid: 'migiwae', need: () => F().ch10, lines: [say('migiwae', '汐音的娘……我記得。她是共岸的巫女。'), say('migiwae', '那年潮亂，她自己走進海裡。說是要跟海神談。')] },
    steps: [{ t: 'talk', map: 'T_ashihomura', at: 'center', dx: 120, u: 'n_p_otoku', name: '阿德婆婆', pid: 'otoku', text: '回共岸問阿德婆婆', lines: [say('otoku', '汐音的娘啊……她走之前，把那首河歌教給了全村的孩子。'), say('otoku', '她說：「河會流到海裡。我在海裡等你們。」')] },
      { t: 'talk', map: 'W_R10_05', at: 'center', dx: -100, u: null, name: '汐音', pid: 'shion', text: '在珊瑚海灘和汐音說話', lines: [say('shion', '……她不是被帶走的。是自己去的。'), say('shion', '我一直以為，她拋下了我。'), say('shion', '（汐音輕聲唱起那首河歌。海面上，有人和她一起唱。）')] }] });
  Q.add({ id: 'c10_s_salt', ch: 10, title: '運鹽', desc: '漁港的鹽要運到營地。', reward: { gold: 300, exp: 300 },
    giver: { map: 'W_R10_01', at: 'east_arrival', dx: -160, u: 'n_handcart_porter', name: '拉車的太助', pid: 'tasuke', lines: [say('tasuke', '營地那邊缺鹽缺得緊。'), say('tasuke', '可是山路上有山賊，我一個人不敢去。')] },
    /* r3.796.0：太助拉著鹽車真的走過古道；山賊先在前面攔路、再從兩側包抄（第二次帶山賊頭）（356 convoy） */
    steps: [{ t: 'fn', map: 'Q_road_rice', at: 'center', text: '經稻田古道，清除山賊', run: (q, done) => { if (!G.QSTAGE) return done();
        G.QSTAGE.convoy({ map: 'Q_road_rice', path: ['west_arrival', 'center', 'east_arrival'], speed: 0.62, title: '護送鹽車', sub: '山賊盯上鹽了', barLabel: '鹽車安危', failTitle: '鹽車被搶了', hitOrb: ['x2_core', 'fx_dust'],
          members: [{ u: 'n_handcart_porter', name: '拉車的太助', pid: 'tasuke', off: 0, dy: 8, lead: 1 }, { u: 'n_t_human_carrier', name: '漁港的人', off: 0.8, dy: -12 }],
          ambush: [{ at: 0.3, foes: ['nobushi'], n: 4, side: 'front', title: '山賊攔路', sub: '要鹽還是要命' }, { at: 0.68, foes: ['nobushi', 'bandit_leader'], n: 4, elite: 1, title: '山賊頭', sub: '從兩側包過來' }],
          lines: { start: '走、走吧。車輪有點歪，慢慢來。', wait: '大俠，等等我！車太重了！', low: '鹽袋破了一個口！', end: '……過了！前面就是營地！' } }, done); } },
      { t: 'talk', map: 'T_akebi', at: 'center', u: 'n_t_human_elder', name: '茂兵衛爺', pid: 'mohei', text: '把鹽送到營地', lines: [say('mohei', '鹽！有鹽就能醃菜過冬了！')] }] });
  Q.add({ id: 'c10_after', ch: 10, main: true, postBoss: true, silent: true, title: '後日談・潮', need: () => F().boss_W_R10_07, reward: { exp: 320 },
    steps: [{ t: 'cut', map: 'W_R10_01', lines: [say('migiwae', '潮回來了！船能出海了！'), say('watatsumi', '（遠方的海面上，傳來低沉的聲音。）……人類。若你守不住她，我會親自來接。'), ...丸('……海神也喜歡小雪。')] }],
    done() { if (!F().join_ibaraki) Q.join('ibaraki'); } });
  Q.add({ id: 'c10_b_fest', ch: 10, boss: true, postBoss: true, title: '潮汐祭', desc: '海神要漁港重辦潮汐祭。', reward: { gold: 380, exp: 400, mat: { jade: 3 } },
    giver: { map: 'W_R10_04', at: 'center', u: 'n_migiwae', name: '汀江', pid: 'migiwae', need: () => F().boss_W_R10_07, lines: [say('migiwae', '海神大人說，要重辦潮汐祭。'), say('migiwae', '舞者、燈籠、還有供品。能幫忙準備嗎？')] },
    steps: [{ t: 'talk', map: 'hub_city', at: 'center', dx: 120, dy: -50, u: 'n_hanasumi', name: '花澄', pid: 'hanasumi', text: '請花澄來跳舞', lines: [say('hanasumi', '潮汐祭？我去！')] },
      { t: 'fn', _si: 1, map: 'W_R10_04', text: '和漁港的人一起佈置會場', run: fest10a, spots: [{ at: 'west_arrival', dx: 140, label: '燈籠' }, { at: 'center', label: '燈籠' }, { at: 'east_arrival', dx: -140, label: '燈籠' }], lines: [] },
      { t: 'fn', _si: 2, map: 'W_R10_04', text: '潮汐祭的晚上', run: fest10b, lines: [say('hanasumi', '（花澄在舞台上跳起舞。月光灑在海上，潮水一波一波地應和。）'), say('shion', '……娘，你看到了嗎。')] }] });
  { const q = Q.by && Q.by.c10_b_fest; if (q) q.mig = { v: 1, m: [0, 1, 2] }; }
  /* 潮汐祭：白天大家一起佈置（扶柱子搭攤子、擺供品、點燈、抬矢倉）→ 晚上逛攤子 → 神轎進場 → 花澄跳舞、海神上岸來看 → 放水燈、煙火 */
  const FO = n => 'a/p/objs/obj_fest_' + n + '.webp', 汀 = t => say('migiwae', t), 漁 = t => say('漁夫', t), 花 = t => say('hanasumi', t), 海 = t => say('watatsumi', t);
  const FEST10 = { shrine: [285, 474], yag: [836, 520], fish: [1500, 512], dango: [1300, 508], gold: [1130, 512], mask: [560, 508], lamp: [[90, 500], [430, 492], [690, 500], [985, 500], [1215, 496], [1410, 496], [1610, 500]], nob: [[180, 600], [1580, 620]] };
  const don = (r, g) => { const X = G.SFX; if (X && X.play) try { X.play('boom', { rate: r || 1.5, g: g || 0.5, fixed: 1, gap: 0.05 }); } catch (x) {} };
  /* 佈置好的東西擺出來：k＝哪幾樣 */
  const put10 = (S, k) => { const P = FEST10, o = {}; if (k.fish) o.fish = S.prop(FO('fish'), P.fish[0], P.fish[1], { wk: 1.75 }); if (k.dango) { o.dango = S.prop(FO('dango_stall' + (k.on ? '_on' : '')), P.dango[0], P.dango[1], { wk: 1.6 }); o.gold = S.prop(FO('goldfish'), P.gold[0], P.gold[1], { wk: 1.2 }); } if (k.mask) o.mask = S.prop(FO('mask_stall' + (k.on ? '_on' : '')), P.mask[0], P.mask[1], { wk: 1.6 });
    if (k.yag) o.yag = S.prop(FO('yagura' + (k.on ? '_on' : '')), P.yag[0], P.yag[1], { wk: 2.3 }); if (k.lamp) o.lamp = P.lamp.map(([x, y]) => S.prop(FO('lantern'), x, y, { wk: 0.36 })); if (k.nob) P.nob.forEach(([x, y]) => S.prop(FO('nobori'), x, y, { wk: 0.75 })); return o; };
  const crowd = (S, L) => L.map(([u, x, y, f, k]) => S.pet(u, x, y, k || 1, { act: u === 'n_ep_fisher' ? 'talk' : 'dialogue', face: f }));
  const MAN = 'n_t_human_carrier', WMN = 'n_t_human_townswoman', OLD = 'n_t_human_elder';
  function fest10a(q, done) { SCENE(q, done, S => { const H = G.H, P = FEST10, sp = q.steps.find(s => s._si === 1).spots, got = {}; S.noTide(); S.empty(); S.here('漁夫', '大嬸', '汀江'); H.x = 330; H.y = 640; H.face = 1; put10(S, { nob: 1 });
      const mi = S.who('n_migiwae', '汀江', 430, 640, { pid: 'migiwae', face: -1 }); S.pet(MAN, 1010, 690, 1, { act: 'dialogue', face: 1 }); S.prop('a/p/objs/obj_dock_crate.webp', 1064, 694, { wk: 0.6 });
      const n4 = () => ['stall', 'food', 'offer', 'lamp'].filter(k => got[k]).length, step = k => { got[k] = 1; const n = n4(); S.z.note = n < 4 ? '佈置　' + n + '／4' : ''; if (n === 4) S.later(40, lift); };
      const pop = (x, y, f) => { S.smoke(x, y, 2.2); G.SC.shake = 4; don(1.1, 0.4); S.later(8, f); };
      const tasks = () => { S.z.note = '佈置　0／4';
        const fi = S.pet('n_ep_fisher', P.fish[0] - 96, P.fish[1] + 34, 1, { act: 'idle', face: -1 }); S.pt('a', P.fish[0] - 40, P.fish[1] + 50, '漁夫', () => { S.rm('a'); S.say([漁('這根柱子一個人扶不住。你來頂一下？'), ...蒼('好。……往左一點。')], () => pop(P.fish[0], P.fish[1], () => { put10(S, { fish: 1 }); fi.face = 1; S.later(20, () => S.say([漁('穩了！今天烤的，都是早上剛抓的。')], () => step('stall'))); })); }, { obj: null, kind: 'talk', free: 1 });
        S.pet(WMN, P.dango[0] - 70, P.dango[1] + 40, 1, { act: 'dialogue', face: -1 }); S.pt('b', P.dango[0] - 20, P.dango[1] + 56, '糰子攤的大嬸', () => { S.rm('b'); S.say([say('大嬸', '海神大人那份，要留幾串？'), ...雪('三串……不，五串。祂那麼大。'), say('大嬸', '（笑）行，留五串！小夥子，桌子幫我抬過來。')], () => pop(P.dango[0], P.dango[1], () => { put10(S, { dango: 1 }); S.later(16, () => pop(P.mask[0], P.mask[1], () => { put10(S, { mask: 1 }); step('food'); })); })); }, { obj: null, kind: 'talk', free: 1 });
        S.pt('c', P.shrine[0], P.shrine[1] + 22, '海神的小神社', () => { S.rm('c'); S.prop(OBJ('banquet_food_tray'), P.shrine[0] + 2, P.shrine[1] - 14, { wk: 0.42 }); S.say([...蒼('魚、米、鹽。這樣夠嗎？'), 汀('以前的人怕海生氣，什麼都敢放上去。'), ...雪('今年就放魚和米。海神大人說要辦祭典，可沒說要別的。'), 汀('……嗯。這樣就好。')], () => step('offer')); }, { obj: null, free: 1 });
        /* 點燈：從第一盞開始，一盞接一盞亮過去 */
        P.lamp.forEach(([x, y]) => S.prop(FO('lantern'), x, y, { wk: 0.36 })); let li = 0; const seg = [[0, 1], [2, 3, 4], [5, 6]], at = [430, 836, 1410]; const next = () => S.pt('d', at[li], 520, '燈籠', () => { S.rm('d'); const k = li++; S.say(k ? [] : Lx(Q.sl(q, 1))().filter(l => l.who), () => { seg[k].forEach((j, i) => S.later(8 + i * 22, () => { const [x, y] = P.lamp[j]; S.lamp([x, y - HHY(y) * 0.95], 1.5, 0.55); S.fx('fx_common', 'skill_light_glyph_a', { x, y: y - HHY(y) * 0.95, size: HHY(y) * 0.8, by: 'w', tpf: 3, add: 1, a: 0.7 }); don(2.2, 0.18); })); S.later(20 + seg[k].length * 22, () => S.say(sp[k].lines || [], () => (li < 3 ? next() : step('lamp')))); }); }, { obj: null, free: 1 }); next(); };
      const lift = () => { S.cam(P.yag[0], P.yag[1] - 10); S.walk(mi, 716, 566, () => S.face(mi, 1), 3); S.pet(MAN, 930, 560, 1, { act: 'dialogue', face: -1 }); S.pet('n_ep_fisher', 770, 556, 1, { act: 'idle', face: 1 }); S.later(30, () => S.say([汀('剩最大的那個了。矢倉！大家一起來！'), ...蒼('數到三。'), 漁('一、二——')], () => { let k = 0; const f = S.every(() => { if (++k % 14 === 1) { G.SC.shake = 5; S.fx('x2_core', 'fx_dust', { x: P.yag[0] + (Math.random() - 0.5) * 160, y: P.yag[1] + 6, size: HHY(P.yag[1]) * 1.6, by: 'w', anc: 'b', tpf: 3 }); don(0.9, 0.5); } if (k < 46) return; S.off(f); put10(S, { yag: 1 }); S.smoke(P.yag[0], P.yag[1], 3.4);
          S.later(30, () => S.say([漁('起來了！'), 汀('天也快黑了。……去，把大家都叫過來！')], () => { S.end(); G.HUB.travel(0, '天黑了。海邊傳來一聲一聲的鼓……', [], 'W_R10_04'); })); }); })); };
      S.later(20, () => S.say([汀('你來得正好！柱子立不起來，燈也還沒掛。'), ...蒼('先做哪一個？'), 汀('哪個都行，天黑以前弄好就行。')], tasks)); }); }
  function fest10b(q, done) { SCENE(q, done, S => { const H = G.H, P = FEST10; S.noTide(); S.empty(); S.here('漁夫', '大嬸', '汀江', '花澄', '綿津見'); S.sky({ night: 1, k: 0.86 }); H.x = 330; H.y = 610; H.face = 1; put10(S, { fish: 1, dango: 1, mask: 1, yag: 1, lamp: 1, nob: 1, on: 1 });
      const NL = [], glow = (at, r9, h, a, c) => NL.push({ at: typeof at === 'function' ? at : () => at, r: r9, h: h || 0.9, a: a || 0.5, c: c || '255,176,92' }); G.MAPFX.lamps = () => NL.map(q => { const p = q.at(); return { x: p[0], y: p[1], r: q.r, h: q.h, a: q.a, c: q.c }; }); S.onEnd(() => { G.MAPFX.lamps = null; });   /* 燈光畫在夜色上面，才會真的亮 */
      for (const p of P.lamp) glow(p, 84, 0.95, 0.5); for (const p of [P.dango, P.mask, P.fish, P.gold]) glow([p[0], p[1] + 14], 130, 0.8, 0.38); glow([P.yag[0], P.yag[1] + 10], 170, 2, 0.4); glow([P.shrine[0], P.shrine[1] + 10], 110, 0.7, 0.36); S.prop(OBJ('banquet_food_tray'), P.shrine[0] + 2, P.shrine[1] - 14, { wk: 0.42 });
      /* 來看祭典的人：站著聊的、走來走去的 */
      crowd(S, [[WMN, 632, 548, -1], [OLD, 676, 560, -1], [MAN, 1046, 552, 1], [WMN, 1372, 540, -1], ['n_ep_fisher', 1424, 548, 1], [MAN, 1584, 552, -1], [OLD, 206, 528, 1], [WMN, 368, 530, -1], ['n_ep_fisher', 1196, 546, -1]]);
      const mi = S.who('n_migiwae', '汀江', 470, 548, { pid: 'migiwae', face: -1 });
      const kids = ['n_renta', 'n_yuzukichi'].slice(0, 1).map((u, i) => S.pet(u, 980 + i * 60, 640, 0.72, { st: 'walk' })); const run = (n, a, b) => { n.st = 'walk'; n.face = b[0] > n.x ? 1 : -1; S.go(n, b[0], b[1], () => run(n, b, a), 1.7); }; kids.forEach((n, i) => run(n, [980, 640], [1420, 652]));
      [[MAN, 1500, 690, 480], [WMN, 200, 668, 1240], [MAN, 700, 716, 1380]].forEach(([u, x, y, x1]) => { const n = S.pet(u, x, y, 1, { st: 'walk' }); run(n, [x, y], [x1, y + 10]); });
      const beat = { on: 0, n: 0 }; S.every(() => { if (!beat.on) return; const p = S.t % beat.on; if (p === 0) { don(1.35, 0.55); G.SC.shake = Math.max(G.SC.shake || 0, 1.6); } else if (p === Math.round(beat.on * 0.5) || p === Math.round(beat.on * 0.66)) don(2.1, 0.28); });
      /* ---- 一、逛攤子 ---- */
      let seen = 0; const one = () => { S.z.note = ++seen < 3 ? '逛攤子　' + seen + '／3' : ''; if (seen === 3) S.later(40, parade); };
      const stroll = () => { S.z.note = '逛攤子　0／3'; beat.on = 96;
        S.pt('a', P.dango[0] - 10, P.dango[1] + 56, '糰子', () => { S.rm('a'); S.say([say('大嬸', '剛烤好的！小心燙！'), ...雪('白丸，這串是你的。'), ...丸('……我又沒說要。'), ...雪('那我吃掉囉？'), ...丸('放下。')], one); }, { obj: null, free: 1 });
        S.pt('b', P.gold[0], P.gold[1] + 54, '撈金魚', () => { S.rm('b'); S.ask([漁('一人一張紙網！撈到就是你的！'), ...雪('蒼真，那隻紅的，尾巴好長。')], [['慢慢靠過去', [], 1], ['一下子撈起來', [], 2]], v => S.say(v === 1 ? [nar('（紙網在水裡泡太久，破了一個洞。）'), ...雪('啊……牠還回頭看你。'), ...蒼('牠在笑我。')] : [nar('（撈起來了。紅色的，尾巴在燈下一閃一閃。）'), ...雪('撈到了！……好漂亮。'), ...蒼('看過就好，放回去吧。牠在大盆子裡比較舒服。')], one)); }, { obj: null, free: 1 });
        S.pt('c', P.mask[0], P.mask[1] + 54, '面具', () => { S.rm('c'); S.say([...雪('（戴上狐狸面具）猜猜我是誰？'), ...蒼('小雪。'), ...雪('……你猜太快了。'), ...蒼('要我重猜嗎？'), ...雪('要。這次想久一點。')], one); }, { obj: null, free: 1 }); };
      /* ---- 二、神轎進場 ---- */
      const parade = () => { const my = 636, M = S.prop(FO('mikoshi'), -150, my, { wk: 2.1, }), C = [[-1, 12], [-0.62, 16], [0.62, 16], [1, 12], [-0.8, -14], [0.8, -14]].map(([dx, dy]) => Object.assign(S.pet(MAN, -150, my + dy, 1.02, { st: 'walk', face: 1 }), { _dx: dx, _dy: dy })); let go = 1; beat.on = 48;
        glow(() => [M.x, my], 130, 1.1, 0.32); S.every(() => { const k = HHY(my), up = go ? Math.abs(Math.sin(S.t * 0.13)) * k * 0.08 : 0; M.bob = -k * 0.42 - up; for (const n of C) { n.x = M.x + n._dx * k * 1.02; n.y = my + n._dy; if (go) n.st = 'walk'; } });
        S.cam(420, 560); S.go(M, 280, my, () => S.say([漁('嘿咻！嘿咻！'), 汀('神轎來了！讓開一點，讓開一點！')], () => { S.cam(); S.z.note = '跟著神轎走'; let sh = 0; const f = S.every(() => { if (++sh % 120 === 30) { const L = ['嘿咻！', '再高一點！', '海神大人，看這邊！', '嘿咻！嘿咻！']; G.NUMS.push({ x: M.x, y: my - HHY(my) * 1.9, v: L[(sh / 120 | 0) % L.length], t: 0, col: '#ffe2a0' }); } });
          S.lead(M, [[620, my], [990, my]], { spd: 1.35, far: 3.4 }, () => { go = 0; S.off(f); S.z.note = ''; C.forEach(n => { n.st = 'idle'; n.act = 'dialogue'; }); G.SC.shake = 7; don(0.85, 0.8); beat.on = 0; S.later(40, dance); }); }), 2.2); };
      /* ---- 三、花澄的舞、海神上岸 ---- */
      const dance = () => { S.walk(mi, 600, 560, () => S.face(mi, 1), 2.4); const hx = 700, hy = 600, hn = S.pet('n_hanasumi', 470, hy, 1, { st: 'walk', face: 1 }); S.cam(720, 560);
        S.go(hn, hx, hy, () => { hn.st = 'idle'; hn.act = 'bow'; hn.face = 1; S.later(50, () => S.say([汀('花澄姑娘，拜託妳了！'), 花('看好了喔。這支舞，我練了好幾天。')], () => { hn.act = 'fan_dance'; beat.on = 64;
            S.every(() => { const u = S.t; if (u % 32 === 0) { const x = 120 + ((u / 32 * 260) % 1450), y = 446; S.fx('b_kappa', 'kappataisho_tide_wave', { x, y, size: HHY(y) * 1.5, by: 'w', anc: 'b', tpf: 5, a: 0.9, layer: 'g' }); } if (u % 46 === 0) try { G.spawnFx('hero_katana_sakura_fall', 0, hn.x + (Math.random() - 0.5) * 120, hy - HHY(hy) * 0.6, 1, G.SC.depth(hy) * 1.6); } catch (x) {} if (u % 90 === 0) S.fx('fx_common', 'skill_light_glyph_a', { x: hn.x, y: hy, size: HHY(hy) * 2.2, by: 'w', sy: 0.42, tpf: 5, a: 0.45, layer: 'g', add: 1 }); });
            glow(() => [hn.x, hy], 120, 0.6, 0.3, '255,206,170'); const mv = [[hx - 90, hy], [hx + 110, hy + 14], [hx, hy]]; let mi = 0; const sway = () => S.later(110, () => { const p = mv[mi++ % 3]; hn.face = p[0] > hn.x ? 1 : -1; hn.act = 'fan_dance'; S.go(hn, p[0], p[1], () => { hn.st = 'idle'; hn.act = 'fan_dance'; sway(); }, 0.9); }); sway();
            S.later(150, () => S.say(Lx(Q.sl(q, 2))().filter(l => l.who), () => S.later(60, rise))); })); }, 1.5); };
      const rise = () => { const wx = 1180, wy = 540; S.cam(980, 520); G.SC.shake = 8; don(0.7, 0.9); for (const [dx, d] of [[0, 0], [-90, 10], [90, 18]]) S.fx('b_watatsumi', 'watatsumi_pillar', { x: wx + dx, y: 470, size: HHY(470) * 2.6, by: 'h', anc: 'b', tpf: 7, delay: d });
        S.walk(mi, 1040, 566, () => S.face(mi, 1), 2.6); S.later(46, () => { S.star('綿津見', wx, wy, { face: -1 }); S.fx('b_watatsumi', 'watatsumi_whirlpool', { x: wx, y: wy + 6, size: HHY(wy) * 2.6, by: 'w', sy: 0.5, tpf: 6, layer: 'g' }); S.later(30, () => S.say([漁('海、海裡有東西上來了！'), 汀('別跑！……祂是來看的。'), 海('……很久沒有聽到鼓聲了。'), ...雪('海神大人。今年只有魚、米，還有這支舞。'), 海('夠了。'), 海('……跳下去。我還沒看夠。'), 花('（扇子沒有停）那您可要站久一點喔！')], () => S.later(90, () => { S.cam(); boats(); }))); }); };
      /* ---- 四、放水燈、煙火 ---- */
      const boats = () => S.say([汀('最後是放水燈。有話想對誰說，就放一盞。')], () => { S.pt('t', 836, 566, '水燈', () => { S.rm('t'); S.ask([...雪('蒼真，你這盞要給誰？')], [['給沒能回來的人', [], 'gone'], ['給小雪', [], 'xue'], ['給這片海', [], 'sea']], v => S.say(v === 'gone' ? [...蒼('大家都好好的。你們可以休息了。'), ...雪('……他們一定聽得到。')] : v === 'xue' ? [...蒼('這盞是妳的。'), ...雪('我就在這裡呀。'), ...蒼('所以才放。明年也要在。'), ...雪('……嗯。')] : [...蒼('今年的魚，謝了。'), 海('……我收下了。')], () => { F().c10fest = v; G.SAVE.markDirty(); fly(); })); }, { obj: null, free: 1 }); });
      const FWK = ['a', 'b', 'c'].map(k => S.img('a/p/objs/fx_fireworks_' + k + '.webp'));
      const fly = () => { S.cam(836, 238); beat.on = 0; S.draw('g', c => { const g = c.createLinearGradient(0, 0, 0, 300); g.addColorStop(0, 'rgba(8,10,34,.72)'); g.addColorStop(1, 'rgba(8,10,34,.12)'); c.fillStyle = g; c.fillRect(0, 0, 1672, 300); }); const T = []; for (let i = 0; i < 16; i++) S.later(i * 9, () => { const x0 = 836 + (Math.random() - 0.5) * 260, n = S.prop(FO('toro'), x0, 452, { wk: 0.4, bob: 1 }); T.push(n); const x1 = i < 12 ? 640 + (i * 97 % 400) : 200 + (i * 397 % 1300), y1 = 282 + (i * 37 % 46); glow(() => [n.x, n.y + 2], 34, 0.12, 0.6); let q = 0; S.every(() => { if (q >= 1) { n.x += Math.sin(S.t * 0.01 + i) * 0.12; return; } q = Math.min(1, q + 1 / 420); const e = q * (2 - q); n.x = x0 + (x1 - x0) * e; n.y = 452 + (y1 - 452) * e; n.wk = 0.4 - 0.12 * e; }); });
        const FL = []; let shots = 0; S.every(() => { if (S.t % 34 === 0 && shots < 26) { shots++; FL.push({ k: shots % 3, x: 610 + Math.random() * 450, y: 165 + Math.random() * 60, s: 110 + Math.random() * 110, t: 0 }); don(0.75, 0.32); } for (const f of FL) f.t++; });
        S.draw('o', c => { c.globalCompositeOperation = 'lighter'; for (const f of FL) { const im = FWK[f.k](), u = f.t / 120; if (!im || u >= 1) continue; const g = 1 - Math.pow(1 - Math.min(1, u / 0.35), 3), z = f.s * (0.25 + 0.75 * g); c.globalAlpha = u < 0.35 ? 0.6 + 0.4 * g : Math.max(0, 1 - (u - 0.35) / 0.65); c.drawImage(im, f.x - z / 2, f.y - z / 2 + u * u * z * 0.12, z, z); } });
        S.later(260, () => S.say([...雪('海上也有燈，天上也有燈。'), ...蒼('要看哪一邊？'), ...雪('……兩邊都要看。')], () => S.later(200, () => S.say([汀('明年再來！大家都來！'), 漁('喔——！')], () => S.later(150, () => S.fade(() => { S.cam(); S.clear(); G.MAPFX && G.MAPFX.sky && G.MAPFX.sky(null); }, () => S.end())))))); };
      S.later(30, () => S.say([...雪('好多人……整個漁港的人都來了。'), ...蒼('鼓聲在城裡都聽得到吧。'), ...雪('先去看看攤子！')], stroll)); }); }
  /* 祭典過後：燈留著，矢倉也還沒拆 */
  DECO({ map: 'W_R10_04', when: () => D('c10_b_fest'), props: [[FO('yagura'), FEST10.yag[0], FEST10.yag[1], { wk: 2.3 }]].concat(FEST10.lamp.map(([x, y]) => [FO('lantern'), x, y, { wk: 0.36 }])) });

  /* ======================= 第十一章　黃泉 ======================= */
  Q.add({ id: 'c11_m1', ch: 11, main: true, title: '黑暗的城', desc: '黃泉之氣漫進了兩岸城。', reward: { exp: 460, gold: 340 }, need: () => F().ch11,
    steps: [{ t: 'gather', map: 'hub_city', text: '安撫躲在屋裡的居民', spots: [{ at: 'west_arrival', dx: 200, label: '梅乃婆婆的家', lines: [say('umeno', '外面好黑……柚吉在發燒。'), ...蒼('門窗關好。天會亮的。')] }, { at: 'center', dx: 200, label: '砂狐的攤子', lines: [say('sagitsune', '狐族的燈還亮著。我替你守著城東。')] }, { at: 'gate', label: '奉行所', lines: [say('kagetsuna', '城交給我。……你去做你該做的事。')] }] },
      { t: 'talk', map: 'W_R11_01', at: 'center', u: null, name: '小雪', pid: 'xue', text: '在傳聲石窟與小雪會合', lines: [...雪('這裡……是亡者留下聲音的地方。'), ...雪('仔細聽。')] }] });
  /* r3.847.0：避難所的夜——五頂帳篷、三份藥。先看過五頂再決定給誰，給出去就不能拿回來（F().c11med）；拿到藥的人，守神社那一戰會出來幫忙（190） */
  const MED = Q.MED11 = { yuzu: ['柚吉', 'n_yuzukichi', 0.66, 655, 535, [say('umeno', '外面好黑……柚吉還在發燒。'), say('yuzukichi', '婆婆……小黑有沒有飯吃……')], [say('umeno', '……喝下去了。喝下去了。')], [say('umeno', '沒關係，沒關係。婆婆抱著，抱著就會退燒。')]],
    sahei: ['佐平', 'n_t_human_guard', 0.95, 725, 440, [say('佐平', '手抬不起來。弓就在旁邊，看得到，拿不到。')], [say('佐平', '給我？……好。我把這支箭，還給他們。')], [say('佐平', '給別人是對的。我還有左手。')]],
    kuma: ['熊五郎', 'n_t_human_carrier', 1.02, 520, 668, [say('熊五郎', '我一個人能推三個人的車。現在連站都站不起來。')], [say('熊五郎', '苦死了！……有沒有第二碗？')], [say('熊五郎', '哈，我這麼大隻，多躺兩天就好了！')]],
    gin: ['阿銀', 'n_hayano', 0.92, 1130, 560, [say('阿銀', '（用手比）……鼓……還在……手……抖……')], [say('阿銀', '……有、有聲音了！')], [nar('（阿銀指了指隔壁的帳篷，又指了指自己，擺擺手，躺了回去。）')]],
    gen: ['源爺', 'n_gen', 0.92, 1080, 672, [say('源爺', '給年輕人。我活夠了。'), ...雪('沒有人活夠了。')], [say('源爺', '……妳這丫頭，跟我老伴一樣兇。')], [say('源爺', '這才對。……燈幫我留著就好。')]] };
  const TENT = OBJ('tent_umeno'), LIE = k => { const m = MED[k]; return [m[1], m[3] - 34, m[4] + 26, m[2], { rot: 1.45, noSh: 1, face: 1, act: 'dialogue' }]; };
  Q.refuge11 = (q, done) => SCENE(q, done, S => { const H = G.H, IDS = Object.keys(MED), med = {}, sp = q.steps[0].spots; let seen = 0, left = 3, side = 0, fin = 0; H.x = 830; H.y = 566; H.face = 1; S.empty();   /* 鳥居的橫樑蓋住 y 580～690，人不要站在那裡 */
      const P = {}; for (const k of IDS) { const m = MED[k]; S.prop(TENT, m[3], m[4], { wk: 1.55 }); P[k] = S.pet(...LIE(k)); } S.who('n_umeno', '梅乃婆婆', MED.yuzu[3] + 62, MED.yuzu[4] + 22, { pid: 'umeno', face: -1 }); S.prop('a/p/objs/obj_war_drum.webp', MED.gin[3] + 84, MED.gin[4] + 10, { wk: 0.42 });
      S.prop(OBJ('medicine_chest'), 930, 548, { wk: 0.75 }); const tray = S.prop(OBJ('medicine_tray'), 1000, 552, { wk: 0.5 }), hoan = S.who('n_hoan', '蓬庵', 962, 530, { pid: 'hoan', face: -1 });
      S.prop(OBJ('ledger_desk'), 968, 478, { wk: 0.8 }); S.who('n_fumiya', '文也', 1018, 486, { pid: 'fumiya', face: -1 }); S.who('n_kagetsuna', '景綱', 850, 470, { pid: 'kagetsuna', face: 1 });
      const over = () => { if (left <= 0 && side >= 2 && fin === 2) { fin = 3; S.later(20, () => { S.end(); G.STORY.later(2, () => G.QSTAGE.decoRe('hub_shrine')); }); } };
      const talk = (id, x, y, n, i) => S.pt(id, x, y, n, () => { S.rm(id); S.say(Lx(sp[i].lines), () => { side++; over(); }); }, { obj: null, kind: 'talk', free: 1 }); talk('f', 1018, 502, '文也的帳冊', 1); talk('k', 850, 486, '景綱', 2);
      const tent = (k, f) => { const m = MED[k]; S.pt('t' + k, m[3], m[4] + 30, m[0] + '的帳篷', f, { obj: null, free: 1 }); };
      const share = () => { S.z.note = '還有 3 份藥'; IDS.forEach(k => tent(k, () => S.ask([], [['給' + MED[k][0] + '一份藥', [], 1], ['再想想', [], 0]], v => { if (!v) return; S.rm('t' + k); med[k] = 1; left--; const n = P[k]; S.z.note = left ? '還有 ' + left + ' 份藥' : ''; if (!left) S.drop(tray); S.fx('fx_seal_big', 'mend', { x: n.x + 30, y: n.y - 16, size: HHY(n.y) * 1.3, by: 'w', tpf: 3, add: 1 });
          S.later(20, () => S.say(MED[k][6], () => { if (left > 0 || fin) return; fin = 1; IDS.forEach(j => S.rm('t' + j)); last(IDS.filter(j => !med[j])); })); }))); };
      const last = L => { const k = L.shift(); if (!k) { S.cam(); S.act(hoan, n => { n.x = H.x + 90; n.y = H.y; n.face = -1; }); H.face = 1; return S.say([say('hoan', '分完了？'), ...蒼('……分完了。'), ...雪('（看著剩下的兩頂帳篷）今晚，我去那兩頂坐著。'), say('hoan', '……老夫也去。')], () => { F().c11med = med; G.SAVE.markDirty(); fin = 2; over(); if (fin === 2) G.UI.toast('再去看看景綱和文也'); }); } S.cam(MED[k][3], MED[k][4]); S.later(46, () => S.say(MED[k][7], () => last(L))); };
      S.later(20, () => S.say(Q.sl(q, 0), () => S.pt('h', 962, 552, '蓬庵', () => { S.rm('h'); S.say([say('hoan', '（打開藥箱）剩三份。'), ...蒼('有五頂帳篷亮著燈。'), say('hoan', '老夫數過了。數了好幾遍。'), say('hoan', '沒分到的，老夫用土法子顧，死不了，就是要多躺幾天。……你來分吧。老夫分了一輩子，今天分不下去。')], () => IDS.forEach(k => tent(k, () => { S.rm('t' + k); S.say(MED[k][5], () => { if (++seen === 5) S.later(16, () => { G.UI.toast('決定把藥給誰'); share(); }); }); }))); }, { obj: null, kind: 'talk', free: 1 }))); });
  /* 茂兵衛爺找到地圖 → 夜深了，小雪的帳篷空著 → 景綱說她去了後山 → 白丸帶路 */
  Q.seek11 = (q, done) => SCENE(q, done, S => { const H = G.H, RL = Q.by.c11_s_relic, mo = S.who('n_t_human_elder', '茂兵衛爺', H.x + 230, H.y - 10, { pid: 'mohei', face: -1 }); S.walk(mo, H.x + 84, H.y, () => S.say([...((RL.giver.lines && (typeof RL.giver.lines === 'function' ? RL.giver.lines() : RL.giver.lines)) || []), ...蒼('天亮了我陪妳去。今晚先睡一下。'), ...雪('……好。')], night), 1.5);
      const night = () => S.fade(() => { S.sky({ night: 1, k: 0.78 }); S.gone(mo); S.hide('小雪', '景綱', '綾小路景綱'); H.x = 830; H.y = 566; H.face = 1; }, () => S.say([nar('（後半夜。帳篷裡的燈一盞一盞熄了，只剩一頂還亮著。）')], () => { const k = Object.keys(MED).find(k => !(F().c11med || {})[k]) || 'gen', m = MED[k]; S.prop(OBJ('lantern_pole_on'), m[3] - 58, m[4] - 2, { wk: 0.42 }); if (G.MAPFX) { G.MAPFX.lamps = () => [{ x: m[3] - 40, y: m[4], r: 105, h: 0.8, a: 0.55, c: '255,176,92' }]; S.onEnd(() => { G.MAPFX.lamps = null; }); }
        S.pt('x', m[3], m[4] + 30, '亮著燈的帳篷', () => { S.rm('x'); S.say([nar('（' + m[0] + '睡著了。剛才還坐在旁邊的小雪，不見了。）')], () => { const ka = S.who('n_kagetsuna', '景綱', H.x + 210, H.y + 6, { pid: 'kagetsuna', face: -1 }); S.walk(ka, H.x + 78, H.y + 6, () => S.say([say('kagetsuna', '小雪姑娘剛走。往後山去了，一個人。'), ...蒼('她沒有叫我？'), say('kagetsuna', '我說要去叫你，她搖頭。她說你好幾天沒睡了。'), ...丸('我知道她去哪裡。跟我來。')], () => S.end()), 1.7); }); }, { obj: null, free: 1 }); })); });
  if (G.XUE) G.XUE.away = () => { const s = (G.SAVE.data.qs || {}).c11_m1; return !!s && !s.done && s.s === 3; };   /* 她先去了後山，不在身邊 */
  /* 分完藥以後：拿到藥的站起來了，沒拿到的還躺著；守完神社以後，大家都起來了 */
  DECO({ map: 'hub_shrine', when: () => !!F().c11med && !!(G.MAPART && G.MAPART.refugeNow()) && !(Q.active('c11_def') || (D('c11_after') && !D('c11_def'))), props: Object.keys(MED).map(k => [TENT, MED[k][3], MED[k][4], { wk: 1.55 }]),
    get pets() { const m = F().c11med || {}; return D('c11_def') ? [] : Object.keys(MED).filter(k => !m[k]).map(LIE); },
    get who() { const m = F().c11med || {}, L = { yuzu: ['婆婆煮的粥，我喝了兩碗。', '小黑一定在等我。'], sahei: ['弓拿得起來了。箭我自己削。', '下次他們再來，我在屋頂上。'], kuma: ['腳？好了！哪台車要推？', '那碗藥真的很苦。'], gin: ['聽得到嗎？我的聲音。', '鼓我擦過了。隨時可以打。'], gen: ['燈我天天點著。', '年輕人，吃飽沒有？'] };
      return Object.keys(MED).filter(k => m[k] || D('c11_def')).map(k => [MED[k][1], MED[k][0], MED[k][3] + 60, MED[k][4] + 30, L[k], { face: -1, pid: k === 'yuzu' ? 'yuzukichi' : undefined }]); } });
  /* r3.847.0：黃泉吊橋——霧裡三個聲音，走向叫你「別過來」的那一個；走錯被霧裡的手推回橋頭。橋的那頭是蒼真的祖先（先不說破） */
  function bridge11(q, done) { SCENE(q, done, S => { const H = G.H, HEAD = [190, 640]; H.x = HEAD[0]; H.y = HEAD[1]; H.face = 1; let bad = 0;
      const mist = (x, y, k, a) => S.fx('x2_core', 'fx_smoke', { x, y, size: HHY(y) * k, by: 'w', tpf: 11, a, tint: '205,212,222', at: u => [x - u * 0.7, y - u * 0.1, 0] });
      S.every(() => { if (S.t % 7 === 0) mist(H.x - 380 + Math.random() * 1050, 450 + Math.random() * 350, 4.2 + Math.random() * 2.2, 0.5); });
      S.draw('o', c => { const d = [1, -1]; for (const k of d) { const x0 = H.x + k * 150, x1 = H.x + k * 520, g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, 'rgba(198,206,218,0)'); g.addColorStop(1, 'rgba(198,206,218,.62)'); c.fillStyle = g; c.fillRect(Math.min(x0, x0 + k * 1400), 380, 1400, 560); } });   /* 走近才看得清 */
      const shade = (x, y) => S.pet('w_katana', x, y, 1, { dye: '#1b2230', a: 0, noSh: 1, face: 1 });
      const R9 = [{ x: 640, L: ['英雄大人！救救我！快過來！', '蒼真，大家都在這裡。快過來。', '……走慢一點。前面的木板斷了。'], ok: 2 }, { x: 1090, L: ['蒼真！小雪掉下去了！快過來！', '刀別握那麼緊。手會酸。', '我知道你的刀叫什麼名字。過來，我告訴你。'], ok: 1 }], Y = [545, 640, 738], NM = ['左邊的聲音', '中間的聲音', '右邊的聲音'];
      const round = i => { const r = R9[i], W = Y.map(y => S.pet('n_t_human_carrier', r.x, y, 0.98, { dye: '#232a38', a: 0, noSh: 1, face: -1 })); let on = 0, off = 0; const f = S.every(() => { for (const n of W) n.a += ((off ? 0 : 0.7) - n.a) * 0.05; if (on || !S.near(r.x - 150, 640, 1.9)) return; on = 1;
          S.say(Lx(...r.L.map((t, k) => [say(NM[k], t), i === 1 && k === 0 ? 雪('（就站在旁邊）……我在這裡啊。') : null])), () => Y.forEach((y, k) => S.pt('v' + k, r.x, y, NM[k], () => { Y.forEach((_, j) => S.rm('v' + j)); off = 1; if (k === r.ok) { S.smoke(r.x, y, 1.6); S.later(30, () => { S.off(f); W.forEach(n => S.drop(n)); i ? across() : round(1); }); return; }
              /* 走錯：霧裡伸出手 */
              bad++; for (let h = 0; h < 7; h++) { const x = H.x - 90 + Math.random() * 190, yy = Math.min(752, Math.max(530, H.y - 60 + Math.random() * 130)); S.fx('b_gd_hel', 'hel_fx_dead_hand', { x, y: yy, size: HHY(yy) * (0.8 + Math.random() * 0.5), by: 'w', anc: 'b', tpf: 5, delay: h * 5 }); } G.SC.shake = 6;
              S.later(46, () => S.say([nar('（霧裡伸出好多隻手。你往後退，又回到了橋頭。）')], () => S.fade(() => { S.off(f); W.forEach(n => S.drop(n)); H.x = HEAD[0]; H.y = HEAD[1]; H.face = 1; }, () => { round(i); const L = Lx(bad === 1 ? ifp('shiro', '……別聽他叫你什麼。聽他要你做什麼。') : null)(); if (L.length) S.say(L); }))); }, { obj: null, free: 1, kind: 'look' }))); }); };
      const across = () => { const g = shade(1440, 640); let on = 0, off = 0; const f = S.every(() => { g.a += ((off ? 0 : 0.85) - g.a) * 0.05; if (on || !S.near(1330, 640, 1.7)) return; on = 1; S.say([nar('（霧散開了一點。橋的那頭，站著一個握刀的背影。）'), say('聲音', '回去。你還不該來這裡。')], () => { off = 1; mist(1440, 620, 3, 0.7); S.later(40, () => S.say(Lx(nar('（背影不見了。）'), 丸('……鐵，雨水，還有松脂。'), 蒼('你認識他？'), 丸(D('hs_3') ? '嗯。……這次，他趕上了。' : '……很久以前的味道。算了。'), 雪('那些假的，全都叫你過去。只有他，叫你別過去。')), () => S.end())); }); }); };
      S.pets = G.ANIM.load('b_gd_hel').catch(() => {}); round(0); }); }
  Q.add({ id: 'c11_m2', ch: 11, main: true, after: 'c11_m1', title: '亡者的聲音', desc: '石室裡，迴盪著許多熟悉的聲音。', reward: { exp: 460, gold: 340 },
    steps: [{ t: 'gather', _si: 0, map: 'W_R11_01', text: '聆聽石室裡的回聲', spots: [
      { at: 'west_arrival', dx: 160, label: '回聲', lines: () => [C('c5_truth') === 'silence' && !Q.isDone('c6_s_record') ? say('回聲', '「……我沒偷。」——是權太的聲音。他死在了牢裡。') : say('回聲', '「三十年的火……總算交給下一代了。」——是炭里老爐守的聲音。')] },
      { at: 'center', label: '回聲', lines: [say('回聲', '「師父不是叛徒……」——是颯師父的聲音。'), say('hayate', '……師父。')] },
      { at: 'east_arrival', dx: -160, label: '回聲', lines: [say('回聲', '「雪……對不起……」——是一個年輕男人的聲音。'), ...雪('……這個聲音，是道摩。'), ...丸('三百年前的道摩。')] }] },
      { t: 'fn', _si: 'n1', map: 'W_R11_04', text: '聽著霧裡的聲音，走過黃泉吊橋', run: bridge11 }] });
  Q.add({ id: 'c11_m3', ch: 11, main: true, after: 'c11_m2', title: '最後的封印檢查', desc: '回神社後山，封印石完全碎了。', reward: { exp: 480, gold: 360 },
    steps: [{ t: 'look', map: 'Q_field_seal_forest', at: [1180, 452], label: '碎裂的封印石', text: '和小雪做最後一次封印檢查', lines: () => [...雪('（小雪的手放在碎石上，碎石發出微弱的光。）', '……還有最後一點力量。', '蒼真，我要把它帶下去。黃泉的門，要用這個關上。'), Q.xue() >= 4 ? say('xue', '不管發生什麼，你都會在我旁邊吧？') : say('xue', '……走吧。')] },
      { t: 'kill', map: 'W_R11_02', at: 'center', n: 8, foes: ['skel', 'skelred', 'skelgun'], text: '沿著黃泉崖路突破亡者', elite: '黃泉醜女' }] });
  Q.add({ id: 'c11_m4', ch: 11, main: true, after: 'c11_m3', title: '黃泉之門', desc: '門後，有一位女神在等。', reward: { exp: 260 },
    /* r3.847.0：門上只有一個小小的手印——小雪開門，守著她；鐵藏、玄朔那段（293）改在門前說 */
    steps: [{ t: 'fn', _si: 'n0', map: 'W_R11_05', text: '到黃泉之門，守著小雪開門', lines: () => [], run: (q, done) => SCENE(q, done, S => { const H = G.H, DX = 830; H.y = Math.max(H.y, 640); const L = Lx(Q.sl(q, 'n0'))(), P = L.length ? [S.pet('b_fumu_tetsuzo', Math.min(1500, H.x + 250), 690, 1.05, { face: -1 }), S.pet('b_fumu_gensaku', Math.min(1580, H.x + 340), 640, 0.98, { face: -1 })] : [], i = L.findIndex(l => /退進黑霧/.test(l.text || '')); if (P.length) S.here('鐵藏', '玄朔');
        const door = () => S.pt('d', DX, 606, '石門上的手印', () => { S.rm('d'); H.face = 1; S.say([nar('（門上沒有鎖，也沒有把手。只有一個手印，小小的。）'), ...雪('……跟我的手一樣大。')], () => { S.fx('fx_common', 'skill_light_glyph_a', { x: DX, y: 500, size: HHY(600) * 1.7, by: 'w', tpf: 5, add: 1 }); G.SC.shake = 6; S.later(40, () => S.say([nar('（她把手放上去。門後面，有什麼東西醒了。）'), ...雪('門在問我是誰。蒼真，給我一點時間！')], () =>
          S.guard({ p: [DX, 616], dur: 45, foes: ['skel', 'shikome', 'skelred'], maxN: 5, title: '小雪在開門', doneTitle: '門開了', sub: '別讓亡者靠近她', barLabel: '開門', shards: false, marks: [50], pose: 'gate_hold', lines: { 50: '我說「器」，它不開。我說「守珠者」，它也不開。', hit: '……！', near: '亡者靠近小雪了！' } }, () => { G.SC.shake = 10; S.fx('fx_common', 'skill_light_pillar_b', { x: DX, y: 600, size: HHY(600) * 3, by: 'h', anc: 'b', tpf: 4, add: 1 }); S.later(40, () => S.say([...雪('……我是小雪。'), nar('（門開了。）')], () => S.end())); }))); }); }, { obj: null, free: 1 });
        if (!P.length) return door(); S.later(50, () => S.say(i < 0 ? L : L.slice(0, i), () => { P.forEach(n => { S.smoke(n.x, n.y, 1.6); S.drop(n); }); S.later(16, () => S.say(i < 0 ? [] : L.slice(i), door)); })); }) },
      { t: 'goto', _si: 0, map: 'W_R11_05', text: '前往黃泉之門', lines: [say('izanami', '（一位白衣的女神，被黑色的藤蔓纏住半身。）……你來了。這一代的守珠者。'), say('izanami', '我是第一個守珠者。'), say('izanami', '我撐不住了。大禍津日的污穢，已經爬到我的心。'), say('izanami', '來——淨化我。在我變成怪物之前。')] }] });
  Q.add({ id: 'c11_s_relic', ch: 11, title: '上一代巫女的遺物', desc: '神社後山的地底，埋著一個古老的匣子。', reward: { exp: 420 }, need: () => D('c11_m1'),
    giver: { map: 'hub_shrine', at: 'archive_stand', u: 'n_t_human_elder', name: '茂兵衛爺', pid: 'mohei', need: () => F().ch11 && D('c11_m1'),   /* 新的順序已經併進主線（c11_m1）；只有以前沒做過、主線已經過去的存檔才由他來找你 */ lines: [say('mohei', '老夫在舊冊的夾層裡找到一張地圖。'), say('mohei', '後山的封印石下，埋著上一代巫女的遺物。')] },
    /* r3.847.0：白丸在前面帶路 → 挖出來 → 小雪決定現在看還是回神社看（第 10 章海神第二次問時你怎麼選） */
    steps: [{ t: 'fn', _si: 'n0', map: 'Q_field_seal_forest', text: '跟著白丸到後山', run: Q.relic11a = (q, done, main) => SCENE(q, done, S => { const RL = Q.by.c11_s_relic; let xn = null; if (main) { xn = { npc: 'xue', name: '小雪', pid: 'xue', x: 1215, y: 528, face: -1, walking: false, keep: 1, hold: true, _evc: 1, _qsKeep: 1 }; S.z.props.push(xn); G.NPC.push(xn); }   /* main＝第 11 章主線：小雪半夜先來了，站在封印石前面 */
        const H = G.H, PY = G.PARTY, me = PY && PY.list && PY.list.find(p => p.id === 'shiro' && p.st !== 'down'), g = { x: H.x + 40, y: H.y - 30, face: 1, st: 'idle' }; let h = { n: g }, st = null;
        if (me) { g.x = me.x; g.y = me.y; me.led = P => { P.x = g.x; P.y = g.y; P.face = g.face; return !!g.moving; }; S.onEnd(() => { me.led = null; }); } else { st = S.star('白丸', g.x, g.y, {}); if (st.n) { h = st; S.every(() => { st.n.clip = st.n.moving ? st.n._walk : st.n._idle; }); } }
        const DIG = [1160, 540], n = h.n; S.z.dog = n; const up = [[450, 760], [452, 640], [560, 520], [800, 470], [1010, 500], [1110, 560]].filter(p => p[1] < H.y - 30 || H.x > 700 && p[0] > H.x); let said = 0; const later1 = () => { if (said++) return; S.say([nar('（白丸走得很快，沒有看地圖，也沒有聞。）'), ...蒼('……你早就知道在哪裡？')]); };
        const P0 = up.map((p, k) => [p[0], p[1], 0, k === Math.min(2, up.length - 2) ? later1 : null]); S.lead(h, P0.length ? P0 : [[1110, 560]], { spd: 1.75, far: 3.6, onFar: () => G.UI.toast('白丸在前面等你') }, () => { n.face = 1; const f = S.every(() => { if (!S.near(1110, 560, 2.2)) return; S.off(f);
          S.say([...(main ? [...雪('……你們怎麼來了？'), ...蒼('帳篷裡沒看到妳。'), ...雪('我睡不著。茂兵衛爺說的那張圖，我想先來看看。'), ...蒼('下次叫我。'), ...雪('……嗯。')] : []), ...丸('她埋的時候，我在旁邊看。', '她說，別告訴下一個人。等她自己來問。', '……結果妳沒問。所以我也沒說。'), ...雪('白丸！'), ...丸('……現在妳問了。這裡。挖。')], () => S.pt('d', DIG[0], DIG[1] + 6, '白丸指的地方', () => { S.rm('d'); let k = 0; const dg = S.every(() => { if (++k % 16 === 1) { S.fx('x2_core', 'fx_dust', { x: DIG[0], y: DIG[1], size: HHY(DIG[1]) * 1.4, by: 'w', anc: 'b', tpf: 3 }); G.SC.shake = 2; } if (k < 60) return; S.off(dg); S.prop(OBJ('dug_soil'), DIG[0], DIG[1] - 6, { wk: 0.9 }); const bx = S.prop(OBJ('buried_box'), DIG[0], DIG[1] + 2, { wk: 0.55 });
            S.later(20, () => S.say(蒼('（把匣子遞給小雪）要現在看嗎？'), () => { if (C('c10_xue') !== 'ask') return S.say(雪('……回去再看。我想在有燈的地方，慢慢看。'), () => { S.drop(bx); S.end(); }); S.say(雪('現在。我不想再等有人說可以了。'), () => { S.drop(bx); S.prop(OBJ('buried_box_open'), DIG[0], DIG[1] + 2, { wk: 0.6 }); S.fx('fx_seal_big', 'mend', { x: DIG[0], y: DIG[1] - 20, size: HHY(DIG[1]) * 1.3, by: 'w', tpf: 3, add: 1 }); S.later(24, () => S.say(Q.sl(RL, 0), () => S.end())); }); })); }); }, { obj: null, free: 1 })); }); }); }) },
      { t: 'fn', _si: 0, map: 'hub_shrine', text: '回神社，在燈下打開匣子', skip: () => C('c10_xue') === 'ask', run: Q.relic11b = (q, done) => SCENE(q, done, S => { const st = (G.PLACE && G.PLACE.hub_shrine && G.PLACE.hub_shrine.xue_stand) || (G.SC.def.nodes || {}).xue_stand || [900, 470], x = st[0] + 60, y = st[1] + 40; S.prop('a/p/objs/obj_stone_lantern_on.webp', x + 60, y - 6, { wk: 0.55 }); const bx = S.prop(OBJ('buried_box'), x, y, { wk: 0.5 });
        S.pt('b', x, y + 10, '匣子', () => { S.rm('b'); S.say([nar('（她把燈移近，才打開匣子。）')], () => { S.drop(bx); S.prop(OBJ('buried_box_open'), x, y, { wk: 0.55 }); S.fx('fx_seal_big', 'mend', { x, y: y - 20, size: HHY(y) * 1.3, by: 'w', tpf: 3, add: 1 }); S.later(24, () => S.say(Q.sl(Q.by.c11_s_relic, 0), () => S.end())); }); }, { obj: null, free: 1 }); }, { quiet: false }), lines: [say('soma', '（匣子裡是一支白色的花簪，和一封信。）'), say('soma', '「給下一個雪：不要當器。當你自己。」'), ...雪('……')] }] });
  Q.add({ id: 'c11_s_souls', ch: 11, title: '迷途的亡魂', desc: '城裡的亡魂找不到路。', reward: { gold: 400, exp: 420 }, need: () => D('c11_m1'),
    giver: { map: 'hub_city', at: 'center', dx: -220, dy: 30, u: 'n_hoan', name: '蓬庵', pid: 'hoan', need: () => D('c11_m1'), lines: [say('hoan', '黃泉的門開了，城裡多了很多……找不到路的人。'), say('hoan', '老夫治得了病，治不了這個。神社的人，拜託了。')] },
    steps: [{ t: 'kill', map: 'hub_city', at: 'center', n: 5, foes: ['onryo', 'aoonryo'], text: '淨化迷途的亡魂' },
      { t: 'talk', map: 'hub_city', at: 'center', dx: -220, dy: 30, u: 'n_hoan', name: '蓬庵', pid: 'hoan', text: '回報蓬庵', lines: [say('hoan', '……他們走了。'), say('hoan', '老夫看見一個孩子對我揮手。是三十年前沒救回來的那個。')] }] });
  /* 逃出黃泉（一直跑的地圖）：打完伊邪那美，照原路往回跑，由右往左；來的時候走過的崖路，十二張圖接成一條，走到哪畫到哪。
   * 一段快、一段慢：黑霧撲上來的時候只能跑（躲石頭、躲落石）；霧退下去的時候，路被地上的手封住，要把擋路的鬼打倒才過得去，霧還是會慢慢靠過來。
   * 霧裡有人叫你的名字；往回走就有手抓住你。倒下不送回神社，從最近的一段重跑。以下的距離都是「離起點多遠」。 */
  const RUN = 'Q_yomi_run', RUNL = 1672 * 12, RUNX = d => RUNL - d, RKW = [0, 168, 118],
    ROCK = [[1250, 640, 1], [1800, 806, 2], [2350, 730, 1], [2900, 630, 1], [3300, 800, 2], [5000, 660, 1], [5500, 800, 1], [6000, 622, 2], [6350, 740, 1], [6900, 640, 1], [7350, 812, 1], [7900, 700, 2], [8250, 630, 1], [10000, 780, 1], [10450, 640, 1], [10950, 720, 1], [11500, 812, 2], [11900, 628, 1], [12350, 760, 1], [12900, 660, 1], [13350, 806, 1], [15300, 650, 1], [15750, 790, 1], [16200, 700, 2], [16650, 628, 1], [17100, 806, 1], [17600, 720, 1], [18050, 640, 2], [18500, 800, 1]],
    GATE = [[4300, ['skel', 'skel', 'skel', 'skel']], [9300, ['shikome', 'shikome', 'shikome', 'skelred']], [14500, ['skelred', 'skelred', 'skel', 'skel', 'chionryo']]], CPT = [420, 3500, 4400, 8500, 9400, 13700, 14600],
    VOICE = [[2000, '蒼真，等等我。我跑不動了。', '我在這裡。……那不是我。'], [6500, '蒼真大人！不要丟下我們！', '別回頭。那些聲音，沒有腳步聲。'], [11700, '看我一眼就好。一眼就好。', '看前面！'], [17900, '蒼真——！', '有光！就在前面！']];
  { const bt0 = G.ASSET.boot.bind(G.ASSET); G.ASSET.boot = () => bt0().then(r => { const sq = n => RUN + (n === 'a' ? '' : '_' + n), m = { ch: 0, quest: 1, region: 'wind', town: false, lv: 90, spawn: null, mats: ['iron', 'bone', 'cloth', 'jade'], foes: ['skel', 'skelred', 'yomigun', 'shikome', 'chionryo'] };
      if (!G.D.scenes[RUN]) { G.D.scenes[RUN] = Object.assign({ name: '逃出黃泉', w: RUNL, h: 941, outer: [[0, 582], [RUNL, 582], [RUNL, 846], [0, 846]], obstacles: ROCK.map(([d, y, k]) => { const a = RKW[k] * 0.44, P = []; for (let i = 0; i < 10; i++) P.push([Math.round(RUNX(d) + Math.cos(i * 0.6283) * a), Math.round(y - 8 + Math.sin(i * 0.6283) * 15)]); return P; }), nodes: { center: [RUNX(900), 700], east_arrival: [RUNX(420), 710] }, start: [RUNX(420), 710], portals: [], persp: 1, noBack: 1, visK: 1.28, leadX: 0.05,
        loop: { w: 1672, seq: ['b', 'a', 'e', 'c', 'd', 'b', 'a', 'e', 'c', 'b', 'd', 'a'].map(sq), far: RUN + '_far', fk: 0.22 }, more: ['b', 'c', 'd', 'e', 'far'].map(sq) }, m); if (G.WORLD && G.WORLD.meta) G.WORLD.meta[RUN] = m; } return r; }); }
  function run11(q, done) { SCENE(q, done, S => { const H = G.H, SC = G.SC, END = 360, went = () => RUNL - H.x, hp = () => H.hpMax || 100, w = { x: H.x + 620, hold: 0, back: 0 }, IM = [1, 2].map(i => 'a/p/objs/yomi_rock' + i + '.webp'); let fin = 0, vi = 0, rk = null, rc = 60, turn = 0, gi = 0, gate = null, down = 0; H.face = -1; S.z.hushB = 1;
      G.ANIM.load('b_gd_hel').catch(() => {}); for (const [d, y, k] of ROCK) S.prop(IM[k - 1], RUNX(d), y, { w: RKW[k], base: k === 1 ? 0.94 : 0.9, face: d % 3 ? 1 : -1 });
      const xn = { npc: 'xue', name: '小雪', pid: 'xue', x: H.x + 80, y: H.y + 8, face: -1, walking: false, keep: 1, hold: true, _evc: 1, _qsKeep: 1, r: 0.96, un: { refH: 100 } }; S.z.props.push(xn); G.NPC.push(xn); const XN = { n: xn, q: [] }, GH = { on: 0, n: { npc: 'xue', name: '', x: 0, y: 640, face: 1, r: 0.8, un: { refH: 100 }, ghost: 1 }, q: [] };
      const vel = () => 3.1 * (1 + (((G.RPG.S || {}).spd || 0) + (G.GROW ? G.GROW.spdBonus() : 0)) / 100), live = e => e.st !== 'dead' && e.hp > 0, hand = (x, y, k, dl) => S.fx('b_gd_hel', 'hel_fx_dead_hand', { x, y, size: HHY(y) * k, by: 'w', anc: 'b', tpf: 5, delay: dl || 0 }), hands = (x, y, n, r) => { for (let i = 0; i < n; i++) hand(x + (Math.random() - 0.5) * r * 2, Math.min(842, Math.max(588, y + (Math.random() - 0.5) * r * 0.8)), 0.8 + Math.random() * 0.5, i * 4); };
      const hurt = k => { if (H.hp > hp() * 0.12) try { G.hurtHero(Math.round(hp() * k), H.x + 50); } catch (x) {} SC.shake = Math.max(SC.shake || 0, 6); };
      /* 追上來的黑霧：雲的圖染成墨色，一層一層疊，前緣一直翻 */
      const CL = [['roll', '#1a1424', 690, 760, 0, 0.95], ['saddle', '#241a30', 610, 640, 50, 0.9], ['drift', '#120e1a', 780, 700, -40, 0.95], ['haze', '#2c2038', 540, 620, 20, 0.8], ['roll', '#0e0b15', 850, 820, -120, 1], ['saddle', '#17111f', 720, 700, -260, 1], ['drift', '#0e0b15', 600, 900, -330, 1]];
      S.draw('o', c => { for (let i = 0; i < CL.length; i++) { const [n, col, y, W, dx, al] = CL[i], im = G.KF && G.KF.cloud(n, col); if (!im) continue; const h = Math.min(W * im.height / im.width * 1.5, 420), t = G.t * (gate ? 0.009 : 0.022) + i * 1.7, x = -150 + dx + Math.sin(t) * 26; c.save(); c.translate(w.x, 0); c.scale(-1, 1); for (let j = 0; j < 3; j++) { c.globalAlpha = al * (j ? 1 : 0.85); c.drawImage(im, x - W * (0.72 + j * 0.5), y - h * (0.62 + j * 0.05) + Math.cos(t * 1.3 + j) * 12, W, h); } c.restore(); } });
      S.lamp([90, 690], 9, 0.95); S.lamp([20, 660], 5, 1); S.lamp([200, 760], 6, 0.5);
      S.z.bar = () => (fin || G.DLG.active() ? null : gate && gate.on ? ['擋路的還有 ' + gate.L.filter(live).length + ' 隻', gate.L.filter(live).length / gate.n * 100, '#f0a060'] : ['離出口還有 ' + Math.max(0, Math.ceil((H.x - END) / 60)) + ' 步', Math.max(0, Math.min(100, (went() - 420) / (RUNL - END - 420) * 100)), w.x - H.x < 260 ? '#f07a5a' : '#9fd8ff']);
      /* 倒下：從最近的一段重跑 */
      S.z.onDown = () => { if (down || fin) return; down = 1; const at = CPT.filter(d => d <= went() + 5).pop() || CPT[0], cx = RUNX(at); hands(H.x, H.y, 9, 60);
        S.later(24, () => S.fade(() => { for (const e of G.E) if (e._qstg) S.off3(e); H.act = null; H.x = cx; H.y = 710; H.face = -1; H.st = 'idle'; H.hp = Math.round(hp() * 0.7); H.inv = 120; w.x = cx + 620; w.hold = w.back = 0; xn.x = cx + 80; xn.y = 720; gate = null; gi = GATE.filter(g => g[0] < at).length; vi = VOICE.filter(v => v[0] < at).length; if (rk && rk.n) S.drop(rk.n); rk = null; turn = 0; SC.snapCam && SC.snapCam(); }, () => { down = 0; S.bub(XN, '蒼真，起來！還能跑！', 160); }, '#0b0810')); };
      const main = () => { if (fin || down) return; const v = vel(), edge = SC.view().vw * 0.5, gap = w.x - H.x; S.aim(200, 700);
        /* 霧：撲上來的時候緊貼在後面，停下來兩秒就被追到；封路的時候先退下去，再慢慢爬過來 */
        if (w.back > 0) { w.back--; if (gap < edge + 200) w.x += 6; } else if (w.hold > 0) { w.hold--; w.x += 1.4; } else w.x -= gate ? (gap > edge + 320 ? 3 : 0.45) : v * (gap > edge + 40 ? 1.25 : gap > edge * 0.62 ? 1 : gap > 200 ? 0.95 : 0.9);
        if (gap < 60 && !(w.hold > 0) && !(w.back > 0)) { w.hold = 100; hands(H.x, H.y, 6, 70); hurt(0.16); }
        if (S.t % (gate ? 40 : 16) === 0) { const y = 600 + Math.random() * 230; hand(w.x - 10 - Math.random() * 60, y, 0.7 + Math.random() * 0.5); }
        /* 往回走：手從地上伸出來 */
        turn = H.st === 'walk' && H.face > 0 ? turn + 1 : Math.max(0, turn - 2); if (turn > 46 && !(gate && gate.on)) { turn = 0; hands(H.x, H.y, 7, 60); hurt(0.12); }
        for (const e of G.E) { if (!e._qstg || !live(e) || e.ally) continue; if (e.x > w.x + 20) { S.off3(e); continue; } if (!e._r11) { e._r11 = e._ra = e._cr1 = 1; e.hp = e.hpMax = Math.max(1, Math.round(e.hpMax * (e.elite ? 0.05 : 0.11))); e.atk = Math.round(e.atk * 0.75); } }   /* 血少、骨頭人不會再爬起來；牠們叫來的同伴也一樣 */
        /* 封路：一排手擋住整條路，打倒前面那一群才會縮回去 */
        if (!gate && GATE[gi] && went() > GATE[gi][0] - 780) { const [d, T] = GATE[gi], x = RUNX(d); gate = { x, L: [], n: T.length, on: 0, k: 0 }; w.back = 120; const g9 = gate; G.UI.banner('路被封住了', '打倒擋路的鬼'); G.AU && G.AU.sfx && G.AU.sfx('heavy'); S.mob(T.map((t, i) => ({ t, at: [x + 110 + (i % 3) * 80, 620 + i * 190 / Math.max(1, T.length - 1)] })), O => { if (gate !== g9) return O.forEach(e => S.off3(e)); g9.L = O; g9.n = O.length || 1; g9.on = 1; }); }
        if (gate) { if (S.t % 5 === 0) { const i = gate.k++ % 8; hand(gate.x + (Math.random() - 0.5) * 34, 592 + i * 35, 1 + Math.random() * 0.35); } if (H.x < gate.x + 48) { H.x = gate.x + 48; } if (xn.x < gate.x + 60) xn.x = gate.x + 60;
          if (gate.on && !gate.L.some(live)) { for (let i = 0; i < 6; i++) S.smoke(gate.x, 600 + i * 46, 1.1); gate = null; gi++; w.back = w.hold = 0; w.x = Math.min(w.x, H.x + edge + 90); rc = 90; SC.shake = 8; G.AU && G.AU.sfx && G.AU.sfx('heavy'); G.UI.banner('快跑！', '霧撲上來了'); } }
        if (VOICE[vi] && went() > VOICE[vi][0]) { const [, a, b] = VOICE[vi++]; GH.on = 110; S.bub(GH, a, 95); S.later(100, () => S.bub(XN, b, 160)); }
        if (GH.on > 0) { GH.on--; GH.n.x = Math.min(w.x - 70, H.x + edge * 0.4); }   /* 聲音從後面跟著來 */
        /* 小雪跟在旁邊跑，不會被霧追到 */
        { const tx = Math.min(H.x + 82, w.x - 190), ty = Math.max(600, Math.min(836, H.y + 12)), dx = tx - xn.x, dy = ty - xn.y, d = Math.hypot(dx, dy); if (d > (xn.walking ? 6 : 26)) { const s = Math.min(d, Math.max(2.4, Math.min(v * 1.6, d / 14))); xn.x += dx / d * s; xn.y += dy / d * s; xn.walking = true; if (Math.abs(dx) > 2) xn.face = Math.sign(dx); } else { xn.walking = false; } }
        /* 岩壁掉石頭（只在跑的時候）：地上先亮圈 */
        if (!rk) { if (!gate && went() > 1500 && H.x > END + 900 && --rc <= 0) { const T = 54, x = H.x - (H.st === 'walk' && H.face < 0 ? v * T * 0.92 : 0) + (Math.random() - 0.5) * 90, y = Math.min(836, Math.max(596, H.y + (Math.random() - 0.5) * 70)); rk = { x, y, t: T, n: null }; S.fx('x2_boss', 'fx_warn_circle', { x, y, size: HHY(y) * 1.9, by: 'w', sy: 0.45, tpf: 6, loop: 9, layer: 'g', a: 0.9, tint: '255,190,110' }); } }
        else { rk.t--; if (rk.t === 20) rk.n = S.prop(IM[0], rk.x, rk.y, { w: 150, base: 0.9, bob: -620, rot: 0 }); if (rk.n) { const u = 1 - rk.t / 20; rk.n.bob = -620 * (1 - u * u); }
          if (rk.t <= 0) { const { x, y } = rk, k = HHY(y); S.drop(rk.n); S.fx('x2_core', 'fx_debris', { x, y: y - k * 0.3, size: k * 2, by: 'w', tpf: 3, tint: '128,120,128' }); S.fx('x2_core', 'fx_smoke', { x, y: y - k * 0.2, size: k * 2, by: 'w', tpf: 3, a: 0.7, tint: '150,144,150' }); S.fx('x2_core', 'fx_crack_m', { x, y, size: k * 1.8, by: 'w', sy: 0.5, tpf: 6, layer: 'g', a: 0.8 }); SC.shake = Math.max(SC.shake || 0, 5); G.AU && G.AU.sfx && G.AU.sfx('heavy');
            if (Math.hypot(H.x - x, (H.y - y) * 1.5) < k * 0.9) hurt(0.14); for (const e of G.E) if (live(e) && !e.ally && Math.hypot(e.x - x, (e.y - y) * 1.5) < k) try { G.damageOni(e, 1.6, true); } catch (x2) {} rk = null; rc = 60 + Math.random() * 60; } }
        if (H.x < END) { fin = 1; S.fade(() => { for (const e of G.E) if (e._qstg) S.off3(e); }, () => done && done(), '#f3efe6', 1); } };
      S.say(Lx(雪('……後面，有東西追來了。'), 丸('跑！')), () => { G.UI.banner('別回頭', '往左跑，跑到有光的地方'); S.every(main); }); }); }
  /* 測試頁：從任何地方直接試；跑完回到原本的地方 */
  const IZ11 = ['BG_R11_IZ01', 'W_R11_05'];   /* 打伊邪那美的地方（65_maps 把舊的門前換成黃泉淨化之地） */
  let runBack = null; Q.run11 = () => { if (G.SC.id !== RUN) runBack = G.SC.id; G.SC.trans = { t: 0, to: RUN, at: null }; };
  const run11q = () => { const s = Q.active('c11_after') && G.SAVE.data.qs.c11_after; return !!(s && s.s === 1); };   /* 主線正走到這一步 */
  { const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = en0.apply(this, arguments);
      if (id === RUN) G.STORY.later(20, () => { if (G.SC.id === RUN && !run11q() && !(G.QSTAGE && G.QSTAGE.Z)) run11(null, () => { G.SC.trans = { t: 0, to: runBack || 'hub_shrine', at: null }; }); });
      if (IZ11.includes(id) && run11q()) G.STORY.later(50, () => { if (G.SC.id === id && run11q() && !G.SC.trans && !G.DLG.active()) G.SC.trans = { t: 0, to: RUN, at: null }; });   /* 還沒開始跑就離開過：回到門前就接著跑 */
      return r; }; }
  Q.add({ id: 'c11_after', ch: 11, main: true, postBoss: true, silent: true, title: '後日談・黃泉', need: () => F().boss_W_R11_05, reward: { exp: 360 },
    steps: [{ t: 'cut', map: 'W_R11_05', lines: () => [say('izanami', '（藤蔓散去，女神的身影變得透明。）……謝謝。'), say('izanami', '孩子。我把我剩下的時間給你。'), say('izanami', '「器歸無」……那是我寫的。可是，我寫錯了。'), say('izanami', '我以為守珠者一定會被吞掉、被所有人忘記。……其實不必。'), say('izanami', '守珠者不必被吞掉。只要有人願意分擔——人也好，妖也好。'),
      Q.bond() >= 2 ? say('izanami', '你身邊有很多妖怪的味道。……很好。') : say('izanami', '……你身邊，妖怪的味道太少了。'), ...雪('（小雪的手，不再透明了。）'), say('izanami', '門要關了。照你們來的路，跑回去。'), say('izanami', '不管聽到誰的聲音，都別回頭。'), { do: () => G.STORY.later(12, () => { if (IZ11.includes(G.SC.id)) G.SC.trans = { t: 0, to: RUN, at: null }; }) }] },
      { t: 'fn', _si: 'n1', map: RUN, text: '照原路跑出黃泉', run: (q, done) => run11(q, () => { done(); G.SC.trans = { t: 0, to: 'W_R11_01', at: G.D.scenes.W_R11_01.nodes.west_arrival.slice() }; }) },
      { t: 'cut', _si: 'n2', map: 'W_R11_01', lines: () => [...雪('……出來了。'), ...丸('手給我看。', '……嗯，看得見。')] }] });

  /* ======================= 第十二章　立約 ======================= */
  /* r3.847.0：出發前再跟誰多說幾句（F().c12last）；最後打大禍津日時，那個人會多一句（149） */
  const LAST = { xue: ['小雪', [...雪('蒼真，手借我一下。'), nar('（她把手放在你手上，比了比大小。）'), ...雪('記好了。等一下要是看不見我，就找這個大小的手。')], '手還在！你也還在！'],
    shiro: ['白丸', 丸('我守了三百年的門。', '今天不守了。門後面沒有人，都在我前面。'), '……往前走。後面有我。'],
    shion: ['汐音', [say('shion', '我包了五十條布。'), ...蒼('這麼多？'), say('shion', '我希望一條都用不到。可是我還是包了。')], '剩四十九條了！你給我小心一點！'],
    kuzuha: ['葛葉', [say('kuzuha', '我不說「小心」。說了，好像你會出事一樣。'), say('kuzuha', '……早去早回。')], '燈還亮著。你別想賴在這裡。'],
    hayate: ['颯', [say('hayate', '打完來比一場。從這裡跑到神社。'), ...蒼('你會飛。'), say('hayate', '那我用跑的！……就這一次喔。')], '喂！你還欠我一場賽跑！'],
    ibaraki: ['茨木', [say('ibaraki', '人類。活著回來。'), say('ibaraki', '……這不是拜託，是命令。')], '命令還沒完成，不准倒！'] };
  Q.last12 = () => LAST[F().c12last] && [F().c12last, LAST[F().c12last][0], LAST[F().c12last][2]];
  function last12(q, done) { SCENE(q, done, S => { const w = F().c7wish, W = { name: ['寫了妳的名字。', '……只有名字？', '寫了兩次。'], meal: ['大家一起吃飯。', '你的願望好小喔。', '……不小。還沒實現過。'], blank: ['沒寫。', '為什麼？', '不想交給竹子。我自己去做。'] }[w], J = id => id === 'xue' || !!(G.PARTY && G.PARTY.joined && G.PARTY.joined(id));
      const pick = () => S.ask([], Object.keys(LAST).filter(J).map(id => ['跟' + LAST[id][0] + '說', LAST[id][1], id]), v => { F().c12last = v; G.SAVE.markDirty(); S.end(); });
      S.later(24, () => (W ? S.say([...雪('七夕那張短籤，你寫了什麼？'), ...蒼(W[0]), ...雪(W[1]), ...蒼(W[2])], () => S.later(20, pick)) : pick())); }, { quiet: false }); }
  Q.add({ id: 'c12_m1', ch: 12, main: true, title: '月下鳥居', desc: '最後的路上，和每位夥伴說說話。', reward: { exp: 500, gold: 400 }, need: () => F().ch12,
    steps: [{ t: 'gather', map: 'W_R12_01', text: '和夥伴們說話', spots: [
      { at: 'west_arrival', dx: 140, label: '白丸', lines: [...丸('我一開始就說了，風的味道不對。', '……現在也不對。可是我不怕了。')] },
      { at: 'center', dx: -80, label: '葛葉・颯', lines: () => [say('kuzuha', '狐族的燈，借你照路。'), D('c9_s_hayate') ? say('hayate', Q.choice('hayate_end') === 'lend' ? '師父借出去的，我今天連本帶利拿回來。' : Q.choice('hayate_end') === 'live' ? '師父沒救成的人，我替他救。而且——兩個都活著回來。' : '師父沒救成的人，我替他救。') : say('hayate', '……走吧。')] },
      { at: 'east_arrival', dx: -160, label: '汐音・茨木', lines: () => [D('c10_s_shion') ? say('shion', Q.choice('shion_end') === 'angry' ? '娘，我還在氣喔。所以妳要看到最後。' : '娘在海裡等我。我要回去告訴她，我也做到了。') : say('shion', '……我會守住小雪。'), G.PARTY && G.PARTY.joined && G.PARTY.joined('ibaraki') ? say('ibaraki', '道摩的帳，今天算清。') : say('soma', '（你想起沒有跟來的茨木。）')] }] },
      { t: 'fn', _si: 'n1', map: 'W_R12_01', text: '出發前，再跟一個人多說幾句', run: last12 }] });
  /* r3.847.0：三個地方各給誰守——F().c12post = { sky, water, road }；下一戰（月下小社）他們真的在那三邊打，立約殿前、終焉高台下也看得到 */
  const POST = () => Object.assign({ sky: 'tengu', water: 'kappa', road: 'fox' }, F().c12post || {});
  const CLAN = id => ({   /* f：[圖, 大小, 出手, 站著, 走路, 原圖朝向] */
    tengu: { who: 'tengu_elder', lead: ['n_t_tengu_elder', '天狗長者'], on: '天上的事，交給天上的。', off: '……守屋頂也是守。屋頂也在天上。', cry: '（哨聲）右邊的霧動了！', f: [['tengu', 1.0, 'attack'], ['aotengu', 0.95, 'attack']] },
    kama: { who: 'kamaitachi|鎌鼬長兄', on: '三弟說，他這次要飛在最前面。……不行。', off: '孩子交給我們。他們本來就睡在我們的屋頂下。', cry: '一陣風，三把鐮刀。', f: [['b_kama', 0.86, 'kama1_spin_left3q', 'kama1_idle_left3q', 'kama1_run_left3q', -1], ['b_kama', 0.76, 'kama2_storm_left3q', 'kama2_idle_left3q', 'kama2_run_left3q', -1], ['b_kama', 0.76, 'kama3_storm_left3q', 'kama3_idle_left3q', 'kama3_run_left3q', -1]] },
    kappa: { who: 'kappa_general', on: '水道！我閉著眼睛都會游！', off: '神社有井嗎？有？那我就守井！', cry: '來啊！來比相撲！', f: [['b_kappa', 1.2, 'kappataisho_push_right3q', 'kappataisho_idle_right3q', 'kappataisho_walk_right3q'], ['aokappa', 0.95, 'attack']] },
    fox: { who: 'fox_elder', lead: ['n_t_fox_elder', '狐族長者'], on: '狐火一路點過去。回來的時候，照著走就好。', off: '老身年紀大了。正好，陪小孩說故事。', cry: '往燈多的地方退！', f: [['yokyubi', 0.95, 'attack'], ['kitsunebi_ao', 0.6, 'attack']] },
    oni: { who: 'gonroku', on: F().oniFriend ? '好。誰敢過來，先問我的榔頭。' : '我一個人也算一族？……行。', off: F().oniFriend ? '……那我去煮飯。鬼族煮的，很大碗。' : '我修柵欄。閒不住。', cry: '一個！……兩個！……喂，別跑！', f: [['n_t_oni_veteran', 1.02, 'dialogue', 'dialogue', 'walk']].concat(F().oniFriend ? [['akaoni', 1.12, 'attack'], ['kioni', 1.05, 'attack']] : []) } })[id];
  /* 站一隊；fight＝會打：守著自己那一邊，敵人靠近就上前砍，打完走回來 */
  function squad(S, id, x, y, dir, fight) { const c = CLAN(id), L = c.f.map((f, i) => S.pet(f[0], x + dir * (i * 58 - 10), y + (i % 2 ? 40 : -12), f[1], { nat: f[5] || 1, face: dir * (f[5] || 1), act: f[3], _f: f, _i: i, ph: i * 260 })), h = c.lead ? S.who(c.lead[0], c.lead[1], x - dir * 66, y - 20, { pid: c.who, face: dir }) : { n: L[0], q: [] };
    if (!fight) return { L, h, c }; let cried = 0; for (const n of L) { n._hx = n.x; n._hy = n.y; n._cd = 40 + n._i * 30; }
    S.every(() => { for (const n of L) { const f = n._f, k = HHY(n.y), face = d => { if (Math.abs(d) > 3) n.face = Math.sign(d) * n.nat; };
          if (n._at > 0) { n._at--; if (n._at === 18 && n._tg && n._tg.hp > 0 && n._tg.st !== 'dead') { const e = n._tg, sd = Math.sign(e.x - n.x) || 1; G.damageOni(e, 1.1, false, false, { party: { face: sd } }); try { G.YSK.ELFX.go(G.H, 'cross_cut', e.x, e.y - HHY(e.y) * 0.45, {}, 26); } catch (x2) {} } if (!n._at) { n.act = f[3]; n._cd = 46 + Math.random() * 30; } continue; }
          if (n._cd > 0) n._cd--; let e = null, bd = k * 3.4; for (const q of G.E) { if (!q._qstg || q.st === 'dead' || q.hp <= 0 || q.delay > 0) continue; const d = Math.hypot(q.x - n._hx, (q.y - n._hy) * 1.3); if (d < bd) { bd = d; e = q; } }
          const tx = e ? e.x - (Math.sign(e.x - n.x) || 1) * k * 0.55 : n._hx, ty = e ? e.y + (n._i % 2 ? 8 : -8) : n._hy, dx = tx - n.x, dy = ty - n.y, d = Math.hypot(dx, dy); if (e && !cried) { cried = 1; G.UI.banner({ gonroku: '權六', kappa_general: '河童大將' }[c.who] || (c.lead ? c.lead[1] : c.who.split('|').pop()), c.cry); }
          if (d > 8) { const v = Math.min(d, 1.9 * G.SC.depth(n.y)); n.x += dx / d * v; n.y += dy / d * v; n.st = 'walk'; n.act = f[4] || (f[3] ? f[3] : undefined); face(dx); } else { n.st = 'idle'; n.act = f[3]; if (e) face(e.x - n.x); else n.face = dir * n.nat; }
          if (e && n._cd <= 0 && Math.hypot(e.x - n.x, (e.y - n.y) * 1.3) < k * 0.95) { n._at = 34; n._tg = e; n.act = f[2]; face(e.x - n.x); } } }); return { L, h, c }; }
  Q.post12 = (q, done) => SCENE(q, done, S => { const H = G.H, [X, Y] = [840, 500]; H.x = X - 10; H.y = Y + 72; H.face = 1; const kama = !!F().hw_reloc, U = [], put = (u, n, x, y, p) => S.who(u, n, x, y, Object.assign({ face: x < X ? 1 : -1 }, p || {}));
      S.empty(); S.prop('a/p/objs/obj_floor_map.webp', X, Y + 14, { wk: 1.5 }); for (const [x, y] of [[-68, -22], [70, -20], [-84, 20], [86, 22]]) S.prop('a/p/objs/item_onigiri_one.webp', X + x, Y + 15, { wk: 0.34, bob: y - 12 }); S.here('文也', '天狗長者', '狐族長者', '權六', '鬼鍛冶權六', '河童長者', '河童大將', '鎌鼬長兄'); S.cam(X, Y + 26);
      put('n_fumiya', '文也', X + 4, Y - 62, { pid: 'fumiya', face: 1 }); put('n_t_tengu_elder', '天狗長者', X - 172, Y - 40, { pid: 'tengu_elder' }); put('n_t_fox_elder', '狐族長者', X + 170, Y - 42, { pid: 'fox_elder' }); put('n_t_oni_veteran', '權六', X + 212, Y + 26, { pid: 'gonroku' }); put('n_t_kappa_mentor', '河童長者', X - 196, Y + 30, { pid: 'kappa_elder' }); S.pet('b_kappa', X - 120, Y + 66, 1.15, { act: 'kappataisho_idle_right3q', face: 1 }); if (kama) [0, 1, 2].forEach(i => S.pet('b_kama', X + 250 + i * 70, Y - 30 + (i % 2) * 52, i ? 0.7 : 0.82, { act: 'kama' + (i + 1) + '_idle_left3q', face: 1, ph: i * 300 }));
      const post = {}, used = {}, NAME = { tengu: '天狗', kama: '鎌鼬三兄弟', kappa: '河童', fox: '狐族', oni: F().oniFriend ? '鬼族' : '權六' }, ask = (k, t, ids, nx) => S.ask([say('fumiya', t)], ids.filter(i => !used[i]).map(i => [NAME[i], [say(CLAN(i).who, CLAN(i).on)], i]), v => { post[k] = v; used[v] = 1; nx(); });
      S.later(80, () => S.say([nar('（大家圍成一圈。文也把地圖攤在地上，四個角用飯糰壓著。）'), say('fumiya', '三個地方要人守。高台上空、水道、路口。'), say('fumiya', '剩下的人，留在神社保護大家。……這個也很重要，不是剩下的。')], () => ask('sky', '高台上空，誰去？', kama ? ['tengu', 'kama'] : ['tengu'], () => ask('water', '水道呢？', ['kappa', 'oni'], () => ask('road', '路口呢？', ['fox', 'oni'], () => {
        F().c12post = post; G.SAVE.markDirty(); S.say(['tengu', 'kama', 'kappa', 'fox', 'oni'].filter(i => !used[i] && (i !== 'kama' || kama)).map(i => say(CLAN(i).who, CLAN(i).off)).concat([...雪('（看著地圖）以前，這種地方都只寫一個人的名字。'), ...蒼('現在寫不下了。')]), () => S.end()); }))))); });
  { const show = (map, when, P) => DECO({ map, when, get pets() { const p = POST(); return ['sky', 'water', 'road'].flatMap((k, j) => CLAN(p[k]).f.map((f, i) => [f[0], P[j][0] + P[j][2] * i * 52, P[j][1] + (i % 2 ? 34 : -10), f[1], { act: f[3], face: P[j][2] * (f[5] || 1), ph: i * 260 + j * 90 }])); }, get who() { const p = POST(); return ['sky', 'water', 'road'].map((k, j) => [CLAN(p[k]), P[j]]).filter(z => z[0].lead).map(([c, z]) => [c.lead[0], c.lead[1], z[0] - z[2] * 60, z[1] - 18, null, { pid: c.who, face: z[2] }]); },
      tick: L => { const b = !!(G.BOSS && G.BOSS.enc && !G.BOSS.enc.done); for (const n of L) n.a = Math.max(0, Math.min(1, (n.a === undefined ? 1 : n.a) + (b ? -0.04 : 0.04))); } });
    show('W_R12_04', () => D('c12_m3') && !F().boss_W_R12_04, [[210, 560, 1], [250, 730, 1], [120, 830, 1]]); show('W_R12_06', () => D('c12_m4') && !F().boss_W_R12_06, [[190, 520, 1], [230, 700, 1], [300, 800, 1]]); }
  Q.add({ id: 'c12_m2', ch: 12, main: true, after: 'c12_m1', title: '全境動員', desc: '請各地的朋友前來助陣。', reward: { exp: 500, gold: 400 },
    steps: [{ t: 'talk', map: 'W_R02_05', at: 'west_arrival', dx: 120, u: 'n_t_kappa_mentor', name: '河童長者', pid: 'kappa_elder', text: '請河童長者助陣', skip: () => Q.isDone('hw8'), lines: () => [F().kappaFriend ? say('kappa_elder', '恩人的事，就是河童的事！') : say('kappa_elder', '……哼。看在河的份上，幫你一次。')] },
      { t: 'talk', map: 'W_R03_05', at: 'center', u: 'n_t_fox_elder', name: '狐族長者', pid: 'fox_elder', text: '請狐族長者助陣', skip: () => Q.isDone('hw8'), lines: [say('fox_elder', '九尾大人說，狐族全員出陣。')] },
      { t: 'talk', map: 'W_R04_04', at: 'center', u: 'n_t_tengu_elder', name: '天狗長者', pid: 'tengu_elder', text: '請天狗長者助陣', lines: [say('tengu_elder', '天上的風，會替你們開道。')] },
      { t: 'talk', map: 'hub_city', at: 'center', dx: 300, u: 'n_t_oni_veteran', name: '鬼鍛冶權六', pid: 'gonroku', text: '請鬼鍛冶權六助陣', lines: () => [F().oniFriend ? say('gonroku', '鬼族的刀，磨好了。酒吞大人也在山下等你。') : say('gonroku', '鬼族……還在猶豫。我一個人跟你去。')] }] });
  Q.add({ id: 'c12_m3', ch: 12, main: true, after: 'c12_m2', title: '月下小社', desc: '收回散落的寶珠之力。', reward: { exp: 520, gold: 420 },
    /* r3.796.0：守點改成真的施法（356 ritual）：小雪在陣中收回寶珠之力，進度條、碎玉飛回、敵人衝向小雪 */
    steps: [{ t: 'fn', map: 'W_R12_03', at: 'center', text: '守住月下小社，讓小雪收回寶珠之力', label: '月下小社', lines: [...雪('給我一點時間……我要把散掉的力量收回來。')],
      /* r3.847.0：你派的三隊真的守在那三邊，敵人從三個方向來 */
      run: (q, done) => SCENE(q, done, S => { const s = q.steps[0], p = POST(); squad(S, p.road, 440, 690, -1, 1); squad(S, p.water, 1230, 690, 1, 1); squad(S, p.sky, 836, 810, 1, 1); S.guard({ at: 'center', zones: [[1500, 690], [170, 700], [836, 850]], dur: 75, foes: ['doma_archer', 'doma_ritualist', 'doma_shield_soldier'], title: '收回寶珠之力', sub: '別讓道摩軍靠近小雪',
        intro: typeof s.lines === 'function' ? s.lines() : s.lines, lines: { start: '……開始了。', hit: '……唔！', near: '道摩軍靠近陣了，收回的速度變慢！',
          25: { who: 'xue', text: '第一份……回來了。' }, 50: { who: 'shiro', text: '別讓他們碰到陣！她快一半了！' }, 75: { who: 'xue', text: '還差一點……我撐得住。' } },
        outro: [...雪('……剛剛，我沒有回頭看。', '因為我知道，三邊都有人。', '……都回來了。散掉的力量，全部。'), ...蒼('手還冷嗎？'), ...雪('不冷。……走吧，去立約殿。')] }, () => S.end()); }) }] });
  /* r3.238.0：第 12 章「由來」——立約殿門前，白丸把整個故事從頭說完（打道摩前） */
  const ORIGIN = () => { const z = G.JW ? G.JW.count() : { safe: 9, majin: 0 }, hs3 = !!(Q.isDone && Q.isDone('hs_3')); return [say('', '（立約殿的門前。風停了，四周靜得聽得見心跳。）'),   /* r3.282.0：由來段縮短（古約、地脈已在第 6、11 章講過） */
    say('shiro', '進去之前，有件事該說了。……三百年了。'),
    say('shiro', '三百年前，寶珠裂了，碎成十二顆，散到各地。'),
    say('shiro', '神社的巫女——雪——用自己的命把封印補上，跟著碎玉一起消失了。之後，所有人都忘了她。'),
    say('shiro', '她撿過一隻被丟在石階下的小狗。……那隻狗，就是我。'),
    say('shiro', '記得她的，只剩兩個：我，還有道滿。他那晚被支開，趕回來的時候，已經沒有人記得雪。'),
    hs3 ? say('shiro', '那晚被支開的，還有一個劍士。……你的刀，我認得。') : null,
    say('shiro', '他追上偷玉的叛徒，把那顆玉搶回來，三百年都帶在胸口。他發誓：下一個器，不要再被忘記。'),
    z.majin ? say('shiro', '可他信了那張假古文，玉吞得太多。現在站在裡面的，一半是道滿，一半是禍津日。') : say('shiro', '他信了那張假古文。……可他手上的玉不多，他還是道滿。還來得及。'),
    say('xue', '伊邪那美大人補的那句——「十二分而十二守」。我想念給他聽。'),
    z.safe <= 3 ? say('xue', '……我們守住的玉不多。可是，還有你們。') : say('xue', '我們守住的每一顆玉，都有一個願意分擔的人。'),
    say('shiro', '雪要我守的，不是一扇門。是門後面的人。'),
    say('xue', '白丸。你記得雪的名字。……我也會記得你的。'),
    say('shiro', '走吧。他在等。')].filter(Boolean); };
  G.ORIGIN12 = ORIGIN;   /* 給 173：對話擴寫換掉台詞後，再把由來段接回最前面 */
  Q.add({ id: 'c12_m4', ch: 12, main: true, after: 'c12_m3', title: '立約殿', desc: '道摩在立約殿等著。', reward: { exp: 300 },
    steps: [{ t: 'goto', map: 'W_R12_04', text: '前往立約殿', lines: () => [...ORIGIN(), say('doma', '來了。'), say('doma', '把小雪交給我。守珠者，我來當。她……可以活下去，也不會被忘記。'), say('doma', '你們說得輕鬆。分擔？三百年來，誰分擔過？……只有我記得她。'), Q.xue() >= 5 ? say('xue', '道摩。……三百年前的雪，不會希望你這樣做。') : say('xue', '（小雪沒有說話，只是緊緊握住你的手。）'), say('doma', '不要叫那個名字！'), ...蒼('一起守。不需要任何人被忘記。'), say('doma', '……天真。那就讓我看看，你的天真有多硬。')] },
      ] });
  Q.add({ id: 'c12_m5', ch: 12, main: true, after: 'c12_m4', title: '終焉高台', desc: '大禍津日醒了。', reward: { exp: 300 }, need: () => F().boss_W_R12_04,
    steps: [{ t: 'goto', map: 'W_R12_06', text: '前往終焉高台', lines: () => [say('doma', '（被打倒的道摩，看著天空。）……原來，你們真的能做到。'), say('doma', '大禍津日已經醒了。去吧。……替我，跟雪說聲對不起。'), ...雪('（高台上，黑色的天空裂開一道縫。）……來了。')] }] });
  Q.add({ id: 'c12_end', ch: 12, main: true, postBoss: true, silent: true, title: '結局', need: () => F().boss_W_R12_06, reward: {},
    steps: [{ t: 'cut', map: 'W_R12_06', lines: () => {
      const bond = Q.bond(), xue = Q.xue(), heart = ['c9_s_hayate', 'c10_s_shion'].filter(D).length + (C('c6_confess') === 'confess' ? 1 : 0);
      const end = xue >= 6 && bond >= 2 && heart >= 2 ? 'true' : bond <= -2 ? 'storm' : 'nameless';
      if (G.SC.id === 'W_R12_06' && F().boss_W_R12_06) { G.SAVE.data.flags.ending = end; G.SAVE.markDirty(); }   /* r3.596.0：只有真的在終焉高台打完才記結局（別處預讀台詞會誤記 → 城變重建期） */
      if (end === 'true') return [say('izanami', '（光中傳來女神的聲音。）……你們找到了。第三條路。'), ...雪('寶珠的力量……分成了好多份。', '人、妖、神……每個人都拿了一點。'), say('fox_elder', '狐族的燈，亮著。'), say('kappa_elder', '河，流著。'), say('tengu_elder', '風，吹著。'), ...雪('蒼真。我還在。……我是小雪。'), say('soma', '（她伸出手。那隻手，溫暖而實在。）'), say('', '—— 真結局・第三條路 ——')];
      if (end === 'storm') return [say('soma', '（大禍津日倒下了。可是天空沒有放晴，而是下起了暴雨。）'), ...雪('封印……少了妖怪們的那一份。', '我得留下來。'), say('soma', '小雪！'), ...雪('……謝謝你。這一路，很開心。'), say('', '—— 結局・暴雨歸來 ——')];
      return [say('soma', '（大禍津日倒下了。天亮了。）'), ...雪('封印……修好了。', '可是我，好像有一點點不見了。'), ...雪('沒關係。我會在神社，一直守著大家。'), say('soma', '（小雪留在神社，成為新的鎮守。人們漸漸忘了她的名字，只記得神社裡，有一位溫柔的守護者。）'), say('', '—— 結局・無名的守護者 ——')]; } }],
    done() { setTimeout(() => G.MAIN.end(), 1500); } });
  Q.add({ id: 'c12_s_kota', ch: 12, title: '出陣前的劍', desc: '出陣前，小太想讓你看看他的劍。', p12: { title: '小太的劍', desc: '小太想讓你看看他練的劍。' }, reward: { exp: 400 },
    giver: { map: 'hub_city', at: 'gate', dx: -120, u: 'n_toma', name: '冬馬', pid: 'toma', need: () => D('c8_s_kota') && F().ch12, lines: [say('toma', '小太說，要在出陣前，讓你看看他的劍。')] },
    steps: [{ t: 'talk', map: 'W_R01_01', at: 'home_stand', dx: 60, u: 'n_renta', name: '小太', pid: 'kota', text: '回水車村看小太的劍', lines: [say('kota', '蒼真哥哥，看好了！'), say('soma', '（小太的劍，又直又穩。）'), say('kota', '……我要守住村子。你們，一定要回來喔。')] }] });
  Q.add({ id: 'c12_s_yoshitsune', ch: 12, title: '義經的道別', desc: '牛若丸想在決戰前和你比一場。', p12: { title: '義經的約定', desc: '牛若丸想和你比一場。' }, reward: { exp: 500, item: [13, 4] },
    giver: { map: 'W_R07_03', at: 'center', u: 'n_kozueha', name: '牛若丸', pid: 'ushiwaka', need: () => F().ushiwaka && F().ch12, lines: [say('ushiwaka', '要去打最後一仗了？'), say('ushiwaka', '來，跟我比一場。贏了，我就把我的劍法教給你。')] },
    steps: [{ t: 'kill', map: 'Q_gojo_bridge_duel', at: 'center', n: 1, foes: ['kengo'], elite: '牛若丸', eliteSub: '「讓我看看你的劍！」', text: '和牛若丸比劍' },
      { t: 'talk', map: 'Q_gojo_bridge_duel', at: 'center', u: 'n_kozueha', name: '牛若丸', pid: 'ushiwaka', text: '和牛若丸說話', lines: [say('ushiwaka', '哈哈！輸了輸了！'), say('ushiwaka', '……回來的時候，再陪我比一場。說好了。')] }] });
})();
