/* ==========================================================================
 * 檔案    : js/270_gdscene.js
 * 版本    : r3.867.0  (2026-12-30)　人物站位、名牌與對話修正；21 位居民換新圖（頭身比例修正，阿紺、平八的娘、阿鈴、阿春、權太、小太郎、小六改用自己的圖，小六加半身像）；神木大小；外傳隊友台詞；測試頁新增立體模型感開關（預設關）
 * 舊版    : r3.861.0  (2026-12-29)　新鏡頭用到全部地圖（第 2～12 章、探索、任務、副本、外傳、守護之龍、終章；城鎮用等比例縮小）；橋的前排欄杆會遮住人、不能站在欄杆上；地面斜線不再有鋸齒、地圖兩端不再有對稱花紋；59 張地圖改名
 * 舊版    : r3.851.0  (2026-12-26)　第七批任務 45 件、獵魔人亞瑟與塞拉（主線、支線、同行）、道場每件一條規則、終章夜晚、擊退任務補怪
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.841.0  (2026-12-25)　出怪改成隨機組合（每章 5～6 組、不連續重複）；第一章擊退赤鬼真的出赤鬼；鐵藏不再混在小怪裡；兩岸城橋未修好前橋上沒有人；外傳士兵會攻擊；白丸守門減傷恢復
 * 舊版    : r3.831.0  (2026-12-23)　首頁全新（赤富士曙光開場、風起楓落、和紙鋪開；四個入口各有對句與轉場）；61 張地圖換成角色比例並重描範圍、出口、遮擋；平板與電腦畫面重新排版、滾輪換視角、介面大小
 * 說明    : 依「外傳與對馬壹岐_地圖總包」各交接文件的擺位表接入（座標＝背景原圖像素、底部中心）。圖檔 a/gd/props/*.webp 以 2 倍顯示尺寸輸出。
 *   物件（全部都有顯示條件，跟劇情走）：
 *   ・G01 河岸荒村：渡船、竹籬、貨車、焦木樁、門板、稻草堆（位置照手機預覽）。
 *   ・G04 幽暗密林：倒木、蕈叢、破港旗、藤幕（位置照手機預覽）。
 *   ・G05 沿岸平原：路障（守住路障後、外傳結束前＝破損；其他＝完好）、營帳、旗竿、燒毀馬車。
 *   ・G06 港口：受襲（外傳結束前）＝陰天疊圖＋斷桅＋沉船＋臨時拒馬、沒有大船；小船找回（gd_boat）＝船長小船；外傳結束＝晴天＋弁財船。
 *     木桶箱堆、漁網架、燈籠一直在。船與水紋成對。
 *   ・G07 海邊崖洞：洞口前後兩層（角色進洞＝畫在岩拱後）、洞內小漁船（找回前）、漂流木、礁石。
 *   ・G08 大船甲板：主桅底座、艙口蓋、木桶堆、船舵、異國旗。
 *   ・G09 白鈴花田：傳送陣（打倒希格倫前＝暗、之後＝亮，神界傳送光移到陣心）、古石碑、白鈴花叢（搖擺）。
 *   ・G10 水晶殿：金色欄杆殘段。G11 奧丁大廳（gd_odin 後）：渡鴉棲木、芙蕾雅商店攤。G12：符文石地標。G16：亡魂燈、枯樹。
 *   ・T01～T06：照「物件裁框與擺位.tsv」的落點與顯示高。T01 弁財船＋泊船水紋。
 *   ・神界傳送光（G10～G12）、妖氣之縫（訓練場）：地上字牌底下畫亮態傳送陣（縮小）。
 *   常駐人物（劇情完成後一直在，劇情步驟要用同一人時先收起）：
 *   ・G05 沿岸平原（守住路障後）：士兵隊長＋士兵 2 人守路障。
 *   ・G01 棧橋、兩岸城渡口：渡船夫（回程／去程改跟他說話，見 267）。
 *   ・G09（外傳結束後）：阿斯蒙德、詩蔻蒂本人站在「阿斯蒙德、詩蔻蒂」點上。
 *   ・T05 樋詰城跡（對馬壹岐結束後）：守城武士的亡魂（平景隆）。
 * 依賴    : 03_actors（drawLoot、OCC 排序）、48_occlude、20_npc（AMB）、53_quest（marks）、225_gaiden（BACK 記號 gdback）、231_gaiden2（gdlight）、232_gd_after（gdasm）、267_gdnpc（MERGE）
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC, A = G.ANIM, F = () => G.SAVE.data.flags, HH = () => G.HERO_H, TK = 1000 / 60;
  const IM = {}; const img = n => { let im = IM[n]; if (!im) { im = IM[n] = new Image(); im.src = 'a/gd/props/' + n + '.webp?v=' + G.VER; } return im.complete && im.naturalWidth ? im : null; };
  const f = k => !!F()[k], nf = k => !F()[k];
  const attacked = () => nf('gd_end'), barBad = () => f('gd_barricade') && nf('gd_end');
  /* [map, img, x, y（底部中心；top＝左上）, 層 ground／sort／front, 條件, 選項] */
  const O = [
    ['G01', 'G01_boat', 1476, 472, 'sort'], ['G01', 'G01_cart', 555, 474, 'sort'], ['G01', 'G01_straw', 842, 510, 'sort'], ['G01', 'G01_door', 709, 448, 'sort'],
    ['G01', 'G01_post', 990, 464, 'sort'], ['G01', 'G01_fence', 1189, 474, 'sort'],
    ['G04', 'G04_log', 630, 447, 'sort'], ['G04', 'G04_shroom', 495, 460, 'sort'], ['G04', 'G04_banner', 1133, 377, 'sort'], ['G04', 'G04_vines', 1397, 342, 'sort'],
    ['G05', 'G05_barr_ok', 971, 509, 'sort', () => !barBad(), { k: .64 }], ['G05', 'G05_barr_bad', 971, 509, 'sort', barBad, { k: .64 }], ['G05', 'G05_tent', 660, 490, 'sort'], ['G05', 'G05_flag', 730, 498, 'sort'], ['G05', 'G05_wagon', 304, 528, 'sort'],
    ['G06', 'G06_overcast', 0, 0, 'ground', attacked, { top: 1, full: 1 }],
    ['G06', 'G06_ship', 1401, 435, 'sort', () => f('gd_end')], ['G06', 'G06_w_ship', 1080, 315, 'sort', () => f('gd_end'), { top: 1, full: 1, sy: 436 }],
    ['G06', 'G06_wreck', 1365, 470, 'sort', attacked], ['G06', 'G06_w_wreck', 1080, 315, 'sort', attacked, { top: 1, full: 1, sy: 471 }],
    ['G06', 'G06_boat', 1300, 477, 'sort', () => f('gd_boat')], ['G06', 'G06_w_boat', 1080, 315, 'sort', () => f('gd_boat'), { top: 1, full: 1, sy: 478 }],
    ['G06', 'G06_mast', 1125, 509, 'sort', attacked], ['G06', 'G06_barr', 967, 556, 'sort', attacked],
    ['G06', 'G06_crates', 415, 509, 'sort'], ['G06', 'G06_net', 1049, 488, 'sort'], ['G06', 'G06_lantern', 784, 502, 'sort', null, { k: .76 }],
    ['G07', 'G07_cave_back', 1044, 263, 'ground', null, { top: 1, full: 1 }], ['G07', 'G07_boat', 1313, 490, 'sort', () => nf('gd_boat')],
    ['G07', 'G07_cave_front', 1044, 263, 'sort', null, { top: 1, full: 1, sy: 512 }], ['G07', 'G07_drift', 383, 521, 'sort'], ['G07', 'G07_reef', 711, 504, 'sort'],
    ['G08', 'G08_helm', 396, 536, 'sort'], ['G08', 'G08_barrels', 476, 532, 'sort'],   /* r3.831.0：換新船圖，主桅底座已畫在圖上 */ ['G08', 'G08_hatch', 940, 593, 'ground'], ['G08', 'G08_flag', 1357, 469, 'sort'],
    ['G09', 'G09_stele', 348, 475, 'sort'],
    ['G10', 'G10_rail', 599, 466, 'sort'], ['G11', 'G10_rail', 599, 466, 'sort'],
    ['G11', 'G11_ravens', 1247, 486, 'sort', () => f('gd_odin')], ['G11', 'G11_stall', 415, 478, 'sort', () => f('gd_odin')],
    ['G12', 'G12_runestone', 416, 484, 'sort'],
    /* G16：亡魂燈、枯樹已畫在背景裡，不另擺 */
    ['T01', 'TO1_captain_ship', 269, 430, 'sort'], ['T01', 'T01_water', 0, 384, 'sort', null, { top: 1, full: 1, sy: 431 }], ['T01', 'TO1_wreck_prow', 887, 435, 'sort'], ['T01', 'TO1_battle_banner', 1270, 426, 'sort'], ['T01', 'TO1_arrowheads', 1096, 523, 'sort'],
    ['T02', 'TO2_moss_lantern', 332, 497, 'sort'], ['T02', 'TO2_fallen_sign', 608, 480, 'sort'], ['T02', 'TO2_sealing_shrine', 1322, 484, 'sort'],
    ['T03', 'TO3_ruined_gate', 302, 615, 'sort'], ['T03', 'TO3_rubble', 1318, 502, 'sort'],
    ['T04', 'TO4_overturned_skiff', 264, 533, 'sort'], ['T04', 'TO4_torn_net', 645, 549, 'sort'], ['T04', 'TO4_sea_wall', 1250, 553, 'sort'],
    ['T05', 'TO5_charred_post', 444, 480, 'sort'], ['T05', 'TO5_grave_markers', 1189, 491, 'sort'], ['T05', 'TO5_guard_spirit', 1095, 539, 'sort', () => f('ts_end') && !qBusy('T05')],
    ['T06', 'TO6_coffin_dais', 1320, 466, 'sort'], ['T06', 'TO6_tomb_arch', 170, 453, 'sort']];
  const BELLS = [[160, 772], [520, 790], [880, 780], [1210, 790], [1500, 770], [1600, 690], [70, 690]];
  /* 任務 id 正在第 a～b 步（b 省略＝a 之後全部） */
  function qAt(id, a, b) { try { const s = G.QST.state(id); return !!(s && !s.done && s.s >= a && (b === undefined || s.s <= b)); } catch (e) { return false; } }
  function qU(map, u) { const Q = G.QST; return !!(Q && Q.L.some(q => { const s = Q.cur(q.id); return s && s.map === map && s.u === u; })) || !!((Q && Q.marks) || []).some(m => !m.dead && m.x > -999 && m.n && m.n.u === u); }
  function qBusy(map) { const Q = G.QST; return !!(Q && Q.L.some(q => { const s = Q.cur(q.id); return s && s.map === map; })); }
  function drawO(o) { const [, n, x, y, , , op] = o, im = img(n); if (!im) return; const ctx = G.ctx, k = (op && op.full) ? 1 : 0.5 * ((op && op.k) || 1), w = im.width * k, h = im.height * k;
    if (op && op.top) ctx.drawImage(im, x, y, w, h); else ctx.drawImage(im, x - w / 2, y - h, w, h); }
  /* 傳送陣（G09 亮／暗；神界傳送光、妖氣之縫用亮態縮小） */
  function portal(x, y, lit, sc) { const im = img(lit ? 'G09_portal_lit' : 'G09_portal_dark'); if (!im) return; const ctx = G.ctx, s = sc || 0.33, w = im.width * s, h = im.height * s;
    ctx.save(); if (lit) ctx.globalAlpha = 0.85 + 0.15 * Math.sin(G.t * 0.06); ctx.drawImage(im, x - 333 * s, y - 132 * s, w, h); ctx.restore(); }
  function bells() { const im = img(G.BOSS && G.BOSS.enc && !G.BOSS.enc.done && G.BOSS.enc.id === 'gd_sigrun' ? 'G09_bell_wilt' : 'G09_bell_sway'); if (!im) return; const fi = Math.floor(G.t / 14) % 4, ctx = G.ctx, s = 0.36;
    for (const [x, y] of BELLS) { const ph = (fi + (x % 4)) % 4; ctx.drawImage(im, ph * 208, 0, 208, 184, x - 103 * s, y - 160 * s, 208 * s, 184 * s); } }
  const on = o => o[0] === SC.id && (!o[5] || o[5]());
  function ground() { for (const o of O) if (on(o) && o[4] === 'ground') drawO(o);
    const HB = G.HUB, M = (HB && HB.marks) || [];
    if (SC.id === 'G09') { portal(1302, 592, f('gd_meadow')); bells(); }
    for (const m of M) if (m.x > -999 && ((m.id === 'gdlight' && SC.id !== 'G09') || (m.id === 'gdback' && SC.id === 'D_TRAIN'))) portal(m.x, m.y, true, 0.2); }
  (function hb(n) { if (!G.drawLoot) { if ((n || 0) < 300) setTimeout(() => hb((n || 0) + 1), 50); return; }
    const d0 = G.drawLoot; G.drawLoot = function () { try { ground(); } catch (e) {} return d0.apply(this, arguments); }; })();
  (function hk() { const OC = G.OCC; if (!OC || !OC.add) return setTimeout(hk, 80); const oa = OC.add.bind(OC);
    OC.add = function (L) { oa(L); for (const o of O) if (on(o) && o[4] === 'sort') L.push({ y: (o[6] && o[6].sy) || o[3], oc: { fn: () => drawO(o) } });
      if (SC.id === 'G09' && gm) L.push({ y: gm.y + 2, oc: { fn: drawG09Pair } }); for (const o of ST) L.push({ y: o.y, oc: { fn: () => drawSt(o) } }); }; })();
  for (const o of O) img(o[1]); ['G09_portal_lit', 'G09_portal_dark', 'G09_bell_sway', 'G09_bell_wilt'].forEach(img);
  /* G09：神界傳送光移到傳送陣中心（亮了以後） */
  setInterval(() => { try { if (SC.id !== 'G09' || !f('gd_meadow')) return; const m = (G.HUB.marks || []).find(q => q.id === 'gdlight'); if (m && m.x !== 1302) { m.x = 1302; m.y = 610; } } catch (e) {} }, 400);
  /* ---------- 常駐人物：自己畫（不經 AMB，避免被其他模組清掉）＋地上記號＝跟他說話 ---------- */
  const talkL = (name, L) => { let i = 0; return () => G.DLG.start([{ who: name, text: L[(i++) % L.length] }]); };
  const ferry = to => () => G.DLG.start([{ who: 'gd_ferryman|渡船夫', text: to === 'G01' ? '要過河嗎？對岸這幾天不太平喔。' : '回對岸？船隨時能開。' }, { choice: [{ label: to === 'G01' ? '往河岸荒村' : '回兩岸城', then: [{ do: () => { SC.trans = { t: 0, to, at: null }; } }] }, { label: '留下', then: [] }] }]);
  const hasBack = () => (G.HUB.marks || []).some(m => m.id === 'gdback' || m.id === 'gdfer');
  const STAND = [
    ['G05', 'n_gd_soldier_cpt', 880, 566, '士兵隊長', () => f('gd_barricade') || qAt('gd_m2', 7), talkL('士兵隊長', ['港口那邊總算穩下來了。……這道路障，我們會一直守著。', '吊橋那天，多虧你們。']), null, 1],
    ['G05', 'n_gd_soldier', 1060, 560, '士兵', () => (f('gd_barricade') || qAt('gd_m2', 7, 8)) && !(G.GDGUARD && G.GDGUARD.on('G05')), talkL('士兵', ['怪物少多了。可是夜裡還是會聽到海那邊有怪聲。', '往港口走大路，往海岸走右邊的岔路。']), null, 1,
      () => (qAt('gd_m3', 2, 2) ? [G.H.x + (G.H.x > 836 ? -120 : 120), G.H.y - 8] : [1060, 560])],   /* 他看到大船那邊的事：到你旁邊來說，說完走回去（原本站在畫面外，只有半身像在講） */
    ['G05', 'n_gd_soldier_gun', 760, 548, '火槍兵', () => (f('gd_barricade') || qAt('gd_m2', 7)) && !(G.GDGUARD && G.GDGUARD.on('G05')), talkL('火槍兵', ['輪班守夜，眼睛都快睜不開了。']), null, 1],
    ['G02', 'n_gd_soldier_cpt', 520, 600, '士兵隊長', () => nf('gd_bridge_broken') && !qAt('gd_m1', 8), talkL('士兵隊長', ['橋這邊交給我們。……那些怪，刀砍下去像砍到冰。']), null, 1, () => (qAt('gd_m1', 5) ? [330, 588] : [520, 600])],   /* 剛到橋頭時他先迎上來說話（原本站在畫面外，只有頭像） */
    ['G02', 'n_gd_soldier', 620, 650, '士兵', () => nf('gd_bridge_broken') && !qAt('gd_m1', 8) && !(G.GDGUARD && G.GDGUARD.on('G02')), talkL('士兵', ['村民先過橋！快！']), null, 1],
    /* r3.489.0：船長、與力改成自己畫的常駐（原本用路人系統生，常被其他模組清掉，只剩地上的字牌）；劇情步驟要用到本人時才收起 */
    ['G06', 'n_gd_captain', 260, 670, '船長', () => !qU('G06', 'n_gd_captain') && !(G.PORTST && G.PORTST.feastOn()), talkL('船長', ['海上的事，問我就對了。', '風向不錯，今天適合出航。']), null, 1],
    ['G06', 'n_gd_magistrate', 930, 560, '與力', () => !qU('G06', 'n_gd_magistrate') && !(G.PORTST && G.PORTST.feastOn()), (L0 => () => { const f = F(); if (f.gd_heiza && !f.gd_heiza2) { f.gd_heiza2 = 1; G.SAVE.markDirty(); return G.DLG.start([{ who: '與力', text: '平左啊……他娘子每天都來問。……這次，我有話可以告訴她了。' }]); } L0(); })(talkL('與力', ['港口的事，我都看著。', '有什麼可疑的人，記得告訴我。'])), null, 1],
    ['G06', 'n_stall_vendor', 190, 545, '雜貨商', () => true, () => G.SHOP && G.SHOP.open('peddler_gdport', { name: '雜貨商' })],
    ['G06', 'n_t_human_townswoman', 500, 548, '旅店老闆娘', () => true, () => G.DLG.start([{ who: '旅店老闆娘', text: '歡迎！走了很遠的路吧。' }, { choice: [{ label: '休息', then: [{ who: '', text: '（在旅店睡了一覺。）' }, { do: () => { const H = G.H; if (H && H.hpMax) H.hp = H.hpMax; G.UI.toast('體力恢復了'); } }] }, { label: '離開', then: [] }] }])],
    ['E01', 'n_ep_marco', 440, 480, '馬可', () => true, () => { const m = (G.HUB.marks || []).find(q => q.id === 'vptrip'); if (m && m.run) m.run(); else G.DLG.start([{ who: '馬可', text: '船長的船停在外面。要走的時候說一聲。' }]); }, 'vptrip', 1],
    ['G01', 'n_gd_ferryman', 1560, 548, '渡船夫', hasBack, ferry('hub_city'), 'gdback'],
    ['hub_city', 'n_gd_ferryman', 1415, 822, '渡船夫', hasBack, ferry('G01'), 'gdback']];
  let ST = [], sid = null;
  function stSync() { try { const HB = G.HUB; if (!HB || !HB.marks || SC.trans) return; if (sid !== SC.id) { sid = SC.id; ST = []; }
      const busy = qBusy(SC.id);
      for (const s of STAND) { if (s[0] !== SC.id) continue; const id = 'gdst_' + s[1] + '_' + s[2], has = HB.marks.find(m => m.id === id), ok = (!busy || s[8]) && s[5]() && !(!/兵/.test(s[4]) && G.NPC.some(n => n && n.name === s[4] && n.x > -900 && !n.evOff));   /* 劇情已經把本人放在這張圖別的位置（海的那邊・與力）→ 常駐的先收起來，不然同一張圖站兩個 */
        if (s[7]) { const bk = HB.marks.find(m => m.id === s[7]); if (bk && ok && bk.x > -999) { bk._gx = bk.x; bk.x = -9999; } else if (bk && !ok && bk._gx && bk.x < -999) { bk.x = bk._gx; bk._gx = 0; } }   /* 原本的字牌收起，改由人物 */
        if (!ok) { if (has) HB.marks = HB.marks.filter(m => m !== has); ST = ST.filter(q => q.id !== id); continue; }
        const w9 = s[9] ? s[9]() : [s[2], s[3]]; if (has && s[9]) { const o9 = ST.find(q => q.id === id), q9 = (SC.snap && SC.snap(w9[0], w9[1], 'walk', 160)) || w9; has.x = q9[0]; has.y = q9[1]; if (o9) { o9.tx = q9[0]; o9.ty = q9[1]; } }
        if (!has) { const q = (SC.snap && SC.snap(w9[0], w9[1], 'walk', 160)) || w9; HB.marks.push({ id, x: q[0], y: q[1], label: s[4], kind: 'talk', main: false, lh: 1.15, run: s[6] }); ST.push({ id, u: s[1], x: q[0], y: q[1] }); } } } catch (e) {} }
  setInterval(stSync, 400);
  /* 一進圖就說話時，常駐的人還沒登記好（每 0.4 秒才登記一次）→ 對話系統以為他不在、又放一個，同一個位置疊兩個；問「誰在場」時先登記一次 */
  (function hs() { if (!G.STAGEHERE) return setTimeout(hs, 200); const s0 = G.STAGEHERE; G.STAGEHERE = function () { stSync(); return s0.apply(this, arguments); }; })();
  function drawSt(o) { let mv = 0; if (o.tx !== undefined) { const dx = o.tx - o.x, dy = o.ty - o.y, d = Math.hypot(dx, dy); if (d > 2) { mv = 1; o.x += dx / d * Math.min(d, 1.9); o.y += dy / d * Math.min(d, 1.9); o.fx = dx < 0; } } const u = A.get(o.u); if (!u) { if (!A.wait || !A.wait[o.u]) Promise.resolve(A.load(o.u)).catch(() => {}); return; } const c = (mv && u.act.walk) || u.act.idle || u.act[Object.keys(u.act)[0]]; if (!c) return;
    const fr = A.frameAt(c, G.t * TK + (mv ? 0 : o.x * 7)), s = SC.depth(o.y); const I = (G.AMB && G.AMB.idx && G.AMB.idx[o.u]) || {}; A.draw(u, fr, o.x, o.y, HH() * (I.r || 1) * s / (u.refH || 130), mv ? o.fx : G.H.x < o.x, 1); }
  /* G09：阿斯蒙德、詩蔻蒂本人 */
  let gm = null;
  setInterval(() => { try { gm = SC.id === 'G09' ? (G.HUB.marks || []).find(m => m.id === 'gdasm' && m.x > -999) || null : null; } catch (e) { gm = null; } }, 300);
  function drawG09Pair() { if (!gm) return; const s = SC.depth(gm.y), ua = A.get('n_gd_asmund_ein') || A.get('n_gd_asmund'); if (!ua) { A.load('n_gd_asmund_ein').catch(() => A.load('n_gd_asmund').catch(() => {})); }
    else { const c = ua.act.idle; if (c) A.draw(ua, A.frameAt(c, G.t * TK), gm.x - HH() * 0.45 * s, gm.y, HH() * 1.02 * s / (ua.refH || 130) * 1.1, G.H.x < gm.x, 1); }
    const un = A.get('b_gd_norns'); if (!un) { Promise.resolve(G.BOSS && G.BOSS.load ? G.BOSS.load('gd_norns') : A.load('b_gd_norns')).catch(() => {}); return; }
    const c = un.act.sku_idle; if (c) { const fr = A.frameAt(c, G.t * TK); A.draw(un, fr, gm.x + HH() * 0.45 * s, gm.y, HH() * 1.08 * s / (c.cell ? c.cell[1] * (c.k || 1) : fr[3]), G.H.x < gm.x, 1); } }
  /* 大船甲板（G08）不放祈願石（企劃沒有；船上） */
  setInterval(() => { try { if (SC.id !== 'G08' || !G.NAV) return; for (const o of G.NAV.list) if (o.save && o.x > -999) o.x = -9999; } catch (e) {} }, 500);
  /* 諸神黃昏・奧丁說明由來（rg_m3 進行中）：芙蕾雅、詩蔻蒂站在奧丁兩側（RAGNAROK_PLAN 第 3 段） */
  const tale = () => { try { return SC.id === 'G11' && (G.QST.active('rg_m3') || G.QST.active('rg_m6') || G.QST.active('gd_m12')); } catch (e) { return false; } };
  (function hk3() { const OC = G.OCC; if (!OC || !OC.add) return setTimeout(hk3, 80); const oa = OC.add.bind(OC);
    OC.add = function (L) { oa(L); if (!tale()) return; const od = { x: 1470, y: 505 };   /* r3.487.0：奧丁坐在王座上（任務生的站立奧丁不畫）→ 兩人站在王座兩側 */
      L.push({ y: od.y, oc: { fn: () => { const s = SC.depth(od.y), fu = A.get('n_gd_freyja'); if (!fu) { A.load('n_gd_freyja').catch(() => {}); } else { const c = fu.act.idle; if (c) A.draw(fu, A.frameAt(c, G.t * TK), od.x - HH() * 0.95 * s, od.y + 6, HH() * s / (fu.refH || 130) * 1.1, false, 1); }
        const un = A.get('b_gd_norns'); if (!un) { Promise.resolve(G.BOSS && G.BOSS.load ? G.BOSS.load('gd_norns') : A.load('b_gd_norns')).catch(() => {}); return; }
        const c = un.act.sku_idle; if (c) { const fr = A.frameAt(c, G.t * TK); A.draw(un, fr, od.x + HH() * 0.95 * s, od.y + 6, HH() * 1.08 * s / (c.cell ? c.cell[1] * (c.k || 1) : fr[3]), true, 1); } } } }); }; })();
  /* 回憶・最終決戰：傳到裂空之丘後直接開打（不放字牌） */
  setInterval(() => { try { if (SC.id !== 'G13' || SC.trans || G.DLG.active()) return; const m = (G.HUB.marks || []).find(q => q.id === 'rgfin'); if (m && m.run && !m._auto) { m._auto = 1; m.x = -9999; G.STORY.later(30, () => m.run()); } } catch (e) {} }, 500);
  G.GDSCENE = { O, STAND, portal, tale };
})();
