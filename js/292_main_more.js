/* ==========================================================================
 * 檔案    : js/292_main_more.js
 * 版本    : r3.867.0  (2026-12-30)　人物站位、名牌與對話修正；21 位居民換新圖（頭身比例修正，阿紺、平八的娘、阿鈴、阿春、權太、小太郎、小六改用自己的圖，小六加半身像）；神木大小；外傳隊友台詞；測試頁新增立體模型感開關（預設關）
 * 舊版    : r3.861.0  (2026-12-29)　新鏡頭用到全部地圖（第 2～12 章、探索、任務、副本、外傳、守護之龍、終章；城鎮用等比例縮小）；橋的前排欄杆會遮住人、不能站在欄杆上；地面斜線不再有鋸齒、地圖兩端不再有對稱花紋；59 張地圖改名
 * 舊版    : r3.860.0  (2026-12-29)　第 1 章新鏡頭（遠近自然縮放，走路、劇情、頭目戰同一套）；78 張地圖改好懂的名字，台詞、任務、天下爭霸據點一起改；章末由小雪帶你一起回神社、直接接後山封印檢查；披肩、古錢當場說
 * 舊版    : r3.858.0  (2026-12-28)　第 11 章照新順序（分藥、送亡魂、小雪失蹤、後山遺物、下黃泉）；漲潮重做、避潮台用得到；奪回兩岸城改 8 波；潮汐祭重做；同一張圖一次只打一件；說話與打鬥的人原地交接、同一人不再站兩個；普攻漏傷害補回；轉生後外傳不再直接開
 * 舊版    : r3.849.0  (2026-12-26)　第 6 批任務改版：第 1、4、5、6 章的玩法與台詞；獸徑與工具箱改由白丸說話；小太圖片修正；白天下雨看得清楚
 * 舊版    : r3.847.0  (2026-12-26)　第 5 批任務改版：第 3、7、10、11、12 章的玩法與台詞；演出撞圖改排隊；城中一日不會卡住；水妖會搶竹筒
 * 說明    : ・第一章（救回小太之後、第二章開演之前，主線）：
 *             c1_x1「回禮」阿松 → 風口河灘的鎌鼬（風玉被黑衣人偷走的線索）→ 回聚落
 *             c1_x2「燒焦的收貨單」權爺 → 竹林舊社調查、擊退被黑符引來的赤鬼 → 神社小雪（接第二章的黑符、水閘）
 *             c1_x3「石狛犬的夜」神社小雪與白丸（白丸的過去、第一章收尾）
 *           ・結局之後（c12_end 完成）：已加入、但不在出戰位上的夥伴，回到各自的地方站著（白丸＝神社、汐音＝共岸河堤、葛葉＝狐社前庭、颯＝雷原水井、
 *             茨木＝鬼族的里、源賴光＝兩岸城、建御雷＝神社後山、役小角＝巨杉山嶺）。第一次說話＝之後的故事；之後＝聊聊／一起走吧（放回出戰位）。
 *           ・結局之後，主要人物（權爺、阿松、勘婆、鐵心、文也、景綱、澄岳、三位長者、權六、時雨、河童大將、孫六）對話多「近況」。
 * 旗標    : c1x_gift、c1x_receipt、c1x_night、post_<夥伴>
 * 依賴    : 53_quest、49_party（slots／setSlot／DEF）、52_hub（marks）、63_text（主線台詞）
 * ========================================================================== */
