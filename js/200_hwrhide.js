/* ==========================================================================
 * 檔案    : js/200_hwrhide.js
 * 版本    : r3.861.0  (2026-12-29)　新鏡頭用到全部地圖（第 2～12 章、探索、任務、副本、外傳、守護之龍、終章；城鎮用等比例縮小）；橋的前排欄杆會遮住人、不能站在欄杆上；地面斜線不再有鋸齒、地圖兩端不再有對稱花紋；59 張地圖改名
 * 舊版    : r3.860.0  (2026-12-29)　第 1 章新鏡頭（遠近自然縮放，走路、劇情、頭目戰同一套）；78 張地圖改好懂的名字，台詞、任務、天下爭霸據點一起改；章末由小雪帶你一起回神社、直接接後山封印檢查；披肩、古錢當場說
 * 舊版    : r3.712.0  (2026-12-12)　劇情加戲：夢的回聲、案卷補救、鬼宴開場、立約殿小雪先走、夥伴小動作、復興親手掛牌點燈
 * 舊版    : r3.709.0  (2026-12-12)　劇情修正：第9章救援只算可操作時間、小太稱呼、第一卷改寫、無名線刻名浮現小雪半身像、終卷與第十二卷玉數依實際、雷原改道／紙閣燒閣的後日、第5章扣好感改到讓權太頂罪
 * 舊版    : r3.500.0  (2026-12-06)　封務眾搬到雪見舊神社之後（yk_moved）城裡不再站
 * 舊版    : r3.307.4  (2026-12-01)　劇情點、任務人物改用人物編號綁定
 * 說明    : 兩岸城復興・小雪（依結局 4 種）、雪（雪的歸來完成）、道摩（沒被寶珠吞掉）＋封務眾三家臣。
 *           家臣任務做完後常駐：玄朔＝兩岸城私塾旁、鐵藏＝兩岸城城門口、朱鷺＝水車村。
 *           道摩被吞掉：沒有任務，落成祭有黑紙鶴。
 * 依賴    : 198_hubrestore（G.HWR3、festLines）、199_hwrside（落成祭串接）、53_quest、12_anim（G.ANIM.load）
 * ========================================================================== */
