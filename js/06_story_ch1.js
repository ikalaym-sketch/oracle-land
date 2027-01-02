/* ==========================================================================
 * 神諭之地 — 06_story_ch1.js
 * 版本    : r3.894.0  (2027-01-03)　新手教學重做（五個人、選單教學、白丸陪練、鐵心強化）；任務追蹤全部任務共用一套指路；劇情走位被擋住時直接走過去；河童改用水妖叫聲
 * 舊版    : r3.893.0  (2027-01-02)　人物腳下的黃光全部拿掉；障礙物再放 16 張地圖（外傳野外、妖界、地下宮殿、竹林舊社、風口河灘、雲海石庭）
 * 舊版    : r3.892.0  (2027-01-02)　障礙物（大石、倒樹）放到 86 張地圖，怪掉的東西、要調查的東西不會被擋住；奧丁大廳、奧林匹斯神殿各 12 位士兵，站崗的擋得住人；奧丁坐上王座、宙斯坐著不再跳動；六位新居民（忒亞、卡利俄佩、蘭之助、阿濱、杜若、荷娘）；第一章赤鬼先打完才輪到其他任務；夥伴不再打空氣；看板任務的地圖分散
 * 舊版    : r3.888.0  (2027-01-02)　外傳、守護之龍、終章的物件不能再穿過去，終章 53 張圖重擺物件；終章妖怪縮到跟本傳同級；諸神、德古拉、英靈隊長與天京六位新居民，走動、聊天、名牌跟本傳同一套；士兵會上前打妖怪；西域商人；頭目變身不再被震開打斷
 * 舊版    : r3.886.0  (2027-01-01)　四種結局與終章結局改成到各地實際演出、夥伴信物八件與晚上的小劇情、介面省電、第一章光柱拿掉、白丸休息一定在神社
 * 舊版    : r3.885.0  (2027-01-01)　所有人都會走動、開場不再衝到面前、名牌跟人不重疊、頭目兩段狂暴與免疫冰凍、招式警戒重做、全部招式音效與擊退、留守夥伴、神社守城戰、五個小任務
 * 說明    : 第一章劇本與新遊戲開場
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *             70　06_story_ch1
 *           2650　283_ch1_intro
 * ========================================================================== */

/* ■ 06_story_ch1
 * 說明    : 第一章「風切之巢」序段劇本與場景事件——
 *           hub_shrine 環谷神社（序幕）→ 鳥居石階 → W_R01_01 水車村（打聽）→ 03 杉林溪橋（赤鬼、藥籃）
 *           → 04 竹林舊社（赤鬼、草鞋與誓紙）→ 07 風口河灘（鎌鼬登場懸念，接第五批 Boss 戰）。
 *           旗標寫在 SAVE.data.flags；只在對話結束／換場景／清場時寫入。
 */
