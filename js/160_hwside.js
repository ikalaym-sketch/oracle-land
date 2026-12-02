/* ==========================================================================
 * 神諭之地 重製版 — 160_hwside.js
 * Version : r3.307.4  (2026-12-01)　劇情點、任務人物改用人物編號綁定
 * 舊版    : r3.306.2  (2026-12-01)　台詞改用人物編號（第三批）
 * 舊版    : r3.165.0  (2026-11-27)　r3.165.0：全境動員加兩站——城東請鎌鼬三兄弟（決戰援軍）、運河碼頭當面請河童大將
 * 舊版    : r3.164.0  (2026-11-27)
 * 變更    : r3.164.0 新增。兩岸城重建後的支線（劇本 2026-11-27_2110_HUB_REBUILD_SIDE_v1）：
 *           ・hw_names「門柱上的名字」：13 名陣亡足輕裡，有 3 個人名字下面不知道該刻什麼 → 去水車村、葦穗村、神社找認識他們的人
 *             → 私塾門柱刻字過場；孫六念完名字，把隊長交給冬馬
 *           ・hw_kuro「小黑回家」：柚吉的貓每晚溜出去 → 城東廢屋裡有 3 隻失去主人的小貓；做過「貓又的主人」時貓又現身
 *           ・城中送禮：重建後在兩岸城直接找鎌鼬長兄、河童大將說話、送禮（好感照算；第一次有搬家感言）
 * 依賴    : 53_quest（Q.add）、143_yaff（YAFF.gifts／addAff／GIFT）、159_hubwar3（hwRes 住民、HW.phase）、52_hub（marks）
 * ========================================================================== */
