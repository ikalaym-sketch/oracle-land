/* =====================================================================
 * 151_side1.js
 * 版本    : r3.847.0  (2026-12-26)　第 5 批任務改版：第 3、7、10、11、12 章的玩法與台詞；演出撞圖改排隊；城中一日不會卡住；水妖會搶竹筒
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.844.0  (2026-12-25)　任務改版第一批（第 1、2、8、9 章、東村）與第二批（地圖上的妖怪、變異的人和劍豪、整條路堵住、千代丸和鈴）
 * 舊版    : r3.841.0  (2026-12-25)　出怪改成隨機組合（每章 5～6 組、不連續重複）；第一章擊退赤鬼真的出赤鬼；鐵藏不再混在小怪裡；兩岸城橋未修好前橋上沒有人；外傳士兵會攻擊；白丸守門減傷恢復
 * 舊版    : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.796.0  (2026-12-17)　任務演出：渡船護送、狐嫁送行、三個雷脈閥、守護小雷獸、工人下山（356 共用系統擴充：船、落雷、守護、停留）
 * 說明    : 劇情補完・支線第 1 批。
 *           1. 劇情支線 6 條（第 2～7 章）：
 *              c2_s_kid 河童與東村的孩子（依第 2 章封印石給誰分兩條）／c3_s_ascetic 山裡的修行者（役小角線索）／
 *              c4_s_thunder 雷紋石的聲音（建御雷線索）／c5_s_kuzuha 狐火與爐火（葛葉心事：葛葉傷害 +10%、第 8 章多一句）／
 *              c6_s_shiro 守門的理由（白丸心事：白丸傷害 +10%）／c7_s_book 文也的書（依紙閣抉擇分兩條，記到 fumiyaBook 給第 12 章用）。
 *           2. 跑腿支線處理：
 *              ‧ 各章「探索區討伐」（s2_a）不再找人接，改成委託公告板的指名委託（95_board）；已經接了的照舊能完成。
 *              ‧ 各章「尋物送件」（s2_b）改寫：委託時說清楚東西的來歷、三處調查各有線索、送回時多幾句，
 *                之後再到城裡，委託人會提到後來的事（下一章開始後才說）。
 * 依賴    : 53_quest、104_side（G.SIDE2；開機載入世界後才建任務，所以這裡也等 ASSET.boot）、95_board
 * ===================================================================== */
