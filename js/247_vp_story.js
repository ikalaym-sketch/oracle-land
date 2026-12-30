/* ==========================================================================
 * 檔案    : js/247_vp_story.js
 * 版本    : r3.867.0  (2026-12-30)　人物站位、名牌與對話修正；21 位居民換新圖（頭身比例修正，阿紺、平八的娘、阿鈴、阿春、權太、小太郎、小六改用自己的圖，小六加半身像）；神木大小；外傳隊友台詞；測試頁新增立體模型感開關（預設關）
 * 舊版    : r3.866.0  (2026-12-29)　五段一直跑的地圖（第7章追長壁姬、第10章逃往神社、外傳黑松林、終章地宮崩塌、龍的體內）、14張分層地圖縮圖修正
 * 舊版    : r3.854.0  (2026-12-27)　物件不再補成人（渡口的船頭、漁網、攤子）；船頭的紙人移到岸邊、追的時候有標記和箭頭；八岐大蛇秒殺打不死；巡山排到回禮之後、鎌鼬長兄會幫忙打；拿掉城北多餘的告示
 * 舊版    : r3.851.0  (2026-12-26)　第七批任務 45 件、獵魔人亞瑟與塞拉（主線、支線、同行）、道場每件一條規則、終章夜晚、擊退任務補怪
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.842.0  (2026-12-25)　調查物件換成對的圖和大小；劍豪聽到傳聞後一定遇得到、會來道場；汐音的歌自己唱完；公告板委託名稱和地點一致；河岸町交任務的人站對位置；白羽交給颯；守護之龍列進任務頁
 * 說明    : 外傳「來自遠方的神話」完（gd_end）後開放，任務章節＝第 15 組「外傳　戰慄的血腥魔物」（E01～E06）。台詞依 SCRIPT_v3。
 *           vp_p1～p3　前置（G06 港口：伊莎貝拉、埃里克、馬可；重點時刻 H）→ 出航
 *           vp_m1　漂流（第 1～2 場：E01 暴風、白骨海岸、修船、巨石）　※小島專屬怪物下一批到，暫用鷹身女妖
 *           vp_m2　聖露西亞港（第 3～4 場：抵達、船長的托付、酒館前的獵人）
 *           vp_m3　霍爾頓村（第 5 場：三波、吸血鬼新娘、日記）　vp_m4　黑松林（第 6 場：狼人首領、獵人小屋）
 *           vp_m5　古堡前庭（第 7 場：亞瑟、塞拉一起守三波）　vp_m6　王座廳（第 8 場：召喚 → 德古拉，重點時刻 I）　vp_m7　歸來（第 9 場）
 *           獵人（HUNTER_v5）：第 7 場同戰；vp_end 後 E05 必定、E03／E04 進圖 50% 出現「餘孽戰線」（每 15～25 秒湧出 2～4 隻，上限 8；倒地 5 秒起身，不會死）。
 *              劇情步驟、頭目戰進行中不出現。港口（E02）兩人由 245 居民負責對話。
 *           伊莎貝拉的船：G06（vp_open 後）↔ E01／E02；E02、E01 也能回 G06。王座廳：vp_dracula 後點王座可重打德古拉。
 * 旗標    : vp_p1 → vp_p2 → vp_open → vp_wreck → vp_island（ol_stone_seen）→ vp_port → vp_brief → vp_hunter → vp_village → vp_forest → vp_gate → vp_dracula → vp_end
 * 依賴    : 53_quest、245_vp_base（G.VP）、246_vp_dracula（G.VPD）、20_npc（AMB 泡泡）、226（OCC）、52_hub
 * ========================================================================== */
