/* ==========================================================================
 * 檔案    : js/333_dojo_map.js
 * 版本    : r3.875.0  (2026-12-31)　所有地圖屋簷滴水、室內不再下雨；攻寨守軍看到人就動；道場升段改成只看任務（新增 8 件）、第一次見面重做、劍豪來訪有事做；稱呼修正；怪物分配、第 5 章鬼王加大；河岸町小路
 * 舊版    : r3.867.0  (2026-12-30)　人物站位、名牌與對話修正；21 位居民換新圖（頭身比例修正，阿紺、平八的娘、阿鈴、阿春、權太、小太郎、小六改用自己的圖，小六加半身像）；神木大小；外傳隊友台詞；測試頁新增立體模型感開關（預設關）
 * 舊版    : r3.850.0  (2026-12-26)　道場師父親自傳授：入門與每次升段有對話、示範、當場練習；12 招與招式等級改看段位；熟練度提示修正；定時世界頭目關閉
 * 舊版    : r3.831.0  (2026-12-23)　首頁全新（赤富士曙光開場、風起楓落、和紙鋪開；四個入口各有對句與轉場）；61 張地圖換成角色比例並重描範圍、出口、遮擋；平板與電腦畫面重新排版、滾輪換視角、介面大小
 * 舊版    : r3.828.0  (2026-12-22)　劇情模式水墨：頭目血條全部統一（本傳、外傳、終章、野外頭目、劍豪、龍篇），任務條、提示字、路人說話泡泡換新；修正外傳與終章頭目血條誤用多隻頭目的小字版；窄螢幕血條不再被小地圖蓋住
 * 舊版    : r3.797.0  (2026-12-18)　切磋給職業經驗；升段後老師稽古（招式各 +1 級）
 * 說明    : 一、地圖：T_dojo（本館，D01）、T_dojo_yard（庭院，D02）。河岸町左側掛注連繩大屋門口進本館；本館西＝庭院、南＝河岸町；庭院東＝本館、南＝河岸町。
 *           二、人物（CAST）：玄齋、堅田、鬼塚、千鶴、新八都已是正式動作包（n_dj_<代號>＝地圖人物、dj_<代號>＝敵人圖，r3.702.0 換上）。
 *               之後新人物：python3 tools/pack_unit.py <資料夾> n_<代號>（會讀動作包自己的畫布錨點）→ npcs.json 加一行 → RAT 加身高比例 → CAST 填 npc／foe。
 *           三、事件（全部只看 rpg.dojo，不受測試頁「跳劇情」影響；只有測試頁「道場」區塊會改段位）：
 *               ・第 1 章第 2 張地圖（W_R01_02）：未入門且還沒遇過 → 三個弟子正在打 6 隻妖怪（主角走近再來 4 隻）；打完才對話（期間不生怪），選擇後恢復生怪。
 *               ・入門：鬼塚帶到道場 → 玄齋 → 對新八（入門測試）→ 傳授・入門。
 *               ・傳授（r3.850.0，LESSON）：入門與每次升段後，師父示範、主角當場做出來；中斷或要重看找玄齋。
 *               ・升段試合：找堅田申請；推薦條件（第三、四批任務／劍豪完成前，暫以主角等級代替：初段 15、二段 30、三段 45、四段 60、五段 75；免許皆傳＝劍豪 8 位＋第 11 章）。
 *               ・弟子切磋：找各弟子；打到對方 30% 血結束、主角不會死；戰中弟子喊操作提示。
 *           四、決鬥：單挑（夥伴退場），對手 30% 血＝落敗跪下，主角 30% 血＝輸（不扣東西）。
 * 存檔    : rpg.dojo.met（第 1 章遇過）、rpg.dojo.r（段位）
 * 依賴    : 332_dojo（G.DOJO）、295_newmaps（河岸町）、20_npc（G.AMB）、49_party（DUEL.on solo）、53_quest（QST.load）、05_dialog、02_scene（auto 生怪）
 * ========================================================================== */