(function () {
  const Q = G.QST, SC = G.SC; if (!Q || !Q.by.c8_m3) return;
  const F = () => G.SAVE.data.flags, C = k => Q.choice(k), say = (who, text) => ({ who, text }), nar = t => say('', t), act = fn => ({ do: fn });

  /* ================= 1. 劇情支線 ================= */
  /* --- 第 2 章：河童與東村的孩子 --- */
  const east = () => C('c2_stone') === 'east';
  Q.add({ id: 'c2_s_kid', ch: 2, mig: { v: 1, m: [1, 3] }, title: '河童與東村的孩子', desc: '東村的孩子掉進河裡，被河童救了起來。', reward: { exp: 260, gold: 180 },
    giver: { map: 'T_higashimura', at: 'center', dx: -200, u: 'n_t_human_townswoman', name: '東村的阿春', need: () => !!C('c2_stone') && !!F().boss_W_R02_06,
      lines: () => east() ? [say('oharu', '神社的大人！求求你，去村子裡說句話……'), say('oharu', '我家小太郎昨天掉進河裡，是河童把他拉上來的。可是村裡的人看到河童抱著他，都說是河童把他拖下水的！'),
        say('oharu', '封印石的事以後，大家本來就對河童有疙瘩……他們現在拿著鋤頭，說要把河童趕出這條河。'), say('xue', '蒼真……這樣下去，河童會被冤枉的。')]
        : [say('oharu', '神社的大人，可以耽誤你一下嗎？'), say('oharu', '我家小太郎昨天掉進河裡，是河童把他救上來的。'),
          say('oharu', '那孩子吵著要去道謝，還偷偷把家裡的黃瓜全裝進簍子裡了……可是河那麼急，我實在不放心他一個人去。'), say('oharu', '能請你陪他走一趟嗎？')] },
    /* r3.843.0：陪小太郎沿河走（交給河童）／帶阿吉走回東村（交給東村）；說清楚的地方改在東村 */
    steps: [{ t: 'fn', _si: 'n0', skip: east, map: 'W_R02_02', text: '陪小太郎沿著河走，去找河童', run: (q, done) => G.QSTAGE.scene({ q, done }, S => { const cy = G.SC.def.nodes.center[1], k = S.who('n_renta', '小太郎', G.H.x - 60, G.H.y, { pid: 'kotaro' }); S.follow(k, true);
        const P = [[620, [say('kotaro', '有魚！好大一條！'), say('soma', '小太郎，黃瓜要掉了。先抱好。')]], [1060, [say('kotaro', '我那天就是在這裡滑倒的。'), say('xue', '……那我們走裡面一點。手給我。')]]]; let i = 0, st = 0;
        S.every(() => { if (st) return; if (i < 2 && G.H.x > P[i][0]) { st = 1; const L = P[i++][1]; S.follow(k, false); S.walk(k, G.H.x + 190, cy - 90, () => { S.bub(k, '哇！', 90); S.pt('k', k.n.x, k.n.y + 6, '小太郎', () => { S.rm('k'); S.say(L, () => { S.follow(k, true); st = 0; }); }, { obj: null, kind: 'talk', free: 1, lh: 1.1 }); }, 2.4); }
          else if (i >= 2 && G.H.x > 1400) { st = 1; S.end(); } }); }) },
      { t: 'talk', _si: 0, map: 'W_R02_03', at: 'center', u: 'n_t_kappa_mentor', name: '河童長者', pid: 'kappa_elder', text: '到沉根汊澤找河童長者', lines: () => east()
        ? [say('kappa_elder', '……人類又要來趕我們了嗎？'), say('kappa_elder', '救那孩子的是阿吉，我們這裡最膽小的河童。他看到孩子沉下去，想都沒想就跳了。'),
          say('kappa_elder', '結果呢？救人的被說成害人的。……人類就是這樣。'), say('soma', '我去跟村裡的人說。救人的是誰，我會說清楚。'), say('kappa_elder', '……你願意替河童作證？'), say('kappa_elder', '那就讓阿吉跟你去。他嚇得一整晚沒睡，一直問那孩子有沒有事。')]
        : [say('kotaro', '（小男孩揹著一個比他還大的竹簍，簍子裡塞滿了黃瓜。）河童！救我的河童在哪裡？'), say('kappa_elder', '……是你啊，小鬼。'),
          say('kappa_elder', '救你的是阿吉。他膽子小，不敢出來。'), say('kotaro', '阿吉！謝謝你！我帶了黃瓜！我娘說這是我們家最好的黃瓜！'), nar('（蘆葦叢裡探出一顆綠色的小腦袋，盯著黃瓜看了很久。）')] },
      { t: 'fn', _si: 'n1', skip: () => !east(), map: 'W_R02_02', text: '帶阿吉走回東村', run: (q, done) => G.QSTAGE.scene({ q, done }, S => { const cy = G.SC.def.nodes.center[1], a = S.who('n_t_kappa_mentor', '阿吉', G.H.x + 60, G.H.y, { r: 0.7 }); S.follow(a, true); let st = 0;
        const v1 = S.who('n_t_human_carrier', '東村的人', 560, cy - 20, { face: 1 }), v2 = S.who('n_handcart_porter', '東村的人', 500, cy + 40, { face: 1 });
        S.every(() => { if (st === 0 && G.H.x < 900) { st = 1; S.say([nar('（兩個村民拿著鋤頭站在路中間。阿吉停了下來。）'), say('阿吉', '……他們會打我嗎？'), say('soma', '你走我後面。要打，先過我這關。')], () => { st = 2; }); }
          else if (st === 2 && G.H.x < 660) { st = 3; S.say([say('東村的人', '……讓開。那隻河童，昨天才把孩子拖下水。'), say('soma', '是救上來。孩子自己會說。')], () => { S.walk(v1, 560, cy - 80); S.walk(v2, 500, cy + 100); st = 4; }); } else if (st === 4 && G.H.x < 330) { st = 5; S.end(); } }); }) },
      { t: 'talk', _si: 1, map: 'T_higashimura', at: 'center', dx: 40, u: 'n_t_human_elder', name: '東村的長老', pid: 'ashiho_elder', text: '回東村把事情說清楚', lines: () => east()
        ? [say('ashiho_elder', '神社的大人，你也聽說了吧？河童把孩子拖下水——'), say('soma', '不是拖下水。是救上來。'), say('soma', '救他的河童叫阿吉。他現在就在村口，嚇得發抖，因為怕你們不信他。'),
          say('kotaro', '（小男孩從人群裡跑出來。）是真的！我滑倒了，是阿吉把我抱上岸的！他的手冰冰的，可是抓得好緊！'),
          nar('（村民們面面相覷。有人默默把鋤頭放下了。）'), say('ashiho_elder', '……是我們錯怪了。'), say('ashiho_elder', '封印石的事，是我們搶來的。河童沒說什麼，還救了我們的孩子。……這份人情，東村會記著。')]
        : [say('kotaro', '娘！阿吉把黃瓜全吃完了！他說下次要我帶更多！'), say('oharu', '（阿春笑著搖頭，眼眶卻紅了。）……好、好。下次娘多種一點。'),
          say('ashiho_elder', '河童救了村裡的孩子……以後過河，記得跟河童打聲招呼。'), say('xue', '嗯！這樣河的兩岸，就又近一點了。')] }],
    done() { F().kid2 = east() ? 'testify' : 'thanks'; } });

  /* --- 第 3 章：山裡的修行者（役小角線索） --- */
  /* 白紙鶴（式神飛行的圖）：z 離地高度；離太遠牠會飛回來繞一圈 */
  const CRANE = (S, x, y, zk) => { const hh = G.HERO_H, H = G.H, n = S.pet('b_seimei', x, y, 1, { act: 'fx_crane_flight', z: hh * zk, hh, noSh: 1, face: 1, spdK: 0.7 }); const z0 = () => n.z0 = n.z; let t = 0; S.every(() => { t++; n.z += Math.sin(t * 0.07) * 0.5; });
    n.o = { spd: 2.1, far: 5, onFar: () => { if (S.crSaid) return; S.crSaid = 1; n._pause = 1; z0(); const p = [n.x, n.y]; let u = 0; const f = S.every(() => { u++; const k = hh * G.SC.depth(H.y); if (u < 150) { const tx = H.x + Math.cos(u * 0.07) * k * 0.9, ty = H.y + Math.sin(u * 0.07) * k * 0.3, v = Math.min(1, u / 40) * 0.12; n.face = tx > n.x ? 1 : -1; n.x += (tx - n.x) * v; n.y += (ty - n.y) * v; return; } S.off(f);
        S.say(Q.Lx(nar('（白紙鶴飛回來，在你頭上繞了一圈。）'), Q.ifp('kuzuha', '牠在等你。……比有些人有耐心。')), () => S.go(n, p[0], p[1], () => { n._pause = 0; }, 3)); }); } }; return n; };
  Q.add({ id: 'c3_s_ascetic', ch: 3, title: '山裡的修行者', desc: '茂兵衛爺說，山裡有人在用白色的式神。', reward: { exp: 300, gold: 200, item: [6, 3] },
    giver: { map: 'hub_shrine', at: 'archive_stand', u: 'n_t_human_elder', name: '茂兵衛爺', pid: 'mohei', need: () => !!F().boss_W_R03_05,
      lines: [say('mohei', '蒼真，你來得正好。'), say('mohei', '最近上山的旅人都說，迷路的時候，會有白色的紙鶴飛過來，帶他們走回大路。'),
        say('mohei', '道摩的式神是黑的。這白色的……老夫翻遍了舊冊，只找到一個名字——「役小角」，三百年前的修驗者。'), say('mohei', '要是她還在山裡……老夫想知道，她站在哪一邊。')] },
    /* r3.847.0：真的跟著白紙鶴走——牠飛一段、停下來等你，停在誰旁邊就跟誰說話 */
    steps: [{ t: 'fn', map: 'W_R03_01', text: '在紅葉狐徑跟著白紙鶴走', run: (q, done) => G.QSTAGE.scene({ q, done }, S => { const cr = CRANE(S, 1000, 590, 1.5); let on = 0; S.every(() => { if (on || !S.near(1000, 590, 2.4)) return; on = 1;
        S.say([nar('（一隻白色的紙鶴停在楓樹枝上。你一靠近，它就往前飛了一段，又停下來等你。）'), say('kuzuha', '……它在帶路。這種式神，不是用來打架的。'), say('xue', '好溫柔的術。跟著它走吧。')], () => S.lead(cr, [[1160, 650, 50], [1330, 600, 40], [1470, 596, 20]], cr.o, () => S.say([nar('（白紙鶴繞了一圈，往稻架農家的方向飛去。）')], () => S.end()))); }); }) },
      { t: 'fn', map: 'W_R03_03', text: '在稻架農家跟著白紙鶴走', run: (q, done) => G.QSTAGE.scene({ q, done }, S => { const cr = CRANE(S, 210, 660, 1.3); S.who('n_t_human_elder', '農家的老爺爺', 420, 660, { pid: 'grandpa', face: 1 }); S.who('n_renta', '放牛的孩子', 770, 690, { pid: 'cowherd', face: 1 }); const cow = S.pet('n_a_cow', 880, 684, 1.02, { face: -1 });
        S.lead(cr, [[380, 640]], cr.o, () => S.pt('a', 420, 676, '農家的老爺爺', () => S.say([say('grandpa', '修行的姑娘？見過見過。穿著山伏的衣服，揹著一根比她還高的錫杖。'), say('grandpa', '她幫我把倒下的稻架扶起來，連口水都不喝就走了。')], () => { S.rm('a'); let zz = 0; const f = S.every(() => { if (cr.x > 720) { cr.z += (0.92 * cr.hh - cr.z) * 0.06; if (++zz > 200) S.off(f); } });
          S.lead(cr, [[560, 720, 30], [880, 684.5]], cr.o, () => { S.later(30, () => S.pt('b', 770, 706, '放牛的孩子', () => S.say([say('cowherd', '啊！又是牠！牠昨天也停在這裡！'), nar('（牛甩了一下尾巴。白紙鶴在牠背上，一點都不怕。）'), say('cowherd', '我看到她跟兩個大鬼說話！一個紅的、一個藍的！'), say('cowherd', '大鬼在吵架，她敲了一下錫杖，兩個就都乖乖閉嘴了。好厲害！')], () => { S.rm('b'); const g = S.every(() => { cr.z += (1.3 * cr.hh - cr.z) * 0.05; });
            S.lead(cr, [[1080, 700, 30], [1340, 650]], cr.o, () => S.pt('c', 1362, 666, '稻架下的符', () => S.say([nar('（稻架下貼著一張白符，墨色很淡，寫著「迷者歸路」。）'), say('kuzuha', '……這張符，是給人類寫的。她在幫山裡迷路的人。')], () => S.end()))); }), { obj: null, free: 1, kind: 'talk' })); }); }), { obj: null, free: 1, kind: 'talk' })); }) },
      { t: 'fn', map: 'W_R03_07', text: '在契約鳥居坂跟著白紙鶴走', run: (q, done) => G.QSTAGE.scene({ q, done }, S => { const cr = CRANE(S, 280, 640, 1.3); S.pt('h', 760, 636, '鳥居上的護符', () => G.UI.toast('白紙鶴還在前面等你'));
        S.lead(cr, [[430, 690, 40], [600, 660, 30], [782, 634]], cr.o, () => { const f = S.every(() => { cr.z += (2.72 * cr.hh - cr.z) * 0.06; }); S.pt('h', 760, 636, '鳥居上的護符', () => S.say([nar('（鳥居的柱子上，綁著一塊木製護符。正面刻著一個「役」字，背面刻著一行小字。）'),
          say('soma', '（「山若有難，吾必再來。」）'), say('shiro', '……她在等。等山真的需要她的時候。'), say('xue', '這塊護符……收著吧。總覺得以後會再見到她。')], () => { S.rm('h'); S.off(f); S.cam(782, 520); S.later(40, () => { const g = S.every(() => { cr.a = Math.max(0, (cr.a === undefined ? 1 : cr.a) - 0.02); }); S.fx('fx_foeorb', 'tal_hit', { x: cr.x, y: cr.y - cr.z * G.SC.depth(cr.y), size: cr.hh * 0.9, tpf: 3, add: 1, tint: '255,250,235' });
            S.later(60, () => S.say([nar('（白紙鶴停在鳥居上，折起翅膀，變回一張普通的白紙，被風吹走了。）')], () => { S.cam(); S.end(); })); }); })); }); }) },
      { t: 'talk', map: 'hub_shrine', at: 'archive_stand', u: 'n_t_human_elder', name: '茂兵衛爺', pid: 'mohei', text: '回神社告訴茂兵衛爺', lines: [say('mohei', '「山若有難，吾必再來」……是她。是役小角。'),
        say('mohei', '舊冊上說，她收服了兩個鬼，前鬼和後鬼，帶著他們在各地修行。……原來還在。'), say('mohei', '這塊護符，你帶在身上。哪天走到很遠的地方，碰到很強的修驗者——就給她看。')] }],
    done() { F().clue_enno = 1; G.UI.banner('隱藏王線索', '役小角——「山若有難，吾必再來」'); } });

  /* --- 第 4 章：雷紋石的聲音（建御雷線索） --- */
  Q.add({ id: 'c4_s_thunder', ch: 4, title: '雷紋石的聲音', desc: '平八撿到一塊會在夜裡發出聲音的雷紋石。', reward: { exp: 320, gold: 220, item: [22, 3] },
    giver: { map: 'W_R04_03', at: 'center', dx: 180, u: 'n_p_heihachi', name: '平八', pid: 'heihachi', need: () => !!F().boss_W_R04_07,
      lines: [say('heihachi', '蒼真！你聽我說，我沒發瘋。'), say('heihachi', '我從礦坑撿回一塊雷紋石，每天晚上，它都在「說話」。工棚的人都嚇得不敢睡了。'),
        say('xue', '（小雪把耳朵貼近石頭。）……真的有聲音。很低，像打雷前的那種……'), say('xue', '它說：「還……我的……劍。」')] },
    steps: [{ t: 'look', map: 'W_R04_04', at: 'center', dx: 140, label: '井邊的雷紋', text: '帶著雷紋石到雷原井場', lines: [nar('（一走近井邊，雷紋石就開始發燙。井裡的雷光一閃一閃，跟石頭上的紋路一起亮起來。）'),
        say('shiro', '它在呼應這口井。……這塊石頭，原本是井的一部分。'), say('xue', '聲音變清楚了——「高原……最高的地方……」')] },
      { t: 'kill', map: 'W_R04_05', at: 'center', n: 6, foes: ['enemy_raiju', 'muraiju', 'naruikazuchi'], text: '在雷鳴高原擊退被石頭引來的雷妖' },
      { t: 'look', map: 'W_R04_07', at: 'center', dx: -120, label: '神池的石台', text: '把雷紋石放回海崖神池的石台', lines: [nar('（石台中央有一個凹槽，形狀跟雷紋石一模一樣。你把石頭放上去——）'),
        nar('（天空裂開一道雷。雷光裡，站著一個看不清臉的高大武神。）'), say('雷之聲', '……三百年了。終於有人把它送回來。'),
        say('雷之聲', '我是建御雷。這塊石頭，是我的劍鍔。劍本身，我插在更高的地方，鎮住了這一帶的雷。'), say('雷之聲', '人類，你借了雷，也還了一塊石頭。……好。等你夠強的時候，來找我比一場。'),
        nar('（雷光散去。石台上，留下一枚發著藍光的鱗片。）')] },
      { t: 'talk', map: 'W_R04_03', at: 'center', dx: 180, u: 'n_p_heihachi', name: '平八', pid: 'heihachi', text: '回工棚告訴平八', lines: [say('heihachi', '武神？……我挖了一輩子的雷石，從來不知道上面住著神。'),
        say('heihachi', '……我以後下坑之前，會先拜一拜。不是怕，是謝謝。'), say('heihachi', '工棚的大家今晚可以睡個好覺了。謝謝你，蒼真。')] }],
    done() { F().clue_takemi = 1; G.UI.banner('隱藏王線索', '建御雷——「等你夠強的時候，來找我比一場」'); } });

  /* --- 第 5 章：狐火與爐火（葛葉心事） --- */
  Q.add({ id: 'c5_s_kuzuha', ch: 5, title: '狐火與爐火', desc: '葛葉一個人蹲在共灶前，很久都沒有說話。', reward: { exp: 340, gold: 220 },
    giver: { map: 'W_R05_01', at: 'center', dx: 200, u: 'n_fuyuno', name: '冬乃', pid: 'fuyuno', need: () => !!F().boss_W_R05_07,
      lines: [say('fuyuno', '那位狐族的姑娘，從早上就蹲在共灶前面，一直想用她的狐火點灶。'), say('fuyuno', '可是怎麼點都點不著……她也不說話。蒼真，你去看看她吧。')] },
    steps: [{ t: 'look', map: 'W_R05_01', at: 'center', dx: -60, label: '共灶前的葛葉', text: '到共灶前找葛葉', lines: [nar('（葛葉蹲在灶口前，掌心浮著一團青白色的狐火。火碰到柴，柴卻連煙都不冒。）'),
        say('kuzuha', '……你來啦。'), say('kuzuha', '狐火是冷的火。照得亮夜路，嚇得跑壞人，可是煮不熟一碗飯，也暖不了一個人的手。'),
        say('kuzuha', '我想幫炭里點一次灶。就一次。可是……你看，連柴都不理我。'), say('soma', '為什麼這麼想點這個灶？'),
        say('kuzuha', '因為大家都在灶前吃飯啊。人、鬼，坐在一起。……我一直站在外面看。'), say('kuzuha', '我是狐，又是被人類養大的。狐族說我有人味，人類說我是妖。我好像哪邊的灶，都坐不進去。')] },
      { t: 'talk', map: 'W_R05_01', at: 'center', dx: 200, u: 'n_fuyuno', name: '冬乃', pid: 'fuyuno', text: '請冬乃幫忙', lines: [say('fuyuno', '點不著？那當然。灶火是要「借」的。'),
        say('fuyuno', '我們炭里的規矩：新來的人，要從鄰居的灶裡借一根炭，放進自己的灶。借了火，就是一家人了。'), say('fuyuno', '來，這根炭給妳。……狐火點不著柴，那就讓它幫忙照著，看炭別掉出來。')] },
      { t: 'cut', map: 'W_R05_01', lines: [nar('（葛葉捧著那根炭，小心翼翼地放進灶裡。她的狐火在旁邊輕輕照著，像是在替它擋風。）'), nar('（灶裡「噗」地一聲，燒起來了。）'),
        say('kuzuha', '……點、點著了？'), say('fuyuno', '點著了。這下，這口灶也有妳一份了。以後經過炭里，記得回來吃飯。'),
        say('kuzuha', '（葛葉低下頭，耳朵垂了下來，好一會兒才小聲說。）……蒼真。'), say('kuzuha', '我以前覺得，要變成「完整」的狐，或是「完整」的人，才有地方可以待。'),
        say('kuzuha', '可是好像不用。只要有人願意分我一根炭就好了。'), say('soma', '神社的灶，也一直有妳的位置。'), say('kuzuha', '……笨蛋。這種話，要早點說啦。')] }],
    done() { F().kz_heart = 1; G.UI.banner('葛葉的心事', '葛葉傷害 +10%'); } });

  /* --- 第 6 章：守門的理由（白丸心事） --- */
  Q.add({ id: 'c6_s_shiro', ch: 6, title: '守門的理由', desc: '白丸站在八岐試煉場的門前，一動也不動。', reward: { exp: 360, gold: 240 },
    giver: { map: 'W_R06_05', at: 'center', dx: 160, u: 'n_chogaku', name: '澄岳', pid: 'chogaku', need: () => !!F().boss_W_R06_07,
      lines: [say('chogaku', '你的白丸，從剛才就站在試煉場的門前。'), say('chogaku', '他看著那扇門的樣子……像是在等誰從裡面走出來。')] },
    steps: [{ t: 'look', map: 'W_R06_05', at: 'center', dx: -80, label: '門前的白丸', text: '去門前找白丸', lines: [say('shiro', '……蒼真。'), say('shiro', '你有沒有想過，我為什麼一直守在神社的門口？'),
        say('shiro', '三百年前，我還是一隻小狗。被丟在神社的石階下，是一個穿白衣的巫女撿到我的。'), say('shiro', '她叫雪。……跟小雪一樣的名字，一樣的臉。'),
        say('shiro', '走進寶珠的那天晚上，她摸著我的頭說：「白丸，幫我守著門。等我回來。」'), say('shiro', '我就一直守著。守到變成了妖，守到忘記自己原本是什麼樣子。'),
        say('shiro', '……她沒有回來。'), say('soma', '那你現在，還在等她嗎？')] },
      { t: 'cut', map: 'W_R06_05', lines: [say('shiro', '（白丸沉默了很久。）……以前在等。'), say('shiro', '後來小雪出生了。第一次看到她，她才這麼小，抓著我的尾巴不放。'),
        say('shiro', '我那時候才明白——雪要我守的，不是一扇門。是門後面的人。'), say('shiro', '所以我不等了。我守著小雪。這一次，我不會讓任何人一個人走進去。'),
        say('shiro', '……包括你，蒼真。你要是敢一個人衝到最前面，我就咬你。'), say('soma', '好。那我們一起守。'), say('shiro', '（白丸哼了一聲，轉身走回隊伍。尾巴輕輕晃了一下。）')] }],
    done() { F().shiro_heart = 1; G.UI.banner('白丸的心事', '白丸傷害 +10%'); } });

  /* --- 第 7 章：文也的書 --- */
  const burnt = () => C('c7_paper') === 'burn';
  Q.add({ id: 'c7_s_book', ch: 7, title: '文也的書', desc: '紙閣的事情之後，文也一直悶悶不樂。', reward: { exp: 380, gold: 260 },
    giver: { map: 'hub_city', at: 'center', dx: -140, dy: -10, u: 'n_fumiya', name: '文也', pid: 'fumiya', need: () => !!C('c7_paper') && !!F().boss_R07_OSAKABE_TRIAL,
      lines: () => burnt() ? [say('fumiya', '蒼真……我有件事，一直沒說。'), say('fumiya', '我在紙閣裡寫了一本書。寫的是你們——從藥路聚落開始，一路走到這裡的事。'),
        say('fumiya', '紙閣燒掉的時候，書也在裡面。……我知道燒掉是對的。可是我寫了一整年。'), say('fumiya', '火場的灰裡，也許還有幾頁沒燒完。可以陪我去找嗎？')]
        : [say('fumiya', '蒼真，你來看看這個。'), say('fumiya', '紙閣封印以後，我每天晚上都去門口研究封印的紋路。昨天晚上……門縫裡塞出了一張紙。'),
          say('fumiya', '紙上的字，是我的筆跡。可是我從來沒寫過這些。'), say('fumiya', '……寫的是你們的旅程。比我記得的還要詳細。我有點怕。')] },
    steps: [{ t: 'gather', map: 'W_R07_05', text: '在千扇紙閣前找文也的書頁', spots: [
        { at: 'center', dx: -220, label: '門前的紙堆', lines: () => burnt() ? [nar('（灰堆裡夾著半張紙，邊緣焦黑。上面寫著：「藥路的孩子被救回來的那天，蒼真一句話也沒說，只是一直摸著白丸的頭。」）'), say('fumiya', '……這是第一卷。我最喜歡的一段。')]
          : [nar('（門縫裡塞著一張紙：「蒼真在雷原上看著改道的雷，想了很久。」）'), say('fumiya', '……那時候我根本不在雷原。它是怎麼知道的？')] },
        { at: 'center', dx: 60, label: '倒下的書架', lines: () => burnt() ? [nar('（書架底下壓著一頁：「小雪說，她想看一次真正的海。」）'), say('xue', '……我、我有說過這種話嗎？'), say('fumiya', '在漁港那天晚上說的。妳說得很小聲。')]
          : [nar('（封印紋路的縫隙裡，有一隻紙做的小人，手上拿著一支毛筆，正在寫字。）'), say('kuzuha', '是紙人。……它在模仿文也寫字。紙閣裡的紙，想要有人記得它們。')] },
        { at: 'center', dx: 300, label: '門檻下', lines: () => burnt() ? [nar('（最後一頁卡在門檻下，只燒掉了一個角：「我想把這些都寫下來。因為總有一天，會有人問：那時候，是誰守住了這片土地？」）'), say('fumiya', '……這是序。我寫的第一頁。')]
          : [nar('（紙人寫完最後一個字，就靜靜地倒下了。紙上寫著：「請記得我們。我們也是被寫出來的。」）'), say('fumiya', '……我會記得。可是，接下來的故事，我想用我自己的手寫。')] }] },
      { t: 'cut', map: 'W_R07_05', lines: () => burnt() ? [say('fumiya', '三頁。……一年只剩三頁。'), say('fumiya', '可是你知道嗎，蒼真？我一點都不難過了。'),
        say('fumiya', '書燒掉了，可是這些事都還在。你們都還在。我從頭再寫一次就好——這一次，寫到結局。'), say('xue', '那結局要寫得開心一點喔！'), say('fumiya', '……那就要看你們了。')]
        : [say('fumiya', '紙閣想要被記得。所以它學我的筆跡，把你們的故事寫下來。'), say('fumiya', '我把那些紙收好了。等旅程結束，我會把它們跟我自己寫的放在一起。'),
          say('fumiya', '一本是紙閣看見的，一本是我看見的。……合起來，大概就是全部了。'), say('shiro', '……書呆子。'), say('fumiya', '白丸大人，這句話我也會寫進去的。')] }],
    done() { F().fumiyaBook = burnt() ? 'pages' : 'twin'; } });

  /* 夥伴心事：傷害 +10% */
  const dm0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { const P = opt && opt.party;
    if (P && typeof P === 'object' && ((P.id === 'kuzuha' && F().kz_heart) || (P.id === 'shiro' && F().shiro_heart))) mult *= 1.1;
    return dm0.call(this, e, mult, big, fc, opt); };
  /* 第 8 章赴宴：葛葉多一句 */
  { const q = Q.by.c8_m3, s = q && q.steps.find(x => x.t === 'choice'); if (s) { const L0 = s.lines; s.lines = () => { const L = (typeof L0 === 'function' ? L0() : L0).slice();
      if (F().kz_heart) L.splice(Math.max(0, L.length - 1), 0, say('kuzuha', '（葛葉拉了拉你的袖子。）……鬼族的宴席上，也會有灶吧？那我想坐進去看看。'));
      return L; }; } }

  /* ================= 2. 跑腿支線 ================= */
  /* [委託時多說的話, 三處調查（前兩處＝線索、第三處＝找到）, 送回的人, 送回時多說的話, 下一章再見時的話] */
  const B = {
    1: [['那是我爹傳下來的工具箱。鑿子、刨刀，都磨了三十年。', '逃赤鬼的時候丟在路上了……沒有那些，我連一扇門都修不好。'],
      [[nar('（籬笆上有新鮮的刨痕——有人在這裡試過工具。）'), say('shiro', '……箱子被拖走了。往水車那邊。')], [nar('（水車的軸上卡著一把小刨刀，刀柄刻著一個「五」字。）')],
        [nar('（竹林口的石頭後面，工具箱好好地放著，蓋子上壓著一片竹葉。）'), say('shiro', '是小鼬撿到的。……牠們知道這東西很重要。')]],
      '多吉的妻子', ['他嘴上不說，每天晚上都坐在門口發呆。', '今晚，我煮他最愛的芋頭湯。'], '工具回來以後，我幫城裡修好了十三扇門。下一扇，我想替神社修鳥居。'],
    2: [['河童的孩子把頭上的小皿弄丟了。沒有皿，河童不能下水，那孩子躲在我家廚房哭了一整天。', '我一個老太婆，腿不方便……拜託了。'],
      [[nar('（石頭上有濕濕的小手印，一路往蘆葦叢去。）')], [say('xue', '蘆葦被壓倒了一片……有圓圓的東西在這裡滾過。')],
        [nar('（小皿卡在橋墩的縫裡，裡面還盛著一點河水。）'), say('shiro', '皿裡的水沒乾。那孩子還有救。')]],
      '河童長者', ['那孩子是東岸撿到的孤兒。阿常婆婆照顧他，比我們河童還細心。', '河童記恩。下次婆婆過河，河童背她。'], '那孩子現在每天幫我提水。人家說河童會把人拖下水——騙人的，他連跌倒都會先護著我。'],
    3: [['迎親那晚，新娘手上的鈴鐺掉了。那是新娘的母親留下的。', '狐族的規矩，鈴鐺不回來，婚禮就不算完成。'],
      [[nar('（稻架下散著幾根狐毛，還有一截紅繩。）')], [say('xue', '鳥居的柱子上掛著另一截紅繩……是被咬斷的。'), say('kuzuha', '是小狐狸。牠們最喜歡會響的東西。')],
        [nar('（田埂邊，一隻小狐狸抱著鈴鐺睡著了。你輕輕拿走鈴鐺，在牠旁邊放了一顆糰子。）')]],
      '狐族長者', ['新娘聽到鈴聲，哭了。說好像聽見母親的聲音。', '狐族欠你一場婚宴。'], '新娘說，明年春天要來兩岸城看櫻花。到時候，鈴鐺會一路響過橋。'],
    4: [['雷原撤工那天，我把平安符掉在礦坑附近了。是我娘親手縫的。', '我娘在城裡等我……我不敢空手回去見她。'],
      [[nar('（坑道口的木樁上，纏著一條褪色的布繩。）')], [say('xue', '吊橋的板縫裡有一點紅色……是線頭。'), say('shiro', '被風吹過去了。往雷石堆。')],
        [nar('（平安符夾在兩塊雷紋石中間，外面被雷烤得發黑，裡面的紙卻一點都沒燒到。）'), say('xue', '……是娘親的心意護著它吧。')]],
      '平八的娘', ['那孩子從小怕打雷，偏偏去挖雷石。', '舊的我自己收著。我再幫他縫一個新的。'], '我娘把那個燒黑的平安符，跟我爹的牌位放在一起。她說，那是我們家被雷劈過還活著的證據。'],
    5: [['共灶熄火那晚，大家亂成一團，我娘留給我的梳子不見了。', '是黃楊木的，背面刻了一朵山茶花。……我知道現在不是找東西的時候。'],
      [[nar('（灶房後的灰堆裡，有一小片木屑，聞起來是黃楊木。）')], [say('xue', '井邊的石頭上掉了一根髮簪……'), say('shiro', '是那個收炭灰的傢伙。他順手撿了不少東西。')],
        [nar('（晾衣竿下的竹簍裡，梳子跟幾件小東西包在一起，像是準備拿去賣。）')]],
      '千景', ['山茶花的這一瓣，是我小時候弄斷的。娘說，斷了也很好看。', '……謝謝你，連這種小事都幫我記著。'], () => C('c5_truth') === 'truth' ? '共灶重新點起來以後，我每天早上都在灶前梳頭。權太先生說，看起來很像我娘。' : (Q.isDone('c6_s_record') ? '我每天早上都在灶前梳頭。權太先生出獄回來以後，話變少了，可是每天都會來添柴。' : '我每天早上都在灶前梳頭。灶前空著一個位置……我一直替權太先生留著。')],
    6: [['我在兩岸城的舊書攤，看到一本抄本，裡面寫著「古約」兩個字。', '攤主說，書是從赤壁那邊的茶屋流出來的，還缺了幾頁……書庫的爺爺一定很想要。'],
      [[nar('（石碑上的字被風磨平了，只剩「……共守此山……」幾個字。）')], [say('xue', '棧道的扶手上夾著一張濕掉的紙……字還看得出來！是抄本的字跡。')],
        [nar('（茶屋的梁下壓著一個布包，裡面是剩下的三頁抄本。）'), say('shiro', '……有人想把它帶走，可是沒能逃出來。')]],
      '茂兵衛爺', ['抄寫的人在最後一頁寫了一句：「願後人讀時，此約尚在。」', '……還在。老夫替他回答，還在。'], '爺爺把抄本補好了，說要拿去給私塾當課本。我、我負責唸給小孩子聽！'],
    7: [['紙人鬧事的時候，染坊的藍草全被翻倒了。', '藍草要養三年，才染得出布街的「雨廊藍」。剩下的種子，全散在街上了……'],
      [[nar('（石縫裡卡著幾顆深藍色的種子。）')], [say('xue', '後院的水缸裡浮著藍色的泡泡……染液還活著！')],
        [nar('（晒場角落的竹簍裡，藍草的根還連著濕泥土。）')]],
      '芳庵', ['紙人燒掉了，可布街的人還在。人在，藍就在。', '等染好了，給神社的小姑娘做一條頭巾。'], '小雪姑娘的頭巾染好了。顏色……比我年輕時染的還漂亮。'],
    8: [['我弟弟十年前上山，就再也沒回來。大家都說他被鬼吃了。', '可是宿場的馬伕說，看過寫著我家地址的信……卡在山路上。'],
      [[nar('（宿場門口的告示板背後，塞著一個被雨淋皺的信封角。）')], [say('xue', '樹根旁邊有一塊鬼族的木牌……上面用人類的字寫著「平安」。')],
        [nar('（馬廄的乾草堆裡，信用油紙包得好好的。信封上的字歪歪扭扭，像是剛學會寫字。）')]],
      '阿鈴的母親', ['他說，鬼族救了他，教他打鐵。他在山上娶了一個鬼族的姑娘。', '……傻孩子。寫信這種事，十年才寫一封。'], '我娘寫了回信，請鬼族的商隊帶上山。信封上，她畫了一個鬼族的小娃娃——她說那是孫子。'],
    9: [['姐姐八絃說，被土蜘蛛關著的時候，她把絲線一段一段丟出去，想讓人找到她。', '那些絲，是她活下來的證明。我想把它們都撿回來。'],
      [[nar('（回音石上纏著一段發著微光的絲。）')], [say('xue', '蛛網下面也有一段……斷口很整齊，是自己咬斷的。')],
        [nar('（牆角的石縫裡滲著水，最後一段絲被沖得發亮。）')]],
      '笹音', ['這就是最後一段了。……姐姐，妳看，有人找到了。', '我要用這些絲，織一條給姐姐的腰帶。斷掉的地方，我會打成結。'], '腰帶織好了。姐姐繫上以後第一次笑了，說結打得太醜——可是她每天都繫著。'],
    10: [['潮見舞台的面具被浪捲走了。那是祭典用的，三代人都戴過。', '沒有面具，今年的海神祭就辦不成……可是現在的海，誰敢去撿？'],
      [[nar('（舞台下的木樁上，掛著一條面具的紅綁繩。）')], [say('shion', '（汐音把手放進海裡。）……海說，面具往船骸那邊漂了。它不想走遠。')],
        [nar('（面具卡在船骸的桅杆上，臉正對著漁村。）')]],
      '漁村的老漁夫', ['我爹戴過，我戴過，明年換我孫子戴。', '海神祭那天，你們一定要來。'], '海神祭辦了。汐音姑娘在舞台上唱歌，整個漁村都安靜下來聽。'],
    11: [['我爹去年冬天走了。那天我跟他吵架，摔門就出去……回來的時候，他已經不在了。', '聽說活訊石室裡，留著亡者最後的聲音。……我不敢一個人去。'],
      [[say('回聲', '「……梢葉，出門記得穿外衣……」'), say('xue', '……是叮嚀。他最後想的，是妳會不會冷。')], [say('回聲', '「……那天的事，是爹不好……」')],
        [say('回聲', '「……不怪妳。爹從來沒有怪過妳。」'), nar('（冥燈的火搖了一下，像是有人點了點頭。）')]],
      '梢葉', ['我一直以為，他最後一個念頭是在生我的氣。', '……謝謝你們陪我聽完。我想，我可以回家了。'], '我把爹的外衣拿出來穿了。有點大……可是很暖。'],
    12: [['城裡的人想替決戰的你們準備護符，可是大家各自去了不同的地方祈福。', '鎮災社、斷權鳥居、立約殿前——護符都放在那裡。能幫忙收齊嗎？'],
      [[nar('（護符上寫著「阿松・小太」，字是孩子寫的，歪歪扭扭。）')], [nar('（這個護符寫著「平八」，背面補了一句：「雷不可怕。」）')],
        [nar('（最後一包，用一塊雨廊藍的布包著，裡面塞滿了寫著名字的小紙條。）'), say('xue', '……好多人。蒼真，好多好多人。')]],
      '景綱', ['我當了十年城代，第一次覺得，這座城的人是同一條心。'], '護符我收回來了。每一個，都還給了寫名字的人。'] };
  function patch() { const S = G.SIDE2 && G.SIDE2.SIDE; if (!S) return;
    for (const row of S) { const c = row[0], nb = row[7], a = Q.by['c' + c + '_s2_a'], b = Q.by['c' + c + '_s2_b'], d = B[c];
      if (a && a.giver && !a.self) a.giver.need = () => false;   // 改到公告板
      if (!b || !d || b._p || b.self) continue; b._p = 1; const [give, spots, rname, rmore, next] = d;
      const L0 = b.giver.lines; b.giver.lines = [say(nb, give[0]), ...give.slice(1).map(t => say(nb, t))].concat(L0);
      const g = b.steps.find(s => s.t === 'gather'); if (g) g.spots.forEach((sp, i) => { if (spots[i]) sp.lines = spots[i]; });
      const r = b.steps.find(s => s.t === 'talk'); if (r) { const rl = r.lines; r.name = rname; r.pid = (G.ID && G.ID.NM[rname]) || undefined; if (!r.pid) delete r.pid; r.lines = rl.map(x => ({ who: rname, text: x.text })).concat(rmore.map(t => say(rname, t))); }
      b.after2 = { map: 'hub_city', at: 'center', dx: -260 + c * 30, u: row[6], name: nb, lines: () => [say(nb, F()['ch' + (c + 1)] || (c === 12 && F().end) ? (typeof next === 'function' ? next() : next) : '那件事，真的謝謝你。')] }; } }
  const bt0 = G.ASSET.boot.bind(G.ASSET); G.ASSET.boot = () => bt0().then(r => { try { patch(); } catch (e) { console.warn('side1', e); } return r; });
})();

