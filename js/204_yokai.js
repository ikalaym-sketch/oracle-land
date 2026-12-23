/* ==========================================================================
 * 檔案    : js/204_yokai.js
 * 版本    : r3.832.0  (2026-12-23)　戰鬥成長改制（裝備點數、會心、修練、武技係數）；白丸護衛改頭目減傷；困難以上舊章節敵人跟上主角等級；傷害數字重新設計；圖鑑補齊外傳與守護之龍；四套舊外觀換 400px
 * 舊版    : r3.805.0  (2026-12-18)　招式耗氣；馬車/渡船搭乘鎖修正；通關後湖岸客棧→水中月；神州補圖接上（結界光牆、巴蛇、山𤢖、蚩尤未持斧、楓林封印坑、漁家阿鳶頭痛）；雜兵/精英血量跟巔峰等級、停用舊難度血攻倍率
 * 舊版    : r3.804.0  (2026-12-18)　神州補圖接上：結界光牆正式圖（七段待機/受擊/碎裂/低耐久裂紋/門開全碎）、巴蛇、山𤢖、蚩尤未持斧半身像、楓林封印坑、漁家阿鳶頭痛
 * 舊版    : r3.772.0  (2026-12-16)　神州補件第二輪敵人 Y163～Y168（欽原、魑魅、雨師妾、冰蠶、魍魎、水虎；SZV2_02）
 * 舊版    : r3.769.0  (2026-12-16)　神州補件敵人 Y157～Y162（青銅機關衛士＋菁英＋壺公寄身、泰坦眷屬拳鬥／投石／重盾＋菁英、深淵爬行者、深淵觸鬚）
 * 舊版    : r3.763.0  (2026-12-15)　終章・神州大陸 山海經妖怪第 7 批（Y114～Y156：SZ-1～SZ-5 共 43 種＋菁英外觀 6 種）；出身「中國」改名「神州大陸」；終章開放前不進抽怪池
 * 說明    : 妖怪編號系統（跟人物編號同一套用法）。
 *           1. 造型編號 Y001～Y100（＝重製企劃的序號）；換色／換武器版加 -2、-3…，例：Y001＝鬼（黃）、Y001-2＝綠鬼、Y013-s＝式神召喚的小紙人。
 *              X01＝沒有列在企劃裡的舊怪（赤鬼）；Y101＝輪入道（企劃外追加，第 2 批交）。
 *           2. 每種造型的分類：定位 role（群聚 swarm／雜兵 grunt／突擊 assault／遠程 ranged／術士 spirit／重甲 armor／巨體 giant）、
 *              體型 sz（S 小／M 中／L 大）、形態 form（人形／四足／浮空／飛行／長身／多足／器物）、
 *              出身 org（日本／神州大陸／歐美）、棲地 hab（山 森 水 海 野 鄉 城 墓 冥 天 雷 雪 卷 洋，冒險模式抽怪用）、批次 bt、新圖 art（1＝已換新版圖）。
 *           3. 查詢：YK.find('Y001'／'kioni'／'綠鬼'／'鬼') → 造型；YK.of('midorioni') → 該代號的資料（含編號、顯示名、分類）；
 *              YK.pool({ hab: '山', role: 'assault', sz: 'M', art: 1, org: '日本' }) → 符合條件的代號清單（冒險模式用）；
 *              YK.where('kioni') → 會出現在哪些地圖（讀地圖的 foes，自動）。
 *           4. 調整表 YK.OVR：用編號或代號蓋掉設定，例 YK.OVR['Y005'] = { role: 'spirit', h: 1.1 }、YK.OVR['kodama'] = { sk: { root: 90 } }。
 *              h＝身高（主角＝1）；sk＝技能參數（205_yskill 讀）。
 *           5. 測試選單：開關頁「顯示妖怪編號」（怪物頭上顯示編號）；地圖頁列出本圖妖怪與總表。
 * 依賴    : 03_actors（cls／ratio 讀 YK）、131_foes（FOES.CL 定位、EL 屬性）、202_ids（測試頁）、04_ui（G.UI.draw）、02_scene（toScreen）
 * ========================================================================== */
