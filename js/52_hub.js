/* ==========================================================================
 * 神諭之地 — 52_hub.js
 * 版本    : r3.894.0  (2027-01-03)　新手教學重做（五個人、選單教學、白丸陪練、鐵心強化）；任務追蹤全部任務共用一套指路；劇情走位被擋住時直接走過去；河童改用水妖叫聲
 * 舊版    : r3.893.0  (2027-01-02)　人物腳下的黃光全部拿掉；障礙物再放 16 張地圖（外傳野外、妖界、地下宮殿、竹林舊社、風口河灘、雲海石庭）
 * 舊版    : r3.892.0  (2027-01-02)　障礙物（大石、倒樹）放到 86 張地圖，怪掉的東西、要調查的東西不會被擋住；奧丁大廳、奧林匹斯神殿各 12 位士兵，站崗的擋得住人；奧丁坐上王座、宙斯坐著不再跳動；六位新居民（忒亞、卡利俄佩、蘭之助、阿濱、杜若、荷娘）；第一章赤鬼先打完才輪到其他任務；夥伴不再打空氣；看板任務的地圖分散
 * 舊版    : r3.889.0  (2027-01-02)　對話、閒聊、站在地圖上的人、物件圖全部用編號對應（半身像不再用名字找）；補人物與物件編號，發佈前檢查漏編號；妖怪與夥伴音效加大、音效大小改在最後輸出調；馬牛不能穿過；宙斯影子；妖怪村樹根；石像之庭三人與碎石；同行的人在場時任務說不到話修好
 * 舊版    : r3.888.0  (2027-01-02)　外傳、守護之龍、終章的物件不能再穿過去，終章 53 張圖重擺物件；終章妖怪縮到跟本傳同級；諸神、德古拉、英靈隊長與天京六位新居民，走動、聊天、名牌跟本傳同一套；士兵會上前打妖怪；西域商人；頭目變身不再被震開打斷
 * 舊版    : r3.887.0  (2027-01-01)　劇情人物都是居民：會走動、互相聊天、跟蒼真一來一往；同一個人不再出現兩個；人會找路，不走到水面、不穿過房子；河岸町可走範圍重做
 * 說明    : 兩岸城與地圖連接：路程圖、外觀切換、河岸町、探索區
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *            520　52_hub
 *            670　65_maps
 *            970　98_explore
 *           1070　108_route
 *           1420　147_hubview
 *           2770　295_newmaps
 * ========================================================================== */

/* ■ 52_hub
 * 說明    : 以兩岸城為中心的世界結構＋章節開場＋下一步導引：
 *           ・地圖拓撲：神社⇄兩岸城為唯一固定連接；兩岸城不接章節地圖；各章地區內部互通、章與章不相連（第七章兩張圖改為彼此直連）。
 *           ・歸城（祈願石）：各章第一張圖（頭目擊敗後的頭目圖也有）→ 一鍵回兩岸城。
 *           ・渡口（兩岸城）：已開放章節的回訪傳送；主線不靠它，主線由「章節開場」帶路。
 *           ・章節開場：上一章完成後回城／神社自動觸發 → 劇情（NPC 走位）→ 旅途過場卡 → 抵達該章第一張圖。
 *           ・下一步導引：左上目標文字＋畫面目標點；跨圖時指向正確出口，跨章時指向歸城石／渡口。
 * 依賴    : 02_scene、05_dialog、06_story、18_world、20_npc（G.AMB）、24_nav。
 * 存檔    : flags.op<c>（第 c 章開場已演）、flags.clear<c>（第 c 章完成）、flags.ch<c>（沿用：到過第 c 章）。
 */
