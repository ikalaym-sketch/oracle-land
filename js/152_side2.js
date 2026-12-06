/* =====================================================================
 * 152_side2.js
 * 版本    : r3.508.1  (2026-12-06)　台詞去掉開發者口吻（章節編號、按鍵、系統用語）
 * 舊版    : r3.307.4  (2026-12-01)　劇情點、任務人物改用人物編號綁定
 * 舊版    : r3.306.1  (2026-12-01)　台詞改用人物編號（第二批）
 * 舊版    : r3.217.0  (2026-11-28)　r3.217.0：阿菊對茨木的稱呼統一成「妳」
 * 舊版    : r3.165.0  (2026-11-27)　r3.165.0：海河童水砲、鬼族箭雨只在終章觸發（奪回兩岸城的幻影戰不再提早出現）
 * 舊版    : r3.163.0  (2026-11-27)　r3.163.0：景綱統一稱城代；「逃鎌鼬」改「逃赤鬼」；神諭之地記補上兩岸城淪陷與「名字」
 * 舊版    : r3.162.0  (2026-11-27)　r3.162.0：鬼族出陣式——做過「河下游的孩子」時，鬼女帶著孩子站在隊伍最後
 * 舊版    : r3.143.0  (2026-11-27)　r3.143.0：終章支援看得到：海河童出場吐水、鬼族箭雨從天上落下（命中時才扣血）
 * 舊版    : r3.141.0  (2026-11-27)　r3.141.0：受傷的人魚站在任務點（借鬼女圖），進珊庭先載圖
 * 舊版    : r3.134.0  (2026-11-27)
 * 說明    : 劇情補完・支線第 2 批（第 8～12 章，7 條）。
 *           ‧ c8_s_market 和平夜市（赴宴和談）／c8_s_curfew 宵禁的夜（突襲）：兩岸城換夜間圖（ch8_market_night）。
 *           ‧ c10_s_kappa 河童長者的海外親戚：牽線後終章大禍津日戰，海河童助陣（3 輪水砲）。
 *           ‧ c10_s_mermaid 珊庭的人魚歌：抉擇放回海裡／帶去給汐音。
 *           ‧ c11_s_ibaraki 茨木心事：黃泉裡茨木的故人；茨木傷害 +10%、終章開戰多一句。
 *           ‧ c12_s_home 寄居地落成：依第 8 章抉擇決定誰來。
 *           ‧ c12_s_march 鬼族的出陣式（和談路線）：終章鬼族箭雨助陣（4 輪），酒吞援軍保證出現。
 *           ‧ c12_s_record 神諭之地記：文也回顧各章抉擇。
 * 依賴    : 53_quest、147_hubview（夜間圖旗標）、26_boss（B.start）
 * ===================================================================== */
