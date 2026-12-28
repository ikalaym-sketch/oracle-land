/* ==========================================================================
 * 檔案    : js/288_gd_pair.js
 * 版本    : r3.861.0  (2026-12-29)　新鏡頭用到全部地圖（第 2～12 章、探索、任務、副本、外傳、守護之龍、終章；城鎮用等比例縮小）；橋的前排欄杆會遮住人、不能站在欄杆上；地面斜線不再有鋸齒、地圖兩端不再有對稱花紋；59 張地圖改名
 * 舊版    : r3.798.0  (2026-12-18)　終章劇情演出時，泉邊女神不算場景人物
 * 舊版    : r3.626  (2026-12-10)　魔獸化、外傳清怪NPC（阿斯蒙德／詩蔻蒂）、丘陵合戰希格倫主帥：頭目標準特效
 * 舊版    : r3.487.0  (2026-12-01)　奧丁只留王座、泉邊女神大小、調查點改名
 * 舊版    : r3.485.0  (2026-12-01)　伊莎貝拉與水手常駐港口、礁石任務改海岸、合戰時女神不出現、芙蕾雅名牌
 * 舊版    : r3.483.0  (2026-12-06)　新增：北歐主線結束後，阿斯蒙德（紅甲）、詩蔻蒂在外傳地圖清怪；世界樹泉邊兀兒德、薇兒丹蒂可對話
 * 說明    : 一、清怪的兩人（gd_end 之後）
 *             ・進入白鈴花田、河岸荒村、峽谷吊橋、峽谷山頂、幽暗密林、沿岸平原、海岸與崖時 30% 機率遇到（有任務步驟／頭目戰／合戰的圖不出現）。
 *             ・用 281 地圖友軍（不會倒下、低血量退回原位回血），戰力比照支援頭目（279）：每下＝主角面板攻擊 × 實際加成 r × 0.8；生命＝主角最大生命 × 3。
 *               阿斯蒙德＝n_gd_asmund_ein（紅甲），詩蔻蒂＝b_gd_norns 的 sku_*（突刺）。身高照待機人形高度（1.08／1.1 個主角）。
 *             ・走近（1.6 身高）自動對話：每張圖第一次＝該圖的對話（旗標 gdpair_圖），之後＝簡短招呼（同一次進圖只說一次）。
 *             ・他們在白鈴花田出現時，花原原本站著的兩人（232 gdasm）不顯示。
 *           二、世界樹丘陵泉邊（233 畫的兀兒德、薇兒丹蒂，gd_truth 之後）：各一個說話點，依進度（三扇門前／門關上後／北歐主線結束後）換台詞，每次一組輪流。
 *           三、場景自己畫的人物說話點，名牌依人物身高往上抬（lh）。
 * 依賴    : 281_mapally（MALLY.spawn 的 cl／fitH／atkFn／hp）、279_ally_power（ALLYPOW.r）、232_gd_after（SPOTS gdasm）、233_gd_scene、275_gd_fix（STAGEHERE）、52_hub（marks）
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC, H = G.H, F = () => G.SAVE.data.flags, HH = () => G.HERO_H;
  const say = (who, text) => ({ who, text });
  const MAPS = ['G09', 'G01', 'G02', 'G03', 'G04', 'G05', 'G07'], P = 0.3;
  const LINES = {
    G09: [say('阿斯蒙德', '花原這邊的狼皮，比上個月少多了。'), say('詩蔻蒂', '（收槍）我看得見牠們會從哪裡來。……這次不是偷看未來，是看草被踩過的痕跡。'), say('阿斯蒙德', '她學得很快。')],
    G01: [say('阿斯蒙德', '村子的人回來了幾戶。屍鬼還會從河裡爬上來，我們每隔幾天來一次。'), say('詩蔻蒂', '有個小孩給了我一顆柿子。……人間的東西，都好甜。')],
    G02: [say('阿斯蒙德', '橋修好了。守軍說我們兩個像門神。'), say('詩蔻蒂', '門神是什麼？……要一直站著不動嗎？我不要。')],
    G03: [say('阿斯蒙德', '山頂的風還是這麼大。……莉莉安以前很喜歡這裡。'), say('詩蔻蒂', '（看著他）她現在也看得到。在樹的那一頭。')],
    G04: [say('詩蔻蒂', '密林的精靈還在躲。不是怕我們，是怕自己以前做過的事。'), say('阿斯蒙德', '給他們時間吧。我們也被給過時間。')],
    G05: [say('阿斯蒙德', '路障那邊的士兵，請我們喝了酒。'), say('詩蔻蒂', '阿斯蒙德喝了三杯就睡著了。'), say('阿斯蒙德', '……是兩杯。')],
    G07: [say('詩蔻蒂', '海蛇的幼體一直往岸上爬。牠們的母親，還在海底等著。'), say('阿斯蒙德', '等就讓牠等。這片海岸，我們守著。')] };
  const HI = [[say('阿斯蒙德', '你也來清怪？一起吧。')], [say('詩蔻蒂', '……今天的你，看起來不錯。')], [say('阿斯蒙德', '這附近交給我們。你去忙你的。')], [say('詩蔻蒂', '奧丁說，人間的怪物清乾淨之前，不准我們回去喝酒。'), say('阿斯蒙德', '他沒說最後那句。')]];
  /* ---------- 一、清怪的兩人 ---------- */
  let cur = null;   // { map, a, s, talked }
  const busy = id => { const Q = G.QST; if (Q && Q.L.some(q => { const s = Q.cur(q.id); return s && s.map === id; })) return true; if (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) return true;
    if (G.KASSEN && typeof G.KASSEN.on === 'function' && G.KASSEN.on()) return true; return false; };
  const atk = () => { const S = G.RPG && G.RPG.S; return Math.max(10, ((S && S.atk) || 50) * ((G.ALLYPOW && G.ALLYPOW.r) || 2) * 0.8); };
  function spawn(id) { const M = G.MALLY; if (!M || here()) return; const d = SC.def, n = d.nodes || {}, c = n.center || d.start || [d.w / 2, d.h * 0.66], k = HH() * SC.depth(c[1]);
    const p = (x, y) => (SC.snap && SC.snap(x, y, 'walk', 200)) || [x, y], pa = p(c[0] - k * 0.6, c[1]), ps = p(c[0] + k * 0.6, c[1] + 8), hp = Math.round((H.hpMax || 300) * 3);
    if (G.BOSS && G.BOSS.load) Promise.resolve(G.BOSS.load('gd_norns')).catch(() => {});
    const a = M.spawn({ map: id, x: pa[0], y: pa[1], u: 'n_gd_asmund_ein', hp, atkFn: atk, ak: 1.2, leash: HH() * 12, name: '阿斯蒙德', fitH: 1.08, hfx: (s, e, k) => { const B = G.BOSS, P = ['#d84a3a', '#ffe0d0', '#2a0c08']; if (!B || !B.slashFx) return; B.slashFx(e.x - s.face * k * 0.2, e.y - k * 0.55, k * 1.2, s.face, P, Math.random() < 0.5 ? 'SL1' : 'SL2'); B.impactFx(e.x, e.y, 0.6, P); } });   /* r3.626.0：紅甲劍擊 */
    const s = M.spawn({ map: id, x: ps[0], y: ps[1], u: 'b_gd_norns', hp, atkFn: atk, ak: 1.1, leash: HH() * 12, name: '詩蔻蒂', fitH: 1.1, cl: { idle: 'sku_idle', walk: 'sku_walk', attack: 'sku_thrust', hurt: 'sku_hurt' }, hfx: (s, e, k) => { const B = G.BOSS, P = ['#9ac0e8', '#f4faff', '#121a28']; if (!B || !B.thrustFx) return; B.thrustFx(e.x - s.face * k * 0.7, e.y - k * 0.55, k * 1.3, s.face, P); B.inkFx('SL9', e.x, e.y - k * 0.55, k * 0.8, P, { life: 240 }); } });   /* r3.626.0：詩蔻蒂突刺 */
    cur = { map: id, a, s, talked: 0 }; }
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = en0.apply(this, arguments); cur = null;
    try { if (F().gd_end && MAPS.includes(id) && Math.random() < P) G.STORY.later(80, () => { if (SC.id !== id || busy(id)) return; spawn(id); }); } catch (x) {}
    return r; };
  const here = () => !!(cur && cur.map === SC.id && cur.a && cur.a.map === SC.id && G.MALLY && G.MALLY.list.includes(cur.a));
  setInterval(() => { try { if (!here() || cur.talked || G.mode !== 'play' || G.DLG.active() || SC.trans) return;
      const near = [cur.a, cur.s].some(u => u && Math.hypot(u.x - H.x, (u.y - H.y) * 1.4) < HH() * SC.depth(H.y) * 1.6); if (!near) return;
      cur.talked = 1; const fk = 'gdpair_' + SC.id, f = F(); let L;
      if (!f[fk] && LINES[SC.id]) { f[fk] = 1; G.SAVE.markDirty(); L = LINES[SC.id]; } else L = HI[Math.floor(Math.random() * HI.length)];
      for (const u of [cur.a, cur.s]) if (u) u.face = H.x < u.x ? -1 : 1;
      G.DLG.start(L.slice()); } catch (x) {} }, 200);
  /* 對話時舞台不要另外生這兩人；花原原本站著的兩人在他們出現時不顯示 */
  (function hs() { if (!G.STAGEHERE) return setTimeout(hs, 200); const s0 = G.STAGEHERE; G.STAGEHERE = () => { const L = s0(); if (here()) L.push('阿斯蒙德', '詩蔻蒂'); if (SC.id === 'G12' && F().gd_truth && !(G.SZSTORY && G.SZSTORY.scene && G.SZSTORY.scene())) L.push('兀兒德', '薇兒丹蒂'); return L; }; })();
  setInterval(() => { try { if (SC.id !== 'G09' || !here() || !G.HUB || !G.HUB.marks) return; for (const m of G.HUB.marks) if (m.id === 'gdasm') m.x = -9999; } catch (x) {} }, 300);
  /* ---------- 二、世界樹泉邊的兩位女神 ---------- */
  const st = () => { const f = F(); return f.gd_end ? 2 : f.gd_beasts ? 1 : 0; };
  const NL = {
    urd: [[[say('兀兒德', '樹根底下的三扇門，是我們當年親手織進命運的封印。')], [say('兀兒德', '芬里爾、耶夢加得、赫爾……牠們不是生來就是怪物。是被眾神害怕成怪物的。')], [say('兀兒德', '過去改不了。可是過去會告訴你，門後面等著的是什麼。')]],
      [[say('兀兒德', '三扇門都關上了。……這一次，是你們關的，不是眾神。')], [say('兀兒德', '洛基的那條線，我到現在還抓不住。他一直都是這樣。')], [say('兀兒德', '我會記著今天。過去，就是用來記著這種日子的。')]],
      [[say('兀兒德', '詩蔻蒂說，她不看你的未來了。……那孩子，第一次學會等待。')], [say('兀兒德', '你們來過這裡的事，我會一直記著。')], [say('兀兒德', '阿斯蒙德那孩子，終於肯好好睡覺了。'), say('薇兒丹蒂', '睡在人間的草地上。'), say('兀兒德', '……也好。')], [say('兀兒德', '謝謝你，人類的武士。'), say('薇兒丹蒂', '下次來，帶點人間的點心。')]]],
    ver: [[[say('薇兒丹蒂', '我看得見「現在」。你此刻站在這裡，心跳得很穩。')], [say('薇兒丹蒂', '詩蔻蒂醒了，未來開始動了。……我們姊妹也一樣，要開始做事了。')], [say('薇兒丹蒂', '去吧。門開著的時間，就是現在。')]],
      [[say('薇兒丹蒂', '樹在抖。不是害怕，是在等。')], [say('薇兒丹蒂', '奧丁在大廳等你。……他不太會說謝謝，你別介意。')], [say('薇兒丹蒂', '現在的你，比第一次來的時候站得更穩了。')]],
      [[say('薇兒丹蒂', '阿斯蒙德和詩蔻蒂在人間清怪。偶爾也該回來喝口泉水。')], [say('薇兒丹蒂', '「現在」很安靜。……我很喜歡這種安靜。')], [say('薇兒丹蒂', '人間的點心，詩蔻蒂說叫「糰子」。'), say('兀兒德', '妳又在跟她要東西了。')]]] };
  const ix = { urd: 0, ver: 0 }, talk = id => () => { const L = NL[id][st()]; G.DLG.start(L[(ix[id]++) % L.length].slice()); };
  const NS = [['gdurd', 320, 600, '兀兒德', 'urd'], ['gdver', 396, 614, '薇兒丹蒂', 'ver']];
  setInterval(() => { try { const HB = G.HUB; if (!HB || !HB.marks || SC.id !== 'G12' || SC.trans) return; const W = G.RGWAR && G.RGWAR.W && G.RGWAR.W(), ok = !!F().gd_truth && !(W && !W.done);
      for (const [id, x, y, label, k] of NS) { const has = HB.marks.some(m => m.id === id); if (!ok) { if (has) HB.marks = HB.marks.filter(m => m.id !== id); continue; } if (has) continue;
        HB.marks.push({ id, x, y, label, kind: 'talk', main: false, lh: 1.45, run: talk(k) }); } } catch (x) {} }, 1000);
  /* ---------- 三、場景自己畫的人物：名牌抬到頭上 ---------- */
  const LH = { gdasm: 1.5, gdodin: 1.6, gdshop: 1.95 };   /* r3.485.0：芙蕾雅商店名牌原本卡在胸口 */
  setInterval(() => { try { for (const m of (G.HUB && G.HUB.marks) || []) if (LH[m.id] && m.lh !== LH[m.id]) m.lh = LH[m.id]; } catch (x) {} }, 500);
  /* ---------- 四、r3.487.0：奧丁大廳只留王座上的奧丁 ----------
   *  任務（諸神黃昏等）會依「奧丁」這個名字生一個站著的奧丁 → 不畫（記號、說話照常）；有任務記號時，場景的「奧丁」名牌先收起來（不會兩個名牌） */
  (function hd() { if (!G.drawNpc) return setTimeout(hd, 80); const dn0 = G.drawNpc; G.drawNpc = function (n) { if (n && n.u === 'n_gd_odin' && SC.id === 'G11' && !(G.BOSS && G.BOSS.enc)) return; return dn0.apply(this, arguments); }; })();
  setInterval(() => { try { if (SC.id !== 'G11' || !G.HUB || !G.HUB.marks) return; const m = G.HUB.marks.find(q => q.id === 'gdodin'); if (!m) return;
      const qm = ((G.QST && G.QST.marks) || []).some(q => !q.dead && q.x > -999 && q.label === '奧丁') || G.HUB.marks.some(q => q !== m && q.label === '奧丁' && q.x > -999 && /:s$/.test(q.id || ''));
      if (qm && m.x > -999) { m._ox = m.x; m.x = -9999; } else if (!qm && m.x <= -999 && m._ox) { m.x = m._ox; m._ox = 0; } } catch (x) {} }, 300);
  G.GDPAIR = { here, spawn, get cur() { return cur; } };
})();
