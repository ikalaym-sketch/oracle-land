/* =====================================================================
 * 149_main1.js
 * 版本    : r3.867.0  (2026-12-30)　人物站位、名牌與對話修正；21 位居民換新圖（頭身比例修正，阿紺、平八的娘、阿鈴、阿春、權太、小太郎、小六改用自己的圖，小六加半身像）；神木大小；外傳隊友台詞；測試頁新增立體模型感開關（預設關）
 * 舊版    : r3.866.0  (2026-12-29)　五段一直跑的地圖（第7章追長壁姬、第10章逃往神社、外傳黑松林、終章地宮崩塌、龍的體內）、14張分層地圖縮圖修正
 * 舊版    : r3.861.0  (2026-12-29)　新鏡頭用到全部地圖（第 2～12 章、探索、任務、副本、外傳、守護之龍、終章；城鎮用等比例縮小）；橋的前排欄杆會遮住人、不能站在欄杆上；地面斜線不再有鋸齒、地圖兩端不再有對稱花紋；59 張地圖改名
 * 舊版    : r3.860.0  (2026-12-29)　第 1 章新鏡頭（遠近自然縮放，走路、劇情、頭目戰同一套）；78 張地圖改好懂的名字，台詞、任務、天下爭霸據點一起改；章末由小雪帶你一起回神社、直接接後山封印檢查；披肩、古錢當場說
 * 舊版    : r3.854.0  (2026-12-27)　物件不再補成人（渡口的船頭、漁網、攤子）；船頭的紙人移到岸邊、追的時候有標記和箭頭；八岐大蛇秒殺打不死；巡山排到回禮之後、鎌鼬長兄會幫忙打；拿掉城北多餘的告示
 * 舊版    : r3.847.0  (2026-12-26)　第 5 批任務改版：第 3、7、10、11、12 章的玩法與台詞；演出撞圖改排隊；城中一日不會卡住；水妖會搶竹筒
 * 說明    : 劇情補完・主線第 1 批（第 4、6、7、8 章）。
 *           ‧ 第 4 章「夢中的後山」（c4_dream）：小雪的夢，白衣的巫女問 3 題，答案決定小雪醒來的話；伏筆第 11 章遺物（後山封印石下的匣子，c11_s_relic）。
 *           ‧ 第 6 章「古約的幻影」：松林山坡（W_R06_06）隨機 3 隻前章頭目幻影（60% 血），各留一句古約。
 *           ‧ 第 7 章「城裡的紙人」：兩岸城 5 處（米埠、雨廊、布街、倉道、渡口）燒掉紙人，才去紙閣。
 *           ‧ 第 7 章「護送渡船夫」：倉庫巷・高倉（W_R07_06B）護送宗八到東口，3 波敵人，宗八有血條，倒下重來。
 *           ‧ 第 8 章「茨木的試刀」：楓谷村（W_R08_01）茨木切磋（60% 血，打掉一半就收手），結果影響赴宴台詞。
 *           ‧ 用 53_quest 的 fn 步驟；只在對應地圖、對應步驟時運作。
 * 依賴    : 53_quest、54_story_a/b、26_boss（B.start）、20_npc（G.AMB）、52_hub（HUB.travel）
 * ===================================================================== */