/* ===== r3.560 合併：原 152_side2.js 全文（逐字搬入；本來就緊鄰載入，順序不變。原檔移到 js/_off 保留） ===== */
try {
(function () {
  const Q = G.QST, B = G.BOSS, SC = G.SC; if (!Q || !Q.by.c12_m2) return;
  const F = () => G.SAVE.data.flags, C = k => Q.choice(k), D = id => Q.isDone(id), say = (who, text) => ({ who, text }), nar = t => say('', t), act = fn => ({ do: fn }), T = (w, ...l) => l.map(t => say(w, t));
  const night = v => act(() => { F().ch8_market_night = v; G.SAVE.markDirty(); });

  /* ---------- 第 8 章：和平夜市 ---------- */
  Q.add({ id: 'c8_s_market', ch: 8, title: '人與鬼的夜市', desc: '兩岸城要辦第一次人鬼一起擺攤的夜市。', reward: { exp: 360, gold: 300 },
    giver: { map: 'T_akebi', at: 'center', dx: -160, u: 'n_t_oni_veteran', name: '鬼鍛冶權六', pid: 'gonroku', need: () => !!F().boss_W_R08_07 && C('c8_feast') === 'peace',
      lines: [say('gonroku', '蒼真！你聽說了嗎？景綱大人答應了——今晚兩岸城要辦夜市，鬼族也能進城擺攤！'), say('gonroku', '一百年來第一次。……老實說，大家都很緊張。'),
        say('gonroku', '要是有誰被嚇到、吵起來，這次的和談就白費了。你能來城裡幫忙看著嗎？'), say('xue', '夜市！……蒼真，我們去吧！'), night(1)] },
    steps: [{ t: 'gather', map: 'hub_city', text: '在夜市裡幫忙', spots: [
        { at: [520, 612], label: '鬼族的烤魚攤', lines: [say('oni_uncle', '烤、烤魚……要不要？很好吃的……'), nar('（攤子前一個客人都沒有。人類經過時都繞得遠遠的。）'),
          say('soma', '一串。……不，給我三串。'), say('xue', '好燙！……可是好好吃！大家快來吃，鬼族的烤魚好好吃喔！'), nar('（一個小孩怯生生地走過來，接著是他的母親，然後是一整排人。）'), say('oni_uncle', '……謝、謝謝！')] },
        /* r3.843.0：布棚和烤爐自己擺；客人走得過去才算擺好 */
        { at: [1000, 612], label: '吵架的兩個人', lines: [], play: (q, nx) => G.QSTAGE.scene({ q, done: nx, quiet: false }, S => { const at = { river: [1085, 652], road: [905, 652] }, A = 'a/p/objs/obj_fest_apple.webp', B = 'a/p/objs/obj_fest_fish.webp'; let a = S.prop(A, 1000, 640), b = S.prop(B, 1030, 660);
          S.who('n_stall_vendor', '人類的攤販', 950, 690, { pid: 'vendor_human', face: 1 }); S.who('n_oni_uncle', '鬼族的攤販', 1060, 696, { pid: 'vendor_oni', face: -1 }); const opt = [['往河邊', [], 'river'], ['往路口', [], 'road']];
          const place = L => S.ask(L.concat([say('vendor_human', '那我的布棚擺哪裡？')]), opt, x => S.ask([say('vendor_oni', '我的烤爐呢？')], opt, y => { S.drop(a); S.drop(b); a = S.prop(A, ...at[x]); b = S.prop(B, at[y][0] + (x === y ? 34 : 0), at[y][1] + (x === y ? 14 : 0)); S.smoke(...at[x], 1.2); S.smoke(...at[y], 1.2);
            const P = ['n_yuzukichi', 'n_t_human_townswoman', 'n_oni_child'].map((u, i) => S.who(u, '', 770 - i * 26, 628 + i * 10, { face: 1 })), X = x === y ? at[x][0] - 74 : 1210; let n = 0; P.forEach((h, i) => S.walk(h, X - i * 34, 628 + i * 10, () => { if (++n < 3) return;
              if (x === y) return S.say([say('賣布的人', '客人都卡在橋頭了！')], () => { P.forEach(h2 => S.gone(h2)); place([]); });
              S.say([nar('（第一批客人走進來，沒有人停下來繞路。）'), say('vendor_human', '……這樣客人反而走得進來。'), say('vendor_oni', '哼……算你們人類聰明一次。'), nar('（兩個人嘴上還在嘟囔，手上已經在幫對方搭棚子了。）')], () => S.end()); }, 2.2)); }));
          place([say('vendor_human', '你的攤子擋到我了！'), say('vendor_oni', '是你的布棚太大！')]); }) },
        { at: [1236, 640], label: '橋上的燈籠', lines: [say('kuzuha', '狐族也來湊熱鬧了。……你看，橋上的燈籠，是狐火點的。'), nar('（青白色的狐火和人類的紅燈籠，一盞一盞，從橋的這頭掛到那頭。）'),
          say('kuzuha', '冷的火，跟暖的火，放在一起……好像也滿好看的。')] }] },
      { t: 'cut', map: 'hub_city', lines: [nar('（夜深了。城裡的燈一盞一盞亮著，人和鬼擠在同一條路上，誰也沒有讓誰，誰也沒有吵。）'),
        say('kagetsuna', '……一百年了。我以為我這輩子看不到這種景象。'), say('gonroku', '酒吞大人說，明年要辦得更大。'),
        say('xue', '蒼真……謝謝你帶我來。'), say('xue', '我想記住今天晚上。不管以後發生什麼事，我都想記得——大家曾經這樣，一起笑過。'), night(0)] }],
    done() { F().market8 = 1; } });

  /* ---------- 第 8 章：宵禁的夜（突襲） ---------- */
  Q.add({ id: 'c8_s_curfew', ch: 8, title: '宵禁的夜', desc: '突襲之後，兩岸城下了宵禁。城裡藏著一個鬼族的孩子。', reward: { exp: 360, gold: 260 }, mig: { v: 1, m: [0, 2] },
    giver: { map: 'hub_city', at: 'gate', dx: 60, u: 'n_kagetsuna', name: '景綱', pid: 'kagetsuna', need: () => !!F().boss_W_R08_07 && C('c8_feast') === 'raid',
      lines: [say('kagetsuna', '宵禁下了。天黑以後，誰都不准上街。'), say('kagetsuna', '……可是巡檢回報，城裡好像藏著一個鬼族的孩子。突襲那天跟大人走散的。'),
        say('kagetsuna', '巡檢找到他，會怎麼處理……我不想知道。蒼真，在巡檢之前找到他，送他回山上。'), night(1)] },
    steps: [{ t: 'gather', map: 'hub_city', text: '在宵禁的夜裡找鬼族的孩子', spots: [
        { at: [1430, 812], label: '米埠的米袋', lines: [nar('（米袋被咬開一個小洞，旁邊掉著幾顆米。）'), say('shiro', '……很餓了。這孩子幾天沒吃東西。')] },
        { at: [1078, 470], label: '雨廊下', lines: [nar('（屋簷下的泥地上，有一串小小的腳印。腳印只有三根腳趾。）'), say('xue', '是鬼族的腳……好小。')] },
        { at: [300, 612], label: '布街的布棚下', lines: [nar('（布棚底下縮著一個頭上長著小角的孩子，抱著膝蓋發抖。看到你，他把頭埋得更低了。）'),
          say('oni_child', '……不要殺我。我什麼都沒做……'), say('xue', '（小雪蹲下來，把自己的飯糰遞過去。）不會的。我們是來帶你回家的。'),
          say('oni_child', '……真的？'), say('oni_child', '……你的刀，可以收起來嗎？'), nar('（蒼真把刀解下來，背到背後。）')] }] },
      /* r3.843.0：帶孩子避開巡邏走出城；被看到就退回最近的角落 */
      { t: 'fn', _si: 'n0', map: 'hub_city', text: '避開巡邏，帶孩子走出城', run: (q, done) => G.QSTAGE.scene({ q, done, quiet: false }, S => { const H = G.H, K0 = [310, 632]; H.x = K0[0]; H.y = K0[1]; H.face = 1; const kid = S.who('n_oni_child', '鬼族的孩子', K0[0] - 34, K0[1] + 8, { pid: 'oni_child', face: 1 }); let goal = null, safe = K0.slice(), cd = 0, over = 0;
        const COR = [K0, [560, 640], [930, 632], [1290, 640], [818, 470]], G2 = [[S.who('n_t_human_guard', '', 700, 616, { face: 1 }), [430, 616], [1010, 616]], [S.who('n_t_human_guard', '', 812, 330, { face: 1 }), [812, 340], [812, 585]]].map(([h, a, b]) => ({ h, a, b, to: b, d: [1, 0] }));
        S.ask([...T('xue', '出城有兩條路。蒼真，走哪一條？')], [['走排水口', [say('soma', '從排水口出去。會濕，忍一下。')], 'drain'], ['拿景綱的手令走城門', [say('soma', '我有景綱的手令。走城門。')], 'gate']], v => { goal = v === 'drain' ? [1424, 812] : [808, 284]; S.follow(kid, true); S.pt('g', goal[0], goal[1], v === 'drain' ? '排水口' : '城門', () => { over = 1; S.rm('g');
          S.say(v === 'drain' ? [nar('（排水口的水沒過腳踝。孩子抓著白丸的毛，一聲都沒吭。）')] : [say('巡檢', '……城代大人的字。我剛好要轉過去看河。')], () => S.end()); }, { obj: null, free: 1 }); });
        S.every(() => { for (const g of G2) { const n = g.h.n; if (!n) continue; const dx = g.to[0] - n.x, dy = g.to[1] - n.y, d = Math.hypot(dx, dy); if (d < 3) { g.to = g.to === g.a ? g.b : g.a; continue; } g.d = [dx / d, dy / d]; n.x += dx / d * 1.05; n.y += dy / d * 1.05; n.st = 'walk'; n.tx = g.to[0]; n.ty = g.to[1]; n.spd = 0; if (Math.abs(dx) > 3) n.face = Math.sign(dx); g.ex = n.x + g.d[0] * 62; g.ey = n.y + g.d[1] * 46;
            if (S.t % 34 === 0) S.fx('x2_boss', 'fx_warn_circle', { x: g.ex, y: g.ey, size: 120, by: 'w', sy: 0.5, tpf: 5, loop: 1, layer: 'g', a: 0.45, tint: '255,214,120' }); }
          if (!goal || over) return; for (const c of COR) if (Math.hypot(H.x - c[0], H.y - c[1]) < 60) safe = c; if (cd > 0) { cd--; return; }
          if (G2.some(g => g.ex && Math.hypot(H.x - g.ex, (H.y - g.ey) * 1.6) < 60)) { cd = 60; S.say(T('xue', '有人！先退回布棚下面！'), () => { S.smoke(H.x, H.y, 1); H.x = safe[0]; H.y = safe[1]; if (kid.n) { kid.n.x = safe[0] - 30; kid.n.y = safe[1] + 8; } cd = 90; }); } }); }) },
      { t: 'talk', map: 'W_R08_01', at: 'center', dx: 120, u: 'n_t_oni_veteran', name: '鬼族的母親', pid: 'oni_mother', text: '送孩子回楓谷宴里', lines: [say('oni_mother', '——阿角！'), nar('（孩子從白丸背上跳下來，撲進母親懷裡。）'),
        say('oni_mother', '……人類。是你們打上山的。'), say('oni_mother', '可是……也是你們把我的孩子送回來。'), say('oni_mother', '我不知道該恨你們，還是該謝謝你們。'),
        say('soma', '都可以。……下次，我們想用不一樣的方式見面。'), say('oni_child', '（孩子從母親背後探出頭。）……飯糰，很好吃。'), night(0)] }],
    done() { F().curfew8 = 1; } });

  /* ---------- 第 10 章：河童長者的海外親戚 ---------- */
  Q.add({ id: 'c10_s_kappa', ch: 10, title: '河童長者的海外親戚', desc: '漁港來了一隻說話很奇怪的河童。', reward: { exp: 400, gold: 300 }, mig: { v: 1, m: [0, 2] },
    giver: { map: 'W_R10_01', at: 'center', dx: -200, u: 'n_t_kappa_mentor', name: '海邊的河童', pid: 'kappa_sea', need: () => !!F().ch10,
      lines: [say('kappa_sea', '喀！你就是神社的人喀？'), say('kappa_sea', '我是海裡的河童，五十年前從河裡游出海的喀。'), say('kappa_sea', '我有個表哥，住在共岸那條河。脾氣很壞、皿很亮的那個喀。'),
        say('kappa_sea', '我想見他……可是海河童游不進淡水，一進去皿就會乾喀。能幫我帶句話嗎？'), say('xue', '皿很亮、脾氣很壞……是河童長者！')] },
    steps: [{ t: 'talk', map: 'W_R02_03', at: 'center', u: 'n_t_kappa_mentor', name: '河童長者', pid: 'kappa_elder', text: '回共岸找河童長者', lines: [say('kappa_elder', '……海裡的河童？說話尾巴帶「喀」的？'), say('kappa_elder', '那個笨蛋，還活著啊。'),
        nar('（河童長者轉過身，好一會兒都沒說話。）'), say('kappa_elder', '五十年前，河水乾了一整年。他說要去海裡找活路，我罵他是叛徒。'), say('kappa_elder', '……其實我只是捨不得。'),
        say('kappa_elder', '幫我把這個帶給他。路上別打翻。'), nar('（河童長者把三個竹筒沉進河裡，裝得滿滿的。）'), say('kappa_elder', '共岸的河水。他小時候最愛在這裡泡皿。'), say('kappa_elder', '裝三筒。……他小時候，喝一筒，潑一筒，打翻一筒。')] },
      /* r3.847.0：回到漁港，水妖來搶竹筒（搶到就往海裡跑，打倒拿得回來；最後一筒搶不走） */
      { t: 'fn', map: 'W_R10_01', text: '帶著河水回泊岸漁港', run: (q, done) => { if (!G.QSTAGE) return done(); G.QSTAGE.scene({ q, done }, S => { S.noTide(); const TUBE = 'a/p/objs/obj_water_tubes.webp', bag = S.prop(TUBE, G.H.x, G.H.y, { wk: 0.34 }), o = { left: 3 }; let c = null;
          S.every(() => { const H = G.H, k = G.HERO_H * G.SC.depth(H.y); bag.x = H.x - (H.face || 1) * k * 0.2; bag.y = H.y - 1; bag.z = k * 0.42; S.z.note = '竹筒　剩 ' + (c ? c.left : o.left) + ' 筒'; });
          const go = n => { c = S.loot({ foes: ['isoonna', 'umibozu'], m: 3, left: o.left, exit: [1470, 480], carry: [TUBE, 0.42], title: '水妖來搶河水', sub: n ? '又從海裡爬上來了' : '別讓牠們跑回海裡', got: '竹筒被搶走一筒！', back: '竹筒搶回來了', lost: '一筒河水被帶進海裡了' }, left => { o.left = left; if (!n && left > 0) return S.later(50, () => go(1)); F().c10tube = left; G.SAVE.markDirty(); S.end(); }); };
          S.later(20, () => S.say([say('水妖', '有河水的味道！甜的！給我！')], () => go(0))); }); } },
      { t: 'talk', map: 'W_R10_01', at: 'center', dx: -200, u: 'n_t_kappa_mentor', name: '海邊的河童', pid: 'kappa_sea', text: '把河水交給海邊的河童', lines: () => [say('kappa_sea', '……這是，共岸的水喀？'), say('kappa_sea', { 1: '只剩一筒喀？……那這筒，我不喝，也不潑喀。', 2: '少一筒？沒關係喀，反正有一筒是用來打翻的喀。' }[F().c10tube] || '三筒都在喀？……表哥還記得我會打翻一筒喀。'),
        nar('（他把竹筒裡的水倒在皿上，閉上眼睛。）'), say('kappa_sea', '……一模一樣。五十年了，還是一模一樣喀。'), say('kappa_sea', '表哥他……有說什麼嗎？'),
        say('soma', '他說，他只是捨不得。'), say('kappa_sea', '……笨表哥喀。'), say('kappa_sea', '告訴他，等打完仗，我游到河口等他。河口的水，一半淡一半鹹——剛好喀。')] }],
    done() { F().kappa10 = 1; } });

  /* ---------- 第 10 章：珊庭的人魚歌 ---------- */
  /* r3.847.0：漁網纏了三處，一處一處解；選完再護著她沿淺水游到深水邊，水妖來搶兩次 */
  const NY = 'enemy_ningyo', MERX = 640, MERY = 470, STRIP = S => { const im = S.img('a/p/objs/tide_strip.webp'); S.draw('g', c => { const m = im(); if (m) c.drawImage(m, 300 + Math.sin(G.t * 0.03) * 6, 396 + Math.sin(G.t * 0.02) * 3, 1330, 126); }); }, nyL = t => say('mermaid', t), inP9 = Q.ifp;
  const reef = () => G.STORY.later(2, () => G.QSTAGE.decoRe('W_R10_05'));
  function nets10(q, done) { if (!G.QSTAGE) return done(); G.QSTAGE.scene({ q, done: () => { done(); reef(); } }, S => { S.noTide(); STRIP(S); const m = S.pet(NY, MERX, MERY, 0.86, { face: 1 }), N = [[500, 486], [640, 512], [790, 484]]; let n = 0; const nt = N.map(([x, y]) => S.prop('a/p/objs/obj_net_tangle.webp', x, y, { wk: 0.95 }));
      S.every(() => { m.z = Math.sin(G.t * 0.05) * 2; }); let on = 0; S.every(() => { if (on || !S.near(MERX, 560, 3.2)) return; on = 1; S.say(Q.Lx(nar('（珊瑚礁之間，一個下半身是魚尾的少女靠在岩石上。漁網纏了她三處，越掙扎越緊。）'), nyL('……陸上的人？別過來。'), say('shion', '別怕。我是海神的巫女。'), nyL('巫女大人……我被漁網纏住，游不回深海了。'), nyL('痛……！越拉越緊！'), inP9('shion', '別拉。網是往內收的，要從外面解。')),
        () => N.forEach(([x, y], i) => S.pt('n' + i, x, y + 14, '漁網', () => { S.rm('n' + i); S.cut(x, y, 0.4); S.drop(nt[i]); S.prop('a/p/objs/obj_net_tangle_cut.webp', x, y, { wk: 0.95 }); n++; m.x += n === 1 ? 6 : 0;
          if (n === 3) { S.later(16, () => { S.fx('b_gd_jorm', 'jor_fx_splash', { x: MERX, y: MERY + 10, size: G.HERO_H * 2.6, by: 'w', anc: 'b', tpf: 3 }); G.SC.shake = 5; S.later(26, () => S.say([nar('（網鬆開了。人魚的尾巴用力拍了一下，潑得大家滿身是水。）'), nyL('啊，對不起。……太高興了。')], () => S.end())); }); return; }
          S.later(14, () => S.say(nyL(n === 1 ? '……尾巴有感覺了。' : '你的手好燙。陸上的人都這麼燙嗎？'))); }, { obj: null, free: 1 }))); }); }); }
  function swim10(q, done) { if (!G.QSTAGE) return done(); G.QSTAGE.scene({ q, done }, S => { reef(); S.noTide(); STRIP(S); const home = C('c10_mermaid') === 'shion', H = G.H, m = S.pet(NY, MERX, MERY, 0.86, { face: 1 }), h = { n: m, q: [] }; let w = 0; S.every(() => { m.z = Math.sin(G.t * 0.06) * 2.5; });
      const FO = [['isoonna', 'isoonna'], ['isoonna', 'umibozu']];
      const stop = i => { m._pause = 1; S.guard({ who: h, guard: 1, wave: { foes: FO[i], n: 4 + i }, dist: 300, title: '水妖聞到血味', sub: '別讓牠們靠近人魚', barLabel: '人魚安危', failTitle: '人魚被拖走了', doneTitle: '水妖退了', keepHero: 1, hitDmg: 5, shards: false, lines: { hit: '……！', near: '水妖靠近人魚了！' } }, () => { S.say(Q.Lx(i === 0 ? [nyL('陸上的人，走路好慢。'), !home && inP9('hayate', '妳游泳的時候最好也別摔倒！')] : null), () => { m._pause = 0; }); }); };
      const sail = () => S.lead(m, [[860, 468, 0, () => stop(0)], [1150, 474, 0, () => stop(1)], [1400, 462, 10]], { spd: 1.15, far: 4.6, onFar: () => G.UI.toast('人魚停下來等你') }, () => S.say(home ? [say('shion', '下次漲潮，妳還會來嗎？'), nyL('妳唱，我就聽得到。')] : [nyL('謝謝你們……我會告訴家人，陸上也有溫柔的人。')], () => { S.fx('b_gd_jorm', 'jor_fx_splash', { x: 1400, y: 470, size: G.HERO_H * 1.8, by: 'w', anc: 'b', tpf: 3 }); let t = 0; const f = S.every(() => { t++; m.x += 0.5; m.y -= 1.1; m.a = Math.max(0, 1 - t / 80); if (t % 20 === 0) S.fx('b_kappa', 'kappataisho_tide_wave', { x: m.x, y: m.y, size: G.HERO_H * 0.9, by: 'w', anc: 'b', tpf: 5 }); if (t < 90) return; S.off(f); S.drop(m);
        S.say(home ? [nar('（遠遠的海上，有人把那首歌接了下去。）')] : [nar('（她潛進深海之前，回頭唱了最後一段。這一次，歌聲是高興的。）'), say('shion', '……走掉了。這樣就好。海裡的孩子，要回海裡。')], () => S.end()); }); }));
      if (!home) return S.later(20, sail); m.a = 0; S.fade(() => { m.a = 1; H.x = 560; H.y = 600; H.face = 1; }, () => S.say(Q.Lx(nar('（過了幾天，人魚的傷好了。）'), nyL('這幾天的歌，汐音都學會了。……她唱得比我難過，比我好聽。')), sail)); }); }
  Q.add({ id: 'c10_s_mermaid', ch: 10, title: '珊庭的人魚歌', desc: '每到夜裡，三潮珊庭就傳來歌聲。', reward: { exp: 420, gold: 300 },
    giver: { map: 'W_R10_01', at: 'center', dx: 180, u: 'n_migiwae', name: '汀江', pid: 'migiwae', need: () => !!F().ch10 && D('c10_m3'),
      lines: [say('migiwae', '這幾晚，珊庭那邊一直有人在唱歌。好聽是好聽，可是聽起來好難過。'), say('migiwae', '漁夫們不敢出海，說是海女在招人。……你能去看看嗎？')] },
    steps: [{ t: 'fn', map: 'W_R10_05', text: '去珊庭找唱歌的人', run: nets10 },
      { t: 'choice', map: 'W_R10_05', at: [MERX, 530], name: '受傷的人魚', pid: 'mermaid', obj: null, key: 'c10_mermaid', text: '看看人魚的傷', lines: [nar('（漁網割開了她的尾鰭，傷口很長。汐音蹲下來，輕輕握住她的手。）'),
        say('mermaid', '我一直唱歌，想叫家人來找我。可是潮亂了，誰都聽不到。'), say('shion', '……我的母親，以前也是這樣唱歌的。在她離開海之前。')],
      opts: [{ label: '包好傷口，送她回海裡', v: 'sea', lines: [nar('（汐音用海草包好傷口。）'), say('shion', '走吧。陪妳到水深的地方。')] },
        { label: '帶她去汐音家養傷', v: 'shion', lines: [say('shion', '……真的可以嗎？'), say('soma', '傷好了，再送她回去。在那之前，妳可以多聽她唱歌。'),
          say('shion', '（汐音低下頭，聲音有點抖。）母親離開以後，家裡就沒有人唱歌了。'), say('mermaid', '那……我唱給巫女大人聽。唱到傷好為止。')] }] },
      { t: 'fn', map: 'W_R10_05', text: '護著人魚游到深水邊', run: swim10 }],
    done() { F().mermaid10 = C('c10_mermaid'); } });
  { const go = () => { if (!(G.QSTAGE && G.QSTAGE.DECO)) return setTimeout(go, 60); const on = i => Q.active('c10_s_mermaid') && Q.cur('c10_s_mermaid') === Q.by.c10_s_mermaid.steps[i];
      G.QSTAGE.DECO.push({ map: 'W_R10_05', when: () => on(1), props: [['a/p/objs/tide_strip.webp', 965, 398, { aw: 1330, bob: 124 }], ['a/p/objs/obj_net_tangle_cut.webp', 500, 486, { wk: 0.95 }], ['a/p/objs/obj_net_tangle_cut.webp', 790, 484, { wk: 0.95 }]], pets: [[NY, MERX, MERY, 0.86, { face: 1 }]] });
      G.QSTAGE.DECO.push({ map: 'W_R02_03', when: () => Q.active('c10_s_kappa') && Q.cur('c10_s_kappa') === Q.by.c10_s_kappa.steps[0], props: [['a/p/objs/obj_water_tubes.webp', 900, 690, { wk: 0.42 }]] });
      G.QSTAGE.DECO.push({ map: 'W_R10_01', when: () => Q.isDone('c10_s_kappa'), props: [['a/p/objs/obj_water_tubes.webp', 700, 628, { wk: 0.36 }]] }); }; go(); }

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
    done() { F().ibaraki_heart = 1; G.UI.banner('茨木的心事', '茨木傷害 +10%'); } });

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
    L.push(say('fumiya', C('c2_stone') === 'east' ? '共岸那件事。封印石給了東村。河童搬走了……可是後來，有一隻河童救了東村的孩子。' : '共岸那件事。封印石留給了河童。東村的人到現在還會在河邊放黃瓜。'));
    L.push(say('fumiya', C('c3_bride') === 'reveal' ? '狐族的婚禮。你當場揭穿了假新娘。狐族說，那是他們看過最乾脆的人類。' : '狐族的婚禮。你沒有揭穿，跟著式神走了一整晚。葛葉到現在都說你太慢。'));
    L.push(say('fumiya', C('c4_well') === 'seal' ? (D('c7_s_workers') ? '雷原。井封了，工人們下山找新工作。平八現在跟著岩藏打鐵。' : '雷原。井封了，工人們下山了。……後來他們在哪裡落腳，我還沒問到。') : '雷原。雷脈改了道，礦場還開著。雷流到了爐殿……那也是你們一起收拾的。'));
    L.push(say('fumiya', C('c5_truth') === 'truth' ? '炭里。你說出了真相，權太被放了出來。共灶前，現在留著一個鬼族的位置。' : '炭里。權太替別人背了罪。……這一頁，我寫了很久。'));
    L.push(say('fumiya', C('c6_confess') === 'confess' ? '八岐那一戰。你在試煉場前承認了自己的錯。小雪說，那是她第一次覺得你也會害怕。' : '八岐那一戰。你沒有承認。八岐吞下的「過」，你們是用刀一刀一刀砍回來的。'));
    L.push(say('fumiya', C('c7_paper') === 'burn' ? '古都，紙閣燒了。我的書也燒了。……所以你現在聽到的，是我重寫的版本。' : '古都，紙閣封印了。紙閣替我寫了一本，我自己也寫了一本。兩本合起來，才是全部。'));
    L.push(say('fumiya', C('c8_feast') === 'peace' ? '鬼宴。你打翻了毒酒。人和鬼第一次坐在同一張桌子前。' : D('c8_s_curfew') ? '鬼宴那晚，你們上了山。山上的火燒了三天。……可是你送回了一個鬼族的孩子，這件事我也寫進去了。' : '鬼宴那晚，你們上了山。山上的火燒了三天。……城裡下了宵禁，聽說有個鬼族的孩子躲在城裡，後來被人送回去了。是誰送的，我沒問到。'));
    L.push(say('fumiya', C('c9_spider') === 'spare' ? '蛛窟。你放過了幼蛛。八絃說，她會教牠們織不傷人的網。' : '蛛窟。幼蛛都燒了。孫六說這是對的，可是你那天晚上一句話都沒說。'));
    L.push(say('fumiya', C('c10_tide') === 'refuse' ? '海邊。海神要小雪代替寶珠。你說「不」。海神到現在還在生你的氣，可是也還在看著你們。' : '海邊。海神的要求……你們答應了一部分。小雪說，她不後悔。'));
    if (D('hw1')) L.push(say('fumiya', '……也是那一夜，兩岸城淪陷了。孫六帶出去二十四個人，回來十一個。'));
    L.push(say('fumiya', D('hw8') ? '黃泉那一卷，我想好名字了——「名字」。黃泉裡你們沒有回頭；城門前，我念了二十四個名字，一個都沒漏。' : '黃泉。你們走下去，又走了回來。一次都沒有回頭。'));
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
} catch (e) { console.error('151_side1 原152段', e); }