G.MOD(70, '06_story_ch1', (function () {
  'use strict';
/* r3.0.3：NPC 談過一次後不再消失——之後輪流說閒話（買賣／打造下一批開放） */
const AGAIN = {
  '權爺': ['告示上的孩子，一個都不能少。', '年輕人，路上小心，風切之巢的風可不講道理。', '累了就回神社，拜殿的燈一直亮著。'],
  '阿松': ['今天的飯糰多做了幾個，餓了就說。', '水車的聲音沒停，村子就還在。', '白丸那孩子，鼻子比我家的狗還靈。'],
  '勘婆': ['草藥要趁露水沒乾時採，藥性才足。', '受了傷別硬撐，回來我幫你看看。', '妖氣重的地方，草都長得歪歪的。'],
  '鐵心': ['刀要常磨，人也一樣。', '爐子修好了。素材帶來，強化、打洞、打造套裝都找我。', '妖骨硬得很，拿來淬火正好。'] };
const AGAIN_I = {};
function nextAgain(who) { const L = AGAIN[who]; const i = AGAIN_I[who] = ((AGAIN_I[who] === undefined ? -1 : AGAIN_I[who]) + 1) % L.length; return L[i]; }   // r3.166.0：店家對話共用
/* r3.212.0：權爺的閒話跟著章節換（原本不管打到第幾章，都只講第一章那三句）。以「目前開到的最新一章」為準，每章三句輪流。 */
const AGAIN_CH = G.DATA['06_story_ch1'].AGAIN_CH;
/* r3.214.0：阿松、勘婆、鐵心的閒話也跟著章節換（第 2～12 章各三句） */
AGAIN_CH['阿松'] = G.DATA['06_story_ch1'].AGAIN_CH______;
AGAIN_CH['勘婆'] = G.DATA['06_story_ch1'].AGAIN_CH_______2;
AGAIN_CH['鐵心'] = G.DATA['06_story_ch1'].AGAIN_CH_______3;
G.CH1SAY = { AGAIN, AGAIN_CH };   /* 給 292（路人依章節說的話）用；打包後檔案之間看不到彼此最外層的 const */
let okanGift = () => {}, okanTalk = () => {};   /* r3.507.0：勘婆（在 W_R01_01 進場時設定） */
function again(who) { let L = AGAIN[who], key = who; const CHL = AGAIN_CH[who]; if (CHL) { const f = G.SAVE.data.flags; let c = 1; for (let k = 2; k <= 12; k++) if (f['ch' + k]) c = k; if (CHL[c]) { L = CHL[c]; key = who + c; } else if (f.nest && who === '權爺') { L = ['小太回來了。另外兩個，我還在打聽。'].concat(L.slice(1)); key = '權爺b'; } }
  const i = AGAIN_I[key] = ((AGAIN_I[key] === undefined ? -1 : AGAIN_I[key]) + 1) % L.length; G.DLG.start([{ who, text: L[i] }]); }
(function () {
  const S = G.FN.save, F = G.FN.flags;
  const N = id => G.SC.def.nodes[id];
  let marks = [], shiro = null;
  const gift = (tid, q, lv, msg) => { const R = G.RPG, it = R.make(tid, q, lv, q ? [['atk', 2]] : [], null); if (R.addItem(it)) G.UI.toast('獲得【' + R.QUAL[q].n + '】' + R.name(it) + (msg || '')); };

  /* ======================= 劇本 ======================= */
  const T = {
    prologue0: G.LN('06_story_ch1.1'),
    prologue: G.LN('06_story_ch1.2'),
    prologue2: G.LN('06_story_ch1.3'),
    prologue3: G.LN('06_story_ch1.4'),
    xueAgain: G.LN('06_story_ch1.5'),
    gen: G.LN('06_story_ch1.6'),
    hall: G.LN('06_story_ch1.7'),
    archive: G.LN('06_story_ch1.8'),
    village: G.LN('06_story_ch1.9'),
    matsu: [
      ...G.LN('06_story_ch1.10'),
      { choice: [
        { label: '請村民到竹林岔口等', set: 'gather', then: G.LN('06_story_ch1.11') },
        { label: '不必聲張，我一個人去', set: 'alone', then: G.LN('06_story_ch1.12') }
      ] }
    ],
    herb: G.LN('06_story_ch1.13'),
    smith: G.LN('06_story_ch1.14'),
    shiro: G.LN('06_story_ch1.15'),
    bridge: G.LN('06_story_ch1.16'),
    basket: G.LN('06_story_ch1.17'),
    shrine: G.LN('06_story_ch1.18'),
    shoe: G.LN('06_story_ch1.19'),
    gatherLine: G.LN('06_story_ch1.20'),
    aloneLine: G.LN('06_story_ch1.21'),
    nest: G.LN('06_story_ch1.22'),
    kamaWin: G.LN('06_story_ch1.23')
  };

  /* ======================= 各場景事件 ======================= */
  const npc = (id, name, node, face, dx) => { const p = N(node); return { npc: id, name, x: p[0] + (dx || 0), y: p[1], face: face || -1 }; };
  /* r3.306.6：有動作圖（n_matsu 等）就改用會走動的版本（在定點附近小走動、說話有動作）；沒有才用舊的兩格站姿 */
  const LIVE = { matsu: 'n_matsu', okan: 'n_p_okan', smith: 'n_smith', gen: 'n_gen' };
  const live = (id, name, node, face, dx) => { const u = LIVE[id], AM = G.AMB; if (u && AM && AM.idx && AM.idx[u]) { const p = N(node), x = p[0] + (dx || 0);
      AM.add(u, x, p[1], { name, hold: true, pace: 1, px: x, py: p[1] }).then(n => { if (n) { n.face = face || -1; n.ch1 = 1; } }); return null; } return npc(id, name, node, face, dx); };
  const pushN = (...L) => { for (const o of L) if (o) G.NPC.push(o); };
  /* 劇情點位置：會走動的村民（阿松、勘婆、鐵心、權爺）＝跟著人走；其他＝定點 */
  const MO = m => (m.pid && G.NPC.find(q => q.iid === G.SC.id + ':' + m.pid && q.x > -900)) || G.NPC.find(q => (q.ch1 || m.id === 'xue') && q.name === m.label && q.x > -900);   /* r3.307.3：用人物編號找人（名字只當備援） */
  const MP = m => { const n = MO(m); if (n) return [n.x, n.y]; const p = N(m.node); return [p[0] + (m.dx || 0), p[1]]; };
  const portalPt = id => { const p = G.SC.def.portals.find(q => q.id === id); if (!p) return null;
    if (p.rect) return { x: (p.rect[0] + p.rect[2]) / 2, y: p.rect[1] }; const [[x, a], [, b]] = p.line; return { x, y: (a + b) / 2 }; };
  const SCN = {
    hub_shrine: {
      enter() {
        followShiro();
        if (!shiro && !F().shiroJoin) { shiro = { img: 'shiro', x: STATUE[0], y: STATUE[1], face: 1, ratio: 0.62, follow: false, stone: 1 }; G.NPC = [shiro]; }
        const xue = npc('xue', '小雪', 'xue_stand', -1); pushN(xue, live('gen', '權爺', 'archive_stand', 1, 60));
        if (!F().prologue) prologue(xue);
        marks = [
          { id: 'xue', node: 'xue_stand', label: '小雪', when: () => F().prologue, run: () => G.FORGE ? G.DLG.start([...G.LN('xue.1'), { choice: G.FORGE.shrineCh().concat([{ label: '閒聊', then: [{ do: () => G.DLG.start(T.xueAgain) }] }, { label: '請她再說明一次', then: [{ do: () => G.STORY.later(6, () => G.TUT.ask()) }] }, { label: '離開', then: [] }]) }]) : G.DLG.start(T.xueAgain) },
          { id: 'gen', pid: 'gen', calm: () => F().gen, node: 'archive_stand', dx: 60, label: '權爺', when: () => F().prologue, run: () => F().gen ? again('權爺') : G.DLG.start(T.gen, () => { F().gen = true; gift(80, 1, 1); }) },
          { id: 'archive', node: 'archive_stand', dx: -40, label: '尋人告示', kind: 'look', when: () => F().prologue, run: () => G.DLG.start(F().nest ? (G.QST.isDone('c1_s_shin') ? G.LN('06_story_ch1.8d') : G.QST.isDone('c1_s_momo') ? G.LN('06_story_ch1.8c') : G.LN('06_story_ch1.8b')) : T.archive, () => { F().archive = true; }) },   /* 小太回家後，那張告示已經撕掉 */
          { id: 'hall', node: 'hall_stand', label: '拜殿', kind: 'look', when: () => F().prologue, run: () => { const N9 = G.NIGHT, L = N9 && N9.ok() ? T.hall.map(l => N9.on() ? Object.assign({}, l, { text: l.text.replace('晨風', '夜風') }) : l).concat([{ choice: [N9.ch(), { label: '離開', then: [] }] }]) : T.hall; G.DLG.start(L, () => { G.H.hp = G.H.hpMax; }); } }
        ];
      },
      obj() { return F().matsu ? '' : '穿過鳥居，前往兩岸城'; },
      target() { return F().matsu ? null : Object.assign(portalPt('village'), { label: '鳥居石階' }); }
    },
    W_R01_01: {
      enter() {
        const okanShop = () => G.SHOP && G.SHOP.open('med_village', { name: '勘婆', pid: 'okan' });
        okanGift = () => { const c = G.SHOP && G.SHOP.cons ? G.SHOP.cons() : null; if (!c || F().okanGift) return; F().okanGift = 1; c.herb = Math.min(20, (c.herb || 0) + 5); G.SAVE.markDirty();
          G.STORY.later(10, () => G.DLG.start(G.LN('06_story_ch1.24'))); };
        okanTalk = () => G.SHOPTALK ? G.SHOPTALK({ name: '勘婆', pid: 'okan' }, { chat: () => [{ who: 'okan', text: nextAgain('勘婆') }], acts: [{ label: '買藥', run: okanShop }] })
          : G.DLG.start([{ choice: [{ label: '買藥', then: [{ do: okanShop }] }, { label: '閒聊', then: [{ do: () => again('勘婆') }] }, { label: '離開', then: [] }] }]);
        followShiro();
        pushN(live('matsu', '阿松', 'home_stand', 1), live('okan', '勘婆', 'herb_stand', 1), live('smith', '鐵心', 'mill_stand', -1));
        lockEast(!F().shiro, '先在聚落裡打聽小太的下落');
        if (!F().village) { const h = N('home_stand'); walk([{ ent: 'hero', x: h[0] + 150, y: h[1] + 50, face: -1 }], () => G.DLG.start(T.village, () => { F().village = true; })); }
        marks = [
          { id: 'matsu', pid: 'matsu', calm: () => F().matsu, node: 'home_stand', label: '阿松', get main() { return !F().matsu; }, when: () => true, run: () => F().matsu ? again('阿松') : G.DLG.start(T.matsu, () => { F().matsu = true; }) },
          { id: 'herb', pid: 'okan', calm: () => F().herb, node: 'herb_stand', label: '勘婆', get main() { return !F().herb; }, when: () => true, run: () => F().herb ? okanTalk() : G.DLG.start(T.herb, () => { F().herb = true; okanGift(); }) },   /* r3.507.0：勘婆賣藥；第一次談完送止血草藥 5 個 */
          { id: 'smith', pid: 'smith', node: 'mill_stand', label: '鐵心', when: () => true, run: () => F().smith ? (G.SHOPTALK ? G.SHOPTALK({ name: '鐵心', pid: 'smith' }, { chat: () => [{ who: 'smith', text: nextAgain('鐵心') }], acts: [{ label: '請他打理裝備', run: () => G.SHOP.open('smith_village', { name: '鐵心', pid: 'smith' }) }] }) : G.DLG.start([{ choice: [{ label: '請他打理裝備', then: [{ do: () => G.SHOP.open('smith_village', { name: '鐵心', pid: 'smith' }) }] }, { label: '閒聊', then: [{ do: () => again('鐵心') }] }, { label: '離開', then: [] }] }])) : G.DLG.start(T.smith, () => { F().smith = true; gift(1, 1, 1); G.STORY.later(10, () => G.TUT.forge1(() => G.STORY.later(8, () => { const q = G.QST.by.c1_s_ore; if (G.QST.state('c1_s_ore')) return; G.DLG.start(G.QST.Lx(q.giver.lines)(), () => G.QST.start('c1_s_ore')); }))); }) },   /* r3.894.0：給刀 → 看一遍鍛冶舖 → 他自己開口要青石 */
          { id: 'shiro', node: 'wheel_stand', label: '水車旁', kind: 'look', main: true, when: () => F().matsu && F().herb && !F().shiro, run: () => G.DLG.start(T.shiro, () => { F().shiro = true; lockEast(false); G.UI.banner('往東・杉林溪橋'); }) }
        ];
      },
      obj() { const f = F(); if (!f.matsu || !f.herb) return '向阿松、勘婆打聽　' + ((f.matsu ? 1 : 0) + (f.herb ? 1 : 0)) + '／2'; if (!f.shiro) return '讓白丸在水車旁聞氣味'; return '往東前往杉林溪橋'; },
      target() { const m = mainMark(); if (m) return m; return F().shiro ? Object.assign(portalPt('east'), { label: '杉林溪橋' }) : null; }
    },
    W_R01_03: {
      enter() { followShiro();
        if (!S().cleared.W_R01_03) { lockEast(true, '赤鬼擋住了去路'); const a = N('bridge_center'), b = N('right_bridgehead'); oniSet([[a[0], a[1], 10], [b[0], b[1], 240]]); G.DLG.start(T.bridge, oniGo); }
        else lockEast(!F().basket, '供奉台那邊好像有東西');
        marks = [{ id: 'basket', node: 'offering_terrace', label: '供奉台', kind: 'look', main: true, when: () => S().cleared.W_R01_03 && !F().basket, run: () => G.DLG.start(T.basket, () => { F().basket = true; lockEast(false); G.UI.banner('往東・竹林舊社'); }) }];
      },
      cleared() { lockEast(true, '供奉台那邊好像有東西'); G.UI.banner('古道清空了', '查看供奉台'); },
      obj() { if (!S().cleared.W_R01_03) return '擊退赤鬼　' + kills() + '／2'; if (!F().basket) return '查看供奉台'; return '往東前往竹林舊社'; },
      target() { if (!S().cleared.W_R01_03) return null; return mainMark() || Object.assign(portalPt('east'), { label: '竹林舊社' }); }
    },
    W_R01_04: {
      enter() { followShiro();
        if (!S().cleared.W_R01_04) { lockEast(true, '赤鬼還在附近'); const a = N('lookout_stop'), b = N('road_center'); oniSet([[a[0], a[1], 0], [b[0] + 300, b[1] + 40, 200], [a[0] + 280, a[1] + 30, 400]]); G.DLG.start(T.shrine, oniGo); }
        else lockEast(!F().shoe, '古社旁好像有痕跡');
        marks = [{ id: 'shoe', node: 'shrine_stand', label: '古社旁', kind: 'look', main: true, when: () => S().cleared.W_R01_04 && !F().shoe,
          run: () => G.DLG.start(T.shoe.concat(F().gather ? T.gatherLine : T.aloneLine), () => { F().shoe = true; lockEast(false); G.UI.banner('往東・風口河灘'); }) }];
      },
      cleared() { lockEast(true, '古社旁好像有痕跡'); G.UI.banner('竹海安靜下來了', '查看古社旁的痕跡'); },
      obj() { if (!S().cleared.W_R01_04) return '擊退赤鬼　' + kills() + '／3'; if (!F().shoe) return '查看古社旁的痕跡'; return '往東前往風口河灘'; },
      target() { if (!S().cleared.W_R01_04) return null; return mainMark() || Object.assign(portalPt('east'), { label: '風口河灘' }); }
    },
    W_R01_07: {
      enter() { followShiro(); marks = []; lockEast(true, '狂風擋住了去路');
        if (!F().nest && !F().kamaBeat) G.STORY.later(50, () => { for (let i = 0; i < 10; i++) G.FX.push({ k: 'wind', x: G.SC.cam.x - 300 + Math.random() * 300, y: G.SC.cam.y - 120 + Math.random() * 240, vx: 6 + Math.random() * 4, t: 0, life: 70 });
          G.DLG.start(T.nest, () => { G.SC.shake = 10; const go = () => { const c = N('engagement_floor');
            G.BOSS.start('kama', { x: c[0] + 60, y: c[1], onWin: () => { F().kamaBeat = true; G.SAVE.markDirty(); G.QST && G.QST.build && G.QST.build(); } }); };
            G.BOSS.load('kama').then(go, e => { console.warn(e); F().nest = true; G.HUB ? G.HUB.chapterClear(1) : G.MAIN.end(); }); }); });
      },
      obj() { return F().nest ? '' : '前往風口'; },
      target() { return null; }
    }
  };
  /* 序幕走位：蒼真從鳥居走進來 → 告示板前與小雪對話 → 小雪帶到拜殿左側石狛犬 → 白丸醒來入隊 */
  const STATUE = [688, 402];
  function prologue(xue) {
    const H = G.H, a = N('torii_arrival'), xs = N('xue_stand'); H.x = a[0]; H.y = a[1]; H.face = 1; G.SC.cam.x = H.x; G.SC.cam.y = H.y;
    walk([{ ent: 'hero', x: xs[0] - 58, y: xs[1] + 22, face: 1 }], () =>
      G.DLG.start(T.prologue0.concat(T.prologue), () => walk([{ ent: xue, x: STATUE[0] + 52, y: STATUE[1] + 14, face: -1, sp: 1.7 }, { ent: 'hero', x: STATUE[0] + 116, y: STATUE[1] + 30, face: -1 }], () =>
        G.DLG.start(T.prologue2, () => reveal(() =>
          G.DLG.start(T.prologue3, () => { F().prologue = true; F().shiroJoin = true; ensureShiro().face = 1;
            if (G.PARTY) { const sx = shiro.x, sy = shiro.y; G.NPC = G.NPC.filter(n => n !== shiro); shiro = null; G.PARTY.onJoin('shiro'); const P = G.PARTY.list.find(q => q.id === 'shiro'); if (P) { P.x = sx; P.y = sy; } } else shiro.follow = true;
            mover(xue, xs[0], xs[1], -1); if (F().tut9) G.STORY.later(70, () => G.TUT.dawn(G.TUT.ban)); else G.TUT.ban();   /* r3.894.0：白丸醒來後，小雪交武器、說明選單，白丸帶去後山練刀（447），都結束才出章名 */ }))))));
  }
  let cut = null; const movers = [];
  function walk(L, done) { cut = { L: L.map(o => Object.assign({}, o)), t: 0, wait: 0, done, sid: G.SC.id }; }
  const ensureShiro = () => { if (!shiro) { shiro = { img: 'shiro', x: STATUE[0], y: STATUE[1], face: 1, ratio: 0.62, follow: false, stone: 1 }; } if (!G.NPC.includes(shiro)) G.NPC.push(shiro); return shiro; };   /* r3.265.0：跳過對話時白丸可能還沒登場（空值）→ 先補上再演變身 */
  function reveal(done) { const n = ensureShiro(), x = n.x, y = n.y;
    cut = { L: [], t: 0, wait: 76, done, tick(t) {
      if (t % 4 === 1 && t < 48) for (let i = 0; i < 2; i++) G.FX.push({ k: 'spark', x: x + (Math.random() - 0.5) * 50, y: y - Math.random() * 40, vx: (Math.random() - 0.5) * 0.6, vy: -1.6 - Math.random() * 1.4, t: 0, life: 26 });
      if (t % 10 === 1 && t < 44) G.FX.push({ k: 'orb', x: x + (Math.random() - 0.5) * 30, y: y - 20 - Math.random() * 30, t: 0, life: 22 });
      n.stone = Math.max(0, 1 - t / 46);
      if (t === 48) { G.SC.shake = 5; G.FX.push({ k: 'dust', x, y, t: 0, life: 20 }); }
      n.hop = t >= 48 && t < 64 ? Math.sin((t - 48) / 16 * Math.PI) * 16 : 0;
      if (t === 56) n.face = 1; } }; }
  function mover(e, x, y, face) { movers.push({ ent: e, x, y, face, sp: 1.7 }); }
  function moveStep(o, e) { const dx = o.x - e.x, dy = o.y - e.y, d = Math.hypot(dx, dy);
    if (d < 4) { e.x = o.x; e.y = o.y; e.walking = false; if (o.face) e.face = o.face; return true; }
    const sp = Math.min(d, o.sp || 1.9); e.x += dx / d * sp; e.y += dy / d * sp; e.walking = true; if (Math.abs(dx) > 1) e.face = Math.sign(dx); return false; }
  const ACT = ['atk', 'c1', 'c2', 'c3', 'skA', 'skB', 'm1', 'm2', 'ult'];
  function cutStep() { if (!cut) return false; const IN = G.IN, H = G.H; if (cut.sid && cut.sid !== G.SC.id) { cut = null; return false; }   /* r3.272.0：換了地圖，舊過場作廢（不然新地圖全場停住、主角一直往舊座標走） */ cut.t++; let all = cut.t >= cut.wait;
    for (const k of ACT) IN[k] = false; IN.mx = 0; IN.my = 0;
    if (cut.tick) cut.tick(cut.t);
    for (const o of cut.L) { if (o.ok) continue;
      if (cut.t > 420) { const e = o.ent === 'hero' ? H : o.ent; e.x = o.x; e.y = o.y; e.walking = false; if (o.face) e.face = o.face; o.ok = true; continue; }   // 卡住保險：7 秒仍未到就直接就位
      if (o.ent !== 'hero') { if (moveStep(o, o.ent)) o.ok = true; else all = false; continue; }
      const dx = o.x - H.x, dy = o.y - H.y, d = Math.hypot(dx, dy);
      if (d < 7) { o.ok = true; if (o.face) H.face = o.face; continue; }
      if (o.px !== undefined && Math.hypot(H.x - o.px, H.y - o.py) < 0.4) { if (++o.stk > 30) { o.ok = true; if (o.face) H.face = o.face; continue; } } else o.stk = 0; o.px = H.x; o.py = H.y;   /* r3.272.0：主角被擋住走不到（0.5 秒沒移動）＝直接算到位，不再整整卡 7 秒（期間敵人、頭目全部停住） */
      all = false; const k = d < 24 ? 0.55 : 1; IN.mx = dx / d * k; IN.my = dy / d * k; }
    G.heroStep();
    if (all) { const f = cut.done; cut = null; IN.mx = IN.my = 0; H.st = 'idle'; f && f(); }
    return true; }
  /* r3.395.0：第一章的調查點也給 89_obj 擺物件（水車旁等）：回傳目前成立的調查點 */
  G.CH1LOOK = () => marks.filter(m => m.kind === 'look' && m.when()).map(m => { const p = MP(m); return { id: 'ch1:' + m.id, label: m.label, kind: 'look', x: p[0], y: p[1] }; });
  function mainMark() { for (const m of marks) if (m.main && m.when()) { const p = N(m.node); return { x: p[0] + (m.dx || 0), y: p[1], label: m.label }; } return null; }
  function lockEast(on, why) { if (on) G.SC.lock.east = why; else delete G.SC.lock.east; }
  function followShiro() { if (!F().shiroJoin || G.PARTY) { G.NPC = []; shiro = null; return; } shiro = { img: 'shiro', x: G.H.x - 40, y: G.H.y + 4, face: 1, ratio: 0.62, follow: true }; G.NPC = [shiro]; }
  /* 杉林溪橋、竹林舊社的赤鬼：只算這幾隻，打完才過關（同一張圖別的任務出的怪不算）。
   * 沒打完以前 G.CH1HOLD() 為真：道場、看板、其他任務都先等（53 的兩個隊伍、185 的自動出怪會問）；被別的戲收掉、或那段話沒說完沒出來，3 秒後補齊 */
  let ON = null; const kills = () => (ON ? Math.min(ON.k, ON.L.length) : 0), oniSet = L => { ON = { id: G.SC.id, L, k: 0, go: 0, w: 0 }; };
  const oniOn = () => !!(ON && ON.id === G.SC.id && !S().cleared[ON.id]), oniN = () => G.E.filter(e => e._c1 && e.st !== 'dead' && e.hp > 0).length;
  const oniAdd = (q, d) => { const e = G.spawnOni(q[0], q[1], d, 0, 'akaoni'); if (e) e._c1 = 1; };
  function oniGo() { if (!oniOn() || ON.go) return; ON.go = 1; for (const q of ON.L) oniAdd(q, q[2]); G.UI.banner('擊退赤鬼'); }
  function oniStep() { if (!oniOn() || G.DLG.active() || G.SC.trans || cut) { if (ON) ON.w = 0; return; } const miss = ON.L.length - ON.k - oniN(); if (miss <= 0) { ON.w = 0; return; } if (++ON.w < 180) return; ON.w = 0; if (!ON.go) return oniGo(); for (let i = 0; i < miss; i++) oniAdd(ON.L[(ON.k + i) % ON.L.length], i * 60); }
  G.CH1HOLD = oniOn;
  let timers = [], rd = 0;   /* d＝這是從對話裡接下去的（最多接四次）；rd＝正在做的那一個 */

  G.STORY_T1 = T;   // r3.39.0：給 87 戰後對話用
  G.STORY = {
    onEnter(id) { ON = null; timers = []; marks = []; G.NPC = []; cut = null; movers.length = 0; const s = SCN[id]; if (s) s.enter(); else followShiro(); },
    later(n, f) { timers.push({ n, f, d: n <= 40 && (rd || (G.DLG && G.DLG.active()) || G.t - (G.DLGT || -9) <= 1) ? (rd || 0) + 1 : 0 }); },
    /* 一段話說完、下一段（或店的頁面）馬上要接著開：中間這幾格不畫血條、按鈕（原本會閃一下；選「再聊聊」最明顯） */
    talkNext: () => timers.some(t => t.d && t.d < 5 && t.n > 0),
    cutStep, walk, get cut() { return !!cut; },
    autoSpawnOk(id) { return id === 'W_R01_07' ? !!F().nest : !!S().cleared[id]; },
    onKill(e) { const id = G.SC.id, s = SCN[id]; if (oniOn() && e && e._c1) ON.k++;
      if (oniOn() && ON.k >= ON.L.length && s && s.cleared) { S().cleared[id] = true; G.SAVE.markDirty(); G.SAVE.flush(); s.cleared(); } },
    objective() { const s = SCN[G.SC.id]; return s && !F().nest && !F().kamaBeat ? s.obj() : ''; },   /* r3.834.0：第一章腳本演完後，回第一章地圖不再出現當時的目標（往東前往…、擊退赤鬼…） */
    scnObj() { const s = SCN[G.SC.id]; return s && F().prologue && !F().nest && !F().kamaBeat ? s.obj() : ''; },   // r3.39.0：鎌鼬打完後交給任務導引（舊的「往東」提示不再蓋過主線）
    target() { const s = SCN[G.SC.id]; return s && s.target && !F().nest && !F().kamaBeat ? s.target() : null; },
    interact(m) { m.run(); G.UI.near = null; },
    step() { oniStep();
      for (const t of timers) if (--t.n === 0) { rd = t.d; try { t.f(); } finally { rd = 0; } } timers = timers.filter(t => t.n > 0);
      for (let i = movers.length - 1; i >= 0; i--) if (moveStep(movers[i], movers[i].ent)) movers.splice(i, 1);
      G.UI.near = null; let best = 1e9;
      const busy = m => G.QST && G.QST.busy && (p => G.QST.busy(p[0], p[1], MO(m)))(MP(m));
      for (const m of marks) { if (!m.when() || busy(m)) continue; const p = MP(m), d = Math.hypot(G.H.x - p[0], (G.H.y - p[1]) * 1.6); if (d < 70 && d < best) { best = d; G.UI.near = m; } }
      if (shiro && shiro.follow && !G.shiroStep(shiro)) { const H = G.H, tx = H.x - H.face * 42, ty = H.y + 6, dx = tx - shiro.x, dy = ty - shiro.y, d = Math.hypot(dx, dy);
        if (d > 160) { shiro.x = tx; shiro.y = ty; }
        else if (d > 8) { const sp = Math.min(d, d > 60 ? 2.6 : 1.6); G.tryMove(shiro, dx / d * sp, dy / d * sp); if (Math.abs(dx) > 4) shiro.face = Math.sign(dx); } }
    },
    /* 互動標記：地面光暈＋名牌（名牌固定螢幕大小）；主線＝金色，支線＝淡青 */
    drawMarks() { if (G.TK && G.TK.LIVE && G.TK.LIVE.on) return; const ctx = G.ctx, Z = G.SC.zoom();   /* 天下爭霸合戰：不畫本傳的互動點 */
      for (const m of marks) { const mp = MP(m); if (m.calm && m.calm() && G.UI.near !== m) continue; if (!m.when() || (G.QST && G.QST.busy && G.QST.busy(mp[0], mp[1], MO(m))) || ((G.HUB && G.HUB.marks) || []).some(k => !k.hide && !k.noTag && k.x > -900 && k.label === m.label && Math.abs(k.x - mp[0]) < 26 && Math.abs(k.y - mp[1]) < 26)) continue;   /* 同一個人身上已經有任務、開場的牌子：這裡不再掛一個 */ const [x, y] = mp, a = 0.55 + 0.45 * Math.sin(G.t * 0.1), near = G.UI.near === m;
        const col = m.main ? '255,214,120' : '236,226,206';   /* r3.195.0：支線由淡青改米白；地面只畫柔邊光暈。光柱拿掉：人就站在那裡，會蓋在人身上變成一條白的 */
        if (m.kind === 'look' && !G.STAND.man(MO(m))) { const rx = 26 + a * 5; ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.3); const gg = ctx.createRadialGradient(0, 0, 0, 0, 0, rx); gg.addColorStop(0, `rgba(${col},${0.3 + 0.2 * a})`); gg.addColorStop(0.6, `rgba(${col},${0.14 + 0.1 * a})`); gg.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(0, 0, rx, 0, 6.283); ctx.fill(); ctx.restore(); }
        const who = MO(m), tri = T => { const b = T.h / 2 + T.dy; ctx.fillStyle = `rgba(${col},.9)`; ctx.beginPath(); ctx.moveTo(-5, b + 1); ctx.lineTo(5, b + 1); ctx.lineTo(0, b + 7); ctx.fill(); }, tx = (m.kind === 'look' ? '◇ ' : '◆ ') + m.label, tc = m.main ? '#FFD678' : '#F2E6CC', bob = -Math.sin(G.t * 0.08) * 3;
        if (who) { G.NTAG(who, tx, { on: near, col: tc, lh: m.lh || 1.15, dy: bob, after: tri }); continue; }
        const ly = (G.markTop ? G.markTop(x, y, y - G.HERO_H * (G.SC.depth ? G.SC.depth(y) : 1) * (m.lh || 1.15), m.label) : y - G.HERO_H * (G.SC.depth ? G.SC.depth(y) : 1) * (m.lh || 1.15)) + bob;   /* r3.265.0：大型角色的名牌放到頭上 */   /* r3.204.0：標籤高度跟著該場景的人物比例（內殿人物放大後，標籤才不會被身體擋住）；m.lh＝個別指定高度 */ G.SC.over({ x, y }, ly, () => {
        tri(G.SUMI.tag(0, 0, tx, { own: m, on: near, col: tc })); }); }
    }
  };
})();
}));

