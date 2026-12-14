/* ============================================================
 * 檔名    : 175_ch12.js
 * Version : r3.753.0  (2026-12-14)　權太下落依案情分三種（說真話／補登出獄／死在牢裡），第十二卷火玉兩種結局台詞跟著變
 * 舊版    : r3.713.0  (2026-12-12)　報告收尾：開場先提失蹤、田埂、狐嫁停頓、筆跡伏筆、立約殿與尾聲精簡、城戰喘息、心結兩套門檻、外傳接回主線、守島碑、旅途日誌、雪與道滿等重逢後才在場
 * 舊版    : r3.712.0  (2026-12-12)　劇情加戲：夢的回聲、案卷補救、鬼宴開場、立約殿小雪先走、夥伴小動作、復興親手掛牌點燈
 * 舊版    : r3.710.0  (2026-12-12)　劇情加戲：立約殿開場、分擔失敗依缺口、飯桌小動作、紙閣戶冊、刀鍔、小太數數、谷底封印絲
 * 舊版    : r3.709.0  (2026-12-12)　劇情修正：第9章救援只算可操作時間、小太稱呼、第一卷改寫、無名線刻名浮現小雪半身像、終卷與第十二卷玉數依實際、雷原改道／紙閣燒閣的後日、第5章扣好感改到讓權太頂罪
 * 舊版    : r3.306.4  (2026-12-01)　台詞改用人物編號（第五批：第 12 章對話陣列）
 * 舊版    : r3.306.2  (2026-12-01)　台詞改用人物編號（第三批）
 * 內容    : ・立約殿：由來段之後，守住玉的看守者一個個趕來助陣（台詞依各章抉擇不同）；被奪的那章，那個方向沒有人來。
 *           ・打完道摩：分沒被吞掉／被寶珠吞掉兩種。沒被吞掉＝道摩把奪走的玉全部交出來（算追回，交給小雪保管）。
 *           ・最終抉擇三個選項加長（夥伴反應、代價說清楚）。
 *           ・結局：選「打碎寶珠」改成專屬結局；選「一起守」但條件不夠時補兩句；守住的玉，各地看守者各說一句收尾；沒守住的玉，那個地方一句旁白。
 * 依賴    : 53_quest、104_side（最終抉擇、c12_end）、155_heroxue、173_jewels（G.JW）、154_doma（domaMajinEnd）、26_boss（onEnd）。
 * ============================================================ */
