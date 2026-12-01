/* ==========================================================================
 * 檔案    : js/201_majin.js
 * 版本    : r3.306.2  (2026-12-01)　台詞改用人物編號（第三批）
 * 舊版    : r3.305.0  (2026-12-02)
 * 說明    : 道摩被寶珠吞掉的路線，全破後：
 *           ・地圖事件「封務眾・討公道」：三家臣輪流帶道摩軍來找主角（家臣清醒前才有）。
 *           ・世界事件「黑紙鶴・入侵」：道摩軍攻進兩岸城（偶爾是神社）；三波後三家臣齊上，倒下後魔化道摩現身。
 *           ・打贏 3 次：家臣清醒（「……那不是師父。」），之後不再來找主角，改住進兩岸城／水車村；魔化道摩照樣會來。
 * 存檔    : flags.majinWin（打贏入侵次數）、flags.fumuWake（家臣清醒）、flags.fumuJ（討公道被打退次數）。
 * 依賴    : 22_event（EV.RAND／WEV／H／fort）、177_fumu（G.FUMU）、26_boss＋40_boss_doma（G.BOSS.start('doma')）、198_hubrestore（G.HWR3）
 * 注意    : 事件名稱不能含「道摩」：102_fstory 會把放棄的道摩事件算進被奪的玉。
 * ========================================================================== */