(function () {
  const Q = G.QST, B = G.BOSS, SC = G.SC; if (!Q || !Q.by.c12_m2) return;
  const F = () => G.SAVE.data.flags, C = k => Q.choice(k), D = id => Q.isDone(id), say = (who, text) => ({ who, text }), nar = t => say('', t), act = fn => ({ do: fn });
  const night = v => act(() => { F().ch8_market_night = v; G.SAVE.markDirty(); });

  /* ---------- 第 8 章：和平夜市 ---------- */
  Q.add({ id: 'c8_s_market', ch: 8, title: '人與鬼的夜市', desc: '兩岸城要辦第一次人鬼一起擺攤的夜市。', reward: { exp: 360, gold: 300 },
    giver: { map: 'T_akebi', at: 'center', dx: -160, u: 'n_t_oni_veteran', name: '鬼鍛冶權六', pid: 'gonroku', need: () => !!F().boss_W_R08_07 && C('c8_feast') === 'peace',
      lines: [say('gonroku', '蒼真！你聽說了嗎？景綱大人答應了——今晚兩岸城要辦夜市，鬼族也能進城擺攤！'), say('gonroku', '一百年來第一次。……老實說，大家都很緊張。'),
        say('gonroku', '要是有誰被嚇到、吵起來，這次的和談就白費了。你能來城裡幫忙看著嗎？'), say('xue', '夜市！……蒼真，我們去吧！'), night(1)] },
    steps: [{ t: 'gather', map: 'hub_city', text: '在夜市裡幫忙（3 個攤位）', spots: [
        { at: [520, 612], label: '鬼族的烤魚攤', lines: [say('oni_uncle', '烤、烤魚……要不要？很好吃的……'), nar('（攤子前一個客人都沒有。人類經過時都繞得遠遠的。）'),
          say('soma', '一串。……不，給我三串。'), say('xue', '好燙！……可是好好吃！大家快來吃，鬼族的烤魚好好吃喔！'), nar('（一個小孩怯生生地走過來，接著是他的母親，然後是一整排人。）'), say('oni_uncle', '……謝、謝謝！')] },
        { at: [1000, 612], label: '吵架的兩個人', lines: [say('vendor_human', '你的攤子擋到我了！'), say('vendor_oni', '是你的布棚太大！'), say('soma', '兩個攤子換個方向擺就好了。布棚往河邊，烤爐往路口。'),
          say('vendor_human', '……這樣客人反而走得進來。'), say('vendor_oni', '哼……算你們人類聰明一次。'), nar('（兩個人嘴上還在嘟囔，手上已經在幫對方搭棚子了。）')] },
        { at: [1236, 640], label: '橋上的燈籠', lines: [say('kuzuha', '狐族也來湊熱鬧了。……你看，橋上的燈籠，是狐火點的。'), nar('（青白色的狐火和人類的紅燈籠，一盞一盞，從橋的這頭掛到那頭。）'),
          say('kuzuha', '冷的火，跟暖的火，放在一起……好像也滿好看的。')] }] },
      { t: 'cut', map: 'hub_city', lines: [nar('（夜深了。城裡的燈一盞一盞亮著，人和鬼擠在同一條路上，誰也沒有讓誰，誰也沒有吵。）'),
        say('kagetsuna', '……一百年了。我以為我這輩子看不到這種景象。'), say('gonroku', '酒吞大人說，明年要辦得更大。'),
        say('xue', '蒼真……謝謝你帶我來。'), say('xue', '我想記住今天晚上。不管以後發生什麼事，我都想記得——大家曾經這樣，一起笑過。'), night(0)] }],
    done() { F().market8 = 1; } });

  /* ---------- 第 8 章：宵禁的夜（突襲） ---------- */
  Q.add({ id: 'c8_s_curfew', ch: 8, title: '宵禁的夜', desc: '突襲之後，兩岸城下了宵禁。城裡藏著一個鬼族的孩子。', reward: { exp: 360, gold: 260 },
    giver: { map: 'hub_city', at: 'gate', dx: 60, u: 'n_kagetsuna', name: '景綱', pid: 'kagetsuna', need: () => !!F().boss_W_R08_07 && C('c8_feast') === 'raid',
      lines: [say('kagetsuna', '宵禁下了。天黑以後，誰都不准上街。'), say('kagetsuna', '……可是巡檢回報，城裡好像藏著一個鬼族的孩子。突襲那天跟大人走散的。'),
        say('kagetsuna', '巡檢找到他，會怎麼處理……我不想知道。蒼真，在巡檢之前找到他，送他回山上。'), night(1)] },
    steps: [{ t: 'gather', map: 'hub_city', text: '在宵禁的夜裡找鬼族的孩子', spots: [
        { at: [1430, 812], label: '米埠的米袋', lines: [nar('（米袋被咬開一個小洞，旁邊掉著幾顆米。）'), say('shiro', '……很餓了。這孩子幾天沒吃東西。')] },
        { at: [1078, 470], label: '雨廊下', lines: [nar('（屋簷下的泥地上，有一串小小的腳印。腳印只有三根腳趾。）'), say('xue', '是鬼族的腳……好小。')] },
        { at: [300, 612], label: '布街的布棚下', lines: [nar('（布棚底下縮著一個頭上長著小角的孩子，抱著膝蓋發抖。看到你，他把頭埋得更低了。）'),
          say('oni_child', '……不要殺我。我什麼都沒做……'), say('xue', '（小雪蹲下來，把自己的飯糰遞過去。）不會的。我們是來帶你回家的。'),
          say('oni_child', '……真的？'), say('soma', '真的。抓緊白丸的毛，我們從城牆的排水口出去。')] }] },
      { t: 'talk', map: 'W_R08_01', at: 'center', dx: 120, u: 'n_t_oni_veteran', name: '鬼族的母親', pid: 'oni_mother', text: '送孩子回楓谷宴里', lines: [say('oni_mother', '——阿角！'), nar('（孩子從白丸背上跳下來，撲進母親懷裡。）'),
        say('oni_mother', '……人類。是你們打上山的。'), say('oni_mother', '可是……也是你們把我的孩子送回來。'), say('oni_mother', '我不知道該恨你們，還是該謝謝你們。'),
        say('soma', '都可以。……下次，我們想用不一樣的方式見面。'), say('oni_child', '（孩子從母親背後探出頭。）……飯糰，很好吃。'), night(0)] }],
    done() { F().curfew8 = 1; } });

  /* ---------- 第 10 章：河童長者的海外親戚 ---------- */
  Q.add({ id: 'c10_s_kappa', ch: 10, title: '河童長者的海外親戚', desc: '漁港來了一隻說話很奇怪的河童。', reward: { exp: 400, gold: 300 },
    giver: { map: 'W_R10_01', at: 'center', dx: -200, u: 'n_t_kappa_mentor', name: '海邊的河童', pid: 'kappa_sea', need: () => !!F().ch10,
      lines: [say('kappa_sea', '喀！你就是神社的人喀？'), say('kappa_sea', '我是海裡的河童，五十年前從河裡游出海的喀。'), say('kappa_sea', '我有個表哥，住在共岸那條河。脾氣很壞、皿很亮的那個喀。'),
        say('kappa_sea', '我想見他……可是海河童游不進淡水，一進去皿就會乾喀。能幫我帶句話嗎？'), say('xue', '皿很亮、脾氣很壞……是河童長者！')] },
    steps: [{ t: 'talk', map: 'W_R02_03', at: 'center', u: 'n_t_kappa_mentor', name: '河童長者', pid: 'kappa_elder', text: '回共岸找河童長者', lines: [say('kappa_elder', '……海裡的河童？說話尾巴帶「喀」的？'), say('kappa_elder', '那個笨蛋，還活著啊。'),
        nar('（河童長者轉過身，好一會兒都沒說話。）'), say('kappa_elder', '五十年前，河水乾了一整年。他說要去海裡找活路，我罵他是叛徒。'), say('kappa_elder', '……其實我只是捨不得。'),
        say('kappa_elder', '幫我把這個帶給他。'), nar('（河童長者從皿裡倒出一點清水，裝進竹筒。）'), say('kappa_elder', '共岸的河水。他小時候最愛在這裡泡皿。')] },
      { t: 'talk', map: 'W_R10_01', at: 'center', dx: -200, u: 'n_t_kappa_mentor', name: '海邊的河童', pid: 'kappa_sea', text: '把河水交給海邊的河童', lines: [say('kappa_sea', '……這是，共岸的水喀？'),
        nar('（他把竹筒裡的水倒在皿上，閉上眼睛。）'), say('kappa_sea', '……一模一樣。五十年了，還是一模一樣喀。'), say('kappa_sea', '表哥他……有說什麼嗎？'),
        say('soma', '他說，他只是捨不得。'), say('kappa_sea', '……笨表哥喀。'), say('kappa_sea', '告訴他，等打完仗，我游到河口等他。河口的水，一半淡一半鹹——剛好喀。')] }],
    done() { F().kappa10 = 1; } });

  /* ---------- 第 10 章：珊庭的人魚歌 ---------- */
  Q.add({ id: 'c10_s_mermaid', ch: 10, title: '珊庭的人魚歌', desc: '每到夜裡，三潮珊庭就傳來歌聲。', reward: { exp: 420, gold: 300 },
    giver: { map: 'W_R10_01', at: 'center', dx: 180, u: 'n_migiwae', name: '汀江', pid: 'migiwae', need: () => !!F().ch10 && D('c10_m3'),
      lines: [say('migiwae', '這幾晚，珊庭那邊一直有人在唱歌。好聽是好聽，可是聽起來好難過。'), say('migiwae', '漁夫們不敢出海，說是海女在招人。……你能去看看嗎？')] },
    steps: [{ t: 'choice', map: 'W_R10_05', at: 'center', dx: 160, name: '受傷的人魚', pid: 'mermaid', key: 'c10_mermaid', text: '去珊庭找唱歌的人', lines: [nar('（珊瑚礁之間，一個下半身是魚尾的少女靠在岩石上。尾鰭被漁網割開了一道傷口。）'),
        say('mermaid', '……陸上的人？別過來。'), say('shion', '（汐音蹲下來，輕輕握住她的手。）別怕。我是海神的巫女。'), say('mermaid', '巫女大人……我被漁網纏住，游不回深海了。'),
        say('mermaid', '我一直唱歌，想叫家人來找我。可是潮亂了，誰都聽不到。'), say('shion', '……我的母親，以前也是這樣唱歌的。在她離開海之前。')],
      opts: [{ label: '包好傷口，送她回海裡', v: 'sea', lines: [nar('（汐音用海草包好傷口，你們陪她游到珊庭的邊緣。）'), say('mermaid', '謝謝你們……我會告訴家人，陸上也有溫柔的人。'),
          nar('（她潛進深海之前，回頭唱了最後一段。這一次，歌聲是高興的。）'), say('shion', '……走掉了。這樣就好。海裡的孩子，要回海裡。')] },
        { label: '帶她去汐音家養傷', v: 'shion', lines: [say('shion', '……真的可以嗎？'), say('soma', '傷好了，再送她回去。在那之前，妳可以多聽她唱歌。'),
          say('shion', '（汐音低下頭，聲音有點抖。）母親離開以後，家裡就沒有人唱歌了。'), say('mermaid', '那……我唱給巫女大人聽。唱到傷好為止。')] }] }],
    done() { F().mermaid10 = C('c10_mermaid'); } });

  /* ---------- 第 11 章：茨木心事 ---------- */
  Q.add({ id: 'c11_s_ibaraki', ch: 11, title: '茨木心事', desc: '黃泉的霧裡，茨木看見了一個不該在這裡的人。', reward: { exp: 460, gold: 320 },
    need: () => !!F().join_ibaraki && !!F().ch11 && D('c11_m2'),
    steps: [{ t: 'look', map: 'W_R11_03', at: 'center', dx: -100, label: '霧裡的少女', text: '在覆聲雙崖找茨木看見的人', lines: [nar('（霧裡站著一個人類少女，穿著很舊的農家衣服，手上拿著一束野菊。）'),
        say('ibaraki', '……阿菊？'), say('kiku', '小茨。妳的手臂……怎麼了？'), say('ibaraki', '被一個叫渡邊綱的人類砍掉的。……很久以前的事了。'),
        say('kiku', '妳還是那麼愛逞強。'), say('ibaraki', '（茨木轉向你，聲音很低。）……三百年前，我還是人類村子裡的孩子。長了角，大家都怕我，只有阿菊不怕。'),
        say('ibaraki', '後來領主說村子藏了鬼，放了火。我活下來了，阿菊沒有。'), say('ibaraki', '從那天起，我就恨人類。恨到現在。')] },
      { t: 'cut', map: 'W_R11_03', lines: [say('kiku', '小茨，我一直想告訴妳。'), say('kiku', '那天晚上，我不是因為妳死的。是因為點火的人。'),
        say('kiku', '妳恨點火的人，沒關係。可是不要連我也一起恨進去——我也是人類啊。'), say('ibaraki', '……阿菊。'),
        say('kiku', '妳身邊的這些人，有幾個也是人類吧？他們看妳的眼神，跟我以前一樣。'), nar('（少女把野菊放在茨木手上，身影慢慢淡進霧裡。）'),
        say('ibaraki', '（茨木握著花，很久都沒有動。）……蒼真。'), say('ibaraki', '我還是不喜歡人類。……可是你們幾個，我不討厭。'), say('ibaraki', '最後一戰，我站在你旁邊。')] }],
    done() { F().ibaraki_heart = 1; G.UI.banner('茨木的心事', '茨木傷害 +10%（終章開戰多一句話）'); } });

  /* ---------- 第 12 章：寄居地落成 ---------- */
  const peace = () => C('c8_feast') === 'peace';
  Q.add({ id: 'c12_s_home', ch: 12, title: '寄居地落成', desc: '曙火寄居地終於蓋好了，茂兵衛爺想辦一場落成禮。', reward: { exp: 480, gold: 360 },
    giver: { map: 'T_akebi', at: 'west_arrival', dx: 160, u: 'n_t_human_elder', name: '茂兵衛爺', pid: 'mohei', need: () => !!F().ch12 && D('c8_s_akebi'),
      lines: [say('mohei', '蒼真，寄居地的最後一間屋子，昨天上樑了。'), say('mohei', '決戰之前，老夫想辦一場落成禮。……就當是給大家一個回來的理由。'), say('mohei', '門口還缺一塊匾。能幫老夫去城裡，請岩藏把匾送上來嗎？')] },
    steps: [{ t: 'talk', map: 'hub_city', at: 'center', dx: 300, u: 'n_p_iwakura', name: '岩藏', pid: 'iwakura', text: '到城裡拿寄居地的匾', lines: [say('iwakura', '匾？早就刻好了！'), say('iwakura', '「曙火」兩個字，是小太寫的。那小子現在字寫得比我好。'), say('iwakura', '我扛上去。這種日子，我也想喝一杯。')] },
      { t: 'cut', map: 'T_akebi', lines: () => [nar('（匾額掛上門楣的時候，寄居地響起一陣歡呼。）'), say('mohei', '老夫活了七十年……'),
        say('mohei', '逃過赤鬼、逃過洪水、逃過戰火。每一次，都以為再也沒有家了。'), say('mohei', '可是你看——家，是可以重新蓋起來的。'),
        ...(peace() ? [nar('（篝火旁，酒吞帶著一群鬼族扛著酒桶上山來了。）'), say('shuten', '落成禮怎麼能沒有酒！今晚，人跟鬼，都不准先醉！'), say('gonroku', '屋樑的鐵釘，是我們鬼族打的。……以後漏雨了，找我。')]
          : [say('mohei', '鬼族沒有來。……也是，突襲之後，誰也沒臉請他們。'), ...(F().curfew8 ? [nar('（門口放著一個小小的木雕，雕的是一個抱著飯糰的孩子。旁邊用鬼族的字寫著：「恭喜。」）'), say('xue', '……是阿角送的。')] : [say('shiro', '……總有一天，門口會有鬼族的禮物的。')])]),
        say('xue', '蒼真。等打完仗，我們也回來喝一杯吧。'), say('soma', '嗯。說好了。')] }],
    done() { F().home12 = 1; } });

  /* ---------- 第 12 章：鬼族的出陣式 ---------- */
  Q.add({ id: 'c12_s_march', ch: 12, title: '鬼族的出陣式', desc: '酒吞要在決戰前，辦一場鬼族的出陣式。', reward: { exp: 500, gold: 380 },
    giver: { map: 'T_akebi', at: 'center', dx: 120, u: 'n_t_oni_veteran', name: '鬼族使者', pid: 'oni_envoy', need: () => !!F().ch12 && peace() && !!F().boss_W_R08_07,
      lines: [say('oni_envoy', '酒吞大人有令：決戰之前，全鬼族在鬼宴會場集合。'), say('oni_envoy', '……他說，出陣式要有人類的見證人。他指名要你。')] },
    steps: [{ t: 'cut', map: 'W_R08_05', lines: () => [nar('（鬼宴會場站滿了鬼族。篝火燒得比天還亮，每一隻鬼都拿著武器，安靜得連一聲咳嗽都沒有。）'),
        say('shuten', '聽好了！'), say('shuten', '三百年來，鬼族被趕進山裡，被叫做怪物。我們也做過怪物會做的事——這我不否認。'),
        say('shuten', '可是今天，我們不是為了報仇出陣的。'), say('shuten', '大禍津日要吞掉的，是人、是鬼、是狐、是河童——是這片土地上所有會吃飯、會笑、會吵架的東西。'),
        say('shuten', '那些東西裡，也有我們。'), ...(F().join_ibaraki ? [say('ibaraki', '（茨木站到酒吞身邊。）……我說幾句。'), say('ibaraki', '我跟這個人類一起走過黃泉。他沒有回頭，一次都沒有。'), say('ibaraki', '這一次，我們也不回頭。')] : []),
        ...(F().kijo_guard ? [nar('（隊伍最後面，鬼女牽著一個長角的孩子。孩子的手裡，握著一把小小的木刀。）'), say('鬼女', '孩子，看清楚。這就是人和鬼一起打仗的樣子。')] : []),
        say('shuten', '鬼族——出陣！'), nar('（上千隻鬼同時舉起武器，吼聲震得整座山都在晃。）'), say('shuten', '……蒼真。終焉高台見。這杯酒，打完再喝。')] }],
    done() { F().oniMarch = 1; F().oniFriend = 1; } });

  /* ---------- 第 12 章：神諭之地記 ---------- */
  const REC = () => { const L = [];
    L.push(say('fumiya', '那時候在藥路聚落，你把小太從鎌鼬的山裡帶回來，那時候你還不知道，自己會走這麼遠。'));
    L.push(say('fumiya', C('c2_stone') === 'east' ? '第二章，共岸。封印石給了東村。河童搬走了……可是後來，有一隻河童救了東村的孩子。' : '第二章，共岸。封印石留給了河童。東村的人到現在還會在河邊放黃瓜。'));
    L.push(say('fumiya', C('c3_bride') === 'reveal' ? '第三章，狐族的婚禮。你當場揭穿了假新娘。狐族說，那是他們看過最乾脆的人類。' : '第三章，狐族的婚禮。你沒有揭穿，跟著式神走了一整晚。葛葉到現在都說你太慢。'));
    L.push(say('fumiya', C('c4_well') === 'seal' ? '第四章，雷原。井封了，工人們下山找新工作。平八現在在城裡蓋房子。' : '第四章，雷原。雷脈改了道，礦場還開著。雷流到了爐殿……那也是你們一起收拾的。'));
    L.push(say('fumiya', C('c5_truth') === 'truth' ? '第五章，炭里。你說出了真相，權太被放了出來。共灶前，現在留著一個鬼族的位置。' : '第五章，炭里。權太替別人背了罪。……這一頁，我寫了很久。'));
    L.push(say('fumiya', C('c6_confess') === 'confess' ? '第六章，八岐。你在試煉場前承認了自己的錯。小雪說，那是她第一次覺得你也會害怕。' : '第六章，八岐。你沒有承認。八岐吞下的「過」，你們是用刀一刀一刀砍回來的。'));
    L.push(say('fumiya', C('c7_paper') === 'burn' ? '第七章，紙閣燒了。我的書也燒了。……所以你現在聽到的，是我重寫的版本。' : '第七章，紙閣封印了。紙閣替我寫了一本，我自己也寫了一本。兩本合起來，才是全部。'));
    L.push(say('fumiya', C('c8_feast') === 'peace' ? '第八章，宴盟。你打翻了毒酒。人和鬼第一次坐在同一張桌子前。' : '第八章，突襲。山上的火燒了三天。……可是你送回了一個鬼族的孩子，這件事我也寫進去了。'));
    L.push(say('fumiya', C('c9_spider') === 'spare' ? '第九章，蛛窟。你放過了幼蛛。八絃說，她會教牠們織不傷人的網。' : '第九章，蛛窟。幼蛛都燒了。孫六說這是對的，可是你那天晚上一句話都沒說。'));
    L.push(say('fumiya', C('c10_tide') === 'refuse' ? '第十章，海神要小雪代替寶珠。你說「不」。海神到現在還在生你的氣，可是也還在看著你們。' : '第十章，海神的要求……你們答應了一部分。小雪說，她不後悔。'));
    if (D('hw1')) L.push(say('fumiya', '……也是那一夜，兩岸城淪陷了。孫六帶出去二十四個人，回來十一個。'));
    L.push(say('fumiya', D('hw8') ? '第十一章，我想好名字了——「名字」。黃泉裡你們沒有回頭；城門前，我念了二十四個名字，一個都沒漏。' : '第十一章，黃泉。你們走下去，又走了回來。一次都沒有回頭。'));
    return L; };
  Q.add({ id: 'c12_s_record', ch: 12, title: '神諭之地記', desc: '文也說，他的書只差最後一章了。', reward: { exp: 520, gold: 400 },
    giver: { map: 'hub_city', at: 'center', dx: -140, dy: -10, u: 'n_fumiya', name: '文也', pid: 'fumiya', need: () => !!F().ch12 && D('c12_m2'),
      lines: [say('fumiya', '蒼真，你有空嗎？'), say('fumiya', '我的書……《神諭之地記》，只差最後一章了。'), say('fumiya', '寫之前，我想把前面的唸給你聽一次。你幫我聽聽看，有沒有哪裡寫錯了。')] },
    steps: [{ t: 'cut', map: 'hub_city', lines: () => [...REC(), say('fumiya', '……就是這些。'),
      say('fumiya', '我寫的時候一直在想，為什麼你每次都選得這麼難。'), say('fumiya', '後來我懂了。不是你選得難，是這片土地上的事，本來就沒有簡單的。'),
      say('fumiya', '最後一章，我想留白。'), say('soma', '留白？'), say('fumiya', '嗯。等你們回來，親口告訴我結局。……所以，一定要回來喔。'),
      ...(F().fumiyaBook === 'pages' ? [say('fumiya', '（文也把三張燒焦的書頁夾進書的最前面。）這三頁，是第一個版本留下來的。我想讓它們也看到結局。')] : F().fumiyaBook === 'twin' ? [say('fumiya', '（文也把兩本書並排放在桌上。）紙閣的那本，最後一頁也是空的。……它也在等。')] : [])] }],
    done() { F().record12 = 1; } });

  /* ---------- 夥伴心事：茨木傷害 +10% ---------- */
  const dm0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { const P = opt && opt.party; if (P && typeof P === 'object' && P.id === 'ibaraki' && F().ibaraki_heart) mult *= 1.1; return dm0.call(this, e, mult, big, fc, opt); };

  /* ---------- 終章：海河童水砲、鬼族箭雨、茨木的一句話 ---------- */
  if (B && B.start) { const bs0 = B.start; B.start = function (id) { const enc = bs0.apply(this, arguments);
    if (enc && id === 'omagatsuhi' && SC.id !== 'hub_city') { const S = enc._sup = []; let t = 200;   /* r3.165.0：只在終焉高台，奪回兩岸城的幻影戰不觸發 */
      if (F().kappa10) { S.push({ n: 3, t: t += 240, who: '海河童', col: '120,200,255', k: 0.015 }); G.STORY.later(t - 60, () => G.UI.banner('海河童', '「表哥說要幫忙，我也來了喀！」')); }
      if (F().oniMarch) { S.push({ n: 4, t: t += 240, who: '鬼族箭雨', col: '255,120,80', k: 0.02 }); G.STORY.later(t - 60, () => G.UI.banner('鬼族', '「鬼族——放箭！」')); }
      if (F().ibaraki_heart) G.STORY.later(90, () => G.UI.toast('茨木：「阿菊，妳看著。這一次，我是站在人類這邊的。」')); }
    return enc; }; }
  const ls0 = G.lootStep; G.lootStep = function () { ls0.apply(this, arguments); const enc = B.enc; if (!enc || enc.done || !enc._sup || G.DLG.active()) return;
    for (const a of enc._sup) { if (a.n <= 0 || --a.t > 0) continue; a.t = 600; a.n--;
      const hit = u => { if (u.st === 'dead' || u.hp <= 1) return; const d = Math.round(u.hpMax * a.k); u.hp = Math.max(1, u.hp - d); u.flash = 10; G.NUMS.push({ x: u.x, y: u.y - (G.HERO_H || 90) * 1.2, v: d, t: 0 });
        if (G.VX && G.VX.ring) G.VX.ring({ x: u.x, y: u.y, r1: 1.6, life: 20, col: a.col }); SC.shake = Math.max(SC.shake || 0, 4); };
      const L = enc.units.filter(u => u.st !== 'dead' && u.hp > 1), AL = G.ALLY;   /* r3.143.0：看得到誰在幫忙 */
      if (a.who === '海河童' && AL && AL.cameo) AL.cameo(KAPPA, { onHit: () => L.forEach(hit) });
      else if (a.who === '鬼族箭雨' && AL && AL.rain) L.forEach(u => { for (let i = 0; i < 12; i++) AL.rain(u, 'arrow', i === 11 ? hit : null, i * 3); });
      else L.forEach(hit);
      G.UI.toast(a.who + '！（剩 ' + a.n + ' 輪）'); } };
  const KAPPA = { name: '海河童', anim: 'b_kappa', idle: 'kappataisho_idle_right3q', walk: 'kappataisho_walk_right3q', atk: ['kappataisho_spit_right3q'], hk: 0.8, nat: 1, say: '表哥說要幫忙，我也來了喀！' };
  /* r3.141.0：人魚站在任務點（Q.STAT 立繪）；鬼女圖進圖前先載 */
  if (Q.STAT) Q.STAT['受傷的人魚'] = ['e_kijo', 0.9];
  { const en1 = SC.enter; SC.enter = function (id) { if (id === 'W_R10_05' && G.ASSET && G.ASSET.enemies && G.ENEMY_IDX && G.ENEMY_IDX.kijo) G.ASSET.enemies(['kijo']); return en1.apply(this, arguments); }; }
})();
