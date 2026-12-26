/* ==========================================================================
 * 檔案    : js/252_ol_field.js
 * 版本    : r3.851.0  (2026-12-26)　第七批任務 45 件、獵魔人亞瑟與塞拉（主線、支線、同行）、道場每件一條規則、終章夜晚、擊退任務補怪
 * 舊版    : r3.844.0  (2026-12-25)　任務改版第一批（第 1、2、8、9 章、東村）與第二批（地圖上的妖怪、變異的人和劍豪、整條路堵住、千代丸和鈴）
 * 舊版    : r3.429.0  (2026-12-05)　野外等級改讀換算後的地圖等級（265_gdlv）
 * 舊版    : r3.401.0  (2026-12-01)　兌換貨幣（獵魔徽章／神諭石）、限時道具9種、裝備›道具分頁、左上效果倒數；希臘野外不再顯示安全區
 * 舊版    : r3.398.0  (2026-12-01)　希臘線劇情：神石、巨石光陣、神殿（宙斯雅典娜）、三地討伐、回報開雲之橋、競技場五連戰；任務 ol_m1～m5
 * 舊版    : r3.396.0  (2026-12-04)　新增：希臘野外流程（O01～O03 三波＋結界＋頭目；E01 魔物）
 * 說明    : 頭目未打倒：進圖 → 第 1、2 波一般魔物 → 第 3 波＋精英 → 結界消散 → 頭目登場台詞 → 開打 → 勝利台詞、旗標 ol_minotaur／ol_medusa／ol_chimera。
 *           已打倒：一般自動出怪（35% 帶精英）；結界保持打開。E01：鷹身女妖、賽蓮、獨眼巨人＋精英拉米亞。
 * 依賴    : 249_ol_base（G.OL.barrier）、250_ol_mobs、251_ol_bosses、26_boss
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC, F = () => G.SAVE.data.flags, say = (who, text) => ({ who, text }), nar = t => ({ who: '', text: t }), 蒼 = t => say('蒼真', t), any = t => (G.OLS && G.OLS.any ? G.OLS.any(t) : say('白丸', t));
  const P = {
    O01: { lv: 112, foes: ['ol_spartoi', 'ol_centaur'], elite: ['ol_talos', '青銅巨人塔羅斯'], boss: 'ol_minotaur', flag: 'ol_minotaur', nm: '米諾陶洛斯',
      in: '牆上的斧頭記號……兩邊都有刃。',
      pre: () => [nar('（線在石門前面斷了。離裡面那個巨大的影子，只有十步。）'), nar('（迷宮的石門打開。）'), say('米諾陶洛斯', '（咆哮）……出……不去……一直……出不去……')],
      post: () => [say('米諾陶洛斯', '……門……開了……'), any('牠最後一直看著門外面。……牠只是想出去吧。'), nar('（蒼真把線接了起來，一直拉到門外。）')] },
    O02: { lv: 116, foes: ['ol_centaur', 'ol_satyr', 'ol_stone_warrior'], elite: ['ol_gorgon_sisters', '戈爾貢姊妹'], boss: 'ol_medusa', flag: 'ol_medusa', nm: '美杜莎',
      in: '這些石像……表情都好害怕。是真的人。',
      pre: () => [nar('（破神殿深處，一位美麗的女人背對著你。）'), say('美杜莎', '不要看我。'), say('美杜莎', '……每個看著我的人，都變成了石頭。我已經……很久沒有被人好好看過了。'), nar('（提示：她凝視時，背對她，或躲到石像後面。）')],
      post: () => [say('美杜莎', '……你們，沒有變成石頭呢。'), say('美杜莎', '好久沒有……有人站著，跟我說話了……')], after: () => statues() },
    O03: { lv: 120, foes: ['ol_stymphalian', 'ol_empusa', 'ol_harpy', 'ol_cyclops'], elite: ['ol_cyclops', '獨眼巨人隊長'], boss: 'ol_chimera', flag: 'ol_chimera', nm: '奇美拉',
      in: '好燙……地上在冒火。',
      pre: () => [nar('（火山口傳來三種不同的吼聲：獅子、山羊、蛇。）'), nar('（提示：山羊頭會施法、蛇尾守著背後！打斷部位，本體會露出破綻。）')],
      post: () => [nar('（奇美拉倒在熔岩旁，三個頭慢慢闔上眼睛。）'), any('三個頭，三種吼聲……最後一起安靜了。')] },
    E01: { lv: 108, foes: ['ol_harpy', 'ol_siren', 'ol_cyclops'], elite: ['ol_lamia', '拉米亞'] } };
  const Q = G.QST, OBJ = n => 'a/p/objs/obj_' + n + '.webp', HK = y => G.HERO_H * SC.depth(y), SCN = (run, done) => (G.QSTAGE ? G.QSTAGE.scene({ map: SC.id, done }, run) : done());
  const PRE = {
    /* 迷宮：地上有一條褪色的紅線，斷掉的時候看另一頭在哪裡 */
    O01: cb => SCN(S => { let L = []; const X = [[420, 500, '左邊的石階'], [760, 486, '中間的窄道'], [1050, 490, '右邊的拱門']], put = (...P) => { L.forEach(n => S.drop(n)); L = P.map(([x, y, f]) => S.prop(OBJ('red_cord'), x, y, { wk: 0.6, face: f || 1 })); };
        const W = [[0, [[610, 610], [480, 530]], [nar('（牆角有一條很舊的紅線，一路往裡面去。）'), 蒼('有人走過。怕自己回不來，才留的線。')]], [1, [[830, 640], [770, 520, -1]], null], [2, [[620, 640, -1], [1010, 524]], [nar('（線在這裡斷了。另一頭，掉在比較遠的地方。）')]]].map(([o, P, l]) => ({ P: X.map(([x, y, nm], j) => [x, y, nm, j === o]), set: () => put(...P), L: l }));
        G.H.x = 700; G.H.y = 720; S.forks(W, { start: [700, 720], wrong: () => [nar('（繞了一圈，又看到了同一面牆。）')] }, () => { put(); S.end(); }); }, cb),
    /* 火山谷：先打開三個水閘，把火澆小 */
    O03: cb => SCN(S => { const P = [[260, 560], [700, 450], [900, 780]], AN = [['n_a_deer', 462, 589, 1.0, 62], ['n_a_rabbit', 532, 592, 0.32, 40], ['n_a_rabbit', 486, 593, 0.32, 60], ['n_a_deer', 508, 590, 0.72, 60]].map(([t, x, y, k, z], i) => S.pet(t, x, y, k, { ph: i * 300, face: i % 2 ? -1 : 1, z, noSh: 1 })); S.prop(OBJ('mossy_boulder'), 484, 588, { wk: 2.2 }); let n = 0; const wet = {}, hop = (a, x, y, v) => { a.act = a.pet.type === 'n_a_rabbit' ? 'run' : 'walk'; a.face = x < a.x ? -1 : 1; const z0 = a.z || 0; let u = 0; if (z0) { a.noSh = 0; const f = S.every(() => { u = Math.min(1, u + 0.05); a.z = z0 * (1 - u * u); if (u >= 1) { a.z = 0; S.off(f); } }); } S.go(a, x, y, () => { a.act = 'idle'; }, v); };
        /* 沒澆熄的地方一直在燒 */
        S.every(() => { if (S.t % 12) return; [[380, 640], [600, 640], [430, 480], [560, 490], [800, 600], [860, 690], [340, 700]].forEach(([x, y], i) => { if (n > i % 3) return; S.fx('fx_common', 'skill_fire_ground_a', { x: x + Math.random() * 30, y: y + Math.random() * 14, size: HK(y) * 1.2, by: 'w', anc: 'b', tpf: 4, add: 1, a: 0.85 }); if (Math.hypot(G.H.x - x, (G.H.y - y) * 1.5) < HK(y) * 0.7 && S.t % 36 === 0 && G.hurtHero) try { G.hurtHero(Math.round(G.H.hpMax * 0.03), x); } catch (e) {} }); });
        S.say([nar('（熔岩流過林子。燒焦的樹後面，鹿和兔子擠在同一塊石頭上，下不來。）')], () => P.forEach(([x, y], i) => { S.prop(OBJ('sluice_windlass'), x, y, { wk: 1.0 }); S.pt('w' + i, x, y + 14, '水閘', () => { S.rm('w' + i); S.fight('守著水閘的鳥妖', [{ t: ['ol_stymphalian', 'ol_harpy'], n: 3 }], () => { n++; for (let j = 0; j < 7; j++) S.later(j * 6, () => { const a = x + (484 - x) * j / 6, b = y + (600 - y) * j / 6; S.fx('b_kappa', 'kappataisho_tide_wave', { x: a, y: b, size: HK(b) * 1.8, by: 'w', anc: 'b', tpf: 4 }); S.fx('x2_core', 'fx_smoke', { x: a, y: b - 20, size: HK(b) * 2, by: 'w', tpf: 6, a: 0.8, tint: '235,240,245' }); });
              G.UI.toast('水閘　' + n + '／3'); if (n < 3) return; S.cam(484, 560); S.later(40, () => hop(AN[3], 600, 664, 2.6)); S.later(100, () => S.say(Q.Lx(nar('（水沖過熔岩，冒出一整片白煙。小鹿第一個跳了下來。）'), Q.ifp('kuzuha', '……兔子剛才，是不是站在鹿的頭上？')), () => { S.cam(); [3, 1, 2, 0].forEach((k, j) => S.later(j * 12, () => hop(AN[k], -60, AN[k].y + 60, 2.8))); S.later(70, () => S.end()); })); }); }, { obj: null, free: 1 }); })); }, cb) };
  /* 石像之庭：照美杜莎說的，找出三個還救得回來的人 */
  function statues() { SCN(S => { S.here('美杜莎', '士兵', '婦人', '年輕人'); const 美 = t => say('美杜莎', t), md = S.star('美杜莎', 1040, 600, { face: -1 }), ST9 = '#8f8e8a'; let k = 0, ask = 0; S.every(() => { const n = md.n; if (n && n.u && !n._k) { n._k = 1; n.clip = n._idle = n.u.act.md_sorrow || n._idle; } });
      const G9 = [['a', 300, 700, () => S.prop(OBJ('petrified_soldier'), 300, 700, { wk: 0.95 }), '舉盾的士兵', 0, 'n_gd_soldier', [say('stone_soldier|士兵', '快跑！……咦？'), 美('她跑掉了。你擋住了。')]], ['b', 560, 560, () => S.prop(OBJ('petrified_woman'), 560, 560, { wk: 0.95 }), '提籃子的婦人', 1, 'n_ep_flower', [say('village_woman|婦人', '……麵包涼了。妳還要嗎？'), nar('（美杜莎伸出手，又縮了回去。然後，接了過來。）')]], ['c', 760, 770, () => S.pet('n_ep_marco', 760, 770, 1, { dye: ST9, fz: 0, act: 'talk', noSh: 1 }), '拿著花的年輕人', 2, 'n_ep_marco', [say('年輕人', '……妳比他們說的好看多了。'), 美('你知道會變成石頭，還看？'), say('年輕人', '嗯。值得。')]],
        ['d', 180, 560, () => S.pet('n_ep_guard', 180, 560, 1, { dye: ST9, fz: 0, noSh: 1 }), '抱頭的守衛', -1], ['e', 700, 480, () => S.pet('n_ep_nun', 700, 480, 1, { dye: ST9, fz: 0, noSh: 1 }), '低頭的女人', -1], ['f', 460, 800, () => S.pet('n_ep_fisher', 460, 800, 1, { dye: ST9, fz: 0, noSh: 1, face: -1 }), '轉身的漁夫', -1]];
      S.prop(OBJ('flower_bed_bloom'), 788, 778, { wk: 0.3 });
      const HINT = ['一個舉著盾。他不是在擋我，是在擋後面的人。', '一個提著籃子。她是來送麵包的。', '還有一個，在笑。只有他是笑著的。'], O = {};
      const next = () => { if (ask >= 3) return S.later(20, () => { S.cam(); S.end(); }); S.say([美(HINT[ask])]); };
      S.say([美('這裡的人，我都記得。……有三個，還來得及。')], () => { G9.forEach(([id, x, y, mk, nm, o, u, L]) => { O[id] = mk(); S.pt(id, x, y + 10, nm, () => { if (o !== ask) return S.say(o < 0 ? [美('那一個，只是石頭。是我自己刻的。……太安靜的時候。')] : [美('他也在。……先找我說的那一個。')]); S.rm(id); const kk = HK(y); S.fx('fx_seal_big', 'shatter', { x, y: y - kk * 0.5, size: kk * 1.8, by: 'w', tpf: 3, tint: '220,215,205' }); S.smoke(x, y, 1.5); S.drop(O[id]); S.pet(u, x, y, 1, { face: 1040 > x ? 1 : -1 }); S.later(24, () => S.say(L, () => { ask++; next(); })); }, { obj: null, free: 1 }); }); next(); }); }, () => {}); }
  const ST = { map: null, wave: 0, mobs: [], busy: 0 };
  const lvOf = c => G.GDLV ? (SC.def.lv || c.lv) : Math.max(c.lv, ((G.RPG && G.RPG.d().lv) || 1));   /* r3.429.0：外傳等級改由 265 換算 */
  function elite(c, x, y) { const e = G.spawnOni(x, y, 30, lvOf(c) + 2, c.elite[0]); if (!e) return null; e.elite = c.elite[1]; e.hp = e.hpMax = e.hpMax * 3; if (c.elite[0] === 'ol_cyclops') { e.ratio = (e.ratio || 1) * 1.25; e.atk = Math.round(e.atk * 1.3); } return e; }
  function wave(c, n, withElite) { const d = SC.def, cx = d.nodes.center; ST.mobs = [];
    for (let i = 0, tries = 0; i < n && tries < 200; tries++) { const x = 160 + Math.random() * (1150 - 160), y = SC.y0 + Math.random() * (SC.y1 - SC.y0);
      if (!SC.walkable(x, y) || Math.hypot(x - G.H.x, y - G.H.y) < 240) continue; const e = G.spawnOni(x, y, 30 + i * 40, lvOf(c) + Math.floor(Math.random() * 3), c.foes[i % c.foes.length]); if (e) ST.mobs.push(e); i++; }
    if (withElite) { const p = SC.snap(cx[0] + 160, cx[1], 'walk', 160) || cx; const e = elite(c, p[0], p[1]); if (e) ST.mobs.push(e); }
    G.UI.toast(withElite ? '最後一波——' + c.elite[1] + '出現了' : '第 ' + ST.wave + ' 波'); }
  const alive = () => ST.mobs.some(e => G.E.includes(e) && e.st !== 'dead' && e.hp > 0);
  function step() { const id = SC.id, c = P[id]; if (ST.map !== id || !ST.ready || !c || !c.boss || ST.busy || F()[c.flag]) return; if (G.DLG.active() || (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done)) return;
    if (ST.wave > 0 && alive()) return;
    if (ST.wave === 0 && c.in && !ST.said) { ST.said = 1; ST.busy = 1; G.DLG.start([any(c.in)], () => { ST.busy = 0; }); return; }
    if (ST.wave === 0 && PRE[id] && !ST.pre) { ST.busy = 1; PRE[id](() => { ST.pre = 1; ST.busy = 0; }); return; }   /* 迷宮的岔路、火山谷的水閘：走完才輪到守門的怪物 */
    const WN = PRE[id] ? 1 : 3; if (ST.wave < WN) { ST.wave++; wave(c, ST.wave === 1 && WN > 1 ? 4 : 5, ST.wave === WN); return; }
    ST.busy = 1; G.OL.barrier(id, 'dissolve'); G.UI.banner('結界消散了', '前方傳來' + c.nm + '的氣息'); G.STORY.later(90, () => bossIn(id)); }
  function bossIn(id) { const c = P[id], B = G.BOSS; if (SC.id !== id) { ST.busy = 0; return; }
    Promise.resolve(B.load(c.boss)).then(() => G.ASSET.enemies(c.boss === 'ol_medusa' ? ['ol_stone_warrior'] : [])).then(() => { if (SC.id !== id) { ST.busy = 0; return; }
      const a = SC.def.nodes.arena_center; G.CAMLOOK = { x: a[0], y: a[1] - 40 };
      G.DLG.start(c.pre(), () => { G.CAMLOOK = null; const enc = B.start(c.boss, { x: a[0] + 120, y: a[1], lv: lvOf(c) + 3, sub: c.nm === '奇美拉' ? '呂基亞的三頭獸' : undefined,
          onWin: () => { F()[c.flag] = true; G.SAVE.markDirty(); ST.busy = 0; G.STORY.later(40, () => G.DLG.start(c.post(), () => { if (G.OLS && G.OLS.chk) G.OLS.chk(); if (G.QST && G.QST.build) G.QST.build(); if (c.after && SC.id === id) c.after(); })); } });
        if (!enc) ST.busy = 0; }); }); }
  /* 進圖 */
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en0(id); ST.map = id; ST.wave = 0; ST.mobs = []; ST.busy = 0; ST.ready = 0; ST.said = 0; ST.pre = 0; const c = P[id]; if (!c) return;
    G.ASSET.enemies(c.foes.concat([c.elite[0]]));
    G.STORY.later(60, () => { if (SC.id !== id) return; const t0 = G.t, wait = () => { if (SC.id !== id) return; if (!c.foes.every(k => G.enemyUnit(k)) && G.t - t0 < 600) return G.STORY.later(20, wait);
        const QS = G.QST; if (QS && QS.L.some(q => { const s = QS.cur(q.id); return s && s.map === id && s.t !== 'fn'; })) return;   /* 任務步驟在這張圖：交給任務 */
        ST.ready = 1;
        if (!c.boss || F()[c.flag]) { const d = SC.def; d.foes = c.foes; d.safe = false; d.spawn = [3, 5]; d.lv = c.lv; SC.autoSpawn(); if (Math.random() < 0.35 && !(G.QSTAGE && G.QSTAGE.Z && G.QSTAGE.Z.q0)) { const p = d.nodes.center; elite(c, p[0] + 200, p[1]); } return; }
        SC.def.lv = c.lv; SC.def.spawn = null; SC.def.safe = false; ST.wave = 0; step(); };
      wait(); }); };
  (function hk() { if (!G.heroStep) return setTimeout(hk, 60); const hs0 = G.heroStep; G.heroStep = function () { try { if ((G.t & 15) === 0) step(); } catch (x) {} return hs0.apply(this, arguments); }; })();
  G.OLF = { P, ST, step, bossIn };
})();