G.MOD(520, '52_hub', (function () {
  'use strict';
  const F = G.FN.flags, SC = G.SC, WD = G.WORLD;
  const say = G.FN.say, act = G.FN.act;
  const HUB = G.HUB = { card: null, marks: [], ready: false };
  const CH1 = ['W_R01_01', 'W_R01_02', 'W_R01_03', 'W_R01_04', 'W_R01_05', 'W_R01_05B', 'W_R01_06', 'W_R01_07'];
  const NAMES = ['', '杉影之風', '共岸之水', '狐嫁之路', '雷原水井', '共灶熄火', '八岐試煉', '千扇紙閣', '宴盟山路', '八絃蛛窟', '珊瑚海灘', '黃泉', '立約'];
  const ids = c => c === 1 ? CH1 : (WD.chapters[c] || []);
  const chOf = id => { if (CH1.includes(id)) return 1; const d = G.D.scenes[id]; return d && !d.hub && !d.dungeon && d.ch ? d.ch : 0; };
  const firstOf = c => ids(c)[0];
  const bossOf = c => { if (c === 1) return 'W_R01_07'; const L = ids(c).filter(i => (G.D.scenes[i] || {}).boss); return L[L.length - 1] || null; };
  HUB.done = c => c === 1 ? !!F().nest : !!(F()['clear' + c] || (bossOf(c) && F()['boss_' + bossOf(c)]));
  HUB.open = c => c === 1 ? !!F().prologue : !!(F()['ch' + c] || F()['op' + c]);
  HUB.cur = () => { for (let c = 1; c <= 12; c++) if (!HUB.done(c)) return c; return 13; };   // 目前主線章節
  HUB.pending = c => c <= 12 && !!OP[c] && !F()['op' + c] && !F()['ch' + c] && (c === 1 ? !F().matsu : HUB.done(c - 1) && (!G.QST || G.QST.mainDone(c - 1)) && !(G.XE && G.XE.need(c - 1)));   // r3.263.0：上一章的封印檢查也做完才開演   // 這一章的開場還沒演；上一章後日談（回報等）都結束才開演
  HUB.chName = c => (WD.CH ? WD.CH[c] : '第' + c + '章') + '　' + NAMES[c];

  /* ---------- 1. 地圖拓撲（開機一次，資料合併完成後） ---------- */
  function relink() {
    const S = G.D.scenes; if (!S.hub_city || !S.hub_shrine || HUB.ready) return; HUB.ready = true;
    S.hub_city.hub = 1;
    const sh = S.hub_shrine.portals.find(p => p.id === 'village'); if (sh) sh.to = 'hub_city';
    S.hub_city.portals = S.hub_city.portals.filter(p => p.id === 'west'); S.hub_city.portals[0].to = 'hub_shrine';
    if (WD.chapters[7]) WD.chapters[7] = WD.chapters[7].filter(i => i !== 'hub_city');
    const a = S.W_R07_01, b = S.W_R07_03;   // 第七章：米倉碼頭 ⇄ 布行街 直連
    if (a && b) { const pa = a.portals.find(p => p.to === 'hub_city'), pb = b.portals.find(p => p.to === 'hub_city'); if (pa) pa.to = 'W_R07_03'; if (pb) pb.to = 'W_R07_01'; }
    for (let c = 1; c <= 12; c++) for (const id of ids(c)) { const d = S[id]; if (!d || !d.portals) continue;   // 章與章、章與城之間的出口拿掉
      d.portals = d.portals.filter(p => p.to === 'END' || chOf(p.to) === c); }
  }
  HUB.relink = relink;
  const wl0 = WD.load.bind(WD); WD.load = function () { return wl0().then(r => { relink(); return r; }); };

  /* ---------- 2. 章節開場 ---------- */
  // wait：在城裡走動、等你去找的人 [單位, 從外地來的才用的 node, 名字, { tail 跟在第一位旁邊、R 只在這附近走、run 點了以後跑到主角面前、cry 靠近時喊的話 }]，第一位頭上有標記，點他才開演；神社的開場找小雪
  // npc：開演時才趕到的人；travel：旅途過場文字。其他在城裡的人（景綱、權六…）由 59 在開口前叫過來
  const OP = {
    1: { at: 'hub_city', wait: [['n_kagetsuna', 'gate', '景綱'], ['n_t_human_townswoman', 'gate', '阿松', { tail: 1 }]], npc: [], travel: '跟著阿松走出城門，沿著藥路往山裡去……', lines: G.LN('52_hub.1') },
    2: { at: 'hub_city', wait: [['n_fumiya', 'center', '文也']], npc: [['n_sohachi', '渡船夫']], travel: '渡船逆流而上。船夫一路沉默，只在經過水閘時低聲唸了一句佛號……', lines: G.LN('52_hub.2') },
    3: { at: 'hub_city', wait: [['n_fumiya', 'center', '文也']], npc: [['n_t_fox_elder', '狐族長者']], travel: '加入狐族的迎親隊。燈籠一盞盞亮起，隊伍沿著紅葉小徑緩緩前進……', lines: G.LN('52_hub.3') },
    4: { at: 'hub_shrine', npc: [['n_p_iwakura', '岩藏']], travel: '颯振翅而起，帶著你們越過雲層。腳下的高原，雷光一陣一陣閃爍……', lines: G.LN('52_hub.4') },
    5: { at: 'hub_city', wait: [['n_t_human_guard', 'east_arrival', '巡檢孫六'], ['n_oni_keeper', 'east_arrival', '鬼族守爐人', { tail: 1 }]], npc: [], travel: '你跟在押送隊伍後面出城。鬼族的守爐人一路回頭，像是在找什麼人……', lines: G.LN('52_hub.5') },
    6: { at: 'hub_shrine', npc: [], travel: '須佐之男的使者垂下一道雲梯。你們一階一階往上爬，城下的燈火越來越小……', lines: G.LN('52_hub.6') },
    7: { at: 'hub_city', wait: [['n_kagetsuna', 'gate', '景綱'], ['n_fumiya', 'center', '文也']], npc: [], travel: '入夜。你們從城牆的排水口偷偷出城，沿著米倉碼頭摸黑前進……', lines: G.LN('52_hub.7') },
    8: { at: 'hub_city', wait: [['n_t_human_guard', 'gate', '巡檢孫六']], npc: [['n_t_oni_veteran', '鬼族使者']], travel: '你護送人類代表的轎子上山。山路兩旁的楓葉紅得像火，林子裡始終有視線跟著……', lines: G.LN('52_hub.8') },
    9: { at: 'hub_city', wait: [['n_weaver_girl', 'east_arrival', '織娘之女', { R: 70, run: 1, cry: '有沒有人……誰來救救我娘！' }]], npc: [], travel: '絲線在你手中輕輕顫動，一路往北方指去。你們順著它，走向織殿……', lines: G.LN('52_hub.9') },
    10: { at: 'hub_city', wait: [['n_fumiya', 'center', '文也']], npc: [['n_migiwae', '漁婦']], travel: '水軍的船駛出河口。海面平靜得可怕，船頭的水卻一直往回流……', lines: G.LN('52_hub.10') },
    11: { at: 'hub_shrine', npc: [], stay: 1,   /* stay＝演完不送走：先分藥、送亡魂、到後山（原本直接被送進黃泉第一張圖，分藥那一步被跳過） */ travel: '小雪領著你們走進後山。封印石的裂縫裡吹出冰冷的風，路，一直往下……', lines: G.LN('52_hub.11') },
    12: { at: 'hub_shrine', npc: [], travel: '全員出陣。神社的鐘響了十二聲，你們踏上通往立約殿的最後一段路……', lines: G.LN('52_hub.12') }
  };
  HUB.OP = OP;
  function pt(v) { if (Array.isArray(v)) return v; const n = SC.def.nodes || {}; return n[v] || n.center || SC.def.start; }
  /* 開場的人頭上掛標記；離開再回來，標記還在 */
  let OPN = null;
  function placeOpening(c) { const o = OP[c], id = SC.id, me = OPN = { c, id, ns: [], lead: null };
    for (const [u] of o.npc) G.ANIM.load(u).catch(() => 0);
    const mark = (n, name) => { if (OPN !== me || SC.id !== id || !n) return; me.lead = n; HUB.marks = HUB.marks.filter(m => m.id !== 'op'); HUB.marks.push({ id: 'op', keep: id, n, x: n.x, y: n.y, label: name, kind: 'talk', main: true, run: () => runOpening(me) }); gKey = ''; };
    if (!o.wait || !G.AMB) { const x = G.NPC.find(n => n.npc === 'xue' && n.x > -999); if (x) mark(x, '小雪'); else G.STORY.later(20, () => { if (OPN === me && SC.id === id && F()['op' + c] !== 1) placeOpening(c); }); return; }
    /* r3.885.0：不叫他走到主角面前（從南門進城時，他會穿過主角走到另一邊，像滑過來）。他就在城裡平常走動的地方，頭上掛驚嘆號，主角走過去找他；從哪個門進來都一樣 */
    const put = ([u, a, name, w], k, at) => { w = w || {}; const p = at || (SC.stand ? SC.stand(...pt(a)) : pt(a));
      return G.AMB.add(u, p[0], p[1], Object.assign({ name, hold: true, px: p[0], py: p[1] }, w.tail ? { pace: 0 } : { pace: 1 }, w.R ? { R: w.R } : {})).then(n => { if (!n) return null; if (OPN !== me || SC.id !== id) { G.AMB.remove(n); return null; } me.ns.push(n); if (!k) { mark(n, name); if (w.cry) me.cry = [n, w.cry, 0]; if (w.run) me.run = 1; } return n; }); };
    /* 跟著的人（求景綱幫忙的阿松、被孫六押著的守爐人）站在第一位旁邊，走到哪跟到哪 */
    put(o.wait[0], 0).then(n => { if (!n) return; o.wait.slice(1).forEach((q, i) => { const tail = q[3] && q[3].tail; put(q, i + 1, tail ? [n.x - (n.face || 1) * 46, n.y + 3] : null).then(t => { if (t && tail) t._tail = n; }); }); }); }
  function runOpening(me) { const c = me.c, o = OP[c]; if (F()['op' + c] || G.DLG.active()) return; F()['op' + c] = 1; G.SAVE.markDirty(); OPN = null; HUB.marks = HUB.marks.filter(m => m.id !== 'op'); gKey = ''; const ns = me.ns.map(G.CAST.who), id = me.id, H = G.H; me.lead = G.CAST.who(me.lead); for (const n of ns) if (n) n._tail = null;
    const go0 = () => { if (SC.id !== id) return; G.DLG.start([act(() => G.UI.banner(HUB.chName(c), '序幕'))].concat(o.lines), () => { if (!o.stay) return travel(c, o.travel, ns); for (const n of ns) G.AMB && G.AMB.remove(n); F()['ch' + c] = 1; G.SAVE.markDirty(); if (G.QST && G.QST.build) G.QST.build(); }); };
    const go = () => { const n = me.lead; if (!me.run || !n || !G.AMB.list.includes(n)) return go0(); let k = 0; const sd = n.x < H.x ? -1 : 1, t = (SC.snap && SC.snap(H.x + sd * 58, H.y + 2, 'walk', 60)) || [H.x + sd * 58, H.y]; n._lw = 0; n.pace = 0; n.st = 'walk'; n.run = 1; n.tx = t[0]; n.ty = t[1]; n.onArrive = null;   /* 哭著跑到你面前 */
      const w = () => { if (SC.id !== id) return; if (Math.hypot(n.x - t[0], n.y - t[1]) < 4 || ++k > 90) { n.run = 0; n.st = 'idle'; n.face = -sd; H.face = sd; return go0(); } G.STORY.later(1, w); }; w(); };
    /* 這時才趕到的人：先放在畫面外，開口前（或輪到他說話時）由 59 帶他走進來 */
    if (!o.npc.length || !G.AMB) return go(); const h = SC.view().vw / 2 + 40, sd = me.lead && me.lead.x < H.x ? 1 : -1; let left = o.npc.length, on = 0; const one = () => { if (--left <= 0 && !on) { on = 1; go(); } };
    o.npc.forEach(([u, name], k) => { const x = H.x + sd * (h + k * 40), p = id === 'hub_shrine' ? [800 + k * 40, 846] : [x > 20 && x < SC.def.w - 20 ? x : H.x - sd * (h + k * 40), H.y + (k % 2 ? 14 : 0)];   /* 神社：從鳥居的石階上來 */ G.AMB.add(u, p[0], p[1], { name, hold: true }).then(n => { if (n) ns.push(n); one(); }, one); }); G.STORY.later(90, () => { if (!on) { on = 1; go(); } }); }
  /* 第 11 章：黃泉的路，等避難所和後山的事都做完才開（c11go）；以前已經下去過的存檔照舊能去 */
  HUB.locked = id => { const f = F(); if (chOf(id) !== 11 || f.c11go) return false; const s = (G.SAVE.data.qs || {}).c11_m1; if ((G.SAVE.data.seen || {})[id] || (s && (s.done || s.s >= 5)) || (G.CHEAT && G.CHEAT.on && G.CHEAT.on.free)) return false; return true; };
  function travel(c, text, ns, to) { if (HUB.locked(to || firstOf(c))) { for (const n of ns || []) G.AMB && G.AMB.remove(n); return G.UI.toast('先把避難所的事做完'); } const T = G.D.scenes[to]; if (T && T.quest && !/^(CAMP|WAR)_/.test(SC.id)) G.SAVE.data.qret = SC.id;   /* 從寨子、戰場回來：「返回」還是回到原本來的地方 */ HUB.card = { t: 0, text, title: c ? HUB.chName(c) : ((G.D.scenes[to] || {}).name || ''), to: to || firstOf(c), ns }; }
  HUB.travel = travel;
  /* 過場卡：淡入 → 文字 → 進入該章第一張圖 → 淡出 */
  function cardStep() { const K = HUB.card; if (!K) return; K.t++; G.IN.stick = null; G.IN.mx = G.IN.my = 0;
    if (K.t === 60) { for (const n of K.ns || []) G.AMB && G.AMB.remove(n); if (K.to === 'hub_city' && HUB.goCityAt) HUB.goCityAt('south'); else if (K.to && G.D.scenes[K.to]) SC.trans = { t: 0, to: K.to, at: null }; }   /* r3.767.0：任務傳送回兩岸城＝城南出入口 */   // 走一般換圖流程（含素材載入等待）
    if (K.t > 60 && SC.trans) K.t = Math.min(K.t, 100);   // 地圖還在載入：卡片停在全黑
    if (K.t > 170 || (K.t > 110 && K.skip)) HUB.card = null; }
  HUB.skipCard = () => { if (HUB.card) HUB.card.skip = true; };
  function cardDraw() { const K = HUB.card; if (!K) return; const ctx = G.ctx, a = K.t < 40 ? K.t / 40 : K.t > 140 ? Math.max(0, (170 - K.t) / 30) : 1;
    ctx.save(); ctx.fillStyle = `rgba(8,6,10,${Math.min(1, a * 1.1)})`; ctx.fillRect(0, 0, G.LW, G.LH); ctx.globalAlpha = Math.min(1, a);
    G.txt(K.title, G.LW / 2, G.LH * 0.4, 18, G.C.gold, 'center', G.FONT, 900);
    G.txt(K.text, G.LW / 2, G.LH * 0.52, 12, G.C.ink, 'center', G.FONT_S, 700); ctx.restore(); }

  /* ---------- 3. 章節完成 ---------- */
  HUB.chapterClear = function (c) { F()['clear' + c] = 1; G.SAVE.markDirty(); G.SAVE.flush(); };   // 「第X章 完」在後日談結束才出（87_story2）

  /* ---------- 4. 互動點：歸城石、渡口 ---------- */
  HUB.stoneHere = id => { const c = chOf(id); return !!(c && F().prologue && (id === firstOf(c) || (id === bossOf(c) && HUB.done(c)))); };
  HUB.goCity = () => { SC.trans = { t: 0, to: 'hub_city', at: null }; };
  /* r3.885.0：炭里村（打完第 5 章頭目、村人回來了才有路）：炭里大街的圍籬缺口、雙井木橋西岸各一塊路牌；從村子走出去回到路牌旁邊 */
  const KAYA = { W_R05_01: [1112, 606, [150, 694]], W_R05_03: [318, 506, [1522, 650]] }, kayaOn = id => !!(KAYA[id] && G.D.scenes.T_kayamori && G.AMB && G.AMB.P && G.AMB.P() >= 5.5);
  HUB.sideAt = (to, from) => from === 'T_kayamori' && KAYA[to] ? [KAYA[to][0], KAYA[to][1] + 34] : null; HUB.kayaSign = id => kayaOn(id) ? KAYA[id] : null;
  function buildMarks(id, fresh) { const d = SC.def, L = []; const c = chOf(id);
    if (HUB.stoneHere(id) && G.NAV && G.NAV.ensureStone) G.NAV.ensureStone();   // 歸城＝祈願石（24_nav 擺放與互動）
    if (d.quest && !d.noBack) { const s = d.start || pt('center'), back = G.SAVE.data.qret && G.D.scenes[G.SAVE.data.qret] ? G.SAVE.data.qret : 'hub_city';   // 任務地圖：返回原處
      L.push({ id: 'back', get go() { const r = G.SAVE.data.qret; return r && G.D.scenes[r] ? r : 'hub_city'; }, x: s[0] + 80, y: s[1], label: '返回・' + ((G.D.scenes[back] || {}).name || '兩岸城'), kind: 'look', run: () => { const L = G.EV && G.EV.bossLock && G.EV.bossLock(); if (L) return G.UI.toast(L);   /* r3.596.0：戰鬥中不能從任務地圖返回 */ G.DLG.start([{ choice: [
        { label: '回去', then: [act(() => travel(0, '你們沿著來時的路回去……', [], back))] }, { label: '留下', then: [] }] }]); } }); }
    if (false && id === 'hub_mountain' && F().prologue) {   // r3.18.4：後山與封印禁林合併，不再需要「往封印禁林」
      const n = (d.nodes || {}).stone_stand || pt('center'); L.push({ id: 'seal', x: n[0] - 260, y: n[1] + 120, label: '往封印禁林', kind: 'look', run: () => travel(0, '小雪提著燈，帶你們走進後山深處……', [], 'Q_field_seal_forest') }); }
    if (kayaOn(id)) { const k = KAYA[id]; L.push({ id: 'kaya_path', go: 'T_kayamori', x: k[0], y: k[1] + 14, label: '往炭里村', kind: 'look', main: false, run: () => G.DLG.start([{ choice: [{ label: '前往炭里村', then: [act(() => { G.SC.trans = { t: 0, to: 'T_kayamori', at: k[2].slice() }; })] }, { label: '不了', then: [] }] }]) }); }
    if (id === 'hub_city') { const g = pt('center'), FP = (SC.snap && SC.snap(100, 652, 'open', 60)) || [100, 652];   // r3.128.3：時雨移到西邊往神社傳點下方（河邊難走）   // r3.55.0：時雨移到河岸渡口（原本擠在中央路口）
      L.push({ id: 'ferry', hide: 1, x: FP[0], y: FP[1], label: '引路人・時雨', kind: 'talk', main: false, run: ferry });
      if (G.D.scenes.T_yokai) { const ea = (d.nodes || {}).east_arrival || [1560, 640], w = (SC.snap && SC.snap(ea[0] + 50, ea[1] - 15, 'open', 120)) || [ea[0] + 40, ea[1] - 15]; L.push({ id: 'yokai_path', go: 'T_yokai', x: w[0], y: w[1], label: '往妖怪村・東邊出口',   /* r3.83.0：入口移到中間道路右側出口（立牌處），不放橋邊 */ kind: 'look', main: false, run: () => G.DLG.start([...G.LN('yokai_path.1'), { choice: [{ label: '前往妖怪村', then: [act(() => { G.SC.trans = { t: 0, to: 'T_yokai', at: null }; })] }, { label: '不了', then: [] }] }]) }); }   // r3.20.0
      const mvSg = k => { const sg = G.AMB && G.AMB.list.find(n => /時雨/.test(n.name || '') && !n.qk && n.shop);   /* r3.21.0：只認城裡的傳送役時雨，不抓任務生成的同名 NPC */ if (sg) { const fm = HUB.marks.find(m => m.id === 'ferry'); if (fm) fm.n = sg;   /* r3.885.0：他會走動，標記跟著人 */ if (!sg.fer) { sg.fer = 1; sg.x = FP[0]; sg.y = FP[1]; sg.hold = true; sg.st = 'idle'; sg.face = 1; sg.onTalk = sg.ferTalk = n => !F().shg_tut ? shgTut(n, () => sg.ferTalk(n)) : G.DLG.start([...(Math.random() < 0.4 && G.AMB.dayLine && G.AMB.dayLine(n) || [say('shigure', rndL(['渡船、任務要去的地方、出陣，都可以找我。', '今天要去哪裡？河面很平，正好出船。', '有要送的地方就說，我記得的路比地圖還多。']))]), { choice: [{ label: '搭渡船', then: [act(ferry)] }, { label: '送我去任務的地方', then: [act(tripMenu)] }, { label: '出陣・合戰', then: [act(() => G.WARP && G.WARP.open(n, 'war'))] }].concat(G.YOKAIMORE && G.YOKAIMORE.unlocked && G.YOKAIMORE.unlocked() ? [{ label: '前往妖怪村', then: [act(toYokai)] }] : []).concat([{ label: '離開', then: [] }]) }]);   /* r3.668.0：時雨選項改成渡船／任務地點／出陣；妖怪村開放後多「前往妖怪村」 */ } } else if (k < 40 && G.SC.id === 'hub_city') G.STORY.later(60, () => mvSg(k + 1)); }; mvSg(0); }   // r3.18.0：時雨人物圖
    HUB.marks = fresh ? L : L.concat(HUB.marks.filter(m => m.q || m.id === 'gate' || /^trip:/.test(m.id) || (m.keep && m.keep === SC.id))); }
  HUB.travelTo = (to, text) => travel(0, text, [], to);
  function tripMenu() { const L = (HUB.marks || []).filter(m => m.trip).map(m => ({ label: m.label.replace(/^驛馬・/, ''), then: [act(() => m.trip())] }));
    if (!L.length) { G.DLG.start(G.LN('52_hub.13')); return; }
    if (L.length > 2 && G.INKP && G.INKP.trips) { G.INKP.trips((HUB.marks || []).filter(m => m.trip)); return; }   /* r3.827.0：超過兩處改開任務清單頁（451） */
    G.DLG.start([...G.LN('52_hub.14'), { choice: L.slice(0, 6).concat([{ label: '不了', then: [] }]) }]); }
  function ferry() { const L = []; for (let c = 1; c <= 12; c++) if (HUB.open(c) && G.D.scenes[firstOf(c)] && !HUB.locked(firstOf(c))) L.push({ label: HUB.chName(c) + (HUB.done(c) ? '（已完成）' : ''), then: [act(() => travel(c, '渡船載著你們離開兩岸城……', []))] });
    if (!L.length) { G.DLG.start(G.LN('52_hub.15')); return; }
    if (L.length > 3 && G.ROUTE && G.ROUTE.open) { G.ROUTE.open(1); return; }   /* r3.827.0：章節多了改開選章頁（跟城南街道同一頁，走水路） */
    L.push({ label: '不了', then: [] });
    G.DLG.start([...G.LN('52_hub.16'), { choice: L.slice(-7) }]); }
  HUB.ferry = ferry;
  /* r3.668.0：時雨送去妖怪村——第一次有引導對話（河童長者知道祕境的路），之後隨機短句 */
  const rndL = G.FN.pick;
  function toYokai() { const f = F(), first = !f.shg_yv, go = () => { f.shg_yv = 1; G.SAVE.markDirty(); travel(0, '小船鑽進東邊的林間水道……', [], 'T_yokai'); };
    const L = first ? G.LN('52_hub.17')
      : [say('shigure', rndL(['又要去妖怪村？替我向蓬庵問聲好。', '水道今天有點霧，抓緊船舷。', '去妖怪村啊。河童長者要是又出難題，別理他就好。']))];
    G.DLG.start(L.concat([{ choice: [{ label: '出發', then: [act(go)] }, { label: '再等等', then: [] }] }])); }
  /* r3.669.0：時雨教學——第一次到兩岸城（舊存檔＝第一次跟時雨說話）：自我介紹、傳送、右上小地圖（分頁／收起／鏡頭／行旅繪圖） */
  function shgTut(n, after) { const f = F(), end = () => { f.shg_tut = 1; HUB.marks = HUB.marks.filter(m => m.id !== 'in5'); G.SAVE.markDirty(); if (after) after(); if (G.STORY.introCheck) G.STORY.introCheck(); };
    const go = () => G.STORY.later(4, () => G.TUT.sg(() => G.STORY.later(8, () => G.DLG.start([...G.LN('tut.sg9'), { choice: [{ label: '我記住了', then: [act(end)] }, { label: '再說一次', then: [act(go)] }] }]))));   /* r3.894.0：真的點一遍給他看（447 T.sg） */
    G.DLG.start(G.LN('tut.sg0'), go); }
  HUB.shgTut = shgTut;
  /* r3.768.0：時雨教學改成「走到時雨旁邊才開始」（跟其他開場一樣）；原本一進城 90 格就自動開始，會搶在城南衛兵的開場前面。
     要從外面走進來才算（一進城就站在旁邊不算）；城裡還有沒播的走近劇情、對話中、戰鬥中都先等。 */
  let tutArm = 0, tutGen = 0;
  function tutTry(g) { if (g !== tutGen || F().shg_tut || SC.id !== 'hub_city') return; G.STORY.later(20, () => tutTry(g));
    const sg = G.AMB && G.AMB.list.find(n => /時雨/.test(n.name || '') && !n.qk && n.shop); if (!sg) return;
    const d = Math.hypot(G.H.x - sg.x, (G.H.y - sg.y) * 1.4), R = G.HERO_H * SC.depth(G.H.y) * 1.8;
    if (d >= R) { tutArm = 1; return; } if (!tutArm) return;
    const Q = G.QST, busy = SC.trans || G.DLG.active() || (G.STORY && G.STORY.cut) || G.MENU.open || G.E.some(e => e.st !== 'dead') || HUB.card || (G.HW && G.HW.sc) || (Q && Q.marks.some(m => m.near && !m.fired && !m.dead));
    if (busy) return; tutArm = 0; sg.face = G.H.x < sg.x ? -1 : 1; shgTut(sg); }
  HUB.toYokai = toYokai;

  /* ---------- 5. 下一步導引 ---------- */
  // 回傳 { text, x, y, label } 或 null；只在「劇情沒有給目標」時接手
  let gCache = null, gKey = '';
  function exitTo(goalMap) {   // 同一章：BFS 找下一個出口（快取到換圖或進度改變為止）
    const S = G.D.scenes, seen = { [SC.id]: null }, Q = [SC.id];
    while (Q.length) { const id = Q.shift(); if (id === goalMap) break; for (const p of (S[id] || {}).portals || []) if (S[p.to] && !(p.to in seen)) { seen[p.to] = id; Q.push(p.to); } }
    if (!(goalMap in seen)) return null; let id = goalMap, steps = 0; while (seen[id] !== SC.id && seen[id] !== null) { id = seen[id]; steps++; }
    const p = SC.def.portals.find(q => q.to === id); return p ? { p, steps: steps + 1 } : null; }
  /* ---------- 怎麼去（r3.894.0）：全遊戲的指路只問這裡 ----------
   * HUB.to(圖) → { x, y, label, how }＝往這裡走（下一個出口、入口，或要找的人）
   *              { atlas: 圖, label, how }＝太遠或路不相連：點小地圖打開行旅繪圖，選這張圖
   *              null＝現在沒有路（要靠劇情帶過去）
   * 路＝每張圖的出口＋不是門的入口（LINK）＋探索區（98）＋這張圖上會帶人走的標記（標記的 go＝通到哪張圖）。
   * 走兩張圖以內就到、或比行旅繪圖多走不超過兩張 → 用走的；任務地圖沒有路，一律回兩岸城找時雨。 */
  const LINK = [['hub_city', 'T_yokai'], ['T_yokai', 'T_yukimi'], ['G06', 'G08'], ['G10', 'G11'], ['G11', 'G12'], ['G12', 'G14'], ['G12', 'G15'], ['G12', 'G16'], ['SZ34', 'SZ35'], ['G06', 'E02'], ['E02', 'G06'], ['E02', 'E01'], ['E01', 'E02'], ['E01', 'G06'], ['G06', 'T01'], ['T01', 'G06'], ['T01', 'T04'], ['T04', 'T01'], ['T04', 'G06'], ['G06', 'T04']];
  let GR = null, WK = '', WV = null;
  function graph() { const S = G.D.scenes, k = SC.id + '|' + Object.keys(S).length; if (GR && GR.k === k) return GR; GR = { k, f: {}, b: {} };
    const add = (a, b) => { if (!S[a] || !S[b] || a === b) return; (GR.f[a] = GR.f[a] || []).push(b); (GR.b[b] = GR.b[b] || []).push(a); };
    for (const id in S) for (const p of S[id].portals || []) if (!p.hide && !p.hidden) add(id, p.to);
    for (const [a, b] of LINK.concat(G.EXPLORE && G.EXPLORE.links ? G.EXPLORE.links() : [])) add(a, b); return GR; }
  const bfs = (from, E, first) => { const d = { [from]: 0 }, pv = {}, q = [from]; while (q.length) { const a = q.shift(); for (const b of (a === from && first) || E[a] || []) if (!(b in d)) { d[b] = d[a] + 1; pv[b] = a; q.push(b); } } return { d, pv }; };
  function way(to) { const S = G.D.scenes, id = SC.id, g = graph(), A = bfs(id, g.f, (g.f[id] || []).concat(HUB.marks.flatMap(m => m.go || []).filter(k => S[k]))), X = G.ROUTE && G.ROUTE.X; let at = null, ad = 99;
    if (X) { const B = bfs(to, g.b).d, mx = HUB.maxCh ? HUB.maxCh() : 12; for (let c = 0; c <= mx; c++) for (const m of X.listOf(c)) if (B[m] < ad && X.canGo(m, c)) { ad = B[m]; at = m; } }
    if (A.d[to] !== undefined && (!at || A.d[to] <= Math.max(2, ad + 2))) { let s = to; while (A.pv[s] !== id) s = A.pv[s]; return { s, n: A.d[to] }; }
    return at ? { atlas: at, n: ad } : null; }
  const guide9 = () => (G.AMB && G.AMB.list.find(n => /時雨/.test(n.name || '') && n.shop && n.x > -900)) || HUB.marks.find(m => m.id === 'ferry');
  HUB.to = function (to) { const S = G.D.scenes, id = SC.id; if (to === 'Q_field_seal_forest') to = 'hub_mountain'; if (!S[to] || to === id) return null; const nm = k => G.FN.mapName(k);
    const k = id + '|' + to + '|' + HUB.marks.length + '|' + Object.keys(G.SAVE.data.seen || {}).length + '|' + (F().atlas ? 1 : 0) + '|' + Math.floor((G.t || 0) / 120); if (k !== WK) { WK = k; let w = way(to); if (!w) w = id === 'hub_city' ? { city: 1 } : way('hub_city'); WV = w; }
    const w = WV; if (!w) return null; if (w.atlas) return { atlas: w.atlas, label: nm(w.atlas), how: '點小地圖，前往' + nm(w.atlas) };
    if (w.city) { const d = S[to], n = d.quest || d.dungeon ? guide9() : null, b = !n && chOf(to) && chOf(to) <= 12 ? HUB.marks.find(m => m.id === 'south') || guide9() : null, o = n || b; if (!o) return null; const sg = o.id !== 'south'; return { x: o.x, y: o.y, label: sg ? '時雨' : '告示牌', how: sg ? '找城西側的時雨' : '看宮門旁的告示牌' }; }
    const p = (SC.def.portals || []).find(q => q.to === w.s && !q.hide && !q.hidden), m = !p && (HUB.marks.find(q => [].concat(q.go || []).includes(w.s)) || HUB.marks.find(q => q.x > -999 && String(q.label || '').includes(nm(w.s)))); if (p) { const [x, y] = portalXY(p); return { x, y, label: nm(w.s), how: '往' + nm(w.s) }; }
    const mw = m && m.x < -999 ? m._who : null; if (mw && mw.x > -999) return { x: mw.x, y: mw.y, label: mw.name || mw.label, how: '找' + (mw.name || mw.label) + '，往' + nm(w.s) };   /* 船、傳送收在某個人的對話裡（264 MERGE、225 STAND）：指那個人 */
    return m ? { x: m.x, y: m.y, label: m.label, how: '往' + nm(w.s) } : { how: '往' + nm(w.s) }; };
  /* 指引只寫「要去哪張圖」（map）→ 這裡補上怎麼走 */
  HUB.fill = g => { if (!g || g.x !== undefined || g.atlas || !g.map || g.map === SC.id) return g; const w = HUB.to(g.map); return w ? Object.assign({}, g, w) : g; };
  function portalXY(p) { if (p.rect) return [(p.rect[0] + p.rect[2]) / 2, p.rect[1] - 16]; const x = p.line[0][0] + (p.id === 'west' ? 60 : -60), y = (p.line[0][1] + p.line[1][1]) / 2; return [x, y]; }
  function goal() {
    const xp = G.XE && G.XE.pend(), id = SC.id, c = HUB.cur(), key = id + '|' + c + '|' + (F()['op' + c] ? 1 : 0) + '|' + HUB.marks.length + '|' + (G.NAV ? G.NAV.list.length : 0) + '|' + (xp ? xp.c : 0);
    if (key === gKey) return gCache; gKey = key; gCache = null;
    if (c > 12 || !F().prologue) return null;
    if (xp) return (gCache = G.XE.guide());   /* r3.263.0：章末封印檢查優先（不再出現「回到第一章的第一站」） */
    if (id === 'hub_mountain') return null;
    { const m = HUB.pending(c) && OP[c].at === id && HUB.marks.find(k => k.id === 'op'); if (m) return (gCache = { text: '和' + m.label.replace(/^巡檢/, '') + '說話', get x() { return m.x; }, get y() { return m.y; }, label: m.label }); }
    const here = chOf(id), stone = HUB.stoneHere(id) && G.NAV && G.NAV.list.find(o => o.save);
    if (id === 'hub_shrine') return (gCache = { text: '穿過鳥居，前往兩岸城', map: 'hub_city' });
    if (id === 'hub_city') { const f = HUB.marks.find(m => m.id === 'ferry');
      if (HUB.pending(c) && OP[c].at === 'hub_shrine') return (gCache = { text: '和小雪一起回神社', map: 'hub_shrine' });
      return (gCache = f ? { text: '到城西側找時雨，前往' + HUB.chName(c), get x() { return f.n ? f.n.x : f.x; }, get y() { return f.n ? f.n.y : f.y; }, label: '時雨' } : null); }
    const sd = SC.def || {}; if (sd.safe || id === 'T_yokai' || id === 'D_TRAIN') return (gCache = { text: '回兩岸城，前往' + HUB.chName(c), map: 'hub_city' });   // r3.100.0：妖怪村等城鎮不屬於章節路線，一律指回兩岸城
    if (!here) return null;
    if (here !== c || HUB.done(here)) return (gCache = stone ? { text: '到祈願石回兩岸城', x: stone.x, y: stone.y, label: '祈願石' } : { text: '回兩岸城', map: 'hub_city' });
    return null;   // 本章進行中：交給劇情／既有「往東前進」
  }
  HUB.goal = goal; HUB.chOf = chOf; HUB.bossOf = bossOf; HUB.firstOf = firstOf; HUB.exitTo = exitTo; HUB.portalXY = portalXY; HUB.ids = ids;
  const ob0 = G.STORY.objective.bind(G.STORY), tg0 = G.STORY.target.bind(G.STORY);
  // 劇情腳本（06 的各圖 obj）有自己的目標時優先；其次 HUB／任務導引；最後才是「往東前進」
  const own = () => { const s = G.STORY.scnObj && G.STORY.scnObj(); return s || ''; };
  G.STORY.objective = function () { const o = own(); if (o) return o; const g = HUB.goal(); if (g) return g.text; return ob0(); };
  G.STORY.target = function () { if (own()) return tg0(); const g = HUB.fill(HUB.goal()); if (g && (g.x !== undefined || g.atlas)) return { x: g.x, y: g.y, label: g.label, atlas: g.atlas, how: g.how }; return g ? null : tg0(); };   /* r3.894.0：atlas＝要從小地圖過去；how＝怎麼走 */

  /* ---------- 6. 接上遊戲迴圈 ---------- */
  const en0 = G.STORY.onEnter.bind(G.STORY);
  G.STORY.onEnter = function (id) { relink(); en0(id); if (id === 'hub_city' && !F().shg_tut) { tutArm = 0; const g = ++tutGen; G.STORY.later(30, () => tutTry(g)); }   /* r3.768.0：時雨教學＝走到時雨旁邊才開始 */ buildMarks(id, true); gKey = ''; lastDone = null;
    const c = HUB.cur();
    if ((id === 'hub_city' || id === 'hub_shrine') && F().prologue && HUB.pending(c) && OP[c].at === id)
      G.STORY.later(c === 1 ? 50 : 40, () => { if (SC.id === id) placeOpening(c); }); };
  const st0 = G.STORY.step.bind(G.STORY);
  let lastDone = null;
  G.STORY.step = function () { st0(); if (OPN && OPN.cry && !G.DLG.active() && G.AMB) { const [n, t, k] = OPN.cry; if (G.t > k && n.x > -900 && Math.hypot(G.H.x - n.x, G.H.y - n.y) < 480) { G.AMB.bubble(n, t, 170); OPN.cry[2] = G.t + 420; } } for (const m of HUB.marks) if (m.n && m.n.x > -999 && (m.keep || m.x > -999)) [m.x, m.y] = G.AMB.at(m.n);   /* 標記跟著人走（兩位合成一位時，59 swap 會把 m.n 換成留下的那位） */
    const ch = chOf(SC.id); if (ch) { const dn = HUB.done(ch); if (dn !== lastDone) { lastDone = dn; buildMarks(SC.id); gKey = ''; } }   // 頭目剛擊敗：補上歸城石
    if (G.DLG.active() || HUB.card) return; const cur = G.UI.near; if (cur && HUB.marks.includes(cur)) return; const R0 = 54 * SC.depth(G.H.y); let best = R0, pick = null;   /* r3.277.1：互動範圍 70 → 54×景深 */
    const Q = G.QST; for (const m of HUB.marks) { if (m.hide || m.hit === false || (Q && m.q && Q.shadowed && Q.shadowed(m))) continue; const hp = m.hit || [m.x, m.y], d = Math.hypot(G.H.x - hp[0], (G.H.y - hp[1]) * 1.6); if (d >= R0) continue;   /* r3.854.0：m.hit＝站在哪裡調查（東西在水上）；false＝只標位置，還不能點 */
      const sc = d - (m.q && Q.pri ? Q.pri(m) * 10 + 15 : m.keep && m.main ? 90 : 0); if (sc < best) { best = sc; pick = m; } }   // 範圍內：任務點（主線＞對話目標＞委託）優先，其次距離
    if (pick && (!cur || cur.amb || pick.q || pick.main)) G.UI.near = pick; };   // 任務點一律優先；其他 HUB 點只蓋過路人
  const it0 = G.STORY.interact.bind(G.STORY);
  G.STORY.interact = function (m) { if (!HUB.marks.includes(m)) return it0(m); G.UI.near = null; const Q = G.QST, go = k => { if (Q) Q.tapQ = k.q ? k.q.id : null; k.run(); };   /* tapQ＝玩家自己點的是哪一件任務（356 現場戲：點的那件先演） */
    /* 同一個人（或同一個點）身上有好幾件任務：先選要做哪一件（原本只出得來最優先的那件，另一件永遠點不到）；做完後的閒聊不列 */
    const L = [], af = k => /:after$/.test(k.id || ''); if (m.q) for (const k of [m].concat(HUB.marks)) if (k.q && k.run && !k.hide && k.hit === undefined && k.x > -999 && !af(k) && Math.hypot(k.x - m.x, k.y - m.y) < 30 && !L.some(o => o.q === k.q)) L.push(k);
    if (L.length < 2) return go(m);
    G.DLG.start([{ who: m.kind === 'talk' ? m.label : '', text: m.kind === 'talk' ? '……有什麼事？' : '（這裡不只一件事。）' }, { choice: L.map(k => ({ label: (k.main || k.q.main ? '【主線】' : '【支線】') + k.q.title, then: [{ do: () => G.STORY.later(2, () => { if (HUB.marks.includes(k) || (Q && Q.marks.includes(k))) go(k); }) }] })).concat([{ label: '離開', then: [] }]) }]); };
  /* 互動點外觀：沿用劇情標記畫法（暫時把 HUB 的點餵給它） */
  const dm0 = G.STORY.drawMarks.bind(G.STORY);
  G.STORY.drawMarks = function () { for (const m of (G.QST && G.QST.marks) || []) if (m.n && m.n.x > -999 && (G.NPC.includes(m.n) || (G.AMB && G.AMB.list && G.AMB.list.includes && G.AMB.list.includes(m.n)) || !G.AMB)) [m.x, m.y] = m.n.at || [m.n.x, m.n.y];   /* r3.293.1：委託人會踱步，標記跟著人 */
    if ((G.TK && G.TK.LIVE && G.TK.LIVE.on) || (G.QSTAGE && G.QSTAGE.dim)) return; dm0(); const ctx = G.ctx, Z = SC.zoom();   /* 天下爭霸合戰：店家、委託人的名牌和光圈不出現 */
    const seenL = [], tQ = new Set(); for (const k of HUB.marks) if ((k.q || k._z || k.top) && !k.hide && !k.noTag && k.x > -900) { const o = G.STAND.owner(k); if (o) tQ.add(o); }   /* 一個人頭上只有一塊牌子：有任務、演出的牌子時，他平常的名牌先不掛 */
    for (const m of HUB.marks) { if (m.hide || m.noTag || (!m.q && m.n && m.n.mate && m.n.st === 'talk' && G.UI.near !== m)) continue; /* 兩個人正在聊天：名牌先收，不擋他們的泡泡；noTag＝可以談，但頭上不掛名牌（跟在身邊的小雪） */ if (seenL.some(o => o.label === m.label && Math.abs(o.x - m.x) < 24 && Math.abs(o.y - m.y) < 24)) continue; seenL.push(m);   /* r3.366.0：同一人身上多個記號只畫一個名牌 */ const a = 0.55 + 0.45 * Math.sin(G.t * 0.1), ex = /^ex[:_]/.test(m.id), col = ex ? '236,226,206' : '255,214,120';
      const ow = G.STAND.owner(m), at = ow || m; if (ow && !m.q && !m._z && !m.top && tQ.has(ow)) continue;   /* r3.883.0：名牌、地上的光都跟著它自己的人或物件（59 owner） */
      if (!m._obj && m.kind !== 'talk' && !G.STAND.man(ow)) { const w9 = ow && ow.qsimg && ow.wk ? Math.min(2.2, Math.max(1, ow.wk * 0.8)) : 1, rx = (24 + a * 5) * w9, ry = 7.5 + a * 2; ctx.save(); ctx.translate(at.x, at.y); ctx.scale(1, ry / rx); const gg = ctx.createRadialGradient(0, 0, 0, 0, 0, rx); gg.addColorStop(0, `rgba(${col},${0.22 + 0.2 * a})`); gg.addColorStop(0.6, `rgba(${col},${0.12 + 0.12 * a})`); gg.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(0, 0, rx, 0, 6.283); ctx.fill(); ctx.restore(); }   // r3.104.2：柔邊（不畫硬邊橢圓）   // r3.91.0：有物件（路標、調查物）就不畫地上黃圈；探索入口文字改米白
      const ly0 = m.y - G.HERO_H * (G.SC.depth ? G.SC.depth(m.y) : 1) * (m.lh || 1.0), ly = G.markTop ? G.markTop(at.x, at.y, ly0, m.label, ow) : ly0;   /* r3.265.0：大型角色的名牌放到頭上 */   /* r3.204.0：標籤高度跟著場景人物比例；m.lh＝個別指定（例：站著人的互動點要高過頭） */
      if (SC.P3 && SC.P3.w > 0.5 && G.UI.near !== m) { const q = SC.toScreen(at.x, ly, at.y), hw = G.SUMI.wd('◇ ' + m.label, 12) / 2 + 12; if ((q.x - hw < 150 + (G.SAFE.l || 0) && q.y < 170 + (G.SAFE.t || 0)) || (q.x + hw > G.LW - 252 - (G.SAFE.r || 0) && q.y < 92 + (G.SAFE.t || 0))) continue; }   /* 遠近鏡頭：後排常在畫面上方，名牌壓到左右上角的面板時先不畫 */
      if (ow) G.NTAG(ow, '◇ ' + m.label, { on: G.UI.near === m, col: ex ? '#F2E6CC' : '#FFD678', lh: m.lh }); else SC.over(at, ly, () => G.SUMI.tag(0, 0, '◇ ' + m.label, { own: at, on: G.UI.near === m, col: ex ? '#F2E6CC' : '#FFD678' })); }
    /* 沒有互動點的人（到訪、演出中等你去說話）：一樣掛在他頭上；同行的人跟夥伴一樣不掛 */
    for (const e of (G.MEV && G.MEV.here && G.MEV.here()) || []) G.NTAG(e.n, '◇ ' + e.name, { on: G.UI.near && G.UI.near.own === e.n });
    const nk = G.UI.near; if (nk && nk.own) G.NTAG(nk.own, '◇ ' + (nk.tag || nk.own.name || nk.label), { on: 1 }); };
  let cT = -1; const card = () => { if (cT !== G.t) { cT = G.t; cardStep(); } cardDraw(); };   // 過場卡每幀推進一次（UI／對話／選單任一繪製路徑都會呼叫）
  const ud0 = G.UI.draw.bind(G.UI); G.UI.draw = function () { ud0(); card(); };
  const dd0 = G.DLG.draw.bind(G.DLG); G.DLG.draw = function () { dd0(); card(); };
  // 過場卡期間：點擊＝加速；不把點擊傳給遊戲（捕獲階段攔下）
  window.addEventListener('pointerdown', e => { if (HUB.card) { HUB.skipCard(); e.stopImmediatePropagation(); e.preventDefault(); } }, true);
}));