/* ■ 283_ch1_intro
 * 說明    : 新遊戲的流程改成：
 *           1. 黑底字幕（點一下換下一句）：神諭與結界的由來、人妖大體和睦、最近各地妖怪狂暴、一位武士結束修行回到兩岸城。
 *           2. 兩岸城（從南邊大街進城）：先攤開卷軸列出五個人，談過的打勾，照進城順序指路（要先找誰都可以）——
 *              城門口的冬馬（現況、大船、孩子失蹤；原本的守門衛兵併給他）、藥舖蓬庵（說完直接買兩帖藥）、鬼鍛冶權六、笹音（黑衣人）、城西側的時雨（小地圖教學）。
 *           3. 都說完 → 旁白「天色暗了……該回神社了」；往西穿過鳥居回神社。
 *           4. 神社夜晚旁白 → 字幕「翌日」→ 接原本的第一章序幕（小雪、尋人告示）。
 *           ・只影響新遊戲（flags.intro0，新存檔才有）；舊存檔照原本從神社開始。
 * 旗標    : intro0（新遊戲）、introSub（字幕看過）、introT{n}（各 NPC 談過）、introCity（城裡談完）、introDone（過夜完成）
 * 依賴    : 00_core（SAVE.fresh）、06_story_ch1（STORY.onEnter 神社序幕）、20_npc（AMB.add／remove／bubble）、05_dialog、04_ui（banner）
 */
