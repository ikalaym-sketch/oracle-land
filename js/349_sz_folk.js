/* ==========================================================================
 * 檔案    : js/349_sz_folk.js
 * 版本    : r3.827.0  (2026-12-22)　劇情模式水墨介面：對話框、選單、店舖、圖鑑、合戰面板；城內縮放移動修正；百鬼夜行兩隻快妖會停下喘氣
 * 舊版    : r3.811.0  (2026-12-18)　商店三種各自台詞角色；分段台詞改由 npc_daily.json 提供，這裡留後備；地點台詞列入本章輪播
 * 舊版    : r3.805.0  (2026-12-18)　招式耗氣；馬車/渡船搭乘鎖修正；通關後湖岸客棧→水中月；神州補圖接上（結界光牆、巴蛇、山𤢖、蚩尤未持斧、楓林封印坑、漁家阿鳶頭痛）；雜兵/精英血量跟巔峰等級、停用舊難度血攻倍率
 * 舊版    : r3.803.1  (2026-12-18)　馬車/渡船搭乘鎖改時間鎖：換場清空 later 導致搭一次後無法再搭
 * 舊版    : r3.803.0  (2026-12-18)　終章守結界重做、頭目全面強化、馬車解鎖修正、對話鏡頭
 * 舊版    : r3.800.1  (2026-12-18)　終章馬車／渡船：解鎖改看任務前置（支線墨家沒接也能去醉仙湖）；對話鏡頭可往地圖下緣外走，站最下面的人不躲在對話框後
 * 說明    : 一、百姓（a/p/n_sz_folk_*，出圖方第 1～3 批）：照 2026-12-16_0120_SZ_FOLK_ART_PROMPT 的據點表放進 8 個據點。
 *              走 20_npc（G.AMB）原本的配置：h＝走動的人、s＝商店（雜貨 goods／藥 med／兵器 smith）；專屬動作由 20_npc 隨機播。
 *              職業台詞、地點台詞、路人對話都用神州專用的（進神州地圖時換掉日本那套路人對話，離開換回）。
 *           二、驛站：據點擺馬車（n_sz_carriage）＋車夫；琅琊港、湖岸客棧另有渡船（湖岸客棧畫在水面上；琅琊港船停在碼頭外，只放船夫）。
 *              點車夫／船夫：搭馬車（渡船）／送我去任務的地方／不了。出發：甩鞭（撐篙）→ 車船往右駛出 → 換圖。
 *              去過的據點才會出現在目的地；測試頁旗標 sz_t_all＝全部開放。附近有妖怪、頭目戰時不能搭。
 *           三、半身像：雜貨商、藥師、鐵匠、驛站車夫、渡船船夫、客棧老闆娘（a/bust/bust_sz_folk_*）。
 *           四、人物編號：CH＝預設半身像（名字對到這張）；ALT＝同一人的另一張（洛千機冷笑 luo_qianji_sneer、屠剛附身 sz_tu_gang_possessed），台詞寫 who:'luo_qianji_sneer' 才用。
 * 介面    : G.SZF = { TOWN, POST, open(id), ride(to, kind) }
 * 依賴    : 20_npc（G.AMB、G.NPCD、G.SHOPTALK）、348_sz_maps（G.SZM.SCN）、48_occlude（OCC.add 排序）、05_dialog（DLG.BN）
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC, A = G.ANIM, ctx = G.ctx, F = () => G.SAVE.data.flags, D = G.NPCD;
  if (!D || !G.AMB) return;
  const u = k => 'n_sz_folk_' + k;

  /* ---------- 名字／職業（職業＝神州專用台詞組） ---------- */
  const NM = { grocer: ['雜貨商', 'sz_shop_g'], herbalist: ['藥師', 'sz_shop_h'], smith: ['鐵匠', 'sz_shop_s'],   /* r3.811.0：三種店各自台詞 */ driver: ['驛站車夫', 'sz_post'], boatman: ['渡船船夫', 'sz_post'],
    scholar: ['書生', 'sz_city'], constable: ['捕快', 'sz_guard'], soldier: ['官兵', 'sz_guard'], storyteller: ['說書人', 'sz_city'], lady: ['富家夫人', 'sz_city'],
    fisher: ['漁夫', 'sz_port'], netwife: ['補網漁婦', 'sz_port'], dockman: ['碼頭挑夫', 'sz_port'], herbfarmer: ['藥農', 'sz_herb'], herbgirl: ['採藥少女', 'sz_herb'], villageelder: ['村老', 'sz_herb'],
    hunter: ['獵戶', 'sz_snow'], frontier: ['戍卒', 'sz_guard'], westtrader: ['西域商人', 'sz_west'], cameleer: ['駝夫', 'sz_west'],
    innkeeper: ['客棧老闆娘', 'sz_inn'], waiter: ['店小二', 'sz_inn'], drinker: ['醉客', 'sz_inn'], jiuli_hunter: ['九黎獵手', 'sz_jiuli'], jiuli_weaver: ['九黎織布婦', 'sz_jiuli'], jiuli_child: ['九黎孩童', 'sz_jiuli'],
    herder: ['牧人', 'sz_high'], highland_woman: ['高原婦人', 'sz_high'], highland_elder: ['高原老人', 'sz_high'] };
  for (const k in NM) D.UNIT[u(k)] = NM[k];
  D.UNIT.n_sz_carriage = ['驛站馬車']; D.UNIT.n_sz_frontier_soldier = NM.frontier;   /* r3.771.0：戍卒換成拒馬關官兵的圖（Chara03） */ D.UNIT.n_sz_ferry = ['渡船'];
  /* ---------- 人物編號＝半身像編號（202_ids 在載入時就建好表，這裡另外補進 G.ID，台詞可寫 who:'luo_qianji'） ---------- */
  const CH = { sz_folk_grocer: '雜貨商', sz_folk_herbalist: '藥師', sz_folk_smith: '鐵匠', sz_folk_driver: '驛站車夫', sz_folk_boatman: '渡船船夫', sz_folk_innkeeper: '客棧老闆娘',
    liyuan: '黎鳶', pei_wenzheng: '裴文正', li_changge: '李長歌', luo_qianji: '洛千機', sz_tu_gang: '屠剛', sz_bandit_second: '二當家',
    sz_port_official: '港口官員', sz_ship_owner: '船行老闆', sz_dock_foreman: '碼頭工頭', sz_gate_officer: '守門官', sz_teahouse_owner: '茶館老闆', sz_clerk: '書吏', sz_caravan_boss: '商隊老闆',
    /* r3.771.0：第 2、3 批人物（Chara02／03） */
    nuwa: '女媧', fuxi: '伏羲', linghan: '凌寒仙子', jiang_zhi: '姜芷', sz_old_nurse: '婆婆', sz_village_chief: '村老', sz_kunlun_page: '崑崙仙童', meng_xiao: '蒙驍', sz_vice_general: '副將',
    sz_frontier_scout: '斥候', li_suxin: '黎素心', sz_cook: '伙夫', sz_jiuli_elder: '長老', sz_jiuli_shaman: '巫祝', sz_jiuli_guard: '守封印的戰士', hugong: '壺公', sz_helian_mo: '赫連漠' };
  /* 同一人另一張半身像（劇情指定才用）：洛千機冷笑、屠剛附身——編號不同、名字相同，不搶預設 */
  const ALT = { luo_qianji_sneer: '洛千機', sz_tu_gang_possessed: '屠剛', linghan_fake: '女仙', li_suxin_possessed: '黎素心', sz_folk_hunter: '獵戶', sz_folk_fisher: '漁夫', sz_jiuli_oldman: '老人' };   /* r3.771.0：獵戶、漁夫名字跟道場任務重複 → 只用編號叫 */
  (function reg() { const BN = G.DLG && G.DLG.BN, ID = G.ID; if (!BN) return;
    for (const id in CH) { BN[CH[id]] = id; if (ID) { ID.CH[id] = { id, n: CH[id], bust: id, names: [CH[id]] }; ID.NM[CH[id]] = id; } }
    if (ID) for (const id in ALT) ID.CH[id] = { id, n: ALT[id], bust: id, names: [] }; })();

  /* ---------- 各據點配置（照據點表） ---------- */
  const SHOP3 = id => [[u('grocer'), 'goods_' + id], [u('herbalist'), 'med_' + id], [u('smith'), 'smith_' + id]];
  const CAST = {
    SZ01: { h: [u('fisher'), u('netwife'), u('dockman'), u('soldier')], s: SHOP3('sz01') },
    SZ04: { h: [u('scholar'), u('soldier'), u('lady')], s: SHOP3('sz04') },
    SZ05: { h: [u('scholar'), u('constable'), u('storyteller'), u('lady')], s: [[u('grocer'), 'goods_sz05']] },
    SZ11: { h: [u('hunter')] },
    SZ14: { h: [u('herbfarmer'), u('herbgirl'), u('villageelder')], s: SHOP3('sz14') },
    SZ22: { h: ['n_sz_frontier_soldier', u('westtrader'), u('cameleer')], s: SHOP3('sz22') },
    SZ28: { h: [u('innkeeper'), u('waiter'), u('drinker'), u('fisher')], s: SHOP3('sz28') },
    SZ34: { h: [u('jiuli_hunter'), u('jiuli_weaver'), u('jiuli_child')], s: SHOP3('sz34') },
    SZ38: { h: [u('herder'), u('highland_woman'), u('highland_elder')], s: SHOP3('sz38') } };
  Object.assign(D.CAST, CAST);

  /* ---------- 台詞（神州專用） ---------- */
  const R = (...L) => L.map(t => [1, 99, t]);
  /* r3.811.0：分段台詞（前期／中期／通關後）與三種店各自的台詞放在 a/text/npc_daily.json（66_lines 開機時覆蓋）；這裡只留基本句當後備 */
  const RN = (...L) => L.map(t => [12, 99, t]);   /* 地點台詞：也算本章台詞，跟分段台詞一起輪流 */
  Object.assign(D.ROLE, {
    sz_shop: R('東邊來的客人？難得。看看貨吧，價錢好商量。', '最近路上不太平，進貨要多繞好幾天。', '出門在外，傷藥、乾糧都別省。'),
    sz_post: R('官道、山路、水路，我都跑過。想去哪裡，說一聲。', '馬認得路，人反倒容易迷。', '去過的地方，我都能再送你一趟。'),
    sz_city: R('天京的城門一天只開兩次，誤了時辰就得在外面過夜。', '聽說山裡的賊寨越來越大膽了。', '說書的講的那些兇獸，最近好像真的有人看到。'),
    sz_guard: R('沒有通關文書的，一律不准進城。', '巡了一整夜，連個影子都沒有。……這樣最好。', '夜裡別出城，路上的東西不是人。'),
    sz_port: R('你們是坐那艘大船來的吧？那種船，我這輩子第一次看到。', '海上起霧的時候，誰也不敢出港。', '今天的漁獲還行。要是天天這樣就好了。'),
    sz_herb: R('這山裡的藥草，認不得的千萬別碰。', '神農架的樹，比天京的城牆還老。', '村裡的人都在等神女醒過來。'),
    sz_snow: R('長白山的雪，一年到頭都不會化。', '天池那邊別走太近，冰面看著結實，底下可不一定。'),
    sz_west: R('過了拒馬關，就是看不到邊的沙。', '駝隊走一趟西邊，要好幾個月。', '荒漠裡看到綠洲，先別高興。'),
    sz_inn: R('客官裡面坐，酒是剛溫好的。', '湖上的月亮，滿月那晚最好看。', '有個劍客天天來喝，喝完就睡，醒了又喝。'),
    sz_jiuli: R('這裡是九黎的寨子。外人來，要先拜過祖靈。', '聖母說，最近的風聞起來不對。', '祭祀地那邊，大人不讓我們靠近。'),
    sz_high: R('這裡離天很近，說話要輕一點。', '從山口來的路很難走吧？先喝口熱的。', '經幡被風吹動的時候，就是在替人祈福。') });
  D.ROLE.sz_shop_g = D.ROLE.sz_shop_h = D.ROLE.sz_shop_s = D.ROLE.sz_shop;
  Object.assign(D.PLACE, {
    SZ01: RN('琅琊港的船，往東可以到很遠的地方。'), SZ04: RN('再往前就是天京的城門了。'), SZ05: RN('天京城裡，什麼東西都買得到。'),
    SZ14: RN('神農架入口村，進山前最後一個落腳的地方。'), SZ22: RN('拒馬關守著西北的門戶。'), SZ28: RN('醉仙湖，連神仙都會喝醉的湖。'),
    SZ34: RN('九黎寨的人，世世代代守著這片地。'), SZ38: RN('香格里拉，聽說是神仙住的地方。') });
  const CONV_SZ = [
    { p: [1, 99], l: [[0, '今天吃什麼？'], [1, '還能吃什麼，昨天剩的餅。'], [0, '……我也是。']] },
    { p: [1, 99], l: [[0, '聽說官道又有人被搶了。'], [1, '又是山上那群賊？'], [0, '不只。有人說，看到長著翅膀的老虎。']] },
    { p: [1, 99], l: [[0, '那幾個東邊來的人，穿的衣服好怪。'], [1, '噓，人家聽得到。'], [0, '……我是說，挺好看的。']] },
    { p: [1, 99], l: [[0, '最近地常常在搖。'], [1, '我家的罈子又破了一個。'], [0, '換木桶吧。']] }];
  let conv0 = null;
  const swapConv = on => { if (on && !conv0) { conv0 = D.CONV._; D.CONV._ = CONV_SZ; } else if (!on && conv0) { D.CONV._ = conv0; conv0 = null; } };

  /* ---------- 驛站：馬車／渡船位置（x＝車船中心、y＝地面或水線）、車夫／船夫站位 ---------- */
  const TOWN = { SZ01: '琅琊港', SZ04: '天京外圍城鎮', SZ14: '神農架入口村', SZ22: '拒馬關', SZ28: '湖岸客棧', SZ34: '九黎寨', SZ38: '香格里拉' };
  const POST = {
    SZ01: { car: [1250, 410], drv: [1090, 420], boat: null, man: [1500, 392] },
    SZ04: { car: [820, 540], drv: [660, 548] },
    SZ14: { car: [1200, 545], drv: [1040, 552] },
    SZ22: { car: [600, 540], drv: [440, 548] },
    SZ28: { car: [260, 520], drv: [420, 528], boat: [1200, 452], man: [1050, 486] },
    SZ34: { car: [1230, 510], drv: [1070, 518] },
    SZ38: { car: [1250, 540], drv: [1090, 548] } };
  /* r3.797.0：區域站——送到該區第一張地圖；該區任何一張地圖走過，或那一段劇情已開始就開放（舊存檔直接補開） */
  const AREA = [['SZ05', '天京城內', ['SZ05', 'SZ43', 'SZ44'], 'sz2'], ['SZ06', '天京山道', ['SZ06', 'SZ07', 'SZ08', 'SZ09', 'SZ10'], 'sz3'], ['SZ11', '長白山雪原', ['SZ11', 'SZ12', 'SZ13'], 'sz4'],
    ['SZ17', '崑崙山下', ['SZ17', 'SZ18', 'SZ19', 'SZ20', 'SZ21'], 'sz6'], ['SZ33', '涿鹿平原', ['SZ33', 'SZ35', 'SZ35b'], 'sz8'], ['SZ27', '醉仙湖岸', ['SZ27', 'SZ29', 'SZ45'], 'sz12'],
    ['SZ40', '墨家機關谷', ['SZ40', 'SZ41', 'SZ42'], 'mo'], ['SZ36', '青藏高原', ['SZ36', 'SZ37'], 'sz16']];
  /* r3.799.0：照劇情進度開——走過、或劇情已經走到那一段（最遠開始過的終章任務＋下一段）就能搭，沒去過的新任務區也能直接去 */
  const ORD = ['sz_pre', 'sz1', 'sz1_dock', 'sz2', 'sz3', 'sz4', 'sz5', 'sz6', 'szm', 'sz7', 'sz8', 'sz9', 'sz10', 'sz11', 'mo', 'sz12', 'sz13', 'sz14', 'sz15', 'wr', 'sz16', 'sz17', 'sz18', 'sz19', 'szep'];
  const TQ = { SZ01: 'sz1', SZ04: 'sz2', SZ14: 'sz5', SZ22: 'sz7', SZ34: 'sz8', SZ28: 'sz12', SZ38: 'sz17' };
  const reach = q => { const qs = G.SAVE.data.qs || {}, Q = G.QST, o = Q && Q.by[q]; if (qs[q]) return true; if (!o) return false; const i = ORD.indexOf(q); if (ORD.slice(i + 1).some(k => qs[k])) return true; return (!o.after || [].concat(o.after).every(a => Q.isDone(a))) && (!o.need || !!o.need()); };   /* r3.800.1：不再照 ORD 順序卡（墨家是支線，沒接就把醉仙湖卡住）——開始過、後面的任務開始過、或前置任務都完成（可接）就開 */
  const areaOpen = A0 => !!(F().sz_t_all || A0[2].some(m => F()['sz_v_' + m]) || reach(A0[3]));
  const SEEN = id => 'sz_t_' + id;
  const opened = id => !!(F()[SEEN(id)] || F().sz_t_all || F()['sz_v_' + id] || (TQ[id] && reach(TQ[id])));
  const VEH = {};   /* 目前地圖上的車船：{ car:{x,y,ms,go,vx}, boat:{…} } */
  const units = ['n_sz_carriage', 'n_sz_ferry'];

  function spawnPost(id) { const P = POST[id]; for (const k in VEH) delete VEH[k]; if (!P) return;
    VEH.car = { u: 'n_sz_carriage', x: P.car[0], y: P.car[1], ms: Math.random() * 1600, go: 0, vx: 0 };
    if (P.boat) VEH.boat = { u: 'n_sz_ferry', x: P.boat[0], y: P.boat[1], ms: 0, go: 0, vx: 0 };
    for (const k of units) if (!A.get(k)) A.load(k).catch(() => {});
    G.AMB.add(u('driver'), P.drv[0], P.drv[1], { name: '驛站車夫', hold: true, onTalk: n => talk(n, 'car'), fer: 1, ferTalk: n => talk(n || G.AMB.list.find(o => o.name === '驛站車夫'), 'car') }).then(n => { if (n) { n.face = P.drv[0] < P.car[0] ? 1 : -1; strip(n); } });
    if (P.man) G.AMB.add(u('boatman'), P.man[0], P.man[1], { name: '渡船船夫', hold: true, onTalk: n => talk(n, 'boat'), fer: 1, ferTalk: n => talk(n || G.AMB.list.find(o => o.name === '渡船船夫'), 'boat') }).then(n => { if (n) { n.face = -1; strip(n); } }); }
  /* 甩鞭、撐篙只在出發時播：從隨機動作裡拿掉 */
  function strip(n) { const a = n.un && n.un.act; if (!a || n.un._sz) return; n.un._sz = { whip_up: a.whip_up, punt: a.punt }; delete a.whip_up; delete a.punt; }

  /* ---------- 對話選單 ---------- */
  const say = (who, text) => ({ who, text }), later = f => [{ do: () => G.STORY.later(2, f) }];
  function busy() { if (G.EV && G.EV.bossLock && G.EV.bossLock()) return '頭目戰中，走不開。'; if (G.TRAVEL_BUSY) { const t = G.TRAVEL_BUSY(); if (t && !/劇情進行中/.test(t)) return t; } return null; }   /* r3.798.0：跟行旅繪圖一樣——只擋頭目戰、波次、城戰（一般野怪在場也能搭） */
  function dests(kind) { const here = SC.id, L = [];
    for (const id in TOWN) { if (id === here || !opened(id) || !G.D.scenes[id]) continue; if (kind === 'boat' && !POST[id].man) continue; L.push(id); } return L; }
  function questSpots() { const Q = G.QST, qs = G.SAVE.data.qs || {}, S = G.SZM && G.SZM.SCN, out = [];
    if (!Q || !S) return out; for (const q of Q.L) { const s = qs[q.id]; if (!s || s.done) continue; const st = q.steps && q.steps[s.s]; if (st && st.map && S[st.map] && st.map !== SC.id && !out.includes(st.map)) out.push(st.map); }
    for (const k of ORD) { const q = Q.by[k]; if (!q || qs[k] || !reach(k)) continue; const st = q.steps && q.steps[0]; if (st && st.map && S[st.map] && st.map !== SC.id && !out.includes(st.map)) out.push(st.map); }   /* r3.799.0：可接但還沒開始的終章任務，第一步的地方也列出來 */
    return out; }
  /* r3.797.0：目的地改在選單頁（頁籤：據點／區域／任務），不擠在對話框裡 */
  function talk(n, kind) { const who = n.name, b = busy(); if (b) { G.DLG.start([say(who, b)]); return; }
    G.DLG.start([say(who, kind === 'boat' ? '要搭船嗎？水路平穩，坐穩了就好。' : '要搭車嗎？要去哪裡，說一聲。'), { choice: [{ label: kind === 'boat' ? '搭渡船' : '搭馬車', then: later(() => pickPage(kind)) }, { label: '不了', then: [] }] }]); }
  const PG = { tab: 0 };
  /* r3.798.0：目的地頁改成行旅繪圖樣式——地圖縮圖卡片（頁籤：據點／區域／任務）＋下方資訊與「出發」；任務要去的據點就算還沒去過也能搭 */
  function pickPage(kind) { const M = G.MENU, RT = G.ROUTE;
    const nm = id => (G.SZM && G.SZM.SCN[id] && G.SZM.SCN[id].name) || TOWN[id] || id, boat = kind === 'boat', QS = questSpots();
    const tabs = boat ? ['據點'] : ['據點', '區域', '任務']; PG.tab = Math.min(PG.tab, tabs.length - 1); PG.pick = null;
    const list = t => { if (t === 0) return Object.keys(TOWN).filter(id => G.D.scenes[id] && (!boat || POST[id].man)).map(id => { const q = QS.includes(id), op = opened(id) || q; return { id, n: TOWN[id], ok: op && id !== SC.id, q, why: id === SC.id ? '現在' : op ? '' : '還沒去過' }; });
      if (t === 1) return AREA.filter(A0 => G.D.scenes[A0[0]]).map(A0 => { const q = A0[2].some(m => QS.includes(m)), op = areaOpen(A0) || q; return { id: A0[0], n: A0[1], ok: op && A0[0] !== SC.id, q, why: A0[0] === SC.id ? '現在' : op ? '' : '還沒去過' }; });
      return QS.map(id => ({ id, n: nm(id), ok: true, q: true, why: '' })); };
    /* r3.827.0：水墨頁——左分頁據點／區域／任務，中間地圖縮圖牆（可捲），下面是選中的地方與出發 */
    const IP = G.INKP; IP.open({ icon: 'journey', title: boat ? '渡船' : '驛站馬車', host: boat ? 'sz_folk_boatman' : null, stat: () => ['現在', (G.D.scenes[SC.id] && G.D.scenes[SC.id].name) || nm(SC.id)], tabs: () => tabs.length > 1 ? tabs.map((t, i) => ({ t, on: i === PG.tab, dot: i === 2 && QS.length > 0, f: () => { PG.tab = i; PG.pick = null; M.scroll.inkst = 0; } })) : [], draw(a) { const c = G.ctx, C = IP.C, z = a.z, U = M.ui, L = list(PG.tab), hy = Math.max(a.y + 14 * z, a.brush(a.x + 14 * z) - 2);
        const top = IP.head('要去哪裡', a.x, hy, Math.min(a.w * .5, 260 * z)), bh = IP.BH(), fy = a.bot - bh - 6 * z, vh = fy - top - 10 * z, gap = 12 * z, COLS = Math.max(3, Math.min(5, Math.floor(a.w / (150 * z)))), cw = (a.w - gap * (COLS - 1)) / COLS, nh = 24 * z * Math.max(1, G.FS0() * .95), rows = Math.ceil(L.length / COLS), chh = Math.min(cw * .5, rows === 2 ? (vh - 6) / 2 - nh : 1e9), rh = chh + nh;
        if (!PG.pick || !L.some(o => o.id === PG.pick)) PG.pick = (L.find(o => o.ok) || L[0] || {}).id;
        if (!L.length) { IP.txt(PG.tab === 2 ? '目前沒有要去辦事的地方。' : '還沒有可以去的地方。', a.x + a.w / 2, a.y + a.h / 2, 15, C.sub, 'center'); return; }
        const off = U.scrollArea('inkst', a.x, top, a.w, vh, rows * rh + 4), tag = (x, y, t, col) => { const w = IP.wid(t, 10, 700) + 9 * z; c.fillStyle = col; G.rr(x, y, w, 15 * z, 2); c.fill(); IP.txt(t, x + w / 2, y + 8 * z, 10, C.cream, 'center', 700); return w + 3 * z; }; U.clip(a.x - 4, top, a.w + 8, vh);
        L.forEach((o, i) => { const px = a.x + (i % COLS) * (cw + gap), py = top + 4 + off + Math.floor(i / COLS) * rh, pk = o.id === PG.pick, vis = o.why !== '還沒去過'; if (py > top + vh || py + rh < top) return; const im = vis && RT && RT.thumb ? RT.thumb(o.id) : null;
          if (pk) { c.strokeStyle = C.red; c.lineWidth = 2 * z; c.strokeRect(px - 1, py - 1, cw + 2, chh + 2); } c.save(); c.beginPath(); c.rect(px, py, cw, chh); c.clip(); if (im) { const s2 = Math.max(cw / im.width, chh / im.height); c.drawImage(im, px + (cw - im.width * s2) / 2, py + (chh - im.height * s2) * .12, im.width * s2, im.height * s2); if (!o.ok) { c.fillStyle = 'rgba(236,214,186,.5)'; c.fillRect(px, py, cw, chh); } } else { c.fillStyle = vis ? 'rgba(90,66,46,.35)' : 'rgba(60,44,32,.5)'; c.fillRect(px, py, cw, chh); if (!vis) IP.txt('未踏', px + cw / 2, py + chh / 2 + 1, 15, C.cream, 'center', 900); } c.restore();
          let tx = px + 4; if (o.why === '現在') tx += tag(tx, py + 4, '現在', '#2F6B8C'); if (o.q) tag(tx, py + 4, '任務', '#A8741C');
          if (pk) IP.brush('red', px - 4 * z, py + chh + 2 * z, cw + 6 * z, rh - chh - 5 * z, 18 * z, ''); IP.fit(o.n, px + 5 * z, py + chh + (rh - chh) / 2 + 1, cw - 8 * z, 13, pk ? C.cream : vis ? C.ink : C.dim, 'left', pk ? 900 : 700);
          const t0 = Math.max(py, top), b0 = Math.min(py + rh, top + vh); if (b0 > t0) M.hits.push({ x: px, y: t0, w: cw, h: b0 - t0, f: () => { PG.pick = o.id; } }); }); c.restore(); IP.more(a.x + a.w / 2, top + vh, -off + vh < rows * rh - 4);
        const o = L.find(q => q.id === PG.pick); if (!o) return; const sc = (G.SZM && G.SZM.SCN[o.id]) || {}, bw = Math.min(176 * z, a.w * .34); IP.line(a.x, fy - 5 * z, a.w);
        const lb = o.why === '還沒去過' ? '還沒去過' : (TOWN[o.id] ? '據點　可以休息、補給' : '區域 Lv ' + (sc.lv || '?')) + (o.q ? '　任務要去的地方' : PG.tab === 1 ? '　沒有車站，回程走到附近據點' : ''); IP.fit(o.n, a.x + 2, fy + bh * .28, a.w - bw - 14 * z, 17, C.ink, 'left', 900); IP.fit(lb, a.x + 2, fy + bh * .8, a.w - bw - 14 * z, 12, C.sub, 'left', 700, 9);
        IP.btn(a.x + a.w - bw, fy, bw, bh, o.ok ? '出發　〉' : o.why === '現在' ? '就在這裡' : '還沒去過', () => { if (!o.ok) return G.UI.toast(o.why === '現在' ? '已經在這裡了' : '還沒去過那裡'); const b = busy(); if (b) return G.UI.toast(b); M.close(); G.STORY.later(4, () => ride(o.id, kind)); }, o.ok ? 'main' : 'off'); } }); }

  /* ---------- 出發：甩鞭／撐篙 → 往右駛出 → 換圖 ---------- */
  let riding = 0;
  function ride(to, kind) { if (riding > G.t || !G.D.scenes[to]) return; const b = busy(); if (b) return G.UI.toast(b); riding = G.t + 240;   /* r3.803.1：以時間鎖代替 later 解鎖（換場會清空 later，舊寫法搭一次後就再也搭不了） */
    const V = kind === 'boat' ? (VEH.boat || null) : VEH.car, who = G.AMB.list.find(n => n.u === u(kind === 'boat' ? 'boatman' : 'driver'));
    if (who && who.un && who.un._sz) { const k = kind === 'boat' ? 'punt' : 'whip_up', a = who.un._sz[k]; if (a) { who.un.act[k] = a; who.act = k; who.ms = 0; who.st = 'act'; who.face = 1; } if (kind === 'boat' && V) { who.x = V.x + 70; who.y = V.y - 2; V.rider = who; } }   /* 船夫跳上船尾撐篙，跟著船走 */
    G.UI.toast(kind === 'boat' ? '渡船離岸了……' : '馬車出發了……');
    G.STORY.later(30, () => { if (V) { V.go = 1; V.ms = 0; } });
    const P2 = POST[to], sc2 = G.D.scenes[to], cn = sc2 && sc2.nodes && (sc2.nodes.center || sc2.nodes.start), at = P2 ? (kind === 'boat' && P2.man ? [P2.man[0] - 40, P2.man[1] + 70] : [P2.drv[0] + 30, P2.drv[1] + 80]) : cn ? [cn[0], cn[1]] : null;   /* 區域站：地圖中央（不落在傳送點上） */   /* 到站：站在車夫（船夫）旁邊 */
    G.STORY.later(80, () => { SC.trans = { t: 0, to, at }; }); }

  /* ---------- 畫車船（跟人物一起排前後） ---------- */
  function drawV(v) { const un = A.get(v.u); if (!un || !un.act) return; const rec = un.act[v.go ? 'go' : 'idle'] || un.act.idle; if (!rec) return;
    const s = SC.depth(v.y), sc = G.HERO_H * 0.96 * s / (un.refH || 132), fr = A.frameAt(rec, v.ms);
    if (v.u === 'n_sz_carriage') { ctx.fillStyle = 'rgba(30,20,10,.26)'; ctx.beginPath(); ctx.ellipse(v.x, v.y, 120 * s, 12 * s, 0, 0, 6.283); ctx.fill(); }
    A.draw(un, fr, v.x, v.y, sc, false, 1); }
  (function hk() { const OC = G.OCC; if (!OC || !OC.add) return setTimeout(hk, 80); const oa = OC.add.bind(OC);
    OC.add = function (Ls) { oa(Ls); if (!POST[SC.id]) return; for (const k in VEH) { const v = VEH[k]; Ls.push({ y: v.y, oc: { fn: () => drawV(v) } }); } }; })();
  (function tick() { const st0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st0(); for (const k in VEH) { const v = VEH[k]; v.ms += 1000 / 60; if (v.go) { v.vx = Math.min(v.vx + 0.12, 4.2); v.x += v.vx; if (v.rider) { v.rider.x += v.vx; v.rider.hx = v.rider.x; } } } }; })();

  /* ---------- 進圖 ---------- */
  const en0 = G.STORY.onEnter.bind(G.STORY);
  G.STORY.onEnter = function (id) { const sz = !!(G.SZM && G.SZM.SCN && G.SZM.SCN[id]); swapConv(sz); const r = en0.apply(this, arguments);
    if (TOWN[id] && !F()[SEEN(id)]) { F()[SEEN(id)] = 1; G.SAVE.markDirty(); }
    if (sz && !F()['sz_v_' + id]) { F()['sz_v_' + id] = 1; G.SAVE.markDirty(); }
    spawnPost(id); return r; };

  G.SZF = { TOWN, POST, VEH, AREA, open: opened, areaOpen, ride, talk, pickPage, reach, questSpots };
})();