/* ■ 65_maps
 * 說明    : 第 3～12 章換成新地圖（每章 5 張一本道：前 4 張左右相連，第 5 張頭目場只能從左邊進出）。
 *           ・每章第一張往左＝回兩岸城（從城南出口進城）；兩岸城下方「城南出口」＝選章節街道（取代找時雨）。
 *           ・頭目場搬家：第 3 章 鳥居坂→狐社前庭；第 7 章 月下渡口→月下渡口戰場；第 9 章 崖邊茶屋→八絃蛛窟；第 11 章 黃泉之門→黃泉淨化之地。
 *             頭目註冊、抉擇加成、封印門跟著搬；擊敗旗標新舊兩個名字互相同步（舊存檔、舊條件都照常成立）。
 *           ・炭里（炭里村）不再使用：任務、居民、店舖改到第 5 章「炭里長屋」。寄居地改為楓谷村後方的岔路（村子還在第 8 章裡）。
 *           ・任務地圖：兩岸城城南、以及該章地圖上都會出現「任務傳送點」；任務地圖之間直接傳送；做完後的返回點一律回兩岸城。
 *           ・怎麼走一律問 52_hub 的 HUB.to（r3.894.0，原本這裡另外蓋了一層）。
 * 依賴    : 52_hub（HUB）、53_quest（Q）、18_world（WD）、26_boss（G.BOSS.MAP）、25_walk（G.WALK）、02_scene（checkPortals）。
 */