(function () {
  'use strict';
  const Q = G.QST, F = () => G.SAVE.data.flags; if (!Q) return;
  /* r3.753.0：權太的下落只看案情——說真話＝一直在灶前；頂罪但案卷補登過＝出獄回炭里；頂罪沒補登＝死在牢裡。玉只決定灶火旺不旺 */
  const GON = () => Q.choice && Q.choice('c5_truth') === 'truth' ? 'free' : Q.isDone && Q.isDone('c6_s_record') ? 'out' : 'dead';
  const C = k => (Q.choice ? Q.choice(k) : null), say = (who, text) => ({ who, text }), nar = t => say('', t);
  const inP = id => { const P = G.PARTY; const L = P && P.slots ? P.slots() : []; return (L || []).includes(id); };
  const J = () => G.JW, st = c => (J() ? J().state(c) : 'safe'), rec = c => !!(J() && J().get(c) && J().get(c).rec);
  const T = A => A.filter(l => l && (!l[2] || (typeof l[2] === 'function' ? l[2]() : inP(l[2])))).map(l => say(l[0], l[1]));
  /* ---------- C. 看守者助陣（立約殿門前） ---------- */
  function assist() { const L = [['', '（立約殿外，傳來一陣熟悉的聲音。）']]; let n = 0; const E = {}; const k = (c, kept, back, lost) => { const s = st(c); if (s === 'safe' || s === 'given') { n++; E[c] = { c, t: rec(c) ? 'back' : 'kept', L: rec(c) ? back : kept }; } else E[c] = { c, t: 'lost', L: lost }; };   /* r3.713.0：先收集，最後只演三段 */
    k(1, [['kamaitachi|鎌鼬長兄', '人類。我們說過，欠你一陣風。今天來還。']], [['kamaitachi|鎌鼬長兄', '人類。我們說過，欠你一陣風。今天來還。'], ['鎌鼬三弟', '風玉也想來！它在袋子裡一直轉！']], [['', '（杉影山的方向，沒有風吹來。）']]);
    k(2, C('c2_stone') === 'kappa' ? [['kappa_general', '封印石你交給了河童。這一仗，河童全族都在！']] : [['kappa_general', '河童來了！……雖然那天的石頭，你交錯了人。']], [['kappa_general', '水玉是你搶回來的。那天的事，我不提了。河童全族，都在！']], [['', '（共岸的河，今天很安靜。河童沒有來。）']]);
    k(3, [['kyubi', '那天你沒被符騙。今天，妾身也不會讓他騙你。']], [['kyubi', '狐火玉是你搶回來的。狐族的燈，今天為你點。']], [['', '（狐族的燈，今天沒有亮。）']]);
    k(4, C('c4_well') === 'seal' ? [['', '（遠方傳來一聲雷——雷獸來了。牠身後，跟著一群拿著工具的人。）'], ['礦場的工人', '礦場關了以後，我們在城裡找到了工作。今天，換我們來搬石頭！']] : [['', '（遠方傳來一聲雷——雷獸來了。）']],
      [['', '（雷獸低吼一聲，雷光繞著立約殿轉了一圈。）'], ['hayate', '雷獸大人說：玉是你搶回來的，牠記著！', 'hayate']], [['', '（雷原的方向，沒有任何聲音。）']]);
    k(5, GON() === 'dead' ? [['溫羅', '炭里的灶，今天鬼族來添柴。……守爐人那個位子，誰都不坐。']] : [['溫羅', '守爐人回家了。鬼族的火，今天替你們燒。']], [['溫羅', '火玉是你搶回來的。……炭里的人，都在等你回去。']], [['', GON() === 'dead' ? '（炭里的方向，沒有火光。灶前那個位子，一直空著。）' : GON() === 'out' ? '（炭里的方向，沒有火光。守爐人出獄那天，灶已經冷了。）' : '（炭里的方向，沒有火光。守爐人守著冷掉的灶，不肯走。）'], ['ibaraki|茨木童子', '……鬼族沒有來。不是因為怕。', 'ibaraki']]);
    k(6, [['susanoo', '說過真話的人，八岐吞不下。我也是。今天，我的劍借你。']], [['susanoo', '約玉回來了。這次，你沒有說謊。今天，我的劍借你。']], [['', '（雲上的試煉場，一片沉默。）']]);
    k(7, [['osakabe', '城裡每個人的名字，妾身都記著。今天，也記你們的。']], [['osakabe', '言玉回來了。紙閣的書，妾身會一本一本念給大家聽。……等你們回來。']], [['', '（古都的方向，紙燈一盞也沒亮。）']]);
    k(8, [['shuten', '酒還沒喝完，你不准死。']], [['shuten', '哈！鬼玉都搶得回來，大禍津日算什麼！']], C('c8_feast') === 'raid' ? [['', '（鬼族的山，沒有人下來。）'], ['ibaraki|茨木童子', '酒吞大人沒有來。……我一個人來。', 'ibaraki']] : [['', '（鬼族的山，沒有人下來。）']]);
    k(9, C('c9_spider') === 'spare' ? [['yatsuo', '孩子們織的繩，我綁在你們的刀柄上了。斷不了的。']] : [['yatsuo', '絲玉在你們手上。全國的絲，都在拉著你們。'], ['magoroku|巡檢孫六', '蛛窟清乾淨了。人類這邊，我帶兵！']],
      [['yatsuo', '絲玉回來了。……全國的絲，都在拉著你們。']], [['', '（蛛窟的絲，在風裡一根一根斷掉。）']]);
    k(10, st(10) === 'given' ? [['watatsumi', '潮玉在我這裡，很安全。今天，我把潮水借給你們。']] : [['watatsumi', '你拒絕了我。……所以，我來了。'], ['shion', '海神大人！', 'shion']], [['watatsumi', '潮玉回來了。這一次，我站在你們這邊。']], [['', '（海的方向，潮水退得好遠。）']]);
    k(11, [['izanami', '（光中傳來女神的聲音）魂玉裡的每一個人，都在替你們加油。']], [['izanami', '（光中傳來女神的聲音）魂玉回來了。……我也還記得你們。']], [['', '（黃泉的方向，一片漆黑。）']]);
    { const all = Object.values(E), pick = [], add = e => { if (e && !pick.includes(e)) pick.push(e); };
      add(E[1]);   /* 最早：杉影山（小太的地方） */
      const lost = all.filter(e => e.t === 'lost' && e.c > 1); add(lost.find(e => e.L.length > 1) || lost[lost.length - 1]);   /* 最痛的一次失去：有人替缺席開口的那處，否則最近的一處 */
      const help = all.filter(e => e.t !== 'lost' && e.c > 1); add(help.find(e => e.t === 'back') || help.find(e => e.L.length > 1) || help[help.length - 1]);   /* 最意外的援手：追回的那顆，否則帶著別人來的 */
      pick.sort((a, b) => a.c - b.c); for (const e of pick) { L.push(...e.L); if (e.c === 1 && e.t !== 'lost') L.push(['kota', '蒼真哥哥！我跟著鎌鼬哥哥們來的！……娘說，我只能站最後面。']); }
      if (all.length > pick.length) L.push(['', '（其他地方的人，也一個一個到了。誰來了、誰沒來，文也都記在書裡。）']); }
    if (C('c3_bride') === 'follow') L.push(['kuzuha', '那張符……我帶來了。「器棲山社。星散十二」，是他自己寫的字。讓他自己看。', 'kuzuha']);
    L.push(n >= 7 ? ['shiro', '來了 ' + n + ' 個。……三百年來，第一次有這麼多人站在守珠者這邊。'] : n >= 4 ? ['shiro', '來了 ' + n + ' 個。不多，可是每一個都是自己願意來的。'] : ['shiro', '來的不多。……可是有來的，每一個都是真心的。']);
    L.push(['xue', '……大家都來了。我不是一個人。']); return T(L); }
  /* ---------- D. 打完道摩 ---------- */
  function domaAfter() { const maj = !!F().domaMajinEnd, n = Math.max(0, F().jwDomaBack || 0);
    if (!maj) return T([['', '（道摩跪在地上，黑氣從他身上一點一點散開。）'], ['doma', '……你們打贏了。'],
      n ? ['', '（他攤開手。' + n + ' 顆發光的玉從掌心滾到地上——是他這一路奪走的玉。）'] : null, n ? ['doma', '拿去吧。我一個人承擔不起……你們，分著承擔。'] : ['doma', '我手上的玉不多。……原來你們，一直守得住。'],
      n ? ['shiro', '（把玉一顆一顆叼回來）……這些，都要還給牠們。'] : null, ['xue', '道摩……不，道滿。'], ['doma', '……好久沒人這樣叫我了。'],
      ['soma', '三百年前那晚的事，白丸都說了。我們記著。'], ['doma', '……雪。'], ['', '（這一次，他說出這個名字的時候，沒有發怒。）'], ['doma', '她要是看到今天，大概會笑我笨吧。'],
      ['xue', '（攤開文也抄的古約）「十二分而十二守。」……你那一顆，也算一份。'], ['doma', '……三百年，我一直以為只有我記得她。'], ['shiro', '還有我。'],
      ['', '（道摩按住胸口，取出一顆淡金色的玉。祭壇第十二格，第一次亮了。）'], ['doma', '命玉。……交給你們了。不，我也守一份。'],
      ['hayate', '……師父說過，放棄了的好人最可怕。可是他，最後沒有放棄。', 'hayate']].filter(Boolean));
    return T([['', '（道摩身上的玉一顆一顆裂開，發出刺耳的聲音。）'], ['doma', '我……是誰……？寶珠……在叫我……'], ['xue', '道滿！你是道滿！三百年前，陪著雪的那個陰陽師！'],
      ['', '（道摩停了一下。黑氣裡，露出一雙很疲倦的眼睛。）'], ['doma', '……道滿。對……我叫道滿。'], ['doma', '我把玉吞得太多了。……原來被忘記，是這種感覺。'],
      ['shiro', '我們記得你。這一次，換我們記。'], ['xue', '道滿。……你的名字，我們記著。'], ['', '（道摩的身影散成黑煙。裂開的玉落在地上，再也沒有光。）'], ['kuzuha', '……被奪走的玉，碎在他身上了。', 'kuzuha']]); }
  /* 沒被吞掉：道摩交出奪走的玉（打完就算，讓最終抉擇看得到） */
  if (G.BOSS) { const oe0 = G.BOSS.onEnd; G.BOSS.onEnd = function (enc) { if (oe0) oe0.apply(this, arguments);
      try { if (enc && enc.id === 'doma' && G.SC.id === 'W_R12_04' && !enc.majin) { F().domaGave = 1; G.SAVE.markDirty(); }   /* r3.282.0：未魔化＝道摩交出命玉（祭壇第 12 格） */
      if (enc && enc.id === 'doma' && G.SC.id === 'W_R12_04' && !enc.majin && J() && !F().jwDomaBack) { let n = 0; for (let c = 1; c <= 11; c++) { const s = J().get(c); if (s && s.s === 'stolen' && !s.rec) { s.rec = 'doma'; s.ret = 2; n++; } } F().jwDomaBack = n || -1; G.SAVE.markDirty(); } } catch (e) { console.warn('ch12 doma', e); } }; }
  /* ---------- r3.710.0：立約殿開場（依第 10 章海邊的選擇）＋還缺哪些玉 ---------- */
  const JPL = { 1: '杉影山', 2: '共岸', 3: '狐社', 4: '雷原', 5: '炭里', 6: '雲上', 7: '古都', 8: '鬼族之山', 9: '織殿', 10: '漁港', 11: '黃泉之門' };
  function opening() { const ask = C('c10_xue') === 'ask', miss = [], walk = ['', '（小雪先一步走向看守者們。蒼真留在原地，等她開口。）']; for (let c = 1; c <= 11; c++) if (st(c) === 'stolen' && !rec(c)) miss.push(JPL[c]);
    const L = ask ? [walk, ['xue', '上次你肯等我說完。這次，換我先問你。']] : [walk, ['soma', '我……'], ['', '（蒼真停了下來。）'], ['soma', '上次在海邊，我答得太快了。妳說。']];
    L.push(['xue', '我想回家。可我也怕，明天早上有人來敲門，說他替我接了那一份，現在手也看不見了。'], ['soma', '那就先問清楚。誰怕了，誰就能說停。']);
    if (miss.length) L.push(['xue', '還缺' + miss.join('、') + '的那一份。……現在能選的，就是這幾條路。']);
    return T(L); }
  /* ---------- E. 最終抉擇 ---------- */
  const OPT = {
    share: [['soma', '寶珠的重量，不要再放在一個人身上。'], ['soma', '守住的玉，一顆交給一個願意的人。人、妖、神，大家一起分擔。'], ['xue', '……這樣，我就不會被吞掉了嗎？'],
      ['shiro', '分給越多人，每個人承擔的就越輕。伊邪那美在黃泉說的，就是這個。'], ['shion', '我也要拿一份。海那邊的，我替妳承擔。', 'shion'], ['kuzuha', '狐族那份，我來拿。九尾大人會罵我搶功勞。', 'kuzuha'],
      ['hayate', '天狗也要！我飛得快，扛著也能跑！', 'hayate'], ['ibaraki|茨木童子', '鬼族那份算我的。別讓人說鬼只會搶。', 'ibaraki'], ['xue', '那就要大家都來才行。……我去叫他們。']],
    seal: [['soma', '……小雪，拜託妳了。'], ['xue', '嗯。這樣，大家都不用痛了。'], ['shiro', '不行！妳知道守珠者最後會怎樣——會被所有人忘記！'],
      ['xue', '我知道。所以白丸，你要記得我。你最會記了。'], ['shion', '小雪……我每天唱歌給妳聽，讓妳記得自己的名字。', 'shion'], ['kuzuha', '……我不答應。可是，這是她自己的決定。', 'kuzuha'],
      ['xue', '（她笑了一下，有點寂寞）蒼真。……最後再叫我一次名字，好不好？'], ['soma', '小雪。'], ['xue', '嗯。我記住了。']],
    break: [['soma', '這種東西，不該存在。每過幾百年，就要一個人被吞掉、被所有人忘記——我不要。'], ['xue', '打碎它，封印也會跟著碎。大禍津日的力量會散開，不會消失。你確定嗎？'], ['soma', '……確定。'],
      ['shiro', '散開的力量，過幾十年又會在某個地方聚起來，變成新的災禍。到時候，已經沒有寶珠可以把它封住。'], ['shiro', '可是……至少不會再有人被忘記。'],
      ['kuzuha', '要打碎，就讓我們這些妖怪記著它散去了哪裡。', 'kuzuha'], ['hayate', '散到天上的，我去盯著！', 'hayate'], ['xue', '……你確定嗎？我再問一次。'],
      ['soma', '確定。等它回來的那天，那時候的人會想辦法。我們留下的，是「不必有人被忘記」。'], ['xue', '好。那我們一起打碎它。']] };
  /* ---------- A＋B. 結局 ---------- */
  /* 後來的各地：守住（或追回、獻出）的玉＝一小段那裡的日常；沒守住＝那裡留下的缺口 */
  const KEPT = {
    1: [['', '（杉影山。竹林裡的風，終於學會在傍晚停下來。）'], ['kota', '鎌鼬哥哥！今天的飯糰，有梅子的！'], ['kamaitachi|鎌鼬長兄', '……三弟，別搶。人類的孩子先吃。'], ['', '（阿松站在村口，看著孩子和鼬鼠在竹林邊追來追去，笑著搖了搖頭。）']],
    2: [['', '（共岸。新修好的橋上，東村和西村的人一起扛著稻子走過。）'], ['kappa_general', '喂！那邊的人類，來比一場相撲！'], ['gohei', '……好，今天就比一場。輸的人，請大家吃黃瓜。']],
    3: [['', '（月下的稻田。狐嫁的燈籠，一盞接一盞亮了起來。）'], ['kyubi', '今年的新娘，是真的。妾身親自看過了。'], ['kuzuha', '九尾大人，這次的燈，讓我來點。']],
    4: [['', '（雷原。礦場關了，草長了回來。雷獸趴在崖邊，曬著太陽睡午覺。）'], ['heihachi', '雷獸大人，今天不打雷吧？我家的衣服還晾著。'], ['', '（雷獸的尾巴劈啪響了一聲，像是在說：知道了。）']],
    5: [['', '（炭里。共灶重新點起了火，長屋的煙囪一根一根冒出白煙。）'], ['守爐人權太', '（把一碗熱湯遞給溫羅）……鬼族的。這碗，算我請。'], ['溫羅', '……人類的湯，太淡了。'], ['', '（他還是一口一口喝完了。）']],
    6: [['', '（雲上的試煉場。八岐睡得很沉，須佐之男坐在牠旁邊磨劍。）'], ['susanoo', '古約的結，我每天都檢查一次。……三百年前沒做到的事，這次做到了。']],
    7: [['', '（古都。紙閣的書一本一本搬了出來，放在長屋的簷下，誰都可以翻。）'], ['osakabe', '這本，寫的是你們這一路的事。文也寫的。'], ['fumiya', '還沒寫完。……我還要寫很多很多名字。'], ['', '（一個小女孩自己翻到那本戶冊，指著河東第一戶。）'], ['小女孩', '這個字，我娘說你們寫錯了。']],
    8: [['', '（鬼族的山上，宴席又擺開了。這一次，人類和鬼坐在同一張桌子邊。）'], ['shuten', '人類！上次說好要回來喝完的那一杯，還欠著！'], ['ibaraki|茨木童子', '……大人，他會來的。他說話算話。']],
    9: [['', '（織殿。窗口飄出織娘們的歌聲，一根一根的絲，又接上了。）'], ['yatsuo', '這一匹布，要送去神社。給小雪做新的巫女服。']],
    10: [['', '（漁港。三種潮汐，又回到了它們的時辰。）'], ['watatsumi', '潮汐祭的時候，那位小巫女——小雪，會來看吧？'], ['shion', '一定會！我也要唱歌！']],
    11: [['', '（黃泉的門口。迷路的魂，一個一個找到了回家的路。）'], ['izanami', '（光中傳來聲音）被記得的人，就不會消失。……謝謝你們，記得她。']] };
  /* r3.709.0：同一顆玉守住，但當地當初的抉擇不同 → 後來的樣子也不同（改道追回雷玉、燒掉紙閣保住言玉） */
  const KEPT_ALT = {
    4: [['', '（雷原。改道的雷脈繞過山後，礦場照常開工，工人的號子和雷聲輪流響。）'], ['heihachi', '雷獸大人，今天往那邊打，別往這邊——我家的衣服還晾著。'], ['', '（雷獸的尾巴劈啪響了一聲。山後的天空，亮了一下。）']],
    7: [['', '（古都。燒掉的紙閣原地，搭起了一間小屋。屋簷下擺著一張空桌。）'], ['fumiya', '有誰還記得河東第一戶？'], ['', '（一位老婦人把椅子拉過來。）'], ['老婦人', '你寫。我慢慢講。']] };
  const KEPT5D = [['', '（炭里。共灶重新點起了火，長屋的煙囪一根一根冒出白煙。）'], ['冬乃', '（把一碗熱湯遞給溫羅）……權太以前，都是這樣請你們的。'], ['溫羅', '……人類的湯，太淡了。'], ['', '（他還是一口一口喝完了。）']];
  const keptOf = c => c === 5 && GON() === 'dead' ? KEPT5D : (c === 4 && C('c4_well') === 'divert') || (c === 7 && C('c7_paper') === 'burn') ? KEPT_ALT[c] : KEPT[c];
  const GIVEN10 = [['', '（漁港。潮玉沉在海底，綿津見守著它。）'], ['watatsumi', '潮玉在海裡，很安全。……替我跟那位小巫女說，海會記得她。']];
  const LOST = { 1: '（杉影山的風，偶爾還是會亂吹。小太說，鎌鼬哥哥們有時候會一整晚看著天空，像在等什麼。）', 2: '（共岸的河，有時候會突然倒流。河童大將每到那天，就一個人坐在河底，不跟任何人說話。）',
    3: '（狐族的燈，再也點不到以前那麼亮。迎親的隊伍走到一半，常常有人回頭看——怕新娘又被換掉。）', 4: '（雷原的夜裡，還是會無緣無故打雷。雷獸再也不睡在崖邊了。）',
    5: '（炭里的共灶，要比以前多添一倍的柴才燒得起來。守爐人每天天亮前就去添柴，從來不說話。）', 6: '（雲上的古約，又鬆了一個結。須佐之男每天磨劍，磨得比以前更久。）',
    7: '（古都舊冊上的名字，一年比一年淡。長壁姬每天都抄一遍，可是總有幾個，抄著抄著就想不起來了。）', 8: '（鬼族的山上，偶爾還是會傳來吵架聲。宴席再也沒有擺開過。）',
    9: '（各地的封印絲，有幾根再也接不起來。八絃一直在織，可是斷掉的地方，總是空著一塊。）', 10: '（海邊的潮水，有時候會亂了時辰。漁夫們出海前，都要先看很久的天。）',
    11: '（黃泉的門口，迷路的魂還是比以前多。有時候夜裡，神社後山會聽見有人在哭。）' };
  Object.defineProperty(LOST, 5, { get: () => GON() === 'dead' ? '（炭里的共灶，要比以前多添一倍的柴才燒得起來。添柴的人換過好幾個，灶前有一個位子，一直空著。）' : '（炭里的共灶，要比以前多添一倍的柴才燒得起來。守爐人每天天亮前就去添柴，從來不說話。）', configurable: true });   /* r3.753.0 */
  const BREAK = [['', '（寶珠碎了。碎成好多好多光點，飛向天空，飛向河、山、海。）'], ['', '（大禍津日的身體也跟著散開，化成黑色的灰，混進了風裡。）'], ['xue', '……我不用再守了。我的手，是我自己的了。'],
    ['soma', '嗯。妳是小雪，不是守珠者了。'], ['', '（可是天上下起了大雨。各地的玉，一顆一顆失去了光。）'], ['shiro', '大禍津日沒有死。它的力量散進了風、河、火裡。'],
    ['shiro', '過幾十年，那些散掉的力量會在某個地方慢慢聚起來，變成新的災禍。到那時候，已經沒有寶珠可以把它封起來了。'], ['xue', '那時候的人……會怎麼辦？'],
    ['soma', '會像我們一樣，想辦法。只是這一次，不會有人被忘記。'], ['shiro', '……沒有人被忘記。可是下一次大禍津日回來，誰也不知道擋不擋得住。'],
    ['', '（雨下了七天七夜。第八天早上，神社的屋簷終於不再滴水。）'], ['xue', '蒼真。我們回家吧。……雨停了，也要記得今天。'], ['', '—— 結局・雨停之後 ——']];
  /* r3.710.0：分擔失敗依缺口演（羈絆／信任／心結；多項不足只演差最多的一項） */
  const WITHDRAW = { c2_stone: ['east', '河童'], c5_truth: ['silence', '炭里的鬼族'], c8_feast: ['raid', '鬼族'], c9_spider: ['purge', '蛛族'], c10_tide: ['offer', '海'] };
  function shareFail() { const QQ = G.QST, bond = QQ.bond ? QQ.bond() : 0, xue = QQ.xue ? QQ.xue() : 0, heart = ['c9_s_hayate', 'c10_s_shion'].filter(id => QQ.isDone(id)).length + (C('c6_confess') === 'confess' ? 1 : 0);
    const gap = [['bond', (2 - bond) / 2], ['trust', (6 - xue) / 6], ['heart', (2 - heart) / 2]].filter(g => g[1] > 0).sort((a, b) => b[1] - a[1]), k = gap.length ? gap[0][0] : 'bond';
    if (k === 'bond') { let who = '有幾個地方'; for (const key in WITHDRAW) if (C(key) === WITHDRAW[key][0]) { who = WITHDRAW[key][1]; break; } return [['', '（' + who + '的位置，空著。那一份光落下來，沒有人接。）'], ['', '（寶珠的重量，大半又落回小雪身上。）']]; }
    if (k === 'trust') return [['', '（光一份一份分出去。最重的那一份，小雪早就留給了自己。）'], ['xue', '你每次看我手一抖，就叫我退後。我就沒敢跟你說，這次有多重。']];
    return [['', '（有人喊了一聲「我替你去」——交接斷了。大家還在爭誰該去，小雪先伸手，接住了落下的光。）']]; }
  function ending(L) { const fin = C('c12_final'), end = F().ending, isT = l => l && typeof l.text === 'string' && l.text.indexOf('—— ') === 0;
    let out = L.slice();
    if (fin === 'break') { const ti = out.findIndex(isT); out = T(BREAK).concat(ti >= 0 ? out.slice(ti + 1) : []); }   /* 打碎寶珠：換成專屬結局，保留後面的後日談 */
    else if (fin === 'share' && end === 'storm') out = T([['', '（願意一起分擔的人，還是太少了。道摩吞下的玉太多，寶珠的重量全壓了回來。）']]).concat(out);
    else if (fin === 'share' && end === 'nameless') out = T(shareFail().concat([['xue', '大家都拿了一點……只是，我拿得比較多。']])).concat(out);
    if (end === 'true') out = out.filter(l => !(l && ['狐族長者', '河童長者', '天狗長者'].includes(G.WN ? G.WN(l) : l.who)));   /* 三位長者的收尾，改成各地看守者 */
    F().endBreak = fin === 'break' ? 1 : 0;   /* 給結局圖與神社後日談用 */
    const nm = end === 'nameless', fix = A => nm ? A.map(l => [l[0], l[1].replace(/那位小巫女——小雪/g, '神社的那位巫女').replace(/給小雪/g, '給神社的那位巫女').replace('被記得的人，就不會消失。……謝謝你們，記得她。', '名字被忘了，人也還在。……只要神社的燈還亮著，她就在。'), l[2]]) : A;   /* 無名結局：大家已經叫不出她的名字 */
    /* r3.243.0：演出順序＝高台上的對話 →（畫面暗下、標出地名）各地後來 → 蒼真與小雪的後來 → 全黑 → 結局圖 */
    const act = fn => ({ do: fn }), ti = out.findIndex(isT), main = ti >= 0 ? out.slice(0, ti) : out, tail = ti >= 0 ? out.slice(ti + 1) : [];
    const PLACE = { 1: '杉影山', 2: '共岸', 3: '月下稻田', 4: '雷原', 5: '炭里', 6: '雲上試煉場', 7: '古都', 8: '鬼族之山', 9: '織殿', 10: '漁港', 11: '黃泉之門' };
    const add = [act(() => OV.set(1, '')), nar(end === 'true' ? '（幾個月後——）' : '（後來——）')];
    const EP = [];
    for (let c = 1; c <= 11; c++) { const s = st(c); let L2 = null;
      if ((s === 'safe' || s === 'given') && (end === 'true' || nm) && fin !== 'break') L2 = T(fix(c === 10 && s === 'given' ? GIVEN10 : keptOf(c))); else if (s === 'stolen') L2 = [nar(LOST[c])].concat(c === 7 && C('c7_paper') === 'seal' ? [nar('（翻到河東第一戶那一頁，她停了筆。那一格，空著。）')] : []);
      if (L2 && L2.length) EP.push({ c, lost: s === 'stolen', L: L2 }); }
    { const keep = new Set([1, 7]), lost = EP.filter(e => e.lost && !keep.has(e.c)), kept = EP.filter(e => !e.lost && !keep.has(e.c));   /* r3.713.0：尾聲只演 4 處（杉影山、古都、最近的一處缺口、最近的一處日常），其餘進文也的書 */
      if (lost.length) keep.add(lost[lost.length - 1].c); if (kept.length) keep.add(kept[kept.length - 1].c);
      for (const e of EP) if (keep.has(e.c)) add.push(act(() => OV.set(1, PLACE[e.c])), ...e.L);
      if (EP.some(e => !keep.has(e.c))) add.push(act(() => OV.set(1, '')), nar('（其他地方後來的樣子，文也一頁一頁寫進了《神諭之地記》。）')); }
    if (tail.length) add.push(act(() => OV.set(1, end === 'storm' && fin !== 'break' ? '神社' : '神社')), ...tail);
    add.push(act(() => OV.set(1, '')));   /* 最後全黑，接結局圖 */
    const clr = act(() => { for (const e of G.E) if (e.st !== 'dead') { e.hp = 0; e.st = 'dead'; } G.PROJ = []; G.FIELDS = []; G.ZONES = []; });   /* r3.267.0：終擊後先收掉殘敵與彈幕 */
    return [clr].concat(AFTER(end, fin), main, add); }
  /* 大禍津日倒下的那一刻（對話前先給一點空白） */
  function AFTER(end, fin) { return T([['', '（大禍津日的身體裂開了。黑色的天空，一片一片剝落下來。）'], ['', '（風停了。四周安靜得，連自己的心跳都聽得見。）'], ['shiro', '……結束了。'], ['soma', '小雪？'], ['xue', '……我在。']]); }
  /* 畫面暗幕＋地名（畫在對話框底下） */
  const OV = { a: 0, to: 0, label: '', la: 0, set(to, label) { this.to = to; if (label !== this.label) { this.label = label; this.la = 0; } } };
  (function hookDraw() { if (!G.DLG || !G.DLG.draw) return setTimeout(hookDraw, 100); const d0 = G.DLG.draw.bind(G.DLG);
    G.DLG.draw = function () { if (OV.to > 0 || OV.a > 0) { OV.a += (OV.to - OV.a) * 0.06; if (Math.abs(OV.to - OV.a) < 0.01) OV.a = OV.to; const c = G.ctx; c.save(); c.fillStyle = 'rgba(8,6,10,' + OV.a.toFixed(3) + ')'; c.fillRect(0, 0, G.LW, G.LH);
        if (OV.label) { OV.la = Math.min(1, OV.la + 0.03); c.globalAlpha = OV.la; G.txt('— ' + OV.label + ' —', G.LW / 2, G.LH * 0.24, 22, '#e8d6a8', 'center', G.FONT_S, 900); } c.restore(); }
      return d0.apply(this, arguments); }; })();
  (function hookUi() { if (!G.UI || !G.UI.draw) return setTimeout(hookUi, 100); const u0 = G.UI.draw.bind(G.UI);   /* 對話剛結束、還沒切到結局圖的那一下，也保持全黑 */
    G.UI.draw = function () { const r = u0.apply(this, arguments); if (OV.a > 0.01 && !(G.DLG && G.DLG.active && G.DLG.active())) { const c = G.ctx; c.save(); c.fillStyle = 'rgba(8,6,10,' + OV.a.toFixed(3) + ')'; c.fillRect(0, 0, G.LW, G.LH); c.restore(); } return r; }; })();
  /* 回到遊戲（結局圖播完）時清掉暗幕 */
  (function hookEnter() { if (!G.STORY || !G.STORY.onEnter) return setTimeout(hookEnter, 100); const en0 = G.STORY.onEnter.bind(G.STORY);
    G.STORY.onEnter = function (id) { OV.a = OV.to = 0; OV.label = ''; const r = en0.apply(this, arguments); try { postShrine(id); } catch (e) { console.warn('ch12 shrine', e); } return r; }; })();
  /* 名單播完回到神社：直接播後日談（不用再去後山找小雪）；暴雨結局小雪不在神社 */
  function postShrine(id) { const f = F(); if (id !== 'hub_shrine' || !f.gameClear) return;
    if (f.ending === 'storm' && !f.endBreak) G.STORY.later(25, () => { G.NPC = G.NPC.filter(n => n.name !== '小雪'); });
    if (f.ending === 'nameless') for (const t of [25, 90, 200]) G.STORY.later(t, () => { for (const n of G.NPC) if (n.name === '小雪') n.name = '神社的巫女'; });   /* r3.710.0：無名結局：互動提示叫不出名字 */
    if (f.xe_12) return; const T2 = G.TEXT, sl = T2 && T2.slots && T2.slots['xue_end:ch12']; if (!sl) return; f.xe_12 = 1; G.SAVE.markDirty();   /* 先記下，避免後山再跳「封印檢查」 */
    const go = k => { if (G.SC.id !== 'hub_shrine') { f.xe_12 = 0; return; } if (G.DLG.list) { if (k < 200) G.STORY.later(30, () => go(k + 1)); return; } G.DLG.start(T2.pick(sl.lines)); };   /* 有別的對話先等它播完 */
    G.STORY.later(110, () => go(0)); }
  /* ---------- 掛上去（等 104／155／173 都包好） ---------- */
  (function hook(n) { n = n || 0; const m4 = Q.by && Q.by.c12_m4, m5 = Q.by && Q.by.c12_m5, ed = Q.by && Q.by.c12_end;
    const ready = m4 && m4.steps[0]._jw && m5 && m5._final && ed && ed._final && ed._jw; if (!ready) { if (n < 600) setTimeout(() => hook(n + 1), 150); return; }
    const s4 = m4.steps[0]; if (!s4._c12) { s4._c12 = 1; const l0 = s4.lines; s4.lines = function () { const L = (typeof l0 === 'function' ? l0.apply(this, arguments) : l0 || []).slice(), i = L.findIndex(l => l && l.text === '走吧。他在等。'); L.splice(i >= 0 ? i + 1 : 0, 0, ...assist()); return L; }; }
    const ch = m5.steps.find(s => s.key === 'c12_final'); if (ch && !ch._c12) { ch._c12 = 1; const l0 = ch.lines; ch.lines = function () { return domaAfter().concat(opening(), typeof l0 === 'function' ? l0.apply(this, arguments) : l0 || []); };
      for (const o of ch.opts) if (OPT[o.v]) o.lines = () => T(OPT[o.v]); }
    const se = ed.steps[0]; if (!se._c12) { se._c12 = 1; const l0 = se.lines; se.lines = function () { return ending(typeof l0 === 'function' ? l0.apply(this, arguments) : l0 || []); }; } })();
  /* ---------- 結局後回神社（a/text 的 xue_end:ch12）：打碎寶珠另寫一段；道摩後來的下落 ---------- */
  const SHRINE_BREAK = [['', '（雨停了。神社的屋簷還在滴水，小雪坐在簷下，把腳伸進陽光裡。）'], ['xue', '蒼真，你看。我的手，曬得到太陽。'], ['soma', '妳說回來後，要坐著把一頓飯吃完。飯煮好了。'],
    ['xue', '嗯。……今天，我不用去看封印了。以後也不用了。'], ['soma', '封印沒了。大禍津日的力量，散在各地。'], ['xue', '我知道。所以我想去各地走走——看看那些力量散去了哪裡，一個一個記下來。'],
    ['xue', '等它哪天又聚起來，至少有人知道它在哪裡，不會像三百年前那樣，什麼都來不及。'], ['shiro', '……我陪妳去。這次，我不守門了。', 'shiro'], ['kuzuha', '狐族會幫妳看著。妖怪活得久，記得住。', 'kuzuha'],
    ['hayate', '散到天上的，我來找！', 'hayate'], ['shion', '海裡的我來聽。浪會告訴我。', 'shion'], ['ibaraki|茨木童子', '鬼族那邊我去問。……別想丟下我。', 'ibaraki'], ['soma', '那就一起去。……先吃飯。'],
    ['', '（雨後的遠山上，一道淡淡的黑光閃了一下，又沉了下去。小雪看見了，沒有放下碗。）'], ['CHOICE', '把地圖推到桌邊']];
  (function hookShrine(n) { n = n || 0; const Tx = G.TEXT, sl = Tx && Tx.slots && Tx.slots['xue_end:ch12']; if (!sl) { if (n < 600) setTimeout(() => hookShrine(n + 1), 200); return; } if (sl._c12) return; sl._c12 = 1;
    for (const l of sl.lines) if (l.cond && l.cond.ending === 'storm' && !l.cond.flag) l.cond.noflag = 'endBreak';   /* 原本的暴雨後日談（小雪沒回來）不用在打碎寶珠 */
    const ins = SHRINE_BREAK.map(l => l[0] === 'CHOICE' ? { choice: [{ label: l[1], then: [say('', '（蒼真把攤開的地圖推到桌邊。）'), say('xue', '吃完再走。')] }], cond: { ending: 'storm', flag: 'endBreak' } } : ({ who: l[0], text: l[1], cond: l[2] ? { ending: 'storm', flag: 'endBreak', party: l[2] } : { ending: 'storm', flag: 'endBreak' } }));
    /* r3.710.0：飯桌的小動作（第三條路：端碗；暴雨歸來：擺碗筷） */
    const iT = sl.lines.findIndex(l => l.cond && l.cond.ending === 'true' && /碗也不用妳替我端/.test(l.text || ''));
    if (iT >= 0) sl.lines.splice(iT + 1, 0, { choice: [{ label: '伸手替她端碗', then: [say('', '（蒼真伸手要端碗。小雪先把自己的碗拿走了。）'), say('xue', '你端你自己的。今天我餓了。')] }], cond: { ending: 'true' } });
    const iS = sl.lines.findIndex(l => l.cond && l.cond.ending === 'storm' && /另一副碗筷放好/.test(l.text || ''));
    if (iS >= 0) sl.lines.splice(iS, 1, { choice: [{ label: '把另一副碗筷擺好', then: [say('', '（蒼真把另一副碗筷放好，自己在旁邊坐下。）'), say('', '（停了一拍。只剩雨聲。）')] }], cond: { ending: 'storm', noflag: 'endBreak' } });
    const dm = [{ who: 'xue', text: '道滿……現在在哪裡呢？', cond: { ending: 'true', noflag: 'domaMajinEnd' } }, { who: 'soma', text: '有人說，在共岸的河邊，看到一個穿黑衣的人在替孩子們看病，不收錢。', cond: { ending: 'true', noflag: 'domaMajinEnd' } },
      { who: 'xue', text: '……跟三百年前一樣。', cond: { ending: 'true', noflag: 'domaMajinEnd' } }, { who: 'xue', text: '道滿的名字，我替他記著。……他記了雪三百年，換我們記他。', cond: { ending: 'true', flag: 'domaMajinEnd' } }];
    const i = sl.lines.findIndex(l => l.cond && l.cond.ending === 'storm'); sl.lines.splice(i >= 0 ? i : sl.lines.length, 0, ...dm, ...ins); })();
  G.CH12 = { assist, domaAfter, ending };
})();
/* r3.293.1：最終戰打完的結局旁白（c12_end）：畫面先整個淡成黑色，旁白和對話在黑底上播；結束後再淡回來 */
(function () {
  let a = 0;
  (function hk() { if (!G.drawWorld || !G.QST || !G.DLG) return setTimeout(hk, 80);
    const dw0 = G.drawWorld; G.drawWorld = function () { const r = dw0.apply(this, arguments);
      const on = G.QST.active && G.QST.active('c12_end') && G.DLG.active && G.DLG.active();   /* 打完最終頭目才會開始（need＝boss_W_R12_06） */
      a = on ? Math.min(1, a + 1 / 30) : Math.max(0, a - 1 / 30);
      if (a > 0) { const c = G.ctx; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = a; c.fillStyle = '#000'; c.fillRect(0, 0, c.canvas.width, c.canvas.height); c.restore(); }
      return r; }; })();
})();
