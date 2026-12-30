/* ==========================================================================
 * 檔案    : js/334_dojo_quest.js
 * 版本    : r3.867.0  (2026-12-30)　人物站位、名牌與對話修正；21 位居民換新圖（頭身比例修正，阿紺、平八的娘、阿鈴、阿春、權太、小太郎、小六改用自己的圖，小六加半身像）；神木大小；外傳隊友台詞；測試頁新增立體模型感開關（預設關）
 * 舊版    : r3.861.0  (2026-12-29)　新鏡頭用到全部地圖（第 2～12 章、探索、任務、副本、外傳、守護之龍、終章；城鎮用等比例縮小）；橋的前排欄杆會遮住人、不能站在欄杆上；地面斜線不再有鋸齒、地圖兩端不再有對稱花紋；59 張地圖改名
 * 舊版    : r3.860.0  (2026-12-29)　第 1 章新鏡頭（遠近自然縮放，走路、劇情、頭目戰同一套）；78 張地圖改好懂的名字，台詞、任務、天下爭霸據點一起改；章末由小雪帶你一起回神社、直接接後山封印檢查；披肩、古錢當場說
 * 舊版    : r3.851.0  (2026-12-26)　第七批任務 45 件、獵魔人亞瑟與塞拉（主線、支線、同行）、道場每件一條規則、終章夜晚、擊退任務補怪
 * 舊版    : r3.850.0  (2026-12-26)　道場師父親自傳授：入門與每次升段有對話、示範、當場練習；12 招與招式等級改看段位；熟練度提示修正；定時世界頭目關閉
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 說明    : 一、任務走既有任務系統（53_quest）：任務頁、指引箭頭、主線／支線分類照舊；委託人不在地圖上另生，改由道場裡的弟子／師範對話選單「委託」接（頭上金色「！」）。
 *           二、同行：D1 新八、D2 千鶴、D3 鬼塚、D5 千鶴、D6 鬼塚、D7 堅田、M2 玄齋——任務討伐步驟的地圖上會跟著主角打（不會受傷、不擋路）。
 *               D4 新八被圍在後山（站著發抖，不參戰）；M3 鐵藏用封務眾頭目圖，打到三成撤退。
 *           三、升段推薦（DJ.req）：初段←D1、D2；二段←D3、D4＋劍豪 1；三段←D5、D6＋劍豪 3；四段←D7、M1＋劍豪 5；五段←M2＋劍豪 7；
 *               免許皆傳←M3＋劍豪 8＋主線第 11 章結束。劍豪（第四批）完成前，「劍豪 N」暫以主角等級 30／45／60／75 代替。
 *           四、測試頁：道場任務全部完成／任務重置／解鎖到目前段位。
 * 存檔    : 沿用 save.qs[dj_d1…dj_m3]（任務系統）；不新增欄位
 * 依賴    : 332_dojo、333_dojo_map（DJ.CAST、對話選單）、53_quest、26_boss＋178_fumu2（fumu_tetsuzo）、87_story2（友軍繪製）
 * ========================================================================== */
