/* ==========================================================================
 * 檔案    : js/360_sz_follow.js
 * 版本    : r3.851.0  (2026-12-26)　第七批任務 45 件、獵魔人亞瑟與塞拉（主線、支線、同行）、道場每件一條規則、終章夜晚、擊退任務補怪
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.829.0  (2026-12-23)　程式打包成四包；舊選單與舊戰鬥介面刪除；橫幅、提示框、名牌、地名、區域等級、招名、練習卡、下拉小窗改水墨；補回夥伴信物
 * 舊版    : r3.827.0  (2026-12-22)　劇情模式水墨介面：對話框、選單、店舖、圖鑑、合戰面板；城內縮放移動修正；百鬼夜行兩隻快妖會停下喘氣
 * 舊版    : r3.811.0  (2026-12-18)　通關後同行：夥伴›同行分頁（請他同行／先回去、頭像）、說話距離放寬、同名站樁人物同行時藏起來
 * 舊版    : r3.797.0  (2026-12-18)　新增：洛千機、李長歌隨行與招募
 * 內容    : 一、劇情中自動隨行（只在神州地圖）：
 *               洛千機：第一段（琅琊港）完成後～崑崙被帶走前（sz_luo_gone）。
 *               李長歌：第七段（荒漠）完成後～第十五段（崑崙會合，交出記憶）完成前。
 *               劇情場面裡已經有同名人物（演出、協戰）時，隨行的那位先退下，演完再回來。
 *           二、通關後招募（終章尾聲完成後；任何地圖都能帶）：
 *               李長歌：湖岸客棧（SZ28）柳三娘的「舊物」委託——找回劍穗（琅琊港）、詩稿（天京城內）、酒葫蘆（拒馬關）。
 *               洛千機：只有選過「信」的存檔——世界樹丘陵（G12）的紅髮掃葉人。
 *               隨行中走到他身邊（附近沒有敵人）可以說話：閒聊／先回去；回去後到原地點再找他同行。
 *           三、戰鬥：用地圖友軍（G.MALLY）——不會倒、跟著打最近的敵人；專屬大招由 359_sz_ally 處理。
 * 存檔    : flags.sz_li_q（委託進度 1 接下）、sz_li_a／b／c（三件舊物）、sz_rec_li／sz_rec_luo（已招募）、sz_fol_li／sz_fol_luo（目前同行）
 * 依賴    : 281_mapally（G.MALLY）、52_hub（HUB.marks keep）、53_quest（QST.isDone）、359_sz_ally。
 * ========================================================================== */
