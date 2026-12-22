/* ==========================================================================
 * 檔案    : js/255_xue_trip.js
 * 版本    : r3.827.0  (2026-12-22)　小雪：旅途話題超過三段改開旅途頁
 * 舊版    : r3.713.0  (2026-12-12)　報告收尾：開場先提失蹤、田埂、狐嫁停頓、筆跡伏筆、立約殿與尾聲精簡、城戰喘息、心結兩套門檻、外傳接回主線、守島碑、旅途日誌、雪與道滿等重逢後才在場
 * 舊版    : r3.558.0  (2026-12-08)　外傳台詞：小雪改成一起同行的口吻
 * 舊版    : r3.399.0  (2026-12-04)　新增：小雪進度對話（吸血鬼篇 K33～K39、希臘線 K40～K45）；神社選單合併成一項「聊聊旅途的事」
 * 說明    : ・神社找小雪：原本的「聊聊外傳的事」（北歐，231）、「聊聊島上的事」（對馬・壹岐，237）收進同一項「聊聊旅途的事」，
 *             點進去再選：北歐／對馬・壹岐／吸血鬼／希臘（只列已經有話可說的）。
 *           ・吸血鬼、希臘：只說目前最新的一段；說過的段只重複小雪最後一句（同 231／237）。〔真〕句真結局後才出現。
 *           ・真結局前就玩過這兩篇（vp_preTrue／ol_preTrue）：看完真結局後，子選單多一項「雪與道滿：海那邊的事」補說〔真〕句，看一次。
 * 台詞    : 2026-12-04_2215_XUE_TALK_VP_OL_v1
 * 旗標    : vp_k、ol_k（說過的段）、vp_preTrue、ol_preTrue、vpol_truek
 * 依賴    : 58_forge（shrineCh）、231_gaiden2、237_ts_story（原選單項目）
 * ========================================================================== */
