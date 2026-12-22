/* ==========================================================================
 * 檔案    : js/254_ol_story.js
 * 版本    : r3.511.0  (2026-12-06)　跳章依劇情順序重建（頭目／開章旗標清理、心事不完成、外傳旗標宣告）；外傳怪現身改時間鎖；外傳圖不出赤鬼；競技場連戰；主線追蹤依章節先後
 * 舊版    : r3.488.0  (2026-12-01)　測試跳外傳：補劇情旗標、兩岸城算已復興、走第一步地圖、前置任務補完成
 * 舊版    : r3.443.0  (2026-12-05)　雅典娜對話加「競技場」挑戰選項
 * 舊版    : r3.435.0  (2026-12-05)　神石：島上照常出怪（原本被主線擋掉，只剩菁英）；掉率 20%、保底 8、菁英必掉
 * 舊版    : r3.401.0  (2026-12-01)　兌換貨幣（獵魔徽章／神諭石）、限時道具9種、裝備›道具分頁、左上效果倒數；希臘野外不再顯示安全區
 * 舊版    : r3.398.0  (2026-12-04)　新增：希臘線「奧林匹斯的召喚」劇情（第 16 組，SCRIPT_v3 第 1～6 場）
 * 說明    : 第 1 場　神石：ol_stone_seen 後，在 E01 打倒希臘系怪物（ol_*）有 20% 掉神石（菁英必掉），連續 8 隻沒掉必掉；計數 flags.ol_stone、保底 flags.ol_pity。
 *               第一次拿到有隊伍台詞；巨石調查顯示 n／12，第 6 顆起有「……再近一點。」。
 *           第 2 場　神石 12／12 時調查巨石 → 巨石裂開、光陣（ol_gate）。之後巨石處是金色光陣，點了前往 O04。
 *           第 3 場　第一次進 O04（ol_gate、未 ol_temple）：宙斯、雅典娜登場，重點時刻 J → ol_temple。說話的人自動換說話動作。
 *           第 4 場　找雅典娜出發：迷宮之門 O01／石像之庭 O02／火山谷 O03（252 的三波 → 頭目）。
 *           第 5 場　三處都平息後找雅典娜回報：宙斯起身（t_rise）→ ol_arena，打開雲之橋（O04 → O05）。
 *           第 6 場　競技場（253）：五連戰 → ol_end。
 *           任務頁：ol_m1～ol_m5（主線、第 16 組），步驟用 fn ＋ 本檔的互動點推進（Q.next）。
 *           雲之橋在 ol_arena 前鎖住；O01～O03 只能由雅典娜送過去。
 * 旗標    : ol_stone_seen → ol_stone（計數）→ ol_gate → ol_temple → ol_minotaur／ol_medusa／ol_chimera → ol_arena → ol_end
 * 依賴    : 53_quest、52_hub、05_dialog、249_ol_base、252_ol_field、253_ol_arena（G.OLA.T4）
 * ========================================================================== */
