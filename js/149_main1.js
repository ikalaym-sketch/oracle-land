/* ==========================================================================
 * 神諭之地 — 149_main1.js
 * 版本    : r3.897.0  (2027-01-03)　鐵心磨刀石重排：第一次只看刀、交石頭給鐵心本人、刀只給一次、鍛冶舖只開一次；野外圖看板精英與討伐不再被清掉或出不來；任務牌子一直在要找的人頭上；不撓、剛勁、療傷、五行數值修正
 * 舊版    : r3.894.0  (2027-01-03)　新手教學重做（五個人、選單教學、白丸陪練、鐵心強化）；任務追蹤全部任務共用一套指路；劇情走位被擋住時直接走過去；河童改用水妖叫聲
 * 舊版    : r3.889.0  (2027-01-02)　對話、閒聊、站在地圖上的人、物件圖全部用編號對應（半身像不再用名字找）；補人物與物件編號，發佈前檢查漏編號；妖怪與夥伴音效加大、音效大小改在最後輸出調；馬牛不能穿過；宙斯影子；妖怪村樹根；石像之庭三人與碎石；同行的人在場時任務說不到話修好
 * 舊版    : r3.888.0  (2027-01-02)　外傳、守護之龍、終章的物件不能再穿過去，終章 53 張圖重擺物件；終章妖怪縮到跟本傳同級；諸神、德古拉、英靈隊長與天京六位新居民，走動、聊天、名牌跟本傳同一套；士兵會上前打妖怪；西域商人；頭目變身不再被震開打斷
 * 舊版    : r3.887.0  (2027-01-01)　劇情人物都是居民：會走動、互相聊天、跟蒼真一來一往；同一個人不再出現兩個；人會找路，不走到水面、不穿過房子；河岸町可走範圍重做
 * 舊版    : r3.885.0  (2027-01-01)　所有人都會走動、開場不再衝到面前、名牌跟人不重疊、頭目兩段狂暴與免疫冰凍、招式警戒重做、全部招式音效與擊退、留守夥伴、神社守城戰、五個小任務
 * 說明    : 主線補完與後日談、抉擇影響
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *            860　87_story2
 *            950　96_choice
 *           1430　148_link
 *           1440　149_main1
 *           2740　292_main_more
 * ========================================================================== */

/* ■ 87_story2
 * 說明    : 劇情觸發與章節流程整理：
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
 */
G.MOD(860, '87_story2', (function () {
  'use strict';
  const Q = G.QST, SC = G.SC, A = G.ANIM, H = G.H, HH = G.FN.hh, F = G.FN.flags; if (!Q || !SC) return;
  const say = G.FN.say, C = G.FN.choice;

  /* ======================= 1. 站位表：人站在定點等，玩家點了對話才開始（r3.879.0；原本走近就自動開口，人常常還沒站好） ======================= */
  // key＝任務id:步驟序（0 起算）；at／dx／dy＝定點；who＝主要人物（名字→圖由 59_stage 解析）；with＝旁邊的人；label＝標記文字
  const NEAR = G.DATA['87_story2'].NEAR;
  /* ---------- 站位人物 ---------- */
  function stand(spec, x, y, m) { const p = (SC.snap && SC.snap(x, y, 'walk', 120)) || [x, y];
    const nm = spec.who || spec.name, same = n => n && n.name && nm && (n.name === nm || (G.CAST && G.CAST.same(n.name, nm)));
    if (nm && G.STAGE && G.STAGE.lead) { const py = G.STAGE.lead(nm, p[0], p[1], () => !m.dead && !m.fired && Q.marks.includes(m)); if (py) { m.led = 1; m.lp = [py, p[0], p[1]]; (m.re = m.re || []).push(py); return null; } }   /* 他就在隊伍裡：本人走過去，不另外放一個 */
    if (nm) { const here = G.NPC.find(n => same(n) && !n.ally && !(m.sts || []).includes(n)); if (here) { m.reuse = 1; (m.re = m.re || []).push(here); return here; } }   // 地圖上本來就站著這個人 → 直接用他
    if (spec.anim) { const o = { anim: spec.anim, hk: spec.hk || 1, nat: spec.nat || 1, name: spec.name, x: p[0], y: p[1], face: -1, _R: m.main0 && (m.main0.with || []).length ? 110 : 260 }; G.NPC.push(o); (m.sts = m.sts || []).push(o);
      Promise.resolve(A.load(spec.anim)).then(u => { if (!u || !u.act || m.dead) return; o.u = u; o.clip = u.act[spec.clip] || u.act[Object.keys(u.act).find(k => /idle/.test(k))]; }, () => 0); return o; }
    const f = G.STAGE && G.STAGE.find(spec.who); if (!f) return null;
    if (f.k === 'npc') { const o = { npc: f.npc, name: spec.who, x: p[0], y: p[1], face: -1 }; G.NPC.push(o); (m.sts = m.sts || []).push(o); return o; }
    if (f.k === 'amb') { if (!G.AMB) return null; G.AMB.add(f.u, p[0], p[1], { name: spec.who, hold: true, pace: 1, px: p[0], py: p[1], R: m.main0 && (m.main0.with || []).length ? 110 : 280 }).then(n => { if (!n) return; if (m.dead) { G.AMB.remove(n); return; } (m.ns = m.ns || []).push(n); n.face = H.x < n.x ? -1 : 1; if (m.spec === spec) m.n0 = n; }); return null; }
    const key = f.key && f.key(); if (!key) return null;
    return stand({ anim: key, clip: f.cn || (G.STAGE.CN && G.STAGE.CN[spec.who]), hk: f.hk || 1, nat: f.nat || 1, name: spec.who }, p[0], p[1], m); }
  Q.stand = stand;   /* r3.767.0：給 350 神州劇情用（依名字把舊人物站到定點） */
  function point(c) { const d = SC.def, n = d.nodes || {}, b = n[c.at] || n.center || d.start || [d.w / 2, d.h * 0.66]; return [b[0] + (c.dx || 0), b[1] + (c.dy || 0)]; }
  Q.nearCut = function (q, step, s) { const c = NEAR[q.id + ':' + s.s] || step.near; if (!c) return false; if (!step.text) step.text = c.who ? '和' + c.who + '說話' : '查看' + (c.label || '');
    let [x, y] = point(c); for (let k = 0; k < 4 && Q.marks.concat(G.HUB && G.HUB.marks || []).some(o => !o.dead && o.q !== q && o.x > -999 && Math.hypot(o.x - x, (o.y - y) * 1.4) < 70); k++) x += 90;   // 與其他互動點錯開（自己上一次的牌子不算，不然任務列每重排一次就跳開 90）
    const m = { id: q.id + ':near', q, x, y, label: c.label || c.who || '……', kind: c.who ? 'talk' : 'look', qmark: '?', main: !!q.main, near: 1, main0: c };
    m.need = (c.who ? 1 : 0) + (c.with || []).length; m.t0 = G.t;   /* r3.767.0：同場的人都站好、圖都載好才開始對話（最多等 10 秒，避免某人載不到卡死） */
    m.ready = () => (!m.lp || !(m.lp[0].x > -999) || Math.hypot(m.lp[0].x - m.lp[1], m.lp[0].y - m.lp[2]) < 40) && (m.sts || []).filter(o => o.npc || o.u).length + (m.ns || []).length + (m.re || []).length >= m.need || G.t - m.t0 > 600;
    /* 點下去先等人到齊（夥伴還在走過來、圖還在載），最多五秒 */
    m.run = () => { if (m.fired) return; m.fired = 1; G.UI.near = null; const sid = SC.id; let w = 0; const go = () => { if (m.dead || SC.id !== sid) return; if (G.DLG.active() || (!m.ready() && ++w < 75)) return G.STORY.later(4, go); tell(); }; go(); };
    const tell = () => { if (step.play && G.QSTAGE) return step.play(q, m, () => Q.next(q.id));   /* r3.849.0：play＝這一段自己演（拔釘） */ const L = typeof step.lines === 'function' ? step.lines() : (step.lines || []); G.DLG.start(L, () => Q.next(q.id)); };
    Q.marks.push(m);
    if (c.who) { m.spec = { who: c.who }; const o = stand(m.spec, x, y, m); if (o) { m.st0 = o; if (m.reuse) { x = m.x = o.x; y = m.y = o.y; } } }
    for (const w of c.with || []) stand(w.anim ? Object.assign({}, w) : { who: w.who }, x + (w.dx || 0), y + (w.dy || 0), m);
    return true; };
  /* 牌子一直在那個人頭上：who＝主要的人，沒寫 who 就是 with 的第一個（三兄弟＝長兄）。夥伴走過來的那種，走到了才跟 */
  function onHead(m) { const c = m.main0 || {}, w0 = (c.with || [])[0], w = c.who || (w0 && (w0.who || w0.name)); if (!w) return; const is = n => n && n.x > -900 && n.name && (n.name === w || (G.CAST && G.CAST.same(n.name, w)));
    let o = [m.st0, m.n0].concat(m.re || [], m.ns || [], m.sts || []).find(is); if (!o && m.lp) { o = m.lp[0]; if (!(o.x > -900) || Math.hypot(o.x - m.lp[1], o.y - m.lp[2]) > 60) return; } if (o) { const p = o.at || [o.x, o.y]; m.x = p[0]; m.y = p[1]; } }
  let tk = 0;
  const st0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st0();
    for (const m of Q.marks) if (m.near && !m.dead && !m.fired) onHead(m);
    if (++tk % 4) return; for (const m of Q.marks) if (m.sts && !m.dead) for (const n of m.sts) if (!G.NPC.includes(n)) G.NPC.push(n); };

  /* ======================= 2. 戰後定點：章節頭目 ======================= */
  const T1 = () => (G.STORY_T1 && G.STORY_T1.kamaWin) || G.LN('87_story2.1');
  const POST = [
    { ch: 1, map: 'W_R01_07', need: () => F().kamaBeat && !F().nest, name: '鎌鼬三兄弟', next: '帶小太回水車村找阿松',
      near: { at: 'alcove_forecourt', who: null, label: '巢邊的鎌鼬', with: [{ anim: 'b_kama', clip: 'kama1_idle_left3q', hk: 1.1, nat: -1, name: '鎌鼬長兄', pid: 'kamaitachi' }, { anim: 'b_kama', clip: 'kama2_idle_left3q', hk: 1.0, nat: -1, name: '鎌鼬次兄', dx: 64, dy: 14 }, { anim: 'b_kama', clip: 'kama3_idle_left3q', hk: 0.95, nat: -1, name: '鎌鼬三弟', dx: 124, dy: -6 }, { who: '小太', dx: -70, dy: 8 }] },
      lines: () => T1(), done() { F().nest = true; G.HUB && G.HUB.chapterClear(1); } },
    { ch: 2, map: 'W_R02_06', boss: 'boss_W_R02_06', name: '河童大將', pid: 'kappa_general', next: '回共岸河堤，告訴兩村的人', near: { at: 'center', dx: 140, dy: -20, who: '河童大將' },
      lines: () => [...(C('c2_stone') === 'kappa' ? G.LN('87_story2.4') /* r3.767.0：交給河童那條打的是蛟幼體 */
        : G.LN('87_story2.5')),
        C('c2_stone') === 'kappa' ? say('kappa_elder', '（河童們從蘆葦裡冒出頭來。）大將！村子沒事！是這位人類帶著我們找到封印石的！') : say('shiro', '東村的水閘撐住了。再晚一天，就難說了。'),
        ...G.LN('87_story2.2'), ...(G.C2SHION ? G.C2SHION() : []), ...G.LN('87_story2.3')] },   /* r3.754.0：汐音在這裡提出加入 */
    { ch: 3, map: 'W_R03_05', boss: 'boss_W_R03_05', name: '九尾', pid: 'kyubi', next: '回迎賓大廳，讓迎親隊重新出發', near: { at: 'center', dx: 150, dy: -30, who: '九尾', with: [{ who: '葛葉', dx: -80, dy: 10 }] },
      lines: () => [...G.LN('87_story2.6'), ...(G.SAVE.data.flags.c3calm ? G.LN('87_story2.9') : G.SAVE.data.flags.c3draw ? G.LN('87_story2.10') : []), ...G.LN('87_story2.7'), ...(C('c3_bride') === 'follow' ? G.LN('87_story2.11') : G.LN('87_story2.12')),
        C('c3_bride') === 'follow' ? say('kyubi', '你跟在牠後面看了一路，卻沒有揭穿牠。……是想看清楚牠的主人是誰吧。聰明，但很危險。') : say('kyubi', '你在迎親隊裡就揭穿了牠。狐族欠你一份人情。'),
        ...G.LN('87_story2.8')] },
    { ch: 4, map: 'W_R04_07', boss: 'boss_W_R04_07', name: '雷獸', pid: 'raiju', next: '回礦工驛站，告訴平八和天狗長者', near: { at: 'center', dx: 150, who: '雷獸' },
      /* r3.849.0：七根釘由蒼真一根一根拔，每拔一根雷獸的樣子就好一點 */
      play: (q, m, nx) => G.QSTAGE.scene({ q, done: nx }, S => { const st = m.st0, bx = st ? st.x : 985, by = st ? st.y : 611, OB = G.FN.objImg, HY = G.FN.hhAt; if (st) st.x = -5000;
        const B = S.pet('b_raiju', bx, by, 1.5, { name: '雷獸', pid: 'raiju', act: 'raijuo_down_right3q', fz: 5, face: -1 }); S.here('雷獸'); S.cam(bx - 60, by - 60);
        const P = [[0.12, 0.62], [0.26, 0.4], [0.38, 0.3], [0.5, 0.24], [0.62, 0.36], [0.72, 0.3], [0.9, 0.42]], R = [-0.34, -0.16, 0.1, -0.08, 0.2, -0.22, 0.3], N = P.map((_, i) => S.prop(OB('seal_nail'), bx, by + 1, { wk: 0.19, cutB: 0.3, rot: R[i], base: 1 }));
        const put = () => N.forEach((n, i) => { if (!n || n.fly) return; const p = S.petAt(B, P[i][0], P[i][1]); n.x = p[0]; n.y = by + 1 + i * 0.1; n.bob = p[1] - n.y; }); S.every(put); put();
        const T = [G.LN('87_story2.13'), G.LN('87_story2.14'), G.LN('87_story2.15'), () => [...G.LN('87_story2.16'), Q.ifp('shiro', '……有雷的味道了。剛才只聞得到鐵。')], G.LN('87_story2.17'), null, G.LN('87_story2.18')];
        const spark = (x, y, k) => { S.fx('b_raiju', 'raijuo_electric_burst', { x, y, size: HY(by) * k, by: 'w', tpf: 3, add: 1 }); G.AU && G.AU.sfx && G.AU.sfx('heavy'); SC.shake = Math.max(SC.shake || 0, 4 + k * 2); };
        const pull = (i, cb) => { const n = N[i], x0 = n.x, y0 = n.y + n.bob, k = HY(by); n.fly = 1; H.face = x0 < H.x ? -1 : 1; spark(x0, y0 - k * 0.1, i === 0 ? 1.5 : 1.0); if (i === 0) S.later(8, () => spark(H.x + H.face * k * 0.2, H.y - k * 0.55, 1.1)); if (i === 1) S.smoke(x0, y0 + k * 0.2, 0.8);
          const gx = x0 - k * (0.35 + (i % 3) * 0.12), gy = by + k * (0.16 + (i % 2) * 0.12); let t = 0; const f = S.every(() => { t++; if (t <= 12) { n.y = by + 2; n.bob = y0 - n.y - t * k * 0.03; return; } const u = Math.min(1, (t - 12) / 16); n.x = x0 + (gx - x0) * u; n.rot += 0.2; n.y = by + 2; n.bob = (y0 - k * 0.36) * (1 - u) + gy * u - Math.sin(u * 3.14) * k * 0.3 - n.y; if (u < 1) return; S.off(f); S.drop(n); S.prop(OB('seal_nail_pulled'), gx, gy, { wk: 0.3 }); G.AU && G.AU.sfx && G.AU.sfx('hit'); cb(); }); };
        const pose = i => { if (i === 2) B.fz = 4; if (i === 4) B.fz = 3; }, next = i => { S.z.note = '鐵釘　' + i + '／7'; if (i >= 7) return S.later(20, after); const n = N[i], hp = [n.x, by + 54];
          S.pt('n' + i, hp[0], hp[1], i === 6 ? '額頭上的鐵釘' : '鐵釘', () => { S.rm('n' + i); const go = (L, c2) => pull(i, () => { pose(i); S.later(14, () => S.say(L, c2 || (() => next(i + 1)))); });
            if (i === 5) return S.ask(G.LN('87_story2.19'), [['一口氣拔出來', [], 1], ['慢慢轉出來', [], 2]], v => { if (v === 1) { go(G.LN('87_story2.20')); S.later(6, () => S.fx('b_raiju', 'raijuo_bolt', { x: bx + 90, y: by - 120, size: HY(by) * 2.6, by: 'h', anc: 'b', tpf: 3, add: 1 })); return; }
              let t = 0; const n5 = N[5], r0 = n5.rot, f = S.every(() => { t++; n5.rot = r0 + Math.sin(t * 0.12) * 0.22; if (t < 70) return; S.off(f); go(G.LN('87_story2.21')); }); });
            if (i === 6) return S.say(G.LN('87_story2.22'), () => { S.go(B, bx - HY(by) * 0.16, by, null, 0.5); S.later(34, () => go(T[6])); });
            go(typeof T[i] === 'function' ? T[i]() : T[i]); }, { obj: null, free: 1 }); };
        const after = () => { S.z.note = null; S.say([...G.LN('87_story2.23'),
            C('c4_well') === 'seal' ? say('soma', '井已經封了。雷不會再被挖走了。') : say('soma', '雷脈改道了。以後礦場只取多出來的那一份。')], () => { B.fz = undefined; B.act = 'raijuo_idle_right3q'; B.x = bx; spark(bx, by - HY(by) * 0.7, 1.6);
            S.later(40, () => S.say(G.LN('87_story2.24'), () => { B.act = 'raijuo_run_right3q'; B.spdK = 0.5; S.go(B, H.x + HY(by) * 0.85, H.y - 4, () => { B.act = 'raijuo_idle_right3q'; B.spdK = 1;
              S.say(G.LN('87_story2.25'), () => { B.face = 1; B.act = 'raijuo_run_right3q'; B.spdK = 0.55; S.fx('b_raiju', 'raijuo_storm_cloud', { x: B.x + HY(by) * 1.8, y: by - HY(by) * 0.5, size: HY(by) * 3, by: 'w', tpf: 9, a: 0.85 }); S.off2(B, 1, () => { S.cam(); S.say(G.LN('87_story2.26'), () => S.end()); }, 2); }); }, 1.0); })); }); };
        S.say(G.LN('87_story2.27'), () => { S.cam(); next(0); }); }),
      lines: () => G.LN('87_story2.28') },
    { ch: 5, map: 'W_R05_07', boss: 'boss_W_R05_07', name: '鬼王', pid: 'oniou', next: '把火種帶回炭里大街', near: { at: 'center', dx: 150, who: '鬼王' },
      lines: () => [...G.LN('87_story2.29'),
        C('c5_truth') === 'truth' ? say('oniou', '你放了權太。一個人類，替一個鬼說了真話。……這種事，我活了五百年才第一次看到。') : say('oniou', '權太被抓了，對吧。……人類，就是這樣。'),
        ...G.LN('87_story2.30')],
      /* r3.849.0：拿到火以後，葛葉用狐火包住火種，走工匠坡回炭里；路上有人來搶 */
      more: [{ t: 'fn', map: 'W_R05_06', at: 'east_arrival', text: '護著火，走回炭里', run: (q, done) => { if (!G.QSTAGE) return done(); const warm = Q.isDone('c5_s_thunder'), ib = C('c5_ibaraki') === 'silver' && C('c5_truth') === 'truth', fr = G.QSTAGE.frm;
          /* 茨木順路來幫忙：跳下來，追著最近的敵人打 */
          const help = c => { const x0 = Math.max(120, Math.min(1550, c.lx + 190)), y0 = c.ly - 10, n = { x: x0, y: y0, z: 0, pet: { type: 'p_ibaraki_1', k: 1.2 }, qsdraw: G.QSTAGE.drawPet, name: '茨木', pid: 'ibaraki', deco: 1, hold: true, keep: 1, _evc: 1, _qsKeep: 1, st: 'idle', face: -1, act: 'idle' }; A.load('p_ibaraki_1').catch(() => 0); G.NPC.push(n); n.z = 320; let t = 0, cd = 0, said = 0;
            G.QSTAGE.tick(() => { if (SC.id !== 'W_R05_06' || (!G.QSTAGE.C && t > 60)) { n.a = (n.a === undefined ? 1 : n.a) - 0.03; if (n.a > 0 && SC.id === 'W_R05_06') return; G.NPC = G.NPC.filter(k => k !== n); return false; }
              t++; if (n.z > 0) { n.z = Math.max(0, n.z - 16); if (!n.z) { SC.shake = 8; G.QSTAGE.play('x2_core', 'fx_dust', { x: n.x, y: n.y, size: HH() * 1.6, by: 'w', tpf: 3, a: 0.8, layer: 'g' }); } return; }
              if (!said && !G.DLG.active()) { said = 1; G.DLG.start(G.LN('87_story2.31')); }
              if (!G.DLG.active()) { const L = (G.QSTAGE.C ? G.QSTAGE.C.list : []).filter(e => e.st !== 'dead' && e.hp > 0 && !(e.delay > 0)).sort((a, b) => Math.abs(a.x - n.x) - Math.abs(b.x - n.x)), e = L[0], k = HH() * SC.depth(n.y); if (cd > 0) cd--;
                if (e) { const dx = e.x - n.x, dy = e.y - n.y, d = Math.hypot(dx, dy * 1.4); if (Math.abs(dx) > 4) n.face = Math.sign(dx); if (d > k * 0.9) { if (cd < 14) { G.goStep(n, e.x, e.y, 3, 1); n.act = 'run'; } } else if (cd <= 0) { cd = 46; n.act = ['heavy_punch', 'uppercut', 'drive_elbow'][t % 3]; n.ph = -G.t * 16.7; G.STORY.later(10, () => { if (e.st !== 'dead') { G.damageOni(e, 2.6, true, false, { party: { face: n.face }, atk: (G.RPG.S || {}).atk || 50, crit: 10, critD: 160 }); try { G.YSK.ELFX.go(H, 'cross_cut', e.x, e.y - k * 0.45, {}, 26); } catch (x) {} } }); } else if (cd < 12) n.act = 'idle'; }
                else if (cd <= 0) { const c1 = G.QSTAGE.C; if (c1 && Math.abs(c1.lx + 90 - n.x) > 30) { n.face = Math.sign(c1.lx + 90 - n.x); n.x += n.face * 1.6; n.act = 'walk'; } else n.act = 'idle'; } } }); };
          G.QSTAGE.convoy({ map: 'W_R05_06', path: ['east_arrival', 'center', 'west_arrival'], speed: 0.74, title: '護送火種', sub: '別讓人靠近葛葉手上的火', barLabel: '火', hitDmg: warm ? 4 : 7, failTitle: '火滅了', failLines: G.LN('87_story2.32'), doneToast: '火還亮著',
            members: [{ u: 'p_kuzuha_1', name: '葛葉', pid: 'kuzuha', off: 0, dy: 0, lead: 1 }],
            /* 她手上：狐火在外、火種在內；火越弱越小 */
            draw: (cx, c) => { const n = c.lead; if (!n) return; const k = HH() * SC.depth(n.y), q = 0.45 + c.hp / 180, x = n.x + (n.face || -1) * k * 0.26, y = n.y - k * 0.62, fl = c.flick > 0 ? 0.5 + 0.5 * ((G.t >> 1) % 2) : 1; cx.save(); cx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { const a = G.t * 0.05 + i * 2.1; fr('fx_foeorb', 'fox', Math.floor(G.t / 5 + i) % 4, x + Math.cos(a) * k * 0.13, y + Math.sin(a) * k * 0.07, { size: k * 0.36, a: 0.55 * fl, tint: '120,190,255', flip: Math.sin(a) > 0 }); } cx.restore(); fr('fx_foeorb', 'fire', Math.floor(G.t / 6) % 4, x, y - k * 0.1, { size: k * 0.52 * q, by: 'h', a: fl }); },
            intro: G.LN('87_story2.33').concat(warm ? G.LN('87_story2.34') : []),
            ambush: [{ at: 0.2, n: 4, foes: ['onichochin', 'kageshinobi'], side: 'front', dist: 340, title: '黑燈籠攔路', sub: '擋在葛葉前面', dlg: G.LN('87_story2.35') },
              { at: 0.46, n: 5, foes: ['kageshinobi', 'onichochin', 'kuroonmyo'], title: '又來了', sub: '兩邊都有' }, { at: 0.72, n: 6, foes: ['kuroonmyo', 'kageshinobi'], side: 'front', dist: 360, title: '最後一批', sub: '快到炭里了', on: ib ? help : null }],
            sfx: ['fx_foeorb', 'dark', '90,70,110', 0.9], hitOrb: ['fx_foeorb', 'fox'], lines: { wait: '別走太遠。風會吹到火。', low: '蒼真！要滅了！' },
            outro: G.LN('87_story2.36') }, done); } }] },
    { ch: 7, map: 'R07_OSAKABE_TRIAL', boss: 'boss_R07_OSAKABE_TRIAL', name: '長壁姬', pid: 'osakabe', next: '回兩岸城', near: { at: 'center', dx: 140, who: '長壁姬' },
      lines: () => [...G.LN('87_story2.37'),
        C('c7_paper') === 'seal' ? say('fumiya', '紙閣的古籍我封起來了，一本都沒燒。妳守了四百年的東西，還在。') : say('fumiya', '紙閣……燒了。可是我記得裡面寫的字。妳守過的東西，不會全部消失。'),
        ...G.LN('87_story2.38')] },
    { ch: 8, map: 'W_R08_07', boss: 'boss_W_R08_07', name: '酒吞童子', pid: 'shuten', next: '前往曙火營地', near: { at: 'center', dx: 150, who: '酒吞童子' },
      lines: () => [...G.LN('87_story2.39'),
        C('c8_feast') === 'raid' ? say('shuten', '你帶兵上山的事，我不會忘。……可是今天，你把我從符裡拉出來了。這筆帳，先放著。') : say('shuten', '你在宴上替鬼族說話……我聽到了。打我的時候，你也一刀都沒往要害砍。'),
        ...G.LN('87_story2.40')] },
    { ch: 9, map: 'BG_R09_TS01', boss: 'boss_BG_R09_TS01', name: '土蜘蛛', next: '和小雪一起回神社', near: { at: 'center', dx: 120, who: '八絃' },
      lines: () => [...G.LN('87_story2.41'), C('c9_spider') === 'spare' ? say('', '（小蜘蛛從八絃的袖子底下爬出來，一隻一隻靠到土蜘蛛身邊。）') : say('', '（巢裡空空的，沒有一點聲音。）'),
        ...G.LN('87_story2.42')] },
    { ch: 10, map: 'W_R10_07', boss: 'boss_W_R10_07', name: '綿津見', pid: 'watatsumi', next: '回泊岸漁港', near: { at: 'center', dx: 150, who: '綿津見' },
      lines: () => [...G.LN('87_story2.43'),
        C('c10_tide') === 'offer' ? say('watatsumi', '寶珠的碎片，我會好好收著。海裡的東西，道摩拿不走。') : say('watatsumi', '碎片你拿走吧。拒絕海神的人類……我倒想看看，你能走多遠。'),
        ...G.LN('87_story2.44')] }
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
    if (!e) { const dx = H.x - 70 * o.face - o.x; if (Math.abs(dx) > 60) { G.goStep(o, H.x - 70 * o.face, o.y, 2, 1); o.clip = u.act[a.walk] || u.act[a.idle]; } else o.clip = u.act[a.idle]; return; }
    const [tx, ty] = G.STAND.SPOT(o, e, HH() * 1.15 * (e.bb ? Math.max(1, e.size || 1) : 1)), dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy);
    G.STAND.turn(o, e.x - o.x);
    if (d > 10) { const s = Math.min(d, 2.6); G.goStep(o, tx, ty, s, 1); o.clip = u.act[a.walk] || u.act[a.idle]; }
    if (d <= 10 || Math.hypot(e.x - o.x, (e.y - o.y) * 1.4) < HH() * 1.6 * Math.max(1, e.size || 1)) { if (d <= 10) o.clip = u.act[a.idle]; if (o.cd <= 0) { o.st = 'atk'; o.hit = 0; G.STAND.turn(o, e.x - o.x, 1); o.clip = u.act[a.atk[Math.floor(Math.random() * a.atk.length)]] || u.act[a.idle]; o.t0 = G.t; } } }
  const st2 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st2(); if (!ALLY.list.length) return;
    const enc = B && B.enc; if (!enc || enc.done || SC.id !== ALLY.list[0].sid) { for (const o of ALLY.list) o.alpha -= 0.04; if (ALLY.list.every(o => o.alpha <= 0) || SC.id !== ALLY.list[0].sid) clear(); return; }
    if (G.mode !== 'play' || G.DLG.active()) return; for (const o of ALLY.list) allyStep(o); };
  const dn0 = G.drawNpc; G.drawNpc = function (n) { if (!n.ally || n.allyU) return dn0(n);   /* r3.293.5：頭目友軍（allyU）交給頭目繪製；原本被這裡攔下又沒有 n.u／n.clip，整隻不畫，只看得到招式 */ if (!n.u || !n.clip || n.alpha <= 0) return;
    const s = SC.depth(n.y), sc = HH() * n.hk * s / (n.vh || 200), ms = n.st === 'atk' ? Math.min((G.t - n.t0) * 16.7, (A.dur(n.clip) || 700) - 1) : (G.t - (n.t0 || 0)) * 16.7, fr = A.frameAt(n.st === 'atk' ? n.clip : Object.assign({}, n.clip, { loop: true }), ms), c = G.ctx;
    if (G.shE) G.shE(c, n.x, n.y, HH() * n.hk * 0.42 * s, HH() * n.hk * 0.11 * s, null, 0.3 * n.alpha);
    A.draw(n.u, fr, n.x, n.y, sc, n.face * (n.nat || 1) < 0, n.alpha);
    if (!n.noName) G.NTAG(n, n.name, { z: 10, col: '#F2E6CC' }); };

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
      o.face = e.x > o.x ? 1 : -1; if (d > 10 && o.t < 90) { const s = Math.min(d, 3.4); if (!G.goStep(o, o.x + dx, o.y + dy, s)) { o.x += dx / d * s; o.y += dy / d * s; } o.clip = u.act[a.walk] || u.act[a.idle]; } else { o.go = 0; camAtk(o, e); } } }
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
}));

