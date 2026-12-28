/* ==========================================================================
 * 神諭之地 重製版 — 54_story_a.js
 * Version : r3.861.0  (2026-12-29)　新鏡頭用到全部地圖（第 2～12 章、探索、任務、副本、外傳、守護之龍、終章；城鎮用等比例縮小）；橋的前排欄杆會遮住人、不能站在欄杆上；地面斜線不再有鋸齒、地圖兩端不再有對稱花紋；59 張地圖改名
 * 舊版    : r3.860.0  (2026-12-29)　第 1 章新鏡頭（遠近自然縮放，走路、劇情、頭目戰同一套）；78 張地圖改好懂的名字，台詞、任務、天下爭霸據點一起改；章末由小雪帶你一起回神社、直接接後山封印檢查；披肩、古錢當場說
 * 舊版    : r3.854.0  (2026-12-27)　物件不再補成人（渡口的船頭、漁網、攤子）；船頭的紙人移到岸邊、追的時候有標記和箭頭；八岐大蛇秒殺打不死；巡山排到回禮之後、鎌鼬長兄會幫忙打；拿掉城北多餘的告示
 * 舊版    : r3.849.0  (2026-12-26)　第 6 批任務改版：第 1、4、5、6 章的玩法與台詞；獸徑與工具箱改由白丸說話；小太圖片修正；白天下雨看得清楚
 * 舊版    : r3.848.0  (2026-12-26)　身法改 8 系 27 招、身法天賦 7 項重做、劍聖判定補上；第一章加 5 種小型怪與等級調整；33 段任務開場；修幻步三閃飛到地圖邊、招式衝出邊界、合戰大將不下令
 * 舊版    : r3.847.0  (2026-12-26)　第 5 批任務改版：第 3、7、10、11、12 章的玩法與台詞；演出撞圖改排隊；城中一日不會卡住；水妖會搶竹筒
 * 變更    : r3.11.0 新增。第一～四章：主線任務鏈（封印門條件）、抉擇與後果、支線、頭目委託、回訪。
 *           第一章主線沿用 06_story_ch1 的劇本；這裡補支線、委託與後日談。
 * 依賴    : 53_quest（G.QST）、52_hub。
 * ========================================================================== */
