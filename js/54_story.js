/* ==========================================================================
 * 神諭之地 — 54_story.js
 * 版本    : r3.897.0  (2027-01-03)　鐵心磨刀石重排：第一次只看刀、交石頭給鐵心本人、刀只給一次、鍛冶舖只開一次；野外圖看板精英與討伐不再被清掉或出不來；任務牌子一直在要找的人頭上；不撓、剛勁、療傷、五行數值修正
 * 舊版    : r3.894.0  (2027-01-03)　新手教學重做（五個人、選單教學、白丸陪練、鐵心強化）；任務追蹤全部任務共用一套指路；劇情走位被擋住時直接走過去；河童改用水妖叫聲
 * 舊版    : r3.889.0  (2027-01-02)　對話、閒聊、站在地圖上的人、物件圖全部用編號對應（半身像不再用名字找）；補人物與物件編號，發佈前檢查漏編號；妖怪與夥伴音效加大、音效大小改在最後輸出調；馬牛不能穿過；宙斯影子；妖怪村樹根；石像之庭三人與碎石；同行的人在場時任務說不到話修好
 * 舊版    : r3.887.0  (2027-01-01)　劇情人物都是居民：會走動、互相聊天、跟蒼真一來一往；同一個人不再出現兩個；人會找路，不走到水面、不穿過房子；河岸町可走範圍重做
 * 舊版    : r3.886.0  (2027-01-01)　四種結局與終章結局改成到各地實際演出、夥伴信物八件與晚上的小劇情、介面省電、第一章光柱拿掉、白丸休息一定在神社
 * 舊版    : r3.885.0  (2027-01-01)　所有人都會走動、開場不再衝到面前、名牌跟人不重疊、頭目兩段狂暴與免疫冰凍、招式警戒重做、全部招式音效與擊退、留守夥伴、神社守城戰、五個小任務
 * 說明    : 第 1～8 章主線、後日談、支線、回訪
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *            540　54_story_a
 *            550　54_story_b
 *            560　54_story_c
 * ========================================================================== */

/* ■ 54_story_a
 * 說明    : 第一～四章：主線任務鏈（封印門條件）、抉擇與後果、支線、頭目委託、回訪。
 *           第一章主線沿用 06_story_ch1 的劇本；這裡補支線、委託與後日談。
 * 依賴    : 53_quest（G.QST）、52_hub。
 */
G.MOD(540, '54_story_a', (function () {
  'use strict';
  const Q = G.QST, say = Q.say, act = Q.act, F = G.FN.flags, C = G.FN.choice;
  const T = (who, ...ls) => ls.map(l => say(who, l));
  const 蒼 = (...l) => T('蒼真', ...l), 雪 = (...l) => T('小雪', ...l), 丸 = (...l) => T('白丸', ...l);

  /* r3.843.0：任務現場（356 G.QSTAGE.scene）、台詞過濾（Q.Lx）、那位夥伴同行才說的話（ifp） */
  const nar = t => say('', t), ifp = Q.ifp, Lx = Q.Lx, OBJ = G.FN.objImg, SCENE = (q, done, run, o) => G.QSTAGE ? G.QSTAGE.scene(Object.assign({ q, done }, o || {}), run) : done();
  const HHY = G.FN.hhAt;
  const DECO = d => { const go = () => (G.QSTAGE && G.QSTAGE.DECO ? G.QSTAGE.DECO.push(d) : setTimeout(go, 60)); go(); };   /* 做完以後留在地圖上的東西 */

  /* r3.849.0：跨圖同行的人（356 mate）、任務走到第幾步、任務裡的選擇 */
  const MATE = o => { const m = { h: { q: [], get n() { return m.r && m.r.h.n; }, set n(v) { } }, get hold() { return m.r ? m.r.hold : 0; }, set hold(v) { if (m.r) m.r.hold = v; } }, go = () => { if (!(G.QSTAGE && G.QSTAGE.mate)) return G.WAIT(go, 60); m.r = G.QSTAGE.mate(o); }; go(); return m; };
  const STP = id => { const s = G.SAVE.data && G.SAVE.data.qs && G.SAVE.data.qs[id]; return s && !s.done ? s.s : -1; };

  /* ======================= 第一章 ======================= */
  /* 第一章小雪留在神社，不跟著走：外面的話由白丸說（白丸在休息就由蒼真自己說） */
  const 丸真 = (w, s) => (G.PARTY && G.PARTY.slots && G.PARTY.slots().includes('shiro') ? say('shiro', w) : say('soma', s));
  /* ---------- r3.843.0　採藥的獸徑：分辨腳印 → 找到赤鬼過夜的地方 → 陪阿絹綁布條（原本是「打倒 8 隻」） ---------- */
  const TRAIL = 'E01_1', TIES = [[430, 560], [860, 540], [1290, 560]];
  Q.add({ id: 'c1_s2_a', ch: 1, self: 1, title: '採藥的獸徑', desc: '採藥要走的獸徑，夜裡有東西在走動。', reward: { exp: 200, gold: 150 }, mig: { v: 1, m: [0, 2] },
    giver: { map: 'W_R01_01', at: 'center', dx: 220, u: 'n_p_kinu', name: '阿絹', pid: 'okinu', need: () => !F().s2a_1, lines: [...G.LN('c1_s2_a.1'), ...蒼('我去看腳印。是鬼的話，我把牠們趕走。')] },
    steps: [{ t: 'fn', _si: 'n0', map: TRAIL, text: '看獸徑上的腳印，找出赤鬼往哪裡去', run: (q, done) => SCENE(q, done, S => { let n = 0;
        const seen = id => () => { S.rm(id); if (++n >= 3) S.later(10, pick); };
        const pick = () => S.ask([丸真('三種腳印，往三個方向。……你說，跟哪一個？', '（三種腳印，往三個方向。該跟哪一個？）')], [
          ['兩個半圓的腳印', [丸真('那是鹿。跟過去只會看到屁股。鬼的腳印，是三根腳趾那種。', '……不對，這是鹿。鬼的腳印，是三根腳趾那種。')], false],
          ['前面有爪子的腳印', Lx(丸真('熊。味道都淡了，早就走遠了。鬼的腳印，是三根腳趾那種。', '……不對，這是熊。鬼的腳印，是三根腳趾那種。')), false],
          ['三根腳趾的腳印', 蒼('就是這個。跟上去。'), true]], () => S.end());
        S.pt('a', 470, 590, '地上的腳印', () => S.say([...G.LN('c1_s2_a.2'), 丸真('鹿。……牠怕得很，一路沒停。', '是鹿。牠也怕，跑得很急。')], seen('a')), { obj: 'img:obj_prints_deer', free: 1 });
        S.pt('b', 860, 700, '樹下的腳印', () => S.say(G.LN('c1_s2_a.3'), seen('b')), { obj: 'img:obj_prints_beast', free: 1 });
        S.pt('c', 1230, 600, '很大的腳印', () => S.say(G.LN('c1_s2_a.4'), seen('c')), { obj: 'img:obj_prints_oni_big', free: 1 }); }) },
      { t: 'fn', _si: 0, map: TRAIL, text: '趕走過夜的赤鬼', run: (q, done) => SCENE(q, done, S => { S.prop(OBJ('oni_nest'), 1330, 640);
        S.say(G.LN('c1_s2_a.5'), () => S.fight('趕走過夜的赤鬼', [{ t: ['akaoni'], n: 3 }, { t: ['akaoni', 'onichochin'], n: 4 }], () => S.end())); }) },
      { t: 'talk', _si: 1, map: 'W_R01_01', at: 'center', dx: 220, u: 'n_p_kinu', name: '阿絹', pid: 'okinu', text: '告訴阿絹獸徑可以走了', lines: G.LN('c1_s2_a.6') },
      { t: 'fn', _si: 'n1', map: TRAIL, text: '陪阿絹在獸徑上綁布條', run: (q, done) => SCENE(q, done, S => { const h = S.who('n_p_kinu', '阿絹', 260, 600, { pid: 'okinu' }), L = ['這裡綁一條，霧大的時候才看得到路。', '這棵樹下有當歸。……你別踩。', '最後一條。以後大家照著布條走就好。']; S.follow(h, true); let i = 0;
        const next = () => { if (i >= 3) return S.say(G.LN('c1_s2_a.7'), () => S.end()); const [x, y] = TIES[i];
          S.pt('t', x, y + 26, '綁布條', () => { S.rm('t'); S.follow(h, false); S.walk(h, x - 34, y + 8, () => { S.prop(OBJ('trail_marker'), x, y); S.smoke(x, y, 0.6); S.say([say('okinu', L[i])], () => { i++; S.follow(h, true); next(); }); }, 1.6); }, { obj: null, free: 1 }); };
        next(); }) }] });
  DECO({ map: TRAIL, when: () => Q.isDone('c1_s2_a'), props: TIES.map(([x, y]) => [OBJ('trail_marker'), x, y]), who: [['n_p_kinu', '阿絹', 720, 560, ['照著布條走，就不會迷路。', '今天採到好多當歸。……謝謝你那天陪我走。'], { pid: 'okinu' }]] });

  /* ---------- r3.843.0　多吉的工具箱：搬到水車工坊；三件工具三種拿法 → 照順序修 → 水車真的轉 ---------- */
  const MILL = 'W_R01_02';
  Q.add({ id: 'c1_s2_b', ch: 1, self: 1, title: '多吉的工具箱', desc: '木匠多吉修水車修到一半，被赤鬼嚇跑了。', reward: { exp: 176, gold: 128 }, mig: { v: 1, m: [0, 2] },
    giver: { map: MILL, at: [1290, 470], u: 'n_t_human_carrier', name: '木匠多吉', lines: G.LN('c1_s2_b.1') },
    steps: [{ t: 'fn', _si: 0, map: MILL, text: '找回鑿子和墨斗', run: (q, done) => SCENE(q, done, S => { S.who('n_t_human_carrier', '木匠多吉', 1290, 470, { face: -1 }); let got = 0, hit = 3; const one = () => { if (++got >= 2) S.later(20, () => S.end()); };
        S.pt('f', 820, 452, '倒下的籬笆', () => { if (hit === 3) { hit = 2; return S.say(Lx(nar('（鑿子卡在兩根竹子中間，拔不出來。）'), 蒼('先把籬笆劈開。'), ifp('shiro', '……輕一點。那把鑿子比你的刀還老。')), () => S.cut(820, 452, 0.3)); }
          S.cut(820, 452, 0.3); if (--hit > 0) return; S.rm('f'); S.smoke(820, 452, 1.4); S.later(16, () => S.say(G.LN('c1_s2_b.2'), one)); }, { obj: 'img:obj_fence_chisel', free: 1 });
        /* 墨斗在水道上漂：沖到水車底下就從上游再漂一次 */
        const X0 = 1152, X1 = 1288, ink = S.prop(OBJ('ink_tool'), X0, 402); let said = 0, took = 0;
        const m = S.pt('k', X0, 418, '墨斗', () => { took = 1; S.rm('k'); S.drop(ink); S.say(G.LN('c1_s2_b.3'), one); }, { obj: null, free: 1 });
        S.every(() => { if (took) return; ink.x += 0.3; ink.bob = Math.sin(S.t * 0.12) * 2; if (ink.x > X1) { ink.x = X0; S.smoke(X1, 404, 0.5); } m.x = ink.x; if (!said && S.near(ink.x, 420, 3.2)) { said = 1; S.say([...G.LN('c1_s2_b.4'), 丸真('……它比你快。到前面去等。', '……繞到前面攔住它。')]); } }); }) },
      { t: 'fn', _si: 'n0', map: MILL, text: '追上拖走箱子的小鬼', run: (q, done) => G.QSTAGE.chase({ map: MILL, from: [1080, 640], exit: 'west_arrival', runners: { foes: ['akaoni'], n: 1, k: 0.62, n1: '小鬼' }, runSpd: 1.15, carry: [OBJ('mine_crates'), 0.5, 0.55], title: '追上小鬼', sub: '牠拖著空箱子跑了', barLabel: '搶回箱子', gotText: '搶回來了', doneTitle: '箱子搶回來了', escTitle: '跑掉了！',
        intro: [...G.LN('c1_s2_b.5'), ...蒼('那不是玩具。放下！')] }, done) },
      { t: 'talk', _si: 1, map: MILL, at: [1290, 470], u: 'n_t_human_carrier', name: '木匠多吉', text: '把工具交給多吉，一起修水車',
        play: (q, nx) => SCENE(q, nx, S => { S.say(G.LN('c1_s2_b.6'), () => {
          const Z9 = say('tokichi', '線還沒畫，鑿下去就歪了。再來。'), Z8 = say('tokichi', '還沒開槽，敲不進去的。再來。');
          S.ask(G.LN('c1_s2_b.7'), [['槌子', [Z9], false], ['墨斗', G.LN('c1_s2_b.8'), 1], ['鑿子', [Z9], false]], () =>
            S.ask(G.LN('c1_s2_b.9'), [['鑿子', G.LN('c1_s2_b.10'), 1], ['槌子', [Z8], false]], () =>
              S.say(G.LN('c1_s2_b.11'), () => { F().c1wheel = 1; G.SAVE.markDirty(); if (G.QSTAGE.decoRe) G.QSTAGE.decoRe(MILL); S.cam(1360, 420); S.later(90, () => { S.cam(); S.say(G.LN('c1_s2_b.12'), () => S.end()); }); }))); }); }, { quiet: false }) }],
    after2: { map: 'T_kawagishi', at: [338, 690], u: 'n_t_human_townswoman', name: '多吉的妻子', lines: G.LN('c1_s2_b.13') } });
  DECO({ map: MILL, when: () => !!F().c1wheel || Q.isDone('c1_s2_b'), props: [[OBJ('wheel_rotor'), 1401, 405, { aw: 122, base: 0.975, rot: 0 }], [OBJ('wheel_front'), 1413.9, 406, { aw: 70.75, base: 0.881 }]], tick: L => { L[0].rot -= 0.012; } });
  /* r3.849.0：五捆竹子裡有兩捆是濕的，看過再決定要不要帶；帶到濕的，灶裡會冒煙 */
  Q.add({ id: 'c1_s_porridge', ch: 1, title: '阿松的粥', desc: '替阿松撿回灶邊用的柴火。', reward: { gold: 60, exp: 40 },
    giver: { map: 'W_R01_01', at: 'home_stand', dx: 40, u: 'n_p_kinu', name: '阿絹', pid: 'okinu', need: () => F().matsu, lines: G.LN('c1_s_porridge.1') },
    need: () => F().matsu,
    steps: [{ t: 'fn', map: 'W_R01_03', text: '撿三捆乾的枯竹', lines: [], run: (q, done) => SCENE(q, done, S => { let n = 0, wet = 0;
        const L = [['a', 398, 634, '路邊的枯竹', 'firewood_dry', 0, '（敲一敲，聲音很脆。）', 0.62], ['b', 1452, 588, '倒竹底下的枯竹', 'firewood_dry', 0, '（壓在最底下，一滴雨都沒淋到。）', 0.62], ['c', 505, 545, '石階旁的枯竹', 'firewood_dry_wet', 0, '（外面摸起來濕濕的。掰開一段，裡面是白的，很乾。）', 0.62],
          ['d', 1300, 634, '水邊的枯竹', 'firewood_dry', 1, '（最粗，看起來最好。拿起來特別重。）', 0.82], ['e', 208, 556, '樹根旁的枯竹', 'firewood_dry', 1, '（表面很乾。掰開一段，裡面是黑的，滴出水來。）', 0.62]];
        S.prop(OBJ('dry_bamboo'), 1482, 578); const note = () => { S.z.note = '枯竹　' + n + '／3'; };
        const put = ([id, x, y, nm, im, w, t, wk]) => { const p = S.prop(OBJ(im), x, y, { wk }); S.pt(id, x, y, nm, () => S.ask([nar(t)], [['帶走', [], 1], ['放回去', [], 0]], v => { if (!v) return; S.rm(id); S.drop(p); n++; wet += w; note(); if (n >= 3) { Q.setChoice('c1_por', wet ? 'wet' : 'dry'); S.later(20, () => S.end()); } }), { obj: null, free: 1 }); };
        S.say(Q.sl(q, 0), () => { note(); L.forEach(put); }); }) },
      { t: 'talk', map: 'W_R01_01', at: 'home_stand', dx: 40, u: 'n_p_kinu', name: '阿絹', pid: 'okinu', text: '把柴火交給阿絹', lines: [...G.LN('c1_s_porridge.2'), ...蒼('……我會把他帶回來的。')],
        play: (q, nx) => { if (C('c1_por') === 'wet' && G.QSTAGE) { const f = (i, x, y, k) => G.STORY.later(i, () => G.QSTAGE.play('x2_core', 'fx_smoke', { x, y, size: HHY(630) * k, by: 'w', tpf: 5, a: 0.9 })); for (let i = 0; i < 14; i++) f(i * 7, 306 + (i % 3) * 10, 590 - (i % 5) * 16, 0.9 + (i % 4) * 0.25); }
          G.DLG.start(Lx(Q.sl(q, 1))(), nx); } }] });
  /* 鐵心第一次說話就把任務說完（06）；青石拿回來找他本人，點一次演到完：磨刀 → 把刀交給主角、裝上（只給這一次）→ 進鍛冶舖，第一下自己敲（447 T.forge）→ 刀鍔的紋。
   * 舊存檔：停在「把青石交給朔兵衛」的接到「拿給鐵心」；早就拿過刀的（沒有 oreK）只磨刀、敲第一下 */
  Q.add({ id: 'c1_s_ore', ch: 1, title: '鐵心的磨刀石', desc: '鐵心要兩塊竹林舊社的青石，替你的刀開刃。', reward: { gold: 40, exp: 40 }, mig: { v: 1, m: [0, 1, 1] },   /* 獎勵就是那把刀（上面交給他的），不再另外給一把 */
    giver: { map: 'W_R01_01', at: 'mill_stand', u: 'n_smith', name: '鐵心', pid: 'smith', need: () => F().smith, lines: G.LN('c1_s_ore.1b') },   /* 新存檔在 06 第一次說話就接了；這裡只給說過話、還沒接的舊存檔 */
    need: () => F().smith,
    steps: [{ t: 'gather', map: 'W_R01_04', text: '找青石', spots: [{ at: 'old_path_stop', label: '青石' }, { at: 'lookout_stop', dx: -40, label: '青石' }] },
      { t: 'talk', _si: 'n0', map: 'W_R01_01', at: 'mill_stand', u: 'n_smith', name: '鐵心', pid: 'smith', text: '把青石拿給鐵心',
        play: (q, nx) => SCENE(q, nx, S => { const o = G.NPC.find(n => n && n.name === '鐵心' && n.x > -900), x = o ? o.x : 1120, y = o ? o.y : 632, K = S.who('n_smith', '鐵心', x, y, { pid: 'smith' }), d = G.H.x < x ? -1 : 1, k = HHY(y), N = F().oreK === 1; S.here('鐵心'); S.face(K, d); G.H.face = -d; let GOT = null;
          S.prop(OBJ('old_river_stone'), x + d * k * 0.36, y + 6, { wk: 0.3 });
          const last = () => S.say([...G.LN('292_main_more.2'), ...G.LN('c1_s_ore.5'), ...蒼('怎麼了？'), ...G.LN('c1_s_ore.6'), ...(F().tsuba ? [] : [...G.LN('292_main_more.3'), G.FN.act(() => { F().tsuba = 1; G.SAVE.markDirty(); })])], () => S.end());
          const give = () => { if (!N) return null; const R = G.RPG, D = R.d(), it = R.make(1, 1, Math.max(1, D.lv), [['atk', 2]], null), w = D.eq.weapon; F().oreK = 2; D.bag.push(it); if (!w || R.power(it) >= R.power(w)) R.equip(D.bag.indexOf(it)); G.SAVE.markDirty(); G.UI.toast('獲得【' + R.QUAL[1].n + '】' + R.name(it)); return it; };
          S.say(N ? G.LN('c1_s_ore.3') : G.LN('c1_s_ore.3b'), () => { S.do(K, 'forge_stroke'); let i = 0;
            const f = S.every(() => { i++; if (i === 34) S.do(K, 'forge_stroke'); if (i % 34 === 16) { S.fx('fx_foeorb', 'tal_hit', { x: x + d * k * 0.34, y: y - k * 0.42, size: k * 0.34, tpf: 2, add: 1, tint: '255,214,150' }); G.AU && G.AU.sfx && G.AU.sfx('hit'); } if (i < 78) return; S.off(f); S.do(K, 'tool_handover');
              S.say(N ? [...G.LN('c1_s_ore.4').slice(0, 1), G.FN.act(() => { GOT = give(); }), ...G.LN('c1_s_ore.4').slice(1)] : G.LN('c1_s_ore.4b'), () => S.later(6, () => G.TUT.forge(() => S.later(6, last), GOT))); }); }); }, { quiet: false }) }] });
  Q.add({ id: 'c1_s_weasel', ch: 1, title: '受傷的鼬', desc: '杉影古道的草叢裡，有一隻受傷的小鼬。', reward: { exp: 60 },
    giver: { map: 'W_R01_03', at: 'offering_terrace', dx: -80, u: null, name: '草叢', need: () => F().shiro, lines: [
      ...丸('……等等。這裡有血的味道，很小、很輕。'), ...G.LN('c1_s_weasel.1'), ...雪('牠在發抖……蒼真，你身上還有阿松給的飯糰嗎？')] },
    need: () => F().shiro,
    steps: [{ t: 'choice', map: 'W_R01_03', at: 'offering_terrace', dx: -80, name: '小鼬', key: 'c1_weasel', text: '要怎麼對待小鼬？', lines: G.LN('c1_s_weasel.2'),
      opts: [{ label: '把飯糰分給牠', v: 'feed', lines: [...G.LN('c1_s_weasel.3'), ...丸('牠往風口的方向去了。……那裡是鼬的巢。')] },
        { label: '不理牠，趕路要緊', v: 'leave', lines: [...丸('……也是。找人要緊。')] }] }],
    done() {} });
  /* r3.849.0：三樣藥在三個地方，拿回來的方法都不一樣 */
  Q.add({ id: 'c1_s_herbbox', ch: 1, title: '蓬庵的藥箱', desc: '城裡的醫師蓬庵，藥箱被風吹散了。', reward: { gold: 80, exp: 50, mat: { herb: 3 } },
    giver: { map: 'hub_city', at: 'center', dx: -220, dy: 30, u: 'n_hoan', name: '蓬庵', pid: 'hoan', need: () => F().prologue, lines: G.LN('c1_s_herbbox.1') }, need: () => F().prologue,   /* r3.894.0：第一章開始後才有（原本一進城就擋住他的店） */
    steps: [{ t: 'fn', map: 'hub_city', at: 'center', text: '找回三樣藥材', lines: [], run: (q, done) => SCENE(q, done, S => { let n = 0; const k = HHY(620), note = () => { S.z.note = '藥材　' + n + '／3'; }, one = () => { n++; note(); if (n >= 3) S.later(30, () => S.end()); };
        /* 退熱草：壓在車輪底下 */
        const ax = 330, ay = 640, T1 = S.who('n_handcart_porter', '拉車的太助', ax, ay, { face: 1 }), hf = S.prop(OBJ('herb_fever'), ax - k * 0.4, ay + 4, { wk: 0.5 });
        S.pt('a', ax + k * 0.3, ay, '拉車的太助', () => { S.rm('a'); S.ask(G.LN('c1_s_herbbox.2'), [['一起推車', [], 'push'], ['直接抽出來', [], 'pull']], v => { Q.setChoice('c1_herb', v);
            if (v === 'push') { S.do(T1, 'heave'); let i = 0; const f = S.every(() => { i++; if (T1.n && i < 50) T1.n.x += 0.36; if (i < 60) return; S.off(f); S.stop(T1); S.say(G.LN('c1_s_herbbox.3'), () => { S.drop(hf); one(); }); }); }
            else S.say(G.LN('c1_s_herbbox.4'), () => { S.drop(hf); one(); }); }); }, { obj: null, kind: 'talk' });
        /* 止血藤：在兩個小孩手上 */
        const bx = 812, by = 800, B1 = S.who('n_renta', '小孩', bx - k * 0.62, by, { face: 1 }), B2 = S.who('n_naoki_jp', '', bx + k * 0.62, by, { face: -1 }); let vine = S.prop(OBJ('herb_vine'), bx, by - k * 0.3, { wk: 0.5 }), tug = 1, tx = 0;
        S.every(() => { if (!tug) return; tx = Math.sin(S.t * 0.07) * 7 + Math.sin(S.t * 0.31) * 2; if (vine) vine.x = bx + tx; if (B1.n) B1.n.x = bx - k * 0.62 + tx; if (B2.n) B2.n.x = bx + k * 0.62 + tx; });
        S.pt('b', bx, by + 26, '兩個小孩', () => { S.rm('b'); S.ask([...G.LN('c1_s_herbbox.5'), ...蒼('那是藥。有人流血的時候要用的。'), ...G.LN('c1_s_herbbox.6')], [['把綁行李的繩子給他們', [], 1], ['陪他們拔一次', [], 2]], v => {
            if (v === 1) { S.drop(vine); vine = S.prop(OBJ('rope_pile'), bx, by - k * 0.3, { wk: 0.55 }); S.say(G.LN('c1_s_herbbox.7'), one); return; }
            tug = 0; if (B1.n) B1.n.x = bx + k * 0.95; if (B1.n) B1.n.face = -1; if (B2.n) B2.n.x = bx + k * 0.6; G.H.x = bx - k * 0.7; G.H.y = by; G.H.face = 1; let i = 0; const f = S.every(() => { i++; const d = i < 60 ? Math.sin(i * 0.2) * 5 : (i - 60) * 0.7; if (vine) vine.x = bx + d; G.H.x = bx - k * 0.7 + d; if (B1.n) B1.n.x = bx + k * 0.95 + d; if (B2.n) B2.n.x = bx + k * 0.6 + d; if (i < 92) return; S.off(f);
              S.say(G.LN('c1_s_herbbox.8'), () => { S.drop(vine); vine = null; one(); }); }); }); }, { obj: null, kind: 'talk' });
        /* 安神香：漂在水邊，貓也想要 */
        const bxs = S.prop(OBJ('incense_box'), 1346, 790, { wk: 0.5 }), cat = S.pet('n_a_cat', 1408, 776, 0.56, { act: 'chase', spdK: 0.35, face: -1 }); S.every(() => { bxs.bob = Math.sin(S.t * 0.05) * 3; bxs.x = 1346 + Math.sin(S.t * 0.021) * 5; });
        S.pt('c', 1406, 790, '漂在水上的香盒', () => { S.rm('c'); S.say(G.LN('c1_s_herbbox.9'), () => { S.cut(1356, 790, 0.2); S.drop(bxs); cat.act = 'idle'; cat.spdK = 1; cat.face = G.H.x < cat.x ? -1 : 1; S.later(20, () => S.say([...G.LN('c1_s_herbbox.10'), ...蒼('……抱歉。這個不能吃。')], one)); }); }, { obj: null, free: 1 });
        S.say(Q.sl(q, 0), note); }, { quiet: false }) },
      { t: 'talk', map: 'hub_city', at: 'center', dx: -220, dy: 30, u: 'n_hoan', name: '蓬庵', pid: 'hoan', text: '把藥材還給蓬庵', lines: [...G.LN('c1_s_herbbox.11'), ...雪('……鎌鼬。'), ...G.LN('c1_s_herbbox.12')] }] });
  Q.add({ id: 'c1_s_lost', ch: 1, title: '迷路的柚吉', desc: '城裡的小孩柚吉，追著螢火蟲跑出城了。', reward: { gold: 50, exp: 60 }, mig: { v: 1, m: [0, 2] },
    giver: { map: 'hub_city', at: 'west_arrival', dx: 160, u: 'n_umeno', name: '梅乃婆婆', pid: 'umeno', need: () => F().matsu, lines: G.LN('c1_s_lost.1') },
    steps: [{ t: 'talk', map: 'Q_night_susuki', at: 'center', u: 'n_yuzukichi', name: '柚吉', pid: 'yuzukichi', text: '到月夜芒草溪找柚吉', lines: [...G.LN('c1_s_lost.2'), ...蒼('天快黑了，跟我回城。'), ...G.LN('c1_s_lost.3')] },
      /* r3.849.0：走回去的路上，螢火蟲飛起來三次 */
      { t: 'fn', _si: 'n0', map: 'Q_night_susuki', at: 'west_arrival', text: '帶柚吉往西走回去', run: (q, done) => SCENE(q, done, S => { let st = 0, far = 0; const Y = YUZU, V = [], k = HHY(660); const KF = G.KF, TG = KF.mkT({ hot: '250,255,225', lite: '215,255,140', mid: '130,240,90', deep: '60,170,60', fog: '120,200,120' }), TR = KF.PAL.ember.T;
        S.draw('o', c => { c.globalCompositeOperation = 'lighter'; for (const b of V) { if (b.a <= 0) continue; const T = b.r ? TR : TG, a = b.a * (0.68 + 0.32 * Math.sin(S.t * 0.07 + b.p)); KF.spr(c, T.gm, b.x, b.y, k * b.s * 2.1, 0, a * 0.5); KF.spr(c, T.mote, b.x, b.y, k * b.s, 0, a); } });
        S.every(() => { for (const b of V) { if (b.g) { b.x += (b.g[0] + Math.sin(S.t * 0.03 + b.p) * 40 - b.x) * 0.012; b.y += (b.g[1] + Math.cos(S.t * 0.041 + b.p) * 26 - b.y) * 0.012; } if (b.up) { b.y -= b.up; b.up *= 0.993; b.x += Math.sin(S.t * 0.03 + b.p) * 0.3; } b.a = Math.max(0, Math.min(1, b.a + (b.out ? -0.012 : 0.03))); } });
        const fly = (n, x, y, g, o) => { for (let i = 0; i < n; i++) V.push(Object.assign({ x: x + (Math.random() - 0.5) * 90, y: y + (Math.random() - 0.5) * 60, a: 0, p: Math.random() * 99, s: 0.24 + Math.random() * 0.14, g }, o || {})); }, off = () => V.forEach(b => { b.out = 1; });
        const run = (x, y) => { Y.hold = 1; far = 0; S.walk(Y.h, x, y, () => { far = 1; S.do(Y.h, 'observe_insect'); }, 3.0); }, back = () => { off(); Y.hold = 0; st++; };
        S.every(() => { const X = G.H.x;
          if (st === 0 && X < 690) { st = 1; Y.hold = 1; fly(3, X + 20, 590, [1080, 560]); S.later(40, () => S.say(G.LN('c1_s_lost.4'), () => run(1080, 612))); }
          if (st === 1 && far && S.near(1080, 612, 1.8)) { far = 0; S.say(G.LN('c1_s_lost.5'), back); }
          if (st === 2 && X < 500) { st = 3; off(); fly(6, X + 60, 600, [1330, 570]); S.later(36, () => run(1330, 632)); }
          if (st === 3 && far && S.near(1330, 632, 1.8)) { far = 0; S.say([...G.LN('c1_s_lost.6'), ...蒼('牠們在發光。'), ...G.LN('c1_s_lost.7')], () => { fly(3, 1500, 590, [1470, 600], { r: 1, s: 0.42 }); S.cam(1420, 600); S.later(60, () => S.say(G.LN('c1_s_lost.8'), () => { S.cam(); V.forEach(b => { if (b.r) b.out = 1; }); S.walk(Y.h, 1180, 612, () => S.face(Y.h, 1), 2.4); S.fight('鬼提燈', [{ t: ['onichochin'], n: 3 }], () => S.walk(Y.h, G.H.x - 46, G.H.y + 4, () => S.say(G.LN('c1_s_lost.9'), back), 2.6)); })); }); }
          if (st === 4 && X < 330) { st = 5; Y.hold = 1; fly(34, X - 20, 640, null, { up: 0.75 }); V.slice(-34).forEach(b => { b.x = X - 260 + Math.random() * 560; b.y = 560 + Math.random() * 190; }); S.cam(X, 520); S.later(50, () => S.say(G.LN('c1_s_lost.10'), () => S.walk(Y.h, X + 74, 640, () =>
              S.ask(G.LN('c1_s_lost.11'), [['抓一隻給婆婆看', G.LN('c1_s_lost.12'), 1], ['看完再走', G.LN('c1_s_lost.13'), 2]], v => { if (v === 1) { off(); S.cam(); Y.hold = 0; return S.later(40, () => S.end()); } let i = 0; const f = S.every(() => { if (++i === 150) off(); if (i < 230) return; S.off(f); S.say(G.LN('c1_s_lost.14'), () => { S.cam(); Y.hold = 0; S.end(); }); }); }), 1.0))); } }); }) },
      { t: 'talk', _si: 1, map: 'hub_city', at: 'west_arrival', dx: 160, u: 'n_umeno', name: '梅乃婆婆', pid: 'umeno', text: '回報梅乃婆婆', lines: G.LN('c1_s_lost.15') }] });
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
    giver: { map: 'W_R01_07', at: 'alcove_forecourt', u: null, name: '鎌鼬長兄', pid: 'kamaitachi', need: () => F().nest, lines: G.LN('c1_b_patrol.1') },
    need: () => F().nest,
    steps: [{ t: 'kill', map: 'W_R01_03', at: 'bridge_center', n: 4, foes: ['akaoni'], text: '清除溪橋的赤鬼' }, chime(0),
      { t: 'kill', _si: 1, map: 'W_R01_04', at: 'road_center', n: 5, foes: ['akaoni'], text: '清除竹海的赤鬼' }, chime(1), chime(2),
      { t: 'talk', _si: 2, map: 'W_R01_07', at: 'alcove_forecourt', name: '鎌鼬長兄', pid: 'kamaitachi', text: '回報鎌鼬', lines: () => [...G.LN('c1_b_patrol.2'), C('c1_weasel') === 'feed' ? say('kamaitachi', '……小弟說，那天有個人類給了牠飯糰。原來是你。') : say('kamaitachi', '山裡的事，以後也拜託了。'), ...G.LN('c1_b_patrol.3')] }] });
  Q.add({ id: 'c1_after', ch: 1, main: true, postBoss: true, silent: true, title: '後日談・回家', need: () => F().nest, reward: { exp: 80 },
    steps: [{ t: 'cut', map: 'W_R01_01', lines: () => [...G.LN('c1_after.1'),
      ...(F().gather ? G.LN('c1_after.3') : G.LN('c1_after.4')),
      ...蒼('……下次要出門，記得跟娘說一聲。'), ...G.LN('c1_after.2')] },
      { t: 'talk', map: 'hub_shrine', at: 'xue_stand', u: null, name: '小雪', pid: 'xue', text: '回神社，向小雪報告', lines: [...雪('辛苦了。……封印石，又裂了一道。', '鎌鼬說得沒錯，這不是第一次，也不會是最後一次。', '蒼真，接下來的路，可能會越來越遠。'), ...蒼('那就一起走。'), ...雪('……嗯。')] }] });

  /* ---------- r3.885.0　告示板上另外兩個孩子：紅髮繩（望山台）→ 沒人顧牠（望山台・洞窟） ----------
   * 鎌鼬把孩子藏起來躲赤鬼（跟小太一樣）；小桃不敢過橋，新吉放不下受傷的三弟。做完以後告示板的字會換（06_story_ch1.8c／8d） */
  const 代丸 = (L, s) => L.map(l => l && (l.who === 'shiro' || l.who === '白丸') ? 丸真(l.text, s) : l);
  Q.add({ id: 'c1_s_momo', ch: 1, title: '紅髮繩', desc: '告示板上還有兩個孩子沒回家。其中一個，綁著紅髮繩。', reward: { gold: 120, exp: 140 },
    giver: { map: 'hub_shrine', at: 'xue_stand', u: null, name: '小雪', pid: 'xue', need: () => Q.isDone('c1_after'), lines: () => 代丸(G.LN('c1_s_momo.1'), '上面沾著竹葉和木屑。是山上的東西。') },
    steps: [{ t: 'fn', map: 'W_R01_05', at: 'center', text: '到望山台，看看岩石上的小屋', run: (q, done) => SCENE(q, done, S => {
        S.pt('door', 500, 536, '岩石上的小屋', () => { S.rm('door'); S.cam(490, 440);
          S.say(G.LN('c1_s_momo.2'), () => S.ask(G.LN('c1_s_momo.3'), [['把紅髮繩拿給她看', G.LN('c1_s_momo.4'), 1], ['告訴她小太回家了', G.LN('c1_s_momo.5'), 2]], () => {
            const M = S.who('n_weaver_girl', '小桃', 510, 522, { pid: 'momo', face: 1 }); S.cam(); S.walk(M, 590, 590, () => S.face(M, G.H.x < 590 ? -1 : 1), 1.3);
            S.later(70, () => S.say(G.LN('c1_s_momo.6'), () => { S.walk(M, 470, 540, () => S.face(M, 1), 2.4);
              S.fight('追著孩子來的赤鬼', [{ t: ['akaoni'], n: 3 }], () => S.walk(M, G.H.x - 60, G.H.y + 4, () => { S.face(M, 1);
                S.say(G.LN('c1_s_momo.7'), () => { G.QSTAGE.play('b_kama', 'kama_wind_lane', { x: 500, y: 470, size: HHY(520) * 2.2, by: 'w', tpf: 3, a: 0.8 }); S.later(36, () => { S.clear(); S.end(); G.HUB.travel(0, '小桃牽著你的袖子，一路說個不停……', [], 'hub_shrine'); }); }); }, 2.4)); })); })); }, { obj: null }); }) },
      { t: 'fn', _si: 1, map: 'hub_shrine', at: 'xue_stand', text: '把小桃送回家人身邊', run: (q, done) => SCENE(q, done, S => { const M = S.who('n_weaver_girl', '小桃', 758, 752, { pid: 'momo', face: 1 }), O = S.who('n_grey_elder', '小桃的爺爺', 1010, 720, { pid: 'momo_gramps', face: -1 }); S.walk(O, 866, 748, null, 1.5);
        S.later(80, () => S.say(G.LN('c1_s_momo.8'), () => { S.walk(M, 1010, 800, null, 1.6); S.walk(O, 1060, 800, null, 1.4); S.later(70, () => S.end()); })); }, { quiet: false }) }] });
  Q.add({ id: 'c1_s_shin', ch: 1, after: 'c1_s_momo', title: '沒人顧牠', desc: '岩壁下的小屋裡，還有一個孩子不肯回家。', reward: { gold: 160, exp: 180, item: [2, 2] },
    giver: { map: 'hub_shrine', at: 'xue_stand', u: null, name: '小雪', pid: 'xue', lines: G.LN('c1_s_shin.1') },
    steps: [{ t: 'fn', map: 'W_R01_05B', at: 'center', text: '到望山台・洞窟找新吉', run: (q, done) => SCENE(q, done, S => { const X = 500, Y = 566, B = S.who('n_renta', '新吉', X, Y, { pid: 'shinkichi', face: -1 }), W = S.pet('b_kama', X - 74, Y - 6, 0.5, { name: '小鎌鼬', pid: 'kama_3', act: 'kama3_down_left3q', nat: -1, face: 1 }); S.here('小鎌鼬');
        const HB = [[930, 540], [1230, 690], [1450, 548]], HP = HB.map(([x, y]) => S.prop(OBJ('herb_fever'), x, y, { wk: 0.5 })); let got = 0;
        const back = () => S.pt('b', X + 54, Y + 14, '新吉', () => { S.rm('b'); W.face = 1; S.say(G.LN('c1_s_shin.6'), () => {
            const A1 = S.pet('b_kama', X + 230, Y - 2, 0.95, { name: '鎌鼬長兄', pid: 'kamaitachi', act: 'kama1_idle_left3q', nat: -1, face: -1 }); S.here('鎌鼬長兄'); G.QSTAGE.play('b_kama', 'kama_spin_wake', { x: X + 230, y: Y - HHY(Y) * 0.4, size: HHY(Y) * 2, by: 'w', tpf: 3, a: 0.9 }); W.act = 'kama3_idle_left3q';
            S.later(50, () => S.say(G.LN('c1_s_shin.7'), () => { S.clear(); S.end(); G.HUB.travel(0, '新吉一路哼著歌。真的很難聽……', [], 'hub_shrine'); })); }); }, { obj: null, free: 1, kind: 'talk' });
        S.pt('a', X + 54, Y + 14, '新吉', () => { S.rm('a'); S.say(G.LN('c1_s_shin.2'), () => HB.forEach(([x, y], i) => S.pt('h' + i, x, y, '石頭旁的小白花', () => { S.rm('h' + i); S.drop(HP[i]); got++; G.AU && G.AU.sfx && G.AU.sfx('ui');
            S.say(got === 1 ? G.LN('c1_s_shin.3') : got === 2 ? G.LN('c1_s_shin.4') : G.LN('c1_s_shin.5'), () => { if (got === 2) S.fight('回頭找人的赤鬼', [{ t: ['akaoni'], n: 2 }, { t: ['akaoni'], n: 3 }], () => 0); else if (got === 3) back(); }); }, { obj: null, free: 1 }))); }, { obj: null, free: 1, kind: 'talk' }); }) },
      { t: 'fn', _si: 1, map: 'hub_shrine', at: 'xue_stand', text: '把新吉送回家人身邊', run: (q, done) => SCENE(q, done, S => { const B = S.who('n_renta', '新吉', 758, 752, { pid: 'shinkichi', face: 1 }), O = S.who('n_oharu', '新吉的娘', 1030, 720, { pid: 'shinkichi_mother', face: -1 }); S.walk(O, 812, 748, null, 2.4);
        S.later(80, () => S.say(G.LN('c1_s_shin.8'), () => { S.walk(B, 1010, 800, null, 1.5); S.walk(O, 1050, 800, null, 1.5); S.later(70, () => S.end()); })); }, { quiet: false }) }] });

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
    steps: [{ t: 'talk', _si: 0, map: EAST, at: 'center', dx: -80, u: 'n_p_gohei', name: '東村・五平', text: '聽東村代表怎麼說', lines: G.LN('c2_m1.1') },
      { t: 'look', _si: 'n0', map: EAST, at: [598, 556], pin: 1, obj: 'img:obj_water_gauge', label: '堤邊的木樁', text: '量東村的水淹到哪裡', lines: [...G.LN('c2_m1.2'), ...雪('東村的水，淹到這裡。'), ...蒼('我在竹竿上刻一道。等一下拿去西村比。')] },
      { t: 'talk', _si: 1, map: 'T_ashihomura', at: 'center', u: 'n_maho', name: '西村・真穗', text: '到西村，聽真穗怎麼說', lines: G.LN('c2_m1.3') },
      { t: 'look', _si: 'n1', map: 'T_ashihomura', at: [760, 432], pin: 1, obj: 'img:obj_water_gauge_flood', label: '穀倉的柱子', text: '量西村的水淹到哪裡', lines: [...G.LN('c2_m1.4'), ...雪('比東村高好多……西村淹得更深。'), ...蒼('要是真搶了水，不會把自己家淹成這樣。'), ...G.LN('c2_m1.5')] },
      { t: 'gather', _si: 2, map: GATE, text: '到水閘查三個地方', spots: [
        { at: [800, 560], pin: 1, obj: 'img:obj_gate_board_broken', label: '裂開的閘板', lines: [...G.LN('c2_m1.6'), ...雪('宗八沒看錯，河童真的來過……可是牠們為什麼要砸？')] },
        { at: [1240, 560], pin: 1, obj: 'img:obj_gate_post_rope', label: '柱子上的繩痕', lines: Lx(nar('（柱子上勒出一圈圈新的繩痕。有幾道爪印，就抓在繩痕上面。）'), 蒼('麻繩。很粗，拖過很重的東西。'), ifp('shiro', '……木頭上還有燒過的味道。')) },
        { at: [1030, 575], pin: 1, obj: 'img:obj_seal_seat', label: '閘底的石座', lines: [...G.LN('c2_m1.7'), ...雪('這個紋……跟神社後山的封印石一樣。'), ...蒼('原本壓在這裡的石頭，被人拖走了。')] }] },
      { t: 'fn', _si: 'n2', map: GATE, text: '想一想，哪一件先發生', run: (q, done) => SCENE(q, done, S => S.ask(雪('爪印、繩痕、空掉的石座……蒼真，哪一件先發生？'), [
        ['石頭先被拖走，水閘後來才被砸', [...蒼('爪印抓在繩痕上面。先有繩子，河童才來的。'), ...雪('石頭沒了，水才開始亂。河童砸閘，是在那之後。'), ...蒼('拿繩子的人是誰，還不知道。麻繩買得到，城裡應該有人記得。'), ...雪('去問砂狐吧。他常替各地的人帶貨。')], 1],
        ['河童先砸閘，才有人來拖石頭', [...雪('可是爪印抓在繩痕上面。繩子要是後來才綁，爪印早就被磨掉了。'), ...蒼('……對。我再想一次。')], false],
        ['是同一群人做的', [...雪('河童有爪子，用不到繩子。真穗也說，水閘壞掉以前，水就亂了。'), ...蒼('那就是兩群人。先來的是誰？')], false]], () => S.end()), { quiet: false }) }] });
  Q.add({ id: 'c2_m2', ch: 2, main: true, after: 'c2_m1', title: '買繩子的人', desc: '有人大量買了麻繩。去城裡問問砂狐。', reward: { exp: 150, gold: 80 },
    steps: [{ t: 'talk', map: 'hub_city', at: 'center', dx: 200, u: 'n_sagitsune', name: '砂狐', pid: 'sagitsune', text: '回兩岸城，向行商砂狐打聽', lines: [
      ...G.LN('c2_m2.1'), ...雪('黑符……'), ...G.LN('c2_m2.2')] },
      { t: 'talk', map: 'Q_post_seki', at: 'center', dx: -120, u: 'n_t_human_carrier', name: '旅籠的掌櫃', text: '到關宿驛站打聽黑衣人', lines: [...G.LN('c2_m2.3'), ...丸('符灰的味道……和水閘那裡的一樣。')] },
      { t: 'kill', map: 'W_R02_04', at: 'center', n: 5, foes: ['sanzoku', 'bandit_knife'], elite: '黑符的山賊頭', text: '擊退水閘木橋的黑衣人' },
      { t: 'look', map: 'W_R02_04', at: 'center', dx: 80, label: '掉落的黑符', text: '調查黑符', lines: [...G.LN('c2_m2.4'), ...雪('這筆跡……和後山封印石上的刮痕，是同一個人。'), ...丸('有人在到處拆封印。')] }] });
  /* r3.843.0：先看河童的窩、找拖痕 → 找回碎石 → 原本的選擇 → 守著他們把石頭放回去（水當場改道） */
  const fixGate = (q, done) => { const kp = C('c2_stone') === 'kappa'; SCENE(q, done, S => {
      const seat = S.prop(OBJ('seal_seat'), 1010, 556), board = kp ? null : S.prop(OBJ('gate_board_broken'), 800, 552); let kids = [];
      const go = S.who('n_p_gohei', '五平', kp ? 460 : 1010, kp ? 640 : 612, { pid: 'gohei', face: 1 }), el = kp ? S.who('n_t_kappa_mentor', '河童長者', 1010, 612, { pid: 'kappa_elder', face: 1 }) : null;
      if (kp) { for (const [x, y] of [[880, 566], [1130, 566], [1210, 590]]) kids.push(S.who('n_kappa_child', '', x, y, { noTalk: 1, kin: 1 })); }
      else { S.who('n_t_human_carrier', '東村的人', 860, 580, { face: -1 }); S.who('n_jinzo', '東村的人', 730, 590, { face: 1 }); }
      S.say(kp ? [...G.LN('54_story_a.1'), ...蒼('五平，退到岸上。牠們我來擋。')]
        : Lx(...G.LN('54_story_a.2'), ifp('shiro', '……喂，水底下有東西上來了。'), 蒼('你們釘你們的。牠們我來擋。')), () => {
        S.guard({ who: kp ? el : go, dur: 34, foes: ['slime'], maxN: 5, every: 300, dist: 360, sigil: false, aura: false, shards: false, inflow: false, fin: kp ? undefined : 'plain', cam: 0.9,
          title: kp ? '守住河童' : '守住修閘的人', sub: '泥妖從水裡爬上來了', barLabel: kp ? '石頭放回去' : '水閘修好', doneTitle: kp ? '河道回來了' : '水閘修好了',
          lines: kp ? { hit: '別讓牠們碰石頭！', near: '泥妖靠近石座了！', 25: '第一塊放好了！', 50: '水轉過來了！', 75: '最後一塊，撐住！' } : { hit: '板子！別讓牠們碰板子！', near: '泥妖靠近水閘了！', 25: '第一塊釘上了！', 50: '水小了！再撐一下！', 75: '最後一塊！' } }, () => {
          S.drop(seat); if (board) S.drop(board); S.prop(OBJ('seal_seat_set'), 1010, 556); F().c2gate = 1; G.SAVE.markDirty(); gateMend();
          S.say(kp ? [...G.LN('54_story_a.3'), ...蒼('我還要去看河灣。'), ...G.LN('54_story_a.4')]
            : [...G.LN('54_story_a.5'), ...雪('可是河童那邊，水還沒退。'), ...G.LN('54_story_a.6'), ...雪('我們去河灣。水的動靜還沒停。')], () => S.end()); }); }); }); };
  Q.add({ id: 'c2_m3', ch: 2, main: true, after: 'c2_m2', title: '上游的封印石', desc: '壓在水閘底下的封印石被人拖走了。找回它。', reward: { exp: 180, gold: 120 }, mig: { v: 1, m: [0, 2, 3, 5] },
    steps: [{ t: 'talk', _si: 0, map: 'W_R02_05', at: 'west_arrival', dx: 120, u: 'n_t_kappa_mentor', name: '河童長者', pid: 'kappa_elder', text: '在水田小路找到河童', lines: G.LN('c2_m3.1') },
      { t: 'gather', _si: 'n0', map: 'W_R02_07', text: '跟河童長者去看被淹的窩', spots: [
        { at: [330, 665], pin: 1, obj: 'img:obj_kappa_nest_flood', label: '泡在水裡的窩', lines: [...G.LN('c2_m3.2'), ...蒼('西村的穀倉也淹到腰。你們跟他們，淹的是同一場水。'), ...G.LN('c2_m3.3'), ...雪('等水退了，我帶你去看。')] },
        { at: [930, 640], pin: 1, obj: 'img:obj_drag_marks', label: '地上的拖痕', lines: [...G.LN('c2_m3.4'), ...雪('跟水閘柱子上的繩子一樣。'), ...蒼('石頭沒往下游去。他們把它拖進田裡藏起來了。'), ...G.LN('c2_m3.5')] }] },
      { t: 'gather', _si: 1, map: 'W_R02_05', text: '找出被藏起來的封印碎片', spots: [{ at: 'center', dx: -160, label: '翻過的田土' }, { at: 'center', dx: 120, dy: 30, label: '稻草堆' }, { at: 'east_arrival', dx: -140, label: '水溝' }] },
      { t: 'choice', _si: 2, map: 'W_R02_05', at: 'west_arrival', dx: 120, u: 'n_t_kappa_mentor', name: '河童長者', pid: 'kappa_elder', key: 'c2_stone', text: '封印石要交給誰？', lines: G.LN('c2_m3.6'),
        opts: [{ label: '交給東村修水閘', v: 'east', lines: G.LN('c2_m3.7') },
          { label: '交給河童導回河道', v: 'kappa', lines: G.LN('c2_m3.8') }] },
      { t: 'fn', _si: 'n1', map: GATE, text: '到水閘，守著他們把石頭放回去', run: fixGate }] });
  const c2dry = () => !!F().c2gate || Q.isDone('c2_m3');   /* 水退了沒 */
  DECO({ map: 'W_R02_07', when: () => Q.active('c2_m3') && Q.cur('c2_m3') && Q.cur('c2_m3')._si === 'n0', who: [['n_t_kappa_mentor', '河童長者', 500, 640, ['跟我來。窩就在水窪那裡。'], { pid: 'kappa_elder' }], ['n_kappa_child', '小河童', 250, 720, ['……冷。', '……草鋪濕了，睡不著。'], { }], ['n_kappa_child', '小河童', 400, 735, ['……你是來趕我們的嗎？', '……長者說，不可以靠近人類。'], { }]] });
  DECO({ map: 'W_R02_07', when: () => c2dry() && C('c2_stone') === 'kappa', props: [[OBJ('kappa_nest'), 330, 667]] });
  DECO({ map: 'W_R02_07', when: () => c2dry() && C('c2_stone') === 'east' && !Q.isDone('c2_after'), props: [[OBJ('kappa_nest_flood'), 330, 667]], who: [['n_kappa_child', '小河童', 470, 690, ['……草鋪還是濕的。', '……長者說，我們要搬到很遠的地方。'], { }]] });
  DECO({ map: GATE, when: () => !!F().c2gate, props: [[OBJ('seal_seat_set'), 1010, 556]] });
  /* 東村掛藍布、西村掛橙布；和好以後兩種布一起掛在水閘旁，看得到對岸的人來串門子 */
  const c2pal = () => Q.isDone('c2_after') && C('c2_stone') === 'kappa';
  DECO({ map: EAST, when: () => F().ch2 && !c2dry(), who: [['n_t_human_carrier', '賣魚的阿六', 232, 592, ['河一亂，魚都不知道躲去哪了。', '架上這三條是最後的。……不賣，留給孩子。']],
    ['n_t_human_townswoman', '染布的阿藍', 470, 590, ['藍布是我們東村的。曬乾了，下田就綁在頭上。', '水濁成這樣，布染出來都是泥的顏色。']],
    ['n_grey_elder', '修船的源治', 1310, 596, ['水退了沒？……我一天問三次，自己都煩。', '船底朝天，也比漂走好。']]] });
  DECO({ map: EAST, when: c2dry, who: [['n_t_human_carrier', '賣魚的阿六', 232, 592, ['今天有鱒魚。……河乾淨了，牠們自己會回來。', '要活的還是烤的？烤的要等，我手慢。']],
    ['n_t_human_townswoman', '染布的阿藍', 470, 590, ['水清了，藍色才染得出來。你看，像不像天？', '門口那隻白鷺是我染的。飛了三年，還沒飛走。']],
    ['n_grey_elder', '修船的源治', 1310, 596, ['船都下水了。剩這兩條，等人來領。', '敲三下，聲音悶的地方就是要補的地方。']]] });
  DECO({ map: 'T_ashihomura', when: () => F().ch2, props: [[OBJ('orange_cloth_rack'), 868, 444]] });
  DECO({ map: GATE, when: c2pal, props: [[OBJ('blue_cloth_rack'), 330, 548], [OBJ('orange_cloth_rack'), 1420, 548]], who: [['n_p_gohei', '五平', 640, 600, ['今天換我們開閘。……真穗，妳看好了，水有分妳一半。', '輪到西村那天，她也會喊我來看。'], { pid: 'gohei' }], ['n_maho', '真穗', 1130, 610, ['五平開閘的時候，嘴巴比水還吵。', '兩邊都有人在，水就不會只往一邊跑。'], { pid: 'maho' }]] });
  DECO({ map: EAST, when: c2pal, props: [[OBJ('orange_cloth_rack'), 1160, 560]], who: [['n_fuyuno', '西村的人', 1060, 600, ['五平說缺人補網，我就過來了。', '那邊那塊橙布是我掛的。……好看吧？']]] });
  DECO({ map: 'T_ashihomura', when: c2pal, who: [['n_t_human_carrier', '東村的人', 1000, 520, ['來還上次借的鋤頭。……順便喝碗茶。']]] });
  Q.add({ id: 'c2_m4', ch: 2, main: true, after: 'c2_m3', title: '河灣的河童大將', desc: '河灣深處，河童大將被黑符纏住了。', reward: { exp: 100 }, mig: { v: 1, m: [0] },
    steps: [{ t: 'fn', _si: 'n0', map: 'W_R02_06', text: '前往河灣小徑', run: (q, done) => SCENE(q, done, S => { const kp = C('c2_stone') === 'kappa'; if (G.FLOOD) G.FLOOD(2.5, 0.03);
        S.later(110, () => S.say([...G.LN('c2_m4.1'), kp ? say('kappa_elder', '水交給我們！你們走中間！') : say('gohei', '你們先別過去！我叫人把閘關小！'), nar(kp ? '（河童們跳進水裡，把水往兩邊推開。中間露出一塊沙地。）' : '（上游傳來水閘落下的聲音。水退了一截，中間露出一塊沙地。）')], () => { if (G.FLOOD) G.FLOOD(0.7, 0.014); S.later(130, () => S.end()); })); }) },
      { t: 'goto', _si: 0, map: 'W_R02_06', text: '前往河灣小徑', lines: () => G.LN('c2_m4.2') }] });
  Q.bossMod.W_R02_06 = () => C('c2_stone') === 'kappa' ? { hp: 0.85, msg: '河童們纏住了河童大將的腳' } : C('c2_stone') === 'east' ? { hp: 1.15, atk: 1.1, msg: '被背叛的怒氣讓河童大將更強了' } : null;
  Q.add({ id: 'c2_s_cow', ch: 2, mig: { v: 1, m: [0, 2] }, title: '五平的牛', desc: '五平家的牛在大水後跑丟了。', reward: { gold: 90, exp: 80 },
    giver: { map: 'T_ashihomura', at: 'east_arrival', dx: -120, u: 'n_p_otoku', name: '阿德婆婆', pid: 'otoku', lines: G.LN('c2_s_cow.1') },
    steps: [{ t: 'talk', map: 'W_R02_01', at: 'west_arrival', dx: 200, u: 'n_a_cow', name: '迷路的牛', text: '在河堤找到牛', lines: [...G.LN('c2_s_cow.2'), ...丸('牠說：草比較好吃。')] },
      { t: 'fn', _si: 'n0', map: 'W_R02_01', text: '牽牛往東村走，別靠近河邊', run: (q, done) => SCENE(q, done, S => { const cow = S.who('n_a_cow', '五平的牛', 340, 610, { an: true }); S.follow(cow, true); let said = 0, stop = 0;
        /* 堤上靠河那一側水聲大：牛走進去就停下來，往回退 */
        S.every(() => { const n = cow.n; S.aim(1400, 660); if (!n || stop) return; if (n.x > 1330) { stop = 1; S.follow(cow, false); return S.end(); }
          if (n.y < 590 && n.x > 460) { stop = 1; S.follow(cow, false); const back = () => S.walk(cow, Math.max(330, n.x - 130), 660, () => { stop = 0; S.follow(cow, true); }, 1.6);
            if (said) { S.bub(cow, '……哞。', 120); return back(); } said = 1; S.say(Lx(nar('（牛停下來，耳朵往後貼，怎麼拉都不動。）'), 蒼('……怕水聲？大水那晚嚇到了吧。'), ifp('shiro', '……繞田那邊走。離河遠一點。')), back); } }); }) },
      { t: 'talk', _si: 1, map: EAST, at: 'center', dx: -80, u: 'n_p_gohei', name: '五平', pid: 'gohei', text: '把牛還給五平', lines: () => [...G.LN('c2_s_cow.3'), C('c2_stone') === 'kappa' ? say('gohei', '河童的事……我會再想想。') : say('gohei', '水閘修好了，以後牛也不會再被沖走。')] }] });
  Q.add({ id: 'c2_s_box', ch: 2, title: '水閘下的古箱', desc: '水閘退水後，露出一個古老的木箱。', reward: { exp: 100, mat: { jade: 1 } },
    giver: { map: 'W_R02_04', at: 'west_arrival', dx: 140, u: 'n_makinosuke', name: '槇之介', pid: 'makinosuke', need: () => Q.isDone('c2_m2'), lines: G.LN('c2_s_box.1') },
    steps: [{ t: 'look', map: 'W_R02_04', at: 'center', dx: -120, label: '古箱', text: '打開古箱', lines: [...G.LN('c2_s_box.2'), ...雪('……器？'), ...蒼('先帶回去，給文也看看。')] },
      { t: 'talk', map: 'hub_city', at: 'center', dx: -60, dy: -60, u: 'n_fumiya', name: '文也', pid: 'fumiya', text: '把古約交給文也', lines: G.LN('c2_s_box.3') }] });
  Q.add({ id: 'c2_s_song', ch: 2, title: '渡船夫的歌', desc: '渡船夫說，河上的老歌能讓河水安靜。', reward: { gold: 70, exp: 70 },
    giver: { map: EAST, at: [800, 874], u: 'n_sohachi', name: '渡船夫・宗八', need: () => Q.isDone('c2_m1'), lines: G.LN('c2_s_song.1') },
    steps: [{ t: 'talk', map: 'T_ashihomura', at: 'center', dx: 120, u: 'n_p_otoku', name: '阿德婆婆', pid: 'otoku', text: '向村裡的老人問歌詞', lines: G.LN('c2_s_song.2') },
      { t: 'talk', map: EAST, at: [800, 874], u: 'n_sohachi', name: '渡船夫・宗八', text: '把歌詞告訴宗八', play: (q, nx) => SCENE(q, nx, S => { const no = G.LN('c2_s_song.3'), A9 = '河啊河，你從山上來', B9 = '要往海裡去', C9 = '路上別帶走孩子';
        S.ask(G.LN('c2_s_song.4'), [[B9, no, false], [A9, G.LN('c2_s_song.5'), 1], [C9, no, false]], () => S.ask(G.LN('c2_s_song.6'), [[C9, no, false], [B9, G.LN('c2_s_song.7'), 1]], () =>
          S.say(Lx(...G.LN('c2_s_song.8'), ifp('shiro', '……別停。水聲比剛才輕了。'), 蒼('唱慢些。岸上的人也聽得見。')), () => S.end()))); }, { quiet: false }), lines: [...G.LN('c2_s_song.9'), ...丸('……河在聽。')] }] });
  Q.add({ id: 'c2_b_mud', ch: 2, boss: true, postBoss: true, title: '河童的清淤', desc: '河童長者請你幫忙清掉堵塞河道的泥妖。', reward: { gold: 150, exp: 150, mat: { jade: 2 } },
    giver: { map: 'W_R02_05', at: 'west_arrival', dx: 120, u: 'n_t_kappa_mentor', name: '河童長者', pid: 'kappa_elder', need: () => F().boss_W_R02_06, lines: () => [C('c2_stone') === 'kappa' ? say('kappa_elder', '恩人！河道是回來了，可上游沖下來一堆泥妖。') : say('kappa_elder', '……你還敢來？哼。算了，河道塞住，人類的田也會淹。'), ...G.LN('c2_b_mud.1')] },
    steps: [{ t: 'kill', map: 'W_R02_05', at: 'center', n: 6, foes: ['aokappa', 'akakappa'], text: '清除泥妖' },
      { t: 'talk', map: 'W_R02_05', at: 'west_arrival', dx: 120, u: 'n_t_kappa_mentor', name: '河童長者', pid: 'kappa_elder', text: '回報河童長者', lines: G.LN('c2_b_mud.2') }],
    done() { F().kappaFriend = 1; } });
  Q.homeText = () => G.SC.id === 'hub_shrine' ? '和小雪說話' : '和小雪一起回神社';   /* 後日談最後一步：回到神社點小雪才說（r3.879.0；原本一進神社就自動開口） */
  Q.add({ id: 'c2_after', ch: 2, main: true, postBoss: true, silent: true, title: '後日談・兩岸', need: () => F().boss_W_R02_06, reward: { exp: 100 },
    steps: [{ t: 'cut', map: 'W_R02_01', lines: () => C('c2_stone') === 'kappa' ? G.LN('c2_after.1') : [...G.LN('c2_after.2'), ...雪('河童搬走了。……西村的田，下一場雨還是會淹。')] },
      { t: 'cut', map: 'W_R02_01', lines: [...G.LN('c2_after.3'), act(() => Q.join('shion'))] },
      { t: 'talk', home: 1, map: 'hub_shrine', at: 'xue_stand', name: '小雪', pid: 'xue', get text() { return Q.homeText(); }, lines: [...雪('黑符上的「道」……我想起來了。', '神社的古冊裡記載過，一位很久以前離開神社的陰陽師——道摩。', '如果真是他……他要的，大概不只是封印。')] }] });

  /* ======================= 第三章 ======================= */
  /* r3.847.0：隊伍真的有 13 隻（長者不算在內） */
  const FX9 = (u, name, off, dy, o) => Object.assign({ u, name, off, dy }, o || {});
  /* 隊形：兩盞燈開路 → 長者 → 新娘、撐傘的在她斜後面 → 兩盞燈押後 → 隨行的狐兩兩跟著 */
  const C3MEM = [FX9('n_fox_lantern', '提燈狐', -1.05, -19, { lamp: 1 }), FX9('n_fox_lantern', '提燈狐', -1.05, 19, { lamp: 1 }), FX9('n_t_fox_elder', '狐族長者', 0, 2, { pid: 'fox_elder', lead: 1 }), FX9('n_fox_bride', '新娘', 1, 2), FX9('n_fox_parasol', '撐傘狐', 1.68, -13),
    FX9('n_fox_lantern', '提燈狐', 2.55, -19, { lamp: 1 }), FX9('n_fox_lantern', '提燈狐', 2.55, 19, { lamp: 1 }), ...[[3.3, -15], [3.4, 17], [3.95, 1], [4.5, -16], [4.6, 18], [5.15, -2], [5.6, 16]].map(([o, d]) => FX9('n_a_fox', '隨行狐', o, d))];
  const C3W = { start: '走吧，腳步放慢。新娘的步子亂不得。', wait: '劍士，別走太遠，隊伍跟不上。', low: '撐住！燈不能滅！' };
  const c3leg = (map, text, path, ambush, end, lines) => ({ t: 'fn', map, at: path[0], text, run: (q, done) => { if (G.C3FOX) try { G.C3FOX.stage(map); } catch (x) {}
    const s = q.steps.find(x => x.map === map && x.t === 'fn'), L = s && s.lines ? (typeof s.lines === 'function' ? s.lines() : s.lines) : null;
    G.QSTAGE.convoy({ map, path, members: C3MEM, speed: 0.75, title: '護送迎親隊', sub: '跟著隊伍走，別讓狐火靠近', barLabel: '迎親隊安危', failTitle: '迎親隊被打散了',
      ambush: ambush.map(a => Object.assign({}, a, L && a.useLines ? { dlg: L } : {})), lines: Object.assign({ end }, C3W), outro: lines }, done); } });
  /* 停下來數人：13 隻站成兩排，走近看，覺得誰怪就指誰（記在 c3odd，下一個任務會有人提） */
  function c3count(q, done) { SCENE(q, done, S => { const cx = 836, A = [], el = S.who('n_t_fox_elder', '狐族長者', 470, 716, { pid: 'fox_elder', face: 1 });
      const put = (u, x, y, k, o) => { const n = S.pet(u, cx + (x - cx) * 0.55, y + 6, k, Object.assign({ face: 1, ph: A.length * 210 }, o || {})); S.go(n, x, y, () => { n.face = -1; }, 1.6); A.push(n); return n; };
      const b2 = [600, 690, 780, 870, 960, 1050], F = ['n_fox_lantern', 'n_a_fox', 'n_fox_lantern', 'n_a_fox', 'n_fox_lantern', 'n_a_fox']; b2.forEach((x, i) => put(F[i], x, 604, F[i] === 'n_a_fox' ? 0.5 : 1));   /* 兩排隔開：前排的名牌才不會壓在後排的人身上 */
      const small = put('n_a_fox', 556, 724, 0.32), lan = put('n_fox_lantern', 646, 722, 1), f2 = put('n_a_fox', 736, 728, 0.5), br = put('n_fox_bride', 826, 720, 1, { noSh: 1 }), box = put('n_a_fox', 930, 728, 0.52), par = put('n_fox_parasol', 1030, 722, 1); put('n_a_fox', 1118, 728, 0.5);
      const bento = S.prop(OBJ('bento_box'), 930, 728.5, { wk: 0.34 }); S.every(() => { bento.x = box.x - box.face * 2; bento.y = box.y + 0.5; bento.bob = -G.HERO_H * G.SC.depth(box.y) * 0.4; par.rot = 0.12 + Math.sin(S.t * 0.03) * 0.05; });   /* r3.883.0：提燈狐不再左右抖（原本每格來回移 1 像素，放大看是一直抖） */
      const P9 = [['提燈狐', 646, 744, G.LN('54_story_a.7')], ['撐傘狐', 1030, 744, G.LN('54_story_a.8')],
        ['背禮盒的狐', 930, 748, G.LN('54_story_a.9')], ['最小的狐', 556, 744, G.LN('54_story_a.10')],
        ['新娘', 826, 744, G.LN('54_story_a.11')]];
      const pick = nm => { F1().c3odd = nm; F1()['c3odd_' + (nm === '新娘' ? 'bride' : nm)] = 1; G.SAVE.markDirty(); P9.forEach((_, i) => S.rm('p' + i));
        S.say(nm === '新娘' ? [...G.LN('54_story_a.12'), ...蒼('我只說我看到的。她的鞋是乾淨的。'), ...G.LN('54_story_a.13')]
          : [say(nm, '不是我！我從家門口就在了！'), ...G.LN('54_story_a.14'), ...蒼('……抱歉。'), ...G.LN('54_story_a.15')], () => { S.clear(); S.end(); }); };
      S.here('新娘', '提燈狐', '撐傘狐', '背禮盒的狐', '最小的狐'); S.cam(836, 640);
      S.later(70, () => S.say([...G.LN('54_story_a.16'), ...雪('還是多一隻。'), ...G.LN('54_story_a.17')], () => { S.cam();
        P9.forEach(([nm, x, y, L], i) => S.pt('p' + i, x, y, nm, () => S.say(L, () => S.ask(G.LN('54_story_a.18'), [['就是這一隻', [], 1], ['再看看別的', [], 0]], v => v && pick(nm))), { obj: null, free: 1, kind: 'talk' })); })); }); }
  const F1 = G.FN.flags;
  const C3LEGS = () => [
    c3leg('W_R03_01', '護送迎親隊走過紅葉狐徑', ['center', 'east_arrival'], [{ at: 0.45, foes: ['kitsunebi'], n: 3, side: 'front', title: '假的狐火！', sub: '別讓它們靠近隊伍', line: '……那狐火的顏色不對！不是我們點的！' }], '過了這段，就是迎親小路。'),
    { t: 'fn', map: 'W_R03_02', at: 'west_arrival', text: '護送迎親隊走過迎親小路', run: (q, done) => { const L2 = (path, amb, o) => Object.assign({ map: 'W_R03_02', path, members: C3MEM, speed: 0.75, title: '護送迎親隊', sub: '跟著隊伍走，別讓狐火靠近', barLabel: '迎親隊安危', failTitle: '迎親隊被打散了', ambush: amb, lines: C3W }, o || {});
        G.QSTAGE.convoy(L2(['west_arrival', 'center'], [{ at: 0.55, foes: ['kitsunebi', 'yokyubi'], n: 3, title: '狐火又來了', sub: '從兩側包過來', line: '靠緊！別讓隊伍斷開！' }], { stay: 1 }), mem => { for (const n of mem || []) { G.NPC = G.NPC.filter(x => x !== n); G.AMB.list = G.AMB.list.filter(x => x !== n); }
          c3count(q, () => G.QSTAGE.convoy(L2(['center', 'east_arrival'], [{ at: 0.44, foes: ['kitsunebi'], n: 4, side: 'front', title: '前面也有', sub: '先清出一條路', pline: ['shiro', '……前面那團，味道跟剛才一樣。'] }], { lines: Object.assign({ end: '前面是稻架，再撐一下。' }, C3W, { start: '走吧。別停太久。' }) }), done)); }); } },
    c3leg('W_R03_03', '擊退襲擊隊伍的狐火，護送到迎賓大廳', ['west_arrival', 'center', 'east_arrival'], [{ at: 0.42, foes: ['kitsunebi', 'yokyubi'], n: 5, elite: 1, useLines: 1, title: '狐火從稻架兩側竄出', sub: '守住迎親隊' }], '……到了。迎賓大廳就在前面。')];
  Q.add({ id: 'c3_m1', ch: 3, main: true, title: '迎親隊', desc: '護送狐族的迎親隊走過狐路。', reward: { exp: 200, gold: 120 }, need: () => F().ch3,
    steps: [{ t: 'talk', map: 'W_R03_01', at: 'center', u: 'n_t_fox_elder', name: '狐族長者', pid: 'fox_elder', text: '和迎親隊會合', lines: [...G.LN('c3_m1.1'), ...丸('交給我。……味道不對的，我聞得出來。')] },
      /* r3.796.0：護送改成真的走——迎親隊照隊形走過紅葉狐徑 → 迎親小路 → 稻架農家，路上遇伏（356 convoy） */
      ...C3LEGS(),
      { t: 'talk', map: 'W_R03_04', at: 'center', dx: -100, u: 'n_hanasumi', name: '花澄', pid: 'hanasumi', text: '在迎賓大廳找花澄', lines: [...G.LN('c3_m1.2'), ...雪('沒有眨眼……')] }] });
  Q.add({ id: 'c3_m2', ch: 3, main: true, after: 'c3_m1', title: '沒有影子的新娘', desc: '新娘似乎不是狐。', reward: { exp: 200, gold: 100 },
    /* r3.847.0：當著她的面試三件事（看舞 → 敬茶 → 移燈）；太早做，她會轉頭盯著你，過一會兒才能再試 */
    steps: [{ t: 'fn', _si: 0, map: 'W_R03_04', text: '在宴席上試探新娘', lines: 蒼('她就坐在那裡。別讓她發現我們在試她。'), run: (q, done) => SCENE(q, done, S => { const FX = G.C3FOX; if (FX) FX.stage('W_R03_04'); const br = () => FX && FX.bride(), B = [916, 729]; let st = 0;
        S.who('n_t_fox_elder', '狐族長者', 640, 640, { pid: 'fox_elder', face: 1 }); const ha = S.who('n_hanasumi', '花澄', 700, 742, { pid: 'hanasumi', face: 1 }); S.prop(OBJ('banquet_cup_table'), 800, 800); const lamp = S.prop(OBJ('banquet_lantern'), 1190, 690);
        S.lamp(() => [lamp.x, lamp.y - HHY(lamp.y) * 0.92], 1.05, 0.26);   /* r3.883.0：燈籠只有柔柔的光；原本拿鬼火的特效蓋在上面，燈籠上一直有一團火在閃 */
        const stare = d => { const n = br(); if (n) n.face = d || (G.H.x < n.x ? -1 : 1); }, bad = (id, L, re) => { S.rm(id); stare(); S.say(L, () => S.later(260, () => { stare(1); re(); })); };
        const dance = () => S.pt('d', 700, 764, '花澄', () => { S.rm('d'); S.say([...蒼('花澄，跳一小段。跳給新娘看。'), ...G.LN('c3_m2.1')], () => { S.cam(860, 660); S.walk(ha, 850, 748, () => { S.do(ha, 'fan_dance'); S.later(70, () => S.do(ha, 'fan_dance')); S.later(140, () => S.say(G.LN('c3_m2.2'), () => S.walk(ha, 700, 742, () => { S.cam(); st = 1; S.say(G.LN('c3_m2.3')); }, 1.8))); }, 1.6); }); }, { obj: null, free: 1, kind: 'talk' });
        const tea = () => S.pt('t', 800, 816, '茶', () => { if (st < 1) return bad('t', G.LN('c3_m2.4'), tea); S.rm('t'); S.cam(870, 670);
          S.say([...雪('新娘子，喝口茶吧。走了一整天了。'), ...G.LN('c3_m2.5'), ...雪('（退回來）……她的手，是乾的。像紙一樣乾。')], () => { S.cam(); st = 2; }); }, { obj: null, free: 1 });
        const light = () => S.pt('l', 1190, 712, '燈籠', () => { if (st < 2) return bad('l', G.LN('c3_m2.6'), light); S.rm('l');
          S.say(蒼('這盞燈太暗了。我換個位置。'), () => { S.cam(900, 670); S.go(lamp, B[0] + 96, B[1] - 6, () => S.later(30, () => S.say([...G.LN('c3_m2.7'), ...蒼('……沒有影子。'), ...雪('是紙做的式神。那真的新娘，一定不在這裡。')], () => { S.clear(); S.end(); })), 1.4); }); }, { obj: null, free: 1 });
        S.say(Q.sl(q, 0), () => { dance(); tea(); light(); }); }) },
      { t: 'choice', map: 'W_R03_04', at: 'center', dx: -100, u: 'n_t_fox_elder', name: '狐族長者', pid: 'fox_elder', key: 'c3_bride', text: '要揭穿假新娘嗎？', lines: [...G.LN('c3_m2.8'), ...蒼('跟著她，就能找到藏人的地方。')],
        opts: [{ label: '當場揭穿', v: 'reveal', lines: G.LN('c3_m2.9') },
          { label: '將計就計，跟蹤她', v: 'follow', lines: G.LN('c3_m2.10') }] }] });
  Q.add({ id: 'c3_m3', ch: 3, main: true, after: 'c3_m2', title: '契約鳥居', desc: '找出藏著真新娘的鳥居。', reward: { exp: 220, gold: 140 },
    steps: [{ t: 'cut', map: 'W_R03_05', lines: () => C('c3_bride') === 'follow' ? [...G.LN('c3_m3.1'), ...雪('……這是寫給誰的？'), ...G.LN('c3_m3.2')] : [...G.LN('c3_m3.3'), ...丸('往鳥居坂去了。')] },
      { t: 'kill', map: 'Q_night_rice', at: 'center', n: 5, foes: ['shikigami_doll', 'shikigami'], elite: '式神的護衛', text: '夜裡到月夜稻田，截下式神的護衛',
        outro: () => G.LN('c3_m3.4').concat(C('c3_bride') === 'follow'
          ? [...G.LN('c3_m3.5'), ...雪('鳥居那麼多，要怎麼找？'), ...G.LN('c3_m3.6')]
          : [...G.LN('c3_m3.7'), ...雪('……這是寫給誰的？'), ...G.LN('c3_m3.8')]) },
      /* r3.847.0：五座都不標記。真的有影子、狐火往裡面飄；假的沒有影子、狐火在門口打轉。走進假的會從坡下走出來 */
      { t: 'fn', _si: 2, map: 'W_R03_07', text: '從五座鳥居裡找出真的三座', lines: G.LN('c3_m3.9'), run: (q, done) => SCENE(q, done, S => { const X = [[300, 640], [560, 690], [836, 632], [1112, 690], [1370, 640]], R = [1, 1, 1, 0, 0].map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]); let got = 0, miss = 0;
        const T9 = X.map(([x, y], i) => S.prop(OBJ('torii_true'), x, y, { wk: 1.15, shd: R[i] ? 0.5 : 0 }));
        S.every(() => { if (S.t % 26) return; X.forEach(([x, y], i) => { if (T9[i].ok) return; const k = HHY(y), a0 = Math.random() * 6.283; S.fx('fx_foeorb', 'fox', R[i] ? { x, y, size: k * 0.34, tpf: 5, loop: 4, add: 1, at: u => { const q9 = Math.min(1, u / 70); return [x + Math.cos(a0) * k * 0.5 * (1 - q9), y + k * 0.5 * (1 - q9) - k * 0.45 - q9 * k * 0.1, 0]; } }
            : { x, y, size: k * 0.34, tpf: 5, loop: 4, add: 1, at: u => [x + Math.cos(a0 + u * 0.07) * k * 0.55, y + k * 0.16 + Math.sin(a0 + u * 0.07) * k * 0.16 - k * 0.4, 0] }); }); });
        const SAY9 = ['對。', '你走路倒是不猶豫。', '老祖宗在看了。別東張西望。'];
        const go = i => { const [x, y] = X[i], H = G.H; S.rm('t' + i); H.face = x < H.x ? -1 : 1; S.smoke(H.x, H.y, 1); S.fx('fx_seal_big', 'mend', { x, y: y - HHY(y) * 0.6, size: HHY(y) * 1.4, by: 'w', tpf: 3, add: 1, tint: R[i] ? '170,210,255' : '255,170,120' });
          if (R[i]) { T9[i].ok = 1; H.x = x; H.y = y + 26; S.later(20, () => S.say([say('kuzuha', SAY9[got++])], () => { if (got >= 3) S.end(); })); return; }
          miss++; H.x = X[0][0] - 130; H.y = 690; H.face = 1; S.smoke(H.x, H.y, 1); S.later(20, () => S.say([...G.LN('c3_m3.10'), say('kuzuha', miss === 1 ? '哦，你回來啦。' : '……我可以假裝沒看到。')], () => pt(i))); };
        const pt = i => S.pt('t' + i, X[i][0], X[i][1] + 22, '走進鳥居', () => go(i), { obj: null, free: 1 });
        S.say(Q.sl(q, 2), () => X.forEach((_, i) => pt(i))); }) }] });
  Q.add({ id: 'c3_m4', ch: 3, main: true, after: 'c3_m3', title: '九尾的考驗', desc: '鳥居深處，九尾在等。', reward: { exp: 100 },
    steps: [{ t: 'talk', map: 'W_R03_07', at: 'center', dx: -80, u: 'n_t_fox_elder', name: '狐族長者', pid: 'fox_elder', text: '在鳥居前與狐族長者會合', lines: G.LN('c3_m4.1') },
      /* r3.847.0：狐火圍上來，拔不拔刀。不拔，火自己讓開；拔了，要打完才過得去（九尾打完會提） */
      { t: 'fn', _si: 'n0', map: 'W_R03_07', text: '走進最後一座鳥居', run: (q, done) => SCENE(q, done, S => { const H = G.H, c = [H.x, H.y], N = 12, W = []; let r = 5.2, md = 0; for (let i = 0; i < N; i++) { const n = S.pet('kitsunebi', c[0], c[1], 0.55, { a: 0, ph: i * 140, noSh: 1 }); n.an = i / N * 6.283; W.push(n); }
        S.every(() => { const k = HHY(c[1]); if (md === 0 && r > 1.5) r -= 0.018; if (md === 3 && r > 0.85) r -= 0.03; W.forEach(n => { if (md === 2) { n.x += n.dv * 2.2; n.a = Math.max(0, n.a - 0.012); return; } n.an += 0.006; n.x = c[0] + Math.cos(n.an) * k * r; n.y = c[1] + Math.sin(n.an) * k * r * 0.42; n.face = n.x > c[0] ? -1 : 1; n.a = Math.min(1, (n.a || 0) + 0.02); }); if (md === 0 || md === 3) { H.x = c[0]; H.y = c[1]; } });
        S.later(150, () => S.say([...G.LN('c3_m4.2'), { choice: [{ label: '把手從刀上移開', then: [act(() => { md = 3; })] }, { label: '拔刀', then: [act(() => { md = 4; })] }] }], () => {
          if (md === 3) { F1().c3calm = 1; G.SAVE.markDirty(); S.later(70, () => S.say(G.LN('c3_m4.3'), () => { W.forEach(n => { n.dv = n.x > c[0] ? 1 : -1; n.face = n.dv; }); md = 2; S.later(80, () => S.say(G.LN('c3_m4.4'), () => S.end())); })); return; }
          F1().c3draw = 1; G.SAVE.markDirty(); W.forEach(n => S.drop(n)); S.fight('狐火撲了上來', [{ t: ['kitsunebi'], n: 6 }], () => S.say(G.LN('c3_m4.5'), () => S.end())); })); }) }],
    done() { Q.join('kuzuha'); } });
  Q.bossMod.W_R03_07 = () => C('c3_bride') === 'reveal' ? { hp: 0.85, msg: '九尾的分身少了一半' } : C('c3_bride') === 'follow' ? { hp: 1.1, msg: '九尾察覺了你的試探' } : null;
  Q.add({ id: 'c3_s_scarecrow', ch: 3, title: '會走路的稻草人', desc: '稻架農家的稻草人，晚上會自己走動。', reward: { gold: 100, exp: 90 },
    giver: { map: 'W_R03_03', at: 'west_arrival', dx: 140, u: 'n_maho', name: '農婦', pid: 'farm_wife', lines: G.LN('c3_s_scarecrow.1') },
    /* r3.847.0：夜裡跟在稻草人後面，看牠在水邊等誰；靠太近牠會裝不動 */
    steps: [{ t: 'fn', _si: 0, map: 'Q_night_rice', text: '夜裡到月夜稻田，跟著稻草人', run: (q, done) => SCENE(q, done, S => { const H = G.H, k9 = HHY(620), sc = S.prop(OBJ('scarecrow'), 330, 650, { wk: 0.95, face: 1 }), BL = 'a/p/objs/item_old_gate_bell.webp'; let hop = 0, bell = null, shy = 0; H.x = 190; H.y = 690; H.face = 1;
        S.every(() => { if (sc.moving) { hop += 0.17; sc.bob = -Math.abs(Math.sin(hop)) * k9 * 0.17; if (Math.abs(Math.sin(hop)) < 0.16 && S.t % 3 === 0) S.fx('x2_core', 'fx_dust', { x: sc.x, y: sc.y, size: k9 * 0.5, by: 'w', tpf: 3, a: 0.4, layer: 'g' }); } else sc.bob = (sc.bob || 0) * 0.7; if (bell) { bell.x = sc.x + k9 * 0.4; bell.y = sc.y + 0.5; bell.bob = sc.bob - k9 * 0.5; } });
        const home = () => { S.lead(sc, [[930, 640], [700, 680]], { spd: 1.5, far: 99 }, () => { S.say(G.LN('c3_s_scarecrow.2'), () => S.end()); }); };
        const give = () => { bell = S.prop(BL, sc.x, sc.y, { wk: 0.2 }); G.AU.sfx('ui'); let n = 0; const sh = S.every(() => { n++; sc.jit = Math.sin(n * 0.7) * 3; bell.jit = sc.jit; if (n % 26 === 0) G.AU.sfx('ui'); if (n > 80) { S.off(sh); sc.jit = bell.jit = 0; S.say(G.LN('c3_s_scarecrow.3'), home); } }); };
        const pond = () => { S.cam(960, 560); sc.face = 1; S.later(60, () => S.say(G.LN('c3_s_scarecrow.4'), () => { S.cam(); S.pt('g', 1040, 566, '水閘', () => { S.rm('g'); S.say(G.LN('c3_s_scarecrow.5'), () => { sc.face = -1; S.later(24, () => S.say([...G.LN('c3_s_scarecrow.6'), ...蒼('……你在等牠的主人？'), ...G.LN('c3_s_scarecrow.7')], give)); }); }, { obj: null, free: 1 }); })); };
        const look = (t, f) => () => S.later(20, () => { sc.face = -sc.face; if (t) S.say(t); });
        S.say(G.LN('c3_s_scarecrow.8'), () => S.lead(sc, [[500, 610, 70, look([...G.LN('c3_s_scarecrow.9'), ...蒼('牠在找東西。')])], [700, 700, 70, look()], [860, 620, 60, look()], [975, 588]], { spd: 1.25, near: 1.05, far: 4.2, onNear: () => { sc.bob = 0; if (!shy++) S.say(Lx(nar('（稻草人停住了，張開手，假裝自己一直站在這裡。）'), ifp('shiro', '……裝得還挺像。'))); }, onFar: () => {} }, pond)); }) },
      { t: 'talk', map: 'W_R03_03', at: 'west_arrival', dx: 140, u: 'n_maho', name: '農婦', pid: 'farm_wife', text: '告訴農婦真相', lines: G.LN('c3_s_scarecrow.10') }] });
  /* r3.848.0：停在田邊的迎親隊（截下式神護衛那一步） */
  DECO({ map: 'Q_night_rice', when: () => { const s = (G.SAVE.data.qs || {}).c3_m3; return !!(s && !s.done && s.s === 1); }, who: [['n_fox_lantern', '提燈狐', 268, 606, ['……前、前面有東西。', '燈還亮著。我有好好拿著。']], ['n_fox_parasol', '撐傘狐', 336, 612, ['表姐還在等我們。']], ['n_fox_lantern', '提燈狐', 200, 604, ['劍士，拜託你了。']], ['n_a_fox', '隨行狐', 304, 650, null], ['n_a_fox', '隨行狐', 390, 636, null]] });
  DECO({ map: 'Q_night_rice', when: () => Q.isDone('c3_s_scarecrow'), props: [[OBJ('scarecrow'), 975, 588, { wk: 0.95 }], ['a/p/objs/item_old_gate_bell.webp', 1012, 588.5, { wk: 0.2, bob: -46 }]] });
  Q.add({ id: 'c3_s_dance', ch: 3, title: '狐嫁祭的舞', desc: '花澄想在祭典上跳完整的狐舞。', reward: { gold: 120, exp: 100, mat: { cloth: 3 } },
    giver: { map: 'hub_city', at: 'center', dx: 120, dy: -50, u: 'n_hanasumi', name: '花澄', pid: 'hanasumi', need: () => Q.isDone('c3_m1'), lines: G.LN('c3_s_dance.1') },
    steps: [{ t: 'talk', map: 'W_R03_01', at: 'center', u: 'n_t_fox_elder', name: '狐族長者', pid: 'fox_elder', text: '向狐族長者請教', lines: G.LN('c3_s_dance.2') },
      { t: 'talk', map: 'hub_city', at: 'center', dx: 120, dy: -50, u: 'n_hanasumi', name: '花澄', pid: 'hanasumi', text: '回城陪花澄練舞', lines: G.LN('c3_s_dance.3'),
        /* r3.847.0：陪她練，選一種回頭；狐嫁祭和〈最後一段路〉照選的跳 */
        play: (q, nx) => { const st = q.steps[1], L = typeof st.lines === 'function' ? st.lines() : st.lines, i = Math.max(1, L.findIndex(l => /知道自己在看誰/.test(l.text || ''))), hn = () => G.NPC.find(n => n.name === '花澄' && n.un), mv = (a, f) => act(() => { const n = hn(); if (n && n.un.act[a]) { n.act = a; n.ms = 0; n.st = 'act'; } if (n && f) n.face = f; }), set = v => act(() => { const f = F1(); f.c3dance = v; f['c3dance_' + v] = 1; G.SAVE.markDirty(); });
          G.DLG.start(L.slice(0, i).concat([...G.LN('c3_s_dance.4'), ...蒼('……我？'), { choice: [
            { label: '捨不得地回頭', then: [mv('fan_dance'), ...G.LN('c3_s_dance.5'), set('long')] },
            { label: '笑著回頭', then: [mv('fan_dance'), ...G.LN('c3_s_dance.6'), ...蒼('……娘家會放心。'), ...G.LN('c3_s_dance.7'), set('smile')] },
            { label: '不回頭', then: [mv('adjust_sleeve'), ...G.LN('c3_s_dance.8'), set('none')] }] }], L.slice(i)), nx); } }] });
  Q.add({ id: 'c3_s_kota', ch: 3, title: '小太的賀禮', desc: '小太想送狐族新娘一份賀禮。', reward: { exp: 90 },
    giver: { map: 'W_R01_01', at: 'home_stand', dx: 60, u: 'n_kota', name: '小太', pid: 'kota', need: () => Q.isDone('c3_m1'), lines: G.LN('c3_s_kota.1') },
    steps: [{ t: 'talk', map: 'W_R03_04', at: 'center', dx: 100, u: 'n_t_fox_elder', name: '狐族長者', pid: 'fox_elder', text: '把竹蜻蜓交給狐族', lines: G.LN('c3_s_kota.2') }] });
  Q.add({ id: 'c3_s_medicine', ch: 3, title: '北線送藥', desc: '蓬庵要把藥送到杉林驛站。', reward: { gold: 140, exp: 160, mat: { herb: 3 } },
    giver: { map: 'hub_city', at: 'center', dx: -220, dy: 30, u: 'n_hoan', name: '蓬庵', pid: 'hoan', need: () => F().ch3, lines: [Q.say('hoan', '杉林驛站有人染了風寒。'), Q.say('hoan', '路上的杉林古道最近不太平，年輕人，幫老夫送一趟。')] },
    steps: [{ t: 'kill', map: 'Q_road_cedar', at: 'center', n: 5, foes: ['sanzoku', 'bandit_knife'], eliteT: 'bandit_leader', elite: '山賊頭', text: '清除杉林古道的山賊' },
      { t: 'talk', map: 'Q_post_nikko', at: 'center', dx: 100, u: 'n_fuyuno', name: '驛站的老闆娘', text: '把藥送到杉林驛站', lines: [Q.say('landlady', '蓬庵大夫的藥！太好了！'), Q.say('landlady', '最近往北的客人，都說杉影金稻那邊夜裡有狐火。你們小心。')] }] });
  Q.add({ id: 'c3_b_gift', ch: 3, boss: true, postBoss: true, title: '九尾的回禮', desc: '九尾託你把回禮送到兩岸城與共岸。', reward: { gold: 180, exp: 180, item: [3, 2] },
    giver: { map: 'W_R03_05', at: 'center', u: 'n_t_fox_elder', name: '狐族長者', pid: 'fox_elder', need: () => F().boss_W_R03_07, lines: G.LN('c3_b_gift.1') },
    steps: [{ t: 'talk', map: 'hub_city', at: 'gate', dx: 40, u: 'n_kagetsuna', name: '景綱', pid: 'kagetsuna', text: '把回禮送到景綱手上', lines: G.LN('c3_b_gift.2') },
      { t: 'talk', map: 'W_R02_05', at: 'west_arrival', dx: 120, u: 'n_t_kappa_mentor', name: '河童長者', pid: 'kappa_elder', text: '把回禮送給河童長者', lines: G.LN('c3_b_gift.3') }],
    done() { F().foxFriend = 1; } });

  /* ======================= 第四章 ======================= */
  /* ---------- r3.885.0　留在坑裡的鎬頭：三樣東西 → 雷妖 → 還給槇之介 ---------- */
  Q.add({ id: 'c4_s_pick', ch: 4, title: '留在坑裡的鎬頭', desc: '雷打下來那天，礦工把工具丟在坑裡。有一把，是槇之介的爹留下來的。', reward: { gold: 180, exp: 220, item: [4, 2] },
    giver: { map: 'W_R04_03', at: 'center', dx: -140, u: 'n_koroku', name: '小六', pid: 'koroku', need: () => !!F().boss_W_R04_07, lines: G.LN('c4_s_pick.1') },
    steps: [{ t: 'fn', map: 'E04_1', at: 'center', text: '到雷擊礦坑，找回丟在裡面的工具', run: (q, done) => SCENE(q, done, S => { const L = [['miner_tools', 330, 566, 0.95, '刻著字的工具箱', G.LN('c4_s_pick.2')], ['mine_bucket', 800, 596, 0.42, '沒喝完的水', G.LN('c4_s_pick.3'), 1], ['hoe', 1350, 556, 0.62, '冒藍光的洞口', G.LN('c4_s_pick.4'), 2]]; let n = 0;
        L.forEach(([o, x, y, wk, nm, T4, k], i) => { const P = S.prop(OBJ(o), x, y, { wk }); S.pt('t' + i, x, y + 6, nm, () => { S.rm('t' + i); S.say(T4, () => { if (k !== 1) S.drop(P); n++; const end = () => n >= 3 && S.later(20, () => S.say(G.LN('c4_s_pick.5'), () => { S.end(); G.HUB.travel(0, '你們把工具扛出礦坑，外面的風好涼……', [], 'W_R04_03'); }));
              if (k === 2) S.fight('坑裡的雷', [{ t: ['fushiikazuchi'], n: 3 }, { t: ['fushiikazuchi', 'yamawaro'], n: 4 }], end); else end(); }); }, { obj: null, free: 1 }); }); }) },
      { t: 'talk', _si: 1, map: 'W_R04_03', at: 'center', dx: 90, u: 'n_makinosuke', name: '槇之介', pid: 'makinosuke', text: '把鎬頭還給槇之介', lines: G.LN('c4_s_pick.6') }] });
  Q.add({ id: 'c4_m1', ch: 4, main: true, title: '受困的工人', desc: '雷原的工棚裡，還有工人沒逃出來。', reward: { exp: 240, gold: 150 }, need: () => F().ch4,
    steps: [{ t: 'talk', map: 'W_R04_01', at: 'center', u: 'n_p_heihachi', name: '平八', pid: 'heihachi', text: '在運鐵山道找到倖存者', lines: G.LN('c4_m1.1') },
      { t: 'kill', map: 'W_R04_03', at: 'center', n: 6, foes: ['enemy_raiju', 'muraiju'], text: '清除工棚周圍的雷獸幼獸' },
      { t: 'gather', map: 'W_R04_03', text: '救出困住的工人', spots: [{ at: 'west_arrival', dx: 160, label: '倒塌的棚子' }, { at: 'center', dx: -120, label: '木箱下' }, { at: 'center', dx: 160, label: '燒焦的門' }, { at: 'east_arrival', dx: -140, label: '水桶後' }] }] });
  Q.add({ id: 'c4_m2', ch: 4, main: true, after: 'c4_m1', title: '鎮雷符', desc: '天狗長者說，只有修驗者的鎮雷符能壓住雷脈。', reward: { exp: 240, gold: 120 },
    steps: [{ t: 'talk', map: 'W_R04_04', at: 'center', u: 'n_t_tengu_elder', name: '天狗長者', pid: 'tengu_elder', text: '在雷原水井見天狗長者', lines: G.LN('c4_m2.1') },
      { t: 'talk', map: 'hub_shrine', at: 'hall_stand', dx: 80, u: 'n_chogaku', name: '澄岳', pid: 'chogaku', text: '回神社請澄岳畫符', lines: [...G.LN('c4_m2.2'), ...雪('雷紋石……我在夢裡見過。在深山的赤壁上，有一座小祠。')] },
      { t: 'kill', map: 'Q_mountain_cedar', at: 'center', n: 5, foes: ['muraiju', 'enemy_raiju'], text: '穿過巨杉山嶺', cutAt: /霧氣從杉樹間掠過/ },
      { t: 'look', map: 'Q_mountain_redcliff', at: 'center', label: '赤壁的雷紋石', text: '在赤壁棧道的小祠旁找雷紋石', lines: [...G.LN('c4_m2.3'), ...丸('這東西……在叫。')] },
      { t: 'talk', map: 'hub_shrine', at: 'hall_stand', dx: 80, u: 'n_chogaku', name: '澄岳', pid: 'chogaku', text: '把雷紋石交給澄岳', lines: G.LN('c4_m2.4') }] });
  Q.add({ id: 'c4_m3', ch: 4, main: true, after: 'c4_m2', title: '三個雷脈閥', desc: '在雷鳴高原貼符，關掉雷脈閥。', reward: { exp: 260, gold: 160 },
    /* r3.796.0：三個雷脈閥一個一個貼符守住（左→右→中），符燒完落雷關閥；雷獸撲符、陣邊有落雷預警打敵人（356 ritual 無施法者＋雷擊） */
    steps: [{ t: 'fn', map: 'W_R04_05', at: 'center', text: '守住鎮雷符', run: (q, done) => { const V = () => (G.PROPS && G.PROPS.valves && G.PROPS.valves()) || [], F2 = G.FN.flags;
      const go = i => { const v = V()[i]; if (!G.QSTAGE || !v) return done(); const N = ['一', '二', '三'][i];
        G.QSTAGE.ritual({ map: 'W_R04_05', caster: false, p: [v.x, v.y + 34], dur: 22, foes: ['enemy_raiju', 'naruikazuchi'], maxN: 4, every: 300, elite: i === 2, dist: 360, sigil: 'fx_sigil_raiden', tint: '255,226,140', sigK: 0.8, sigA: 0.6, cam: 1.7, bolts: 130, marks: [50], shards: false, inflow: false, fin: 'bolt',
          sfx: ['b_gd_eqfx', 'fx_thunder_hit', '255,230,150', 0.9], title: '守住鎮雷符（' + N + '／三）', sub: '符燒完之前，別讓雷獸撲上去', barLabel: '鎮雷符', doneTitle: '雷脈閥關上了（' + N + '／三）', voice: 'hayate',
          lines: { near: '雷獸撲向符了！快把牠們引開', hit: '符被撞歪了！', 50: i === 0 ? { who: 'hayate', text: '燒一半了！雷脈在往回縮！' } : i === 1 ? { who: 'hayate', text: '這個也快了！' } : { who: 'hayate', text: '最後一個……撐住！' } },
          intro: i === 0 ? [...G.LN('c4_m3.1'), ...蒼('撐住，等符燒完。')] : null,
          onSeal: () => { F2().c4valve = i + 1; G.SAVE.markDirty(); if (G.PROPS && G.PROPS.build) G.PROPS.build(); } }, () => i < 2 ? G.STORY.later(40, () => go(i + 1)) : done()); };
      go(Math.min(2, G.SAVE.data.flags.c4valve || 0)); } },
      { t: 'choice', map: 'W_R04_05', at: 'center', dx: -100, u: 'n_p_heihachi', name: '平八', pid: 'heihachi', key: 'c4_well', text: '雷井要怎麼處理？', lines: G.LN('c4_m3.2'),
        opts: [{ label: '封井', v: 'seal', lines: G.LN('c4_m3.3') },
          { label: '把雷脈改道，礦場繼續開', v: 'divert', lines: G.LN('c4_m3.4') }] }] });
  Q.add({ id: 'c4_m4', ch: 4, main: true, after: 'c4_m3', title: '雷獸', desc: '雷脈的源頭，有一頭發狂的雷獸。', reward: { exp: 100 },
    steps: [{ t: 'goto', map: 'W_R04_07', text: '前往海崖神池', lines: [...G.LN('c4_m4.1'), ...雪('古代的人。……為了封住雷。')] }],
    done() { Q.join('hayate'); } });
  Q.bossMod.W_R04_07 = () => C('c4_well') === 'seal' ? { hp: 0.9, msg: '封井後，雷獸的雷弱了' } : C('c4_well') === 'divert' ? { atk: 1.15, msg: '改道的雷脈全灌進了雷獸身上' } : null;
  Q.add({ id: 'c4_s_letter', ch: 4, title: '平八的家書', desc: '平八想把平安的消息帶給城裡的家人。', reward: { gold: 100, exp: 120 },
    giver: { map: 'W_R04_01', at: 'center', u: 'n_p_heihachi', name: '平八', pid: 'heihachi', need: () => Q.isDone('c4_m1'), lines: G.LN('c4_s_letter.1') },
    steps: [{ t: 'talk', map: 'hub_city', at: 'east_arrival', dx: -160, u: 'n_p_sayuri', name: '小百合', pid: 'sayuri', text: '把信送到城裡', lines: G.LN('c4_s_letter.2') }] });
  Q.add({ id: 'c4_s_feather', ch: 4, title: '白色的羽毛', desc: '颯在找一根白色的羽毛。', reward: { exp: 140 },
    giver: { map: 'W_R04_04', at: 'center', dx: 100, u: 'n_t_tengu_elder', name: '天狗長者', pid: 'tengu_elder', need: () => Q.isDone('c4_m2'), lines: G.LN('c4_s_feather.1') },
    steps: [{ t: 'look', map: 'Q_field_seal_forest', at: 'center', label: '白羽', text: '到神社後山找白羽', lines: G.LN('c4_s_feather.2') },
      /* r3.842.0：颯沒同行時，回神社交給他（原本撿到就結束，羽毛一直沒交出去） */
      { t: 'talk', map: 'hub_shrine', at: 'center', dx: 120, u: null, name: '颯', pid: 'hayate', text: '把白羽交給颯', skip: () => !!(G.PARTY && G.PARTY.list && G.PARTY.list.some(m => m.id === 'hayate')),
        lines: G.LN('c4_s_feather.3') }] });
  Q.add({ id: 'c4_s_valley', ch: 4, title: '回音試煉', desc: '天狗長者想看看你在谷底能撐多久。', reward: { gold: 160, exp: 200, item: [4, 2] },
    giver: { map: 'W_R04_04', at: 'center', dx: -120, u: 'n_t_tengu_elder', name: '天狗長者', pid: 'tengu_elder', need: () => Q.isDone('c4_m2'), lines: [Q.say('tengu_elder', '深山裡有一座谷底盆地，聲音會回來三次。'), Q.say('tengu_elder', '天狗的孩子都在那裡修行。你也去試試。')] },
    steps: [{ t: 'hold', map: 'Q_mountain_valley', at: 'center', sec: 40, waves: 3, n: 4, foes: ['muraiju', 'naruikazuchi'], text: '在谷底撐過三波', label: '谷底中央' },
      { t: 'talk', map: 'W_R04_04', at: 'center', dx: -120, u: 'n_t_tengu_elder', name: '天狗長者', pid: 'tengu_elder', text: '回報天狗長者', lines: [Q.say('tengu_elder', '撐過了？'), Q.say('tengu_elder', '……颯第一次去，哭著跑回來。這話你別告訴他。')] }] });
  Q.add({ id: 'c4_s_tools', ch: 4, title: '岩藏的鐵料', desc: '城裡的鍛冶岩藏等著雷原的鐵。', reward: { gold: 160, exp: 100, item: [4, 2] },
    giver: { map: 'hub_city', at: 'center', dx: 300, u: 'n_p_iwakura', name: '岩藏', pid: 'iwakura', need: () => Q.isDone('c4_m3'), lines: () => [...G.LN('c4_s_tools.1'), C('c4_well') === 'divert' ? say('iwakura', '礦場還開著？太好了！幫我去山道把那批鐵料扛回來！') : say('iwakura', '礦場封了……不過山道上還留著最後一批鐵料。幫我扛回來吧。')] },
    /* r3.849.0：護著小六的鐵車下山，路上被搶兩次 */
    steps: [{ t: 'fn', map: 'W_R04_01', at: 'east_arrival', text: '護送鐵車下山', lines: [...G.LN('c4_s_tools.2'), ...蒼('你推你的。前面我看。')], run: (q, done) => G.QSTAGE ? G.QSTAGE.convoy({ first: 1, map: 'W_R04_01', path: ['east_arrival', 'center', 'west_arrival'], speed: 0.72, title: '護送鐵車', sub: '跟著車走，別讓人靠近', barLabel: '鐵車', failTitle: '鐵車被搶走了', hitOrb: ['x2_core', 'fx_dust'], doneToast: '鐵車到了',
          members: [{ u: 'n_handcart_porter', name: '', off: 0, dy: 0 }, { u: 'n_koroku', name: '小六', pid: 'koroku', off: 1.25, dy: 4, lead: 1 }], sfx: ['x2_core', 'fx_dust', undefined, 1.0], intro: Q.sl(q, 0),
          ambush: [{ at: 0.3, n: 4, foes: ['nobushi', 'bushi'], side: 'front', dist: 330, title: '山賊攔路', sub: '別讓他們碰到車', dlg: G.LN('c4_s_tools.3') }, { at: 0.64, n: 5, foes: ['nobushi', 'yaribushi', 'bushi'], side: 'back', dist: 330, title: '後面也來了', sub: '回頭擋住', line: '後面！後面也有！', elite: '山賊頭' }],
          lines: { wait: '你別走太快啊！', low: '繩子要斷了！' }, outro: G.LN('c4_s_tools.4') }, done) : done() },
      { t: 'talk', map: 'hub_city', at: 'center', dx: 300, u: 'n_p_iwakura', name: '岩藏', pid: 'iwakura', text: '把鐵料交給岩藏', lines: () => [...G.LN('c4_s_tools.5'), C('c4_well') === 'divert' ? say('iwakura', '帶著雷的鐵……這能打出會放電的刀。下次來，我給你看。') : say('iwakura', '最後一批了。以後，得從別的地方找鐵了。')] }],
    done() { if (C('c4_well') === 'divert') F().thunderSmith = 1; } });
  MATE({ name: '小六', pid: 'koroku', u: 'n_koroku', maps: ['hub_city'], when: () => STP('c4_s_tools') === 1 });
  Q.add({ id: 'c4_b_guard', ch: 4, boss: true, postBoss: true, title: '雷原巡守', desc: '雷獸請你一起巡視雷原，收集散落的雷紋石。', reward: { gold: 200, exp: 220, mat: { jade: 2 } },
    giver: { map: 'W_R04_07', at: 'west_arrival', dx: 160, u: null, name: '雷獸', pid: 'raiju', need: () => F().boss_W_R04_07, lines: G.LN('c4_b_guard.1') },
    /* r3.849.0：三顆石頭各引來不同的雷獸；打到牠們肯走就好，不會死 */
    steps: [{ t: 'fn', map: 'W_R04_05', at: 'center', text: '撿回三顆雷紋石', lines: [], run: (q, done) => SCENE(q, done, S => { let n = 0; const note = () => { S.z.note = '雷紋石　' + n + '／3'; }, one = () => { n++; note(); if (n >= 3) S.later(30, () => S.end()); }, k = HHY(600);
        const rock = (x, y, wk) => { const p = S.prop(OBJ('thunder_rock'), x, y, { wk }); let t = Math.random() * 99; S.every(() => { if (p.off || ++t % 70) return; S.fx('b_raiju', 'raijuo_electric_burst', { x: x + (Math.random() - 0.5) * 20, y: y - k * wk * 0.45, size: k * wk * 1.2, by: 'w', tpf: 3, add: 1, a: 0.8 }); }); return p; }, take = p => { p.off = 1; S.drop(p); S.smoke(p.x, p.y, 0.5); };
        const A = rock(236, 690, 0.46), B = rock(850, 740, 0.5), D = rock(1430, 690, 0.8), big = S.pet('muraiju', 1490, 678, 1.7, { lie: 1, face: -1 });
        S.pt('a', 236, 704, '會嗡嗡響的石頭', () => { S.rm('a'); let i = 0; const f = S.every(() => { A.jit = Math.sin(++i * 0.9) * 2; if (i < 40) return; S.off(f); A.jit = 0; const Y = [[150, 620], [350, 700], [260, 610]].map(([x, y]) => S.pet('enemy_raiju', x, y, 0.42)); S.say([...G.LN('c4_b_guard.2'), ...蒼('這不是玩具。')], () => { Y.forEach(p => S.drop(p)); S.drive('小雷獸', '打到牠們肯走就好', Y.map(p => ({ t: 'enemy_raiju', k: 0.45, hp: 0.7, at: [p.x, p.y] })), () => S.say(G.LN('c4_b_guard.3'), () => { take(A); one(); })); }); }); }, { obj: null, free: 1 });
        S.pt('b', 850, 754, '燙手的石頭', () => { S.rm('b'); S.fx('b_raiju', 'raijuo_electric_burst', { x: 850, y: 710, size: k * 1.4, by: 'w', tpf: 3, add: 1 }); S.sky({ night: 1 }); S.later(40, () => S.say(G.LN('c4_b_guard.4'), () => { const Y = [[620, 600], [1080, 610], [700, 760], [1010, 760]].map(([x, y]) => S.pet('enemy_raiju', x, y, 0.82)); S.later(24, () => S.say(蒼('……你們也來找這個？'), () => { Y.forEach(p => S.drop(p)); S.drive('一群雷獸', '打到牠們肯走就好', Y.map(p => ({ t: 'enemy_raiju', k: 0.85, at: [p.x, p.y] })), () => { S.sky({}); S.say(G.LN('c4_b_guard.5'), () => { take(B); one(); }); }); })); })); }, { obj: null, free: 1 });
        S.pt('c', 1430, 706, '壓著爪子的石頭', () => { S.rm('c'); S.say([...G.LN('c4_b_guard.6'), ...蒼('……抱歉。吵醒你了。')], () => { S.drop(big); G.SC.shake = 8; S.drive('很大的雷獸', '打到牠肯走就好', [{ t: 'muraiju', k: 1.6, hp: 2.2, at: [1450, 690] }], p => { S.later(30, () => S.say(G.LN('c4_b_guard.7'), () => { if (p) { p.lie = 1; } D.x -= 26; S.later(24, () => { take(D); one(); }); })); }, { stay: 1 }); }); }, { obj: null, free: 1 });
        S.say(Q.sl(q, 0), note); }) },
      { t: 'talk', map: 'W_R04_07', at: 'west_arrival', dx: 160, name: '雷獸', pid: 'raiju', text: '把雷紋石還給雷獸', lines: G.LN('c4_b_guard.8') }] });
}));

/* ■ 54_story_b
 * 說明    : 第三～四章後日談；第五～八章主線、抉擇、支線、頭目委託、回訪。
 *           頭目對應：第五章 茨木童子（中途，W_R05_03）→ 鬼王（W_R05_07）；第六章 八岐大蛇；第七章 長壁姬；第八章 酒吞童子。
 * 依賴    : 53_quest（G.QST）、54_story_a。
 */
G.MOD(550, '54_story_b', (function () {
  'use strict';
  const Q = G.QST, say = Q.say, act = Q.act, F = G.FN.flags, C = G.FN.choice, D = G.FN.isDone;
  const T = (who, ...ls) => ls.map(l => say(who, l));
  const 蒼 = (...l) => T('蒼真', ...l), 雪 = (...l) => T('小雪', ...l), 丸 = (...l) => T('白丸', ...l);

  /* r3.847.0：任務現場（356 G.QSTAGE.scene）的小工具 */
  const nar = t => say('', t), ifp = Q.ifp, Lx = Q.Lx, OBJ = G.FN.objImg, SCENE = (q, done, run, o) => G.QSTAGE ? G.QSTAGE.scene(Object.assign({ q, done }, o || {}), run) : done();
  const DECO = d => { const go = () => (G.QSTAGE && G.QSTAGE.DECO ? G.QSTAGE.DECO.push(d) : setTimeout(go, 60)); go(); }, HHY = G.FN.hhAt, setF = (k, v) => { F()[k] = v === undefined ? 1 : v; G.SAVE.markDirty(); };
  const MATE = o => { const m = { h: { q: [], get n() { return m.r && m.r.h.n; }, set n(v) { } }, get hold() { return m.r ? m.r.hold : 0; }, set hold(v) { if (m.r) m.r.hold = v; }, set lift(v) { if (m.r) m.r.lift = v; } }, go = () => { if (!(G.QSTAGE && G.QSTAGE.mate)) return G.WAIT(go, 60); m.r = G.QSTAGE.mate(o); }; go(); return m; };
  const STP = id => { const x = G.SAVE.data && G.SAVE.data.qs && G.SAVE.data.qs[id]; return x && !x.done ? x.s : -1; };
  const 綱 = (...l) => T('景綱', ...l), paperOff = (S, x, y) => { S.fx('fx_common', 'skill_fire_ground_a', { x, y, size: HHY(y) * 1.3, by: 'w', anc: 'b', tpf: 3, add: 1 }); S.fx('fx_foeorb', 'tal_hit', { x, y: y - HHY(y) * 0.6, size: HHY(y) * 0.9, tpf: 3, add: 1, tint: '255,190,120' }); S.smoke(x, y, 1.2); };

  /* ---------- 第三、四章後日談 ---------- */
  Q.add({ id: 'c3_after', ch: 3, main: true, postBoss: true, silent: true, title: '後日談・狐嫁', need: () => F().boss_W_R03_07, reward: { exp: 150 },
    steps: [{ t: 'cut', map: 'W_R03_04', lines: () => [...G.LN('c3_after.1'),
      C('c3_bride') === 'follow' ? say('kuzuha', '「器棲山社」……山社就是神社。蒼真，道摩的目標，是小雪。') : say('kuzuha', '式神逃掉了。可是牠的墨味，我記住了。'), ...丸('……')] },
      { t: 'talk', home: 1, map: 'hub_shrine', at: 'xue_stand', name: '小雪', pid: 'xue', get text() { return Q.homeText(); }, lines: () => [...雪('九尾大人看著我的時候……說了一句話。', '「可憐的器。」'), C('c3_bride') === 'follow' ? say('soma', '（你想起那張符。要告訴她嗎？……你決定先不說。）') : say('soma', '別想太多。'), ...雪('……嗯。我沒事。')] }] });
  Q.add({ id: 'c4_after', ch: 4, main: true, postBoss: true, silent: true, title: '後日談・雷原', need: () => F().boss_W_R04_07, reward: { exp: 160 },
    steps: [{ t: 'cut', map: 'W_R04_03', lines: () => C('c4_well') === 'seal' ? G.LN('c4_after.1') : G.LN('c4_after.2') },
      { t: 'talk', home: 1, map: 'hub_shrine', at: 'xue_stand', name: '小雪', pid: 'xue', get text() { return Q.homeText(); }, lines: [...雪('我又做夢了。', '夢裡有很多人站在雷原上，和一個穿白衣的女人立約。', '那個女人……長得跟我一模一樣。'), ...G.LN('c4_after.3')] }] });

  /* ======================= 第五章　共灶熄火 ======================= */
  Q.add({ id: 'c5_m1', ch: 5, main: true, title: '熄滅的共灶', desc: '查清楚火種是誰偷的。', reward: { exp: 280, gold: 180 }, need: () => F().ch5,
    steps: [{ t: 'talk', map: 'W_R05_01', at: 'center', u: 'n_fuyuno', name: '冬乃', pid: 'fuyuno', text: '在共灶街聽村人說明', lines: G.LN('c5_m1.1') },
      { t: 'gather', map: 'T_kayamori', text: '向長屋的居民問話', spots: [
        { at: 'west_arrival', dx: 160, label: '甚藏', lines: G.LN('c5_m1.2') },
        { at: 'center', dx: -120, label: '千景', lines: G.LN('c5_m1.3') },
        { at: 'center', dx: 140, label: '蓮太', lines: G.LN('c5_m1.4') },
        { at: 'east_arrival', dx: -150, label: '鈴緒', lines: G.LN('c5_m1.5') }] },
      { t: 'choice', map: 'T_kayamori', at: 'center', u: 'n_t_human_guard', name: '巡檢孫六', pid: 'magoroku', key: 'c5_truth', text: '要公開真相嗎？', lines: [...G.LN('c5_m1.6'), ...雪('證詞拼起來了——子時有人借火，冥火的燈，往山門走。偷火的是道摩的人。'), ...G.LN('c5_m1.7')],
        opts: [{ label: '公開真相，放了守爐人', v: 'truth', lines: G.LN('c5_m1.8') },
          { label: '先讓守爐人擔下，換村子安寧', v: 'silence', lines: [...G.LN('c5_m1.9'), ...丸('……我不喜歡這樣。'), ...G.LN('c5_m1.10')] }] }] });
  Q.add({ id: 'c5_m2', ch: 5, main: true, after: 'c5_m1', title: '雙井的鬼', desc: '偷火的人往山門去了，雙井木橋上有鬼族擋路。', reward: { exp: 260, gold: 160 },
    steps: [{ t: 'goto', map: 'W_R05_03', text: '前往雙井木橋', lines: [...丸('前面有一個很強的鬼。……比我們之前遇到的都強。'), ...G.LN('c5_m2.1')],
      /* r3.849.0：先拿出證據；拿對了，她出手會輕一點 */
      play: (q, nx) => { const L = Lx(Q.sl(q, 0))(), i = L.findIndex(l => /空口說要找火/.test(l.text || '')) + 1, head = L.slice(0, i), T0 = L.slice(i); let r = '';
        const tail = () => r !== 'silver' ? T0 : T0.flatMap(l => /不是來幫他/.test(l.text || '') ? G.LN('c5_m2.2') : /憑什麼過這座橋/.test(l.text || '') ? G.LN('c5_m2.3') : [l]);
        const ask = H0 => G.DLG.start(H0.concat([{ choice: [
          { label: '收炭灰的人交出來的銀子', then: [...G.LN('c5_m2.4'), ...蒼('有人花錢，叫他把灶裡的灰全部收走。'), ...G.LN('c5_m2.5'), act(() => { r = 'silver'; })] },
          { label: '那盞黑色的燈', then: [...蒼('他提的燈，火是黑色的。'), ...G.LN('c5_m2.6'), act(() => { r = 'again'; })] },
          { label: '環谷神社的名字', then: [...蒼('我是環谷神社的人。說話算話。'), ...G.LN('c5_m2.7'), act(() => { r = 'name'; })] }] }]), () => { if (r === 'again') return G.STORY.later(6, () => ask(G.LN('c5_m2.8'))); Q.setChoice('c5_ibaraki', r); G.DLG.start(tail(), () => { nx(); soften(0); }); });
        ask(head.concat(G.LN('c5_m2.9'))); } }] });
  /* 拿對證據：茨木只用一半的力氣（剛問完就開打的這一場，和之後重打都算） */
  const softIb = () => (C('c5_ibaraki') === 'silver' ? { hp: 0.88, atk: 0.75 } : null), soften = n => { const m = softIb(); if (!m || n > 60 || G.SC.id !== 'W_R05_03') return; const e = G.E.find(k => k.boss && k.st !== 'dead'); if (!e) return G.STORY.later(20, () => soften(n + 1)); if (e._mod) return; e._mod = 1; e.hp = e.hpMax = Math.round(e.hpMax * m.hp); e.atk = Math.round(e.atk * m.atk); };
  Q.bossMod.W_R05_03 = softIb;

  Q.add({ id: 'c5_m3', ch: 5, main: true, after: 'c5_m2', title: '火種的去向', desc: '茨木說，火種被帶進了爐殿。', reward: { exp: 280, gold: 180 }, need: () => F().boss_W_R05_03,
    steps: [{ t: 'cut', map: 'W_R05_03', lines: () => [...G.LN('c5_m3.1'), C('c5_truth') === 'truth' ? say('ibaraki', '你放了權太？……鬼族欠你一次。') : say('ibaraki', '權太被抓了？……人類，果然還是人類。'), ...G.LN('c5_m3.2')] },
      { t: 'talk', map: 'Q_post_hakone', at: 'center', dx: -160, u: 'n_p_otoku', name: '茶屋婆婆', pid: 'teahouse_granny', text: '到箱根茶屋打聽運火種的人', lines: () => [...G.LN('c5_m3.3'),
        ...(C('c3_bride') === 'follow' ? G.LN('c5_m3.4') : [])] },
      /* r3.796.0：改成真的追——三輛火車（抱著黑燈籠的手下）往林子出口跑，鬼提燈攔路；打到的會回頭纏鬥，跑到出口會從後面再冒出來（356 chase） */
      { t: 'fn', map: 'Q_road_moss', at: 'center', text: '在青苔石坡追上運火種的手下', skip: () => C('c3_bride') === 'follow', run: (q, done) => { if (!G.QSTAGE) return done();
        G.QSTAGE.chase({ map: 'Q_road_moss', exit: 'east_arrival', runners: { foes: ['kasha'], n: 3 }, escort: { foes: ['onichochin'], n: 3 }, orb: 'dark', orbTint: '120,90,160', pal: 'ember',
          title: '追上運火種的手下', sub: '他們抱著黑燈籠往林子深處跑', barLabel: '抓到運火種的手下', gotText: '攔下一個', escTitle: '跑掉一個！', doneTitle: '運火種的手下全攔下了',
          lines: { start: ['xue', '抱著黑燈籠的那幾個！別讓他們跑了！'], esc: ['shiro', '跑了一個……又從林子後面鑽出來了。'] } }, done); } },
      { t: 'kill', map: 'W_R05_04', at: 'center', n: 6, foes: ['kasha', 'onichochin'], elite: '黑符陰陽師', eliteT: 'kurofu', text: '突破爐殿前庭' },
      { t: 'look', map: 'W_R05_04', at: 'center', dx: 100, label: '冥火的灰', text: '調查冥火的灰', lines: [...G.LN('c5_m3.5'), ...雪('「器之爐」……'), ...蒼('他們要用炭里的火，煉什麼東西。')] }] });
  Q.add({ id: 'c5_m4', ch: 5, main: true, after: 'c5_m3', title: '山門古鳥居', desc: '火種被帶到了山門。', reward: { exp: 120 },
    steps: [{ t: 'goto', map: 'W_R05_07', text: '前往山門古鳥居', lines: G.LN('c5_m4.1') }] });
  Q.bossMod.W_R05_07 = () => C('c5_truth') === 'truth' ? { hp: 0.9, msg: '鬼王知道你放了守爐人，出手猶豫' } : { atk: 1.1, msg: '鬼王怒道：「人類只會找替罪的鬼！」' };   // 第 3 章將計就計的 −10% 在 148_link（直接減血，不算助陣）
  /* r3.849.0：三床厚被、五個老人。先一個一個看，再決定給誰；隔天早上看得到大家是怎麼睡的 */
  const ELD = { a: ['n_p_otoku', '阿久婆婆', 430, null, 1], j: ['n_jinzo', '甚藏', 622, 'jinzo', 1], t: ['n_old_man', '竹造爺爺', 806, null, 1], o: ['n_umeno', '阿種婆婆', 962, null, -1], y: ['n_makinosuke', '彌平爺爺', 1190, null, -1] }, EY = 640;
  const QB = 'a/p/objs/obj_blue_cloth_rack.webp', QO = 'a/p/objs/obj_orange_cloth_rack.webp';
  /* 棉被：阿紺染的布，橫著蓋在人身上（L 長、W 寬，單位＝主角高） */
  const quilt = (S, src, x, y, L, W, o) => { const im = S.img(src); return S.prop(src, x, y, Object.assign({ qsdraw: n => { const m = im(); if (!m) return; const k = HHY(n.y), c = G.ctx, l = L * k, w = W * k; c.save(); if (n.a !== undefined) c.globalAlpha *= n.a; c.translate(n.x, n.y + (n.up || 0) * k); c.transform(1, 0, -0.18, 1, 0, 0); if (n.rot) c.rotate(n.rot); c.fillStyle = 'rgba(10,8,14,.38)'; c.beginPath(); c.ellipse(0, -w * 0.1, l * 0.54, w * 0.34, 0, 0, 6.283); c.fill(); const r = Math.min(w, l) * 0.32; c.beginPath(); c.moveTo(-l / 2 + r, -w); c.quadraticCurveTo(0, -w * 1.22, l / 2 - r, -w); c.quadraticCurveTo(l / 2, -w, l / 2, -w + r); c.lineTo(l / 2, -r * 0.6); c.quadraticCurveTo(l / 2, 0, l / 2 - r, 0); c.lineTo(-l / 2 + r, 0); c.quadraticCurveTo(-l / 2, 0, -l / 2, -r * 0.6); c.lineTo(-l / 2, -w + r); c.quadraticCurveTo(-l / 2, -w, -l / 2 + r, -w); c.save(); c.clip(); c.save(); c.rotate(-Math.PI / 2); c.drawImage(m, 100, 74, 88, 250, 0, -l / 2, w * 1.25, l); c.restore(); const g = c.createLinearGradient(0, -w * 1.2, 0, 0); g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(0.45, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(6,4,14,.5)'); c.fillStyle = g; c.fillRect(-l, -w * 1.3, l * 2, w * 1.4); c.restore(); c.restore(); } }, o || {})); };
  Q.add({ id: 'c5_s_longhouse', ch: 5, title: '長屋的冬天', desc: '沒有火，長屋的老人撐不過冬天。', reward: { gold: 160, exp: 150, mat: { cloth: 2 } }, mig: { v: 1, m: [0, 1] },
    giver: { map: 'W_R05_05', at: 'center', u: 'n_p_otoku', name: '阿久婆婆', lines: G.LN('c5_s_longhouse.1') },
    steps: [{ t: 'talk', map: 'hub_city', at: 'center', dx: 200, dy: 40, u: 'n_okon', name: '染布的阿紺', pid: 'okon', text: '到城裡找阿紺買棉被', lines: G.LN('c5_s_longhouse.2') },
      { t: 'fn', _si: 'n0', map: 'W_R05_05', at: 'center', text: '看看誰最冷，把三床棉被分下去', run: (q, done) => SCENE(q, done, S => { const H = {}, 竹 = t => say('takezo_gp', t), 種 = t => say('otane_gm', t), own = '先給隔壁那個。……別說是我說的。'; let left = 3; const got = {}, seen = {}, extra = [];
        for (const k in ELD) { const [u, nm, x, pid, f] = ELD[k]; H[k] = S.who(u, nm, x, EY, { pid: pid || undefined, face: f }); }
        extra.push(S.prop(OBJ('two_sake_jars'), 672, 646, { wk: 0.42 }), S.prop(OBJ('sealed_sake_open'), 706, 640, { wk: 0.3 })); const cat = S.pet('n_a_cat', 1160, 652, 0.36, { act: 'idle', face: 1 }); extra.push(cat);
        const LOOK = { a: G.LN('c5_s_longhouse.3'), j: G.LN('c5_s_longhouse.4'), t: [...G.LN('c5_s_longhouse.5'), 竹(own)], o: [...G.LN('c5_s_longhouse.6'), 種(own)], y: G.LN('c5_s_longhouse.7') };
        const GIVE = { a: G.LN('c5_s_longhouse.8'), j: G.LN('c5_s_longhouse.9'), t: G.LN('c5_s_longhouse.10'), o: G.LN('c5_s_longhouse.11'), y: G.LN('c5_s_longhouse.12') };
        const heap = [0, 1, 2].map(i => quilt(S, i === 1 ? QO : QB, 836, 744, 0.62, 0.2, { up: -0.1 * i, _h: 1 })), carry = () => { heap.forEach((h, i) => { h.a = i < left ? 1 : 0; }); };
        const look = () => { let n = 0; const nt = () => { S.z.note = '看過　' + n + '／5'; }; nt(); for (const k in ELD) S.pt(k, ELD[k][2], EY + 14, ELD[k][1], () => S.say(LOOK[k], () => { if (!seen[k]) { seen[k] = 1; n++; } S.rm(k); nt(); if (n >= 5) S.later(16, give); }), { obj: null, free: 1, kind: 'talk' }); };
        const give = () => { const nt = () => { S.z.note = '棉被　剩 ' + left + ' 床'; }; nt(); for (const k in ELD) S.pt(k, ELD[k][2], EY + 14, ELD[k][1], () => S.ask([nar('（要把一床棉被給' + ELD[k][1] + '嗎？）')], [['給一床', [], 1], ['再想想', [], 0]], v => { if (!v) return; S.rm(k); got[k] = quilt(S, left === 2 ? QO : QB, ELD[k][2] + ELD[k][4] * 26, EY + 4, 0.6, 0.22, { up: -0.02 }); left--; carry(); nt(); if (k === 'y') S.go(cat, got.y.x, EY + 2, () => { cat.act = 'groom'; }, 1.2); S.say(GIVE[k], () => { if (!left) { for (const e in ELD) S.rm(e); S.later(20, old); } }); }), { obj: null, free: 1, kind: 'talk' }); };
        /* 老夫妻只拿到一床：抱過去隔壁 */
        const old = () => { const one = got.t && !got.o ? 't' : got.o && !got.t ? 'o' : null; if (!one) return night(); const w = one === 't' ? 竹 : 種, to = one === 't' ? 'o' : 't', x1 = ELD[to][2] + (one === 't' ? -44 : 44); S.cam((ELD.t[2] + ELD.o[2]) / 2, 640); S.say([w('……這麼大一床，一個人蓋太浪費了。')], () => { let on = 1; S.every(() => { const n = H[one].n; if (on && n) { got[one].x = n.x + (n.face || 1) * 20; got[one].y = n.y + 2; got[one].up = -0.3; } }); S.walk(H[one], x1, EY, () => { on = 0; got[one].up = -0.02; S.say(G.LN('c5_s_longhouse.13'), () => S.later(20, night)); }, 0.9); }); };
        const night = () => { S.z.note = null; const Gt = k => !!got[k], both = Gt('t') && Gt('o'), none = !Gt('t') && !Gt('o'); Q.setChoice('c5_quilt', Object.keys(got).join('')); const V = [];
          /* 躺著的人：b＝背對著睡 */
          const lie = (k, x, y, b) => { const u = ELD[k][0]; return S.pet(u, x - HHY(y) * 0.36, y, 0.92, { act: 'walk', fz: 0, noSh: 1, face: b ? -1 : 1, rot: b ? -1.5 : 1.5 }); }, thick = (x, y, w) => quilt(S, QB, x - HHY(y) * 0.12, y + 9, 0.64, w || 0.32), thin = (x, y, w) => quilt(S, QO, x - HHY(y) * 0.12, y + 8, 0.6, w || 0.24);
          S.fade(() => { S.clear(); S.empty(); [cat, ...extra, ...heap, ...Object.values(got)].forEach(n => S.drop(n)); S.cam(ELD.a[2] + 60, 590); G.H.x = 836; G.H.y = 800; const y = 652;
            const X = k => ELD[k][2];
            if (Gt('a')) { lie('a', X('a'), y); thick(X('a'), y); } else { S.pet('n_p_otoku', X('a') - 20, y - 6, 0.95, { act: 'walk', fz: 0, noSh: 1, face: 1, rot: -0.3 }); quilt(S, QO, X('a') - 30, y - 2, 0.34, 0.36, { rot: 0.35, up: -0.2 }); quilt(S, QB, X('a') - 36, y - 1, 0.36, 0.34, { rot: -0.25, up: -0.1 }); quilt(S, QO, X('a') - 26, y, 0.42, 0.24, { rot: 0.05, up: 0.02 }); V.push([X('a'), '（她靠在牆邊睡著了。身上蓋著三件別人的外衣。）']); }
            const yx = Gt('y') ? X('y') : X('a') + 150, yy = Gt('y') ? y : y + 24;
            lie('y', yx, yy); if (Gt('y')) thick(yx, yy); else { thin(yx, yy, 0.22); V.push([X('a') + 80, '（他的房間沒有人。他抱著貓，睡在阿久婆婆家的門邊。）']); }
            S.pet('n_a_cat', yx + HHY(y) * 0.1, yy + 10, 0.34, { act: 'groom', spdK: 0.2, face: 1 });
            if (Gt('j')) { lie('j', X('j'), y); thick(X('j'), y); S.prop(OBJ('two_sake_jars'), 700, 646, { wk: 0.42 }); } else { lie('j', yx, yy + 22, 1); thin(yx, yy + 22, 0.22); S.prop(OBJ('sealed_sake_open'), yx + HHY(y) * 0.2, yy + 34, { wk: 0.24 }); V.push([yx, '（他擠在彌平爺爺旁邊，抱著空酒瓶。貓睡在兩個人中間。）']); }
            const m = both ? 0 : Gt('t') ? X('o') : X('t');
            if (both) { lie('t', X('t'), y); thick(X('t'), y); lie('o', X('o'), y); thick(X('o'), y); V.push([884, '（兩個人都睡得很暖。中間還是隔著一道牆。）']); }
            else { lie('t', m, y - 4); lie('o', m, y + 12, 1); if (none) { thin(m, y + 10, 0.42); V.push([m, '（兩個人把薄被子疊在一起，背對背，擠在同一間。誰也沒說話。）']); } else { thick(m, y + 10, 0.46); V.push([m, '（隔壁那間空了。兩個人背對背，睡在同一床被子裡。）']); } }
            V.sort((p, r) => p[0] - r[0]); if (V[0]) S.cam(V[0][0], 640); S.sky({ night: 0 }); }, () => { let i = 0; const nx = () => { if (i >= V.length) return S.fade(() => { for (const n of S.z.props.slice()) S.drop(n); S.cam(); }, () => S.end()); const v = V[i++]; S.cam(v[0], 640); S.later(34, () => S.say([nar(v[1])], nx)); }; S.later(20, nx); }); };
        S.later(10, look); }, { quiet: false }) },
      { t: 'talk', _si: 1, map: 'W_R05_05', at: 'center', u: 'n_p_otoku', name: '阿久婆婆', text: '和阿久婆婆說說昨晚的事', lines: G.LN('c5_s_longhouse.14') }] });
  Q.add({ id: 'c5_s_impostor', ch: 5, title: '城裡的假商人', desc: '有人在城裡收購炭灰做墨。', reward: { gold: 200, exp: 180 },
    giver: { map: 'hub_city', at: 'center', dx: 200, u: 'n_sagitsune', name: '砂狐', pid: 'sagitsune', need: () => D('c5_m1'), lines: G.LN('c5_s_impostor.1') },
    steps: [{ t: 'kill', map: 'hub_city', at: 'east_arrival', dx: -200, n: 3, foes: ['kunoichi', 'kageshinobi'], elite: '假商人', text: '揭穿假商人', acts: [['n_t_human_clerk', '收炭灰的商人', 0, 0]] },
      { t: 'talk', map: 'hub_city', at: 'center', dx: 200, u: 'n_sagitsune', name: '砂狐', pid: 'sagitsune', text: '回報砂狐', lines: G.LN('c5_s_impostor.2') }] });
  Q.add({ id: 'c5_s_thunder', ch: 5, title: '雷獸的火', desc: '共灶需要新的火引，雷獸或許能幫忙。', reward: { exp: 160, mat: { jade: 1 } },
    giver: { map: 'W_R05_01', at: 'west_arrival', dx: 160, u: 'n_fuyuno', name: '冬乃', pid: 'fuyuno', need: () => F().boss_W_R04_07, lines: G.LN('c5_s_thunder.1') },
    steps: [{ t: 'talk', map: 'W_R04_07', at: 'west_arrival', dx: 160, name: '雷獸', pid: 'raiju', text: '回雷原向雷獸求火', lines: G.LN('c5_s_thunder.2') },
      { t: 'talk', map: 'W_R05_01', at: 'west_arrival', dx: 160, u: 'n_fuyuno', name: '冬乃', pid: 'fuyuno', text: '把雷火帶回共灶', lines: G.LN('c5_s_thunder.3') }] });
  Q.add({ id: 'c5_s_kappacoal', ch: 5, title: '河童要炭', desc: '河童長者說，冬天的河太冷了。', reward: { gold: 120, exp: 120 },
    giver: { map: 'W_R02_05', at: 'west_arrival', dx: 120, u: 'n_t_kappa_mentor', name: '河童長者', pid: 'kappa_elder', need: () => F().ch5 && F().kappaFriend, lines: G.LN('c5_s_kappacoal.1') },
    steps: [{ t: 'talk', map: 'W_R05_01', at: 'center', dx: 120, u: 'n_jinzo', name: '甚藏', pid: 'jinzo', text: '到炭里換炭', lines: G.LN('c5_s_kappacoal.2') },
      { t: 'talk', map: 'W_R02_05', at: 'west_arrival', dx: 120, u: 'n_t_kappa_mentor', name: '河童長者', pid: 'kappa_elder', text: '把炭交給河童長者', lines: G.LN('c5_s_kappacoal.3') }] });
  Q.add({ id: 'c5_after', ch: 5, main: true, postBoss: true, silent: true, title: '後日談・火祭', need: () => F().boss_W_R05_07, reward: { exp: 200 },
    steps: [{ t: 'cut', map: 'W_R05_01', lines: () => [...G.LN('c5_after.1'), C('c5_truth') === 'truth' ? say('oni_keeper', '（權太站在灶前，和村人一起添柴。）') : say('fuyuno', '……權太沒有回來。灶前，空了一個位置。'), ...丸('火的味道……很暖。')] },
      { t: 'cut', home: 1, map: 'hub_shrine', get text() { return G.SC.id === 'hub_shrine' ? '看看鳥居外的人影' : '和小雪一起回神社'; }, lines: [...雪('（深夜，神社外傳來腳步聲。）', '……蒼真，有人來了。很多人。'), ...G.LN('c5_after.2'), ...蒼('……休想。')] },
      /* r3.796.0：黑符陰陽師要的是小雪——敵人衝著她去，她撐著結界；畫面上方是小雪的安危和剩餘秒數（356 ritual 守護模式） */
      { t: 'fn', map: 'hub_shrine', at: 'center', text: '守住神社', run: (q, done) => { if (!G.QSTAGE) return done();
        G.QSTAGE.ritual({ map: 'hub_shrine', at: 'xue_stand', cam: 1.5, guard: 1, dur: 40, hitDmg: 4, foes: ['kuroonmyo', 'kageshinobi'], maxN: 5, every: 420, pose: 'gate_hold', marks: [], shards: false, inflow: false, fin: 'calm',
          sigK: 0.7, sigA: 0.8, tint: '200,225,255', sfx: ['fx_foeorb', 'dark', '90,70,110', 0.9], intro: [...雪('他們的目標是我……蒼真！')],
          title: '守住神社', sub: '黑符陰陽師要的是小雪', barLabel: '小雪', failTitle: '小雪被抓走了', doneTitle: '黑符陰陽師退了',
          lines: { hit: '……！結界……撐不住了……', near: '他們衝著小雪去了！' } }, done); } },
      { t: 'talk', map: 'hub_shrine', at: 'xue_stand', name: '小雪', pid: 'xue', text: '確認小雪平安', lines: [...雪('……謝謝你。', '他們說的「器之爐」……是要把我放進去煉。', '蒼真，我是不是……很危險的東西？'), ...蒼('妳是小雪。就這樣。')] }] });
  Q.add({ id: 'c5_b_forge', ch: 5, boss: true, postBoss: true, title: '鬼王的爐', desc: '鬼王想用祖先的火，替鬼族重新打一把刀。', reward: { gold: 260, exp: 260, item: [5, 3], aff: () => C('c5_blade') === 'thin' ? ['crit', 'critD'] : C('c5_blade') === 'thick' ? ['atk', 'atk'] : null },
    giver: { map: 'W_R05_07', at: 'center', u: 'n_t_oni_veteran', name: '鬼鍛冶權六', pid: 'gonroku', need: () => F().boss_W_R05_07, lines: G.LN('c5_b_forge.1') },
    steps: [{ t: 'gather', map: 'W_R05_04', text: '收集打刀材料', spots: [{ at: 'west_arrival', dx: 140, label: '鬼鐵' }, { at: 'center', dx: -100, label: '爐灰' }, { at: 'east_arrival', dx: -140, label: '鬼鐵' }] },
      { t: 'talk', map: 'W_R05_07', at: 'center', u: 'n_t_oni_veteran', name: '鬼鍛冶權六', pid: 'gonroku', text: '把材料交給權六', lines: G.LN('c5_b_forge.2'),
        /* r3.849.0：跟權六一起打刀，打薄或留厚，拿到的刀不一樣 */
        play: (q, nx) => SCENE(q, nx, S => { const L = Lx(Q.sl(q, 1))(), i = L.findIndex(l => /打好的第一把給你/.test(l.text || '')), T0 = L.slice(i < 0 ? 1 : i), K = G.NPC.find(n => n && n.name === '鬼鍛冶權六' && n.x > -900) || { x: 836, y: 641 }, ax = K.x - 74, ay = K.y + 10, k = HHY(ay); S.here('鬼王', '鬼鍛冶權六');
          S.star('鬼王', K.x + 190, K.y - 30, { face: -1 }); S.prop(OBJ('hacked_stump'), ax, ay, { wk: 0.62 }); const bar = S.prop(OBJ('oni_iron'), ax, ay - k * 0.2, { wk: 0.42 }); bar.y = ay + 1; bar.bob = -k * 0.24;
          const spark = big => { S.fx('fx_foeorb', 'tal_hit', { x: ax + (Math.random() - 0.5) * 8, y: ay - k * 0.34, size: k * (big ? 0.95 : 0.62), tpf: 2, add: 1, tint: '255,190,110' }); G.AU && G.AU.sfx && G.AU.sfx('hit'); G.SC.shake = Math.max(G.SC.shake || 0, big ? 4 : 2); };
          const beat = (n, gap, cb, each) => { let c = 0; const f = S.every(() => { if (++c % gap) return; const j = c / gap; spark(j % 2); each && each(j / n); if (j >= n) { S.off(f); S.later(16, cb); } }); };
          G.H.x = ax - k * 0.62; G.H.y = ay + 4; G.H.face = 1; K.face = -1;
          S.say([L[0], ...G.LN('c5_b_forge.3')], () => beat(8, 16, () => S.say(G.LN('c5_b_forge.4'), () =>
            S.ask(G.LN('c5_b_forge.5'), [['打薄一點，要快', [], 'thin'], ['留厚一點，要硬', [], 'thick']], v => { Q.setChoice('c5_blade', v); const im = () => S.drop(bar), blade = () => { const b = S.prop(OBJ('long_sword_bare'), ax, ay + 1, { wk: v === 'thin' ? 0.8 : 0.9 }); b.bob = -k * 0.24; };
              if (v === 'thin') beat(30, 4, () => { im(); blade(); S.say(G.LN('c5_b_forge.6'), fin); }, u => { bar.ah = k * 0.24 * (1 - u * 0.75); bar.aw = k * 0.42 * (1 + u * 0.7); });
              else beat(6, 18, () => { im(); blade(); for (let i2 = 0; i2 < 26; i2++) S.later(i2 * 3, () => { const x = ax + (Math.random() - 0.5) * k * (1 + i2 * 0.22); S.fx('x2_core', 'fx_smoke', { x, y: ay - k * (0.2 + Math.random() * 1.1), size: k * (0.9 + i2 * 0.07), by: 'w', tpf: 5, a: 0.8 }); }); S.later(70, () => S.say(G.LN('c5_b_forge.7'), fin)); }); }))));
          const fin = () => S.say(T0, () => S.end()); }, { quiet: false }) }],
    done() { F().oniSmith = 1; } });

  /* ======================= 第六章　八岐試煉 ======================= */
  /* ---------- r3.885.0　熄掉的石燈：替澄岳點亮地下墓的四盞燈 ---------- */
  Q.add({ id: 'c6_s_lamps', ch: 6, title: '熄掉的石燈', desc: '山腳的地下墓，守燈的人走了以後，燈一盞一盞熄了。', reward: { gold: 200, exp: 260, item: [6, 2] },
    giver: { map: 'W_R06_01', at: 'center', dx: -120, u: 'n_chogaku', name: '澄岳', pid: 'chogaku', need: () => !!F().boss_W_R06_07, lines: G.LN('c6_s_lamps.1') },
    steps: [{ t: 'fn', map: 'E06_2B', at: 'center', text: '到古戰場地下墓，點亮四盞石燈', run: (q, done) => SCENE(q, done, S => { const X = [300, 660, 1020, 1380], Y = 556, P = X.map(x => S.prop(OBJ('stone_lantern_off'), x, Y, { wk: 1.05 })), T6 = [G.LN('c6_s_lamps.2'), G.LN('c6_s_lamps.3'), G.LN('c6_s_lamps.4'), G.LN('c6_s_lamps.5')]; let n = 0;
        X.forEach((x, i) => S.pt('l' + i, x, Y + 22, '熄掉的石燈', () => { S.rm('l' + i); S.drop(P[i]); S.prop(OBJ('stone_lantern_on'), x, Y, { wk: 1.05 }); S.lamp([x, Y - HHY(Y) * 0.8], 1.7, 0.5); const k = n++;
          S.say(T6[k], () => { if (k === 2) return S.fight('爬起來的枯骨', [{ t: ['fuhai'], n: 3 }, { t: ['fuhai', 'hone_onna'], n: 4 }], () => 0); if (k === 3) S.later(30, () => { S.end(); G.HUB.travel(0, '身後的四盞燈，一直亮著……', [], 'W_R06_01'); }); }); }, { obj: null, free: 1 })); }) },
      { t: 'talk', _si: 1, map: 'W_R06_01', at: 'center', dx: -120, u: 'n_chogaku', name: '澄岳', pid: 'chogaku', text: '告訴澄岳燈都亮了', lines: G.LN('c6_s_lamps.6') }] });
  DECO({ map: 'E06_2B', when: () => Q.isDone('c6_s_lamps'), props: [300, 660, 1020, 1380].map(x => [OBJ('stone_lantern_on'), x, 556, { wk: 1.05 }]) });
  Q.add({ id: 'c6_m1', ch: 6, main: true, title: '散落的古約', desc: '找回被撕散的三卷古約。', reward: { exp: 300, gold: 200 }, need: () => F().ch6,
    steps: [{ t: 'talk', map: 'W_R06_01', at: 'center', u: 'n_chogaku', name: '澄岳', pid: 'chogaku', text: '在雲上參道與澄岳會合', lines: G.LN('c6_m1.1') },
      /* r3.849.0：看木牌，照「地、天、人」的順序推書架；推錯全部退回去 */
      { t: 'fn', map: 'W_R06_03', at: 'center', text: '解開書架的機關', run: (q, done) => SCENE(q, done, S => { const st = q.steps.find(x => x._si === 1), ln = i => Lx(st.spots[i].lines || [])(), L2 = ln(2), cut = L2.findIndex(l => /地」之架滑開|書架滑開/.test(l.text || '')), head = cut < 0 ? L2.slice(0, 1) : L2.slice(0, cut), tail = cut < 0 ? L2.slice(1) : L2.slice(cut + 1);
          const K = { h: ['天', 420, 1.2, 'shelf_heaven', 0], e: ['地', 836, 1.2, 'shelf_earth', 1], m: ['人', 1250, 0.62, 'shelf_human', 2] }, P = {}, seen = {}, ORD = ['e', 'h', 'm']; let at = 0, bad = 0; const Y = 648;
          for (const k in K) P[k] = S.prop(OBJ(K[k][3]), K[k][1], Y, { wk: K[k][2] }); S.prop(OBJ('post_gate_sign'), 1034, 640, { wk: 0.62 }); const click = () => { G.AU && G.AU.sfx && G.AU.sfx('heavy'); G.SC.shake = Math.max(G.SC.shake || 0, 3); };
          const slide = (n, y1, cb) => { let i = 0; const y0 = n.y, f = S.every(() => { i++; n.bob = (y1 - y0) * Math.min(1, i / 26); n.jit = Math.sin(i * 1.7) * 1.2; if (i < 26) return; S.off(f); n.y = y1; n.bob = 0; n.jit = 0; click(); cb && cb(); }); };
          const mk = k => S.pt(k, K[k][1], Y + 22, '「' + K[k][0] + '」之架', () => { const push = () => S.ask(G.LN('c6_m1.2'), [['往後推', [], 1], ['先不要', [], 0]], v => { if (!v) return; S.rm(k); slide(P[k], Y - 30, () => { if (ORD[at] === k) { at++; if (at < 3) return; return S.later(20, open); }
              S.later(14, () => { const back = Object.keys(P).filter(i => P[i].y < Y); back.forEach(i => slide(P[i], Y)); const d = S.prop(OBJ('furnace_ash'), G.H.x, G.H.y, { wk: 0.4, a: 0 }); S.drop(d); S.smoke(G.H.x, G.H.y - 60, 1.3); S.smoke(G.H.x + 14, G.H.y - 30, 1.0); at = 0; bad++; S.later(34, () => S.say([...G.LN('c6_m1.3'), say('xue', bad === 1 ? '……它好像不喜歡這樣。' : '要不要再看一次那塊木牌？')], () => { for (const i in K) mk(i); })); }); }); });
            if (seen[k]) return push(); seen[k] = 1; S.say(k === 'm' ? head : ln(K[k][4]), push); }, { obj: null, free: 1 });
          const open = () => { S.cam(836, 560); let i = 0; const f = S.every(() => { i++; const u = i / 90; P.e.cutB = Math.min(0.98, u); P.h.cutB = Math.max(0, Math.min(0.98, u - 0.25)); P.m.cutB = Math.max(0, Math.min(0.98, u - 0.5)); if (i % 12 === 0) { click(); S.fx('x2_core', 'fx_dust', { x: 836, y: Y - 30, size: HHY(Y) * 1.4, by: 'w', tpf: 3, a: 0.6, layer: 'g' }); } if (i < 136) return; S.off(f); for (const k in P) S.drop(P[k]); S.prop(OBJ('silk_letter'), 836, Y - 26, { wk: 0.4 }); S.fx('fx_common', 'skill_light_glyph_a', { x: 836, y: Y - 80, size: HHY(Y) * 1.3, by: 'h', tpf: 4, add: 1 });
            S.say(G.LN('c6_m1.4').concat(tail), () => { S.cam(); S.end(); }); }); };
          S.say(Q.sl(q, 1), () => { for (const k in K) mk(k); S.pt('s', 1034, 662, '牆上的舊木牌', () => S.say([...G.LN('c6_m1.5'), ...蒼('「地先載之，天後覆之，人立其中。」'), ...G.LN('c6_m1.6')]), { obj: null, free: 1 }); }); }), spots: [{ at: 'west_arrival', dx: 160, label: '「天」之架' }, { at: 'center', label: '「地」之架' }, { at: 'east_arrival', dx: -160, label: '「人」之架', lines: G.LN('c6_m1.7') }] },
      { t: 'talk', map: 'hub_city', at: 'center', dx: -60, dy: -60, u: 'n_fumiya', name: '文也', pid: 'fumiya', text: '回城找文也', lines: () => [...G.LN('c6_m1.8'), D('c2_s_box') ? say('fumiya', '還好你當時把它帶回來了。') : say('fumiya', '……幸好我自己去撈了一趟。差點淹死。')] },
      { t: 'talk', map: 'W_R03_07', at: 'center', dx: -80, u: 'n_t_fox_elder', name: '狐族長者', pid: 'fox_elder', text: '到狐路的鳥居坂', lines: [...G.LN('c6_m1.9'), ...雪('……器歸無。')] }] });
  Q.add({ id: 'c6_m2', ch: 6, main: true, after: 'c6_m1', title: '關宿的避難者', desc: '道摩引發山崩，旅人被困在山路上。', reward: { exp: 280, gold: 180 },
    steps: [{ t: 'talk', map: 'Q_post_seki', at: 'center', dx: 140, u: 'n_t_human_carrier', name: '挑夫太吉', pid: 'takichi', text: '到關宿驛站找到受困的旅人', lines: G.LN('c6_m2.1') },
      /* r3.796.0：太吉帶著受困的旅人真的走過古道；放火符的人沿路丟火符（地上先出橘色預警圈再燒起來，隊伍會停）；僧兵兩次攔路，第二次帶「黑符的僧兵」（356 convoy＋strikes fire） */
      { t: 'fn', map: 'Q_road_pine', at: 'center', text: '護送旅人走松林古道，擊退放火符的人', run: (q, done) => { if (!G.QSTAGE) return done();
        G.QSTAGE.convoy({ map: 'Q_road_pine', path: ['west_arrival', 'center', 'east_arrival'], speed: 0.68, title: '護送旅人', sub: '放火符的人就在山上', barLabel: '旅人安危', failTitle: '旅人們被衝散了', hitOrb: ['x2_core', 'fx_dust'],
          members: [{ u: 'n_t_human_carrier', name: '挑夫太吉', pid: 'takichi', off: 0, dy: 8, lead: 1 }, { u: 'n_t_human_townswoman', name: '旅人', off: 0.6, dy: -14 }, { u: 'n_t_human_elder', name: '旅人', off: 1.1, dy: 16 }, { u: 'n_handcart_porter', name: '旅人', off: 1.7, dy: -6 }],
          strikes: { kind: 'fire', every: 280, warn: 60, dmg: 0.07 },
          ambush: [{ at: 0.3, foes: ['sohei', 'komaishi'], n: 4, side: 'front', title: '放火符的人', sub: '僧兵擋在路上' }, { at: 0.7, foes: ['sohei', 'komaishi'], n: 4, elite: 1, title: '黑符的僧兵', sub: '火符就是他放的' }],
          lines: { start: '大家跟緊！別往山邊靠！', wait: '大俠！我們跟不上了！', low: '有人被燒到了！', strike: '火符！停下來，別過去！', end: '過了這段……就看得到城了。' } }, done); } },
      { t: 'talk', map: 'hub_city', at: 'west_arrival', dx: 200, u: 'n_t_human_carrier', name: '挑夫太吉', pid: 'takichi', text: '把旅人平安帶回城', lines: G.LN('c6_m2.2') }] });
  Q.add({ id: 'c6_m3', ch: 6, main: true, after: 'c6_m2', title: '承認之心', desc: '八岐吞食立約者的過錯。試煉前，要先面對自己。', reward: { exp: 300, gold: 200 },
    steps: [{ t: 'choice', map: 'W_R06_05', at: 'center', u: 'n_chogaku', name: '澄岳', pid: 'chogaku', key: 'c6_confess', text: '在試煉場前，承認一個過錯嗎？', lines: () => [...G.LN('c6_m3.1'),
      C('c5_truth') === 'silence' ? say('soma', '（你想起被帶走的權太。）') : C('c2_stone') === 'east' ? say('soma', '（你想起搬走的河童。）') : say('soma', '（你想起那張沒有告訴小雪的符。）')],
      opts: [{ label: '承認', v: 'confess', lines: () => [C('c5_truth') === 'silence' ? say('soma', '我讓一個無辜的鬼，替別人頂了罪。') : say('soma', '我有事瞞著小雪。'), ...雪('……蒼真。'), ...G.LN('c6_m3.2')] },
        { label: '不承認，我沒有做錯', v: 'deny', lines: [...G.LN('c6_m3.3'), ...丸('……')] }] }] });
  Q.add({ id: 'c6_m4', ch: 6, main: true, after: 'c6_m3', title: '八岐大蛇', desc: '雲海展望台，八岐的封印正在崩解。', reward: { exp: 150 },
    steps: [{ t: 'goto', map: 'W_R06_07', text: '前往雲海展望台', lines: G.LN('c6_m4.1'),
      /* r3.849.0：開打前先拉住兩條快斷的封印繩 */
      play: (q, nx) => SCENE(q, nx, S => { const L = Lx(Q.sl(q, 0))(), i = L.findIndex(l => /斷開一截/.test(l.text || '')) + 1, 須 = t => say('susanoo', t), k = HHY(560);
        /* 八個蛇頭：從展望台外面的雲海探上來，下半截被地面擋住 */
        const EDGE = 440, SU = S.star('須佐之男', 700, 575, { face: 1 }); S.here('須佐之男');
        const HD = [['water', 610, 2.0, 1], ['gold', 800, 2.1, 1], ['fire', 985, 2.0, -1], ['poison', 1150, 2.0, -1], ['gold', 530, 2.9, 1], ['fire', 715, 3.1, 1], ['poison', 925, 3.0, -1], ['water', 1095, 2.9, -1]].map(([c, x, z, d], j) => S.pet('b_orochi', x, j < 4 ? 426 : 430, z, { act: 'orochi_head_' + c + '_right3q', face: d, noSh: 1, ph: j * 330, spdK: 0.7, clipY: EDGE, rot: -0.42, up: j < 4 ? 62 : -34 }));
        S.every(() => HD.forEach((n, j) => { n.z = n.up + Math.sin(S.t * 0.026 + j * 1.7) * 16; n.rot = -0.42 + Math.sin(S.t * 0.019 + j * 1.1) * 0.1; if (S.t % 48 === j * 6) S.fx('x2_core', 'fx_smoke', { x: n.x + (Math.random() - 0.6) * n.face * 90, y: EDGE - 6, size: k * (1.5 + Math.random()), by: 'w', tpf: 9, a: 0.62 }); }));
        S.line('a/p/objs/silk_line.webp', () => [(SU.n || {}).x + 22, 575 - k * 0.52], () => [HD[6].x - 60, EDGE - k * 0.7 + Math.sin(S.t * 0.05) * 5], { th: 0.08 });
        /* 繩子：從木樁一路拉進雲裡；沒綁好會往外滑 */
        const rope = (x, y, dx) => { const r = { x, y, ok: 0 }; S.prop(OBJ('gate_post_rope'), x, y, { wk: 0.36 }); r.ln = S.line('a/p/objs/silk_line.webp', () => [x, y - k * 0.5], () => [x + dx + (r.ok ? 0 : Math.sin(S.t * 0.4) * 9), y - k * 2.1 + (r.ok ? 0 : Math.cos(S.t * 0.33) * 7)], { th: 0.1 }); return r; }, A = rope(330, 500, -150), B = rope(1270, 510, 90);
        const tie = (r, o, cb) => S.guard(Object.assign({ p: [r.x + 26, r.y + 26], caster: false, channel: 1, keepHero: 1, foes: ['nozuchi', 'nozuchi', 'mizuchi'], foeHp: 0.5, maxN: 3, every: 300, elite: false, sigil: false, aura: false, inflow: false, shards: false, marks: [], fin: 'plain', sfx: ['fx_foeorb', 'dark', '80,60,120', 1.0], lines: { near: '蛇的影子靠過來了！', far: '繩子要滑走了，快回去！', hit: '別鬆手！' } }, o), () => { r.ok = 1; S.fx('fx_seal_big', 'mend', { x: r.x, y: r.y - k * 0.4, size: k * 1.8, by: 'w', tpf: 3, add: 1 }); cb(); });
        const slots = (G.PARTY && G.PARTY.slots ? G.PARTY.slots() : []).filter(Boolean), who = slots.find(p => ['shiro', 'hayate', 'kuzuha', 'shion'].includes(p));
        const HELP = { shiro: [...G.LN('c6_m4.2'), ...丸('唔唔唔！'), ...蒼('你說什麼？'), ...丸('……唔！')], hayate: G.LN('c6_m4.3'), kuzuha: G.LN('c6_m4.4'), shion: G.LN('c6_m4.5') };
        S.cam(760, 470); S.say(L.slice(0, i || L.length), () => { S.cam(560, 520); S.later(20, () => S.say(G.LN('c6_m4.6'), () => { S.cam(); S.pt('l', A.x + 26, A.y + 30, '左邊的封印繩', () => { S.rm('l'); S.say([...G.LN('c6_m4.7'), ...蒼('……力氣真大。')], () => tie(A, { dur: 15, title: '拉住左邊的繩子', sub: '站在繩子旁邊綁好', barLabel: '左邊的繩子', doneTitle: '左邊綁好了' }, () => S.say([須('好！右邊！')], () =>
          S.pt('r', B.x - 20, B.y + 30, '右邊的封印繩', () => { S.rm('r'); S.say(HELP[who] || G.LN('c6_m4.8'), () => tie(B, { dur: 11, title: '拉住右邊的繩子', sub: '站在繩子旁邊綁好', barLabel: '右邊的繩子', doneTitle: '兩條都綁好了' }, () => { S.cam(836, 520); S.say(G.LN('c6_m4.9').concat(i ? L.slice(i) : []), () => { S.cam(); S.end(); }); })); }, { obj: null, free: 1 })))); }, { obj: null, free: 1 }); })); }); }) }] });
  Q.bossMod.W_R06_07 = () => C('c6_confess') === 'confess' ? { hp: 0.85, msg: '八岐吞下的「過」少了，頭變小了' } : C('c6_confess') === 'deny' ? { hp: 1.15, atk: 1.1, msg: '八岐吞下了你的謊言' } : null;
  Q.add({ id: 'c6_s_crane', ch: 6, title: '迷路的仙鶴', desc: '雲海展望台附近，有一隻找不到路的仙鶴。', reward: { gold: 180, exp: 200 },
    giver: { map: 'W_R06_01', at: 'east_arrival', dx: -140, u: null, name: '仙鶴', pid: 'crane', lines: [...G.LN('c6_s_crane.1'), ...丸('牠說牠的窩在書庫的屋頂上。')] },
    /* r3.849.0：牠自己走，你陪著；前面有妖怪牠就不肯動 */
    mig: { v: 1, m: [0] },
    steps: [{ t: 'fn', _si: 'n0', map: 'W_R06_01', at: 'east_arrival', text: '跟著白鶴往上走', run: (q, done) => SCENE(q, done, S => { const n = CRANE(S, 1382, 690); S.lead(n, [[1440, 690, 26, () => { n.face = -1; }], [1520, 688, 22, () => { n.face = -1; }], [1600, 686]], { spd: 0.95, far: 3.6 }, () => S.off2(n, 1, () => S.end(), 0.8)); }, { quiet: false }) },
      { t: 'fn', _si: 'n1', map: 'W_R06_02', at: 'center', text: '陪白鶴走過石橋', run: (q, done) => SCENE(q, done, S => { const n = CRANE(S, 236, 740), stop = f => () => { n._pause = 1; n.moving = 0; f(() => { n._pause = 0; }); }; let wind = 0;
        S.every(() => { if (wind && S.t % 9 === 0) S.fx('b_kama', 'kama_wind_lane', { x: G.H.x + (Math.random() - 0.3) * 620, y: 610 + Math.random() * 230, size: 150 + Math.random() * 130, by: 'w', tpf: 3, a: 0.42 }); });
        const F6 = ['inugami', 'ittan', 'satori'];
        S.lead(n, [[330, 742, 24, () => { n.face = -1; }], [470, 744, 0, stop(go => { n.pet.k = 1.5; n.fz = 2; S.later(16, () => S.say([...G.LN('c6_s_crane.2'), ...蒼('前面有東西？你等我一下。')], () => S.fight('擋路的妖怪', [{ t: F6.slice(0, 2), n: 4 }], () => { n.pet.k = 1.9; n.fz = 5; let i = 0; const f = S.every(() => { i++; if (i % 16 === 0) n.face = -n.face; if (i < 64) return; S.off(f); S.say(G.LN('c6_s_crane.3'), go); }); }))); })],
          [640, 746, 20, () => { n.face = -1; }], [800, 748, 0, stop(go => { wind = 1; n.pet.k = 1.5; n.fz = 2; S.later(50, () => S.ask(G.LN('c6_s_crane.4'), [['站到牠旁邊擋風', [], 1], ['蹲下來等牠', [], 2]], v => {
            if (v === 1) { G.H.x = n.x + HHY(748) * 0.62; G.H.y = 744; G.H.face = -1; S.say(G.LN('c6_s_crane.5'), () => { let t = 0; n.pet.k = 1.9; n.fz = 5; const f = S.every(() => { t++; const v2 = 0.8; n.x += v2; n.moving = 1; n.face = 1; G.H.x = n.x + HHY(748) * 0.55; G.H.y = 744; if (t < 150) return; S.off(f); wind = 0; go(); }); }); return; }
            let t = 0; const f = S.every(() => { t++; if (t === 130) wind = 0; if (t < 180) return; if (t < 300) { n.x += 0.9; n.moving = 1; n.face = 1; n.pet.k = 1.9; n.fz = 5; return; } S.off(f); n.moving = 0; n.face = -1; S.say(G.LN('c6_s_crane.6'), go); }); })); })],
          [1160, 748, 0, stop(go => { S.go(n, G.H.x - (G.H.face || 1) * HHY(748) * 0.6, G.H.y + 2, () => { n.face = G.H.x < n.x ? -1 : 1; S.say([...G.LN('c6_s_crane.7'), ...蒼('知道了，知道了。')], () => S.fight('又有妖怪擋路', [{ t: F6.slice(1), n: 5 }], go)); }, 2.4); })],
          [1400, 744, 18, () => { n.face = -1; }], [1590, 742]], { spd: 0.95, far: 3.8 }, () => S.off2(n, 1, () => S.end(), 0.8)); }) },
      { t: 'fn', _si: 0, map: 'W_R06_03', at: 'center', text: '送白鶴回書庫的屋梁', lines: G.LN('c6_s_crane.8'), run: (q, done) => SCENE(q, done, S => { const n = CRANE(S, 230, 756), mate = S.pet('b_enno', 910, 270, 1.8, { act: 'enno_ao_wing_guard', fz: 5, foot: 9.5, face: -1, noSh: 1 });
        S.lead(n, [[420, 756, 24, () => { n.face = -1; }], [640, 752, 20, () => { n.face = -1; }], [800, 748]], { spd: 1.0, far: 3.8 }, () => { n.act = 'enno_ao_glide'; n.fz = undefined; n.foot = 0; n._fly = 1; n.noSh = 1; S.cam(836, 380); let t = 0; const x0 = n.x, y0 = n.y, f = S.every(() => { t++; const u = Math.min(1, t / 150), e = u * u * (3 - 2 * u); n.x = x0 + (822 - x0) * e + Math.sin(u * 9) * 26 * (1 - u); n.y = y0; n.z = (y0 - 271) / G.SC.depth(y0) * e; if (u < 1) return; S.off(f); n.y = 271; n.z = 0; n.act = 'enno_ao_wing_guard'; n.fz = 5; n.foot = 9.5; n.face = 1; n.pet.k = 1.8; S.later(20, () => S.say(Q.sl(q, 0), () => { S.cam(); S.end(); })); }); }); }, { quiet: false }) }] });
  /* 受傷的白鶴：收著翅膀，一拐一拐地走 */
  const CRANE = (S, x, y) => { const n = S.pet('b_enno', x, y, 1.9, { act: 'enno_ao_wing_guard', fz: 5, foot: 9.5, face: 1, shk: 0.8 }); S.every(() => { if (n._fly) { n.rot = 0; return; } if (n.moving) { n.z = Math.abs(Math.sin(S.t * 0.11)) * 6; n.rot = Math.sin(S.t * 0.11) * 0.06; } else { n.z = 0; n.rot = 0; } }); return n; };
  DECO({ map: 'W_R06_01', when: () => !Q.state('c6_s_crane'), pets: [['b_enno', 1382, 688, 1.9, { act: 'enno_ao_wing_guard', fz: 5, foot: 9.5, face: -1, shk: 0.8 }]], tick: L => { if (Q.state('c6_s_crane')) { for (const n of L) n.x = -5000; } else L[0].z = Math.abs(Math.sin(G.t * 0.05)) * 3; } });
  /* 回廊裡的空盔甲：裡面有一點火；事情了結以後倒在原地 */
  const ARMOR = []; DECO({ map: 'W_R06_04', when: () => D('c6_m2'), pets: [['yomigun', 1362, 734, 1.0, { act: 'idle', spdK: 0.25, face: -1 }]], tick: L => { const n = ARMOR[0] = L[0]; if (Q.isDone('c6_s_warrior') && !n._down) { n.lie = 1; n._down = 1; } if (n._down) return; if (G.t % 24 === 0 && G.QSTAGE) { const k = HHY(n.y); G.QSTAGE.play('fx_foeorb', 'fire', { x: n.x - k * 0.04, y: n.y - k * 0.86, size: k * (F().c6armDim ? 0.16 : 0.3), by: 'h', tpf: 6, add: 1, a: F().c6armDim ? 0.45 : 0.85, tint: '150,190,255' }); } } });
  Q.add({ id: 'c6_s_warrior', ch: 6, title: '無名武士', desc: '雲海迴廊有一具不肯倒下的武士骸骨。', reward: { exp: 240, item: [6, 3] },
    giver: { map: 'W_R06_04', at: 'east_arrival', dx: -160, u: null, name: '無名武士', pid: 'nameless_samurai', lines: G.LN('c6_s_warrior.1') },
    need: () => D('c6_m2'),
    steps: [{ t: 'talk', map: 'W_R06_07', at: 'west_arrival', dx: 160, u: null, name: '須佐之男', pid: 'susanoo', text: '把武士的話帶給須佐之男', lines: G.LN('c6_s_warrior.2') },
      { t: 'talk', map: 'W_R06_04', at: 'east_arrival', dx: -160, name: '無名武士', pid: 'nameless_samurai', text: '回報無名武士',
        /* r3.849.0：說對那一晚的話，他才相信 */
        play: (q, nx) => SCENE(q, nx, S => { const L = Lx(Q.sl(q, 1))(), i = L.findIndex(l => /盔甲慢慢倒下/.test(l.text || '')), A = ARMOR[0]; let dim = 0; S.here('無名武士'); if (A) { const k = HHY(A.y); if (Math.abs(G.H.x - A.x) < k * 0.9) { G.H.x = A.x - k * 1.15; G.H.y = Math.max(G.H.y, A.y + 6); } G.H.face = A.x > G.H.x ? 1 : -1; A.face = -G.H.face; }
          const ask = first => S.ask((first ? G.LN('c6_s_warrior.3') : []).concat(G.LN('c6_s_warrior.4')), [['「等我回來，換你請客。」', G.LN('c6_s_warrior.5'), 1], ['「守好這裡，別讓任何人過去。」', G.LN('c6_s_warrior.6'), 2], ['「你是我最好的部下。」', G.LN('c6_s_warrior.7'), 3]], v => { if (v !== 1) { if (v === 2) { dim++; F().c6armDim = 1; } return S.later(10, () => ask(0)); }
            F().c6armDim = 0; const J = S.prop(OBJ('two_sake_jars'), (A ? A.x : 1362) - 52, (A ? A.y : 736) + 14, { wk: 0.5 }); S.smoke(J.x, J.y, 0.4); S.say(L.slice(0, i < 0 ? L.length : i), () => { if (A) { A.act = 'death'; A.spdK = 0.7; A.ph = -G.t * 16.7 * 0.7; A._down = 1; } G.SC.shake = 3; S.later(56, () => S.say(i < 0 ? [] : L.slice(i), () => S.end())); }); });
          ask(1); }, { quiet: false }), lines: G.LN('c6_s_warrior.8') }] });
  Q.add({ id: 'c6_s_umbrella', ch: 6, title: '傘妖搬家', desc: '城裡的傘妖想住到神社的屋簷下。', reward: { gold: 150, exp: 160 },
    giver: { map: 'hub_city', at: 'east_arrival', dx: -260, u: null, name: '傘妖', pid: 'kasaobake', need: () => F().foxFriend || F().kappaFriend, lines: G.LN('c6_s_umbrella.1') },
    steps: [{ t: 'talk', map: 'hub_city', at: 'center', dx: 200, dy: 40, u: 'n_okon', name: '染布的阿紺', pid: 'okon', text: '請阿紺修傘', lines: G.LN('c6_s_umbrella.2') },
      { t: 'talk', map: 'hub_city', at: 'east_arrival', dx: -260, name: '傘妖', pid: 'kasaobake', text: '告訴傘妖可以搬家了', lines: G.LN('c6_s_umbrella.3') },
      /* r3.849.0：下雨了，牠撐在你頭上，一路陪牠走到神社；路上想幫誰都可以，不幫也可以直接走 */
      { t: 'fn', _si: 'n0', map: 'hub_city', at: 'west_arrival', text: '陪傘妖走到神社', run: (q, done) => { const me = q.steps.findIndex(x => x._si === 'n0'); G.QSTAGE && G.QSTAGE.tick(() => { if (STP(q.id) !== me) return false; if (G.SC.id === 'hub_shrine') { G.STORY.later(6, () => { if (STP(q.id) === me) done(); }); return false; } if (G.SC.id !== 'hub_city') return false; });
        SCENE(q, () => { }, S => { S.sky({ rain: 1 }); KASA.lift = 0.86; S.onEnd(() => { KASA.lift = 0; });
          const KD = S.who('n_renta', '小孩', 812, 742, { face: -1 }), CT = S.pet('n_a_cat', 560, 652, 0.5, { act: 'idle', face: 1 }), MG = S.who('n_t_human_guard', '巡檢孫六', 300, 640, { pid: 'magoroku', face: 1 }), k = HHY(640);
          const off = (x, y, cb) => { KASA.hold = 1; S.walk(KASA.h, x, y, cb, 2.2); }, back = () => { KASA.hold = 0; }; let first = 0;
          S.every(() => { const n = KASA.h.n; if (!first && n && S.t > 50) { first = 1; S.say(G.LN('c6_s_umbrella.4')); } });
          const over = (n, x, y) => { n.x = x; n.y = y + 1; };
          S.pt('k', 812, 756, '沒帶傘的小孩', () => { S.rm('k'); off(812, 743, () => { const n = KASA.h.n; let on = 1; const f = S.every(() => { if (on && KD.n && n) { over(n, KD.n.x, KD.n.y); n.z = k * 0.62; n.st = 'idle'; } }); S.walk(KD, 700, 598, () => { on = 0; S.off(f); if (n) n.z = 0; S.say(G.LN('c6_s_umbrella.5'), back); }, 1.5); }); }, { obj: null, kind: 'talk' });
          S.pt('c', 560, 664, '淋雨的貓', () => { S.rm('c'); off(560, 653, () => { const n = KASA.h.n; let t = 0; const f = S.every(() => { if (n) { over(n, 560, 652); n.z = k * 0.18; n.st = 'idle'; } if (++t === 40) { CT.act = 'groom'; CT.spdK = 0.3; } if (t < 90) return; S.off(f); S.say(G.LN('c6_s_umbrella.6'), () => S.later(80, () => { CT.act = 'stretch'; CT.spdK = 1; S.later(60, () => { CT.act = 'walk'; S.off2(CT, 1, null, 2.6); if (n) n.z = 0; back(); }); })); }); }); }, { obj: null, kind: 'look' });
          S.pt('m', 300, 654, '巡檢孫六', () => { S.rm('m'); off(344, 640, () => { if (KASA.h.n) KASA.h.n.face = -1; S.say(G.LN('c6_s_umbrella.7'), () => { const n = KASA.h.n; let t = 0; if (n) n.z = k * 0.66; S.walk(MG, 344, 641, () => { const f = S.every(() => { if (n) { over(n, 344, 640); n.z = k * 0.66; n.st = 'idle'; } if (++t < 50) return; S.off(f); S.say(G.LN('c6_s_umbrella.8'), () => S.later(40, () => { if (n) n.z = 0; back(); S.walk(MG, 200, 602, null, 1.0); })); }); }, 0.9); }); }); }, { obj: null, kind: 'talk' }); }, { quiet: false }); } },
      { t: 'fn', _si: 'n1', map: 'hub_shrine', at: 'xue_stand', text: '帶傘妖去見小雪', run: (q, done) => SCENE(q, done, S => { let on = 0; S.sky({ rain: 1 }); KASA.lift = 0.86; const X = G.NPC.find(n => n && n.name === '小雪' && n.x > -900), x = X ? X.x : 880, y = X ? X.y : 560;
        S.pt('x', x, y + 14, '小雪', () => { if (on) return; on = 1; S.rm('x'); KASA.hold = 1; S.walk(KASA.h, x + (G.H.x < x ? -1 : 1) * 62, y + 22, () => S.say(G.LN('c6_s_umbrella.9'), () => S.walk(KASA.h, 606, 566, () => { S.say(Lx(ifp('shiro', '……別滴到我。'))(), () => S.end()); }, 2.6)), 2.0); }, { obj: null, kind: 'talk' }); }, { quiet: false }) }],
    done() { F().karakasaHome = 1; kNew = 1; G.STORY.later(2, () => G.QSTAGE && G.QSTAGE.decoRe && G.QSTAGE.decoRe('hub_shrine')); } });
  const KASA = MATE({ name: '傘妖', pid: 'kasaobake', pet: ['karakasa', 0.8, { idle: 'idle', run: 'walk' }], gap: 0.7, maps: ['T_kawagishi', 'hub_city', 'hub_shrine'], when: () => STP('c6_s_umbrella') >= 2 });
  /* 住進神社以後：神社有時候下雨（四次大約一次；搬進來那天一定下），牠就站在鳥居旁邊 */
  let kRain = 0, kNew = 0; DECO({ map: 'hub_shrine', when: () => { if (!F().karakasaHome) return false; kRain = kNew || Math.random() < 0.25; kNew = 0; if (!kRain && G.MAPFX && G.MAPFX.rainAt === 'hub_shrine') G.MAPFX.sky(null); return kRain; }, pets: [['karakasa', 606, 566, 0.8, { act: 'idle', face: 1 }]],
    tick: () => { const M = G.MAPFX; if (kRain && M && M.sky && M.rainAt !== 'hub_shrine' && !G.QSTAGE.Z) M.sky({ rain: 1 }); } });
  Q.add({ id: 'c6_after', ch: 6, main: true, postBoss: true, silent: true, title: '後日談・古約', need: () => F().boss_W_R06_07, reward: { exp: 220 },
    steps: [{ t: 'cut', map: 'W_R06_07', lines: [...G.LN('c6_after.1'), ...雪('……那原本的器呢？'), ...G.LN('c6_after.2')] },
      { t: 'talk', home: 1, map: 'hub_shrine', at: 'xue_stand', name: '小雪', pid: 'xue', get text() { return Q.homeText(); }, lines: () => [...雪('蒼真。古約的事……請你先不要告訴大家。'), C('c6_confess') === 'confess' ? say('soma', '（你想起在試煉場說過的話。）……我不會再瞞妳任何事。') : say('soma', '……好。'), ...雪('謝謝。')] }] });
  Q.add({ id: 'c6_b_sword', ch: 6, boss: true, postBoss: true, title: '斬蛇劍的試煉', desc: '須佐之男想看看你能不能承受他的劍。', reward: { gold: 300, exp: 320, item: [7, 3] },
    giver: { map: 'W_R06_07', at: 'west_arrival', dx: 160, u: null, name: '須佐之男', pid: 'susanoo', need: () => F().boss_W_R06_07, lines: G.LN('c6_b_sword.1') },
    steps: [{ t: 'kill', map: 'W_R06_05', at: 'center', n: 6, foes: ['sohei', 'nurikabe', 'komaishi'], elite: '須佐之男的影武者', text: '通過斬蛇劍的試煉' },
      { t: 'talk', map: 'W_R06_07', at: 'west_arrival', dx: 160, name: '須佐之男', pid: 'susanoo', text: '回報須佐之男', lines: G.LN('c6_b_sword.2') }] });

  /* r3.848.0：假景綱站在燈下 */
  DECO({ map: 'hub_city', when: () => { const s = (G.SAVE.data.qs || {}).c7_m1; return !!(s && !s.done && s.s === 2); }, props: [['a/p/objs/obj_lantern_pole_on.webp', 860, 268, { wk: 0.5 }]] });
  /* 八岐的圖是身體和八顆頭分開的，這裡拼起來：後排四顆、身體、前排四顆 */
  const OROCHI = (x, y) => { const H9 = (k, dx, z, f, dy) => ['b_orochi', x + dx, y + dy, 1.5, { a: 0.55, noSh: 1, face: f, z, act: 'orochi_head_' + k + '_right3q', ph: (dx + 200) * 9 }]; return [H9('gold', -40, 70, -1, -3), H9('poison', 40, 78, 1, -3), H9('fire', -100, 56, -1, -2), H9('water', 104, 58, 1, -2), ['b_orochi', x, y, 1.9, { a: 0.6, noSh: 1, face: -1, act: 'orochi_idle_right3q' }], H9('water', -66, 26, -1, 2), H9('fire', 70, 28, 1, 2), H9('poison', -132, 14, -1, 3), H9('gold', 136, 16, 1, 3)]; };
  /* r3.848.0：試煉場上八岐的幻影（打完就散掉） */
  DECO({ map: 'W_R06_05', when: () => { const s = (G.SAVE.data.qs || {}).c6_b_sword; return !!(s && !s.done && s.s === 0); }, pets: OROCHI(840, 600), tick: L => { const s = (G.SAVE.data.qs || {}).c6_b_sword; if (s && !s.done && s.s === 0) return; for (const n of L) { n.a = Math.max(0, n.a - 0.01); if (!n.a) n.x = -9999; } } });

  /* ======================= 第七章　千扇紙閣 ======================= */
  Q.add({ id: 'c7_m1', ch: 7, main: true, title: '沒有影子的人', desc: '找出城裡被紙人取代的人。', reward: { exp: 320, gold: 220 }, need: () => F().ch7,
    steps: [{ t: 'talk', map: 'W_R07_01', at: 'center', u: 'n_fumiya', name: '文也', pid: 'fumiya', text: '在米倉碼頭與文也會合', lines: G.LN('c7_m1.1') },
      /* r3.847.0：雨夜的街上站著八個人，三個是紙人（燈下沒有影子、雨滴過來會往旁邊躲）。認錯人會被罵，紙人趁機換位置 */
      { t: 'fn', _si: 1, map: 'hub_city', at: 'center', text: '雨夜裡找出三個紙人', lines: 蒼('文也說有三個。街上站著八個。'), run: (q, done) => SCENE(q, done, S => { S.empty(); let got = 0; const ALT = [[640, 612], [800, 770], [1500, 330], [420, 640], [1010, 610]];
        const W = [
          { n: '奉行所的衛兵', u: 'n_t_human_guard', x: 900, y: 306, act: 'dialogue', p: 1, L: [...G.LN('c7_m1.2'), ifp('shiro', '……我身上都滴水了，他倒乾淨。')], end: G.LN('c7_m1.3') },
          { n: '私塾先生', u: 'n_t_human_clerk', x: 540, y: 636, act: 'dialogue', p: 1, L: [...G.LN('c7_m1.4'), ...雪('他轉身了，地上什麼都沒跟著動。'), ifp('kuzuha', '別跟著他轉頭，盯著地上看。')], end: G.LN('c7_m1.5') },
          { n: '米行老闆', u: 'n_makinosuke', x: 1480, y: 612, p: 1, L: [...G.LN('c7_m1.6'), ...雪('不是錢響。是他自己的手在響。'), ifp('shiro', '……數的是錢，怎麼像在翻書。')], end: G.LN('c7_m1.7') },
          { n: '賣傘的', u: 'n_haruhisa', x: 770, y: 440, L: G.LN('c7_m1.8'), bad: G.LN('c7_m1.9') },
          { n: '躲雨的車夫', u: 'n_t_human_carrier', x: 330, y: 590, act: 'dialogue', L: G.LN('c7_m1.10'), bad: G.LN('c7_m1.11') },
          { n: '站著的武士', u: 'bushi', x: 1010, y: 640, rot: 0.13, L: G.LN('c7_m1.12'), bad: G.LN('c7_m1.13') },
          { n: '等人的婦人', u: 'n_t_human_townswoman', x: 830, y: 520, act: 'dialogue', L: G.LN('c7_m1.14'), bad: G.LN('c7_m1.15') },
          { n: '提燈的老婆婆', u: 'n_p_otoku', x: 790, y: 690, act: 'dialogue', lamp: 1, L: G.LN('c7_m1.16'), bad: G.LN('c7_m1.17') }];
        W.forEach((w, i) => { w.x0 = w.x; w.o = S.pet(w.u, w.x, w.y, 1, { act: w.act, spdK: w.act ? 0 : 0.8, ph: i * 300, rot: w.rot, noSh: w.p, lsh: w.p ? 0 : 0.62, face: i % 2 ? 1 : -1 }); if (w.lamp) w.lp = S.pet('fx_c3fox', w.x + 24, w.y + 1, 0.3, { act: 'lantern', z: G.HERO_H * 0.42, noSh: 1 }); });
        S.here(...W.map(w => w.n));
        /* 每個人腳邊一盞暖光（燈籠照得到，影子才看得清）；紙人怕雨，隔一陣子就往旁邊躲 */
        S.every(() => { for (const w of W) { if (w.off) continue; const k = HHY(w.y); if (S.t % 40 === 0) S.fx('fx_foeorb', 'wisp', { x: w.x0, y: w.y - k * 0.1, size: k * 2.2, tpf: 8, loop: 2, tint: '255,196,120', a: 0.3, layer: 'g' });
            if (w.p) { const c = (S.t + w.x0) % 210, d = c < 14 ? c / 14 : c < 90 ? 1 : c < 104 ? 1 - (c - 90) / 14 : 0; w.o.x = w.x0 + d * k * 0.26; w.o.st = c < 14 || (c > 90 && c < 104) ? 'walk' : 'idle'; if (c === 0) S.fx('x2_core', 'fx_dust', { x: w.x0, y: w.y, size: k * 0.5, by: 'w', tpf: 3, a: 0.5, layer: 'g', tint: '190,215,240' }); } } });
        const mark = (w, i) => S.pt('w' + i, w.x0, w.y + 16, w.n, () => S.say(w.L, () => S.ask(雪('蒼真，這個人呢？'), [['揭穿他', [], 1], ['先不動他', [], 0]], v => v && hit(w, i))), { obj: null, free: 1, kind: 'talk' });
        const hit = (w, i) => { if (!w.p) return S.say(w.bad, () => { const L = W.filter(k => k.p && !k.off && !k.mv), t = L[Math.floor(Math.random() * L.length)], p = ALT.find(a => W.every(k => Math.hypot(k.x0 - a[0], k.y - a[1]) > 80)); w.off0 = 1; S.rm('w' + i); if (!t || !p) return; t.mv = 1; S.smoke(t.x0, t.y, 1.2); t.x0 = p[0]; t.y = t.o.y = p[1]; t.o.x = p[0]; S.smoke(p[0], p[1], 1.2); mark(t, W.indexOf(t)); S.say(Lx(nar('（街的另一頭，有人影一閃，換了位置。）'), ifp('hayate', '喂，跑了一個！')));  });
          S.rm('w' + i); S.say(蒼('你不是他。'), () => { paperOff(S, w.o.x, w.y); w.off = 1; S.later(26, () => { S.drop(w.o); S.say(w.end, () => { if (++got < 3) return G.UI.toast('找到紙人　' + got + '／3'); W.forEach((_, k) => S.rm('w' + k)); S.say([...雪('那個婦人，還有老婆婆……她們等的人，都去了紙倉。'), ...蒼('先找假的景綱。紙倉，我記住了。')], () => S.end()); }); }); }); };
        S.say(Q.sl(q, 1), () => W.forEach(mark)); }, { quiet: false }) },
      { t: 'kill', map: 'hub_city', at: 'gate', n: 4, foes: ['kinkasa', 'ittan'], elite: '紙人・景綱', text: '揭穿假景綱', acts: [['n_kagetsuna', '綾小路景綱', 0, 0, 'kagetsuna']] },
      { t: 'cut', map: 'hub_city', lines: G.LN('c7_m1.18') }] });
  Q.add({ id: 'c7_m2', ch: 7, main: true, after: 'c7_m1', title: '雨廊的紙', desc: '查出紙人用的紙從哪裡來。', reward: { exp: 300, gold: 200 },
    steps: [{ t: 'talk', map: 'W_R07_03', at: 'center', u: 'n_okon', name: '染布的阿紺', pid: 'okon', text: '在布行街找阿紺', lines: G.LN('c7_m2.1') },
      { t: 'look', map: 'W_R07_03', at: 'east_arrival', dx: -160, label: '黑紙堆', text: '調查黑紙', lines: [...G.LN('c7_m2.2'), ...雪('這是礁島水軍的旗紋……'), ...蒼('紙是從海上來的。')] },
      { t: 'look', map: 'Q_coast_supply_camp', at: 'center', dx: 200, label: '補給棚的貨', text: '到海岸營地查貨', lines: [...G.LN('c7_m2.3'), ...雪('貨單上蓋的是道摩的印。')] },
      { t: 'kill', map: 'Q_coast_cliff_muster', at: 'center', n: 6, foes: ['bandit_knife', 'nobushi', 'bandit_archer'], eliteT: 'bandit_leader', elite: '水軍的走私頭', text: '在海崖高台擊退走私的水軍' },
      { t: 'kill', map: 'W_R07_05', at: 'center', n: 6, foes: ['kunoichi', 'kinkasa'], text: '突破千扇紙閣前的守衛' }] });
  Q.add({ id: 'c7_m3', ch: 7, main: true, after: 'c7_m2', title: '紙閣的抉擇', desc: '紙倉裡，還關著活人。', reward: { exp: 320, gold: 220 }, mig: { v: 1, m: [0, 4] },
    /* r3.847.0：先潛進紙倉把真人帶出來，再決定燒或封 */
    steps: [{ t: 'fn', _si: 'n0', map: 'W_R07_05', text: '在千扇紙閣前聽景綱說話', run: (q, done) => SCENE(q, done, S => { const H = G.H, k = S.who('n_kagetsuna', '景綱', Math.max(90, H.x - 330), H.y + 10, { pid: 'kagetsuna', face: 1 }); S.walk(k, H.x - 70, H.y + 6, () => { H.face = -1; S.say([...綱('（扶著牆，喘著氣）先別進去！'), ...綱('我翻了紙倉的帳。上面寫「存紙三百束」。'), ...蒼('哪裡不對？'), ...綱('每天還送三十個飯糰進去。'), ...雪('……紙不吃飯。'), ...綱('紙倉裡，還有活人。')], () => S.end()); }, 2.2); }) },
      { t: 'fn', _si: 'n1', map: 'W_R07_04', text: '在議事院前躲開提燈的紙人', run: (q, done) => SCENE(q, done, S => { S.sky({ night: 1 }); const H = G.H, S0 = [130, 700], y0 = 610, y1 = 800; H.x = S0[0]; H.y = S0[1]; H.face = 1;
        const G4 = [[430, y0, 430, y1], [690, y1, 690, y0], [830, 700, 1090, 700], [1210, y0 + 10, 1210, y1]].map(([a, b, c, d], i) => { const h = S.pet('n_t_human_guard', a, b, 1, { noSh: 1, ph: i * 200 }), lp = S.pet('fx_c3fox', a, b, 0.3, { act: 'lantern', noSh: 1 }); return { h, lp, a: [a, b], b: [c, d], sp: i === 2 ? 1.15 : 1.0, stop: 30 }; });
        S.every(() => { for (const g of G4) { const n = g.h, k = HHY(n.y); g.lp.x = n.x + n.face * k * 0.3; g.lp.y = n.y + 0.5; g.lp.z = G.HERO_H * 0.45; } });
        S.say(Lx(雪('提燈的都是紙人。別走進光裡。'), ifp('shiro', '……我走路沒聲音。你呢。')), () => { let ok = 0; S.sneak(G4, { safe: S0, off: () => ok, caught: n => Lx(say('paper_lantern_man', '……誰。……誰。……誰。'), n === 1 ? ifp('kuzuha', '問了三次都不會換句話。紙就是紙。') : null) });
          S.pt('g', 1430, 640, '圍牆', () => { ok = 1; S.rm('g'); const k = S.who('n_kagetsuna', '景綱', 1340, 700, { pid: 'kagetsuna', face: 1 }); S.later(30, () => S.say(綱('（跟上來）我在這裡辦公十年，第一次爬自己的牆。'), () => S.end())); }, { obj: null, free: 1 }); }); }) },
      { t: 'fn', _si: 'n2', map: 'W_R07_06', text: '在倉庫巷把人救出來', run: (q, done) => SCENE(q, done, S => { S.sky({ night: 1 }); const H = G.H; H.x = 200; H.y = 690; H.face = 1; const kg = S.who('n_kagetsuna', '景綱', 130, 700, { pid: 'kagetsuna', face: 1 }); let F9 = [];
        S.prop(OBJ('bento_box'), 1150, 536, { wk: 0.4 }); S.prop(OBJ('bento_box'), 1186, 545, { wk: 0.4 }); S.prop(OBJ('indoor_water_jar'), 1378, 532);
        const door = (id, x, nm, L, f) => S.pt(id, x, 530, nm, () => S.say(L, () => S.ask(綱('兩間都上了鎖。先開這一間？'), [['打開', [], 1], ['再看看', [], 0]], v => v && f())), { obj: null, free: 1 });
        door('w', 520, '白牆倉', G.LN('c7_m3.1'), () => { S.rm('w'); S.cut(520, 510, 0.6); S.later(24, () => S.say(G.LN('c7_m3.2'), () => S.fight('紙人從倉庫裡站起來', [{ t: ['shikigami_doll', 'shikigami'], n: 6 }], () => S.say(蒼('……是另一間。'))))); });
        door('k', 1262, '木倉', G.LN('c7_m3.3'), () => { S.rm('w'); S.rm('k'); S.cut(1262, 510, 0.6); S.later(24, () => S.say(G.LN('c7_m3.4'), () => S.fade(inside))); });
        /* 倉庫裡面：五座紙糊的牢，一座一座打開 */
        const inside = () => { for (const n of S.z.props.slice()) S.drop(n); S.bg('a/m/A_HID_KATASHIRO.webp'); H.x = 330; H.y = 690; H.face = 1; S.act(kg, n => { n.x = 270; n.y = 700; });
          const P = [['奉行所的衛兵', 'n_t_human_guard', [...G.LN('c7_m3.5'), ...蒼('前幾天，是一張紙。'), ...G.LN('c7_m3.6')]],
            ['私塾先生', 'n_t_human_clerk', [...G.LN('c7_m3.7'), ...雪('有。文也第一個發現的。'), ...G.LN('c7_m3.8')]],
            ['米行老闆', 'n_makinosuke', [...G.LN('c7_m3.9'), ...蒼('另一個你。'), ...G.LN('c7_m3.10'), ...蒼('一文都沒少。'), ...G.LN('c7_m3.11')]],
            ['搬運工', 'n_t_human_carrier', [...G.LN('c7_m3.12'), ...雪('有人在街上等你。一直看著城門。'), ...G.LN('c7_m3.13')]]];
          let n9 = 0; const X = [500, 690, 880, 1070, 1260], pr = X.map((x, i) => S.prop(OBJ('paper_prison'), x, i % 2 ? 560 : 540));
          const one = () => { if (++n9 < 5) return; S.later(20, () => { F9.forEach(h => S.follow(h, true)); S.pt('o', 330, 676, '倉庫的門', () => { S.rm('o'); S.fade(outside, () => out2()); }, { obj: null, free: 1 }); G.UI.toast('帶大家走出倉庫'); }); };
          const open = i => { S.rm('p' + i); const y = pr[i].y; S.cut(X[i], y, 0.7); S.drop(pr[i]); S.prop(OBJ('paper_prison_open'), X[i], y); return y; };
          X.slice(0, 4).forEach((x, i) => S.pt('p' + i, x, pr[i].y + 22, '紙糊的牢', () => { const y = open(i), p = P[i], h = S.who(p[1], p[0], x, y + 12, { face: -1 }); F9.push(h); S.walk(h, x - 30, y + 66, null, 1.2); S.later(40, () => S.say(p[2], one)); }, { obj: null, free: 1 }));
          /* 最後一座是空的：四個人都放出來才開 */
          const f4 = S.every(() => { if (n9 < 4) return; S.off(f4); S.pt('p4', X[4], pr[4].y + 22, '紙糊的牢', () => { S.prop(OBJ('broken_geta'), X[4], open(4) + 8, { wk: 0.3 }); S.later(16, () => S.say([...G.LN('c7_m3.14'), ...雪('他叫什麼名字？'), ...G.LN('c7_m3.15')], one)); }, { obj: null, free: 1 }); }); };
        const outside = () => { for (const n of S.z.props.slice()) S.drop(n); S.bg(); H.x = 1230; H.y = 600; H.face = -1; F9.forEach((h, i) => S.act(h, n => { n.x = 1270 + i * 26; n.y = 590 + (i % 2) * 40; n.follow = false; n.st = 'idle'; })); S.act(kg, n => { n.x = 150; n.y = 690; n.face = 1; }); };
        const out2 = () => { F9.forEach(h => S.follow(h, true)); let w = 0, on = 0; const E = [['shikigami_doll', 'kinkasa'], ['shikigami', 'kinkasa']];
          const go = () => S.pt('z', 190, 690, '巷口', () => { S.rm('z'); F9.forEach((h, i) => { S.follow(h, false); S.walk(h, 260 + i * 62, 640 + (i % 2) * 46, null, 1.6); }); S.later(70, () => S.say([...綱('……一個、兩個、三個、四個。都是熱的。')], () => { setF('c7save'); S.end(); })); }, { obj: null, free: 1 });
          const f = S.every(() => { if (on) return; const x = [960, 560][w]; if (x && H.x < x) { on = 1; const n = w++; F9.forEach(h => S.follow(h, false)); const fight = () => S.fight('紙人追上來了', [{ t: E[n], n: 4 + n }], () => { on = 0; F9.forEach(h => S.follow(h, true)); if (n === 1) { S.off(f); go(); } }); if (n === 0) S.say(G.LN('c7_m3.16'), fight); else fight(); } }); }; }) },
      { t: 'choice', _si: 0, map: 'W_R07_05', at: 'center', dx: -100, u: 'n_fumiya', name: '文也', pid: 'fumiya', key: 'c7_paper', text: '要燒掉紙閣，還是封印？', lines: [...G.LN('c7_m3.17'), ...雪('燒掉，書就沒了。封住，紙人可能還會再出來……')],
      opts: [{ label: '燒掉紙閣', v: 'burn', lines: G.LN('c7_m3.18') },
        { label: '封印紙閣，保留古籍', v: 'seal', lines: [...雪('（小雪在門上畫下封印。）', '……封好了。但封印不是永遠的。'), ...G.LN('c7_m3.19')] }] }] });
  /* r3.866.0：追長壁姬（一直跑的地圖，規則在 356）：往右追，被她拉開太遠就追丟；屏風擋住路的時候打倒紙兵 */
  (G.RUNMAPS = G.RUNMAPS || {}).Q_run_ware = { name: '月下倉街', dir: 1, from: 'W_R07_05', band: [548, 826], seq: ['a', 'b', 'a', 'b', 'a', 'b', 'a', 'b'], cam: { yt: 478, yb: 836, k: 420, sq: 0.8 }, units: ['b_osakabe'],
    rk: [['a/p/objs/run_crate.webp', 98], ['a/p/objs/run_bag.webp', 76]], rocks: [[1300, 610, 1], [1850, 780, 2], [2350, 690, 1], [2900, 590, 2], [3350, 790, 1], [5150, 640, 2], [5650, 780, 1], [6200, 600, 1], [6750, 720, 2], [7300, 800, 1], [7800, 620, 1], [9700, 760, 1], [10200, 620, 2], [10700, 700, 1], [11250, 800, 2], [11750, 610, 1], [12250, 720, 1]],
    gates: [[4400, ['shikigami_doll', 'kinkasa', 'shikigami_doll', 'kinkasa']], [8900, ['shikigami_doll', 'kinkasa', 'shikigami_doll', 'kinkasa', 'shikigami_doll']]], cpt: [420, 3500, 4500, 8000, 9000],
    lead: { name: '長壁姬', walk: 'osakabe_glide_right3q', idle: 'osakabe_fan_right3q', lost: ['追丟了', '再追一次'] },
    wall: { act: 'smash', P: [0, 1, 2, 3, 4].map(i => ['a/p/objs/run_byobu.webp', 176, 34 + i * 58, (i % 2) * 30]), fx: (S, x, y0, y1) => { for (let i = 0; i < 4; i++) S.fx('b_osakabe', 'osakabe_paper_burst', { x, y: y0 + 30 + i * (y1 - y0) / 4, size: HHY(700) * 1.8, by: 'w', tpf: 4 }); } },
    fall: { kind: 'fx', tint: '225,215,255', hit: (S, x, y, k) => { S.fx('b_osakabe', 'osakabe_paper_burst', { x, y: y - k * 0.3, size: k * 2.2, by: 'w', tpf: 4 }); S.fx('fx_foeorb', 'tal_hit', { x, y: y - k * 0.3, size: k * 1.4, by: 'w', tpf: 3 }); } },
    fell: ['soma', '……還追得上。走！'], open: () => Lx(nar('（披著十二單衣的女人，從紙閣的後門跑了出去。）'), 蒼('站住！')),
    start: ['追上去！', '往右，渡口的方向'], shut: ['屏風擋住了路', '打倒紙兵'], go: ['屏風倒了！', '快追！'], bar: ['她在前面 # 步', '擋路的紙兵還有 # 個'],
    talk: [[1700, ['lead', '別過來。再過來，就把你們也折成紙。'], ['soma', '城裡的人，不是妳的紙！']], [6000, ['lead', '為什麼……還不停下來。'], ['soma', '還有人在等他們回家！']], [10200, ['lead', '船……船就在前面……']]],
    close: () => Lx(nar('（她跳上船，回頭撒出一把紙。紙片落在碼頭上，其他的船全燒了起來。）'), 蒼('……船都沒了。')) };
  Q.add({ id: 'c7_m4', ch: 7, main: true, after: 'c7_m3', title: '月下渡口', desc: '紙閣的主人逃往渡口。', reward: { exp: 160 }, mig: { v: 1, m: [0, 2] },
    steps: [{ t: 'fn', _si: 'n0', map: 'W_R07_05', text: '追上逃走的長壁姬', run: (q, done) => G.QSTAGE.runTo('Q_run_ware', q, () => { done(); G.SC.trans = { t: 0, to: 'W_R07_06B', at: null }; }) }, { t: 'goto', _si: 0, map: 'W_R07_07', text: '前往月下渡口', lines: G.LN('c7_m4.1') }] });
  Q.bossMod.W_R07_07 = () => C('c7_paper') === 'burn' ? { hp: 0.85, msg: '紙閣燒了，長壁姬的紙兵少了一半' } : null;
  Q.add({ id: 'c7_s_tanabata', ch: 7, title: '七夕的短籤', desc: '城裡在辦七夕祭。', reward: { gold: 200, exp: 200 },
    giver: { map: 'hub_city', at: 'center', dx: 120, dy: -50, u: 'n_hanasumi', name: '花澄', pid: 'hanasumi', need: () => D('c7_m1'), lines: G.LN('c7_s_tanabata.1') },
    steps: [{ t: 'gather', map: 'hub_city', text: '掛短籤', spots: [
      { at: 'center', dx: -100, dy: -40, label: '短籤', lines: () => G.LN('c7_s_tanabata.2') },
      { at: 'center', dx: 40, dy: 60, label: '短籤', lines: () => [C('c4_well') === 'seal' ? say('soma', '（「希望能在城裡找到工作。」——平八）') : say('soma', '（「希望礦場平安。」——平八）')] },
      { at: 'gate', dx: -80, label: '短籤', lines: () => G.LN('c7_s_tanabata.3') }] },
      { t: 'talk', map: 'hub_city', at: 'center', dx: 120, dy: -50, u: 'n_hanasumi', name: '花澄', pid: 'hanasumi', text: '回報花澄', lines: G.LN('c7_s_tanabata.4'),
        /* r3.847.0：蒼真的願望自己選（第 12 章月下鳥居小雪會問） */
        play: (q, nx) => { const st = q.steps[1], L = typeof st.lines === 'function' ? st.lines() : st.lines, i = Math.max(1, L.findIndex(l => /一直是小雪/.test(l.text || ''))), w = v => act(() => setF('c7wish', v)), tail = L.slice(i + 1);
          G.DLG.start(L.slice(0, i).concat([{ choice: [{ label: '寫下小雪的名字', then: [w('name'), L[i]].concat(tail) }, { label: '寫大家一起吃飯', then: [w('meal'), ...G.LN('c7_s_tanabata.5')].concat(tail) },
            { label: '什麼都不寫', then: [w('blank'), ...G.LN('c7_s_tanabata.6'), ...蒼('嗯。'), ...雪('……那我也不問。你想說的時候，再告訴我。')] }] }]), nx); } }] });
  function dayOut(q, done) { SCENE(q, done, S => { const st = q.steps.find(k => k._si === 0), H = G.H, O = i => { const l = st.opts[i].lines; return typeof l === 'function' ? l() : l; }, x = S.who('n_xue', '小雪', H.x + (H.x > 800 ? -50 : 50), H.y + 6, { pid: 'xue', face: 1 }); let n = 0;
      const stall = S.prop(OBJ('fest_dango_stall'), 600, 606), LINE = [['n_p_sayuri', 672], ['n_t_human_carrier', 722], ['n_jinpei', 772], ['n_t_human_townswoman', 822]].map(([u, px], i) => S.pet(u, px, 626 + (i % 2) * 5, 1, { act: 'dialogue', spdK: 0, face: -1, ph: i * 400 }));
      const cr = S.pet('b_seimei', 1330, 800, 0.62, { act: 'fx_crane_flight', spdK: 0, noSh: 1, face: 1 }), kid = S.pet('n_renta', 1438, 822, 0.92, { face: -1 }); S.here('小孩'); let fl = 1; S.every(() => { if (fl) { cr.x = 1330 + Math.sin(S.t * 0.012) * 30; cr.z = Math.sin(S.t * 0.08) * 2; if (S.t % 50 === 0) S.fx('x2_core', 'fx_dust', { x: cr.x, y: cr.y, size: HHY(800) * 0.6, by: 'w', tpf: 4, a: 0.4, tint: '200,225,245' }); } });
      const ok = S.who('n_okon', '染布的阿紺', 330, 606, { pid: 'okon', face: -1 }); S.prop(OBJ('blue_cloth_rack'), 236, 590);
      const PL = {}, show = () => { for (const k in PL) S.pt(k, ...PL[k], { obj: null, free: 1 }); }, go = (id, f) => () => { for (const k in PL) S.rm(k); delete PL[id]; S.follow(x, false); f(); }, back = () => { S.follow(x, true); if (++n >= 3) return S.later(20, eve); show(); },   /* 逛完一處才開下一處：她還在走的時候點別處，這一處會演到一半斷掉 */
        at = (px, py, f) => { const a = Math.sign(px - H.x) || 1; S.walk(x, px, py, () => { S.face(x, a); f(); }, 2.4); };
      const food = go('a', () => { at(650, 640, () => S.say([...G.LN('54_story_b.1'), ...蒼('小雪。要排隊。'), ...雪('咦？……啊！對不起！我以前都是別人拿來給我的。')], () => S.walk(x, 876, 640, () => { S.face(x, -1); const p = G.SC.snap(916, 650, 'walk', 120) || [916, 650]; H.x = p[0]; H.y = p[1]; H.face = -1;
        S.say([...G.LN('54_story_b.2'), ...雪('排隊好好玩喔。'), ...蒼('……第一次聽人這樣說。')], () => { LINE.forEach((o, i) => S.later(i * 34, () => S.off2(o, i % 2 ? 1 : -1))); S.later(150, () => S.walk(x, 660, 640, () => S.say(O(0), back), 1.6)); }); }, 2.2))); });
      const river = go('b', () => { at(1470, 806, () => { S.face(x, -1); S.ask(G.LN('54_story_b.3'), [['幫他撈回來', [], 'get'], ['讓它流走', [...雪('讓它去吧。它說不定想看海。'), ...G.LN('54_story_b.4'), ...雪('不會。可是它會記得，是你摺的。')], 'go']], v => { fl = 0;
        if (v === 'get') { S.fx('b_kappa', 'kappataisho_water_splash', { x: 1390, y: 812, size: HHY(810) * 1.2, by: 'w', anc: 'b', tpf: 3 }); S.go(cr, 1424, 818, () => S.say(G.LN('54_story_b.5'), () => { S.drop(cr); S.do(x, 'sit'); S.later(60, () => S.say(O(1), back)); }), 1.6); }
        else { S.go(cr, 1240, 930, () => S.drop(cr), 1.1); S.later(80, () => S.say(O(1), back)); } }); }); });
      const cloth = go('c', () => { at(372, 624, () => S.say([...G.LN('54_story_b.6'), ...雪('新——！'), ...蒼('……我們不是。'), ...G.LN('54_story_b.7'), ...O(2)], back)); });
      const eve = () => { S.sky({ night: 1 }); S.follow(x, false); S.say([...雪('天要黑了。……今天，沒有人叫我巫女大人。'), ...雪('蒼真。下次，我們先去哪裡？'), { choice: [{ label: '再去吃糰子', then: [act(() => Q.setChoice('c7_date', 'food')), ...雪('那這次我來排隊。我會排了。')] }, { label: '去搭那條渡船', then: [act(() => Q.setChoice('c7_date', 'river')), ...雪('嗯。搭到最後一站，看看它停在哪裡。')] }, { label: '去挑你的', then: [act(() => Q.setChoice('c7_date', 'cloth')), ...雪('換我幫你挑！……你別又說都可以。')] }] }], () => S.end()); };
      S.say(st.lines, () => { S.follow(x, true); PL.a = [640, 636, '茶食攤', food]; PL.b = [1438, 838, '河邊', river]; PL.c = [330, 622, '布街', cloth]; show(); }); }, { quiet: false }); }
  Q.add({ id: 'c7_s_xue', ch: 7, title: '小雪的城中一日', desc: '這次不查案，小雪想陪蒼真慢慢逛城。', reward: { exp: 220 },
    giver: { map: 'hub_shrine', at: 'xue_stand', u: null, name: '小雪', pid: 'xue', need: () => D('c7_m1'), lines: [...雪('蒼真……我、我想去城裡看看。', '這次不追人，也不查古約。我想陪你慢慢逛一回。')] },
    /* r3.847.0：三個地方都逛，順序自己選；最後那句「下次先去哪裡」＝原本的選擇（好處照舊），結局會提到 */
    steps: [{ t: 'fn', _si: 0, map: 'hub_city', key: 'c7_date', text: '陪小雪逛城', run: (q, done) => dayOut(q, done), lines: [...雪('好多人……好熱鬧。'), ...雪('蒼真，你最喜歡城裡的哪裡？')],
      opts: [{ label: '茶食攤吃糰子', v: 'food', lines: [...雪('（小雪吃了三串糰子，嘴角沾著醬。）……好吃。', '下次，我也想做給你吃。')] },
        { label: '河邊看渡船', v: 'river', lines: [...雪('河會一直流到海裡……', '如果我是水就好了。流到哪裡，都是自己。')] },
        { label: '布街挑髮飾', v: 'cloth', lines: [...雪('（小雪拿起一支白色的花簪，又放下。）', '……我戴不適合吧。'), ...蒼('適合。'), ...雪('……那、那我收下了。')] }] }],
    done() { const g = G.SAVE.data; g.xueLove = (g.xueLove || 0) + 1; } });
  Q.add({ id: 'c7_s_benkei', ch: 7, title: '五條大橋的弁慶', desc: '有個巨漢在橋上搶刀。', reward: { gold: 260, exp: 260, item: [8, 3] },
    giver: { map: 'W_R07_01', at: 'east_arrival', dx: -160, u: 'n_t_human_guard', name: '巡檢孫六', pid: 'magoroku', need: () => D('c7_m2'), lines: G.LN('c7_s_benkei.1') },
    steps: [{ t: 'kill', map: 'Q_gojo_bridge_duel', at: 'center', n: 1, foes: ['sohei'], elite: '武藏坊弁慶', eliteSub: '「第一千把刀，就是你的！」', text: '在橋上擊退弁慶' },
      { t: 'cut', map: 'Q_gojo_bridge_duel', lines: G.LN('c7_s_benkei.2') }],
    done() { F().ushiwaka = 1; } });
  Q.add({ id: 'c7_s_workers', ch: 7, title: '雷原工人的新工作', desc: '從雷原下山的工人們，在城裡找不到工作。', reward: { gold: 220, exp: 200 },
    giver: { map: 'hub_city', at: 'east_arrival', dx: -160, u: 'n_p_heihachi', name: '平八', pid: 'heihachi', need: () => C('c4_well') === 'seal' && D('c7_m1'), lines: G.LN('c7_s_workers.1') },
    /* r3.847.0：聽三個人各會什麼，介紹到三家店；介紹錯會被退回來 */
    steps: [{ t: 'fn', _si: 0, map: 'hub_city', text: '替三個工人找到合適的店', run: (q, done) => SCENE(q, done, S => { const WK = { h: ['平八', 'n_p_heihachi', 1470, 640, '我會聽。石頭要裂之前，會有聲音。我帶的那班，沒有人被壓過。'], s: ['阿坂', 'n_t_human_carrier', 1520, 616, '我記性好。一天出幾車礦、誰推的、幾時推的，我都記得。……字不會寫。'], l: ['小六', 'n_koroku', 1562, 646, '我會爬！還會打結！礦坑的繩子都是我綁的，沒掉過人！'] }, h = {}; let hear = 0, left = ['h', 's', 'l'];
        for (const k in WK) h[k] = S.who(WK[k][1], WK[k][0], WK[k][2], WK[k][3], Object.assign({ face: -1 }, k === 'h' ? { pid: 'heihachi' } : {}));
        S.prop(OBJ('anvil_set'), 1066, 606); const SH = [
          { id: 'x', n: '岩藏', p: 'iwakura', u: 'n_p_iwakura', x: 1010, y: 634, w: 'h', ok: G.LN('x.1'), bad: G.LN('x.2') },
          { id: 'y', n: '管帳的', u: 'n_t_human_clerk', x: 1390, y: 640, w: 's', ok: G.LN('y.1'), bad: G.LN('y.2') },
          { id: 'z', n: '染布的阿紺', p: 'okon', u: 'n_okon', x: 330, y: 612, w: 'l', ok: G.LN('z.1'), bad: G.LN('z.2') }];
        S.prop(OBJ('blue_cloth_rack'), 236, 590);
        const shop = () => { for (const k in h) S.follow(h[k], true); SH.forEach(o => { S.who(o.u, o.n, o.x, o.y, Object.assign({ face: 1 }, o.p ? { pid: o.p } : {})); S.pt(o.id, o.x + 40, o.y + 12, o.n, () => { if (o.done) return; S.ask([say(o.p || o.n, { x: '缺人！缺到快死了！你帶誰來？', y: '倉庫亂成一團。你要介紹誰？', z: '布又纏住了……你旁邊那幾個，哪個手腳快？' }[o.id])], left.map(k => [WK[k][0], [], k]).concat([['再想想', [], '']]), v => { if (!v) return; if (v !== o.w) return S.say(o.bad); o.done = 1; S.rm(o.id); left = left.filter(k => k !== v); S.follow(h[v], false);
                S.walk(h[v], o.x + 34, o.y + 4, () => S.say(o.ok, () => { if (!left.length) S.end(); }), 1.8); }); }, { obj: null, free: 1, kind: 'talk' }); }); };
        for (const k in WK) S.pt('t' + k, WK[k][2] + 6, WK[k][3] + 14, WK[k][0], () => { S.rm('t' + k); S.say([say(k === 'h' ? 'heihachi' : WK[k][0], WK[k][4])], () => { if (++hear >= 3) shop(); }); }, { obj: null, free: 1, kind: 'talk' }); }, { quiet: false }) },
      { t: 'talk', map: 'hub_city', at: 'east_arrival', dx: -160, u: 'n_p_heihachi', name: '平八', pid: 'heihachi', text: '告訴平八好消息', lines: G.LN('c7_s_workers.2') }] });
  /* 做完以後：三個人真的在店裡；紙倉救完人，第 8 章起老伯回家了 */
  const cityOk = () => !(G.HUBV && G.HUBV.bridgeBad && G.HUBV.bridgeBad());
  DECO({ map: 'hub_city', when: () => D('c7_s_workers') && cityOk(), props: [[OBJ('blue_cloth_rack'), 236, 590]], who: [['n_p_heihachi', '平八', 1030, 636, ['岩藏師傅罵人，比雷還大聲。……可是他有留飯給我。'], { pid: 'heihachi', face: -1 }], ['n_t_human_carrier', '阿坂', 1400, 646, ['我會寫「米」了！今天學「坂」。'], { face: -1 }], ['n_koroku', '小六', 262, 592, ['上面風景好好喔！從這裡看得到雷原！'], { face: 1 }]] });
  DECO({ map: 'hub_city', when: () => !!F().c7save && !!F().ch8 && cityOk(), who: [['n_p_otoku', '提燈的老婆婆', 700, 662, ['他走回來的。一隻腳光著，走了兩天。', '木屐只剩一隻，還回來做什麼。'], { face: -1 }], ['n_old_man', '光腳的老伯', 652, 660, ['我去找人來救嘛！找到的時候，人家說早就救完了。', '……她的燈，我從河對面就看到了。'], { face: 1 }]] });
  /* 雨夜：找紙人、打假景綱這兩步，整座城是下雨的晚上 */
  { const wet = () => { const v = (G.SAVE.data.qs || {}).c7_m1; return !!(v && !v.done && (v.s === 1 || v.s === 2) && G.SC.id === 'hub_city'); }; let on = false; (function hk() { if (!G.STORY || !G.STORY.step || !G.MAPFX || !G.MAPFX.sky) return G.WAIT(hk, 80); const s0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { s0(); if (G.t % 20) return; const w = wet(); if (w === on) return; on = w; G.MAPFX.sky(w ? { night: 1, rain: 1 } : null); }; })(); }
  Q.add({ id: 'c7_after', ch: 7, main: true, postBoss: true, silent: true, title: '後日談・紙與海', need: () => F().boss_W_R07_07, reward: { exp: 240 },
    steps: [{ t: 'cut', map: 'hub_city', lines: () => [...G.LN('c7_after.1'), C('c7_paper') === 'seal' ? say('fumiya', '紙閣的古籍裡，我找到一段記載：「器者，非一人之名，乃代代相承之職。」……所以舊冊上沒有名字。不是沒寫，是被忘了。') : say('fumiya', '……紙閣燒了。不過我記得一句：「器者，代代相承。」'),
      ...G.LN('c7_after.2'), ...雪('蒼真，你看，月亮。……七夕的時候，牛郎和織女也只能見一次面呢。')] }] });
  Q.add({ id: 'c7_b_pages', ch: 7, boss: true, postBoss: true, title: '失落的書頁', desc: '被淨化的長壁姬，想把散落的書頁找回來。', reward: { gold: 280, exp: 300, mat: { cloth: 4 } },
    giver: { map: 'W_R07_05', at: 'center', u: null, name: '長壁姬', pid: 'osakabe', need: () => F().boss_W_R07_07 && C('c7_paper') === 'seal', lines: G.LN('c7_b_pages.1') },
    steps: [{ t: 'gather', map: 'W_R07_01', text: '找回書頁', spots: [{ at: 'west_arrival', dx: 140, label: '書頁' }, { at: 'center', label: '書頁' }] },
      { t: 'look', map: 'W_R03_03', at: 'center', dx: -60, label: '稻草人懷裡的書頁', text: '在狐路的稻架農家找最後一頁', lines: G.LN('c7_b_pages.2') },
      { t: 'talk', map: 'W_R07_05', at: 'center', name: '長壁姬', pid: 'osakabe', text: '把書頁還給長壁姬', lines: G.LN('c7_b_pages.3') }] });

  /* ======================= 第八章　宴盟山路 ======================= */
  /* r3.843.0：主線改成自己動手（關卡→折廊→放行一次→護送時多一個決定→會場→分兩隊撤人）。台詞在 a/text/ch08.json 與這裡
   * 記錄 qc：c8_look 看哪一邊、c8_pass 放行方式（cart 先車後人／guide 一起走）、c8_tail 送酒的人（guard 守著／seen 看見／lost 跟丟）、c8_team 帶哪一隊（guest／wound）、c8_hand 小雪的手（take／stand）；flags.c8hard 硬開過門 */
  const SETC = (k, v) => { const d = G.SAVE.data; (d.qc = d.qc || {})[k] = v; G.SAVE.markDirty(); };
  const pass8 = () => F().c8hard ? 'hard' : C('c8_pass') === 'guide' ? 'guide' : 'cart', peace8 = () => C('c8_feast') === 'peace', truth5 = () => C('c5_truth') === 'truth', OU = 'n_oni_uncle', OV = 'n_t_oni_veteran', GD = 'n_t_human_guard';
  /* 關卡：鬼族買鹽的人排在外面，木頭車把出口堵住 */
  const gate8 = (q, done) => SCENE(q, done, S => { S.prop(OBJ('pass_barrier'), 1160, 690); S.prop(OBJ('log_cart'), 1400, 670); S.who(GD, '守衛', 1085, 660, { face: -1 }); S.who(GD, '', 1240, 760, { face: -1 }); S.who(OU, '買鹽的鬼', 975, 690, { face: 1 }); S.who(OV, '', 890, 740, { face: 1 }); S.who('n_oni_child', '', 930, 775, { face: 1 }); S.who('n_makinosuke', '太助', 1480, 720, { face: -1 }); let st = 0;
    S.every(() => { if (st || G.H.x < 760) return; st = 1; S.cam(1080, 640); S.ask(G.LN('54_story_b.8'),
      [['留下來，看守衛怎麼放人', G.LN('54_story_b.9'), 'guard'], ['跟著買鹽的鬼走', G.LN('54_story_b.10'), 'salt']], v => { SETC('c8_look', v); S.cam(); S.end(); }); }); });
  /* 折廊：看清楚木車為什麼卡住 */
  const cart8 = (q, done) => SCENE(q, done, S => { const salt = C('c8_look') === 'salt'; S.prop(OBJ('cedar_root_tag'), 1210, 610); S.prop(OBJ('red_cord'), 1165, 616); const c = S.prop(OBJ('log_cart'), 1010, 660, { rot: 0.07 }); S.who(OV, '阿岩', 1108, 668, { face: -1 }); S.who('n_makinosuke', '太助', 890, 690, { face: 1 }); if (salt) S.who(OU, '買鹽的鬼', 700, 720, { face: 1 });
    S.every(() => { c.rot = 0.07 + Math.sin(S.t * 0.09) * 0.012; });
    const end = () => S.say(蒼('木頭太長，轉不過這個彎。得先往後倒。'), () => S.end());
    if (salt) S.pt('k', 800, 770, '輪子的痕跡', () => S.say(G.LN('54_story_b.11'), end), { obj: 'img:obj_wheel_tracks', free: 1 });
    else S.pt('k', 985, 690, '木車', () => S.say(G.LN('54_story_b.12'), end), { obj: null, free: 1 }); });
  /* 山路宿場：真的放行一次。三個辦法，直接開門會卡死，得再想 */
  const pass8run = (q, done) => SCENE(q, done, S => { const BX = 860, BY = 690; let bar = S.prop(OBJ('pass_barrier'), BX, BY), cart = S.prop(OBJ('log_cart'), 1120, 760), hard = 0, f = null; const gate = o => { S.drop(bar); bar = S.prop(OBJ(o ? 'pass_barrier_open' : 'pass_barrier'), BX, BY); G.AU && G.AU.sfx && G.AU.sfx('hit'); };
    S.prop(OBJ('cedar_root_tag'), 1010, 615); S.prop(OBJ('red_cord'), 965, 621); S.prop(OBJ('salt_cart'), 1490, 640); S.who('n_vendor_human', '鹽商', 1400, 660, { face: -1 });
    const G1 = S.who(GD, '守衛', 945, 660, { face: -1 }), KG = S.who('n_kagetsuna', '景綱', 1010, 830, { pid: 'kagetsuna', face: -1 }), IW = S.who(OV, '阿岩', 1200, 690, { face: -1 }), TS = S.who('n_makinosuke', '太助', 1235, 790, { face: -1 }), EN = S.who(OV, '鬼族使者', 520, 640, { pid: 'oni_envoy', face: 1 });
    const O0 = [[690, 690], [610, 735], [560, 690]], ON = [S.who(OU, '買鹽的鬼', ...O0[0], { face: 1 }), S.who(OV, '', ...O0[1], { face: 1 }), S.who('n_oni_child', '', ...O0[2], { face: 1 })];
    const ask = () => { S.cam(880, 660); S.ask(hard ? [...雪('先讓一邊過，還是一起走？')] : [...雪('等鹽的人跟木車，兩邊都要過。蒼真，怎麼辦？')], [['先讓木車過，再換買鹽的人', [], 'cart'], ['請鬼族使者帶路，大家一起走', [], 'guide']].concat(hard ? [] : [['叫守衛直接開門', [], 'open']]), v => { if (v !== 'open') S.cam(); (v === 'cart' ? byCart : v === 'guide' ? byGuide : byOpen)(); }); };
    /* 做完：鹽真的賣出去、木車過去、神木沒事 */
    const fin = v => { SETC('c8_pass', v); const L = G.LN('54_story_b.13'); S.cam(1330, 640);
      S.say(hard ? G.LN('54_story_b.14').concat(L) : L, () => { S.cam(); S.say(Q.sl(q, 2), () => S.end()); }); };
    /* 一、把木車倒回去三次、轉過彎，再換買鹽的人 */
    const byCart = () => { let n = 0, to = cart.x; const m = S.pt('c', cart.x - 90, 776, '推木車', () => { if (cart.x < to - 1) return; n++; to = cart.x + 62; G.SC.shake = 2; if (n >= 3) { S.rm('c'); S.later(50, go); } }, { obj: null, free: 1 });
      f = S.every(() => { if (cart.x < to) { cart.x = Math.min(to, cart.x + 1.6); cart.jit = Math.sin(S.t) * 0.8; m.x = cart.x - 90; } });
      const go = () => { S.off(f); gate(1); S.walk(TS, 330, 800, null, 1.75); f = S.every(() => { cart.x -= 1.6; cart.y += cart.y < 790 ? 0.15 : 0; if (cart.x > 300) return; S.off(f); gate(0); S.say([...G.LN('54_story_b.15'), ...蒼('景綱，剛才說好的，車過了就換他們。'), ...G.LN('54_story_b.16')], () => { gate(1); ON.forEach((h, i) => S.walk(h, 1310 - i * 60, 690 + i * 26, i ? null : () => fin('cart'), 2)); }); }); }; };
    /* 二、使者帶路：主角跟在旁邊才會往前；走到一半兩邊起口角 */
    const byGuide = () => { gate(1); let st = 0; const P = [EN, ...ON, G1, IW], X1 = [1300, 1230, 1170, 1110, 420, 470], Y1 = [650, 700, 740, 705, 640, 700]; const mv = n => { for (let i = 0; i < P.length; i++) { const a = P[i].n; if (!a) continue; const dx = X1[i] - a.x, dy = Y1[i] - a.y, d = Math.hypot(dx, dy); if (d < 3) { a.st = 'idle'; continue; } a.x += dx / d * n; a.y += dy / d * n; a.st = 'walk'; a.tx = X1[i]; a.ty = Y1[i]; a.spd = 0; a.face = Math.sign(dx) || 1; } if (cart.x > 300) cart.x -= n * 1.05; if (TS.n) { TS.n.x = cart.x + 115; TS.n.st = 'walk'; TS.n.tx = TS.n.x - 50; TS.n.ty = TS.n.y; TS.n.spd = 0; TS.n.face = -1; } };
      const rest = () => { for (const h of P.concat([TS])) if (h.n) h.n.st = 'idle'; };
      f = S.every(() => { const e = EN.n; if (!e || st === 1) return; if (!S.near(e.x, e.y, 3.2)) { rest(); if (S.t % 240 === 0) S.bub(EN, '……跟上來。', 120); return; } mv(1.5);
        if (!st && e.x > 830) { st = 1; rest(); return S.say(G.LN('54_story_b.17'), () => S.ask(雪('蒼真，先讓哪一邊放下？'), [['請守衛放低槍', G.LN('54_story_b.18'), 1], ['請阿岩把斧頭背好', G.LN('54_story_b.19'), 1]], () => { st = 2; })); }
        if (st === 2 && e.x > 1285) { S.off(f); rest(); S.say(G.LN('54_story_b.20'), () => fin('guide')); } }); };
    /* 三、直接開門：兩邊同時往前擠，卡死 */
    const byOpen = () => { gate(1); let t = 0; const x0 = cart.x; ON.forEach((h, i) => S.walk(h, 800 + i * 16, 700 + i * 34, null, 2.6)); S.walk(IW, 905, 700, null, 2.6); f = S.every(() => { t++; if (cart.x > 960) cart.x -= 2.6; else cart.jit = Math.sin(t * 0.9) * 2.4; if (t < 100) return; S.off(f); cart.jit = 0; G.SC.shake = 5;
      S.say([...G.LN('54_story_b.21'), ...雪('蒼真，這樣誰都過不去。')], () => { hard = 1; F().c8hard = 1; G.SAVE.markDirty(); ON.forEach((h, i) => S.walk(h, ...O0[i], () => S.face(h, 1), 2.2)); S.walk(IW, 1200, 690, () => S.face(IW, -1), 2.2); let k = 0; f = S.every(() => { cart.x = Math.min(x0, cart.x + 2.2); if (++k < 100) return; S.off(f); gate(0); ask(); }); }); }); };
    S.later(20, ask); });
  /* 護送第二波：有一個人往送酒的方向跑 */
  const CARRY = 'a/p/objs/obj_sake_jar.webp';
  const chase8 = () => { const Z = G.QSTAGE; if (!Z) return; const c = Z.C; if (c) c.list.slice(0, 3).forEach(e => { e.noDrop = 1; e.hp = 0; e.st = 'dead'; e.t = 99; });   /* 護衛擋下一半 */
    Z.scene({ q: null, quiet: false }, S => { const X1 = 230, y = 640, T = [[190, 625], [130, 660], [90, 630]]; T.forEach(([x, yy], i) => { S.who('n_t_human_carrier', '', x, yy, { face: 1 }); S.prop(CARRY, x + 4, yy - 34, { wk: 0.4 }); });
      const h = S.who('n_p_heihachi', '', Math.max(700, G.H.x - 210), y, { face: -1 }); S.walk(h, X1, y, () => { const ok = Math.abs(G.H.x - X1) < 330; SETC('c8_tail', ok ? 'seen' : 'lost');
        if (ok) { S.cam(210, 600); S.prop(CARRY, X1 + 4, y - 36, { wk: 0.4 }); S.say([...G.LN('54_story_b.22'), ...蒼('他混進送酒的人裡了。')], () => { S.cam(); S.end(); }); } else S.say(蒼('……跑遠了。先回去，別把景綱丟下。'), () => S.end()); }, 2.5); }); };
  Q.add({ id: 'c8_m1', ch: 8, main: true, title: '宴前的條件', desc: '收集人類與鬼族雙方的和談條件。', reward: { exp: 340, gold: 240 }, mig: { v: 1, m: [0, 3, 4] }, need: () => F().ch8,
    steps: [{ t: 'talk', _si: 0, map: 'W_R08_01', at: 'center', dx: -260, u: 'n_kagetsuna', name: '景綱', pid: 'kagetsuna', text: '在楓谷村聽景綱的條件', lines: G.LN('c8_m1.1') },
      { t: 'fn', _si: 'n0', map: 'W_R08_01', text: '去看前面的關卡', run: gate8 },
      { t: 'fn', _si: 'n1', map: 'W_R08_02', text: '到林中伙房，看木車為什麼卡住', run: cart8 },
      { t: 'talk', _si: 1, map: 'W_R08_03', at: 'center', u: OV, name: '鬼族使者', pid: 'oni_envoy', text: '在紅葉茶屋聽鬼族的條件', lines: G.LN('c8_m1.2') },
      { t: 'fn', _si: 2, map: 'W_R08_04', text: '在山路宿場放行一次：鹽賣出去、木車過去、神木沒事', lines: G.LN('c8_m1.3'), run: pass8run }] });
  Q.add({ id: 'c8_m2', ch: 8, main: true, after: 'c8_m1', title: '暗中的刺客', desc: '有人在宴前埋伏。', reward: { exp: 340, gold: 220 },
    /* r3.796.0：景綱帶著兩名護衛走過驛站；刺客先從兩側埋伏、再從前方截殺（第二次帶「道摩的刺客」）（356 convoy） */
    steps: [{ t: 'fn', map: 'Q_post_nikko', at: 'center', text: '護送景綱經杉林驛站，擊退刺客', run: (q, done) => { if (!G.QSTAGE) return done();
        G.QSTAGE.convoy({ map: 'Q_post_nikko', path: ['west_arrival', 'center', 'east_arrival'], speed: 0.75, title: '護送景綱', sub: '宴前有人埋伏', barLabel: '景綱安危', failTitle: '景綱被刺客纏住了', hitOrb: ['x2_core', 'fx_hit_blunt'],
          members: [{ u: 'n_t_human_guard', name: '護衛', off: -0.6, dy: -12 }, { u: 'n_kagetsuna', name: '景綱', pid: 'kagetsuna', off: 0, dy: 8, lead: 1 }, { u: 'n_t_human_guard', name: '護衛', off: 0.7, dy: 14 }],
          ambush: [{ at: 0.3, foes: ['nobushi', 'bandit_archer'], n: 4, title: '埋伏！', sub: '樹後有人' }, { at: 0.68, foes: ['nobushi', 'bandit_archer'], n: 4, side: 'front', elite: 1, title: '道摩的刺客', sub: '衝著景綱來的',
            dlg: [...G.LN('c8_m2.1'), ...雪('蒼真，那個人不是衝著景綱大人來的！'), { choice: [{ label: '守著景綱', then: [...G.LN('c8_m2.2'), act(() => SETC('c8_tail', 'guard'))] }, { label: '交給護衛，我去追', then: [...G.LN('c8_m2.3'), act(() => { SETC('c8_tail', 'lost'); G.STORY.later(4, chase8); })] }] }] }],
          lines: { start: '走吧。宴前的路，我想親自走一遍。', wait: '別離太遠。刺客等的就是落單的人。', low: '……刀擦過去了。我沒事，繼續。', end: '……到驛站了。這些刺客身上，應該帶著什麼。' } }, done); } },
      { t: 'look', map: 'Q_post_nikko', at: 'center', dx: 100, label: '刺客的密信', text: '讀刺客的密信', lines: [...G.LN('c8_m2.4'), ...丸('酒裡的毒……我聞得出來。')] }] });
  Q.add({ id: 'c8_m3', ch: 8, main: true, after: 'c8_m2', title: '赴宴', desc: '宴盟山上的和談。', reward: { exp: 360, gold: 260 },
    steps: [{ t: 'choice', _si: 0, map: 'T_akebi', at: 'center', u: 'n_t_oni_veteran', name: '鬼鍛冶權六', pid: 'gonroku', key: 'c8_feast', text: '要赴宴和談，還是突襲鬼宴？', lines: () => [...G.LN('c8_m3.1'),
      C('c5_truth') === 'truth' ? say('ibaraki', '（茨木從樹上躍下。）蒼真，權太的事，鬼族記得。這一次，我替你擋刀。') : say('ibaraki', '（茨木從樹上看著你。）……人類。你這次，又要找誰替罪？'), ...雪('蒼真……')],
      opts: [{ label: '赴宴和談，走正門進去', v: 'peace', lines: [...蒼('走正門。信帶著，刀要我交出去也可以。'), ...G.LN('c8_m3.2')] },
        { label: '突襲鬼宴，搶下送酒的路', v: 'raid', lines: [...G.LN('c8_m3.3'), ...蒼('先把酒攔下來。後面的事，我自己去說。')] }] },
      { t: 'fn', _si: 1, skip: () => C('c8_feast') !== 'peace', map: 'W_R08_05', text: '在鬼宴會場找出被換掉的杯子', lines: G.LN('c8_m3.4'), run: (q, done) => SCENE(q, done, S => {
        const D1 = S.who(OV, '守門的鬼', 330, 660, { face: -1 }), D2 = S.who(OV, '', 330, 780, { face: -1 }), SH = S.star('酒吞童子', 960, 640, { face: -1 }), IB = S.star('茨木童子', 1050, 652, { face: -1 }); S.prop(OBJ('banquet_guest_table'), 960, 676); [[560, 640], [760, 620], [820, 760]].forEach(([x, y], i) => { S.who(i % 2 ? OU : OV, '', x, y, { face: i ? 1 : -1 }); S.prop(OBJ('banquet_guest_table'), x + 10, y + 30); });
        const WT = S.who('n_p_heihachi', '侍者', 1230, 660, { face: -1 }); const p = pass8();
        const spill = () => S.ask(G.LN('c8_m3.5'), [['當著大家的面打翻杯子', [...蒼('杯子放下！那酒有毒！'), ...G.LN('c8_m3.6')], 1], ['先叫茨木抓住送杯子的人', [...蒼('茨木，抓住那個送杯子的！'), ...G.LN('c8_m3.7')], 2]], v => { const w = WT.n, x = w ? w.x : 1230, y = w ? w.y : 660; S.fx('x2_core', 'fx_smoke', { x: 960, y: 650, size: 70, by: 'w', tpf: 4, a: 0.9, tint: '40,20,50' }); G.SC.shake = 3;
          S.smoke(x, y, 1.3); S.gone(WT); S.prop(OBJ('paper_doll_ash'), x, y); S.cam((x + 960) / 2, 620); S.later(40, () => S.say(G.LN('c8_m3.8'), () => { S.cam(); S.say(Q.sl(q, 1), () => S.end()); })); });
        const found = () => { S.rm('a'); S.rm('b'); S.rm('c'); S.later(10, spill); };
        const look = () => { S.pt('a', 600, 700, '大家用的酒壺', Lx(雪('這一壺大家都喝過了，沒事。'), ifp('shiro', '……不是這個。')), { obj: 'img:obj_banquet_sake_set', free: 1 });
          S.pt('b', 905, 700, '酒吞旁邊的杯子', () => S.say(Lx(雪('兩排杯子，只有這一只的花紋不一樣。'), ifp('shiro', '……這個。別碰。')), found), { obj: 'img:obj_banquet_cup_table', free: 1 });
          S.pt('c', 1230, 676, '收杯子的侍者', () => { if (C('c8_tail') === 'seen') return S.say(蒼('……是他。剛才混進送酒隊伍的那個。'), found); S.say(G.LN('c8_m3.9'), () => S.rm('c')); }, { obj: null, kind: 'talk', free: 1, lh: 1.1 }); };
        let st = 0; S.every(() => { if (st || G.H.x < 210) return; st = 1; const inn = () => { S.walk(D1, 330, 600, null, 1.6); S.walk(D2, 330, 850, null, 1.6); look(); };
          S.say(p === 'guide' ? G.LN('c8_m3.10') : p === 'hard' ? G.LN('c8_m3.11') : G.LN('c8_m3.12'), inn); }); }) },
      { t: 'fn', _si: 2, skip: () => C('c8_feast') !== 'raid', map: 'W_R08_05', text: '在鬼宴會場截下那盤酒', lines: G.LN('c8_m3.13'), run: (q, done) => SCENE(q, done, S => {
        const SH = S.star('酒吞童子', 960, 640, { face: -1 }), IB = S.star('茨木童子', 860, 668, { face: -1 }), AR = S.who(GD, '巡檢', 640, 720, { face: 1 }); S.who(GD, '孫六', 520, 660, { pid: 'magoroku', face: 1 }); [[900, 760], [830, 620]].forEach(([x, y]) => S.who(OV, '', x, y, { face: -1 }));
        const CV = [S.who(OU, '', 1160, 625, { face: 1 }), S.who('n_oni_child', '', 1195, 640, { face: -1 }), S.who('n_t_human_townswoman', '', 1130, 645, { face: 1 })], tb = S.prop(OBJ('banquet_guest_table'), 1260, 680, { wk: 1.5 });
        const s3 = () => { const w = S.who('n_p_heihachi', '', 1560, 700, { face: -1 }), tr = S.prop(OBJ('banquet_sake_set'), 1552, 668, { wk: 0.34 }); let go = 1; const m = S.pt('w', 1560, 716, '端酒的人', () => { go = 0; S.rm('w'); S.stop(w); S.say([...G.LN('c8_m3.14'), ...蒼('這盤不准再往前。')], () => { const n = w.n, x = n ? n.x : 1400, y = n ? n.y : 700; S.smoke(x, y, 1.3); S.gone(w); S.drop(tr); S.prop(OBJ('paper_doll_ash'), x, y); S.fx('x2_core', 'fx_smoke', { x: x - 20, y, size: 70, by: 'w', tpf: 4, a: 0.9, tint: '40,20,50' }); G.SC.shake = 3;
            S.later(30, () => S.say(G.LN('c8_m3.15'), () => S.end())); }); }, { obj: null, kind: 'talk', free: 1, lh: 1.1 });
          S.every(() => { const n = w.n; if (!n || !go) return; if (n.x > 1080) { n.x -= 0.55; n.st = 'walk'; n.tx = n.x - 40; n.ty = n.y; n.spd = 0; n.face = -1; } else n.st = 'idle'; m.x = n.x; m.y = n.y + 16; tr.x = n.x - 12; tr.y = n.y - 28; if (S.t % 40 === 0) S.fx('x2_core', 'fx_smoke', { x: tr.x, y: tr.y - 14, size: 26, by: 'w', tpf: 4, a: 0.7, tint: '50,30,60' }); }); };
        const s2 = () => S.pt('t', 1260, 700, '擋在柱子旁的長桌', () => { S.rm('t'); let t = 0; const f = S.every(() => { tb.x += 1.6; tb.y -= 0.5; if (++t < 50) return; S.off(f); S.say(G.LN('c8_m3.16'), () => { CV.forEach((h, i) => S.walk(h, 1600, 720 + i * 20, () => S.gone(h), 2.6 - i * 0.2)); S.later(50, s3); }); }); }, { obj: null, free: 1 });
        S.say(Q.sl(q, 2), () => { S.cam(1010, 620); S.later(20, () => S.say([...G.LN('c8_m3.17'), ...雪('蒼真，他們不是要打。他們在護著後面的人！')], () => { S.cam(); S.pt('b', 640, 736, '舉著弓的巡檢', () => S.say([...蒼('把弓放下。那邊有孩子。'), ...G.LN('c8_m3.18'), ...蒼('你再射，他們才會衝過來。')], () => { S.rm('b'); S.face(AR, -1); s2(); }), { obj: null, kind: 'talk', free: 1, lh: 1.1 }); })); }); }) }] });
  Q.add({ id: 'c8_m4', ch: 8, main: true, after: 'c8_m3', title: '避難山谷', desc: '戰火波及山路，村民需要撤離。', reward: { exp: 180 }, mig: { v: 1, m: [1] },
    /* r3.843.0：月夜酒屋分兩隊撤人——自己帶一隊，另一隊由同伴帶著走，兩隊都到了酒吞才開打 */
    steps: [{ t: 'fn', _si: 'n0', map: 'W_R08_06', text: '分兩隊，把人帶到安全的地方', run: (q, done) => SCENE(q, done, S => { const ib = peace8() && truth5(), hd = pass8() === 'hard';
        const GS = [['n_t_human_townswoman', 420, 600], ['n_t_human_carrier', 370, 625], [OU, 460, 640], ['n_yuzukichi', 330, 650, 0.7], ['n_oni_child', 505, 620]].map(([u, x, y, k]) => S.who(u, '', x, y, k ? { r: k } : {})), WS = [S.who('n_stretcher_team', '', 640, 760), S.who('n_stretcher_team', '', 760, 800), S.who(OV, '鬼兵', 560, 745), S.who(OV, '', 860, 760)];
        let bar = S.prop(OBJ('pass_barrier'), 1080, 690), open = 0; const g1 = S.who(GD, '守衛', 1150, 660, { face: -1 }); S.who(GD, '', 1170, 770, { face: -1 }); const EX = 1520, lead = ib ? S.star('茨木童子', 700, 700, { face: 1 }) : null;
        const step = (h, x, y, sp) => { const n = h.n; if (!n) return 0; const dx = x - n.x, dy = y - n.y, d = Math.hypot(dx, dy); if (d < 5) { n.st = 'idle'; if (n._walk) n.clip = n._idle; return 1; } const v = Math.min(sp, d); if (!G.goStep(n, x, y, v)) { n.x += dx / d * v; n.y += dy / d * v; } n.st = 'walk'; n.tx = x; n.ty = y; n.spd = 0; if (Math.abs(dx) > 2) n.face = Math.sign(dx); if (n._walk) n.clip = n._walk; return 0; };
        const start = mine => { SETC('c8_team', mine); const A = mine === 'guest' ? GS : WS, B = mine === 'guest' ? WS : GS, oy = mine === 'guest' ? 800 : 585; let bx = B === WS ? 700 : 430, st = 0, hand = 0;
          S.every(() => { /* 我帶的隊：跟在主角後面；另一隊：由同伴帶著自己走，柵欄沒開就停在前面等 */
            S.aim(!open ? 1000 : hand < 2 ? 1260 : EX - 60, 700, '往前走'); const lim = open ? EX + 60 : 1000; A.forEach((h, i) => step(h, Math.min(lim, G.H.x - 64 - i * 46), Math.max(560, Math.min(830, G.H.y + (i % 2 ? 30 : -16))), 2.1));
            bx = Math.min(open ? EX + 40 : 940, bx + 1.25); B.forEach((h, i) => step(h, bx - i * 62, oy + (i % 2 ? 24 : -8), 1.6)); if (lead) step(lead, bx + 80, oy - 4, 1.7);
            if (!st && G.H.x > 930) { st = 1; atGate(() => { open = 1; }); }
            if (open && !hand && G.H.x > 1230) { hand = 1; xue(); }
            const home = X => X.every(h => !h.n || h.n.x > EX - 440); if (open && hand === 2 && st < 9 && G.H.x > 1380 && home(A) && home(B)) { st = 9; S.later(20, () => S.end()); } });
          const swap = k => { S.drop(bar); if (k) bar = S.prop(OBJ('pass_barrier_open'), 1080, 690); };
          const xue = () => { S.ask(G.LN('c8_m4.1'), [['接過孩子的手', G.LN('c8_m4.2'), 'take'], ['站到彎口，讓小雪先走', G.LN('c8_m4.3'), 'stand']], v => { SETC('c8_hand', v); hand = 2; }); };
          const atGate = ok => { if (peace8() && !hd) return S.say(G.LN('c8_m4.4'), () => { swap(1); ok(); });
            if (peace8()) return S.say([...G.LN('c8_m4.5'), ...蒼('這次我自己搬。')], () => { let n = 0; S.pt('g', 1060, 706, '柵欄', () => { S.cut(1080, 690, 0.4); if (++n < 3) return; S.rm('g'); S.smoke(1080, 690, 2); swap(1); ok(); }, { obj: null, free: 1 }); });
            S.ask(G.LN('c8_m4.6'), [['把刀放在地上', G.LN('c8_m4.7'), 1], ['我來抬', G.LN('c8_m4.8'), 2]], () => S.say(G.LN('c8_m4.9'), () => { swap(1); ok(); })); }; };
        S.ask([...G.LN('c8_m4.10'), ...雪('前面的彎很窄，兩邊一起走會堵住。')], [
          ['我帶客人先走', Lx(蒼('客人跟我。擔架等前面空了再走。'), ib ? G.LN('c8_m4.11') : 雪('擔架我陪著。……我慢慢走，他們會跟的。')), 'guest'],
          ['我護著擔架先走', [...蒼('擔架跟我。客人從旁邊的小路繞過去。'), ...雪('大家跟著我。看著腳下，一個牽一個。')], 'wound']], start); }) },
      { t: 'goto', _si: 0, map: 'W_R08_07', text: '前往避難山谷', lines: () => C('c8_feast') === 'peace' ? G.LN('c8_m4.12') : G.LN('c8_m4.13') }] });
  Q.bossMod.W_R08_07 = () => C('c8_feast') === 'peace' ? { hp: 0.85, msg: '酒吞在用意志抵抗道摩的符' } : C('c8_feast') === 'raid' ? { hp: 1.2, atk: 1.15, msg: '鬼族全軍激怒' } : null;
  Q.add({ id: 'c8_s_akebi', ch: 8, title: '曙火營地', desc: '撤離的村民需要新家。', reward: { gold: 260, exp: 260, mat: { wood: 4 } }, mig: { v: 1, m: [0, 1, 3] },
    giver: { map: 'T_akebi', at: 'west_arrival', dx: 160, u: 'n_mohei', name: '茂兵衛爺', pid: 'mohei', lines: G.LN('c8_s_akebi.1') },
    steps: [{ t: 'gather', _si: 0, map: 'W_R08_03', text: '收集木材與稻草', spots: [{ at: 'west_arrival', dx: 160, label: '木材' }, { at: 'center', label: '稻草' }, { at: 'east_arrival', dx: -160, label: '木材' }] },
      { t: 'talk', _si: 1, map: 'hub_city', at: 'center', dx: 300, u: 'n_p_iwakura', name: '岩藏', pid: 'iwakura', text: '到城裡請工匠幫忙', lines: () => [...G.LN('c8_s_akebi.2'), C('c4_well') === 'seal' && D('c7_s_workers') ? say('heihachi', '我們也去！挖礦的手，蓋房子也行！') : say('iwakura', '我叫幾個徒弟跟你上山。')] },
      /* r3.843.0：帶岩藏上山看一次，決定怎麼蓋；蓋好的樣子留在營地 */
      { t: 'fn', _si: 'n0', map: 'T_akebi', text: '帶岩藏看漏雨的屋子，決定怎麼蓋', run: (q, done) => SCENE(q, done, S => { const [hx, hy] = HUT, h = S.prop(OBJ('leaky_hut'), hx, hy), iw = S.who('n_p_iwakura', '岩藏', hx - 130, hy + 34, { pid: 'iwakura', face: 1 });
        S.pt('h', hx, hy + 18, '漏雨的屋子', () => S.ask(G.LN('c8_s_akebi.3'), [
          ['蓋一間大屋', [...G.LN('c8_s_akebi.4'), ...蒼('中間放一個爐子。冷了，兩邊都會靠過來。')], 'big'],
          ['分開蓋幾間小棚', G.LN('c8_s_akebi.5'), 'small']], v => { SETC('c8_house', v); S.rm('h'); let t = 0; const f = S.every(() => { t++; if (t % 22 === 0) { S.smoke(hx + (Math.random() - 0.5) * 120, hy, 1.4); G.SC.shake = 2; G.AU && G.AU.sfx && G.AU.sfx('hit'); } if (t === 70) S.drop(h); if (t < 110) return; S.off(f); S.end(); if (G.QSTAGE.decoRe) G.QSTAGE.decoRe('T_akebi'); }); }), { obj: null, free: 1 }); }, { quiet: false }) },
      { t: 'talk', _si: 2, map: 'T_akebi', at: 'west_arrival', dx: 160, u: 'n_mohei', name: '茂兵衛爺', pid: 'mohei', text: '回報茂兵衛爺', lines: G.LN('c8_s_akebi.6') }] });
  const HUT = [560, 600];
  DECO({ map: 'T_akebi', when: () => F().ch8 && !C('c8_house') && !Q.isDone('c8_s_akebi'), props: [[OBJ('leaky_hut'), HUT[0], HUT[1]]] });
  DECO({ map: 'T_akebi', when: () => C('c8_house') === 'big', props: [[OBJ('long_hut'), HUT[0], HUT[1]]], who: [['n_oni_child', '鬼族的孩子', HUT[0] - 110, HUT[1] + 50, ['爐子旁邊的位子，是我的。', '隔壁的爺爺打呼好大聲。'], { pid: 'oni_child' }]] });
  DECO({ map: 'T_akebi', when: () => C('c8_house') === 'small', props: [[OBJ('small_huts'), HUT[0], HUT[1]]], who: [['n_oni_child', '鬼族的孩子', HUT[0] - 110, HUT[1] + 50, ['綠色布簾那間是我家。', '跑過去找隔壁的，只要數到五。'], { pid: 'oni_child' }]] });
  Q.add({ id: 'c8_s_kota', ch: 8, title: '小太想學劍', desc: '小太想跟蒼真學劍。', reward: { exp: 240 },
    giver: { map: 'W_R01_01', at: 'home_stand', dx: 60, u: 'n_kota', name: '小太', pid: 'kota', need: () => F().ch8, lines: G.LN('c8_s_kota.1') },
    steps: [{ t: 'talk', map: 'hub_city', at: 'gate', dx: -120, u: 'n_toma', name: '冬馬', pid: 'toma', text: '帶小太到城裡的道場',
      /* r3.843.0：先示範護住身後的人，再換小太選 */
      play: (q, nx) => SCENE(q, nx, S => { const L = Lx(Q.sl(q, 0))(), i = L.findIndex(l => /當成鬼/.test(l.text || '')) + 1, h = G.H, x = Math.round(h.x), y = Math.round(h.y) + 40, W = a => (G.SC.snap(a[0], a[1], 'walk', 200) || a); const A = W([x + 120, y]), B = W([x - 110, y]), M = W([x, y]);
        const d1 = S.prop(OBJ('scarecrow'), A[0], A[1]); S.prop(OBJ('scarecrow'), B[0], B[1]); const k = S.who('n_kota_sword', '小太', B[0] - 50, B[1] + 14, { pid: 'kota', face: 1 });
        const hit = n => { d1.jit = 5; S.cut(A[0], A[1], 0.6); S.later(12, () => { d1.jit = 0; n && n(); }); };
        const turn = () => S.ask(G.LN('c8_s_kota.2'), [['追出去', G.LN('c8_s_kota.3'), 'go'], ['守著', G.LN('c8_s_kota.4'), 'stay']], v => { if (v === 'go') { S.walk(k, A[0] - 34, A[1] + 6, () => { S.do(k, 'swing'); hit(() => S.walk(k, B[0] + 46, B[1] + 6, turn, 1.6)); }, 2.2); return; } S.do(k, 'guard'); S.later(40, () => S.say(L.slice(i), () => S.end())); });
        S.say(i > 0 ? L.slice(0, i) : L.slice(0, 3), () => S.pt('m', M[0], M[1], '站在中間擋住', () => { S.rm('m'); hit(() => { S.walk(k, B[0] + 46, B[1] + 6, turn, 1.6); }); }, { obj: null, free: 1 })); }, { quiet: false }), lines: G.LN('c8_s_kota.5') }] });
  Q.add({ id: 'c8_s_legend', ch: 8, title: '源賴光的傳說', desc: '山路宿場的老人說起斬鬼武士的故事。', reward: { exp: 260, item: [9, 3] },
    giver: { map: 'W_R08_04', at: 'center', dx: 120, u: 'n_old_man', name: '宿場的老人', lines: G.LN('c8_s_legend.1') },
    steps: [{ t: 'talk', map: 'hub_city', at: 'center', dx: 150, dy: -4, u: null, name: '時雨', pid: 'shigure', text: '到城西側向時雨打聽樹海', lines: G.LN('c8_s_legend.2') }],
    done() { F().clueYorimitsu = 1; } });
  Q.add({ id: 'c8_after', ch: 8, main: true, postBoss: true, silent: true, title: '後日談・宴盟', need: () => F().boss_W_R08_07, reward: { exp: 260 },
    steps: [{ t: 'cut', map: 'T_akebi', lines: () => C('c8_feast') === 'peace' ? [...G.LN('c8_after.1'), C('c5_truth') === 'truth' ? say('ibaraki', '……我跟你走。道摩的帳，我要親手算。') : say('ibaraki', '……我還沒原諒人類。但道摩，我會殺。')] : [...G.LN('c8_after.2'), ...丸('道摩贏了。')] },
      { t: 'talk', home: 1, map: 'hub_shrine', at: 'xue_stand', name: '小雪', pid: 'xue', get text() { return Q.homeText(); }, lines: [...雪('鬼族的人……看到我就退開了。', '酒吞說，我身上有「珠」的味道。越來越濃。', '蒼真……我的手，有時候會變得透明。')] }],
    done() { if (C('c8_feast') === 'peace' && C('c5_truth') === 'truth') Q.join('ibaraki'); } });
  Q.add({ id: 'c8_b_sake', ch: 8, boss: true, postBoss: true, title: '鬼宴的酒', desc: '酒吞想重辦一次宴會，請人類和鬼一起喝。', reward: { gold: 320, exp: 340, item: [10, 3] },
    giver: { map: 'T_akebi', at: 'center', dx: 120, u: 'n_t_oni_veteran', name: '鬼族使者', pid: 'oni_envoy', need: () => F().boss_W_R08_07 && C('c8_feast') === 'peace', lines: G.LN('c8_b_sake.1') },
    steps: [{ t: 'talk', map: 'T_higashimura', at: 'center', dx: -80, u: 'n_p_gohei', name: '五平', pid: 'gohei', text: '到東村向五平要米', lines: G.LN('c8_b_sake.2') },
      { t: 'talk', map: 'hub_city', at: 'center', dx: 300, u: 'n_sagitsune', name: '砂狐', pid: 'sagitsune', text: '向砂狐買鹽', lines: G.LN('c8_b_sake.3') },
      { t: 'talk', map: 'T_akebi', at: 'center', dx: 120, u: 'n_t_oni_veteran', name: '鬼族使者', pid: 'oni_envoy', text: '把米和鹽交給鬼族',
      /* r3.843.0：封壺、開壺，人和鬼一起看著 */
      play: (q, nx) => SCENE(q, nx, S => { const L = Lx(Q.sl(q, 2))(), i = L.findIndex(l => /大笑/.test(l.text || '')), a = i > 0 ? L.slice(0, i) : [], b = i > 0 ? L.slice(i) : L, m = G.H, p = G.SC.snap(m.x + 60, m.y + 46, 'walk', 160) || [m.x + 60, m.y + 46]; let jar = S.prop(OBJ('sealed_sake'), p[0], p[1]);
        S.say(a, () => S.ask(G.LN('c8_b_sake.4'), [['人和鬼各一個，一起看', G.LN('c8_b_sake.5'), 1], ['只請人類看', G.LN('c8_b_sake.6'), false]], () => { S.who('n_p_gohei', '五平', p[0] + 70, p[1] + 6, { pid: 'gohei', face: -1 });
          S.pt('o', p[0], p[1] + 14, '打開酒壺', () => { S.rm('o'); S.drop(jar); jar = S.prop(OBJ('sealed_sake_open'), p[0], p[1]); S.say(G.LN('c8_b_sake.7').concat(b), () => S.end()); }, { obj: null, free: 1 }); })); }, { quiet: false }), lines: G.LN('c8_b_sake.8') }],
    done() { F().oniFriend = 1; } });
}));

/* ■ 54_story_c
 * 說明    : 第九～十二章主線、抉擇、支線、委託、結局分歧。
 *           頭目：第九章 土蜘蛛｜第十章 綿津見大神｜第十一章 伊邪那美｜第十二章 道摩（立約殿）→ 大禍津日神（終焉高台）。
 *           結局：依小雪好感、人妖關係（各章抉擇）、夥伴心事判定 → 真結局／無名的守護者／暴雨歸來。
 * 依賴    : 53_quest（G.QST）、54_story_a／b。
 */
G.MOD(560, '54_story_c', (function () {
  'use strict';
  const Q = G.QST, say = Q.say, F = G.FN.flags, C = G.FN.choice, D = G.FN.isDone;
  const T = (who, ...ls) => ls.map(l => say(who, l));
  const 蒼 = (...l) => T('蒼真', ...l), 雪 = (...l) => T('小雪', ...l), 丸 = (...l) => T('白丸', ...l);
  /* 人妖關係：偏向妖怪 +1、偏向人類 −1（只算有明確立場的抉擇） */
  Q.bond = () => { let b = 0; const v = { c2_stone: { kappa: 1, east: -1 }, c5_truth: { truth: 1, silence: -1 }, c8_feast: { peace: 1, raid: -1 }, c9_spider: { spare: 1, purge: -1 }, c10_tide: { refuse: 1, offer: -1 } };
    for (const k in v) { const c = C(k); if (c && v[k][c]) b += v[k][c]; } return b; };
  /* r3.709.0：第 5 章明知權太無辜仍讓他頂罪 −1（原本是推理猜錯扣分） */
  Q.xue = () => (G.SAVE.data.xueLove || 0) - (C('c5_truth') === 'silence' ? 1 : 0) + (C('c6_confess') === 'confess' ? 2 : 0) + (C('c10_xue') === 'refuse' ? 2 : 0) + (D('c11_s_relic') ? 1 : 0) + (D('c7_s_xue') ? 1 : 0) + (D('c9_s_song') ? 1 : 0);

  /* r3.843.0：任務現場（356 G.QSTAGE.scene）、台詞過濾（Q.Lx）、那位夥伴同行才說的話（ifp） */
  const nar = t => say('', t), ifp = Q.ifp, Lx = Q.Lx, OBJ = G.FN.objImg, SILK = 'a/p/objs/silk_line.webp', SCENE = (q, done, run, o) => G.QSTAGE ? G.QSTAGE.scene(Object.assign({ q, done }, o || {}), run) : done();
  const DECO = d => { const go = () => (G.QSTAGE && G.QSTAGE.DECO ? G.QSTAGE.DECO.push(d) : setTimeout(go, 60)); go(); }, HHY = G.FN.hhAt;

  /* ======================= 第九章　八絃蛛窟 ======================= */
  /* r3.843.0：染坊倒染料認出真的那條絲 → 布街先救人再剪 → 稻架農家不剪，綁起來留著帶路（台詞在 a/text/ch09.json） */
  const RACK = [[520, 590], [810, 590], [1100, 590]], TIE0 = [1400, 612], top3 = (p, k) => () => [p[0], p[1] - HHY(p[1]) * k];
  Q.add({ id: 'c9_m1', ch: 9, main: true, title: '三條封印絲', desc: '三條粗絲，連著三個地方的封印。', reward: { exp: 380, gold: 260 }, need: () => F().ch9,
    steps: [{ t: 'talk', _si: 0, map: 'W_R09_01', at: 'center', u: 'n_sasane', name: '笹音', pid: 'sasane', text: '在織布工坊問織工', lines: [...G.LN('c9_m1.1'), ...雪('這三條線，連著三個地方的封印。')] },
      { t: 'fn', _si: 1, map: 'W_R09_03', text: '在瀑布染坊找出吸走靈氣的那條絲', lines: G.LN('c9_m1.2'), run: (q, done) => SCENE(q, done, S => {
        const X = [[470, 640], [836, 612], [1210, 640]], ok = Math.floor(Math.random() * 3), silk = X.map(([x, y]) => S.prop(OBJ('big_silk'), x, y)), tub = S.prop(OBJ('dye_tub'), 836, 770); let busy = 0;
        const cut = i => { const [x, y] = X[i]; S.cut(x, y, 0.8); S.drop(silk[i]); S.prop(OBJ('big_silk_cut'), x, y); S.smoke(x, y, 1.4); };
        const pick = () => X.forEach(([x, y], i) => { if (silk[i].gone) return; S.pt('s' + i, x, y + 14, '蛛絲', () => { if (busy) return; busy = 1; S.rm('s' + i); silk[i].gone = 1; cut(i);
          S.later(24, () => { if (i === ok) return S.say([...G.LN('c9_m1.3'), ...雪('封印就是這樣鬆的……力氣一點一點被吸走。')], () => S.end());
            S.say([...G.LN('c9_m1.4'), ...雪('這條沒有變色，不是它！')], () => S.fight('小蜘蛛掉下來了', [{ t: ['kogumo'], n: 5 }], () => { busy = 0; })); }); }, { obj: null, free: 1 }); });
        S.say(Q.sl(q, 1), () => S.pt('d', 836, 786, '染料桶', () => { S.rm('d'); S.drop(tub); S.prop(OBJ('dye_tub_spill'), 836, 770); let t = 0; const [x, y] = X[ok];
          /* 紅色順著地面流向真的那條，再一路爬上去 */
          const f = S.every(() => { t++; const k = HHY(700); if (t < 80 && t % 5 === 0) S.fx('fx_foeorb', 'wisp', { x: 836 + (x - 836) * t / 80, y: 770 + (y - 770) * t / 80, size: k * 0.5, tpf: 5, tint: '255,70,50', layer: 'g' });
            if (t === 80) { S.drop(silk[ok]); silk[ok] = S.prop(OBJ('big_silk_red'), x, y, { a: 0 }); S.prop(OBJ('big_silk'), x, y - 0.5); } if (t > 80) silk[ok].a = Math.min(1, (t - 80) / 50);
            if (t === 140) { S.off(f); S.say([...G.LN('c9_m1.5'), ...雪('變紅了！是那一條！')], pick); } }); }, { obj: null, free: 1 })); }) },
      { t: 'fn', _si: 2, map: 'W_R07_03', text: '在布行街救出被布捲走的人，再剪斷絲', lines: G.LN('c9_m1.6'), run: (q, done) => SCENE(q, done, S => {
        const W = [['n_jinpei', '買布的客人', '我、我只是來挑一塊布……'], ['n_renta', '跑腿的孩子', '鞋子！我的鞋子還在裡面！'], ['n_okon', '阿紺', '我掛了二十年的布，第一次看見它們自己走路。']], P = [[420, 650], [760, 690], [1080, 650]], S0 = [1440, 640];
        S.prop(OBJ('big_silk'), S0[0], S0[1]); let n = 0; const L = P.map(([x, y]) => ({ x0: x, y, p: S.prop(OBJ('cloth_wrapped'), x, y), l: null }));
        L.forEach(o => { o.l = S.line(SILK, () => [o.p.x + 10, o.y - HHY(o.y) * 0.7], () => [S0[0] - 8, S0[1] - HHY(S0[1]) * 0.8], { th: 0.05, y: 600 }); });
        /* 被絲一點一點往外拖 */
        S.every(() => { for (const o of L) if (!o.ok && o.p.x < o.x0 + 170) { o.p.x += 0.22; o.p.jit = Math.sin(S.t * 0.6) * 1.2; if (o.m) o.m.x = o.p.x; } });
        const tail = () => { S.rm('z'); S.cut(S0[0], S0[1], 0.8); S.z.props.filter(z => z.x === S0[0]).forEach(z => S.drop(z)); S.prop(OBJ('big_silk_cut'), S0[0], S0[1]); S.smoke(S0[0], S0[1], 1.4); S.later(20, () => S.say([...G.LN('c9_m1.7'), ...蒼('兩條了。')], () => S.end())); };
        S.say(Q.sl(q, 2), () => L.forEach((o, i) => { o.m = S.pt('p' + i, o.p.x, o.y + 12, '被布捲住的人', () => { S.rm('p' + i); o.ok = 1; const w = W[n++], x = o.p.x; S.cut(x, o.y, 0.6); S.drop(o.l); S.drop(o.p); S.prop(OBJ('cloth_wrapped_open'), x, o.y); const h = S.who(w[0], w[1], x + 40, o.y + 16, {});
          S.later(16, () => S.say([say(w[1], w[2])], () => { S.walk(h, 150, 740, () => S.gone(h), 2.2); if (n >= 3) S.fight('別讓牠們再捲走人', [{ t: ['kogumo', 'jorogumo'], n: 4 }], () => S.pt('z', S0[0], S0[1] + 14, '粗蛛絲', tail, { obj: null, free: 1 })); })); }, { obj: null, free: 1 }); })); }) },
      { t: 'fn', _si: 3, map: 'W_R03_03', text: '在稻架農家把絲綁上稻架', lines: G.LN('c9_m1.8'), run: (q, done) => SCENE(q, done, S => { const R = RACK.map(([x, y]) => S.prop(OBJ('rice_rack'), x, y)); S.prop(OBJ('big_silk'), TIE0[0], TIE0[1]); let i = 2;
        S.every(() => { R.forEach((r, k) => { r.jit = k > i ? 0 : Math.sin(S.t * 0.5 + k) * 1.6; }); });
        const next = () => { if (i < 0) return S.later(20, () => S.say([...G.LN('c9_m1.9'), ...蒼('往北走。')], () => { F().c9tie = 1; G.SAVE.markDirty(); S.end(); if (G.QSTAGE.decoRe) G.QSTAGE.decoRe('W_R03_03'); }));
          const p = RACK[i], from = i === 2 ? TIE0 : RACK[i + 1]; S.pt('t', p[0], p[1] + 14, '綁上稻架', () => { S.rm('t'); S.line(SILK, top3(from, i === 2 ? 0.9 : 0.95), top3(p, 0.95), { th: 0.08, y: 592 }); G.SC.shake = 3; i--; const w = i; S.fight('擋住來搶絲的蜘蛛兵', [{ t: ['kogumo', 'kumohei'], n: w === 1 ? 3 : 4 }], next); }, { obj: null, free: 1 }); };
        S.say(Q.sl(q, 3), next); }) }] });
  /* 綁著的絲留在稻架農家，一直到谷底那一聲「錚」 */
  DECO({ map: 'W_R03_03', when: () => !!F().c9tie && !D('c9_m3'), props: RACK.map(([x, y]) => [OBJ('rice_rack'), x, y]).concat([[OBJ('big_silk'), TIE0[0], TIE0[1]]]),
    get lines() { return [[SILK, top3(TIE0, 0.9)(), top3(RACK[2], 0.95)(), { th: 0.08, y: 592 }], [SILK, top3(RACK[2], 0.95)(), top3(RACK[1], 0.95)(), { th: 0.08, y: 592 }], [SILK, top3(RACK[1], 0.95)(), top3(RACK[0], 0.95)(), { th: 0.08, y: 592 }]]; } });
  DECO({ map: 'W_R03_03', when: () => !!F().c9tie && D('c9_m3') && !D('c9_b_thread'), props: RACK.map(([x, y]) => [OBJ('rice_rack'), x, y]).concat([[OBJ('big_silk_cut'), TIE0[0], TIE0[1]]]) });
  Q.add({ id: 'c9_m2', ch: 9, main: true, after: 'c9_m1', title: '北方的織娘', desc: '絲線指向北方的雪原。', reward: { exp: 380, gold: 260 }, mig: { v: 1, m: [0, 1, 3] },
    steps: [{ t: 'talk', _si: 0, map: 'hub_city', at: 'center', dx: 150, dy: -4, u: null, name: '時雨', pid: 'shigure', text: '到城西側找時雨，前往雪原', lines: G.LN('c9_m2.1') },
      /* r3.843.0：先沿著雪裡的絲一路找過去 */
      { t: 'fn', _si: 1, map: 'D_EZO_03', text: '沿著雪裡的絲找人', lines: G.LN('c9_m2.2'), run: (q, done) => SCENE(q, done, S => { S.prop(OBJ('snow_cocoon'), 836, 600); corners(S);
        S.say(Q.sl(q, 1), () => S.pt('a', 330, 640, '雪底下的絲', () => S.say([...G.LN('c9_m2.3'), ...蒼('往裡面去了。')], () => { S.rm('a');
          S.pt('b', 560, 742, '掉在雪上的梭子', () => S.say([...G.LN('c9_m2.4'), ...雪('是織娘的東西……她一路都在留記號。')], () => { S.rm('b');
            S.pt('c', 700, 660, '前面的雪地', () => { S.cam(800, 560); S.later(40, () => S.say([...G.LN('c9_m2.5'), ...雪('蒼真，那裡面有人！')], () => { S.cam(); S.end(); })); }, { obj: null, free: 1 }); }), { obj: 'img:obj_shuttle', free: 1 }); }), { obj: 'img:obj_snow_stake', free: 1 })); }) },
      /* r3.796.0：靠近她才能割斷絲線（進度條），蜘蛛兵一直撲上來重新纏絲；過半時絡新婦現身；割完繭破、織娘脫身 */
      { t: 'fn', _si: 'n0', map: 'D_EZO_03', at: 'center', text: '割斷蛛絲，救出織娘', run: (q, done) => SCENE(q, done, S => { corners(S);
        S.guard({ p: [836, 600], prop: { k: 'snow_cocoon', src: OBJ('snow_cocoon'), wk: COC, base: 1 }, channel: 1, dur: 32, foes: ['kumohei', 'jorogumo'], maxN: 5, every: 420, sigil: false, aura: false, shards: false, inflow: false, marks: [25, 50, 75], fin: 'free', cam: 1.4,
          title: '救出織娘', sub: '靠近她，割斷蛛絲', barLabel: '割斷蛛絲', doneTitle: '救出織娘了', voice: 'xue',
          lines: { far: '靠近織娘才能割斷蛛絲！', near: '蜘蛛又在纏絲了！', hit: { who: 'xue', text: '絲又纏上來了！' }, 25: { who: 'xue', text: '斷了一根！再來！' }, 50: { who: 'shiro', text: '大的來了。……絡新婦。' }, 75: { who: 'xue', text: '快好了，撐住！' } } }, () => { F().c9coc = 1; G.SAVE.markDirty(); S.end(); if (G.QSTAGE.decoRe) G.QSTAGE.decoRe('D_EZO_03'); }); }) },
      { t: 'talk', _si: 2, map: 'D_EZO_03', at: 'center', dx: -100, dy: 40, u: 'n_yatsuo', name: '織娘・八絃', text: '和織娘說話', lines: G.LN('c9_m2.6') },
      /* r3.843.0：送她回城，母女見面 */
      { t: 'fn', _si: 'n1', map: 'hub_city', text: '送織娘回兩岸城', run: (q, done) => SCENE(q, done, S => { const g = S.who('n_weaver_girl', '織娘之女', 1010, 640, { pid: 'weaver_girl', face: -1 }), m = S.who('n_yatsuo', '織娘・八絃', 740, 640, { pid: 'yatsuo', face: 1 });
        S.cam(860, 600); S.later(50, () => S.walk(g, 768, 644, () => { S.face(g, -1); S.later(12, () => S.say(G.LN('c9_m2.7'), () => { S.cam(); S.end(); })); }, 2.6)); }, { quiet: false }) }] });
  const COC = 259 / 256, corners = S => { for (const [x, y] of [[640, 560], [1040, 560], [620, 690], [1060, 690]]) { S.prop(OBJ('snow_stake'), x, y, { wk: 0.8 }); S.line(SILK, () => [x, y - HHY(y) * 0.6], () => [836 + (x < 836 ? -14 : 14), 600 - HHY(600) * 0.8], { th: 0.05 }); } };
  DECO({ map: 'D_EZO_03', when: () => !!F().c9coc, props: [[OBJ('snow_cocoon_open'), 836, 600]] });
  Q.add({ id: 'c9_m3', ch: 9, main: true, after: 'c9_m2', title: '谷底的道摩', desc: '第一次正面面對道摩。', reward: { exp: 420, gold: 300 },
    steps: [{ t: 'cut', map: 'Q_mountain_valley', lines: [...G.LN('c9_m3.1'), ...雪('……什麼？'), ...G.LN('c9_m3.2')] },
      { t: 'kill', map: 'Q_mountain_valley', at: 'center', n: 1, foes: ['kuroonmyo'], elite: '道摩（分身）', eliteU: { u: 'b_doma', vm: 146, act: { walk: 'doma_walk', idle: 'doma_idle', attack: 'doma_seal_stamp', hit: 'doma_hurt', death: 'doma_kneel' } }, eliteSub: '打倒分身，救回小雪', text: '擊退道摩的分身', cutAt: /「錚」的一聲/ },
      { t: 'cut', map: 'Q_mountain_valley', lines: [...G.LN('c9_m3.3'), ...雪('（小雪跪在地上，手指透明得能看見地板。）……蒼真，他說的……是真的嗎？')] }] });
  Q.add({ id: 'c9_m4', ch: 9, main: true, after: 'c9_m3', title: '蛛窟的抉擇', desc: '土蜘蛛的巢裡，還有許多幼蛛。', reward: { exp: 200 }, mig: { v: 1, m: [2] },
    /* r3.843.0：湖畔水閘看絲往哪裡去 → 守住八絃哼歌安撫小蜘蛛 → 原本的抉擇 */
    steps: [{ t: 'look', _si: 'n0', map: 'W_R09_06', at: [1240, 540], pin: 1, obj: null, label: '纏滿蛛絲的絞盤', text: '在湖畔水閘看絲往哪裡去', lines: [...G.LN('c9_m4.1'), ...雪('三條絲都從這裡過去……再往前，就是牠的窩。'), ...蒼('收力氣的走了。剩下扯線的。')] },
      { t: 'fn', _si: 'n1', map: 'W_R09_07', text: '在崖邊茶屋守住八絃', run: (q, done) => SCENE(q, done, S => { const h = S.who('n_yatsuo', '織娘・八絃', 900, 700, { pid: 'yatsuo', face: 1 }), K = []; let calm = 0;
        for (let i = 0; i < 11; i++) K.push(S.pet('kogumo', 1180 + (i % 4) * 78 + (i % 2) * 20, 625 + Math.floor(i / 4) * 62 + (i % 3) * 8, 0.32 + (i % 3) * 0.05));
        S.every(() => { const k = calm * K.length; K.forEach((n, i) => { if (i >= k) return; const a = i / K.length * 6.283, tx = 900 + Math.cos(a) * (70 + (i % 3) * 22), ty = 712 + Math.sin(a) * 34, dx = tx - n.x, dy = ty - n.y, d = Math.hypot(dx, dy); if (d > 3) { n.x += dx / d * 1.5; n.y += dy / d * 1.1; n.face = Math.sign(dx) || 1; } }); if (G.QSTAGE.R) calm = Math.max(calm, G.QSTAGE.R.prog >= 75 ? 0.75 : G.QSTAGE.R.prog >= 50 ? 0.5 : G.QSTAGE.R.prog >= 25 ? 0.25 : 0); });
        S.say([...G.LN('c9_m4.2'), ...蒼('……牠們不是要咬人。在發抖。'), ...G.LN('c9_m4.3')], () =>
          S.guard({ who: h, dur: 34, foes: ['kumohei', 'jorogumo'], maxN: 4, every: 330, dist: 380, side: -1, sigil: false, aura: false, shards: false, inflow: false, fin: 'calm', cam: 0.8, title: '守住八絃', sub: '別讓被黑符控制的蜘蛛靠近她', barLabel: '哼歌', doneTitle: '小蜘蛛安靜下來了',
            lines: { near: '大蜘蛛靠近八絃了！', hit: '……！別過來、別嚇到牠們！', 25: '……乖，不怕。', 50: '對，到我這邊來。', 75: '再一下，牠們快睡著了。' } }, () => { calm = 1; S.later(110, () => S.say(G.LN('c9_m4.4'), () => S.end())); })); }) },
      { t: 'choice', _si: 0, map: 'W_R09_07', at: 'west_arrival', dx: 160, u: 'n_yatsuo', name: '織娘・八絃', key: 'c9_spider', text: '要怎麼處理蛛窟裡的幼蛛？', lines: G.LN('c9_m4.5'),
      opts: [{ label: '放過幼蛛，讓八絃照顧', v: 'spare', lines: G.LN('c9_m4.6') }, { label: '全部清除', v: 'purge', lines: G.LN('c9_m4.7') }] }] });
  Q.add({ id: 'c9_s_hayate', ch: 9, title: '天狗族的叛徒', desc: '颯的師父被說成是天狗族的叛徒。', reward: { exp: 360, item: [11, 3] },
    giver: { map: 'W_R04_04', at: 'center', dx: 100, u: 'n_t_tengu_elder', name: '天狗長者', pid: 'tengu_elder', need: () => F().ch9, lines: G.LN('c9_s_hayate.1') },
    steps: [{ t: 'talk', map: 'Q_field_seal_forest', at: 'center', u: null, name: '颯', pid: 'hayate', text: '到神社後山找颯', lines: G.LN('c9_s_hayate.2') }] });
  Q.add({ id: 'c9_s_song', ch: 9, title: '織女的歌', desc: '八絃想把一首歌織進布裡，送給小雪。', reward: { exp: 300, mat: { cloth: 5 } },
    giver: { map: 'W_R09_01', at: 'center', dx: 120, u: 'n_yatsuo', name: '織娘・八絃', need: () => D('c9_m2'), lines: G.LN('c9_s_song.1') },
    steps: [{ t: 'gather', map: 'Q_night_susuki', text: '到月夜芒草溪收集發光的芒草絲', spots: [{ at: 'west_arrival', dx: 140, label: '芒草絲' }, { at: 'east_arrival', dx: -140, label: '芒草絲' }] },
      { t: 'talk', map: 'W_R09_01', at: 'center', dx: 120, u: 'n_yatsuo', name: '織娘・八絃', text: '把芒草絲交給八絃', lines: [...G.LN('c9_s_song.2'), ...雪('……好暖。', '蒼真，你聽，是那首歌。', '「河啊河，你從山上來」。')] }] });
  Q.add({ id: 'c9_s_bounty', ch: 9, title: '賞金首・黑符陰陽師之首', desc: '奉行所懸賞道摩的副手。', reward: { gold: 500, exp: 400 },
    giver: { map: 'hub_city', at: 'gate', dx: 60, u: 'n_t_human_guard', name: '巡檢孫六', pid: 'magoroku', need: () => D('c9_m3'), lines: G.LN('c9_s_bounty.1') },
    steps: [{ t: 'kill', map: 'W_R02_06', at: 'center', n: 4, foes: ['kuroonmyo', 'kageshinobi'], elite: '黑符', eliteT: 'kurofu', text: '討伐黑符' }] });
  Q.add({ id: 'c9_s_cat', ch: 9, title: '貓又的主人', desc: '城東的貓又，在找三百年前的主人。', reward: { gold: 200, exp: 260 },
    giver: { map: 'hub_city', at: 'east_arrival', dx: -240, u: 'n_a_cat', name: '貓又', pid: 'nekomata', need: () => F().karakasaHome, lines: G.LN('c9_s_cat.1') },
    steps: [{ t: 'talk', map: 'hub_shrine', at: 'archive_stand', u: 'n_mohei', name: '茂兵衛爺', pid: 'mohei', text: '到神社舊冊查巫女的名字', lines: G.LN('c9_s_cat.2') },
      { t: 'talk', map: 'hub_city', at: 'east_arrival', dx: -240, u: 'n_a_cat', name: '貓又', pid: 'nekomata', text: '告訴貓又', lines: G.LN('c9_s_cat.3') }] });
  Q.add({ id: 'c9_after', ch: 9, main: true, postBoss: true, silent: true, title: '後日談・網', need: () => F().boss_W_R09_07, reward: { exp: 300 },
    steps: [{ t: 'talk', home: 1, map: 'hub_shrine', at: 'xue_stand', name: '小雪', pid: 'xue', get text() { return Q.homeText(); }, lines: () => [...雪('蒼真。道摩說的話……我想了很久。', '如果他取代我成為器，我就能活下來。', '可是那樣，他會變成什麼？'), D('c9_s_cat') ? say('soma', '……貓又說，三百年前那位巫女，名字也叫「雪」。') : say('soma', '……我不知道。'), ...雪('……')] }] });
  Q.add({ id: 'c9_b_thread', ch: 9, boss: true, postBoss: true, title: '絲線修補', desc: '八絃要修補各地被扯壞的封印絲。', reward: { gold: 360, exp: 380 },
    giver: { map: 'W_R09_05', at: 'center', u: 'n_yatsuo', name: '織娘・八絃', need: () => F().boss_W_R09_07, lines: G.LN('c9_b_thread.1') },
    /* r3.843.0：爐殿先放下擋板、書庫先撐住書架，才接得上 */
    steps: [{ t: 'fn', _si: 0, map: 'W_R05_04', text: '接回炭里爐殿的封印絲', lines: G.LN('c9_b_thread.2'), run: (q, done) => SCENE(q, done, S => { const P = [960, 610], cut = S.prop(OBJ('seal_silk_cut'), P[0], P[1]); let shut = 0;
        S.every(() => { if (shut || S.t % 26) return; const k = HHY(560); S.fx('fx_common', 'skill_fire_ground_a', { x: 836 + (Math.random() - 0.5) * 30, y: 560, size: k * (1.1 + Math.random() * 0.5), by: 'w', anc: 'b', tpf: 4, add: 1 }); });
        S.pt('s', P[0], P[1] + 14, '斷掉的封印絲', () => { if (!shut) return S.say([...G.LN('c9_b_thread.3'), ...蒼('火太大，一靠近就燒焦了。先把擋板放下來。')]); S.rm('s'); S.drop(cut); S.prop(OBJ('seal_silk_cut_fixed'), P[0], P[1]); S.later(16, () => S.say(Q.sl(q, 0), () => S.end())); }, { obj: null, free: 1 });
        S.pt('b', 836, 586, '爐口的擋板', () => { S.rm('b'); shut = 1; S.smoke(836, 560, 2); G.SC.shake = 3; S.say(G.LN('c9_b_thread.4')); }, { obj: null, free: 1 }); }, { quiet: false }) },
      { t: 'fn', _si: 1, map: 'W_R06_03', text: '接回雲上書庫的封印絲', lines: G.LN('c9_b_thread.5'), run: (q, done) => SCENE(q, done, S => { const P = [836, 650], cut = S.prop(OBJ('seal_silk_cut'), P[0], P[1]), B = [[560, 640, 'shelf_heaven'], [1110, 640, 'shelf_human']].map(([x, y, n]) => S.prop(OBJ(n), x, y)); let n = 0;
        S.every(() => { for (const b of B) b.jit = b.ok ? 0 : Math.sin(S.t * 0.35 + b.x) * 3.2; });
        S.pt('s', P[0], P[1] + 14, '斷掉的封印絲', () => { if (n < 2) return S.say([...G.LN('c9_b_thread.6'), ...雪('先把兩邊撐住，再來接。')]); S.rm('s'); S.drop(cut); S.prop(OBJ('seal_silk_cut_fixed'), P[0], P[1]); S.later(16, () => S.say(Q.sl(q, 1), () => S.end())); }, { obj: null, free: 1 });
        B.forEach((b, i) => S.pt('b' + i, b.x, b.y + 14, '搖晃的書架', () => { S.rm('b' + i); b.ok = 1; n++; S.smoke(b.x, b.y, 1); G.SC.shake = 2; }, { obj: null, free: 1 })); }, { quiet: false }) },
      { t: 'talk', _si: 2, map: 'W_R09_05', at: 'center', u: 'n_yatsuo', name: '織娘・八絃', text: '回報八絃', lines: G.LN('c9_b_thread.7') }] });

  Q.trip.D_EZO_03 = { label: '驛馬・寒風雪原', who: '時雨', ask: '絲線指著北方的雪原。要出發嗎？', text: '你們順著絲線，一路往北……', need: () => Q.active('c9_m2') && Q.cur('c9_m2') && Q.cur('c9_m2').map === 'D_EZO_03' };

  /* ======================= 第十章　珊瑚海灘 ======================= */
  /* ---------- r3.885.0　漂走的小船：海邊洞窟裡，小河童替人顧了三天船 ---------- */
  Q.add({ id: 'c10_s_boat', ch: 10, title: '漂走的小船', desc: '阿海做了三天的小船，退潮的時候漂走了。', reward: { gold: 220, exp: 300, item: [3, 3] },
    giver: { map: 'W_R10_03', at: 'center', dx: -130, u: 'n_kotaro', name: '阿海', pid: 'umi', need: () => !!F().boss_W_R10_07, lines: () => G.LN('c10_s_boat.1').map(l => l && (l.who === 'shion' || l.who === '汐音') && !(G.PARTY && G.PARTY.slots && G.PARTY.slots().includes('shion')) ? say('soma', l.text) : l) },
    steps: [{ t: 'fn', map: 'E10_1', at: 'center', text: '到海邊洞窟找小船', run: (q, done) => SCENE(q, done, S => { const X = 1350, Y = 590, K = S.who('n_kappa_child', '小河童', X + 30, Y - 22, { pid: 'kappa_child', face: -1 }); S.prop(OBJ('carrier_boat'), X, Y, { wk: 1.5 });
        S.pt('boat', X - 90, Y + 22, '卡在石頭中間的小船', () => { S.rm('boat'); S.say(G.LN('c10_s_boat.2'), () => S.fight('搶船的牛鬼', [{ t: ['wani'], n: 3 }, { t: ['ushioni'], n: 2 }], () => { S.walk(K, X - 120, Y + 20, () => S.face(K, -1), 1.6);
            S.later(50, () => S.say(G.LN('c10_s_boat.3'), () => { S.clear(); S.end(); G.HUB.travel(0, '小河童在水裡推著船，跟你們一起回去……', [], 'W_R10_03'); })); })); }, { obj: null }); }) },
      { t: 'fn', _si: 1, map: 'W_R10_03', at: 'center', text: '把小船還給阿海', run: (q, done) => SCENE(q, done, S => { const X = 640, Y = 600, A = S.who('n_kotaro', '阿海', X + 90, Y + 20, { pid: 'umi', face: -1 }), K = S.who('n_kappa_child', '小河童', X - 90, Y + 20, { pid: 'kappa_child', face: 1 }); S.prop(OBJ('carrier_boat'), X, Y, { wk: 1.5 });
        S.pt('t', X + 90, Y + 34, '阿海', () => { S.rm('t'); S.say(G.LN('c10_s_boat.4'), () => { S.walk(A, X + 30, Y + 8, null, 2); S.walk(K, X - 34, Y + 8, null, 2); S.later(60, () => S.end()); }); }, { obj: null, free: 1, kind: 'talk' }); }, { quiet: false }) }] });
  DECO({ map: 'W_R10_03', when: () => Q.isDone('c10_s_boat'), props: [[OBJ('carrier_boat'), 640, 600, { wk: 1.5 }]], who: [['n_kappa_child', '小河童', 560, 622, ['輪到我了！……還有三下。', '我現在會划了。一點點。', '阿海說，下次要做兩艘。']]] });
  const LOG = OBJ('drift_log'), SPL = (S, x, y, k) => S.fx('b_gd_jorm', 'jor_fx_splash', { x, y: y + 6, size: HHY(y) * (k || 1.2), by: 'w', anc: 'b', tpf: 3 });
  /* 三種潮：0 早潮（往海裡）、1 午潮（推回東岸）、2 夜潮（帶到西岸）；水道 x 626～1276 */
  function tide10(q, done) { SCENE(q, done, S => { S.noTide(); const H = G.H, L0 = 640, R0 = 1262, S0 = [1430, 690], LEN = [300, 300, 460], im = S.img('a/p/objs/tide_water.webp'); let ph = 1, t = 0, bad = 0, over = 0, wet = 0, a = 1; H.x = S0[0]; H.y = S0[1]; H.face = -1;
      const mi = S.who('n_migiwae', '汀江', 1530, 660, { pid: 'migiwae', face: -1 }); S.z.tide = () => [ph, over];
      S.draw('g', c => { const m = im(); if (!m || a <= 0) return; c.globalAlpha = a * (0.93 + 0.07 * Math.sin(G.t * 0.04)); c.drawImage(m, 560 + Math.sin(G.t * 0.03) * 5, 474, 780, 440); });
      const W = [[720, 560], [860, 700], [1000, 590], [1130, 740], [790, 800], [1180, 620]].map(([x, y]) => S.prop(LOG, x, y, { wk: 0.62, a: 0 }));
      S.every(() => { if (over === 2) { a = Math.max(0, a - 1 / 80); W.forEach(n => { n.a = Math.min(n.a, a); }); return; } if (!over) S.aim(600, 690, '對面的礁石'); const inW = H.x > L0 && H.x < R0; if (!(ph === 2 && inW)) t++; if (t > LEN[ph]) { t = 0; ph = (ph + 1) % 3; }
        const d = [[0.1, -1.0], [1.7, 0], [-1.7, 0]][ph]; for (const n of W) { n.x += d[0]; n.y += d[1] * 0.8; if (n.x < L0 + 20) n.x = R0 - 30; if (n.x > R0 - 20) n.x = L0 + 30; if (n.y < 500) n.y = 850; n.face = d[0] > 0 ? -1 : 1; const e = Math.min(1, (n.x - L0) / 60, (R0 - n.x) / 60, (n.y - 490) / 40, (870 - n.y) / 40); n.a += (Math.max(0, e) - n.a) * 0.08; n.z = Math.sin(G.t * 0.06 + n.x) * 2; }
        if (S.t % 22 === 0) { const x = L0 + 60 + Math.random() * (R0 - L0 - 120), y = 540 + Math.random() * 290, k = HHY(y), vx = d[0] * 1.5, vy = d[1] * 1.3; S.fx('b_kappa', 'kappataisho_tide_wave', { x, y, size: k * 1.1, by: 'w', anc: 'b', tpf: 7, a: 0.75, flip: d[0] < 0, at: u => [x + vx * u, y + vy * u, 0] }); }
        if (over) return; if (!inW) { wet = 0; if (H.x <= L0 && !over) { over = 1; far(); } return; }
        if (++wet % 14 === 1) SPL(S, H.x, H.y, 0.7); if (ph === 2) { H.x -= 0.9 * G.SC.depth(H.y); return; }
        /* 潮不對：被沖回來 */
        over = 1; bad++; SPL(S, H.x, H.y, 2.2); G.SC.shake = 7; const x0 = H.x, y0 = H.y; let k = 0; const f = S.every(() => { k++; const u = Math.min(1, k / 34); H.x = x0 + (S0[0] - x0) * u; H.y = y0 + (S0[1] - y0) * u; if (k % 6 === 0) SPL(S, H.x, H.y, 1.1); if (u < 1) return; S.off(f); over = 0; wet = 0; H.face = -1;
          const L = Lx(bad === 1 ? ifp('hayate', '哈！你剛剛像一根木頭！') : bad === 2 ? ifp('shiro', '……看浮木。它往哪漂，水就往哪走。') : null)(); if (L.length) S.say(L); }); });
      const far = () => { S.prop(OBJ('miko_plaques_old'), 330, 560, { wk: 1.5 }); S.prop(OBJ('tide_rocks'), 520, 800, { wk: 1.1 }); S.prop(OBJ('rope_pile'), 522, 803, { wk: 0.5 }); S.act(mi, n => { n.x = 700; n.y = 700; }); S.walk(mi, 470, 640, null, 1.6);
        S.pt('k', 330, 580, '六塊木牌', () => { S.rm('k'); S.walk(mi, 410, 610, null, 1.6); S.say(Lx(nar('（礁石下的木架上，掛著六塊木牌。字被海風磨得很淡。）'), 雪('（一塊一塊擦乾淨）阿波。小夜。源太……這是人的名字。'), say('migiwae', '……以前潮亂的時候，送出去的人。'), 蒼('潮有因為這樣變好嗎？'), say('migiwae', '……沒有。所以才有六塊。'),
            ifp('shion', '（從頭看到尾，又看了一遍）……沒有我娘的名字。'), { who: 'xue', text: '汐音……', cond: { party: 'shion' } }, ifp('shion', '沒事。我只是，先記著。')), () =>
          S.pt('r', 522, 818, '船繩', () => { S.rm('r'); S.say(Lx(nar('（礁石上綁著一條新的船繩。打的是水軍的結。）'), 蒼('碎片是從這裡被運走的。去找水軍。')), () => { over = 2; S.later(80, () => S.end()); }); }, { obj: null, free: 1 })); }, { obj: null, free: 1 }); };
    }); }
  Q.add({ id: 'c10_m1', ch: 10, main: true, title: '三種潮汐', desc: '漁港的潮汐亂了。', reward: { exp: 420, gold: 300 }, need: () => F().ch10,
    steps: [{ t: 'talk', map: 'W_R10_01', at: 'center', u: 'n_migiwae', name: '汀江', pid: 'migiwae', text: '在泊岸漁港聽漁民說明', lines: G.LN('c10_m1.1') },
      { t: 'gather', _si: 1, map: 'W_R10_04', text: '在潮見舞台觀察三種潮', spots: [{ at: 'west_arrival', dx: 160, label: '早潮之柱', lines: G.LN('c10_m1.2') }, { at: 'center', label: '午潮之柱', lines: G.LN('c10_m1.3') }, { at: 'east_arrival', dx: -160, label: '夜潮之柱', lines: [...G.LN('c10_m1.4'), ...雪('原本鎮住潮汐的……是寶珠的碎片。被拿走了。')] }] },
      /* r3.847.0：曬網礁岸——看浮木往哪漂，等「帶人過」的那種潮走到對面；走錯會被沖回來。對面有六塊舊木牌、水軍的船繩 */
      { t: 'fn', _si: 'n1', map: 'W_R10_03', text: '看浮木往哪裡漂，走到對面的礁石', run: tide10 }] });
  { const step = () => Q.active('c10_m1') && Q.cur('c10_m1') && Q.cur('c10_m1')._si === 1;   /* 三根柱子後面的海：浮木各往一邊漂 */
    DECO({ map: 'W_R10_04', when: step, props: [[LOG, 1070, 300, { wk: 0.3 }], [LOG, 1242, 300, { wk: 0.3 }], [LOG, 1410, 300, { wk: 0.3 }]], who: [['n_migiwae', '汀江', 350, 590, ['早潮送人走，午潮推人回，夜潮帶人過。'], { pid: 'migiwae', face: -1 }]],
      tick: L => { const t = (G.t % 300) / 300, a = Math.min(1, t * 5, (1 - t) * 5); L.forEach((n, i) => { n.a = a; const x = [1070, 1242, 1410][i]; if (i === 0) { n.x = x + 14; n.y = 318 - 62 * t; } else if (i === 1) { n.x = x; n.y = 262 + 58 * t; } else { n.x = x + 90 - 190 * t; n.y = 300; } }); } }); }
  Q.add({ id: 'c10_m2', ch: 10, main: true, after: 'c10_m1', title: '礁島水軍', desc: '寶珠碎片落到了水軍手上。', reward: { exp: 420, gold: 320 },
    steps: [{ t: 'kill', map: 'Q_reef_naval_base', at: 'center', n: 7, foes: ['bandit_knife', 'nobushi', 'bandit_archer'], eliteT: 'bandit_leader', elite: '水軍大將', text: '登上水軍礁島，擊退水軍' },
      { t: 'look', map: 'Q_reef_naval_base', at: 'center', dx: 120, label: '水軍的寶箱', text: '調查寶箱', lines: G.LN('c10_m2.1') }] });
  function shore10(q, done) { SCENE(q, done, S => { S.noTide(); const H = G.H, off = C('c10_tide') === 'offer', w = S.sea(0, 474, 884); let up = 0, wave = 0; if (H.x < 1180) { H.x = 1420; H.y = 640; H.face = -1; }
      const STAIR = [[1530, 470], [1560, 392], [1508, 318], [1462, 262]], SP = [[1462, 262], [1486, 292], [1512, 326], [1542, 362]], BO = [[880, 545, 1], [1060, 640, -1], [560, 590, 1]].map(([x, y, f]) => S.prop(OBJ('carrier_boat'), x, y, { wk: 1.5, face: f })); S.prop(OBJ('fish_ground'), 700, 660, { wk: 0.9 }); S.prop(OBJ('fish_ground'), 560, 770, { wk: 0.8, face: -1 }); S.prop(OBJ('fish_basket'), 660, 640, { wk: 0.5 });
      const P = [['f', 'n_sumi', '漁婦', 770, 650, [...G.LN('54_story_c.1'), ...蒼('魚明天還有。先上石階。')]], ['o', 'n_gen', '老漁夫', 1010, 760, [...G.LN('54_story_c.2'), ...蒼('那怎麼不走？'), ...G.LN('54_story_c.3')]],
        ['b', 'n_renta', '哥哥', 420, 640, [...G.LN('54_story_c.4'), ...雪('貝殼我幫你記著。先牽好妹妹。')]], ['s', 'n_yuzukichi', '妹妹', 330, 720, [...G.LN('54_story_c.5'), ...雪('……去跑步。等一下就跑回來了。我們先到上面等它。')]]];
      const go = P.map(([id, u, n, x, y, L], i) => { const h = S.who(u, n, x, y, { face: -1 }), g = { h, on: 0, up: 0, i }; S.pt(id, x, y + 4, n, () => { S.rm(id); S.face(h, H.x < x ? -1 : 1); S.say(L, () => { g.on = 1; S.follow(h, true); G.UI.toast('帶大家走上石階'); }); }, { obj: null, kind: 'talk' }); return g; });
      const climb = g => { g.up = 1; const n = up++, e = SP[n]; S.follow(g.h, false); const leg = k => { const p = STAIR[k]; if (!p || p[1] <= e[1]) return S.walk(g.h, e[0], e[1], () => { S.face(g.h, -1); g.ok = 1; if (go.every(z => z.ok)) S.later(20, crash); }, 1.5); S.walk(g.h, p[0], p[1], () => leg(k + 1), 1.5); }; leg(0); };
      S.every(() => { if (!wave) { w.x = Math.min(240, S.t * 0.09); S.aim(1500, 500, '石階'); } for (const g of go) if (g.on && !g.up && g.h.n && Math.hypot(g.h.n.x - 1500, (g.h.n.y - 500) * 1.2) < 210 && H.x > 1330) climb(g); if (wave && off) BO.forEach((n, i) => { if (w.x > n.x + 40) { n.z = 5 + Math.sin(G.t * 0.05 + i) * 4; n.x += Math.sin(G.t * 0.02 + i) * 0.12; } }); });
      /* 浪回來：獻＝停在石階前，擱淺的船浮起來；拒＝打過整片礁石灘，水花噴到石階上 */
      const crash = () => { wave = 1; H.face = -1; if (H.x < 1440) { S.smoke(H.x, H.y, 0.8); H.x = 1480; H.y = 520; } S.cam(1120, 560); G.SC.shake = 5; let t = 0; const X1 = off ? 1370 : 1430, f = S.every(() => { t++; w.x = Math.min(X1, w.x + (off ? 5.2 : 8.5)); if (t % 9 === 0 && w.x < X1) for (const y of [560, 690, 820]) { const k = HHY(y), y1 = y + Math.random() * 30; S.fx('b_gd_jorm', 'jor_fx_tidal_wave', { x: w.x - 30, y: y1, size: k * (off ? 2.0 : 3.0), by: 'w', anc: 'b', tpf: 4, a: 0.95 }); }
          if (!off && w.x < X1) { G.SC.shake = Math.max(G.SC.shake || 0, 5); BO.forEach((n, i) => { if (w.x > n.x) { n.x += 2.4; n.z = 6; n.rot = 0; } }); }
          if (w.x >= X1 && !w.hit) { w.hit = 1; for (const [x, y, k] of off ? [[1400, 540, 1.4], [1390, 700, 1.6]] : [[1440, 470, 2.6], [1530, 400, 2.4], [1420, 620, 3], [1500, 520, 2.4]]) SPL(S, x, y, k); G.SC.shake = off ? 4 : 12;
            S.later(off ? 90 : 60, () => S.say(off ? G.LN('54_story_c.6') : G.LN('54_story_c.7'), () => { S.off(f); S.cam(); const g = S.every(() => { w.x -= 6; if (w.x < 0) { S.off(g); S.end(); } }); })); } }); }; }); }
  Q.add({ id: 'c10_m3', ch: 10, main: true, after: 'c10_m2', title: '海神的要求', desc: '海神出現在珊瑚海灘。', reward: { exp: 440, gold: 320 }, mig: { v: 1, m: [0, 2] },
    steps: [{ t: 'choice', _si: 0, map: 'W_R10_05', at: 'center', u: 'n_migiwae', name: '汀江', pid: 'migiwae', key: 'c10_tide', text: '要把寶珠碎片獻給海神嗎？', lines: [...G.LN('c10_m3.1'), ...雪('碎片給了海神，道摩就拿不到。可是封印……就少了一角。')],
      opts: [{ label: '獻給海神', v: 'offer', lines: G.LN('c10_m3.2') }, { label: '拒絕，與海神談判', v: 'refuse', lines: G.LN('c10_m3.3') }] },
      /* r3.847.0：海水先退得很遠再打回來——把礁石灘上的四個人帶上石階 */
      { t: 'fn', _si: 'n1', map: 'W_R10_03B', text: '把礁石灘上的人帶上石階', run: shore10 },
      { t: 'choice', _si: 1, map: 'W_R10_05', at: 'center', dx: 120, u: null, name: '綿津見', pid: 'watatsumi', key: 'c10_xue', text: '海神提出另一個條件', lines: [...G.LN('c10_m3.4'), ...雪('……我？')],
      opts: [{ label: '拒絕', v: 'refuse', lines: [...蒼('不行。'), ...雪('……蒼真。')] }, { label: '讓小雪自己決定', v: 'ask', lines: [...雪('……我不想留在海裡。', '我想跟大家一起回去。'), ...G.LN('c10_m3.5')] }] }] });
  Q.add({ id: 'c10_m4', ch: 10, main: true, after: 'c10_m3', title: '夕照潮池', desc: '海神在夕照潮池等著。', reward: { exp: 220 },
    /* r3.847.0：開打前，海神最後再問小雪一次 */
    steps: [{ t: 'fn', _si: 0, map: 'W_R10_07', text: '前往夕照潮池', run: (q, done) => { const L = Lx(Q.sl(q, 0))(), i0 = L.findIndex(l => /守得了多久/.test(l.text || '')), i = i0 >= 0 ? i0 : L.length;
        G.DLG.start(L.slice(0, i).concat([...G.LN('c10_m4.1'), { choice: [
          { label: '替她回答', then: [...蒼('她不留。'), ...G.LN('c10_m4.2'), ...雪('（拉住蒼真的袖子）……謝謝。可是這句，我想自己說。', '我不留。')] },
          { label: '什麼都不說，等她', then: [...雪('海很漂亮。可是，海裡沒有人會叫我吃慢一點。', '我要回家。'), ...G.LN('c10_m4.3')] }] }], L.slice(i)), done); }, lines: () => C('c10_tide') === 'offer' ? G.LN('c10_m4.4') : G.LN('c10_m4.5') }] });
  Q.bossMod.W_R10_07 = () => C('c10_tide') === 'offer' ? { hp: 0.8, msg: '海神收下碎片，出手留了情' } : { hp: 1.1, msg: '海神的潮水全力湧來' };
  Q.add({ id: 'c10_s_shion', ch: 10, title: '汐音的母親', desc: '汐音想知道母親被帶走那天的事。', reward: { exp: 420, item: [12, 3] },
    giver: { map: 'W_R10_01', at: 'west_arrival', dx: 160, u: 'n_migiwae', name: '汀江', pid: 'migiwae', need: () => F().ch10, lines: G.LN('c10_s_shion.1') },
    steps: [{ t: 'talk', map: 'T_ashihomura', at: 'center', dx: 120, u: 'n_p_otoku', name: '阿德婆婆', pid: 'otoku', text: '回共岸問阿德婆婆', lines: G.LN('c10_s_shion.2') },
      { t: 'talk', map: 'W_R10_05', at: 'center', dx: -100, u: null, name: '汐音', pid: 'shion', text: '在珊瑚海灘和汐音說話', lines: G.LN('c10_s_shion.3') }] });
  Q.add({ id: 'c10_s_salt', ch: 10, title: '運鹽', desc: '漁港的鹽要運到營地。', reward: { gold: 300, exp: 300 },
    giver: { map: 'W_R10_01', at: 'east_arrival', dx: -160, u: 'n_handcart_porter', name: '拉車的太助', pid: 'tasuke', lines: G.LN('c10_s_salt.1') },
    /* r3.796.0：太助拉著鹽車真的走過古道；山賊先在前面攔路、再從兩側包抄（第二次帶山賊頭）（356 convoy） */
    steps: [{ t: 'fn', map: 'Q_road_rice', at: 'center', text: '經稻田古道，清除山賊', run: (q, done) => { if (!G.QSTAGE) return done();
        G.QSTAGE.convoy({ map: 'Q_road_rice', path: ['west_arrival', 'center', 'east_arrival'], speed: 0.62, title: '護送鹽車', sub: '山賊盯上鹽了', barLabel: '鹽車安危', failTitle: '鹽車被搶了', hitOrb: ['x2_core', 'fx_dust'],
          members: [{ u: 'n_handcart_porter', name: '拉車的太助', pid: 'tasuke', off: 0, dy: 8, lead: 1 }, { u: 'n_t_human_carrier', name: '漁港的人', off: 0.8, dy: -12 }],
          ambush: [{ at: 0.3, foes: ['nobushi'], n: 4, side: 'front', title: '山賊攔路', sub: '要鹽還是要命' }, { at: 0.68, foes: ['nobushi', 'bandit_leader'], n: 4, elite: 1, title: '山賊頭', sub: '從兩側包過來' }],
          lines: { start: '走、走吧。車輪有點歪，慢慢來。', wait: '大俠，等等我！車太重了！', low: '鹽袋破了一個口！', end: '……過了！前面就是營地！' } }, done); } },
      { t: 'talk', map: 'T_akebi', at: 'center', u: 'n_mohei', name: '茂兵衛爺', pid: 'mohei', text: '把鹽送到營地', lines: G.LN('c10_s_salt.2') }] });
  Q.add({ id: 'c10_after', ch: 10, main: true, postBoss: true, silent: true, title: '後日談・潮', need: () => F().boss_W_R10_07, reward: { exp: 320 },
    steps: [{ t: 'cut', map: 'W_R10_01', lines: [...G.LN('c10_after.1'), ...丸('……海神也喜歡小雪。')] }],
    done() { if (!F().join_ibaraki) Q.join('ibaraki'); } });
  Q.add({ id: 'c10_b_fest', ch: 10, boss: true, postBoss: true, title: '潮汐祭', desc: '海神要漁港重辦潮汐祭。', reward: { gold: 380, exp: 400, mat: { jade: 3 } },
    giver: { map: 'W_R10_04', at: 'center', u: 'n_migiwae', name: '汀江', pid: 'migiwae', need: () => F().boss_W_R10_07, lines: G.LN('c10_b_fest.1') },
    steps: [{ t: 'talk', map: 'hub_city', at: 'center', dx: 120, dy: -50, u: 'n_hanasumi', name: '花澄', pid: 'hanasumi', text: '請花澄來跳舞', lines: G.LN('c10_b_fest.2') },
      { t: 'fn', _si: 1, map: 'W_R10_04', text: '和漁港的人一起佈置會場', run: fest10a, spots: [{ at: 'west_arrival', dx: 140, label: '燈籠' }, { at: 'center', label: '燈籠' }, { at: 'east_arrival', dx: -140, label: '燈籠' }], lines: [] },
      { t: 'fn', _si: 2, map: 'W_R10_04', text: '潮汐祭的晚上', run: fest10b, lines: G.LN('c10_b_fest.3') }] });
  { const q = Q.by && Q.by.c10_b_fest; if (q) q.mig = { v: 1, m: [0, 1, 2] }; }
  /* 潮汐祭：白天大家一起佈置（扶柱子搭攤子、擺供品、點燈、抬矢倉）→ 晚上逛攤子 → 神轎進場 → 花澄跳舞、海神上岸來看 → 放水燈、煙火 */
  const FO = n => 'a/p/objs/obj_fest_' + n + '.webp';
  const FEST10 = { shrine: [285, 474], yag: [836, 520], fish: [1500, 512], dango: [1300, 508], gold: [1130, 512], mask: [560, 508], lamp: [[90, 500], [430, 492], [690, 500], [985, 500], [1215, 496], [1410, 496], [1610, 500]], nob: [[180, 600], [1580, 620]] };
  const don = (r, g) => { const X = G.SFX; if (X && X.play) try { X.play('boom', { rate: r || 1.5, g: g || 0.5, fixed: 1, gap: 0.05 }); } catch (x) {} };
  /* 佈置好的東西擺出來：k＝哪幾樣 */
  const put10 = (S, k) => { const P = FEST10, o = {}; if (k.fish) o.fish = S.prop(FO('fish'), P.fish[0], P.fish[1], { wk: 1.75 }); if (k.dango) { o.dango = S.prop(FO('dango_stall' + (k.on ? '_on' : '')), P.dango[0], P.dango[1], { wk: 1.6 }); o.gold = S.prop(FO('goldfish'), P.gold[0], P.gold[1], { wk: 1.2 }); } if (k.mask) o.mask = S.prop(FO('mask_stall' + (k.on ? '_on' : '')), P.mask[0], P.mask[1], { wk: 1.6 });
    if (k.yag) o.yag = S.prop(FO('yagura' + (k.on ? '_on' : '')), P.yag[0], P.yag[1], { wk: 2.3 }); if (k.lamp) o.lamp = P.lamp.map(([x, y]) => S.prop(FO('lantern'), x, y, { wk: 0.36 })); if (k.nob) P.nob.forEach(([x, y]) => S.prop(FO('nobori'), x, y, { wk: 0.75 })); return o; };
  const crowd = (S, L) => L.map(([u, x, y, f, k]) => S.pet(u, x, y, k || 1, { act: u === 'n_ep_fisher' ? 'talk' : 'dialogue', face: f }));
  const MAN = 'n_t_human_carrier', WMN = 'n_t_human_townswoman', OLD = 'n_t_human_elder';
  function fest10a(q, done) { SCENE(q, done, S => { const H = G.H, P = FEST10, sp = q.steps.find(s => s._si === 1).spots, got = {}; S.noTide(); S.empty(); S.here('漁夫', '大嬸', '汀江'); H.x = 330; H.y = 640; H.face = 1; put10(S, { nob: 1 });
      const mi = S.who('n_migiwae', '汀江', 430, 640, { pid: 'migiwae', face: -1 }); S.pet(MAN, 1010, 690, 1, { act: 'dialogue', face: 1 }); S.prop('a/p/objs/obj_dock_crate.webp', 1064, 694, { wk: 0.6 });
      const n4 = () => ['stall', 'food', 'offer', 'lamp'].filter(k => got[k]).length, step = k => { got[k] = 1; const n = n4(); S.z.note = n < 4 ? '佈置　' + n + '／4' : ''; if (n === 4) S.later(40, lift); };
      const pop = (x, y, f) => { S.smoke(x, y, 2.2); G.SC.shake = 4; don(1.1, 0.4); S.later(8, f); };
      const tasks = () => { S.z.note = '佈置　0／4';
        const fi = S.pet('n_ep_fisher', P.fish[0] - 96, P.fish[1] + 34, 1, { act: 'idle', face: -1 }); S.pt('a', P.fish[0] - 40, P.fish[1] + 50, '漁夫', () => { S.rm('a'); S.say([...G.LN('54_story_c.8'), ...蒼('好。……往左一點。')], () => pop(P.fish[0], P.fish[1], () => { put10(S, { fish: 1 }); fi.face = 1; S.later(20, () => S.say(G.LN('54_story_c.9'), () => step('stall'))); })); }, { obj: null, kind: 'talk', free: 1 });
        S.pet(WMN, P.dango[0] - 70, P.dango[1] + 40, 1, { act: 'dialogue', face: -1 }); S.pt('b', P.dango[0] - 20, P.dango[1] + 56, '糰子攤的大嬸', () => { S.rm('b'); S.say([...G.LN('54_story_c.10'), ...雪('三串……不，五串。祂那麼大。'), ...G.LN('54_story_c.11')], () => pop(P.dango[0], P.dango[1], () => { put10(S, { dango: 1 }); S.later(16, () => pop(P.mask[0], P.mask[1], () => { put10(S, { mask: 1 }); step('food'); })); })); }, { obj: null, kind: 'talk', free: 1 });
        S.pt('c', P.shrine[0], P.shrine[1] + 22, '海神的小神社', () => { S.rm('c'); S.prop(OBJ('banquet_food_tray'), P.shrine[0] + 2, P.shrine[1] - 14, { wk: 0.42 }); S.say([...蒼('魚、米、鹽。這樣夠嗎？'), ...G.LN('54_story_c.12'), ...雪('今年就放魚和米。海神大人說要辦祭典，可沒說要別的。'), ...G.LN('54_story_c.13')], () => step('offer')); }, { obj: null, free: 1 });
        /* 點燈：從第一盞開始，一盞接一盞亮過去 */
        P.lamp.forEach(([x, y]) => S.prop(FO('lantern'), x, y, { wk: 0.36 })); let li = 0; const seg = [[0, 1], [2, 3, 4], [5, 6]], at = [430, 836, 1410]; const next = () => S.pt('d', at[li], 520, '燈籠', () => { S.rm('d'); const k = li++; S.say(k ? [] : Lx(Q.sl(q, 1))().filter(l => l.who), () => { seg[k].forEach((j, i) => S.later(8 + i * 22, () => { const [x, y] = P.lamp[j]; S.lamp([x, y - HHY(y) * 0.95], 1.5, 0.55); S.fx('fx_common', 'skill_light_glyph_a', { x, y: y - HHY(y) * 0.95, size: HHY(y) * 0.8, by: 'w', tpf: 3, add: 1, a: 0.7 }); don(2.2, 0.18); })); S.later(20 + seg[k].length * 22, () => S.say(sp[k].lines || [], () => (li < 3 ? next() : step('lamp')))); }); }, { obj: null, free: 1 }); next(); };
      const lift = () => { S.cam(P.yag[0], P.yag[1] - 10); S.walk(mi, 716, 566, () => S.face(mi, 1), 3); S.pet(MAN, 930, 560, 1, { act: 'dialogue', face: -1 }); S.pet('n_ep_fisher', 770, 556, 1, { act: 'idle', face: 1 }); S.later(30, () => S.say([...G.LN('54_story_c.14'), ...蒼('數到三。'), ...G.LN('54_story_c.15')], () => { let k = 0; const f = S.every(() => { if (++k % 14 === 1) { G.SC.shake = 5; S.fx('x2_core', 'fx_dust', { x: P.yag[0] + (Math.random() - 0.5) * 160, y: P.yag[1] + 6, size: HHY(P.yag[1]) * 1.6, by: 'w', anc: 'b', tpf: 3 }); don(0.9, 0.5); } if (k < 46) return; S.off(f); put10(S, { yag: 1 }); S.smoke(P.yag[0], P.yag[1], 3.4);
          S.later(30, () => S.say(G.LN('54_story_c.16'), () => { S.end(); G.HUB.travel(0, '天黑了。海邊傳來一聲一聲的鼓……', [], 'W_R10_04'); })); }); })); };
      S.later(20, () => S.say([...G.LN('54_story_c.17'), ...蒼('先做哪一個？'), ...G.LN('54_story_c.18')], tasks)); }); }
  function fest10b(q, done) { SCENE(q, done, S => { const H = G.H, P = FEST10; S.noTide(); S.empty(); S.here('漁夫', '大嬸', '汀江', '花澄', '綿津見'); S.sky({ night: 1 }); H.x = 330; H.y = 610; H.face = 1; put10(S, { fish: 1, dango: 1, mask: 1, yag: 1, lamp: 1, nob: 1, on: 1 });
      const NL = [], glow = (at, r9, h, a, c) => NL.push({ at: typeof at === 'function' ? at : () => at, r: r9, h: h || 0.9, a: a || 0.5, c: c || '255,176,92' }); G.MAPFX.lamps = () => NL.map(q => { const p = q.at(); return { x: p[0], y: p[1], r: q.r, h: q.h, a: q.a, c: q.c }; }); S.onEnd(() => { G.MAPFX.lamps = null; });   /* 燈光畫在夜色上面，才會真的亮 */
      for (const p of P.lamp) glow(p, 84, 0.95, 0.5); for (const p of [P.dango, P.mask, P.fish, P.gold]) glow([p[0], p[1] + 14], 130, 0.8, 0.38); glow([P.yag[0], P.yag[1] + 10], 170, 2, 0.4); glow([P.shrine[0], P.shrine[1] + 10], 110, 0.7, 0.36); S.prop(OBJ('banquet_food_tray'), P.shrine[0] + 2, P.shrine[1] - 14, { wk: 0.42 });
      /* 來看祭典的人：站著聊的、走來走去的 */
      crowd(S, [[WMN, 632, 548, -1], [OLD, 676, 560, -1], [MAN, 1046, 552, 1], [WMN, 1372, 540, -1], ['n_ep_fisher', 1424, 548, 1], [MAN, 1584, 552, -1], [OLD, 206, 528, 1], [WMN, 368, 530, -1], ['n_ep_fisher', 1196, 546, -1]]);
      const mi = S.who('n_migiwae', '汀江', 470, 548, { pid: 'migiwae', face: -1 });
      const kids = ['n_renta', 'n_yuzukichi'].slice(0, 1).map((u, i) => S.pet(u, 980 + i * 60, 640, 0.72, { st: 'walk' })); const run = (n, a, b) => { n.st = 'walk'; n.face = b[0] > n.x ? 1 : -1; S.go(n, b[0], b[1], () => run(n, b, a), 1.7); }; kids.forEach((n, i) => run(n, [980, 640], [1420, 652]));
      [[MAN, 1500, 690, 480], [WMN, 200, 668, 1240], [MAN, 700, 716, 1380]].forEach(([u, x, y, x1]) => { const n = S.pet(u, x, y, 1, { st: 'walk' }); run(n, [x, y], [x1, y + 10]); });
      const beat = { on: 0, n: 0 }; S.every(() => { if (!beat.on) return; const p = S.t % beat.on; if (p === 0) { don(1.35, 0.55); G.SC.shake = Math.max(G.SC.shake || 0, 1.6); } else if (p === Math.round(beat.on * 0.5) || p === Math.round(beat.on * 0.66)) don(2.1, 0.28); });
      /* ---- 一、逛攤子 ---- */
      let seen = 0; const one = () => { S.z.note = ++seen < 3 ? '逛攤子　' + seen + '／3' : ''; if (seen === 3) S.later(40, parade); };
      const stroll = () => { S.z.note = '逛攤子　0／3'; beat.on = 96;
        S.pt('a', P.dango[0] - 10, P.dango[1] + 56, '糰子', () => { S.rm('a'); S.say([...G.LN('54_story_c.19'), ...雪('白丸，這串是你的。'), ...丸('……我又沒說要。'), ...雪('那我吃掉囉？'), ...丸('放下。')], one); }, { obj: null, free: 1 });
        S.pt('b', P.gold[0], P.gold[1] + 54, '撈金魚', () => { S.rm('b'); S.ask([...G.LN('54_story_c.20'), ...雪('蒼真，那隻紅的，尾巴好長。')], [['慢慢靠過去', [], 1], ['一下子撈起來', [], 2]], v => S.say(v === 1 ? [...G.LN('54_story_c.21'), ...雪('啊……牠還回頭看你。'), ...蒼('牠在笑我。')] : [...G.LN('54_story_c.22'), ...雪('撈到了！……好漂亮。'), ...蒼('看過就好，放回去吧。牠在大盆子裡比較舒服。')], one)); }, { obj: null, free: 1 });
        S.pt('c', P.mask[0], P.mask[1] + 54, '面具', () => { S.rm('c'); S.say([...雪('（戴上狐狸面具）猜猜我是誰？'), ...蒼('小雪。'), ...雪('……你猜太快了。'), ...蒼('要我重猜嗎？'), ...雪('要。這次想久一點。')], one); }, { obj: null, free: 1 }); };
      /* ---- 二、神轎進場 ---- */
      const parade = () => { const my = 636, M = S.prop(FO('mikoshi'), -150, my, { wk: 2.1, }), C = [[-1, 12], [-0.62, 16], [0.62, 16], [1, 12], [-0.8, -14], [0.8, -14]].map(([dx, dy]) => Object.assign(S.pet(MAN, -150, my + dy, 1.02, { st: 'walk', face: 1 }), { _dx: dx, _dy: dy })); let go = 1; beat.on = 48;
        glow(() => [M.x, my], 130, 1.1, 0.32); S.every(() => { const k = HHY(my), up = go ? Math.abs(Math.sin(S.t * 0.13)) * k * 0.08 : 0; M.bob = -k * 0.42 - up; for (const n of C) { n.x = M.x + n._dx * k * 1.02; n.y = my + n._dy; if (go) n.st = 'walk'; } });
        S.cam(420, 560); S.go(M, 280, my, () => S.say(G.LN('54_story_c.23'), () => { S.cam(); S.z.note = '跟著神轎走'; let sh = 0; const f = S.every(() => { if (++sh % 120 === 30) { const L = ['嘿咻！', '再高一點！', '海神大人，看這邊！', '嘿咻！嘿咻！']; G.NUMS.push({ x: M.x, y: my - HHY(my) * 1.9, v: L[(sh / 120 | 0) % L.length], t: 0, col: '#ffe2a0' }); } });
          S.lead(M, [[620, my], [990, my]], { spd: 1.35, far: 3.4 }, () => { go = 0; S.off(f); S.z.note = ''; C.forEach(n => { n.st = 'idle'; n.act = 'dialogue'; }); G.SC.shake = 7; don(0.85, 0.8); beat.on = 0; S.later(40, dance); }); }), 2.2); };
      /* ---- 三、花澄的舞、海神上岸 ---- */
      const dance = () => { S.walk(mi, 600, 560, () => S.face(mi, 1), 2.4); const hx = 700, hy = 600, hn = S.pet('n_hanasumi', 470, hy, 1, { st: 'walk', face: 1 }); S.cam(720, 560);
        S.go(hn, hx, hy, () => { hn.st = 'idle'; hn.act = 'bow'; hn.face = 1; S.later(50, () => S.say(G.LN('54_story_c.24'), () => { hn.act = 'fan_dance'; beat.on = 64;
            S.every(() => { const u = S.t; if (u % 32 === 0) { const x = 120 + ((u / 32 * 260) % 1450), y = 446; S.fx('b_kappa', 'kappataisho_tide_wave', { x, y, size: HHY(y) * 1.5, by: 'w', anc: 'b', tpf: 5, a: 0.9, layer: 'g' }); } if (u % 46 === 0) try { G.spawnFx('hero_katana_sakura_fall', 0, hn.x + (Math.random() - 0.5) * 120, hy - HHY(hy) * 0.6, 1, G.SC.depth(hy) * 1.6); } catch (x) {} if (u % 90 === 0) S.fx('fx_common', 'skill_light_glyph_a', { x: hn.x, y: hy, size: HHY(hy) * 2.2, by: 'w', sy: 0.42, tpf: 5, a: 0.45, layer: 'g', add: 1 }); });
            glow(() => [hn.x, hy], 120, 0.6, 0.3, '255,206,170'); const mv = [[hx - 90, hy], [hx + 110, hy + 14], [hx, hy]]; let mi = 0; const sway = () => S.later(110, () => { const p = mv[mi++ % 3]; hn.face = p[0] > hn.x ? 1 : -1; hn.act = 'fan_dance'; S.go(hn, p[0], p[1], () => { hn.st = 'idle'; hn.act = 'fan_dance'; sway(); }, 0.9); }); sway();
            S.later(150, () => S.say(Lx(Q.sl(q, 2))().filter(l => l.who), () => S.later(60, rise))); })); }, 1.5); };
      const rise = () => { const wx = 1180, wy = 540; S.cam(980, 520); G.SC.shake = 8; don(0.7, 0.9); for (const [dx, d] of [[0, 0], [-90, 10], [90, 18]]) S.fx('b_watatsumi', 'watatsumi_pillar', { x: wx + dx, y: 470, size: HHY(470) * 2.6, by: 'h', anc: 'b', tpf: 7, delay: d });
        S.walk(mi, 1040, 566, () => S.face(mi, 1), 2.6); S.later(46, () => { S.star('綿津見', wx, wy, { face: -1 }); S.fx('b_watatsumi', 'watatsumi_whirlpool', { x: wx, y: wy + 6, size: HHY(wy) * 2.6, by: 'w', sy: 0.5, tpf: 6, layer: 'g' }); S.later(30, () => S.say([...G.LN('54_story_c.25'), ...雪('海神大人。今年只有魚、米，還有這支舞。'), ...G.LN('54_story_c.26')], () => S.later(90, () => { S.cam(); boats(); }))); }); };
      /* ---- 四、放水燈、煙火 ---- */
      const boats = () => S.say(G.LN('54_story_c.27'), () => { S.pt('t', 836, 566, '水燈', () => { S.rm('t'); S.ask([...雪('蒼真，你這盞要給誰？')], [['給沒能回來的人', [], 'gone'], ['給小雪', [], 'xue'], ['給這片海', [], 'sea']], v => S.say(v === 'gone' ? [...蒼('大家都好好的。你們可以休息了。'), ...雪('……他們一定聽得到。')] : v === 'xue' ? [...蒼('這盞是妳的。'), ...雪('我就在這裡呀。'), ...蒼('所以才放。明年也要在。'), ...雪('……嗯。')] : [...蒼('今年的魚，謝了。'), ...G.LN('54_story_c.28')], () => { F().c10fest = v; G.SAVE.markDirty(); fly(); })); }, { obj: null, free: 1 }); });
      const FWK = ['a', 'b', 'c'].map(k => S.img('a/p/objs/fx_fireworks_' + k + '.webp'));
      const fly = () => { S.cam(836, 238); beat.on = 0; S.draw('g', c => { const g = c.createLinearGradient(0, 0, 0, 300); g.addColorStop(0, 'rgba(8,10,34,.72)'); g.addColorStop(1, 'rgba(8,10,34,.12)'); c.fillStyle = g; c.fillRect(0, 0, 1672, 300); }); const T = []; for (let i = 0; i < 16; i++) S.later(i * 9, () => { const x0 = 836 + (Math.random() - 0.5) * 260, n = S.prop(FO('toro'), x0, 452, { wk: 0.4, bob: 1 }); T.push(n); const x1 = i < 12 ? 640 + (i * 97 % 400) : 200 + (i * 397 % 1300), y1 = 282 + (i * 37 % 46); glow(() => [n.x, n.y + 2], 34, 0.12, 0.6); let q = 0; S.every(() => { if (q >= 1) { n.x += Math.sin(S.t * 0.01 + i) * 0.12; return; } q = Math.min(1, q + 1 / 420); const e = q * (2 - q); n.x = x0 + (x1 - x0) * e; n.y = 452 + (y1 - 452) * e; n.wk = 0.4 - 0.12 * e; }); });
        const FL = []; let shots = 0; S.every(() => { if (S.t % 34 === 0 && shots < 26) { shots++; FL.push({ k: shots % 3, x: 610 + Math.random() * 450, y: 165 + Math.random() * 60, s: 110 + Math.random() * 110, t: 0 }); don(0.75, 0.32); } for (const f of FL) f.t++; });
        S.draw('o', c => { c.globalCompositeOperation = 'lighter'; for (const f of FL) { const im = FWK[f.k](), u = f.t / 120; if (!im || u >= 1) continue; const g = 1 - Math.pow(1 - Math.min(1, u / 0.35), 3), z = f.s * (0.25 + 0.75 * g); c.globalAlpha = u < 0.35 ? 0.6 + 0.4 * g : Math.max(0, 1 - (u - 0.35) / 0.65); c.drawImage(im, f.x - z / 2, f.y - z / 2 + u * u * z * 0.12, z, z); } });
        S.later(260, () => S.say([...雪('海上也有燈，天上也有燈。'), ...蒼('要看哪一邊？'), ...雪('……兩邊都要看。')], () => S.later(200, () => S.say(G.LN('54_story_c.29'), () => S.later(150, () => S.fade(() => { S.cam(); S.clear(); G.MAPFX && G.MAPFX.sky && G.MAPFX.sky(null); }, () => S.end())))))); };
      S.later(30, () => S.say([...雪('好多人……整個漁港的人都來了。'), ...蒼('鼓聲在城裡都聽得到吧。'), ...雪('先去看看攤子！')], stroll)); }); }
  /* 祭典過後：燈留著，矢倉也還沒拆 */
  DECO({ map: 'W_R10_04', when: () => D('c10_b_fest'), props: [[FO('yagura'), FEST10.yag[0], FEST10.yag[1], { wk: 2.3 }]].concat(FEST10.lamp.map(([x, y]) => [FO('lantern'), x, y, { wk: 0.36 }])) });

  /* ======================= 第十一章　黃泉 ======================= */
  Q.add({ id: 'c11_m1', ch: 11, main: true, title: '黑暗的城', desc: '黃泉之氣漫進了兩岸城。', reward: { exp: 460, gold: 340 }, need: () => F().ch11,
    steps: [{ t: 'gather', map: 'hub_city', text: '安撫躲在屋裡的居民', spots: [{ at: 'west_arrival', dx: 200, label: '梅乃婆婆的家', lines: [...G.LN('c11_m1.1'), ...蒼('門窗關好。天會亮的。')] }, { at: 'center', dx: 200, label: '砂狐的攤子', lines: G.LN('c11_m1.2') }, { at: 'gate', label: '奉行所', lines: G.LN('c11_m1.3') }] },
      { t: 'talk', map: 'W_R11_01', at: 'center', u: null, name: '小雪', pid: 'xue', text: '在傳聲石窟與小雪會合', lines: [...雪('這裡……是亡者留下聲音的地方。'), ...雪('仔細聽。')] }] });
  /* r3.847.0：避難所的夜——五頂帳篷、三份藥。先看過五頂再決定給誰，給出去就不能拿回來（F().c11med）；拿到藥的人，守神社那一戰會出來幫忙（190） */
  const MED = Q.MED11 = { yuzu: ['柚吉', 'n_yuzukichi', 0.66, 655, 535, G.LN('54_story_c.30'), G.LN('54_story_c.31'), G.LN('54_story_c.32')],
    sahei: ['佐平', 'n_t_human_guard', 0.95, 725, 440, G.LN('54_story_c.33'), G.LN('54_story_c.34'), G.LN('54_story_c.35')],
    kuma: ['熊五郎', 'n_t_human_carrier', 1.02, 520, 668, G.LN('54_story_c.36'), G.LN('54_story_c.37'), G.LN('54_story_c.38')],
    gin: ['阿銀', 'n_hayano', 0.92, 1130, 560, G.LN('54_story_c.39'), G.LN('54_story_c.40'), G.LN('54_story_c.41')],
    gen: ['源爺', 'n_gen', 0.92, 1080, 672, [...G.LN('54_story_c.42'), ...雪('沒有人活夠了。')], G.LN('54_story_c.43'), G.LN('54_story_c.44')] };
  const TENT = OBJ('tent_umeno'), LIE = k => { const m = MED[k]; return [m[1], m[3] - 34, m[4] + 26, m[2], { rot: 1.45, noSh: 1, face: 1, act: 'dialogue' }]; };
  Q.refuge11 = (q, done) => SCENE(q, done, S => { const H = G.H, IDS = Object.keys(MED), med = {}, sp = q.steps[0].spots; let seen = 0, left = 3, side = 0, fin = 0; H.x = 830; H.y = 566; H.face = 1; S.empty();   /* 鳥居的橫樑蓋住 y 580～690，人不要站在那裡 */
      const P = {}; for (const k of IDS) { const m = MED[k]; S.prop(TENT, m[3], m[4], { wk: 1.55 }); P[k] = S.pet(...LIE(k)); } S.who('n_umeno', '梅乃婆婆', MED.yuzu[3] + 62, MED.yuzu[4] + 22, { pid: 'umeno', face: -1 }); S.prop('a/p/objs/obj_war_drum.webp', MED.gin[3] + 84, MED.gin[4] + 10, { wk: 0.42 });
      S.prop(OBJ('medicine_chest'), 930, 548, { wk: 0.75 }); const tray = S.prop(OBJ('medicine_tray'), 1000, 552, { wk: 0.5 }), hoan = S.who('n_hoan', '蓬庵', 962, 530, { pid: 'hoan', face: -1 });
      S.prop(OBJ('ledger_desk'), 968, 478, { wk: 0.8 }); S.who('n_fumiya', '文也', 1018, 486, { pid: 'fumiya', face: -1 }); S.who('n_kagetsuna', '景綱', 850, 470, { pid: 'kagetsuna', face: 1 });
      const over = () => { if (left <= 0 && side >= 2 && fin === 2) { fin = 3; S.later(20, () => { S.end(); G.STORY.later(2, () => G.QSTAGE.decoRe('hub_shrine')); }); } };
      const talk = (id, x, y, n, i) => S.pt(id, x, y, n, () => { S.rm(id); S.say(Lx(sp[i].lines), () => { side++; over(); }); }, { obj: null, kind: 'talk', free: 1 }); talk('f', 1018, 502, '文也的帳冊', 1); talk('k', 850, 486, '景綱', 2);
      const tent = (k, f) => { const m = MED[k]; S.pt('t' + k, m[3], m[4] + 30, m[0] + '的帳篷', f, { obj: null, free: 1 }); };
      const share = () => { S.z.note = '還有 3 份藥'; IDS.forEach(k => tent(k, () => S.ask([], [['給' + MED[k][0] + '一份藥', [], 1], ['再想想', [], 0]], v => { if (!v) return; S.rm('t' + k); med[k] = 1; left--; const n = P[k]; S.z.note = left ? '還有 ' + left + ' 份藥' : ''; if (!left) S.drop(tray); S.fx('fx_seal_big', 'mend', { x: n.x + 30, y: n.y - 16, size: HHY(n.y) * 1.3, by: 'w', tpf: 3, add: 1 });
          S.later(20, () => S.say(MED[k][6], () => { if (left > 0 || fin) return; fin = 1; IDS.forEach(j => S.rm('t' + j)); last(IDS.filter(j => !med[j])); })); }))); };
      const last = L => { const k = L.shift(); if (!k) { S.cam(); S.act(hoan, n => { n.x = H.x + 90; n.y = H.y; n.face = -1; }); H.face = 1; return S.say([...G.LN('54_story_c.45'), ...蒼('……分完了。'), ...雪('（看著剩下的兩頂帳篷）今晚，我去那兩頂坐著。'), ...G.LN('54_story_c.46')], () => { F().c11med = med; G.SAVE.markDirty(); fin = 2; over(); if (fin === 2) G.UI.toast('再去看看景綱和文也'); }); } S.cam(MED[k][3], MED[k][4]); S.later(46, () => S.say(MED[k][7], () => last(L))); };
      S.later(20, () => S.say(Q.sl(q, 0), () => S.pt('h', 962, 552, '蓬庵', () => { S.rm('h'); S.say([...G.LN('54_story_c.47'), ...蒼('有五頂帳篷亮著燈。'), ...G.LN('54_story_c.48')], () => IDS.forEach(k => tent(k, () => { S.rm('t' + k); S.say(MED[k][5], () => { if (++seen === 5) S.later(16, () => { G.UI.toast('決定把藥給誰'); share(); }); }); }))); }, { obj: null, kind: 'talk', free: 1 }))); });
  /* 茂兵衛爺找到地圖 → 夜深了，小雪的帳篷空著 → 景綱說她去了後山 → 白丸帶路 */
  Q.seek11 = (q, done) => SCENE(q, done, S => { const H = G.H, RL = Q.by.c11_s_relic, mo = S.who('n_mohei', '茂兵衛爺', H.x + 230, H.y - 10, { pid: 'mohei', face: -1 }); S.walk(mo, H.x + 84, H.y, () => S.say([...((RL.giver.lines && (typeof RL.giver.lines === 'function' ? RL.giver.lines() : RL.giver.lines)) || []), ...蒼('天亮了我陪妳去。今晚先睡一下。'), ...雪('……好。')], night), 1.5);
      const night = () => S.fade(() => { S.sky({ night: 1 }); S.gone(mo); S.hide('小雪', '景綱', '綾小路景綱'); H.x = 830; H.y = 566; H.face = 1; }, () => S.say(G.LN('54_story_c.49'), () => { const k = Object.keys(MED).find(k => !(F().c11med || {})[k]) || 'gen', m = MED[k]; S.prop(OBJ('lantern_pole_on'), m[3] - 58, m[4] - 2, { wk: 0.42 }); if (G.MAPFX) { G.MAPFX.lamps = () => [{ x: m[3] - 40, y: m[4], r: 105, h: 0.8, a: 0.55, c: '255,176,92' }]; S.onEnd(() => { G.MAPFX.lamps = null; }); }
        S.pt('x', m[3], m[4] + 30, '亮著燈的帳篷', () => { S.rm('x'); S.say([nar('（' + m[0] + '睡著了。剛才還坐在旁邊的小雪，不見了。）')], () => { const ka = S.who('n_kagetsuna', '景綱', H.x + 210, H.y + 6, { pid: 'kagetsuna', face: -1 }); S.walk(ka, H.x + 78, H.y + 6, () => S.say([...G.LN('54_story_c.50'), ...蒼('她沒有叫我？'), ...G.LN('54_story_c.51'), ...丸('我知道她去哪裡。跟我來。')], () => S.end()), 1.7); }); }, { obj: null, free: 1 }); })); });
  if (G.XUE) G.XUE.away = () => { const s = (G.SAVE.data.qs || {}).c11_m1; return !!s && !s.done && s.s === 3; };   /* 她先去了後山，不在身邊 */
  /* 分完藥以後：拿到藥的站起來了，沒拿到的還躺著；守完神社以後，大家都起來了 */
  DECO({ map: 'hub_shrine', when: () => !!F().c11med && !!(G.MAPART && G.MAPART.refugeNow()) && !(Q.active('c11_def') || (D('c11_after') && !D('c11_def'))), props: Object.keys(MED).map(k => [TENT, MED[k][3], MED[k][4], { wk: 1.55 }]),
    get pets() { const m = F().c11med || {}; return D('c11_def') ? [] : Object.keys(MED).filter(k => !m[k]).map(LIE); },
    get who() { const m = F().c11med || {}, L = { yuzu: ['婆婆煮的粥，我喝了兩碗。', '小黑一定在等我。'], sahei: ['弓拿得起來了。箭我自己削。', '下次他們再來，我在屋頂上。'], kuma: ['腳？好了！哪台車要推？', '那碗藥真的很苦。'], gin: ['聽得到嗎？我的聲音。', '鼓我擦過了。隨時可以打。'], gen: ['燈我天天點著。', '年輕人，吃飽沒有？'] };
      return Object.keys(MED).filter(k => m[k] || D('c11_def')).map(k => [MED[k][1], MED[k][0], MED[k][3] + 60, MED[k][4] + 30, L[k], { face: -1, pid: k === 'yuzu' ? 'yuzukichi' : undefined }]); } });
  /* r3.847.0：黃泉吊橋——霧裡三個聲音，走向叫你「別過來」的那一個；走錯被霧裡的手推回橋頭。橋的那頭是蒼真的祖先（先不說破） */
  function bridge11(q, done) { SCENE(q, done, S => { const H = G.H, HEAD = [190, 640]; H.x = HEAD[0]; H.y = HEAD[1]; H.face = 1; let bad = 0;
      const mist = (x, y, k, a) => S.fx('x2_core', 'fx_smoke', { x, y, size: HHY(y) * k, by: 'w', tpf: 11, a, tint: '205,212,222', at: u => [x - u * 0.7, y - u * 0.1, 0] });
      S.every(() => { if (S.t % 7 === 0) mist(H.x - 380 + Math.random() * 1050, 450 + Math.random() * 350, 4.2 + Math.random() * 2.2, 0.5); });
      S.draw('o', c => { const d = [1, -1]; for (const k of d) { const x0 = H.x + k * 150, x1 = H.x + k * 520, g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, 'rgba(198,206,218,0)'); g.addColorStop(1, 'rgba(198,206,218,.62)'); c.fillStyle = g; c.fillRect(Math.min(x0, x0 + k * 1400), 380, 1400, 560); } });   /* 走近才看得清 */
      const shade = (x, y) => S.pet('w_katana', x, y, 1, { dye: '#1b2230', a: 0, noSh: 1, face: 1 });
      const R9 = [{ x: 640, L: ['英雄大人！救救我！快過來！', '蒼真，大家都在這裡。快過來。', '……走慢一點。前面的木板斷了。'], ok: 2 }, { x: 1090, L: ['蒼真！小雪掉下去了！快過來！', '刀別握那麼緊。手會酸。', '我知道你的刀叫什麼名字。過來，我告訴你。'], ok: 1 }], Y = [545, 640, 738], NM = ['左邊的聲音', '中間的聲音', '右邊的聲音'];
      const round = i => { const r = R9[i], W = Y.map(y => S.pet('n_t_human_carrier', r.x, y, 0.98, { dye: '#232a38', a: 0, noSh: 1, face: -1 })); let on = 0, off = 0; const f = S.every(() => { for (const n of W) n.a += ((off ? 0 : 0.7) - n.a) * 0.05; if (on || !S.near(r.x - 150, 640, 1.9)) return; on = 1;
          S.say(Lx(...r.L.map((t, k) => [say(NM[k], t), i === 1 && k === 0 ? 雪('（就站在旁邊）……我在這裡啊。') : null])), () => Y.forEach((y, k) => S.pt('v' + k, r.x, y, NM[k], () => { Y.forEach((_, j) => S.rm('v' + j)); off = 1; if (k === r.ok) { S.smoke(r.x, y, 1.6); S.later(30, () => { S.off(f); W.forEach(n => S.drop(n)); i ? across() : round(1); }); return; }
              /* 走錯：霧裡伸出手 */
              bad++; for (let h = 0; h < 7; h++) { const x = H.x - 90 + Math.random() * 190, yy = Math.min(752, Math.max(530, H.y - 60 + Math.random() * 130)); S.fx('b_gd_hel', 'hel_fx_dead_hand', { x, y: yy, size: HHY(yy) * (0.8 + Math.random() * 0.5), by: 'w', anc: 'b', tpf: 5, delay: h * 5 }); } G.SC.shake = 6;
              S.later(46, () => S.say(G.LN('54_story_c.52'), () => S.fade(() => { S.off(f); W.forEach(n => S.drop(n)); H.x = HEAD[0]; H.y = HEAD[1]; H.face = 1; }, () => { round(i); const L = Lx(bad === 1 ? ifp('shiro', '……別聽他叫你什麼。聽他要你做什麼。') : null)(); if (L.length) S.say(L); }))); }, { obj: null, free: 1, kind: 'look' }))); }); };
      const across = () => { const g = shade(1440, 640); let on = 0, off = 0; const f = S.every(() => { g.a += ((off ? 0 : 0.85) - g.a) * 0.05; if (on || !S.near(1330, 640, 1.7)) return; on = 1; S.say(G.LN('54_story_c.53'), () => { off = 1; mist(1440, 620, 3, 0.7); S.later(40, () => S.say(Lx(nar('（背影不見了。）'), 丸('……鐵，雨水，還有松脂。'), 蒼('你認識他？'), 丸(D('hs_3') ? '嗯。……這次，他趕上了。' : '……很久以前的味道。算了。'), 雪('那些假的，全都叫你過去。只有他，叫你別過去。')), () => S.end())); }); }); };
      S.pets = G.ANIM.load('b_gd_hel').catch(() => {}); round(0); }); }
  Q.add({ id: 'c11_m2', ch: 11, main: true, after: 'c11_m1', title: '亡者的聲音', desc: '石室裡，迴盪著許多熟悉的聲音。', reward: { exp: 460, gold: 340 },
    steps: [{ t: 'gather', _si: 0, map: 'W_R11_01', text: '聆聽石室裡的回聲', spots: [
      { at: 'west_arrival', dx: 160, label: '回聲', lines: () => [C('c5_truth') === 'silence' && !Q.isDone('c6_s_record') ? say('回聲', '「……我沒偷。」——是權太的聲音。他死在了牢裡。') : say('回聲', '「三十年的火……總算交給下一代了。」——是炭里老爐守的聲音。')] },
      { at: 'center', label: '回聲', lines: G.LN('c11_m2.1') },
      { at: 'east_arrival', dx: -160, label: '回聲', lines: [...G.LN('c11_m2.2'), ...雪('……這個聲音，是道摩。'), ...丸('三百年前的道摩。')] }] },
      { t: 'fn', _si: 'n1', map: 'W_R11_04', text: '聽著霧裡的聲音，走過黃泉吊橋', run: bridge11 }] });
  Q.add({ id: 'c11_m3', ch: 11, main: true, after: 'c11_m2', title: '最後的封印檢查', desc: '回神社後山，封印石完全碎了。', reward: { exp: 480, gold: 360 },
    steps: [{ t: 'look', map: 'Q_field_seal_forest', at: [1180, 452], label: '碎裂的封印石', text: '和小雪做最後一次封印檢查', lines: () => [...雪('（小雪的手放在碎石上，碎石發出微弱的光。）', '……還有最後一點力量。', '蒼真，我要把它帶下去。黃泉的門，要用這個關上。'), Q.xue() >= 4 ? say('xue', '不管發生什麼，你都會在我旁邊吧？') : say('xue', '……走吧。')] },
      { t: 'kill', map: 'W_R11_02', at: 'center', n: 8, foes: ['skel', 'skelred', 'skelgun'], text: '沿著黃泉崖路突破亡者', elite: '黃泉醜女' }] });
  Q.add({ id: 'c11_m4', ch: 11, main: true, after: 'c11_m3', title: '黃泉之門', desc: '門後，有一位女神在等。', reward: { exp: 260 },
    /* r3.847.0：門上只有一個小小的手印——小雪開門，守著她；鐵藏、玄朔那段（293）改在門前說 */
    steps: [{ t: 'fn', _si: 'n0', map: 'W_R11_05', text: '到黃泉之門，守著小雪開門', lines: () => [], run: (q, done) => SCENE(q, done, S => { const H = G.H, DX = 830; H.y = Math.max(H.y, 640); const L = Lx(Q.sl(q, 'n0'))(), P = L.length ? [S.pet('b_fumu_tetsuzo', Math.min(1500, H.x + 250), 690, 1.05, { face: -1 }), S.pet('b_fumu_gensaku', Math.min(1580, H.x + 340), 640, 0.98, { face: -1 })] : [], i = L.findIndex(l => /退進黑霧/.test(l.text || '')); if (P.length) S.here('鐵藏', '玄朔');
        const door = () => S.pt('d', DX, 606, '石門上的手印', () => { S.rm('d'); H.face = 1; S.say([...G.LN('c11_m4.1'), ...雪('……跟我的手一樣大。')], () => { S.fx('fx_common', 'skill_light_glyph_a', { x: DX, y: 500, size: HHY(600) * 1.7, by: 'w', tpf: 5, add: 1 }); G.SC.shake = 6; S.later(40, () => S.say([...G.LN('c11_m4.2'), ...雪('門在問我是誰。蒼真，給我一點時間！')], () =>
          S.guard({ p: [DX, 616], dur: 45, foes: ['skel', 'shikome', 'skelred'], maxN: 5, title: '小雪在開門', doneTitle: '門開了', sub: '別讓亡者靠近她', barLabel: '開門', shards: false, marks: [50], pose: 'gate_hold', lines: { 50: '我說「器」，它不開。我說「守珠者」，它也不開。', hit: '……！', near: '亡者靠近小雪了！' } }, () => { G.SC.shake = 10; S.fx('fx_common', 'skill_light_pillar_b', { x: DX, y: 600, size: HHY(600) * 3, by: 'h', anc: 'b', tpf: 4, add: 1 }); S.later(40, () => S.say([...雪('……我是小雪。'), ...G.LN('c11_m4.3')], () => S.end())); }))); }); }, { obj: null, free: 1 });
        if (!P.length) return door(); S.later(50, () => S.say(i < 0 ? L : L.slice(0, i), () => { P.forEach(n => { S.smoke(n.x, n.y, 1.6); S.drop(n); }); S.later(16, () => S.say(i < 0 ? [] : L.slice(i), door)); })); }) },
      { t: 'goto', _si: 0, map: 'W_R11_05', text: '前往黃泉之門', lines: G.LN('c11_m4.4') }] });
  Q.add({ id: 'c11_s_relic', ch: 11, title: '上一代巫女的遺物', desc: '神社後山的地底，埋著一個古老的匣子。', reward: { exp: 420 }, need: () => D('c11_m1'),
    giver: { map: 'hub_shrine', at: 'archive_stand', u: 'n_mohei', name: '茂兵衛爺', pid: 'mohei', need: () => F().ch11 && D('c11_m1'),   /* 新的順序已經併進主線（c11_m1）；只有以前沒做過、主線已經過去的存檔才由他來找你 */ lines: G.LN('c11_s_relic.1') },
    /* r3.847.0：白丸在前面帶路 → 挖出來 → 小雪決定現在看還是回神社看（第 10 章海神第二次問時你怎麼選） */
    steps: [{ t: 'fn', _si: 'n0', map: 'Q_field_seal_forest', text: '跟著白丸到後山', run: Q.relic11a = (q, done, main) => SCENE(q, done, S => { const RL = Q.by.c11_s_relic; let xn = null; if (main) { xn = { npc: 'xue', name: '小雪', pid: 'xue', x: 1215, y: 528, face: -1, walking: false, keep: 1, hold: true, _evc: 1, _qsKeep: 1 }; S.z.props.push(xn); G.NPC.push(xn); }   /* main＝第 11 章主線：小雪半夜先來了，站在封印石前面 */
        const H = G.H, PY = G.PARTY, me = PY && PY.list && PY.list.find(p => p.id === 'shiro' && p.st !== 'down'), g = { x: H.x + 40, y: H.y - 30, face: 1, st: 'idle' }; let h = { n: g }, st = null;
        if (me) { g.x = me.x; g.y = me.y; me.led = P => { P.x = g.x; P.y = g.y; P.face = g.face; return !!g.moving; }; S.onEnd(() => { me.led = null; }); } else { st = S.star('白丸', g.x, g.y, {}); if (st.n) { h = st; S.every(() => { st.n.clip = st.n.moving ? st.n._walk : st.n._idle; }); } }
        const DIG = [1160, 540], n = h.n; S.z.dog = n; const up = [[450, 760], [452, 640], [560, 520], [800, 470], [1010, 500], [1110, 560]].filter(p => p[1] < H.y - 30 || H.x > 700 && p[0] > H.x); let said = 0; const later1 = () => { if (said++) return; S.say([...G.LN('c11_s_relic.2'), ...蒼('……你早就知道在哪裡？')]); };
        const P0 = up.map((p, k) => [p[0], p[1], 0, k === Math.min(2, up.length - 2) ? later1 : null]); S.lead(h, P0.length ? P0 : [[1110, 560]], { spd: 1.75, far: 3.6, onFar: () => G.UI.toast('白丸在前面等你') }, () => { n.face = 1; const f = S.every(() => { if (!S.near(1110, 560, 2.2)) return; S.off(f);
          S.say([...(main ? [...雪('……你們怎麼來了？'), ...蒼('帳篷裡沒看到妳。'), ...雪('我睡不著。茂兵衛爺說的那張圖，我想先來看看。'), ...蒼('下次叫我。'), ...雪('……嗯。')] : []), ...丸('她埋的時候，我在旁邊看。', '她說，別告訴下一個人。等她自己來問。', '……結果妳沒問。所以我也沒說。'), ...雪('白丸！'), ...丸('……現在妳問了。這裡。挖。')], () => S.pt('d', DIG[0], DIG[1] + 6, '白丸指的地方', () => { S.rm('d'); let k = 0; const dg = S.every(() => { if (++k % 16 === 1) { S.fx('x2_core', 'fx_dust', { x: DIG[0], y: DIG[1], size: HHY(DIG[1]) * 1.4, by: 'w', anc: 'b', tpf: 3 }); G.SC.shake = 2; } if (k < 60) return; S.off(dg); S.prop(OBJ('dug_soil'), DIG[0], DIG[1] - 6, { wk: 0.9 }); const bx = S.prop(OBJ('buried_box'), DIG[0], DIG[1] + 2, { wk: 0.55 });
            S.later(20, () => S.say(蒼('（把匣子遞給小雪）要現在看嗎？'), () => { if (C('c10_xue') !== 'ask') return S.say(雪('……回去再看。我想在有燈的地方，慢慢看。'), () => { S.drop(bx); S.end(); }); S.say(雪('現在。我不想再等有人說可以了。'), () => { S.drop(bx); S.prop(OBJ('buried_box_open'), DIG[0], DIG[1] + 2, { wk: 0.6 }); S.fx('fx_seal_big', 'mend', { x: DIG[0], y: DIG[1] - 20, size: HHY(DIG[1]) * 1.3, by: 'w', tpf: 3, add: 1 }); S.later(24, () => S.say(Q.sl(RL, 0), () => S.end())); }); })); }); }, { obj: null, free: 1 })); }); }); }) },
      { t: 'fn', _si: 0, map: 'hub_shrine', text: '回神社，在燈下打開匣子', skip: () => C('c10_xue') === 'ask', run: Q.relic11b = (q, done) => SCENE(q, done, S => { const st = (G.PLACE && G.PLACE.hub_shrine && G.PLACE.hub_shrine.xue_stand) || (G.SC.def.nodes || {}).xue_stand || [900, 470], x = st[0] + 60, y = st[1] + 40; S.prop('a/p/objs/obj_stone_lantern_on.webp', x + 60, y - 6, { wk: 0.55 }); const bx = S.prop(OBJ('buried_box'), x, y, { wk: 0.5 });
        S.pt('b', x, y + 10, '匣子', () => { S.rm('b'); S.say(G.LN('c11_s_relic.3'), () => { S.drop(bx); S.prop(OBJ('buried_box_open'), x, y, { wk: 0.55 }); S.fx('fx_seal_big', 'mend', { x, y: y - 20, size: HHY(y) * 1.3, by: 'w', tpf: 3, add: 1 }); S.later(24, () => S.say(Q.sl(Q.by.c11_s_relic, 0), () => S.end())); }); }, { obj: null, free: 1 }); }, { quiet: false }), lines: [...G.LN('c11_s_relic.4'), ...雪('……')] }] });
  Q.add({ id: 'c11_s_souls', ch: 11, title: '迷途的亡魂', desc: '城裡的亡魂找不到路。', reward: { gold: 400, exp: 420 }, need: () => D('c11_m1'),
    giver: { map: 'hub_city', at: 'center', dx: -220, dy: 30, u: 'n_hoan', name: '蓬庵', pid: 'hoan', need: () => D('c11_m1'), lines: G.LN('c11_s_souls.1') },
    steps: [{ t: 'kill', map: 'hub_city', at: 'center', n: 5, foes: ['onryo', 'aoonryo'], text: '淨化迷途的亡魂' },
      { t: 'talk', map: 'hub_city', at: 'center', dx: -220, dy: 30, u: 'n_hoan', name: '蓬庵', pid: 'hoan', text: '回報蓬庵', lines: G.LN('c11_s_souls.2') }] });
  /* 逃出黃泉（一直跑的地圖，規則在 356）：打完伊邪那美，照原路往回跑，由右往左；來的時候走過的崖路，十二張圖接成一條。
   * 黑霧撲上來的時候只能跑；霧退下去的時候，路被地上的手封住。霧裡有人叫你的名字；往回走就有手抓住你。 */
  const RNS = G.RUNMAPS = G.RUNMAPS || {}, YR = n => 'a/p/objs/yomi_rock' + n + '.webp', deadOne = (S, x, y, k) => S.fx('b_gd_hel', 'hel_fx_dead_hand', { x, y, size: HHY(y) * k, by: 'w', anc: 'b', tpf: 5 });
  RNS.Q_yomi_run = { name: '逃出黃泉', dir: -1, from: 'BG_R11_IZ01', band: [582, 846], seq: ['b', 'a', 'e', 'c', 'd', 'b', 'a', 'e', 'c', 'b', 'd', 'a'], far: 1, units: ['b_gd_hel'], out: '#f3efe6', lamps: [[90, 690, 9, 0.95], [20, 660, 5, 1], [200, 760, 6, 0.5]],
    rk: [[YR(1), 168], [YR(2), 118, 0.9]], rocks: [[1250, 640, 1], [1800, 806, 2], [2350, 730, 1], [2900, 630, 1], [3300, 800, 2], [5000, 660, 1], [5500, 800, 1], [6000, 622, 2], [6350, 740, 1], [6900, 640, 1], [7350, 812, 1], [7900, 700, 2], [8250, 630, 1], [10000, 780, 1], [10450, 640, 1], [10950, 720, 1], [11500, 812, 2], [11900, 628, 1], [12350, 760, 1], [12900, 660, 1], [13350, 806, 1], [15300, 650, 1], [15750, 790, 1], [16200, 700, 2], [16650, 628, 1], [17100, 806, 1], [17600, 720, 1], [18050, 640, 2], [18500, 800, 1]],
    gates: [[4300, ['skel', 'skel', 'skel', 'skel']], [9300, ['shikome', 'shikome', 'shikome', 'skelred']], [14500, ['skelred', 'skelred', 'skel', 'skel', 'chionryo']]], cpt: [420, 3500, 4400, 8500, 9400, 13700, 14600],
    chase: { cl: ['#1a1424', '#241a30', '#120e1a', '#2c2038', '#0e0b15'], amb: (S, x, y) => deadOne(S, x, y, 0.7 + Math.random() * 0.5), grab: (S, x, y, n, r) => G.QSTAGE.deadHands(S, x, y, n, r, [588, 842]) },
    wall: { ev: 5, hand: (S, x, y) => deadOne(S, x, y, 1 + Math.random() * 0.35) }, fall: { kind: 'drop', im: YR(1), w: 150, hit: (...a) => G.QSTAGE.rockHit(['128,120,128', '150,144,150'])(...a) },
    mates: [{ id: 'xue', npc: 'xue', name: '小雪', bk: 82, dy: 12 }], fell: ['xue', '蒼真，起來！還能跑！'], open: () => Lx(雪('……後面，有東西追來了。'), 丸('跑！')),
    start: ['別回頭', '往左跑，跑到有光的地方'], shut: ['路被封住了', '打倒擋路的鬼'], go: ['快跑！', '霧撲上來了'], bar: ['離出口還有 # 步', '擋路的還有 # 隻'],
    talk: [[2000, ['ghost', '蒼真，等等我。我跑不動了。'], ['xue', '我在這裡。……那不是我。']], [6500, ['ghost', '蒼真大人！不要丟下我們！'], ['xue', '別回頭。那些聲音，沒有腳步聲。']], [11700, ['ghost', '看我一眼就好。一眼就好。'], ['xue', '看前面！']], [17900, ['ghost', '蒼真——！'], ['xue', '有光！就在前面！']]] };
  Q.add({ id: 'c11_after', ch: 11, main: true, postBoss: true, silent: true, title: '後日談・黃泉', need: () => F().boss_W_R11_05, reward: { exp: 360 },
    steps: [{ t: 'cut', map: 'W_R11_05', lines: () => [...G.LN('c11_after.1'),
      Q.bond() >= 2 ? say('izanami', '你身邊有很多妖怪的味道。……很好。') : say('izanami', '……你身邊，妖怪的味道太少了。'), ...雪('（小雪的手，不再透明了。）'), ...G.LN('c11_after.2')] },
      { t: 'fn', _si: 'n1', map: 'W_R11_05', text: '照原路跑出黃泉', run: (q, done) => G.QSTAGE.runTo('Q_yomi_run', q, () => { done(); G.SC.trans = { t: 0, to: 'W_R11_01', at: G.D.scenes.W_R11_01.nodes.west_arrival.slice() }; }) },
      { t: 'cut', _si: 'n2', map: 'W_R11_01', lines: () => [...雪('……出來了。'), ...丸('手給我看。', '……嗯，看得見。')] }] });

  /* ======================= 第十二章　立約 ======================= */
  /* r3.847.0：出發前再跟誰多說幾句（F().c12last）；最後打大禍津日時，那個人會多一句（149） */
  const LAST = { xue: ['小雪', [...雪('蒼真，手借我一下。'), ...G.LN('54_story_c.54'), ...雪('記好了。等一下要是看不見我，就找這個大小的手。')], '手還在！你也還在！'],
    shiro: ['白丸', 丸('我守了三百年的門。', '今天不守了。門後面沒有人，都在我前面。'), '……往前走。後面有我。'],
    shion: ['汐音', [...G.LN('54_story_c.55'), ...蒼('這麼多？'), ...G.LN('54_story_c.56')], '剩四十九條了！你給我小心一點！'],
    kuzuha: ['葛葉', G.LN('54_story_c.57'), '燈還亮著。你別想賴在這裡。'],
    hayate: ['颯', [...G.LN('54_story_c.58'), ...蒼('你會飛。'), ...G.LN('54_story_c.59')], '喂！你還欠我一場賽跑！'],
    ibaraki: ['茨木', G.LN('54_story_c.60'), '命令還沒完成，不准倒！'] };
  Q.last12 = () => LAST[F().c12last] && [F().c12last, LAST[F().c12last][0], LAST[F().c12last][2]];
  function last12(q, done) { SCENE(q, done, S => { const w = F().c7wish, W = { name: ['寫了妳的名字。', '……只有名字？', '寫了兩次。'], meal: ['大家一起吃飯。', '你的願望好小喔。', '……不小。還沒實現過。'], blank: ['沒寫。', '為什麼？', '不想交給竹子。我自己去做。'] }[w], J = id => id === 'xue' || !!(G.PARTY && G.PARTY.joined && G.PARTY.joined(id));
      const pick = () => S.ask([], Object.keys(LAST).filter(J).map(id => ['跟' + LAST[id][0] + '說', LAST[id][1], id]), v => { F().c12last = v; G.SAVE.markDirty(); S.end(); });
      S.later(24, () => (W ? S.say([...雪('七夕那張短籤，你寫了什麼？'), ...蒼(W[0]), ...雪(W[1]), ...蒼(W[2])], () => S.later(20, pick)) : pick())); }, { quiet: false }); }
  Q.add({ id: 'c12_m1', ch: 12, main: true, title: '月下鳥居', desc: '最後的路上，和每位夥伴說說話。', reward: { exp: 500, gold: 400 }, need: () => F().ch12,
    steps: [{ t: 'gather', map: 'W_R12_01', text: '和夥伴們說話', spots: [
      { at: 'west_arrival', dx: 140, label: '白丸', lines: [...丸('我一開始就說了，風的味道不對。', '……現在也不對。可是我不怕了。')] },
      { at: 'center', dx: -80, label: '葛葉・颯', lines: () => [...G.LN('c12_m1.1'), D('c9_s_hayate') ? say('hayate', Q.choice('hayate_end') === 'lend' ? '師父借出去的，我今天連本帶利拿回來。' : Q.choice('hayate_end') === 'live' ? '師父沒救成的人，我替他救。而且——兩個都活著回來。' : '師父沒救成的人，我替他救。') : say('hayate', '……走吧。')] },
      { at: 'east_arrival', dx: -160, label: '汐音・茨木', lines: () => [D('c10_s_shion') ? say('shion', Q.choice('shion_end') === 'angry' ? '娘，我還在氣喔。所以妳要看到最後。' : '娘在海裡等我。我要回去告訴她，我也做到了。') : say('shion', '……我會守住小雪。'), G.PARTY && G.PARTY.joined && G.PARTY.joined('ibaraki') ? say('ibaraki', '道摩的帳，今天算清。') : say('soma', '（你想起沒有跟來的茨木。）')] }] },
      { t: 'fn', _si: 'n1', map: 'W_R12_01', text: '出發前，再跟一個人多說幾句', run: last12 }] });
  /* r3.847.0：三個地方各給誰守——F().c12post = { sky, water, road }；下一戰（月下小社）他們真的在那三邊打，立約殿前、終焉高台下也看得到 */
  const POST = () => Object.assign({ sky: 'tengu', water: 'kappa', road: 'fox' }, F().c12post || {});
  const CLAN = id => ({   /* f：[圖, 大小, 出手, 站著, 走路, 原圖朝向] */
    tengu: { who: 'tengu_elder', lead: ['n_t_tengu_elder', '天狗長者'], on: '天上的事，交給天上的。', off: '……守屋頂也是守。屋頂也在天上。', cry: '（哨聲）右邊的霧動了！', f: [['tengu', 1.0, 'attack'], ['aotengu', 0.95, 'attack']] },
    kama: { who: 'kamaitachi|鎌鼬長兄', on: '三弟說，他這次要飛在最前面。……不行。', off: '孩子交給我們。他們本來就睡在我們的屋頂下。', cry: '一陣風，三把鐮刀。', f: [['b_kama', 0.86, 'kama1_spin_left3q', 'kama1_idle_left3q', 'kama1_run_left3q', -1], ['b_kama', 0.76, 'kama2_storm_left3q', 'kama2_idle_left3q', 'kama2_run_left3q', -1], ['b_kama', 0.76, 'kama3_storm_left3q', 'kama3_idle_left3q', 'kama3_run_left3q', -1]] },
    kappa: { who: 'kappa_general', on: '水道！我閉著眼睛都會游！', off: '神社有井嗎？有？那我就守井！', cry: '來啊！來比相撲！', f: [['b_kappa', 1.2, 'kappataisho_push_right3q', 'kappataisho_idle_right3q', 'kappataisho_walk_right3q'], ['aokappa', 0.95, 'attack']] },
    fox: { who: 'fox_elder', lead: ['n_t_fox_elder', '狐族長者'], on: '狐火一路點過去。回來的時候，照著走就好。', off: '老身年紀大了。正好，陪小孩說故事。', cry: '往燈多的地方退！', f: [['yokyubi', 0.95, 'attack'], ['kitsunebi_ao', 0.6, 'attack']] },
    oni: { who: 'gonroku', on: F().oniFriend ? '好。誰敢過來，先問我的榔頭。' : '我一個人也算一族？……行。', off: F().oniFriend ? '……那我去煮飯。鬼族煮的，很大碗。' : '我修柵欄。閒不住。', cry: '一個！……兩個！……喂，別跑！', f: [['n_t_oni_veteran', 1.02, 'dialogue', 'dialogue', 'walk']].concat(F().oniFriend ? [['akaoni', 1.12, 'attack'], ['kioni', 1.05, 'attack']] : []) } })[id];
  /* 站一隊；fight＝會打：守著自己那一邊，敵人靠近就上前砍，打完走回來 */
  function squad(S, id, x, y, dir, fight) { const c = CLAN(id), L = c.f.map((f, i) => S.pet(f[0], x + dir * (i * 58 - 10), y + (i % 2 ? 40 : -12), f[1], { nat: f[5] || 1, face: dir * (f[5] || 1), act: f[3], _f: f, _i: i, ph: i * 260 })), h = c.lead ? S.who(c.lead[0], c.lead[1], x - dir * 66, y - 20, { pid: c.who, face: dir }) : { n: L[0], q: [] };
    if (!fight) return { L, h, c }; let cried = 0; for (const n of L) { n._hx = n.x; n._hy = n.y; n._cd = 40 + n._i * 30; }
    S.every(() => { for (const n of L) { const f = n._f, k = HHY(n.y), face = d => { if (Math.abs(d) > 3) n.face = Math.sign(d) * n.nat; };
          if (n._at > 0) { n._at--; if (n._at === 18 && n._tg && n._tg.hp > 0 && n._tg.st !== 'dead') { const e = n._tg, sd = Math.sign(e.x - n.x) || 1; G.damageOni(e, 1.1, false, false, { party: { face: sd } }); try { G.YSK.ELFX.go(G.H, 'cross_cut', e.x, e.y - HHY(e.y) * 0.45, {}, 26); } catch (x2) {} } if (!n._at) { n.act = f[3]; n._cd = 46 + Math.random() * 30; } continue; }
          if (n._cd > 0) n._cd--; let e = null, bd = k * 3.4; for (const q of G.E) { if (!q._qstg || q.st === 'dead' || q.hp <= 0 || q.delay > 0) continue; const d = Math.hypot(q.x - n._hx, (q.y - n._hy) * 1.3); if (d < bd) { bd = d; e = q; } }
          const tx = e ? e.x - (Math.sign(e.x - n.x) || 1) * k * 0.55 : n._hx, ty = e ? e.y + (n._i % 2 ? 8 : -8) : n._hy, dx = tx - n.x, dy = ty - n.y, d = Math.hypot(dx, dy); if (e && !cried) { cried = 1; G.UI.banner({ gonroku: '權六', kappa_general: '河童大將' }[c.who] || (c.lead ? c.lead[1] : c.who.split('|').pop()), c.cry); }
          if (d > 8) { const v = Math.min(d, 1.9 * G.SC.depth(n.y)); if (!G.goStep(n, tx, ty, v)) { n.x += dx / d * v; n.y += dy / d * v; } n.st = 'walk'; n.act = f[4] || (f[3] ? f[3] : undefined); face(dx); } else { n.st = 'idle'; n.act = f[3]; if (e) face(e.x - n.x); else n.face = dir * n.nat; }
          if (e && n._cd <= 0 && Math.hypot(e.x - n.x, (e.y - n.y) * 1.3) < k * 0.95) { n._at = 34; n._tg = e; n.act = f[2]; face(e.x - n.x); } } }); return { L, h, c }; }
  Q.post12 = (q, done) => SCENE(q, done, S => { const H = G.H, [X, Y] = [840, 500]; H.x = X - 10; H.y = Y + 72; H.face = 1; const kama = !!F().hw_reloc, put = (u, n, x, y, p) => S.who(u, n, x, y, Object.assign({ face: x < X ? 1 : -1 }, p || {}));
      S.empty(); S.prop('a/p/objs/obj_floor_map.webp', X, Y + 14, { wk: 1.5 }); for (const [x, y] of [[-68, -22], [70, -20], [-84, 20], [86, 22]]) S.prop('a/p/objs/item_onigiri_one.webp', X + x, Y + 15, { wk: 0.34, bob: y - 12 }); S.here('文也', '天狗長者', '狐族長者', '權六', '鬼鍛冶權六', '河童長者', '河童大將', '鎌鼬長兄'); S.cam(X, Y + 26);
      put('n_fumiya', '文也', X + 4, Y - 62, { pid: 'fumiya', face: 1 }); put('n_t_tengu_elder', '天狗長者', X - 172, Y - 40, { pid: 'tengu_elder' }); put('n_t_fox_elder', '狐族長者', X + 170, Y - 42, { pid: 'fox_elder' }); put('n_t_oni_veteran', '權六', X + 212, Y + 26, { pid: 'gonroku' }); put('n_t_kappa_mentor', '河童長者', X - 196, Y + 30, { pid: 'kappa_elder' }); S.pet('b_kappa', X - 120, Y + 66, 1.15, { act: 'kappataisho_idle_right3q', face: 1 }); if (kama) [0, 1, 2].forEach(i => S.pet('b_kama', X + 250 + i * 70, Y - 30 + (i % 2) * 52, i ? 0.7 : 0.82, { act: 'kama' + (i + 1) + '_idle_left3q', face: 1, ph: i * 300 }));
      const post = {}, used = {}, NAME = { tengu: '天狗', kama: '鎌鼬三兄弟', kappa: '河童', fox: '狐族', oni: F().oniFriend ? '鬼族' : '權六' }, ask = (k, t, ids, nx) => S.ask([say('fumiya', t)], ids.filter(i => !used[i]).map(i => [NAME[i], [say(CLAN(i).who, CLAN(i).on)], i]), v => { post[k] = v; used[v] = 1; nx(); });
      S.later(80, () => S.say(G.LN('54_story_c.61'), () => ask('sky', '高台上空，誰去？', kama ? ['tengu', 'kama'] : ['tengu'], () => ask('water', '水道呢？', ['kappa', 'oni'], () => ask('road', '路口呢？', ['fox', 'oni'], () => {
        F().c12post = post; G.SAVE.markDirty(); S.say(['tengu', 'kama', 'kappa', 'fox', 'oni'].filter(i => !used[i] && (i !== 'kama' || kama)).map(i => say(CLAN(i).who, CLAN(i).off)).concat([...雪('（看著地圖）以前，這種地方都只寫一個人的名字。'), ...蒼('現在寫不下了。')]), () => S.end()); }))))); });
  { const show = (map, when, P) => DECO({ map, when, get pets() { const p = POST(); return ['sky', 'water', 'road'].flatMap((k, j) => CLAN(p[k]).f.map((f, i) => [f[0], P[j][0] + P[j][2] * i * 52, P[j][1] + (i % 2 ? 34 : -10), f[1], { act: f[3], face: P[j][2] * (f[5] || 1), ph: i * 260 + j * 90 }])); }, get who() { const p = POST(); return ['sky', 'water', 'road'].map((k, j) => [CLAN(p[k]), P[j]]).filter(z => z[0].lead).map(([c, z]) => [c.lead[0], c.lead[1], z[0] - z[2] * 60, z[1] - 18, null, { pid: c.who, face: z[2] }]); },
      tick: L => { const b = !!(G.BOSS && G.BOSS.enc && !G.BOSS.enc.done); for (const n of L) n.a = Math.max(0, Math.min(1, (n.a === undefined ? 1 : n.a) + (b ? -0.04 : 0.04))); } });
    show('W_R12_04', () => D('c12_m3') && !F().boss_W_R12_04, [[210, 560, 1], [250, 730, 1], [120, 830, 1]]); show('W_R12_06', () => D('c12_m4') && !F().boss_W_R12_06, [[190, 520, 1], [230, 700, 1], [300, 800, 1]]); }
  Q.add({ id: 'c12_m2', ch: 12, main: true, after: 'c12_m1', title: '全境動員', desc: '請各地的朋友前來助陣。', reward: { exp: 500, gold: 400 },
    steps: [{ t: 'talk', map: 'W_R02_05', at: 'west_arrival', dx: 120, u: 'n_t_kappa_mentor', name: '河童長者', pid: 'kappa_elder', text: '請河童長者助陣', skip: () => Q.isDone('hw8'), lines: () => [F().kappaFriend ? say('kappa_elder', '恩人的事，就是河童的事！') : say('kappa_elder', '……哼。看在河的份上，幫你一次。')] },
      { t: 'talk', map: 'W_R03_05', at: 'center', u: 'n_t_fox_elder', name: '狐族長者', pid: 'fox_elder', text: '請狐族長者助陣', skip: () => Q.isDone('hw8'), lines: G.LN('c12_m2.1') },
      { t: 'talk', map: 'W_R04_04', at: 'center', u: 'n_t_tengu_elder', name: '天狗長者', pid: 'tengu_elder', text: '請天狗長者助陣', lines: G.LN('c12_m2.2') },
      { t: 'talk', map: 'hub_city', at: 'center', dx: 300, u: 'n_t_oni_veteran', name: '鬼鍛冶權六', pid: 'gonroku', text: '請鬼鍛冶權六助陣', lines: () => [F().oniFriend ? say('gonroku', '鬼族的刀，磨好了。酒吞大人也在山下等你。') : say('gonroku', '鬼族……還在猶豫。我一個人跟你去。')] }] });
  Q.add({ id: 'c12_m3', ch: 12, main: true, after: 'c12_m2', title: '月下小社', desc: '收回散落的寶珠之力。', reward: { exp: 520, gold: 420 },
    /* r3.796.0：守點改成真的施法（356 ritual）：小雪在陣中收回寶珠之力，進度條、碎玉飛回、敵人衝向小雪 */
    steps: [{ t: 'fn', map: 'W_R12_03', at: 'center', text: '守住月下小社，讓小雪收回寶珠之力', label: '月下小社', lines: [...雪('給我一點時間……我要把散掉的力量收回來。')],
      /* r3.847.0：你派的三隊真的守在那三邊，敵人從三個方向來 */
      run: (q, done) => SCENE(q, done, S => { const s = q.steps[0], p = POST(); squad(S, p.road, 440, 690, -1, 1); squad(S, p.water, 1230, 690, 1, 1); squad(S, p.sky, 836, 810, 1, 1); S.guard({ at: 'center', zones: [[1500, 690], [170, 700], [836, 850]], dur: 75, foes: ['doma_archer', 'doma_ritualist', 'doma_shield_soldier'], title: '收回寶珠之力', sub: '別讓道摩軍靠近小雪',
        intro: typeof s.lines === 'function' ? s.lines() : s.lines, lines: { start: '……開始了。', hit: '……唔！', near: '道摩軍靠近陣了，收回的速度變慢！',
          25: { who: 'xue', text: '第一份……回來了。' }, 50: { who: 'shiro', text: '別讓他們碰到陣！她快一半了！' }, 75: { who: 'xue', text: '還差一點……我撐得住。' } },
        outro: [...雪('……剛剛，我沒有回頭看。', '因為我知道，三邊都有人。', '……都回來了。散掉的力量，全部。'), ...蒼('手還冷嗎？'), ...雪('不冷。……走吧，去立約殿。')] }, () => S.end()); }) }] });
  /* r3.238.0：第 12 章「由來」——立約殿門前，白丸把整個故事從頭說完（打道摩前） */
  const ORIGIN = () => { const z = G.JW ? G.JW.count() : { safe: 9, majin: 0 }, hs3 = !!(Q.isDone && Q.isDone('hs_3')); return [...G.LN('54_story_c.62') /* r3.282.0：由來段縮短（古約、地脈已在第 6、11 章講過） */,
    hs3 ? say('shiro', '那晚被支開的，還有一個劍士。……你的刀，我認得。') : null,
    ...G.LN('54_story_c.63'),
    z.majin ? say('shiro', '可他信了那張假古文，玉吞得太多。現在站在裡面的，一半是道滿，一半是禍津日。') : say('shiro', '他信了那張假古文。……可他手上的玉不多，他還是道滿。還來得及。'),
    ...G.LN('54_story_c.64'),
    z.safe <= 3 ? say('xue', '……我們守住的玉不多。可是，還有你們。') : say('xue', '我們守住的每一顆玉，都有一個願意分擔的人。'),
    ...G.LN('54_story_c.65')].filter(Boolean); };
  G.ORIGIN12 = ORIGIN;   /* 給 173：對話擴寫換掉台詞後，再把由來段接回最前面 */
  Q.add({ id: 'c12_m4', ch: 12, main: true, after: 'c12_m3', title: '立約殿', desc: '道摩在立約殿等著。', reward: { exp: 300 },
    steps: [{ t: 'goto', map: 'W_R12_04', text: '前往立約殿', lines: () => [...ORIGIN(), ...G.LN('c12_m4.1'), Q.xue() >= 5 ? say('xue', '道摩。……三百年前的雪，不會希望你這樣做。') : say('xue', '（小雪沒有說話，只是緊緊握住你的手。）'), ...G.LN('c12_m4.2'), ...蒼('一起守。不需要任何人被忘記。'), ...G.LN('c12_m4.3')] },
      ] });
  Q.add({ id: 'c12_m5', ch: 12, main: true, after: 'c12_m4', title: '終焉高台', desc: '大禍津日醒了。', reward: { exp: 300 }, need: () => F().boss_W_R12_04,
    steps: [{ t: 'goto', map: 'W_R12_06', text: '前往終焉高台', lines: () => [...G.LN('c12_m5.1'), ...雪('（高台上，黑色的天空裂開一道縫。）……來了。')] }] });
  /* 結局：哪一種由這裡決定，演出、插畫、名單在 70_ending（70_end_show）。
   * 讓小雪一個人守住＝一定是無名；打碎寶珠＝雨停之後（存檔記 storm＋endBreak）；道摩被寶珠吞掉（魔化）→ 羈絆少算 2，分給大家更難成 */
  Q.add({ id: 'c12_end', ch: 12, main: true, postBoss: true, silent: true, title: '結局', need: () => F().boss_W_R12_06, reward: {},
    kind() { const v = C('c12_final'), heart = ['c9_s_hayate', 'c10_s_shion'].filter(D).length + (C('c6_confess') === 'confess' ? 1 : 0); let bond = Q.bond(), xue = Q.xue(); if (v === 'seal') bond = xue = 0; else if (v === 'break') bond = -9; else if (G.JW && G.JW.count().majin) bond -= 2;
      return xue >= 6 && bond >= 2 && heart >= 2 ? 'true' : bond <= -2 ? 'storm' : 'nameless'; },
    steps: [{ t: 'fn', map: 'W_R12_06', text: '終焉高台', run(q, done) { const f = G.SAVE.data.flags, k = f.ending = q.kind(); f.endBreak = C('c12_final') === 'break' ? 1 : 0; G.SAVE.markDirty(); G.ENDING.begin(k, done); } }] });
  Q.add({ id: 'c12_s_kota', ch: 12, title: '出陣前的劍', desc: '出陣前，小太想讓你看看他的劍。', p12: { title: '小太的劍', desc: '小太想讓你看看他練的劍。' }, reward: { exp: 400 },
    giver: { map: 'hub_city', at: 'gate', dx: -120, u: 'n_toma', name: '冬馬', pid: 'toma', need: () => D('c8_s_kota') && F().ch12, lines: G.LN('c12_s_kota.1') },
    steps: [{ t: 'talk', map: 'W_R01_01', at: 'home_stand', dx: 60, u: 'n_kota', name: '小太', pid: 'kota', text: '回水車村看小太的劍', lines: G.LN('c12_s_kota.2') }] });
  Q.add({ id: 'c12_s_yoshitsune', ch: 12, title: '義經的道別', desc: '牛若丸想在決戰前和你比一場。', p12: { title: '義經的約定', desc: '牛若丸想和你比一場。' }, reward: { exp: 500, item: [13, 4] },
    giver: { map: 'W_R07_03', at: 'center', name: '牛若丸', pid: 'ushiwaka', need: () => F().ushiwaka && F().ch12, lines: G.LN('c12_s_yoshitsune.1') },
    steps: [{ t: 'kill', map: 'Q_gojo_bridge_duel', at: 'center', n: 1, foes: ['kengo'], elite: '牛若丸', eliteSub: '「讓我看看你的劍！」', text: '和牛若丸比劍' },
      { t: 'talk', map: 'Q_gojo_bridge_duel', at: 'center', name: '牛若丸', pid: 'ushiwaka', text: '和牛若丸說話', lines: G.LN('c12_s_yoshitsune.2') }] });
}));