G.MOD(2650, '283_ch1_intro', (function () {
  'use strict';
  const SC = G.SC, H = G.H, F = () => (G.SAVE.data && G.SAVE.data.flags) || {};
  const say = G.FN.say, act = G.FN.act;
  /* ---------- 新遊戲從兩岸城南邊開始 ---------- */
  const f0 = G.SAVE.fresh.bind(G.SAVE); G.SAVE.fresh = function () { const d = f0(); d.scene = 'hub_city'; d.x = 810; d.y = 880; d.flags.intro0 = 1; d.flags.tut9 = 1; return d; };   /* tut9：r3.894.0 起的開場（教學、先只有打刀、身上 500 錢） */
  const active = () => F().intro0 && !F().introDone && !F().prologue;
  /* ---------- 字幕畫面 ---------- */
  const SUBS = ['很久以前，眾神把「神諭」刻進了這片土地。', '人與妖，各守其界，互不相犯——\n各地的神社立起結界，守著這份古老的約定。', '人們把這裡，叫做「神諭之地」。',
    '千百年來，妖怪偶爾也會傷人。\n但市集裡有河童賣魚，山路上有天狗指路，\n人與妖，大體上相安無事。', '直到這一年。', '各地的妖怪接連狂暴，襲擊村莊。\n結界的光，一處接一處地黯淡下去。',
    '秋天，一位結束修行的年輕武士，\n回到了兩岸城。'];
  /* r3.465.0：字幕改成蓋在畫布上的網頁層（原本畫在畫布上，跟 WebGL 層交錯時會閃） */
  let SUB = null, el = null, tm = null;
  function ensure() { if (el) return el; el = document.createElement('div');
    el.style.cssText = 'position:fixed;inset:0;background:#060406;display:none;z-index:60;align-items:center;justify-content:center;transition:opacity .6s;opacity:1;user-select:none;-webkit-user-select:none';
    el.innerHTML = '<div class="t" style="text-align:center;white-space:pre-line;line-height:1.9;color:#efe2c4;font-family:\'Noto Serif TC\',serif;font-weight:700;font-size:clamp(15px,4.4vh,24px);transition:opacity .45s;opacity:0;padding:0 24px"></div><div style="position:absolute;right:16px;bottom:10px;font-size:11px;color:#cdbf9f;opacity:.5;font-family:sans-serif">點一下繼續</div>';
    document.body.appendChild(el); return el; }
  const T_ = () => el.querySelector('.t');
  function arm() { clearTimeout(tm); tm = setTimeout(subNext, 4600); }
  function subStart(L, done) { ensure(); SUB = { L, i: 0, done, t0: Date.now(), out: 0 }; el.style.display = 'flex'; el.style.opacity = 1; const t = T_(); t.style.opacity = 0; t.textContent = L[0]; setTimeout(() => { t.style.opacity = 1; }, 60); arm(); }
  function subNext() { if (!SUB || SUB.out || Date.now() - SUB.t0 < 400) return; SUB.t0 = Date.now(); const t = T_();
    if (SUB.i < SUB.L.length - 1) { SUB.i++; t.style.opacity = 0; const k = SUB.i; setTimeout(() => { if (!SUB || SUB.i !== k) return; t.textContent = SUB.L[k]; t.style.opacity = 1; }, 380); arm(); }
    else { SUB.out = 1; clearTimeout(tm); el.style.opacity = 0; setTimeout(() => { el.style.display = 'none'; const d = SUB && SUB.done; SUB = null; if (d) d(); }, 650); } }
  const tap = e => { if (!SUB || G.mode !== 'play' || (G.TK && G.TK.LIVE && G.TK.LIVE.on)) return; e.stopImmediatePropagation(); e.preventDefault(); subNext(); };
  window.addEventListener('pointerdown', tap, true); window.addEventListener('keydown', e => { if (SUB && G.mode === 'play' && !(G.TK && G.TK.LIVE && G.TK.LIVE.on)) { e.stopImmediatePropagation(); if (e.key === ' ' || e.key === 'Enter' || e.key === 'j') subNext(); } }, true);
  /* ---------- 兩岸城：跟五個人打招呼（點了才說；r3.879.0） ---------- */
  const TALK = [
    { k: 1, u: 'n_toma', name: '冬馬', at: [810, 830], lines: [...G.LN('283_ch1_intro.1'),
      { choice: [{ label: '我先去找她。', then: G.LN('283_ch1_intro.2') }, { label: '城裡還有什麼要注意的？', then: G.LN('283_ch1_intro.3') }] }] },   /* r3.713.0：先提孩子失蹤，說明改成主動詢問 */   /* r3.507.2：委託告示牌、守城（合戰） */
    { k: 2, u: 'n_hoan', name: '藥舖・蓬庵', at: [760, 705], lines: [...G.LN('283_ch1_intro.4'),
      { choice: [{ label: '受傷了再來。', then: G.LN('283_ch1_intro.5') }, { label: '城裡的店，還在原來的地方嗎？', then: G.LN('283_ch1_intro.6') }] }] },
    { k: 3, u: 'n_t_oni_veteran', name: '鬼鍛冶・權六', at: [855, 705], lines: () => [...G.LN('283_ch1_intro.7'),
      say('soma', '當然，不用操心。'), ...G.LN('283_ch1_intro.9'), ...G.LN('283_ch1_intro.8')] },   /* r3.894.0：操作改由白丸在後山教 */
    { k: 4, u: 'n_sasane', name: '笹音', at: [640, 625], lines: G.LN('283_ch1_intro.11') },
    { k: 5, sg: 1, name: '時雨', at: [100, 652] }];   /* 時雨本來就站在城西側：不另外放人，說完＝教過小地圖（52 shgTut） */
  const met = t => !!(t.sg ? F().shg_tut : F()['introT' + t.k]);
  const WHERE = { 1: '城門口', 2: '藥舖前', 3: '鍛冶舖前', 4: '大街上', 5: '城西側' }, FID = { 1: 'toma', 2: 'hoan', 3: 'gonroku', 4: 'sasane', 5: 'shigure' };
  /* 卷軸：要打招呼的五個人（頭像、名字、在哪裡；談過的打勾）。free＝不擋路，兩秒多自己收起來 */
  const roll = (free, done) => G.TUT.run([{ say: '回來了，先跟這五個人打聲招呼', people: () => TALK.map(t => ({ id: FID[t.k], n: t.name.replace(/^.*・/, ''), at: WHERE[t.k], ok: met(t) })), free, hold: free ? 150 : 0 }], done);
  const NS = []; let talking = 0, lastId = null;
  function sgMark(k) { const n = G.AMB.list.find(q => q.name === '時雨' && q.shop && q.x > -900); if (!n) { if ((k || 0) < 40) G.STORY.later(20, () => sgMark((k || 0) + 1)); return; } if (SC.id !== 'hub_city' || F().shg_tut) return; G.HUB.marks = G.HUB.marks.filter(m => m.id !== 'in5'); G.HUB.marks.push({ id: 'in5', keep: 'hub_city', n, x: n.x, y: n.y, label: '時雨', kind: 'talk', main: true, run: () => G.HUB.shgTut(n) }); }
  function spawnTalkers() { if (NS.length || !G.AMB) return; for (const t of TALK) { if (met(t)) continue; if (t.sg) { sgMark(); continue; } const q = (SC.snap && SC.snap(t.at[0], t.at[1], 'walk', 160)) || t.at;
      G.AMB.add(t.u, q[0], q[1], { hold: 1, name: t.name, qnew: 1, noMerge: 1 }).then(n => { if (!n) return; n.introK = t.k; n.introAt = q; n.x = q[0]; n.y = q[1]; n.px = q[0]; n.py = q[1]; n.pace = 0; NS.push(n);
        if (G.HUB) { G.HUB.marks = G.HUB.marks.filter(m => m.id !== 'in' + t.k); G.HUB.marks.push({ id: 'in' + t.k, keep: 'hub_city', n, x: q[0], y: q[1], label: t.name.replace(/^.*・/, ''), kind: 'talk', main: true, run: () => meet(n, t) }); } }); } }
  function meet(n, t) { if (talking || SUB || F()['introT' + t.k]) return; talking = 1; n.face = H.x < n.x ? -1 : 1; F()['introT' + t.k] = 1; G.SAVE.markDirty(); G.HUB.marks = G.HUB.marks.filter(m => m.id !== 'in' + t.k);
      G.DLG.start(typeof t.lines === 'function' ? t.lines() : t.lines.slice(), () => { const go = () => { talking = 0; if (F().tut9 && left().length) G.STORY.later(8, () => { if (!G.TUT.on) roll(1); }); checkAll(); }; if (t.k === 2 && F().tut9 && !F().tutM) return G.STORY.later(6, () => G.DLG.start(G.LN('tut.med0'), () => G.STORY.later(4, () => G.TUT.med(() => G.STORY.later(6, () => G.DLG.start(G.LN('tut.med9'), go)))))); go(); }); }   /* r3.894.0：蓬庵說完直接開店，教怎麼買藥（身上有 500 錢） */
  G.STORY.introCheck = () => { if (active() && SC.id === 'hub_city') checkAll(); };   /* 時雨教完（52 shgTut）回來問一次 */
  function clearTalkers() { if (G.HUB && G.HUB.marks) G.HUB.marks = G.HUB.marks.filter(m => !/^in\d$/.test(m.id)); for (const n of NS) G.AMB && G.AMB.remove(n); NS.length = 0; }
  function cityStep() { if (G.DLG.active() || talking || SUB) return;
    pin();
    if (!(G.t % 300) && G.AMB && G.AMB.bubble) { const n = NS.find(q => !F()['introT' + q.introK]); if (n) G.AMB.bubble(n, '……', 90); } }
  /* r3.502.0：還沒談的人釘在原位（不會晃走；城裡原本就有的店主也拉過來站好） */
  function pin() { for (const n of NS) { if (F()['introT' + n.introK] || !n.introAt) continue; const [x, y] = n.introAt; if (Math.hypot(n.x - x, n.y - y) > 6) { n.x = x; n.y = y; n.px = x; n.py = y; n.tx = null; n.ty = null; n.path = null; if (n.st === 'walk') n.st = 'idle'; } n.pace = 0; n.hold = 1; } }
  const left = () => TALK.filter(t => !met(t));
  /* 右上主線欄：打招呼進度 */
  const ob0 = G.STORY.objective.bind(G.STORY); G.STORY.objective = function () { if (active() && SC.id === 'hub_city') { if (!F().introCity) { const L = left(), s = '【主線】跟大家打聲招呼 ' + (TALK.length - L.length) + '／' + TALK.length; return s; } return '【主線】回神社休息：往西穿過鳥居'; } return ob0(); };
  /* 右上第二行與箭頭：照進城的順序指下一位 */
  const tg0 = G.STORY.target.bind(G.STORY); G.STORY.target = function () { if (active() && SC.id === 'hub_city' && !F().introCity) { const t = left()[0]; if (t) { const n = t.sg ? (G.HUB.marks.find(q => q.id === 'in5') || {}).n : NS.find(q => q.introK === t.k); return { x: n ? n.x : t.at[0], y: n ? n.y : t.at[1], label: t.name.replace(/^.*・/, ''), how: '下一位：' + t.name.replace(/^.*・/, '') + '，在' + WHERE[t.k] }; } } if (active() && SC.id === 'hub_city') return G.HUB.to('hub_shrine');   /* 都打過招呼：指回神社的出口 */ return tg0(); };
  function checkAll() { if (F().introCity || left().length) return;
    G.STORY.later(30, () => G.DLG.start([...G.LN('283_ch1_intro.13'), act(() => { F().introCity = 1; G.SAVE.markDirty(); })],
      () => G.UI.banner('回神社休息', '往西走，穿過鳥居回到環谷神社'))); }
  /* ---------- 進場 ---------- */
  const en0 = G.STORY.onEnter.bind(G.STORY);
  G.STORY.onEnter = function (id) {
    if (id === 'hub_shrine' && active() && F().introCity) {   /* 回到神社：夜晚 → 翌日 → 原本序幕 */
      /* r3.504.0：這一夜不跑神社的進場流程，前一張圖（城裡／上一輪留在記憶裡）的人物與互動點要先清掉，不然會站在神社裡 */
      G.NPC = G.NPC.filter(n => n && !n.nav && !n.deco && (n.party || n.ally || n.follow || n.comp)); if (G.AMB && G.AMB.list) G.AMB.list.length = 0; if (G.NAV) G.NAV.list = []; if (G.HUB) G.HUB.marks = []; NS.length = 0;
      G.STORY.later(20, () => G.DLG.start([...G.LN('283_ch1_intro.14'),
          ...(F().tsuba ? [] : [...G.LN('283_ch1_intro.15'), act(() => { F().tsuba = 1; G.SAVE.markDirty(); })])],   /* r3.710.0：刀鍔（與鐵心還刀擇一，先到先演） */
        () => subStart(['翌日'], () => { F().introDone = 1; G.SAVE.markDirty(); en0(id); })));
      return; }
    if (id === 'hub_shrine' && active() && !F().introCity) { G.STORY.later(5, () => { SC.trans = { t: 0, to: 'hub_city', at: [810, 880] }; }); return; }   /* 城裡還沒走完：先回城 */
    const r = en0(id); lastId = id;
    if (id === 'hub_city' && active()) { if (F().tut9 && !F().g500) { F().g500 = 1; G.RPG.d().gold += 500; G.SAVE.markDirty(); } if (SC.snap && !SC.walkable(H.x, H.y)) { const q = SC.snap(H.x, H.y, 'walk', 400); if (q) { H.x = q[0]; H.y = q[1]; } }
      if (!F().introSub) subStart(SUBS, () => { if (G.TK && G.TK.LIVE && G.TK.LIVE.on) return;   /* 字幕播到一半進了天下爭霸合戰：不在合戰裡跳，下次進城再播 */ F().introSub = 1; G.SAVE.markDirty(); G.STORY.later(20, () => { if (SC.id === 'hub_city' && active()) roll(0); }); });   /* 卷軸：要找的是哪五個人 */
      G.STORY.later(30, spawnTalkers); }
    else clearTalkers();
    return r; };
  setInterval(() => { try { if (G.mode === 'play' && SC.id === 'hub_city' && active() && !F().introCity) cityStep(); } catch (x) {} }, 100);
  /* r3.501.0：城裡還沒談完 → 往神社的出口走不過去（不切圖），蒼真自己說一句；記住上一個安全位置推回去 */
  let safe = null, sayT = 0;
  const inPortal = p => { const h = G.H; if (p.rect) { const [x0, y0, x1, y1] = p.rect; return h.x >= x0 - 30 && h.x <= x1 + 30 && h.y >= y0 - 30 && h.y <= y1 + 30; }
    const [[lx, ya], [, yb]] = p.line, inY = h.y >= Math.min(ya, yb) - 20 && h.y <= Math.max(ya, yb) + 20; return inY && (p.id === 'west' ? h.x < lx + 40 : h.x > lx - 40); };
  const cp0 = SC.checkPortals.bind(SC);
  SC.checkPortals = function () {
    if (!this.trans && this.id === 'hub_city' && active() && !F().introCity && this.def) { const p = (this.def.portals || []).find(q => q.to === 'hub_shrine');
      if (p && inPortal(p)) { if (safe) { G.H.x = safe[0]; G.H.y = safe[1]; } else G.H.x += p.id === 'west' ? 24 : -24;
        if (!G.DLG.active() && Date.now() - sayT > 6000) { sayT = Date.now(); const lf = left().map(t => t.name.replace(/^.*・/, ''));
          G.DLG.start([...G.LN('283_ch1_intro.16'), say('soma', '（還沒打過招呼：' + lf.join('、') + '）')]); }
        return; }
      safe = [G.H.x, G.H.y]; }
    return cp0(); };
  G.INTRO = { active, subStart, TALK, sub: () => SUB };
}));