'use strict';
(function () {
  const Q = G.QST, say = Q.say, act = Q.act, F = () => G.SAVE.data.flags, C = k => Q.choice(k);
  const T = (who, ...ls) => ls.map(l => say(who, l));
  const 蒼 = (...l) => T('蒼真', ...l), 雪 = (...l) => T('小雪', ...l), 丸 = (...l) => T('白丸', ...l);

  /* r3.843.0：任務現場（356 G.QSTAGE.scene）、台詞過濾（Q.Lx）、那位夥伴同行才說的話（ifp） */
  const nar = t => say('', t), ifp = Q.ifp, Lx = Q.Lx, OBJ = n => 'a/p/objs/obj_' + n + '.webp', SCENE = (q, done, run, o) => G.QSTAGE ? G.QSTAGE.scene(Object.assign({ q, done }, o || {}), run) : done();
  const HHY = y => G.HERO_H * G.SC.depth(y);
  const DECO = d => { const go = () => (G.QSTAGE && G.QSTAGE.DECO ? G.QSTAGE.DECO.push(d) : setTimeout(go, 60)); go(); };   /* 做完以後留在地圖上的東西 */

  /* r3.849.0：跨圖同行的人（356 mate）、任務走到第幾步、任務裡的選擇 */
  const MATE = o => { const m = { h: { q: [], get n() { return m.r && m.r.h.n; }, set n(v) { } }, get hold() { return m.r ? m.r.hold : 0; }, set hold(v) { if (m.r) m.r.hold = v; } }, go = () => { if (!(G.QSTAGE && G.QSTAGE.mate)) return setTimeout(go, 60); m.r = G.QSTAGE.mate(o); }; go(); return m; };
  const STP = id => { const s = G.SAVE.data && G.SAVE.data.qs && G.SAVE.data.qs[id]; return s && !s.done ? s.s : -1; };

  /* ======================= 第一章 ======================= */
  /* 第一章小雪留在神社，不跟著走：外面的話由白丸說（白丸在休息就由蒼真自己說） */
  const 丸真 = (w, s) => (G.PARTY && G.PARTY.slots && G.PARTY.slots().includes('shiro') ? say('shiro', w) : say('soma', s));
  /* ---------- r3.843.0　採藥的獸徑：分辨腳印 → 找到赤鬼過夜的地方 → 陪阿絹綁布條（原本是「打倒 8 隻」） ---------- */
  const TRAIL = 'E01_1', TIES = [[430, 560], [860, 540], [1290, 560]];
  Q.add({ id: 'c1_s2_a', ch: 1, self: 1, title: '採藥的獸徑', desc: '採藥要走的獸徑，夜裡有東西在走動。', reward: { exp: 200, gold: 150 }, mig: { v: 1, m: [0, 2] },
    giver: { map: 'W_R01_01', at: 'center', dx: 220, u: 'n_p_kinu', name: '阿絹', pid: 'okinu', need: () => !F().s2a_1, lines: [say('okinu', '聚落採藥都走杉林裡那條獸徑，現在沒有人敢去了。'), say('okinu', '夜裡有東西在林子裡走動。我不知道是野獸，還是鬼。'), ...蒼('我去看腳印。是鬼的話，我把牠們趕走。')] },
    steps: [{ t: 'fn', _si: 'n0', map: TRAIL, text: '看獸徑上的腳印，找出赤鬼往哪裡去', run: (q, done) => SCENE(q, done, S => { let n = 0;
        const seen = id => () => { S.rm(id); if (++n >= 3) S.later(10, pick); };
        const pick = () => S.ask([丸真('三種腳印，往三個方向。……你說，跟哪一個？', '（三種腳印，往三個方向。該跟哪一個？）')], [
          ['兩個半圓的腳印', [丸真('那是鹿。跟過去只會看到屁股。鬼的腳印，是三根腳趾那種。', '……不對，這是鹿。鬼的腳印，是三根腳趾那種。')], false],
          ['前面有爪子的腳印', Lx(丸真('熊。味道都淡了，早就走遠了。鬼的腳印，是三根腳趾那種。', '……不對，這是熊。鬼的腳印，是三根腳趾那種。')), false],
          ['三根腳趾的腳印', 蒼('就是這個。跟上去。'), true]], () => S.end());
        S.pt('a', 470, 590, '地上的腳印', () => S.say([nar('（腳印小小的，兩個半圓並在一起。）'), 丸真('鹿。……牠怕得很，一路沒停。', '是鹿。牠也怕，跑得很急。')], seen('a')), { obj: 'img:obj_prints_deer', free: 1 });
        S.pt('b', 860, 700, '樹下的腳印', () => S.say([nar('（腳印又寬又深，前面有爪子。旁邊的樹皮被抓掉一大片。）'), say('soma', '……熊。早就走遠了。')], seen('b')), { obj: 'img:obj_prints_beast', free: 1 });
        S.pt('c', 1230, 600, '很大的腳印', () => S.say([nar('（腳印比人大一倍，只有三根腳趾，陷得很深。）'), say('soma', '赤鬼。往林子裡面去了。')], seen('c')), { obj: 'img:obj_prints_oni_big', free: 1 }); }) },
      { t: 'fn', _si: 0, map: TRAIL, text: '趕走過夜的赤鬼', run: (q, done) => SCENE(q, done, S => { S.prop(OBJ('oni_nest'), 1330, 640);
        S.say([nar('（大樹底下有一堆還沒冷的灰，旁邊丟著啃過的骨頭。幾隻赤鬼站了起來。）')], () => S.fight('趕走過夜的赤鬼', [{ t: ['akaoni'], n: 3 }, { t: ['akaoni', 'onichochin'], n: 4 }], () => S.end())); }) },
      { t: 'talk', _si: 1, map: 'W_R01_01', at: 'center', dx: 220, u: 'n_p_kinu', name: '阿絹', pid: 'okinu', text: '告訴阿絹獸徑可以走了', lines: [say('okinu', '真的走得過去了？……陪我走一趟好不好？我帶了布條。')] },
      { t: 'fn', _si: 'n1', map: TRAIL, text: '陪阿絹在獸徑上綁布條', run: (q, done) => SCENE(q, done, S => { const h = S.who('n_p_kinu', '阿絹', 260, 600, { pid: 'okinu' }), L = ['這裡綁一條，霧大的時候才看得到路。', '這棵樹下有當歸。……你別踩。', '最後一條。以後大家照著布條走就好。']; S.follow(h, true); let i = 0;
        const next = () => { if (i >= 3) return S.say([say('okinu', '我奶奶也是這樣，一條一條綁過來的。')], () => S.end()); const [x, y] = TIES[i];
          S.pt('t', x, y + 26, '綁布條', () => { S.rm('t'); S.follow(h, false); S.walk(h, x - 34, y + 8, () => { S.prop(OBJ('trail_marker'), x, y); S.smoke(x, y, 0.6); S.say([say('okinu', L[i])], () => { i++; S.follow(h, true); next(); }); }, 1.6); }, { obj: null, free: 1 }); };
        next(); }) }] });
  DECO({ map: TRAIL, when: () => Q.isDone('c1_s2_a'), props: TIES.map(([x, y]) => [OBJ('trail_marker'), x, y]), who: [['n_p_kinu', '阿絹', 720, 560, ['照著布條走，就不會迷路。', '今天採到好多當歸。……謝謝你那天陪我走。'], { pid: 'okinu' }]] });

  /* ---------- r3.843.0　多吉的工具箱：搬到水車工坊；三件工具三種拿法 → 照順序修 → 水車真的轉 ---------- */
  const MILL = 'W_R01_02';
  Q.add({ id: 'c1_s2_b', ch: 1, self: 1, title: '多吉的工具箱', desc: '木匠多吉修水車修到一半，被赤鬼嚇跑了。', reward: { exp: 176, gold: 128 }, mig: { v: 1, m: [0, 2] },
    giver: { map: MILL, at: [1290, 470], u: 'n_t_human_carrier', name: '木匠多吉', lines: [say('木匠多吉', '我來修水車，才拆開軸，幾隻赤鬼就衝過來了。'), say('木匠多吉', '我丟下工具箱就跑。……那是我爹傳下來的，磨了三十年。'), say('木匠多吉', '鑿子、墨斗，還有箱子，都散在這附近。能幫我找回來嗎？')] },
    steps: [{ t: 'fn', _si: 0, map: MILL, text: '找回鑿子和墨斗', run: (q, done) => SCENE(q, done, S => { S.who('n_t_human_carrier', '木匠多吉', 1290, 470, { face: -1 }); let got = 0, hit = 3; const one = () => { if (++got >= 2) S.later(20, () => S.end()); };
        S.pt('f', 820, 452, '倒下的籬笆', () => { if (hit === 3) { hit = 2; return S.say(Lx(nar('（鑿子卡在兩根竹子中間，拔不出來。）'), 蒼('先把籬笆劈開。'), ifp('shiro', '……輕一點。那把鑿子比你的刀還老。')), () => S.cut(820, 452, 0.3)); }
          S.cut(820, 452, 0.3); if (--hit > 0) return; S.rm('f'); S.smoke(820, 452, 1.4); S.later(16, () => S.say([nar('（籬笆散開，鑿子掉了下來。）')], one)); }, { obj: 'img:obj_fence_chisel', free: 1 });
        /* 墨斗在水道上漂：沖到水車底下就從上游再漂一次 */
        const X0 = 1152, X1 = 1288, ink = S.prop(OBJ('ink_tool'), X0, 402); let said = 0, took = 0;
        const m = S.pt('k', X0, 418, '墨斗', () => { took = 1; S.rm('k'); S.drop(ink); S.say([nar('（蒼真伸手一撈，把濕淋淋的墨斗抓了起來。）')], one); }, { obj: null, free: 1 });
        S.every(() => { if (took) return; ink.x += 0.3; ink.bob = Math.sin(S.t * 0.12) * 2; if (ink.x > X1) { ink.x = X0; S.smoke(X1, 404, 0.5); } m.x = ink.x; if (!said && S.near(ink.x, 420, 3.2)) { said = 1; S.say([nar('（墨斗漂在水道上，一直往下流。）'), 丸真('……它比你快。到前面去等。', '……繞到前面攔住它。')]); } }); }) },
      { t: 'fn', _si: 'n0', map: MILL, text: '追上拖走箱子的小鬼', run: (q, done) => G.QSTAGE.chase({ map: MILL, from: [1080, 640], exit: 'west_arrival', runners: { foes: ['akaoni'], n: 1, k: 0.62, n1: '小鬼' }, runSpd: 1.15, carry: [OBJ('mine_crates'), 0.5, 0.55], title: '追上小鬼', sub: '牠拖著空箱子跑了', barLabel: '搶回箱子', gotText: '搶回來了', doneTitle: '箱子搶回來了', escTitle: '跑掉了！',
        intro: [nar('（竹林口，一隻小鬼拖著空箱子，看到人就跑。）'), ...蒼('那不是玩具。放下！')] }, done) },
      { t: 'talk', _si: 1, map: MILL, at: [1290, 470], u: 'n_t_human_carrier', name: '木匠多吉', text: '把工具交給多吉，一起修水車',
        play: (q, nx) => SCENE(q, nx, S => { S.say([say('木匠多吉', '都在、都在！……你站那邊，替我照順序遞。')], () => {
          const Z9 = say('木匠多吉', '線還沒畫，鑿下去就歪了。再來。'), Z8 = say('木匠多吉', '還沒開槽，敲不進去的。再來。');
          S.ask([say('木匠多吉', '先墨斗畫線，再鑿子開槽，最後用槌子敲進去。先哪一樣？')], [['槌子', [Z9], false], ['墨斗', [nar('（一條黑線，筆直地彈在木軸上。）')], 1], ['鑿子', [Z9], false]], () =>
            S.ask([say('木匠多吉', '好，再來呢？')], [['鑿子', [nar('（木屑一片一片掉下來，槽開好了。）')], 1], ['槌子', [Z8], false]], () =>
              S.say([nar('（咚、咚、咚。最後一下，木軸卡進了槽裡。）')], () => { F().c1wheel = 1; G.SAVE.markDirty(); if (G.QSTAGE.decoRe) G.QSTAGE.decoRe(MILL); S.cam(1360, 420); S.later(90, () => { S.cam(); S.say([nar('（水車晃了兩下，慢慢轉了起來。水嘩啦嘩啦流進田裡。）'), say('木匠多吉', '……就是這個聲音。停了三天，我都睡不著。'), say('木匠多吉', '我住兩岸城的河岸町。哪天門壞了，來找我。')], () => S.end()); }); }))); }); }, { quiet: false }) }],
    after2: { map: 'T_kawagishi', at: [338, 690], u: 'n_t_human_townswoman', name: '多吉的妻子', lines: [say('多吉的妻子', '你就是替他找回鑿子的人？他回來以後，一個人笑了一整晚。'), say('多吉的妻子', '進來坐。今晚煮了他最愛的芋頭湯，多煮了一碗。')] } });
  DECO({ map: MILL, when: () => !!F().c1wheel || Q.isDone('c1_s2_b'), props: [[OBJ('wheel_rotor'), 1401, 405, { aw: 122, base: 0.975, rot: 0 }], [OBJ('wheel_front'), 1413.9, 406, { aw: 70.75, base: 0.881 }]], tick: L => { L[0].rot -= 0.012; } });
  /* r3.849.0：五捆竹子裡有兩捆是濕的，看過再決定要不要帶；帶到濕的，灶裡會冒煙 */
  Q.add({ id: 'c1_s_porridge', ch: 1, title: '阿松的粥', desc: '替阿松撿回灶邊用的柴火。', reward: { gold: 60, exp: 40 },
    giver: { map: 'W_R01_01', at: 'home_stand', dx: 40, u: 'n_p_kinu', name: '阿絹', pid: 'okinu', need: () => F().matsu, lines: [
      say('okinu', '阿松姐一直守著灶，柴都燒完了。小太回來的時候，總要有一碗熱粥吧？'), say('okinu', '竹林那邊有倒下的枯竹，能幫我撿三捆嗎？')] },
    need: () => F().matsu,
    steps: [{ t: 'fn', map: 'W_R01_03', text: '撿三捆乾的枯竹', lines: [], run: (q, done) => SCENE(q, done, S => { let n = 0, wet = 0;
        const L = [['a', 398, 634, '路邊的枯竹', 'firewood_dry', 0, '（敲一敲，聲音很脆。）', 0.62], ['b', 1452, 588, '倒竹底下的枯竹', 'firewood_dry', 0, '（壓在最底下，一滴雨都沒淋到。）', 0.62], ['c', 505, 545, '石階旁的枯竹', 'firewood_dry_wet', 0, '（外面摸起來濕濕的。掰開一段，裡面是白的，很乾。）', 0.62],
          ['d', 1300, 634, '水邊的枯竹', 'firewood_dry', 1, '（最粗，看起來最好。拿起來特別重。）', 0.82], ['e', 208, 556, '樹根旁的枯竹', 'firewood_dry', 1, '（表面很乾。掰開一段，裡面是黑的，滴出水來。）', 0.62]];
        S.prop(OBJ('dry_bamboo'), 1482, 578); const note = () => { S.z.note = '枯竹　' + n + '／3'; };
        const put = ([id, x, y, nm, im, w, t, wk]) => { const p = S.prop(OBJ(im), x, y, { wk }); S.pt(id, x, y, nm, () => S.ask([nar(t)], [['帶走', [], 1], ['放回去', [], 0]], v => { if (!v) return; S.rm(id); S.drop(p); n++; wet += w; note(); if (n >= 3) { Q.setChoice('c1_por', wet ? 'wet' : 'dry'); S.later(20, () => S.end()); } }), { obj: null, free: 1 }); };
        S.say(Q.sl(q, 0), () => { note(); L.forEach(put); }); }) },
      { t: 'talk', map: 'W_R01_01', at: 'home_stand', dx: 40, u: 'n_p_kinu', name: '阿絹', pid: 'okinu', text: '把柴火交給阿絹', lines: [say('okinu', '這麼多！謝謝你。'), say('okinu', '阿松姐嘴上不說，可她每煮一次粥，就往門口看一次。'), ...蒼('……我會把他帶回來的。')],
        play: (q, nx) => { if (C('c1_por') === 'wet' && G.QSTAGE) { const f = (i, x, y, k) => G.STORY.later(i, () => G.QSTAGE.play('x2_core', 'fx_smoke', { x, y, size: HHY(630) * k, by: 'w', tpf: 5, a: 0.9 })); for (let i = 0; i < 14; i++) f(i * 7, 306 + (i % 3) * 10, 590 - (i % 5) * 16, 0.9 + (i % 4) * 0.25); }
          G.DLG.start(Lx(Q.sl(q, 1))(), nx); } }] });
  Q.add({ id: 'c1_s_ore', ch: 1, title: '鐵心的磨刀石', desc: '鐵心想要古道邊的青石來磨刀。', reward: { gold: 40, exp: 40, item: [1, 1] },
    giver: { map: 'W_R01_01', at: 'mill_stand', dx: -50, u: 'n_sakubei', name: '朔兵衛', pid: 'sakubei', need: () => F().smith, lines: [
      say('sakubei', '鐵心那傢伙說，給你那把刀還不夠利。'), say('sakubei', '竹林舊社後面的青石最細。拿兩塊來，他會替你再磨一次。')] },
    need: () => F().smith,
    steps: [{ t: 'gather', map: 'W_R01_04', text: '找青石', spots: [{ at: 'old_path_stop', label: '青石' }, { at: 'lookout_stop', dx: -40, label: '青石' }] },
      { t: 'talk', map: 'W_R01_01', at: 'mill_stand', dx: -50, u: 'n_sakubei', name: '朔兵衛', pid: 'sakubei', text: '把青石交給朔兵衛', lines: [say('sakubei', '好石頭。'), say('sakubei', '鐵心說：「刀磨得再利，也比不上回頭看一眼的工夫。」……他就愛說這種話。')] },
      { t: 'fn', _si: 'n0', map: 'W_R01_01', at: 'mill_stand', text: '把青石拿給鐵心', run: (q, done) => SCENE(q, done, S => { const o = G.NPC.find(n => n && n.name === '鐵心' && n.x > -900), x = o ? o.x : 1120, y = o ? o.y : 632, K = S.who('n_smith', '鐵心', x, y, { pid: 'smith' }); let st = null; S.here('鐵心');
        S.pt('k', x, y, '鐵心', () => { S.rm('k'); S.face(K, G.H.x < x ? -1 : 1); const d = G.H.x < x ? -1 : 1; st = S.prop(OBJ('old_river_stone'), x + d * HHY(y) * 0.36, y + 6, { wk: 0.3, a: 0 }); S.say([nar('（鐵心接過青石，沾了水，在膝上放平。）'), say('smith', '刀給我。')], () => { S.do(K, 'forge_stroke'); let i = 0;
            const f = S.every(() => { i++; if (i === 34) S.do(K, 'forge_stroke'); if (i % 34 === 16) { S.fx('fx_foeorb', 'tal_hit', { x: x + d * HHY(y) * 0.34, y: y - HHY(y) * 0.42, size: HHY(y) * 0.34, tpf: 2, add: 1, tint: '255,214,150' }); G.AU && G.AU.sfx && G.AU.sfx('hit'); } if (i < 78) return; S.off(f);
              S.say([nar('（一下，一下。磨刀的聲音很穩。）'), say('smith', '刃口沒什麼缺。你不常砍硬的東西。'), ...蒼('能不拔就不拔。')], () => { S.do(K, 'tool_handover'); S.later(30, () =>
                S.say([nar('（他把刀翻過來擦乾，拇指停在刀鍔上。）'), say('smith', '……這圈紋。'), ...蒼('怎麼了？'), say('smith', '好像在哪裡看過。讓我想想。'), say('smith', '刀好了。路上別只盯著刀，看好你身後的人。')], () => S.end())); }); }); }); }, { obj: null, free: 1, kind: 'talk' }); }, { quiet: false }) }] });
  Q.add({ id: 'c1_s_weasel', ch: 1, title: '受傷的鼬', desc: '杉影古道的草叢裡，有一隻受傷的小鼬。', reward: { exp: 60 },
    giver: { map: 'W_R01_03', at: 'offering_terrace', dx: -80, u: null, name: '草叢', need: () => F().shiro, lines: [
      ...丸('……等等。這裡有血的味道，很小、很輕。'), say('soma', '（草叢裡縮著一隻後腳受傷的小鼬，正對你齜牙。）'), ...雪('牠在發抖……蒼真，你身上還有阿松給的飯糰嗎？')] },
    need: () => F().shiro,
    steps: [{ t: 'choice', map: 'W_R01_03', at: 'offering_terrace', dx: -80, name: '小鼬', key: 'c1_weasel', text: '要怎麼對待小鼬？', lines: [say('soma', '（小鼬盯著你手上的飯糰。）')],
      opts: [{ label: '把飯糰分給牠', v: 'feed', lines: [say('soma', '（小鼬小心地叼走飯糰，一瘸一拐地鑽進竹林。）'), ...丸('牠往風口的方向去了。……那裡是鼬的巢。')] },
        { label: '不理牠，趕路要緊', v: 'leave', lines: [...丸('……也是。找人要緊。')] }] }],
    done() {} });
  /* r3.849.0：三樣藥在三個地方，拿回來的方法都不一樣 */
  Q.add({ id: 'c1_s_herbbox', ch: 1, title: '蓬庵的藥箱', desc: '城裡的醫師蓬庵，藥箱被風吹散了。', reward: { gold: 80, exp: 50, mat: { herb: 3 } },
    giver: { map: 'hub_city', at: 'center', dx: -220, dy: 30, u: 'n_hoan', name: '蓬庵', pid: 'hoan', lines: [
      say('hoan', '哎呀呀……一陣怪風，把我的藥材吹得滿街都是。'), say('hoan', '退熱草、止血藤、還有一包安神香。年輕人，幫老夫找回來好嗎？')] },
    steps: [{ t: 'fn', map: 'hub_city', at: 'center', text: '找回三樣藥材', lines: [], run: (q, done) => SCENE(q, done, S => { let n = 0; const k = HHY(620), note = () => { S.z.note = '藥材　' + n + '／3'; }, one = () => { n++; note(); if (n >= 3) S.later(30, () => S.end()); };
        /* 退熱草：壓在車輪底下 */
        const ax = 330, ay = 640, T1 = S.who('n_handcart_porter', '拉車的太助', ax, ay, { face: 1 }), hf = S.prop(OBJ('herb_fever'), ax - k * 0.4, ay + 4, { wk: 0.5 });
        S.pt('a', ax + k * 0.3, ay, '拉車的太助', () => { S.rm('a'); S.ask([say('拉車的太助', '別拉！一拉就斷了！')], [['一起推車', [], 'push'], ['直接抽出來', [], 'pull']], v => { Q.setChoice('c1_herb', v);
            if (v === 'push') { S.do(T1, 'heave'); let i = 0; const f = S.every(() => { i++; if (T1.n && i < 50) T1.n.x += 0.36; if (i < 60) return; S.off(f); S.stop(T1); S.say([nar('（兩個人一起推。車輪離開半步，草還是完整的。）'), say('拉車的太助', '你力氣不小嘛。要不要來拉車？')], () => { S.drop(hf); one(); }); }); }
            else S.say([nar('（草斷了一半。）'), say('拉車的太助', '……我說了吧。')], () => { S.drop(hf); one(); }); }); }, { obj: null, kind: 'talk' });
        /* 止血藤：在兩個小孩手上 */
        const bx = 812, by = 800, B1 = S.who('n_renta', '小孩', bx - k * 0.62, by, { face: 1 }), B2 = S.who('n_naoki_jp', '', bx + k * 0.62, by, { face: -1 }); let vine = S.prop(OBJ('herb_vine'), bx, by - k * 0.3, { wk: 0.5 }), tug = 1, tx = 0;
        S.every(() => { if (!tug) return; tx = Math.sin(S.t * 0.07) * 7 + Math.sin(S.t * 0.31) * 2; if (vine) vine.x = bx + tx; if (B1.n) B1.n.x = bx - k * 0.62 + tx; if (B2.n) B2.n.x = bx + k * 0.62 + tx; });
        S.pt('b', bx, by + 26, '兩個小孩', () => { S.rm('b'); S.ask([nar('（兩個小孩正拿著止血藤拔河。）'), say('小孩', '這是我們撿到的！'), ...蒼('那是藥。有人流血的時候要用的。'), say('小孩', '……那我們拔什麼？')], [['把綁行李的繩子給他們', [], 1], ['陪他們拔一次', [], 2]], v => {
            if (v === 1) { S.drop(vine); vine = S.prop(OBJ('rope_pile'), bx, by - k * 0.3, { wk: 0.55 }); S.say([nar('（兩個人馬上換了一條，又拔了起來。）'), say('小孩', '這條比較粗！')], one); return; }
            tug = 0; if (B1.n) B1.n.x = bx + k * 0.95; if (B1.n) B1.n.face = -1; if (B2.n) B2.n.x = bx + k * 0.6; G.H.x = bx - k * 0.7; G.H.y = by; G.H.face = 1; let i = 0; const f = S.every(() => { i++; const d = i < 60 ? Math.sin(i * 0.2) * 5 : (i - 60) * 0.7; if (vine) vine.x = bx + d; G.H.x = bx - k * 0.7 + d; if (B1.n) B1.n.x = bx + k * 0.95 + d; if (B2.n) B2.n.x = bx + k * 0.6 + d; if (i < 92) return; S.off(f);
              S.say([nar('（一個人對兩個人。你讓他們贏了。）'), say('小孩', '贏了！……給你。輸的人也有獎品。')], () => { S.drop(vine); vine = null; one(); }); }); }); }, { obj: null, kind: 'talk' });
        /* 安神香：漂在水邊，貓也想要 */
        const bxs = S.prop(OBJ('incense_box'), 1346, 790, { wk: 0.5 }), cat = S.pet('n_a_cat', 1408, 776, 0.56, { act: 'chase', spdK: 0.35, face: -1 }); S.every(() => { bxs.bob = Math.sin(S.t * 0.05) * 3; bxs.x = 1346 + Math.sin(S.t * 0.021) * 5; });
        S.pt('c', 1406, 790, '漂在水上的香盒', () => { S.rm('c'); S.say([nar('（香盒漂在水上，離岸邊有一點遠。一隻貓伸長了手，想把它撈過來。）')], () => { S.cut(1356, 790, 0.2); S.drop(bxs); cat.act = 'idle'; cat.spdK = 1; cat.face = G.H.x < cat.x ? -1 : 1; S.later(20, () => S.say([nar('（你用刀鞘輕輕一勾，把盒子帶了回來。）'), nar('（貓瞪著你。）'), ...蒼('……抱歉。這個不能吃。')], one)); }); }, { obj: null, free: 1 });
        S.say(Q.sl(q, 0), note); }, { quiet: false }) },
      { t: 'talk', map: 'hub_city', at: 'center', dx: -220, dy: 30, u: 'n_hoan', name: '蓬庵', pid: 'hoan', text: '把藥材還給蓬庵', lines: [say('hoan', '一樣不少！'), say('hoan', '那陣風……說來奇怪，像是從山裡一路吹進城的。風裡有哭聲。'), ...雪('……鎌鼬。'), say('hoan', '以後受傷了就來找老夫。神社的人，算你便宜。')] }] });
  Q.add({ id: 'c1_s_lost', ch: 1, title: '迷路的柚吉', desc: '城裡的小孩柚吉，追著螢火蟲跑出城了。', reward: { gold: 50, exp: 60 }, mig: { v: 1, m: [0, 2] },
    giver: { map: 'hub_city', at: 'west_arrival', dx: 160, u: 'n_umeno', name: '梅乃婆婆', pid: 'umeno', need: () => F().matsu, lines: [
      say('umeno', '柚吉那孩子，說要去山裡看螢火蟲，到現在還沒回來……'), say('umeno', '他說要去城外溪邊的芒草原，那裡的螢火蟲最多。神社的大人，拜託了。')] },
    steps: [{ t: 'talk', map: 'Q_night_susuki', at: 'center', u: 'n_yuzukichi', name: '柚吉', pid: 'yuzukichi', text: '到月夜芒草溪找柚吉', lines: [say('yuzukichi', '哇！嚇我一跳……'), say('yuzukichi', '我看到好多螢火蟲往竹林飛，可是竹林好黑，我不敢進去。'), ...蒼('天快黑了，跟我回城。'), say('yuzukichi', '……那你下次帶我去看，好不好？')] },
      /* r3.849.0：走回去的路上，螢火蟲飛起來三次 */
      { t: 'fn', _si: 'n0', map: 'Q_night_susuki', at: 'west_arrival', text: '帶柚吉往西走回去', run: (q, done) => SCENE(q, done, S => { let st = 0, far = 0; const Y = YUZU, V = [], k = HHY(660); const KF = G.KF, TG = KF.mkT({ hot: '250,255,225', lite: '215,255,140', mid: '130,240,90', deep: '60,170,60', fog: '120,200,120' }), TR = KF.PAL.ember.T;
        S.draw('o', c => { c.globalCompositeOperation = 'lighter'; for (const b of V) { if (b.a <= 0) continue; const T = b.r ? TR : TG, a = b.a * (0.68 + 0.32 * Math.sin(S.t * 0.07 + b.p)); KF.spr(c, T.gm, b.x, b.y, k * b.s * 2.1, 0, a * 0.5); KF.spr(c, T.mote, b.x, b.y, k * b.s, 0, a); } });
        S.every(() => { for (const b of V) { if (b.g) { b.x += (b.g[0] + Math.sin(S.t * 0.03 + b.p) * 40 - b.x) * 0.012; b.y += (b.g[1] + Math.cos(S.t * 0.041 + b.p) * 26 - b.y) * 0.012; } if (b.up) { b.y -= b.up; b.up *= 0.993; b.x += Math.sin(S.t * 0.03 + b.p) * 0.3; } b.a = Math.max(0, Math.min(1, b.a + (b.out ? -0.012 : 0.03))); } });
        const fly = (n, x, y, g, o) => { for (let i = 0; i < n; i++) V.push(Object.assign({ x: x + (Math.random() - 0.5) * 90, y: y + (Math.random() - 0.5) * 60, a: 0, p: Math.random() * 99, s: 0.24 + Math.random() * 0.14, g }, o || {})); }, off = () => V.forEach(b => { b.out = 1; });
        const run = (x, y) => { Y.hold = 1; far = 0; S.walk(Y.h, x, y, () => { far = 1; S.do(Y.h, 'observe_insect'); }, 3.0); }, back = () => { off(); Y.hold = 0; st++; };
        S.every(() => { const X = G.H.x;
          if (st === 0 && X < 690) { st = 1; Y.hold = 1; fly(3, X + 20, 590, [1080, 560]); S.later(40, () => S.say([nar('（一點綠光飄過去。袖子上的手鬆開了。）'), say('yuzukichi', '那邊那邊！')], () => run(1080, 612))); }
          if (st === 1 && far && S.near(1080, 612, 1.8)) { far = 0; S.say([say('yuzukichi', '我沒有跑。我是走得很快。')], back); }
          if (st === 2 && X < 500) { st = 3; off(); fly(6, X + 60, 600, [1330, 570]); S.later(36, () => run(1330, 632)); }
          if (st === 3 && far && S.near(1330, 632, 1.8)) { far = 0; S.say([nar('（他蹲在草叢旁邊，一動也不動。）'), say('yuzukichi', '噓。牠們在睡覺。'), ...蒼('牠們在發光。'), say('yuzukichi', '那是在作夢。')], () => { fly(3, 1500, 590, [1470, 600], { r: 1, s: 0.42 }); S.cam(1420, 600); S.later(60, () => S.say([nar('（草叢深處，又亮起幾點光。這次是紅色的。）'), say('yuzukichi', '……那個不是螢火蟲。')], () => { S.cam(); V.forEach(b => { if (b.r) b.out = 1; }); S.walk(Y.h, 1180, 612, () => S.face(Y.h, 1), 2.4); S.fight('鬼提燈', [{ t: ['onichochin'], n: 3 }], () => S.walk(Y.h, G.H.x - 46, G.H.y + 4, () => S.say([say('yuzukichi', '（抓著你的衣角）我沒有怕。我是在幫你看後面。')], back), 2.6)); })); }); }
          if (st === 4 && X < 330) { st = 5; Y.hold = 1; fly(34, X - 20, 640, null, { up: 0.75 }); V.slice(-34).forEach(b => { b.x = X - 260 + Math.random() * 560; b.y = 560 + Math.random() * 190; }); S.cam(X, 520); S.later(50, () => S.say([nar('（一大群螢火蟲同時飛了起來。）')], () => S.walk(Y.h, X + 74, 640, () =>
              S.ask([nar('（柚吉往前跨了一步，又停住。）'), say('yuzukichi', '……婆婆在等。')], [['抓一隻給婆婆看', [say('yuzukichi', '不要。'), say('yuzukichi', '牠沒回家，也會有人在等牠。')], 1], ['看完再走', [say('yuzukichi', '可以嗎？')], 2]], v => { if (v === 1) { off(); S.cam(); Y.hold = 0; return S.later(40, () => S.end()); } let i = 0; const f = S.every(() => { if (++i === 150) off(); if (i < 230) return; S.off(f); S.say([nar('（兩個人站了一會兒。最後一點光，也飛進竹林裡了。）')], () => { S.cam(); Y.hold = 0; S.end(); }); }); }), 1.0))); } }); }) },
      { t: 'talk', _si: 1, map: 'hub_city', at: 'west_arrival', dx: 160, u: 'n_umeno', name: '梅乃婆婆', pid: 'umeno', text: '回報梅乃婆婆', lines: [say('umeno', '平安就好、平安就好。'), say('umeno', '那孩子說，竹林裡的螢火蟲，是在替迷路的人點燈呢。')] }] });
  const YUZU = MATE({ name: '柚吉', pid: 'yuzukichi', u: 'n_yuzukichi', maps: ['Q_night_susuki', 'T_kawagishi'], when: () => STP('c1_s_lost') >= 1, at: () => (STP('c1_s_lost') === 1 && G.H.x > 700 ? [836, 670] : null) });
  /* r3.849.0：長兄跟著走；清完一個地方就選一處掛風鈴，共三串。之後在那張圖，赤鬼靠近風鈴會先響、牠們被風絆住一下 */
  const CHIME = { W_R01_03: [['橋頭', 590, 622, '橋上風大，會一直響。……吵一點也好。人會走快一點。'], ['供奉台旁', 392, 548, '這裡沒什麼風。……可是那個孩子，在這裡停過。']],
    W_R01_04: [['舊社門口', 836, 590, '住在裡面的那位，應該不會嫌吵。'], ['竹林岔口', 300, 580, '風從三邊來。聽響的是哪一邊，就知道牠在哪一邊。']],
    W_R01_01: [['水車旁', 1262, 640, '水聲太大了。……鐵心會幫忙聽？他連自己的錘子都聽不見。'], ['阿松家門口', 424, 634, '這裡好。她每次聽見風聲，都會走出來看。', '以後沒響，她就可以睡了。']] };
  const CHW = 0.5, ring = (x, y) => { const k = HHY(y); if (!G.QSTAGE) return; G.QSTAGE.play('b_kama', 'kama_wind_lane', { x: x + k * 0.3, y: y - k * 0.8, size: k * 1.7, by: 'w', tpf: 3, a: 0.75 }); G.QSTAGE.play('fx_seal_big', 'mend', { x: x + k * 0.12, y: y - k * 0.82, size: k * 0.8, by: 'w', tpf: 3, add: 1, a: 0.8 }); };
  const chime = i => ({ t: 'fn', _si: 'n' + i, map: Object.keys(CHIME)[i], text: '選一個地方掛風鈴', run: (q, done) => SCENE(q, done, S => { const M = CHIME[S.z.map];
      M.forEach(([nm, x, y, t, t2], j) => S.pt('w' + j, x, y, nm, () => S.ask([nar('（' + nm + '。掛在這裡？）')], [['掛在這裡', [], 1], ['再看看', [], 0]], v => { if (!v) return; S.rm('w0'); S.rm('w1'); const c = F().c1chime = F().c1chime || {}; c[S.z.map] = j + 1; G.SAVE.markDirty(); const p = S.prop(OBJ('wind_chime'), x, y, { wk: CHW }); ring(x, y);
        let n = 0; const f = S.every(() => { p.jit = Math.sin(++n * 0.5) * Math.max(0, 1 - n / 60) * 2; if (n > 60) S.off(f); }); S.later(46, () => S.say([say('kamaitachi|鎌鼬長兄', t), ...(t2 ? 蒼(t2) : [])], () => { if (G.QSTAGE.decoRe) S.onEnd(() => G.QSTAGE.decoRe(S.z.map)); S.end(); })); }), { obj: null, free: 1 })); }, { quiet: i < 2 }) });
  for (const id of Object.keys(CHIME)) CHIME[id].forEach(([nm, x, y], j) => DECO({ map: id, when: () => (F().c1chime || {})[id] === j + 1, props: [[OBJ('wind_chime'), x, y, { wk: CHW }]], tick: L => { const p = L[0]; p.rg = p.rg || 0; if (p.rg > 0) p.rg--; p.jit = p.rg > 0 ? Math.sin(G.t * 0.5) * 2 * Math.min(1, p.rg / 40) : 0; if (G.t % 12) return;
      const E = G.E.filter(e => e.type === 'akaoni' && !e._chm && !e.ally && !e.boss && !(e.delay > 0) && e.st !== 'dead' && e.hp > 0 && Math.hypot(e.x - G.H.x, (e.y - G.H.y) * 1.4) < HHY(G.H.y) * 5); if (!E.length) return;
      ring(x, y); p.rg = 80; for (const e of E) { e._chm = 1; e.stun = Math.max(e.stun || 0, 90); G.QSTAGE.play('b_kama', 'kama_spin_wake', { x: e.x, y: e.y - HHY(e.y) * 0.3, size: HHY(e.y) * 1.3, by: 'w', tpf: 3, a: 0.85 }); } if (!p.said) { p.said = 1; G.UI.toast('風鈴響了'); } } }));
  MATE({ name: '鎌鼬長兄', pid: 'kamaitachi', pet: ['b_kama', 0.9, { idle: 'kama1_idle_left3q', run: 'kama1_run_left3q', nat: -1 }], gap: 1.0, maps: /^W_R01_/, atk: { act: 'kama1_spin_left3q', dmg: 2.2, r: 1.25, every: 78, fx: (x, y, k) => G.QSTAGE.play('b_kama', 'kama_spin_wake', { x, y: y - k * 0.3, size: k * 1.9, by: 'w', tpf: 3, a: 0.9 }) },
    when: () => { const s = STP('c1_b_patrol'); return s >= 0 && !Q.active('c1_x1') && !(s >= 5 && G.SC.id === 'W_R01_07'); } });   /* 〈回禮〉帶著小太的時候，長兄不跟（一次只有一位同行） */
  Q.add({ id: 'c1_b_patrol', ch: 1, boss: true, postBoss: true, after: 'c1_x1', title: '鎌鼬的巡山', desc: '鎌鼬三兄弟請你一起巡山，清掉赤鬼殘黨。', reward: { gold: 120, exp: 120, item: [2, 2] }, mig: { v: 1, m: [0, 2, 5] },
    giver: { map: 'W_R01_07', at: 'alcove_forecourt', u: null, name: '鎌鼬長兄', pid: 'kamaitachi', need: () => F().nest, lines: [
      say('kamaitachi', '人類。……不，蒼真。'), say('kamaitachi', '我們藏起那孩子，是因為封印裂了，山裡的赤鬼越來越多。'), say('kamaitachi', '你既然來了，就幫我們把山掃乾淨。這座山，人和鼬都要住。')] },
    need: () => F().nest,
    steps: [{ t: 'kill', map: 'W_R01_03', at: 'bridge_center', n: 4, foes: ['akaoni'], text: '清除溪橋的赤鬼' }, chime(0),
      { t: 'kill', _si: 1, map: 'W_R01_04', at: 'road_center', n: 5, foes: ['akaoni'], text: '清除竹海的赤鬼' }, chime(1), chime(2),
      { t: 'talk', _si: 2, map: 'W_R01_07', at: 'alcove_forecourt', name: '鎌鼬長兄', pid: 'kamaitachi', text: '回報鎌鼬', lines: () => [say('kamaitachi', '風乾淨了。'), C('c1_weasel') === 'feed' ? say('kamaitachi', '……小弟說，那天有個人類給了牠飯糰。原來是你。') : say('kamaitachi', '山裡的事，以後也拜託了。'), say('kamaitachi', '拿著這根羽毛。有風的地方，我們就會知道你在哪裡。')] }] });
  Q.add({ id: 'c1_after', ch: 1, main: true, postBoss: true, silent: true, title: '後日談・回家', need: () => F().nest, reward: { exp: 80 },
    steps: [{ t: 'cut', map: 'W_R01_01', lines: () => [say('matsu', '（阿松緊緊抱著小太。）……傻孩子、傻孩子……'), say('kota', '娘，藥……我拿到了。'),
      ...(F().gather ? [say('gohei', '（提著燈籠的村民們圍了上來。）回來了！小太回來了！'), say('otoku', '今晚大家都來阿松家喝粥！')] : [say('kota', '是蒼真哥哥一個人來找我的。他好厲害。')]),
      ...蒼('……下次要出門，記得跟娘說一聲。'), say('kota', '嗯！')] },
      { t: 'talk', map: 'hub_shrine', at: 'xue_stand', u: null, name: '小雪', pid: 'xue', text: '回神社，向小雪報告', lines: [...雪('辛苦了。……封印石，又裂了一道。', '鎌鼬說得沒錯，這不是第一次，也不會是最後一次。', '蒼真，接下來的路，可能會越來越遠。'), ...蒼('那就一起走。'), ...雪('……嗯。')] }] });

  /* ======================= 第二章 ======================= */
  const GATE = 'W_R02_04', EAST = 'T_higashimura';
  /* r3.843.0：水閘修好以前用「壞掉」的底圖（a/m/W_R02_04_broken.webp，路面位置完全相同），修好的當下慢慢換回原圖 */
  const gateBad = () => { try { return !F().c2gate && !Q.isDone('c2_m3'); } catch (x) { return false; } }, GSRC = b => 'a/m/' + GATE + (b ? '_broken' : '') + '.webp';
  (function () { const SC = G.SC, img0 = G.ASSET.img.bind(G.ASSET), st = () => (gateBad() ? 'b' : 'o');
    G.ASSET.img = function (k, src) { if (k !== GATE) return img0(k, src); const s = st(), im = G.IMG[GATE]; if (im && im._st !== s) { G.PACK && G.PACK.drop(im); delete G.IMG[GATE]; } return img0(k, GSRC(s === 'b')).then(i => { i._st = s; return i; }); };
    const en0 = SC.enter; SC.enter = function (id, at) { if (id === GATE) { const d = G.D.scenes[GATE], im = G.IMG[GATE]; if (d && d._ready && (!im || im._st !== st())) d._ready = false; } return en0.call(this, id, at); }; })();
  /* 換好的圖先放到底層，原本壞掉的圖蓋在地面層慢慢淡掉 */
  const gateMend = () => { const bad = G.IMG[GATE]; if (!bad || bad._st === 'o') return; G.ASSET.img(GATE + '_ok', GSRC(0)).then(ok => { if (G.SC.id !== GATE) return; const d = G.SC.def, N = 70; let t = 0; ok._st = 'o'; G.IMG[GATE] = G.SC.img = ok;
    if (G.VX && G.VX.custom) G.VX.custom((o, c) => { if (++t > N || G.SC.id !== GATE) return; c.save(); c.globalAlpha = 1 - t / N; c.drawImage(bad, 0, 0, d.w, d.h); c.restore(); }, N + 2, 'g'); }).catch(() => {}); };
  Q.add({ id: 'c2_m1', ch: 2, main: true, title: '調停兩岸', desc: '東村與西村為了水閘吵得不可開交。', reward: { exp: 150, gold: 100 }, mig: { v: 1, m: [0, 2, 4] },
    need: () => F().ch2,
    /* r3.843.0：斷橋改成上游水閘；自己量兩村的水痕、查水閘三個地方、想出先後順序（台詞在 a/text/ch02.json） */
    steps: [{ t: 'talk', _si: 0, map: EAST, at: 'center', dx: -80, u: 'n_p_gohei', name: '東村・五平', text: '聽東村代表怎麼說', lines: [say('gohei', '水全往西邊去了，現在連水閘都給砸了！')] },
      { t: 'look', _si: 'n0', map: EAST, at: [598, 556], pin: 1, obj: 'img:obj_water_gauge', label: '堤邊的木樁', text: '量東村的水淹到哪裡', lines: [nar('（木樁上有一圈乾掉的泥，到小腿那麼高。）'), ...雪('東村的水，淹到這裡。'), ...蒼('我在竹竿上刻一道。等一下拿去西村比。')] },
      { t: 'talk', _si: 1, map: 'T_ashihomura', at: 'center', u: 'n_maho', name: '西村・真穗', text: '到西村，聽真穗怎麼說', lines: [say('maho', '我們拉水閘？我們的田也淹了一半！')] },
      { t: 'look', _si: 'n1', map: 'T_ashihomura', at: [760, 432], pin: 1, obj: 'img:obj_water_gauge_flood', label: '穀倉的柱子', text: '量西村的水淹到哪裡', lines: [nar('（穀倉柱子上的泥印，到腰那麼高。）'), ...雪('比東村高好多……西村淹得更深。'), ...蒼('要是真搶了水，不會把自己家淹成這樣。'), say('maho', '那根竹竿，替我拿給五平看。他不信我，總該信那兩道刻痕。')] },
      { t: 'gather', _si: 2, map: GATE, text: '到水閘查三個地方', spots: [
        { at: [800, 560], pin: 1, obj: 'img:obj_gate_board_broken', label: '裂開的閘板', lines: [nar('（厚厚的閘板從中間裂開，上面全是爪印。）'), ...雪('宗八沒看錯，河童真的來過……可是牠們為什麼要砸？')] },
        { at: [1240, 560], pin: 1, obj: 'img:obj_gate_post_rope', label: '柱子上的繩痕', lines: Lx(nar('（柱子上勒出一圈圈新的繩痕。有幾道爪印，就抓在繩痕上面。）'), 蒼('麻繩。很粗，拖過很重的東西。'), ifp('shiro', '……木頭上還有燒過的味道。')) },
        { at: [1030, 575], pin: 1, obj: 'img:obj_seal_seat', label: '閘底的石座', lines: [nar('（從水閘底下露出來的石座，上面是空的。邊上留著半道刻紋。）'), ...雪('這個紋……跟神社後山的封印石一樣。'), ...蒼('原本壓在這裡的石頭，被人拖走了。')] }] },
      { t: 'fn', _si: 'n2', map: GATE, text: '想一想，哪一件先發生', run: (q, done) => SCENE(q, done, S => S.ask(雪('爪印、繩痕、空掉的石座……蒼真，哪一件先發生？'), [
        ['石頭先被拖走，水閘後來才被砸', [...蒼('爪印抓在繩痕上面。先有繩子，河童才來的。'), ...雪('石頭沒了，水才開始亂。河童砸閘，是在那之後。'), ...蒼('拿繩子的人是誰，還不知道。麻繩買得到，城裡應該有人記得。'), ...雪('去問砂狐吧。他常替各地的人帶貨。')], 1],
        ['河童先砸閘，才有人來拖石頭', [...雪('可是爪印抓在繩痕上面。繩子要是後來才綁，爪印早就被磨掉了。'), ...蒼('……對。我再想一次。')], false],
        ['是同一群人做的', [...雪('河童有爪子，用不到繩子。真穗也說，水閘壞掉以前，水就亂了。'), ...蒼('那就是兩群人。先來的是誰？')], false]], () => S.end()), { quiet: false }) }] });
  Q.add({ id: 'c2_m2', ch: 2, main: true, after: 'c2_m1', title: '買繩子的人', desc: '有人大量買了麻繩。去城裡問問砂狐。', reward: { exp: 150, gold: 80 },
    steps: [{ t: 'talk', map: 'hub_city', at: 'center', dx: 200, u: 'n_sagitsune', name: '砂狐', pid: 'sagitsune', text: '回兩岸城，向行商砂狐打聽', lines: [
      say('sagitsune', '麻繩？嘿嘿，這消息可不便宜。'), say('sagitsune', '……算了，看在神社的面子上。前幾天有群穿黑衣的人，把城裡的麻繩全買光了。'), say('sagitsune', '他們腰上掛著一種黑色的符。我做了二十年生意，沒見過那種符。'), ...雪('黑符……'), say('sagitsune', '他們在東海道的關宿落過腳，之後才往共岸去。小心點，那些人身上有屍臭。')] },
      { t: 'talk', map: 'Q_post_seki', at: 'center', dx: -120, u: 'n_t_human_carrier', name: '旅籠的掌櫃', text: '到關宿驛站打聽黑衣人', lines: [say('innkeeper', '黑衣人？前天住了一晚，付的是古錢。'), say('innkeeper', '他們半夜在院子裡燒符，說什麼「水亂則人亂」。天一亮就往共岸去了。'), ...丸('符灰的味道……和水閘那裡的一樣。')] },
      { t: 'kill', map: 'W_R02_04', at: 'center', n: 5, foes: ['sanzoku', 'bandit_knife'], elite: '黑符的山賊頭', text: '擊退水閘木橋的黑衣人' },
      { t: 'look', map: 'W_R02_04', at: 'center', dx: 80, label: '掉落的黑符', text: '調查黑符', lines: [say('soma', '（黑色的符紙上，用硃砂寫著一個「道」字。）'), ...雪('這筆跡……和後山封印石上的刮痕，是同一個人。'), ...丸('有人在到處拆封印。')] }] });
  /* r3.843.0：先看河童的窩、找拖痕 → 找回碎石 → 原本的選擇 → 守著他們把石頭放回去（水當場改道） */
  const fixGate = (q, done) => { const kp = C('c2_stone') === 'kappa'; SCENE(q, done, S => {
      const seat = S.prop(OBJ('seal_seat'), 1010, 556), board = kp ? null : S.prop(OBJ('gate_board_broken'), 800, 552); let kids = [];
      const go = S.who('n_p_gohei', '五平', kp ? 460 : 1010, kp ? 640 : 612, { pid: 'gohei', face: 1 }), el = kp ? S.who('n_t_kappa_mentor', '河童長者', 1010, 612, { pid: 'kappa_elder', face: 1 }) : null;
      if (kp) { for (const [x, y] of [[880, 566], [1130, 566], [1210, 590]]) kids.push(S.who('n_t_kappa_mentor', '', x, y, { r: 0.6, noTalk: 1 })); }
      else { S.who('n_t_human_carrier', '東村的人', 860, 580, { face: -1 }); S.who('n_jinzo', '東村的人', 730, 590, { face: 1 }); }
      S.say(kp ? [nar('（河童們抱著碎石潛到閘底。水面冒起一串一串的泡泡。）'), say('kappa_elder', '放回去要一點時間。別讓牠們靠近！'), say('gohei', '你們要是騙我，我就跳下去找你們！'), ...蒼('五平，退到岸上。牠們我來擋。')]
        : Lx(nar('（東村的人扛著新閘板趕到，把碎石一塊一塊放回石座。）'), say('gohei', '釘子給我！板子扶穩！'), ifp('shiro', '……喂，水底下有東西上來了。'), 蒼('你們釘你們的。牠們我來擋。')), () => {
        S.guard({ who: kp ? el : go, dur: 34, foes: ['slime'], maxN: 5, every: 300, dist: 360, sigil: false, aura: false, shards: false, inflow: false, fin: kp ? undefined : 'plain', cam: 0.9,
          title: kp ? '守住河童' : '守住修閘的人', sub: '泥妖從水裡爬上來了', barLabel: kp ? '石頭放回去' : '水閘修好', doneTitle: kp ? '河道回來了' : '水閘修好了',
          lines: kp ? { hit: '別讓牠們碰石頭！', near: '泥妖靠近石座了！', 25: '第一塊放好了！', 50: '水轉過來了！', 75: '最後一塊，撐住！' } : { hit: '板子！別讓牠們碰板子！', near: '泥妖靠近水閘了！', 25: '第一塊釘上了！', 50: '水小了！再撐一下！', 75: '最後一塊！' } }, () => {
          S.drop(seat); if (board) S.drop(board); S.prop(OBJ('seal_seat_set'), 1010, 556); F().c2gate = 1; G.SAVE.markDirty(); gateMend();
          S.say(kp ? [nar('（閘底亮了一下。河水轉了個彎，慢慢流回原本的河道。）'), say('gohei', '……水，真的回去了。'), say('kappa_elder', '河童說過的話，算數。'), nar('（河童的窩露出水面。東村那一側，五平帶著人一桶一桶往外舀水。）'), ...蒼('我還要去看河灣。'), say('kappa_elder', '河裡還不太平。我們過去幫你。')]
            : [nar('（最後一塊閘板落下去。水慢了下來，東村的田露出了稻子。）'), say('gohei', '擋住了……擋住了！'), ...雪('可是河童那邊，水還沒退。'), nar('（河的另一側，河童們還在泥裡，一塊一塊補窩。）'), ...雪('我們去河灣。水的動靜還沒停。')], () => S.end()); }); }); }); };
  Q.add({ id: 'c2_m3', ch: 2, main: true, after: 'c2_m2', title: '上游的封印石', desc: '壓在水閘底下的封印石被人拖走了。找回它。', reward: { exp: 180, gold: 120 }, mig: { v: 1, m: [0, 2, 3, 5] },
    steps: [{ t: 'talk', _si: 0, map: 'W_R02_05', at: 'west_arrival', dx: 120, u: 'n_t_kappa_mentor', name: '河童長者', pid: 'kappa_elder', text: '在水田小路找到河童', lines: [say('kappa_elder', '人類！你們也是來趕我們走的？')] },
      { t: 'gather', _si: 'n0', map: 'W_R02_07', text: '跟河童長者去看被淹的窩', spots: [
        { at: [330, 665], pin: 1, obj: 'img:obj_kappa_nest_flood', label: '泡在水裡的窩', lines: [nar('（岸邊的洞口全是泥。洞裡的草鋪浮在水上，幾隻小河童擠在旁邊的石頭上。）'), say('kappa_elder', '這是孩子睡的地方。三天沒乾過。'), ...蒼('西村的穀倉也淹到腰。你們跟他們，淹的是同一場水。'), say('kappa_elder', '……人類的穀倉，我沒去看過。'), ...雪('等水退了，我帶你去看。')] },
        { at: [930, 640], pin: 1, obj: 'img:obj_drag_marks', label: '地上的拖痕', lines: [nar('（泥地上有一道很深的拖痕，旁邊散著麻繩的碎屑。拖痕離開河邊，往田裡去了。）'), ...雪('跟水閘柱子上的繩子一樣。'), ...蒼('石頭沒往下游去。他們把它拖進田裡藏起來了。'), say('kappa_elder', '翻過的土、草堆、水溝。能藏的就這幾處，替我看一看。')] }] },
      { t: 'gather', _si: 1, map: 'W_R02_05', text: '找出被藏起來的封印碎片', spots: [{ at: 'center', dx: -160, label: '翻過的田土' }, { at: 'center', dx: 120, dy: 30, label: '稻草堆' }, { at: 'east_arrival', dx: -140, label: '水溝' }] },
      { t: 'choice', _si: 2, map: 'W_R02_05', at: 'west_arrival', dx: 120, u: 'n_t_kappa_mentor', name: '河童長者', pid: 'kappa_elder', key: 'c2_stone', text: '封印石要交給誰？', lines: [say('kappa_elder', '石頭給我們，我們把河導回原來的路。')],
        opts: [{ label: '交給東村修水閘', v: 'east', lines: [say('gohei', '我這就叫人來。不能再讓田泡下去。')] },
          { label: '交給河童導回河道', v: 'kappa', lines: [say('kappa_elder', '你肯把石頭交來，我們就把河道弄回去。')] }] },
      { t: 'fn', _si: 'n1', map: GATE, text: '到水閘，守著他們把石頭放回去', run: fixGate }] });
  const c2dry = () => !!F().c2gate || Q.isDone('c2_m3');   /* 水退了沒 */
  DECO({ map: 'W_R02_07', when: () => Q.active('c2_m3') && Q.cur('c2_m3') && Q.cur('c2_m3')._si === 'n0', who: [['n_t_kappa_mentor', '河童長者', 500, 640, ['跟我來。窩就在水窪那裡。'], { pid: 'kappa_elder' }], ['n_t_kappa_mentor', '小河童', 250, 720, ['……冷。', '……草鋪濕了，睡不著。'], { r: 0.55 }], ['n_t_kappa_mentor', '小河童', 400, 735, ['……你是來趕我們的嗎？', '……長者說，不可以靠近人類。'], { r: 0.5 }]] });
  DECO({ map: 'W_R02_07', when: () => c2dry() && C('c2_stone') === 'kappa', props: [[OBJ('kappa_nest'), 330, 667]] });
  DECO({ map: 'W_R02_07', when: () => c2dry() && C('c2_stone') === 'east' && !Q.isDone('c2_after'), props: [[OBJ('kappa_nest_flood'), 330, 667]], who: [['n_t_kappa_mentor', '小河童', 470, 690, ['……草鋪還是濕的。', '……長者說，我們要搬到很遠的地方。'], { r: 0.55 }]] });
  DECO({ map: GATE, when: () => !!F().c2gate, props: [[OBJ('seal_seat_set'), 1010, 556]] });
  /* 東村掛藍布、西村掛橙布；和好以後兩種布一起掛在水閘旁，看得到對岸的人來串門子 */
  const c2pal = () => Q.isDone('c2_after') && C('c2_stone') === 'kappa';
  DECO({ map: EAST, when: () => F().ch2 && !c2dry(), who: [['n_t_human_carrier', '賣魚的阿六', 232, 592, ['河一亂，魚都不知道躲去哪了。', '架上這三條是最後的。……不賣，留給孩子。']],
    ['n_t_human_townswoman', '染布的阿藍', 470, 590, ['藍布是我們東村的。曬乾了，下田就綁在頭上。', '水濁成這樣，布染出來都是泥的顏色。']],
    ['n_sakubei', '修船的源治', 1310, 596, ['水退了沒？……我一天問三次，自己都煩。', '船底朝天，也比漂走好。']]] });
  DECO({ map: EAST, when: c2dry, who: [['n_t_human_carrier', '賣魚的阿六', 232, 592, ['今天有鱒魚。……河乾淨了，牠們自己會回來。', '要活的還是烤的？烤的要等，我手慢。']],
    ['n_t_human_townswoman', '染布的阿藍', 470, 590, ['水清了，藍色才染得出來。你看，像不像天？', '門口那隻白鷺是我染的。飛了三年，還沒飛走。']],
    ['n_sakubei', '修船的源治', 1310, 596, ['船都下水了。剩這兩條，等人來領。', '敲三下，聲音悶的地方就是要補的地方。']]] });
  DECO({ map: 'T_ashihomura', when: () => F().ch2, props: [[OBJ('orange_cloth_rack'), 900, 424]] });
  DECO({ map: GATE, when: c2pal, props: [[OBJ('blue_cloth_rack'), 330, 548], [OBJ('orange_cloth_rack'), 1420, 548]], who: [['n_p_gohei', '五平', 640, 600, ['今天換我們開閘。……真穗，妳看好了，水有分妳一半。', '輪到西村那天，她也會喊我來看。'], { pid: 'gohei' }], ['n_maho', '真穗', 1130, 610, ['五平開閘的時候，嘴巴比水還吵。', '兩邊都有人在，水就不會只往一邊跑。'], { pid: 'maho' }]] });
  DECO({ map: EAST, when: c2pal, props: [[OBJ('orange_cloth_rack'), 1160, 560]], who: [['n_fuyuno', '西村的人', 1060, 600, ['五平說缺人補網，我就過來了。', '那邊那塊橙布是我掛的。……好看吧？']]] });
  DECO({ map: 'T_ashihomura', when: c2pal, who: [['n_t_human_carrier', '東村的人', 1000, 520, ['來還上次借的鋤頭。……順便喝碗茶。']]] });
  Q.add({ id: 'c2_m4', ch: 2, main: true, after: 'c2_m3', title: '河灣的河童大將', desc: '河灣深處，河童大將被黑符纏住了。', reward: { exp: 100 }, mig: { v: 1, m: [0] },
    steps: [{ t: 'fn', _si: 'n0', map: 'W_R02_06', text: '前往河灣小徑', run: (q, done) => SCENE(q, done, S => { const kp = C('c2_stone') === 'kappa'; if (G.FLOOD) G.FLOOD(2.5, 0.03);
        S.later(110, () => S.say([nar('（河灣的水一下子漲上來，淹過了小路。）'), kp ? say('kappa_elder', '水交給我們！你們走中間！') : say('gohei', '你們先別過去！我叫人把閘關小！'), nar(kp ? '（河童們跳進水裡，把水往兩邊推開。中間露出一塊沙地。）' : '（上游傳來水閘落下的聲音。水退了一截，中間露出一塊沙地。）')], () => { if (G.FLOOD) G.FLOOD(0.7, 0.014); S.later(130, () => S.end()); })); }) },
      { t: 'goto', _si: 0, map: 'W_R02_06', text: '前往河灣小徑', lines: () => [say('soma', '有東西在水底，先離開岸邊。')] }] });
  Q.bossMod.W_R02_06 = () => C('c2_stone') === 'kappa' ? { hp: 0.85, msg: '河童們纏住了河童大將的腳' } : C('c2_stone') === 'east' ? { hp: 1.15, atk: 1.1, msg: '被背叛的怒氣讓河童大將更強了' } : null;
  Q.add({ id: 'c2_s_cow', ch: 2, mig: { v: 1, m: [0, 2] }, title: '五平的牛', desc: '五平家的牛在大水後跑丟了。', reward: { gold: 90, exp: 80 },
    giver: { map: 'T_ashihomura', at: 'east_arrival', dx: -120, u: 'n_p_otoku', name: '阿德婆婆', pid: 'otoku', lines: [say('otoku', '五平那孩子嘴硬，其實最疼他那頭牛。'), say('otoku', '大水那晚牛跑了，聽說往河堤去了。')] },
    steps: [{ t: 'talk', map: 'W_R02_01', at: 'west_arrival', dx: 200, u: 'n_a_cow', name: '迷路的牛', text: '在河堤找到牛', lines: [say('soma', '（牛在河堤邊悠閒地吃草，看到你，哞了一聲。）'), ...丸('牠說：草比較好吃。')] },
      { t: 'fn', _si: 'n0', map: 'W_R02_01', text: '牽牛往東村走，別靠近河邊', run: (q, done) => SCENE(q, done, S => { const cow = S.who('n_a_cow', '五平的牛', 340, 610, { an: true }); S.follow(cow, true); let said = 0, stop = 0;
        /* 堤上靠河那一側水聲大：牛走進去就停下來，往回退 */
        S.every(() => { const n = cow.n; if (!n || stop) return; if (n.x > 1330) { stop = 1; S.follow(cow, false); return S.end(); }
          if (n.y < 590 && n.x > 460) { stop = 1; S.follow(cow, false); const back = () => S.walk(cow, Math.max(330, n.x - 130), 660, () => { stop = 0; S.follow(cow, true); }, 1.6);
            if (said) { S.bub(cow, '……哞。', 120); return back(); } said = 1; S.say(Lx(nar('（牛停下來，耳朵往後貼，怎麼拉都不動。）'), 蒼('……怕水聲？大水那晚嚇到了吧。'), ifp('shiro', '……繞田那邊走。離河遠一點。')), back); } }); }) },
      { t: 'talk', _si: 1, map: EAST, at: 'center', dx: -80, u: 'n_p_gohei', name: '五平', pid: 'gohei', text: '把牛還給五平', lines: () => [say('gohei', '牛！我的牛！'), say('gohei', '……謝了。'), C('c2_stone') === 'kappa' ? say('gohei', '河童的事……我會再想想。') : say('gohei', '水閘修好了，以後牛也不會再被沖走。')] }] });
  Q.add({ id: 'c2_s_box', ch: 2, title: '水閘下的古箱', desc: '水閘退水後，露出一個古老的木箱。', reward: { exp: 100, mat: { jade: 1 } },
    giver: { map: 'W_R02_04', at: 'west_arrival', dx: 140, u: 'n_makinosuke', name: '槇之介', pid: 'makinosuke', need: () => Q.isDone('c2_m2'), lines: [say('makinosuke', '你看，閘底下卡著一個箱子。上面的鎖……刻的是神社的紋。')] },
    steps: [{ t: 'look', map: 'W_R02_04', at: 'center', dx: -120, label: '古箱', text: '打開古箱', lines: [say('soma', '（箱子裡是一卷被水泡爛的古約，只剩最後一行字還看得清。）'), say('soma', '「器者，承珠之重，以身為鎖。」'), ...雪('……器？'), ...蒼('先帶回去，給文也看看。')] },
      { t: 'talk', map: 'hub_city', at: 'center', dx: -60, dy: -60, u: 'n_fumiya', name: '文也', pid: 'fumiya', text: '把古約交給文也', lines: [say('fumiya', '這是……古約的殘卷！'), say('fumiya', '「器」就是守珠者——用自己的身體承住寶珠的人。「以身為鎖」……我得再查查。'), say('fumiya', '這卷我先收著。其他的部分，說不定散在別的地方。')] }] });
  Q.add({ id: 'c2_s_song', ch: 2, title: '渡船夫的歌', desc: '渡船夫說，河上的老歌能讓河水安靜。', reward: { gold: 70, exp: 70 },
    giver: { map: EAST, at: [800, 874], u: 'n_sohachi', name: '渡船夫・宗八', need: () => Q.isDone('c2_m1'), lines: [say('sohachi', '我爺爺說，以前河鬧脾氣的時候，船夫會唱一首歌給它聽。'), say('sohachi', '歌詞我忘了一半。村裡的老人，或許還記得。')] },
    steps: [{ t: 'talk', map: 'T_ashihomura', at: 'center', dx: 120, u: 'n_p_otoku', name: '阿德婆婆', pid: 'otoku', text: '向村裡的老人問歌詞', lines: [say('otoku', '那首歌啊……「河啊河，你從山上來，要往海裡去，路上別帶走孩子」。'), say('otoku', '以前每個孩子都會唱。現在……沒人唱了。')] },
      { t: 'talk', map: EAST, at: [800, 874], u: 'n_sohachi', name: '渡船夫・宗八', text: '把歌詞告訴宗八', play: (q, nx) => SCENE(q, nx, S => { const no = [say('sohachi', '不對不對，船都晃起來了。爺爺不是這樣唱的。')], A9 = '河啊河，你從山上來', B9 = '要往海裡去', C9 = '路上別帶走孩子';
        S.ask([say('sohachi', '你說，我跟著唱。第一句是哪一句？')], [[B9, no, false], [A9, [say('sohachi', '河啊河，你從山上來——')], 1], [C9, no, false]], () => S.ask([say('sohachi', '再來呢？')], [[C9, no, false], [B9, [say('sohachi', '要往海裡去——')], 1]], () =>
          S.say(Lx(say('soma', '最後一句，路上別帶走孩子。'), nar('（宗八扶著船頭，輕輕唱完最後一句。）'), say('sohachi', '路上別帶走孩子。'), say('sohachi', '對，就是這樣！爺爺最後一句，也是唱得很輕。'), nar('（河面泛起一圈圈漣漪，往船邊靠攏。）'), ifp('shiro', '……別停。水聲比剛才輕了。'), 蒼('唱慢些。岸上的人也聽得見。')), () => S.end()))); }, { quiet: false }), lines: [say('sohachi', '對、對，就是這首！'), say('sohachi', '（宗八在船頭低聲唱起來。河面上，忽然泛起一圈一圈的漣漪。）'), ...丸('……河在聽。')] }] });
  Q.add({ id: 'c2_b_mud', ch: 2, boss: true, postBoss: true, title: '河童的清淤', desc: '河童長者請你幫忙清掉堵塞河道的泥妖。', reward: { gold: 150, exp: 150, mat: { jade: 2 } },
    giver: { map: 'W_R02_05', at: 'west_arrival', dx: 120, u: 'n_t_kappa_mentor', name: '河童長者', pid: 'kappa_elder', need: () => F().boss_W_R02_06, lines: () => [C('c2_stone') === 'kappa' ? say('kappa_elder', '恩人！河道是回來了，可上游沖下來一堆泥妖。') : say('kappa_elder', '……你還敢來？哼。算了，河道塞住，人類的田也會淹。'), say('kappa_elder', '幫我把牠們清掉吧。')] },
    steps: [{ t: 'kill', map: 'W_R02_05', at: 'center', n: 6, foes: ['aokappa', 'akakappa'], text: '清除泥妖' },
      { t: 'talk', map: 'W_R02_05', at: 'west_arrival', dx: 120, u: 'n_t_kappa_mentor', name: '河童長者', pid: 'kappa_elder', text: '回報河童長者', lines: [say('kappa_elder', '乾淨了！'), say('kappa_elder', '以後到城裡的河邊，找河童的親戚。我們會給你好東西。')] }],
    done() { F().kappaFriend = 1; } });
  Q.add({ id: 'c2_after', ch: 2, main: true, postBoss: true, silent: true, title: '後日談・兩岸', need: () => F().boss_W_R02_06, reward: { exp: 100 },
    steps: [{ t: 'cut', map: 'W_R02_01', lines: () => C('c2_stone') === 'kappa' ? [say('gohei', '……河童把河道導回去了。我的田，一滴水都沒淹。'), say('maho', '五平，水閘，一起修吧。'), say('gohei', '哼。……嗯。')] : [say('gohei', '水閘修好了！東村的田保住了！'), say('maho', '（真穗遠遠看著，沒有說話。）'), ...雪('河童搬走了。……西村的田，下一場雨還是會淹。')] },
      { t: 'cut', map: 'W_R02_01', lines: [say('shion', '（河邊，一個穿著巫女服的少女向你跑來。）你就是修好河的人？'), say('shion', '我叫汐音，是共岸的見習巫女。我娘……也是。'), say('shion', '河的哭聲停了。可是我聽到，海那邊還在哭。'), say('shion', '讓我跟你們一起走吧。我會治傷，也聽得懂水說的話。'), act(() => Q.join('shion'))] },
      { t: 'cut', home: 1, map: 'hub_shrine', text: '和小雪一起回神社', lines: [...雪('黑符上的「道」……我想起來了。', '神社的古冊裡記載過，一位很久以前離開神社的陰陽師——道摩。', '如果真是他……他要的，大概不只是封印。')] }] });

  /* ======================= 第三章 ======================= */
  /* r3.847.0：隊伍真的有 13 隻（長者不算在內） */
  const FX9 = (u, name, off, dy, o) => Object.assign({ u, name, off, dy }, o || {});
  const C3MEM = [FX9('n_fox_lantern', '提燈狐', -1.3, -14, { lamp: 1 }), FX9('n_fox_lantern', '提燈狐', -0.85, 18, { lamp: 1 }), FX9('n_t_fox_elder', '狐族長者', 0, 30, { pid: 'fox_elder', lead: 1 }), FX9('n_fox_bride', '新娘', 0.5, -6), FX9('n_fox_parasol', '撐傘狐', 0.9, -12),
    FX9('n_fox_lantern', '提燈狐', 1.35, -18, { lamp: 1 }), FX9('n_fox_lantern', '提燈狐', 1.4, 24, { lamp: 1 }), ...[[1.8, -20], [1.85, 20], [2.25, 0], [2.65, -22], [2.7, 20], [3.1, -4], [3.45, 18]].map(([o, d]) => FX9('n_a_fox', '隨行狐', o, d))];
  const C3W = { start: '走吧，腳步放慢。新娘的步子亂不得。', wait: '劍士，別走太遠，隊伍跟不上。', low: '撐住！燈不能滅！' };
  const c3leg = (map, text, path, ambush, end, lines) => ({ t: 'fn', map, at: path[0], text, run: (q, done) => { if (G.C3FOX) try { G.C3FOX.stage(map); } catch (x) {}
    const s = q.steps.find(x => x.map === map && x.t === 'fn'), L = s && s.lines ? (typeof s.lines === 'function' ? s.lines() : s.lines) : null;
    G.QSTAGE.convoy({ map, path, members: C3MEM, speed: 0.75, title: '護送迎親隊', sub: '跟著隊伍走，別讓狐火靠近', barLabel: '迎親隊安危', failTitle: '迎親隊被打散了',
      ambush: ambush.map(a => Object.assign({}, a, L && a.useLines ? { dlg: L } : {})), lines: Object.assign({ end }, C3W), outro: lines }, done); } });
  /* 停下來數人：13 隻站成兩排，走近看，覺得誰怪就指誰（記在 c3odd，下一個任務會有人提） */
  function c3count(q, done) { SCENE(q, done, S => { const H = G.H, cx = 836, A = [], el = S.who('n_t_fox_elder', '狐族長者', 470, 716, { pid: 'fox_elder', face: 1 });
      const put = (u, x, y, k, o) => { const n = S.pet(u, cx + (x - cx) * 0.55, y + 6, k, Object.assign({ face: 1, ph: A.length * 210 }, o || {})); S.go(n, x, y, () => { n.face = -1; }, 1.6); A.push(n); return n; };
      const b2 = [600, 690, 780, 870, 960, 1050], F = ['n_fox_lantern', 'n_a_fox', 'n_fox_lantern', 'n_a_fox', 'n_fox_lantern', 'n_a_fox']; b2.forEach((x, i) => put(F[i], x, 640, F[i] === 'n_a_fox' ? 0.5 : 1));
      const small = put('n_a_fox', 556, 724, 0.32), lan = put('n_fox_lantern', 646, 722, 1), f2 = put('n_a_fox', 736, 728, 0.5), br = put('n_fox_bride', 826, 720, 1, { noSh: 1 }), box = put('n_a_fox', 930, 728, 0.52), par = put('n_fox_parasol', 1030, 722, 1); put('n_a_fox', 1118, 728, 0.5);
      const bento = S.prop(OBJ('bento_box'), 930, 728.5, { wk: 0.34 }); S.every(() => { bento.x = box.x - box.face * 2; bento.y = box.y + 0.5; bento.bob = -G.HERO_H * G.SC.depth(box.y) * 0.4; par.rot = 0.12 + Math.sin(S.t * 0.03) * 0.05; lan.ox = Math.sin(S.t * 1.1) * 1.1; if (lan.st !== 'walk') { lan.x = 646 + lan.ox; } });
      const P9 = [['提燈狐', 646, 744, [nar('（燈一直在晃。他的手在抖。）'), say('提燈狐', '我、我第一次提燈。前面的都說，掉了要賠。')]], ['撐傘狐', 1030, 744, [nar('（傘撐得歪歪的，快要打到旁邊的頭。）'), say('撐傘狐', '昨晚高興得沒睡……新娘是我表姐。')]],
        ['背禮盒的狐', 930, 748, [nar('（背上的禮盒開著。飯糰好像少了一個。）'), say('背禮盒的狐', '我沒有偷吃！……只吃了一個。')]], ['最小的狐', 556, 744, [nar('（小小一隻，尾巴一直掃到旁邊的腳。）'), say('最小的狐', '我有報數！我是第七個！……還是第八個？')]],
        ['新娘', 826, 744, [nar('（走了這麼遠的泥路，她的鞋底一點泥都沒有。）'), nar('（新娘沒有說話。）')]]];
      const pick = nm => { F1().c3odd = nm; F1()['c3odd_' + (nm === '新娘' ? 'bride' : nm)] = 1; G.SAVE.markDirty(); P9.forEach((_, i) => S.rm('p' + i));
        S.say(nm === '新娘' ? [say('fox_elder', '……你要老身說，多出來的是新娘？'), ...蒼('我只說我看到的。她的鞋是乾淨的。'), nar('（長者沉默了一下。）'), say('fox_elder', '……老身記著。先走。')]
          : [say(nm, '不是我！我從家門口就在了！'), say('fox_elder', '這孩子是老身看著長大的。不是他。'), ...蒼('……抱歉。'), say('fox_elder', '再數也是十三。先走，別停太久。')], () => { S.clear(); S.end(); }); };
      S.here('新娘', '提燈狐', '撐傘狐', '背禮盒的狐', '最小的狐'); S.cam(836, 640);
      S.later(70, () => S.say([say('fox_elder', '停。老身再數一次。'), say('fox_elder', '……十一、十二、十三。老身自己沒算進去。'), ...雪('還是多一隻。'), say('fox_elder', '劍士，你的眼睛沒看過他們。說不定反而看得準。')], () => { S.cam();
        P9.forEach(([nm, x, y, L], i) => S.pt('p' + i, x, y, nm, () => S.say(L, () => S.ask([say('fox_elder', '你覺得，多出來的是這一隻？')], [['就是這一隻', [], 1], ['再看看別的', [], 0]], v => v && pick(nm))), { obj: null, free: 1, kind: 'talk' })); })); }); }
  const F1 = () => G.SAVE.data.flags;
  const C3LEGS = () => [
    c3leg('W_R03_01', '護送迎親隊走過紅葉狐徑', ['center', 'east_arrival'], [{ at: 0.45, foes: ['kitsunebi'], n: 3, side: 'front', title: '假的狐火！', sub: '別讓它們靠近隊伍', line: '……那狐火的顏色不對！不是我們點的！' }], '過了這段，就是迎親小路。'),
    { t: 'fn', map: 'W_R03_02', at: 'west_arrival', text: '護送迎親隊走過迎親小路', run: (q, done) => { const L2 = (path, amb, o) => Object.assign({ map: 'W_R03_02', path, members: C3MEM, speed: 0.75, title: '護送迎親隊', sub: '跟著隊伍走，別讓狐火靠近', barLabel: '迎親隊安危', failTitle: '迎親隊被打散了', ambush: amb, lines: C3W }, o || {});
        G.QSTAGE.convoy(L2(['west_arrival', 'center'], [{ at: 0.55, foes: ['kitsunebi', 'yokyubi'], n: 3, title: '狐火又來了', sub: '從兩側包過來', line: '靠緊！別讓隊伍斷開！' }], { stay: 1 }), mem => { for (const n of mem || []) { G.NPC = G.NPC.filter(x => x !== n); G.AMB.list = G.AMB.list.filter(x => x !== n); }
          c3count(q, () => G.QSTAGE.convoy(L2(['center', 'east_arrival'], [{ at: 0.44, foes: ['kitsunebi'], n: 4, side: 'front', title: '前面也有', sub: '先清出一條路', pline: ['shiro', '……前面那團，味道跟剛才一樣。'] }], { lines: Object.assign({ end: '前面是稻架，再撐一下。' }, C3W, { start: '走吧。別停太久。' }) }), done)); }); } },
    c3leg('W_R03_03', '擊退襲擊隊伍的狐火，護送到迎賓大廳', ['west_arrival', 'center', 'east_arrival'], [{ at: 0.42, foes: ['kitsunebi', 'yokyubi'], n: 5, elite: 1, useLines: 1, title: '狐火從稻架兩側竄出', sub: '守住迎親隊' }], '……到了。迎賓大廳就在前面。')];
  Q.add({ id: 'c3_m1', ch: 3, main: true, title: '迎親隊', desc: '護送狐族的迎親隊走過狐路。', reward: { exp: 200, gold: 120 }, need: () => F().ch3,
    steps: [{ t: 'talk', map: 'W_R03_01', at: 'center', u: 'n_t_fox_elder', name: '狐族長者', pid: 'fox_elder', text: '和迎親隊會合', lines: [say('fox_elder', '隊伍裡有十二隻狐，可老身數了三次，都是十三。'), say('fox_elder', '多出來的那個，混在隊伍裡。我分不出來。'), ...丸('交給我。……味道不對的，我聞得出來。')] },
      /* r3.796.0：護送改成真的走——迎親隊照隊形走過紅葉狐徑 → 迎親小路 → 稻架農家，路上遇伏（356 convoy） */
      ...C3LEGS(),
      { t: 'talk', map: 'W_R03_04', at: 'center', dx: -100, u: 'n_hanasumi', name: '花澄', pid: 'hanasumi', text: '在迎賓大廳找花澄', lines: [say('hanasumi', '我是來替狐嫁祭跳舞的。'), say('hanasumi', '……可是新娘大人，從進門到現在，一次都沒有眨眼。'), ...雪('沒有眨眼……')] }] });
  Q.add({ id: 'c3_m2', ch: 3, main: true, after: 'c3_m1', title: '沒有影子的新娘', desc: '新娘似乎不是狐。', reward: { exp: 200, gold: 100 },
    /* r3.847.0：當著她的面試三件事（看舞 → 敬茶 → 移燈）；太早做，她會轉頭盯著你，過一會兒才能再試 */
    steps: [{ t: 'fn', _si: 0, map: 'W_R03_04', text: '在宴席上試探新娘', lines: 蒼('她就坐在那裡。別讓她發現我們在試她。'), run: (q, done) => SCENE(q, done, S => { const FX = G.C3FOX; if (FX) FX.stage('W_R03_04'); const br = () => FX && FX.bride(), B = [916, 729]; let st = 0;
        S.who('n_t_fox_elder', '狐族長者', 640, 640, { pid: 'fox_elder', face: 1 }); const ha = S.who('n_hanasumi', '花澄', 700, 742, { pid: 'hanasumi', face: 1 }); S.prop(OBJ('banquet_cup_table'), 800, 800); const lamp = S.prop(OBJ('banquet_lantern'), 1190, 690);
        S.every(() => { if (S.t % 40 === 0) S.fx('fx_foeorb', 'wisp', { x: lamp.x, y: lamp.y - HHY(lamp.y) * 0.92, size: HHY(lamp.y) * 1.1, tpf: 6, loop: 2, tint: '255,206,130', a: 0.55 }); });
        const stare = d => { const n = br(); if (n) n.face = d || (G.H.x < n.x ? -1 : 1); }, bad = (id, L, re) => { S.rm(id); stare(); S.say(L, () => S.later(260, () => { stare(1); re(); })); };
        const dance = () => S.pt('d', 700, 764, '花澄', () => { S.rm('d'); S.say([...蒼('花澄，跳一小段。跳給新娘看。'), say('hanasumi', '現在？……好。我會離她近一點。')], () => { S.cam(860, 660); S.walk(ha, 850, 748, () => { S.do(ha, 'fan_dance'); S.later(70, () => S.do(ha, 'fan_dance')); S.later(140, () => S.say([nar('（花澄的袖子從新娘眼前掃過。旁邊的狐都眨了眼。）'), nar('（新娘沒有。）')], () => S.walk(ha, 700, 742, () => { S.cam(); st = 1; S.say([say('hanasumi', '（小聲）……我差一點打到她的鼻子。她連躲都沒躲。')]); }, 1.8))); }, 1.6); }); }, { obj: null, free: 1, kind: 'talk' });
        const tea = () => S.pt('t', 800, 816, '茶', () => { if (st < 1) return bad('t', [nar('（新娘沒有接。她慢慢轉過頭，看著你。）'), say('hanasumi', '（趕快插話）大、大家先看舞好不好？')], tea); S.rm('t'); S.cam(870, 670);
          S.say([...雪('新娘子，喝口茶吧。走了一整天了。'), nar('（新娘接過茶，舉到嘴邊，又放下。）'), nar('（茶沒有少。杯底多了一點黑色的紙屑。）'), ...雪('（退回來）……她的手，是乾的。像紙一樣乾。')], () => { S.cam(); st = 2; }); }, { obj: null, free: 1 });
        const light = () => S.pt('l', 1190, 712, '燈籠', () => { if (st < 2) return bad('l', [nar('（新娘抬起袖子，擋住了燈光。）'), say('fox_elder', '劍士，坐下。別在喜堂裡走來走去。')], light); S.rm('l');
          S.say(蒼('這盞燈太暗了。我換個位置。'), () => { S.cam(900, 670); S.go(lamp, B[0] + 96, B[1] - 6, () => S.later(30, () => S.say([nar('（燈光照過去。地上有長者的影子、花澄的影子、小雪的影子。）'), nar('（新娘的腳邊，什麼都沒有。）'), ...蒼('……沒有影子。'), ...雪('是紙做的式神。那真的新娘，一定不在這裡。')], () => { S.clear(); S.end(); })), 1.4); }); }, { obj: null, free: 1 });
        S.say(Q.sl(q, 0), () => { dance(); tea(); light(); }); }) },
      { t: 'choice', map: 'W_R03_04', at: 'center', dx: -100, u: 'n_t_fox_elder', name: '狐族長者', pid: 'fox_elder', key: 'c3_bride', text: '要揭穿假新娘嗎？', lines: [say('fox_elder', '……老身猜到了。真正的新娘，大概被藏起來了。'), say('kuzuha', '（一個紅衣的狐巫女從屏風後走出。）現在揭穿，真新娘會有危險。可是不揭穿……'), ...蒼('跟著她，就能找到藏人的地方。')],
        opts: [{ label: '當場揭穿', v: 'reveal', lines: [say('soma', '（你一刀劃開新娘的袖子。紙片四散，一隻黑色的式神尖叫著逃走。）'), say('kuzuha', '……快追！')] },
          { label: '將計就計，跟蹤她', v: 'follow', lines: [say('kuzuha', '我用狐火在她身上做了記號。今晚，她會回到主人那裡。'), say('fox_elder', '……老身就信你們一次。')] }] }] });
  Q.add({ id: 'c3_m3', ch: 3, main: true, after: 'c3_m2', title: '契約鳥居', desc: '找出藏著真新娘的鳥居。', reward: { exp: 220, gold: 140 },
    steps: [{ t: 'cut', map: 'W_R03_05', lines: () => C('c3_bride') === 'follow' ? [say('kuzuha', '式神進了狐社……她在鳥居後面燒了一張符。'), say('soma', '（燒剩的符紙上寫著：「器棲山社。星散十二，次第拾之。」）'), ...雪('……這是寫給誰的？'), say('kuzuha', '給她的主人。道摩。')] : [say('kuzuha', '式神逃進狐社就不見了。只留下一股墨味。'), ...丸('往鳥居坂去了。')] },
      { t: 'kill', map: 'Q_night_rice', at: 'center', n: 5, foes: ['shikigami_doll', 'shikigami'], elite: '式神的護衛', text: '夜裡到月夜稻田，截下式神的護衛',
        outro: () => [{ who: '', text: '（最後一個式神倒下。護在中間的「新娘」晃了一下，整個人像紙一樣折了下去。）' }, say('soma', '……紙人。')].concat(C('c3_bride') === 'follow'
          ? [say('kuzuha', '假新娘從頭到尾都是紙紮的。符上寫的「山社」……真的新娘，還藏在契約鳥居裡。'), ...雪('鳥居那麼多，要怎麼找？'), say('kuzuha', '真的那三座，會回應狐火。')]
          : [say('soma', '（紙人的袖口裡，掉出半張燒剩的符。）'), say('soma', '（符紙上寫著：「器棲山社。星散十二，次第拾之。」）'), ...雪('……這是寫給誰的？'), say('kuzuha', '給她的主人。道摩。'), say('kuzuha', '假新娘只是誘餌。真的新娘，還藏在契約鳥居裡——真的那三座，會回應狐火。')]) },
      /* r3.847.0：五座都不標記。真的有影子、狐火往裡面飄；假的沒有影子、狐火在門口打轉。走進假的會從坡下走出來 */
      { t: 'fn', _si: 2, map: 'W_R03_07', text: '從五座鳥居裡找出真的三座', lines: [say('kuzuha', '假的東西，沒有影子。跟那個新娘一樣。')], run: (q, done) => SCENE(q, done, S => { const X = [[300, 640], [560, 690], [836, 632], [1112, 690], [1370, 640]], R = [1, 1, 1, 0, 0].map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]); let got = 0, miss = 0;
        const T9 = X.map(([x, y], i) => S.prop(OBJ('torii_true'), x, y, { wk: 1.15, shd: R[i] ? 0.5 : 0 }));
        S.every(() => { if (S.t % 26) return; X.forEach(([x, y], i) => { if (T9[i].ok) return; const k = HHY(y), a0 = Math.random() * 6.283; S.fx('fx_foeorb', 'fox', R[i] ? { x, y, size: k * 0.34, tpf: 5, loop: 4, add: 1, at: u => { const q9 = Math.min(1, u / 70); return [x + Math.cos(a0) * k * 0.5 * (1 - q9), y + k * 0.5 * (1 - q9) - k * 0.45 - q9 * k * 0.1, 0]; } }
            : { x, y, size: k * 0.34, tpf: 5, loop: 4, add: 1, at: u => [x + Math.cos(a0 + u * 0.07) * k * 0.55, y + k * 0.16 + Math.sin(a0 + u * 0.07) * k * 0.16 - k * 0.4, 0] }); }); });
        const SAY9 = ['對。', '你走路倒是不猶豫。', '老祖宗在看了。別東張西望。'];
        const go = i => { const [x, y] = X[i], H = G.H; S.rm('t' + i); H.face = x < H.x ? -1 : 1; S.smoke(H.x, H.y, 1); S.fx('fx_seal_big', 'mend', { x, y: y - HHY(y) * 0.6, size: HHY(y) * 1.4, by: 'w', tpf: 3, add: 1, tint: R[i] ? '170,210,255' : '255,170,120' });
          if (R[i]) { T9[i].ok = 1; H.x = x; H.y = y + 26; S.later(20, () => S.say([say('kuzuha', SAY9[got++])], () => { if (got >= 3) S.end(); })); return; }
          miss++; H.x = X[0][0] - 130; H.y = 690; H.face = 1; S.smoke(H.x, H.y, 1); S.later(20, () => S.say([nar('（走了幾步，又回到坡下。）'), say('kuzuha', miss === 1 ? '哦，你回來啦。' : '……我可以假裝沒看到。')], () => pt(i))); };
        const pt = i => S.pt('t' + i, X[i][0], X[i][1] + 22, '走進鳥居', () => go(i), { obj: null, free: 1 });
        S.say(Q.sl(q, 2), () => X.forEach((_, i) => pt(i))); }) }] });
  Q.add({ id: 'c3_m4', ch: 3, main: true, after: 'c3_m3', title: '九尾的考驗', desc: '鳥居深處，九尾在等。', reward: { exp: 100 },
    steps: [{ t: 'talk', map: 'W_R03_07', at: 'center', dx: -80, u: 'n_t_fox_elder', name: '狐族長者', pid: 'fox_elder', text: '在鳥居前與狐族長者會合', lines: [say('fox_elder', '真新娘就在裡面。可是守門的，是我族的老祖宗——九尾大人。'), say('fox_elder', '九尾大人不相信人類。要過去……就得讓她看看你的本事。'), say('kuzuha', '我跟你一起去。這是我族的事。')] },
      /* r3.847.0：狐火圍上來，拔不拔刀。不拔，火自己讓開；拔了，要打完才過得去（九尾打完會提） */
      { t: 'fn', _si: 'n0', map: 'W_R03_07', text: '走進最後一座鳥居', run: (q, done) => SCENE(q, done, S => { const H = G.H, c = [H.x, H.y], N = 12, W = []; let r = 5.2, md = 0; for (let i = 0; i < N; i++) { const n = S.pet('kitsunebi', c[0], c[1], 0.55, { a: 0, ph: i * 140, noSh: 1 }); n.an = i / N * 6.283; W.push(n); }
        S.every(() => { const k = HHY(c[1]); if (md === 0 && r > 1.5) r -= 0.018; if (md === 3 && r > 0.85) r -= 0.03; W.forEach(n => { if (md === 2) { n.x += n.dv * 2.2; n.a = Math.max(0, n.a - 0.012); return; } n.an += 0.006; n.x = c[0] + Math.cos(n.an) * k * r; n.y = c[1] + Math.sin(n.an) * k * r * 0.42; n.face = n.x > c[0] ? -1 : 1; n.a = Math.min(1, (n.a || 0) + 0.02); }); if (md === 0 || md === 3) { H.x = c[0]; H.y = c[1]; } });
        S.later(150, () => S.say([nar('（狐火從四面八方圍上來，一圈比一圈近。）'), say('九尾的聲音', '人類。你帶著刀，走進我的家。'), say('kuzuha', '（小聲）……別問我。這題，只能你自己答。'), { choice: [{ label: '把手從刀上移開', then: [act(() => { md = 3; })] }, { label: '拔刀', then: [act(() => { md = 4; })] }] }], () => {
          if (md === 3) { F1().c3calm = 1; G.SAVE.markDirty(); S.later(70, () => S.say([nar('（狐火燒到袖子前面，停住了。）')], () => { W.forEach(n => { n.dv = n.x > c[0] ? 1 : -1; n.face = n.dv; }); md = 2; S.later(80, () => S.say([nar('（然後一朵一朵，往兩邊讓開。）'), say('kuzuha', '……我小時候，在這裡哭了一整晚才走過去。')], () => S.end())); })); return; }
          F1().c3draw = 1; G.SAVE.markDirty(); W.forEach(n => S.drop(n)); S.fight('狐火撲了上來', [{ t: ['kitsunebi'], n: 6 }], () => S.say([say('kuzuha', '打得好。……可是她要看的，不是這個。')], () => S.end())); })); }) }],
    done() { Q.join('kuzuha'); } });
  Q.bossMod.W_R03_07 = () => C('c3_bride') === 'reveal' ? { hp: 0.85, msg: '九尾的分身少了一半' } : C('c3_bride') === 'follow' ? { hp: 1.1, msg: '九尾察覺了你的試探' } : null;
  Q.add({ id: 'c3_s_scarecrow', ch: 3, title: '會走路的稻草人', desc: '稻架農家的稻草人，晚上會自己走動。', reward: { gold: 100, exp: 90 },
    giver: { map: 'W_R03_03', at: 'west_arrival', dx: 140, u: 'n_maho', name: '農婦', pid: 'farm_wife', lines: [say('farm_wife', '我家的稻草人，每天早上都換了位置。'), say('farm_wife', '我先生說是狐狸惡作劇，可我覺得……它在找什麼。')] },
    /* r3.847.0：夜裡跟在稻草人後面，看牠在水邊等誰；靠太近牠會裝不動 */
    steps: [{ t: 'fn', _si: 0, map: 'Q_night_rice', text: '夜裡到月夜稻田，跟著稻草人', run: (q, done) => SCENE(q, done, S => { const H = G.H, k9 = HHY(620), sc = S.prop(OBJ('scarecrow'), 330, 650, { wk: 0.95, face: 1 }), BL = 'a/p/objs/item_old_gate_bell.webp'; let hop = 0, bell = null, shy = 0; H.x = 190; H.y = 690; H.face = 1;
        S.every(() => { if (sc.moving) { hop += 0.17; sc.bob = -Math.abs(Math.sin(hop)) * k9 * 0.17; if (Math.abs(Math.sin(hop)) < 0.16 && S.t % 3 === 0) S.fx('x2_core', 'fx_dust', { x: sc.x, y: sc.y, size: k9 * 0.5, by: 'w', tpf: 3, a: 0.4, layer: 'g' }); } else sc.bob = (sc.bob || 0) * 0.7; if (bell) { bell.x = sc.x + k9 * 0.4; bell.y = sc.y + 0.5; bell.bob = sc.bob - k9 * 0.5; } });
        const home = () => { S.lead(sc, [[930, 640], [700, 680]], { spd: 1.5, far: 99 }, () => { S.say([nar('（然後，牠一路搖著鈴，走回家了。）')], () => S.end()); }); };
        const give = () => { bell = S.prop(BL, sc.x, sc.y, { wk: 0.2 }); G.AU.sfx('ui'); let n = 0; const sh = S.every(() => { n++; sc.jit = Math.sin(n * 0.7) * 3; bell.jit = sc.jit; if (n % 26 === 0) G.AU.sfx('ui'); if (n > 80) { S.off(sh); sc.jit = bell.jit = 0; S.say([nar('（稻草人搖了一下手。叮。又搖了一下。叮。）')], home); } }); };
        const pond = () => { S.cam(960, 560); sc.face = 1; S.later(60, () => S.say([nar('（稻草人走到水閘邊，停了下來。牠蹲不下去，只能把手伸得長長的。）'), nar('（牠等了很久。什麼都沒有來。）')], () => { S.cam(); S.pt('g', 1040, 566, '水閘', () => { S.rm('g'); S.say([nar('（水閘的縫裡，卡著一只小鈴鐺。蒼真把它撿起來。叮的一聲。）')], () => { sc.face = -1; S.later(24, () => S.say([nar('（稻草人猛地轉過頭。）'), ...蒼('……你在等牠的主人？'), nar('（蒼真把鈴鐺掛在稻草人的手上。）')], give)); }); }, { obj: null, free: 1 }); })); };
        const look = (t, f) => () => S.later(20, () => { sc.face = -sc.face; if (t) S.say(t); });
        S.say([nar('（月光下，稻草人一跳一跳地走在田埂上。）')], () => S.lead(sc, [[500, 610, 70, look([nar('（稻草人在每個岔路口都停一下，往草叢裡看。）'), ...蒼('牠在找東西。')])], [700, 700, 70, look()], [860, 620, 60, look()], [975, 588]], { spd: 1.25, near: 1.05, far: 4.2, onNear: () => { sc.bob = 0; if (!shy++) S.say(Lx(nar('（稻草人停住了，張開手，假裝自己一直站在這裡。）'), ifp('shiro', '……裝得還挺像。'))); }, onFar: () => {} }, pond)); }) },
      { t: 'talk', map: 'W_R03_03', at: 'west_arrival', dx: 140, u: 'n_maho', name: '農婦', pid: 'farm_wife', text: '告訴農婦真相', lines: [say('soma', '稻草人底下埋著一隻小狐的鈴鐺。它每天晚上都在找主人。'), say('farm_wife', '……是那隻常來偷米的小狐吧。牠被大水沖走了。'), say('farm_wife', '我替它立個小墳。稻草人……就讓它繼續守著吧。')] }] });
  /* r3.848.0：停在田邊的迎親隊（截下式神護衛那一步） */
  DECO({ map: 'Q_night_rice', when: () => { const s = (G.SAVE.data.qs || {}).c3_m3; return !!(s && !s.done && s.s === 1); }, who: [['n_fox_lantern', '提燈狐', 268, 606, ['……前、前面有東西。', '燈還亮著。我有好好拿著。']], ['n_fox_parasol', '撐傘狐', 336, 612, ['表姐還在等我們。']], ['n_fox_lantern', '提燈狐', 200, 604, ['劍士，拜託你了。']], ['n_a_fox', '隨行狐', 304, 650, null], ['n_a_fox', '隨行狐', 390, 636, null]] });
  DECO({ map: 'Q_night_rice', when: () => Q.isDone('c3_s_scarecrow'), props: [[OBJ('scarecrow'), 975, 588, { wk: 0.95 }], ['a/p/objs/item_old_gate_bell.webp', 1012, 588.5, { wk: 0.2, bob: -46 }]] });
  Q.add({ id: 'c3_s_dance', ch: 3, title: '狐嫁祭的舞', desc: '花澄想在祭典上跳完整的狐舞。', reward: { gold: 120, exp: 100, mat: { cloth: 3 } },
    giver: { map: 'hub_city', at: 'center', dx: 120, dy: -50, u: 'n_hanasumi', name: '花澄', pid: 'hanasumi', need: () => Q.isDone('c3_m1'), lines: [say('hanasumi', '狐舞的最後一段，只有狐族的人會跳。'), say('hanasumi', '你能幫我問問狐族長者，最後一段是什麼樣子嗎？')] },
    steps: [{ t: 'talk', map: 'W_R03_01', at: 'center', u: 'n_t_fox_elder', name: '狐族長者', pid: 'fox_elder', text: '向狐族長者請教', lines: [say('fox_elder', '最後一段……是新娘回頭看娘家的那一眼。'), say('fox_elder', '舞跳得再好，那一眼沒有不捨，就不是狐舞。')] },
      { t: 'talk', map: 'hub_city', at: 'center', dx: 120, dy: -50, u: 'n_hanasumi', name: '花澄', pid: 'hanasumi', text: '回城陪花澄練舞', lines: [say('hanasumi', '……回頭看娘家的那一眼。'), say('hanasumi', '我懂了。謝謝你。祭典那天，你一定要來看。')],
        /* r3.847.0：陪她練，選一種回頭；狐嫁祭和〈最後一段路〉照選的跳 */
        play: (q, nx) => { const st = q.steps[1], L = typeof st.lines === 'function' ? st.lines() : st.lines, i = Math.max(1, L.findIndex(l => /知道自己在看誰/.test(l.text || ''))), hn = () => G.NPC.find(n => n.name === '花澄' && n.un), mv = (a, f) => act(() => { const n = hn(); if (n && n.un.act[a]) { n.act = a; n.ms = 0; n.st = 'act'; } if (n && f) n.face = f; }), set = v => act(() => { const f = F1(); f.c3dance = v; f['c3dance_' + v] = 1; G.SAVE.markDirty(); });
          G.DLG.start(L.slice(0, i).concat([say('hanasumi', '可是「捨不得」，要怎麼回頭才對？你站那邊，當她娘家。'), ...蒼('……我？'), { choice: [
            { label: '捨不得地回頭', then: [mv('fan_dance'), nar('（花澄回過頭，停了很久。）'), say('hanasumi', '……不行，我自己快哭了。'), say('hanasumi', '就這個。'), set('long')] },
            { label: '笑著回頭', then: [mv('fan_dance'), nar('（花澄回頭一笑。）'), say('hanasumi', '這樣？'), ...蒼('……娘家會放心。'), say('hanasumi', '那就這個！'), set('smile')] },
            { label: '不回頭', then: [mv('adjust_sleeve'), nar('（花澄往前走，沒有回頭，只有袖子往後揚了一下。）'), say('hanasumi', '……不是不想看。是看了，就走不掉了。'), set('none')] }] }], L.slice(i)), nx); } }] });
  Q.add({ id: 'c3_s_kota', ch: 3, title: '小太的賀禮', desc: '小太想送狐族新娘一份賀禮。', reward: { exp: 90 },
    giver: { map: 'W_R01_01', at: 'home_stand', dx: 60, u: 'n_renta', name: '小太', pid: 'kota', need: () => Q.isDone('c3_m1'), lines: [say('kota', '蒼真哥哥！聽說狐狸要嫁女兒？'), say('kota', '我想送她這個——我自己雕的竹蜻蜓。上次鎌鼬救了我，狐狸也是妖怪的朋友吧？')] },
    steps: [{ t: 'talk', map: 'W_R03_04', at: 'center', dx: 100, u: 'n_t_fox_elder', name: '狐族長者', pid: 'fox_elder', text: '把竹蜻蜓交給狐族', lines: [say('fox_elder', '人類的孩子……送給狐的賀禮？'), say('fox_elder', '（長者把竹蜻蜓收進懷裡，笑了。）告訴那孩子，狐族記住他了。')] }] });
  Q.add({ id: 'c3_s_medicine', ch: 3, title: '北線送藥', desc: '蓬庵要把藥送到杉林驛站。', reward: { gold: 140, exp: 160, mat: { herb: 3 } },
    giver: { map: 'hub_city', at: 'center', dx: -220, dy: 30, u: 'n_hoan', name: '蓬庵', pid: 'hoan', need: () => F().ch3, lines: [Q.say('hoan', '杉林驛站有人染了風寒。'), Q.say('hoan', '路上的杉林古道最近不太平，年輕人，幫老夫送一趟。')] },
    steps: [{ t: 'kill', map: 'Q_road_cedar', at: 'center', n: 5, foes: ['sanzoku', 'bandit_knife'], text: '清除杉林古道的山賊' },
      { t: 'talk', map: 'Q_post_nikko', at: 'center', dx: 100, u: 'n_fuyuno', name: '驛站的老闆娘', text: '把藥送到杉林驛站', lines: [Q.say('landlady', '蓬庵大夫的藥！太好了！'), Q.say('landlady', '最近往北的客人，都說杉影金稻那邊夜裡有狐火。你們小心。')] }] });
  Q.add({ id: 'c3_b_gift', ch: 3, boss: true, postBoss: true, title: '九尾的回禮', desc: '九尾託你把回禮送到兩岸城與共岸。', reward: { gold: 180, exp: 180, item: [3, 2] },
    giver: { map: 'W_R03_05', at: 'center', u: 'n_t_fox_elder', name: '狐族長者', pid: 'fox_elder', need: () => F().boss_W_R03_07, lines: [say('fox_elder', '九尾大人說，這次欠了人類一份情。'), say('fox_elder', '這兩盒回禮，一盒給城裡的景綱，一盒給共岸的河童。狐族的禮數，不能少。')] },
    steps: [{ t: 'talk', map: 'hub_city', at: 'gate', dx: 40, u: 'n_kagetsuna', name: '景綱', pid: 'kagetsuna', text: '把回禮送到景綱手上', lines: [say('kagetsuna', '狐族的禮？……我當城代十年，第一次收到。'), say('kagetsuna', '替我謝謝他們。……人和妖，也許真的能好好相處。')] },
      { t: 'talk', map: 'W_R02_05', at: 'west_arrival', dx: 120, u: 'n_t_kappa_mentor', name: '河童長者', pid: 'kappa_elder', text: '把回禮送給河童長者', lines: [say('kappa_elder', '狐狸送禮給河童？天要下紅雨了。'), say('kappa_elder', '……收下了。下次狐狸過河，我們不收過路費。')] }],
    done() { F().foxFriend = 1; } });

  /* ======================= 第四章 ======================= */
  Q.add({ id: 'c4_m1', ch: 4, main: true, title: '受困的工人', desc: '雷原的工棚裡，還有工人沒逃出來。', reward: { exp: 240, gold: 150 }, need: () => F().ch4,
    steps: [{ t: 'talk', map: 'W_R04_01', at: 'center', u: 'n_p_heihachi', name: '平八', pid: 'heihachi', text: '在運鐵山道找到倖存者', lines: [say('heihachi', '你、你是城裡來的？'), say('heihachi', '井打穿的那天，地底下噴出雷，工棚整個燒起來。還有四個人困在裡面！'), say('hayate', '雷脈亂竄，我飛不進去。只能用走的了。')] },
      { t: 'kill', map: 'W_R04_03', at: 'center', n: 6, foes: ['enemy_raiju', 'muraiju'], text: '清除工棚周圍的雷獸幼獸' },
      { t: 'gather', map: 'W_R04_03', text: '救出困住的工人', spots: [{ at: 'west_arrival', dx: 160, label: '倒塌的棚子' }, { at: 'center', dx: -120, label: '木箱下' }, { at: 'center', dx: 160, label: '燒焦的門' }, { at: 'east_arrival', dx: -140, label: '水桶後' }] }] });
  Q.add({ id: 'c4_m2', ch: 4, main: true, after: 'c4_m1', title: '鎮雷符', desc: '天狗長者說，只有修驗者的鎮雷符能壓住雷脈。', reward: { exp: 240, gold: 120 },
    steps: [{ t: 'talk', map: 'W_R04_04', at: 'center', u: 'n_t_tengu_elder', name: '天狗長者', pid: 'tengu_elder', text: '在雷原水井見天狗長者', lines: [say('tengu_elder', '颯，信送到了？很好。'), say('tengu_elder', '雷脈是古代立約時釘下的。井打穿了，釘子鬆了。'), say('tengu_elder', '要釘回去，得有鎮雷符。神社的僧人澄岳，懂得畫。')] },
      { t: 'talk', map: 'hub_shrine', at: 'hall_stand', dx: 80, u: 'n_chogaku', name: '澄岳', pid: 'chogaku', text: '回神社請澄岳畫符', lines: [say('chogaku', '鎮雷符？……三十年沒人求過了。'), say('chogaku', '貧僧可以畫，但需要雷原的「雷紋石」做墨。'), ...雪('雷紋石……我在夢裡見過。在深山的赤壁上，有一座小祠。')] },
      { t: 'kill', map: 'Q_mountain_cedar', at: 'center', n: 5, foes: ['muraiju', 'enemy_raiju'], text: '穿過巨杉山嶺', cutAt: /霧氣從杉樹間掠過/ },
      { t: 'look', map: 'Q_mountain_redcliff', at: 'center', label: '赤壁的雷紋石', text: '在赤壁棧道的小祠旁找雷紋石', lines: [say('soma', '（石頭表面浮著細細的雷紋，摸上去，指尖發麻。）'), ...丸('這東西……在叫。')] },
      { t: 'talk', map: 'hub_shrine', at: 'hall_stand', dx: 80, u: 'n_chogaku', name: '澄岳', pid: 'chogaku', text: '把雷紋石交給澄岳', lines: [say('chogaku', '（澄岳磨墨、落筆，一張符一口氣寫成。）'), say('chogaku', '拿去。記住——符只能壓，不能消。真正的問題，是那口井。')] }] });
  Q.add({ id: 'c4_m3', ch: 4, main: true, after: 'c4_m2', title: '三個雷脈閥', desc: '在雷鳴高原貼符，關掉雷脈閥。', reward: { exp: 260, gold: 160 },
    /* r3.796.0：三個雷脈閥一個一個貼符守住（左→右→中），符燒完落雷關閥；雷獸撲符、陣邊有落雷預警打敵人（356 ritual 無施法者＋雷擊） */
    steps: [{ t: 'fn', map: 'W_R04_05', at: 'center', text: '守住鎮雷符', run: (q, done) => { const V = () => (G.PROPS && G.PROPS.valves && G.PROPS.valves()) || [], F2 = () => G.SAVE.data.flags;
      const go = i => { const v = V()[i]; if (!G.QSTAGE || !v) return done(); const N = ['一', '二', '三'][i];
        G.QSTAGE.ritual({ map: 'W_R04_05', caster: false, p: [v.x, v.y + 34], dur: 22, foes: ['enemy_raiju', 'naruikazuchi'], maxN: 4, every: 300, elite: i === 2, dist: 360, sigil: 'fx_sigil_raiden', tint: '255,226,140', sigK: 0.8, sigA: 0.6, cam: 1.7, bolts: 130, marks: [50], shards: false, inflow: false, fin: 'bolt',
          sfx: ['b_gd_eqfx', 'fx_thunder_hit', '255,230,150', 0.9], title: '守住鎮雷符（' + N + '／三）', sub: '符燒完之前，別讓雷獸撲上去', barLabel: '鎮雷符', doneTitle: '雷脈閥關上了（' + N + '／三）', voice: 'hayate',
          lines: { near: '雷獸撲向符了！快把牠們引開', hit: '符被撞歪了！', 50: i === 0 ? { who: 'hayate', text: '燒一半了！雷脈在往回縮！' } : i === 1 ? { who: 'hayate', text: '這個也快了！' } : { who: 'hayate', text: '最後一個……撐住！' } },
          intro: i === 0 ? [say('hayate', '符貼上了！可是雷獸全被引過來了！'), ...蒼('撐住，等符燒完。')] : null,
          onSeal: () => { F2().c4valve = i + 1; G.SAVE.markDirty(); if (G.PROPS && G.PROPS.build) G.PROPS.build(); } }, () => i < 2 ? G.STORY.later(40, () => go(i + 1)) : done()); };
      go(Math.min(2, G.SAVE.data.flags.c4valve || 0)); } },
      { t: 'choice', map: 'W_R04_05', at: 'center', dx: -100, u: 'n_p_heihachi', name: '平八', pid: 'heihachi', key: 'c4_well', text: '雷井要怎麼處理？', lines: [say('heihachi', '符壓住了。可是那口井……'), say('heihachi', '封了井，礦場就沒了。我們幾百個人，要靠什麼吃飯？'), say('tengu_elder', '不封，雷脈遲早再破。下一次，就不只是工棚。')],
        opts: [{ label: '封井', v: 'seal', lines: [say('heihachi', '……好吧。命比飯碗重要。'), say('tengu_elder', '明智的選擇。')] },
          { label: '把雷脈改道，礦場繼續開', v: 'divert', lines: [say('tengu_elder', '改道？……可以做，但雷會往別處去。'), say('heihachi', '只要能開工，我們什麼都願意做！')] }] }] });
  Q.add({ id: 'c4_m4', ch: 4, main: true, after: 'c4_m3', title: '雷獸', desc: '雷脈的源頭，有一頭發狂的雷獸。', reward: { exp: 100 },
    steps: [{ t: 'goto', map: 'W_R04_07', text: '前往海崖神池', lines: [say('hayate', '……那不是普通的雷獸。'), say('hayate', '牠身上釘著七根鐵釘。是誰把牠釘在這裡的？'), ...雪('古代的人。……為了封住雷。')] }],
    done() { Q.join('hayate'); } });
  Q.bossMod.W_R04_07 = () => C('c4_well') === 'seal' ? { hp: 0.9, msg: '封井後，雷獸的雷弱了' } : C('c4_well') === 'divert' ? { atk: 1.15, msg: '改道的雷脈全灌進了雷獸身上' } : null;
  Q.add({ id: 'c4_s_letter', ch: 4, title: '平八的家書', desc: '平八想把平安的消息帶給城裡的家人。', reward: { gold: 100, exp: 120 },
    giver: { map: 'W_R04_01', at: 'center', u: 'n_p_heihachi', name: '平八', pid: 'heihachi', need: () => Q.isDone('c4_m1'), lines: [say('heihachi', '我娘在城裡等我。她一定以為我死了。'), say('heihachi', '能不能……幫我把這封信送給她？')] },
    steps: [{ t: 'talk', map: 'hub_city', at: 'east_arrival', dx: -160, u: 'n_p_sayuri', name: '小百合', pid: 'sayuri', text: '把信送到城裡', lines: [say('sayuri', '這是……平八的字！'), say('sayuri', '（她把信貼在胸口，哭了出來。）'), say('sayuri', '謝謝你……我這就去神社，替他點一盞平安燈。')] }] });
  Q.add({ id: 'c4_s_feather', ch: 4, title: '白色的羽毛', desc: '颯在找一根白色的羽毛。', reward: { exp: 140 },
    giver: { map: 'W_R04_04', at: 'center', dx: 100, u: 'n_t_tengu_elder', name: '天狗長者', pid: 'tengu_elder', need: () => Q.isDone('c4_m2'), lines: [say('tengu_elder', '颯在找一根白羽，說是他師父留下的。'), say('tengu_elder', '那孩子嘴上不說，其實每天都在找。……聽說，羽毛落在了神社的後山。')] },
    steps: [{ t: 'look', map: 'Q_field_seal_forest', at: 'center', label: '白羽', text: '到神社後山找白羽', lines: [say('soma', '（一根比雪還白的長羽，插在封印石旁的土裡。）'), say('hayate', '……找到了。'), say('hayate', '師父說，羽毛落在哪裡，那裡就是該守的地方。……原來是這裡。')] },
      /* r3.842.0：颯沒同行時，回神社交給他（原本撿到就結束，羽毛一直沒交出去） */
      { t: 'talk', map: 'hub_shrine', at: 'center', dx: 120, u: null, name: '颯', pid: 'hayate', text: '把白羽交給颯', skip: () => !!(G.PARTY && G.PARTY.list && G.PARTY.list.some(m => m.id === 'hayate')),
        lines: [say('soma', '在後山找到的。是你師父的羽毛吧。'), say('hayate', '……找到了。原來落在後山。'), say('hayate', '師父說，羽毛落在哪裡，那裡就是該守的地方。'), say('soma', '你總算肯停下來，看清楚一個地方了。'), say('hayate', '別笑。這回真不是要跟你比快。')] }] });
  Q.add({ id: 'c4_s_valley', ch: 4, title: '回音試煉', desc: '天狗長者想看看你在谷底能撐多久。', reward: { gold: 160, exp: 200, item: [4, 2] },
    giver: { map: 'W_R04_04', at: 'center', dx: -120, u: 'n_t_tengu_elder', name: '天狗長者', pid: 'tengu_elder', need: () => Q.isDone('c4_m2'), lines: [Q.say('tengu_elder', '深山裡有一座谷底盆地，聲音會回來三次。'), Q.say('tengu_elder', '天狗的孩子都在那裡修行。你也去試試。')] },
    steps: [{ t: 'hold', map: 'Q_mountain_valley', at: 'center', sec: 40, waves: 3, n: 4, foes: ['muraiju', 'naruikazuchi'], text: '在谷底撐過三波', label: '谷底中央' },
      { t: 'talk', map: 'W_R04_04', at: 'center', dx: -120, u: 'n_t_tengu_elder', name: '天狗長者', pid: 'tengu_elder', text: '回報天狗長者', lines: [Q.say('tengu_elder', '撐過了？'), Q.say('tengu_elder', '……颯第一次去，哭著跑回來。這話你別告訴他。')] }] });
  Q.add({ id: 'c4_s_tools', ch: 4, title: '岩藏的鐵料', desc: '城裡的鍛冶岩藏等著雷原的鐵。', reward: { gold: 160, exp: 100, item: [4, 2] },
    giver: { map: 'hub_city', at: 'center', dx: 300, u: 'n_p_iwakura', name: '岩藏', pid: 'iwakura', need: () => Q.isDone('c4_m3'), lines: () => [say('iwakura', '雷原的事我聽說了。'), C('c4_well') === 'divert' ? say('iwakura', '礦場還開著？太好了！幫我去山道把那批鐵料扛回來！') : say('iwakura', '礦場封了……不過山道上還留著最後一批鐵料。幫我扛回來吧。')] },
    /* r3.849.0：護著小六的鐵車下山，路上被搶兩次 */
    steps: [{ t: 'fn', map: 'W_R04_01', at: 'east_arrival', text: '護送鐵車下山', lines: [say('小六', '鐵都綁好了。這條路，我閉著眼睛都會推。'), say('小六', '……今天不敢閉。'), ...蒼('你推你的。前面我看。')], run: (q, done) => G.QSTAGE ? G.QSTAGE.convoy({ map: 'W_R04_01', path: ['east_arrival', 'center', 'west_arrival'], speed: 0.72, title: '護送鐵車', sub: '跟著車走，別讓人靠近', barLabel: '鐵車', failTitle: '鐵車被搶走了', hitOrb: ['x2_core', 'fx_dust'], doneToast: '鐵車到了',
          members: [{ u: 'n_handcart_porter', name: '', off: 0, dy: 0 }, { u: 'n_jinpei', name: '小六', pid: 'koroku', off: 1.25, dy: 4, lead: 1 }], sfx: ['x2_core', 'fx_dust', undefined, 1.0], intro: Q.sl(q, 0),
          ambush: [{ at: 0.3, n: 4, foes: ['nobushi', 'bushi'], side: 'front', dist: 330, title: '山賊攔路', sub: '別讓他們碰到車', dlg: [say('山賊', '車留下！人可以走！'), say('小六', '不行！這是岩藏師傅等了半個月的！')] }, { at: 0.64, n: 5, foes: ['nobushi', 'yaribushi', 'bushi'], side: 'back', dist: 330, title: '後面也來了', sub: '回頭擋住', line: '後面！後面也有！', elite: '山賊頭' }],
          lines: { wait: '你別走太快啊！', low: '繩子要斷了！' }, outro: [say('小六', '一塊都沒少。我數了三次。'), say('小六', '下次換你推，我坐上面。')] }, done) : done() },
      { t: 'talk', map: 'hub_city', at: 'center', dx: 300, u: 'n_p_iwakura', name: '岩藏', pid: 'iwakura', text: '把鐵料交給岩藏', lines: () => [say('iwakura', '好鐵！'), C('c4_well') === 'divert' ? say('iwakura', '帶著雷的鐵……這能打出會放電的刀。下次來，我給你看。') : say('iwakura', '最後一批了。以後，得從別的地方找鐵了。')] }],
    done() { if (C('c4_well') === 'divert') F().thunderSmith = 1; } });
  MATE({ name: '小六', pid: 'koroku', u: 'n_jinpei', maps: ['hub_city'], when: () => STP('c4_s_tools') === 1 });
  Q.add({ id: 'c4_b_guard', ch: 4, boss: true, postBoss: true, title: '雷原巡守', desc: '雷獸請你一起巡視雷原，收集散落的雷紋石。', reward: { gold: 200, exp: 220, mat: { jade: 2 } },
    giver: { map: 'W_R04_07', at: 'west_arrival', dx: 160, u: null, name: '雷獸', pid: 'raiju', need: () => F().boss_W_R04_07, lines: [say('raiju', '（拔掉鐵釘的雷獸，安靜地伏在神池邊。）'), say('raiju', '……人類。你拔了釘子。'), say('raiju', '雷原上散了幾顆我的雷紋石。撿回來，我替你守這片地。')] },
    /* r3.849.0：三顆石頭各引來不同的雷獸；打到牠們肯走就好，不會死 */
    steps: [{ t: 'fn', map: 'W_R04_05', at: 'center', text: '撿回三顆雷紋石', lines: [], run: (q, done) => SCENE(q, done, S => { let n = 0; const note = () => { S.z.note = '雷紋石　' + n + '／3'; }, one = () => { n++; note(); if (n >= 3) S.later(30, () => S.end()); }, k = HHY(600);
        const rock = (x, y, wk) => { const p = S.prop(OBJ('thunder_rock'), x, y, { wk }); let t = Math.random() * 99; S.every(() => { if (p.off || ++t % 70) return; S.fx('b_raiju', 'raijuo_electric_burst', { x: x + (Math.random() - 0.5) * 20, y: y - k * wk * 0.45, size: k * wk * 1.2, by: 'w', tpf: 3, add: 1, a: 0.8 }); }); return p; }, take = p => { p.off = 1; S.drop(p); S.smoke(p.x, p.y, 0.5); };
        const A = rock(236, 690, 0.46), B = rock(850, 740, 0.5), D = rock(1430, 690, 0.8), big = S.pet('muraiju', 1490, 678, 1.7, { lie: 1, face: -1 });
        S.pt('a', 236, 704, '會嗡嗡響的石頭', () => { S.rm('a'); let i = 0; const f = S.every(() => { A.jit = Math.sin(++i * 0.9) * 2; if (i < 40) return; S.off(f); A.jit = 0; const Y = [[150, 620], [350, 700], [260, 610]].map(([x, y]) => S.pet('enemy_raiju', x, y, 0.42)); S.say([nar('（三隻小雷獸從草裡探出頭，毛全都豎著。）'), ...蒼('這不是玩具。')], () => { Y.forEach(p => S.drop(p)); S.drive('小雷獸', '打到牠們肯走就好', Y.map(p => ({ t: 'enemy_raiju', k: 0.45, hp: 0.7, at: [p.x, p.y] })), () => S.say([nar('（牠們跑掉了。跑兩步，又回頭看一眼。）')], () => { take(A); one(); })); }); }); }, { obj: null, free: 1 });
        S.pt('b', 850, 754, '燙手的石頭', () => { S.rm('b'); S.fx('b_raiju', 'raijuo_electric_burst', { x: 850, y: 710, size: k * 1.4, by: 'w', tpf: 3, add: 1 }); S.sky({ night: 1 }); S.later(40, () => S.say([nar('（石頭一拿起來，天就暗了。）')], () => { const Y = [[620, 600], [1080, 610], [700, 760], [1010, 760]].map(([x, y]) => S.pet('enemy_raiju', x, y, 0.82)); S.later(24, () => S.say(蒼('……你們也來找這個？'), () => { Y.forEach(p => S.drop(p)); S.drive('一群雷獸', '打到牠們肯走就好', Y.map(p => ({ t: 'enemy_raiju', k: 0.85, at: [p.x, p.y] })), () => { S.sky({}); S.say([nar('（牠們退到高處，坐了下來，看你把石頭包好。）')], () => { take(B); one(); }); }); })); })); }, { obj: null, free: 1 });
        S.pt('c', 1430, 706, '壓著爪子的石頭', () => { S.rm('c'); S.say([nar('（石頭底下，露出一隻很大的爪子。）'), ...蒼('……抱歉。吵醒你了。')], () => { S.drop(big); G.SC.shake = 8; S.drive('很大的雷獸', '打到牠肯走就好', [{ t: 'muraiju', k: 1.6, hp: 2.2, at: [1450, 690] }], p => { S.later(30, () => S.say([nar('（牠打了個呵欠，把石頭往你這邊推了一下。）')], () => { if (p) { p.lie = 1; } D.x -= 26; S.later(24, () => { take(D); one(); }); })); }, { stay: 1 }); }); }, { obj: null, free: 1 });
        S.say(Q.sl(q, 0), note); }) },
      { t: 'talk', map: 'W_R04_07', at: 'west_arrival', dx: 160, name: '雷獸', pid: 'raiju', text: '把雷紋石還給雷獸', lines: [say('raiju', '……三顆。還差一顆，在天上。'), say('raiju', '那一顆，被雷神大人帶走了。你若有一天上了天，替我問一聲好。')] }] });
})();