/* ■ 96_choice
 * 說明    : 章節抉擇的實際影響補強。
 *           ・「好的選擇＝頭目血變少」改成「助陣」：頭目血量不再打折，改由盟友在戰鬥中分 5 次出手（每 12 秒），
 *             總量＝原本打掉的血量；不會打出最後一擊。壞的選擇（頭目變強）維持原樣。
 *           ・第 1 章：叫村民去竹林岔口 → 鎌鼬戰血量低於 40% 時，阿松送藥湯回 30%（最多 2 次）；
 *             一個人去 → 鎌鼬沒聚齊，頭目血 −10%；餵小鼬 → 小鼬在鎌鼬戰助陣（15%）。
 *           ・第 7 章逛城：茶食攤 → 茶食效果時間 +30%；河邊 → 搭時雨渡船抵達時回滿血；布街 → 小雪好感 +1。
 *           ・第 9 章：放過幼蛛 → 土蜘蛛戰八絃以絲助陣（15%）；全部清除 → 蜘蛛類敵人素材掉落 +50%。
 * 依賴    : 53_quest（Q.choice、Q.bossMod）、26_boss（B.start、enc）、07_rpg（onKill）、52_hub（travel）、58_forge（BUFF.add 茶食）。
 */
G.MOD(950, '96_choice', (function () {
  'use strict';
  const Q = G.QST, B = G.BOSS, SC = G.SC, H = G.H, F = G.FN.flags; if (!Q || !B) return;
  const C = k => Q.choice ? Q.choice(k) : null;
  /* ---------- 1. 助陣：bossMod 的 hp 折扣改成盟友出手 ---------- */
  const AS = {};   // map → { frac, msg }
  const ALLY = { W_R02_06: '河童們', W_R03_05: '狐族', W_R03_07: '狐族', W_R04_07: '天狗們', W_R05_07: '權太', W_R06_07: '八岐的試煉', W_R07_07: '文也', R07_OSAKABE_TRIAL: '文也', W_R08_07: '茨木', W_R10_07: '海神的潮' };
  for (const id in Q.bossMod) { const f = Q.bossMod[id];
    Q.bossMod[id] = () => { const m = f(); if (!m || !m.hp || m.hp >= 1) return m; AS[id] = { frac: 1 - m.hp, msg: m.msg }; const o = Object.assign({}, m); delete o.hp; o.msg = '助陣：' + (m.msg || '盟友趕來了'); return o; }; }
  function assist(enc, a, who) { if (!enc || enc._as) return; enc._as = { frac: a.frac, msg: a.msg, who: who || '盟友', n: 5, t: 420 }; }
  function strike(enc) { const a = enc._as, L = enc.units.filter(u => u.hp > 1 && u.st !== 'dead'); if (!L.length) return; a.n--;
    for (const u of L) { const d = Math.round(u.hpMax * a.frac / 5); u.hp = Math.max(1, u.hp - d); u.flash = 10; G.NUMS.push({ x: u.x, y: u.y - G.HERO_H * 1.2, v: d, t: 0 });
      if (G.VX && G.VX.ring) G.VX.ring({ x: u.x, y: u.y, r1: 1.4, life: 18, col: '150,230,255' }); }
    SC.shake = Math.max(SC.shake || 0, 3); G.UI.toast(a.who + '助陣！（剩 ' + a.n + ' 次）'); }
  /* ---------- 2. 第 1 章：鎌鼬戰 ---------- */
  const bs0 = B.start; B.start = function (id, o) { const enc = bs0.apply(this, arguments);
    if (enc && id === 'kama') {
      if (C('c1_weasel') === 'feed') { assist(enc, { frac: 0.15 }, '小鼬'); G.STORY.later(90, () => G.UI.banner('小鼬認出了你', '牠帶著風，站到了你這一邊')); }
      if (F().alone) { for (const u of enc.units) u.hp = u.hpMax = Math.round(u.hpMax * 0.9); G.UI.toast('你一個人悄悄上山，鎌鼬們還沒聚齊　頭目血量 −10%'); }
      if (F().gather) enc._heal = 2; }
    if (enc && id === 'tsuchigumo' && C('c9_spider') === 'spare') { assist(enc, { frac: 0.15 }, '八絃'); G.STORY.later(90, () => G.UI.banner('八絃趕來了', '「這一次，換我的絲保護你們。」')); }
    return enc; };
  let tk = 0; const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0(); ++tk;
    if (tk % 120 === 0 && C('c7_date') === 'cloth' && !F().c7cloth) { F().c7cloth = 1; G.SAVE.data.xueLove = (G.SAVE.data.xueLove || 0) + 1; G.SAVE.markDirty(); }
    const enc = B.enc; if (!enc || enc.done || G.DLG.active()) return;
    if (!enc._as && !enc._asChk) { enc._asChk = 1; const f = Q.bossMod[SC.id]; if (f && !F()['boss_' + SC.id]) { f(); const a = AS[SC.id]; if (a) assist(enc, a, ALLY[SC.id] || '盟友'); } }
    const a = enc._as; if (a && a.n > 0 && --a.t <= 0) { a.t = 720; strike(enc); }
    if (enc._heal > 0 && tk % 20 === 0 && H.hp < H.hpMax * 0.4 && H.hp > 0) { enc._heal--; H.hp = Math.min(H.hpMax, H.hp + H.hpMax * 0.3); G.UI.banner('阿松送來了藥湯', '村民們在竹林岔口等著你回來（剩 ' + enc._heal + ' 次）'); } };
  /* ---------- 3. 第 7 章：逛城 ---------- */
  if (G.BUFF && G.BUFF.add) { const ad0 = G.BUFF.add.bind(G.BUFF); G.BUFF.add = function (k, v, t, src) { if (C('c7_date') === 'food' && G.MENU && G.MENU.shop && G.SHOP && G.SHOP.type && G.SHOP.type(G.MENU.shop) === 'tea') t = Math.round(t * 1.3); return ad0(k, v, t, src); }; }
  if (G.HUB && G.HUB.travel) { const tv0 = G.HUB.travel; G.HUB.travel = function () { const r = tv0.apply(this, arguments); if (C('c7_date') === 'river' && SC.id === 'hub_city') G.STORY.later(90, () => { H.hp = H.hpMax; G.UI.toast('時雨的渡船很穩，你在船上歇了一會兒　生命回滿'); }); return r; }; }
  /* ---------- 4. 第 9 章：清除幼蛛 → 蜘蛛類素材 +50% ---------- */
  const SP = /gumo|kumo|jorogumo/;
  const k0 = G.RPG.onKill.bind(G.RPG); G.RPG.onKill = function (e) { k0(e); if (e && SP.test(e.type || '') && C('c9_spider') === 'purge' && Math.random() < 0.5) { const ks = Object.keys(G.RPG.MATS), m = ks[Math.floor(Math.random() * ks.length)];
      G.LOOT.push({ x: e.x + 10, y: e.y, t: 0, kind: 'mat', id: m, n: 1 }); } };
}));

/* ■ 148_link
 * 148_link.js
 * 說明    : 跨章聯動（劇情補完第 0 批）。
 *           ‧ 第 4 章「雷脈改道」→ 第 5 章爐殿前庭（W_R05_04）：
 *             - 第一次走到「突破爐殿前庭」時，岩藏在入口說明雷脈灌進鬼族的爐。
 *             - 地面週期噴火：地縫亮紅 1 秒預警 → 火柱，敵我都會受傷；完成「火種的去向」後停止。
 *           ‧ 第 3 章「將計就計」→ 鬼王 −10% 血（這裡）；葛葉認筆跡、省略林間坂寫在 54_story_b。
 *           ‧ 只在該地圖、該條件成立時運作；每 4 格檢查一次條件，不在其他地圖做事。
 * 依賴    : 53_quest（G.QST）、03_actors（G.hurtHero／G.damageOni／G.lootStep／G.drawLoot）、20_npc（G.AMB）
 */
G.MOD(1430, '148_link', (function () {
  const Q = G.QST, SC = G.SC, H = G.H, ctx = G.ctx; if (!Q) return;
  const F = G.FN.flags;
  const MAP = 'W_R05_04', QID = 'c5_m3';
  const on = () => SC.id === MAP && Q.choice('c4_well') === 'divert' && !Q.isDone(QID) && Q.active && Q.active(QID);
  /* 岩藏的說明（只一次） */
  const IWA = G.LN('148_link.1');
  let npc = null, told = false;
  function intro() { const f = F(); if (f.lk_iwa5 || told) return; told = true;
    const p = (SC.def.nodes || {}).west_arrival || [H.x - 120, H.y], s = SC.snap ? SC.snap(p[0] + 120, p[1], 'open', 160) || p : p;
    const go = () => G.STORY.later(30, () => { if (SC.id !== MAP) return; f.lk_iwa5 = 1; G.SAVE.markDirty(); G.DLG.start(IWA.slice()); });
    if (G.AMB && G.AMB.add) G.AMB.add('n_p_iwakura', s[0], s[1], { hold: 1, name: '岩藏', pid: 'iwakura' }).then(n => { npc = n; if (n) n.face = 1; go(); }).catch(go); else go(); }
  /* 第 3 章將計就計 → 鬼王 −10% 血（直接減血；不走 bossMod，避免被當成盟友助陣） */
  const B = G.BOSS; if (B && B.start) { const bs0 = B.start; B.start = function (id) { const enc = bs0.apply(this, arguments);
    if (enc && SC.id === 'W_R05_07' && Q.choice('c3_bride') === 'follow' && !F()['boss_W_R05_07']) { for (const u of enc.units) u.hp = u.hpMax = Math.round(u.hpMax * 0.9);
      G.STORY.later(90, () => G.UI.banner('爐火還沒燒旺', '你們搶在黑符補給之前趕到　鬼王血量 −10%')); }
    return enc; }; }
  /* 噴火口 */
  const V = [], HH = () => G.HERO_H || 90; let tk = 0, cd = 120, live = false;
  function spawn() { const pts = [[H.x + (Math.random() - 0.5) * 80, H.y + (Math.random() - 0.5) * 30]];
    for (let i = 0; i < 2; i++) { const p = SC.snap(H.x + (Math.random() - 0.5) * 520, H.y + (Math.random() - 0.5) * 220, 'walk', 120); if (p) pts.push(p); }
    for (const [x, y] of pts) if (SC.walkable(x, y)) V.push({ x, y, r: HH() * 0.62, t: 0, warn: 60, life: 96 }); }
  function hit(v) { const inE = (x, y) => { const dx = (x - v.x) / v.r, dy = (y - v.y) / (v.r * 0.45); return dx * dx + dy * dy <= 1; };
    if (inE(H.x, H.y)) G.hurtHero(H.hpMax * 0.06, v.x);
    for (const e of G.E) if (e.st !== 'dead' && !e.boss && inE(e.x, e.y)) G.damageOni(e, 0.8, false, false, { rune: 1, env: 1 });
    if (G.spawnFx) try { G.spawnFx('skill_fire_rim_a', 0, v.x, v.y, 1, SC.depth(v.y) * 1.6); } catch (e) {}
    SC.shake = Math.max(SC.shake || 0, 3); }
  const ls0 = G.lootStep; G.lootStep = function () { ls0.apply(this, arguments);
    if (++tk % 4 === 0) live = on(); if (!live) { V.length = 0; return; }
    const s = Q.cur(QID); if (s && s.t === 'kill' && s.map === MAP) intro();
    if (--cd <= 0) { spawn(); cd = 200; }
    for (const v of V) { v.t++; if (v.t === v.warn) hit(v); }
    for (let i = V.length - 1; i >= 0; i--) if (V[i].t >= V[i].life) V.splice(i, 1); };
  const dl0 = G.drawLoot; G.drawLoot = function (Z) { dl0.apply(this, arguments); if (!V.length) return;
    for (const v of V) { ctx.save();
      if (v.t < v.warn) { const q = v.t / v.warn, a = 0.25 + 0.35 * q + 0.15 * Math.sin(v.t * 0.5);
        ctx.fillStyle = `rgba(255,${90 - 50 * q | 0},30,${a * 0.5})`; ctx.strokeStyle = `rgba(255,140,60,${a})`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(v.x, v.y, v.r, v.r * 0.45, 0, 0, 6.283); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(v.x, v.y, v.r * q, v.r * 0.45 * q, 0, 0, 6.283); ctx.stroke(); }
      else { const k = (v.t - v.warn) / (v.life - v.warn), a = 1 - k, h = HH() * 2.4 * (k < 0.2 ? k / 0.2 : 1);
        const g = ctx.createLinearGradient(0, v.y - h, 0, v.y); g.addColorStop(0, 'rgba(255,200,80,0)'); g.addColorStop(0.35, `rgba(255,140,40,${0.55 * a})`); g.addColorStop(1, `rgba(255,240,160,${0.85 * a})`);
        ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; const w = v.r * (0.75 + 0.15 * Math.sin(v.t * 0.9));
        ctx.beginPath(); ctx.moveTo(v.x - w, v.y); ctx.quadraticCurveTo(v.x - w * 0.6, v.y - h * 0.6, v.x, v.y - h); ctx.quadraticCurveTo(v.x + w * 0.6, v.y - h * 0.6, v.x + w, v.y); ctx.closePath(); ctx.fill();
        ctx.fillStyle = `rgba(255,120,40,${0.45 * a})`; ctx.beginPath(); ctx.ellipse(v.x, v.y, v.r, v.r * 0.45, 0, 0, 6.283); ctx.fill(); }
      ctx.restore(); } };
}));

/* ■ 149_main1
 * 149_main1.js
 * 說明    : 劇情補完・主線第 1 批（第 4、6、7、8 章）。
 *           ‧ 第 4 章「夢中的後山」（c4_dream）：小雪的夢，白衣的巫女問 3 題，答案決定小雪醒來的話；伏筆第 11 章遺物（後山封印石下的匣子，c11_s_relic）。
 *           ‧ 第 6 章「古約的幻影」：松林山坡（W_R06_06）隨機 3 隻前章頭目幻影（60% 血），各留一句古約。
 *           ‧ 第 7 章「城裡的紙人」：兩岸城 5 處（米埠、雨廊、布街、倉道、渡口）燒掉紙人，才去紙閣。
 *           ‧ 第 7 章「護送渡船夫」：倉庫巷・高倉（W_R07_06B）護送宗八到東口，3 波敵人，宗八有血條，倒下重來。
 *           ‧ 第 8 章「茨木的試刀」：楓谷村（W_R08_01）茨木切磋（60% 血，打掉一半就收手），結果影響赴宴台詞。
 *           ‧ 用 53_quest 的 fn 步驟；只在對應地圖、對應步驟時運作。
 * 依賴    : 53_quest、54_story_a/b、26_boss（B.start）、20_npc（G.AMB）、52_hub（HUB.travel）
 */
