/* ==========================================================================
 * 神諭之地 重製版 — 198_hubrestore.js
 * Version : r3.868.0  (2026-12-30)　晚上：真的燈光與影子、招式照亮四周；休息切換白天晚上、店家打烊、三個夜攤；立體模型感預設開啟
 * 舊版    : r3.858.0  (2026-12-28)　第 11 章照新順序（分藥、送亡魂、小雪失蹤、後山遺物、下黃泉）；漲潮重做、避潮台用得到；奪回兩岸城改 8 波；潮汐祭重做；同一張圖一次只打一件；說話與打鬥的人原地交接、同一人不再站兩個；普攻漏傷害補回；轉生後外傳不再直接開
 * 舊版    : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.307.4  (2026-12-01)　劇情點、任務人物改用人物編號綁定
 * 舊版    : r3.306.2  (2026-12-01)　台詞改用人物編號（第三批）
 * 舊版    : r3.302.0  (2026-12-02)　新增。兩岸城復興（故事模式）第一批：三階段、店家位置、主線兩段、NPC 依階段的台詞
 * 內容    : ・階段（奪回 hw8 之後才有）：flags.hwr＝0 清理期（戰損圖＋城中帳篷）／1 重建期（鷹架圖）／2 落成（原本白天圖）。
 *           ・清理期：城裡只有孫六、冬馬、文也、景綱，鍛冶（權六）與傳送役（時雨）在城裡營業；藥鋪、雜貨、茶屋留在神社避難所。
 *           ・全破（任一結局）後出現「復興・其一」（孫六：鐵砂、靈布、錢）→ 重建期；
 *             「復興・其二」（權六：鐵砂、勾玉原石、鬼火炭、錢；要先完成任 3 條復興委託）→ 落成。
 *           ・城裡 NPC（孫六、冬馬、文也、梅乃婆婆、柚吉、權六、時雨、蓬庵、景綱）與搬進城的鎌鼬、河童大將，台詞依階段換。
 *           ・復興委託（夥伴、小雪、雪、道摩、封務眾）在第二、三批加入 HWR3.SIDE。
 * 存檔    : flags.hwr（0／1／2）；任務 hwr1、hwr2。
 * 依賴    : 157_hubwar（HW.phase／prop）、147_hubview（HUBV.state）、20_npc（AMB.enter、G.NPCOVR）、53_quest（Q.add、talk 的 need／lack）。
 * ========================================================================== */