'use strict';
(function () {
  const Q = G.QST; if (!Q || !Q.add) return;
  const SC = G.SC, A = G.ANIM, F = () => G.SAVE.data.flags, HH = () => G.HERO_H, TK = 1000 / 60, act = Q.act;
  const say = (who, text) => ({ who, text }), nar = t => say('', t), 蒼 = t => say('soma', t), 雪 = t => say('xue', t), 白 = t => say('shiro', t);
  const flag = k => Object.assign(act(() => { F()[k] = 1; G.SAVE.markDirty(); }), { _flag: k });
  const shiroOn = () => ((G.PARTY && G.PARTY.slots ? G.PARTY.slots() : []) || []).includes('shiro');
  const S = (...a) => () => shiroOn() ? a : [];

  /* ============================ 第一章補強 ============================ */
  /* r3.849.0：小太自己去。沿路走過那晚躲的地方，飯糰由他親手交給長兄 */
  const OBJ = n => 'a/p/objs/obj_' + n + '.webp', HHY = y => G.HERO_H * SC.depth(y), SCENE = (q, done, run, o) => G.QSTAGE ? G.QSTAGE.scene(Object.assign({ q, done }, o || {}), run) : done();
  let KOTA = { h: { q: [], n: null }, hold: 0 }; (function reg() { if (!(G.QSTAGE && G.QSTAGE.mate)) return setTimeout(reg, 60); KOTA = G.QSTAGE.mate({ name: '小太', pid: 'kota', u: 'n_kota', stand: ['rescued_rise', 3], maps: /^W_R01_/, when: () => Q.active('c1_x1'), at: () => { const o = SC.id === 'W_R01_01' && G.NPC.find(n => n && n.name === '小太' && n.x > -900); return o ? [o.x, o.y] : null; } }); })();
  Q.add({ id: 'c1_x1', ch: 1, main: true, after: 'c1_after', title: '回禮', desc: '小太想謝謝救過他的鎌鼬。', reward: { exp: 90, gold: 80 }, mig: { v: 1, m: [2, 3] },
    giver: { map: 'W_R01_01', at: 'home_stand', u: null, name: '阿松', pid: 'matsu', lines: () => [say('matsu', '蒼真！你來得正好。'), say('matsu', '那孩子從回來就一直在捏飯糰，捏了一整籃。'),
      say('kota', '（從屋裡探出頭）是要給鎌鼬的！那天晚上，牠們把我藏起來……我還沒說謝謝。'), say('matsu', '風口那邊，我不敢讓他一個人去。'), say('matsu', '……可以拜託你，牽著他走一趟嗎？'),
      say('kota', '最大的那顆是給長兄的！裡面包了梅子！'), ...S(白('（鼻子湊近籃子）……梅子的。'))(), say('matsu', '天黑以前回來。'), say('kota', '（牽住你的手）這次有蒼真哥哥！')] },
    steps: [
      { t: 'fn', _si: 'n0', map: 'W_R01_03', at: 'offering_terrace', text: '帶小太走過溪橋', run: (q, done) => SCENE(q, done, Z => { let st = 0, up = 0; const K = KOTA, lim = { 1: 610, 3: 930 }; Z.prop(OBJ('prints_oni_big'), 872, 576, { wk: 1.2 });
        Z.every(() => { const n = K.h.n; if (lim[st] && G.H.x > lim[st]) G.H.x = lim[st]; const X = G.H.x;   /* 小太停下來說話的時候，不會自己跑掉 */
          if (st === 0 && X > 420) { st = 1; K.hold = 1; Z.cam(520, 520); Z.walk(K.h, 486, 566, () => { Z.face(K.h, -1); Z.say([nar('（走到供奉台旁邊，小太停了下來。）'), say('kota', '藥籃就是掉在這裡的。帶子「咻」地一聲，斷了。'), say('kota', '我那時候好氣。裡面有娘的藥。'), 蒼('現在呢？'), say('kota', '……要是帶子沒斷，赤鬼就抓到我了。')], () => { K.hold = 0; st = 2; Z.cam(); }); }, 2.4); }
          if (st === 2 && X > 770) { st = 3; K.hold = 1; Z.cam(840, 540); Z.walk(K.h, 806, 606, () => { Z.face(K.h, 1); Z.ask([say('kota', '這是赤鬼踩的。好大一腳。')], [['抱你過去', [], 'carry'], ['踩我踩過的地方', [], 'walk']], v => { Q.setChoice('c1_x1', v); K.hold = 0; st = 4; Z.cam();
            if (v === 'carry') { up = 1; K.hold = 1; Z.later(6, () => Z.say([say('kota', '我已經長大了！'), nar('（他兩隻手抱得很緊。）')])); } else Z.say([nar('（小太一步一步，踩在你的腳印上。）'), say('kota', '你的腳好大。……沒有赤鬼大。')]); }); }, 2.4); }
          if (up && n) { if (!n._st0) { n._st0 = n.un.act.idle; n.un.act.idle = n.un.act.waiting_rescue; } n.x = G.H.x + (G.H.face || 1) * HHY(G.H.y) * 0.13; n.y = G.H.y + 1; n.fly = G.HERO_H * 0.24; n.face = G.H.face || 1; }
          if (st === 4 && X > 1250) { st = 5; if (up && n) { up = 0; n.fly = 0; n.un.act.idle = n._st0; n._st0 = null; n.y = G.H.y + 4; n.x -= (G.H.face || 1) * 20; } K.hold = 0; Z.end(); } }); Z.onEnd(() => { const n = K.h.n; if (n) { n.fly = 0; if (n._st0) { n.un.act.idle = n._st0; n._st0 = null; } } }); }) },
      { t: 'fn', _si: 'n1', map: 'W_R01_04', at: 'shrine_stand', text: '和小太一起走過竹林舊社', run: (q, done) => SCENE(q, done, Z => { let st = 0; const K = KOTA, bush = Z.prop(OBJ('bush'), 830, 612, { wk: 1.0 }); Z.prop(OBJ('mossy_boulder'), 470, 612, { wk: 1.25 });
        const thud = i => Z.later(i, () => { SC.shake = Math.max(SC.shake || 0, 5); G.AU && G.AU.sfx && G.AU.sfx('heavy'); });
        Z.every(() => { if (st === 1 && G.H.x > 720) G.H.x = 720; if (st || G.H.x < 400) return; st = 1; K.hold = 1; Z.cam(640, 560); Z.walk(K.h, 566, 622, () => { Z.face(K.h, -1); Z.say([say('kota', '我躲在那顆石頭後面。鞋子卡住了，怎麼拔都拔不出來。')], () => { let i = 0; const f = Z.every(() => { bush.jit = Math.sin(++i * 0.8) * 3; if (i < 44) return; bush.jit = 0; Z.off(f); Z.face(K.h, 1);
            Z.say([nar('（草叢動了一下。小太抓住你的袖子。）')], () => { const r = Z.pet('n_a_rabbit', 850, 622, 0.32, { act: 'hop', face: 1 }); Z.go(r, 990, 640, () => { r.act = 'alert'; Z.later(20, () => Z.say([蒼('是兔子。'), say('kota', '……那天，也是先這樣動一下。')], () => { r.act = 'hop'; Z.off2(r, 1, null, 3); thud(20); thud(52); thud(84); Z.later(96, () => Z.say([nar('（竹林裡傳來很重的腳步聲。）'), say('kota', '我會躲！我很會躲！')], () => { st = 2; Z.cam();
              Z.walk(K.h, 474, 596, () => Z.face(K.h, 1), 2.6); Z.fight('赤鬼', [{ t: ['akaoni'], n: 2 }], () => { Z.cam(600, 560); Z.walk(K.h, 556, 622, () => { Z.face(K.h, G.H.x < 556 ? -1 : 1); Z.say([say('kota', '（從石頭後面探出頭）我沒有哭喔。'), 蒼('我看到了。'), say('kota', '你要跟娘說。')], () => { K.hold = 0; Z.end(); }); }, 1.5); }); })); })); }, 2.2); }); }); }); }, 2.4); }); }) },
      { t: 'fn', _si: 0, map: 'W_R01_07', at: 'alcove_forecourt', text: '風口河灘：把飯糰交給鎌鼬', run: (q, done) => SCENE(q, done, Z => { let on = 0; const K = KOTA, A1 = Z.pet('b_kama', 880, 592, 0.95, { name: '鎌鼬長兄', pid: 'kamaitachi', act: 'kama1_idle_left3q', face: 1 }), A2 = Z.pet('b_kama', 960, 606, 0.9, { name: '鎌鼬次兄', pid: 'kama_2', act: 'kama2_idle_left3q', face: 1 }), A3 = Z.pet('b_kama', 770, 572, 0.82, { name: '鎌鼬三弟', pid: 'kama_3', act: 'kama3_idle_left3q', face: 1 }); Z.here('鎌鼬長兄', '鎌鼬次兄', '鎌鼬三弟');
        Z.every(() => { if (on && G.H.x > 700) G.H.x = 700; if (on || G.H.x < 540) return; on = 1; K.hold = 1; Z.cam(780, 540); Z.say([nar('（風小了很多。巢邊，三兄弟縮在岩縫裡。看到小太，最小的那隻先跳了出來。）')], () => { A3.act = 'kama3_run_left3q'; Z.go(A3, 706, 624, () => { A3.act = 'kama3_idle_left3q'; }, 2.4); Z.walk(K.h, 790, 612, () => { Z.face(K.h, 1); let rice = null;
          Z.say([say('kamaitachi', '……飯糰。你自己做的？')], () => { rice = Z.prop(OBJ('bento_box'), 826, 616, { wk: 0.5 }); Z.say([say('kota', '（兩隻手捧著）最大的這顆給你！裡面包了梅子！'), say('kamaitachi', '（沉默了一下）……梅子是酸的。'), say('kamaitachi', '可是，你分給小弟的那天，也是梅子。'), say('kota', '那天晚上，謝謝你們。我一直忘了說。'), say('kamaitachi', '你說了。睡著以前，說了三次。'), say('kota', '……我不記得了。'), say('kamaitachi', '我記得。')], () => {
            A1.hop = 1; Z.fx('b_kama', 'kama_wind_lane', { x: 850, y: 560, size: HHY(600) * 2.4, by: 'w', tpf: 4, a: 0.7 }); Z.later(30, () => Z.say([nar('（長兄低頭咬了一口。風輕輕地轉了一圈。）'), say('kamaitachi', '告訴你一件事，當作回禮。'), say('kamaitachi', '偷走風玉的黑衣人，身上有墨的味道。很香的墨，山裡沒有的那種。'),
              say('kamaitachi', '他往山下走了。往大河的方向。'), 蒼('大河……兩岸城？'), say('kamaitachi', '我們離不開這片風。剩下的，交給你。'), say('kamaitachi', '還有，小孩。聚落的風，我們會守著。'), S(白('……墨的味道。我記住了。'))].flatMap(x => typeof x === 'function' ? x() : [x]), () => { K.hold = 0; Z.end(); })); }); }); }, 1.6); }); }); }) },
      { t: 'talk', _si: 1, map: 'W_R01_01', at: 'home_stand', u: null, name: '阿松', pid: 'matsu', text: '帶小太回聚落', lines: Lx(say('kota', '娘！長兄吃了！他說酸的！'), say('kota', '他還說，聚落的風，他們會守著！'), say('kota', '（跳起來）妳聽到了嗎！'),
        say('matsu', '（笑著擦眼角）聽到了、聽到了。'), () => Q.choice('c1_x1') === 'carry' ? [say('matsu', '……鞋子怎麼這麼乾淨？'), nar('（小太躲到你的背後。）')] : Q.choice('c1_x1') === 'walk' ? [say('matsu', '鞋底都是泥。自己走的？'), say('kota', '每一步都是！')] : [],
        say('okan', '（從藥圃那邊走過來）今晚的風，確實比較溫柔。'), say('smith', '（在水車旁）……風順了，水車也轉得順。'),
        say('matsu', '蒼真，留下來吃晚飯吧。這一次，換我們謝謝你。'), nar('（那天晚上，聚落的燈點得比平常久。）'), flag('c1x_gift')) }] });
  function Lx(...a) { return () => a.flatMap(x => typeof x === 'function' ? [].concat(x()) : [x]); }

  Q.add({ id: 'c1_x2', ch: 1, main: true, after: 'c1_x1', title: '燒焦的收貨單', desc: '把在竹林舊社撿到的燒焦的紙，拿給認得城裡字據的權爺看。', reward: { exp: 110, gold: 100 },
    giver: { map: 'hub_shrine', at: 'archive_stand', u: null, name: '權爺', pid: 'gen', lines: () => [say('gen', '年輕人，過來。小太的事，聽說了。'), say('gen', '……阿松說，你在竹林舊社撿到一張燒焦的紙？拿來給我看看。'), 蒼('在這裡。燒掉了一大半，字太小，我認不出來。'), nar('（權爺把紙湊到燈下，戴上老花鏡，看了很久。）'),
      say('gen', '是收貨單。上面還看得出幾個字——「風玉一」、「舊社交貨」，最後一行燒掉了一半……「兩岸」。'), 蒼('兩岸城？'), say('gen', '我年輕時見過這種紙。是城裡大商家用的。'),
      say('gen', '舊社那邊，應該還有東西沒燒乾淨。你再去看一眼。'), ...S(白('……我鼻子也一起去。'))()] },
    steps: [
      { t: 'look', map: 'W_R01_04', at: 'road_center', label: '燒過的灰堆', text: '竹林舊社：調查燒過的灰堆', lines: Lx(nar('（灰堆底下，壓著一角沒燒完的黑紙。紙上的墨，聞起來很香。）'), 蒼('……黑色的紙？'),
        S(白('就是這個味道。鎌鼬說的那種墨。')), nar('（黑紙忽然冒起黑煙。竹林深處，傳來沉重的腳步聲。）')) },
      { t: 'kill', map: 'W_R01_04', at: 'road_center', text: '擊退被黑煙引來的赤鬼', n: 4, foes: ['akaoni'] },
      { t: 'talk', map: 'hub_shrine', at: 'xue_stand', u: null, name: '小雪', pid: 'xue', text: '回神社，把黑紙給小雪看', lines: Lx(雪('……這是什麼？紙是黑的，墨也是黑的。'), 雪('不是神社的東西，也不是我學過的任何一種符。上面的字我看不懂……只覺得很不舒服。'),
        say('gen', '一碰就冒黑煙，竹林裡的赤鬼跟著就來了。'), 蒼('有人在舊社燒了東西，又怕被人看見。'),
        雪('……風玉、收貨單、這張黑紙。收貨單上寫著「兩岸」。'), say('gen', '兩岸城。'), 雪('收貨單背面，還畫了一個水閘的記號。'), 蒼('水閘？'),
        雪('先收起來吧。去了兩岸城，也許會有人認得。'), S(白('（低聲吠了一下）……那個味道，我不會忘。')), flag('c1x_receipt')) }] });

  Q.add({ id: 'c1_x3', ch: 1, main: true, after: 'c1_after', title: '石狛犬的夜', desc: '神社的夜晚，小雪還沒睡。', reward: { exp: 80 },
    steps: [{ t: 'talk', map: 'hub_shrine', at: 'xue_stand', u: null, name: '小雪', pid: 'xue', text: '神社：和小雪說話', lines: Lx(nar('（隔天夜裡。拜殿的燈還亮著。小雪坐在石階上，白丸趴在她腳邊。）'),
      雪('……睡不著。'), 雪('蒼真，你知道嗎？白丸以前，是拜殿左邊那隻石狛犬。'), 雪('我小時候，每天都跟它說話。說今天掃了幾片葉子，說誰來參拜，說我一個人好無聊。'),
      雪('它從來沒回答過。……可是那天，它醒過來了。'), 白('（抬起頭）……我都有聽到。'), 白('葉子。參拜的人。還有妳說好無聊的時候，聲音很小。'), 雪('（愣住）……你都記得？'),
      白('石頭不會忘記。'), 雪('（把臉埋進白丸的毛裡）……笨狗。'), nar('（風穿過鳥居。遠處，聚落的燈一盞一盞熄了。）'), 雪('蒼真。封印石裂了，黑衣人在找什麼，我們還不知道。'),
      雪('可是今晚，小太回家了，鎌鼬吃了飯糰，白丸記得我說過的每一句話。'), 雪('……這樣就夠了。明天的事，明天再說。'), 蒼('嗯。明天去兩岸城。'), 雪('……睡之前，陪我再去看一眼封印石吧。'), 雪('出發之前，我想確定它還撐得住。'), flag('c1x_night')) }] });

  /* r3.503.0：第一章順序＝團聚 →「回禮」→「燒焦的收貨單」→ 回神社向小雪報告 → 後山封印石（道摩）→ 隔天夜裡「石狛犬的夜」→ 封印檢查 →「第一章 完」→ 第二章 */
  { const A1 = Q.by.c1_after, X1 = Q.by.c1_x1, X2 = Q.by.c1_x2, X3 = Q.by.c1_x3, DN = id => Q.isDone(id);
    if (A1 && X1 && X2 && X3) {
      delete X1.after; X1.need = () => { const s = Q.state('c1_after'); return !!s && (!!s.done || s.s >= 1); };   // 聚落團聚演完就能接「回禮」
      const s1 = A1.steps[1], m1 = s1.map, t1 = s1.text, wait = () => !DN('c1_x2') && !(Q.state('c1_after') || {}).done;
      Object.defineProperty(s1, 'map', { get: () => wait() ? '__c1wait' : m1, set: v => {}, configurable: true });   // 兩件事做完前，小雪的報告不出現
      Object.defineProperty(s1, 'text', { get: () => !wait() ? t1 : !DN('c1_x1') ? '回聚落找阿松' : Q.state('c1_x2') ? '先把燒焦收貨單的事查完' : '回神社找權爺', set: v => {}, configurable: true });
      /* 收貨單交完 → 直接接著向小雪報告（同一段對話，不用再點一次） */
      { const T0 = A1.title; Object.defineProperty(A1, 'title', { get: () => { const st = Q.state('c1_after'); if (!st || st.done || !(st.s >= 1)) return T0; return wait() ? (!DN('c1_x1') ? '後日談・小太的心願' : '後日談・燒焦的紙') : '後日談・向小雪報告'; }, set: v => {}, configurable: true }); }   /* r3.753.0：標題跟著目前在做的事走 */
      A1.hideIf = () => wait() && (Q.active('c1_x1') || Q.active('c1_x2'));   /* r3.753.0：「回禮」「燒焦的收貨單」進行中時，右上不再同時列「後日談・回家」 */
      const d2 = X2.done; X2.done = function () { if (d2) d2.apply(this, arguments); G.STORY.later(40, () => { if (G.SC.id !== m1 || G.DLG.list) return; Q.build(); const m = Q.marks.find(k => k.id === 'c1_after:s'); if (m && m.run) m.run(); }); };
      /* 石狛犬的夜 → 直接去後山做封印檢查（不再另外邀一次） */
      const d3 = X3.done; X3.done = function () { if (d3) d3.apply(this, arguments); F().xi_1 = 1; G.SAVE.markDirty(); G.STORY.later(40, () => { if (G.DLG.list) return; G.SC.trans = { t: 0, to: 'hub_mountain', at: null };
        let k = 0; (function w() { if (G.SC.id === 'hub_mountain' && !G.SC.trans && G.mode === 'play') { let j = 0; setTimeout(function r() { if (G.SC.id !== 'hub_mountain' || !G.XE || !G.XE.pend() || G.SAVE.data.flags.xe_1) return; if (!G.DLG.list && !G.SC.trans && !(G.XE.busy && G.XE.busy())) { G.XE.run(); return; } if (++j < 100) setTimeout(r, 200); }, 1600); return; } if (++k < 200) setTimeout(w, 100); })(); }); };
    } }
  /* r3.507.0：繳回青石（鐵心的磨刀石）後，鐵心免費幫主角的武器強化一次（不收錢、不用素材、必定成功），順便講強化的用處 */
  { const QO = Q.by.c1_s_ore; if (QO) { const d0 = QO.done; QO.done = function () { if (d0) d0.apply(this, arguments); if (F().freeEn) return; F().freeEn = 1; G.SAVE.markDirty();
      G.STORY.later(50, () => { const R = G.RPG, it = R && R.d().eq && R.d().eq.weapon; const 鐵 = t => say('smith', t);
        G.DLG.start([鐵('青石我收到了。……刀，拿來。'), nar('（鐵心把蒼真的刀放上砧台，敲了幾下，又在青石上來回磨了很久。）'), 鐵('這一次不收錢。算是謝你把小太帶回來。'),
          act(() => { if (!it) return; it.en = (it.en || 0) + 1; R.recalc(); G.SAVE.markDirty(); G.UI.banner('強化成功', R.name(it) + '　+' + it.en); }),
          ...(F().tsuba ? [] : [nar('（蒼真接回刀。拇指停在刀鍔的雪花紋上。）'), 蒼('家裡要我回神社，說是要守住「下一個人」。……可到現在，我還是不知道那個人是誰。'), act(() => { F().tsuba = 1; G.SAVE.markDirty(); })]),   /* r3.710.0：刀鍔 */
          鐵('記住。刀跟人一樣，要一點一點養。'), 鐵('刀磨得越利，砍得越深；甲補得越厚，挨得越住。往後的妖怪只會越來越硬，光靠力氣是追不上的。'),
          鐵('刀養得夠久，刀身上還能多鑲一顆勾玉。……不過越往上越容易失手，錢跟素材要先備好。'), 鐵('下次想再磨，來鋪子找我。……到時候就要收錢了。'), 蒼('我記住了。謝謝你，鐵心。')]); }); }; } }
  /* r3.712.0：第 6 章認錯之後的補救——讓權太頂罪過的人，請文也把蒼真的證詞寫進案卷（不改好感，只留痕跡） */
  { const C6 = k => (Q.choice ? Q.choice(k) : null);
    Q.add({ id: 'c6_s_record', ch: 6, title: '案卷上的一行字', desc: '認了錯，案卷上還是寫著權太的名字。', reward: { exp: 220 },
      giver: { map: 'hub_city', at: 'center', dx: -140, dy: -10, u: 'n_fumiya', name: '文也', pid: 'fumiya', need: () => Q.isDone('c6_m3') && C6('c6_confess') === 'confess' && C6('c5_truth') === 'silence',
        lines: [say('fumiya', '蒼真大人。試煉場前你說的那件事，我聽澄岳大師說了。'), say('fumiya', '可炭里的案卷上，頂罪的還是權太。'), say('fumiya', '……要不要把你的證詞寫進去？我來寫，你來說。'), 蒼('好。從那天的爐口說起。')] },
      steps: [{ t: 'talk', map: 'W_R05_01', at: 'center', u: 'n_fuyuno', name: '冬乃', pid: 'fuyuno', text: '把案卷的抄本送到炭里', lines: [
        say('fuyuno', '這是……案卷的抄本？'), nar('（權太的名字旁邊，多了一行字：「守爐人無罪。證人，蒼真。」）'), say('fuyuno', '他不識字。……我念給他聽。'),
        蒼('跟他說，是我晚了。'), nar('（遠處的共灶，火光晃了一下。）')] }] }); }
  /* 第二章砂狐說到「黑符」：做過收貨單的，蒼真多接一句 */
  (function wait2(k) { k = k || 0; const T = G.TEXT; if (!T || !T.loaded || T.loaded.length < 12) { if (k < 400) return setTimeout(() => wait2(k + 1), 150); }
    const q = Q.by.c2_m2, st = q && (q.steps.find(s => s && s._si === 0) || q.steps[0]); if (!st || st._c1x) return; st._c1x = 1; const l0 = st.lines;
    st.lines = function () { const L = [].concat(typeof l0 === 'function' ? l0.apply(this, arguments) : (l0 || [])); if (!F().c1x_receipt) return L;
      const i = L.findIndex(l => l && /黑符？/.test(String(l.text))); if (i >= 0) L.splice(i + 1, 0, 蒼('……黑符。竹林舊社那張燒剩的紙，也是黑的。'), 雪('……是同一種東西？')); return L; }; })();

  /* ============================ r3.754.0　第二章追加（台詞稿 2026-12-14_1720_CH2_ADDON_SCRIPT_v1） ============================
   * 順序：c2_m1 → 汐音①（歸帆灣）→ c2_m2 → 汐音②（水閘木橋）→ c2_m3 選石 → 汐音③（水田小路）→ 河童大將戰 → c2_post 汐音④入隊 → c2_after
   *       c2_after 後：古錢（小雪）、渡船（宗八，歸帆灣碼頭）；c2_post 後：夜巡（河童大將）；夜巡＋清淤都完成 → 大將搬家（c2_x_move）
   * 防錯：①～③只在還沒入隊時出現、隱藏在任務欄；入隊時把沒做完的①～③一起結掉；④沒見過①的玩家，入隊台詞改成自我介紹版。
   *       追加任務全是支線（不算開章門檻）；古社跡用任務專用圖（不出一般怪），中途離開再進門會重打。 */
  const SAY = (L, cb) => (G.MEV && G.MEV.say ? G.MEV.say(L, cb) : G.DLG.start(typeof L === 'function' ? L() : L, cb));   /* r3.755.0：事件對話等空檔才播、被蓋掉會重播 */
  { const C = k => Q.choice(k), DN = id => Q.isDone(id), 汐 = t => say('shion', t), 將 = t => say('kappa_general', t), 宗 = t => say('sohachi', t);
    const noJoin = () => !F().join_shion;
    Q.STAT['河童大將'] = Q.STAT['河童大將'] || ['b_kappa', 1.1, 'kappataisho_idle_right3q'];
    const SH = (id, need, map, at, dx, text, lines) => Q.add({ id, ch: 2, title: '河邊的少女', desc: '共岸的見習巫女。', silent: true, postBoss: true, hideIf: () => true, need: () => noJoin() && need(),
      steps: [{ t: 'talk', map, at, dx, u: null, name: '汐音', pid: 'shion', text, lines }] });
    SH('c2_sh1', () => DN('c2_m1'), 'W_R02_02', 'center', 140, '歸帆灣：碼頭邊的少女', Lx(nar('（碼頭邊，一個少女蹲著，手放在水面上，閉著眼睛。）'), 汐('……噓。等一下。'),
      汐('水在生氣。不是河自己生氣，是有人逼它往不想去的地方走。'), 蒼('妳聽得見？'), 汐('我叫汐音，共岸的見習巫女。……只是見習的。'), 汐('我娘以前也是。她說，水會把它看到的事記下來。'),
      雪('那水閘那邊，水記得什麼？'), 汐('繩子。很多條繩子，在半夜。'), 汐('你們在查水閘的事吧？我在河邊等你們。有新的消息，我也聽聽。'), flag('shion_m1')));
    SH('c2_sh2', () => DN('c2_m2') && DN('c2_sh1'), 'W_R02_04', 'center', 180, '水閘木橋：汐音在水閘邊', Lx(汐('那張符一碰到水，水就縮起來，像被燙到。'), 蒼('黑衣人用它控水？'),
      汐('不只。是讓河以為自己本來就該往那邊流。……騙它的。'), 汐('五平和真穗吵成那樣，其實也是被騙的吧。'), flag('shion_m2')));
    SH('c2_sh3', () => !!C('c2_stone') && DN('c2_sh2'), 'W_R02_05', 'center', -160, '水田小路：汐音在田埂上', Lx(() => C('c2_stone') === 'kappa'
      ? [汐('河回到原來的路，水聲變輕了。'), 汐('可是東村的田還泡著。……五平那邊，你要親自去說。')]
      : [汐('閘修好了，田會乾。可是河童的窩……水會記得這件事。'), 汐('我不是說你錯。只是以後，要有人替河童那一邊聽一聽。')], flag('shion_m3')));
    /* ④入隊：接在 87 的河童大將戰後對話（87 呼叫 G.C2SHION()） */
    G.C2SHION = () => { if (F().join_shion) return []; const met = DN('c2_sh1');
      const fin = act(() => { Q.join('shion'); const qs = G.SAVE.data.qs = G.SAVE.data.qs || {}; for (const k of ['c2_sh1', 'c2_sh2', 'c2_sh3']) if (!DN(k)) qs[k] = { s: 1, k: 0, done: 1 }; G.SAVE.markDirty(); if (Q.build) Q.build(); });
      return met ? [汐('（從坡上跑下來）河不哭了。……我第一次聽見它笑。'), 汐('蒼真，我想跟你們走。'), 汐('河裡的哭聲停了，海那邊還沒有。我娘以前常說，海裡有她放不下的東西。'),
        蒼('山路不比河邊。'), 汐('我會治傷，也能辨水路。……腳會抖，可是不會停。'), 雪('蒼真，讓她來吧。'), fin]
        : [nar('（一個穿巫女服的少女從坡上跑下來，差點滑倒。）'), 汐('河不哭了……是你們做的？'), 汐('我叫汐音，共岸的見習巫女。我聽得見水聲裡的情緒。'), 汐('河裡的哭聲停了，海那邊還沒有。我娘以前常說，海裡有她放不下的東西。'),
          汐('讓我跟你們走吧。我會治傷，也能辨水路。'), 蒼('山路不比河邊。'), 汐('……腳會抖，可是不會停。'), 雪('蒼真，讓她來吧。'), fin]; };

    /* ---------- B 古錢：香油錢的結（跨章暗線第一段） ---------- */
    const XC = 'Q_XCOIN', XB = 'X_HIDE1B';
    Q.add({ id: 'c2_x_coin', ch: 2, title: '香油錢的結', desc: '黑衣人在關宿付的是古錢。小雪想知道那是哪裡來的。', reward: { exp: 260, gold: 200 },
      giver: { map: 'hub_shrine', at: 'xue_stand', u: null, name: '小雪', pid: 'xue', need: () => DN('c2_after'), lines: Lx(雪('蒼真，關宿的掌櫃說，黑衣人付的是很舊的古錢。'), 雪('黑符、麻繩，現在又是古錢……我想知道那些錢是哪裡來的。'), 蒼('去問掌櫃，看他還有沒有留著。')) },
      steps: [
        { t: 'talk', map: 'Q_post_seki', at: 'center', dx: -120, u: 'n_t_human_carrier', name: '旅籠的掌櫃', pid: 'innkeeper', text: '關宿：問掌櫃還有沒有古錢', lines: Lx(say('innkeeper', '黑衣人的錢？……有。我留了一枚沒花。'),
          say('innkeeper', '總覺得拿著不吉利，又捨不得丟。你們要就拿去。'), nar('（取得「乾淨的古錢」。錢孔上穿著一小段紅繩。）'), flag('c2coin')) },
        { t: 'talk', map: 'hub_city', at: 'center', dx: -60, dy: -60, u: 'n_fumiya', name: '文也', pid: 'fumiya', text: '兩岸城：請文也看古錢', lines: Lx(say('fumiya', '這是……三百年前的錢。早就不能用了。'),
          say('fumiya', '奇怪的是，太乾淨了。沒磨過、沒生鏽，像一直收在箱子裡。'), 蒼('誰會收著三百年的錢不花？'), say('fumiya', '這我就不知道了。……錢孔上這段紅繩，你們看過嗎？')) },
        { t: 'cut', map: 'hub_city', text: '兩岸城：讓小雪看看那枚古錢', lines: Lx(雪('……等一下。這個結。'), 雪('神社綁香油錢，都是這樣綁的。我每年過年都要綁好幾百串。'),
          白('……不只現在。三百年前就是這個綁法。'), 白('竹海那裡，以前有一座分社。香油錢都收在分社的奉納庫。'), 白('分社廢掉以後，那扇門就沒人開過。'),
          蒼('那張燒焦的收貨單，也是在竹林舊社撿到的。'), 雪('……我們去看看。')) },
        { t: 'look', map: 'W_R01_04', at: 'shrine_stand', label: '藤蔓下的木門', text: '竹林舊社：找奉納庫的門', lines: Lx(nar('（本殿後面的石壁上，有一道被藤蔓蓋住的木門。門上的封條是新的，黑色。）'),
          白('封條是新貼的。有人進出過。'), 蒼('進去。')) },
        { t: 'fn', map: XC, text: '廢神社：擊退黑衣人', run: (q, done) => coinFight(done) },
        { t: 'gather', map: XC, text: '廢神社：調查留下的東西', spots: [
          { at: [520, 600], label: '麻繩堆', lines: Lx(nar('（成捆的麻繩堆在角落，和砂狐說的一樣多。）'), 雪('水閘底下的石頭，就是用這些拖走的。')) },
          { at: [860, 560], label: '半張單據', lines: Lx(nar('（硃砂罐旁，壓著一張被撕掉一半的收貨單。）'), 蒼('……跟竹海撿到的那半張，對得起來。'), 白('這裡就是他們收貨的地方。')) },
          { at: [1180, 620], label: '燒了一半的帳冊', lines: Lx(nar('（帳冊上寫著地名：共岸、狐路、雷原……後面還有好幾頁被撕掉了。）'), 雪('共岸已經出事了。下面這些，是接下來的地方？'), 蒼('帳冊帶走。'),
            nar('（取得「黑衣人的帳冊」。）'), act(() => { F().dmbook = Math.max(F().dmbook || 0, 1); G.SAVE.markDirty(); })) }] },
        { t: 'cut', map: XC, text: '廢神社：和小雪整理線索', lines: Lx(雪('三百年前的錢，從神社的分社流出去……'), 白('能開那扇門的，只有當年在神社待過的人。'),
          雪('……道摩？'), 白('別急著說名字。先記下來。'), 蒼('帳冊上下一個地方是狐路。……到時候再看。'), flag('c2x_coin')) }] });
    /* 古社跡（任務專用圖：用祕境「竹林深處的廢神社」的圖與可走範圍；不出一般怪；西邊出口回竹林舊社） */
    function regXC() { if (!G.D || !G.D.scenes) return false; const S = G.D.scenes, b = S[XB]; if (!b || S[XC]) return !!S[XC]; const n = Object.assign({}, b.nodes || {}), st = (b.start || [70, 560]).slice(), back = (S.W_R01_04 && S.W_R01_04.nodes && (S.W_R01_04.nodes.shrine_stand || S.W_R01_04.nodes.center)) || [800, 600];
      S[XC] = Object.assign({}, b, { name: '竹林深處的廢神社', nodes: n, start: st, explore: 0, hidden: 0, quest: 1, safe: true, town: false, lv: Math.max(8, (S.W_R02_06 && S.W_R02_06.lv) || 12), spawn: null, foes: [], portals: [{ id: 'west', to: 'W_R01_04', line: [[24, st[1] - 70], [24, st[1] + 70]], arrival: back }] });
      if (G.WORLD) G.WORLD.meta[XC] = { ch: 2, quest: 1, safe: true, lv: S[XC].lv, spawn: [0, 0], foes: [], mats: [], region: 'wind' };
      const M = G.WALK && G.WALK.M; if (M && M[XB]) { M[XC] = Object.assign({}, M[XB], { portals: {} }); try { G.WALK.apply(XC); } catch (e) {} }
      if (G.EXPLORE && G.EXPLORE.IMG) G.EXPLORE.IMG[XC] = G.EXPLORE.IMG[XB] || XB; return true; }
    (function rg() { let ok = false; try { ok = regXC(); } catch (e) { ok = false; } if (!ok) setTimeout(rg, 300); })();
    /* 地上的火：小火焰（fx_foeorb 的火，跟火把同一組圖），從頭到尾同一種；每一處三簇，跟人物一起分前後。
     *  原本借用打鬥特效 fire_wave，同一個名字有兩套圖（小火焰／岩漿），載好前後不一樣，又蓋在人物上面 */
    const FIRES = [[250, 690], [380, 545], [560, 650], [760, 560], [960, 700], [1150, 560], [1340, 680], [1500, 580]], FN = [];
    const flame = n => { const F9 = G.QSTAGE && G.QSTAGE.frm; if (!F9 || n.k <= 0) return; const h = G.HERO_H * SC.depth(n.y) * n.k; for (const [dx, dy, s, p] of [[-0.3, -0.06, 0.62, 0], [0.32, -0.04, 0.55, 2], [0, 0, 0.95, 1]]) { const z = h * s; F9('fx_foeorb', 'fire', Math.floor(G.t / 6 + p + n.ph) % 4, n.x + dx * h, n.y + dy * h - z * 0.42, { size: z, by: 'w' }); } };
    function fires(on) { G.STORY.later(1, () => { if (on) { if (G.ANIM.load) G.ANIM.load('fx_foeorb').catch(() => {}); FIRES.forEach(([x, y], i) => { if (FN[i] && G.NPC.includes(FN[i])) return; FN[i] = { x, y, k: 1, ph: i, name: '', deco: 1, hold: true, keep: 1, _qsKeep: 1, qsdraw: flame }; G.NPC.push(FN[i]); }); return; }
        /* 打完：一處一處熄掉 */
        FN.splice(0).forEach((n, i) => G.STORY.later(12 + i * 16, () => { const f = () => { if (SC.id !== XC || !G.NPC.includes(n)) return; n.k -= 0.05; if (n.k > 0) return G.STORY.later(2, f); G.NPC = G.NPC.filter(q => q !== n); if (G.AFX) try { G.AFX.play && G.AFX.play('x2_core', 'fx_smoke', { x: n.x, y: n.y - 14, size: 40, by: 'w', tpf: 4, a: 0.6 }); } catch (e) {} }; f(); })); }); }
    function coinFight(done) { fires(true);
      SAY([nar('（竹林深處，倒塌的鳥居底下、奉納庫門口，到處是火。穿黑衣的人正把東西往火裡丟。）'), say('道摩軍兵', '……被找到了。燒掉，什麼都別留。'), 雪('帳本！他們在燒東西！')], () => {
        const ok = () => G.MEV && G.MEV.fight; if (!ok()) return done();
        G.MEV.fight('擊退黑衣人', [{ t: ['doma_spear_soldier', 'doma_shield_soldier'], n: 5 }, { t: ['doma_spear_soldier', 'doma_archer'], n: 6 },
          { t: ['doma_shield_soldier', 'doma_archer'], n: 5, elite: '黑符的書役', eliteT: 'doma_ritualist', eliteSub: '替那位大人記帳的人', eliteK: 4 }], () => {
          fires(false); SAY([nar('（火一處一處熄掉。奉納庫的門半開著，裡面的東西還沒燒完。）')], done); }); }); }
    /* 竹林舊社：走到門前（第 5 步以後）可以再進去 */
    (function hkXC() { if (!G.STORY || !G.STORY.onEnter || !G.HUB) return setTimeout(hkXC, 80); const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = en0.apply(this, arguments);
      G.STORY.later(45, () => { if (SC.id !== id) return; const s = (G.SAVE.data.qs || {}).c2_x_coin;
        if (id === 'W_R01_04' && s && !s.done && s.s >= 4) { const n = SC.def.nodes || {}, p = n.shrine_stand || n.center || [800, 600]; G.HUB.marks = G.HUB.marks.filter(m => m.id !== 'xcoin_door');
          G.HUB.marks.push({ id: 'xcoin_door', x: p[0] + 40, y: p[1] - 10, label: '奉納庫的門', kind: 'look', main: false, run: () => { SC.trans = { t: 0, to: XC, at: null }; } }); }
        });   /* 戰鬥打完、還在調查：火已經熄了，不再點 */
      if (id === XC && !(((G.SAVE.data.qs || {}).c2_x_coin || {}).s >= 4)) G.STORY.later(30, () => { if (SC.id === XC) SAY([nar('（廢神社裡什麼也沒有，只剩燒過的灰。）')]); });
      return r; }; })();
    { const L0 = Q.by.c2_x_coin.steps[3]; L0.lines = (f => () => f().concat([act(() => G.STORY.later(20, () => { if (SC.id === 'W_R01_04' && !SC.trans) SC.trans = { t: 0, to: XC, at: null }; }))]))(L0.lines); }

    /* ---------- A1 共用渡船 ---------- */
    const BAY = 'W_R02_02', slime = n => ({ t: ['slime'], n });
    Q.add({ id: 'c2_x_ferry', ch: 2, title: '一條船，兩邊划', desc: '水閘上的木橋還不能走，宗八想讓渡船兩村共用。', reward: { exp: 240, gold: 180 },
      giver: { map: BAY, at: 'west_arrival', dx: 170, u: 'n_sohachi', name: '渡船夫・宗八', pid: 'sohachi', need: () => DN('c2_after'), lines: Lx(宗('水閘上那條木橋還沒釘好，大家過河全靠我這條船。'),
        宗('可是東村的不坐西村划的，西村的不坐東村划的。……我一個人，一天划不了幾趟。'), 宗('你幫我去問問，兩邊肯不肯各出一個人，輪班划？')) },
      steps: [
        { t: 'talk', map: 'T_higashimura', at: 'center', dx: -80, u: 'n_p_gohei', name: '東村・五平', pid: 'gohei', text: '東村：問五平', lines: Lx(() => C('c2_stone') === 'kappa'
          ? [say('gohei', '……石頭給了河童，田到現在還濕著。'), say('gohei', '要我出人可以。第一班讓我們先划。不然村裡的人嚥不下去。')]
          : [say('gohei', '輪班？行啊，我們閘修好了，有人手。'), say('gohei', '可是第一班要我們先划，這口氣我得爭。')]) },
        { t: 'talk', map: 'T_ashihomura', at: 'center', u: 'n_maho', name: '西村・真穗', pid: 'maho', text: '西村：問真穗', lines: Lx(say('maho', '出人可以。可是第一班？憑什麼是他們。'),
          say('maho', '我們的田也淹了一半。'), say('maho', '……算了。你們說了算。你覺得公平就好。')) },
        { t: 'choice', map: BAY, at: 'west_arrival', dx: 170, u: 'n_sohachi', name: '渡船夫・宗八', pid: 'sohachi', key: 'c2_ferry', text: '歸帆灣：第一班誰先划？', lines: Lx(宗('兩邊人都來了。第一班，誰先划？')),
          opts: [{ label: '東村先划', v: 'east', lines: [say('maho', '……好。下一班換我們。')] }, { label: '西村先划', v: 'west', lines: [say('gohei', '哼。那回程我划。')] },
            { label: '兩個人一起划', v: 'both', lines: [宗('一條船兩支槳，剛好。'), nar('（五平和真穗互看一眼，沒說話，拿起槳。）')] }] },
        /* r3.796.0：護送第一班船改成真的划船——渡船沿岸邊水道從碼頭划到灣東，主角在岸上跟著；泥妖冒泡、從水裡濺上岸撲船；划到底河底黑泥被淨化（356 convoy 船模式） */
        { t: 'fn', map: BAY, text: '護送第一班船', run: (q, done) => {
          if (!G.QSTAGE) return done(); const ch = C('c2_ferry'), row = ch === 'west' ? 'maho' : 'gohei';
          G.QSTAGE.convoy({ map: BAY, path: [[420, 452], [660, 456], [860, 452]], speed: 0.55, title: '護送第一班船', sub: '在岸上跟著船走，別讓泥妖撲上船', barLabel: '船身', failTitle: '船被泥妖掀翻了',
            boat: { k: 'ferry', src: 'a/gd/props/G07_boat.webp', wk: 2.6, base: 0.8, shore: 62 },
            members: [{ u: 'n_sohachi', name: '渡船夫・宗八', pid: 'sohachi', off: -0.75, lead: 1 }, { u: row === 'maho' ? 'n_maho' : 'n_p_gohei', name: row === 'maho' ? '西村・真穗' : '東村・五平', pid: row, off: 0.05 },
              { u: row === 'maho' ? 'n_p_gohei' : 'n_maho', name: row === 'maho' ? '東村・五平' : '西村・真穗', pid: row === 'maho' ? 'gohei' : 'maho', off: 0.7, face: -1 }],
            ambush: [{ at: 0.28, foes: ['slime'], n: 4, title: '河底冒泥了', sub: '泥妖從水裡爬上岸', dlg: Lx(nar('（船剛划開，河底冒出一團團黃色的泥。）'), () => F().join_shion ? [汐('水底那個……是黑符留下的味道。')] : [])() },
              { at: 0.68, foes: ['slime'], n: 5, elite: 1, title: '河底的大泥妖', sub: '吸了黑符的泥' }],
            doneToast: '第一班船平安划過了', lines: { start: '坐穩了。岸上的，跟著船走。', wait: '岸上的，別走遠！船停在這裡等你。', low: '船底進水了！快把牠們打下去！', end: '……泥散了。水又是清的了。' },
            outro: Lx(nar('（船划過的地方，河底的黃泥一點一點散開。水面又映出天空。）')) }, done); } },
        { t: 'fn', map: 'W_R02_01', text: '共岸河堤：船靠岸', run: (q, done) => SAY(Lx(nar('（船靠上共岸。兩村的人站在岸邊，沒人先開口。）'), () => DN('c2_s_song') ? [宗('河啊河，你從山上來，要往海裡去……'), 宗('路上別帶走孩子。')] : [],
          () => C('c2_ferry') === 'both' ? [say('gohei', '……划得還行嘛。'), say('maho', '你也是。')] : [say('gohei', '明天換你們。'), say('maho', '知道了。')], say('kappa_elder', '（從水裡探出頭）下次船底有泥，叫河童。'), flag('c2x_ferry')), done) }] });

    /* ---------- D 夜巡河堤＋大將搬家 ---------- */
    const BEND = 'W_R02_06';
    function night(on) { const MF = G.MAPFX; if (!MF || !MF.TAB) return; const id = SC.id; if (on) { if (!night.k) night.k = [id, MF.TAB[id]]; MF.TAB[id] = 'wisp,mote|0.22|yakou|none|dirt|h'; } else if (night.k) { MF.TAB[night.k[0]] = night.k[1]; night.k = null; } if (G.AMBX) G.AMBX.sid = null; }
    /* 守堤那晚的兩個東村青年：站在主角旁邊，守完道謝，說完話才離開 */
    let YL = []; const YT = on => { const L = YL.filter(n => G.NPC.includes(n)); if (!on) { YL = []; for (const n of L) { n.keep = 0; n.qnew = 1; G.QSTAGE && G.QSTAGE.leave ? G.QSTAGE.leave(n) : G.AMB.remove(n); } return Promise.resolve(); } if (L.length) return Promise.resolve();
      const d = G.H.x < SC.def.w / 2 ? 1 : -1; return Promise.all([['n_t_human_carrier', '東村青年', 74, -14], ['n_makinosuke', '', 112, 10]].map(([u, name, dx, dy]) => { const p = (SC.snap && SC.snap(G.H.x + d * dx, G.H.y + dy, 'walk', 120)) || [G.H.x + d * dx, G.H.y + dy]; return G.AMB.add(u, p[0], p[1], { name, hold: true, noMerge: 1, _evc: 1 }).then(n => { if (n) { n.hold = true; n.face = -d; n.keep = 1; n._evc = 1; n.alpha = 1; YL.push(n); } }).catch(() => {}); })); };
    Q.add({ id: 'c2_x_patrol', ch: 2, title: '河堤的夜', desc: '河童大將說，這幾晚河堤有怪聲。', reward: { exp: 240, gold: 160 },
      giver: { map: BEND, at: 'center', dx: 140, dy: -20, u: null, name: '河童大將', pid: 'kappa_general', need: () => !!F().boss_W_R02_06 && (DN('c2_post') || DN('c2_after')), lines: Lx(將('這幾晚，河堤那邊有怪聲。東村的人說是河童，我們可沒去。'),
        將('河童欠人類一次。你陪我去守一晚，看看是什麼東西。')) },
      steps: [
        { t: 'fn', map: 'W_R02_01', text: '共岸河堤：陪大將守夜', run: (q, done) => { night(true); YT(1).then(() =>
          SAY([nar('（夜裡，東村的兩個年輕人提著燈籠，看到河童大將，腿都軟了。）'), say('東村青年', '河、河童！'), 將('怕什麼。今晚我替你們守。')], () => {
            if (!G.MEV || !G.MEV.fight) { night(false); return done(); }
            G.MEV.fight('守住河堤', [slime(5), slime(6), Object.assign(slime(5), { elite: '纏符的泥妖', eliteT: 'slime', eliteSub: '黑符燒剩的灰還在動', eliteK: 5 })], () => { YT(1); done(); }); })); } },
        { t: 'look', map: 'W_R02_01', at: 'center', dx: 60, label: '黑灰', text: '共岸河堤：看泥妖散掉的地方', lines: Lx(nar('（泥妖散掉的地方，留下一小撮黑灰。）'), 將('又是那張符。燒成灰了，還在作怪。'),
          say('東村青年', '……謝、謝謝。我回去跟大家說，昨晚是河童守的堤。'), act(() => { night(false); YT(0); })) },
        { t: 'talk', map: BEND, at: 'center', dx: 140, dy: -20, u: null, name: '河童大將', pid: 'kappa_general', text: '河灣小徑：跟大將說', lines: Lx(將('好。今晚算是還了一點。'), flag('c2x_patrol')) }] });
    Q.add({ id: 'c2_x_move', ch: 2, title: '大將的新家', desc: '河看起來安全了。', silent: true, postBoss: true, need: () => DN('c2_x_patrol') && DN('c2_b_mud') && !F().yv_c2_b_mud,
      steps: [{ t: 'talk', map: BEND, at: 'center', dx: 140, dy: -20, u: null, name: '河童大將', pid: 'kappa_general', text: '河灣小徑：河童大將有話要說', lines: Lx(將('泥清乾淨了，河堤也有人守了。這條河，看起來安全了。'),
        將('我聽說妖怪村那邊有一片好水。……我搬過去。'), 將('河童長者會留在這裡。要找我，就到妖怪村來。'), 將('下次見面，比一場相撲。'), act(() => { F().yv_c2_b_mud = 1; G.SAVE.markDirty(); G.UI.banner('河童大將', '搬到了妖怪村'); })) }] });
    /* 泥妖：史萊姆調成土黃色（mud 波次與清淤任務） */
    (function hkMud() { if (!G.drawOni || !G.spawnOni) return setTimeout(hkMud, 80); const d0 = G.drawOni; G.drawOni = function (e) { if (!(e && e.mud)) return d0.apply(this, arguments); const c = G.ctx, f = c.filter; c.filter = 'sepia(1) saturate(1.6) hue-rotate(-12deg) brightness(0.82)'; try { return d0.apply(this, arguments); } finally { c.filter = f; } };
      const so0 = G.spawnOni; G.spawnOni = function (x, y, dl, lv, type) { const e = so0.apply(this, arguments); if (e && type === 'slime' && (SC.id === 'W_R02_01' || SC.id === 'W_R02_02' || SC.id === 'W_R02_04' || SC.id === 'W_R02_05')) e.mud = 1; return e; }; })();
    { const m = Q.by.c2_b_mud; if (m && m.steps[0]) m.steps[0].foes = ['slime']; }
  }

  /* ============================ r3.755.0　第三章追加（台詞稿 2026-12-14_1915_CH3_ADDON_SCRIPT_v1） ============================
   * A c3_x_wed「最後一段路」：後日談・狐嫁後，狐族長者（迎賓廳）→ 迎親小路護送（式神殘黨 2 波）→ 雙燈庭院新娘 → 狐社前庭送嫁
   * B c3_x_trail「不是墨的味道」：後日談後，狐族長者（紅葉狐徑）→ 黑紙的異樣氣息 → 狐火洞窟（沒做「被符迷住的野狐」要打）→ 老野狐 → 鳥居坂黑紙鶴指東北（暗線 trail3）
   * D c3_x_kuzuha「狐族的眼睛」：九尾戰後，狐族長者（狐社前庭）→ 紅葉狐徑點三盞燈＋式神殘火 → 鳥居坂葛葉的話 → 狐社前庭長者給鈴繩
   * 都是支線、不擋主線；葛葉身世（第五章心事）、器（第六章）不提。 */
  { const DN = id => Q.isDone(id), 葛 = t => say('kuzuha', t), 長 = t => say('fox_elder', t), 嫁 = t => say('狐嫁新娘', t), 狐 = t => say('老野狐', t);
    const aft3 = () => DN('c3_after'), shk = n => ({ t: ['shikigami', 'kitsunebi'], n });
    const tagE = n => { if (n) { n._evc = 1; n.hold = true; n.noMerge = 1; } return n; };
    const put = (u, dx, dy, name, face) => { const p = G.MEV ? G.MEV.at(dx, dy) : [SC.def.w / 2 + dx, 600 + dy]; return G.AMB ? G.AMB.add(u, p[0], p[1], { name, hold: true, noMerge: 1 }).then(n => { tagE(n); if (n) n.face = face || -1; return n; }) : Promise.resolve(null); };
    const procession = () => Promise.all([put('n_fox_bride', 120, 10, '狐嫁新娘'), put('n_fox_lantern', 230, -20, '提燈的狐'), put('n_fox_lantern', 260, 26, '提燈的狐'), put('n_fox_parasol', 60, -10, '撐傘的侍女'), put('n_t_fox_elder', -60, 20, '狐族長者', 1)]);
    const clearP = L => { for (const n of L || []) if (n && G.AMB) G.AMB.remove(n); };
    const WEDMEM = [{ u: 'n_fox_lantern', name: '提燈的狐', off: -1.0, dy: -14, lamp: 1 }, { u: 'n_fox_lantern', name: '提燈的狐', off: -0.55, dy: 18, lamp: 1 }, { u: 'n_t_fox_elder', name: '狐族長者', pid: 'fox_elder', off: 0, dy: 30, lead: 1 },
      { u: 'n_fox_bride', name: '狐嫁新娘', off: 0.5, dy: -6 }, { u: 'n_fox_parasol', name: '撐傘的侍女', off: 0.9, dy: -12 }];

    /* ---------- A 最後一段路 ---------- */
    Q.add({ id: 'c3_x_wed', ch: 3, title: '最後一段路', desc: '真新娘找回來了，狐族長者想請你把迎親隊護送到狐社。', reward: { exp: 300, gold: 220 },
      giver: { map: 'W_R03_04', at: 'center', dx: -140, u: 'n_t_fox_elder', name: '狐族長者', pid: 'fox_elder', need: aft3, lines: Lx(長('新娘找回來了，可最後那段路，老身還是不放心。'), 長('式神逃了。紙散得那麼快，誰知道路上還剩多少。'), 長('再護一次吧。這回，讓她好好走到狐社。')) },
      steps: [
        /* r3.796.0：改成真的護送——迎親隊照隊形從西走到東；黑紙式神兩次伏擊（第二次帶精英），會往隊伍裡擠（356 convoy） */
        { t: 'fn', map: 'W_R03_02', text: '迎親小路：護送迎親隊', run: (q, done) => { if (!G.QSTAGE) return done();
          G.QSTAGE.convoy({ map: 'W_R03_02', path: ['west_arrival', 'center', 'east_arrival'], members: WEDMEM, speed: 0.72, title: '護送迎親隊', sub: '最後一段路，別讓黑紙靠近隊伍', barLabel: '迎親隊安危', failTitle: '迎親隊被打散了',
            sfx: ['fx_foeorb', 'dark', '90,70,110', 0.9],
            ambush: [{ at: 0.3, foes: ['shikigami', 'kitsunebi'], n: 4, title: '黑紙立起來了', sub: '沒散乾淨的式神', dlg: Lx(nar('（轎子剛起，路邊的草叢裡飄出幾張黑紙，一張一張立了起來。）'), 葛('沒散乾淨的。……牠們還想混進隊伍。'), 雪('我跟著轎子。你別讓牠們靠過來。'))() },
              { at: 0.68, foes: ['shikigami', 'kitsunebi'], n: 5, side: 'front', elite: 1, title: '沒散乾淨的黑紙', sub: '還想混進隊伍' }],
            lines: { start: '走吧。這回讓她好好走完。', wait: '劍士，別走太遠，隊伍跟不上。', low: '燈要滅了！撐住！', end: '……燈一盞都沒熄。' },
            outro: Lx(nar('（黑紙燒成灰。迎親隊的燈籠，一盞都沒熄。）'), 長('走吧。前面就是雙燈庭院，讓新娘歇一下。')) }, done); } },
        { t: 'talk', map: 'W_R03_06', at: 'center', dx: 120, u: 'n_fox_bride', name: '狐嫁新娘', text: '雙燈庭院：和新娘說話', lines: Lx(nar('（新娘坐在雙燈下，手裡握著一個小鈴鐺。）'),
          () => DN('c3_s2_b') ? [嫁('這個鈴，是你找回來的吧。'), 嫁('我娘以前出門，身上就掛著它。……那天聽到鈴聲，我以為她來送我了。')] : [嫁('我娘以前，也是從這條路嫁過來的。'), 嫁('她說，走到狐社前，一定要回頭看一眼。')],
          () => DN('c3_s_kota') ? [嫁('那支竹蜻蜓好好玩。我轉了一整個下午，長者說我不像新娘。'), 嫁('告訴那孩子，它飛得很高。飛到鳥居上面，還掛了一會兒。')] : [],
          嫁('我被關在鳥居後面睡著的時候，一直夢到有人學我的樣子走路。……醒來才知道，那不是夢。'), 雪('現在是妳自己在走了。')) },
        /* r3.796.0：迎親隊從前庭入口一路走到鳥居下（不再直接出現在鳥居前），停下後才接送嫁 */
        { t: 'fn', map: 'W_R03_05', text: '狐社前庭：送新娘進狐社', run: (q, done) => (G.QSTAGE ? new Promise(r => { const c = (SC.def.nodes || {}).center || [SC.def.w / 2, 600];
          G.QSTAGE.convoy({ map: 'W_R03_05', path: ['west_arrival', [c[0] - 40, c[1] + 10]], members: WEDMEM, speed: 0.6, stay: 1, title: '送嫁', sub: '陪迎親隊走到狐社', barLabel: '迎親隊',
            lines: { start: '到了。……最後幾步，慢慢走。', wait: '劍士，一起走到鳥居下吧。' } }, r); }) : procession()).then(L => put('n_hanasumi', 300, 40, '花澄').then(h => [L, h])).then(([L, h]) => SAY(Lx(nar('（迎親隊停在狐社前。新娘走到鳥居下，停了一步，回頭看了一眼來時的路。）'),
          () => { const v = { long: '（花澄在隊前起舞。最後一步，她回過頭，停了很久。新娘的眼睛紅了。）', smile: '（花澄在隊前起舞。最後一步，她笑著回過頭。新娘也跟著笑了。）', none: '（花澄在隊前起舞。最後一步，她沒有回頭，只把袖子往後揚了一下。狐族長者別過臉去。）' }[G.SAVE.data.flags.c3dance]; return v ? [nar(v)] : null; },
          () => G.SAVE.data.flags.c3dance ? [] : DN('c3_s_dance') ? [nar('（花澄在隊前起舞。最後一步，她也回頭——跟新娘同一個方向。）')] : [nar('（花澄在隊前起舞。最後一步，她回頭時頓了一下，像是突然明白了什麼。）')],
          長('好了。……這樣才算嫁出去了。'), 葛('（看著新娘的背影）……狐族的路，原來是這樣走完的。'), 雪('蒼真，真好看。'), flag('c3x_wed'))(), () => { G.STORY.later(120, () => { clearP(L); clearP([h]); }); done(); })) }] });

    /* ---------- B 不是墨的味道（暗線第一步） ---------- */
    const CAVE = 'E03_1';
    Q.add({ id: 'c3_x_trail', ch: 3, title: '不是墨的味道', desc: '假新娘留下的黑紙，到了夜裡會發涼。', reward: { exp: 300, gold: 200 },
      giver: { map: 'W_R03_01', at: 'center', dx: 160, u: 'n_t_fox_elder', name: '狐族長者', pid: 'fox_elder', need: aft3, lines: Lx(長('那個假新娘散掉的紙，老身留了一片。'), 長('怪的是，它到了夜裡會發涼。放在狐火旁邊也一樣。'), 長('葛葉，妳的鼻子比老身好。你們看看。')) },
      steps: [
        { t: 'look', map: 'W_R03_01', at: 'center', dx: 60, label: '黑紙', text: '紅葉狐徑：看那片黑紙', lines: Lx(nar('（黑紙攤在石上。墨的味道很重，可是底下還壓著另一種味道。）'), 葛('墨味我記得。可是這個……不是墨。'), 雪('涼涼的。像摸到剛哭過的人的手。'),
          葛('像是從活的東西身上，硬抽出來的。'), () => [say(shiroOn() ? 'shiro' : 'kuzuha', '……稻架那邊。前陣子發瘋的野狐，身上就是這個味道。')], 蒼('去看看。')) },
        { t: 'fn', map: CAVE, text: '狐火洞窟：找那些野狐', run: (q, done) => { if (DN('c3_s2_a')) return SAY([nar('（洞口，醒過來的野狐縮成一團，看到葛葉才慢慢抬起頭。）')], done);
          SAY([nar('（洞裡的野狐眼睛發紅，背上貼著黑符。）'), 葛('別砍太深。牠們不是自己想這樣的。')], () => { if (!G.MEV || !G.MEV.fight) return done();
            G.MEV.fight('打醒野狐', [{ t: ['yokyubi', 'kitsunebi'], n: 5 }, { t: ['yokyubi', 'kitsunebi_ao'], n: 4, elite: '貼著黑符的老野狐', eliteT: 'yokyubi', eliteSub: '還記得回家的路', eliteK: 4 }],
              () => { const qs = G.SAVE.data.qs = G.SAVE.data.qs || {}; if (Q.by.c3_s2_a && !DN('c3_s2_a')) qs.c3_s2_a = { s: Q.by.c3_s2_a.steps.length, k: 0, done: 1 }; G.SAVE.markDirty(); done(); }); }); } },
        { t: 'talk', map: CAVE, at: 'center', dx: 120, u: 'n_a_fox', name: '老野狐', text: '狐火洞窟：問醒過來的老野狐', lines: Lx(狐('……是穿黑衣服的人。'), 狐('他們把我們關在籠子裡，拿符貼著，吸走一點東西。'),
          狐('吸完，就把我們放了。……可是貼了符的那幾隻，回來以後一直認不得路。'), 葛('吸走什麼？'), 狐('妖氣。……就像放了一點血。'), 雪('所以那張黑紙上的涼，是牠們的？'), 蒼('式神是拿抽出來的妖氣做的。'), 狐('關我們的地方很遠。籠子很多，不只狐狸。')) },
        { t: 'look', map: 'W_R03_07', at: 'center', dx: 40, label: '鳥居上的紙鶴', text: '鳥居坂：鳥居上的黑紙鶴', lines: Lx(nar('（鳥居的頂上，卡著一隻黑紙鶴。翅膀破了一半，還在微微地動。）'), 葛('跟那天飛走的那隻，是同一種。'),
          nar('（紙鶴掙了兩下，翅膀指向東北。）'), 雪('東北……雷原的方向。'), 蒼('先記著。牠們從哪裡來，會再遇到的。'), flag('trail3')) }] });

    /* ---------- D 狐族的眼睛 ---------- */
    Q.add({ id: 'c3_x_kuzuha', ch: 3, title: '狐族的眼睛', desc: '狐族的長老們，不太放心葛葉跟著人類。', reward: { exp: 280, gold: 200 },
      giver: { map: 'W_R03_05', at: 'center', dx: -160, u: 'n_t_fox_elder', name: '狐族長者', pid: 'fox_elder', need: () => DN('c3_post') || DN('c3_after'), lines: Lx(長('九尾大人叫葛葉跟著你。老身不反對。'), 長('可是其他幾個老的，嘴上不說，心裡在嘀咕。'),
        長('狐族的孩子跟人類走，走著走著，就不回來了。'), 葛('……我會回來。'), 長('那就讓他們看看。狐徑上的迎路燈，都是年輕一輩點的。今年妳去點。')) },
      steps: [
        { t: 'gather', map: 'W_R03_01', text: '紅葉狐徑：點迎路燈', spots: [
          { at: 'west_arrival', dx: 200, label: '迎路燈', lines: Lx(葛('左邊這盞，是給走夜路的人。')) },
          { at: 'center', label: '迎路燈', lines: Lx(葛('中間這盞，是給迷路的狐狸。')) },
          { at: 'east_arrival', dx: -200, label: '迎路燈', lines: Lx(葛('最後這盞……給還沒想好要不要回家的。')) }] },
        { t: 'fn', map: 'W_R03_01', text: '紅葉狐徑：趕走式神殘火', run: (q, done) => SAY([nar('（燈一亮，林子裡飄出幾團黑色的火。）'), 葛('沒散乾淨的式神。……正好，讓那些老的看看。')], () => {
          if (!G.MEV || !G.MEV.fight) return done(); G.MEV.fight('趕走式神殘火', [shk(6)], done); }) },
        { t: 'fn', map: 'W_R03_07', text: '鳥居坂：聽葛葉說話', run: (q, done) => SAY(Lx(葛('蒼真，你知道我為什麼答應九尾大人嗎？'), 蒼('她叫妳跟著。'), 葛('她叫，我可以不聽。'),
          葛('我想看看，人類是怎麼待我們的。……不是聽別人說，是自己看。'), 葛('你在迎親隊裡沒有亂砍，九尾大人打完你還收著刀。……我想再多看一點。'), 雪('那妳看完了，要記得回來告訴長老。'), 葛('……嗯。這個不用妳說。')), done) },
        { t: 'talk', map: 'W_R03_05', at: 'center', dx: -160, u: 'n_t_fox_elder', name: '狐族長者', pid: 'fox_elder', text: '狐社前庭：回報狐族長者', lines: Lx(長('燈點得很好。那幾個老的，今天一句話都沒說。'),
          長('（把一條繫著小鈴的紅繩交給葛葉）狐族出遠門的，都帶這個。走到哪裡，鈴一響，就知道是自己人。'), 葛('（綁在手腕上）……我會回來的。'), flag('c3x_kuzuha')) }] });
  }

  /* ============================ r3.756.0　第四章追加（台詞稿 2026-12-14_2050_CH4_ADDON_SCRIPT_v1） ============================
   * A c4_x_seal「下山的路」（封井）／c4_x_div「雷去了哪裡」（改道）：後日談・雷原後，平八（礦工驛站）；只開符合 c4_well 的那條
   * B c4_x_trail「祈雨的陰陽師」：後日談後，平八（雷原水井）→ 鎮釘的涼 → 巨杉山嶺道摩軍燒籠 → 青苔石坡廢營地 → 車輪痕往炭里（trail4）
   * C c4_x_hayate「雷原的天空」：後日談後，天狗長者（雷原水井）→ 崖道 → 岔峰 → 高原
   * 不提颯的師父（第九章）、工人之後的工作（第七章）；雷只流到雷原自己的夜航台。 */
  { const DN = id => Q.isDone(id), C = k => Q.choice(k), 平 = t => say('heihachi', t), 天 = t => say('tengu_elder', t), 颯 = t => say('hayate', t), 葛 = t => say('kuzuha', t);
    const aft4 = () => DN('c4_after'), rj = n => ({ t: ['muraiju', 'naruikazuchi'], n }), nr = n => ({ t: ['naruikazuchi', 'muraiju'], n });
    function night(on) { const MF = G.MAPFX; if (!MF || !MF.TAB) return; const id = SC.id; if (on) { if (!night.k) night.k = [id, MF.TAB[id]]; MF.TAB[id] = 'wisp,mote|0.22|yakou|none|dirt|h'; } else if (night.k) { MF.TAB[night.k[0]] = night.k[1]; night.k = null; } if (G.AMBX) G.AMBX.sid = null; }
    const FIGHT = (title, W, done) => (G.MEV && G.MEV.fight ? G.MEV.fight(title, W, done) : done());

    /* ---------- A-1 封井：下山的路 ---------- */
    Q.add({ id: 'c4_x_seal', ch: 4, title: '下山的路', desc: '井封了，工人們要下山。', reward: { exp: 320, gold: 240 },
      giver: { map: 'W_R04_03', at: 'center', dx: 180, u: 'n_p_heihachi', name: '平八', pid: 'heihachi', need: () => aft4() && C('c4_well') === 'seal', lines: Lx(平('井封了，大家今天就下山。'), 平('東西不多，可每一樣都是用了十幾年的。……幫我們收一收吧。')) },
      steps: [
        { t: 'gather', map: 'W_R04_03', text: '礦工驛站：幫工人收拾', spots: [
          { at: 'west_arrival', dx: 220, label: '鎬頭', lines: Lx(平('這把是我爹傳下來的。……下了山，大概用不上了。')) },
          { at: 'center', dx: -160, label: '繩索', lines: Lx(say('礦工', '繩子留著。哪天要蓋房子，綁鷹架也用得到。')) },
          { at: 'east_arrival', dx: -220, label: '平八的行李', lines: Lx(() => DN('c4_s2_b') ? [平('娘縫的新平安符，我一直帶著。……這回下山，要好好拿給她看。')] : [平('娘給的平安符，掉在坑裡了。……算了，人出來就好。')]) }] },
        /* r3.796.0：工人推著行李真的走下崖道；雷獸幼獸攔路兩次（第二次帶精英）；路上隨機落雷預警，隊伍停下等雷打完（356 convoy＋strikes） */
        { t: 'fn', map: 'W_R04_01', text: '運鐵山道：護送工人下山', run: (q, done) => { if (!G.QSTAGE) return done();
          G.QSTAGE.convoy({ map: 'W_R04_01', path: ['east_arrival', 'center', 'west_arrival'], speed: 0.7, title: '護送工人下山', sub: '跟著隊伍走，雷打下來前先停', barLabel: '工人安危', failTitle: '工人們被衝散了', hitOrb: ['b_gd_eqfx', 'fx_thunder_hit'],
            members: [{ u: 'n_p_heihachi', name: '平八', pid: 'heihachi', off: 0, dy: 10, lead: 1 }, { u: 'n_t_human_carrier', name: '礦工', off: 0.6, dy: -16 }, { u: 'n_handcart_porter', name: '推車的礦工', off: 1.15, dy: 18 }, { u: 'n_t_human_carrier', name: '礦工', off: 1.7, dy: -8 }],
            strikes: { every: 300, warn: 66, dmg: 0.08 }, sfx: ['b_gd_eqfx', 'fx_thunder_hit', '255,230,150', 0.8],
            ambush: [{ at: 0.25, foes: ['muraiju', 'naruikazuchi'], n: 4, side: 'front', title: '雷獸幼獸擋在路上', sub: '身上還帶著電', dlg: Lx(nar('（山道上，幾隻雷獸幼獸蹲在路中間，身上還帶著電。）'), 颯('井封了，牠們找不到地方放雷，脾氣正差。'), 平('我們走後面。蒼真大人，前面拜託了。'))() },
              { at: 0.65, foes: ['muraiju', 'naruikazuchi'], n: 4, elite: 1, title: '沒地方去的雷獸幼獸', sub: '井封了，雷沒地方放' }],
            lines: { start: '走了。東西抓緊，別回頭。', wait: '蒼真大人！我們跟不上了！', low: '有人被電到了！', strike: '停！前面要打雷了！', end: '……下山了。真的下山了。' },
            outro: Lx(颯('……牠們也是被趕出來的。跟你們一樣。')) }, done); } },
        { t: 'talk', map: 'hub_city', at: 'east_arrival', dx: -160, u: 'n_p_sayuri', name: '小百合', pid: 'sayuri', text: '兩岸城：平八回家', lines: Lx(nar('（城門口。小百合一看到平八，跑了過來，又在三步外停住。）'), say('sayuri', '……哥。'),
          平('我回來了。……井封了，以後不下坑了。'), nar('（平八的娘從後面走過來，什麼都沒說，先把平八的袖子拍乾淨。）'), say('heihachi_mother|平八的娘', '下山的路，有沒有打雷？'), 平('有。……可我沒怕。'),
          say('sayuri', '騙人。'), 平('（笑）……有一點。'), 平('工作的事，我會自己去找。娘，今晚先吃飯。'), flag('c4x_after')) }] });

    /* ---------- A-2 改道：雷去了哪裡 ---------- */
    Q.add({ id: 'c4_x_div', ch: 4, title: '雷去了哪裡', desc: '礦場開工了，礦石纜車站那邊卻夜夜打雷。', reward: { exp: 320, gold: 240 },
      giver: { map: 'W_R04_03', at: 'center', dx: 180, u: 'n_p_heihachi', name: '平八', pid: 'heihachi', need: () => aft4() && C('c4_well') !== 'seal' && !!C('c4_well'), lines: Lx(平('礦場開工了！大家都有飯吃。'), 平('可是……礦石纜車站那邊，這幾晚一直打雷。守夜的不敢上去。')) },
      steps: [
        { t: 'talk', map: 'W_R04_04', at: 'center', dx: -120, u: 'n_t_tengu_elder', name: '天狗長者', pid: 'tengu_elder', text: '雷原水井：問天狗長者', lines: Lx(天('我說過，雷只是去了別處。'),
          天('改了道的雷，全擠到纜車站那頭去了。不收拾，那裡的雷妖會越聚越多。'), 天('天狗們會去。你也來。')) },
        { t: 'fn', map: 'W_R04_06', text: '礦石纜車站：跟天狗一起守夜', run: (q, done) => { night(true); SAY(Lx(nar('（纜車站上空，雷雲壓得很低。地上的雷妖一隻接一隻冒出來。）'), 颯('這裡我能飛！……雷是往下打的，我飛高一點就好。'), 天('颯，看著上面。地上交給人類。')), () =>
          FIGHT('守住纜車站', [nr(5), nr(6), Object.assign(nr(5), { elite: '聚雷的雷妖', eliteT: 'naruikazuchi', eliteSub: '改了道的雷都往牠身上擠', eliteK: 5 })], () => { night(false); SAY([nar('（雷雲散開，月亮露了出來。）'), 颯('散了！雷都往高原那邊走了！')], done); })); } },
        { t: 'talk', map: 'W_R04_04', at: 'center', dx: -120, u: 'n_t_tengu_elder', name: '天狗長者', pid: 'tengu_elder', text: '雷原水井：回報天狗長者', lines: Lx(天('雷散開了。……改道不是改完就算。'),
          天('以後每個月，天狗跟工人一起巡一次。哪裡雷多了，就往高原引。'), 平('（跟上來）我們也出人。礦是我們要挖的，雷也該我們一起看。'), flag('c4x_after')) }] });

    /* ---------- B 祈雨的陰陽師（暗線第二步） ---------- */
    const CAMP = 'E04_2';
    Q.add({ id: 'c4_x_trail', ch: 4, title: '祈雨的陰陽師', desc: '從雷獸身上拔下來的鎮釘，過了好幾天還是涼的。', reward: { exp: 320, gold: 220 },
      giver: { map: 'W_R04_04', at: 'center', dx: 200, u: 'n_p_heihachi', name: '平八', pid: 'heihachi', need: aft4, lines: Lx(平('那個說來祈雨的陰陽師……我後來想起來，他走的時候，是往巨杉山嶺下山的。'),
        平('還有這根鎮釘。從雷獸大人身上拔下來的。都好幾天了，摸起來還是涼的。')) },
      steps: [
        { t: 'look', map: 'W_R04_04', at: 'center', dx: 260, label: '鎮釘', text: '雷原水井：看那根鎮釘', lines: Lx(() => F().trail3 ? [葛('……跟狐路那張黑紙一樣。不是鐵涼，是裡面的東西涼。'), 雪('又是被抽出來的妖氣？')]
          : [雪('好奇怪。不是鐵的涼，像摸到剛哭過的人的手。'), say(shiroOn() ? 'shiro' : 'hayate', '……是妖氣。被硬抽出來的那種。')], 颯('祈雨的陰陽師往巨杉山嶺走？那條路我熟。跟我來。')) },
        { t: 'fn', map: 'Q_mountain_cedar', text: '巨杉山嶺：追上燒東西的人', run: (q, done) => SAY(Lx(nar('（霧裡有火光。幾個穿黑衣的人，正把籠子拆開，往火裡丟。）'), 颯('在燒東西！別讓他們燒完！')), () =>
          FIGHT('別讓他們燒完', [{ t: ['doma_spear_soldier', 'doma_shield_soldier'], n: 5 }, { t: ['doma_spear_soldier', 'doma_shield_soldier'], n: 4, elite: '拆籠的道摩軍', eliteT: 'doma_spear_soldier', eliteSub: '把能燒的都燒了', eliteK: 4 }],
            () => SAY([颯('跑了幾個……往林子深處去了。那邊有一片平地。')], done))) },
        { t: 'gather', map: CAMP, text: '青苔石坡：搜廢營地', spots: [
          { at: 'center', dx: -260, label: '空籠子', lines: Lx(nar('（籠子很小，欄杆上貼著封符。籠底留著一點點焦黑的雷紋。）'), 颯('是關雷妖的。這麼小的籠子……')) },
          { at: 'center', label: '封符', lines: Lx(nar('（封符的墨已經乾了。符的正中間，寫著一個「取」字，旁邊一個小小的「放」。）'), 雪('取……放。吸完就放？')) },
          { at: 'center', dx: 260, label: '石頭後面', lines: Lx(nar('（營地邊的石頭後面，縮著幾隻小雷妖。身上的電光很淡，一閃一閃的。）'), 颯('（蹲下來）……牠們說，被關了一晚，吸走了一點，天亮就被放了。'),
            颯('沒受傷。就是累。……睡幾天就好了。'), 蒼('抓了又放。他們到底要這些妖氣做什麼？')) }] },
        { t: 'look', map: CAMP, at: 'east_arrival', dx: -200, label: '車輪痕', text: '青苔石坡：營地後面的痕跡', lines: Lx(nar('（營地後面的泥地上，留著車輪的痕跡，往山下延伸。）'), 颯('往那邊下去……是炭里的方向。'),
          雪('炭里……最近有聽說什麼嗎？'), 蒼('去了就知道。先記著。'), flag('trail4')) }] });

    /* ---------- C 雷原的天空 ---------- */
    Q.add({ id: 'c4_x_hayate', ch: 4, title: '雷原的天空', desc: '雷脈穩了。天狗長者想看颯能不能再飛過雷原。', reward: { exp: 300, gold: 200 },
      giver: { map: 'W_R04_04', at: 'center', dx: -120, u: 'n_t_tengu_elder', name: '天狗長者', pid: 'tengu_elder', need: () => aft4() && !Q.active('c4_x_div'), lines: Lx(天('雷脈穩了。'), 天('颯那孩子，從雷原出事以後，就沒再飛過這一段。'),
        天('你陪他走一趟。他在天上，你在地上。'), 颯('我、我可以飛！……只是，你在下面跟著比較好。')) },
      steps: [
        { t: 'fn', map: 'W_R04_01', text: '運鐵山道：颯在天上報路', run: (q, done) => SAY(Lx(颯('（天上）前面三棵枯樹那邊，有雷妖！'), 蒼('看見了。你別降下來。')), () => FIGHT('颯在天上報路', [nr(6)], done)) },
        { t: 'fn', map: 'W_R04_02', text: '避雷長廊：颯停在岩頂', run: (q, done) => SAY(Lx(nar('（颯落在岩頂上，翅膀收了一半。）'), 颯('……蒼真。長者有沒有跟你說，回音谷那次，我哭著跑回來？'), 蒼('說了。'),
          颯('我那時候，聽見自己的聲音繞回來，以為後面有好多人在追我。'), 颯('雷也是。一打下來，我就覺得是衝著我來的。'), 雪('現在呢？'), 颯('……現在知道了。雷就是雷。打下來的地方，不一定是我。'), 颯('走吧！最後一段，我要飛到最高的地方！')), done) },
        { t: 'fn', map: 'W_R04_05', text: '雷鳴高原：看颯飛上去', run: (q, done) => SAY(Lx(nar('（颯一口氣飛上高原最高的岩頂。雷雲在他腳下，一道雷光從旁邊劃過，他沒有躲。）'), 颯('蒼真！看得到嗎！整個雷原都在下面！'),
          天('（在你身後，抬頭看了很久）……那孩子，翅膀張開的樣子，越來越像天狗了。'), nar('（遠處的雷雲裡，傳來一聲低低的雷鳴，像是在打招呼。）'), flag('c4x_hayate')), done) }] });
  }

  /* ============================ r3.757.0　第五章追加（台詞稿 2026-12-14_2200_CH5_ADDON_SCRIPT_v1） ============================
   * A c5_x_seat_t「留給鬼族的位置」（說真話）／c5_x_seat_s「牢裡的湯」（頂罪）：後日談・火祭後，冬乃
   * B c5_x_trail「黑燈籠的客人」：後日談後，茶屋婆婆 → 苔石坂冥火燈＋道摩軍 → 茶屋（籠車往北過松並木）→ 砂狐（炭灰調墨）（trail5）
   * C c5_x_coal「鬼族的炭」：後日談＋鬼王戰後，權六 → 工匠坡野盜 → 共灶冬乃收炭
   * 不演人和鬼同桌吃飯（第十二章結局）；權太只演到探監。 */
  { const DN = id => Q.isDone(id), C = k => Q.choice(k), 冬 = t => say('fuyuno', t), 權 = t => say('oni_keeper|權太', t), 六 = t => say('gonroku', t), 婆 = t => say('teahouse_granny', t), 葛 = t => say('kuzuha', t);
    const COALMEM = [{ u: 'n_t_oni_veteran', name: '鬼鍛冶權六', pid: 'gonroku', off: 0, dy: 8, lead: 1 }, { u: 'n_handcart_porter', name: '推炭車的', off: 0.75, dy: -10 }, { u: 'n_t_human_carrier', name: '挑炭的', off: 1.4, dy: 14 }],
      clearP = L => { for (const n of L || []) if (n && G.AMB) G.AMB.remove(n); };   /* r3.796.0：炭車護送隊 */
    const aft5 = () => DN('c5_after'), truth = () => C('c5_truth') === 'truth', silence = () => C('c5_truth') === 'silence';
    const FIGHT = (title, W, done) => (G.MEV && G.MEV.fight ? G.MEV.fight(title, W, done) : done());
    const inP = id => ((G.PARTY && G.PARTY.slots ? G.PARTY.slots() : []) || []).includes(id);

    /* ---------- A-1 說真話：留給鬼族的位置 ---------- */
    Q.add({ id: 'c5_x_seat_t', ch: 5, title: '留給鬼族的位置', desc: '共灶前留了位置，三天沒有鬼族的人來坐。', reward: { exp: 340, gold: 260 },
      giver: { map: 'W_R05_01', at: 'center', dx: -200, u: 'n_fuyuno', name: '冬乃', pid: 'fuyuno', need: () => aft5() && truth(), lines: Lx(冬('我在灶前留了一個位置。三天了，沒有一個鬼族的人坐。'), 冬('權太說沒事。可是我看得出來，他也在等。'), 冬('你幫我問問。是我們哪裡做得不對？')) },
      steps: [
        { t: 'talk', map: 'W_R05_05', at: 'center', dx: 200, u: 'n_oni_keeper', name: '權太', pid: 'oni_keeper', text: '炭里長屋：問權太', lines: Lx(權('不是你們不對。……是山上那些年輕的，不敢。'),
          權('他們從小聽的是：人類會找鬼頂罪。這回剛好沒找到我頭上，下回呢？'), 權('我去說，他們不會信。我是被放出來的那個。'), 蒼('那我去山門問。')) },
        { t: 'talk', map: 'W_R05_07', at: 'center', dx: 160, u: 'n_t_oni_veteran', name: '鬼鍛冶權六', pid: 'gonroku', text: '山門古鳥居：問權六', lines: Lx(六('位置？……哼。'), 六('位置留著是一回事。坐下去，旁邊的人會不會挪開，是另一回事。'),
          六('你回去跟他們說——下次鬼族的人坐下，別有人起身就走。做得到，我就帶人下山。')) },
        { t: 'fn', map: 'W_R05_01', text: '炭里大街：灶前的位置', run: (q, done) => SAY(Lx(nar('（傍晚。權太從長屋搬出一張舊凳子，擺在灶前。）'), 權('這是我守爐三十年坐的。……給你們。'),
          nar('（一個鬼族的年輕人，站在街口看了很久，才慢慢走過來，坐下。）'), nar('（旁邊的村人沒有起身。甚藏把一碗熱水推了過去。）'), say('jinzo', '……冷吧。先喝。'), 冬('蒼真，你看。……位置坐滿了。'), flag('c5x_seat')), done) }] });

    /* ---------- A-2 頂罪：牢裡的湯 ---------- */
    Q.add({ id: 'c5_x_seat_s', ch: 5, title: '牢裡的湯', desc: '冬乃煮了一碗湯，想送到牢裡。', reward: { exp: 340, gold: 200 },
      giver: { map: 'W_R05_01', at: 'center', dx: -200, u: 'n_fuyuno', name: '冬乃', pid: 'fuyuno', need: () => aft5() && silence(), lines: Lx(冬('這碗湯，是他守爐的時候最愛喝的。'), 冬('我不敢去。……我那天說了「誰擔這個罪，先放著吧」。'), 冬('你幫我送去。別說是我煮的。')) },
      steps: [
        { t: 'talk', map: 'hub_city', at: 'gate', dx: 60, u: 'n_t_human_guard', name: '巡檢孫六', pid: 'magoroku', text: '兩岸城：請孫六讓你見權太', lines: Lx(say('magoroku|巡檢孫六', '見權太？……文書都寫好了，你還想怎樣。'), 蒼('只是送一碗湯。'),
          say('magoroku|巡檢孫六', '（看了湯很久）……一刻鐘。我在旁邊看著。')) },
        { t: 'fn', map: 'hub_city', text: '兩岸城：奉行所後面的牢房', run: (q, done) => SAY(Lx(nar('（奉行所後面的牢房很暗。權太坐在角落，看到你，慢慢站起來。）'), 權('……是你。'), nar('（他接過湯，喝了一口，停住了。）'),
          權('……是冬乃煮的。她放的薑，永遠比別人多。'), 蒼('……那天，我沒有開口。'), 權('我知道。'), 權('我沒偷。……這句話，我只想有人聽見。你聽見了，就夠了。'), 雪('……我們也聽見了。'),
          nar('（孫六站在門口，背對著你們，很久沒有說話。）'), () => inP('kuzuha') ? [葛('……蒼真。這件事，你別想就這樣算了。')] : []), done) },
        { t: 'talk', map: 'W_R05_01', at: 'center', dx: -200, u: 'n_fuyuno', name: '冬乃', pid: 'fuyuno', text: '炭里大街：回報冬乃', lines: Lx(冬('他喝了？……他有沒有說什麼？'), 蒼('他說，妳的薑放得比別人多。'),
          冬('（低下頭）……灶前那個位置，我還是天天擦。'), flag('c5x_seat')) }] });

    /* ---------- B 黑燈籠的客人（暗線第三步） ---------- */
    Q.add({ id: 'c5_x_trail', ch: 5, title: '黑燈籠的客人', desc: '茶屋婆婆說，那天的黑燈籠客人掉了一盞燈。', reward: { exp: 340, gold: 240 },
      giver: { map: 'Q_post_hakone', at: 'center', dx: -160, u: 'n_p_otoku', name: '茶屋婆婆', pid: 'teahouse_granny', need: aft5, lines: Lx(婆('你們上回問的那個黑燈籠客人……走的時候，燈好像掉了一盞。'), 婆('掉在青苔石坡那邊。我不敢去撿。那燈冷得嚇人。')) },
      steps: [
        { t: 'look', map: 'Q_road_moss', at: 'center', dx: 120, label: '黑燈籠', text: '青苔石坡：找那盞燈', lines: Lx(nar('（石縫裡卡著一盞黑燈籠。燈芯上的火是青黑色的，一點熱氣都沒有。）'),
          () => (F().trail3 || F().trail4) ? [雪('……又是那種涼。'), 蒼('狐路的黑紙、雷原的鎮釘，現在是這盞燈。')] : [雪('好冷。不是燈涼，是火裡面的東西涼。'), say(shiroOn() ? 'shiro' : 'xue', shiroOn() ? '……是妖氣。被硬抽出來，關在燈裡燒。' : '……像是把什麼東西的力氣，關在裡面燒。')],
          () => inP('kuzuha') ? [葛('冥火不是火。是拿妖氣當油在燒。')] : []) },
        { t: 'fn', map: 'Q_road_moss', text: '青苔石坡：回來找燈的人', run: (q, done) => SAY(Lx(nar('（坂上傳來腳步聲。幾個穿黑衣的人，一看到你手上的燈，就拔出了刀。）'), say('道摩軍兵', '燈留下。')), () =>
          FIGHT('回來找燈的人', [{ t: ['doma_spear_soldier', 'doma_shield_soldier'], n: 5 }, { t: ['doma_spear_soldier', 'doma_archer'], n: 4, elite: '提燈的術士', eliteT: 'doma_ritualist', eliteSub: '燈裡燒的不是油', eliteK: 4 }], done)) },
        { t: 'talk', map: 'Q_post_hakone', at: 'center', dx: -160, u: 'n_p_otoku', name: '茶屋婆婆', pid: 'teahouse_granny', text: '茶屋：再問婆婆', lines: Lx(婆('那個客人啊……還推著一輛車，上面蓋著布。'),
          婆('我添甘酒的時候，聽到布底下有東西在叫。很小聲，像小貓，又不像。'), 婆('車往北邊的峠道去了。……他們說要趕在天亮前過松林。'), 蒼('松林……'), 雪('那是去關宿的路。')) },
        { t: 'talk', map: 'hub_city', at: 'center', dx: 200, u: 'n_sagitsune', name: '砂狐', pid: 'sagitsune', text: '兩岸城：問砂狐炭灰的事', lines: Lx(say('sagitsune', '炭灰的事，我後來又查了一點。'),
          say('sagitsune', '那個假商人收的炭灰，是拿去調墨的。黑符上的墨，就是這個。'), say('sagitsune', '我還聽說，他們在各地收東西、抓東西。……抓的是什麼，我就不知道了。'), 蒼('抓的是妖怪。'),
          say('sagitsune', '（臉色變了）……狐族那邊，我會再問。'), flag('trail5')) }] });

    /* ---------- C 鬼族的炭 ---------- */
    Q.add({ id: 'c5_x_coal', ch: 5, title: '鬼族的炭', desc: '鬼王讓鬼族第一次把炭送下山。', reward: { exp: 320, gold: 260 },
      giver: { map: 'W_R05_07', at: 'center', dx: 160, u: 'n_t_oni_veteran', name: '鬼鍛冶權六', pid: 'gonroku', need: () => aft5() && (DN('c5_post') || DN('c5_after')) && !Q.active('c5_x_seat_t'),
        lines: Lx(六('鬼王大人說，火種回來了，該輪到鬼族守約了。'), 六('三百年前，灶是人類出柴，鬼族出炭。……今年，我們先送。'),
          () => truth() ? [六('你放了權太。這車炭，鬼族心甘情願。')] : [六('權太還在牢裡。……可鬼王大人說，約是約，人是人。先送。')]) },
      steps: [
        /* r3.796.0：炭車真的走下坡（權六帶頭、推車的跟著）；野盜從兩側、前方分兩次搶炭；到炭里時隊伍從村口走進來停在灶前（356 convoy） */
        { t: 'fn', map: 'W_R05_06', text: '工匠坡：護送炭車', run: (q, done) => { if (!G.QSTAGE) return done();
          G.QSTAGE.convoy({ map: 'W_R05_06', path: ['east_arrival', 'center', 'west_arrival'], members: COALMEM, speed: 0.62, title: '護送炭車', sub: '炭車走得慢，跟緊', barLabel: '炭車安危', failTitle: '炭車被搶了', hitOrb: ['x2_core', 'fx_dust'],
            ambush: [{ at: 0.3, foes: ['sanzoku', 'bandit_knife'], n: 4, title: '野盜！', sub: '要搶鬼族的炭', dlg: Lx(nar('（炭車走到坡上，路邊的樹後跳出一群拿刀的人。）'), say('野盜', '鬼的炭？正好，賣給人類還能多賺一筆！'), 六('……又是你們。'))() },
              { at: 0.68, foes: ['bandit_axe', 'bandit_knife'], n: 4, side: 'front', elite: 1, title: '搶炭的頭子', sub: '專搶鬼族的貨' }],
            lines: { start: '走。炭車慢，別催。', wait: '人類，跟上。車停著是靶。', low: '車輪被砍了一刀！', end: '……過了坡，就是炭里。' } }, done); } },
        { t: 'fn', map: 'W_R05_01', text: '炭里大街：把炭送到', run: (q, done) => (G.QSTAGE ? new Promise(r => { const c = (SC.def.nodes || {}).center || [836, 722];
          G.QSTAGE.convoy({ map: 'W_R05_01', path: ['east_arrival', [c[0] + 160, c[1]]], members: COALMEM, speed: 0.55, stay: 1, title: '把炭送到', sub: '炭車進村了', barLabel: '炭車', lines: { start: '……到了。' } }, r); }) : Promise.resolve([])).then(L => SAY(Lx(nar('（炭車停在村口。村人站在遠處，沒有人上前。）'), 六('……鬼族的炭。要不要，你們說。'),
          nar('（冬乃從灶前走出來，捲起袖子，抱起最上面那一籃。）'), 冬('要。'), 冬('三十年前，灶就是這樣燒起來的。……我小時候見過。'),
          () => truth() ? [nar('（權太從人群裡走出來，接過第二籃。）'), 權('……我來搬。')] : [nar('（冬乃把第二籃放在灶前那個空著的位置旁邊，沒有說話。）')],
          六('……哼。回去跟鬼王大人說，人類收了。'), flag('c5x_coal'))(), () => { G.STORY.later(120, () => clearP(L)); done(); })) }] });
  }

  /* ============================ r3.758.0　第六章追加（台詞稿 2026-12-14_2235_CH6_ADDON_SCRIPT_v1） ============================
   * A c6_x_seki「關宿的路」：後日談・古約後，關宿掌櫃 → 杉林古道剿山賊（3 波＋精英）→ 松並木道摩軍殘黨 → 關宿吃飯
   * B c6_x_trail「山崩前的籠車」：後日談後，太吉（兩岸城）→ 松並木三處 → 道摩軍收拾痕跡 → 太吉：往北霧很重的山谷（trail6）
   * E 須佐之男「大蛇從哪裡來」：搬進妖怪村就有；妖怪村裡他腳邊的名牌，第一次完整版（susa_abyss）、之後短版 */
  { const DN = id => Q.isDone(id), 掌 = t => say('innkeeper', t), 太 = t => say('takichi', t), 須 = t => say('susanoo', t);
    const aft6 = () => DN('c6_after'), FIGHT = (title, W, done) => (G.MEV && G.MEV.fight ? G.MEV.fight(title, W, done) : done());
    const inP = id => ((G.PARTY && G.PARTY.slots ? G.PARTY.slots() : []) || []).includes(id), anyTrail = () => !!(F().trail3 || F().trail4 || F().trail5);
    const band = n => ({ t: ['sanzoku', 'bandit_knife', 'bandit_axe'], n });

    /* ---------- A 關宿的路 ---------- */
    /* 掌櫃帶路：古道、松林一路跟著 */
    (function reg() { if (!(G.QSTAGE && G.QSTAGE.mate)) return setTimeout(reg, 60); G.QSTAGE.mate({ name: '旅籠的掌櫃', pid: 'innkeeper', u: 'n_t_human_carrier', maps: ['Q_road_cedar', 'Q_road_pine'], when: () => Q.active('c6_x_seki') && ((G.SAVE.data.qs.c6_x_seki || {}).s || 0) < 2 }); })();
    Q.add({ id: 'c6_x_seki', ch: 6, title: '關宿的路', desc: '山崩以後，山賊趁亂在古道上搶旅人。', reward: { exp: 380, gold: 300 },
      giver: { map: 'Q_post_seki', at: 'center', dx: -120, u: 'n_t_human_carrier', name: '旅籠的掌櫃', pid: 'innkeeper', need: aft6, lines: Lx(掌('蒼真大人。山崩那次，多虧你們。'),
        掌('可是路一斷，山賊就跟著來了。趁亂在古道上搶旅人，搶完往杉林裡一躲。'), 掌('我開店幾十年，認得他們的落腳處。……這回，我帶路。'), 蒼('你不怕？'), 掌('怕。可是店開在路上，路不通，店也就沒了。')) },
      steps: [
        { t: 'fn', map: 'Q_road_cedar', text: '杉林古道：剿山賊', run: (q, done) => SAY(Lx(nar('（杉林深處，山賊的營火還在燒。地上堆著搶來的行李。）'), 掌('那個包袱……是上個月住我店裡的老夫婦的。'), say('山賊', '關宿的老頭？帶個劍士來找死啊！')), () =>
          FIGHT('剿滅山賊', [band(5), band(6), Object.assign(band(5), { elite: '古道的山賊頭', eliteT: 'bandit_leader', eliteSub: '趁山崩搶旅人的', eliteK: 5 })], () => SAY([掌('（把老夫婦的包袱抱起來，拍掉上面的土）……回去以後，我寄還給他們。')], done))) },
        { t: 'fn', map: 'Q_road_pine', text: '東海道松林：回程', run: (q, done) => SAY(Lx(nar('（回程經過松林。路邊幾個穿黑衣的人，正蹲在土堆旁埋東西。）'), 雪('是火符！他們又要讓山崩！'), say('道摩軍兵', '……被看見了。')), () =>
          FIGHT('別讓他們埋符', [{ t: ['doma_spear_soldier', 'doma_archer'], n: 5 }, { t: ['doma_spear_soldier', 'doma_archer'], n: 4, elite: '埋符的道摩軍', eliteT: 'doma_ritualist', eliteSub: '又想讓山崩', eliteK: 4 }],
            () => SAY([掌('我記得這種黑符。……他們在我院子裡燒過。')], done))) },
        { t: 'fn', map: 'Q_post_seki', text: '關宿：路通了', run: (q, done) => SAY(Lx(nar('（傍晚。松林的土石清開了，第一批旅人走進關宿。）'), 太('蒼真大人！路通了！我們幾個，一直在山下等。'),
          太('下回有人困在路上，我也搭把手——我說過的。這回我先幫掌櫃搬了三車土。'), 掌('今晚的飯，不收錢。'), nar('（關宿的院子裡擺滿了桌子。旅人、挑夫、掌櫃，擠在一起吃熱湯。）'), 雪('……好熱鬧。'), 掌('這院子，終於又能讓人進了。'), flag('c6x_seki')), done) }] });

    /* ---------- B 山崩前的籠車（暗線第四步） ---------- */
    Q.add({ id: 'c6_x_trail', ch: 6, title: '山崩前的籠車', desc: '太吉想起，山崩那天早上看見了一輛車。', reward: { exp: 360, gold: 260 },
      giver: { map: 'hub_city', at: 'center', dx: -220, u: 'n_t_human_carrier', name: '挑夫太吉', pid: 'takichi', need: aft6, lines: Lx(太('蒼真大人，有件事我一直沒說。'),
        太('山崩那天早上，我在松林歇腳。看到一群黑衣人推著一輛車，上面蓋著布。'), 太('車過去以後，他們才放火符。……我那時只顧著跑，現在想起來，那些火符，像是要把車走過的路堵起來。'),
        () => F().trail5 ? [蒼('茶屋婆婆說的那輛車。')] : []) },
      steps: [
        { t: 'gather', map: 'Q_road_pine', text: '東海道松林：找車的痕跡', spots: [
          { at: 'center', dx: -260, label: '壓壞的車輪', lines: Lx(nar('（土堆底下，露出半個壓壞的車輪。輪軸上纏著幾圈黑繩。）')) },
          { at: 'center', label: '斷掉的封繩', lines: Lx(nar('（斷掉的封繩上貼著一小片符紙。一碰，指尖就涼了。）'), () => anyTrail() ? [雪('……又是這種涼。黑紙、鎮釘、黑燈籠，全是一樣的。')] : [雪('好冷。不是繩子冷，是上面沾的東西冷。'), say(shiroOn() ? 'shiro' : 'xue', shiroOn() ? '……是被抽出來的妖氣。' : '……像是什麼東西的力氣，被抽出來了。')]) },
          { at: 'center', dx: 260, label: '車痕', lines: Lx(nar('（山崩沒蓋到的地方，車痕還在，一路往北。）')) }] },
        { t: 'fn', map: 'Q_road_pine', text: '東海道松林：回來收拾痕跡的人', run: (q, done) => SAY(Lx(nar('（林子裡跳出幾個黑衣人，手裡拿著鏟子和火把。）'), say('道摩軍兵', '痕跡還沒清乾淨……一起處理掉。')), () =>
          FIGHT('回來收拾痕跡的人', [{ t: ['doma_shield_soldier', 'doma_spear_soldier'], n: 5 }, { t: ['doma_shield_soldier', 'doma_spear_soldier'], n: 5 }], done)) },
        { t: 'talk', map: 'hub_city', at: 'center', dx: -220, u: 'n_t_human_carrier', name: '挑夫太吉', pid: 'takichi', text: '兩岸城：告訴太吉', lines: Lx(太('車痕往北？那邊……過了杉林，是一片霧很重的山谷。'),
          太('挑夫都不走那裡。說霧裡有瀑布的聲音，可是怎麼走都找不到瀑布。'), 蒼('瀑布……'), () => anyTrail() ? [雪('蒼真，那些籠子裡關的，到底是什麼？')] : [雪('蒼真，那輛車上載的，到底是什麼？')], 蒼('快知道了。'), flag('trail6')) }] });

    /* ---------- E 大蛇從哪裡來（須佐之男・妖怪村） ---------- */
    const SUSA = () => [nar('（須佐之男看著東邊的天。）'), 須('……你們以為，八岐是死了，還是睡了？'), 蒼('你說過，牠能睡一百年。'), 須('睡。只是睡。'),
      須('我斬過牠一次，很久以前，在出雲的河邊。那一次，我以為結束了。'), 須('三百年前牠又醒了。我只能把牠鎖起來。……斬不死的東西，才需要鎖。'), 雪('斬不死……為什麼？'),
      須('我也想知道。所以千年前，我往西走了一趟。'), 須('走過海，走過沙，走到一座比雲還高的神山。山上住著兩位很老的神。'), 須('一位是女媧，一位是伏羲。人身，蛇尾。'),
      ...(shiroOn() ? [白('……蛇尾？'), 須('我也是這樣問的。')] : []),
      須('伏羲說，八岐不是這片土地生的。牠是從地底深處……很深很深的地方，爬上來的。'), 須('女媧說，那裡是一片深淵。比黃泉還深。世上所有被封起來、不該醒的東西，都在那裡。'),
      蒼('入口在哪？'), 須('她們說，入口被封住了。封在一個沒有人知道的地方。'), 須('連她們自己……都說「不能說」。'), 雪('那八岐……還會回去嗎？'),
      須('不知道。我只知道，八岐爬得上來，別的東西也爬得上來。'), 須('哪天，如果你們在很遠的地方，聽到有人說起「深淵」……記得來告訴我。'), nar('（須佐之男把劍插回地上，望著西邊，很久沒有說話。）'),
      ...(inP('hayate') ? [say('hayate', '比雲還高的山……我想飛上去看看。')] : []), ...(inP('kuzuha') ? [say('kuzuha', '人身蛇尾……狐族的老故事裡，好像也有。')] : []),
      act(() => { F().susa_abyss = 1; G.SAVE.markDirty(); })];
    const SUSA2 = () => [須('八岐只是睡著。牠是從地底深處的深淵爬上來的。'), 須('入口在哪，沒有人知道。'), 須('聽到「深淵」，記得告訴我。')];
    /* 須佐之男的頭目選單（294）多一項「大蛇從哪裡來」：不另開對話點，避免跟 294 的選單搶 */
    G.YMX = G.YMX || {}; G.YMX['須佐之男'] = () => F().yv_c6_b_sword ? [{ label: '大蛇從哪裡來', then: [act(() => G.STORY.later(2, () => SAY(F().susa_abyss ? SUSA2() : SUSA())))] }] : [];
  }

  /* ============================ 第八章追加（r3.759.0）============================
   * c8_x_cave「瀑布後的山洞」：後日談・宴盟後，紅葉茶屋酒醒的醉鬼 → 祕境・霧中瀑布找入口 → 岩屋（任務專用圖，底圖＝瀑布後的山洞）3 波＋封符術士
   *   → 調查舊籠／舊木牌／新籠 → 老河童：以前「取一分，放」、這一兩年「取至盡」；吸乾的被帶去充滿迷霧的深谷（trail_cave、trail8）
   *   台詞依 2026-12-14_2325_CH8_ADDON_SCRIPT_v1。白丸不接「戴烏帽的」。
   */
  { const DN = id => Q.isDone(id), 醉 = t => say('醉鬼', t), 河 = t => say('老河童', t), 茨 = t => say('ibaraki', t), 葛 = t => say('kuzuha', t), 汐 = t => say('shion', t);
    const inP = id => ((G.PARTY && G.PARTY.slots ? G.PARTY.slots() : []) || []).includes(id), t6 = () => !!F().trail6, tr = () => !!(F().trail3 || F().trail4 || F().trail5 || F().trail6);
    const FIGHT = (title, W, done) => (G.MEV && G.MEV.fight ? G.MEV.fight(title, W, done) : done());
    const XV = 'Q_XCAVE', XVB = 'X_HIDE2B', XA = 'E08_2';
    const goCave = () => G.STORY.later(20, () => { if (!SC.trans) SC.trans = { t: 0, to: XV, at: null }; });
    Q.add({ id: 'c8_x_cave', ch: 8, title: '瀑布後的山洞', desc: '酒醒的醉鬼說，那晚在瀑布後面看見一排籠子。', reward: { exp: 460, gold: 340 },
      giver: { map: 'W_R08_03', at: 'center', dx: 140, u: 'n_t_oni_veteran', name: '酒醒的醉鬼', pid: null, need: () => DN('c8_after'), lines: Lx(() => DN('c8_s2_a') ? [醉('（從屋頂上爬下來）……神社的劍士。上回那件事，丟臉。')] : [醉('（從屋頂上爬下來）……神社的劍士？'), 醉('前陣子我喝多了，在霧中瀑布裡亂晃。')],
        醉('有件事，我一直以為是喝醉做的夢。'), 醉('那晚在山谷裡亂走，走到瀑布後面。石頭裡有個洞，洞裡排著一列籠子。'), 醉('籠子裡關的，是我們山裡的東西。河童、狐、小天狗……一個個軟趴趴的，動都不動。'),
        醉('門口站著穿黑衣的。我腿一軟，就跑回來了。……酒醒以後，越想越不像夢。'), () => t6() ? [蒼('霧裡的瀑布聲……太吉說的就是這裡。')] : [雪('黑衣人……是道摩軍。')],
        () => inP('ibaraki') ? [茨('山裡的東西被關著，鬼族居然沒人知道。……走。')] : []) },
      steps: [
        { t: 'look', map: XA, at: 'center', dx: 520, label: '石壁後的水聲', text: '霧中瀑布：找瀑布後面的入口', lines: Lx(nar('（霧很濃，水聲就在旁邊，卻看不到瀑布。）'), () => t6() ? [蒼('車痕一路往北，進了這片霧。')] : [],
          雪('水聲是從石壁後面來的。'), nar('（蒼真撥開石壁上的藤，後面露出一道被水簾遮住的洞口。）'), () => inP('kuzuha') ? (tr() ? [葛('……那種涼。一路上沾在黑紙上、黑符上的，就是這個。')] : [葛('……好冷。不是水氣，是從洞裡飄出來的。')]) : [], act(goCave)) },
        { t: 'fn', map: XV, text: '山洞：擊退看守', run: (q, done) => SAY([nar('（山洞裡點著冥火燈，沒有一點熱氣。燈後面，一排木籠子。）'), say('道摩軍兵', '誰！……這裡不准外人進！')], () =>
          /* r3.843.0：第二波以前先決定救人還是搶木牌，兩邊最後都救得到人 */
          FIGHT('擊退山洞的看守', [{ t: ['doma_spear_soldier', 'doma_archer'], n: 5 }], () => { const rest = L => SAY(L, () => FIGHT('擊退山洞的看守', [{ t: ['doma_shield_soldier', 'doma_spear_soldier', 'doma_archer'], n: 6 },
            { t: ['doma_shield_soldier', 'doma_archer'], n: 5, elite: '封符術士', eliteT: 'doma_ritualist', eliteSub: '玄朔大人的符，不准碰', eliteK: 4 }], () => SAY([雪('先開籠子。……他們還有氣。')], done))); let v = 0;
            G.DLG.start([say('道摩軍兵', '把木牌燒掉！籠子也別留！'), { choice: [{ label: '先開籠子', then: [act(() => { v = 1; })] }, { label: '先搶下木牌', then: [act(() => { v = 2; })] }] }], () => rest(v === 1 ? [河('……別管那些木頭了，我記得。每一塊寫什麼，我都記得。')] : [雪('籠子我來開！蒼真，別讓他們燒！')])); })) },
        { t: 'gather', map: XV, text: '山洞：調查籠子', spots: [
          { at: [1380, 600], label: '最裡面的舊籠', lines: Lx(nar('（最裡面的幾個籠子是空的。繩子沒有被割斷，是一個結一個結解開的，捲好放在地上。）'), 雪('……解開的人，很細心。')) },
          { at: [980, 560], label: '石壁上的舊木牌', lines: Lx(nar('（牆上釘著一排褪色的木牌：「河童一，取一分，放。」「狐二，取一分，放。」最舊的幾十塊，全寫著「放」。）'), 蒼('只取一分，就放走。')) },
          { at: [520, 640], label: '新籠與新木牌', lines: Lx(nar('（靠門口的是新做的籠子，鎖頭也是新的。木牌上的字很新：「取至盡」「大人令：不足，再取。」）'), nar('（籠子裡的小狐趴在地上，連抬頭的力氣都沒有。）'),
            () => inP('shion') ? [汐('別急著抱起來。……先讓牠喘口氣。')] : [], 雪('……同一個地方，寫的字卻不一樣。')) }] },
        { t: 'talk', map: XV, at: 'center', dx: 260, dy: -30, u: 'n_t_kappa_mentor', name: '老河童', pid: null, text: '山洞：跟老河童說話', lines: Lx(nar('（角落的籠子裡，一隻很老的河童扶著木條站起來。）'),
          河('……你們不是穿黑衣的。'), 蒼('來帶你們出去。'), 河('我被抓過兩次。第一次，是很多年前。'), 河('那時候，他們只吸一點，吸完就放我們回山。'), 河('有個戴烏帽的，話很少，每次都會替我們把繩子解開。'),
          河('最近，不一樣了。'), 河('大人說不夠，還要更多。吸一次不夠，就關著，再吸。'), 河('被吸乾的……就被帶走了。帶去一個充滿迷霧的深谷。'), 雪('深谷……在哪裡？'),
          河('不知道。霧太濃，被帶進去的，我再也沒見過。'), 雪('……以前會放走，現在卻吸到乾。'), 蒼('是同一個人下的令？'), 河('我只知道，木牌上寫的，都是「大人」。'),
          nar('（被放出來的妖怪互相扶著，一個一個走出瀑布。）'), 河('劍士，謝了。'), () => inP('ibaraki') ? [茨('道摩的帳，又多一筆。')] : [], flag('trail8'), flag('trail_cave')) }] });
    /* 岩屋（任務專用圖：用祕境「瀑布後的山洞」的圖與可走範圍；不出一般怪；西邊出口回霧中瀑布 E08_2） */
    function regXV() { if (!G.D || !G.D.scenes) return false; const S = G.D.scenes, b = S[XVB]; if (!b || !S[XA]) return false; if (S[XV]) return true;
      const st = (b.start || [70, 560]).slice(), back = (S[XA].nodes && S[XA].nodes.center) || [836, 610];
      S[XV] = Object.assign({}, b, { name: '瀑布後的山洞', nodes: Object.assign({}, b.nodes || {}), start: st, explore: 0, hidden: 0, quest: 1, safe: true, town: false, lv: (G.WORLD && G.WORLD.meta[XA] && G.WORLD.meta[XA].lv) || 64, spawn: null, foes: [],
        portals: [{ id: 'west', to: XA, line: [[24, st[1] - 70], [24, st[1] + 70]], arrival: back }] });
      if (G.WORLD) G.WORLD.meta[XV] = { ch: 8, quest: 1, safe: true, lv: S[XV].lv, spawn: [0, 0], foes: [], mats: [], region: 'wind' };
      const M = G.WALK && G.WALK.M; if (M && M[XVB]) { M[XV] = Object.assign({}, M[XVB], { portals: {} }); try { G.WALK.apply(XV); } catch (e) {} }
      if (G.EXPLORE && G.EXPLORE.IMG) G.EXPLORE.IMG[XV] = G.EXPLORE.IMG[XVB] || XVB;
      if (G.MAPFX && G.MAPFX.TAB && G.MAPFX.TAB[XVB]) G.MAPFX.TAB[XV] = G.MAPFX.TAB[XVB]; return true; }
    (function rg() { let ok = false; try { ok = regXV(); } catch (e) { ok = false; } if (!ok) setTimeout(rg, 300); })();
    /* 霧中瀑布：找到入口以後（第 2 步起）可以再進山洞；山洞在還沒輪到時只是空洞 */
    (function hkXV() { if (!G.STORY || !G.STORY.onEnter || !G.HUB) return setTimeout(hkXV, 80); const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = en0.apply(this, arguments);
      G.STORY.later(45, () => { if (SC.id !== id || id !== XA) return; const s = (G.SAVE.data.qs || {}).c8_x_cave; if (!s || s.done || !(s.s >= 1)) return;
        const n = SC.def.nodes || {}, p = n.center || [836, 610]; G.HUB.marks = G.HUB.marks.filter(m => m.id !== 'xcave_door');
        G.HUB.marks.push({ id: 'xcave_door', x: p[0] + 520, y: p[1] - 10, label: '水簾後的洞口', kind: 'look', main: false, run: () => { SC.trans = { t: 0, to: XV, at: null }; } }); });
      if (id === XV && !(((G.SAVE.data.qs || {}).c8_x_cave || {}).s >= 1)) G.STORY.later(30, () => { if (SC.id === XV) SAY([nar('（山洞裡空蕩蕩的，只剩水聲。）')]); });
      return r; }; })();
  }

  /* ============================ 結局之後：夥伴回到各自的地方 ============================ */
  const after = () => Q.isDone('c12_end');
  const PN = { shiro: '白丸', shion: '汐音', kuzuha: '葛葉', hayate: '颯', ibaraki: '茨木童子', yorimitsu: '源賴光', takemikazuchi: '建御雷', enno: '役小角' };
  const joined = id => id === 'shiro' ? !!F().shiroJoin : !!F()['join_' + id];
  const HOME = {
    shiro: ['hub_shrine', 'xue_stand', -90, 20, [白('（趴在拜殿前的石階上，尾巴拍了兩下）……你回來了。'), 白('我在這裡顧神社。……也顧小雪留下來的東西。'), 白('石狛犬的位子空著。我偶爾還是會去那裡坐一下。'),
      白('……習慣了。不是因為孤單。'), 白('走吧？還是坐一下？')],
      ['今天有三個人來參拜。一個人掉了飯糰。', '拜殿的燈，我每天晚上都看著。', '鼻子說，明天會下雨。']],
    shion: ['W_R02_01', 'center', 0, 30, [say('shion', '（坐在河堤上，腳泡在水裡）……蒼真？'), say('shion', '我回到這條河了。東村和西村，現在會一起修水閘。'), say('shion', '河童長者說，我可以當這條河的「守水人」。……聽起來很厲害，其實就是每天看水。'),
      say('shion', '可是我喜歡。水很誠實，有什麼不對，它馬上就會說。'), say('shion', '你要出遠門的話……我可以跟。河會等我。')],
      ['今天的水很清。', '東村的阿春，教我唱一首插秧的歌。', '海那邊的珊瑚，聽說也長回來了。']],
    kuzuha: ['W_R03_05', 'center', 60, 20, [say('kuzuha', '啊！蒼真！你終於來了！'), say('kuzuha', '我現在可是狐社的見習神使喔！雖然……大部分時間都在掃鳥居。'), say('kuzuha', '九尾大人說，等我學會不把符燒焦，就讓我主持一次狐嫁。'),
      say('kuzuha', '……還要很久啦。'), say('kuzuha', '要去哪裡？我隨時可以溜出來——不是，是請假！')],
      ['今天只燒焦了兩張符！', '花澄姐姐的孩子，會叫我「葛葉姐姐」了。', '鳥居一共有一百二十三座。我數過。']],
    hayate: ['W_R04_04', 'center', 80, 20, [say('hayate', '……來了。'), say('hayate', '雷原的井封好了。天狗長者讓我管這一帶的風。'), say('hayate', '每天早上飛一圈。哪裡有妖氣，哪裡有人迷路，從上面都看得到。'),
      say('hayate', '……以前我只看得到自己要去的方向。現在會看旁邊了。'), say('hayate', '要走的話，說一聲。風跟得上。')],
      ['北邊的山路崩了一段，已經通報。', '……天上很安靜。', '雷獸的孩子，會跟著我飛一段。']],
    ibaraki: ['T_akebi', 'center', 0, 0, [say('ibaraki', '哦？人類。'), say('ibaraki', '鬼族的里，現在每個月開一次市集。人類也來，鬼也來。'), say('ibaraki', '吵架的時候，就叫我。……打一架，就不吵了。'),
      say('ibaraki', '酒吞那傢伙，說要把宴會變成每年一次。我說，每月一次。'), say('ibaraki', '要出去打？我奉陪。')],
      ['市集上的人類小孩，不怕我了。……有點不習慣。', '酒的事，別跟酒吞說。', '人類的糰子，還不錯。']],
    yorimitsu: ['hub_city', 'center', 160, 40, [say('yorimitsu', '蒼真。'), say('yorimitsu', '城裡的守備，我暫時替景綱大人看著。'), say('yorimitsu', '刀，現在多半是拿來教孩子的。……他們揮得很亂，但眼神很好。'),
      say('yorimitsu', '斬鬼的人，能活到看見鬼與人同桌的一天。這是賴光沒想過的。'), say('yorimitsu', '有需要，賴光隨時出陣。')],
      ['今天教了十二個孩子。三個哭了。', '鬼族的鍛冶，刀打得比人類好。……不能說出去。', '城門外的路，修到第三里了。']],
    takemikazuchi: ['hub_mountain', 'stone_stand', -120, 40, [say('takemikazuchi', '……你。'), say('takemikazuchi', '封印石，我看著。'), say('takemikazuchi', '雷，現在只落在該落的地方。'),
      say('takemikazuchi', '……人間的茶，很好。'), say('takemikazuchi', '要走，劍在。')],
      ['……熱茶。', '風向變了。', '……嗯。']],
    enno: ['Q_mountain_cedar', 'center', 0, 20, [say('enno', '啊，蒼真！在這裡遇到你真好！'), say('enno', '我回到山裡修行了。前鬼、後鬼也是——雖然牠們大部分時間都在吵架。'), say('enno', '巨杉的霧，最近會唱歌了。我在想辦法記下來。'),
      say('enno', '修行就是這樣，每天都一樣，可是每天都不一樣。'), say('enno', '要出發的話，帶上我吧！錫杖已經擦亮了！')],
      ['前鬼又偷吃了供品。', '霧裡的歌，第三段我記住了！', '後鬼說想你。……是真的喔。']] };
  const atOf = (id, H) => { const d = SC.def, n = d.nodes || {}, b = n[H[1]] || n.center || d.start || [d.w / 2, d.h * 0.66]; return (SC.snap && SC.snap(b[0] + H[2], b[1] + H[3], 'walk', 200)) || [b[0] + H[2], b[1] + H[3]]; };
  const slots = () => (G.PARTY && G.PARTY.slots ? G.PARTY.slots() : []);
  const here = id => { const H = HOME[id]; return after() && !!F().post_bye && H && SC.id === H[0] && joined(id) && !slots().includes(id); };
  const ci = {};
  function joinParty(id) { const s = slots(), e = s.indexOf(null);
    const put = i => { G.PARTY.setSlot(i, id); F()['post_back_' + id] = 1; G.SAVE.markDirty(); G.UI.toast(PN[id] + ' 回到隊伍了'); };   /* r3.557：找回來之後，夥伴頁可以自由編隊 */
    if (e >= 0) { put(e); return; }
    G.DLG.start([nar('（隊伍滿了。要換下誰？）'), { choice: s.map((o, i) => ({ label: '換下' + (PN[o] || o), then: [{ do: () => put(i) }] })).concat([{ label: '算了', then: [] }]) }]); }
  function talk(id) { const H = HOME[id], f = F(), k = 'post_' + id;
    const menu = () => G.DLG.start([say(id, H[5][(ci[id] = ((ci[id] || 0) + 1)) % H[5].length]), { choice: [{ label: '一起走吧', then: [{ do: () => G.STORY.later(6, () => joinParty(id)) }] }, { label: '再見', then: [] }] }]);
    if (!f[k]) G.DLG.start(H[4], () => { f[k] = 1; G.SAVE.markDirty(); menu(); }); else menu(); }
  /* 畫：自己畫（夥伴圖，大小照出戰時的比例） */
  const DR = {};
  function drawC(id) { const D = G.PARTY && G.PARTY.DEF && G.PARTY.DEF[id]; if (!D) return; const key = D.unit({ id }), u = A.get(key); if (!u) { Promise.resolve(A.load(key)).catch(() => {}); return; }
    const p = DR[id]; if (!p) return; const c = u.act.idle || u.act[(D.pre || '') + 'idle'] || u.act[Object.keys(u.act).find(n => /idle/.test(n)) || Object.keys(u.act)[0]]; if (!c) return;
    const s = SC.depth(p[1]), r = (D.ratio || 1) * HH() * s / (D.refH ? D.refH({ id }) : (u.refH || 130)), fr = A.frameAt(c, G.t * TK + p[0] * 5) || c.f[0];
    const ctx = G.ctx; ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(p[0], p[1], HH() * 0.22 * s, HH() * 0.07 * s, 0, 0, 6.283); ctx.fill(); ctx.restore();
    A.draw(u, fr, p[0], p[1], r, (G.H.x < p[0]) !== (!!D.flip !== (id === 'ibaraki')), 1); }   /* 面向主角（跟出戰時同一套翻轉規則） */
  (function hk() { const O = G.OCC; if (!O || !O.add) return setTimeout(hk, 80); const oa = O.add.bind(O);
    O.add = function (L) { oa(L); for (const id in HOME) if (DR[id] && here(id)) L.push({ y: DR[id][1], oc: { fn: () => drawC(id) } }); }; })();
  let lastMap = null;
  setInterval(() => { try { const HB = G.HUB; if (!HB || !HB.marks || SC.trans) return; if (lastMap !== SC.id) { lastMap = SC.id; for (const k in DR) delete DR[k]; }
      for (const id in HOME) { const mid = 'postc_' + id, has = HB.marks.find(m => m.id === mid), ok = here(id);
        if (!ok) { if (has) HB.marks = HB.marks.filter(m => m !== has); delete DR[id]; continue; }
        if (!DR[id]) DR[id] = atOf(id, HOME[id]);
        if (!has) HB.marks.push({ id: mid, x: DR[id][0], y: DR[id][1], label: PN[id], pid: id, kind: 'talk', main: false, lh: 1.2, run: () => talk(id) }); } } catch (x) {} }, 400);
  /* 對話時舞台不另外生這位夥伴 */
  (function hs() { if (!G.STAGEHERE) return setTimeout(hs, 200); const s0 = G.STAGEHERE; G.STAGEHERE = () => { const L = s0(); for (const id in HOME) if (DR[id] && here(id)) L.push(PN[id]); return L; }; })();

  /* ============================ 結局之後：主要人物的近況 ============================ */
  const NEWS = {
    權爺: ['兩岸城那邊，鬼族的孩子也來神社參拜了。頭一次，我差點把掃帚掉了。', '聚落的阿松說，小太最近天天在練字。', '後山的封印石很安靜。我每天早上去看一眼，就放心了。'],
    阿松: ['勘婆收了個徒弟，是鬼族的小姑娘。手很巧。', '鐵心跟兩岸城的鍛冶在比誰的刀好，吵得整條路都聽得到。', '風口的鎌鼬，現在會幫聚落趕走偷米的狸貓。'],
    勘婆: ['阿松家的小太，最近常來幫我曬藥草。', '城裡的蓬庵寫信來，說要跟我交換藥方。', '神社的小姑娘們，冬天還是穿太少。你幫我說說她們。'],
    鐵心: ['兩岸城的權六，說要來聚落學水車的做法。', '小太說長大要當護衛，跑來問我刀要多重。我說，先拿得動掃帚再說。', '風口那邊的風穩了，水車一年都沒停過。'],
    文也: ['《神諭之地記》寫到第三卷了。你的事，我寫得比較少。……你自己知道就好。', '城裡的書庫，鬼族也能進來看書了。第一個來的，是個很安靜的小鬼。', '紙閣的長壁姬，送了我一支筆。說是「寫好一點」。'],
    景綱: ['城裡的告示，現在人類和鬼族各寫一半。', '道摩軍留下的空屋，改成了學堂。', '……兩岸城欠你的，景綱記著。'],
    澄岳: ['神社的符，最近畫得少了。不需要那麼多了。', '後山的封印石很安靜。偶爾，會聽到很輕的鈴聲。', '修行沒有盡頭。……但可以休息一下。'],
    河童長者: ['兩村一起修水閘。吵是還在吵，但會一起吃飯了。', '河裡的魚回來了。小河童們每天都在數。', '恩人，河永遠歡迎你。'],
    狐族長者: ['今年的狐嫁，隊伍經過人類的村子時，有孩子在路邊撒花。', '契約鳥居，我們拆了一座。現在不需要那麼多約束了。', '九尾大人說，下次的宴會，狐族負責燈籠。'],
    天狗長者: ['雷原的井封得很好。雷，現在只打在山頂上。', '颯那孩子，每天飛得比太陽還早。', '喔？這次是來挑戰的，還是來喝茶的？'],
    權六: ['人類的鐵匠鐵心，是個硬脾氣。……我喜歡。', '鬼族的刀和人類的刀，現在放在同一個架子上賣。', '想打什麼，說一聲。這次算你便宜。'],
    時雨: ['傳送陣，現在大多用來送貨。和平的時候，就是這麼無聊。', '北方的織娘捎信來了，說雪原開了花。', '要去哪裡？……啊，不是要傳送啊。'],
    河童大將: ['恩人！碼頭的生意好得不得了！', '綿津見大人說，海也安靜了。', '來，喝一杯！這次河童請客！'],
    孫六: ['巡檢的工作，現在大多是幫人找貓。', '城門外，鬼族和人類的孩子在比賽跑步。我當裁判。', '……權太的事，我一直想跟他道歉。後來道過了。他請我喝了酒。'] };
  /* r3.753.0：近況依選擇變化——權太下落（說真話/補登出獄/死在牢裡）、雷原井封或改道 */
  try { const QQ = G.QST, gon = () => QQ.choice('c5_truth') === 'truth' ? 'free' : QQ.isDone('c6_s_record') ? 'out' : 'dead';
    Object.defineProperty(NEWS.孫六, 2, { get: () => gon() === 'free' ? '……權太的事，我一直想跟他道歉。後來道過了。他請我喝了酒。' : gon() === 'out' ? '……權太出獄那天，我去牢門口等他。他沒罵我，只叫我以後查案查仔細一點。' : '……權太的事，我每年都去他的墳前站一下。道歉這種話，已經來不及說了。', configurable: true });
    Object.defineProperty(NEWS.天狗長者, 0, { get: () => QQ.choice('c4_well') === 'divert' ? '雷原的雷脈改道以後，礦場還開著。雷，現在都往山頂引。' : '雷原的井封得很好。雷，現在只打在山頂上。', configurable: true }); } catch (e) {}
  const ALIAS = { 巡檢孫六: '孫六', 鬼鍛冶權六: '權六', 綾小路景綱: '景綱', '傳送役・時雨': '時雨', 碼頭的河童大將: '河童大將' };
  const nkey = s => { const t = String(s || '').replace(/^[◇談・\s]+/, ''); return NEWS[t] ? t : ALIAS[t] || null; };
  const ni = {};
  const news = k => G.DLG.start([say(k, NEWS[k][(ni[k] = ((ni[k] === undefined ? -1 : ni[k]) + 1)) % NEWS[k].length])]);
  const menu2 = (k, r0) => G.DLG.start([{ choice: [{ label: '近況', then: [{ do: () => G.STORY.later(4, () => news(k)) }] }, { label: '聊聊', then: [{ do: () => G.STORY.later(4, () => r0 && r0()) }] }, { label: '離開', then: [] }] }]);
  setInterval(() => { try { if (!after() || SC.trans) return; const HB = G.HUB;
      for (const m of (HB && HB.marks) || []) { if (m._nw || m.q || /^postc_/.test(m.id || '')) continue; const k = nkey(m.label); if (!k || !m.run) continue; const r0 = m.run; m._nw = 1; m.run = () => menu2(k, r0); }
      const QN = new Set(((Q.marks) || []).map(m => m.n).filter(Boolean)); for (const n of G.NPC) { if (!n || n._nw || QN.has(n) || n.an) continue; const k = nkey(n.name); if (!k) continue; const r0 = n.onTalk; n._nw = 1;
        n.onTalk = r0 ? function () { menu2(k, () => r0.apply(n, arguments)); } : function () { menu2(k, () => { const f = n.onTalk; n.onTalk = null; try { G.AMB.talk(n); } finally { n.onTalk = f; } }); }; } } catch (x) {} }, 600);

  /* r3.494.0：權爺、阿松、勘婆、鐵心不在第一章劇情點時（一般路人對話），改說自己依章節的閒話（06 AGAIN_CH）；結局之後換新台詞 */
  const OWN = { 權爺: ['神社的名冊，我重新抄了一份。每個名字旁邊，都畫了一個圈。', '告示板上，現在貼的都是尋貓、招工。……老頭子我看了很高興。', '年輕人，偶爾回來喝杯茶。坐著就好，不用說話。'],
    阿松: ['小太說長大要當神社的護衛。我說，先把字練好。', '鎌鼬三兄弟來的那天，小太多捏了三顆飯糰。', '水車的聲音，比以前還好聽。'],
    勘婆: ['草藥今年長得特別好。土裡的妖氣散了。', '受了傷別硬撐。……這句話，我大概要跟你說一輩子。', '黃泉那邊回來的人，有幾個還在我這裡調養。都會好的。'],
    鐵心: ['鬼族的權六來過一次。我們吵了一整天。……學到不少。', '刀要常磨，人也一樣。', '聚落的孩子，有兩個想學打鐵。'] };
  const OI = {};
  (function ov() { if (!G.AMB) return setTimeout(ov, 200); const prev = G.NPCOVR; G.NPCOVR = function (n, sid) { const r = prev ? prev(n, sid) : null; if (r) return r;
      const nm = n && n.name; if (!OWN[nm] || !G.CH1SAY) return null; let L = OWN[nm];
      if (!after()) { const f = F(), C = G.CH1SAY.AGAIN_CH[nm]; let c = 1; for (let k = 2; k <= 12; k++) if (f['ch' + k]) c = k; L = (C && C[c]) || G.CH1SAY.AGAIN[nm] || null; if (!L) return null; }
      OI[nm] = ((OI[nm] === undefined ? -1 : OI[nm]) + 1) % L.length; return [{ who: nm, text: L[OI[nm]] }]; }; })();
  /* ============================ 結局之後：神社的告別（依結局）→ 夥伴各自回去 ============================ */
  const endK = () => { const f = F(); return f.ending === 'storm' ? (f.endBreak ? 'break' : 'storm') : f.ending === 'true' ? 'true' : 'nameless'; };
  const BYE = {   /* [真結局, 無名的守護者, 暴雨, 打碎寶珠] */
    shion: ['河那邊，寶珠的力量分到我手上的那一份，我想好好守著。……我回共岸了。', '神社的巫女……我會記得她的名字。就算大家都忘了，河會替我記得。我回共岸。', '雨一直下，河水會漲。我得回去守著。……小雪的那一份，我也一起守。', '散到水裡的力量，我去聽。浪會告訴我在哪裡。我先回共岸。'],
    kuzuha: ['狐社的燈，九尾大人說要我回去點。……不准哭喔，蒼真。我會常常溜出來的！', '我回狐社。神社的那位巫女，狐族會一直記得她。……狐狸最會記仇，也最會記恩。', '狐族的燈，要點到雨停為止。……我回去了。小雪那邊，狐族會看著。', '狐族幫你看著。妖怪活得久，記得住。我先回狐社。'],
    hayate: ['天狗長者說，雷原的風要有人管。……我走了。天上見。', '我去雷原。從上面看，神社的燈很好認。……我會看著的。', '暴雨裡，天上最亂。我去管風。……別擔心，我飛得過去。', '散到天上的，我來找。雷原是最高的地方。'],
    ibaraki: ['鬼族的里要開市集了。酒吞說，少了我吵架不夠熱鬧。……我回去了。', '鬼族會記得那個巫女。鬼的帳，記得最清楚。我回里了。', '雨天，鬼族的里漏水。……我回去修。打架的話，叫我。', '鬼族那邊我去問。……別想丟下我，我只是先回去一趟。'],
    yorimitsu: ['兩岸城的守備，賴光暫時接下。……蒼真殿，有事，城門找我。', '城裡的人忘了她的名字。賴光不會。……我去兩岸城。', '雨中的城，要有人守。賴光去了。', '刀，現在拿來守路。我去兩岸城，把路守好。'],
    takemikazuchi: ['……封印石，我看著。後山。', '……她守神社。我守她。後山。', '……雨，我來擋。後山。', '……散去的雷，我收。後山。'],
    enno: ['前鬼、後鬼說想回山裡。……我也是。蒼真，要記得來找我們喔！', '我回山裡修行。每天替神社的巫女念一次名字。……前鬼說他會記，後鬼說他記得比較清楚。', '山裡的霧，跟著雨一起變重了。我得回去看著。……前鬼、後鬼，走了。', '散到山裡的，我去找！前鬼的鼻子很靈的。'] };
  const SHI = ['我留下。神社的門，我守。……要一起走的時候，來拜殿前叫我。', '我留下。巫女在神社，我也在神社。……要出門的時候，來叫我。', '我留下。……在這裡等她回來。要出門的時候，來叫我。', '我跟著小雪。她在哪，我就在哪。……要走的時候，來神社找我們。'];   /* r3.557：白丸也離隊回神社（原本留在隊伍） */
  const BYE0 = { true: [nar('（後山的櫻花開了。神社的院子裡，大家都在。）'), 雪('……大家，要回去了嗎？')], nameless: [nar('（神社的院子裡，大家都在。拜殿前，那位巫女安靜地笑著。）'), say('soma', '……要走了嗎？')],
    storm: [nar('（雨還在下。神社的屋簷下，大家都在。少了一個人。）'), say('soma', '……要走了嗎？')], break: [nar('（雨停了。神社的院子裡，大家都在。小雪在簷下，把腳伸進陽光裡。）'), 雪('大家，要先回去了嗎？')] };
  const BYE1 = { true: [雪('……嗯。去吧。想回來的時候，神社的燈一直亮著。'), say('soma', '想找誰，我就去找。')], nameless: [say('soma', '想找誰，我就去找。……她也會等著。')],
    storm: [say('soma', '……想找誰，我就去找。'), nar('（雨聲裡，神社的鈴輕輕響了一下。）')], break: [雪('嗯。我們之後，一個一個去找大家。'), say('soma', '一個一個去找。')] };
  function farewell() { const f = F(), k = endK(), ki = ['true', 'nameless', 'storm', 'break'].indexOf(k), L = [].concat(BYE0[k]);
    for (const id of Object.keys(BYE)) if (joined(id)) L.push(say(id, BYE[id][ki]));
    if (joined('shiro')) L.push(白(SHI[ki]));
    L.push(...BYE1[k], nar('（夥伴們各自回到自己的地方。想再一起走的時候，去那裡找他們就好。）'),
      nar('（傍晚，一個人影爬上神社的石階。是兩岸城的巡檢孫六。）'), say('magoroku', '劍士。……仗打完了，城還是燒過的樣子。'), say('magoroku', '景綱大人想先清瓦礫、搭鷹架。……人手不夠。有空的話，來城門口找我。'),
      { do: () => { const P = G.PARTY, sl = P.slots(); for (let i = 0; i < sl.length; i++) P.setSlot(i, null); f.post_away = Object.keys(PN).filter(joined); f.post_bye = 1;   /* r3.557：白丸也回神社；post_away＝這時送回去的夥伴（之後才加入的不算） */ G.SAVE.markDirty(); G.UI.banner('夥伴們回到各自的地方', '兩岸城城門口，找巡檢孫六'); } });
    G.DLG.start(L); }
  setInterval(() => { try { const f = F(); if (f.post_bye || !f.gameClear || !f.xe_12 || !after() || SC.id !== 'hub_shrine' || SC.trans || G.mode !== 'play' || G.DLG.active()) return;
      if (!(G.DLG._endT && G.t - G.DLG._endT > 90)) return; farewell(); } catch (x) {} }, 500);
  G.MAINMORE = { HOME, NEWS, talk, here };
})();