'use strict';
(function () {
  const F = () => G.SAVE.data.flags, say = (who, text) => ({ who, text }), nar = t => ({ who: '', text: t });
  const gdTrue = () => !!((F().endSeen_true || F().ending === 'true') && F().ng2_done);   /* r3.713.0：雪與道滿要等「雪的歸來」之後才在場 */
  const tl = s => s.split('／').map(x => { const m = x.match(/^(〔真〕)?([^：]+)：(.*)$/); if (!m) return nar(x); return m[1] ? (gdTrue() ? say(m[2], m[3]) : null) : say(m[2], m[3]); }).filter(Boolean);
  const tru = s => s.split('／').map(x => { const m = x.match(/^〔真〕([^：]+)：(.*)$/); return m ? say(m[1], m[2]) : null; }).filter(Boolean);
  const fieldN = () => ['ol_minotaur', 'ol_medusa', 'ol_chimera'].filter(k => F()[k]).length;
  const VP = [
    ['K39', () => F().vp_end, '小雪：伊莎貝拉船長說，她的船以後是你的船？／小雪：那下次出海，換我掌舵看看……只掌一下就好。／小雪：（翻開日誌）「異國的吸血鬼，天亮的時候化成了灰。村子的人，終於可以睡了。」……這樣寫，可以嗎？'],
    ['K38', () => F().vp_dracula, '小雪：德古拉說，他給了大家「永遠」。／小雪：一直活著，看身邊的人一個一個走掉……那不是永遠，是一直在送別。／〔真〕雪：我等過三百年。……等待和永遠，是不一樣的東西。／〔真〕道滿：……嗯。'],
    ['K37', () => F().vp_forest, '小雪：狼人、會吃屍體的鬼……那片森林好可怕。／小雪：小屋牆上的字，是留給後來的人的吧。／小雪：寫字的人……後來有沒有逃出來呢。'],
    ['K36', () => F().vp_village, '小雪：一整個村子……一個晚上。／小雪：（很久沒說話）……馬可的表姊，那張照片，要記得還給他。／小雪：今晚神社點燈的時候，我替霍爾頓的人多點一盞。不知道他們看不看得到，可是……總要有人點。'],
    ['K35', () => F().vp_hunter, '小雪：專門獵吸血鬼的人……一個用鞭子，一個用光的魔法。／小雪：西方也有像神社一樣，守著夜晚的人呢。／小雪：（小聲）不知道他們累的時候，有沒有人做飯給他們吃。'],
    ['K34', () => F().vp_island, '小雪：船壞了，還漂到地圖上沒有的島……我到現在還覺得在作夢。／小雪：……我們每次出門，都會遇到神社的書裡沒寫的東西。／小雪：那顆會響的大石頭，我有點在意。像有人在很遠的地方，一直敲門。'],
    ['K33', () => F().vp_open, '小雪：伊莎貝拉船長的故鄉……在海的另一邊，好遠。／小雪：（塞給大家一人一個小布包）大蒜。神社的書上說，西方的鬼怕這個。……味道好重，對不起。／〔真〕道滿：鬼怕的不是大蒜，是不怕牠的人。']];
  const OL = [
    ['K45', () => F().ol_end, '小雪：你真的打贏宙斯大人了……他還笑著說「好久沒這麼痛快」。神明也會開心呢。／小雪：（寫日誌）「異國的雷神，笑聲很大。」……建御雷大人看到這句，會不會生氣？／〔真〕道滿：他不會。他也在笑。'],
    ['K44', () => F().ol_arena, '小雪：三個地方都平息了……然後，宙斯大人要親自跟你比試？！／小雪：（深呼吸）……好。去吧。可是對神明也不准逞強。／小雪：打不贏就認輸，認輸不丟臉。'],
    ['K43', () => fieldN() > 0, '小雪：牛頭的怪物、蛇髮的女人……牠們最後的樣子，一點都不像壞人。／小雪：被關太久、被怕太久，誰都會變成那樣吧。／小雪：……謝謝你送牠們去休息。'],
    ['K42', () => F().ol_temple, '小雪：雲上面的神殿，十二座王座……／小雪：眾神之父說需要凡人幫忙……神明也會這樣說嗎。／小雪：（想了一下）我們神社的神明，大概也常常這樣想吧。只是不好意思說。／〔真〕雪：神會變弱，是因為沒人記得。……所以神社要一直有人在。'],
    ['K41', () => F().ol_gate, '小雪：大石頭一裂開，裡面全是光的陣……／小雪：神社的書說，這種門只開給被叫到名字的人。……蒼真，你被誰叫了呢。'],
    ['K40', () => (F().ol_stone || 0) > 0, '小雪：發著微光的白色小石頭？給我看看——／小雪：（貼在耳邊）……好像有人在說話。很遠、很溫柔的聲音。／小雪：不是壞的東西。可是，它在等你。']];
  function pickLines(K, key) { const k = K.find(x => x[1]()); if (!k) return null; const seen = F()[key] = F()[key] || {}, L0 = tl(k[2]);
    if (seen[k[0]]) return [L0.filter(x => x.who === '小雪').pop() || L0[L0.length - 1]]; seen[k[0]] = 1; G.SAVE.markDirty(); return L0; }
  /* 真結局前玩過 → 真結局後補說：已走到的段裡所有〔真〕句 */
  setInterval(() => { try { const f = F(); if (!f || gdTrue()) return; if (f.vp_open && !f.vp_preTrue) { f.vp_preTrue = 1; G.SAVE.markDirty(); } if (f.ol_stone_seen && !f.ol_preTrue) { f.ol_preTrue = 1; G.SAVE.markDirty(); } } catch (x) {} }, 2000);
  const trueLines = () => { const f = F(), L = []; for (const [K, pre] of [[VP, 'vp_preTrue'], [OL, 'ol_preTrue']]) if (f[pre]) for (const k of K.slice().reverse()) if (k[1]()) L.push(...tru(k[2])); return L.length ? [nar('（雪和道滿聽小雪說了海那邊的事。）')].concat(L) : null; };
  const run = l => ({ do: () => { const x = typeof l === 'function' ? l() : l; if (x) G.DLG.start(x); } });
  (function hk() { const FG = G.FORGE; if (!FG || !FG.shrineCh) return setTimeout(hk, 120); const ch0 = FG.shrineCh.bind(FG);
    FG.shrineCh = function () { const L0 = ch0.apply(this, arguments), f = F(), sub = [];
      const take = lb => { const i = L0.findIndex(o => o && o.label === lb); return i >= 0 ? L0.splice(i, 1)[0] : null; };
      const gd = take('聊聊外傳的事'), ts = take('聊聊島上的事');
      if (gd) sub.push({ label: '北歐', then: gd.then }); if (ts) sub.push({ label: '對馬・壹岐', then: ts.then });
      if (f.vp_open && VP.some(x => x[1]())) sub.push({ label: '吸血鬼', then: [run(() => pickLines(VP, 'vp_k'))] });
      if (f.ol_stone_seen && OL.some(x => x[1]())) sub.push({ label: '希臘', then: [run(() => pickLines(OL, 'ol_k'))] });
      { const jl = () => { const L = [nar('（小雪翻開旅途日誌，一頁一頁念給你聽。）')]; for (const [K, key] of [[VP, 'vp_k'], [OL, 'ol_k']]) { const seen = f[key] || {}; for (const k of K.slice().reverse()) if (seen[k[0]] && k[1]()) L.push(...tl(k[2])); } return L.length > 1 ? L : null; };   /* r3.713.0：看過的旅途對話，都能回看 */
        if ((f.vp_k && Object.keys(f.vp_k).length) || (f.ol_k && Object.keys(f.ol_k).length)) sub.push({ label: '翻旅途日誌', then: [run(jl)] }); }
      if (gdTrue() && (f.vp_preTrue || f.ol_preTrue) && !f.vpol_truek && trueLines()) sub.push({ label: '雪與道滿：海那邊的事', then: [run(() => { const l = trueLines(); if (l) { F().vpol_truek = 1; G.SAVE.markDirty(); } return l; })] });
      if (!sub.length) return L0;
      if (sub.length > 3 && G.INKP && G.INKP.xueTrip) return [{ label: '聊聊旅途的事', then: [{ do: () => G.STORY.later(2, () => G.INKP.xueTrip(sub)) }] }].concat(L0);   /* r3.827.0：超過三段改開旅途頁（451） */
      return [{ label: '聊聊旅途的事', then: [nar('（要聊哪一段旅途？）'), { choice: sub.concat([{ label: '算了', then: [] }]) }] }].concat(L0); }; })();
  G.XUETRIP = { VP, OL, pickLines, trueLines };
})();