(function () {
  const R3 = G.HWR3, Q = G.QST, SC = G.SC; if (!R3 || !Q || !Q.add) return;
  const ID = 'hub_city', F = () => G.SAVE.data.flags, DN = id => Q.isDone(id);
  const say = (who, text) => ({ who, text }), nar = t => say('', t), 蒼 = t => say('soma', t);
  const open = () => R3.stage() >= 1 && DN('hwr1');
  const endK = () => F().endBreak ? 'break' : (F().ending || '');
  const doma = () => R3.cleared() && !F().domaMajinEnd;
  const gift = m => () => { const d = G.RPG.d(); d.mats = d.mats || {}; for (const k in m) d.mats[k] = (d.mats[k] || 0) + m[k]; G.SAVE.markDirty(); };
  const FEST = {};
  const NG = () => !!(G.SAVE.data && G.SAVE.data.flags && G.SAVE.data.flags.ng2_done), DM = () => NG() ? '道滿' : '道摩';   /* r3.305.1：沒解「雪的歸來」＝還是道摩（原本的半身像、原本的樣子） */
  const add = (o, need, fest, count) => { if (count !== false) R3.SIDE.push(o.id); FEST[o.id] = fest; o.ch = 12; o.reward = o.reward || { exp: 800, gold: 0 };
    if (!('map' in o.giver)) o.giver.map = ID; o.giver.need = () => open() && need(); o.steps.forEach(s => { s.map = s.map || ID; }); Q.add(o); };

  /* ---------- 站著的人（不在一般 NPC 名冊裡的：雪、道滿、封務眾） ---------- */
  const STANDS = [];
  function stand(name, key, hk, x, y, face) { G.NPC = G.NPC.filter(o => o.name !== name); const p = (SC.snap && SC.snap(x, y, 'walk', 160)) || [x, y];
    const o = { anim: key, hk, nat: 1, name, x: p[0], y: p[1], face: face || -1, _hwrS: 1 }; G.NPC.push(o);
    Promise.resolve(G.ANIM.load(key)).then(u => { if (!u || !u.act) return; o.u = u; const ks = Object.keys(u.act); o.clip = u.act.idle || u.act[ks.find(k => /idle/.test(k)) || ks[0]]; }, () => 0); return o; }
  const pos = (map, at) => { if (Array.isArray(at)) return at; const n = (SC.def && SC.def.nodes) || {}; const c = n.center || [836, 700]; return [c[0] + (at || 0), c[1]]; };
  const en0 = G.STORY.onEnter.bind(G.STORY);
  G.STORY.onEnter = function (id) { const r = en0(id); G.STORY.later(45, () => { if (SC.id !== id) return;
      for (const s of STANDS) if (s.map === id && s.when()) { const p = pos(id, s.at); const o = stand(s.name, s.key, s.hk, p[0], p[1], s.face); if (s.talk) tagOf(o, s.talk); }
      if (id === 'hub_shrine' && NG() && G.NG2 && G.NG2.chat) for (const nm of ['雪', '道滿']) { const o = G.NPC.find(n => n.name === nm && n._ng2); if (o) tagOf(o, () => G.NG2.chat()); } });
    G.STORY.later(160, () => { if (SC.id !== id || !G.NG2 || !NG() || id !== 'hub_shrine') return; for (const nm of ['雪', '道滿']) { const o = G.NPC.find(n => n.name === nm && n._ng2); if (o) tagOf(o, () => G.NG2.chat()); } }); return r; };
  /* 名牌＝可對話的點：跟著人物；同一個人身上已有任務標記時不重複 */
  let ti = {};
  function tagOf(o, talk) { const H = G.HUB; if (!H || !o) return; const id = 'hwrs:' + o.name; H.marks = H.marks.filter(m => m.id !== id);
    if ((Q.marks || []).some(m => Math.hypot(m.x - o.x, m.y - o.y) < 60) || H.marks.some(m => m.q && m.id.indexOf('hwrs:') && Math.hypot(m.x - o.x, m.y - o.y) < 60)) return;
    H.marks.push({ id, q: 1, n: o, x: o.x, y: o.y, label: o.name, kind: 'talk', main: false, run: () => { const L = talk(); if (!Array.isArray(L) || !L.length) return;
      const k = ti[o.name] = ((ti[o.name] || 0) + 1) % L.length; G.DLG.start(L[k]); } }); }
  const sg = () => R3.stage() >= 2 ? 2 : 1;
  const atQ = (qid, n) => () => Q.active(qid) && !DN(qid) && (n == null || (G.SAVE.data.qs[qid] || {}).s === n);

  /* ================= 小雪（依結局） ================= */
  add({ id: 'hwx_true', title: '復興・名字的門牌', desc: '新屋蓋好了，門牌還是空的。小雪說，她想親手寫。', done: gift({ cloth: 8, jade: 4 }),
    giver: { at: [560, 600], u: 'n_xue', name: '小雪', pid: 'xue', lines: () => [
      say('xue', '蒼真。你看，那一排新房子。'), say('xue', '門牌都還是白的。文也說，等城蓋好再一起寫。'),
      say('xue', '……我想現在就寫。'), say('xue', '我以前在神社，只認得來參拜的人。他們的名字，我都是聽來的。'),
      say('xue', '這次，我想一家一家去問。問他們叫什麼，再親手寫上去。'), 蒼('我幫你拿墨。'), say('xue', '嗯。……你拿墨，我寫字。')] },
    steps: [
      { t: 'gather', text: '陪小雪一家一家問名字', label: '問名字', spots: [
        { at: [420, 640], lines: [say('okinu', '我家？……阿絹。我先生叫五平，他在碼頭。'), say('xue', '（一筆一筆寫）五、平。……兩個名字都寫上去，好不好？'), say('okinu', '……好。')] },
        { at: [700, 720], lines: [say('yuzukichi', '柚吉！還有婆婆，梅乃！還有小黑！'), say('xue', '小黑也要寫？'), say('yuzukichi', '要！'), nar('（門牌最下面，多了一個小小的「黑」字。）')] },
        { at: [1060, 600], lines: [say('toma', '我？我住營房，不用門牌。'), say('xue', '營房也有門。'), say('toma', '……那寫「冬馬」。旁邊留一塊，給新兵。')] },
        { at: [1240, 720], lines: [say('船頭・與作', '與作。……寫大一點，我眼睛不好。'), say('xue', '這樣？'), say('船頭・與作', '（瞇著眼看了很久）……嗯。是我的名字。')] }] },
      { t: 'talk', at: [440, 520], u: 'n_xue', name: '小雪', pid: 'xue', text: '最後一塊門牌', lines: () => [
        nar('（傍晚。小雪手裡還剩一塊門牌。）'), say('xue', '這塊，是神社分社的。'), 蒼('分社的門牌，寫神社的名字？'),
        say('xue', '……我想寫我的。'), say('xue', '以前，我覺得自己是「守珠者」。名字不重要，只要寶珠在就好。'),
        say('xue', '可是今天問了一整天，每個人說自己名字的時候，都會停一下。'), say('xue', '好像在想：這個名字，還在這裡。'),
        nar('（小雪寫下兩個字。字有一點歪。）'), say('xue', '「小雪」。'), say('xue', '……蒼真，你幫我掛。我搆不到。'),
        { choice: [{ label: '把門牌掛上去', then: [nar('（門牌掛上了。風吹過，木頭輕輕敲了一下門框。）')] }] }] }] },
    () => endK() === 'true', say('xue', '門牌都掛好了。……每一塊，我都記得是誰家的。'));

  add({ id: 'hwx_break', title: '復興・遠方的信', desc: '文也收到一封信。信封上的字，蒼真認得。', done: gift({ jade: 6 }),
    giver: { at: [1000, 640], u: 'n_fumiya', name: '文也', pid: 'fumiya', lines: () => [
      say('fumiya', '蒼真大哥！有信！是從北邊來的，走了一個多月。'), say('fumiya', '署名是……小雪姊姊。'),
      nar('（信很薄。打開來，裡面夾著一個小紙包。）'),
      say('xue', '（信）蒼真：我現在在雪原。這裡很冷，可是有人在冰上釣魚，很熱鬧。'),
      say('xue', '（信）寶珠碎掉以後，那些光散到各地。我一個地方一個地方去看，都沒有變成壞東西。'),
      say('xue', '（信）聽說兩岸城在重建。我不在，有點不甘心。'),
      say('xue', '（信）紙包裡是種子。山上的老婆婆說，是一種很耐冷的花。請你種在私塾門口。'), 蒼('……私塾門口。')] },
    steps: [
      { t: 'look', at: [440, 580], label: '私塾門口', text: '把種子種在私塾門口', lines: () => [
        nar('（私塾的門柱剛刻好，門口的土還是新翻的。）'), nar('（蒼真把種子一顆一顆按進土裡。小小的，黑黑的。）'),
        say('fumiya', '（蹲在旁邊）大哥，這是什麼花？'), 蒼('不知道。她沒寫。'),
        say('fumiya', '那等開了，就知道了。'), say('fumiya', '……信的最後還有一句。我念給你聽？'),
        say('xue', '（信）等花開了，我就回來看。'), say('xue', '（信）在那之前，你們要好好吃飯。'),
        say('fumiya', '（把信折好）這封信，我要抄進《神諭之地記》。'), say('fumiya', '寫在最後一卷。……不對，寫在還沒寫完的那一卷。')] }] },
    () => endK() === 'break', say('fumiya', '（念著信）「等花開了，我就回來看。」'));

  add({ id: 'hwx_nameless', title: '復興・叫不出名字的人', desc: '梅乃婆婆說，常有個巫女來幫忙。可是誰都叫不出她的名字。', done: gift({ cloth: 6, jade: 4 }),
    giver: { at: [700, 700], u: 'n_umeno', name: '梅乃婆婆', pid: 'umeno', lines: () => [
      say('umeno', '劍士，問你一件怪事。'), say('umeno', '城裡常有一個巫女來幫忙。掃台階、疊帆布、替柚吉綁頭髮。'),
      say('umeno', '每個人都見過她。可是問她叫什麼……大家都想不起來。'), say('umeno', '我明明跟她喝過好幾次茶。'),
      蒼('…………'), say('umeno', '你知道她是誰？'), 蒼('……我知道。'), 蒼('可是名字……每次到嘴邊，就不見了。')] },
    steps: [
      { t: 'gather', text: '找她留下的痕跡', label: '看看', spots: [
        { at: [520, 560], lines: [nar('（私塾的台階。掃得很乾淨，連縫裡的灰都沒有。）'), 蒼('……她以前在神社，也是這樣掃的。')] },
        { at: [960, 600], lines: [nar('（帆布疊得整整齊齊。最上面一塊，摺成了紙鶴的樣子。）')] },
        { at: [720, 760], lines: [say('yuzukichi', '這個髮繩？巫女姊姊綁的。'), say('yuzukichi', '她叫……她叫……'), say('yuzukichi', '（皺起眉頭）奇怪，我剛剛還記得。')] }] },
      { t: 'look', at: [430, 560], label: '私塾門柱', text: '把她的名字寫在私塾門柱上', lines: () => [
        nar('（私塾的門柱上，刻著所有回來的人的名字。最上面，還空著一格。）'), 蒼('文也，借我刀。'),
        say('fumiya', '大哥要刻誰的名字？'), 蒼('一個大家都記不住的人。……我也是。'),
        say('fumiya', '那要怎麼刻？'), nar('（蒼真從懷裡拿出一張摺得很舊的紙。神社舊冊裡夾著的，上面的字被擦過好幾次，只剩一點墨痕。）'),
        蒼('照著這個刻。我記不住讀音……手好像還記得筆畫。'), nar('（蒼真一刀一刀刻下去。刻到最後一筆，刀停了。）'),
        { who: 'xue|？？？', text: '……蒼真。', ghost: 1 }, 蒼('…………'), 蒼('……我好像，認識她。'),
        nar('（那張臉只停了一下，就像水面的倒影，散開了。）'), 蒼('小……'), nar('（後面的字，怎麼也想不起來。）'),
        say('fumiya', '……「小雪」。'), say('fumiya', '好奇怪。我明明不認識這個名字，可是看著它，胸口很暖。'), 蒼('……刻在這裡，就不會不見。'),
        nar('（那天晚上，神社方向的燈亮了一下。）')] }] },
    () => endK() === 'nameless', nar('（神社方向的燈，亮了一下。）'));

  add({ id: 'hwx_storm', title: '復興・留燈', desc: '權六打好了城裡的第一盞新燈。蒼真知道該掛在哪裡。', done: gift({ ember: 8 }),
    giver: { at: [900, 560], u: 'n_t_oni_veteran', name: '鬼鍛冶權六', pid: 'gonroku', lines: () => [
      say('gonroku', '劍士。城裡第一盞新燈，打好了。'), say('gonroku', '照規矩要掛在城門。……可是孫六說，讓你決定。'),
      蒼('神社。'), say('gonroku', '神社？'), 蒼('神社門口有一盞舊燈。她走的時候，說會一直點著。'),
      say('gonroku', '（沉默了一下，把燈遞過來）……拿去。燈芯我多放了一根，燒得久。')] },
    steps: [
      { t: 'look', map: 'hub_shrine', at: 'center', label: '神社門口的燈', text: '把新燈帶去神社門口', lines: () => [
        nar('（神社門口。那盞舊燈的紙已經發黃，火還亮著，很小。）'), 蒼('……一直點著啊。'),
        nar('（蒼真把舊燈取下來。火苗晃了一下，沒有熄。）'), { choice: [{ label: '用舊燈的火點新燈', then: [nar('（他用舊燈的火，點亮了新燈。）')] }] },
        蒼('城蓋好了。……大家都回來了。'), 蒼('你說過，你在雨裡守著。現在雨停了，你也可以休息一下。'),
        nar('（新燈掛上去。光比舊燈亮，照到了石階的最下面一級。）'), 蒼('……門口的燈，我換新的了。'),
        nar('（舊燈，蒼真帶回了城裡，放在私塾的窗邊。）')] }] },
    () => endK() === 'storm', 蒼('……門口的燈，我換新的了。'));

  /* ================= 雪（雪的歸來完成） ================= */
  add({ id: 'hwx_yuki', title: '復興・三百年後的城', desc: '雪站在運河邊，看著這座城。', done: gift({ jade: 8 }),
    giver: { map: 'hub_shrine', at: 'hall_stand', dx: -150, dy: 70, name: '雪', pid: 'yuki', lines: () => [
      nar('（神社。雪坐在台階上，看著兩岸城的方向。）'),
      say('yuki', '……蒼真。'), say('yuki', '我走進寶珠的時候，這裡只有一艘渡船。'),
      say('yuki', '河這邊三戶人家，那邊兩戶。船夫是個獨眼的老人，渡一次收一把米。'),
      say('yuki', '三百年。……原來，大家把日子過成了一座城。'), 蒼('你在找什麼？'),
      say('yuki', '渡口的界石。船夫說過，石頭上刻著「此岸」兩個字，對岸那塊刻「彼岸」。'), say('yuki', '如果還在，應該在河邊。')] },
    steps: [
      { t: 'look', at: [1460, 830], label: '河邊的舊石', text: '在河邊找渡口的界石', lines: () => [
        nar('（淤泥沖走以後，河邊露出一塊長滿青苔的石頭。）'), nar('（擦掉青苔，底下有兩個很淺的字：「此岸」。）'),
        say('yuki', '（蹲下來，用手指描著字）……還在。'), say('yuki', '對岸那塊，大概早就沉到河底了。'),
        say('yuki', '蒼真。可以請權六，把它砌進新的城門嗎？'), 蒼('為什麼是城門？'),
        say('yuki', '因為以前，這裡是人上船、下船的地方。'), say('yuki', '現在，是人回家的地方。')] },
      { t: 'talk', at: [810, 330], u: 'n_t_oni_veteran', name: '鬼鍛冶權六', pid: 'gonroku', text: '請權六把界石砌進城門', lines: () => [
        say('gonroku', '三百年的石頭？'), say('gonroku', '（敲了敲）……好石頭。比城牆的石頭還硬。'),
        say('gonroku', '放在門柱底下。每個進城的人，腳都會踩過它旁邊。'),
        nar('（第二天，界石砌進了新城門的左柱下。「此岸」兩個字朝外。）'),
        say('yuki', '（站在門下）……我以前不太記得別人的名字。在寶珠裡太久了，名字都變成了光。'),
        say('yuki', '這一次，我會記得每一個名字。'), say('yuki', '從這塊石頭開始。')] }] },
    () => NG(), say('yuki', '這一次，我會記得每一個名字。'));

  /* ================= 道摩（沒被寶珠吞掉） ================= */
  STANDS.push({ map: ID, get name() { return DM(); }, get pid() { return NG() ? 'doman' : 'doma'; }, get key() { return NG() ? 'n_doman' : 'b_doma'; }, get hk() { return NG() ? 0.95 : 1.0; }, at: [1540, 820], face: -1, when: atQ('hwd_doman', 0) });
  STANDS.push({ map: 'T_ashihomura', name: '道摩', pid: 'doma', key: 'b_doma', hk: 1.0, at: [1340, 560], face: -1, when: () => doma() && !NG(), talk: () => [
    [say(NG() ? 'doman' : 'doma', '這座橋，以前我替村裡的人擔保過一次。'), say(NG() ? 'doman' : 'doma', '……他們不記得了。也好。')],
    [say(NG() ? 'doman' : 'doma', '我在這裡替人看病。不收錢，收米。'), say(NG() ? 'doman' : 'doma', '米收多了，就分給橋下那戶孩子多的。')],
    DN('hwd_toki') ? [say(NG() ? 'doman' : 'doma', '那三個人，聽說都回去了。'), say(NG() ? 'doman' : 'doma', '……謝謝你。')] : [say(NG() ? 'doman' : 'doma', '兩岸城，蓋得怎麼樣了？'), say(NG() ? 'doman' : 'doma', '……我不去。去了，有人會想起不好的事。')]] });
  add({ id: 'hwd_doman', title: '復興・河邊的醫者', desc: '有人說，夜裡有個穿黑衣的人來替傷兵換藥，不收錢。', done: gift({ bone: 8, cloth: 6 }),
    giver: { at: [620, 560], u: 'n_t_human_guard', name: '巡檢孫六', pid: 'magoroku', lines: () => [
      say('magoroku', '劍士，有件事我想請你去看看。'), say('magoroku', '救護棚那邊的傷兵說，夜裡有個穿黑衣的人來換藥。'),
      say('magoroku', '手法很好，不收錢，天亮前就走。'), say('magoroku', '……穿黑衣、會用符、懂藥。你不覺得耳熟？'),
      蒼('…………'), say('magoroku', '我不是要抓他。我只是想知道，是誰在照顧我的人。')] },
    steps: [
      { t: 'talk', at: [1540, 820], get name() { return DM(); }, get pid() { return NG() ? 'doman' : 'doma'; }, text: '夜裡，到河邊的救護棚看看', lines: () => [
        nar('（深夜。救護棚旁的河邊，有人蹲著洗布。）'), say(NG() ? 'doman' : 'doma', '……你還是來了。'),
        蒼('道摩。'), ...(NG() ? [say(NG() ? 'doman' : 'doma', '那個名字，我不用了。叫我道滿就好。')] : [say('doma', '……那個名字，現在已經沒有人怕了。'), say('doma', '我只是個看病的。')]),
        say(NG() ? 'doman' : 'doma', '寶珠的事結束以後，我在各地走。走到哪，就看到哪裡有人受傷。'), say(NG() ? 'doman' : 'doma', '……很多傷，是我的兵留下的。'),
        蒼('所以你來換藥。'), say(NG() ? 'doman' : 'doma', '換藥不能贖什麼。只是手閒著，會想事情。'),
        say(NG() ? 'doman' : 'doma', '你要帶我去見那個巡檢？……也好。該見的人，總要見。')] },
      { t: 'talk', at: [620, 560], u: 'n_t_human_guard', name: '巡檢孫六', pid: 'magoroku', get text() { return '帶' + DM() + '去見孫六'; }, lines: () => [
        nar('（天剛亮。孫六站在救護棚前，' + DM() + '站在他對面。）'), say('magoroku', '…………'),
        say('magoroku', '城破那天，我帶二十四個人出去。回來十一個。'), say(NG() ? 'doman' : 'doma', '我知道。'),
        say('magoroku', '我不會原諒你。'), say(NG() ? 'doman' : 'doma', '我也沒想要。'),
        nar('（很長的沉默。救護棚裡，有個傷兵咳嗽了一聲。）'),
        say('magoroku', '（轉過身）……昨天換的那個藥，傷口沒有再化膿。'), say('magoroku', '藥，明天也拜託你。'),
        say(NG() ? 'doman' : 'doma', '（愣了一下，低頭）……好。'),
        say(NG() ? 'doman' : 'doma', '劍士。我還有三個不聽話的家臣，散在各地。'), say(NG() ? 'doman' : 'doma', '叫他們回來幫忙，算是我欠這座城的。……可是他們不會聽我的了。'),
        say(NG() ? 'doman' : 'doma', '你去吧。他們也許會聽你的。')] }] },
    doma, () => [nar('（' + DM() + '遠遠站在河邊，沒有走近。）'), say(NG() ? 'doman' : 'doma', '我只是來看看。……城，很好。')]);

  /* ---- 封務眾：玄朔 ---- */
  STANDS.push({ map: 'W_R12_03', name: '玄朔', pid: 'gensaku', key: 'b_fumu_gensaku', hk: 1.0, at: 120, face: -1, when: atQ('hwd_gensaku', 0) });
  STANDS.push({ map: ID, name: '玄朔', pid: 'gensaku', key: 'b_fumu_gensaku', hk: 1.0, at: [360, 600], face: 1, when: () => (DN('hwd_gensaku') || !!F().fumuWake) && !F().yk_moved, talk: () => sg() < 2 ? [
    [say('gensaku', '護宅符，今天又寫了十二張。')], [say('gensaku', '墨是新的。……手還不習慣。')], [say('gensaku', '文也問我，符上的字為什麼要寫這麼慢。'), say('gensaku', '……因為寫快了，像在趕人走。')]] : [
    [say('gensaku', '文也的字，比我的難看。'), say('gensaku', '……可是比我的有力。')], [say('gensaku', '私塾的門樑，那張「守」還在。'), say('gensaku', '風吹不掉。我寫得很用力。')]] });
  add({ id: 'hwd_gensaku', title: '復興・封符的另一種用法', get desc() { return DM() + '說，玄朔在月下小社替亡者封靈。'; }, done: gift({ jade: 6, ember: 4 }),
    giver: { get map() { return NG() ? 'hub_shrine' : 'T_ashihomura'; }, get at() { return NG() ? 'hall_stand' : [1340, 560]; }, get dx() { return NG() ? -230 : 0; }, get dy() { return NG() ? 90 : 0; }, get name() { return DM(); }, get pid() { return NG() ? 'doman' : 'doma'; }, lines: () => [
      say(NG() ? 'doman' : 'doma', '玄朔在月下小社。仗打完以後，他一個人留在那裡，替死在那裡的人封靈。'),
      say(NG() ? 'doman' : 'doma', '他話少，符用得比我好。……你跟他說，城裡需要符。'), 蒼('城裡需要符？'), say(NG() ? 'doman' : 'doma', '他會懂的。')] },
    steps: [
      { t: 'talk', map: 'W_R12_03', at: 'center', dx: 120, name: '玄朔', pid: 'gensaku', text: '到月下小社找玄朔', lines: () => [
        nar('（月下小社。每一座石燈籠上，都貼著一張封符。）'), say('gensaku', '……是你。'),
        say('gensaku', '這裡死了很多人。兩邊都有。我封了一百四十七張。'), 蒼(DM() + '叫你回城。'),
        say('gensaku', '回城做什麼。我的符，只會封東西。'), 蒼('那就封別的東西。'),
        蒼('城裡的新房子，樑上都要有一張符。封火、封風、封小偷。'), say('gensaku', '……護宅符。'),
        say('gensaku', '那是給活人用的。我沒寫過。'), 蒼('現在可以寫。'),
        say('gensaku', '（看著手裡的符很久）……墨要用新的。舊的墨，是寫給死人的。')] },
      { t: 'gather', text: '和玄朔把護宅符貼上新屋的樑', label: '貼護宅符', spots: [
        { at: [460, 620], lines: [nar('（阿絹家的樑。玄朔寫字很慢，一筆都不斷。）')] },
        { at: [760, 700], lines: [nar('（梅乃婆婆家。）'), say('umeno', '這位先生，要不要喝茶？'), say('gensaku', '……不了。'), say('umeno', '那我泡好放著。')] },
        { at: [1100, 640], lines: [nar('（米倉。）'), say('gensaku', '這張封鼠。……不算封靈。')] }] },
      { t: 'look', at: [430, 560], label: '私塾', text: '玄朔還有一張符', lines: () => [
        nar('（傍晚。玄朔站在私塾門口，手裡多了一張符。）'), 蒼('那張給誰？'),
        say('gensaku', '……沒人請我寫。'), say('gensaku', '可是孩子們在這裡念書。'),
        nar('（他把符貼在私塾的門樑上。符上寫的不是「封」，是「守」。）'),
        say('fumiya', '先生，你的字很好看。可以幫我抄書嗎？'), say('gensaku', '…………'), say('gensaku', '……抄什麼書。'),
        say('fumiya', '《神諭之地記》！'), say('gensaku', '（停了一下）……那本書裡，有我們嗎？'), say('fumiya', '有。我會寫進去的。')] }] },
    () => doma() && DN('hwd_doman'), null);

  /* ---- 封務眾：鐵藏 ---- */
  STANDS.push({ map: 'W_R12_01', name: '鐵藏', pid: 'tetsuzo', key: 'b_fumu_tetsuzo', hk: 1.05, at: 160, face: -1, when: atQ('hwd_tetsuzo') });
  STANDS.push({ map: ID, name: '鐵藏', pid: 'tetsuzo', key: 'b_fumu_tetsuzo', hk: 1.05, at: [930, 330], face: -1, when: () => (DN('hwd_tetsuzo') || !!F().fumuWake) && !F().yk_moved, talk: () => sg() < 2 ? [
    [say('tetsuzo', '冬馬那傢伙，又站歪了！')], [say('tetsuzo', '旗子？收在營房。'), say('tetsuzo', '竿子在鷹架上，你抬頭就看得到。')], [say('tetsuzo', '鐵藏隊今天扛了四十根木頭！'), say('tetsuzo', '……吃了三鍋飯。')]] : [
    [say('tetsuzo', '吃飯了沒？我們隊一天三頓！')], [say('tetsuzo', '冬馬說要教我站崗。'), say('tetsuzo', '我說我站得比他直。……還在比。')]] });
  add({ id: 'hwd_tetsuzo', title: '復興・旗竿與鷹架', desc: '月下鳥居一帶，有一群浪人在搶米。帶頭的扛著一根大旗竿。', done: gift({ iron: 12, bone: 6 }),
    giver: { get map() { return NG() ? 'hub_shrine' : 'T_ashihomura'; }, get at() { return NG() ? 'hall_stand' : [1340, 560]; }, get dx() { return NG() ? -230 : 0; }, get dy() { return NG() ? 90 : 0; }, get name() { return DM(); }, get pid() { return NG() ? 'doman' : 'doma'; }, lines: () => [
      say(NG() ? 'doman' : 'doma', '鐵藏在月下鳥居。聽說他帶著一群沒地方去的浪人，在山裡搶米。'),
      say(NG() ? 'doman' : 'doma', '……他不會傷人。他只是不知道，仗打完了要做什麼。'), say(NG() ? 'doman' : 'doma', '他嗓門大，脾氣直。先打一場，他才肯聽。')] },
    steps: [
      { t: 'kill', map: 'W_R12_01', at: 'center', n: 5, foes: ['nobushi', 'bandit_knife'], text: '在月下鳥居打退搶米的浪人' },
      { t: 'talk', map: 'W_R12_01', at: 'center', dx: 160, name: '鐵藏', pid: 'tetsuzo', text: '找扛旗的鐵藏', lines: () => [
        say('tetsuzo', '喂！打我的人，打得很開心嘛！'), 蒼('你們搶了三個村子的米。'),
        say('tetsuzo', '……餓的。'), say('tetsuzo', '道摩大人不要我們了，家也沒了。不搶，吃什麼？'),
        蒼(DM() + '叫你回城。'), ...(NG() ? [say('tetsuzo', '道滿？……那個老頭現在叫道滿？')] : [say('tetsuzo', '師父？……師父叫我們回去？')]),
        蒼('兩岸城在蓋房子。缺扛木頭的人。'), say('tetsuzo', '扛木頭？我？'), 蒼('還有你這群人。管飯。'),
        say('tetsuzo', '（看了看身後那群浪人，大家都在看他）……管飯？'), 蒼('一天三頓。'),
        say('tetsuzo', '（把旗竿往地上一插）好！鐵藏隊，下山！')] },
      { t: 'look', at: [820, 420], label: '最高的鷹架', text: '回城，看鐵藏扛木頭', lines: () => [
        nar('（兩岸城。一群浪人扛著木頭，跟著足輕一起喊號子。）'),
        say('toma', '那個大嗓門是誰！吵死了！'), say('tetsuzo', '你才吵！你是守門的？守門的站那麼歪！'),
        say('toma', '你說什麼！'), nar('（兩個人吵了一個下午。木頭倒是一根都沒少扛。）'),
        say('tetsuzo', '劍士，鷹架缺一根長竿。'), say('tetsuzo', '（把自己的旗竿拆下旗子，遞過去）……用這個。'),
        蒼('這是你的旗。'), say('tetsuzo', '旗子收起來就好。竿子拿來撐屋頂，比插在山上有用。'),
        nar('（那天傍晚，城裡最高的鷹架，是鐵藏的旗竿。）')] }] },
    () => doma() && DN('hwd_gensaku'), null);

  /* ---- 封務眾：朱鷺 ---- */
  STANDS.push({ map: ID, name: '朱鷺', pid: 'toki', key: 'b_fumu_toki', hk: 1.0, at: [1470, 420], face: -1, when: atQ('hwd_toki') });
  STANDS.push({ map: 'W_R01_01', name: '朱鷺', pid: 'toki', key: 'b_fumu_toki', hk: 1.0, at: -260, face: 1, when: () => (DN('hwd_toki') || !!F().fumuWake) && !F().yk_moved, talk: () => [
    [say('toki', '……看什麼。渡口很閒。')], [say('toki', '小貓？……長大了一點。'), say('toki', '才沒有特地回去看。')], [say('toki', '梅乃婆婆的味噌湯……'), say('toki', '普通而已。……普通好喝。')]] });
  add({ id: 'hwd_toki', title: '復興・屋頂上的貓', get desc() { return DM() + '說，朱鷺一直在城東的屋頂上看著。'; }, done: gift({ cloth: 8, bone: 6 }),
    giver: { get map() { return NG() ? 'hub_shrine' : 'T_ashihomura'; }, get at() { return NG() ? 'hall_stand' : [1340, 560]; }, get dx() { return NG() ? -230 : 0; }, get dy() { return NG() ? 90 : 0; }, get name() { return DM(); }, get pid() { return NG() ? 'doman' : 'doma'; }, lines: () => [
      say(NG() ? 'doman' : 'doma', '朱鷺不用找。她一直都在。'), say(NG() ? 'doman' : 'doma', '城東的屋頂上。從城開始清理那天，她就在那裡看。'),
      say(NG() ? 'doman' : 'doma', '……嘴巴很壞。別當真。')] },
    steps: [
      { t: 'talk', at: [1470, 420], name: '朱鷺', pid: 'toki', text: '到城東的屋頂下', lines: () => [
        say('toki', '（從屋頂上探出頭）看什麼？'), 蒼(DM() + '叫你回城幫忙。'),
        say('toki', '幫忙？這種城，燒了活該。'), say('toki', '燒成那樣還要蓋回來，蠢死了。'),
        蒼('那你為什麼每天在這裡看？'), say('toki', '……看你們有多蠢。'),
        nar('（她轉身跳到另一個屋頂，不見了。）')] },
      { t: 'look', at: [600, 740], label: '柚吉家的牆角', text: '夜裡，柚吉說屋頂上有人', lines: () => [
        say('yuzukichi', '（小聲）劍士哥哥！你看屋頂！'),
        nar('（月光下，一個人影從屋頂輕輕跳下來，嘴裡叼著一條魚。）'),
        nar('（她把魚放在牆角的木箱旁。箱子裡，小黑的三隻小貓擠成一團。）'),
        say('toki', '（蹲著，小聲）……吃吧。你們的媽媽笨，抓不到魚。'), say('yuzukichi', '（跑出去）大姊姊！'),
        say('toki', '（嚇得跳起來）——！誰是大姊姊！'), say('yuzukichi', '你每天晚上都來餵小貓對不對！我看到三次了！'),
        say('toki', '……我是在、在檢查這座城的防備有多爛。'), say('yuzukichi', '那小貓呢？'), say('toki', '…………')] },
      { t: 'talk', at: [700, 700], u: 'n_umeno', name: '梅乃婆婆', pid: 'umeno', text: '梅乃婆婆聽到聲音出來了', lines: () => [
        say('umeno', '這麼晚了，在吵什麼？'), say('umeno', '（看了朱鷺一眼）……你就是那個餵貓的姑娘？'),
        say('toki', '我不是——'), say('umeno', '吃過飯了沒？'), say('toki', '……關你什麼事。'),
        say('umeno', '那就是沒吃。進來。'), say('toki', '我說了不——'),
        nar('（梅乃婆婆已經拉著她的袖子進屋了。）'), nar('（半個時辰後，屋裡傳來朱鷺的聲音：「……味噌湯，再一碗。」）'),
        say('toki', '（出門時，頭也不回）水車村的渡口缺人看。我去那裡。'), say('toki', '……小貓長大以前，我會回來看。')] }] },
    () => doma() && DN('hwd_tetsuzo'), null);

  /* ---------- 落成祭 ---------- */
  const prev = R3.festLines;
  R3.festLines = () => { let out = prev ? prev() : [];
    for (const id in FEST) if (DN(id) && FEST[id]) out = out.concat(typeof FEST[id] === 'function' ? FEST[id]() : FEST[id]);
    if (DN('hwd_gensaku') && DN('hwd_tetsuzo') && DN('hwd_toki')) out.push(nar('（玄朔、鐵藏、朱鷺走到河邊，站在' + DM() + '面前。）'), say('tetsuzo', '……師父。'), say('toki', '城，很好。'), say('gensaku', '……很好。'), say(NG() ? 'doman' : 'doma', '（很久沒有說話）……嗯。'));
    if (R3.cleared() && F().domaMajinEnd) out.push(nar('（一隻黑色的紙鶴，停在新城門的樑上。）'));
    return out; };
  R3.FEST2 = FEST;
})();
