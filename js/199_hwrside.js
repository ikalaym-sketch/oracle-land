/* ==========================================================================
 * 檔案    : js/199_hwrside.js
 * 版本    : r3.867.0  (2026-12-30)　人物站位、名牌與對話修正；21 位居民換新圖（頭身比例修正，阿紺、平八的娘、阿鈴、阿春、權太、小太郎、小六改用自己的圖，小六加半身像）；神木大小；外傳隊友台詞；測試頁新增立體模型感開關（預設關）
 * 舊版    : r3.860.0  (2026-12-29)　第 1 章新鏡頭（遠近自然縮放，走路、劇情、頭目戰同一套）；78 張地圖改好懂的名字，台詞、任務、天下爭霸據點一起改；章末由小雪帶你一起回神社、直接接後山封印檢查；披肩、古錢當場說
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.842.0  (2026-12-25)　調查物件換成對的圖和大小；劍豪聽到傳聞後一定遇得到、會來道場；汐音的歌自己唱完；公告板委託名稱和地點一致；河岸町交任務的人站對位置；白羽交給颯；守護之龍列進任務頁
 * 舊版    : r3.796.0  (2026-12-18)　任務演出第十～十二章：鹽車護送、淨化亡魂（追逐＋淨化）、白丸守夜城門、黃泉黑霧加粒子；追逐逃兵改由演出自己推進
 * 舊版    : r3.712.0  (2026-12-12)　劇情加戲：夢的回聲、案卷補救、鬼宴開場、立約殿小雪先走、夥伴小動作、復興親手掛牌點燈
 * 說明    : 兩岸城復興・夥伴委託 8 條（重建期開放；只有加入過的夥伴才出現）。
 *           完成的委託記在 G.HWR3.SIDE，落成祭（hwr2）依完成的委託加夥伴台詞。
 * 依賴    : 198_hubrestore（G.HWR3）、53_quest（Q.add、talk／look／gather／kill）、49_party（PARTY.joined）
 * ========================================================================== */
