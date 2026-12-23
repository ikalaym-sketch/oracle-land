/* ==========================================================================
 * 神諭之地 重製版 — 431_tk_kassen.js（天下爭霸合戰：複製自 93_kassen.js）
 * Version : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
 * 舊版    : r3.833.0  (2026-12-23)　天下爭霸：全武將招式特效、切換武將蒼真留場、蒼真換武器、出征統一、布陣站定、頭目走到前線；特效計數卡死修正；上色改走顯示卡
 * 舊版    : r3.827.0  (2026-12-22)　劇情模式水墨介面：對話框、選單、店舖、圖鑑、合戰面板；城內縮放移動修正；百鬼夜行兩隻快妖會停下喘氣
 * 舊版    : r3.826.0  (2026-12-22)　天下爭霸：招式卡與卡面、召喚與隱藏奧義（秘傳試煉）、武將技能分頁、探索用據點自己的地圖與妖怪；電腦後期出兵、買賣；宿場吸引浪人；後期結算與清單畫面加速
 * 舊版    : r3.825.0  (2026-12-21)　天下合戰：拿掉劇情模式介面、城門不變形、補兵輪替修正、雙方援兵、電腦守城與徵兵、戰報細節、調任武將、介面修正
 * 舊版    : r3.824.0  (2026-12-21)　天下爭霸合戰：開戰前全部載好、夥伴可操作（本傳招式）、武將招式接劇情特效、普攻三段、合戰 QA 8 項、蒼真從標題進來看不到修正；r3.825 Playtest_1 修正（存讀檔工程、零回收率、外交先查後付、城主補任、窄畫面排版、合戰器具指令等）；r3.825 天下合戰拿掉本傳左上面板與頭目血條；r3.825 補兵輪替修正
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
  G.TK = G.TK || {}; const K = G.TK.KZ = { on: false, c: null, MAP, UNIT, DEF, KAMON, menu: null };   /* 天下爭霸專用（93 的複本）：不掛 G.KASSEN，本傳合戰不受影響 */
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
  const CAP = () => K.c && K.c.tk ? Math.min(K.c.tk.cap || 40, K.pcap || 40) : 30 + 5 * gu('bar');   /* r3.826：K.pcap＝依裝置速度自動調（每格太慢就降到最少 24） */   /* 天下爭霸：場上上限照天下爭霸（預設 40） */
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
  const early = c => { const sec = Math.floor(c.T / 60); if (sec > 0 && c.ready) { c.rice += sec; G.UI.toast('提早開打・兵糧 +' + sec); } c.T = 0; };
  /* 合戰道具（打怪掉落，身上最多 3 個） */
  const ITEM = { drum: { n: '軍太鼓', c: '鼓', col: '#e3b24a', d: '全軍攻速 +30%（20 秒）' }, sake: { n: '鬼神酒', c: '酒', col: '#e0503c', d: '全軍攻擊 +25%（20 秒）' }, pill: { n: '兵糧丸', c: '丸', col: '#7fd36b', d: '全軍與主角回血 30%' },
    armor: { n: '鐵甲符', c: '甲', col: '#9fc0e8', d: '全軍受傷 −30%（20 秒）' }, smoke: { n: '狼煙', c: '煙', col: '#cfc4b0', d: '敵軍全體緩速（12 秒）' }, powder: { n: '火藥桶', c: '火', col: '#ff8a3c', d: '敵人最密集處大爆炸' } };
  const IK = Object.keys(ITEM);
  /* 軍令（戰中按鈕） */
  const cmdK = () => (gu('cmd') >= 3 ? 1.3 : 1) * (1 + 0.03 * gu('cmd'));
  const ORD = { fix: { n: '全修', cd: 0 }, rain: { n: '火矢雨', g: '矢', cd: 60, cost: 60, aim: 1 }, rally: { n: '太鼓', g: '鼓', cd: 75, cost: 60 }, aid: { n: '狼煙援軍', g: '援', cd: 120, cost: 100, aim: 1 },
    cannon: { n: '大筒齊射', g: '砲', cd: 90, cost: 120, aim: 1 }, ram: { n: '衝車', g: '車', cd: 100, cost: 150, aim: 1 } };   /* r3.307.0：軍略（消耗兵糧、有冷卻；aim＝點選後點地圖） */
  const unlocked = k => (K.c && K.c.tk) ? (K.c.tk.pool[k] || 0) > 0 : P() >= UNIT[k].p || !!(KS().book || {})[k] || (G.CHEAT && G.CHEAT.on.map);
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
    hurt: (d, src) => { d *= (1 - 0.03 * gu('base')) / (1 + 0.09 * c.blv); c.bhp = Math.max(0, c.bhp - d); c.bflash = 8; c.bhT = c.t; if (c.bhp <= 0 && !c.done) lose(c, c.M.gate ? '城門被攻破' : '本陣被攻破'); } });
  const heroT = { hero: 1, get x() { return H.x; }, get y() { return H.y; }, r: 10, alive: () => H.hp > 0, hurt: (d, e) => G.hurtHero(d * 0.8, e ? e.x : H.x) };
  const soldierT = u => ({ x: u.x, y: u.y, r: 14, u, alive: () => u.hp > 0, hurt: (d, e) => hurtUnit(u, d, e) });
  const structT = b => ({ x: b.x, y: b.y, r: b.rot ? 30 : DEF[b.k].hw * HH() + 10, b, alive: () => b.hp > 0, hurt: d => hurtStruct(b, d) });

  /* ---------- 開戰 ---------- */
  /* 天下爭霸：本傳一般地圖當戰場——照可走範圍自動找本陣（左側）、敵軍出口（右側上中下）、行軍路線（格子尋路，只走可走的地方） */
  function autoMap(id, bf) { const d = SC.def, W = d.w || 1700, Hh = d.h || 950, B = bf && bf.length >= 4 ? bf : [60, 60, W - 60, Hh - 60], x0 = B[0], y0 = B[1], x1 = B[2], y1 = B[3], cy = (y0 + y1) / 2;
    const sn = (x, y) => (SC.snap && (SC.snap(x, y, 'open', 300) || SC.snap(x, y, 'walk', 500))) || (SC.walkable(x, y) ? [x, y] : null);
    const bp = sn(x0 + (x1 - x0) * 0.1, cy); if (!bp) return null; const ents = [];
    for (const f of [0.5, 0.22, 0.78]) { const p = sn(x1 - (x1 - x0) * 0.06, y0 + (y1 - y0) * f); if (p && ents.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > 140)) ents.push(p); }
    if (!ents.length) return null; const S = 32, gx = v => Math.round(v / S), key = (i, j) => i + ',' + j, ok = (i, j) => SC.walkable(i * S, j * S);
    const path = (a, b) => { const st = [gx(a[0]), gx(a[1])], go = [gx(b[0]), gx(b[1])], prev = new Map([[key(...st), null]]), Q = [st]; let n = 0;
      while (Q.length && n++ < 20000) { const [i, j] = Q.shift(); if (Math.abs(i - go[0]) <= 1 && Math.abs(j - go[1]) <= 1) { const L = []; let k = key(i, j); while (k) { const [a2, b2] = k.split(',').map(Number); L.push([a2 * S, b2 * S]); k = prev.get(k); } return L.reverse(); }
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const ni = i + di, nj = j + dj, k2 = key(ni, nj); if (prev.has(k2) || ni * S < x0 - 120 || ni * S > x1 + 120 || !ok(ni, nj)) continue; prev.set(k2, key(i, j)); Q.push([ni, nj]); } }
      return null; };
    const routes = ents.map(e => { const P = path(e, bp) || [e, bp], wp = P.filter((q, i) => i > 0 && i < P.length - 3 && i % 6 === 0); return { x: [e[0] - 6, e[0] + 6], y: [e[1] - 6, e[1] + 6], w: 1, path: wp.length ? wp : [[(e[0] + bp[0]) / 2, (e[1] + bp[1]) / 2]] }; });
    return { n: d.n || id, p: 4, auto: 1, base: { x: bp[0], y: bp[1], r: 46 }, banner: [bp[0] + 27, bp[1] - 8], ebanner: ents[0], routes, slots: [], human: ['yaribushi', 'ashiyumi'], yokai: ['akaoni'], boss: 'kagemusha', bossN: '敵將' }; }
  K.autoMap = autoMap;
  K.start = function (w, h) {
    const id = SC.id, M = MAP[id] || (w.tk && (w.tk.sg && G.TK.SG ? G.TK.SG.map(id, w.tk) : autoMap(id, w.tk.bf))); if (!M) return null;   /* 攻城、守城：432 照天下爭霸的城牆排本陣與出口 */ const d = SC.def, i = w.diff.i, tk = w.tk || null, lv = tk ? tk.lv : G.BAL ? Math.round(((G.RPG.effLv && G.RPG.effLv()) || G.RPG.d().lv) * G.BAL.wmul(w.diff)) : G.RPG.d().lv + w.diff.off;   /* r3.472.0：合戰＝主角有效等級 × 難度倍率 */
    const c = { n: '防衛', k: 'war', war: 1, kz: 1, lv, t: 0, h, w, M, id, diff: i, ph: 'prep', T: 3600, wave: 0, rice: 400 + 80 * gu('start'), bhpMax: 1, ulv: {}, blv: 0, rlv: 0, buf: {}, items: [], cdS: {}, endless: w.mode === 'endless', downs0: G.SAVE.data.flags.downs || 0, downs: 0,
      units: [], st: [], bags: [], fx: [], tk, ekamon: tk ? (tk.ekamon || 3) % 8 : (KS().kamon + 3) % 8, kills: 0, wkill: 0, spawnQ: [], cdU: {}, edit: false, gk: 0 };
    c.bhpMax = Math.round(refAtk(c) * 220 * (1 + 0.15 * gu('base'))); c.bhp = c.bhpMax; K.c = c; K.on = true; G.EV.cur = c;
    SC.lock.east = SC.lock.west = '合戰中，無法離開'; SC.auto = false; if (!M.auto) d.obstacles = [];   /* 一般地圖（天下爭霸）保留房屋、河岸等障礙 */
    if (M.auto) { for (const p of d.portals || []) SC.lock[p.id] = '合戰中，無法離開'; for (let i = G.E.length - 1; i >= 0; i--) if (!G.E[i].kz) G.E.splice(i, 1); G.NPC = G.NPC.filter(n => n.allyU); if (G.AMB && G.AMB.list) G.AMB.list.length = 0; }   /* 原本的怪、路人、任務人物先清掉 */
    c.slots = [];   /* r3.307.0：自由建造——建造點改成蓋下去才產生 */
    const all = M.human.concat(M.yokai, [M.boss, 'ninja', 'shikigami'], UK.map(k => UNIT[k].u));
    h.load(all).then(() => { c.ready = 1; });
    if (tk) { c.T = 600; c.rice = 400; c.foeQ = tkFoeQ(c);
      { const b = M.base, sg = tk.sg && G.TK.LIVE.S && G.TK.LIVE.S.sg, L = sg && sg.lines[0]; let x = b.x + (tk.sgSide === 1 ? -90 : 90), y = b.y;   /* 主角站在我方本陣（守城＝牆內、本丸前；攻城、野戰＝本陣前） */
        if (L && tk.sgSide === 1) x = Math.max(G.TK.BAT.LX(L, y) + 140, Math.min(x, b.x - 60)); const p = SC.snap ? SC.snap(x, y, 'open', 200) || SC.snap(x, y, 'walk', 400) : null; if (p) [x, y] = p; H.x = x; H.y = y; SC.cam.x = x; SC.cam.y = y; } if (tk.sg && G.TK.SG) G.TK.SG.setup(c); if (tk.exp) { c.foeQ = []; if (G.ASSET && G.ASSET.enemies) G.ASSET.enemies((tk.exp.yt || []).map(y => y.k).concat(Object.values(TKFOE)));   /* 妖怪圖布陣時先載 */ for (let i = 0; i < (tk.exp.bag || 0) && c.items.length < 3; i++) c.items.push('pill'); } }   /* 探索：兵糧袋＝兵糧丸 */   /* 天下爭霸：布陣 10 秒；敵軍照對方兵力排隊 */
    G.UI.banner(tk ? (tk.title || '野戰') : '合戰　防衛・' + M.n, tk ? (tk.sub || '') : (G.WARP.DIFF ? G.WARP.DIFF[i].n : '') + '・布陣 60 秒（左下「建」選防禦物，點地圖放置）');
    c.obj = () => objText(c); c.step = () => step(c);
    return c;
  };
  function objText(c) { if (c.tk && c.sgm && G.TK.SG) return G.TK.SG.obj(c);
    if (c.tk && c.tk.exp) { const e = c.ex || { w: -1 }, X = c.tk.exp; if (c.ph === 'prep') return '布陣（' + Math.ceil(c.T / 60) + ' 秒）'; if (e.rest) return '整備（' + Math.ceil(e.rest / 60) + ' 秒）'; return (X.trial ? '試煉' : '探索') + '　第 ' + Math.max(1, e.w + 1) + '／' + X.n + ' 波・敵 ' + G.E.filter(q => q.kz && !q.wo && q.st !== 'dead').length; } if (c.tk) { const left = (c.foeQ || []).length + (c.spawnQ || []).length + G.E.filter(e => e.kz && !e.wo && e.st !== 'dead').length; if (c.ph !== 'prep' && !c.sgm) return ''; /* 野戰：人數、時間在上方中間的士氣列 */ const fr = !c.sgm && c.tk.ft0 ? Math.max(0, Math.ceil((FLDT - (G.t - c.tk.ft0)) / 60)) : -1; return c.ph === 'prep' ? '布陣（' + Math.ceil(c.T / 60) + ' 秒）' : '敵軍 ' + left + ' 名' + (fr >= 0 ? '・' + ((fr / 60) | 0) + ':' + String(fr % 60).padStart(2, '0') : ''); } const W = c.endless ? '第 ' + Math.max(1, c.wave) + ' 波（無限）' : '第 ' + Math.max(1, c.wave) + '／8 波';
    if (c.ph === 'prep') return '防衛・布陣（' + Math.ceil(c.T / 60) + ' 秒）'; if (c.ph === 'rest') return '防衛・' + W + ' 結束（休息 ' + Math.ceil(c.T / 60) + ' 秒）';
    if (c.ph === 'wave') return '防衛・' + W + '　守住' + (c.M.gate ? '城門' : '本陣'); return ''; }
  /* 合戰中的提示：頭像列下方一行小字，一次一則；本傳的升級、撿取、任務提示不出現 */
  K.note = function (t, now) { const c = K.c; t = String(t || '').trim(); if (!c || !t || /習得|領悟|學會|經驗|撿|獲得|背包|任務|主線|委託|解鎖|章|升到|升級|存檔|軍功|圖鑑|稱號|無法離開|分身|——|要來了|[！!]$/.test(t)) return; const N = K.NT || (K.NT = { q: [], cur: null }); if ((N.cur && N.cur.t === t) || N.q.includes(t)) return; if (now || /不足|不能|無法|用完|冷卻/.test(t)) { N.cur = { t, u: 100 }; return; } N.q.push(t); if (N.q.length > 3) N.q.shift(); };
  function noteDraw(x0, y) { const N = K.NT; if (!N) return; if (!N.cur || --N.cur.u <= 0) N.cur = N.q.length ? { t: N.q.shift(), u: 110 } : null; if (!N.cur) return; const a = Math.min(1, N.cur.u / 14), fs = 12; ctx.save(); ctx.globalAlpha = a; ctx.font = `900 ${fs * G.FS()}px ${G.FONT_S}`; const w = Math.min(G.LW * 0.62, ctx.measureText(N.cur.t).width + 18); ctx.fillStyle = 'rgba(14,12,10,.72)'; G.rr(x0 - 8, y, w, 21, 6); ctx.fill(); G.txt(N.cur.t, x0, y + 11, fs, '#ffe2a0', 'left', G.FONT_S, 900); ctx.restore(); }
  const FLDT = 5 * 60 * 60;   /* 野戰時限（格） */
  function win(c, why) { if (c.done) return; finishK(c, true, why); }
  function lose(c, why) { if (c.done) return; if (c.endless && c.wave > 8) return finishK(c, true, why + '・撐到第 ' + c.wave + ' 波'); finishK(c, false, why); }
  function finishK(c, ok, why) { if (c.tk) { if (c.done) return; c.rank = ok ? 'win' : ''; c.tkLeft = {}; for (const e of G.E) if (e.kz && !e.wo && e.st !== 'dead' && e.tkK) c.tkLeft[e.tkK] = (c.tkLeft[e.tkK] || 0) + (e.tkGen ? 0 : Math.max(0, Math.min(1, e.hp / (e.hpMax || 1))));   /* 結算前先記下場上還活著的敵兵 */ for (const e of G.E) if (e.kz && e.st !== 'dead') { e.st = 'dead'; e.t = 0; e.hp = 0; } c.res = { ok, t: 420, why }; c.done = true; try { autoKeys(null); } catch (x) {} return; }   /* 出口維持封住：原本打完就解開，站在出口旁的人會走回本傳的城裡 */   /* 天下爭霸：不給本傳獎勵、軍功；結果交給 430 */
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
    c.res = { ok, t: 420 }; G.SAVE.markDirty(); }

  /* ---------- 每格 ---------- */
  /* r3.68.0：結算後 EV 不再呼叫 step → 由 NPCLIFE.step 每格推進倒數、收獎勵、回城 */
  function doneStep(c) { if (c.res && c.res.t > 0) { c.res.t--; if (c.res.t < 100) for (const l of G.LOOT) { l.t = Math.max(l.t, 24); l.x += (H.x - l.x) * 0.3; l.y += (H.y - l.y) * 0.3; }   /* r3.68.0：結算後自動收獎勵、回城 */
        if (c.res.t === 1 && !c.tk && G.HUB && G.HUB.goCity && SC.id === c.id && !SC.trans) (G.HUB.goCityAt ? G.HUB.goCityAt('shigure') : G.HUB.goCity()); } stepUnits(c); }
  { const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0.apply(this, arguments); const c = K.c; if (c && c.done && c.res && c.res.t > 0 && SC.id === c.id) doneStep(c); }; }
  function step(c) {
    if (c.done) return doneStep(c);
    if (c.tk) TKgen.step(c);   /* 天下爭霸：武將上場、士兵跟著武將補上 */
    c.t++; if (c.bflash > 0) c.bflash--;
    if (c.t % 60 === 0) { c.rice += Math.round((c.ph === 'wave' ? 10 : 6 * (gu('rice') >= 3 ? 2 : 1)) * (1 + 0.1 * gu('rice')) * (1 + 0.15 * c.rlv)); c.bhp = Math.min(c.bhpMax, c.bhp + c.bhpMax * (0.0005 * gu('base') * (gu('base') >= 10 ? 3 : 1) + 0.0015 * c.blv)); }   // r3.60.0：兵糧所／本陣回血
    for (const k in c.buf) if (c.buf[k] > 0) c.buf[k]--; for (const k in c.cdS) if (c.cdS[k] > 0) c.cdS[k]--;
    /* 倒下：第 1 次在據點復活（等 10 秒），第 2 次失敗 */
    const dn = (G.SAVE.data.flags.downs || 0) - c.downs0; if (dn > c.downs && c.tk) { c.downs = dn; const hq = c.tk.gens.find(q => q.kind === 'hero'); if (hq) { hq.downT = G.t + 900; hq.downs = (hq.downs || 0) + 1; hq.dx = H.x; hq.dy = H.y; hq.on = false; hq.ref = null; }   /* 天下爭霸：蒼真倒下＝退回本陣重整 15 秒，期間改操作其他武將 */
      c.tk.noHero = 1; K.pos = { x: H.x, y: H.y, hp: 1, hpMax: 1, tkDummy: 1 }; H.inv = 1e9; const b = c.M.base; H.x = b.x + 110; H.y = b.y + 60; if (G.UI.bq) G.UI.bq.length = 0; G.UI.ban = null; G.UI.toast('蒼真 倒下，15 秒後再上陣'); }
    else if (dn > c.downs) { c.downs = dn; if (dn >= 2) return lose(c, '主角第 2 次倒下');
      const b = c.M.base; H.x = b.x + (c.M.gate ? 0 : 110); H.y = b.y + (c.M.gate ? 90 : 60); H.inv = 600; c.reviveT = 600; G.UI.banner('退回' + (c.M.gate ? '城門' : '本陣') + '重整', '10 秒後再上陣・再倒下一次就失敗'); }
    if (c.reviveT > 0) { c.reviveT--; const b = c.M.base; H.x = b.x + (c.M.gate ? 0 : 110); H.y = b.y + (c.M.gate ? 90 : 60); H.act = null; }
    if (c.ph === 'prep' && c.t === 30 && !K.menu && needBr()) K.menu = { k: 'bugyo', tab: 0, pick: needBr(), kz: 1 };   /* r3.308.0：已有 Lv3 以上卻沒選分支 → 先補選 */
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
  /* ---------- 天下爭霸：敵軍隊列 ---------- */
  const TKFOE = { spear: 'yaribushi', shield: 'doma_shield_soldier', bow: 'ashiyumi', gun: 'ashigun', ninja: 'ninja', samurai: 'bushi' };
  function tkFoeQ(c) { const tk = c.tk, Q = []; for (const g of tk.fg || []) { const at = ((G.TK.D.HB[g.n] || {}).at) || ''; if (/^b_/.test(at)) { if (G.BOSS.DEF[at.slice(2)]) G.BOSS.load(at.slice(2)).catch(() => {}); } else if (/^(n|sz|vp|ol|hkb|gd|p)_/.test(at)) G.ANIM.load(at).catch(() => {}); else if (at && G.ASSET && G.ASSET.enemies) G.ASSET.enemies([at]); }   /* 敵將的圖先載 */ for (const k in tk.foe || {}) for (let i = 0; i < tk.foe[k]; i++) for (let j = 0; j < 4; j++) { const sp = foeSpr(c, k); Q.push({ t: (sp && sp.t) || TKFOE[k] || 'yaribushi', at: sp && sp.at, tk: k }); }   /* 1 隊＝4 名 */
    { const ats = [...new Set(Q.map(q => q.at).filter(Boolean))], ts = [...new Set(Q.map(q => q.t))]; for (const a of ats) aliasType(a); if (G.ASSET && G.ASSET.enemies) G.ASSET.enemies(ts.filter(t => !G.enemyUnit(t))); }   /* 兵圖先載 */
    for (let i = Q.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [Q[i], Q[j]] = [Q[j], Q[i]]; }
    (tk.fg || []).slice().reverse().forEach(g => Q.unshift({ t: g.t || 'kagemusha', elite: 1, gen: g.n }));   /* 出征的敵將一開戰就全部上場（帶頭） */
    return Q; }
  function tkWave(c) { c.ph = 'wave'; c.wave++; c.edit = false; K.menu = null; const n = Math.min(c.foeQ.length, 24), M = c.mpTk || c.M;
    c.spawnQ = c.foeQ.splice(0, n).map((q, k) => Object.assign(q, { r: M.routes[k % M.routes.length] }));
    if (c.wave === 1) { G.UI.banner('敵軍來襲', ''); if (!(c.sgm && c.sgm.mine === 0)) { const m = Math.min(CAP() - 3, c.units.filter(u => u.hp > 0).length), L = c.spawnQ.splice(0, m); for (const q of L) { const p = rpt(q.r); spawnFoe(c, q.t, p[0] + R(-40, 40), p[1] + R(-30, 30), q); } } }   /* 開戰時：敵軍先上跟我方一樣多的人 */
    c.qT = 0; c.bq = []; }
  function nextWave(c) { if (c.tk) return tkWave(c); for (const b of c.st) b.rev = 0; c.wave++; if (c.wave > 8 && !c.endless) return win(c, '守住 8 波'); c.ph = 'wave'; c.wkill = 0; c.edit = false; K.menu = null; clearField(c); if (gu('rice') >= 6) { c.rice += 150; G.NUMS.push({ x: c.M.base.x, y: c.M.base.y - 60, v: '兵糧 +150', t: 0 }); }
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
  /* r3.68.0：每波開始清地面——兵糧袋換成兵糧、道具收進道具欄（滿了丟掉）、打壞的防禦物殘骸移除（建造點空出來）、屍體清掉 */
  function clearField(c) { let r = 0, n = 0; for (const b of c.bags) { if (b.got) continue; if (b.it) { if (c.items.length < 3) { c.items.push(b.it); n++; } } else r += 45; } c.bags = []; if (r) { c.rice += r; G.NUMS.push({ x: c.M.base.x, y: c.M.base.y - 40, v: '兵糧 +' + r, t: 0 }); }
    for (const sl of c.slots) if (sl.b && sl.b.hp <= 0) { c.st = c.st.filter(q => q !== sl.b); sl.b = null; } c.slots = c.slots.filter(sl => sl.b); c.st = c.st.filter(b => b.hp > 0);
    c.units = c.units.filter(u => u.hp > 0); G.E = G.E.filter(e => !(e.kz && e.st === 'dead' && !e.wo)); if (n) G.UI.toast('撿回合戰道具 ' + n + ' 個'); }
  /* r3.70.0：梯子打壞 → 從這把梯子上牆的忍者跳到城內地面（之後一般兵也打得到） */
  function jumpDown(L) { for (const e of G.E) { if (e.fromL !== L || e.st === 'dead') continue; let y = e.y + 80; for (let k = 0; k < 12 && !SC.walkable(e.x, y); k++) y += 20; if (!SC.walkable(e.x, y)) continue;
      e.y = y; e.fromL = null; e.stun = Math.max(e.stun || 0, 40); e.alpha = 1; G.FX.push({ k: 'dust', x: e.x, y: e.y, t: 0, life: 22 }); } }
  const wallN = e => !!(e.fromL);   // 爬梯上牆的忍者：遠程（物見櫓、本陣弓手、弓／鐵砲兵）不受黑夜影響也打得到
  /* r3.257.0：月夜城（道摩軍）的精英由封務眾帶隊：第 3 波朱鷺、第 6 波鐵藏、第 8 波玄朔護著大將（無限模式輪流） */
  function fumuQ(M, w) { const FU = G.FUMU; if (!FU || M.boss !== 'doma_general') return {}; const k = w === 3 ? 'toki' : w === 6 ? 'tetsuzo' : w === 8 ? 'gensaku' : FU.KEYS[(w / 3 | 0) % 3]; if (!FU.ok(k)) return {}; G.ASSET.enemies([k]); return { t: k, fk: k }; }
  function pickRoute(M, w) { const L = M.routes.filter(r => (r.w || 1) <= w); return rnd(L); }
  const rpt = r => [Array.isArray(r.x) ? R(r.x[0], r.x[1]) : r.x, Array.isArray(r.y) ? R(r.y[0], r.y[1]) : r.y];
  /* 天下爭霸：敵將——頭目圖集＝本傳頭目（原本招式、本傳頭目血條）；妖怪圖集＝該妖怪（原本招式）；人物圖集＝那張圖當敵人。數值照天下爭霸（統率→生命、武力→攻擊） */
  /* 一隻頭目好幾個人（鎌鼬三兄弟）：天下爭霸只上出征的那一位（名字對得上的那個），其他人收掉 */
  function keepActor(enc, gn) { const L = enc && enc.units; if (!L || L.length < 2 || !gn) return; const m = L.filter(u => u.name && gn.endsWith(u.name)); if (m.length !== 1) return;
    for (const u of L) if (u !== m[0]) { u.hp = 0; u.st = 'dead'; u.alpha = 0; let i = G.E.indexOf(u); if (i >= 0) G.E.splice(i, 1); i = G.NPC.indexOf(u); if (i >= 0) G.NPC.splice(i, 1); }
    enc.units = m; }
  /* 人物、異國兵的圖集當敵人：做一個 e_tkg_<圖集> 對照（動作名照本傳敵人的 walk／attack／hit／death） */
  function aliasType(at) { const u = G.ANIM.get(at); if (!u) { G.ANIM.load(at).catch(() => {}); return null; } const k = 'tkg_' + at;
    if (!G.ANIM.U['e_' + k]) { const X = u.act, KS2 = Object.keys(X), RX = { walk: /walk|run|move|fly|hover|idle/, attack: /attack|atk|normal_1|slash|claw|bite|strike|swipe|swing|cast|skill/, hit: /hurt|hit|stagger/, death: /death|dead|down|fall|die/ }, f = (...ns) => { for (const n of ns) if (X[n]) return X[n]; const r = RX[ns[0]], z = r && KS2.find(n => r.test(n) && X[n].f && X[n].f.length); return z ? X[z] : null; }, w = Object.create(u);   /* 動作名不標準的圖集（b_…、武器圖集）照字面找最像的 */
      const wk = f('walk', 'run', 'idle') || X[KS2[0]]; w.act = Object.assign({}, X, { walk: wk, attack: f('attack', 'atk', 'attack_1', 'slash') || wk, hit: f('hit', 'hurt') || wk, death: f('death', 'dead', 'down', 'fall') || f('hit', 'hurt') || wk }); G.ANIM.U['e_' + k] = w; } return k; }
  K.aliasType = aliasType;
  /* 敵兵整身換成赤色調（圖集每頁做一次；我方維持藍色） */
  const TNT = {}; K.tintU = (u, col) => { if (!u || !u.imgs) return u; const k = u.key + col; if (TNT[k]) return TNT[k]; const w = Object.create(u), cv = []; w.key = u.key + '_r'; w.imgs = u.imgs.map((_, i) => null);
    u.imgs.forEach((_, i) => Object.defineProperty(w.imgs, i, { configurable: true, enumerable: true, get() { if (cv[i]) return cv[i]; const im = u.imgs[i]; if (!im || !(im.naturalWidth || im.width)) return null; const c = document.createElement('canvas'); c.width = im.naturalWidth || im.width; c.height = im.naturalHeight || im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'color'; g.globalAlpha = 0.5; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'destination-in'; g.globalAlpha = 1; g.drawImage(im, 0, 0); c.__k = w.key; if (im.__hs) c.__hs = im.__hs; return (cv[i] = c); } }));
    return (TNT[k] = w); };
  K.foeU = e => { const c = K.c; if (!c || !c.tk || c.tk.exp || !e.tkK || e.tkGen) return null; const u = G.enemyUnit(e.type); return u ? K.tintU(u, '#b0301e') : null; };
  K.foeAdd = (c, k, n) => { if (!c || !c.foeQ) return; for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const sp = foeSpr(c, k); c.foeQ.push({ t: (sp && sp.t) || TKFOE[k] || 'yaribushi', at: sp && sp.at, tk: k }); } };   /* r3.825：敵方援兵（430）加進敵軍隊列 */
  const TT2 = { spear: 'yari', shield: 'tate', bow: 'yumi', gun: 'teppo', ninja: 'nin', samurai: 'musha' };
  /* 敵兵照對方勢力換兵圖（414 的對照：日本、中華、希臘、北歐、吸血鬼、野怪） */
  function foeSpr(c, k) { const W = G.TK.WAR, ef = c.tk.ef; if (!W || !W.sprKey || !ef) return null; const key = W.sprKey(ef, TT2[k]); if (!key) return null; return key.startsWith('e:') ? { t: key.slice(2) } : { at: key }; }
  function tkGenFoe(c, o, x, y) { const HB = G.TK.D.HB, b = HB[o.gen] || {}, at = b.at || '', bid = /^b_/.test(at) ? at.slice(2) : null, B = G.BOSS, st = G.TK.hs(o.gen) || [60, 60, 60];
    const hpK = 0.55 + st[0] / 150, akK = 0.55 + st[1] / 150;
    if (bid && B.DEF[bid]) { 
      const big = !c.tkBig && !(B.enc && !B.enc.done); if (big) c.tkBig = 1;
      c.tkBL = (c.tkBL || 0) + 1; B.load(bid).then(() => { c.tkBL--; if (K.c !== c || c.done) return; const hp = Math.round(refHp(c) * 16 * hpK), atk = Math.round(refAtk(c) * 1.3 * akK);
        const enc = big ? B.start(bid, { x, y, lv: c.lv, sub: '敵將' }) : B.foeStart(bid, { x, y, lv: c.lv, hp, atk, name: o.gen });   /* 第一位頭目類敵將用本傳頭目血條；其他同時上場 */ if (!enc) return; keepActor(enc, o.gen); enc.name = o.gen; enc.tkFoe = 1;
        const n = enc.units.length || 1; for (const u of enc.units) { u.kz = 1; u.hp = u.hpMax = Math.round(hp / n); u.atk = atk; u.tkGen = o.gen; if (c.sgm && c.sgm.mine === 0) u.tkDef = { x: u.x, y: u.y, face: -1 }; if (!big) { u.kzBoss = 1; u.elite = o.gen; } } }).catch(e => { c.tkBL--; console.warn('tk foe boss', e); });
      return null; }
    /* 妖怪圖＝敵人表有的；其他（夥伴、頭目圖集、蒼真的武器圖）＝當敵人用的對照；沒載好就等載好再上場，不再用影武者代替 */
    const at2 = at === 'hero' ? 'w_' + (((G.TK.S.H || {})[o.gen] || {}).w || 'katana') : at, isE = !!(G.ENEMY_IDX && G.ENEMY_IDX[at2]), ok = () => (isE ? (G.enemyUnit(at2) ? at2 : null) : aliasType(at2)), put = t => {
      const e = spawnFoe(c, t || 'kagemusha', x, y, Object.assign({}, o, { gen: null, boss: false, elite: false, tkG: o.gen })); if (!e) return e;
      c.h.elite(e, 1); e.elite = o.gen; e.tkGen = o.gen; e.hp = e.hpMax = Math.round(refHp(c) * 9 * hpK); e.atk = Math.round(refAtk(c) * 1.3 * akK); e.ratio *= 1.15; e._dg = 0; e.delay = Math.min(e.delay || 0, 10); e.kzBoss = 1; if (!isE && !(G.enemyUnit(t) || {}).v2) e.kzh = 0; return e; };
    const t = ok(); if (t) return put(t); c.tkBL = (c.tkBL || 0) + 1; let tr = 0; const go = () => { if (K.c !== c || c.done) { c.tkBL--; return; } const z = ok(); if (z || ++tr > 60) { c.tkBL--; put(z); return; } setTimeout(go, 250); };
    try { Promise.resolve(isE ? G.ASSET.enemies([at2]) : at2.startsWith('w_') && G.ANIM.useWeapon ? G.ANIM.load(at2) : G.ANIM.load(at2)).then(go, go); } catch (x2) { go(); } return null; }
  function spawnFoe(c, t, x, y, o) { o = o || {}; if (c.tk && o.gen) return tkGenFoe(c, o, x, y); if (c.tk && o.at) { const a = aliasType(o.at); if (a) t = a; }   /* 異國兵圖（沒載好就先用日本兵） */ if (o.fk && !G.enemyUnit(o.fk) && (o.fw = (o.fw || 0) + 1) < 20) { G.ASSET.enemies([o.fk]); c.spawnQ.push(o); return null; }   /* 封務眾的圖還沒載好：排回隊尾 */
    if (c.tk && SC.snap && !SC.walkable(x, y)) { const p = SC.snap(x, y, 'open', 200) || SC.snap(x, y, 'walk', 500); if (p) [x, y] = p; }
    const e = G.spawnOni(x, y, 10, c.lv + (o.lvUp || 0), t); if (!e) return null; if (G.FOES && !o.boss) G.FOES.initFoe(e); e.kz = 1; e.ev = 1; if (o.r && o.r.path) { const j = R(-35, 35); e.wpath = o.r.path.map(p => [p[0] + R(-20, 20), p[1] + j]); e.wi = 0; } e.kzh = !/oni$|shikigami/.test(t); e.cd = 40 + Math.random() * 60;
    if (o.elite) { c.h.elite(e, 4); e.elite = '精英'; if (o.fk && G.FUMU) { e.elite = G.FUMU.name(o.fk); G.FUMU.tag(e, o.fk, 0, 1); } }
    if (c.M.foeK) { e.hp = e.hpMax = Math.round(e.hpMax * c.M.foeK); }
    if (o.hpK) { e.hp = e.hpMax = Math.round(e.hpMax * o.hpK); e.atk = Math.round(e.atk * (1 + (o.hpK - 1) * 0.5)); }
    if (o.gen) { e.tkGen = o.gen; e.elite = o.gen; } if (o.tk) e.tkK = o.tk;
    if (o.boss) { c.h.elite(e, 14); e.boss = true; e.elite = o.gen || c.M.bossN; e.ratio = e.ratio / 1.15 * 1.4; e.kzBoss = 1; e.sumT = 300; if (G.BAL && G.BAL.applyBoss) G.BAL.applyBoss(e, 'mini', { keepAtk: 1 }); c.bossE = e; }   /* r3.665.0 頭目契約 */
    return e; }
  /* ---------- 天下爭霸探索／試煉：一般地圖照本傳生怪（可走範圍裡、離本陣遠的地方冒出來），分波，波與波之間整備 3 秒 ---------- */
  function expSpawnPt(c) { const d = SC.def, B = c.M.base; for (let i = 0; i < 60; i++) { const x = R(80, (d.w || 1700) - 80), y = R(60, (d.h || 950) - 40); if (!SC.walkable(x, y) || Math.hypot(x - B.x, y - B.y) < 420 || Math.hypot(x - H.x, y - H.y) < 300) continue; return [x, y]; } return null; }
  /* r3.826：探索、試煉只出本傳原生怪——這張地圖本傳設定的怪（SC.def.foes）；沒設就用同一區其他據點地圖的怪，再沒有才用這一區的妖怪兵表。
   * 山賊作亂的巢穴出本傳的山賊。不出天下爭霸的兵種士兵。強度另照 TKS.wild（天下爭霸設定）。 */
  const BANDIT = ['bandit_knife', 'bandit_axe', 'bandit_archer', 'nobushi'], BANDIT_E = 'bandit_leader';
  function expFoes(c) { const X = c.tk.exp; if (X.F) return X.F; let L = [];
    if (X.kind === 'bandit' && X.rb) L = BANDIT.slice();
    else { const ok = t => typeof t === 'string' && !/^(yaribushi|ashiyumi|ashigun|doma_shield_soldier|bushi|ninja)$/.test(t);   /* 本傳合戰的足輕不算野怪 */
      L = (SC.def.foes || []).filter(ok); if (!L.length) L = (X.rf || []).filter(ok); if (!L.length) L = (X.yt || []).map(y => y.k).filter(ok); if (!L.length) L = ['akaoni', 'kodama', 'gaki']; }
    X.F = L; X.E = X.kind === 'bandit' && X.rb ? [BANDIT_E] : L.filter(t => G.FOES && /giant|armor/.test(G.FOES.classOf(t)));
    if (!X.E.length) X.E = L.slice(); if (G.ASSET && G.ASSET.enemies) Promise.resolve(G.ASSET.enemies(L.concat(X.E))).catch(() => 0); return L; }
  K.expFoes = expFoes;
  const expPut = e => { if (e && e.hp > 0) K.TKS.put(e, K.TKS.wild(e)); return e; };   /* 冒出來就套天下爭霸野怪數值（不等每 15 格的掃描） */
  function expWave(c) { const X = c.tk.exp, w = ++c.ex.w, last = w === X.n - 1, L = expFoes(c);
    const put = (t, o) => { if (!G.enemyUnit(t) && (c.ex.miss = (c.ex.miss || 0) + 1) < 400) { (c.ex.late = c.ex.late || []).push([t, o]); return; } const p = expSpawnPt(c); if (p) expPut(spawnFoe(c, t, p[0], p[1], Object.assign({ tk: 'yk' }, o || {}))); };   /* 圖還沒到：晚一點再冒 */
    const n = Math.min(G.TK.LIVE && G.TK.LIVE.mob() ? 24 : 32, X.trial ? 10 + w * 2 + (X.lv || 1) * 2 : 10 + w * 2); for (let i = 0; i < n; i++) put(L[(i + w * 3) % L.length]);   /* 輪流出這張圖的每一種怪 */
    if (last) { const ne = 1 + (X.trial && (X.lv || 1) >= 3 ? 1 : 0); for (let i = 0; i < ne; i++) put(X.E[(i + w) % X.E.length], (X.rb || X.trial) && !i ? { boss: true } : { elite: 1 }); }   /* 最後一波：精英（巢穴、試煉＝頭目） */
    G.UI.banner(X.trial ? '試煉　第 ' + (w + 1) + '／' + X.n + ' 波' : '第 ' + (w + 1) + '／' + X.n + ' 波', ''); }
  function expStep(c) { const X = c.tk.exp, e = c.ex || (c.ex = { w: -1, rest: 0, t: 0 }); if (++e.t > (X.n * 110 + 60) * 60) return lose(c, '時間到');   /* 探索時間到＝撤退（照清掉的波數算） */ if (e.w < 0) return expWave(c);
    if (e.late && e.late.length && G.t % 30 === 0) { const L = e.late; e.late = []; for (const [t, o] of L) { if (!G.enemyUnit(t) && (e.miss = (e.miss || 0) + 1) < 400) { e.late.push([t, o]); continue; } const p = expSpawnPt(c); if (p) expPut(spawnFoe(c, t, p[0], p[1], Object.assign({ tk: 'yk' }, o || {}))); } }
    const al = G.E.filter(q => q.kz && !q.wo && q.st !== 'dead').length; if (al || (e.late && e.late.length)) return;
    if (e.w >= X.n - 1) return win(c, X.trial ? '試煉通過' : '清除完成');
    if (!e.rest) { e.rest = 180; const k = (X.heal || 0.3) / 2; for (const u of c.units) if (u.hp > 0) u.hp = Math.min(u.hpMax, u.hp + u.hpMax * k); for (const q of c.tk.gens) { const r = q.ref; if (!r) continue; if (r === H) H.hp = Math.min(H.hpMax, H.hp + H.hpMax * k); else if (r.units) { for (const u of r.units) if (u.hp > 0) u.hp = Math.min(u.hpMax, u.hp + u.hpMax * k); } else if (r.hp > 0) r.hp = Math.min(r.hpMax, r.hp + r.hpMax * k); }
      G.UI.toast('整備　3 秒後下一波'); }
    if (--e.rest <= 0) { e.rest = 0; expWave(c); } }
  K.expBag = () => { const c = K.c, X = c && c.tk && c.tk.exp; if (!X || c.done) return '不是探索'; if (!(X.bag > 0)) return '兵糧袋用完了'; X.bag--; for (const u of c.units) if (u.hp > 0) u.hp = Math.min(u.hpMax, u.hp + u.hpMax * 0.25); H.hp = Math.min(H.hpMax, H.hp + H.hpMax * 0.25); G.UI.toast('兵糧袋：全軍回復'); return null; };
  function waveStep(c) { if (!c.ready) return; c.qT--; if (c.tk && c.tk.exp) { if (c.ph === 'wave') expStep(c); return; }
    if (c.tk) { const al = G.E.filter(e => e.kz && !e.wo && e.st !== 'dead').length, sg0 = c.sgm && c.sgm.mine === 0; c.tkQ = (c.tkQ || 0) + 1;   /* 天下爭霸：每 40 格補 4 名、場上人數上限跟我方一樣（守城的敵軍由 432 站位） */
      if (!c.spawnQ.length && c.foeQ.length) tkWave(c);
      if (!sg0 && c.spawnQ.length && c.tkQ % 40 === 0 && al < CAP() - 3) { const L = c.spawnQ.splice(0, 4), r = L[0].r; for (const q of L) { if (!q.gen) q.r = r; const p = rpt(q.r); spawnFoe(c, q.t, p[0], p[1], q); } }
      if (!c.spawnQ.length && !c.foeQ.length && !al && !c.tkBL) return win(c, '敵軍潰散'); return; }
    /* r3.340.0：分批出兵——每批 3／4／5 隻（第 1～3／4～6／7 波起）、同一批走同一條路；場上死光就馬上出下一批，否則每 10 秒一批；場上滿 26 隻（無限 32）先停。一批內每 10 格出 1 隻 */
    if (c.bq && c.bq.length) { if (--c.bqT <= 0) { const q = c.bq.shift(), p = rpt(q.r); spawnFoe(c, q.t, p[0], p[1], q); c.bqT = 6; } }   /* r3.358.0：批內 10→6 格 */
    else if (c.spawnQ.length) { const alive = G.E.filter(e => e.kz && !e.wo && e.st !== 'dead').length;
      if (alive < Math.min(c.endless ? 40 : 32, c.tk ? (K.pcap || 40) - 4 : 99) && (alive === 0 || c.qT <= 0)) { const B = c.wave <= 3 ? 4 : c.wave <= 6 ? 5 : 6, L = c.spawnQ.splice(0, B), r = L[0].r; for (const q of L) if (!q.boss && !q.fk) q.r = r; c.bq = L; c.bqT = 0; c.qT = 300; } }   /* r3.358.0：出兵加快——每批 4／5／6、5 秒一批、場上上限 32（無盡 40） */
    /* 敵大將：陰陽大將召喚紙人 */
    const b = c.bossE; if (b && b.st !== 'dead' && (b.type === 'doma_ritualist' || b.type === 'doma_general') && --b.sumT <= 0) { b.sumT = 480; for (let k = 0; k < 2; k++) spawnFoe(c, 'shikigami', b.x + R(-60, 60), b.y + R(-20, 20)); G.UI.toast('陰陽大將召喚紙人'); }
    if (c.bossE && c.bossE.st === 'dead') { c.gk += 120; if (!c.endless) return win(c, '打倒' + c.M.bossN + '・軍功 +120'); c.bossE = null; G.UI.banner('打倒' + c.M.bossN, '軍功 +120・無限防衛繼續'); }
    /* 梯子出忍者 */
    for (const e of G.E) if (e.wo === 'ladder' && e.st !== 'dead' && --e.sT <= 0) { e.sT = 360; if (G.E.filter(q => q.fromL === e && q.st !== 'dead').length < 3) { const n = spawnFoe(c, 'ninja', e.x + R(-10, 10), e.y + 8); if (n) n.fromL = e; } }
    if (!c.spawnQ.length && !(c.bq && c.bq.length) && !G.E.some(e => e.kz && !e.wo && e.st !== 'dead')) { G.E.forEach(e => { if (e.wo && e.wo !== 'ladder' && e.wo !== 'ecannon' && e.st !== 'dead') { e.hp = 0; e.st = 'dead'; e.t = 0; } });
      c.gk += 30 + c.wave * 8 + (c.endless ? Math.max(0, c.wave - 8) * 6 : 0); if (c.wave >= 8 && !c.endless) return win(c, '守住 8 波'); c.ph = 'rest'; c.T = 3600; if (gu('eng') >= 6) for (const b of c.st) if (b.hp > 0) b.hp = Math.min(b.hpMax, b.hp + b.hpMax * 0.5); G.UI.toast('第 ' + c.wave + ' 波擊退・軍功 +' + (30 + c.wave * 8) + '・休息 ' + (c.T / 60) + ' 秒（可修理／建造／強化）'); } }

  /* ---------- 敵人 AI：打主角交給原本邏輯；否則打兵、防禦物、據點 ---------- */
  const oni0 = G.oniStep;
  /* 野戰布陣：敵將在敵陣站定、不出手，我方也不會自己衝過去（原本 10 秒布陣內雙方武將先打完，開戰前同伴已經倒地）；玩家靠近敵將就直接開戰 */
  const prepHold = (c, e) => { if (!(c.tk && c.ph === 'prep' && !c.sgm && !c.done && e.kz && e.tkGen && e.st !== 'dead')) { if (e.tkHold) e.tkHold = 0; return false; }
    if (!e.tkHold) { e.tkHold = 1; e.hx9 = e.x; e.hy9 = e.y; e.st = 'walk'; e.mv = null; if (e.bb) try { G.BOSS.api.play(e, 'idle', true); } catch (x) {} } e.t++; e.x = e.hx9; e.y = e.hy9; e.kb = 0;
    if (e.bb) e.at += 1000 / 60; else { const u = G.enemyUnit(e.type); if (u && u.act.idle && !u.v2 && !(e._an && e._an.u > G.t + 2)) e._an = { n: 'idle', t0: e._an ? e._an.t0 : G.t, u: G.t + 30 }; }
    const o = K.pos || H; if (c.ready && Math.hypot(o.x - e.x, o.y - e.y) < 460) c.T = 0; return true; };
  G.oniStep = function (e) { if (!K.c) return oni0(e); if ((e.tkGen || e.tkHold) && prepHold(K.c, e)) return; if (!e.kz || e.bb || K.c.done) { if (e.wo) return objStep(e); return oni0(e); } if (e.wo) return objStep(e); K.fm = 1; try { return foeStep(K.c, e); } finally { K.fm = 0; } };
  /* r3.467.0：拒馬門口——主角、士兵照常走過；敵人移動時門口段仍算障礙（只在敵人移動那一刻判斷） */
  const gateHit = (c, x, y) => c.st.some(b => b.gate && b.hp > 0 && b.gpoly && G.inPoly(x, y, b.gpoly));
  { const wk0 = SC.walkable.bind(SC); SC.walkable = function (x, y) { if (K.fm && K.c && !K.c.done && gateHit(K.c, x, y)) return false; return wk0.apply(SC, arguments); }; }
  /* 天下爭霸：兵種照 tkK（異國兵的圖也分得出遠近）；出手間隔、步速、射程、補兵、回本陣都跟我方兵一樣 */
  const tkU = (c, e) => (c && c.tk && e.tkK && !e.tkGen ? UNIT[e.tkK] || null : null), isR = e => { const U = K.c && tkU(K.c, e); if (!U && e.tkGen && !e.bb && K.c && K.c.tk) return e.tkRg === undefined ? (e.tkRg = !!atkRg({ n: e.tkGen })) : e.tkRg; return U ? !!U.rg : RANGED.has(e.type); };
  K.isR = isR;
  function pick(c, e) { return c.sgm && G.TK.SG ? G.TK.SG.pick(c, e, pick0) : pick0(c, e); }   /* 攻城戰：有牆擋就改走破口／雲梯、打牆，守方守在牆後 */
  /* 天下爭霸：敵兵找目標——最近的我方兵、武將都打；同一位武將最多被四名敵兵圍（跟我方士兵打敵將一樣會圍上去）（原本武將靠近敵人才被固定扣血，這裡取代） */
  const genU = c => { const L = []; for (const q of c.tk.gens || []) { const r = q.ref; if (!r || r === H || q.downT) continue; if (r.units) { for (const u of r.units) if (u.hp > 0 && u.st !== 'dead') L.push(u); } else if (r.hp > 0 && r.st !== 'dead' && r.st !== 'down') L.push(r); } return L; };
  function pickTk(c, e) { const heroOk = H.hp > 0 && !(c.reviveT > 0) && !K.pos, dh = heroOk ? Math.hypot(H.x - e.x, (H.y - e.y) * 1.4) : 1e9; let b = null, bd = 1e9, g = 0;
    for (const u of c.units) { if (u.hp <= 0) continue; const d = dist(u, e); if (d < bd) { bd = d; b = u; g = 0; } }
    for (const o of genU(c)) { const d = dist(o, e); if (d < bd && G.E.reduce((a, z) => a + (z !== e && z.kz && z.st !== 'dead' && z.kt && z.kt.gen === o ? 1 : 0), 0) < 4) { bd = d; b = o; g = 1; } }
    if (heroOk && dh < Math.min(190, bd + 40)) return null; if (!b || bd > 1100) return undefined; if (!g) return soldierT(b);
    return { gen: b, get x() { return b.x; }, get y() { return b.y; }, r: 14, alive: () => b.hp > 0 && b.st !== 'dead' && b.st !== 'down', hurt: (d, z) => G.TK.SG.hurtOurs(c, b, d, z) }; }
  function pick0(c, e) { if (c.tk && !(c.sgm && c.sgm.mine === 0)) { const r = pickTk(c, e); if (r !== undefined) return r; }
    const dh = Math.hypot(H.x - e.x, (H.y - e.y) * 1.4), heroOk = H.hp > 0 && !(c.reviveT > 0) && !K.pos;   /* 操作別的武將時，主角不在場上 */
    /* r3.468.0：不再優先打主角——身邊有士兵時，先打比主角近（或差不多近）的士兵；遠程也先射射程內的士兵 */
    let su = null, sd = 1e9; const full = u => !c.tk && G.SLOT && G.SLOT.count({ u })[isR(e) ? 1 : 0] >= (isR(e) ? 1 : 2) && !(e.kt && e.kt.u === u);   /* r3.470.0：名額滿的士兵先跳過，改找別人 */
    for (const u of c.units) { if (u.hp <= 0 || full(u)) continue; const d = dist(u, e); if (d < sd) { sd = d; su = u; } }
    { const sw = G.SUPT && G.SUPT.near(e, Math.min(su ? sd + 20 : 1e9, heroOk ? dh + 40 : 1e9), isR(e) ? 250 : 160); if (sw) return sw; }   /* r3.471.0：支援頭目、召喚英靈也會被打 */
    if (isR(e)) { if (su && sd < 250 && (sd < dh || !heroOk || dh > 250)) return soldierT(su); if (heroOk && dh > 90 && dh < 250) return heroT; }   /* 弓、鐵砲兵 */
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
    const T = e.kt, tU = tkU(c, e);
    if (tU && !c.done) { if (!e.tkRet && e.hp < e.hpMax * 0.15) e.tkRet = 1; else if (e.tkRet && e.hp >= e.hpMax * 0.8) e.tkRet = 0;   /* 敵兵殘血也會回自己的本陣休息（跟我方「穩健」一樣） */
      if (e.tkRet) { const B = c.tkEB || (c.tkEB = TKgen.foeBase(c)), dx = B[0] + ((e.ph | 0) % 5 - 2) * 26 - e.x, dy = B[1] + ((e.ph | 0) % 3 - 1) * 22 - e.y, d = Math.hypot(dx, dy); if (c.sgm && G.TK.SG && G.TK.SG.blocked(c, e, B[0], B[1])) e.tkRet = 2;
        if (e.tkRet === 1) { e.t++; if (e.flash > 0) e.flash--; e.kb = 0; if (e.st === 'atk') { e.st = 'walk'; e.t = 0; } if (d > 30) { e.face = Math.sign(dx) || e.face; G.tryMove(e, dx / d * tU.sp, dy / d * tU.sp * 0.75); } else e.hp = Math.min(e.hpMax, e.hp + e.hpMax * 0.0005); return; } } }
    if (!T) return oni0(e);
    e.t++; if (e.flash > 0) e.flash--;
    if (T.mp) { if (e.st === 'atk') { e.st = 'walk'; e.t = 0; } const mx = T.x - e.x, my = T.y - e.y; if (Math.abs(mx) > 4) e.face = Math.sign(mx); if (Math.hypot(mx, my) > 8) G.tryMove(e, Math.abs(mx) > 4 ? Math.sign(mx) * 1.05 : 0, Math.abs(my) > 6 ? Math.sign(my) * 0.65 : 0); if (T.cross) T.cross(e); return; }   /* 攻城戰：走到破口、雲梯腳、守位 */
    if (e.kb) { const nx = e.x + e.kb; if (SC.walkable(nx, e.y)) e.x = nx; e.kb *= 0.8; if (Math.abs(e.kb) < 0.2) e.kb = 0; }
    G.enemyDebStep && G.enemyDebStep(e);
    if (T.push) { const r = T.push, sl = e.slot | 0; e.x += (r.x - r.face * (60 + (sl % 2) * 26) - e.x) * 0.25; e.y += (r.y + (sl < 2 ? -14 : 14) - e.y) * 0.25; e.face = r.face; e.st = 'walk'; return; }
    const rg = isR(e), bx = G.bodyX(e), reach = tU ? (rg ? tU.reach : tU.reach + (T.r || 14)) : rg ? 230 : (T.r || 20) + 34 + bx, dx = T.x - e.x, dy = T.y - e.y, dd = Math.hypot(dx, dy * 1.4);
    const slow = abatisSlow(c, e);
    let wp = null; if (T.base && e.wpath) { const B = c.M.base; while (e.wi < e.wpath.length) { const q = e.wpath[e.wi]; if (Math.hypot(q[0] - e.x, (q[1] - e.y) * 1.4) < 50 || Math.hypot(e.x - B.x, (e.y - B.y) * 1.4) < Math.hypot(q[0] - B.x, (q[1] - B.y) * 1.4)) e.wi++; else break; } if (e.wi < e.wpath.length) wp = e.wpath[e.wi]; }   /* r3.308.0：還沒到本陣前沿路線走 */
    if (e.st === 'walk' && wp) { const mx = wp[0] - e.x, my = wp[1] - e.y; if (Math.abs(mx) > 4) e.face = Math.sign(mx); e.cd--; const sp = (e.sm ? 1.25 : 1.05) * (e.db && e.db.slow ? 0.5 : 1) * slow; G.tryMove(e, Math.abs(mx) > 4 ? Math.sign(mx) * sp : 0, Math.abs(my) > 6 ? Math.sign(my) * sp * 0.6 : 0); }
    else if (e.st === 'walk') { if (Math.abs(dx) > 4) e.face = Math.sign(dx); e.cd--;
      if (dd <= reach) { if (e.cd <= 0 && ((tU && T.u) || !G.SLOT || G.SLOT.ok(e, T, rg))) { e.st = 'atk'; e.t = 0; e.atkHit = false; const r = e.u0 || (e.u0 = G.enemyUnit(e.type)), rec = r && (r.act.attack || r.act.atk); e.atkMs = tU ? (rec ? Math.max(500, A.dur(rec)) * (r.v2 ? 1 : 1.25) : 1000) : (rec ? Math.max(600, A.dur(rec)) : 966) * 1.6 * (e._cwu || 1); } }
      else if (tU || (c.tk && e.tkGen)) { const d9 = Math.hypot(dx, dy) || 1, sp9 = tU ? tU.sp : 2.0; G.tryMove(e, dx / d9 * sp9 * slow, dy / d9 * sp9 * 0.75 * slow); }
      else { const sp = (e.sm ? 1.25 : 1.05) * (e.db && e.db.slow ? 0.5 : 1) * slow; G.tryMove(e, Math.abs(dx) > 4 ? Math.sign(dx) * sp : 0, Math.abs(dy) > 6 ? Math.sign(dy) * sp * 0.6 : 0); } }
    else if (e.st === 'atk') { const ms = e.t * TK;
      if (!e.atkHit && ms >= e.atkMs * (rg ? sT(e.type, 0.48) : 0.48)) { e.atkHit = true; if (T.alive() && dd <= reach * 1.3) { const sm = e.smoke > 0 ? 0 : 1; if (c.tk && e.tkGen) { const q9 = TKgen.fq(c, e); e._rq = ((e._rq === undefined ? -1 : e._rq) + 1) % 3; try { if (rg) FXK.bolt(q9)(e, { x: T.x, y: T.y }); else FXK.swing(q9)(e, [{ x: T.x, y: T.y }]); } catch (x) {} } else if (rg) { const o = sxy(e.type, e, e.ratio); tracer(o[0], o[1], T.x, T.y - 18, e.type === 'ashigun' ? 'gun' : 'arrow'); }
          T.hurt(e.atk * sm * (T.base || T.hero ? 1 : 1.2), e); if (!rg) G.FX.push({ k: 'dust', x: T.x, y: T.y, t: 0, life: 16 }); } }
      if (ms >= e.atkMs) { e.st = 'walk'; e.t = 0; e.cd = tU ? (tU.rel ? tU.rel : e.tkK === 'ninja' ? 26 : e.tkK === 'bow' ? 70 : 46) : c.tk && e.tkGen ? 40 + Math.random() * 12 : (60 + Math.random() * 60) * (e._cit || 1); } }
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
    for (let k = 0; k < 4; k++) { const f = spawnFoe(c, rnd(['yaribushi', 'doma_spear_soldier']), p[0] + R(-40, 40), p[1]); if (f) { f.ram = e; f.slot = k; } } G.UI.toast('破城槌出現！打倒推槌的兵就會停'); }
  function spawnCart(c) { const r = c.M.routes[0], p = rpt(r), e = spawnObj(c, 'cart', p[0], p[1] - 10, refHp(c) * 4); if (!e) return;
    for (let k = 0; k < 2; k++) { const f = spawnFoe(c, 'ashigun', p[0] + R(30, 70), p[1] + (k ? 18 : -18)); if (f) f.cart = e; } G.UI.toast('竹束車推進：正面打不到後面的鐵砲兵'); }
  function spawnLadder(c, p) { const e = spawnObj(c, 'ladder', p[0], p[1], 3, { hits: 3, sT: 60 }); }
  function objStep(e) { const c = K.c; e.kb = 0; if (e.st === 'hurt') { e.st = 'walk'; } if (e.flash > 0) e.flash--; e.t++;
    if (e.st === 'dead') { if (e.hold === undefined) e.hold = 60; e.alpha = Math.max(0, 1 - Math.max(0, e.t - e.hold) / 40); return; }
    if (!c || c.done) return;
    const B = baseObj(c);
    if (e.wo === 'ram') { const pushers = G.E.filter(q => q.ram === e && q.st !== 'dead' && q.kt && q.kt.push).length; const dx = B.x - e.x, dy = B.y + 20 - e.y, d = Math.hypot(dx, dy);
      if (d > 70) { if (pushers) { const sp = 0.32 + 0.06 * pushers; e.x += dx / d * sp; e.y += dy / d * sp; e.face = Math.sign(dx) || 1; e.mv = 1; } else e.mv = 0; }
      else { e.mv = 0; if (pushers && (e.hitT = (e.hitT || 0) + 1) % 120 === 0) { B.hurt(c.bhpMax * 0.04 * (1 + c.diff * 0.15), e); SC.shake = 3; G.FX.push({ k: 'dust', x: B.x, y: B.y + 10, t: 0, life: 20 }); } } }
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
  G.damageOni = function (e, mult, big, fc, opt) { if (!K.c) return dmg0(e, mult, big, fc, opt);   /* 不是天下爭霸的仗：交給 93 */
    if (e.wo === 'ladder') { if (e.st === 'dead') return; e.flash = 8; e.hits--; e.hp = Math.max(0, e.hits); if (e.hits <= 0) { e.st = 'dead'; e.t = 0; G.UI.toast('攻城梯被打壞・牆上的忍者跳下來了'); jumpDown(e); } return; }
    if (e.cart && e.cart.st !== 'dead' && e.cart.hp > 0) { const ax = opt && opt.party ? (opt.src ? opt.src.x : e.x - opt.party.face * 50) : H.x; if ((ax - e.cart.x) * e.cart.face > 0) { mult *= 0.15; if (G.t % 20 === 0) G.NUMS.push({ x: e.x, y: e.y - HH() * S(e.y) - 14, v: '擋', t: 0 }); } }
    const was = e.st; dmg0(e, mult, big, fc, opt);
    if (e.kz && e.st === 'dead' && was !== 'dead' && K.c && !K.c.done && !e.wo) { const c = K.c; c.rice += Math.round(e.elite ? 60 + (gu('rice') >= 10 ? 50 : 0) : 18); c.kills++; if (e.elite) c.gk += 3; if (Math.random() < 0.14 || (e.elite && gu('loot') >= 3)) c.bags.push({ x: e.x, y: e.y, t: 0 });
      if (Math.random() < (e.kzBoss ? 1 : e.elite ? 0.35 : 0.04) * (gu('loot') >= 6 ? 2 : 1) || (gu('loot') >= 10 && (e.kzBoss || e.boss))) c.bags.push({ x: e.x + 12, y: e.y + 4, t: 0, it: rnd(IK) }); }   // r3.60.0：合戰道具
  };

  /* ---------- 我方兵 ---------- */
  function dispatch(c, k, free) { const U = UNIT[k], L = lvU(k), n = 4 + (L >= 5 ? 1 : 0) + (L >= 10 ? 1 : 0) + (ulv(c, k) >= 3 ? 1 : 0) + (gu('bar') >= 10 ? 1 : 0), cap = CAP() + (free ? 6 : 0) - c.units.filter(u => u.hp > 0).length;   // r3.60.0：上限 30（兵舍 +10／級）、一隊 4～6 人
    if (c.tk && !free) { if (!((c.tk.pool[k] || 0) > 0)) return; if ((c.cdU[k] || 0) > 0) return; if (cap <= 0) return G.UI.toast('兵力已滿'); c.tk.pool[k]--; c.tk.out[k] = (c.tk.out[k] || 0) + 1; free = 1; c.cdU[k] = Math.round(U.cd * 0.5); }   /* 天下爭霸：一次出一隊（扣天下爭霸的兵），不花兵糧 */
    if (!free) { if (!unlocked(k)) return G.UI.toast(U.n + '尚未解鎖'); if ((c.cdU[k] || 0) > 0) return; if (c.rice < uRice(k)) return G.UI.toast('兵糧不足'); } if (cap <= 0) return G.UI.toast('兵力已滿（最多 ' + CAP() + ' 名）');
    if (!free) { c.rice -= uRice(k); c.cdU[k] = Math.round(U.cd * (1 - 0.04 * gu('drill')) * (gu('drill') >= 6 ? 0.75 : 1) * (gu('bar') >= 3 ? 0.8 : 1)); if (gu('drill') >= 10) c.buf.aspd10 = c.t + 600; } const B = c.M.base, mh = uHp(c, k), ma = uAtk(c, k), sq = { k, i: (c.sqN = (c.sqN || 0) + 1), ord: K.ordAll && K.ordAll !== 'hold' ? K.ordAll : 'atk' };
    for (let j = 0; j < Math.min(n, cap); j++) { let x = B.x + (c.M.gate ? R(-60, 60) : R(60, 110)), y = B.y + (c.M.gate ? R(60, 100) : R(20, 70)); if (c.tk && SC.snap && !SC.walkable(x, y)) { const p = SC.snap(x, y, 'open', 160) || SC.snap(x, y, 'walk', 400) || [B.x, B.y]; x = p[0]; y = p[1]; }   /* 花圃、水邊不能站：挪到最近的可走處 */
      c.units.push({ k, U, sq, j, x, y, face: c.M.gate ? 1 : 1, hp: refAtk(c) * U.hp * HPK * mh, hpMax: refAtk(c) * U.hp * HPK * mh, atkK: U.atk * ma, inv: gu('drill') >= 3 ? 180 : 0, st: 'walk', t: 0, cd: 30 + j * 25, ph: Math.random() * 999, alpha: 0 }); }
    if (!free) G.UI.toast('出兵：' + U.n + ' Lv' + L + (ulv(c, k) ? '・強化 +' + ulv(c, k) : '')); return sq; }
  K.dispatch = k => K.c && dispatch(K.c, k);
  /* 432 攻城戰用的內部函式 */
  K.I = { hurtUnit: (u, d, e) => hurtUnit(u, d, e), refHp: c => refHp(c), refAtk: c => refAtk(c), spawnFoe: (c, t, x, y, o) => spawnFoe(c, t, x, y, o), spawnObj: (c, k, x, y, hp, o) => spawnObj(c, k, x, y, hp, o),
    tracer: (a, b, x, y, k) => tracer(a, b, x, y, k), win: (c, w) => win(c, w), lose: (c, w) => lose(c, w), breakStruct: (c, b) => breakStruct(c, b),
    addSt: (c, k, x, y, r) => { const D = DEF[k]; if (!D) return null; const hp = hbOf(c, k) * bgK(k, 'hp', 0), sl = { i: -1, x, y, b: null }, b = sl.b = { k, sl, x, y, hp: hp * (r || 1), hpMax: hp, t: 0, lv: lvD(k), up: 0, rot: 0, wall: null, inv: 0, tkSG: 1 }; c.st.push(b); obst(b, true); return b; } };
  K.plate = () => { const c = K.c, q = c && c.tk && c.tk.gens.find(g => g.on), u = K.pos; if (!q || !u || q.ref === H) return null; const hm = u.hpMax || 1;
    return { nm: q.n, hp: Math.max(0, u.hp), hpMax: hm, port: (x, y, s) => TK0().PORT.draw(q.n, x, y, s, s) }; };
  /* 26 頭目招式打得到我方士兵（敵將是本傳頭目時） */
  /* 敵方頭目瞄準誰：最近的我方武將（600 內），沒有就最近的士兵——原本只認主角，主角不在附近就對空氣放招 */
  const uW = u => u._bw || (u._bw = { get x() { return u.x; }, get y() { return u.y; }, get hp() { return u.hp; }, get hpMax() { return u.hpMax; }, get st() { return u.st; }, face: 1, tkU: u });
  G.BOSS.tkTgt = e => { const c = K.c; if (!c || !c.tk || c.done || !(e.enc && e.enc.foe) || !(G.TK.LIVE && G.TK.LIVE.on)) return null; const o0 = e._tkT; if (o0 && e._tkTT > G.t && o0.hp > 0 && o0.st !== 'dead' && o0.st !== 'down') return o0; e._tkTT = G.t + 80; let b = null, bd = 600; for (const g of genU(c).concat(H.hp > 0 && !K.pos ? [H] : [])) { if (!(g.hp > 0) || g.st === 'down' || g.st === 'dead') continue; const d = Math.hypot(g.x - e.x, (g.y - e.y) * 1.4); if (d < bd) { bd = d; b = g; } }
    if (!b) { bd = 1e9; for (const u of c.units) { if (u.hp <= 0) continue; const d = Math.hypot(u.x - e.x, (u.y - e.y) * 1.4); if (d < bd) { bd = d; b = uW(u); } } } return (e._tkT = b); };
  G.BOSS.whoX = () => { const c = K.c; if (!c || !c.tk || c.done) return []; const L = []; for (const u of c.units) if (u.hp > 0) L.push({ x: u.x, y: u.y, tkU: u }); return L; };
  G.BOSS.hurtX = (u, d, e, m) => { if (K.c && K.c.tk && e && e.tks && u.tks) { K.XD = Math.max(1, Math.round(TKS.dmg(e, u.tks) * K.genK() * Math.max(1, Math.min(2.5, m || 1)))); try { return hurtUnit(u, d, e); } finally { K.XD = 0; } } return hurtUnit(u, d, e); };   /* 頭目的招：照招式輕重乘 1～2.5 倍（雙方一樣） */
  K.vis = k => TKgen.vis(k); K.drawBtns = (B, round) => TKgen.drawBtns(B, round);   /* 04_ui：操作別的武將時的按鍵 */   /* 天下爭霸（430）與測試用：出一隊 */
  K.XD = 0;   /* 敵將用招式卡打我方時：傷害已經照武將數值算好，下面各處不再重算 */
  function hurtUnit(u, d, src) { if (u.hp <= 0) return; const c = K.c; let k = 1; if (u.tks && c && c.tk) d = K.XD ? K.XD : src && src.tks ? TKS.dmg(src, u.tks) * (src.tkGen ? K.genK() : 1) : d * 100 / (100 + (u.tks.def || 0));   /* 天下爭霸：照攻擊、防禦重算 */
    if (c) { for (const b of c.st) if (b.k === 'bamboo' && b.hp > 0 && inZ(b, u.x, u.y, 90)) { k = Math.min(k, bamK(b)); }
      const ts = uT('shield', 'A'); if (k === 1 && u.k !== 'shield' && ts) for (const s of c.units) if (s.k === 'shield' && s.hp > 0 && Math.hypot(s.x - u.x, s.y - u.y) < tv(ts, 70, 100, 130, 0)) { k = tv(ts, 0.5, 0.4, 0.3, 1); break; } }
    if (u.tkSh > G.t) k *= 0.6;   /* 小雪・加盾 */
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
    { const f = c.tkFocus; if (f) { if (f.st === 'dead' || f.hp <= 0) c.tkFocus = null; else if (Math.hypot(f.x - u.x, (f.y - u.y) * 1.4) < 900) return f; } }   /* 天下爭霸・集中 */
    if (c._cntT !== G.t) { c._cntT = G.t; const m = c._cnt = new Map(); for (const o of c.units) if (o.hp > 0 && o.tg) m.set(o.tg, (m.get(o.tg) || 0) + 1); } const cnt = c._cnt;   /* r3.826：每格只算一次（原本每個士兵找目標都重算一遍） */   /* r3.444.0：同一個敵人已經很多人在打 → 優先度降低（分散） */
    for (const e of G.E) { if (!e.kz || e.st === 'dead' || e.delay > 0 || (e.type === 'ninja' && !revealed(c, e) && !(wallN(e) && u.U.rg)) || (wallN(e) && !u.U.rg)) continue; let d = Math.hypot(e.x - u.x, (e.y - u.y) * 1.4) + 40 * (cnt.get(e) || 0);
      if (ninjaPri && e.wo && e.wo !== 'ecannon') d -= 600; if (e.wo === 'ladder' && !ninjaPri) d += 300; if (d < bd) { bd = d; best = e; } }
    if (bd < 650) return best;
    if (c.tk && !c.sgm && best && (u.sq && u.sq.ord || 'atk') === 'atk') return best;   /* r3.826：天下爭霸野戰、探索——「突擊」時附近沒敵人就往最近的敵人推進（原本站在本陣前等，兩軍對峙到時間到） */
    /* r3.301.0：「突擊」時附近沒有敵兵 → 往敵方建築推進（大砲、破城槌、雲梯…；之後的箭樓、城門同規則） */
    if ((u.sq && u.sq.ord || 'atk') === 'atk') { let bo = null, bod = 1e9; for (const e of G.E) { if (!e.kz || !e.wo || e.st === 'dead' || e.wo === 'ladder' && !u.U.rg && wallN(e)) continue; const d = Math.hypot(e.x - u.x, (e.y - u.y) * 1.4); if (d < bod) { bod = d; bo = e; } } if (bo) return bo; }
    return null; }
  function stepUnits(c) { const done = c.done;
    for (const u of c.units) { u.t++; if (u.fl > 0) u.fl--; if (u.inv > 0) u.inv--; if (u.alpha < 1 && u.hp > 0) u.alpha = Math.min(1, u.alpha + 0.06);
      if (u.st === 'dead') { u.alpha = Math.max(0, 1 - u.t / 50); continue; }
      if (u.st === 'hurt') { if (u.t > 14) { u.st = 'walk'; u.t = 0; } continue; }
      if (done) { u.st = 'walk'; continue; }
      const U = u.U; if (!u.tg || u.tg.st === 'dead' || u.tg.hp <= 0 || (c.tk ? G.t % 30 === (u.j * 7 + (u.sq && u.sq.i || 0) * 3) % 30 : G.t % 20 === (u.j * 5) % 20)) u.tg = targetFor(c, u);   /* r3.826：天下爭霸每 0.5 秒換一次目標、分 30 批 */
      if (c.sgm && u.st === 'walk') { const v = G.TK.SG.via(c, u, u.tg); if (v && v.mp) { u.mv = 1; G.troopWalk(u, v.x, v.y, U.sp); if (v.cross) v.cross(u); continue; } if (v) u.tg = v; }   /* 攻城戰：有牆擋 */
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
          if ((od === 'back' || (od === 'hold' && Math.hypot(u.sq.hx - c.M.base.x, u.sq.hy - c.M.base.y) < 200)) && Math.hypot(u.x - hx, u.y - hy) < 60) u.hp = Math.min(u.hpMax, u.hp + u.hpMax * (c.tk ? 0.0005 : 0.004));   /* 攻擊點在本陣附近＝回本陣補血 */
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
  function unitHit(c, u, e) { let m = u.atkK * (u.tkAtkB > G.t ? 1.25 : 1) * (ulv(c, u.k) >= 6 ? 1.2 : 1) * (buf(c, 'atk') ? 1.25 : 1) * (buf(c, 'rally') ? 1.3 : 1), sp = 1, as = 0;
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
    else if (b.k === 'brazier') fi = Math.floor(G.t / 6) % 4; else if (b.k === 'cannon') fi = G.t - (b.fireT || -99) < 14 ? 1 : 0; else if (b.hp < b.hpMax * 0.5) fi = 1;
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
    if (K.aim && K.aim.k === 'build') { const m = bMask(c); if (m) { ctx.save(); ctx.globalAlpha = 0.75 + 0.2 * Math.sin(G.t * 0.1); ctx.imageSmoothingEnabled = true; ctx.drawImage(m, 0, 0, SC.def.w, SC.def.h); ctx.restore(); } }   /* r3.308.0：只畫綠色可蓋區 */
    for (const sl of c.slots) if (!sl.b || sl.b.hp <= 0) { const on = c.ph !== 'wave', pu = on ? 0.75 + 0.25 * Math.sin(G.t * 0.08 + sl.i) : 0.4, sc = S(sl.y), rx = 0.62 * HH() * sc, ry = rx * 0.34;   /* r3.52.0：建造點加金色底光，地面上看得清楚 */
      const dB = Math.hypot(sl.x - c.M.base.x, (sl.y - c.M.base.y) * 1.4), rc = dB < 320 ? ['255,214,120', '255,230,150'] : dB < 720 ? ['235,235,225', '250,250,240'] : ['240,120,100', '255,150,130'];   /* r3.68.0：內圈金、中圈白、前哨紅 */
      ctx.save(); ctx.fillStyle = 'rgba(' + rc[0] + ',' + 0.3 * pu + ')'; ctx.beginPath(); ctx.ellipse(sl.x, sl.y + 6, rx, ry, 0, 0, 6.283); ctx.fill(); ctx.strokeStyle = 'rgba(' + rc[1] + ',' + 0.95 * pu + ')'; ctx.lineWidth = 2.2; ctx.setLineDash([6, 4]); ctx.stroke(); ctx.restore();
      VX.draw2(ctx, 'war_slot', 0, sl.x, sl.y + 6, 0.78, { a: on ? 1 : 0.4 }); }
    for (const u of c.units) if (u.hp > 0) VX.draw2(ctx, 'fx_ally_circle', 0, u.x, u.y, 0.3, { sy: 0.32, a: 0.55 * u.alpha });
    if (c.tk && !c.done) { const u = K.pos && !K.pos.tkDummy ? K.pos : H.hp > 0 && !c.tk.noHero ? H : null; if (u) { const s = S(u.y), p = 0.75 + 0.25 * Math.sin(G.t * 0.1), g = ctx.createRadialGradient(0, 0, 4 * s, 0, 0, 34 * s); ctx.save(); ctx.translate(u.x, u.y + 2); ctx.scale(1, 0.38); g.addColorStop(0, 'rgba(255,214,110,' + 0.5 * p + ')'); g.addColorStop(0.7, 'rgba(255,196,80,' + 0.3 * p + ')'); g.addColorStop(1, 'rgba(255,196,80,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 34 * s, 0, 6.283); ctx.fill(); ctx.strokeStyle = 'rgba(255,226,140,' + p + ')'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(0, 0, 27 * s, 0, 6.283); ctx.stroke(); ctx.restore(); } }   /* 操作中的武將：腳下光圈 */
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
    const V0 = SC.view(), cx0 = SC.cam.x, cy0 = SC.cam.y, mx0 = V0.vw / 2 + 160, my0 = V0.vh / 2 + 260;   /* r3.826：畫面外的士兵不畫 */
    for (const u of c.units) if (u.alpha > 0 && (!c.tk || (Math.abs(u.x - cx0) < mx0 && Math.abs(u.y - cy0) < my0))) L.push({ y: u.y, oc: { kzU: u } });
    for (const b of c.st) L.push({ y: b.y, oc: { kzB: b } });
    if (!c.M.gate) { L.push({ y: c.M.banner[1], oc: { kzF: 1 } }); L.push({ y: c.M.ebanner[1], oc: { kzF: 2 } }); } }
  function drawSorted(o) { const c = K.c; if (o.kzU) return drawUnit(o.kzU); if (o.kzB) return drawStruct(o.kzB);
    if (o.kzF === 1) { banner(c.M.banner[0], c.M.banner[1], true, 1.15); if (c.bflash > 0) { ctx.save(); ctx.globalAlpha = c.bflash / 16; ctx.fillStyle = '#f33'; ctx.beginPath(); ctx.ellipse(c.M.base.x, c.M.base.y, 50, 16, 0, 0, 6.283); ctx.fill(); ctx.restore(); } }
    else if (o.kzF === 2) banner(c.M.ebanner[0], c.M.ebanner[1], false, 1.15); }
  /* 敵兵背旗、攻城兵器、大將名牌 */
  const drawOni0 = G.drawOni;
  G.drawOni = function (e) { if (!K.c) return drawOni0(e);
    if (e.wo) return drawObj(e);
    if (e.kz && e.kzh && e.st !== 'dead') { ctx.save(); ctx.globalAlpha = e.alpha; sashimono(e.x, e.y, e.face, false, S(e.y) * (e.ratio || 1)); ctx.restore(); }
    drawOni0(e);
    if (e.kzBoss && e.st !== 'dead') { const y = e.y - HH() * e.ratio * S(e.y) - 18; ctx.save(); ctx.font = '900 12px ' + G.FONT_S; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(20,8,8,.85)'; ctx.strokeText(e.elite, e.x, y); ctx.fillStyle = '#f0ad52'; ctx.fillText(e.elite, e.x, y);
      if (e.bb && e.enc && e.enc.foe && e.hp < e.hpMax) { const w = 64; ctx.fillStyle = 'rgba(10,6,6,.8)'; ctx.fillRect(e.x - w / 2 - 1, y + 5, w + 2, 6); ctx.fillStyle = '#d8503c'; ctx.fillRect(e.x - w / 2, y + 6, w * Math.max(0, e.hp) / e.hpMax, 4); }   /* 同時上場的敵方頭目：名字下小血條 */
      ctx.restore(); } };
  function drawObj(e) { if (e.alpha <= 0) return; const a = e.alpha; if (e.sgo) return;   /* 432 的牆段、設施、器具另外畫 */
    if (e.wo === 'ram') VX.draw2(ctx, 'war_ram', e.mv ? Math.floor(G.t / 7) % 6 : 0, e.x, e.y, 1.25, { a, flip: e.face < 0 });
    else if (e.wo === 'cart') VX.draw2(ctx, e.st === 'dead' ? 'war_bamboo_cart_destroyed' : 'war_bamboo_cart', e.mv ? Math.floor(G.t / 8) % 4 : 0, e.x, e.y, 1.05, { a, flip: e.face < 0 });
    else if (e.wo === 'ecannon') { VX.draw2(ctx, 'war_cannon', e.fT > 340 ? 1 : 0, e.x, e.y, 1.05, { a, flip: true }); }
    else if (e.wo === 'ladder') { if (e.st === 'dead') VX.draw2(ctx, 'war_ladder_b', 0, e.x, e.y + 6, 0.32, { a }); else VX.draw2(ctx, 'war_ladder_a', 0, e.x, e.y, 0.66, { a }); }
    if (e.flash > 0) { ctx.save(); ctx.globalAlpha = e.flash / 14; VX.draw2(ctx, e.wo === 'ram' ? 'war_ram' : e.wo === 'cart' ? 'war_bamboo_cart' : e.wo === 'ladder' ? 'war_ladder_a' : 'war_cannon', 0, e.x, e.y, e.wo === 'ram' ? 1.25 : e.wo === 'ladder' ? 0.66 : 1.05, { add: 1, flip: e.wo !== 'ladder' && e.face < 0 }); ctx.restore(); }
    if (e.st !== 'dead' && e.hp < e.hpMax) { const s = S(e.y), w = 54 * s, y = e.y - (e.wo === 'ladder' ? 150 : 80) * s; ctx.fillStyle = 'rgba(10,6,6,.75)'; ctx.fillRect(e.x - w / 2 - 1, y - 1, w + 2, 5); ctx.fillStyle = G.C.red; ctx.fillRect(e.x - w / 2, y, w * Math.max(0, e.hp) / e.hpMax, 3); } }
  /* 我方武將名牌：名字＋血條（操作中的那位金色） */
  function drawTags() { const c = K.c; if (!c || !c.tk || c.done || SC.id !== c.id) return; const z = 1 / Math.max(0.5, SC.zoom()), V0 = SC.view();
    for (const q of c.tk.gens || []) { if (q.anon || q.downT) continue; const u = q.ref === H ? (c.tk.noHero && !q.on ? null : H) : TKgen.unitOf(q); if (!u || !(u.hp > 0) || Math.abs(u.x - SC.cam.x) > V0.vw / 2 + 60) continue; const s = S(u.y), h = u.bb ? Math.min(2.4, u.size || 1) * 1.05 : u.fitH || 1.25, y = u.y - HH() * h * s - 12 * z, on = !!q.on, fs = 11 * z;
      ctx.save(); ctx.font = '900 ' + fs + 'px ' + G.FONT_S; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineWidth = 3 * z; ctx.strokeStyle = 'rgba(8,14,30,.9)'; ctx.strokeText(q.n, u.x, y); ctx.fillStyle = on ? '#ffe08a' : '#bfe0ff'; ctx.fillText(q.n, u.x, y); const w = 40 * z, r = Math.max(0, Math.min(1, u.hp / (u.hpMax || 1))); ctx.fillStyle = 'rgba(8,10,16,.8)'; ctx.fillRect(u.x - w / 2 - z, y + 3 * z, w + 2 * z, 5 * z); ctx.fillStyle = r < 0.3 ? '#e8684a' : '#6fb0f0'; ctx.fillRect(u.x - w / 2, y + 4 * z, w * r, 3 * z); ctx.restore(); } }
  /* 夜晚：月夜城暗色＋篝火／燈籠／主角照明 */
  let NC = null;
  function drawNight() { const c = K.c; if (!c || !c.M.night || SC.id !== c.id) return; const d = SC.def, q = 4;
    if (!NC) { NC = document.createElement('canvas'); NC.width = Math.ceil(d.w / q); NC.height = Math.ceil(d.h / q); } const g = NC.getContext('2d');
    g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, NC.width, NC.height); g.fillStyle = 'rgba(8,12,34,0.5)'; g.fillRect(0, 0, NC.width, NC.height); g.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r, a) => { const gr = g.createRadialGradient(x / q, y / q, 0, x / q, y / q, r / q); gr.addColorStop(0, 'rgba(0,0,0,' + a + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x / q, y / q, r / q, 0, 6.283); g.fill(); };
    hole(H.x, H.y - 20, 190, 0.9); for (const p of c.M.lamps || []) hole(p[0], p[1] + 60, 160, 0.8); for (const b of c.st) if (b.k === 'brazier' && b.hp > 0) hole(b.x, b.y - 20, braR(b) * (1 + 0.03 * Math.sin(G.t * 0.2)), 1);
    ctx.drawImage(NC, 0, 0, d.w, d.h); }
  /* 合戰套裝「陽陣」：只在合戰掉落；4 件招式「陣太鼓」每 20 秒擊鼓，周圍我方（含小兵）攻擊 +15%、8 秒 */
  /* 93 的「陽陣」套裝登記不複製（本傳已登記） */
  /* 合戰專用 BGM（Drive：battlefield5）；頭目在場仍用頭目曲 */
  (function bgm() { if (!(G.AU && G.AU.tick)) return setTimeout(bgm, 50); const AU = G.AU, t0 = AU.tick;
    AU.tick = function () { const c = K.c; if (G.mode === 'play' && c && SC.id === c.id && !(G.t % 30)) { if (!AU.el.war) { const a = AU.el.war = new Audio('a/au/bgm_war.mp3?v=' + G.VER); a.loop = true; a.preload = 'auto'; a.volume = 0; }
        AU.play(G.E.some(e => e.boss && e.st !== 'dead' && e.delay <= 0) ? 'boss' : 'war'); return; } return t0.apply(this, arguments); }; })();
  /* r3.340.0：選了要蓋的建築（點地圖放置中）→ 鏡頭平滑拉遠（約 0.3 秒）看大半個戰場；放好或取消再拉回 */
  K.zf = 1;
  (function hkZ() { if (!SC.zoom || !G.UI || !G.UI.step) return setTimeout(hkZ, 60); const z0 = SC.zoom, tk9 = () => K.c && K.c.tk && G.TK.LIVE && G.TK.LIVE.on && G.mode === 'play'; SC.zoom = function () { const z = z0.apply(this, arguments) * K.zf; if (!tk9() || !SC.def) return z; return Math.max(z * (K.zu || 1), G.LH / (SC.def.h || 1e4), G.LW / (SC.def.w || 1e4)); };   /* 天下爭霸：遠／中／近＋雙指縮放，最遠到整張圖 */
    const ct0 = SC.camTarget; SC.camTarget = function () { const F = tk9() && !K.c.done ? K.camF : null; if (!F) return ct0.apply(this, arguments); const { vw, vh } = SC.view(), d = SC.def; return { x: vw >= d.w ? d.w / 2 : Math.max(vw / 2, Math.min(d.w - vw / 2, F.x)), y: vh >= d.h ? d.h / 2 : Math.max(vh / 2, Math.min(d.h - vh / 2, F.y)) }; };
    const us0 = G.UI.step; G.UI.step = function () { const r = us0.apply(this, arguments); const c = K.c, on = !!(c && !c.done && SC.id === c.id && K.aim && K.aim.k === 'build' && G.mode === 'play');
      let tg = 1; if (on) { const z = z0.call(SC), d = SC.def; tg = Math.min(1, Math.max(z * 0.55, G.LH / (d.h * 1.05), G.LW / (d.w * 1.05)) / z); } K.zf += (tg - K.zf) * 0.2; if (Math.abs(tg - K.zf) < 0.002) K.zf = tg; return r; }; })();
  (function hook() { if (!(G.drawLoot && G.OCC && G.PARTY && G.PARTY.tap && G.drawFx && G.STORY && G.WARP)) return setTimeout(hook, 30);
    const dl0 = G.drawLoot; G.drawLoot = function (Z) { try { drawGround(); } catch (x) { console.warn('kz', x); } return dl0.apply(this, arguments); };
    const oa0 = G.OCC.add; G.OCC.add = function (L) { oa0.call(this, L); try { addSorted(L); } catch (x) { console.warn('kz', x); } };
    const od0 = G.OCC.draw; G.OCC.draw = function (o) { if ((o.kzU || o.kzB || o.kzF) && K.c) return drawSorted(o); return od0.call(this, o); };
    const fx0 = G.drawFx; G.drawFx = function (Z) { const r = fx0.apply(this, arguments); try { drawTags(); } catch (x) { console.warn('kz', x); } try { drawNight(); } catch (x) { console.warn('kz', x); } return r; };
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
  /* ---------- 天下爭霸武將：本傳原本的招式（蒼真＝主角；頭目類＝友軍頭目 26 allyStart；夥伴＝本傳夥伴 49；其他＝地圖友軍 281） ---------- */
  const MVN = {"spin":"旋風斬","boom":"鎌爆","bamboo":"斷竹","fog":"迷霧","boom3":"三連爆","push":"推擊","push2":"雙推","spit":"噴吐","roll":"翻滾","tide":"潮湧","falls":"瀑落","abyss":"淵皿","fire":"狐火","tail":"尾擊","pounce":"撲擊","kburst":"爆炎","whip":"尾鞭","whip3":"三鞭","beam":"光束","ring":"火環","charm":"魅惑","hbolt":"雷矢","pillar":"火柱","vortex":"渦旋","shield":"護盾","bite":"撕咬","claw":"爪擊","rclaw":"迴爪","rstep":"疾步","xburst":"十爆","dash":"突進","rain":"落雨","cloud":"雷雲","chain":"鎖鏈","roar":"咆哮","raijin":"雷神","jab":"直拳","rush":"衝撞","burst":"爆裂","sweep":"橫掃","slam":"重砸","rocks":"落石","triple":"三連","pots":"擲甕","coil":"纏繞","sword":"劍擊","fan":"扇風","curse":"詛咒","shiki":"式神","needle":"針雨","shadow":"影擊","combo":"連打","toss":"拋擲","mist":"酒霧","ranbu":"亂舞","stab":"突刺","drop":"墜擊","net":"撒網","swarm":"蟲群","thrust":"刺擊","pillars":"柱林","whirl":"旋風","flood":"洪流","dragon":"龍擊","wrath":"神怒","thunder":"雷擊","wisps":"鬼火","lament":"哀歌","hirasaka":"坂門","mirror":"鏡影","dark":"闇波","beam3":"三光","volley":"齊射","shard":"碎片","eclipse":"日蝕","leap":"躍擊","blink":"閃現","orb":"光球","stance":"架勢","throw":"投擲","jump":"跳擊","armback":"收臂","yako":"野狐","edict":"敕令","stamp":"踏擊","bind":"束縛","ritual":"祭儀","corrupt":"侵蝕","wheel":"車輪","domain":"領域","hasso":"八相","iai":"居合","sheath":"納刀","praying":"祈禱","breakq":"破陣","slash1":"一字斬","slash2":"迴斬","overhead":"上段","evade":"閃避","wave":"衝波","tornado":"龍捲","bolt":"雷霆","yakumo":"八雲","storm":"風暴","talisman":"符咒","crane":"鶴翼","barrier":"結界","taizan":"泰山","array":"陣法","dualSlam":"雙砸","dualFire":"雙炎","shove":"推撞","charge":"衝鋒","ember":"餘燼","serpent":"蛇擊","aura":"氣場","mugen":"無限","pguard":"守護","jade":"玉擊","knots":"結繩","kage":"影分","flag":"軍旗","dive":"俯衝","gale":"疾風","feathers":"羽箭","peck":"啄擊","rend":"撕裂","bell":"鳴鐘","staff":"杖擊","cage":"囚籠","flask":"葫蘆","pages":"書頁","seal":"封印","howl":"長嚎","devour":"吞噬","snap":"咬合","head":"頭槌","bridge":"橋擊","stun":"震懾","breath":"吐息","judge":"審判","final":"終焉","descend":"降臨","scythe":"鐮擊","hands":"百手","nails":"釘擊","gate":"門扉","slash":"斬擊","knives":"飛刀","flies":"飛蟲","venom":"毒液","lash":"鞭打","echo":"回音","rewind":"回溯","shuttle":"穿梭","web":"蛛網","link":"連鎖","prophecy":"預言","ambush":"伏擊","stomp":"踐踏","flail":"連枷","chase":"追擊","blade":"刀刃","hellfire":"獄火","vanish":"隱身","bats":"蝙蝠","drain":"吸取","gust":"陣風","moon":"月輪","frenzy":"狂亂","bow":"射箭","gaze":"凝視","sorrow":"悲嘆","kick":"踢擊","maul":"重擊","rampage":"暴走","grab":"擒抱","lunge":"突擊","guard":"格擋","counter":"反擊","owl":"梟擊","sky":"天擊","eagle":"鷹擊","rage":"狂怒","cross":"十字","water":"水擊","roar9":"九吼","both":"雙擊","bite3":"三咬","nine":"九尾","swamp":"沼澤","attack1":"劈擊","attack2":"重擊","attack3":"連擊","skill1":"絕技","skill2":"秘技","skill3":"奇技","skill4":"殺技","enrage":"激怒","harden":"硬化","horn_toss":"角挑","fire_breath":"噴火","a_ding":"定","a_yin":"引","a_jing":"驚","a_shi":"噬","a_qin":"擒","sand":"流沙","clone":"分身","tamamo":"玉藻","ult":"奧義"};   /* 頭目招式鍵名（天下爭霸操作頭目時的按鍵字） */
  /* ---------- 天下爭霸：沒有本傳招式的人物武將（地圖盟友圖集）——招式表（天下爭霸招式盤點 v3）。動作用她自己的施法動作、特效全用共用特效圖（fx_common） ---------- */
  /* 招式種類：heal 補血、buff 加盾、orb 光球、circle 符陣、pillar 光柱（小雪專用，盤點 v3）；
   * arc 前方斬、ring 周圍旋風、shot 遠擊（落點範圍）、dash 突進、rally 號令（周圍友軍攻擊 +25%）、ysk 妖怪原本的妖術（205 招式參數＋原本的特效）、ult 奧義（大範圍） */
  const KIT = {
    小雪: { cl: { attack: 'cast' }, rg: 1, pal: ['#f2c460', '#fff0cc', '#2a1c06'], sk: [
      { s: 'c1', n: '補血', cd: 1080, ai: 'heal' }, { s: 'c2', n: '加盾', cd: 1200, ai: 'buff' }, { s: 'c3', n: '光球', cd: 600, ai: 'orb' }, { s: 'skA', n: '符陣', cd: 720, ai: 'circle' }, { s: 'ult', n: '光柱', cd: 1800, ai: 'pillar' }] } };
  /* 其他沒有本傳招式的人物、妖怪武將：照各自圖集裡的動作（天下爭霸盤點的動作欄）組招式，特效全用夥伴粒子零件；妖怪另有原本的妖術 */
  const PALC = { A: ['#e2452a', '#ffd0a0', '#2a0a04'], B: ['#6fdcc0', '#e0fff6', '#0c2a22'], C: ['#b07cff', '#efe2ff', '#1e1030'] };
  /* r3.824：招式表沒寫特效時，照招式類型借劇情頭目／共用招式的特效 */
  const DFX = { arc: 'b_susanoo|fx_slash_horizontal', dash: 'b_susanoo|fx_thrust_streak', ring: 'fx_common|skill_wind_vortex_a', shot: 'fx_common|skill_fire_ball_a', buff: 'e:kagemiko|protective_ward', heal: 'fx_common|skill_light_glyph_a', rally: 'fx_common|skill_light_pillar_a', ult: 'fx_common|skill_light_pillar_b', ysk: null };
  const KMAP = { arc: 'arc', ring: 'ring', shot: 'shot', dash: 'dash', buff: 'rally', heal: 'heal' }, SLOTS = ['c1', 'c2', 'c3', 'skA'];
  /* r3.826：招式表的類型＋招名決定效果（表上「buff」一律變號令的問題：護持、祝福＝加盾；召喚＝符陣；法術＝遠擊；迎擊＝前方斬） */
  function aiOf(r) { const t = r[1], n = String(r[2] || ''); if (t !== 'buff') return KMAP[t] || 'arc';
    if (/召喚|喚/.test(n)) return 'circle'; if (/迎擊|斬|劈|砍|擊退/.test(n)) return 'arc'; if (/護|祝|佑|守|盾|結界|庇|加持|祈|福/.test(n)) return 'buff';
    if (/號令|鼓舞|吶喊|激勵|戰吼|咆哮|軍令/.test(n)) return 'rally'; if (/術|法|咒|符|雷|火|冰|風|光|彈/.test(n)) return 'shot'; return 'rally'; }
  /* r3.826：奧義依類型分三種：近戰＝連環旋斬（自身周圍三段）、遠程＝齊射（多目標連發）、法術＝天降光柱（原本的） */
  function ultAi(q, T) { if (!atkRg(q)) return 'ultR'; return T && T.c === 'B' ? 'ult' : 'ultS'; }
  /* r3.826：招式卡（436）：走卡制的武將用出征快照組招；圖集還沒好時先不快取 */
  function kitOf(q) { const CD = G.TK.CARDS; if (CD && CD.ok && q && CD.on(q.n)) { if (q._kitC) return q._kitC; const b = kitOf0(q), kc = CD.kit(q, b); if (!kc) return b; if (!q._kitF) q._kitC = kc; return kc; } return kitOf0(q); }
  /* r3.833：蒼真改由 AI 上場時（操作別的武將）的招式：照出征選的武器，招式表那 4 招＋奧義 */
  const isHero = n => ((G.TK.D && G.TK.D.HB[n]) || {}).at === 'hero', WTAG = { katana: '打刀', nodachi: '野太刀', naginata: '薙刀', yari: '長槍', yumi: '和弓', teppo: '鐵砲' };
  function kitHero(q) { const w = G.WPN.curId(), T = (((G.TK.D.SKL || {})[q.n] || {}).wpns || {})[w], u = G.ANIM.get('w_' + w); if (!T || !u || !u.act) return FBK; if (q._kitH === w && q._kit) return q._kit; q._kitH = w; q._kitF = 0; const has = n => n && u.act[n], rg = /yumi|teppo/.test(w);
    const sk = T.s.slice(0, 4).map((r, i) => ({ s: SLOTS[i], n: r[2], cd: Math.max(5, r[3] || 8) * 60, ai: aiOf(r), clip: has(r[0]) ? r[0] : 'normal_1', fx: r[4] })); sk.push({ s: 'ult', n: T.un || '奧義', cd: 1800, ai: rg ? 'ultS' : 'ultR', clip: has(T.u) ? T.u : 'normal_3', fx: T.ux });
    return (q._kit = { cl: { attack: 'normal_1', walk: 'run' }, rg, pal: PALC.B, sk, cmb: ['normal_1', 'normal_2', 'normal_3'].filter(has) }); }
  function kitOf0(q) { if (isHero(q.n)) return kitHero(q); if (KIT[q.n]) { if (q._kitK) return q._kitK; const T0 = (G.TK.D.SKL || {})[q.n], at0 = (G.TK.D.HB[q.n] || {}).at || '', u0 = G.ANIM.get(at0); if (!u0 || !u0.act) return KIT[q.n];   /* r3.824：手調招式（小雪）也接上招式表的劇情特效、普攻三段 */
      let i0 = 0; return (q._kitK = Object.assign({}, KIT[q.n], { sk: KIT[q.n].sk.map(x => { const r = x.s === 'ult' ? null : ((T0 && T0.s[i0++]) || null); return Object.assign({}, x, { fx: x.s === 'ult' ? ((T0 && T0.ux) || DFX.ult) : ((r || [])[4] || DFX[x.ai]) }, r && r[3] ? { cd: r[3] * 60 } : {}); }),   /* r3.826：冷卻跟招式表同一份 */ cmb: ((T0 && T0.a) || []).filter(n => u0.act[n]), kitK: 1 })); } if (q._kit && !q._kitF) return q._kit; if (q._kitF && G.t < q._kitT) return q._kit; const D = G.TK.D, b = D.HB[q.n] || {}, at = b.at || '', T = (D.SKL || {})[q.n], u = G.ANIM.get(at) || (G.enemyUnit && G.enemyUnit(at));
    if (!u || !u.act) { q._kitT0 = q._kitT0 || G.t; if (G.t - q._kitT0 > 900) { q._kitF = 0; return (q._kit = atkRg(q) ? Object.assign({}, FBK, { sk: FBR.sk.concat(FBK.sk.filter(x => x.s === 'ult')), rg: true }) : FBK); }   /* r3.824：等 15 秒仍沒有動作資料＝固定用通用招，之後不再換 */
      q._kitF = 1; q._kitT = G.t + 30; return (q._kit = FBK); }   /* 圖集還沒載好（手機慢）或沒有戰鬥動作：先用通用 4 招，之後再重查——不會永遠只剩「斬」 */ q._kitF = 0; const has = n => n && u.act[n] && !(u.act[n].f && u.act[n].f.length < 2), ys = G.YSK && G.YSK.I && G.YSK.I.conf ? G.YSK.I.conf({ type: at }) : null, sk = [];
    const yk = ys && has('skill') ? { s: 'c1', n: ((G.YK && G.YK.of && G.YK.of(at) && G.YK.of(at).d && G.YK.of(at).d.skn) || '妖術'), cd: Math.max(300, ys.cd || 420), ai: 'ysk', clip: 'skill', ys } : null;   /* r3.826：妖術排在表上的招後面（不再占第一格把遠擊、旋風擠掉） */
    const acts = Object.keys(u.act), pk = re => acts.find(k => re.test(k)), fbc = has('skill') ? 'skill' : has('cast') ? 'cast' : pk(/skill|cast|special|magic/) || (has('attack') ? 'attack' : pk(/attack|atk/)) || acts.find(k => !/idle|walk|run|death|die|down|hurt|hit|stand/.test(k)) || (has('idle') ? 'idle' : acts[0]) || null;   /* r3.824：招式表寫的動作圖集裡沒有＝用他自己的施法／攻擊動作，招式照表（不再整招丟掉換通用招） */
    const own = 'e:' + at, TS = ((T && T.s) || []).slice().sort((a, b) => (String(b[4] || '').startsWith(own + '|') || String(b[4] || '').startsWith(at + '|')) - (String(a[4] || '').startsWith(own + '|') || String(a[4] || '').startsWith(at + '|')));   /* 用自己圖集特效的招排前面（妖術占一格時，先留自己的招） */
    for (const r of TS) { if (sk.length >= (yk ? 3 : 4)) break; const ai = aiOf(r), clip = has(r[0]) ? r[0] : fbc, fx = r[4] || DFX[ai];
      const nm = sk.some(y => y.n === r[2]) ? r[2] + '・' + ({ arc: '返', ring: '旋', shot: '射', dash: '突', circle: '陣', rally: '令', buff: '護', heal: '癒', orb: '球' }[ai] || '二') : r[2];   /* r3.826：表上同名的第二招改名，不重名 */
      sk.push({ s: SLOTS[sk.length], n: nm, cd: Math.max(5, r[3] || 8) * 60, ai, clip, fx }); }   /* 同類型的招可以有兩招（奧丁：法術＋連發） */
    if (yk) { yk.s = SLOTS[sk.length]; sk.push(yk); }
    const uai = ultAi(q, T); if (T && T.u) sk.push({ s: 'ult', n: '奧義', cd: 1800, ai: uai, clip: has(T.u) ? T.u : fbc, fx: T.ux || DFX.ult });
    const a0 = ((T && T.a) || []).find(has) || (has('attack') ? 'attack' : null);
    { const F4 = (atkRg(q) ? FBR : FBK).sk.filter(x => x.s !== 'ult'); for (const x of F4) { if (sk.filter(y => y.s !== 'ult').length >= 4) break; if (!sk.some(y => y.ai === x.ai)) sk.splice(sk.filter(y => y.s !== 'ult').length, 0, Object.assign({ fx: DFX[x.ai], clip: fbc }, x)); } sk.forEach((x, i) => { if (x.s !== 'ult') x.s = SLOTS[sk.filter(y => y.s !== 'ult').indexOf(x)]; }); if (!sk.some(x => x.s === 'ult')) sk.push({ s: 'ult', n: '奧義', cd: 1800, ai: uai, fx: DFX.ult }); }   /* 一律 4 招＋1 奧義：不足的用通用招補（指定格發招） */
    const cmb = ((T && T.a) || []).filter(has); if (!cmb.length) { const z = a0 || pk(/swing|strike|slash|work|brace|punch|kick/) || fbc; if (z) cmb.push(z); }   /* 沒有攻擊動作的（工匠、村民）用他最像出手的動作 */   /* 普攻三段用的動作 */
    return (q._kit = { cl: a0 && a0 !== 'attack' ? { attack: a0 } : null, rg: sk.some(x => x.ai === 'shot'), pal: PALC[(T && T.c) || 'B'] || PALC.B, sk, cmb }); }
  /* 普攻類型：表上有設定照設定；沒有的——法術系（招式表 B 類、智力比武力高 10 以上）、普攻動作是射、施法的＝遠距離法術，其餘＝斬擊 */
  function atkRg(q) { if (isHero(q.n)) return /yumi|teppo/.test(G.WPN.curId()); const D = G.TK.D, T = (D.SKL || {})[q.n], b = D.HB[q.n] || {}, s = b.s || [50, 50, 50, 50, 50]; if (T && T.at) return T.at === 'rg';
    if (KIT[q.n]) return !!KIT[q.n].rg; if (T && T.a && T.a.some(n => /shoot|bow|arrow|cast|magic|spell|throw|gun|fire_ball|bolt/.test(n))) return true;
    if (T && T.c === 'B') return true; return s[2] > s[1] + 10; }
  const atkFx = q => FXK.bolt(q);   /* 法術飛過去打中 */
  /* 通用 4 招（沒有戰鬥動作的人物：法術、治療、輔助為主） */
  /* 身法：閃身＝短距離、無敵 0.4 秒；瞬步＝長距離衝刺。沿搖桿方向（沒推就往面向），每格檢查可走範圍 */
  function dashU(u, kd, mx, my) { let dx = mx, dy = my; const L = Math.hypot(dx, dy); if (L < 0.2) { dx = u.face || 1; dy = 0; } else { dx /= L; dy /= L; } if (Math.abs(dx) > 0.1) u.face = dx > 0 ? 1 : -1;
    const D = kd === 1 ? 150 : 320, n = kd === 1 ? 8 : 12, P = KIT.小雪.pal; u.tkInv = G.t + (kd === 1 ? 24 : 12); u.mv = 0;
    for (let i = 1; i <= n; i++) SKQ.push({ at: G.t + i, fn: () => { const nx = u.x + dx * D / n, ny = u.y + dy * D / n * 0.7; if (SC.walkable(nx, ny)) { u.x = nx; u.y = ny; u.hx = nx; u.hy = ny; } if (i % 3 === 0) fxSt('WI3', u.x, u.y - 0.5 * HH(), 0.7, { life: 200, a: 0.5, f: u.face }, P); } }); }
  const FBR = { sk: [{ s: 'c1', n: '法球', cd: 480, ai: 'shot' }, { s: 'c2', n: '結界', cd: 720, ai: 'ring' }, { s: 'c3', n: '療傷', cd: 1080, ai: 'heal' }, { s: 'skA', n: '號令', cd: 1200, ai: 'rally' }] };   /* 法術系的通用招 */
  const FBK = { cl: null, rg: false, pal: null, sk: [{ s: 'c1', n: '斬擊', cd: 360, ai: 'arc' }, { s: 'c2', n: '飛擊', cd: 600, ai: 'shot' }, { s: 'c3', n: '療傷', cd: 1080, ai: 'heal' }, { s: 'skA', n: '號令', cd: 1200, ai: 'rally' }, { s: 'ult', n: '奧義', cd: 1800, ai: 'ult' }] };
  K.clearQ = () => { SKQ.length = 0; };   /* 開打前、離場時清掉還沒放完的招式 */
  K.later = (n, fn) => SKQ.push({ at: G.t + n, fn });
  const SKQ = [];   /* 延遲結算（出手動作到一半才生效） */
  /* 特效：夥伴共用的粒子零件（120 PFXN：葛葉／汐音／役小角同一套） */
  let XU = KIT.小雪.pal; const PN = () => G.PFXN, PT = () => { const N = PN(); return N && N.T(); };
  const PART = ['P4_7', 'MA2', 'MA3', 'P2_5', 'P3_1', 'P4_8', 'P2_1', 'IL3', 'WI2', 'WI3', 'IM1', 'CN9', 'FI2'];
  function fxPre() { const t = PT(); if (t) for (const n of PART) t.ep(n); FXK.pre(); }
  /* r3.824：招式表的劇情特效（'圖集|特效名'；e:＝妖怪圖集、x2:＝x2 圖集）：高度照角色身高 hK 倍 */
  const fxId = src => src.startsWith('e:') ? 'e_' + src.slice(2) : src.startsWith('x2:') ? src.slice(3) : src;
  const fxLoad = src => { const id = fxId(src), A = G.ANIM; if (A.get(id)) return Promise.resolve(A.get(id)); if (src.startsWith('e:')) { const EI = G.ENEMY_IDX && G.ENEMY_IDX[src.slice(2)]; if (!EI) return Promise.reject(new Error('no enemy ' + src)); return A.load(id, JSON.parse(JSON.stringify(EI))); } return A.load(id); };
  const fxRec = spec => { if (!spec) return null; const i = spec.indexOf('|'), src = spec.slice(0, i), n = spec.slice(i + 1), u = G.ANIM.get(fxId(src)); if (!u) { fxLoad(src).catch(() => {}); return null; } const r = (u.fx && u.fx[n]) || (u.act && u.act[n]); return r ? [u, r] : null; };
  function sfx(spec, x, y, face, hK, o) { if (FXOFF) return false; const q = fxRec(spec); if (!q) return false; const [u, r] = q; let mh = 1; for (const f of r.f) mh = Math.max(mh, f[3] * (f[8] || 1)); let mw = 1; for (const f of r.f) mw = Math.max(mw, f[2] * (f[8] || 1)); const h1 = HH() * SC.depth(y), want = Math.min(h1 * (hK || 1.5), h1 * ((o && o.mxw) || 4.6) * mh / mw), ms = Math.max(720, G.ANIM.dur(r));   /* 最短 0.72 秒（太快的放慢播）；扁長的圖寬度最多 4.6 個身高 */
    G.FX.push(Object.assign({ k: 'spr', u: u.key || fxId(spec.slice(0, spec.indexOf('|'))), r, x, y, face: face || 1, s: want / mh * 130 / (G.HERO_H || 64), t: 0, life: Math.round(ms / TK), tot: ms, glow: 0.35 }, o || {})); return true; }
  K.sfx = sfx; K.fxLoad = fxLoad; K.fxRec = fxRec; K.kitOf = q => kitOf(q); K.atkRg = q => atkRg(q); K._kc = (q, k) => K.c && kitCast(K.c, q, TKgen.unitOf(q), k);
  (function hkBF() { const B = G.BOSS; if (!B || !B.begin && !B.api) return setTimeout(hkBF, 80); const b0 = B.onBegun; B.onBegun = function (e, m) { const r = b0 ? b0.apply(this, arguments) : undefined; if (G.TK.LIVE && G.TK.LIVE.on && K.c) try { FXK.boss(e, m); } catch (x) { console.warn('tk boss fx', x); } return r; }; })();
  let FXP = 0;   /* 1＝操作中武將的招：特效數量上限放寬 */
  let FXOFF = false, FXL = 0;   /* FXOFF：這一招不畫（在畫面外）；FXL：0＝三層（墨邊、主體、亮心）、2＝沒在操作的武將普攻，兩層、1＝太多人同時出招或手機變慢，只畫主體（不會整招看不到） */
  function fxSt(n, x, y, w, o, P) { if (FXOFF) return false; const N = PN(); if (!N || !N.T()) return false; return N.st(n, x, y, w, (o && o.f) || 1, N.pal(P || XU), o); }
  function fxSpark(x, y, n, rise, P) { if (FXOFF) return; const N = PN(), t = PT(); if (!t) return; const k = N.KP(y), Q = N.pal(P || XU); for (let i = 0; i < n; i++) t.later(i * 4, () => t.part(i % 2 ? 'P3_1' : 'P4_8', x + (Math.random() - 0.5) * 0.8 * k, y - (0.1 + Math.random() * 0.6) * k, k * (0.12 + Math.random() * 0.1), { life: 700, col: Q[1], mode: 'lighter', a: 0.9, rise: rise || 60, fi: 0.2 })); }
  const fxSoul = (x, y, w, P) => { if (FXOFF) return; const N = PN(), t = PT(); if (t) t.soul(x, y, N.KP(y) * w, N.pal(P || XU), 520, 30); };
  const foesNear = (x, y, r) => G.E.filter(e => e.kz && e.st !== 'dead' && e.hp > 0 && !e.wo && (e.delay || 0) <= 0 && Math.hypot(e.x - x, (e.y - y) * 1.4) < r);
  const friends = c => { const L = c.units.filter(u => u.hp > 0); if (H.hp > 0 && !K.pos) L.push(H); for (const q of c.tk.gens) { const r = q.ref; if (!r || r === H) continue; if (r.units) for (const u of r.units) { if (u.hp > 0) L.push(u); } else if (r.hp > 0) L.push(r); } return L; };
  /* ---------- r3.833：武將招式特效組合 ----------
   * 一招分四段：起手（聚氣）→ 出招（照招式卡 28 種動作類）→ 命中（每個被打到的人）→ 地面餘韻；整招看得到約 1～1.6 秒。
   * 圖全用手繪零件（a/p/ep）；三層＝深色底、屬性色、淺色芯，亮色地面也看得清楚。
   * 顏色（el）：招式原圖的屬性 → 招名 → 專長 → 武將主專長 → 刀光藍。
   * 沒在操作的武將也畫：同時最多 3 招（畫面變慢時 1 招）、只畫畫面內、不畫起手，命中只畫 2 個人。 */
  const FXK = K.FXK = (function () {
    const COL = { fire: ['#ff5a18', '#ffe9b0', '#3a1006'], ghost: ['#2b7cf0', '#d8f2ff', '#0a1c40'], curse: ['#9a3cff', '#f0d8ff', '#1c0c36'], poison: ['#4fbf28', '#ecffcc', '#142c0c'], thunder: ['#8a55ff', '#fbf4ff', '#1a1040'], water: ['#2f8fe0', '#e2f5ff', '#0c2a44'],
      ice: ['#55bfff', '#ffffff', '#103450'], holy: ['#ff9a0e', '#fff0b8', '#4a2404'], wind: ['#36c486', '#f0fff6', '#0c3020'], blood: ['#f0202e', '#ffd8d8', '#36060a'], earth: ['#c2823a', '#fff0d4', '#2c1808'], steel: ['#5f8ff0', '#ffffff', '#0e1834'], claw: ['#ff5434', '#fff1e6', '#36080a'], web: ['#c3cde0', '#ffffff', '#23283a'] };
    const TAG = { 雷術: 'thunder', 火術: 'fire', 吐息: 'fire', 水術: 'water', 酒術: 'water', 冰術: 'ice', 風術: 'wind', 翼擊: 'wind', 戰扇: 'wind', 影術: 'curse', 暗術: 'curse', 咒術: 'curse', 瞳術: 'curse', 時術: 'curse', 蛛絲: 'web', 役靈: 'ghost', 音律: 'ghost', 光術: 'holy', 星術: 'holy', 醫療: 'holy', 法器: 'holy', 符術: 'holy', 鐘術: 'holy', 鏡術: 'ice',
      毒術: 'poison', 木術: 'poison', 蛇身: 'poison', 血術: 'blood', 地術: 'earth', 砂術: 'earth', 重棍: 'earth', 重甲: 'earth', 重裝武鬥: 'earth', 角撞: 'earth', 滾輪: 'earth', 爪擊: 'claw', 獸型衝撲: 'claw', 咬擊: 'claw', 尾鞭: 'claw', 咆哮: 'claw', 鐵砲: 'fire' };
    const RX = [[/ghost|foxfire|soul|spirit|wisp/, 'ghost'], [/fire|flame|ember|burn/, 'fire'], [/ice|frost|snow/, 'ice'], [/thunder|lightning/, 'thunder'], [/water|tide|splash/, 'water'], [/wind|tornado|gust|vortex/, 'wind'], [/poison|venom/, 'poison'], [/blood/, 'blood'], [/shadow|curse|dark/, 'curse'], [/light|holy|glyph|heal|ward|talisman/, 'holy'], [/sand|stomp|quake|stone|rock|dust/, 'earth']];
    const NM = [[/絲|蛛|網/, 'web'], [/雷|電|霆/, 'thunder'], [/火|炎|焚|焰|燼|爆/, 'fire'], [/冰|霜|雪|凍/, 'ice'], [/水|潮|浪|瀑|海|滴/, 'water'], [/毒|腐|瘴/, 'poison'], [/血/, 'blood'], [/魂|狐|冥|靈|怨/, 'ghost'], [/影|咒|闇|暗|禍|詛/, 'curse'], [/風|嵐|羽|翼|颶/, 'wind'], [/岩|石|地|砂|沙/, 'earth'], [/光|聖|神|星|日|符|印/, 'holy']];
    const PHY = new Set(['steel', 'claw', 'earth']);
    const mainOf = n => { if (isHero(n)) return WTAG[G.WPN.curId()] || '打刀'; const CD = G.TK.CARDS, h = CD && CD.HB && CD.HB[n]; return (h && h.main) || ''; };
    const el = (q, sk) => { if (sk.el) return sk.el; const cc = sk.card || {}, fx = String(sk.fx || '').split('|')[1] || '', d = (G.TK.CARDS && G.TK.CARDS.D && G.TK.CARDS.D.cards[cc.k]) || {}; for (const [r, e] of RX) if (r.test(fx)) return e; for (const [r, e] of NM) if (r.test(sk.n || '')) return e; return TAG[d.tag] || TAG[mainOf(q.n)] || 'steel'; };
    const PRJ = { 和弓: ['PR5', 0, 1.5], 弩機: ['PR5', 0, 1.3], 鐵砲: ['SL6', 0, 1.9], 符術: ['PR1', 0, 1.0], 投擲: ['PR2', 0, 1.3], 戰斧: ['PR4', 0, 1.3], 翼擊: ['PR3', 0, 1.4], 蛛絲: ['BD1', 0, 1.4] };
    const THROW = [[/鍋|盃|壺|甕|瓶|罐|盆|酒/, ['PR8', 0, 1.3]], [/岩|石|礫/, ['IM9', 0.6, 1.3]], [/斧/, ['PR4', 0, 1.3]], [/矛|槍/, ['PR7', 0, 1.7]], [/骨/, ['PR6', 0, 1.3]], [/符|札|紙/, ['PR1', 0, 1.0]], [/羽/, ['PR3', 0, 1.4]], [/箭|矢|弓|弩/, ['PR5', 0, 1.5]], [/焙烙|雷彈|炸/, ['EX1', 0, 1.2]], [/擲刀|飛刀|投刀|鎌/, ['PR2', 0, 1.3]]];   /* 招名寫明丟什麼就飛什麼 */
    const PRE = { fire: ['FI1', 0, 1.7], ghost: ['P2_2', 0.7, 1.3], curse: ['P2_2', 0.7, 1.3], poison: ['WA6', 0, 1.6], thunder: ['TD5', 0, 2.0], water: ['WA2', 0, 1.7], ice: ['IC5', 0, 1.6], holy: ['WI7', 0, 1.7], wind: ['WI9', 0, 1.9], blood: ['WA6', 0, 1.5], earth: ['IM9', 0.6, 1.3], steel: ['SL8', 0, 1.8], claw: ['SL8', 0, 1.8], web: ['BD1', 0, 1.5] };
    const IMP = { fire: ['EX2', 'FI3'], ghost: ['SP3', 'DV4'], curse: ['DV4', 'MA6'], poison: ['WA9', 'EX6'], thunder: ['TD9', 'P1_5'], water: ['WA8', 'P3_4'], ice: ['IC8', 'IC3'], holy: ['WM7', 'WM6'], wind: ['WI3', 'WI8'], blood: ['DV4', 'EX6'], earth: ['WM9', 'EX9'], steel: ['SL9', 'SL3'], claw: ['CL8', 'CL2'], web: ['BD2', 'BD3'] };
    const NOV = { fire: ['EX2', 'EX3', 'EX4'], ghost: ['SP3', 'DV4'], curse: ['DV4', 'MA6'], poison: ['EX6', 'WA9'], thunder: ['P1_8', 'TD9'], water: ['WA8', 'WA3'], ice: ['IC3', 'IC8'], holy: ['WM7', 'WM6'], wind: ['WI8', 'WI3'], blood: ['DV4', 'EX6'], earth: ['EA8', 'EX9'], steel: ['SL5', 'SL3'], claw: ['CL2', 'CL9'], web: ['BD2', 'BD3'] };
    const GND = { fire: 'FI5', ghost: 'FI5', curse: 'BD8', poison: 'P3_3', thunder: 'P1_9', water: 'WA7', ice: 'IC7', holy: 'MA5', wind: 'IM7', blood: 'P3_3', earth: 'IM5', steel: 'IM7', claw: 'IM5', web: 'IM7' };
    const PIL = { fire: ['FI4', 1.5], ghost: ['FI4', 1.5], curse: ['P2_6', 1.5], poison: ['FI8', 1.5], water: ['WA4', 1.6], ice: ['IC3', 2.0], holy: ['P4_7', 0.8], wind: ['WI2', 1.6], blood: ['FI8', 1.5], earth: ['EA4', 2.0], steel: ['SL7', 1.8], claw: ['SL7', 1.8], web: ['BD8', 1.6] };
    const PTK = { fire: 'fire_ember', water: 'water_drop', ice: 'ice_snow', thunder: 'thunder_spark', wind: 'wind_leaf', earth: 'wind_dust' };
    /* 近身招：圖、寬（身高倍）、第幾格、其他 */
    const ARC = { '02': [['SL1', 2.7, 0], ['WI1', 2.5, 9]], '05': [['SL2', 3.2, 0], ['WM8', 2.9, 8]], '06': [['SL1', 2.3, 0], ['WI1', 2.4, 9], ['SL3', 2.4, 18]], '09': [['SL7', 2.1, 0], ['IM1', 2.3, 6, { g: 1 }], ['IM5', 2.6, 6, { g: 1, sy: 0.8, life: 1100 }]], '10': [['CL1', 2.2, 0], ['CL2', 2.6, 10]], '11': [['CL3', 1.9, 0], ['CL6', 2.4, 9]],
      '14': [['TH8', 1.7, 0], ['SL3', 2.8, 9]], '19': [['SL7', 2.3, 0], ['IM5', 3.6, 6, { g: 1, sy: 0.8, life: 1300 }], ['WM9', 2.6, 8, { g: 1 }], ['EX9', 1.8, 12]] };
    const RNGS = { '07': [['SL4', 3.2, 0], ['CL9', 2.9, 10], ['SL4', 3.8, 22]] };
    const T = () => PT(), KY = y => { const N = PN(); return N ? N.KP(y) : HH(); };
    const all = [...new Set([PRJ, PRE, IMP, NOV, GND, PIL].flatMap(o => Object.values(o).flatMap(v => Array.isArray(v) ? v.filter(z => typeof z === 'string') : [v])).concat(Object.values(ARC).concat(Object.values(RNGS)).flatMap(L => L.map(z => z[0])), ['PR8', 'PR7', 'PR6', 'EX1', 'TH1', 'TH2', 'TH3', 'TH6', 'WI5', 'MA1', 'MA2', 'MA3', 'P2_4', 'IL3', 'IL5', 'WA1', 'FI7', 'IC1', 'DV1', 'BD9', 'BD2', 'BD5', 'BD7', 'P2_7', 'CN9', 'P4_8', 'SL9', 'IM7', 'P2_3', 'P1_1', 'P1_2', 'P1_3', 'P2_1', 'CL5']))];
    const pre = () => { const t = T(); if (t) for (const n of all) t.ep(n); };
    const ready = () => { const t = T(); return !!t && all.every(n => t.ep(n)); };
    /* 三層零件：k＝身高像素、w＝身高倍；o.g＝貼地（往上抬半張） */
    function p3(n, x, y, k, w, C, o) { if (FXOFF) return; const t = T(); if (!t || !t.ep(n)) return; o = o || {}; const W = w * k, yy = o.g ? y - t.hOf(n, W) * (o.lift === undefined ? 0.4 : o.lift) * (o.sy || 1) : y, a = o.a || 1, b = { f: o.f || 1, rot: o.rot || 0, spin: o.spin || 0, life: o.life || 560, sy: o.sy || 1, fi: o.fi || 0.05, fp: o.fp || 2.6, rise: o.rise || 0, sx0: o.sx0 || 0.75, sx1: 1, t: -(o.wait || 0) }; if (FXP) b.pri = 1; if (o.at) b.at = o.at;
      if (FXL !== 1) t.part(n, x, yy, W * 1.1, Object.assign({}, b, { col: C[2], mode: 'source-over', a: 0.62 * a, grow: 0.1 })); t.part(n, x, yy, W, Object.assign({}, b, { col: C[0], mode: 'source-over', a: 0.95 * a, grow: 0.08 })); if (!FXL) t.part(n, x, yy, W * 0.9, Object.assign({}, b, { col: C[1], mode: 'lighter', a: 0.42 * a, grow: 0.06 })); }
    function spk(e, x, y, k, n, rise) { if (FXOFF) return; const t = T(); if (!t) return; const C = COL[e]; if (PTK[e]) t.pt(PTK[e], x, y, k, n, { sp: 5 }); else for (let i = 0; i < n; i++) t.later(i * 2, () => t.part('P4_8', x + (Math.random() - 0.5) * k, y - Math.random() * 0.7 * k, k * (0.16 + Math.random() * 0.14), { life: 700, col: C[i % 2], mode: 'lighter', a: 0.95, rise: rise || 40, fi: 0.15 })); }
    const gnd = (e, x, y, k, w, life) => p3(GND[e], x, y, k, w, COL[e], { g: 1, lift: 0.3, sy: 0.8, life: life || 1000, a: 0.75, fp: 1.8 });
    const imp = (e, x, y, k, w, life) => { p3(IMP[e][0], x, y - 0.5 * k, k, w, COL[e], { life: life || 520 }); if (w > 1.6) p3(IMP[e][1], x, y - 0.5 * k, k, w * 0.9, COL[e], { life: (life || 520) + 120, wait: 90 }); spk(e, x, y, k, w > 1.6 ? 6 : 3); };
    /* 飛行：n 格飛到，飛到就收 */
    function fly(e, P0, x0, y0, x1, y1, n, w, f) { if (FXOFF) return; const k = KY(y0), t0 = G.t, r = P0[1] + Math.atan2(y1 - y0, Math.abs(x1 - x0) || 1), at = () => { const q = (G.t - t0) / n; return q > 1.05 ? null : [x0 + (x1 - x0) * Math.min(1, q), y0 + (y1 - y0) * Math.min(1, q)]; };
      p3(P0[0], x0, y0, k, P0[2] * (w || 1), COL[e], { at, f, rot: r, life: Math.round((n + 6) * TK), fp: 6 }); }
    /* 專長沒寫動作類的招（原名冊招）：照招名、類型歸一類 */
    const catOf = (sk, ai) => { if (sk.cat) return sk.cat; const cc = sk.card || {}, d = (G.TK.CARDS && G.TK.CARDS.D && G.TK.CARDS.D.cards[cc.k]) || {}, n = sk.n || ''; if (d.cat) return d.cat;
      if (ai === 'arc') return /爪|撕/.test(n) ? '10' : /咬|啃|啄/.test(n) ? '11' : /掃|薙|橫/.test(n) ? '05' : /連|亂|三|雙/.test(n) ? '06' : /砸|槌|劈|重|拳|撞/.test(n) ? '09' : '02';
      if (ai === 'dash') return /刺|突|槍/.test(n) ? '08' : /躍|撲|俯|跳/.test(n) ? '12' : '01'; if (ai === 'ring') return /震|踏|砸|地/.test(n) ? '22' : /吼|嚎|咆|歌|鳴|聲/.test(n) ? '24' : /旋風|颶|嵐|渦|捲/.test(n) ? '21' : /旋|迴|回|斬|薙/.test(n) ? '07' : '23';
      if (ai === 'shot') return /息|噴|吐|光束/.test(n) ? '17' : /縛|網|鎖|絲|魅/.test(n) ? '26' : '03'; if (ai === 'circle') return /吸|吞|噬/.test(n) ? '25' : /落|降|雨|隕/.test(n) ? '18' : '04'; return ''; };
    /* 一招的畫面：全部排進 SKQ，傷害另外算 */
    /* 大小（身寬倍數）：[普攻, 招式, 奧義]，照放的人分級；身寬＝身高 ×1.15 */
    const TIER = { n: [1, 1.5, 2.2], e: [1.15, 1.7, 2.5], b: [1.4, 2.1, 3] }, BW = 1.15, tierK = (q, s) => { if (s.tierK) return s.tierK; const h = (G.TK.D.HB || {})[q.n] || {}, at = h.at || '', sm = (h.s || []).reduce((a, v) => a + v, 0); return s.bb || /^b_/.test(at) ? 'b' : sm >= 380 ? 'e' : 'n'; };
    const tier = (q, s) => TIER[tierK(q, s)].map(v => v * BW), NOM = { arc: 2.8, ring: 3.7, ultR: 5.2, shot: 2.1, orb: 2.1, circle: 3.6, pillar: 2.2, ult: 4.4, ultS: 2.2, dash: 3.0, buff: 2.7, rally: 2.0, heal: 1.9 }, P30 = p3, IMP0 = imp, GND0 = gnd, FLY0 = fly;
    function play(q, s, sk, ai, tg, at, me) { const FS = Math.min(1, tier(q, s)[sk.s === 'ult' ? 2 : 1] / (NOM[ai] || 2.8)), p3 = (n, x, y, k, w, C, o) => P30(n, x, y, k, w * FS, C, o), imp = (e, x, y, k, w, l) => IMP0(e, x, y, k, Math.max(0.6, w * FS), l), gnd = (e, x, y, k, w, l) => GND0(e, x, y, k, w * FS, l), fly = (e, P0, x0, y0, x1, y1, n, w, f) => FLY0(e, P0, x0, y0, x1, y1, n, (w || 1) * Math.max(0.7, FS), f); const e = el(q, sk), C = COL[e], cat = catOf(sk, ai), f = s.face, d = (sk.card && G.TK.CARDS && G.TK.CARDS.D && G.TK.CARDS.D.cards[sk.card.k]) || {}, tag = d.tag || mainOf(q.n), mg = !PHY.has(e), k = KY(s.y) * (s.bb ? Math.max(1, Math.min(1.45, s.size || 1)) : 1),   /* 大體型的頭目：特效跟著放大 */ spr = !!(sk.fx && fxRec(sk.fx)), Q = (dt, fn) => SKQ.push({ at: at + dt, fn, fxo: 1 }), nh = Math.min(6, (sk.card && sk.card.n) || 1), tx = tg ? tg.x : s.x, ty = tg ? tg.y : s.y;
      const P0 = (THROW.find(z => z[0].test(sk.n || '')) || [])[1] || (PRJ[tag] && !(mg && !/符術|翼擊|蛛絲/.test(tag)) ? PRJ[tag] : PRE[e]);
      if (me) { if (mg || ai === 'heal' || ai === 'buff') p3('P2_4', s.x, s.y, k, 1.9, C, { sy: 0.45, life: 620, a: 0.9 }); else p3('SL9', s.x + f * 0.35 * k, s.y - 0.75 * k, k, 0.7, C, { life: 340 }); }
      if (ai === 'arc') { const L = (ARC[cat] || ARC['02']).slice(spr ? 1 : 0); let last = 0; for (let i = L.length; i < nh; i++) L.push([L[i % L.length][0], L[i % L.length][1], i * 9, L[i % L.length][3]]);
        L.forEach(([n, w, dt, o], i) => { last = Math.max(last, dt); Q(dt, () => { const g = o && o.g; p3(n, s.x + f * (g ? 0.95 : 0.85) * k, g ? s.y : s.y - 0.55 * k, k, w, C, Object.assign({ f, rot: g ? 0 : (i % 2 ? -0.25 : 0.05) + (Math.random() - 0.5) * 0.2, life: 520 }, o || {})); }); });
        Q(4, () => { p3('IM7', s.x + f * 1.1 * k, s.y, k, 1.8, COL.earth, { g: 1, life: 760, a: 0.6 }); if (mg) spk(e, s.x + f * k, s.y, k, 6); }); if (mg) Q(last + 2, () => gnd(e, s.x + f * 1.1 * k, s.y, k, 1.9)); if (cat === '19' || cat === '09') Q(6, () => { SC.shake = Math.max(SC.shake || 0, me ? 5 : 0); if (!FXOFF && VX.debris2) VX.debris2({ x: s.x + f * k, y: s.y, n: 6, spd: 1.1, up: 1.4 }); }); }
      else if (ai === 'ring' || ai === 'ultR') { const U = ai === 'ultR', m = U ? 1.25 : 1, D = U ? [0, 18, 40] : [0, 24], y0 = () => s.y - 0.55 * KY(s.y);
        if (!U && cat === '21') { const n = e === 'water' ? 'WA4' : e === 'fire' ? 'FI8' : 'WI2'; Q(0, () => { p3(n, s.x + f * 0.4 * k, s.y, k, 2.1, C, { g: 1, lift: 0.46, life: 1300, fp: 3 }); for (const g of [1, -1]) { const t0 = G.t, x0 = s.x, h = T() ? T().hOf(n, 1.5 * k) * 0.46 : k; p3(n, x0, s.y, k, 1.5, C, { at: () => [x0 + g * Math.min(1, (G.t - t0) / 50) * 1.8 * k, s.y - h], life: 1100, fp: 3 }); } }); for (const z of D) Q(z, () => spk(e, s.x, s.y, k, 7)); }
        else if (!U && cat === '22') { Q(0, () => { p3('IM1', s.x + f * 0.3 * k, s.y, k, 2.4, C, { g: 1, life: 560 }); p3('IM5', s.x, s.y, k, 4.0, COL.earth, { g: 1, lift: 0.25, sy: 0.7, life: 1400, fp: 1.8 }); p3('IM7', s.x, s.y, k, 3.4, COL.earth, { g: 1, life: 900, a: 0.7 }); SC.shake = Math.max(SC.shake || 0, me ? 7 : 0); if (!FXOFF && VX.debris2) VX.debris2({ x: s.x, y: s.y, n: 8, spd: 1.3, up: 1.6 }); }); Q(24, () => { for (const g of [1, -1]) p3('WM9', s.x + g * 1.2 * k, s.y, k, 1.9, C, { g: 1, life: 760 }); }); }
        else if (!U && cat === '24') { for (let i = 0; i < 3; i++) Q(i * 9, () => { for (const g of [1, -1]) p3(g === f ? 'IL3' : 'P2_7', s.x + g * (0.8 + i * 0.5) * k, s.y - 0.7 * k, k, g === f ? 2.0 + i * 0.4 : 1.0 + i * 0.25, C, { f: g, life: 620, a: g === f ? 1 : 0.7 }); }); Q(26, () => gnd(e, s.x, s.y, k, 2.6)); }
        else if (!U && (cat === '23' || (mg && cat !== '07'))) { NOV[e].forEach((n, i) => Q(i * 10, () => p3(n, s.x, s.y - 0.55 * k, k, 2.7 + i * 0.5, C, { life: 640 }))); Q(0, () => spk(e, s.x, s.y, k, 9)); Q(16, () => gnd(e, s.x, s.y, k, 3.0, 1200)); }
        else { const cw = e === 'claw' || cat === '10', L = cw ? [['CL9', 3.0], ['CL2', 3.2], ['CL9', 3.8]] : [['SL4', 3.2], ['CL9', 3.0], ['SL4', 3.9]], DT = U ? D : [0, 12, 24]; L.forEach(([n, w], i) => Q(DT[i], () => { p3(n, s.x, y0(), k, w * m * (U ? 1 + i * 0.12 : 1), C, { f: i % 2 ? -f : f, rot: (i % 2 ? 0.2 : -0.12), life: 560, spin: n === 'CL9' ? -0.006 * f : 0 }); if (U) SC.shake = Math.max(SC.shake || 0, me ? 3 + i * 2 : 0); }));
          if (U) Q(D[2] + 3, () => { p3(NOV[e][0], s.x, y0(), k, 4.6, C, { life: 760 }); p3('IM5', s.x, s.y, k, 4.6, COL.earth, { g: 1, lift: 0.25, sy: 0.7, life: 1500, fp: 1.8 }); spk(e, s.x, s.y, k, 12); if (!FXOFF && VX.debris2) VX.debris2({ x: s.x, y: s.y, n: 9, spd: 1.4, up: 1.7 }); }); else Q(6, () => p3('IM7', s.x, s.y, k, 3.0, COL.earth, { g: 1, life: 800, a: 0.55 })); } }
      else if (ai === 'shot' || ai === 'orb') { const x0 = s.x + f * 0.5 * k, y0 = s.y - 0.65 * k, y1 = ty - 0.5 * KY(ty), kt = KY(ty);
        if (cat === '17') { const R = Math.max(2.2, Math.min(4.8, Math.abs(tx - s.x) / k + 0.6)), n = { fire: 'FI7', water: 'WA1', ice: 'IC1' }[e] || 'IL5'; Q(0, () => { if (FXOFF) return; const EL = G.YSK && G.YSK.ELFX; p3(n, s.x + f * R * 0.52 * k, y0, k, R, C, { f, life: 900, fp: 3, sx0: 0.4 }); if (EL && EL.KIND) try { EL.KIND.breath({ face: f }, { p: e, soul: e === 'ghost' || e === 'curse' ? 1 : 0, mist: e === 'poison' ? 1 : 0, drops: e === 'water' ? 1 : 0, snow: e === 'ice' ? 1 : 0 }, C, s.x, y0, k, me ? 50 : 30, s.y, R); } catch (z) {} }); }
        else if (cat === '26') { const n = /鎖|鍊|鏈/.test(sk.n + tag) ? 'BD9' : /絲|網|蛛/.test(sk.n + tag) ? 'BD1' : /尾|身|蛇|纏/.test(sk.n + tag) ? 'BD7' : null; if (n) Q(0, () => { p3(n, (s.x + tx) / 2, (y0 + y1) / 2, k, Math.max(1.8, Math.abs(tx - s.x) / k), C, { f, rot: Math.atan2(y1 - y0, Math.abs(tx - s.x) || 1), life: 700, sx0: 0.3 }); }); else Q(0, () => fly(e, PRE[e], x0, y0, tx, y1, 16, 1, f)); Q(18, () => { p3(n === 'BD1' ? 'BD2' : mg && !n ? 'P2_3' : 'BD5', tx, ty - 0.5 * kt, kt, 2.0, C, { life: 1000, fp: 3 }); }); }
        else { const m = Math.max(nh, /和弓|弩機|鐵砲|翼擊|符術|投擲/.test(tag) ? 3 : 1); for (let i = 0; i < Math.min(5, m); i++) Q(i * 4, () => fly(e, P0, x0, y0, tx + (i - (m - 1) / 2) * 0.12 * k, y1 + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.16 * k, 16, m > 1 ? 0.9 : 1.15, f)); }
        Q(18, () => { imp(e, tx, ty, kt, me ? 2.1 : 1.8, 620); }); Q(22, () => gnd(e, tx, ty, kt, 2.2, 1100)); }
      else if (ai === 'circle') { const kt = KY(ty), fall = cat === '18', sp = [[-0.7, -0.1], [0.75, 0.12], [0, 0.02]];
        Q(0, () => { if (cat === '25') { p3('DV1', tx, ty - 0.2 * kt, kt, 3.2, C, { sy: 0.55, life: 1500, fp: 3 }); p3('MA6', tx, ty - 0.2 * kt, kt, 2.0, C, { sy: 0.55, f: -1, life: 1400, a: 0.7 }); } else p3('MA3', tx, ty, kt, 3.6, C, { g: 1, lift: 0.32, life: 1700, fp: 3.4, sx0: 0.6 }); });
        for (const z of [30, 60]) { if (fall) sp.forEach(([a, b], i) => Q(z - 12 + i * 3, () => { const X = tx + a * kt, Y = ty + b * kt; fly(e, e === 'earth' ? ['IM9', 2.0, 1.2] : ['TH6', 0, 1.6], X - f * 1.2 * kt, Y - 3.6 * kt, X, Y - 0.3 * kt, 12, 1, f); })); Q(z, () => sp.forEach(([a, b], i) => { if (me || i < 2) imp(e, tx + a * kt, ty + b * kt, kt, 1.5, 560); })); }
        Q(60, () => gnd(e, tx, ty, kt, 3.0, 1100)); }
      else if (ai === 'pillar' || ai === 'ult') { const U = ai === 'ult', m = U ? 1.35 : 1, L = (sk.tgs || foesNear(s.x, s.y, RNG[ai])).slice(0, me ? 5 : 3); if (U) p3('MA3', s.x, s.y, k, 4.0, C, { g: 1, lift: 0.32, life: 1700, fp: 2, a: 0.6 });
        L.forEach((o, i) => Q(10 + i * 12, () => { if (o.st === 'dead' && !o.x) return; const kt = KY(o.y), x = o.x, y = o.y; if (FXOFF) return; if (e === 'thunder' && G.YSK && G.YSK.ELFX) { try { G.YSK.ELFX.KIND.strike({ face: f }, { p: 'thunder' }, C, x, y, kt * m, 50, y, 0.8); } catch (z) {} } else { const [n, w] = PIL[e]; p3(n, x, n === 'P4_7' ? y - 1.3 * kt * m : y, kt, w * m, C, n === 'P4_7' ? { sy: 1.3, life: 900, fp: 3 } : { g: 1, lift: 0.46, life: 900, fp: 3 }); }
          imp(e, x, y, kt, 1.5 * m, 640); gnd(e, x, y, kt, 1.9 * m, 1200); SC.shake = Math.max(SC.shake || 0, me ? 6 : 0); }));
        if (U && L.length) Q(16 + L.length * 12, () => { const x = L.reduce((a, o) => a + o.x, 0) / L.length, y = L.reduce((a, o) => a + o.y, 0) / L.length, kt = KY(y); NOV[e].forEach((n, i) => p3(n, x, y - 0.6 * kt, kt, 4.2 + i * 0.5, C, { life: 760, wait: i * 130 })); spk(e, x, y, kt, 12); SC.shake = Math.max(SC.shake || 0, me ? 9 : 0); }); }
      else if (ai === 'ultS') { const L = (sk.tgs || foesNear(s.x, s.y, RNG.ult || 600)).slice(0, me ? 6 : 3), x0 = s.x + f * 0.5 * k, y0 = s.y - 0.65 * k; L.forEach((o, i) => { const X = o.x, Y = o.y, kt = KY(Y); Q(i * 7, () => fly(e, P0, x0, y0, X, Y - 0.5 * kt, 12, 1.2, X >= s.x ? 1 : -1)); Q(i * 7 + 12, () => { imp(e, X, Y, kt, 2.2, 640); gnd(e, X, Y, kt, 1.8, 1000); SC.shake = Math.max(SC.shake || 0, me ? 4 : 0); }); }); }
      else if (ai === 'dash') { const t = cat === '08' ? 'TH1' : cat === '12' ? 'WI5' : 'WI9'; Q(-8, () => { p3('TH3', s.x - f * 0.3 * k, s.y, k, 2.2, COL.earth, { g: 1, f, life: 760, a: 0.7 }); p3(t, s.x, s.y, k, 2.6, C, { f, at: () => [s.x - f * 0.3 * k, s.y - 0.55 * k], life: 460, fp: 3 }); });
        if (cat === '08') [['TH1', 2.6], ['TH2', 3.0], ['SL6', 3.2]].forEach(([n, w], i) => Q(6 + i * 8, () => p3(n, s.x + f * 1.0 * k, s.y - (0.5 + (i - 1) * 0.18) * k, k, w, C, { f, life: 460 }))); else if (cat === '11') Q(8, () => p3('CL3', s.x + f * 0.8 * k, s.y - 0.55 * k, k, 2.2, C, { f, life: 620 })); else if (cat === '12') Q(9, () => { p3('IM1', s.x + f * 0.4 * k, s.y, k, 2.6, C, { g: 1, life: 640 }); p3('IM5', s.x + f * 0.4 * k, s.y, k, 3.0, COL.earth, { g: 1, lift: 0.25, sy: 0.7, life: 1300 }); }); else if (!spr) Q(8, () => p3(e === 'claw' ? 'CL1' : 'SL1', s.x + f * 0.7 * k, s.y - 0.55 * k, k, 2.6, C, { f, life: 560 }));
        Q(10, () => { imp(e, s.x + f * 0.9 * k, s.y, k, 1.9, 620); p3('IM7', s.x, s.y, k, 2.2, COL.earth, { g: 1, life: 800, a: 0.6 }); SC.shake = Math.max(SC.shake || 0, me ? 4 : 0); }); Q(16, () => { if (mg) gnd(e, s.x + f * 0.8 * k, s.y, k, 2.0, 1000); }); }
      else if (ai === 'buff') Q(0, () => { p3('MA1', s.x, s.y - 0.55 * k, k, 2.7, C, { life: 1400, fp: 3, a: 0.85 }); spk(e, s.x, s.y, k, 6); });
      else if (ai === 'rally') { for (let i = 0; i < 3; i++) Q(i * 8, () => { for (const g of [1, -1]) p3('P2_7', s.x + g * (0.7 + i * 0.5) * k, s.y - 0.75 * k, k, 0.9 + i * 0.3, C, { f: g, life: 640 }); }); Q(4, () => p3('CN9', s.x, s.y, k, 2.0, C, { g: 1, lift: 0.46, life: 1100, a: 0.8 })); }
      else if (ai === 'heal') Q(0, () => { p3('MA2', s.x, s.y, k, 1.9, C, { g: 1, lift: 0.45, life: 1100, a: 0.85 }); }); }
    /* 頭目類武將用自己原本的招：原招在合戰裡幾乎沒有畫面的（229 位逐招實測，最大面積或時間不到標準），補一層同類型的特效；敵我、有沒有在操作都一樣
     * 鍵＝頭目/招式；值＝[施放類型, 動作類, 屬性] */
    const BFX = { 'doma/bind': ['shot', '26', 'curse'], 'ezo/claw': ['arc', '10', 'claw'], 'ezo/pillar': ['pillar', '20', 'fire'], 'ezo/shove': ['dash', '01', 'claw'], 'gd_hel/hands': ['circle', '04', 'curse'], 'gd_sigrun/thrust': ['dash', '08', 'holy'], 'ibaraki/claw': ['arc', '10', 'claw'], 'ibaraki/slam': ['ring', '22', 'earth'],
      'kama/bamboo': ['arc', '05', 'wind'], 'kama/boom': ['shot', '16', 'wind'], 'kama/spin': ['ring', '21', 'wind'], 'kappa/roll': ['dash', '01', 'water'], 'kappa/spit': ['shot', '03', 'water'], 'ol_athena/counter': ['arc', '14', 'holy'], 'ol_chimera/pounce': ['dash', '12', 'claw'], 'ol_chimera/roar': ['ring', '24', 'fire'], 'ol_minotaur/charge': ['dash', '01', 'earth'],
      'ol_nemean_lion/claw': ['arc', '10', 'claw'], 'ol_nemean_lion/pounce': ['dash', '12', 'claw'], 'ol_polyphemus/sweep': ['arc', '05', 'earth'], 'ol_sphinx/claw': ['arc', '10', 'claw'], 'omagatsuhi/beam': ['shot', '17', 'curse'], 'oni/chain': ['shot', '26', 'steel'], 'oni/sweep': ['arc', '05', 'steel'], 'raiju/dash': ['dash', '01', 'thunder'], 'seimei/barrier': ['buff', '15', 'holy'],
      'shuten/combo': ['arc', '06', 'steel'], 'shuten/toss': ['shot', '16', 'water'], 'susanoo/overhead': ['arc', '09', 'wind'], 'sz_av_fuxi/skill2': ['ring', '24', 'holy'], 'sz_av_haotian/skill2': ['arc', '05', 'holy'], 'sz_av_kongtong/skill2': ['shot', '17', 'holy'], 'sz_av_kunlun/skill1': ['arc', '02', 'ice'], 'sz_av_kunlun/skill2': ['dash', '01', 'ice'], 'sz_av_nuwa/skill3': ['ring', '22', 'earth'],
      'sz_av_pangu/skill1': ['arc', '19', 'earth'], 'sz_av_shennong/skill2': ['circle', '04', 'poison'], 'sz_av_xuanyuan/skill1': ['dash', '08', 'holy'], 'sz_av_xuanyuan/skill2': ['shot', '03', 'holy'], 'sz_hugong/skill2': ['shot', '16', 'holy'], 'sz_jiguan_chief/skill1': ['ring', '07', 'steel'], 'sz_jiuying/water': ['shot', '17', 'water'], 'sz_kronos/skill3': ['arc', '05', 'curse'], 'sz_niumo/skill1': ['arc', '06', 'steel'],
      'sz_taotie/skill1': ['circle', '25', 'curse'], 'sz_taotie/skill3': ['dash', '01', 'earth'], 'sz_taowu/harden': ['buff', '15', 'earth'], 'sz_zaochi/shield': ['buff', '15', 'steel'], 'sz_zaochi/thrust': ['dash', '08', 'steel'], 'ts_chiyou/slash': ['arc', '09', 'blood'], 'ts_oni/sweep': ['arc', '05', 'claw'], 'tsuchigumo/spit': ['shot', '26', 'web'], 'tsuchigumo/stab': ['arc', '19', 'claw'],
      'vp_dracula/blade': ['arc', '02', 'blood'], 'vp_dracula/drain': ['circle', '25', 'blood'], 'watatsumi/pillars': ['pillar', '20', 'water'], 'watatsumi/thrust': ['dash', '08', 'water'], 'yoshitsune/iai': ['arc', '02', 'steel'] };
    /* 被打到的人身上（每招上限：操作中 4、其他 2） */
    const hit = (q, sk, o, big) => { const e = el(q, sk), k = KY(o.y); p3('SL9', o.x + (Math.random() - 0.5) * 0.2 * k, o.y - 0.5 * k, k, big ? 0.85 : 0.65, COL[e], { life: 360 }); spk(e, o.x, o.y, k, 2); };   /* 每個被打到的人：小火花（主特效只有一個） */
    /* 被補血、加盾、號令的人 */
    const boon = (kind, q, sk, o) => { const e = el(q, sk), C = COL[e], k = KY(o.y); if (kind === 'heal') { p3('P4_7', o.x, o.y - 1.1 * k, k, 0.75, C, { sy: 1.4, life: 1100, a: 0.75 }); spk('holy', o.x, o.y, k, 7, 70); } else if (kind === 'buff') p3('MA1', o.x, o.y - 0.5 * k, k, 1.6, C, { life: 1100, a: 0.75, fp: 3 }); else p3('CN9', o.x, o.y, k, 1.3, C, { g: 1, lift: 0.46, life: 1000, a: 0.75 }); };
    /* 普攻：近身＝揮出去的刀光（爪、棍、槍各自的圖），第三下最大；遠距＝飛過去再炸 */
    const CLW = /爪擊|獸型衝撲|咬擊|尾鞭|蛇身/, BLU = /重棍|重甲|戰斧|重裝武鬥|持盾|角撞|滾輪/, THR = /長槍|和弓|弩機|鐵砲/, SW = { claw: ['CL1', 'CL5', 'CL2'], blunt: ['SL2', 'WM8', 'SL7'], thrust: ['TH1', 'SL6', 'TH1'], cut: ['SL1', 'SL2', 'WI1'] };
    const FLYN = 18;   /* 遠程普攻飛行格數 */
    const swing = q => { const m = mainOf(q.n), c = CLW.test(m) ? 'claw' : BLU.test(m) ? 'blunt' : THR.test(m) ? 'thrust' : 'cut', e0 = TAG[m] || 'steel', C = COL[c === 'claw' && e0 === 'poison' ? 'claw' : e0]; return (s, L) => { FXP = s === K.pos ? 1 : 0; FXL = FXP ? 0 : (K.fms || 0) > 22 ? 1 : 2; const i = s._rq || 0, k = KY(s.y), f = s.face, tw = tier(q, s)[0], w = [1, 1.05, 1.3][i] * tw; p3(SW[c][i], s.x + f * 0.8 * k, s.y - 0.55 * k, k, w, C, { f, rot: (i === 1 ? -0.2 : 0.05) + (Math.random() - 0.5) * 0.2, life: i === 2 ? 560 : 440 }); if (i === 2) p3('IM7', s.x + f * k, s.y, k, 1.6, COL.earth, { g: 1, life: 640, a: 0.55 });
      for (const o of L.slice(0, s === K.pos ? 3 : 1)) { const ko = KY(o.y); p3('SL9', o.x, o.y - 0.5 * ko, ko, i === 2 ? 1.2 : 0.9, C, { life: 380 }); } FXP = FXL = 0; }; };
    const bolt = q => { const m = mainOf(q.n), e = !TAG[m] || TAG[m] === 'holy' ? 'ghost' : TAG[m],   /* 光術、法器類的普攻用藍色（金色在亮地面上看不清楚） */ P0 = PRJ[m] || PRE[e];
      const fire = (s, o) => { const pri = FXP = s === K.pos ? 1 : 0, lt = FXL = pri ? 0 : (K.fms || 0) > 22 ? 1 : 2, k = KY(s.y), x = o.x, y = o.y, ko = KY(y), big = (s._rq || 0) === 2, tw = tier(q, s)[0]; fly(e, P0, s.x + s.face * 0.45 * k, s.y - 0.65 * k, x, y - 0.5 * ko, FLYN, (big ? 1.15 : 0.95) * Math.max(0.9, tw / 1.3), x >= s.x ? 1 : -1); SKQ.push({ at: G.t + FLYN, pri, lt, fn: () => imp(e, x, y, ko, tw * (big ? 1.25 : 1), 480) }); FXP = FXL = 0; };
      fire.fly = FLYN; fire.pre = s => { FXP = s === K.pos ? 1 : 0; FXL = FXP ? 0 : 2; const k = KY(s.y); p3('P2_4', s.x + s.face * 0.42 * k, s.y - 0.62 * k, k, 0.75, COL[e], { life: 360, fp: 3 }); spk(e, s.x + s.face * 0.42 * k, s.y - 0.4 * k, k, 3, 20); FXP = FXL = 0; }; return fire; };   /* 手上先發光，再慢慢飛過去 */
    /* 沒在操作的武將這一招畫不畫：畫面內、同時不超過上限 */
    const act = []; const allow = s => { for (let i = act.length - 1; i >= 0; i--) if (act[i] <= G.t) act.splice(i, 1); if (Math.abs(s.x - SC.cam.x) > SC.view().vw * 0.6 + 60) return 0; const n = act.length; if (n >= 9) return 0; act.push(G.t + 60); return n >= ((K.fms || 0) > 22 ? 1 : 3) ? 2 : 1; };   /* 1＝完整、2＝簡化、0＝不畫 */
    /* 26 每放一招就通知一次（敵我頭目都會）：照原招的命中時間補特效 */
    const boss = (e, m) => { const c = K.c, f = m && e && e.enc && BFX[e.enc.id + '/' + m.k]; if (!f || !c || !c.tk || c.done) return; const me = e === K.pos, foe = !e.ally; const av = me ? 1 : allow(e); if (!av) return; const T1 = Array.isArray(m.E) ? m.E[0] : typeof m.T === 'number' ? m.T : 24, q = { n: e.tkGen || (e.enc && e.enc.name) || '' };
      const L = foe ? friends(c).concat(K.pos ? [] : [H]) : G.E.filter(o => o.kz && o.st !== 'dead' && o.hp > 0 && !o.wo); let tg = null, bd = 1e9; for (const o of L) { const d = Math.hypot(o.x - e.x, (o.y - e.y) * 1.4); if (d < bd) { bd = d; tg = o; } } if (tg && bd > 700) tg = null; if (!tg) tg = { x: e.x + (e.face || 1) * 200, y: e.y };
      const n0 = SKQ.length; play(q, e, { n: MVN[m.k] || '', el: f[2], cat: f[1], card: {}, tgs: L.filter(o => Math.hypot(o.x - e.x, (o.y - e.y) * 1.4) < 520).slice(0, 5) }, f[0], tg, G.t + Math.max(6, Math.min(70, Math.round(T1) - (f[0] === 'shot' ? 14 : 2))), me); for (let i = n0; i < SKQ.length; i++) { SKQ[i].pri = me ? 1 : 0; if (av === 2) SKQ[i].lt = 1; } };
    return { boss, play, tier, hit, boon, swing, bolt, allow, pre, ready, el, catOf, COL }; })();
  const RNG = { summon: 480, orb: 520, circle: 520, pillar: 560, shot: 440, arc: 170, ring: 150, dash: 300, ysk: 260, ult: 300, ultR: 240, ultS: 520 };
  /* 這一場會上場的圖集鍵：武將（敵我）、敵兵、我方兵 */
  function glKeep(c) { const S = new Set(), D = G.TK.D.HB || {}, add = t => { if (!t) return; S.add(t); S.add('e_' + t); for (const u of [G.enemyUnit && G.enemyUnit(t), G.ANIM.get(t)]) if (u && u.key) S.add(u.key); };
    if (!c.tk.exp) { const L = [...new Set((c.foeQ || []).slice(0, 80).map(q => (q.at ? aliasType(q.at) : q.t)).filter(Boolean))]; for (const t of L) { const u = G.enemyUnit(t), w = u && K.tintU(u, '#b0301e'); if (w) for (let i = 0; i < w.imgs.length; i++) if (w.imgs[i] && !w._up) { w._up = 1; break; } } }   /* 布陣時先把敵兵的換色圖做好 */
    for (const q of (c.tk.gens || []).concat(c.tk.fg || [])) add((D[q.n] || {}).at); for (const q of (c.foeQ || []).slice(0, 60)) { add(q.at); add(q.t); } for (const k in TNT) S.add(TNT[k].key); for (const e of G.E) add(e.type); for (const u of c.units) add((u.U || {}).u); G.GLR.TK = S; }
  /* 敵將放招用：找我方的人、照武將數值打、敵方的同伴 */
  const foeSees = (c, x, y, r) => G.TK.SG.ours(c).filter(o => o.hp > 0 && !o.eng && Math.hypot(o.x - x, (o.y - y) * 1.4) < r);
  const foePals = () => G.E.filter(e => e.kz && !e.wo && e.st !== 'dead' && e.hp > 0);
  function foeHit(c, s, o, m) { if (!o || o.hp <= 0) return; K.XD = Math.max(1, Math.round((s.tks && (o.tks || o === H) ? TKS.dmg(s, o === H ? H.tks || {} : o.tks) : 10) * m * (o.tkSh > G.t ? 0.6 : 1) * (s.tkGen && c.units.includes(o) ? K.genK() : 1))); try { G.TK.SG.hurtOurs(c, o, K.XD, s); } catch (x) { console.warn('tk foe hit', x); } finally { K.XD = 0; } }
  function kitCast(c, q, s, k) { try { return kitCast0(c, q, s, k); } finally { FXOFF = false; FXL = 0; FXP = 0; } }
  /* 殘影用施放者自己的圖集：頭目圖集的動作名不是 idle／walk／attack，照名字對一份 */
  const sumCl = (u, K0) => { const A = G.ANIM && G.ANIM.get(u), L = A && A.act ? Object.keys(A.act).filter(x => A.act[x].f && A.act[x].f.length >= 2) : []; if (!L.length) return undefined; const f = re => L.find(x => re.test(x));
    const id = f(/(^|_)idle/) || L[0]; return { idle: id, walk: f(/walk|run|move/) || id, attack: (K0 && K0.cl && K0.cl.attack) || (K0 && K0.cmb && K0.cmb[0]) || f(/attack|slash|claw|bite|strike|swipe|tail/) || id, hurt: f(/hurt|hit/) || id }; };
  function kitCast0(c, q, s, k) { const K0 = kitOf(q), sk = K0 && K0.sk.find(x => x.s === k); if (!sk || s._skT > G.t || s.st === 'dead' || (s.st === 'hurt' && !q.foe)) return false; const fo = !!q.foe, FN = fo ? (x, y, r) => foeSees(c, x, y, r) : foesNear, FR = fo ? foePals : friends;   /* fo＝敵將放招：找我方的人打、幫敵方的人 */
      /* 普攻中可以直接放招（打斷普攻） */ const cd = q.kcd || (q.kcd = {}); if (cd[k] > G.t) return false;
    const cc = sk.card || null, PK = cc ? cc.pk : '', V = cc ? cc.v : 1, me = s === K.pos, q0 = SKQ.length;   /* r3.826：招式卡的當級參數 */
    const RL = cc ? V / Math.max(0.01, cc.v1) : 1, RK = cc && /^(r|w|ang)$/.test(PK) ? RL : 1, DK = cc && PK === 'dist' ? RL : 1;   /* 範圍、距離：照一級的比例放大（度數、身長、百分比都一樣） */
    const ai = sk.ai, tg0 = FN(s.x, s.y, (RNG[ai] || 520) * DK).sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y))[0];
    if (fo && ai === 'summon') return false;
    const tg = tg0 || (me && !c.tk.watch ? { x: s.x + (s.face || 1) * 230, y: s.y, _dm: 1 } : null);   /* 玩家操作：附近沒有敵人也放得出來（往面向放） */
    if (ai !== 'heal' && ai !== 'buff' && ai !== 'rally' && !tg) return false;
    cd[k] = G.t + sk.cd; s._skT = G.t + 45; const isP = q.kind === 'party' || !!s.bb; if (fo && !isP) { const u9 = G.enemyUnit(s.type), r9 = u9 && (u9.act.attack || u9.act.atk); s.st = 'atk'; s.t = 0; s.atkHit = true; s.atkMs = r9 ? Math.max(500, A.dur(r9)) : 700; if (u9 && sk.clip && u9.act[sk.clip]) s._an = { n: sk.clip, t0: G.t, u: G.t + 45 }; }   /* 夥伴、頭目單位：動作狀態由各自系統管 */ if (!isP && !fo) { s.st = 'atk'; s.t = 0; s.hit = 1; s.mv = 0; s.cd = 40; } if (tg && !tg._dm) s.face = tg.x >= s.x ? 1 : -1;   /* 夥伴：本傳夥伴自己的動作狀態不動 */ if (me) K.note(sk.n + (cc ? ' ' + ['Ⅰ', 'Ⅱ', 'Ⅲ'][cc.lv - 1] : ''), 1);   /* 招名立刻換（不排隊）；只顯示操作中的武將 */
    if (sk.clip && !isP && !fo) { if (!('_cl0' in s)) s._cl0 = s.cl; const cl0 = s._cl0, tok = s._clT = (s._clT || 0) + 1; s.cl = Object.assign({}, cl0 || {}, { attack: sk.clip }); SKQ.push({ at: G.t + 60, fn: () => { if (s._clT === tok) s.cl = cl0; } }); }   /* 連續施放：只有最後一招負責還原（原本會把上一招的動作當成原動作還回去） */   /* 用他自己圖集裡的那段動作 */
    const at = G.t + 22, atk = s.atk, P = K0.pal || XU, N = PN(), KP = y => (N ? N.KP(y) : HH()), hit = (e, m, big) => fo ? foeHit(c, s, e, m) : G.damageOni(e, m, !!big, false, Object.assign({ party: { face: s.face, mally: 1, x: s.x, y: s.y }, atk, crit: 10, critD: 150 }, cc ? { tkM: m } : {}, s.tks ? { tkA: s.tks } : {}));   /* 卡制：倍率照卡（m 已含段數拆分） */
    let nfx = 0; const av = me ? 1 : sk ? FXK.allow(s) : 0, vis = !!av, HM = me ? 4 : 2; if (!vis) FXOFF = true; FXL = av === 2 ? 1 : 0; FXP = me ? 1 : 0;   /* 沒在操作的武將：同時 3 招完整，再多就畫簡化版 */
    const TG = cc ? (cc.tgt || (sk.s === 'ult' ? 8 : 6)) : 99, NH = cc ? cc.n : 1, MK = cc ? (NH > 1 ? cc.cap / NH : 1) * (PK === 'dmg' || PK === 'buff' && ai !== 'buff' && ai !== 'rally' ? V / Math.max(0.01, cc.v1) : 1) : 1;
    const ctl = e => { if (!cc) return; if (PK === 'kb') { const d = V * HH() * (e.boss || e.kzBoss ? 0.3 : 1), dx = Math.sign(e.x - s.x) || s.face; for (let i = 0; i < 6; i++) { const nx = e.x + dx * d / 6; if (!SC.walkable(nx, e.y)) break; e.x = nx; } }
      else if (PK === 'slow') { e.db = e.db || {}; e.db.slow = Math.max(e.db.slow || 0, Math.min(0.6, V)); e.slowT = Math.max(e.slowT || 0, 180); }
      else if (PK === 'dur' && /控制|束縛|定身|凍|暈/.test(cc.up + (cc.rule || '')) && !(e.boss || e.kzBoss) && !(e._tkCC > G.t)) { e.stun = Math.max(e.stun || 0, Math.min(48, Math.round(V * 60))); e._tkCC = G.t + 120; } };   /* 控制：單次最多 0.8 秒，同目標 2 秒內不再控；主將不吃 */
    const area0 = (x, y, r, m, big, ff) => { const L = FN(x, y, r * RK).filter(e => !ff || (e.x - s.x) * ff > -20).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)).slice(0, TG); for (const e of L) { hit(e, (cc ? (sk.s === 'ult' ? (cc.hid ? 2.35 : 2) : 1) / ({ ring: 2, circle: 2, ultR: 3 }[ai] || 1) : m) * MK * ((PK === 'brk' && (e.elite || e.boss || e.kzBoss)) ? 1 + 0.15 * cc.lv : 1) * (PK === 'pen' ? 1 + V * 0.5 : 1), big); ctl(e); if (nfx < HM) { nfx++; FXK.hit(q, sk, e, big); } } return L.length; };
    const area = (x, y, r, m, big, ff) => { area0(x, y, r, m, big, ff); for (let i = 1; i < NH; i++) SKQ.push({ at: G.t + i * 8, off: !vis, pri: me ? 1 : 0, fn: () => { nfx = 0; area0(x, y, r, m, false, ff); } }); };   /* 多段：同一目標總額 1／1.2／1.35 倍，按段拆 */
    if (ai !== 'summon' && ai !== 'ysk' && vis) FXK.play(q, s, fo ? Object.assign({}, sk, { tgs: FN(s.x, s.y, RNG[ai] || 520) }) : sk, ai, tg, at, me);
    if (ai === 'summon') { const sm = (cc && cc.sum) || { n: 1, dur: 5 }, HB0 = (G.TK.D.HB || {})[q.n] || {}, own = q.n, ML = G.MALLY;   /* r3.826：天下爭霸召喚＝我方限時小兵／殘影（不重召、不給戰利品） */
      if (ML) SKQ.push({ at, fn: () => { const mine = ML.list.filter(x => x.tkSumO === own && x.hp > 0), all = ML.list.filter(x => x.tkSumO && x.hp > 0); fxSt('MA3', s.x, s.y, 2.6, { g: 1, lift: 0.32, life: 1300, a: 0.95 }, P);
        const room = Math.max(0, Math.min(sm.n, 3 - mine.length, 12 - all.length)), U0 = sm.clone ? (HB0.at && HB0.at !== 'hero' ? HB0.at : 'kagemusha') : sm.u, T0 = s.tks || (s.U && s.U.tks) || null;
        for (let i = 0; i < room; i++) { const u = Array.isArray(U0) ? U0[(i + (q._sumI = (q._sumI || 0) + 1)) % U0.length] : U0; if (!u) break; const ang = (i - (room - 1) / 2) * 0.9, x = s.x + s.face * 70 * Math.cos(ang), y = s.y + 40 * Math.sin(ang);
          const p2 = SC.snap ? SC.snap(x, y, 'walk', 200) : [x, y]; if (!p2) continue; const m = ML.spawn({ map: SC.id, x: p2[0], y: p2[1], u, lv: c.lv || 20, hpK: 0.3, atkK: sm.clone ? 0.5 : 0.35, leash: 4000, mortal: 1, name: sk.n, face: s.face, rg: false, cl: sm.clone ? sumCl(u, K0) : undefined, fitH: sm.clone ? (s.fitH || (/^b_/.test(u) ? 1.9 : 0)) : 0 });   /* 殘影跟本尊差不多高 */
          m.tkSumO = own; m.tkSum = 1; if (T0) { m.tks = Object.assign({}, T0, { hp: Math.round(T0.hp * 0.25), atk: T0.atk * (sm.clone ? 0.5 : 0.35) }); m.hp = m.hpMax = m.tks.hp; m.atk = Math.max(1, m.tks.atk); }
          fxSt('P2_5', m.x, m.y - 0.5 * KP(m.y), 0.9, { life: 500, a: 0.8 }, P);
          SKQ.push({ at: G.t + Math.round(sm.dur * 60), fn: () => { const k = ML.list.indexOf(m); if (k >= 0) { if (m.hp > 0) fxSt('P2_5', m.x, m.y - 0.5 * KP(m.y), 0.8, { life: 400, a: 0.6 }, P); ML.list.splice(k, 1); } } }); } } });
      return true; }
    if (ai === 'heal') SKQ.push({ at, fn: () => { for (const o of FR(c).filter(o => Math.hypot(o.x - s.x, (o.y - s.y) * 1.4) < 220 * RK).sort((a, b) => a.hp / a.hpMax - b.hp / b.hpMax).slice(0, cc && PK === 'tgt' ? cc.tgt : 99)) { const v = Math.round(o.hpMax * (cc && PK === 'heal' ? Math.min(0.4, V) : 0.12)); o.hp = Math.min(o.hpMax, o.hp + v); G.NUMS.push({ x: o.x, y: o.y - 60, v: '+' + v, t: 0, heal: 1 }); if (o === H || o.name || o.bb || o.tkGen) FXK.boon('heal', q, sk, o); } } });
    else if (ai === 'buff') SKQ.push({ at, fn: () => { for (const o of FR(c)) if (Math.hypot(o.x - s.x, (o.y - s.y) * 1.4) < 240) { o.tkSh = G.t + 480; if (o !== s && (o === H || o.name || o.bb || o.tkGen)) FXK.boon('buff', q, sk, o); } } });
    else if (ai === 'rally') SKQ.push({ at, fn: () => { for (const o of FR(c)) if (Math.hypot(o.x - s.x, (o.y - s.y) * 1.4) < 260) { o.tkAtkB = G.t + 480; if (o !== s && (o === H || o.name || o.bb || o.tkGen)) FXK.boon('rally', q, sk, o); } } });
    else if (ai === 'orb' || ai === 'shot') { const tx = tg.x, ty = tg.y; SKQ.push({ at: at + 18, fn: () => area(tx, ty, ai === 'orb' ? 90 : 80, ai === 'orb' ? 1.6 : 1.5, true) }); }   /* 飛 18 格到 */
    else if (ai === 'circle') { const tx = tg.x, ty = tg.y; for (const d of [30, 60]) SKQ.push({ at: at + d, fn: () => { nfx = 0; area(tx, ty, 120, 1.1); } }); }
    else if (ai === 'pillar' || ai === 'ult') FN(s.x, s.y, RNG[ai]).slice(0, 5).forEach((e, i) => SKQ.push({ at: at + 10 + i * 12, fn: () => { if (e.st !== 'dead') area(e.x, e.y, 110, ai === 'ult' ? 2.6 : 3.2, true); } }));
    else if (ai === 'ultR') [0, 18, 40].forEach((d, i) => SKQ.push({ at: at + d, fn: () => { nfx = 0; area(s.x, s.y, [170, 200, 250][i], [1.0, 1.0, 1.9][i], i === 2); } }));   /* 近戰奧義：自身周圍三段旋斬，最後一段最大 */
    else if (ai === 'ultS') FN(s.x, s.y, RNG.ult || 600).slice(0, 6).forEach((e, i) => { const tx = e.x, ty = e.y; SKQ.push({ at: at + i * 7 + 12, fn: () => area(tx, ty, 90, 2.0, true) }); });   /* 遠程奧義：對 6 個目標連發，打中各自小爆 */
    else if (ai === 'arc') SKQ.push({ at, fn: () => area(s.x + s.face * 0.9 * KP(s.y), s.y, 150, 1.6, true, s.face) });
    else if (ai === 'ring') for (const d of [0, 24]) SKQ.push({ at: at + d, fn: () => { nfx = 0; area(s.x, s.y, 150, 1.2); } });
    else if (ai === 'dash') { const sx = s.x, sy = s.y, dx = tg.x - sx, dy = tg.y - sy, d = Math.max(1, Math.hypot(dx, dy)), L = Math.min(300, d + 40), ex = sx + dx / d * L, ey = sy + dy / d * L * 0.7;
      for (let i = 1; i <= 8; i++) SKQ.push({ at: at - 8 + i * 2, fn: () => { const nx = sx + (ex - sx) * i / 8, ny = sy + (ey - sy) * i / 8; if (SC.walkable(nx, ny)) { s.x = nx; s.y = ny; s.hx = nx; s.hy = ny; } } });
      SKQ.push({ at: at + 10, fn: () => area(s.x, s.y, 130, 1.8, true) }); }
    else if (ai === 'ysk') { const ys = sk.ys || {}, r = (ys.r || 1) * HH() * SC.depth(s.y), kd = ys.k, tx = tg.x, ty = tg.y;   /* 妖怪原本的妖術：範圍、倍率照 205，特效照原本（ELFX） */
      const fe = { type: (G.TK.D.HB[q.n] || {}).at, x: s.x, y: s.y, face: s.face, mv: { k: 'ys' }, st: 'atk' }, EL = G.YSK && G.YSK.ELFX;
      SKQ.push({ at, fn: () => { const ground = kd === 'ground' || kd === 'proj', x = ground ? tx : kd === 'melee' || kd === 'beam' ? s.x + s.face * r * 0.8 : s.x, y = ground ? ty : s.y; fe.x = s.x; fe.y = s.y;
        let ok = false; if (EL && EL.on && ys.efx) try { ok = EL.go(fe, ys.efx, x, y, { g: 1 }, 60); } catch (x2) {} if (!ok) { fxSt('WI2', x, y, Math.max(1.2, r / KP(y) * 1.6), { g: 1, lift: 0.45, life: 600, a: 0.7 }, P); fxSpark(x, y, 4, 50, P); }
        area(x, y, Math.max(90, r * (kd === 'beam' ? 1.6 : 1.2)), Math.max(1.2, (ys.m || 1) * 1.6), true); } }); }
    if (sk.fx && vis) { const GR = { ring: 2.4, buff: 2.0, heal: 1.8, rally: 2.0, ult: 3.0, ultR: 3.0, circle: 2.6 }, AT = { arc: [1.9, 0], dash: [1.7, 12], shot: [1.8, 18], orb: [1.8, 18], pillar: [2.4, 10], ultS: [2.0, 14] }, tx = tg ? tg.x : s.x, ty = tg ? tg.y : s.y, FT = FXK.tier(q, s)[sk.s === 'ult' ? 2 : 1], cap9 = v => Math.min(v, FT);   /* r3.824：招式表的劇情特效；r3.833：圓陣類改放在目標腳下 */
      SKQ.push({ at: at + (AT[ai] ? AT[ai][1] : 0), fn: () => { const KY = KP(s.y), by = { by: q.n, mxw: FT * 1.25 };
        if (ai === 'circle') sfx(sk.fx, tx, ty, s.face, cap9(GR.circle), by); else if (GR[ai]) sfx(sk.fx, s.x, s.y, s.face, cap9(GR[ai]), by);
        else if (ai === 'arc') sfx(sk.fx, s.x + s.face * 0.8 * KY, s.y - 0.1 * KY, s.face, cap9(AT.arc[0]), by);
        else if (ai === 'dash') sfx(sk.fx, s.x, s.y - 0.1 * KY, s.face, cap9(AT.dash[0]), by);
        else sfx(sk.fx, tx, ty, s.face, cap9((AT[ai] || [1.8])[0]), by); } }); }
    for (let i = q0; i < SKQ.length; i++) SKQ[i].pri = FXP;
    if (av !== 1) for (let i = q0; i < SKQ.length; i++) SKQ[i][vis ? 'lt' : 'off'] = 1;   /* 超過同時上限、在畫面外：這一招只算傷害 */
    return true; }
  function kitStep(c) { for (let i = SKQ.length - 1; i >= 0; i--) if (SKQ[i].at <= G.t) { const j = SKQ.splice(i, 1)[0]; FXOFF = !!j.off; FXL = j.lt || 0; FXP = j.pri || 0; try { j.fn(); } catch (x) { console.warn('tk kit', x); } finally { FXOFF = false; FXL = 0; FXP = 0; } }
    if (G.t % 30) return; for (const q of c.tk.gens) { const s = q.ref; if (!s || s === H || s.tkCtl || s.hp <= 0) continue; if (s.units) { const K1 = G.TK.CARDS && G.TK.CARDS.on(q.n) ? kitOf(q) : null, u1 = TKgen.unitOf(q); if (!K1 || !K1.cards || !u1 || u1.mv || Math.random() < 0.5) continue; const km = TKgen.keys(q, u1), L1 = Object.keys(km).filter(k => km[k].kit).sort(() => Math.random() - 0.5); for (const k of L1) if (kitCast(c, q, u1, km[k].ks)) break; continue; }   /* 頭目卡制：抽到、要改寫的卡在這裡放；原招照頭目自己的指揮 */ if (q.kind === 'party') { const K1 = G.TK.CARDS && G.TK.CARDS.on(q.n) ? kitOf(q) : null; if (!K1 || !K1.cards) continue; const L1 = K1.sk.filter(x => !x.pch && !x.hide).sort(() => Math.random() - 0.5); for (const x of L1) if (kitCast(c, q, s, x.s)) break; continue; }   /* 夥伴：本人招由本傳夥伴 AI 放，抽到的卡在這裡放 */   /* r3.824：夥伴只用本傳自己的招，不混通用招 */ const K0 = kitOf(q); if (!K0) continue; if (K0.cl && !s.cl) s.cl = K0.cl; s.tkAlv = K0.cards ? K0.alv : 0;   /* 卡制：普攻等級 */   /* 沒在被操作的：AI 自己放；圖集晚到時補上普攻動作 */
      aiCast(c, q, s, K0, friends(c), foesNear); }
    TKgen.foeCast(c); }
  /* 自己選招：受傷的同伴多就補、敵人多就加持或放奧義，其他輪流放攻擊招 */
  function aiCast(c, q, s, K0, FR, FN) { const has = ai => K0.sk.find(x => x.ai === ai && !x.hide), tryAi = ai => { const x = has(ai); return x && kitCast(c, q, s, x.s); };
    if (FR.filter(o => o.hp < o.hpMax * 0.6 && Math.hypot(o.x - s.x, (o.y - s.y) * 1.4) < 220).length >= 2 && tryAi('heal')) return true; if (FN(s.x, s.y, 300).length >= 3 && (tryAi('buff') || tryAi('rally'))) return true;
    if (FN(s.x, s.y, 560).length >= 5) { const u = K0.sk.find(x => x.s === 'ult' && !x.hide); if (tryAi('pillar') || tryAi('ult') || (u && kitCast(c, q, s, 'ult'))) return true; }
    const L = K0.sk.filter(x => !x.hide && x.s !== 'ult' && !['heal', 'buff', 'rally', 'pillar', 'ult'].includes(x.ai)).sort(() => Math.random() - 0.5); for (const x of L) if (kitCast(c, q, s, x.s)) return true; return false; }
  /* ---------- 觀戰＝自動作戰：目前操作的武將（主角或附身的武將）自己找最近的敵人、走過去、出招；牆擋住照攻城路線走 ---------- */
  const AK = new Set();
  function autoKeys(dir) { const S = G.IN.keys; for (const k of AK) S.delete(k); AK.clear(); if (!dir) return; for (const k of dir) { S.add(k); AK.add(k); } }
  function autoStep(c) { const tk = c.tk; if (!tk.watch || c.done || c.ph === 'prep') { if (AK.size) autoKeys(null); return; }
    if (K.pos && K.pos.tkDummy) { const nx = TKgen.pick(c); if (nx) { tk.swT = 0; TKgen.swap(c, nx); } return; }
    const u = K.pos || H; if (!u || u.hp <= 0) return autoKeys(null); let tg = null, bd = 1e9;
    if (u.hp < (u.hpMax || 1) * 0.35 && G.t % 30 === 0 && !(tk.swT > 0)) { const nx = tk.gens.filter(g => !g.anon && !g.on && TKgen.hp(g) > 0.5 && TKgen.unitOf(g)).sort((a, b) => TKgen.hp(b) - TKgen.hp(a))[0]; if (nx) { TKgen.swap(c, nx); return autoKeys(null); } }   /* 血少：換下一位武將；沒人可換就打到底 */
    for (const e of G.E) { if (!e.kz || e.st === 'dead' || e.hp <= 0 || (e.delay || 0) > 0) continue; if (e.wo && !(e.sgo || e.wo === 'ram' || e.wo === 'ladder')) continue; const d = Math.hypot(e.x - u.x, (e.y - u.y) * 1.4) + (e.wo ? 260 : 0); if (d < bd) { bd = d; tg = e; } }
    if (!tg) { const b = c.M.base, d = Math.hypot(b.x - u.x, b.y - u.y); return autoKeys(d > 160 ? [(b.x > u.x ? 'd' : 'a')] : null); }
    let gx = tg.x, gy = tg.y, hold = 0; if (c.sgm && G.TK.SG) { const v = G.TK.SG.via(c, u, tg); if (v && v.mp) { gx = v.x; gy = v.y; hold = v.hold; if (v.cross) v.cross(u); } else if (v) { gx = v.x; gy = v.y; tg = v; } }
    if (hold) gx += (gx > tg.x ? 1 : -1) * 160;   /* 主將守城：站在牆後一段距離，讓弓兵、器具先打 */
    const dx = gx - u.x, dy = gy - u.y, reach = hold ? 12 : 70 + (G.bodyX ? G.bodyX(tg) : 0); const ks = [];
    if (hold && Math.hypot(dx, dy * 1.4) <= reach) { autoKeys(null); u.face = tg.x >= u.x ? 1 : -1; return; }   /* 守在牆內側：敵人過不來就不亂揮 */
    if (Math.hypot(dx, dy * 1.4) > reach) { if (dx > 12) ks.push('d'); else if (dx < -12) ks.push('a'); if (dy > 10) ks.push('s'); else if (dy < -10) ks.push('w'); autoKeys(ks); return; }
    autoKeys(null); if (u === H) H.face = dx >= 0 ? 1 : -1; else u.face = dx >= 0 ? 1 : -1;
    if (G.t % 14 === 0) G.IN.atk = true;   /* 普攻 */
    if (G.t % 150 === 75) { const L = u === H ? ['skA', 'skB', 'c1', 'c2', 'c3'] : Object.keys(TKgen.keys(tk.gens.find(g => g.on), u)).filter(k => k !== 'atk' && k !== 'ult'); const k = L[Math.floor(Math.random() * L.length)]; if (k) G.IN[k] = true; }
    { const cd9 = (tk.ccd || {}).ult || 0, rdy = u === H ? (G.RPG.d().qi || 0) >= 100 : !(cd9 > G.t); if (rdy && G.t % 60 === 30 && bd < 260) G.IN.ult = true; } }   /* 奧義：氣滿（冷卻好）才放 */
  K.autoStep = autoStep; K.hideB = () => !!(K.c && K.c.tk && (K.c.done || K.c.tk.watch));   /* 自動、觀戰：招式鍵收起來 */
  /* 鏡頭：自動、觀戰時跟著交戰人數最多的地方；按「定位」時先看最近的目標 */
  K.zu = 1; K.zuT = 1; const ZL = [0.72, 1, 1.32];
  K.zoomSet = v => { K.zuT = Math.max(0.55, Math.min(1.6, v)); }; K.zoomI = () => { let i = 0; for (let j = 0; j < 3; j++) if (Math.abs(ZL[j] - K.zuT) < Math.abs(ZL[i] - K.zuT)) i = j; return i; };
  K.zoomStep = d => K.zoomSet(ZL[Math.max(0, Math.min(2, K.zoomI() + d))]); K.zoomNext = () => K.zoomSet(ZL[(K.zoomI() + 1) % 3]);
  function camStep(c) { K.zu += (K.zuT - K.zu) * 0.14; if (K.look && K.look.u <= G.t) K.look = null;
    if (K.look) { K.camF = K.look; return; } if (!c.tk.watch || c.ph === 'prep') { K.camF = null; return; }
    if (c._cfT > G.t && K.camF) return; c._cfT = G.t + 24; const mine = c.units.filter(u => u.hp > 0).concat(genU(c), K.pos || H.hp <= 0 ? [] : [H]), foe = G.E.filter(e => e.kz && e.st !== 'dead' && e.hp > 0 && !e.wo); let b = null, bs = 0;
    for (const o of mine) { let n = 0, m = 0; for (const e of foe) if (Math.hypot(e.x - o.x, (e.y - o.y) * 1.4) < 300) n++; if (!n) continue; for (const u of mine) if (Math.hypot(u.x - o.x, (u.y - o.y) * 1.4) < 300) m++; const s = Math.min(n, m) * 2 + n + m + (K.camF && Math.hypot(K.camF.x - o.x, K.camF.y - o.y) < 260 ? 6 : 0); if (s > bs) { bs = s; b = o; } }
    if (!b && mine.length) { let bd = 1e9; for (const o of mine) for (const e of foe) { const d = Math.hypot(e.x - o.x, e.y - o.y); if (d < bd) { bd = d; b = o; } } }   /* 還沒交戰：看離敵人最近的人 */
    if (b) K.camF = { x: b.x, y: b.y - 40 }; }
  /* 定位：最近的敵人（攻城＝還沒拆的設施、城門） */
  const aimList = c => { const L = G.E.filter(e => e.kz && e.st !== 'dead' && e.hp > 0 && (!e.wo || e.sgb)); return L; };
  K.locate = () => { const c = K.c, u = (K.pos && !K.pos.tkDummy ? K.pos : H); if (!c) return; const P = K._lcL && K._lcT > G.t ? K._lcL : [], L = aimList(c).filter(e => !P.includes(e)).sort((a, b) => Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(b.x - u.x, b.y - u.y)), e = L[0] || (c.sgm && c.sgm.mine === 0 ? c.sgm.sg.base : null); if (!e) return; K._lcL = P.concat([e]).slice(-8); K._lcT = G.t + 300; K.look = { x: e.x, y: e.y - 30, u: G.t + 150 }; K.lookE = e; };
  /* 夥伴武將（49）：天下爭霸合戰裡不跟著主角，自己找最近的敵人打；攻城、守城照牆的路線（破口、雲梯、打牆、守牆內側） */
  /* 分開找敵人：別的武將正在打的敵人（或就在旁邊的）往後排，除非自己真的近很多 */
  function bias(s, e) { const c = K.c; if (!c || !c.tk || c.done) return 0; let n = 0; for (const o of genU(c)) { if (o === s || !o.tkTg || o.tkTg.st === 'dead') continue; if (o.tkTg === e || Math.hypot(o.tkTg.x - e.x, (o.tkTg.y - e.y) * 1.4) < 150) n++; } return n * 240; }
  (function hkM() { if (!G.MALLY) return setTimeout(hkM, 80); G.MALLY.bias = (s, e) => (K.c && K.c.tk && !K.c.done && G.TK.LIVE && G.TK.LIVE.on ? bias(s, e) : 0); })();
  if (G.PARTY) G.PARTY.anchorOf = P => { const c = K.c; if (!c || !c.tk || c.done || c.ph === 'prep' || !(G.TK.LIVE && G.TK.LIVE.on)) return null;
    if (P._anT > G.t && P._an) { if (P._an.cross) P._an.cross(P); return P._an.o; }
    const gq = (c.tk.gens || []).find(g => g.ref === P || (g.ref && g.ref.units && g.ref.units.includes(P))), GP = gq && !P.ctlU ? gq.tkP : null, GL = gq ? gq.tkL : 4000;   /* 軍令：固守、跟隨、撤退時只打站位附近的敵人 */
    let e = null, bd = 1e9; for (const q of G.E) { if (!q.kz || q.st === 'dead' || q.hp <= 0 || (q.delay || 0) > 0 || (q.wo && !q.sgo)) continue; if (GP && Math.hypot(q.x - GP[0], (q.y - GP[1]) * 1.4) > GL) continue; const d = Math.hypot(q.x - P.x, (q.y - P.y) * 1.4) + (q.wo ? 300 : 0) + bias(P, q); if (d < bd) { bd = d; e = q; } }
    P.tkTg = e; let o = null, cross = null; if (!e && GP) o = { x: GP[0], y: GP[1], face: P.face || 1 }; if (e) { o = { x: e.x, y: e.y, face: e.x >= P.x ? 1 : -1 }; if (c.sgm && G.TK.SG) { const v = G.TK.SG.via(c, P, e); if (v && v.mp) { o = { x: v.x, y: v.y, face: e.x >= P.x ? 1 : -1 }; cross = v.cross; } else if (v) o = { x: v.x, y: v.y, face: v.x >= P.x ? 1 : -1 }; } }
    P._an = { o, cross }; P._anT = G.t + 20; if (cross) cross(P); return o; };
  /* 頭目類武將（26）：友軍站位跟前線點走（同夥伴）；敵方頭目附近 600 內沒有我方的人就不出招（不從地圖另一頭放招）；攻城時守方頭目站在自己的守位 */
  const oursNear = (c, x, y, r) => { if (H.hp > 0 && !(K.pos && !K.pos.tkDummy) && Math.hypot(H.x - x, (H.y - y) * 1.4) < r) return true; if (K.pos && !K.pos.tkDummy && Math.hypot(K.pos.x - x, (K.pos.y - y) * 1.4) < r) return true;
    if (c.units.some(u => u.hp > 0 && Math.hypot(u.x - x, (u.y - y) * 1.4) < r)) return true; for (const q of c.tk.gens) { const r2 = q.ref; if (!r2 || r2 === H) continue; const L = r2.units || [r2]; if (L.some(u => u.hp > 0 && Math.hypot(u.x - x, (u.y - y) * 1.4) < r)) return true; } return false; };
  if (G.BOSS) { G.BOSS.tkAnchor = e => { const c = K.c; if (!c || !c.tk || c.done || !(G.TK.LIVE && G.TK.LIVE.on)) return null; if (e.ally) return G.PARTY && G.PARTY.anchorOf ? G.PARTY.anchorOf(e) : null; return e.tkDef || null; };
    G.BOSS.tkFar = enc => { const c = K.c; if (!c || !c.tk || c.done || !(G.TK.LIVE && G.TK.LIVE.on)) return false; for (const u of enc.units) { if (!(u.hp > 0) || u.st === 'dead') continue; const o = G.PARTY && G.PARTY.anchorOf ? G.PARTY.anchorOf(u) : null; if (o && Math.hypot(o.x - u.x, (o.y - u.y) * 1.4) < 460) return false; } return true; };   /* 我方頭目：前線點 460 內才出招（原本離敵人一整張地圖也一直對空放招，人留在本陣） */
    G.BOSS.tkHold = enc => { const c = K.c; if (!c || !c.tk || c.done || !(G.TK.LIVE && G.TK.LIVE.on)) return false; const L = enc.units.filter(u => u.hp > 0 && u.st !== 'dead'); if (!L.length || L[0].ally) return false; return !L.some(u => oursNear(c, u.x, u.y, 600)); }; }
  /* ---------- 天下爭霸數值（數值表 v4、武將能力表 v2）：合戰裡所有人的生命、攻擊、防禦照這裡；傷害＝攻擊×100÷(100＋防禦)，招式倍率一律 1 ---------- */
  const TKN = { body: { 輕身: [0.9, 40], 標準: [1, 55], 重甲: [1.15, 70], 巨軀: [1.3, 85], 神格: [1.4, 100] },
    troop: { spear: [400, 30, 30], shield: [600, 20, 60], bow: [300, 35, 15], gun: [300, 55, 15], ninja: [280, 40, 20], samurai: [500, 45, 35] },
    wild: { n: [300, 10, 20], e: [900, 23, 30], b: [3500, 45, 40] }, per: 1,
    wcls: { swarm: [0.6, 0.7, 0.6], grunt: [1, 1, 1], assault: [0.9, 1.15, 0.9], armor: [1.4, 0.9, 1.8], ranged: [0.75, 1.1, 0.7], spirit: [0.85, 1.2, 0.8], giant: [2.2, 1.5, 1.4] },   /* r3.826：野怪類別：生命、攻擊、防禦倍率 */   /* 每個兵直接用兵種表的整份數值 */
    grow: { spear: [0.06, 0.10, 0.06], shield: [0.15, 0.03, 0.15], bow: [0.04, 0.12, 0.04], gun: [0.03, 0.15, 0.03], ninja: [0.05, 0.08, 0.05], samurai: [0.10, 0.10, 0.06] } };   /* 兵種每升 1 級：生命、攻擊、防禦的加成（照兵種不同） */
  const TKS = K.TKS = {
    gen(n) { const D = TK0().D, b = D.HB[n] || {}, st = TK0().hs(n) || [60, 60, 60], h = (TK0().S.H || {})[n] || {}, lv = h.lv || 1, bd = TKN.body[b.b] || TKN.body.標準;   /* 武將：生命＝100×體型×(1＋統率×0.5%)＋等級×2；攻擊＝武力；防禦＝體型基礎＋統率×0.5＋等級×0.5 */
      return { hp: Math.round(100 * bd[0] * (1 + st[0] * 0.005) + lv * 10), atk: st[1], def: Math.round(bd[1] + st[0] * 0.5 + lv * 0.5), k: 1 + 0.1 * Math.floor(lv / 5), n }; },   /* 每升 1 級生命 +10；每 5 級招式倍率 +0.1 */
    troop(k, f, gen) { const T = TKN.troop[k] || TKN.troop.spear, g = TKN.grow[k] || TKN.grow.spear, F = f && TK0().S.F[f], lv = Math.min(5, (F && F.lv && F.lv[TT2[k]]) || 1), ld = gen ? (TK0().hs(gen) || [0])[0] : 0, L = 1 + ld * 0.003, u = lv - 1;   /* 兵種等級（最多 5）照兵種加成；帶兵武將統率 ×0.3% */
      return { hp: Math.round(T[0] * (1 + g[0] * u) * L), atk: T[1] * (1 + g[1] * u) * L, def: Math.round(T[2] * (1 + g[2] * u) * L), tt: TT2[k] }; },
    wild(e) { const N = (TK0().D.N.mil || {}).wild || {}, T = (N.t || TKN.wild)[e.boss ? 'b' : e.elite ? 'e' : 'n'] || TKN.wild.n, X = K.c && K.c.tk && K.c.tk.exp,
        m = X && X.wk ? X.wk : 1 + 0.1 * Math.floor((TK0().year() - 1) / 5), C = (N.cls || TKN.wcls)[G.FOES ? G.FOES.classOf(e.type) : 'grunt'] || [1, 1, 1];   /* r3.826：野怪＝等級表×怪的類別×強度倍率（年份、妖氣、試煉、巢穴） */
      return { hp: Math.round(T[0] * C[0] * m), atk: Math.round(T[1] * C[1] * m * 10) / 10, def: Math.round(T[2] * C[2] * Math.sqrt(m)) }; },
    dmg(a, d) { const A = a.tks || a, B = d.tks || d, bt = ((TK0().D.N.mil || {}).beats) || {}, M = TK0().D.N.mil || {}, cu = A.tt && B.tt ? ((bt[A.tt] || []).includes(B.tt) ? M.counterUp || 1.3 : (bt[B.tt] || []).includes(A.tt) ? M.counterDown || 0.75 : 1) : 1;   /* 兵種克制 ×1.3／×0.75 */
      return Math.max(1, Math.round((A.atk || 1) * 100 / (100 + (B.def || 0)) * (A.k || 1) * cu * (a.tkAtkB > G.t ? 1.25 : 1))); },
    put(o, s) { const r = o.hpMax ? Math.max(0, o.hp) / o.hpMax : 1; o.tks = s; o.hpMax = s.hp; o.hp = Math.round(s.hp * r); if (o.atk !== undefined && !o.U) o.atk = Math.max(1, Math.round(s.atk * 10) / 10); },   /* 敵人、地圖武將的 atk 也換成天下爭霸（其他直接用 atk 的地方才不會用到本傳的大數字） */
    /* 每 15 格掃一次：還沒套天下爭霸數值的人補上（士兵、敵兵、野怪、武將、夥伴、地圖武將、友軍頭目） */
    sweep(c) { if (!c.tk || G.t % 15) return; const tk = c.tk, ef = tk.ef || null, exp = !!tk.exp;
      const P9 = tk.pk || [0, 0], pw = (s, i) => { if (P9[i]) s.atk = Math.round(s.atk * (1 + P9[i]) * 10) / 10; return s; };   /* 備戰：攻擊 +10% */
      for (const u of c.units) if (!u.tks && u.hp > 0) TKS.put(u, pw(TKS.troop(u.k, TK0().S.pf, u.sq && u.sq.gen), 0));
      for (const e of G.E) { if (e.tks || e.st === 'dead' || e.wo || !(e.kz || e.ally)) continue;
        if (e.tkGen) { const s = pw(TKS.gen(e.tkGen), 1), B = G.BOSS, enc = B && B.foes && B.foes.find(f => f.units && f.units.includes(e)), n = enc ? enc.units.length || 1 : 1; TKS.put(e, { hp: Math.round(s.hp / n), atk: s.atk, def: s.def }); }   /* 頭目好幾個身體：生命平分，不乘倍數 */
        else if (exp && (!e.tkK || e.tkK === 'yk')) TKS.put(e, TKS.wild(e));   /* r3.826：探索的野怪（tk:'yk'）照野怪表，原本誤套成槍兵數值 */ else if (e.kz) TKS.put(e, pw(TKS.troop(e.tkK || 'spear', ef, tk.fl ? tk.fl[e.tkK] || tk.fl._ : null), 1)); }
      for (const q of tk.gens || []) { const r = q.ref; if (!r || r === H || q.anon) continue; if (r.units) { const s = pw(TKS.gen(q.n), 0), n = r.units.length || 1; for (const u of r.units) if (!u.tks) TKS.put(u, { hp: Math.round(s.hp / n), atk: s.atk, def: s.def }); } else if (!r.tks) TKS.put(r, pw(TKS.gen(q.n), 0)); }
      if (!H.tks) { const hq = (tk.gens || []).find(q => q.kind === 'hero'); H.tks = TKS.gen(hq ? hq.n : '蒼真'); } },
    near(x, y, L) { let b = null, bd = 1e9; for (const o of L) { if (!o || !o.tks || o.hp <= 0 || o.st === 'dead') continue; const d = Math.hypot(o.x - x, (o.y - y) * 1.4); if (d < bd) { bd = d; b = o; } } return bd < 700 ? b : null; } };
  /* 傷害一律改照天下爭霸公式（合戰中才生效）：敵人被打、主角被打、夥伴被打、士兵被打、地圖武將被打、友軍頭目被打 */
  (function hkT() { if (!G.damageOni || !G.hurtHero || !G.PARTY || !G.PARTY.hurt || !G.MALLY || !G.MALLY.hurt) return setTimeout(hkT, 60);
    const on = () => !!(K.c && K.c.tk && G.TK.LIVE && G.TK.LIVE.on), RS = () => G.RPG.S;
    const unk = (atk, mult, d) => Math.max(1, Math.round((atk || 0) * (mult || 1) * (100 / Math.max(1, refHp(K.c))) * TKN.troop.spear[0] / TKN.per * 100 / (100 + (d.def || 0))));   /* 設施、陷阱、持續傷害：照原本「打掉標準敵兵幾成血」換成天下爭霸的血量 */
    const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { if (!on() || !e || !e.tks || e.st === 'dead') return d0.apply(this, arguments);
      let A = opt && (opt.tkA || (opt.src && opt.src.tks && opt.src) || (opt.party && opt.party.tks && opt.party)); if (!A && opt && opt.party && opt.party.mally) A = TKS.near(opt.party.x, opt.party.y, G.MALLY.list.concat(G.BOSS.allies.flatMap(a => a.units || [])));
      const hero = !opt || (!opt.party && !opt.src && !opt.tkA); if (hero) A = (K.pos && K.pos.tks) || H.tks; let d = A ? TKS.dmg(A, e) : unk(opt && opt.atk, mult, e.tks); const df = e.def, st0 = e.st, t0 = e.t; e.def = 0; if (e.tkSh > G.t) d = Math.max(1, Math.round(d * 0.6));
      if (A && opt) { let mk = opt.tkM || 1; if (!opt.tkM && A._rq === 2 && A.tkAlv && opt.party && opt.party.mally) mk *= [1.6, 1.75, 1.9][A.tkAlv - 1]; if (mk !== 1) d = Math.max(1, Math.round(d * mk)); }
      if (opt && opt.party && opt.party.bb && !opt.tkM) d = Math.max(1, Math.round(d * Math.max(1, Math.min(2.5, mult / 1.2))));   /* 我方頭目的招：同上 */
      if (A && A.n && e.tkK && e.tkK !== 'yk' && !e.tkGen) d = Math.max(1, Math.round(d * K.genK()));   /* r3.826：招式卡倍率（opt.tkM）；卡制武將普攻第三下＝重擊 1.6／1.75／1.9 */
      try { if (hero) { const S = RS(), a0 = S.atk, c0 = S.crit; S.atk = d; S.crit = -1e9; try { return d0.call(this, e, 1, big, false, opt); } finally { S.atk = a0; S.crit = c0; } }
        return d0.call(this, e, 1, big, false, Object.assign({}, opt, { party: (opt && opt.party) || { face: (opt && opt.src && opt.src.face) || 1 }, atk: d, crit: -1e9, critD: 100 })); } finally { e.def = df; if (e.tkK && !e.tkGen && !e.bb && e.st === 'hurt') { if (st0 === 'atk') { e.st = 'atk'; e.t = t0; e.kb = (e.kb || 0) * 0.3; } else if (e._hsT > G.t) { e.st = 'walk'; e.t = 0; } else e._hsT = G.t + 30; } } };   /* 敵兵揮到一半不會被小傷害打斷、不會被連打到完全出不了手（我方士兵也是這樣） */
    const foeAt = (x, y) => TKS.near(x, y, G.E.filter(o => !o.ally && !o.wo));
    const hh0 = G.hurtHero; G.hurtHero = function (atk, srcX) { if (!on() || !H.tks) return hh0.apply(this, arguments); const A = K.XD ? null : foeAt(srcX, H.y), d = K.XD ? K.XD : A ? TKS.dmg(A, H.tks) : unk(atk, 1, H.tks), S = RS(), df = S.def; S.def = 0; try { return hh0.call(this, d, srcX); } finally { S.def = df; } };
    const ph0 = G.PARTY.hurt; G.PARTY.hurt = function (P, atk, srcX, src) { if (on() && P && !G.PARTY.list.includes(P)) return false;   /* 剛退場的地圖武將還被當成目標：不算 */ if (!on() || !P || !P.tks) return ph0.apply(this, arguments); const A = (src && src.tks) ? src : foeAt(srcX, P.y), d = K.XD ? K.XD : A ? TKS.dmg(A, P.tks) : unk(atk, 1, P.tks), s = G.PARTY.stats(P.id), k = 1 - (s.def || 0) / ((s.def || 0) + 60); return ph0.call(this, P, d / Math.max(0.05, k), srcX, src); };   /* 夥伴受傷會再扣自己的防禦：先除回去 */
    const mh0 = G.MALLY.hurt; G.MALLY.hurt = function (s, d, src) { if (!on() || !s || !s.tks) return mh0.apply(this, arguments); const A = src && src.tks ? src : foeAt(s.x, s.y); return mh0.call(this, s, K.XD ? K.XD : A ? TKS.dmg(A, s.tks) : unk(d, 1, s.tks)); }; })();
  /* r3.826：頭目類武將的按鍵
   * 斬＝頭目自己的普攻（kit.melee，沒有才用第一招）；招式只取「這位本人」會的（actors[].moves；鎌鼬長兄＝旋轉、次兄＝爆破＋竹、三弟＝霧），
   * 別的型態才有的招（窟之鬼王的連枷＝無首型態）不給；奧義＝ult，沒有就用頭目的爆發連擊（kit.burst）。 */
  /* r3.826：實測打不到敵人的頭目原招（只瞄準主角、要場地機關、出招後自己變弱）：卡制改由 436 照卡施放 */
  const BKBAD = { omagatsuhi: ['blink'], ol_athena: ['owl'], susanoo: ['wave'], sz_hundun: ['skill1'], sz_xiushe: ['skill2'], ol_medusa: ['bow', 'volley', 'gaze', 'sorrow'], ol_zeus: ['bolt', 'triple', 'ult', 'eagle'], osakabe: ['fan', 'curse', 'shiki'], kappa: ['ult'], raiju: ['ult', 'rain'], ibaraki: ['ult'], gd_hel: ['nails'], vp_dracula: ['hellfire'], gd_fenrir: ['rend'], gd_sigrun: ['bell', 'feathers'], shuten: ['mist'], kyubi: ['fire'], tsuchigumo: ['drop', 'ult'], doma: ['stamp'], watatsumi: ['whirl'], izanami: ['wisps', 'mist', 'lament'], ts_chiyou: ['throw'], seimei: ['talisman'], gd_jorm: ['head', 'bridge', 'wave', 'coil'], gd_oslin: ['cage', 'flask', 'pages', 'ult'], gd_hraes: ['feathers'], ol_chimera: ['kick'], ol_polyphemus: ['throw'], ezo: ['dualFire', 'bolt', 'slam'], ts_oni: ['flail'] };
  const BKX = { ts_oni: { io: ['sweep', 'stomp', 'bite'] }, gd_hel: { hel: ['scythe', 'hands', 'nails'], garm: ['bite', 'pounce', 'breath'] } };   /* 招式清單沒寫在 actors 上的頭目：手動指定 */
  const BKSKIP = /^(__|idle|walk|run|hurt|hit|death|dead|down|knocked|rejoin|separate|fly|hold|trio|heal|intro|enter|exit|leave|pause|wait|rest|stun|recover|phase|seat|descend|gate|sorrow|rest|rise|hourglass)/;
  function bossKeys(q, u) { const D = u.D, B = G.BOSS, id = q.ref.id, ban = (B.ALLYBAN || {})[id] || [], a = u.def0 || {}, ok = k => (D.mv ? D.mv[k] : B.mvOf && B.mvOf(u, k)) && MVN[k] && k !== 'ult' && !ban.includes(k) && !BKSKIP.test(k);
    let L = (BKX[id] && BKX[id][u.actor]) || (a.moves && a.moves.length ? a.moves.concat(a.p2 || []) : Object.keys(D.mv || {})); L = L.filter(ok);
    const m = {}, put = (slot, k, cd, n) => { if (k) m[slot] = { k, n: n || MVN[k], cd }; }, mel = !!(D.kit && D.kit.melee && (typeof D.kit.melee !== 'function' || D.kit.melee(u)));
    { const bad0 = BKBAD[id] || [], L0 = L.filter(k => !bad0.includes(k)); if (mel) put('atk', '__melee', 40, '斬'); else if (L0.length) { put('atk', L0[0], 50); L.splice(L.indexOf(L0[0]), 1); } else m.atk = { k: 'atk', n: '斬', cd: 50, kit: 1, ks: 'atkN' }; }   /* 普攻：原招都打不到敵人＝照卡制普攻施放 */
    { const CD = G.TK.CARDS, K0 = CD && CD.on(q.n) ? kitOf(q) : null; if (K0 && K0.cards) {   /* r3.826：頭目走卡制：卡的原招在這位頭目身上能用＝用頭目原本的招；不能用（別的型態、只打主角、場地機關）＝由 436 照卡施放 */
        const bad = BKBAD[id] || [], mvOf2 = k => { const c = CD.card(q.n, k) || {}, srcs = [c.src || ''].concat((c.srcs || []).map(x => x.key || '')); for (const t of srcs) { const mm = /(?:^|\s)([a-z_0-9]+)\s*\/\s*([A-Za-z_0-9]+)/.exec(t); if (mm && mm[1] === id) return mm[2]; } return null; };
        for (const x of K0.sk) { if (x.hide) continue; const mv = x.card ? mvOf2(x.card.k) : null, own = mv && (mv === 'ult' ? (D.mv ? D.mv.ult : B.mvOf(u, 'ult')) : L.includes(mv)) && !bad.includes(mv);
          m[x.s] = own ? { k: mv, n: x.n, cd: x.cd } : { k: x.s, n: x.n, cd: x.cd, kit: 1, ks: x.s }; }
        return m; } }
    ['c1', 'c2', 'c3', 'skA'].forEach((s, i) => put(s, L[i], [200, 260, 320, 420][i]));
    if (L.length < 2 && !(D.actors && D.actors.length > 1)) { const K0 = kitOf(q), used = new Set(Object.values(m).map(x => x.n)); let j = 0;   /* 本身招式太少（八岐大蛇只有纏繞、劍擊）：用招式表補到 4 招（效果照表，動作用頭目自己的） */
      for (const s of ['c1', 'c2', 'c3', 'skA']) { if (m[s]) continue; while (K0 && K0.sk[j] && (K0.sk[j].s === 'ult' || used.has(K0.sk[j].n))) j++; const x = K0 && K0.sk[j++]; if (!x) break; used.add(x.n); m[s] = { k: s, n: x.n, cd: x.cd, kit: 1, ks: x.s }; } }
    if ((D.mv ? D.mv.ult : B.mvOf && B.mvOf(u, 'ult')) && !ban.includes('ult')) put('ult', 'ult', 1500, '奧義'); else if (D.kit && D.kit.burst) put('ult', '__burst', 1500, '奧義'); else { const K0 = kitOf(q), x = K0 && K0.sk.find(y => y.s === 'ult'); if (x) m.ult = { k: 'ult', n: '奧義', cd: x.cd || 1800, kit: 1, ks: 'ult' }; }   /* 沒有奧義、也沒有爆發連擊（神州頭目）：用招式表的奧義 */
    return m; }
  K.bossKeys = bossKeys; K.MVN = MVN;
  /* 士氣、備戰加攻用的加總 */
  const sumV = o => Object.values(o || {}).reduce((a, v) => a + (v || 0), 0), hpR9 = o => Math.max(0, Math.min(1, o.hp / (o.hpMax || 1))), foeMen = c => (c.foeQ || []).filter(q => !q.gen).length + (c.spawnQ || []).filter(q => !q.gen).length + G.E.reduce((a, e) => a + (e.kz && !e.wo && !e.tkGen && e.st !== 'dead' && e.hp > 0 ? hpR9(e) : 0), 0), myMen = c => c.units.reduce((a, u) => a + (u.hp > 0 ? hpR9(u) : 0), 0) + sumV(c.tk.pool) * 4;   /* 兵力照剩餘生命算：一名士兵代表一批兵，受傷＝少了一部分（士氣、人數、戰後損失都用這個；雙方一樣） */
  /* 武將打士兵的倍率（numbers.json mil.live.genK；雙方一樣）：打武將、打野怪不打折 */
  K.genK = () => ((TK0().D.N.mil || {}).live || {}).genK || 1;
  K.command = (c, k, pt) => command(c, k, pt);
  K.cap = () => CAP(); K.men = c => [Math.ceil(myMen(c)), Math.ceil(foeMen(c))]; K.hpR9 = hpR9;
  const TKgen = K.GEN = {
    /* 敵將當作放招的人（431 kitCast） */
    fq(c, e) { const Q = c.tk.fq || (c.tk.fq = {}), q = Q[e.tkGen] || (Q[e.tkGen] = { n: e.tkGen, foe: 1, kcd: {}, kind: e.bb ? 'boss' : 'ally' }); q.ref = e.bb ? e.enc : e; return q; },
    foeBase(c) { if (c.sgm) { const sg = c.sgm.sg; if (c.sgm.mine === 0) return [sg.base.x - 60, sg.base.y]; } const M0 = c.mpTk || c.M, r = (M0.routes || [])[0], p = r ? rpt(r) : c.M.ebanner || [H.x + 900, H.y]; return SC.snap ? SC.snap(p[0], p[1], 'open', 200) || p : p; },
    /* 敵將每半秒看一次要不要放招：附近有我方的人才放；跟我方武將同一套選招 */
    foeCast(c) { if (c.done || c.ph !== 'wave' || c.tk.exp) return; for (const e of G.E.slice()) { if (!e.tkGen || e.st === 'dead' || e.hp <= 0 || e.tkHold || e.stun > 0 || (e.delay || 0) > 0) continue; if (!foeSees(c, e.x, e.y, 560).length) continue; const q = TKgen.fq(c, e);
        if (e.bb) { if (e.mv || Math.random() < 0.45) continue; const km = TKgen.keys(q, e), L = Object.keys(km).filter(k => km[k].kit && (k !== 'ult' || foeSees(c, e.x, e.y, 420).length >= 3)).sort(() => Math.random() - 0.5); for (const k of L) if (kitCast(c, q, e, km[k].ks)) break; continue; }
        const K0 = kitOf(q); if (K0 && Math.random() < 0.75) aiCast(c, q, e, K0, foePals(), (x, y, r) => foeSees(c, x, y, r)); } },
    /* 士氣（v5）：兵損 1% 掉 1.4、武將倒下掉 5（最多 30）；歸零就輸，野戰時間到比士氣 */
    morale(c) { if (c.tk.noMo) return; /* 檢查工具用 */ const tk = c.tk, N = (TK0().D.N.mil || {}).morale || {}, M = tk.mo || (tk.mo = { a: 100, b: 100, A0: myMen(c), B0: foeMen(c) }), my = myMen(c), fo = foeMen(c); M.A0 = Math.max(M.A0, my); M.B0 = Math.max(M.B0, fo);
      const dn = L => Math.min(N.genMax || 30, (N.gen || 5) * L), f = (n0, n, d) => Math.max(0, 100 - (n0 > 0 ? (1 - n / n0) * 100 * (N.loss || 1.4) : 0) - dn(d)); M.da = (tk.gens || []).reduce((a, q) => a + (q.downs || 0), 0); M.db = tk.fdn || 0; M.a = f(M.A0, my, M.da); M.b = f(M.B0, fo, M.db);
      if (M.B0 > 0 && M.b <= 0) return win(c, '敵軍士氣崩潰'); if (M.A0 > 0 && M.a <= 0) return lose(c, '我軍士氣崩潰'); },
    /* 軍令管武將：前進＝各自找敵人（互相分開）、固守＝守在原地附近、跟隨＝跟著操作中的武將、撤退＝回本陣休息 */
    ordOf: q => q.ord || K.ordAll || 'atk',
    order(c) { const lead = K.pos && !K.pos.tkDummy ? K.pos : H, B = c.M.base, gs = c.tk.gens || []; gs.forEach((q, i) => { const r = q.ref; if (!r || r === H || q.anon || q.on || r.tkCtl) return; const us = r.units || [r], u = us.find(x => x.hp > 0) || us[0]; if (!u) return; const o = c.ph === 'prep' ? 'prep' : TKgen.ordOf(q); if (o !== q._o) { q._o = o; q.hx = u.x; q.hy = u.y; } let P = null, ls = 4000;
        if (o === 'prep' || o === 'hold') { P = [q.hx, q.hy]; ls = o === 'prep' ? 0 : 260; } else if (o === 'follow') { P = [lead.x - (lead.face || 1) * (90 + (i % 3) * 55), lead.y + (i % 2 ? 42 : -42)]; ls = 260; } else if (o === 'back') { P = [B.x + 60 + (i % 4) * 50, B.y + 40 + (i % 2) * 40]; ls = 0; if (Math.hypot(u.x - P[0], u.y - P[1]) < 80) for (const z of us) if (z.hp > 0) z.hp = Math.min(z.hpMax, z.hp + z.hpMax * 0.01); }
        else { const L0 = c.units.filter(z => z.hp > 0 && !z.tkRet), L1 = L0.filter(z => z.sq && z.sq.gen === q.n), L = (L1.length >= 3 ? L1 : L0).sort((a, z) => Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(z.x - u.x, z.y - u.y)).slice(0, 6); let de = 1e9; for (const e of G.E) if (e.kz && e.st !== 'dead' && e.hp > 0 && !e.wo) de = Math.min(de, Math.hypot(e.x - u.x, (e.y - u.y) * 1.4));
          if (L.length >= 3 && de > 380 && !c.tk.exp) { const mx = L.reduce((a, z) => a + z.x, 0) / L.length, my = L.reduce((a, z) => a + z.y, 0) / L.length; if (Math.hypot(mx - u.x, my - u.y) > 130) { P = [mx + (u.x > mx ? 60 : -60), my]; ls = 240; } } }   /* 前進：還沒接敵時跟自己帶的兵一起走，不會一個人衝到敵陣裡 */
        q.tkP = P; q.tkL = ls; if (!r.units && q.kind !== 'party') { r.noTick = 1; r.leash = ls; if (P) { r.hx = P[0]; r.hy = P[1]; } else { r.hx = r.x; r.hy = r.y; } } }); },
    kindOf(n) { const b = G.TK.D && G.TK.D.HB[n], at = (b && b.at) || ''; if (at === 'hero') return 'hero'; if (/^p_/.test(at)) return 'party';
      if (/^b_/.test(at) && G.BOSS && G.BOSS.DEF[at.slice(2)]) return 'boss'; return 'ally'; },
    pid: n => { const at = ((G.TK.D.HB[n] || {}).at || ''); const m = /^p_(\w+?)_\d+$/.exec(at); return m ? m[1] : null; },
    /* 武將數值：照天下爭霸——攻擊＝標準主角×(0.55＋武力/150)、生命＝標準主角×(0.55＋統率/150)（跟 430 主角同一條公式） */
    stat(n, lv) { const st = TK0().hs(n) || [60, 60, 60], [a, hp] = G.BAL.std(lv); return { atk: Math.round(a * (0.55 + st[1] / 150)), hp: Math.round(hp * (0.55 + st[0] / 150)) }; },
    /* r3.826：敵將——守方：開戰就在敵陣布陣；攻方：第一波帶頭衝鋒；倒下後 15 秒重整再上（同我方） */
    foeAlive(c, n) { if (G.E.some(e => e.tkGen === n && e.st !== 'dead' && e.hp > 0)) return true; for (const enc of [G.BOSS.enc].concat(G.BOSS.foes || [])) if (enc && !enc.done && (enc.units || []).some(u => u.tkGen === n && u.hp > 0 && u.st !== 'dead')) return true; return false; },
    foeAt(c, i) { if (c.sgm && c.sgm.mine === 0 && c.sgm.F.big) { const sg = c.sgm.sg, LX = G.TK.BAT.LX, n = sg.lines.length, b = sg.base, y = b.y + ((i % 2) * 2 - 1) * (50 + 40 * Math.floor(i / 3)), z = i % 3, p = z === 0 ? [LX(sg.lines[0], y) + 150, y] : z === 1 ? (n > 1 ? [LX(sg.lines[n - 1], y) + 150, y] : [(LX(sg.lines[0], y) + b.x) / 2, y]) : [b.x - 70, b.y + (i % 2 ? 40 : -40)]; return (SC.snap && SC.snap(p[0], p[1], 'open', 160)) || p; }   /* 大城：分守城門、內牆、本丸，不會全部衝向同一人 */
      const M0 = c.mpTk || c.M, R0 = M0.routes || []; const r = R0.length ? R0[i % R0.length] : null; return r ? rpt(r) : [c.M.base.x + 900, c.M.base.y]; },
    foeInit(c) { const tk = c.tk, fg = tk.fg || []; tk.fgS = {}; if (!fg.length) return; const def = !!(c.sgm && c.sgm.mine === 0) || (!c.sgm && !tk.exp);   /* 我方攻城或野戰：敵將開戰就在場上 */
      fg.forEach(g => { tk.fgS[g.n] = { seen: 0, downT: 0 }; }); if (!def) { G.UI.toast('敵將 ' + (fg.length > 2 ? fg.slice(0, 2).map(g => g.n).join('、') + ' 等 ' + fg.length + ' 名' : fg.map(g => g.n).join('、'))); return; }
      c.foeQ = (c.foeQ || []).filter(q => !q.gen); fg.forEach((g, i) => { const [x, y] = TKgen.foeAt(c, i); tkGenFoe(c, { t: g.t || 'kagemusha', elite: 1, gen: g.n }, x, y); }); G.UI.toast('敵將 ' + (fg.length > 2 ? fg.slice(0, 2).map(g => g.n).join('、') + ' 等 ' + fg.length + ' 名' : fg.map(g => g.n).join('、')) + ' 已布陣'); },
    foeTr(c) { return !!((c.foeQ || []).some(q => !q.gen) || (c.spawnQ || []).some(q => !q.gen) || (c.bq || []).some(q => !q.gen) || G.E.some(e => e.kz && !e.wo && !e.tkGen && e.st !== 'dead' && e.hp > 0)); },   /* 敵方還有兵 */
    foeStep(c) { const tk = c.tk; if (!tk.fgS || c.done || tk.exp || tk.noRe) return; tk.fsT = (tk.fsT || 0) + 1; if (tk.fsT % 10) return;   /* 自己計數（G.t 會一次跳兩下） */
      const Q = n => [c.spawnQ, c.bq, c.foeQ].some(L => (L || []).some(q => q.gen === n)), T = { up: [], dn: [], out: [] };   /* 同時好幾位：提示併成一則 */
      (tk.fg || []).forEach((g, i) => { const st = tk.fgS[g.n]; if (!st) return;
        if (st.downT) { if (G.t < st.downT) return; st.downT = 0; if (!TKgen.foeTr(c)) return;   /* 兵力打光＝沒有人掩護重整，不再回來 */
          const [x, y] = TKgen.foeAt(c, i); tkGenFoe(c, { t: g.t || 'kagemusha', elite: 1, gen: g.n }, x, y); T.up.push(g.n); return; }
        if (TKgen.foeAlive(c, g.n) || Q(g.n)) { st.seen = 1; return; } if (!st.seen || c.tkBL > 0) return;
        st.seen = 0; if (!TKgen.foeTr(c)) { tk.fdn = (tk.fdn || 0) + 1; T.out.push(g.n); return; }
        st.downT = G.t + 900; tk.fdn = (tk.fdn || 0) + 1; T.dn.push(g.n); });
      const nm = L => L.length > 2 ? L.slice(0, 2).join('、') + ' 等 ' + L.length + ' 名' : L.join('、'); if (T.up.length) G.UI.toast('敵將 ' + nm(T.up) + ' 再次上陣'); if (T.dn.length) G.UI.toast('擊倒敵將 ' + nm(T.dn)); if (T.out.length) G.UI.toast('敵將 ' + nm(T.out) + ' 敗走'); },
    init(c) { K.pos = null; c.tk.t0 = G.t; c.tk.picked = 0; const B = c.M.base, gs = c.tk.gens || [];   /* r3.823：上一場操作中的武將不能留到這一場 */
      if (!gs.some(q => !q.anon && TKgen.kindOf(q.n) === 'hero')) { c.tk.noHero = 1; K.pos = { x: H.x, y: H.y, hp: 1, hpMax: 1, tkDummy: 1 }; }   /* 蒼真沒上場：主角藏起來，改操作第一位武將 */
      gs.forEach((q, i) => { if (q.anon) { q.kind = 'anon'; return; } q.kind = q.kind || TKgen.kindOf(q.n);
        if (q.kind === 'party' && gs.filter(g => g.kind === 'party').indexOf(q) >= 2) q.kind = 'ally';   /* 夥伴出戰位只有 2 個：第 3 位以後用他的圖當地圖武將 */
        TKgen.spawn(c, q, i, 1); }); },
    /* 上場（開戰、重整後再上場）：r＝血量比例 */
    /* 重整後上場的位置：離倒下的地方最近的我方部隊旁邊 */
    near(c, q) { if (q.dx === undefined) return null; let b = null, bd = 1e9; for (const u of c.units.concat(genU(c))) { if (u.hp <= 0) continue; const d = Math.hypot(u.x - q.dx, (u.y - q.dy) * 1.4); if (d < bd) { bd = d; b = u; } } if (!b) return null; return (SC.snap && SC.snap(b.x - 50, b.y, 'open', 160)) || [b.x, b.y]; },
    spawn(c, q, i, r, NP) { const B = c.M.base, P0 = NP || (SC.snap && SC.snap(B.x + 120 + (i % 3) * 60, B.y + 40 + Math.floor(i / 3) * 50, 'open', 200)) || [B.x + 60, B.y + 20], x = P0[0], y = P0[1], S = TKgen.stat(q.n, c.lv), HB = G.TK.D.HB[q.n] || {};
      if (q.kind === 'hero') { q.ref = H; if (i === 0 || !K.pos) { q.on = true; c.tk.picked = 1; } return; }
      if (q.kind === 'boss') { const id = HB.at.slice(2); G.BOSS.load(id).then(() => { if (K.c !== c) return; const enc = G.BOSS.allyStart(id, { x, y, hpk: (q.hpK || 1), name: q.n }); q.ref = enc; if (enc) { keepActor(enc, q.n); enc.life = 0; enc.tkGen = q.n; const n = enc.units.length || 1; for (const u of enc.units) { u.hpMax = Math.round(S.hp / n); u.hp = Math.round(u.hpMax * r); u.tkAtk = S.atk; } } }).catch(e => console.warn('tk boss', e)); return; }
      if (q.kind === 'party') { q.ref = (G.PARTY.list || []).find(P => P.id === TKgen.pid(q.n)) || null; return; }
      const go = () => { if (K.c !== c) return; q.ref = G.MALLY ? G.MALLY.spawn({ map: SC.id, x, y, u: HB.at, lv: c.lv, hpK: q.hpK || 1.2, atkK: q.atkK || 1, leash: 4000, mortal: 1, name: q.n, cl: (kitOf(q) || {}).cl || undefined, rg: atkRg(q), hfx: atkRg(q) ? atkFx(q) : undefined, sw: atkRg(q) ? undefined : FXK.swing(q) }) : null;   /* 普攻照武將類型：斬擊或遠距離法術 */
        if (q.ref) { q.ref.hpMax = S.hp; q.ref.hp = Math.round(S.hp * r); q.ref.atk = S.atk; q.ref.atkFn = null; q.ref.cmb = ((kitOf(q) || {}).cmb || []).slice(); } };   /* r3.824：普攻三段 */
      if (/^[pn]_/.test(HB.at || '') && !G.ANIM.get(HB.at)) { let d = 0; const g1 = () => { if (!d) { d = 1; go(); } }; G.ANIM.load(HB.at).then(g1, g1); setTimeout(g1, 6000); } else go(); },   /* r3.824：動作資料先載好再上場（招式不會開打後才換） */
    /* 倒地的敵將、頭目：1.5 秒後淡出收掉 */
    clean(c) { for (let i = G.E.length - 1; i >= 0; i--) { const e = G.E[i]; if (!e.kz || e.wo || e.st !== 'dead') continue; e._dt = (e._dt || 0) + 1; if (!e.bb) { if (e._dt > 150) e.alpha = 0; continue; } if (e._dt > 90) { e.alpha = Math.max(0, 1 - (e._dt - 90) / 40); if (e.alpha <= 0) { G.E.splice(i, 1); } } }
      for (const enc of G.BOSS.allies.slice()) if (enc.units.length && enc.units.every(u => u.st === 'dead' && (u._dt = (u._dt || 0) + 1) > 130)) { for (const u of enc.units) u.alpha = 0; } },
    /* 倒下：退回本陣重整 15 秒，再以一半血量上場（不限次數）；蒼真也一樣，重整中改操作其他武將 */
    revive(c) { c.tk.rvT = (c.tk.rvT || 0) + 1; if (c.tk.rvT % 10) return; const gs = c.tk.gens || [], B = c.M.base;
      gs.forEach((q, i) => { if (q.anon) return; const r = q.ref;
        if (q.downT) { if (G.t < q.downT) return; q.downT = 0;
          const NP = TKgen.near(c, q) || [B.x + 110 + (i % 3) * 30, B.y + 60]; if (q.kind === 'hero') { H.hp = Math.round(H.hpMax * 0.5); H.inv = 90; H.x = NP[0]; H.y = NP[1]; if (q.ref && q.ref !== H) { const k = G.MALLY.list.indexOf(q.ref); if (k >= 0) G.MALLY.list.splice(k, 1); } q.ref = H; c.tk.noHero = 0; if (K.pos && K.pos.tkDummy) { K.pos = null; q.on = true; } else if (K.pos) TKgen.heroOut(c); }
          else if (q.kind === 'party') { const P = r; if (P) { P.st = 'follow'; P.down = 0; P.rev = 0; P.hp = Math.round(P.hpMax * 0.5); P.inv = 90; P.x = NP[0]; P.y = NP[1]; } }
          else { if (r && r.units && G.BOSS.allyEnd) try { G.BOSS.allyEnd(r); } catch (x) {} if (r && !r.units && G.MALLY) { const k = G.MALLY.list.indexOf(r); if (k >= 0) G.MALLY.list.splice(k, 1); } q.ref = null; TKgen.spawn(c, q, i, 0.5, NP); }
          G.UI.toast(q.n + ' 再次上陣'); return; }
        let down = false; if (q.kind === 'hero') down = !!(r && r !== H && (r.hp <= 0 || r.st === 'dead'));   /* 操作中的蒼真照倒下次數判斷（step 上方）；AI 上場的跟其他武將一樣 */
        else if (q.kind === 'party') { if (r && r.st === 'down') { down = true; r.down = 0; r.rev = 0; } }
        else if (r && r.units) down = r.units.every(u => u.hp <= 0 || u.st === 'dead'); else if (r) down = r.hp <= 0 || r.st === 'dead';
        if (down) { const du = r && r.units ? r.units[0] : r; q.dx = du ? du.x : H.x; q.dy = du ? du.y : H.y; q.downT = G.t + 900; q.downs = (q.downs || 0) + 1; if (q.on) { q.on = false; } G.UI.toast(q.n + ' 倒下，15 秒後再上陣'); } });
      for (const q of gs) if (q.downT && q.kind === 'party' && q.ref && q.ref.st === 'down') { q.ref.down = 0; q.ref.rev = 0; } },   /* 夥伴倒地時不讓本傳規則先站起來 */
    hp(q) { if (q.anon) return q.teams > 0 ? 1 : 0; if (q.downT) return 0; if (q.kind === 'party' && !q.ref) q.ref = (G.PARTY.list || []).find(P => P.id === TKgen.pid(q.n)) || null; const r = q.ref; if (!r) return q.dead ? 0 : 1; if (r === H) return H.hp / H.hpMax;
      if (r.units) { let a = 0, m = 0; for (const u of r.units) { a += Math.max(0, u.hp); m += u.hpMax; } return m ? a / m : 0; }
      return r.hpMax ? Math.max(0, r.hp) / r.hpMax : 0; },
    cur(c) { const q = (c.tk.gens || []).find(g => g.on); return q ? q.n : null; },
    unitOf(q) { const r = q.ref; if (!r) return null; if (r === H) return H; if (r.units) return r.units.find(u => u.st !== 'dead' && u.hp > 0) || null; return r.hp > 0 ? r : null; },
    /* 切換操作（附身）：被選的武將改由玩家操作；原本操作的改回 AI。操作別人時主角不畫、不動，跟著被操作的武將（鏡頭跟著走） */
    /* r3.824：起手武將＝編成第一位（開戰前已全部載好，正常一定是他；萬一沒到，等 10 秒才換下一位），之後晚到的不搶主控 */
    pick(c) { const gs = c.tk.gens.filter(g => !g.anon && !g.dead && !g.on && TKgen.hp(g) > 0); if (!c.tk.picked) { const f = c.tk.gens.find(g => !g.anon && !g.dead); if (f && !f.on && TKgen.hp(f) > 0 && TKgen.unitOf(f)) return f; if (G.t - (c.tk.t0 || 0) < 600) return null; }
      return gs.find(g => TKgen.unitOf(g)) || null; },
    swap(c, q) { if (q.anon || q.on || TKgen.hp(q) <= 0 || (c.tk.swT || 0) > 0) return;   /* r3.824：夥伴也能切換操作 */ const u = TKgen.unitOf(q); if (!u) return;
      for (const g of c.tk.gens) { if (!g.on) continue; g.on = false; if (g.ref && g.ref.units) g.ref.tkCtl = null; else if (g.ref && g.ref !== H) g.ref.tkCtl = null; }
      q.on = true; c.tk.swT = 300; c.tk.picked = 1; c.tk.ibuf = null;
      if (q.kind === 'hero') { const p = K.pos; K.pos = null; if (q.ref && q.ref !== H) TKgen.heroIn(q); else if (p) { H.x = p.x; H.y = p.y; } H.inv = 60; H.act = null; return; }
      TKgen.heroOut(c);   /* 原本操作的是蒼真＝他改由 AI 留在場上 */
      (c.tk.ccd || (c.tk.ccd = {})).ult = Math.max(c.tk.ccd.ult || 0, G.t + 600);   /* 奧義：換人後 10 秒才能放 */
      if (q.ref.units) q.ref.tkCtl = u; else q.ref.tkCtl = { vx: 0, vy: 0, k: null }; K.pos = u; H.act = null; },
    /* r3.833：操作別的武將時，蒼真變成地圖武將繼續打（位置、血量接著算；普攻、招式照他這把武器）；切回來再換回主角本人 */
    heroOut(c) { const q = (c.tk.gens || []).find(g => g.kind === 'hero'); if (!q || q.ref !== H || q.downT || c.tk.noHero || !G.MALLY || H.hp <= 0) return; const K0 = kitHero(q), s = G.MALLY.spawn({ map: SC.id, x: H.x, y: H.y, u: 'w_' + G.WPN.curId(), lv: c.lv, leash: 4000, mortal: 1, name: q.n, face: H.face || 1, hk: G.HERO_DRAWK || 1, cl: K0.cl || undefined, rg: atkRg(q), hfx: atkRg(q) ? atkFx(q) : undefined, sw: atkRg(q) ? undefined : FXK.swing(q) }); if (!s) return;
      s.tks = H.tks || TKS.gen(q.n); s.hpMax = H.hpMax; s.hp = Math.max(1, H.hp); s.atk = s.tks.atk; s.cmb = (K0.cmb || []).slice(); q.ref = s; H.act = null; },
    heroIn(q) { const s = q.ref, i = G.MALLY.list.indexOf(s); H.x = s.x; H.y = s.y; H.hp = Math.max(1, Math.min(H.hpMax, Math.round(s.hp))); H.face = s.face || 1; if (i >= 0) G.MALLY.list.splice(i, 1); q.ref = H; },
    /* 被操作武將的按鍵：頭目＝原本的招式（依招式表順序：斬鍵＝第一招、招式鍵三個、技鍵兩個、奧義＝ult）；地圖武將＝普攻 */
    keys(q, u) { if (!q || !u) return {}; if (q._keys && q._keysU === u) return q._keys; let m = { atk: { k: 1, n: '斬', cd: 0 } };
      if (q.ref && q.ref.units && u.D) { m = bossKeys(q, u); }   /* 斬＋4 招＋奧義（天下爭霸 8 鍵） */
      else if (q.kind === 'party' && q.ref && q.ref.id && G.TK.CARDS && G.TK.CARDS.on(q.n) && kitOf(q) && kitOf(q).cards) { const PY = G.PARTY, K0 = kitOf(q), kt = (G.PKIT || {})[q.ref.id] || {};   /* r3.826：夥伴走卡制：起手、本人奧義＝本傳原招；抽到的卡由 436 施放 */
        if (kt.ordinary) m.atk = { k: 'atk', n: '斬', cd: 30, pch: 'ordinary' };
        for (const x of K0.sk) if (!x.hide) m[x.s] = x.pch ? { k: x.s, n: x.n, cd: x.pch === 'grandCombo' ? 1800 : PY.cdOf(q.ref, x.pch), pch: x.pch } : { k: x.s, n: x.n, cd: x.cd, kit: 1 }; }
      else if (q.kind === 'party' && q.ref && q.ref.id && G.PKIT && G.PKIT[q.ref.id]) { const PY = G.PARTY, kt = G.PKIT[q.ref.id], put = (slot, ch, cd) => { const sk = kt[ch];   /* 49 PY.cast(…,'tk') 放原招，鍵名跟著原招 */ if (sk) m[slot] = { k: slot, n: sk.name || '招式', cd, pch: ch }; };   /* r3.824：夥伴＝他本傳的招式（普攻、自主、指令、小連攜、大連攜） */
        put('atk', 'ordinary', 30); if (m.atk) m.atk.n = '斬'; put('c1', 'autonomous', PY.cdOf(q.ref, 'autonomous')); put('c2', 'command', PY.cdOf(q.ref, 'command')); put('c3', 'smallCombo', PY.cdOf(q.ref, 'smallCombo')); put('ult', 'grandCombo', 1800); }
      else { const K0 = kitOf(q); if (K0) for (const sk of K0.sk) if (!sk.hide) m[sk.s] = { k: sk.s, n: sk.n, cd: sk.cd, kit: 1 }; if (atkRg(q)) m.atk = Object.assign({}, m.atk, { n: '法擊' }); }   /* r3.826：遠距法術普攻的鍵寫「法」 */
      m.m1 = { k: 'm1', n: '閃身', cd: 70, dash: 1 }; m.m2 = { k: 'm2', n: '瞬步', cd: 200, dash: 2 };   /* 身法 2 鍵：全員共用 */
      if (!q._kitF || q.kind === 'party') { q._keys = m; q._keysU = u; } else for (const k in m) if (m[k].kit) m[k] = Object.assign({}, m[k], { n: '準備中', wait: 1 }); return m; },   /* r3.824：招式資料還沒到＝技能鍵暫時不能按 */
    /* 按鍵畫法（04_ui 在操作別的武將時呼叫） */
    vis(k) { const c = K.c, q = c && c.tk && c.tk.gens.find(g => g.on); return !!(q && TKgen.keys(q, K.pos)[k]); },
    drawBtns(B, round) { const c = K.c, q = c && c.tk && c.tk.gens.find(g => g.on); if (!q) return; const km = TKgen.keys(q, K.pos), cd = c.tk.ccd || {};
      const CD = G.TK.CARDS, K0 = kitOf(q), ct = q._cat || (q._cat = {}); for (const s in km) { const b = B[s]; if (!b) continue; const m = km[s], left = Math.max(0, (cd[s] || 0) - G.t), f = m.cd ? Math.min(1, left / m.cd) : 0;
        if (ct[s] === undefined && !m.wait) { const x = K0 && K0.cards && K0.sk.find(y => y.s === s && !y.hide), k = x && x.card && x.card.k; ct[s] = (k && CD && CD.catNo && CD.catNo(q.n, k)) || 0; }
        b.label = m.n.slice(0, 2); round(b, s, s === 'atk', m.wait ? 1 : f, s === 'atk' ? '' : ct[s] ? m.n.slice(0, 4) : '', s === 'ult' && !f, false, ct[s] ? (x, y, w, a) => CD.thumb(ct[s], x, y, w, a) : null); } },   /* 有招式卡＝卡面小圖＋名字；沒有＝招名前兩個字 */
    /* 戰況：保全＝血量 50% 以下的兵自己退回本陣、穩健＝30%、死戰＝不退（回到 80% 再歸隊） */
    stance(c) { if (G.t % 20 || !c.tc) return; const th = { keep: 0.4, safe: 0.15, die: 0 }[c.tc.stance] || 0, B = c.M.base;
      for (const u of c.units) { if (u.hp <= 0) continue; if (!u.tkRet && th && u.hp < u.hpMax * th) { u.tkRet = { sq: u.sq }; u.sq = { ord: 'back', hx: B.x, hy: B.y, k: u.k, i: u.sq.i || 0, gen: u.sq.gen, tkR: 1 }; u.tg = null; }
        else if (u.tkRet && (u.hp >= u.hpMax * 0.8 || !th)) { u.sq = u.tkRet.sq; u.tkRet = null; } } },
    /* 每格：把玩家輸入交給被操作的武將 */
    ctl(c) { const u = K.pos; if (!u) return; const q = c.tk.gens.find(g => g.on); if (!q || TKgen.hp(q) <= 0 || u.st === 'dead' || u.hp <= 0) { const nx = TKgen.pick(c); if (q) q.on = false; c.tk.ibuf = null; const d0 = c.tk.noHero ? { x: u.x, y: u.y, hp: 1, hpMax: 1, tkDummy: 1 } : null; K.pos = d0; if (nx) { c.tk.swT = 0; TKgen.swap(c, nx); } if (!K.pos && d0) K.pos = d0; return; }
      if (q.ref === H || !q.ref) { K.pos = null; return; }   /* r3.823：操作蒼真本人時不走附身 */
      const IN = G.IN, mx = IN.mx || 0, my = IN.my || 0, km = TKgen.keys(q, u), cd = c.tk.ccd || (c.tk.ccd = {}); let key = null; if (u.tkAlv === undefined && !q.ref.units) { const K0 = kitOf(q); u.tkAlv = K0 && K0.cards ? K0.alv : 0; }
      let ex = null; for (const s of ['m1', 'm2', 'atk', 'c1', 'c2', 'c3', 'skA', 'ult']) { if (IN[s] && km[s] && !km[s].wait && !(cd[s] > G.t)) { if (!key) key = s; else if (!ex && !km[s].dash) ex = s; } } for (const s of ['atk', 'c1', 'c2', 'c3', 'skA', 'skB', 'm1', 'm2', 'ult', 'es']) IN[s] = false;
      { const bf = c.tk.ibuf; c.tk.ibuf = null; if (c.tc && c.tc.menu) {} else if (!key && bf && bf.q === q && G.t <= bf.t && km[bf.k] && !(cd[bf.k] > G.t)) key = bf.k; if (ex) c.tk.ibuf = { k: ex, q, t: G.t + 10 }; }   /* r3.824：收招前按的招先保留約 0.17 秒，收招後補放；同一格按兩鍵，第二鍵也保留 */
      if (key && km[key].dash) { cd[key] = G.t + km[key].cd; dashU(u, km[key].dash, mx, my); return; }
      H.x = u.x; H.y = u.y; H.inv = Math.max(H.inv || 0, 30);
      if (q.ref.units) { const B = G.BOSS; B.ctlIn.vx = mx; B.ctlIn.vy = my; if (key && km[key].kit && !u.mv && !(u.rec > 0)) { if (kitCast(c, q, u, km[key].ks)) { cd[key] = G.t + km[key].cd; try { B.api.play(u, 'roar'); } catch (x) {} SKQ.push({ at: G.t + 40, fn: () => { if (u.st === 'atk' && !u.mv) u.st = 'walk'; } }); } }   /* 補上的表招：頭目身上放 */
        else if (key && !u.mv && !(u.rec > 0)) { if (!B.mvOf || B.mvOf(u, km[key].k)) { B.ctlIn.k = km[key].k; cd[key] = G.t + km[key].cd; } }   /* r3.826：招式不存在＝不出招也不進冷卻 */ else if (key && !c.tk.ibuf) c.tk.ibuf = { k: key, q, t: G.t + 10 }; }
      else { const t = q.ref.tkCtl || (q.ref.tkCtl = { vx: 0, vy: 0, k: null }); t.vx = mx; t.vy = my; if (key && km[key].pch) { t.k = km[key].pch; cd[key] = G.t + km[key].cd; } else if (key === 'atk') t.k = 1; else if (key && km[key].kit) { if (!kitCast(c, q, u, key)) { cd[key] = 0; if (u._skT > G.t && u._skT - G.t <= 10 && !c.tk.ibuf) c.tk.ibuf = { k: key, q, t: u._skT + 1 }; } else cd[key] = (q.kcd || {})[key] || 0; } } },
    step(c) { const tk = c.tk; if (tk.swT > 0) tk.swT--; { const now = performance.now(), pf2 = K._pf || (K._pf = { t: now, n: 0, s: 0 }); pf2.s += Math.min(100, now - pf2.t); pf2.t = now; if (++pf2.n >= 300) { const av = pf2.s / pf2.n; K.fms = av; K.pcap = av > 28 ? Math.max(24, (K.pcap || 40) - 4) : av < 18 ? Math.min(40, (K.pcap || 40) + 2) : (K.pcap || 40); pf2.n = 0; pf2.s = 0; } }   /* r3.826：每 300 格看一次平均每格時間，太慢就降士兵上限 */ { const f = c.tkFocus; if (f && (f.st === 'dead' || f.hp <= 0 || !G.E.includes(f))) c.tkFocus = null; else if (f && G.t % 24 === 0 && VX.ring) VX.ring({ x: f.x, y: f.y, r1: 0.9, life: 22, col: '255,90,60', lw: 0.08 }); }   /* r3.824：集中目標標記 */ if (!tk.ginit && c.ready) { tk.ginit = 1; TKgen.init(c); TKgen.foeInit(c); } if (G.GLR && c.ready && c.ph === 'prep' && G.t % 20 === 0) glKeep(c); TKgen.foeStep(c);
      camStep(c); TKS.sweep(c); TKgen.revive(c); autoStep(c); TKgen.ctl(c); kitStep(c); TKgen.stance(c); tk.stN = (tk.stN || 0) + 1; if (tk.stN % 20 === 0) TKgen.order(c); if (tk.stN % 15 === 0 && c.ph === 'wave' && !tk.exp && c.ready && !(c.tkBL > 0 && !tk.mo)) { TKgen.morale(c); if (c.done) return; } TKgen.clean(c); if (c.sgm) G.TK.SG.step(c);
      if (tk.stN % 10 === 0) { if (G.NPC.some(n => !n.allyU)) G.NPC = G.NPC.filter(n => n.allyU); if (G.AMB && G.AMB.list && G.AMB.list.length) G.AMB.list.length = 0; if (G.LOOT.length) G.LOOT = G.LOOT.filter(l => l.kz); if (G.UI) G.UI.near = null; }   /* 本傳的路人、掉落物、可互動的對象不進合戰 */
      if (c.M.auto && G.t % 10 === 0) { for (const L of [G.HUB && G.HUB.marks, G.QST && G.QST.marks]) for (const m of L || []) if (m.x > -9000) { m._tkx = m.x; m.x = -9999; } }   /* 一般地圖的互動點（傳送光、店家、委託人）合戰中收起 */
      if (G.t % 30 === 0 && c.ready && c.ph !== 'prep') { const named = tk.gens.filter(q => !q.anon), gUp = named.some(q => !q.dead && (q.ref === H ? H.hp > 0 && !(c.tk.noHero && !q.on) : TKgen.hp(q) > 0)), tr = c.units.some(u => u.hp > 0) || Object.values(tk.pool || {}).some(v => v > 0);
        const fld = !tk.exp && !c.sgm; if (!gUp && !tr && (fld || !named.some(q => q.downT))) return lose(c, '全軍覆沒');   /* 野戰：兵與武將同時全倒就輸；其他：重整中的武將還會回來 */
        if (fld && c.ph === 'wave') { if (!tk.ft0) tk.ft0 = G.t; if (G.t - tk.ft0 >= FLDT) { const m = tk.mo || { a: 0, b: 1 }; return m.a >= m.b ? win(c, '時間到・我軍士氣較高') : lose(c, '時間到・敵軍士氣較高'); } } }   /* 野戰限時 5 分鐘 */ if (!c.tk.fxp) { c.tk.fxp = 1; fxPre(); }
      /* 士兵跟著武將上場：一位武將帶一種兵，場上不滿就從武將的隊裡補（武將倒下，他的兵不再補） */
      if (c.ph !== 'wave' && c.ph !== 'prep') return; tk.spT = (tk.spT || 0) + 1; if (tk.spT % 40) return;   /* r3.825：自己計數（原本用 G.t % 40：G.t 一格跳兩下時永遠對不上，探索、試煉整場不出兵） */
      const alive = c.units.filter(u => u.hp > 0).length; if (alive >= CAP() - 3) return;
      const GL = tk.gens || [], n0 = GL.length, r0 = tk.rr = ((tk.rr || 0) + 1) % Math.max(1, n0); for (let j = 0; j < n0; j++) { const q = GL[(j + r0) % n0];   /* r3.825：起點每次只轉一格（原本迴圈裡每看一位就轉一次，兩位武將時永遠看同一位，那位沒帶兵就整場不補兵） */ if (!(q.teams > 0) || TKgen.hp(q) <= 0) continue;   /* 各武將輪流補兵 */ const sq = dispatch(c, q.k, true); if (sq) { sq.gen = q.n; q.teams--; tk.pool[q.k] = Math.max(0, (tk.pool[q.k] || 0) - 1); tk.out[q.k] = (tk.out[q.k] || 0) + 1; } break; } } };
  /* ---------- 天下爭霸介面（照天下爭霸新設計 411：上方武將頭像列、右上「軍令」名牌 → 木牌 → 漆盒面板三欄卡片，可上下拖曳） ---------- */
  const TKST = [{ k: 'geki', n: '激勵', g: '勵', grp: 'b', cost: 200, cd: 45, buf: 'atk' }, { k: 'kenshu', n: '堅守', g: '堅', grp: 'b', cost: 200, cd: 60, buf: 'dr' }, { k: 'kyuko', n: '急行', g: '急', grp: 'b', cost: 150, cd: 45, buf: 'spd' },
    { k: 'rain', n: '火矢雨', g: '矢', grp: 't', tech: '火矢雨', cost: 300, ord: 'rain' }, { k: 'drum', n: '太鼓', g: '鼓', grp: 't', tech: '太鼓', cost: 300, ord: 'rally' },
    { k: 'aid', n: '狼煙援軍', g: '援', grp: 't', tech: '狼煙援軍', cost: 500, ord: 'aid' }, { k: 'volley', n: '大筒齊射', g: '砲', grp: 't', tech: '大筒齊射', cost: 600, ord: 'cannon' }];   /* 高階＝要研發該科技；花天下爭霸的糧 */
  const TKL = { pane: null, items: [], tabs: [], ml: [], por: [], menu: null, vp: null, vkey: '', vmax: 0 };
  const tkRes = () => (TK0() && TK0().S && TK0().S.F[TK0().S.pf] ? TK0().S.F[TK0().S.pf].res : null), TK0 = () => G.TK;
  const tkTech = t => { const S = TK0() && TK0().S, F = S && S.F[S.pf]; return !!(F && F.tech && F.tech[t] > 0); };
  function tkStrat(c, q) { const R = tkRes(), cd = (c.tc.cd[q.k] || 0); if (cd > 0) return; if (!R || (R.food || 0) < q.cost) return G.UI.toast('糧不足');
    if (q.buf) { R.food -= q.cost; c.buf[q.buf] = 900; c.tc.cd[q.k] = q.cd * 60; for (const u of c.units) if (u.hp > 0) VX.ring && VX.ring({ x: u.x, y: u.y, r1: 0.8, life: 16, col: '255,200,90', lw: 0.08 }); return G.UI.banner('軍略・' + q.n, ''); }
    if (ORD[q.ord].aim) { K.aim = { k: 'strat', id: q.ord, n: q.n, tkc: q }; c.tc.menu = false; return; }
    R.food -= q.cost; order(c, q.ord); c.tc.cd[q.k] = ORD[q.ord].cd * 60; }
  function tkHud(c) { const tc = c.tc = c.tc || { menu: false, pane: null, atab: 'all', stab: 'b', scr: {}, cd: {}, stance: 'safe', sq: 'free' }, x = ctx, KI = TK0().KIT, ink = '#3a2412';
    for (const k in tc.cd) if (tc.cd[k] > 0) tc.cd[k]--;
    TKL.por = []; TKL.ml = []; TKL.items = []; TKL.tabs = []; TKL.pane = null;
    /* 武將頭像列 */
    const gs = (c.tk.gens || []).filter(q => !q.anon), sz = 40, x0 = 38 + Math.min(G.SAFE.l, 6), y0 = 10 + G.SAFE.t;   /* r3.825：我方武將列放左上（取代本傳的主角面板） */   /* r3.824：位置固定（敵將血條登場／退場不再讓整排跳動） */ { const ot0 = objText(c); x.font = `900 ${11 * G.FS()}px ${G.FONT_S}`; const pw = Math.max(gs.length * (sz + 6) - 6, x.measureText(ot0 || '').width, 110) + 16; x.fillStyle = 'rgba(14,12,10,.72)'; G.rr(x0 - 8, y0 - 6, pw, sz + 46, 10); x.fill(); x.strokeStyle = 'rgba(243,217,138,.28)'; x.lineWidth = 1; G.rr(x0 - 7.5, y0 - 5.5, pw - 1, sz + 45, 10); x.stroke(); }   /* 底板：名字、目標字在亂軍上也看得清 */ K.portR = [];   /* 頭目血條＋破防、階段小字的下面 */   /* 敵將是頭目：頭目血條在上方，頭像列往下讓 */
    gs.forEach((q, i) => { if (q.anon) return; const px = x0 + i * (sz + 6), hp = TKgen.hp(q); x.save(); x.globalAlpha = hp > 0 ? 1 : 0.4; TK0().PORT.draw(q.n, px, y0, sz, sz); x.restore();
      { const low = hp > 0 && hp < 0.3 && (G.t % 40) < 20; x.strokeStyle = low ? '#ff5a40' : q.on ? '#e8c25a' : 'rgba(20,14,10,.8)'; x.lineWidth = low ? 3 : q.on ? 2.5 : 1; x.strokeRect(px, y0, sz, sz); }   /* 血少：頭像框閃紅（不再整個畫面變紅） */
      x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(px, y0 + sz + 1, sz, 4); x.fillStyle = hp < 0.3 ? '#e8684a' : '#7ed06a'; x.fillRect(px, y0 + sz + 1, sz * Math.max(0, hp), 4);
      if (c.tk.swT > 0 && !q.on && hp > 0) { x.fillStyle = 'rgba(10,8,6,.55)'; x.fillRect(px, y0, sz, sz * c.tk.swT / 300); }
      if (q.downT) { x.fillStyle = 'rgba(10,8,6,.6)'; x.fillRect(px, y0, sz, sz); G.txt(String(Math.max(1, Math.ceil((q.downT - G.t) / 60))), px + sz / 2, y0 + sz / 2 + 1, 15, '#f0d896', 'center', G.FONT_S, 900); }   /* 重整倒數 */
      btn(px, y0, sz, sz + 6, () => TKgen.swap(c, q)); K.portR.push(BT[BT.length - 1]); });
    { const cur = gs.find(q => q.on); if (cur) { const hp = TKgen.hp(cur), tx = x0; G.txt(cur.n + '　' + Math.round(hp * 100) + '%', tx, y0 + sz + 16, 11, hp < 0.3 ? '#ff8a7a' : '#f3e8d2', 'left', G.FONT_S, 900); } }   /* 操作中的武將：名字、生命 */
    { const ot = objText(c); if (ot) G.txt(ot, x0, y0 + sz + 31, 11, '#f3e8d2', 'left', G.FONT_S, 900); noteDraw(x0, y0 + sz + 44); }
    /* 士氣列：我方（藍）左、敵方（紅）右，中間剩餘時間；下面是剩餘人數 */
    if (c.tk.mo && c.ph === 'wave' && !c.done) { const M = c.tk.mo, pr = x0 + Math.max(gs.length * (sz + 6) - 6, 110) + 16, gR = G.LW - 104 - G.SAFE.r, w = Math.min(300, gR - pr), cx = (pr + gR) / 2, y = 10 + G.SAFE.t, tw = 44, bw = (w - tw) / 2 - 24; if (bw > 24) {
        x.fillStyle = 'rgba(14,12,10,.72)'; G.rr(cx - w / 2, y, w, 34, 8); x.fill(); const bar = (l, v, col, rt) => { x.fillStyle = 'rgba(255,255,255,.14)'; x.fillRect(l, y + 7, bw, 8); x.fillStyle = v < 30 ? '#ff7a5a' : col; const q = bw * Math.max(0, Math.min(1, v / 100)); x.fillRect(rt ? l + bw - q : l, y + 7, q, 8); };
        bar(cx - tw / 2 - bw, M.a, '#6fb0f0', 1); bar(cx + tw / 2, M.b, '#e0664e', 0); G.txt(String(Math.ceil(M.a)), cx - w / 2 + 5, y + 12, 12, '#bfe0ff', 'left', G.FONT, 900); G.txt(String(Math.ceil(M.b)), cx + w / 2 - 5, y + 12, 12, '#ffc0b0', 'right', G.FONT, 900);
        const s = c.sgm ? Math.max(0, Math.ceil((c.sgm.tmax - c.sgm.t0) / 60)) : c.tk.ft0 ? Math.max(0, Math.ceil((FLDT - (G.t - c.tk.ft0)) / 60)) : FLDT / 60; G.txt(((s / 60) | 0) + ':' + String(s % 60).padStart(2, '0'), cx, y + 12, 13, s < 30 ? '#ff9a7a' : '#f0d896', 'center', G.FONT, 900);
        if (!c._mn || G.t - c._mnT > 20 || G.t < c._mnT) { c._mn = K.men(c); c._mnT = G.t; } G.txt('我軍 ' + c._mn[0] + ' 名', cx - w / 2 + 5, y + 26, 10, '#d8e6f5', 'left', G.FONT_S, 800); G.txt('士氣', cx, y + 26, 10, '#cdbfa6', 'center', G.FONT_S, 800); G.txt('敵軍 ' + c._mn[1] + ' 名', cx + w / 2 - 5, y + 26, 10, '#f5dcd4', 'right', G.FONT_S, 800); } }
    aimArrow(c, x);
    /* 軍令名牌 */
    const mr = [G.LW - 92 - G.SAFE.r, 40 + G.SAFE.t, 86, 30];
    if (!KI.h3('ui_title_plate', mr[0], mr[1], mr[2], mr[3])) { x.fillStyle = 'rgba(18,12,10,.8)'; G.rr(mr[0], mr[1], mr[2], mr[3], 5); x.fill(); }
    G.txt('軍令', mr[0] + mr[2] / 2, mr[1] + mr[3] / 2 + 1, 13, tc.menu ? '#ffe9a8' : '#f0d896', 'center', G.FONT_S, 900); btn(mr[0], mr[1], mr[2], mr[3], () => { tc.menu = !tc.menu; K.aim = null; c.tk.ibuf = null; if (!tc.menu) tc.pane = null; });
    if (!tc.menu) { const y2 = mr[1] + 36 + (c.tk.watch !== undefined ? 32 : 0), sm = (bx, t, f, on) => { if (!KI.h3('ui_btn_wood', bx, y2, 41, 28)) { x.fillStyle = 'rgba(18,12,10,.8)'; G.rr(bx, y2, 41, 28, 5); x.fill(); } G.txt(t, bx + 20.5, y2 + 15, 12, on ? '#ffe9a8' : '#e8dcc6', 'center', G.FONT_S, 900); btn(bx, y2, 41, 28, f); };   /* 視距（遠、中、近）、定位（最近的目標；連按換下一個） */
      sm(mr[0], ['遠', '中', '近'][K.zoomI()], () => K.zoomNext()); sm(mr[0] + 45, '定位', () => K.locate(), !!K.look); }
    if (c.tk.watch !== undefined && !tc.menu) { const ar = [mr[0], mr[1] + 36, 86, 28], on = !!c.tk.watch;   /* 觀戰：自動作戰；點一下接手（自己操作），再點回到自動 */
      if (!KI.h3(on ? 'ui_btn_wood_on' : 'ui_btn_wood', ar[0], ar[1], ar[2], ar[3])) { x.fillStyle = on ? 'rgba(90,60,20,.85)' : 'rgba(18,12,10,.8)'; G.rr(ar[0], ar[1], ar[2], ar[3], 5); x.fill(); }
      G.txt(on ? '接手' : '自動', ar[0] + ar[2] / 2, ar[1] + ar[3] / 2 + 1, 12, on ? '#ffe9a8' : '#e8dcc6', 'center', G.FONT_S, 900); btn(ar[0], ar[1], ar[2], ar[3], () => { c.tk.watch = !c.tk.watch; autoKeys(null); }); }
    if (!tc.menu) return;
    const tabs = [['act', '行動'], ['strat', '軍略'], ['wi', '道具']].concat(c.sgm && G.TK.SG && G.TK.SG.info ? [['sg', c.sgm.mine === 0 ? '器具' : '城防']] : []);   /* r3.825：攻城＝器具（購買、整備、狀態）；守城＝城防（購設、修繕） */
    tabs.forEach(([k, t], i) => { const r = [mr[0] + 4, mr[1] + 34 + i * 30, 78, 26], on = tc.pane === k;
      if (!KI.h3(on ? 'ui_btn_wood_sel' : 'ui_btn_wood_n', r[0], r[1], r[2], r[3])) { x.fillStyle = on ? 'rgba(150,40,30,.88)' : 'rgba(18,12,10,.78)'; G.rr(r[0], r[1], r[2], r[3], 5); x.fill(); }
      G.txt(t, r[0] + r[2] / 2, r[1] + r[3] / 2 + 1, 12, on ? '#7a1e10' : ink, 'center', G.FONT_S, 900); btn(r[0], r[1], r[2], r[3], () => { tc.pane = tc.pane === k ? null : k; }); });
    if (tc.pane) tkPane(c, tc, x, KI, ink, mr); }
  /* 畫面外最近的目標：螢幕邊緣箭頭（附近沒有敵人時才出現） */
  function aimArrow(c, x) { if (c.done || c.ph !== 'wave') return; if (!c._aeT || G.t - c._aeT > 15 || G.t < c._aeT) { c._aeT = G.t; const u = K.pos && !K.pos.tkDummy ? K.pos : H, L = G.E.filter(e => e.kz && e.st !== 'dead' && e.hp > 0 && (!e.wo || e.sgb)); let b = null, bd = 1e9; for (const e of L) { const d = Math.hypot(e.x - u.x, e.y - u.y); if (d < bd) { bd = d; b = e; } } c._ae = b; }
    const e = K.lookE && K.look ? K.lookE : c._ae; if (!e || e.st === 'dead') return; const V = SC.view(), sx = (e.x - SC.cam.x + V.vw / 2) * V.Z, sy = (e.y - SC.cam.y + V.vh / 2) * V.Z, m = 30; if (sx > 0 && sx < G.LW && sy > 0 && sy < G.LH) return;
    const cx = G.LW / 2, cy = G.LH / 2, dx = sx - cx, dy = sy - cy, k = Math.min((cx - m - G.SAFE.l) / Math.max(1, Math.abs(dx)), (cy - m) / Math.max(1, Math.abs(dy))), px = cx + dx * k, py = cy + dy * k, a = Math.atan2(dy, dx), p = 0.7 + 0.3 * Math.sin(G.t * 0.12);
    x.save(); x.globalAlpha = p; x.translate(px, py); x.rotate(a); x.fillStyle = '#e0503c'; x.strokeStyle = 'rgba(20,8,6,.9)'; x.lineWidth = 2; x.beginPath(); x.moveTo(14, 0); x.lineTo(-8, -10); x.lineTo(-3, 0); x.lineTo(-8, 10); x.closePath(); x.fill(); x.stroke(); x.restore(); }
  /* 暫停面板：音量、撤退、繼續 */
  function pauseDraw(c) { const x = ctx, T = TK0(), L = T.LIVE, CD = T.CARD, d = G.SAVE.data, w = Math.min(340, G.LW - 40), h = Math.min(250, G.LH - 30), X = (G.LW - w) / 2, Y = (G.LH - h) / 2; BT.length = 0; btn(0, 0, G.LW, G.LH, () => {}); x.fillStyle = 'rgba(8,6,6,.55)'; x.fillRect(0, 0, G.LW, G.LH); CD.paper(X, Y, w, h, 1);
    G.txt('暫停', X + w / 2, Y + 28, 19, '#3a2412', 'center', G.FONT_S, 900); const row = (y, t, L2, cur, f) => { G.txt(t, X + 26, y + 15, 14, '#3a2412', 'left', G.FONT_S, 900); const bw = (w - 130) / L2.length; L2.forEach((s, i) => { const bx = X + 104 + i * bw; CD.btn(bx, y, bw - 5, 30, s, () => f(i), { fs: 13, main: i === cur, noHit: 1 }); btn(bx, y, bw - 5, 30, () => f(i)); }); };
    row(Y + 52, '音樂', ['關', '小', '中', '大'], d.bgm === undefined ? 2 : d.bgm, i => L.vol('bgm', i)); const so = d.sfx === undefined || d.sfx; row(Y + 92, '音效', ['關', '小', '中', '大'], so ? (d.sfxV === undefined ? 1 : d.sfxV) + 1 : 0, i => { L.vol('sfx', i > 0); if (i) L.vol('sfxV', i - 1); });
    const by = Y + h - 88; if (c._ab) { G.txt('撤退算這一仗輸，確定？', X + w / 2, by + 2, 14, '#b8352a', 'center', G.FONT_S, 900); } else G.txt((c.sgm ? (c.sgm.mine === 0 ? '攻城' : '守城') : c.tk.exp ? '探索' : '野戰'), X + w / 2, by + 2, 13, '#6a4a26', 'center', G.FONT_S, 800);
    const b2 = (w - 66) / 2, y2 = Y + h - 58, bt2 = (bx, t, f, m) => { CD.btn(bx, y2, b2, 38, t, f, { fs: 15, main: m, noHit: 1 }); btn(bx, y2, b2, 38, f); }; bt2(X + 26, c._ab ? '確定撤退' : '撤退', () => { if (!c._ab) { c._ab = 1; return; } L.pz = null; L.abort(); }); bt2(X + 40 + b2, c._ab ? '取消' : '繼續', () => { if (c._ab) { c._ab = 0; return; } L.pause(); }, 1); }
  function tkPane(c, tc, x, KI, ink, mr) { const cols = 3, cw = 96, ch = 56, gap = 5, pw = cols * cw + (cols - 1) * gap + 20, ph = 58 + 2 * ch + gap + 8, px = mr[0] - pw - 8, py = mr[1];
    if (!KI.nine('ui_panel_lacquer', px, py, pw, ph, 0.35)) { x.fillStyle = 'rgba(28,16,12,.92)'; G.rr(px, py, pw, ph, 8); x.fill(); }
    TKL.pane = [px, py, pw, ph]; btn(px, py, pw, ph, () => {}); KI.h3('ui_title_plate', px + 8, py + 6, pw - 16, 24); G.txt({ act: '行動方針', strat: '軍略', wi: '戰前道具', sg: c.sgm && c.sgm.mine === 0 ? '攻城器具' : '城防' }[tc.pane] || '', px + pw / 2, py + 18, 12, '#f0d896', 'center', G.FONT_S, 900);
    const tabRow = (T, cur, set) => T.forEach(([k, t], i) => { const tw = 66, r = [px + 12 + i * tw, py + 34, tw - 4, 20], on = cur === k; if (!KI.h3(on ? 'ui_tab_on' : 'ui_tab_off', r[0], r[1], r[2], r[3])) { x.fillStyle = on ? '#c9a45c' : 'rgba(255,255,255,.1)'; G.rr(r[0], r[1], r[2], r[3], 4); x.fill(); }
      G.txt(t, r[0] + r[2] / 2, r[1] + r[3] / 2 + 1, 11, on ? '#3a2412' : '#cdbfa6', 'center', G.FONT_S, 900); btn(r[0], r[1], r[2], r[3], () => set(k)); });
    let items = [], info = '', gold = null;
    if (tc.pane === 'act') { tabRow([['all', '全軍'], ['stance', '戰況'], ['squad', '本隊']], tc.atab, k => { tc.atab = k; });
      if (tc.atab === 'all') items = [['atk', '前進', '進', 'icon_ord_adv'], ['hold', '固守', '守', 'icon_ord_hold'], ['follow', '跟隨', '隨'], ['focus', '集中', '集', 'icon_ord_focus'], ['back', '全軍撤退', '退', 'icon_ord_ret']].map(([o, n, gl, ic]) => ({ n, gl, ic, sel: (K.ordAll || 'atk') === o, tap: () => { if (o === 'focus') { K.aim = { k: 'focus', n }; tc.menu = false; return; }   /* 集中：點一個敵人，全軍先打他 */ K.selSq = null; command(c, o); } }));
      if (tc.atab === 'all' && G.TK.LIVE && G.TK.LIVE.rb) { const I = G.TK.LIVE.reinInfo(0); items.push({ n: '援兵', gl: '援', sub: I.ok ? I.q.n + '隊・' + I.sec + '秒' : /糧/.test(I.why) ? '糧不足' : /用完/.test(I.why) ? '已用完' : '無可派', dis: !I.ok, tap: () => { const w = G.TK.LIVE.reinCall(0); if (w) G.UI.toast(w); } }); }   /* r3.825：從附近我方據點調援兵 */
      else if (tc.atab === 'stance') items = [['die', '死戰', '死'], ['safe', '穩健', '穩'], ['keep', '保全', '保']].map(([k, n, gl]) => ({ n, gl, sel: tc.stance === k, tap: () => { tc.stance = k; } }));
      else items = [['follow', '跟隨', '隨'], ['free', '自由', '自'], ['stay', '守此地', '駐']].map(([k, n, gl]) => ({ n, gl, sel: tc.sq === k, tap: () => { tc.sq = k; for (const q of sqsOf(c)) if (q.gen === TKgen.cur(c)) { q.ord = k === 'follow' ? 'follow' : k === 'stay' ? 'hold' : 'atk'; if (k === 'stay') { q.hx = H.x; q.hy = H.y; } } } })); }
    else if (tc.pane === 'strat') { tabRow([['b', '基本'], ['t', '高階']], tc.stab, k => { tc.stab = k; }); const R = tkRes(); gold = ['icon_food', R ? R.food || 0 : 0];
      items = TKST.filter(q => q.grp === tc.stab).map(q => { const lock = q.tech && !tkTech(q.tech), cdv = tc.cd[q.k] || 0; return { n: q.n, gl: q.g, ic: 'icon_st_' + q.k, lock, dis: lock || cdv > 0 || !R || R.food < q.cost, cd: cdv, cost: ['icon_food', q.cost], poor: !R || R.food < q.cost, tap: () => { if (!lock) tkStrat(c, q); } }; }); }
    else if (tc.pane === 'sg') { const SG = G.TK.SG, inf = SG.info(c); tc.gtab = tc.gtab || 'buy'; tabRow([['buy', inf.atk ? '購買' : '購設'], ['st', inf.atk ? '狀態' : '修繕']], tc.gtab, k => { tc.gtab = k; }); gold = ['icon_gold', Math.round(inf.I.gold || 0)];
      if (tc.gtab === 'buy') { info = inf.left ? '' : '這一戰已經不能再買'; G.txt(inf.left ? '還可買 ' + inf.left + ' 次' + (inf.cd > 0 ? '・冷卻 ' + Math.ceil(inf.cd / 60) + ' 秒' : '') : '', px + 150, py + 44, 11, '#e8d4a0', 'left', G.FONT_S, 800); items = inf.I.ks.map(k => { const pr = inf.I.price(k); return { n: inf.I.name(k), gl: inf.I.name(k)[0], ic: 'icon_eng_' + k, cost: ['icon_gold', pr], poor: inf.I.gold < pr, dis: !inf.left || inf.I.gold < pr || inf.cd > 0, cd: inf.cd, tap: () => { const w = SG.buy(c, k); G.UI.toast(w || ('購入' + inf.I.name(k))); } }; });
        }
      else if (inf.atk) { items = [{ n: '整備', gl: '整', sub: inf.fixCd > 0 ? '冷卻 ' + Math.ceil(inf.fixCd / 60) + ' 秒' : '器具回復 20%', dis: inf.fixCd > 0, cd: inf.fixCd, tap: () => { const w = SG.fix(c); if (w) G.UI.toast(w); } }].concat(SG.engList(c).map(q => ({ n: q.n, gl: q.n[0], ic: 'icon_eng_' + q.e.k, sub: 'Lv' + q.lv + '・' + q.st, bar: q.hp / 100, dis: q.dead, tap: () => {} })));
        if (items.length === 1) info = '這一戰沒有帶器具'; }
      else items = [{ n: '修繕', gl: '修', sub: inf.fixCd > 0 ? '冷卻 ' + Math.ceil(inf.fixCd / 60) + ' 秒' : '木石各 ' + inf.rc + '，牆回 15%', dis: inf.fixCd > 0 || (inf.res.wood || 0) < inf.rc || (inf.res.stone || 0) < inf.rc, cd: inf.fixCd, tap: () => { const w = SG.fix(c); if (w) G.UI.toast(w); } }]; }
    else { items = (c.items || []).map((it, j) => ({ n: (ITEM[it] || {}).n || it, gl: ((ITEM[it] || {}).n || '道')[0], tap: () => useItem(c, j) })); if (!items.length) info = '這一戰沒有帶道具'; }
    const top = py + 58; if (info) G.txt(info, px + pw / 2, top + 40, 12, '#cdbfa6', 'center', G.FONT_S, 700);
    if (gold) { KI.icon(gold[0], px + pw - 62, py + 44, 15); G.txt(String(gold[1]), px + pw - 12, py + 44, 11, '#ffd27a', 'right', G.FONT_S, 900); }
    const vp = [px + 8, top, pw - 16, py + ph - 6 - top], rows = Math.ceil(items.length / cols), hc = rows * (ch + gap) - gap, mx = Math.max(0, hc - vp[3]), key = tc.pane + (tc.pane === 'strat' ? tc.stab : tc.pane === 'act' ? tc.atab : tc.pane === 'sg' ? tc.gtab : '');
    tc.scr[key] = Math.max(0, Math.min(mx, tc.scr[key] || 0)); const off = tc.scr[key]; TKL.vp = vp; TKL.vkey = key; TKL.vmax = mx; TKL.tc = tc;
    x.save(); x.beginPath(); x.rect(vp[0], vp[1], vp[2], vp[3]); x.clip();
    items.forEach((it, i) => { const cx = px + 10 + (i % cols) * (cw + gap), cy = top + Math.floor(i / cols) * (ch + gap) - off; if (cy + ch < vp[1] || cy > vp[1] + vp[3]) return;
      if (!KI.nine('ui_slot_frame', cx, cy, cw, ch, 0.4)) { x.fillStyle = '#efe6d2'; G.rr(cx, cy, cw, ch, 6); x.fill(); }
      if (it.sel) { x.strokeStyle = '#c0392b'; x.lineWidth = 2.5; G.rr(cx + 2, cy + 2, cw - 4, ch - 4, 5); x.stroke(); }
      if (!(it.ic && KI.icon(it.ic, cx + 25, cy + 28, 36))) { KI.fix('ui_crest_disc', cx + 6, cy + 9, 38, 38); x.fillStyle = it.lock ? 'rgba(60,50,40,.85)' : it.sel ? '#9a2a1c' : '#5a2a14'; x.beginPath(); x.arc(cx + 25, cy + 28, 15, 0, 7); x.fill(); G.txt(it.gl, cx + 25, cy + 29, 15, '#f6ecd6', 'center', G.FONT_S, 900); }
      const two = !!((it.cost || it.sub) && !it.lock), ax = cx + 46, aw = cw - 52, fs = Math.min(13, Math.floor(aw / Math.max(1, it.n.length)));
      G.txt(it.n, ax + aw / 2, two ? cy + 20 : cy + 29, fs, it.dis && !it.sel ? '#8a7f70' : ink, 'center', G.FONT_S, 900);
      if (two && it.sub) { G.txt(it.sub, ax + aw / 2, cy + 39, Math.min(10, Math.floor(aw / Math.max(1, it.sub.length)) + 1), '#6a4a26', 'center', G.FONT_S, 800); if (it.bar !== undefined) { x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(ax, cy + 47, aw, 4); x.fillStyle = it.bar > 0.5 ? '#5a9a3a' : it.bar > 0.2 ? '#c08a2a' : '#b8352a'; x.fillRect(ax, cy + 47, aw * it.bar, 4); } }
      else if (two) { const t = String(it.cost[1]), w = 14 + t.length * 6.6; KI.icon(it.cost[0], ax + aw / 2 - w / 2 + 6, cy + 39, 12); G.txt(t, ax + aw / 2 + w / 2, cy + 39, 11, it.poor ? '#b8352a' : '#854f0b', 'right', G.FONT_S, 900); }
      if (it.lock) { x.fillStyle = 'rgba(40,32,26,.5)'; G.rr(cx + 3, cy + 3, cw - 6, ch - 6, 5); x.fill(); KI.icon('ui_slot_lock_icon', cx + 37, cy + 40, 14); }
      else if (it.dis && !it.sel) { x.fillStyle = 'rgba(60,50,40,.4)'; G.rr(cx + 3, cy + 3, cw - 6, ch - 6, 5); x.fill(); if (it.cd > 0) G.txt(Math.ceil(it.cd / 60) + '″', cx + 25, cy + 29, 13, '#ffe9a8', 'center', G.FONT_S, 900); }
      if (cy >= vp[1] - 2 && cy + ch <= vp[1] + vp[3] + 2 && !it.lock && !(it.dis && !it.sel)) btn(cx, cy, cw, ch, it.tap); });
    x.restore();
    if (mx > 0) { const bh = vp[3] * vp[3] / hc, by = vp[1] + (vp[3] - bh) * off / mx; x.fillStyle = 'rgba(240,216,150,.18)'; G.rr(px + pw - 8, vp[1], 3, vp[3], 2); x.fill(); x.fillStyle = 'rgba(240,216,150,.7)'; G.rr(px + pw - 8, by, 3, bh, 2); x.fill(); } }
  /* 雙指縮放：兩指幾乎同時按下、都沒按到按鍵才算（左手搖桿＋右手出招不會誤觸） */
  { const PT = new Map(); let pin = null; const on = () => K.c && K.c.tk && !K.c.done && G.mode === 'play' && G.TK.LIVE && G.TK.LIVE.on && !G.TK.LIVE.pz, lp = e => { const r = G.cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * G.LW / r.width, y: (e.clientY - r.top) * G.LH / r.height }; };
    const onB = p => { const B = G.UI && G.UI.B; if (B && !(K.hideB && K.hideB())) for (const k in B) { const b = B[k]; if (b && b.r && Math.hypot(p.x - b.x, p.y - b.y) < b.r + 6) return true; } return BT.some(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h); };
    window.addEventListener('pointerdown', e => { if (!on() || e.pointerType === 'mouse') return; const p = lp(e); PT.set(e.pointerId, { p, t: performance.now(), b: onB(p) }); if (PT.size === 2) { const [a, b] = [...PT.values()]; if (Math.abs(a.t - b.t) < 250 && !a.b && !b.b) { pin = { d: Math.max(20, Math.hypot(a.p.x - b.p.x, a.p.y - b.p.y)), z: K.zuT }; if (G.IN) G.IN.stick = null; e.stopPropagation(); e.preventDefault(); } } }, true);
    window.addEventListener('pointermove', e => { const q = PT.get(e.pointerId); if (!q) return; q.p = lp(e); if (pin && PT.size >= 2) { const [a, b] = [...PT.values()]; K.zoomSet(pin.z * Math.hypot(a.p.x - b.p.x, a.p.y - b.p.y) / pin.d); if (G.IN) G.IN.stick = null; e.stopPropagation(); } }, true);
    const up = e => { if (PT.delete(e.pointerId) && PT.size < 2) pin = null; }; window.addEventListener('pointerup', up, true); window.addEventListener('pointercancel', up, true); }
  /* 面板上下拖曳 */
  { let pd = null; const lp = e => { const r = G.cv ? G.cv.getBoundingClientRect() : null; return r ? { x: (e.clientX - r.left) * G.LW / r.width, y: (e.clientY - r.top) * G.LH / r.height } : null; };
    window.addEventListener('pointerdown', e => { const p = lp(e), v = TKL.vp; pd = K.c && K.c.tk && p && v && p.x >= v[0] && p.x <= v[0] + v[2] && p.y >= v[1] && p.y <= v[1] + v[3] ? { id: e.pointerId, y0: p.y, s0: (TKL.tc.scr[TKL.vkey] || 0) } : null; }, true);
    window.addEventListener('pointermove', e => { if (!pd || pd.id !== e.pointerId) return; const p = lp(e); if (!p) return; const dy = p.y - pd.y0; if (Math.abs(dy) > 6) TKL.tc.scr[TKL.vkey] = Math.max(0, Math.min(TKL.vmax, pd.s0 - dy)); }, true);
    window.addEventListener('pointerup', () => { pd = null; }, true); }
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
  function panel(x, y, w, h) { if (G.UIV2 && G.UIV2.on) return G.UIV2.card(x, y, w, h); ctx.fillStyle = 'rgba(14,10,12,.86)'; G.rr(x, y, w, h, 8); ctx.fill(); ctx.strokeStyle = 'rgba(227,194,122,.45)'; ctx.lineWidth = 1; G.rr(x + .5, y + .5, w - 1, h - 1, 8); ctx.stroke(); }
  function button(x, y, w, h, label, f, on, off) { if (G.UIV2 && G.UIV2.on) { G.UIV2.button(x, y, w, h, label, null, off ? 'off' : on ? 'main' : ''); if (f && !off) btn(x, y, w, h, f); return; } ctx.fillStyle = off ? 'rgba(40,34,36,.85)' : on ? 'rgba(150,92,36,.95)' : 'rgba(46,32,28,.92)'; G.rr(x, y, w, h, 6); ctx.fill(); ctx.strokeStyle = off ? 'rgba(227,194,122,.2)' : 'rgba(227,194,122,.6)'; G.rr(x + .5, y + .5, w - 1, h - 1, 6); ctx.stroke();
    G.txt(label, x + w / 2, y + h / 2 + 1, 12, off ? '#8a7f74' : '#f3e8d2', 'center', G.FONT, 800); if (f && !off) btn(x, y, w, h, f); }
  /* ---------- r3.307.0：指揮／軍略／建造（點選後點地圖） ---------- */
  const ONM = { atk: '突襲', hold: '攻擊', follow: '跟隨', back: '撤退' };
  function sqsOf(c) { const L = []; for (const u of c.units) if (u.hp > 0 && !u.sq.tkR && !L.includes(u.sq)) L.push(u.sq); return L; }   /* tkR＝戰況自己退下的傷兵（不算在隊上） */
  function command(c, k, pt) { const all = sqsOf(c), T = K.selSq ? [K.selSq] : all; if (!K.selSq) K.ordAll = k; const sn = K.selSq ? UNIT[K.selSq.k].n + K.selSq.i : '全軍';
    for (const q of T) { q.ord = k; if (k === 'hold') { const L = pt ? null : c.units.filter(u => u.sq === q && u.hp > 0); q.hx = pt ? pt.x : L.length ? L.reduce((a, u) => a + u.x, 0) / L.length : c.M.base.x; q.hy = pt ? pt.y : L.length ? L.reduce((a, u) => a + u.y, 0) / L.length : c.M.base.y; } }
    if (c.tk && !K.selSq) for (const g of c.tk.gens || []) { g.ord = null; g._o = null; }   /* 武將也照全軍的命令 */
    if (pt) VX.ring && VX.ring({ x: pt.x, y: pt.y, r1: 1.2, life: 24, col: '255,214,120', lw: 0.09 });
    G.UI.toast(sn + '：' + (c.tk ? { atk: '前進', hold: '固守', follow: '跟隨', back: '撤退' }[k] : k === 'hold' ? '往指定地點進攻' : ONM[k])); }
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
  function wallAim(c, A, x, y) { const n = nodeOf(x, y); if (!A.p0) { A.p0 = n; A.n = '拒馬：點終點（同點＝一段）'; K.aim = A; return; }
    let [i0, j0] = A.p0, [i1, j1] = n; const dx = i1 - i0, dy = j1 - j0; let segs = [];
    if (!dx && !dy) segs = [['h', i0, j0]];
    else if (Math.abs(dx) >= Math.abs(dy)) { const a = Math.min(i0, i0 + dx), b = Math.max(i0, i0 + dx); for (let i = a; i < b; i++) segs.push(['h', i, j0]); }
    else { const a = Math.min(j0, j0 + dy), b = Math.max(j0, j0 + dy); for (let j = a; j < b; j++) segs.push(['v', i0, j]); }
    const cost = bCostOf('fence'); let made = 0, why = null;
    for (const [d, i, j] of segs) { if (walls(c).length >= WMAX) { why = '拒馬已達上限 ' + WMAX + ' 段'; break; } if (c.rice < cost) { why = '兵糧不足'; break; } const w = wallOk(c, d, i, j); if (w) { why = why || w; continue; }
      const sl = { i: c.slots.length, x: d === 'h' ? (i + 0.5) * WL : i * WL, y: d === 'h' ? j * WL : (j + 0.5) * WL, b: null, wall: { d, i, j } }; c.slots.push(sl); build(c, sl, 'fence'); if (sl.b) made++; else c.slots = c.slots.filter(q => q !== sl); }
    G.UI.toast(made ? '拒馬 ' + made + ' 段' + (why ? '（' + why + '）' : '') : (why || '蓋不了')); unF(); }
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
    if (A.k === 'focus') { let b = null, bd = 1e9; for (const e of G.E) { if (!e.kz || e.st === 'dead' || e.hp <= 0 || e.wo) continue; const d = Math.hypot(e.x - x, (e.y - y) * 1.4); if (d < bd) { bd = d; b = e; } }
      if (b && bd < 220) { c.tkFocus = b; K.ordAll = 'atk'; for (const q of sqsOf(c)) q.ord = 'atk'; G.UI.toast('全軍集中攻擊：' + (b.elite || b.tkGen || b.name || '敵軍')); }   /* r3.824：只留一則提示 */
      else { K.aim = A; G.UI.toast('沒有點到敵人，請再點一次敵人'); } return; }   /* 沒點中：留在選取狀態（按軍令取消） */
    if (A.k === 'ord') return command(c, 'hold', { x, y });
    if (A.k === 'strat') return order(c, A.id, { x, y });
    if (A.k === 'build' && A.id === 'fence') return wallAim(c, A, x, y);
    if (A.k === 'build') { const why = canBuild(c, x, y); if (why) { K.aim = A; return G.UI.toast(why); } const sl = { i: c.slots.length, x, y, b: null }; c.slots.push(sl); build(c, sl, A.id, A.rot); if (!sl.b) c.slots = c.slots.filter(q => q !== sl); unF(); } }
  const unF = () => { if (K.autoF) { K.fold = 0; K.autoF = 0; } };
  /* r3.308.0：上方只留「◎ 名稱　轉向　✕」 */
  function aimHud(c) { const A = K.aim; if (!A || c.done) return; const rot = A.k === 'build' && ROT[A.id], w = Math.max(120, (A.n || '').length * 13.5 + 70) + (rot ? 44 : 0), x = (G.LW - w) / 2, y = 46 + G.SAFE.t + 64;
    panel(x, y, w, 30); G.txt('◎ ' + A.n, x + 12, y + 15, 13, '#ffd98a', 'left', G.FONT_S, 900);
    if (rot) button(x + w - 82, y + 4, 40, 22, A.rot ? '↻直' : '↻橫', () => { A.rot = A.rot ? 0 : 1; });
    button(x + w - 38, y + 4, 32, 22, '✕', () => { K.aim = null; unF(); }); }
  K.aimAt = (x, y) => K.c && aimAt(K.c, x, y);
  { let pd = null; window.addEventListener('pointerdown', e => { pd = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId }; }, true);
    window.addEventListener('pointerup', e => { const s = K.swS, sp = K.selP; K.swS = null; K.selP = null; if (pd && pd.id === e.pointerId && K.c) { const cr = G.ctx.canvas.getBoundingClientRect(), q = G.LW / (cr.width || 1), dx = (e.clientX - pd.x) * q, dy = (e.clientY - pd.y) * q, quick = performance.now() - pd.t < 450 && Math.hypot(dx, dy) < 14 * q;
        if (s) { if (s.k === 'r' && K.swR && Math.abs(dx) > 28 && Math.abs(dx) > Math.abs(dy)) { const n = K.swR.n, k = K.swR.key; K[k] = (((K[k] || 0) + (dx < 0 ? 1 : -1)) % n + n) % n; } else if (s.k === 'p' && Math.abs(dy) > 22 && Math.abs(dy) > Math.abs(dx)) K.bsc = (K.bsc || 0) + (dy < 0 ? 1 : -1); else if (s.f && quick) s.f(); }
        else if (sp && quick) { const V = SC.view(), x = sp.p.x / V.Z + SC.cam.x - V.vw / 2, y = sp.p.y / V.Z + SC.cam.y - V.vh / 2; let best = null, bd = 1e9;
          for (const b of K.c.st) { if (b.hp <= 0) continue; const s2 = S(b.y), hw = Math.max(34, (b.rot ? 20 : DEF[b.k].hw * HH() * s2)), top = (b.k === 'tower' || b.k === 'brazier' || b.k === 'banner' ? 1.4 : 0.7) * HH() * s2, L = b.rot ? rotL(b) : 0;
            if (Math.abs(x - b.x) < hw && y > b.y - top - L && y < b.y + 18 + L) { const d = Math.hypot(x - b.x, y - b.y); if (d < bd) { bd = d; best = b; } } }
          K.selB = best; } }
      const a = K.aimP; K.aimP = null; if (!a || !pd || pd.id !== e.pointerId || !K.aim || !K.c) return;
      if (performance.now() - pd.t > 450 || Math.hypot(e.clientX - pd.x, e.clientY - pd.y) > 14) return; const V = SC.view(), x = a.p.x / V.Z + SC.cam.x - V.vw / 2, y = a.p.y / V.Z + SC.cam.y - V.vh / 2; aimAt(K.c, x, y); }, true); }
  function hud() { BT.length = 0; const c = K.c;
    if (K.menu && K.menu.k === 'bugyo') { if (G.UIV2) { K._late = 1; return; } return bugyoMenu(); }   /* r3.275.1：軍備視窗改在所有 HUD（小地圖等）之後畫，188 呼叫 K.late() */
    if (!c || SC.id !== c.id) return;
    if (c.res && c.done && c.res.t > 0) return result(c);   // r3.56.0：按 ✕ 或 7 秒後關閉（原本一直畫）
    const fs = G.FS(), cx = G.LW / 2, top = 46 + G.SAFE.t, bw = 200;
    /* 據點血量＋兵糧 */
    const r = c.bhp / c.bhpMax, hot = (c.bhT !== undefined && c.t - c.bhT < 300) || r < 0.3;   /* r3.447.0：本陣沒被打就不顯示浮窗（兵糧在左下面板） */
    if (hot) { panel(cx - bw / 2 - 70, top, bw + 140, 26);
      G.txt(c.M.gate ? '城門' : '本陣', cx - bw / 2 - 62, top + 13, 11, '#e3c27a', 'left', G.FONT_S, 900);
      ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(cx - bw / 2 - 20, top + 9, bw, 8); ctx.fillStyle = r > 0.5 ? '#5aa0e8' : r > 0.25 ? '#e3b24a' : '#e0503c'; ctx.fillRect(cx - bw / 2 - 20, top + 9, bw * r, 8);
      G.txt('兵糧 ' + c.rice, cx + bw / 2 - 12, top + 13, 11, '#f3d98a', 'left', G.FONT, 800); }
    if (c.tk) { tkHud(c); aimHud(c); if (G.TK.LIVE && G.TK.LIVE.pz) { K._pz = 1; pauseDraw(c); } return; }   /* 天下爭霸：新設計的介面，不畫本傳合戰的左下面板 */
    if (!hot) G.txt(objText(c), cx, top + 13, 12, '#f3e8d2', 'center', G.FONT_S, 900); else if (c.ph === 'wave') G.txt(objText(c), cx, top + 38, 11, '#f3e8d2', 'center', G.FONT_S, 900);   /* 倒數／波數改在這一行（原本在右上主線） */
    /* r3.60.0：操作面板移到左下（上排指揮、中排出兵／強化、下排軍令＋道具）；開戰／編成／模式放在據點血條下方 */
    /* r3.299.0：左下面板重排——頂端資訊列（兵／糧／強化開關）、指揮、出兵（平均分布、圓鈕加大）、軍令＋道具；整體依螢幕放大（最多 1.12 倍） */
    /* r3.307.0：面板改成「兵／令／略／建」四頁，左邊直欄切頁，一次只展開一排（A）；指揮只剩攻擊（點地圖）／突襲／跟隨（F）；軍略、建造點選後點地圖放（C） */
    const tab = K.tab || 'u', PW = 330, PH = 158, Z = Math.min(0.86, Math.max(0.74, G.LW * 0.32 / 304)), px = 8 + G.SAFE.l, py = G.LH - 8 - G.SAFE.b - PH * Z;
    K.swR = K.swP = null;
    if (K.fold) { button(px, G.LH - 8 - G.SAFE.b - 34, 92, 30, '▲ 軍令面板', () => { K.fold = 0; K.autoF = 0; }); phaseBar(c, cx, top); aimHud(c); if (!K.aim) selHud(c); return bossBar(c); }
    ctx.save(); ctx.translate(px, py); ctx.scale(Z, Z); ctx.translate(-px, -py); TZ = { x: px, y: py, z: Z };
    try {
    panel(px, py, PW, PH); btn(px, py, PW, PH, () => {}); button(px + PW - 26, py - 14, 24, 20, '▼', () => { K.fold = 1; });
    /* r3.340.0：左直欄五頁（建／兵／令／略／升），每格 52×28；拿掉 ⇄ 與「▲強化」，各頁同高（兵 6 種攤開、升＝本陣／兵糧／全修＋6 兵種強化、略一頁 8 個可滑） */
    const TW = 52, TH = (PH - 8) / 5;
    if (c.tk && (tab === 'g' || (tab === 'b' && !c.tk.build))) K.tab = 'u';
    [['b', '建'], ['u', '兵'], ['o', '令'], ['s', '略'], ['g', '升']].filter(([k]) => !c.tk || (k !== 'g' && (k !== 'b' || c.tk.build))).forEach(([k, n], j) => {   /* 天下爭霸：沒有戰中強化；野戰不能建造 */ const x = px + 4, y = py + 4 + j * TH, on = tab === k;
      ctx.fillStyle = on ? 'rgba(150,92,36,.95)' : 'rgba(46,32,28,.92)'; G.rr(x, y, TW, TH - 3, 6); ctx.fill(); ctx.strokeStyle = on ? 'rgba(243,217,138,.9)' : 'rgba(227,194,122,.45)'; ctx.lineWidth = 1; G.rr(x + .5, y + .5, TW - 1, TH - 4, 6); ctx.stroke();
      G.txt(n, x + TW / 2, y + (TH - 3) / 2 + 1, 17, on ? '#fff3d6' : '#e8dcc4', 'center', G.FONT_S, 900); btn(x, y, TW, TH - 3, () => { K.tab = k; K.aim = null; }); });
    const cx0 = px + TW + 10, cw = PW - TW - 16;
    { const alive = c.units.filter(u => u.hp > 0).length; G.txt('兵 ' + alive + '／' + CAP(), cx0 + 4, py + 13, 11, '#cfe0f5', 'left', G.FONT, 800); if (!c.tk) G.txt('糧 ' + c.rice, cx0 + 74, py + 13, 11, '#f3d98a', 'left', G.FONT, 800); else { const r = Object.values(c.tk.pool).reduce((a, v) => a + v, 0); G.txt('待命 ' + r + ' 隊', cx0 + 74, py + 13, 11, '#f3d98a', 'left', G.FONT, 800); } }
    const sz = 40, SZ = (x, y, w, h) => ({ x: px + (x - px) * Z, y: py + (y - py) * Z, w: w * Z, h: h * Z });
    const r0 = py + 26, rowH = 64;
    const cell = (cols, i) => { const cwc = cw / cols; return [cx0 + cwc * (i % cols) + cwc / 2 - sz / 2, r0 + Math.floor(i / cols) * rowH]; };
    const disc = (x, y, on, hot, upc) => { ctx.fillStyle = hot ? 'rgba(150,92,36,.95)' : upc && on !== false ? 'rgba(40,60,90,.9)' : 'rgba(18,14,20,.85)'; ctx.beginPath(); ctx.arc(x + sz / 2, y + sz / 2, sz / 2, 0, 6.283); ctx.fill(); };
    const ring = (x, y, ok, col) => { ctx.strokeStyle = ok ? (col || 'rgba(227,194,122,.85)') : 'rgba(227,194,122,.3)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x + sz / 2, y + sz / 2, sz / 2, 0, 6.283); ctx.stroke(); };
    const glyph = (x, y, t, label, ok, hot, cd, cdMax, f, col) => { disc(x, y, ok, hot); G.txt(t, x + sz / 2, y + sz / 2 + 1, 17, ok ? (col || '#f3e8d2') : '#8a7f74', 'center', G.FONT_S, 900);
      if (cd > 0) { ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.moveTo(x + sz / 2, y + sz / 2); ctx.arc(x + sz / 2, y + sz / 2, sz / 2, -Math.PI / 2, -Math.PI / 2 + 6.283 * Math.min(1, cd / cdMax)); ctx.fill(); ctx.restore(); G.txt(Math.ceil(cd / 60) + '', x + sz / 2, y + sz / 2 + 1, 12, '#fff', 'center', G.FONT, 900); }
      ring(x, y, ok || hot); G.txt(label, x + sz / 2, y + sz + 9, 10, ok ? '#f3d98a' : '#a07a6a', 'center', G.FONT, 800); if (f) btn(x, y, sz, sz, f); };
    const unitCell = (k, x, y, up) => { const U = UNIT[k], cd = c.cdU[k] || 0, ul = ulv(c, k), uc = uCost(ul), lk = !unlocked(k), ok = !lk && (up ? (ul < UMAX && c.rice >= uc) : ((c.tk || c.rice >= uRice(k)) && cd <= 0));
      disc(x, y, ok, false, up); ctx.save(); ctx.beginPath(); ctx.arc(x + sz / 2, y + sz / 2, sz / 2 - 3, 0, 6.283); ctx.clip(); icon(U.ico, x + 3, y + 3, sz - 6, sz - 6, ok ? 1 : lk ? 0.25 : 0.4); if (lk) G.txt('🔒', x + sz / 2, y + sz / 2 + 1, 16, '#f3e8d2', 'center');
      if (cd > 0 && !up) { ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.moveTo(x + sz / 2, y + sz / 2); ctx.arc(x + sz / 2, y + sz / 2, sz / 2, -Math.PI / 2, -Math.PI / 2 + 6.283 * cd / U.cd); ctx.fill(); } ctx.restore();
      ring(x, y, ok, up ? 'rgba(140,200,255,.9)' : null);
      if (ul) { ctx.fillStyle = 'rgba(30,60,110,.95)'; G.rr(x + sz - 14, y - 5, 24, 15, 7); ctx.fill(); G.txt('+' + ul, x + sz - 2, y + 3, 10, '#cfe6ff', 'center', G.FONT, 900); }
      G.txt(c.tk && !up ? U.n.replace('足輕', '') + ' ' + (c.tk.pool[k] || 0) : lk ? U.n.replace('足輕', '') : up ? U.n.replace('足輕', '') + (ul >= UMAX ? ' 滿' : ' ▲' + uc) : U.n.replace('足輕', '') + ' ' + uRice(k), x + sz / 2, y + sz + 9, 10, up ? '#9fd0ff' : c.rice >= uRice(k) ? '#f3d98a' : '#a07a6a', 'center', G.FONT, 800);
      btn(x, y, sz, sz, () => { if (lk) { if (!c.tk) G.UI.toast(U.n + '：第 ' + U.p + ' 章解鎖，或在軍備・合戰商店買兵種書'); return; } if (up) upU(c, k); else dispatch(c, k); }); };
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
    phaseBar(c, cx, top); aimHud(c); if (!K.aim) selHud(c); bossBar(c); }
  /* r3.310.0：建——面板上方兩排、每排 5 個建築（圖示＋名稱＋價格），點了就收起面板去點地圖 */
  function towerGrid(c, x0, y0, w) { const wave = !warBuild(c), n = 5, cw = w / n, sz = 36;
    DK.forEach((k, i) => { const D = DEF[k], x = x0 + cw * (i % n) + cw / 2, y = y0 + Math.floor(i / n) * 58, cost = bCostOf(k), ok = !wave && c.rice >= cost, hot = K.aim && K.aim.id === k;
      ctx.fillStyle = hot ? 'rgba(150,92,36,.95)' : 'rgba(18,14,20,.85)'; ctx.beginPath(); ctx.arc(x, y + sz / 2, sz / 2, 0, 6.283); ctx.fill();
      const NI = NART[k] && NART[k].img(0).map(kzImg); if (NI && NI[0]) { const w0 = NI[0].naturalWidth, h0 = NI[0].naturalHeight, sc2 = Math.min((sz - 4) / w0, (sz - 4) / h0); ctx.save(); ctx.globalAlpha = ok ? 1 : 0.4; for (const im of NI) if (im) ctx.drawImage(im, x - w0 * sc2 / 2, y + sz / 2 - h0 * sc2 / 2, w0 * sc2, h0 * sc2); ctx.restore(); }
      const q = NI && NI[0] ? null : fr2('x2_war', D.s, 0); if (q) { const [u, f] = q, s = Math.min((sz - 6) / f[2], (sz - 6) / f[3]); ctx.save(); ctx.globalAlpha = ok ? 1 : 0.4; ctx.drawImage(u.imgs[f[7] || 0], f[0], f[1], f[2], f[3], x - f[2] * s / 2, y + sz / 2 - f[3] * s / 2, f[2] * s, f[3] * s); ctx.restore(); }
      ctx.strokeStyle = ok || hot ? 'rgba(227,194,122,.85)' : 'rgba(227,194,122,.3)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y + sz / 2, sz / 2, 0, 6.283); ctx.stroke();
      G.txt(D.n, x, y + sz + 6, 9.5, ok ? '#f3e8d2' : '#a07a6a', 'center', G.FONT, 800); G.txt(String(cost), x, y + sz + 16, 9, ok ? '#f3d98a' : '#a07a6a', 'center', G.FONT, 800);
      btn(x - cw / 2, y - 2, cw, sz + 22, () => { if (wave) return G.UI.toast('開戰中不能建造'); if (c.rice < cost) return G.UI.toast('兵糧不足'); K.aim = { k: 'build', id: k, n: k === 'fence' ? '拒馬：點起點' : D.n, rot: 0 }; K.selB = null; if (!K.fold) { K.fold = 1; K.autoF = 1; } }); }); }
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
    const s2 = S(b.y), topH = (b.k === 'tower' || b.k === 'brazier' || b.k === 'banner' ? 1.5 : 0.8) * HH() * s2, qT = SC.toScreen(b.x, b.y - topH), qB = SC.toScreen(b.x, b.y + 10), mx = 8 + G.SAFE.l, Mx = G.LW - 8 - G.SAFE.r - w, topY = 46 + G.SAFE.t + 62;
    const AV = [[0, 0, G.LW, topY], [G.LW - 240 - G.SAFE.r, 0, 240 + G.SAFE.r, 150 + G.SAFE.t], panelRect(), [G.LW - 270 - G.SAFE.r, G.LH - 200 - G.SAFE.b, 270 + G.SAFE.r, 200 + G.SAFE.b]];
    const hit = (x, y) => x < mx - 0.5 || x > Mx + 0.5 || y < topY || y + h > G.LH - 4 - G.SAFE.b || AV.some(r => x < r[0] + r[2] && x + w > r[0] && y < r[1] + r[3] && y + h > r[1]);
    const cl = v => Math.max(mx, Math.min(Mx, v)), C = [[cl(qT.x - w / 2), qT.y - h - 12, 'u'], [cl(qT.x - w / 2), qB.y + 12, 'd'], [qT.x + 40, (qT.y + qB.y) / 2 - h / 2, 'r'], [qT.x - 40 - w, (qT.y + qB.y) / 2 - h / 2, 'l']];
    let P = C.find(p => !hit(p[0], p[1])); if (!P) { const xs = [cl(qT.x - w / 2), (G.LW - w) / 2, mx + 90, Mx - 90]; for (const x of xs) { if (!hit(x, topY + 4)) { P = [x, topY + 4, 't']; break; } } } if (!P) P = [(G.LW - w) / 2, topY + 4, 't'];
    const [x, y] = P, ax = Math.max(x + 14, Math.min(x + w - 14, qT.x)), ay = P[2] === 'd' ? y : P[2] === 'r' || P[2] === 'l' ? y + h / 2 : y + h, tx = P[2] === 'r' ? x : P[2] === 'l' ? x + w : ax, ty = P[2] === 'd' ? qB.y : P[2] === 'r' || P[2] === 'l' ? (qT.y + qB.y) / 2 : qT.y;
    ctx.save(); ctx.strokeStyle = 'rgba(243,217,138,.75)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(tx, ay); ctx.lineTo(P[2] === 'u' || P[2] === 'd' || P[2] === 't' ? qT.x : qT.x, ty); ctx.stroke(); ctx.fillStyle = '#f3d98a'; ctx.beginPath(); ctx.arc(qT.x, ty, 2.5, 0, 6.283); ctx.fill(); ctx.restore();
    panel(x, y, w, h); btn(x, y, w, h, () => {});
    G.txt(D.n + (up ? '　▲' + up : '') + (b.br ? '・' + BRT[b.k][b.br === 'A' ? 0 : 1][0] + (bT(b) >= 10 ? ' ⑩' : bT(b) >= 6 ? ' ⑥' : '') : ''), x + 10, y + 15, 13, '#e3c27a', 'left', G.FONT_S, 900);
    button(x + w - 28, y + 4, 22, 20, '✕', () => { K.selB = null; });
    ctx.strokeStyle = 'rgba(227,194,122,.3)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + 8, y + 26); ctx.lineTo(x + w - 8, y + 26); ctx.stroke();
    T.forEach((t, i) => { const col = one ? 0 : i % 2, row = one ? i : (i / 2) | 0; G.txt(t, x + 10 + col * (w / 2 - 4), y + 38 + row * 15, 11, '#f3e8d2', 'left', G.FONT, 700); });
    const by = y + 30 + rowsT * 15 + 6, n = Math.min(3, B.length), bw = (w - 16 - (n - 1) * 5) / n;
    B.forEach(([t, f, off, main], i) => button(x + 8 + (i % 3) * (bw + 5), by + Math.floor(i / 3) * 30, bw, 26, t, f, !!main, off)); }
  function phaseBar(c, cx, top) { const y = top + 32, L = [];
    if (c.ph === 'prep') { L.push(['開戰', () => early(c), 1]); L.push([c.endless ? '模式：無限' : '模式：8 波', () => { c.endless = !c.endless; G.UI.toast(c.endless ? '無限防衛：撐越久獎勵越多（第 9 波起敵人逐波變強）' : '一般防衛：守住 8 波'); }, c.endless]); }
    if (c.ph === 'rest') L.push(['下一波', () => early(c), 1]);
    if (c.ph === 'prep' || c.ph === 'rest') L.push(['軍備', () => { K.menu = { k: 'bugyo', tab: 0 }; }]);
    if (c.endless && c.wave >= 8 && c.ph === 'rest') L.push(['收兵領賞', () => finishK(c, true, '收兵・撐到第 ' + c.wave + ' 波')]);
    const w = 72, x0 = cx - (L.length * (w + 6) - 6) / 2; L.forEach(([t, f, on], j) => button(x0 + j * (w + 6), y, w, 26, t, f, !!on));
    /* r3.467.0：催兵——這一波還有沒出的敵人時，左下軍令面板上方出現；點了立刻出下一批（冷卻 2 秒），每批提早 +5 兵糧 */
    if (c.ph === 'wave' && c.spawnQ && c.spawnQ.length) { const pr = panelRect(), alive = G.E.filter(e => e.kz && !e.wo && e.st !== 'dead').length, cap = c.endless ? 40 : 32;
      const off = alive >= cap || (c.bq && c.bq.length) || (c.rushT || 0) > G.t, bx = pr[0], by = pr[1] - 32;
      button(bx, by, 84, 26, '催兵 ▶' + Math.ceil(c.spawnQ.length / (c.wave <= 3 ? 4 : c.wave <= 6 ? 5 : 6)), () => { c.qT = 0; c.rushT = G.t + 120; c.rice += 5; G.UI.toast('催兵：下一批立刻出陣（兵糧 +5）'); }, true, off); } }
  function bossBar(c) {
    const bb = c.bossE; if (bb && bb.st !== 'dead' && bb.delay <= 0) { const w = Math.min(360, G.LW * 0.42), bx2 = (G.LW - w) / 2, by2 = G.LH - 34 - G.SAFE.b;   /* 頭目血條名稱：敵大將名 */
      ctx.fillStyle = 'rgba(12,8,10,.95)'; ctx.fillRect(bx2 - 2, by2 - 17, w * 0.6, 14); G.txt(bb.elite + '　Lv ' + bb.lv, bx2, by2 - 8, 11, '#f0ad52', 'left', G.FONT_S, 900); }
  }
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
  /* 天下爭霸：勝敗卡（和紙），約 2 秒後換到戰後結算 */
  function tkResult(c) { const md = c.sgm ? (c.sgm.mine === 0 ? '攻城' : '守城') : c.tk.exp ? (c.tk.exp.trial ? '試煉' : '探索') : '野戰', ok = c.res.ok, T = TK0(), w = Math.min(340, G.LW - 40), h = 128, X = (G.LW - w) / 2, Y = G.LH * 0.3 - 10; if (!(T.CARD && T.CARD.paper)) return false; T.CARD.paper(X, Y, w, h, 1);
    G.txt(md, X + w / 2, Y + 26, 14, '#6a4a26', 'center', G.FONT_S, 900); G.txt(ok ? '勝利' : '敗北', X + w / 2, Y + 60, 32, ok ? '#a8401c' : '#3a4a6a', 'center', G.FONT_S, 900); if (c.res.why) G.txt(c.res.why, X + w / 2, Y + 98, 14, '#3a2412', 'center', G.FONT_S, 900); return true; }
  function result(c) { if (c.tk && tkResult(c)) return; const w = Math.min(360, G.LW - 40), h = 150, x = (G.LW - w) / 2, y = G.LH * 0.28; ctx.fillStyle = '#100b0d'; G.rr(x, y, w, h, 8); ctx.fill(); panel(x, y, w, h);
    if (c.tk) { const md = c.sgm ? (c.sgm.mine === 0 ? '攻城' : '守城') : c.tk.exp ? (c.tk.exp.trial ? '試煉' : '探索') : '野戰', ok = c.res.ok;   /* r3.825：天下爭霸照實際模式寫標題、原因，不寫本傳的據點、軍功、背包 */
      G.txt(md + '　' + (ok ? '勝利' : '失敗'), x + w / 2, y + 30, 20, ok ? '#e3c27a' : '#e07a6a', 'center', G.FONT_S, 900);
      if (c.res.why) G.txt(c.res.why, x + w / 2, y + 62, 14, '#f3e8d2', 'center', G.FONT_S, 800);
      G.txt('擊破 ' + (c.kills || 0) + (c.units ? '・我軍剩 ' + c.units.filter(u => u.hp > 0).length + ' 名' : ''), x + w / 2, y + 92, 12, '#f3e8d2', 'center', G.FONT, 700);
      G.txt(Math.ceil(c.res.t / 60) + ' 秒後回到天下圖', x + w / 2, y + 118, 10, '#cfc4b0', 'center', G.FONT, 600); button(x + w - 78, y + 8, 68, 24, '返回', () => { c.res.t = Math.min(c.res.t, 100); }, true); return; }
    G.txt(c.res.ok ? '防衛　勝利' : '防衛　失敗', x + w / 2, y + 26, 18, c.res.ok ? '#e3c27a' : '#e07a6a', 'center', G.FONT_S, 900);
    if (c.rank) G.txt('評價　' + c.rank, x + w / 2, y + 58, 22, c.rank === 'S' ? '#f3d98a' : c.rank === 'A' ? '#9fc0e8' : '#cfc4b0', 'center', G.FONT_S, 900);
    G.txt('據點 ' + Math.round(c.bhp / c.bhpMax * 100) + '%・擊破 ' + c.kills + '・軍功 +' + (c.gkAll || 0) + (c.riceG ? '・兵糧換錢 +' + c.riceG : ''), x + w / 2, y + 92, 12, '#f3e8d2', 'center', G.FONT, 700);
    G.txt('獎勵自動收進背包・' + Math.ceil(c.res.t / 60) + ' 秒後回城', x + w / 2, y + 118, 10, '#cfc4b0', 'center', G.FONT, 600); button(x + w - 78, y + 8, 68, 24, '回城', () => { c.res.t = Math.min(c.res.t, 100); }, true); }
  const inR = (r, p) => r && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  function tap(p) { const sw = !K.menu && (inR(K.swR, p) ? 'r' : inR(K.swP, p) ? 'p' : null);
    for (let i = BT.length - 1; i >= 0; i--) { const b = BT[i]; if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { if (sw) { K.swS = { k: sw, f: b.f }; return true; } b.f(); return true; } }   /* r3.308.0：滑動區裡的按鈕放開時才算 */
    if (sw) { K.swS = { k: sw, f: null }; return true; }
    if (!K.aim && K.c && !K.menu && SC.id === K.c.id && !K.c.done) K.selP = { p };
    /* r3.307.0：點選位置中——輕點地圖＝指定位置（拖動仍是搖桿移動）；點到主角技能鍵不算 */
    if (K.aim && K.c && !K.menu && SC.id === K.c.id) { const UB = (G.UI && G.UI.B) || {}; for (const k in UB) { const q = UB[k]; if (q && q.r && Math.hypot(p.x - q.x, p.y - q.y) < q.r + 6) return false; } K.aimP = { p }; }
    if (K.menu) { K.menu = null; return true; } return false; }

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
  function shopTab(x, y, w, h, top) { const s = KS(), lw = Math.min(250, w * 0.42);
    G.txt('購買（軍功）', x + 16, top + 6, 12, '#e3c27a', 'left', G.FONT_S, 900);
    const KG = G.KZGEAR, sg = K.menu.sg | 0; if (KG) { button(x + lw - 100, top - 4, 46, 20, '道具', () => { K.menu.sg = 0; }, !sg); button(x + lw - 50, top - 4, 46, 20, '裝備', () => { K.menu.sg = 1; }, sg === 1); }
    button(x + lw - 150, top - 4, 46, 20, '修行', () => { K.menu.sg = 2; }, sg === 2);   /* r3.797.0：修行之書、職業經驗符 */
    if (sg === 2) { const IT = G.ITEMS && G.ITEMS.IT, inv = G.ITEMS ? G.ITEMS.inv() : {}, L = JXS.filter(q => IT && IT[q[0]]), per = Math.max(1, Math.floor((y + h - top - 30) / 54)), np = Math.ceil(L.length / per), jp = Math.min(K.menu.jp | 0, np - 1); K.menu.jp = jp;   /* r3.810.0：加道具圖示（按鈕左側）；放不下就分頁 */
      let gy = top + 18; for (const [id, c] of L.slice(jp * per, jp * per + per)) { const it = IT[id], off = (s.gk || 0) < c;
        button(x + 16, gy, lw - 8, 30, '', () => { if ((s.gk || 0) < c) return G.UI.toast('軍功不足'); if ((inv[id] || 0) >= 99) return G.UI.toast('最多帶 99 個'); s.gk -= c; G.ITEMS.add(id, 1); G.UI.toast('換到了 ' + it.n); }, false, off);
        const im = icImg(it.ic); if (im) { const a0 = ctx.globalAlpha; if (off) ctx.globalAlpha = a0 * 0.55; ctx.drawImage(im, x + 21, gy + 2, 26, 26); ctx.globalAlpha = a0; }
        G.txt(it.n + '　軍功 ' + c + '（持有 ' + (inv[id] || 0) + '）', x + 16 + 30 + (lw - 8 - 30) / 2, gy + 15, 11, off ? '#9a8f7c' : '#f3e8d2', 'center', G.FONT_S, 800);
        G.txt(it.d, x + 20, gy + 40, 10, '#cfc4b0', 'left', G.FONT, 600); gy += 54; }
      if (np > 1) { const py = y + h - 30; button(x + 16, py, 36, 22, '▲', () => { K.menu.jp = Math.max(0, jp - 1); }, false, jp <= 0); button(x + 58, py, 36, 22, '▼', () => { K.menu.jp = Math.min(np - 1, jp + 1); }, false, jp >= np - 1); G.txt((jp + 1) + '／' + np, x + 104, py + 11, 10, '#a89c8a', 'left', G.FONT, 600); } }
    else
    if (KG && sg === 1) { let gy = top + 18; for (const id of KG.GK) { const g = KG.GD[id], has = KG.have(id), c = KG.price(id);   /* r3.312.0：軍功裝備 */
        button(x + 16, gy, lw - 8, 30, has ? g.n + '　已擁有' : g.n + '（' + ({ hands: '手', body: '胴', charm: '御守', head: '頭' })[g.slot] + '）　軍功 ' + c, () => KG.buy(id), false, has || (s.gk || 0) < c);
        G.txt(g.d, x + 20, gy + 40, 10, '#cfc4b0', 'left', G.FONT, 600); gy += 54; } }
    else {
    button(x + 16, top + 18, lw - 8, 32, '靈紋石　軍功 ' + STONE + '（持有 ' + (s.stone || 0) + '）', () => { if ((s.gk || 0) < STONE) return G.UI.toast('軍功不足'); s.gk -= STONE; s.stone = (s.stone || 0) + 1; G.SAVE.markDirty(); }, false, (s.gk || 0) < STONE);
    let yy = top + 58; for (const k of ['shield', 'gun', 'ninja', 'samurai']) { const U = UNIT[k], has = unlocked(k), c = BOOK[k];
      button(x + 16, yy, lw - 8, 28, has ? U.n + '　已解鎖' : U.n + '兵種書　軍功 ' + c, () => { if ((s.gk || 0) < c) return G.UI.toast('軍功不足'); s.gk -= c; s.book = s.book || {}; s.book[k] = 1; G.SAVE.markDirty(); G.UI.toast(U.n + ' 解鎖'); }, false, has || (s.gk || 0) < c); yy += 34; }
    G.txt('兵種書：不用等章節，直接能帶上場', x + 16, yy + 6, 10, '#a89c8a', 'left', G.FONT, 600); }
    /* 靈紋重洗：每格一件裝備，每條靈紋一個「洗」 */
    const rx = x + lw + 20, rw = x + w - 16 - rx, L = runeItems(), per = Math.max(1, Math.floor((y + h - top - 40) / 50)), pg = Math.min(K.menu.pg | 0, Math.max(0, Math.ceil(L.length / per) - 1)); K.menu.pg = pg;
    G.txt('靈紋重洗（用 1 顆靈紋石洗一條）', rx, top + 6, 12, '#e3c27a', 'left', G.FONT_S, 900);
    if (!L.length) G.txt('身上和背包沒有帶靈紋的裝備（傳說以上才有）', rx, top + 34, 11, '#a89c8a', 'left', G.FONT, 600);
    L.slice(pg * per, pg * per + per).forEach(([it, where], i) => { const by = top + 18 + i * 50; ctx.fillStyle = 'rgba(255,255,255,.05)'; G.rr(rx, by, rw, 46, 6); ctx.fill();
      const Q = G.RPG.QUAL[it.q] || {}; G.txt(G.RPG.name(it) + '（' + where + '）', rx + 8, by + 11, 11, Q.c || '#f3e8d2', 'left', G.FONT_S, 900);
      it.rn.forEach(([id, lv], j) => { const r = G.RUNE.RN[id], bx = rx + 8 + j * ((rw - 16) / 2), bw = (rw - 24) / 2;
        G.txt('◆ ' + r.n + ' Lv' + lv, bx, by + 32, 10, r.c, 'left', G.FONT, 800); button(bx + bw - 40, by + 23, 40, 20, '洗', () => reroll(it, j), false, (s.stone || 0) <= 0); }); });
    const np = Math.ceil(L.length / per); if (np > 1) { button(rx, y + h - 34, 40, 24, '◀', () => { K.menu.pg = Math.max(0, pg - 1); }, false, pg <= 0); G.txt((pg + 1) + '／' + np, rx + 64, y + h - 22, 11, '#cfc4b0', 'center', G.FONT, 700); button(rx + 88, y + h - 34, 40, 24, '▶', () => { K.menu.pg = pg + 1; }, false, pg >= np - 1); } }
  /* r3.797.0：軍備改由巡檢孫六受理（景勝不再進城；原本的位置留告示）。孫六：選單多一項「軍備」，有任務時任務一起列 */
  K.open = () => { K.menu = { k: 'bugyo', tab: 0 }; };
  const MAGO = n => n && /孫六/.test(n.name || '');
  function magoTalk(n) { const says = ['兵、柵、家紋，都歸我管。軍功拿來，我幫你練。', '城門我守著。合戰的事，找我就對了。', '……肩膀好了。弓組的人也補齊了。'];
    G.SHOPTALK(n, { open: [{ who: n.name, text: says[Math.floor(Math.random() * says.length)] }], acts: [{ label: '軍備（升級・家紋・合戰商店）', run: K.open }] }); }
  /* 93 的兩岸城軍奉行掛勾不複製（天下爭霸沒有軍奉行） */
  function bugyoNpc() { return;   /* r3.797.0：改由孫六受理 */ if (!G.AMB || !G.AMB.add) return; const g = ((G.D.scenes.hub_city || {}).nodes || {}).center; if (!g) return;
    setTimeout(() => { if (SC.id !== 'hub_city' || G.AMB.list.some(n => n.kzb)) return;
      const bp = (SC.snap && SC.snap(720, 305, 'open', 160)) || [720, 305];   // r3.55.0：移到北邊城門前廣場（原本擠在時雨旁）
      G.AMB.add('n_t_human_guard', bp[0], bp[1], { name: '軍奉行・景勝', hold: 1, kzb: 1, onTalk: n => G.DLG.start([{ who: '軍奉行・景勝', text: '合戰的兵、防禦物、家紋，都歸我管。軍功拿來，就幫你練兵。' },
        { choice: [{ label: '軍備（升級・家紋）', then: [{ do: () => { K.menu = { k: 'bugyo', tab: 0 }; } }] }, { label: '離開', then: [] }] }]) }).then(n => { if (n) { n.face = -1; } }); }, 400); }
  /* r3.98.0：軍備清單改成「左清單／右詳情」：左邊只列名稱與等級，右邊分行顯示成長、特性、費用與升級鍵（文字自動換行、可捲動） */
  function wrapT(t, x, y, mw, sz, col, wt, lh) { ctx.font = `${wt || 500} ${sz * G.FS()}px ${G.FONT}`; const L = G.wrap(t, mw); L.forEach((l, i) => G.txt(l, x, y + i * lh, sz, col, 'left', G.FONT, wt || 500)); return y + L.length * lh; }
  function itemsOf(tab, s) {
    if (tab === 0) return UK.map(k => { const U = UNIT[k], L = lvU(k), ok = unlocked(k); return { k, n: U.n, L, max: 10, ok, ico: U.ico, lock: '第 ' + U.p + ' 章後或兵種書',
      role: ugOf(k).r + '・一隊 ' + (4 + (L >= 5 ? 1 : 0) + (L >= 10 ? 1 : 0)) + ' 人', grow: '每升一級：' + ugTxt(k).replace(/(\d+)%/g, (m, n) => (n * 2) + '%'), g: 2000 * L, m: 50 * L,
      tr: (([a, b]) => [[3, (ubr()[k] === 'A' ? '★ ' : '') + a[0] + '：' + a[1][0]], [3, (ubr()[k] === 'B' ? '★ ' : '') + b[0] + '：' + b[1][0]], [6, a[0] + '：' + a[1][1] + '／' + b[0] + '：' + b[1][1]], [10, '兩條都開・' + a[0] + '：' + a[1][2] + '／' + b[0] + '：' + b[1][2]]])(UBR[k]),
      up: () => { s.lv[k] = L + 1; if (L + 1 === 3 && !ubr()[k]) K.menu.pick = k; return U.n + ' 升到 Lv' + (L + 1); } }; });
    if (tab === 1) return DK.map(k => { const D = DEF[k], L = lvD(k); return { k, n: D.n, L, max: 10, ok: true, role: BG[k].r, grow: '每 3 級開戰多強化一次：' + bgTxt(k), tr: (([a, b]) => [[1, '戰中強化 3 選：' + a[0] + '（' + a[1][0] + '）／' + b[0] + '（' + b[1][0] + '）'], [1, '強化 6：' + a[1][1] + '／' + b[1][1]], [1, '強化 10：' + a[1][2] + '／' + b[1][2]]])(BRT[k]), g: 1500 * L, m: 40 * L,
      up: () => { s.dl[k] = L + 1; return D.n + ' 升到 Lv' + (L + 1); } }; });
    s.up = s.up || {}; return GK.map(k => { const D = GU[k], L = gu(k); return { k, n: D.n, L, max: GMAX, ok: true, role: '本陣永久強化', grow: '每級：' + D.d, tr: GUF[k].map((t, i) => [GT[i], t]), g: 2500 * (L + 1), m: 60 * (L + 1),
      up: () => { s.up[k] = L + 1; return D.n + ' 升到 Lv' + (L + 1); } }; }); }
  function listTab(tab, x, y, w, h, top, s, d) { const L = itemsOf(tab, s), key = 'si' + tab, si = Math.min(L.length - 1, K.menu[key] | 0), lw = Math.min(250, w * 0.38), bot = y + h - 12, RH = Math.min(44, (bot - top) / L.length);
    L.forEach((it, j) => { const yy = top + j * RH, on = j === si; ctx.fillStyle = on ? 'rgba(150,92,36,.55)' : 'rgba(255,255,255,.04)'; G.rr(x + 12, yy, lw, RH - 4, 6); ctx.fill();
      if (on) { ctx.strokeStyle = 'rgba(227,194,122,.7)'; ctx.lineWidth = 1; G.rr(x + 12.5, yy + .5, lw - 1, RH - 5, 6); ctx.stroke(); }
      let tx = x + 22; if (it.ico && icon(it.ico, x + 16, yy + 2, RH - 8, RH - 8, it.ok ? 1 : 0.35)) tx = x + 16 + RH;
      G.txt(it.n, tx, yy + (RH - 4) / 2, 13, it.ok ? '#f3e8d2' : '#8a7f74', 'left', G.FONT_S, 900);
      G.txt(it.ok ? 'Lv ' + it.L + '／' + it.max : '未開放', x + 12 + lw - 10, yy + (RH - 4) / 2, 11, it.ok ? (it.L >= it.max ? '#e3c27a' : '#cfc4b0') : '#8a7f74', 'right', G.FONT, 800);
      btn(x + 12, yy, lw, RH - 4, () => { K.menu[key] = j; }); });
    const it = L[si], cx = x + 24 + lw, cw = x + w - 14 - cx; if (!it) return;
    ctx.fillStyle = 'rgba(255,255,255,.03)'; G.rr(cx, top, cw, bot - top, 8); ctx.fill();
    let yy = top + 20; G.txt(it.n, cx + 14, yy, 17, '#e3c27a', 'left', G.FONT_S, 900); G.txt(it.ok ? 'Lv ' + it.L + '／' + it.max : '未開放', cx + cw - 14, yy, 13, '#f3d98a', 'right', G.FONT_S, 900); yy += 18;
    ctx.fillStyle = 'rgba(255,255,255,.1)'; G.rr(cx + 14, yy, cw - 28, 5, 2.5); ctx.fill(); ctx.fillStyle = '#e3c27a'; G.rr(cx + 14, yy, (cw - 28) * it.L / it.max, 5, 2.5); ctx.fill(); yy += 22;
    G.txt(it.role, cx + 14, yy, 12, '#cfc4b0', 'left', G.FONT, 700); yy += 22;
    if (!it.ok) { G.txt('開放條件：' + it.lock, cx + 14, yy, 12, '#e07a6a', 'left', G.FONT, 700); yy += 22; }
    G.txt('成長', cx + 14, yy, 12, '#e3c27a', 'left', G.FONT_S, 900); yy += 18; yy = wrapT(it.grow, cx + 14, yy, cw - 28, 12, '#f3e8d2', 500, 18) + 8;
    G.txt('特性', cx + 14, yy, 12, '#e3c27a', 'left', G.FONT_S, 900); yy += 18;
    for (const [lv, t] of it.tr) { const got = it.L >= lv; G.txt((got ? '◆ ' : '◇ ') + 'Lv' + lv, cx + 14, yy, 11, got ? '#7fd36b' : '#8a7f74', 'left', G.FONT, 800);
      yy = wrapT(t, cx + 74, yy, cw - 88, 11, got ? '#f3e8d2' : '#a89c8a', 500, 16) + 4; }
    if (tab === 4) { const b = s.best || {}; G.txt('無限防衛最佳：紅葉河原 ' + (b.WAR_MOMIJI || 0) + ' 波・月夜城 ' + (b.WAR_MOON || 0) + ' 波', cx + 14, bot - 50, 10, '#a89c8a', 'left', G.FONT, 600); }
    if (it.L >= it.max) { G.txt('已滿級', cx + cw - 14, bot - 22, 13, '#e3c27a', 'right', G.FONT_S, 900); return; }
    const poor = d.gold < it.g || (s.gk || 0) < it.m, bw = Math.min(230, cw - 28);
    G.txt('費用　錢 ' + it.g + '・軍功 ' + it.m, cx + 14, bot - 22, 12, poor ? '#e07a6a' : '#f3d98a', 'left', G.FONT, 800);
    button(cx + cw - 14 - Math.min(110, bw), bot - 38, Math.min(110, bw), 32, '升級', () => { if (!it.ok) return G.UI.toast('尚未開放：' + it.lock); if (d.gold < it.g || (s.gk || 0) < it.m) return G.UI.toast('錢或軍功不足');
      d.gold -= it.g; s.gk -= it.m; const msg = it.up(); G.SAVE.markDirty(); G.UI.toast(msg); }, false, !it.ok || poor); }
  K.dbg = { early: c => early(c), spawnObj: (c, k, x, y, hp) => spawnObj(c, k, x, y, hp), uB, auraK: u => auraK(K.c, u), bamK, bamGun: u => bamGun(K.c, u), cdOf0: u => cdOf0(K.c, u), slow: e => abatisSlow(K.c, e), pick: e => pick(K.c, e), canR, canD, archN, hurtStruct, hurtUnit, unitHit: (u, e) => unitHit(K.c, u, e), needBr, build: (k, x, y) => { const c = K.c, sl = { i: c.slots.length, x, y, b: null }; c.slots.push(sl); build(c, sl, k); return !!sl.b; }, dispatch: k => dispatch(K.c, k, true) };   /* 測試用 */
  K.late = () => { if (!K._late) return; K._late = 0; if (K.menu && K.menu.k === 'bugyo') bugyoMenu(); };
  function bugyoMenu() { const s = KS(), d = G.RPG.d(), w = Math.min(760, G.LW - 30), h = Math.min(420, G.LH - 24), x = (G.LW - w) / 2, y = (G.LH - h) / 2, tab = K.menu.tab | 0;
    ctx.fillStyle = 'rgba(8,6,8,.55)'; ctx.fillRect(0, 0, G.LW, G.LH); const UV = G.UIV2; if (UV) UV.begin(); try { bugyoBody(s, d, w, h, x, y, tab); } finally { if (UV) UV.end(); } if (K.menu && K.menu.pick) pickBr(x, y, w, h); }   /* r3.275.1：軍備改和紙（188 反色） */
  function needBr() { return UK.find(k => lvU(k) >= 3 && lvU(k) < 10 && !ubr()[k] && unlocked(k)); }
  /* r3.308.0：兵種 Lv3 選分支（兩張卡，只寫名字＋數值） */
  function pickBr(x, y, w, h) { const k = K.menu.pick, U = UNIT[k]; ctx.fillStyle = 'rgba(14,10,12,.94)'; G.rr(x, y, w, h, 10); ctx.fill(); btn(x, y, w, h, () => {});
    G.txt(U.n + '　分支', x + w / 2, y + 34, 16, '#e3c27a', 'center', G.FONT_S, 900);
    const cw = Math.min(220, (w - 60) / 2), ch = Math.min(170, h - 90); ['A', 'B'].forEach((br, i) => { const cx = x + w / 2 + (i ? 10 : -10 - cw), cy = y + 60, q = UBR[k][i];
      ctx.fillStyle = 'rgba(46,32,28,.96)'; G.rr(cx, cy, cw, ch, 10); ctx.fill(); ctx.strokeStyle = 'rgba(227,194,122,.8)'; ctx.lineWidth = 1.5; G.rr(cx + .5, cy + .5, cw - 1, ch - 1, 10); ctx.stroke();
      icon(U.ico, cx + cw / 2 - 28, cy + 14, 56, 56); G.txt(q[0], cx + cw / 2, cy + 92, 18, '#f3d98a', 'center', G.FONT_S, 900); G.txt(q[1][0], cx + cw / 2, cy + 122, 12, '#f3e8d2', 'center', G.FONT, 700);
      btn(cx, cy, cw, ch, () => { ubr()[k] = br; G.SAVE.markDirty(); G.UI.toast(U.n + '：' + q[0]); const nx = needBr(); if (nx) K.menu.pick = nx; else if (K.menu.kz) K.menu = null; else K.menu.pick = null; }); }); }
  function bugyoBody(s, d, w, h, x, y, tab) { panel(x, y, w, h); btn(0, 0, G.LW, G.LH, () => {}); if (!K.menu.pick && needBr()) K.menu.pick = needBr();
    G.txt('孫六　軍備', x + 16, y + 22, 16, '#e3c27a', 'left', G.FONT_S, 900); G.txt('軍功 ' + (s.gk || 0) + '　錢 ' + d.gold, x + 150, y + 22, 12, '#f3d98a', 'left', G.FONT, 800);
    button(x + w - 56, y + 8, 46, 26, '✕', () => { K.menu = null; });
    ['兵種', '防禦物', '家紋', '合戰商店', '本陣'].forEach((t, i) => button(x + 16 + i * 84, y + 42, 78, 28, t, () => { K.menu.tab = i; K.menu.pg = 0; }, i === tab));
    const top = y + 80;
    if (tab === 0 || tab === 1 || tab === 4) listTab(tab, x, y, w, h, top, s, d);
    else if (tab === 3) shopTab(x, y, w, h, top);
    else if (tab === 2) { G.txt('我方家紋（旗、陣幕、背旗都會用到）', x + 16, top + 4, 12, '#f3e8d2', 'left', G.FONT, 700);
      KAMON.forEach((n, i) => { const col = i % 4, row = Math.floor(i / 4), bx = x + 20 + col * ((w - 40) / 4), by = top + 20 + row * Math.min(110, (y + h - top - 24) / 2), on = s.kamon === i, im = kamonImg(i, BLUE);
        const rr = f => (G.UIV2 ? G.UIV2.rawRun(f) : f()); rr(() => { ctx.fillStyle = on ? 'rgba(201,162,78,.45)' : 'rgba(255,250,240,.9)'; G.rr(bx, by, 80, 80, 8); ctx.fill(); }); if (on) { ctx.strokeStyle = '#e3c27a'; ctx.lineWidth = 2; G.rr(bx, by, 80, 80, 8); ctx.stroke(); }
        if (im) rr(() => { if (on) { ctx.fillStyle = 'rgba(255,250,240,.95)'; ctx.beginPath(); ctx.arc(bx + 40, by + 40, 34, 0, 6.283); ctx.fill(); } ctx.drawImage(im, bx + 8, by + 8, 64, 64); });
        G.txt(n, bx + 40, by + 92, 11, on ? '#e3c27a' : '#cfc4b0', 'center', G.FONT, 800); btn(bx, by, 80, 100, () => { s.kamon = i; G.SAVE.markDirty(); }); }); }
  }
  /* r3.56.0：竹束也保護主角（身後受傷減半） */
  const hh0 = G.hurtHero; G.hurtHero = function (atk, srcX) { const c = K.c; if (c && !c.done && c.st) for (const b of c.st) if (b.k === 'bamboo' && b.hp > 0 && inZ(b, H.x, H.y, 90)) { atk *= bamK(b); break; }
    return hh0.call(this, atk, srcX); };
})();