G.MOD(670, '65_maps', (function () {
  'use strict';
  const Q = G.QST, SC = G.SC, WD = G.WORLD, HUB = G.HUB, F = G.FN.flags; if (!Q || !HUB || !WD) return;
  const say = G.FN.say, act = G.FN.act;
  const SOUTH = { rect: [748, 900, 880, 941], arr: [812, 860], mark: [892, 892], sign: [690, 298],   /* r3.465.0：告示牌移到宮門左邊 */ yk: [1600, 624] };   // r3.169.0：sign＝新告示牌放在中央大路右側   // r3.129.0：新圖城南出口＝中央大路底
  const BM = { W_R03_07: 'W_R03_05', W_R07_07: 'R07_OSAKABE_TRIAL', W_R09_07: 'BG_R09_TS01', W_R11_05: 'BG_R11_IZ01' };   // 舊頭目圖 → 新頭目場
  const QMAP = { T_kayamori: 'W_R05_05' };
  const QSTEP = [['c7_m4', 1, 'R07_OSAKABE_TRIAL'], ['c11_m4', 1, 'BG_R11_IZ01'], ['c11_after', 0, 'BG_R11_IZ01'], ['c11_after', 1, 'BG_R11_IZ01']];
  const nm = G.FN.mapName;
  /* ---------- 1. 任務資料改指新地圖 ---------- */
  for (const q of Q.L) { if (q.giver && QMAP[q.giver.map]) q.giver.map = QMAP[q.giver.map]; for (const s of q.steps || []) if (QMAP[s.map]) s.map = QMAP[s.map]; }
  for (const [id, i, m] of QSTEP) { const q = Q.by[id]; if (q && q.steps[i]) q.steps[i].map = m; }
  for (const o in BM) if (Q.bossMod && Q.bossMod[o]) { Q.bossMod[BM[o]] = Q.bossMod[o]; delete Q.bossMod[o]; }
  /* ---------- 2. 頭目註冊搬家＋擊敗旗標同步 ---------- */
  function bossMove() { const B = G.BOSS; if (!B || !B.MAP) return; for (const o in BM) if (B.MAP[o]) { B.MAP[BM[o]] = B.MAP[o]; delete B.MAP[o]; } }
  function flagSync() { const f = F(); if (!f) return; let ch = 0;
    for (const o in BM) { const a = 'boss_' + o, b = 'boss_' + BM[o]; if (f[a] && !f[b]) { f[b] = 1; ch = 1; } if (f[b] && !f[a]) { f[a] = 1; ch = 1; } }
    if (ch) G.SAVE.markDirty(); }
  /* ---------- 3. 出口：每章第一張往左回兩岸城 ---------- */
  function linkFirst(id) { const d = G.D.scenes[id], c = HUB.chOf(id); if (!d || !c || c > 12 || HUB.firstOf(c) !== id) return;   /* r3.461.0：外傳等 12 章以後不套（G01 的西出口原本被改成回兩岸城，走不到峽谷吊橋；回程用棧橋渡船夫） */ d.portals = d.portals || [];
    if (d.portals.some(p => p.to === 'hub_city')) return;
    const wk = G.WALK && G.WALK.M[id] && G.WALK.M[id].portals && G.WALK.M[id].portals.west, w = d.portals.find(p => p.id === 'west');
    if (w) { w.to = 'hub_city'; return; }
    const line = wk && wk.line; if (!line) return; d.portals.push({ id: 'west', to: 'hub_city', line, arrival: wk.arrival || d.start }); }
  const cp0 = SC.checkPortals.bind(SC);
  SC.checkPortals = function () { const was = this.trans, from = this.id; cp0();
    if (!was && this.trans && this.trans.to === 'hub_city' && HUB.chOf(from) && !this.trans.keep) this.trans.at = SOUTH.arr.slice();   /* r3.411.0：keep＝指定落點（歸城、合戰結束） */
    if (!was && this.trans && this.trans.to === 'hub_city' && from === 'T_yokai') this.trans.at = SOUTH.yk.slice(); };   // r3.43.0：妖怪村回城＝東邊路口   // 從各章回城：出現在城南
  HUB.goCity = () => { SC.trans = { t: 0, to: 'hub_city', at: SOUTH.arr.slice() }; };
  /* ---------- 4. 兩岸城城南出口：選章節 ---------- */
  function chooser() { const L = []; for (let c = 1; c <= 12; c++) if (HUB.open(c) && G.D.scenes[HUB.firstOf(c)]) L.push({ label: (c === HUB.cur() ? '◆ ' : '') + (WD.CH ? WD.CH[c] : '第' + c + '章') + '・' + nm(HUB.firstOf(c)) + (HUB.done(c) ? '　✓' : ''), then: [act(() => HUB.travel(c, '你們出了城南，沿著街道往「' + nm(HUB.firstOf(c)) + '」去……', []))] });
    if (!L.length) { G.DLG.start(G.LN('65_maps.1')); return; }
    L.reverse(); const page = (A, i) => { const P = A.slice(i, i + 5); if (A.length > i + 5) P.push({ label: '更早的章節…', then: [act(() => G.STORY.later(2, () => G.DLG.start([{ choice: page(A, i + 5) }])))] }); return P.concat([{ label: '不了', then: [] }]); };
    G.DLG.start([...G.LN('65_maps.2'), { choice: page(L, 0) }]); }
  /* ---------- 5. 任務地圖傳送點 ---------- */
  const isQ = id => !!(G.D.scenes[id] && G.D.scenes[id].quest);
  const st = id => (G.SAVE.data.qs || {})[id];
  function pendingTrips() { const out = []; for (const q of Q.L) { const s = st(q.id); if (!s || s.done) continue; const step = q.steps[s.s]; if (!step || !isQ(step.map) || step.map === SC.id || step.map === 'Q_field_seal_forest') continue;
      if (Q.trip && Q.trip[step.map] && Q.trip[step.map].need && !Q.trip[step.map].need()) continue; if (!out.some(o => o.to === step.map)) out.push({ to: step.map, q }); } return out; }
  function tripRun(to) { G.DLG.start([say('', '（要前往「' + nm(to) + '」嗎？）'), { choice: [{ label: '出發', then: [act(() => { HUB.travel(0, '你們朝「' + nm(to) + '」出發……', [], to); G.SAVE.data.qret = 'hub_city'; })] }, { label: '不了', then: [] }] }]); }
  function placeTrips() { const id = SC.id, c = HUB.chOf(id), here = id === 'hub_city' || isQ(id) || c; if (!here) return;
    HUB.marks = HUB.marks.filter(m => !/^qtp:/.test(m.id) && m.id !== 'south' && !(id === 'hub_city' && /^trip:/.test(m.id)));
    const L = pendingTrips().filter(t => id === 'hub_city' || (isQ(id) ? t.q.steps.some(x => x.map === id) : (!t.q.ch || t.q.ch === c))); const d = SC.def;   // r3.53.0：任務地圖只放同一任務（連續任務）的下一張
    if (id === 'hub_city') { for (const t of L) HUB.marks.push({ id: 'qtp:' + t.to, hide: 1, x: -9999, y: -9999, label: (t.q.main ? '◆ ' : '') + nm(t.to), kind: 'look', main: false, trip: () => { HUB.travel(0, '時雨的渡船載著你們，朝「' + nm(t.to) + '」去……', [], t.to); G.SAVE.data.qret = 'hub_city'; }, run() {} }); }   // r3.41.0：城裡不放任務傳送點，找渡口時雨「任務地點」前往
    else L.slice(0, 4).forEach((t, i) => { let p = id === 'hub_city' ? [SOUTH.mark[0] - 200 - i * 130, SOUTH.mark[1] - 50] : (d.nodes && d.nodes.west_arrival) ? [d.nodes.west_arrival[0] + 190, d.nodes.west_arrival[1] - 40 + i * 50] : [d.w / 2, d.h * 0.7];
      if (SC.snap) p = SC.snap(p[0], p[1], 'open', 200) || p;
      HUB.marks.push({ id: 'qtp:' + t.to, go: t.to, trip: () => tripRun(t.to), x: p[0], y: p[1], label: '任務傳送・' + nm(t.to), kind: 'look', main: !!t.q.main, run: () => tripRun(t.to) }); });
    if (id === 'hub_city') HUB.marks.push({ id: 'south', x: SOUTH.sign[0], y: SOUTH.sign[1] - 10, label: '告示牌', kind: 'look', main: false, run: board, _obj: 1 });   // r3.100.0：有立牌，不畫地面黃圈
    if (isQ(id)) { const qr = G.SAVE.data.qret; for (const m of HUB.marks) if (m.id === 'back') m.label = '返回・' + nm(qr && G.D.scenes[qr] ? qr : 'hub_city'); } }   // r3.54.0：顯示實際返回地點（試煉場回後山）
  /* ---------- 7. 掛勾 ---------- */
  const en0 = G.STORY.onEnter; G.STORY.onEnter = function (id) { bossMove(); flagSync(); linkFirst(id); en0.call(G.STORY, id); try { placeTrips(); } catch (e) { console.warn('maps', e); } };
  let tk = 0; const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0(); tk++; /* r3.43.0：不再走進城南自動跳選單，改看告示牌 */ if (tk % 90 === 0) { flagSync(); placeTrips(); } };
  const boot0 = G.ASSET.boot.bind(G.ASSET); G.ASSET.boot = () => boot0().then(r => { bossMove(); for (let c = 1; c <= 12; c++) linkFirst(HUB.firstOf(c)); return r; });
  /* r3.169.0：城南告示牌兼委託公告板（點了先選） */
  function board() { if (!G.BOARD || !G.BOARD.openBoard) return chooser(); const L = f => [{ do: () => G.STORY.later(2, f) }];
    G.DLG.start([...G.LN('65_maps.3'), { choice: [{ label: '委託公告板', then: L(() => G.BOARD.openBoard()) }, { label: '街道路程', then: L(chooser) }, { label: '離開', then: [] }] }]); }
  /* r3.43.0：城南告示牌（pr_village 立牌），畫在地面層 */
  let BU = null; G.ANIM.load('pr_village').then(u => { BU = u; }, () => 0);
  const dmB = G.STORY.drawMarks.bind(G.STORY); G.STORY.drawMarks = function () { { const k = HUB.kayaSign && HUB.kayaSign(SC.id); if (k && G.SIGN) G.SIGN(k[0] + 26, k[1], 1.15, 0); } if (SC.id === 'hub_city' && G.SIGN && G.SIGN(SOUTH.sign[0], SOUTH.sign[1], 1.3, (() => { const B = G.BOARD && G.BOARD.BD && G.BOARD.BD(); return B && B.offer && B.offer.length ? 1.95 : 0; })())) { const m = HUB.marks && HUB.marks.find(k => k.id === 'south'); if (m) m.lh = 1.5; }
    else if (SC.id === 'hub_city' && BU && BU.act.sign_village_idle) { const [x, y] = SOUTH.mark, f = BU.act.sign_village_idle.f[0], sc = 52 * SC.depth(y) / f[3], ctx = G.ctx;
      ctx.fillStyle = 'rgba(30,20,10,.32)'; ctx.beginPath(); ctx.ellipse(x, y - 2 * sc, 30 * sc * 0.9, 5 * sc, 0, 0, 6.283); ctx.fill(); G.ANIM.draw(BU, f, x, y + 1, sc, false, 1); }   // r3.100.0：陰影貼在立牌腳下
    return dmB.apply(this, arguments); };
  G.MAPS = { SOUTH, BM, chooser, linkFirst };
}));

/* ■ 98_explore
 * 說明    : 探索區＋三座廢村＋隱藏王試煉場。
 *           ・每章 2 個探索區（章節第 1、2 張地圖上的「探索・地名」標記進入）；借用沒入口／只用過一次的地圖，可重複使用（同一張圖不同章＝不同等級與敵人）。
 *           ・三座新匯入的村落改成廢村探索區：被遺棄的茅森村／被遺棄的曙野營村／被遺棄的葦穗村——只出人類敵人（山賊→野武士／忍者→道摩軍，依章節）。
 *           ・探索區出怪較多：每批 10～14 隻、清空 4 秒後再來一批；每批 1 隻精英（第 4 批起 2 隻）；每清 3 批出現寶箱；地圖上 3 個調查點（每次進場可調查一次）。
 *           ・4 位隱藏王（源賴光／梟神／建御雷／役小角）的試煉場＝複製副本最深處的地圖（不帶副本波次）。
 *           ・場景資料在開機時複製一次（G.D.scenes＋WORLD.meta），圖檔由 ASSET.img 改指原圖，不另存圖。
 * 依賴    : 18_world（WORLD.meta、進場載圖）、02_scene（autoSpawn）、22_event（EV.props 互動物件）、52_hub（HUB.travel、marks、ids）、28_trial（ARENA）。
 */
