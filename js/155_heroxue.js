/* =====================================================================
 * 155_heroxue.js
 * 版本    : r3.867.0  (2026-12-30)　人物站位、名牌與對話修正；21 位居民換新圖（頭身比例修正，阿紺、平八的娘、阿鈴、阿春、權太、小太郎、小六改用自己的圖，小六加半身像）；神木大小；外傳隊友台詞；測試頁新增立體模型感開關（預設關）
 * 舊版    : r3.860.0  (2026-12-29)　第 1 章新鏡頭（遠近自然縮放，走路、劇情、頭目戰同一套）；78 張地圖改好懂的名字，台詞、任務、天下爭霸據點一起改；章末由小雪帶你一起回神社、直接接後山封印檢查；披肩、古錢當場說
 * 舊版    : r3.858.0  (2026-12-28)　第 11 章照新順序（分藥、送亡魂、小雪失蹤、後山遺物、下黃泉）；漲潮重做、避潮台用得到；奪回兩岸城改 8 波；潮汐祭重做；同一張圖一次只打一件；說話與打鬥的人原地交接、同一人不再站兩個；普攻漏傷害補回；轉生後外傳不再直接開
 * 舊版    : r3.849.0  (2026-12-26)　第 6 批任務改版：第 1、4、5、6 章的玩法與台詞；獸徑與工具箱改由白丸說話；小太圖片修正；白天下雨看得清楚
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.753.0  (2026-12-14)　小雪夜市台詞去掉「第八章」，改說鬼宴那晚，並依和談／突襲分句
 * 說明    : 劇情補完・支線第 5 批（最後一批）：主角蒼真的故事 5 段、小雪的故事 4 段。
 *           蒼真（祖先是三百年前初代的器「雪」的護衛劍士；佩刀「無銘」）：
 *             hs_1 刀鍔的紋（第 3 章後・鐵心）／hs_2 沒能守住她的刀（第 6 章後・須佐之男）／
 *             hs_3 那晚的劍士（讀完道摩記憶第 4 段・白丸）／hs_4 不要只會趕路（第 11 章後・黃泉，祖先亡魂）／
 *             hs_5 刀的名字（第 12 章・抉擇留下／繼續流浪）→ 打刀「雪守」：揮刀每 8 下觸發「雪守・一閃」。
 *           小雪：
 *             xs_1 失敗的料理（好感 1）→ 神社料理：進神社時（每 20 分鐘）攻擊 +10%、減傷 +8%，10 分鐘。
 *             xs_2 屋頂的星星（好感 2＋第 6 章後）／xs_3 如果我不是器（好感 3＋第 9 章後，抉擇真心話／玩笑）／
 *             xs_4 祭典的願望（第 12 章・立約前一晚，兩岸城夜間圖逛夜市；第 8 章突襲路線改在神社辦小祭典）。
 *           結局後日談：依 hs_5、xs_3、xs_4 多幾句。
 * 依賴    : 53_quest、54_story_c（Q.xue、c12_end）、147_hubview（夜間圖旗標）、15_skill（G.BUFF）、154_doma（dm_mem4）
 * ===================================================================== */