'use strict';
(function () {
  const DJ = G.DOJO, H = G.H, SC = G.SC; if (!DJ) return;
  const DM = 'T_dojo', DY = 'T_dojo_yard', KA = 'T_kawagishi', CH1 = 'W_R01_02';
  const say = (who, text) => ({ who, text }), act = fn => ({ do: fn }), HH = () => G.HERO_H, S = y => SC.depth(y), st = () => DJ.st();
  /* DJ.LIVE 維持 false：存檔入門後（rpg.dojo.on＝1）才對該存檔啟用制度，舊存檔不會突然鎖技能 */

  /* ---------- 二、人物 ---------- */
  const CAST = DJ.CAST = {
    gensai: { n: '嶽山玄齋', npc: 'n_dj_gensai', foe: 'dj_gensai', fs: 1, at: [1115, 266], pose: 'seiza' },
    katada: { n: '堅田', npc: 'n_dj_katada', foe: 'dj_katada', fs: 1, at: [700, 640] },
    onizuka: { n: '鬼塚', npc: 'n_dj_onizuka', foe: 'dj_onizuka', fs: 1, at: [600, 520] },
    chizuru: { n: '千鶴', npc: 'n_dj_chizuru', foe: 'dj_chizuru', fs: 1, at: [1000, 460] },
    shinpachi: { n: '新八', npc: 'n_dj_shinpachi', foe: 'dj_shinpachi', fs: 1, at: [740, 520] } };
  const HINT = {
    chizuru: ['打中就馬上按下一招，別等！', '先挑起來，再往下砸！', '招式可以接成一串，三個鍵輪著按看看。'],
    onizuka: ['第二下按住不放——看，招變了吧？', '停一下再按，也會變！', '蓄力的時候不要怕，撐住！'],
    katada: ['奧義條滿了就放，別存著。', '等我出完招再放，才打得到。', '技能有冷卻，按完記得換招式接。'],
    shinpachi: ['鬼塚師兄說，被打之前先閃！', '舉刀架住，再還手！', '被包圍的時候，先往旁邊跑！'],
    gensai: ['慢了。', '眼睛不要看刀，看肩膀。', '……就是這樣。'] };
  const OPEN = { onizuka: '來啊！今天我一定贏！', chizuru: '請指教。', katada: '把你上次的壞習慣改掉了沒有？', shinpachi: '蒼真哥！我想到一招新的！', gensai: '來。' };
  const END = { onizuka: '再來一場！……不了，我腳在抖。', chizuru: '謝謝指教。下次我會贏。', katada: '還行。明天繼續。', shinpachi: '我有沒有進步？有吧？有吧！', gensai: '嗯。' };

  /* 玄齋的敵人圖（同一張圖集，動作改名對應敵人 idle／walk／attack／hit／death） */
  /* 敵人圖：同一張人物圖集，動作改名對應敵人 idle／walk／attack／hit／death（有動作包的人才建） */
  const RAT = { gensai: 0.975, katada: 1, chizuru: 0.9375, shinpachi: 0.8125, onizuka: 1.1 };
  (function regFoe() { if (!G.ENEMY_IDX) return setTimeout(regFoe, 200);
    for (const k in RAT) { const id = 'dj_' + k; if (G.ENEMY_IDX[id]) continue;
      fetch('a/p/n_' + id + '.json?v=' + G.VER).then(r => r.json()).then(j => { const a = j.act;
        G.ENEMY_IDX[id] = { pages: j.pages, vm: j.refH, v2: 1, ratio: RAT[k], act: Object.assign({}, a, { attack: a.atk1, hit: a.hurt, death: a.kneel }) }; }).catch(() => {}); } })();

  /* ---------- 一、地圖 ---------- */
  const SCN = {
    [DM]: { name: '玄武館・本館', w: 1672, h: 941, outer: [[255, 288], [1035, 288], [1035, 296], [1200, 296], [1200, 288], [1428, 288], [1520, 330], [1636, 405], [1636, 842], [1330, 842], [1030, 852], [1030, 941], [640, 941], [640, 852], [330, 842], [32, 842], [32, 420], [150, 360]],   /* r3.729.0：本館換新圖（比例修正），重描可走範圍 */
      obstacles: [], nodes: { south_arrival: [836, 800], west_arrival: [200, 430], center: [836, 560] }, start: [836, 800],
      portals: [{ id: 'south', to: KA, rect: [640, 905, 1030, 941], arrival: [836, 800] }, { id: 'west', to: DY, rect: [36, 330, 150, 425], arrival: [200, 430] }] },
    [DY]: { name: '玄武館・庭院', w: 1672, h: 941, outer: [[250, 505], [262, 486], [365, 478], [500, 468], [600, 460], [700, 453], [1000, 453], [1075, 462], [1240, 474], [1300, 490], [1345, 505], [1398, 514], [1424, 492], [1440, 472], [1465, 458], [1482, 440], [1480, 404], [1535, 402], [1535, 455], [1520, 480], [1492, 500], [1480, 530], [1458, 554], [1490, 566], [1540, 584], [1600, 602], [1622, 622], [1600, 690], [1540, 722], [1500, 748], [1430, 772], [1395, 788], [1095, 788], [1092, 742], [1030, 742], [1026, 941], [655, 941], [650, 742], [592, 742], [585, 786], [290, 786], [282, 752], [205, 742], [205, 650], [165, 640], [110, 622], [85, 600], [110, 584], [160, 580], [200, 558], [236, 536]],
      obstacles: [], nodes: { east_arrival: [1452, 506], south_arrival: [870, 860], center: [800, 560] }, start: [1452, 506],
      portals: [{ id: 'east', to: DM, rect: [1480, 395, 1578, 450], arrival: [1452, 506] }, { id: 'south', to: KA, rect: [692, 900, 1055, 941], arrival: [870, 860] }] } };
  function inPoly(x, y, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
  function reg() { const SS = G.D && G.D.scenes; if (!SS || !SS[KA]) return setTimeout(reg, 200);
    for (const id in SCN) { if (SS[id]) continue; const d = JSON.parse(JSON.stringify(SCN[id])); Object.assign(d, { ch: 0, region: 'wind', town: true, safe: true }); SS[id] = d; if (G.WORLD && G.WORLD.meta) G.WORLD.meta[id] = { ch: 0, region: 'wind', town: true, safe: true };
      const W = G.WALK; if (W && W.M) { const s = 4, w = Math.ceil(d.w / s), h = Math.ceil(d.h / s), m = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (inPoly(x * s + 2, y * s + 2, d.outer)) m[y * w + x] = 1;
        const k = { w, h, s, m, portals: {} }; k.d = W.dist(k.m, k.w, k.h); W.M[id] = k; try { W.apply(id); } catch (x) {} } }
    const P = SS[KA].portals = SS[KA].portals || []; if (!P.find(p => p.id === 'dojo')) P.push({ id: 'dojo', to: DM, rect: [180, 468, 300, 504], arrival: [240, 548] }, { id: 'dojo_yard', to: DY, rect: [-99, -99, -98, -98], arrival: [240, 548] }); }   /* arrival＝在本圖的出現點；dojo_yard 只給庭院回來時定位用 */
  reg();

  /* ---------- 人物站位 ---------- */
  const live = {}; let gen = 0;
  function cast() { if (SC.id !== DM || !G.AMB) return; for (const k in CAST) { if (DJ.away && DJ.away(k)) continue;   /* r3.752.0：跟主角出任務的弟子不在道場 */ if (live[k] === 1 || (live[k] && G.NPC.includes(live[k]))) continue; const c = CAST[k], g = gen; live[k] = 1;   /* 1＝載入中，避免重複生；g＝進圖世代，換圖後才回來的就收掉 */
      G.AMB.add(c.npc, c.at[0], c.at[1], { name: c.n, hold: 1, pace: 0, onTalk: () => talk(k) }).then(n => { if (!n) { delete live[k]; return; } if (SC.id !== DM || g !== gen) { if (g === gen) delete live[k]; G.AMB.remove(n); return; } n.djc = k; n.onTalk = () => talk(k);   /* 67_cast 會把 onTalk 換成委託選單，這裡蓋回來 */ n.face = k === 'gensai' || k === 'katada' ? -1 : 1; if (c.pose) { n.act = c.pose; n.lockAct = c.pose; } if (c.fs !== 1) n.r = (n.r || 1) * c.fs; live[k] = n; }).catch(() => { delete live[k]; }); } }
  function regrid(id) { const d = G.D && G.D.scenes && G.D.scenes[id], src = SCN[id], W = G.WALK; if (!d || !src || !W || !W.M) return; d.outer = JSON.parse(JSON.stringify(src.outer)); d.portals = JSON.parse(JSON.stringify(src.portals)); d.nodes = Object.assign({}, src.nodes);   /* r3.732.0：每次進館都照本檔外框重建可走格（舊快取外框只到地板中段） */
    const s = 4, w = Math.ceil(d.w / s), h = Math.ceil(d.h / s), m = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (inPoly(x * s + 2, y * s + 2, d.outer)) m[y * w + x] = 1;
    const k = { w, h, s, m, portals: {} }; k.d = W.dist(k.m, k.w, k.h); W.M[id] = k; try { W.apply(id); } catch (x) {} if (SC.id === id) { SC.def = d; try { SC.y0 = Math.min(...d.outer.map(p => p[1])); SC.y1 = Math.max(...d.outer.map(p => p[1])); } catch (x) {} } }
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en0(id); gen++; if (id === DM || id === DY) regrid(id); for (const k in live) delete live[k]; for (const k in DJ.GST) delete DJ.GST[k]; GR = []; GRK = ''; GRI = Math.random() < 0.5 ? 0 : 1; for (const k in LF) delete LF[k]; if (id === DM) G.STORY.later(30, cast); if (id === CH1) G.STORY.later(40, ch1); };

  /* ---------- 二之二、道場生活（r3.875.0 重做）----------
   * 每個人都有事做，不再站著等：分成一組一組（單練、對打、教學、下棋、喝茶、打木樁），每組有自己的位置，彼此錯開。
   * 劍豪來訪（340 把人放進 DJ.GST）→ 一定找道場的人一起做事；兩位同時在＝各在一邊，或兩位自己對打。沒有客人＝堅田對鬼塚、千鶴帶新八，過一陣子換組。
   * 一組的內容＝一串動作 gen() → [{ a:{ 誰:動作 }, n:幾格（或看誰的動作長度）, hit:誰打中, say:[誰, 話] }…]，做完再產生下一輪。
   * 主角走近其中一人：那一組停下來，那個人轉過來看主角；走開就接著做。切磋隱藏中不管；傳授中由 LS.c 指揮。 */
  const TALK = { katada: ['腰再低一點。', '刀不要只用手揮。', '呼吸跟著刀走。', '不要停。'], gensai: ['……', '嗯。', '慢了。', '眼睛看肩膀。'] };
  const LIFE = { katada: { pts: [[760, 760], [1000, 700], [560, 700], [880, 420]] }, gensai: { seat: [1115, 266], step: [1115, 330], pts: [[960, 430], [760, 700], [900, 540]] } };
  const GST = DJ.GST = {};   /* 劍豪代號 → 人（340 放） */
  let GR = [], GRT = 0, GRI = 0, GRK = '';
  const who9 = k => { const n = live[k] || GST[k]; return n && n !== 1 && G.NPC.includes(n) ? n : null; };
  const SD = [], one = a => { const L = a.filter(x => !SD.includes(Array.isArray(x) ? x[1] : x)), v = (L.length ? L : a)[Math.floor(Math.random() * (L.length || a.length))], s9 = Array.isArray(v) ? v[1] : v; if (/[^a-z_0-9]/.test(s9)) { SD.push(s9); if (SD.length > 14) SD.shift(); } return v; }, mv3 = k => { const n = who9(k), A = ['atk1', 'atk2', 'atk3'].filter(a => n && hasA(n, a)); return one(A.length ? A : ['idle']); };
  /* 對打：輪流出手，對方架住；偶爾打中；打幾回合互相行禮、喘口氣。sp＝各自的拿手招 */
  const duo = (a, b, sp, L) => () => { const S9 = []; let at = Math.random() < 0.5 ? a : b; for (let i = 0; i < 5; i++) { const df = at === a ? b : a, m = sp[at] && i % 3 === 2 ? sp[at] : mv3(at), ok = Math.random() < 0.2; S9.push({ a: {}, n: 26 + Math.random() * 30 }, { a: { [at]: m, [df]: ok ? '>hurt' : 'guard' }, n: at, hit: at, say: i % 2 === 0 && Math.random() < 0.4 ? one(L) : null }); if (Math.random() < 0.7) at = df; } S9.push({ a: {}, n: 40 }, { a: { [a]: 'bow', [b]: 'bow' }, n: a }, { a: {}, n: 110 }); return S9; };
  /* 教學：師父做一次 → 學的人跟著做 → 師父講一句 */
  const teach = (a, b, mv, L) => () => { const S9 = []; for (const m of mv) S9.push({ a: { [a]: m }, n: a }, { a: {}, n: 24 }, { a: { [b]: mv3(b) }, n: b }, { a: { [a]: 'talk' }, n: 80, say: Math.random() < 0.6 ? one(L) : null }); S9.push({ a: {}, n: 60 }); return S9; };
  const solo = (k, L) => () => { const S9 = []; for (let i = 0; i < 7; i++) S9.push({ a: { [k]: ['atk1', 'atk2', 'atk3'][i % 3] }, n: k }); S9.push({ a: {}, n: 90 + Math.random() * 90, say: Math.random() < 0.4 ? one(L) : null }); return S9; };
  const PROP = n => 'a/p/objs/obj_' + n + '.webp';
  /* 劍豪各自的事：回傳 { 用到誰, 位置, 動作 } 或 null（要的人不在） */
  const VIS = {
    hayashizaki: () => who9('chizuru') && { pos: { hayashizaki: [450, 610, 1], chizuru: [595, 610, -1] }, gen: teach('hayashizaki', 'chizuru', ['iai_draw', 'iai_draw', 'dash_iai'], [['hayashizaki', '先吐氣，再拔。'], ['hayashizaki', '手不要急，它自己會快。'], ['chizuru', '……再一次。'], ['hayashizaki', '收刀也要慢慢來。'], ['chizuru', '慢了半拍。'], ['hayashizaki', '你比我當年快。'], ['hayashizaki', '拔出來之前，先想好要不要拔。']]) },
    bokuden: () => who9('gensai') && { pos: { gensai: [1130, 440, 1], bokuden: [1290, 440, -1] }, prop: [['medicine_tray', 1210, 446, 0.5]], gen: () => [{ a: { gensai: 'seiza', bokuden: 'talk' }, n: 120, say: ['bokuden', one(['你泡的茶，還是一樣苦。', '那個大個子，力氣用太多了。', '你這裡，比以前熱鬧。'])] }, { a: { gensai: 'seiza' }, n: 150 }, { a: { gensai: 'seiza' }, n: 130, say: ['gensai', one(['……你每次都喝完。', '嗯。', '吵。……不過，還好。'])] }, { a: { gensai: 'seiza', bokuden: 'wait' }, n: 220 }] },
    ittosai: () => who9('katada') && { pos: { katada: [770, 660, 1], ittosai: [915, 660, -1] }, gen: duo('katada', 'ittosai', { ittosai: 'kiriotoshi', katada: 'skill' }, [['ittosai', '好。再來。'], ['katada', '……領教。'], ['ittosai', '你的刀很直。人也是。'], ['katada', '還沒完。'], ['ittosai', '典膳要是看到，會想跟你打。'], ['katada', '剛才那一刀，我沒看清楚。']]) },
    togo: () => { let n = 300 + Math.floor(Math.random() * 60); return { pos: Object.assign({ togo: [470, 640, 1] }, who9('shinpachi') ? { shinpachi: [660, 700, -1] } : {}), prop: [['tategi_worn', 566, 642, 0.42]], gen: () => { const S9 = []; for (let i = 0; i < 6; i++) { n++; S9.push({ a: { togo: i % 3 === 2 ? 'tonbo' : 'idle' }, n: 24 }, { a: { togo: i % 3 === 2 ? 'unpyo' : mv3('togo') }, n: 'togo', post: 1, say: who9('shinpachi') && i % 2 ? ['shinpachi', num(n) + '！'] : null }); } if (who9('shinpachi') && Math.random() < 0.35) { n = 0; S9.push({ a: {}, n: 90, say: ['shinpachi', '三百……我剛剛數到哪了？'] }, { a: { togo: 'talk' }, n: 90, say: ['togo', '……重來。'] }, { a: {}, n: 90, say: ['shinpachi', '欸——！'] }); } else S9.push({ a: {}, n: 100 }); return S9; } }; },
    sekishusai: () => who9('shinpachi') && { pos: { shinpachi: [450, 740, 1], sekishusai: [585, 740, -1] }, gen: () => [{ a: {}, n: 40, say: ['shinpachi', one(['看招——！', '這次一定打得到！', '我、我來了喔！'])] }, { a: { shinpachi: one(['atk1', 'atk2']), sekishusai: 'muto' }, n: 'sekishusai', hit: 'shinpachi' }, { a: { shinpachi: 'hurt' }, n: 'shinpachi', say: ['shinpachi', one(['咦？我的刀呢！', '又被拿走了……'])] }, { a: { sekishusai: 'talk' }, n: 110, say: ['sekishusai', one(['在我手上。', '別急。慢慢來，再一次。', '你剛才，先看了我的手。'])] }, { a: { shinpachi: 'bow', sekishusai: 'bow' }, n: 'shinpachi' }, { a: {}, n: 90 }] },
    kojiro: () => (who9('musashi') && !GST.musashi._rest ? { pos: { musashi: [1090, 690, 1], kojiro: [1245, 690, -1] }, gen: duo('musashi', 'kojiro', { kojiro: 'tsubame', musashi: 'nito_x' }, [['kojiro', '今天總算沒有遲到。'], ['musashi', '……我先到的。'], ['kojiro', '再來。還沒分出來。']]) } : who9('onizuka') && { pos: { onizuka: [1090, 690, 1], kojiro: [1245, 690, -1] }, gen: duo('onizuka', 'kojiro', { kojiro: 'tsubame', onizuka: 'skill' }, [['onizuka', '我的刀也很長！'], ['kojiro', '長，不是這樣用的。'], ['onizuka', '再來！'], ['kojiro', '……力氣倒是不小。']]) }),
    musashi: () => (GST.musashi._rest ? { pos: { musashi: [1450, 620, -1] }, gen: () => [{ a: { musashi: 'paint' }, n: 420, say: Math.random() < 0.5 ? ['musashi', one(['……別動。快畫好了。', '……鬼塚，再揮一次。', '……'])] : null }] } : { pos: { musashi: [1450, 620, -1] }, gen: solo('musashi', [['musashi', '……']]) }),
    nobutsuna: () => who9('gensai') && { pos: { gensai: [1130, 440, 1], nobutsuna: [1290, 440, -1] }, prop: [['go_board', 1210, 450, 0.72]], gen: () => [{ a: { gensai: 'seiza', nobutsuna: 'kneel@7' }, n: 200, say: ['nobutsuna', one(['這一步，你想很久了喔。', '不用急。茶還是熱的。'])] }, { a: { gensai: 'seiza', nobutsuna: 'kneel@7' }, n: 170, say: ['gensai', '……還沒想好。'] }, { a: { gensai: 'seiza', nobutsuna: 'kneel@8' }, n: 100 }, { a: { gensai: 'seiza', nobutsuna: 'kneel@7' }, n: 190, say: Math.random() < 0.4 ? ['nobutsuna', '你又輸了。'] : null }, { a: { gensai: 'seiza', nobutsuna: 'kneel@7' }, n: 170, say: Math.random() < 0.6 ? ['gensai', '……再來一盤。'] : null }] } };
  const num = n => { const D = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'], h = Math.floor(n / 100), t9 = Math.floor(n / 10) % 10, o = n % 10; return (h ? D[h] + '百' : '') + (t9 ? D[t9] + '十' : h && o ? '零' : '') + D[o]; };
  /* 沒有客人：兩種分組輪流；看的位置（客人找不到伴）：站在旁邊看，講一句 */
  const watch = (k, x, y, f) => ({ pos: { [k]: [x, y, f] }, gen: () => [{ a: {}, n: 260 }, { a: { [k]: 'talk' }, n: 70 }, { a: {}, n: 200 }] });
  function plan() { const used = {}, out = [], add = g => { if (!g) return false; if (Object.keys(g.pos).some(k => used[k] || !who9(k))) return false; for (const k in g.pos) used[k] = 1; g.m = Object.keys(g.pos); g.S = null; g.i = 0; g.t = 0; out.push(g); return true; };
    const V9 = Object.keys(GST).filter(who9); let w = 0; for (const id of V9.sort((a, b) => (a === 'kojiro' ? -1 : b === 'kojiro' ? 1 : 0))) if (!used[id] && !add(VIS[id] && VIS[id]())) add(watch(id, 1400 - w++ * 160, 760, -1));
    const fr = k => who9(k) && !used[k];
    if (GRI % 2 === 0 && fr('katada') && fr('onizuka')) add({ pos: { katada: [770, 660, 1], onizuka: [915, 660, -1] }, gen: duo('katada', 'onizuka', { katada: 'skill', onizuka: 'skill' }, [['katada', '太用力了。'], ['onizuka', '哈！再來！'], ['katada', '腰，再低。'], ['onizuka', '是！'], ['katada', '你昨天也是這樣輸的。'], ['onizuka', '剛才那下有碰到吧！'], ['katada', '呼吸亂了。'], ['onizuka', '我還沒餓，可以再打！']]) });
    if (GRI % 2 && fr('onizuka') && fr('shinpachi')) add({ pos: { onizuka: [770, 660, 1], shinpachi: [905, 660, -1] }, gen: duo('onizuka', 'shinpachi', { onizuka: 'skill', shinpachi: 'skill' }, [['shinpachi', '鬼塚師兄，慢一點……'], ['onizuka', '擋得好！'], ['shinpachi', '痛……再一次！'], ['onizuka', '眼睛不要閉起來！'], ['shinpachi', '我、我有擋到！'], ['onizuka', '這次換你打我！']]) });
    if (fr('chizuru') && fr('shinpachi')) add({ pos: { chizuru: [595, 600, -1], shinpachi: [445, 620, 1] }, gen: teach('chizuru', 'shinpachi', ['atk1', 'atk2', 'atk3'], [['chizuru', '看腳，不要看刀。'], ['shinpachi', '一、二……啊，反了！'], ['chizuru', '再慢一點。'], ['shinpachi', '這樣嗎？'], ['chizuru', '……有比昨天好。'], ['shinpachi', '真的嗎！'], ['chizuru', '肩膀不要用力。'], ['shinpachi', '千鶴師姐，再做一次給我看！']]) });
    const ALN = { chizuru: [500, 540, -1], onizuka: [1060, 560, 1], shinpachi: [640, 780, 1] }, AT = { chizuru: [['chizuru', '……九十八、九十九。']], onizuka: [['onizuka', '喝！'], ['onizuka', '還有一百下！']], shinpachi: [['shinpachi', '四十一、四十二……'], ['shinpachi', '手好痠……']] };
    for (const k in ALN) if (fr(k)) add({ pos: { [k]: ALN[k] }, gen: solo(k, AT[k]) });
    GR = out; GRT = 2400 + Math.random() * 1200; GRK = keyG(); }
  const keyG = () => Object.keys(CAST).filter(who9).join() + '|' + Object.keys(GST).filter(who9).join();
  const LF = {}, rp = a => a[Math.floor(Math.random() * a.length)];
  const hasA = (n, a) => !!(n.un && n.un.act && n.un.act[a]), durA = (n, a) => { const r = n.un && n.un.act && n.un.act[a]; return r ? r.f.reduce((t, f) => t + (f[6] || 100), 0) : 600; };
  function setA(n, a, loop) { const L = LF[n.djc]; L.fz = undefined; if (!hasA(n, a)) a = hasA(n, 'idle') ? 'idle' : a; if (L.a !== a) { L.a = a; L.ms = 0; L.loop = !!loop; } }
  function walkTo(n, L, x, y, sp) { const dx = x - n.x, dy = y - n.y, d = Math.hypot(dx, dy); if (d < 3) { n.x = x; n.y = y; return true; }
    const v = Math.min(d, sp * S(n.y)); n.x += dx / d * v; n.y += dy / d * v; if (Math.abs(dx) > 2) n.face = Math.sign(dx); setA(n, 'walk', 1); return false; }
  function say1(n, k, p) { if (Math.random() < p && G.AMB.bubble) G.AMB.bubble(n, rp(TALK[k]), 120); }
  const sayG = (k, s9) => { const n = who9(k); if (n && G.AMB.bubble) { G.AMB.bubs = (G.AMB.bubs || []).filter(b => b.n !== n); G.AMB.bubble(n, s9, 130); } };
  function spark(a, b) { if (!a || !b || !G.QSTAGE) return; const k = HH() * S(a.y); G.QSTAGE.play('x2_core', 'fx_hit_blunt', { x: (a.x + b.x) / 2, y: Math.max(a.y, b.y) - k * 0.55, size: k * 0.42, by: 'h', tpf: 2, a: 0.8 }); }
  /* 一組：全部走到位才開始；主角站在誰旁邊，那一組就停 */
  function grpStep(g) { const M = g.m.map(who9), sc = G.QSTAGE && G.QSTAGE.Z && G.QSTAGE.Z.map === DM; if (M.some(n => !n || n._djHide) || sc) { for (const k of g.m) { const n = who9(k); if (n && !n._djHide) setA(n, 'idle', 1); } return; }
    let ok = 1, stop = 0; g.m.forEach((k, i) => { const n = M[i], L = LF[k], [x, y, f] = g.pos[k]; if (Math.hypot(H.x - n.x, (H.y - n.y) * 1.5) < 74 && Math.hypot(n.x - x, n.y - y) < 40) { stop = 1; if (Math.abs(H.x - n.x) > 6) n.face = Math.sign(H.x - n.x); setA(n, hasA(n, 'idle') && !n._rest ? 'idle' : 'paint', 1); return; }
      if (Math.hypot(n.x - x, n.y - y) > 3) { ok = 0; if (n._rest) { n.x = x; n.y = y; } else walkTo(n, L, x, y, 1.5); } else n.face = f; });
    if (stop) { g.m.forEach((k, i) => { if (Math.hypot(H.x - M[i].x, (H.y - M[i].y) * 1.5) >= 74) setA(M[i], g.sit && g.sit[k] || 'idle', 1); }); g.i = 0; g.S = null; g.t = 40; return; } if (!ok) { g.m.forEach((k, i) => { const [x, y] = g.pos[k]; if (Math.hypot(M[i].x - x, M[i].y - y) <= 3) setA(M[i], 'idle', 1); }); return; }
    if (g.t > 0) { g.t--; if (g.t > 0) return; g.i++; } if (!g.S || g.i >= g.S.length) { g.S = g.gen(); g.i = 0; } const s = g.S[g.i]; g.m.forEach((k, i) => { let a = s.a[k] || 'idle'; const n = M[i]; if (a[0] === '>') { const a1 = a.slice(1); setA(n, 'idle', 1); G.STORY.later(20, () => { if (g.S && g.S[g.i] === s && who9(k)) setA(n, a1); }); return; } LF[k].a = ''; LF[k].fz = undefined; if (a.includes('@')) { const [a1, f] = a.split('@'); setA(n, a1); LF[k].fz = +f; return; } setA(n, a, a === 'idle' || a === 'seiza' || a === 'guard' || a === 'paint' || a === 'talk' || a === 'wait' ? 1 : 0); });
    g.t = Math.max(6, Math.round(typeof s.n === 'string' ? durA(who9(s.n), LF[s.n].a) / 16.7 : s.n)); if (s.say && s.say[1]) sayG(s.say[0], s.say[1]);
    if (s.hit && g.m.length > 1) { const [a, b] = M; G.STORY.later(Math.round(g.t * 0.48), () => { if (GR.includes(g) && SC.id === DM) spark(a, b); }); }
    if (s.post && g.prop) { const p = g.PN && g.PN[0]; G.STORY.later(Math.round(g.t * 0.5), () => { if (!p || SC.id !== DM) return; p.jit = 3; spark(M[0], { x: p.x + 40, y: p.y }); G.STORY.later(9, () => { p.jit = 0; }); }); } }
  /* 組裡用的東西（棋盤、茶盤、木樁）：跟著這一組出現、收掉 */
  let PRP = []; function props9() { const want = []; for (const g of GR) { if (!g.prop) continue; if (!g.PN) g.PN = g.prop.map(([n, x, y, wk]) => { const src = PROP(n), k = 'zs_' + src.replace(/\W/g, '_'); G.ASSET.img(k, src).catch(() => {}); return { qsimg: k, x, y, wk, base: 1, face: 1, name: '', deco: 1, hold: true, keep: 1, _evc: 1, _qsKeep: 1, _djp: 1 }; }); want.push(...g.PN); } G.NPC = G.NPC.filter(n => !n._djp || want.includes(n)); for (const p of want) if (!G.NPC.includes(p)) G.NPC.push(p); PRP = want; }
  function lifeStep() { if (SC.id !== DM || G.mode !== 'play') return; const Z9 = LS.on && LS.home && LS.i >= 0;
    for (const k of Object.keys(CAST).concat(Object.keys(GST))) { const n = who9(k); if (!n) continue; n.djc = k; if (n._djHide) { n.alpha = 0; continue; }   /* 正在跟主角比試的人：場邊的那一個一直藏著（原本會慢慢淡入，同一個人站兩個） */ const L = LF[k] || (LF[k] = { a: '', ms: 0, t: 60 + Math.random() * 120, ph: 0, i: 0 }); L.ms += 16.7; L.t--; }
    if (Z9) { for (const k in CAST) { const n = who9(k); if (n && !n._djHide) lsNpc(k, n, LF[k]); } }
    else if (G.E.some(e => !e.ally && !e._dj && !e._djL && !e._djk && e.st !== 'dead' && e.hp > 0)) {   /* 有人打進道場（鐵藏夜襲）：大家停下練習，拿刀對著最近的敵人 */
      for (const k of Object.keys(CAST).concat(Object.keys(GST))) { const n = who9(k); if (!n || n._djHide || n._rest) continue; let b = null, bd = 1e9; for (const e of G.E) { if (e.ally || e.st === 'dead' || !(e.hp > 0)) continue; const d = Math.hypot(e.x - n.x, e.y - n.y); if (d < bd) { bd = d; b = e; } } if (b) n.face = b.x < n.x ? -1 : 1; if (LF[k].a !== 'guard') setA(n, 'guard', 1); } GRK = ''; }
    else { if (keyG() !== GRK) plan(); else if (--GRT <= 0 && !(G.DLG && G.DLG.active())) { GRI++; plan(); } if (G.t % 15 === 0) props9(); for (const g of GR) grpStep(g);
      const inG = k => GR.some(g => g.m.includes(k)), kt = who9('katada'), gs = who9('gensai'); if (kt && !kt._djHide && !inG('katada')) patrol(kt, LF.katada); if (gs && !gs._djHide && !inG('gensai')) master(gs, LF.gensai); }
    /* 套用：動畫時間自己算（反向播起身＝坐下） */
    for (const k of Object.keys(CAST).concat(Object.keys(GST))) { const n = who9(k), L = LF[k]; if (!n || !L || n._djHide) continue; const rec = n.un && n.un.act && n.un.act[L.a]; if (rec) { const T = durA(n, L.a); let m = L.loop || rec.loop ? L.ms % T : Math.min(L.ms, T - 1); if (L.rev) m = T - 1 - m; if (L.fz !== undefined) m = rec.f.slice(0, L.fz).reduce((s9, f) => s9 + (f[6] || 100), 0) + 4;   /* 停在某一格（下棋的跪姿） */ n.act = L.a; n.ms = m; } n.st = 'idle'; n.lockAct = null; } }
  const nearH = n => Math.hypot(H.x - n.x, (H.y - n.y) * 1.5) < 70;
  /* 師範代：走到下一點 → 看著弟子講一句 → 下一點 */
  function patrol(n, L) { const P9 = LIFE.katada.pts; if (nearH(n) || G.DLG.active()) { if (nearH(n) && Math.abs(H.x - n.x) > 6) n.face = Math.sign(H.x - n.x); setA(n, 'idle', 1); L.t = Math.max(L.t, 40); return; }
    if (L.ph === 'stop') { const tg = ['chizuru', 'onizuka', 'shinpachi'].map(who9).filter(Boolean).sort((a, b) => Math.abs(a.x - n.x) - Math.abs(b.x - n.x))[0]; if (tg && Math.abs(tg.x - n.x) > 6) n.face = Math.sign(tg.x - n.x); setA(n, L.t > 90 ? 'talk' : 'idle', 1); if (L.t <= 0) { L.ph = 0; L.i = (L.i + 1) % P9.length; } }
    else { const q = P9[L.i % P9.length]; if (walkTo(n, L, q[0], q[1], 0.55)) { L.ph = 'stop'; L.t = 200 + Math.random() * 160; say1(n, 'katada', 0.6); } } }
  /* 師範：正坐 → 起身 → 下座走一圈看弟子 → 回座 */
  function master(n, L) { const C0 = LIFE.gensai, near = nearH(n), busy = G.DLG && G.DLG.active(); if (L.ph && !/^(seat|up|go|watch|back|sit)$/.test(L.ph)) L.ph = 0; if (!L.ph) { if (Math.hypot(n.x - C0.seat[0], n.y - C0.seat[1]) > 8 && L.sat) { L.ph = 'back'; L.bi = 0; } else { n.x = C0.seat[0]; n.y = C0.seat[1]; L.ph = 'seat'; L.sat = 1; L.t = 1500 + Math.random() * 1500; } }
    if ((near || busy) && L.ph !== 'seat') { if (near && Math.abs(H.x - n.x) > 6) n.face = Math.sign(H.x - n.x); setA(n, 'idle', 1); L.t = Math.max(L.t, 40); return; }
    if (L.ph === 'seat') { if (near || busy) { if (Math.abs(H.x - n.x) > 6) n.face = Math.sign(H.x - n.x); } else n.face = -1; setA(n, 'seiza', 1); if (L.t <= 0 && !busy && !near) { L.ph = 'up'; L.a = ''; } }
    else if (L.ph === 'up') { setA(n, 'stand'); if (L.ms >= durA(n, 'stand')) { L.ph = 'go'; L.i = 0; L.path = [C0.step].concat(C0.pts.slice().sort(() => Math.random() - 0.5).slice(0, 2)); } }
    else if (L.ph === 'go') { const q = L.path[L.i]; if (walkTo(n, L, q[0], q[1], 0.4)) { if (L.i === 0) L.i++; else { L.ph = 'watch'; L.t = 160 + Math.random() * 120; say1(n, 'gensai', 0.4); } } }
    else if (L.ph === 'watch') { setA(n, 'idle', 1); n.face = n.x > 700 ? -1 : 1; if (L.t <= 0) { L.i++; L.ph = L.i < L.path.length ? 'go' : 'back'; } }
    else if (L.ph === 'back') { const q = L.bi ? C0.seat : C0.step; if (walkTo(n, L, q[0], q[1], 0.4)) { if (!L.bi) L.bi = 1; else { L.bi = 0; L.ph = 'sit'; L.a = ''; } } }
    else if (L.ph === 'sit') { setA(n, 'stand'); L.rev = 1; if (L.ms >= durA(n, 'stand')) { L.rev = 0; L.ph = 'seat'; L.t = 2400 + Math.random() * 2400; } } }
  { const as0 = G.AMB.step; G.AMB.step = function () { as0.apply(this, arguments); try { lifeStep(); } catch (x) { console.warn('dojo life', x); } }; }
  /* 稽古掛札：在本館畫出看板（95_board 的 G.SIGN 會依深度排序畫） */
  { const dm1 = G.STORY.drawMarks.bind(G.STORY); G.STORY.drawMarks = function () { if (SC.id === DM && G.SIGN && st().on && st().r >= 0) { const m = (G.HUB && G.HUB.marks || []).find(q => q.id === 'djbd'); if (m) { const B = G.DOJO.board && G.DOJO.board.BD(), fresh = B && B.offer && B.offer.some(o => !o.acc && !o.done); G.SIGN(m.x, m.y, 1.5, fresh ? 1.9 : 0); m.lh = 1.62; } } return dm1.apply(this, arguments); }; }

  /* ---------- 三、對話 ---------- */
  function canRank() { const r = st().r; return r < 0 || r >= 6 || !DJ.req ? [false, '現在沒有事要交代你。'] : DJ.req(r); }   /* 條件與堅田說的話都在 334 */
  DJ.uncast = k => { const n = live[k]; if (n && n !== 1 && G.AMB) G.AMB.remove(n); delete live[k]; };   /* r3.752.0：接下同行任務後，那位弟子馬上離開道場 */
  function talk(k) { if (LS.on || DU.on) return; const o = st(), r = o.r; { const af = r >= 0 && DJ.after && DJ.after(k); if (af) return G.DLG.start(af, () => G.STORY.later(1, () => talk(k))); }   /* r3.752.0：後日談 */
    if (r < 0) { if (k === 'onizuka') return G.DLG.start([say('鬼塚', '喔！你來了！要入門的話，我帶你去見師範！'), { choice: [{ label: '入門', then: [act(() => G.STORY.later(1, entry))] }, { label: '再想想', then: [say('鬼塚', '想通了再來找我！')] }] }]);
      const T = { gensai: '……', katada: '還不是門下的人，就別在道場裡亂走。', chizuru: '要入門，找鬼塚。', shinpachi: '你要入門嗎？鬼塚師兄在那邊！' }; return G.DLG.start([say(id(k), T[k])]); }
    const L = DJ.qOpts ? DJ.qOpts(k) : [];   /* 334：委託／回報 */
    if (k === 'katada') { const [ok, why] = canRank(); L.push({ label: '申請升段', then: [act(() => G.STORY.later(1, () => ok ? rankUp() : G.DLG.start([say('堅田', r >= 6 ? '你已經免許皆傳了。' : why)])))] }); }
    if (k === 'gensai' && G.CMB2 && G.CMB2.lesson) L.push({ label: '稽古・普攻的三條路', then: [say('玄齋', '普攻不是只有一條路。連點、壓住、停半拍——三種按法，三種刀。'), say('玄齋', '不用對手。對著空氣出刀就好。'),
      act(() => G.STORY.later(1, () => G.CMB2.lesson(() => { G.SAVE.data.flags.dj_brLesson = 1; G.SAVE.markDirty(); G.DLG.start([say('玄齋', '……三條路都走過了。'), say('玄齋', '壓住的，重；停一下的，快。看場面選。')]); })))] });   /* r3.715.0 */
    if (k === 'gensai') { const T = DJ.RANKN.slice(0, r + 1).map((t, i) => i).filter(i => LESSON[i]), nx = T.find(i => !o.ls[i]); if (nx !== undefined) L.unshift({ label: '接著學・' + DJ.RANKN[nx], then: [act(() => G.STORY.later(1, () => lesson(nx)))] }); else if (T.length) L.push({ label: '再教我一次', then: [say('玄齋', '……想從哪裡開始？'), { choice: T.slice().reverse().map(i => ({ label: DJ.RANKN[i], then: [act(() => G.STORY.later(1, () => lesson(i)))] })) }] });   /* r3.850.0：師父的傳授（中斷的接著學、學過的可以重看） */
      L.push({ label: '心得', then: [act(() => G.STORY.later(1, openKG))] }); L.push({ label: '劍豪再戰', then: [act(() => G.STORY.later(1, () => DJ.rpage ? DJ.rpage() : G.DLG.start(DJ.rematch ? DJ.rematch() : [say('玄齋', '……還沒有你能請來的人。先去外面走走吧。')])))] });   /* r3.752.0：改開再戰頁 */   /* 336 接手 */ }
    if (k !== 'gensai' || r >= 5) L.push({ label: '切磋', then: [act(() => G.STORY.later(1, () => spar(k)))] });
    L.push({ label: '離開', then: [] });
    G.DLG.start([say(id(k), k === 'gensai' ? '……什麼事。' : k === 'katada' ? '稽古不能停。有什麼事？' : k === 'onizuka' ? '蒼真！今天也來打一場嗎！' : k === 'chizuru' ? '……有事嗎？' : '蒼真哥！'), { choice: L }]); }
  const id = k => k === 'gensai' ? '玄齋' : CAST[k].n;
  function openKG() { try { const M = G.MENU; M.show(); M.goto('修練'); const n = M.OPTS['修練'].list().length; M.sel.tcat = n - 1; } catch (x) {} }

  /* ---------- 入門 ---------- */
  function entry() { if (SC.id !== DM) { G.HUB.travel(0, '鬼塚領著你們走進了玄武館……', [], DM); G.STORY.later(140, entry); return; }
    G.DLG.start([say('鬼塚', '師範！我帶了一個人來！'), say('玄齋', '……聽見了。不用那麼大聲。'), say('玄齋', '你叫什麼名字？'), say('蒼真', '蒼真。'), say('玄齋', '那把刀，是你的？'),
      say('蒼真', '家裡傳下來的。'), say('玄齋', '……嗯。新八，你跟他打一場。'), say('新八', '欸？我？'), say('玄齋', '用木刀。蒼真，你也用木刀。打到誰先站不穩為止。'), say('千鶴', '（小聲）師範是想看你怎麼對付比你弱的人。'),
      act(() => duel([{ k: 'shinpachi', lv: -3, h: 0.5, a: 0.6 }], won => won ? G.DLG.start([say('新八', '哇啊……我連碰都碰不到……'), say('玄齋', '你剛才有好幾次可以直接打倒他，你都收手了。為什麼？'), say('蒼真', '他是小孩。'),
        say('玄齋', '……那就好。刀很快的人很多，知道什麼時候不用砍的人很少。'), say('玄齋', '今天起，你是玄武館的人。先從最基本的學起。'),
        act(() => { const o = st(); o.on = 1; o.r = Math.max(o.r, 0); o.met = 1; G.SAVE.markDirty(); G.RPG.recalc && G.RPG.recalc(); G.UI.banner('玄武館　入門', ''); }),
        say('堅田', '我是師範代堅田。之後的稽古由我負責。偷懶的話，我會讓你知道。'), say('新八', '蒼真哥，你剛才好強！之後教我好不好？')], () => G.STORY.later(50, () => lesson(0))) : G.DLG.start([say('玄齋', '……再來一次。')]), '入門測試')) ]); }

  /* ---------- 升段試合 ---------- */
  const RK = [
    { f: [{ k: 'chizuru', h: 0.8, a: 0.8 }], pre: [say('堅田', '你最近出去辦了不少事。師範說可以讓你試初段了。'), say('千鶴', '對手是我。不要以為我是女的就會讓你。')],
      post: [say('千鶴', '……哼。比之前像樣多了。'), say('玄齋', '初段。從今天起，你可以陪新八練習了。'), say('新八', '真的嗎！')] },
    { f: [{ k: 'onizuka', h: 1.0, a: 1.0 }], pre: [say('鬼塚', '終於輪到我了！我等這天很久了！'), say('堅田', '鬼塚，不准用全力把地板打穿。上次修了三天。')], post: [say('鬼塚', '哈哈哈！好痛！可是好爽快！'), say('玄齋', '二段。')] },
    { f: [{ k: 'katada', h: 1.2, a: 1.1 }], pre: [say('堅田', '我不會手下留情。你要是輸了，下個月的掃除全歸你。'), say('新八', '蒼真哥加油！地板很大喔！')], post: [say('堅田', '……可以。三段，名副其實。')] },
    { f: [{ k: 'katada', h: 0.9, a: 1.0 }, { k: 'onizuka', h: 0.9, a: 1.0 }], pre: [say('玄齋', '四段，兩個一起上。'), say('鬼塚', '欸？師範，這樣不公平吧——對他不公平！'), say('玄齋', '真正的戰場，沒有人會排隊等你。'), say('堅田', '鬼塚，左邊。'), say('鬼塚', '好！')],
      post: [say('鬼塚', '兩個打一個，還輸了……'), say('堅田', '這種事不用說出來。'), say('玄齋', '四段。')] },
    { f: [{ k: 'gensai', lv: 6, t: 'ch', h: 0.7, a: 1.0 }], pre: [say('玄齋', '今天我來。'), say('千鶴', '（小聲）師範已經五年沒有親自下場了……'), say('玄齋', '我只用七成。你要是連七成都接不住，就回去再練。')],
      post: [say('玄齋', '……五段。'), say('鬼塚', '師範流汗了！我第一次看到師範流汗！')] },
    { f: [{ k: 'gensai', lv: 12, t: 'ch', h: 1.0, a: 1.2 }], pre: [say('玄齋', '今天，我用全力。'), say('千鶴', '師範……'), say('玄齋', '蒼真。你第一次來的時候，我問你那把刀是誰的。你說是家裡傳下來的。'),
      say('玄齋', '我年輕的時候，跟著師父去過一次環谷神社。那裡的老神主給我們看過一把刀的刀路圖。'), say('玄齋', '說是三百年前，守在神社的一個劍士留下來的。'), say('玄齋', '你揮刀的方式，跟那張圖一模一樣。'),
      say('玄齋', '我不知道那個劍士是誰。可是我知道，他的刀，是守人的刀。'), say('玄齋', '來。讓我看看，你守得住什麼。')],
      post: [say('玄齋', '……我輸了。'), say('玄齋', '蒼真。免許皆傳。'), say('玄齋', '從今天起，你可以教別人了。'), say('新八', '蒼真哥！第一個徒弟是我！'), say('鬼塚', '喂！我先來的！'), say('千鶴', '……恭喜。'),
        say('堅田', '掃除的事，我會幫你跟新八說，以後他負責。'), say('新八', '欸——！')], note: '可以轉職劍聖' }];
  const guest = () => { if (!(G.QSTAGE && G.QSTAGE.Z)) return false; G.DLG.start([say('堅田', '先等一下。有客人。')]); return true; };   /* 陌生人來訪的那段還在演：演完再開始 */
  function rankUp() { const o = st(), r = o.r, R = RK[r]; if (!R || guest()) return;
    G.DLG.start(R.pre.concat([act(() => duel(R.f.map(q => ({ k: q.k, lv: (q.lv || 0) + r })), won => {
      if (!won) return G.DLG.start([say('堅田', '起來。輸一次，不會死。準備好了再來申請。')]);
      G.DLG.start(R.post.concat([act(() => { o.r = r + 1; G.SAVE.markDirty(); G.RPG.recalc && G.RPG.recalc(); G.UI.banner('玄武館　' + DJ.RANKN[o.r], R.note || ''); })]), () => G.STORY.later(110, () => lesson(r + 1))); }, DJ.RANKN[r + 1] + '試合'))])); }
  /* ---------- 傳授（r3.850.0） ----------
   * 入門與每次升段後接著演：對話 → 師父示範 → 主角當場做出來 → 師父講道理 → 學會。對話中世界是停的，所以示範與練習都在對話之間。
   * 內容表 LESSON[段位]()＝步驟陣列：['say',台詞]｜['demo',誰,[動作…]]｜['mv',誰,[招式代號…]] 對著誰練｜['eye',幾顆] 打下新八打過來的桃子｜['muto',誰,幾次] 無刀取｜
   * ['sk',誰] 這一段的技／奧義｜['copy'] 新八跟著學｜['back',誰] 往後退一步。招式依目前武器（mv.r＝這一段教的），六把武器共用一份台詞。
   * 練習時按鍵暫時換成正在教的招（W.lsn，不動存檔）；走出道場＝中斷，之後找玄齋接著學。rpg.dojo.ls[段位]：1 拿過獎勵、2 看過。 */
  const LS = DJ.LS = { on: 0, c: {}, fd: null }, W0 = () => G.WPN, MVN = id => (W0().cur().MV[id] || {}).n || '', mvR = r => W0().cur().mv.filter(m => m.r === r).map(m => m.id);
  const skR = r => { const L = W0().cur().sk; return r === 5 ? L.find(s => s.t === '奧義') : r <= 3 ? L.filter(s => s.t !== '奧義')[r] : null; }, q2 = L => L.map(i => '「' + MVN(i) + '」').join('，'), sam = (who, t) => DJ.samu() ? [say(who, t)] : [];
  const bare = () => !((G.LEON && G.LEON.on && G.LEON.on()) || (G.BEAST && G.BEAST.on && G.BEAST.on()));   /* 里歐外觀、魔獸化沒有這些招：只看示範 */
  const LESSON = [
    /* 入門：心眼、連段、技 1 */
    () => [['say', [say('玄齋', '剛才那一場，你一直盯著新八的刀。'), say('蒼真', '不看刀，怎麼擋？'), say('玄齋', '只盯著刀，旁邊飛來的東西就看不到了。新八，籃子拿來。'), say('新八', '來了！早上剛買的桃子！'), say('鬼塚', '喂！那是我的點心！'),
        say('玄齋', '新八會把桃子打過去。你一邊揮刀，一邊把它打下來。'), say('玄齋', '不要等飛到眼前才動。手先動，它自己會撞上來。')]],
      ['eye', 3],
      ['say', [say('新八', '三顆都打到了！蒼真哥好厲害！'), say('玄齋', '這叫心眼。箭也好，石頭也好，只要你正在出手，身體就會自己把它打掉。'), say('玄齋', '現在的你，十次大概只中一次。練久了，就每次都會。'), say('鬼塚', '……我的桃子，全變成兩半了。'), say('千鶴', '撿起來洗一洗，還是能吃。'),
        say('千鶴', '換我。你第一下很好，可是打完就停了。'), say('蒼真', '要接著打？'), say('千鶴', '不只手要接，腳也要跟著走。看好。')]],
      ['demo', 'chizuru', ['atk2', 'atk3']],
      ['say', [say('千鶴', q2(mvR(0)) + '。這兩招，都是接在第一下後面的。'), say('千鶴', '換你。對著我來，不用客氣。')]],
      ['mv', 'chizuru', mvR(0)],
      ['say', [say('千鶴', '……還行。腳再快一點。'), say('千鶴', '第一下打中了，就馬上接。別給對方站穩的時間。'), say('堅田', '還有一招，「' + skR(0).n + '」。這招用完要喘口氣，才能再用。看準了再出。')]],
      ['sk', 'katada'],
      ['say', [say('堅田', '可以。明天天亮以前，來掃地。'), say('新八', '蒼真哥，掃地要比太陽早喔！')]]],
    /* 初段：收尾、技 2 */
    () => [['say', [say('堅田', '先讓我看看，千鶴教你的有沒有忘記。「' + MVN(mvR(0)[0]) + '」，做一次。')]],
      ['mv', 'katada', mvR(0).slice(0, 1)],
      ['say', [say('堅田', '腳有跟上。好。'), ...sam('堅田', '第一步也踏得比以前遠了。就是這樣，別縮回去。'), say('堅田', '可是你打完最後一下，就站在那裡發呆。'), say('堅田', '對方還沒倒，挨打的就是你。'), say('蒼真', '最後一下，要打到他站不起來。'), say('堅田', '對。所以收尾要比前面都重。看我做一次。')]],
      ['demo', 'katada', ['atk3', 'skill']],
      ['say', [say('堅田', q2(mvR(1)) + '。各一百次。'), say('蒼真', '……現在？'), say('堅田', '今天先各做一次。剩下的明天補。')]],
      ['mv', 'katada', mvR(1)],
      ['say', [say('堅田', '打完不要看自己的刀，看對方倒了沒有。'), say('堅田', '起手，接上，收尾。三下連著出，才算一套。'), say('千鶴', '……我就是輸在他最後那一下。'), say('堅田', '還有這招，「' + skR(1).n + '」。')]],
      ['sk', 'katada'],
      ['say', [say('堅田', '記住了就去練。新八，你也來。'), say('新八', '我、我只是在看而已啊……')]]],
    /* 二段：連段、技 3 */
    () => [['say', [say('鬼塚', '蒼真！二段了！今天換我教！'), say('堅田', '先把收尾做一次給他看。')]],
      ['mv', 'onizuka', mvR(1).slice(0, 1)],
      ['say', [say('鬼塚', '哇，好重！那我就不客氣了！'), ...sam('堅田', '收尾之後，你沒有馬上鬆掉。很好，那一刻最容易挨打。'), say('鬼塚', '蒼真，你知道力氣為什麼會跑掉嗎？因為腳沒踩！要用整個腳掌踩下去！'), say('堅田', '……鬼塚，地板。'), say('鬼塚', '我很小力了啦！看好，我踩兩次！')]],
      ['demo', 'onizuka', ['atk2', 'skill']],
      ['say', [say('鬼塚', q2(mvR(2)) + '！一邊走一邊打，停下來就輸了！'), say('鬼塚', '來！往我這裡打！')]],
      ['mv', 'onizuka', mvR(2)],
      ['say', [say('鬼塚', '對對對！就是這樣！再踩大力一點也沒關係！'), say('堅田', '有關係。'), say('鬼塚', '還有這招，「' + skR(2).n + '」！我學了半年，師兄你一定比我快！')]],
      ['sk', 'onizuka'],
      ['say', [say('鬼塚', '……一次就會了？我那半年算什麼啊！'), say('新八', '鬼塚師兄是因為一直踩破地板，停下來修，才練那麼久的。'), say('鬼塚', '新八！')]]],
    /* 三段：收尾、技 4 */
    () => [['say', [say('堅田', '三段。先來一次「' + MVN(mvR(2)[0]) + '」。')]],
      ['mv', 'katada', mvR(2).slice(0, 1)],
      ['say', [...sam('堅田', '一路接下來，你的氣勢整個起來了。記住那個感覺。'), say('堅田', '前面教的，你都會了。可是會，跟用得出來，是兩回事。'), say('堅田', '我年輕的時候，同一招對著木樁打三百次。第一百次會累，第兩百次會煩。'), say('新八', '第三百次呢？'), say('堅田', '手會自己動。遇到危險，先動的是手，不是腦袋。'),
        say('堅田', '接下來這兩招，學會的人不多。大家都是練到第兩百次就跑了。'), say('鬼塚', '……你看我幹嘛。')]],
      ['demo', 'katada', ['skill', 'atk3']],
      ['say', [say('堅田', q2(mvR(3)) + '。來。')]],
      ['mv', 'katada', mvR(3)],
      ['say', [say('新八', '蒼真哥，我幫你數！還有兩百九十九次！'), say('堅田', '最後一招，「' + skR(3).n + '」。')]],
      ['sk', 'katada'],
      ['say', [say('堅田', '我能教你的招式，到這裡就全部了。'), say('蒼真', '謝謝。'), say('堅田', '……剩下的，去問師範。掃除還是你的。')]]],
    /* 四段：無刀取、架勢 */
    () => [['say', [say('玄齋', '兩個人一起上，你都沒有退。那就可以教你了。'), say('玄齋', '對方砍過來的時候，你會怎麼做？'), say('蒼真', '擋，或者躲。'), say('玄齋', '還有一個辦法。迎上去。'), say('玄齋', '他要砍到你，得先把手伸出來。你比他早一點到，他那一刀就沒了。'), say('堅田', '我來當對手。我會真的打，別閉眼睛。'), say('玄齋', '看他的肩膀。肩膀一動，就出手。')]],
      ['muto', 'katada', 2],
      ['say', [say('堅田', '……手都麻了。'), say('玄齋', '這就是無刀取。'), say('玄齋', '不要每一刀都想這樣接。接完一次，自己的手也會麻，要緩一下。'), say('千鶴', '師範教了你怎麼迎上去。我教你另一半，什麼時候該等。'), ...sam('千鶴', '你閃得很準。我一出手，你就不在那裡了。閃開之後那一下，最容易打中。'),
        say('千鶴', '「' + MVN(mvR(4)[0]) + '」。架好，等我出手。')]],
      ['mv', 'chizuru', mvR(4)],
      ['say', [say('千鶴', '……被你彈開了。我居然沒發現，你是在等我。'), say('千鶴', '對方比你急的時候，就用這個。'), say('新八', '一個教往前，一個教別動……蒼真哥，你不會搞混嗎？'), say('蒼真', '會。所以要練。')]]],
    /* 五段：奧義 */
    () => [['say', [say('玄齋', '我先出一刀。你接給我看。')]],
      ['muto', 'gensai', 1],
      ['say', [say('玄齋', '嗯。沒有忘。'), ...sam('玄齋', '你快輸的時候，出手反而更重。很少有人做得到。'), say('玄齋', '那就剩最後一樣東西了。奧義。'), say('玄齋', '把全身的力氣，用在一次出手上。'), say('蒼真', '很難嗎？'), say('玄齋', '出手不難。難的是出手之前，每個人都會先吸一口氣。對手看得出來。'),
        say('玄齋', '所以要把那口氣藏起來。吸的時候，手已經出去了。'), say('千鶴', '師範，您站在那裡太近了！'), say('玄齋', '沒事。來。')]],
      ['sk', 'gensai'],
      ['back', 'gensai'],
      ['say', [say('鬼塚', '師範往後退了……我第一次看到！'), say('玄齋', '……我沒看到你吸氣。'), say('玄齋', '「' + skR(5).n + '」。這一招，以後就是你的了。'), say('玄齋', '氣沒有攢滿的時候，別勉強。勉強出來的，傷不了人。')]]],
    /* 免許皆傳：教新八 */
    () => [['say', [say('玄齋', '我沒有東西可以教你了。'), say('玄齋', '所以最後一課，換你教。新八，過來。'), say('新八', '欸！蒼真哥要教我了嗎！'), say('蒼真', '……我不會教人。'), say('玄齋', '做給他看就好。'), say('鬼塚', '我來當靶子！'), say('蒼真', '新八，看好。我做一下，你跟著做一下。')]],
      ['copy', 'onizuka', 0],
      ['say', [say('新八', '最後那一下，腳會打結……'), say('蒼真', '腳。用整個腳掌踩下去。'), say('鬼塚', '那是我教的！'), say('蒼真', '再一次。')]],
      ['copy', 'onizuka', 1],
      ['say', [say('新八', '我會了！師範，您看到了嗎！'), say('玄齋', '看到了。'), say('玄齋', '蒼真。你剛才教他的，是鬼塚教你的。鬼塚的，是我教的。'), say('玄齋', '我的，是我師父教的。就這樣一個傳一個，傳到你手上。'), say('玄齋', '以後要傳給誰，你自己決定。'), say('蒼真', '……謝謝師範。'), say('新八', '蒼真哥，明天也要教我喔！')]]]];
  DJ.LESSON = LESSON;
  const HL = { chizuru: ['腳跟上。', '再來。', '別停。'], onizuka: ['來啊！', '往我這裡打！', '踩下去！'], katada: ['別發呆。', '再一次。', '手不要停。'], gensai: ['……來。', '不急。'], shinpachi: ['下一顆！', '看這顆！', '嘿！'] };
  const NPCx = k => { const n = live[k]; return n && n !== 1 && G.NPC.includes(n) ? n : null; }, LK = () => HH() * S(H.y), cueLS = k => { try { G.CMB2 && G.CMB2.cue && G.CMB2.cue(k); } catch (x) {} };
  const pushN = (k, dx) => { const n = NPCx(k), c = LS.c[k]; if (n && c && SC.walkable(n.x + dx, n.y)) { n.x += dx; c.X = n.x; } };
  const talkB = (k, t) => { const n = NPCx(k); if (n && G.AMB.bubble) { G.AMB.bubs = (G.AMB.bubs || []).filter(b => b.n !== n); G.AMB.bubble(n, t, 100); } };
  const actN = (k, a, cb, loop) => { const c = LS.c[k] || (LS.c[k] = {}); c.a = a; c.cb = cb || null; c.loop = loop; c.st = 1; }, goN = (k, x, y, f, sp) => { const c = LS.c[k] || (LS.c[k] = {}); c.to = [x, y]; c.f = f; c.sp = sp || 1.7; };
  /* 每格由 lifeStep 呼叫：傳授中，人物照 LS.c 走位、做動作 */
  function lsNpc(k, n, L) { const c = LS.c[k] || (LS.c[k] = {}); if (c.X !== undefined) { n.x = c.X; n.y = c.Y; }   /* 站位自己記：路人系統每隔一陣會把人放回原本的位置 */ if (c.to) { const ok = walkTo(n, L, c.to[0], c.to[1], c.sp); c.X = n.x; c.Y = n.y; if (!ok) return; c.to = null; if (c.f) n.face = c.f; } else if (c.X === undefined) { c.X = n.x; c.Y = n.y; }
    if (c.st) { c.st = 0; L.a = ''; } if (c.a) { setA(n, c.a, c.loop); if (!c.loop && L.ms >= durA(n, L.a)) { const f = c.cb; c.a = null; c.cb = null; if (f) f(); } } else { setA(n, 'idle', 1); if (!c.f && Math.abs(H.x - n.x) > 6) n.face = Math.sign(H.x - n.x); } }
  /* 隱形木人：跟著陪練的人，讓招式有目標可打、有打擊感，不會扣血 */
  function doll(k) { const n = NPCx(k); if (LS.e && LS.ek === k) return; undoll(); if (!n) return; const e = G.spawnOni(n.x, n.y, 0, Math.max(1, G.RPG.d().lv || 1), CAST[k].foe); if (!e) return; Object.assign(e, { hwObj: 'dj', _djL: k, noDrop: 1, noExp: 1, name: CAST[k].n, alpha: 0, delay: 0 }); LS.e = e; LS.ek = k; }
  function undoll() { if (LS.e) { const i = G.E.indexOf(LS.e); if (i >= 0) G.E.splice(i, 1); } LS.e = null; LS.ek = null; }
  /* 練習中的按鍵：只有正在教的招 */
  function keys(o) { const W = W0(); W.lsn = null; const sl = W.slots(), K3 = [0, 1, 2].map(i => { const v = (o.K && o.K[i]) || []; return [v[0] || null, v[1] || null, v[2] || null]; }); W.lsn = { A: o.A || null, B: null, C: K3.map(v => v[0]), K: K3, M: sl.M }; H.chainSt = null; H.chainBuf = null; }
  function lesson(r, cb) { if (LS.on || SC.id !== DM || guest()) return; LS.on = 1; LS.r = r; LS.cb = cb; LS.i = -1; LS.c = {}; LS.goal = null; LS.qi = G.RPG.d().qi; LS.wid = W0().curId(); LS.t = 0; DJ.lsn = 1; H.chainSt = null;
    G.DUEL.on = { solo: 1, map: SC.id, downs0: 1e9 }; try { G.PARTY.sync(); } catch (x) {}
    const place = () => { H.x = 700; H.y = 660; H.face = 1; const k = LK(), T = [[1.9, 0], [0.72, -88], [-0.45, -98], [-1.55, -62], [-2.5, -4]], M = { 0: ['shinpachi', 'gensai', 'chizuru', 'onizuka', 'katada'], 1: ['katada', 'gensai', 'chizuru', 'onizuka', 'shinpachi'], 2: ['onizuka', 'gensai', 'chizuru', 'katada', 'shinpachi'], 3: ['katada', 'gensai', 'chizuru', 'onizuka', 'shinpachi'], 4: ['katada', 'gensai', 'chizuru', 'onizuka', 'shinpachi'], 5: ['gensai', 'katada', 'chizuru', 'onizuka', 'shinpachi'], 6: ['onizuka', 'gensai', 'chizuru', 'katada', 'shinpachi'] }[r];
        LS.home = {}; M.forEach((c, i) => { let [dx, dy] = T[i];   /* 旁觀的人站左邊與後面，不被右上的小地圖、右下的按鍵蓋住 */ if (r === 0 && c === 'shinpachi') dx = 3.6; if (r === 6 && c === 'shinpachi') { dx = -0.15; dy = 62; } LS.home[c] = [H.x + dx * k, H.y + dy]; const n = NPCx(c), L = LF[c] || (LF[c] = { a: '', ms: 0, t: 60, ph: 0, i: 0, init: 1 }); if (!n) return; n.x = LS.home[c][0]; n.y = LS.home[c][1]; n.px = n.x; n.py = n.y; n.face = r === 6 && c === 'shinpachi' ? 1 : Math.sign(H.x - n.x) || -1; L.init = 1; L.a = ''; LS.c[c] = r === 6 && c === 'shinpachi' ? { f: 1 } : {}; }); if (r) { LS.home[M[0]] = [H.x + 3.0 * k, H.y - 18]; LS.nr = M[0]; } else LS.nr = null; };   /* 換人教時，前一位退到旁邊 */
    if (!G.IMG.dj_peach) G.ASSET.img('dj_peach', 'a/ic2/ic_sz_peach.webp').catch(() => {}); const miss = Object.keys(CAST).filter(c => !NPCx(c));   /* 出任務中、剛好不在的人也叫回來 */
    Promise.all(miss.map(c => live[c] === 1 ? 0 : (live[c] = 1, G.AMB.add(CAST[c].npc, CAST[c].at[0], CAST[c].at[1], { name: CAST[c].n, hold: 1, pace: 0, onTalk: () => talk(c) }).then(n => { if (!n || SC.id !== DM) { delete live[c]; return; } n.djc = c; live[c] = n; LS.tmp = (LS.tmp || []).concat(c); }).catch(() => { delete live[c]; }))).concat((G.QST.load(Object.keys(CAST).map(c => CAST[c].foe)) || Promise.resolve()).catch(() => {}))).then(() => fade(() => { if (LS.on) place(); }, next)); }
  function fade(mid, end) { LS.fd = { t: 0, mid, end }; }
  function next() { if (!LS.on) return; LS.goal = null; W0().lsn = null; LS.i++; const T = LS.T = LS.T && LS.Tw === W0().curId() ? LS.T : LESSON[LS.r](); LS.Tw = W0().curId(); const s = T[LS.i]; if (!s) return finishL();
    const [k, a, b] = s; if (k === 'say') return G.DLG.start(a, () => G.STORY.later(12, next));
    if (k === 'demo') { const L = b.slice(), one = () => { const c = L.shift(); if (!c) return G.STORY.later(14, next); actN(a, c, () => { G.STORY.later(10, one); }); const n = NPCx(a); if (n) G.STORY.later(18, () => { try { G.SC.shake = Math.max(G.SC.shake || 0, c === 'skill' ? 5 : 2); G.AU && G.AU.sfx(c === 'skill' ? 'heavy' : 'swing'); G.FX.push({ k: 'dust', x: n.x + n.face * LK() * 0.4, y: n.y, t: 0, life: 18 }); } catch (x) {} }); }; const n = NPCx(a), h = LS.home[a]; if (!n) return next(); if (h && (n.x < H.x + LK() || Math.abs(n.y - H.y) > 20 || Math.abs(n.x - H.x) > LK() * 2.5)) { LS.nr && LS.nr !== a && NPCx(LS.nr) && goN(LS.nr, LS.home[LS.nr][0], LS.home[LS.nr][1], 0); LS.nr = a; goN(a, H.x + LK() * 1.8, H.y, -1); return G.STORY.later(6, function w() { LS.on && (LS.c[a].to ? G.STORY.later(6, w) : one()); }); } return one(); }
    if (k === 'back') { const n = NPCx(a); if (!n) return next(); pushN(a, (Math.sign(n.x - H.x) || 1) * LK() * 0.55); try { G.FX.push({ k: 'dust', x: n.x, y: n.y, t: 0, life: 22 }); } catch (x) {} actN(a, 'guard'); return G.STORY.later(46, next); }
    if (!bare()) { if (k === 'sk') learn1(); return next(); }
    LS.goal = k === 'mv' ? { k, who: a, ids: b, done: {}, n: b.length, got: 0, t: 0 } : k === 'eye' ? { k, who: 'shinpachi', n: a, got: 0, t: 0 } : k === 'muto' ? { k, who: a, n: b, got: 0, t: 0, ph: 0 } : k === 'sk' ? { k, who: a, n: 1, got: 0, t: 0 } : { k, who: a, n: 3, got: 0, t: 0, rd: b };
    setup(); }
  function setup() { const g = LS.goal; if (!g) return; LS.wid = W0().curId(); H.chainSt = null;
    if (g.k === 'mv') { keys({ K: g.ids.map(i => [i]) }); near(g.who); } else if (g.k === 'sk') { const s = learn1(); g.sk = s; keys({ A: s && s.t !== '奧義' ? s.id : null }); near(g.who); } else if (g.k === 'muto') { keys({}); near(g.who); }
    else if (g.k === 'copy') { const L = [W0().cur().mv.find(m => m.r === -1).id, mvR(0)[0], mvR(1)[0]]; g.ids = L; g.got = 0; keys({ K: [L] }); near(g.who); } else keys({}); }
  function near(k) { const h = LS.home; for (const c in h) { const n = NPCx(c); if (n && c !== k && LS.nr === c) goN(c, h[c][0], h[c][1], 0); } LS.nr = k; goN(k, H.x + (H.x > 1250 ? -1 : 1) * LK() * 1.5, H.y, 0, 2.8); }
  /* 這一段的技：還沒學會就由師父直接教會（不花技能點）；已經會的留到最後一起升一級 */
  function learn1() { const s = skR(LS.r), W = W0(), o = st(); if (!s) return null; const l = W.lsn; W.lsn = null; if (!W.lv(s.id)) { const d = G.RPG.d(); d.wsk = d.wsk || {}; d.wsk[W.key(s.id)] = 1; o.fr = W.key(s.id); if (s.t !== '奧義') { const sl = W.slots(); if (!sl.A) sl.A = s.id; else if (!sl.B && sl.A !== s.id) sl.B = s.id; } G.SAVE.markDirty(); } W.lsn = l; return s; }
  function ok1(g) { g.got++; g.hit = 40; cueLS(g.got >= g.n ? 'kin' : 'ding'); if (g.got >= g.n) { g.end = 1; G.STORY.later(46, next); } }
  function lsStep() { if (LS.fd) { const f = LS.fd; f.t++; if (f.t === 16 && f.mid) f.mid(); if (f.t >= 34) { LS.fd = null; if (f.end) f.end(); } return; }
    if (!LS.on) return; if (SC.id !== DM) return abortL(); const g = LS.goal, k = LK(), d = G.RPG.d(); if (LS.e) { const n = NPCx(LS.ek); if (n) { LS.e.x = n.x; LS.e.y = n.y; } LS.e.hp = LS.e.hpMax; LS.e.alpha = 0; if (LS.e.st === 'dead') LS.e.st = 'walk'; }
    if (!g || g.end) return; g.t++; if (g.hit > 0) g.hit--; d.qi = 100; for (const c in H.cd) if (H.cd[c] > 20 && !/^m:/.test(c)) H.cd[c] = 20; if (LS.wid !== W0().curId()) { LS.T = null; LS.i--; return next(); }   /* 練到一半換武器：這一步照新武器重來 */
    const n = NPCx(g.who); if (g.t % 420 === 300) talkB(g.who, rp(HL[g.who])); if (n && g.k !== 'eye') { doll(g.who); const c = LS.c[g.who]; if (!c.to && !c.a && Math.hypot(n.x - H.x, (n.y - H.y) * 1.5) > k * (g.k === 'muto' ? 1.25 : 2.6)) goN(g.who, H.x + (Math.sign(n.x - H.x) || 1) * k * (g.k === 'muto' ? 1.05 : 1.5), H.y, 0, 2.2); }
    const a = H.act, D = G.MV2.D[LS.wid] || {};
    if (g.k === 'copy') { const m = NPCx('shinpachi'), c = LS.c.shinpachi; if (m && c && !c.to && !c.a && Math.abs(m.x - H.x + k * 0.15) > k * 0.8) goN('shinpachi', H.x - k * 0.15, Math.min(820, H.y + 62), 1, 2.8); }   /* 招式會往前衝，新八跟上來 */
    if (g.k === 'copy' && H.chainSt && g.got) H.chainSt.win = Math.max(H.chainSt.win, 40);   /* 慢慢按也接得下去 */
    if (g.k === 'mv' || g.k === 'copy') { const id = a && a.mvx && !a.mvx.hd && Object.keys(D).find(i => D[i] === a.mvx.def);
      const fin = q => { if (g.k === 'copy') copyStep(g, q); else if (g.ids.includes(q) && !g.done[q]) { g.done[q] = 1; ok1(g); } };
      if (a && a !== g.a && id) { if (g.a && g.id) { const q = g.id; g.id = null; fin(q); if (g.end) return; }   /* 接招會提早切斷上一招：上一招也算做完 */ g.a = a; g.id = id; if (D[id].cat === '架' && n) { actN(g.who, 'atk2'); G.STORY.later(8, () => { if (LS.on && LS.goal === g) try { G.hurtHero(1, n.x); } catch (x) {} }); } }
      if (g.a && (H.act !== g.a || H.t >= g.a.T - 3)) { const q = g.id; g.a = H.act === g.a ? g.a : null; if (q) { g.id = null; fin(q); } } }
    else if (g.k === 'sk') { if (a && a !== g.a && a.sk && g.sk && a.sk.id === g.sk.id) { g.a = a; G.STORY.later(Math.min(90, Math.max(30, (a.T || 40) - 6)), () => { if (LS.goal === g && !g.end) ok1(g); }); } }
    else if (g.k === 'eye') { if (n && g.t % 120 === 50 && g.got < g.n) { actN('shinpachi', 'atk1'); G.STORY.later(16, () => { if (LS.on && LS.goal === g) peach(n, g); }); if (g.t > 120 && Math.random() < 0.5) talkB('shinpachi', rp(HL.shinpachi)); } }
    else if (g.k === 'muto' && n) mutoStep(g, n, k); }
  /* 新八用木刀把桃子打過來；主角正在出手就會打落（真的走 DJ.parry 心眼那條路），沒出手就會被輕輕打到，不扣血 */
  function peach(n, g) { const im = G.IMG.dj_peach, k = LK(), f = Math.sign(H.x - n.x) || -1; let x = n.x + f * k * 0.5, y = n.y, z = k * 0.62, vz = -k * 0.012, rot = 0, end = 0, vx = f * k * 0.062; G.AU && G.AU.sfx('hit');
    const draw = (c, half) => { const s = k * 0.36, i = im || G.IMG.dj_peach; if (!i) return; c.rotate(rot); if (!half) return c.drawImage(i, -s / 2, -s / 2, s, s); const iw = i.width, ih = i.height, l = half < 0; c.drawImage(i, l ? 0 : iw / 2, 0, iw / 2, ih, l ? -s / 2 : 0, -s / 2, s / 2, s); };
    G.VX.custom((q, c) => { c.save(); c.translate(x, y - z); draw(c); c.restore(); }, 300, 'o', { step: q => { if (SC.id !== DM) { q.t = q.life; return; } x += vx; rot += f * 0.16; y += (H.y - y) * 0.06; if (end) { vz += k * 0.004; z -= vz; if (z <= k * 0.06) { z = k * 0.06; vx = 0; if (end < 100) end = 100; if (++end > 140) q.t = q.life; } return; }
        z += (k * 0.55 - z) * 0.05; const rel = (x - H.x) * -f;   /* 還差多遠：正＝還沒到 */ if (rel < k * 0.55 && rel > -k * 0.1 && Math.abs(y - H.y) < k * 0.4) { const face0 = H.face; if (Math.sign(n.x - H.x) !== 0 && DJ.parry(H.x - f * k * 3, null, 0)) { q.t = q.life; H.face = face0; split(x, y, z, k, f, im); if (LS.goal === g && !g.end) ok1(g); return; } }
        if (rel <= -k * 0.02) { end = 1; vx = f * -k * 0.02; vz = -k * 0.05; talkB('shinpachi', rp(['啊，對不起！', '痛不痛？'])); G.STORY.later(50, () => { if (LS.goal === g) talkB('gensai', rp(['太慢。手先動。', '它還在路上，就該出手了。'])); }); try { G.VX.spark && G.VX.spark({ x: H.x, y: H.y, z: k * 0.55, n: 4, spd: 1.4, g: 0.1, life: 10, col: '255,210,150' }); } catch (e) {} } } }); }
  function split(x0, y0, z0, k, f, im) { if (!im) return; const s = k * 0.36; [-1, 1].forEach(h => { let x = x0, z = z0, vx = -f * k * 0.012 + h * k * 0.02, vz = -k * (0.05 + Math.random() * 0.02), rot = 0, lie = 0; G.VX.custom((q, c) => { c.save(); c.globalAlpha = q.t > 100 ? Math.max(0, 1 - (q.t - 100) / 30) : 1; c.translate(x, y0 - z); c.rotate(rot); c.drawImage(im, h < 0 ? 0 : im.width / 2, 0, im.width / 2, im.height, h < 0 ? -s / 2 : 0, -s / 2, s / 2, s); c.restore(); }, 130, 'o', { step: () => { if (lie) return; x += vx; vz += k * 0.005; z -= vz; rot += h * 0.14; if (z <= k * 0.05) { z = k * 0.05; lie = 1; } } }); }); }
  /* 無刀取：對手先舉刀（停一拍）再砍；砍到的前後幾格主角正在出手＝成功（真的走 DJ.parry） */
  function mutoStep(g, n, k) { const c = LS.c[g.who], dx = Math.abs(n.x - H.x), close = dx < k * 1.45 && Math.abs(n.y - H.y) < k * 0.6;
    if (g.ph === 0) { if (close && !c.to && !c.a) { g.w = (g.w || 0) + 1; if (g.w > 50) { g.w = 0; g.sw = 0; g.ph = 1; g.pt = 0; n.face = Math.sign(H.x - n.x) || -1; actN(g.who, 'guard', null, 1); talkB(g.who, rp(g.who === 'gensai' ? ['……看好。'] : ['看肩膀！', '來了！', '別閉眼睛！'])); } } return; }
    if (H.act && g.ph < 3 && (g.ph === 1 || g.pt < g.hitAt - 8)) g.sw = 1;   /* 提早出手 */
    if (g.ph === 1) { if (++g.pt > 34) { g.ph = 2; g.pt = 0; actN(g.who, 'atk1'); g.hitAt = Math.round(durA(n, 'atk1') / 16.7 * 0.5); } return; }
    if (g.ph === 2) { g.pt++; const w = g.pt - g.hitAt; if (w >= -6 && w <= 6 && dx < k * 1.5) { if (Math.sign(n.x - H.x) !== H.face && H.act) H.face = Math.sign(n.x - H.x) || H.face; if (DJ.parry(n.x, null, 1)) { g.ph = 3; g.pt = 0; pushN(g.who, (Math.sign(n.x - H.x) || 1) * k * 0.35); actN(g.who, 'hurt'); ok1(g); return; } }
      if (w > 6) { g.ph = 3; g.pt = 0; if (dx < k * 1.5) { const hp = H.hp; try { G.hurtHero(1, n.x); } catch (x) {} H.hp = Math.max(H.hp, hp); } talkB(g.who === 'gensai' ? 'gensai' : g.t % 2 ? 'gensai' : g.who, rp(g.who === 'gensai' ? ['再來。'] : g.sw ? ['太早了。', '再來。'] : ['太慢了。', '再來。'])); } return; }
    if (g.ph === 3 && ++g.pt > 46 && !g.end) g.ph = 0; }
  /* 免許皆傳：主角做一下，新八跟著做一下；第一輪最後一下會跌倒，第二輪做成 */
  function copyStep(g, q) { if (q !== g.ids[g.got]) { if (q === g.ids[0]) g.got = 0; else { g.got = 0; H.chainSt = null; return; } } const j = g.got, last = j === 2; G.STORY.later(6, () => { if (!LS.on) return; actN('shinpachi', ['atk1', 'atk2', 'atk3'][j], () => { if (last && !g.rd) { actN('shinpachi', 'kneel'); talkB('shinpachi', '哇啊！'); } else if (last) talkB('shinpachi', '成功了！'); }); try { G.AU && G.AU.sfx('swing'); } catch (x) {} });
    if (last) { g.got = 3; g.hit = 40; g.end = 1; cueLS('kin'); G.STORY.later(110, next); } else { g.got++; g.hit = 40; cueLS('ding'); } }
  function clearL() { W0().lsn = null; undoll(); LS.on = 0; LS.goal = null; LS.T = null; LS.c = {}; DJ.lsn = 0; G.DUEL.on = null; H.chainSt = null; H.chainBuf = null; if (LS.qi !== undefined) G.RPG.d().qi = LS.qi; for (const c of LS.tmp || []) if (DJ.away && DJ.away(c)) DJ.uncast(c); LS.tmp = null; try { G.PARTY.sync(); } catch (x) {} }
  function abortL() { clearL(); LS.fd = null; }   /* 走出道場：沒有收獎勵，之後找玄齋接著學 */
  function finishL() { const r = LS.r, cb = LS.cb, o = st(), W = W0(), d = G.RPG.d(), first = !o.ls[r]; clearL(); const nm = mvR(r).map(MVN), s = skR(r); if (s) nm.push(s.n); if (r === 0) nm.unshift('心眼'); if (r === 4) nm.unshift('無刀取'); let up = 0;
    if (first) { d.wsk = d.wsk || {}; if (r > 0) for (const q of W.cur().sk) { const lv = W.lv(q.id), key = W.key(q.id); if (lv >= 1 && lv < DJ.cap() && o.fr !== key) { d.wsk[key] = lv + 1; up++; } }
      /* 新教的連段、收尾自動接在空著的格子（六把武器都放；自己排過的不動） */
      for (const w of W.LIST) { if (!w.mv.some(m => m.r !== undefined)) continue; const sl = W.slots(w.id), M = rr => w.mv.filter(m => m.r === rr).map(m => m.id); if (!sl.K) sl.K = [0, 1, 2].map(j => [sl.C[j] || null, null, null]); const put = (i, j, id) => { if (id && !sl.K[i][j] && sl.K[i][j - 1]) sl.K[i][j] = id; }, L = M(r); if (r === 0) { put(0, 1, L[0]); put(1, 1, L[1]); } if (r === 1) { put(0, 2, L[0]); put(1, 2, L[1]); } if (r === 2) put(2, 1, L[0]); if (r === 3) put(2, 2, L[0]); } }
    o.ls[r] = 2; o.fr = null; G.SAVE.markDirty(); G.RPG.recalc && G.RPG.recalc(); if (G.VX && G.VX.ring) G.VX.ring({ x: H.x, y: H.y, r1: 2.2, life: 28, col: '255,220,150' });
    G.UI.banner('玄武館傳授　' + DJ.RANKN[r], nm.length ? nm.join('・') : '教人的人，也是學生'); if (up) G.STORY.later(150, () => G.UI.toast('已學會的技能各升 1 級')); if (cb) G.STORY.later(60, cb); }
  DJ.teach = lesson;
  /* 進行中的提示卡＋該按的鍵外圈亮光 */
  function lsDraw() { if (LS.fd) { const t = LS.fd.t, c = G.ctx; c.save(); c.globalAlpha = t < 14 ? t / 14 : t < 20 ? 1 : Math.max(0, 1 - (t - 20) / 14); c.fillStyle = '#0b0807'; c.fillRect(0, 0, G.LW, G.LH); c.restore(); }
    const g = LS.goal; if (!g || !LS.on || G.mode !== 'play' || (G.MENU && G.MENU.open)) return; const B = G.UI.B, ring = []; let t = '';
    if (g.k === 'mv') { const j = g.ids.findIndex(i => !g.done[i]), q = j < 0 ? g.ids[g.ids.length - 1] : g.ids[j]; t = MVN(q); if (j >= 0) ring.push('c' + (j + 1)); } else if (g.k === 'copy') { t = MVN(g.ids[Math.min(2, g.got)]); if (!g.end) ring.push('c1'); } else if (g.k === 'sk') { t = g.sk ? g.sk.n : ''; if (!g.end) ring.push(g.sk && g.sk.t === '奧義' ? 'ult' : 'skA'); } else if (g.k === 'eye') { t = '一邊揮，一邊把桃子打下來'; ring.push('atk'); } else { t = '對方出手時，迎上去'; if (g.ph === 2) ring.push('atk'); }
    G.SUMI.note('稽古 ' + Math.min(g.n, g.got + (g.end ? 0 : 1)) + '／' + g.n + '　' + t, g.hit ? '#9BE39B' : '#FFD678', 14);
    const c = G.ctx; for (const q of ring) { const b = B[q]; if (!b) continue; c.save(); c.globalAlpha = 0.6 + 0.4 * Math.sin(G.t * 0.15); c.strokeStyle = '#ffd98a'; c.lineWidth = 3; c.shadowColor = '#ffcf6a'; c.shadowBlur = 10; c.beginPath(); c.arc(b.x, b.y, b.r + 5, 0, 6.283); c.stroke(); c.restore(); } }

  /* ---------- 弟子切磋 ---------- */
  function spar(k) { G.DLG.start([say(id(k), OPEN[k]), act(() => duel([{ k, lv: 0, h: 1.0, a: 0.9 }], won => { G.DLG.start([say(id(k), END[k])]); if (won && DJ.onSpar) DJ.onSpar(k); if (won) { const d = G.RPG.d(); d.gold = (d.gold || 0) + 30 + (d.lv || 1) * 4; try { G.JXP && G.JXP.pct && G.JXP.pct(k === 'gensai' ? 0.10 : k === 'katada' ? 0.05 : 0.02, '切磋　' + id(k)); } catch (x) {}   /* r3.797.0：切磋給職業經驗（門生 2%／師範代 5%／師範 10%） */ G.SAVE.markDirty(); } }))]); }

  /* ---------- 四、決鬥 ---------- */
  const DU = DJ.DUEL = { on: null, test: (k, cb) => duel([{ k, lv: 0, h: 1.0, a: 0.9 }], cb || (() => {})) };
  /* r3.744.0 切磋／升段試合數值照頭目契約（284）：打到剩三成就結束，所以實際要打掉七成。
   *  q.t 契約級別（預設小頭目 60 秒）、q.h 血量倍率、q.a 攻擊倍率（小頭目攻擊 ×1.6 起跳，跟踢館者同一基準）。 */
  function djStat(e, q) { const B = G.BAL; if (!B || !B.bossHP) return; const d = G.RPG.d(), h = Math.max(1, (d.lv || 1) + (d.pk || 0)), t = q.t || 'mini';
    e.hp = e.hpMax = Math.max(1, Math.round(B.bossHP(h, t) * (q.h || 1))); e.atk = Math.max(1, Math.round(B.bossAtk(h, t) * 1.6 * (q.a || 1))); e.def = G.LVS.def(h); }
  function duel(L, done, ttl) { if (DU.on) return; const types = L.map(q => CAST[q.k].foe);
    (G.QST.load(types) || Promise.resolve()).then(() => { const lv = G.RPG.d().lv || 1, foes = [];
      G.DUEL.on = { solo: 1, map: SC.id, downs0: 1e9 }; try { G.PARTY.sync(); } catch (x) {}   /* map：94_gojo 換圖才結束；downs0：不走五條的敗北 */
      if (SC.id === DM) { H.x = 700; H.y = 680; H.face = 1; }   /* 本館：站到稽古場中央 */
      const k = HH() * S(H.y); L.forEach((q, i) => { const c = CAST[q.k], n = live[q.k]; if (n) n.alpha = 0, n._djHide = 1;
        const x = H.x + H.face * k * (1.6 + i * 0.6), y = H.y + (i ? 40 : 0), e = G.spawnOni(x, y, 0, Math.max(1, lv + (q.lv || 0)), c.foe); if (!e) return;
        e.name = c.n; e._dj = 1; e._djk = q.k; e.face = -H.face; e.noDrop = 1; e.noExp = 1; djStat(e, q); if (c.fs !== 1) e.scale = (e.scale || 1) * c.fs; foes.push(e); });
      DU.on = { foes, done, t: 0, hi: 0 }; G.STORY.later(2, () => G.UI.banner((ttl || '切磋') + '　' + L.map(q => CAST[q.k].n).join('・'), '木刀・打到對方站不穩為止')); }); }
  function finish(won) { const D0 = DU.on; if (!D0) return; DU.on = null; for (const e of D0.foes) { const i = G.E.indexOf(e); if (i >= 0) G.E.splice(i, 1); }
    for (const k in live) { const n = live[k]; if (n && n._djHide) { n.alpha = 1; n._djHide = 0; } }
    G.DUEL.on = null; try { G.PARTY.sync(); } catch (x) {} H.hp = Math.max(H.hp, Math.round(H.hpMax * 0.3)); H.inv = 60; G.STORY.later(20, () => D0.done && D0.done(won)); }
  /* 不會打死：對手扣到 30% 停、主角扣到 30% 停 */
  (function hkD() { if (!G.damageOni) return setTimeout(hkD, 80); const d0 = G.damageOni; G.damageOni = function (e) { if (e && e._djL) { const r = d0.apply(this, arguments), c = LS.c[e._djL]; e.hp = e.hpMax; if (e.st === 'dead') e.st = 'walk'; if (c && !c.a && !c.to) actN(e._djL, 'guard'); return r; }   /* 傳授的陪練：架刀接下，不扣血 */
    if (!e || !e._dj) return d0.apply(this, arguments);
    const pad = e.hpMax; e.hp += pad; const r = d0.apply(this, arguments); e.hp -= pad; if (e.st === 'dead') e.st = 'idle';
    if (e.hp <= e.hpMax * 0.3) { e.hp = Math.ceil(e.hpMax * 0.3); e._djDown = 1; e.stun = 999; } return r; }; })();
  (function hkT() { if (!G.GROW || !G.GROW.taken) return setTimeout(hkT, 80); const t0 = G.GROW.taken; G.GROW.taken = function (d) { let v = t0.apply(this, arguments); if (DU.on && H.hp - v < H.hpMax * 0.3) { v = Math.max(0, H.hp - Math.ceil(H.hpMax * 0.3)); DU.on.lost = 1; } return v; }; })();
  (function hkS() { if (!G.step) return setTimeout(hkS, 80); const s0 = G.step; G.step = function () { const r = s0.apply(this, arguments); if ((LS.on || LS.fd) && G.mode === 'play' && !G.DLG.active() && !G.MENU.open) try { lsStep(); } catch (x) { console.warn('lesson', x); abortL(); } const D0 = DU.on; if (!D0 || G.mode !== 'play') return r;
    D0.t++; if (D0.lost) { finish(false); return r; } if (D0.foes.length && D0.foes.every(e => e._djDown || !G.E.includes(e))) { finish(true); return r; }
    if (D0.t % 300 === 120) { const e = D0.foes.find(q => !q._djDown && G.E.includes(q)); const L = e && HINT[e._djk]; if (L) bub(e, L[(D0.hi++) % L.length]); } return r; }; })();
  /* 戰鬥中的提示泡泡 */
  const BUB = []; function bub(e, t) { BUB.push({ e, t, life: 180 }); }
  (function hkU() { if (!G.UI || !G.UI.draw) return setTimeout(hkU, 80); const u0 = G.UI.draw; G.UI.draw = function () { const r = u0.apply(this, arguments); if (LS.on || LS.fd) try { lsDraw(); } catch (x) {}
    try { for (let i = BUB.length - 1; i >= 0; i--) { const b = BUB[i]; if (--b.life <= 0 || !G.E.includes(b.e)) { BUB.splice(i, 1); continue; } const p = SC.overPt(b.e, HH() * S(b.e.y) * 1.15); G.SUMI.bub(Math.min(p.x, G.LW * 0.62), G.SUMI.bubY(p.y), b.t, { a: b.life / 20, z: 13, keep: 1, max: 260 * G.FS() });   /* 不壓到小地圖 */ } } catch (x) {} return r; }; })();

  /* ---------- 第 1 章：村裡的弟子（r3.875.0 重做） ----------
   * 一進圖，三個人已經在打：6 隻小妖怪圍上來，鬼塚擋最前面、千鶴補位、新八守著身後的村民；主角走近（或打到剩兩隻）再來 4 隻，一起打完才說話。
   * 三個人是 334 的隊伍（DJ.crewOn），真的會打倒妖怪；誰打倒幾隻有記，千鶴會照實說。
   * 有劇情怪還活著就先等（不動主線戰鬥）；結束後恢復原本的生怪狀態。 */
  let a0 = null;
  function ch1() { const o = st(); if (SC.id !== CH1 || o.r >= 0 || o.met) { a0 = null; return; } if (!DJ.crewOn) return G.STORY.later(60, ch1);
    if (a0 === null) { a0 = SC.auto; SC.auto = false; if (a0) G.E = G.E.filter(e => e.ally); }   /* 一般生怪的圖：清掉雜兵直接開始；劇情控制的圖：停生怪、等劇情戰打完 */
    if (G.DLG.active() || (G.QSTAGE && G.QSTAGE.Z) || G.E.some(e => !e.ally && e.st !== 'dead' && e.hp > 0)) return G.STORY.later(60, ch1);
    const T4 = ['karakasa', 'chochin', 'kogumo', 'gaki']; G.ASSET.enemies(T4).catch(() => {}).then(() => { if (SC.id !== CH1 || o.met) { a0 = null; return; }
      const k = HH() * S(H.y), d = H.x < SC.def.w / 2 ? 1 : -1, q = (SC.snap && SC.snap(H.x + d * k * 3.4, H.y, 'open', 200)) || [H.x + d * k * 3.4, H.y], cx = q[0], cy = q[1], P = (a, b) => (SC.snap && SC.snap(cx + d * a * k, cy + b * k, 'walk', 160)) || [cx + d * a * k, cy + b * k];
      const h1 = P(0.3, 0), h2 = P(-0.3, -0.6), h3 = P(-0.9, 0.35), v = P(-1.5, -0.15), C = DJ.crewOn([['onizuka', h1[0], h1[1], { home: h1, hf: d, dmg: 0.9, pct: 0.1, leash: k * 6 }], ['chizuru', h2[0], h2[1], { home: h2, hf: d, dmg: 0.9, pct: 0.1, leash: k * 6 }], ['shinpachi', h3[0], h3[1], { home: h3, hf: d, dmg: 0.7, pct: 0.08, leash: k * 2.4 }]]), [on, , sh] = C.L; let man = null, L = [], n = 0, w2 = 0, end = 0;
      G.AMB.add('n_sakubei', v[0], v[1], { name: '村民', hold: 1, noMerge: 1, own: 1, onTalk: () => {} }).then(m => { if (!m) return; if (SC.id !== CH1) return G.AMB.remove(m); m.face = d; man = m; }).catch(() => {});   /* 請他們來的村民 */
      const spawn = m => { for (let i = 0; i < m; i++) { const p = P(1.7 + (i % 3) * 0.75, (i % 2 ? 1 : -1) * (0.15 + (i >> 1) * 0.3)), e = G.spawnOni(p[0], p[1], 6 + i * 5, SC.def.lv || 1, T4[(n + i) % T4.length]); if (e) { e._djCh1 = 1; e._flee = DJ.onto(C.L[i % 3]); L.push(e); } } n += m; }, alive9 = () => L.filter(e => G.E.includes(e) && e.st !== 'dead' && e.hp > 0);
      spawn(6); DJ.say2(on, '來啊！全部一起上！'); G.STORY.later(70, () => DJ.say2(sh, '大、大叔，躲在我後面！'));
      const wait = () => { if (SC.id !== CH1) { a0 = null; C.off(); if (man) G.AMB.remove(man); return; } if (G.DLG.active()) return G.STORY.later(20, wait); const E = alive9(), by = Math.hypot(H.x - cx, (H.y - cy) * 1.4) < k * 2.8;
        if (by) E.forEach((e, i) => { if (i % 2) e._flee = null; });   /* 主角到了：一半的妖怪轉過來找他 */
        if (!w2 && (by || E.length <= 2)) { w2 = 1; spawn(4); DJ.say2(on, '還有！喂，那邊的！手有空就來幫忙！'); return G.STORY.later(30, wait); }
        if (E.length || !w2) return G.STORY.later(15, wait); if (end++) return;
        const mine = Math.max(0, n - C.L.reduce((s, a) => s + (a.n || 0), 0));
        G.STORY.later(24, () => DJ.lineUp([[C.L[0], 1.5, 0.05], [C.L[1], 2.3, -0.35], [C.L[2], 1.15, 0.55]].concat(man ? [[man, 3.1, 0.1]] : []), H.x < cx ? 1 : -1, () => G.DLG.start([say('鬼塚', '呼——！打完了！喂，剛才謝啦！')].concat(mine ? [say('千鶴', '他打倒了' + DJ.cnt(mine) + '隻。我有數。')] : [say('千鶴', '……你就站在那邊，看到我們打完？'), say('蒼真', '你們打得很好。'), say('鬼塚', '哈哈哈！這個人我喜歡！')], [say('村民', '得救了……晚上一直聽到山那邊有怪聲，就是這些東西。'), say('鬼塚', '放心！我們就是聽說這邊有妖怪，才特地從兩岸城趕過來的！'), say('千鶴', '……是師範叫我們來的。你別講得好像是自己要來。'),
          say('新八', '啊！你是那個在山裡打妖怪的劍士！'), say('鬼塚', '喔？就是你？我是兩岸城玄武館的鬼塚。這是千鶴，那個小不點是新八。'), say('新八', '我不是小不點！'), say('千鶴', '你的刀，是誰教的？'),
          say('蒼真', '沒人教。自己揮出來的。'), say('千鶴', '……難怪。力氣很夠，可是浪費了一半。'), say('鬼塚', '千鶴說話就是這樣，別在意。不過說真的——要不要來我們道場看看？'), say('鬼塚', '師範很兇，但是很厲害。你要是學會了，打妖怪會輕鬆很多。'),
          { choice: [{ label: '好，我去看看', then: [say('新八', '太好了！那我們一起回去！'), say('千鶴', '河岸町左邊那間掛著注連繩的大屋子就是。先說好，師範不是誰都收的。'), act(() => { o.met = 1; G.SAVE.markDirty(); G.STORY.later(30, entry); })] },
            { label: '現在沒空', then: [say('鬼塚', '沒關係，想通了就到兩岸城的玄武館找我們。'), act(() => { o.met = 1; G.SAVE.markDirty(); })] }] },
          act(() => { SC.auto = a0; a0 = null; SC.respawnT = 0; G.STORY.later(200, () => { C.off(); if (man) G.AMB.remove(man); }); })])))); };
      G.STORY.later(30, wait); }); }

  /* ---------- 測試頁：全武器技能／奧義學到（開關，存在 rpg.dojo.tall；開著時所有技能視為已開放、至少 Lv1，關掉就回到原本） ---------- */
  (function hkW() { const W = G.WPN; if (!W || !W.unlocked) return setTimeout(hkW, 200); if (W._djT) return; W._djT = 1;
    const u0 = W.unlocked.bind(W), l0 = W.lv.bind(W);
    W.unlocked = function (s) { return st().tall ? true : u0(s); };
    W.lv = function (sid, w) { const v = l0(sid, w); return st().tall ? Math.max(1, v) : v; }; })();
  (function hkT2() { const I = G.ID; if (!I || !I.page || !I.page._dj) return setTimeout(hkT2, 500); if (I.page._dj2) return; const p0 = I.page; I.page = function (k, u, btn) { const r = p0.apply(this, arguments); if (k !== 'dojo') return r;
    try { const o = st(); u.grid([['全武器技能／奧義學到：' + (o.tall ? '開' : '關'), () => { o.tall = o.tall ? 0 : 1; G.SAVE.markDirty(); G.RPG.recalc && G.RPG.recalc(); }],
      ['傳送：玄武館', () => G.HUB.travel(0, '', [], DM)], ['改制前保留：' + (o.kp ? '關（像新玩家）' : '開'), () => { if (o.kp) { Object.assign(o, o.kp); delete o.kp; } else { o.kp = { k12: o.k12, mk: o.mk, ml: o.ml, mx: o.mx, ls: o.ls }; o.k12 = 0; o.mk = {}; o.ml = 1; o.mx = 0; o.ls = {}; } G.SAVE.markDirty(); G.RPG.recalc && G.RPG.recalc(); }], ['看傳授：' + DJ.RANKN[Math.max(0, o.r)], () => { G.MENU.close(); const r = Math.max(0, o.r); if (SC.id === DM) lesson(r); else { G.HUB.travel(0, '', [], DM); G.STORY.later(200, () => lesson(r)); } }], ['道場：重置第 1 章事件', () => { o.met = 0; G.SAVE.markDirty(); }]], u.cols, ([n, f], bx, by, bw) => btn(bx, by, bw, u.RH, n, f)); } catch (x) {}
    return r; }; I.page._dj2 = 1; I.page._dj = 1; })();
})();