(function () {
  const Q = G.QST, B = G.BOSS, SC = G.SC, H = G.H, ctx = G.ctx; if (!Q || !Q.by.c6_m3) return;
  const F = () => G.SAVE.data.flags, C = k => Q.choice(k), qc = () => (G.SAVE.data.qc = G.SAVE.data.qc || {});
  const say = (who, text) => ({ who, text }), act = fn => ({ do: fn }), nar = t => say('', t);
  const later = (n, f) => G.STORY.later(n, f), HUB = () => G.HUB;
  const pick = (k, v) => act(() => { qc()[k] = v; G.SAVE.markDirty(); });

  /* ================= 第 4 章：夢中的後山 ================= */
  const Qs = (key, q, opts, tail) => ({ choice: opts.map(([label, v, resp]) => ({ label, then: [pick(key, v), ...resp].concat(tail || []) })) });
  function dreamTalk() {
    const end = [say('yuki|白衣的巫女', '我在後山封印石的底下，埋了一樣東西給她。'), say('yuki|白衣的巫女', '等她真的撐不下去的那一天，帶她去拿。'),
      say('xue', '等一下！妳到底是誰？為什麼妳跟我長得——'), nar('（她終於微微側過頭。你只看見一縷頭髮，和小雪的一模一樣。）'),
      say('yuki|白衣的巫女', '……雪。我的名字，也叫雪。'), nar('（四周的顏色像被水沖淡一樣，一點一點褪去——）')];
    const q3 = [say('yuki|白衣的巫女', '最後一個問題。'), say('yuki|白衣的巫女', '你會一直陪著她嗎？'),
      Qs('c4_dream3', 3, [['會。', 'yes', [say('yuki|白衣的巫女', '……那就好。這句話，要記得比她還久喔。')]],
        ['我不知道。但現在，我會。', 'now', [say('yuki|白衣的巫女', '誠實的孩子。「現在」也很好——很多人，連現在都給不了。')]],
        ['這要問她自己想不想。', 'ask', [nar('（小雪抓著你袖子的手，握得更緊了。）'), say('yuki|白衣的巫女', '……你看，她已經回答你了。')]]], end)];
    const q2 = [say('yuki|白衣的巫女', '第二個問題。'), say('yuki|白衣的巫女', '如果有一天，要守住所有人，就必須有一個人走進寶珠裡，再也回不來。你會怎麼做？'),
      Qs('c4_dream2', 2, [['找別的方法。一定有別的方法。', 'other', [say('yuki|白衣的巫女', '……當年，也有人這樣說過。'), say('yuki|白衣的巫女', '他找了很久、很久。找到頭髮都白了。')]],
        ['如果那是她自己的決定，我會陪她走到最後。', 'respect', [say('yuki|白衣的巫女', '……謝謝你。'), say('yuki|白衣的巫女', '那一晚，沒有人陪我走到最後。')]],
        ['讓我代替她。', 'replace', [say('yuki|白衣的巫女', '不行喔。'), say('yuki|白衣的巫女', '被留下來的人，會比走進去的人，痛上更久更久。')]]], q3)];
    return [nar('（後山的天空是暗紫色的。沒有風，沒有蟲鳴，連你自己的腳步聲都聽不見。）'),
      say('xue', '蒼真？……你真的來了。'), say('xue', '這裡是我的夢。每次都是這裡，每次她都站在那裡。'),
      nar('（試煉石前，站著一個穿白衣的女人。她背對著你們，一動也不動。）'),
      say('yuki|白衣的巫女', '神社來了新的守護者啊。'), say('yuki|白衣的巫女', '我有三件事想問你。不用想太久，照你心裡的話說就好。'),
      say('yuki|白衣的巫女', '第一個問題——你為什麼，會留在神社？'),
      Qs('c4_dream1', 1, [['因為小雪需要有人守著。', 'guard', [say('yuki|白衣的巫女', '……你說話的樣子，跟他好像。')]],
        ['一開始，只是剛好路過。', 'pass', [say('yuki|白衣的巫女', '路過的人，很少會留下來。'), say('yuki|白衣的巫女', '可是你留下來了。')]],
        ['我想知道，神社到底在守什麼。', 'know', [say('yuki|白衣的巫女', '那就看清楚吧。'), say('yuki|白衣的巫女', '看清楚以後，也許你會想逃。逃也沒關係，只是……別一聲不響地走。')]]], q2)];
  }
  function wake() { const a2 = C('c4_dream2'), a3 = C('c4_dream3');
    return [nar('（天亮了。你在門口醒來，脖子痠得抬不起頭。小雪蹲在你面前，手裡捧著一碗熱茶。）'),
      say('xue', '……你真的在門口守了一整晚。'),
      a2 === 'respect' ? say('xue', '夢裡你說，會陪我走到最後。……我其實很怕那個「最後」。可是聽你那樣說，好像就沒有那麼怕了。')
        : a2 === 'replace' ? say('xue', '夢裡你說要代替我。……不可以喔。你要是不見了，我會很生氣，比生氣還要生氣。')
          : say('xue', '夢裡你說「一定有別的方法」。我醒來的時候，第一次覺得，那句話好像是真的。'),
      a3 === 'now' ? say('xue', '還有，你說「現在會」。……那我們就先把現在過好吧。') : a3 === 'ask' ? say('xue', '你說要問我自己……我想。我想要有人陪。') : say('xue', '還有……謝謝你說「會」。我會記住的。'),
      say('xue', '她說她也叫「雪」。還說在後山封印石的底下，埋了東西給我。'), say('xue', '可是封印石……是不能隨便動的。'),
      say('shiro', '（白丸趴在門邊，一隻耳朵動了動。）……她說了，等妳撐不下去的那天。在那之前，就讓它好好睡著吧。'),
      say('xue', '……嗯。'), say('xue', '那、那先吃早飯吧！我去煮粥。這次不會再煮焦了……大概。'),
      act(() => { G.SAVE.data.xueLove = (G.SAVE.data.xueLove || 0) + 1; G.SAVE.markDirty(); })]; }
  let dream = false;
  Q.add({ id: 'c4_dream', ch: 4, main: true, postBoss: true, title: '夢中的後山', desc: '小雪說，她又要做那個夢了。', reward: { exp: 220 },
    need: () => Q.isDone('c4_after') && !F().ch6,
    steps: [{ t: 'talk', map: 'hub_shrine', at: 'xue_stand', name: '小雪', pid: 'xue', text: '入夜後，去看看小雪', lines: [
      say('xue', '蒼真，你還沒睡啊。'), say('xue', '……老實說，我有點不敢睡。一閉上眼睛，就會回到那片雷原，那個白衣的女人一直站在那裡。'),
      say('xue', '她從來不回頭。我叫她，她也不理我。'), say('soma', '那今晚我守在門口。妳做夢的時候，我就在外面。'),
      nar('（小雪抱著膝蓋靠在柱子上，過了好一會兒，才小聲開口。）'), say('xue', '蒼真……如果我在夢裡走丟了，你會來找我嗎？'),
      say('soma', '會。'), say('xue', '……嗯。晚安。'), nar('（夜風吹過鳥居。你靠著門柱坐下，眼皮越來越重——）')] },
      { t: 'fn', map: 'hub_shrine', text: '睡著了', run: (q, done) => { dream = true; F().dream4 = 1; G.SAVE.markDirty(); done(); HUB().travel(0, '……醒過來的時候，你站在後山。', [], 'hub_mountain'); } },
      { t: 'talk', map: 'hub_mountain', at: 'stone_stand', dx: -220, dy: 60, u: 'n_xue', name: '白衣的巫女', pid: 'yuki', text: '走近白衣的背影', lines: dreamTalk },
      { t: 'fn', map: 'hub_mountain', text: '夢醒', run: (q, done) => { F().dream4 = 0; dream = false; G.SAVE.markDirty(); done(); HUB().travel(0, '……', [], 'hub_shrine'); } },
      { t: 'cut', map: 'hub_shrine', lines: wake }] });
  /* 夢境濾鏡（只在夢裡的後山） */
  const dw0 = G.drawWorld; G.drawWorld = function () { dw0.apply(this, arguments);
    if (SC.id !== 'hub_mountain' || !F().dream4) return; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const W = ctx.canvas.width, Hh = ctx.canvas.height;
    ctx.fillStyle = 'rgba(30,14,60,.42)'; ctx.fillRect(0, 0, W, Hh);
    const g = ctx.createRadialGradient(W / 2, Hh / 2, Hh * 0.25, W / 2, Hh / 2, Hh * 0.85); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(8,4,20,.7)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, Hh); ctx.restore(); };
  /* 夢裡的巫女：背對、半透明 */
  const ls0 = G.lootStep; let tk = 0;
  G.lootStep = function () { ls0.apply(this, arguments); tk++;
    if (SC.id === 'hub_mountain' && F().dream4 && tk % 10 === 0) { const m = Q.marks.find(k => k.id === 'c4_dream:s'); if (m && m.n) { m.n.face = 1; m.n.alpha = 0.8; m.n.pace = 0; } }
    if (SP) spStep(); if (ES) esStep(); };

  /* ================= 第 6 章：古約的幻影 ================= */
  const PH = [['kama', '鎌鼬長兄的幻影', '風不屬於任何人。借了山路的人，要記得把路讓回來。', () => say('soma', '竹林那條路，村裡的人現在都會繞開鼬窩走。')],
    ['kappa', '河童大將的幻影', '河的兩岸，原本就是同一條水。', () => say('soma', '共岸的水閘，現在是兩村一起開、一起關。兩邊的孩子會坐在閘上釣魚。')],
    ['kyubi', '白九尾的幻影', '人有人的夜，狐有狐的夜。互不驚擾，各自安睡。', () => say('kuzuha', '……母親大人以前，也常常這樣說。')],
    ['raiju', '雷獸王的幻影', '雷是天借給地的。借了，就要還。', () => C('c4_well') === 'divert' ? say('soma', '我們還在還。礦場只取多出來的那一份。') : say('soma', '井封了。雷，已經回到天上去了。')],
    ['oni', '鬼王的幻影', '火是大家一起點的。所以灶前，要留一個位置。', () => say('soma', '炭里的共灶，現在留了。')]];
  function phantoms(q, done) {
    const list = PH.slice().sort(() => Math.random() - 0.5).slice(0, 3); let i = 0;
    const one = () => { if (SC.id !== 'W_R06_06') return; if (i >= list.length) { G.DLG.start([nar('（最後一道幻影散去。坡道的盡頭，雲海翻湧。）'), say('xue', '牠們……好像不是來阻止我們的。'),
        say('shiro', '是來確認的。確認這世上，還有人記得當初說好的事。'), say('soma', '那就帶著這些話，去見八岐。')], done); return; }
      const [id, nm, line, reply] = list[i++], D = B.DEF[id]; if (!D) return one();
      Promise.all([B.load(id), G.ASSET.enemies(D.foes || [])]).then(() => { if (SC.id !== 'W_R06_06') return; const p = SC.snap(H.x + 240 * (H.x < SC.def.w / 2 ? 1 : -1), H.y, 'open', 300) || [H.x + 200, H.y];
        const enc = B.start(id, { x: p[0], y: p[1], lv: (SC.def.lv || 1) + 1, sub: '幻影・古約的記憶', onWin: () => later(20, () => G.DLG.start([say(nm, '「' + line + '」'), reply(), nar('（幻影化成一縷霧，被風吹散。）')], () => later(40, one))) });
        if (enc) { enc.name = nm; for (const u of enc.units) { u.hp = Math.round(u.hpMax * 0.6); u.alpha = 0.85; } } }, () => one()); };
    G.DLG.start([nar('（坡道上起了霧。霧裡浮出幾個熟悉的身影——都是你們一路上打倒過的對手。）'), say('xue', '那是……鎌鼬？還有河童大將……可是牠們不是都已經……'),
      say('shiro', '是幻影。古約被撕散的時候，當年立約者的記憶，也跟著散了出來。'), say('kuzuha', '八岐吞的是「過錯」，這些幻影是「約定」。牠們想知道，我們記不記得當初是怎麼了結的。'),
      say('soma', '那就一個一個回答。')], () => later(30, one)); }
  { const q = Q.by.c6_m3; q.steps.push({ t: 'fn', map: 'W_R06_06', text: '在松林山坡，面對古約的幻影', run: phantoms }); }

  /* ================= 第 7 章：城裡的紙人 ================= */
  /* r3.854.0：小船停在渡口石階旁（原本畫在橋下，站在調查點看不到）。紙人跳船時鏡頭轉過去；沿走得到的路跑（橋斷了就繞北邊的橋）；「紙人」標記從頭到尾跟著牠 */
  const BOAT = [1296, 734];
  function dollRun(S) { const H = G.H, lift = 25, deck = [BOAT[0] + 24, BOAT[1] + 2], bad = !!(G.HUBV && G.HUBV.bridgeBad && G.HUBV.bridgeBad());
    /* 每一段的終點＝牠停下來等人的地方；[x, y, 1]＝只是路過，不停 */
    const LEG = (bad ? [[1310, 420, 1], [1200, 338], [1046, 420, 1], [1040, 616]] : [[1230, 628, 1], [1040, 620]]).concat([[814, 470], [560, 612], [330, 606], [700, 620, 1], [806, 800]]);
    const pud = S.img('a/p/objs/tide_puddle.webp'); S.prop('a/p/objs/obj_carrier_boat.webp', BOAT[0], BOAT[1]); const pap = S.prop('a/p/objs/obj_paper_doll_on.webp', deck[0], deck[1], { bob: -lift });
    S.draw('g', c => { const m = pud(); if (!m) return; const w = G.HERO_H * SC.depth(824) * 2.4, h = w * m.height / m.width; c.drawImage(m, 806 - w / 2, 826 - h / 2, w, h); });
    let d = null, mk = null, leg = -1, pts = [], go = 0, wt = 0, lost = 0;
    const kd = () => G.HERO_H * SC.depth(d.y), far = () => Math.hypot(H.x - d.x, (H.y - d.y) * 1.4) / kd(), next = () => { leg++; pts = path([d.x, d.y], LEG[leg]); };
    const burn = () => { S.rm('r'); d.face = H.x < d.x ? -1 : 1; S.say([nar('（紙人停在水窪前面，不敢過去。牠回過頭，把臉遮住了。）'), say('xue', '……牠怕。'), say('soma', '我知道。')], () => {
        S.fx('fx_common', 'skill_fire_ground_a', { x: d.x, y: d.y, size: G.HERO_H * 1.3, by: 'w', anc: 'b', tpf: 3, add: 1 }); S.smoke(d.x, d.y, 1.2);
        S.later(26, () => { S.drop(d); S.say([nar('（火光一閃。）'), say('soma', '下一次，別再被折成人了。'), say('shigure', '（追過來，眨了眨眼，眼神清楚了一點）……謝了。撐了十幾年的船，這是第一次差點忘記怎麼划槳。'),
          say('shigure', '要去紙閣的話，路上小心。那裡的紙，比這張多上一萬倍。')], () => S.end()); }); }); };
    const run = () => S.every(() => { if (!d || leg >= LEG.length) return; mk.x = d.x; mk.y = d.y;
      if (!go) { d.st = 'idle'; d.face = H.x < d.x ? -1 : 1; wt++; if (far() < 1.9) { go = 1; wt = 0; next(); } else if (wt > 300 && far() > 20 && !lost) { lost = 1; S.say([nar('（紙人鑽進屋簷下，不見了。過了一會兒，又從另一頭探出頭來。）')]); } return; }
      const t = pts[0], dx = t[0] - d.x, dy = t[1] - d.y, D = Math.hypot(dx, dy), v = 3.0 * SC.depth(d.y); d.st = 'walk'; if (Math.abs(dx) > 2) d.face = Math.sign(dx);
      if (S.t % 12 === 0) S.fx('x2_core', 'fx_dust', { x: d.x, y: d.y, size: G.HERO_H * 0.5, by: 'w', tpf: 3, a: 0.4, layer: 'g' });
      if (D > v) { d.x += dx / D * v; d.y += dy / D * v; return; } d.x = t[0]; d.y = t[1]; pts.shift(); if (pts.length) return;
      if (leg === LEG.length - 1) { leg++; d.st = 'idle'; mk.hit = undefined; mk.run = () => { if (S.on && !G.DLG.active()) burn(); }; return; }
      if (LEG[leg][2] || far() < 3.2) next(); else go = 0; });
    /* 跳上岸 → 跑一小段（鏡頭跟著）→ 說話 → 開始追 */
    const jump = () => { const x0 = d.x, y0 = d.y, x1 = 1390, y1 = 706; let t = 0; const f = S.every(() => { t++; const q = Math.min(1, t / 22); d.x = x0 + (x1 - x0) * q; d.y = y0 + (y1 - y0) * q; d.z = lift * (1 - q) + Math.sin(q * Math.PI) * 26; d.st = 'walk'; if (q < 1) return; S.off(f); d.z = 0;
        mk = S.pt('r', d.x, d.y, '紙人', () => {}, { obj: null, free: 1 }); mk.hit = false; go = 1; next(); run(); let n = 0; const g = S.every(() => { S.cam(d.x, d.y - 30); if (++n < 64) return; S.off(g);
          S.say(Q.Lx(nar('（紙人沒有等火。牠跳下船頭，跑了。）'), Q.ifp('hayate', '哈！終於有一個會跑的！')), () => S.cam()); }); }); };
    S.say([say('shigure', '船頭那張紙，是今天早上才出現的。我本來想撕掉，可是手一碰到，就忘了自己要做什麼。')], () => { S.drop(pap); d = S.pet('shikigami_doll', deck[0], deck[1], 0.8, { face: 1, z: lift }); S.smoke(deck[0], deck[1] - lift, 0.8); S.cam(BOAT[0] + 40, BOAT[1] - 30); S.later(44, jump); }); }
  { const q = Q.by.c7_m2, i = q.steps.findIndex(s => s.map === 'W_R07_05');
    q.steps.splice(i < 0 ? q.steps.length : i, 0,
      { t: 'cut', map: 'Q_coast_cliff_muster', lines: [say('fumiya', '走私的船上，除了黑紙，還有一份名單。'), say('fumiya', '米埠、雨廊、布街、倉道、渡口……五個地方，每個地方後面都畫了一個小小的人形。'),
        say('xue', '是紙人放在城裡的位置……蒼真，我們先回城裡。紙閣不會跑，可是城裡的人會被換掉。')] },
      { t: 'gather', map: 'hub_city', text: '燒掉城裡的 5 張紙人', spots: [
        { at: [1430, 812], label: '米埠的米袋', lines: [nar('（米袋堆裡夾著一張人形的紙，紙上用細筆寫著「搬運工・阿吉」。）'), nar('（你點火燒了它。紙人扭了一下，化成灰。）'),
          Object.assign(say('akichi', '……我、我剛剛在幹嘛？我記得我在扛米，然後……就什麼都想不起來了。'), { pid: 'porter_akichi' }), say('xue', '沒事了。你只是做了一個很長的夢。回家喝碗熱湯吧。')] },
        { at: [1078, 470], label: '雨廊的屋簷', lines: [nar('（屋簷下貼著一張紙人。外面在下雨，它卻一點都沒濕。）'), say('fumiya', '雨淋不濕的紙……這種紙，我只在紙閣的禁書目錄上看過。'),
          nar('（紙人燒起來的時候，發出很細很細的哭聲。）'), say('xue', '……它們也會痛嗎？'), say('fumiya', '我不知道。但寫它的人，一定從來沒想過這個問題。')] },
        { at: [300, 612], label: '布街的黑布', lines: [say('okon', '你們在找紙人？……我店裡那捆黑布底下，好像有東西在動。'), nar('（布底下壓著一張紙人，紙做的手裡，還拿著一根針。）'),
          say('okon', '它……在幫我縫衣服？'), say('soma', '它在學妳。學得越像，就越能取代妳。'), nar('（阿紺把針拿了回來，握得很緊。）'), say('okon', '……我自己的衣服，我自己縫。謝謝你們。')] },
        { at: [1500, 322], label: '倉道的門縫', lines: [nar('（倉庫的門縫裡塞滿了紙人，一張疊著一張，像在排隊。）'), say('shiro', '……好多。牠們在等。等城裡的人睡著。'),
          nar('（你把整疊紙點燃。火光一下子照亮了整條倉道。）'), say('shiro', '這下，今晚大家可以安心睡了。')] },
        /* r3.847.0：船頭這一張會跑，追到水窪邊才燒得到（dollRun） */
        { at: BOAT, hit: [1388, 716], pin: 1, label: '渡口的船頭', play: (q9, f) => G.QSTAGE.scene({ q: q9, done: f, quiet: false }, dollRun) }] },
      { t: 'cut', map: 'hub_city', lines: [say('fumiya', '五張都燒掉了。紙閣那邊……應該已經感覺到了。'), say('kagetsuna', '城裡的人，我會一戶一戶去看。你們去吧——把源頭處理掉。')] }); }

  /* ================= 第 7 章：護送渡船夫 ================= */
  const EMAP = 'W_R07_06B'; let ES = null;
  function escort(q, done) { G.DLG.start([nar('（巷子的盡頭傳來喊聲。一個中年船夫抱著船槳，被幾個紙兵逼到牆角。）'), say('sohachi', '別、別過來！我只是個撐船的！'),
      say('soma', '宗八？你怎麼在這裡？'), say('sohachi', '是你們！……長壁姬把渡口所有的船都燒了，只剩我藏起來的那一艘。'),
      say('sohachi', '要去月下渡口，只能搭我的船。可是那些紙兵一直跟著我……'), say('xue', '我們陪你過去。你跟緊蒼真，不要停下來。'),
      say('sohachi', '……好。我這條老命，就交給你們了。')], () => G.QSTAGE ? esConvoy(done) : esStart(done)); }
  /* r3.796.0：改用 356 護送隊——紙兵會衝著宗八去、宗八遇敵會停下縮著；上方「宗八安危」條；結尾台詞照舊 */
  function esConvoy(done) { G.QSTAGE.convoy({ map: EMAP, path: ['west_arrival', 'center', 'east_arrival'], speed: 0.8, title: '護送渡船夫', sub: '紙兵一直跟著宗八', barLabel: '宗八安危', failTitle: '宗八倒下了', hitOrb: ['x2_core', 'fx_hit_blunt'],
      members: [{ u: 'n_sohachi', name: '宗八', pid: 'sohachi', off: 0, lead: 1 }], sfx: ['fx_foeorb', 'dark', '230,225,210', 0.8],
      ambush: [0.12, 0.45, 0.75].map((at, i) => ({ at, foes: ['shikigami', 'kinkasa'], n: 3 + i, side: i === 1 ? 'front' : undefined, elite: i === 2, title: '紙兵追上來了', sub: '第 ' + (i + 1) + ' 波' })),
      lines: { start: '……走、走吧。', wait: '等、等等我！', low: '紙、紙割到手了……', end: '……到了。到了！' },
      outro: [say('sohachi', '（宗八扶著牆喘了好一會兒，才把船槳扛回肩上。）'), say('sohachi', '船就藏在前面的蘆葦裡。今晚月亮很亮，看得見水路。'),
        say('sohachi', '……我撐了一輩子的船，第一次有人為了我這種小人物拚命。'), say('xue', '宗八先生的船，是我們唯一的路呀。'), say('sohachi', '哈……說得也是。上船吧。這一趟，不收錢。')] }, done); }
  function esStart(done) { const d = SC.def, n0 = d.nodes || {}, a = n0.west_arrival || [124, 545], b = n0.east_arrival || [d.w - 124, 545];
    const s0 = SC.snap(a[0] + 80, a[1], 'open', 120) || a;
    G.AMB.add('n_sohachi', s0[0], s0[1], { name: '宗八', pid: 'sohachi', hold: true }).then(n => { if (!n) return; n.keep = 1; n.x = s0[0]; n.y = s0[1]; const bb = SC.snap(b[0] - 60, b[1], 'open', 160) || b; ES = { n, a: s0, b: bb, hp: 100, wave: 0, done, t: 0, P: path(s0, bb), pi: 0 }; G.UI.banner('護送宗八', '帶他走到巷子東口'); }); }
  /* 沿可走遮罩找路（BFS，開始時算一次） */
  function path(a, b) { const k = SC.def.mask; if (!k) return [b]; const W = k.w, Hh = k.h, s = k.s, c = p => [Math.min(W - 1, Math.max(0, p[0] / s | 0)), Math.min(Hh - 1, Math.max(0, p[1] / s | 0))];
    const [sx, sy] = c(a), [tx, ty] = c(b), prev = new Int32Array(W * Hh).fill(-1), q = [sy * W + sx]; prev[q[0]] = q[0];
    const ok = i => k.m[i] && k.d[i] >= 2;
    for (let h = 0; h < q.length; h++) { const i = q[h]; if (i === ty * W + tx) break; const x = i % W, y = i / W | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= Hh) continue; const j = ny * W + nx; if (prev[j] >= 0 || !ok(j)) continue; prev[j] = i; q.push(j); } }
    let i = ty * W + tx; if (prev[i] < 0) return [b]; const out = []; while (i !== prev[i]) { out.push([(i % W) * s + s / 2, (i / W | 0) * s + s / 2]); i = prev[i]; } out.reverse();
    return out.filter((p, j) => j % 6 === 5 || j === out.length - 1); }
  function esReset() { const e = ES; for (const o of G.E) if (o.esc && o.st !== 'dead') { o.hp = 0; o.st = 'dead'; } e.n.x = e.a[0]; e.n.y = e.a[1]; e.hp = 100; e.wave = 0; e.pi = 0; G.UI.toast('宗八倒下了……重新來過'); }
  function esStep() { const e = ES, n = e.n; if (SC.id !== EMAP || !G.AMB.list.includes(n)) { ES = null; return; } if (G.DLG.active()) return; e.t++;
    const foes = G.E.filter(o => o.esc && o.st !== 'dead'), near = foes.filter(o => Math.hypot(o.x - n.x, (o.y - n.y) * 1.4) < 260);
    for (const o of foes) if (Math.hypot(o.x - n.x, (o.y - n.y) * 1.4) < 80) e.hp -= 0.09;
    if (e.hp <= 0) return esReset();
    const prog = e.pi / Math.max(1, e.P.length);
    if (e.wave < 3 && prog >= [0.12, 0.45, 0.75][e.wave]) { e.wave++; const types = ['shikigami', 'kinkasa'], lv = Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1) - 2);
      Q.load(types).then(() => { for (let i = 0; i < 3 + e.wave; i++) { const p = SC.snap(n.x + 260 + i * 40, n.y + (i % 3 - 1) * 50, 'open', 200); if (!p) continue; const o = G.spawnOni(p[0], p[1], 10 + i * 12, lv, types[i % types.length]); if (o) o.esc = 1; } });
      G.UI.toast('紙兵追上來了！（第 ' + e.wave + ' 波）'); }
    const go = !near.length && Math.hypot(H.x - n.x, H.y - n.y) < 420;
    if (go) { const t = e.P[e.pi] || e.b, dx = t[0] - n.x, dy = t[1] - n.y, d = Math.hypot(dx, dy); if (d < 3) e.pi++; else { const v = Math.min(d, 1.4); n.x += dx / d * v; n.y += dy / d * v; n.face = Math.sign(dx) || n.face; } n.walking = true; }
    else n.walking = false;
    if (e.pi >= e.P.length || Math.hypot(n.x - e.b[0], n.y - e.b[1]) < 20) { ES = null; n.walking = false; for (const o of G.E) if (o.esc && o.st !== 'dead') { o.hp = 0; o.st = 'dead'; }
      G.DLG.start([say('sohachi', '……到了。到了！'), say('sohachi', '（宗八扶著牆喘了好一會兒，才把船槳扛回肩上。）'), say('sohachi', '船就藏在前面的蘆葦裡。今晚月亮很亮，看得見水路。'),
        say('sohachi', '……我撐了一輩子的船，第一次有人為了我這種小人物拚命。'), say('xue', '宗八先生的船，是我們唯一的路呀。'), say('sohachi', '哈……說得也是。上船吧。這一趟，不收錢。')], () => { n.keep = 0; G.AMB.remove(n); e.done(); }); } }
  { const q = Q.by.c7_m4; q.steps.splice(1, 0, { t: 'fn', map: EMAP, text: '在高倉巷護送渡船夫宗八', run: escort }); }   /* r3.866.0：先追長壁姬到碼頭（54_story_b），船被燒光了才找到宗八 */
  const dl0 = G.drawLoot; G.drawLoot = function (Z) { dl0.apply(this, arguments); const e = ES; if (!e || SC.id !== EMAP) return; const n = e.n, w = 64, y = n.y - (G.HERO_H || 90) * 1.35;
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(n.x - w / 2 - 1, y - 1, w + 2, 7); ctx.fillStyle = e.hp > 40 ? '#7fd38a' : '#e0664f'; ctx.fillRect(n.x - w / 2, y, w * Math.max(0, e.hp) / 100, 5); ctx.restore(); };

  /* ================= 第 8 章：茨木的試刀 ================= */
  let SP = null;
  function spar(q, done) { const tr = C('c5_truth') === 'truth';
    G.DLG.start([nar('（林道上，一道人影從樹梢落下，擋在路中間。是茨木。）'), say('ibaraki', '站住。……宴席還沒開。我先替酒吞大人看看，來赴宴的人類，值不值得信。'),
      tr ? say('ibaraki', '權太的事，我記著。所以我更要親手試試——一個肯替鬼說真話的人，手裡的刀是不是也一樣直。') : say('ibaraki', '上次，你讓權太背了罪。這次你說要和談……我憑什麼信你？用刀說吧。'),
      say('xue', '茨木小姐，我們不是來打架的——'), say('soma', '沒關係，小雪。……好，點到為止。'), say('ibaraki', '點到為止？哈。你先站得住再說。')], () => {
      const D = B.DEF.ibaraki; Promise.all([B.load('ibaraki'), G.ASSET.enemies((D && D.foes) || [])]).then(() => { if (SC.id !== 'W_R08_01') return;
        const p = SC.snap(H.x + 220, H.y, 'open', 300) || [H.x + 200, H.y];
        const enc = B.start('ibaraki', { x: p[0], y: p[1], lv: (SC.def.lv || 1) + 2, sub: '鬼族前哨・試刀', onWin: () => later(10, () => sparEnd(done)) });
        if (enc) { enc._spar = 1; const u = enc.units[0]; u.hp = Math.round(u.hpMax * 0.6); SP = { enc, thr: u.hpMax * 0.3 }; enc._thr = SP.thr; } }); }); }
  function spStep() { const s = SP, enc = s.enc; if (!enc || enc.done || B.enc !== enc) { if (!enc || B.enc !== enc) SP = null; return; }
    const u = enc.units[0]; if (u && u.hp <= s.thr) { qc().c8_spar = H.hp >= H.hpMax * 0.5 ? 'win' : 'close'; G.SAVE.markDirty();
      for (const x of enc.units) x.hp = Math.max(x.hp, 1); enc.done = true; enc.winT = 0; B.tg.length = 0; B.zones.length = 0; B.proj.length = 0; G.UI.banner('茨木收手了', '點到為止'); SP = null; } }
  function sparEnd(done) { const w = C('c8_spar') !== 'close';
    G.DLG.start(w ? [nar('（茨木收回手臂，往後退了兩步，甩掉刀上的木屑。）'), say('ibaraki', '……夠了。你的刀沒有猶豫。'), say('ibaraki', '上宴吧。我會站在你看得見的地方。'),
      say('xue', '茨木小姐……謝謝妳。'), say('ibaraki', '別謝。我只是不想看酒吞大人被騙第二次。'), say('ibaraki', '側門我來守。你去酒吞大人那邊。……看我做什麼？快去。')]
      : [nar('（茨木收回手臂。你撐著膝蓋，喘得說不出話。）'), say('ibaraki', '……夠了。喘成這樣，還不肯退。'), say('ibaraki', '刀不夠快，但是夠倔。人類裡，倔的人比較少說謊。'),
        say('ibaraki', '上宴吧。……別讓我後悔。'), say('ibaraki', '宴上真打起來，你先帶人走。把人往我背後推，不要拉。拉了會跌倒。')], done); }
  { const q = Q.by.c8_m3, s0 = q.steps[0]; q.steps.unshift({ t: 'fn', map: 'W_R08_01', text: '在楓谷村接受茨木的試刀', run: spar });
    const L0 = s0.lines; s0.lines = () => { const L = (typeof L0 === 'function' ? L0() : L0).slice(), i = L.findIndex(x => (G.WN ? G.WN(x) : x.who) === '茨木'), sp = C('c8_spar');
      if (i >= 0 && sp) { const tr = C('c5_truth') === 'truth', w = sp === 'win';
        const t = tr ? (w ? '剛剛那一架，我記住了。今晚誰敢在宴上動手，先過我這關。' : '你的手還在抖。……放心，宴上不用你拔刀，有我。')
          : (w ? '（茨木靠在樹上，看著你。）……權太的事，我還沒原諒你。可是剛剛那一架，我記住了。今晚誰敢在宴上動手，先過我這關。' : '（茨木靠在樹上。）……你的手還在抖。權太的帳，等宴後再跟你算。今晚，我站你這邊。');
        if (tr) L.splice(i + 1, 0, say('ibaraki', t)); else L[i] = say('ibaraki', t); }
      return L; }; }
})();

