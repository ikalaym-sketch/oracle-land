/* ==========================================================================
 * 神諭之地 重製版 — 87_story2.js
 * Version : r3.860.0  (2026-12-29)　第 1 章新鏡頭（遠近自然縮放，走路、劇情、頭目戰同一套）；78 張地圖改好懂的名字，台詞、任務、天下爭霸據點一起改；章末由小雪帶你一起回神社、直接接後山封印檢查；披肩、古錢當場說
 * 舊版    : r3.858.0  (2026-12-28)　第 11 章照新順序（分藥、送亡魂、小雪失蹤、後山遺物、下黃泉）；漲潮重做、避潮台用得到；奪回兩岸城改 8 波；潮汐祭重做；同一張圖一次只打一件；說話與打鬥的人原地交接、同一人不再站兩個；普攻漏傷害補回；轉生後外傳不再直接開
 * 舊版    : r3.849.0  (2026-12-26)　第 6 批任務改版：第 1、4、5、6 章的玩法與台詞；獸徑與工具箱改由白丸說話；小太圖片修正；白天下雨看得清楚
 * 舊版    : r3.847.0  (2026-12-26)　第 5 批任務改版：第 3、7、10、11、12 章的玩法與台詞；演出撞圖改排隊；城中一日不會卡住；水妖會搶竹筒
 * 舊版    : r3.844.0  (2026-12-25)　任務改版第一批（第 1、2、8、9 章、東村）與第二批（地圖上的妖怪、變異的人和劍豪、整條路堵住、千代丸和鈴）
 * 舊版    : r3.792.0  (2026-12-17)　第三／七／九章頭目舊旗標同步（後日談・狐嫁、紙與海、網原本不會出現）
 * 變更    : r3.39.0 新增。劇情觸發與章節流程整理：
 *           1. 走近觸發：進圖劇情（cut）依站位表改成「人物站在定點、頭上『…』，主角走近 1.6 身高自動對話」（點擊也可以）。
 *              例外（打完直接演的頭目消散劇情、任務圖一進場的劇情、同圖接續的劇情）維持原本進圖觸發。
 *           2. 戰後定點：章節頭目打完不再只有橫幅——頭目（或代表人物）站到定點，走近才開始戰後對話，
 *              對話結束才出「○○ 討伐」橫幅，副標＝下一步。第 1 章（鎌鼬三兄弟＋小太）沿用原 kamaWin 台詞，
 *              第 2、3、4、5、7、8、9、10 章新寫；第 6 章（須佐之男）、第 5 章中頭目茨木沿用既有劇情。
 *              戰後對話是獨立的主線小任務（c?_post），該章後日談（c?_after）等它完成才開始；舊存檔已進入後日談者不受影響。
 *           3. 「第X章 完」：該章頭目已擊敗且主線（含後日談）全部完成時才出；舊存檔開機時已完成的章節不補跳。
 *           4. 劇情援軍：第 6 章八岐（須佐之男「這一次，跟我一起打」）、終章大禍津日（全境動員後：河童大將／九尾／酒吞童子）
 *              以頭目圖集出場，自動追打最近的敵人（傷害以主角攻擊力計），不會被打倒，戰鬥結束退場。
 *           5. 鎌鼬三兄弟：戰後三隻都在巢邊；之後次兄、三弟留在風口河灘（長兄由委託標記負責），委託完成後一起搬進妖怪村（58_forge）。
 * 依賴    : 53_quest（Q.add／Q.marks／Q.nearCut 掛點）、59_stage（G.STAGE.find：名字→圖）、26_boss（start／onEnd／enc）、
 *           52_hub（done／chName）、03_actors（damageOni、drawNpc）、06_story_ch1（G.STORY_T1.kamaWin）。
 * 存檔    : flags.kamaBeat（鎌鼬已擊敗、戰後對話未完）、flags.chEnd<c>（第 c 章「完」橫幅已出）。
 * ========================================================================== */
