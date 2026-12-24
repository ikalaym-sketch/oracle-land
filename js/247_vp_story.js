/* ==========================================================================
 * 檔案    : js/247_vp_story.js
 * 版本    : r3.842.0  (2026-12-25)　調查物件換成對的圖和大小；劍豪聽到傳聞後一定遇得到、會來道場；汐音的歌自己唱完；公告板委託名稱和地點一致；河岸町交任務的人站對位置；白羽交給颯；守護之龍列進任務頁
 * 舊版    : r3.796.0  (2026-12-18)　任務演出外傳與終章：救少女、守吊橋（村民過橋）、靈氣引怪三波、守路障、保小船、殺出重圍、守神社／港口（冰巨人）、守沙丘、守前庭、清攔船怪、攔巨人（追逐）、背靠背撐住
 * 舊版    : r3.488.0  (2026-12-01)　測試跳外傳：補劇情旗標、兩岸城算已復興、走第一步地圖、前置任務補完成
 * 舊版    : r3.485.0  (2026-12-01)　伊莎貝拉與水手常駐港口、礁石任務改海岸、合戰時女神不出現、芙蕾雅名牌
 * 舊版    : r3.406.0  (2026-12-01)　吸血鬼三件：蝙蝠圍繞、魔獸化（爪擊／吐息／翼風／俯衝）、德古拉特殊對話；佩利翁之槍上中下三道槍氣
 * 舊版    : r3.396.0  (2026-12-01)　希臘魔物13種＋頭目3位（米諾陶洛斯／美杜莎／奇美拉）＋O01～O03三波結界流程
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
  const any = t => () => { const L = team(); return say(L.length ? PN[L[0]] : '白丸', t); };
  const moment = d => () => { const L = team().filter(i => d[i]); return (L.length ? L : ['shiro']).map(i => say(PN[i], d[i])); };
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
        蒼('……那是一隻很麻煩的鳥。'), 伊('哈！我喜歡你的說法。'), 伊('港外的礁石那邊，最近有東西在撞船底。我的人不敢下水補貨。幫我清掉，船上的酒隨你喝。'), any('船長是女的耶。……而且很漂亮。'), 伊('謝謝。不過在海上，漂亮不能當飯吃，能打才行。')) }, ISA),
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
      moment({ shiro: '她的手在抖。……我去。', kuzuha: '喝血的妖怪？那、那個……不怕，我陪你們。', ibaraki: '吸血？跟鬼搶飯吃的傢伙。我倒想看看長什麼樣子。', hayate: '海那邊的風，聞起來是鐵鏽味。……是血的味道。',
        shion: '整個村子……一個晚上。那些人，一定很害怕。', yorimitsu: '異國之鬼。斬鬼之刀，不問國界。', enno: '前鬼說他想去看看西方的鬼長什麼樣子。後鬼說他想吃西方的點心。……我兩個都同意。', takemikazuchi: '天之下，皆是人間。哪裡有哭聲，就往哪裡去。' }),
      伊('……謝謝。真的，謝謝。'), 伊('船三天後出航。'),
      { choice: [{ label: '出航（前往聖露西亞港）', then: [伊('好！全員就位——起錨！'), flag('vp_open'), go('E01', [600, 560])] }, { label: '再準備一下', then: [伊('準備好了就來船上找我。'), flag('vp_open')] }] }) }, ISA)] });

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
      { t: 'cut', map: 'E02', lines: L(nar('（白色石牆、紅瓦屋頂、教堂鐘樓。港口很熱鬧，可是每個人說話都很小聲。）'), 伊('這裡就是聖露西亞港。我出生的地方。'), any('好多石頭房子。地上也是石頭。……走起來腳好硬。'),
        say('衛兵隊長', '伊莎貝拉船長？你回來了……你不該回來的。'), 伊('霍爾頓的事，是真的嗎？'), say('衛兵隊長', '（低頭）……是真的。我們派了二十個人去。回來的只有三個，其中兩個，第二天晚上就不見了。'), flag('vp_port')) },
      { t: 'talk', map: 'E02', at: 'captain', u: 'n_ep_isabella', name: '伊莎貝拉', text: '碼頭：船長的托付', lines: L(伊('蒼真。霍爾頓在港口北邊，穿過那條石橋，一直往森林的方向走。'), 伊('如果你看到村裡的人……他們已經不是人了。不要猶豫。'),
        伊('……可是，如果有人還活著，拜託你帶他回來。'), 蒼('我會的。'), 伊('（抓住你的手腕）還有。你一定要回來。'), 伊('我的船，還欠你好幾桶酒。'),
        埃('我跟村裡的獵人學過：吸血鬼怕光、怕銀、怕大蒜。……不過你們的刀，大概比這些都可靠。'), 馬('（遞上一個小布包）表姊的照片。如果……如果你看到她，告訴她，我來了。'), flag('vp_brief')) },
      { t: 'talk', map: 'E02', at: [440, 452], u: 'n_ep_hunter_m', name: '亞瑟', text: '酒館前：穿暗紅長大衣的男人', lines: L(nar('（酒館前。一個穿暗紅長大衣的男人靠著牆，腰上掛著長鞭；旁邊坐在木箱上的銀髮女子抱著一根短杖。）'),
        亞('……東方來的劍士？伊莎貝拉船長請來的？'), 塞('我們是獵人。專門獵吸血鬼的那種。我是塞拉，他是亞瑟。'), 亞('霍爾頓的事，我們晚到了一步。'), 塞('村子和森林，你們先走。我們去古堡那邊探路。'),
        塞('古堡前面，我們會等你們。那裡的東西太多，一兩個人過不去。'), any('鞭子……跟魔法？好奇怪的組合。'), 塞('（微笑）很常被這麼說。'), 亞('……別死在路上。我們只等活人。'), flag('vp_hunter')) }] });

  /* ============================ 第 5 場　霍爾頓村 ============================ */
  Q.add({ id: 'vp_m3', ch: 15, main: true, after: 'vp_m2', title: '霍爾頓村', desc: '穿過北邊的石橋，往森林的方向。', reward: { exp: 850, gold: 600 },
    steps: [
      { t: 'cut', map: 'E03', lines: L(nar('（村子很安靜。窗戶都開著，窗簾在風裡飄。）'), any('沒有聲音。連蟲都不叫。'), nar('（井邊，一個穿著睡衣的女人背對著你。）'), 蒼('……你還好嗎？'), nar('（女人轉頭。眼睛是紅的。嘴角有血。）'),
        nar('（村民從屋子裡一個接一個走出來。）'), any('他們的心跳……沒有了。')) },
      { t: 'hold', map: 'E03', at: [760, 560], text: '撐過村民的三波圍攻', sec: 45, waves: 3, n: 4, foes: ['vp_villager_m', 'vp_villager_f', 'vp_bats', 'vp_villager_m'] },
      { t: 'cut', map: 'E03', lines: [nar('（墓園的方向，傳來女人的笑聲。一個穿黑色禮服的美麗女人站在墓碑上。）'), say('吸血鬼新娘', '真是失禮。闖進別人家，還打擾了主人的晚餐。'), say('吸血鬼新娘', '伯爵大人說了——今晚，這個村子的血，全部歸他。')] },
      { t: 'kill', map: 'E03', at: 'graveyard', text: '擊退吸血鬼新娘', n: 3, foes: ['vp_bride', 'vp_bats', 'vp_villager_f'], elite: '吸血鬼新娘', eliteSub: '伯爵的新娘' },
      { t: 'look', map: 'E03', at: 'church', label: '廢墟裡的日記', text: '翻看廢墟裡的日記', lines: L(say('吸血鬼新娘', '（倒下）……伯爵大人……會為我……報仇……'), nar('（教堂廢墟裡，找到一本日記。）'),
        nar('（日記：「第七天。他從森林那頭的城堡下來。他說他叫德古拉。他說，他只是來找一位新娘。」）'), nar('（日記：「第九天。神父沒有回來。」）'), nar('（日記：「第十天。如果有人看到這本日記——不要去那座城堡。」）'),
        蒼('……德古拉。'), any('（看著井邊）那個女人的口袋裡，有一張照片。……跟馬可給我們的一樣。'), flag('vp_village')) }] });

  /* ============================ 第 6 場　黑松林 ============================ */
  Q.add({ id: 'vp_m4', ch: 15, main: true, after: 'vp_m3', title: '黑松林', desc: '針葉林裡的霧很重。', reward: { exp: 850, gold: 600 },
    steps: [
      { t: 'cut', map: 'E04', lines: L(nar('（針葉林裡的霧很重。月光從樹縫裡漏下來。）'), any('狼的嚎叫。不只一隻。')) },
      { t: 'kill', map: 'E04', at: 'clearing_center', text: '擊退狂暴狼人與食屍鬼', n: 6, foes: ['vp_werewolf', 'vp_ghoul', 'vp_werewolf', 'vp_bats'] },
      { t: 'cut', map: 'E04', lines: [nar('（林子深處，一隻銀色鬃毛的巨狼人扯斷身上的鎖鏈。）'), say('狼人首領', '伯爵……的獵物……全部……我的……')] },
      { t: 'kill', map: 'E04', at: 'clearing_center', text: '擊退狼人首領', n: 3, foes: ['vp_wolf_alpha', 'vp_werewolf', 'vp_ghoul'], elite: '狼人首領', eliteSub: '扯斷鎖鏈的銀鬃巨狼' },
      { t: 'look', map: 'E04', at: 'cabin', label: '獵人小屋的殘骸', text: '調查獵人小屋', lines: L(nar('（獵人小屋的殘骸裡，牆上刻著字：「狼是伯爵的狗。城堡在月亮下面。」）'), any('月亮……很圓。'), flag('vp_forest')) }] });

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
    steps: [{ t: 'talk', map: 'E02', at: 'captain', u: 'n_ep_isabella', name: '伊莎貝拉', text: '港口：回到伊莎貝拉身邊', lines: L(nar('（港口。早晨的鐘聲。）'), 伊('（跑過來）蒼真！'), 伊('……你回來了。'), 蒼('村子的人，都安息了。'), 伊('（閉上眼睛）……嗯。'),
      馬('（拿著照片，很久沒說話）……謝謝。至少，她不用再在晚上醒來了。'), 埃('北方的說法是：英雄打倒怪物，死去的人就會變成星星。……今晚，霍爾頓的天空會很亮。'),
      亞('伯爵……真的倒了。家裡的老人說，這是第三次。'), 塞('每一次，都是有人不肯放棄。……謝謝你們。'), 亞('可是，城堡底下還有很多沒醒的東西。我們回古堡去，把剩下的清乾淨。'), 塞('有空的話，來古堡看看我們。順便……幫個忙。'),
      伊('你救了我的故鄉。這份恩情，我一輩子都還不完。'), 伊('我的船，以後就是你的船。想去哪裡，說一聲就好。'), 伊('要回日本的港口？還是……那座奇怪的島？'), flag('vp_end'),
      act(() => G.UI.banner('外傳　戰慄的血腥魔物　完', '伊莎貝拉的船可往返日本港口、無名之島；王座廳可重打德古拉'))) }] });

  /* ---------- 伊莎貝拉的船：G06 ↔ E01／E02 ---------- */
  const sea = (label, to, at) => ({ label, then: [act(() => { SC.trans = { t: 0, to, at: at || null }; })] });
  const TRIP = {
    G06: [[1320, 700], '伊莎貝拉的船・出航', () => F().vp_open, () => [].concat(!F().vp_island ? [sea('出航（前往聖露西亞港）', 'E01', [600, 560])] : [sea('聖露西亞港', 'E02', [700, 760])]).concat(F().vp_end ? [sea('無名之島', 'E01', [600, 560])] : [])],
    E02: [[640, 780], '伊莎貝拉的船', () => F().vp_port, () => [sea('回日本的港口', 'G06')].concat(F().vp_end ? [sea('無名之島', 'E01', [600, 560])] : [])],
    E01: [[420, 470], '伊莎貝拉的船', () => F().vp_island, () => [sea('聖露西亞港', 'E02', [700, 760]), sea('回日本的港口', 'G06')]] };
  setInterval(() => { try { const HB = G.HUB, b = TRIP[SC.id]; if (!HB || !HB.marks || !b || SC.trans) return; const ok = b[2](), has = HB.marks.some(m => m.id === 'vptrip');
      if (!ok) { if (has) HB.marks = HB.marks.filter(m => m.id !== 'vptrip'); return; } if (has) return; const p = (SC.snap && SC.snap(b[0][0], b[0][1], 'walk', 220)) || b[0];
      HB.marks.push({ id: 'vptrip', x: p[0], y: p[1], label: b[1], kind: 'look', main: false, run: () => G.DLG.start([nar('（要去哪裡？）'), { choice: b[3]().concat([{ label: '留下', then: [] }]) }]) }); } catch (x) {} }, 1000);
  /* ---------- 王座：打倒後可重打 ---------- */
  setInterval(() => { try { const HB = G.HUB, D = VPD(); if (!HB || !HB.marks || SC.id !== 'E06' || SC.trans || !D) return; const ok = F().vp_dracula && !Q.active('vp_m6') && !(G.BOSS && G.BOSS.enc) && !D.TH.gone, has = HB.marks.some(m => m.id === 'vpthrone');
      if (!ok) { if (has) HB.marks = HB.marks.filter(m => m.id !== 'vpthrone'); return; } if (has) return;
      HB.marks.push({ id: 'vpthrone', x: D.STAND[0], y: D.STAND[1], label: '王座上的德古拉', kind: 'talk', main: false, run: () => { G.CAMLOOK = Object.assign({}, D.LOOK); G.DLG.start([德('……又是你。'), 德('人類總是喜歡同一個結局。'), { choice: [{ label: '挑戰德古拉', then: [act(() => { HB.marks = HB.marks.filter(m => m.id !== 'vpthrone'); D.fight(() => { F().vp_refight = (F().vp_refight || 0) + 1; G.SAVE.markDirty(); }); })] }, { label: '離開', then: [act(() => { G.CAMLOOK = null; })] }] }]); } }); } catch (x) {} }, 900);

  /* ============================ 吸血鬼獵人：同戰／餘孽戰線 ============================ */
  const FOES = { E03: ['vp_villager_m', 'vp_villager_f', 'vp_bats'], E04: ['vp_werewolf', 'vp_ghoul', 'vp_bats'], E05: ['vp_knight', 'vp_gargoyle', 'vp_bats'] }, ELITE = { E03: 'vp_bride', E04: 'vp_wolf_alpha', E05: 'vp_bride' };
  const BUB = { E03: [['對不起了……你們已經不是人了。', '墓園那邊又有動靜。'], ['願你們在光裡安息。', '亞瑟，井邊！']], E04: [['月亮太亮了，狼會變多。', '這隻的爪子比上次的長。'], ['霧裡看不清楚……跟緊我的光。', '小心後面的樹！']],
    E05: [['又爬出來了。地窖到底連到哪裡？', '這隻是新的。比昨天的硬。'], ['光之十字——退開！', '不要被包圍……慢慢來。']], story: [['左邊交給我！'], ['光之十字——退開！', '不要被包圍……慢慢來。']] };
  const HU = { on: false, map: null, L: [], mode: null, P: [], FX: [], roll: {}, spT: 0, greet: 0 };
  const foes = () => G.E.filter(e => e.st !== 'dead' && e.hp > 0 && !(e.delay > 0) && !e.bb && !e.ally && e.alpha !== 0);
  const storyOn = () => SC.id === 'E05' && Q.active('vp_m5');
  const lineOn = id => !!(F().vp_end && FOES[id] && HU.roll[id] && !(G.VP && G.VP.qBusyMap(id)) && !(G.BOSS && G.BOSS.enc) && !Q.L.some(q => { const s = Q.cur(q.id); return s && s.map === id && (s.t === 'kill' || s.t === 'hold' || s.t === 'fn'); }));
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en0(id); HU.roll[id] = id === 'E05' ? true : (id === 'E03' || id === 'E04') ? Math.random() < 0.5 : false; huOff(); };
  const mk = (key, nm, dx) => { const p = SC.snap(H.x + dx, H.y + 8, 'walk', 220) || [H.x + dx, H.y]; A.load(key); return { key, nm, x: p[0], y: p[1], face: dx < 0 ? 1 : -1, an: 'idle', a0: G.t, cd: S(rnd(0.5, 1.5)), sk: S(rnd(4, 7)), hitN: 0, down: 0, bub: S(rnd(3, 6)), r: 1, un: { refH: 130 }, rg: key.endsWith('_f') }; };
  function huOn(mode) { HU.on = true; HU.map = SC.id; HU.mode = mode; HU.L = [mk('n_ep_hunter_m', '亞瑟', -HH() * 1.8), mk('n_ep_hunter_f', '塞拉', HH() * 1.8)]; HU.P = []; HU.FX = []; HU.spT = S(2); HU.greet = 0; }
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