(function () {
  'use strict';
  const RN = { swarm: '群聚', grunt: '雜兵', assault: '突擊', ranged: '遠程', spirit: '術士', armor: '重甲', giant: '巨體' };
  const FN = { 人: '人形', 獸: '四足', 浮: '浮空', 飛: '飛行', 長: '長身', 蟲: '多足', 器: '器物' };
  /* 編號｜名稱｜定位｜體型｜形態｜棲地｜代號:換色名,…（第一個＝本體；沒有新圖的新增妖怪先預留代號） */
  const T = `
1|鬼|grunt|M|人|山|kioni:黃鬼,midorioni:綠鬼,yoioni:醉鬼,akaoni:赤鬼
2|鎧鬼|armor|M|人|山 城|kurooni:黑鎧鬼,shirooni:白鎧鬼,onihei:赤鎧鬼
3|提燈|swarm|S|器|鄉 墓|chochin:提燈,akachochin:赤提燈,onichochin:鬼提燈
4|唐傘|swarm|S|器|鄉|karakasa:唐傘,kinkasa:金唐傘
5|木魂|spirit|M|人|森|kodama:木魂
6|餓鬼|swarm|S|人|墓 冥|gaki:餓鬼
7|河童|assault|M|人|水|akakappa:赤河童,aokappa:青河童
8|狸|grunt|M|人|森 鄉|baketanuki:化狸,banditanuki:槍狸,chadanuki:刀狸
9|鬼女|assault|M|人|山|kijo:鬼女
10|怨靈|spirit|M|浮|墓|onryo:怨靈,aoonryo:青怨靈,chionryo:血怨靈
11|貓又|assault|M|獸|鄉 山|nekomata:貓又
12|妖狐|spirit|M|獸|森|yokyubi:妖狐
13|式神|spirit|M|人|城|shikigami:式神
14|狐火|swarm|S|浮|森|kitsunebi:狐火,kitsunebi_ao:青狐火
15|石狛犬|armor|M|獸|山|komaishi:石狛犬
16|火車|assault|M|獸|墓|kasha:火車
17|雷獸|assault|M|獸|雷 山|enemy_raiju:雷獸
18|影巫女|spirit|M|人|城|kagemiko:影巫女
19|熊鬼|armor|L|人|山|hoshikuma:星熊鬼,kanakuma:金熊鬼
20|雷神眾|assault|M|人|雷|oikazuchi:大雷,fushiikazuchi:伏雷,kuroikazuchi:黑雷,sakuikazuchi:拆雷,hoikazuchi:火雷,wakaikazuchi:若雷,naruikazuchi:鳴雷,tsuchiikazuchi:土雷
21|紫雷狼|assault|M|獸|雷|muraiju:紫雷狼
22|一目小僧|grunt|S|人|鄉|hitotsume:一目小僧
23|轆轤首|spirit|M|人|鄉|rokuro:轆轤首
24|一反木綿|assault|M|浮|天|ittan:一反木綿,ittan_hk:行列一反木綿
25|塗壁|giant|L|器|野|nurikabe:塗壁
26|絡新婦|spirit|L|蟲|森|jorogumo:絡新婦
27|蜘蛛|swarm|S|蟲|森|kogumo:赤斑蜘蛛,kumohei:白骨蜘蛛
28|產女|ranged|M|飛|天|ubume:產女
29|磯女|spirit|M|人|海|isoonna:磯女
30|人魚|ranged|M|長|海|enemy_ningyo:人魚
31|蛟|assault|L|長|水|mizuchi:蛟
32|海坊主|giant|L|人|海|umibozu:海坊主,oumibozu:大海坊主
33|鰐|assault|M|長|海|wani:鰐
34|醜女|assault|M|人|冥|shikome:醜女
35|骷髏兵|grunt|M|人|墓|skel:骷髏槍兵,skelgun:骷髏鐵砲,skelred:赤備骷髏
36|黃泉兵|armor|M|人|冥|yomigun:黃泉兵
37|長鼻天狗|spirit|M|人|山 天|aotengu:青天狗,kintengu:金天狗
38|烏天狗|assault|M|人|山 天|enemy_karasu:烏天狗,shirokarasu:白烏天狗,karasugun:烏天狗鐵砲
39|羽天狗|assault|M|人|天|tengu:羽天狗
40|雪女|spirit|M|人|雪|yukionna:雪女
41|鬼巫女|spirit|M|人|山|onimiko:鬼巫女
42|般若|assault|M|人|城|hannya:白般若,akahannya:赤般若
43|天邪鬼|grunt|M|人|鄉|amanojaku:天邪鬼
44|野槌|assault|M|長|野|nozuchi:野槌
45|竹精|swarm|M|人|森|bamboo:竹精
46|腐武者|grunt|M|人|墓|fuhai:腐武者
47|以津真天|ranged|M|飛|天|itsumade:以津真天
48|犬神|assault|M|獸|鄉|inugami:犬神
49|鵺|assault|L|獸|雷|nue:鵺
50|狒狒|giant|L|獸|山|hihi:狒狒
51|牛鬼|giant|L|蟲|海|ushioni:牛鬼
52|山姥|spirit|M|人|山|yamauba:山姥
53|山童|armor|M|人|山|yamawaro:山童
54|熊|assault|L|人|山|kumadoji:熊童子,torakuma:虎熊
55|無臉怪|assault|M|人|鄉|nopperabo:無臉怪（男）,nopperabo_f:無臉怪（女）
56|餓者髑髏|giant|L|人|墓|gashadokuro:餓者髑髏
57|見越入道|giant|M|人|鄉|mikoshi_nyudo:見越入道
58|二口女|assault|M|人|鄉|futakuchi_onna:二口女
59|骨女|grunt|M|人|墓|hone_onna:骨女
60|百目鬼|spirit|M|人|城|domeki:百目鬼
61|大百足|assault|L|蟲|山|omukade:大百足
62|子泣爺|spirit|S|人|野|konaki_jiji:子泣爺
63|砂婆|spirit|S|人|野|sunakake_baba:砂婆
64|釣瓶落|assault|M|器|森|tsurube_otoshi:釣瓶落
65|朧車|assault|L|器|城|oboroguruma:朧車,oboroguruma_hk:行列朧車
66|手長足長|swarm|M|人|海|tenaga_ashinaga:手長足長
67|濡女|assault|L|長|水|nure_onna:濡女
68|大蝦蟇|giant|L|獸|水|oogama:大蝦蟇
69|覺|assault|M|獸|山|satori:覺
70|鐵鼠|swarm|S|獸|鄉|tesso:鐵鼠
71|管狐|spirit|S|浮|森|kudagitsune:管狐
72|獏|spirit|M|獸|野|baku:獏
73|雪童子|swarm|S|人|雪|yuki_doji:雪童子
74|青行燈|spirit|M|人|鄉|aoandon:青行燈
75|窮奇|assault|L|獸|卷|qiongqi:窮奇
76|饕餮|giant|L|獸|卷|taotie:饕餮
77|檮杌|armor|L|獸|卷|taowu:檮杌
78|混沌|spirit|L|器|卷|hundun:混沌
79|旱魃|spirit|M|人|卷|hanba:旱魃
80|刑天|armor|L|人|卷|xingtian:刑天
81|狼人|assault|M|人|洋|werewolf:狼人
82|吸血鬼|spirit|M|人|洋|vampire:吸血鬼
83|哥布林|swarm|S|人|洋|goblin:哥布林
84|巨魔|giant|L|人|洋|troll:巨魔
85|蜥蜴人|assault|M|人|洋|lizardman:蜥蜴人
86|小惡魔|swarm|S|飛|洋|imp:小惡魔
87|石像鬼|armor|M|飛|洋|gargoyle:石像鬼
88|魔像|giant|L|人|洋|golem:魔像
89|樹人|giant|L|人|洋|treant:樹人
90|曼德拉草|swarm|S|人|洋|mandrake:曼德拉草
91|史萊姆|swarm|S|器|洋|slime:史萊姆
92|地獄犬|assault|M|獸|洋|hellhound:地獄犬
93|獅鷲|assault|L|飛|洋|griffin:獅鷲
94|鷹身女妖|ranged|M|飛|洋|harpy:鷹身女妖
95|雞蛇|spirit|M|獸|洋|cockatrice:雞蛇
96|米諾陶|giant|L|人|洋|minotaur:米諾陶
97|獨眼巨人|giant|L|人|洋|cyclops:獨眼巨人
98|蛇髮女妖|spirit|M|長|洋|gorgon:蛇髮女妖
99|無頭騎士|armor|L|獸|洋|dullahan:無頭騎士
100|報喪女妖|spirit|M|浮|洋|banshee:報喪女妖
101|輪入道|giant|L|器|城|wanyudo:輪入道,wanyudo_hk:行列輪入道
102|狂骨|assault|M|人|墓 鄉|kyokotsu:狂骨
103|琵琶牧牧|spirit|M|器|城 鄉|biwa_bokuboku:琵琶牧牧
104|舞首|spirit|M|浮|海|maikubi:舞首
105|一本踏鞴|giant|L|人|山|ippon_datara:一本踏鞴
106|瀬戸大將|armor|M|器|城 鄉|setotaisho:瀬戸大將
107|妖虎|assault|L|獸|山 森|yoko_tora:妖虎
108|狂豬|assault|M|獸|山 野|kyocho:狂豬
109|腐化足輕|grunt|M|人|海 野|fuka_ashigaru:腐化足輕
110|腐化僧兵|armor|M|人|山 野|fuka_sohei:腐化僧兵
111|腐化漁夫|ranged|M|人|海|fuka_ryoshi:腐化漁夫
112|腐化樵夫|grunt|M|人|森 山|fuka_kikori:腐化樵夫
113|腐化鍛冶|grunt|M|人|鄉 野|fuka_kaji:腐化鍛冶
114|狍鴞|giant|L|獸|山 野|sz_paoxiao:狍鴞
115|蠱雕|assault|L|飛|山 天|sz_gudiao:蠱雕
116|猙|assault|L|獸|山 野|sz_zheng:猙
117|朱厭|armor|L|人|山 森|sz_zhuyan:朱厭
118|夔|giant|L|獸|雷 海|sz_kui:夔
119|獓狠|giant|L|獸|山 野|sz_aoyin:獓狠
120|蜚|spirit|L|獸|野 鄉|sz_fei:蜚
121|畢方|ranged|L|飛|山 森|sz_bifang:畢方
122|窫窳|giant|L|獸|水 野|sz_yayu:窫窳
123|犀渠|armor|L|獸|山 野|sz_xiqu:犀渠
124|駮|assault|L|獸|山 野|sz_bo:駮
125|諸犍|assault|L|獸|山 野|sz_zhujian:諸犍
126|鳴蛇|ranged|L|飛|山|sz_mingshe:鳴蛇
127|肥遺|spirit|L|長|山|sz_feiyi:肥遺
128|猾褢|grunt|L|人|山|sz_huahuai:猾褢
129|并封|giant|L|獸|山|sz_bingfeng:并封
130|雪怪|giant|L|人|雪|sz_xueguai:雪怪
131|玃如|assault|L|獸|雪|sz_jueru:玃如
132|孟極|assault|L|獸|雪|sz_mengji:孟極
133|夫諸|spirit|L|獸|雪 水|sz_fuzhu:夫諸
134|梟陽|armor|L|人|森 山|sz_xiaoyang:梟陽
135|化蛇|spirit|L|獸|森 水|sz_huashe:化蛇
136|蝮虫|giant|L|長|森|sz_fuhui:蝮虫
137|屏蓬|giant|L|獸|森 山|sz_pingpeng:屏蓬
138|開明獸|giant|L|獸|天 山|sz_kaiming:開明獸,sz_kaiming_elite:開明獸・菁英
139|陸吾|armor|L|獸|天 山|sz_luwu:陸吾,sz_luwu_elite:陸吾・菁英
140|英招|assault|L|飛|天 山|sz_yingzhao:英招
141|土螻|assault|L|獸|天 山|sz_toulou:土螻
142|沙鬼刀兵|grunt|M|人|野|sz_shagui_blade:沙鬼刀兵
143|沙鬼弓兵|ranged|M|人|野|sz_shagui_bow:沙鬼弓兵
144|沙鬼騎兵|assault|L|長|野|sz_shagui_rider:沙鬼騎兵
145|大蚖|giant|L|長|野|sz_dayuan:大蚖,sz_dayuan_elite:大蚖・菁英
146|蜃|spirit|L|長|野 水|sz_shen:蜃,sz_shen_elite:蜃・菁英
147|九黎戰士|grunt|M|人|野 山|sz_jiuli:九黎戰士
148|銅頭鐵額|armor|L|人|野 山|sz_tongtou:銅頭鐵額,sz_tongtou_elite:銅頭鐵額・菁英
149|飛廉|spirit|L|飛|野 山|sz_feilian:飛廉
150|鮫人|ranged|M|人|水 海|sz_jiaoren:鮫人
151|蛟|assault|L|長|水 海|sz_jiao:蛟
152|旋龜|armor|L|獸|水|sz_xuangui:旋龜
153|九鳳|spirit|L|飛|冥 天|sz_jiufeng:九鳳,sz_jiufeng_elite:九鳳・菁英
154|天吳|giant|L|獸|冥 水|sz_tianwu:天吳
155|燭陰（幼）|spirit|L|長|冥|sz_zhuyin:燭陰（幼）
156|帝江之影|spirit|L|飛|冥|sz_dijiang:帝江之影
157|青銅機關衛士|armor|L|人|城 山|sz_jiguan_guard:青銅機關衛士,sz_jiguan_guard_elite:青銅機關衛士・菁英,sz_jiguan_kogong:壺公寄身
158|泰坦眷屬・拳鬥|assault|L|人|冥|sz_titan_fist:泰坦眷屬・拳鬥,sz_titan_fist_elite:泰坦眷屬・拳鬥・菁英
159|泰坦眷屬・投石|ranged|L|人|冥|sz_titan_sling:泰坦眷屬・投石,sz_titan_sling_elite:泰坦眷屬・投石・菁英
160|泰坦眷屬・重盾|armor|L|人|冥|sz_titan_shield:泰坦眷屬・重盾,sz_titan_shield_elite:泰坦眷屬・重盾・菁英
161|深淵爬行者|assault|L|蟲|冥|sz_abyss_crawler:深淵爬行者
162|深淵觸鬚|giant|L|長|冥|sz_abyss_tendril:深淵觸鬚
163|欽原|assault|L|飛|森 山|sz_qinyuan:欽原
164|魑魅|assault|L|人|野 山|sz_chimei:魑魅
165|雨師妾|spirit|L|浮|野 水|sz_yushiqie:雨師妾
166|冰蠶|giant|L|蟲|雪|sz_bingcan:冰蠶
167|魍魎|swarm|M|人|水 墓|sz_wangliang:魍魎
168|水虎|assault|L|獸|水|sz_shuihu:水虎
169|巴蛇|giant|L|長|森 山|sz_bashe:巴蛇
170|山𤢖|assault|L|人|森 山|sz_shansao:山𤢖`;   /* r3.804.0：巴蛇、山𤢖正式圖 */   /* r3.772.0：神州補件第二輪（SZV2_02：欽原、魑魅、雨師妾、冰蠶、魍魎、水虎） */   /* r3.769.0：神州補件（Y157～Y162）：機關城衛士、泰坦眷屬三種、深淵爬行者／觸鬚；菁英與壺公寄身由戰鬥指定出場 */   /* r3.763.0：終章・神州大陸 山海經妖怪 SZ-1 通用 12 種（Y114～Y125）、SZ-2 天京山脈 4＋長白山 4（Y126～Y133）、SZ-3 神農架 4＋崑崙 4（Y134～Y141）、SZ-4 西北荒漠 5＋涿鹿 3（Y142～Y149）、SZ-5 醉仙湖 3＋妖界 4（Y150～Y156）；菁英外觀＝換色版（-2） */
  /* 已換新版圖的造型（第 1 批）：體型由圖上身高換算（中型 392px＝主角 1；小型 ×1.4 放大才看得清楚） */
  const ART = {}; for (let i = 1; i <= 100; i++) ART[i] = i <= 20 ? 1 : i <= 40 ? 2 : i <= 60 ? 3 : i <= 80 ? 4 : 5; ART[101] = 2; for (let i = 102; i <= 113; i++) ART[i] = 6; for (let i = 114; i <= 170; i++) ART[i] = 7;   /* 值＝第幾批換的新圖；r3.745.0：第 6 批＝龍篇 Y102～Y113 */
  const BODY = { 1: 392, 2: 392, 3: 205, 4: 205, 5: 392, 6: 205, 7: 392, 8: 392, 9: 392, 10: 392, 11: 356, 12: 318, 13: 392, 14: 205, 15: 330, 16: 393, 17: 294, 18: 392, 19: 555, 20: 392,
    21: 341, 22: 212, 23: 396, 24: 396, 25: 550, 26: 550, 27: 178, 28: 391, 29: 396, 30: 396, 31: 550, 32: 550, 33: 273, 34: 386, 35: 396, 36: 396, 37: 396, 38: 396, 39: 396, 40: 396, 101: 550,
    41: 394, 42: 394, 43: 394, 44: 394, 45: 394, 46: 394, 47: 322, 48: 393, 49: 414, 50: 551, 51: 459, 52: 394, 53: 394, 54: 551, 55: 394, 56: 551, 57: 394, 58: 394, 59: 394, 60: 394,
    61: 558, 62: 207, 63: 207, 64: 393, 65: 547, 66: 393, 67: 547, 68: 546, 69: 393, 70: 207, 71: 159, 72: 393, 73: 207, 74: 393, 75: 534, 76: 547, 77: 486, 78: 499, 79: 393, 80: 547,
    81: 398, 82: 398, 83: 212, 84: 550, 85: 398, 86: 206, 87: 384, 88: 550, 89: 550, 90: 212, 91: 212, 92: 382, 93: 533, 94: 386, 95: 398, 96: 550, 97: 550, 98: 398, 99: 550, 100: 398,
    102: 389, 103: 399, 104: 474, 105: 598, 106: 368, 107: 432, 108: 258, 109: 412, 110: 449, 111: 396, 112: 404, 113: 404,
    114: 784, 115: 706, 116: 627, 117: 784, 118: 862, 119: 862, 120: 706, 121: 627, 122: 862, 123: 784, 124: 706, 125: 706, 126: 784, 127: 784, 128: 627, 129: 862, 130: 862, 131: 706, 132: 627, 133: 706,
    134: 862, 135: 706, 136: 862, 137: 862, 138: 1019, 139: 1019, 140: 784, 141: 706, 142: 510, 143: 510, 144: 862, 145: 1098, 146: 941, 147: 510, 148: 784, 149: 784,
    150: 510, 151: 1019, 152: 862, 153: 1019, 154: 1019, 155: 941, 156: 784, 157: 627, 158: 784, 159: 784, 160: 784, 161: 470, 162: 784, 163: 627, 164: 627, 165: 706, 166: 784, 167: 510, 168: 627, 169: 1176, 170: 862 };   /* r3.769.0：Y157 衛士 1.6、泰坦眷屬 2.0、爬行者 1.2、觸鬚 2.0 */   /* r3.763.0：神州（body＝遊戲身高×392：交接圖下倍率 1.6～2.2） */   /* r3.745.0：龍篇（舞首含浮空、一本踏鞴大型畫布） */
  const YK = G.YK = { D: {}, I: {}, OVR: {}, show: false, ready: false, RN, FN };
  const org = n => (n >= 81 && n <= 100) || (n >= 158 && n <= 160) ? '歐美' : (n >= 75 && n <= 80) || (n >= 114 && n <= 199) ? '神州大陸' : '日本', bat = n => n <= 20 ? 1 : n <= 40 ? 2 : n <= 60 ? 3 : n <= 80 ? 4 : n <= 100 ? 5 : n === 101 ? 2 : n <= 113 ? 6 : n <= 199 ? 7 : 0;   /* Y101 輪入道：企劃外追加，跟第 2 批一起交；r3.832.0：Y158～Y160 泰坦眷屬＝希臘，歸南蠻 */
  for (const ln of T.trim().split('\n')) { const [no, n, role, sz, form, hab, ids] = ln.split('|'), num = /^\d+$/.test(no) ? +no : 0, code = num ? 'Y' + String(num).padStart(3, '0') : no;
    const d = YK.D[code] = { code, no: num, n, role, sz, form, hab: hab.split(' '), org: num ? org(num) : '日本', bt: bat(num), art: ART[num] || 0, body: BODY[num] || 0, ids: [] };
    ids.split(',').forEach((s, i) => { const [id, vn] = s.split(':'), c = i ? code + '-' + (i + 1) : code; d.ids.push(id); YK.I[id] = { id, code: c, n: vn || n, d, v: i }; }); }
  /* r3.763.0：神州菁英外觀（交接另畫，已含 1.3 倍與暗色氣場）：身高照交接、不進抽怪池（由戰鬥指定出場） */
  for (const [id, h] of [['sz_kaiming_elite', 3.38], ['sz_luwu_elite', 3.38], ['sz_dayuan_elite', 3.64], ['sz_shen_elite', 3.12], ['sz_tongtou_elite', 2.6], ['sz_jiufeng_elite', 3.38], ['sz_jiguan_guard_elite', 2.08], ['sz_jiguan_kogong', 1.6], ['sz_titan_fist_elite', 2.6], ['sz_titan_sling_elite', 2.6], ['sz_titan_shield_elite', 2.6]]) if (YK.I[id]) { YK.I[id].h = h; YK.I[id].ea = 1; }
  YK.I.shikigami_doll = { id: 'shikigami_doll', code: 'Y013-s', n: '小紙人', d: YK.D.Y013, v: 's', summon: 1, h: 0.55, role: 'swarm' };
  YK.I.tesso_doll = { id: 'tesso_doll', code: 'Y070-s', n: '小鼠', d: YK.D.Y070, v: 's', summon: 1, h: 0.45, role: 'swarm' };   /* r3.324.0：鐵鼠召喚 */
  /* 名字索引（造型名、換色名都能找） */
  const NM = {}; for (const c in YK.D) NM[YK.D[c].n] = YK.D[c]; for (const id in YK.I) NM[YK.I[id].n] = NM[YK.I[id].n] || YK.I[id].d;
  const ov = (i, k) => { const a = YK.OVR[i.id], b = YK.OVR[i.code], c = YK.OVR[i.d.code]; return (a && a[k] !== undefined) ? a[k] : (b && b[k] !== undefined) ? b[k] : (c && c[k] !== undefined) ? c[k] : undefined; };
  YK.of = id => YK.I[id] || null;
  YK.find = q => { if (!q) return null; q = String(q).trim(); const c = q.toUpperCase().replace(/-.*$/, ''); return YK.D[c] || YK.D['Y' + c.replace(/^Y/, '').padStart(3, '0')] || (YK.I[q] && YK.I[q].d) || NM[q] || null; };
  YK.code = id => (YK.I[id] && YK.I[id].code) || '';
  YK.name = id => (YK.I[id] && YK.I[id].n) || '';
  YK.role = id => { const i = YK.I[id]; if (!i) return null; return ov(i, 'role') || i.role || i.d.role; };
  YK.isNew = id => { const i = YK.I[id]; return !!(i && (i.d.art || i.summon) && G.ENEMY_IDX && G.ENEMY_IDX[id] && G.ENEMY_IDX[id].y2); };
  /* 身高（主角＝1）：只管新版圖；舊圖回傳 0 → 03 照舊表 */
  YK.ratio = id => { const i = YK.I[id]; if (!i) return 0; const h = ov(i, 'h'); if (h) return h; if (!YK.isNew(id)) return 0; if (i.h) return i.h; const d = i.d, vs = (G.ENEMY_IDX[id] && G.ENEMY_IDX[id].vs) || 1; return (d.sz === 'S' ? d.body / 392 * 1.4 : d.body / 392) * vs; };   /* vs＝換色版的顯示倍率（大海坊主 ×1.25） */
  YK.cls = id => { const i = YK.I[id]; if (!i || !YK.isNew(id)) return null; const sz = ov(i, 'sz') || i.d.sz; return sz === 'S' ? '小' : sz === 'L' ? '大' : '人'; };
  YK.skill = id => { const i = YK.I[id]; return i ? ov(i, 'sk') : undefined; };
  YK.pool = (o) => { o = o || {}; const out = []; for (const id in YK.I) { const i = YK.I[id], d = i.d; if (i.summon) continue;
      if (i.ea) continue; if (o.hab && !d.hab.includes(o.hab)) continue; if (o.role && (YK.role(id) !== o.role)) continue; if (o.sz && d.sz !== o.sz) continue; if (o.org && d.org !== o.org) continue; if (o.bt && d.bt !== o.bt) continue;
      if (o.art && !YK.isNew(id)) continue; if (o.has !== false && !(G.ENEMY_IDX && G.ENEMY_IDX[id])) continue; if (o.base && i.v) continue;
      if ((d.no > 101 || /_hk$/.test(id)) && !dragonOpen()) continue; if (d.no >= 114 && !szOpen()) continue; out.push(id); } return out; };   /* r3.763.0：神州山海經妖怪：終章開放（旗標 sz_open）前不進抽怪池 */   /* r3.745.0：龍篇新怪與行列精英：守護之龍劇情結束前不進一般抽怪池 */
  const szOpen = () => { const f = G.SAVE && G.SAVE.data && G.SAVE.data.flags; return !!(f && f.sz_open); };
  const dragonOpen = () => { const f = G.SAVE && G.SAVE.data && G.SAVE.data.flags; return !!(f && f.dr_done); };
  YK.where = id => { const D = G.D && G.D.scenes, out = []; if (!D) return out; for (const k in D) if ((D[k].foes || []).includes(id)) out.push(k); return out; };
  /* 定位：新版圖照企劃的定位（131 舊表、139 舊改分類之後才套，所以延後到地圖資料讀好） */
  function applyRole() { const F = G.FOES; if (!F || !F.CL) return false; for (const id in YK.I) { if (YK.isNew(id)) F.CL[id] = YK.role(id); const b = YK.I[id].d.ids[0]; if (F.EL && !F.EL[id] && F.EL[b]) F.EL[id] = F.EL[b]; } return true; }   /* 換色版沒寫屬性 → 跟本體 */
  YK.ready = true;
  (function h0() { if (!G.ENEMY_IDX || !G.FOES || !G.FOES.CL) return setTimeout(h0, 50); applyRole(); })();
  (function hk() { if (!G.WORLD || !G.WORLD.ready || !G.ENEMY_IDX || !G.FOES || !G.FOES.CL) return setTimeout(hk, 250); setTimeout(applyRole, 600); })();
  YK.applyRole = applyRole;
  /* 新增的換色版：本體出現的地圖也會出現（青狐火跟著狐火） */
  const ADDV = { kitsunebi: ['kitsunebi_ao'], nopperabo: ['nopperabo_f'] };
  /* r3.321.0：第 3 批新增的日本妖怪分配到第 2～8 章野外圖（章：代號） */
  const ADDC = { 2: ['nopperabo'], 3: ['mikoshi_nyudo'], 4: ['nopperabo'], 5: ['futakuchi_onna', 'tesso', 'sunakake_baba'], 6: ['gashadokuro', 'satori', 'yuki_doji'], 7: ['hone_onna', 'oboroguruma', 'kudagitsune'],
    8: ['domeki', 'gashadokuro', 'tsurube_otoshi', 'konaki_jiji'], 9: ['nure_onna', 'omukade'], 10: ['tenaga_ashinaga', 'oogama'], 11: ['aoandon'], 12: ['baku', 'kudagitsune'] };   /* r3.324.0：第 4 批日本妖怪（中國 Y075～Y080 沒有大陸地圖，先只進冒險模式抽怪池） */
  (function hv() { const D = G.D && G.D.scenes; if (!G.WORLD || !G.WORLD.ready || !D) return setTimeout(hv, 300); const meta = G.WORLD.meta || {};
    for (const id in D) for (const L of [D[id].foes, meta[id] && meta[id].foes]) { if (!L) continue; const m = /^W_R(\d\d)_/.exec(id), add = m && ADDC[+m[1]]; if (add && L.length) for (const v of add) if (G.ENEMY_IDX && G.ENEMY_IDX[v] && !L.includes(v)) L.push(v); for (const b in ADDV) if (L.includes(b)) for (const v of ADDV[b]) if (!L.includes(v)) L.push(v); } })();
  /* ---------- 顯示妖怪編號 ---------- */
  function tag(t, x, y) { const ctx = G.ctx; ctx.font = `700 10px ${G.FONT}`; const w = ctx.measureText(t).width + 8; ctx.fillStyle = 'rgba(10,12,16,.72)'; ctx.fillRect(x - w / 2, y - 7, w, 14); ctx.fillStyle = '#ffb49a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, x, y + 0.5); }
  function overlay() { if (!YK.show || G.mode !== 'play' || !G.SC.toScreen || !G.E) return; const ctx = G.ctx; ctx.save();
    for (const e of G.E) { if (!e || e.st === 'dead' || e.bb || e.boss) continue; const c = YK.code(e.type); if (!c) continue; const p = G.SC.toScreen(e.x, e.y - G.HERO_H * (e.ratio || 1) * G.SC.depth(e.y) - 14); tag(c + ' ' + YK.name(e.type), p.x, p.y); }
    ctx.restore(); }
  (function hd() { if (!G.UI || !G.UI.draw) return setTimeout(hd, 60); const d0 = G.UI.draw; G.UI.draw = function () { const r = d0.apply(this, arguments); try { overlay(); } catch (e) {} return r; }; })();
  /* ---------- 測試選單（掛在 202 的編號頁後面） ---------- */
  YK.page = function (k, u, btn) {
    if (k === 'tools') { u.grid([['顯示妖怪編號：' + (YK.show ? '開' : '關'), () => { YK.show = !YK.show; }, YK.show ? 'on' : 'test']], u.cols, ([n, f, kk], bx, by, bw) => btn(bx, by, bw, u.RH, n, f, kk)); return; }
    if (k === 'list') { const D = G.D.scenes[G.SC.id] || {}, here = (D.foes || []).filter(t => YK.I[t]);
      u.head('本圖妖怪');
      u.text(here.map(t => YK.code(t) + '＝' + YK.name(t)).join('、') || '無');
      u.head('妖怪總表（Y＝造型編號，-2 起＝換色／換武器；★＝已換新圖）');
      for (const r of Object.keys(RN)) { const L = Object.values(YK.D).filter(d => d.role === r && d.ids.some(id => G.ENEMY_IDX && G.ENEMY_IDX[id]));
        if (L.length) u.text(RN[r] + '：' + L.map(d => d.code + d.n + (d.art ? '★' : '')).join('、')); } } };
  (function hp() { const I = G.ID; if (!I || !I.page) return setTimeout(hp, 100); const p0 = I.page; I.page = function (k, u, btn) { const r = p0.apply(this, arguments); try { YK.page(k, u, btn); } catch (e) {} return r; }; })();
})();