(function () {
  const R3 = G.HWR3, Q = G.QST, PY = G.PARTY; if (!R3 || !Q || !Q.add || !PY) return;
  const ID = 'hub_city', F = () => G.SAVE.data.flags, DN = id => Q.isDone(id);
  const say = (who, text) => ({ who, text }), nar = t => say('', t), 蒼 = t => say('soma', t);
  const open = pid => () => R3.stage() >= 1 && DN('hwr1') && PY.joined(pid);
  const peace = () => Q.choice && Q.choice('c8_feast') === 'peace';
  const gift = (m) => () => { const d = G.RPG.d(); d.mats = d.mats || {}; for (const k in m) d.mats[k] = (d.mats[k] || 0) + m[k]; G.SAVE.markDirty(); };
  const FEST = {};
  const add = (pid, o, fest) => { R3.SIDE.push(o.id); FEST[o.id] = fest; o.ch = 12; o.reward = o.reward || { exp: 800, gold: 0 };
    o.giver.map = ID; o.giver.need = open(pid); o.steps.forEach(s => { s.map = s.map || ID; }); Q.add(o); };

  /* ---------- 白丸：守夜的門 ---------- */
  const GATEW = (i, foes, dur, text, sub) => ({ t: 'fn', at: [810, 360], text, run: (q, done) => { if (!G.QSTAGE) return done();
    G.QSTAGE.ritual({ map: ID, p: [810, 372], caster: false, guard: 1, dur, hitDmg: 6, foes, maxN: 4, every: 300, elite: i === 1, marks: [], shards: false, inflow: false, aura: false, fin: 'calm', cam: 1.6,
      sigil: 'fx_ally_circle', sigilU: 'x2_boss', sigK: 0.7, sigA: 0.8, tint: '255,220,160', title: text, sub, barLabel: '城門', failTitle: '倉庫又被翻了', doneTitle: i ? '天快亮了' : '小妖退了', voice: 'shiro',
      lines: { start: { who: 'shiro', text: i ? '……又來了。這次是一群。' : '來了。站著，看，有東西來就咬。' }, hit: { who: 'shiro', text: '木樁被撞了！' }, near: '有東西衝向城門了！' } }, done); } });
  add('shiro', { id: 'hwp_shiro', title: '復興・守夜的門', desc: '清理中的倉庫夜裡常被翻。景綱想請白丸守一晚城門。', done: gift({ iron: 10, bone: 10 }),
    giver: { at: [810, 330], u: 'n_kagetsuna', name: '景綱', pid: 'kagetsuna', lines: () => [
      nar('（城門口。新門板還沒裝上，只用兩根木樁頂著。）'),
      say('kagetsuna', '劍士。這幾晚，倉庫一直被翻。'), say('kagetsuna', '米袋咬破了，釘子撒了一地。腳印……不像人，也不像狗。'),
      say('kagetsuna', '我的人白天搬瓦，晚上守不住。'), say('shiro', '……門的事，我來。'),
      say('kagetsuna', '（看了白丸一眼）你的主人說過，你在山腳那間舊社，守了很多年門。'), say('shiro', '主人？……是同伴。'),
      say('shiro', '守門不用想。站著，看，有東西來就咬。'), 蒼('今晚我陪你。'), say('shiro', '……隨你。別睡著。')] },
    steps: [
      /* r3.796.0：真的守門——小妖、狸衝向頂著門的木樁；上方「城門」安危條與剩餘秒數；第二波狸群裡有一隻帶頭的（356 ritual 守護模式，無施法者） */
      GATEW(0, ['gaki', 'chochin'], 25, '守住城門・第一波', '小妖來翻倉庫了'), GATEW(1, ['banditanuki', 'inugami'], 30, '守住城門・第二波', '一群狸，帶頭的那隻最大'),
      { t: 'talk', at: [810, 330], u: 'n_kagetsuna', name: '景綱', pid: 'kagetsuna', text: '天亮了，回報景綱', lines: () => [
        nar('（天快亮了。白丸趴在木樁下，耳朵還豎著。）'),
        say('kagetsuna', '……一整夜？'), 蒼('兩波。小妖跟一群狸，翻倉庫的是牠們。'),
        say('shiro', '還有一隻跑了。……下次會回來。我也會在。'),
        say('kagetsuna', '（沉默了一下）權六說，新門今天打好。'),
        nar('（中午。新的城門裝上去了，比舊的厚一倍。）'),
        say('shiro', '（趴在門下，尾巴拍了拍地）……門換了。'), say('shiro', '守門的沒換。'),
        say('kagetsuna', '城門的值夜表，我加了一格。寫的是「白丸」。'), say('shiro', '……不用寫。我在就好。')] }] },
    say('shiro', '……新門比舊門重。正好。'));

  /* ---------- 颯：屋頂上的眼睛 ---------- */
  add('hayate', { id: 'hwp_hayate', title: '復興・屋頂上的眼睛', desc: '城裡還有沒回來的人。颯想從高處看清楚。', done: gift({ cloth: 10, jade: 4 }),
    giver: { at: [600, 640], u: 'n_toma', name: '冬馬', pid: 'toma', lines: () => [
      say('toma', '劍士，名冊對不起來。'), say('toma', '城破那天走散的，有三戶到現在沒消息。神社沒有，水車村也沒有。'),
      say('toma', '廢屋太多了，一間一間找，找到明年。'),
      say('hayate', '從下面找當然找不到。'), say('hayate', '城裡最高的四個地方，架上瞭望竿。我從上面看，哪裡有炊煙、哪裡有腳印，一眼就知道。'),
      say('toma', '屋頂？那些屋頂一踩就塌——'), say('hayate', '天狗不踩屋頂。'), 蒼('竿子我來架。')] },
    steps: [
      { t: 'gather', text: '在高處架瞭望竿', label: '架瞭望竿', spots: [
        { at: [380, 420], lines: [nar('（鐘樓的殘柱。竿子插穩了。）'), say('hayate', '西邊。……沒有。')] },
        { at: [1180, 420], lines: [nar('（米倉的屋脊。）'), say('hayate', '東邊是碼頭，河童在那裡。不是他們。')] },
        { at: [820, 300], lines: [nar('（城門的箭樓。）'), say('hayate', '北邊的路，有人走過。腳印很淺，是老人。')] },
        { at: [260, 700], lines: [nar('（私塾後面的老松樹。）'), say('hayate', '找到了。南邊鍛冶街的廢屋，屋頂有一縷煙。……三週了，還在生火。')] }] },
      { t: 'talk', at: [300, 600], u: 'n_old_man', name: '老鐵匠・又兵衛', text: '去鍛冶街的廢屋', lines: () => [
        nar('（廢屋裡，一個老人坐在熄了一半的爐子前，手裡還拿著鐵鎚。）'),
        say('老鐵匠・又兵衛', '……誰？道摩的兵？'), 蒼('城奪回來了。三個月前。'),
        say('老鐵匠・又兵衛', '三個月……我以為仗還沒打完。外面一直有人在敲東西。'), 蒼('那是在蓋房子。'),
        say('老鐵匠・又兵衛', '（愣了很久）……蓋房子的聲音，跟打仗的聲音，我分不出來了。'),
        say('hayate', '（落在門口）老人家。上來看一眼就分得出來。'),
        nar('（颯把老人帶上屋頂。整條街的鷹架、新瓦、晒著的帆布，都在太陽底下。）'),
        say('老鐵匠・又兵衛', '……是真的。'), say('toma', '（從下面喊）又兵衛爺！權六說要找你一起打釘子！'),
        say('hayate', '看吧。從上面看，什麼都清楚。'), say('hayate', '……剩下兩戶，我明天再找。')] }] },
    say('hayate', '從上面看，城的燈連成一條河。'));

  /* ---------- 葛葉：狐火燈籠 ---------- */
  add('kuzuha', { id: 'hwp_kuzuha', title: '復興・狐火燈籠', desc: '工地晚上沒有燈，搬東西的人常常跌倒。葛葉說她有辦法。', done: gift({ ember: 8, cloth: 6 }),
    giver: { at: [1000, 640], u: 'n_fumiya', name: '文也', pid: 'fumiya', lines: () => [
      say('fumiya', '蒼真大哥，昨晚又有人從鷹架上摔下來了。'), say('fumiya', '不能點火。燈油也不夠，而且到處都是木頭，一燒就完了。'),
      say('kuzuha', '那就點不會燒的火。'), say('fumiya', '……有這種火？'),
      say('kuzuha', '（指尖亮起一點青白的光）狐火。照得到，燒不到。'), say('kuzuha', '不過要裝在燈籠裡，不然被風吹散。'),
      say('kuzuha', '六盞。做好了你去掛，我負責點。'), 蒼('為什麼是我掛？'), say('kuzuha', '因為我比較懶呀。')] },
    steps: [
      { t: 'gather', text: '把狐火燈籠掛到工地', label: '掛燈籠', spots: [
        { at: [440, 560], lines: [nar('（私塾的鷹架下。燈籠亮了，青白色的，很安靜。）')] },
        { at: [640, 500], lines: [nar('（瓦片堆旁。）'), say('kuzuha', '左邊一點。……好。')] },
        { at: [980, 520], lines: [nar('（奉行所門口。）')] },
        { at: [1160, 640], lines: [nar('（米倉前。）'), say('kuzuha', '這盞亮一點，搬米的人眼睛不好。')] },
        { at: [1300, 560], lines: [nar('（碼頭的木棧。燈影落在水上。）')] },
        { at: [820, 760], lines: [nar('（街口。）'), say('kuzuha', '……還剩一盞。')] }] },
      { t: 'talk', at: [520, 720], u: 'n_yuzukichi', name: '柚吉', pid: 'yuzukichi', text: '最後一盞燈籠', lines: () => [
        say('kuzuha', '最後一盞，不掛工地。'), 蒼('那掛哪？'), say('kuzuha', '那孩子家門口。'),
        say('yuzukichi', '（抱著小黑跑出來）狐狸姊姊！'), say('yuzukichi', '婆婆說，晚上門口要留燈，不然出去的人找不到路回來。'),
        say('yuzukichi', '可是我們家的燈，城破那天燒掉了。'),
        say('kuzuha', '（把燈籠掛上門簷）這盞不用加油，不會熄。'), say('kuzuha', '……也不是。有人等的時候才亮。'),
        say('yuzukichi', '那我每天都等！'), say('kuzuha', '笨蛋，那就一直亮了。'),
        nar('（燈籠亮著。小黑在燈下打了個呵欠。）')] }] },
    say('kuzuha', '燈不用一直亮。有人等的時候亮就好。'));

  /* ---------- 茨木：鬼的力氣 ---------- */
  add('ibaraki', { id: 'hwp_ibaraki', title: '復興・鬼的力氣', desc: '奉行所的大樑，十個人抬不動。權六說：叫茨木來。', done: gift({ iron: 12, bone: 8 }),
    giver: { at: [900, 560], u: 'n_t_oni_veteran', name: '鬼鍛冶權六', pid: 'gonroku', lines: () => [
      say('gonroku', '劍士。奉行所的主樑，是整棵檜木。'), say('gonroku', '十個足輕抬，抬到一半就放下了。再抬，會有人斷腰。'),
      say('gonroku', '……叫茨木來。'), say('ibaraki', '我聽到了。'),
      say('ibaraki', '鬼抬樑，人在旁邊看。你們不怕？'),
      ...(peace() ? [say('gonroku', '宵禁那時候，城裡收留過鬼族。……大家記得。')] : [say('gonroku', '怕的人會有。突襲那晚的事，城裡還有人記得。'), say('ibaraki', '……那我更要抬。')]),
      蒼('我在旁邊。')] },
    steps: [
      { t: 'look', at: [880, 604], label: '大樑', text: '和茨木一起抬起大樑', lines: () => [
        nar('（工地圍了一圈人。有人往後退了一步。）'),
        say('足輕', '……鬼。'), ...(peace() ? [say('toma', '閉嘴。宵禁那時候，是鬼族的孩子幫你家送米的。')] : [say('足輕', '我哥哥，是突襲那晚——'), say('ibaraki', '（停了一下，沒有回頭）……我知道。')]),
        say('ibaraki', '（彎腰，雙手扣住樑頭）蒼真，另一頭。'), 蒼('一、二——'),
        nar('（檜木離開地面。鷹架嘎吱一聲，樑穩穩落進榫口。）'),
        say('gonroku', '……好。一寸不差。'), nar('（沒有人說話。過了一會兒，有人開始拍手。）'),
        ...(Q.isDone('pt_yorimitsu') ? [nar('（工地旁有一扇從外面釘死的門。茨木走過去，一塊一塊拆下木板。）'), nar('（源賴光沒有說話，伸手接過她拆下的木板。）')] : [])] },   /* r3.712.0 */
      { t: 'talk', at: [700, 700], u: 'n_umeno', name: '梅乃婆婆', pid: 'umeno', text: '梅乃婆婆在叫你們', lines: () => [
        say('umeno', '（端著托盤）兩位，辛苦了。'), say('umeno', '來，喝茶。鬼姑娘，你的杯子大一點。'),
        say('ibaraki', '……我？'), say('umeno', '扛了那麼重的東西，口不渴嗎？'),
        say('ibaraki', '（接過茶，喝了一口）……燙。'), say('umeno', '燙才好。冷茶是給客人的。'),
        say('ibaraki', '我不是客人？'), say('umeno', '幫忙蓋房子的，怎麼會是客人。'),
        say('ibaraki', '（低頭看著茶杯，很久）……茶很燙。'), say('ibaraki', '可是，不討厭。')] }] },
    say('ibaraki', '……茶很燙。可是，不討厭。'));

  /* ---------- 汐音：潮與運河 ---------- */
  add('shion', { id: 'hwp_shion', title: '復興・潮與運河', desc: '運河堵了，船進不來。汐音說要等大潮。', done: gift({ jade: 6, cloth: 6 }),
    giver: { at: [1250, 700], u: 'n_t_human_carrier', name: '船頭・與作', lines: () => [
      say('船頭・與作', '劍士，運河堵死了。燒塌的橋、沉的船，全卡在河口。'),
      say('船頭・與作', '河童大將撈了三個月，撈出一條縫。船還是進不來。'),
      say('shion', '撈不完的。要讓水自己把它們帶走。'), say('船頭・與作', '水？'),
      say('shion', '這個月十五，是大潮。潮水最高的時候打開水門，再一起退——河底的淤泥會跟著出海。'),
      say('shion', '可是水門前要先清乾淨，不然潮水進不來。'), 蒼('清哪裡？'), say('shion', '三個地方。我帶你看。')] },
    steps: [
      { t: 'gather', text: '清開水門前的淤塞', label: '清淤', spots: [
        { at: [1340, 620], lines: [nar('（燒黑的橋板卡在石縫裡。拉出來了。）')] },
        { at: [1460, 700], lines: [nar('（半沉的小船。蒼真把它推回岸邊。）'), say('shion', '這艘還能用。……留著。')] },
        { at: [1380, 800], lines: [nar('（一扇門板，上面還貼著褪色的門神。）'), say('shion', '……有人家的門。曬乾了送去給文也，他會知道是誰家的。')] }] },
      { t: 'talk', at: [1395, 740], name: '河童大將', pid: 'kappa_general', text: '大潮那晚，到碼頭找河童大將', lines: () => [
        nar('（十五的夜。月亮很大，河水一直漲到碼頭的石階。）'),
        say('kappa_general', '人類的祭司！水門的繩子，我們抓好了！'), say('shion', '再等一下。……潮還在來。'),
        nar('（汐音閉上眼睛。水聲變了，從嘩嘩變成很低的轟鳴。）'), say('shion', '——現在！'),
        nar('（水門打開。漲滿的潮水退出去，帶走了三個月的淤泥，河面一下子亮了。）'),
        say('kappa_general', '通了……通了！'), say('船頭・與作', '（跪在石階上，把手伸進水裡）……是流動的水。'),
        say('shion', '明天早上，第一艘船就會進來。'), say('shion', '潮回來了。船也會回來。')] }] },
    say('shion', '潮回來了。船也會回來。'));

  /* ---------- 源賴光（隱藏）：斬鬼者的木刀 ---------- */
  add('yorimitsu', { id: 'hwp_yorimitsu', title: '復興・斬鬼者的木刀', desc: '私塾舊址前，孩子們拿著樹枝揮來揮去。', done: gift({ iron: 8, jade: 4 }),
    giver: { at: [440, 520], u: 'n_p_kinu', name: '阿絹', pid: 'okinu', lines: () => [
      say('okinu', '劍士大人，那些孩子……天天拿樹枝在私塾前面打。'), say('okinu', '說要學打鬼。我說不動他們。'),
      say('yorimitsu', '（看著孩子們）握法全錯了。'), say('okinu', '您是……'), say('yorimitsu', '源賴光。……教一點就好。'),
      say('yorimitsu', '蒼真，去找權六削幾把木刀。要輕的。')] },
    steps: [
      { t: 'talk', at: [900, 560], u: 'n_t_oni_veteran', name: '鬼鍛冶權六', pid: 'gonroku', text: '請權六削木刀', lines: () => [
        say('gonroku', '木刀？給孩子的？'), say('gonroku', '（從木料堆抽出一根白橡木）……這個夠十把。'),
        say('gonroku', '源賴光要教？那個斬鬼的？'), say('gonroku', '（笑了一聲）也好。讓他教。')] },
      { t: 'look', at: [440, 560], label: '私塾舊址', text: '把木刀帶回私塾舊址', lines: () => [
        nar('（孩子們排成一排。源賴光從第一個走到最後一個，一個一個扶正他們的手。）'),
        say('yorimitsu', '刀不是用來砍的。是用來站在別人前面的。'),
        nar('（排尾，一個頭上長著小角的鬼族孩子躲在柱子後面，看著木刀。）'),
        say('yorimitsu', '（停下來）……你也想學？'), say('鬼族孩子', '……可以嗎？你是斬鬼的人。'),
        ...(PY.joined('ibaraki') ? [nar('（茨木靠在遠處的牆邊，沒有說話，只是看著賴光。）')] : []),
        say('yorimitsu', '（沉默了很久，把最後一把木刀遞過去）'), say('yorimitsu', '握法跟他們一樣。'),
        say('yorimitsu', '……我斬過很多鬼。現在教鬼的孩子揮刀。'), 蒼('後悔嗎？'),
        say('yorimitsu', '不。刀是用來保護的。……對誰都一樣。'),
        nar('（那天傍晚，私塾前多了十一個揮木刀的孩子。其中一個頭上有角。）')] }] },
    say('yorimitsu', '刀是用來保護的。……對誰都一樣。'));

  /* ---------- 建御雷（隱藏）：落雷之後 ---------- */
  add('takemikazuchi', { id: 'hwp_take', title: '復興・落雷之後', desc: '城裡的樹，在戰火裡都燒斷了。建御雷站在一截焦黑的樹樁前。', done: gift({ jade: 6, ember: 6 }),
    giver: { at: [760, 520], u: 'n_hoan', name: '蓬庵', pid: 'hoan', lines: () => [
      say('hoan', '那些樹……以前夏天，街上的人都在樹下躲太陽。'), say('hoan', '現在藥鋪門口連一片樹蔭都沒有。'),
      say('takemikazuchi', '（摸著焦黑的樹樁）這一棵，是我劈的。'), 蒼('那是道摩軍攻城的時候——'),
      say('takemikazuchi', '是我的雷。不管是誰叫的，雷是我的。'), say('takemikazuchi', '我劈的樹，我來種。'),
      say('hoan', '神社後山有樹苗。三棵應該夠。'), say('takemikazuchi', '……雷獸！跟上。')] },
    steps: [
      { t: 'gather', text: '把樹苗種回城裡', label: '種樹苗', spots: [
        { at: [700, 560], lines: [nar('（藥鋪門口。小雷獸用爪子刨土，刨得到處都是。）'), say('takemikazuchi', '……夠深了。別刨了。')] },
        { at: [480, 660], lines: [nar('（私塾舊址旁。建御雷用手掌壓實了土。）')] },
        { at: [1080, 700], lines: [nar('（運河邊的石階上方。）'), say('takemikazuchi', '這裡風大。長出來會歪。……歪也沒關係。')] }] },
      { t: 'talk', at: [760, 520], u: 'n_hoan', name: '蓬庵', pid: 'hoan', text: '回報蓬庵', lines: () => [
        say('hoan', '三棵都種好了？'), say('takemikazuchi', '雷劈過的地，土是熱的。樹會長得快。'),
        say('hoan', '神明也懂種樹？'), say('takemikazuchi', '劈了三千年的樹。……總要學會一件相反的事。'),
        nar('（那天晚上下了一點小雨。沒有雷。）'), say('takemikazuchi', '十年後，這裡會有樹蔭。'), say('takemikazuchi', '到時候，我再來看。')] }] },
    say('takemikazuchi', '十年後，這裡會有樹蔭。'));

  /* ---------- 役小角（隱藏）：前鬼與後鬼的工錢 ---------- */
  const meal = () => (G.RPG.d().lv || 1) * 30;
  add('enno', { id: 'hwp_enno', title: '復興・前鬼與後鬼的工錢', desc: '兩個大個子在搬石頭，搬到一半坐在地上不動了。', done: gift({ bone: 10, iron: 6 }),
    giver: { at: [1100, 440], u: 'n_handcart_porter', name: '石工頭・權太', lines: () => [
      say('石工頭・權太', '劍士……那兩個大傢伙，是你朋友帶來的吧？'), say('石工頭・權太', '城牆的石頭搬了一半，突然坐下來，說要工錢。'),
      say('enno', '前鬼、後鬼。不要丟我的臉。'), say('zenki', '主人，搬石頭的人都有工錢。'), say('goki', '……我們只要一頓飯。'),
      say('enno', '（嘆氣）修行的人，不談工錢。'), say('zenki', '可是主人，你昨天也沒吃。'),
      say('enno', '…………'), 蒼('我去茶屋張羅。')] },
    steps: [
      { t: 'talk', at: [760, 720], u: 'n_stall_vendor', name: '茶食攤', text: '到茶食攤張羅一頓飯',
        need: () => (G.RPG.d().gold || 0) >= meal(), lack: () => [say('茶食攤', '三個大個子的份量……錢不太夠呢。'), nar('（需要：錢 ' + meal() + '）')],
        lines: () => [{ do: () => { G.RPG.d().gold -= meal(); G.SAVE.markDirty(); } },
          say('茶食攤', '三人份？……不對，那兩位要算五人份。'), say('茶食攤', '飯糰、味噌湯、烤魚。湯多加一勺。'),
          nar('（蒼真提著兩個大食盒回到城牆邊。）')] },
      { t: 'talk', at: [1100, 440], u: 'n_handcart_porter', name: '石工頭・權太', text: '把飯送到城牆邊', lines: () => [
        say('zenki', '（打開食盒）……主人，有烤魚。'), say('goki', '（已經在吃了）'),
        say('enno', '（坐在石頭上，沒有動）'), 蒼('你也吃。'),
        say('enno', '……修行的人也要吃飯。'), nar('（役小角拿起一個飯糰，吃得很慢。）'),
        say('石工頭・權太', '（看著他們）……吃完了，下午還搬嗎？'), say('zenki', '搬。工錢收到了。'),
        say('goki', '明天的工錢，也是這個就好。'), say('enno', '…………'),
        say('enno', '山裡安靜。城裡吵。'), say('enno', '……偶爾吵一點也好。')] }] },
    say('enno', '山裡安靜。城裡吵。……偶爾吵一點也好。'));

  /* ---------- 落成祭：完成的委託各說一句 ---------- */
  const prev = R3.festLines;
  R3.festLines = () => { const out = [nar('（幫過忙的人，都來了。）')];
    for (const id of R3.SIDE) if (DN(id) && FEST[id]) out.push(FEST[id]);
    return out.concat(prev ? prev() : []); };
  R3.FEST = FEST;
})();