G.MOD(970, '98_explore', (function () {
  'use strict';
  const SC = G.SC, H = G.H, WD = G.WORLD, HUB = G.HUB, F = G.FN.flags; if (!WD || !HUB) return;
  const nm = G.FN.mapName, rnd = G.FN.pick;
  const act = G.FN.act, say = G.FN.say;
  /* ---------- 1. 新村落（廢村）可走範圍：照原圖逐張描（1672×941） ---------- */
  /* r3.169.0：ChatGPT 新圖（1672×941）。地面約從 50% 開始；可走範圍只取上半段 53%～79%（下面當前景），進場就看得到背景 */
  const T0 = 499, B0 = 743, band = n => ({ name: n, outer: [[0, T0], [1672, T0], [1672, B0], [0, B0]], start: [70, 560], center: [836, 610] });
  /* 祕境（取代三座被遺棄的村莊）：A 從章節地圖進、B 從 A 的右緣進 */
  const VIL = { X_HIDE1A: band('螢火竹林'), X_HIDE1B: band('竹林深處的廢神社'), X_HIDE2A: band('霧中瀑布'), X_HIDE2B: band('瀑布後的山洞'), X_HIDE3A: band('石佛山坡'), X_HIDE3B: band('古戰場地下墓') };
  const HIDEB = { X_HIDE1A: 'X_HIDE1B', X_HIDE2A: 'X_HIDE2B', X_HIDE3A: 'X_HIDE3B' };
  const NEWX = { N_EX01: band('晨霧杉林'), N_EX03: band('狐火洞窟'), N_EX04: band('雷擊礦坑'), N_EX06: band('赤松懸崖'), N_EX07: band('地底湖'), N_EX08: band('楓葉山谷'),
    N_EX09: band('蛛絲竹林'), N_EX10: band('海邊洞窟'), N_EX11: band('黃泉洞窟'), N_EX12: band('雲海石庭') };
  const DARK = { N_EX04: 1, N_EX07: 1, N_EX10: 1, N_EX11: 1, X_HIDE1A: 1, X_HIDE1B: 1, X_HIDE3B: 1, N_EX03: 1, X_HIDE2B: 1 };   // 暗圖：人物腳下加淡環境光
  /* ---------- 2. 人類敵人（依章節分三段） ---------- */
  const HUM = [['sanzoku', 'bandit_knife', 'bandit_axe', 'bandit_archer', 'bandit_leader'], ['nobushi', 'yaribushi', 'ninja', 'kunoichi', 'ashigun', 'ashiyumi', 'sohei'],
    ['doma_spear_soldier', 'doma_shield_soldier', 'doma_archer', 'doma_ritualist', 'kagemusha', 'taisho', 'akashinobi']];
  const humOf = c => c <= 4 ? HUM[0] : c <= 8 ? HUM[1].concat(['bandit_leader']) : HUM[2].concat(['kageshinobi']);
  /* ---------- 3. 每章兩個探索區（底圖可重複） ---------- */
  const PLAN = { 1: ['Q_night_rice', 'X_HIDE1A'], 2: ['Q_coast_cliff_muster', 'Q_reef_naval_base'], 3: ['Q_road_rice', 'X_HIDE2A'], 4: ['Q_mountain_cedar', 'Q_road_moss'],
    5: ['Q_road_fuji', 'Q_mountain_valley'], 6: ['Q_mountain_redcliff', 'X_HIDE3A'], 7: ['Q_road_pine', 'X_HIDE1A'], 8: ['Q_mountain_cedar', 'X_HIDE2A'],
    9: ['Q_night_susuki', 'Q_road_willow'], 10: ['W_R10_02', 'Q_coast_supply_camp'], 11: ['Q_road_moss', 'X_HIDE3A'], 12: ['W_R12_05', 'Q_mountain_redcliff'] };   /* r3.169.0：被遺棄的村莊 → 祕境 */
  const ARENA = { A_HID_YORIMITSU: ['D_FUJI_04', '試煉・山頂鳥居'], A_HID_OWL: ['D_EZO_04', '試煉・雪夜暖爐'], A_HID_TAKEMI: ['D_SKY_04', '試煉・天空神殿'], A_HID_ENNO: ['D_IZUMO_04', '試煉・大繩神殿'] };
  const NEWP = { 1: 'N_EX01', 3: 'N_EX03', 4: 'N_EX04', 6: 'N_EX06', 7: 'N_EX07', 8: 'N_EX08', 9: 'N_EX09', 10: 'N_EX10', 11: 'N_EX11', 12: 'N_EX12' };
  const CHAIN = { 2: ['渡海・海島', '搭小船回海崖'], 5: ['深入・峽谷', '回富士路'] };   /* r3.120.0：第 2／5 章兩張探索圖串成一條（只從第 1 張進） */
  const XN = { E02_1: '探索・海崖', E02_2: '探索・水軍礁島', E05_2: '探索・回音谷' };
  const IMG = {}, EX = {};   // 複製場景 → 原圖；探索場景資料
  const geo = d => ({ w: d.w, h: d.h, outer: JSON.parse(JSON.stringify(d.outer)), obstacles: JSON.parse(JSON.stringify(d.obstacles || [])), depth: d.depth, start: (d.start || [200, 600]).slice(), nodes: JSON.parse(JSON.stringify(d.nodes || {})), portals: [] });
  function chLv(c) { const f = HUB.firstOf(c), d = G.D.scenes[f] || {}; return c === 1 ? 4 : (WD.meta[f] && WD.meta[f].lv) || d.lv || c * 8; }
  const HUMAN = new Set([].concat(...HUM, ['kageshinobi', 'yaribushi', 'nobushi', 'bandit_leader', 'kunoichi', 'ninja', 'sohei', 'ronin', 'samurai', 'ashigaru']));
  const isHum = t => HUMAN.has(t) || /^(doma_|bandit|sanzoku|ashi|ronin|samurai|kage|taisho|akashinobi)/.test(t);
  function yokaiOf(c) { for (const k of [c, c - 1, c + 1, c - 2, c + 2]) { if (k < 1 || k > 12) continue; const set = new Set(); for (const id of (HUB.ids ? HUB.ids(k) : [HUB.firstOf(k)])) for (const t of ((G.D.scenes[id] || {}).foes || [])) if (!isHum(t)) set.add(t);
      if (set.size >= 2) return [...set].slice(0, 6); } return ['akaoni', 'kurooni', 'kioni']; }   /* r3.169.0：祕境只出妖怪 */
  function chFoes(c) { const L = HUB.ids ? HUB.ids(c) : [HUB.firstOf(c)]; for (const id of L) { const d = G.D.scenes[id]; if (d && d.foes && d.foes.length) return d.foes.slice(); } return ['akaoni']; }
  function build() {
    for (const id of Object.keys(VIL).concat(Object.keys(NEWX))) { const v = VIL[id] || NEWX[id]; G.D.scenes[id] = { name: v.name, w: 1672, h: 941, outer: v.outer, obstacles: [], start: v.start, nodes: { west_arrival: v.start, center: v.center }, portals: [] }; IMG[id] = id; }
    for (const c in NEWP) PLAN[c][0] = NEWP[c];   /* r3.118.0：各章第一個探索區換成專屬新圖 */
    for (const id in ARENA) { const [b, n] = ARENA[id], d = G.D.scenes[b]; if (!d) continue; const g = geo(d); g.nodes.stone_stand = (g.nodes.center || [g.w / 2, g.h * 0.65]).slice();
      G.D.scenes[id] = Object.assign(g, { name: n, quest: 1, safe: true, region: 'wind', lv: 1, spawn: null, foes: [] }); WD.meta[id] = { ch: 0, quest: 1, safe: true, lv: 1, spawn: [0, 0], foes: [], mats: [] }; IMG[id] = b; }
    const mk = (c, i, b, id, deep) => { const d = G.D.scenes[b]; if (!d) return; const hid = /^X_HIDE/.test(b);
      const foes = hid ? yokaiOf(c) : chFoes(c), lv = chLv(c) + 3 + ((CHAIN[c] && i) || deep ? 3 : 0), g = geo(d), name = XN[id] || ((hid ? '祕境・' : '探索・') + d.name);   /* r3.169.0：祕境出該章妖怪（原本村莊是人類賊寇） */
      if (!g.nodes.center) g.nodes.center = [g.w / 2, (g.start[1] + g.h * 0.7) / 2];
      G.D.scenes[id] = Object.assign(g, { name, region: d.region || 'wind', lv, spawn: (CHAIN[c] && i) || deep ? [8, 11] : [6, 9], foes, mats: ['iron', 'bone', 'cloth', 'jade'], explore: c, base: b, hidden: hid, dark: !!DARK[b] });
      WD.meta[id] = { region: 'wind', town: false, lv, spawn: [6, 9], mats: ['iron', 'bone', 'cloth', 'jade'], foes };
      IMG[id] = b; EX[id] = { c, i, b, deep }; };
    for (let c = 1; c <= 12; c++) PLAN[c].forEach((b, i) => { const id = 'E' + String(c).padStart(2, '0') + '_' + (i + 1); mk(c, i, b, id); if (HIDEB[b]) mk(c, i, HIDEB[b], id + 'B', 1); }); }
  const img0 = G.ASSET.img.bind(G.ASSET); G.ASSET.img = (k, src) => { const b = IMG[k] || k, l = src === 'a/m/' + k + '.webp' && G.OCC.LAY[b]; if (l) return img0(k, 'a/m/' + b + '_g.webp').then(i => { i._lay = 1; return i; });   /* 分層地圖（48_occlude LAY）：載空地面 */ return img0(k, IMG[k] ? String(src).replace('a/m/' + k, 'a/m/' + b) : src); };
  const boot0 = G.ASSET.boot.bind(G.ASSET); G.ASSET.boot = () => boot0().then(r => { try { build(); } catch (e) { console.warn('explore build', e); } return r; });
  /* ---------- 4. 入口：章節第 1、2 張地圖上的探索標記 ---------- */
  const isEx = id => !!(G.D.scenes[id] && G.D.scenes[id].explore);
  function goEx(id) { const back = SC.id, d = G.D.scenes[id];
    G.DLG.start([say('', '（' + d.name + (d.hidden ? '。很少有人知道這個地方。林子深處的妖氣，比外面濃得多。）' : '。路邊的草叢沙沙作響……這一帶，有不少妖怪出沒。）')), { choice: [
      { label: '前往', then: [act(() => { G.SAVE.data.eret = { map: back, x: H.x, y: H.y }; HUB.travel(0, '你們離開大路，往「' + d.name + '」走去……', [], id); })] }, { label: '不了', then: [] }] }]); }
  /* r3.90.0：探索入口位置——不放在路中間：從地圖 1/4（或 3/4）寬處，往上或往下找可走範圍的邊緣，退回 40px（路邊、草叢邊） */
  const HOME = ['W_R01_01', 'W_R05_01', 'W_R05_02', 'W_R08_01', 'W_R10_01'];   /* 有人住的聚落（會有賊寇，所以沒有登記成城鎮）：水車村、炭里大街、大灶廣場、楓谷村、泊岸漁港 */
  const isTown = m => { const d = G.D.scenes[m] || {}, w = WD.meta[m] || {}; return !!(d.safe || d.town || w.town || d.hub || HOME.includes(m)); };
  function edgeSpot(d, k) { const W = (x, y) => SC.walkable(x, y); let best = null;   // r3.91.0：在左（右）半邊找「可走範圍最寬」的直線（空地，不是橋、窄路），放在上緣往內 40px
    for (let fx = k ? 0.55 : 0.12; fx <= (k ? 0.88 : 0.45); fx += 0.03) { const x = d.w * fx; let top = -1, bot = -1, n = 0;
      for (let y = 40; y < d.h - 20; y += 8) if (W(x, y)) { if (top < 0) top = y; bot = y; n++; }
      if (n < 12) continue; const y = top + 40; if (!W(x, y) || !W(x - 30, y) || !W(x + 30, y)) continue; if (!best || n > best.n) best = { n, p: [Math.round(x), Math.round(y)] }; }
    if (best) return best.p; const nd = d.nodes || {}; let p = nd.center ? [nd.center[0] + (k ? -160 : 160), nd.center[1] + 40] : [d.w * 0.5, d.h * 0.72]; return (SC.snap && SC.snap(p[0], p[1], 'open', 220)) || p; }
  const e2 = (c, k) => 'E' + String(c).padStart(2, '0') + '_' + k, fields = c => (HUB.ids ? HUB.ids(c) : []).filter(m => m !== HUB.bossOf(c) && !isTown(m));
  const links = () => { const o = [], S = G.D.scenes; for (let c = 1; c <= 12; c++) { const L = fields(c); for (const k of [0, 1]) { const ex = e2(c, k + 1); if (!S[ex]) continue; const fr = CHAIN[c] && k ? e2(c, 1) : L[k]; if (fr) o.push([fr, ex], [ex, fr]); if (S[ex + 'B']) o.push([ex, ex + 'B'], [ex + 'B', ex]); } } return o; };   /* 指路用：探索區從哪張圖進去 */
  function place() { const id = SC.id; if (!G.D.scenes[id] || !F().prologue) return; HUB.marks = HUB.marks.filter(m => !/^ex[:_]/.test(m.id));
    if (isEx(id)) { placeIn(id); return; }
    const c = HUB.chOf(id); if (!c || !HUB.open || !HUB.open(c)) return; const L = fields(c), k = L.indexOf(id); if (k < 0 || k > 1 || (CHAIN[c] && k)) return;   // r3.90.0：村落、城鎮不放探索入口，順延到下一張
    const ex = e2(c, k + 1); if (!G.D.scenes[ex]) return; const d = SC.def;
    const p = edgeSpot(d, k);
    HUB.marks.push({ id: 'ex:' + ex, go: ex, x: p[0], y: p[1], label: '探索・' + nm(ex).replace(/^探索・/, ''), kind: 'look', main: false, run: () => goEx(ex) }); }
  /* ---------- 5. 探索區內：返回、調查點、出怪、精英、寶箱 ---------- */
  const ST = { wave: 0, cool: 0, looks: [], chest: 0 };
  const LOOK = ['可疑的足跡', '倒塌的貨箱', '燒焦的告示', '遺落的包袱', '斷掉的刀', '被翻過的米缸', '奇怪的符紙', '野營的餘燼'];
  function reward(lv, m, q) { const p = [H.x + 20, H.y]; G.LOOT.push({ x: p[0], y: p[1], t: 0, kind: 'gold', v: Math.round((25 + lv * 7) * m) });
    const mk = Object.keys(G.RPG.MATS); G.LOOT.push({ x: p[0] + 14, y: p[1] + 4, t: 0, kind: 'mat', id: rnd(mk), n: 1 + Math.round(m) });
    if (q >= 0) { let it = null; for (let k = 0; k < 60; k++) { it = G.RPG.roll(lv, 'wind'); if (it.q >= q) break; } if (it.q < q) it.q = q; G.LOOT.push({ x: p[0] - 14, y: p[1] + 2, t: 0, kind: 'item', it }); } }
  /* r3.120.0：串連——第 1 張右緣放「往第 2 張」，第 2 張的返回改回第 1 張右緣 */
  function rEdge(d) { for (let x = d.w - 60; x > d.w * 0.6; x -= 12) { let t = -1, b = -1; for (let y = 40; y < d.h - 20; y += 8) if (SC.walkable(x, y)) { if (t < 0) t = y; b = y; } if (t > 0 && b - t > 60) return [Math.round(x), Math.round((t + b) / 2)]; } return [d.w - 160, d.h * 0.65]; }
  let PEND = null; const snp = (x, y) => (SC.walkable(x, y) ? [x, y] : (SC.snap && SC.snap(x, y, 'open', 160)) || [x, y]);
  function chainGo(to, txt, atR) { PEND = atR ? to : null; HUB.travel(0, txt, [], to); }
  function placeIn(id) { const d = SC.def, er = G.SAVE.data.eret, back = er && G.D.scenes[er.map] ? er.map : HUB.firstOf(d.explore) || 'hub_city', s = d.start || [200, 600], ex = EX[id], ch0 = ex && CHAIN[ex.c];
    const deepB = ex && !ex.deep && G.D.scenes[id + 'B'] ? id + 'B' : null, ch = ex && ex.deep ? ['', '回到「' + nm(id.slice(0, -1)).replace(/^祕境・/, '') + '」'] : deepB ? ['深入・' + nm(deepB).replace(/^祕境・/, ''), ''] : ch0;   /* r3.169.0：祕境 A→B 串連 */
    if (PEND === id) { PEND = null; const p = rEdge(d), q = snp(p[0] - 90, p[1]); H.x = q[0]; H.y = q[1]; }
    if (ch && (deepB || (!ex.deep && ex.i === 0))) { const nx = deepB || 'E' + String(ex.c).padStart(2, '0') + '_2', p = rEdge(d); if (G.D.scenes[nx]) HUB.marks.push({ id: 'ex_next', go: nx, x: p[0], y: p[1], label: ch[0], kind: 'look', run: () => G.DLG.start([say('', '（' + nm(nx) + '。再往裡走，妖氣又更重了。）'), { choice: [{ label: '前往', then: [act(() => chainGo(nx, ex.c === 2 ? '你們解開岸邊的小船，往礁島划去……' : '你們沿著乾河床往峽谷深處走……'))] }, { label: '不了', then: [] }] }]) }); }
    if (ch && (ex.deep || (!deepB && ex.i === 1))) { const pv = ex.deep ? id.slice(0, -1) : 'E' + String(ex.c).padStart(2, '0') + '_1'; const bp = snp(s[0] + 70, s[1]); HUB.marks.push({ id: 'ex_back', go: pv, x: bp[0], y: bp[1], label: ch[1], kind: 'look', run: () => G.DLG.start([{ choice: [{ label: '回去', then: [act(() => chainGo(pv, '你們往回走……', 1))] }, { label: '留下', then: [] }] }]) }); }
    else
    HUB.marks.push({ id: 'ex_back', go: back, x: s[0] + 70, y: s[1], label: '返回・' + nm(back), kind: 'look', run: () => G.DLG.start([{ choice: [
      { label: '回去', then: [act(() => { const r = G.SAVE.data.eret; HUB.travel(0, '你們沿著來時的路回去……', [], back); if (r && r.map === back) G.STORY.later(40, () => { if (SC.id === back && SC.walkable(r.x, r.y)) { H.x = r.x; H.y = r.y; } }); })] }, { label: '留下', then: [] }] }]) });
    ST.looks.forEach((L, i) => { if (L.done) return; HUB.marks.push({ id: 'ex_look' + i, x: L.x, y: L.y, label: L.n, kind: 'look', run: () => { if (L.done) return; L.done = 1; HUB.marks = HUB.marks.filter(m => m.id !== 'ex_look' + i);
        const roll = Math.random(); if (roll < 0.25) { G.UI.toast(L.n + '：裡面躲著一隻妖怪！'); const e = G.spawnOni(L.x + 40, L.y, 10, d.lv + 1, rnd(d.foes)); if (e) elite(e); }
        else { reward(d.lv, 0.8, roll > 0.8 ? 2 : -1); G.UI.toast(L.n + '：找到了一些東西'); } } }); }); }
  function elite(e) { e.elite = '精英'; e.hp = e.hpMax = Math.round(e.hpMax * 3); e.atk = Math.round(e.atk * 1.3); e.ratio = (e.ratio || 1) * 1.15; return e; }
  function chest() { const d = SC.def; let p = null; for (let k = 0; k < 40 && !p; k++) { const x = H.x + (Math.random() - 0.5) * 360, y = H.y + (Math.random() - 0.5) * 160; if (SC.walkable(x, y) && Math.hypot(x - H.x, y - H.y) > 80 && !(G.STAND && G.STAND.inside(x, y)) && !(G.OCC && G.OCC.hid(x, y) > 0.3)) p = [x, y]; }   /* 不生在石頭裡、也不被擋住 */
    if (!p || !G.EV) return; const rare = ST.wave >= 6, n = { prop: 1, k: rare ? 'chest_village_rare_closed' : 'chest_village_normal_closed', x: p[0], y: p[1], face: 1, alpha: 0, glow: 1, label: rare ? '精緻的寶箱' : '寶箱', mugenChest: rare && (G.SAVE.data.gdiff | 0) === 4 ? 1 : 0 };   // r3.103.0：無間的精緻寶箱用專屬圖（130_icons）
    n.run = () => { if (n.opened) return; n.opened = 1; n.glow = 0; n.k = n.k.replace('closed', 'open'); reward(d.lv, rare ? 3 : 2, rare ? 3 : 2); G.UI.banner(rare ? '精緻的寶箱' : '寶箱', '被妖怪守著的寶物'); };
    G.EV.props.push(n); G.NPC.push(n); G.UI.toast('附近出現了寶箱'); }
  if (G.EV && G.EV.enter) { const ev0 = G.EV.enter; G.EV.enter = function (id) { if (isEx(id)) G.EV.cool = Math.max(G.EV.cool || 0, 1); return ev0.apply(this, arguments); }; }   // 探索區不觸發隨機事件（事件會暫停出怪）
  const so0 = G.spawnOni; G.spawnOni = function (x, y, delay, lv, type) { if (!type && isEx(SC.id)) { const L = (SC.def.foes || []).filter(t => G.enemyUnit(t)); if (L.length) type = rnd(L); } return so0.call(this, x, y, delay, lv, type); };   // 探索區不混入赤鬼（沒有 ch 時原本 3 成機率）
  const as0 = SC.autoSpawn; SC.autoSpawn = function () { const n0 = G.E.length, r = as0.apply(this, arguments);
    if (isEx(this.id)) { const L = G.E.slice(n0).filter(e => e && e.st !== 'dead'); ST.wave++; const k = ST.wave >= 4 ? 2 : 1; for (let i = 0; i < k && L.length; i++) elite(L.splice(Math.floor(Math.random() * L.length), 1)[0]);
      if (ST.wave > 1) G.UI.toast('第 ' + ST.wave + ' 批敵人來了'); }
    return r; };
  function enter(id) { ST.wave = 0; ST.cool = 0; ST.chest = 0; ST.looks = []; if (!isEx(id)) return; const d = SC.def;
    for (let i = 0, tries = 0; i < 3 && tries < 200; tries++) { const x = 160 + Math.random() * (d.w - 320), y = SC.y0 + Math.random() * (SC.y1 - SC.y0);
      if (!SC.walkable(x, y) || Math.hypot(x - d.start[0], y - d.start[1]) < 300 || ST.looks.some(L => Math.hypot(L.x - x, L.y - y) < 260)) continue; ST.looks.push({ x, y, n: rnd(LOOK) }); i++; }
    G.UI.banner(d.name, d.hidden ? (EX[id] && EX[id].deep ? '祕境深處・妖怪更多更強' : '祕境・敵人會一批接一批出現') : '探索區・敵人會一批接一批出現'); }
  /* ---------- 6. 掛勾 ---------- */
  const en0 = G.STORY.onEnter; G.STORY.onEnter = function (id) { en0.call(G.STORY, id); try { enter(id); place(); } catch (e) { console.warn('explore', e); } };
  let tk = 0; const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0(); tk++; if (tk % 60 === 0) try { place(); } catch (e) {}
    if (!isEx(SC.id) || SC.trans || G.DLG.active()) return; SC.respawnT = 0;   // 探索區自己管出怪節奏
    if (!G.E.some(e => e.st !== 'dead')) { if (++ST.cool === 1 && ST.wave && ST.wave % 3 === 0 && ST.chest < ST.wave) { ST.chest = ST.wave; chest(); }
      if (ST.cool >= 600) { ST.cool = 0; SC.autoSpawn(); } } else ST.cool = 0; };
  /* r3.169.0：暗的洞窟／夜景祕境——人物身邊加淡淡暖光，敵我看得清楚（不改原圖） */
  (function hkDW() { if (!G.drawWorld) return G.WAIT(hkDW, 60); const dw0 = G.drawWorld; G.drawWorld = function () { dw0.apply(this, arguments); const d = SC.def; if (!d || !d.dark || !SC.toScreen) return; const c = G.ctx, Z = SC.view().Z;
      const L = [H].concat(G.PARTY && G.PARTY.list ? G.PARTY.list.filter(q => q.st !== 'down') : [], G.E.filter(e => e.st !== 'dead').slice(0, 10)); c.save(); c.globalCompositeOperation = 'lighter';
      for (const a of L) { if (!a || a.x === undefined) continue; const k = SC.depth(a.y), p = SC.toScreen(a.x, a.y - G.HERO_H * 0.45 * k, a.y), r = G.HERO_H * 1.1 * k * Z, g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        g.addColorStop(0, a === H ? 'rgba(255,226,180,.16)' : 'rgba(255,226,180,.1)'); g.addColorStop(1, 'rgba(255,226,180,0)'); c.fillStyle = g; c.fillRect(p.x - r, p.y - r, r * 2, r * 2); }
      c.restore(); }; })();
  G.EXPLORE = { PLAN, VIL, IMG, EX, ST, humOf, links };
}));