'use strict';
(function () {
  const Q = G.QST; if (!Q || !Q.add) return;
  const F = () => G.SAVE.data.flags, SC = G.SC, act = Q.act, A = G.ANIM, ctx = G.ctx, TK = 1000 / 60, HH = () => G.HERO_H, H = G.H, S = s => Math.round(s * 60);
  const say = (who, text) => ({ who, text }), nar = t => ({ who: '', text: t }), 蒼 = t => say('蒼真', t);
  const 伊 = t => say('伊莎貝拉', t), 埃 = t => say('埃里克', t), 馬 = t => say('馬可', t), 亞 = t => say('亞瑟', t), 塞 = t => say('塞拉', t), 德 = t => say('德古拉', t);
  const flag = k => Object.assign(act(() => { F()[k] = 1; G.SAVE.markDirty(); }), { _flag: k });   /* r3.488.0：_flag＝測試跳章補旗標用 */
  const go = (to, at) => act(() => { SC.trans = { t: 0, to, at: at || null }; });
  const PN = { shiro: '白丸', kuzuha: '葛葉', ibaraki: '茨木', hayate: '颯', shion: '汐音', yorimitsu: '源賴光', enno: '役小角', takemikazuchi: '建御雷' };
  const team = () => ((G.PARTY && G.PARTY.list) || []).map(P => P.id).filter(id => PN[id]);
  const any = (t, s) => () => { const L = team(), w = L.length ? PN[L[0]] : G.DOGHERE() ? '白丸' : G.SOLOWHO(); return say(w, w === '蒼真' && s || t); };   /* s＝換蒼真說時的句子（語氣不像他的才另外寫） */
  const moment = d => () => { const L = team().filter(i => d[i]); return L.length || G.DOGHERE() ? (L.length ? L : ['shiro']).map(i => say(PN[i], d[i])) : d.soma ? [say('蒼真', d.soma)] : []; };
  const L = (...a) => () => a.flatMap(x => typeof x === 'function' ? [].concat(x()) : [x]);
  const SPX = () => !!(G.BEAST && G.BEAST.set());   /* r3.406.0：吸血鬼三件同時裝備 */
  const VPM = G.VPMAPS = ['E01', 'E02', 'E03', 'E04', 'E05', 'E06'];
  const pick = a => a[Math.floor(Math.random() * a.length)], rnd = (a, b) => a + Math.random() * (b - a);

  /* ---------- 章節：第 15 組「外傳　戰慄的血腥魔物」 ---------- */
  (function hn() { const HB = G.HUB; if (!HB || !HB.chName || !HB.maxCh) return setTimeout(hn, 80);
    const c0 = HB.chName, o0 = HB.open, ids0 = HB.ids, f0 = HB.firstOf, ch0 = HB.chOf, m0 = HB.maxCh;
    HB.chName = c => c === 15 ? '外傳　戰慄的血腥魔物' : c0(c); HB.open = c => c === 15 ? !!F().gd_end : o0(c);
    HB.ids = c => c === 15 ? VPM.filter(i => i !== 'E01' || F().vp_open) : ids0(c); HB.firstOf = c => c === 15 ? 'E02' : f0(c); HB.chOf = id => VPM.includes(id) ? 15 : ch0(id); HB.maxCh = () => F().gd_end ? Math.max(15, m0()) : m0(); })();
  (function bn() { const D = G.DLG; if (!D || !D.BN) return setTimeout(bn, 60); D.BN['德古拉'] = 'vp_dracula'; })();

  /* ============================ 前置支線（G06 港口） ============================ */
  const ISA = { map: 'G06', at: 'center', dx: 420, u: 'n_ep_isabella', name: '伊莎貝拉' };
  Q.add({ id: 'vp_p1', ch: 15, main: true, title: '船長的委託', desc: '港口停著一艘外國帆船。女船長在甲板上指揮卸貨。', reward: { exp: 700, gold: 500 }, need: () => !!F().gd_end,
    steps: [
      Object.assign({ t: 'talk', text: '港口：外國帆船的船長', lines: L(nar('（港口停著一艘外國帆船。甲板上，一位長髮的女船長正在指揮卸貨。）'), 伊('喂，那邊的劍士！對，就是你。'), 伊('我是這艘船的船長，伊莎貝拉。聽港口的人說，你連會飛的巨鷹都打下來過？'),
        蒼('……那是一隻很麻煩的鳥。'), 伊('哈！我喜歡你的說法。'), 伊('港外的礁石那邊，最近有東西在撞船底。我的人不敢下水補貨。幫我清掉，船上的酒隨你喝。'), any('船長是女的耶。……而且很漂亮。', '……沒想到，船長是這麼漂亮的人。'), 伊('謝謝。不過在海上，漂亮不能當飯吃，能打才行。')) }, ISA),
      { t: 'kill', map: 'G07', at: 'center', text: '到海岸與崖清除撞船的海怪',   /* r3.485.0：原本在港口直接開打；台詞說的是港外礁石 → 海岸與崖 */ n: 5, foes: ['gd_sea_wyrmling', 'gd_sea_wyrmling', 'gd_draugr'] },
      Object.assign({ t: 'talk', text: '回報伊莎貝拉', lines: [伊('乾淨俐落！好，從今天起，你就是我船上的朋友了。'), act(() => { F().vp_p1 = 1; G.SAVE.markDirty(); })] }, ISA)] });
  Q.add({ id: 'vp_p2', ch: 15, main: true, after: 'vp_p1', title: '水手的往事', desc: '碼頭的酒桶旁，兩個水手在賭骰子。', reward: { exp: 500, gold: 300 },
    steps: [{ t: 'talk', map: 'G06', at: 'center', dx: 300, u: 'n_ep_erik', name: '埃里克', text: '碼頭：賭骰子的水手', lines: L(nar('（碼頭的酒桶旁，一個高大的金鬍子水手和一個瘦小的南方水手在賭骰子。）'),
      埃('喔？你身上……有英靈殿的味道。'), 蒼('你聞得出來？'), 埃('我是北方來的。小時候，奶奶每晚都講同一個故事：戰死的勇士被女武神帶走，在英靈殿喝酒、打架，等最後一戰。'), 埃('（灌一口酒）我一直以為那是哄小孩的。……看到你，我不太確定了。'),
      馬('別理他，他喝多了就講神話。我比較實際。'), 馬('我講的是真的事——南方的海，晚上會有歌聲。聽到的人，船就會撞上礁石。'), 埃('那也是神話。'), 馬('那是我叔叔的船！'), any('……兩個人都很愛講故事。'),
      埃('家鄉的雪，跟你們這裡不一樣。很乾，很冷，會唱歌。……有一天我會回去的。'), flag('vp_p2')) }] });
  Q.add({ id: 'vp_p3', ch: 15, main: true, after: 'vp_p2', title: '故鄉的信', desc: '伊莎貝拉站在船頭，手裡捏著一封信。', reward: { exp: 700, gold: 500 },
    steps: [Object.assign({ t: 'talk', text: '船頭：伊莎貝拉', lines: L(nar('（伊莎貝拉站在船頭，手裡捏著一封信，臉色蒼白。）'), 伊('……蒼真。'), 伊('家裡來信了。我出生的港口附近，有個叫霍爾頓的村子。'), 伊('信上說，村子……沒有活人了。'), 蒼('發生了什麼？'), 伊('吸血鬼。'),
      伊('一個晚上，整個村子的人都被咬了。白天，屋子裡只剩空的床。到了晚上，他們又回來了——不是人，是別的東西。'), 馬('（臉色發白）霍爾頓……我表姊嫁到那裡。'), 埃('吸血鬼……北方的老人說，那是被詛咒的貴族。不吃麵包，只喝血。'),
      伊('港口的守衛擋不住。教會的人去了，沒有回來。'), 伊('我知道這不是你的事。可是……我想不到還能拜託誰。'),
      moment({ soma: '……我去。', shiro: '她的手在抖。……我去。', kuzuha: '喝血的妖怪？那、那個……不怕，我陪你們。', ibaraki: '吸血？跟鬼搶飯吃的傢伙。我倒想看看長什麼樣子。', hayate: '海那邊的風，聞起來是鐵鏽味。……是血的味道。',
        shion: '整個村子……一個晚上。那些人，一定很害怕。', yorimitsu: '異國之鬼。斬鬼之刀，不問國界。', enno: '前鬼說他想去看看西方的鬼長什麼樣子。後鬼說他想吃西方的點心。……我兩個都同意。', takemikazuchi: '天之下，皆是人間。哪裡有哭聲，就往哪裡去。' }),
      伊('……謝謝。真的，謝謝。'), 伊('船三天後出航。'),
      { choice: [{ label: '前往聖露西亞港', then: [伊('好！全員就位——起錨！'), flag('vp_open'), go('E01', [600, 560])] }, { label: '再準備一下', then: [伊('準備好了就來船上找我。'), flag('vp_open')] }] }) }, ISA)] });

  /* ============================ 第 1～2 場　無名之島 ============================ */
  Q.add({ id: 'vp_m1', ch: 15, main: true, after: 'vp_p3', title: '暴風與無名之島', desc: '航程第五天，天色忽然變黑。', reward: { exp: 800, gold: 560 },
    steps: [
      { t: 'cut', map: 'E01', lines: L(nar('（航程第五天。天色忽然變黑。）'), 馬('船長！西邊的雲在轉！'), 伊('收帆！全部人抓緊！'), 埃('這不是普通的風……雲裡有東西在叫！'), nar('（巨浪。船身斷裂聲。畫面轉黑。）'), nar('（——白骨海岸。）'),
        蒼('……咳。這裡是……'), 伊('（扶著斷掉的桅杆）都還活著？點名！'), 馬('活著！'), 埃('活著。……船不太活。'), 伊('海圖上沒有這座島。'), any('沙灘上的柱子……是很老的石頭。比神社還老。'), flag('vp_wreck'),
        伊('船底破了三個洞，主桅斷了。要木材，很多木材。'), 埃('林子那邊有大樹。可是……'), nar('（樹林裡傳來尖銳的鳥叫。鷹身女妖從樹梢俯衝而下。）'), 埃('……可是有那個。')) },
      { t: 'kill', map: 'E01', at: [1300, 520], text: '擊退鷹身女妖、收集木材', n: 8, foes: ['ol_harpy'] },
      { t: 'look', map: 'E01', at: 'boulder', label: '沙灘中央的巨石', text: '調查沙灘中央的巨石', lines: L(any('這些怪……上半身是人的樣子。好奇怪。'), 馬('南方海上的傳說……上半身是女人、下半身是鳥。真的有啊。'),
        nar('（巨石上刻著看不懂的文字。手一碰，石頭裡傳來很微弱的聲音——像心跳，又像有人在遠方說話。）'), 蒼('……石頭在響。'), any('像在叫誰。……不是叫我們。'), 伊('別碰太久。這座島不對勁。先修船，離開這裡。'), flag('ol_stone_seen')) },
      { t: 'talk', map: 'E01', at: 'ship', dx: 80, u: 'n_ep_erik', name: '埃里克', text: '海邊：把木材交給埃里克', lines: L(埃('好了！補得比原本還結實！'), 伊('（回頭看了巨石一眼）……走吧。'), flag('vp_island'), go('E02', [700, 760])) }] });

  /* ============================ 第 3～4 場　聖露西亞港 ============================ */
  Q.add({ id: 'vp_m2', ch: 15, main: true, after: 'vp_m1', title: '聖露西亞港', desc: '白色石牆、紅瓦屋頂。港口很熱鬧，可是每個人說話都很小聲。', reward: { exp: 800, gold: 560 },
    steps: [
      { t: 'cut', map: 'E02', lines: L(nar('（白色石牆、紅瓦屋頂、教堂鐘樓。港口很熱鬧，可是每個人說話都很小聲。）'), 伊('這裡就是聖露西亞港。我出生的地方。'), any('好多石頭房子。地上也是石頭。……走起來腳好硬。', '石頭的房子，石頭的路。……跟我們那邊完全不一樣。'),
        say('衛兵隊長', '伊莎貝拉船長？你回來了……你不該回來的。'), 伊('霍爾頓的事，是真的嗎？'), say('衛兵隊長', '（低頭）……是真的。我們派了二十個人去。回來的只有三個，其中兩個，第二天晚上就不見了。'), flag('vp_port')) },
      { t: 'talk', map: 'E02', at: 'captain', u: 'n_ep_isabella', name: '伊莎貝拉', text: '碼頭：船長的托付', lines: L(伊('蒼真。霍爾頓在港口北邊，穿過那條石橋，一直往森林的方向走。'), 伊('如果你看到村裡的人……他們已經不是人了。不要猶豫。'),
        伊('……可是，如果有人還活著，拜託你帶他回來。'), 蒼('我會的。'), 伊('（抓住你的手腕）還有。你一定要回來。'), 伊('我的船，還欠你好幾桶酒。'),
        埃('我跟村裡的獵人學過：吸血鬼怕光、怕銀、怕大蒜。……不過你們的刀，大概比這些都可靠。'), 馬('（遞上一個小布包）表姊的照片。如果……如果你看到她，告訴她，我來了。'), flag('vp_brief')) },
      { t: 'talk', map: 'E02', at: [440, 452], u: 'n_ep_hunter_m', name: '亞瑟', text: '酒館前：穿暗紅長大衣的男人', lines: L(nar('（酒館前。一個穿暗紅長大衣的男人靠著牆，腰上掛著長鞭；旁邊坐在木箱上的銀髮女子抱著一根短杖。）'),
        亞('……東方來的劍士？伊莎貝拉船長請來的？'), 塞('我們是獵人。專門獵吸血鬼的那種。我是塞拉，他是亞瑟。'), 亞('霍爾頓的事，我們晚到了一步。'), 塞('村子和森林，你們先走。我們去古堡那邊探路。'),
        塞('古堡前面，我們會等你們。那裡的東西太多，一兩個人過不去。'), any('鞭子……跟魔法？好奇怪的組合。'), 塞('（微笑）很常被這麼說。'), 亞('……別死在路上。我們只等活人。'), flag('vp_hunter')) }] });

  /* ============================ 第 5 場　霍爾頓村 ============================ */
  const SCN = (q, done, run, o) => (G.QSTAGE ? G.QSTAGE.scene(Object.assign({ q, done }, o || {}), run) : done()), OBJ = n => 'a/p/objs/obj_' + n + '.webp', ifp = (i, t) => (Q.ifp ? Q.ifp(i, t) : null), HK = y => G.HERO_H * G.SC.depth(y);
  Q.add({ id: 'vp_m3', ch: 15, main: true, after: 'vp_m2', title: '霍爾頓村', desc: '穿過北邊的石橋，往森林的方向。', reward: { exp: 850, gold: 600 },
    steps: [
      { t: 'cut', map: 'E03', lines: L(nar('（村子很安靜。窗戶都開著，窗簾在風裡飄。）'), any('沒有聲音。連蟲都不叫。'), nar('（井邊，一個穿著睡衣的女人背對著你。）'), 蒼('……你還好嗎？'), nar('（女人轉頭。眼睛是紅的。嘴角有血。）'),
        nar('（村民從屋子裡一個接一個走出來。）'), any('他們的心跳……沒有了。')) },
      { t: 'hold', map: 'E03', at: [760, 560], text: '撐過村民的三波圍攻', sec: 45, waves: 3, n: 4, foes: ['vp_villager_m', 'vp_villager_f', 'vp_bats', 'vp_villager_m'] },
      { t: 'cut', map: 'E03', lines: [nar('（墓園的方向，傳來女人的笑聲。一個穿黑色禮服的美麗女人站在墓碑上。）'), say('吸血鬼新娘', '真是失禮。闖進別人家，還打擾了主人的晚餐。'), say('吸血鬼新娘', '伯爵大人說了——今晚，這個村子的血，全部歸他。')] },
      { t: 'kill', map: 'E03', at: 'graveyard', text: '擊退吸血鬼新娘', n: 3, foes: ['vp_bride', 'vp_bats', 'vp_villager_f'], elite: '吸血鬼新娘', eliteSub: '伯爵的新娘' },
      { t: 'look', map: 'E03', at: 'church', label: '廢墟裡的日記', text: '翻看廢墟裡的日記', lines: L(say('吸血鬼新娘', '（倒下）……伯爵大人……會為我……報仇……'), nar('（教堂廢墟裡，找到一本日記。）'),
        nar('（日記：「第七天。他從森林那頭的城堡下來。他說他叫德古拉。他說，他只是來找一位新娘。」）'), nar('（日記：「第九天。神父沒有回來。」）'), nar('（日記：「第十天。如果有人看到這本日記——不要去那座城堡。」）'),
        蒼('……德古拉。'), any('（看著井邊）那個女人的口袋裡，有一張照片。……跟馬可給我們的一樣。'), flag('vp_village')) },
      /* 一家一家敲門，找還活著的人 */
      { t: 'fn', map: 'E03', text: '一家一家看，有沒有人還活著', run: (q, done) => SCN(q, done, S => { const DR = [['a', 330, 432, '麵包店', '（烤爐還是溫的。麵包烤焦了，沒有人拿出來。）'], ['b', 640, 424, '有紅色窗簾的家', '（桌上擺著三副碗筷。湯只喝了一半。）'], ['c', 1140, 428, '教堂的地窖', '（門從裡面用長椅頂住。推開以後，沒有人。牆上刻著一道一道的線，刻到第十一道。）']]; let n = 0;
          S.say(Q.Lx(蒼('船長說，有人活著就帶他回去。'), ifp('shion', '……一家一家看吧。')), () => DR.forEach(([id, x, y, nm, t]) => S.pt(id, x, y, nm, () => S.say([nar(t)], () => { S.rm(id); if (++n < 3) return; S.pt('d', 800, 420, '最後一家', () => { S.rm('d'); S.say([nar('（床底下有聲音。）')], () => { const c = S.pet('n_a_cat', 800, 408, 0.36, { face: -1, act: 'walk' }); S.go(c, 780, 440, () => { c.act = 'idle'; c.face = G.H.x < c.x ? -1 : 1; S.say([nar('（一隻貓走了出來，看了看你們，坐下來舔腳。）'), 蒼('……活著的，只有你。')], () => { const T = S.train({ gap: 0.7 }); T.add(c); S.pt('e', 130, 470, '往港口的石橋', () => { S.rm('e'); T.stop(); c.act = 'walk'; S.go(c, 96, 486, () => { c.act = 'idle'; c.face = 1; S.say([nar('（貓跟在後面，一直跟到石橋，坐了下來。）')], () => { F().vp_cat = 1; G.SAVE.markDirty(); S.end(); if (G.QSTAGE.decoRe) G.QSTAGE.decoRe('E03'); }); }, 1.6); }, { obj: null, free: 1 }); }); }, 1.2); }); }, { obj: null, free: 1 }); }), { obj: null, free: 1 }))); }) }] });
  { const go = () => { if (!(G.QSTAGE && G.QSTAGE.DECO)) return setTimeout(go, 60); G.QSTAGE.DECO.push({ map: 'E03', when: () => !!F().vp_cat && !F().vp_end, pets: [['n_a_cat', 96, 486, 0.36, { face: 1 }]] }); G.QSTAGE.DECO.push({ map: 'E02', when: () => !!F().vp_cat && !!F().vp_end, pets: [['n_a_cat', 752, 724, 0.36, { face: -1 }]] }); }; go(); }

  /* ============================ 第 6 場　黑松林 ============================ */
  /* r3.866.0：被狼群追（一直跑的地圖，規則在 356）：往右跑到空地；倒下的樹擋住路的時候打倒圍上來的，再砍開 */
  (G.RUNMAPS = G.RUNMAPS || {}).Q_run_wood = { name: '黑松林・獸徑', dir: 1, from: 'E04', band: [548, 830], seq: ['a', 'b', 'a', 'b', 'a', 'b', 'a', 'b'], cam: { yt: 436, yb: 840, k: 420, sq: 0.8 }, units: ['x2_core'],
    rk: [['a/p/objs/run_rock_wood1.webp', 160], ['a/p/objs/run_rock_wood2.webp', 116, 0.9]], rocks: [[1300, 620, 1], [1850, 790, 2], [2400, 700, 1], [2950, 600, 1], [3400, 800, 2], [5250, 640, 1], [5750, 790, 1], [6300, 610, 2], [6800, 730, 1], [7350, 800, 1], [7850, 630, 1], [9800, 770, 1], [10300, 620, 1], [10800, 710, 2], [11300, 800, 1], [11800, 610, 1], [12300, 730, 1]],
    gates: [[4400, ['vp_werewolf', 'vp_ghoul', 'vp_bats', 'vp_ghoul']], [8950, ['vp_werewolf', 'vp_ghoul', 'vp_werewolf', 'vp_bats', 'vp_bats']]], cpt: [420, 3500, 4700, 8000, 9250],
    chase: { cl: ['#111920', '#1a252d', '#0c1217', '#26343d', '#080c10'], al: 0.92, pack: { k: 1, L: [['vp_werewolf', 70, 0], ['vp_werewolf', 200, 40], ['vp_werewolf', 130, 130], ['vp_werewolf', 250, 170]] }, grab: (S, x, y, n) => { for (let i = 0; i < Math.min(3, n); i++) S.fx('x2_core', 'fx_hit_cut', { x: x + (i - 1) * 24, y: y - HK(y) * (0.4 + i * 0.12), size: HK(y) * 1.5, by: 'w', tpf: 3, delay: i * 7, tint: '255,120,110' }); } },
    wall: { act: 'cut', hw: 190, P: [['a/p/objs/run_tree.webp', 460, 120, 0], ['a/p/objs/run_tree.webp', 440, 262, -40]], open: 'a/p/objs/run_tree_cut.webp' },
    fall: { kind: 'leap', pet: 'vp_werewolf', k: 1, tint: '255,120,100', hit: (S, x, y, k) => { S.fx('x2_core', 'fx_hit_cut', { x, y: y - k * 0.5, size: k * 1.9, by: 'w', tpf: 3 }); S.fx('x2_core', 'fx_dust', { x, y, size: k * 1.6, by: 'w', tpf: 3, a: 0.7, layer: 'g' }); } },
    fell: ['soma', '……還跑得動。走！'], start: ['快跑！', '往右，跑到林子裡的空地'], shut: ['倒下的樹擋住了路', '先打倒圍上來的'], go: ['砍開了！', '快跑！'], bar: ['離空地還有 # 步', '圍上來的還有 # 隻'],
    talk: [[1700, ['soma', '兩邊的樹叢裡也有。別停！']], [6100, ['ghost', '……獵物……伯爵的……獵物……'], ['soma', '牠們在把我們往前趕。']], [10100, ['soma', '前面有空地！']]] };
  Q.add({ id: 'vp_m4', ch: 15, main: true, after: 'vp_m3', title: '黑松林', desc: '針葉林裡的霧很重。', reward: { exp: 850, gold: 600 },
    steps: [
      { t: 'cut', map: 'E04', lines: L(nar('（針葉林裡的霧很重。月光從樹縫裡漏下來。）'), any('狼的嚎叫。不只一隻。'), nar('（霧裡亮起一對一對的眼睛，慢慢圍了過來。）'), 蒼('……跑！')) },
      { t: 'fn', map: 'E04', text: '甩開狼群，跑到林子裡的空地', run: (q, done) => G.QSTAGE.runTo('Q_run_wood', q, () => { done(); SC.trans = { t: 0, to: 'E04', at: null }; }) },
      { t: 'cut', map: 'E04', lines: [nar('（林子深處，一隻銀色鬃毛的巨狼人扯斷身上的鎖鏈。）'), say('狼人首領', '伯爵……的獵物……全部……我的……')] },
      { t: 'kill', map: 'E04', at: 'clearing_center', text: '擊退狼人首領', n: 3, foes: ['vp_wolf_alpha', 'vp_werewolf', 'vp_ghoul'], elite: '狼人首領', eliteSub: '扯斷鎖鏈的銀鬃巨狼' },
      { t: 'look', map: 'E04', at: 'cabin', label: '獵人小屋的殘骸', text: '調查獵人小屋', lines: L(nar('（獵人小屋的殘骸裡，牆上刻著字：「狼是伯爵的狗。城堡在月亮下面。」）'), Q.ifp ? Q.Lx(ifp('shion', '月亮下面……往月亮那邊走？'), () => (G.PARTY && G.PARTY.slots && G.PARTY.slots().includes('shion')) ? null : 蒼('月亮下面……往月亮那邊走。')) : null, flag('vp_forest')) },
      /* 照著月光走出霧 */
      { t: 'fn', map: 'E04', text: '照著月光走，離開這片林子', run: (q, done) => SCN(q, done, S => { let at = null; S.every(() => { if (S.t % 7 === 0) S.fx('x2_core', 'fx_smoke', { x: G.H.x + (Math.random() - 0.5) * 760, y: 480 + Math.random() * 330, size: 260 + Math.random() * 180, by: 'w', tpf: 9, a: 0.34, tint: '190,200,220' }); if (at && S.t % 26 === 0) { const [x, y] = at; for (let i = 0; i < 3; i++) S.fx('fx_common', 'skill_light_pillar_b', { x: x - i * 34 * Math.sign(x - 836 || 1), y: y + i * 14, size: HK(y) * 3.4, by: 'h', anc: 'b', tpf: 8, add: 1, a: 0.34, tint: '170,200,255' }); } });
          const X = [[230, 560, '左邊的樹縫'], [700, 480, '中間的樹縫'], [1430, 520, '右邊的樹縫']], ord = [0, 2, 1]; const W = ord.map((o, i) => ({ P: X.map(([x, y, nm], j) => [x, y, nm, j === o]), set: () => { at = X[o]; }, L: i === 0 ? [nar('（霧裡看不見路。只有月光，從同一個方向照進來。）')] : null }));
          G.H.x = 836; G.H.y = 660; S.forks(W, { start: [836, 660], wrong: () => [nar('（又看到了那間獵人小屋。）')] }, () => { at = null; S.cam(1500, 380); S.later(40, () => S.say([nar('（樹到這裡就沒有了。月亮底下，立著一座黑色的城堡。）')], () => { S.cam(); S.end(); })); }); }) }] });

  /* ============================ 第 7 場　古堡前庭（獵人同戰） ============================ */
  Q.add({ id: 'vp_m5', ch: 15, main: true, after: 'vp_m4', title: '瓦拉克古堡', desc: '吊橋放下著，像在等人。', reward: { exp: 900, gold: 640 },
    steps: [
      { t: 'cut', map: 'E05', lines: L(nar('（吊橋放下著，像在等人。古堡的尖塔刺進滿月裡。）'), any('門是開的。……他在等我們。'), 亞('（從吊橋邊走出來，甩開鞭子）來了。比約定的還準時。'),
        塞('石像要醒了。我在後面，你們在前面——亞瑟，別衝太快。'), 亞('……我盡量。'), nar('（城牆上的石像鬼雕像，一座接一座睜開眼睛。）')) },
      /* r3.796.0：石像鬼和騎士衝向城門前的前庭——守住吊橋口（上方「前庭」安危條與剩餘秒數，獵人照舊並肩作戰；356 ritual 守護，無施法者） */
      { t: 'fn', map: 'E05', at: [900, 640], text: '和獵人一起守住前庭', run: (q, done) => { if (!G.QSTAGE) return done();
        G.QSTAGE.ritual({ map: 'E05', p: [900, 640], caster: false, guard: 1, dur: 50, hitDmg: 3, foes: ['vp_knight', 'vp_gargoyle', 'vp_bats', 'vp_knight'], maxN: 5, every: 380, elite: true, dist: 380,
          sigil: 'fx_ally_circle', sigilU: 'x2_boss', sigK: 0.9, sigA: 0.75, tint: '220,180,255', aura: false, shards: false, inflow: false, marks: [], fin: 'calm', cam: 1.4, sfx: ['fx_foeorb', 'dark', '150,90,180', 1.0],
          title: '守住前庭', sub: '石像鬼醒了', barLabel: '前庭', failTitle: '前庭失守了', doneTitle: '城門開了', lines: { hit: '前庭被衝進來了！', near: '石像鬼撲向城門了！' } }, done); } },
      { t: 'cut', map: 'E05', lines: [nar('（城門自己打開了。裡面傳來管風琴的聲音。）'), 亞('王座那邊，是你們的戰場。'), 塞('我們守住門口，不讓別的東西進去打擾你們。……一定要回來。'), flag('vp_gate')] }] });

  /* ============================ 第 8 場　王座廳・德古拉 ============================ */
  const VPD = () => G.VPD;
  function throneFight(q, done) { const D = VPD(), B = G.BOSS; if (!D || !B) { done(); return; }
    Promise.resolve(B.load('vp_dracula')).then(() => G.ASSET.enemies(['vp_knight', 'vp_bats', 'vp_bride'])).then(() => { if (SC.id !== 'E06') return; const TH = D.TH; TH.gone = false; TH.st = 'seat'; TH.t0 = G.t; G.CAMLOOK = Object.assign({}, D.LOOK);
      G.DLG.start(L(nar('（長長的紅地毯。月光穿過彩繪玻璃，在地上投出紅色和藍色的光。王座上，一個蒼白的男人托著下巴。）'), 德('歡迎。遠道而來的客人。'), 德('我很少有客人。大部分人，走不到這裡。'),
        () => SPX() ? [德('……等一下。'), 德('那把劍。那件披風。還有，你手上的那枚戒指。'), 德('你的樣子……讓我想起了他。我的兒子。他也是這樣站在我面前，劍尖對著我。'), 德('……還有她。'),
          德('那枚戒指，是我在教堂的台階上給她的。她笑著說，金子會褪色，約定不會。'), 德('後來，人類說她是魔女，把她燒死了。她只是在替他們治病。'), 蒼('所以你恨人類。'),
          德('恨？……不。我只是不再相信「約定」這種東西了。'), 德('來吧，穿著我兒子影子的劍士。讓我看看，那把劍是不是也一樣，不肯原諒我。')] : [   /* r3.406.0：吸血鬼三件同時裝備的特殊對話（259） */
        德('……門外那兩隻小老鼠，也還活著啊。格雷家的人，總是學不乖。'), 蒼('霍爾頓村的人，是你做的？'), 德('「做」？……多麼粗魯的說法。我只是讓他們不再害怕死亡而已。'),
        德('你知道嗎，東方的劍士。人類活得太短。一眨眼就老了，一眨眼就死了。'), 德('我給了他們永遠。'), 蒼('你給他們的是你的飢餓。'), 德('（輕笑）……說得好。'), 德('可惜，我今晚的新娘，被你們弄壞了。'), 德('那就——讓我的僕人先招待你們吧。')])(), () => {
        const lv = Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1) + 1), mobs = [];
        TH.summon(() => { const P = [[1180, 560, 'vp_knight'], [1240, 700, 'vp_knight'], [1050, 640, 'vp_bride'], [1120, 760, 'vp_bats'], [1300, 620, 'vp_bats']];
          for (const [x, y, k] of P) { const p = SC.snap(x, y, 'walk', 160) || [x, y]; TH.sig.push({ x: p[0], y: p[1], t0: G.t }); const e = G.spawnOni(p[0], p[1], 30, lv, k); if (e) { mobs.push(e); if (k === 'vp_bride') { e.hp = e.hpMax = e.hpMax * 3; e.elite = '吸血鬼新娘'; } } } }, () => { G.CAMLOOK = null; });
        const wait = setInterval(() => { if (SC.id !== 'E06') { clearInterval(wait); return; } if (TH.st !== 'seatwait' || !mobs.length || mobs.some(e => e.st !== 'dead' && e.hp > 0 && G.E.includes(e))) return; clearInterval(wait);
          G.DLG.start([nar('（打倒後。德古拉緩緩從王座起身。）'), 德('有意思。'), 德('已經好幾百年，沒有人讓我想站起來了。')], () => D.fight(() => G.STORY.later(40, done))); }, 300); }); }); }
  Q.add({ id: 'vp_m6', ch: 15, main: true, after: 'vp_m5', title: '王座廳', desc: '城門裡傳來管風琴的聲音。', reward: { exp: 1200, gold: 900 },
    steps: [
      { t: 'fn', map: 'E06', text: '擊敗德古拉', run: throneFight },
      { t: 'cut', map: 'E06', lines: L(nar('（巨大的魔獸崩解，變回人形，跪在王座前。）'), () => SPX() ? [德('……你揮劍的樣子，跟他一模一樣。'), 德('告訴他……不。他不會想聽的。'), 德('那枚戒指……替我，好好戴著。她會高興的。')] : [德('……我，又輸了嗎。'), 德('每一次……都是人類。短命的、脆弱的、會害怕的……人類。'), 德('……真是……不可思議的生物。')], nar('（德古拉化成灰。窗外，天開始亮了。）'),
        moment({ shiro: '天亮了。……村子的人，可以休息了。', kuzuha: '他最後的表情……好像有一點羨慕。', ibaraki: '活幾百年，最後只會說人類不可思議。……那就別一開始看不起人類啊。', hayate: '彩繪玻璃的光……變成白的了。風也乾淨了。',
          shion: '永遠，一點都不好。一個人活著，看大家一個一個走掉……', yorimitsu: '異國之鬼，斬了。……可是這次，沒有想像中痛快。', enno: '前鬼想把王座搬回去當椅子。後鬼說太醜。……後鬼的品味比較好。', takemikazuchi: '永遠活著的，不一定是神。也可能只是一個不肯死的人。' }),
        nar('（城門口。亞瑟靠著門柱坐著，大衣破了好幾處；塞拉正在替他包紮手臂。）'), 塞('（抬頭）……天亮了。你們做到了。'), 亞('（看著天空，很久才開口）……門，守住了。'), flag('vp_dracula')) }] });

  /* ============================ 第 9 場　歸來 ============================ */
  Q.add({ id: 'vp_m7', ch: 15, main: true, after: 'vp_m6', title: '歸來', desc: '港口傳來早晨的鐘聲。', reward: { exp: 1000, gold: 800 },
    steps: [{ t: 'talk', map: 'E02', at: 'captain', u: 'n_ep_isabella', name: '伊莎貝拉', text: '港口：回到伊莎貝拉身邊', lines: L(nar('（港口。早晨的鐘聲。）'), 伊('（跑過來）蒼真！'), 伊('……你回來了。'), 蒼('村子的人，都安息了。'), 伊('（閉上眼睛）……嗯。'), () => F().vp_cat ? [nar('（那隻貓從石橋那頭走過來，在她腳邊繞了一圈。）'), 伊('（把貓抱起來，很久沒有說話）……有一個回來了。')] : [],
      馬('（拿著照片，很久沒說話）……謝謝。至少，她不用再在晚上醒來了。'), 埃('北方的說法是：英雄打倒怪物，死去的人就會變成星星。……今晚，霍爾頓的天空會很亮。'),
      亞('伯爵……真的倒了。家裡的老人說，這是第三次。'), 塞('每一次，都是有人不肯放棄。……謝謝你們。'), 亞('可是，城堡底下還有很多沒醒的東西。我們回古堡去，把剩下的清乾淨。'), 塞('有空的話，來古堡看看我們。順便……幫個忙。'),
      伊('你救了我的故鄉。這份恩情，我一輩子都還不完。'), 伊('我的船，以後就是你的船。想去哪裡，說一聲就好。'), 伊('要回日本的港口？還是……那座奇怪的島？'), flag('vp_end'),
      act(() => G.UI.banner('外傳　戰慄的血腥魔物　完', '伊莎貝拉的船可往返日本港口、無名之島；王座廳可重打德古拉'))) }] });

  /* ============================ 海那邊的獵人（亞瑟、塞拉、艾琳）：主線 6 段＋支線 3 個＋路上遇到 8 種 ============================
   * 旗標 vh_：vh_open 開放（吸血鬼篇結束、回過日本這邊）、vh_rib 知道緞帶的事、vh_lamp 村裡的燈點起來了、vh_mid 緞帶那段的選擇（1 擋在中間 2 讓他們自己說）、vh_end 結束、vh_rec 可以同行、vh_ev 路上遇到過的
   * 艾琳的動作：idle、walk、talk、light 舉燈點火、turn_away 拉上兜帽（最後一格停住） */
  const ERIN = ['n_ep_erin', 'ep_erin', 'ep_erin_cry'];   /* 地圖人物、半身像、半身像（流淚） */
  const 艾 = t => ({ who: '艾琳', pid: ERIN[1], text: t }), 艾2 = t => ({ who: '艾琳', pid: ERIN[2], text: t }), 修 = t => say('修女', t), 長 = t => say('天狗長者', t), 騎 = t => say('騎士長', t), 少 = t => say('賣花少女', t), 諾 = t => ({ who: '諾拉', pid: 'ep_flower', text: t }), 衛 = t => say('衛兵', t), 與 = t => say('與力', t), 新 = t => say('新八', t);
  const setC = (k, v) => act(() => { F()[k] = v; G.SAVE.markDirty(); }), choice = (...O) => ({ choice: O.map(([label, then]) => ({ label, then })) });
  /* 兩位獵人當友軍時的動作和特效（劇情、同行、守城共用） */
  const wfx = (k, n, x, y, w, o) => G.QSTAGE && G.QSTAGE.play(k, n, Object.assign({ x, y, size: w, by: 'w', tpf: 3 }, o || {}));
  const HUN = { '亞瑟': { u: 'n_ep_hunter_m', cl: { idle: 'idle', walk: 'run', attack: 'attack', hurt: 'hurt' }, hfx: (s, e, k) => { s.cl.attack = s.cl.attack === 'attack' ? 'attack2' : 'attack'; wfx('n_ep_hunter_m', 'fx_whip_spark', e.x, e.y - k * 0.5, k * 1.1, { flip: s.face < 0 }); } },
    '塞拉': { u: 'n_ep_hunter_f', rg: 1, cl: { idle: 'idle', walk: 'run', attack: 'attack', hurt: 'hurt' }, hfx: (s, e, k) => { const b = s.cl.attack === 'attack2'; s.cl.attack = b ? 'attack' : 'attack2'; const x0 = s.x + s.face * k * 0.4, y0 = s.y - k * 0.75, x1 = e.x, y1 = e.y - k * 0.5, n = 9;
      wfx('n_ep_hunter_f', b ? 'fx_holy_bolt' : 'fx_light_needle', x0, y0, k * (b ? 0.7 : 0.6), { tpf: 3, loop: 3, flip: x1 < x0, at: u => u > n ? null : [x0 + (x1 - x0) * u / n, y0 + (y1 - y0) * u / n, 0] }); G.STORY.later(n, () => wfx('n_ep_hunter_f', 'fx_holy_hit', x1, y1, k * 1.1)); } } };
  G.VHUN = HUN;
  /* 現場的兩位：說話時是站著的人，開打時換成會打的友軍（同一個位置，看不出換過） */
  function duo(S) { const P = {}, me = { P, put(nm, x, y, o) { P[nm] = S.who(HUN[nm].u, nm, x, y, o); S.here(nm); return P[nm]; },
      arm() { for (const nm in P) { const h = P[nm], n = h.n; if (!n || h.a) continue; const D = HUN[nm], s = S.ally(nm, D.u, n.x, n.y, { cl: Object.assign({}, D.cl), rg: D.rg, hfx: D.hfx, atkK: 1.5 }); if (!s) continue; s.face = n.face; s._sig = G.t + 150; h.a = s; n.follow = false; n.x = -9999; } },
      disarm() { for (const nm in P) { const h = P[nm], n = h.n, s = h.a; if (!s) continue; h.a = null; const i = G.MALLY.list.indexOf(s); if (i >= 0) G.MALLY.list.splice(i, 1); if (n) { n.x = s.x; n.y = s.y; n.face = s.face; n.st = 'idle'; } } },
      fight(title, W, cb) { me.arm(); S.fight(title, W, () => S.later(24, () => { me.disarm(); cb(); })); } }; return me; }
  /* 艾琳手上的燈籠、村裡燈柱的光 */
  const lant = (S, h) => S.lamp(() => { const n = h.n; if (!n || n.x < -900) return null; const k = HK(n.y); return [n.x + (n.face < 0 ? -1 : 1) * k * 0.17, n.y - k * 0.5]; }, 1.7, 0.62), post9 = (S, p) => { const k = HK(p[1]); S.lamp([p[0] + k * 0.12, p[1] - k * 0.72], 2.3, 0.6); };
  const away = () => !!(F().vh_open && !F().vh_rec);   /* 主線進行中：兩人不在聖露西亞港（獵魔兌換改由修女代管） */
  { const e0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { if (F().vp_end && !F().vh_open && !/^E\d/.test(id)) { F().vh_open = 1; G.SAVE.markDirty(); } return e0.apply(this, arguments); }; }

  Q.add({ id: 'vh_1', ch: 15, main: true, after: 'vp_m7', title: '少了一副棺材', desc: '伊莎貝拉帶來口信：教堂的修女在等你，跟兩位獵人有關。', reward: { exp: 1000, gold: 700 }, need: () => !!F().vh_open,
    steps: [
      { t: 'talk', map: 'E02', at: 'church', u: 'n_ep_nun', name: '修女', text: '聖露西亞港：找教堂的修女', lines: L(nar('（教堂門口。修女站在台階下，一直往石橋那邊看。）'), 修('亞瑟和塞拉，三天沒有來拿聖水了。'), 修('他們每天早上都會來。再忙都會來。'), 蒼('他們最後去了哪裡？'), 修('古堡。'),
        修('亞瑟說，地窖裡少了一樣東西。……他說這句話的時候，臉很白。'), 修('這些麻煩你帶去。還有，請替我問塞拉，吃飯了沒有。')) },
      { t: 'fn', map: 'E05', at: [836, 640], text: '瓦拉克古堡：找亞瑟和塞拉', run: (q, done) => SCN(q, done, S => { const d = duo(S); d.put('亞瑟', 1010, 640, { face: 1 }); d.put('塞拉', 900, 700, { face: 1 }); S.here('修女');
          S.pt('m', 900, 660, '塞拉', () => { S.rm('m'); S.say(L(塞('你們怎麼來了？……太好了。亞瑟三天沒睡，我說什麼他都不聽。'), 蒼('修女問你，吃飯了沒有。'), 塞('……沒有。'), 亞('先別說話。左邊。'), nar('（城門裡傳來盔甲拖在地上的聲音。）')), () => d.fight('地窖爬出來的東西', [{ t: ['vp_knight', 'vp_gargoyle'], n: 5 }, { t: ['vp_knight', 'vp_bats'], n: 5 }], find)); }, { obj: null, free: 1, kind: 'talk' });
          const find = () => S.say(L(亞('昨天數過一次。今天又數了一次。'), 亞('地窖裡有七個放棺材的位置。棺材，只有六副。'), 塞('他沒有算錯。我也去數了。'), 蒼('被人搬走了？'), 亞('那麼重的東西，拖出來一定有痕跡。幫我找。')), () => {
            G.UI.banner('找痕跡', '前庭裡有三處'); let n = 0, saw = {}; S.follow(d.P['塞拉'], true); S.prop(OBJ('drag_marks'), 1330, 560, { wk: 3.2 }); S.prop(OBJ('wheel_tracks'), 620, 720, { wk: 3.4 }); S.prop(OBJ('seal_nail_pulled'), 1080, 800, { wk: 0.5 });
            const hit = k => { S.rm(k); saw[k] = 1; if (++n < 3) return; S.follow(d.P['塞拉'], false); S.later(20, thread); };
            S.pt('drag', 1330, 580, '長長的刮痕', () => S.say(L(nar('（石板上兩道長長的刮痕，從城門裡面一直拖出來。）'), any('很重。……可是拖的人很小心，一次都沒有撞到牆。')), () => hit('drag')), { obj: null, free: 1 });
            S.pt('wheel', 620, 740, '車輪的印子', () => S.say([nar('（車輪印往吊橋的方向去。旁邊有騎士的鐵靴印，整整齊齊兩排。）'), 塞('不是偷東西。這是護送。')], () => hit('wheel')), { obj: null, free: 1 });
            S.pt('nail', 1080, 816, '拔下來的釘子', () => S.say([nar('（一根拔下來的長釘。釘頭上，勾著一小截白色的線。）')], () => hit('nail')), { obj: null, free: 1 }); });
          const thread = () => { const a = d.P['亞瑟']; S.walk(a, 1040, 802, () => { S.face(a, 1); S.say(L(nar('（亞瑟走過來，撿起那截白線，跟鞭子上的緞帶擺在一起。）'), nar('（一樣的白，一樣的織法。）'), 塞('……亞瑟。'), 亞('三年前，我替她綁的。'), 蒼('誰？'), 亞('我妹妹。艾琳。'), ifp('shion', '所以那條緞帶……是她的。'),
              塞('三年前，伯爵來過格雷家。他帶走艾琳，咬了他們的父親。'), 亞('父親那時候還認得我。他求我動手。'), 亞('他還要我答應一件事。找到艾琳。如果她變了，也由我來。'), 塞('他一直跟別人說，他在獵伯爵。'), 塞('其實他在找妹妹。'), 亞('……她就在第七副裡面。躺了三年。'), 亞('我每天晚上，都從那上面走過去。'), flag('vh_rib')), () =>
              S.ask([亞('他們把她送去哪裡了？')], [['進了森林', [塞('森林的路太窄，車子過不去。')], false], ['上了船', [亞('……船。')], 1], ['還在城堡裡', [塞('刮痕是往外的。沒有往回走。')], false]], () => S.say([塞('這個月從港口出去的船，只有一艘往東方。'), 塞('蒼真。是你們那邊。'), 亞('走。')], () => S.end()))); }, 1.6); }; }) }] });

  Q.add({ id: 'vh_2', ch: 15, main: true, after: 'vh_1', title: '港口來了兩個人', desc: '日本的港口，多了兩個外國人。大家都停下來看。', reward: { exp: 900, gold: 640 },
    steps: [
      { t: 'fn', map: 'G06', at: [904, 656], text: '日本的港口：幫塞拉打聽長箱子', run: (q, done) => SCN(q, done, S => { const d = duo(S); d.put('亞瑟', 980, 650, { face: -1 }); d.put('塞拉', 900, 670, { face: -1 }); let n = 0, ate = 0; const STALL = [420, 540]; S.prop(OBJ('fest_dango_stall_on'), STALL[0], STALL[1], { wk: 1.5 });
          const M = { a: ['n_t_human_carrier', '搬運工', 1500, 610], b: ['n_t_human_elder', '賣魚的婆婆', 660, 600], c: ['n_t_human_townswoman', '旅店老闆娘', 130, 610] }; for (const k in M) S.who(M[k][0], M[k][1], M[k][2], M[k][3], { face: 1 }); S.here('搬運工', '賣魚的婆婆', '旅店老闆娘');
          const 搬 = t => say('porter_man|搬運工', t), 婆 = t => say('fishwife|賣魚的婆婆', t), 娘 = t => say('旅店老闆娘', t);
          S.pt('m', 900, 690, '塞拉', () => { S.rm('m'); S.say([塞('你們的港口好熱鬧。……而且好香。那是什麼？'), 蒼('烤魚。'), 塞('我可以先吃一條嗎？'), 亞('塞拉。'), 塞('……先找箱子。'), 亞('一口長箱子，很重。上個月跟著船到的。一定有人看見。'), 塞('我們一開口，大家就躲。你幫我們問，好不好？'), 亞('我先去城裡找。')], () => {
              S.walk(d.P['亞瑟'], 60, 600, () => S.gone(d.P['亞瑟']), 2.2); S.follow(d.P['塞拉'], true); S.z.note = '問過的人　0／3'; const hit = () => { S.z.note = '問過的人　' + (++n) + '／3'; if (n === 3) S.later(20, fin); };
              const T = { a: [搬('長箱子？有啊！四個人抬，重得要命，裡面一點聲音都沒有。'), 搬('放到倉庫，晚上再去看，箱子還在，蓋子開了一條縫。'), 搬('……是從裡面推開的。')], b: [婆('那天晚上，有個姑娘從我攤子前面走過去。臉白得像紙。'), 婆('我給她一條魚。她搖搖頭，跟我說謝謝。說得很慢，像剛學會講話。'), 婆('她一直在看燈籠。站在那裡，看了好久。')],
                c: [娘('箱子我沒看見。船倒是看見了。黑色的，停在外海，沒有點燈。'), 娘('前天晚上又來了一次。……總覺得，是在等什麼人。')] };
              for (const k in T) S.pt(k, M[k][2], M[k][3] + 10, M[k][1], () => S.say(T[k], () => { S.rm(k); hit(); }), { obj: null, free: 1, kind: 'talk' });
              S.pt('d', STALL[0] + 20, STALL[1] + 26, '糰子攤', () => S.say(L(塞('這個，圓圓的，三個串在一起的，可以吃嗎？'), choice(['買一串給她', [塞('……！這個會黏牙！'), 塞('……對不起，你剛才說什麼？'), act(() => { ate = 1; })]], ['先辦正事', [塞('……嗯。先辦正事。……等一下再來。')]])), () => S.rm('d')), { obj: null, free: 1 }); }); }, { obj: null, free: 1, kind: 'talk' });
          const fin = () => S.say(L(塞('蓋子是從裡面推開的。'), 塞('走出來以後，她跟賣魚的婆婆，說了謝謝。'), 塞('……被咬過的人，不會說謝謝。我殺過那麼多，沒有一個會說。'), () => ate ? [塞('這件事，我要用跑的去告訴亞瑟。')] : [塞('這件事，要趕快告訴亞瑟。')]), () => S.end()); }) },
      { t: 'talk', map: 'G06', at: 'center', dx: -260, u: 'n_gd_magistrate', name: '與力', text: '找與力查帳簿', lines: L(與('長箱子？我翻一下帳簿。……有。「長箱一口，收件人空白」。'), 與('我當時就覺得奇怪。沒有人來領，箱子隔天就空了。'), 與('對了。兩岸城的衛兵抓了一個穿紅大衣的外國人，腰上帶著一條很長的鞭子。'), 與('……是你們的人？'), 塞('……他說他先去城裡找。')) },
      { t: 'fn', map: 'hub_city', at: [640, 618], text: '兩岸城：亞瑟被衛兵攔下來了', run: (q, done) => SCN(q, done, S => { const d = duo(S); d.put('亞瑟', 600, 620, { face: 1 }); S.who('n_t_human_guard', '衛兵', 660, 614, { face: -1 }); S.who('n_t_human_guard', '衛兵', 548, 612, { face: 1 }); S.here('衛兵', '塞拉');
          S.pt('m', 630, 634, '亞瑟', () => { S.rm('m'); d.put('塞拉', H.x + (H.x < 630 ? -40 : 40), 636, { face: H.x < 630 ? 1 : -1 }); S.say(L(nar('（兩個衛兵一左一右，把亞瑟擋在路中間。）'), 衛('帶這種東西進城，要做什麼？'), 亞('找人。'), 衛('找誰？'), 亞('我妹妹。'), 衛('……找妹妹，帶鞭子？'), 亞('……'),
              choice(['「他是我朋友。」', [setC('vh_vouch', 1), 衛('是您的朋友？那沒事了。失禮了。'), 亞('……朋友。')]], ['「鞭子我替他保管。」', [setC('vh_vouch', 2), 衛('您拿著，我們就放心了。'), 亞('……緞帶別弄髒。')]], ['「他找妹妹，找了三年。」', [setC('vh_vouch', 3), 衛('三年……'), 衛('……過去吧。我也有妹妹。'), 亞('……謝謝。')]]),
              衛('說到找人。東邊的妖怪村，最近晚上都亮著燈。聽說來了一個新鄰居，只在晚上出門。'), 塞('只在晚上。'), 亞('……走。')), () => S.end()); }, { obj: null, free: 1, kind: 'talk' }); }) }] });

  /* 妖怪村的燈：六根燈柱的位置（點亮以後就一直亮著） */
  const LAMP = [[560, 330], [890, 345], [735, 505], [600, 590], [905, 622], [1075, 700]];
  Q.add({ id: 'vh_3', ch: 15, main: true, after: 'vh_2', title: '晚上才亮的燈', desc: '妖怪村來了一個新鄰居，只有晚上才出門。', reward: { exp: 900, gold: 640 },
    steps: [
      { t: 'talk', map: 'T_yokai', at: 'center', dx: -60, u: 'n_t_tengu_elder', name: '天狗長者', pid: 'tengu_elder', text: '妖怪村：問天狗長者', lines: L(長('你們要找的，是點燈的那個孩子吧。'), 長('一個月前來的。白天睡在礦坑裡，晚上出來，把村裡的燈一盞一盞點起來。'), 亞('她咬過人嗎。'), 長('沒有。'), 亞('妖怪呢。'), 長('也沒有。她什麼都不吃。河童送她黃瓜，她收下來，在門口排成一排。'), 塞('……'),
        長('她怕生。有人一靠近，她就停下來，一動也不動。想看她，就遠遠地跟著。'), 亞('我去。'), 塞('你這身紅大衣，她一眼就看見了。你跟我在橋邊等。'), 亞('……'), 塞('蒼真，拜託你了。')) },
      { t: 'fn', map: 'T_yokai', text: '晚上：遠遠跟著點燈的人', run: (q, done) => SCN(q, done, S => { S.here('艾琳', '獵戶', '亞瑟', '塞拉'); let e = null; const off = [], 獵 = t => say('獵戶', t), hood = on => S.act(e, n => { if (on) { n.act = 'turn_away'; n.lock = 'turn_away'; n.ms = 0; n.st = 'act'; n._hd = 1; } else if (n._hd) { n._hd = 0; n.lock = null; n.act = 'idle'; n.ms = 0; n.st = 'idle'; } });
          S.every(() => { const n = e && e.n; if (n && n._hd && !n._keepHd && Math.hypot(H.x - n.x, (H.y - n.y) * 1.4) / HK(n.y) > 2.6) hood(0); });   /* 退開以後，她把兜帽放下來 */
          const lit = i => () => { S.drop(off[i]); S.prop(OBJ('lantern_pole_on'), LAMP[i][0], LAMP[i][1], { wk: 0.42 }); post9(S, LAMP[i]); hood(0); S.do(e, 'light'); const k = HK(LAMP[i][1]); S.fx('fx_foeorb', 'fire', { x: LAMP[i][0] + 10, y: LAMP[i][1] - k * 0.8, size: k * 0.6, by: 'h', tpf: 4, add: 1 }); G.AU && G.AU.sfx && G.AU.sfx('ui'); };
          let near = 0; const O = { spd: 1.15, near: 2.1, far: 7.5, onNear: () => { S.face(e, H.x < e.n.x ? 1 : -1); hood(1); if (!near++) S.later(80, () => S.say([艾('……誰？'), nar('（她停下來，把兜帽拉得很低。）')])); else G.UI.toast('太近了，她不敢動'); }, onFar: () => G.UI.toast('她在等燈油燒旺。跟上去') };
          const at = i => [LAMP[i][0] + (i % 2 ? -34 : 34), LAMP[i][1] + 6, 46, lit(i)];
          S.fade(() => { S.sky({ night: 1 }); LAMP.forEach((p, i) => off.push(S.prop(OBJ('lantern_pole_off'), p[0], p[1], { wk: 0.42 }))); e = S.who(ERIN[0], '艾琳', 400, 300, { pid: ERIN[1], face: 1 }); lant(S, e); H.x = 250; H.y = 560; H.face = 1; }, () => S.say([nar('（天黑了。礦坑裡，走出一個披著斗篷的人。）')], () => { G.UI.banner('跟著點燈的人', '保持一段距離，別嚇到她'); S.lead(e, [at(0), at(1), at(2)], O, mid); }));
          const mid = () => { const W = [S.who('n_t_human_carrier', '獵戶', 1000, 520, { face: -1 }), S.who('n_t_human_carrier', '獵戶', 1040, 556, { face: -1 })]; S.cam(860, 500); W.forEach((w, i) => S.walk(w, 850 + i * 40, 512 + i * 26, null, 1.8)); S.later(20, () => { S.face(e, -1); hood(1); if (e.n) e.n._keepHd = 1; }); S.later(100, () => S.say([獵('就是她！白皮膚，紅眼睛！'), 獵('抓去城裡賣，夠我們喝三個月！'), nar('（她把兜帽拉下來，背過身去。燈籠還提在手上，沒有熄。）'), 蒼('她在點燈。你們在做什麼？'), 獵('外地來的少管閒事！')], () => { S.cam(); W.forEach(w => S.gone(w));
              S.drive('抓人的獵戶', '打到他們跑就好', [{ t: 'nobushi', n: 2 }, { t: 'bushi', n: 1 }], () => { if (e.n) e.n._keepHd = 0; hood(0); S.face(e, H.x < e.n.x ? -1 : 1); S.say(L(艾('……謝謝。'), 艾('你身上，有聖水的味道。'), 蒼('修女託我帶的。'), 艾('……拿聖水的那個人。他的鞭子上，有沒有緞帶？'), 蒼('有。白色的。'), nar('（燈籠的光，晃了一下。）'), 艾('……他還留著。'), 艾('請告訴他，不要來。'), 艾('……不對。'), 艾('請告訴他，等我把燈點完。我在橋上等他。')), () => { O.near = 0; S.lead(e, [at(3), at(4), at(5)], O, fin); }); }); })); };
          const fin = () => { F().vh_lamp = 1; G.SAVE.markDirty(); S.say([nar('（最後一盞燈亮了。她回頭看了一眼整個村子，往橋上走去。）')], () => { S.walk(e, 1470, 708, null, 1.2); S.later(110, () => S.end()); }); }; }) }] });

  Q.add({ id: 'vh_4', ch: 15, main: true, after: 'vh_3', title: '白色的緞帶', desc: '妖怪村的橋上，有人提著燈籠在等。', reward: { exp: 900, gold: 640 },
    steps: [{ t: 'fn', map: 'T_yokai', at: [1200, 706], text: '妖怪村的橋：陪亞瑟去見她', run: (q, done) => SCN(q, done, S => { const d = duo(S); S.sky({ night: 1 }); const e = S.who(ERIN[0], '艾琳', 1480, 706, { pid: ERIN[1], face: -1 }); d.put('亞瑟', 1190, 702, { face: 1 }); d.put('塞拉', 1140, 718, { face: 1 }); S.here('艾琳', '天狗長者'); S.hide('天狗長者'); const a = d.P['亞瑟']; lant(S, e); LAMP.forEach(p => post9(S, p));
        const raise = on => S.act(a, n => { if (on) { n.act = 'attack'; n.lock = 'attack'; n.st = 'act'; n._fz = 260; } else { n._fz = -1; n.lock = null; n.act = 'idle'; n.ms = 0; n.st = 'idle'; } });
        S.pt('m', 1200, 712, '亞瑟', () => { S.rm('m'); S.walk(a, 1370, 704, () => S.later(16, () => S.say(L(艾('……哥哥。你的大衣，破了。'), 亞('艾琳。'), 艾('你瘦了。'), 亞('……妳一點都沒有變。'), 艾('嗯。停在那一天了。'), 艾('父親呢？'), 亞('我動的手。是他要我做的。'), 艾('我知道。我在箱子裡，都聽見了。'), 艾('他也跟你說了我的事，對不對？'), 亞('……'), 艾('那就照你答應的做。我不會跑。')), () => { S.act(e, n => { n.act = 'turn_away'; n.lock = 'turn_away'; n.ms = 0; n.st = 'act'; }); let v = 0; S.later(76, () => raise(1)); S.later(100, () =>   /* 對話時畫面是停的：動作做完再接下一句 */
            S.say([nar('（她把兜帽拉下來，遮住眼睛。亞瑟舉起了鞭子。）'), choice(['擋在中間', [act(() => { v = 1; })]], ['讓他們自己說', [act(() => { v = 2; })]])], () => { F().vh_mid = v; G.SAVE.markDirty(); const go = v === 1 ? (() => { S.smoke(H.x, H.y, 0.7); H.x = 1420; H.y = 708; H.face = -1; return [蒼('她今天晚上，點了六盞燈。'), 亞('讓開。'), 蒼('我跟了她一路。有人要抓她，她也沒有跑。燈籠提得好好的，一盞都沒有讓它熄。'), 亞('……'), 蒼('你要找的人，在這裡。不在你答應的那句話裡。')]; })() : [nar('（你沒有動。塞拉也沒有。橋下的水聲，聽得很清楚。）'), 亞('……妳小時候怕黑。'), 艾('嗯。'), 亞('每天晚上，都要我把走廊的燈，點到最後一盞。'), 艾('所以我現在，替別人點。')];
              S.say(go, () => { raise(0); S.act(e, n => { n.lock = null; n.act = 'idle'; n.ms = 0; n.st = 'idle'; }); S.later(20, () => S.say(L(nar('（鞭子垂了下來。）'), 亞('父親，對不起。這件事，我做不到。'), 塞('……做不到就好。'), 艾('可是哥哥，我已經不是人了。')), () => { const c = S.who('n_t_tengu_elder', '天狗長者', 1120, 706, { pid: 'tengu_elder', face: 1 }); S.walk(c, 1290, 708, null, 1.5); S.later(80, () => S.say(L(長('這裡沒有人在意那個。'), 長('在這裡，不咬人的就是鄰居。'), 長('燈點得好的，是好鄰居。'),
                  moment({ kuzuha: '我媽媽也是妖怪。……她點的燈，我到現在都記得。', ibaraki: '我是鬼。先跟妳說，那個河童會一直送黃瓜，送到妳點頭為止。', shiro: '我以前是石頭。現在每天都有人叫我吃飯。', shion: '緞帶的事，原來是這樣。……太好了。她還在。' }),
                  艾2('……可以嗎？'), 亞('晚上冷。別一直站在橋上。'), 艾2('你還是一樣，只會說這種話。'), 亞('緞帶……要還妳嗎。'), 艾('等一下再還。還有一件事。'), 艾('伯爵的騎士長，在找我。他說，新娘要回到王座旁邊，等主人醒來。'), 艾('他的船，今天晚上會靠岸。'), 塞('……好。我正好吃飽了。')), () => S.end())); })); }); })); })), 1.5); }, { obj: null, free: 1, kind: 'talk' }); }) }] });

  /* 村裡的老朋友：已經搬來的先，最多兩位；本來站在村裡的那一個先收起來 */
  const VFR = [['c1_b_patrol', '鎌鼬長兄', [1010, 590], { idle: 'kama1_idle_left3q', walk: 'kama1_run_left3q', atk: 'kama1_spin_left3q', dmg: 2.4, fx: e => G.YSK.ELFX.go(H, 'spin_gust', e.x, e.y, {}, 40) }, '風裡有鐵鏽味。……我去吹散它。'], ['c3_b_gift', '九尾', [900, 700], { idle: 'kyubih_idle_right3q', walk: 'kyubih_walk_right3q', atk: 'kyubih_cast_right3q', rg: 1, dmg: 2.6, fx: e => G.YSK.ELFX.go(H, 'silver_foxfire', e.x, e.y, {}, 46) }, '那孩子的燈，把我家門口也照亮了。誰都不准帶走。'],
    ['c4_b_guard', '雷獸', [880, 560], { idle: 'raijuo_idle_right3q', walk: 'raijuo_run_right3q', atk: 'raijuo_claw_right3q', dmg: 2.6, fx: e => G.YSK.ELFX.go(H, 'lightning_strike', e.x, e.y, {}, 40) }, '（低沉的雷聲）……吵醒我了。']];
  Q.add({ id: 'vh_5', ch: 15, main: true, after: 'vh_4', title: '來接新娘的人', desc: '黑色的船，今天晚上要靠岸。', reward: { exp: 1100, gold: 760 },
    steps: [
      { t: 'fn', map: 'G06', at: [904, 656], text: '日本的港口：等黑色的船', run: (q, done) => SCN(q, done, S => { const d = duo(S); S.sky({ night: 1 }); S.here('騎士長'); d.put('亞瑟', 960, 640, { face: 1 }); d.put('塞拉', 890, 690, { face: 1 });
          S.pt('m', 900, 660, '塞拉', () => { S.rm('m'); const K9 = [[1560, 600, 1.25], [1610, 660, 1], [1600, 540, 1], [1650, 620, 1]].map(([x, y, k], i) => S.pet('vp_knight', x, y, k, { face: -1, act: 'walk', ph: i * 160 })); K9.forEach((n, i) => S.go(n, 1250 + (i ? 70 + i * 26 : 0), n.y, () => { n.act = 'idle'; }, 1.3)); S.cam(1240, 580); S.later(190, () => S.say([nar('（盔甲踩在木板上的聲音，從海那邊走過來。）'), 騎('主人的新娘，在哪裡。'), 亞('沒有新娘。那是我妹妹。'), 騎('格雷家的。……三年前，你站在樓梯上，動都不敢動。'), 亞('今天我站在這裡。'), 騎('你們去村子裡找。這裡，留幾個就夠。')], () => { S.cam(); K9.forEach(n => S.drop(n)); K9.forEach(n => S.smoke(n.x, n.y, 1.2)); d.fight('上岸的騎士', [{ t: ['vp_knight'], n: 4 }, { t: ['vp_knight', 'vp_bats'], n: 6 }], () => S.say([塞('一半的人繞過去了！往村子那邊！'), 亞('……艾琳。')], () => S.end())); })); }, { obj: null, free: 1, kind: 'talk' }); }) },
      { t: 'fn', map: 'T_yokai', at: [1010, 650], text: '妖怪村：守住村口', run: (q, done) => SCN(q, done, S => { const d = duo(S); S.sky({ night: 1 }); S.here('騎士長', '艾琳', '天狗長者', '塞拉'); const fr = VFR.filter(v => F()['yv_' + v[0]]).slice(0, 2), nm = fr.map(v => v[1]), hid = G.NPC.filter(n => n.anim && n.hx !== undefined && nm.includes(n.name)); G.NPC = G.NPC.filter(n => !hid.includes(n)); S.onEnd(() => { if (SC.id === 'T_yokai') for (const n of hid) if (!G.NPC.includes(n)) G.NPC.push(n); });
          LAMP.forEach(p => { post9(S, p); if (!F().vh_lamp) S.prop(OBJ('lantern_pole_on'), p[0], p[1], { wk: 0.42 }); }); const s = S.who(HUN['塞拉'].u, '塞拉', 1010, 640, { face: 1 }), e = S.who(ERIN[0], '艾琳', 735, 520, { pid: ERIN[1], face: 1 }); lant(S, e); d.put('亞瑟', 1090, 700, { face: 1 });
          S.pt('m', 990, 656, '塞拉', () => { S.rm('m'); S.say(L(塞('我把光撐在這裡。撐著的時候，我不能動。'), 塞('所以，別讓他們碰到我。拜託了。'), 艾('我也——'), 亞('妳看著燈。燈不要熄，大家才看得見。'), 艾('……嗯。')), () => { d.arm(); fr.forEach(v => S.friend(v[1], v[2][0], v[2][1], v[3])); let c = 0;
              const g = S.every(() => { if (++c % 150) return; const L9 = G.E.filter(o => o.st !== 'dead' && o.hp > 0 && !o.ally && !(o.delay > 0) && s.n && Math.hypot(o.x - s.n.x, o.y - s.n.y) < 420).slice(0, 3); if (!L9.length) return; S.do(s, 'skill'); for (const o of L9) { const k = HK(o.y); wfx('n_ep_hunter_f', 'fx_holy_cross', o.x, o.y - k * 0.4, k * 1.6); G.damageOni(o, 1.6, true, false, { party: { face: 1 } }); } });
              if (fr[0]) S.later(200, () => G.UI.toast(fr[0][1] + '：' + fr[0][4])); if (fr[1]) S.later(620, () => G.UI.toast(fr[1][1] + '：' + fr[1][4]));
              S.guard({ who: s, dur: 55, guard: 1, hitDmg: 4, keepHero: 1, foes: ['vp_knight', 'vp_gargoyle', 'vp_knight', 'vp_bats'], maxN: 6, every: 300, zones: [[1480, 706], [1440, 716], [140, 600]], elite: false, sigil: 'fx_sigil_shrine', sigK: 1.5, tint: '255,236,190', shards: false, inflow: false, marks: [33, 66], fin: 'calm', sfx: ['fx_foeorb', 'dark', '150,90,180', 1.0], title: '守住村口', sub: '別讓騎士碰到塞拉', barLabel: '塞拉的光', failTitle: '光熄了', doneTitle: '守住了', lines: { hit: '唔……還撐得住！', near: '騎士靠近塞拉了！', 33: '燈都還亮著。', 66: '再一下！' } }, () => { S.off(g); boss(); }); }); }, { obj: null, free: 1, kind: 'talk' });
          const boss = () => { S.say([騎('主人醒來的時候，身邊要有人。'), 騎('把新娘，還來。')], () => { G.UI.banner('騎士長', '伯爵的護衛'); S.mob([{ t: 'vp_knight', at: [1400, 706], k: 1.3, hp: 7, name: '騎士長' }], ([b]) => { if (!b) return after(1300, 706); let x = b.x, y = b.y; const f = S.every(() => { if (b.st !== 'dead' && b.hp > 0) { x = b.x; y = b.y; return; } S.off(f); S.later(40, () => after(x, y)); }); }); }); };
          const after = (x, y) => { d.disarm(); const kn = S.pet('vp_knight', x, y, 1.3, { lie: 1, face: x > 900 ? -1 : 1 }), a = d.P['亞瑟']; S.walk(e, Math.max(400, x - 90), y + 8, null, 2.4); S.walk(a, Math.max(340, x - 150), y - 6, null, 2.4); S.later(150, () => S.say(L(nar('（騎士長倒在地上。艾琳提著燈籠，走到他旁邊。）'), 騎('……主人……會冷……'), 艾('那是他的事。'), 艾('你也不用再等了。'), act(() => { let k = 1; const f = S.every(() => { k -= 0.02; kn.a = Math.max(0, k); if (S.t % 8 === 0) S.fx('fx_foeorb', 'wisp', { x: x + (Math.random() - 0.5) * 60, y: y - 14, size: 26, tpf: 5, add: 1, tint: '255,226,170' }); if (k <= 0) { S.off(f); S.drop(kn); } }); }), nar('（盔甲一片一片散開，裡面是空的。）'),
              () => fr.length ? [nar('（' + nm.join('和') + '收起爪子，看了看亮著的燈，各自回家了。）')] : [], 亞('結束了。'), 艾('還沒有。'), nar('（她伸出左手。無名指上，一枚暗紅色的戒指。）'), 艾('這個是他給我戴的。我要自己還他。'), 亞('不行。'), 塞('亞瑟。她跟你一樣，說了就不會改。'), 亞('……跟緊我。')), () => S.end())); }; }) }] });

  Q.add({ id: 'vh_6', ch: 15, main: true, after: 'vh_5', title: '不再等他的人', desc: '艾琳要親手把戒指還給伯爵。', reward: { exp: 1600, gold: 1200 },
    steps: [{ t: 'fn', map: 'E06', text: '王座廳：陪艾琳還戒指', run: (q, done) => { const D = VPD(), B = G.BOSS; if (!D || !B || !G.QSTAGE) return done(); Promise.resolve(B.load('vp_dracula')).then(() => A.load('b_vp_dracula')).catch(() => {}).then(() => G.ASSET.enemies(['vp_knight', 'vp_bats'])).then(() => { if (SC.id !== 'E06') return; const TH = D.TH; TH.gone = false; TH.st = 'seat'; TH.t0 = G.t; if (G.HUB) G.HUB.marks = G.HUB.marks.filter(m => m.id !== 'vpthrone');
          SCN(q, done, S => { const d = duo(S); d.put('亞瑟', 940, 600, { face: 1 }); d.put('塞拉', 900, 690, { face: 1 }); const e = S.who(ERIN[0], '艾琳', 760, 640, { pid: ERIN[1], face: 1 }); S.here('艾琳', '德古拉'); H.x = 1000; H.y = 650; H.face = 1; G.CAMLOOK = Object.assign({}, D.LOOK);
            const one = 亞('三年前你走進我家，我站在樓梯上，動都不敢動。'), hi = F().vh_mid === 2 ? [艾('我不是你的新娘。'), 德('妳還戴著我的戒指。'), 艾('所以我來還你。'), one, 亞('今天，我走上來了。')] : [one, 亞('今天，我走上來了。'), 德('……而妳，還戴著我的戒指。'), 艾('嗯。我來還你。')];
            S.later(30, () => S.say(L(德('……又是你。'), 德('還有格雷家的。……喔。我的新娘，自己走回來了。'), ...hi, 德('人類給的東西，會還。妖怪給的東西，也會還。'), 德('有意思。那就看看，你們還不還得起。'), 塞('艾琳，退到柱子後面！')), () => { G.CAMLOOK = null; S.walk(e, 190, 560, null, 2.6); d.arm(); D.fight(() => S.later(50, win)); }));
            const win = () => { d.disarm(); const a = d.P['亞瑟'], s = d.P['塞拉']; S.act(e, n => { n.x = Math.max(n.x, 900); n.y = 600; }); S.walk(e, 1392, 556, () => { S.face(e, 1); S.say(L(nar('（德古拉化成灰。艾琳走到王座前面，把戒指拿下來。）'), 艾('你說，人活得太短，所以你給我永遠。'), 艾('那三年，我躺在箱子裡，聽哥哥從上面走過去。每天晚上，走過去，再走回來。'), 艾('永遠是什麼樣子，我知道了。……很安靜，也很冷。'), act(() => { try { G.YSK.ELFX.go(H, 'holy_glint', 1456, 432, {}, 50); } catch (x) {} G.AU && G.AU.sfx && G.AU.sfx('ui'); }), nar('（戒指放在王座上，響了一聲。）'), 艾('你下次醒來，不會有人等你了。')), () => {
                S.walk(a, 1270, 600, null, 1.8); S.walk(s, 1210, 660, null, 1.8); S.walk(e, 1340, 596, null, 1.2); S.later(110, () => S.say(L(nar('（亞瑟把鞭子上的緞帶解下來，遞給她。）'), 亞('妳的。'), nar('（艾琳看了很久，又把它綁回鞭子上。）'), 艾2('要還我，人就要回來。'), 亞('……什麼意思。'), 塞('意思是，你每次出門，都要活著回去。笨蛋。'), 亞('……嗯。'), 艾('我要回村子了。今天的燈，還沒有點。'),
                  塞('那我們，接下來要獵什麼？'), 亞('不知道。……三年來，第一次不知道。'), () => F().vh_mid === 1 ? [亞('蒼真。你那天擋在我前面。'), 亞('下次，換我擋在你前面。')] : [亞('蒼真。你那天一步都沒有動。'), 亞('你知道我下不了手。……對吧。'), 亞('謝了。')], 塞('我也去！那個三個串在一起的，還有兩種顏色我沒吃過。'),
                  flag('vh_end'), flag('vh_rec'), choice(['一起走吧', [act(() => { if (G.SZFOL) { G.SZFOL.setFol('vm', 1, 1); G.SZFOL.setFol('vs', 1, 1); } }), 亞('走。')]], ['先回去休息吧', [塞('也好。亞瑟，你先睡三天。'), 亞('……聖露西亞港。要找我們，就來那裡。')]])), () => { S.end(); G.STORY.later(30, () => G.UI.banner('亞瑟、塞拉', '可以一起走了。選單「夥伴」的「同行」')); })); }); }, 1.6); }; }, { quiet: false }); }); } }] });

  /* ---------- 支線三個 ---------- */
  Q.add({ id: 'vs_flower', ch: 15, after: 'vh_6', title: '多的那一朵花', desc: '賣花的女孩，每次都多送塞拉一朵。', reward: { exp: 500, gold: 400 },
    steps: [
      { t: 'talk', map: 'E02', at: [500, 462], u: 'n_ep_hunter_f', name: '塞拉', text: '聖露西亞港：塞拉有事想問', lines: L(塞('蒼真，問你一件奇怪的事。'), 塞('噴水池那邊賣花的女孩，每次都多送我一朵。我問她為什麼，她就笑。'), 塞('我是不是……欠了她什麼？'), 塞('你去幫我問，好不好。我不敢。')) },
      { t: 'talk', map: 'E02', at: 'fountain', u: 'n_ep_flower', name: '賣花少女', text: '問賣花的女孩', lines: L(少('……她真的不記得啊。'), 少('霍爾頓的那個晚上，我躲在井裡。'), 少('有人放繩子下來，把我拉上去，抱著我一直跑。她的手在流血，可是沒有把我放下來。'), 少('我只記得她的十字架，叮叮噹噹地響。'), choice(['「要我告訴她嗎？」', [少('不用。她救過好多人，我只是其中一個。')]], ['「妳自己跟她說。」', [少('……我怕我會哭。')]]),
        少('可以幫我把這束花，放在她坐的地方嗎？'), 少('……繩子我也綁進去了。她要是想得起來，就會想起來。')) },
      { t: 'fn', map: 'E02', at: [560, 544], hid: ['n_ep_hunter_m', 'n_ep_hunter_f', 'n_ep_flower'], text: '把花放在塞拉坐的地方', run: (q, done) => SCN(q, done, S => { S.here('塞拉', '亞瑟', '諾拉', '賣花少女'); const P = [560, 544], FL = [690, 536], g = S.who('n_ep_flower', '賣花少女', FL[0], FL[1], { pid: 'ep_flower', face: -1 });
          S.pt('p', P[0], P[1], '塞拉坐的地方', () => { S.rm('p'); S.prop('a/p/objs/item_wild_chrysanthemum.webp', P[0], P[1], { wk: 0.6 }); const s = S.who(HUN['塞拉'].u, '塞拉', P[0] + 230, P[1] + 90, { face: -1 }), a = S.who(HUN['亞瑟'].u, '亞瑟', P[0] + 300, P[1] + 80, { face: -1 });
            S.walk(s, P[0] + 36, P[1] + 10, () => S.say([塞('花？……今天我還沒去買啊。'), nar('（花束的底下，綁著一小截麻繩。）'), 塞('這是……井繩。'), 塞('霍爾頓。那口井。她那時候，才這麼高。')], () => S.walk(s, FL[0] - 56, FL[1] + 4, () => { S.face(s, 1); S.face(g, -1); S.say([塞('……妳長高了。'), 諾('……妳記得了。'), 塞('對不起。那天晚上，我沒有問妳的名字。'), 諾('諾拉。'), 塞('諾拉。'), 塞('花，我以後每天都來買。'), 亞('她說今天的她付。'), 塞('我沒有說！……好吧。我付。'), 諾('那、那我還是要多送一朵。')], () => S.end()); }, 2.2)), 1.4); }, { obj: null, free: 1 }); }) }] });
  Q.add({ id: 'vs_run', ch: 15, after: 'vh_6', title: '先學會跑', desc: '道場的庭院裡，新八追著一個穿紅大衣的人。', reward: { exp: 500, gold: 400 },
    steps: [{ t: 'fn', map: 'T_dojo_yard', at: [800, 560], text: '玄武館的庭院：追上亞瑟', run: (q, done) => SCN(q, done, S => { S.here('亞瑟', '新八', '孩子', '塞拉'); const a = S.who(HUN['亞瑟'].u, '亞瑟', 860, 560, { face: -1 }), n8 = S.who('n_dj_shinpachi', '新八', 760, 570, { face: 1 }), k1 = S.who('n_yuzukichi', '孩子', 720, 600, { face: 1 }), k2 = S.who('n_renta', '孩子', 790, 610, { face: 1 }), 孩 = t => say('孩子', t); const KD = [n8, k1, k2];
          S.pt('m', 820, 590, '新八', () => { S.rm('m'); S.say([新('請教我鞭子！'), 亞('先學會跑。'), 新('我跑得很快！'), 亞('比我快嗎。'), 新('……'), 孩('我們一起追就好了啊！'), 亞('你也來。碰到我，就算你們贏。')], chase); }, { obj: null, free: 1, kind: 'talk' });
          const R9 = [[1300, 520], [1450, 640], [1180, 740], [820, 700], [420, 720], [260, 580], [480, 500], [860, 480]];
          const chase = () => { G.UI.banner('追上亞瑟', '抄近路，堵在他前面'); let i = 0, got = 0; KD.forEach(h => S.act(h, n => { n._run = 1; })); const ln = [0, 0, 0];
            const f = S.every(() => { const n = a.n; if (!n) return; S.aim(n.x, n.y); const go = (m, x, y, v) => { const dx = x - m.x, dy = y - m.y, D = Math.hypot(dx, dy); if (D < v + 1) { m.st = 'idle'; m.tx = undefined; return 1; } m.x += dx / D * v; m.y += dy / D * v; if (Math.abs(dx) > 2) m.face = Math.sign(dx); m.st = 'walk'; m.tx = x; m.ty = y; m.spd = 0; m.act = m.un && m.un.act.run ? 'run' : m.act; };
                const dh = Math.hypot(H.x - n.x, (H.y - n.y) * 1.4) / HK(n.y); if (go(n, R9[i][0], R9[i][1], (dh < 3.5 ? 3.35 : 2.2) * SC.depth(n.y))) { i = (i + 1) % R9.length; if (i % 3 === 0) S.bub(a, ['腳抬高。', '別看我。看我要去的地方。', '太慢。'][(i / 3) % 3 | 0], 110); }
                KD.forEach((h, j) => { const m = h.n; if (m) go(m, n.x - n.face * (70 + j * 40), n.y + (j - 1) * 26, (1.9 + j * 0.1) * SC.depth(m.y)); }); if (S.t === 600 && n8.n) S.bub(n8, '師兄，從那邊堵他！', 120);
                if (dh > 0.85) return; S.off(f); a.n.st = 'idle'; a.n.act = 'idle'; a.n.tx = undefined; catchIt(); }); };
          const catchIt = () => { const n = a.n; S.say([亞('……你算一個。')], () => { KD.forEach((h, j) => S.walk(h, n.x + [-34, 30, 4][j], n.y + [4, 6, 16][j], null, 3)); S.later(80, () => S.say([新('抓到了！師父抓到了！'), 孩('抱住他的腳！'), 亞('……'), 亞('好。放手。我教第一下。')], () => { KD.forEach((h, j) => S.walk(h, n.x - 130 + j * 6, n.y - 24 + j * 24, () => S.face(h, 1), 2)); S.face(a, 1); S.later(70, () => { S.do(a, 'attack'); S.later(26, () => { S.cut(n.x + 110, n.y, 0.5); wfx('n_ep_hunter_m', 'fx_whip_spark', n.x + 110, n.y - 34, 70); });
                  S.later(80, () => { S.act(n8, m => { const X = m.un.act; S.do(n8, X.atk1 ? 'atk1' : X.attack ? 'attack' : 'talk'); }); S.later(50, () => S.say([新('這樣嗎！'), 亞('手腕。'), 新('這樣！'), 亞('……腳。'), 新('怎麼又是腳！'), 亞('跑得掉，才有下一次。'), 亞('我父親教我的，就是這一句。'), 新('是！師父！'), 亞('我不是你師父。'), 新('那，鞭子師父！'), 亞('……隨便你。')], () => S.end())); }); }); })); }); }; }) }] });
  Q.add({ id: 'vs_red', ch: 15, after: 'vh_6', title: '院子裡的紅花', desc: '馬可想去霍爾頓，看表姊家的院子。', reward: { exp: 600, gold: 450 },
    steps: [
      { t: 'talk', map: 'E02', at: [870, 690], u: 'n_ep_marco', name: '馬可', text: '聖露西亞港：馬可下定決心了', lines: L(馬('塞拉說，表姊家的房子還在。院子裡的紅花，今年又開了。'), 馬('我想好了。今天去看。'), 馬('……可是那條路，我一個人不敢走。'), 亞('我們去。'), 馬('兩位獵人，去看花？'), 塞('我們也該看看花了。')) },
      { t: 'fn', map: 'E03', at: [500, 640], text: '霍爾頓村：陪馬可走到院子', run: (q, done) => SCN(q, done, S => { const d = duo(S), Y = [1290, 520]; S.here('馬可'); H.x = 240; H.y = 640; H.face = 1; const m = S.who('n_ep_marco', '馬可', 190, 650, { face: 1 }); d.put('亞瑟', 310, 610, { face: 1 }); d.put('塞拉', 150, 690, { face: 1 }); const fl = [S.prop(OBJ('rebirth_flower'), Y[0], Y[1], { wk: 3 }), S.prop(OBJ('rebirth_flower'), Y[0] + 150, Y[1] + 14, { wk: 2.5 })]; let on = 0;
          S.later(20, () => S.say([馬('……好安靜。'), 塞('走在我們中間。慢慢來。')], () => { d.arm(); S.follow(m, true); on = 1; G.UI.banner('陪馬可走到院子', '教堂旁邊，那一片紅色'); S.pt('y', Y[0] - 60, Y[1] + 40, '開滿紅花的院子', () => { if (w >= 2 && on) arrive(); }, { obj: null, free: 1 }); })); let w = 0;
          const f = S.every(() => { if (!on || !m.n) return; if (w < 2 && H.x > [560, 940][w]) { w++; on = 0; S.fight(['屋子裡跑出來的東西', '墓園那邊的東西'][w - 1], [{ t: w === 1 ? ['vp_villager_m', 'vp_villager_f'] : ['vp_ghoul', 'vp_bats'], n: 5 }], () => S.later(16, () => S.say(w === 1 ? [馬('……好了嗎？我可以張開眼睛了嗎？'), 亞('好了。別往左邊看。'), 馬('左邊……是麵包店。她以前每天去買。')] : [塞('……好了。前面沒有了。'), 馬('那個紅色的，就是嗎？')], () => { on = 1; }))); return; }
            if (w >= 2 && S.near(Y[0] - 60, Y[1] + 40, 1.2)) arrive(); });
          const arrive = () => { { S.off(f); S.rm('y'); on = 0; S.follow(m, false); d.disarm(); S.walk(m, Y[0] - 40, Y[1] + 26, () => { S.face(m, 1); S.say(L(nar('（沒有人照顧的院子。紅色的花，開得比人還高。）'), 馬('……她沒有騙我。真的比我還高。'), 馬('表姊，南方的海，我替妳去看。'), 塞('沒有人照顧，它自己也開了。'), 亞('……可以帶走一株。種在船上。'), 馬('船上？'), 亞('會動的地方，也可以種花。'), choice(['帶一株走', [setC('vs_red_v', 1), 馬('……好。這一株，跟我去南方。')]], ['讓它們留在這裡', [setC('vs_red_v', 2), 馬('……嗯。她的花，就該在她家。'), 馬('明年我再來看。')]])), () => S.end()); }, 1.4); } }; }) }] });

  /* ---------- 之後看得到的：村裡的燈、住下來的艾琳、院子裡的花、船邊的花 ---------- */
  { const go = () => { if (!(G.QSTAGE && G.QSTAGE.DECO)) return setTimeout(go, 60); const D9 = G.QSTAGE.DECO; D9.push({ map: 'T_yokai', when: () => !!F().vh_lamp && !Q.active('vh_3'), props: LAMP.map(p => [OBJ('lantern_pole_on'), p[0], p[1], { wk: 0.42 }]) });
      D9.push({ map: 'T_yokai', when: () => !!F().vh_end, who: [[ERIN[0], '艾琳', 330, 286, ['太陽還沒下山。……我站在屋簷底下就好。', '河童今天又送了黃瓜。我排到第二排了。', '哥哥昨天來，站在那邊看我點燈，看了一個晚上。什麼都沒說。', '這裡的人，會問我今天睡得好不好。……好久沒有人問了。', '最後一盞燈，我都留到最後才點。這樣，走夜路的人就知道到家了。'], { pid: ERIN[1], face: 1 }]] });
      D9.push({ map: 'E03', when: () => Q.isDone('vs_red'), props: [[OBJ('rebirth_flower'), 1290, 520, { wk: 3 }], [OBJ('rebirth_flower'), 1440, 534, { wk: 2.5 }]] }); D9.push({ map: 'E02', when: () => F().vs_red_v === 1 && Q.isDone('vs_red'), props: [[OBJ('rebirth_flower'), 800, 706, { wk: 0.9 }]] }); }; go(); }

  /* ---------- 路上遇到 8 種（主線結束後；進圖一半機率，聽過就換下一種，八種都聽過再從頭） ---------- */
  { const M = HUN['亞瑟'].u, W = HUN['塞拉'].u, fol = k => !!(G.SZFOL && G.SZFOL.on && G.SZFOL.on(k)), 攤 = t => say('糰子攤的老闆', t), two = (u, nm, dx, dy) => (e, n) => { const id = SC.id, p = SC.snap ? SC.snap(n.x + dx, n.y + dy, 'walk', 80) : [n.x + dx, n.y + dy]; if (p) G.HW.add(u, p[0], p[1], nm).then(k => { if (!k) return; if (SC.id !== id) return G.AMB.remove(k); k.face = dx > 0 ? -1 : 1; n.face = -k.face; k._evc = 1; k.mev = 1; }); };
    const EV8 = [
      { id: 'dango', map: 'hub_city', u: W, name: '塞拉', dx: -170, dy: 6, prop: ['fest_dango_stall_on', 60, -14, 1.5], L: () => [塞('一、二、三……咦。差一文。'), choice(['借她一文', [塞('……！你是好人。分你一顆。'), 塞('……中間那顆我先吃掉了。')]], ['跟老闆說情', [攤('外國姑娘天天來，少一文就少一文吧。'), 塞('明天還你兩文。真的。')]])] },
      { id: 'floor', map: 'T_dojo', u: M, name: '亞瑟', dx: 150, dy: 60, L: () => [say('堅田', '鞭子這種東西，怎麼收回來？'), 亞('手腕。'), say('堅田', '那地板上那一道，也是手腕？'), 亞('……那是第一下。'), say('堅田', '今天的掃除，你來。')] },
      { id: 'light', map: 'hub_shrine', u: W, name: '塞拉', dx: 170, dy: -90, L: () => [塞('我的光比較亮。'), say('小雪', '可是我的比較暖喔。'), 塞('……真的耶。'), say('白丸', '哈、哈啾！妳們兩個，不要都往我臉上照！')] },
      { id: 'song', map: 'T_ashihomura', u: M, name: '亞瑟', dx: 130, dy: 40, prop: ['banquet_sake_set', 34, 8, 0.6], two: [W, '塞拉', -58, 10], L: () => [亞('啦……啦啦……'), 塞('噓。他平常不唱歌的。'), 塞('拜託你，不要跟別人說。……上一次，是艾琳七歲生日。')] },
      { id: 'lamp', map: 'T_yokai', u: M, name: '亞瑟', dx: -350, dy: -262, L: () => [艾('哥哥，你走太快了。'), 亞('……嗯。'), 艾('現在又太慢了。'), 亞('……'), 艾('這樣剛好。')] },
      { id: 'arm', map: 'T_kayamori', u: M, name: '亞瑟', dx: 140, dy: 40, ok: () => !!(G.SAVE.data.party || F().ibarakiJoin || true), L: () => [亞('再來。'), say('茨木', '第七次了。你的手不痠嗎？'), 亞('痠。'), say('茨木', '那還比？'), 亞('妹妹叫我，找一點沒有用的事來做。'), say('茨木', '哈！這叫沒有用？……再來！')] },
      { id: 'cat', map: 'T_kawagishi', u: M, name: '亞瑟', dx: -700, dy: 268, two: ['n_t_human_guard', '衛兵', 62, -4], L: () => [衛('站住！那條鞭子——'), say('路人', '那是亞瑟先生啦！上次我家的貓掉進河裡，是他撈上來的。'), 衛('……用鞭子撈的？'), 亞('用手。'), say('路人', '貓抓了他一臉，他還跟貓說對不起。')] },
      { id: 'boat', map: 'G06', u: W, name: '塞拉', dx: 260, dy: 20, two: [M, '亞瑟', 60, -6], L: () => [塞('船還有一個時辰才開。'), 亞('古堡底下，還有一點沒清完。'), 塞('要一起去嗎？'), choice(['一起去', [亞('走。'), act(() => { if (G.SZFOL) { G.SZFOL.setFol('vm', 1, 1); G.SZFOL.setFol('vs', 1, 1); } SC.trans = { t: 0, to: 'E05', at: null }; })]], ['下次吧', [塞('那我幫你帶花回來。'), 亞('他要花做什麼。'), 塞('放著看啊。')]])] }];
    let roll = null; const seen = () => { let v = F().vh_ev; if (!v || EV8.every(e => v[e.id])) v = F().vh_ev = {}; return v; };
    const e1 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { roll = F().vh_rec && Math.random() < 0.5 ? id : null; return e1.apply(this, arguments); };
    const go = () => { if (!G.MEV || !G.HW || !G.HW.add) return setTimeout(go, 80); for (const e of EV8) G.MEV.add({ id: 'vh_' + e.id, u: e.u, name: e.name, dx: e.dx, dy: e.dy, on: id => id === e.map && roll === id, when: () => !!F().vh_rec && !seen()[e.id] && !(G.VPENC && G.VPENC !== e.id) && !(fol('vm') && (e.name === '亞瑟' || (e.two && e.two[1] === '亞瑟'))) && !(fol('vs') && (e.name === '塞拉' || (e.two && e.two[1] === '塞拉'))) && !Q.L.some(q => { const s = Q.cur(q.id); return s && s.map === e.map && (q.main || /^v/.test(q.id)); }),
        place: (o, n) => { if (e.prop) { const [k9, dx, dy, wk] = e.prop, src = OBJ(k9), k = 'zs_' + src.replace(/\W/g, '_'); G.ASSET.img(k, src).catch(() => {}); G.NPC.push({ qsimg: k, x: n.x + dx, y: n.y + dy, wk, base: 1, face: 1, name: '', deco: 1, hold: true, keep: 1, _qsKeep: 1 }); } if (e.two) two(...e.two)(o, n); },
        talk: () => { seen()[e.id] = 1; G.SAVE.markDirty(); G.DLG.start(e.L()); } }); }; go(); G.VHEV = { EV8, force: id => { roll = id; } }; }
  G.VHQ = { away, duo, HUN, LAMP };

  /* ---------- 伊莎貝拉的船：G06 ↔ E01／E02 ---------- */
  const sea = (label, to, at) => ({ label, then: [act(() => { SC.trans = { t: 0, to, at: at || null }; })] });
  const TRIP = {
    G06: [[1320, 700], '伊莎貝拉的船・出航', () => F().vp_open, () => [].concat(!F().vp_island ? [sea('前往聖露西亞港', 'E01', [600, 560])] : [sea('聖露西亞港', 'E02', [700, 760])]).concat(F().vp_end ? [sea('無名之島', 'E01', [600, 560])] : [])],
    E02: [[640, 780], '伊莎貝拉的船', () => F().vp_port, () => [sea('回日本的港口', 'G06')].concat(F().vp_end ? [sea('無名之島', 'E01', [600, 560])] : [])],
    E01: [[420, 470], '伊莎貝拉的船', () => F().vp_island, () => [sea('聖露西亞港', 'E02', [700, 760]), sea('回日本的港口', 'G06')]] };
  setInterval(() => { try { const HB = G.HUB, b = TRIP[SC.id]; if (!HB || !HB.marks || !b || SC.trans) return; const ok = b[2](), has = HB.marks.some(m => m.id === 'vptrip');
      if (!ok) { if (has) HB.marks = HB.marks.filter(m => m.id !== 'vptrip'); return; } if (has) return; const p = (SC.snap && SC.snap(b[0][0], b[0][1], 'walk', 220)) || b[0];
      HB.marks.push({ id: 'vptrip', x: p[0], y: p[1], label: b[1], kind: 'look', main: false, run: () => G.DLG.start([nar('（要去哪裡？）'), { choice: b[3]().concat([{ label: '留下', then: [] }]) }]) }); } catch (x) {} }, 1000);
  /* ---------- 王座：打倒後可重打 ---------- */
  setInterval(() => { try { const HB = G.HUB, D = VPD(); if (!HB || !HB.marks || SC.id !== 'E06' || SC.trans || !D) return; const ok = F().vp_dracula && !Q.active('vp_m6') && !Q.active('vh_6') && !(G.BOSS && G.BOSS.enc) && !D.TH.gone, has = HB.marks.some(m => m.id === 'vpthrone');
      if (!ok) { if (has) HB.marks = HB.marks.filter(m => m.id !== 'vpthrone'); return; } if (has) return;
      HB.marks.push({ id: 'vpthrone', x: D.STAND[0], y: D.STAND[1], label: '王座上的德古拉', kind: 'talk', main: false, run: () => { G.CAMLOOK = Object.assign({}, D.LOOK); G.DLG.start([德('……又是你。'), 德('人類總是喜歡同一個結局。'), { choice: [{ label: '挑戰德古拉', then: [act(() => { HB.marks = HB.marks.filter(m => m.id !== 'vpthrone'); D.fight(() => { F().vp_refight = (F().vp_refight || 0) + 1; G.SAVE.markDirty(); }); })] }, { label: '離開', then: [act(() => { G.CAMLOOK = null; })] }] }]); } }); } catch (x) {} }, 900);

  /* ============================ 吸血鬼獵人：同戰／餘孽戰線 ============================ */
  const FOES = { E03: ['vp_villager_m', 'vp_villager_f', 'vp_bats'], E04: ['vp_werewolf', 'vp_ghoul', 'vp_bats'], E05: ['vp_knight', 'vp_gargoyle', 'vp_bats'] }, ELITE = { E03: 'vp_bride', E04: 'vp_wolf_alpha', E05: 'vp_bride' };
  const BUB = { E03: [['對不起了……你們已經不是人了。', '墓園那邊又有動靜。'], ['願你們在光裡安息。', '亞瑟，井邊！']], E04: [['月亮太亮了，狼會變多。', '這隻的爪子比上次的長。'], ['霧裡看不清楚……跟緊我的光。', '小心後面的樹！']],
    E05: [['又爬出來了。地窖到底連到哪裡？', '這隻是新的。比昨天的硬。'], ['光之十字——退開！', '不要被包圍……慢慢來。']], story: [['左邊交給我！'], ['光之十字——退開！', '不要被包圍……慢慢來。']] };
  const HU = { on: false, map: null, L: [], mode: null, P: [], FX: [], roll: {}, spT: 0, greet: 0 };
  const foes = () => G.E.filter(e => e.st !== 'dead' && e.hp > 0 && !(e.delay > 0) && !e.bb && !e.ally && e.alpha !== 0);
  const storyOn = () => SC.id === 'E05' && Q.active('vp_m5');
  const lineOn = id => !!(F().vp_end && !away() && FOES[id] && HU.roll[id] && !(G.VP && G.VP.qBusyMap(id)) && !(G.BOSS && G.BOSS.enc) && !Q.L.some(q => { const s = Q.cur(q.id); return s && s.map === id && (s.t === 'kill' || s.t === 'hold' || s.t === 'fn'); }));
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en0(id); HU.roll[id] = id === 'E05' ? true : (id === 'E03' || id === 'E04') ? Math.random() < 0.5 : false; huOff(); };
  const mk = (key, nm, dx) => { const p = SC.snap(H.x + dx, H.y + 8, 'walk', 220) || [H.x + dx, H.y]; A.load(key); return { key, nm, x: p[0], y: p[1], face: dx < 0 ? 1 : -1, an: 'idle', a0: G.t, cd: S(rnd(0.5, 1.5)), sk: S(rnd(4, 7)), hitN: 0, down: 0, bub: S(rnd(3, 6)), r: 1, un: { refH: 130 }, rg: key.endsWith('_f') }; };
  function huOn(mode) { HU.on = true; HU.map = SC.id; HU.mode = mode; HU.L = [mk('n_ep_hunter_m', '亞瑟', -HH() * 1.8), mk('n_ep_hunter_f', '塞拉', HH() * 1.8)].filter(h => !(mode === 'line' && G.SZFOL && G.SZFOL.on && G.SZFOL.on(h.rg ? 'vs' : 'vm')));   /* 正在同行的那位不再多站一個 */ HU.P = []; HU.FX = []; HU.spT = S(2); HU.greet = 0; }
  function huOff() { HU.on = false; HU.L = []; HU.P = []; HU.FX = []; }
  const playH = (h, an) => { h.an = an; h.a0 = G.t; };
  const dmg = (h, e, m) => { if (e && e.st !== 'dead' && e.hp > 0) G.damageOni(e, m, false, false, { party: h, atk: G.RPG.S.atk * 0.55, crit: 5, critD: 150 }); };
  const fxAdd = (h, n, x, y, face, k) => HU.FX.push({ key: h.key, n, x, y, face: face || 1, t: 0, k: k || 1 });
  function huAttack(h, tg) { const u = A.get(h.key); h.face = tg.x < h.x ? -1 : 1; let an;
    if (h.sk <= 0) { an = 'skill'; h.sk = S(rnd(6, 9)); } else if (!h.rg && Math.random() < 0.2 && u.act.throw_water) an = 'throw_water'; else an = Math.random() < 0.5 ? 'attack' : 'attack2';
    playH(h, an); h.busy = 1; h.tg = tg; const c = u.act[an], hs = (c.hit || [Math.floor(c.f.length / 2)]); h.hits = hs.map(i => { let s = 0; for (let k = 0; k < i; k++) s += c.f[k][6]; return Math.max(1, Math.round(s / TK)); }); h.cd = S(rnd(0.5, 0.9)); }
  function huHit(h) { const tg = h.tg, k = HH() * SC.depth(h.y), an = h.an;
    if (!h.rg) { if (an === 'skill') { for (const e of foes()) if (Math.hypot(e.x - h.x, (e.y - h.y) * 1.6) < k * 1.9) dmg(h, e, 0.9); fxAdd(h, 'fx_whip_spark', h.x + h.face * k * 0.8, h.y - k * 0.5, h.face, 1.2); }
      else if (an === 'throw_water') { if (tg) HU.P.push({ h, k: 'water', x: h.x + h.face * k * 0.4, y: h.y, z: k * 0.9, tg, tx: tg.x, ty: tg.y, t: 0, n: 30 }); }
      else if (tg && Math.hypot(tg.x - h.x, (tg.y - h.y) * 1.6) < k * 2.0) { dmg(h, tg, 0.75); fxAdd(h, 'fx_whip_spark', tg.x, tg.y - k * 0.5, h.face); } }
    else { if (an === 'skill') { if (tg) { fxAdd(h, 'fx_holy_cross', tg.x, tg.y, 1, 1); for (const e of foes()) if (Math.hypot(e.x - tg.x, (e.y - tg.y) * 1.6) < k * 1.6) dmg(h, e, 1.0); } }
      else if (tg) HU.P.push({ h, k: an === 'attack2' ? 'bolt' : 'needle', x: h.x + h.face * k * 0.4, y: h.y, z: k * 0.75, tg, t: 0 }); } }
  function huStep() { if (G.mode !== 'play' || (G.DLG && G.DLG.active())) return;
    const want = storyOn() ? 'story' : lineOn(SC.id) ? 'line' : null; if (!want) { if (HU.on) huOff(); return; } if (!HU.on || HU.map !== SC.id) huOn(want); HU.mode = want;
    const k = HH() * SC.depth(H.y), L = foes();
    for (const h of HU.L) { const u = A.get(h.key); if (!u) continue; const c = u.act[h.an] || u.act.idle, t = G.t - h.a0, D = A.dur(c) / TK; if (h.sk > 0) h.sk--; if (h.cd > 0) h.cd--;
      if (--h.bub <= 0) { h.bub = S(rnd(9, 15)); if (L.length && G.AMB) { const B0 = BUB[HU.mode === 'story' ? 'story' : SC.id] || BUB.story; G.AMB.bubble(h, pick(B0[h.rg ? 1 : 0]), 150); } }
      if (h.down > 0) { h.down--; if (h.down === S(0.9)) playH(h, 'rise'); if (h.down === 0) playH(h, 'idle'); continue; }
      if (h.busy) { if (h.hits && h.hits.includes(t)) huHit(h); if (t >= D) { h.busy = 0; playH(h, 'idle'); } continue; }
      if (h.an === 'hurt' && t < D) continue;
      /* 被圍：附近有怪就有機率吃一下；累積 6 下倒地 5 秒 */
      if (G.t % 60 === (h.rg ? 30 : 0) && L.some(e => Math.hypot(e.x - h.x, (e.y - h.y) * 1.6) < k * 0.9) && Math.random() < 0.3) { h.hitN++; if (h.hitN >= 6) { h.hitN = 0; h.down = S(5); playH(h, 'down'); continue; } playH(h, 'hurt'); continue; }
      let tg = null, bd = 1e9; for (const e of L) { const d = Math.hypot(e.x - h.x, (e.y - h.y) * 1.5); if (d < bd) { bd = d; tg = e; } }
      const reach = h.rg ? k * 4.2 : k * 1.5;
      if (tg && bd < k * 12) { if (bd > reach) { const dx = tg.x - h.x, dy = tg.y - h.y, d = Math.hypot(dx, dy) || 1, sp = 2.5 * SC.depth(h.y), nx = h.x + dx / d * sp, ny = h.y + dy / d * sp * 0.7; if (SC.walkable(nx, ny)) { h.x = nx; h.y = ny; } else if (SC.walkable(nx, h.y)) h.x = nx; h.face = dx < 0 ? -1 : 1; if (h.an !== 'run') playH(h, 'run'); }
        else if (h.cd <= 0) huAttack(h, tg); else if (h.an !== 'idle') playH(h, 'idle'); continue; }
      /* 沒有怪：跟在主角附近 */
      const hx = H.x + (h.rg ? 1 : -1) * k * 1.6, dd = Math.hypot(hx - h.x, H.y - h.y); if (dd > k * 2.2) { const dx = hx - h.x, dy = H.y - h.y, sp = 2.2 * SC.depth(h.y), nx = h.x + dx / dd * sp, ny = h.y + dy / dd * sp * 0.7; if (SC.walkable(nx, ny)) { h.x = nx; h.y = ny; } h.face = dx < 0 ? -1 : 1; if (h.an !== 'walk') playH(h, 'walk'); } else if (h.an !== 'idle') playH(h, 'idle'); }
    /* 投射物：塞拉的光針／聖光彈、亞瑟的聖水 */
    for (const p of HU.P) { p.t++; if (p.k === 'water') { if (p.t >= p.n) { p.dead = 1; fxAdd(p.h, 'fx_holy_water_burn', p.tx, p.ty, 1); for (const e of foes()) if (Math.hypot(e.x - p.tx, (e.y - p.ty) * 1.6) < k * 1.3) dmg(p.h, e, 0.8); } continue; }
      const e = p.tg; if (!e || e.st === 'dead' || !(e.hp > 0) || p.t > 80) { p.dead = 1; continue; } const tz = HH() * SC.depth(e.y) * 0.55, dx = e.x - p.x, dy = e.y - p.y, dz = tz - p.z, d = Math.hypot(dx, dy, dz), sp = 11;
      if (d < sp) { p.dead = 1; dmg(p.h, e, p.k === 'bolt' ? 0.9 : 0.6); fxAdd(p.h, 'fx_holy_hit', e.x, e.y - tz, 1); continue; } p.x += dx / d * sp; p.y += dy / d * sp; p.z += dz / d * sp; p.face = dx < 0 ? -1 : 1; }
    HU.P = HU.P.filter(p => !p.dead); for (const f of HU.FX) f.t++; HU.FX = HU.FX.filter(f => { const u = A.get(f.key), c = u && u.fx && u.fx[f.n]; return c && f.t * TK < A.dur(c); });
    /* 主角到場：打招呼一次 */
    if (HU.mode === 'line' && !HU.greet && HU.L.length && Math.hypot(HU.L[0].x - H.x, HU.L[0].y - H.y) < k * 4 && G.AMB) { HU.greet = 1; G.AMB.bubble(HU.L[0], '來得正好！', 120); setTimeout(() => HU.L[1] && G.AMB.bubble(HU.L[1], '東方的劍士！幫大忙了！', 140), 1800); }
    /* 戰線：每 15～25 秒湧出 2～4 隻，上限 8 */
    if (HU.mode === 'line' && --HU.spT <= 0) { HU.spT = S(rnd(15, 25)); const T = FOES[SC.id]; if (T && L.length < 8) { G.ASSET.enemies(T.concat([ELITE[SC.id]])); const n = Math.min(8 - L.length, 2 + Math.floor(Math.random() * 3)), lv = SC.def.lv || 106, c = HU.L[0] || H;
        for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, p = SC.snap(c.x + Math.cos(a) * k * 5, c.y + Math.sin(a) * k * 2, 'walk', 240); if (!p) continue; const el = i === 0 && Math.random() < 0.12 && G.enemyUnit(ELITE[SC.id]);
          const e = G.spawnOni(p[0], p[1], 20 + i * 14, lv, el ? ELITE[SC.id] : pick(T)); if (e && el) { e.hp = e.hpMax = e.hpMax * 3; e.elite = ELITE[SC.id] === 'vp_bride' ? '吸血鬼新娘' : '狼人首領'; } } } } }
  (function hkH() { if (!G.heroStep) return setTimeout(hkH, 60); const hs0 = G.heroStep; G.heroStep = function () { try { huStep(); } catch (x) { console.warn('vp hunter', x); huOff(); } return hs0.apply(this, arguments); }; })();
  /* 畫：獵人（依地面 y 排序；亞瑟的鞭子圖層依 front 決定在身體前或後） */
  function huDraw(h) { const u = A.get(h.key); if (!u) return; const c = u.act[h.an] || u.act.idle, ms = (G.t - h.a0) * TK, n = c.f.length, tot = A.dur(c); let t = c.loop || h.an === 'idle' || h.an === 'run' || h.an === 'walk' ? ms % tot : Math.min(ms, tot - 1), i = 0;
    for (; i < n; i++) { t -= c.f[i][6]; if (t < 0) break; } i = Math.min(i, n - 1); const s = HH() * SC.depth(h.y) / (u.refH || 130), fl = h.face < 0, W = u.act['whip_' + h.an], wf = W && W.f[i];
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(h.x, h.y, HH() * 0.22 * SC.depth(h.y), HH() * 0.07 * SC.depth(h.y), 0, 0, 6.283); ctx.fill(); ctx.restore();
    if (wf && !W.front[i]) A.draw(u, wf, h.x, h.y, s, fl, 1); A.draw(u, c.f[i], h.x, h.y, s, fl, 1); if (wf && W.front[i]) A.draw(u, wf, h.x, h.y, s, fl, 1); }
  (function hkO() { const O = G.OCC; if (!O || !O.add) return setTimeout(hkO, 80); const oa = O.add.bind(O); O.add = function (Ls) { oa(Ls); if (HU.on && HU.map === SC.id) for (const h of HU.L) Ls.push({ y: h.y, oc: { fn: () => huDraw(h) } }); }; })();
  (function hkD() { if (!G.drawFx) return setTimeout(hkD, 60); const df0 = G.drawFx; G.drawFx = function () { const r = df0.apply(this, arguments); if (!HU.on) return r;
      for (const p of HU.P) { const u = A.get(p.h.key); if (!u || !u.fx) continue; const n = p.k === 'water' ? null : p.k === 'bolt' ? 'fx_holy_bolt' : 'fx_light_needle', s = HH() * SC.depth(p.y) / 130;
        if (p.k === 'water') { const q = p.t / p.n, x = p.x + (p.tx - p.x) * q, y = p.y + (p.ty - p.y) * q, z = p.z * (1 - q) + HH() * 1.6 * q * (1 - q) * 4, v = u.act.vial; if (v) { ctx.save(); ctx.translate(x, y - z); ctx.rotate(p.t * 0.4); A.draw(u, v.f[0], 0, 0, s, false, 1); ctx.restore(); } continue; }
        const c = u.fx[n]; if (c) A.draw(u, A.frameAt(c, p.t * TK), p.x, p.y - p.z, s, p.face < 0, 1); }
      for (const f of HU.FX) { const u = A.get(f.key), c = u && u.fx && u.fx[f.n]; if (c) A.draw(u, A.frameAt(c, f.t * TK), f.x, f.y, HH() * SC.depth(f.y) / 130 * f.k, f.face < 0, 1); }
      return r; }; })();
  G.VPH = { HU, line: lineOn, on: () => HU.on };
})();