/* ===== r3.560 合併：原 150_main2.js 全文（逐字搬入；本來就緊鄰載入，順序不變。原檔移到 js/_off 保留） ===== */
try {
(function () {
  const Q = G.QST, B = G.BOSS, SC = G.SC, H = G.H, ctx = G.ctx; if (!Q || !Q.by.c5_m1 || !Q.by.c9_m3) return;
  const F = () => G.SAVE.data.flags, C = k => Q.choice(k), qc = () => (G.SAVE.data.qc = G.SAVE.data.qc || {});
  const say = (who, text) => ({ who, text }), act = fn => ({ do: fn }), nar = t => say('', t), later = (n, f) => G.STORY.later(n, f);
  const set = (k, v) => { qc()[k] = v; G.SAVE.markDirty(); };

  /* ================= 第 5 章：誰在說謊 ================= */
  { const q = Q.by.c5_m1, g = q.steps.find(s => s.t === 'gather');   // 地圖會被 65_maps 改名（T_kayamori → W_R05_05），只認步驟類型
    g.spots.push({ at: 'east_arrival', dx: -150, dy: 70, label: '行商・半兵衛', lines: [say('hanbei', '我？我是做墨的，來收炭灰。這村子的灰細，磨出來的墨特別黑。'),
      say('hanbei', '那天晚上？我天還沒黑就出村了，什麼都沒看到。真是倒楣，一回來就聽說出了這種事。'),
      nar('（他說話的時候一直搓著手。你注意到他的草鞋邊上，沾著一層新鮮的、還帶點溫度的炭灰。）')] });
    g.text = '向長屋的居民問話（5 戶）';
    const T = [['甚藏', '「我看到黑衣人從灶房出來，子時……不對，是丑時。」', 'drunk'], ['千景', '「子時有人敲我家的門，說要借火。」', 'ok'],
      ['蓮太', '「黑衣人手上的燈，是黑色的火。」', 'ok'], ['鈴緒', '「這幾天有人在村外收購炭灰，說是要做墨。」', 'ok'], ['半兵衛', '「我天還沒黑就出村了，什麼都沒看到。」', 'liar']];
    const WR = { drunk: [say('xue', '甚藏爺爺那晚喝醉了，時間記錯……我覺得那不算說謊。'), say('xue', '他是真的看到了，只是記不清楚。')],
      ok: [say('xue', '嗯……這句話，跟其他人說的都對得上耶。'), say('xue', '我們再想想看？')] };
    const ask = () => [say('xue', '五個人的話都問完了。蒼真，你覺得……誰的話對不上？'),
      { choice: T.map(([who, line, k]) => ({ label: who + '：' + line, then: k === 'liar' ? [act(() => set('c5_deduce', 'ok'))] : [...WR[k], act(() => set('c5_deduce', 'miss'))]   /* r3.709.0：猜錯不再扣小雪好感（改到「知道真相後還讓不讓權太頂罪」） */ })) }];
    /* r3.827.0：五段證詞改在「對照證詞」頁挑（451 IP.testify），對話只留一個入口；沒挑就關掉會回到小雪的提問 */
    const paged = () => [say('xue', '五個人的話都問完了。蒼真，你覺得……誰的話對不上？'), { choice: [{ label: '對照證詞', then: [act(() => { page = 1; })] }] }]; let page = 0;
    function deduce(q2, done) { if (G.INKP && G.INKP.testify) { set('c5_deduce', ''); page = 0; const again = () => later(2, () => deduce(q2, done)); return G.DLG.start(paged(), () => page ? later(2, () => G.INKP.testify({ L: T, back: again, pick: i => { const k = T[i][2]; if (k !== 'liar') { set('c5_deduce', 'miss'); return later(2, () => G.DLG.start(WR[k], () => later(20, () => deduce(q2, done)))); } set('c5_deduce', 'ok'); later(2, () => solved(done)); } })) : again()); } return ask0(q2, done); }
    function ask0(q2, done) { set('c5_deduce', ''); G.DLG.start(ask(), () => C('c5_deduce') !== 'ok' ? later(20, () => ask0(q2, done)) : solved(done)); }
    function solved(done) { G.DLG.start([say('soma', '半兵衛。你說天沒黑就出村了，那你草鞋上的灰是哪來的？'),
      say('soma', '共灶是昨晚子時才熄的。剛熄的灰，還帶著溫度。'), say('hanbei', '……這、這是……'), say('chikage', '……是他！敲我家門借火的，就是這個聲音！'),
      say('hanbei', '（半兵衛腿一軟，跪了下來。）我、我只是收錢辦事！有個穿黑衣的人，給了我一袋銀子……叫我把共灶的灰收乾淨，一點都不能留。'),
      say('hanbei', '他說，灰裡有火的記憶，留著，就有人能追到火種去了哪裡。'), say('suzuo', '……所以那些灰，是被拿去「做墨」了。冥火的墨。'),
      say('xue', '蒼真好厲害！……權太先生，真的是被冤枉的。'), say('magoroku|巡檢孫六', '……哼。被這種小角色耍了，傳出去還得了。')], done); }
    const ci = q.steps.findIndex(s => s.t === 'choice' && s.key === 'c5_truth');
    q.steps.splice(ci, 0, { t: 'fn', map: g.map, text: '對照證詞，找出說謊的人', run: deduce }); }

  /* ================= 共用：切磋到一半收手 ================= */
  let DU = null;
  function duel(id, map, o) { const D = B.DEF[id]; return Promise.all([B.load(id), G.ASSET.enemies((D && D.foes) || [])]).then(() => { if (SC.id !== map) return;
    const p = SC.snap(H.x + 240, H.y, 'open', 300) || [H.x + 200, H.y];
    const enc = B.start(id, { x: p[0], y: p[1], lv: (SC.def.lv || 1) + (o.lv || 2), sub: o.sub, onWin: () => later(10, o.end) });
    if (enc) { if (o.name) enc.name = o.name; for (const u of enc.units) { u.hp = Math.round(u.hpMax * o.hp); if (o.scale) u.hpMax = u.hp; } DU = { enc, thr: o.scale ? enc.units[0].hpMax * o.stop / o.hp : enc.units[0].hpMax * o.stop, msg: o.msg }; enc._thr = DU.thr; } }); }
  function duStep() { const s = DU, enc = s.enc; if (!enc || B.enc !== enc) { DU = null; return; } if (enc.done) return;
    const u = enc.units[0]; if (u && u.hp <= s.thr) { for (const x of enc.units) x.hp = Math.max(x.hp, 1); enc.done = true; enc.winT = 0; B.tg.length = 0; B.zones.length = 0; B.proj.length = 0; G.UI.banner(s.msg[0], s.msg[1]); DU = null; } }

  /* 切磋保護：一刀打穿門檻也不會打死（收手由 duStep／149 spStep 處理） */
  const dm0 = G.damageOni; G.damageOni = function (e) { const enc = B.enc, g = enc && !enc.done && enc._thr && enc.units.includes(e) ? { hp: e.hp, st: e.st } : null; const r = dm0.apply(this, arguments);
    if (g && (e.hp <= 0 || e.st === 'dead')) { e.hp = Math.max(1, Math.round(enc._thr * 0.9)); e.st = g.st === 'dead' ? 'idle' : g.st; e.alpha = 1; } return r; };
  /* ================= 第 9 章：道摩本尊 ================= */
  function doma(q, done) { G.DLG.start([nar('（分身化成一張黑符，輕飄飄地落在地上。谷底的霧裡，傳來第二個腳步聲。）'),
      say('doma', '分身，只是試探。'), say('doma', '我想親眼看看——三百年後，站在她身邊的，是什麼樣的人。'),
      say('xue', '蒼真，不要……他是真的道摩！'), say('soma', '小雪，退到後面。'), say('doma', '……連這句話都一樣。來吧。')], () =>
      duel('doma', 'Q_mountain_valley', { hp: 0.5, stop: 0.27, scale: 1, sub: '本尊・試探', msg: ['道摩收手了', '他往後退進霧裡'], end: () => G.DLG.start([
        nar('（道摩抬手擋下你的刀，退了三步，袖口被劃開一道口子。）'), say('doma', '……夠了。'),
        say('doma', '你的刀，跟三百年前那個人很像。他也是這樣，什麼都不想，就衝到最前面。'), say('doma', '然後……什麼都沒趕上。'),
        say('soma', '那個人是誰？'), say('doma', '等你走到立約殿，自己去問那把刀吧。')], done) })); }
  { const q = Q.by.c9_m3, i = q.steps.findIndex(s => s.t === 'kill'); q.steps.splice(i + 1, 0, { t: 'fn', map: 'Q_mountain_valley', text: '面對道摩的本尊', run: doma }); }

  /* ================= 第 7 章支線：水軍的密使（新增） ================= */
  Q.add({ id: 'c7_s_envoy', ch: 7, title: '水軍的密使', desc: '奉行所的牢裡，關著一個不肯說話的水軍少年。', reward: { exp: 320, gold: 220 },
    giver: { map: 'hub_city', at: 'gate', dx: 70, u: 'n_kagetsuna', name: '景綱', pid: 'kagetsuna', need: () => Q.isDone('c7_m2'),
      lines: [say('kagetsuna', '蒼真，有件事想拜託你。'), say('kagetsuna', '海崖那一戰，我們抓到一個水軍的少年。叫潮丸，才十五歲。'),
        say('kagetsuna', '他什麼都不肯說，只說要見「打贏的那個人」。……我想，他指的是你。')] },
    steps: [{ t: 'talk', map: 'hub_city', at: 'gate', dx: -80, u: 'n_shiomaru', name: '潮丸', pid: 'shiomaru', text: '到奉行所見潮丸', lines: [
      say('shiomaru', '……你就是在海崖上打贏的人？'), say('shiomaru', '我不是來求饒的。我是來告訴你——水軍裡，不是每個人都想跟道摩做生意。'),
      say('shiomaru', '頭領鬼灘大人，是被逼的。道摩扣著我們的漁場，不換紙，大家就沒魚可抓。'), say('xue', '所以你們才幫他運那些黑紙……'),
      say('shiomaru', '我娘在海岸營地。求你，把這封信交給她。信上寫著，城裡有人願意聽水軍說話。'), say('shiomaru', '……頭領要是知道這件事，也許，就不用打了。')] },
      /* r3.847.0：營地裡還有走私的人，避開他們去找她 */
      { t: 'fn', map: 'Q_coast_supply_camp', text: '避開走私的人，找到潮丸的娘', run: (q, done) => G.QSTAGE.scene({ q, done }, S => { const H = G.H, S0 = [120, 520]; H.x = S0[0]; H.y = S0[1]; H.face = 1; const mo = S.who('n_migiwae', '潮丸的娘', 1330, 560, { pid: 'migiwae', face: -1 });
        const G3 = [[420, 380, 420, 690], [720, 700, 720, 330], [900, 470, 1150, 470], [1080, 680, 960, 600]].map(([a, b, c, d], i) => ({ h: S.pet(i % 2 ? 'bandit_knife' : 'kunoichi', a, b, 1, { ph: i * 200 }), a: [a, b], b: [c, d], sp: [1.15, 1.0, 1.1, 0.8][i], stop: 40 })); [[1180, 330], [560, 330], [960, 720]].forEach(([x, y]) => S.prop('a/p/objs/obj_dock_crate.webp', x, y));
        S.say([say('xue', '那幾個穿黑衣的，還在搬箱子。'), say('soma', '信上有潮丸的名字。被他們看到，他娘就危險了。')], () => { let ok = 0; S.sneak(G3, { safe: S0, off: () => ok, caught: n => Q.Lx(say('走私的人', '喂，那邊的！營地不給外人進！'), n === 1 ? Q.ifp('hayate', '……我們剛才在看海。看海也不行？') : null)() });
          S.pt('m', 1290, 572, '補網的女人', () => { ok = 1; S.rm('m'); S.say([nar('（她沒有抬頭，繼續補網。）'), say('migiwae|潮丸的娘', '別站著。蹲下來，裝作在挑魚。')], () => S.later(80, () => S.say([say('migiwae|潮丸的娘', '……好了。他們走了。你是誰？')], () => S.end()))); }, { obj: null, free: 1, kind: 'talk' }); }); }) },
      { t: 'talk', map: 'Q_coast_supply_camp', at: [1330, 560], u: 'n_migiwae', name: '潮丸的娘', pid: 'migiwae', text: '把信交給潮丸的娘', lines: [
        say('migiwae|潮丸的娘', '……這是潮丸的字。那孩子，還活著？'), nar('（她把信貼在胸口，好一會兒說不出話。）'),
        say('migiwae|潮丸的娘', '謝謝你。我會把信送到頭領手上。'), say('migiwae|潮丸的娘', '鬼灘大人不是壞人。他只是……太久沒聽到有人跟水軍好好說話了。'),
        say('soma', '景綱說，等事情結束，潮丸就能回家。'), say('migiwae|潮丸的娘', '……那我就等。水軍的女人，最會等了。')] }],
    done() { F().envoy7 = 1; } });

  /* ================= 第 10 章：礁島水軍和談 ================= */
  /* r3.847.0：沒做過〈水軍的密使〉也談得成——拿紙閣的貨單給他看，只問漁場那一件；鬼灘和水軍真的站在現場 */
  function navy(q, done) { if (!G.QSTAGE) return done(); G.QSTAGE.scene({ q, done }, S => { const H = G.H, o = S.who('n_t_oni_veteran', '鬼灘', 900, 430, { pid: 'onada', face: -1 }), M = [['n_t_human_guard', 1010, 345], ['n_t_human_carrier', 1080, 410], ['n_t_human_guard', 1060, 490], ['n_p_gohei', 790, 340], ['n_t_human_guard', 690, 370], ['n_t_human_carrier', 1130, 470]].map(([u, x, y]) => S.who(u, '水軍', x, y, { face: -1 }));
      S.pt('o', 900, 446, '鬼灘', () => { S.rm('o'); S.face(o, H.x < 900 ? -1 : 1); navyTalk(q, () => { if (C('c10_navy') === 'peace') return S.end(); S.gone(o); M.forEach(h => S.gone(h)); S.end(); }); }, { obj: null, kind: 'talk', free: 1 }); }); }
  function navyTalk(q, done) { const met = Q.isDone('c7_s_envoy');
    const fail = [say('onada', '……說得好聽。可是道摩的刀，還架在漁場上。'), say('onada', '空話換不來魚。要碎片，就自己來拿！'), act(() => set('c10_navy', 'fight'))];
    const q2 = [say('onada', (met ? '第二件事。' : '') + '就算我們不跟道摩換紙，漁場被他封著，大家拿什麼過冬？'),
      { choice: [{ label: '漁場的封印，我們來解。小雪跟汐音都在。', then: [say('shion', '海裡的封印，是海神的領域。……我去求她，她會聽的。'), say('onada', '……海神的巫女，親自開口？'), act(() => set('c10_navy', 'peace'))] },
        { label: '城裡可以先借糧給你們。', then: fail }, { label: '這是你們自己的事。', then: fail }] }];
    G.DLG.start(!met ? [nar('（駐地的木柵後面，站滿了拿著魚叉的水軍。一個滿臉鬍子的大漢走了出來。）'), say('onada', '海崖上打贏我們的人，還敢自己走上來。膽子不小。'),
      { choice: [{ label: '把紙閣的貨單拿給他看', then: [say('soma', '旗是你們的，印是道摩的。出了事，城裡只看得到旗。'), say('onada', '……他說蓋他的印，是替我們擔著。'), say('xue', '他也說，把人換成紙，就是太平。'), say('onada', '（把貨單倒過來，又轉回去）……我不識字。這張紙，沒有人唸給我聽過。'), say('onada', '好。那我只問一件事。'), ...q2] },
        { label: '不用談了，交出碎片。', then: [act(() => set('c10_navy', 'fight')), say('onada', '……我就知道。陸上的人都一樣。')] }] }]
      : [nar('（駐地的木柵後面，站滿了拿著魚叉的水軍。一個滿臉鬍子的大漢走了出來，手上拿著一封被海水泡皺的信。）'),
      say('onada', '……潮丸的信，我讀了。你就是那個在海崖上打贏的神社劍士。'), say('onada', '說吧。你想怎麼樣？'),
      { choice: [{ label: '我來談。', then: [say('onada', '好。我只問兩件事。'), say('onada', '第一件——你們陸上的人，憑什麼要我們相信？一百年來，你們只會在水軍餓肚子的時候關城門。'),
          { choice: [{ label: '潮丸在城裡，景綱親口說，事情結束就放他回家。', then: [say('onada', '……景綱？那個死腦筋的奉行，說話倒是算數的。'), ...q2] },
            { label: '因為我比道摩強。', then: fail }, { label: '你們沒有選擇。', then: fail }] }] },
        { label: '不用談了，交出碎片。', then: [act(() => set('c10_navy', 'fight')), say('onada', '……我就知道。陸上的人都一樣。')] }] }], () => {
      if (C('c10_navy') === 'peace') G.DLG.start([nar('（鬼灘看了你很久，然後轉身對手下揮了揮手。魚叉一支一支放下了。）'),
        say('onada', '……碎片在寶箱裡。拿去吧。'), say('onada', '道摩那邊，水軍不會再幫他運一張紙。'),
        say('onada', '還有——等你們跟那個什麼大禍津日打起來的時候，看看海上。水軍的船，欠你一次。'), ...(met ? [say('migiwae|潮丸的娘', '（人群後面，一個女人朝你深深鞠了一躬。）')] : [])], done);
      else done(); }); }
  { const q = Q.by.c10_m2, k = q.steps.find(s => s.t === 'kill'), lk = q.steps.find(s => s.t === 'look');
    k.skip = () => C('c10_navy') === 'peace'; q.steps.unshift({ t: 'fn', map: 'Q_reef_naval_base', text: '登上水軍礁島', run: navy });
    if (lk) { const L0 = lk.lines; lk.lines = () => C('c10_navy') === 'peace' ? [say('soma', '（鬼灘親手打開寶箱。裡面是半顆寶珠碎片，和一封信：「以碎片換千扇紙，道摩」。）'), say('shion', '……長壁姬的紙，是用這個換的。'), say('onada', '這封信你也拿走。我不想再看到那個名字。')] : (typeof L0 === 'function' ? L0() : L0); } }
  /* 終章：水軍船砲支援 */
  if (B && B.start) { const bs0 = B.start; B.start = function (id) { const enc = bs0.apply(this, arguments);
    if (enc && id === 'omagatsuhi' && C('c10_navy') === 'peace') { enc._navy = { n: 6, t: 360 }; later(120, () => G.UI.banner('礁島水軍', '「神社的劍士！看海上——水軍的船，來還人情了！」')); } if (enc && id === 'omagatsuhi' && Q.last12 && Q.last12()) enc._last9 = Q.last12(); return enc; }; }   /* r3.847.0：出發前多說過話的那個人，決戰打到四成血以下喊一句 */
  function lastStep() { const enc = B.enc; if (!enc || enc.done || !enc._last9 || G.DLG.active() || G.t % 20) return; const u = (enc.units || enc.list || [enc.e]).filter(Boolean)[0]; if (!u || !(u.hp > 0) || u.hp > u.hpMax * 0.4) return; const [id, n, t] = enc._last9; enc._last9 = null; if (G.BANTER && G.BANTER.say && G.PARTY.list.some(m => m.id === id && m.st !== 'down')) G.BANTER.say(id, t, true); G.UI.banner(n, '「' + t + '」'); }
  function navyStep() { const enc = B.enc; if (!enc || enc.done || !enc._navy || G.DLG.active()) return; const a = enc._navy; if (a.n <= 0 || --a.t > 0) return; a.t = 600; a.n--;
    const hit = u => { if (u.st === 'dead' || u.hp <= 1) return; const d = Math.round(u.hpMax * 0.02); u.hp = Math.max(1, u.hp - d); u.flash = 10; G.NUMS.push({ x: u.x, y: u.y - (G.HERO_H || 90) * 1.2, v: d, t: 0 });
      if (G.VX && G.VX.ring) G.VX.ring({ x: u.x, y: u.y, r1: 1.6, life: 20, col: '255,190,110' }); SC.shake = Math.max(SC.shake || 0, 5); };
    for (const u of enc.units) { if (u.st === 'dead' || u.hp <= 1) continue; if (G.ALLY && G.ALLY.rain) { for (let i = 0; i < 3; i++) G.ALLY.rain(u, 'shell', i === 2 ? hit : null, i * 6); } else hit(u); }   /* r3.143.0：砲彈從海上飛來 */
    G.UI.toast('水軍砲擊！（剩 ' + a.n + ' 輪）'); }

  /* ================= 第 11 章：不能回頭 ================= */
  const XMAP = 'W_R11_02'; let XF = null;
  function escape(q, done) { for (const u of ['x2_core', 'fx_foeorb']) if (!G.ANIM.get(u)) G.ANIM.load(u).catch(() => {}); G.DLG.start([nar('（崖徑的左邊，黑色的霧像潮水一樣湧了上來。霧經過的地方，草葉一瞬間就枯成了灰。）'),
      say('shiro', '是黃泉的氣！碰到就會被拖下去——蒼真，往右跑，不要回頭！'), say('xue', '（小雪抱緊懷裡發光的封印碎石。）我、我跟得上！'),
      say('soma', '抓緊我。一口氣衝到崖徑的盡頭！')], () => { const d = SC.def, a = (d.nodes || {}).west_arrival || [150, d.h * 0.75], b = (d.nodes || {}).east_arrival || [d.w - 150, a[1]];
      XF = { x: Math.min(H.x - 260, a[0] - 120), v: 1.15, end: b[0] - 30, wave: 0, done, t: 0, dmgT: 0 }; G.UI.banner('不能回頭', '黃泉的黑霧從後面追來了——往右邊跑！'); }); }
  /* r3.796.0：黑霧前緣加粒子——翻湧的黑煙、飄起的冥火、被吞掉的草葉化灰（原本只有一片漸層） */
  function xfFx(f) { const A = G.AFX; if (!A) return; const y0 = SC.y0 || 400, y1 = SC.y1 || 800, k = G.HERO_H || 90, P = (u, c, o) => A.play(u, c, Object.assign({ fb: () => {} }, o));
    if (f.t % 5 === 0) { const y = y0 + Math.random() * (y1 - y0), x = f.x + 20 + Math.random() * 50; P('x2_core', 'fx_smoke', { x, y: y - k * 0.4, size: k * (1.4 + Math.random()), by: 'w', tpf: 4, a: 0.85, tint: '40,10,60' }); }
    if (f.t % 9 === 0) { const y = y0 + Math.random() * (y1 - y0), x = f.x + Math.random() * 40; P('fx_foeorb', 'dark', { x, y: y - k * 0.6, size: k * 0.35, tpf: 4, loop: 3, add: 1, tint: '150,90,220', at: u => [x + u * 0.6, y - k * 0.6 - u * 0.9, 0] }); }
    if (f.t % 23 === 0) { const y = y0 + Math.random() * (y1 - y0), x = f.x + 30; P('fx_common', 'skill_dark_core_a', { x, y: y - k * 0.3, size: k * 0.9, by: 'w', tpf: 3, a: 0.7 }); } }
  function xfStep() { const f = XF; if (SC.id !== XMAP) { XF = null; return; } if (G.DLG.active()) return; f.t++; try { xfFx(f); } catch (x) {}
    f.x += f.v * (H.x - f.x > 520 ? 1.6 : 1);
    if (H.x < f.x + 20 && H.hp > 0 && ++f.dmgT >= 12) { f.dmgT = 0; const d = Math.max(1, Math.round(H.hpMax * 0.01)); H.hp = Math.max(1, H.hp - d); G.NUMS.push({ x: H.x, y: H.y - (G.HERO_H || 90), v: d, t: 0, c: '#b58cff' }); if (f.t % 60 < 12) G.UI.toast('被黑霧追上了！快往右跑！'); }
    if (H.x < f.x - 60) H.x = f.x - 60;   // 不能回頭
    const prog = (H.x - 150) / (f.end - 150);
    if (f.wave < 3 && prog >= [0.15, 0.45, 0.72][f.wave]) { f.wave++; const types = ['skel', 'skelred', 'skelgun'], lv = Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1) - 1);
      Q.load(types).then(() => { for (let i = 0; i < 3 + f.wave; i++) { const p = SC.snap(H.x + 300 + i * 45, H.y + (i % 3 - 1) * 50, 'open', 220); if (!p) continue; const o = G.spawnOni(p[0], p[1], 8 + i * 10, lv, types[i % 3]); if (o) { o.xf = 1; if (f.wave === 3 && i === 0) { o.hp = o.hpMax = Math.round(o.hpMax * 4); G.UI.banner('黃泉醜女', '擋在崖徑的盡頭'); } } } });
      G.UI.toast('亡者從崖下爬上來了！（第 ' + f.wave + ' 波）'); }
    if (H.x >= f.end && f.wave >= 3) { XF = null; for (const o of G.E) if (o.xf && o.st !== 'dead') { o.hp = 0; o.st = 'dead'; }
      G.DLG.start([nar('（你們衝出崖徑的瞬間，黑霧撞上了崖口的岩壁，像浪一樣碎開，慢慢退回了深谷。）'), say('xue', '……哈、哈……我們……跑出來了……'),
        say('shiro', '黃泉的氣不會追出它的地界。……暫時，安全了。'), say('xue', '蒼真，你剛剛一次都沒有回頭耶。'), say('soma', '妳說要跟上，我就相信妳跟得上。'),
        say('xue', '……嗯。下次，也要這樣相信我喔。')], f.done); } }
  { const q = Q.by.c11_m3, i = q.steps.findIndex(s => s.t === 'kill' && s.map === XMAP); if (i >= 0) q.steps[i] = { t: 'fn', map: XMAP, text: '沿著黃泉崖路逃離黃泉的黑霧', run: escape }; }
  const dw0 = G.drawWorld; G.drawWorld = function () { dw0.apply(this, arguments); const f = XF; if (!f || SC.id !== XMAP) return;
    const sx = SC.toScreen(f.x, 0).x; if (sx <= -40) return; ctx.save(); const g = ctx.createLinearGradient(sx - 220, 0, sx + 60, 0);
    g.addColorStop(0, 'rgba(10,0,20,.92)'); g.addColorStop(0.75, 'rgba(40,10,60,.65)'); g.addColorStop(1, 'rgba(40,10,60,0)'); ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(sx, 0); for (let y = 0; y <= G.LH; y += 24) ctx.lineTo(sx + 40 + Math.sin(y * 0.05 + f.t * 0.08) * 22, y); ctx.lineTo(0, G.LH); ctx.closePath(); ctx.fill(); ctx.restore(); };

  /* ================= 每幀（只在有事時） ================= */
  const ls0 = G.lootStep; G.lootStep = function () { ls0.apply(this, arguments); if (DU) duStep(); if (XF) xfStep(); if (B.enc && B.enc._navy) navyStep(); if (B.enc && B.enc._last9) lastStep(); };
})();
} catch (e) { console.error('149_main1 原150段', e); }