'use strict';
(function () {
  const HW = G.HW, Q = G.QST, V = G.HUBV, AMB = G.AMB, SC = G.SC, H = G.H; if (!HW || !Q || !Q.add || !V) return;
  const ID = 'hub_city', F = () => G.SAVE.data.flags, DN = id => Q.isDone(id);
  const say = (who, text) => ({ who, text }), nar = t => say('', t), act = fn => ({ do: fn }), 蒼 = t => say('soma', t);
  const retaken = () => HW.phase() === 'retaken';
  const cleared = () => { const f = F(); return !!(f.end || f.ending || f.gameClear); };
  const stage = () => (F().hwr | 0);
  const R3 = G.HWR3 = { SIDE: [], stage, cleared };
  R3.sideDone = () => R3.SIDE.filter(id => DN(id)).length;

  /* ---------- 地圖外觀：清理期＝戰損、重建期＝鷹架、落成＝原本 ---------- */
  const st0 = V.state.bind(V);
  V.state = function () { if (V.force != null) return V.force; if (retaken()) { const s = stage(); return s >= 2 ? (V.dark() ? 'night' : '') : s === 1 ? 'rebuild' : 'ruin'; } return st0(); };

  /* ---------- 人與店：清理期城裡只有守城的人＋鍛冶、傳送；其餘店家在神社 ---------- */
  const CITY0 = { h: ['n_t_human_guard', 'n_toma', 'n_fumiya', 'n_kagetsuna'], s: [['n_t_oni_veteran', 'smith_city'], ['n_t_human_clerk', 'warp_city']], a: [] };
  const SHRINE0 = [['n_hoan', 'med_city'], ['n_suzuo', 'goods_city'], ['n_stall_vendor', 'tea_city']];
  if (AMB && G.NPCD) { const ae0 = AMB.enter; AMB.enter = function (id) { const C = G.NPCD.CAST, keep = C[id]; let tmp = null;
      if (retaken() && stage() < 1) { if (id === ID) tmp = CITY0; else if (id === 'hub_shrine' && keep) tmp = { h: (keep.h || []).concat(['n_umeno', 'n_yuzukichi'].filter(u => !(keep.h || []).includes(u))), s: (keep.s || []).concat(SHRINE0), a: keep.a || [] }; }
      if (tmp) C[id] = tmp; try { return ae0.apply(this, arguments); } finally { if (tmp) C[id] = keep; } }; }
  /* 清理期：城門口的帳篷與火堆 */
  const en0 = G.STORY.onEnter.bind(G.STORY);
  G.STORY.onEnter = function (id) { en0(id); if (id === ID && retaken() && stage() < 1) { HW.prop('camp_shelter', 690, 548, 250); HW.prop('camp_bundles', 820, 600, 150); HW.prop('camp_pot', 950, 566, 170); }
    if (id === ID && retaken()) resLines(); };

  /* ---------- 任務：復興・其一、其二 ---------- */
  const lv = () => (G.RPG.d().lv || 1);
  const COST = { 1: () => ({ iron: 40, cloth: 40, gold: lv() * 300 }), 2: () => ({ iron: 60, jade: 20, ember: 30, gold: lv() * 500 }) };
  const MN = { iron: '鐵砂', cloth: '靈布', jade: '勾玉原石', ember: '鬼火炭', gold: '錢' };
  const have = k => k === 'gold' ? (G.RPG.d().gold || 0) : ((G.RPG.d().mats || {})[k] || 0);
  const enough = c => Object.keys(c).every(k => have(k) >= c[k]);
  const lackTxt = c => Object.keys(c).filter(k => have(k) < c[k]).map(k => MN[k] + ' ' + have(k) + '／' + c[k]).join('、');
  const needTxt = c => Object.keys(c).map(k => MN[k] + ' ' + c[k]).join('、');
  const pay = c => { const d = G.RPG.d(); for (const k in c) { if (k === 'gold') d.gold -= c[k]; else d.mats[k] = (d.mats[k] || 0) - c[k]; } G.SAVE.markDirty(); };
  const toStage = s => { F().hwr = s; G.SAVE.markDirty(); G.SC.trans = { t: 0, to: ID, at: [H.x, H.y] }; };

  Q.add({ id: 'hwr1', ch: 12, title: '復興・其一　瓦礫與鷹架', desc: '仗打完了，城還是燒過的樣子。孫六說，要先清瓦礫、搭鷹架。', reward: { exp: 1200, gold: 0 },
    giver: { map: ID, at: 'center', dx: -120, u: 'n_t_human_guard', name: '巡檢孫六', pid: 'magoroku', need: () => retaken() && cleared() && stage() < 1, lines: () => [
      nar('（城門口的帳篷。孫六的手臂已經拆了繃帶，還不太能舉高。帳篷外堆著燒黑的樑木。）'),
      say('magoroku', '劍士。……你回來了。'), say('magoroku', '仗打完了。神社那邊的事，我也聽說了。'),
      say('magoroku', '可是你看，城還是這個樣子。三個月了，我們只清出這一條街。'),
      蒼('人手不夠？'), say('magoroku', '人手夠。鎌鼬掃屋頂、河童撈運河、冬馬帶足輕搬瓦礫。……缺的是東西。'),
      say('gonroku', '（從鐵砧後面探出頭）鐵。釘子要鐵，鷹架的扣環要鐵，打鋤頭也要鐵。'),
      say('gonroku', '還有布。搭棚要帆，梅乃婆婆說她能縫，可是沒布可縫。'),
      say('magoroku', '城裡的錢，在封城那幾天都拿去買藥了。……我不想開口，可是——'),
      蒼('要多少？'), say('magoroku', '（遞過一張寫滿字的紙）文也算的。他說少一根釘子，就少一間屋。'),
      nar('（需要：' + needTxt(COST[1]()) + '）'), 蒼('我去準備。')] },
    steps: [{ t: 'talk', map: ID, at: 'center', dx: -120, u: 'n_t_human_guard', name: '巡檢孫六', pid: 'magoroku', text: '把鐵砂、靈布和錢交給孫六',
      need: () => enough(COST[1]()), lack: () => [say('magoroku', '還差一些。……不急，城跑不掉。'), nar('（還缺：' + lackTxt(COST[1]()) + '）')],
      lines: () => [act(() => pay(COST[1]())), nar('（蒼真把東西一件一件放上帳篷前的木箱。）'),
        say('gonroku', '（拿起一把鐵砂，在手裡掂了掂）……好鐵。這些夠打三千根釘子。'), say('magoroku', '布我拿去給梅乃婆婆。她在神社等這個等很久了。'),
        nar('（半個月後。）'), nar('（瓦礫清走了。第一座鷹架立在私塾的舊址上，帆布在風裡鼓起來。）'),
        say('toma', '（從鷹架上跳下來）隊長——不對，孫六大哥！屋頂的樑架起來了！'), say('magoroku', '……城，開始像城了。'),
        say('fumiya', '（抱著帳冊跑過來）蓬庵先生說，藥鋪明天就搬回來。雜貨鋪、茶屋也是。'),
        say('fumiya', '《神諭之地記》寫到這裡，我想多寫一句：「那年冬天，城裡沒有人一個人過。」'),
        say('magoroku', '劍士。接下來的事，城裡的人可以自己來。……可是，如果你的那些夥伴願意幫忙——'), say('magoroku', '城裡大概會熱鬧很多。'),
        act(() => { G.UI.banner('兩岸城　重建開始', '店家都回來了。夥伴們也許會想幫忙'); toStage(1); })] }] });

  Q.add({ id: 'hwr2', ch: 12, title: '復興・其二　落成祭', desc: '最後一根樑要用好木頭。上樑的那天，要把幫過忙的人都請來。', reward: { exp: 2400, gold: 0 },
    giver: { map: ID, at: 'center', dx: 80, u: 'n_t_oni_veteran', name: '鬼鍛冶權六', pid: 'gonroku', need: () => retaken() && stage() === 1 && DN('hwr1') && R3.sideDone() >= 3, lines: () => [
      nar('（鷹架已經拆了一半。新的瓦頂在太陽下發亮。）'), say('gonroku', '劍士。最後一根樑，我想用好東西。'),
      say('gonroku', '樑上的釘子要用最好的鐵；樑頭要嵌一顆勾玉原石——老規矩，守宅子的；上樑那晚，要用鬼火炭生火，一整夜不能熄。'),
      say('umeno', '（從新蓋好的家門口探出頭）上樑要辦祭。辦祭要有人。……把幫過忙的都請來吧。'),
      nar('（需要：' + needTxt(COST[2]()) + '）'), 蒼('我去準備。')] },
    steps: [{ t: 'talk', map: ID, at: 'center', dx: 80, u: 'n_t_oni_veteran', name: '鬼鍛冶權六', pid: 'gonroku', text: '把上樑用的東西交給權六',
      need: () => enough(COST[2]()), lack: () => [say('gonroku', '還差一點。好樑不趕工。'), nar('（還缺：' + lackTxt(COST[2]()) + '）')],
      lines: () => [act(() => pay(COST[2]())), nar('（上樑那天。城門口掛滿了燈，鬼火炭的火從傍晚燒到天亮。）'),
        ...(R3.festLines ? R3.festLines() : []),
        say('magoroku', '二十四個出去，回來十一個。'), say('magoroku', '……可是今天，城裡的人比走的那天還多。'),
        say('fumiya', '第十二卷，我想好名字了。叫「回來的人」。'),
        ...(F().ending === 'true' ? [say('xue', '蒼真，我們回家吧。……這裡，也是家。')] : []),
        act(() => { G.UI.banner('兩岸城　落成', '城回來了'); toStage(2); })] }] });

  /* ---------- NPC 依階段的台詞 ---------- */
  const L = {
    孫六: [['手還舉不高。……可是搬磚夠了。', '十三個名字，我每天都念一次。', '劍士，城門今晚我守。你去睡。'], ['隊長交給冬馬了。我現在是記帳的。', '帳冊上的數字，一天比一天多。……是好事。'], ['城門我每天開兩次。早上一次，晚上一次。', '記帳的人也要放假。……今天就算了。']],
    冬馬: [['夜裡我守東邊。你守西邊？……開玩笑的，你去睡。', '手吊著也能搬瓦片。用另一隻。'], ['新兵來了五個。最小的那個，跟柚吉同年。', '鷹架比城牆好爬。……別告訴孫六大哥。'], ['隊長這個位子，比想像中重。', '城門口那塊界石，聽說是三百年前的。']],
    文也: [['私塾燒了，書還在我腦子裡。', '我把每天清掉多少瓦礫都記下來。……數字也是一種名字。'], ['門柱刻好了。下一步是課桌。', '鷹架上的人，我都記下名字了。'], ['今天有十二個孩子來上課。我把名字都記下來了。', '《神諭之地記》第十二卷，寫完了。']],
    梅乃: [['門燒了，牆還在。', '柚吉每天都想跑回城裡。'], ['帆縫好了。下一件縫什麼？', '屋頂上的瓦，是柚吉一片一片遞上去的。'], ['家裡多了三隻貓，都叫老德。', '新家的茶，比神社的好喝。……別跟巫女說。']],
    柚吉: [['小黑每天都跑回城裡。', '婆婆說等城能住人了，我們就回去。'], ['我在幫忙搬瓦片！……一次搬一片。', '小黑在鷹架上睡覺。'], ['小黑生了小貓。不對，是老德生的。', '我長大要當鍛冶。權六說要先長高。']],
    權六: [['釘子不夠。鐵，再多都不夠。', '先打釘子。房子，等瓦礫清完再說。'], ['鬼族的力氣，蓋房子正好。', '這把鎚子打過刀，現在打釘子。……都一樣是打。'], ['最後一根樑是我打的釘。百年不會鬆。', '想強化武器？城都蓋好了，換你了。']],
    時雨: [['傳送陣先修好了。人要能回來，城才能蓋。', '行旅繪圖，城這一塊還是空白的。'], ['行旅繪圖重畫了第三次。', '每天都有人從神社搬回來。傳送陣很忙。'], ['這次的繪圖，不會再改了。', '城的那一格，終於可以畫滿了。']],
    蓬庵: [['傷兵還有七個。', '藥草不夠，先用神社的。'], ['藥鋪回城了。藥草要從神社搬過來。', '最近多的是扭到腳的。……鷹架上的人。'], ['最近只剩扭到腳的。……這樣很好。', '城裡的孩子，咳嗽都好了。']],
    景綱: [['夜裡城門要有人。今晚我在。', '城牆的裂縫，我還沒數完。'], ['城牆的裂縫，我數過了，一百零三道。', '補一道，劃掉一道。'], ['一百零三道都補好了。', '奉行所的屋頂，是鎌鼬綁的。很牢。']] };
  const KEY = n => { const nm = n && n.name || ''; for (const k in L) if (nm.indexOf(k) >= 0) return k; return null; };
  const prevO = G.NPCOVR;
  G.NPCOVR = function (n, sid) { if (sid === ID && retaken() || (sid === 'hub_shrine' && retaken() && stage() < 1)) { const k = KEY(n); if (k && !n.shop) { const A = L[k][Math.min(2, stage())]; n._hwrI = ((n._hwrI || 0) + 1) % A.length; return [{ who: n.name, text: A[n._hwrI] }]; } }
    return prevO ? prevO(n, sid) : null; };
  /* 搬進城的鎌鼬、河童大將：泡泡台詞依階段 */
  const RESL = { '鎌鼬長兄': [['風幫你們把灰吹走。……吹到別人家，別怪我。', '燒焦的瓦片，掃了三天還沒掃完。'], ['屋頂綁好了。風一吹，瓦片就不會掉。', '弟弟們又去偷晒的柿子了。'], ['這座城的風，比山裡亂。……可是不討厭。', '屋頂上看得到整座城的燈。']],
    '鎌鼬次兄': [['巡城的路線，我記好了。', '夜裡有野狗翻倉庫。我趕走了。'], ['……風玉要是回來了，城裡的風會更安靜。', '鷹架晃的時候，我在下面。'], ['巡城的路線，又多了三條街。']],
    '鎌鼬三弟': [['受傷的人，來找我塗藥。', '燒傷的藥，我做了一大罐。'], ['城裡的飯糰，也很好吃。'], ['藥罐空了。……沒人受傷，罐子才會空。']],
    '河童大將': [['河堵了。……先撈，撈完再說。', '撈到一扇門板。不知道是誰家的。'], ['運河的淤泥，今天清到這裡。', '船回來了三艘！'], ['要不要來比一場相撲？碼頭這裡夠寬。', '黃瓜……城裡的黃瓜比較貴。']] };
  function resLines() { G.STORY.later(30, () => { for (const o of G.NPC) if (o.hwRes && RESL[o.name]) o.lines = RESL[o.name][Math.min(2, stage())]; }); }
})();
