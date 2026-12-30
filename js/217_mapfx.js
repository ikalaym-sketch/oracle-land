/* ==========================================================================
 * 檔案    : js/217_mapfx.js
 * 版本    : r3.872.0  (2026-12-30)　水面不再出現白斑、樹葉和草隨風擺動；蒼真六把武器去背全部重修；景綱換新圖
 * 舊版    : r3.871.0  (2026-12-30)　全地圖日夜補齊、水草布會動、夜燈、自己畫的人物補影子、52 位居民新圖
 * 舊版    : r3.870.0  (2026-12-30)　日夜輪替 20 分鐘一輪；人物邊緣光與腳底陰影；雲影與陽光光束；對話時名牌收起、旁人稍暗；秘傳的月亮太陽不再灰掉、換手繪滿月；室內不起霧
 * 舊版    : r3.869.0  (2026-12-30)　打烊的店收掉名牌；屋前燈光不再忽然變暗；一個人一道影子、光從背景照過來；說話與大招換焦點；霧有前後
 * 舊版    : r3.868.0  (2026-12-30)　晚上：真的燈光與影子、招式照亮四周；休息切換白天晚上、店家打烊、三個夜攤；立體模型感預設開啟
 * 舊版    : r3.866.0  (2026-12-29)　五段一直跑的地圖（第7章追長壁姬、第10章逃往神社、外傳黑松林、終章地宮崩塌、龍的體內）、14張分層地圖縮圖修正
 * 說明    : 1. 表 TAB：場景 id → '粒子|霧帶|色調|光|地面|選項'（逐張看圖分類；新地圖沒列到就照 215 的章節預設）。
 *              選項：w 地面濕（腳步、打擊改水花）、W 強風（陣風多、常態往左吹）、f 遠雷閃光、h 主角身邊補光（暗圖）。
 *           2. 粒子：接到 215 的 setup（AX.pick），另加「花瓣」一種（櫻色，借落葉動態）。
 *           3. 色調：14 種（暖、黃昏、夜、洞窟、黃泉、暴風、陰天、雪、高空、沼澤、紫霧、室內、冷、黎明），淡淡疊色＋暗角。
 *           4. 光：日光（左上暖光暈）、光束（斜射光柱，慢慢晃）、樹影光斑（地面亮斑，跟著鏡頭）、主角補光、遠雷閃光（6～14 秒一次，亮度壓低）。
 *           5. 地面：走路揚起對應顏色的塵（土、石、沙、雪、木、泥），濕地／水面改水圈；打中敵人時腳下也揚塵或濺水。
 *           6. 跟著設定頁「天候效果」：關＝全部不畫；數量乘畫質。
 * 依賴    : 215_ambient（AMBX：pick、E、glow、sprites）、02_scene（SC.end、toScreen、depth、view）、03_actors（damageOni）
 * ========================================================================== */