/* ■ 108_route
 * 說明    : 兩岸城城南告示牌改成「街道路程圖」畫面（原本是對話選項＋◆／✓ 符號、每頁 5 個）：
 *           ・左：12 章直式木札（可捲動），左側圓印寫章數，右側蓋章表示狀態——朱印「進行中」、墨印「平定」、未開放＝暗木札「未踏」。
 *           ・右：和紙面板——該章地圖縮圖、敵人等級、主線／支線進度、目前任務地點、兩個探索區（可直接出發）。
 *           ・下：主按鈕「出發・地圖名」（右上「離開」）。走進城南範圍時照舊自動開啟。
 *           ・效能：縮圖第一次選到該章時才載入，縮成 320×150 小圖後丟掉原圖（不常駐整張地圖）；清單只在畫面開著時畫。
 * 依賴    : 65_maps（城南觸發→對話開頭「（告示牌上畫著城南街道…」改由本畫面接手）、52_hub（open／done／cur／firstOf／travel／chName）、
 *           98_explore（EXPLORE.EX）、53_quest（Q.L）、08_menu（M.ui）。
 */
G.MOD(1070, '108_route', (function () {
  'use strict';
  const M = G.MENU, HUB = G.HUB, ctx = G.ctx; if (!M || !HUB) return;
  const nm = id => ((G.D.scenes[id] || {}).name || '').replace(/^探索・/, '');
  const RT = G.ROUTE = { sel: 1, th: {}, open(boat) { RT.boat = boat ? 1 : 0; RT.sel = HUB.cur ? Math.min(12, HUB.cur()) : 1; if (!HUB.open(RT.sel)) RT.sel = 1; M.route = 1; M.scroll.inkroute = Math.max(0, (RT.sel - 3) * 36); M.show(); } };
  /* 對話開頭是城南告示牌 → 改開本畫面 */
  const ds0 = G.DLG.start.bind(G.DLG); G.DLG.start = function (list, done) { const L = list && list[0];
    if (L && typeof L.text === 'string' && L.text.indexOf('（告示牌上畫著城南街道') === 0) { RT.open(); return; } return ds0(list, done); };
  const close0 = M.close.bind(M); M.close = function () { M.route = 0; close0(); };
  /* 縮圖：載入一次、縮小後保存 */
  /* r3.831.0：這些地圖最上面有一段是補的天空（鏡頭看不到），縮圖從這個高度開始取 */
  const SKY = G.DATA['108_route'].SKY;
  function thumb(id0) { const T = RT.th, base = (G.EXPLORE && G.EXPLORE.EX[id0] && G.EXPLORE.EX[id0].b) || id0, lk = G.OCC && G.OCC.key ? G.OCC.key(base) : '', id = lk ? '=' + lk : id0; if (T[id] !== undefined) return T[id]; T[id] = null;
    const mk = img => { const c = document.createElement('canvas'); c.width = 320; c.height = 150; const g = c.getContext('2d'), s = Math.max(320 / img.width, 150 / img.height), sk = (SKY[base] || 0) * img.height / 941;
      if (sk) { const h = Math.min(img.height - sk, img.width * 150 / 320), w = h * 320 / 150; g.imageSmoothingQuality = 'high'; g.drawImage(img, (img.width - w) / 2, sk, w, h, 0, 0, 320, 150); T[id] = c; return; }
      g.drawImage(img, (320 - img.width * s) / 2, (150 - img.height * s) * 0.4, img.width * s, img.height * s); T[id] = c; };
    if (lk) { G.OCC.flat(base).then(mk, () => { T[id] = false; }); return null; }   /* 分層地圖：記憶體裡那張只有地面，要跟房子、樹合起來 */
    if (G.IMG[id]) { mk(G.IMG[id]); return T[id]; }
    const tryL = ['a/m/' + base + '.webp', 'a/' + base + '.webp'];
    const go = k => { if (k >= tryL.length) { T[id] = false; return; } const i = new Image(); i.onload = () => mk(i); i.onerror = () => go(k + 1); (G.PACK ? G.PACK.src(tryL[k]) : Promise.resolve(tryL[k])).then(s => { i.src = s; }, () => go(k + 1)); };
    go(0); return null; }
  const exOf = c => { const EX = (G.EXPLORE && G.EXPLORE.EX) || {}; return Object.keys(EX).filter(k => EX[k].c === c && G.D.scenes[k]).sort(); };
  function stat(c) { const Q = G.QST, qs = G.SAVE.data.qs || {}, L = Q ? Q.L.filter(q => q.ch === c) : [], mn = L.filter(q => q.main), sd = L.filter(q => !q.main), dn = q => !!(qs[q.id] && qs[q.id].done);
    const spots = []; for (const q of L) { const s = qs[q.id]; if (!s || s.done) continue; const st = q.steps[s.s]; if (st && st.map && G.D.scenes[st.map]) { const n = nm(st.map); if (n && !spots.includes(n)) spots.push(n); } }
    return { m: mn.filter(dn).length, mt: mn.length, s: sd.filter(dn).length, st: sd.length, spots }; }
  function seal(x, y, r, txt, col, fill) { ctx.save(); ctx.translate(x, y); ctx.rotate(-0.12); ctx.globalAlpha = 0.92;
    if (fill) { ctx.fillStyle = col; G.rr(-r, -r * 0.62, r * 2, r * 1.24, 4); ctx.fill(); }
    ctx.strokeStyle = col; ctx.lineWidth = 1.6; G.rr(-r + 2, -r * 0.62 + 2, r * 2 - 4, r * 1.24 - 4, 3); ctx.stroke(); ctx.globalAlpha = 1; ctx.restore();
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.12); G.txt(txt, 0, 1, 11, fill ? '#fbeee0' : col, 'center', G.FONT_S, 900); ctx.restore(); }
  RT.thumb = thumb; RT.seal = seal;   /* r3.668.0：給和風驛站（23 G.WAFU）共用 */
  function go(to, c, text) { const L = G.EV && G.EV.bossLock && G.EV.bossLock(); if (L) return G.UI.toast(L); M.close(); HUB.travel(c, text, [], to); }
  /* r3.827.0：畫面改水墨（447 IP.route／IP.atlas）；這裡只留資料與動作 */
  const draw0 = M.draw; M.draw = function () { if (!M.route) return draw0.apply(this, arguments); G.INKP.frame(M.route === 2 ? G.INKP.atlas : G.INKP.route); };
  /* ======================================================================
   * r3.153.0：行旅繪圖（點右上小地圖打開）＋右上小地圖
   * ・左：據點＋12 章木札；右：和紙面板＝該章走過的地圖縮圖（照路線蛇形排列、虛線相連）＋下方資訊與「前往」。
   * ・前往規則：完成時雨的委託前＝據點、安全區、各章第一張；完成後＝走過的地圖都能去。頭目戰、任務波次、城戰／防守戰、劇情中不能用（r3.791.0 起一般野怪在場可用）。
   * ・小地圖：進圖時把地圖縮成一張小圖（只做一次），每格只畫幾個點。
   * ====================================================================== */
  const F = G.FN.flags, seen = () => G.SAVE.data.seen || (G.SAVE.data.seen = {});
  const SHORT = { hub_city: '兩岸城', T_kawagishi: '河岸町', T_yukimi: '雪見舊神社' };   /* r3.505.0：縮圖下的短名（「兩岸城」與「…・河岸町」截字後一樣） */
  const HUBL = ['hub_shrine', 'hub_mountain', 'hub_city', 'T_kawagishi', 'T_dojo', 'T_dojo_yard', 'W_R01_01', 'T_higashimura', 'T_ashihomura', 'W_R05_05', 'T_akebi', 'T_yokai', 'T_yukimi', 'T_hk_coast'];   /* r3.745.0：海邊平原（百鬼夜行） */   /* r3.743.0：玄武館本館／庭院 */   /* r3.505.0：河岸町、雪見舊神社（走過一次才能前往） */
  const free = () => !!(F() && F().atlas);
  const isHub = id => { const d = G.D.scenes[id] || {}; return HUBL.includes(id) || !!(d.safe || d.town); };
  const isSafe = id => isHub(id) && !(G.ROAMIDS && G.ROAMIDS.has(id));   /* r3.482.0：外傳會出怪的野外不標安全區（仍可直接前往） */
  const listOf = c => (c === 0 ? HUBL : HUB.ids(c)).filter(id => G.D.scenes[id]);
  const canGo = (id, c) => seen()[id] && id !== G.SC.id && !(HUB.locked && HUB.locked(id)) && (free() || isHub(id) || (c > 0 && HUB.firstOf(c) === id));
  /* r3.791.0：一般野怪、精英在場也能旅行；只擋頭目戰、任務波次、城戰／防守戰、劇情對話中 */
  function busy() { const L = G.EV && G.EV.bossLock && G.EV.bossLock(); if (L) return L; if (G.E.some(e => e.boss && e.st !== 'dead' && e.hp > 0)) return '頭目戰中，無法移動';
    if (G.QWAVE && G.QWAVE.on) return '妖怪還沒退散，先把牠們打完吧'; if (G.HW && (G.HW.fight || G.HW.sc || (G.HW.w7 && G.HW.w7.on))) return (G.HW.fight && G.HW.fight.title ? G.HW.fight.title : '城戰') + '中，無法移動';
    if ((G.STORY && G.STORY.cut) || (G.DLG && G.DLG.active()) || (G.HUB && G.HUB.card)) return '劇情進行中，無法移動'; return ''; }
  G.TRAVEL_BUSY = busy;
  function qOf(id) { const Q = G.QST, qs = G.SAVE.data.qs || {}; if (!Q) return null; for (const q of Q.L) { const s = qs[q.id]; if (!s || s.done) continue; const st = q.steps[s.s]; if (st && st.map === id) return q; } return null; }
  RT.atlas = function (c) { RT.tab = ''; const here = G.SC.id, hc = HUB.chOf(here), go = c === undefined && G.UI.goal && (G.UI.goal() || {}).atlas; RT.ac = c !== undefined ? c : (isHub(here) && !hc ? 0 : hc || 0); RT.pick = here; RT.aim = null;
    if (go) { const gc = [...Array((HUB.maxCh ? HUB.maxCh() : 12) + 1)].findIndex((_, i) => listOf(i).includes(go)); if (gc >= 0) { RT.ac = gc; RT.pick = RT.aim = go; RT.aimS = 1; } }   /* r3.894.0：正在追蹤的任務要從這裡過去：直接選好那張圖，「前往」發光 */ M.route = 2; M.scroll.inkatl = Math.max(0, (RT.ac - 2) * 36); M.show(); };
  function goAtlas(id) { const b = busy(); if (b) return G.UI.toast(b); M.close(); HUB.travel(0, '你們循著行旅繪圖，往「' + nm(id) + '」去……', [], id); }
  RT.X = { nm, stat, exOf, go, seen, SHORT, free, isHub, isSafe, listOf, canGo, qOf, goAtlas };
  /* ---------- 右上小地圖 ---------- */
  const MM = G.MMAP = { box: null, id: null, cv: null };
  /* r3.827.0：出口狀態只在這裡判斷（小地圖箭頭與右上出口文字共用）：0 不顯示、1 可通行、2 上鎖 */
  MM.exitSt = p => !p || !p.to || !G.D.scenes[p.to] || p.hide || p.hidden ? 0 : G.SC.lock && G.SC.lock[p.id] ? 2 : 1;
  function build(id) { const img = G.SC.img, d = G.SC.def; MM.id = id; MM.src = img; MM.cv = null; if (!img || !img.width || !d) return;
    const y0 = Math.max(0, G.SC.y0 - 60), y1 = Math.min(d.h, G.SC.y1 + 20), sx = img.width / d.w, W = 300, Hh = Math.round(Math.max(56, Math.min(110, W * (y1 - y0) / d.w)));
    const c2 = document.createElement('canvas'); c2.width = W; c2.height = Hh; const g2 = c2.getContext('2d'); if (d.loop) { const k = img.width / d.loop.w, n = d.w / d.loop.w; for (let i = 0; i < n; i++) g2.drawImage(img, 0, y0 * k, img.width, (y1 - y0) * k, W * i / n, 0, W / n + 0.5, Hh); } else g2.drawImage(img, 0, y0 * sx, img.width, (y1 - y0) * sx, 0, 0, W, Hh); if (G.OCC && G.OCC.paint) { g2.setTransform(W / d.w, 0, 0, Hh / (y1 - y0), 0, -y0 * Hh / (y1 - y0)); G.OCC.paint(g2, id); g2.setTransform(1, 0, 0, 1, 0, 0); } MM.cv = c2; MM.y0 = y0; MM.y1 = y1; }
  const show = () => !(G.TK && G.TK.LIVE && G.TK.LIVE.on) && !(G.TUT && G.TUT.SP.on) && G.mode === 'play' && !G.MENU.open && !G.DLG.active() && !(G.STORY && G.STORY.cut) && G.SC.def && !G.SC.trans && !HUB.card;
  MM.show = show; MM.draw = (x, y, w, h) => { try { return mini(x, y, w, h); } catch (e) { console.warn('mmap', e); } };   // r3.168.0：給右上面板畫
  const udM = G.UI.draw; G.UI.draw = function () { MM.box = null; udM.apply(this, arguments); };
  function mini(rx, ry, rw, rh) { const B = G.UI.B, d = G.SC.def; if (!B || !B.menu) return; if (MM.id !== G.SC.id || MM.src !== G.SC.img || !MM.cv) { if (MM.id !== G.SC.id || MM.src !== G.SC.img || G.t % 30 === 0) build(G.SC.id); if (!MM.cv) return; }   /* r3.827.0：同一張地圖換日夜底圖也重做縮圖 */
    const w = rw, h = Math.min(rh, rw * MM.cv.height / MM.cv.width), x = rx, y = ry + (rh - h) / 2, X = v => x + w * v / d.w, Y = v => y + h * Math.max(0, Math.min(1, (v - MM.y0) / (MM.y1 - MM.y0)));
    ctx.globalAlpha = 0.9; ctx.drawImage(MM.cv, x, y, w, h); ctx.globalAlpha = 1;
    const v = G.SC.view(), cx = G.SC.cam.x; ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1; ctx.strokeRect(Math.max(x, X(cx - v.vw / 2)) + .5, y + .5, Math.min(w, X(cx + v.vw / 2) - Math.max(x, X(cx - v.vw / 2))) - 1, h - 1);
    for (const p of d.portals || []) { const es = MM.exitSt(p); if (!es) continue; const px = p.line ? p.line[0][0] : p.rect ? p.rect[0] : p.x; if (px === undefined) continue; const L2 = px < d.w / 2, ax = L2 ? x + 3 : x + w - 3, ay = p.line ? Y((p.line[0][1] + p.line[1][1]) / 2) : y + h / 2;
      if (es === 2) { const lx = L2 ? x + 7 : x + w - 7; ctx.fillStyle = 'rgba(24,21,18,.92)'; ctx.beginPath(); ctx.arc(lx, ay, 6.5, 0, 6.283); ctx.fill(); ctx.strokeStyle = '#D8D0C0'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(lx, ay - 1.4, 2, Math.PI, 0); ctx.stroke(); ctx.fillStyle = '#D8D0C0'; ctx.fillRect(lx - 3, ay - 1.2, 6, 4.4); continue; }   /* 上鎖：灰鎖 */
      ctx.fillStyle = '#8fd38f'; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax + (L2 ? 6 : -6), ay - 4); ctx.lineTo(ax + (L2 ? 6 : -6), ay + 4); ctx.fill(); }
    for (const e of G.E) { if (e.st === 'dead' || e.hp <= 0 || e.x < 0 || e.x > d.w) continue; const r = e.elite || e.boss ? 3.2 : 2.2; ctx.fillStyle = '#e8584a'; ctx.beginPath(); ctx.arc(X(e.x), Y(e.y), r, 0, 6.283); ctx.fill(); }
    const tg = G.UI.goal(); if (tg && tg.x >= 0 && tg.x <= d.w) { const tx = X(tg.x), ty = Y(tg.y); ctx.fillStyle = '#f3d98a'; ctx.beginPath(); ctx.moveTo(tx, ty - 5); ctx.lineTo(tx + 4, ty); ctx.lineTo(tx, ty + 5); ctx.lineTo(tx - 4, ty); ctx.fill(); }
    const hx = X(G.H.x), hy = Y(G.H.y); ctx.fillStyle = '#7ec8ff'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(hx, hy, 3.4, 0, 6.283); ctx.fill(); ctx.stroke();
    MM.box = { x, y, w, h }; return h; }
  /* ---------- 時雨的委託：完成後解鎖「走過的地方都能去」 ---------- */
  const Q = G.QST;
  if (Q && Q.add) Q.add({ id: 'side_atlas', ch: 2, after: 'c2_after', title: '行旅繪圖', desc: '傳送役時雨想畫一份各地的行旅繪圖。', reward: { exp: 160, gold: 150 },
    giver: { map: 'hub_city', at: 'center', dx: 120, u: 'n_t_human_clerk', name: '時雨', pid: 'shigure', lines: G.LN('side_atlas.1') },
    steps: [{ t: 'look', map: 'W_R01_04', at: 'center', label: '立測量樁', text: '到竹林舊社立測量樁', lines: G.LN('side_atlas.2') },
      { t: 'look', map: 'W_R02_01', at: 'center', label: '立測量樁', text: '到共岸河堤立測量樁', lines: G.LN('side_atlas.3') },
      { t: 'talk', map: 'hub_city', at: 'center', dx: 120, u: 'n_t_human_clerk', name: '時雨', pid: 'shigure', text: '把記錄交給時雨', lines: G.LN('side_atlas.4') }],
    done() { F().atlas = 1; G.SAVE.markDirty(); G.UI.banner('行旅繪圖', '走過的地方都能直接前往'); } });
}));