/* ===== r3.560 合併：原 153_side3.js 全文（逐字搬入；本來就緊鄰載入，順序不變。原檔移到 js/_off 保留） ===== */
try {
(function () {
  const Q = G.QST, B = G.BOSS, SC = G.SC, H = G.H; if (!Q || !B) return;
  const F = () => G.SAVE.data.flags, C = k => Q.choice(k), D = id => Q.isDone(id), say = (who, text) => ({ who, text }), nar = t => say('', t), act = fn => ({ do: fn });
  const qc = () => (G.SAVE.data.qc = G.SAVE.data.qc || {}), later = (n, f) => G.STORY.later(n, f);
  const joined = id => !!F()['join_' + id], inParty = id => !!(G.PARTY && G.PARTY.list && G.PARTY.list.some(p => p && p.id === id));

  /* 共用：在目前地圖開一場頭目戰；stop＝打到剩多少比例就收手 */
  let FT = null;
  function fight(id, map, o, done, tries) { tries = tries || 0; const Df = B.DEF[id], again = () => { if (SC.id === map && tries < 6) G.STORY.later(40, () => fight(id, map, o, done, tries + 1)); };   /* r3.266.0：頭目圖集還沒好、開戰失敗 → 隔一下重試（原本直接沒事發生，任務卡住） */
    Promise.all([B.load(id), G.ASSET.enemies((Df && Df.foes) || [])]).then(() => { if (SC.id !== map) return; if (B.enc) return again();
    const p = SC.snap(H.x + 240, H.y, 'open', 300) || [H.x + 200, H.y];
    const enc = B.start(id, { x: p[0], y: p[1], lv: (SC.def.lv || 1) + (o.lv || 2), sub: o.sub, onWin: () => later(10, done) });
    if (!enc) return again(); if (o.name) enc.name = o.name; for (const u of enc.units) u.hp = Math.round(u.hpMax * (o.hp || 1)); if (o.stop) { enc._thr = enc.units[0].hpMax * o.stop; FT = { enc, msg: o.msg }; } }, again); }
  G.SIDE3 = { fight };   /* r3.219.0：給 166_heart4 用 */
  function ftStep() { const f = FT, enc = f.enc; if (!enc || B.enc !== enc) { FT = null; return; } if (enc.done) return; const u = enc.units[0];
    if (u && u.hp <= enc._thr) { for (const x of enc.units) x.hp = Math.max(x.hp, 1); enc.done = true; enc.winT = 0; B.tg.length = 0; B.zones.length = 0; B.proj.length = 0; G.UI.banner(f.msg[0], f.msg[1]); FT = null; } }

  /* ================= 副本頭目線 ================= */
  /* --- 富士：弁慶的薙刀 --- */
  Q.add({ id: 'dg_fuji', ch: 7, boss: true, postBoss: true, title: '弁慶的薙刀', desc: '富士山頂，義經的身影還站在鳥居下。', reward: { exp: 600, gold: 500 },
    giver: { map: 'D_FUJI_04', at: 'center', dx: -160, name: '源義經', pid: 'yoshitsune', need: () => !!F().boss_D_FUJI_04,
      lines: [say('yoshitsune', '……你贏了。比橋上那次，還要乾脆。'), say('yoshitsune', '我想拜託你一件事。'), say('yoshitsune', '弁慶最後一戰，是站在衣川的橋上，替我擋下所有的箭。他到死都沒有倒下。'),
        say('yoshitsune', '他的薙刀碎成了三段，被人帶走、賣掉，散在各地的橋邊。'), say('yoshitsune', '我想把它拼回來。……那是他這輩子，唯一沒有交出去的一把刀。')] },
    steps: [{ t: 'look', map: 'W_R02_04', at: 'center', dx: 140, label: '橋墩下的木柄', text: '在水閘木橋找薙刀的柄', lines: [nar('（橋墩下卡著一截很粗的木柄，上面纏著褪色的白布，布上寫著密密麻麻的經文。）'), say('xue', '這麼粗的柄……要多大的手才握得住呀。')] },
      { t: 'look', map: 'W_R06_02', at: 'center', dx: -140, label: '押運橋的刀身', text: '在雙軌押運橋找薙刀的刀身', lines: [nar('（押運的貨箱底下，壓著一片彎曲的刀身。刃口全是缺口，像是擋過幾百支箭。）'), say('shiro', '……每一個缺口，都是替別人擋下的。')] },
      { t: 'look', map: 'W_R08_04', at: 'center', dx: 160, label: '宿場的石突', text: '在山路宿場找薙刀的石突', lines: [nar('（宿場的老闆拿它來壓醃菜缸。你說明來意，他二話不說就交了出來。）'), say('post_owner', '……原來是弁慶大人的？那我壓了二十年的醃菜，可真是好福氣。')] },
      { t: 'choice', map: 'D_FUJI_04', at: 'center', dx: -160, name: '源義經', pid: 'yoshitsune', key: 'dg_naginata', text: '把薙刀帶回富士山頂', lines: [nar('（三段薙刀拼在一起，竟然嚴絲合縫。）'), say('yoshitsune', '……一模一樣。'),
        say('yoshitsune', '你覺得，這把刀該去哪裡？弁慶現在在五條大橋上，等著跟人比劍。可是這把刀，也是他的墓。')],
        opts: [{ label: '交還給弁慶', v: 'give', lines: [say('yoshitsune', '……也好。他一定會哭的，那個大個子。'), say('yoshitsune', '替我告訴他：這次，換我在橋頭等他。')] },
          { label: '埋在富士山頂，陪著你', v: 'bury', lines: [nar('（你們在鳥居下挖了一個淺坑，把薙刀放進去。）'), say('yoshitsune', '……謝謝。'), say('yoshitsune', '這樣，我每天都能看見它。弁慶那傢伙，就讓他在橋上好好活著吧。')] }] },
      { t: 'talk', map: 'Q_gojo_bridge_duel', at: 'center', name: '武藏坊弁慶', text: '把薙刀交給五條大橋的弁慶', skip: () => C('dg_naginata') === 'bury', lines: [say('benkei', '這、這是……'),
        nar('（弁慶接過薙刀，那雙比門還寬的手在發抖。）'), say('benkei', '少主……少主讓你帶來的？'), say('soma', '他說，這次換他在橋頭等你。'),
        say('benkei', '（弁慶跪在橋上，哭得像個孩子。）……嗚、嗚哇——！'), say('xue', '（小雪悄悄遞上手帕。手帕太小了，弁慶用它擤了一下鼻子。）')] }],
    done() { F().hasso = 1; G.UI.banner('習得：八艘跳', '閃身／瞬步之後 1 秒內，可免冷卻再接 2 次'); } });
  { const qy = Q.by.c12_s_yoshitsune, t = qy && qy.steps.find(s => s.t === 'talk'); if (t) { const L0 = t.lines; t.lines = () => { const L = (typeof L0 === 'function' ? L0() : L0 || []).slice(), v = C('dg_naginata');
      if (v === 'give') L.push(say('benkei', '少主！薙刀我磨好了！這次換我跟你一起站在橋上！'), say('yoshitsune', '……吵死了。站好。')); else if (v === 'bury') L.push(say('yoshitsune', '富士山頂那把刀，替我守著。……我走了，劍士。'));
      return L; }; } }

  /* --- 蝦夷：爐火與熊靈 --- */
  const EZO = [['熊靈會吃人，村子必須趕走牠。', 'bad'], ['熊靈一直守著爐火的火種。村子的火，本來就是牠給的。', 'ok'], ['女神說沒問題，大家照做就好。', 'bad']];
  function ezoTalk(q, done) { const go = () => G.DLG.start([say('village_chief', '……你要我們讓那頭熊進村？'), say('village_chief', '給我一個理由。一個能讓全村的人晚上睡得著的理由。'),
      { choice: EZO.map(([label, v]) => ({ label, then: v === 'ok' ? [act(() => { qc().dg_ezo = 'ok'; })] : [act(() => { qc().dg_ezo = ''; }), say('village_chief', '……這說服不了任何人。'), say('xue', '（小雪小聲說。）蒼真，想想熊靈在雪原上做了什麼？')] })) }],
    () => { if (qc().dg_ezo !== 'ok') return later(20, go); G.DLG.start([say('village_chief', '……火種？'), say('hearth_goddess', '是真的。一百年前那場大雪，村子的爐全滅了。是熊靈從山裡叼著一塊還在燒的木頭，走了三天三夜送來的。'),
      say('hearth_goddess', '牠的背上，到現在還有那次燒傷的疤。'), say('village_chief', '……我爺爺說過，那年冬天有一頭熊救了村子。我一直以為是故事。'),
      nar('（熊靈慢慢走到村口，低下頭。村長猶豫了很久，伸手摸了摸牠的鼻子。）'), say('village_chief', '……進來吧。爐火旁邊，有你的位置。'), say('hearth_goddess', '謝謝你，人類。……這份火，我借你一點。')], done); }); go(); }
  Q.add({ id: 'dg_ezo', ch: 9, boss: true, postBoss: true, title: '爐火與熊靈', desc: '雪原的村子不讓爐火女神與熊靈靠近。', reward: { exp: 600, gold: 500 },
    giver: { map: 'D_EZO_04', at: 'center', dx: -140, name: '爐火女神', pid: 'hearth_goddess', need: () => !!F().boss_D_EZO_04,
      lines: [say('hearth_goddess', '……打完了，就別急著走。'), say('hearth_goddess', '山下的村子，爐火快滅了。我想去點，可是村民一看到我身邊的熊靈，就拿起柴刀。'),
        say('hearth_goddess', '熊靈不會說人話。我又……不太會說人話。'), say('hearth_goddess', '你會吧？幫我們說說看。')] },
    steps: [{ t: 'look', map: 'D_EZO_03', at: 'center', dx: 120, label: '雪地裡的熊靈', text: '在寒風雪原找熊靈', lines: [nar('（一頭比房子還大的白熊趴在雪裡，背上有一大片舊的燒傷疤。牠看到你，只是慢慢眨了眨眼。）'),
        say('shiro', '……牠很溫和。比很多人類都溫和。'), say('xue', '牠的背……是被火燒傷的嗎？')] },
      { t: 'fn', map: 'D_EZO_01', text: '在雪原入口說服村長', run: ezoTalk }],
    done() { F().hearth = 1; G.UI.banner('爐火加護', '倒下時原地站起一次（每 10 分鐘）'); } });
  let hearthT = -1e9; const hh0 = G.hurtHero; G.hurtHero = function () { const r = hh0.apply(this, arguments);
    if (H.hp <= 0 && F().hearth && Date.now() - hearthT > 600000) { hearthT = Date.now(); H.hp = Math.round(H.hpMax * 0.4); H.inv = Math.max(H.inv || 0, 120); G.UI.banner('爐火加護', '胸口一陣溫暖——你又站了起來'); }
    return r; };

  /* --- 天空：斬蛇劍的古約 --- */
  Q.add({ id: 'dg_sky', ch: 10, boss: true, postBoss: true, title: '斬蛇劍的古約', desc: '須佐之男說，八岐那時候的古約還沒有修好。', reward: { exp: 650, gold: 520 },
    giver: { map: 'D_SKY_04', at: 'center', dx: -160, name: '須佐之男', pid: 'susanoo', need: () => !!F().boss_D_SKY_04 && D('c6_b_sword'),
      lines: [say('susanoo', '你手上那把斬蛇劍，是雲海展望台的試煉給的吧。'), say('susanoo', '劍是真的。可是劍上的古約，還缺最後一句。'), say('susanoo', '去展望台的古約碑看看。然後回來——讓我試試這把劍。')] },
    steps: [{ t: 'look', map: 'W_R06_07', at: 'center', dx: -160, label: '古約碑', text: '到雲海展望台讀古約碑', lines: [nar('（碑上的字被雷劈掉了一半，只剩：「斬蛇之劍，不斬……」）'), say('xue', '不斬什麼？……後面不見了。'), say('shiro', '答案，大概要從須佐之男嘴裡問出來。')] },
      { t: 'fn', map: 'D_SKY_04', text: '在天空神殿接受須佐之男的試劍', run: (q, done) => G.DLG.start([say('susanoo', '讀過了？那就拔劍吧。'), say('susanoo', '我不留手。你也不准留。')], () =>
        fight('susanoo', 'D_SKY_04', { hp: 0.7, stop: 0.35, sub: '試劍', msg: ['須佐之男收劍了', '「夠了。」'] }, () => G.DLG.start([say('susanoo', '……夠了。'),
          say('susanoo', '古約的最後一句是：「斬蛇之劍，不斬伏首之蛇。」'), say('susanoo', '三百年前，我把八岐鎖起來，而不是殺掉牠。因為牠已經低頭了。'),
          say('susanoo', '你在八岐面前也停手過吧？……所以這把劍，現在才是完整的。'), nar('（斬蛇劍的刀身上，浮現出八道雲紋。）'), say('susanoo', '那是八雲。用的時候，記得這句話。')], done))) }],
    done() { F().yakumo = 1; G.UI.banner('習得：八雲斬', '頭目戰中，頭目第一次降到一半血時，八道斬擊打全場'); } });

  /* --- 出雲：道摩的舊式神 --- */
  Q.add({ id: 'dg_izumo', ch: 11, boss: true, postBoss: true, title: '道摩的舊式神', desc: '安倍晴明想說一段關於道摩的往事。', reward: { exp: 650, gold: 520 },
    giver: { map: 'D_IZUMO_04', at: 'center', dx: -160, name: '安倍晴明', pid: 'seimei', need: () => !!F().boss_D_IZUMO_04,
      lines: [say('seimei', '你想知道道摩是什麼樣的人嗎？'), say('seimei', '我們是同一個師父教出來的。他比我聰明，比我用功，也比我……心軟。'),
        say('seimei', '他說封印要犧牲一個人，請師父另想辦法。陰陽寮說他妖言惑眾，把他除了名。……那天，我一句話都沒有替他說。'),
        say('seimei', '古都的夜之町，還留著他年輕時養的式神。它們沒有主人了，在街上遊蕩。'), say('seimei', '替我去看看。……該怎麼處理，你決定。')] },
    steps: [{ t: 'kill', map: 'Q_kyoto_night', at: 'center', n: 2, foes: ['kuroonmyo'], text: '在古都・夜之町平息遊蕩的式神' },
      { t: 'choice', map: 'Q_kyoto_night', at: 'center', dx: 160, name: '最後一隻式神', key: 'dg_shiki', text: '面對最後一隻式神', lines: [nar('（最後一隻式神是一隻白色的紙鶴。它沒有攻擊你，只是叼著一張紙，放在你腳邊。）'),
        nar('（紙上是很工整的字：「今日替河童的孩子治了病。他笑了。術是用來讓大家活下去的。——道滿」）'), say('xue', '道滿……是道摩以前的名字？'), say('xue', '這隻式神……一直帶著他的日記。')],
        opts: [{ label: '放它走', v: 'spare', lines: [nar('（紙鶴繞著你飛了一圈，往夜空飛去。方向是立約殿。）'), say('shiro', '……它要去找它的主人。'), say('xue', '希望道摩先生……還記得自己寫過這句話。')] },
          { label: '打散它', v: 'destroy', lines: [nar('（紙鶴化成灰，日記也跟著燒掉了。）'), say('soma', '……留著，只會被道摩拿去用。'), say('xue', '……嗯。')] }] }],
    done() { if (C('dg_shiki') === 'spare') { if (G.JW) { if (!G.JW.recover('qingming')) G.UI.banner('道摩的舊式神', '紙鶴飛向立約殿'); } else { F().domaLost = (F().domaLost || 0) - 1; G.UI.banner('道摩的舊式神', '紙鶴飛向立約殿'); } } }   /* r3.238.0：放走式神＝追回一顆被奪的玉 */ });

  /* ================= 隱藏夥伴心事 ================= */
  Q.add({ id: 'pt_yorimitsu', ch: 8, title: '童子切的重量', desc: '源賴光說，有一筆舊帳想親自去算。', reward: { exp: 600, gold: 400 },
    need: () => joined('yorimitsu') && !!F().boss_W_R08_07,
    steps: [{ t: 'choice', map: 'W_R08_05', at: 'center', dx: 120, name: '酒吞童子', pid: 'shuten', key: 'pt_yori', text: '帶源賴光到鬼宴會場見酒吞', lines: [say('shuten', '……源賴光。'), say('yorimitsu', '酒吞童子。'),
        nar('（兩個人隔著篝火對望。周圍的鬼族一下子全安靜了。）'), say('shuten', '三百年前，你帶著四天王上山，在酒裡下了毒，砍了我的頭。'), say('yorimitsu', '……是。'),
        say('yorimitsu', '那時候，我相信鬼就是要斬的。童子切砍下去的時候，我一點都沒有猶豫。'), say('yorimitsu', '（賴光轉向你。）蒼真，這一刀……我該道歉嗎？')],
      opts: [{ label: '道歉吧', v: 'sorry', lines: [say('yorimitsu', '（賴光把童子切插在地上，低下頭。）……對不起。'), say('shuten', '……哈。'), say('shuten', '我等這句話，等了三百年。'),
          say('shuten', '拿去。（酒吞丟過來一個紅色的葫蘆。）裡面是我的酒。打不過的時候喝一口，我就來幫你砍。'), say('yorimitsu', '……這個人情，我會還。')] },
        { label: '不必道歉，那是你們各自的戰爭', v: 'pride', lines: [say('yorimitsu', '……也是。道歉，太輕了。'), say('shuten', '哼。至少你沒說謊。'),
          say('shuten', '那就繼續當斬鬼的刀吧。只不過——這一次，給我砍對的東西。'), nar('（童子切的刀身，發出一聲低低的鳴響。）')] }] }],
    done() { if (C('pt_yori') === 'sorry') { F().gourd = 1; G.UI.banner('酒吞的葫蘆', '頭目戰中每 90 秒，酒吞出手橫掃'); } else { F().doujigiri = 1; G.UI.banner('童子切覺醒', '源賴光對鬼族與頭目傷害 +25%'); } } });
  Q.add({ id: 'pt_takemi', ch: 4, title: '雷神的誓', desc: '建御雷說，雷原上有一隻小雷獸很怕他。', reward: { exp: 600, gold: 400 },
    need: () => joined('takemikazuchi') && !!F().boss_W_R04_07,
    steps: [{ t: 'cut', map: 'W_R04_05', lines: [nar('（一隻只有貓那麼大的小雷獸，躲在岩石後面，全身的毛都豎起來了。）'), say('takemikazuchi', '……就是牠。我一靠近，牠就發抖。'),
        say('takemikazuchi', '雷獸王是我的舊識。我把牠跟雷脈一起封起來的時候，這孩子還在蛋裡。'), say('takemikazuchi', '牠大概記得，是我讓牠的爹再也沒回來。'),
        say('xue', '建御雷大人……'), say('takemikazuchi', '雷妖們要來搶牠了。牠身上的雷，還很純。……蒼真，幫我守住牠。不用讓牠喜歡我。')] },
      /* r3.796.0：雷妖衝著小雷獸去（不是原地守點）；小雷獸會怕得發抖、被打到白閃；畫面上方顯示小雷獸安危與剩餘秒數（356 ritual 守護模式） */
      { t: 'fn', map: 'W_R04_05', at: 'center', text: '守住小雷獸 30 秒', run: (q, done) => { if (!G.QSTAGE) return done(); const me = q.steps.find(x => x.text === '守住小雷獸 30 秒'), intro = me && me.lines ? (typeof me.lines === 'function' ? me.lines() : me.lines) : null, c = (SC.def.nodes || {}).center || [836, 600], p = (SC.snap && SC.snap(c[0] - 260, c[1] + 40, 'walk', 200)) || [c[0] - 260, c[1] + 40];
        G.QSTAGE.ritual({ map: 'W_R04_05', p, intro, pet: { type: 'muraiju', k: 0.2 }, guard: 1, dur: 30, hitDmg: 5, foes: ['naruikazuchi', 'enemy_raiju'], maxN: 4, every: 360, elite: false, sigil: 'fx_sigil_raiden', sigK: 0.45, sigA: 0.45, tint: '170,210,255', cam: 0.8, aura: false, shards: false, inflow: false, marks: [], fin: 'calm',
          sfx: ['b_gd_eqfx', 'fx_thunder_hit', '200,220,255', 0.8], title: '守住小雷獸', sub: '雷妖要搶牠身上的雷', barLabel: '小雷獸', failTitle: '小雷獸被抓走了', doneTitle: '雷妖散了', voice: 'takemikazuchi',
          lines: { start: { who: 'takemikazuchi', text: '……別讓牠們碰到那孩子。' }, hit: { who: 'takemikazuchi', text: '那孩子在發抖……快！' }, near: '雷妖撲向小雷獸了！' } }, done); } },
      { t: 'cut', map: 'W_R04_05', lines: [nar('（雷妖散了。小雷獸從岩石後面探出頭，看看你，又看看建御雷。）'), nar('（然後牠慢慢走過去，用頭蹭了蹭建御雷的腳。）'),
        say('takemikazuchi', '（建御雷蹲下來，小心翼翼地伸出手。他的手指在發抖。）'), say('takemikazuchi', '……蒼真。我發過誓，雷要用來守人。'), say('takemikazuchi', '這孩子，我也守。')] }],
    done() { F().raiPet = 1; G.UI.banner('守住了小雷獸', '牠留在建御雷身邊'); } });   /* r3.459.0：小雷獸的支援效果全部拿掉（落雷、建御雷 +30%） */
  Q.add({ id: 'pt_enno', ch: 6, title: '前鬼與後鬼', desc: '役小角的前鬼和後鬼吵架離家出走了。', reward: { exp: 600, gold: 400 },
    need: () => joined('enno') && !!F().ch6,
    steps: [{ t: 'cut', map: 'W_R06_02', lines: [say('enno', '……真是的，那兩個笨蛋。'), say('enno', '前鬼說後鬼搶他的飯糰，後鬼說前鬼打呼太大聲。吵到最後，兩個都跑了。'),
        say('enno', '我收服他們三百年了，還是第一次這樣。'), say('xue', '他們在那裡！……啊，打起來了。'), say('enno', '蒼真，幫我把他們打醒。打醒了，他們就會聽話了。……大概。')] },
      { t: 'fn', map: 'W_R06_02', text: '在雙軌押運橋打醒前鬼與後鬼', run: (q, done) => fight('mb_izumo3', 'W_R06_02', { hp: 0.8, sub: '離家出走的式鬼' }, () => G.DLG.start([
        say('zenki', '……痛痛痛。'), say('goki', '都是你害的！'), say('enno', '（役小角走過去，一人敲了一下頭。）都閉嘴。'),
        say('enno', '三百年前，你們兩個是山裡的惡鬼，搶村子的糧、拆村子的橋。'), say('enno', '我把你們打趴的時候，前鬼說「要殺就殺」，後鬼說「殺我就好，放過他」。'),
        say('enno', '……所以我才沒殺你們。'), say('zenki', '……那個，飯糰我分你一半。'), say('goki', '……我打呼，會小聲一點。'), say('enno', '這樣才對。回家了。')], done)) }],
    done() { F().ennoHeart = 1; G.UI.banner('前鬼與後鬼', '役小角傷害 +15%'); } });

  /* ================= 效果 ================= */
  /* 傷害：賴光／建御雷／役小角 */
  const dm0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { const P = opt && opt.party; if (P && typeof P === 'object') {
      if (P.id === 'yorimitsu' && F().doujigiri && e && (e.boss || e.bb || /oni|shuten|ibaraki/.test(e.type || e.actor || ''))) mult *= 1.25;
      if (P.id === 'enno' && F().ennoHeart) mult *= 1.15; }
    return dm0.call(this, e, mult, big, fc, opt); };
  /* 八艘跳：閃身／瞬步後 1 秒內免冷卻再接 2 次 */
  let hs = { n: 0, t: 0, last: null };
  function hassoStep() { if (!F().hasso) return; const a = H.act, lb = H.lastBody;
    if (a && (a.kind === 'dodge' || a.kind === 'dash') && a !== hs.last) { hs.last = a; if (G.t - hs.t > 60) hs.n = 0; hs.t = G.t; if (hs.n < 2) { hs.n++; if (lb) H.cd['m:' + lb] = 0; } else if (hs.n === 2) { hs.n = 3; } } }
  /* 八雲斬、酒吞的葫蘆、小雷獸 */
  const HH = () => G.HERO_H || 90, ring = (x, y, col) => { if (G.VX && G.VX.ring) G.VX.ring({ x, y, r1: 1.6, life: 20, col }); };
  function hitAll(k, col) { for (const e of G.E) { if (e.st === 'dead' || e.ally) continue; if (e.boss || e.bb) { const d = Math.round(e.hpMax * k); e.hp = Math.max(1, e.hp - d); e.flash = 8; G.NUMS.push({ x: e.x, y: e.y - HH() * 1.2, v: d, t: 0 }); } else G.damageOni(e, 2, true, false, { rune: 1 }); ring(e.x, e.y, col); } }
  let pet = 0, gd = 0, rp = null;
  const SHUTEN = { name: '酒吞童子', pid: 'shuten', anim: 'b_shuten', idle: 'shuten_idle_right3q', walk: 'shuten_walk_right3q', atk: ['shuten_combo_right3q', 'shuten_slam_right3q'], hk: 1.2, nat: 1, say: '喝了我的酒，就得讓我砍一刀！' };
  const RAIJU = { name: '小雷獸', anim: 'x2_pt', idle: 'rai_pup_idle', walk: 'rai_pup_run', atk: ['rai_pup_peek'], hk: 0.4, nat: 1 };   /* r3.231.0：改用小雷獸自己的圖（原本是雷獸王縮小） */
  const slashes = u => { if (!G.VX || !G.VX.custom) return; for (let i = 0; i < 8; i++) G.VX.custom((o, c) => { const q = (o.t - o.d) / 10; if (q < 0 || q > 1) return; const k = HH() * SC.depth(u.y), a = -1.2 + i * 0.37, L = k * 1.6, cx = u.x, cy = u.y - k * 0.6;
      c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(210,235,255,' + (1 - q) + ')'; c.lineWidth = Math.max(2, k * 0.06 * (1 - q)); c.beginPath(); c.moveTo(cx - Math.cos(a) * L, cy - Math.sin(a) * L); c.lineTo(cx + Math.cos(a) * L * (0.3 + q * 0.7), cy + Math.sin(a) * L * (0.3 + q * 0.7)); c.stroke(); c.restore(); }, 12 + i * 8, 'o', { d: i * 8 }); };   /* r3.143.0：八雲斬刀光 */
  function fxStep() { const enc = B.enc;
    if (F().yakumo && enc && !enc.done && !enc._yk) { const u = enc.units[0]; if (u && u.hp < u.hpMax * 0.5) { enc._yk = 1; G.UI.banner('八雲斬', '八道斬擊劈開了雲'); slashes(u); let i = 0; const go = () => { if (i++ >= 8) return; hitAll(0.01, '200,230,255'); SC.shake = 5; later(8, go); }; go(); } }
    if (F().gourd && inParty('yorimitsu') && enc && !enc.done) { if (++gd >= 5400) { gd = 0; if (G.ALLY && G.ALLY.cameo) G.ALLY.cameo(SHUTEN, { onHit: () => { hitAll(0.03, '255,140,90'); SC.shake = 7; } }); else { G.UI.toast('酒吞：「喝了我的酒，就得讓我砍一刀！」'); hitAll(0.03, '255,140,90'); SC.shake = 7; } } } else gd = Math.min(gd, 4800);
    /* r3.293.5：小雷獸改成「叫出來才出現」：平常不跟在身邊；戰鬥中每 8 秒從旁邊衝出來，撲向最近的敵人落一道雷，打完就走 */
    if (rp && G.ALLY && G.ALLY.cam && G.ALLY.cam.includes(rp) && rp.pet) { rp.out = 1; rp = null; }   /* 舊存檔：原本跟在身邊的那隻收回去 */
    if (false && F().raiPet && G.t % 120 === 0 && G.ANIM && !G.ANIM.get('b_raiju') && !(G.ANIM.wait && G.ANIM.wait.b_raiju)) G.ANIM.load('b_raiju').catch(() => {});   /* 落雷圖先備好 */
    if (false && F().raiPet && G.mode === 'play' && !SC.trans && !(G.DLG && G.DLG.active()) && ++pet >= 480) { let b = null, bd = 420; for (const e of G.E) { if (e.st === 'dead' || e.hp <= 0 || e.ally || e.train) continue; const d = Math.hypot(e.x - H.x, e.y - H.y); if (d < bd) { bd = d; b = e; } }
      if (b) { pet = 0; const hit = (o, e) => { e = e || b; if (!e || e.st === 'dead') return; G.damageOni(e, 1.2, false, false, { rune: 1 }); ring(e.x, e.y, '170,210,255'); SC.shake = Math.max(SC.shake || 0, 3); if (G.VX && G.VX.spr) G.VX.spr({ u: 'b_raiju', n: 'raijuo_bolt', x: e.x, y: e.y, z: 0, w: 1.2, add: 1, life: 16 }); };
        if (G.ALLY && G.ALLY.cameo) { rp = G.ALLY.cameo(RAIJU, { onHit: hit }); if (rp) { const sd = b.x > H.x ? -1 : 1, q = (SC.snap && SC.snap(H.x + sd * HH() * 1.6, H.y + 14, 'walk', 200)) || [H.x + sd * HH() * 1.6, H.y + 14]; rp.x = q[0]; rp.y = q[1]; rp.t = 0; } }   /* 從主角身後衝出去，看得到牠跑到敵人身邊再落雷 */
        else hit(null, b); } else pet = Math.min(pet, 470); } }

  /* ================= 夥伴同行副本對話 ================= */
  const TALK = {
    D_FUJI: { who: 'yorimitsu', enter: [say('yorimitsu', '富士……義經公最後的地方。'), say('yorimitsu', '同樣是源氏的武士，我一直敬重他。可是他的結局——我不認同。'), say('soma', '為什麼？'), say('yorimitsu', '他太相信自己的兄長了。武士的忠義，不該是一個人背著走到死。')],
      start: [say('yoshitsune', '源氏的刀……賴光公？'), say('yorimitsu', '九郎。三百年不見，你還是一樣愛逞強。')], half: '源義經：「賴光公，你也覺得我傻吧！」', end: [say('yoshitsune', '……賴光公。忠義，到底是什麼？'), say('yorimitsu', '是活著回去，告訴主公你做了什麼。'), say('yorimitsu', '……你沒有做到。所以這一次，換我們替你做到。')] },
    D_SKY: { who: 'takemikazuchi', enter: [say('takemikazuchi', '天空的神殿……那傢伙在上面。'), say('takemikazuchi', '三百年前，我奉命討伐出雲。須佐之男擋在我面前，我們打了七天七夜。'), say('takemikazuchi', '……最後誰贏了，我們兩個都不肯說。')],
      start: [say('susanoo', '建御雷！你這傢伙也來了？'), say('takemikazuchi', '這次分出勝負吧，須佐之男。')], half: '須佐之男：「建御雷！你的雷變軟了！」', end: [say('susanoo', '……哈。這次，算你們贏。'), say('takemikazuchi', '算「我們」？……也好。'), say('susanoo', '下次，我們兩個單挑。不准帶人類。')] },
    D_IZUMO: { who: 'enno', enter: [say('enno', '出雲……陰陽寮的人最愛的地方。'), say('enno', '晴明那傢伙，修的是陰陽，我修的是山。他用符，我用腳。'), say('enno', '我們的道不一樣。可是我一直很想知道，他到底怎麼看我。')],
      start: [say('seimei', '役小角……山裡的修驗者，也下山了。'), say('enno', '晴明。今天我用腳，你用符。看誰先倒。')], half: '安倍晴明：「役小角，你的腳步還是那麼吵。」', end: [say('seimei', '……我輸了。'), say('enno', '你的符很漂亮。可是太乾淨了，沒有泥土的味道。'), say('seimei', '……你說得對。我一直都只待在乾淨的地方。')] },
    D_EZO: { who: 'enno', enter: [say('enno', '北方的雪原……我年輕時在這裡修行過一個冬天。'), say('enno', '那時候差點凍死，是一頭白熊讓我靠著牠睡了三天。'), say('enno', '……不知道牠還記不記得我。')],
      start: [say('hearth_goddess', '你身上……有熊靈的味道。'), say('enno', '是牠救過我。今天打完，我想去見牠。')], half: '爐火女神：「人類，你們為什麼這麼拚命？」', end: [say('hearth_goddess', '……熊靈說，牠記得你。說你睡覺會說夢話。'), say('enno', '……那件事，請不要說出去。')] } };
  const BOSSMAP = { yoshitsune: 'D_FUJI', susanoo: 'D_SKY', seimei: 'D_IZUMO', ezo: 'D_EZO' }, said = {};
  const pairs = { D_IZUMO: 'yorimitsu' };   // 出雲另一位相關夥伴：賴光（當年與晴明一起討伐酒吞）
  const PAIR = [say('yorimitsu', '晴明……當年討伐酒吞，你在山下替我們佈陣。'), say('seimei', '賴光公。這次，換我被你們討伐了。'), say('enno', '……原來你們兩個認識？'), say('yorimitsu', '老戰友了。他的符，救過我三次命。')];
  const en0 = G.STORY.onEnter; G.STORY.onEnter = function (id) { en0.apply(this, arguments); const k = /^(D_[A-Z]+)_01$/.exec(id || ''); if (!k) return; const t = TALK[k[1]]; if (!t || !inParty(t.who) || said[id]) return;
    said[id] = 1; later(90, () => { if (G.DLG.active() || SC.id !== id) return; const L = t.enter.slice(); if (pairs[k[1]] && inParty(pairs[k[1]])) L.push(...PAIR); G.DLG.start(L); }); };
  if (B.start) { const bs0 = B.start; B.start = function (id) { const enc = bs0.apply(this, arguments); const k = BOSSMAP[id], t = k && TALK[k];
    if (enc && t && inParty(t.who) && SC.id && SC.id.startsWith(k)) { enc._pt = t; later(60, () => { if (B.enc === enc && !G.DLG.active()) G.DLG.start(t.start.slice()); }); } return enc; }; }
  const oe0 = B.onEnd; B.onEnd = function (enc) { if (oe0) oe0.apply(this, arguments); const t = enc && enc._pt; if (t && !enc._spar) later(200, () => { if (!G.DLG.active()) G.DLG.start(t.end.slice()); }); };
  function ptStep() { const enc = B.enc; if (!enc || enc.done || !enc._pt || enc._ph) return; const u = enc.units[0]; if (u && u.hp < u.hpMax * 0.5) { enc._ph = 1; G.UI.toast(enc._pt.half); } }

  const ls0 = G.lootStep; G.lootStep = function () { ls0.apply(this, arguments); if (FT) ftStep(); hassoStep(); fxStep(); ptStep(); };
  /* r3.141.0：最後一隻式神＝紙鶴，飄在任務點上 */
  { const df0 = G.drawFx; G.drawFx = function () { const r = df0.apply(this, arguments);
      try { const VX = G.VX; if (VX && VX.draw2 && SC.id === 'Q_kyoto_night') for (const m of G.QST.marks) if (m.label === '最後一隻式神' && !m.dead && m.x > -999) VX.draw2(G.ctx, 'shiki_crane', Math.floor(G.t / 6) % 4, m.x, m.y - 70 + Math.sin(G.t / 20) * 6, 1.1, { flip: G.H.x < m.x }); } catch (e) {}
      return r; }; }
})();
} catch (e) { console.error('151_side1 原153段', e); }