G.MOD(1440, '149_main1', (function () {
(function () {
  const Q = G.QST, B = G.BOSS, SC = G.SC, H = G.H, ctx = G.ctx; if (!Q || !Q.by.c6_m3) return;
  const F = G.FN.flags, C = G.FN.choice, qc = () => (G.SAVE.data.qc = G.SAVE.data.qc || {});
  const say = G.FN.say, act = G.FN.act, nar = G.FN.nar;
  const later = (n, f) => G.STORY.later(n, f), HUB = () => G.HUB;
  const pick = (k, v) => act(() => { qc()[k] = v; G.SAVE.markDirty(); });

  /* ================= 第 4 章：夢中的後山 ================= */
  const Qs = (key, q, opts, tail) => ({ choice: opts.map(([label, v, resp]) => ({ label, then: [pick(key, v), ...resp].concat(tail || []) })) });
  function dreamTalk() {
    const end = G.LN('149_main1.1');
    const q3 = [...G.LN('149_main1.2'),
      Qs('c4_dream3', 3, [['會。', 'yes', G.LN('c4_dream3.1')],
        ['我不知道。但現在，我會。', 'now', G.LN('c4_dream3.2')],
        ['這要問她自己想不想。', 'ask', G.LN('c4_dream3.3')]], end)];
    const q2 = [...G.LN('149_main1.3'),
      Qs('c4_dream2', 2, [['找別的方法。一定有別的方法。', 'other', G.LN('c4_dream2.1')],
        ['如果那是她自己的決定，我會陪她走到最後。', 'respect', G.LN('c4_dream2.2')],
        ['讓我代替她。', 'replace', G.LN('c4_dream2.3')]], q3)];
    return [...G.LN('149_main1.4'),
      Qs('c4_dream1', 1, [['因為小雪需要有人守著。', 'guard', G.LN('c4_dream1.1')],
        ['一開始，只是剛好路過。', 'pass', G.LN('c4_dream1.2')],
        ['我想知道，神社到底在守什麼。', 'know', G.LN('c4_dream1.3')]], q2)];
  }
  function wake() { const a2 = C('c4_dream2'), a3 = C('c4_dream3');
    return [...G.LN('149_main1.5'),
      a2 === 'respect' ? say('xue', '夢裡你說，會陪我走到最後。……我其實很怕那個「最後」。可是聽你那樣說，好像就沒有那麼怕了。')
        : a2 === 'replace' ? say('xue', '夢裡你說要代替我。……不可以喔。你要是不見了，我會很生氣，比生氣還要生氣。')
          : say('xue', '夢裡你說「一定有別的方法」。我醒來的時候，第一次覺得，那句話好像是真的。'),
      a3 === 'now' ? say('xue', '還有，你說「現在會」。……那我們就先把現在過好吧。') : a3 === 'ask' ? say('xue', '你說要問我自己……我想。我想要有人陪。') : say('xue', '還有……謝謝你說「會」。我會記住的。'),
      ...G.LN('149_main1.6'),
      act(() => { G.SAVE.data.xueLove = (G.SAVE.data.xueLove || 0) + 1; G.SAVE.markDirty(); })]; }
  let dream = false;
  Q.add({ id: 'c4_dream', ch: 4, main: true, postBoss: true, title: '夢中的後山', desc: '小雪說，她又要做那個夢了。', reward: { exp: 220 },
    need: () => Q.isDone('c4_after') && !F().ch6,
    steps: [{ t: 'talk', map: 'hub_shrine', at: 'xue_stand', name: '小雪', pid: 'xue', text: '入夜後，去看看小雪', lines: G.LN('c4_dream.1') },
      { t: 'fn', map: 'hub_shrine', text: '睡著了', run: (q, done) => { dream = true; F().dream4 = 1; G.SAVE.markDirty(); done(); HUB().travel(0, '……醒過來的時候，你站在後山。', [], 'hub_mountain'); } },
      { t: 'talk', map: 'hub_mountain', at: 'stone_stand', dx: -220, dy: 60, u: 'n_xue', name: '白衣的巫女', pid: 'yuki', text: '走近白衣的背影', lines: dreamTalk },
      { t: 'fn', map: 'hub_mountain', text: '夢醒', run: (q, done) => { F().dream4 = 0; dream = false; G.SAVE.markDirty(); done(); HUB().travel(0, '……', [], 'hub_shrine'); } },
      { t: 'cut', map: 'hub_shrine', lines: wake }] });
  /* 夢境濾鏡（只在夢裡的後山） */
  const dw0 = G.drawWorld; G.drawWorld = function () { dw0.apply(this, arguments);
    if (SC.id !== 'hub_mountain' || !F().dream4) return; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const W = ctx.canvas.width, Hh = ctx.canvas.height;
    ctx.fillStyle = 'rgba(30,14,60,.42)'; ctx.fillRect(0, 0, W, Hh);
    const g = ctx.createRadialGradient(W / 2, Hh / 2, Hh * 0.25, W / 2, Hh / 2, Hh * 0.85); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(8,4,20,.7)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, Hh); ctx.restore(); };
  /* 夢裡的巫女：背對、半透明 */
  const ls0 = G.lootStep; let tk = 0;
  G.lootStep = function () { ls0.apply(this, arguments); tk++;
    if (SC.id === 'hub_mountain' && F().dream4 && tk % 10 === 0) { const m = Q.marks.find(k => k.id === 'c4_dream:s'); if (m && m.n) { m.n.face = 1; m.n.alpha = 0.8; m.n.pace = 0; } }
    if (SP) spStep(); if (ES) esStep(); };

  /* ================= 第 6 章：古約的幻影 ================= */
  const PH = [['kama', '鎌鼬長兄的幻影', '風不屬於任何人。借了山路的人，要記得把路讓回來。', () => say('soma', '竹林那條路，村裡的人現在都會繞開鼬窩走。')],
    ['kappa', '河童大將的幻影', '河的兩岸，原本就是同一條水。', () => say('soma', '共岸的水閘，現在是兩村一起開、一起關。兩邊的孩子會坐在閘上釣魚。')],
    ['kyubi', '白九尾的幻影', '人有人的夜，狐有狐的夜。互不驚擾，各自安睡。', () => say('kuzuha', '……母親大人以前，也常常這樣說。')],
    ['raiju', '雷獸王的幻影', '雷是天借給地的。借了，就要還。', () => C('c4_well') === 'divert' ? say('soma', '我們還在還。礦場只取多出來的那一份。') : say('soma', '井封了。雷，已經回到天上去了。')],
    ['oni', '鬼王的幻影', '火是大家一起點的。所以灶前，要留一個位置。', () => say('soma', '炭里的共灶，現在留了。')]];
  function phantoms(q, done) {
    const list = PH.slice().sort(() => Math.random() - 0.5).slice(0, 3); let i = 0;
    const one = () => { if (SC.id !== 'W_R06_06') return; if (i >= list.length) { G.DLG.start(G.LN('149_main1.7'), done); return; }
      const [id, nm, line, reply] = list[i++], D = B.DEF[id]; if (!D) return one();
      Promise.all([B.load(id), G.ASSET.enemies(D.foes || [])]).then(() => { if (SC.id !== 'W_R06_06') return; const p = SC.snap(H.x + 240 * (H.x < SC.def.w / 2 ? 1 : -1), H.y, 'open', 300) || [H.x + 200, H.y];
        const enc = B.start(id, { x: p[0], y: p[1], lv: (SC.def.lv || 1) + 1, sub: '幻影・古約的記憶', onWin: () => later(20, () => G.DLG.start([say(nm, '「' + line + '」'), reply(), ...G.LN('149_main1.8')], () => later(40, one))) });
        if (enc) { enc.name = nm; for (const u of enc.units) { u.hp = Math.round(u.hpMax * 0.6); u.alpha = 0.85; } } }, () => one()); };
    G.DLG.start(G.LN('149_main1.9'), () => later(30, one)); }
  { const q = Q.by.c6_m3; q.steps.push({ t: 'fn', map: 'W_R06_06', text: '在松林山坡，面對古約的幻影', run: phantoms }); }

  /* ================= 第 7 章：城裡的紙人 ================= */
  /* r3.854.0：小船停在渡口石階旁（原本畫在橋下，站在調查點看不到）。紙人跳船時鏡頭轉過去；沿走得到的路跑（橋斷了就繞北邊的橋）；「紙人」標記從頭到尾跟著牠 */
  const BOAT = [1296, 734];
  function dollRun(S) { const H = G.H, lift = 25, deck = [BOAT[0] + 24, BOAT[1] + 2], bad = !!(G.HUBV && G.HUBV.bridgeBad && G.HUBV.bridgeBad());
    /* 每一段的終點＝牠停下來等人的地方；[x, y, 1]＝只是路過，不停 */
    const LEG = (bad ? [[1310, 420, 1], [1200, 338], [1046, 420, 1], [1040, 616]] : [[1230, 628, 1], [1040, 620]]).concat([[814, 470], [560, 612], [330, 606], [700, 620, 1], [806, 800]]);
    const pud = S.img('a/p/objs/tide_puddle.webp'); S.prop('a/p/objs/obj_carrier_boat.webp', BOAT[0], BOAT[1]); const pap = S.prop('a/p/objs/obj_paper_doll_on.webp', deck[0], deck[1], { bob: -lift });
    S.draw('g', c => { const m = pud(); if (!m) return; const w = G.HERO_H * SC.depth(824) * 2.4, h = w * m.height / m.width; c.drawImage(m, 806 - w / 2, 826 - h / 2, w, h); });
    let d = null, mk = null, leg = -1, pts = [], go = 0, wt = 0, lost = 0;
    const kd = () => G.HERO_H * SC.depth(d.y), far = () => Math.hypot(H.x - d.x, (H.y - d.y) * 1.4) / kd(), next = () => { leg++; pts = path([d.x, d.y], LEG[leg]); };
    const burn = () => { S.rm('r'); d.face = H.x < d.x ? -1 : 1; S.say(G.LN('149_main1.10'), () => {
        S.fx('fx_common', 'skill_fire_ground_a', { x: d.x, y: d.y, size: G.HERO_H * 1.3, by: 'w', anc: 'b', tpf: 3, add: 1 }); S.smoke(d.x, d.y, 1.2);
        S.later(26, () => { S.drop(d); S.say(G.LN('149_main1.11'), () => S.end()); }); }); };
    const run = () => S.every(() => { if (!d || leg >= LEG.length) return; mk.x = d.x; mk.y = d.y;
      if (!go) { d.st = 'idle'; d.face = H.x < d.x ? -1 : 1; wt++; if (far() < 1.9) { go = 1; wt = 0; next(); } else if (wt > 300 && far() > 20 && !lost) { lost = 1; S.say(G.LN('149_main1.12')); } return; }
      const t = pts[0], dx = t[0] - d.x, dy = t[1] - d.y, D = Math.hypot(dx, dy), v = 3.0 * SC.depth(d.y); d.st = 'walk'; if (Math.abs(dx) > 2) d.face = Math.sign(dx);
      if (S.t % 12 === 0) S.fx('x2_core', 'fx_dust', { x: d.x, y: d.y, size: G.HERO_H * 0.5, by: 'w', tpf: 3, a: 0.4, layer: 'g' });
      if (D > v) { d.x += dx / D * v; d.y += dy / D * v; return; } d.x = t[0]; d.y = t[1]; pts.shift(); if (pts.length) return;
      if (leg === LEG.length - 1) { leg++; d.st = 'idle'; mk.hit = undefined; mk.run = () => { if (S.on && !G.DLG.active()) burn(); }; return; }
      if (LEG[leg][2] || far() < 3.2) next(); else go = 0; });
    /* 跳上岸 → 跑一小段（鏡頭跟著）→ 說話 → 開始追 */
    const jump = () => { const x0 = d.x, y0 = d.y, x1 = 1390, y1 = 706; let t = 0; const f = S.every(() => { t++; const q = Math.min(1, t / 22); d.x = x0 + (x1 - x0) * q; d.y = y0 + (y1 - y0) * q; d.z = lift * (1 - q) + Math.sin(q * Math.PI) * 26; d.st = 'walk'; if (q < 1) return; S.off(f); d.z = 0;
        mk = S.pt('r', d.x, d.y, '紙人', () => {}, { obj: null, free: 1 }); mk.hit = false; go = 1; next(); run(); let n = 0; const g = S.every(() => { S.cam(d.x, d.y - 30); if (++n < 64) return; S.off(g);
          S.say(Q.Lx(nar('（紙人沒有等火。牠跳下船頭，跑了。）'), Q.ifp('hayate', '哈！終於有一個會跑的！')), () => S.cam()); }); }); };
    S.say(G.LN('149_main1.13'), () => { S.drop(pap); d = S.pet('shikigami_doll', deck[0], deck[1], 0.8, { face: 1, z: lift }); S.smoke(deck[0], deck[1] - lift, 0.8); S.cam(BOAT[0] + 40, BOAT[1] - 30); S.later(44, jump); }); }
  { const q = Q.by.c7_m2, i = q.steps.findIndex(s => s.map === 'W_R07_05');
    q.steps.splice(i < 0 ? q.steps.length : i, 0,
      { t: 'cut', map: 'Q_coast_cliff_muster', lines: G.LN('149_main1.14') },
      { t: 'gather', map: 'hub_city', text: '燒掉城裡的 5 張紙人', spots: [
        { at: [1430, 812], label: '米埠的米袋', lines: [...G.LN('149_main1.15'),
          Object.assign(say('akichi', '……我、我剛剛在幹嘛？我記得我在扛米，然後……就什麼都想不起來了。'), { pid: 'porter_akichi' }), ...G.LN('149_main1.16')] },
        { at: [1078, 470], label: '雨廊的屋簷', lines: G.LN('149_main1.17') },
        { at: [300, 612], label: '布街的黑布', lines: G.LN('149_main1.18') },
        { at: [1500, 322], label: '倉道的門縫', lines: G.LN('149_main1.19') },
        /* r3.847.0：船頭這一張會跑，追到水窪邊才燒得到（dollRun） */
        { at: BOAT, hit: [1388, 716], pin: 1, label: '渡口的船頭', play: (q9, f) => G.QSTAGE.scene({ q: q9, done: f, quiet: false }, dollRun) }] },
      { t: 'cut', map: 'hub_city', lines: G.LN('149_main1.20') }); }

  /* ================= 第 7 章：護送渡船夫 ================= */
  const EMAP = 'W_R07_06B'; let ES = null;
  function escort(q, done) { G.DLG.start(G.LN('149_main1.21'), () => G.QSTAGE ? esConvoy(done) : esStart(done)); }
  /* r3.796.0：改用 356 護送隊——紙兵會衝著宗八去、宗八遇敵會停下縮著；上方「宗八安危」條；結尾台詞照舊 */
  function esConvoy(done) { G.QSTAGE.convoy({ map: EMAP, path: ['west_arrival', 'center', 'east_arrival'], speed: 0.8, title: '護送渡船夫', sub: '紙兵一直跟著宗八', barLabel: '宗八安危', failTitle: '宗八倒下了', hitOrb: ['x2_core', 'fx_hit_blunt'],
      members: [{ u: 'n_sohachi', name: '宗八', pid: 'sohachi', off: 0, lead: 1 }], sfx: ['fx_foeorb', 'dark', '230,225,210', 0.8],
      ambush: [0.12, 0.45, 0.75].map((at, i) => ({ at, foes: ['shikigami', 'kinkasa'], n: 3 + i, side: i === 1 ? 'front' : undefined, elite: i === 2, title: '紙兵追上來了', sub: '第 ' + (i + 1) + ' 波' })),
      lines: { start: '……走、走吧。', wait: '等、等等我！', low: '紙、紙割到手了……', end: '……到了。到了！' },
      outro: G.LN('149_main1.22') }, done); }
  function esStart(done) { const d = SC.def, n0 = d.nodes || {}, a = n0.west_arrival || [124, 545], b = n0.east_arrival || [d.w - 124, 545];
    const s0 = SC.snap(a[0] + 80, a[1], 'open', 120) || a;
    G.AMB.add('n_sohachi', s0[0], s0[1], { name: '宗八', pid: 'sohachi', hold: true }).then(n => { if (!n) return; n.keep = 1; n.x = s0[0]; n.y = s0[1]; const bb = SC.snap(b[0] - 60, b[1], 'open', 160) || b; ES = { n, a: s0, b: bb, hp: 100, wave: 0, done, t: 0, P: path(s0, bb), pi: 0 }; G.UI.banner('護送宗八', '帶他走到巷子東口'); }); }
  /* 沿可走遮罩找路（BFS，開始時算一次） */
  function path(a, b) { const k = SC.def.mask; if (!k) return [b]; const W = k.w, Hh = k.h, s = k.s, c = p => [Math.min(W - 1, Math.max(0, p[0] / s | 0)), Math.min(Hh - 1, Math.max(0, p[1] / s | 0))];
    const [sx, sy] = c(a), [tx, ty] = c(b), prev = new Int32Array(W * Hh).fill(-1), q = [sy * W + sx]; prev[q[0]] = q[0];
    const ok = i => k.m[i] && k.d[i] >= 2;
    for (let h = 0; h < q.length; h++) { const i = q[h]; if (i === ty * W + tx) break; const x = i % W, y = i / W | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= Hh) continue; const j = ny * W + nx; if (prev[j] >= 0 || !ok(j)) continue; prev[j] = i; q.push(j); } }
    let i = ty * W + tx; if (prev[i] < 0) return [b]; const out = []; while (i !== prev[i]) { out.push([(i % W) * s + s / 2, (i / W | 0) * s + s / 2]); i = prev[i]; } out.reverse();
    return out.filter((p, j) => j % 6 === 5 || j === out.length - 1); }
  function esReset() { const e = ES; for (const o of G.E) if (o.esc && o.st !== 'dead') { o.hp = 0; o.st = 'dead'; } e.n.x = e.a[0]; e.n.y = e.a[1]; e.hp = 100; e.wave = 0; e.pi = 0; G.UI.toast('宗八倒下了……重新來過'); }
  function esStep() { const e = ES, n = e.n; if (SC.id !== EMAP || !G.AMB.list.includes(n)) { ES = null; return; } if (G.DLG.active()) return; e.t++;
    const foes = G.E.filter(o => o.esc && o.st !== 'dead'), near = foes.filter(o => Math.hypot(o.x - n.x, (o.y - n.y) * 1.4) < 260);
    for (const o of foes) if (Math.hypot(o.x - n.x, (o.y - n.y) * 1.4) < 80) e.hp -= 0.09;
    if (e.hp <= 0) return esReset();
    const prog = e.pi / Math.max(1, e.P.length);
    if (e.wave < 3 && prog >= [0.12, 0.45, 0.75][e.wave]) { e.wave++; const types = ['shikigami', 'kinkasa'], lv = Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1) - 2);
      Q.load(types).then(() => { for (let i = 0; i < 3 + e.wave; i++) { const p = SC.snap(n.x + 260 + i * 40, n.y + (i % 3 - 1) * 50, 'open', 200); if (!p) continue; const o = G.spawnOni(p[0], p[1], 10 + i * 12, lv, types[i % types.length]); if (o) o.esc = 1; } });
      G.UI.toast('紙兵追上來了！（第 ' + e.wave + ' 波）'); }
    const go = !near.length && Math.hypot(H.x - n.x, H.y - n.y) < 420;
    if (go) { const t = e.P[e.pi] || e.b, dx = t[0] - n.x, dy = t[1] - n.y, d = Math.hypot(dx, dy); if (d < 3) e.pi++; else { const v = Math.min(d, 1.4); if (!G.goStep(n, t[0], t[1], v)) { n.x += dx / d * v; n.y += dy / d * v; } n.face = Math.sign(dx) || n.face; } n.walking = true; }
    else n.walking = false;
    if (e.pi >= e.P.length || Math.hypot(n.x - e.b[0], n.y - e.b[1]) < 20) { ES = null; n.walking = false; for (const o of G.E) if (o.esc && o.st !== 'dead') { o.hp = 0; o.st = 'dead'; }
      G.DLG.start(G.LN('149_main1.23'), () => { n.keep = 0; G.AMB.remove(n); e.done(); }); } }
  { const q = Q.by.c7_m4; q.steps.splice(1, 0, { t: 'fn', map: EMAP, text: '在高倉巷護送渡船夫宗八', run: escort }); }   /* r3.866.0：先追長壁姬到碼頭（54_story_b），船被燒光了才找到宗八 */
  const dl0 = G.drawLoot; G.drawLoot = function (Z) { dl0.apply(this, arguments); const e = ES; if (!e || SC.id !== EMAP) return; const n = e.n, w = 64, y = n.y - (G.HERO_H || 90) * 1.35;
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(n.x - w / 2 - 1, y - 1, w + 2, 7); ctx.fillStyle = e.hp > 40 ? '#7fd38a' : '#e0664f'; ctx.fillRect(n.x - w / 2, y, w * Math.max(0, e.hp) / 100, 5); ctx.restore(); };

  /* ================= 第 8 章：茨木的試刀 ================= */
  let SP = null;
  function spar(q, done) { const tr = C('c5_truth') === 'truth';
    G.DLG.start([...G.LN('149_main1.24'),
      tr ? say('ibaraki', '權太的事，我記著。所以我更要親手試試——一個肯替鬼說真話的人，手裡的刀是不是也一樣直。') : say('ibaraki', '上次，你讓權太背了罪。這次你說要和談……我憑什麼信你？用刀說吧。'),
      ...G.LN('149_main1.25')], () => {
      const D = B.DEF.ibaraki; Promise.all([B.load('ibaraki'), G.ASSET.enemies((D && D.foes) || [])]).then(() => { if (SC.id !== 'W_R08_01') return;
        const p = SC.snap(H.x + 220, H.y, 'open', 300) || [H.x + 200, H.y];
        const enc = B.start('ibaraki', { x: p[0], y: p[1], lv: (SC.def.lv || 1) + 2, sub: '鬼族前哨・試刀', onWin: () => later(10, () => sparEnd(done)) });
        if (enc) { enc._spar = 1; const u = enc.units[0]; u.hp = Math.round(u.hpMax * 0.6); SP = { enc, thr: u.hpMax * 0.3 }; enc._thr = SP.thr; } }); }); }
  function spStep() { const s = SP, enc = s.enc; if (!enc || enc.done || B.enc !== enc) { if (!enc || B.enc !== enc) SP = null; return; }
    const u = enc.units[0]; if (u && u.hp <= s.thr) { qc().c8_spar = H.hp >= H.hpMax * 0.5 ? 'win' : 'close'; G.SAVE.markDirty();
      for (const x of enc.units) x.hp = Math.max(x.hp, 1); enc.done = true; enc.winT = 0; B.tg.length = 0; B.zones.length = 0; B.proj.length = 0; G.UI.banner('茨木收手了', '點到為止'); SP = null; } }
  function sparEnd(done) { const w = C('c8_spar') !== 'close';
    G.DLG.start(w ? G.LN('149_main1.26')
      : G.LN('149_main1.27'), done); }
  { const q = Q.by.c8_m3, s0 = q.steps[0]; q.steps.unshift({ t: 'fn', map: 'W_R08_01', text: '在楓谷村接受茨木的試刀', run: spar });
    const L0 = s0.lines; s0.lines = () => { const L = (typeof L0 === 'function' ? L0() : L0).slice(), i = L.findIndex(x => (G.WN ? G.WN(x) : x.who) === '茨木'), sp = C('c8_spar');
      if (i >= 0 && sp) { const tr = C('c5_truth') === 'truth', w = sp === 'win';
        const t = tr ? (w ? '剛剛那一架，我記住了。今晚誰敢在宴上動手，先過我這關。' : '你的手還在抖。……放心，宴上不用你拔刀，有我。')
          : (w ? '（茨木靠在樹上，看著你。）……權太的事，我還沒原諒你。可是剛剛那一架，我記住了。今晚誰敢在宴上動手，先過我這關。' : '（茨木靠在樹上。）……你的手還在抖。權太的帳，等宴後再跟你算。今晚，我站你這邊。');
        if (tr) L.splice(i + 1, 0, say('ibaraki', t)); else L[i] = say('ibaraki', t); }
      return L; }; }
})();