(function () {
  const EV = G.EV, FU = G.FUMU, SC = G.SC; if (!EV || !EV.RAND || !EV.WEV || !EV.H || !FU) return;
  const X = EV.H, F = () => G.SAVE.data.flags, mark = () => G.SAVE.markDirty();
  const say = (who, text) => ({ who, text }), nar = t => say('', t), 蒼 = t => say('soma', t);
  const on = () => !!(F().gameClear || F().end) && !!F().domaMajinEnd;
  const nm = id => (G.D.scenes[id] || {}).name || id;
  const KEYS = FU.KEYS || ['gensaku', 'tetsuzo', 'toki'];

  /* ---------- 地圖事件：封務眾・討公道 ---------- */
  const JUST = {
    gensaku: { in: [say('gensaku', '……蒼真。'), say('gensaku', '師父的名字，你還記得嗎？'), 蒼('記得。'), say('gensaku', '……我也記得。所以，我來討。')],
      out: [say('gensaku', '……今日，到此。'), say('gensaku', '師父……還沒回來。')] },
    tetsuzo: { in: [say('tetsuzo', '找到你了！'), say('tetsuzo', '道摩大人倒下那天，我們連人都沒找到！'), say('tetsuzo', '你們在城裡蓋房子、辦祭典……這筆帳，今天一起算！')],
      out: [say('tetsuzo', '可惡……可惡！'), say('tetsuzo', '下次！下次一定把公道討回來！')] },
    toki: { in: [say('toki', '城裡很熱鬧嘛。'), say('toki', '……師父在哪裡，你知道嗎？我不知道。'), say('toki', '所以，我只好來問你。用刀問。')],
      out: [say('toki', '……嘖。'), say('toki', '別以為我們會忘。')] } };
  const rj = { k: 'fumuJ', n: '封務眾・討公道', ch: [1, 12], start(c) {
      const k = X.rnd(KEYS), p = X.spot(300, 440); c.fk = k; EV.fort && EV.fort(p, 'doma', c);
      const B = Object.assign({ cx: p[0], cy: p[1], ek: 10 }, FU.boss(k, 1, true)), oe = B.onE;
      B.onE = e => { e.hp = e.hpMax = Math.round(e.hpMax * 1.4); e.atk = Math.round(e.atk * 1.2); e.majinFx = 1; oe && oe(e); };
      X.waves(c, [[X.DOMA, 8, { cx: p[0], cy: p[1] }], [X.DOMA, 10, { cx: p[0], cy: p[1] }], [X.DOMA, 5, B]], () => {
        F().fumuJ = (F().fumuJ || 0) + 1; mark(); X.reward(c, 4, 2, 3); X.finish(c, '擊退封務眾', FU.R[k].n + '退走了'); G.STORY.later(30, () => G.DLG.start(JUST[k].out)); });
      c.obj = () => '封務眾・討公道（第 ' + (c.wi + 1) + '／3 波）　帶隊：' + FU.R[k].n;
      G.UI.banner('封務眾・' + FU.R[k].n, '為道摩討公道'); G.STORY.later(40, () => G.DLG.start([nar('（身上纏著黑氣的道摩兵，從四面圍了上來。）')].concat(JUST[k].in))); } };
  Object.defineProperty(rj, 'w', { get: () => on() && !F().fumuWake ? 7 : 0 });
  EV.RAND.push(rj);

  /* ---------- 世界事件：黑紙鶴・入侵 ---------- */
  const W = EV.WEV.majin = { n: '黑紙鶴・入侵', T: '防衛', need: on, d: m => '黑色的紙鶴落在「' + nm(m) + '」，道摩軍攻進來了',
    get map() { return Math.random() < 0.8 ? 'hub_city' : 'hub_shrine'; },
    start(c) {
      const p = X.spot(300, 440), wake = !!F().fumuWake; EV.fort && EV.fort([G.H.x, G.H.y], 'invade', c);
      if (G.AMB && G.AMB.list) G.AMB.list.forEach(n => { if (!n.an && Math.random() < 0.5) G.AMB.bubble(n, X.rnd(['黑色的紙鶴……！', '快躲起來！', '是道摩軍！']), 140); });
      const last = wake ? [X.DOMA, 6, { cx: p[0], cy: p[1], elite: 'doma_general', ek: 9 }] : [X.DOMA, 4, { cx: p[0], cy: p[1], elite: 'gensaku', ek: 10, onE: e => trio(c, e, p) }];
      X.load(KEYS.concat(['doma_general'])).then(() => 0);
      X.waves(c, [[X.DOMA, 10, { cx: p[0], cy: p[1] }], [X.DOMA, 12, { cx: p[0], cy: p[1] }], last], () => boss(c, p));
      c.obj = () => c.ph === 'boss' ? '黑紙鶴・入侵：擊倒魔化道摩' : '黑紙鶴・入侵（第 ' + (c.wi + 1) + '／3 波）';
      G.STORY.later(40, () => G.DLG.start([nar('（天色暗了下來。一隻黑色的紙鶴，停在' + (SC.id === 'hub_shrine' ? '神社的鳥居' : '城門的樑') + '上。）'), 蒼('……是他。'),
        ...(wake ? [say('tetsuzo', '（遠處）黑傢伙又來了！劍士，城門我們守著！')] : [])])); } };
  /* 第三波：三家臣同時上場 */
  function trio(c, e, p) { const set = (x, k) => { FU.tag(x, k, 0, true); x.hp = x.hpMax = Math.round(x.hpMax * 1.3); x.majinFx = 1; };
    set(e, 'gensaku');
    ['tetsuzo', 'toki'].forEach((k, i) => { if (!X.has(k)) return; const q = X.spot(150, 260, p[0], p[1]), x = X.elite(G.spawnOni(q[0], q[1], 40, c.lv + 2, k), 10); x.ev = 1; set(x, k); });
    G.STORY.later(20, () => G.DLG.start([say('tetsuzo', '封務眾，全員到齊！'), say('toki', '師父回來了。……這次，換我們討回來。'), say('gensaku', '……結陣。')])); }
  /* 三家臣倒下 → 魔化道摩 */
  function boss(c, p) { if (c.ph === 'boss') return; c.ph = 'boss'; const wake = !!F().fumuWake;
    G.DLG.start([nar('（黑紙鶴化成一團黑霧。霧裡，站起一個人影。）'),
      ...(wake ? [say('doma', '……寶珠……還差……'), 蒼('還差什麼都一樣。這座城，你一步都別想進。')]
        : [say('gensaku', '（倒在地上）……師父？'), say('doma', '……寶珠……還差……'), say('tetsuzo', '道摩大人！是我啊，鐵藏！'), nar('（那個人影沒有回頭。）')])], () => {
      G.BOSS.load('doma').then(() => { if (EV.cur !== c || c.done) return;
        const enc = G.BOSS.start('doma', { x: G.H.x + 260, y: G.H.y, lv: c.lv + 3, sub: '黑紙鶴', onWin: () => win(c) }); if (!enc) win(c); }); }); }
  function win(c) { F().majinWin = (F().majinWin || 0) + 1; mark(); X.reward(c, 6, 3, 6); X.finish(c, '擊退魔化道摩', '黑紙鶴飛走了');
    const wakeNow = !F().fumuWake && F().majinWin >= 3;
    G.STORY.later(60, () => G.DLG.start([nar('（黑霧散去。黑色的紙鶴，又飛向了遠方。）'), 蒼('……他還會回來。')].concat(wakeNow ? WAKE : []), () => {
      if (wakeNow) { F().fumuWake = 1; mark(); G.UI.banner('封務眾', '玄朔、鐵藏、朱鷺不再為道摩討公道'); } })); }
  const WAKE = [nar('（三個家臣還坐在地上。玄朔看著黑紙鶴飛走的方向，很久沒有說話。）'),
    say('gensaku', '……那不是師父。'), say('tetsuzo', '玄朔？你在說什麼……'),
    say('gensaku', '師父畫符的時候，手會抖。'), say('gensaku', '……那個東西，手不會抖。'),
    say('toki', '……我也看到了。他不認得我們。'), say('toki', '剛剛，他踩過鐵藏的旗子。連看都沒看一眼。'),
    say('tetsuzo', '…………'), say('tetsuzo', '那師父呢？師父去哪了？'),
    蒼('被寶珠吞掉了。你們每次跟著來的，是吞掉他的東西。'),
    say('toki', '……那我們這些日子，在替誰討公道？'), say('gensaku', '替師父。'), say('gensaku', '……只是，討錯了對象。'),
    say('tetsuzo', '（抓起旗竿，用力插在地上）好！那以後那個黑傢伙再來，封務眾跟你一起打！'),
    say('toki', '別擅自替我決定。……不過，算我一個。'),
    nar('（三人離開了。之後，兩岸城和水車村，多了三個幫忙的人。）')];
  G.MAJIN = { on, W, rj };
})();