'use strict';
(function () {
  const Q = G.QST; if (!Q) return;
  const F = () => G.SAVE.data.flags, SC = G.SC, ctx = G.ctx, S = s => Math.round(s * 60);
  const say = (who, text) => ({ who, text }), nar = t => ({ who: '', text: t }), 蒼 = t => say('蒼真', t), 宙 = t => say('宙斯', t), 雅 = t => say('雅典娜', t);
  const PN = { shiro: '白丸', kuzuha: '葛葉', ibaraki: '茨木', hayate: '颯', shion: '汐音', yorimitsu: '源賴光', enno: '役小角', takemikazuchi: '建御雷' };
  const team = () => ((G.PARTY && G.PARTY.list) || []).map(P => P.id).filter(id => PN[id]);
  const any = t => { const L = team(); return say(L.length ? PN[L[0]] : '白丸', t); };
  const moment = d => { const L = team().filter(i => d[i]); return (L.length ? L : ['shiro']).map(i => say(PN[i], d[i])); };
  const flag = k => ({ do: () => { F()[k] = true; G.SAVE.markDirty(); }, _flag: k });   /* r3.488.0：_flag＝測試跳章補旗標用 */
  const go = (to, at) => { SC.trans = { t: 0, to, at: at || null }; };
  const stones = () => F().ol_stone || 0, FIELD = ['ol_minotaur', 'ol_medusa', 'ol_chimera'], fieldN = () => FIELD.filter(k => F()[k]).length;
  const next = id => { if (Q.cur(id)) Q.next(id); };

  /* ---------- 章節（第 16 組） ---------- */
  const OLM = ['O04', 'O01', 'O02', 'O03', 'O05'];
  (function hn() { const HB = G.HUB; if (!HB || !HB.chName || !HB.maxCh) return setTimeout(hn, 80);
    const c0 = HB.chName, o0 = HB.open, ids0 = HB.ids, f0 = HB.firstOf, ch0 = HB.chOf, m0 = HB.maxCh;
    HB.chName = c => c === 16 ? '外傳　奧林匹斯的召喚' : c0(c); HB.open = c => c === 16 ? !!F().ol_stone_seen : o0(c);
    HB.ids = c => c === 16 ? OLM.filter(i => i === 'O04' ? F().ol_gate : i === 'O05' ? F().ol_arena : F().ol_temple) : ids0(c); HB.firstOf = c => c === 16 ? 'O04' : f0(c);
    HB.chOf = id => OLM.includes(id) ? 16 : ch0(id); HB.maxCh = () => F().ol_stone_seen ? Math.max(16, m0()) : m0(); })();

  /* ---------- 任務 ---------- */
  Q.add({ id: 'ol_m1', ch: 16, main: true, after: 'vp_m1', need: () => !!F().ol_stone_seen, title: '石頭的聲音', desc: '無名之島沙灘中央的巨石，像在呼喚誰。', reward: { exp: 900, gold: 600 },
    steps: [{ t: 'fn', map: 'E01', spawnOk: 1, get text() { return '收集神石　' + stones() + '／12（打倒希臘系怪物），交給沙灘中央的巨石'; }, run() {} }] });
  Q.add({ id: 'ol_m2', ch: 16, main: true, after: 'ol_m1', title: '奧林匹斯', desc: '巨石裂開，裡面是發著金光的圓形陣。', reward: { exp: 900, gold: 600 },
    steps: [{ t: 'fn', map: 'O04', text: '走進光陣，前往奧林匹斯神殿', run() {} }] });
  Q.add({ id: 'ol_m3', ch: 16, main: true, after: 'ol_m2', title: '三地討伐', desc: '平息失控的怪物：迷宮之門、石像之庭、呂基亞火山谷。', reward: { exp: 1500, gold: 900 },
    steps: [{ t: 'fn', map: 'O04', get text() { return '平息三地　' + fieldN() + '／3（找雅典娜出發）'; }, run() {} }] });
  Q.add({ id: 'ol_m4', ch: 16, main: true, after: 'ol_m3', title: '回報', desc: '三處都平息了。回神殿告訴雅典娜。', reward: { exp: 900, gold: 600 },
    steps: [{ t: 'fn', map: 'O04', text: '回神殿向雅典娜回報', run() {} }] });
  Q.add({ id: 'ol_m5', ch: 16, main: true, after: 'ol_m4', title: '眾神的競技場', desc: '從前，英雄們在那裡向眾神證明自己。', reward: { exp: 2000, gold: 1200 },
    steps: [{ t: 'fn', map: 'O05', get text() { return '競技場挑戰　' + Math.min(5, F().ol_ar || 0) + '／5'; }, run() {} }] });
  /* r3.511.0：這條線的旗標寫在任務外面（巨石、神殿、雲之橋、競技場）→ 宣告每個任務完成時成立的旗標，給測試跳章補上 */
  { const SET = { ol_m1: ['ol_stone_seen', 'ol_stone=12', 'ol_gate'], ol_m2: ['ol_temple'], ol_m3: ['ol_minotaur', 'ol_medusa', 'ol_chimera'], ol_m4: ['ol_arena'], ol_m5: ['ol_ar=5', 'ol_end'] };
    for (const k in SET) if (Q.by[k]) Q.by[k].sets = SET[k]; }
  /* 旗標補推進（讀舊檔、測試選單直接給旗標時也會跟上） */
  function chk() { const f = F(); if (f.ol_gate) next('ol_m1'); if (f.ol_temple) next('ol_m2'); if (fieldN() >= 3) next('ol_m3'); if (f.ol_arena) next('ol_m4'); if (f.ol_end) next('ol_m5'); }
  setInterval(() => { try { if (!G.DLG.active()) chk(); } catch (x) {} }, 1500);

  /* ---------- 第 1 場　神石掉落 ---------- */
  const DROPMAP = { E01: 1, O01: 1, O02: 1, O03: 1 };
  (function hk() { const ST = G.STORY; if (!ST || !ST.onKill) return setTimeout(hk, 80); const k0 = ST.onKill.bind(ST); ST.onKill = function (e) { k0(e); try { drop(e); } catch (x) {} }; })();
  function drop(e) { const f = F(); if (!e || !/^ol_/.test(e.type || '') || !DROPMAP[SC.id] || !f.ol_stone_seen || f.ol_gate || stones() >= 12) return;
    f.ol_pity = (f.ol_pity || 0) + 1; if (!(e.elite || Math.random() < 0.2 || f.ol_pity >= 8)) return;   /* r3.435.0：3%／保底 40 → 20%／保底 8，菁英必掉 */
    f.ol_pity = 0; f.ol_stone = stones() + 1; G.SAVE.markDirty(); SPK.push({ x: e.x, y: e.y - 20, t: 0 });
    G.UI.toast('撿到發著微光的白色小石頭——神石 ' + f.ol_stone + '／12');
    if (!f.ol_stone1) { f.ol_stone1 = true; G.STORY.later(40, () => G.DLG.start([any('這塊石頭……跟沙灘上那顆大石頭的聲音一樣。')])); } }
  const SPK = [];
  const dl0 = G.drawLoot; G.drawLoot = function () { const r = dl0.apply(this, arguments);
    for (const p of SPK) { p.t++; const a = Math.max(0, 1 - p.t / 70), y = p.y - p.t * 0.5; ctx.save(); ctx.globalAlpha = a; const g = ctx.createRadialGradient(p.x, y, 0, p.x, y, 18); g.addColorStop(0, 'rgba(255,255,240,1)'); g.addColorStop(1, 'rgba(255,240,200,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, y, 18, 0, 6.283); ctx.fill(); ctx.restore(); }
    for (let i = SPK.length - 1; i >= 0; i--) if (SPK[i].t > 70) SPK.splice(i, 1);
    if (SC.id === 'E01' && F().ol_gate) { const b = SC.def.nodes.boulder || [1120, 710], k = 1 + Math.sin(G.t * 0.06) * 0.08; ctx.save(); const g = ctx.createRadialGradient(b[0], b[1], 4, b[0], b[1], 90 * k);
      g.addColorStop(0, 'rgba(255,236,160,.85)'); g.addColorStop(0.6, 'rgba(255,214,110,.35)'); g.addColorStop(1, 'rgba(255,200,90,0)'); ctx.fillStyle = g; ctx.scale(1, 0.42); ctx.beginPath(); ctx.arc(b[0], b[1] / 0.42, 90 * k, 0, 6.283); ctx.fill(); ctx.restore(); }
    return r; };

  /* ---------- 第 1～2 場　巨石 ---------- */
  function boulder() { const f = F(), n = stones();
    if (f.ol_gate) { G.DLG.start([nar('（金色的光陣靜靜轉著。）'), { choice: [{ label: '走進光裡（奧林匹斯神殿）', then: [{ do: () => go('O04', [270, 760]) }] }, { label: '留下', then: [] }] }]); return; }
    if (n >= 12) { G.DLG.start([nar('（把十二顆神石放在巨石周圍。石頭一顆一顆亮起來。）'), nar('（巨石從中間裂開。裡面是一個發著金光的圓形陣。）'), say('聲音', '……終於來了。'),
        say('聲音', '被選中的劍士。走進光裡吧。奧林匹斯，在等你。'), any('……又被叫去神的地方了。我們是不是太好用了？'), flag('ol_gate')], () => { SC.shake = 8; next('ol_m1'); G.UI.banner('巨石裂開了', '光陣通往奧林匹斯'); }); return; }
    const L = [nar('（巨石上刻著看不懂的文字。石頭裡傳來很微弱的聲音。）'), nar('（神石　' + n + '／12）')];
    if (n >= 6) L.push(nar('（巨石的聲音變大了。像有人在很遠的地方說：「……再近一點。」）'));
    else if (!n) L.push(nar('（打倒島上的希臘系怪物，偶爾會掉下發著微光的白色小石頭。）'));
    G.DLG.start(L); }
  (function hk() { const HB = G.HUB; if (!HB || !HB.marks) return setTimeout(hk, 100); setInterval(() => { try {
      if (SC.id === 'E01' && F().vp_island && F().ol_stone_seen && !HB.marks.some(m => m.id === 'ol_boulder')) { const b = SC.def.nodes.boulder || [1120, 710]; HB.marks.push({ id: 'ol_boulder', x: b[0], y: b[1] - 10, get label() { return F().ol_gate ? '金色的光陣' : '沙灘中央的巨石'; }, kind: 'look', main: !F().ol_gate, run: boulder }); }
      if (SC.id === 'O04' && F().ol_temple && !HB.marks.some(m => m.id === 'ol_athena')) HB.marks.push({ id: 'ol_athena', x: 1138, y: 422, label: '雅典娜', kind: 'talk', get main() { return !F().ol_arena; }, run: athena });
    } catch (x) {} }, 700); })();

  /* ---------- 第 3 場　奧林匹斯神殿 ---------- */
  const J = { shiro: '神也會累。……我懂。', kuzuha: '好、好高……雲在腳下面……我不要往下看……', ibaraki: '眾神之父？看起來跟一般的老頭子差不多嘛。', hayate: '這裡的風，是從世界的每一個方向吹來的。',
    shion: '那位女神大人……眼睛好溫柔，可是拿著長槍的手，一點都沒有在抖。', yorimitsu: '（向宙斯一禮）異國之神。受託之事，必定完成。', enno: '前鬼想坐那個空的王座。我叫他坐了。……宙斯好像沒發現。', takemikazuchi: '……同樣是雷，我們的不太一樣。（宙斯看了你們這邊一眼）' };
  function temple() { G.CAMLOOK = { x: 1080, y: 420 };
    G.DLG.start([nar('（雲海上的白色神殿。十二座王座，大多是空的。正中央，一個白鬚的高大男人坐在王座上，身旁站著一位穿著戰裝的美麗女神。）'),
      宙('凡人的劍士。我是宙斯，眾神之父。'), 雅('我是雅典娜。是我讓那塊石頭發出聲音的。……抱歉，用了很久。'), 蒼('叫我們來，是為了什麼？'),
      宙('（嘆氣）眾神的時代，已經過去很久了。人們不再祭祀，神殿只剩下石頭。'), 宙('我們的力量變弱了。那些當年被眾神鎮壓的怪物……開始失控。'),
      雅('米諾斯的迷宮裡，牛頭的怪物醒了。蛇髮的女人，把整座島變成石頭的庭園。火山谷裡，三頭的怪物在燒森林。'), 雅('如果放著不管，牠們會越過海，去人類的城市。'),
      宙('所以，我們需要一個凡人。'), 宙('……說來可笑。眾神之父，需要凡人幫忙。'), 雅('父親。'), 宙('我知道。我只是說說而已。')].concat(moment(J), [
      雅('三個地方，順序隨你們。我會在這裡等你們的消息。'), flag('ol_temple')]), () => { G.CAMLOOK = null; next('ol_m2'); G.UI.banner('迷宮之門・石像之庭・呂基亞火山谷', '找雅典娜出發'); }); }
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en0(id);
    if (id === 'O04') { SC.lock.portal = F().ol_arena ? null : '雲之橋還被雲封著。'; if (F().ol_gate && !F().ol_temple) G.STORY.later(50, () => { if (SC.id === 'O04' && !G.DLG.active()) temple(); }); } };

  /* ---------- 第 4～5 場　雅典娜 ---------- */
  const FD = [['O01', '克里特・迷宮之門', 'ol_minotaur'], ['O02', '石像之庭', 'ol_medusa'], ['O03', '呂基亞火山谷', 'ol_chimera']];
  const arena = () => (F().ol_arena || F().ol_end) && G.OLAR ? [{ label: F().ol_end ? '競技場：選擇對手' : '競技場：第 ' + Math.min(5, (F().ol_ar || 0) + 1) + ' 戰', then: [{ do: () => G.OLAR.go() }] }] : [];
  const trips = () => arena().concat(FD.map(([m, nm, k]) => ({ label: nm + (F()[k] ? '（已平息）' : ''), then: [{ do: () => go(m) }] })).concat([{ label: '兌換（神諭石）', then: [{ do: () => G.ITEMS && G.ITEMS.shopOL() }] }, { label: '留下', then: [] }]));
  function report() { const T4 = G.OLA && G.OLA.T4; G.CAMLOOK = { x: 1080, y: 420 };
    G.DLG.start([雅('三處都平息了。……做得很好。'), 宙('哼。比我想的快。'), 雅('父親的意思是「謝謝」。'), 宙('……我沒有那個意思。'),
      { do: () => { if (T4) T4.rise = G.t; } }, nar('（宙斯從王座站起來。）'), 宙('不過。凡人的劍士，你的力量讓我有點好奇。'), 宙('神殿另一邊，有一座競技場。從前，英雄們在那裡向眾神證明自己。'),
      宙('去吧。如果你能走到最後，我和雅典娜，會親自當你的對手。'), flag('ol_arena')], () => { G.CAMLOOK = null; SC.lock.portal = null; next('ol_m4'); G.UI.banner('雲之橋打開了', '左上的金環通往奧林匹斯競技場'); }); }
  function athena() { const f = F();
    if (f.ol_temple && fieldN() >= 3 && !f.ol_arena) { report(); return; }
    if (f.ol_end) { G.DLG.start([雅('謝謝你，東方的劍士。奧林匹斯的大門，永遠為你開著。'), { choice: trips() }]); return; }
    if (f.ol_arena) { G.DLG.start([雅('競技場在雲之橋那邊。父親在等你。'), { choice: trips() }]); return; }
    G.DLG.start([雅(fieldN() ? '還剩 ' + (3 - fieldN()) + ' 處。要去哪裡？' : '三個地方，順序隨你們。要去哪裡？'), { choice: trips() }]); }

  /* 神殿裡的宙斯、雅典娜由 253 直接畫在原位：對話登場（59_stage）不要另外叫他們走出來 */
  const ds0 = G.DLG.start; G.DLG.start = function () { const r = ds0.apply(this, arguments); const ST = G.STAGE;
    if (SC.id === 'O04' && ST && ST.on) for (const o of ST.on.slice()) if (/^(宙斯|雅典娜)$/.test(o.name || '')) { ST.on = ST.on.filter(x => x !== o); const a = o.a; if (a) { if (a.anim || a.npc) G.NPC = G.NPC.filter(x => x !== a); else if (G.AMB) G.AMB.remove(a); } }
    return r; };
  G.OLS = { any, chk, stones, boulder, athena, temple, report };
})();