/* ===== r3.560 合併：原 150_main2.js 全文（逐字搬入；本來就緊鄰載入，順序不變。原檔移到 js/_off 保留） ===== */
try {
(function () {
  const Q = G.QST, B = G.BOSS, SC = G.SC, H = G.H, ctx = G.ctx; if (!Q || !Q.by.c5_m1 || !Q.by.c9_m3) return;
  const F = G.FN.flags, C = G.FN.choice, qc = () => (G.SAVE.data.qc = G.SAVE.data.qc || {});
  const say = G.FN.say, act = G.FN.act, later = (n, f) => G.STORY.later(n, f);
  const set = (k, v) => { qc()[k] = v; G.SAVE.markDirty(); };

  /* ================= 第 5 章：誰在說謊 ================= */
  { const q = Q.by.c5_m1, g = q.steps.find(s => s.t === 'gather');   // 地圖會被 65_maps 改名（T_kayamori → W_R05_05），只認步驟類型
    g.spots.push({ at: 'east_arrival', dx: -150, dy: 70, label: '行商・半兵衛', lines: G.LN('149_main1.28') });
    g.text = '向長屋的居民問話（5 戶）';
    const T = [['甚藏', '「我看到黑衣人從灶房出來，子時……不對，是丑時。」', 'drunk'], ['千景', '「子時有人敲我家的門，說要借火。」', 'ok'],
      ['蓮太', '「黑衣人手上的燈，是黑色的火。」', 'ok'], ['鈴緒', '「這幾天有人在村外收購炭灰，說是要做墨。」', 'ok'], ['半兵衛', '「我天還沒黑就出村了，什麼都沒看到。」', 'liar']];
    const WR = { drunk: G.LN('149_main1.29'),
      ok: G.LN('149_main1.30') };
    const ask = () => [...G.LN('149_main1.31'),
      { choice: T.map(([who, line, k]) => ({ label: who + '：' + line, then: k === 'liar' ? [act(() => set('c5_deduce', 'ok'))] : [...WR[k], act(() => set('c5_deduce', 'miss'))]   /* r3.709.0：猜錯不再扣小雪好感（改到「知道真相後還讓不讓權太頂罪」） */ })) }];
    /* r3.827.0：五段證詞改在「對照證詞」頁挑（451 IP.testify），對話只留一個入口；沒挑就關掉會回到小雪的提問 */
    const paged = () => [...G.LN('149_main1.32'), { choice: [{ label: '對照證詞', then: [act(() => { page = 1; })] }] }]; let page = 0;
    function deduce(q2, done) { if (G.INKP && G.INKP.testify) { set('c5_deduce', ''); page = 0; const again = () => later(2, () => deduce(q2, done)); return G.DLG.start(paged(), () => page ? later(2, () => G.INKP.testify({ L: T, back: again, pick: i => { const k = T[i][2]; if (k !== 'liar') { set('c5_deduce', 'miss'); return later(2, () => G.DLG.start(WR[k], () => later(20, () => deduce(q2, done)))); } set('c5_deduce', 'ok'); later(2, () => solved(done)); } })) : again()); } return ask0(q2, done); }
    function ask0(q2, done) { set('c5_deduce', ''); G.DLG.start(ask(), () => C('c5_deduce') !== 'ok' ? later(20, () => ask0(q2, done)) : solved(done)); }
    function solved(done) { G.DLG.start(G.LN('149_main1.33'), done); }
    const ci = q.steps.findIndex(s => s.t === 'choice' && s.key === 'c5_truth');
    q.steps.splice(ci, 0, { t: 'fn', map: g.map, text: '對照證詞，找出說謊的人', run: deduce }); }

  /* ================= 共用：切磋到一半收手 ================= */
  let DU = null;
  function duel(id, map, o) { const D = B.DEF[id]; return Promise.all([B.load(id), G.ASSET.enemies((D && D.foes) || [])]).then(() => { if (SC.id !== map) return;
    const p = SC.snap(H.x + 240, H.y, 'open', 300) || [H.x + 200, H.y];
    const enc = B.start(id, { x: p[0], y: p[1], lv: (SC.def.lv || 1) + (o.lv || 2), sub: o.sub, onWin: () => later(10, o.end) });
    if (enc) { if (o.name) enc.name = o.name; for (const u of enc.units) { u.hp = Math.round(u.hpMax * o.hp); if (o.scale) u.hpMax = u.hp; } DU = { enc, thr: o.scale ? enc.units[0].hpMax * o.stop / o.hp : enc.units[0].hpMax * o.stop, msg: o.msg }; enc._thr = DU.thr; } }); }
  function duStep() { const s = DU, enc = s.enc; if (!enc || B.enc !== enc) { DU = null; return; } if (enc.done) return;
    const u = enc.units[0]; if (u && u.hp <= s.thr) { for (const x of enc.units) x.hp = Math.max(x.hp, 1); enc.done = true; enc.winT = 0; B.tg.length = 0; B.zones.length = 0; B.proj.length = 0; G.UI.banner(s.msg[0], s.msg[1]); DU = null; } }

  /* 切磋保護：一刀打穿門檻也不會打死（收手由 duStep／149 spStep 處理） */
  const dm0 = G.damageOni; G.damageOni = function (e) { const enc = B.enc, g = enc && !enc.done && enc._thr && enc.units.includes(e) ? { hp: e.hp, st: e.st } : null; const r = dm0.apply(this, arguments);
    if (g && (e.hp <= 0 || e.st === 'dead')) { e.hp = Math.max(1, Math.round(enc._thr * 0.9)); e.st = g.st === 'dead' ? 'idle' : g.st; e.alpha = 1; } return r; };
  /* ================= 第 9 章：道摩本尊 ================= */
  function doma(q, done) { G.DLG.start(G.LN('149_main1.34'), () =>
      duel('doma', 'Q_mountain_valley', { hp: 0.5, stop: 0.27, scale: 1, sub: '本尊・試探', msg: ['道摩收手了', '他往後退進霧裡'], end: () => G.DLG.start(G.LN('149_main1.35'), done) })); }
  { const q = Q.by.c9_m3, i = q.steps.findIndex(s => s.t === 'kill'); q.steps.splice(i + 1, 0, { t: 'fn', map: 'Q_mountain_valley', text: '面對道摩的本尊', run: doma }); }

  /* ================= 第 7 章支線：水軍的密使（新增） ================= */
  Q.add({ id: 'c7_s_envoy', ch: 7, title: '水軍的密使', desc: '奉行所的牢裡，關著一個不肯說話的水軍少年。', reward: { exp: 320, gold: 220 },
    giver: { map: 'hub_city', at: 'gate', dx: 70, u: 'n_kagetsuna', name: '景綱', pid: 'kagetsuna', need: () => Q.isDone('c7_m2'),
      lines: G.LN('c7_s_envoy.1') },
    steps: [{ t: 'talk', map: 'hub_city', at: 'gate', dx: -80, u: 'n_shiomaru', name: '潮丸', pid: 'shiomaru', text: '到奉行所見潮丸', lines: G.LN('c7_s_envoy.2') },
      /* r3.847.0：營地裡還有走私的人，避開他們去找她 */
      { t: 'fn', map: 'Q_coast_supply_camp', text: '避開走私的人，找到潮丸的娘', run: (q, done) => G.QSTAGE.scene({ q, done }, S => { const H = G.H, S0 = [120, 520]; H.x = S0[0]; H.y = S0[1]; H.face = 1; const mo = S.who('n_migiwae', '潮丸的娘', 1330, 560, { pid: 'migiwae', face: -1 });
        const G3 = [[420, 380, 420, 690], [720, 700, 720, 330], [900, 470, 1150, 470], [1080, 680, 960, 600]].map(([a, b, c, d], i) => ({ h: S.pet(i % 2 ? 'bandit_knife' : 'kunoichi', a, b, 1, { ph: i * 200 }), a: [a, b], b: [c, d], sp: [1.15, 1.0, 1.1, 0.8][i], stop: 40 })); [[1180, 330], [560, 330], [960, 720]].forEach(([x, y]) => S.prop('a/p/objs/obj_dock_crate.webp', x, y));
        S.say(G.LN('c7_s_envoy.3'), () => { let ok = 0; S.sneak(G3, { safe: S0, off: () => ok, caught: n => Q.Lx(say('smuggler_man', '喂，那邊的！營地不給外人進！'), n === 1 ? Q.ifp('hayate', '……我們剛才在看海。看海也不行？') : null)() });
          S.pt('m', 1290, 572, '補網的女人', () => { ok = 1; S.rm('m'); S.say(G.LN('c7_s_envoy.4'), () => S.later(80, () => S.say(G.LN('c7_s_envoy.5'), () => S.end()))); }, { obj: null, free: 1, kind: 'talk' }); }); }) },
      { t: 'talk', map: 'Q_coast_supply_camp', at: [1330, 560], u: 'n_migiwae', name: '潮丸的娘', pid: 'migiwae', text: '把信交給潮丸的娘', lines: G.LN('c7_s_envoy.6') }],
    done() { F().envoy7 = 1; } });

  /* ================= 第 10 章：礁島水軍和談 ================= */
  /* r3.847.0：沒做過〈水軍的密使〉也談得成——拿紙閣的貨單給他看，只問漁場那一件；鬼灘和水軍真的站在現場 */
  function navy(q, done) { if (!G.QSTAGE) return done(); G.QSTAGE.scene({ q, done }, S => { const H = G.H, o = S.who('n_t_oni_veteran', '鬼灘', 900, 430, { pid: 'onada', face: -1 }), M = [['n_t_human_guard', 1010, 345], ['n_t_human_carrier', 1080, 410], ['n_t_human_guard', 1060, 490], ['n_p_gohei', 790, 340], ['n_t_human_guard', 690, 370], ['n_t_human_carrier', 1130, 470]].map(([u, x, y]) => S.who(u, '水軍', x, y, { face: -1 }));
      S.pt('o', 900, 446, '鬼灘', () => { S.rm('o'); S.face(o, H.x < 900 ? -1 : 1); navyTalk(q, () => { if (C('c10_navy') === 'peace') return S.end(); S.gone(o); M.forEach(h => S.gone(h)); S.end(); }); }, { obj: null, kind: 'talk', free: 1 }); }); }
  function navyTalk(q, done) { const met = Q.isDone('c7_s_envoy');
    const fail = [...G.LN('149_main1.36'), act(() => set('c10_navy', 'fight'))];
    const q2 = [say('onada', (met ? '第二件事。' : '') + '就算我們不跟道摩換紙，漁場被他封著，大家拿什麼過冬？'),
      { choice: [{ label: '漁場的封印，我們來解。小雪跟汐音都在。', then: [...G.LN('149_main1.37'), act(() => set('c10_navy', 'peace'))] },
        { label: '城裡可以先借糧給你們。', then: fail }, { label: '這是你們自己的事。', then: fail }] }];
    G.DLG.start(!met ? [...G.LN('149_main1.38'),
      { choice: [{ label: '把紙閣的貨單拿給他看', then: [...G.LN('149_main1.39'), ...q2] },
        { label: '不用談了，交出碎片。', then: [act(() => set('c10_navy', 'fight')), ...G.LN('149_main1.40')] }] }]
      : [...G.LN('149_main1.41'),
      { choice: [{ label: '我來談。', then: [...G.LN('149_main1.42'),
          { choice: [{ label: '潮丸在城裡，景綱親口說，事情結束就放他回家。', then: [...G.LN('149_main1.43'), ...q2] },
            { label: '因為我比道摩強。', then: fail }, { label: '你們沒有選擇。', then: fail }] }] },
        { label: '不用談了，交出碎片。', then: [act(() => set('c10_navy', 'fight')), ...G.LN('149_main1.44')] }] }], () => {
      if (C('c10_navy') === 'peace') G.DLG.start([...G.LN('149_main1.45'), ...(met ? G.LN('149_main1.46') : [])], done);
      else done(); }); }
  { const q = Q.by.c10_m2, k = q.steps.find(s => s.t === 'kill'), lk = q.steps.find(s => s.t === 'look');
    k.skip = () => C('c10_navy') === 'peace'; q.steps.unshift({ t: 'fn', map: 'Q_reef_naval_base', text: '登上水軍礁島', run: navy });
    if (lk) { const L0 = lk.lines; lk.lines = () => C('c10_navy') === 'peace' ? G.LN('149_main1.47') : (typeof L0 === 'function' ? L0() : L0); } }
  /* 終章：水軍船砲支援 */
  if (B && B.start) { const bs0 = B.start; B.start = function (id) { const enc = bs0.apply(this, arguments);
    if (enc && id === 'omagatsuhi' && C('c10_navy') === 'peace') { enc._navy = { n: 6, t: 360 }; later(120, () => G.UI.banner('礁島水軍', '「神社的劍士！看海上——水軍的船，來還人情了！」')); } if (enc && id === 'omagatsuhi' && Q.last12 && Q.last12()) enc._last9 = Q.last12(); return enc; }; }   /* r3.847.0：出發前多說過話的那個人，決戰打到四成血以下喊一句 */
  function lastStep() { const enc = B.enc; if (!enc || enc.done || !enc._last9 || G.DLG.active() || G.t % 20) return; const u = (enc.units || enc.list || [enc.e]).filter(Boolean)[0]; if (!u || !(u.hp > 0) || u.hp > u.hpMax * 0.4) return; const [id, n, t] = enc._last9; enc._last9 = null; if (G.BANTER && G.BANTER.say && G.PARTY.list.some(m => m.id === id && m.st !== 'down')) G.BANTER.say(id, t, true); G.UI.banner(n, '「' + t + '」'); }
  function navyStep() { const enc = B.enc; if (!enc || enc.done || !enc._navy || G.DLG.active()) return; const a = enc._navy; if (a.n <= 0 || --a.t > 0) return; a.t = 600; a.n--;
    const hit = u => { if (u.st === 'dead' || u.hp <= 1) return; const d = Math.round(u.hpMax * 0.02); u.hp = Math.max(1, u.hp - d); u.flash = 10; G.NUMS.push({ x: u.x, y: u.y - (G.HERO_H || 90) * 1.2, v: d, t: 0 });
      if (G.VX && G.VX.ring) G.VX.ring({ x: u.x, y: u.y, r1: 1.6, life: 20, col: '255,190,110' }); SC.shake = Math.max(SC.shake || 0, 5); };
    for (const u of enc.units) { if (u.st === 'dead' || u.hp <= 1) continue; if (G.ALLY && G.ALLY.rain) { for (let i = 0; i < 3; i++) G.ALLY.rain(u, 'shell', i === 2 ? hit : null, i * 6); } else hit(u); }   /* r3.143.0：砲彈從海上飛來 */
    G.UI.toast('水軍砲擊！（剩 ' + a.n + ' 輪）'); }

  /* ================= 第 11 章：不能回頭 ================= */
  const XMAP = 'W_R11_02'; let XF = null;
  function escape(q, done) { for (const u of ['x2_core', 'fx_foeorb']) if (!G.ANIM.get(u)) G.ANIM.load(u).catch(() => {}); G.DLG.start(G.LN('149_main1.48'), () => { const d = SC.def, a = (d.nodes || {}).west_arrival || [150, d.h * 0.75], b = (d.nodes || {}).east_arrival || [d.w - 150, a[1]];
      XF = { x: Math.min(H.x - 260, a[0] - 120), v: 1.15, end: b[0] - 30, wave: 0, done, t: 0, dmgT: 0 }; G.UI.banner('不能回頭', '黃泉的黑霧從後面追來了——往右邊跑！'); }); }
  /* r3.796.0：黑霧前緣加粒子——翻湧的黑煙、飄起的冥火、被吞掉的草葉化灰（原本只有一片漸層） */
  function xfFx(f) { const A = G.AFX; if (!A) return; const y0 = SC.y0 || 400, y1 = SC.y1 || 800, k = G.HERO_H || 90, P = (u, c, o) => A.play(u, c, Object.assign({ fb: () => {} }, o));
    if (f.t % 5 === 0) { const y = y0 + Math.random() * (y1 - y0), x = f.x + 20 + Math.random() * 50; P('x2_core', 'fx_smoke', { x, y: y - k * 0.4, size: k * (1.4 + Math.random()), by: 'w', tpf: 4, a: 0.85, tint: '40,10,60' }); }
    if (f.t % 9 === 0) { const y = y0 + Math.random() * (y1 - y0), x = f.x + Math.random() * 40; P('fx_foeorb', 'dark', { x, y: y - k * 0.6, size: k * 0.35, tpf: 4, loop: 3, add: 1, tint: '150,90,220', at: u => [x + u * 0.6, y - k * 0.6 - u * 0.9, 0] }); }
    if (f.t % 23 === 0) { const y = y0 + Math.random() * (y1 - y0), x = f.x + 30; P('fx_common', 'skill_dark_core_a', { x, y: y - k * 0.3, size: k * 0.9, by: 'w', tpf: 3, a: 0.7 }); } }
  function xfStep() { const f = XF; if (SC.id !== XMAP) { XF = null; return; } if (G.DLG.active()) return; f.t++; try { xfFx(f); } catch (x) {} if (G.QSTAGE && G.QSTAGE.point) G.QSTAGE.point('c11_m3', f.end, H.y, '往右跑');
    f.x += f.v * (H.x - f.x > 520 ? 1.6 : 1);
    if (H.x < f.x + 20 && H.hp > 0 && ++f.dmgT >= 12) { f.dmgT = 0; const d = Math.max(1, Math.round(H.hpMax * 0.01)); H.hp = Math.max(1, H.hp - d); G.NUMS.push({ x: H.x, y: H.y - (G.HERO_H || 90), v: d, t: 0, c: '#b58cff' }); if (f.t % 60 < 12) G.UI.toast('被黑霧追上了！快往右跑！'); }
    if (H.x < f.x - 60) H.x = f.x - 60;   // 不能回頭
    const prog = (H.x - 150) / (f.end - 150);
    if (f.wave < 3 && prog >= [0.15, 0.45, 0.72][f.wave]) { f.wave++; const types = ['skel', 'skelred', 'skelgun'], lv = Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1) - 1);
      Q.load(types).then(() => { for (let i = 0; i < 3 + f.wave; i++) { const p = SC.snap(H.x + 300 + i * 45, H.y + (i % 3 - 1) * 50, 'open', 220); if (!p) continue; const o = G.spawnOni(p[0], p[1], 8 + i * 10, lv, types[i % 3]); if (o) { o.xf = 1; if (f.wave === 3 && i === 0) { o.hp = o.hpMax = Math.round(o.hpMax * 4); G.UI.banner('黃泉醜女', '擋在崖徑的盡頭'); } } } });
      G.UI.toast('亡者從崖下爬上來了！（第 ' + f.wave + ' 波）'); }
    if (H.x >= f.end && f.wave >= 3) { XF = null; for (const o of G.E) if (o.xf && o.st !== 'dead') { o.hp = 0; o.st = 'dead'; }
      G.DLG.start(G.LN('149_main1.49'), f.done); } }
  { const q = Q.by.c11_m3, i = q.steps.findIndex(s => s.t === 'kill' && s.map === XMAP); if (i >= 0) q.steps[i] = { t: 'fn', map: XMAP, text: '沿著黃泉崖路逃離黃泉的黑霧', run: escape }; }
  const dw0 = G.drawWorld; G.drawWorld = function () { dw0.apply(this, arguments); const f = XF; if (!f || SC.id !== XMAP) return;
    const sx = SC.toScreen(f.x, 0).x; if (sx <= -40) return; ctx.save(); const g = ctx.createLinearGradient(sx - 220, 0, sx + 60, 0);
    g.addColorStop(0, 'rgba(10,0,20,.92)'); g.addColorStop(0.75, 'rgba(40,10,60,.65)'); g.addColorStop(1, 'rgba(40,10,60,0)'); ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(sx, 0); for (let y = 0; y <= G.LH; y += 24) ctx.lineTo(sx + 40 + Math.sin(y * 0.05 + f.t * 0.08) * 22, y); ctx.lineTo(0, G.LH); ctx.closePath(); ctx.fill(); ctx.restore(); };

  /* ================= 每幀（只在有事時） ================= */
  const ls0 = G.lootStep; G.lootStep = function () { ls0.apply(this, arguments); if (DU) duStep(); if (XF) xfStep(); if (B.enc && B.enc._navy) navyStep(); if (B.enc && B.enc._last9) lastStep(); };
})();
} catch (e) { console.error('149_main1 原150段', e); }
}));

/* ■ 292_main_more
 * 說明    : ・第一章（救回小太之後、第二章開演之前，主線）：
 *             c1_x1「回禮」阿松 → 風口河灘的鎌鼬（風玉被黑衣人偷走的線索）→ 回聚落
 *             c1_x2「燒焦的收貨單」權爺 → 竹林舊社調查、擊退被黑符引來的赤鬼 → 神社小雪（接第二章的黑符、水閘）
 *             c1_x3「石狛犬的夜」神社小雪與白丸（白丸的過去、第一章收尾）
 *           ・結局之後（c12_end 完成）：已加入、但不在出戰位上的夥伴，回到各自的地方站著（白丸＝神社、汐音＝共岸河堤、葛葉＝狐社前庭、颯＝雷原水井、
 *             茨木＝鬼族的里、源賴光＝兩岸城、建御雷＝神社後山、役小角＝巨杉山嶺）。第一次說話＝之後的故事；之後＝聊聊／一起走吧（放回出戰位）。
 *           ・結局之後，主要人物（權爺、阿松、勘婆、鐵心、文也、景綱、澄岳、三位長者、權六、時雨、河童大將、孫六）對話多「近況」。
 * 旗標    : c1x_gift、c1x_receipt、c1x_night、post_<夥伴>
 * 依賴    : 53_quest、49_party（slots／setSlot／DEF）、52_hub（marks）、63_text（主線台詞）
 */
