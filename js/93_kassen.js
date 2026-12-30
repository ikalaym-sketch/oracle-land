/* ==========================================================================
 * 神諭之地 重製版 — 93_kassen.js
 * Version : r3.875.0  (2026-12-31)　所有地圖屋簷滴水、室內不再下雨；攻寨守軍看到人就動；道場升段改成只看任務（新增 8 件）、第一次見面重做、劍豪來訪有事做；稱呼修正；怪物分配、第 5 章鬼王加大；河岸町小路
 * 舊版    : r3.867.0  (2026-12-30)　人物站位、名牌與對話修正；21 位居民換新圖（頭身比例修正，阿紺、平八的娘、阿鈴、阿春、權太、小太郎、小六改用自己的圖，小六加半身像）；神木大小；外傳隊友台詞；測試頁新增立體模型感開關（預設關）
 * 舊版    : r3.858.0  (2026-12-28)　第 11 章照新順序（分藥、送亡魂、小雪失蹤、後山遺物、下黃泉）；漲潮重做、避潮台用得到；奪回兩岸城改 8 波；潮汐祭重做；同一張圖一次只打一件；說話與打鬥的人原地交接、同一人不再站兩個；普攻漏傷害補回；轉生後外傳不再直接開
 * 舊版    : r3.857.0  (2026-12-28)　修正對話重複播兩次、任務一次跳兩步；對話中同一個人不再站兩個；月夜城合戰第二波可以打完
 * 舊版    : r3.854.0  (2026-12-27)　物件不再補成人（渡口的船頭、漁網、攤子）；船頭的紙人移到岸邊、追的時候有標記和箭頭；八岐大蛇秒殺打不死；巡山排到回禮之後、鎌鼬長兄會幫忙打；拿掉城北多餘的告示
 * 舊版    : r3.853.0  (2026-12-26)　攻寨重新設計：白天／晚上、五波增援、士兵會被打與退回本陣、本陣旗、撞門車會壞；任務人物遇妖怪躲避與退後；任務點不再多補人；天下爭霸卡片文字小修
 * 變更    : r3.49.0 新增。合戰「守家」（依 2026-11-17_1705_KASSEN_PLAN_v1）。
 *           ・兩張合戰專屬地圖：紅葉河原 WAR_MOMIJI（白天，守本陣）、月夜城 WAR_MOON（夜晚，守城門）。
 *           ・流程：布陣 30 秒（可提前開戰）→ 8 波（波間休息 15 秒，可修理／建造）→ 第 8 波敵大將；
 *             據點血量歸零或主角第 2 次倒下＝失敗；守過 8 波或打倒敵大將＝勝利。
 *           ・出兵：6 兵種（槍／盾／弓／鐵砲／忍者／武者），帶 4 種上場（布陣時可換），花兵糧出一隊 3 人（Lv5 4 人），同時最多 12 名。
 *           ・建造：8 個建造點，6 種防禦物（馬防柵／逆茂木／竹束／物見櫓／大筒／篝火），有血量、損壞圖、毀壞殘骸。
 *           ・攻城兵器：破城槌（4 兵推）、攻城梯（第 5 波起，忍者爬下）、竹束車（後方鐵砲兵正面打不到）、敵陣大筒（落點預警）。
 *           ・兵糧：開場 300、每秒 +3、殺敵 +10／精英 +40、地上兵糧袋要主角撿。軍功（文字顯示）：升級、合戰商店。
 *           ・軍奉行（兩岸城）：兵種 Lv1～5、防禦物 Lv1～2、家紋 8 種（我方藍、敵方紅，旗與背旗疊家紋）。
 * 存檔    : G.SAVE.data.kz = { gk:軍功, lv:{兵種:等級}, dl:{防禦:等級}, kamon:0～7, sel:[4 兵種], clr:{地圖_難度:1} }
 * 依賴    : 03_actors（spawnOni／damageOni／oniStep／drawOni／bodyX）、22_event（EV）、23_warp（WARP）、76_vfx／86_fx2（VX.s2／draw2／x2）、
 *           48_occlude（OCC.add 排序）、49_party（PARTY.tap）、20_npc（AMB）。
 * ========================================================================== */
'use strict';
(function () {
  const ctx = G.ctx, SC = G.SC, H = G.H, A = G.ANIM, VX = G.VX, C = G.C, TK = 1000 / 60, HH = () => G.HERO_H, S = y => SC.depth(y);
  const rnd = a => a[Math.floor(Math.random() * a.length)], R = (a, b) => a + Math.random() * (b - a), dist = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 1.4);
  const KS = () => { const s = G.SAVE.data; if (!s.kz) s.kz = { gk: 0, lv: {}, dl: {}, kamon: 0, sel: null, clr: {} }; return s.kz; };
  const P = () => (G.AMB ? G.AMB.P() : 1);
  /* ---------- 定義 ---------- */
  const UNIT = {
    spear: { n: '槍足輕', u: 'yaribushi', ico: 'ico_unit_spear', cost: 60, cd: 360, hp: 9, atk: 0.16, reach: 60, sp: 1.3, p: 1, sk: '槍衾：衝過來的敵人受 2 倍傷害' },
    shield: { n: '盾足輕', u: 'doma_shield_soldier', ico: 'ico_unit_shield', cost: 80, cd: 480, hp: 18, atk: 0.08, reach: 56, sp: 1.15, p: 4, sk: '盾壁：吸引附近敵人，身後我方受傷減半' },
    bow: { n: '弓足輕', u: 'ashiyumi', ico: 'ico_unit_bow', cost: 70, cd: 360, hp: 5, atk: 0.13, reach: 270, sp: 1.2, p: 1, rg: 1, sk: '火矢：命中點燃敵人' },
    gun: { n: '鐵砲足輕', u: 'ashigun', ico: 'ico_unit_matchlock', cost: 100, cd: 600, hp: 5, atk: 0.38, reach: 310, sp: 1.1, p: 4, rg: 2, rel: 150, sk: '三段擊：三人輪流開槍，不用等裝填' },
    ninja: { n: '忍者', u: 'ninja', ico: 'ico_unit_ninja', cost: 90, cd: 720, hp: 7, atk: 0.12, reach: 52, sp: 1.9, p: 8, sk: '煙玉：讓一區敵人暫停攻擊' },
    samurai: { n: '武者', u: 'bushi', ico: 'ico_unit_samurai', cost: 150, cd: 900, hp: 13, atk: 0.3, reach: 66, sp: 1.35, p: 8, sk: '突擊號令：附近我方攻擊提高' }
  };
  const UK = ['spear', 'shield', 'bow', 'gun', 'ninja', 'samurai'];
  const DEF = {
    fence: { n: '馬防柵', s: 'war_fence', cost: 50, hp: 90, k: 0.95, hw: 0.78, solid: 1, d: '擋路很耐打；攻擊它的敵人會被尖刺反傷', up: '血量加倍' },
    abatis: { n: '逆茂木', s: 'war_abatis', cost: 60, hp: 25, k: 1.0, hw: 0, d: '碰到的敵人受重傷、速度減半', up: '傷害提高' },
    bamboo: { n: '竹束', s: 'war_bamboo', cost: 40, hp: 30, k: 1.0, hw: 0.42, solid: 1, d: '身後我方（含主角）受傷減半；附近鐵砲裝填加快', up: '範圍加寬' },
    tower: { n: '物見櫓', s: 'war_tower', cost: 120, hp: 30, k: 0.78, hw: 0.5, solid: 1, d: '櫓上 2 名弓手自動射擊，射程很長', up: '櫓上射手 3 名' },
    cannon: { n: '大筒', s: 'war_cannon', cost: 300, hp: 12, k: 1.0, hw: 0.5, solid: 1, d: '每 6 秒自動開砲，炸一大片', up: '裝填變快' },
    brazier: { n: '篝火', s: 'war_brazier', cost: 30, hp: 15, k: 0.9, hw: 0.18, solid: 1, d: '忍者現形；旁邊我方攻擊 +20%', up: '範圍變大' },
    banner: { n: '大旗', s: 'war_banner_ours', cost: 70, hp: 110, k: 0.9, hw: 0.22, solid: 1, d: '範圍內敵人先打它' },
    caltrop: { n: '撒菱', s: 'war_caltrop', cost: 40, hp: 20, k: 1.0, hw: 0, d: '範圍內敵人緩速 40%（不擋路）' },
    oil: { n: '油壺', s: 'war_oil', cost: 60, hp: 15, k: 0.75, hw: 0, d: '敵人踩到起火，地面燒 5 秒；15 秒後重裝' },
    ricepile: { n: '救護所', s: 'war_ricepile', cost: 90, hp: 40, k: 0.85, hw: 0.4, solid: 1, d: '範圍內我方每秒回血' }
  };
  const DK = ['fence', 'bamboo', 'banner', 'abatis', 'caltrop', 'oil', 'tower', 'cannon', 'brazier', 'ricepile'];
  const ROT = {};   /* r3.343.0：竹束取消轉向；r3.346.0：馬防柵改連牆（拉線蓋，自動橫／直），不再轉向 */
  /* r3.310.0：分支（玩家選定版）。每項兩條：③選分支、⑥加強、⑩頂級。
     塔：戰中強化第 3 次選 A／B（每座各自選），強化 6＝⑥，強化 10＝⑩（r3.311.0）。
     兵：軍備 Lv3 選、Lv6＝⑥、Lv10＝⑩而且兩條都開。
     對單一目標的特殊倍率合計超過 ×3 的部分打三折（折成攻擊加成）；攻擊光環最多 ×1.6。畫面只顯示名字＋數值（對帳測試：kzbr2.js） */
  const BRT = { fence: [['鐵柵', ['耐久 ×2', '耐久 ×2.5・受傷 −20%', '耐久 ×3・受傷 −30%']], ['尖刺', ['反傷 30%', '反傷 50%＋擊退', '反傷 70%＋擊退']]],
    bamboo: [['厚束', ['身後減傷 50%', '身後減傷 80%', '四周都減傷']], ['銃眼', ['鐵砲裝填 −30%', '裝填 −45%・射程 +30%', '鐵砲 30% 會心']]],
    banner: [['金纏', ['誘敵範圍・耐久 ×1.5', '範圍・耐久 ×1.8', '誘敵範圍 +300']], ['挑釁', ['被吸引的敵人防禦 −20%', '防禦 −35%', '誘敵範圍 +100']]],
    abatis: [['深刺', ['流血', '流血 ×2', '流血基礎傷害 +30%']], ['絆足', ['暈 1 秒', '暈 1.5 秒・緩速 70%', '範圍 +50']]],
    caltrop: [['毒菱', ['中毒', '中毒 ×2', '50% 連續毒兩次']], ['黏土', ['緩速 60%', '緩速 70%', '50% 麻痺']]],
    oil: [['爆壺', ['爆炸擊退', '重裝 12 秒', '50% 再爆一次']], ['連壺', ['引燃旁邊的油壺', '燃燒範圍 ×1.5', '燃燒 +10 秒']]],
    tower: [['火矢', ['點燃', '多 1 名弓手', '分裂火箭']], ['鐵砲櫓', ['改成鐵砲手', '對精英 ×2', '射程 +30%']]],
    cannon: [['散彈', ['一次兩發', '範圍 ×1.5', '60% 二連擊']], ['穿甲', ['精英 ×2', '落點再爆炸', '傷害 ×2']]],
    brazier: [['戰火', ['攻擊 +40%', '攻擊 +55%', '範圍 ×1.5']], ['烽火', ['攻速 +20%', '攻速 +30%', '移動速度 +20%']]],
    ricepile: [['炊煙', ['範圍 ×1.5', '範圍 ×1.8', '回血 ×2']], ['急救', ['每波救回 1 名', '每波 2 名', '救回時滿血']]] };
  const UBR = { spear: [['槍陣不退', ['血 30% 以下受傷減半', '減到 1/3', '血 60% 以下就生效']], ['突槍', ['第一下擊退', '擊退＋暈 0.5 秒', '擊退加倍＋暈 1 秒']]],
    shield: [['盾壁', ['吸引・身後減傷 50%', '範圍變大・減傷 60%', '範圍再大・減傷 70%']], ['不動', ['受傷 −30%・不被打退', '受傷 −45%・25% 讓對方失衡', '受傷 −55%・反彈 20%']]],
    bow: [['火矢', ['點燃', '燒傷 ×2', '燃燒擴散到旁邊一名']], ['連射', ['30% 多一箭', '50% 多一箭', '70% 多一箭']]],
    gun: [['三段擊', ['不用等裝填', '間隔再縮短', '每 3 發必會心']], ['狙擊', ['射程 +30%・精英 ×2', '射程 +45%・精英 ×2.5', '貫穿後方一名']]],
    ninja: [['煙玉', ['一區敵人停手', '冷卻短・範圍大', '煙裡敵人受傷 +30%']], ['暗殺', ['15% 三倍', '25% 三倍', '暗殺擊殺後隱身 3 秒']]],
    samurai: [['號令', ['附近攻擊 +25%', '附近攻擊 +40%', '附近攻速・移速 +20%']], ['衝陣', ['新目標第一擊 ×2＋擊退', '第一擊 ×2.5', '每次攻擊都擊退']]] };
  const tv = (t, a3, a6, a10, d) => t >= 10 ? a10 : t >= 6 ? a6 : t >= 3 ? a3 : d;
  const bA = (b, x) => !!b && b.br === x, bT = b => !b || !b.br ? 0 : (b.up || 0) >= 10 ? 10 : (b.up || 0) >= 6 ? 6 : 3, bt = (b, x) => bA(b, x) ? bT(b) : 0;
  const ubr = () => (KS().br = KS().br || {}), uT = (k, x) => lvU(k) >= 10 ? 10 : lvU(k) >= 3 && ubr()[k] === x ? (lvU(k) >= 6 ? 6 : 3) : 0, uB = (k, x) => uT(k, x) > 0;
  const capM = m => m <= 3 ? m : 3 + (m - 3) * 0.3;
  /* r3.310.0：特效上限——每格新的飛行線最多 8 條、燃燒區同時最多 6 片 */
  let TRN = 0;
  const HPK = 1.5;   /* r3.308.0：合戰我方士兵血量 ×1.5 */
  const KAMON = ['下弦月羽', '三つ巴', '桔梗', '下り藤', '四つ菱', '荒波', '雁', '鶴丸'];
  const MAP = {
    WAR_MOMIJI: { n: '紅葉河原', p: 4, foeK: 1.3, base: { x: 205, y: 330, r: 46 }, banner: [232, 322], ebanner: [1590, 318],
      routes: [{ x: 1650, y: [600, 680], w: 1, path: [[1420, 700], [1000, 730], [600, 700], [360, 540]] }, { x: 1540, y: [320, 345], w: 1, path: [[1300, 340], [900, 330], [520, 340]] }, { x: 300, y: [905, 925], w: 4, path: [[300, 700]] }],   /* r3.308.0：右邊兩個出口分上路、下路（沿路走，最後轉進本陣） */
      slots: [[440,  340], [455,  470], [365,  585], [820,  330], [860,  500], [820,  680], [620,  300], [640,  560], [600,  760], [1060,  420], [1080,  640], [150,  420], [330,  395], [360,  270], [240,  495], [60,  495], [480,  245], [150,  570], [540,  395], [240,  645], [510,  570], [60,  645]],   /* r3.68.0：拿掉敵人出口 320 內的點，本陣周圍補點，每點相距 ≥125（共 22 個） */
      human: ['yaribushi', 'ashiyumi', 'ashigun', 'sanzoku', 'doma_shield_soldier'], yokai: ['akaoni', 'kurooni'], boss: 'kagemusha', bossN: '赤備武者大將',
      ecannon: [1572, 352] },
    WAR_MOON: { n: '月夜城', p: 8, night: 1, gate: 1, base: { x: 1215, y: 268, r: 70 },
      routes: [{ x: [820, 980], y: 915, w: 1, path: [[900, 660], [1060, 470]] }, { x: [380, 460], y: 878, w: 1, path: [[380, 640], [560, 440], [860, 360]] }, { x: [1180, 1240], y: 890, w: 1, path: [[1460, 700], [1480, 470], [1380, 360]] }],   /* r3.313.0：三路——左路沿左側上來、中路直攻、右路繞右側（走完才轉向城門） */
      slots: [[1080,  345], [1215,  380], [1350,  345], [520,  385], [700,  480], [1480,  420], [1440,  570], [360,  560], [1200,  560], [960,  430], [1560,  640], [960,  293], [1110,  443], [1320,  443], [1500,  318], [870,  368], [1020,  518], [780,  293], [870,  493], [1560,  493], [750,  393], [1320,  618]],   /* r3.68.0：拿掉敵人出口 320 內的點，本陣周圍補點，每點相距 ≥125（共 22 個） */
      ladders: [[372, 276], [1418, 282]], lamps: [[1124, 160], [1320, 160]],
      human: ['yaribushi', 'ashiyumi', 'ashigun', 'doma_shield_soldier', 'doma_spear_soldier'], yokai: ['akaoni', 'shikigami'], boss: 'doma_general', bossN: '道摩的陰陽大將' }
  };
  const RANGED = new Set(['ashiyumi', 'ashigun', 'bandit_archer', 'doma_archer', 'skelgun']);
  /* 數值基準：同等級一般敵人的血量／攻擊（含合戰難度與遊戲難度）。兵、防禦物、據點都用「幾下」來定，不會因主角裝備忽強忽弱 */
  const gd = () => (G.GDIFF && G.GDIFF.cur ? G.GDIFF.cur() : { hp: 1, atk: 1 }), mul = () => (G.EV && G.EV.mul) || { hp: 1, atk: 1 };
  const refHp = c => G.LVS.hp(c.lv) * (G.EHP || 1) * mul().hp * gd().hp, refAtk = c => G.LVS.atk(c.lv) * mul().atk * gd().atk;   /* r3.450.0：與敵人共用成長曲線 */
  const hitOpt = (c, e, frac, face, src) => ({ party: { face }, atk: refHp(c) * frac * (e.tauntT > G.t ? e.tauntK || 1 : 1) / Math.max(0.05, 1 - (e.def || 0) / ((e.def || 0) + 80)), crit: 5, critD: 150, src });
  const K = G.KASSEN = { on: false, c: null, MAP, UNIT, DEF, KAMON, menu: null };
  /* 攻寨、劇情合戰：人多、一口氣打完，後面章節的妖怪血長得比主角的攻擊快，一場會拖到十幾分鐘 → 血量最多算到主角攻擊的 13 倍（第 2 章的比例），每場約 3～5 分鐘 */
  /* 敵人打主角一下最多扣多少血：後面章節敵人的攻擊長得比主角的防禦快，人一多就撐不住 */
  K.hcap = q => { const H = G.H, S = G.RPG.S || {}, df = S.def || 0, k = G.DEFK ? G.DEFK() : 60; return H.hpMax * (q || 0.06) / Math.max(0.05, 1 - df / (df + k)); };
  K.fair = (e, n) => { const a = (G.RPG.S && G.RPG.S.atk) || 0, cap = a * (n || 13) * (e.sm ? 0.7 : (e.ratio || 1) > 1.35 ? 1.25 : 1) * (0.92 + Math.random() * 0.16); if (a && e.hpMax > cap) e.hp = e.hpMax = Math.round(cap); return e; };
  const lvU = k => Math.max(1, Math.min(10, KS().lv[k] || 1)), lvD = k => Math.max(1, Math.min(10, KS().dl[k] || 1));   /* r3.67.0：防禦物 2 → 10 級 */   // r3.60.0：兵種特性 5 → 10 級
  /* r3.60.0：本陣永久升級（軍奉行・本陣）＋戰中強化（兵糧） */
  /* r3.311.0：本陣強化改 10 級（③⑥⑩ 各一個特性；照 2026-12-02 挑選結果） */
  const GU = { bar: { n: '兵舍', d: '兵力上限 +5' }, rice: { n: '兵糧所', d: '兵糧進帳 +10%' }, loot: { n: '軍功', d: '軍功獲得 +8%' }, start: { n: '軍需', d: '開局兵糧 +80' },
    base: { n: '本陣普請', d: '本陣血量 +15%、受傷 −3%、每秒回 0.05%' }, eng: { n: '工兵', d: '建造 −4%、修理 −5%、防禦物耐久 +8%' }, cmd: { n: '軍令', d: '軍令冷卻 −5%、效果 +3%' }, drill: { n: '調練', d: '出兵冷卻 −4%、新兵攻擊 +3%' } };
  const GUF = { bar: ['出兵冷卻 −20%', '兵種各屬性 ×1.2', '每隊 +1 人、出兵兵糧 −20%'], rice: ['休息中兵糧 ×2', '每波開始 +150 兵糧', '擊破精英 +50 兵糧'],
    loot: ['精英必掉兵糧袋', '合戰道具掉落 ×2', '頭目必掉合戰道具'], start: ['開局送 1 個合戰道具', '開局免費一座物見櫓', '兵糧消耗 −30%'],
    base: ['本陣弓手自動射擊', '第一次低於 30% 時修復 30%', '弓手 3 名＋火矢、本陣回血 ×3'], eng: ['建好後 5 秒無敵', '休息開始時自動修理 50%', '開戰中也能建造、修理'],
    cmd: ['軍令效果 +30%', '軍令冷卻再 −20%', '軍令兵糧 −50%'], drill: ['新出陣的兵 3 秒無敵', '出兵冷卻再 −25%', '出兵時全隊攻速 +30%（10 秒）'] };
  const GK = Object.keys(GU), GMAX = 10, GT = [3, 6, 10], gu = k => Math.min(GMAX, (KS().up || {})[k] || 0);
  const RK = () => gu('start') >= 10 ? 0.7 : 1, uRice = k => Math.round(UNIT[k].cost * RK() * (gu('bar') >= 10 ? 0.8 : 1)), oRice = O => Math.round((O.cost || 0) * RK() * (gu('cmd') >= 10 ? 0.5 : 1));
  const warBuild = c => c.ph !== 'wave' || gu('eng') >= 10;   /* 工兵⑩：開戰中也能建造、修理 */
  const CAP = () => 30 + 5 * gu('bar');
  const UMAX = 10, ulv = (c, k) => (c.ulv && c.ulv[k]) || 0, u3 = (f, l) => f(3 * l) + f(3 * l + 1) + f(3 * l + 2), uC0 = l => 30 + 20 * l + 2 * l * l, bC0 = l => 40 + 25 * l + 2 * l * l;
  const uCost = l => Math.round(u3(uC0, l) * RK()), bCost = l => Math.round(u3(bC0, l) * RK()), rCost = l => Math.round((80 + 60 * l) * RK());   /* r3.311.0：兵種／本陣戰中強化改 10 級（每級＝原本 3 級） */
  const buf = (c, k) => !!(c.buf && c.buf[k] > 0);
  /* r3.68.0：兵種依定位成長（每戰中級；永久每級 ×2）——hp 血量、atk 攻擊、dr 受傷減免（逐級相乘）、spd 射速、ev 閃避 */
  const UG = { shield: { r: '坦', hp: 8, atk: 2, dr: 3 }, spear: { r: '均衡', hp: 5, atk: 4, dr: 2 }, samurai: { r: '均衡偏攻', hp: 5, atk: 6, dr: 1 }, bow: { r: '遠攻', hp: 3, atk: 6, dr: 1, spd: 1 }, gun: { r: '爆發', hp: 2, atk: 8, dr: 1 }, ninja: { r: '刺客', hp: 3, atk: 5, dr: 0, ev: 1 } };
  const ugN = (c, k) => 3 * ulv(c || {}, k) + 2 * (lvU(k) - 1), ugOf = k => UG[k] || UG.spear;
  const uHp = (c, k) => (gu('bar') >= 6 ? 1.2 : 1) * (1 + ugOf(k).hp / 100 * ugN(c, k)), uAtk = (c, k) => (gu('bar') >= 6 ? 1.2 : 1) * (1 + 0.03 * gu('drill')) * (1 + ugOf(k).atk / 100 * ugN(c, k)), uDr = (c, k) => Math.max(0.3, Math.pow(1 - ugOf(k).dr / 100, ugN(c, k))), uEv = (c, k) => Math.min(0.3, (ugOf(k).ev || 0) / 100 * ugN(c, k));
  const ugTxt = k => { const g = ugOf(k), L = []; if (g.hp) L.push('血 +' + g.hp + '%'); if (g.atk) L.push('攻 +' + g.atk + '%'); if (g.dr) L.push('減傷 ' + g.dr + '%'); if (g.spd) L.push('射速 +' + g.spd + '%'); if (g.ev) L.push('閃避 +' + g.ev + '%'); return L.join('・'); };
  /* r3.68.0：防禦物依定位成長（戰中每級；永久每級 = 1/3） */
  const BG = { fence: { r: '血量型', hp: 40, dmg: 10 }, bamboo: { r: '防禦型', hp: 30, dr: 4 }, abatis: { r: '攻擊型', dmg: 35, hp: 10 }, tower: { r: '均衡', dmg: 20, hp: 15, rng: 5 }, cannon: { r: '攻擊型', dmg: 35, rad: 5 }, brazier: { r: '輔助', rad: 10, hp: 10 },
    banner: { r: '誘敵', hp: 40, rad: 5 }, caltrop: { r: '控制', rad: 8, hp: 10 }, oil: { r: '攻擊型', dmg: 30 }, ricepile: { r: '補給', heal: 20, rad: 8, hp: 10 } };
  const bgN = (k, up) => Math.min(up || 0, 6) + 0.5 * Math.max(0, (up || 0) - 6) + (lvD(k) - 1) / 3,   /* r3.311.0：強化 7～10 數值成長減半 */ bgK = (k, f, up) => 1 + ((BG[k] || {})[f] || 0) / 100 * bgN(k, up);
  const bgTxt = k => { const g = BG[k], N = { hp: '耐久', dmg: k === 'fence' ? '反傷' : '傷害', dr: '身後減傷', rng: '射程', rad: '範圍', heal: '回血' }, L = []; for (const f of ['hp', 'dmg', 'dr', 'rng', 'rad', 'heal']) if (g[f]) L.push(N[f] + ' +' + g[f] + '%'); return L.join('・'); };
  /* r3.67.0：防禦物等級——永久 Lv（每級血量／傷害 +12%，Lv3／6／10 特性）＋戰中強化 up（每級 +25%，最多 5） */
  const DL = (k, n) => lvD(k) >= n, dk = k => bgK(k, 'dmg', 0), bu = b => 1, dm = b => bgK(b.k, 'dmg', b.up) * adj(b), BUP = 10, upCost = b => Math.round(DEF[b.k].cost * (0.8 + 0.6 * (b.up || 0)) * RK());
  const hbOf = (c, k) => refAtk(c) * DEF[k].hp * (1 + 0.08 * gu('eng'));
  const bHpK = b => b.k === 'fence' ? tv(bt(b, 'A'), 2, 2.5, 3, 1) : b.k === 'banner' ? tv(bt(b, 'A'), 1.5, 1.8, 1.8, 1) : 1;
  function reB(c, b) { const r = b.hpMax ? b.hp / b.hpMax : 1, mx = hbOf(c, b.k) * bgK(b.k, 'hp', b.up) * bHpK(b); b.hpMax = mx; b.hp = Math.max(1, mx * r); b.lv = lvD(b.k); }
  /* 軍奉行升級（布陣／休息中也能買）→ 當場套用到本陣、防禦物、已出陣的兵 */
  function applyGear(c) { const r = c.bhp / c.bhpMax; c.bhpMax = Math.round(refAtk(c) * 220 * (1 + 0.15 * gu('base'))); c.bhp = Math.max(1, c.bhpMax * r);
    for (const b of c.st) if (b.hp > 0) reB(c, b);
    for (const u of c.units) if (u.hp > 0) reU(c, u);
    VX.ring && VX.ring({ x: c.M.base.x, y: c.M.base.y, r1: 1.6, life: 24, col: '255,214,120', lw: 0.08 }); G.UI.toast('軍備升級已套用到這一場'); }
  function reU(c, u) { const hm = refAtk(c) * u.U.hp * HPK * uHp(c, u.k), q = u.hp / u.hpMax; u.hpMax = hm; u.hp = hm * q; u.atkK = u.U.atk * uAtk(c, u.k); u.fl = 6; }
  const early = c => { const sec = c.sto ? 0 : Math.floor(c.T / 60); if (sec > 0 && c.ready) { c.rice += sec; G.UI.toast('提早開打・兵糧 +' + sec); } c.T = 0; };
  /* 合戰道具（打怪掉落，身上最多 3 個） */
  const ITEM = { drum: { n: '軍太鼓', c: '鼓', col: '#e3b24a', d: '全軍攻速 +30%（20 秒）' }, sake: { n: '鬼神酒', c: '酒', col: '#e0503c', d: '全軍攻擊 +25%（20 秒）' }, pill: { n: '兵糧丸', c: '丸', col: '#7fd36b', d: '全軍與主角回血 30%' },
    armor: { n: '鐵甲符', c: '甲', col: '#9fc0e8', d: '全軍受傷 −30%（20 秒）' }, smoke: { n: '狼煙', c: '煙', col: '#cfc4b0', d: '敵軍全體緩速（12 秒）' }, powder: { n: '火藥桶', c: '火', col: '#ff8a3c', d: '敵人最密集處大爆炸' } };
  const IK = Object.keys(ITEM);
  /* 軍令（戰中按鈕） */
  const cmdK = () => (gu('cmd') >= 3 ? 1.3 : 1) * (1 + 0.03 * gu('cmd'));
  const ORD = { fix: { n: '全修', cd: 0 }, rain: { n: '火矢雨', g: '矢', cd: 60, cost: 60, aim: 1 }, rally: { n: '太鼓', g: '鼓', cd: 75, cost: 60 }, aid: { n: '狼煙援軍', g: '援', cd: 120, cost: 100, aim: 1 },
    cannon: { n: '大筒齊射', g: '砲', cd: 90, cost: 120, aim: 1 }, ram: { n: '衝車', g: '車', cd: 100, cost: 150, aim: 1 } };   /* r3.307.0：軍略（消耗兵糧、有冷卻；aim＝點選後點地圖） */
  const unlocked = k => P() >= UNIT[k].p || !!(KS().book || {})[k] || (G.CHEAT && G.CHEAT.on.map);
  /* r3.297.0：出兵欄一次 3 種，「下一批」切換（槍盾弓／鐵砲忍者武者）；未解鎖顯示鎖頭。取代「編成」換格 */

  /* ---------- 圖：x2 圖集直接畫（UI 用螢幕像素） ---------- */
  const fr2 = (atl, n, i) => { const u = VX.x2(atl); const r = u && u.fx && u.fx[n]; if (!r) return null; return [u, r.f[Math.min(r.f.length - 1, i || 0)], r.f.length]; };
  function icon(n, x, y, w, h, a) { const q = fr2('x2_ui', n, 0); if (!q) return false; const [u, f] = q; ctx.save(); if (a !== undefined) ctx.globalAlpha *= a; ctx.drawImage(u.imgs[f[7] || 0], f[0], f[1], f[2], f[3], x, y, w, h || w); ctx.restore(); return true; }
  const KC = {};
  function kamonImg(i, col) { const key = i + col; if (KC[key]) return KC[key]; const q = fr2('x2_ui', 'kamon', i); if (!q) return null; const [u, f] = q;
    const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d'); g.drawImage(u.imgs[f[7] || 0], f[0], f[1], f[2], f[3], 0, 0, 128, 128);
    g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, 128, 128); return (KC[key] = c); }
  const BLUE = '#27497e', RED = '#9a2b24';
  function banner(x, y, ours, k) { k = k || 1.2; const n = ours ? 'war_banner_ours' : 'war_banner_enemy', fi = Math.floor(G.t / 9 + x) % 4; if (!VX.draw2(ctx, n, fi, x, y, k)) return;
    const sc = HH() * S(y) * k / 160, im = kamonImg(ours ? KS().kamon : (K.c ? K.c.ekamon : 1), ours ? BLUE : RED); if (im) ctx.drawImage(im, x + 52.5 * sc - 26 * sc, y - 215 * sc - 26 * sc, 52 * sc, 52 * sc); }   /* r3.299.0：對準旗上白圈中心（實測），大小剛好蓋住 */
  function sashimono(x, y, face, ours, s) { const k = 0.95, n = ours ? 'war_sashimono_ours' : 'war_sashimono_enemy', bx = x - face * 0.1 * HH() * s, by = y - 0.5 * HH() * s, fi = Math.floor(G.t / 10 + x) % 4;
    if (!VX.draw2(ctx, n, fi, bx, by, k, { flip: face > 0 })) return; const sc = HH() * S(y) * k / 160, im = kamonImg(ours ? KS().kamon : (K.c ? K.c.ekamon : 1), ours ? BLUE : RED);
    if (im) { const cx = bx + (face > 0 ? -1 : 1) * (15 - 2.5) * sc, cy = by + (30 - 80.2) * sc; ctx.drawImage(im, cx - 7 * sc, cy - 7 * sc, 14 * sc, 14 * sc); } }

  /* ---------- 據點與目標 ---------- */
  const baseObj = c => c.baseT || (c.baseT = { base: 1, get x() { return c.M.base.x; }, get y() { return c.M.base.y; }, r: c.M.base.r, alive: () => c.bhp > 0,
    hurt: (d, src) => { d *= (c.sto ? 0.6 : 1) * (1 - 0.03 * gu('base')) / (1 + 0.09 * c.blv); c.bhp = Math.max(0, c.bhp - d); c.bflash = 8; c.bhT = c.t; if (c.bhp <= 0 && !c.done) lose(c, c.M.gate ? '城門被攻破' : '本陣被攻破'); } });
  const heroT = { hero: 1, get x() { return H.x; }, get y() { return H.y; }, r: 10, alive: () => H.hp > 0, hurt: (d, e) => G.hurtHero(K.c && K.c.sto ? Math.min(d * 0.8, K.hcap()) : d * 0.8, e ? e.x : H.x) };
  const soldierT = u => ({ x: u.x, y: u.y, r: 14, u, alive: () => u.hp > 0, hurt: (d, e) => hurtUnit(u, d, e) });
  const structT = b => ({ x: b.x, y: b.y, r: b.rot ? 30 : DEF[b.k].hw * HH() + 10, b, alive: () => b.hp > 0, hurt: d => hurtStruct(b, d) });

  /* ---------- 開戰 ---------- */
  K.start = function (w, h) {
    const id = SC.id, M = MAP[id]; if (!M) return null; const d = SC.def, i = w.diff.i, lv = G.BAL ? Math.round(((G.RPG.effLv && G.RPG.effLv()) || G.RPG.d().lv) * G.BAL.wmul(w.diff)) : G.RPG.d().lv + w.diff.off;   /* r3.472.0：合戰＝主角有效等級 × 難度倍率 */
    const c = { n: '防衛', k: 'war', war: 1, kz: 1, lv, t: 0, h, w, M, id, diff: i, ph: 'prep', T: 3600, wave: 0, rice: 400 + 80 * gu('start'), bhpMax: 1, ulv: {}, blv: 0, rlv: 0, buf: {}, items: [], cdS: {}, endless: w.mode === 'endless', downs0: G.SAVE.data.flags.downs || 0, downs: 0, sto: w.story || '',
      units: [], st: [], bags: [], fx: [], ekamon: (KS().kamon + 3) % 8, kills: 0, wkill: 0, spawnQ: [], cdU: {}, edit: false, gk: 0 };
    c.bhpMax = Math.round(refAtk(c) * 220 * (1 + 0.15 * gu('base'))); c.bhp = c.bhpMax; K.c = c; K.on = true; G.EV.cur = c;
    SC.lock.east = SC.lock.west = '合戰中，無法離開'; SC.auto = false; d.obstacles = [];
    c.slots = [];   /* r3.307.0：自由建造——建造點改成蓋下去才產生 */
    const all = M.human.concat(M.yokai, [M.boss, 'ninja', 'shikigami'], UK.map(k => UNIT[k].u));
    h.load(all).then(() => { c.ready = 1; });
    if (c.sto) { c.endless = false; c.T = 1e9; K.tab = 'u'; K.fold = 0; K.selSq = null; K.ordAll = null; c.n = M.n; }   /* 劇情合戰：準備時間不倒數，等冬馬一步一步講完（第十三節） */
    else G.UI.banner('合戰　防衛・' + M.n, (G.WARP.DIFF ? G.WARP.DIFF[i].n : '') + '・布陣 60 秒');
    c.obj = () => objText(c); c.step = () => step(c);
    return c;
  };
  const WN = c => (c.sto ? 3 : 8), hush = (c, t) => { if (!c || !c.sto) G.UI.toast(t); };   /* 劇情合戰 3 波；說明類的小字不出 */
  function objText(c) { if (c.sto) return (c.ph === 'wave' ? '第 ' + c.wave + '／3 波　' : '') + '守住' + (c.M.gate ? '城門' : '旗子');
    const W = c.endless ? '第 ' + Math.max(1, c.wave) + ' 波（無限）' : '第 ' + Math.max(1, c.wave) + '／8 波';
    if (c.ph === 'prep') return '防衛・布陣（' + Math.ceil(c.T / 60) + ' 秒）'; if (c.ph === 'rest') return '防衛・' + W + ' 結束（休息 ' + Math.ceil(c.T / 60) + ' 秒）';
    if (c.ph === 'wave') return '防衛・' + W + '　守住' + (c.M.gate ? '城門' : '本陣'); return ''; }
  function win(c, why) { if (c.done) return; finishK(c, true, why); }
  function lose(c, why) { if (c.done) return; if (c.endless && c.wave > 8) return finishK(c, true, why + '・撐到第 ' + c.wave + ' 波'); finishK(c, false, why); }
  function finishK(c, ok, why) { if (c.sto) return stoEnd(c, ok);
    if (ok && !c.done) try { G.JXP && G.JXP.kzWin && G.JXP.kzWin(c); } catch (e) {}   /* r3.797.0：合戰勝利給修行之書 */
    const s = KS(), i = c.diff, pct = c.endless ? 1 : c.bhp / c.bhpMax, mk = [1, 1.5, 2, 3][i] * (c.endless ? 1 + Math.max(0, c.wave - 8) * 0.15 : 1);
    if (c.endless) { s.best = s.best || {}; s.best[c.id] = Math.max(s.best[c.id] || 0, c.wave); }
    delete SC.lock.east; delete SC.lock.west; delete G.SAVE.data.war;
    let gk = c.gk; if (ok) { gk += Math.round(200 * mk * (pct >= 0.8 && !c.downs ? 1.5 : pct >= 0.8 ? 1.2 : 1)); const key = c.id + '_' + i; if (!s.clr[key]) { s.clr[key] = 1; gk += 400; } }
    gk = Math.round(gk * (1 + 0.08 * gu('loot'))); s.gk = (s.gk || 0) + gk; c.gkAll = gk;   /* r3.311.0：軍功 +8%／級 */
    { const g = Math.min(Math.floor((c.rice || 0) * (1 + 0.5 * i)), 50000 * (1 + i)); if (g > 0) { G.RPG.d().gold += g; c.riceG = g; } }   /* r3.70.0：剩下的兵糧換成錢（每 1 兵糧 1 錢，困難 ×1.5、地獄 ×2、無間 ×2.5；上限 5 萬 ×難度） */
    c.rank = !ok ? '' : pct >= 0.8 && !c.downs ? 'S' : pct >= 0.4 ? 'A' : 'B';
    for (const e of G.E) if (e.kz && e.st !== 'dead') { e.st = 'dead'; e.t = 0; e.hp = 0; }
    if (ok) { c.h.reward(c, 3 * (1 + i * 0.7) * (c.rank === 'S' ? 1.5 : 1), Math.min(4, 1 + i), 1 + i * 2); if (i >= 2) c.h.reward(c, 1, 4);   /* 地獄以上必掉一件傳說 */
      if (Math.random() < [0.35, 0.5, 0.7, 1][i]) { let it = null; for (let k = 0; k < 60; k++) { it = G.RPG.roll(c.lv, 'wind'); if (it.q >= 2) break; } if (it) { if (it.q < 2) it.q = 2; it.set = 'yojin'; G.LOOT.push({ x: H.x + 30, y: H.y + 6, t: 0, kind: 'item', it }); } } c.h.finish(c, '防衛　勝利　評價 ' + c.rank, (why ? why + '・' : '') + '軍功 +' + gk); }
    else c.h.fail(c, why + '・軍功 +' + gk);
    c.why = why; c.res = { ok, t: 420 }; G.SAVE.markDirty(); }

  /* 劇情合戰收場：不進結算頁、不算軍功，交給第十三節接著演 */
  function stoEnd(c, ok) { delete SC.lock.east; delete SC.lock.west; delete G.SAVE.data.war; for (const e of G.E) if (e.kz && e.st !== 'dead') { e.st = 'dead'; e.t = 0; e.hp = 0; } c.rice = 0; K.aim = null; K.glow = null;
    if (ok) c.h.finish(c, '守住了', ''); else c.h.fail(c, ''); c.ok = ok; G.SAVE.markDirty(); c.fin && c.fin(ok); }

  /* ---------- 每格 ---------- */
  /* r3.68.0：結算後 EV 不再呼叫 step → 由 NPCLIFE.step 每格推進倒數、收獎勵、回城 */
  function doneStep(c) { if (c.res && c.res.t > 0) { c.res.t--; if (c.res.t < 100) for (const l of G.LOOT) { l.t = Math.max(l.t, 24); l.x += (H.x - l.x) * 0.3; l.y += (H.y - l.y) * 0.3; }   /* r3.68.0：結算後自動收獎勵、回城 */
        if (c.res.t === 1 && G.HUB && G.HUB.goCity && SC.id === c.id && !SC.trans) (G.HUB.goCityAt ? G.HUB.goCityAt('shigure') : G.HUB.goCity()); } stepUnits(c); }
  { const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0.apply(this, arguments); const c = K.c; if (c && c.done && (c.sto || (c.res && c.res.t > 0)) && SC.id === c.id) doneStep(c); }; }
  function step(c) {
    if (c.done) return doneStep(c);
    c.t++; if (c.bflash > 0) c.bflash--;
    if (c.t % 60 === 0) { c.rice += Math.round((c.ph === 'wave' ? 10 : 6 * (gu('rice') >= 3 ? 2 : 1)) * (1 + 0.1 * gu('rice')) * (1 + 0.15 * c.rlv)); c.bhp = Math.min(c.bhpMax, c.bhp + c.bhpMax * (0.0005 * gu('base') * (gu('base') >= 10 ? 3 : 1) + 0.0015 * c.blv)); }   // r3.60.0：兵糧所／本陣回血
    for (const k in c.buf) if (c.buf[k] > 0) c.buf[k]--; for (const k in c.cdS) if (c.cdS[k] > 0) c.cdS[k]--;
    /* 倒下：第 1 次在據點復活（等 10 秒），第 2 次失敗 */
    const dn = (G.SAVE.data.flags.downs || 0) - c.downs0; if (dn > c.downs) { c.downs = dn; if (dn >= 2) return lose(c, '主角第 2 次倒下');
      const b = c.M.base; H.x = b.x + (c.M.gate ? 0 : 110); H.y = b.y + (c.M.gate ? 90 : 60); H.inv = 600; c.reviveT = 600; G.UI.banner('退回' + (c.M.gate ? '城門' : '本陣') + '重整', c.sto ? '' : '10 秒後再上陣・再倒下一次就失敗'); }
    if (c.reviveT > 0) { c.reviveT--; const b = c.M.base; H.x = b.x + (c.M.gate ? 0 : 110); H.y = b.y + (c.M.gate ? 90 : 60); H.act = null; }
    if (c.ph === 'prep' && !c.sto && c.t === 30 && !K.menu && needBr()) K.menu = { k: 'bugyo', tab: 0, pick: needBr(), kz: 1 };   /* r3.308.0：已有 Lv3 以上卻沒選分支 → 先補選 */
    if (c.ph === 'prep' || c.ph === 'rest') { c.T--; if (c.T <= 0 && c.ready) nextWave(c); }
    else if (c.ph === 'wave') waveStep(c);
    stepUnits(c); stepStructs(c); stepBags(c); if (c.ph === 'wave') nameSkill(c);
    if (c.t === 90 && !c.gift) { c.gift = 1; if (gu('start') >= 3 && c.items.length < 3) c.items.push(rnd(IK));
      if (gu('start') >= 6) { const B = c.M.base, p0 = c.M.slots.slice().sort((p, q) => Math.hypot(p[0] - B.x, p[1] - B.y) - Math.hypot(q[0] - B.x, q[1] - B.y)).find(p => !c.st.some(b => Math.hypot(b.x - p[0], b.y - p[1]) < 60)); if (p0) { const sl = { i: c.slots.length, x: p0[0], y: p0[1], b: null }; c.slots.push(sl); c.rice += bCostOf('tower'); build(c, sl, 'tower'); } }
      if (gu('start') >= 3) G.UI.toast('本陣支援已送到'); }
    if (gu('base') >= 3 && c.ph === 'wave' && c.t % (gu('base') >= 10 ? 45 : 90) === 0) { const B = c.M.base, e = G.E.filter(q => q.kz && q.st !== 'dead' && !q.wo && q.delay <= 0 && (revealed(c, q) || wallN(q)) && Math.hypot(q.x - B.x, (q.y - B.y) * 1.4) < (wallN(q) ? 700 : 380)).sort((p, q) => Math.hypot(p.x - B.x, p.y - B.y) - Math.hypot(q.x - B.x, q.y - B.y))[0];
      if (e) { const n = gu('base') >= 10 ? 3 : 1; for (let j = 0; j < n; j++) tracer(B.x + (j - 1) * 12, B.y - 60, e.x, e.y - 20, n > 1 ? 'fire' : 'arrow'); G.damageOni(e, 1, false, false, hitOpt(c, e, 0.15 * n * (1 + 0.15 * gu('base')), Math.sign(e.x - B.x) || 1, null)); if (n > 1 && !e.wo) e.kzBurn = Math.max(e.kzBurn || 0, 180); } }   /* 本陣普請⑩：弓手 3 名＋火矢 */
    if (gu('base') >= 6 && !c.baseHeal && c.bhp < c.bhpMax * 0.3 && c.bhp > 0) { c.baseHeal = 1; c.bhp += c.bhpMax * 0.3; G.UI.banner('本陣普請', '本陣緊急修復 30%'); VX.ring && VX.ring({ x: c.M.base.x, y: c.M.base.y, r1: 2, life: 30, col: '150,230,150', lw: 0.1 }); }
    if (c.t % 20 === 0) { const s = KS(), sig = JSON.stringify([s.lv, s.dl, s.up]); if (c.sig && sig !== c.sig) applyGear(c); c.sig = sig; }
    for (const e of G.E) { if (!e.kz || e.st === 'dead' || e.wo) continue; if (e.type === 'ninja') e.alpha = revealed(c, e) ? 1 : 0.28;
      if (e.kzSlow > 0 && --e.kzSlow <= 0 && e.db) e.db.slow = 0;
      if (e.kzPsn > 0 && --e.kzPsn % 60 === 0) { G.damageOni(e, 1, false, false, hitOpt(c, e, 0.03 * (e.kzPK || 1) * (e.kzPD && Math.random() < 0.5 ? 2 : 1), 1, null)); VX.spark && VX.spark({ x: e.x, y: e.y, z: HH() * 0.4, n: 5, spd: 1.5, col: '120,220,90' }); }
      if (e.kzBleed > 0 && --e.kzBleed % 60 === 0) { G.damageOni(e, 1, false, false, hitOpt(c, e, 0.04 * dk('abatis') * (e.kzBlK || 1), 1, null)); VX.spark && VX.spark({ x: e.x, y: e.y, z: HH() * 0.4, n: 5, spd: 2, col: '200,30,30' }); }
      if (e.kzBurn > 0 && --e.kzBurn % 60 === 0) { G.damageOni(e, 1, false, false, hitOpt(c, e, 0.03 * (e.kzBK || 1), 1, null)); VX.s2('fx_burn', { x: e.x, y: e.y - 20, k: 0.5, life: 24 }); } }
  }
  const revealed = (c, e) => !c.M.night || Math.hypot(e.x - H.x, e.y - H.y) < 150 || c.st.some(b => b.k === 'brazier' && b.hp > 0 && Math.hypot(e.x - b.x, e.y - b.y) < braR(b));
  const braR = b => 175 * bgK('brazier', 'rad', b && b.up) * (bt(b, 'A') >= 10 ? 1.5 : 1);
  const banR = b => 220 * bgK('banner', 'rad', b.up) * tv(bt(b, 'A'), 1.5, 1.8, 1.8, 1) + (bt(b, 'A') >= 10 ? 300 : 0) + (bt(b, 'B') >= 10 ? 100 : 0), calR = b => 110 * bgK('caltrop', 'rad', b.up), riceR = b => 175 * bgK('ricepile', 'rad', b.up) * tv(bt(b, 'A'), 1.5, 1.8, 1.8, 1);
  /* r3.308.0：可轉向的防禦物（直放）——判定區、擋路區跟著轉 */
  const inZ = (b, x, y, w) => bt(b, 'A') >= 10 ? Math.hypot(x - b.x, (y - b.y) * 1.4) < w * 1.2 : b.rot ? Math.abs(x - b.x) < 40 && Math.abs(y - b.y) < w * 0.72 : Math.abs(x - b.x) < w && Math.abs(y - b.y) < 40;
  /* r3.56.0：同類防禦物相鄰（130 內）效果 +20% */
  const adj = b => K.c && K.c.st.some(q => q !== b && q.k === b.k && q.hp > 0 && Math.hypot(q.x - b.x, q.y - b.y) < 130) ? 1.2 : 1;
  function nextWave(c) { for (const b of c.st) b.rev = 0; c.wave++; if (c.wave > WN(c) && !c.endless) return win(c, '守住 8 波'); c.ph = 'wave'; c.wkill = 0; c.edit = false; K.menu = null; clearField(c); if (gu('rice') >= 6) { c.rice += 150; G.NUMS.push({ x: c.M.base.x, y: c.M.base.y - 60, v: '兵糧 +150', t: 0 }); }
    if (c.sto) return stoWave(c);
    const i = c.diff, w = c.wave, M = c.M, n = Math.min(110, 18 + w * 6 + i * 4), Q = c.spawnQ = [], ex = Math.max(0, w - 8);   /* r3.69.0：每波敵人更多（第 8 波約 66 隻） */   // r3.60.0：無限模式第 9 波起越來越強   // r3.56.0：第 8 波約 42 隻（原 22）
    const pool = M.human.concat(w >= 3 ? M.yokai : []).concat(w >= 5 && M.night ? [] : w >= 4 ? ['ninja'] : []);
    const mel = pool.filter(t => !RANGED.has(t)), pk = () => { const t = rnd(pool); return RANGED.has(t) && mel.length && Math.random() < 0.55 ? rnd(mel) : t; };   /* r3.468.0：弓、鐵砲比例降到約一半（人類兵約 4 成 → 約 2 成） */
    for (let k = 0; k < n; k++) Q.push({ t: pk(), r: w >= 5 && k % 2 ? M.routes[(k >> 1) % M.routes.length] : pickRoute(M, w) });   // 第 5 波起分路同時進攻
    if (ex) for (const q of Q) { q.lvUp = Math.floor(ex / 2); q.hpK = 1 + 0.12 * ex; }
    if (w === 3 || w === 6 || (ex && w % 3 === 0)) for (let k = 0; k < 1 + Math.floor(ex / 6); k++) Q.splice(Math.floor(n / 2), 0, Object.assign({ t: rnd(M.human.concat(M.yokai)), r: pickRoute(M, w), elite: 1, lvUp: Math.floor(ex / 2), hpK: 1 + 0.12 * ex }, fumuQ(M, w)));
    if (w % 8 === 0) { const fq = fumuQ(M, w); if (fq.fk) Q.push(Object.assign({ r: M.routes[1] || M.routes[0], elite: 1, lvUp: Math.floor(ex / 2), hpK: 1 + 0.12 * ex }, fq)); Q.push({ t: M.boss, r: M.routes[0], boss: 1, lvUp: Math.floor(ex / 2), hpK: 1 + 0.12 * ex }); }
    c.qT = 0; c.bq = []; G.UI.banner(c.endless ? '第 ' + w + ' 波' + (ex ? '（敵人強化 +' + Math.round(ex * 12) + '%）' : '') : '第 ' + w + '／8 波', w % 8 === 0 ? M.bossN + '出陣！' : w === 4 && !M.gate ? '敵人從下方石頭缺口繞後！' : w === 5 && M.ladders ? '忍者搭梯子爬牆！' : '');
    /* 攻城兵器 */
    /* r3.69.0：攻城器具隔波出現、一波最多一種（月夜城：3 槌・5 梯・7 槌；紅葉河原：3 車・5 砲・7 車；無限每 3 波輪替） */
    const sg = M.gate ? { 3: 'ram', 5: 'ladder', 7: 'ram' } : { 3: 'cart', 5: 'ecannon', 7: 'cart' }, SR = M.gate ? ['ram', 'ladder'] : ['cart', 'ecannon'], kind = w <= 8 ? sg[w] : (w % 3 === 0 ? SR[(w / 3) % 2] : null);
    if (kind === 'ram' && M.gate) spawnRam(c); else if (kind === 'cart') spawnCart(c); else if (kind === 'ladder' && M.ladders) for (const p of M.ladders) spawnLadder(c, p);
    else if (kind === 'ecannon' && M.ecannon && !G.E.some(e => e.wo === 'ecannon' && e.st !== 'dead')) spawnObj(c, 'ecannon', M.ecannon[0], M.ecannon[1], refHp(c) * 5);
  }
  /* 劇情合戰的三波：一波比一波多，第 3 波大將出陣。紅葉河原第 1 波只走上路、第 2 波起上下兩路；月夜城第 1 波有梯子、第 2 波破城槌 */
  function stoWave(c) { const w = c.wave, M = c.M, R0 = M.routes, n = [10, 14, 12][w - 1], pool = M.human.concat(w > 1 ? M.yokai.filter(t => !(M.gate && t === 'akaoni')) : []), mel = pool.filter(t => !RANGED.has(t)), L = M.gate ? R0 : w === 1 ? [R0[1]] : [R0[0], R0[1]], Q = c.spawnQ = [];
    for (let k = 0; k < n; k++) Q.push({ t: k % 5 === 4 ? rnd(pool) : rnd(mel), r: L[(k >> 2) % L.length] });
    if (M.gate && w < 3) for (let k = 0; k < 2; k++) Q.splice(4 + k * 5, 0, { t: 'ninja', r: L[k] });
    if (w === 3) Q.splice(8, 0, { t: M.boss, r: M.gate ? R0[0] : R0[1], boss: 1 });
    c.qT = 0; c.bq = []; c.lad = M.gate && w === 1 ? 300 : 0; G.UI.banner('第 ' + w + '／3 波', ''); if (M.gate && w === 2) spawnRam(c); }
  /* r3.68.0：每波開始清地面——兵糧袋換成兵糧、道具收進道具欄（滿了丟掉）、打壞的防禦物殘骸移除（建造點空出來）、屍體清掉 */
  function clearField(c) { let r = 0, n = 0; for (const b of c.bags) { if (b.got) continue; if (b.it) { if (c.items.length < 3) { c.items.push(b.it); n++; } } else r += 45; } c.bags = []; if (r) { c.rice += r; G.NUMS.push({ x: c.M.base.x, y: c.M.base.y - 40, v: '兵糧 +' + r, t: 0 }); }
    for (const sl of c.slots) if (sl.b && sl.b.hp <= 0) { c.st = c.st.filter(q => q !== sl.b); sl.b = null; } c.slots = c.slots.filter(sl => sl.b); c.st = c.st.filter(b => b.hp > 0);
    c.units = c.units.filter(u => u.hp > 0); G.E = G.E.filter(e => !(e.kz && e.st === 'dead' && !e.wo)); if (n) hush(c, '撿回合戰道具 ' + n + ' 個'); }
  /* r3.70.0：梯子打壞 → 從這把梯子上牆的忍者跳到城內地面（之後一般兵也打得到） */
  function jumpDown(L) { for (const e of G.E) { if (e.fromL !== L || e.st === 'dead') continue; let y = e.y + 80; for (let k = 0; k < 12 && !SC.walkable(e.x, y); k++) y += 20; if (!SC.walkable(e.x, y)) continue;
      e.y = y; e.fromL = null; e.stun = Math.max(e.stun || 0, 40); e.alpha = 1; G.FX.push({ k: 'dust', x: e.x, y: e.y, t: 0, life: 22 }); } }
  const wallN = e => !!(e.fromL);   // 爬梯上牆的忍者：遠程（物見櫓、本陣弓手、弓／鐵砲兵）不受黑夜影響也打得到
  /* r3.257.0：月夜城（道摩軍）的精英由封務眾帶隊：第 3 波朱鷺、第 6 波鐵藏、第 8 波玄朔護著大將（無限模式輪流） */
  function fumuQ(M, w) { const FU = G.FUMU; if (!FU || M.boss !== 'doma_general') return {}; const k = w === 3 ? 'toki' : w === 6 ? 'tetsuzo' : w === 8 ? 'gensaku' : FU.KEYS[(w / 3 | 0) % 3]; if (!FU.ok(k)) return {}; G.ASSET.enemies([k]); return { t: k, fk: k }; }
  function pickRoute(M, w) { const L = M.routes.filter(r => (r.w || 1) <= w); return rnd(L); }
  const rpt = r => [Array.isArray(r.x) ? R(r.x[0], r.x[1]) : r.x, Array.isArray(r.y) ? R(r.y[0], r.y[1]) : r.y];
  function spawnFoe(c, t, x, y, o) { o = o || {}; if (o.fk && !G.enemyUnit(o.fk) && (o.fw = (o.fw || 0) + 1) < 20) { G.ASSET.enemies([o.fk]); c.spawnQ.push(o); return null; }   /* 封務眾的圖還沒載好：排回隊尾 */
    const e = G.spawnOni(x, y, 10, c.lv + (o.lvUp || 0), t); if (!e) return null; if (G.FOES && !o.boss) G.FOES.initFoe(e); e.kz = 1; e.ev = 1; if (o.r && o.r.path) { const j = R(-35, 35); e.wpath = o.r.path.map(p => [p[0] + R(-20, 20), p[1] + j]); e.wi = 0; } e.kzh = !/oni$|shikigami/.test(t); e.cd = 40 + Math.random() * 60;
    if (o.elite) { c.h.elite(e, 4); e.elite = '精英'; if (o.fk && G.FUMU) { e.elite = G.FUMU.name(o.fk); G.FUMU.tag(e, o.fk, 0, 1); } }
    if (c.sto) { e._gd = 1; K.fair(e, 9); }   /* _gd＝不隨機變精英 */
    if (c.M.foeK && !c.sto) { e.hp = e.hpMax = Math.round(e.hpMax * c.M.foeK); }
    if (o.hpK) { e.hp = e.hpMax = Math.round(e.hpMax * o.hpK); e.atk = Math.round(e.atk * (1 + (o.hpK - 1) * 0.5)); }
    if (o.boss) { c.h.elite(e, 14); e.boss = true; e.elite = c.M.bossN; e.ratio = e.ratio / 1.15 * 1.4; e.kzBoss = 1; e.sumT = 300; if (G.BAL && G.BAL.applyBoss) G.BAL.applyBoss(e, 'mini', { keepAtk: 1 }); if (c.sto) e.hp = e.hpMax = Math.min(e.hpMax, Math.round(((G.RPG.S && G.RPG.S.atk) || 1e9) * 90)); c.bossE = e; }   /* r3.665.0 頭目契約 */
    return e; }
  function waveStep(c) { if (!c.ready) return; c.qT--;
    /* r3.340.0：分批出兵——每批 3／4／5 隻（第 1～3／4～6／7 波起）、同一批走同一條路；場上死光就馬上出下一批，否則每 10 秒一批；場上滿 26 隻（無限 32）先停。一批內每 10 格出 1 隻 */
    if (c.bq && c.bq.length) { if (--c.bqT <= 0) { const q = c.bq.shift(), p = rpt(q.r); spawnFoe(c, q.t, p[0], p[1], q); c.bqT = 6; } }   /* r3.358.0：批內 10→6 格 */
    else if (c.spawnQ.length) { const alive = G.E.filter(e => e.kz && !e.wo && e.st !== 'dead').length;
      if (alive < (c.endless ? 40 : 32) && (alive === 0 || c.qT <= 0)) { const B = c.wave <= 3 ? 4 : c.wave <= 6 ? 5 : 6, L = c.spawnQ.splice(0, B), r = L[0].r; for (const q of L) if (!q.boss && !q.fk) q.r = r; c.bq = L; c.bqT = 0; c.qT = 300; } }   /* r3.358.0：出兵加快——每批 4／5／6、5 秒一批、場上上限 32（無盡 40） */
    /* 敵大將：陰陽大將召喚紙人 */
    const b = c.bossE; if (b && b.st !== 'dead' && (b.type === 'doma_ritualist' || b.type === 'doma_general') && --b.sumT <= 0) { b.sumT = 480; for (let k = 0; k < 2; k++) spawnFoe(c, 'shikigami', b.x + R(-60, 60), b.y + R(-20, 20)); hush(c, '陰陽大將召喚紙人'); }
    if (c.bossE && c.bossE.st === 'dead') { c.gk += 120; if (!c.endless) return win(c, '打倒' + c.M.bossN + '・軍功 +120'); c.bossE = null; G.UI.banner('打倒' + c.M.bossN, '軍功 +120・無限防衛繼續'); }
    if (c.lad > 0 && --c.lad === 0) for (const p of c.M.ladders || []) spawnLadder(c, p);
    /* 梯子出忍者 */
    for (const e of G.E) if (e.wo === 'ladder' && e.st !== 'dead' && --e.sT <= 0) { e.sT = 360; if (G.E.filter(q => q.fromL === e && q.st !== 'dead').length < 3) { const n = spawnFoe(c, 'ninja', e.x + R(-10, 10), e.y + 8); if (n) n.fromL = e; } }
    if (c.sto && c.M.gate && c.wave === 2 && !c.ramHit) return;   /* 月夜城第 2 波：等頂門那一段演完 */
    if (!c.spawnQ.length && !(c.bq && c.bq.length) && !G.E.some(e => e.kz && !e.wo && e.st !== 'dead')) { G.E.forEach(e => { if (e.wo && e.wo !== 'ladder' && e.wo !== 'ecannon' && e.st !== 'dead') { e.hp = 0; e.st = 'dead'; e.t = 0; } });
      c.gk += 30 + c.wave * 8 + (c.endless ? Math.max(0, c.wave - 8) * 6 : 0); if (c.wave >= WN(c) && !c.endless) return win(c, '守住 ' + WN(c) + ' 波'); c.ph = 'rest'; c.T = c.sto ? 1e9 : 3600; if (gu('eng') >= 6) for (const b of c.st) if (b.hp > 0) b.hp = Math.min(b.hpMax, b.hp + b.hpMax * 0.5); hush(c, '第 ' + c.wave + ' 波擊退・軍功 +' + (30 + c.wave * 8) + '・休息 ' + (c.T / 60) + ' 秒（可修理／建造／強化）'); } }

  /* ---------- 敵人 AI：打主角交給原本邏輯；否則打兵、防禦物、據點 ---------- */
  const oni0 = G.oniStep;
  G.oniStep = function (e) { if (!e.kz || !K.c || K.c.done) { if (e.wo) return objStep(e); return oni0(e); } if (e.wo) return objStep(e); K.fm = 1; try { return foeStep(K.c, e); } finally { K.fm = 0; } };
  /* r3.467.0：拒馬門口——主角、士兵照常走過；敵人移動時門口段仍算障礙（只在敵人移動那一刻判斷） */
  const gateHit = (c, x, y) => c.st.some(b => b.gate && b.hp > 0 && b.gpoly && G.inPoly(x, y, b.gpoly));
  { const wk0 = SC.walkable.bind(SC); SC.walkable = function (x, y) { if (K.fm && K.c && !K.c.done && gateHit(K.c, x, y)) return false; return wk0.apply(SC, arguments); }; }
  function pick(c, e) {
    const dh = Math.hypot(H.x - e.x, (H.y - e.y) * 1.4), heroOk = H.hp > 0 && !(c.reviveT > 0);
    /* r3.468.0：不再優先打主角——身邊有士兵時，先打比主角近（或差不多近）的士兵；遠程也先射射程內的士兵 */
    let su = null, sd = 1e9; const full = u => G.SLOT && G.SLOT.count({ u })[RANGED.has(e.type) ? 1 : 0] >= (RANGED.has(e.type) ? 1 : 2) && !(e.kt && e.kt.u === u);   /* r3.470.0：名額滿的士兵先跳過，改找別人 */
    for (const u of c.units) { if (u.hp <= 0 || full(u)) continue; const d = dist(u, e); if (d < sd) { sd = d; su = u; } }
    { const sw = G.SUPT && G.SUPT.near(e, Math.min(su ? sd + 20 : 1e9, heroOk ? dh + 40 : 1e9), RANGED.has(e.type) ? 250 : 160); if (sw) return sw; }   /* r3.471.0：支援頭目、召喚英靈也會被打 */
    if (RANGED.has(e.type)) { if (su && sd < 250 && (sd < dh || !heroOk || dh > 250)) return soldierT(su); if (heroOk && dh > 90 && dh < 250) return heroT; }   /* 弓、鐵砲兵 */
    else if (su && sd < 160 && (!heroOk || sd <= dh + 40)) return soldierT(su);
    if (heroOk && dh < 190) return null;
    if (G.PARTY && G.PARTY.list.some(p => p.hp > 0 && Math.hypot(p.x - e.x, (p.y - e.y) * 1.4) < 150)) return null;
    if (e.ram && e.ram.st !== 'dead') return { push: e.ram };
    let best = null, bd = 1e9;
    for (const b of c.st) { if (b.k !== 'banner' || b.hp <= 0) continue; const d = dist(b, e); if (d < banR(b) && d < bd) { bd = d; best = structT(b); if (bA(b, 'B')) { e.tauntK = tv(bt(b, 'B'), 1.25, 1.54, 1.54, 1); e.tauntT = G.t + 30; } } }   /* 大旗——範圍內敵人先打它；挑釁：被吸引的敵人防禦下降 */
    if (best) return best;
    for (const u of c.units) { if (u.hp <= 0) continue; const d = dist(u, e) - (u.k === 'shield' && uB('shield', 'A') ? tv(uT('shield', 'A'), 70, 100, 130, 0) : 0); if (d < 160 && d < bd) { bd = d; best = soldierT(u); } }
    if (best) return best;
    for (const b of c.st) { if (b.hp <= 0 || !DEF[b.k].solid) continue; const d = dist(b, e); if (d < 110 + DEF[b.k].hw * HH() && d < bd) { bd = d; best = structT(b); } }
    return best || baseObj(c); }
  function foeStep(c, e) {
    if (e.delay > 0 || e.st === 'dead' || e.st === 'hurt' || e.stun > 0) return oni0(e);
    if (e.kt === undefined || G.t % 15 === (e.ph | 0) % 15 || (e.kt && e.kt.alive && !e.kt.alive())) e.kt = pick(c, e);
    const T = e.kt; if (!T) return oni0(e);
    e.t++; if (e.flash > 0) e.flash--;
    if (e.kb) { const nx = e.x + e.kb; if (SC.walkable(nx, e.y)) e.x = nx; e.kb *= 0.8; if (Math.abs(e.kb) < 0.2) e.kb = 0; }
    G.enemyDebStep && G.enemyDebStep(e);
    if (T.push) { const r = T.push, sl = e.slot | 0; e.x += (r.x - r.face * (60 + (sl % 2) * 26) - e.x) * 0.25; e.y += (r.y + (sl < 2 ? -14 : 14) - e.y) * 0.25; e.face = r.face; e.st = 'walk'; return; }
    const rg = RANGED.has(e.type), bx = G.bodyX(e), reach = rg ? 230 : (T.r || 20) + 34 + bx, dx = T.x - e.x, dy = T.y - e.y, dd = Math.hypot(dx, dy * 1.4);
    const slow = abatisSlow(c, e);
    let wp = null; if (T.base && e.wpath) { const B = c.M.base; while (e.wi < e.wpath.length) { const q = e.wpath[e.wi]; if (Math.hypot(q[0] - e.x, (q[1] - e.y) * 1.4) < 50 || Math.hypot(e.x - B.x, (e.y - B.y) * 1.4) < Math.hypot(q[0] - B.x, (q[1] - B.y) * 1.4)) e.wi++; else break; } if (e.wi < e.wpath.length) wp = e.wpath[e.wi]; }   /* r3.308.0：還沒到本陣前沿路線走 */
    if (e.st === 'walk' && wp) { const mx = wp[0] - e.x, my = wp[1] - e.y; if (Math.abs(mx) > 4) e.face = Math.sign(mx); e.cd--; const sp = (e.sm ? 1.25 : 1.05) * (e.db && e.db.slow ? 0.5 : 1) * slow; G.tryMove(e, Math.abs(mx) > 4 ? Math.sign(mx) * sp : 0, Math.abs(my) > 6 ? Math.sign(my) * sp * 0.6 : 0); }
    else if (e.st === 'walk') { if (Math.abs(dx) > 4) e.face = Math.sign(dx); e.cd--;
      if (dd <= reach) { if (e.cd <= 0 && (!G.SLOT || G.SLOT.ok(e, T, rg))) { e.st = 'atk'; e.t = 0; e.atkHit = false; const r = e.u0 || (e.u0 = G.enemyUnit(e.type)), rec = r && (r.act.attack || r.act.atk); e.atkMs = (rec ? Math.max(600, A.dur(rec)) : 966) * 1.6 * (e._cwu || 1); } }
      else { const sp = (e.sm ? 1.25 : 1.05) * (e.db && e.db.slow ? 0.5 : 1) * slow; G.tryMove(e, Math.abs(dx) > 4 ? Math.sign(dx) * sp : 0, Math.abs(dy) > 6 ? Math.sign(dy) * sp * 0.6 : 0); } }
    else if (e.st === 'atk') { const ms = e.t * TK;
      if (!e.atkHit && ms >= e.atkMs * (rg ? sT(e.type, 0.48) : 0.48)) { e.atkHit = true; if (T.alive() && dd <= reach * 1.3) { const sm = e.smoke > 0 ? 0 : 1; if (rg) { const o = sxy(e.type, e, e.ratio); tracer(o[0], o[1], T.x, T.y - 18, e.type === 'ashigun' ? 'gun' : 'arrow'); }
          T.hurt(e.atk * sm * (T.base || T.hero ? 1 : 1.2), e); if (!rg) G.FX.push({ k: 'dust', x: T.x, y: T.y, t: 0, life: 16 }); } }
      if (ms >= e.atkMs) { e.st = 'walk'; e.t = 0; e.cd = (60 + Math.random() * 60) * (e._cit || 1); } }
    if (e.smoke > 0) e.smoke--; }
  function abatisSlow(c, e) { let k = 1;
    for (const b of c.st) { if (b.hp <= 0) continue;
      if (b.k === 'caltrop') { const r = calR(b); if (Math.hypot(e.x - b.x, (e.y - b.y) * 2.2) < r) { const tb = bt(b, 'B'); k = Math.min(k, tv(tb, 0.4, 0.3, 0.3, 0.6));
          if (tb >= 10 && !e.clay && !e.boss) { e.clay = 1; if (Math.random() < 0.5) e.stun = Math.max(e.stun || 0, 60); }   /* 黏土⑩：50% 麻痺（每隻一次） */
          const ta = bt(b, 'A'); if (ta) { e.kzPsn = Math.max(e.kzPsn || 0, 180); e.kzPK = Math.max(e.kzPK || 1, (ta >= 6 ? 2 : 1) * bgK('caltrop', 'dmg', b.up)); e.kzPD = ta >= 10 ? 1 : e.kzPD; } } continue; }
      const wx = bt(b, 'B') >= 10 ? 50 : 0;
      if (b.k !== 'abatis' || !(Math.abs(e.x - b.x) < 0.7 * HH() + wx && Math.abs(e.y - b.y) < 20 + wx * 0.3)) continue;
      if (!e.abT || G.t - e.abT > 30) { e.abT = G.t; G.damageOni(e, 1, false, false, hitOpt(c, e, 0.12 * dm(b), Math.sign(e.x - b.x) || 1, b));
        const ta = bt(b, 'A'); if (ta) { e.kzBleed = Math.max(e.kzBleed || 0, 240); e.kzBlK = (ta >= 6 ? 2 : 1) * (ta >= 10 ? 1.3 : 1); }
        const tb = bt(b, 'B'); if (tb && !e.boss && !e.abStun) { e.abStun = 1; e.stun = Math.max(e.stun || 0, tb >= 6 ? 90 : 60); }
        b.hp -= e.atk * 0.3; if (b.hp <= 0) breakStruct(c, b); }
      k = Math.min(k, bt(b, 'B') >= 6 ? 0.3 : 0.45); }
    return k; }

  /* ---------- 攻城兵器（放進 G.E，主角與夥伴都打得到） ---------- */
  function spawnObj(c, kind, x, y, hp, o) { const e = G.spawnOni(x, y, 0, c.lv, 'akaoni'); if (!e) return null; Object.assign(e, { _gd: 1, elite: 0, wo: kind, kz: 1, hp, hpMax: hp, atk: 0, ratio: kind === 'ram' ? 1.5 : 1.2, face: -1, st: 'walk', alpha: 1, delay: 0 }, o || {}); return e; }
  function spawnRam(c) { const r = c.M.routes[0], p = rpt(r), e = spawnObj(c, 'ram', p[0], p[1] - 10, refHp(c) * 6); if (!e) return; e.face = 1;
    for (let k = 0; k < 4; k++) { const f = spawnFoe(c, rnd(['yaribushi', 'doma_spear_soldier']), p[0] + R(-40, 40), p[1]); if (f) { f.ram = e; f.slot = k; } } hush(c, '破城槌出現！打倒推槌的兵就會停'); return e; }
  function spawnCart(c) { const r = c.M.routes[0], p = rpt(r), e = spawnObj(c, 'cart', p[0], p[1] - 10, refHp(c) * 4); if (!e) return;
    for (let k = 0; k < 2; k++) { const f = spawnFoe(c, 'ashigun', p[0] + R(30, 70), p[1] + (k ? 18 : -18)); if (f) f.cart = e; } G.UI.toast('竹束車推進：正面打不到後面的鐵砲兵'); }
  function spawnLadder(c, p) { const e = spawnObj(c, 'ladder', p[0], p[1], 3, { hits: 3, sT: 60 }); }
  function objStep(e) { const c = K.c; e.kb = 0; if (e.st === 'hurt') { e.st = 'walk'; } if (e.flash > 0) e.flash--; e.t++;
    if (e.st === 'dead') { if (e.hold === undefined) e.hold = 60; e.alpha = Math.max(0, 1 - Math.max(0, e.t - e.hold) / 40); return; }
    if (!c || c.done) return;
    const B = baseObj(c);
    if (e.wo === 'ram') { const pushers = Math.max(c.sto && !c.ramHit ? 5 : 0, G.E.filter(q => q.ram === e && q.st !== 'dead' && q.kt && q.kt.push).length);   /* 劇情合戰：第一下一定撞得到門（之後才照平常：推的人倒了就停） */
       const dx = B.x - e.x, dy = B.y + 20 - e.y, d = Math.hypot(dx, dy);
      if (e.roll) { e.roll = Math.min(5.5, e.roll * 1.045); e.face = Math.sign(dx) || 1; e.mv = 1; if (G.t % 5 === 0) G.FX.push({ k: 'dust', x: e.x, y: e.y + 6, t: 0, life: 18 }); const gy = B.y - 12 - e.y, gd = Math.hypot(dx, gy); if (gd > 8) { e.x += dx / gd * e.roll; e.y += gy / gd * e.roll; return; }
        B.hurt(c.bhpMax * 0.04, e); c.ramHit = (c.ramHit || 0) + 1; SC.shake = 5; VX.s2('fx_blast', { x: B.x, y: B.y - 14, k: 1.1, life: 26 }); e.hp = 0; e.st = 'dead'; e.t = 0; e.hold = 90; return; }   /* 月夜城第 2 波：打壞的破城槌衝到門前，撞一下就散掉 */
      if (d > (c.sto ? 46 : 70)) { if (pushers) { const sp = 0.32 + 0.06 * pushers; e.x += dx / d * sp; e.y += dy / d * sp; e.face = Math.sign(dx) || 1; e.mv = 1; } else e.mv = 0; }
      else { e.mv = 0; if (pushers && (e.hitT = (e.hitT || 0) + 1) % 120 === 0) { B.hurt(c.bhpMax * 0.04 * (1 + c.diff * 0.15) * (c.hold9 || 1), e); c.ramHit = (c.ramHit || 0) + 1; SC.shake = 3; G.FX.push({ k: 'dust', x: B.x, y: B.y + 10, t: 0, life: 20 }); } } }
    else if (e.wo === 'cart') { const dx = B.x - e.x, dy = B.y - e.y, d = Math.hypot(dx, dy); e.face = Math.sign(dx) || 1; if (d > 260) { e.x += dx / d * 0.38; e.y += dy / d * 0.38; e.mv = 1; } else e.mv = 0;
      for (const q of G.E) if (q.cart === e && q.st === 'walk' && !(q.kt && q.kt === null)) { /* 鐵砲兵跟在車後 */ if (d > 260 && Math.hypot(q.x - e.x, q.y - e.y) > 50) { q.x += (e.x - e.face * 55 - q.x) * 0.08; q.y += (e.y + (q.y > e.y ? 18 : -18) - q.y) * 0.08; } } }
    else if (e.wo === 'ecannon') { e.face = -1; if ((e.fT = (e.fT || 200) - 1) <= 0) { e.fT = 360 - c.diff * 40; const inR = o => Math.hypot(o.x - e.x, (o.y - e.y) * 1.4) < 700, L = [H].concat(c.units.filter(u => u.hp > 0), c.st.filter(b => b.hp > 0)).filter(inR); if (!L.length) { e.fT = 60; return; } const t = inR(H) && Math.random() < 0.55 ? H : rnd(L);   /* r3.301.0：射程 700 */
        const tx = t.x + R(-30, 30), ty = t.y + R(-12, 12); c.fx.push({ k: 'warn', x: tx, y: ty, t: 0, life: 75, hide: t !== H, done: () => blast(c, tx, ty, e) }); VX.s2('fx_muzzle_big', { x: e.x - 50, y: e.y - 30, k: 0.9, life: 16 }); } } }
  function blast(c, x, y, src) { VX.s2('fx_blast', { x, y, k: 1.4, life: 30 }); SC.shake = Math.max(SC.shake || 0, 2); const r = 75;
    if (Math.hypot(H.x - x, (H.y - y) * 1.5) < r) G.hurtHero(refAtk(c) * 2.2, x);
    for (const u of c.units) if (u.hp > 0 && Math.hypot(u.x - x, (u.y - y) * 1.5) < r) hurtUnit(u, refAtk(c) * 3);
    for (const b of c.st) if (b.hp > 0 && Math.hypot(b.x - x, (b.y - y) * 1.5) < r + 20) hurtStruct(b, b.hpMax * 0.2); }
  /* 傷害修正：竹束車正面、梯子 3 下、盾壁、篝火加攻、槍衾 */
  const dmg0 = G.damageOni;
  G.damageOni = function (e, mult, big, fc, opt) {
    if (e.wo === 'ladder') { if (e.st === 'dead') return; e.flash = 8; e.hits--; e.hp = Math.max(0, e.hits); if (e.hits <= 0) { e.st = 'dead'; e.t = 0; hush(K.c, '攻城梯被打壞・牆上的忍者跳下來了'); jumpDown(e); } return; }
    if (e.cart && e.cart.st !== 'dead' && e.cart.hp > 0) { const ax = opt && opt.party ? (opt.src ? opt.src.x : e.x - opt.party.face * 50) : H.x; if ((ax - e.cart.x) * e.cart.face > 0) { mult *= 0.15; if (G.t % 20 === 0) G.NUMS.push({ x: e.x, y: e.y - HH() * S(e.y) - 14, v: '擋', t: 0 }); } }
    if (e.roll) return;
    const was = e.st; dmg0(e, mult, big, fc, opt);
    if (e.wo === 'ram' && e.st === 'dead' && was !== 'dead' && K.c && K.c.sto && !K.c.ramHit) { e.st = 'walk'; e.t = 0; e.hp = 1; e.roll = 0.8; VX.s2('fx_blast', { x: e.x, y: e.y - 20, k: 1, life: 26 }); SC.shake = 3; if (K.c.onRoll) K.c.onRoll(e); }   /* 劇情合戰：撞門以前被打壞，不補新的，壞掉的車自己衝上城門（原本會一直補一台，第 2 波永遠打不完） */
    if (e.kz && e.st === 'dead' && was !== 'dead' && K.c && !K.c.done && !e.wo) { const c = K.c; c.rice += Math.round(e.elite ? 60 + (gu('rice') >= 10 ? 50 : 0) : 18); c.kills++; if (e.elite) c.gk += 3; if (Math.random() < 0.14 || (e.elite && gu('loot') >= 3)) c.bags.push({ x: e.x, y: e.y, t: 0 });
      if (Math.random() < (e.kzBoss ? 1 : e.elite ? 0.35 : 0.04) * (gu('loot') >= 6 ? 2 : 1) || (gu('loot') >= 10 && (e.kzBoss || e.boss))) c.bags.push({ x: e.x + 12, y: e.y + 4, t: 0, it: rnd(IK) }); }   // r3.60.0：合戰道具
  };

  /* ---------- 我方兵 ---------- */
  function dispatch(c, k, free) { const U = UNIT[k], L = lvU(k), n = 4 + (L >= 5 ? 1 : 0) + (L >= 10 ? 1 : 0) + (ulv(c, k) >= 3 ? 1 : 0) + (gu('bar') >= 10 ? 1 : 0), cap = CAP() + (free ? 6 : 0) - c.units.filter(u => u.hp > 0).length;   // r3.60.0：上限 30（兵舍 +10／級）、一隊 4～6 人
    if (!free) { if (!unlocked(k)) return G.UI.toast(U.n + '尚未解鎖'); if ((c.cdU[k] || 0) > 0) return; if (c.rice < uRice(k)) return G.UI.toast('兵糧不足'); } if (cap <= 0) return G.UI.toast('兵力已滿（最多 ' + CAP() + ' 名）');
    if (!free) { c.rice -= uRice(k); c.cdU[k] = Math.round(U.cd * (1 - 0.04 * gu('drill')) * (gu('drill') >= 6 ? 0.75 : 1) * (gu('bar') >= 3 ? 0.8 : 1)); if (gu('drill') >= 10) c.buf.aspd10 = c.t + 600; } const B = c.M.base, mh = uHp(c, k), ma = uAtk(c, k), sq = { k, i: (c.sqN = (c.sqN || 0) + 1), ord: K.ordAll && K.ordAll !== 'hold' ? K.ordAll : 'atk' };
    for (let j = 0; j < Math.min(n, cap); j++) { const x = B.x + (c.M.gate ? R(-60, 60) : R(60, 110)), y = B.y + (c.M.gate ? R(60, 100) : R(20, 70));
      c.units.push({ k, U, sq, j, x, y, face: c.M.gate ? 1 : 1, hp: refAtk(c) * U.hp * HPK * mh, hpMax: refAtk(c) * U.hp * HPK * mh, atkK: U.atk * ma, inv: gu('drill') >= 3 ? 180 : 0, st: 'walk', t: 0, cd: 30 + j * 25, ph: Math.random() * 999, alpha: 0 }); }
    if (!free) hush(c, '出兵：' + U.n + ' Lv' + L + (ulv(c, k) ? '・強化 +' + ulv(c, k) : '')); return sq; }
  function hurtUnit(u, d, src) { if (u.hp <= 0) return; const c = K.c; let k = 1;
    if (c) { for (const b of c.st) if (b.k === 'bamboo' && b.hp > 0 && inZ(b, u.x, u.y, 90)) { k = Math.min(k, bamK(b)); }
      const ts = uT('shield', 'A'); if (k === 1 && u.k !== 'shield' && ts) for (const s of c.units) if (s.k === 'shield' && s.hp > 0 && Math.hypot(s.x - u.x, s.y - u.y) < tv(ts, 70, 100, 130, 0)) { k = tv(ts, 0.5, 0.4, 0.3, 1); break; } }
    if (u.inv > 0) return; if (Math.random() < uEv(c, u.k)) { G.NUMS.push({ x: u.x, y: u.y - HH() * S(u.y) - 8, v: '閃', t: 0 }); return; } k *= uDr(c, u.k); if (c && buf(c, 'dr')) k *= 0.7; const L = lvU(u.k);
    const tf = u.k === 'shield' ? uT('shield', 'B') : 0; if (tf) { k *= tv(tf, 0.7, 0.55, 0.45, 1); if (tf >= 6 && src && !src.boss && Math.random() < 0.25) src.stun = Math.max(src.stun || 0, 60); if (tf >= 10 && src && src.st !== 'dead' && !RANGED.has(src.type) && c) G.damageOni(src, 1, false, false, hitOpt(c, src, d * 0.2 / refHp(c), -(src.face || 1), u)); }
    const tq = u.k === 'spear' ? uT('spear', 'A') : 0; if (tq && u.hp < u.hpMax * (tq >= 10 ? 0.6 : 0.3)) k *= tq >= 6 ? 0.33 : 0.5;   /* 槍陣不退 */
    u.hp -= d * k; u.fl = 8; if (u.st !== 'atk' && !tf) { u.st = 'hurt'; u.t = 0; }   /* 不動：不會被打退 */
    if (u.hp <= 0 && c) { const rp = c.st.find(b => b.k === 'ricepile' && b.hp > 0 && bA(b, 'B') && (b.rev || 0) < (bt(b, 'B') >= 6 ? 2 : 1)); if (rp) { rp.rev = (rp.rev || 0) + 1; u.hp = u.hpMax * (bt(rp, 'B') >= 10 ? 1 : 0.5); u.x = rp.x + R(-30, 30); u.y = rp.y + 26; u.inv = 120; u.st = 'walk'; u.t = 0; healMote(u.x, u.y); VX.ring && VX.ring({ x: u.x, y: u.y, r1: 1, life: 20, col: '150,230,150', lw: 0.1 }); return; } }   /* 兵糧所・急救 */
    if (u.hp <= 0) { u.hp = 0; u.st = 'dead'; u.t = 0; } }
  const bamK = b => tv(bt(b, 'A'), 0.5, 0.2, 0.2, Math.max(0.55, 0.7 - 0.02 * bgN('bamboo', b.up)));   /* 竹束：身後減傷 30%（厚束 50%／80%，⑩四周） */
  const bamGun = (c, u) => { let k = 1; for (const b of c.st) if (b.k === 'bamboo' && b.hp > 0 && bA(b, 'B') && Math.hypot(b.x - u.x, b.y - u.y) < 110) k = Math.min(k, bt(b, 'B') >= 6 ? 0.55 : 0.7); return k; };
  const bamCrit = (c, u) => c.st.some(b => b.k === 'bamboo' && b.hp > 0 && bt(b, 'B') >= 10 && Math.hypot(b.x - u.x, b.y - u.y) < 110);
  function targetFor(c, u) { let best = null, bd = 1e9; const ninjaPri = u.k === 'ninja';
    const cnt = new Map(); for (const o of c.units) if (o !== u && o.hp > 0 && o.tg) cnt.set(o.tg, (cnt.get(o.tg) || 0) + 1);   /* r3.444.0：同一個敵人已經很多人在打 → 優先度降低（分散） */
    for (const e of G.E) { if (!e.kz || e.st === 'dead' || e.delay > 0 || (e.type === 'ninja' && !revealed(c, e) && !(wallN(e) && u.U.rg)) || (wallN(e) && !u.U.rg)) continue; let d = Math.hypot(e.x - u.x, (e.y - u.y) * 1.4) + 40 * (cnt.get(e) || 0);
      if (ninjaPri && e.wo && e.wo !== 'ecannon') d -= 600; if (e.wo === 'ladder' && !ninjaPri) d += 300; if (d < bd) { bd = d; best = e; } }
    if (bd < 650) return best;
    /* r3.301.0：「突擊」時附近沒有敵兵 → 往敵方建築推進（大砲、破城槌、雲梯…；之後的箭樓、城門同規則） */
    if ((u.sq && u.sq.ord || 'atk') === 'atk') { let bo = null, bod = 1e9; for (const e of G.E) { if (!e.kz || !e.wo || e.st === 'dead' || e.wo === 'ladder' && !u.U.rg && wallN(e)) continue; const d = Math.hypot(e.x - u.x, (e.y - u.y) * 1.4); if (d < bod) { bod = d; bo = e; } } if (bo) return bo; }
    return null; }
  function stepUnits(c) { const done = c.done;
    for (const u of c.units) { u.t++; if (u.fl > 0) u.fl--; if (u.inv > 0) u.inv--; if (u.alpha < 1 && u.hp > 0) u.alpha = Math.min(1, u.alpha + 0.06);
      if (u.st === 'dead') { u.alpha = Math.max(0, 1 - u.t / 50); continue; }
      if (u.st === 'hurt') { if (u.t > 14) { u.st = 'walk'; u.t = 0; } continue; }
      if (done) { u.st = 'walk'; continue; }
      const U = u.U; if (!u.tg || u.tg.st === 'dead' || G.t % 20 === (u.j * 5) % 20) u.tg = targetFor(c, u);
      const od = u.sq.ord || 'atk';   // r3.56.0：指揮——突擊 atk／固守 hold／隨我 follow／撤退 back
      if (od === 'back') u.tg = null; else if (u.tg && od !== 'atk') { const ax = od === 'hold' ? u.sq.hx : H.x, ay = od === 'hold' ? u.sq.hy : H.y; if (Math.hypot(u.tg.x - ax, (u.tg.y - ay) * 1.4) > (od === 'hold' ? 170 : 230)) u.tg = null; }
      const e = u.tg, rg = U.rg, reach = e ? (rg ? U.reach * (1 + (towerNear(c, u) ? 0.3 : 0) + (u.k === 'gun' ? tv(uT('gun', 'B'), 0.3, 0.45, 0.45, 0) : 0) + (u.k === 'gun' && bamGun(c, u) < 0.6 ? 0.3 : 0)) : U.reach + G.bodyX(e)) : 0;
      u.spk = spdK(c, u);
      if (u.st === 'walk') { u.cd--;
        if (!e) { /* 沒敵人：依指揮站位（突擊／撤退＝據點前；固守＝下令處；隨我＝主角身後） */ const B = c.M.base;
          /* r3.444.0：站位間距 50（橫）／34（縱，×1.4＝48）都大於互推距離，站定後不會被推來推去 */
          const cx = (u.j % 4 - 1.5) * 48, ry = Math.floor(u.j / 4) * 34;   /* 一隊 4～7 人：每排 4 人（間隔 48）、第二排往下 34 */
          let hx = B.x + (c.M.gate ? (u.sq.i % 3 - 1) * 210 + cx : 220 + cx + (Math.floor(u.sq.i / 3) % 3) * 210), hy = B.y + (c.M.gate ? 110 + (u.sq.i % 2) * 80 : 60 + (u.sq.i % 3) * 80) + ry;
          if (od === 'hold') { hx = u.sq.hx + cx; hy = u.sq.hy + ry - 17; } else if (od === 'follow') { hx = H.x - (H.face || 1) * (110 + (u.sq.i % 3) * 60) + cx; hy = H.y + (u.sq.i % 2 ? 40 : -40) + ry; }
          if ((od === 'back' || (od === 'hold' && Math.hypot(u.sq.hx - c.M.base.x, u.sq.hy - c.M.base.y) < 200)) && Math.hypot(u.x - hx, u.y - hy) < 60) u.hp = Math.min(u.hpMax, u.hp + u.hpMax * 0.004);   /* 攻擊點在本陣附近＝回本陣補血 */
          G.troopWalk(u, hx, hy, U.sp); continue; }
        const dx = e.x - u.x, dy = e.y - u.y, dd = Math.hypot(dx, dy * 1.4); if (Math.abs(dx) > 3) u.face = Math.sign(dx);
        if (dd <= reach && Math.abs(dy) < (rg ? 400 : 26 + G.bodyX(e) * 0.3)) { u.mv = 0; if (u.cd <= 0) { u.st = 'atk'; u.t = 0; u.hit = false; const r = unitRec(u, 'attack'); u.atkMs = r ? Math.max(500, A.dur(r)) * (G.enemyUnit(u.U.u) && G.enemyUnit(u.U.u).v2 ? 1 : 1.25) : 1000;   /* r3.298.0：新圖照原速播 */ } }
        else { u.mv = 1; const sp = U.sp * (u.spk || 1);   /* r3.444.0：直接朝目標走（原本先斜 45° 再橫走＝排成一直線）；近戰在目標左右、上中下分站位，遠程停在射程 85% 處 */
          let ax, ay; const ln = ((u.j | 0) + (u.sq.i | 0)) % 3 - 1;
          if (rg) { const n = Math.max(1, dd), k = reach * 0.85 / n; ax = e.x - dx * k; ay = e.y - dy * k + ln * 14; }
          else { const side = Math.sign(-dx) || -1; ax = e.x + side * Math.max(20, reach * 0.75); ay = e.y + ln * 18; }
          const gx = ax - u.x, gy = ay - u.y, gd = Math.hypot(gx, gy) || 1; G.tryMove(u, gx / gd * sp, gy / gd * sp * 0.75); } }
      else if (u.st === 'atk') { const ms = u.t * TK;
        if (!u.hit && ms >= u.atkMs * (u.U.rg ? sT(u.U.u, 0.45) : 0.45)) { u.hit = true; if (e && e.st !== 'dead') unitHit(c, u, e); }
        if (ms >= u.atkMs) { u.st = 'walk'; u.t = 0; u.cd = cdOf(c, u); u.rl = u.cd; } } }
    sepUnits(c);
    if (G.t % 120 === 0) c.units = c.units.filter(u => u.hp > 0 || u.alpha > 0);
    for (const k in c.cdU) if (c.cdU[k] > 0) c.cdU[k]--; }
  /* r3.308.0：士兵保持最小距離（44），不再疊在一起 */
  const SEP = 44;
  function sepUnits(c) { const L = c.units.filter(u => u.hp > 0 && u.st !== 'dead'); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], dx = b.x - a.x, dy = (b.y - a.y) * 1.4, d = Math.hypot(dx, dy);
      if (d >= ((!a.mv && !b.mv && a.st === 'walk' && b.st === 'walk') ? 30 : SEP)) continue; const n = d > 0.01 ? [dx / d, dy / d] : [Math.random() - 0.5, Math.random() - 0.5], p = (SEP - d) * 0.25;
      const ax = a.x - n[0] * p, ay = a.y - n[1] * p / 1.4, bx = b.x + n[0] * p, by = b.y + n[1] * p / 1.4; if (SC.walkable(ax, ay)) { a.x = ax; a.y = ay; } if (SC.walkable(bx, by)) { b.x = bx; b.y = by; } } }
  const towerNear = (c, u) => c.st.some(b => b.k === 'tower' && b.hp > 0 && Math.hypot(b.x - u.x, b.y - u.y) < 90);
  function cdOf(c, u) { const sp = 1 / ((buf(c, 'spd') ? 1.3 : 1) * (buf(c, 'rally') ? 1.3 * cmdK() : 1) * (1 + (ugOf(u.k).spd || 0) / 100 * ugN(c, u.k)) * aspK(c, u)); return Math.round(cdOf0(c, u) * sp); }
  /* r3.310.0：攻速（烽火 +20／30%、號令⑩ +20%）、移速（烽火⑩、號令⑩ +20%） */
  function aspK(c, u) { let a = (c.buf && c.buf.aspd10 > c.t) ? 1.3 : 1; for (const b of c.st) if (b.k === 'brazier' && b.hp > 0 && bA(b, 'B') && Math.hypot(b.x - u.x, b.y - u.y) < braR(b)) a = Math.max(a, bt(b, 'B') >= 6 ? 1.3 : 1.2);
    if (uT('samurai', 'A') >= 10 && c.units.some(s => s.k === 'samurai' && s.hp > 0 && s !== u && Math.hypot(s.x - u.x, s.y - u.y) < 160)) a *= 1.2; return Math.min(1.6, a); }
  function spdK(c, u) { let a = 1; for (const b of c.st) if (b.k === 'brazier' && b.hp > 0 && bt(b, 'B') >= 10 && Math.hypot(b.x - u.x, b.y - u.y) < braR(b)) a = 1.2;
    if (uT('samurai', 'A') >= 10 && c.units.some(s => s.k === 'samurai' && s.hp > 0 && s !== u && Math.hypot(s.x - u.x, s.y - u.y) < 160)) a = Math.max(a, 1.2); return a; }
  function cdOf0(c, u) { const U = u.U; if (u.k === 'gun') { const t = uT('gun', 'A'); return (t ? (t >= 6 ? 35 : 45) : U.rel) * bamGun(c, u); }
    return u.k === 'ninja' ? 26 : u.k === 'bow' ? 70 : 46; }
  function unitHit(c, u, e) { let m = u.atkK * (ulv(c, u.k) >= 6 ? 1.2 : 1) * (buf(c, 'atk') ? 1.25 : 1) * (buf(c, 'rally') ? 1.3 : 1), sp = 1, as = 0;
    const tg = u.k === 'gun' ? uT('gun', 'B') : 0; if (tg && (e.elite || e.boss)) sp *= tv(tg, 2, 2.5, 2.5, 1);
    const tn = u.k === 'ninja' ? uT('ninja', 'B') : 0; if (tn && Math.random() < (tn >= 6 ? 0.25 : 0.15)) { sp *= 3; as = 1; G.NUMS.push({ x: e.x, y: e.y - HH() * S(e.y) - 18, v: '暗殺', t: 0 }); }
    if (u.k === 'gun' && uT('gun', 'A') >= 10 && (u.shotN = (u.shotN || 0) + 1) % 3 === 0) sp *= 2;   /* 三段擊⑩：每 3 發必會心 */
    if (u.k === 'gun' && bamCrit(c, u) && Math.random() < 0.3) sp *= 2;   /* 銃眼⑩ */
    if (uT('ninja', 'A') >= 10 && e.smoke > 0) sp *= 1.3;
    const tc = u.k === 'samurai' ? uT('samurai', 'B') : 0; if (tc && u.lastT !== e) { u.lastT = e; sp *= tv(tc, 2, 2.5, 2.5, 1); if (!e.boss) e.kb = (e.kb || 0) + u.face * 6; } else if (tc >= 10 && !e.boss) e.kb = (e.kb || 0) + u.face * 4;
    const tk = u.k === 'spear' ? uT('spear', 'B') : 0; if (tk && u.lastS !== e) { u.lastS = e; if (!e.boss) { e.kb = (e.kb || 0) + u.face * (tk >= 10 ? 14 : 7); if (tk >= 6) e.stun = Math.max(e.stun || 0, tk >= 10 ? 60 : 30); } }
    let au = auraK(c, u); if (K.drumT > 0 && Math.hypot(u.x - H.x, u.y - H.y) < 260) au *= 1.15; const ts = uT('samurai', 'A'); if (ts && c.units.some(s => s.k === 'samurai' && s.hp > 0 && s !== u && Math.hypot(s.x - u.x, s.y - u.y) < 160)) au *= ts >= 6 ? 1.4 : 1.25;
    m *= Math.min(1.6, au) * capM(sp);   /* 光環最多 ×1.6；特殊倍率超過 ×3 打三折 */
    const opt = hitOpt(c, e, m, u.face, u); m = 1; u.asK = as;
    if (u.U.rg) { const o = sxy(u.U.u, u, 1); tracer(o[0], o[1], e.x, e.y - HH() * 0.5 * S(e.y) * (e.ratio || 1), u.k === 'gun' ? 'gun' : uB('bow', 'A') ? 'fire' : 'arrow'); }
    else G.FX.push({ k: 'dust', x: e.x, y: e.y, t: 0, life: 10 });
    G.damageOni(e, m, false, false, opt);
    const near = (r, skip) => G.E.filter(q => q.kz && q.st !== 'dead' && !q.wo && !skip.includes(q) && Math.hypot(q.x - e.x, (q.y - e.y) * 1.4) < r);
    if (tg >= 10) { const b = near(80, [e])[0]; if (b) G.damageOni(b, 1, false, false, hitOpt(c, b, opt.atk / refHp(c) * 0.6 * Math.max(0.05, 1 - (b.def || 0) / ((b.def || 0) + 80)), u.face, u)); }   /* 狙擊⑩：貫穿 */
    const tb = u.k === 'bow' ? uT('bow', 'B') : 0; if (tb && Math.random() < tv(tb, 0.3, 0.5, 0.7, 0) && e.st !== 'dead') { { const o = sxy(u.U.u, u, 1); tracer(o[0], o[1], e.x, e.y - 20, 'arrow'); } G.damageOni(e, 1, false, false, hitOpt(c, e, u.atkK, u.face, u)); }
    const tf = u.k === 'bow' ? uT('bow', 'A') : 0; if (tf && e.st !== 'dead' && !e.wo) { e.kzBurn = 240; e.kzBK = Math.max(e.kzBK || 1, tf >= 6 ? 2 : 1); if (tf >= 10) { const b = near(90, [e])[0]; if (b) { b.kzBurn = 240; b.kzBK = Math.max(b.kzBK || 1, 2); } } }
    const tm = u.k === 'ninja' ? uT('ninja', 'A') : 0; if (tm && (!u.smT || G.t - u.smT > (tm >= 6 ? 480 : 720))) { u.smT = G.t; VX.s2('fx_smoke', { x: e.x, y: e.y, k: 1.6, life: 50 }); for (const q of G.E) if (q.kz && q.st !== 'dead' && Math.hypot(q.x - e.x, q.y - e.y) < (tm >= 6 ? 150 : 110)) q.smoke = 120; }
    if (as && tn >= 10 && (e.st === 'dead' || e.hp <= 0)) { u.inv = 180; u.alpha = 0.35; u.cd = 0; }   /* 暗殺⑩：擊殺後隱身 3 秒 */ }
  /* r3.308.0：攻擊加成（篝火 +20%／戰火 +40%、大旗・鼓舞 +25%） */
  function auraK(c, u) { let a = 1; for (const b of c.st) { if (b.hp <= 0) continue;
      if (b.k === 'brazier' && Math.hypot(b.x - u.x, b.y - u.y) < braR(b)) a = Math.max(a, tv(bt(b, 'A'), 1.4, 1.55, 1.55, 1.2)); } return a; }
  /* r3.298.1：我方士兵／敵兵的放箭點、槍口（新版圖有標；舊圖照原本胸口高度） */
  const sxy = (type, o, ratio) => { const q = G.shotXY && G.shotXY(type, o.x, o.y, o.face, ratio); return q || [o.x, o.y - HH() * 0.55 * S(o.y)]; };
  const sT = (type, def) => { const u = G.enemyUnit(type); return u && u.shot ? u.shot.t : def; };
  const AX_glow = col => (G.AMBX && G.AMBX.glow ? G.AMBX.glow(col) : document.createElement('canvas'));
  function tracer(x0, y0, x1, y1, k) { if (++TRN > 8) return; const life = k === 'gun' ? 7 : 12;
    VX.custom((o, g) => { const a = 1 - o.t / o.life, p = Math.min(1, o.t / (life * 0.7)); g.save();
      if (k === 'gun') { g.strokeStyle = 'rgba(255,200,120,' + 0.8 * a + ')'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + (x1 - x0) * p, y0 + (y1 - y0) * p); g.stroke(); }
      else { const x = x0 + (x1 - x0) * p, y = y0 + (y1 - y0) * p - Math.sin(p * Math.PI) * 22, an = Math.atan2(y1 - y0 - Math.cos(p * Math.PI) * 22 * Math.PI, x1 - x0); g.translate(x, y); g.rotate(an);
        /* r3.343.0：改用箭矢圖（木桿＋箭羽＋鐵鏃，和弓同一張），沒載到才畫線 */
        const fc = A.get('fx_common'), r = fc && fc.fx && fc.fx.projectile_arrow_a, im = r && fc.imgs[r.f[0][7] || 0];
        if (p < 1 && im) { const q = r.f[0], sc = HH() * S(y1) / 130 * 0.75; g.globalAlpha = Math.min(1, a * 1.6); g.strokeStyle = 'rgba(255,245,225,.22)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-q[2] * sc * 0.9, 0); g.lineTo(-q[2] * sc * 0.35, 0); g.stroke();
          g.drawImage(im, q[0], q[1], q[2], q[3], -q[4] * sc, -q[5] * sc, q[2] * sc, q[3] * sc); if (k === 'fire') { g.globalCompositeOperation = 'lighter'; g.drawImage(AX_glow('255,150,60'), q[2] * sc * 0.25 - 7, -7, 14, 14); } }
        else if (!im) { g.strokeStyle = k === 'fire' ? 'rgba(255,150,60,' + a + ')' : 'rgba(150,110,70,' + a + ')'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-16, 0); g.lineTo(6, 0); g.stroke(); }
        else if (o.t < life + 2) { g.fillStyle = 'rgba(255,230,160,.6)'; g.beginPath(); g.arc(4, 0, 4, 0, 6.283); g.fill(); } }
      g.restore(); }, life, 'o');
    if (k === 'gun') VX.s2('fx_muzzle', { x: x0 + Math.sign(x1 - x0) * 14, y: y0, k: 0.5, life: 8, flip: x1 < x0 }); }
  function unitRec(u, n) { const un = G.enemyUnit(u.U.u); if (!un) return null; const X = un.act; return n === 'attack' ? X.attack || X.atk : n === 'hurt' ? X.hit || X.hurt : n === 'dead' ? X.death || X.fall || X.hit : X.walk || X.idle; }
  function drawUnit(u) { const un = G.enemyUnit(u.U.u); if (!un) return; const s = S(u.y), base = HH() * s / (un.vm || un.refE || 140);
    let rec = unitRec(u, 'walk'), fr; if (!rec) return;
    if (u.st === 'atk') { const r = unitRec(u, 'attack'); if (r) { rec = r; fr = A.frameAt(r, u.t * TK, u.atkMs); } }
    else if (u.st === 'hurt') { const r = unitRec(u, 'hurt'); if (r) { rec = r; fr = A.frameAt(r, u.t * TK); } }
    else if (u.st === 'dead') { const r = unitRec(u, 'dead'); if (r) { rec = r; fr = A.frameAt(r, u.t * TK); } }
    if (!fr && u.k === 'gun' && un.act.reload && u.cd > 0 && u.rl > 0) { rec = un.act.reload; fr = A.frameAt(rec, (u.rl - u.cd) * TK, u.rl * TK); }   /* r3.298.0：鐵砲冷卻時播裝填（三段擊冷卻短，裝填也跟著快） */
    if (!fr) { const id = !u.mv && un.act.idle; if (id) { rec = un.act.idle; fr = A.frameAt(rec, G.t * TK + u.ph); } else fr = u.mv ? A.frameAt(rec, G.t * TK + u.ph) : rec.f[0]; }   /* r3.298.0：站著播待機 */
    const a = u.alpha; if (K.c && ulv(K.c, u.k) >= 6 && u.hp > 0) { ctx.save(); ctx.globalAlpha = a * (0.55 + 0.25 * Math.sin(G.t * 0.1 + u.ph)); ctx.strokeStyle = ulv(K.c, u.k) >= 10 ? '#ffd76a' : '#e3c27a'; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.ellipse(u.x, u.y + 2, 18 * s, 6 * s, 0, 0, 6.283); ctx.stroke(); ctx.restore(); }   /* r3.67.0：精銳金環 */
    ctx.save(); ctx.globalAlpha = a; sashimono(u.x, u.y, u.face, true, s); ctx.restore();
    A.draw(un, fr, u.x, u.y, base * (rec.k || 1), u.face < 0, a);
    if (u.fl > 0) { ctx.save(); ctx.globalAlpha = u.fl / 16; ctx.fillStyle = '#fff'; ctx.restore(); }
    if (u.hp > 0 && u.hp < u.hpMax) { const w = 26 * s, y = u.y - HH() * s - 4; ctx.fillStyle = 'rgba(10,8,12,.7)'; ctx.fillRect(u.x - w / 2 - 1, y - 1, w + 2, 4); ctx.fillStyle = '#5aa0e8'; ctx.fillRect(u.x - w / 2, y, w * u.hp / u.hpMax, 2); } }

  /* ---------- 防禦物 ---------- */
  const bCostOf = k => Math.round(DEF[k].cost * (1 - 0.04 * gu('eng')) * RK()), fixCost = b => Math.ceil(DEF[b.k].cost * (b.hpMax - b.hp) / b.hpMax * 0.6 * (1 - 0.05 * gu('eng')) * RK());
  function build(c, sl, k, rot) { const D = DEF[k], cost = bCostOf(k); if (c.rice < cost) return G.UI.toast('兵糧不足'); c.rice -= cost; const hp = hbOf(c, k) * bgK(k, 'hp', 0);
    const b = sl.b = { k, sl, x: sl.x, y: sl.y, hp, hpMax: hp, t: 0, lv: lvD(k), up: 0, rot: ROT[k] && rot ? 1 : 0, wall: sl.wall || null, inv: gu('eng') >= 3 ? 300 : 0 }; c.st.push(b); obst(b, true); if (b.wall) c.wv = (c.wv || 0) + 1; K.menu = null;
    if (b.poly) { const q = b.poly; if (H.x > q[0][0] - 10 && H.x < q[1][0] + 10 && H.y > q[0][1] - 10 && H.y < q[2][1] + 14) { if (b.rot) H.x = q[1][0] + 30; else H.y = q[2][1] + 24; } } }
  const rotL = b => DEF[b.k].hw * HH() * S(b.y) * 0.9;
  function obst(b, on) { const D = DEF[b.k], d = SC.def; if (!D.solid) return; if (on && b.wall) { const W = b.wall, x0 = W.i * WL, y0 = W.j * WL; b.poly = W.d === 'h' ? [[x0, y0 - 10], [x0 + WL, y0 - 10], [x0 + WL, y0 + 6], [x0, y0 + 6]] : [[x0 - 10, y0], [x0 + 10, y0], [x0 + 10, y0 + WL], [x0 - 10, y0 + WL]]; d.obstacles.push(b.poly); return; } if (on) { const w = D.hw * HH() * S(b.y), L = rotL(b) * 0.75; b.poly = b.rot ? [[b.x - 16, b.y - L], [b.x + 16, b.y - L], [b.x + 16, b.y + L], [b.x - 16, b.y + L]] : [[b.x - w, b.y - 12], [b.x + w, b.y - 12], [b.x + w, b.y + 8], [b.x - w, b.y + 8]]; d.obstacles.push(b.poly); }
    else if (b.poly) { d.obstacles = d.obstacles.filter(p => p !== b.poly); b.poly = null; } }
  function hurtStruct(b, d) { if (b.hp <= 0 || b.inv > 0) return; if (b.k === 'fence') d *= tv(bt(b, 'A'), 1, 0.8, 0.7, 1); b.hp -= d; b.fl = 6;
    if (b.k === 'fence' && K.c && bA(b, 'B')) { const tb = bt(b, 'B'); let best = null, bd = 90; for (const e of G.E) if (e.kz && e.st !== 'dead' && !e.wo) { const dd = Math.hypot(e.x - b.x, (e.y - b.y) * 1.5); if (dd < bd) { bd = dd; best = e; } }   // r3.308.0：尖刺分支才反傷（30%／50%＋擊退）
      if (best) { G.damageOni(best, 1, false, false, hitOpt(K.c, best, d * tv(tb, 0.3, 0.5, 0.7, 0) * bgK('fence', 'dmg', b.up) / refHp(K.c), Math.sign(best.x - b.x) || 1, b)); if (tb >= 6 && !best.boss) best.kb = (best.kb || 0) + (Math.sign(best.x - b.x) || 1) * 7; VX.spark && VX.spark({ x: best.x, y: best.y, z: HH() * 0.4, n: 6, spd: 4, col: '255,220,150' }); } }
    if (b.hp <= 0) breakStruct(K.c, b); }
  function breakStruct(c, b) { b.hp = 0; b.dead = G.t; obst(b, false); G.FX.push({ k: 'dust', x: b.x, y: b.y, t: 0, life: 26 }); VX.s2('fx_debris', { x: b.x, y: b.y - 10, k: 1, life: 30 }); if (c) G.UI.toast(DEF[b.k].n + '被打壞了'); }
  function stepStructs(c) { TRN = 0; for (const b of c.st) { if (b.hp <= 0) continue; b.t++; if (b.fl > 0) b.fl--; if (b.inv > 0) b.inv--;
      const gunT = bt(b, 'B');
      if (b.k === 'tower' && b.t % (gunT ? 110 : 70) === 0) { const L = G.E.filter(e => e.kz && e.st !== 'dead' && e.delay <= 0 && !e.wo && (revealed(c, e) || wallN(e)) && Math.hypot(e.x - b.x, (e.y - b.y) * 1.4) < 440 * bgK('tower', 'rng', b.up) * (gunT >= 10 ? 1.3 : 1)).sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y));
        const ta = bt(b, 'A');
        for (let j = 0; j < Math.min(L.length, archN(b)); j++) { const e = L[j]; { const nk = kzImg('tower_back') ? HH() * S(b.y) / 420 : 0, na = archN(b), fx = nk ? b.x - 53 * nk + (j - (na - 1) / 2) * 62 * nk + (Math.sign(e.x - b.x) || 1) * 10 * nk : b.x + (j - 1) * 10, fy = nk ? b.y - 510 * nk - HH() * S(b.y) * 0.3 : b.y - HH() * 1.55 * S(b.y); tracer(fx, fy, e.x, e.y - 20, gunT ? 'gun' : ta ? 'fire' : 'arrow'); } b.shot = G.t; b.aim = Math.sign(e.x - b.x) || 1;
          const pk = gunT ? 2.2 * capM(gunT >= 6 && (e.elite || e.boss) ? 2 : 1) : 1; G.damageOni(e, 1, false, false, hitOpt(c, e, 0.11 * dm(b) * (1 + 0.4 * (b.gar || 0)) * pk, Math.sign(e.x - b.x) || 1, b)); if (ta) e.kzBurn = Math.max(e.kzBurn || 0, 180);
          if (ta >= 10) { const q = G.E.find(o => o !== e && o.kz && o.st !== 'dead' && !o.wo && Math.hypot(o.x - e.x, (o.y - e.y) * 1.4) < 110); if (q) { G.damageOni(q, 1, false, false, hitOpt(c, q, 0.06 * dm(b), Math.sign(q.x - b.x) || 1, b)); q.kzBurn = Math.max(q.kzBurn || 0, 180); } } } }   /* 分裂火箭：只算傷害，不另畫線 */
      if (b.k === 'cannon' && b.t % Math.round(360 / adj(b)) === 0) { let best = null, bn = 0; for (const e of G.E) { if (!e.kz || e.st === 'dead' || e.delay > 0 || e.wo === 'ladder' || Math.hypot(e.x - b.x, e.y - b.y) > 520) continue;
          const n = (bt(b, 'B') && (e.elite || e.boss) ? 99 : 0) + G.E.filter(q => q.kz && q.st !== 'dead' && Math.hypot(q.x - e.x, (q.y - e.y) * 1.5) < 80).length; if (n > bn) { bn = n; best = e; } }   /* 穿甲：先打精英／大將 */
        if (best) { const tx = best.x, ty = best.y; b.fireT = G.t; VX.s2('fx_smoke', { x: b.x + Math.sign(tx - b.x) * 30, y: b.y - 26, k: 1.1, life: 40 }); VX.s2('fx_muzzle_big', { x: b.x + Math.sign(tx - b.x) * 40, y: b.y - 22, k: 0.8, life: 14, flip: tx < b.x }); b.face = Math.sign(tx - b.x) || 1;
          const shell = (tx, ty, life) => c.fx.push({ k: 'warn', ours: 1, x: tx, y: ty, t: 0, life, done: () => { VX.s2('fx_blast', { x: tx, y: ty, k: 1.8, life: 28 }); SC.shake = Math.max(SC.shake || 0, 1.5);
            const tb = bt(b, 'B'); for (const e of G.E) if (e.kz && e.st !== 'dead' && e.wo !== 'ladder' && Math.hypot(e.x - tx, (e.y - ty) * 1.5) < canR(b)) { const pk = capM((tb && (e.elite || e.boss) ? 2 : 1) * (tb >= 10 ? 2 : 1)); G.damageOni(e, 1, true, false, hitOpt(c, e, canD(b) * pk, Math.sign(e.x - tx) || 1, b)); }
            if (tb >= 6) c.fx.push({ k: 'warn', ours: 1, x: tx, y: ty, t: 0, life: 20, done: () => { VX.s2('fx_blast', { x: tx, y: ty, k: 1.2, life: 22 }); for (const e of G.E) if (e.kz && e.st !== 'dead' && e.wo !== 'ladder' && Math.hypot(e.x - tx, (e.y - ty) * 1.5) < 80) G.damageOni(e, 1, false, false, hitOpt(c, e, canD(b) * 0.5, Math.sign(e.x - tx) || 1, b)); } }); } });   /* 穿甲⑥：落點再爆 */
          const ta = bt(b, 'A'), second = () => { const o2 = G.E.find(e => e.kz && e.st !== 'dead' && !e.wo && e.delay <= 0 && Math.hypot(e.x - tx, e.y - ty) > 120 && Math.hypot(e.x - b.x, e.y - b.y) < 520); return o2 ? [o2.x, o2.y] : [tx + R(-80, 80), ty + R(-30, 30)]; };
          shell(tx, ty, 36); if (ta) { const q = second(); shell(q[0], q[1], 50); }   /* 散彈③：一次兩發 */
          if (ta >= 10 && Math.random() < 0.6) { shell(tx + R(-40, 40), ty + R(-15, 15), 70); const q = second(); shell(q[0], q[1], 84); } } }   /* 散彈⑩：60% 二連擊 */
      if (b.k === 'oil') oilStep(c, b); }
    for (const f of c.fx) { f.t++; if (f.step && f.t >= 0) f.step(f); if (f.t === f.life && f.done) f.done(); } c.fx = c.fx.filter(f => f.t <= f.life);
    if (c.t % 60 === 0) for (const b of c.st) if (b.k === 'ricepile' && b.hp > 0) { const r = riceR(b), k = adj(b) * bgK('ricepile', 'heal', b.up) * (bt(b, 'A') >= 10 ? 2 : 1);   // r3.308.0：回血改由兵糧所（篝火不回血）
      for (const u of c.units) if (u.hp > 0 && Math.hypot(u.x - b.x, u.y - b.y) < r) { if (u.hp < u.hpMax) healMote(u.x, u.y); u.hp = Math.min(u.hpMax, u.hp + u.hpMax * 0.01 * k); }
      if (H.hp > 0 && H.hp < H.hpMax && Math.hypot(H.x - b.x, H.y - b.y) < r) { healMote(H.x, H.y); H.hp = Math.min(H.hpMax, H.hp + H.hpMax * 0.01 * k); }   /* r3.301.0：主角、夥伴也回血 */
      if (G.PARTY) for (const P of G.PARTY.list) if (P.st !== 'down' && P.hp < P.hpMax && Math.hypot(P.x - b.x, P.y - b.y) < r) { healMote(P.x, P.y); P.hp = Math.min(P.hpMax, P.hp + P.hpMax * 0.01 * k); }
      if (Math.hypot(H.x - b.x, H.y - b.y) < r) { if (H.hp < H.hpMax) healMote(H.x, H.y); H.hp = Math.min(H.hpMax, H.hp + H.hpMax * 0.005 * k); } }
  }
  const canR = b => 120 * bgK('cannon', 'rad', b.up) * (bt(b, 'A') >= 6 ? 1.5 : 1), canD = b => 0.35 * bgK('cannon', 'dmg', b.up) * (bA(b, 'A') ? 0.75 : 1);
  const archN = b => (bt(b, 'B') ? 1 : 2) + (bt(b, 'A') >= 6 ? 1 : 0) + (b.gar || 0);
  const oilD = b => 0.05 * bgK('oil', 'dmg', b.up), oilCd = b => (bA(b, 'A') ? (bt(b, 'A') >= 6 ? 12 : 20) : 15) * 60, oilR = b => 100 * (bt(b, 'B') >= 6 ? 1.5 : 1), oilL = b => 300 + (bt(b, 'B') >= 10 ? 600 : 0);
  /* r3.308.0：油壺——敵人踩到起火（地面燒 5 秒），用掉後重裝；爆壺多一次爆炸擊退 */
  function oilStep(c, b) { if (b.cd > 0) { b.cd--; return; } const e = G.E.find(q => q.kz && q.st !== 'dead' && !q.wo && q.delay <= 0 && Math.hypot(q.x - b.x, (q.y - b.y) * 1.6) < 46); if (e) ignite(c, b, 0); }
  /* r3.310.0：油壺——爆壺（爆炸擊退、⑩50% 再爆）、連壺（引燃旁邊的油壺，最多連 2 個；⑥範圍 ×1.5、⑩多燒 10 秒） */
  function ignite(c, b, hop) { b.cd = oilCd(b); const x = b.x, y = b.y, r = oilR(b), dk2 = oilD(b), life = oilL(b);
    const boom = () => { VX.s2('fx_blast', { x, y, k: 1.3, life: 24 }); SC.shake = Math.max(SC.shake || 0, 1.5); for (const q of G.E) if (q.kz && q.st !== 'dead' && q.wo !== 'ladder' && Math.hypot(q.x - x, (q.y - y) * 1.4) < 120) { G.damageOni(q, 1, true, false, hitOpt(c, q, 0.4 * bgK('oil', 'dmg', b.up), Math.sign(q.x - x) || 1, b)); if (!q.boss && !q.wo) q.kb = (q.kb || 0) + (Math.sign(q.x - x) || 1) * 9; } };
    if (bA(b, 'A')) { boom(); if (bt(b, 'A') >= 10 && Math.random() < 0.5) c.fx.push({ k: 'warn', ours: 1, x, y, t: 0, life: 30, done: boom }); }
    if (bA(b, 'B') && hop < 2) { const nx = c.st.filter(q => q !== b && q.k === 'oil' && q.hp > 0 && !(q.cd > 0) && Math.hypot(q.x - x, q.y - y) < 220).slice(0, 2 - hop); for (const q of nx) c.fx.push({ k: 'warn', ours: 1, x: q.x, y: q.y, t: 0, life: 18, done: () => { if (!(q.cd > 0) && q.hp > 0) ignite(c, q, hop + 1); } }); }
    const zs = c.fx.filter(f => f.k === 'firez'); if (zs.length >= 6) { const z = zs.sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y))[0]; z.t = Math.min(z.t, 0); z.life = Math.max(z.life, life); return; }   /* 燃燒區最多 6 片：超過就延長最近那片 */
    c.fx.push({ k: 'firez', ours: 1, x, y, t: 0, life, step(f) { if (f.t % 10 === 0) VX.s2('fx_burn', { x: x + R(-r, r) * 0.8, y: y + R(-r, r) * 0.3, k: 0.55, life: 24 });
        if (f.t % 30 === 0) for (const q of G.E) if (q.kz && q.st !== 'dead' && q.wo !== 'ladder' && Math.hypot(q.x - x, (q.y - y) * 1.8) < r) G.damageOni(q, 1, false, false, hitOpt(c, q, dk2, Math.sign(q.x - x) || 1, b)); },
      draw(f) { const a = Math.min(1, (f.life - f.t) / 40) * 0.35; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,120,40,' + a + ')'; ctx.beginPath(); ctx.ellipse(x, y, r, r / 1.8, 0, 0, 6.283); ctx.fill(); ctx.restore(); } }); }
  function stepBags(c) { for (const b of c.bags) { b.t++; if (!b.got && Math.hypot(H.x - b.x, (H.y - b.y) * 1.5) < 42) { if (b.it) { if (c.items.length >= 3) { b.got = 1; c.rice += 100; G.NUMS.push({ x: b.x, y: b.y - 30, v: (ITEM[b.it] || { n: '道具' }).n + '→兵糧 +100', t: 0 }); continue; }   /* r3.311.0：道具滿了自動換兵糧 */ b.got = 1; c.items.push(b.it); G.NUMS.push({ x: b.x, y: b.y - 30, v: ITEM[b.it].n, t: 0 }); continue; }
      b.got = 1; c.rice += 45; G.NUMS.push({ x: b.x, y: b.y - 30, v: '兵糧 +45', t: 0 }); } }
    c.bags = c.bags.filter(b => !b.got && b.t < (b.it ? 3600 : 1800)); }
  /* r3.59.0：物見櫓上的弓手（射擊時拉弓）、篝火回血光點 */
  function towerArchers(b) { const un = G.enemyUnit(bt(b, 'B') ? 'ashigun' : 'ashiyumi') || G.enemyUnit('ashiyumi'); if (!un) return; const X = un.act, at = X.attack || X.atk, id = X.idle || X.walk; if (!id) return;
    const n = archN(b), s = S(b.y), base = HH() * s / (un.vm || un.refE || 140) * 0.75, y = b.y - HH() * 1.5 * s, dt = (G.t - (b.shot || -999)) * TK, face = b.aim || 1;
    for (let j = 0; j < n; j++) { const firing = at && dt < A.dur(at), rec = firing ? at : id, fr = firing ? A.frameAt(at, dt + j * 60) : rec.f[0]; A.draw(un, fr, b.x + (j - (n - 1) / 2) * 14 * s, y, base * (rec.k || 1), face < 0, 1); } }
  function healMote(x, y) { VX.custom && VX.custom((o, g) => { const q = o.t / o.life; g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { const px = x + Math.sin(i * 2.4 + o.t * 0.1) * 10, py = y - 10 - HH() * 0.9 * q - i * 8;
      g.fillStyle = 'rgba(140,255,150,' + (1 - q) * 0.8 + ')'; g.beginPath(); g.arc(px, py, 2.4, 0, 6.283); g.fill(); } g.restore(); }, 40, 'o'); }
  /* r3.341.0：物見櫓、救護所新圖（a/kz/）。物見櫓分前後兩層：後層 → 櫓上射手（站平台）→ 前擋板；沒載到就用舊圖集 */
  const KZI = {}, kzImg = n => { let im = KZI[n]; if (!im) { im = KZI[n] = new Image(); im.src = 'a/kz/' + n + '.webp?v=' + G.VER; } return im.complete && im.naturalWidth ? im : null; };
  ['tower_back', 'tower_front', 'tower_back_dmg', 'tower_front_dmg', 'tower_destroyed', 'heal_post', 'heal_post_destroyed', 'fence_h', 'fence_h_dmg', 'fence_v', 'fence_v_dmg', 'fence_post', 'fence_debris', 'fence_debris_v'].forEach(kzImg);
  const NART = { tower: { sc: 420, cx: 240, by: 840, img: fi => fi >= 2 ? ['tower_destroyed'] : fi === 1 ? ['tower_back_dmg', 'tower_front_dmg'] : ['tower_back', 'tower_front'] },
    ricepile: { sc: 450, cx: 288, by: 367.5, img: fi => [fi >= 2 ? 'heal_post_destroyed' : 'heal_post'] }, fence: { icon: 1, img: () => ['fence_h'] } };
  function newArt(b, fi, o) { const N = NART[b.k]; if (!N || N.icon) return false; const L = N.img(fi).map(kzImg); if (!L[0]) return false; const k = HH() * S(b.y) / N.sc, X = b.x - N.cx * k, Y = b.y - N.by * k;
    const put = im => { if (im) ctx.drawImage(im, X, Y, im.naturalWidth * k, im.naturalHeight * k); };
    ctx.save(); if (o && o.a !== undefined) ctx.globalAlpha *= o.a; if (o && o.add) ctx.globalCompositeOperation = 'lighter';
    put(L[0]); if (!(o && o.add) && b.k === 'tower' && b.hp > 0 && L.length > 1) { towerArchers2(b, k, X, Y); } if (L[1]) put(L[1]); ctx.restore(); return true; }
  function towerArchers2(b, k, X, Y) { const un = G.enemyUnit(bt(b, 'B') ? 'ashigun' : 'ashiyumi') || G.enemyUnit('ashiyumi'); if (!un) return; const Xa = un.act, at = Xa.attack || Xa.atk, id = Xa.idle || Xa.walk; if (!id) return;
    const n = archN(b), s = S(b.y), base = HH() * s / (un.vm || un.refE || 140) * 0.5, fy = Y + 330 * k, cx = X + 187 * k, dt = (G.t - (b.shot || -999)) * TK, face = b.aim || 1;
    for (let j = 0; j < n; j++) { const firing = at && dt < A.dur(at), rec = firing ? at : id, fr = firing ? A.frameAt(at, dt + j * 60) : rec.f[0]; A.draw(un, fr, cx + (j - (n - 1) / 2) * 62 * k, fy - (j % 2) * 4 * k, base * (rec.k || 1), face < 0, 1); } }
  function drawStruct(b) { const D = DEF[b.k], s = b.y; let fi = 0, n = D.s;
    if (b.hp <= 0) { if (b.k === 'brazier') n = 'war_brazier_out'; else fi = 2; }
    else if (b.k === 'brazier') fi = Math.floor(G.t / 6) % 4; else if (b.k === 'cannon') fi = 0; /* 第 2 張是殘骸：開砲只用後座 */ else if (b.hp < b.hpMax * 0.5) fi = 1;
    const a = b.hp <= 0 ? Math.max(0.35, 1 - (G.t - b.dead) / 600) : 1;
    const rc = b.k === 'cannon' && b.hp > 0 ? Math.max(0, 14 - (G.t - (b.fireT || -99))) * 0.5 * -(b.face || 1) : 0;   // r3.59.0：開砲後座
    if (b.k === 'oil') n = b.hp > 0 && b.cd > 0 ? 'war_oil_used' : 'war_oil';
    if (b.hp <= 0 && !/^(fence|abatis|bamboo|tower|cannon|ricepile)$/.test(b.k)) fi = 0;
    if (b.k === 'banner' && b.hp > 0) banner(b.x, b.y, true, 0.95);
    else if (b.rot) { const L = rotL(b); for (const i of [-1, 0, 1]) VX.draw2(ctx, n, fi, b.x + i * 8, b.y + i * L * 0.62, D.k * 0.5, { a }); }   /* r3.308.0：直放＝三段斜排 */
    else if (b.wall && drawWall(b, fi, a)) {}
    else if (!newArt(b, fi, { a })) { VX.draw2(ctx, n, fi, b.x + rc, b.y, D.k, { a, flip: b.k === 'cannon' && b.face < 0 }); if (b.k === 'tower' && b.hp > 0) towerArchers(b); }
    if (b.fl > 0 && !b.rot && !b.wall && b.k !== 'banner') { ctx.save(); ctx.globalAlpha = 0.25; if (!newArt(b, fi, { add: 1 })) VX.draw2(ctx, n, fi, b.x, b.y, D.k, { add: 1 }); ctx.restore(); }
    if (b.hp > 0 && b.up) { const up = b.up, sc = S(b.y);   /* r3.67.0：戰中強化外觀——Lv1+ 金菱、Lv3+ 我方背旗、Lv5 金色光暈 */
      /* r3.343.0：拿掉 5 級金光暈與每級金菱形；強化等級只在資訊小卡顯示，3 級以上保留背旗 */
      if (up >= 3) sashimono(b.x + Math.max(14, D.hw * HH() * sc * 0.7), b.y - 2, 1, true, sc * 0.85);
    }
    if (b.hp > 0 && b.hp < b.hpMax) { const w = 40, y = b.y + 8; ctx.fillStyle = 'rgba(10,8,12,.7)'; ctx.fillRect(b.x - w / 2 - 1, y - 1, w + 2, 4); ctx.fillStyle = '#e3c27a'; ctx.fillRect(b.x - w / 2, y, w * b.hp / b.hpMax, 2); } }

  /* ---------- 繪製：地面層（建造點、腳下藍圈、兵糧袋、落點預警）＋排序層 ---------- */
  function drawGround() { const c = K.c; if (!c || SC.id !== c.id) return;
    if (K.aim && K.aim.id === 'fence' && K.aim.p0) { const [i, j] = K.aim.p0, x = i * WL, y = j * WL, pu = 0.6 + 0.4 * Math.sin(G.t * 0.15); ctx.save(); ctx.strokeStyle = 'rgba(255,214,120,' + pu + ')'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(x, y, 16, 6, 0, 0, 6.283); ctx.stroke(); ctx.fillStyle = '#ffd78a'; ctx.beginPath(); ctx.arc(x, y, 3, 0, 6.283); ctx.fill(); ctx.restore(); }
    if (K.aim && K.aim.k === 'build') { const m = bMask(c); if (m) { ctx.save(); ctx.globalAlpha = 0.75 + 0.2 * Math.sin(G.t * 0.1); ctx.imageSmoothingEnabled = true; ctx.drawImage(m, 0, 0, SC.def.w, SC.def.h); ctx.restore(); } if (K.markD) K.markD(); }   /* r3.308.0：只畫綠色可蓋區 */
    for (const sl of c.slots) if (!sl.b || sl.b.hp <= 0) { const on = c.ph !== 'wave', pu = on ? 0.75 + 0.25 * Math.sin(G.t * 0.08 + sl.i) : 0.4, sc = S(sl.y), rx = 0.62 * HH() * sc, ry = rx * 0.34;   /* r3.52.0：建造點加金色底光，地面上看得清楚 */
      const dB = Math.hypot(sl.x - c.M.base.x, (sl.y - c.M.base.y) * 1.4), rc = dB < 320 ? ['255,214,120', '255,230,150'] : dB < 720 ? ['235,235,225', '250,250,240'] : ['240,120,100', '255,150,130'];   /* r3.68.0：內圈金、中圈白、前哨紅 */
      ctx.save(); ctx.fillStyle = 'rgba(' + rc[0] + ',' + 0.3 * pu + ')'; ctx.beginPath(); ctx.ellipse(sl.x, sl.y + 6, rx, ry, 0, 0, 6.283); ctx.fill(); ctx.strokeStyle = 'rgba(' + rc[1] + ',' + 0.95 * pu + ')'; ctx.lineWidth = 2.2; ctx.setLineDash([6, 4]); ctx.stroke(); ctx.restore();
      VX.draw2(ctx, 'war_slot', 0, sl.x, sl.y + 6, 0.78, { a: on ? 1 : 0.4 }); }
    for (const u of c.units) if (u.hp > 0) VX.draw2(ctx, 'fx_ally_circle', 0, u.x, u.y, 0.3, { sy: 0.32, a: 0.55 * u.alpha });
    for (const b of c.bags) { if (!b.it) { VX.draw2(ctx, 'war_rice', 0, b.x, b.y, 0.55); continue; } const I = ITEM[b.it], s = S(b.y), y = b.y - 12 * s - Math.sin(G.t * 0.08 + b.x) * 3;   // 合戰道具：發光的令牌
      ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(b.x, b.y, 12 * s, 4 * s, 0, 0, 6.283); ctx.fill(); ctx.shadowColor = I.col; ctx.shadowBlur = 10; ctx.fillStyle = 'rgba(30,20,16,.9)'; ctx.beginPath(); ctx.arc(b.x, y, 11 * s, 0, 6.283); ctx.fill();
      ctx.strokeStyle = I.col; ctx.lineWidth = 2; ctx.stroke(); ctx.restore(); ctx.font = `900 ${12 * s}px ${G.FONT_S}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = I.col; ctx.fillText(I.c, b.x, y + 1); }
    for (const f of c.fx) if (f.draw && f.t >= 0) f.draw(f); else if (f.k === 'warn' && f.t >= 0 && !(f.hide && Math.hypot(H.x - f.x, (H.y - f.y) * 1.4) > 170)) { const p = f.t / f.life; VX.draw2(ctx, 'fx_warn_circle', 0, f.x, f.y, 0.62 * (0.6 + 0.4 * p), { sy: 0.4, a: f.ours ? 0.35 : 0.75 }); }
    if (c.M.gate) { const b = baseObj(c), r = c.bhp / c.bhpMax; const fi = r <= 0 ? 2 : r < 0.4 ? 1 : r < 0.75 ? 0 : -1; if (fi >= 0) { const q = fr2('x2_war', 'war_gate_dmg', fi); if (q) { const [u, f] = q; ctx.drawImage(u.imgs[f[7] || 0], f[0], f[1], f[2], f[3], 1148, 104, 136, 118); } } } }
  const MASK = {};
  function bMask(c) { if (MASK[c.id]) return MASK[c.id]; const d = SC.def, q = 12, cv = document.createElement('canvas'); cv.width = Math.ceil(d.w / q); cv.height = Math.ceil(d.h / q); const g = cv.getContext('2d'); g.fillStyle = 'rgba(110,235,110,.55)';
    for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) { const wx = x * q + q / 2, wy = y * q + q / 2; if (!SC.walkable(wx, wy) || zoneBad(c, wx, wy)) continue; g.fillRect(x, y, 1, 1); }
    return (MASK[c.id] = cv); }
  function addSorted(L) { const c = K.c; if (!c || SC.id !== c.id) return;
    for (const u of c.units) if (u.alpha > 0) L.push({ y: u.y, oc: { kzU: u } });
    for (const b of c.st) L.push({ y: b.y, oc: { kzB: b } });
    if (!c.M.gate) { L.push({ y: c.M.banner[1], oc: { kzF: 1 } }); L.push({ y: c.M.ebanner[1], oc: { kzF: 2 } }); } }
  function drawSorted(o) { const c = K.c; if (o.kzU) return drawUnit(o.kzU); if (o.kzB) return drawStruct(o.kzB);
    if (o.kzF === 1) { banner(c.M.banner[0], c.M.banner[1], true, 1.15); if (c.bflash > 0) { ctx.save(); ctx.globalAlpha = c.bflash / 16; ctx.fillStyle = '#f33'; ctx.beginPath(); ctx.ellipse(c.M.base.x, c.M.base.y, 50, 16, 0, 0, 6.283); ctx.fill(); ctx.restore(); } }
    else if (o.kzF === 2) banner(c.M.ebanner[0], c.M.ebanner[1], false, 1.15); }
  /* 敵兵背旗、攻城兵器、大將名牌 */
  const drawOni0 = G.drawOni;
  G.drawOni = function (e) {
    if (e.wo) return drawObj(e);
    if (e.kz && e.kzh && e.st !== 'dead') { ctx.save(); ctx.globalAlpha = e.alpha; sashimono(e.x, e.y, e.face, false, S(e.y) * (e.ratio || 1)); ctx.restore(); }
    drawOni0(e);
    if (e.kzBoss && e.st !== 'dead') { const y = e.y - HH() * e.ratio * S(e.y) - 18; ctx.save(); ctx.font = '900 12px ' + G.FONT_S; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(20,8,8,.85)'; ctx.strokeText(e.elite, e.x, y); ctx.fillStyle = '#f0ad52'; ctx.fillText(e.elite, e.x, y); ctx.restore(); } };
  function drawObj(e) { if (e.alpha <= 0) return; const a = e.alpha;
    if (e.wo === 'ram') VX.draw2(ctx, 'war_ram', e.st === 'dead' ? 5 : e.hp < e.hpMax * 0.5 ? 4 : e.mv ? Math.floor(G.t / 7) % 4 : 0, e.x, e.y, 1.25, { a, flip: e.face < 0 });
    else if (e.wo === 'cart') VX.draw2(ctx, e.st === 'dead' ? 'war_bamboo_cart_destroyed' : 'war_bamboo_cart', e.mv ? Math.floor(G.t / 8) % 4 : 0, e.x, e.y, 1.05, { a, flip: e.face < 0 });
    else if (e.wo === 'ecannon') { VX.draw2(ctx, 'war_cannon', e.st === 'dead' ? 1 : 0, e.x + (e.fT > 340 ? (e.fT - 340) * 0.3 : 0), e.y, 1.05, { a, flip: true }); }
    else if (e.wo === 'ladder') { if (e.st === 'dead') VX.draw2(ctx, 'war_ladder_b', 0, e.x, e.y + 6, 0.32, { a }); else VX.draw2(ctx, 'war_ladder_a', 0, e.x, e.y, 0.66, { a }); }
    if (e.flash > 0) { ctx.save(); ctx.globalAlpha = e.flash / 14; VX.draw2(ctx, e.wo === 'ram' ? 'war_ram' : e.wo === 'cart' ? 'war_bamboo_cart' : e.wo === 'ladder' ? 'war_ladder_a' : 'war_cannon', 0, e.x, e.y, e.wo === 'ram' ? 1.25 : e.wo === 'ladder' ? 0.66 : 1.05, { add: 1, flip: e.wo !== 'ladder' && e.face < 0 }); ctx.restore(); }
    if (e.st !== 'dead' && e.hp < e.hpMax) { const s = S(e.y), w = 54 * s, y = e.y - (e.wo === 'ladder' ? 150 : 80) * s; ctx.fillStyle = 'rgba(10,6,6,.75)'; ctx.fillRect(e.x - w / 2 - 1, y - 1, w + 2, 5); ctx.fillStyle = G.C.red; ctx.fillRect(e.x - w / 2, y, w * Math.max(0, e.hp) / e.hpMax, 3); } }
  /* 夜晚：月夜城暗色＋篝火／燈籠／主角照明 */
  let NC = null;
  function drawNight() { const c = K.c; if (!c || !c.M.night || SC.id !== c.id) return; const d = SC.def, q = 4;
    if (!NC) { NC = document.createElement('canvas'); NC.width = Math.ceil(d.w / q); NC.height = Math.ceil(d.h / q); } const g = NC.getContext('2d');
    g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, NC.width, NC.height); g.fillStyle = 'rgba(8,12,34,0.5)'; g.fillRect(0, 0, NC.width, NC.height); g.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r, a) => { const gr = g.createRadialGradient(x / q, y / q, 0, x / q, y / q, r / q); gr.addColorStop(0, 'rgba(0,0,0,' + a + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x / q, y / q, r / q, 0, 6.283); g.fill(); };
    hole(H.x, H.y - 20, 190, 0.9); for (const p of c.M.lamps || []) hole(p[0], p[1] + 60, 160, 0.8); for (const b of c.st) if (b.k === 'brazier' && b.hp > 0) hole(b.x, b.y - 20, braR(b) * (1 + 0.03 * Math.sin(G.t * 0.2)), 1);
    ctx.drawImage(NC, 0, 0, d.w, d.h); }
  /* 合戰套裝「陽陣」：只在合戰掉落；4 件招式「陣太鼓」每 20 秒擊鼓，周圍我方（含小兵）攻擊 +15%、8 秒 */
  (function setReg() { if (!(G.RPG && G.RPG.SETS && G.RUNE && G.RUNE.SETM)) return setTimeout(setReg, 50);
    G.RPG.SETS.yojin = { n: '陽陣', region: '合戰', b2: { def: 15, hp: 150 }, b4: { atk: 20 }, d2: '防禦 +15、生命 +150', d4: '攻擊 +20' };
    G.RUNE.SETM.yojin = ['陣太鼓', '每 20 秒擊鼓：周圍我方（含小兵）攻擊 +15%，8 秒'];
    const fs0 = G.fxStep; G.fxStep = function () { fs0.apply(this, arguments); if (G.mode !== 'play' || !G.RUNE.ON.set.yojin) { K.drumT = 0; return; } K.dt = (K.dt || 0) + 1; if (K.drumT > 0) K.drumT--;
      if (K.dt % 1200 === 600) { K.drumT = 480; G.BUFF && G.BUFF.add('atk', 15, 480); VX.ring && VX.ring({ x: H.x, y: H.y, r1: 3, life: 30, col: '255,210,120', lw: 0.06 }); G.AU && G.AU.sfx('heavy'); } }; })();
  /* 合戰專用 BGM（Drive：battlefield5）；頭目在場仍用頭目曲 */
  (function bgm() { if (!(G.AU && G.AU.tick)) return setTimeout(bgm, 50); const AU = G.AU, t0 = AU.tick;
    AU.tick = function () { const c = K.c; if (G.mode === 'play' && c && SC.id === c.id && !(G.t % 30)) { if (!AU.el.war) { const a = AU.el.war = new Audio('a/au/bgm_war.mp3?v=' + G.VER); a.loop = true; a.preload = 'auto'; a.volume = 0; }
        AU.play(G.E.some(e => e.boss && e.st !== 'dead' && e.delay <= 0) ? 'boss' : 'war'); return; } return t0.apply(this, arguments); }; })();
  /* r3.340.0：選了要蓋的建築（點地圖放置中）→ 鏡頭平滑拉遠（約 0.3 秒）看大半個戰場；放好或取消再拉回 */
  K.zf = 1;
  (function hkZ() { if (!SC.zoom || !G.UI || !G.UI.step) return setTimeout(hkZ, 60); const z0 = SC.zoom; SC.zoom = function () { return z0.apply(this, arguments) * K.zf; };
    const us0 = G.UI.step; G.UI.step = function () { const r = us0.apply(this, arguments); const c = K.c, on = !!(c && !c.done && SC.id === c.id && K.aim && K.aim.k === 'build' && G.mode === 'play');
      let tg = 1; if (on) { const z = z0.call(SC), d = SC.def; tg = Math.min(1, Math.max(z * 0.55, G.LH / (d.h * 1.05), G.LW / (d.w * 1.05)) / z); } K.zf += (tg - K.zf) * 0.2; if (Math.abs(tg - K.zf) < 0.002) K.zf = tg; return r; }; })();
  (function hook() { if (!(G.drawLoot && G.OCC && G.PARTY && G.PARTY.tap && G.drawFx && G.STORY && G.WARP)) return setTimeout(hook, 30);
    const dl0 = G.drawLoot; G.drawLoot = function (Z) { try { drawGround(); } catch (x) { console.warn('kz', x); } return dl0.apply(this, arguments); };
    const oa0 = G.OCC.add; G.OCC.add = function (L) { oa0.call(this, L); try { addSorted(L); } catch (x) { console.warn('kz', x); } };
    const od0 = G.OCC.draw; G.OCC.draw = function (o) { if (o.kzU || o.kzB || o.kzF) return drawSorted(o); return od0.call(this, o); };
    const fx0 = G.drawFx; G.drawFx = function (Z) { const r = fx0.apply(this, arguments); try { drawNight(); } catch (x) { console.warn('kz', x); } return r; };
    const tp0 = G.PARTY.tap; G.PARTY.tap = function (p) { return tap(p) || tp0.call(this, p); };
    const ud0 = G.UI.draw; G.UI.draw = function () { ud0.apply(this, arguments); try { hud(); } catch (x) { console.warn('kz', x); } };
    const ok0 = G.RPG.onKill; G.RPG.onKill = function (e) { if (e && e.kz && K.c) return; return ok0.apply(this, arguments); };   // r3.60.0：合戰裡打怪沒有經驗、不掉裝備素材（只掉兵糧和合戰道具）
    const st0 = G.STORY.step; G.STORY.step = function () { st0.apply(this, arguments); nearSlot(); };
    const ob0 = G.STORY.objective; G.STORY.objective = function () { const c = K.c; if (c && !c.done && SC.id === c.id) return ''; const w = !G._mainOnly && G.EV && G.EV.cur; if (w && w.war && !w.done && w.obj) { const t = w.obj(); if (t) return t; } return ob0.apply(this, arguments); };
    const en0 = G.STORY.onEnter; G.STORY.onEnter = function (id) { if (K.c && K.c.id !== id) { K.c = null; K.on = false; K.menu = null; } en0.call(this, id); if (id === 'hub_city') bugyoNpc(); };
  })();

  /* ---------- 建造點互動 ---------- */
  function nearSlot() { const c = K.c; if (!c || c.done || SC.id !== c.id || (G.UI.near && !G.UI.near.kz && G.UI.near.kind === 'talk')) return; let best = 64, pick = null;
    for (const sl of c.slots) { const d = Math.hypot(H.x - sl.x, (H.y - sl.y) * 1.5); if (d < best) { best = d; pick = sl; } }
    if (!pick) return; const b = pick.b && pick.b.hp > 0 ? pick.b : null;
    if (!b) return;   /* r3.307.0：空地不再有建造點，蓋好的才能修理／強化 */
    G.UI.near = { kz: 1, label: b.hp < b.hpMax ? '修理' : DEF[b.k].n, kind: 'look', run: () => { K.selB = b; } }; }
  /* ---------- HUD ---------- */
  const BT = []; let lastHud = 0;
  /* r3.299.0：士兵走位自然化（合戰、兩岸城共用）——每人站位偏移（每 5 秒微調）、速度 ±15%、跟隨有先有後、直線走向目標、停下距離不同 */
  G.troopWalk = (u, hx, hy, sp) => { const rr = (a, b) => a + Math.random() * (b - a), cl = (v, m) => Math.max(-m, Math.min(m, v));
    if (u.jx === undefined) { u.jx = rr(-8, 8); u.jy = rr(-5, 5); u.spk = rr(0.85, 1.15); u.lag = rr(0.035, 0.095); u.stopR = rr(5, 14); }   /* r3.444.0：拿掉每 5 秒亂飄（站定就不動） */
    const gx = hx + u.jx, gy = hy + u.jy; if (u.tx === undefined || Math.hypot(gx - u.tx, gy - u.ty) > 400) { u.tx = gx; u.ty = gy; }
    u.tx += (gx - u.tx) * u.lag; u.ty += (gy - u.ty) * u.lag;
    const dx = u.tx - u.x, dy = u.ty - u.y, d = Math.hypot(dx, dy), thr = u.mv ? u.stopR : u.stopR + 8;
    if (d > thr) { const s = Math.min(d, sp * u.spk); G.tryMove(u, dx / d * s, dy / d * s * 0.75); if (Math.abs(dx) > 2) u.face = Math.sign(dx); u.mv = 1; return true; }
    u.mv = 0; return false; };
  let TZ = null;   /* r3.299.0：面板縮放時，點擊區也跟著換算 */
  function btn(x, y, w, h, f, o) { if (TZ) { x = TZ.x + (x - TZ.x) * TZ.z; y = TZ.y + (y - TZ.y) * TZ.z; w *= TZ.z; h *= TZ.z; } BT.push({ x, y, w, h, f, o }); }
  function panel(x, y, w, h) { if (G.UIV2 && G.UIV2.on) return G.UIV2.card(x, y, w, h); if (h <= 40) G.SUMI.both(x - 16, y - 4, w + 32, h + 8, 26); else G.SUMI.block(x - 5, y - 5, w + 10, h + 10); }   /* 一行＝兩端飛白，一塊＝墨塊 */
  function button(x, y, w, h, label, f, on, off) { if (G.UIV2 && G.UIV2.on) { G.UIV2.button(x, y, w, h, label, null, off ? 'off' : on ? 'main' : ''); if (f && !off) btn(x, y, w, h, f); return; } G.SUMI.btn(x, y, w, h, label, on, off); if (f && !off) btn(x, y, w, h, f); }
  /* ---------- r3.307.0：指揮／軍略／建造（點選後點地圖） ---------- */
  const ONM = { atk: '突襲', hold: '攻擊', follow: '跟隨', back: '撤退' };
  function sqsOf(c) { const L = []; for (const u of c.units) if (u.hp > 0 && !L.includes(u.sq)) L.push(u.sq); return L; }
  function command(c, k, pt) { const all = sqsOf(c), T = K.selSq ? [K.selSq] : all; if (!K.selSq) K.ordAll = k; const sn = K.selSq ? UNIT[K.selSq.k].n + K.selSq.i : '全軍';
    for (const q of T) { q.ord = k; if (k === 'hold' && pt) { q.hx = pt.x; q.hy = pt.y; } }
    if (pt) VX.ring && VX.ring({ x: pt.x, y: pt.y, r1: 1.2, life: 24, col: '255,214,120', lw: 0.09 });
    G.UI.toast(sn + '：' + (k === 'hold' ? '往指定地點進攻' : ONM[k])); }
  const GLY = { fence: '柵', abatis: '茂', bamboo: '竹', tower: '櫓', cannon: '筒', brazier: '火' };
  function stratList(c) { const L = [];
    for (const k of ['rain', 'cannon', 'ram', 'rally', 'aid']) { const O = ORD[k], cd = c.cdS[k] || 0, ok = cd <= 0 && c.rice >= oRice(O);
      L.push({ id: k, g: O.g, label: O.n.length > 3 ? O.n.slice(0, 2) + ' ' + oRice(O) : O.n + ' ' + oRice(O), ok, cd, cdMax: ordCd(k), col: '#ffd98a',
        f: () => { if (cd > 0) return; if (c.rice < oRice(O)) return G.UI.toast('兵糧不足（需要 ' + oRice(O) + '）'); if (O.aim) K.aim = K.aim && K.aim.id === k ? null : { k: 'strat', id: k, n: O.n }; else order(c, k); } }); }
    c.items.forEach((it, j) => { const I = ITEM[it]; if (I) L.push({ id: 'it' + j, g: I.c, label: I.n.slice(0, 3), ok: true, cd: 0, cdMax: 1, col: I.col, f: () => useItem(c, j) }); });
    return L; }
  function buildList(c, up) { const L = [], fc = fixAllCost(c);
    if (up) { const bc = bCost(c.blv), rc = rCost(c.rlv);
      L.push({ id: 'blv', g: '陣', label: c.blv >= UMAX ? '本陣 滿' : '本陣 ' + bc, ok: c.blv < UMAX && c.rice >= bc, f: () => { if (c.blv >= UMAX) return; if (c.rice < bc) return G.UI.toast('兵糧不足'); c.rice -= bc; c.blv++; c.bhp = Math.min(c.bhpMax, c.bhp + c.bhpMax * 0.05); G.UI.toast('本陣強化 Lv' + c.blv + '：受傷 −' + Math.round((1 - 1 / (1 + 0.09 * c.blv)) * 100) + '%・回血加快'); } });
      L.push({ id: 'rlv', g: '糧', label: c.rlv >= 10 ? '糧所 滿' : '糧所 ' + rc, ok: c.rlv < 10 && c.rice >= rc, f: () => { if (c.rlv >= 10) return; if (c.rice < rc) return G.UI.toast('兵糧不足'); c.rice -= rc; c.rlv++; G.UI.toast('兵糧所 Lv' + c.rlv + '：進帳 +' + (15 * c.rlv) + '%'); } }); }
    else for (const k of DK) { const D = DEF[k], cost = bCostOf(k), wave = !warBuild(c);
      L.push({ id: k, g: GLY[k] || D.n[0], label: D.n.slice(0, 2) + ' ' + cost, ok: !wave && c.rice >= cost, f: () => { if (wave) return G.UI.toast('開戰中不能建造，打完這波再蓋'); if (c.rice < cost) return G.UI.toast('兵糧不足'); K.aim = K.aim && K.aim.id === k ? null : { k: 'build', id: k, n: '建造' + D.n + '　點地圖放置（虛線圈內）' }; } }); }
    L.push({ id: 'fix', g: '修', label: fc ? '全修 ' + fc : '全修', ok: !!fc && c.rice >= fc, f: () => order(c, 'fix') });
    return L; }
  function canBuild(c, x, y) { const B = c.M.base, d = Math.hypot(x - B.x, (y - B.y) * 1.4);
    if (SC.walkable && !SC.walkable(x, y)) return '這裡不能蓋'; const z = zoneBad(c, x, y); if (z) return z;
    if (c.st.some(b => b.hp > 0 && Math.hypot(b.x - x, (b.y - y) * 1.4) < 70)) return '旁邊已經有防禦物';
    return null; }
  function zoneBad(c, x, y) { const B = c.M.base; if (Math.hypot(x - B.x, (y - B.y) * 1.4) < 100) return '離本陣太近';
    for (const r of c.M.routes || []) { const rx = Array.isArray(r.x) ? (r.x[0] + r.x[1]) / 2 : r.x, ry = Array.isArray(r.y) ? (r.y[0] + r.y[1]) / 2 : r.y; if (Math.hypot(x - rx, (y - ry) * 1.4) < 150) return '敵軍出口附近不能蓋'; } return null; }
  /* ---------- r3.346.0：拒馬連牆——點起點、點終點，沿線自動排成一段段（橫／直），端點吸附 100px 格；同一點點兩下＝一段。
     節點接 1 段＝端柱、同向 2 段直接連、垂直＝轉角柱、3～4 段＝T／十字樁；全場最多 80 段 ---------- */
  const WL = 100, WMAX = 80, nodeOf = (x, y) => [Math.round(x / WL), Math.round(y / WL)];
  const walls = c => c.st.filter(b => b.wall && b.hp > 0);
  const segAt = (c, d, i, j) => c.st.find(b => b.wall && b.hp > 0 && b.wall.d === d && b.wall.i === i && b.wall.j === j);
  function wallOk(c, d, i, j) { const x = d === 'h' ? (i + 0.5) * WL : i * WL, y = d === 'h' ? j * WL : (j + 0.5) * WL; if (segAt(c, d, i, j)) return '已經有拒馬';
    for (const p of d === 'h' ? [[x - WL * 0.4, y], [x, y], [x + WL * 0.4, y]] : [[x, y - WL * 0.4], [x, y], [x, y + WL * 0.4]]) { if (SC.walkable && !SC.walkable(p[0], p[1])) return '這裡不能蓋'; const z = zoneBad(c, p[0], p[1]); if (z) return z; }
    if (c.st.some(b => b.hp > 0 && !b.wall && Math.hypot(b.x - x, (b.y - y) * 1.4) < 55)) return '旁邊已經有防禦物'; return null; }
  function wallAim(c, A, x, y) { const n = nodeOf(x, y); if (!A.p0) { A.p0 = n; A.n = c.sto ? '馬防柵' : '拒馬：點終點（同點＝一段）'; K.aim = A; return; }
    let [i0, j0] = A.p0, [i1, j1] = n; const dx = i1 - i0, dy = j1 - j0; let segs = [];
    if (!dx && !dy) segs = [['h', i0, j0]];
    else if (Math.abs(dx) >= Math.abs(dy)) { const a = Math.min(i0, i0 + dx), b = Math.max(i0, i0 + dx); for (let i = a; i < b; i++) segs.push(['h', i, j0]); }
    else { const a = Math.min(j0, j0 + dy), b = Math.max(j0, j0 + dy); for (let j = a; j < b; j++) segs.push(['v', i0, j]); }
    const cost = bCostOf('fence'); let made = 0, why = null;
    for (const [d, i, j] of segs) { if (walls(c).length >= WMAX) { why = '拒馬已達上限 ' + WMAX + ' 段'; break; } if (c.rice < cost) { why = '兵糧不足'; break; } const w = wallOk(c, d, i, j); if (w) { why = why || w; continue; }
      const sl = { i: c.slots.length, x: d === 'h' ? (i + 0.5) * WL : i * WL, y: d === 'h' ? j * WL : (j + 0.5) * WL, b: null, wall: { d, i, j } }; c.slots.push(sl); build(c, sl, 'fence'); if (sl.b) made++; else c.slots = c.slots.filter(q => q !== sl); }
    if (!c.sto || !made) G.UI.toast(made ? '拒馬 ' + made + ' 段' + (why ? '（' + why + '）' : '') : (why || '蓋不了')); unF(); }
  /* 節點：每個端點接了哪些段（只算還在的） */
  function wallNodes(c) { let al = 0; for (const b of c.st) if (b.wall && b.hp > 0) al++; const key = c.wv + ':' + c.st.length + ':' + al; if (c._wnV === key) return c._wn; const N = {}; const add = (i, j, b) => { const k = i + ',' + j; (N[k] = N[k] || { i, j, L: [] }).L.push(b); };
    for (const b of c.st) { if (!b.wall || b.hp <= 0) continue; const W = b.wall; add(W.i, W.j, b); if (W.d === 'h') add(W.i + 1, W.j, b); else add(W.i, W.j + 1, b); }
    c._wn = N; c._wnV = key; return N; }
  function wallLine(c, b) { const N = wallNodes(c), seen = new Set([b]), Q = [b]; while (Q.length) { const s = Q.pop(), W = s.wall, ks = [W.i + ',' + W.j, W.d === 'h' ? (W.i + 1) + ',' + W.j : W.i + ',' + (W.j + 1)]; for (const k of ks) for (const o of (N[k] || {}).L || []) if (!seen.has(o)) { seen.add(o); Q.push(o); } } return [...seen]; }
  function drawGate(b, a) { const W = b.wall, im = kzImg('fence_post'); if (!im) return false; const h = W.d === 'h', kk = WL / 512, ends = h ? [[W.i * WL, W.j * WL], [(W.i + 1) * WL, W.j * WL]] : [[W.i * WL, W.j * WL], [W.i * WL, (W.j + 1) * WL]];
    ctx.save(); ctx.globalAlpha *= a; const tops = [];
    for (const [x, y] of ends) { const s = S(y), w = 128 * kk * s * 1.25, hh = 256 * kk * s * 1.3; ctx.drawImage(im, x - w / 2, y - hh * 240 / 256, w, hh); tops.push([x, y - hh * 0.86]); }
    if (!h) { ctx.restore(); return true; }   /* 直向門口：側面看只有兩根門柱 */
    ctx.strokeStyle = b.fl > 0 ? '#fff2c0' : '#6b4a2a'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(tops[0][0], tops[0][1]); ctx.lineTo(tops[1][0], tops[1][1]); ctx.stroke();   /* 門楣 */
    ctx.strokeStyle = '#3a2614'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(tops[0][0], tops[0][1] + 7); ctx.lineTo(tops[1][0], tops[1][1] + 7); ctx.stroke(); ctx.restore(); return true; }
  function drawWall(b, fi, a) { const W = b.wall, x0 = W.i * WL, y0 = W.j * WL, h = W.d === 'h', dead = b.hp <= 0; if (b.gate && !dead) return drawGate(b, a);
    const im = kzImg(dead ? (h ? 'fence_debris' : 'fence_debris_v') : h ? (fi === 1 ? 'fence_h_dmg' : 'fence_h') : (fi === 1 ? 'fence_v_dmg' : 'fence_v')); if (!im) return false;
    ctx.save(); ctx.globalAlpha *= a;
    if (h) { const s = S(y0), k = WL / 512, hh = 256 * k * s; ctx.drawImage(im, x0, y0 - hh * 240 / 256, WL, hh); }
    else { const s = S(y0 + WL), k = WL / 512, ww = 256 * k * s; ctx.drawImage(im, x0 - ww / 2, y0 + WL - 512 * k * (dead ? 1 : 1), ww, 512 * k); }
    ctx.restore(); if (!dead) wallPosts(b); return true; }
  function wallPosts(b) { const c = K.c, N = wallNodes(c), W = b.wall, im = kzImg('fence_post'); if (!im) return;
    for (const k of [W.i + ',' + W.j, W.d === 'h' ? (W.i + 1) + ',' + W.j : W.i + ',' + (W.j + 1)]) { const n = N[k]; if (!n || n.L[0] !== b) continue; const L = n.L, need = L.length === 1 || L.length > 2 || L[0].wall.d !== L[1].wall.d; if (!need) continue;
      const s = S(n.j * WL), kk = WL / 512, w = 128 * kk * s * 1.15, hh = 256 * kk * s * 1.15; ctx.drawImage(im, n.i * WL - w / 2, n.j * WL - hh * 240 / 256, w, hh); } }
  function aimAt(c, x, y) { const A = K.aim; if (!A) return; K.aim = null;
    if (A.k === 'ord') return command(c, 'hold', { x, y });
    if (A.k === 'strat') return order(c, A.id, { x, y });
    if (A.k === 'build' && A.id === 'fence') return wallAim(c, A, x, y);
    if (A.k === 'build') { const why = canBuild(c, x, y); if (why) { K.aim = A; return G.UI.toast(why); } const sl = { i: c.slots.length, x, y, b: null }; c.slots.push(sl); build(c, sl, A.id, A.rot); if (!sl.b) c.slots = c.slots.filter(q => q !== sl); unF(); } }
  const unF = () => { if (K.autoF) { K.fold = 0; K.autoF = 0; } };
  /* r3.308.0：上方只留「◎ 名稱　轉向　✕」 */
  function aimHud(c, cx, top) { const A = K.aim; if (!A || c.done) return; const rot = A.k === 'build' && ROT[A.id], w = Math.max(130, (A.n || '').length * 14 * G.FS() + 80) + (rot ? 44 : 0), x = cx - w / 2, y = top + 70;
    panel(x, y, w, 30); G.txt('◎ ' + A.n, x + 8, y + 16, 14, '#FFF0D0', 'left', G.FONT_S, 900);
    if (rot) button(x + w - 82, y + 4, 40, 22, A.rot ? '↻直' : '↻橫', () => { A.rot = A.rot ? 0 : 1; });
    button(x + w - 38, y + 4, 32, 22, '✕', () => { K.aim = null; unF(); }); }
  K.aimAt = (x, y) => K.c && aimAt(K.c, x, y);
  { let pd = null; window.addEventListener('pointerdown', e => { pd = { x: e.clientX, y: e.clientY, t: e.timeStamp, id: e.pointerId }; }, true);
    window.addEventListener('pointerup', e => { const s = K.swS, sp = K.selP; K.swS = null; K.selP = null; if (pd && pd.id === e.pointerId && K.c) { const cr = G.ctx.canvas.getBoundingClientRect(), q = G.LW / (cr.width || 1), dx = (e.clientX - pd.x) * q, dy = (e.clientY - pd.y) * q, quick = e.timeStamp - pd.t < 450 && Math.hypot(dx, dy) < 14 * q;
        if (s) { if (s.k === 'r' && K.swR && Math.abs(dx) > 28 && Math.abs(dx) > Math.abs(dy)) { const n = K.swR.n, k = K.swR.key; K[k] = (((K[k] || 0) + (dx < 0 ? 1 : -1)) % n + n) % n; } else if (s.k === 'p' && Math.abs(dy) > 22 && Math.abs(dy) > Math.abs(dx)) K.bsc = (K.bsc || 0) + (dy < 0 ? 1 : -1); else if (s.f && quick) s.f(); }
        else if (sp && quick) { const V = SC.view(), x = sp.p.x / V.Z + SC.cam.x - V.vw / 2, y = sp.p.y / V.Z + SC.cam.y - V.vh / 2; let best = null, bd = 1e9;
          for (const b of K.c.st) { if (b.hp <= 0) continue; const s2 = S(b.y), hw = Math.max(34, (b.rot ? 20 : DEF[b.k].hw * HH() * s2)), top = (b.k === 'tower' || b.k === 'brazier' || b.k === 'banner' ? 1.4 : 0.7) * HH() * s2, L = b.rot ? rotL(b) : 0;
            if (Math.abs(x - b.x) < hw && y > b.y - top - L && y < b.y + 18 + L) { const d = Math.hypot(x - b.x, y - b.y); if (d < bd) { bd = d; best = b; } } }
          K.selB = best; } }
      const a = K.aimP; K.aimP = null; if (!a || !pd || pd.id !== e.pointerId || !K.aim || !K.c) return;
      if (e.timeStamp - pd.t > 450 || Math.hypot(e.clientX - pd.x, e.clientY - pd.y) > 14) return; const V = SC.view(), x = a.p.x / V.Z + SC.cam.x - V.vw / 2, y = a.p.y / V.Z + SC.cam.y - V.vh / 2; aimAt(K.c, x, y); }, true); }
  function hud() { BT.length = 0; K.glowAt = null; K.resD = null; const c = K.c;
    if (K.menu && K.menu.k === 'bugyo') return;   /* 188 會呼叫 K.late() 開水墨軍備頁 */
    if (!c || SC.id !== c.id || (c.sto && c.done)) return;
    K.resD = c.res && c.done && c.res.t > 0 && c.res.t < 350 ? c : null; if (c.res && c.done && c.res.t > 0) return;   /* 先看 1 秒勝負橫幅，再由 K.late 畫整頁結算；7 秒後或按「回城」離開 */
    const fs = G.FS(), nb = c.ph === 'prep' ? 3 : c.ph === 'rest' ? (c.endless && c.wave >= 8 ? 3 : 2) : 0, MD = G.SUMI.mid(Math.max(236, nb * 78 + 6), G.SUMI.eb() ? 56 : 12), cx = MD.cx, top = K.topY = MD.top, bw = Math.max(80, Math.min(190, MD.w - 132));   /* 開戰後讓一行給精英血條 */
    /* 據點血量＋兵糧 */
    const r = c.bhp / c.bhpMax, hot = (c.bhT !== undefined && c.t - c.bhT < 300) || r < 0.3;   /* r3.447.0：本陣沒被打就不顯示浮窗（兵糧在左下面板） */
    const line = y => { const t = objText(c); ctx.font = `900 ${15 * fs}px ${G.FONT_S}`; const w = Math.min(MD.w - 20, ctx.measureText(t).width + 20); panel(cx - w / 2, y, w, 24); G.INKP.fit1(t, cx, y + 13, w - 8, 15, '#FFF0D0', 'center'); };
    if (hot) { const x0 = cx - bw / 2 - 8; panel(x0 - 50, top, bw + 104, 26); G.txt(c.M.gate ? '城門' : '本陣', x0 - 42, top + 14, 14, '#E8BB60', 'left', G.FONT_S, 900);
      ctx.fillStyle = 'rgba(255,240,208,.17)'; G.rr(x0, top + 9, bw, 8, 4); ctx.fill(); ctx.fillStyle = r > 0.5 ? '#5aa0e8' : r > 0.25 ? '#e3b24a' : '#D63C26'; G.rr(x0, top + 9, Math.max(8, bw * r), 8, 4); ctx.fill(); G.txt(Math.round(r * 100) + '%', x0 + bw + 44, top + 14, 14, '#FFF0D0', 'right', G.FONT_S, 900); }
    G.SUMI.low(top + (nb ? 62 : hot && c.ph === 'wave' ? 57 : 28)); if (!hot) line(top + 1); else if (c.ph === 'wave') line(top + 31);   /* 倒數／波數 */
    /* r3.60.0：操作面板移到左下（上排指揮、中排出兵／強化、下排軍令＋道具）；開戰／編成／模式放在據點血條下方 */
    /* r3.299.0：左下面板重排——頂端資訊列（兵／糧／強化開關）、指揮、出兵（平均分布、圓鈕加大）、軍令＋道具；整體依螢幕放大（最多 1.12 倍） */
    /* r3.307.0：面板改成「兵／令／略／建」四頁，左邊直欄切頁，一次只展開一排（A）；指揮只剩攻擊（點地圖）／突襲／跟隨（F）；軍略、建造點選後點地圖放（C） */
    const tab = K.tab || 'u', PW = 330, PH = 158, Z = Math.min(0.86, Math.max(0.74, G.LW * 0.32 / 304)), px = 8 + G.SAFE.l, py = G.LH - 8 - G.SAFE.b - PH * Z;
    K.swR = K.swP = null;
    if (K.fold && K.glow && !K.aim) glow(px, G.LH - 8 - G.SAFE.b - 34, 92, 30, 8);
    if (K.fold) { button(px, G.LH - 8 - G.SAFE.b - 34, 92, 30, '▲ 軍令面板', () => { K.fold = 0; K.autoF = 0; }); phaseBar(c, cx, top); aimHud(c, cx, top); if (!K.aim) selHud(c); return bossBar(c); }
    G.SUMI.block(px - 6, py - 7, PW * Z + 12, PH * Z + 12); ctx.save(); ctx.translate(px, py); ctx.scale(Z, Z); ctx.translate(-px, -py); TZ = { x: px, y: py, z: Z };
    try {
    btn(px, py, PW, PH, () => {}); button(px + PW - 26, py - 14, 24, 20, '▼', () => { K.fold = 1; });
    /* r3.340.0：左直欄五頁（建／兵／令／略／升），每格 52×28；拿掉 ⇄ 與「▲強化」，各頁同高（兵 6 種攤開、升＝本陣／兵糧／全修＋6 兵種強化、略一頁 8 個可滑） */
    const TW = 52, TH = (PH - 8) / 5;
    [['b', '建造'], ['u', '出兵'], ['o', '號令'], ['s', '軍略'], ['g', '升級']].forEach(([k, n], j) => { const x = px + 4, y = py + 4 + j * TH, on = tab === k;
      if (on) G.SUMI.red(x - 3, y - 1, TW + 8, TH - 1); G.txt(n, x + TW / 2 + 1, y + (TH - 3) / 2 + 1, 17, on ? '#FFF0D0' : '#CDBFA2', 'center', G.FONT_S, 900); if (K.glow && K.glow.tab === k && !on) glow(x - 2, y - 1, TW + 6, TH - 1, 6); btn(x, y, TW, TH - 3, () => { K.tab = k; K.aim = null; }); });
    const cx0 = px + TW + 10, cw = PW - TW - 16;
    { const alive = c.units.filter(u => u.hp > 0).length; G.txt('兵', cx0 + 6, py + 11, 13, '#CDBFA2', 'left', G.FONT_S, 800); G.txt(alive + '／' + CAP(), cx0 + 6 + 17 * fs, py + 11, 14, '#FFF0D0', 'left', G.FONT_S, 900); const rx = cx0 + 6 + 90 * fs; G.txt('兵糧', rx, py + 11, 13, '#CDBFA2', 'left', G.FONT_S, 800); G.txt('' + c.rice, rx + 31 * fs, py + 11, 14, '#E8BB60', 'left', G.FONT_S, 900); ctx.fillStyle = 'rgba(232,187,96,.35)'; ctx.fillRect(cx0, py + 22, cw, 1); }
    const sz = 40, SZ = (x, y, w, h) => ({ x: px + (x - px) * Z, y: py + (y - py) * Z, w: w * Z, h: h * Z });
    const r0 = py + 26, rowH = 64;
    const cell = (cols, i) => { const cwc = cw / cols; return [cx0 + cwc * (i % cols) + cwc / 2 - sz / 2, r0 + Math.floor(i / cols) * rowH]; };
    const disc = (x, y, on, hot, upc) => { ctx.fillStyle = hot ? 'rgba(150,30,18,.95)' : upc && on !== false ? 'rgba(40,60,90,.9)' : 'rgba(18,14,20,.85)'; ctx.beginPath(); ctx.arc(x + sz / 2, y + sz / 2, sz / 2, 0, 6.283); ctx.fill(); };
    const ring = (x, y, ok, col) => { ctx.strokeStyle = ok ? (col || 'rgba(227,194,122,.85)') : 'rgba(227,194,122,.3)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x + sz / 2, y + sz / 2, sz / 2, 0, 6.283); ctx.stroke(); };
    const glyph = (x, y, t, label, ok, hot, cd, cdMax, f, col) => { disc(x, y, ok, hot); G.txt(t, x + sz / 2, y + sz / 2 + 1, 17, ok ? (col || '#f3e8d2') : '#8a7f74', 'center', G.FONT_S, 900);
      if (cd > 0) { ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.moveTo(x + sz / 2, y + sz / 2); ctx.arc(x + sz / 2, y + sz / 2, sz / 2, -Math.PI / 2, -Math.PI / 2 + 6.283 * Math.min(1, cd / cdMax)); ctx.fill(); ctx.restore(); G.txt(Math.ceil(cd / 60) + '', x + sz / 2, y + sz / 2 + 1, 12, '#fff', 'center', G.FONT, 900); }
      ring(x, y, ok || hot); if (K.glow && K.glow.g === t) glow(x, y, sz, sz); G.txt(label, x + sz / 2, y + sz + 9, 10, ok ? '#f3d98a' : '#a07a6a', 'center', G.FONT, 800); if (f) btn(x, y, sz, sz, f); };
    const unitCell = (k, x, y, up) => { const U = UNIT[k], cd = c.cdU[k] || 0, ul = ulv(c, k), uc = uCost(ul), lk = !unlocked(k), ok = !lk && (up ? (ul < UMAX && c.rice >= uc) : (c.rice >= uRice(k) && cd <= 0));
      disc(x, y, ok, false, up); ctx.save(); ctx.beginPath(); ctx.arc(x + sz / 2, y + sz / 2, sz / 2 - 3, 0, 6.283); ctx.clip(); icon(U.ico, x + 3, y + 3, sz - 6, sz - 6, ok ? 1 : lk ? 0.25 : 0.4); if (lk) G.txt('🔒', x + sz / 2, y + sz / 2 + 1, 16, '#f3e8d2', 'center');
      if (cd > 0 && !up) { ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.moveTo(x + sz / 2, y + sz / 2); ctx.arc(x + sz / 2, y + sz / 2, sz / 2, -Math.PI / 2, -Math.PI / 2 + 6.283 * cd / U.cd); ctx.fill(); } ctx.restore();
      ring(x, y, ok, up ? 'rgba(140,200,255,.9)' : null); if (K.glow && K.glow.id === k && !up) glow(x, y, sz, sz);
      if (ul) { ctx.fillStyle = 'rgba(30,60,110,.95)'; G.rr(x + sz - 14, y - 5, 24, 15, 7); ctx.fill(); G.txt('+' + ul, x + sz - 2, y + 3, 10, '#cfe6ff', 'center', G.FONT, 900); }
      G.txt(lk ? U.n.replace('足輕', '') : up ? U.n.replace('足輕', '') + (ul >= UMAX ? ' 滿' : ' ▲' + uc) : U.n.replace('足輕', '') + ' ' + uRice(k), x + sz / 2, y + sz + 9, 10, up ? '#9fd0ff' : c.rice >= uRice(k) ? '#f3d98a' : '#a07a6a', 'center', G.FONT, 800);
      btn(x, y, sz, sz, () => { if (lk) { G.UI.toast(U.n + '：第 ' + U.p + ' 章解鎖，或在軍備・合戰商店買兵種書'); return; } if (up) upU(c, k); else dispatch(c, k); }); };
    c.edit = false;
    if (tab === 'u') UK.forEach((k, j) => { const [x, y] = cell(3, j); unitCell(k, x, y, false); });
    else if (tab === 'g') { const L = buildList(c, true); L.forEach((o, j) => { const [x, y] = cell(5, j); glyph(x, y, o.g, o.label, o.ok, false, 0, 1, o.f); }); UK.forEach((k, j) => { const [x, y] = cell(5, L.length + j); unitCell(k, x, y, true); }); }
    else if (tab === 'o') { const sqs = []; for (const u of c.units) if (u.hp > 0 && !sqs.includes(u.sq)) sqs.push(u.sq); if (K.selSq && !sqs.includes(K.selSq)) K.selSq = null;
      const sn = K.selSq ? UNIT[K.selSq.k].n.replace('足輕', '') + K.selSq.i : '全軍', cur = K.selSq ? (K.selSq.ord || 'atk') : (K.ordAll || 'atk'), P = i => cell(4, i);
      glyph(...P(0), sn.length > 2 ? sn.slice(0, 2) : sn, '對象 ▸', true, false, 0, 1, () => { const i = sqs.indexOf(K.selSq); K.selSq = i + 1 < sqs.length ? sqs[i + 1] : null; G.UI.toast('指揮對象：' + (K.selSq ? UNIT[K.selSq.k].n + K.selSq.i : '全軍')); });
      glyph(...P(1), '攻', '攻擊', true, (K.aim && K.aim.k === 'ord') || cur === 'hold', 0, 1, () => { K.aim = K.aim && K.aim.k === 'ord' ? null : { k: 'ord', n: '攻擊' }; });
      glyph(...P(2), '突', '突襲', true, cur === 'atk', 0, 1, () => command(c, 'atk'));
      glyph(...P(3), '隨', '跟隨', true, cur === 'follow', 0, 1, () => command(c, 'follow')); }
    else if (tab === 's') { const L = stratList(c), n = Math.max(1, Math.ceil(L.length / 8)), pg = ((K.spg || 0) % n + n) % n;
      L.slice(pg * 8, pg * 8 + 8).forEach((o, j) => { const [x, y] = cell(4, j); glyph(x, y, o.g, o.label, o.ok, K.aim && K.aim.id === o.id, o.cd, o.cdMax, o.f, o.col); });
      if (n > 1) { for (let i = 0; i < n; i++) { ctx.fillStyle = i === pg ? '#f3d98a' : 'rgba(207,196,176,.4)'; ctx.beginPath(); ctx.arc(cx0 + cw / 2 + (i - (n - 1) / 2) * 10, py + PH - 6, 2.6, 0, 6.283); ctx.fill(); } K.swR = Object.assign(SZ(cx0, r0 - 4, cw, rowH * 2), { key: 'spg', n }); } }
    else if (tab === 'b') towerGrid(c, cx0, r0 - 2, cw);
    } finally { TZ = null; ctx.restore(); }
    phaseBar(c, cx, top); aimHud(c, cx, top); if (!K.aim) selHud(c); bossBar(c); }
  /* r3.310.0：建——面板上方兩排、每排 5 個建築（圖示＋名稱＋價格），點了就收起面板去點地圖 */
  function towerGrid(c, x0, y0, w) { const wave = !warBuild(c), n = 5, cw = w / n, sz = 36;
    DK.forEach((k, i) => { const D = DEF[k], x = x0 + cw * (i % n) + cw / 2, y = y0 + Math.floor(i / n) * 58, cost = bCostOf(k), ok = !wave && c.rice >= cost, hot = K.aim && K.aim.id === k;
      ctx.fillStyle = hot ? 'rgba(150,30,18,.95)' : 'rgba(18,14,20,.85)'; ctx.beginPath(); ctx.arc(x, y + sz / 2, sz / 2, 0, 6.283); ctx.fill();
      const NI = NART[k] && NART[k].img(0).map(kzImg); if (NI && NI[0]) { const w0 = NI[0].naturalWidth, h0 = NI[0].naturalHeight, sc2 = Math.min((sz - 4) / w0, (sz - 4) / h0); ctx.save(); ctx.globalAlpha = ok ? 1 : 0.4; for (const im of NI) if (im) ctx.drawImage(im, x - w0 * sc2 / 2, y + sz / 2 - h0 * sc2 / 2, w0 * sc2, h0 * sc2); ctx.restore(); }
      const q = NI && NI[0] ? null : fr2('x2_war', D.s, 0); if (q) { const [u, f] = q, s = Math.min((sz - 6) / f[2], (sz - 6) / f[3]); ctx.save(); ctx.globalAlpha = ok ? 1 : 0.4; ctx.drawImage(u.imgs[f[7] || 0], f[0], f[1], f[2], f[3], x - f[2] * s / 2, y + sz / 2 - f[3] * s / 2, f[2] * s, f[3] * s); ctx.restore(); }
      ctx.strokeStyle = ok || hot ? 'rgba(227,194,122,.85)' : 'rgba(227,194,122,.3)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y + sz / 2, sz / 2, 0, 6.283); ctx.stroke();
      if (K.glow && K.glow.id === k) glow(x - sz / 2, y, sz, sz);
      G.txt(D.n, x, y + sz + 6, 9.5, ok ? '#f3e8d2' : '#a07a6a', 'center', G.FONT, 800); G.txt(String(cost), x, y + sz + 16, 9, ok ? '#f3d98a' : '#a07a6a', 'center', G.FONT, 800);
      btn(x - cw / 2, y - 2, cw, sz + 22, () => { if (wave) return G.UI.toast('開戰中不能建造'); if (c.rice < cost) return G.UI.toast('兵糧不足'); K.aim = { k: 'build', id: k, n: k === 'fence' && !c.sto ? '拒馬：點起點' : D.n, rot: 0 }; K.selB = null; if (!K.fold) { K.fold = 1; K.autoF = 1; } }); }); }
  /* r3.308.0：點建築——上方顯示目前數值＋修理／升級（3 選分支）／拆除；點別處關閉 */
  const pct = v => Math.round(v * 100) + '%';
  function bStats(c, b) { const num = f => Math.round(refHp(c) * f), ta = bt(b, 'A'), tb = bt(b, 'B'), L = ['耐久 ' + Math.ceil(b.hp) + '／' + Math.ceil(b.hpMax)];
    if (b.k === 'fence') { if (ta >= 6) L.push('受傷 −' + (ta >= 10 ? 30 : 20) + '%'); if (tb) L.push('反傷 ' + tv(tb, 30, 50, 70, 0) + '%'); }
    else if (b.k === 'bamboo') { L.push((ta >= 10 ? '四周減傷 ' : '身後減傷 ') + pct(1 - bamK(b))); if (tb) L.push('鐵砲裝填 −' + (tb >= 6 ? 45 : 30) + '%'); if (tb >= 6) L.push('射程 +30%'); if (tb >= 10) L.push('會心 30%'); }
    else if (b.k === 'banner') { L.push('誘敵 ' + Math.round(banR(b))); if (tb) L.push('敵防禦 −' + (tb >= 6 ? 35 : 20) + '%'); }
    else if (b.k === 'abatis') { L.push('傷害 ' + num(0.12 * dm(b)), '緩速 ' + (tb >= 6 ? 70 : 55) + '%'); if (ta) L.push('流血 ' + num(0.04 * dk('abatis') * (ta >= 6 ? 2 : 1) * (ta >= 10 ? 1.3 : 1)) + '/秒'); if (tb) L.push('暈 ' + (tb >= 6 ? 1.5 : 1) + ' 秒'); }
    else if (b.k === 'caltrop') { L.push('緩速 ' + tv(tb, 60, 70, 70, 40) + '%', '範圍 ' + Math.round(calR(b))); if (ta) L.push('中毒 ' + num(0.03 * (ta >= 6 ? 2 : 1) * bgK('caltrop', 'dmg', b.up)) + '/秒'); if (tb >= 10) L.push('麻痺 50%'); }
    else if (b.k === 'oil') { L.push('燒傷 ' + num(oilD(b) * 2) + '/秒', '燃燒 ' + oilL(b) / 60 + ' 秒', b.cd > 0 ? '裝填 ' + Math.ceil(b.cd / 60) + ' 秒' : '待命'); if (ta) L.push('爆炸 ' + num(0.4 * bgK('oil', 'dmg', b.up))); }
    else if (b.k === 'tower') L.push('傷害 ' + num(0.11 * dm(b) * (1 + 0.4 * (b.gar || 0)) * (tb ? 2.2 : 1)), (tb ? '鐵砲手 ' : '射手 ') + archN(b), '間隔 ' + ((tb ? 110 : 70) / 60).toFixed(1) + ' 秒');
    else if (b.k === 'cannon') { L.push('傷害 ' + num(canD(b) * (tb >= 10 ? 2 : 1)), '範圍 ' + Math.round(canR(b)), '間隔 ' + (360 / adj(b) / 60).toFixed(1) + ' 秒'); if (ta) L.push('每次 2 發'); if (tb) L.push('精英 ×2'); }
    else if (b.k === 'brazier') { L.push('攻擊 +' + Math.round((tv(ta, 1.4, 1.55, 1.55, 1.2) - 1) * 100) + '%', '範圍 ' + Math.round(braR(b))); if (tb) L.push('攻速 +' + (tb >= 6 ? 30 : 20) + '%'); }
    else if (b.k === 'ricepile') { L.push('回血 ' + (adj(b) * bgK('ricepile', 'heal', b.up) * (ta >= 10 ? 2 : 1)).toFixed(1) + '%/秒', '範圍 ' + Math.round(riceR(b))); if (tb) L.push('急救 ' + ((tb >= 6 ? 2 : 1) - (b.rev || 0)) + '／' + (tb >= 6 ? 2 : 1)); }
    return L; }
  function upB(c, b, br) { const up = b.up || 0, uc = upCost(b); if (up >= BUP) return; if (up === 2 && !br) return; if (c.rice < uc) return G.UI.toast('兵糧不足'); c.rice -= uc; b.up = up + 1; if (br) b.br = br; reB(c, b); b.hp = b.hpMax; b.fl = 10;
    VX.ring && VX.ring({ x: b.x, y: b.y, r1: 1.3, life: 20, col: '255,214,120', lw: 0.09 }); }
  /* r3.340.0：建築資訊窗改小卡——跟著建築（上方優先，放不下換下方／左右／畫面上方中間），避開上方血條、小地圖、左下面板、右下技能鍵；細線連到建築
     內容：標題（名稱・強化・分支）＋數值兩欄＋按鈕（修理／升級或分支／駐軍／轉向／拆除），一排最多 3 個 */
  function panelRect() { if (K.fold) return [8 + G.SAFE.l, G.LH - 46 - G.SAFE.b, 100, 40]; const Z = Math.min(0.86, Math.max(0.74, G.LW * 0.32 / 304)), PH = 158; return [8 + G.SAFE.l, G.LH - 8 - G.SAFE.b - PH * Z - 16, 330 * Z, PH * Z + 16]; }
  function selHud(c) { const b = K.selB; if (!b || b.hp <= 0 || !c.st.includes(b) || c.done) { K.selB = null; return; }
    const D = DEF[b.k], up = b.up || 0, uc = upCost(b), wave = !warBuild(c), miss = b.hpMax - b.hp, fc = fixCost(b);
    const T = up === 2 ? BRT[b.k].map(q => q[0] + '：' + q[1][0]) : bStats(c, b), one = up === 2, B = [];
    B.push([miss > 1 ? '修理 ' + fc : '修理', () => { if (c.rice < fc) return G.UI.toast('兵糧不足'); c.rice -= fc; b.hp = b.hpMax; b.fl = 10; }, miss <= 1 || wave || c.rice < fc]);
    if (up >= BUP) B.push(['已滿', null, true]);
    else if (up === 2) { B.push([BRT[b.k][0][0] + ' ' + uc, () => upB(c, b, 'A'), c.rice < uc, 1]); B.push([BRT[b.k][1][0] + ' ' + uc, () => upB(c, b, 'B'), c.rice < uc, 1]); }
    else B.push(['升級 ' + uc, () => upB(c, b), c.rice < uc, 1]);
    if (b.k === 'tower') { const g = b.gar || 0, bows = c.units.filter(u => u.hp > 0 && (u.k === 'bow' || u.k === 'gun')); B.push(['駐軍 ' + g + '/2', () => { const L2 = bows.sort((a, q) => Math.hypot(a.x - b.x, a.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y)).slice(0, 3); for (const u of L2) { u.hp = 0; u.st = 'dead'; u.alpha = 0; } b.gar = g + 1; VX.ring && VX.ring({ x: b.x, y: b.y, r1: 1.2, life: 18, col: '160,200,255', lw: 0.08 }); }, g >= 2 || bows.length < 3]); }
    if (ROT[b.k]) B.push([b.rot ? '↻ 改橫' : '↻ 改直', () => { obst(b, false); b.rot = b.rot ? 0 : 1; obst(b, true); }, wave]);
    if (b.wall) { const L0 = wallLine(c, b), gN = L0.filter(s => s.gate).length;   /* r3.467.0：門口（橫、直都可）：我方可以走過、敵人當成牆；每道連牆最多 2 個 */
      B.push([b.gate ? '改回牆' : '改成門口', () => { if (!b.gate && gN >= 2) return G.UI.toast('一道拒馬最多 2 個門口'); if (b.gate) { b.gate = 0; b.gpoly = null; obst(b, true); G.UI.toast('改回拒馬'); } else { const P = b.poly; obst(b, false); b.gate = 1; b.gpoly = P; G.UI.toast('改成門口：我方可以通過，敵人過不去'); } c.wv = (c.wv || 0) + 1; }, !b.gate && gN >= 2]); }
    if (b.wall) { const L = wallLine(c, b); if (L.length > 1) { const fx = L.filter(s => s.hpMax - s.hp > 1), fcost = fx.reduce((t, s) => t + fixCost(s), 0), ux = L.filter(s => (s.up || 0) === up && up < BUP), ucost = ux.reduce((t, s) => t + upCost(s), 0), needBr = up === 2 && !b.br;
        B.push(['整條修理 ' + fcost, () => { if (c.rice < fcost) return G.UI.toast('兵糧不足'); c.rice -= fcost; for (const s of fx) { s.hp = s.hpMax; s.fl = 10; } }, !fx.length || wave || c.rice < fcost]);
        B.push([needBr ? '整條強化（先選分支）' : '整條強化 ' + ucost, () => { if (c.rice < ucost) return G.UI.toast('兵糧不足'); for (const s of ux) upB(c, s, up === 2 ? b.br : undefined); }, !ux.length || needBr || c.rice < ucost, 1]); } }
    B.push(['拆除', () => { c.rice += Math.floor(DEF[b.k].cost / 2); breakStruct(null, b); b.dead = G.t - 600; c.st = c.st.filter(q => q !== b); if (b.sl) b.sl.b = null; K.selB = null; }, wave]);
    const w = 236, rowsT = one ? T.length : Math.ceil(T.length / 2), rowsB = Math.ceil(B.length / 3), h = 30 + rowsT * 15 + 6 + rowsB * 30 + 4;
    /* 位置 */
    const s2 = S(b.y), topH = (b.k === 'tower' || b.k === 'brazier' || b.k === 'banner' ? 1.5 : 0.8) * HH() * s2, qT = SC.toScreen(b.x, b.y - topH), qB = SC.toScreen(b.x, b.y + 10), mx = 8 + G.SAFE.l, Mx = G.LW - 8 - G.SAFE.r - w, topY = Math.max(46 + G.SAFE.t, K.topY || 0) + 62;
    const AV = [[0, 0, G.LW, topY], [G.LW - 240 - G.SAFE.r, 0, 240 + G.SAFE.r, 150 + G.SAFE.t], panelRect(), [G.LW - 270 - G.SAFE.r, G.LH - 200 - G.SAFE.b, 270 + G.SAFE.r, 200 + G.SAFE.b]];
    const hit = (x, y) => x < mx - 0.5 || x > Mx + 0.5 || y < topY || y + h > G.LH - 4 - G.SAFE.b || AV.some(r => x < r[0] + r[2] && x + w > r[0] && y < r[1] + r[3] && y + h > r[1]);
    const cl = v => Math.max(mx, Math.min(Mx, v)), C = [[cl(qT.x - w / 2), qT.y - h - 12, 'u'], [cl(qT.x - w / 2), qB.y + 12, 'd'], [qT.x + 40, (qT.y + qB.y) / 2 - h / 2, 'r'], [qT.x - 40 - w, (qT.y + qB.y) / 2 - h / 2, 'l']];
    let P = C.find(p => !hit(p[0], p[1])); if (!P) { const xs = [cl(qT.x - w / 2), (G.LW - w) / 2, mx + 90, Mx - 90]; for (const x of xs) { if (!hit(x, topY + 4)) { P = [x, topY + 4, 't']; break; } } } if (!P) P = [(G.LW - w) / 2, topY + 4, 't'];
    const [x, y] = P, ax = Math.max(x + 14, Math.min(x + w - 14, qT.x)), ay = P[2] === 'd' ? y : P[2] === 'r' || P[2] === 'l' ? y + h / 2 : y + h, tx = P[2] === 'r' ? x : P[2] === 'l' ? x + w : ax, ty = P[2] === 'd' ? qB.y : P[2] === 'r' || P[2] === 'l' ? (qT.y + qB.y) / 2 : qT.y;
    ctx.save(); ctx.strokeStyle = 'rgba(243,217,138,.75)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(tx, ay); ctx.lineTo(P[2] === 'u' || P[2] === 'd' || P[2] === 't' ? qT.x : qT.x, ty); ctx.stroke(); ctx.fillStyle = '#f3d98a'; ctx.beginPath(); ctx.arc(qT.x, ty, 2.5, 0, 6.283); ctx.fill(); ctx.restore();
    panel(x, y, w, h); btn(x, y, w, h, () => {});
    G.txt(D.n + (up ? '　▲' + up : '') + (b.br ? '・' + BRT[b.k][b.br === 'A' ? 0 : 1][0] + (bT(b) >= 10 ? ' ⑩' : bT(b) >= 6 ? ' ⑥' : '') : ''), x + 10, y + 15, 14, '#E8BB60', 'left', G.FONT_S, 900);
    button(x + w - 28, y + 4, 22, 20, '✕', () => { K.selB = null; });
    ctx.strokeStyle = 'rgba(227,194,122,.3)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + 8, y + 26); ctx.lineTo(x + w - 8, y + 26); ctx.stroke();
    T.forEach((t, i) => { const col = one ? 0 : i % 2, row = one ? i : (i / 2) | 0; G.txt(t, x + 10 + col * (w / 2 - 4), y + 38 + row * 15, 12, '#FFF0D0', 'left', G.FONT_S, 700); });
    const by = y + 30 + rowsT * 15 + 6, n = Math.min(3, B.length), bw = (w - 16 - (n - 1) * 5) / n;
    B.forEach(([t, f, off, main], i) => button(x + 8 + (i % 3) * (bw + 5), by + Math.floor(i / 3) * 30, bw, 26, t, f, !!main, off)); }
  /* 該按的地方亮起來（劇情合戰）：圓鈕畫圈、長鈕畫框，一亮一暗 */
  function glow(x, y, w, h, rd) { const cx = x + w / 2, cy = y + h / 2; K.glowAt = TZ ? [TZ.x + (cx - TZ.x) * TZ.z, TZ.y + (cy - TZ.y) * TZ.z] : [cx, cy]; const a = 0.55 + 0.45 * Math.sin(G.t * 0.14), g = 3 + 2 * a; ctx.save(); ctx.strokeStyle = `rgba(255,214,110,${0.35 + 0.65 * a})`; ctx.shadowColor = '#FFC84A'; ctx.shadowBlur = 14; ctx.lineWidth = 3; ctx.beginPath(); if (rd) G.rr(x - g, y - g, w + g * 2, h + g * 2, rd); else ctx.arc(x + w / 2, y + h / 2, w / 2 + g, 0, 6.283); ctx.stroke(); ctx.stroke(); ctx.restore(); }
  function phaseBar(c, cx, top) { const y = top + 36, L = [];
    if (c.sto) { if (c.can && c.ph !== 'wave' && c.ready) { button(cx - 48, y, 96, 30, c.ph === 'prep' ? '開戰' : '下一波', () => { c.can = 0; c.T = 0; }, 1); glow(cx - 48, y, 96, 30, 8); } return; }
    if (c.ph === 'prep') { L.push(['開戰', () => early(c), 1]); L.push([c.endless ? '模式：無限' : '模式：8 波', () => { c.endless = !c.endless; G.UI.toast(c.endless ? '無限防衛' : '一般防衛：守住 8 波'); }, c.endless]); }
    if (c.ph === 'rest') L.push(['下一波', () => early(c), 1]);
    if (c.ph === 'prep' || c.ph === 'rest') L.push(['軍備', () => { K.menu = { k: 'bugyo', tab: 0 }; }]);
    if (c.endless && c.wave >= 8 && c.ph === 'rest') L.push(['收兵領賞', () => finishK(c, true, '收兵・撐到第 ' + c.wave + ' 波')]);
    const w = 72, x0 = cx - (L.length * (w + 6) - 6) / 2; L.forEach(([t, f, on], j) => button(x0 + j * (w + 6), y, w, 26, t, f, !!on));
    /* r3.467.0：催兵——這一波還有沒出的敵人時，左下軍令面板上方出現；點了立刻出下一批（冷卻 2 秒），每批提早 +5 兵糧 */
    if (c.ph === 'wave' && c.spawnQ && c.spawnQ.length) { const pr = panelRect(), alive = G.E.filter(e => e.kz && !e.wo && e.st !== 'dead').length, cap = c.endless ? 40 : 32;
      const off = alive >= cap || (c.bq && c.bq.length) || (c.rushT || 0) > G.t, bx = pr[0], by = pr[1] - 32;
      button(bx, by, 84, 26, '催兵 ▶' + Math.ceil(c.spawnQ.length / (c.wave <= 3 ? 4 : c.wave <= 6 ? 5 : 6)), () => { c.qT = 0; c.rushT = G.t + 120; c.rice += 5; G.UI.toast('催兵：下一批立刻出陣（兵糧 +5）'); }, true, off); } }
  function bossBar() {}   /* 敵大將的名字併進上方血條（22_event） */
  /* ---------- r3.60.0：戰中強化、軍令、合戰道具 ---------- */
  function upU(c, k) { const l = ulv(c, k); if (l >= UMAX) return G.UI.toast(UNIT[k].n + ' 已強化到頂'); const cost = uCost(l); if (c.rice < cost) return G.UI.toast('兵糧不足（需要 ' + cost + '）');
    c.rice -= cost; c.ulv[k] = l + 1; for (const u of c.units) if (u.k === k && u.hp > 0) reU(c, u);
    G.UI.toast(UNIT[k].n + '（' + ugOf(k).r + '）強化 +' + (l + 1) + '：每級 ' + ugTxt(k));
    const ms = { 3: '每隊多 1 人（下次出兵起）', 6: '精銳：傷害 +20%、腳下金環', 10: '名隊：每 20 秒自動發動「' + NSN[k] + '」' }[l + 1]; if (ms) G.UI.banner(UNIT[k].n + '　強化 ' + (l + 1), ms); }
  /* r3.67.0：兵種名隊技（戰中強化 30） */
  const NSN = { spear: '槍衾旋風', shield: '鐵壁', bow: '箭雨', gun: '齊射', ninja: '影縫', samurai: '鬨聲' };
  function nameSkill(c) { c.nsT = c.nsT || {}; for (const k in c.ulv) { if (ulv(c, k) < 10) continue; const L = c.units.filter(u => u.k === k && u.hp > 0); if (!L.length) continue; c.nsT[k] = (c.nsT[k] || 0) + 1; if (c.nsT[k] % 1200) continue;
      const foes = r => (x, y) => G.E.filter(e => e.kz && e.st !== 'dead' && !e.wo && e.delay <= 0 && Math.hypot(e.x - x, (e.y - y) * 1.4) < r);
      if (k === 'spear') for (const u of L) { hitArea(c, u.x, u.y, 95, 0.6); VX.ring && VX.ring({ x: u.x, y: u.y, r1: 1.1, life: 16, col: '255,220,150', lw: 0.06 }); }
      else if (k === 'shield') { c.buf.dr = 300; for (const u of L) VX.ring && VX.ring({ x: u.x, y: u.y, r1: 0.9, life: 20, col: '160,200,255', lw: 0.08 }); }
      else if (k === 'bow') { const e = densest(c, 120); if (e) { const x = e.x, y = e.y; c.fx.push({ k: 'warn', ours: 1, x, y, t: 0, life: 30, done: () => { hitArea(c, x, y, 130, 0.9, true); VX.s2('fx_blast', { x, y, k: 1.2, life: 24 }); } }); } }
      else if (k === 'gun') for (const u of L) { const e = foes(520)(u.x, u.y).sort((p, q) => Math.hypot(p.x - u.x, p.y - u.y) - Math.hypot(q.x - u.x, q.y - u.y))[0]; if (e) { const o = sxy(u.U.u, u, 1); tracer(o[0], o[1], e.x, e.y - 20, 'gun'); G.damageOni(e, 1, true, false, hitOpt(c, e, 1.5, u.face, u)); } }
      else if (k === 'ninja') for (const u of L) for (const e of foes(150)(u.x, u.y)) e.stun = Math.max(e.stun || 0, e.boss ? 40 : 90);
      else if (k === 'samurai') c.buf.atk = 300;
      G.NUMS.push({ x: L[0].x, y: L[0].y - HH() * S(L[0].y) - 24, v: '名隊・' + NSN[k], t: 0 }); } }
  const fixAllCost = c => { let t = 0; for (const b of c.st) if (b.hp > 0 && b.hp < b.hpMax - 1) t += fixCost(b); return Math.ceil(t * 0.8); };
  function densest(c, r) { let best = null, bn = 0; for (const e of G.E) { if (!e.kz || e.st === 'dead' || e.wo || e.delay > 0) continue; let n = 0; for (const q of G.E) if (q.kz && q.st !== 'dead' && !q.wo && Math.hypot(q.x - e.x, (q.y - e.y) * 1.4) < r) n++; if (n > bn) { bn = n; best = e; } } return best; }
  function hitArea(c, x, y, r, frac, big) { for (const e of G.E) if (e.kz && e.st !== 'dead' && e.wo !== 'ladder' && Math.hypot(e.x - x, (e.y - y) * 1.4) < r) G.damageOni(e, 1, !!big, false, hitOpt(c, e, frac, Math.sign(e.x - x) || 1, null)); }
  const ordCd = k => Math.round(ORD[k].cd * 60 * (1 - 0.05 * gu('cmd')) * (gu('cmd') >= 6 ? 0.8 : 1));
  function order(c, k, pt) { const O = ORD[k]; if ((c.cdS[k] || 0) > 0) return; if (O.cost && c.rice < oRice(O)) return G.UI.toast('兵糧不足（需要 ' + oRice(O) + '）'); const cdF = () => { c.cdS[k] = ordCd(k); if (O.cost) c.rice -= oRice(O); };
    if (k === 'fix') { const cost = fixAllCost(c); if (!cost) return G.UI.toast('沒有受損的防禦物'); if (c.rice < cost) return G.UI.toast('兵糧不足（全修需要 ' + cost + '）'); c.rice -= cost;
      for (const b of c.st) if (b.hp > 0 && b.hp < b.hpMax) { b.hp = b.hpMax; b.fl = 10; VX.ring && VX.ring({ x: b.x, y: b.y, r1: 1.0, life: 18, col: '150,230,150', lw: 0.08 }); } return G.UI.toast('全部修復（兵糧 −' + cost + '）'); }
    if (k === 'rain') { const e = pt ? null : densest(c, 140); if (!pt && !e) return G.UI.toast('附近沒有敵人'); cdF(); const x = pt ? pt.x : e.x, y = pt ? pt.y : e.y;
      for (let v = 0; v < 3; v++) c.fx.push({ k: 'warn', ours: 1, x, y, t: -v * 18, life: 24, done: () => { for (let a = 0; a < 10; a++) { const tx = x + R(-120, 120), ty = y + R(-40, 40); tracer(tx - 60, ty - 260, tx, ty - 6, 'arrow'); } hitArea(c, x, y, 150, 0.3 * cmdK()); for (const q of G.E) if (q.kz && q.st !== 'dead' && Math.hypot(q.x - x, (q.y - y) * 1.4) < 150) q.kzBurn = Math.max(q.kzBurn || 0, 300); } });
      return G.UI.banner('軍略・火矢雨', '三輪火矢，敵人著火'); }
    if (k === 'rally') { cdF(); c.buf.rally = Math.round(600 * cmdK()); for (const u of c.units) if (u.hp > 0) VX.ring && VX.ring({ x: u.x, y: u.y, r1: 0.8, life: 16, col: '255,200,90', lw: 0.08 }); VX.ring && VX.ring({ x: H.x, y: H.y, r1: 3, life: 30, col: '255,200,90', lw: 0.08 }); G.AU && G.AU.sfx('heavy'); return G.UI.banner('軍略・太鼓', '全軍攻擊、攻速 +30%（10 秒）'); }
    if (k === 'aid') { cdF(); const A1 = dispatch(c, unlocked('samurai') ? 'samurai' : 'spear', true), A2 = dispatch(c, 'spear', true); if (pt) for (const q of [A1, A2]) if (q) { q.ord = 'hold'; q.hx = pt.x; q.hy = pt.y; }
      VX.s2 && VX.s2('fx_smoke', { x: c.M.base.x, y: c.M.base.y - 40, k: 1.6, life: 50 }); return G.UI.banner('軍略・狼煙援軍', pt ? '援兵趕往指定地點' : '援兵從本陣趕到'); }
    if (k === 'cannon' && pt) { cdF(); const B = c.M.base; VX.s2('fx_muzzle_big', { x: B.x + 50, y: B.y - 30, k: 0.9, life: 16 }); G.AU && G.AU.sfx('heavy');
      for (let v = 0; v < 3; v++) { const x = pt.x + R(-45, 45), y = pt.y + R(-16, 16); c.fx.push({ k: 'warn', ours: 1, x, y, t: -v * 14, life: 36, done: () => { VX.s2('fx_blast', { x, y, k: 2, life: 30 }); SC.shake = Math.max(SC.shake || 0, 3); hitArea(c, x, y, 150, 0.7 * cmdK(), true); } }); }
      return G.UI.banner('軍略・大筒齊射', '三發砲彈落在指定地點'); }
    if (k === 'ram' && pt) { cdF(); const B = c.M.base, sx = B.x + (c.M.gate ? 0 : 70), sy = B.y + (c.M.gate ? 120 : 40);
      c.fx.push({ k: 'ram', ours: 1, x: sx, y: sy, tx: pt.x, ty: pt.y, t: 0, life: 900, face: pt.x >= sx ? 1 : -1,
        step(f) { const dx = f.tx - f.x, dy = f.ty - f.y, d = Math.hypot(dx, dy); if (d < 8) { f.t = f.life - 1; return; } const sp = 2.6; f.x += dx / d * sp; f.y += dy / d * sp * 0.8; f.face = dx >= 0 ? 1 : -1;
          if (f.t % 10 === 0) { hitArea(c, f.x, f.y, 70, 0.22 * cmdK(), true); for (const q of G.E) if (q.kz && q.st !== 'dead' && !q.wo && Math.hypot(q.x - f.x, (q.y - f.y) * 1.4) < 70) { q.x += f.face * 14; } } },
        draw(f) { VX.draw2(ctx, 'war_ram', 0, f.x, f.y, 1.15, { flip: f.face < 0 }); },
        done: () => { const f = c.fx.find(q => q.k === 'ram'); const x = f ? f.x : pt.x, y = f ? f.y : pt.y; VX.s2('fx_blast', { x, y, k: 1.6, life: 26 }); SC.shake = Math.max(SC.shake || 0, 2); hitArea(c, x, y, 110, 0.6 * cmdK(), true); } });
      return G.UI.banner('軍略・衝車', '衝車沿路撞開敵陣'); } }
  function useItem(c, j) { const it = c.items[j]; if (!it) return; c.items.splice(j, 1); const I = ITEM[it];
    if (it === 'drum') c.buf.spd = 1200; else if (it === 'sake') c.buf.atk = 1200; else if (it === 'armor') c.buf.dr = 1200;
    else if (it === 'pill') { for (const u of c.units) if (u.hp > 0) u.hp = Math.min(u.hpMax, u.hp + u.hpMax * 0.3); H.hp = Math.min(H.hpMax, H.hp + H.hpMax * 0.3); }
    else if (it === 'smoke') { for (const e of G.E) if (e.kz && e.st !== 'dead') { e.db = e.db || {}; e.db.slow = 1; e.kzSlow = 720; } VX.s2('fx_smoke', { x: H.x + 200, y: H.y, k: 3, life: 60 }); }
    else if (it === 'powder') { const e = densest(c, 150); if (e) { const x = e.x, y = e.y; c.fx.push({ k: 'warn', ours: 1, x, y, t: 0, life: 30, done: () => { VX.s2('fx_blast', { x, y, k: 2.4, life: 34 }); SC.shake = 4; hitArea(c, x, y, 170, 0.9, true); } }); } }
    VX.ring && VX.ring({ x: H.x, y: H.y, r1: 2.4, life: 24, col: '255,220,140', lw: 0.08 }); G.UI.banner(I.n, I.d); }
  /* 結算：水墨整頁。世界照常走（自動收獎勵、倒數回城），只把觸控接過來 */
  function result(c) { const IP = G.INKP, C = IP.C, M = G.MENU, ok = c.res.ok, go = () => { c.res.t = Math.min(c.res.t, 100); return true; }, DN = (c.h && c.h.diff && c.h.diff.n) || (c.w && c.w.diff && c.w.diff.n);
    IP.frame({ icon: 'battle', title: '合戰', tabs: () => [{ t: '戰果', on: 1, f() {} }], back: go, draw(a) { const z = a.z, rw = Math.max(224 * z, Math.min(296 * z, a.w * .44)), rx = a.x + a.w - rw, mw = rx - a.x, L = Math.min(150 * z, mw * .74, a.h * .52), cx = a.x + mw * .48, cy = a.y + a.h * .47, rh = IP.rh(), by = a.bot - IP.BH() - 4 * z;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(-.05); IP.brush(ok ? 'red' : 'a', -L * .62, -L * .5, L * 1.24, L, 30 * z, 'both'); ctx.restore(); IP.txt(c.rank || '敗', cx, cy + 4 * z, L * .6 / z / Math.max(1, G.FS0()), C.cream, 'center', 900); if (c.rank) IP.txt('評價', cx, cy + L * .5 + 18 * z, 15, C.sub, 'center', 900);
      let y = IP.name(ok ? '守住了' : '失守', rx, a.y + 48 * z, rw, ok ? '勝利' : '敗北', 26); y = IP.row('戰場', (G.D.scenes[c.id] || {}).name || '', rx, y, rw, rh); if (DN) y = IP.row('難度', DN, rx, y, rw, rh); y = IP.row('據點', Math.round(c.bhp / c.bhpMax * 100) + '%', rx, y, rw, rh, c.bhp / c.bhpMax < .3 ? C.red : C.ink); y = IP.row('擊破', c.kills.toLocaleString(), rx, y, rw, rh); y = IP.row('軍功', '+' + (c.gkAll || 0).toLocaleString(), rx, y, rw, rh, C.up); if (c.riceG) y = IP.row('兵糧換錢', '+' + c.riceG.toLocaleString(), rx, y, rw, rh, C.up);
      if (c.why && y < by - 20 * z) IP.fit(c.why, rx, y + 15 * z, rw, 13, C.sub, 'left', 700); IP.btns(rx, by, rw, [['回城　' + Math.ceil(c.res.t / 60), go, 'main']]); } });
    BT.length = 0; btn(0, 0, G.LW, G.LH, () => {}); for (const h of M.hits) btn(h.x, h.y, h.w, h.h, h.f); }
  const inR = (r, p) => r && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  function tap(p) { const sw = !K.menu && (inR(K.swR, p) ? 'r' : inR(K.swP, p) ? 'p' : null);
    for (let i = BT.length - 1; i >= 0; i--) { const b = BT[i]; if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { if (sw) { K.swS = { k: sw, f: b.f }; return true; } b.f(); return true; } }   /* r3.308.0：滑動區裡的按鈕放開時才算 */
    if (sw) { K.swS = { k: sw, f: null }; return true; }
    if (!K.aim && K.c && !K.menu && SC.id === K.c.id && !K.c.done) K.selP = { p };
    /* r3.307.0：點選位置中——輕點地圖＝指定位置（拖動仍是搖桿移動）；點到主角技能鍵不算 */
    if (K.aim && K.c && !K.menu && SC.id === K.c.id) { const UB = (G.UI && G.UI.B) || {}; for (const k in UB) { const q = UB[k]; if (q && q.r && Math.hypot(p.x - q.x, p.y - q.y) < q.r + 6) return false; } K.aimP = { p }; }
    if (K.menu) { K.menu = null; return true; } return false; }

  /* 劇情合戰的自己人：不花兵糧、不佔名額；sk＝換成別的樣子（鬼兵）；at＝站的地方 */
  function squad(c, k, n, at, sk) { const U = sk ? Object.assign({}, UNIT[k], { u: sk }) : UNIT[k], sq = { k, i: (c.sqN = (c.sqN || 0) + 1), ord: 'hold', hx: at[0], hy: at[1], sto: 1 }; if (sk) G.ASSET.enemies([sk]);
    for (let j = 0; j < n; j++) { const hp = refAtk(c) * U.hp * HPK * uHp(c, k) * 3; c.units.push({ k, U, sq, j, x: at[0] + (j % 3 - 1) * 34, y: at[1] + (j / 3 | 0) * 30, face: at[2] || 1, hp, hpMax: hp, atkK: U.atk * uAtk(c, k), inv: 120, st: 'walk', t: 0, cd: 30 + j * 20, ph: Math.random() * 999, alpha: 0 }); } return sq; }
  K._s = { squad, spawnRam, spawnLadder, build, command, fixAllCost, bCostOf, oRice: k => oRice(ORD[k]) };   /* 第十三節（劇情合戰）用 */
  K._t = { dispatch: k => K.c && dispatch(K.c, k), build: (i, k) => K.c && build(K.c, K.c.slots[i], k), tap, upU: k => K.c && upU(K.c, k), nameSkill: () => K.c && nameSkill(K.c), BRT, UBR, upB: (b, br) => K.c && upB(K.c, b, br), bT, uT, bStats: b => K.c && bStats(K.c, b), aim: (x, y) => K.c && aimAt(K.c, x, y) };
  /* ---------- 軍奉行（兩岸城） ---------- */
  /* 合戰商店：靈紋石（軍功 80：重洗一條靈紋，等級依裝備品質重骰）、兵種書（提前解鎖：盾／鐵砲 150、忍者／武者 300） */
  const JXS = [['jx_book_s', 40], ['jx_book_m', 120], ['jx_book_l', 300], ['jx_charm', 100]];
  const ICI = {}, icImg = k => { if (!k) return null; if (G.IC2) { const im = G.IC2(k); if (im) return im; } let im = ICI[k]; if (!im) { im = ICI[k] = new Image(); im.src = 'a/ic2/' + k + '.webp?v=' + G.VER; } return im.complete && im.naturalWidth ? im : null; };   /* r3.810.0：修行頁道具圖示 */   /* r3.797.0：修行（道具在 358_jxp） */
  const STONE = 80, BOOK = { shield: 150, gun: 150, ninja: 300, samurai: 300 };
  function runeItems() { const d = G.RPG.d(), L = []; for (const k of G.RPG.SLOT) { const it = d.eq[k]; if (it && G.RUNE) { G.RUNE.ensure(it); if (it.rn && it.rn.length) L.push([it, '身上']); } }
    for (const it of d.bag) { if (G.RUNE) G.RUNE.ensure(it); if (it.rn && it.rn.length) L.push([it, '背包']); } return L; }
  function reroll(it, j) { const s = KS(); if ((s.stone || 0) <= 0) return G.UI.toast('沒有靈紋石'); const ids = Object.keys(G.RUNE.RN).filter(k => !it.rn.some((r, i) => i !== j && r[0] === k));
    const lv = it.q >= 5 ? 2 + Math.floor(Math.random() * 2) : 1 + Math.floor(Math.random() * 2), id = ids[Math.floor(Math.random() * ids.length)], old = G.RUNE.RN[it.rn[j][0]].n;
    it.rn[j] = [id, lv]; s.stone--; G.RPG.recalc && G.RPG.recalc(); G.SAVE.markDirty(); G.UI.toast(old + ' → ' + G.RUNE.RN[id].n + ' Lv' + lv); }
  /* r3.797.0：軍備改由巡檢孫六受理（景勝不再進城）。孫六：選單多一項「軍備」，有任務時任務一起列 */
  K.open = () => { K.menu = { k: 'bugyo', tab: 0 }; };
  const MAGO = n => n && /孫六/.test(n.name || '');
  function magoTalk(n) { const says = ['兵、柵、家紋，都歸我管。軍功拿來，我幫你練。', '城門我守著。合戰的事，找我就對了。', '……肩膀好了。弓組的人也補齊了。'];
    G.SHOPTALK(n, { open: [{ who: n.name, text: says[Math.floor(Math.random() * says.length)] }], acts: [{ label: '軍備', run: K.open }] }); }
  (function hkM() { if (!G.STORY || !G.STORY.step || !G.SHOPTALK) return setTimeout(hkM, 100); const s0 = G.STORY.step.bind(G.STORY); let tk = 0;
    G.STORY.step = function () { s0(); if (++tk % 30 || SC.id !== 'hub_city') return; for (const n of G.NPC) if (MAGO(n) && n.amb && !n.evOff) { if (!n._kzT || n.ferTalk !== n._kzT) { n._kzT = () => magoTalk(n); n.fer = 1; n.ferTalk = n._kzT; n.kzActs = [{ label: '軍備', run: K.open }]; } if (!n.onTalk) n.onTalk = n.ferTalk; } }; })();
  function bugyoNpc() { return;   /* r3.797.0：改由孫六受理 */ if (!G.AMB || !G.AMB.add) return; const g = ((G.D.scenes.hub_city || {}).nodes || {}).center; if (!g) return;
    setTimeout(() => { if (SC.id !== 'hub_city' || G.AMB.list.some(n => n.kzb)) return;
      const bp = (SC.snap && SC.snap(720, 305, 'open', 160)) || [720, 305];   // r3.55.0：移到北邊城門前廣場（原本擠在時雨旁）
      G.AMB.add('n_t_human_guard', bp[0], bp[1], { name: '軍奉行・景勝', hold: 1, kzb: 1, onTalk: n => G.DLG.start([{ who: '軍奉行・景勝', text: '合戰的兵、防禦物、家紋，都歸我管。軍功拿來，就幫你練兵。' },
        { choice: [{ label: '軍備', then: [{ do: () => { K.menu = { k: 'bugyo', tab: 0 }; } }] }, { label: '離開', then: [] }] }]) }).then(n => { if (n) { n.face = -1; } }); }, 400); }
  function itemsOf(tab, s) {
    if (tab === 0) return UK.map(k => { const U = UNIT[k], L = lvU(k), ok = unlocked(k); return { k, n: U.n, L, max: 10, ok, ico: U.ico, lock: '第 ' + U.p + ' 章後或兵種書',
      role: ugOf(k).r + '・一隊 ' + (4 + (L >= 5 ? 1 : 0) + (L >= 10 ? 1 : 0)) + ' 人', grow: '每升一級：' + ugTxt(k).replace(/(\d+)%/g, (m, n) => (n * 2) + '%'), g: 2000 * L, m: 50 * L,
      tr: (([a, b]) => [[3, (ubr()[k] === 'A' ? '★ ' : '') + a[0] + '：' + a[1][0]], [3, (ubr()[k] === 'B' ? '★ ' : '') + b[0] + '：' + b[1][0]], [6, a[0] + '：' + a[1][1] + '／' + b[0] + '：' + b[1][1]], [10, '兩條都開・' + a[0] + '：' + a[1][2] + '／' + b[0] + '：' + b[1][2]]])(UBR[k]),
      up: () => { s.lv[k] = L + 1; return U.n + ' 升到 Lv' + (L + 1); } }; });
    if (tab === 1) return DK.map(k => { const D = DEF[k], L = lvD(k); return { k, n: D.n, L, max: 10, ok: true, role: BG[k].r, grow: '每 3 級開戰多強化一次：' + bgTxt(k), tr: (([a, b]) => [[1, '戰中強化 3 選：' + a[0] + '（' + a[1][0] + '）／' + b[0] + '（' + b[1][0] + '）'], [1, '強化 6：' + a[1][1] + '／' + b[1][1]], [1, '強化 10：' + a[1][2] + '／' + b[1][2]]])(BRT[k]), g: 1500 * L, m: 40 * L,
      up: () => { s.dl[k] = L + 1; return D.n + ' 升到 Lv' + (L + 1); } }; });
    s.up = s.up || {}; return GK.map(k => { const D = GU[k], L = gu(k); return { k, n: D.n, L, max: GMAX, ok: true, role: '本陣永久強化', grow: '每級：' + D.d, tr: GUF[k].map((t, i) => [GT[i], t]), g: 2500 * (L + 1), m: 60 * (L + 1),
      up: () => { s.up[k] = L + 1; return D.n + ' 升到 Lv' + (L + 1); } }; }); }
  K.dbg = { early: c => early(c), spawnObj: (c, k, x, y, hp) => spawnObj(c, k, x, y, hp), uB, auraK: u => auraK(K.c, u), bamK, bamGun: u => bamGun(K.c, u), cdOf0: u => cdOf0(K.c, u), slow: e => abatisSlow(K.c, e), pick: e => pick(K.c, e), canR, canD, archN, hurtStruct, hurtUnit, unitHit: (u, e) => unitHit(K.c, u, e), needBr, build: (k, x, y) => { const c = K.c, sl = { i: c.slots.length, x, y, b: null }; c.slots.push(sl); build(c, sl, k); return !!sl.b; }, dispatch: k => dispatch(K.c, k, true) };   /* 測試用 */
  /* r3.827.0：軍備改水墨頁（448）；K.menu 只當「要求開啟」的記號，下一格就交給水墨頁 */
  K.late = () => { if (K.resD && !(G.MENU && G.MENU.open)) return result(K.resD); const m = K.menu; if (!m || m.k !== 'bugyo') return; K.menu = null; if (G.INKP && G.INKP.army) G.INKP.army(m); };
  function needBr() { return UK.find(k => lvU(k) >= 3 && lvU(k) < 10 && !ubr()[k] && unlocked(k)); }
  K.X = { KS, UNIT, UBR, ubr, unlocked, needBr, itemsOf, runeItems, reroll, JXS, STONE, BOOK, icImg, icon, kamonImg: i => kamonImg(i, BLUE) };
  /* r3.56.0：竹束也保護主角（身後受傷減半） */
  const hh0 = G.hurtHero; G.hurtHero = function (atk, srcX) { const c = K.c; if (c && !c.done && c.st) for (const b of c.st) if (b.k === 'bamboo' && b.hp > 0 && inZ(b, H.x, H.y, 90)) { atk *= bamK(b); break; }
    return hh0.call(this, atk, srcX); };
})();

/* ==========================================================================
 * 十二、攻寨（r3.845.0）　G.CAMP
 *   八場，每場一張專用的大平地（天下爭霸的戰場圖，登記成 CAMP_*，不借天下爭霸的程式，也不碰它的存檔）。
 *   流程：路上遇到報信的人（任務 cp_*，可以選「先不去」）→ 寨子外面選打法 → 小隊跟著打 → 頭目倒下、旗子倒下 → 回到路上看到救出來的人 → 之後那裡有哨所。
 *   打法：gate 正面破門（撞門車）／side 打破一段牆／inner 先自己進去破壞裡面的東西（一半的守軍不能打）／back 後門（第 2 章，幫受傷的山賊包紮過才有）。
 *   存檔：SAVE.data.camp[場] = { won 打下來, way 用過的打法, br 上次打壞的門和牆, back 又被占走, n 次數, t 上次打完的時間 }。
 *   牆：每段 { k 種類 g 門・t 凸出段・w 牆, top, bot }，斜線 LX(y)；圖用 a/tk/war/wl/（文化_階_材質）。
 *   台詞：2026-12-25_1155_DIALOGUE_B3_WAR_CAMPS_v1；圖：a/p/objs/camp_*。
 * ========================================================================== */
(function bootC() {
  if (!G.QSTAGE || !G.QSTAGE.scene || !G.QST || !G.QST.Lx || !G.QST.ifp || !G.MYE || !G.MYE.X || !G.MALLY || !G.OCC || !G.OCC.add || !G.D || !G.D.scenes || !G.ASSET || !G.HUB || !G.HUB.travel || !G.STORY || !G.STORY.onEnter || !G.STORY.objective) return setTimeout(bootC, 120);
  const SC = G.SC, H = G.H, Q = G.QST, ctx = G.ctx, { elx, HK, kOf } = G.MYE.X, CP = G.CAMP = { on: null, F: null, req: null, D: [], by: {}, map: {} };
  const say = (who, text) => ({ who, text }), nar = t => say('', t), 蒼 = t => say('蒼真', t), ifp = Q.ifp, inP = id => !!(G.TEXT && G.TEXT.ok && G.TEXT.ok({ party: id }));
  const 孫 = t => say('magoroku', t), 冬 = t => say('toma', t), DN = id => Q.isDone(id), fl = () => G.SAVE.data.flags;
  const SVA = () => { const d = G.SAVE.data; return d.camp || (d.camp = {}); }, sv = D => { const s = SVA(); return s[D.id] || (s[D.id] = {}); }, mark = () => G.SAVE.markDirty();
  const fell = () => DN('hw1') || !!(Q.active && Q.active('hw1')) || !!fl().toma_captain;   /* 兩岸城被攻破以後：孫六手受傷，不帶隊 */
  const WK = { ban_disguise: 1.6, ban_feast: 1.8, ban_flag: 1.2, ban_flag_down: 2.2, ban_loot: 2, ban_seat: 1.8, ban_shack: 2.4, ban_shack_broken: 2.4, cage: 1.8, cage_open: 1.8, dm_altar: 2.4, dm_altar_broken: 2.4, dm_beastcage: 2.4, dm_beastcage_open: 2.4, dm_curtain: 3.4, dm_curtain_torn: 3.4, dm_dolls: 2.4, dm_dolls_burnt: 2.4, dm_flag: 1.1, dm_flag_down: 2.2, dm_pillar: 0.6, dm_pillar_off: 0.6, dm_table: 1.8, gong: 1.3, gong_broken: 1.3, granary: 2.4, granary_burnt: 2.4, guardpost: 1.8, logtrap: 2.4, logtrap_done: 2.4, no_banner: 1.2, no_banner_down: 2.2, no_frozen: 1.1, no_frozen_open: 1.1, no_hall: 3.4, no_hall_broken: 3.4, no_pyre: 2.6, no_pyre_out: 2.6, no_ribs: 3, no_shields: 2.2, no_table: 2.6, pi_anchor: 1.5, pi_boat: 3, pi_boat_free: 3, pi_flag: 1.4, pi_flag_down: 2.2, pi_hall: 3.4, pi_hall_broken: 3.4, pi_mast: 1.4, pi_mast_down: 2.4, pi_powder: 1.4, pi_powder_done: 1.4, sg_flag: 1.2, sg_flag_down: 2.2, sg_wagon: 2.4, sg_wagon_open: 2.4, weapons: 1.8, yk_bones: 1.8, yk_cocoon: 1, yk_cocoon_open: 1, yk_core: 2.2, yk_core_done: 2.2, yk_egg: 1.2, yk_egg_burst: 1.2, yk_lamp: 0.8, yk_lamp_out: 0.8, yk_mushroom: 1.3, yk_pot: 1.6, yk_tree: 2.2 };
  const IMG9 = n => 'a/p/objs/' + (WK[n] ? 'camp_' : 'obj_') + n + '.webp';

  /* ---------- 牆 ---------- */
  const WX = 1480, WY = 862, SL = 0.38, LX = y => WX + (y - WY) * SL, PCS = [['w', 460, 620], ['w', 620, 780, 1], ['g', 780, 944], ['t', 944, 1104], ['w', 1104, 1264]];
  const ANC = { w: [[210, 660], [88, 340]], g: [[260, 836], [138, 516]], t: [[320, 740], [198, 420]] }, WIM = {};
  const wim = n => { let i = WIM[n]; if (!i) { i = WIM[n] = new Image(); i.onerror = () => { i._bad = 1; }; i.src = 'a/tk/war/wl/' + n + '.webp?v=' + G.VER; } return i.complete && i.naturalWidth ? i : null; };
  const wnames = D => { const t = D.wall, L = []; for (const k of ['wall', 'gate', 'tower']) for (const s of ['_intact', '_breach']) L.push(k + '_' + t + s); return L.concat(['gate_' + t + '_open', 'wallend_' + t + '_far']); };
  /* 圖上兩個錨點（近端、遠端）對到地上兩點：沿牆方向伸縮、高度不變 */
  function tile(ya, yb, im, A) { const bx = LX(ya) - LX(yb), by = ya - yb, ax = A[1][0] - A[0][0], ay = A[1][1] - A[0][1], v = 0.5, m11 = bx / ax, m21 = (by - v * ay) / ax; ctx.save(); ctx.transform(m11, m21, 0, v, LX(yb) - m11 * A[0][0], yb - m21 * A[0][0] - v * A[0][1]); ctx.drawImage(im, 0, 0); ctx.restore(); }
  function drawP(F, p) { const t = F.D.wall, st = p.hp <= 0 ? '_breach' : p.open ? '_open' : '_intact', im = wim(p.door && p.hp > 0 ? 'gate_' + t + '_intact' : p.k === 'g' ? 'gate_' + t + st : p.k === 't' ? 'tower_' + t + st : p.far && p.hp > 0 ? 'wallend_' + t + '_far' : 'wall_' + t + st); if (!im) return; if (p.jit > 0) p.jit--; const j = p.jit > 0 ? Math.sin(p.jit * 2) * 2 : 0; if (j) { ctx.save(); ctx.translate(j, 0); } tile(p.top, p.bot, im, ANC[p.door && p.hp > 0 ? 'g' : p.k]); if (j) ctx.restore(); }
  const pAt = (F, y) => F.P.find(p => y >= p.top && y < p.bot) || null, solid = p => !!p && p.hp > 0 && !p.open, gaps = F => F.P.filter(p => !solid(p) && p.bot > 640 && p.top < 1170);
  const sideOf = (F, o) => { const p = pAt(F, o.y), X = LX(o.y); return o.x < X - (p ? p.hl : 22) ? -1 : o.x > X + (p ? p.hr : 22) ? 1 : 0; };
  /* 牆不能穿：閃身、突進、被打飛直接改座標時退回來 */
  function clamp(F, o) { if (!o) return; if (o._cF !== F) { o._cF = F; o._cs = 0; o._cp = null; } const s = sideOf(F, o); if (!s) return; if (o._cs && s !== o._cs && solid(pAt(F, o.y)) && o._cp) { o.x = o._cp[0]; o.y = o._cp[1]; return; } o._cs = s; o._cp = [o.x, o.y]; }
  /* 要到牆的另一邊：先走到缺口；沒有缺口回 0 */
  function toGap(F, o, tx) { const s = sideOf(F, o), w = Math.sign(tx - LX(o.y)) || 1; if (s === w) return null; let b = null, bd = 1e9; for (const p of gaps(F)) { const y = Math.max(Math.max(p.top + 24, 650), Math.min(Math.min(p.bot - (p.k === 'g' ? 74 : 26), 1165), o.y)), d = Math.abs(y - o.y); if (d < bd) { bd = d; b = y; } } if (b === null) return 0;
    const X = LX(b); if (Math.abs(o.y - b) < 12 && Math.abs(o.x - X) < 130) return [X + w * 130, b]; return [X - w * 90, b]; }
  /* 敵人現在的目標（士兵、撞門車、旗子；沒有就是主角或夥伴） */
  const tg9 = o => { const T = o.tgO; return T && T !== H && (T.lure || T.st !== 'down') && T.x !== undefined ? T : H; };
  /* 敵人移動（03 navAdj 會問）：回傳改過的方向。離目標遠就用跑的；列隊的站在原地等；牆擋住就走缺口 */
  CP.nav = (o, dx, dy) => { const F = CP.on; if (!F || !o.cmp) return null; const L = Math.hypot(dx, dy); if (L < 0.05) return null; const T = tg9(o), D0 = Math.hypot(T.x - o.x, (T.y - o.y) * 1.4);
    if (o.role === 'hold') { if (F.t > o.hu || D0 < 200) o.role = ''; else { const hx = o.hx - o.x, hy = o.hy - o.y, h = Math.hypot(hx, hy); return h < 8 ? [0, 0.0001] : [hx / h * L * 1.5, hy / h * L * 1.5]; } }
    const f = D0 > 420 && o._fc !== 'giant' ? 1.9 : 1, g = dx === 0 ? null : toGap(F, o, T.x); if (g === null) return f === 1 ? null : [dx * f, dy * f]; if (!g) return Math.abs(o.x - LX(o.y)) < 150 ? [0, 0.0001] : null; const ax = g[0] - o.x, ay = g[1] - o.y, d = Math.hypot(ax, ay) || 1; return [ax / d * L * f, ay / d * L * f]; };
  /* 敵人要打誰（356 QLURE 會問）：第一波專打撞門車、左下那隊專打本陣的旗、去救火的忙著救火；其他人打最近的（主角、夥伴、士兵都算）。每 0.7 秒重選一次 */
  CP.lure = e => { const F = CP.on; if (!F || !e.cmp || e.boss9 || e._ent) return null; if (e._ltT > G.t && e._lt !== undefined && (!e._lt || (e._lt.hp > 0 && !e._lt.off && e._lt.st !== 'dead'))) return e._lt; e._ltT = G.t + 34 + Math.random() * 16;
    const dd = o => Math.hypot(o.x - e.x, (o.y - e.y) * 1.4) + (sideOf(F, o) * sideOf(F, e) < 0 ? 300 : 0); let dh = H.hp > 0 ? dd(H) : 1e9; for (const p of (G.PARTY && G.PARTY.list) || []) if (p.st !== 'down') dh = Math.min(dh, dd(p));
    if (e.role === 'fire') { if (F.t > e.hu || dh < 110) e.role = ''; else return (e._lt = e._ft || (e._ft = { lure: 1, x: e.hx + (e.hx > e.x ? 30 : -30), y: e.hy, hp: 1, onHit() { elx('drop_dust', e.x + (e.face || 1) * 30, e.y, 18); } })); }
    let b = null, bd = 1e9; for (const s of F.sol) { if (s.off || s.hp <= 0 || s.st === 'dead') continue; const d = dd(s); if (d < bd) { bd = d; b = s; } }
    const r = F.ram, w = e.role === 'ram' && r && r.hp > 0 && F.ph === 'go' ? r : e.role === 'base' && F.fl.hp > 0 ? F.fl : null; if (w && (w === r ? dh > 60 : Math.min(bd, dh) > 95)) return (e._lt = w); if (e.role === 'base' && F.fl.hp <= 0) e.role = '';
    return (e._lt = b && bd < dh ? b : null); };
  /* 要走到 tx 那一邊：回傳缺口的路點；同一邊、或還沒有缺口就回 null */
  CP.way = (s, tx) => { const F = CP.on; if (!F) return null; const g = toGap(F, s, tx); return g || null; };
  /* 士兵移動（281 會問）：牆擋住就走缺口；還沒有缺口就待在自己的位置（門由撞門車和主角打開） */
  CP.via = (s, e) => { const F = CP.on; if (!F || e.hwObj) return null; const g = toGap(F, s, e.x); if (g === null) return null; if (g) return { mp: 1, x: g[0], y: g[1] }; if (s.rg && Math.abs(e.x - s.x) < HK(s.y) * 4.2) return null; return { mp: 1, x: s.hx, y: s.hy }; };
  /* 弓兵射出去的箭：飛到才算傷害 */
  CP.arrow = (s, e, cb) => { const VX = G.VX, k = HK(s.y); if (!VX || !VX.custom || !G.AFX) return cb(); let x = s.x + s.face * k * 0.3, y = s.y, z = k * 0.55; const n = Math.max(6, Math.round(Math.hypot(e.x - x, e.y - y) / 11)), dx = (e.x - x) / n, dy = (e.y - y) / n, va = Math.atan2(dy, dx), lf = Math.cos(va) < 0, ag = lf ? Math.PI - va : va;
    VX.custom(() => { G.AFX.fr('fx_common', 'projectile_arrow_a', Math.floor(G.t / 4) % 4, x, y - z, { size: k * 0.5, by: 'w', ang: ag, flip: lf }); }, n, 'o', { step: q => { x += dx; y += dy; if (q.t + 1 >= n && cb) { const f = cb; cb = null; f(); } } }); };

  /* ---------- 現場 ---------- */
  /* 敵人、站著的守軍頭上的泡泡 */
  const fbub = CP.fbub = (e, t, life) => { try { const n = { get x() { return e.x; }, get y() { return e.y; }, r: 0.8, un: { refH: 100 }, fly: 0, __c: e }; G.AMB.bubs = G.AMB.bubs.filter(b => !b.n || b.n.__c !== e); G.AMB.bubble(n, t, life || 170); } catch (_) {} };
  const lvC = () => Math.max((SC.def && SC.def.lv) || 1, (G.RPG.d().lv || 1) - 1), alive = e => e && e.st !== 'dead' && e.hp > 0;
  const refHp = () => (70 + 30 * (lvC() - 1)) * (G.EHP || 1) * ((G.GDIFF && G.GDIFF.cur ? G.GDIFF.cur() : { hp: 1 }).hp || 1);
  const SKIN = L => { if (!fell()) return L; return Q.Lx(L)().map(l => (l && l.who === 'magoroku' ? Object.assign({}, l, { who: 'toma' }) : l)); };
  const bg = D => G.ASSET.img(D.map, D.map);
  CP.go = function (D, o) { o = o || {}; CP.req = { id: D.id, q: o.q, again: !!o.again }; const go = () => G.HUB.travel(0, o.txt || '', [], D.map); Promise.race([bg(D), new Promise(r => setTimeout(r, 4000))]).then(go, go); };
  function start(D) { const req = CP.req && CP.req.id === D.id ? CP.req : { id: D.id, again: !!sv(D).won }; CP.req = null; const d = SC.def; d.obstacles = []; d.lv = Math.max((G.D.scenes[D.road] || {}).lv || 1, D.lv || 1);
    const ty = [...new Set(D.mob.concat(D.arc || [], [D.boss.t, D.sh || 'doma_shield_soldier', D.capT || D.mob[0]], D.more || [], ((D.men && D.men()) || MEN).filter(u => !/^n_/.test(u)), ['bushi']))]; if (D.men) for (const u of new Set(D.men())) if (/^n_/.test(u)) G.ANIM.load(u).catch(() => {}); for (const n of wnames(D)) wim(n);
    Promise.all([Q.load(ty), Promise.resolve(G.ANIM.load('x2_war')).catch(() => 0), Promise.resolve(G.ANIM.load('fx_foeorb')).catch(() => 0), bg(D).then(i => { if (SC.id === D.map) SC.img = i || G.IMG[D.map]; }).catch(() => 0)]).then(() => { if (SC.id === D.map) G.QSTAGE.scene({ q: req.q, map: D.map, quiet: true }, S => field(S, D, req)); }); }

  /* ---------- 五波增援 ----------
   * 每波三批：[從哪裡, 幾個, 選項]。從哪裡：gate 門裡衝出來、yard 院子裡列隊、shack 棚屋、right 最右邊、down 地圖下邊、base 左下（去打本陣）、sea 坐船靠岸。
   * 選項：cap 小隊長、arc 弓手、sh 盾牌各幾個；ram 專打撞門車。場數可用 D.wv 自訂；D.owl＝晚上才有精神（妖怪、亡者），白天晚上的反應相反。 */
  const WVS = [[[['gate', 6, { ram: 1 }], ['gate', 5, { ram: 1 }], ['gate', 4]], [['down', 6], ['down', 5, { cap: 1 }], ['down', 5, { arc: 3 }]], [['yard', 8, { sh: 5 }], ['yard', 5, { arc: 3 }], ['yard', 5, { cap: 1 }]], [['right', 5], ['base', 8], ['right', 5, { cap: 1 }]], [['shack', 7], ['right', 6, { cap: 1 }], ['right', 7, { cap: 1, arc: 2 }]]],
    [[['gate', 7, { ram: 1 }], ['gate', 6, { ram: 1 }], ['gate', 5]], [['down', 7], ['down', 6, { cap: 1 }], ['down', 6, { arc: 3 }]], [['yard', 9, { sh: 5 }], ['yard', 5, { arc: 3 }], ['yard', 6, { cap: 1 }]], [['right', 6], ['base', 9], ['right', 5, { cap: 1 }]], [['shack', 7], ['right', 6, { cap: 1 }], ['right', 7, { cap: 1, arc: 2 }]]]];
  const CAPN = 26, LATE = 2400, REST = 900, BASE = [250, 880], SPOT = [[210, 800], [190, 960], [250, 1010], [140, 880], [290, 800], [120, 960], [300, 970], [120, 810], [250, 740], [180, 1040], [330, 1030], [90, 1020], [80, 740], [340, 760], [60, 900], [360, 900]];
  const HM = [[34, -112], [44, -56], [48, 0], [44, 56], [34, 112], [-22, -84], [-18, 0], [-22, 84], [-116, -78], [-124, -26], [-124, 26], [-116, 78], [-66, -118], [-66, -40], [-66, 40], [-66, 118]];
  const MEN = ['yaribushi', 'yaribushi', 'yaribushi', 'yaribushi', 'yaribushi', 'bushi', 'bushi', 'bushi', 'ashiyumi', 'ashiyumi', 'ashiyumi', 'ashiyumi'];

  function field(S, D, req) {
    const F = CP.on = CP.F = { S, D, req, t: 0, ph: 'talk', foes: [], pets: { a: [], b: [], c: [] }, L: {}, sol: [], O: {}, goal: '', way: null, P: [], w: 0, wt: 0, q: [], caps: [], lit: [], n9: { kill: 0, down: 0, run: 0 } }, V = sv(D), d = SC.def, br = V.br || (V.br = {});
    F.P = PCS.map(([k, top, bot, weak], i) => ({ k, top, bot, weak, far: i === 0, yc: (top + bot) / 2, hl: k === 'g' ? 60 : k === 't' ? 92 : 22, hr: k === 'g' ? 60 : 22, hp: 1 }));
    const gate = F.P.find(p => p.k === 'g'), weak = F.P.find(p => p.weak), GX = LX(gate.yc);
    const block = p => { if (p.poly) return; const a = p.top, b = p.bot; p.poly = [[LX(a) - p.hl, a], [LX(a) + p.hr, a], [LX(b) + p.hr, b], [LX(b) - p.hl, b]]; d.obstacles = d.obstacles.concat([p.poly]); }, free = p => { d.obstacles = d.obstacles.filter(q => q !== p.poly); p.poly = null; };
    if (br.g) gate.hp = 0; if (br.w) weak.hp = 0; F.P.forEach((p, i) => { if (br['p' + i]) p.hp = 0; }); for (const p of F.P) if (p.hp > 0) block(p);
    S.onEnd(() => { d.obstacles = []; for (const s of F.sol) { const i = G.MALLY.list.indexOf(s); if (i >= 0) G.MALLY.list.splice(i, 1); } G.E = G.E.filter(e => !e.cmp && e.hwObj !== 'camp'); if (G.MAPFX) G.MAPFX.lamps = G.MAPFX.over = null; if (CP.on === F) CP.on = null; });
    const fast = () => (D.owl ? F.night : !F.night);
    /* 擺設 */
    const prop = F.prop = (n, x, y, p) => S.prop(IMG9(n), x, y, Object.assign({ wk: WK[n] || 1, base: 1 }, p || {})), swap = F.swap = (o, n, p) => { const q = prop(n, o.x, o.y, Object.assign({ face: o.face }, p || {})); S.drop(o); return q; };
    const boom = F.boom = (x, y, k) => { SC.shake = Math.max(SC.shake || 0, 7); S.smoke(x, y, k || 1.6); elx('drop_dust', x, y, 30); G.AU && G.AU.sfx && G.AU.sfx('hit'); };
    const sbub = F.sbub = (k, t, life) => { const h = F.L[k] || Object.values(F.L)[0]; if (!h || !t) return; if (h.ma) return fbub(h.ma, t, life); S.act(h, n => S.bub(h, t, life || 170)); }, capt = () => D.cap || (F.L.mago ? 'mago' : 'toma'), bark = k => { const L = Object.assign({}, BARK, D.bark || {})[k], t = typeof L === 'function' ? L(F) : L; if (t) sbub(capt(), t, 220); };
    /* 打得到的東西：hits＝大約要打幾下（每一下最多扣這麼多） */
    const hit = F.hit = (id, x, y, hits, on, o) => { const e = G.spawnOni(x, y, 0, lvC(), D.mob[0]); if (!e) return null; const h = refHp() * 0.9 * hits; Object.assign(e, { hwObj: 'camp', wo: 'hw', kz: 1, cid: id, hp: h, hpMax: h, atk: 0, def: 0, st: 'walk', stun: 1e9, face: -1, ratio: 0.9, r0: 0.9, delay: 0, alpha: 1, _nel: 1, _gd: 1, capD: 1 / hits, minD: 0.9 / hits, on9: on }, o || {}); e.odraw = () => { if (e.st === 'dead' || e.hp >= e.hpMax) return; const w = 44, yy = e.y - HK(e.y) * (e.bh || 1.6); ctx.fillStyle = 'rgba(10,8,12,.75)'; ctx.fillRect(e.x - w / 2 - 1, yy - 1, w + 2, 6); ctx.fillStyle = '#e0b050'; ctx.fillRect(e.x - w / 2, yy, w * Math.max(0, e.hp) / e.hpMax, 4); }; F.O[id] = e; return e; };
    /* 擺設＋打得到：打壞換成 n2；hOnly＝只有主角會去打（士兵、夥伴專心打人） */
    const brk = F.brk = (id, n, n2, x, y, hits, on, o) => { const im = prop(n, x, y), e = hit(id, x, y + 3, hits, () => { boom(x, y, 1.6); F.im[id] = n2 ? swap(im, n2) : (S.drop(im), null); on && on(e); }, Object.assign({ hOnly: 1 }, o || {}, { bh: (o && o.bh) || 1.7 })); (F.im = F.im || {})[id] = im; return e; };
    const breakP = F.breakP = p => { if (p.hp <= 0 && !p.poly) return; p.hp = 0; p.open = 0; if (p.poly) free(p); br[p.k === 'g' ? 'g' : p.weak ? 'w' : 'p' + F.P.indexOf(p)] = 1; mark(); for (const y of [p.top + 30, p.yc, p.bot - 30]) boom(LX(y), y, 2); SC.shake = 12; };
    const wallHit = (id, p, hits, on) => { if (p.hp <= 0) return on(); if (F.wx && F.wx.p9 === p) dropX(); p.h9 = hits; F.wo = hit(id, 0, 0, hits, () => { breakP(p); F.wo = null; on(); }, { bh: 2.6, p9: p, hOnly: 1 }); if (F.wo) { if (p.wh < 1) F.wo.hp *= p.wh; follow(F.wo); } };
    const dropO = () => { const e = F.wo; F.wo = null; if (e) { delete F.O[e.cid]; G.E = G.E.filter(q => q !== e); } };
    /* 牆是斜的、一段一百多寬：能打的那一點跟著主角的高度走，牆外、牆裡都打得到 */
    const follow = e => { const p = e.p9, X = LX(H.y), near = Math.abs(H.x - X) < 330, y = near ? Math.max(p.top + 14, Math.min(p.bot - 14, H.y)) : p.yc, yy = Math.max(650, Math.min(1165, y)); e.y = yy; e.x = near && sideOf(F, H) > 0 ? LX(yy) + p.hr + 12 : LX(yy) - p.hl - 12; p.wh = Math.max(0, e.hp) / e.hpMax; };
    /* 沒指定要打的那幾段也打得動（比較厚）：主角貼到哪一段，那一段就能打；門破了以後也能再打開別段，繞到盾牌後面 */
    const dropX = () => { const e = F.wx; F.wx = null; if (e) { delete F.O[e.cid]; G.E = G.E.filter(q => q !== e); } };
    const HIT9 = p => p.h9 || (p.weak ? 18 : p.k === 'g' ? 40 : p.k === 't' ? 44 : 30);
    const wallNear = () => { if (F.wo) follow(F.wo); if (!FIGHT()) return F.wx && dropX(); const p = pAt(F, Math.max(500, H.y)), on = p && solid(p) && Math.abs(H.x - LX(H.y)) < 190 && !(F.wo && F.wo.p9 === p); if (F.wx && (!on || F.wx.p9 !== p) && F.wx.st !== 'dead') dropX();
      if (on && !F.wx) { F.wx = hit('x' + F.P.indexOf(p), 0, 0, HIT9(p), () => { F.wx = null; breakP(p); force(p); }, { bh: 2.6, p9: p, hOnly: 1 }); if (F.wx) F.wx.hp *= p.wh === undefined ? 1 : p.wh; } if (F.wx) follow(F.wx); };
    const FIGHT = () => F.ph === 'go' || F.ph === 'in' || F.ph === 'boss', open = () => F.P.some(p => p.hp <= 0 || p.stay);
    /* 打開旁邊的牆：裡面的人知道你從這裡進來 */
    const force = p => { if (F.ph === 'go') { F.hole = p; entered(); } };

    /* ---------- 敵人 ---------- */
    const foe = F.foe = (t, x, y, o) => { o = o || {}; const e = G.spawnOni(x, y, o.delay || 0, lvC() + (o.lv || 0), t); if (!e) return null; G.KASSEN.fair(e); e.atk = Math.round(Math.min(e.atk, G.KASSEN.hcap()) * (G.GDIFF && G.GDIFF.i && G.GDIFF.i() > 1 ? 1 : 0.8));   /* 人多：輕鬆、普通每一下輕兩成 */ e._nel = 1; e.cmp = 1; e.face = -1; e.wv = F.w; if (o.elite) { e.hp = e.hpMax = Math.round(e.hpMax * (o.k || 6)); e.atk = Math.round(e.atk * (o.a || 1.25)); e.ratio *= 1.15; e.elite = o.elite; e.nmE = o.elite; } else e.hp = e.hpMax = Math.max(1, Math.round(e.hpMax * 0.7)); { const d9 = G.GDIFF && G.GDIFF.cur ? G.GDIFF.cur() : null; e._gd = 1; if (d9) { e.hp = e.hpMax = Math.max(1, Math.round(e.hpMax * d9.hp)); e.atk = Math.max(1, Math.round(e.atk * d9.atk)); e.def = (e.def || 0) * d9.def; } }   /* 難度照算，但不隨機變精英 */
      if (!e._fc && G.FOES && G.FOES.initFoe) G.FOES.initFoe(e); if (!fast()) { e._cwu = (e._cwu || 1) * 1.3; e._cit = (e._cit || 1) * 1.3; } if (!o.elite && F.fit9) F.fit9(e.atk); if (F.night && !D.owl) e._rgk = 0.5; if (F.night && F.foes.length % 3 === 0 && D.tor !== 0) e.tor = 1; F.foes.push(e); return e; };
    const live = F.live = () => F.foes.filter(alive).length;
    /* 進場：照路點走完才開始打；wait＝愣一下（剛被吵醒） */
    const enter = (e, P, wait, spd) => { let i = 0, w = 0; e._ent = () => { e.t++; if (e.flash > 0) e.flash--; if (e.alpha < 1) e.alpha = Math.min(1, e.alpha + 0.04); if (e.st === 'hurt') { if (e.t > 20) { e.st = 'walk'; e.t = 0; } return; } const q = P[i]; if (q) { const dx = q[0] - e.x, dy = q[1] - e.y, L = Math.hypot(dx, dy), v = (spd || 2.5) * SC.depth(e.y); if (L <= v) { e.x = q[0]; e.y = q[1]; i++; } else { e.x += dx / L * v; e.y += dy / L * v; if (Math.abs(dx) > 2) e.face = Math.sign(dx); } e._cs = 0; e._cp = null; return; } if (w++ < wait) { e.face = Math.sign(H.x - e.x) || e.face; return; } e._ent = null; }; };
    /* 守軍（還沒開打）：在寨子裡走動、站崗、喝酒；鑼一響就拿武器跑去自己的位置 */
    const put = (g, L, o) => { for (const [x, y, t] of L) { const ty = t || D.mob[(F.pn = (F.pn || 0) + 1) % D.mob.length]; F.pets[g].push(S.pet(ty, x, y, kOf ? kOf(ty) : 1, Object.assign({ face: -1, ph: Math.random() * 900 }, o || {}))); } };
    /* 假扮鬼族的山賊：站著時戴鬼面具，一開打面具就掉在地上 */
    const MK = p => (p._mk = p._mk || 'camp_' + D.mask[(Math.abs(Math.round(p.x)) + Math.round(p.y)) % D.mask.length]);
    if (D.mask) for (const m of D.mask) G.ASSET.img('zs_mk_' + m, 'a/p/objs/camp_' + m + '.webp').catch(() => {});
    F.maskD = (p, x, y, ang, a) => { const im = G.IMG['zs_mk_' + MK(p).slice(5)]; if (!im) return; const w = HK(p.y) * ((p.pet && p.pet.k) || p.ratio || 1) * 0.27, h = w * im.height / im.width; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(ang); if (p.face < 0) ctx.scale(-1, 1); ctx.drawImage(im, -w / 2, -h * 0.58, w, h); ctx.restore(); };
    F.maskOn = p => { const h = HK(p.y) * ((p.pet && p.pet.k) || p.ratio || 1), s = (Math.round(p.ph || 0) % 7) * 60, q = ((G.t + s) % 420) / 420, tl = q > 0.72 ? Math.sin((q - 0.72) / 0.28 * Math.PI) * 0.6 : 0.04 * Math.sin(G.t * 0.04 + s); F.maskD(p, p.x + (p.face || 1) * h * 0.02, p.y - h * 0.88 + tl * h * 0.05, tl * (p.face || 1), 1); };
    const maskFall = F.maskFall = (p, i) => { const x0 = p.x, y0 = p.y, h = HK(y0) * ((p.pet && p.pet.k) || p.ratio || 1), dx = (i % 2 ? 1 : -1) * h * 0.4, n = S.pet(p.pet ? p.pet.type : p.type, x0 + dx, y0 + 4, 0.01, { face: p.face }); n._mk = MK(p); const src = { x: x0, y: y0, face: p.face, pet: p.pet, ratio: p.ratio, _mk: n._mk }; let t = -i * 4, a = 1; n.qsdraw = () => { const q = Math.max(0, Math.min(1, t / 20)); F.maskD(src, x0 + dx * q, y0 + 4 - h * 0.88 * (1 - q * q) - h * 0.08, q * (i % 2 ? 1.9 : -1.7), a); }; const f = S.every(() => { t++; if (t > 200 && (a -= 0.03) <= 0) { S.off(f); S.drop(n); } }); };

    /* ---------- 一批人從哪裡來 ---------- */
    const huts = () => (F.hut || []).filter(h => alive(h.e)), capN = D.capN || '山賊小頭目';
    const kinds = (n, o) => { const L = []; for (let i = 0; i < (o.cap || 0); i++) L.push(['cap', D.capT || D.mob[0]]); for (let i = 0; i < (o.sh || 0); i++) L.push(['sh', D.sh || 'doma_shield_soldier']); if (D.arc) for (let i = 0; i < (o.arc || 0); i++) L.push(['arc', D.arc]); while (L.length < n) L.push(['', D.mob[(F.mn = (F.mn || 0) + 1) % D.mob.length]]); return L.slice(0, n); };
    const born = (k, t, x, y) => { const e = k === 'cap' ? foe(t, x, y, { elite: capN, k: D.capK || 5, a: 1.2 }) : foe(t, x, y); if (!e) return null; if (k === 'cap') { e._afi = 1; if (!D.noCmd) { e._af = ['command']; G.FOES && G.FOES.AF && G.FOES.AF.push(e); } F.caps.push(e); } return e; };
    /* 院子裡列隊的位置：開口裡面，盾牌一排，弓手在後 */
    const line = (k, i) => { const p = F.P.find(q => q.hp <= 0 || q.stay) || gate, y0 = Math.max(690, Math.min(1130, p.yc)), y = Math.max(660, Math.min(1160, y0 + (k === 'arc' ? (i - 1) * 90 : ((i % 5) - 2) * 46))); return [LX(y) + (k === 'arc' ? 420 : k === 'cap' ? 330 : 190 + Math.floor(i / 5) * 70), y]; };
    function spawn(g) { const o = g.o || {}; if (g.from === 'yard' && F.early) { const c = Math.min(F.early, Math.max(0, g.n - (o.sh || 0) - (o.cap || 0) - (o.arc || 0))); F.early -= c; g.n -= c; } const K = kinds(g.n, o), wait = fast() ? 8 : 120; let from = g.from; if (from === 'shack' && !huts().length) from = 'right'; let ln = 0;
      K.forEach(([k, t], i) => { let e = null; const j = i - (g.n - 1) / 2, R = Math.random;
        if (from === 'gate' || from === 'yard') { const L = F.pets.a.length && from === 'gate' ? F.pets.a : F.pets.b.length && from === 'yard' ? F.pets.b : F.pets.c, ix = k ? -1 : 0, p = ix >= 0 && L.length ? L.shift() : null; let x, y, a = 1;
          if (p) { x = p.x; y = p.y; t = p.pet.type; S.drop(p); if (D.mask) maskFall(p, i); } else { const h = huts()[i % Math.max(1, huts().length)] || { x: 2060, y: 1090 }; x = h.x + (R() - 0.5) * 60; y = Math.max(660, Math.min(1165, h.y + 26 + R() * 26)); a = 0.02; }
          e = born(k, t, x, y); if (!e) return; e.alpha = a;
          if (from === 'gate') { const yy = gate.yc - 44 + (i % 3) * 44; if (sideOf(F, e) >= 0 && sideOf(F, H) <= 0) enter(e, [[LX(yy) + 120, yy], [LX(yy) - 120 - (i % 3) * 30, yy]], wait >> 1, 2.7); if (o.ram) e.role = 'ram'; }
          else { const q = line(k, ln++); enter(e, [q], 0, 2.7); e.role = 'hold'; e.hx = q[0]; e.hy = q[1]; e.hu = F.t + 900; } }
        else if (from === 'shack') { const h = huts()[i % huts().length]; e = born(k, t, h.x + (R() - 0.5) * 50, Math.max(660, Math.min(1165, h.y + 24))); if (!e) return; e.alpha = 0.02; enter(e, [[h.x - 60 + j * 26, Math.max(670, Math.min(1160, h.y + 60 + R() * 40))]], wait, 2.2); }
        else if (from === 'right') { const y = 740 + ((i * 97 + g.w * 41) % 380); e = born(k, t, 3060 + i * 34, y); if (!e) return; enter(e, [[2930 - (i % 3) * 40, y]], wait, 2.7); if (D.fire && !F.fired) e.fire = 1; if (F.fired && i % 2 === 0 && !k) quench(e); }
        else if (from === 'sea') { const b = F.boat || { x: 1040, y: 560 }; e = born(k, t, b.x + j * 22, b.y + 10); if (!e) return; e.alpha = 0.02; enter(e, [[b.x + j * 60, 668 + R() * 50]], wait, 2.4); if (o.base) e.role = 'base'; }
        else { const bs = from === 'base', x = bs ? 130 + i * 46 : F.dx + j * 74; e = born(k, t, x, 1290 + R() * 90 + (k === 'arc' ? 60 : 0)); if (!e) return; enter(e, [[x, k === 'arc' ? 1110 : 990 + R() * 90]], wait, 2.6); if (bs) e.role = 'base'; }
      }); }
    /* 列隊等著的人：我方有人進到寨子裡、靠近了，馬上動手，不會呆站著；人數從第三波扣掉 */
    const near9 = () => { if (!FIGHT()) return; const A = [H].concat((G.PARTY && G.PARTY.list) || [], F.sol.filter(s => !s.off)).filter(o => sideOf(F, o) > 0); if (!A.length) return; if (!F.alm) alarm();   /* 只看有沒有人進到裡面，不看門破了沒 */
      for (const g of ['a', 'b', 'c']) for (const p of F.pets[g].slice()) if (A.some(o => Math.hypot(o.x - p.x, (o.y - p.y) * 1.3) < 340)) { F.pets[g].splice(F.pets[g].indexOf(p), 1); S.drop(p); if (D.mask) maskFall(p, 1); const e = foe(p.pet.type, p.x, p.y); if (e) { e.wv = 3; F.early = (F.early || 0) + 1; } }
      /* 主角走到頭目面前：前四波還沒來齊，他就喊人（下一波馬上來）；第四波來了一陣子以後，他自己動手 */
      if (F.boss0 && F.ph === 'in' && !G.DLG.active() && Math.hypot(H.x - F.boss0.x, (H.y - F.boss0.y) * 1.3) < 230) { if (F.w >= 4) { if (!F.q.length && F.t - F.wt > 600) bossGo(); return; } if (F.shw !== F.w && !F.q.length && !F.due) { F.shw = F.w; fbub(F.boss0, D.boss.sh || '上！都給我上！', 200); begin(F.w + 1); } } };
    /* 去救火：站在火旁邊忙一陣子 */
    const quench = e => { const f = F.fired; if (!f || e.role === 'fire') return; e.role = 'fire'; e.hx = f.x + (Math.random() - 0.5) * 170; e.hy = Math.max(680, Math.min(1150, f.y + 40 + Math.random() * 50)); e.hu = F.t + 1300 + Math.random() * 300; };
    /* 小隊長倒下：他帶的人嚇跑 */
    const flee = F.flee = (c, n) => { const L = F.foes.filter(e => alive(e) && e !== F.boss && !e.elite && e.wv === c.wv).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y)).slice(0, n); L.forEach((e, i) => { const r = sideOf(F, e) >= 0, p = S.pet(e.type, e.x, e.y, e.ratio, { face: r ? 1 : -1 }); e.st = 'dead'; e.hp = 0; e.alpha = 0; e.t = 999; p.st = 'walk'; F.n9.run++; const x0 = p.x, y1 = p.y > 1000 ? 1290 : p.y; if (D.fade) { p.st = 'idle'; let q = 1; const f = S.every(() => { q -= 1 / 80; p.a = Math.max(0, q); if (q <= 0) { S.off(f); S.drop(p); } }); } else S.go(p, r ? 3100 : Math.max(-80, x0 - 700), y1, () => S.drop(p), 3.6); if (i === 0) fbub(p, D.fleeT || '小頭目倒了！快跑！', 170); }); G.E = G.E.filter(e => !(e.cmp && e.alpha === 0 && e.st === 'dead')); return L.length; };

    /* ---------- 佈置 ---------- */
    put('a', D.pa || [[1650, 800], [1700, 920], [1640, 1010], [1790, 850], [1760, 1000], [1850, 910]]); put('b', D.pb || [[2050, 960], [2170, 790], [2250, 1010], [2140, 1100]]); put('c', D.pc || [[2330, 1050], [2430, 1130], [2430, 800], [2450, 960]]);
    F.boss0 = S.pet(D.boss.t, D.boss.x || 2560, D.boss.y || 880, (kOf ? kOf(D.boss.t) : 1) * 1.15, { face: -1 });
    F.flag = D.flag && prop(D.flag[0], D.flag[1] || 2690, D.flag[2] || 800);
    /* 開打前：有人走來走去、有人站著聊天 */
    const all0 = [].concat(F.pets.a, F.pets.b, F.pets.c); all0.forEach((p, i) => { if (i % 2) return; const x0 = p.x, y0 = p.y, go = () => { if (F.alm || !S.z.props.includes(p)) return; const x = Math.max(1640, x0 + (Math.random() - 0.5) * 260), y = Math.max(680, Math.min(1150, y0 + (Math.random() - 0.5) * 130)); p.st = 'walk'; S.go(p, x, y, () => { if (F.alm) return; p.st = 'idle'; S.later(70 + Math.random() * 160, go); }, 1.1); }; S.later(30 + i * 22, go); });
    (D.idle || []).forEach(([i, t], j) => S.later(150 + j * 260, () => { if (!F.alm && all0[i] && S.z.props.includes(all0[i])) fbub(all0[i], t, 200); }));
    const alarm = () => { if (F.alm) return; F.alm = F.t || 1; if (F.gongOn) { SC.shake = Math.max(SC.shake || 0, 4); G.AU && G.AU.sfx && G.AU.sfx('hit'); } const c = F.pets.a[0] || all0[0]; if (c) fbub(c, F.cry || (D.owl ? '' : '有人打過來了！拿武器！') || '……！', 200);
      F.pets.a.forEach((p, i) => { p.st = 'walk'; const y = gate.yc - 60 + (i % 4) * 40; S.go(p, LX(y) + 130 + Math.floor(i / 4) * 60, y, () => { p.st = 'idle'; p.face = -1; }, 2.8); }); F.pets.b.concat(F.pets.c).forEach((p, i) => { const q = line('', i); p.st = 'walk'; S.go(p, q[0] + 60, q[1], () => { p.st = 'idle'; p.face = -1; }, 2.6); }); };
    /* 本陣：飯鍋的棚子、火盆、一面旗（被打倒就要扶起來，倒下的士兵才回得來） */
    S.prop('a/tk/war/def_ricepile_A.webp', 130, 760, { wk: 2.2, base: 1 }); F.fires = [[330, 730], [330, 1040], [1330, 730], [1330, 1030]]; F.yf = D.owl ? [] : [[1760, 720], [2240, 720], [1700, 1110], [2560, 1010]];
    /* 士兵、旗、車的耐久用「挨幾下」算；第一個敵人出來後，照他真正的攻擊對一次 */
    const HU = () => Math.max(20, G.KASSEN.hcap()) * (F.hs || 1);
    F.fit9 = a => { if (F.hs || !(a > 0)) return; const k = Math.max(0.2, Math.min(1.2, a / HU())); F.hs = k; for (const o of F.sol.concat([fl9, F.ram].filter(Boolean))) { o.hp *= k; o.hpMax *= k; } };
    const fl9 = F.fl = { lure: 1, _cu: 1, wo: 1, x: BASE[0] + 60, y: BASE[1], hp: 1, hpMax: 1, onHit(a) { if (fl9.hp <= 0) return; fl9.hp -= Math.max(1, a || 1); fl9.fl = 8; if (fl9.hp <= 0) { fl9.hp = 0; fl9.dn = F.t; boom(fl9.x, fl9.y, 1.4); bark('flag'); S.pt('flag', fl9.x, fl9.y + 14, '本陣的旗', up9, { obj: null, free: 1 }); } } }; fl9.hp = fl9.hpMax = HU() * 26;
    const up9 = () => { S.rm('flag'); fl9.hp = fl9.hpMax * 0.7; fl9.dn = 0; elx('drop_dust', fl9.x, fl9.y, 24); G.AU && G.AU.sfx && G.AU.sfx('hit'); };
    /* 士兵十二個：會被打，倒下就退到本陣休息，15 秒後再上 */
    const recruit = (u, x, y, o) => { const s = G.MALLY.spawn(Object.assign({ u, x, y, lv: lvC(), atkK: 0.42, hpK: 1, name: '士兵', leash: G.HERO_H * 6, rg: /yumi|bow|gun|archer/.test(u), face: 1, cl: D.menCl || null }, o || {})); if (!s) return null; s.lure = 1; s._cu = 1; s.noTick = 1; s.hp = s.hpMax = HU() * (s.name === '士兵' ? /bushi$/.test(u) && u !== 'yaribushi' ? 9 : 7 : 16); s.onHit = a => { if (!s.off && s.st !== 'dead') G.MALLY.hurt(s, Math.max(1, a * (0.85 + Math.random() * 0.3))); }; s.onDown = q => { q.hp = 1; q.off = 1; q.kn = 50; q.rt = 0; q.tg = null; q.air = null; F.n9.down++; }; F.sol.push(s); return s; };
    (D.men ? D.men() : MEN).forEach((u, i) => recruit(u, 560 + HM[i][0], 880 + HM[i][1]));
    for (const [k, u, n, x, y, p] of D.lead()) { if (p && p.cl) { const m = recruit(u, x, y, { atkK: 0.7, name: n, cl: p.cl }); F.L[k] = { n: null, ma: m, q: [] }; S.here(n); } else { F.L[k] = S.who(u, n, x, y, Object.assign({ face: 1 }, p || {})); S.act(F.L[k], q => { q.armed = 1; }); } }
    F.n0 = F.sol.length;
    /* 救出來的人跑出去叫人：從左邊跑進來 */
    F.join = (u, x, y) => { const s = recruit(u, x, y); if (s) s.back = 1; return s; };
    F.help = n => { for (let i = 0; i < n; i++) { const L = D.men ? D.men() : MEN, u = L[(i * 5) % L.length]; recruit(u, -40 - i * 40, 860 + (i % 3) * 60); } };
    H.x = 660; H.y = 905; H.face = 1; SC.snapCam && SC.snapCam();

    /* ---------- 共用的東西 ---------- */
    /* 警鑼（或瞭望桅）：打壞以後，後面每一波都晚 15 秒來 */
    F.alarm = (id, n, n2, x, y, hits, o) => { F.gongOn = 1; F.cry = o.cry; brk(id, n, n2, x, y, hits, () => { F.gongOn = 0; F.slow = 1; o.off && o.off(); }, { bh: o.bh }); };
    /* 棚屋：打壞以後，最後一波就不會從這裡出來 */
    F.huts = L => { F.hut = L.map(([x, y], i) => { const h = { x, y }; h.e = brk('hut' + i, D.hutN || 'ban_shack', D.hutB || 'ban_shack_broken', x, y, 8, null, { bh: 2.2 }); return h; }); };
    /* 滾木架：走近會滾下來；先打壞就沒事 */
    F.logs = (x, y) => { let on = 1; brk('logs', 'logtrap', 'logtrap_done', x, y, 4, () => { on = 0; }, { bh: 1.8 }); F.logGo = () => { if (!on || F.ph === 'go' || H.x > x - 60 || H.x < x - 520 || Math.abs(H.y - y) > 210) return; on = 0; const e = F.O.logs; if (e) { e.fin9 = 1; e.st = 'dead'; G.E = G.E.filter(q => q !== e); } const g = F.foes.filter(alive)[0]; if (g) fbub(g, '放木頭！砸下去！', 160); sbub(capt(), '滾木！靠邊！', 170); const ly = H.y;
        S.fx('x2_boss', 'fx_warn_line', { x: x - 330, y: ly, size: 660, by: 'w', tpf: 6, loop: 12, layer: 'g', a: 0.8 }); S.later(66, () => { F.im.logs = swap(F.im.logs, 'logtrap_done'); SC.shake = 8; for (let i = 0; i < 3; i++) roll(x - 30 + i * 44, ly + (i - 1) * 24, i * 9); }); }; };
    /* 滾下來的一根木頭（用滾木架圖上那一根） */
    function roll(x, y, wait) { const n = S.prop(IMG9('logtrap_done'), x, y, { wk: 0.01, a: 0 }), k = n.qsimg; delete n.qsimg; let t = -wait, hitH = 0; const hs = new Set(); n.a = 1; n.qsdraw = () => { const im = G.IMG[k]; if (!im || t < 0) return; const w = HK(n.y) * 1.4, sx = im.width * 0.2, sy = im.height * 0.7, sw = im.width * 0.6, sh = im.height * 0.29, h = w * sh / sw; ctx.save(); ctx.globalAlpha = n.a; ctx.translate(n.x, n.y - h / 2 - Math.abs(Math.sin(t * 0.22)) * 9); ctx.rotate(Math.sin(t * 0.22) * 0.06); ctx.drawImage(im, sx, sy, sw, sh, -w / 2, -h / 2, w, h); ctx.restore(); };
      const f = S.every(() => { if (++t < 0) return; n.x -= 7.5; if (t % 8 === 0) elx('drop_dust', n.x + 20, n.y, 20); if (!hitH && Math.abs(n.x - H.x) < 40 && Math.abs(n.y - H.y) < 34 && !(H.inv > 0)) { hitH = 1; G.hurtHero(Math.round(H.hpMax * 0.12), n.x); SC.shake = 6; } for (const s of F.sol) if (!s.off && !hs.has(s) && Math.abs(n.x - s.x) < 36 && Math.abs(n.y - s.y) < 30) { hs.add(s); G.MALLY.hurt(s, s.hpMax * 0.35); } if (t > 78) { n.a -= 0.05; if (n.a <= 0) { S.off(f); S.drop(n); } } }); }
    /* 關著人的東西：走近打開，人走出來說話，然後往外面走 */
    F.jail = (id, n, n2, x, y, label, folks, L) => { const im = prop(n, x, y); F.jl = F.jl || []; const J = { id, x, y, open(q) { if (J.ok) return; J.ok = 1; F.saved = (F.saved || 0) + 1; S.rm(id); swap(im, n2); SC.shake = 3; elx('drop_dust', x, y, 24); const hs = folks.map(([u, nm, dx, dy, p]) => { const h = S.who(u, nm, x + dx, y + dy, p); S.act(h, q => { q.x = x + dx; q.y = y + dy; q.armed = 1; }); return h; }); if (!q && J.on) J.on(hs); return hs; }, L }; F.jl.push(J);
      F.jailOn = () => { for (const q of F.jl) if (!q.ok && !S.has(q.id)) S.pt(q.id, q.x, q.y + 12, q.lab, () => { const hs = q.open(); S.say(q.L(F), () => { for (const h of hs) S.walk(h, 320, 860 + Math.random() * 60, () => { S.gone(h); }, 3); }); }, { obj: null, free: 1 }); }; J.lab = label; return J; };
    if (D.build) D.build(F, { put, prop, brk, hit, swap, foe, boom, sbub, S });

    /* ---------- 進攻 ---------- */
    /* 牆上往下丟石頭（第 4 章）：地上先出現紅圈，石頭才掉下來 */
    function rocks() { let cd = 150; S.every(() => { if (F.ph !== 'go' || gate.hp <= 0 || H.x < WX - 420 || --cd > 0) return; cd = (130 + Math.random() * 60) * (fast() ? 1 : 1.5); const L = [H, H].concat(F.sol.filter(q => !q.off && q.x > WX - 420)), o = L[Math.floor(Math.random() * L.length)], y = Math.max(720, Math.min(1010, o.y)), x = Math.min(LX(y) - 74, Math.max(LX(y) - 260, o.x));
        S.fx('x2_boss', 'fx_warn_circle', { x, y, size: HK(y) * 1.1, by: 'w', sy: 0.45, tpf: 6, loop: 9, layer: 'g', a: 0.95 });
        S.later(48, () => { const n = S.prop('a/p/objs/obj_mossy_boulder.webp', x, y, { a: 1 }), k = n.qsimg; delete n.qsimg; let t = 0; n.qsdraw = () => { const im = G.IMG[k]; if (!im) return; const w = HK(n.y) * 0.62, h = w * im.height / im.width, z = t < 16 ? (1 - (t / 16) * (t / 16)) * 330 : 0; ctx.save(); ctx.globalAlpha *= Math.max(0, n.a); ctx.drawImage(im, n.x - w / 2, n.y - h - z, w, h); ctx.restore(); };
          const f = S.every(() => { if (++t === 16) { elx('drop_dust', x, y, 28); SC.shake = Math.max(SC.shake || 0, 5); if (Math.hypot(H.x - x, (H.y - y) * 1.6) < 46 && !(H.inv > 0)) G.hurtHero(Math.round(H.hpMax * 0.07), x); for (const q of F.sol) if (!q.off && Math.hypot(q.x - x, (q.y - y) * 1.6) < 46) G.MALLY.hurt(q, q.hpMax * 0.3); } if (t > 50 && (n.a -= 0.04) <= 0) { S.off(f); S.drop(n); } }); }); }); }
    /* 門從裡面打開（第一波衝出來）；人都出來就關上。主角趁這時候跑進去，門就關不上了 */
    const gOpen = stay => { if (gate.hp <= 0) return; gate.open = 1; if (stay) gate.stay = 1; if (gate.poly) free(gate); if (F.wo && F.wo.p9 === gate) { if (stay) dropO(); else F.wo.delay = 9; } if (F.wx && F.wx.p9 === gate) dropX(); gate.jit = 6; elx('drop_dust', LX(gate.yc), gate.yc, 26); };
    const gStep = () => { if (!gate.open || gate.stay) return; const inG = o => pAt(F, o.y) === gate && Math.abs(o.x - LX(o.y)) < 120; if (sideOf(F, H) > 0) { gOpen(1); return F.ph === 'go' && entered(); }   /* 主角一跑進去，裡面的人馬上知道，門也關不上了 */
      if (F.q.some(g => g.from === 'gate') || F.t - (F.gT || 0) < 240 || F.foes.some(e => alive(e) && e._ent && e.wv === 1) && F.t - F.gT < 900) return;
      for (const o of [H].concat(F.foes.filter(alive), F.sol, (G.PARTY && G.PARTY.list) || [])) if (inG(o)) { o.x = LX(o.y) - gate.hl - 24; o._cs = 0; o._cp = null; } for (const e of F.foes) if (alive(e) && e.wv === 1) e._ent = null; gate.open = 0; block(gate); gate.jit = 10; elx('drop_dust', LX(gate.yc), gate.yc, 26); G.AU && G.AU.sfx && G.AU.sfx('hit'); };
    const begin = n => { F.w = n; F.due = 0; F.wt = F.t; const N = F.night, W = (D.wv || WVS)[N ? 1 : 0][n - 1], pre = !N && W.some(g => /down|base|sea/.test(g[0])) ? 110 : 0; F.dx = Math.max(720, Math.min(sideOf(F, H) > 0 ? LX(1100) - 260 : 1180, (sideOf(F, H) > 0 ? 1100 : H.x + 60)));
      W.forEach(([from, k, o], i) => { const at = F.t + i * 300 + (/down|base|sea/.test(from) ? pre : 0); F.q.push({ from, n: k + (D.plus && i === 2 ? D.plus(F) : 0), o, w: n, at }); F.wt = Math.max(F.wt, at); if (!N && /down|base/.test(from)) dust(from === 'base' ? 130 : F.dx - 200, from === 'base' ? 460 : F.dx + 200, at - 110 > F.t ? at - 110 - F.t : 1); });
      if (n === 1) { alarm(); if (gate.hp > 0) { gOpen(); F.gT = F.t; } } if (n === 2 && D.inside && D.inside() && gate.hp > 0) S.later(240, () => D.insideGo(F, () => { gOpen(1); if (F.ph === 'go') entered(); })); bark('w' + n); if (D.onWave) D.onWave(F, n); };
    /* 白天：遠遠先看到揚起的塵土 */
    const dust = (x0, x1, wait) => { let t = -wait; const f = S.every(() => { if (++t < 0) return; if (t > 170) return S.off(f); if (t % 9 === 0) { const x = x0 + Math.random() * (x1 - x0); elx('drop_dust', x, 1168, 34); if (t % 27 === 0) S.smoke(x, 1176, 1.5); } }); };
    /* 下一波什麼時候來：剩五個以下、或最後一批來了 40 秒；門剩六成、門破了、進到院子會提早 */
    const flow = () => { if (F.due) { if (F.t >= F.due) begin(F.w + 1); return; } if (F.q.length || F.w >= 5 || !FIGHT()) return; const left = live(), done = left <= 5 || F.t - F.wt > LATE, W = F.w, ok = open(), gh = F.wo && F.wo.p9 === gate ? F.wo.hp / F.wo.hpMax : gate.hp <= 0 || gate.stay ? 0 : 1; let go = false;
      if (W === 0) go = F.night ? (gh < 0.995 || ok || F.t - F.t0 > 1500) && (F.woke = F.woke || F.t) && F.t - F.woke > 150 : F.t - F.t0 > 200 || H.x > 860;
      else if (W === 1) go = done || (gh <= 0.6 && F.t - F.wt > 420);
      else if (W === 2) go = ok && (done || F.t - F.wt > 600);
      else if (W === 3) go = done || (sideOf(F, H) > 0 && H.x > LX(H.y) + 420 && F.t - F.wt > 900);
      else if (W === 4) { if (!done) return; if (F.slow && !F.sl5) F.sl5 = F.t + REST; if (!F.sl5 || F.t >= F.sl5) bossGo(); return; }
      if (go) { if (F.slow && W > 0) F.due = F.t + REST; else begin(W + 1); } };
    function entered() { if (F.ph !== 'go') return; F.ph = 'in'; F.t1 = F.t; if (gate.hp <= 0 || gate.stay || F.hole) { if (F.wo && F.wo.p9 !== gate) dropO(); } bark(F.hole && F.hole.k !== 'g' ? 'side' : 'in'); alarm(); F.jailOn && F.jailOn(); if (D.fire && !F.fired) fire9(); if (D.onIn) D.onIn(F); }
    F.entered = entered;
    /* 可以放火（或弄熄、放倒）的東西 */
    const fire9 = () => { const f = D.fire; S.pt('gr', f.x, f.y + 16, f.label, () => { S.rm('gr'); const done = () => { F.fired = { x: f.x, y: f.y }; for (const e of F.foes) if (alive(e) && e.fire && !e.elite && Math.random() < 0.6) quench(e); const c = F.foes.filter(alive)[0]; if (c && f.line) fbub(c, f.line, 220); f.on && f.on(F); }; if (f.go) return f.go(F, done); elx('fire_burst', f.x, f.y - 40, 60); S.later(20, () => elx('fire_burst', f.x + 26, f.y - 60, 60)); S.later(50, () => { F.gr = swap(F.gr, f.n2); SC.shake = 6; F.lit.push({ x: f.x, y: f.y, r: 330 }); done(); }); }, { obj: null, free: 1 }); };

    /* ---------- 頭目、收場 ---------- */
    function bossGo() { F.ph = 'wait'; D.preBoss && D.preBoss(F, put); H.act = null; H.inv = Math.max(H.inv || 0, 60); S.cam(F.boss0.x - 90, F.boss0.y - 40); S.say(D.boss.L(F), () => { S.cam(); const p = F.boss0; S.drop(p); F.boss0 = null; if (D.mask) maskFall(p, 0); for (let n = F.w + 1; n < 5; n++) begin(n); begin(5); F.boss = foe(D.boss.t, p.x, p.y, { elite: D.boss.n, k: (D.boss.k || 6) * 1.5, a: D.boss.a, lv: 1 }); if (F.boss) { F.boss.boss9 = 1; F.boss.ratio = Math.max(F.boss.ratio, (F.boss.r0 || 1) * 1.15); } for (const g of ['a', 'b', 'c']) for (const q of F.pets[g].splice(0)) { S.drop(q); if (D.mask) maskFall(q, 1); foe(q.pet.type, q.x, q.y); } G.UI.banner(D.boss.n, D.boss.sub || ''); F.ph = 'boss'; D.onBoss && D.onBoss(F); }); }
    function win() { F.ph = 'end'; F.goal = ''; F.q = []; H.inv = Math.max(H.inv || 0, 400); S.rm('flag'); const run = p => { p.st = 'walk'; S.off2(p, 1, null, 4); };
      for (const e of F.foes) if (alive(e)) { const p = S.pet(e.type, e.x, e.y, e.ratio, { face: 1 }); e.st = 'dead'; e.hp = 0; e.alpha = 0; e.t = 999; run(p); } G.E = G.E.filter(e => !(e.cmp && e.alpha === 0)); for (const g of ['a', 'b', 'c']) F.pets[g].splice(0).forEach(run); for (const k in F.O) { const o = F.O[k]; if (o && o.st !== 'dead') { o.st = 'gone'; G.E = G.E.filter(e => e !== o); } }
      for (const m of S.z.marks.slice()) S.rm(m.zid); for (const s of F.sol) if (s.off) { s.off = 0; s.hp = s.hpMax * 0.5; }
      S.later(50, () => { if (F.flag && !F.flagD) { boom(F.flag.x, F.flag.y, 2); F.flag = swap(F.flag, D.flag[0] + '_down', { wk: WK[D.flag[0] + '_down'] }); F.flagD = 1; } S.later(46, () => { const rest = []; for (const q of F.jl || []) if (!q.ok) { q.open(1); if (!q.mute) rest.push(q.L(F)); } if (D.rest) rest.push(D.rest(F)); S.say([D.boss.end ? D.boss.end(F) : []].concat(rest, D.win ? D.win(F) : []), () => { const first = !V.won; V.won = 1; V.back = 0; V.br = {}; V.n = (V.n || 0) + 1; V.t = Date.now(); (V.way || (V.way = {}))[F.way] = 1; V.told = first ? 0 : V.told; V.home = 1; mark();
        if (D.fin) D.fin(F); V.lw = F.way; gift(first); S.later(30, () => G.HUB.travel(0, '', [], D.road)); }); }); }); }
    /* 白天多三成經驗，晚上多三成錢和素材（再打一次時，另外有基本的一份） */
    const gift = first => { const R = G.RPG, lv = lvC(), w = D.reward || {}, g = first ? w.gold || 0 : Math.round((30 + lv * 8) * 6), x = first ? w.exp || 0 : Math.round(lv * 60); let G9 = first ? 0 : g, X9 = first ? 0 : x; if (F.night) { G9 += Math.round(g * 0.3); const m = Object.keys(R.d().mats || {}).filter(k => R.MATS && R.MATS[k] && R.d().mats[k] > 0); if (m.length) { const k = m[Math.floor(Math.random() * m.length)]; R.d().mats[k] += 3; } } else X9 += Math.round(x * 0.3); if (G9) R.d().gold += G9; if (X9 && R.gainExp) R.gainExp(X9); };

    /* ---------- 每格 ---------- */
    S.every(() => { F.t++; if (CP.on !== F) return;
      for (const o of [H].concat((G.PARTY && G.PARTY.list) || [], F.sol)) clamp(F, o); for (const e of F.foes) if (alive(e) && !e._ent) clamp(F, e);
      for (const k in F.O) { const e = F.O[k]; if (e && e.st === 'dead' && !e.fin9) { e.fin9 = 1; G.E = G.E.filter(q => q !== e); e.on9 && e.on9(e); } }
      wallNear(); for (const w of [F.wo, F.wx]) if (w && w.st !== 'dead' && w.flash > 5) w.p9.jit = 6;
      /* 牆還沒破：隔著牆的鑼、滾木架打不到，夥伴也不會隔著牆去打 */
      if (F.t % 6 === 0) { const a = sideOf(F, H); for (const k in F.O) { const e = F.O[k]; if (e.p9 || e.st === 'dead') continue; const b = sideOf(F, e); e.delay = !open() && a && b && a !== b ? 9 : 0; } if (F.wo && F.wo.p9.open) F.wo.delay = 9; else if (F.wo) F.wo.delay = 0; }
      if (F.q.length && FIGHT()) { const n = live(); for (let i = 0; i < F.q.length; i++) { const g = F.q[i]; if (F.t >= g.at && (n === 0 || n + g.n <= CAPN)) { F.q.splice(i, 1); spawn(g); if (!F.q.length) F.wt = F.t; break; } } }
      for (const c of F.caps) if (!alive(c) && !c._fl9) { c._fl9 = 1; if (!D.noFlee && FIGHT()) { flee(c, D.fleeAll ? 99 : 4 + Math.floor(Math.random() * 3)); } }
      if (F.t % 12 === 0) { F.foes = F.foes.filter(e => e.st !== 'dead' || e.alpha > 0); men(); lead(); party(); near9(); flow(); if (F.ph === 'go' || F.ph === 'in' || F.ph === 'boss') gol(); } leadStep(); if (F.t % 6 === 0) gStep(); ramStep(); rest9(); if (F.logGo && F.t % 10 === 0) F.logGo(); if (D.step) D.step(F);
      if (F.ph === 'boss' && F.boss && !alive(F.boss)) { if (D.last && !F.lastOK) { F.ph = 'last'; F.q = []; D.last(F, () => { F.lastOK = 1; win(); }); } else win(); } });
    /* 目標：現在要做的事＋第幾波 */
    const gol = () => { const w = F.w ? '　第 ' + F.w + '／5 波' : ''; F.goal = (fl9.hp <= 0 ? '把本陣的旗扶起來' : F.ph === 'go' ? D.gateGoal || '打破寨門' : F.ph === 'in' ? D.inGoal || '打退他們' : '打倒' + D.boss.n) + w; };
    /* 主角離夥伴太遠、隔著牆：夥伴跟上來 */
    function party() { for (const p of (G.PARTY && G.PARTY.list) || []) { if (!p || p.hp <= 0) continue; const a = sideOf(F, p), b = sideOf(F, H); p._cw = a && b && a !== b && toGap(F, p, H.x) === 0 || (a && b && a !== b && Math.hypot(p.x - H.x, p.y - H.y) > 320) ? (p._cw || 0) + 1 : 0; if (p._cw > 8) { p.x = H.x - H.face * 50; p.y = H.y + 8; p._cs = 0; p._cp = null; p._cw = 0; } } }
    /* 士兵站哪：門破以前圍著撞門車，進去以後跟著主角；倒下的退回本陣 */
    function men() { if (F.ph === 'talk') return; const out = F.ph === 'go' || F.ph === 'wait' && !F.t1; let cx, cy; if (out) { if (F.ram) { cx = Math.min(F.ram.x + 40, GX - 190); cy = 866; } else { cx = GX - 190; cy = 870; } } else { const f = F.ph === 'boss' ? 1 : H.face; cx = sideOf(F, H) > 0 ? Math.max(LX(H.y) + 170, H.x - f * 10) : H.x - f * 30; cy = H.y; }
      F.sol.forEach((s, j) => { if (s.off) { const q = SPOT[j % SPOT.length]; s.hx = q[0]; s.hy = q[1]; return; } const i = j % HM.length; s.hx = Math.max(60, Math.min(2940, cx + HM[i][0])); s.hy = Math.max(655, Math.min(1160, cy + HM[i][1])); s.leash = G.HERO_H * (out ? 5 : 6.5); }); }
    /* 倒下的人：跪一下、跑回本陣、休息 15 秒；旗倒著的時候不回來 */
    function rest9() { for (const s of F.sol) if (s.off && !(s.kn > 0) && Math.hypot(s.x - s.hx, s.y - s.hy) < 40) { s.rt = (s.rt || 0) + 1; if (s.rt >= REST && fl9.hp > 0 && F.ph !== 'end') { s.off = 0; s.rt = 0; s.hp = s.hpMax; s.st = 'idle'; elx('holy_glint', s.x, s.y - HK(s.y) * 0.5, 30); } } if (fl9.fl > 0) fl9.fl--;
      /* 退到本陣的飯鍋旁邊、附近沒有敵人：主角和夥伴喘口氣，每秒回 4% */
      if (F.t % 30 === 0 && FIGHT() && H.hp > 0 && Math.hypot(H.x - 170, (H.y - 790) * 1.3) < 190 && !F.foes.some(e => alive(e) && Math.hypot(e.x - H.x, e.y - H.y) < 240)) { if (H.hp < H.hpMax) { H.hp = Math.min(H.hpMax, H.hp + H.hpMax * 0.02); if (F.t % 60 === 0) elx('holy_glint', H.x, H.y - HK(H.y) * 0.5, 30); } for (const p of (G.PARTY && G.PARTY.list) || []) if (p.hp > 0 && p.st !== 'down' && p.hpMax) p.hp = Math.min(p.hpMax, p.hp + p.hpMax * 0.02); } }
    function lead() { let i = 0; for (const k in F.L) { const h = F.L[k], n = h.n, j = i++; if (h.ma) continue; if (!n || n._go) continue; if (F.ph === 'talk' || F.ph === 'end' || F.ph === 'wait') continue; const c = F.sol[9] || F.sol[0], tx = Math.max(420, c.hx - 60), ty = Math.max(660, Math.min(1150, c.hy + (j ? 60 : -20))), g = toGap(F, n, tx), t = g || [tx, ty]; if (g === 0) continue; n._ldT = t; } }
    /* 帶隊的人每格平順地跟（原本每 12 格重新叫他走一次，走一下停一下） */
    function leadStep() { for (const k in F.L) { const n = F.L[k].n, t = n && n._ldT; if (!t) continue; if (n._go || F.ph === 'talk' || F.ph === 'end' || F.ph === 'wait' || S.z.mv.some(m => m.n === n)) { n._ldT = null; n.march = 0; if (n.st === 'conv') n.st = 'idle'; continue; }
        const dx = t[0] - n.x, dy = t[1] - n.y, d = Math.hypot(dx, dy), go = G.AMB.gait(n, d, 6, 40, 24), v = go ? Math.min(d, 2.4 * SC.depth(n.y), Math.max(0.5, d * 0.08)) : 0; if (v) { n.x += dx / d * v; n.y += dy / d * v; }
        n.st = 'conv'; n.hold = true; n.march = 1; G.AMB.stride(n, go, v, HK(n.y)); if (!go) n.face = 1; else if (Math.abs(dx) > 6) n.face = Math.sign(dx); } }
    /* 撞門車：旁邊有敵人就停下來等；會被打壞，士兵修 15 秒 */
    const mkRam = x => { const r = F.ram = { lure: 1, _cu: 1, wo: 1, x, y: 866, cd: 60, mv: 1, k: 1, hp: 1, hpMax: 1, onHit(a) { if (r.hp <= 0) return; r.hp -= Math.max(1, a || 1); r.fl = 6; if (r.hp <= 0) { r.hp = 0; r.fix = REST; boom(r.x, r.y, 1.8); bark('ram'); } } }; r.hp = r.hpMax = HU() * 22; };
    function ramStep() { const r = F.ram; if (!r || F.ph === 'talk') return; if (r.fl > 0) r.fl--; if (gate.hp <= 0 || gate.stay || F.ph !== 'go') { r.mv = 0; if (F.ph !== 'go' && (r.a = (r.a === undefined ? 1 : r.a) - 0.004) <= 0) F.ram = null; return; } r.mv = 0; if (r.hp <= 0) { if (--r.fix <= 0) { r.hp = r.hpMax * 0.7; bark('ramok'); elx('drop_dust', r.x, r.y, 24); } return; }
      const tx = LX(902) - gate.hl - 96, near = F.foes.some(e => alive(e) && sideOf(F, e) < 0 && Math.hypot(e.x - r.x, (e.y - r.y) * 1.4) < 150);
      if (r.x < tx) { if (!near) { r.x += 1.3 * r.k; r.mv = 1; } } else if (!gate.open && --r.cd <= 0) { r.cd = 110 / r.k; r.hit = 16; const o = F.wo; if (o && o.st !== 'dead') { o.hp -= o.hpMax / 22; o.flash = 10; gate.jit = 14; SC.shake = Math.max(SC.shake || 0, 5); elx('drop_dust', LX(902) - gate.hl, 896, 26); G.AU && G.AU.sfx && G.AU.sfx('hit'); if (o.hp <= 0) { o.hp = 0; o.st = 'dead'; } } } if (r.hit > 0) r.hit--; }

    /* ---------- 亮著的地方：火盆、火把、著火的糧倉（晚上弓兵只射得到亮處的人） ---------- */
    CP.see = (s, e) => { if (!F.night || D.owl) return true; if (Math.hypot(e.x - s.x, e.y - s.y) < HK(s.y) * 2 || e.tor) return true; for (const q of F.lamp || []) if (Math.hypot(e.x - q.x, (e.y - q.y) * 1.4) < q.r * 0.9) return true; return false; };
    const lamps = () => { if (!F.night) return []; const L = F.fires.concat(F.yf).map(([x, y]) => ({ x, y, h: 0.75, r: 190, c: '255,170,90', a: 0.5 })).concat(F.lit.map(q => ({ x: q.x, y: q.y, h: 0.8, r: q.r, c: '255,130,55', a: 0.4 }))); for (const e of F.foes) if (e.tor && alive(e) && !(e.delay > 0)) L.push({ x: e.x, y: e.y, h: 0.9, r: 95, c: '255,170,90', a: 0.2, e }); return (F.lamp = L); };
    /* 火把的火：畫在夜色上面，才亮；出手時手放下來，先不畫 */
    const torch = () => { if (G.QSTAGE.frm) for (const e of F.foes) if (e.tor && alive(e) && !(e.delay > 0) && e.st !== 'atk' && e.st !== 'hurt') { const h = HK(e.y) * (e.ratio || 1) * (G.EDK ? G.EDK(e) : 1); G.QSTAGE.frm('fx_foeorb', 'fire', Math.floor((G.t + e.x) / 5) % 4, e.x + (e.face || 1) * h * 0.24, e.y - h * 0.98, { size: h * 0.6, by: 'w', a: e.alpha === undefined ? 1 : e.alpha }); } };
    F.lamps = lamps;

    /* ---------- 開始：寨子外面 ---------- */
    CP.down = () => { F.ph = 'end'; F.q = []; H.hp = H.hpMax; H.inv = 240; H.act = null; H.st = 'idle'; for (const e of F.foes) if (alive(e)) { e.st = 'dead'; e.hp = 0; e.t = 0; } S.later(10, () => S.say((D.lose || LOSE)(F), () => { CP.req = Object.assign({}, req, { again: 1 }); G.HUB.travel(0, '', [], D.map); })); return true; };
    const run = k => { F.way = k; const go = () => { F.night = k === 'night'; if (F.night) { S.sky({ night: 1, k: D.nk || 0.95 }); if (G.MAPFX) { G.MAPFX.lamps = lamps; G.MAPFX.over = torch; } } }, on = () => { F.ph = 'go'; F.t0 = F.t; if (!(D.noRam && D.noRam())) mkRam(500); if (D.arc && gate.hp > 0) for (let i = 0; i < 2; i++) { const e = foe(D.arc, LX(700 + i * 380) + 80, 700 + i * 380); if (e) { e.role = 'hold'; e.hx = e.x; e.hy = e.y; e.hu = 1e9; } } if (D.rocks) rocks(); if (D.onGo) D.onGo(F, { weak, gate, entered, wallHit, S }); wallHit('gate', gate, 40, entered); if (F.ph === 'go' && open()) entered(); };
      if (k === 'night') { S.fade(go); S.later(70, () => S.say([nar(D.dusk || '（等到天黑。寨子裡的火一盆一盆點起來。）')], on)); } else { go(); on(); } };
    F.choose = () => { const L = req.again || V.br.g || V.br.w ? (D.again ? D.again(F) : []) : D.out(F), P = D.plan(F); S.cam(LX(862) - 60, 870); S.ask(L.concat(D.ask ? D.ask(F) : []), [['白天進攻', P.day || [], 'day'], ['晚上進攻', P.night || [], 'night']], k => { S.cam(); run(k); }); };
    S.later(36, () => F.choose()); return F; }
  /* 帶隊的人在場上喊的話 */
  const BARK = { w1: F => (F.night ? '他們醒了！' : '門開了！圍住車子，別讓他們靠近！'), w2: F => (F.night ? '下面有火把！有人繞過來了！' : '下面有灰塵！有人繞過來了！'), w3: '前面有一排盾牌！別站著給他們射！', w4: '有人往我們的旗子去了！', in: '門開了！全部上！', side: '牆倒了！從這邊！', flag: '旗子倒了！誰去把它扶起來！', ram: '車子壞了！給我一點時間！', ramok: '修好了！推！' };
  const LOSE = () => (fell() ? [冬('退、退！大家都在嗎？……好，再來一次！')] : [孫('退！……人都在嗎？在就好。再來一次。')]);

  /* ---------- 畫：牆、撞門車 ---------- */
  /* 前後順序：牆是斜的，站在牆外（左邊）的人一律畫在那一段牆前面，牆裡（右邊）的畫在後面（03 排序前呼叫；只用腳的高低比，站在牆外上半段的人會被牆蓋住） */
  CP.sortY = L => { const F = CP.on; if (!F || SC.id !== F.D.map) return; for (const o of L) { const a = o.h ? H : o.e || o.n || o.pa || (o.oc && (o.oc.ma || o.oc.a)); if (!a || typeof a.x !== 'number') continue; const y = a.y, X = LX(y); if (Math.abs(a.x - X) > 280) continue; const p = pAt(F, y); if (!p || (p.k === 'g' && (p.hp <= 0 || p.open))) continue;
      if (a.x < X) { if (o.y < p.yc) o.y = p.yc + 0.3 + (y - p.top) / 1000; } else if (o.y > p.yc) o.y = p.yc - 0.3 - (p.bot - y) / 1000; } };
  /* 相柳的毒：身上冒綠霧、眼睛發綠（失控的沙鬼）；圖用 x2_core 煙、fx_common 核心，染綠 */
  function aura(a, ty, k, col) { const F9 = G.QSTAGE.frm, h = HK(a.y) * k, s = (a.ph || a.x) | 0, t = G.t + s * 7; if (!F9) return;
    for (let i = 0; i < 2; i++) { const q = ((t + i * 34) % 68) / 68; F9('x2_core', 'fx_smoke', 1 + Math.floor(q * 3), a.x + Math.sin(s + i * 2.4) * h * 0.2, a.y - h * (0.25 + q * 0.75), { size: h * (0.55 + q * 0.35), by: 'w', a: 0.6 * Math.sin(q * Math.PI), tint: col }); }
    F9('fx_common', 'skill_dark_core_a', Math.floor(t / 6) % 4, a.x + (a.face || 1) * h * 0.04, a.y - h * 0.9, { size: h * (0.3 + 0.05 * Math.sin(t * 0.15)), by: 'w', a: 0.95, add: 1, tint: '90,255,90' }); }
  { const oa = G.OCC.add.bind(G.OCC); G.OCC.add = function (L) { oa(L); const F = CP.on; if (!F || SC.id !== F.D.map) return;
    if (F.D.mask && F.maskOn) for (const n of [].concat(F.pets.a, F.pets.b, F.pets.c, F.boss0 && !F.boss ? [F.boss0] : [])) L.push({ y: n.y + 0.4, oc: { a: n, fn: () => F.maskOn(n) } });
    if (F.D.aura) { for (const e of F.foes) if (alive(e) && !(e.delay > 0)) L.push({ y: e.y + 0.4, oc: { a: e, fn: () => aura(e, 0, e.ratio || 1, F.D.aura) } }); for (const g of ['a', 'b', 'c']) for (const n of F.pets[g]) L.push({ y: n.y + 0.4, oc: { a: n, fn: () => aura(n, 0, (n.pet && n.pet.k) || 1, F.D.aura) } }); } for (const p of F.P) L.push({ y: p.k === 'g' && (p.hp <= 0 || p.open) ? p.bot - 8 : p.yc, oc: { fn: () => drawP(F, p) } });
    const X = G.VX; if (!X || !X.draw2) return; const bar = (x, y, r, c) => { ctx.fillStyle = 'rgba(10,8,12,.75)'; ctx.fillRect(x - 27, y - 1, 54, 6); ctx.fillStyle = c; ctx.fillRect(x - 26, y, 52 * Math.max(0, r), 4); };
    /* 撞門車：完好、快壞了、壞掉 */
    const r = F.ram; if (r) L.push({ y: r.y, oc: { fn: () => { ctx.save(); if (r.a !== undefined) ctx.globalAlpha *= Math.max(0, r.a); X.draw2(ctx, 'war_ram', r.hp <= 0 ? 5 : r.hp < r.hpMax * 0.45 ? 4 : r.mv ? Math.floor(G.t / 7) % 4 : 0, r.x + (r.hit > 0 ? Math.sin(r.hit * 0.4) * 14 : 0) + (r.fl > 0 ? Math.sin(r.fl * 2) * 2 : 0), r.y, 1.5, {}); ctx.restore(); if (F.ph === 'go' && r.hp < r.hpMax) r.hp > 0 ? bar(r.x, r.y - HK(r.y) * 1.75, r.hp / r.hpMax, '#8fd38f') : bar(r.x, r.y - HK(r.y) * 1.1, 1 - r.fix / REST, '#e0b050'); } } });
    /* 本陣的旗（倒下就躺在地上）、火盆 */
    const f = F.fl; if (f) L.push({ y: f.y, oc: { fn: () => { const q = f.hp <= 0 ? Math.min(1, (F.t - f.dn) / 16) : 0; ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(-1.42 * q * q + (f.fl > 0 ? Math.sin(f.fl * 1.6) * 0.03 : 0)); X.draw2(ctx, 'war_banner_ours', Math.floor(G.t / 9) % 4, 0, 0, 1.15, {}); ctx.restore(); if (f.hp > 0 && f.hp < f.hpMax) bar(f.x + 14, f.y - HK(f.y) * 2.75, f.hp / f.hpMax, '#8fd38f'); } } });
    for (const [x, y] of (F.fires || []).concat(F.yf || [])) L.push({ y, oc: { fn: () => { ctx.save(); X.draw2(ctx, F.night ? 'war_brazier' : 'war_brazier_out', F.night ? Math.floor((G.t + x) / 6) % 4 : 0, x, y, F.night ? 0.62 : 0.62, {}); ctx.restore(); } } }); }; }
  { const ob = G.STORY.objective.bind(G.STORY); G.STORY.objective = function () { const F = CP.on; if (F && SC.id === F.D.map) return F.goal || ''; return ob(); }; }
  /* 右上的距離、小地圖菱形、畫面邊的箭頭：現在該去的地方 */
  const tgt = F => { const al = e => !!e && e.st !== 'dead' && e.hp > 0, M = F.S.z.marks, at = o => (o ? { x: o.x, y: o.y } : null), near = L => L.sort((a, b) => Math.hypot(a.x - H.x, a.y - H.y) - Math.hypot(b.x - H.x, b.y - H.y))[0];
    if (F.ph === 'talk' || F.ph === 'end' || F.ph === 'wait') return null; if (F.fl && F.fl.hp <= 0) return at(F.fl); if (F.ph === 'last') return at(near(M.slice()) || near(Object.values(F.O).filter(al)));
    if (F.ph === 'go') return al(F.wo) ? at(F.wo) : null; const me = sideOf(F, H), L = F.foes.filter(e => al(e) && e.alpha > 0.5 && !(e.delay > 0)), hop = () => { const g = toGap(F, H, H.x + 900); return g ? { x: LX(g[1]) + 60, y: g[1] } : null; };
    if (F.ph === 'boss') return al(F.boss) ? (me < 0 && sideOf(F, F.boss) > 0 && hop()) || at(F.boss) : null;
    const same = near(L.filter(e => sideOf(F, e) * me >= 0 && e.y < 1178)); return at(same) || (me < 0 ? hop() : null) || at(near(L)) || at(F.boss0); };
  { const tg = G.STORY.target.bind(G.STORY); G.STORY.target = function () { const F = CP.on; if (F && SC.id === F.D.map) return tgt(F) || null; return tg(); }; }
  { const ud = G.UI.draw; G.UI.draw = function () { ud.apply(this, arguments); const F = CP.on, x = F && F.wx, o = x && (x.hp < x.hpMax || !F.wo) ? x : F && F.wo; if (!o || o.st === 'dead' || F.ph !== 'go' || G.mode !== 'play' || G.DLG.active()) return; G.SUMI.task({ n: o.p9.k === 'g' ? F.D.gateN || '寨門' : o.p9.k === 't' ? F.D.towN || '箭樓' : F.D.wallN || '牆', v: Math.max(0, o.hp / o.hpMax), w: 260 }); }; }

  /* ---------- 進場 ---------- */
  { const im0 = G.ASSET.img.bind(G.ASSET); G.ASSET.img = (k, src) => { const D = CP.map[k]; return im0(k, D ? 'a/tk/war/battle_' + D.ter + '.webp' : src); };
    const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = en0.apply(this, arguments), D = CP.map[id]; if (D) { const s = G.SAVE.data, p = D.stand || [500, 680]; s.scene = D.road; s.x = p[0]; s.y = p[1]; mark(); G.STORY.later(4, () => { if (SC.id === id) start(D); }); } return r; }; }

  /* ---------- 登記一場：地圖、任務、打下來以後 ---------- */
  const TXT = { }; void TXT;
  CP.add = function (D) { CP.D.push(D); CP.by[D.id] = D; CP.map[D.map] = D;
    G.D.scenes[D.map] = { name: D.name, w: 3000, h: 1200, outer: [[0, 632], [3000, 632], [3000, 1178], [0, 1178]], obstacles: [], start: [660, 905], nodes: {}, portals: [], region: (G.D.scenes[D.road] || {}).region || 'wind', lv: (G.D.scenes[D.road] || {}).lv || 1, foes: [], depth: [0.85, 1.15], noSave: true, safe: true };
    if (G.WORLD && G.WORLD.meta) G.WORLD.meta[D.map] = { lv: 1, spawn: [0, 0], foes: [], mats: [] };
    Q.add({ id: 'cp_' + D.id, ch: D.ch, title: D.title || D.name, desc: D.desc, p12: D.p12, reward: D.reward, giver: Object.assign({ map: D.road, need: D.need }, D.giver),
      steps: [{ t: 'fn', map: D.road, text: D.text, run: (q, done) => roadRun(q, D, done) }] });
    G.QSTAGE.DECO.push({ map: D.road, when: () => !!sv(D).won && !sv(D).back && !sv(D).home, props: [[IMG9('guardpost'), D.post[0], D.post[1], { wk: WK.guardpost }]], who: D.after() }); };
  /* 遠處的煙（台詞說有煙的地方）：問要不要去的時候，鏡頭看過去 */
  function farSmoke(S, x, y) { const n = S.pet('bandit_knife', x, y, 0.01, {}); n.qsdraw = () => { const F9 = G.QSTAGE.frm; if (!F9) return; for (let i = 0; i < 12; i++) { const q = ((G.t + i * 30) % 360) / 360, w = G.HERO_H * (0.6 + q * 1.5), px = x + q * q * 70 + Math.sin(i * 2.1 + q * 5) * 8, py = y - q * 190, a = Math.min(1, q * 8) * (1 - q * q); for (let j = 0; j < 2; j++) F9('x2_core', 'fx_smoke', i % 3, px, py, { size: w, by: 'w', a, tint: '222,216,210' }); } }; return n; }
  CP.farSmoke = farSmoke;
  /* 路上：還沒打＝報信的人；剛打完＝大家回來 */
  function roadRun(q, D, done) { const V = sv(D); G.QSTAGE.scene({ q, map: D.road, done, quiet: !!V.home }, S => { if (V.home) return home(S, D, () => S.end()); bg(D).catch(() => 0); let gone = 0; const hs = D.wait(S), ask = () => { if (gone || G.DLG.active()) return; if (D.smoke) S.cam(D.smoke[0] - 60, D.smoke[1] + 20); S.ask(D.short(), [['去看看', [], 1], ['先不去', [], 0]], v => { S.cam(); if (v) { gone = 1; S.rm('go'); CP.go(D, { q }); } }); }; if (D.smoke) farSmoke(S, D.smoke[0], D.smoke[1]);
      const p = D.giverAt || [D.stand[0], D.stand[1]]; S.pt('go', p[0], p[1], D.giver.name, ask, { obj: null, kind: 'talk' }); if (!V.asked) { V.asked = 1; mark(); S.later(12, ask); } void hs; }); }
  function home(S, D, cb) { const V = sv(D); H.x = D.stand[0]; H.y = D.stand[1]; H.face = 1; SC.snapCam && SC.snapCam(); const h = D.homeWho ? D.homeWho(S) : null; S.later(40, () => S.say(D.home(), () => { V.home = 0; V.told = 1; mark(); void h; S.later(20, () => { cb(); G.QSTAGE.decoRe && G.QSTAGE.decoRe(D.road); for (const w of D.after()) { const q = SC.snap ? SC.snap(w[2], w[3], 'walk', 160) || [w[2], w[3]] : [w[2], w[3]]; void q; } }); })); }
  /* 打下來以後：那條路（和 D.calm 列的路）敵人少三成；第 12 章陣地攻下＝去立約殿的路上道摩軍少一半 */
  CP.less = id => { for (const D of CP.D) { const V = sv(D); if (V.n && !V.back && (D.road === id || (D.calm && D.calm.includes(id)))) return D.lessK || 0.7; } return 1; };
  CP.waits = id => CP.D.some(D => D.road === id && (sv(D).home || sv(D).back || (Q.avail && Q.avail(Q.by['cp_' + D.id]) && (!D.need || D.need()))));
  /* 潮汐祭：漁船搶回來過，海上多一排點著燈的船 */
  G.QSTAGE.DECO.push({ map: 'W_R10_04', when: () => !!sv({ id: 'c10' }).n && (DN('c10_b_fest') || !!(Q.active && Q.active('c10_b_fest'))), props: [[474, 350], [985, 338], [1165, 352], [1335, 336], [1520, 350]].flatMap(([x, y], i) => [[IMG9('pi_boat_free'), x, y, { wk: 1.25, face: i % 2 ? -1 : 1, bob: 1 }], ['a/p/objs/obj_fest_lantern.webp', x + (i % 2 ? 14 : -14), y + 1, { wk: 0.13, bob: 1 }]]) });
  CP.X = { say, nar, 蒼, 孫, 冬, ifp, inP, fell, WK, IMG9, LX, sv, SKIN, Lx: Q.Lx, DN };

  /* ======================= 八場 ======================= */
  const 兵 = t => say('士兵', t), 白 = t => ifp('shiro', t), 汐 = t => ifp('shion', t);
  /* 第 2 章　河邊的山賊窩 */
  { const 五 = t => say('gohei', t), 真 = t => say('maho', t), 賊 = t => say('山賊', t);
    CP.add({ id: 'c2', ch: 2, smoke: [1060, 232], map: 'CAMP_02', ter: 'river', wall: 'jp_1_fence', wallN: '竹柵', name: '河邊的山賊窩', road: 'W_R02_05', desc: '兩個村子第一次一起運的米，被山賊搶走了。', text: '去冒煙的地方看看', reward: { gold: 160, exp: 180 },
      need: () => DN('c2_after'), stand: [800, 640], giverAt: [880, 610], post: [1210, 590],
      giver: { at: 'center', dx: 40, u: 'n_maho', name: '真穗', pid: 'maho', lines: () => [nar('（河對岸冒著煙。五平和真穗站在堤上吵架。）'), 五('昨晚輪到你們村的人看米！'), 真('前半夜是我們，後半夜是你們！'), 五('……所以，剛好是換班的時候？'), 真('兩個村子第一次一起運米，一袋都沒剩。'), 蒼('往哪邊去了？')] }, short: () => [真('那邊。有煙的地方。')],
      wait: S => [S.who('n_maho', '真穗', 880, 600, { pid: 'maho', face: -1 }), S.who('n_p_gohei', '五平', 960, 612, { pid: 'gohei', face: -1 })],
      mob: ['bandit_knife', 'bandit_axe', 'sanzoku'], arc: 'bandit_archer', flag: ['ban_flag'],
      lead: () => (fell() ? [['toma', 'n_toma', '冬馬', 760, 860, { pid: 'toma' }]] : [['mago', 'n_t_human_guard', '孫六', 800, 850, { pid: 'magoroku' }], ['toma', 'n_toma', '冬馬', 750, 950, { pid: 'toma' }]]),
      boss: { t: 'bandit_leader', n: '虎皮源八', sub: '河邊山賊的頭目', k: 4.5, L: () => [say('虎皮源八', '這張虎皮，是我親手打的！')], end: () => [賊('老大……那張不是跟人買的嗎？')] },
      out: () => SKIN([孫('來得正好。我們盯了他們兩天。'), 冬('竹柵，一道門。米堆在頭目的屋子後面。糧倉裡只有酒跟乾草。')]), ask: () => (fell() ? [冬('怎麼打？')] : [孫('怎麼打？')]),
      capN: '山賊小頭目', capT: 'sanzoku', idle: [[0, '再來一杯！'], [7, '米要搬到哪？'], [3, '輪到誰站崗了？']], fire: { x: 2080, y: 720, label: '糧倉', n2: 'granary_burnt', line: '酒！先救酒！' },
      plan: () => ({ day: SKIN([孫('好。推車的，跟我來。')]), night: SKIN([孫('晚上他們喝了酒，手腳慢。可是人都在裡面，會比白天多。')]) }), dusk: '（等到天黑。寨子裡有人唱歌，唱到走音。）',
      /* 幫受傷的山賊包紮過：打到一半，他從裡面把門打開 */
      inside: () => G.MYE.D().v.bandit === 'heal', insideGo(F, cb) { const S = F.S, y = 850, x = LX(y), p = S.pet('sanzoku', x + 300, y, 1, { face: -1, st: 'walk' }); S.go(p, x + 76, y, () => { p.st = 'idle'; fbub(p, '我來開門！上次的傷，謝了！', 240); S.later(50, () => { cb(); S.later(40, () => { p.st = 'walk'; S.go(p, x - 150, y, () => S.go(p, -90, 1040, () => S.drop(p), 3), 3); }); }); }, 2.8); },
      build(F, o) { const { prop } = o; prop('ban_seat', 2600, 860); prop('ban_loot', 2760, 960); F.huts([[2330, 720], [1880, 1130]]); prop('ban_feast', 2380, 1090); prop('weapons', 1620, 690); F.gr = prop('granary', 2080, 720);
        F.alarm('gong', 'gong', 'gong_broken', 1840, 730, 3, { cry: '敲鑼！叫人來！', off: () => F.sbub('toma', '鑼壞了！這樣他們就沒那麼快來了！', 200) });
        F.jail('cage', 'cage', 'cage_open', 1950, 1010, '木牢', [['n_t_human_carrier', '東村的人', -30, 26], ['n_t_human_townswoman', '西村的人', 40, 30]], () => [nar('（木牢裡關著兩個人。一個東村的，一個西村的。）'), say('東村的人', '換班的時候，我們兩個在聊天……'), say('西村的人', '聊得太開心了。'), 汐('關了兩天，先喝水，再吃飯。別吃太快。'), say('東村的人', '路上還有巡邏的士兵，我去叫！')]).on = () => F.S.later(420, () => F.help(4)); },
      homeWho: S => [S.who('n_p_gohei', '五平', 880, 610, { pid: 'gohei', face: -1 }), S.who('n_maho', '真穗', 1010, 630, { pid: 'maho', face: -1 }), S.prop(IMG9('ban_loot'), 950, 600, { wk: 1.8, base: 1 }), fell() ? S.who('n_toma', '冬馬', 720, 590, { pid: 'toma', face: 1 }) : S.who('n_t_human_guard', '孫六', 720, 590, { pid: 'magoroku', face: 1 })],
      home: () => SKIN([五('一袋、兩袋……都在！'), 真('你數你的，我數我的。'), 五('……一起數啦。'), 孫('這裡留幾個人。米一香，還會有人來。')]),
      after: () => [['n_t_human_guard', '哨所的士兵', 1270, 640, ['兩個村子輪流送飯來。今天是東村，明天是西村。', '他們都問我，誰煮的比較好吃。我不敢說。'], { face: -1 }]],
      reL: () => [五('又冒煙了！換了一批山賊，我連臉都不認得。')], reWho: ['n_p_gohei', '五平', 'gohei'] }); }

  /* 第 4 章　占了礦山的山賊 */
  { const 平 = t => say('heihachi', t), 礦 = t => say('礦工', t);
    CP.add({ id: 'c4', ch: 4, rocks: 1, map: 'CAMP_04', ter: 'forest', wall: 'jp_2_stockade', wallN: '木柵', name: '占了礦山的山賊', road: 'W_R04_01', desc: '山賊占了礦坑，把礦工關在裡面挖礦。', text: '去礦坑看看', reward: { gold: 240, exp: 320 },
      need: () => DN('c4_after'), stand: [800, 640], giverAt: [880, 610], post: [1200, 575],
      giver: { at: 'center', dx: 40, u: 'n_p_heihachi', name: '平八', pid: 'heihachi', lines: () => [nar('（平八坐在路邊，一隻眼睛腫起來。）'), 平('山賊把礦坑占了。我去要人，被打出來。'), 平('他們說雷停了，鐵就是他們的。把人關在裡面，從早挖到晚。'), 蒼('幾個人？')] }, short: () => [平('九個。昨天去上工，到現在沒回來。')],
      wait: S => [S.who('n_p_heihachi', '平八', 880, 600, { pid: 'heihachi', face: -1 })],
      mob: ['bandit_axe', 'bandit_knife', 'nobushi'], arc: 'bandit_archer', flag: ['ban_flag'],
      lead: () => (fell() ? [['toma', 'n_toma', '冬馬', 760, 860, { pid: 'toma' }]] : [['mago', 'n_t_human_guard', '孫六', 800, 850, { pid: 'magoroku' }], ['toma', 'n_toma', '冬馬', 750, 950, { pid: 'toma' }]]),
      boss: { t: 'bandit_axe', n: '鐵頭甚五郎', sub: '占礦山的頭目', k: 7, L: () => [say('鐵頭甚五郎', '這座山是我先看到的！')], end: () => [ifp('hayate', '看到就算他的？那天上全是我的了。')] },
      out: () => SKIN([孫('木柵。比河邊那個結實。'), 冬('礦工關在坡下，離糧倉很遠。燒糧倉不會燒到他們。')]), ask: () => SKIN([孫('怎麼打？')]),
      capN: '山賊小頭目', capT: 'bandit_axe', idle: [[0, '這塊是鐵，那塊也是鐵！'], [7, '叫他們挖快一點！'], [4, '好重……']], fire: { x: 2060, y: 720, label: '糧倉', n2: 'granary_burnt', line: '糧倉燒起來了！快去救！' },
      plan: () => ({ day: SKIN([孫('撞門。眼睛看著上面，他們會丟東西。')]), night: SKIN([inP('hayate') ? ifp('hayate', '我從上面看過了。守糧倉的兩個，都在打瞌睡。') : 冬('守糧倉的兩個，都在打瞌睡。'), 孫('睡了也有人丟石頭。暗，更要看上面。')]) }), dusk: '（等到天黑。礦坑口的火盆，一個一個亮了。）',
      build(F, o) { const { prop, S } = o; prop('ban_seat', 2600, 860); prop('ban_loot', 2780, 960); F.huts([[2330, 720], [1880, 1140]]); prop('weapons', 1620, 690); S.prop('a/p/objs/obj_mine_crates.webp', 2400, 1100, { wk: 1.6, base: 1 }); S.prop('a/p/objs/obj_ore_cart_tipped.webp', 2760, 700, { wk: 2.2, base: 1 }); F.gr = prop('granary', 2060, 720);
        F.alarm('gong', 'gong', 'gong_broken', 1840, 730, 3, { cry: '敲鑼！叫人來！', off: () => F.sbub('toma', '鑼壞了！這樣他們就沒那麼快來了！', 200) }); F.logs(2230, 890);
        F.jail('cage', 'cage', 'cage_open', 1960, 1060, '木牢', [['n_p_heihachi', '礦工', -40, 26], ['n_t_human_carrier', '礦工', 10, 34], ['n_t_human_carrier', '礦工', 56, 24]], () => [礦('不用找鑰匙，這鎖是我打的。踢左下角就開了。'), F.ram && F.ph !== 'end' ? 礦('推車？這個我們會！') : 礦('外面還有人在等，我去叫！')]).on = () => { if (F.ram) F.ram.k = 1.7; F.S.later(420, () => F.help(4)); };
        F.cart = S.prop('a/p/objs/obj_log_cart.webp', 1010, 690, { wk: 2.4, base: 1 }); },
      /* 坡上運木頭的車：放下去，撞開旁邊的木柵 */
      onGo(F, o) { const S = F.S, c = F.cart; if (o.weak.hp <= 0) return; S.pt('xcart', c.x - 60, c.y + 14, '運木頭的車', () => { S.rm('xcart'); let v = 0.6; const hit = new Set(), f = S.every(() => { v = Math.min(9, v + 0.16); c.x += v; if (Math.random() < 0.3) elx('drop_dust', c.x - 40, c.y, 20); for (const e of F.foes) if (alive(e) && !hit.has(e) && Math.abs(e.x - c.x) < 60 && Math.abs(e.y - c.y) < 40) { hit.add(e); e.hp = Math.max(1, e.hp - e.hpMax * 0.7); e.st = 'hurt'; e.t = 0; e.kb = 9; } if (c.x > LX(700) - 70) { S.off(f); F.boom(c.x + 40, c.y, 3); S.drop(c); if (o.weak.hp > 0) { F.breakP(o.weak); F.hole = F.hole || o.weak; o.entered(); } } }); }, { obj: null, free: 1 }); },
      homeWho: S => [S.who('n_p_heihachi', '平八', 930, 610, { pid: 'heihachi', face: 1 }), S.who('n_t_human_carrier', '礦工', 1000, 600, { face: -1 }), S.who('n_t_human_carrier', '礦工', 1050, 640, { face: -1 }), S.who('n_t_human_carrier', '礦工', 1090, 590, { face: -1 }), fell() ? S.who('n_toma', '冬馬', 720, 590, { pid: 'toma', face: 1 }) : S.who('n_t_human_guard', '孫六', 720, 590, { pid: 'magoroku', face: 1 })],
      home: () => SKIN([礦('九個，都在。'), 平('手伸出來，我看看。'), 礦('……起水泡而已。'), 平('今天誰都不准挖。'), 孫('山上也留人。想要鐵的，不會只有他們。')]),
      after: () => [['n_t_human_guard', '哨所的士兵', 1270, 630, ['以前是聽著打雷睡覺，現在是聽著打鐵睡覺。差不多吵。'], { face: -1 }]],
      reL: () => [平('又來一批。這次我跑得快，沒被打到。')], reWho: ['n_p_heihachi', '平八', 'heihachi'] }); }

  /* 第 6 章　妖怪群聚 */
  { const 太 = t => say('takichi', t), 旅 = t => say('旅人', t);
    /* 城破以後冬馬是隊長：士兵說冬馬以前說的話，冬馬說孫六以前說的話 */
    const sw = L => (fell() ? L.map(l => (l && l.who === 'toma' ? { who: '士兵', text: l.text } : l && l.who === 'magoroku' ? { who: 'toma', text: l.text } : l)) : L);
    CP.add({ id: 'c6', ch: 6, lv: 42, map: 'CAMP_06', ter: 'yokai', wall: 'yk_2_bone', gateN: '骨門', wallN: '骨牆', towN: '骨塔', gateGoal: '打破骨門', name: '妖怪群聚', road: 'Q_road_pine', desc: '去看螢火蟲的五個客人，一個晚上沒回來。', text: '去有光的地方看看', reward: { gold: 320, exp: 420 },
      need: () => DN('c6_after'), stand: [760, 660], giverAt: [850, 640], post: [1220, 600],
      giver: { at: 'center', dx: 10, u: 'n_t_human_carrier', name: '挑夫太吉', pid: 'takichi', lines: () => [nar('（太吉蹲在路邊，旁邊放著五個人的行李。）'), 太('我幫五個客人挑行李。昨晚他們說前面有螢火蟲，要去看。'), 太('人沒回來。行李還在我這裡。'), 蒼('這附近沒有水，不會有螢火蟲。')] }, short: () => [太('……我也是後來才想到。')],
      wait: S => { for (let i = 0; i < 3; i++) S.prop('a/p/objs/obj_rope_pile.webp', 910 + i * 34, 622 + (i % 2) * 10, { wk: 0.5, base: 1 }); return [S.who('n_t_human_carrier', '挑夫太吉', 850, 630, { pid: 'takichi', face: -1 })]; },
      mob: ['gaki', 'karakasa', 'kogumo'], more: ['kodama'], flag: null,
      lead: () => (fell() ? [['toma', 'n_toma', '冬馬', 760, 860, { pid: 'toma' }]] : [['mago', 'n_t_human_guard', '孫六', 800, 850, { pid: 'magoroku' }], ['toma', 'n_toma', '冬馬', 750, 950, { pid: 'toma' }]]),
      boss: { t: 'ushioni', n: '牛鬼', sh: '吵。……去，趕走。', sub: '把這裡當成窩的大妖怪', k: 5, a: 0.85, L: () => [say('牛鬼', '吵死了。飯還沒煮好。')], end: () => [] },
      out: () => sw([冬('隊長，那道牆是骨頭。'), 孫('我看到了。'), 冬('很多骨頭。'), 孫('看路，不要看牆。'), 白('八岐睡著以前，漏了很多妖氣出來。小妖怪聞到，就全擠過來了。')]), ask: () => sw([孫('怎麼打？')]),
      owl: 1, tor: 0, sh: 'karakasa', capN: '餓鬼的頭頭', capT: 'gaki', inGoal: '打退妖怪', fleeT: '頭頭倒了！快跑！', idle: [[0, '肚子餓……'], [7, '鞋子要煮多久？']], plus: F => F.eg * 2,
      plan: () => ({ day: sw([孫('白天牠們想睡，手腳慢。跟緊，誰都不准自己去追光。')]), night: sw([孫('晚上是牠們的時間。……好，跟緊。')]) }), dusk: '（等到天黑。遠遠的，一點一點的光亮了起來。）', bark: { w1: '門開了！全跑出來了！', w2: '下面也有！', w3: '別站著不動！會被圍住！', flag: '旗子倒了！誰去把它扶起來！' },
      build(F, o) { const { prop, brk, S } = o; F.core = prop('yk_core', 2720, 800); prop('yk_bones', 1660, 690); prop('yk_bones', 2420, 700); prop('yk_mushroom', 1900, 1140); prop('yk_mushroom', 2560, 1130); for (const [x, y] of [[1720, 1080], [2140, 690], [2480, 1090]]) prop('yk_lamp', x, y);
        const pot = prop('yk_pot', 2330, 960), tree = prop('yk_tree', 2620, 690); F.eg = 0; [[2020, 740], [2130, 1080]].forEach(([x, y], i) => { F.eg++; brk('egg' + i, 'yk_egg', 'yk_egg_burst', x, y, 4, () => { F.eg--; if (F.onEgg) F.onEgg(); }, { bh: 1.3 }); });
        F.exam = () => { S.pt('pot', pot.x, pot.y + 14, '大鍋', () => { S.rm('pot'); S.say([nar('（大鍋裡煮著五雙草鞋。）'), say('小妖怪', '人的味道，都在鞋子裡。')]); }, { obj: null, free: 1 }); S.pt('tree', tree.x, tree.y + 14, '掛滿東西的樹', () => { S.rm('tree'); F.seen = 1; S.say([nar('（樹上掛滿了旅人的東西。斗笠、護身符，還有一支小孩的風車。）'), ifp('shion', '……這些，是以前沒回家的人的。')]); }, { obj: null, free: 1 }); };
        [[1880, 940, 1], [2180, 960, 0], [2420, 1130, 0]].forEach(([x, y, first], i) => { const j = F.jail('cage' + i, 'yk_cocoon', 'yk_cocoon_open', x, y, '繭', i < 2 ? [['n_t_human_carrier', '旅人', -20, 20], ['n_t_human_townswoman', '旅人', 24, 26]] : [['n_t_human_carrier', '旅人', 0, 22]], () => (first ? [nar('（繭裡傳出打呼聲。）'), 旅('……天亮了？螢火蟲呢？'), F.ph !== 'end' && 旅('啊，我去叫人來！')].filter(Boolean) : [旅('……我的鞋子呢？')])); if (first) j.on = () => F.S.later(420, () => F.help(4)); else j.mute = 1; }); },
      onIn(F) { F.exam(); },
      last(F, cb) { F.goal = '砍斷妖氣的根'; const c = F.core; F.O.core = F.hit('core', c.x, c.y + 4, 8, () => { F.boom(c.x, c.y, 3); F.core = F.swap(c, 'yk_core_done'); F.S.later(30, () => F.S.say([白('根斷了。牠們沒有理由留在這裡了。')], cb)); }, { bh: 2.5 }); },
      homeWho: S => { S.here('旅人'); const L = [S.who('n_t_human_carrier', '挑夫太吉', 850, 630, { pid: 'takichi', face: 1 })]; for (let i = 0; i < 5; i++) L.push(S.who(i % 2 ? 'n_t_human_townswoman' : 'n_t_human_carrier', '旅人', 920 + i * 42, 610 + (i % 2) * 34, { face: -1 })); return L.concat(fell() ? [S.who('n_toma', '冬馬', 700, 610, { pid: 'toma', face: 1 })] : [S.who('n_t_human_guard', '孫六', 660, 600, { pid: 'magoroku', face: 1 }), S.who('n_toma', '冬馬', 710, 650, { pid: 'toma', face: -1 })]); },
      home: () => [太('一個、兩個、三個、四個、五個！……怎麼五個都光著腳？'), 旅('別問了。'), 太('行李裡有備用的。你們的行李是我挑的，我知道。')].concat(sw([冬('隊長，我剛剛沒有躲在後面。'), 孫('嗯。你躲在左邊。')])),
      after: () => [['n_t_human_guard', '哨所的士兵', 1290, 650, ['晚上看到一點一點的光，先別怕。那是我們的燈籠。'], { face: -1 }], ['n_t_human_carrier', '挑夫太吉', 1090, 640, ['樹上那些東西，我放在關宿門口了。昨天有人來，領走一頂斗笠。……她抱著哭了很久。'], { pid: 'takichi', face: -1 }]],
      reL: () => [太('又有客人說要去看螢火蟲。我拉住三個，跑了兩個。')], reWho: ['n_t_human_carrier', '挑夫太吉', 'takichi'] }); }

  /* 第 8 章　假扮鬼族的山賊 */
  { const 商 = t => say('商人', t), 岩 = t => say('阿岩', t), 權 = t => say('gonroku', t), 賊 = t => say('山賊', t), U_O = 'n_t_oni_veteran';
    const tree = S => [S.who(U_O, '阿岩', 900, 650, { face: 1 }), S.who('n_vendor_human', '商人', 980, 640, { face: -1 }), S.who('n_t_human_carrier', '商人', 1030, 690, { face: -1 }), S.who(U_O, '權六', 760, 640, { pid: 'gonroku', face: 1 }), S.who('n_t_human_guard', '孫六', 830, 710, { pid: 'magoroku', face: 1 }), S.who('n_makinosuke', '太助', 1080, 640, { face: -1 })];
    CP.add({ id: 'c8', ch: 8, smoke: [1180, 335], mask: ['oni_mask', 'oni_mask2'], map: 'CAMP_08', ter: 'forest', wall: 'jp_2_stockade', wallN: '木柵', name: '假扮鬼族的山賊', road: 'W_R08_04', desc: '商隊被搶了。三個人都說，搶東西的是鬼。', text: '去山後面看清楚', reward: { gold: 420, exp: 520 },
      need: () => DN('c8_after'), stand: [700, 740], giverAt: [830, 715], post: [1230, 700],
      giver: { at: 'center', dx: 0, u: 'n_t_human_guard', name: '孫六', pid: 'magoroku', lines: () => [nar('（阿岩坐在樹下，手被繩子綁著。幾個商人圍著他。）'), 商('就是他！昨晚搶我們的，頭上有角，手上拿斧頭！'), 岩('昨晚我在看樹。'), 商('誰看到了？'), 岩('……樹。'), say('太助', '他幫我撐過車！他要搶，那天就搶了！'), 權('放人。'), 孫('三個人都說是鬼。……可是我抓錯過一次人。')] }, short: () => [孫('劍士，山後面有煙。你去看清楚。天黑以前，誰都不准碰他。')],
      wait: tree, mob: ['bandit_axe', 'sanzoku', 'bandit_knife'], arc: 'bandit_archer', flag: ['ban_flag'],
      lead: () => [['toma', 'n_toma', '冬馬', 780, 880, { pid: 'toma' }]],
      boss: { t: 'sanzoku', n: '假角的熊五郎', sub: '假扮成鬼的山賊頭目', k: 8, L: () => [say('假角的熊五郎', '反正你們本來就怕鬼。說是鬼做的，誰會去查？'), 冬('我們隊長會！')], end: () => [] },
      out: () => [蒼('孫六呢？'), 冬('隊長說，他要坐在那棵樹下。所以今天是我帶隊。'), 冬('你看那個放哨的。他一抓頭，角就歪了。')], ask: () => [冬('劍士，我們……怎麼打？')],
      capN: '戴角的小頭目', capT: 'bandit_axe', fleeAll: 1, fleeT: '角掉了！被看穿了，快跑！', idle: [[0, '角又歪了……'], [7, '戴著好熱。'], [3, '學鬼叫一聲來聽聽？']], fire: { x: 2060, y: 720, label: '糧倉', n2: 'granary_burnt', line: '糧倉燒起來了！快去救！' },
      plan: () => ({ day: [冬('好。推車的，跟、跟我來！')], night: [冬('那我叫人回去說一聲，請隊長撐到天亮。')] }), dusk: '（等到天黑。寨子裡的影子，頭上都有角。）', bark: { w1: F => (F.night ? '他們醒了！' : '門開了！圍、圍住車子！') },
      build(F, o) { const { prop, S } = o; prop('ban_seat', 2600, 860); prop('ban_loot', 2780, 960); F.huts([[2330, 720], [1880, 1140]]); prop('weapons', 1620, 690); prop('ban_feast', 2360, 1110); F.gr = prop('granary', 2060, 720);
        F.alarm('gong', 'gong', 'gong_broken', 1840, 730, 3, { cry: '敲鑼！叫人來！', off: () => F.sbub('toma', '鑼壞了！這樣他們就沒那麼快來了！', 200) }); F.logs(2230, 890);
        F.jail('cage', 'cage', 'cage_open', 1960, 1060, '木牢', [['n_sohachi', '商隊的夥計', -20, 28], ['n_t_human_carrier', '商隊的夥計', 34, 30]], () => [say('商隊的夥計', '……不是鬼？可是他們頭上有角啊。')]), F.jl[0].mute = 1, F.jl[0].on = () => F.S.later(420, () => F.help(4));
        F.dg = prop('ban_disguise', 2470, 730); F.mask = () => S.pt('xmask', F.dg.x, F.dg.y + 14, '架子', () => { S.rm('xmask'); F.got = 1; S.say(F.D.maskL()); }, { obj: null, free: 1 }); },
      maskL: () => [nar('（架子上掛著一排鬼面具，還有用繩子串起來的木頭角。）'), 蒼('這個帶回去。'), ifp('ibaraki', '……刻得真醜。')],
      /* 茨木在隊伍裡：他自己去拆旁邊的木柵 */
      onGo(F, o) { const S = F.S; if (o.weak.hp <= 0 || !inP('ibaraki')) return; let n = 0; const p = () => ((G.PARTY && G.PARTY.list) || []).find(q => q && q.id === 'ibaraki'), one = () => { if (F.ph !== 'go' || o.weak.hp <= 0) return; const y = 700; elx('stomp', LX(y) - 30, y, 30); F.boom(LX(y) - 20, y, 2); o.weak.jit = 20; if (++n < 3) S.later(40, one); else { F.breakP(o.weak); F.hole = o.weak; o.entered(); } }; S.later(1500, () => { if (F.ph === 'go' && p()) { fbub(p(), '我去拆旁邊那面。敢戴我們的角。', 240); S.later(200, one); } }); },
      onIn(F) { F.mask(); const g = F.foes.filter(alive)[0]; F.S.later(120, () => { if (g && alive(g)) CP.fbub(g, '我的角呢！沒有角，今晚怎麼出去搶！', 220); }); },
      rest: F => (F.got ? [] : F.D.maskL()),
      homeWho: S => { S.prop(IMG9('ban_disguise'), 940, 720, { wk: 1.2, base: 1 }); return tree(S).concat([S.who('n_toma', '冬馬', 760, 770, { pid: 'toma', face: 1 })]); },
      home: () => [nar(sv({ id: 'c8' }).lw === 'night' ? '（天快亮了。孫六還坐在樹下，刀橫放在膝蓋上。）' : '（天快黑了。孫六還坐在樹下，刀橫放在膝蓋上。）'), nar('（蒼真把面具和角，放在商人面前。）'), 商('……這是木頭的。'), 岩('我的不是。你要摸嗎？'), 商('……不用了。對不起。'), nar('（商人去解繩子。繩子早就鬆了。）'), 冬('鬆的？那你怎麼不走？'), 岩('走了，就變成是我做的了。'), 權('（看著孫六）……你一直坐在這裡？'), 孫('樹下涼。'), 權('哼。')],
      after: () => [['n_t_human_guard', '哨所的士兵', 1300, 740, ['隊長叫我們把面具全燒了。我偷留一副，要拿來嚇冬馬。'], { face: -1 }], ['n_vendor_human', '商人', 1080, 720, ['阿岩？他現在幫我們看車。一個晚上兩個飯糰。'], { face: 1 }]],
      reL: () => [岩('又有人戴那種角。……這次，很多人幫我說話。')], reWho: [U_O, '阿岩', ''] }); }

  /* 第 10 章　海賊的砦 */
  { const 汀 = t => say('migiwae', t), 漁 = t => say('漁夫', t);
    CP.add({ id: 'c10', ch: 10, map: 'CAMP_10', ter: 'harbor', wall: 'jp_3_earth', wallN: '土牆', name: '海賊的砦', road: 'W_R10_01', desc: '漁港的船全被海賊拖走了。', text: '去海賊的砦看看', reward: { gold: 520, exp: 640 },
      need: () => DN('c10_m2'), stand: [760, 680], giverAt: [860, 660], post: [1240, 620],
      giver: { at: 'center', dx: 20, u: 'n_migiwae', name: '汀江', pid: 'migiwae', lines: () => [nar('（碼頭空空的。漁夫坐在岸邊，沒有人在補網。）'), 汀('船被海賊拖走了。整個漁港，一艘都沒留。'), 蒼('水軍不是散了嗎？'), 汀('散了以後沒地方去的，就跑去當海賊了。')] }, short: () => [漁('他們說，要出海就付錢。……付的錢，比魚還貴。')],
      wait: S => [S.who('n_migiwae', '汀江', 860, 650, { pid: 'migiwae', face: -1 }), S.who('n_ep_fisher', '漁夫', 940, 670, { face: -1 }), S.who('n_ep_fisher', '漁夫', 1000, 640, { face: -1 })],
      mob: ['bandit_knife', 'nobushi', 'sanzoku'], arc: 'bandit_archer', flag: ['pi_flag', 2760, 900],
      lead: () => [['toma', 'n_toma', '冬馬', 780, 880, { pid: 'toma' }]],
      boss: { t: 'bandit_leader', n: '黑帆鮫島', sub: '海賊的頭目', k: 7, L: () => [say('黑帆鮫島', '水軍不要我們了。海總不會也不要我們吧。'), 蒼('海沒有不要你們。是你們先搶別人的。')], end: () => [] },
      out: () => [冬('土牆，很厚。用撞的要撞很久。'), 冬('可是他們把火藥桶放在牆邊。'), ifp('hayate', '誰會把火藥放在牆邊？'), ...(inP('hayate') ? [冬('……怕淋到雨吧。')] : [])], ask: () => [冬('怎麼打？')],
      capN: '海賊小頭目', capT: 'nobushi', idle: [[0, '這尾魚是我的！'], [7, '船綁緊一點！']], hutN: 'pi_hall', hutB: 'pi_hall_broken', fire: { x: 2050, y: 720, label: '糧倉', n2: 'granary_burnt', line: '魚乾！我們的魚乾！' },
      plan: () => ({ day: [冬('推車的，跟我來！')], night: [冬('晚上看不到海上的船。……他們會不會從後面來？')] }), dusk: '（等到天黑。海上什麼都看不到，只聽得到划槳的聲音。）', bark: { w2: F => (F.night ? '有划槳的聲音！' : '船！他們坐船過來了！'), w4: '又有船！他們往我們的旗子去了！' },
      wv: WVS.map(W => W.map((w, i) => (i === 1 ? w.map(g => ['sea', g[1], g[2]]) : i === 3 ? w.map(g => (g[0] === 'base' ? ['sea', g[1], { base: 1 }] : g)) : w))),
      /* 坐船靠岸：船從海上划過來，人跳下來 */
      onWave(F, n) { if (n !== 2 && n !== 4) return; const S = F.S, X = n === 2 ? [[1080, 0], [1240, 40]] : [[420, 0]]; F.boat = { x: X[0][0], y: 588 }; X.forEach(([x, w]) => { const b = F.prop('pi_boat_free', x + 760, 500, { wk: 2.1, face: -1, bob: 1 }); S.go(b, x + 60, 520, () => S.go(b, x, 588, () => { SC.shake = 3; S.smoke(x, 600, 1.2); }, 2.4), 7); void w; }); },
      build(F, o) { const { prop, brk, S } = o; F.huts([[2590, 760]]); prop('pi_anchor', 1660, 700); prop('weapons', 2300, 700); F.gr = prop('granary', 2050, 720); prop('pi_anchor', 2440, 1120);
        F.alarm('mast', 'pi_mast', 'pi_mast_down', 1850, 745, 5, { bh: 3, cry: '有人！左邊也——', off: () => { const p = (G.PARTY && G.PARTY.list || []).find(q => q && q.id === 'hayate'); if (p) CP.fbub(p, '好了，現在他看不到了。', 200); } });
        let n = 0; [[1790, 1120], [2060, 1130], [2330, 1130]].forEach(([x, y], i) => brk('boat' + i, 'pi_boat', 'pi_boat_free', x, y, 2, () => { if (++n === 3) { F.boats = 1; F.sbub('toma', '船都解開了！漁夫也要來幫忙！', 220); F.S.later(300, () => F.help(4)); } }, { bh: 1.2 }));
        F.pw = prop('pi_powder', LX(700) - 74, 716); },
      /* 牆邊的火藥桶：點了就跑 */
      onGo(F, o) { const S = F.S, p = F.pw; if (o.weak.hp <= 0) return; S.pt('xpow', p.x - 20, p.y + 14, '火藥桶', () => { S.rm('xpow'); const w = (G.PARTY && G.PARTY.list || []).find(q => q && q.id === 'shiro'); if (w) fbub(w, '退遠一點。……再遠一點！', 200); let t = 0; const f = S.every(() => { if (++t % 12 === 0) S.fx('x2_core', 'fx_smoke', { x: p.x + 8, y: p.y - 50, size: 40, by: 'w', tpf: 3, a: 0.8 }); if (t < 190) return; S.off(f); for (let i = 0; i < 5; i++) S.later(4 + i * 5, () => { const a = i * 1.3; elx('fire_burst', p.x + Math.cos(a) * 46, p.y - 20 + Math.sin(a) * 26, 50); }); F.boom(p.x, p.y, 4); SC.shake = 16; if (Math.hypot(H.x - p.x, H.y - p.y) < 190) G.hurtHero(Math.round(H.hpMax * 0.2), p.x); for (const e of F.foes) if (alive(e) && Math.hypot(e.x - p.x, (e.y - p.y) * 1.4) < 210) { e.hp = Math.max(1, e.hp - e.hpMax * 0.8); e.st = 'hurt'; e.t = 0; e.kb = e.x < p.x ? -9 : 9; } F.swap(p, 'pi_powder_done'); if (o.weak.hp > 0) { F.breakP(o.weak); F.hole = F.hole || o.weak; o.entered(); } }); }, { obj: null, free: 1 }); },
      onIn(F) { const S = F.S, h = S.who('n_ep_fisher', '漁夫', 1700, 1130, { face: 1 }); S.act(h, n => { S.bub(h, '砍鍊子就好！別砍到船！', 240); n.armed = 1; }); },
      homeWho: S => { S.here('漁夫'); return [S.who('n_migiwae', '汀江', 860, 650, { pid: 'migiwae', face: 1 }), S.who('n_ep_fisher', '漁夫', 950, 640, { face: -1 }), S.who('n_ep_fisher', '漁夫', 1010, 680, { face: -1 }), S.who('n_toma', '冬馬', 700, 640, { pid: 'toma', face: 1 })]; },
      home: () => [漁('七艘！都還會浮！'), 汀('那些海賊呢？'), 冬('綁好了。……他們問，漁港缺不缺人手。'), 汀('先洗船。洗乾淨了再說。'), ifp('shion', '船回來了。水拍在船邊的聲音，好久沒聽到了。')],
      after: () => [['n_t_human_guard', '哨所的士兵', 1310, 660, ['晚上聽得到船碰在一起的聲音。漁夫說，這樣才睡得著。'], { face: -1 }], ['n_ep_fisher', '前海賊', 1080, 690, ['魚鱗比鎧甲難刷多了……'], { face: 1 }]].concat(DN('c10_b_fest') ? [['n_migiwae', '汀江', 960, 620, ['以前都是在岸上看燈。今年，換海上的看我們。'], { pid: 'migiwae', face: 1 }]] : []),
      reL: () => [汀('又來一批海賊。上次那批說，他們要一起去趕。')], reWho: ['n_migiwae', '汀江', 'migiwae'] }); }

  /* 第 12 章　道摩軍最後的陣地 */
  { const kp = () => !!fl().kappaFriend, on = () => !!fl().oniFriend;
    CP.add({ id: 'c12', ch: 12, calm: ['W_R12_03', 'W_R12_04'], lessK: 0.5, map: 'CAMP_12', ter: 'plain', wall: 'jp_4_stone', wallN: '石牆', name: '道摩軍最後的陣地', road: 'W_R12_02', desc: '道摩軍想從後面包過來。先打掉他們的陣地。', p12: { desc: '仗打完了，還有一群道摩軍守著陣地不肯走。' }, text: '去道摩軍的陣地看看', reward: { gold: 800, exp: 900 },
      need: () => DN('c12_m2'), stand: [760, 730], giverAt: [860, 700], post: [1240, 690],
      giver: { at: 'center', dx: 20, u: 'n_toma', name: '冬馬', pid: 'toma', lines: () => [nar('（冬馬站在路口，身上的鎧甲比以前大了一號。）'), 冬('前面是道摩軍最後一個陣地。石牆，咒壇，還有紙做的兵。'), 冬(G.QST.P12() ? '道摩都不在了，他們還守著。說沒有人來傳令，就不能走。' : '他們想等你們跟道摩打起來，再從後面包過來。'), 蒼('孫六呢？'), 冬('在寫字。他說手拿不了刀，就幫我寫了這個。')] }, short: () => [nar('（一張紙。字很醜。上面寫著：「看路。數人。別逞強。」）')],
      wait: S => [S.who('n_toma', '冬馬', 860, 700, { pid: 'toma', face: -1 })],
      mob: ['doma_spear_soldier', 'doma_shield_soldier', 'doma_soldier'], arc: 'doma_archer', more: ['shikigami_doll'], flag: ['dm_flag', 2790, 900], pb: [[2050, 960, 'shikigami_doll'], [2170, 800, 'shikigami_doll'], [2250, 1010, 'shikigami_doll'], [2120, 1090, 'shikigami_doll']],
      lead: () => [['toma', 'n_toma', '冬馬', 780, 880, { pid: 'toma' }]].concat(on() ? [['gon', 'n_t_oni_veteran', '權六', 820, 960, { pid: 'gonroku' }]] : []), noRam: on,
      boss: { t: 'doma_ritualist', n: '咒壇的陰陽師', sh: '攔住他。咒還沒唸完。', sub: '道摩軍最後的陣地', k: 8, L: () => [say('咒壇的陰陽師', G.QST.P12() ? '道摩大人說過，守住這裡，就不會再有人被忘記。' : '道摩大人說，過了今晚，就不會再有人被忘記。'), 蒼('那你叫什麼名字？'), nar('（他張開嘴，說不出來。）')], end: () => [] },
      out: () => [kp() ? say('河童大將', '河童從水溝進去。') : null, on() ? say('gonroku', '鬼走前面。') : null].filter(Boolean), ask: () => [冬('劍士，怎麼打？')],
      capN: '道摩軍的小隊長', capT: 'doma_soldier', fleeT: '小隊長倒了！撤！', inGoal: '打退道摩軍', idle: [[0, '紙兵不夠，再折一百個。'], [7, '符要貼正。']],
      fire: { x: 2040, y: 730, label: '紙兵架', line: '紙兵！紙兵全燒了！', go(F, done) { const S = F.S; elx('fire_burst', 2040, 690, 60); S.later(40, () => { F.dl = F.swap(F.dl, 'dm_dolls_burnt'); F.lit.push({ x: 2040, y: 730, r: 300 }); for (const e of F.foes) if (alive(e) && e.type === 'shikigami_doll') { elx('fire_burst', e.x, e.y - 30, 40); e.hp = 0; e.st = 'dead'; e.t = 0; } done(); }); } },
      plan: () => ({ day: [on() ? say('gonroku', '不用推車。給我三下。') : 冬('推車的，跟我來！')], night: [冬('晚上他們要唸咒，外面站的人會少一點。……裡面會多一點。')] }), dusk: '（等到天黑。石牆後面，唸咒的聲音一直沒有停。）',
      build(F, o) { const { prop, brk, S } = o; F.alt = prop('dm_altar', 2600, 770); prop('dm_curtain', 2420, 680); prop('dm_curtain', 2760, 690); prop('dm_table', 2440, 1100); prop('weapons', 1640, 690); F.dl = prop('dm_dolls', 2040, 730);
        let n = 0; [[1900, 1050], [2230, 700], [2360, 960]].forEach(([x, y], i) => brk('pil' + i, 'dm_pillar', 'dm_pillar_off', x, y, 6, () => { n++; F.pil = n; F.sbub('toma', n === 3 ? '現在！全部上！' : n === 1 ? '他們的動作變慢了！' : '', 200); for (const e of F.foes) if (alive(e)) { e.atk = Math.round(e.atk * 0.8); e.db = e.db || {}; e.db.def = (e.db.def || 0) + 12; } }, { bh: 2.3 }));
        const c = prop('dm_beastcage', 2060, 1130); F.beast = () => S.pt('xbeast', c.x, c.y + 14, '獸籠', () => { S.rm('xbeast'); F.swap(c, 'dm_beastcage_open'); SC.shake = 5; const b = S.pet('gd_mistwolf', c.x, c.y + 16, 0.9, { face: 1 }); S.say([nar('（打開獸籠。妖獸頭也不回地跑進山裡。）'), ifp('hayate', '不咬人嗎？'), 白('關那麼久，牠只想回家。')], () => { b.st = 'walk'; S.go(b, 3060, 700, () => S.drop(b), 5); }); }, { obj: null, free: 1 });
        if (kp()) { const k = S.star('河童大將', 900, 1040, { face: 1 }); S.later(420, () => { if (k.n) { elx('water_jet', k.n.x, k.n.y, 50); S.smoke(k.n.x, k.n.y, 1.6); S.drop(k.n); } }); } },
      onGo(F, o) { if (kp()) o.weak.h9 = 8; },
      onIn(F) { F.beast(); },
      /* 紙兵架沒燒掉：紙兵一直補；權六自己去敲門 */
      step(F) { if (!F.fired && F.w > 0 && F.t % 540 === 0 && (F.ph === 'in' || F.ph === 'boss') && F.live() < 20) for (let i = 0; i < 2; i++) { const e = F.foe('shikigami_doll', 2010 + i * 60, 790 + i * 20); if (e) elx('holy_glint', e.x, e.y - 40, 26); } if (on() && F.ph === 'go' && F.wo && F.w > 0 && !F.wo.p9.open && alive(F.wo)) { const h = F.L.gon, n = h && h.n; if (n) { if (!F.gn) { F.gn = 1; F.gk = 0; n._go = 1; F.S.walk(h, LX(862) - 120, 880, () => { F.gn = 2; }, 1.9); } else if (F.gn === 2 && F.t % 70 === 0) { const o = F.wo; F.boom(LX(870) - 60, 880, 2.4); elx('stomp', LX(870) - 70, 880, 30); o.hp -= o.hpMax / 3 + 1; o.flash = 10; if (o.hp <= 0) { o.hp = 0; o.st = 'dead'; n._go = 0; } } } } },
      onBoss(F) { F.alt9 = 1; }, win: F => { if (F.alt) F.alt = F.swap(F.alt, 'dm_altar_broken'); return [冬('旗子倒了！……大家都在嗎？報數！'), nar('（一、二、三……最後一個聲音喊完，冬馬才把手放下來。）'), 冬('都在。一個都沒少。'), 冬(G.QST.P12() ? '都打完了。……這次是真的打完了。' : '後面我們守著。你們往前走，不用回頭看。')]; },
      home: () => [], after: () => [['n_t_human_guard', '哨所的士兵', 1310, 730, ['隊長每隔一個時辰就數一次人。我們現在都會先自己報了。'], { face: -1 }]],
      reL: () => [冬('還有幾個不肯回家的。……去叫他們回家吧。')], reWho: ['n_toma', '冬馬', 'toma'], reNeed: () => !!fl().gameClear }); }

  /* 北歐外傳　異國亡者的營地 */
  { const 兵9 = t => say('gd_soldier|士兵', t), 武 = t => say('武士', t), 與 = t => say('與力', t);
    CP.add({ id: 'gd', ch: 13, map: 'CAMP_GD', ter: 'nordic', wall: 'no_2_stockade', wallN: '木柵', gateN: '鯨骨門', gateGoal: '打破鯨骨門', name: '異國亡者的營地', road: 'G05', desc: '海邊撿到一把刀，是之前派出去的武士的。', text: '去亡者的營地看看', reward: { gold: 700, exp: 800 },
      need: () => !!fl().gd_end, stand: [900, 660], giverAt: [1010, 640], post: [1330, 600],
      giver: { at: 'center', dx: -40, u: 'n_gd_soldier', name: '守路障的士兵', lines: () => [兵9('大人，有人在海邊撿到這個。'), nar('（一把刀。刀柄上刻著港口的印。握著，一點都沒有變暖。）'), 兵9('是之前派出去的武士的刀。刀在，人說不定也在。'), 蒼('在哪裡？')] }, short: () => [兵9('海邊有艘大船翻過來，被當成屋頂。亡者都住在那裡。')],
      wait: S => [S.who('n_gd_soldier', '守路障的士兵', 1010, 640, { face: -1 })],
      mob: ['gd_draugr', 'gd_einherjar_axe', 'gd_draugr'], flag: ['no_banner', 2780, 900], men: () => ['n_gd_soldier', 'n_gd_soldier', 'n_gd_soldier', 'n_gd_soldier', 'n_gd_soldier', 'n_gd_soldier', 'n_gd_soldier', 'n_gd_soldier', 'n_gd_soldier_gun', 'n_gd_soldier_gun', 'n_gd_soldier_gun', 'n_gd_soldier_gun'],
      lead: () => [['cap', 'n_gd_soldier', '士兵', 780, 880, {}]], cap: 'cap',
      boss: { t: 'gd_einherjar_great', n: '亡者的首領', sh: '……有人……上船了……', sub: '還以為自己在船上', k: 6, L: () => [say('亡者的首領', '划……再划……就要到家了……'), 白('他們以為自己還在船上。')], end: () => [] },
      out: () => [兵9('打倒了，過一會兒又會站起來。'), 兵9('那邊有艘船一直在燒，燒不完。火亮一次，就有一個站起來。')], ask: () => [兵9('大人，怎麼打？')],
      owl: 1, tor: 0, capN: '亡者的隊長', capT: 'gd_einherjar_axe', sh: 'gd_einherjar_axe', fade: 1, fleeT: '……靠岸了……', idle: [[0, '划……再划……'], [7, '起風了……']],
      fire: { x: 2060, y: 740, label: '燒著的船', go(F, done) { F.out(); done(); } },
      plan: () => ({ day: [兵9('好！港口的，跟上！')], night: [兵9('晚上？……大人，牠們晚上比較有精神。'), 兵9('好，聽大人的！')] }), dusk: '（等到天黑。燒著的船，火一下子變得很高。）', bark: { w1: '門開了！圍住車子！', w2: '下面也有！', w3: '前面有一排！散開！', ram: '車子壞了！等我一下！' },
      build(F, o) { const { prop, S } = o; prop('no_hall', 2590, 760); prop('no_ribs', 1650, 790); prop('no_shields', 1700, 1110); prop('no_shields', 2340, 690); const tb = prop('no_table', 2380, 1090); F.py = prop('no_pyre', 2060, 740); F.burn = 1;
        F.out = () => { F.burn = 0; F.S.rm('xpyre'); elx('water_jet', 2060, 730, 60); F.S.smoke(2060, 720, 3); F.py = F.swap(F.py, 'no_pyre_out'); SC.shake = 5; };
        F.exam = () => { S.pt('table', tb.x, tb.y + 14, '長桌', () => { S.rm('table'); S.say([nar('（長桌上擺滿了杯子，杯子裡結了冰。）'), ifp('ibaraki', '連酒都凍住了。……可惜。')]); }, { obj: null, free: 1 }); };
        [[1860, 960, 1], [2180, 1130, 0], [2300, 930, 0]].forEach(([x, y, first], i) => { const j = F.jail('cage' + i, 'no_frozen', 'no_frozen_open', x, y, '冰裡的武士', [], () => { if (F.fz) return [武('……冷死了。')]; F.fz = 1; return [nar('（冰裡的武士還舉著刀。）'), 武('——看刀！……咦？'), 武('怪物呢？'), 兵9('打完了。'), 武('……我才剛拔刀。')]; }), op = j.open; j.open = q => { op(q); if (q) S.pet('bushi', x, y + 6, 1, { face: 1 }); else F.join('bushi', x, y + 6); return []; }; if (!first) j.mute = 1; }); },
      onIn(F) { F.exam(); },
      /* 那艘船還在燒：倒下的亡者過一會兒會再站起來一次 */
      step(F) { if (F.fired || F.ph === 'end' || F.ph === 'talk') return; for (const e of F.foes) if (e.st === 'dead' && !e._re9 && !e.elite && e.alpha > 0 && e.hp <= 0) { e._re9 = 1; if ((F.rs = F.rs || {})[e.wv] >= 6) continue; F.rs[e.wv] = (F.rs[e.wv] || 0) + 1; const x = e.x, y = Math.min(1160, e.y), t = e.type, w = e.wv; F.S.later(150, () => { if (F.fired || F.ph === 'end' || F.live() > 24) return; const q = F.foe(t, x, y); if (!q) return; q._re9 = 1; q.wv = w; q.hp = Math.round(q.hpMax * 0.5); q.alpha = 0.3; elx('grudge_fire', x, y - 30, 36); if (!F.rz) { F.rz = 1; F.sbub('cap', '又站起來了！先把那艘船弄熄！', 240); } }); } },
      win: F => { if (F.burn) F.out(); return [nar('（船上的火熄了。亡者一個一個坐下來，化成了白色的霧。）'), 白('這樣也算靠岸了吧。')]; },
      homeWho: S => { S.here('武士'); for (let i = 0; i < 7; i++) S.pet('bushi', 1030 + (i % 4) * 56, 610 + Math.floor(i / 4) * 56, 1, { face: -1 }); return [S.who('n_gd_magistrate', '與力', 940, 640, { face: 1 })]; },
      home: () => [與('（一個一個看過去）……七個。都回來了。'), 武('大人，我們去了多久？'), 與('夠久了。先吃飯。'), 與('……然後，我要去睡覺。')],
      after: () => [['n_gd_soldier', '守路障的士兵', 1270, 650, ['從冰裡出來的那幾個，現在一看到火爐就不肯走了。'], { face: -1 }]],
      reL: () => [兵9('又有亡者爬上岸了。這次，與力大人睡飽了才來的。')], reWho: ['n_gd_soldier', '守路障的士兵', ''] }); }
  function S0(F, x, y) { elx('fire_burst', x, y - 40, 50); }

  /* 終章　失控的沙鬼 */
  { const 蒙 = t => say('蒙驍', t), 官 = t => say('官兵', t), 老 = t => say('商隊老闆', t), U_M = 'n_sz_meng_xiao', U_G = 'n_sz_frontier_soldier', U_A = 'n_sz_frontier_archer', CLM = { attack: 'atk1' };
    CP.add({ id: 'sz', ch: 17, map: 'CAMP_SZ', ter: 'desert', wall: 'cn_3_earth', wallN: '土牆', name: '失控的沙鬼', road: 'SZ23', desc: '一隊商人進了山谷，沒有出來。', text: '去山谷裡的寨子看看', reward: { gold: 1500, exp: 1800 },
      need: () => !!fl().sz7_helian, stand: [700, 680], giverAt: [820, 660], post: [1250, 640],
      giver: { at: 'center', dx: 0, u: U_M, name: '蒙驍', lines: () => [蒙('有一隊商人昨天進了山谷，沒有出來。'), nar('（一個受傷的官兵，被人扶著走過來。）'), 官('是沙鬼……可是不對勁。眼睛是綠的，見人就砍。'), 蒙('以前的沙鬼不會這樣。')] }, short: () => [蒼('……是相柳的毒，滲進沙裡了。')],
      wait: S => [S.who(U_M, '蒙驍', 820, 650, { face: -1 }), S.who(U_G, '官兵', 900, 680, { face: -1 })],
      mob: ['sz_shagui_blade'], arc: 'sz_shagui_bow', flag: ['sg_flag', 2060, 760], men: () => [U_G, U_G, U_G, U_G, U_G, U_G, U_G, U_G, U_A, U_A, U_A, U_A], menCl: CLM,
      lead: () => [['meng', U_M, '蒙驍', 800, 880, { cl: { attack: 'atk1' } }]], cap: 'meng',
      boss: { t: 'sz_shagui_rider', n: '失控的沙鬼將', sh: '守住……', sub: '連自己的兵都不認得', k: 6, L: F => [say('沙鬼將', '守住……守住……'), { do: () => { const p = F.pets.c[0]; if (p) { F.pets.c.splice(0, 1); F.boss0.act = 'attack'; elx('cross_cut', p.x, p.y - 40, 30); F.S.off2(p, -1, null, 0.4); } } }, nar('（他旁邊的沙鬼動了一下。他回頭就是一刀。）'), 蒙('連自己的兵都砍……不用跟他說話了，打！')], end: () => [] },
      out: () => [蒙('土牆、囚車、崗哨。排法跟以前一樣，裡面的已經不一樣了。')], ask: () => [蒙('怎麼打？')],
      noFlee: 1, tor: 0, inGoal: '打退沙鬼', idle: [[0, '……綠……'], [7, '守住……守住……']],
      /* 沒有小隊長，也不會怕；從四面八方來 */
      wv: [0, 2].map(n => [[['gate', 6 + n, { ram: 1 }], ['down', 6], ['gate', 6]], [['down', 6 + n], ['base', 6], ['down', 6, { arc: 3 }]], [['yard', 7 + n], ['yard', 5, { arc: 3 }], ['right', 6]], [['right', 6], ['base', 8], ['down', 4 + n]], [['right', 7], ['down', 6], ['right', 7, { arc: 2 }]]]),
      fire: { x: 2060, y: 760, label: '沙鬼的旗', go(F, done) { const f = F.flag; F.boom(f.x, f.y, 2); F.flag = F.swap(f, 'sg_flag_down'); F.flagD = 1; done(); } },
      plan: () => ({ day: [蒙('拒馬關的，跟我來！')], night: [蒙('晚上好認。眼睛發綠光的，就是。')] }), dusk: '（等到天黑。土牆後面，一對一對的綠光。）', bark: { w1: '門開了！圍住車子！', w2: F => (F.night ? '後面也有綠光！' : '後面有沙塵！繞過來了！'), w3: '別追，他們不會退！', w4: '有人往我們的旗子去了！' },
      preBoss(F, put) { put('c', [[2430, 800]]); },
      build(F, o) { const { prop } = o; prop('weapons', 1640, 690); prop('weapons', 2380, 700); F.jail('cage', 'sg_wagon', 'sg_wagon_open', 1960, 1080, '囚車', [['n_sz_caravan_boss', '商隊老闆', -30, 26], ['n_sz_folk_driver', '商人', 40, 30]], () => [nar('（商人全擠在囚車裡，門從裡面鎖上了。）'), 老('是我們自己躲進來的！鎖起來，他們砍不到！'), 老('小聲點！一有聲音，他們就會過來！')]).on = () => F.S.later(420, () => F.help(4)); prop('sg_wagon', 2520, 1110); },
      aura: '110,235,100',
      win: () => [nar('（沙鬼將倒下，化成了沙。綠色的霧散了。）'), 蒼('……這次，真的可以休息了。'), 老('車還在！貨也還在！……誰來扶我一下，我腿軟。'), 蒙('寨子留著，換我們的人來守。')],
      home: () => [], after: () => [[U_G, '哨所的官兵', 1320, 690, ['晚上沙子一動，我們就先看有沒有綠光。……還好，大部分都是風。'], { face: -1 }], ['n_sz_caravan_boss', '商隊老闆', 1080, 700, ['現在走這段路，安心多了。哨所還會給我們水喝。'], { face: 1 }]],
      reL: () => [官('山谷裡又有綠光了。這次有十幾個。')], reWho: [U_G, '哨所的官兵', ''] }); }

  /* ---------- 又被占走 ----------
   * 打下來 25 分鐘以後，再經過那條路時有機會被新的一批占走（同時最多一處）；路上有人來說，再打一次。 */
  const REGAP = 25 * 60000;
  { const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r0 = en0.apply(this, arguments); for (const D of CP.D) if (D.road === id) { const V = sv(D); if (V.won && !V.home && !V.back && DN('cp_' + D.id) && (!D.reNeed || D.reNeed()) && Date.now() - (V.t || 0) > REGAP && !CP.D.some(q => sv(q).back) && Math.random() < 0.4) { V.back = 1; V.br = {}; mark(); } if (V.back) backMan(D); else if (V.home && DN('cp_' + D.id)) G.STORY.later(30, () => { if (SC.id === id && V.home) { V.home = 0; mark(); G.QSTAGE.decoRe && G.QSTAGE.decoRe(id); } }); } return r0; }; }
  function backMan(D) { const id = D.road; G.STORY.later(40, () => { if (SC.id !== id || !sv(D).back) return; const [u, name, pid] = D.reWho, p = SC.snap ? SC.snap(D.giverAt[0], D.giverAt[1], 'walk', 160) || D.giverAt : D.giverAt, talk = () => G.DLG.start(Q.Lx(D.reL(), { choice: [{ label: '去看看', then: [{ do: () => CP.go(D, { again: 1 }) }] }, { label: '先不去', then: [] }] })());
    G.AMB.add(u, p[0], p[1], { name, pid: pid || undefined, hold: true, noMerge: 1, own: 1, onTalk: talk }).then(n => { if (!n || SC.id !== id) return; n.face = H.x < n.x ? -1 : 1; CP.fbub({ get x() { return n.x; }, get y() { return n.y; } }, '又被占走了！', 260); }); }); }
  /* 這一章有寨子打下來、有士兵駐守 */
  CP.guard = id => { const c = G.HUB.chOf && G.HUB.chOf(id); return CP.D.some(D => { const V = sv(D); return V.won && !V.back && (D.road === id || (c && D.ch === c && D.ch <= 12)); }); };
})();
/* ==========================================================================
 * 十三、合戰引導（劇情合戰）G.KSTORY
 *   兩場：mo 紅葉河原（第 4 章，孫六）、mn 月夜城（第 8 章，景綱）。用第一節的合戰本體（K.start 的 c.sto），3 波，不進結算頁、不算軍功。
 *   準備時間不倒數：冬馬講一步、做一步，該按的地方發亮（K.glow＝{ tab 哪一頁, id 建造或兵種, g 圓鈕上的字 }），地上該放的位置有光圈。
 *   兩岸城攻破以後（重建好了）改成跟冬馬「回想那一天」（任務 kz_mo2、kz_mn2），打的是同一場。
 *   守過的場次：奪回兩岸城時看得到（157_hubwar w7b 讀 G.KSTORY.won）。台詞：2026-12-25_1155_DIALOGUE_B3_WAR_CAMPS_v1 第一節。
 * ========================================================================== */
(function bootK() {
  if (!G.KASSEN || !G.KASSEN._s || !G.CAMP || !G.CAMP.X || !G.QST || !G.QST.add || !G.QSTAGE || !G.WARP || !G.drawWorld) return setTimeout(bootK, 120);
  const SC = G.SC, H = G.H, Q = G.QST, K = G.KASSEN, KS = K._s, ctx = G.ctx, { say, nar, 蒼, 孫, 冬, ifp, fell, Lx } = G.CAMP.X, KT = G.KSTORY = { dawn: 0 };
  const DN = id => Q.isDone(id), won = KT.won = id => DN('kz_' + id) || DN('kz_' + id + '2'), peace = () => Q.choice('c8_feast') === 'peace';
  const GU = 'n_t_human_guard', ON = 'n_t_oni_veteran', TM = 'n_toma', st = () => G.SAVE.data.kstory || (G.SAVE.data.kstory = {}), 權 = t => say('gonroku', t), 岩 = t => say('阿岩', t), 景 = t => say('kagetsuna', t);
  KT.go = id => { const D = KT.D[id]; G.SAVE.data.war = { map: D.map, mode: 'home', diff: Object.assign({ i: 0 }, G.WARP.DIFF[0]), story: id }; delete G.SAVE.data.diff; G.SAVE.markDirty(); G.HUB.travel(0, '', [], D.map); };

  /* ---------- 進場：合戰本體準備好以後開始演 ---------- */
  { const s0 = K.start; K.start = function (w, h) { const c = s0.apply(this, arguments); if (c && c.sto && KT.D[c.sto]) { const D = KT.D[c.sto]; c.fin = ok => KT.fin && KT.fin(ok); G.STORY.later(6, () => { if (K.c === c && SC.id === c.id) begin(c, D); }); } return c; }; }
  function begin(c, D) { KT.dawn = 0; G.QSTAGE.scene({ map: D.map, quiet: false }, S => { const T = tools(S, c);
      KT.fin = ok => { KT.fin = null; T.off(); S.later(80, () => S.say(ok ? D.win() : D.lose(), () => { if (!ok) { KT.again = c.sto; return KT.go(c.sto); } st()[c.sto] = { won: 1 }; G.SAVE.markDirty(); G.HUB.travel(0, '', [], back(c.sto)); })); };
      const ag = KT.again === c.sto; KT.again = ''; D.run(S, c, T, ag); }); }
  const back = id => (fell() ? 'hub_city' : KT.D[id].home);

  function tools(S, c) { const T = { w: null, marks: null, post: [] };
    /* 說完話回到自己的位置（對話時會走到主角旁邊） */
    S.every(() => { if (S.t % 45 || c.done) return; for (const [h, x, y, f] of T.post) { const n = h.n; if (!n || S.z.mv.some(m => m.n === n) || Math.hypot(n.x - x, n.y - y) < 24) continue; S.walk(h, x, y, () => S.face(h, f), 2.6); } });
    S.every(() => { if (T.w && T.w.f()) { const g = T.w.cb; T.w = null; g && g(); }
    });
    /* 地上該放的位置：金色光圈（畫在綠色可蓋區上面） */
    K.markD = () => { const M = T.marks, A = K.aim, F = G.QSTAGE.frm; if (!M || c.done || !A || A.id !== M.id || !F) return; for (const [x, y] of (A.p0 ? M.at.slice(1, 2) : M.at.slice(0, M.all ? 9 : 1))) { if (c.st.some(b => b.hp > 0 && b.k === M.id && Math.hypot(b.x - x, b.y - y) < 70)) continue; for (let i = 0; i < 3; i++) F('x2_boss', 'fx_warn_circle', Math.floor(G.t / 6) % 4, x, y, { size: G.HERO_H * (1.9 + 0.2 * Math.sin(G.t * 0.12)), by: 'w', sy: 0.5, a: 1, add: i > 0 ? 1 : 0, tint: '255,232,130' }); } };
    T.wait = (f, cb) => { T.w = { f, cb }; };
    /* 亮哪一個；at＝地上的位置（all＝全部一起亮，不然就先亮第一個、點了再亮第二個） */
    T.glow = (tab, id, at, all) => { K.fold = 0; K.glow = { tab, id: id.length > 1 ? id : null, g: id.length > 1 ? null : id }; T.marks = at ? { id, at, all } : null; };
    T.off = () => { K.glow = null; T.marks = null; T.w = null; }; S.onEnd(() => { K.markD = null; K.glow = null; });
    T.need = n => { if (c.rice < n) c.rice = n; };
    T.build = (id, cost, at, all, ok, cb) => { T.need(cost); T.glow('b', id, at, all); T.wait(ok, () => { K.glow = null; T.marks = null; cb(); }); };
    T.next = cb => { const w = c.wave; c.can = 1; T.wait(() => c.ph === 'wave' && c.wave > w, cb); };
    /* 這一波退了 */
    T.rest = cb => T.wait(() => c.ph === 'rest', cb);
    /* 補柵欄：有壞的才亮；補好、或過一會兒就能開下一波 */
    T.fix = cb => { if (!KS.fixAllCost(c)) for (const b of c.st) if (b.wall && b.hp > 0) b.hp *= 0.45; const n = KS.fixAllCost(c); if (!n) return cb(); T.need(n); T.glow('g', '修'); const t0 = S.t; c.can = 1; T.wait(() => !KS.fixAllCost(c) || S.t - t0 > 900 || c.ph === 'wave', () => { K.glow = null; cb(); }); };
    T.men = (k, x, y) => { for (const u of c.units) if (u.hp > 0 && (!k || u.k === k)) { u.sq.ord = x === undefined ? 'atk' : 'hold'; u.sq.hx = x; u.sq.hy = y; } };
    T.has = k => c.units.some(u => u.k === k && u.hp > 0);
    return T; }

  /* ---------- 兩場 ---------- */
  KT.D = {
    mo: { map: 'WAR_MOMIJI', home: 'hub_city',
      run(S, c, T, again) { const SN = S.who(GU, '孫六', 296, 402, { pid: 'magoroku', face: 1 }), TO = S.who(TM, '冬馬', 372, 470, { pid: 'toma', face: 1 }); T.post = [[SN, 296, 402, 1], [TO, 372, 470, 1]];
        S.later(40, () => S.say(again ? [冬('先圍柵欄。他們一定走這條路，擋在正中間就對了。')] : [冬('這面旗後面就是路，過了路就是城。旗子不能倒。'), 冬('先圍柵欄。他們一定走這條路，擋在正中間就對了。')], fence));
        const fence = () => T.build('fence', 2 * KS.bCostOf('fence'), [[700, 300], [700, 500]], 0, () => c.st.some(b => b.wall && b.hp > 0), () => S.say([冬('米要省著用。蓋東西要米，叫人來也要米。'), 冬('再蓋一座高台，讓弓手站上去。')], tower));
        const tower = () => T.build('tower', KS.bCostOf('tower'), [[560, 380]], 0, () => c.st.some(b => b.k === 'tower' && b.hp > 0), () => S.say([孫('這些是誰教你的？'), 冬('隊長教的。'), 孫('……教得不錯。')], () => T.next(w1)));
        const w1 = () => S.later(20, () => S.say([冬('來了！叫槍兵出來，站在柵欄後面！')], () => { T.need(80); T.glow('u', 'spear'); T.wait(() => T.has('spear') || c.ph !== 'wave', () => { T.off(); const f = c.st.find(b => b.wall && b.hp > 0); if (f) T.men('spear', f.x - 80, f.y + 30); S.bub(TO, '柵欄擋著他們，我們從後面刺。不要衝出去！', 260); T.rest(r1); }); }));
        const r1 = () => { T.men(); S.later(50, () => S.say([冬('手在抖。……打贏了，手還是會抖嗎？'), 孫('會。我到現在還會。'), 孫('趁他們還沒來，把壞掉的柵欄補好。')], () => T.fix(() => { if (c.ph === 'wave') w2(); else T.next(w2); }))); };
        const w2 = () => S.later(20, () => S.say([冬('下面那條路也有人！劍士，那邊拜託你！'), 冬('敲太鼓！大家聽到鼓聲，會打得比較快！')], () => { T.need(KS.oRice('rally')); T.glow('s', '鼓'); T.wait(() => (c.cdS.rally || 0) > 0 || c.ph !== 'wave', () => { T.off(); T.rest(() => S.later(50, () => T.next(w3))); }); }));
        const w3 = () => T.wait(() => c.bossE, () => S.later(70, () => S.say([nar('（對岸走出一個穿紅鎧甲的大將。鎧甲很重，走路卻沒有聲音。）'), 冬('隊長……那個人的臉，是空的。'), 孫('別看臉。看刀。')]))); },
      win: () => Lx([nar('（紅鎧甲散了一地。裡面什麼都沒有，只有一張黑符。）'), 蒼('跟雷原那些鎮釘，是一樣的符。'), 孫('難怪挑今天。他們知道城裡沒人。'), 冬('可是我們有七個半！'), 孫('（看了他一眼）……八個。'), 冬('劍士，還想守河的話，去找時雨。那邊一直缺人。')])(),
      lose: () => [孫('退！……人都在嗎？在就好。喘口氣，再來一次。')] },
    mn: { map: 'WAR_MOON', home: 'W_R08_01',
      run(S, c, T, again) { const pc = peace(), men = [], oni = [], nm = []; let held = 0;
        /* 孫六的人站右邊（槍、弓），鬼站左邊；每一波開始前補滿 */
        const army = () => { for (const h of nm.splice(0)) S.gone(h); c.units = c.units.filter(u => u.hp > 0 && !u.sq.sto); KS.squad(c, 'spear', pc ? 3 : 4, [1440, 420, -1]); KS.squad(c, 'bow', pc ? 2 : 3, [1370, 350, -1]); KS.squad(c, 'samurai', pc ? 4 : 2, [900, 400, 1], 'onihei'); if (c.wave > 1) c.bhp = Math.min(c.bhpMax, c.bhp + c.bhpMax * 0.25); };
        const GR = S.who(ON, '鬼鍛冶權六', 1040, 322, { pid: 'gonroku', face: 1 }), IW = S.who(ON, '阿岩', 965, 350, { pid: 'oni_keeper', face: 1 }); oni.push(GR, IW); if (pc) for (const [x, y] of [[900, 318], [880, 376], [812, 340], [1010, 392]]) { const h = S.who(ON, '', x, y, { face: 1 }); oni.push(h); nm.push(h); }
        const SN = S.who(GU, '孫六', 1398, 322, { pid: 'magoroku', face: -1 }), TO = S.who(TM, '冬馬', 1326, 352, { pid: 'toma', face: -1 }); for (const [x, y] of [[1470, 338], [1440, 392], [1530, 360], [1372, 402]]) { const h = S.who(GU, '', x, y, { face: -1 }); men.push(h); nm.push(h); }
        T.post = [[GR, 1040, 322, 1], [IW, 965, 350, 1], [SN, 1398, 322, -1], [TO, 1326, 352, -1]];
        S.later(40, () => S.say(again ? [] : pc ? [nar('（權六帶著五個鬼站在門的左邊。孫六的人站在右邊。中間空了一大塊。）'), 冬('隊長，權六大叔問，左邊的柵欄要不要他們幫忙蓋。'), 孫('跟他說，不用。'), 冬('權六大叔！隊長說謝謝，麻煩你們了！'), 孫('……我不是那樣說的。')]
          : [nar('（來的鬼只有兩個。權六，還有阿岩。）'), 權('別人不肯來。那天晚上是誰衝上山的，他們都還記得。'), 岩('我想來。宿場那次，你們有去看清楚。')], () => { if (pc) wall(); S.say([冬('今晚要守的是門。門破了，裡面的米就沒了。'), 冬('晚上看不到忍者。多點幾盆火，火旁邊他們藏不住。')], fire); }));
        /* 鬼族蓋好的左邊柵欄 */
        const wall = () => { const r = c.rice; c.rice = 9999; for (const i of [7, 8, 9]) { const sl = { i: c.slots.length, x: (i + 0.5) * 100, y: 500, b: null, wall: { d: 'h', i, j: 5 } }; c.slots.push(sl); KS.build(c, sl, 'fence'); if (!sl.b) c.slots = c.slots.filter(q => q !== sl); } c.rice = r; };
        const fire = () => T.build('brazier', 2 * KS.bCostOf('brazier'), [[1040, 450], [1215, 480]], 1, () => c.st.filter(b => b.k === 'brazier' && b.hp > 0).length >= 2, () => S.say([冬('還有人會架梯子爬上來。看到梯子就去砍！')], () => T.next(w1)));
        const w1 = () => { const f = men[1]; nm.splice(nm.indexOf(f), 1); army(); S.walk(f, 1130, 330, () => S.face(f, -1)); S.later(150, () => { S.bub(f, '鬼、鬼站在我旁邊……', 220); S.later(190, () => { S.bub(GR, '人站在我旁邊，我都沒說話。', 230); nm.push(f); }); }); T.rest(() => S.later(40, () => T.next(w2))); };
        /* 破城槌：撞到門就演頂門那一段；路上被打壞，壞掉的車還是會衝上去（objStep 的 roll）。場上沒有車才補一台 */
        const w2 = () => { army(); c.onRoll = () => S.bub(TO, '車壞了還在衝！快讓開！', 200); T.wait(() => { if (!held && !G.E.some(e => e.wo === 'ram' && e.st !== 'dead') && c.ph === 'wave') { const e = KS.spawnRam(c); if (e) e.y -= 200; } return c.ramHit > 0 || c.ph !== 'wave'; }, () => { if (!c.ramHit) return T.rest(r2); held = 1; push(); }); };
        const push = () => { T.post = []; SC.shake = 8; S.cam(1215, 330); H.inv = Math.max(H.inv || 0, 460); S.walk(IW, 1180, 262, () => S.face(IW, 1), 3.4); S.say([nar('（破城槌撞上城門。門閂裂了。）'), 岩('讓開。我頂著。')], () => { c.hold9 = 0.25; S.later(78, () => S.say([nar('（阿岩用肩膀頂住城門，跟那天頂住木車的時候一樣。）'), 冬('還有誰有力氣的！一起頂！')], () => {
              const more = [[GU, 1420, 330], [GU, 1470, 350], [GU, 1380, 380]].concat(pc ? [[ON, 1000, 330], [ON, 950, 360], [ON, 1040, 380]] : []).map(([u, x, y]) => { const h = S.who(u, '', x, y); nm.push(h); return h; }), P = [TO, GR].concat(more), W = [[1236, 264], [1262, 274], [1206, 282], [1290, 268], [1152, 270], [1130, 288], [1222, 296], [1182, 296], [1258, 300]]; P.forEach((h, i) => { const q = W[i % W.length]; S.walk(h, q[0], q[1], () => S.face(h, q[0] < 1215 ? 1 : -1), 2.8); });
              S.later(135, () => S.say([nar('（人跟鬼，擠在同一扇門後面。）')], () => { S.cam(); T.rest(r2); })); })); }); };
        const r2 = () => S.later(40, () => T.next(w3));
        const w3 = () => army() || T.wait(() => c.bossE, () => S.later(60, () => S.say([say('道摩的陰陽大將', '鬼跟人站在一起？三百年前就有人試過了。沒有成功。'), 蒼('那就再試一次。')])));
        void SN; },
      win: () => { KT.dawn = 0.01; return Lx([nar('（天亮了。城門歪了一邊，可是沒有倒。）'), nar('（孫六盛了一碗湯，走到權六面前，放下，又走回來。）'), 權('……太淡。'), 冬('隊長！權六大叔說很好喝！'), 孫('我聽得見。')])(); },
      lose: () => [權('門還在！先退進來！'), 冬('……門是你們的木頭，難怪撞不壞。再來一次！')] } };
  /* 天亮：畫面慢慢變暖變亮 */
  { const d0 = G.drawWorld; G.drawWorld = function () { d0.apply(this, arguments); if (!KT.dawn || SC.id !== 'WAR_MOON') return; KT.dawn = Math.min(1, KT.dawn + 0.01); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = KT.dawn * 0.75; ctx.fillStyle = '#FFE0B0'; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = KT.dawn * 0.16; ctx.fillStyle = '#FFB98A'; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore(); }; }

  /* ---------- 任務 ---------- */
  const quest = (id, k, ch, title, desc, reward, map, giver, wait, short, opts, after, need) => Q.add({ id, ch, title, desc, reward, giver: Object.assign({ map, need }, giver), steps: [{ t: 'fn', map, text: '找' + giver.name, run: (q, done) => G.QSTAGE.scene({ q, map, done, quiet: map !== 'hub_city' }, S => { const V = st()[k];
      if (V && V.won) { V.won = 0; G.SAVE.markDirty(); return after ? S.later(30, () => S.say(after(), () => S.end())) : S.end(); }
      let gone = 0; const n = G.D.scenes[map].nodes[giver.at || 'center'] || [800, 600], x = n[0] + (giver.dx || 0), y = n[1] + (giver.dy || 0); wait(S, x, y); const ask = L => { if (gone || G.DLG.active()) return; S.ask(L, [[opts[0], [], 1], [opts[1], [], 0]], v => { if (!v) return; gone = 1; S.rm('go'); KT.go(k); }); }; S.pt('go', x, y, giver.name, () => ask(short), { obj: null, kind: 'talk' }); S.later(12, () => ask(short)); }) }] });
  quest('kz_mo', 'mo', 4, '七個半', '紅葉河原對面聚了一批人。城裡能拿槍的，只有八個。', { gold: 260, exp: 340 }, 'hub_city',
    { at: 'gate', dx: 70, dy: 40, u: GU, name: '孫六', pid: 'magoroku', lines: () => Lx([孫('劍士。你手上有沒有空？'), 孫('紅葉河原對面聚了一批人，看樣子今天就要過河。'), 蒼('城裡的兵呢？'), 孫('都去雷原抬人了。現在能拿槍的，算上冬馬，只有八個。'), 冬('隊長！我昨天有練！'), 孫('……算七個半。'), ifp('shiro', '……半個，也比沒來的強。'), ifp('shion', '布跟藥我都帶了。受傷了就過來，不要硬撐。')])() },
    (S, x, y) => { S.who(GU, '孫六', x, y, { pid: 'magoroku', face: -1 }); S.who(TM, '冬馬', x + 56, y + 14, { pid: 'toma', face: -1 }); }, [孫('都去雷原抬人了。現在能拿槍的，只有八個。')], ['一起去', '等一下再來'], null, () => DN('c4_m1') && !fell());
  quest('kz_mn', 'mn', 8, '同一扇門', '兩邊要分的米，都堆在月夜城。昨晚，城外的樹上被人掛了黑符。', { gold: 460, exp: 560 }, 'W_R08_01',
    { at: 'center', dx: 90, u: 'n_kagetsuna', name: '景綱', pid: 'kagetsuna', lines: () => [景('山路上有一座舊城，叫月夜城。鹽、木頭，還有兩邊要分的米，現在都堆在那裡。'), 景('昨晚，城外的樹上被人掛了黑符。'), 蒼('他們想把東西燒掉。'), 景('東西一燒，兩邊又會開始吵是誰的錯。……道摩最喜歡這樣。')] },
    (S, x, y) => { S.who('n_kagetsuna', '景綱', x, y, { pid: 'kagetsuna', face: -1 }); }, [景('月夜城的樹上，被人掛了黑符。')], ['今晚我去守', '先準備一下'], () => [景('米一袋都沒少。門要修，木頭兩邊各出一半。')], () => !!(G.SAVE.data.camp && G.SAVE.data.camp.c8 && G.SAVE.data.camp.c8.n) && !fell());
  const memo = (S, x, y) => { S.who(TM, '冬馬', x, y, { pid: 'toma', face: -1 }); }, GT = { at: 'gate', dx: 70, dy: 40, u: TM, name: '冬馬', pid: 'toma' };
  quest('kz_mo2', 'mo', 11, '七個半', '冬馬想起守紅葉河原的那一天。', { gold: 260, exp: 340 }, 'hub_city', Object.assign({ lines: [冬('劍士，你還記得紅葉河原那次嗎？那時候我還只能算半個。')] }, GT), memo, [冬('紅葉河原那次，你還記得嗎？')], ['回想那一天', '等一下再來'], null, () => fell() && DN('hw9') && !DN('kz_mo'));
  quest('kz_mn2', 'mn', 11, '同一扇門', '冬馬想起守月夜城的那一晚。', { gold: 460, exp: 560 }, 'hub_city', Object.assign({ lines: [冬('月夜城那晚的湯，真的很淡。……可是我到現在還記得。')] }, GT), memo, [冬('月夜城那晚的湯，真的很淡。')], ['回想那一天', '等一下再來'], null, () => fell() && DN('hw9') && won('mo') && !DN('kz_mn'));
  /* 景綱在等你（還沒去、或剛打完）的時候，那條路不出堵路、妖怪等事件 */
  { const w0 = G.CAMP.waits; G.CAMP.waits = id => w0(id) || (id === 'W_R08_01' && !fell() && (!!(st().mn || {}).won || !!(Q.avail && Q.avail(Q.by.kz_mn)) || !!Q.active('kz_mn'))); }
  /* 之後：城門邊多了一句話 */
  G.QSTAGE.DECO.push({ map: 'hub_city', when: () => DN('kz_mo') && !fell() && !(Q.avail && (Q.avail(Q.by.c8_s_kota) || Q.active('c8_s_kota'))), who: [[TM, '冬馬', 880, 306, ['隊長叫我去領一支新的槍。不是練習用的那種！'], { pid: 'toma', face: -1 }]] });
  G.QSTAGE.DECO.push({ map: 'hub_city', when: () => DN('kz_mn') && !fell(), who: [[GU, '足輕', 968, 330, ['昨晚跟我一起頂門的那個鬼，叫什麼名字？……我忘了問。'], { face: 1 }]] });
})();
