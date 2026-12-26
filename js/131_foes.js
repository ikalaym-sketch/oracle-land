/* ==========================================================================
 * 神諭之地 重製版 — 131_foes.js
 * Version : r3.853.0  (2026-12-26)　攻寨重新設計：白天／晚上、五波增援、士兵會被打與退回本陣、本陣旗、撞門車會壞；任務人物遇妖怪躲避與退後；任務點不再多補人；天下爭霸卡片文字小修
 * 舊版    : r3.848.0  (2026-12-26)　身法改 8 系 27 招、身法天賦 7 項重做、劍聖判定補上；第一章加 5 種小型怪與等級調整；33 段任務開場；修幻步三閃飛到地圖邊、招式衝出邊界、合戰大將不下令
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.838.0  (2026-12-24)　劇情模式特效全面換新：頭目 98、劍豪對決、龍篇、夥伴 8、一般妖怪改用天下爭霸同一套特效；裝備技 29 招照說明修正效果並換新特效；裝備技頁補說明、圖示、強度
 * 舊版    : r3.832.0  (2026-12-23)　戰鬥成長改制（裝備點數、會心、修練、武技係數）；白丸護衛改頭目減傷；困難以上舊章節敵人跟上主角等級；傷害數字重新設計；圖鑑補齊外傳與守護之龍；四套舊外觀換 400px
 * 舊版    : r3.829.0  (2026-12-23)　程式打包成四包；舊選單與舊戰鬥介面刪除；橫幅、提示框、名牌、地名、區域等級、招名、練習卡、下拉小窗改水墨；補回夥伴信物
 *           普攻每秒傷害依武器實測校正（WF）；修正一般妖怪近戰不經 hurtHero，詛咒／吸血詞綴沒作用
 * 舊版    : r3.104.2  (2026-11-26)　r3.104.2：護盾改用 132 護罩（半透明柔邊罩體＋氣流＋受擊漣漪，破盾碎裂飛散），不再換氣焰顏色
 * 舊版    : r3.104.1  (2026-11-26)　r3.104.1：詞綴改畫在畫面下方精英血條上面（圖示＋名稱，護盾顯示剩餘值與血條上緣藍線）；護盾改用氣焰藍色（素材），拿掉程式橢圓；
 *           修正護盾破掉後立刻再生（改成破盾後 10 秒）、致命一擊不先扣盾；破盾時碎冰片＋格擋素材
 * 舊版    : r3.104.0  (2026-11-26)
 * 變更    : r3.104.0 新增。平衡第 9 步：武器類型、傷害相剋、妖怪類型與屬性、精英詞綴、頭目分級與韌性條。
 *           ・武器：傷害類型（斬／突／打／射）＋破甲（防禦無視%）。打刀 0、野太刀 20、金棒 25、斧 15、薙刀 10、槍 15、鎖鎌 5、錫杖 0、和弓 0、鐵砲 40。
 *           ・妖怪 7 類（群聚／雜兵／突擊／重甲／遠程／術士靈體／巨體）：血、防、速度、擊退抗性不同；傷害類型相剋 ±25%（表 TY）。
 *             突擊類：距離 1.5～4 個身高時會衝刺（4 秒一次）。
 *           ・屬性：妖怪與頭目各有主屬性（火冰雷風聖冥或無）。元素勾玉的屬性傷害依相剋：火↔冰、雷↔風、聖↔冥 對立＝×1.5；同屬性＝×0.5（天命抗魔 10 級 ×0.6）。
 *           ・精英詞綴 9 種（迅捷／鐵壁／狂暴／護盾／分裂／吸血／詛咒／元素／召喚），數量依難度 0／0／1／2／3；天命破陣 10 級：詞綴效果 −30%。
 *             精英頭上顯示詞綴圖示（130_icons）。
 *           ・頭目 4 級：中頭目（mb_）、章節（血量總和 10→18 倍基準，第 1～12 章遞增）、副本（D_ 地圖）、隱藏（h_／t_）。
 *           ・韌性條（頭目血條下方金色細條）：命中扣韌性（打擊、鐵砲、野太刀較多；大招 ×1.5；天命斬妖 10 級 ×1.2）；歸零＝破韌倒地 2 秒＋破綻 2.5 秒，
 *             之後韌性上限 ×1.25；5 秒沒被打開始回復。破韌倒地不受控制縮短影響（122_bal e._ccRaw）。
 *           ・效能：類型／詞綴只在生成時決定一次；每格只處理有詞綴的精英（清單 AF）；韌性只在命中時計算。
 * 依賴    : 03_actors（spawnOni／oniStep／damageOni／hurtHero／DZ）、13_weapons（W.curId）、26_boss（start／enc）、73_diff（GDIFF）、
 *           122_bal（ccWrap e._ccRaw）、126_peak（PEAK.fl）、129_magatama（elK 呼叫端）、130_icons（ICO）。
 * ========================================================================== */