(function () {
  const Q = G.QST, SC = G.SC, H = G.H; if (!Q || !Q.by.c12_end) return;
  const F = () => G.SAVE.data.flags, C = k => Q.choice(k), D = id => Q.isDone(id), say = (who, text) => ({ who, text }), nar = t => say('', t), act = fn => ({ do: fn });
  const XL = () => (Q.xue ? Q.xue() : (G.SAVE.data.xueLove || 0)), love = n => act(() => { G.SAVE.data.xueLove = (G.SAVE.data.xueLove || 0) + n; G.SAVE.markDirty(); });

  /* ================= 蒼真的故事 ================= */
  Q.add({ id: 'hs_1', ch: 3, title: '刀鍔的紋', desc: '水車村的鍛冶鐵心，說想看看你的刀。', reward: { exp: 300, gold: 200 },
    giver: { map: 'W_R01_01', at: 'center', dx: 260, u: 'n_smith', name: '鐵心', pid: 'smith', need: () => !!F().boss_W_R03_05,
      lines: () => [say('smith', '蒼真，你那把刀，借我看一眼。'), say('smith', Q.isDone('c1_s_ore') ? '……上次磨完，我想了好幾天。想起來了。' : '……從你第一次來聚落，我就一直很在意。')] },
    steps: [{ t: 'cut', map: 'W_R01_01', lines: [nar('（鐵心把刀放在膝上，用拇指慢慢擦過刀鍔。鍔上刻著一圈很淡的紋，像雪花，又像六片葉子。）'),
      say('smith', '這是神社的守護紋。'), say('smith', '我師父的師父說過，三百年前，神社有一位專門保護巫女的劍士。這個紋，只有他能用。'),
      say('smith', '後來那位劍士不見了，這個紋也就再也沒人刻過。'), say('soma', '……這是我家傳下來的刀。家訓只有一句：「去神社，守住下一個人。」'),
      say('smith', '那你怎麼到現在才來？'), say('soma', '……我一直以為，那只是家裡的老話。'), say('smith', '（鐵心把刀還給你。）老話，有時候是最真的話。')] }],
    done() { F().hs1 = 1; } });
  Q.add({ id: 'hs_2', ch: 6, title: '沒能守住她的刀', desc: '須佐之男一直盯著你的刀看。', reward: { exp: 360, gold: 240 },
    need: () => D('hs_1') && !!F().boss_W_R06_07,
    steps: [{ t: 'talk', map: 'W_R06_07', at: 'center', dx: 180, name: '須佐之男', pid: 'susanoo', text: '去問須佐之男為什麼看著你的刀', lines: [say('susanoo', '……那把刀。'), say('susanoo', '我見過。三百年前，在神社的台座前。'),
      say('susanoo', '握著它的人跪在地上，刀尖插進石板裡。他沒有哭，只是一直跪著，從晚上跪到天亮。'), say('susanoo', '那把刀，沒能守住她。'),
      say('soma', '（蒼真握緊了刀柄，說不出話。）'), say('susanoo', '你為什麼要流浪？'), say('soma', '我不知道。只是覺得……要一直走，才不會錯過什麼。'),
      say('susanoo', '你的祖先也是這樣想的。所以他那天晚上，在山下的村子裡幫人趕妖怪。'), say('susanoo', '等他趕回來的時候，一切都結束了。'), say('xue', '（小雪悄悄拉住了你的袖子。）')] }],
    done() { F().hs2 = 1; } });
  Q.add({ id: 'hs_3', ch: 9, title: '那晚的劍士', desc: '白丸說，他想起了一件事。', reward: { exp: 400, gold: 260 },
    need: () => D('hs_2') && D('dm_mem4'),
    steps: [{ t: 'talk', map: 'hub_shrine', at: 'shiro_stand', name: '白丸', pid: 'shiro', text: '回神社聽白丸說話', lines: [say('shiro', '蒼真。道摩的記憶裡，那個跪在台座前的劍士——你也看到了吧。'),
      say('shiro', '我那時候還是隻小狗，什麼都不懂。只記得他身上的味道。鐵、雨水、還有一點點山裡的松脂。'), say('shiro', '你第一天走進神社的時候，我就聞到了。'),
      say('shiro', '……所以我一開始對你很兇。我以為，又是一個會趕不上的人。'), say('soma', '那現在呢？'), say('shiro', '……現在，你走在小雪前面。不是後面。'),
      say('道摩的聲音', '（風裡，好像有人低聲說了一句。）……你是他的後人。那晚，他也沒趕上。')] }],
    done() { F().hs3 = 1; } });
  Q.add({ id: 'hs_4', ch: 11, title: '不要只會趕路', desc: '黃泉的深處，有一個握著刀的身影在等你。', reward: { exp: 460, gold: 300 },
    need: () => D('hs_3') && !!F().boss_BG_R11_IZ01,
    steps: [{ t: 'look', map: 'W_R11_06', at: 'center', dx: 120, label: '握刀的身影', text: '在掛鈴石洞找握刀的身影', lines: [nar('（一個半透明的劍士站在室中央。他的刀鍔上，刻著和你一樣的紋。）'),
      say('swordsman_ghost', '……雪。'), nar('（他看著小雪，看了很久，然後深深低下頭。）'), say('swordsman_ghost', '對不起。那天晚上，我在山下。我以為多救一個村子，就能多守住一點東西。'),
      say('swordsman_ghost', '等我回來，妳已經不在了。'), say('xue', '……我不是那個雪。'), say('swordsman_ghost', '我知道。可是這句話，我等了三百年，總要對一個人說。'),
      say('swordsman_ghost', '（他轉向你。）後人。'), say('swordsman_ghost', '你流浪，是因為家訓吧。「去神社，守住下一個人」——其實那句話後面，還有半句，我來不及傳下去。'),
      say('swordsman_ghost', '「……然後，留下來。」'), say('swordsman_ghost', '不要像我一樣，只會趕路。趕到最後，連要守的人在哪裡都忘了。'), nar('（他的身影淡去的時候，刀鍔上的紋亮了一下。）')] }],
    done() { F().hs4 = 1; } });
  const xueIn = () => !Q.P12() || F().ending === 'true' || !!F().endBreak;   /* 決戰打完以後：小雪還在神社、大家也叫得出她名字的結局，才會找你 */
  Q.add({ id: 'hs_5', ch: 12, title: '刀的名字', desc: '決戰前，小雪問你一件事。', p12: { desc: '小雪問你，接下來要去哪裡。' }, reward: { exp: 520, gold: 360 },
    need: () => D('hs_4') && !!F().ch12 && D('c12_m2') && xueIn(),
    steps: [{ t: 'choice', map: 'hub_shrine', at: 'xue_stand', name: '小雪', pid: 'xue', key: 'hs_stay', text: '在神社和小雪聊聊', lines: () => [say('xue', Q.P12() ? '蒼真……仗打完了。接下來，你要去哪裡？' : '蒼真……打完這一仗，你要去哪裡？'),
      ...(C('xs_3') === 'true' ? [say('xue', '你上次說了真心話。所以這次，我也想聽真心話。')] : C('xs_3') === 'joke' ? [say('xue', '上次你開玩笑帶過去了。……這次，不准開玩笑喔。')] : []),
      say('xue', '你的祖先說，要留下來。可是你是你，不是他。')],
      opts: [{ label: '留在神社', v: 'stay', lines: [say('soma', '我留下來。不是因為家訓，是因為我想。'), say('xue', '……嗯。'), say('xue', '那這把刀，也要有個新名字。不能一直叫「無銘」。'), say('xue', '叫「雪守」好不好？守著雪的刀。')] },
        { label: '繼續流浪，但會回來', v: 'wander', lines: [say('soma', '我還是會走。可是這次，我知道要回哪裡。'), say('xue', '……那你要常常回來。'), say('xue', '這把刀，就叫「雪守」吧。走得再遠，它都記得要回來守誰。')] }] }],
    done() { F().yukimori = 1; G.UI.banner('打刀「雪守」', '使用打刀時，每揮 8 下觸發「雪守・一閃」'); } });

  /* ================= 小雪的故事 ================= */
  Q.add({ id: 'xs_1', ch: 2, title: '失敗的料理', desc: '神社的廚房冒出了黑煙。', reward: { exp: 220 },
    giver: { map: 'hub_shrine', at: 'xue_stand', name: '小雪', pid: 'xue', need: () => XL() >= 1 && !!F().ch2,
      lines: [say('xue', '啊、蒼真！你、你來得正好……也不太好……'), say('xue', '我想說大家每天都很辛苦，想做一點好吃的……'), nar('（小雪端出一盤黑色的、勉強看得出是飯糰的東西。）'), say('xue', '……可以幫我試吃嗎？')] },
    steps: [{ t: 'cut', map: 'hub_shrine', lines: [nar('（你咬了一口。外面焦得像炭，裡面的米卻是生的。）'), say('xue', '……怎麼樣？'),
      say('soma', '……鹽放得剛剛好。'), say('xue', '你騙人！你的臉在抽筋！'), say('shiro', '……米要先泡水。火要小。還有，不要一直掀鍋蓋看。'), say('xue', '白丸你會做飯？'),
      say('shiro', '三百年了，看也看會了。'), nar('（那天晚上，小雪在白丸的指導下又做了一次。這一次，飯糰是白的，形狀歪歪的，可是很好吃。）'), say('xue', '以後出門前，我都幫你們做！'), love(1)] }],
    done() { F().xueMeal = 1; G.UI.banner('神社料理', '攻擊 +10%、減傷 +8%　10 分鐘'); } });
  Q.add({ id: 'xs_2', ch: 6, title: '屋頂的星星', desc: '半夜，神社的屋頂上有人。', reward: { exp: 300 },
    need: () => D('xs_1') && XL() >= 2 && !!F().boss_W_R06_07,
    steps: [{ t: 'look', map: 'hub_shrine', at: 'hall_stand', dx: 80, label: '屋頂上的小雪', text: '半夜去神社屋頂看看', lines: [nar('（小雪抱著膝蓋坐在拜殿的屋頂上。你爬上去，坐在她旁邊。）'),
      say('xue', '睡不著。……星星好多喔。'), say('xue', '蒼真，你知道嗎？三百年前那位巫女，也叫雪。'), say('xue', '我以前覺得好可怕，好像我只是她的替代品。'),
      say('xue', '可是夢裡那個人，她說話好溫柔。我想……她應該也很喜歡看星星吧。'), say('soma', '那妳替她多看幾年。'), say('xue', '……嗯。'),
      say('xue', '那、那個……以後，我可以直接叫你的名字嗎？不是「你」，是蒼真。'), say('soma', '妳一直都在叫啊。'), say('xue', '那不一樣啦！以前是叫，現在是……想叫。'), love(1)] }],
    done() { F().xs2 = 1; } });
  Q.add({ id: 'xs_3', ch: 9, title: '如果我不是器', desc: '小雪說，有一件事一直想問你。', reward: { exp: 380 },
    need: () => D('xs_2') && XL() >= 3 && !!F().boss_BG_R09_TS01,
    steps: [{ t: 'choice', map: 'hub_shrine', at: 'xue_stand', name: '小雪', pid: 'xue', key: 'xs_3', text: '在神社和小雪聊聊', lines: [say('xue', '蒼真。我的手……最近透明得越來越久了。'),
      say('xue', '我一直假裝沒事。因為大家都很努力，我不想讓大家擔心。'), say('xue', '可是今天，我想問一個很任性的問題。'), say('xue', '如果我不是守珠者……你還會留在神社嗎？')],
      opts: [{ label: '（說真心話）會。我留下來，不是因為妳是器。', v: 'true', lines: [say('xue', '（小雪低下頭，肩膀在發抖。過了好久，才笑著抬起臉。）'), say('xue', '……好奇怪喔，明明很開心，眼淚卻停不下來。'), love(2)] },
        { label: '（開玩笑帶過）妳的飯糰那麼好吃，我怎麼捨得走？', v: 'joke', lines: [say('xue', '……噗。'), say('xue', '你好狡猾喔。'), say('xue', '……不過，謝謝你。我知道你是怕我哭。'), love(1)] }] }],
    done() { F().xs3 = 1; } });
  const fest = () => !!F().market8;
  Q.add({ id: 'xs_4', ch: 12, title: '祭典的願望', desc: '立約的前一晚，小雪說她有一個願望。', p12: { desc: '事情都過去了，小雪說她有一個願望。' }, reward: { exp: 480 },
    need: () => D('xs_3') && !!F().ch12 && D('c12_m3') && xueIn(),
    giver: { map: 'hub_shrine', at: 'xue_stand', name: '小雪', pid: 'xue', need: () => D('xs_3') && !!F().ch12 && D('c12_m3') && xueIn(),
      lines: () => [say('xue', Q.P12() ? '蒼真，事情都過去了，我想跟你說一個願望。' : '蒼真，明天就要去立約殿了。'), say('xue', Q.P12() ? '很小很小的願望。' : '我有一個願望……很小很小的願望。'),
        fest() ? say('xue', Q.P12() ? '我想再去一次兩岸城的夜市。上次心裡一直掛著事，這次我想好好逛。' : '我想再去一次兩岸城的夜市。像那天晚上一樣，什麼都不想，就只是逛。') : say('xue', '我想辦一次祭典。不用很大，在神社就好。我從來沒有好好逛過祭典。'),
        act(() => { if (fest()) { F().ch8_market_night = 1; G.SAVE.markDirty(); } })] },
    steps: [{ t: 'fn', map: 'hub_shrine', text: '準備出門', run: (q, done) => done() },
      { t: 'gather', map: 'hub_city', skip: () => !fest(), text: '和小雪逛夜市', spots: [
        { at: [520, 612], label: '撈金魚', lines: [nar('（小雪的紙網破了三張，一條都沒撈到。鬼族的攤主看不下去，偷偷塞了一條給她。）'), say('xue', '撈、撈到了！……咦？')] },
        { at: [1000, 612], label: '蘋果糖', lines: [say('xue', '好紅好亮！像寶石一樣！'), nar('（她咬了一口，糖殼裂開，黏得滿嘴都是。你忍不住笑出聲。）'), say('xue', '不准笑！')] },
        { at: [1236, 640], label: '橋上的煙火', get lines() { return [nar('（煙火在河面上炸開。人、鬼、狐、河童，全都抬起頭。）'), say('xue', '……蒼真。'), say('xue', Q.P12() ? '明年，我們再來看。' : '我會記住今天晚上。不管明天怎麼樣。')]; } }] },
      { t: 'cut', map: 'hub_shrine', lines: () => fest() ? [say('xue', '（回到神社的路上，小雪一直握著那條金魚的袋子。）' + (Q.P12() ? '……明天，要幫牠找一個大一點的水缸。' : '……明天，一起回來吧。')), say('soma', Q.P12() ? '嗯。一起去找。' : '嗯。一起回來。'), act(() => { F().ch8_market_night = 0; G.SAVE.markDirty(); })]
        : [nar('（神社的參道上掛起了紙燈籠。村民們搬來了小攤子，茂兵衛爺烤魷魚，阿松賣糰子，小太在鳥居下放煙火。）'), say('xue', '……好溫暖喔。'),
          say('xue', G.QST.isDone('c8_s_market') ? '鬼宴那晚的夜市，是為了人和鬼辦的……今天這一個，是大家為了我辦的。' : G.QST.choice && G.QST.choice('c8_feast') === 'peace' ? '鬼宴那晚，城裡辦了夜市，我們沒去成……今天這一個，是大家為了我辦的。' : '鬼宴那晚，城裡沒有辦成夜市……可是今天，大家為了我辦了這個。'), say('xue', Q.P12() ? '蒼真，明年，我們再辦一次吧。' : '蒼真，明天，一起回來吧。'), say('soma', Q.P12() ? '嗯。每年都辦。' : '嗯。一起回來。')] }],
    done() { F().xs4 = 1; love(1).do(); } });

  /* ================= 效果 ================= */
  /* 神社料理 */
  let mealT = -1e9; const en0 = G.STORY.onEnter; G.STORY.onEnter = function (id) { en0.apply(this, arguments);
    if (id === 'hub_shrine' && F().xueMeal && Date.now() - mealT > 1200000 && G.BUFF) { mealT = Date.now(); G.BUFF.add('atk', 10, 36000); G.BUFF.add('dr', 8, 36000); G.STORY.later(80, () => G.UI.toast('小雪：「帶著路上吃！」　攻擊 +10%、減傷 +8%')); } };
  /* 雪守・一閃 */
  let hits = 0, first = true; const dm0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { const r = dm0.apply(this, arguments);
    if (F().yukimori && e && !(opt && (opt.party || opt.rune)) && !G._bleedTick && G.WPN && G.WPN.curId && G.WPN.curId() === 'katana' && ++hits >= 8) { hits = 0;
      if (e.st !== 'dead') { dm0.call(this, e, 2.5, true, false, { rune: 1 }); if (G.VX && G.VX.ring) G.VX.ring({ x: e.x, y: e.y, r1: 1.8, life: 22, col: '170,220,255' }); SC.shake = Math.max(SC.shake || 0, 4); if (first) { first = false; G.UI.toast('雪守・一閃'); } } }
    return r; };
  /* 結局後日談 */
  { const s = Q.by.c12_end.steps[0], L0 = s.lines; s.lines = function () { const L = (typeof L0 === 'function' ? L0.apply(this, arguments) : L0 || []).slice(), fin = C('c12_final');
      if (fin === 'seal' || (F().ending === 'storm' && fin !== 'break')) return L;   // 小雪成為封印、或留下守封印的暴雨結局，不加（r3.241.0）
      if (C('hs_stay') === 'stay') L.push(nar('（後來，神社的門口多了一個劍士。他每天早上掃參道，傍晚陪巫女看星星。刀架上的刀，叫做「雪守」。）'));
      else if (C('hs_stay') === 'wander') L.push(nar('（後來，劍士還是常常出門。可是每到祭典那天，他一定會回來——帶著各地的糖，和一大堆故事。）'));
      if (C('xs_3') === 'true') L.push(say('xue', '那天你說的真心話，我到現在都記得喔。'));
      if (F().xs4) L.push(nar(fest() ? '（每年夏天，兩岸城的夜市開張那天，橋上都會有兩個人，一個撈不到金魚，一個在旁邊笑。）' : '（每年夏天，神社的參道上都會掛滿紙燈籠。那是小雪辦的祭典。）'));
      return L; }; }
})();