/* ■ 147_hubview
 * 147_hubview.js
 * 說明    : 兩岸城外觀切換（白天／夜間／戰火／重建，四張圖同配置、共用可走遮罩）。
 *           ‧ 規則：結局後＝重建；第 11 章起（黃泉漫進城）＝戰火；祭典或第 8 章夜市旗標＝夜間；其他＝白天。
 *           ‧ G.HUBV.force 可由劇情暫時指定（祭典、夜市演出），設 null 回到自動。
 *           ‧ 戰火：下方木橋已斷，橋面設為不可走（只能走上方橋過河）。
 *           ‧ 只在進入兩岸城時判斷一次（包裝 G.ASSET.img），不做每幀檢查。
 * 說明    : 「戰場」外觀（a/m/hub_city_war.webp＋可走範圍 walk.json hub_city_war）；目前只在測試頁切換，劇情接入待第 11～12 章攻防。
 * 依賴    : 01_assets（G.ASSET.img）、25_walk（G.WALK）、18_world（進場載圖）
 */
G.MOD(1420, '147_hubview', (function () {
  const ID = 'hub_city', F = () => (G.SAVE.data && G.SAVE.data.flags) || {};
  const V = G.HUBV = { force: null, cur: null,
    opts: [['自動', null], ['白天', ''], ['夜間', 'night'], ['戰火', 'ruin'], ['戰場', 'war'], ['重建', 'rebuild']],
    state() { if (V.force != null) return V.force; const f = F();
      if (f.end || f.ending) return 'rebuild';
      if (f.ch11) return 'ruin';
      if (f.fest_night || f.ch8_market_night) return 'night';
      return V.dark() ? 'night' : ''; },
    dark: () => !!(G.MAPFX && G.MAPFX.tod()),
    /* 夜市、祭典（擺攤、放煙火）；平常的晚上只有夜景，沒有攤位 */
    fest() { const f = F(); return V.force != null ? V.force === 'night' : !(f.end || f.ending || f.ch11) && !!(f.fest_night || f.ch8_market_night); },
    /* 劇情或測試指定外觀；在城裡就重新進場套用 */
    set(s) { V.force = s; if (G.SC.id === ID) G.SC.trans = { t: 0, to: ID, at: [G.H.x, G.H.y] }; } };
  /* 戰火時斷掉的下方木橋（橋面） */
  const BROKEN = [[1100, 598], [1372, 598], [1372, 682], [1100, 682]];
  /* 橋還沒修好（廢墟、戰場、重建中的圖）：居民、弁慶、橋上的月夜事件都不站上去 */
  V.bridgeBad = () => /^(ruin|war|rebuild)$/.test(V.state() || '');
  const DECK = [[1086, 566], [1392, 566], [1392, 700], [1086, 700]];
  V.offBridge = (x, y) => G.SC.id === ID && V.bridgeBad() && G.inPoly(x, y, DECK);
  function mask(s) { const W = G.WALK, k = W && W.M[ID]; if (!k) return;
    if (!k.m0) k.m0 = k.m.slice();
    const want = s === 'ruin' || s === 'war' ? s : ''; if (k._st === want) return; k._st = want;
    const wk = W.M[ID + '_war']; k.m.set(want === 'war' && wk && wk.m.length === k.m.length ? wk.m : k.m0);   /* r3.158.0：戰場版（燒毀街區＝開闊焦土）用自己的可走範圍 */
    if (want === 'war') { k.d = W.dist(k.m, k.w, k.h); return; }
    if (want) for (let j = 0; j < k.h; j++) for (let i = 0; i < k.w; i++) if (G.inPoly((i + 0.5) * k.s, (j + 0.5) * k.s, BROKEN)) k.m[j * k.w + i] = 0;
    k.d = W.dist(k.m, k.w, k.h); }
  const img0 = G.ASSET.img.bind(G.ASSET);
  G.ASSET.img = function (k, src) { if (k !== ID) return img0(k, src);
    const s = V.state(); mask(s);
    const im = G.IMG[ID]; if (im && im._st !== s) { G.PACK.drop(im); delete G.IMG[ID]; }
    V.cur = s;
    const L = s && G.OCC && G.OCC.LAY['hub_city_' + s];   /* 這個樣子已經拆成地面＋物件（48_occlude）：載空地面 */
    return img0(k, s ? 'a/m/' + ID + '_' + s + (L ? '_g' : '') + '.webp' : src).then(i => { i._st = s; if (L) i._lay = 1; return i; }); };
  /* 已載過的城再進來：外觀不同就重新載圖（18_world 只在 _ready 為假時載） */
  const en0 = G.SC.enter;
  G.SC.enter = function (id, at) { if (id === ID) { const d = G.D.scenes[ID], im = G.IMG[ID]; if (d && d._ready && (!im || im._st !== V.state())) d._ready = false; }
    return en0.call(this, id, at); };
}));

/* ■ 295_newmaps
 * 說明    : 【河岸町】舊版兩岸城圖。兩岸城城南直接走過去（左上道路進出）；兩岸城淪陷到奪回之間封路（城南照舊是路線告示）。
 *             支線完成後的城裡居民（after2）、各章兩岸城支線委託人搬到這裡；商店、主線人物留在兩岸城。
 *           【雪見舊神社】舊版神社圖，在妖怪村東邊，修練場在它的東邊。
 *             第 9 章「谷底的道摩」完成前：往東的路被濃霧蓋住（妖怪村東邊、修練場西邊都不開）；
 *               村長（天狗長者）＝「東邊的深谷」說明＋「我要過去看看」→ 送到山道：巨杉山嶺 → 赤壁棧道 → 修練場；去過之後＝「送我去修練場」。
 *             第 9 章之後回妖怪村：村長說濃霧散了 → 妖怪村東 ↔ 雪見舊神社 ↔ 修練場 直接走。
 *             支線「三百年的庵」（拜殿、偏殿、廊橋、石門）；結局後依道摩的下場有不同的東西；
 *             雪的歸來＋道滿與封務眾的復興委託都完成 → 「移居雪見社」：雪、道滿、封務眾住進來。
 *           【修練場】進場不再自動問難度，改找天狗長老：開始訓練／回妖怪村。
 * 資料    : a/walk_extra.json（兩張圖的可走遮罩＋遮擋物；由舊圖層算出：建築只擋落地那一截，屋頂後方可走、走到後面時建築半透明）
 * 旗標    : ykTrain（去過修練場）、yk_fog（濃霧散了）、yk_seen（三百年的庵）、yk_moved（移居）、yk_crane、yk_note
 * 依賴    : 25_walk、48_occlude、58_forge（G.TRAIN）、143_yaff（chiefX）、65_maps（城南）、53_quest、194_ng2（n_yuki／n_doman）、200_hwrhide（封務眾站位）
 */