'use strict';
(function () {
  const DJ = G.DOJO, Q = G.QST, SC = G.SC, H = G.H, B = G.BOSS; if (!DJ || !Q || !Q.add) return;
  const say = (who, text) => ({ who, text }), nar = t => say('', t), 蒼 = t => say('蒼真', t), act = fn => ({ do: fn });
  const st = () => DJ.st(), HH = () => G.HERO_H, DM = 'T_dojo';
  const N = { gensai: '玄齋', katada: '堅田', onizuka: '鬼塚', chizuru: '千鶴', shinpachi: '新八' };

  /* ---------- 任務表 ---------- */
  const K = (map, n, foes, o) => Object.assign({ t: 'kill', map, n, foes }, o || {});
  const END = (map, lines) => ({ t: 'goto', map, lines });
  /* r3.752.0：任務改五段（接任務→到現場→2～3 波＋名牌頭目→結尾→後日談）；台詞依 DOJO_QUEST_SCRIPT_v3。D4 換成「新八的第一把真刀」（同行，不再失蹤） */
  const ARR = (map, lines, play) => Object.assign({ t: 'goto', map, lines }, play ? { play } : {});
  /* 每件多一條規則（RL.bad＝犯了幾次）：任務重接就歸零 */
  const RL = {}; const rs = id => (RL[id] && RL[id].bad) || 0;
  /* 砂谷：谷口翻倒的推車（打完才收） */
  const ORE = 'a/p/objs/obj_ore_cart_tipped.webp', oreAt = () => RL.ore || (RL.ore = (SC.snap && SC.snap(H.x + 200, H.y - 60, 'open', 200)) || [H.x + 200, H.y - 60]);
  const ore = (q, nx) => { const L0 = q.steps[0].lines; RL.ore = null; if (!G.QSTAGE) return G.DLG.start(L0, nx); G.QSTAGE.scene({ q, done: nx, quiet: false }, S => { const p = oreAt(); S.prop(ORE, p[0], p[1], { wk: 1.05 }); S.say(L0, () => S.end()); }); };
  /* 師父的墓：先走到墓前，玄齋放下酒，再開口 */
  const grave = (q, nx) => { const L0 = q.steps[0].lines; if (!G.QSTAGE) return G.DLG.start(L0, nx); G.QSTAGE.scene({ q, done: nx, quiet: false }, S => { S.here('玄齋', '嶽山玄齋'); S.fade(() => { S.prop(OBJ('sword_grave'), 836, 470, { wk: 0.75 }); H.x = 740; H.y = 560; H.face = 1; S.cam(800, 500); if (bud) { bud.x = 900; bud.y = 540; bud.face = -1; } }, () => S.later(20, () => { S.prop(OBJ('sake_jar'), 884, 476, { wk: 0.3 }); S.fx('x2_core', 'fx_dust', { x: 884, y: 476, size: 50, by: 'w', tpf: 3, a: 0.6 }); S.later(20, () => S.say(L0, () => { S.cam(); S.end(); })); })); }); };
  /* 古都夜街：先跟著鐵藏的手下，找到小頭目；太近他會回頭，太遠會跟丟 */
  const tail = (q, nx) => { const L0 = q.steps[0].lines; if (!G.QSTAGE) return G.DLG.start(L0, nx); G.QSTAGE.scene({ q, done: nx, quiet: false }, S => { S.here('手下', '源太', '舊門生'); const P0 = [320, 690]; G.DLG.start(L0, () => { const n = S.pet('ashigun', P0[0], P0[1], 1, { face: 1 }), 手 = t => say('foe_man|手下', t); H.x = 150; H.y = 730; H.face = 1; let seen = 0, run = null; const go = () => { let far = 0; run = S.lead(n, [[560, 660, 50], [760, 750, 60], [980, 690, 50], [1220, 640]], { spd: 1.15, near: 2.1, far: 7.5, onNear: () => { n.face = H.x < n.x ? -1 : 1; if (!seen++) S.say([手('（邊走邊回頭）……誰？')]); else G.UI.toast('太近了，會被發現'); }, onFar: () => { far++; run.stop(); S.fade(() => { n.x = P0[0]; n.y = P0[1]; n.face = 1; n._far = 0; H.x = 150; H.y = 730; H.face = 1; }, () => S.say([蒼('……回剛才的巷口等。他還會再出來。')], go)); } }, () => { const b = S.pet('fuka_ashigaru', 1330, 650, 1.05, { face: -1 }); n.act = 'idle'; S.cam(1200, 640); S.later(30, () => S.say([手('源太大哥，那個老頭子還是不出門。'), say('源太', '那就再打一個。打到他出來。'), 蒼('不用等他了。')], () => { S.cam(); S.drop(n); S.drop(b); S.end(); })); }); }; G.UI.banner('跟著他', '保持一段距離'); go(); }); }); };
  /* r3.796.0：護送的一段路（356 convoy）；stay＝走到這段終點就停住，下一段從這裡接著走 */
  const MEDMEM = [{ u: 'n_t_human_clerk', name: '藥舖學徒', off: 0, dy: 6, lead: 1 }, { u: 'n_t_human_carrier', name: '挑藥箱的', off: 0.7, dy: -12 }];
  const LEG = (map, path, amb, text, stay) => ({ t: 'fn', map, text, djLeg: 1, run: (q, done) => { if (!G.QSTAGE) return done(); if (G.AMB) G.AMB.list.filter(n => n._medLeg).forEach(n => G.AMB.remove(n));
    G.QSTAGE.convoy({ map, path, members: MEDMEM, speed: 0.7, stay, title: '護送藥箱', sub: '炭里有人在等藥', barLabel: '藥箱安危', failTitle: '藥箱被打翻了', hitOrb: ['x2_core', 'fx_dust'], ambush: [amb],
      lines: { start: '走、走中間……', wait: '蒼真先生，別、別走太快……', low: '藥箱被撞到了！', end: stay ? '……還、還有一段。' : '……到了！炭里就在前面！' } }, L => { for (const n of L || []) n._medLeg = 1; done(); }); } });
  const QS = [
    { id: 'dj_d1', by: 'shinpachi', r: 0, buddy: 'shinpachi', title: '道場・回舟灘的小鬼', desc: '新八想去趕走回舟灘偷漁網的小鬼，可是一個人有點怕。',
      lines: [say('新八', '師兄！回舟灘那邊，有小鬼在偷漁夫的網！'), say('鬼塚', '小鬼？一拳就飛了吧。'), say('新八', '可、可是有很多隻……我一個人有點怕……'), say('堅田', '怕是對的。知道怕，才會看清楚。蒼真，你陪他去。')],
      steps: [ARR('W_R01_06', [say('漁夫', '又來了！昨晚整排網都被扯爛了，牠們連魚簍都偷！'), say('漁夫的妻子', '聽說是從礁石那邊爬上來的，一群一群的……'), say('新八', '（握緊木刀）……師兄，我、我會跟在你後面的！')]),
        K('W_R01_06', 7, ['kioni', 'midorioni'], { text: '和新八趕走小鬼' }),
        K('W_R01_06', 9, ['kioni', 'midorioni'], { text: '和新八趕走小鬼', elite: '大鬼丸', eliteSub: '偷網的小鬼頭', eliteT: 'akaoni', eliteR: 1.3 }),
        END('W_R01_06', [say('新八', '我打中了！師兄你看到了嗎！我真的打中了！'), say('漁夫', '謝啦，小劍士！網總算保住了。'), say('新八', '（臉紅）我、我是劍士……嘿嘿。'), say('漁夫的妻子', '拿去，今天剛撈的。帶回去給你們師父。')])],
      bark: [['來、來了！', '好大一隻！'], '師兄好厲害……不對，我也有打到！'],
      after: [say('新八', '我把魚交給師範了！師範說「嗯」。……就一個「嗯」！可是他有吃喔！')] },
    { id: 'dj_d2', by: 'chizuru', r: 0, buddy: 'chizuru', title: '道場・古道的山賊', desc: '杉影古道有山賊攔路搶貨。師範叫千鶴去處理，也要你跟。',
      lines: [say('千鶴', '杉影古道最近有山賊攔路搶商人的貨。師範叫我去處理。'), say('千鶴', '……你也來。'), say('鬼塚', '千鶴要人陪？太陽打西邊出來了！'), say('千鶴', '不是我需要幫忙。是師範說要他跟。')],
      steps: [ARR('W_R01_03', [nar('（古道邊停著一台貨車，商人一個人守在旁邊。）'), say('商人', '前、前面幾車全被搶了，就剩這一車……他們說明天還要再來收「過路錢」……'), say('千鶴', '幾個人？'), say('商人', '十幾個！還有一個扛大斧的頭頭！'), say('千鶴', '……好。不用跑了，在這裡等。')]),
        K('W_R01_03', 7, ['nobushi', 'bushi'], { text: '打退山賊' }),
        K('W_R01_03', 9, ['nobushi', 'yaribushi'], { text: '打退山賊', elite: '大斧的權三', eliteSub: '古道的山賊頭', eliteT: 'bandit_axe', eliteR: 1.25 }),
        END('W_R01_03', () => [...(rs('dj_d2') ? [say('千鶴', '……你剛才幫我擋了一下。'), say('千鶴', '謝了。'), say('千鶴', '下次不用。我自己來得及。')] : [say('千鶴', '你一次都沒有過來。'), say('千鶴', '……有一次，我以為你會。')]), say('商人', '兩位，貨找回來了！這、這點心意……'), say('千鶴', '交給道場就好。我們不收錢。')])],
      bark: [['左邊我的。', '斧頭很慢。看清楚就好。'], '……結束了。'],
      after: [say('千鶴', '商人把一整箱點心送來道場。鬼塚一個人吃了一半。……我沒吃。只吃了兩個。')] },
    { id: 'dj_d3', by: 'onizuka', r: 1, buddy: 'onizuka', title: '道場・雷原試刀', desc: '鬼塚想找真正的妖怪試他的長木刀。',
      lines: [say('鬼塚', '我想找真正的妖怪試試我的長木刀！聽說雷原那邊有很多雷獸！'), say('堅田', '用木刀打雷獸？'), say('鬼塚', '對啊！很帥吧！'), say('堅田', '……蒼真，你去看著他。別讓他把自己烤熟。')],
      steps: [ARR('W_R04_04', [say('獵戶', '喂！你們要過去？雷獸最近成群了，連牛都被電倒好幾頭。'), say('鬼塚', '太好了！數量多才夠試！'), say('獵戶', '……這小子是認真的嗎？')]),
        K('W_R04_04', 7, ['enemy_raiju'], { text: '和鬼塚打退雷獸群' }),
        K('W_R04_04', 9, ['enemy_raiju'], { text: '和鬼塚打退雷獸群', elite: '雷尾大獸', eliteSub: '雷原的群首', eliteT: 'muraiju', eliteR: 1.3 }),
        END('W_R04_04', [say('鬼塚', '（頭髮全豎起來）……木刀會導電，我現在才知道。'), 蒼('木刀會導電嗎？'), say('鬼塚', '會！我剛剛整隻手都麻了！'), say('獵戶', '哈哈哈！小子，下次記得帶乾的木頭。')])],
      bark: [['看我的長木刀——！', '哇，那隻毛都在發光！'], '打、打贏了！……手好麻。'],
      after: [say('鬼塚', '堅田師兄說我頭髮炸開的樣子像刺蝟。他笑了！堅田師兄笑了耶！')] },
    { id: 'dj_d4', by: 'shinpachi', r: 1, buddy: 'shinpachi', title: '道場・新八的第一把真刀', desc: '新八想打一把真刀，要去神社後山的谷裡挖山鐵砂。',
      lines: [say('新八', '師兄……我想要一把真刀。'), say('千鶴', '你連木刀都拿不穩。'), say('新八', '所、所以才要練啊！河岸町的鍛冶師說，只要我帶「山鐵砂」去，他就幫我打一把小的。'),
        say('堅田', '山鐵砂在神社後山的谷裡。那裡最近餓鬼很多。'), say('新八', '……師兄，你陪我去好不好？這次我不會躲在你後面！')],
      steps: [ARR('hub_mountain', [nar('（谷口翻倒著一台推車，礦砂撒了一地。）'), say('新八', '推車還在……挖砂的人都跑掉了。'), 蒼('谷裡有東西在動。'), say('新八', '（深呼吸）……我站前面。師兄，你在後面看著。')], ore),
        K('hub_mountain', 7, ['gaki', 'kodama'], { text: '和新八打退餓鬼' }),
        K('hub_mountain', 8, ['gaki', 'kurooni'], { text: '和新八打退餓鬼' }),
        K('hub_mountain', 7, ['gaki', 'kodama'], { text: '和新八打退餓鬼', elite: '谷底的大餓鬼', eliteSub: '守砂的餓鬼', eliteT: 'gaki', eliteR: 1.5 }),
        END('hub_mountain', () => [nar('（新八捧著一袋鐵砂。）'), say('新八', '師兄，剛才那隻撲過來的時候，我沒有閉眼睛。'), 蒼('我看到了。'), say('新八', '……嘿嘿。'), say('新八', '鍛冶師說，真刀很重。我現在覺得，拿得動了。')].concat(rs('dj_d4') ? [] : [say('新八', '我一次都沒有回頭。因為你在後面。')]))],
      bark: [['我、我站前面！', '還有！谷底還有！', '好、好可怕……可是我不退！'], '我……我守住了！'],
      after: [say('新八', '鍛冶師打好的不是刀，是一把小小的脇差。他說：「先學會守，再學會砍。」……我每天都有擦它喔。')] },
    { id: 'dj_d5', by: 'chizuru', r: 2, buddy: 'chizuru', title: '道場・狐路修行', desc: '千鶴想出去修行幾天，堅田說一個人不行。',
      lines: [say('千鶴', '我想出去修行幾天。'), say('堅田', '一個人不行。'), say('千鶴', '……我知道。所以——你有空嗎？'), say('鬼塚', '千鶴又找蒼真！你們是不是——'), say('千鶴', '（木刀指著鬼塚的鼻子）說完它。')],
      steps: [ARR('W_R03_01', [say('千鶴', '這條路，狐火會一直跟著人走。走不出去的，就變成牠們的一部分。'), say('千鶴', '我小時候，爸爸帶我走過一次。他說：「怕的時候，就數自己的呼吸。」')]),
        K('W_R03_01', 7, ['kitsunebi', 'yokyubi'], { text: '修行：第一波' }), K('W_R03_01', 8, ['yokyubi', 'kitsunebi_ao'], { text: '修行：第二波' }),
        K('W_R03_01', 8, ['yokyubi', 'kitsunebi'], { text: '修行：第三波', elite: '迷路的妖狐', eliteSub: '狐路的主人', eliteT: 'yokyubi', eliteR: 1.45 }),
        END('W_R03_01', [nar('（千鶴坐在石頭上休息。）'), say('千鶴', '我小時候，家裡的道場被人踢館。爸爸輸了，道場就關了。'), say('千鶴', '那天之後，爸爸再也沒拿過刀。'), say('千鶴', '所以我想變強。強到誰來都不會輸。'), say('千鶴', '……說這些幹嘛。走吧，回去了。')])],
      bark: [['一。', '二。……還很穩。', '三。這隻是頭。'], '……呼吸還在。'],
      after: [say('千鶴', '……那天的事，不准跟鬼塚說。'), say('千鶴', '（小聲）謝謝你聽。')] },
    { id: 'dj_d6', by: 'onizuka', r: 2, buddy: 'onizuka', title: '道場・橋頭的踢館浪人', desc: '一群浪人在河岸町橋頭說玄武館的人都是膽小鬼。',
      lines: [say('鬼塚', '有一群浪人在河岸町橋頭，說玄武館的人都是膽小鬼！我忍不住了！'), say('堅田', '不准在城裡鬧事。'), say('鬼塚', '可是——'), say('堅田', '……去把他們「請」走就好。蒼真，別讓他拆了橋。'), say('千鶴', '（低聲）……踢館。')],
      steps: [ARR('T_kawagishi', [say('浪人', '喲，玄武館的？那個老頭子是不是嚇得不敢出門了？'), say('鬼塚', '你再說一次！'), say('浪人頭', '說幾次都一樣。打贏我們，再來講道理。')]),
        K('T_kawagishi', 7, ['nobushi', 'bushi'], { text: '把踢館浪人請走', at: 'center' }),
        K('T_kawagishi', 9, ['bushi', 'yaribushi'], { text: '把踢館浪人請走', at: 'center', elite: '踢館的黑田', eliteSub: '橋頭的浪人頭', eliteT: 'bandit_leader', eliteR: 1.2 }),
        END('T_kawagishi', [say('浪人頭', '你們……不是說只會揮木刀嗎……'), say('鬼塚', '木刀也很痛喔。'), say('路人', '好耶——！'), say('鬼塚', '（被拍手拍到不好意思）……蒼真，我們是不是太出風頭了？'), 蒼('堅田會念。')])],
      bark: [['這是你們自己說的！', '就是你！'], '哼！玄武館才不是膽小鬼！'],
      after: [say('鬼塚', '堅田師兄念了我一個時辰。……可是念完，他說「打得不錯」。只有一句！我記住了！')] },
    { id: 'dj_d7', by: 'katada', r: 3, buddy: 'katada', title: '道場・送藥到炭里', desc: '藥舖要送一批藥到炭里，路上有鬼族的散兵。',
      lines: [say('堅田', '藥舖要送一批藥到炭里。路上最近有鬼族的散兵。'), say('堅田', '我跟你一起去。'), say('鬼塚', '堅田師兄親自出門？'), say('堅田', '炭里有人在等藥。等不起。')],
      steps: [ARR('W_R05_07', [say('藥舖學徒', '堅田先生……前面的路上，有好多鬼……'), say('堅田', '箱子抱好。我們走中間，你走我們後面。'), say('堅田', '蒼真，我守左，你守右。別追太遠。')]),
        /* r3.796.0：三波改成三段護送——學徒和挑藥箱的照路走，每段路上遇一次遊兵（356 convoy；步驟數不變，舊存檔不受影響） */
        LEG('W_R05_07', ['west_arrival', [600, 645]], { at: 0.4, foes: ['kurooni', 'shirooni'], n: 5, title: '鬼族遊兵', sub: '別讓牠們碰到藥箱' }, '護送：打退鬼族遊兵・第一波', 1),
        LEG('W_R05_07', [[600, 645], [1000, 641]], { at: 0.35, foes: ['kurooni', 'kanakuma'], n: 5, side: 'front', title: '前面又來了', sub: '堅田守左，你守右' }, '護送：打退鬼族遊兵・第二波', 1),
        LEG('W_R05_07', [[1000, 641], 'east_arrival'], { at: 0.3, foes: ['kurooni', 'shirooni'], n: 5, elite: 1, title: '燒炭的鬼頭', sub: '鬼族的遊兵頭' }, '護送：打退鬼族遊兵・第三波', 0),
        END('W_R05_07', [nar('（炭里的老婆婆接過藥。）'), say('老婆婆', '孫子的燒，總算能退了……'), say('堅田', '我年輕的時候，也像鬼塚一樣衝。是師範把我打醒的。'), say('堅田', '現在換我看著他們。……這比自己打還累。'), say('堅田', '可是，看到這種臉，就覺得值得。')])],
      bark: [['守住，別追。', '右邊！', '這隻我來壓，你砍。'], '……好。'],
      after: [say('堅田', '炭里送了一袋炭來。說是謝禮。……今年冬天，道場不會冷了。')] },
    { id: 'dj_m1', by: 'gensai', r: 3, title: '師範・古都夜街', desc: '古都夜街有人在找玄武館的人麻煩。',
      lines: [say('玄齋', '古都的夜街，有人在找穿玄武館衣服的人麻煩。'), say('玄齋', '動手的，是一個叫鐵藏的人的手下。'), 蒼('鐵藏？道摩的家臣？'), say('玄齋', '……你認識？'), say('玄齋', '去把人清掉。不要殺。')],
      steps: [ARR('Q_kyoto_night', [nar('（巷子裡，一名穿玄武館衣服的人靠在牆邊。）'), say('舊門生', '師兄……你是玄武館的？快走……他們專找我們這身衣服……'), say('舊門生', '他們說，鐵藏大人要讓玄齋知道，躲在道場裡也沒用。')], tail),
        K('Q_kyoto_night', 7, ['ashigun', 'bushi'], { text: '清掉鐵藏的手下' }), K('Q_kyoto_night', 8, ['ashigun', 'yaribushi'], { text: '清掉鐵藏的手下' }),
        K('Q_kyoto_night', 7, ['ashigun', 'bushi'], { text: '清掉鐵藏的手下', elite: '小頭目源太', eliteSub: '鐵藏的手下', eliteT: 'fuka_ashigaru', eliteR: 1.2 }),
        END('Q_kyoto_night', [say('手下', '鐵藏大人說……玄武館的老頭子，欠他一筆帳……'), say('舊門生', '師兄，替我跟師範說……我沒丟玄武館的臉。')])],
      bark: [['', '', ''], ''], bossLine: '鐵藏大人……會親自來的……',
      after: [say('玄齋', '……他還穿著那件衣服啊。'), say('玄齋', '（轉過身）去吧。今天不練了。')] },
    { id: 'dj_m2', by: 'gensai', r: 4, buddy: 'gensai', title: '師範・老朋友的墓', desc: '陪師範走一趟街道，去看一個老朋友。',
      lines: [say('玄齋', '陪我走一趟街道。我要去看一個老朋友。'), say('堅田', '師範，這次讓我——'), say('玄齋', '蒼真去。你看家。')],
      steps: [ARR('Q_road_fuji', [nar('（街道旁一座小墓，玄齋放下一壺酒。）'), say('玄齋', '我跟鐵藏，以前是同一個道場的師兄弟。這裡埋的，是我們的師父。'),
          say('玄齋', '師父說：刀是用來讓人活下去的。鐵藏說：活下去的只有強的人。'), say('玄齋', '我們吵了一整晚，第二天他就走了。'), nar('（四周的地面冒出黑氣。）')], grave),
        K('Q_road_fuji', 7, ['yomigun'], { text: '和師範擋下黃泉兵' }), K('Q_road_fuji', 8, ['yomigun'], { text: '和師範擋下黃泉兵' }),
        K('Q_road_fuji', 7, ['yomigun'], { text: '和師範擋下黃泉兵', elite: '黃泉的墓守', eliteSub: '被引來的墓守', eliteT: 'yomigun', eliteR: 1.5 }),
        END('Q_road_fuji', () => [say('玄齋', '（收刀）……他知道我每年今天會來。'), say('玄齋', '黃泉兵不會自己找到這裡。是有人放的。'), say('玄齋', '蒼真。如果有一天，我必須跟他拔刀——'), say('玄齋', '……算了。回去吧。')].concat(rs('dj_m2') ? [] : [say('玄齋', '（用袖子擦了擦墓碑）師父，這是我的徒弟。……還可以吧。')]))],
      bark: [['站到我旁邊。', '……有人在引這些東西過來。', '動墓的人，不可原諒。'], '……睡吧。'],
      after: [say('玄齋', '那壺酒，是師父生前最喜歡的。……鐵藏也知道。')] },
    { id: 'dj_m3', by: 'gensai', r: 5, title: '師範・鐵藏的戰帖', desc: '鐵藏約師範在雪見舊神社見面。師範不去，派你去。',
      lines: [say('堅田', '師範，門口有人送來這個。'), say('玄齋', '（看完）鐵藏約我在雪見舊神社見面。'), say('玄齋', '我不去。'), say('堅田', '師範！'),
        say('玄齋', '我去了，就會拔刀。蒼真，你替我去。告訴他：玄武館不接他的帖。')],
      steps: [ARR('T_yukimi', [nar('（石階上插著一把刀，刀上綁著一張紙：「玄齋，上來。」）'), say('手下', '喂！不是那個老頭子？'), say('手下', '鐵藏大人在上面。想過去，先過我們。')]),
        K('T_yukimi', 7, ['ashigun', 'yaribushi'], { text: '擊退鐵藏的手下' }), K('T_yukimi', 8, ['ashigun', 'bushi'], { text: '擊退鐵藏的手下' }),
        { t: 'fn', map: 'T_yukimi', text: '對付鐵藏', run: (q, done) => tetsu(done) },
        END('T_yukimi', [say('鐵藏', '玄齋那傢伙，連自己來都不敢？'), 蒼('他說不接你的帖。'), say('鐵藏', '（大笑）還是一樣。好，那就換我去找他。'), say('鐵藏', '小子，你的刀……是玄齋教的？'), say('鐵藏', '……難怪。跟他一樣，只會守。'), nar('（鐵藏轉身離開。）')])],
      bark: [['', ''], ''],
      after: [say('玄齋', '他說我只會守？……他說得對。'), say('玄齋', '（看著自己的手）所以，我一直贏不了他。')] }];
  const BY = {}; for (const d of QS) BY[d.id] = d;

  const rk = () => st().r;
  for (const d of QS) Q.add({ id: d.id, title: d.title, desc: d.desc, need: () => st().on && rk() >= d.r,
    giver: { map: DM, name: N[d.by], u: 'n_dj_' + d.by, need: () => false, lines: d.lines },   /* need:false＝任務系統不另生委託人，由道場對話選單接 */
    steps: d.steps, reward: { gold: 1, exp: 1, mat: { jade: d.id[3] === 'm' ? 3 : 2 } } });

  /* ---------- 道場對話選單（333 呼叫） ---------- */
  const avail = by => QS.filter(d => d.by === by && Q.avail(Q.by[d.id]));
  DJ.qOpts = function (k) { return avail(k).map(d => ({ label: '委託：' + d.title.replace(/^(道場|師範)・/, ''),
    then: [act(() => G.STORY.later(1, () => G.DLG.start(d.lines.concat([{ choice: [{ label: '接下', then: [act(() => { Q.start(d.id); G.UI.toast('接下任務：' + d.title); try { Q.build(); } catch (x) {} if (d.buddy && DJ.uncast) DJ.uncast(d.buddy); })] }, { label: '晚點再說', then: [] }] }]))))] })); };
  DJ.qMark = k => avail(k).length > 0;

  /* r3.752.0：同行弟子任務進行中不在道場；後日談（完成後第一次跟委託人說話播一次） */
  DJ.away = k => QS.some(d => d.buddy === k && Q.active(d.id));
  DJ.after = k => { const x9 = G.KENGO && G.KENGO.after1 && G.KENGO.after1(k); if (x9) return x9; const qs = G.SAVE.data.qs || {}; for (const d of QS) { const o = qs[d.id]; if (d.by === k && d.after && o && o.done && !o.af) { o.af = 1; G.SAVE.markDirty(); return d.after.slice(); } } return null; };

  /* ---------- 升段推薦 ---------- */
  const REQ = [null, { q: ['dj_d1', 'dj_d2'], k: 0 }, { q: ['dj_d3', 'dj_d4'], k: 1, lv: 30 }, { q: ['dj_d5', 'dj_d6'], k: 3, lv: 45 }, { q: ['dj_d7', 'dj_m1'], k: 5, lv: 60 }, { q: ['dj_m2'], k: 7, lv: 75 }, { q: ['dj_m3'], k: 8, ch: 11 }];
  const KG8 = /^(hayashizaki|bokuden|ittosai|togo|sekishusai|kojiro|musashi|nobutsuna)$/;
  const kgN = () => Object.keys(st().kw || {}).filter(id => KG8.test(id)).length;
  DJ.req = function (r) { const R = REQ[r + 1]; if (!R) return [false, '']; const miss = [];
    /* r3.743.0：講給玩家聽的話用堅田的口氣（不出現章節、等級、計數這類系統字眼） */
    const qs = R.q.filter(id => !Q.isDone(id)).map(id => '「' + BY[id].title.replace(/^(道場|師範)・/, '') + '」');
    const lv = G.RPG.d().lv || 1, kn = kgN(), CN = ['', '一', '兩', '三', '四', '五', '六', '七', '八'];
    if (qs.length) miss.push('先把' + qs.join('、') + (qs.length > 1 ? '這幾件事' : '那件事') + '辦妥');
    if (R.k && kn < R.k && !(R.lv && lv >= R.lv)) miss.push('外頭那些成名的劍豪，你還得再去會會' + CN[Math.min(8, R.k - kn)] + '位' + (R.lv ? '——不然就再多磨一陣子刀' : ''));
    if (R.ch) { const done = G.HUB && G.HUB.done ? G.HUB.done(R.ch) : ((G.HUB && G.HUB.cur && G.HUB.cur()) || 1) > R.ch; if (!done) miss.push('眼前這場大亂沒平定之前，師範不會點頭'); }
    return [!miss.length, miss.length ? miss.join('；') + '。' : '']; };

  /* ---------- 同行者（討伐步驟中跟著打） ---------- */
  const RAT = { gensai: 0.975, katada: 1, chizuru: 0.9375, shinpachi: 0.8125, onizuka: 1.1 };
  let bud = null, kid = null;
  const curDef = () => { for (const d of QS) if (Q.active(d.id)) { const s = Q.cur(d.id); if (s && s.map === SC.id) return [d, s]; } return null; };
  function mk(k, x, y, still) { const o = { ally: 1, djB: 1, name: N[k] === '玄齋' ? '嶽山玄齋' : N[k], hk: RAT[k] * (G.HVK || 1), nat: 1, x, y, face: 1, st: 'idle', t0: G.t, alpha: 0, cd: 60, still, k, sid: SC.id };
    Promise.resolve(G.ANIM.load('n_dj_' + k)).then(u => { if (!u || !u.act || !u.act.idle) return; o.u = u; const L = u.act.idle.f.map(f => f[5]).sort((p, q) => p - q); o.vh = u.refH || L[L.length >> 1] || 200;   /* r3.732.0：跟道場內 NPC／切磋同一身高基準 */
      o.clip = still ? (u.act.guard || u.act.idle) : u.act.idle; }, () => 0); G.NPC.push(o); return o; }
  const alive = e => e && !e.ally && e.st !== 'dead' && e.hp > 0 && G.E.includes(e);
  function near(o) { let b = null, bd = 1e9; for (const e of G.E) { if (!alive(e) || e._dj) continue; const d = Math.hypot(e.x - o.x, (e.y - o.y) * 1.4); if (d < bd) { bd = d; b = e; } } return b; }
  function budStep(o) { if (!G.NPC.includes(o)) G.NPC.push(o); o.alpha = Math.min(1, o.alpha + 0.06); const u = o.u; if (!u) return; if (o.still) { o.face = H.x > o.x ? 1 : -1; return; }
    if (o.st === 'atk') { const ms = (G.t - o.t0) * 16.7, dur = G.ANIM.dur(o.clip) || 700;
      if (!o.hit && ms >= dur * 0.45) { o.hit = 1; const e = o.tg; if (alive(e) && Math.hypot(e.x - o.x, (e.y - o.y) * 1.4) < HH() * 2.2) { G.damageOni(e, o.k === 'gensai' ? 1.1 : 0.6, false); if (G.VX && G.VX.impact) G.VX.impact({ x: e.x, y: e.y, z: 0.6 }); } }
      if (ms >= dur) { o.st = 'idle'; o.clip = u.act.idle; o.t0 = G.t; o.cd = 40 + Math.random() * 40; } return; }
    o.cd--; const e = near(o); let tx, ty, reach = false;
    if (e) { const sd = o.x < e.x ? -1 : 1; tx = e.x + sd * HH() * 1.1; ty = e.y + 6; o.face = e.x > o.x ? 1 : -1; reach = Math.hypot(e.x - o.x, (e.y - o.y) * 1.4) < HH() * 1.5; }
    else { tx = H.x - (H.face || 1) * HH() * 1.2; ty = H.y + 14; }
    const dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy);
    if (reach && o.cd <= 0) { o.st = 'atk'; o.hit = 0; o.tg = e; const A = ['atk1', 'atk2', 'atk3'].filter(a => u.act[a]); o.clip = u.act[A[Math.floor(Math.random() * A.length)]]; o.t0 = G.t; return; }
    if (d > (e ? 8 : 40)) { const s = Math.min(d, e ? 3 : 2.8), nx = o.x + dx / d * s, ny = o.y + dy / d * s; if (!SC.walkable || SC.walkable(nx, ny)) { o.x = nx; o.y = ny; } else o.x = nx; if (!e) o.face = dx > 0 ? 1 : -1;
      if (o.clip !== u.act.walk) { o.clip = u.act.walk || u.act.idle; o.t0 = G.t; } }
    else if (o.clip !== u.act.idle) { o.clip = u.act.idle; o.t0 = G.t; } }
  function drop(o) { if (o) G.NPC = G.NPC.filter(n => n !== o); return null; }
  (function hk() { if (!G.STORY || !G.STORY.step) return setTimeout(hk, 80); const s0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { s0();
    const c = curDef(), d = c && c[0], s = c && c[1], fight = s && (s.t === 'kill' || s.t === 'fn' || s.t === 'goto');
    const want = (fight && d.buddy) || (DJ.bdBuddy && DJ.bdBuddy()) || null, wk = fight && d.kid;   /* 335 稽古掛札的同行討伐也用這裡 */
    if (bud && (!want || bud.k !== want || bud.sid !== SC.id)) bud = drop(bud);
    if (kid && (!wk || kid.sid !== SC.id)) kid = drop(kid);
    if (want && !bud) bud = mk(want, H.x - (H.face || 1) * HH() * 1.2, H.y + 12);
    if (wk && !kid) { const p = SC.def.nodes && SC.def.nodes.center || [H.x + 200, H.y]; kid = mk('shinpachi', p[0], p[1] + 20, 1); }
    if (G.mode !== 'play' || G.DLG.active()) return; if (bud) budStep(bud); if (kid) budStep(kid); barkStep(d, s); ruleStep(d, s); mig(); }; })();
  /* ---------- 每件任務的規則（討伐步驟進行中每格跑） ---------- */
  const up = e => e && e.st !== 'dead' && e.hp > 0 && !(e.delay > 0), mine = d => G.E.filter(e => e.qid === d.id && up(e)), K9 = y => HH() * SC.depth(y), OBJ = n => 'a/p/objs/obj_' + n + '.webp';
  const say9 = (L, cb) => { if (!G.DLG.active()) G.DLG.start(L, cb); }, qfx = (u, c, o) => { if (G.QSTAGE) G.QSTAGE.play(u, c, o); }, warn1 = (r, i, L) => { r.said = r.said || {}; if (r.said[i]) return 0; r.said[i] = 1; say9(L); return 1; };
  let RP = [], rNote = null;   /* 擺出來的東西、畫面上的一行提示 */
  const rProp = (src, x, y, o) => { const k = 'zs_' + src.replace(/\W/g, '_'); G.ASSET.img(k, src).catch(() => {}); const n = Object.assign({ qsimg: k, x, y, base: 1, face: 1, name: '', deco: 1, hold: true, keep: 1, _evc: 1, _qsKeep: 1 }, o || {}); G.NPC.push(n); RP.push(n); return n; };
  const RULE = {
    /* 保住漁網；大鬼丸的最後一下留給新八 */
    dj_d1: { on(r) { r.net = rProp(OBJ('net_tangle'), 640, 560, { wk: 1.2 }); r.hp = 100; }, tick(r, d, s) { const [x, y] = [r.net.x, r.net.y]; let n = 0; for (const e of mine(d)) { if (Math.hypot(e.x - x, (e.y - y) * 1.4) < K9(y) * 1.1) n++; else if (!e._net && (G.t + (e.x | 0)) % 240 === 0 && Math.hypot(e.x - H.x, e.y - H.y) > 160) e._net = 200; if (e._net > 0) { e._net--; const dx = x - e.x, dy = y - e.y, D = Math.hypot(dx, dy); if (D > 30 && (e.st === 'walk' || e.st === 'idle')) { const nx = e.x + dx / D * 1.3, ny = e.y + dy / D * 1.0; if (SC.walkable(nx, ny)) { e.x = nx; e.y = ny; } } } }
        if (n) { r.hp = Math.max(0, r.hp - n * 0.12); r.net.jit = Math.sin(G.t) * 2; warn1(r, 0, [say('漁夫', '網！別讓牠們碰到網！')]); if (r.hp <= 0) { r.hp = 60; r.bad++; G.UI.toast('網被扯破了一角，漁夫趕緊補上'); } } else r.net.jit = 0; rNote = '漁網　' + Math.ceil(r.hp) + '%';
        const b = s.elite && mine(d).find(e => e.elite === s.elite); if (!b || r.fin) return; b.spare = 1; if (b.hp > b.hpMax * 0.12) return; r.fin = 1; b.stun = 9999; b._net = 0; for (const e of mine(d)) if (e !== b) { e.hp = 0; e.st = 'dead'; e.t = 0; try { G.RPG.onKill(e); } catch (x9) {} }
        say9([蒼('新八。最後一下，你來。'), say('新八', '我、我嗎？……（閉上眼睛，又趕快張開）喝啊！')], () => { const o = bud, hit = () => { b.spare = 0; b.stun = 0; b.hp = 1; G.damageOni(b, 50, true); if (up(b)) { b.hp = 0; b.st = 'dead'; b.t = 0; try { G.RPG.onKill(b); } catch (x9) {} } }; if (!o || !o.u) return hit(); let t = 0; const st9 = () => { if (!up(b)) return; if (++t > 160 || Math.hypot(o.x - b.x, o.y - b.y) < HH() * 1.2) { o.face = b.x > o.x ? 1 : -1; o.st = 'atk'; o.hit = 1; o.clip = o.u.act.atk3 || o.u.act.atk1; o.t0 = G.t; return G.STORY.later(14, hit); } const dx = b.x - o.x, dy = b.y - o.y, D = Math.hypot(dx, dy) || 1; o.x += dx / D * 3; o.y += dy / D * 2; G.STORY.later(1, st9); }; G.STORY.later(2, st9); }); } },
    /* 千鶴守左邊，你守右邊 */
    dj_d2: { on(r) { r.x = 836; rProp(OBJ('survey_stake'), 836, 560, { wk: 0.36 }); rProp(OBJ('survey_stake'), 836, 780, { wk: 0.36 }); if (H.x < 900) H.x = 980; }, tick(r) { rNote = '你守右邊'; if (bud && bud.x > 800) bud.x = Math.max(700, bud.x - 4); if (r.cd > 0) { r.cd--; return; } if (H.x < r.x - 40) { r.t = (r.t || 0) + 1; if (r.t < 40) return; r.t = 0; r.cd = 240; r.bad++; if (r.bad === 1) say9([say('千鶴', '那邊是我的。')]); else if (r.bad === 2) say9([say('千鶴', '……左邊。你拿筷子的反邊。')]); else say2(bud, '……左邊。'); } else r.t = 0; } },
    /* 站在水窪裡打雷獸，整灘水一起麻 */
    dj_d3: { on(r) { r.W = [[560, 650], [1040, 690]]; r.W.forEach(([x, y]) => rProp('a/p/objs/tide_puddle.webp', x, y + 30, { aw: 390, ah: 112, a: 0.9 })); r.cd = 0; }, tick(r, d) { rNote = '把雷獸引到水窪裡'; const inW = (o, w) => Math.abs(o.x - w[0]) < 160 && Math.abs(o.y - w[1]) < 42; if (r.cd > 0) { r.cd--; return; }
        for (const w of r.W) { const L = mine(d).filter(e => inW(e, w)), hb = bud && inW(bud, w), hh = inW(H, w); if (G.t % 40 === 0) qfx('b_kappa', 'kappataisho_tide_wave', { x: w[0] + (Math.random() - 0.5) * 220, y: w[1] + 10, size: K9(w[1]) * 0.9, by: 'w', anc: 'b', tpf: 6, a: 0.4 }); if (!L.length || !(hb || hh) || !L.some(e => e.flash > 0 || e.st === 'hurt')) continue; r.cd = 260; r.n = (r.n || 0) + 1;
          const zap = () => { for (let i = 0; i < 6; i++) G.STORY.later(i * 5, () => qfx('b_gd_eqfx', 'fx_thunder_hit', { x: w[0] + (Math.random() - 0.5) * 280, y: w[1] + (Math.random() - 0.5) * 50, size: K9(w[1]) * 1.4, by: 'w', tpf: 2, add: 1 })); SC.shake = 6; for (const e of L) { e.stun = Math.max(e.stun || 0, 150); G.damageOni(e, 3, true); } if (hb && bud) { bud.st = 'idle'; bud.cd = 150; bud.clip = bud.u && (bud.u.act.hurt || bud.u.act.idle) || bud.clip; } if (inW(H, w) && G.hurtHero) G.hurtHero(Math.round(H.hpMax * 0.06), H.x); };
          if (r.n === 1) say9([say('鬼塚', '我站在水裡打，會怎樣？'), nar('（啪滋——）'), { do: zap }, say('獵戶', '他自己也倒了！')]); else zap(); return; } } },
    /* 新八站前面，你護住他的背後 */
    dj_d4: { on(r) { if (RL.ore) rProp(ORE, RL.ore[0], RL.ore[1], { wk: 1.05 }); say9([say('新八', '師兄，後、後面交給你了！')]); r.cd = 0; }, tick(r, d) { rNote = '護住新八的背後'; if (!bud || !bud.u) return; if (r.cd > 0) { r.cd--; return; } const k = K9(bud.y), b = mine(d).find(e => (e.x - bud.x) * (bud.face || 1) < -10 && Math.hypot(e.x - bud.x, (e.y - bud.y) * 1.4) < k * 1.3); if (!b) { r.t = 0; return; } r.t = (r.t || 0) + 1; if (r.t < 130) return; r.t = 0; r.cd = 300; r.bad++; qfx('x2_core', 'fx_hit_blunt', { x: bud.x, y: bud.y - k * 0.5, size: k * 0.8, by: 'h', tpf: 2 }); if (r.bad === 1) say9([say('新八', '哇！……我沒有回頭！')]); else say2(bud, '哇！'); } },
    /* 三群狐火，只有一群是真的 */
    dj_d5: { on(r) { r.set = 0; }, tick(r, d) { const L = mine(d); if (!r.set) { if (L.length < 4 || G.E.some(e => e.qid === d.id && e.delay > 0)) return; r.set = 1; r.real = Math.random() * 3 | 0; const C = [[-300, 10], [0, -70], [300, 10]]; L.forEach((e, i) => { e._g = e.elite ? r.real : i % 3; const c = C[e._g], p = SC.snap(H.x + c[0] + (i % 2) * 46, H.y + c[1] + (i % 4) * 14, 'walk', 260); if (p) { e.x = p[0]; e.y = p[1]; } e.hp0 = e.hp; });
          G.STORY.later(16, () => say9([say('千鶴', '一、二、三……' + ['左邊', '後面', '右邊'][r.real] + '那群，沒有跟著我的呼吸動。那是真的。')])); return; }
        rNote = '只有一群是真的'; const br = Math.sin(G.t * 0.05); for (const e of L) { if (e._g === undefined) continue; if (e._g === r.real) continue; e.alpha = 0.72 + br * 0.24; e.atk = 1; if (e.hp < e.hp0) { qfx('fx_foeorb', 'fox', { x: e.x, y: e.y - 30, size: K9(e.y) * 1.2, tpf: 3, add: 1 }); e.hp = 0; e.st = 'dead'; e.t = 90; try { G.RPG.onKill(e); } catch (x9) {} r.bad++; if (G.hurtHero) G.hurtHero(Math.round(H.hpMax * 0.03), e.x); warn1(r, 0, [say('千鶴', '不是那群。你沒在聽。')]); } }
        if (!L.some(e => e._g === r.real || e._g === undefined)) for (const e of L) { qfx('x2_core', 'fx_smoke', { x: e.x, y: e.y - 20, size: K9(e.y), by: 'w', tpf: 3, a: 0.7 }); e.hp = 0; e.st = 'dead'; e.t = 90; try { G.RPG.onKill(e); } catch (x9) {} } } },
    /* 別把人打下橋；最後跟黑田一對一 */
    dj_d6: { on(r, d, s) { r.cd = 0; }, tick(r, d, s) { const L = mine(d); rNote = s.elite && r.duel ? null : '別把人打下橋'; if (r.cd > 0) r.cd--; for (const e of L) { if (r.cd > 0 || !(e.st === 'hurt' || e.kb || e.flash > 0)) continue; const k = K9(e.y), dir = Math.sign(e.x - H.x) || 1; if (SC.walkable(e.x + dir * k * 0.55, e.y) && SC.walkable(e.x, e.y + k * 0.4) && SC.walkable(e.x, e.y - k * 0.4)) continue; r.cd = 260; r.bad++; e.kb = 0; e.stun = Math.max(e.stun || 0, 50); const p = SC.snap(e.x - dir * k * 1.1, e.y, 'walk', 120); if (p) { e.x = p[0]; e.y = p[1]; } if (bud) { bud.x = e.x - dir * 20; bud.y = e.y + 6; bud.face = dir; } if (r.bad === 1) say9([say('鬼塚', '（抓住他的衣領）喂！堅田師兄說，不可以把人弄濕！')]); else say2(bud, '喂！會掉下去！'); break; }
        const b = s.elite && L.find(e => e.elite === s.elite); if (b && !r.duel && L.length > 1) { r.duel = 1; G.STORY.later(20, () => say9([say('浪人頭', '你們都退開。我跟他打。'), say('鬼塚', '……蒼真，不准輸喔。')], () => { for (const e of mine(d)) if (e !== b) { qfx('x2_core', 'fx_smoke', { x: e.x, y: e.y - 20, size: K9(e.y), by: 'w', tpf: 3, a: 0.7 }); e.hp = 0; e.st = 'dead'; e.t = 90; try { G.RPG.onKill(e); } catch (x9) {} } if (bud) bud.cd = 9e4; })); } } },
    /* 守住墓碑 */
    dj_m2: { on(r) { r.g = rProp(OBJ('sword_grave'), 836, 470, { wk: 0.75 }); rProp(OBJ('sake_jar'), 884, 476, { wk: 0.3 }); r.cd = 0; say9([say('玄齋', '酒可以灑。石頭，不能倒。')]); }, tick(r, d) { rNote = '別讓牠們碰到墓碑'; const { x, y } = r.g; if (r.cd > 0) { r.cd--; r.g.jit = r.cd > 240 ? Math.sin(G.t) * 2 : 0; }
        for (const e of mine(d)) { if (!e._gv && (G.t + (e.x | 0)) % 260 === 0) e._gv = 220; if (e._gv > 0) { e._gv--; const dx = x - e.x, dy = y + 20 - e.y, D = Math.hypot(dx, dy); if (D > 24 && (e.st === 'walk' || e.st === 'idle')) { const nx = e.x + dx / D * 1.2, ny = e.y + dy / D; if (SC.walkable(nx, ny)) { e.x = nx; e.y = ny; } } }
          if (r.cd <= 0 && Math.hypot(e.x - x, (e.y - y) * 1.4) < K9(y) * 0.75) { r.cd = 280; r.bad++; e._gv = 0; if (r.bad === 1) say9([say('玄齋', '……師父，失禮了。')]); } } } } };
  let RN = null;
  function ruleStep(d, s) { const R9 = d && s && s.t === 'kill' && RULE[d.id], i = R9 ? d.steps.indexOf(s) : -1, key = R9 ? d.id + ':' + i + ':' + SC.id : ''; if (!R9) { if (RN && d && s && s.t === 'goto' && RN.key.startsWith(d.id + ':') && RN.key.endsWith(':' + SC.id)) { rNote = null; for (const n of RP) if (!G.NPC.includes(n)) G.NPC.push(n); return; } if (RN) ruleOff(); return; }   /* 打完講話的時候，擺出來的東西還在 */
    if (RN && RN.key !== key) ruleOff(); if (!RN) { const r = RL[d.id] = RL[d.id] && i > 1 ? RL[d.id] : { bad: 0 }; r.set = 0; r.duel = 0; r.fin = 0; r.cd = 0; RN = { key, r, R9 }; R9.on(r, d, s); }
    for (const n of RP) if (!G.NPC.includes(n)) G.NPC.push(n); try { R9.tick(RN.r, d, s); } catch (x) { console.warn('djrule', x); } }
  function ruleOff() { RN = null; rNote = null; G.NPC = G.NPC.filter(n => !RP.includes(n)); RP = []; }
  (function hkN() { if (!G.UI || !G.UI.draw || !G.SUMI) return setTimeout(hkN, 90); const u0 = G.UI.draw; G.UI.draw = function () { const r = u0.apply(this, arguments); if (rNote && RN && G.mode === 'play' && !G.DLG.active() && !(G.QSTAGE && G.QSTAGE.Z && G.QSTAGE.Z.note)) try { G.SUMI.note(rNote); } catch (x) {} return r; }; })();
  /* r3.752.0：同行喊話（每波開打一句、頭目倒下一句） */
  const BK = { key: '', boss: null };
  function say2(o, t) { if (!o || !o.u || !t || !G.AMB || !G.AMB.bubs) return; const px = { get x() { return o.x; }, get y() { return o.y; }, r: o.hk, un: o.u }; G.AMB.bubs = G.AMB.bubs.filter(b => !b.n || b.n.un !== o.u); G.AMB.bubs.push({ n: px, text: t, t: 0, life: 110 + t.length * 7 }); }
  function barkStep(d, s) { if (!d || !s || (s.t !== 'kill' && !s.djLeg)) { BK.key = ''; BK.boss = null; return; } const i = d.steps.indexOf(s), key = d.id + ':' + i + ':' + SC.id;
    if (BK.key !== key) { BK.key = key; BK.boss = null; const w = d.steps.slice(0, i).filter(x => x.t === 'kill' || x.djLeg).length, L = (d.bark && d.bark[0]) || []; if (bud && L[w]) G.STORY.later(40, () => say2(bud, L[w])); }
    if (!s.elite) return; const e = G.E.find(x => x.qid === d.id && x.elite === s.elite); if (e && e.hp > 0 && e.st !== 'dead') { BK.boss = e; return; }
    if (BK.boss && !BK.boss.on) { BK.boss.on = 1; if (bud && d.bark && d.bark[1]) say2(bud, d.bark[1]); if (d.bossLine) G.STORY.later(20, () => G.DLG.start([say(s.elite, d.bossLine)])); } }
  /* 舊存檔：任務改成五段後步驟編號變了——進行中的道場任務從頭開始（已完成的不動） */
  let migDone = false;
  function mig() { if (migDone) return; const sv = G.SAVE && G.SAVE.data; if (!sv) return; migDone = true; const f = sv.flags = sv.flags || {}; if (f.djq3) return; f.djq3 = 1;
    let n = 0; for (const d of QS) { const o = (sv.qs || {})[d.id]; if (o && !o.done) { o.s = 0; o.k = 0; delete o.got; n++; } } G.SAVE.markDirty(); if (n) try { Q.build(); } catch (x) {} }

  /* ---------- M3：鐵藏（打到三成撤退） ---------- */
  let TZ = null;
  function tetsu(done) { if (!B || !B.DEF || !B.DEF.fumu_tetsuzo) { done(); return; } if (B.enc && !B.enc.done) return;
    B.load('fumu_tetsuzo').then(() => { if (SC.id !== 'T_yukimi') return; const c = SC.def.nodes && SC.def.nodes.center || [H.x + 200, H.y];
      G.DLG.start([say('鐵藏', '玄齋的徒弟？……他自己不敢來？'), say('鐵藏', '好啊。讓我看看他教出了什麼。')], () => {
        const enc = B.start('fumu_tetsuzo', { x: c[0] + 220, y: c[1], lv: (G.RPG.d().lv || 1) + 3, sub: '道摩的家臣', onWin: () => { TZ = null; done(); } }); if (!enc) { done(); return; }
        enc.v.summoned = 1; TZ = { enc, done }; }); }, () => done()); }
  (function hkR() { if (!G.NPCLIFE || !G.NPCLIFE.step) return setTimeout(hkR, 80); const s0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { s0(); if (!TZ) return; const { enc, done } = TZ;
    if (SC.id !== 'T_yukimi' || enc.done) { TZ = null; return; } const u = enc.units[0]; if (!u || u.hp > u.hpMax * 0.3) return;
    TZ = null; enc.done = true; G.E = G.E.filter(e => !enc.units.includes(e)); B.enc = null; if (B.fx) B.fx.length = 0; if (G.VX && G.VX.smoke) G.VX.smoke({ x: u.x, y: u.y, z: 0.5 * HH(), n: 8 });
    G.UI.banner('鐵藏撤退了', ''); done(); }; })();

  /* ---------- 頭上「！」：道場裡有委託可接的人 ---------- */
  (function hkU() { if (!G.UI || !G.UI.draw) return setTimeout(hkU, 80); const u0 = G.UI.draw; G.UI.draw = function () { const r = u0.apply(this, arguments);
    if (SC.id !== DM || G.mode !== 'play' || G.DLG.active() || !st().on || (DJ.LS && DJ.LS.on)) return r;
    try { const ctx = G.ctx; for (const n of G.NPC) { if (!n.djc || n._djHide || n.x < -900 || n._top === undefined || !(n.alpha > 0.05) || !DJ.qMark(n.djc)) continue;   /* 人還沒出現就不畫記號，跟著人一起淡入 */ const dp = SC.depth(n.y), h0 = (n.y - n._top) / dp; n._hh = n._hh === undefined ? h0 : n._hh + (h0 - n._hh) * (h0 < n._hh ? 0.2 : 0.01);   /* 頭的高度：坐著就低、揮刀時不跟著刀尖跳 */
      const p = SC.overPt(n, n._hh * dp),   /* 第三個值＝他站的那一排：遠近鏡頭要用它換算（原本沒給，記號掉到身上、跑到旁邊） */ fs = 18 * G.FS(), b = Math.sin(G.t * 0.12) * 3 - fs * 0.7 - (G.UI.near && G.UI.near.amb === n ? 24 * G.FS() : 0);   /* 靠近時頭上有名牌：放在名牌上面 */
      ctx.save(); ctx.globalAlpha *= Math.min(1, n.alpha); ctx.font = '900 ' + fs + 'px ' + G.FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(40,24,8,.85)'; ctx.strokeText('！', p.x, p.y + b); ctx.fillStyle = '#f3c84a'; ctx.fillText('！', p.x, p.y + b); ctx.restore(); } } catch (x) {}
    return r; }; })();

  /* ---------- 測試頁 ---------- */
  (function hkT() { const I = G.ID; if (!I || !I.page || !I.page._dj2) return setTimeout(hkT, 500); if (I.page._dj3) return; const p0 = I.page; I.page = function (k, u, btn) { const r = p0.apply(this, arguments); if (k !== 'dojo') return r;
    try { const qs = () => (G.SAVE.data.qs = G.SAVE.data.qs || {}), fin = ids => { for (const id of ids) qs()[id] = { s: Q.by[id].steps.length, k: 0, done: 1, t: Date.now() }; G.SAVE.markDirty(); try { Q.build(); } catch (x) {} };
      u.grid([['道場任務全部完成', () => { fin(QS.map(d => d.id)); G.UI.toast('道場任務 10 條已完成'); }],
        ['道場任務重置', () => { for (const d of QS) delete qs()[d.id]; G.SAVE.markDirty(); try { Q.build(); } catch (x) {} G.UI.toast('道場任務已重置'); }],
        ['解鎖到目前段位', () => { const r = rk(); fin(QS.filter(d => d.r < r).map(d => d.id)); G.UI.toast('目前段位以前的任務已完成'); }]], u.cols, ([n, f], bx, by, bw) => btn(bx, by, bw, u.RH, n, f)); } catch (x) {}
    return r; }; I.page._dj3 = 1; I.page._dj2 = 1; I.page._dj = 1; })();
})();