'use strict';
(function () {
  const Q = G.QST, SC = G.SC, A = G.ANIM, H = G.H, HH = () => G.HERO_H, F = () => G.SAVE.data.flags; if (!Q || !SC) return;
  const say = (who, text) => ({ who, text }), C = k => Q.choice(k);

  /* ======================= 1. 站位表：進圖劇情 → 走近觸發 ======================= */
  // key＝任務id:步驟序（0 起算）；at／dx／dy＝定點；who＝主要人物（名字→圖由 59_stage 解析）；with＝旁邊的人；label＝標記文字
  const NEAR = {
    'c1_after:0': { at: 'home_stand', dx: 40, who: '阿松', with: [{ who: '小太', dx: 46, dy: 6 }] },
    'c1_after:2': { at: 'stone_stand', dx: -90, dy: 30, who: '道摩', label: '封印石旁的人影' },
    'c2_after:0': { at: 'center', dy: -10, who: '五平', with: [{ who: '真穗', dx: 60 }] },
    'c2_after:1': { at: 'east_arrival', dx: -260, dy: 10, who: '汐音' },
    'c3_m3:0': { at: 'center', dx: 60, dy: -30, who: '葛葉' },
    'c3_after:0': { at: 'center', who: '狐族長者', with: [{ who: '花澄', dx: 64 }] },
    'c4_after:0': { at: 'center', who: '平八', with: [{ who: '天狗長者', dx: 70 }] },
    'c5_m3:0': { at: 'center', dx: 120, who: '茨木' },
    'c5_after:0': { at: 'center', who: '冬乃', with: [{ who: '鬼族守爐人', dx: 70 }] },
    'c5_after:1': { at: 'torii_arrival', dy: -60, who: '道摩', label: '鳥居外的人影' },
    'c6_after:0': { at: 'center', dx: 150, who: '須佐之男' },
    'c6_after:2': { at: 'hall_stand', dy: 70, who: null, label: '拜殿前的符紙' },
    'c7_m1:3': { at: 'gate', dy: 90, who: '景綱' },
    'c7_m3:4': { at: 'east_arrival', dx: -220, who: '道摩', label: '紙閣外的影子' },
    'c7_after:0': { at: 'center', who: '景綱', with: [{ who: '文也', dx: -64 }, { who: '長壁姬', dx: 70 }] },
    'c8_m2:2': { at: 'center', dx: 220, dy: -30, who: '道摩', label: '密信的主人' },
    'c8_after:0': { at: 'center', who: '酒吞童子', with: [{ who: '茨木', dx: -80 }, { who: '茂兵衛爺', dx: 80 }] },
    'c10_after:0': { at: 'center', who: '汀江' },
    'c10_b_fest:2': { at: 'center', who: '花澄', with: [{ who: '汐音', dx: -64 }] }
  };
  /* ---------- 站位人物 ---------- */
  function stand(spec, x, y, m) { const p = (SC.snap && SC.snap(x, y, 'walk', 120)) || [x, y];
    const nm = spec.who || spec.name, same = n => n && n.name && nm && (n.name === nm || (G.CAST && G.CAST.same(n.name, nm)));
    if (nm && G.STAGE && G.STAGE.lead) { const py = G.STAGE.lead(nm, p[0], p[1], () => !m.dead && !m.fired && Q.marks.includes(m)); if (py) { m.led = 1; (m.re = m.re || []).push(py); return null; } }   /* 他就在隊伍裡：本人走過去，不另外放一個 */
    if (nm) { const here = G.NPC.find(n => same(n) && !n.ally && !(m.sts || []).includes(n)); if (here) { m.reuse = 1; (m.re = m.re || []).push(here); return here; } }   // 地圖上本來就站著這個人 → 直接用他
    if (spec.anim) { const o = { anim: spec.anim, hk: spec.hk || 1, nat: spec.nat || 1, name: spec.name, x: p[0], y: p[1], face: -1 }; G.NPC.push(o); (m.sts = m.sts || []).push(o);
      Promise.resolve(A.load(spec.anim)).then(u => { if (!u || !u.act || m.dead) return; o.u = u; o.clip = u.act[spec.clip] || u.act[Object.keys(u.act).find(k => /idle/.test(k))]; }, () => 0); return o; }
    const f = G.STAGE && G.STAGE.find(spec.who); if (!f) return null;
    if (f.k === 'npc') { const o = { npc: f.npc, name: spec.who, x: p[0], y: p[1], face: -1 }; G.NPC.push(o); (m.sts = m.sts || []).push(o); return o; }
    if (f.k === 'amb') { if (!G.AMB) return null; G.AMB.add(f.u, p[0], p[1], { name: spec.who, hold: true }).then(n => { if (!n) return; if (m.dead) { G.AMB.remove(n); return; } (m.ns = m.ns || []).push(n); n.face = H.x < n.x ? -1 : 1; if (m.spec === spec) m.n0 = n; }); return null; }
    const key = f.key && f.key(); if (!key) return null;
    return stand({ anim: key, clip: f.cn, hk: f.hk || 1, nat: f.nat || 1, name: spec.who }, p[0], p[1], m); }
  Q.stand = stand;   /* r3.767.0：給 350 神州劇情用（依名字把舊人物站到定點） */
  function point(c) { const d = SC.def, n = d.nodes || {}, b = n[c.at] || n.center || d.start || [d.w / 2, d.h * 0.66]; return [b[0] + (c.dx || 0), b[1] + (c.dy || 0)]; }
  Q.nearCut = function (q, step, s) { const c = NEAR[q.id + ':' + s.s] || step.near; if (!c) return false; if (!step.text) step.text = c.who ? '和' + c.who + '說話' : '查看' + (c.label || '');
    let [x, y] = point(c); for (let k = 0; k < 4 && Q.marks.concat(G.HUB && G.HUB.marks || []).some(o => o.x > -999 && Math.hypot(o.x - x, (o.y - y) * 1.4) < 70); k++) x += 90;   // 與其他互動點錯開
    const m = { id: q.id + ':near', q, x, y, label: c.label || c.who || '……', kind: c.who ? 'talk' : 'look', qmark: '…', main: !!q.main, near: 1, main0: c };
    m.need = (c.who ? 1 : 0) + (c.with || []).length; m.t0 = G.t;   /* r3.767.0：同場的人都站好、圖都載好才開始對話（最多等 10 秒，避免某人載不到卡死） */
    m.ready = () => (m.sts || []).filter(o => o.npc || o.u).length + (m.ns || []).length + (m.re || []).length >= m.need || G.t - m.t0 > 600;
    m.run = () => { if (m.fired || !m.ready()) return; m.fired = 1; G.UI.near = null; if (step.play && G.QSTAGE) return step.play(q, m, () => Q.next(q.id));   /* r3.849.0：play＝這一段自己演（拔釘） */ const L = typeof step.lines === 'function' ? step.lines() : (step.lines || []); G.DLG.start(L, () => Q.next(q.id)); };
    Q.marks.push(m);
    if (c.who) { m.spec = { who: c.who }; const o = stand(m.spec, x, y, m); if (o) { m.st0 = o; if (m.reuse) { x = m.x = o.x; y = m.y = o.y; } } }
    for (const w of c.with || []) stand(w.anim ? Object.assign({}, w) : { who: w.who }, x + (w.dx || 0), y + (w.dy || 0), m);
    return true; };
  /* 走近觸發（對話中、頭目戰中、轉場中不觸發） */
  const busy = () => G.mode !== 'play' || G.DLG.active() || SC.trans || (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) || (G.BOSS && G.BOSS.enc && G.BOSS.enc.done);
  let tk = 0;
  const st0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st0();
    if (++tk % 4) return; for (const m of Q.marks) if (m.sts && !m.dead) for (const n of m.sts) if (!G.NPC.includes(n)) G.NPC.push(n);
    if (busy()) return; const R = HH() * SC.depth(H.y) * 2.6;
    for (const m of Q.marks) if (m.near && !m.fired && !m.dead) { const n = m.n0 || m.st0, x = n ? n.x : m.x, y = n ? n.y : m.y; const d = Math.hypot(H.x - x, (H.y - y) * 1.4); if (d >= R) m.armed = 1; else if (d < R && m.armed && m.ready()) { m.run(); break; } } };   // 要從外面走進來才觸發（原地站著可點對話鈕）

  /* ======================= 2. 戰後定點：章節頭目 ======================= */
  const T1 = () => (G.STORY_T1 && G.STORY_T1.kamaWin) || [say('shiro', '先把孩子帶回家。')];
  const POST = [
    { ch: 1, map: 'W_R01_07', need: () => F().kamaBeat && !F().nest, name: '鎌鼬三兄弟', next: '帶小太回水車村找阿松',
      near: { at: 'alcove_forecourt', who: null, label: '巢邊的鎌鼬', with: [{ anim: 'b_kama', clip: 'kama1_idle_left3q', hk: 1.1, nat: -1, name: '鎌鼬長兄', pid: 'kamaitachi' }, { anim: 'b_kama', clip: 'kama2_idle_left3q', hk: 1.0, nat: -1, name: '鎌鼬次兄', dx: 64, dy: 14 }, { anim: 'b_kama', clip: 'kama3_idle_left3q', hk: 0.95, nat: -1, name: '鎌鼬三弟', dx: 124, dy: -6 }, { who: '小太', dx: -70, dy: 8 }] },
      lines: () => T1(), done() { F().nest = true; G.HUB && G.HUB.chapterClear(1); } },
    { ch: 2, map: 'W_R02_06', boss: 'boss_W_R02_06', name: '河童大將', pid: 'kappa_general', next: '回共岸河堤，告訴兩村的人', near: { at: 'center', dx: 140, dy: -20, who: '河童大將' },
      lines: () => [...(C('c2_stone') === 'kappa' ? [say('kappa_general', '（河童大將站在淺灘上喘氣，身上全是蛟的爪痕。）……咕。人類，你們來得正好。'), say('soma', '那隻蛟背上的符，是誰貼的？'),   /* r3.767.0：交給河童那條打的是蛟幼體 */
          say('kappa_general', '一個穿黑衣的陰陽師。他說河灣的水，要往他指的地方流。……那隻小蛟本來很乖，符一貼上去，牠就瘋了。'), say('kappa_general', '我一個人在水裡攔了三天，攔不住。田淹了嗎？村子……還在嗎？')]
        : [say('kappa_general', '（大將背上的黑符化成灰，眼裡的紅光一點一點退去。）……咕……頭好痛。'), say('kappa_general', '人類？……是你把那張符撕下來的？'), say('soma', '是誰貼的？'),
        say('kappa_general', '一個穿黑衣的陰陽師。他說河灣的水，要往他指的地方流。……我不肯，他就把符拍在我背上。'), say('kappa_general', '之後的事，我只記得河在哭。田淹了嗎？村子……還在嗎？')]),
        C('c2_stone') === 'kappa' ? say('kappa_elder', '（河童們從蘆葦裡冒出頭來。）大將！村子沒事！是這位人類帶著我們找到封印石的！') : say('shiro', '東村的水閘撐住了。再晚一天，就難說了。'),
        say('kappa_general', '……河童欠人類一次。這條河，我會親自導回原來的河道。'), say('kappa_general', '告訴兩岸的人——水不是誰的，是大家的。吵架的力氣，留著一起顧水閘吧。'),
        say('shiro', '黑衣陰陽師……跟上游被移走的封印石，是同一個人。'), ...(G.C2SHION ? G.C2SHION() : []), say('soma', '先回共岸河堤。五平和真穗還在等消息。')] },   /* r3.754.0：汐音在這裡提出加入 */
    { ch: 3, map: 'W_R03_05', boss: 'boss_W_R03_05', name: '九尾', pid: 'kyubi', next: '回迎賓大廳，讓迎親隊重新出發', near: { at: 'center', dx: 150, dy: -30, who: '九尾', with: [{ who: '葛葉', dx: -80, dy: 10 }] },
      lines: () => [say('kyubi', '（九條尾巴一條一條收起，狐火在她身邊慢慢熄滅。）……夠了。'), say('kyubi', '三百年來，走進這座鳥居的人類，不是想要狐族的寶，就是想要狐族的命。'),
        say('kyubi', '你是第一個，打完之後還把刀收著的。'), ...(G.SAVE.data.flags.c3calm ? [say('kyubi', '進門的時候，你也沒拔。我看見了。')] : G.SAVE.data.flags.c3draw ? [say('kyubi', '進門的時候，你拔得很快。……收得更快。')] : []), say('kuzuha', '老祖宗，真新娘呢？'), say('kyubi', '我讓她睡在最後一座鳥居後面。那個沒有影子的……已經被我的狐火趕出去了。'),
        say('kyubi', '牠想混進迎親隊，跟著轎子進神社。牠要帶走的，從來就不是新娘。'), ...(C('c3_bride') === 'follow' ? [say('soma', '（拿出燒剩的符紙）紙上這個「器」……妳認得？'), say('kyubi', '……你知道得不少。')] : [say('soma', '牠要跟著轎子進神社……是衝著神社來的？'), say('kyubi', '衝著神社裡的人。')]),
        C('c3_bride') === 'follow' ? say('kyubi', '你跟在牠後面看了一路，卻沒有揭穿牠。……是想看清楚牠的主人是誰吧。聰明，但很危險。') : say('kyubi', '你在迎親隊裡就揭穿了牠。狐族欠你一份人情。'),
        say('kyubi', '葛葉。妳就跟著這個人類吧。狐族的眼睛，總要有一雙看著外面。'), say('kuzuha', '……是。'), say('kyubi', '去吧。迎親隊還在等。別讓新娘等太久。')] },
    { ch: 4, map: 'W_R04_07', boss: 'boss_W_R04_07', name: '雷獸', pid: 'raiju', next: '回礦工驛站，告訴平八和天狗長者', near: { at: 'center', dx: 150, who: '雷獸' },
      /* r3.849.0：七根釘由蒼真一根一根拔，每拔一根雷獸的樣子就好一點 */
      play: (q, m, nx) => G.QSTAGE.scene({ q, done: nx }, S => { const st = m.st0, bx = st ? st.x : 985, by = st ? st.y : 611, OB = n => 'a/p/objs/obj_' + n + '.webp', nar = t => say('', t), HY = y => HH() * SC.depth(y); if (st) st.x = -5000;
        const B = S.pet('b_raiju', bx, by, 1.5, { name: '雷獸', pid: 'raiju', act: 'raijuo_down_right3q', fz: 5, face: -1 }); S.here('雷獸'); S.cam(bx - 60, by - 60);
        const P = [[0.12, 0.62], [0.26, 0.4], [0.38, 0.3], [0.5, 0.24], [0.62, 0.36], [0.72, 0.3], [0.9, 0.42]], R = [-0.34, -0.16, 0.1, -0.08, 0.2, -0.22, 0.3], N = P.map((_, i) => S.prop(OB('seal_nail'), bx, by + 1, { wk: 0.19, cutB: 0.3, rot: R[i], base: 1 }));
        const put = () => N.forEach((n, i) => { if (!n || n.fly) return; const p = S.petAt(B, P[i][0], P[i][1]); n.x = p[0]; n.y = by + 1 + i * 0.1; n.bob = p[1] - n.y; }); S.every(put); put();
        const T = [[nar('（電光竄上你的手臂。雷獸吼了一聲，沒有躲開。）'), say('soma', '痛就吼。沒關係。')], [nar('（傷口冒出白煙。）')], [nar('（牠的耳朵動了一下。）'), say('xue', '動了！耳朵動了！')], () => [nar('（牠背上的毛，一根一根站了起來。）'), Q.ifp('shiro', '……有雷的味道了。剛才只聞得到鐵。')], [nar('（壓在身體底下的那隻前腳，慢慢伸直了。）')], null, [nar('（釘子落地。天上的雷，停了。）')]];
        const spark = (x, y, k) => { S.fx('b_raiju', 'raijuo_electric_burst', { x, y, size: HY(by) * k, by: 'w', tpf: 3, add: 1 }); G.AU && G.AU.sfx && G.AU.sfx('heavy'); SC.shake = Math.max(SC.shake || 0, 4 + k * 2); };
        const pull = (i, cb) => { const n = N[i], x0 = n.x, y0 = n.y + n.bob, k = HY(by); n.fly = 1; H.face = x0 < H.x ? -1 : 1; spark(x0, y0 - k * 0.1, i === 0 ? 1.5 : 1.0); if (i === 0) S.later(8, () => spark(H.x + H.face * k * 0.2, H.y - k * 0.55, 1.1)); if (i === 1) S.smoke(x0, y0 + k * 0.2, 0.8);
          const gx = x0 - k * (0.35 + (i % 3) * 0.12), gy = by + k * (0.16 + (i % 2) * 0.12); let t = 0; const f = S.every(() => { t++; if (t <= 12) { n.y = by + 2; n.bob = y0 - n.y - t * k * 0.03; return; } const u = Math.min(1, (t - 12) / 16); n.x = x0 + (gx - x0) * u; n.rot += 0.2; n.y = by + 2; n.bob = (y0 - k * 0.36) * (1 - u) + gy * u - Math.sin(u * 3.14) * k * 0.3 - n.y; if (u < 1) return; S.off(f); S.drop(n); S.prop(OB('seal_nail_pulled'), gx, gy, { wk: 0.3 }); G.AU && G.AU.sfx && G.AU.sfx('hit'); cb(); }); };
        const pose = i => { if (i === 2) B.fz = 4; if (i === 4) B.fz = 3; }, next = i => { S.z.note = '鐵釘　' + i + '／7'; if (i >= 7) return S.later(20, after); const n = N[i], hp = [n.x, by + 54];
          S.pt('n' + i, hp[0], hp[1], i === 6 ? '額頭上的鐵釘' : '鐵釘', () => { S.rm('n' + i); const go = (L, c2) => pull(i, () => { pose(i); S.later(14, () => S.say(L, c2 || (() => next(i + 1)))); });
            if (i === 5) return S.ask([nar('（這根釘得最深。拔到一半，卡住了。）')], [['一口氣拔出來', [], 1], ['慢慢轉出來', [], 2]], v => { if (v === 1) { go([nar('（雷獸全身一震，雷光打在水面上。然後，牠吐出一口很長的氣。）')]); S.later(6, () => S.fx('b_raiju', 'raijuo_bolt', { x: bx + 90, y: by - 120, size: HY(by) * 2.6, by: 'h', anc: 'b', tpf: 3, add: 1 })); return; }
              let t = 0; const n5 = N[5], r0 = n5.rot, f = S.every(() => { t++; n5.rot = r0 + Math.sin(t * 0.12) * 0.22; if (t < 70) return; S.off(f); go([nar('（你一點一點地轉。牠閉著眼睛，尾巴一下一下拍著水。）'), say('xue', '快好了，快好了。')]); }); });
            if (i === 6) return S.say([nar('（最後一根在額頭上。這次，牠自己把頭靠了過來。）')], () => { S.go(B, bx - HY(by) * 0.16, by, null, 0.5); S.later(34, () => go(T[6])); });
            go(typeof T[i] === 'function' ? T[i]() : T[i]); }, { obj: null, free: 1 }); };
        const after = () => { S.z.note = null; S.say([say('shiro', '牠說，有人把牠釘在這裡，讓雷往地底下流，好讓礦場挖得出雷晶。'), say('soma', '所以雷原的雷脈會亂，是因為牠被釘住，雷走不出去。'), say('hayate', '天狗長者說過，雷獸本來是守這片高原的。被當成野獸釘起來……真是笑話。'),
            C('c4_well') === 'seal' ? say('soma', '井已經封了。雷不會再被挖走了。') : say('soma', '雷脈改道了。以後礦場只取多出來的那一份。')], () => { B.fz = undefined; B.act = 'raijuo_idle_right3q'; B.x = bx; spark(bx, by - HY(by) * 0.7, 1.6);
            S.later(40, () => S.say([say('raiju', '（雷獸抬起頭，望向南邊的海崖。尾巴上的電光，變得很柔和。）')], () => { B.act = 'raijuo_run_right3q'; B.spdK = 0.5; S.go(B, H.x + HY(by) * 0.85, H.y - 4, () => { B.act = 'raijuo_idle_right3q'; B.spdK = 1;
              S.say([say('raiju', '（牠用鼻子碰了碰蒼真被電紅的手，然後慢慢走進雷雲裡。）')], () => { B.face = 1; B.act = 'raijuo_run_right3q'; B.spdK = 0.55; S.fx('b_raiju', 'raijuo_storm_cloud', { x: B.x + HY(by) * 1.8, y: by - HY(by) * 0.5, size: HY(by) * 3, by: 'w', tpf: 9, a: 0.85 }); S.off2(B, 1, () => { S.cam(); S.say([say('shiro', '……牠說謝謝。還說，雷原的天空，以後牠會看著。')], () => S.end()); }, 2); }); }, 1.0); })); }); };
        S.say([say('raiju', '（雷獸伏在池邊，大口喘著氣。七根鐵釘，還釘在牠身上。）'), say('hayate', '這些釘子……是陰陽師的鎮釘。上面刻的符，跟礦場那邊的一樣。'), say('raiju', '（低沉的雷聲，像是在說話。）……痛。……很久了。'), say('xue', '……我們幫你拔掉，好不好？'), nar('（雷獸看著她，慢慢把頭放低。）')], () => { S.cam(); next(0); }); }),
      lines: () => [say('raiju', '（雷獸伏在池邊，大口喘著氣。七根鐵釘，還釘在牠身上。）'), say('shiro', '……牠說謝謝。還說，雷原的天空，以後牠會看著。')] },
    { ch: 5, map: 'W_R05_07', boss: 'boss_W_R05_07', name: '鬼王', pid: 'oniou', next: '把火種帶回炭里大街', near: { at: 'center', dx: 150, who: '鬼王' },
      lines: () => [say('oniou', '（鬼王單膝跪在爐前，火種在黑爐裡忽明忽暗。）……哈。打輸了。'), say('oniou', '這把火，是我族祖先點起來的。三百年前，人類跟鬼族約好，灶火一起看守。'),
        say('oniou', '後來人類忘了約定，把鬼趕進山裡。火，也就成了人類的火。'), say('soma', '所以你讓人偷走火種？'),
        say('oniou', '偷火的不是我。是那個黑衣人——他把火種送到我面前，說「拿回屬於你們的東西」。'), say('oniou', '……我信了。因為我也想拿回來。'),
        C('c5_truth') === 'truth' ? say('oniou', '你放了權太。一個人類，替一個鬼說了真話。……這種事，我活了五百年才第一次看到。') : say('oniou', '權太被抓了，對吧。……人類，就是這樣。'),
        say('soma', '火種讓我帶回共灶。下一次，灶前留一個位置給鬼族。'), say('oniou', '……說得好聽。（鬼王把黑爐推了過來。）拿去吧。看看人類這次，守不守得住約。'),
        say('shiro', '黑衣人又是道摩。……他到處點火，自己躲在後面。')],
      /* r3.849.0：拿到火以後，葛葉用狐火包住火種，走工匠坡回炭里；路上有人來搶 */
      more: [{ t: 'fn', map: 'W_R05_06', at: 'east_arrival', text: '護著火，走回炭里', run: (q, done) => { if (!G.QSTAGE) return done(); const nar = t => say('', t), 葛 = t => say('kuzuha', t), warm = Q.isDone('c5_s_thunder'), ib = C('c5_ibaraki') === 'silver' && C('c5_truth') === 'truth', fr = G.QSTAGE.frm;
          /* 茨木順路來幫忙：跳下來，追著最近的敵人打 */
          const help = c => { const x0 = Math.max(120, Math.min(1550, c.lx + 190)), y0 = c.ly - 10, n = { x: x0, y: y0, z: 0, pet: { type: 'p_ibaraki_1', k: 1.2 }, qsdraw: G.QSTAGE.drawPet, name: '茨木', pid: 'ibaraki', deco: 1, hold: true, keep: 1, _evc: 1, _qsKeep: 1, st: 'idle', face: -1, act: 'idle' }; A.load('p_ibaraki_1').catch(() => 0); G.NPC.push(n); n.z = 320; let t = 0, cd = 0, said = 0;
            G.QSTAGE.tick(() => { if (SC.id !== 'W_R05_06' || (!G.QSTAGE.C && t > 60)) { n.a = (n.a === undefined ? 1 : n.a) - 0.03; if (n.a > 0 && SC.id === 'W_R05_06') return; G.NPC = G.NPC.filter(k => k !== n); return false; }
              t++; if (n.z > 0) { n.z = Math.max(0, n.z - 16); if (!n.z) { SC.shake = 8; G.QSTAGE.play('x2_core', 'fx_dust', { x: n.x, y: n.y, size: HH() * 1.6, by: 'w', tpf: 3, a: 0.8, layer: 'g' }); } return; }
              if (!said && !G.DLG.active()) { said = 1; G.DLG.start([nar('（茨木從坡上跳了下來。）'), say('ibaraki', '看什麼。我順路。')]); }
              if (!G.DLG.active()) { const L = (G.QSTAGE.C ? G.QSTAGE.C.list : []).filter(e => e.st !== 'dead' && e.hp > 0 && !(e.delay > 0)).sort((a, b) => Math.abs(a.x - n.x) - Math.abs(b.x - n.x)), e = L[0], k = HH() * SC.depth(n.y); if (cd > 0) cd--;
                if (e) { const dx = e.x - n.x, dy = e.y - n.y, d = Math.hypot(dx, dy * 1.4); if (Math.abs(dx) > 4) n.face = Math.sign(dx); if (d > k * 0.9) { if (cd < 14) { n.x += dx / d * 3.2; n.y += dy / d * 2.4; n.act = 'run'; } } else if (cd <= 0) { cd = 46; n.act = ['heavy_punch', 'uppercut', 'drive_elbow'][t % 3]; n.ph = -G.t * 16.7; G.STORY.later(10, () => { if (e.st !== 'dead') { G.damageOni(e, 2.6, true, false, { party: { face: n.face }, atk: (G.RPG.S || {}).atk || 50, crit: 10, critD: 160 }); try { G.YSK.ELFX.go(H, 'cross_cut', e.x, e.y - k * 0.45, {}, 26); } catch (x) {} } }); } else if (cd < 12) n.act = 'idle'; }
                else if (cd <= 0) { const c1 = G.QSTAGE.C; if (c1 && Math.abs(c1.lx + 90 - n.x) > 30) { n.face = Math.sign(c1.lx + 90 - n.x); n.x += n.face * 1.6; n.act = 'walk'; } else n.act = 'idle'; } } }); };
          G.QSTAGE.convoy({ map: 'W_R05_06', path: ['east_arrival', 'center', 'west_arrival'], speed: 0.74, title: '護送火種', sub: '別讓人靠近葛葉手上的火', barLabel: '火', hitDmg: warm ? 4 : 7, failTitle: '火滅了', failLines: [葛('……還有一點紅的。回去，再點一次。'), nar('（從坡下重新走。）')], doneToast: '火還亮著',
            members: [{ u: 'p_kuzuha_1', name: '葛葉', pid: 'kuzuha', off: 0, dy: 0, lead: 1 }],
            /* 她手上：狐火在外、火種在內；火越弱越小 */
            draw: (cx, c) => { const n = c.lead; if (!n) return; const k = HH() * SC.depth(n.y), q = 0.45 + c.hp / 180, x = n.x + (n.face || -1) * k * 0.26, y = n.y - k * 0.62, fl = c.flick > 0 ? 0.5 + 0.5 * ((G.t >> 1) % 2) : 1; cx.save(); cx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { const a = G.t * 0.05 + i * 2.1; fr('fx_foeorb', 'fox', Math.floor(G.t / 5 + i) % 4, x + Math.cos(a) * k * 0.13, y + Math.sin(a) * k * 0.07, { size: k * 0.36, a: 0.55 * fl, tint: '120,190,255', flip: Math.sin(a) > 0 }); } cx.restore(); fr('fx_foeorb', 'fire', Math.floor(G.t / 6) % 4, x, y - k * 0.1, { size: k * 0.52 * q, by: 'h', a: fl }); },
            intro: [葛('爐子太重了。分一點出來，火我捧著走。'), say('soma', '不燙？'), 葛('狐火是冷的。包在外面，風吹不到它，它也燙不到我。'), 葛('……別看我。看路。')].concat(warm ? [葛('冬乃給的那塊炭還亮著。……雷獸點的，真的不會滅。')] : []),
            ambush: [{ at: 0.2, n: 4, foes: ['onichochin', 'kageshinobi'], side: 'front', dist: 340, title: '黑燈籠攔路', sub: '擋在葛葉前面', dlg: [nar('（坡上的影子裡，亮起幾盞黑色的燈籠。）'), say('黑衣人', '把火留下。那不是你們的東西。'), say('soma', '也不是你們的。')] },
              { at: 0.46, n: 5, foes: ['kageshinobi', 'onichochin', 'kuroonmyo'], title: '又來了', sub: '兩邊都有' }, { at: 0.72, n: 6, foes: ['kuroonmyo', 'kageshinobi'], side: 'front', dist: 360, title: '最後一批', sub: '快到炭里了', on: ib ? help : null }],
            sfx: ['fx_foeorb', 'dark', '90,70,110', 0.9], hitOrb: ['fx_foeorb', 'fox'], lines: { wait: '別走太遠。風會吹到火。', low: '蒼真！要滅了！' },
            outro: [nar('（看得見炭里的屋頂了。）'), 葛('……手，是溫的。'), say('soma', '火？'), 葛('嗯。隔著狐火，還是溫的。'), nar('（她沒有再說話。只是走得比剛才慢了一點。）')] }, done); } }] },
    { ch: 7, map: 'R07_OSAKABE_TRIAL', boss: 'boss_R07_OSAKABE_TRIAL', name: '長壁姬', pid: 'osakabe', next: '回兩岸城', near: { at: 'center', dx: 140, who: '長壁姬' },
      lines: () => [say('osakabe', '（十二單衣的袖子散開，紙片像雪一樣落在渡口。）……還是吵。人類，總是這麼吵。'), say('osakabe', '我在紙閣裡待了四百年。看著外面的人打仗、哭、死，再打仗。'),
        say('osakabe', '道摩大人說，用紙換掉人，世界就會安靜。紙人不會背叛，也不會離開。'), say('soma', '被換掉的人，他們的家人在等。'),
        say('osakabe', '……（長壁姬看著自己的手。紙做的指尖，正一點一點化開。）'), say('osakabe', '我只是……不想再一個人，看著大家走掉。'),
        C('c7_paper') === 'seal' ? say('fumiya', '紙閣的古籍我封起來了，一本都沒燒。妳守了四百年的東西，還在。') : say('fumiya', '紙閣……燒了。可是我記得裡面寫的字。妳守過的東西，不會全部消失。'),
        say('osakabe', '還有被換掉的人，睡在城下的紙倉裡。紙人散了，他們就會醒。'), say('osakabe', '道摩要的是紙閣裡那一頁——寫著守珠者的那一頁。……他沒拿到。'),
        say('', '（小雪遞出炭里撿到的那張紙。）'), say('osakabe', '……這紙不到三百年。字寫得像古約，可是筆是新的。'), say('fumiya', '是假的。'),
        say('shiro', '三百年前……有個陰陽師翻遍了書庫，想找不讓她犧牲的辦法。這張紙，會不會是他寫的？'), say('xue', '「她」是誰？'),
        say('shiro', '……先去找景綱。他知道紙倉在哪；醒來的人可不能再關在下面。')] },
    { ch: 8, map: 'W_R08_07', boss: 'boss_W_R08_07', name: '酒吞童子', pid: 'shuten', next: '前往曙火營地', near: { at: 'center', dx: 150, who: '酒吞童子' },
      lines: () => [say('shuten', '（酒吞倒在山路上，身上的黑氣一縷一縷散開。）……咳……頭……要裂開了。'), say('ibaraki', '酒吞大人！'), say('shuten', '吵死了，茨木。……我還活著。'),
        say('shuten', '人類。宴上那杯酒，是誰倒的，你知道嗎？'), say('soma', '端酒的人，一碰就變成了黑紙。'), say('shuten', '……符術。那就是陰陽師。'), say('shuten', '哈……鬼的頭子，被一杯酒放倒。傳出去，要被笑三百年。'),
        C('c8_feast') === 'raid' ? say('shuten', '你帶兵上山的事，我不會忘。……可是今天，你把我從符裡拉出來了。這筆帳，先放著。') : say('shuten', '你在宴上替鬼族說話……我聽到了。打我的時候，你也一刀都沒往要害砍。'),
        say('shuten', '山路上的村民跟我的兵，都受了傷。先讓他們退到曙火營地去。'), say('ibaraki', '我去帶路。……人類，你也來。'),
        say('shiro', '走吧，蒼真。仗打完了，要收拾的才剛開始。')] },
    { ch: 9, map: 'BG_R09_TS01', boss: 'boss_BG_R09_TS01', name: '土蜘蛛', next: '和小雪一起回神社', near: { at: 'center', dx: 120, who: '八絃' },
      lines: () => [say('yatsuo', '（巨大的土蜘蛛縮成一團，背上的黑符一張張燒成灰。）……結束了。'), C('c9_spider') === 'spare' ? say('', '（小蜘蛛從八絃的袖子底下爬出來，一隻一隻靠到土蜘蛛身邊。）') : say('', '（巢裡空空的，沒有一點聲音。）'),
        say('yatsuo', '（八絃蹲下來，摸了摸土蜘蛛的腳。）你累了吧。睡一下。剩下的，我來織。'),
        say('shiro', '道摩每一次，都在最後一步之前收手。……他在等什麼。'), say('yatsuo', '等守珠者自己走到他面前。……蒼真，回去看看小雪吧。她最近，臉色不太好。')] },
    { ch: 10, map: 'W_R10_07', boss: 'boss_W_R10_07', name: '綿津見', pid: 'watatsumi', next: '回泊岸漁港', near: { at: 'center', dx: 150, who: '綿津見' },
      lines: () => [say('watatsumi', '（海神的身影被浪花托起。眼裡的怒意，褪成平靜的深藍。）……你的劍，很重。'), say('watatsumi', '三百年前那位巫女把潮玉託給我時，我答應過她——下一個守珠者，我來接。'), say('watatsumi', '她說玉有力量，交給強大的我，最安全。……她不知道還有別的辦法。'),
        say('soma', '小雪不是誰的東西。她要去哪裡，她自己決定。'), say('watatsumi', '……她也是這麼說的。三百年前，一模一樣的話。'),
        C('c10_tide') === 'offer' ? say('watatsumi', '寶珠的碎片，我會好好收著。海裡的東西，道摩拿不走。') : say('watatsumi', '碎片你拿走吧。拒絕海神的人類……我倒想看看，你能走多遠。'),
        say('watatsumi', '潮汐我會還給漁港。三種潮，各歸其位。'), say('watatsumi', '人類。夕潮退的時候，到社前來看看海。那是她以前，最喜歡的景色。'),
        say('shiro', '……（白丸難得沒有說話，只是看著海。）'), say('soma', '回漁港吧。汀江他們在等潮回來。')] }
  ];
  const PM = {}; for (const p of POST) PM[p.map] = p;
  G.POSTB = { has: id => !!PM[id], POST };
  // 每章一個戰後小任務；該章後日談等它完成。舊存檔：後日談已開始／完成 → 戰後任務不出現
  for (const p of POST) { const id = 'c' + p.ch + '_post', A0 = Q.by['c' + p.ch + '_after'];
    Q.add({ id, ch: p.ch, main: true, postBoss: true, silent: true, title: p.name + '　討伐', reward: {},
      need: () => (p.need ? p.need() : !!F()[p.boss]) && !(A0 && Q.state(A0.id)),
      steps: [{ t: 'cut', map: p.map, text: '和' + (p.near.who || p.name) + '說話', near: p.near, lines: p.lines, play: p.play }].concat(p.more || []),
      done() { p.done && p.done(); G.SAVE.markDirty(); if (!p.more) G.STORY.later(10, () => G.UI.banner(p.name + '　討伐', p.next)); } });
    const pq = Q.by[id], pend = () => pq.need() && !Q.isDone(id);   // 戰後對話未完：同圖的頭目委託人先不出現（避免同一人站兩個）
    for (const q of Q.L) if (q.giver && q.giver.map === p.map) { const g0 = q.giver.need; q.giver.need = () => !pend() && (!g0 || g0()); }
    if (A0) { const n0 = A0.need, pn = Q.by[id].need; A0.need = () => (!n0 || n0()) && !(pn() && !Q.isDone(id)); } }   // 戰後對話待完成時，後日談先不開始
  // 第 6 章：須佐之男的戰後劇情（c6_after 第 1 段）演完前，斬蛇劍委託先不出現
  { const q = Q.by.c6_b_sword; if (q && q.giver) { const g0 = q.giver.need; q.giver.need = () => (!g0 || g0()) && (Q.isDone('c6_after') || ((Q.state('c6_after') || {}).s || 0) >= 1); } }
  // 擊敗後：等頭目倒下動畫播完（26：156 格）再建標記
  const B = G.BOSS; if (B) { const oe = B.onEnd; B.onEnd = function (enc) { oe && oe(enc); const sid = SC.id; G.STORY.later(175, () => SC.id === sid && Q.build && Q.build()); }; }

  /* ======================= 3. 「第X章 完」 ======================= */
  /* r3.792.0：第三／七／九章頭目改在新地圖打（九尾 W_R03_05、長壁姬 R07_OSAKABE_TRIAL、土蜘蛛 BG_R09_TS01），
     但後日談・狐嫁／紙與海／網、狐之盟約稱號、金狛犬試煉、九尾月夜等還在看舊旗標 → 打完新圖時一併設舊旗標（舊存檔下次啟動也會補上） */
  const BALIAS = [['W_R03_07', 'W_R03_05'], ['W_R07_07', 'R07_OSAKABE_TRIAL'], ['W_R09_07', 'BG_R09_TS01']]; G.BALIAS = BALIAS;
  let init = false, ck = 0;
  const done = c => G.HUB && G.HUB.done(c) && Q.mainDone(c) && !(G.XE && G.XE.need(c));   // r3.263.0：封印檢查做完才算這章完
  const st1 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st1(); if (++ck % 60 || !G.SAVE.data || !G.HUB) return;
    for (const [o, n] of BALIAS) if (F()['boss_' + n] && !F()['boss_' + o]) { F()['boss_' + o] = 1; G.SAVE.markDirty(); if (G.QST && G.QST.build) G.STORY.later(2, () => G.QST.build()); }   /* r3.792.0：頭目移到新地圖後，舊旗標名同步 */
    if (!init) { init = true; for (let c = 1; c <= 11; c++) if (done(c)) F()['chEnd' + c] = 1; return; }
    if (G.mode !== 'play' || G.DLG.active() || (G.XE && G.XE.busy && G.XE.busy())) return;   // 封印檢查演出中（鏡頭先看石頭）不出「完」
    for (let c = 1; c <= 11; c++) if (!F()['chEnd' + c] && done(c)) { F()['chEnd' + c] = 1; G.SAVE.markDirty(); G.STORY.later(90, () => G.UI.banner(G.HUB.chName(c) + '　完', '')); break; } };

  /* ======================= 4. 劇情援軍 ======================= */
  const AL = {
    orochi: { when: () => true, list: [{ name: '須佐之男', pid: 'susanoo', anim: 'b_susanoo', idle: 'susanoo_p1_idle', walk: 'susanoo_p1_walk', atk: ['susanoo_p1_slash1', 'susanoo_p1_slash2', 'susanoo_p1_overhead'], hk: 1.25, nat: 1, k: 2.0, say: '這一次，跟我一起打！' }] },
    omagatsuhi: { when: () => Q.isDone('c12_m2'), list: [
      { name: '河童大將', pid: 'kappa_general', anim: 'b_kappa', idle: 'kappataisho_idle_right3q', walk: 'kappataisho_walk_right3q', atk: ['kappataisho_push_right3q', 'kappataisho_spit_right3q'], hk: 1.2, nat: 1, k: 1.5, say: '恩人的事，就是河童的事！' },
      { name: '九尾', pid: 'kyubi', anim: 'b_kyubi_h', idle: 'kyubih_idle_right3q', walk: 'kyubih_run_right3q', atk: ['kyubih_cast_right3q'], hk: 1.1, nat: 1, k: 1.5, say: '狐族全員，出陣。' },
      { name: '鎌鼬', pid: 'kamaitachi', anim: 'b_kama', idle: 'kama1_idle_left3q', walk: 'kama1_run_left3q', atk: ['kama1_spin_left3q', 'kama1_storm_left3q'], hk: 1.1, nat: -1, k: 1.5, say: '這座城的風，我們守。這片天的風，也一樣。', need: () => !!F().kama12 },
      { name: '酒吞童子', pid: 'shuten', anim: 'b_shuten', idle: 'shuten_idle_right3q', walk: 'shuten_walk_right3q', atk: ['shuten_combo_right3q', 'shuten_slam_right3q'], hk: 1.25, nat: 1, k: 1.6, say: '鬼族的帳，今天一起算！', need: () => !!F().oniFriend }] }
  };
  const ALLY = G.ALLY = { list: [] };
  function spawnAllies(id) { const d = AL[id]; if (!d || !d.when() || (id === 'omagatsuhi' && SC.id === 'hub_city')) return;   /* r3.165.0：兩岸城的幻影戰不叫終章援軍 */ const sid = SC.id; let i = 0;
    for (const a of d.list) { if (a.need && !a.need()) continue; const side = i % 2 ? 1 : -1, x = H.x + side * (80 + 40 * i), y = H.y + (i % 3 - 1) * 26, k = i++;
      const o = { ally: 1, anim: a.anim, def: a, name: a.name, x, y, face: 1, hk: a.hk, nat: a.nat, cd: 60 + k * 25, st: 'idle', t: 0, alpha: 0, sid, k };
      ALLY.list.push(o); G.NPC.push(o);
      Promise.resolve(A.load(a.anim)).then(u => { if (!u || !u.act) return; o.u = u; const L = u.act[a.idle].f.map(f => f[5]).sort((p, q) => p - q); o.vh = L[L.length >> 1] || 200; o.clip = u.act[a.idle]; o.t0 = G.t;
        G.STORY.later(30 + k * 40, () => { if (G.BANTER && G.BANTER.bubble) G.BANTER.bubble(o, a.say); else G.UI.toast(a.name + '：' + a.say); }); }, () => 0); }
    if (i) G.UI.banner('援軍', d.list.filter(a => !a.need || a.need()).map(a => a.name).join('・') + ' 加入戰鬥'); }
  function clear() { if (!ALLY.list.length) return; G.NPC = G.NPC.filter(n => !n.ally); ALLY.list.length = 0; }
  if (B && B.start) { const bs = B.start; B.start = function (id) { const r = bs.apply(this, arguments); clear(); if (r !== null && AL[id]) G.STORY.later(50, () => { if (B.enc && B.enc.id === id) spawnAllies(id); }); return r; }; }
  const alive = e => e && e.st !== 'dead' && e.hp > 0 && !(e.alpha === 0);
  function target(o) { let best = null, bd = 1e9; const heads = G.E.some(e => e.head && alive(e) && !/^(sleep|cut|wake)$/.test(e.s));
    for (const e of G.E) { if (!alive(e) || (heads && !e.head) || e.inv > 30 || (e.head && /^(sleep|cut|wake)$/.test(e.s))) continue; const d = Math.hypot(e.x - o.x, (e.y - o.y) * 1.4); if (d < bd) { bd = d; best = e; } } return best; }
  function allyStep(o) { if (!G.NPC.includes(o)) G.NPC.push(o); if (!o.u) return; o.t++; o.alpha = Math.min(1, o.alpha + 0.05); const a = o.def, u = o.u;
    if (o.st === 'atk') { const ms = (G.t - o.t0) * 16.7, dur = A.dur(o.clip) || 700;
      if (!o.hit && ms >= dur * 0.45) { o.hit = 1; const e = o.tg; if (alive(e) && Math.hypot(e.x - o.x, (e.y - o.y) * 1.4) < HH() * 2 * Math.max(1, e.size || 1)) {
          G.damageOni(e, a.k, true, false, { party: o, atk: Math.max(10, (G.RPG.S && G.RPG.S.atk) || 20), crit: 10, critD: 150 });
          if (G.VX && G.VX.impact) G.VX.impact({ x: e.x, y: e.y, z: 0.6, big: 1 }); G.SC.shake = Math.max(G.SC.shake || 0, 3); } }
      if (ms >= dur) { o.st = 'idle'; o.clip = u.act[a.idle]; o.t0 = G.t; o.cd = 70 + Math.random() * 40; } return; }
    const e = o.tg = target(o); if (o.cd > 0) o.cd--;
    if (!e) { const dx = H.x - 70 * o.face - o.x; if (Math.abs(dx) > 60) { o.x += Math.sign(dx) * 2; o.clip = u.act[a.walk] || u.act[a.idle]; } else o.clip = u.act[a.idle]; return; }
    const many = ALLY.list.length > 1, side = many ? (o.k % 2 ? 1 : -1) : (o.x < e.x ? -1 : 1), tx = e.x + side * HH() * (1.15 + 0.35 * (o.k >> 1)) * (e.bb ? Math.max(1, e.size || 1) : 1), ty = e.y + (many ? (o.k - 1) * 30 : (o.y > e.y ? 14 : -14)), dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy);
    o.face = e.x > o.x ? 1 : -1;
    if (d > 10) { const s = Math.min(d, 2.6), nx = o.x + dx / d * s, ny = o.y + dy / d * s; if (!SC.walkable || SC.walkable(nx, ny)) { o.x = nx; o.y = ny; } else o.x = nx; o.clip = u.act[a.walk] || u.act[a.idle]; }
    if (d <= 10 || Math.hypot(e.x - o.x, (e.y - o.y) * 1.4) < HH() * 1.6 * Math.max(1, e.size || 1)) { if (d <= 10) o.clip = u.act[a.idle]; if (o.cd <= 0) { o.st = 'atk'; o.hit = 0; o.clip = u.act[a.atk[Math.floor(Math.random() * a.atk.length)]] || u.act[a.idle]; o.t0 = G.t; } } }
  const st2 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st2(); if (!ALLY.list.length) return;
    const enc = B && B.enc; if (!enc || enc.done || SC.id !== ALLY.list[0].sid) { for (const o of ALLY.list) o.alpha -= 0.04; if (ALLY.list.every(o => o.alpha <= 0) || SC.id !== ALLY.list[0].sid) clear(); return; }
    if (G.mode !== 'play' || G.DLG.active()) return; for (const o of ALLY.list) allyStep(o); };
  const dn0 = G.drawNpc; G.drawNpc = function (n) { if (!n.ally || n.allyU) return dn0(n);   /* r3.293.5：頭目友軍（allyU）交給頭目繪製；原本被這裡攔下又沒有 n.u／n.clip，整隻不畫，只看得到招式 */ if (!n.u || !n.clip || n.alpha <= 0) return;
    const s = SC.depth(n.y), sc = HH() * n.hk * s / (n.vh || 200), ms = n.st === 'atk' ? Math.min((G.t - n.t0) * 16.7, (A.dur(n.clip) || 700) - 1) : (G.t - (n.t0 || 0)) * 16.7, fr = A.frameAt(n.st === 'atk' ? n.clip : Object.assign({}, n.clip, { loop: true }), ms), c = G.ctx;
    c.save(); c.globalAlpha = 0.3 * n.alpha; c.fillStyle = '#1e140a'; c.beginPath(); c.ellipse(n.x, n.y, HH() * n.hk * 0.42 * s, HH() * n.hk * 0.11 * s, 0, 0, 6.283); c.fill(); c.restore();
    A.draw(n.u, fr, n.x, n.y, sc, n.face * (n.nat || 1) < 0, n.alpha);
    const y = n.y - HH() * n.hk * s * 1.08; if (!n.noName) G.txt(n.name, n.x, y - 6, 9, '#bfe3ff', 'center'); };

  /* ---------- r3.143.0：暫時出場的支援角色（不靠劇情援軍名單，不需頭目戰） ---------- */
  const CAM = ALLY.cam = [];
  function camAdd(a, o) { G.NPC.push(o); CAM.push(o); Promise.resolve(A.load(a.anim)).then(u => { if (!u || !u.act || !u.act[a.idle]) { camDel(o); return; } o.u = u; const L = u.act[a.idle].f.map(f => f[5]).sort((p, q) => p - q); o.vh = L[L.length >> 1] || 200; o.clip = u.act[a.idle]; o.t0 = G.t;
      if (a.say) { if (G.BANTER && G.BANTER.bubble) G.BANTER.bubble(o, a.say); else G.UI.toast(a.name + '：' + a.say); } }, () => camDel(o)); return o; }
  function camDel(o) { const i = CAM.indexOf(o); if (i >= 0) CAM.splice(i, 1); G.NPC = G.NPC.filter(n => n !== o); }
  function camAtk(o, e) { const a = o.def, u = o.u; if (!u) return; o.st = 'atk'; o.hit = 0; o.tg = e || o.tg; o.clip = u.act[a.atk[Math.floor(Math.random() * a.atk.length)]] || u.act[a.idle]; o.t0 = G.t; if (o.tg) o.face = o.tg.x > o.x ? 1 : -1; }
  /* a：{ name, anim, idle, walk, atk[], hk, nat, say }；opt：{ onHit(o, e), pet, near } */
  ALLY.cameo = function (a, opt) { opt = opt || {}; const e = opt.pet ? null : target(H), side = e ? (H.x < e.x ? -1 : 1) : (H.face || 1);
    const x = opt.pet ? H.x - (H.face || 1) * HH() * 0.7 : (e ? e.x + side * HH() * 1.2 * Math.max(1, e.bb ? e.size || 1 : 1) : H.x + side * 80), y = opt.pet ? H.y + 10 : (e ? e.y + 8 : H.y);
    return camAdd(a, { ally: 1, cam: 1, pet: !!opt.pet, noName: !!opt.pet, anim: a.anim, def: a, name: a.name, x, y, face: e ? (e.x > x ? 1 : -1) : 1, hk: a.hk, nat: a.nat, st: 'idle', t: 0, alpha: 0, sid: SC.id, onHit: opt.onHit, tg: e, go: !opt.pet }); };
  /* 天上落下（箭雨／砲彈）：kind＝'arrow'｜'shell'；落地時 onLand(e) */
  ALLY.rain = function (e, kind, onLand, delay) { if (!e || !G.VX || !G.VX.custom) { if (onLand) onLand(e); return; } const T = kind === 'shell' ? 34 : 22, dir = kind === 'shell' ? -1 : (Math.random() < 0.5 ? -1 : 1), ox = (Math.random() - 0.5) * HH() * 0.5;
    G.VX.custom((o, c) => { const q = Math.min(1, (o.t - (o.d || 0)) / T); if (q < 0 || q >= 1) return; const k = HH() * SC.depth(e.y), x1 = e.x + ox, y1 = e.y, x0 = x1 + dir * k * (kind === 'shell' ? 4 : 1.2), y0 = y1 - k * (kind === 'shell' ? 5 : 4);
        const x = x0 + (x1 - x0) * q, y = y0 + (y1 - y0) * q - (kind === 'shell' ? Math.sin(q * Math.PI) * k * 1.2 : 0); c.save();
        if (kind === 'shell') { const g = c.createRadialGradient(x, y, 0, x, y, k * 0.32); g.addColorStop(0, 'rgba(255,200,120,.8)'); g.addColorStop(1, 'rgba(255,120,40,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, k * 0.32, 0, 6.283); c.fill(); c.fillStyle = '#1e1a18'; c.beginPath(); c.arc(x, y, k * 0.13, 0, 6.283); c.fill(); }
        else { const ang = Math.atan2(y1 - y0, x1 - x0), L = k * 0.8; c.strokeStyle = 'rgba(255,235,200,.35)'; c.lineWidth = Math.max(3, k * 0.07); c.beginPath(); c.moveTo(x - Math.cos(ang) * L * 1.6, y - Math.sin(ang) * L * 1.6); c.lineTo(x, y); c.stroke(); c.strokeStyle = '#3a2a1c'; c.lineWidth = Math.max(2, k * 0.035); c.beginPath(); c.moveTo(x - Math.cos(ang) * L, y - Math.sin(ang) * L); c.lineTo(x, y); c.stroke();
          c.fillStyle = '#d8d0c0'; c.beginPath(); c.moveTo(x, y); c.lineTo(x - Math.cos(ang - 0.4) * k * 0.14, y - Math.sin(ang - 0.4) * k * 0.14); c.lineTo(x - Math.cos(ang + 0.4) * k * 0.14, y - Math.sin(ang + 0.4) * k * 0.14); c.fill(); }
        c.restore(); }, T + 2, 'o', { d: delay || 0, step(o, t) { if (t === T - 1) { try { if (onLand) onLand(e); } catch (x) { console.warn('rain', x); }
          if (kind === 'shell' && G.VX.smoke) G.VX.smoke({ x: e.x + ox, y: e.y, z: 0.4 * HH(), n: 4 }); if (G.VX.impact) G.VX.impact({ x: e.x + ox, y: e.y, z: 0.5, big: kind === 'shell' ? 1 : 0 }); } } }); };
  ALLY.strike = function (o, e) { if (o && o.u && o.st !== 'atk') camAtk(o, e); };
  function camStep(o) { if (!G.NPC.includes(o)) G.NPC.push(o); if (!o.u) return; o.t++; const a = o.def, u = o.u;
    if (o.out) { o.alpha -= 0.06; if (o.alpha <= 0) camDel(o); return; } o.alpha = Math.min(1, o.alpha + 0.08);
    if (o.st === 'atk') { const ms = (G.t - o.t0) * 16.7, dur = A.dur(o.clip) || 700;
      if (!o.hit && ms >= dur * 0.45) { o.hit = 1; const e = o.tg && alive(o.tg) ? o.tg : target(o); try { if (o.onHit) o.onHit(o, e); } catch (x) { console.warn('cameo', x); } if (e && G.VX && G.VX.impact) G.VX.impact({ x: e.x, y: e.y, z: 0.6, big: 1 }); }
      if (ms >= dur) { o.st = 'idle'; o.clip = u.act[a.idle]; o.t0 = G.t; if (!o.pet) o.out = 1; } return; }
    if (o.pet) { const tx = H.x - (H.face || 1) * HH() * 0.7, ty = H.y + 10, dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy);   // 跟在主角身邊
      if (d > 30) { const s = Math.min(d, 3.2); o.x += dx / d * s; o.y += dy / d * s; o.face = dx > 0 ? 1 : -1; o.clip = u.act[a.walk] || u.act[a.idle]; } else o.clip = u.act[a.idle]; return; }
    if (o.go) { const e = o.tg && alive(o.tg) ? o.tg : (o.tg = target(o)); if (!e) { o.out = 1; return; } const side = o.x < e.x ? -1 : 1, tx = e.x + side * HH() * 1.15 * (e.bb ? Math.max(1, e.size || 1) : 1), ty = e.y + 8, dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy);
      o.face = e.x > o.x ? 1 : -1; if (d > 10 && o.t < 90) { const s = Math.min(d, 3.4); o.x += dx / d * s; o.y += dy / d * s; o.clip = u.act[a.walk] || u.act[a.idle]; } else { o.go = 0; camAtk(o, e); } } }
  { const st3 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st3(); if (!CAM.length) return; for (const o of CAM.slice()) { if (o.sid !== SC.id) { camDel(o); continue; } if (G.mode === 'play' && !G.DLG.active()) camStep(o); } }; }

  /* ======================= 5. 鎌鼬三兄弟留在風口河灘 ======================= */
  const KM = [['鎌鼬長兄', 'kama1_idle_left3q', 1.1, 0, 0], ['鎌鼬次兄', 'kama2_idle_left3q', 1.0, 64, 14], ['鎌鼬三弟', 'kama3_idle_left3q', 0.95, 124, -6]];   /* r3.266.1：巢邊和村裡、城裡同一個體型（原本巢邊小 44%，搬到村裡突然變大） */
  let km = [], kt = 0;
  const st3 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st3(); if (++kt % 30) return;
    const want = SC.id === 'W_R01_07' && F().nest && !Q.isDone('c1_b_patrol');
    if (!want) { if (km.length) { G.NPC = G.NPC.filter(n => !km.includes(n)); km = []; } return; }
    for (const n of km) if (!G.NPC.includes(n)) G.NPC.push(n);
    const c = (SC.def.nodes || {}).alcove_forecourt || [790, 578];
    for (const [name, clip, hk, dx, dy] of KM) { if (km.some(n => n.name === name)) continue; if (G.NPC.some(n => n.name === name && !km.includes(n))) continue;   // 長兄若已由委託標記站著就不重複
      const o = { anim: 'b_kama', hk, nat: -1, name, x: c[0] + 110 + dx, y: c[1] + dy, face: -1 }; G.NPC.push(o); km.push(o);
      Promise.resolve(A.load('b_kama')).then(u => { if (u && u.act) { o.u = u; o.clip = u.act[clip]; } }, () => 0); }
    // 委託標記站出長兄 → 移除自己放的長兄
    const dup = km.find(n => n.name === '鎌鼬長兄'); if (dup && G.NPC.some(n => n.name === '鎌鼬長兄' && n !== dup)) { G.NPC = G.NPC.filter(n => n !== dup); km = km.filter(n => n !== dup); } };
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { km = []; clear(); return en0(id); };
})();