'use strict';
(function () {
  const H = G.H, SC = G.SC, F = () => G.SAVE.data.flags, K = y => G.HERO_H * SC.depth(y), done = id => !!(G.QST && G.QST.isDone && G.QST.isDone(id));
  const say = (who, text) => ({ who, text }), nar = t => ({ who: '', text: t }), act = f => ({ do: f });
  const 李 = t => say('li_changge', t), 洛 = t => say('luo_qianji', t), 三 = t => say('柳三娘', t), 蒼 = t => say('soma', t), 奧 = t => say('gd_odin', t);
  const CL = { idle: 'idle', walk: 'run', attack: 'atk1', hurt: 'hurt' }, Q = ['atk1', 'atk2', 'atk3', 'skill1'];
  const WHO = {
    li: { name: '李長歌', u: 'n_sz_li_changge', story: () => done('sz7') && !done('sz15'), home: 'SZ28', homeN: '湖岸客棧',
      chat: ['（晃了晃酒葫蘆）……這個聲音，我好像聽了很多年。', '你出刀的時候，肩膀先動。……我怎麼會知道這個？', '走吧。路上有酒館的話，叫我。', '那把劍，你用得還順手嗎？……我只是問問。'] },
    luo: { name: '洛千機', u: 'n_sz_luo_qianji', story: () => done('sz1') && !F().sz_luo_gone, home: 'G12', homeN: '世界樹丘陵',
      chat: ['落葉掃到第三千片了。奧丁說，跟你出來走走也算數。……他說的。真的。', '（轉著槍）這次我走在你後面。你回頭的時候，我會在。', '別這樣看我。……我知道，我欠你們的，掃不完。', '天京的酒，我還欠你一頓。這次是真的。'] } };
  const post = () => done('szep');
  /* 吸血鬼獵人：主線「海那邊的獵人」結束後就能同行（不用等終章）；任何地圖都跟 */
  WHO.vm = { vh: 1, name: '亞瑟', u: 'n_ep_hunter_m', home: 'E02', homeN: '聖露西亞港', chat: ['艾琳說，河童又送她黃瓜。……她排成一排，每天數。', '我以前走路，只看地上有沒有血。現在會看到別的。花什麼的。', '你的刀，磨過了嗎。……現在磨。明天不一定有空。', '塞拉說，我最近話變多了。……有嗎。'], two: ['塞拉走在後面。所以我不用回頭。', '她拿起十字架的時候，記得閉眼睛。……我試過不閉。'], bye: '嗯。我去看看艾琳。……有事就來找我。' };
  WHO.vs = { vh: 1, she: 1, name: '塞拉', u: 'n_ep_hunter_f', home: 'E02', homeN: '聖露西亞港', chat: ['你們這裡的糰子有三種顏色。我每一種都要吃到。', '腳好痠。……可是我不想先說要休息。你來說，好不好？', '受傷要講喔。亞瑟每次都不講，血滴到地上我才知道。', '今天的月亮好大。……以前看到這種月亮，我都睡不著。'], two: ['他昨天笑了一下。我數過了，今年第三次。', '你看，他又把最後一個留給我，還說他不餓。……騙人。'], bye: '好！那我去買花。諾拉今天應該還在。' };
  const fk = k => (WHO[k].vh ? 'vh_fol_' : 'sz_fol_') + k, free = k => !!WHO[k].vh || post(), on = k => !!(WHO[k] && F()[fk(k)] && (WHO[k].vh ? F().vh_rec : post())), MAX = 2;
  const story = k => !WHO[k].vh && !post() && /^SZ/.test(SC.id || '') && WHO[k].story();
  const want = k => { if (!free(k)) return story(k); if (!on(k)) return false; const ks = Object.keys(WHO); return ks.filter(q => q !== k && (story(q) || (on(q) && ks.indexOf(q) < ks.indexOf(k)))).length < MAX; };   /* 同行最多兩位；神州劇情裡一定要在的人先算 */
  const OWN = {};
  const busy = () => G.mode !== 'play' || (G.KASSEN && G.KASSEN.on) || (G.DUEL && G.DUEL.on) || (G.HW && G.HW.sc) || (G.STORY && G.STORY.cut);
  const statics = nm => (G.NPC || []).concat(G.AMB && G.AMB.list ? G.AMB.list : []).filter(n => n && n.name === nm);
  /* 任務的現場戲裡有同一個人（Z.here、Z.ppl）：隨行的那位先退下，演完再回來 */
  const staged = nm => { const Z = G.QSTAGE && G.QSTAGE.Z; return !!(Z && Z.map === SC.id && ((Z.here || []).includes(nm) || (Z.ppl || []).some(n => n.name === nm))) || G.NPC.some(n => n && n.mev && n.name === nm); };
  const clash = (k, s) => { const nm = WHO[k].name; if (staged(nm)) return true; if (free(k)) return G.MALLY.list.some(o => o !== s && o.name === nm && o.map === SC.id && o.st !== 'dead');   /* r3.811.0：通關後同名的站樁人物改成藏起來（見 hideDup），不再讓隨行的消失 */
    return statics(nm).some(n => n.x > -999 && n.alpha !== 0) || G.MALLY.list.some(o => o !== s && o.name === nm && o.map === SC.id && o.st !== 'dead'); };
  function hideDup() { for (const k in WHO) { if (!free(k)) continue; const own = !!OWN[k], nm = WHO[k].name;   /* 同行中：地圖上同名的站樁人物先藏起來；不同行了再放回來 */
      for (const n of statics(nm)) { if (own && !n._folHx) { n._folHx = 1; n._folX = n.x; n.x = -9999; } else if (!own && n._folHx) { n._folHx = 0; n.x = n._folX; } } } }
  function drop(k) { const s = OWN[k]; OWN[k] = null; if (s) { const i = G.MALLY.list.indexOf(s); if (i >= 0) G.MALLY.list.splice(i, 1); } }
  const slot = k => Object.keys(WHO).filter(q => q === k || OWN[q]).indexOf(k);   /* 站位：第一位貼身後，第二位再後面一點 */
  function spawn(k) { const w = WHO[k], M = G.MALLY, kk = K(H.y), lv = Math.max(SC.def.lv || 1, G.RPG.d().lv || 1), i = slot(k) ? -1 : 1, V = w.vh && G.VHUN && G.VHUN[w.name];
    const s = M.spawn(Object.assign({ map: SC.id, x: H.x - H.face * kk * (i > 0 ? 1.1 : 1.6), y: H.y + i * 18, u: w.u, lv, hpK: 6, atkK: 2.2, leash: G.HERO_H * 12, name: w.name, hk: 0.96, cl: Object.assign({}, CL),
      hfx: o => { o.cl.attack = Q[(Q.indexOf(o.cl.attack) + 1) % Q.length]; } }, V ? { cl: Object.assign({}, V.cl), hfx: V.hfx, rg: !!V.rg, hk: 1 } : {})); if (s) { s._fol = k; s.face = H.face; } OWN[k] = s; }
  function tick() { if (!G.MALLY || !SC.def) return; for (const k in WHO) { const s = OWN[k];
      if (!want(k) || busy() || clash(k, s)) { if (s) drop(k); continue; }
      if (s && (s.map !== SC.id || !G.MALLY.list.includes(s))) drop(k); if (!OWN[k]) spawn(k); } hideDup(); heal(); }
  /* 塞拉：你血少的時候補一次，45 秒才能再補 */
  let healT = 0; function heal() { const s = OWN.vs; if (!s || !(H.hp > 0) || H.hp > H.hpMax * 0.45 || G.t < healT) return; healT = G.t + 2700; const k = K(H.y); s.face = H.x < s.x ? -1 : 1; try { G.YSK.ELFX.go(H, 'shrine_heal', H.x, H.y, {}, 50); } catch (x) {} H.hp = Math.min(H.hpMax, H.hp + H.hpMax * 0.25); G.UI.toast('塞拉替你治療了傷口'); if (G.AMB && G.AMB.bubs) G.AMB.bubs.push({ n: { get x() { return s.x; }, get y() { return s.y; }, r: 1.12, un: { refH: 1 } }, text: '別動。……好了。', t: 0, life: 150 }); }
  /* 每格：沒有敵人時跟在主角後面（太遠就直接到身邊） */
  function follow() { const kk = K(H.y), fight = G.E.some(e => e && e.st !== 'dead' && e.hp > 0 && !e.ally && Math.hypot(e.x - H.x, (e.y - H.y) * 1.4) < kk * 6);
    for (const k in OWN) { const s = OWN[k]; if (!s) continue; const i = slot(k) ? -1 : 1; s.hx = H.x - H.face * kk * (i > 0 ? 1.0 : 1.6); s.hy = H.y + i * 18;
      if (Math.hypot(s.x - H.x, s.y - H.y) > kk * 11) { s.x = s.hx; s.y = s.hy; }
      if (!fight && free(k) && !G.UI.near && !(G.DLG && G.DLG.active()) && Math.hypot(s.x - H.x, (s.y - H.y) * 1.4) < kk * 2.0) G.UI.near = { label: WHO[k].name, kind: 'talk', run: () => talk(k) }; } }
  function talk(k) { const w = WHO[k], f = F(), nk = (w.vh ? 'vh_fol_n_' : 'sz_fol_n_') + k, n = (f[nk] = (f[nk] || 0) + 1), sp = w.vh ? t => say(w.name, t) : k === 'li' ? 李 : 洛, both = w.vh && OWN.vm && OWN.vs, C = both ? w.chat.concat(w.two) : w.chat;
    const bye = w.vh ? w.bye : k === 'li' ? '好。我回客棧。……三娘會多擺一個碗吧。' : '行。我回去掃葉子。……想我了就來。';
    G.DLG.start([sp(C[n % C.length]), { choice: [{ label: '繼續一起走', then: [] }].concat(k === 'vm' ? [{ label: '獵魔兌換', then: [act(() => G.ITEMS && G.ITEMS.shopVP && G.ITEMS.shopVP())] }] : [], [{ label: '先回' + w.homeN + '等', then: [sp(bye), act(() => { f[fk(k)] = 0; drop(k); hideDup(); G.SAVE.markDirty(); })] }]) }]); }

  /* ---------- 招募：李長歌（柳三娘的舊物委託） ---------- */
  const ITEMS = { a: ['SZ01', '劍穗', '（碼頭邊的繩堆裡，纏著一條褪色的青色劍穗。）'], b: ['SZ05', '詩稿', '（茶館後面的竹簍裡，有一疊被酒漬染黃的紙。字很亂，最後一行寫著「長歌」。）'], c: ['SZ22', '酒葫蘆', '（城牆下的石縫裡，卡著一個舊酒葫蘆。底下刻了兩個字：「兩碗」。）'] };
  const got = () => ['a', 'b', 'c'].filter(x => F()['sz_li_' + x]).length;
  function liMark() { const f = F(); if (!f.sz_li_q) return G.DLG.start([三('客官，有件事想拜託你。'), 三('那位劍客……每天來，喝完就睡。可他睡著的時候，手總是在找什麼。'), 三('他以前身上有三樣東西：一條青色的劍穗、一疊寫壞的詩稿、一個舊酒葫蘆。'),
      三('打完仗以後，三樣都不見了。聽說最後一次有人看到，是在琅琊港、天京、還有拒馬關。'), 三('他不會全想起來的。……我知道。可是至少，讓他的手別再空著。'), act(() => { f.sz_li_q = 1; G.SAVE.markDirty(); G.UI.banner('舊物', '琅琊港的劍穗、天京的詩稿、拒馬關的酒葫蘆'); })]);
    if (got() < 3) return G.DLG.start([三('還差 ' + (3 - got()) + ' 樣。……不急，他每天都在。')]);
    if (!f.sz_rec_li) return G.DLG.start([nar('（客棧裡。李長歌趴在桌上，面前擺著兩個碗。）'), 三('長歌。有人幫你把東西找回來了。'), 李('……嗯？'), nar('（你把劍穗、詩稿、酒葫蘆放在他面前。他看了很久。）'),
      李('（拿起酒葫蘆，在手裡轉了一圈）……兩碗。'), 李('我想不起來另一碗是給誰的。'), 李('可是這個葫蘆拿在手上，我的手不抖了。'), 李('（看著你）你們要去的地方，路上有酒嗎？'), 蒼('有。'), 李('那我跟你們走一段。……反正劍法還記得。'),
      三('（多擺了一個碗，又收了回去）去吧。回來的時候，我溫好酒等你們。'), act(() => { f.sz_rec_li = 1; f.sz_fol_li = 1; G.SAVE.markDirty(); G.UI.banner('李長歌　同行', ''); })]);
    if (!f.sz_fol_li) return G.DLG.start([三('長歌在後面睡呢。……要叫他嗎？'), { choice: [{ label: '請李長歌同行', then: [李('……又要出門？好。等我把這碗喝完。'), act(() => { f.sz_fol_li = 1; G.SAVE.markDirty(); })] }, { label: '讓他睡吧', then: [] }] }]);
    G.DLG.start([三('他跟著你們，我就放心了。')]); }
  /* ---------- 招募：洛千機（信的存檔） ---------- */
  function luoMark() { const f = F(); if (!f.sz_rec_luo) return G.DLG.start([nar('（世界樹的根底下，一個紅頭髮的青年拿著掃帚，一片一片地掃落葉。）'), 洛('……喲。'), 洛('別這樣看我。我現在只是掃葉子的。'), 洛('另一半回深淵了。剩下的這一半——就是你信的那一半。'),
      奧('（從樹後走出來）他每天掃一萬片。今天已經掃完了。'), 奧('……帶他出去走走吧。贖罪，不一定只能待在這裡。'), 洛('（愣了一下，笑出來）……老頭子，你今天心情很好啊。'), 洛('蒼真。你信我一次了。這次換我走在你後面。'),
      act(() => { f.sz_rec_luo = 1; f.sz_fol_luo = 1; G.SAVE.markDirty(); G.UI.banner('洛千機　同行', ''); })]);
    if (!f.sz_fol_luo) return G.DLG.start([洛('（把掃帚靠在樹根上）要出門？……等我，馬上來。'), act(() => { f.sz_fol_luo = 1; G.SAVE.markDirty(); })]);
    G.DLG.start([洛('我就在你後面。')]); }
  function marks() { const HB = G.HUB; if (!HB || !HB.marks || !SC.def) return; const f = F(), id = SC.id, has = mid => HB.marks.some(m => m.id === mid), N = SC.def.nodes || {}, at = (x, y) => (SC.snap && SC.snap(x, y, 'walk', 160)) || [x, y];
    const put = (mid, p, label, kind, run) => { if (!has(mid)) HB.marks.push({ id: mid, keep: id, x: p[0], y: p[1], label, kind, main: false, run }); };
    const rm = mid => { HB.marks = HB.marks.filter(m => m.id !== mid); };
    if (!post()) return;
    if (id === 'SZ28') { if (!f.sz_rec_li || !f.sz_fol_li) put('sz_li_q', at(...(N.center || [SC.def.w / 2, SC.def.h * 0.6])), f.sz_rec_li ? '找李長歌同行' : f.sz_li_q ? '柳三娘（舊物）' : '柳三娘有事相求', 'talk', liMark); else rm('sz_li_q'); }
    if (f.sz_li_q && !f.sz_rec_li) for (const x of ['a', 'b', 'c']) { const [m, nm, line] = ITEMS[x]; if (id !== m) continue; if (f['sz_li_' + x]) { rm('sz_li_' + x); continue; }
      const c = N.center || [SC.def.w / 2, SC.def.h * 0.6]; put('sz_li_' + x, at(c[0] + 260, c[1] + 40), '（發光的東西）', 'look', () => G.DLG.start([nar(line), act(() => { f['sz_li_' + x] = 1; G.SAVE.markDirty(); rm('sz_li_' + x); G.UI.banner('找到了　' + nm, '舊物 ' + got() + '／3'); })])); }
    if (id === 'G12' && f.sz_trust === 1) { if (!f.sz_rec_luo || !f.sz_fol_luo) put('sz_luo_r', at(...(N.center || [SC.def.w / 2, SC.def.h * 0.6])), f.sz_rec_luo ? '找洛千機同行' : '紅髮的掃葉人', 'talk', luoMark); else rm('sz_luo_r'); } }
  (function hk() { if (!G.STORY || !G.STORY.step || !G.MALLY || !G.HUB) return setTimeout(hk, 120); const s0 = G.STORY.step.bind(G.STORY); let tk = 0;
    G.STORY.step = function () { s0(); try { if (++tk % 20 === 0) { tick(); marks(); tabSync(); } follow(); } catch (e) { if (tk % 600 === 0) console.warn('szfol', e); } };
    const en0 = G.STORY.onEnter && G.STORY.onEnter.bind(G.STORY); if (en0) G.STORY.onEnter = function () { for (const k in OWN) drop(k); return en0.apply(this, arguments); }; })();
  /* ---------- r3.811.0：選單「夥伴 › 同行」——通關後招募的人，在這裡請他同行或先回去 ---------- */
  const REC = { li: () => !!F().sz_rec_li, luo: () => !!F().sz_rec_luo, vm: () => !!F().vh_rec, vs: () => !!F().vh_rec }, CAN = { li: () => post(), luo: () => post() && F().sz_trust === 1, vm: () => !!F().vp_end, vs: () => !!F().vp_end };
  const HINT = { li: '湖岸客棧的柳三娘，好像有事想拜託人。', luo: '世界樹丘陵，有個掃落葉的紅髮青年。', vm: '海那邊的獵人，好像一直在找一個人。', vs: '海那邊的獵人，好像一直在找一個人。' };
  const DESC = { li: '醉仙湖畔的劍客。喝完就睡，醒了又喝；劍法倒是一點也沒忘。', luo: '在世界樹下掃落葉贖罪的槍客。說這次要走在你後面。', vm: '用鞭子的吸血鬼獵人。話很少，會把最後一個留給別人。鞭子上綁著妹妹的緞帶。', vs: '用光的吸血鬼獵人，亞瑟的搭檔。看到傷口會先治，看到糰子會先停。' };
  /* 請他同行（v＝1）／先回去；同行最多兩位。q＝不跳提示。回傳有沒有成功 */
  function setFol(k, v, q) { const f = F(); if (v && !on(k) && Object.keys(WHO).filter(on).length >= MAX) { G.UI.toast('最多兩位一起走。先請一位回去吧'); return false; } f[fk(k)] = v ? 1 : 0; if (!v) drop(k); G.SAVE.markDirty(); hideDup();
    if (!q) G.UI.toast(v ? WHO[k].name + ' 一起走了' : WHO[k].name + ' 回' + WHO[k].homeN + '了'); return true; }
  const openTab = () => post() || !!F().vh_rec;
  function tabSync() { const M = G.MENU; if (!M || !M.GROUPS) return; const g = M.GROUPS.find(q => q[0] === '夥伴'); if (!g) return; const i = g[1].findIndex(q => q[1] === '同行');   /* 有人可以同行才出現分頁（不提前爆雷） */
    if (openTab() && i < 0) g[1].push(['同行', '同行']); else if (!openTab() && i >= 0) g[1].splice(i, 1); }
  G.SZFOL = { OWN, WHO, drop, tick, post, on, open: openTab, MAX, REC, CAN, HINT, DESC, setFol };   /* r3.827.0：後六個給水墨同行頁（444）用 */
})();