(function () {
  'use strict';
  const SC = G.SC, AX = G.AMBX, rnd = (a, b) => a + Math.random() * (b - a), pick = L => L[(Math.random() * L.length) | 0];
  if (!AX) return;
  const lvl = () => { const D = G.SAVE && G.SAVE.data; const v = D && D.amb !== undefined ? D.amb : 2; return [0, 0.5, 1, 1.5][v] || 0; };
  /* ---------- 1. 逐張地圖表（199 個場景 id；同一張底圖的場景設定相同；編號 M001～M164 依底圖，見專案文件 MAP_FX_TABLE_v2） ---------- */
  const TAB = {
    /* 外傳、龍篇、終章、雪見、道場庭院（r3.871.0 補登記：原本沒寫＝不會有早晚）。古木內部、寶庫、奧丁大廳、道場是明亮的屋內，妖界外圍、迷霧谷是另一個世界，不分早晚，不寫 */
    E01:'leaf,mote|0.1|day|sun|sand|', E02:'leaf,mote|0.1|day|sun|stone|', E03:'leaf,wisp|0.2|night|none|dirt|h', E04:'mote,fly|0.28|night|none|dirt|h', E05:'mote|0.18|night|none|stone|h', E06:'mote|0.05|interior|none|stone|h',
    O01:'leaf,mote|0.1|dusk|sun|stone|', O02:'leaf,dust|0.18|overcast|none|stone|', O03:'ash,ember|0.18|dusk|none|dirt|', O04:'mote|0.05|sky|sun|stone|', O05:'dust,mote|0.05|sky|sun|sand|', G15:'spray,mote|0.25|storm|none|stone|W',
    G16:'wisp,ash|0.28|under|none|stone|h', HK_H02:'ash,mote|0.18|dusk|none|dirt|W', HK_H03:'ash,mote|0.18|dusk|none|dirt|W', HK_H04:'ash,mote|0.18|dusk|none|dirt|W', HK_H05:'ash,mote|0.18|dusk|none|dirt|W', HK_H06:'ash,mote|0.2|cave|none|dirt|h',
    HK_H07:'ash,mote|0.2|cave|none|dirt|h', T_yukimi:'petal,mote|0.1|day|sun|dirt|', T_dojo_yard:'leaf,mote|0.1|day|sun|dirt|', SZ01:'leaf,dust|0.08|day|sun|stone|', SZ02:'spray|0.25|overcast|none|stone|W', SZ03:'leaf,mote|0.1|dusk|sun|dirt|',
    SZ04:'leaf,dust|0.1|day|sun|stone|', SZ05:'leaf,dust|0.08|day|sun|stone|', SZ06:'leaf,mote|0.15|day|sun|dirt|', SZ07:'ash,dust|0.15|dusk|none|dirt|', SZ08:'mote,dust|0.15|cave|none|dirt|h', SZ09:'wisp,mote|0.2|cave|none|stone|h',
    SZ10:'mote|0.08|interior|none|stone|h', SZ11:'mote|0.1|snow|sun|snow|', SZ12:'mote|0.12|snow|sun|snow|', SZ13:'mote,ember|0.15|cave|none|stone|h', SZ14:'leaf,mote|0.1|day|sun|dirt|', SZ15:'leaf,mote|0.2|day|ray|dirt|',
    SZ17:'dust|0.1|day|sun|dirt|', SZ18:'leaf,mote|0.2|day|sun|stone|', SZ19:'mote|0.05|interior|none|stone|h', SZ20:'petal,mote|0.1|day|sun|stone|', SZ22:'dust,leaf|0.1|day|sun|dirt|', SZ23:'dust|0.15|day|sun|sand|W',
    SZ24:'dust|0.15|day|sun|sand|W', SZ25:'leaf,mote|0.08|day|sun|dirt|', SZ26:'dust,leaf|0.15|warm|sun|dirt|', SZ27:'leaf,mote|0.15|day|sun|dirt|', SZ28:'leaf,mote|0.1|day|sun|dirt|', SZ29:'fly,mote|0.2|night|none|stone|h',
    SZ31:'mote,ember|0.08|interior|none|stone|h', SZ33:'dust,leaf|0.12|overcast|none|dirt|W', SZ34:'leaf,mote|0.1|day|sun|dirt|', SZ35:'ash,dust|0.2|storm|none|dirt|W', SZ35b:'maple,ash|0.18|dusk|none|dirt|', SZ36:'mote,dust|0.05|day|sun|dirt|',
    SZ37:'mote|0.2|overcast|none|snow|W', SZ38:'petal,mote|0.08|day|sun|stone|', SZ39:'ash,ember|0.2|dusk|none|stone|', SZ40:'leaf,mote|0.1|day|sun|dirt|', SZ41:'mote,dust|0.08|interior|none|stone|h', SZ42:'mote,ember|0.08|interior|none|stone|h',
    SZ43:'mote,wisp|0.08|interior|none|stone|h', SZ44:'mote|0.1|night|none|stone|h', SZ45:'mote|0.18|cool|none|sand|', SZ46:'mote,wisp|0.08|interior|none|stone|h', SZ47:'mote|0.1|night|none|stone|h', SZ48:'mote|0.08|interior|none|stone|h',
    SZ49:'mote|0.06|interior|none|wood|h', SZ50:'mote|0.06|interior|none|wood|h', SZ51:'ash,ember|0.12|dusk|none|dirt|', SZ52:'wisp|0.15|under|none|stone|h',
    hub_city:'dust,mote|0.08|day|sun|stone|', hub_mountain:'maple,mote|0.2|warm|dapple|dirt|', hub_shrine:'maple,mote|0.12|warm|sun|stone|', hub_shrine_inner:'mote|0.05|interior|none|wood|h',
    W_R01_01:'leaf,mote|0.15|day|sun|dirt|', T_hk_coast:'spray,mote|0.2|night|none|sand|h', T_hk_coast_day:'spray,mote|0.15|dawn|ray|sand|', W_R01_02:'leaf,mote|0.15|day|ray|dirt|', W_R01_03:'leaf,mote|0.25|day|ray|dirt|', W_R01_04:'leaf,mote|0.25|day|ray|dirt|',
    W_R01_05:'dust,leaf|0.3|overcast|none|stone|W', W_R01_05B:'dust,leaf|0.3|overcast|none|stone|W', W_R01_06:'mote,fly|0.18|dusk|none|sand|', W_R01_07:'leaf,dust|0.15|day|sun|sand|W',
    W_R02_01:'leaf,mote|0.15|day|sun|dirt|', W_R02_02:'spray,mote|0.3|day|ray|sand|', W_R02_03:'fly,silk|0.45|swamp|none|mud|w', W_R02_04:'leaf,mote|0.18|day|sun|wood|',
    W_R02_05:'dust,mote|0.15|day|sun|dirt|', W_R02_06:'leaf,mote|0.15|day|dapple|dirt|', W_R02_07:'leaf,mote|0.15|day|sun|dirt|w', W_R02_07B:'leaf,mote|0.15|day|sun|dirt|w',
    W_R03_01:'maple,mote|0.2|warm|dapple|dirt|', W_R03_02:'maple,mote|0.2|dusk|none|dirt|', W_R03_03:'maple,dust|0.15|warm|sun|dirt|', W_R03_04:'mote|0.05|interior|none|wood|h',
    W_R03_05:'maple,wisp|0.25|night|none|dirt|h', W_R03_06:'maple,fly|0.22|night|none|dirt|h', W_R03_07:'maple,wisp|0.25|night|none|dirt|h', W_R04_01:'rain|0.3|storm|none|stone|wf',
    W_R04_02:'rain|0.3|storm|none|stone|wf', W_R04_03:'maple,ember|0.2|night|none|dirt|h', W_R04_04:'dust|0.25|storm|none|stone|fW', W_R04_05:'dust|0.25|storm|none|stone|fW',
    W_R04_06:'fly,mote|0.18|night|none|wood|h', W_R04_07:'dust,spray|0.25|storm|none|stone|f', W_R05_01:'ember,ash|0.25|overcast|none|dirt|', W_R05_02:'ember,maple|0.2|dusk|none|dirt|',
    W_R05_03:'spray,leaf|0.22|overcast|none|wood|', W_R05_04:'ember,ash|0.25|overcast|none|stone|', W_R05_05:'ash,leaf|0.25|overcast|none|dirt|', W_R05_06:'ember,maple|0.18|dusk|none|dirt|',
    W_R05_07:'ember,ash|0.25|overcast|none|stone|', W_R06_01:'snow,mote|0.35|snow|sun|snow|', W_R06_02:'snow,spray|0.35|snow|none|snow|', W_R06_03:'mote|0.05|warm|ray|wood|',
    W_R06_04:'mote,silk|0.2|day|none|wood|', W_R06_05:'mote,dust|0.3|overcast|none|stone|', W_R06_06:'leaf,mote|0.3|day|sun|stone|', W_R06_07:'dust,mote|0.4|overcast|none|stone|W',
    W_R07_01:'dust,leaf|0.15|overcast|none|stone|', W_R07_02:'dust,leaf|0.12|day|sun|dirt|', W_R07_03:'rain|0.25|overcast|none|stone|w', W_R07_04:'maple,mote|0.12|warm|sun|stone|',
    W_R07_05:'rain|0.22|overcast|none|stone|w', W_R07_06:'dust,leaf|0.2|overcast|none|stone|w', W_R07_06B:'leaf|0.2|overcast|none|stone|', W_R07_07:'fly,mote|0.2|night|none|sand|h',
    W_R08_01:'maple|0.18|warm|sun|dirt|', W_R08_02:'leaf,mote|0.2|day|ray|dirt|', W_R08_03:'maple|0.18|warm|sun|dirt|', W_R08_04:'maple,mote|0.18|warm|none|dirt|',
    W_R08_05:'maple,ember|0.18|warm|none|dirt|', W_R08_06:'maple,fly|0.22|night|none|dirt|h', W_R08_07:'maple,dust|0.18|dusk|none|dirt|', W_R09_01:'silk,dust|0.3|violet|none|stone|fh',
    W_R09_02:'silk,mote|0.12|warm|ray|wood|', W_R09_03:'silk,spray|0.3|violet|none|stone|', W_R09_04:'rain|0.3|overcast|none|stone|w', W_R09_05:'silk|0.2|violet|none|wood|h',
    W_R09_06:'maple,mote|0.18|dusk|none|dirt|', W_R09_06B:'maple,mote|0.18|dusk|ray|stone|', W_R09_07:'silk,dust|0.35|cool|none|stone|', W_R10_01:'spray,mote|0.15|day|sun|sand|',
    W_R10_02:'spray|0.3|overcast|ray|sand|W', W_R10_03:'spray|0.2|day|sun|sand|', W_R10_03B:'spray|0.2|day|sun|sand|', W_R10_04:'spray|0.18|day|sun|wood|',
    W_R10_05:'spray,mote|0.2|day|sun|sand|', W_R10_06:'spray,mote|0.25|night|none|sand|wh', W_R10_06B:'spray|0.25|night|none|stone|wh', W_R10_07:'spray,mote|0.2|dusk|none|water|w',
    W_R11_01:'wisp,ash|0.45|under|none|stone|h', W_R11_02:'ash,wisp|0.45|under|none|stone|', W_R11_03:'wisp,ash|0.45|under|none|stone|h', W_R11_04:'ash,wisp|0.5|under|none|stone|',
    W_R11_05:'wisp,ash|0.5|under|none|stone|h', Q_yomi_run:'ash,wisp|0.5|under|none|stone|h', Q_run_cave:'dust|0.5|cave|none|stone|h', Q_run_rice:'ember,ash|0.4|night|none|dirt|h', Q_run_drag:'ember|0.3|cave|none|stone|h', Q_run_ware:'mote|0.2|night|none|stone|h', Q_run_wood:'mote|0.2|night|none|dirt|h', W_R11_06:'wisp,dust|0.3|cave|none|dirt|h', W_R11_07:'mote,leaf|0.25|day|ray|dirt|', W_R11_07B:'leaf,mote|0.2|dusk|none|dirt|',
    W_R12_01:'mote,maple|0.25|night|none|stone|h', W_R12_02:'mote|0.08|warm|ray|wood|', W_R12_02B:'mote|0.1|interior|none|wood|h', W_R12_03:'mote,ash|0.25|night|none|stone|h',
    W_R12_04:'mote|0.1|interior|none|wood|h', W_R12_05:'ash,dust|0.3|night|none|stone|hW', W_R12_06:'ash,dust|0.35|night|none|stone|fhW', W_R12_07:'petal,mote|0.2|dawn|ray|stone|',
    W_R12_07B:'petal,mote|0.2|dawn|ray|stone|', A_HID_CHIGAESHI:'petal,dust|0.25|dusk|none|stone|', A_HID_ENNO:'mote,wisp|0.15|day|sun|sand|', A_HID_KATASHIRO:'mote,silk|0.08|warm|ray|wood|',
    A_HID_OWL:'snow|0.35|snow|none|snow|', A_HID_TAKEMI:'mote,silk|0.45|sky|sun|stone|W', A_HID_YORIMITSU:'dust,snow|0.3|cool|sun|stone|W', A_TRIAL_KUSANAGI:'leaf,mote|0.2|dusk|ray|dirt|',
    A_TRIAL_YASAKANI:'leaf,petal|0.15|warm|sun|dirt|', A_TRIAL_YATA:'mote|0.15|day|sun|stone|', BG_R09_TS01:'silk,dust|0.35|violet|none|stone|fh', BG_R11_IZ01:'wisp,ash|0.5|under|none|stone|',
    D_EZO_01:'snow|0.35|snow|none|snow|', D_EZO_02:'snow|0.35|snow|none|snow|', D_EZO_03:'snow|0.45|snow|none|snow|W', D_EZO_04:'snow|0.35|snow|none|snow|',
    D_FUJI_01:'leaf,mote|0.25|day|dapple|dirt|', D_FUJI_02:'dust,ash|0.2|day|sun|stone|W', D_FUJI_03:'ash,ember|0.35|cool|none|stone|W', D_FUJI_04:'dust,snow|0.3|cool|sun|stone|W',
    D_IZUMO_01:'leaf,mote|0.15|day|sun|sand|', D_IZUMO_02:'mote,wisp|0.15|day|sun|sand|', D_IZUMO_03:'mote,wisp|0.15|day|sun|sand|', D_IZUMO_04:'mote,wisp|0.15|day|sun|sand|',
    D_SKY_01:'mote,silk|0.45|sky|sun|stone|W', D_SKY_02:'mote,maple|0.45|sky|sun|stone|W', D_SKY_03:'mote,maple|0.45|sky|sun|stone|W', D_SKY_04:'mote,silk|0.45|sky|sun|stone|W',
    D_TRAIN:'leaf,spray|0.2|day|sun|dirt|', E01_1:'leaf,mote|0.3|day|ray|dirt|', E01_2:'fly|0.3|night|none|dirt|h', E01_2B:'fly,wisp|0.3|night|none|dirt|h',
    E02_1:'spray|0.2|day|sun|sand|', E02_2:'spray|0.2|day|sun|sand|', E03_1:'wisp,dust|0.25|cave|none|stone|h', E03_2:'spray,mote|0.3|day|ray|dirt|',
    E03_2B:'spray,dust|0.25|cave|none|stone|h', E04_1:'dust,ember|0.2|cave|none|dirt|h', E04_2:'leaf,maple|0.2|day|dapple|stone|', E05_1:'leaf,dust|0.15|day|sun|stone|W',
    E05_2:'leaf,spray|0.2|day|sun|dirt|', E06_1:'leaf,mote|0.25|day|sun|dirt|', E06_2:'ash,wisp|0.35|overcast|none|dirt|', E06_2B:'wisp,dust|0.25|cave|none|dirt|h',
    E07_1:'dust,mote|0.2|cave|ray|stone|wh', E07_2:'fly|0.3|night|none|dirt|h', E07_2B:'fly,wisp|0.3|night|none|dirt|h', E08_1:'maple,mote|0.2|warm|ray|dirt|',
    E08_2:'spray,mote|0.3|day|ray|dirt|', E08_2B:'spray,dust|0.25|cave|none|stone|h', E09_1:'silk,leaf|0.35|overcast|none|dirt|', E09_2:'leaf,mote|0.15|day|sun|dirt|',
    E10_1:'spray,dust|0.25|cave|none|stone|wh', E10_2:'spray|0.2|day|sun|sand|', E11_1:'wisp,ash|0.4|under|none|stone|h', E11_2:'ash,wisp|0.35|overcast|none|dirt|',
    E11_2B:'wisp,dust|0.25|cave|none|dirt|h', E12_1:'maple,mote|0.3|dusk|ray|stone|', E12_2:'maple,mote|0.35|day|sun|wood|W', N_EX01:'leaf,mote|0.3|day|ray|dirt|',
    N_EX03:'wisp,dust|0.25|cave|none|stone|h', N_EX04:'dust,ember|0.2|cave|none|dirt|h', N_EX06:'leaf,mote|0.25|day|sun|dirt|', N_EX07:'dust,mote|0.2|cave|ray|stone|wh',
    N_EX08:'maple,mote|0.2|warm|ray|dirt|', N_EX09:'silk,leaf|0.35|overcast|none|dirt|', N_EX10:'spray,dust|0.25|cave|none|stone|wh', N_EX11:'wisp,ash|0.4|under|none|stone|h',
    N_EX12:'maple,mote|0.3|dusk|ray|stone|', Q_coast_cliff_muster:'spray|0.2|day|sun|sand|', Q_coast_supply_camp:'spray|0.2|day|sun|sand|', Q_field_seal_forest:'leaf,mote|0.25|day|dapple|dirt|',
    Q_gojo_bridge_duel:'fly,mote|0.25|night|none|wood|h', Q_kyoto_day:'dust,maple|0.12|day|sun|dirt|', Q_kyoto_night:'mote,fly|0.15|night|none|dirt|h', Q_mountain_cedar:'leaf,mote|0.25|day|ray|dirt|',
    Q_mountain_redcliff:'maple,mote|0.35|day|sun|wood|W', Q_mountain_valley:'leaf,spray|0.2|day|sun|dirt|', Q_night_rice:'fly|0.25|night|none|dirt|h', Q_night_susuki:'fly,leaf|0.25|night|none|dirt|hW',
    Q_post_hakone:'maple,dust|0.12|warm|sun|stone|', Q_post_nikko:'leaf,mote|0.15|day|dapple|dirt|', Q_post_seki:'dust|0.1|day|sun|dirt|', Q_reef_naval_base:'spray|0.2|day|sun|sand|',
    Q_road_cedar:'leaf,mote|0.25|day|ray|dirt|', Q_road_fuji:'leaf,dust|0.15|day|sun|stone|W', Q_road_moss:'leaf,maple|0.2|day|dapple|stone|', Q_road_pine:'leaf,dust|0.12|day|sun|dirt|',
    Q_road_rice:'leaf,dust|0.12|warm|sun|dirt|', Q_road_willow:'leaf,mote|0.15|day|sun|dirt|', R07_OSAKABE_TRIAL:'mote,fly|0.25|night|none|stone|wh', T_akebi:'ember,dust|0.18|day|sun|dirt|',
    T_higashimura:'leaf,mote|0.15|day|sun|dirt|', T_kawagishi:'leaf,mote|0.12|day|sun|stone|', T_ashihomura:'leaf,mote|0.15|day|sun|dirt|', T_kayamori:'ember,maple|0.18|warm|sun|dirt|', T_yokai:'leaf,mote|0.15|day|sun|dirt|', WAR_MOMIJI:'maple,ember|0.2|warm|sun|dirt|',
    WAR_MOON:'fly,mote|0.25|night|none|dirt|h', X_HIDE1A:'fly|0.3|night|none|dirt|h', X_HIDE1B:'fly,wisp|0.3|night|none|dirt|h', X_HIDE2A:'spray,mote|0.3|day|ray|dirt|',
    X_HIDE2B:'spray,dust|0.25|cave|none|stone|h', X_HIDE3A:'ash,wisp|0.35|overcast|none|dirt|', X_HIDE3B:'wisp,dust|0.25|cave|none|dirt|h',
    /* r3.347.0：外傳 G01～G14、對馬壹岐 T01～T06 */
    G01:'dust,leaf|0.35|overcast|none|dirt|', G02:'leaf,dust|0.35|overcast|none|dirt|W', G03:'leaf,dust|0.2|warm|ray|stone|W', G04:'mote,leaf|0.35|cool|ray|dirt|h',
    G05:'leaf,dust|0.2|day|sun|dirt|', G06:'spray,dust|0.15|day|sun|dirt|', G07:'spray|0.3|overcast|none|sand|', G08:'spray|0.3|overcast|none|wood|W',
    G09:'petal,mote|0.2|dusk|sun|grass|', G10:'mote|0.1|cool|ray|stone|', G12:'leaf,mote|0.15|day|dapple|grass|', G13:'ember,ash|0.3|dusk|none|grass|W',
    G14:'mote|0.55|night|none|stone|h', T01:'spray,dust|0.4|overcast|none|sand|', T02:'spray,mote|0.3|day|sun|dirt|', T03:'dust,leaf|0.3|overcast|none|grass|W',
    T04:'spray,dust|0.25|overcast|none|sand|', T05:'ember,ash|0.2|dusk|none|dirt|', T06:'dust,wisp|0.3|cave|none|stone|h',
  };
  /* ---------- 夜晚的燈和窗（地圖座標） ----------
   * w＝會透光的窗、門：[左, 上, 右, 下(, 亮度)]，斜的窗給四個角 [左上x,y, 右上x,y, 左下x,y, 右下x,y(, 亮度)]；l＝燈：[x, y, 照多遠, 多亮(, 1＝爐火的橘色)]；
   * p＝晚上才擺出來的燈籠柱 [x, y]（房子沒有紙窗、光沒有來源的地方）；n:1＝圖本身就是夜景，只補燈光（人走過會亮、影子跟著轉） */
  const LAMP = {
    hub_shrine: { w: [[744, 240, 916, 318, 0.85], [690, 254, 730, 290], [950, 254, 990, 290], [2, 452, 26, 446, 2, 498, 26, 488], [44, 452, 98, 436, 44, 506, 98, 482], [106, 428, 134, 416, 106, 480, 134, 466], [140, 388, 166, 376, 140, 440, 166, 426], [168, 373, 182, 367, 168, 426, 182, 418], [204, 326, 244, 306, 204, 376, 244, 352], [262, 296, 286, 283, 262, 338, 286, 326], [544, 756, 568, 780], [1036, 756, 1060, 780], [1496, 686, 1560, 722]],
      l: [[830, 322, 420, 1.1], [120, 470, 250, 0.8], [230, 372, 210, 0.7], [30, 500, 200, 0.6], [1195, 392, 300, 0.95], [1530, 712, 300, 1.1, 1], [556, 768, 230, 0.95], [1048, 768, 230, 0.95], [1315, 150, 190, 0.6], [310, 640, 170, 0.45]] },
    hub_city_night: { n: 1, l: [[703, 206, 170, 0.8], [902, 206, 170, 0.8], [804, 168, 200, 0.7], [190, 395, 130, 0.7], [266, 395, 130, 0.7], [217, 202, 150, 0.6], [556, 405, 140, 0.7], [657, 405, 170, 0.8], [733, 405, 140, 0.7], [90, 556, 170, 0.6], [175, 552, 150, 0.8], [280, 552, 170, 0.8], [396, 552, 170, 0.8], [510, 556, 170, 0.8], [606, 558, 170, 0.8], [704, 558, 150, 0.8], [910, 510, 140, 0.8], [976, 510, 150, 0.8], [1037, 510, 140, 0.8],
      [1140, 555, 130, 0.6], [1220, 555, 130, 0.6], [1300, 555, 130, 0.6], [1150, 646, 130, 0.6], [1240, 646, 130, 0.6], [1330, 646, 130, 0.6], [1150, 334, 110, 0.5], [1230, 334, 110, 0.5], [295, 852, 130, 0.7], [382, 852, 130, 0.7], [1003, 852, 130, 0.7], [1067, 852, 130, 0.7], [1434, 488, 140, 0.8], [1512, 488, 170, 0.8], [1590, 488, 140, 0.8], [1612, 566, 140, 0.8], [1543, 762, 140, 0.7], [1636, 762, 140, 0.7], [1506, 260, 130, 0.6], [1581, 260, 130, 0.6]] },
    /* 戰火後：沒有人家點燈，只有路邊臨時立的燈籠柱；重建中：店家和門前點燈，路口立燈籠柱 */
    hub_city_ruin: { l: [[912, 214, 190, 0.7]], p: [[752, 480], [884, 625], [560, 604], [250, 604], [1052, 622], [752, 800], [1430, 604]] },
    hub_city_rebuild: { w: [[560, 360, 652, 380, 0.7], [410, 513, 490, 527, 0.7], [592, 512, 692, 527, 0.7], [290, 509, 370, 519, 0.6], [1448, 428, 1560, 454, 0.6], [628, 424, 676, 444, 0.8], [510, 556, 560, 580, 0.6], [700, 540, 722, 576, 0.6], [772, 170, 832, 196, 0.5]], l: [[703, 214, 150, 0.75], [912, 214, 150, 0.75], [804, 196, 130, 0.5], [645, 432, 150, 0.7], [325, 582, 120, 0.4], [532, 580, 160, 0.75], [710, 575, 130, 0.6], [985, 568, 160, 0.55], [1515, 518, 170, 0.6], [1640, 588, 120, 0.4]], p: [[884, 625], [1052, 622], [752, 800], [1430, 604]] },
    T_yokai: { w: [[218, 430, 268, 470, 0.9], [683, 297, 722, 320, 0.8], [606, 752, 642, 798, 0.8], [648, 738, 724, 796, 0.9], [730, 745, 760, 793, 0.8], [530, 766, 558, 786, 0.7], [510, 188, 552, 212, 0.6], [880, 187, 908, 208, 0.7], [802, 245, 832, 266, 0.7], [1042, 262, 1098, 282, 0.7]], l: [[243, 505, 190, 0.7], [688, 828, 240, 0.9], [702, 336, 170, 0.6], [1050, 320, 170, 0.55], [525, 245, 140, 0.4]] },
    T_ashihomura: { w: [[370, 360, 468, 416, 0.9], [348, 420, 500, 468, 0.4], [1092, 304, 1156, 330], [1064, 336, 1112, 378, 0.5], [1114, 332, 1160, 378, 0.5]], l: [[424, 450, 330, 1], [1112, 375, 280, 0.95]], p: [[640, 520], [1262, 470], [1090, 545]] },
    T_higashimura: { w: [[108, 446, 131, 512, 0.8], [135, 446, 160, 510], [418, 371, 446, 396], [386, 448, 466, 502, 0.45], [660, 450, 704, 504, 0.8], [942, 446, 992, 500, 0.8], [1008, 446, 1076, 468, 0.7], [905, 448, 920, 474], [993, 448, 1008, 474], [1284, 454, 1320, 500, 0.7], [1494, 454, 1546, 480], [1484, 403, 1512, 432, 0.8], [1570, 450, 1630, 480, 0.8]],
      l: [[140, 520, 200, 0.6], [430, 520, 210, 0.6], [690, 520, 170, 0.5], [955, 515, 270, 0.95], [1300, 520, 190, 0.5], [1545, 520, 230, 0.7]] },
    W_R05_01: { w: [[362, 504, 420, 536], [446, 510, 478, 566, 0.7], [1272, 502, 1312, 562, 0.55], [1458, 500, 1500, 528], [1508, 500, 1546, 550, 0.6], [234, 518, 262, 566, 0.6]], l: [[430, 565, 300, 0.95], [920, 545, 340, 0.75], [1290, 565, 250, 0.8], [1495, 560, 310, 0.9], [250, 565, 210, 0.65]] },
    W_R05_02: { w: [[152, 506, 186, 534], [217, 506, 249, 534], [270, 506, 301, 534], [453, 506, 481, 532], [494, 508, 512, 532], [523, 508, 551, 532], [1082, 452, 1114, 520, 0.7], [1264, 428, 1300, 470], [1352, 440, 1386, 512, 0.6], [1464, 436, 1534, 476, 0.9], [1636, 436, 1654, 462]],
      l: [[225, 535, 350, 1.15, 1], [505, 535, 300, 1, 1], [1098, 530, 260, 0.8], [1330, 530, 280, 0.85], [1550, 525, 290, 0.9]] },
    W_R05_05: { w: [[138, 562, 170, 584], [460, 532, 496, 592], [525, 532, 556, 548], [620, 532, 656, 570, 0.8], [776, 520, 842, 594, 0.45], [900, 528, 976, 590], [1084, 552, 1118, 596, 0.7], [1262, 520, 1330, 558]], l: [[154, 590, 260, 0.95, 1], [478, 595, 260, 0.85], [640, 585, 270, 0.8], [810, 595, 210, 0.6], [938, 598, 330, 1.1], [1100, 595, 230, 0.8], [1296, 590, 280, 0.85]] },
    W_R01_01: { w: [[288, 548, 320, 592, 0.8], [346, 540, 374, 562], [220, 540, 276, 566, 0.4], [635, 548, 660, 594, 0.8], [670, 532, 742, 562, 0.45], [990, 540, 1022, 560], [1050, 546, 1082, 596, 0.8], [1138, 532, 1180, 560, 0.4]], l: [[305, 596, 220, 0.75], [665, 596, 230, 0.8], [1070, 598, 260, 0.85]] },
    W_R01_02: { w: [[272, 326, 306, 344], [346, 328, 380, 366, 0.9], [484, 322, 600, 362, 0.35], [1272, 314, 1306, 334, 0.8]], l: [[360, 396, 300, 0.95], [555, 392, 240, 0.65], [1290, 350, 170, 0.5]] },
    T_kawagishi: { w: [[78, 360, 102, 392], [330, 340, 384, 360], [322, 396, 360, 416], [364, 396, 392, 416], [188, 378, 216, 416], [256, 380, 278, 412], [556, 380, 586, 404], [336, 228, 352, 250], [202, 666, 222, 684], [232, 660, 250, 676], [1240, 538, 1262, 554, 0.8], [1364, 506, 1392, 530, 0.8], [1484, 520, 1520, 544, 0.8], [1606, 482, 1660, 506, 0.8], [450, 400, 488, 458, 0.5]],
      l: [[225, 470, 350, 1], [470, 460, 230, 0.7], [350, 430, 240, 0.65], [570, 420, 170, 0.5], [225, 690, 210, 0.75, 1], [1290, 385, 280, 0.75], [1250, 590, 210, 0.55], [1400, 590, 250, 0.6], [1625, 600, 230, 0.6], [470, 280, 250, 0.7], [1240, 190, 270, 0.7]] }
  };
  LAMP.hub_city = { l: LAMP.hub_city_night.l, w: LAMP.hub_city_rebuild.w };   /* 白天的圖在劇情裡轉成晚上時用 */
  const MF = G.MAPFX = { TAB, LAMP, cur: null, sid: null, puffs: [], rings: [], fl: 0, flT: 400, dap: [], hx: null, hy: null, acc: 0 };
  /* 粒子營火：火舌（sx_nd_flame）一片片往上竄、淡掉，加火星（sx_nd_ember）與淡煙（sx_nd_smoke），底下暖光忽明忽暗。
   * MF.fire(鍵, x 火堆中心, y 火底, w 火堆寬)：每一格在地面層呼叫；圖還沒到回 false（呼叫的地方可以先畫舊圖） */
  const FI = {}, FT = {}, FE = {}, fim = n => { let i = FI[n]; if (!i) { i = FI[n] = new Image(); i.src = 'a/p/sx_nd_' + n + '.png?v=' + G.VER; } return i.complete && i.naturalWidth ? i : null; };
  const ftint = (n, col) => { const k = n + col; if (FT[k]) return FT[k]; const im = fim(n); if (!im) return null; const z = Math.min(1, 300 / im.naturalWidth), c = document.createElement('canvas'); c.width = Math.ceil(im.naturalWidth * z); c.height = Math.ceil(im.naturalHeight * z); const g = c.getContext('2d'); g.drawImage(im, 0, 0, c.width, c.height); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return (FT[k] = c); };
  MF.fire = function (key, x, y, w) { const A = ftint('flame', '#ff5410'), B = ftint('flame', '#ffa02e'), C = ftint('flame', '#fff0b8'), M = ftint('ember', '#ffb050'), K = ftint('smoke', '#2a2320'); if (!A || !B || !C) return false; const c = G.ctx, t = G.t, R = Math.random; let q = FE[key]; if (!q || t - q.t > 30 || t < q.t) { q = FE[key] = { t, L: [], E: [], S: [] }; for (let i = 0; i < 7; i++) q.L.push({ x: (R() - 0.5) * 0.5, t: i * 7, n: 40 + R() * 16, s: 0.7 + R() * 0.45, f: R() < 0.5, l: R() - 0.5 }); }
    for (let d = Math.min(3, t - q.t); d > 0; d--) { for (const L of [q.L, q.E, q.S]) for (let i = L.length - 1; i >= 0; i--) if (++L[i].t > L[i].n) L.splice(i, 1);
      if (q.L.length < 8 && R() < (q.L.length < 6 ? 0.5 : 0.16)) q.L.push({ x: (R() - 0.5) * 0.55, t: 0, n: 36 + R() * 20, s: 0.7 + R() * 0.45, f: R() < 0.5, l: R() - 0.5 }); if (q.E.length < 14 && R() < 0.22) q.E.push({ x: (R() - 0.5) * 0.6, t: 0, n: 45 + R() * 45, v: 0.9 + R() * 0.9, p: R() * 6, s: 0.5 + R() * 0.8 }); if (q.S.length < 3 && R() < 0.02) q.S.push({ x: (R() - 0.5) * 0.3, t: 0, n: 110, f: R() < 0.5 }); } q.t = t;
    c.save(); const fk = 0.85 + 0.1 * Math.sin(t * 0.21) + 0.05 * Math.sin(t * 0.57), gl = c.createRadialGradient(0, 0, 0, 0, 0, w * 1.7); gl.addColorStop(0, 'rgba(255,150,60,' + 0.42 * fk + ')'); gl.addColorStop(0.4, 'rgba(255,100,30,' + 0.18 * fk + ')'); gl.addColorStop(1, 'rgba(255,80,20,0)'); c.globalCompositeOperation = 'lighter'; c.save(); c.translate(x, y - w * 0.12); c.scale(1, 0.62); c.fillStyle = gl; c.fillRect(-w * 1.7, -w * 1.7, w * 3.4, w * 3.4); c.restore();
    if (K) { c.globalCompositeOperation = 'source-over'; for (const p of q.S) { const u = p.t / p.n, z = w * (0.5 + u * 0.7); c.globalAlpha = 0.22 * Math.sin(Math.PI * u); c.drawImage(K, x + p.x * w - z / 2 + u * w * 0.15, y - w * (0.75 + u * 0.9) - z / 2, z, z * K.height / K.width); } c.globalCompositeOperation = 'lighter'; }
    const tongue = (im, p, k, a) => { const u = p.t / p.n, h0 = w * 0.98 * p.s * k * (0.72 + 0.5 * u), ww = w * 0.95 * p.s * k * (1.02 - 0.42 * u), al = Math.min(1, u * 5) * Math.pow(1 - u, 0.75) * a; if (al < 0.02) return; c.globalAlpha = al; c.save(); c.translate(x + p.x * w * (1 - u * 0.6), y - w * 0.1 * u * k + w * 0.04); c.transform(1, 0, p.l * 0.22 + Math.sin(t * 0.09 + p.n) * 0.07, 1, 0, 0); if (p.f) c.scale(-1, 1); c.drawImage(im, -ww * 0.44, -h0 * 0.97, ww, h0); c.restore(); };   /* 火舌：底寬上窄、越竄越高、左右擺 */
    for (const p of q.L) tongue(A, p, 1, 0.62); for (const p of q.L) tongue(B, p, 0.74, 0.6); for (const p of q.L) tongue(C, p, 0.46, 0.5);
    if (M) for (const p of q.E) { const u = p.t / p.n, z = w * 0.34 * p.s * (1 - u * 0.5); c.globalAlpha = Math.min(1, u * 6) * (1 - u); c.drawImage(M, x + p.x * w * (0.6 + u) + Math.sin(p.p + p.t * 0.12) * w * 0.05 - z / 2, y - w * 0.3 - p.v * p.t * w / 90 - z / 2, z, z * M.height / M.width); }
    c.restore(); return true; };
  function parse(id) { const s = TAB[id]; if (!s) return null; const [p, f, t, l, g, o] = s.split('|');
    return { parts: p.split(','), fog: +f, tone: t, light: l, ground: g, wet: o.includes('w') || g === 'water', wind: o.includes('W'), flash: o.includes('f'), hero: o.includes('h') }; }
  MF.conf = parse;
  /* 屋裡的圖（表上沒寫 interior 的）：不起霧、不飄葉子。寫 interior 的本來就沒有 */
  const IND = new Set(['T_dojo', 'SZ16', 'SZ21', 'G11', 'E06', 'W_R09_02', 'W_R09_05', 'A_TRIAL_YATA', 'A_HID_KATASHIRO']); MF.indoor = id => { if (IND.has(id)) return true; const c = MF.sid === id ? MF.cur : parse(id); return !!c && c.tone === 'interior'; };
  /* 背景畫得到太陽或月亮的圖：在整張圖寬的幾分之幾（0＝最左）。影子從那裡往外倒；沒寫的＝光從背景左上方照下來（219 skyV） */
  MF.SUN = { A_HID_CHIGAESHI: 0.9, A_TRIAL_KUSANAGI: 0.99, E01: 0.03, E02: 0.02, E03: 0.68, E04: 0.85, E05: 0.33, G03: 0.11, G04: 0.07, G06: 0.06, G09: 0.05, G13: 0.41, HK_H02: 0.15, HK_H03: 0.1, N_EX01: 0.02, N_EX08: 0.02, N_EX12: 0.03, O01: 0.07, O03: 0.2, O04: 0.02, Q_gojo_bridge_duel: 0.5, Q_night_rice: 0.33, Q_night_susuki: 0.72, R07_OSAKABE_TRIAL: 0.69, SZ03: 0.89, SZ07: 0.04, SZ15: 0.11, SZ25: 0.71, SZ29: 0.36, SZ30: 0.78, SZ32: 0.9, T02: 0.04, T05: 0.12, T_ashihomura: 0.03, T_hk_coast: 0.66, WAR_MOON: 0.32, W_R01_02: 0.04, W_R01_03: 0.04, W_R01_04: 0.04, W_R01_06: 0.88, W_R02_01: 0.04, W_R02_02: 0.04, W_R02_04: 0.04, W_R02_05: 0.04, W_R02_06: 0.04, W_R03_01: 0.63, W_R03_02: 0.07, W_R03_05: 0.74, W_R03_06: 0.82, W_R03_07: 0.39, W_R05_02: 0.33, W_R05_06: 0.13, W_R06_05: 0.08, W_R06_07: 0.67, W_R07_05: 0.76, W_R07_07: 0.87, W_R08_02: 0.09, W_R08_04: 0.06, W_R08_06: 0.84, W_R08_07: 0.66, W_R09_06: 0.86, W_R09_06B: 0.01, W_R10_02: 0.57, W_R10_06: 0.77, W_R10_06B: 0.14, W_R10_07: 0.46, W_R11_07: 0.89, W_R11_07B: 0.91, W_R12_01: 0.82, W_R12_03: 0.22, W_R12_05: 0.85, W_R12_06: 0.9, W_R12_07: 0.76, W_R12_07B: 0.9, X_HIDE1A: 0.23, X_HIDE1B: 0.62, X_HIDE2A: 0.02 };
  /* 白天轉晚上（r3.868.0）。dark()＝這一格多暗；dn()＝要不要轉（晚上，或劇情寫明是夜裡 nt）。顏色、月光、燈光在 219 立體模型感那一步算；不支援的手機用舊的整片壓暗 */
  const OUTT = /^(day|warm|dusk|dawn|overcast|cool|snow|sky|swamp|storm|rainy)$/;
  MF.isN = id => { const c = MF.sid === id ? MF.cur : parse(id); return /night|_n$/i.test(id) || !!(c && /night|yakou|cave|under/.test(c.tone || '')) || (id === 'hub_mountain' && !!G.HILLN && G.HILLN.cur === 'n') || (id === 'hub_city' && !!G.HUBV && G.HUBV.cur === 'night') || (id === SC.id && !!SC.img && /^(night|moon)$/.test(SC.img._st || '')); };   /* 最後一項：劇情換成夜景圖的（醉仙湖滿月、九黎寨深夜） */
  /* 一天（r3.870.0）：20 分鐘一輪，前 10 分白天、後 10 分夜晚，存在 SAVE.data.clk（第幾分鐘）。光、影子照 clk 即時變；店家、路人、有夜景圖的城照 SAVE.data.tod（1＝晚上），換地圖時才更新。天下爭霸的合戰、攻寨不受影響 */
  const FREE = () => !(G.TK && G.TK.LIVE && G.TK.LIVE.on) && !(G.CAMP && G.CAMP.on), PRO = () => !!(G.SAVE && G.SAVE.data && G.SAVE.data.flags && G.SAVE.data.flags.prologue);
  MF.tod = () => !!(G.SAVE && G.SAVE.data && (G.SAVE.data.tod | 0) === 1) && FREE();
  MF.clk = () => { const d = G.SAVE.data; if (!(d.clk >= 0 && d.clk < 20)) d.clk = d.tod ? 12 : 3; return d.clk; };
  MF.nightAt = m => m >= 10.9 && m < 19.1; MF.isNight = () => PRO() && FREE() && MF.nightAt(MF.clk());
  /* 每個時刻的光：[分, 夜色 0～1, 亮處的光 r g b, 暗處的光 r g b]，中間慢慢過去 */
  const CYK = [[0, 0.42, 0.7, 0.58, 0.44, 0.33, 0.38, 0.53], [0.9, 0, 0.78, 0.65, 0.45, 0.35, 0.4, 0.54], [2.2, 0, 0.84, 0.71, 0.48, 0.36, 0.42, 0.55], [6.8, 0, 0.84, 0.71, 0.48, 0.36, 0.42, 0.55], [8.4, 0, 0.88, 0.68, 0.4, 0.34, 0.39, 0.52], [9.3, 0.12, 0.79, 0.61, 0.3, 0.29, 0.36, 0.48], [10.2, 0.62, 0.48, 0.42, 0.31, 0.25, 0.32, 0.49], [11, 1, 0.3, 0.27, 0.3, 0.27, 0.31, 0.5], [19, 1, 0.3, 0.27, 0.3, 0.27, 0.31, 0.5], [20, 0.42, 0.7, 0.58, 0.44, 0.33, 0.38, 0.53]], CYO = { m: -1, n: 0, su: [0, 0, 0], am: [0, 0, 0], u: 0, a: 1, moon: false };
  /* → n 夜色、su／am 光色、u 太陽（月亮）在天上的位置（0 左～1 右）、a 影子濃淡（剛升起、快落下時淡掉，太陽換成月亮時影子才不會跳）、moon 現在是月光 */
  MF.cyc = m => { const O = CYO; if (m === O.m) return O; O.m = m; let i = 0; while (i < CYK.length - 2 && CYK[i + 1][0] <= m) i++; const A = CYK[i], B = CYK[i + 1], q = (m - A[0]) / (B[0] - A[0]), g = j => A[j] + (B[j] - A[j]) * q; O.n = g(1); for (let j = 0; j < 3; j++) { O.su[j] = g(2 + j); O.am[j] = g(5 + j); }
    O.moon = m >= 10.3 && m < 19.7; O.u = O.moon ? (m - 10.3) / 9.4 : (m >= 19.7 ? m - 19.7 : m + 0.3) / 10.6; O.a = Math.min(1, Math.min(O.u, 1 - O.u) * 14); return O; };
  /* 這一格照第幾分鐘算光：劇情寫明的時刻（nt／sn 夜裡，at／sa 清晨、傍晚…）先；這張圖沒有早晚（洞裡、屋裡、本來就是夜景）＝undefined */
  MF.now = () => { const id = SC.id; if (!id || !PRO() || !FREE()) return undefined; const c = MF.sid === id ? MF.cur : parse(id); if (!c || !OUTT.test(c.tone) || MF.isN(id)) return undefined; return MF.nt === id || MF.sn === id ? 13 : MF.at && MF.at.id === id ? MF.at.m : MF.sa && MF.sa.id === id ? MF.sa.m : MF.clk(); };
  /* 現在多暗（0 白天～1 夜裡） */
  MF.dark = () => { const id = SC.id; if (!id) return 0; if ((MF.nt === id || MF.sn === id) && !MF.isN(id)) return MF.nt === id && MF.nk ? 0.65 + 0.35 * MF.nk : 1; const m = MF.now(); return m === undefined ? 0 : MF.cyc(m).n; };
  /* 時間往前走（09 G.step 每格叫一次；對話、劇情、選單、換場時不會叫到）。頭目戰、任務演出、劇情指定時刻的時候停；這張圖有主線要演＝停在下午，不會天黑 */
  let tk9 = 0, lk9 = false;
  MF.tick = () => { const d = G.SAVE && G.SAVE.data, id = SC.id; if (!d || !id || !PRO() || !FREE()) return; if (tk9++ % 30 === 0) lk9 = !!(G.NIGHT && G.NIGHT.main && G.NIGHT.main(id)); const B = G.BOSS && G.BOSS.enc;
    if ((B && !B.done) || MF.nt === id || MF.sn === id || MF.at || MF.sa || MF.hold || (G.QSTAGE && G.QSTAGE.Z) || (G.QWAVE && G.QWAVE.on) || (G.XE && G.XE.busy())) return;
    let m = MF.clk(); if (lk9 && m >= 8 && m < 10.9) return; const n0 = MF.nightAt(m); m += 1 / 3600; if (m >= 20) m -= 20; d.clk = m; const n1 = MF.nightAt(m); if (n1 !== n0) { AX.sid = null; G.SAVE.markDirty(); } else if (tk9 % 1800 === 0) G.SAVE.markDirty();
    /* 兩岸城、後山有自己的夜景圖：天黑、天亮時淡接過去，店家、夜攤一起換 */
    if (n1 !== !!(d.tod | 0) && tk9 % 30 === 0 && /^hub_(city|mountain)$/.test(id) && !G.E.some(e => e.hp > 0 && e.st !== 'dead' && !e.ally && !e.train)) { d.tod = n1 ? 1 : 0; AX.sid = null; SC.trans = { t: 0, to: id, at: [G.H.x, G.H.y], fn: () => 0 }; G.STORY.later(26, () => { if (G.UI.place) G.UI.place.t = 0; }); if (id === 'hub_city') G.STORY.later(40, () => G.UI.banner(n1 ? '入夜了' : '天亮了', n1 ? '店家打烊了' : '店家開門了')); } };
  /* 換地圖：店家、路人照現在的時刻 */
  MF.latch = () => { const d = G.SAVE && G.SAVE.data; if (d && PRO() && FREE()) { const v = MF.nightAt(MF.clk()) ? 1 : 0; if ((d.tod | 0) !== v) { d.tod = v; G.SAVE.markDirty(); } } };
  /* sn＝手上這一步任務寫明是夜裡，而且就在這張圖：走進來就是晚上（不用等對話開始） */
  MF.dn = () => MF.dark() > 0.02;
  MF.can = id => { const c = parse(id); return /^hub_(city|mountain)$/.test(id) || !!(c && OUTT.test(c.tone) && !/night|_n$/i.test(id)); };   /* 這張圖有沒有早晚之分（洞裡、屋裡、本來就是夜景的沒有） */
  /* 直接跳到早上／晚上（休息、主線）；m＝指定第幾分鐘 */
  MF.setTod = (v, q, m) => { const d = G.SAVE.data; if (m !== undefined) d.clk = m; else if (MF.nightAt(MF.clk()) !== !!v || !d.tod !== !v) d.clk = v ? 11.2 : 1; d.tod = v ? 1 : 0; G.SAVE.markDirty(); AX.sid = null; if (!q && SC.id && !SC.trans) SC.trans = { t: 0, to: SC.id, at: [G.H.x, G.H.y], fn: () => 0 }; };   /* 重新進場：店家、路人照早晚重排（q＝呼叫的人自己會換場） */
  /* 這一格的燈和窗在畫面哪裡 */
  const LO = [], FLM = [2.9, 1.18, 0.3]; let LQ = { k: '' }; const lkey = () => { const id = SC.id, v = id === 'hub_city' ? G.HUBV && G.HUBV.cur : id === 'hub_mountain' ? G.HILLN && G.HILLN.cur : ''; return id + (v ? '_' + v : ''); };
  /* 沒有手標燈的地圖：用 marks.json 標好的窗和燈（圖本身就是夜景的，窗已經畫亮，只補燈光） */
  const LAU = {}, lampOf = k => { if (LAMP[k]) return LAMP[k]; if (!MK) return null; if (LAMP[mkId(SC.id)] && SC.id !== mkId(SC.id)) return LAMP[mkId(SC.id)]; const n = MF.isN(SC.id) ? 1 : 0, c = k + n; if (c in LAU) return LAU[c]; const m = MF.marks(SC.id); return LAU[c] = m && (m.l || (m.w && !n)) ? (n ? { n: 1, l: m.l } : { w: (m.w || []).map(v => [v[0], v[1], v[2], v[3], Math.max(0.5, Math.min(1, 1.1 - (v[2] - v[0]) * (v[3] - v[1]) / 18000))]), l: m.l || [] }) : null; };
  const lampSet = () => { const k = lkey(), D = lampOf(k); return D && (D.n || MF.dn() || (G.GLR && G.GLR.hd && G.GLR.hd.ntk > 0.02)) ? D : null; };
  MF.lampNow = () => { LO.length = 0; const D = lampSet(), O = G.OCC, t = G.t || 0; if (D && O && O.spot) { const l = O.on(SC.id), st = G.NIGHT ? G.NIGHT.stalls(SC.id) : [], k = lkey() + (l && l.q ? 1 : 0) + st.length + (SC.img && SC.img.src || ''); if (LQ.k !== k) LQ = { k, w: (D.w || []).map(v => { const s = v.length > 5, q = s ? v.slice(0, 8) : [v[0], v[1], v[2], v[1], v[0], v[3], v[2], v[3]]; return { q, I: v[s ? 8 : 4] || 1, s: O.spot((q[0] + q[2] + q[4] + q[6]) / 4, (q[1] + q[3] + q[5] + q[7]) / 4) }; }), l: D.l.map(v => ({ v, s: O.spot(v[0], v[1]) })).concat((D.p || []).map((p, i, A) => [p[0], p[1], A.length > 6 ? 210 : 250, A.length > 6 ? 0.55 : 0.95]).concat(st.map(s => [s[5], s[6], 230, 1])).map(p => ({ v: [p[0], p[1] - 70, p[2], p[3]], s: { g: p[1], f: (x, y) => { const a = SC.toScreen(x, y, p[1]); return [a.x, a.y, SC.zAt(p[1])]; } } }))) };
      for (const w of LQ.w) { const a = w.s.f(w.q[0], w.q[1]), b = w.s.f(w.q[2], w.q[3]), c = w.s.f(w.q[4], w.q[5]), d = w.s.f(w.q[6], w.q[7]); LO.push({ q: [a[0], a[1], b[0], b[1], c[0], c[1], d[0], d[1]], g: w.s.g, I: w.I }); }
      for (const { v, s } of LQ.l) { const p = s.f(v[0], v[1]); LO.push({ X: p[0], Y: p[1], r: v[2] * p[2], x: v[0], g: s.g, R: v[2], I: v[3] * (v[4] ? 1 + 0.07 * Math.sin(t * 0.21 + v[0]) + 0.04 * Math.sin(t * 0.57 + v[1]) : 1 + 0.03 * Math.sin(t * 0.09 + v[0]) + 0.02 * Math.sin(t * 0.23 + v[1])), c: v[4] ? FLM : null }); } }
    if (MF.lamps && MF.dn()) for (const q of MF.lamps()) { const k = SC.depth(q.y), p = SC.toScreen(q.x, q.y - G.HERO_H * q.h * k, q.y), c = String(q.c).split(',').map(v => Math.pow(v / 255, 1.6) * 2.7), R = q.r * k * 1.5; LO.push({ X: p.x, Y: p.y, r: R * SC.zAt(q.y), x: q.x, g: q.y, R, I: Math.min(1.1, q.a * 1.5), c }); }
    return LO; };
  AX.pick = function (id) { const c = parse(id); if (c && MF.rainAt === id) { c.parts = ['rain']; c.fog = 0.28; c.wet = true; c.light = 'none'; if (MF.hold !== id) c.tone = 'rainy'; } if (c && MF.isNight() && OUTT.test(c.tone) && !MF.isN(id)) { c.light = 'none'; if (!/snow|storm|rainy/.test(c.tone) && c.parts[0] !== 'rain') c.parts = [c.parts.find(p => p !== 'dust' && p !== 'mote') || 'mote', 'fly']; }   /* 晚上：沒有日光、光束，多螢火蟲 */ MF.cur = c; MF.sid = id; MF.puffs = []; MF.rings = []; MF.hx = null; MF.flT = rnd(200, 500); MF.fl = 0; MF.dap = [];
    if (!c) return null; AX.wk = c.wind ? 2.2 : 1;
    if (c.light === 'dapple') for (let i = 0; i < 11; i++) MF.dap.push({ x: rnd(0, 1200), y: rnd(0.5, 0.95), w: rnd(34, 86), ph: rnd(0, 6.28), sp: rnd(0.6, 1.4) });
    return [c.parts, c.fog]; };
  /* ---------- 會動的背景（r3.871.0） ----------
   * a/m/marks.json：每張圖標好的窗 w、燈 l、水 a［種類, 流向 x, 流向 y, 多邊形］、會晃的 s［種類, 固定在上 t／下 b, 多邊形］，座標＝地圖座標。
   * 進圖時照這些畫成兩張小圖（寬 418），219 畫地圖時照它把那一小塊圖推來推去，不用另外畫東西：
   *   A＝水：範圍、流向 x、流向 y、流速（煙也走這裡）；B＝晃：地面晃多少、每塊自己的節拍、是不是草、立著的物件晃多少 */
  let MK = null, AN = null, anV = 0; const AW = 418, SPD = { m: 20, l: 64, s: 110, r: 170, f: 250 }, SAMP = { t: 0.46, g: 0.7, c: 0.32 };
  (function ldM(n) { fetch('a/m/marks.json?v=' + G.VER).then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => { MK = j; }).catch(() => { if (n < 3) setTimeout(() => ldM(n + 1), 4000); }); })(0);
  const mkId = id => { if (!MK || MK[id]) return id; const b = G.EXPLORE && G.EXPLORE.IMG[id]; if (b) return b; const m = id === SC.id && SC.img && /a\/m\/(\w+)\.webp/.exec(SC.img.src || ''); return m && MK[m[1]] ? m[1] : id; }; MF.marks = id => (MK && MK[mkId(id)]) || null;   /* 野外探索、祕境、試煉借用別張圖：照原圖的標記 */
  const boxB = (M, w, h, r) => { const T = new Float32Array(M.length), k = 1 / (2 * r + 1); for (let y = 0; y < h; y++) { let s = 0; const o = y * w; for (let x = -r; x <= r; x++) s += M[o + Math.max(0, Math.min(w - 1, x))]; for (let x = 0; x < w; x++) { T[o + x] = s * k; s += M[o + Math.min(w - 1, x + r + 1)] - M[o + Math.max(0, x - r)]; } } for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += T[Math.max(0, Math.min(h - 1, y)) * w + x]; for (let y = 0; y < h; y++) { M[y * w + x] = s * k; s += T[Math.min(h - 1, y + r + 1) * w + x] - T[Math.max(0, y - r) * w + x]; } } return M; };
  function animBuild(m, l, k, fi) { const W = SC.def.w, H = SC.def.h, w = AW, h = Math.round(AW * H / W), q = w / W, N = w * h, A = new Uint8Array(N * 4), B = new Uint8Array(N * 4), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true });
    const poly = (p, s) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) i ? g.lineTo(p[i] * q, p[i + 1] * q) : g.moveTo(p[0] * q, p[1] * q); g.closePath(); g.fill(); if (s) { g.lineWidth = s; g.lineJoin = 'round'; g.stroke(); } }, grab = () => g.getImageData(0, 0, w, h).data, cl = v => v < 0 ? 0 : v > 1 ? 1 : v;
    if (m.a) { g.fillStyle = '#fff'; for (const a of m.a) poly(a[3]); let d = grab(); const M = new Float32Array(N); for (let i = 0; i < N; i++) M[i] = d[i * 4 + 3] / 255; boxB(boxB(M, w, h, 2), w, h, 1);
      try { g.clearRect(0, 0, w, h); g.drawImage(SC.img, 0, 0, w, h); const e = grab(), K = new Float32Array(N).fill(1); const BC = []; for (let c = 0; c < 3; c++) { const T = new Float32Array(N); for (let i = 0; i < N; i++) T[i] = e[i * 4 + c]; BC.push(boxB(T, w, h, 9)); } const still = z => { for (let i = 0, j = 0; i < N; i++, j += 4) if (z[j + 3] > 8) { const d = Math.abs(e[j] - BC[0][i]) + Math.abs(e[j + 1] - BC[1][i]) + Math.abs(e[j + 2] - BC[2][i]); K[i] = 1 - cl((d - 34) / 24); } }; for (const a of m.a) { if (a[0] === 'm') { g.clearRect(0, 0, w, h); g.fillStyle = '#fff'; poly(a[3]); still(grab()); continue; } g.clearRect(0, 0, w, h); g.fillStyle = '#fff'; poly(a[3]); const z = grab(); let r = 0, b = 0, n = 0; for (let i = 0, j = 0; i < N; i++, j += 4) if (z[j + 3] > 128) { const y = (e[j] + e[j + 1] * 2 + e[j + 2]) / 4; r += e[j] - y; b += e[j + 2] - y; n++; } if (!n) continue; r /= n; b /= n; const l = Math.hypot(r, b); if (l < 14) { still(z); continue; } for (let i = 0, j = 0; i < N; i++, j += 4) if (z[j + 3] > 8) { const y = (e[j] + e[j + 1] * 2 + e[j + 2]) / 4; K[i] = cl((((e[j] - y) * r + (e[j + 2] - y) * b) / l + 12) / 10); } } boxB(K, w, h, 1); for (let i = 0; i < N; i++) M[i] *= K[i]; } catch (x) { }   /* 水裡的木樁、橋、船（顏色跟水相反）不跟著水動 */
      g.fillStyle = 'rgb(128,128,64)'; g.fillRect(0, 0, w, h);
      for (const [kd, fx, fy, p] of m.a) { g.fillStyle = g.strokeStyle = `rgb(${Math.round(fx * 127 + 128)},${Math.round(fy * 127 + 128)},${SPD[kd] || 64})`; poly(p, 9); } d = grab(); for (let i = 0, j = 0; i < N; i++, j += 4) { A[j] = cl((M[i] - 0.45) * 2.2) * 255; A[j + 1] = d[j]; A[j + 2] = d[j + 1]; A[j + 3] = d[j + 2]; } }
    /* 葉子：綠、黃綠而且有葉片細紋的地方（草皮、青苔石頭太平不算），不用標記也會輕輕晃；標記框裡的樹也照這個分出葉子跟樹幹、屋瓦 */
    let TX = null; const leaf = () => { const e = grab(), Y = new Float32Array(N), F = new Float32Array(N), D = new Float32Array(N); for (let i = 0, j = 0; i < N; i++, j += 4) { const r = e[j], G2 = e[j + 1], b = e[j + 2]; Y[i] = r * 0.3 + G2 * 0.59 + b * 0.11; F[i] = cl((G2 - r * 0.9) / 12) * cl((G2 - b - 12) / 22) * (e[j + 3] > 100 ? 1 : 0); } D.set(Y); boxB(D, w, h, 2); for (let i = 0; i < N; i++) D[i] = Math.abs(Y[i] - D[i]); boxB(D, w, h, 2); TX = new Float32Array(N); for (let i = 0; i < N; i++) { F[i] *= cl((D[i] - 3.5) / 4); TX[i] = cl((D[i] - 2.5) / 3.5); } return boxB(F, w, h, 1); };
    const sc = []; { m = m.s ? m : { a: m.a, s: [] }; const SG = new Float32Array(N), SO = new Float32Array(N), GR = new Float32Array(N), OA = l ? new Uint8Array(N) : null, mk = l && G.OCC.maskOf(l), hit = l ? l.o.map(() => 0) : null;
      const each = (o, fn) => { const s = 1 / q / 4, n = Math.ceil(o[3] * q), e = Math.ceil(o[2] * q); for (let j = 0; j < n; j++) for (let i = 0; i < e; i++) { const X = Math.round(o[4] * q) + i, Y = Math.round(o[5] * q) + j; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; if (mk.a[((o[1] >> 2) + Math.round(j * s)) * mk.w + (o[0] >> 2) + Math.round(i * s)] > 100) fn(Y * w + X); } };
      if (l) l.o.forEach((o, n) => each(o, i => { OA[i] = n + 1; })); let LG = null, LO = null, XG = null, XO = null; try { g.clearRect(0, 0, w, h); g.drawImage(SC.img, 0, 0, w, h); LG = leaf(); XG = TX; if (l) { g.clearRect(0, 0, w, h); for (const o of l.o) g.drawImage(l.im, o[0], o[1], o[2], o[3], o[4] * q, o[5] * q, o[2] * q, o[3] * q); LO = leaf(); XO = TX; } } catch (x) { } let UP = null; if (fi) { g.clearRect(0, 0, w, h); g.drawImage(fi, 0, 0, w, h); const e = grab(), R = new Float32Array(w); LG = new Float32Array(N); UP = new Float32Array(N); for (let y = h - 1; y >= 0; y--) for (let x = 0, i = y * w; x < w; x++, i++) { const f = LG[i] = cl((e[i * 4] - 10) / 235); R[x] = f > 0.25 ? R[x] + 1 : Math.max(0, R[x] - 2); UP[i] = f * (0.34 + 0.66 * Math.min(1, R[x] / 20)); } boxB(UP, w, h, 1); if (l) LO = LG; }   /* UP：離根越遠晃越多 */
      m.s.forEach(([kd, an, p], n) => { let x0 = w, y0 = h, x1 = 0, y1 = 0; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i] * q); x1 = Math.max(x1, p[i] * q); y0 = Math.min(y0, p[i + 1] * q); y1 = Math.max(y1, p[i + 1] * q); } x0 = Math.max(0, x0 | 0); y0 = Math.max(0, y0 | 0); x1 = Math.min(w, Math.ceil(x1)); y1 = Math.min(h, Math.ceil(y1)); if (x1 - x0 < 2 || y1 - y0 < 2) return; g.clearRect(0, 0, w, h); g.fillStyle = '#fff'; poly(p); const d = g.getImageData(x0, y0, x1 - x0, y1 - y0).data, bw = x1 - x0, bh = y1 - y0; let a = 0, b = 0; const C = {}; if (OA) for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) if (d[(j * bw + i) * 4 + 3] > 128) { a++; const z = OA[(y0 + j) * w + x0 + i]; if (z) { b++; C[z] = (C[z] || 0) + 1; } } for (const z in C) if (C[z] / a >= 0.25) hit[z - 1] = 1;   /* 這塊標記主要落在哪個物件上，那個物件才晃（樹蓋到屋角，屋子不晃） */
        const onO = OA && b > 0, onG = !OA || kd === 'g' || b / Math.max(1, a) < 0.3, ph = (n * 0.382 + 0.13) % 1 * 255, am = SAMP[kd] || 0.4;   /* 圖已拆開時：樹、布大多在物件上，就只晃物件，後面的地面不動 */
        for (let j = 0; j < bh; j++) { const t = an === 't' ? j / bh : 1 - j / bh, u = am * (kd === 't' ? 0.15 + 0.85 * t : Math.pow(t, 1.3)); for (let i = 0; i < bw; i++) { const v = d[(j * bw + i) * 4 + 3] / 255; if (v < 0.02) continue; const e = (y0 + j) * w + x0 + i, z = u * v, zg = kd === 't' && LG ? z * (0.2 + 0.8 * Math.max(LG[e], XG[e] * (fi ? 0.3 : 0.85))) : kd === 'g' && XG ? z * (0.15 + 0.85 * Math.max(XG[e], LG[e])) : z, zo = kd === 't' && LO ? z * (0.15 + 0.85 * Math.max(LO[e], XO[e] * (fi ? 0.2 : 0.6))) : z; if (onG && zg > SG[e]) { SG[e] = zg; B[e * 4 + 1] = ph; } if (onO && zo > SO[e]) { SO[e] = zo; B[e * 4 + 1] = ph; } if (kd === 'g' && v * t > GR[e]) GR[e] = v * t; } } });
      for (let i = 0; i < N; i++) { const z = UP ? UP[i] * 0.4 : LG ? LG[i] * 0.24 : 0; if (z > SG[i] && A[i * 4] < 20) SG[i] = z; if (UP && UP[i] * 0.7 > GR[i]) GR[i] = UP[i] * 0.7; if (LO) { const y = UP ? UP[i] * 0.4 : LO[i] * 0.24; if (y > SO[i]) SO[i] = y; } } if (LO) l.o.forEach((o, n) => { let a = 0, b = 0; each(o, i => { a++; if (LO[i] > 0.5) b++; }); if (a && b / a > 0.03) hit[n] = 1; });
      boxB(SG, w, h, 2); boxB(SO, w, h, 1); boxB(GR, w, h, 2); for (let i = 0; i < N; i++) { B[i * 4] = cl(SG[i]) * 255; B[i * 4 + 2] = cl(GR[i]) * 255; B[i * 4 + 3] = cl(SO[i]) * 255; }
      if (l) sc.push(...hit); }
    return { k, A, B, w, h, W, H, sc, v: ++anV }; }
  /* 現在這張圖的動態資料；沒標＝null */
  let FM = { k: '', im: null };
  MF.animOf = () => { const id = SC.id, m = MF.marks(id) || {}; if (!MK || !SC.def || SC.def.loop || !SC.img || !SC.img.width) return null; const l = G.OCC && G.OCC.on ? G.OCC.on(id) : null, k = id + (l ? '|' + (l.id || id) : ''); if (AN && AN.k === k) return AN; const fk = m.f ? mkId(id) : ''; if (fk && FM.k !== fk) { const F = FM = { k: fk, im: null }, i = new Image(); i.onload = () => { F.im = i; }; i.onerror = () => { F.im = 0; }; i.src = 'a/m/w/' + fk + '.webp?v=' + G.VER; } if (fk && FM.im === null) return null; const t0 = performance.now(); try { AN = animBuild(m, l, k, fk ? FM.im : null); AN.ms = performance.now() - t0; } catch (x) { console.warn('anim', x); AN = { k, none: 1 }; } return AN; };   /* 圖換了（白天／晚上、毀壞／重建）版面一樣，不重算 */
  /* ---------- 2. 花瓣 ---------- */
  const mk = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
  let PET = null;
  function petals() { if (PET) return PET; PET = ['#f6c9d6', '#f9dbe4', '#eeb4c6', '#fbe8ee', '#f3bccd'].map(col => mk(18, 20, (g, w, h) => { g.translate(w / 2, h / 2); const s = 7.5;
      g.beginPath(); g.moveTo(0, s * 1.15); g.bezierCurveTo(s * 1.1, s * 0.4, s * 0.9, -s * 0.9, s * 0.22, -s * 1.1); g.lineTo(0, -s * 0.78); g.lineTo(-s * 0.22, -s * 1.1); g.bezierCurveTo(-s * 0.9, -s * 0.9, -s * 1.1, s * 0.4, 0, s * 1.15); g.closePath();
      const gr = g.createLinearGradient(0, s, 0, -s); gr.addColorStop(0, '#fff4f6'); gr.addColorStop(1, col); g.fillStyle = gr; g.fill(); g.strokeStyle = 'rgba(214,130,160,.45)'; g.lineWidth = 0.6; g.stroke(); })); return PET; }
  if (AX.E && AX.E.leaf) AX.E.petal = Object.assign({}, AX.E.leaf, { n: 14, make(p, init) { AX.E.leaf.make(p, init); p.img = pick(petals()); p.s *= 0.85; p.vy *= 0.75; } });
  /* ---------- 3. 色調：[混合, 顏色, 濃度, 暗角] ---------- */
  /* r3.340.0：色調改成一張快取圖（色調＋暗角合成、1/4 解析度、一般疊色），每格只貼 1 次；[色, 濃度, 暗角] */
  const TONE = { day: [null, 0, 0.1], warm: ['255,190,130', 0.2, 0.12], dusk: ['255,178,130', 0.18, 0.26], night: ['96,110,165', 0.2, 0.32], night2: ['70,84,140', 0.46, 0.34],   /* night2＝白天的圖當成天黑用（神社收容） */
    cave: ['104,104,130', 0.15, 0.4], under: ['115,78,140', 0.16, 0.4], storm: ['112,128,160', 0.2, 0.3], overcast: ['178,186,194', 0.14, 0.16], rainy: ['92,108,132', 0.4, 0.3],
    snow: [null, 0, 0.1], sky: [null, 0, 0.08], swamp: ['128,160,112', 0.16, 0.28], violet: ['140,114,178', 0.16, 0.32],
    interior: ['196,148,100', 0.12, 0.32], cool: ['146,162,186', 0.12, 0.18], dawn: ['255,200,175', 0.2, 0.12],
    yakou: ['18,30,92', 0.6, 0.6], story: ['18,28,84', 0.68, 0.62] };   /* r3.786.0：story＝劇情夜晚（白天的圖在夜晚劇情時壓暗） */   /* r3.745.0：百鬼夜行之夜（白天的村子壓成深夜） */
  let TC = null, tcK = '';
  function toneTex(tn, w, h) { const T = TONE[tn] || TONE.day, k = tn + w + 'x' + h; if (TC && tcK === k) return TC; tcK = k;
    TC = mk(Math.ceil(w / 4), Math.ceil(h / 4), (g, W, H) => { if (T[0]) { const br = tn === 'warm' || tn === 'dawn', d = T[0].split(',').map(v => Math.round(v * (br || tn === 'yakou' ? 1 : 0.45))); if (br) g.globalAlpha = T[1] * 0.45; else g.globalAlpha = T[1] * 0.9; g.fillStyle = `rgb(${d})`; g.fillRect(0, 0, W, H); }   /* 一般疊色（最省）：暗化色＝原色 ×0.45 */
      if (T[2] > 0) { g.globalAlpha = T[2]; const r = Math.hypot(W, H) / 2, gr = g.createRadialGradient(W / 2, H * 0.55, r * 0.45, W / 2, H * 0.55, r); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); } }); return TC; }
  /* r3.340.0：自動畫質——自己量每格時間；連續卡就降一級、順很久再升一級。0 全開／1 關光束光斑日光、粒子 ×0.7、霧 3 條／2 關霧、粒子 ×0.5、貼圖中品質／3 關色調、粒子 ×0.3；合戰中至少 2 級 */
  const AQ = G.AQ = { lv: 0, min: 0, ema: 16.7, bad: 0, good: 0, last: 0, upT: -1e9, hold: 0 }, AQK = [1, 0.7, 0.5, 0.3], AQF = [5, 3, 0, 0];
  function aqSet(lv) { lv = Math.max(AQ.min, Math.min(3, lv)); if (lv === AQ.lv) return; AQ.lv = lv; AX.aqK = AQK[lv]; AX.fogN = AQF[lv]; AX.sid = null;
    if ('ontouchstart' in window) { const cap = lv >= 2 ? 1.25 : 0; if ((G.DPRCAP || 0) !== cap) { G.DPRCAP = cap || undefined; if (G.resize) G.resize(); } } }   /* r3.350.0：手機 2 級起解析度降到 1.25 倍 */
  (function aqLoop(ts) { if (AQ.last) { const dt = Math.min(100, ts - AQ.last); AQ.ema += (dt - AQ.ema) * 0.05;
      if (G.mode === 'play' && !document.hidden && !AQ.lock) { if (AQ.ema > (G.GLR && G.GLR.on ? 30 : 25)) { AQ.good = 0; if (++AQ.bad > (G.GLR && G.GLR.on ? 150 : 90)) { AQ.bad = 0; if (AQ.lv < 3 && ts - AQ.upT < 60000) AQ.hold = 1; aqSet(AQ.lv + 1); } } else if (AQ.ema < 14 && !AQ.hold) { AQ.bad = 0; if (++AQ.good > 1200) { AQ.good = 0; if (AQ.lv > AQ.min) { AQ.upT = ts; aqSet(AQ.lv - 1); } } } else { AQ.bad = Math.max(0, AQ.bad - 1); } } }   /* r3.349.0：升級要更順（<14ms 持續 20 秒）；升級後 60 秒內又卡＝這台撐不住，本次遊戲不再升（避免順→升→卡→降一直循環） */
    AQ.last = ts; const gq = G.SAVE && G.SAVE.data && G.SAVE.data.gfx, m = Math.max(G.WARLITE && G.WARLITE() ? 3 : G.KZA() && G.KZA().c && !G.KZA().c.done ? 2 : 0, gq === 0 ? 2 : gq === 1 ? 1 : 0);   /* r3.349.0：設定「畫質」低＝至少 2 級、中＝至少 1 級 */   /* 合戰中至少 2 級 */ if (m !== AQ.min) { AQ.min = m; if (AQ.lv < m) aqSet(m); else if (!m && AQ.lv) { AQ.good = 0; } } requestAnimationFrame(aqLoop); })(0);
  AX.aqK = 1; AX.fogN = 5; AQ.set = aqSet; if ('ontouchstart' in window) setTimeout(() => { if (!(G.GLR && G.GLR.ok) && AQ.lv < 1) aqSet(1); }, 2500);   /* r3.349.0：手機開局 1 級（不畫日光／光束／樹影光斑，這三層是全螢幕疊加） */
  /* 2 級起圖片縮放改「中」品質（高品質在手機是三次插值，大量貼圖時很貴） */
  (function hkR() { if (!G.render) return setTimeout(hkR, 60); const r0 = G.render; G.render = function () { if (AQ.lv >= 2) G.ctx.imageSmoothingQuality = 'medium'; return r0.apply(this, arguments); }; })();
  let RAY = null;
  function ray() { return RAY || (RAY = mk(64, 512, (g, w, h) => { const gx = g.createLinearGradient(0, 0, w, 0); gx.addColorStop(0, 'rgba(255,240,205,0)'); gx.addColorStop(0.5, 'rgba(255,240,205,1)'); gx.addColorStop(1, 'rgba(255,240,205,0)'); g.fillStyle = gx; g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'destination-in'; const gy = g.createLinearGradient(0, 0, 0, h); gy.addColorStop(0, 'rgba(0,0,0,1)'); gy.addColorStop(0.7, 'rgba(0,0,0,.35)'); gy.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gy; g.fillRect(0, 0, w, h); })); }
  /* ---------- 4. 地面材質：[顏色, 揚塵量] ---------- */
  const GROUND = { dirt: ['190,152,108', 1], stone: ['172,166,157', 0.55], sand: ['220,200,160', 1.2], snow: ['244,246,250', 1.2], wood: ['206,188,152', 0.35], mud: ['112,94,72', 0.7], water: ['220,235,245', 0], grass: ['170,160,110', 0.5] };
  const W = () => G.LW, Hh = () => G.LH, KEEP = { yakou: 1, night2: 1 };   /* 劇情需要的夜色：天候關掉、最低畫質也要畫 */
  function puff(x, y, n, big, dir) { const c = MF.cur; if (!c) return; const gd = GROUND[c.ground] || GROUND.dirt, k = (G.FXK || 1) * lvl();
    if (c.wet) { if (MF.rings.length < 30) MF.rings.push({ x, y, t: 0, L: big ? 32 : 24, r: big ? 34 : 20, d: Array.from({ length: big ? 5 : 2 }, () => [rnd(-1.6, 1.6) + (dir || 0) * 0.8, rnd(-3.2, -1.6)]) }); if (c.ground === 'water' || c.ground === 'mud') return; }
    const m = Math.round(n * gd[1] * Math.max(0.5, k)); for (let i = 0; i < m && MF.puffs.length < 70; i++) MF.puffs.push({ x: x + rnd(-6, 6), y: y + rnd(-2, 2), vx: ((dir || 0) * rnd(0.3, 1.2) + rnd(-0.5, 0.5)) * (big ? 1.6 : 1), vy: rnd(-0.45, -0.1), s: rnd(9, 15) * (big ? 1.6 : 1), t: 0, L: rnd(28, 44) * (big ? 1.3 : 1), col: gd[0], a: c.ground === 'snow' ? 0.7 : 0.55 }); }
  MF.puff = puff;
  /* ---------- 每格更新 ---------- */
  function step() { const c = MF.cur; if (!c || SC.id !== MF.sid || lvl() <= 0) return; const H = G.H;
    if (H && H.x !== undefined) { if (MF.hx === null) { MF.hx = H.x; MF.hy = H.y; } const d = Math.hypot(H.x - MF.hx, H.y - MF.hy); if (d < 30) MF.acc += d; MF.hx = H.x; MF.hy = H.y;
      const gap = H.run ? 24 : 32; if (MF.acc > gap) { MF.acc = 0; puff(H.x - (H.face || 1) * 4, H.y, H.run ? 3 : 2, false, -(H.face || 1)); }
      if (d > 1.6 && d < 30) MF.mvN = Math.min(60, (MF.mvN || 0) + 1); else if (d < 0.4 && MF.mvN) { if (MF.mvN > 16) puff(H.x + (H.face || 1) * 7, H.y + 1, 5, false, (H.face || 1) * 1.5); MF.mvN = 0; } }   /* 跑一段突然停住：腳前揚一小撮塵 */
    for (let i = MF.puffs.length - 1; i >= 0; i--) { const p = MF.puffs[i]; p.t++; p.x += p.vx; p.y += p.vy; p.vx *= 0.94; p.vy *= 0.96; if (p.t > p.L) MF.puffs.splice(i, 1); }
    for (let i = MF.rings.length - 1; i >= 0; i--) if (++MF.rings[i].t > MF.rings[i].L) MF.rings.splice(i, 1);
    if (c.flash) { if (MF.fl > 0) MF.fl--; if (--MF.flT <= 0) { MF.fl = 22; MF.flT = rnd(360, 840); } } }
  /* ---------- 畫 ---------- */
  /* 晚上的火盆、火把（93 攻寨）：地上一圈暖光＋火本身的亮光 */
  function lamps9(ctx, w, h, t, Z) { let L = MF.lamps ? MF.lamps() : []; if (MF.dn() && !hdn()) { const D = lampSet(); if (D) L = L.concat(D.l.map(v => ({ x: v[0], y: G.OCC && G.OCC.spot ? G.OCC.spot(v[0], v[1]).g : v[1], r: v[2] * 0.7, h: 0.5, a: 0.4 * v[3] * MF.dark(), c: '255,176,92' }))); } if (!L.length) return; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.imageSmoothingQuality = 'low'; for (const q of L) { const k = SC.depth(q.y) * SC.zAt(q.y), p = SC.toScreen(q.x, q.y), r = q.r * k * (1 + 0.05 * Math.sin(t * 0.11 + q.x)); if (p.x < -r || p.x > w + r || p.y < -r || p.y > h + r) continue; const g = AX.glow(q.c); ctx.globalAlpha = q.a; ctx.drawImage(g, p.x - r, p.y - r * 0.42, r * 2, r * 0.84); ctx.globalAlpha = q.a * 0.8; const v = r * 0.5; ctx.drawImage(g, p.x - v, p.y - G.HERO_H * q.h * k - v, v * 2, v * 2); } ctx.restore(); }
  const hdn = () => { const R = G.GLR && G.GLR.hd; return !!(R && R.on && R.ntk > 0); };   /* 這一格的夜色由 219 算 */
  function draw() { const c = MF.cur, ok = c && SC.id === MF.sid, dk = MF.dark(), dn = dk > 0.02, hn = dn && hdn(), ka = MF.nt === SC.id && MF.nk || dk; if (dn && !hn && (!ok || lvl() <= 0)) { const w = W(), h = Hh(), c9 = G.ctx; c9.save(); c9.globalAlpha = ka; c9.drawImage(toneTex('story', w, h), 0, 0, w, h); c9.restore(); lamps9(c9, w, h, G.t || 0, SC.view().Z); return; }   /* 劇情夜晚：沒有登記天候的圖（終章）、天候關掉也要暗下來 */
    if (!ok) return; const ctx = G.ctx, w = W(), h = Hh(), t = G.t || 0, V = SC.view(), Z = V.Z;
    if (KEEP[c.tone] && (lvl() <= 0 || (AQ.lv >= 3 && c.tone === 'yakou'))) { ctx.save(); ctx.globalAlpha = 1; ctx.imageSmoothingQuality = 'low'; ctx.drawImage(toneTex(c.tone, w, h), 0, 0, w, h); ctx.restore(); if (lvl() <= 0) { lamps9(ctx, w, h, t, Z); return; } }   /* r3.745.0：百鬼夜行的夜色是劇情需要，天候關掉／最低畫質也要畫 */
    if (lvl() <= 0) return;
    /* 地面：塵、水圈（世界座標換畫面） */
    if (MF.puffs.length || MF.rings.length) { const gw = AX.glow; for (const p of MF.puffs) { const k = SC.depth(p.y), q = SC.toScreen(p.x, p.y), s = p.s * (1 + p.t / p.L * 1.4) * k * SC.zAt(p.y), a = p.a * Math.min(1, p.t / 4) * (1 - p.t / p.L);
        ctx.globalAlpha = a; const g = gw(p.col); ctx.drawImage(g, q.x - s, q.y - s * 0.7, s * 2, s * 1.4); }
      ctx.lineWidth = 1; for (const r of MF.rings) { const k = SC.depth(r.y), q = SC.toScreen(r.x, r.y), u = r.t / r.L, R = (2 + u * r.r) * k * SC.zAt(r.y), X = q.x, Y = q.y;
        ctx.globalAlpha = 0.7 * (1 - u); ctx.lineWidth = 1.4; ctx.strokeStyle = '#e6f0f8'; ctx.beginPath(); ctx.ellipse(X, Y, R, R * 0.3, 0, 0, 6.283); ctx.stroke();
        if (u < 0.6) { ctx.fillStyle = '#eef6ff'; for (const d of r.d) { const f = r.t; ctx.globalAlpha = 0.7 * (1 - u / 0.6); ctx.beginPath(); ctx.arc(X + d[0] * f * 0.7, Y + d[1] * f * 0.7 + 0.09 * f * f, 1.3, 0, 6.283); ctx.fill(); } } }
      ctx.globalAlpha = 1; }
    /* 色調＋暗角 */
    const tn = dn ? 'story' : c.tone;   /* r3.786.0：劇情夜晚優先（低畫質也畫，只有一層） */
    if (!hn && (AQ.lv < 3 || tn === 'story' || tn === 'night2') && TONE[tn] && TONE[tn][0]) { ctx.save();   /* 白天／雪／高空不畫（只有很淡的暗角，省一層全螢幕） */ ctx.globalAlpha = tn === 'story' ? ka : 1; ctx.imageSmoothingQuality = 'low'; ctx.drawImage(toneTex(tn, w, h), 0, 0, w, h); ctx.restore(); }
    /* 光（自動畫質 1 級起關掉日光／光束／光斑） */
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.imageSmoothingQuality = 'low'; if (AQ.lv === 0 && !dn && !(G.GLR && G.GLR.hd && G.GLR.hd.on)) {
    if (c.light === 'sun' || c.light === 'ray') { const r = w * 0.36, g = AX.glow('255,232,180'); ctx.globalAlpha = 0.16 + 0.02 * Math.sin(t * 0.01); ctx.drawImage(g, -r * 0.7, -r * 0.8, r * 2, r * 1.6); }   /* 日光只畫左上角（面積約原本 40%） */
    if (c.light === 'ray') { const R = ray(); for (let i = 0; i < 5; i++) { const x0 = w * (0.08 + i * 0.19) + Math.sin(t * 0.004 + i * 1.7) * 18, a = 0.08 + 0.05 * Math.sin(t * 0.007 + i * 2.3);
        ctx.save(); ctx.translate(x0, -20); ctx.rotate(-0.42); ctx.globalAlpha = Math.max(0.015, a); ctx.drawImage(R, -(22 + i * 7 % 18), 0, 44 + i * 9 % 30, h * 1.35); ctx.restore(); } }
    if (c.light === 'dapple' && MF.dap.length) { const g = AX.glow('255,236,190'), cx = SC.cam.x * Z; for (const d of MF.dap) { const x = ((d.x - cx) % (w + 200) + w + 200) % (w + 200) - 100, y = h * d.y, a = 0.07 + 0.05 * Math.sin(t * 0.012 * d.sp + d.ph);
        ctx.globalAlpha = a; ctx.drawImage(g, x - d.w / 2, y - d.w * 0.18, d.w, d.w * 0.36); } }
    } if (c.hero && !(SC.def && SC.def.dark) && G.H && G.H.x !== undefined) { const H = G.H, k = SC.depth(H.y), q = SC.toScreen(H.x, H.y - G.HERO_H * 0.45 * k, H.y), r = G.HERO_H * 1.3 * k * Z;
      ctx.globalAlpha = 0.16; ctx.drawImage(AX.glow('255,222,170'), q.x - r, q.y - r, r * 2, r * 2); }
    lamps9(ctx, w, h, t, Z);
    ctx.restore();
    /* 遠雷：兩下閃，亮度壓低 */
    if (c.flash && MF.fl > 0) { const f = MF.fl, a = f > 16 ? (f - 16) / 6 : f > 10 ? 0 : f > 2 ? (f - 2) / 8 * 0.7 : 0; if (a > 0) { ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = a * 0.22; ctx.fillStyle = '#dfe6ff'; ctx.fillRect(0, 0, w, h); ctx.restore(); } } }
  /* ---------- 掛點 ---------- */
  (function hk() { if (!SC.end || !G.UI || !G.UI.step || !AX.pick) return setTimeout(hk, 60);
    const e0 = SC.end; SC.end = function () { if (AX.on && G.mode === 'play' && SC.id) { const ctx = G.ctx; ctx.save(); ctx.setTransform(G.cv.width / G.LW, 0, 0, G.cv.height / G.LH, 0, 0); try { draw(); } catch (x) { if (!MF.err) { MF.err = 1; console.warn('mapfx', x); } } ctx.restore(); } if (MF.nt && MF.nt === SC.id && G.mode === 'play') { if (MF.over) MF.over(); if (G.AMB && G.AMB.drawBubs) G.AMB.drawBubs(SC.view().Z); } return e0.apply(this, arguments); };
    const s0 = G.UI.step; G.UI.step = function () { const r = s0.apply(this, arguments); if (AX.on && G.mode === 'play' && SC.id && !(G.MENU && G.MENU.open)) try { step(); } catch (x) { if (!MF.err2) { MF.err2 = 1; console.warn('mapfx step', x); } } return r; }; })();
  /* r3.340.0：合戰中同一格命中超過 5 下（大砲、火矢雨等範圍傷害）→ 第 6 下起不出傷害數字、白閃、地面圈、音效、揚塵（G.AOE 給 206／208／214／216 判斷） */
  let hfT = -1, hfN = 0;
  (function hkD() { if (!G.damageOni) return setTimeout(hkD, 60); const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { if (G.t !== hfT) { hfT = G.t; hfN = 0; }
      const over = !!G.KZA() && ++hfN > 5, h0 = e && e.hp, n0 = G.NUMS ? G.NUMS.length : 0, fl0 = e ? e.flash || 0 : 0; let r;
      if (over) { G.AOE = 1; try { r = d0.apply(this, arguments); } finally { G.AOE = 0; } if (G.NUMS && G.NUMS.length > n0) G.NUMS.length = n0; if (e && e.flash > fl0) e.flash = fl0; return r; }
      r = d0.apply(this, arguments);
      try { if (AX.on && MF.cur && lvl() > 0 && e && e.hp < h0 && e.x !== undefined) { const src = (opt && opt.party) || G.H, dir = src ? (Math.sign(e.x - src.x) || 1) : 0; puff(e.x, e.y, big ? 5 : 2, !!big, dir); } } catch (x) { /* 揚塵失敗不影響傷害 */ }
      return r; }; })();
  /* r3.786.0：劇情夜晚。對話開頭的旁白寫「夜裡／深夜／夜深了／入夜…」，而這張圖本身是白天 → 對話期間（含對話後接著打的那一場）整張圖壓成夜色；
     對話結束、該場的敵人清完（或離開這張圖）就恢復。夢境、回憶不算。已經是夜晚的圖（夜間底圖、夜色調）不重複處理。 */
  { const NIGHT = /^（[^）]{0,10}(夜裡|深夜|夜深|入夜|夜晚|晚上|今晚|夜風|夜空|月下|十五的夜|古都的夜|隔天夜裡)/, NOT = /夢|回憶|想起|那年|以前|小時候|（夜巡之酒/;
    /* 旁白開頭寫「傍晚／黃昏」「天亮／清晨」「白天／中午」→ 那段對話照那個時刻的光（MF.at）；任務步驟寫的 → 站到那張圖就是（MF.sa） */
    const AT = [[/傍晚|黃昏|日落|夕陽/, 9.1], [/天快亮|天亮前/, 19.9], [/天亮|天剛亮|清晨|早上|日出/, 0.9], [/白天|中午|正午|午後|太陽/, 4]], atOf = t => { t = String(t || '').replace(/諸神黃昏/g, ''); for (const [re, m] of AT) if (re.test(t)) return m; return null; };
    const listAt = L => { if (!Array.isArray(L)) return null; for (let i = 0; i < Math.min(3, L.length); i++) { const l = L[i], t = l && typeof l.text === 'string' && !l.who ? l.text : ''; if (!t || t[0] !== '（' || NOT.test(t.slice(0, 14))) continue; const m = atOf(t.slice(0, 13)); if (m !== null) return m; } return null; };
    const isNightMap = id => MF.isN(id) || (id === 'hub_mountain' && G.XE && G.XE.pend && G.XE.pend());
    const nightList = L => { if (!Array.isArray(L)) return false; for (let i = 0; i < Math.min(3, L.length); i++) { const l = L[i]; const t = l && typeof l.text === 'string' ? l.text : ''; if (!t || (l.who && l.who !== '')) continue; if (NIGHT.test(t) && !NOT.test(t.slice(0, 14))) return true; } return false; };
    /* 任務這一步本身寫明是夜裡（例：「入夜後，去看看小雪」），旁白沒寫也算 */
    const nightStep = () => { try { const g = G.QST && G.QST.guide && G.QST.guide(); return !!(g && /入夜|夜裡|深夜|夜深|今晚|夜晚/.test((g.text || '').replace(/古都・夜晚/g, ''))); } catch (x) { return false; } };
    { const RE = /入夜|夜裡|深夜|夜深|今晚|夜晚|半夜|月夜|守夜|宵禁/; MF.snFor = id => { try { const Q = G.QST, q = Q && Q.pinned && Q.pinned(), s = q && (G.SAVE.data.qs || {})[q.id], t = s && !s.done && q.steps[s.s]; return !!(t && t.map === id && MF.stepN(t)); } catch (x) { return false; } }; MF.stepN = st => !!(st && RE.test(String(st.text || '').replace(/古都・夜晚/g, ''))); let n9 = 0; const f = () => { const S = G.STORY; if (!S || !S.step) return setTimeout(f, 80); const s0 = S.step.bind(S); S.step = function () { s0(); if (++n9 % 20) return; const id = SC.id; MF.sn = MF.snFor(id) && !isNightMap(id) ? id : null; MF.sa = null; if (!MF.sn) try { const Q = G.QST, q = Q && Q.pinned && Q.pinned(), s = q && (G.SAVE.data.qs || {})[q.id], t = s && !s.done && q.steps[s.s], m = t && t.map === id ? atOf(t.text) : null; if (m !== null) MF.sa = { id, m }; } catch (x) {} }; }; f(); }
    let base = null, idle = 0, ai = 0;
    (function hk() { const D = G.DLG; if (!D || !D.start || !G.STORY || !G.STORY.step) return setTimeout(hk, 80);
      const st0 = D.start.bind(D); D.start = function (L) { try { const m9 = listAt(L); if (m9 !== null && MF.hold !== SC.id && !isNightMap(SC.id)) { MF.nt = null; MF.at = { id: SC.id, m: m9 }; ai = 0; } else if (!MF.nt && (nightList(L) || nightStep()) && !isNightMap(SC.id)) { MF.nt = SC.id; base = new Set(G.E); idle = 0; MF.at = null; } } catch (x) {} return st0.apply(this, arguments); };
      const sp0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { sp0(); if (MF.at) { if (MF.at.id !== SC.id) MF.at = null; else if (G.DLG.list || G.STORY.cut || SC.trans) ai = 0; else if (++ai > 90) MF.at = null; } if (!MF.nt) return; if (MF.nt !== SC.id) { MF.nt = null; base = null; return; } if (MF.hold === SC.id) { idle = 0; return; }   /* r3.847.0：hold＝整段任務都是夜裡（356 S.sky） */
        const fight = G.E.some(e => !base.has(e) && !e.ally && e.st !== 'dead' && e.hp > 0) || (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) || (G.QWAVE && G.QWAVE.on);
        if (G.DLG.list || G.STORY.cut || SC.trans || fight) { idle = 0; return; } if (++idle > 90) { MF.nt = null; base = null; } }; })();
    /* r3.847.0：任務現場的天色：night 夜裡、rain 下雨（null＝恢復這張圖原本的） */
    MF.sky = o => { MF.nk = o && o.k || 0; const n = o && o.night ? SC.id : null, r = o && o.rain ? SC.id : null; if (MF.hold !== n) { MF.hold = n; MF.nt = n; base = n ? new Set(G.E) : null; } if ((MF.rainAt || null) !== r) { MF.rainAt = r; AX.heavy = r && !n ? 1 : 0; AX.sid = null; } };
    MF.night = on => { MF.nk = 0; MF.nt = on ? SC.id : null; base = new Set(G.E); idle = 0; }; }
})();