'use strict';
(function () {
  const Q = G.QST, SC = G.SC, H = G.H, HUB = G.HUB, HW = G.HW; if (!Q || !Q.add || !HW) return;
  const F = () => G.SAVE.data.flags, say = (who, text) => ({ who, text }), nar = t => say('', t), act = fn => ({ do: fn });
  const DN = id => Q.isDone(id), ID = 'hub_city';
  const inP = id => !!(G.PARTY && G.PARTY.list && G.PARTY.list.some(m => m.id === id)), P = (id, who, t) => inP(id) ? [say(who, t)] : [];
  const 雪 = t => say('xue', t), 丸 = t => say('shiro', t), 蒼 = t => say('soma', t);
  const after9 = () => DN('hw9');

  /* ======================= 一、門柱上的名字 ======================= */
  const FALLEN = ['源三', '茂作', '清吉', '小六', '彌助', '與平', '松吉', '喜三郎', '半次', '伊之助', '辰五郎', '留吉', '才藏'];
  Q.add({ id: 'hw_names', ch: 12, title: '門柱上的名字', desc: '文也要把十三個名字刻上私塾的門柱。每個名字下面，還要刻一句話。', reward: { exp: 900, gold: 600 },
    giver: { map: ID, at: 'center', dx: -220, u: 'n_fumiya', name: '文也', pid: 'fumiya', need: after9, lines: () => [
      nar('（私塾燒剩的門柱前，文也蹲在地上，膝蓋上攤著帳冊。門柱已經刨平了，一個字都還沒刻。）'),
      say('fumiya', '蒼真。……你來得正好。'), say('fumiya', '十三個人。孫六隊長說，名字刻在私塾門口，讀書的孩子每天經過，就會記得。'),
      say('fumiya', '可是我不想只刻名字。名字下面，我想刻一句話——他是什麼樣的人。'), 蒼('你問過了嗎？'),
      say('fumiya', '十個人都問到了。有人的娘說他怕黑，有人的兄弟說他吃飯最慢……'), say('fumiya', '剩下三個——源三、茂作、清吉。隊上的人只說「是個好人」。'),
      say('fumiya', '「是個好人」……刻在門柱上，誰都一樣。那不是他們。'), 雪('（蹲下來，看著帳冊上空著的三行）……我們去問。一定有人記得。'),
      say('fumiya', '源三以前在茶食攤擺攤，跟水車村賣糰子的是老對頭。茂作是共岸東村的人。清吉……隊上的人說，他每天晚上都去神社。')] },
    steps: [
      { t: 'talk', map: 'W_R01_01', at: 'center', dx: 160, u: 'n_stall_vendor', name: '賣糰子的與吉', text: '到水車村，打聽源三', lines: () => [
        nar('（水車旁的小攤子，一個老頭在包糰子。聽到源三的名字，他的手停了。）'), say('賣糰子的與吉', '……源三啊。'),
        say('賣糰子的與吉', '他在城裡賣糰子的時候，跟我搶了十年生意。搶不過，就每串多插一顆。'), say('賣糰子的與吉', '孩子手上沒錢的，他也給。給完了再罵自己笨。'),
        蒼('他為什麼去當足輕？'), say('賣糰子的與吉', '說是攤子被鬼族的小崽子偷了，氣不過，想去「討個公道」。'),
        say('賣糰子的與吉', Q.choice('c8_feast') !== 'peace' ? '……結果呢？宵禁那陣子，有個鬼族的孩子躲在城裡，他還偷偷塞了一串糰子給人家。我看見的。' : '……結果呢？人鬼夜市那晚，鬼族的孩子擠到他攤子前，他二話不說，塞了一串最大的。我看見的。'), say('賣糰子的與吉', '（把一串糰子放進你手裡）刻這個吧。「每串多一顆」。')] },
      { t: 'talk', map: 'W_R02_01', at: 'center', dx: -140, u: 'n_t_human_carrier', name: '茂作的哥哥', text: '到共岸東村，打聽茂作', lines: () => [
        nar('（東村的河堤上，一個老人坐著修燈籠。燈罩上的紙，糊了一層又一層。）'), say('茂作的哥哥', '茂作是我弟弟。從小就怕黑。'),
        say('茂作的哥哥', '怕到什麼地步？晚上起來尿尿，都要我陪。……四十歲了，還是怕。'), 蒼('怕黑的人，為什麼會當足輕？'),
        say('茂作的哥哥', '因為他每天晚上都去巡街。……城裡的路燈，有一半是他點的。巡檢沒叫他點，他自己點。'),
        say('茂作的哥哥', '他說：「我怕黑，別人也怕吧。」'), say('茂作的哥哥', '那一夜……城裡的燈全滅了。我聽逃出來的人說，最後還亮著的那一盞，是他手上的。'),
        ...P('shiro', '白丸', '……記住了。「替怕黑的人點燈」。')] },
      { t: 'talk', map: 'hub_shrine', at: 'center', dx: 180, u: 'n_chogaku', name: '澄岳', pid: 'chogaku', text: '回神社，打聽清吉', lines: () => [
        say('chogaku', '清吉？……那孩子每晚都來。不是來拜神，是來掃參道。'), say('chogaku', '我問他為什麼。他說他娘在東村，眼睛不好，可是每個月十五都要來神社上香。'),
        say('chogaku', '「石階滑，我娘會跌。」他就這麼掃了三年。'), 雪('（看著參道的石階）……我每天走這條路。從來不知道是誰掃的。'),
        say('chogaku', '他十七歲。是那一夜第一個衝去河岸的。……孫六說，攔都攔不住。'), say('chogaku', '他說：「河那邊是我娘回城的路。」')] },
      { t: 'cut', map: ID, text: '回私塾，把三句話告訴文也', lines: () => [
        say('fumiya', '（聽完，一個字一個字寫進帳冊）……「每串多一顆」。「替怕黑的人點燈」。「替娘掃石階」。'), say('fumiya', '……這才是他們。'),
        nar('（三天後。私塾的門柱刻好了。十三個名字，每個名字下面一行小字。城裡的人陸陸續續來看。）'),
        nar('（孫六帶著十一個倖存的足輕走來，手臂上的布換成了新的。他站在門柱前，很久沒有說話。）'),
        say('magoroku', '……都在這裡了。'), act(() => { G.UI.banner('私塾的門柱', FALLEN.join('・')); }),
        say('magoroku', FALLEN.slice(0, 7).join('。') + '。'), say('magoroku', FALLEN.slice(7).join('。') + '。'),
        say('magoroku', '（把刀插在門柱前）……你們守的城，回來了。'),
        say('magoroku', '冬馬。'), say('toma', '在！'), say('magoroku', '從今天起，巡檢的隊長是你。'),
        say('toma', '隊長，你的手還吊著——'), say('magoroku', '所以才交給你。'), say('magoroku', '……這隻手，以後拿筆。我替文也記城裡的事。'),
        say('fumiya', '（愣住，然後笑了）……孫六大人的字，我看過。很醜。'), say('magoroku', '哼。'),
        雪('（站在門柱前，看著那一行「替娘掃石階」）……蒼真。下個月十五，我想去參道上掃一次。'), 蒼('我陪妳。'),
        act(() => { F().toma_captain = 1; G.SAVE.markDirty(); })] }],
    after2: { map: ID, at: 'center', dx: -220, u: 'n_fumiya', name: '文也', pid: 'fumiya', lines: () => [say('fumiya', ['孩子們上學前，會先摸一下門柱。不知道是誰教的。', '孫六大人的字真的很醜。可是他記得比我還仔細。', '名字刻下去，就不會被奪走了。……我是這麼相信的。'][Math.floor(Math.random() * 3)])] } });

  /* ======================= 二、小黑回家 ======================= */
  Q.add({ id: 'hw_kuro', ch: 12, title: '小黑回家', desc: '柚吉的貓小黑，每天晚上都會溜出去，天亮才回來。', reward: { exp: 700, gold: 400 },
    giver: { map: ID, at: 'center', dx: 260, u: 'n_yuzukichi', name: '柚吉', pid: 'yuzukichi', need: after9, lines: () => [
      say('yuzukichi', '蒼真大人！小黑又不見了！'), say('umeno', '（從屋裡探出頭）別吵，天亮就回來了。'),
      say('yuzukichi', '可是每天都這樣！晚上跑出去，回來的時候，嘴邊都是魚刺。我們家沒有魚！'),
      say('umeno', '……那幾天城裡沒人，牠大概在外頭學壞了。'), 雪('（蹲下來）柚吉，小黑出去的時候，往哪個方向？'),
      say('yuzukichi', '城東！橋那邊！……我想跟，婆婆不讓。'), 蒼('今晚我們跟去看看。')] },
    steps: [
      { t: 'look', map: ID, at: 'east_arrival', dx: -180, label: '城東的廢屋', text: '夜裡，跟著小黑到城東', lines: () => [
        nar('（夜裡。一隻黑貓從屋簷上跳下來，沿著橋、穿過還沒修好的巷子，鑽進一間燒掉一半的屋子。）'),
        nar('（屋裡傳來細細的叫聲。三隻小貓擠在破櫃子裡，小黑把嘴裡的魚放在牠們面前。）'),
        雪('（小聲）……牠在養牠們。'), 丸('這三隻的味道……是城東染坊的貓。染坊的老師傅，那一夜沒逃出來。'),
        ...(DN('c9_s_cat') ? [nar('（屋頂上，一雙發光的眼睛。）'), say('nekomata', '……喵。被你們找到了。'),
          say('nekomata', '封城那幾天，城裡的貓都躲進井裡。是我帶的路。這三隻太小，跳不下去，小黑就每晚叼魚上來。'),
          say('nekomata', '三百年前，我也叫小黑。……現在換牠替別人守門了。'), 雪('……你一直在城裡？'),
          say('nekomata', '主人說過，城裡的孩子哭的時候，要有一隻貓陪著。……我只是照做。')]
          : [nar('（小黑抬頭看了你們一眼，沒有跑。牠把最大的那條魚，推到最小的那隻面前。）'), 蒼('……牠知道我們不會搶。')]),
        蒼('帶回去吧。柚吉會想見牠們的。')] },
      { t: 'cut', map: ID, text: '把小貓帶回柚吉家', lines: () => [
        nar('（天亮。柚吉打開門，看見小黑嘴裡叼著一隻小貓，身後跟著兩隻。）'), say('yuzukichi', '……小黑？這、這是你的孩子嗎？'),
        雪('不是牠的孩子。是牠撿的。……那一夜之後，這三隻沒有家了。'), say('umeno', '（沉默了一下）……染坊的貓。'),
        say('umeno', '老德……阿紺的師父。那老頭子脾氣壞，可是最疼貓。冬天自己少蓋一條被子，也要給貓墊窩。'), say('yuzukichi', '婆婆……可以養嗎？我會餵！我每天都會餵！'),
        say('umeno', '……家裡的門燒了，牆還在。多三隻，擠得下。'), say('yuzukichi', '那我要取名字！這隻叫小雪，這隻叫白丸，這隻叫——'),
        say('shiro', '……不准。'), say('yuzukichi', '……那叫老德。三隻都叫老德好不好？'), 雪('（笑出來）……好。這樣老德爺爺就有人記得了。'),
        ...(DN('c9_s_cat') ? [nar('（屋簷上，貓又打了個呵欠，轉身走了。尾巴尖在晨光裡晃了一下。）')] : []),
        act(() => { F().kuro_home = 1; G.SAVE.markDirty(); })] }],
    after2: { map: ID, at: 'center', dx: 260, u: 'n_yuzukichi', name: '柚吉', pid: 'yuzukichi', lines: () => [say('yuzukichi', ['三隻老德今天都吃完了！小黑都讓牠們先吃。', '婆婆說老德們很吵。可是她每天都偷偷多放一條魚。', '蒼真大人，你要摸摸看嗎？最小的那隻會咬人。'][Math.floor(Math.random() * 3)])] } });

  /* ======================= 三、城中送禮（鎌鼬長兄、河童大將） ======================= */
  const MOVE = { '鎌鼬長兄': [say('kamaitachi|鎌鼬長兄', '（在東面街口，替弟弟們捆屋頂要用的繩子）……蒼真。'), say('kamaitachi|鎌鼬長兄', '山裡的風比較乾淨。這裡的風，有魚味、有炭味，還有人吵架的聲音。'),
      say('kamaitachi|鎌鼬長兄', '……可是這裡的人，會說謝謝。我們幫忙綁屋頂，隔壁的老太太每天送一碗湯。'), say('kamaitachi|鎌鼬長兄', '小太說得對。人類，不全是拿刀的。'), say('kamaitachi|鎌鼬長兄', '有空就來坐。三弟的藥，城裡的人也能用。')],
    '河童大將': [say('kappa_general', '（在碼頭邊甩乾頭上的水）喔！恩人！'), say('kappa_general', '城裡的河，比山裡的難清多了！泥裡什麼都有——鍋子、木屐、還有一把刀。'),
      say('kappa_general', '可是你知道嗎？清完那一段，碼頭的小孩全跑來看我。不是怕我，是看我！'), say('kappa_general', '河童在這裡，是「清河的大將」。……嘿嘿。比在山裡當「拉人腳的妖怪」好多了。'),
      say('kappa_general', '要比相撲隨時來！碼頭這裡夠寬！')] };
  const IDLE = { '鎌鼬長兄': ['屋頂綁好了。風一吹，瓦片就不會掉。', '弟弟們又去偷晒的柿子了……這次是人家請他們吃的。'], '河童大將': ['今天撈到一個鍋，洗乾淨送給隔壁了。', '城裡的黃瓜比較貴……可是阿常婆婆每天送一條。'] };
  function talkRes(n) { const Y = G.YAFF; if (!Y) return; const k = 'reloc_' + (n === '鎌鼬長兄' ? 'kama' : 'kappa'), first = !F()[k], g = Y.gifts(), have = (g[n] || 0) > 0, lv = Y.lvOf(Y.aff(n));
    const base = first ? MOVE[n].concat([act(() => { F()[k] = 1; G.SAVE.markDirty(); })]) : [say(n, IDLE[n][Math.floor(Math.random() * IDLE[n].length)])];
    G.DLG.start(base.concat([say('', '好感 Lv' + lv + '（' + Y.aff(n) + '）'), { choice: [
      { label: have ? '送禮・' + Y.GIFT[n] + ' ×' + g[n] : '送禮（身上沒有' + Y.GIFT[n] + '）', then: have ? [act(() => { g[n]--; Y.addAff(n, 3); G.SAVE.markDirty(); }), 蒼('這是給你的，' + Y.GIFT[n] + '。'),
        say(n, n === '鎌鼬長兄' ? '……飯糰。城裡的米比山裡的白。三弟一定會很高興。……我也是。' : '黃瓜！你果然懂我！……城裡的黃瓜，貴得要命呢。')]
        : [say(n, n === '鎌鼬長兄' ? '不用帶東西。……來坐就好。' : '沒黃瓜也沒關係！來比相撲！')] },
      { label: '離開', then: [] }] }])); }
  function resMarks() { if (SC.id !== ID || !F().hw_reloc || HW.phase() !== 'retaken' || !HUB.marks) return; if (Q.active('c12_m2')) { HUB.marks = HUB.marks.filter(m => !/^res:/.test(m.id)); return; }   /* 全境動員來請人時，先不出送禮標記（不重疊） */
    for (const o of G.NPC) { if (!o.hwRes || !o.u || !(o.name === '鎌鼬長兄' || o.name === '河童大將')) continue; const id = 'res:' + o.name;
      if (HUB.marks.some(m => m.id === id)) continue; HUB.marks.push({ id, hw: 1, x: o.x, y: o.y, n: o, label: o.name + '・說話／送禮', kind: 'talk', run: () => talkRes(o.name) }); } }
  const st0 = G.STORY.step.bind(G.STORY); let tk = 0; G.STORY.step = function () { st0(); if (++tk % 45 === 0) try { resMarks(); } catch (e) { console.warn('hwside', e); } };
  /* ======================= 四、全境動員：城東的鎌鼬、碼頭的河童大將 ======================= */
  { const q = Q.by.c12_m2; if (q && !q._hw) { q._hw = 1; const sk = () => !F().hw_reloc;
    q.steps.push({ t: 'talk', map: ID, at: 'east_arrival', dx: -110, u: null, name: '鎌鼬三兄弟', text: '到城東請鎌鼬三兄弟助陣', skip: sk, lines: () => [
        蒼('鎌鼬長兄。最後一仗，我想請你們三兄弟一起。'), say('kamaitachi|鎌鼬長兄', '……你不用請。'),
        say('kamaitachi|鎌鼬長兄', '城門前那一夜，我們站在人類的屋頂上。風裡有燒焦的味道，也有人在念名字。'),
        say('kamaitachi|鎌鼬長兄', '那時候就決定了。這座城的風，我們守。……大禍津日要吹滅它，得先過我們三個。'),
        nar('（屋頂上，次兄把鐮刀磨得發亮。三弟一聲不響，把藥袋塞得鼓鼓的。）'), 雪('三弟……那些藥，是給大家的？'),
        say('kamaitachi|鎌鼬長兄', '也給妳。妳的手要是又透明了，三弟說他有辦法。……我是不信，不過他很堅持。'),
        ...P('kuzuha', '葛葉', '鎌鼬跟狐族，終於站在同一邊了。……山裡的老傢伙們聽到，大概會嚇一跳。'),
        act(() => { F().kama12 = 1; G.SAVE.markDirty(); G.UI.banner('鎌鼬三兄弟', '決戰時會趕來助陣'); })] });
    q.steps.push({ t: 'talk', map: ID, at: 'east_arrival', dx: -200, dy: 136, u: null, name: '碼頭的河童大將', text: '到運河碼頭請河童大將助陣', skip: sk, lines: () => [
        say('kappa_general', '（從運河裡探出頭，甩得你一身水）恩人！長者跟我說了——要打最後一場？'),
        say('kappa_general', '城門前那一仗，我把火車澆熄了。這一次，我要把大禍津日那張臉，澆到它睜不開眼！'),
        蒼('你的皿還沒長好。'), say('kappa_general', '皿裂了才好，水從縫裡噴出來，更有力！'), say('kappa_general', '……騙你的。可是河童不會在這種時候躲回河裡。'),
        say('kappa_general', '城裡的小孩叫我「清河的大將」。……大將，就要站在最前面。'),
        act(() => { F().kappaGen12 = 1; G.SAVE.markDirty(); })] }); } }
  G.HWSIDE = { talkRes, FALLEN };
})();