G.MOD(2770, '295_newmaps', (function () {
  'use strict';
  const Q = G.QST, SC = G.SC, F = G.FN.flags, DN = id => !!(Q && Q.isDone(id)), act = G.FN.act;
  const say = G.FN.say, 長 = t => say('tengu_elder', t);
  const KA = 'T_kawagishi', YK = 'T_yukimi';
  const kawaOpen = () => !(DN('hw1') && !DN('hw8')) && !(G.INTRO && G.INTRO.active && G.INTRO.active() && !F().introCity);   /* r3.501.0：開場城裡還沒談完前不開 */
  const fog = () => !!F().yk_fog;
  G.KAWA = { open: () => !!(G.D.scenes[KA] && kawaOpen()) };

  /* ============================ 場景註冊 ============================ */
  const SCN = {
    [KA]: { name: '兩岸城・河岸町', w: 1672, h: 941, outer: [[0, 0], [1672, 0], [1672, 941], [0, 941]], obstacles: [],
      nodes: { north_arrival: [178, 74], center: [1156, 276], plaza: [380, 560] }, start: [178, 74],
      portals: [{ id: 'north', to: 'hub_city', rect: [95, 0, 215, 22], arrival: [178, 74] }], meta: { ch: 0, region: 'wind', town: true, safe: true } },
    [YK]: { name: '雪見舊神社', w: 1672, h: 941, outer: [[0, 0], [1672, 0], [1672, 941], [0, 941]], obstacles: [],
      nodes: { west_arrival: [70, 258], east_arrival: [1590, 352], hall: [800, 218], center: [800, 640] }, start: [70, 258],
      portals: [{ id: 'west', to: 'T_yokai', line: [[10, 215], [10, 300]], arrival: [70, 258] }, { id: 'east', to: 'D_TRAIN', line: [[1662, 300], [1662, 405]], arrival: [1590, 352] }],
      meta: { ch: 0, region: 'wind', town: true, safe: true } } };
  function decode(e) { const n = e.w * e.h, m = new Uint8Array(n); let i = 0, v = 0; for (const r of e.m.split(',')) { const L = parseInt(r, 36); if (v) m.fill(1, i, i + L); i += L; v ^= 1; } return m; }
  function reg(X) { const S = G.D.scenes, WD = G.WORLD, W = G.WALK;
    for (const id in SCN) { if (S[id]) continue; const d = Object.assign({}, SCN[id]), m = d.meta; delete d.meta; d.portals = d.portals.map(p => Object.assign({}, p)); S[id] = Object.assign(d, m); if (WD && WD.meta) WD.meta[id] = m;
      const e = X && X[id]; if (!e) continue;
      if (W && W.M) { const k = { w: e.w, h: e.h, s: e.s, m: decode(e), portals: {} }; k.d = W.dist(k.m, k.w, k.h); W.M[id] = k; W.apply(id); }
      if (G.OCC && G.OCC.D && e.occ) { G.OCC.D[id] = e.occ.map(o => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const P of o.p) for (const [x, y] of P) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return Object.assign(o, { x0, y0, x1, y1 }); }); } }
    relocate(); }
  const boot0 = G.ASSET.boot.bind(G.ASSET);
  G.ASSET.boot = () => boot0().then(r => fetch('a/walk_extra.json?v=' + G.VER).then(x => x.ok ? x.json() : null).catch(() => null).then(X => { try { reg(X); } catch (e) { console.warn('newmaps', e); } return r; }));

  /* ============================ 河岸町：居民與委託人搬過來 ============================ */
  /* r3.505.0：只搬「指定的」城裡委託人（開場說話的人、店家、重要角色都留在城裡）；搬過來的人改成常駐，沒委託時依章節閒聊 */
  const MOVEQ = { c1_s_lost: 0, c6_s_umbrella: 15, c2_s2_b: 1, c3_s2_b: 9, c5_s2_b: 10, c7_s2_b: 3, c8_s2_b: 11, c10_s2_b: 12 };
  const SPOT = [[334, 558], [434, 542], [302, 690], [534, 490], [330, 166], [458, 310], [1070, 222], [1354, 658], [1062, 562], [974, 422], [1110, 470], [1230, 642], [1562, 726], [1474, 334], [1002, 346], [170, 506], [686, 610], [382, 618]];
  /* 常駐居民 KRES：[名字, 圖, 位置, 第1–4章, 第5–8章, 第9–12章, 結局後]；「｜」換行、「>」開頭＝蒼真 */
  const KRES = G.DATA['295_newmaps'].KRES;
  const KIN = { '多吉的妻子': 58 };   /* 住在河岸町的家人：站在委託人旁邊 */
  let moved = 0;
  function relocate() { if (moved || !Q || !Q.L) return; moved = 1;
    for (const q of Q.L) { const k = MOVEQ[q.id]; if (k === undefined) continue; const at = SPOT[k];
      const nm0 = q.giver && q.giver.name;
      for (const g of [q.giver, q.after2 || q._a2]) if (g && g.map === 'hub_city') { g.map = KA; g.at = at.slice(); g.dx = g.dy = 0; }
      /* r3.842.0：在河岸町接的，也在河岸町交（原本人在河岸町，卻要去兩岸城交）：同一個人＝原位；家人＝站旁邊；狐族長者＝他自己的位置 */
      for (const t of q.steps || []) { if (t.t !== 'talk' || t.map !== 'hub_city') continue; const r = KRES.find(k => k[0] === t.name), a2 = t.name === nm0 ? at : r ? SPOT[r[2]] : KIN[t.name] !== undefined ? [at[0] + KIN[t.name], at[1] + 6] : null; if (!a2) continue; t.map = KA; t.at = a2.slice(); t.dx = t.dy = 0; } } }
  /* 河岸町進場：常駐居民（有委託時，任務記號會掛在同一個人身上） */
  function kawaRoles() { const D = G.NPCD; if (!D || !D.ROLE || D.ROLE.kw_梅乃婆婆) return; for (const r of KRES) { const k = 'kw_' + r[0]; D.ROLE[k] = [[1, 4, r[3]], [5, 8, r[4]], [9, 12, r[5]], [13, 13, r[6]]]; if (D.GREET) D.GREET[k] = ['喔，是蒼真啊。', '有什麼事嗎？']; } }
  function kawaCast() { if (SC.id !== KA || !G.AMB || !G.AMB.add) return; kawaRoles();
    for (const r of KRES) { const [name, u, si] = r, at = SPOT[si]; if (!u) continue; if (name === '木匠多吉' && !Q.isDone('c1_s2_b')) continue;   /* r3.843.0：工具箱找回來以前，人還在水車工坊 */ if (G.NPC.some(n => n && n.name === name && n.kwRes)) continue;
      G.AMB.add(u, at[0], at[1], { name, hold: 1, pace: 1, onTalk: () => {} }).then(n => { if (!n) return; if (SC.id !== KA) { G.AMB.remove(n); return; } n.kwRes = 1; n.role = 'kw_' + name; n.px = at[0]; n.py = at[1]; }).catch(() => {}); }
    for (const [u, si] of [['n_a_hen', 17], ['n_a_dog', 16]]) { const at = SPOT[si]; G.AMB.add(u, at[0] + 40, at[1] + 10, {}).catch(() => {}); } }
  /* 城南 ↔ 河岸町（走過去） */
  function cityPortal() { const d = G.D.scenes.hub_city; if (!d || !G.D.scenes[KA]) return; const P = d.portals = d.portals || [], has = P.find(p => p.id === 'south_kawa');
    if (kawaOpen() && !has) P.push({ id: 'south_kawa', to: KA, rect: [748, 900, 880, 941], arrival: [812, 858] }); else if (!kawaOpen() && has) d.portals = P.filter(p => p !== has); }

  /* ============================ 妖怪村東邊：濃霧、山道、修練場 ============================ */
  let route = false;
  function setPortals(id, d0) { const S = G.D.scenes, d = d0 || S[id]; if (!d) return; const P = () => d.portals = d.portals || [];
    const put = o => { if (!P().some(p => p.id === o.id)) d.portals.push(o); }, del = fn => { d.portals = P().filter(p => !fn(p)); };
    if (id === 'T_yokai') { del(p => p.to === 'D_TRAIN' || p.to === YK); if (fog() && S[YK]) put({ id: 'east', to: YK, line: [[1648, 692], [1648, 744]], arrival: [1580, 718] }); }
    if (id === 'D_TRAIN') { del(p => p.to === 'T_yokai' || p.to === YK); if (fog() && S[YK]) { const b = d.start || [120, 480]; put({ id: 'west', to: YK, line: [[24, Math.max(0, b[1] - 60)], [24, b[1] + 60]], arrival: b }); } }
    if (id === 'Q_mountain_cedar') { del(p => /^rt_/.test(p.id)); if (route) { put({ id: 'rt_e', to: 'Q_mountain_redcliff', line: [[1650, 460], [1650, 600]], arrival: [1522, 530] }); put({ id: 'rt_w', to: 'T_yokai', rect: [0, 440, 30, 560], arrival: [150, 530] }); } }
    if (id === 'Q_mountain_redcliff') { del(p => /^rt_/.test(p.id)); if (route) { put({ id: 'rt_e', to: 'D_TRAIN', line: [[1650, 330], [1650, 470]], arrival: [1522, 400] }); put({ id: 'rt_w', to: 'Q_mountain_cedar', rect: [0, 330, 30, 470], arrival: [150, 400] }); } }
    if (id === 'hub_city' && !d0) cityPortal(); }
  const en0 = G.STORY.onEnter.bind(G.STORY);
  G.STORY.onEnter = function (id) { try { for (const k of ['T_yokai', 'D_TRAIN', 'Q_mountain_cedar', 'Q_mountain_redcliff', 'hub_city']) setPortals(k); } catch (e) {}
    const r = en0.apply(this, arguments);
    try { if (SC.def && SC.def !== G.D.scenes[id]) setPortals(id, SC.def); onEnter(id); } catch (e) { console.warn('newmaps enter', e); } return r; };
  function onEnter(id) {
    if (id === 'Q_mountain_cedar' && route) G.STORY.later(40, () => G.UI.banner('山道・往深谷', '一路往東走'));
    if (id === 'D_TRAIN') { if (route) { route = false; G.QST.solo('ykRoute', { pr: 1, go: end => G.DLG.start(G.LN('295_newmaps.1'), end) }); }
      F().ykTrain = 1; G.SAVE.markDirty(); G.STORY.later(30, trainNpc); }
    if (id === 'T_yokai' && DN('c9_m3') && !fog()) G.QST.solo('ykFog', { pr: 1, go: end => G.DLG.start([...G.LN('295_newmaps.2'), act(() => { F().yk_fog = 1; G.SAVE.markDirty(); setPortals('T_yokai'); setPortals('D_TRAIN'); G.UI.banner('濃霧散了', '妖怪村往東：雪見舊神社 → 修練場'); })], end) });
    if (id === YK) G.STORY.later(45, yukimiCast);
    if (id === KA) G.STORY.later(35, kawaCast); }
  /* 有些地圖進場後會換成另一份場景資料（探索圖）→ 每 0.3 秒確認目前這張的出口 */
  setInterval(() => { try { const id = SC.id; if (SC.trans || !SC.def || !['T_yokai', 'D_TRAIN', 'Q_mountain_cedar', 'Q_mountain_redcliff', 'hub_city'].includes(id)) return; if (SC.def !== G.D.scenes[id]) setPortals(id, SC.def); else setPortals(id); } catch (e) {} }, 300);
  /* 走到被霧擋住的邊緣：提示 */
  let tipT = 0; setInterval(() => { try { if (fog() || SC.trans || G.mode !== 'play' || Date.now() - tipT < 6000) return; const H = G.H;
      if ((SC.id === 'T_yokai' && H.x > 1600 && H.y > 660) || (SC.id === 'D_TRAIN' && H.x < 50)) { tipT = Date.now(); G.UI.toast('濃霧太重，看不見路。去找天狗長者'); } } catch (e) {} }, 300);
  /* 村長選單 */
  (function cx() { const Y = G.YAFF; if (!Y) return G.WAIT(cx, 200);
    Y.chiefX = orig => { const o = [{ label: '送禮與好感', then: [act(() => G.STORY.later(2, orig))] }];
      if (!fog()) { o.push({ label: '東邊的深谷', then: [act(() => G.STORY.later(2, deep))] }); if (F().ykTrain) o.push({ label: '送我去修練場', then: [act(() => { SC.trans = { t: 0, to: 'D_TRAIN', at: null }; })] }); }
      else o.push({ label: '東邊的深谷', then: G.LN('295_newmaps.3') });
      o.push({ label: '離開', then: [] }); G.DLG.start([長('有什麼事？'), { choice: o }]); }; })();
  function deep() { G.DLG.start([...G.LN('295_newmaps.4'), { choice: [{ label: '我要過去看看', then: [...G.LN('295_newmaps.5'), act(() => { route = true; setPortals('Q_mountain_cedar'); setPortals('Q_mountain_redcliff'); SC.trans = { t: 0, to: 'Q_mountain_cedar', at: [150, 530] }; })] }, { label: '之後再說', then: G.LN('295_newmaps.6') }] }]); }
  /* 修練場的天狗長老 */
  let tn = null;
  function trainNpc() { if (SC.id !== 'D_TRAIN' || !G.AMB || !G.AMB.add) return; if (tn && G.NPC.includes(tn)) return; const b = SC.def.start || [120, 480], p = (SC.snap && SC.snap(b[0] + 220, b[1] - 10, 'open', 200)) || [b[0] + 220, b[1]];
    G.AMB.add('n_t_tengu_elder', p[0], p[1], { name: '天狗長老', hold: true, pace: 1, R: 120, px: p[0], py: p[1], fer: 1, onTalk: tengu, ferTalk: tengu }).then(n => { if (n && SC.id === 'D_TRAIN') tn = n; else if (n) G.AMB.remove(n); }).catch(() => {}); }
  function tengu() { const T = G.TRAIN; G.DLG.start([say('tengu_elder|天狗長老', T && T.on ? '還要繼續嗎？' : '練功，還是回去？'), { choice: [{ label: T && T.on ? '換個難度' : '開始訓練', then: [act(() => G.STORY.later(2, () => T && T.ask && T.ask()))] },
      { label: '回妖怪村', then: [act(() => { if (T) T.on = false; SC.trans = { t: 0, to: 'T_yokai', at: [1500, 718] }; })] }, { label: '離開', then: [] }] }]); }

  /* ============================ 雪見舊神社：支線「三百年的庵」 ============================ */
  const NG = () => !!F().ng2_done, majin = () => !!F().domaMajinEnd, clear = () => !!(F().gameClear || F().ending);
  if (Q && Q.add) {
    Q.add({ id: 'yk_m1', ch: 9, mig: { v: 1, m: [0, 1, 2, 4] }, title: '三百年的庵', desc: '濃霧散去後，深谷裡露出一座比環谷神社更老的神社。', reward: { exp: 900, gold: 600 },
      giver: { map: YK, at: [812, 186], place: 1, obj: null, pin: 1, name: '荒廢的拜殿', need: fog, lines: G.LN('yk_m1.1') },
      steps: [
        { t: 'look', map: YK, at: [812, 186], pin: 1, obj: null, label: '拜殿', text: '雪見舊神社：拜殿', lines: G.LN('yk_m1.2') },
        { t: 'look', map: YK, at: [200, 510], label: '偏殿', text: '雪見舊神社：偏殿', lines: G.LN('yk_m1.3') },
        { t: 'look', map: YK, at: [1196, 478], pin: 1, hang: [90, 0.7], label: '廊橋', text: '雪見舊神社：廊橋', lines: G.LN('yk_m1.4') },
        /* r3.843.0：救過〈瀑布後的山洞〉的妖怪才有這一處 */
        { t: 'look', skip: () => !DN('c8_x_cave'), map: YK, at: [575, 178], pin: 1, obj: 'img:obj_miko_plaques_old', label: '廊下的木牌', text: '雪見舊神社：廊下的木牌', lines: G.LN('yk_m1.5') },
        { t: 'look', map: YK, at: [992, 662], label: '石門', text: '雪見舊神社：石門', lines: [...G.LN('yk_m1.6'), act(() => { F().yk_seen = 1; G.SAVE.markDirty(); })] }] });
    Q.add({ id: 'yk_move', ch: 12, title: '移居雪見社', desc: '道滿說，雪見舊神社現在空著。', reward: { exp: 1500, gold: 800 },
      giver: { map: 'hub_shrine', at: [1010, 640], u: 'n_doman', name: '道滿', pid: 'doman', need: () => clear() && !majin() && NG() && F().yk_seen && ['hwd_doman', 'hwd_gensaku', 'hwd_tetsuzo', 'hwd_toki'].every(DN),
        lines: G.LN('yk_move.1') },
      steps: [{ t: 'cut', map: YK, text: '到雪見舊神社', lines: [...G.LN('yk_move.2'), { choice: [{ label: '把紙鶴翻過來', then: G.LN('yk_move.4') }] }, ...G.LN('yk_move.3'), act(() => { F().yk_moved = 1; G.SAVE.markDirty(); G.STORY.later(20, yukimiCast); })] }] });
  }
  /* 住進來之後／結局後的雪見舊神社 */
  const RES = G.DATA['295_newmaps'].RES;
  const LV = RES.map(([name, u, , at, L]) => { let i = 0; const o = { id: 'ykl_' + name, u, name, x: at[0], y: at[1], face: -1, run: () => { const d = Math.random() < 0.6 && G.AMB.dayLine ? G.AMB.dayLine(o.n) : null; G.DLG.start(d || [say(name === '雪' ? 'yuki|雪' : name, L[(i++) % L.length])]); } }; return o; });   /* 五個人住在這裡：跟其他居民一樣走動、聊天 */
  function yukimiLive() { if (!G.AMB || !G.AMB.dwell || SC.trans || !SC.def) return; const on = SC.id === YK && !!F().yk_moved; for (const o of LV) if (on || o.n) G.AMB.dwell(o, on); }
  if (G.AMB && G.AMB.folk) G.AMB.folk(yukimiLive);
  function yukimiCast() { if (SC.id !== YK) return; const HB = G.HUB; if (!HB || !HB.marks) return;
    HB.marks = HB.marks.filter(m => !/^ykc_/.test(m.id));
    if (F().yk_moved) yukimiLive();
    else if (clear() && majin() && !F().yk_crane) { const p = (SC.snap && SC.snap(800, 240, 'walk', 160)) || [800, 240]; HB.marks.push({ id: 'ykc_crane', x: p[0], y: p[1], label: '一隻黑紙鶴', kind: 'look', main: false, run: () => G.DLG.start([...G.LN('ykc_crane.1'), act(() => { F().yk_crane = 1; G.SAVE.markDirty(); HB.marks = HB.marks.filter(m => m.id !== 'ykc_crane'); })]) }); }
    else if (clear() && !majin() && !NG() && !F().yk_note) { const p = (SC.snap && SC.snap(800, 240, 'walk', 160)) || [800, 240]; HB.marks.push({ id: 'ykc_note', x: p[0], y: p[1], label: '桌上的字條', kind: 'look', main: false, run: () => G.DLG.start([...G.LN('ykc_note.1'), act(() => { F().yk_note = 1; G.SAVE.markDirty(); HB.marks = HB.marks.filter(m => m.id !== 'ykc_note'); })]) }); } }
  (function hs() { if (!G.STAGEHERE) return G.WAIT(hs, 200); const s0 = G.STAGEHERE; G.STAGEHERE = () => { const L = s0(); if (SC.id === YK && F().yk_moved) L.push('雪', '道滿', '玄朔', '鐵藏', '朱鷺'); return L; }; })();
}));