'use strict';
(function () {
  const H = G.H, SC = G.SC, HH = () => G.HERO_H, S = y => SC.depth(y), W = G.WPN, B = G.BOSS, rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
  const fate = id => (G.PEAK && G.PEAK.fl ? G.PEAK.fl(id) : 0), gi = () => (G.GDIFF && G.GDIFF.i ? G.GDIFF.i() : 1);
  /* ---------- 武器 ---------- */
  const WP = { katana: ['斬', 0], nodachi: ['斬', 20], kanabo: ['打', 25], ono: ['斬', 15], naginata: ['斬', 10], yari: ['突', 15], kusarigama: ['斬', 5], staff: ['打', 0], yumi: ['突', 0], teppo: ['射', 40] };
  /* r3.105.0：普攻每秒傷害校正（實測：打刀 90、野太刀 47、薙刀 76、槍 82、和弓 57、鐵砲 36；目標比例 100／108／96／99／95／108；校正後實測約 100／106／96／98／94／104） */
  const WF = {"nodachi": 1.215, "naginata": 1.087, "yari": 0.683, "yumi": 1.115, "teppo": 0.308, "katana": 1.017};
  /* r3.832.0：武技、奧義逐級校正（1～10 級） */
  const SKF = {"iai":[2.147,1.946,1.463,1.42,1.265,1.255,1.164,1.161,1.177,0.86],"issen":[1.866,1.803,1.699,1.66,1.684,1.658,1.333,1.366,1.387,1.193],"sakura":[1.546,1.483,1.154,1.162,0.787,0.793,0.805,0.812,0.829,0.772],"tsubame":[2.52,2.304,1.611,1.535,0.86,0.861,0.613,0.616,0.612,0.535],"sakuramai":[1.279,1.203,0.962,0.958,0.714,0.729,0.771,0.79,0.826,0.87],"skill_daisharin":[1.47,1.352,1.005,0.975,0.879,0.888,0.888,0.888,0.898,0.762],"skill_getsurin":[0.949,0.871,0.881,0.866,0.764,0.782,0.824,0.879,0.915,0.962],"skill_haousan":[1.417,1.352,1.332,1.361,1.097,1.132,1.099,1.117,1.155,1.197],"skill_zantetsu":[1.863,1.809,1.698,1.644,1.223,1.2,1.041,1.055,1.068,0.949],"ultimate_tenchi":[4.148,3.942,3.827,3.892,4.489,4.677,4.896,5.09,5.393,5.657],"skill_arashi":[2.339,2.125,2.909,2.838,1.472,1.452,1.285,1.292,1.306,1.3],"skill_chidori":[3.917,3.566,1.922,1.803,1.004,0.978,0.869,0.859,0.849,0.655],"skill_enbu":[1.873,1.756,1.568,1.507,1.546,1.623,1.478,1.503,1.701,1.381],"skill_senpu":[1.47,1.375,1.348,1.325,1.293,1.273,0.96,0.974,0.982,0.903],"ultimate_daikufu":[2.026,1.88,2.029,2.012,1.33,1.367,1.402,1.457,1.514,1.582],"skill_ryusei":[1.79,1.695,1.461,1.455,1.282,1.314,1.286,1.315,1.317,1.159],"skill_senso":[1.7,1.59,1.152,1.117,1.086,1.08,1.08,1.085,1.086,0.732],"skill_shoryu":[1.92,1.804,1.47,1.469,1.427,1.455,1.465,1.455,1.481,1.263],"skill_sorin":[3.522,3.316,3.152,3.092,3.063,3.181,2.212,2.277,2.325,2.161],"ultimate_ryuga":[2.095,2.063,1.889,1.924,1.746,1.799,1.899,1.981,2.058,2.195],"skill_bakuretsu":[1.909,1.738,1.63,1.631,1.103,1.094,1.103,1.105,1.116,0.941],"skill_sanrenya":[1.986,1.958,1.934,1.947,1.984,2.069,2.081,2.077,2.186,2.211],"skill_tenkyu":[1.144,0.945,0.713,0.719,0.664,0.683,0.658,0.701,0.684,0.711],"skill_tsuikon":[1.99,1.857,1.321,1.274,1.124,1.11,0.893,0.89,0.89,0.646],"ultimate_tenkyu":[0.543,0.521,0.46,0.457,0.447,0.439,0.463,0.449,0.511,0.49],"skill_horoku":[0.827,0.744,0.445,0.432,0.395,0.392,0.395,0.399,0.4,0.406],"skill_sandan":[1.946,1.76,1.007,0.922,0.671,0.655,0.66,0.67,0.675,0.681],"ultimate_hyakuren":[4.486,3.587,1.998,1.927,0.81,0.894,0.961,1.056,1.168,0.796]};
  /* 校正後的單體實測倍率（攻擊力的幾倍，1～10 級；召喚鐵炮隊＝30 秒合計、大筒＝10 秒合計），技能頁顯示用。改了武技或 SKF 要一起重量 */
  const SKW = {"iai":[5.2,5.6,7.2,7.9,8.8,10,11.4,12.2,13.3,15.4],"issen":[5.0,5.8,6.3,7.1,7.9,8.9,10.3,11.7,12.8,14.7],"sakura":[4.5,5.0,6.0,6.8,8.6,9.2,10.0,10.8,11.8,13.3],"tsubame":[6.0,6.4,7.9,8.4,10.8,11.6,13.7,14.8,15.8,17.9],"sakuramai":[11.2,13.3,17.6,20.3,28.1,31.2,37.6,39.9,45.9,55.6],"skill_daisharin":[5.3,5.8,7.7,8.6,9.4,10.6,11.4,12.4,13.6,16.1],"skill_getsurin":[5.3,5.7,6.8,7.9,8.7,10.0,11.4,13.2,14.7,16.1],"skill_haousan":[5.1,5.8,6.7,8.0,9.6,10.8,11.4,12.5,13.9,15.7],"skill_zantetsu":[5.0,5.7,6.3,7.1,8.6,9.3,11.0,12,13.1,14.9],"ultimate_tenchi":[12.7,14.9,17.6,20.7,31.8,35.8,41.9,45.6,52.1,57.6],"skill_arashi":[5.0,5.4,5.9,6.6,9.4,10.1,11.7,12.8,14.0,14.7],"skill_chidori":[5.9,6.5,8.1,8.8,10.9,11.5,13.1,14.1,15.2,17.6],"skill_enbu":[5.1,5.8,6.2,7.5,9.3,9.7,9.7,10.7,12.9,15.8],"skill_senpu":[5.0,5.7,6.5,7.4,8.0,8.8,10.9,12.0,12.8,15.2],"ultimate_daikufu":[10.9,12.8,16.1,18.7,27.9,31.6,35.5,40.0,44.8,50.0],"skill_ryusei":[5.1,5.7,6.8,7.8,8.8,9.8,10.6,11.9,12.6,15.1],"skill_senso":[6,6.7,8.3,9.2,10.0,11.0,11.9,13.1,14.1,17.9],"skill_shoryu":[4.6,5.3,6.4,7.3,8,9.0,9.8,10.5,11.8,14.3],"skill_sorin":[4.3,4.9,5.5,6.0,6.8,7.8,9.7,10.5,12.1,12.9],"ultimate_ryuga":[11.1,13.7,18.0,21.6,27.6,31.6,36.1,41.0,45.7,52.4],"skill_bakuretsu":[4.5,4.6,5.0,5.9,7.4,8.0,8.8,9.5,10.5,12.5],"skill_sanrenya":[4.1,4.9,5.7,6.4,7.5,8.4,9.4,10.2,11.5,12.2],"skill_tenkyu":[6.2,6.2,9.2,10.7,10.7,12.1,12.1,14.4,15.4,18.3],"skill_tsuikon":[4.6,5.2,6.3,6.9,7.9,8.5,10.1,10.9,11.7,14.2],"ultimate_tenkyu":[10.0,13.2,18.8,22.2,27.1,31.1,35.7,37.3,44.5,44.5],"skill_horoku":[4.4,4.7,6.5,7.2,8.4,9.2,10.1,11.0,11.8,12.9],"skill_rensha":[7.0,9.8,12.6,12.8,13.0,24.6,36.3,43.4,50.6,57.7],"skill_sandan":[4.4,4.8,6.5,6.9,8.9,9.8,10.6,11.4,13.0,13.7],"skill_sogeki":[8.0,10.0,12.0,14.5,17.0,19.0,21.0,24.0,27.0,30.0],"ultimate_hyakuren":[11.2,12.5,16.9,19.3,26.1,29.7,33.4,37.4,41.9,52.0]};
  function calOf(a) { if (!a) return 1; if (a.kind === 'atk') return WF[wid()] || 1; if (!a.sk || a.chainK != null || (a.mvx && a.mvx.hd)) return 1;
    const T = SKF[a.sk.id]; return T ? T[Math.max(0, Math.min(9, (W.lv(a.sk.id) || 1) - 1))] : 1; }
  const BRK = { '打': 1.5, '射': 1.3, '斬': 1, '突': 1 }, wid = () => (W && W.curId ? W.curId() : 'katana'), wp = () => WP[wid()] || WP.katana;
  /* ---------- 妖怪類型 ---------- */
  /* [名, 血, 防, 速, 擊退倍率] */
  /* [名稱, 生命, 防禦, 移速, 擊退, 攻擊, 出手間隔, 前搖]　r3.450.0：加攻擊／間隔／前搖三欄，移速微調（群聚快碎、重甲巨體慢重） */
  const CLS = { swarm: ['群聚', 0.6, 0.5, 1.15, 1.3, 0.6, 0.7, 0.8], grunt: ['雜兵', 1, 1, 1, 1, 1, 1, 1], assault: ['突擊', 0.9, 0.9, 1.15, 1, 1.1, 0.85, 0.9], armor: ['重甲', 1.3, 2, 0.85, 0.5, 1.2, 1.3, 1.25],
    ranged: ['遠程', 0.8, 0.8, 1, 1.1, 1.1, 1, 1], spirit: ['術士靈體', 0.9, 0.6, 0.95, 0.9, 1.2, 1.1, 1.1], giant: ['巨體', 1.6, 1.4, 0.8, 0.15, 1.8, 1.5, 1.4] };
  /* 傷害類型相剋（+＝對該類多 25%，−＝少 25%） */
  const TY = { swarm: { '斬': 1.25, '突': 0.75 }, grunt: {}, assault: { '突': 1.25, '打': 0.75 }, armor: { '打': 1.25, '射': 1.25, '斬': 0.75 },
    ranged: { '突': 1.25, '射': 1.25 }, spirit: { '斬': 0.75, '打': 0.75, '射': 0.75 }, giant: { '突': 1.25, '射': 1.25, '斬': 0.75 } };
  const LST = {
    swarm: 'chochin akachochin onichochin kitsunebi kogumo kodama gaki itsumade enemy_karasu karasugun shirokarasu skel ittan karakasa kinkasa bamboo kitsunebi_ao tesso tesso_doll imp slime banditanuki chadanuki baketanuki nozuchi shikigami_doll mandrake goblin',
    assault: 'ninja kunoichi toki doma_soldier akashinobi kageshinobi kagemusha enemy_raiju muraiju inugami hihi kasha nue wani tengu aotengu kintengu kengo bushi nekomata bandit_knife bandit_axe kumohei yamawaro hanba hellhound harpy werewolf lizardman griffin cockatrice kudagitsune oboroguruma omukade shikome tsurube_otoshi',
    armor: 'doma_shield_soldier doma_spear_soldier doma_general sohei taisho murataisho yaribushi yariron akazonae tetsuzo komaishi ushioni bandit_leader skelred kurooni aooni kioni midorioni shirooni yoioni dullahan gargoyle konaki_jiji onihei',
    ranged: 'bandit_archer ashiyumi ashigun doma_archer kageyumi skelgun yomigun sunakake_baba enemy_ningyo',
    spirit: 'onryo aoonryo chionryo doma_ritualist kurofu kuroonmyo onimiko kagemiko shikigami yukionna jorogumo hannya akahannya kijo amanojaku gensaku yokyubi fushiikazuchi hoikazuchi kuroikazuchi naruikazuchi oikazuchi sakuikazuchi tsuchiikazuchi wakaikazuchi yamauba isoonna fuhai rokuro ubume domeki futakuchi_onna hone_onna nopperabo nopperabo_f nure_onna satori baku yuki_doji banshee vampire gorgon aoandon',
    giant: 'umibozu oumibozu nurikabe wanyudo mizuchi kanakuma hoshikuma torakuma kumadoji gashadokuro mikoshi_nyudo oogama hundun qiongqi taotie taowu xingtian cyclops golem troll treant minotaur tenaga_ashinaga' };
  const ELS = { fire: 'akachochin onichochin kitsunebi yokyubi kasha akaoni akahannya akazonae wanyudo kijo', ice: 'aokappa akakappa isoonna umibozu oumibozu mizuchi wani enemy_ningyo yukionna aooni',
    thunder: 'enemy_raiju muraiju nue kioni fushiikazuchi hoikazuchi kuroikazuchi naruikazuchi oikazuchi sakuikazuchi tsuchiikazuchi wakaikazuchi', wind: 'tengu aotengu kintengu karasugun enemy_karasu shirokarasu itsumade ittan midorioni',
    holy: 'shirooni komaishi shikigami onimiko kodama', dark: 'onryo aoonryo chionryo gaki skel skelred skelgun yomigun shikome fuhai kurooni jorogumo kogumo kumohei kuroonmyo doma_ritualist kurofu gensaku kagemiko hannya yamauba rokuro amanojaku' };
  const CL = {}, EL = {}; for (const c in LST) for (const t of LST[c].split(' ')) CL[t] = c;
  (function gd() { if (!G.ENEMY_IDX) return setTimeout(gd, 300); for (const t in G.ENEMY_IDX) { const u = G.ENEMY_IDX[t]; if (u && u.gd && u.cls && !CL[t]) CL[t] = u.cls; } })();   /* r3.362.0：外傳北歐怪的類別 */ for (const k in ELS) for (const t of ELS[k].split(' ')) EL[t] = k;
  const BEL = { kama: 'wind', kappa: 'ice', kyubi: 'fire', raiju: 'thunder', oni: 'fire', orochi: 'dark', osakabe: 'dark', shuten: 'fire', tsuchigumo: 'dark', watatsumi: 'ice', izanami: 'dark', omagatsuhi: 'dark',
    ibaraki: 'fire', doma: 'dark', yoshitsune: 'wind', susanoo: 'thunder', seimei: 'holy', ezo: 'ice', gojo_benkei: '', takemikazuchi: 'thunder', owl: 'wind', yorimitsu: 'holy', enno: 'wind', katashiro: 'dark', chigaeshi: 'dark', komakin: 'holy', kinhannya: 'dark', akaorochi: 'fire' };
  const ELN = { fire: '火', ice: '冰', thunder: '雷', wind: '風', water: '水', holy: '聖', dark: '冥' }, OPP = { fire: 'ice', ice: 'fire', thunder: 'wind', wind: 'thunder', water: 'fire', holy: 'dark', dark: 'holy' };   /* r3.512.0：水屬性玉（剋火） */
  const aff = (k, el) => !el ? 1 : OPP[k] === el ? 1.5 : k === el ? (fate('antimagic') >= 10 ? 0.6 : 0.5) : 1;
  /* 元素勾玉：依身上各屬性勾玉顆數分配屬性傷害，再乘相剋（129 呼叫） */
  function elK(e, cnt) { let n = 0, s = 0; for (const k in ELN) { const c = (cnt && cnt[k]) || 0; n += c; s += c * aff(k, e && e.fel); } return n ? s / n : 1; }
  function initFoe(e) { if (!e || e._fc || e.bb || e.boss) return; const c = CLS[CL[e.type]] ? CL[e.type] : 'grunt', C = CLS[c]; e._fc = c; e.fel = EL[e.type] || '';
    if (C[1] !== 1) { e.hpMax = Math.max(1, Math.round(e.hpMax * C[1])); e.hp = Math.min(e.hpMax, Math.round(e.hp * C[1])); } e.def = (e.def || 0) * C[2]; e._csp = C[3]; e._kbk = C[4]; e.atk = Math.round((e.atk || 0) * C[5]); e._cit = C[6]; e._cwu = C[7];
    /* r3.477.0：個體差異——類型倍率附近隨機（平均不變）：生命 ±15%、攻擊 ±8%、移速 ±10%、出手間隔 ±12%、前搖 ±10%；精英範圍減半；生命高的體型略大（±5%） */
    const q = e.elite ? 0.5 : 1, v = a => 1 + (Math.random() * 2 - 1) * a * q, rh = v(0.15), ra = v(0.08), rs = v(0.10), ri = v(0.12), rw = v(0.10);
    e.hpMax = Math.max(1, Math.round(e.hpMax * rh)); e.hp = Math.min(e.hpMax, Math.round(e.hp * rh)); e.atk = Math.round((e.atk || 0) * ra); e._csp *= rs; e._cit *= ri; e._cwu *= rw; { const i = gi(); e._cwu *= [1.1, 1, 0.9, 0.8, 0.7][i] || 1; e._cit *= [1.2, 1, 0.85, 0.75, 0.65][i] || 1; }   /* r3.807.0：難度影響出手動作／間隔 */
    if (e.ratio) e.ratio *= 1 + (rh - 1) / 3; e._rv = [rh, ra, rs, ri, rw]; if (e.elite) e._rvh = 1; }
  /* r3.105.0：困難以上，自然出怪時提高遠程／突擊比例（只從本圖已載入的妖怪挑）：困難 10％、修羅 20％、無間 30％ */
  const MORE = [0, 0, 0.1, 0.2, 0.3];
  const sp0 = G.spawnOni; G.spawnOni = function (x, y, delay, lv, type) { if (!type && SC.def && Math.random() < (MORE[gi()] || 0)) { const L = (SC.def.foes || []).filter(t => (CL[t] === 'ranged' || CL[t] === 'assault') && G.enemyUnit(t)); if (L.length) arguments[4] = pick(L); }
    const e = sp0.apply(this, arguments); try { if (e && !e.train && !e.kz) initFoe(e); } catch (x) { console.warn('foe', x); } return e; };
  if (G.GDIFF && G.GDIFF.spOf) { const so0 = G.GDIFF.spOf; G.GDIFF.spOf = e => so0(e) * ((e && e._csp) || 1) * (e && e._dash > G.t ? 2.2 : 1); }
  /* ---------- 精英詞綴 ---------- */
  const AFX = { swift: '迅捷', iron: '鐵壁', berserk: '狂暴', shield: '護盾', split: '分裂', leech: '吸血', curse: '詛咒', element: '元素', summon: '召喚', blink: '瞬影', combo: '連擊', command: '統率', thorns: '荊棘', undying: '不屈', scorch: '焦土' }, AK = Object.keys(AFX);   /* r3.807.0：+6 種（瞬影／連擊／統率／荊棘／不屈／焦土） */
  const AIC = { blink: 'swift', combo: 'berserk', command: 'summon', thorns: 'curse', undying: 'leech', scorch: 'element' }, aic = k => 'ico_elite_' + (AIC[k] || k);   /* 新詞綴借現有圖示 */
  const NAF = [0, 1, 2, 2, 3],   /* r3.807.0：普通 1、困難 2（原 0／1） */ AF = [], FXE = { fire: 'fxp_ember_leaf', ice: 'fxp_ice_shard', thunder: 'fxp_rock_chip', wind: 'fxp_feather_jade', holy: 'fxp_talisman', dark: 'fxp_petal_spider' };
  const fk = () => (fate('breaker') >= 10 ? 0.7 : 1);
  function initAff(e, extra) { e._afi = 1; if (e._summ || e.bb || e.boss || e.kz) return; const n = Math.min(4, (NAF[gi()] || 0) + (extra || 0)); if (!n) return; /* r3.108.0：extra＝額外詞綴（封印精英） */ const L = AK.slice(), a = [];
    for (let i = 0; i < n && L.length; i++) a.push(L.splice(Math.floor(Math.random() * L.length), 1)[0]); e._af = a; const k = fk();
    if (a.includes('swift')) e._csp = (e._csp || 1) * (1 + 0.35 * k);
    if (a.includes('iron')) { e._dr = 0.25 * k; e._kbk = (e._kbk || 1) * 0.2; }
    if (a.includes('element') && !e.fel) e.fel = pick(Object.keys(ELN));
    e._nx = G.t + 240; e._shT = G.t + 60; AF.push(e); }   // 護盾等難度血量套完（1 秒後）再產生
  const has = (e, k) => e._af && e._af.includes(k);
  function near(e, r) { return Math.hypot(H.x - e.x, (H.y - e.y) * 1.6) < HH() * S(e.y) * r; }
  function affStep(e) { const k = fk(), t = G.t;
    if (has(e, 'berserk') && !e._bz && e.hp < e.hpMax * 0.5) { e._bz = 1; e.atk = Math.round(e.atk * (1 + 0.4 * k)); e._csp = (e._csp || 1) * (1 + 0.2 * k); pop(e, '狂暴', '#ff6a50'); }
    if (has(e, 'shield') && !(e._sh > 0) && t >= (e._shT || 0)) { e._sh = e._shM = Math.round(e.hpMax * 0.15 * k); e._shT = 1e12; e._shA = G.t; pop(e, '護盾', '#9fd8ff'); }   // r3.104.1：破盾後才開始算 10 秒
    if (has(e, 'leech') && e.hp < e.hpMax && t % 60 === 0) e.hp = Math.min(e.hpMax, e.hp + e.hpMax * 0.006 * k);
    if (has(e, 'combo')) { if (e._pst === 'atk' && e.st !== 'atk' && e.st !== 'dead') { if (!e._cmb) { e._cmb = 1; e.cd = 6; } else e._cmb = 0; } e._pst = e.st; }   /* 連擊：每次出手後馬上再補一下 */
    if (has(e, 'thorns')) { if (!e._thN) e._thN = t + 300; if (t >= e._thN && !(e._thA > t)) { e._thA = t + 30 + 120; e._thN = t + 480; e._thS = t + 30; pop(e, '荊棘', '#ff8a9a'); e.flash = 10; }
      if (e._thA > t && t >= (e._thS || 0) && t % 12 === 0 && G.ICO) G.ICO.burst({ x: e.x, y: e.y }, 'fxp_petal_spider', 2, { z: 0.4 }); }   /* 荊棘：預兆 0.5 秒後反傷 2 秒 */
    if (has(e, 'scorch')) { const P = e._scP = (e._scP || []).filter(q => t < q.e); if (e.st === 'walk' && t % 30 === 0 && P.length < 6) P.push({ x: e.x, y: e.y, e: t + 180 });
      for (const q of P) { if (t % 15 === 0 && G.ICO) G.ICO.burst({ x: q.x, y: q.y }, 'fxp_ember_leaf', 1, { z: 0.1 }); if (t % 30 === 0 && Math.hypot(H.x - q.x, (H.y - q.y) * 1.6) < HH() * S(q.y) * 0.45) G.hurtHero(e.atk * 0.25 * k, q.x); } }   /* 焦土：走過留火 3 秒 */
    if (has(e, 'command') && t % 60 === 0) { const r = HH() * S(e.y) * 4; for (const o of G.E) if (o !== e && !o.elite && !o.bb && !o.boss && !o.ally && o.st !== 'dead' && Math.hypot(o.x - e.x, o.y - e.y) < r) o._cmdT = t + 70; if (t % 120 === 0 && G.ICO) G.ICO.burst({ x: e.x, y: e.y }, 'fxp_talisman', 4, { z: 0.6 }); }
    if (has(e, 'blink') && (e._blT || 0) <= t && e.st !== 'atk' && !(e.stun > 0) && near(e, 6) && !near(e, 1.5)) { const k2 = HH() * S(H.y), bx = H.x - (H.face || 1) * k2 * 0.8;   /* 瞬影：閃到主角背後 */
      if (SC.walkable(bx, H.y)) { e._blT = t + Math.round(360 / k); if (G.ICO) G.ICO.burst({ x: e.x, y: e.y }, 'fxp_petal_spider', 6, { z: 0.5 }); e.x = bx; e.y = H.y; e.face = H.face || 1; e.cd = 0; e.flash = 10; pop(e, '瞬影', '#c8a0ff'); } }
    if (t < e._nx) return; e._nx = t + 60;
    if (has(e, 'element') && (e._elT || 0) <= t && near(e, 2.2)) { e._elT = t + 420; G.hurtHero(e.atk * 0.9 * k, e.x); if (G.ICO) G.ICO.burst({ x: e.x, y: e.y }, FXE[e.fel] || 'fxp_rock_chip', 6, { z: 0.3 }); pop(e, ELN[e.fel] + '爆', '#ffd08a'); }
    if (has(e, 'summon') && (e._smT || 0) <= t) { e._smT = t + 720; const mine = G.E.filter(o => o._own === e && o.st !== 'dead' && o.hp > 0).length, n = Math.min(Math.round(2 * k), 4 - mine);
      const L = (SC.def.foes || []).filter(q => (CL[q] === 'swarm' || CL[q] === 'grunt') && G.enemyUnit(q)); const ty = L.length ? pick(L) : e.type;
      for (let i = 0; i < n; i++) { const x = e.x + rnd(-1, 1) * HH(), y = e.y + rnd(-0.4, 0.4) * HH(), p = SC.walkable(x, y) ? [x, y] : [e.x, e.y]; const o = G.spawnOni(p[0], p[1], 10, Math.max(1, (e.lv || 1) - 1), ty); if (o) { o._summ = 1; o._own = e; } }
      if (n > 0) pop(e, '召喚', '#d0a0ff'); } }
  const pop = (e, v, col) => G.NUMS.push({ x: e.x, y: e.y - HH() * S(e.y) * (e.ratio || 1) - 18, v, t: 0, col });
  /* 突擊類衝刺 */
  function dash(e) { if (e._fc !== 'assault' || e.st === 'atk' || (e._dashT || 0) > G.t) return; const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.6) / (HH() * S(e.y));
    if (d > 1.5 && d < 4) { e._dash = G.t + 30; e._dashT = G.t + 240; } }
  const os0 = G.oniStep; G.oniStep = function (e) { if (e && e._cmdT > G.t && e.cd > 0) e.cd -= 0.2;   /* r3.807.0：統率範圍內出手間隔 −20%（多扣 0.2 格） */ if (e && !e.bb && !e.boss) { if (!e._fc && !e.kz && !e.train) initFoe(e); if (e.elite && e._rv && !e._rvh) { e._rvh = 1; const R = e._rv, h = x => (1 + (x - 1) / 2) / x; e.hpMax = Math.max(1, Math.round(e.hpMax * h(R[0]))); e.hp = Math.min(e.hpMax, Math.round(e.hp * h(R[0]))); e.atk = Math.round(e.atk * h(R[1])); e._csp *= h(R[2]); e._cit *= h(R[3]); e._cwu *= h(R[4]); }   /* r3.477.0：精英（出生後才標記）個體差異減半 */ if (e.elite && !e._afi) initAff(e); if (e._fc === 'assault' && G.t % 15 === 0) dash(e);
      if (e._fc === 'ranged' && !e.kz && ranged(e)) return; }
    const hp0 = H.hp, r = os0.apply(this, arguments); if (e && H.hp < hp0 && (e._af || G.t < curseT)) heroHit(e, hp0 - H.hp, true); return r; };
  /* ---------- r3.105.0：遠程妖怪——保持距離、射箭（6 個身高內接手，太近會後退） ---------- */
  const TK = 1000 / 60;
  const onScr = e => { if (!SC.toScreen) return true; const p = SC.toScreen(e.x, e.y); return p.x > 10 && p.x < G.LW - 10 && p.y > 10 && p.y < G.LH - 4; };   /* r3.719.0：畫面外只走近、不開火 */
  G.FOES_ONSCR = onScr;
  function ranged(e) { if (e.st === 'dead' || e.st === 'hurt' || e.delay > 0 || e.stun > 0 || H.hp <= 0) return false; const T = e.cmp && G.PARTY ? G.PARTY.targetOf(e) : H;   /* 攻寨：射最近的人（士兵、夥伴、主角） */ if (T === H && e.st !== 'atk' && G.QLURE && G.PARTY && G.QLURE(e) && G.PARTY.targetOf(e) !== H) return false;   /* r3.812.0：目標是終章盟友／任務保護對象 → 交回一般行動（走過去打），不再朝主角放箭 */ const s = S(e.y), k = HH() * s, dx = T.x - e.x, dy = T.y - e.y, d = Math.hypot(dx, dy * 1.6) / k;
    if (d > 4.5 * (e._rgk || 1) && e.st !== 'atk') return false;   /* r3.719.0：射程 6 → 4.5 身高（手機畫面寬約 6 身高，原本畫面外就開火） */
    e.t++; if (e.flash > 0) e.flash--; if (e.kb) { const nx = e.x + e.kb; if (SC.walkable(nx, e.y)) e.x = nx; e.kb *= 0.8; if (Math.abs(e.kb) < 0.2) e.kb = 0; } if (G.enemyDebStep) G.enemyDebStep(e);
    if (e.st === 'atk') { if (e.t * TK >= e.atkMs) { e.st = 'walk'; e.t = 0; } return true; }
    if (Math.abs(dx) > 4) e.face = Math.sign(dx); const sp = (e._csp || 1) /* r3.295.0 緩速改由 197_slow 整體放慢 */;
    if (d < 2.4 * (e._rgk || 1)) { const nx = e.x - Math.sign(dx || 1) * 1.0 * sp; if (SC.walkable(nx, e.y)) e.x = nx; } else if (Math.abs(dy) > 10) { const ny = e.y + Math.sign(dy) * 0.5 * sp; if (SC.walkable(e.x, ny)) e.y = ny; }
    if (G.t >= (e._fireT || 0) && d > 1.2 * (e._rgk || 1) && (T !== H || onScr(e)) && (!G.SLOT || G.SLOT.ok(e, T, true))) { e._fireT = G.t + 100 + Math.random() * 60;   /* r3.564：遠程間隔 150～240 → 100～160 格 */ e.st = 'atk'; e.t = 0; e.atkHit = true; e.atkMs = 900; e.atkMs = 1200; const tx = T.x, ty = T.y, sq = G.shotXY && G.shotXY(e.type, e.x, e.y, e.face, e.ratio); G.STORY.later(sq ? Math.round(sq[3] * e.atkMs / TK) : 38, () => {   /* r3.214.0：遠程單發從舉弓到放箭 0.43 → 0.63 秒 */ if (e.st !== 'dead' && e.hp > 0) shoot(e, tx, ty, T); }); }
    return true; }
  function shoot(e, tx, ty, T) { const VX = G.VX; if (!VX || !VX.custom) return; let s = S(e.y), k = HH() * s, gun = /gun/.test(e.type), z = 0.55 * k, ang = Math.atan2(ty - e.y, tx - e.x), sp = (gun ? 9 : 6) * Math.max(0.6, s), atk = e.atk * (gun ? 1 : 0.8);
    let x = e.x + e.face * 0.3 * k, y = e.y, dist = 0; const sq = G.shotXY && G.shotXY(e.type, e.x, e.y, e.face, e.ratio); if (sq) { x = sq[0]; z = sq[2]; }   /* r3.298.1：從放箭點／槍口射出 */
    const P = { x, y, z, dead: 0, gun }; const EP = G.EPROJ = (G.EPROJ || []).filter(p => !p.dead); EP.push(P);   /* r3.719.0：敵方飛行道具登記（疾駆打散用）；P.dead＝1 就消失 */
    const va = Math.atan2(Math.sin(ang) * 0.6, Math.cos(ang));   /* r3.252.0：畫的角度＝實際飛行方向（上下位移有壓 0.6，原本用沒壓的角度，看起來斜得怪） */
    VX.custom((q, c) => { if (!gun && G.AFX) { const lf = Math.cos(va) < 0; const ag = lf ? Math.PI - va : va; G.AFX.fr('b_mb_ise', 'ise_yoshimori_arrow_trail', 1 + Math.floor(G.t / 4) % 2, x - Math.cos(va) * k * 0.42, y - z - Math.sin(va) * k * 0.42, { size: k * 0.85, by: 'w', ang: ag, flip: lf, a: 0.75 });   /* r3.200.0：箭後面拖一道手繪的光痕、箭放大，飛行中看得清楚 */ if (G.AFX.fr('fx_common', 'projectile_arrow_a', Math.floor(G.t / 4) % 4, x, y - z, { size: k * 0.5, by: 'w', ang: ag, flip: lf })) return; }   /* r3.252.0：箭長約半個身高（原本 1.2 個身高太大） */   /* r3.199.0：遠程敵人的箭＝手繪箭矢 */ c.save(); c.translate(x, y - z); c.rotate(va); if (VX.arrow2) VX.arrow2(c, k * (gun ? 0.3 : 0.5), '', false); c.restore(); }, 200, 'o',
      { step: q => { if (P.dead) { q.t = q.life; return; } x += Math.cos(ang) * sp; y += Math.sin(ang) * sp * 0.6; dist += sp; P.x = x; P.y = y; P.z = z; if (q.t + 1 >= q.life) P.dead = 1; if (Math.abs(H.x - x) < 0.25 * k && Math.abs(H.y - y) < 18) { const hp0 = H.hp; G.PRJ = 1; try { G.hurtHero(atk, e.x); } finally { G.PRJ = 0; } if (e._af && H.hp < hp0) heroHit(e, hp0 - H.hp, true); q.t = q.life; P.dead = 1; } else if (T && T !== H && T.hp > 0 && Math.abs(T.x - x) < 0.28 * k && Math.abs(T.y - y) < 20) { G.PARTY.hurt(T, atk, e.x, e); q.t = q.life; P.dead = 1; } else if (dist > 9 * k) { q.t = q.life; P.dead = 1; } } }); }
  /* 每格：只跑有詞綴的精英 */
  (function hk() { if (!G.heroStep) return setTimeout(hk, 50); const hs0 = G.heroStep; G.heroStep = function () { const r = hs0.apply(this, arguments);
      for (let i = AF.length - 1; i >= 0; i--) { const e = AF[i]; if (e.st === 'dead' || !(e.hp > 0) || !G.E.includes(e)) { AF.splice(i, 1); continue; } try { affStep(e); } catch (x) { AF.splice(i, 1); } } return r; }; })();
  /* 分裂 */
  const R = G.RPG; const k0 = R.onKill; R.onKill = function (e) { const r = k0.apply(this, arguments); try { if (e && has(e, 'split') && !e._sp2) { e._sp2 = 1; for (let i = 0; i < 2; i++) { const o = G.spawnOni(e.x + (i ? 1 : -1) * HH() * 0.5, e.y, 6, e.lv || 1, e.type);
        if (o) { o._summ = 1; o.hpMax = o.hp = Math.max(1, Math.round(o.hpMax * 0.35 * fk())); o.ratio = (o.ratio || 1) * 0.8; } } pop(e, '分裂', '#ffd08a'); } } catch (x) {} return r; };
  /* 吸血／詛咒：受擊時找最近、正在出手的詞綴精英 */
  /* 吸血／詛咒：一般妖怪的近戰直接扣血（不經 hurtHero），所以在 oniStep 量血量差；頭目／其他經 hurtHero 的找最近、正在出手的詞綴精英 */
  let curseT = 0;
  function heroHit(src, dealt, direct) { if (!(dealt > 0)) return;
    if (direct && G.t < curseT) H.hp = Math.max(1, H.hp - Math.round(dealt * 0.15 * fk()));
    if (has(src, 'leech')) src.hp = Math.min(src.hpMax, src.hp + Math.max(dealt, src.hpMax * 0.02) * fk());
    if (has(src, 'curse')) { if (G.t >= curseT) G.UI.toast('受到詛咒：5 秒內受到的傷害提高'); curseT = G.t + 300; G.HDEB && G.HDEB.set('curse', 300); } }
  const hh0 = G.hurtHero; G.hurtHero = function (atk, srcX) { let src = null, bd = 1e9;
    if (AF.length) for (const e of AF) { if (e.st !== 'atk') continue; const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.6); if (d < bd && d < HH() * S(e.y) * 2.6) { bd = d; src = e; } }
    if (G.t < curseT) atk *= 1 + 0.15 * fk(); const hp0 = H.hp, r = hh0.call(this, atk, srcX), dealt = Math.max(0, hp0 - H.hp);
    if (src && dealt > 0 && src._fc !== 'ranged') heroHit(src, dealt, false); return r; };
  /* ---------- 頭目分級、韌性 ---------- */
  const TIER = ['中頭目', '章節頭目', '副本頭目', '隱藏頭目'];
  const bid = id => String(id || '').replace(/^(h_|t_|mb_)/, '');
  function tierOf(id, D) { if (/^mb_/.test(id)) return 0; if (/^(h_|t_)/.test(id)) return 3; if (D && D.map && /^D_/.test(D.map[0] || '')) return 2; return 1; }
  function chOf(id, D) { if (id === 'kama') return 1; if (id === 'gojo_benkei') return 7; const m = D && D.map && /R(\d\d)/.exec(D.map[0] || ''); return m ? Math.max(1, Math.min(12, +m[1])) : 0; }
  if (B && B.start) { const bs0 = B.start; B.start = function (id, o) { const enc = bs0.apply(this, arguments); try { if (!enc || !enc.units) return enc; const D = enc.D || {}, t = tierOf(id, D), c = chOf(id, D), n = enc.units.length;
        enc.tier = t; enc.ch = c; enc.fel = BEL[bid(id)] !== undefined ? BEL[bid(id)] : '';
        if (t === 1 && c && D.hpK) { const f = Math.max(0.75, Math.min(1.5, (10 + (c - 1) * 8 / 11) / (n * D.hpK))); for (const e of enc.units) { e.hpMax = Math.round(e.hpMax * f); e.hp = Math.round(e.hp * f); } }
        const tg = [80, 100 + 10 * c, 200, 260][t]; for (const e of enc.units) { e.fel = enc.fel; e._tgm = Math.round(tg / Math.sqrt(n)); e._tg = e._tgm; e._tgHit = 0; } } catch (x) { console.warn('boss tier', x); } return enc; }; }
  function tough(e, mult, big, pa) { if (!(e._tgm > 0) || e.st === 'dead' || G.t < (e._brkT || 0)) return; const d = 6 * Math.min(4, Math.max(0.3, mult || 1)) * (pa ? 0.5 : (BRK[wp()[0]] || 1) * (wid() === 'nodachi' ? 1.3 : 1)) * (big ? 1.5 : 1) * (fate('slayer') >= 10 ? 1.2 : 1);
    e._tg -= d; e._tgHit = G.t; if (e._tg > 0) return; e._tgm = Math.round(e._tgm * 1.25); e._tg = e._tgm; e._brkT = G.t + 240; e._ccRaw = 1; const oT = [240, 210, 180, 150, 120][Math.max(0, Math.min(4, G.GDIFF && G.GDIFF.i ? G.GDIFF.i() : 1))]; e.open = Math.max(e.open || 0, oT); e._openEnd = G.t + oT;   /* r3.803.0：破韌不再讓頭目硬直（霸體），只留破綻；破綻秒數依難度 4／3.5／3／2.5／2 秒，照時間結束 */
    /* r3.636.0：破韌倒地 → 破防：硬直 0.5 秒；4 秒內防禦 −50%、受到傷害 +30%（r3.636.1：原本歸零太強）（頭目沒有倒地動作，原本的「倒地」名不副實） */
    e.db = e.db || {}; e.db.def = Math.max(e.db.def || 0, 50); e.db.defT = Math.max(e.db.defT || 0, 240); e.db.vuln = Math.max(e.db.vuln || 0, 30); e.db.vulnT = Math.max(e.db.vulnT || 0, 240); e._pfT = G.t + 240;
    G.UI.banner('破防！', (e.name || '頭目') + ' 防禦崩潰 4 秒'); SC.shake = Math.max(SC.shake || 0, 8); if (G.STFX2 && G.STFX2.armorPop && G.STFX_V2) G.STFX2.armorPop(e, true); else if (G.ICO) G.ICO.burst({ x: e.x, y: e.y }, 'fxp_rock_chip', 8, { z: 0.2, k: 1.3 }); }
  /* 韌性回復：5 秒沒被打，每秒回 4% */
  (function hk2() { if (!G.heroStep) return setTimeout(hk2, 50); const hs0 = G.heroStep; G.heroStep = function () { const r = hs0.apply(this, arguments);
      if (G.t % 30 === 0 && B && B.enc && !B.enc.done) for (const e of B.enc.units) if (e._tgm > 0 && e._tg < e._tgm && G.t - (e._tgHit || 0) > 300) e._tg = Math.min(e._tgm, e._tg + e._tgm * 0.02); return r; }; })();
  /* ---------- 傷害：相剋、破甲、鐵壁、護盾、韌性、擊退抗性 ---------- */
  const dm0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { if (e && e._cmdT > G.t && !e.elite) mult *= 0.85;   /* r3.807.0：統率範圍內受傷 −15% */
    if (e && e._af && e.st !== 'dead' && (has(e, 'undying') && !e._und || (has(e, 'thorns') && e._thA > G.t && G.t >= (e._thS || 0)))) { const BUF = e.hpMax * 1000, h0 = e.hp; e.hp += BUF; let r;   /* 不屈／荊棘：先墊血量算出實際傷害 */
      try { r = dmIn.call(this, e, mult, big, fc, opt); } finally { const dealt = Math.max(0, h0 + BUF - e.hp); e.hp = h0 - dealt;
        if (e.st === 'dead' && e.hp > 0) e.st = 'walk';
        if (has(e, 'thorns') && e._thA > G.t && G.t >= (e._thS || 0) && dealt > 0 && !(opt && (opt.party || opt.mg))) G.hurtHero(dealt * 0.3 * fk(), e.x);
        if (e.hp <= 0 && has(e, 'undying') && !e._und) { e._und = 1; e.hp = Math.round(e.hpMax * 0.3); e.st = 'walk'; e.t = 0; e.flash = 14; pop(e, '不屈', '#ffe08a'); if (G.ICO) G.ICO.burst({ x: e.x, y: e.y }, 'fxp_talisman', 8, { z: 0.6 }); }
        else if (e.hp <= 0 && e.st !== 'dead') { e.hp = 0; e.st = 'dead'; e.t = 0; G.RPG.onKill(e); G.STORY.onKill(e); } }
      return r; }
    return dmIn.call(this, e, mult, big, fc, opt); };
  function dmIn(e, mult, big, fc, opt) { if (!e || e.st === 'dead' || (opt && (opt.party || opt.mg)) || G._bleedTick) { const r = dm0.apply(this, arguments); if (e && opt && opt.party && (e.bb || e.boss)) tough(e, mult, big, 1); return r; }
    /* r3.105.0：普攻乘 WF 每秒傷害校正；r3.832.0：武技、奧義乘 SKF 逐級校正。只乘「招式本身的命中」，觸發特效、召喚物不乘 */
    const [ty, pen] = wp(); const ck = G.HITN ? calOf(G.HITA) : 1; if (G.HITN) G._calk = ck; G.HITN = 0; let m = mult * ck; const c = e._fc || (e.bb || e.boss ? (e.size >= 1.4 ? 'giant' : '') : ''); const tm = (c && TY[c] && TY[c][ty]) || 1; m *= tm; if (e._dr) m *= 1 - e._dr;
    if (pen) opt = Object.assign({}, opt || {}, { ign: Math.max((opt && opt.ign) || 0, Math.min(60, ((opt && opt.ign) || 0) + pen)) });   /* 招式本身就無視護甲（瓶割 100%）時不能反而被壓回 60 */
    /* r3.104.1：護盾先吃傷害（暫時把護盾加到血量上再算，致命一擊也會先被盾擋） */
    const sh = e._sh > 0 ? e._sh : 0, hp0 = e.hp; if (sh) e.hp += sh; const r = dm0.call(this, e, m, big, fc, opt);
    if (sh) { e._shHit = { t: G.t, side: Math.sign(H.x - e.x) || 1 }; if (e.hp > hp0) { e._sh = e.hp - hp0; e.hp = hp0; } else shBreak(e); }
    if (e._kbk !== undefined && e.kb) e.kb *= e._kbk;
    if (e.bb || e.boss) tough(e, mult, big);
    return r; };
  /* 破盾：恢復原本氣焰顏色、碎冰片＋格擋素材、10 秒後再生 */
  /* 護罩尺寸：包住整個身體 */
  const dim = e => { const h = HH() * (e.ratio || 1) * S(e.y) * 1.05; return [h * 0.5, h * 0.62, e.y - (e.lift || 0) - h * 0.5]; };
  function shBreak(e) { e._sh = 0; e._shT = G.t + 600; pop(e, '破盾', '#9fd8ff'); const [rx, ry, cy] = dim(e); if (G.SHFX) G.SHFX.shatter(e.x, cy, rx, ry, '120,190,255'); SC.shake = Math.max(SC.shake || 0, 3); }
  /* 精英護罩（132_shieldfx）：畫在身體上面 */
  const dO = G.drawOni; G.drawOni = function (e) { const r = dO.apply(this, arguments); if (e && e._sh > 0 && e.st !== 'dead' && G.SHFX) { const [rx, ry, cy] = dim(e), a = Math.min(1, (G.t - (e._shA || 0)) / 14), h = e._shHit;
      G.SHFX.dome(G.ctx, e.x, cy, rx, ry, '110,185,255', '200,235,255', G.t + (e._pid || 0) * 37, a, h ? { age: G.t - h.t, side: h.side } : null); } return r; };
  /* ---------- 繪製：精英詞綴（下方血條上面）；頭目韌性條 ---------- */
  const ui0 = G.UI.draw.bind(G.UI); G.UI.draw = function () { ui0(); const enc = B && B.enc; if (!enc || enc.done || G.mode !== 'play' || !enc.units) return; const c = G.ctx;
    const BC = G.UI.BCARD; if (!BC) return; const n = enc.units.length, one = BC.n === 1 && n === 1;   /* r3.762.0：跟著頭目卡：韌性條在各自血條正下方、屬性圖示在名字左邊 */
    enc.units.forEach((e, i) => { if (!(e._tgm > 0) || e.st === 'dead') return; const sx = one ? BC.x + 10 : BC.sx(i), sw = one ? BC.w - 20 : BC.sw, y = BC.barY + BC.barH + 1; c.fillStyle = 'rgba(255,240,208,.14)'; c.fillRect(sx + 3, y + 1, sw - 6, 2); c.fillStyle = G.t < (e._brkT || 0) ? '#FFF0D0' : '#E8BB60'; c.fillRect(sx + 3, y + 1, (sw - 6) * Math.max(0, e._tg) / e._tgm, 2); });
    if (enc.fel && G.ICO) G.ICO.drawC('ico_el_' + enc.fel, BC.icon[0], BC.icon[1], 15); };   /* r3.296.0：不顯示頭目分級文字，只留屬性圖示 */
  G.FOES = { skw: (id, lv) => (SKW[id] ? SKW[id][Math.max(0, Math.min(9, (lv || 1) - 1))] : null), aic, WP, CLS, TY, CL, EL, AFX, AF, TIER, ELN, aff, elK, initFoe, initAff, tierOf, classOf: t => CL[t] || 'grunt' };
})();