G.MOD(2740, '292_main_more', (function () {
  'use strict';
  const Q = G.QST; if (!Q || !Q.add) return;
  const SC = G.SC, A = G.ANIM, F = G.FN.flags, HH = G.FN.hh, TK = 1000 / 60, act = Q.act;
  const say = G.FN.say, nar = G.FN.nar, 白 = t => say('shiro', t);
  const flag = k => Object.assign(act(() => { F()[k] = 1; G.SAVE.markDirty(); }), { _flag: k });
  const shiroOn = () => ((G.PARTY && G.PARTY.slots ? G.PARTY.slots() : []) || []).includes('shiro');
  const S = (...a) => () => shiroOn() ? a : [];

  /* ============================ 第一章補強 ============================ */
  /* r3.849.0：小太自己去。沿路走過那晚躲的地方，飯糰由他親手交給長兄 */
  const OBJ = G.FN.objImg, HHY = G.FN.hhAt, SCENE = (q, done, run, o) => G.QSTAGE ? G.QSTAGE.scene(Object.assign({ q, done }, o || {}), run) : done();
  let KOTA = { h: { q: [], n: null }, hold: 0 }; (function reg() { if (!(G.QSTAGE && G.QSTAGE.mate)) return G.WAIT(reg, 60); KOTA = G.QSTAGE.mate({ name: '小太', pid: 'kota', u: 'n_kota', stand: ['rescued_rise', 3], maps: /^W_R01_/, when: () => Q.active('c1_x1'), at: () => { const o = SC.id === 'W_R01_01' && G.NPC.find(n => n && n.name === '小太' && n.x > -900); return o ? [o.x, o.y] : null; } }); })();
  Q.add({ id: 'c1_x1', ch: 1, main: true, after: 'c1_after', title: '回禮', desc: '小太想謝謝救過他的鎌鼬。', reward: { exp: 90, gold: 80 }, mig: { v: 1, m: [2, 3] },
    giver: { map: 'W_R01_01', at: 'home_stand', u: null, name: '阿松', pid: 'matsu', lines: () => [...G.LN('c1_x1.1'), ...S(白('（鼻子湊近籃子）……梅子的。'))(), ...G.LN('c1_x1.2')] },
    steps: [
      { t: 'fn', _si: 'n0', map: 'W_R01_03', at: 'offering_terrace', text: '帶小太走過溪橋', run: (q, done) => SCENE(q, done, Z => { let st = 0, up = 0; const K = KOTA, lim = { 1: 610, 3: 930 }; Z.prop(OBJ('prints_oni_big'), 872, 576, { wk: 1.2 });
        Z.every(() => { const n = K.h.n; if (lim[st] && G.H.x > lim[st]) G.H.x = lim[st]; const X = G.H.x;   /* 小太停下來說話的時候，不會自己跑掉 */
          if (st === 0 && X > 420) { st = 1; K.hold = 1; Z.cam(520, 520); Z.walk(K.h, 486, 566, () => { Z.face(K.h, -1); Z.say(G.LN('c1_x1.3'), () => { K.hold = 0; st = 2; Z.cam(); }); }, 2.4); }
          if (st === 2 && X > 770) { st = 3; K.hold = 1; Z.cam(840, 540); Z.walk(K.h, 806, 606, () => { Z.face(K.h, 1); Z.ask(G.LN('c1_x1.4'), [['抱你過去', [], 'carry'], ['踩我踩過的地方', [], 'walk']], v => { Q.setChoice('c1_x1', v); K.hold = 0; st = 4; Z.cam();
            if (v === 'carry') { up = 1; K.hold = 1; Z.later(6, () => Z.say(G.LN('c1_x1.5'))); } else Z.say(G.LN('c1_x1.6')); }); }, 2.4); }
          if (up && n) { if (!n._st0) { n._st0 = n.un.act.idle; n.un.act.idle = n.un.act.waiting_rescue; } n.x = G.H.x + (G.H.face || 1) * HHY(G.H.y) * 0.13; n.y = G.H.y + 1; n.fly = G.HERO_H * 0.24; n.face = G.H.face || 1; }
          if (st === 4 && X > 1250) { st = 5; if (up && n) { up = 0; n.fly = 0; n.un.act.idle = n._st0; n._st0 = null; n.y = G.H.y + 4; n.x -= (G.H.face || 1) * 20; } K.hold = 0; Z.end(); } }); Z.onEnd(() => { const n = K.h.n; if (n) { n.fly = 0; if (n._st0) { n.un.act.idle = n._st0; n._st0 = null; } } }); }) },
      { t: 'fn', _si: 'n1', map: 'W_R01_04', at: 'shrine_stand', text: '和小太一起走過竹林舊社', run: (q, done) => SCENE(q, done, Z => { let st = 0; const K = KOTA, bush = Z.prop(OBJ('bush'), 830, 612, { wk: 1.0 }); Z.prop(OBJ('mossy_boulder'), 470, 612, { wk: 1.25 });
        const thud = i => Z.later(i, () => { SC.shake = Math.max(SC.shake || 0, 5); G.AU && G.AU.sfx && G.AU.sfx('heavy'); });
        Z.every(() => { if (st === 1 && G.H.x > 720) G.H.x = 720; if (st || G.H.x < 400) return; st = 1; K.hold = 1; Z.cam(640, 560); Z.walk(K.h, 566, 622, () => { Z.face(K.h, -1); Z.say(G.LN('c1_x1.7'), () => { let i = 0; const f = Z.every(() => { bush.jit = Math.sin(++i * 0.8) * 3; if (i < 44) return; bush.jit = 0; Z.off(f); Z.face(K.h, 1);
            Z.say(G.LN('c1_x1.8'), () => { const r = Z.pet('n_a_rabbit', 850, 622, 0.32, { act: 'hop', face: 1 }); Z.go(r, 990, 640, () => { r.act = 'alert'; Z.later(20, () => Z.say(G.LN('c1_x1.9'), () => { r.act = 'hop'; Z.off2(r, 1, null, 3); thud(20); thud(52); thud(84); Z.later(96, () => Z.say(G.LN('c1_x1.10'), () => { st = 2; Z.cam();
              Z.walk(K.h, 474, 596, () => Z.face(K.h, 1), 2.6); Z.fight('赤鬼', [{ t: ['akaoni'], n: 2 }], () => { Z.cam(600, 560); Z.walk(K.h, 556, 622, () => { Z.face(K.h, G.H.x < 556 ? -1 : 1); Z.say(G.LN('c1_x1.11'), () => { K.hold = 0; Z.end(); }); }, 1.5); }); })); })); }, 2.2); }); }); }); }, 2.4); }); }) },
      { t: 'fn', _si: 0, map: 'W_R01_07', at: 'alcove_forecourt', text: '風口河灘：把飯糰交給鎌鼬', run: (q, done) => SCENE(q, done, Z => { let on = 0; const K = KOTA, A1 = Z.pet('b_kama', 880, 592, 0.95, { name: '鎌鼬長兄', pid: 'kamaitachi', act: 'kama1_idle_left3q', face: 1 }), A2 = Z.pet('b_kama', 960, 606, 0.9, { name: '鎌鼬次兄', pid: 'kama_2', act: 'kama2_idle_left3q', face: 1 }), A3 = Z.pet('b_kama', 770, 572, 0.82, { name: '鎌鼬三弟', pid: 'kama_3', act: 'kama3_idle_left3q', face: 1 }); Z.here('鎌鼬長兄', '鎌鼬次兄', '鎌鼬三弟');
        Z.every(() => { if (on && G.H.x > 700) G.H.x = 700; if (on || G.H.x < 540) return; on = 1; K.hold = 1; Z.cam(780, 540); Z.say(G.LN('c1_x1.12'), () => { A3.act = 'kama3_run_left3q'; Z.go(A3, 706, 624, () => { A3.act = 'kama3_idle_left3q'; }, 2.4); Z.walk(K.h, 790, 612, () => { Z.face(K.h, 1); let rice = null;
          Z.say(G.LN('c1_x1.13'), () => { rice = Z.prop(OBJ('bento_box'), 826, 616, { wk: 0.5 }); Z.say(G.LN('c1_x1.14'), () => {
            A1.hop = 1; Z.fx('b_kama', 'kama_wind_lane', { x: 850, y: 560, size: HHY(600) * 2.4, by: 'w', tpf: 4, a: 0.7 }); Z.later(30, () => Z.say([...G.LN('c1_x1.15'), S(白('……墨的味道。我記住了。'))].flatMap(x => typeof x === 'function' ? x() : [x]), () => { K.hold = 0; Z.end(); })); }); }); }, 1.6); }); }); }) },
      { t: 'talk', _si: 1, map: 'W_R01_01', at: 'home_stand', u: null, name: '阿松', pid: 'matsu', text: '帶小太回聚落', lines: Lx(...G.LN('c1_x1.16'), () => Q.choice('c1_x1') === 'carry' ? G.LN('c1_x1.18') : Q.choice('c1_x1') === 'walk' ? G.LN('c1_x1.19') : [],
        ...G.LN('c1_x1.17'), flag('c1x_gift')) }] });
  function Lx(...a) { return () => a.flatMap(x => typeof x === 'function' ? [].concat(x()) : [x]); }

  Q.add({ id: 'c1_x2', ch: 1, main: true, after: 'c1_x1', title: '燒焦的收貨單', desc: '把在竹林舊社撿到的燒焦的紙，拿給認得城裡字據的權爺看。', reward: { exp: 110, gold: 100 },
    giver: { map: 'hub_shrine', at: 'archive_stand', u: null, name: '權爺', pid: 'gen', lines: () => [...G.LN('c1_x2.1'), ...S(白('……我鼻子也一起去。'))()] },
    steps: [
      { t: 'look', map: 'W_R01_04', at: 'road_center', label: '燒過的灰堆', text: '竹林舊社：調查燒過的灰堆', lines: Lx(...G.LN('c1_x2.2'),
        S(白('就是這個味道。鎌鼬說的那種墨。')), ...G.LN('c1_x2.3')) },
      { t: 'kill', map: 'W_R01_04', at: 'road_center', text: '擊退被黑煙引來的赤鬼', n: 4, foes: ['akaoni'] },
      { t: 'talk', map: 'hub_shrine', at: 'xue_stand', u: null, name: '小雪', pid: 'xue', text: '回神社，把黑紙給小雪看', lines: Lx(...G.LN('c1_x2.4'), S(白('（低聲吠了一下）……那個味道，我不會忘。')), flag('c1x_receipt')) }] });

  Q.add({ id: 'c1_x3', ch: 1, main: true, after: 'c1_after', title: '石狛犬的夜', desc: '神社的夜晚，小雪還沒睡。', reward: { exp: 80 },
    steps: [{ t: 'talk', map: 'hub_shrine', at: 'xue_stand', u: null, name: '小雪', pid: 'xue', text: '神社：和小雪說話', lines: Lx(...G.LN('c1_x3.1'), flag('c1x_night')) }] });

  /* r3.503.0：第一章順序＝團聚 →「回禮」→「燒焦的收貨單」→ 回神社向小雪報告 → 後山封印石（道摩）→ 隔天夜裡「石狛犬的夜」→ 封印檢查 →「第一章 完」→ 第二章 */
  { const A1 = Q.by.c1_after, X1 = Q.by.c1_x1, X2 = Q.by.c1_x2, X3 = Q.by.c1_x3, DN = G.FN.isDone;
    if (A1 && X1 && X2 && X3) {
      delete X1.after; X1.need = () => { const s = Q.state('c1_after'); return !!s && (!!s.done || s.s >= 1); };   // 聚落團聚演完就能接「回禮」
      const s1 = A1.steps[1], m1 = s1.map, t1 = s1.text, wait = () => !DN('c1_x2') && !(Q.state('c1_after') || {}).done;
      Object.defineProperty(s1, 'map', { get: () => wait() ? '__c1wait' : m1, set: v => {}, configurable: true });   // 兩件事做完前，小雪的報告不出現
      Object.defineProperty(s1, 'text', { get: () => !wait() ? t1 : !DN('c1_x1') ? '回聚落找阿松' : Q.state('c1_x2') ? '先把燒焦收貨單的事查完' : '回神社找權爺', set: v => {}, configurable: true });
      /* 收貨單交完 → 直接接著向小雪報告（同一段對話，不用再點一次） */
      { const T0 = A1.title; Object.defineProperty(A1, 'title', { get: () => { const st = Q.state('c1_after'); if (!st || st.done || !(st.s >= 1)) return T0; return wait() ? (!DN('c1_x1') ? '後日談・小太的心願' : '後日談・燒焦的紙') : '後日談・向小雪報告'; }, set: v => {}, configurable: true }); }   /* r3.753.0：標題跟著目前在做的事走 */
      A1.hideIf = () => wait() && (Q.active('c1_x1') || Q.active('c1_x2'));   /* r3.753.0：「回禮」「燒焦的收貨單」進行中時，右上不再同時列「後日談・回家」 */
      const d2 = X2.done; X2.done = function () { if (d2) d2.apply(this, arguments); G.STORY.later(40, () => { if (G.SC.id !== m1 || G.DLG.list) return; Q.build(); const m = Q.marks.find(k => k.id === 'c1_after:s'); if (m && m.run) m.run(); }); };
      /* 石狛犬的夜 → 直接去後山做封印檢查（不再另外邀一次） */
      const d3 = X3.done; X3.done = function () { if (d3) d3.apply(this, arguments); F().xi_1 = 1; G.SAVE.markDirty(); G.STORY.later(40, () => { if (G.DLG.list) return; G.SC.trans = { t: 0, to: 'hub_mountain', at: null };
        let k = 0; (function w() { if (G.SC.id === 'hub_mountain' && !G.SC.trans && G.mode === 'play') { let j = 0; setTimeout(function r() { if (G.SC.id !== 'hub_mountain' || !G.XE || !G.XE.pend() || G.SAVE.data.flags.xe_1) return; if (!G.DLG.list && !G.SC.trans && !(G.XE.busy && G.XE.busy())) { G.XE.run(); return; } if (++j < 100) setTimeout(r, 200); }, 1600); return; } if (++k < 200) setTimeout(w, 100); })(); }); };
    } }
  /* r3.712.0：第 6 章認錯之後的補救——讓權太頂罪過的人，請文也把蒼真的證詞寫進案卷（不改好感，只留痕跡） */
  { const C6 = k => (Q.choice ? Q.choice(k) : null);
    Q.add({ id: 'c6_s_record', ch: 6, title: '案卷上的一行字', desc: '認了錯，案卷上還是寫著權太的名字。', reward: { exp: 220 },
      giver: { map: 'hub_city', at: 'center', dx: -140, dy: -10, u: 'n_fumiya', name: '文也', pid: 'fumiya', need: () => Q.isDone('c6_m3') && C6('c6_confess') === 'confess' && C6('c5_truth') === 'silence',
        lines: G.LN('c6_s_record.1') },
      steps: [{ t: 'talk', map: 'W_R05_01', at: 'center', u: 'n_fuyuno', name: '冬乃', pid: 'fuyuno', text: '把案卷的抄本送到炭里', lines: G.LN('c6_s_record.2') }] }); }
  /* 第二章砂狐說到「黑符」：做過收貨單的，蒼真多接一句 */
  (function wait2(k) { k = k || 0; const T = G.TEXT; if (!T || !T.loaded || T.loaded.length < 12) { if (k < 400) return G.WAIT(() => wait2(k + 1), 150); }
    const q = Q.by.c2_m2, st = q && (q.steps.find(s => s && s._si === 0) || q.steps[0]); if (!st || st._c1x) return; st._c1x = 1; const l0 = st.lines;
    st.lines = function () { const L = [].concat(typeof l0 === 'function' ? l0.apply(this, arguments) : (l0 || [])); if (!F().c1x_receipt) return L;
      const i = L.findIndex(l => l && /黑符？/.test(String(l.text))); if (i >= 0) L.splice(i + 1, 0, ...G.LN('292_main_more.4')); return L; }; })();

  /* ============================ r3.754.0　第二章追加（台詞稿 2026-12-14_1720_CH2_ADDON_SCRIPT_v1） ============================
   * 順序：c2_m1 → 汐音①（歸帆灣）→ c2_m2 → 汐音②（水閘木橋）→ c2_m3 選石 → 汐音③（水田小路）→ 河童大將戰 → c2_post 汐音④入隊 → c2_after
   *       c2_after 後：古錢（小雪）、渡船（宗八，歸帆灣碼頭）；c2_post 後：夜巡（河童大將）；夜巡＋清淤都完成 → 大將搬家（c2_x_move）
   * 防錯：①～③只在還沒入隊時出現、隱藏在任務欄；入隊時把沒做完的①～③一起結掉；④沒見過①的玩家，入隊台詞改成自我介紹版。
   *       追加任務全是支線（不算開章門檻）；古社跡用任務專用圖（不出一般怪），中途離開再進門會重打。 */
  const SAY = (L, cb) => (G.MEV && G.MEV.say ? G.MEV.say(L, cb) : G.DLG.start(typeof L === 'function' ? L() : L, cb));   /* r3.755.0：事件對話等空檔才播、被蓋掉會重播 */
  { const C = G.FN.choice, DN = G.FN.isDone, 將 = t => say('kappa_general', t), 宗 = t => say('sohachi', t);
    const noJoin = () => !F().join_shion;
    Q.STAT['河童大將'] = Q.STAT['河童大將'] || ['b_kappa', 1.1, 'kappataisho_idle_right3q'];
    const SH = (id, need, map, at, dx, text, lines) => Q.add({ id, ch: 2, title: '河邊的少女', desc: '共岸的見習巫女。', silent: true, postBoss: true, hideIf: () => true, need: () => noJoin() && need(),
      steps: [{ t: 'talk', map, at, dx, u: null, name: '汐音', pid: 'shion', text, lines }] });
    SH('c2_sh1', () => DN('c2_m1'), 'W_R02_02', 'center', 140, '歸帆灣：碼頭邊的少女', Lx(...G.LN('c2_sh1.1'), flag('shion_m1')));
    SH('c2_sh2', () => DN('c2_m2') && DN('c2_sh1'), 'W_R02_04', 'center', 180, '水閘木橋：汐音在水閘邊', Lx(...G.LN('c2_sh2.1'), flag('shion_m2')));
    SH('c2_sh3', () => !!C('c2_stone') && DN('c2_sh2'), 'W_R02_05', 'center', -160, '水田小路：汐音在田埂上', Lx(() => C('c2_stone') === 'kappa'
      ? G.LN('c2_sh3.1')
      : G.LN('c2_sh3.2'), flag('shion_m3')));
    /* ④入隊：接在 87 的河童大將戰後對話（87 呼叫 G.C2SHION()） */
    G.C2SHION = () => { if (F().join_shion) return []; const met = DN('c2_sh1');
      const fin = act(() => { Q.join('shion'); const qs = G.SAVE.data.qs = G.SAVE.data.qs || {}; for (const k of ['c2_sh1', 'c2_sh2', 'c2_sh3']) if (!DN(k)) qs[k] = { s: 1, k: 0, done: 1 }; G.SAVE.markDirty(); if (Q.build) Q.build(); });
      return met ? [...G.LN('292_main_more.5'), fin]
        : [...G.LN('292_main_more.6'), fin]; };

    /* ---------- B 古錢：香油錢的結（跨章暗線第一段） ---------- */
    const XC = 'Q_XCOIN', XB = 'X_HIDE1B';
    Q.add({ id: 'c2_x_coin', ch: 2, title: '香油錢的結', desc: '黑衣人在關宿付的是古錢。小雪想知道那是哪裡來的。', reward: { exp: 260, gold: 200 },
      giver: { map: 'hub_shrine', at: 'xue_stand', u: null, name: '小雪', pid: 'xue', need: () => DN('c2_after'), lines: Lx(...G.LN('c2_x_coin.1')) },
      steps: [
        { t: 'talk', map: 'Q_post_seki', at: 'center', dx: -120, u: 'n_t_human_carrier', name: '旅籠的掌櫃', pid: 'innkeeper', text: '關宿：問掌櫃還有沒有古錢', lines: Lx(...G.LN('c2_x_coin.2'), flag('c2coin')) },
        { t: 'talk', map: 'hub_city', at: 'center', dx: -60, dy: -60, u: 'n_fumiya', name: '文也', pid: 'fumiya', text: '兩岸城：請文也看古錢', lines: Lx(...G.LN('c2_x_coin.3')) },
        { t: 'cut', map: 'hub_city', text: '兩岸城：讓小雪看看那枚古錢', lines: Lx(...G.LN('c2_x_coin.4')) },
        { t: 'look', map: 'W_R01_04', at: 'shrine_stand', label: '藤蔓下的木門', text: '竹林舊社：找奉納庫的門', lines: Lx(...G.LN('c2_x_coin.5')) },
        { t: 'fn', map: XC, text: '廢神社：擊退黑衣人', run: (q, done) => coinFight(done) },
        { t: 'gather', map: XC, text: '廢神社：調查留下的東西', spots: [
          { at: [520, 600], label: '麻繩堆', lines: Lx(...G.LN('c2_x_coin.6')) },
          { at: [860, 560], label: '半張單據', lines: Lx(...G.LN('c2_x_coin.7')) },
          { at: [1180, 620], label: '燒了一半的帳冊', lines: Lx(...G.LN('c2_x_coin.8'), act(() => { F().dmbook = Math.max(F().dmbook || 0, 1); G.SAVE.markDirty(); })) }] },
        { t: 'cut', map: XC, text: '廢神社：和小雪整理線索', lines: Lx(...G.LN('c2_x_coin.9'), flag('c2x_coin')) }] });
    /* 古社跡（任務專用圖：用祕境「竹林深處的廢神社」的圖與可走範圍；不出一般怪；西邊出口回竹林舊社） */
    function regXC() { if (!G.D || !G.D.scenes) return false; const S = G.D.scenes, b = S[XB]; if (!b || S[XC]) return !!S[XC]; const n = Object.assign({}, b.nodes || {}), st = (b.start || [70, 560]).slice(), back = (S.W_R01_04 && S.W_R01_04.nodes && (S.W_R01_04.nodes.shrine_stand || S.W_R01_04.nodes.center)) || [800, 600];
      S[XC] = Object.assign({}, b, { name: '竹林深處的廢神社', nodes: n, start: st, explore: 0, hidden: 0, quest: 1, safe: true, town: false, lv: Math.max(8, (S.W_R02_06 && S.W_R02_06.lv) || 12), spawn: null, foes: [], portals: [{ id: 'west', to: 'W_R01_04', line: [[24, st[1] - 70], [24, st[1] + 70]], arrival: back }] });
      if (G.WORLD) G.WORLD.meta[XC] = { ch: 2, quest: 1, safe: true, lv: S[XC].lv, spawn: [0, 0], foes: [], mats: [], region: 'wind' };
      const M = G.WALK && G.WALK.M; if (M && M[XB]) { M[XC] = Object.assign({}, M[XB], { portals: {} }); try { G.WALK.apply(XC); } catch (e) {} }
      if (G.EXPLORE && G.EXPLORE.IMG) G.EXPLORE.IMG[XC] = G.EXPLORE.IMG[XB] || XB; return true; }
    (function rg() { let ok = false; try { ok = regXC(); } catch (e) { ok = false; } if (!ok) setTimeout(rg, 300); })();
    /* 地上的火：小火焰（fx_foeorb 的火，跟火把同一組圖），從頭到尾同一種；每一處三簇，跟人物一起分前後。
     *  原本借用打鬥特效 fire_wave，同一個名字有兩套圖（小火焰／岩漿），載好前後不一樣，又蓋在人物上面 */
    const FIRES = [[250, 690], [380, 545], [560, 650], [760, 560], [960, 700], [1150, 560], [1340, 680], [1500, 580]], FN = [];
    const flame = n => { const F9 = G.QSTAGE && G.QSTAGE.frm; if (!F9 || n.k <= 0) return; const h = G.HERO_H * SC.depth(n.y) * n.k; for (const [dx, dy, s, p] of [[-0.3, -0.06, 0.62, 0], [0.32, -0.04, 0.55, 2], [0, 0, 0.95, 1]]) { const z = h * s; F9('fx_foeorb', 'fire', Math.floor(G.t / 6 + p + n.ph) % 4, n.x + dx * h, n.y + dy * h - z * 0.42, { size: z, by: 'w' }); } };
    function fires(on) { G.STORY.later(1, () => { if (on) { if (G.ANIM.load) G.ANIM.load('fx_foeorb').catch(() => {}); FIRES.forEach(([x, y], i) => { if (FN[i] && G.NPC.includes(FN[i])) return; FN[i] = { x, y, k: 1, ph: i, name: '', deco: 1, hold: true, keep: 1, _qsKeep: 1, qsdraw: flame }; G.NPC.push(FN[i]); }); return; }
        /* 打完：一處一處熄掉 */
        FN.splice(0).forEach((n, i) => G.STORY.later(12 + i * 16, () => { const f = () => { if (SC.id !== XC || !G.NPC.includes(n)) return; n.k -= 0.05; if (n.k > 0) return G.STORY.later(2, f); G.NPC = G.NPC.filter(q => q !== n); if (G.AFX) try { G.AFX.play && G.AFX.play('x2_core', 'fx_smoke', { x: n.x, y: n.y - 14, size: 40, by: 'w', tpf: 4, a: 0.6 }); } catch (e) {} }; f(); })); }); }
    function coinFight(done) { fires(true);
      SAY(G.LN('292_main_more.7'), () => {
        const ok = () => G.MEV && G.MEV.fight; if (!ok()) return done();
        G.MEV.fight('擊退黑衣人', [{ t: ['doma_spear_soldier', 'doma_shield_soldier'], n: 5 }, { t: ['doma_spear_soldier', 'doma_archer'], n: 6 },
          { t: ['doma_shield_soldier', 'doma_archer'], n: 5, elite: '黑符的書役', eliteT: 'doma_ritualist', eliteSub: '替那位大人記帳的人', eliteK: 4 }], () => {
          fires(false); SAY(G.LN('292_main_more.8'), done); }); }); }
    /* 竹林舊社：走到門前（第 5 步以後）可以再進去 */
    (function hkXC() { if (!G.STORY || !G.STORY.onEnter || !G.HUB) return G.WAIT(hkXC, 80); const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = en0.apply(this, arguments);
      G.STORY.later(45, () => { if (SC.id !== id) return; const s = (G.SAVE.data.qs || {}).c2_x_coin;
        if (id === 'W_R01_04' && s && !s.done && s.s >= 4) { const n = SC.def.nodes || {}, p = n.shrine_stand || n.center || [800, 600]; G.HUB.marks = G.HUB.marks.filter(m => m.id !== 'xcoin_door');
          G.HUB.marks.push({ id: 'xcoin_door', x: p[0] + 40, y: p[1] - 10, label: '奉納庫的門', kind: 'look', main: false, run: () => { SC.trans = { t: 0, to: XC, at: null }; } }); }
        });   /* 戰鬥打完、還在調查：火已經熄了，不再點 */
      if (id === XC && !(((G.SAVE.data.qs || {}).c2_x_coin || {}).s >= 4)) G.STORY.later(30, () => { if (SC.id === XC) SAY(G.LN('292_main_more.9')); });
      return r; }; })();
    { const L0 = Q.by.c2_x_coin.steps[3]; L0.lines = (f => () => f().concat([act(() => G.STORY.later(20, () => { if (SC.id === 'W_R01_04' && !SC.trans) SC.trans = { t: 0, to: XC, at: null }; }))]))(L0.lines); }

    /* ---------- A1 共用渡船 ---------- */
    const BAY = 'W_R02_02', slime = n => ({ t: ['slime'], n });
    Q.add({ id: 'c2_x_ferry', ch: 2, title: '一條船，兩邊划', desc: '水閘上的木橋還不能走，宗八想讓渡船兩村共用。', reward: { exp: 240, gold: 180 },
      giver: { map: BAY, at: 'west_arrival', dx: 170, u: 'n_sohachi', name: '渡船夫・宗八', pid: 'sohachi', need: () => DN('c2_after'), lines: Lx(...G.LN('c2_x_ferry.1')) },
      steps: [
        { t: 'talk', map: 'T_higashimura', at: 'center', dx: -80, u: 'n_p_gohei', name: '東村・五平', pid: 'gohei', text: '東村：問五平', lines: Lx(() => C('c2_stone') === 'kappa'
          ? G.LN('c2_x_ferry.2')
          : G.LN('c2_x_ferry.3')) },
        { t: 'talk', map: 'T_ashihomura', at: 'center', u: 'n_maho', name: '西村・真穗', pid: 'maho', text: '西村：問真穗', lines: Lx(...G.LN('c2_x_ferry.4')) },
        { t: 'choice', map: BAY, at: 'west_arrival', dx: 170, u: 'n_sohachi', name: '渡船夫・宗八', pid: 'sohachi', key: 'c2_ferry', text: '歸帆灣：第一班誰先划？', lines: Lx(宗('兩邊人都來了。第一班，誰先划？')),
          opts: [{ label: '東村先划', v: 'east', lines: G.LN('c2_x_ferry.5') }, { label: '西村先划', v: 'west', lines: G.LN('c2_x_ferry.6') },
            { label: '兩個人一起划', v: 'both', lines: G.LN('c2_x_ferry.7') }] },
        /* r3.796.0：護送第一班船改成真的划船——渡船沿岸邊水道從碼頭划到灣東，主角在岸上跟著；泥妖冒泡、從水裡濺上岸撲船；划到底河底黑泥被淨化（356 convoy 船模式） */
        { t: 'fn', map: BAY, text: '護送第一班船', run: (q, done) => {
          if (!G.QSTAGE) return done(); const ch = C('c2_ferry'), row = ch === 'west' ? 'maho' : 'gohei';
          G.QSTAGE.convoy({ map: BAY, path: [[420, 452], [660, 456], [860, 452]], speed: 0.55, title: '護送第一班船', sub: '在岸上跟著船走，別讓泥妖撲上船', barLabel: '船身', failTitle: '船被泥妖掀翻了',
            boat: { k: 'ferry', src: 'a/gd/props/G07_boat.webp', wk: 2.6, base: 0.8, shore: 62 },
            members: [{ u: 'n_sohachi', name: '渡船夫・宗八', pid: 'sohachi', off: -0.75, lead: 1 }, { u: row === 'maho' ? 'n_maho' : 'n_p_gohei', name: row === 'maho' ? '西村・真穗' : '東村・五平', pid: row, off: 0.05 },
              { u: row === 'maho' ? 'n_p_gohei' : 'n_maho', name: row === 'maho' ? '東村・五平' : '西村・真穗', pid: row === 'maho' ? 'gohei' : 'maho', off: 0.7, face: -1 }],
            ambush: [{ at: 0.28, foes: ['slime'], n: 4, title: '河底冒泥了', sub: '泥妖從水裡爬上岸', dlg: Lx(nar('（船剛划開，河底冒出一團團黃色的泥。）'), () => F().join_shion ? G.LN('c2_x_ferry.8') : [])() },
              { at: 0.68, foes: ['slime'], n: 5, elite: 1, title: '河底的大泥妖', sub: '吸了黑符的泥' }],
            doneToast: '第一班船平安划過了', lines: { start: '坐穩了。岸上的，跟著船走。', wait: '岸上的，別走遠！船停在這裡等你。', low: '船底進水了！快把牠們打下去！', end: '……泥散了。水又是清的了。' },
            outro: Lx(nar('（船划過的地方，河底的黃泥一點一點散開。水面又映出天空。）')) }, done); } },
        { t: 'fn', map: 'W_R02_01', text: '共岸河堤：船靠岸', run: (q, done) => SAY(Lx(nar('（船靠上共岸。兩村的人站在岸邊，沒人先開口。）'), () => DN('c2_s_song') ? G.LN('c2_x_ferry.9') : [],
          () => C('c2_ferry') === 'both' ? G.LN('c2_x_ferry.10') : G.LN('c2_x_ferry.11'), say('kappa_elder', '（從水裡探出頭）下次船底有泥，叫河童。'), flag('c2x_ferry')), done) }] });

    /* ---------- D 夜巡河堤＋大將搬家 ---------- */
    const BEND = 'W_R02_06';
    /* 守堤那晚的兩個東村青年：站在主角旁邊，守完道謝，說完話才離開 */
    let YL = []; const YT = on => { const L = YL.filter(n => G.NPC.includes(n)); if (!on) { YL = []; for (const n of L) { n.keep = 0; n.qnew = 1; G.QSTAGE && G.QSTAGE.leave ? G.QSTAGE.leave(n) : G.AMB.remove(n); } return Promise.resolve(); } if (L.length) return Promise.resolve();
      const d = G.H.x < SC.def.w / 2 ? 1 : -1; return Promise.all([['n_t_human_carrier', '東村青年', 74, -14], ['n_makinosuke', '', 112, 10]].map(([u, name, dx, dy]) => { const p = (SC.snap && SC.snap(G.H.x + d * dx, G.H.y + dy, 'walk', 120)) || [G.H.x + d * dx, G.H.y + dy]; return G.AMB.add(u, p[0], p[1], { name, hold: true, noMerge: 1, _evc: 1 }).then(n => { if (n) { n.hold = true; n.face = -d; n.keep = 1; n._evc = 1; n.alpha = 1; YL.push(n); } }).catch(() => {}); })); };
    Q.add({ id: 'c2_x_patrol', ch: 2, title: '河堤的夜', desc: '河童大將說，這幾晚河堤有怪聲。', reward: { exp: 240, gold: 160 },
      giver: { map: BEND, at: 'center', dx: 140, dy: -20, u: null, name: '河童大將', pid: 'kappa_general', need: () => !!F().boss_W_R02_06 && (DN('c2_post') || DN('c2_after')), lines: Lx(...G.LN('c2_x_patrol.1')) },
      steps: [
        { t: 'fn', map: 'W_R02_01', text: '共岸河堤：陪大將守夜', run: (q, done) => { G.MAPFX.go('n'); YT(1).then(() =>
          SAY(G.LN('c2_x_patrol.2'), () => {
            if (!G.MEV || !G.MEV.fight) return done();
            G.MEV.fight('守住河堤', [slime(5), slime(6), Object.assign(slime(5), { elite: '纏符的泥妖', eliteT: 'slime', eliteSub: '黑符燒剩的灰還在動', eliteK: 5 })], () => { YT(1); done(); }); })); } },
        { t: 'look', map: 'W_R02_01', at: 'center', dx: 60, label: '黑灰', text: '共岸河堤：看泥妖散掉的地方', lines: Lx(...G.LN('c2_x_patrol.3'), act(() => { YT(0); })) },
        { t: 'talk', map: BEND, at: 'center', dx: 140, dy: -20, u: null, name: '河童大將', pid: 'kappa_general', text: '河灣小徑：跟大將說', lines: Lx(將('好。今晚算是還了一點。'), flag('c2x_patrol')) }] });
    Q.add({ id: 'c2_x_move', ch: 2, title: '大將的新家', desc: '河看起來安全了。', silent: true, postBoss: true, need: () => DN('c2_x_patrol') && DN('c2_b_mud') && !F().yv_c2_b_mud,
      steps: [{ t: 'talk', map: BEND, at: 'center', dx: 140, dy: -20, u: null, name: '河童大將', pid: 'kappa_general', text: '河灣小徑：河童大將有話要說', lines: Lx(...G.LN('c2_x_move.1'), act(() => { F().yv_c2_b_mud = 1; G.SAVE.markDirty(); G.UI.banner('河童大將', '搬到了妖怪村'); })) }] });
    /* 泥妖：史萊姆調成土黃色（mud 波次與清淤任務） */
    (function hkMud() { if (!G.drawOni || !G.spawnOni) return G.WAIT(hkMud, 80); const d0 = G.drawOni; G.drawOni = function (e) { if (!(e && e.mud)) return d0.apply(this, arguments); const c = G.ctx, f = c.filter; c.filter = 'sepia(1) saturate(1.6) hue-rotate(-12deg) brightness(0.82)'; try { return d0.apply(this, arguments); } finally { c.filter = f; } };
      const so0 = G.spawnOni; G.spawnOni = function (x, y, dl, lv, type) { const e = so0.apply(this, arguments); if (e && type === 'slime' && (SC.id === 'W_R02_01' || SC.id === 'W_R02_02' || SC.id === 'W_R02_04' || SC.id === 'W_R02_05')) e.mud = 1; return e; }; })();
    { const m = Q.by.c2_b_mud; if (m && m.steps[0]) m.steps[0].foes = ['slime']; }
  }

  /* ============================ r3.755.0　第三章追加（台詞稿 2026-12-14_1915_CH3_ADDON_SCRIPT_v1） ============================
   * A c3_x_wed「最後一段路」：後日談・狐嫁後，狐族長者（迎賓廳）→ 迎親小路護送（式神殘黨 2 波）→ 雙燈庭院新娘 → 狐社前庭送嫁
   * B c3_x_trail「不是墨的味道」：後日談後，狐族長者（紅葉狐徑）→ 黑紙的異樣氣息 → 狐火洞窟（沒做「被符迷住的野狐」要打）→ 老野狐 → 鳥居坂黑紙鶴指東北（暗線 trail3）
   * D c3_x_kuzuha「狐族的眼睛」：九尾戰後，狐族長者（狐社前庭）→ 紅葉狐徑點三盞燈＋式神殘火 → 鳥居坂葛葉的話 → 狐社前庭長者給鈴繩
   * 都是支線、不擋主線；葛葉身世（第五章心事）、器（第六章）不提。 */
  { const DN = G.FN.isDone, 葛 = t => say('kuzuha', t);
    const aft3 = () => DN('c3_after'), shk = n => ({ t: ['shikigami', 'kitsunebi'], n });
    const tagE = n => { if (n) { n._evc = 1; n.hold = true; n.noMerge = 1; } return n; };
    const put = (u, dx, dy, name, face) => { const p = G.MEV ? G.MEV.at(dx, dy) : [SC.def.w / 2 + dx, 600 + dy]; return G.AMB ? G.AMB.add(u, p[0], p[1], { name, hold: true, noMerge: 1 }).then(n => { tagE(n); if (n) n.face = face || -1; return n; }) : Promise.resolve(null); };
    const procession = () => Promise.all([put('n_fox_bride', 120, 10, '狐嫁新娘'), put('n_fox_lantern', 230, -20, '提燈的狐'), put('n_fox_lantern', 260, 26, '提燈的狐'), put('n_fox_parasol', 60, -10, '撐傘的侍女'), put('n_t_fox_elder', -60, 20, '狐族長者', 1)]);
    const clearP = L => { for (const n of L || []) if (n && G.AMB) G.AMB.remove(n); };
    const WEDMEM = [{ u: 'n_fox_lantern', name: '提燈的狐', off: -1.05, dy: -19, lamp: 1 }, { u: 'n_fox_lantern', name: '提燈的狐', off: -1.05, dy: 19, lamp: 1 }, { u: 'n_t_fox_elder', name: '狐族長者', pid: 'fox_elder', off: 0, dy: 30, lead: 1 },
      { u: 'n_fox_bride', name: '狐嫁新娘', off: 1, dy: 2 }, { u: 'n_fox_parasol', name: '撐傘的侍女', off: 1.68, dy: -13 }];

    /* ---------- A 最後一段路 ---------- */
    Q.add({ id: 'c3_x_wed', ch: 3, title: '最後一段路', desc: '真新娘找回來了，狐族長者想請你把迎親隊護送到狐社。', reward: { exp: 300, gold: 220 },
      giver: { map: 'W_R03_04', at: 'center', dx: -140, u: 'n_t_fox_elder', name: '狐族長者', pid: 'fox_elder', need: aft3, lines: Lx(...G.LN('c3_x_wed.1')) },
      steps: [
        /* r3.796.0：改成真的護送——迎親隊照隊形從西走到東；黑紙式神兩次伏擊（第二次帶精英），會往隊伍裡擠（356 convoy） */
        { t: 'fn', map: 'W_R03_02', text: '迎親小路：護送迎親隊', run: (q, done) => { if (!G.QSTAGE) return done();
          G.QSTAGE.convoy({ map: 'W_R03_02', path: ['west_arrival', 'center', 'east_arrival'], members: WEDMEM, speed: 0.72, title: '護送迎親隊', sub: '最後一段路，別讓黑紙靠近隊伍', barLabel: '迎親隊安危', failTitle: '迎親隊被打散了',
            sfx: ['fx_foeorb', 'dark', '90,70,110', 0.9],
            ambush: [{ at: 0.3, foes: ['shikigami', 'kitsunebi'], n: 4, title: '黑紙立起來了', sub: '沒散乾淨的式神', dlg: Lx(...G.LN('c3_x_wed.2'))() },
              { at: 0.68, foes: ['shikigami', 'kitsunebi'], n: 5, side: 'front', elite: 1, title: '沒散乾淨的黑紙', sub: '還想混進隊伍' }],
            lines: { start: '走吧。這回讓她好好走完。', wait: '劍士，別走太遠，隊伍跟不上。', low: '燈要滅了！撐住！', end: '……燈一盞都沒熄。' },
            outro: Lx(...G.LN('c3_x_wed.3')) }, done); } },
        { t: 'talk', map: 'W_R03_06', at: 'center', dx: 120, u: 'n_fox_bride', name: '狐嫁新娘', text: '雙燈庭院：和新娘說話', lines: Lx(...G.LN('c3_x_wed.4'),
          () => DN('c3_s2_b') ? G.LN('c3_x_wed.6') : G.LN('c3_x_wed.7'),
          () => DN('c3_s_kota') ? G.LN('c3_x_wed.8') : [],
          ...G.LN('c3_x_wed.5')) },
        /* r3.796.0：迎親隊從前庭入口一路走到鳥居下（不再直接出現在鳥居前），停下後才接送嫁 */
        { t: 'fn', map: 'W_R03_05', text: '狐社前庭：送新娘進狐社', run: (q, done) => (G.QSTAGE ? new Promise(r => { const c = (SC.def.nodes || {}).center || [SC.def.w / 2, 600];
          G.QSTAGE.convoy({ map: 'W_R03_05', path: ['west_arrival', [c[0] - 40, c[1] + 10]], members: WEDMEM, speed: 0.6, stay: 1, title: '送嫁', sub: '陪迎親隊走到狐社', barLabel: '迎親隊',
            lines: { start: '到了。……最後幾步，慢慢走。', wait: '劍士，一起走到鳥居下吧。' } }, r); }) : procession()).then(L => put('n_hanasumi', 300, 40, '花澄').then(h => [L, h])).then(([L, h]) => SAY(Lx(...G.LN('c3_x_wed.9'),
          () => { const v = { long: '（花澄在隊前起舞。最後一步，她回過頭，停了很久。新娘的眼睛紅了。）', smile: '（花澄在隊前起舞。最後一步，她笑著回過頭。新娘也跟著笑了。）', none: '（花澄在隊前起舞。最後一步，她沒有回頭，只把袖子往後揚了一下。狐族長者別過臉去。）' }[G.SAVE.data.flags.c3dance]; return v ? [nar(v)] : null; },
          () => G.SAVE.data.flags.c3dance ? [] : DN('c3_s_dance') ? G.LN('c3_x_wed.11') : G.LN('c3_x_wed.12'),
          ...G.LN('c3_x_wed.10'), flag('c3x_wed'))(), () => { G.STORY.later(120, () => { clearP(L); clearP([h]); }); done(); })) }] });

    /* ---------- B 不是墨的味道（暗線第一步） ---------- */
    const CAVE = 'E03_1';
    Q.add({ id: 'c3_x_trail', ch: 3, title: '不是墨的味道', desc: '假新娘留下的黑紙，到了夜裡會發涼。', reward: { exp: 300, gold: 200 },
      giver: { map: 'W_R03_01', at: 'center', dx: 160, u: 'n_t_fox_elder', name: '狐族長者', pid: 'fox_elder', need: aft3, lines: Lx(...G.LN('c3_x_trail.1')) },
      steps: [
        { t: 'look', map: 'W_R03_01', at: 'center', dx: 60, label: '黑紙', text: '紅葉狐徑：看那片黑紙', lines: Lx(...G.LN('c3_x_trail.2'), () => [say(shiroOn() ? 'shiro' : 'kuzuha', '……稻架那邊。前陣子發瘋的野狐，身上就是這個味道。')], ...G.LN('c3_x_trail.3')) },
        { t: 'fn', map: CAVE, text: '狐火洞窟：找那些野狐', run: (q, done) => { if (DN('c3_s2_a')) return SAY(G.LN('c3_x_trail.4'), done);
          SAY(G.LN('c3_x_trail.5'), () => { if (!G.MEV || !G.MEV.fight) return done();
            G.MEV.fight('打醒野狐', [{ t: ['yokyubi', 'kitsunebi'], n: 5 }, { t: ['yokyubi', 'kitsunebi_ao'], n: 4, elite: '貼著黑符的老野狐', eliteT: 'yokyubi', eliteSub: '還記得回家的路', eliteK: 4 }],
              () => { const qs = G.SAVE.data.qs = G.SAVE.data.qs || {}; if (Q.by.c3_s2_a && !DN('c3_s2_a')) qs.c3_s2_a = { s: Q.by.c3_s2_a.steps.length, k: 0, done: 1 }; G.SAVE.markDirty(); done(); }); }); } },
        { t: 'talk', map: CAVE, at: 'center', dx: 120, u: 'n_a_fox', name: '老野狐', text: '狐火洞窟：問醒過來的老野狐', lines: Lx(...G.LN('c3_x_trail.6')) },
        { t: 'look', map: 'W_R03_07', at: 'center', dx: 40, label: '鳥居上的紙鶴', text: '鳥居坂：鳥居上的黑紙鶴', lines: Lx(...G.LN('c3_x_trail.7'), flag('trail3')) }] });

    /* ---------- D 狐族的眼睛 ---------- */
    Q.add({ id: 'c3_x_kuzuha', ch: 3, title: '狐族的眼睛', desc: '狐族的長老們，不太放心葛葉跟著人類。', reward: { exp: 280, gold: 200 },
      giver: { map: 'W_R03_05', at: 'center', dx: -160, u: 'n_t_fox_elder', name: '狐族長者', pid: 'fox_elder', need: () => DN('c3_post') || DN('c3_after'), lines: Lx(...G.LN('c3_x_kuzuha.1')) },
      steps: [
        { t: 'gather', map: 'W_R03_01', text: '紅葉狐徑：點迎路燈', spots: [
          { at: 'west_arrival', dx: 200, label: '迎路燈', lines: Lx(葛('左邊這盞，是給走夜路的人。')) },
          { at: 'center', label: '迎路燈', lines: Lx(葛('中間這盞，是給迷路的狐狸。')) },
          { at: 'east_arrival', dx: -200, label: '迎路燈', lines: Lx(葛('最後這盞……給還沒想好要不要回家的。')) }] },
        { t: 'fn', map: 'W_R03_01', text: '紅葉狐徑：趕走式神殘火', run: (q, done) => SAY(G.LN('c3_x_kuzuha.2'), () => {
          if (!G.MEV || !G.MEV.fight) return done(); G.MEV.fight('趕走式神殘火', [shk(6)], done); }) },
        { t: 'fn', map: 'W_R03_07', text: '鳥居坂：聽葛葉說話', run: (q, done) => SAY(Lx(...G.LN('c3_x_kuzuha.3')), done) },
        { t: 'talk', map: 'W_R03_05', at: 'center', dx: -160, u: 'n_t_fox_elder', name: '狐族長者', pid: 'fox_elder', text: '狐社前庭：回報狐族長者', lines: Lx(...G.LN('c3_x_kuzuha.4'), flag('c3x_kuzuha')) }] });
  }

  /* ============================ r3.756.0　第四章追加（台詞稿 2026-12-14_2050_CH4_ADDON_SCRIPT_v1） ============================
   * A c4_x_seal「下山的路」（封井）／c4_x_div「雷去了哪裡」（改道）：後日談・雷原後，平八（礦工驛站）；只開符合 c4_well 的那條
   * B c4_x_trail「祈雨的陰陽師」：後日談後，平八（雷原水井）→ 鎮釘的涼 → 巨杉山嶺道摩軍燒籠 → 青苔石坡廢營地 → 車輪痕往炭里（trail4）
   * C c4_x_hayate「雷原的天空」：後日談後，天狗長者（雷原水井）→ 崖道 → 岔峰 → 高原
   * 不提颯的師父（第九章）、工人之後的工作（第七章）；雷只流到雷原自己的夜航台。 */
  { const DN = G.FN.isDone, C = G.FN.choice, 平 = t => say('heihachi', t), 颯 = t => say('hayate', t);
    const aft4 = () => DN('c4_after'), nr = n => ({ t: ['naruikazuchi', 'muraiju'], n });
    const FIGHT = (title, W, done) => (G.MEV && G.MEV.fight ? G.MEV.fight(title, W, done) : done());

    /* ---------- A-1 封井：下山的路 ---------- */
    Q.add({ id: 'c4_x_seal', ch: 4, title: '下山的路', desc: '井封了，工人們要下山。', reward: { exp: 320, gold: 240 },
      giver: { map: 'W_R04_03', at: 'center', dx: 180, u: 'n_p_heihachi', name: '平八', pid: 'heihachi', need: () => aft4() && C('c4_well') === 'seal', lines: Lx(...G.LN('c4_x_seal.1')) },
      steps: [
        { t: 'gather', map: 'W_R04_03', text: '礦工驛站：幫工人收拾', spots: [
          { at: 'west_arrival', dx: 220, label: '鎬頭', lines: Lx(平('這把是我爹傳下來的。……下了山，大概用不上了。')) },
          { at: 'center', dx: -160, label: '繩索', lines: Lx(say('miner', '繩子留著。哪天要蓋房子，綁鷹架也用得到。')) },
          { at: 'east_arrival', dx: -220, label: '平八的行李', lines: Lx(() => DN('c4_s2_b') ? G.LN('c4_x_seal.2') : G.LN('c4_x_seal.3')) }] },
        /* r3.796.0：工人推著行李真的走下崖道；雷獸幼獸攔路兩次（第二次帶精英）；路上隨機落雷預警，隊伍停下等雷打完（356 convoy＋strikes） */
        { t: 'fn', map: 'W_R04_01', text: '運鐵山道：護送工人下山', run: (q, done) => { if (!G.QSTAGE) return done();
          G.QSTAGE.convoy({ map: 'W_R04_01', path: ['east_arrival', 'center', 'west_arrival'], speed: 0.7, title: '護送工人下山', sub: '跟著隊伍走，雷打下來前先停', barLabel: '工人安危', failTitle: '工人們被衝散了', hitOrb: ['b_gd_eqfx', 'fx_thunder_hit'],
            members: [{ u: 'n_p_heihachi', name: '平八', pid: 'heihachi', off: 0, dy: 10, lead: 1 }, { u: 'n_t_human_carrier', name: '礦工', off: 0.6, dy: -16 }, { u: 'n_handcart_porter', name: '推車的礦工', off: 1.15, dy: 18 }, { u: 'n_t_human_carrier', name: '礦工', off: 1.7, dy: -8 }],
            strikes: { every: 300, warn: 66, dmg: 0.08 }, sfx: ['b_gd_eqfx', 'fx_thunder_hit', '255,230,150', 0.8],
            ambush: [{ at: 0.25, foes: ['muraiju', 'naruikazuchi'], n: 4, side: 'front', title: '雷獸幼獸擋在路上', sub: '身上還帶著電', dlg: Lx(...G.LN('c4_x_seal.4'))() },
              { at: 0.65, foes: ['muraiju', 'naruikazuchi'], n: 4, elite: 1, title: '沒地方去的雷獸幼獸', sub: '井封了，雷沒地方放' }],
            lines: { start: '走了。東西抓緊，別回頭。', wait: '蒼真大人！我們跟不上了！', low: '有人被電到了！', strike: '停！前面要打雷了！', end: '……下山了。真的下山了。' },
            outro: Lx(颯('……牠們也是被趕出來的。跟你們一樣。')) }, done); } },
        { t: 'talk', map: 'hub_city', at: 'east_arrival', dx: -160, u: 'n_p_sayuri', name: '小百合', pid: 'sayuri', text: '兩岸城：平八回家', lines: Lx(...G.LN('c4_x_seal.5'), flag('c4x_after')) }] });

    /* ---------- A-2 改道：雷去了哪裡 ---------- */
    Q.add({ id: 'c4_x_div', ch: 4, title: '雷去了哪裡', desc: '礦場開工了，礦石纜車站那邊卻夜夜打雷。', reward: { exp: 320, gold: 240 },
      giver: { map: 'W_R04_03', at: 'center', dx: 180, u: 'n_p_heihachi', name: '平八', pid: 'heihachi', need: () => aft4() && C('c4_well') !== 'seal' && !!C('c4_well'), lines: Lx(...G.LN('c4_x_div.1')) },
      steps: [
        { t: 'talk', map: 'W_R04_04', at: 'center', dx: -120, u: 'n_t_tengu_elder', name: '天狗長者', pid: 'tengu_elder', text: '雷原水井：問天狗長者', lines: Lx(...G.LN('c4_x_div.2')) },
        { t: 'fn', map: 'W_R04_06', text: '礦石纜車站：跟天狗一起守夜', run: (q, done) => { G.MAPFX.go('n'); SAY(Lx(...G.LN('c4_x_div.3')), () =>
          FIGHT('守住纜車站', [nr(5), nr(6), Object.assign(nr(5), { elite: '聚雷的雷妖', eliteT: 'naruikazuchi', eliteSub: '改了道的雷都往牠身上擠', eliteK: 5 })], () => { SAY(G.LN('c4_x_div.4'), done); })); } },
        { t: 'talk', map: 'W_R04_04', at: 'center', dx: -120, u: 'n_t_tengu_elder', name: '天狗長者', pid: 'tengu_elder', text: '雷原水井：回報天狗長者', lines: Lx(...G.LN('c4_x_div.5'), flag('c4x_after')) }] });

    /* ---------- B 祈雨的陰陽師（暗線第二步） ---------- */
    const CAMP = 'E04_2';
    Q.add({ id: 'c4_x_trail', ch: 4, title: '祈雨的陰陽師', desc: '從雷獸身上拔下來的鎮釘，過了好幾天還是涼的。', reward: { exp: 320, gold: 220 },
      giver: { map: 'W_R04_04', at: 'center', dx: 200, u: 'n_p_heihachi', name: '平八', pid: 'heihachi', need: aft4, lines: Lx(...G.LN('c4_x_trail.1')) },
      steps: [
        { t: 'look', map: 'W_R04_04', at: 'center', dx: 260, label: '鎮釘', text: '雷原水井：看那根鎮釘', lines: Lx(() => F().trail3 ? G.LN('c4_x_trail.2')
          : [...G.LN('c4_x_trail.3'), say(shiroOn() ? 'shiro' : 'hayate', '……是妖氣。被硬抽出來的那種。')], 颯('祈雨的陰陽師往巨杉山嶺走？那條路我熟。跟我來。')) },
        { t: 'fn', map: 'Q_mountain_cedar', text: '巨杉山嶺：追上燒東西的人', run: (q, done) => SAY(Lx(...G.LN('c4_x_trail.4')), () =>
          FIGHT('別讓他們燒完', [{ t: ['doma_spear_soldier', 'doma_shield_soldier'], n: 4 }, { t: ['doma_spear_soldier', 'doma_shield_soldier'], n: 5 }, { t: ['doma_spear_soldier', 'doma_shield_soldier'], n: 4, elite: '拆籠的道摩軍', eliteT: 'doma_spear_soldier', eliteSub: '把能燒的都燒了', eliteK: 4 }],
            () => SAY(G.LN('c4_x_trail.5'), done))) },
        { t: 'gather', map: CAMP, text: '青苔石坡：搜廢營地', spots: [
          { at: 'center', dx: -260, label: '空籠子', lines: Lx(...G.LN('c4_x_trail.6')) },
          { at: 'center', label: '封符', lines: Lx(...G.LN('c4_x_trail.7')) },
          { at: 'center', dx: 260, label: '石頭後面', lines: Lx(...G.LN('c4_x_trail.8')) }] },
        { t: 'look', map: CAMP, at: 'east_arrival', dx: -200, label: '車輪痕', text: '青苔石坡：營地後面的痕跡', lines: Lx(...G.LN('c4_x_trail.9'), flag('trail4')) }] });

    /* ---------- C 雷原的天空 ---------- */
    Q.add({ id: 'c4_x_hayate', ch: 4, title: '雷原的天空', desc: '雷脈穩了。天狗長者想看颯能不能再飛過雷原。', reward: { exp: 300, gold: 200 },
      giver: { map: 'W_R04_04', at: 'center', dx: -120, u: 'n_t_tengu_elder', name: '天狗長者', pid: 'tengu_elder', need: () => aft4() && !Q.active('c4_x_div'), lines: Lx(...G.LN('c4_x_hayate.1')) },
      steps: [
        { t: 'fn', map: 'W_R04_01', text: '運鐵山道：颯在天上報路', run: (q, done) => SAY(Lx(...G.LN('c4_x_hayate.2')), () => FIGHT('颯在天上報路', [nr(6)], done)) },
        { t: 'fn', map: 'W_R04_02', text: '避雷長廊：颯停在岩頂', run: (q, done) => SAY(Lx(...G.LN('c4_x_hayate.3')), done) },
        { t: 'fn', map: 'W_R04_05', text: '雷鳴高原：看颯飛上去', run: (q, done) => SAY(Lx(...G.LN('c4_x_hayate.4'), flag('c4x_hayate')), done) }] });
  }

  /* ============================ r3.757.0　第五章追加（台詞稿 2026-12-14_2200_CH5_ADDON_SCRIPT_v1） ============================
   * A c5_x_seat_t「留給鬼族的位置」（說真話）／c5_x_seat_s「牢裡的湯」（頂罪）：後日談・火祭後，冬乃
   * B c5_x_trail「黑燈籠的客人」：後日談後，茶屋婆婆 → 苔石坂冥火燈＋道摩軍 → 茶屋（籠車往北過松並木）→ 砂狐（炭灰調墨）（trail5）
   * C c5_x_coal「鬼族的炭」：後日談＋鬼王戰後，權六 → 工匠坡野盜 → 共灶冬乃收炭
   * 不演人和鬼同桌吃飯（第十二章結局）；權太只演到探監。 */
  { const DN = G.FN.isDone, C = G.FN.choice;
    const COALMEM = [{ u: 'n_t_oni_veteran', name: '鬼鍛冶權六', pid: 'gonroku', off: 0, dy: 8, lead: 1 }, { u: 'n_handcart_porter', name: '推炭車的', off: 0.75, dy: -10 }, { u: 'n_t_human_carrier', name: '挑炭的', off: 1.4, dy: 14 }],
      clearP = L => { for (const n of L || []) if (n && G.AMB) G.AMB.remove(n); };   /* r3.796.0：炭車護送隊 */
    const aft5 = () => DN('c5_after'), truth = () => C('c5_truth') === 'truth', silence = () => C('c5_truth') === 'silence';
    const FIGHT = (title, W, done) => (G.MEV && G.MEV.fight ? G.MEV.fight(title, W, done) : done());
    const inP = id => ((G.PARTY && G.PARTY.slots ? G.PARTY.slots() : []) || []).includes(id);

    /* ---------- A-1 說真話：留給鬼族的位置 ---------- */
    Q.add({ id: 'c5_x_seat_t', ch: 5, title: '留給鬼族的位置', desc: '共灶前留了位置，三天沒有鬼族的人來坐。', reward: { exp: 340, gold: 260 },
      giver: { map: 'W_R05_01', at: 'center', dx: -200, u: 'n_fuyuno', name: '冬乃', pid: 'fuyuno', need: () => aft5() && truth(), lines: Lx(...G.LN('c5_x_seat_t.1')) },
      steps: [
        { t: 'talk', map: 'W_R05_05', at: 'center', dx: 200, u: 'n_oni_keeper', name: '權太', pid: 'oni_keeper', text: '炭里長屋：問權太', lines: Lx(...G.LN('c5_x_seat_t.2')) },
        { t: 'talk', map: 'W_R05_07', at: 'center', dx: 160, u: 'n_t_oni_veteran', name: '鬼鍛冶權六', pid: 'gonroku', text: '山門古鳥居：問權六', lines: Lx(...G.LN('c5_x_seat_t.3')) },
        { t: 'fn', map: 'W_R05_01', text: '炭里大街：灶前的位置', run: (q, done) => SAY(Lx(...G.LN('c5_x_seat_t.4'), flag('c5x_seat')), done) }] });

    /* ---------- A-2 頂罪：牢裡的湯 ---------- */
    Q.add({ id: 'c5_x_seat_s', ch: 5, title: '牢裡的湯', desc: '冬乃煮了一碗湯，想送到牢裡。', reward: { exp: 340, gold: 200 },
      giver: { map: 'W_R05_01', at: 'center', dx: -200, u: 'n_fuyuno', name: '冬乃', pid: 'fuyuno', need: () => aft5() && silence(), lines: Lx(...G.LN('c5_x_seat_s.1')) },
      steps: [
        { t: 'talk', map: 'hub_city', at: 'gate', dx: 60, u: 'n_t_human_guard', name: '巡檢孫六', pid: 'magoroku', text: '兩岸城：請孫六讓你見權太', lines: Lx(...G.LN('c5_x_seat_s.2')) },
        { t: 'fn', map: 'hub_city', text: '兩岸城：奉行所後面的牢房', run: (q, done) => SAY(Lx(...G.LN('c5_x_seat_s.3'), () => inP('kuzuha') ? G.LN('c5_x_seat_s.4') : []), done) },
        { t: 'talk', map: 'W_R05_01', at: 'center', dx: -200, u: 'n_fuyuno', name: '冬乃', pid: 'fuyuno', text: '炭里大街：回報冬乃', lines: Lx(...G.LN('c5_x_seat_s.5'), flag('c5x_seat')) }] });

    /* ---------- B 黑燈籠的客人（暗線第三步） ---------- */
    Q.add({ id: 'c5_x_trail', ch: 5, title: '黑燈籠的客人', desc: '茶屋婆婆說，那天的黑燈籠客人掉了一盞燈。', reward: { exp: 340, gold: 240 },
      giver: { map: 'Q_post_hakone', at: 'center', dx: -160, u: 'n_p_otoku', name: '茶屋婆婆', pid: 'teahouse_granny', need: aft5, lines: Lx(...G.LN('c5_x_trail.1')) },
      steps: [
        { t: 'look', map: 'Q_road_moss', at: 'center', dx: 120, label: '黑燈籠', text: '青苔石坡：找那盞燈', lines: Lx(nar('（石縫裡卡著一盞黑燈籠。燈芯上的火是青黑色的，一點熱氣都沒有。）'),
          () => (F().trail3 || F().trail4) ? G.LN('c5_x_trail.2') : [...G.LN('c5_x_trail.3'), say(shiroOn() ? 'shiro' : 'xue', shiroOn() ? '……是妖氣。被硬抽出來，關在燈裡燒。' : '……像是把什麼東西的力氣，關在裡面燒。')],
          () => inP('kuzuha') ? G.LN('c5_x_trail.4') : []) },
        { t: 'fn', map: 'Q_road_moss', text: '青苔石坡：回來找燈的人', run: (q, done) => SAY(Lx(...G.LN('c5_x_trail.5')), () =>
          FIGHT('回來找燈的人', [{ t: ['doma_spear_soldier', 'doma_shield_soldier'], n: 5 }, { t: ['doma_spear_soldier', 'doma_archer'], n: 4, elite: '提燈的術士', eliteT: 'doma_ritualist', eliteSub: '燈裡燒的不是油', eliteK: 4 }], done)) },
        { t: 'talk', map: 'Q_post_hakone', at: 'center', dx: -160, u: 'n_p_otoku', name: '茶屋婆婆', pid: 'teahouse_granny', text: '茶屋：再問婆婆', lines: Lx(...G.LN('c5_x_trail.6')) },
        { t: 'talk', map: 'hub_city', at: 'center', dx: 200, u: 'n_sagitsune', name: '砂狐', pid: 'sagitsune', text: '兩岸城：問砂狐炭灰的事', lines: Lx(...G.LN('c5_x_trail.7'), flag('trail5')) }] });

    /* ---------- C 鬼族的炭 ---------- */
    Q.add({ id: 'c5_x_coal', ch: 5, title: '鬼族的炭', desc: '鬼王讓鬼族第一次把炭送下山。', reward: { exp: 320, gold: 260 },
      giver: { map: 'W_R05_07', at: 'center', dx: 160, u: 'n_t_oni_veteran', name: '鬼鍛冶權六', pid: 'gonroku', need: () => aft5() && (DN('c5_post') || DN('c5_after')) && !Q.active('c5_x_seat_t'),
        lines: Lx(...G.LN('c5_x_coal.1'),
          () => truth() ? G.LN('c5_x_coal.2') : G.LN('c5_x_coal.3')) },
      steps: [
        /* r3.796.0：炭車真的走下坡（權六帶頭、推車的跟著）；野盜從兩側、前方分兩次搶炭；到炭里時隊伍從村口走進來停在灶前（356 convoy） */
        { t: 'fn', map: 'W_R05_06', text: '工匠坡：護送炭車', run: (q, done) => { if (!G.QSTAGE) return done();
          G.QSTAGE.convoy({ map: 'W_R05_06', path: ['east_arrival', 'center', 'west_arrival'], members: COALMEM, speed: 0.62, title: '護送炭車', sub: '炭車走得慢，跟緊', barLabel: '炭車安危', failTitle: '炭車被搶了', hitOrb: ['x2_core', 'fx_dust'],
            ambush: [{ at: 0.3, foes: ['sanzoku', 'bandit_knife'], n: 4, title: '野盜！', sub: '要搶鬼族的炭', dlg: Lx(...G.LN('c5_x_coal.4'))() },
              { at: 0.68, foes: ['bandit_axe', 'bandit_knife'], n: 4, side: 'front', elite: 1, title: '搶炭的頭子', sub: '專搶鬼族的貨' }],
            lines: { start: '走。炭車慢，別催。', wait: '人類，跟上。車停著是靶。', low: '車輪被砍了一刀！', end: '……過了坡，就是炭里。' } }, done); } },
        { t: 'fn', map: 'W_R05_01', text: '炭里大街：把炭送到', run: (q, done) => (G.QSTAGE ? new Promise(r => { const c = (SC.def.nodes || {}).center || [836, 722];
          G.QSTAGE.convoy({ map: 'W_R05_01', path: ['east_arrival', [c[0] + 160, c[1]]], members: COALMEM, speed: 0.55, stay: 1, title: '把炭送到', sub: '炭車進村了', barLabel: '炭車', lines: { start: '……到了。' } }, r); }) : Promise.resolve([])).then(L => SAY(Lx(...G.LN('c5_x_coal.5'),
          () => truth() ? G.LN('c5_x_coal.7') : G.LN('c5_x_coal.8'),
          ...G.LN('c5_x_coal.6'), flag('c5x_coal'))(), () => { G.STORY.later(120, () => clearP(L)); done(); })) }] });
  }

  /* ============================ r3.758.0　第六章追加（台詞稿 2026-12-14_2235_CH6_ADDON_SCRIPT_v1） ============================
   * A c6_x_seki「關宿的路」：後日談・古約後，關宿掌櫃 → 杉林古道剿山賊（3 波＋精英）→ 松並木道摩軍殘黨 → 關宿吃飯
   * B c6_x_trail「山崩前的籠車」：後日談後，太吉（兩岸城）→ 松並木三處 → 道摩軍收拾痕跡 → 太吉：往北霧很重的山谷（trail6）
   * E 須佐之男「大蛇從哪裡來」：搬進妖怪村就有；妖怪村裡他腳邊的名牌，第一次完整版（susa_abyss）、之後短版 */
  { const DN = G.FN.isDone;
    const aft6 = () => DN('c6_after'), FIGHT = (title, W, done) => (G.MEV && G.MEV.fight ? G.MEV.fight(title, W, done) : done());
    const inP = id => ((G.PARTY && G.PARTY.slots ? G.PARTY.slots() : []) || []).includes(id), anyTrail = () => !!(F().trail3 || F().trail4 || F().trail5);
    const band = n => ({ t: ['sanzoku', 'bandit_knife', 'bandit_axe'], n });

    /* ---------- A 關宿的路 ---------- */
    /* 掌櫃帶路：古道、松林一路跟著 */
    (function reg() { if (!(G.QSTAGE && G.QSTAGE.mate)) return G.WAIT(reg, 60); G.QSTAGE.mate({ name: '旅籠的掌櫃', pid: 'innkeeper', u: 'n_t_human_carrier', maps: ['Q_road_cedar', 'Q_road_pine'], when: () => Q.active('c6_x_seki') && ((G.SAVE.data.qs.c6_x_seki || {}).s || 0) < 2 }); })();
    Q.add({ id: 'c6_x_seki', ch: 6, title: '關宿的路', desc: '山崩以後，山賊趁亂在古道上搶旅人。', reward: { exp: 380, gold: 300 },
      giver: { map: 'Q_post_seki', at: 'center', dx: -120, u: 'n_t_human_carrier', name: '旅籠的掌櫃', pid: 'innkeeper', need: aft6, lines: Lx(...G.LN('c6_x_seki.1')) },
      steps: [
        { t: 'fn', map: 'Q_road_cedar', text: '杉林古道：剿山賊', run: (q, done) => SAY(Lx(...G.LN('c6_x_seki.2')), () =>
          FIGHT('剿滅山賊', [band(5), band(6), Object.assign(band(5), { elite: '古道的山賊頭', eliteT: 'bandit_leader', eliteSub: '趁山崩搶旅人的', eliteK: 5 })], () => SAY(G.LN('c6_x_seki.3'), done))) },
        { t: 'fn', map: 'Q_road_pine', text: '東海道松林：回程', run: (q, done) => SAY(Lx(...G.LN('c6_x_seki.4')), () =>
          FIGHT('別讓他們埋符', [{ t: ['doma_spear_soldier', 'doma_archer'], n: 4 }, { t: ['doma_spear_soldier', 'doma_archer'], n: 5 }, { t: ['doma_spear_soldier', 'doma_archer'], n: 4, elite: '埋符的道摩軍', eliteT: 'doma_ritualist', eliteSub: '又想讓山崩', eliteK: 4 }],
            () => SAY(G.LN('c6_x_seki.5'), done))) },
        { t: 'fn', map: 'Q_post_seki', text: '關宿：路通了', run: (q, done) => SAY(Lx(...G.LN('c6_x_seki.6'), flag('c6x_seki')), done) }] });

    /* ---------- B 山崩前的籠車（暗線第四步） ---------- */
    Q.add({ id: 'c6_x_trail', ch: 6, title: '山崩前的籠車', desc: '太吉想起，山崩那天早上看見了一輛車。', reward: { exp: 360, gold: 260 },
      giver: { map: 'hub_city', at: 'center', dx: -220, u: 'n_t_human_carrier', name: '挑夫太吉', pid: 'takichi', need: aft6, lines: Lx(...G.LN('c6_x_trail.1'),
        () => F().trail5 ? G.LN('c6_x_trail.2') : []) },
      steps: [
        { t: 'gather', map: 'Q_road_pine', text: '東海道松林：找車的痕跡', spots: [
          { at: 'center', dx: -260, label: '壓壞的車輪', lines: Lx(nar('（土堆底下，露出半個壓壞的車輪。輪軸上纏著幾圈黑繩。）')) },
          { at: 'center', label: '斷掉的封繩', lines: Lx(nar('（斷掉的封繩上貼著一小片符紙。一碰，指尖就涼了。）'), () => anyTrail() ? G.LN('c6_x_trail.3') : [...G.LN('c6_x_trail.4'), say(shiroOn() ? 'shiro' : 'xue', shiroOn() ? '……是被抽出來的妖氣。' : '……像是什麼東西的力氣，被抽出來了。')]) },
          { at: 'center', dx: 260, label: '車痕', lines: Lx(nar('（山崩沒蓋到的地方，車痕還在，一路往北。）')) }] },
        { t: 'fn', map: 'Q_road_pine', text: '東海道松林：回來收拾痕跡的人', run: (q, done) => SAY(Lx(...G.LN('c6_x_trail.5')), () =>
          FIGHT('回來收拾痕跡的人', [{ t: ['doma_shield_soldier', 'doma_spear_soldier'], n: 5 }, { t: ['doma_shield_soldier', 'doma_spear_soldier'], n: 5 }], done)) },
        { t: 'talk', map: 'hub_city', at: 'center', dx: -220, u: 'n_t_human_carrier', name: '挑夫太吉', pid: 'takichi', text: '兩岸城：告訴太吉', lines: Lx(...G.LN('c6_x_trail.6'), () => anyTrail() ? G.LN('c6_x_trail.8') : G.LN('c6_x_trail.9'), ...G.LN('c6_x_trail.7'), flag('trail6')) }] });

    /* ---------- E 大蛇從哪裡來（須佐之男・妖怪村） ---------- */
    const SUSA = () => [...G.LN('292_main_more.10'),
      ...(shiroOn() ? G.LN('292_main_more.12') : []),
      ...G.LN('292_main_more.11'),
      ...(inP('hayate') ? G.LN('292_main_more.13') : []), ...(inP('kuzuha') ? G.LN('292_main_more.14') : []),
      act(() => { F().susa_abyss = 1; G.SAVE.markDirty(); })];
    const SUSA2 = () => G.LN('292_main_more.15');
    /* 須佐之男的頭目選單（294）多一項「大蛇從哪裡來」：不另開對話點，避免跟 294 的選單搶 */
    G.YMX = G.YMX || {}; G.YMX['須佐之男'] = () => F().yv_c6_b_sword ? [{ label: '大蛇從哪裡來', then: [act(() => G.STORY.later(2, () => SAY(F().susa_abyss ? SUSA2() : SUSA())))] }] : [];
  }

  /* ============================ 第八章追加（r3.759.0）============================
   * c8_x_cave「瀑布後的山洞」：後日談・宴盟後，紅葉茶屋酒醒的醉鬼 → 祕境・霧中瀑布找入口 → 岩屋（任務專用圖，底圖＝瀑布後的山洞）3 波＋封符術士
   *   → 調查舊籠／舊木牌／新籠 → 老河童：以前「取一分，放」、這一兩年「取至盡」；吸乾的被帶去充滿迷霧的深谷（trail_cave、trail8）
   *   台詞依 2026-12-14_2325_CH8_ADDON_SCRIPT_v1。白丸不接「戴烏帽的」。
   */
  { const DN = G.FN.isDone;
    const inP = id => ((G.PARTY && G.PARTY.slots ? G.PARTY.slots() : []) || []).includes(id), t6 = () => !!F().trail6, tr = () => !!(F().trail3 || F().trail4 || F().trail5 || F().trail6);
    const FIGHT = (title, W, done) => (G.MEV && G.MEV.fight ? G.MEV.fight(title, W, done) : done());
    const XV = 'Q_XCAVE', XVB = 'X_HIDE2B', XA = 'E08_2';
    const goCave = () => G.STORY.later(20, () => { if (!SC.trans) SC.trans = { t: 0, to: XV, at: null }; });
    Q.add({ id: 'c8_x_cave', ch: 8, title: '瀑布後的山洞', desc: '酒醒的醉鬼說，那晚在瀑布後面看見一排籠子。', reward: { exp: 460, gold: 340 },
      giver: { map: 'W_R08_03', at: 'center', dx: 140, u: 'n_t_oni_veteran', name: '酒醒的醉鬼', pid: null, need: () => DN('c8_after'), lines: Lx(() => DN('c8_s2_a') ? G.LN('c8_x_cave.2') : G.LN('c8_x_cave.3'),
        ...G.LN('c8_x_cave.1'), () => t6() ? G.LN('c8_x_cave.4') : G.LN('c8_x_cave.5'),
        () => inP('ibaraki') ? G.LN('c8_x_cave.6') : []) },
      steps: [
        { t: 'look', map: XA, at: 'center', dx: 520, label: '石壁後的水聲', text: '霧中瀑布：找瀑布後面的入口', lines: Lx(...G.LN('c8_x_cave.7'), () => t6() ? G.LN('c8_x_cave.9') : [],
          ...G.LN('c8_x_cave.8'), () => inP('kuzuha') ? (tr() ? G.LN('c8_x_cave.10') : G.LN('c8_x_cave.11')) : [], act(goCave)) },
        { t: 'fn', map: XV, text: '山洞：擊退看守', run: (q, done) => SAY(G.LN('c8_x_cave.12'), () =>
          /* r3.843.0：第二波以前先決定救人還是搶木牌，兩邊最後都救得到人 */
          FIGHT('擊退山洞的看守', [{ t: ['doma_spear_soldier', 'doma_archer'], n: 5 }], () => { const rest = L => SAY(L, () => FIGHT('擊退山洞的看守', [{ t: ['doma_shield_soldier', 'doma_spear_soldier', 'doma_archer'], n: 6 },
            { t: ['doma_shield_soldier', 'doma_archer'], n: 5, elite: '封符術士', eliteT: 'doma_ritualist', eliteSub: '玄朔大人的符，不准碰', eliteK: 4 }], () => SAY(G.LN('c8_x_cave.13'), done))); let v = 0;
            G.DLG.start([...G.LN('c8_x_cave.14'), { choice: [{ label: '先開籠子', then: [act(() => { v = 1; })] }, { label: '先搶下木牌', then: [act(() => { v = 2; })] }] }], () => rest(v === 1 ? G.LN('c8_x_cave.15') : G.LN('c8_x_cave.16'))); })) },
        { t: 'gather', map: XV, text: '山洞：調查籠子', spots: [
          { at: [1380, 600], label: '最裡面的舊籠', lines: Lx(...G.LN('c8_x_cave.17')) },
          { at: [980, 560], label: '石壁上的舊木牌', lines: Lx(...G.LN('c8_x_cave.18')) },
          { at: [520, 640], label: '新籠與新木牌', lines: Lx(...G.LN('c8_x_cave.19'),
            () => inP('shion') ? G.LN('c8_x_cave.21') : [], ...G.LN('c8_x_cave.20')) }] },
        { t: 'talk', map: XV, at: 'center', dx: 260, dy: -30, u: 'n_t_kappa_mentor', name: '老河童', pid: null, text: '山洞：跟老河童說話', lines: Lx(...G.LN('c8_x_cave.22'), () => inP('ibaraki') ? G.LN('c8_x_cave.23') : [], flag('trail8'), flag('trail_cave')) }] });
    /* 岩屋（任務專用圖：用祕境「瀑布後的山洞」的圖與可走範圍；不出一般怪；西邊出口回霧中瀑布 E08_2） */
    function regXV() { if (!G.D || !G.D.scenes) return false; const S = G.D.scenes, b = S[XVB]; if (!b || !S[XA]) return false; if (S[XV]) return true;
      const st = (b.start || [70, 560]).slice(), back = (S[XA].nodes && S[XA].nodes.center) || [836, 610];
      S[XV] = Object.assign({}, b, { name: '瀑布後的山洞', nodes: Object.assign({}, b.nodes || {}), start: st, explore: 0, hidden: 0, quest: 1, safe: true, town: false, lv: (G.WORLD && G.WORLD.meta[XA] && G.WORLD.meta[XA].lv) || 64, spawn: null, foes: [],
        portals: [{ id: 'west', to: XA, line: [[24, st[1] - 70], [24, st[1] + 70]], arrival: back }] });
      if (G.WORLD) G.WORLD.meta[XV] = { ch: 8, quest: 1, safe: true, lv: S[XV].lv, spawn: [0, 0], foes: [], mats: [], region: 'wind' };
      const M = G.WALK && G.WALK.M; if (M && M[XVB]) { M[XV] = Object.assign({}, M[XVB], { portals: {} }); try { G.WALK.apply(XV); } catch (e) {} }
      if (G.EXPLORE && G.EXPLORE.IMG) G.EXPLORE.IMG[XV] = G.EXPLORE.IMG[XVB] || XVB;
      if (G.MAPFX && G.MAPFX.TAB && G.MAPFX.TAB[XVB]) G.MAPFX.TAB[XV] = G.MAPFX.TAB[XVB]; return true; }
    (function rg() { let ok = false; try { ok = regXV(); } catch (e) { ok = false; } if (!ok) setTimeout(rg, 300); })();
    /* 霧中瀑布：找到入口以後（第 2 步起）可以再進山洞；山洞在還沒輪到時只是空洞 */
    (function hkXV() { if (!G.STORY || !G.STORY.onEnter || !G.HUB) return G.WAIT(hkXV, 80); const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = en0.apply(this, arguments);
      G.STORY.later(45, () => { if (SC.id !== id || id !== XA) return; const s = (G.SAVE.data.qs || {}).c8_x_cave; if (!s || s.done || !(s.s >= 1)) return;
        const n = SC.def.nodes || {}, p = n.center || [836, 610]; G.HUB.marks = G.HUB.marks.filter(m => m.id !== 'xcave_door');
        G.HUB.marks.push({ id: 'xcave_door', x: p[0] + 520, y: p[1] - 10, label: '水簾後的洞口', kind: 'look', main: false, run: () => { SC.trans = { t: 0, to: XV, at: null }; } }); });
      if (id === XV && !(((G.SAVE.data.qs || {}).c8_x_cave || {}).s >= 1)) G.STORY.later(30, () => { if (SC.id === XV) SAY(G.LN('292_main_more.16')); });
      return r; }; })();
  }

  /* ============================ 結局之後：夥伴回到各自的地方 ============================ */
  const after = () => Q.isDone('c12_end');
  const PN = { shiro: '白丸', shion: '汐音', kuzuha: '葛葉', hayate: '颯', ibaraki: '茨木童子', yorimitsu: '源賴光', takemikazuchi: '建御雷', enno: '役小角' };
  const joined = id => id === 'shiro' ? !!F().shiroJoin : !!F()['join_' + id];
  const HOME = {
    shiro: ['hub_shrine', 'xue_stand', -90, 20, G.LN('292_main_more.17'),
      ['今天有三個人來參拜。一個人掉了飯糰。', '拜殿的燈，我每天晚上都看著。', '鼻子說，明天會下雨。']],
    shion: ['W_R02_01', 'center', 0, 30, G.LN('292_main_more.18'),
      ['今天的水很清。', '東村的阿春，教我唱一首插秧的歌。', '海那邊的珊瑚，聽說也長回來了。']],
    kuzuha: ['W_R03_05', 'center', 60, 20, G.LN('292_main_more.19'),
      ['今天只燒焦了兩張符！', '花澄姐姐的孩子，會叫我「葛葉姐姐」了。', '鳥居一共有一百二十三座。我數過。']],
    hayate: ['W_R04_04', 'center', 80, 20, G.LN('292_main_more.20'),
      ['北邊的山路崩了一段，已經通報。', '……天上很安靜。', '雷獸的孩子，會跟著我飛一段。']],
    ibaraki: ['T_akebi', 'center', 0, 0, G.LN('292_main_more.21'),
      ['市集上的人類小孩，不怕我了。……有點不習慣。', '酒的事，別跟酒吞說。', '人類的糰子，還不錯。']],
    yorimitsu: ['hub_city', 'center', 160, 40, G.LN('292_main_more.22'),
      ['今天教了十二個孩子。三個哭了。', '鬼族的鍛冶，刀打得比人類好。……不能說出去。', '城門外的路，修到第三里了。']],
    takemikazuchi: ['hub_mountain', 'stone_stand', -120, 40, G.LN('292_main_more.23'),
      ['……熱茶。', '風向變了。', '……嗯。']],
    enno: ['Q_mountain_cedar', 'center', 0, 20, G.LN('292_main_more.24'),
      ['前鬼又偷吃了供品。', '霧裡的歌，第三段我記住了！', '後鬼說想你。……是真的喔。']] };
  const atOf = (id, H) => { const d = SC.def, n = d.nodes || {}, b = n[H[1]] || n.center || d.start || [d.w / 2, d.h * 0.66]; return (SC.snap && SC.snap(b[0] + H[2], b[1] + H[3], 'walk', 200)) || [b[0] + H[2], b[1] + H[3]]; };
  const slots = () => (G.PARTY && G.PARTY.slots ? G.PARTY.slots() : []);
  const here = id => { const H = HOME[id]; return after() && !!F().post_bye && H && SC.id === H[0] && joined(id) && !slots().includes(id); };
  const ci = {};
  function joinParty(id) { const s = slots(), e = s.indexOf(null);
    const put = i => { G.PARTY.setSlot(i, id); F()['post_back_' + id] = 1; G.SAVE.markDirty(); G.UI.toast(PN[id] + ' 回到隊伍了'); };   /* r3.557：找回來之後，夥伴頁可以自由編隊 */
    if (e >= 0) { put(e); return; }
    G.DLG.start([...G.LN('292_main_more.25'), { choice: s.map((o, i) => ({ label: '換下' + (PN[o] || o), then: [{ do: () => put(i) }] })).concat([{ label: '算了', then: [] }]) }]); }
  function talk(id) { const H = HOME[id], f = F(), k = 'post_' + id;
    const menu = () => G.HEART && G.HEART.stayTalk ? G.HEART.stayTalk(id, H[5][(ci[id] = ((ci[id] || 0) + 1)) % H[5].length]) : G.DLG.start([say(id, H[5][(ci[id] = ((ci[id] || 0) + 1)) % H[5].length]), { choice: [{ label: '一起走吧', then: [{ do: () => G.STORY.later(6, () => joinParty(id)) }] }, { label: '再見', then: [] }] }]);
    if (!f[k]) G.DLG.start(H[4], () => { f[k] = 1; G.SAVE.markDirty(); menu(); }); else menu(); }
  /* 畫：自己畫（夥伴圖，大小照出戰時的比例） */
  const DR = {};
  function drawC(id) { const D = G.PARTY && G.PARTY.DEF && G.PARTY.DEF[id]; if (!D) return; const key = D.unit({ id }), u = A.get(key); if (!u) { Promise.resolve(A.load(key)).catch(() => {}); return; }
    const p = DR[id]; if (!p) return; const c = u.act.idle || u.act[(D.pre || '') + 'idle'] || u.act[Object.keys(u.act).find(n => /idle/.test(n)) || Object.keys(u.act)[0]]; if (!c) return;
    const s = SC.depth(p[1]), r = (D.ratio || 1) * HH() * s / (D.refH ? D.refH({ id }) : (u.refH || 130)), fr = A.frameAt(c, G.t * TK + p[0] * 5) || c.f[0];
    const ctx = G.ctx; if (G.shE) G.shE(ctx, p[0], p[1], HH() * 0.22 * s, HH() * 0.07 * s, null, .22);
    A.draw(u, fr, p[0], p[1], r, (G.H.x < p[0]) !== (!!D.flip !== (id === 'ibaraki')), 1); }   /* 面向主角（跟出戰時同一套翻轉規則） */
  (function hk() { const O = G.OCC; if (!O || !O.add) return G.WAIT(hk, 80); const oa = O.add.bind(O);
    O.add = function (L) { oa(L); for (const id in HOME) if (DR[id] && here(id)) L.push({ y: DR[id][1], oc: { fn: () => drawC(id) } }); }; })();
  let lastMap = null;
  setInterval(() => { try { const HB = G.HUB; if (!HB || !HB.marks || SC.trans) return; if (lastMap !== SC.id) { lastMap = SC.id; for (const k in DR) delete DR[k]; }
      for (const id in HOME) { const mid = 'postc_' + id, has = HB.marks.find(m => m.id === mid), ok = here(id);
        if (!ok) { if (has) HB.marks = HB.marks.filter(m => m !== has); delete DR[id]; continue; }
        if (!DR[id]) DR[id] = atOf(id, HOME[id]);
        if (!has) HB.marks.push({ id: mid, x: DR[id][0], y: DR[id][1], label: PN[id], pid: id, kind: 'talk', main: false, lh: 1.2, run: () => talk(id) }); } } catch (x) {} }, 400);
  /* 對話時舞台不另外生這位夥伴 */
  (function hs() { if (!G.STAGEHERE) return G.WAIT(hs, 200); const s0 = G.STAGEHERE; G.STAGEHERE = () => { const L = s0(); for (const id in HOME) if (DR[id] && here(id)) L.push(PN[id]); return L; }; })();

  /* ============================ 結局之後：主要人物的近況 ============================ */
  const NEWS = G.DATA['292_main_more'].NEWS;
  /* r3.753.0：近況依選擇變化——權太下落（說真話/補登出獄/死在牢裡）、雷原井封或改道 */
  try { const QQ = G.QST, gon = () => QQ.choice('c5_truth') === 'truth' ? 'free' : QQ.isDone('c6_s_record') ? 'out' : 'dead';
    Object.defineProperty(NEWS.孫六, 2, { get: () => gon() === 'free' ? '……權太的事，我一直想跟他道歉。後來道過了。他請我喝了酒。' : gon() === 'out' ? '……權太出獄那天，我去牢門口等他。他沒罵我，只叫我以後查案查仔細一點。' : '……權太的事，我每年都去他的墳前站一下。道歉這種話，已經來不及說了。', configurable: true });
    Object.defineProperty(NEWS.天狗長者, 0, { get: () => QQ.choice('c4_well') === 'divert' ? '雷原的雷脈改道以後，礦場還開著。雷，現在都往山頂引。' : '雷原的井封得很好。雷，現在只打在山頂上。', configurable: true }); } catch (e) {}
  const ALIAS = { 巡檢孫六: '孫六', 鬼鍛冶權六: '權六', 綾小路景綱: '景綱', '傳送役・時雨': '時雨', 碼頭的河童大將: '河童大將' };
  const nkey = s => { const t = String(s || '').replace(/^[◇談・\s]+/, ''); return NEWS[t] ? t : ALIAS[t] || null; };
  const ni = {};
  const news = k => G.DLG.start([say(k, NEWS[k][(ni[k] = ((ni[k] === undefined ? -1 : ni[k]) + 1)) % NEWS[k].length])]);
  const menu2 = (k, r0) => G.DLG.start([{ choice: [{ label: '近況', then: [{ do: () => G.STORY.later(4, () => news(k)) }] }, { label: '聊聊', then: [{ do: () => G.STORY.later(4, () => r0 && r0()) }] }, { label: '離開', then: [] }] }]);
  setInterval(() => { try { if (!after() || SC.trans) return; const HB = G.HUB;
      for (const m of (HB && HB.marks) || []) { if (m._nw || m.q || /^postc_/.test(m.id || '')) continue; const k = nkey(m.label); if (!k || !m.run) continue; const r0 = m.run; m._nw = 1; m.run = () => menu2(k, r0); }
      const QN = new Set(((Q.marks) || []).map(m => m.n).filter(Boolean)); for (const n of G.NPC) { if (!n || n._nw || QN.has(n) || n.an) continue; const k = nkey(n.name); if (!k) continue; const r0 = n.onTalk; n._nw = 1;
        n.onTalk = r0 ? function () { menu2(k, () => r0.apply(n, arguments)); } : function () { menu2(k, () => { const f = n.onTalk; n.onTalk = null; try { G.AMB.talk(n); } finally { n.onTalk = f; } }); }; } } catch (x) {} }, 600);

  /* r3.494.0：權爺、阿松、勘婆、鐵心不在第一章劇情點時（一般路人對話），改說自己依章節的閒話（06 AGAIN_CH）；結局之後換新台詞 */
  const OWN = { 權爺: ['神社的名冊，我重新抄了一份。每個名字旁邊，都畫了一個圈。', '告示板上，現在貼的都是尋貓、招工。……老頭子我看了很高興。', '年輕人，偶爾回來喝杯茶。坐著就好，不用說話。'],
    阿松: ['小太說長大要當神社的護衛。我說，先把字練好。', '鎌鼬三兄弟來的那天，小太多捏了三顆飯糰。', '水車的聲音，比以前還好聽。'],
    勘婆: ['草藥今年長得特別好。土裡的妖氣散了。', '受了傷別硬撐。……這句話，我大概要跟你說一輩子。', '黃泉那邊回來的人，有幾個還在我這裡調養。都會好的。'],
    鐵心: ['鬼族的權六來過一次。我們吵了一整天。……學到不少。', '刀要常磨，人也一樣。', '聚落的孩子，有兩個想學打鐵。'] };
  const OI = {};
  (function ov() { if (!G.AMB) return G.WAIT(ov, 200); const prev = G.NPCOVR; G.NPCOVR = function (n, sid) { const r = prev ? prev(n, sid) : null; if (r) return r;
      const nm = n && n.name; if (!OWN[nm] || !G.CH1SAY) return null; let L = OWN[nm];
      if (!after()) { const f = F(), C = G.CH1SAY.AGAIN_CH[nm]; let c = 1; for (let k = 2; k <= 12; k++) if (f['ch' + k]) c = k; L = (C && C[c]) || G.CH1SAY.AGAIN[nm] || null; if (!L) return null; }
      OI[nm] = ((OI[nm] === undefined ? -1 : OI[nm]) + 1) % L.length; return [{ who: nm, text: L[OI[nm]] }]; }; })();
  /* ============================ 結局之後：神社的告別（依結局）→ 夥伴各自回去 ============================ */
  const endK = () => { const f = F(); return f.ending === 'storm' ? (f.endBreak ? 'break' : 'storm') : f.ending === 'true' ? 'true' : 'nameless'; };
  const BYE = G.DATA['292_main_more'].BYE;
  const SHI = ['我留下。神社的門，我守。……要一起走的時候，來拜殿前叫我。', '我留下。巫女在神社，我也在神社。……要出門的時候，來叫我。', '我留下。……在這裡等她回來。要出門的時候，來叫我。', '我跟著小雪。她在哪，我就在哪。……要走的時候，來神社找我們。'];   /* r3.557：白丸也離隊回神社（原本留在隊伍） */
  const BYE0 = { true: G.LN('292_main_more.26'), nameless: G.LN('292_main_more.27'),
    storm: G.LN('292_main_more.28'), break: G.LN('292_main_more.29') };
  const BYE1 = { true: G.LN('292_main_more.30'), nameless: G.LN('292_main_more.31'),
    storm: G.LN('292_main_more.32'), break: G.LN('292_main_more.33') };
  function farewell() { const f = F(), k = endK(), ki = ['true', 'nameless', 'storm', 'break'].indexOf(k), L = [].concat(BYE0[k]);
    for (const id of Object.keys(BYE)) if (joined(id)) L.push(say(id, BYE[id][ki]));
    if (joined('shiro')) L.push(白(SHI[ki]));
    L.push(...BYE1[k], ...G.LN('292_main_more.34'),
      { do: () => { const P = G.PARTY, sl = P.slots(); for (let i = 0; i < sl.length; i++) P.setSlot(i, null); f.post_away = Object.keys(PN).filter(joined); f.post_bye = 1;   /* r3.557：白丸也回神社；post_away＝這時送回去的夥伴（之後才加入的不算） */ G.SAVE.markDirty(); G.UI.banner('夥伴們回到各自的地方', '兩岸城城門口，找巡檢孫六'); } });
    G.DLG.start(L); }
  setInterval(() => { try { const f = F(); if (f.post_bye || !f.gameClear || !f.xe_12 || !after() || SC.id !== 'hub_shrine' || SC.trans || G.mode !== 'play' || G.DLG.active()) return;
      if (!(G.DLG._endT && G.t - G.DLG._endT > 90)) return; farewell(); } catch (x) {} }, 500);
  G.MAINMORE = { HOME, NEWS, talk, here };
}));
