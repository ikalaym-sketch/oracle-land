/* ==========================================================================
 * 神諭之地 重製版 — 122_bal.js
 * Version : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.845.0  (2026-12-25)　攻寨 8 場、引導合戰 2 場、26 張半身像
 * 舊版    : r3.817.0  (2026-12-20)　天下爭霸戰鬥改用本傳引擎：攻城守城、探索試煉、出征武將全上場、自動作戰、倒下重整、野戰限時
 * 舊版    : r3.625  (2026-12-10)　八岐大蛇無間打不死修正（本體回血計時）；頭目狀態改血條下方文字標籤；合戰判斷改用 G.KZA()（含天下爭霸 431）
 * 舊版    : r3.555.0  (2026-12-08)　JS整理⑩：平衡檔 8→5（123併入122、135併入133、296併入284）
 * 舊版    : r3.507.1  (2026-12-06)　說明跟著店舖等級、去掉使用位置說明、探索等級底線、增益浮窗、頭像放大、修練場對話改寫
 * 變更    : r3.93.0 新增。平衡第 1 步＋進階修煉補完。
 *           ・倒下規則（03_actors 呼叫 G.heroDown）：
 *             修練「復甦」Lv1 以上＝每場戰鬥原地站起 1 次（生命 20%＋10%×等級；Lv5 另有 3 秒無敵＋震退）。
 *             沒有可用的站起＝小雪把你救回神社（生命全滿、沒有損失），頭目戰中斷，抵達後小雪關心對話。
 *             戰鬥計算：場上沒有活著的敵人、也沒有頭目戰，持續 5 秒＝離開戰鬥，站起次數重算；換地圖也重算。
 *             合戰、單挑照舊（由各自模組判輸）。
 *           ・吸血上限：每秒最多回復最大生命 4%；打頭目的吸血減半。
 *           ・閃避反擊（counter）：閃身／瞬步無敵中被攻擊＝完美閃避，自動反擊 100%＋25%×等級（冷卻 0.5 秒）；
 *             Lv5 反擊附帶暈眩 1 秒（頭目 0.5 秒）。
 *           ・破綻追擊（breach，取代切換斬）：對暈眩、破綻、昏眩中的敵人傷害 +6%×等級；Lv5 必定會心。
 *             舊存檔的切換斬點數自動轉到破綻追擊。
 * 依賴    : 03_actors（G.heroDown 掛點、oniStep、damageOni）、16_growth（GR.st、修練表）、26_boss（G.BOSS）、
 *           93_kassen（G.KASSEN.on）、94_gojo（G.DUEL.on）、05_dialog（G.DLG）。
 * ========================================================================== */
'use strict';
(function () {
  const H = G.H, SC = G.SC;
  const tr = () => { const d = G.RPG && G.RPG.d && G.RPG.d(); if (!d) return {}; d.train = d.train || {}; return d.train; };
  const lv = id => tr()[id] || 0;
  const st = { revUsed: false, calmT: 0, scene: null, rescue: 0, lsBud: 0, ctrCd: 0 };
  G.BAL = st;

  /* ---------- 舊存檔：切換斬 → 破綻追擊 ---------- */
  function migrate() { const t = tr(); if (t.switch) { t.breach = Math.min(5, (t.breach || 0) + t.switch); delete t.switch; G.SAVE.markDirty(); if (G.RPG.recalc) G.RPG.recalc(); } }

  /* ---------- 倒下 ---------- */
  const XUE = [
    [{ who: 'xue', text: '……醒了？你倒在路上，我和狐火把你背回來的。' }, { who: 'xue', text: '傷口都處理好了。下次撐不住就先退，別逞強。' }],
    [{ who: 'xue', text: '別急著起來，再躺一下。' }, { who: 'xue', text: '妖氣還纏在你身上……我替你淨過了。準備好再出發吧。' }],
    [{ who: 'xue', text: '你回來了──雖然是被抬回來的。' }, { who: 'xue', text: '藥和護符都備齊了嗎？我在神社等你。' }]];
  const BOSS_XUE = { who: 'xue', text: '那個對手還在原地等著。整理好裝備、想好對策，再去一次吧。' };
  function abortBoss() { const B = G.BOSS; if (!B || !B.enc) return false; const enc = B.enc; enc.done = true;
    G.E = G.E.filter(e => !enc.units.includes(e)); B.enc = null; ['fx', 'tg', 'zones', 'proj'].forEach(k => { if (B[k]) B[k].length = 0; }); return true; }
  G.heroDown = function () {
    if (G.KZA() || (G.DUEL && G.DUEL.on)) return false;           // 合戰、單挑：照舊判輸
    if (st.rescue) { H.hp = H.hpMax; return true; }
    if (G.CAMP && G.CAMP.on && G.CAMP.on.ph !== 'end') return G.CAMP.down();   /* 攻寨：退到寨子外面重來，不送回神社 */
    const L = lv('revive');
    st.calmT = 0;
    if (L > 0 && !st.revUsed) { st.revUsed = true; H.hp = Math.round(H.hpMax * (0.1 + 0.1 * L)); H.inv = Math.max(H.inv, L >= 5 ? 180 : 90);
      if (L >= 5) for (const e of G.E) if (e.st !== 'dead' && Math.hypot(e.x - H.x, e.y - H.y) < 200) e.kb = Math.sign(e.x - H.x || 1) * 12;
      G.UI.banner('復甦', '本場戰鬥的站起已用掉'); return true; }
    const boss = abortBoss(); H.hp = H.hpMax; H.inv = 240; H.act = null; H.st = 'idle';
    st.rescue = boss ? 2 : 1; G.UI.banner('倒下了……', '小雪趕來把你帶回神社');
    const xn = (G.D.scenes.hub_shrine.nodes || {}).xue_stand, xp = xn && G.SAVE.data.flags.prologue ? [880, 470] : (xn || [880, 470]);   // r3.323：68_xue 站位 [880,470]，面向左
    G.SC.trans = { t: 0, to: 'hub_shrine', at: [xp[0] - 90, xp[1] + 4] }; return true; };   /* r3.128.1：救回神社時出現在小雪面前（原本在鳥居後方入口） */

  /* ---------- 每格：戰鬥判定、抵達對話、吸血額度、反擊冷卻 ---------- */
  const hs0 = G.heroStep; G.heroStep = function () {
    if (st.scene !== SC.id) { st.scene = SC.id; st.revUsed = false; st.calmT = 0; try { migrate(); } catch (x) { console.warn('bal migrate', x); } }   // 先判換圖，再跑本格（倒下在 hs0 內處理）
    hs0.apply(this, arguments);
    const fight = (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) || G.E.some(e => e.st !== 'dead' && e.hp > 0 && !(e.delay > 0));
    if (fight) st.calmT = 0; else if (++st.calmT === 300) st.revUsed = false;   // 離開戰鬥那一刻才重算
    const cap = H.hpMax * (di() >= 4 ? 0.025 : 0.04); st.lsBud = Math.min(cap, st.lsBud + cap / 60);
    if (st.ctrCd > 0) st.ctrCd--;
    bossRegen();
    if (st.rescue && SC.id === 'hub_shrine' && !SC.trans && G.mode === 'play' && !G.DLG.active()) {
      const list = XUE[Math.floor(Math.random() * XUE.length)].slice(); if (st.rescue === 2) list.push(BOSS_XUE); st.rescue = 0; H.hp = H.hpMax; H.face = 1; G.DLG.start(list, trainHint); } };
  /* r3.506.0：第一次被擊倒，小雪說完後，夥伴提起妖怪村東邊深谷的修練場（只一次） */
  function trainHint() { const f = G.SAVE.data.flags; if (f.trainHint) return; f.trainHint = 1; G.SAVE.markDirty();
    const y = (G.YOKAIMORE && G.YOKAIMORE.unlocked && G.YOKAIMORE.unlocked()), 蒼 = t => ({ who: 'soma', text: t }), go = y ? 蒼('……下次到妖怪村，去問問天狗長者吧。') : 蒼('妖怪村……總有一天，會有機會過去的。');
    const L = f.shiroJoin ? [{ who: 'shiro', text: '……打不過，就別硬撐。' }, { who: 'shiro', text: '我還是石頭的時候，聽來參拜的天狗說過。' }, { who: 'shiro', text: '妖怪村再往東，有一道很深的山谷。天狗都在那裡練身手，一練就是好幾百年。' },
        蒼('天狗練功的地方……'), { who: 'shiro', text: '妖怪在那裡打不完。打得越多，手越熟。……聽說，還常撿到好東西。' }, go, { who: 'shiro', text: '嗯。到時候，我也去。' }]
      : [{ who: 'xue', text: '……蒼真，你別再這樣嚇我了。' }, { who: 'xue', text: '奶奶以前說過，妖怪村再往東，有一道很深的山谷，天狗都在那裡練身手。' }, { who: 'xue', text: '聽說在那裡練過的人，回來都像換了一個人。' }, go, { who: 'xue', text: '……要去之前，記得先跟我說一聲。' }];
    G.STORY.later(30, () => G.DLG.start(L)); }

  /* ---------- 傷害：破綻追擊＋吸血上限 ---------- */
  const weak = e => e.stun > 0 || e.open > 0 || !!e.dizzy;
  let depth = 0;
  const dm0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) {
    if (!e || e.st === 'dead') { if (!depth) G.DZ.reset(); return dm0.apply(this, arguments); }
    const party = opt && opt.party, B = lv('breach');
    if (!party && B && weak(e)) { G.DZ.add(0.06 * B); if (B >= 5) fc = true; }   // r3.94.0：增傷區
    const h0 = H.hp, eh0 = e.hp, bd = e.body, bh0 = bd && bd.hp; depth++; let r; try { r = dm0.call(this, e, mult, big, fc, opt); } finally { if (--depth === 0) G.DZ.reset(); }   // 最外層結束：清掉沒被用到的登記
    if (e.hp < eh0) e._hitT = G.t;   // 頭目回血計時
    if (bd && bd.hp < bh0) bd._hitT = G.t;   /* r3.625.0：分身／部位（八岐蛇頭）傷害轉到本體時，本體也算受擊；原本本體計時永遠停在開場 → 無間每秒回 3% → 八岐打不死 */
    const gain = H.hp - h0;
    if (gain > 0 && h0 > 0) { const want = gain * (e.boss || e.bb ? 0.5 : 1), ok = Math.min(want, st.lsBud); st.lsBud -= ok; H.hp = Math.min(H.hpMax, h0 + ok); }
    return r; };

  /* ---------- 修羅以上：頭目回血（r3.95.0） ----------
     頭目（bb／boss）10 秒沒受到傷害 → 每秒回 3% 最大生命；被打就重新計時。 */
  function bossRegen() { if (di() < 3 || !(G.t % 60 === 0)) return; const t = G.t;
    for (const e of G.E) { if (!(e.bb || e.boss) || e.doll || e.noRegen || e.st === 'dead' || !(e.hp > 0) || e.hp >= e.hpMax) continue;
      if (e._hitT === undefined) { e._hitT = t; continue; } if (t - e._hitT < 600) continue;
      const v = Math.min(e.hpMax - e.hp, Math.round(e.hpMax * 0.03)); e.hp += v;
      G.NUMS.push({ x: e.x, y: e.y - G.HERO_H * (e.size || e.ratio || 1) * SC.depth(e.y) - 6, v: '+' + v, heal: true, t: 0 }); } }
  /* ---------- 控制縮短與遞減（r3.94.0） ----------
     頭目／精英被暈眩、冰凍、定身（都寫在 e.stun）：時間依難度縮短；10 秒內同一隻第 2 次減半、第 3 次起免疫 3 秒。 */
  const CC_B = [0.15, 0.3, 0.45, 0.6, 0.75], CC_E = [0, 0.15, 0.25, 0.35, 0.45];
  const di = () => Math.max(0, Math.min(4, (G.GDIFF && G.GDIFF.i && G.GDIFF.i()) || 0));
  function ccWrap(e) { if (!e || e._ccw) return e; let v = e.stun || 0; e._ccw = 1;
    Object.defineProperty(e, 'stun', { configurable: true, enumerable: true, get: () => v,
      set(n) { n = +n || 0; if (e._ccRaw) { e._ccRaw = 0; v = n; return; }   // r3.104.0：破韌倒地不縮短（131_foes）
        if (n <= v + 1) { v = n; return; }   // 遞減／不變：照常
        const boss = e.bb || e.boss, elite = e.elite; if (!boss && !elite) { v = n; return; }
        const t = G.t || 0; if ((e._ccImm || 0) > t) return;
        const c = e._cc && t - e._cc.t < 600 ? e._cc : (e._cc = { n: 0, t }); c.n++; c.t = t;
        if (c.n >= 3) { e._ccImm = t + 180; e._cc = null; return; }
        let k = 1 - (boss ? CC_B : CC_E)[di()]; if (c.n === 2) k *= 0.5;
        v = Math.max(v, Math.round(v + (n - v) * k)); } });
    return e; }
  const sp0 = G.spawnOni; G.spawnOni = function () { return ccWrap(sp0.apply(this, arguments)); };
  (function hookBoss() { const B = G.BOSS; if (!B || !B.start) return setTimeout(hookBoss, 50); if (B.start._cc) return;
    const s0 = B.start; B.start = function () { const enc = s0.apply(this, arguments); if (enc && enc.units) enc.units.forEach(ccWrap); return enc; }; B.start._cc = 1; })();
  G.BAL.ccWrap = ccWrap;

  /* ---------- 閃避反擊 ---------- */
  const dodging = () => H.inv > 0 && H.act && /dodge|dash/.test(H.act.kind);
  function counter(e) { const L = lv('counter'); if (!L || !e || e.st === 'dead' || st.ctrCd > 0) return; st.ctrCd = 30;
    G.damageOni(e, 1 + 0.25 * L, true); if (L >= 5 && e.st !== 'dead') e.stun = Math.max(e.stun || 0, e.bb || e.boss ? 30 : 60);
    G.NUMS && G.NUMS.push({ x: H.x, y: H.y - G.HERO_H * SC.depth(H.y) - 18, v: '反擊', gold: true, t: 0 }); G.hitstop = Math.max(G.hitstop || 0, 4); }
  const os0 = G.oniStep; G.oniStep = function (e) { const was = e.st === 'atk' && !e.atkHit; os0(e);
    if (!was || e.bb || !e.atkHit || !dodging()) return;
    const rr = e.ratio / 1.38, reach = Math.max(54, 104 * Math.min(rr, 1.05)) + (G.bodyX ? G.bodyX(e) : 0), rx = (H.x - e.x) * e.face;
    if (rx > -10 && rx < reach && Math.abs(H.y - e.y) < 30) counter(e); };
  if (G.hurtHero) { const hh0 = G.hurtHero; G.hurtHero = function (atk, srcX) { if (dodging()) { let b = null, bd = 1e9;
      for (const e of G.E) { if (e.st === 'dead' || e.hp <= 0) continue; const dd = Math.abs(e.x - (srcX !== undefined ? srcX : H.x)) + Math.abs(e.y - H.y); if (dd < bd) { bd = dd; b = e; } }
      if (b && Math.hypot(b.x - H.x, b.y - H.y) < G.HERO_H * 4) counter(b); }
    return hh0.apply(this, arguments); }; }

  (function wait() { if (!G.SAVE || !G.SAVE.data || !G.RPG || !G.RPG.d) return setTimeout(wait, 50); try { migrate(); } catch (x) { console.warn('bal migrate', x); } })();
})();

/* ===== r3.555 合併：原 123_btempo.js 全文（逐字搬入；載入位置緊鄰，順序不變。原檔移到 js/_off 保留） ===== */
try {
(function () {
  /* 實測表：頭目 id → { 'actor:招式': [前搖格數 W, 傷害倍率, 有無危險區 1/0] }（r3.94.0 量測，普通難度、tk 前） */
  const TAB = {"omagatsuhi":{"omagatsuhi:mirror":[66,1.2,1],"omagatsuhi:rain":[54,0.9,1],"omagatsuhi:volley":[54,1,1],"omagatsuhi:shard":[69,0.8,1],"omagatsuhi:combo":[27,1.3,1],"omagatsuhi:ult":[75,1,1]},"ezo":{"bear:bite":[42,1.2,1],"bear:shove":[45,1.1,1],"hearth:bolt":[60,0.9,0],"bear:claw":[36,1.1,1],"bear:roar":[42,0.8,1],"hearth:pillar":[54,1.2,1],"bear:charge":[74,1.5,1]},"raiju":{"raijuo:rain":[63,1.2,1],"raijuo:dash":[53,1.5,1],"raijuo:cloud":[48,1.2,1]},"watatsumi":{"watatsumi:pillars":[66,1.1,1],"watatsumi:sweep":[36,1.1,1],"watatsumi:thrust":[48,1.2,1],"watatsumi:ult":[221,2.2,0]},"susanoo":{"susanoo:thrust":[35,1.2,1],"susanoo:slash1":[33,1,1],"susanoo:overhead":[48,1.4,1],"susanoo:tornado":[48,0.7,1],"susanoo:bolt":[60,1,1]},"kappa":{"kappataisho:push":[42,1.3,1],"kappataisho:roll":[61,1.5,1],"kappataisho:falls":[72,1.2,1],"kappataisho:ult":[175,2,1]},"shuten":{"shuten:combo":[31,1.4,1],"shuten:drunk":[53,1.2,1],"shuten:toss":[48,1,1],"shuten:ult":[126,1.6,0]},"doma":{"doma:stamp":[55,0.9,1],"doma:edict":[56,1,1]},"ezo_shadow2":{"hearth:sweep":[36,1,0],"hearth:bolt":[51,0.9,0],"hearth:pillar":[54,1.2,1]},"kyubi":{"kyubi:beam":[62,1.6,1],"kyubi:fire":[71,0.9,1],"kyubi:charm":[2,0.7,1],"kyubi:ult":[135,2.2,0]},"tsuchigumo":{"tsuchigumo:stab":[36,1.1,1],"tsuchigumo:spit":[42,0.8,1],"tsuchigumo:drop":[179,1.4,1]},"yoshitsune":{"yoshitsune:combo":[27,0.9,1],"yoshitsune:iai":[42,1.3,1],"yoshitsune:praying":[86,1.1,0]},"oni":{"oniking:chain":[44,0.8,1],"oniking:sweep":[44,1.4,1],"oniking:slam":[48,1.5,1]},"izanami":{"izanami:thunder":[48,1,1],"izanami:wisps":[60,0.8,0],"izanami:ult":[210,2.2,0]},"seimei":{"seimei:fan":[36,1,0],"seimei:talisman":[50,0.7,0],"seimei:crane":[84,1,1]},"kama":{"kama2:boom":[97,1,1],"kama1:spin":[48,1.6,1],"kama1:trio":[34,0.4,1],"kama3:trio":[20,0.25,0],"kama2:bamboo":[50,1.2,1],"kama3:heal":[25,0.25,0]},"osakabe":{"osakabe:fan":[60,0.8,1],"osakabe:needle":[51,1,1],"osakabe:shadow":[120,0.8,1],"osakabe:ult":[132,2.2,0]},"ibaraki":{"ibaraki:jump":[99,1.3,1],"ibaraki:throw":[59,1.1,1],"ibaraki:slam":[42,1,1],"ibaraki:claw":[31,1,1],"ibaraki:ult":[171,0.6,0]},"ezo_shadow":{"bear:bite":[42,1.2,1],"bear:shove":[45,1.1,1],"bear:claw":[36,1.1,1],"bear:slam":[37,1.2,1],"bear:roar":[42,0.8,1]}};
  const DK = [1.3, 1, 0.9, 0.8, 0.7];
  const di = () => Math.max(0, Math.min(4, (G.GDIFF && G.GDIFF.i && G.GDIFF.i()) || 0));
  const BT = G.BT = { TAB, DK, log: [], dk: () => DK[di()],
    sp: e => { if (G.GDIFF && G.GDIFF.spOf) return G.GDIFF.spOf(e) || 1; const c = G.GDIFF && G.GDIFF.cur && G.GDIFF.cur(); return c && c.sp > 0 ? c.sp : 1; },   // r3.96.0：含狂暴加速
    key: (e, m) => e.actor + ':' + m.k + (m.s && m.s.c ? ':' + m.s.c : ''),
    row(e, m) { const t = e.enc && TAB[e.enc.id]; return t ? t[BT.key(e, m)] : null; },
    big(e, m) { if (/ult|storm|mugen/.test(m.k)) return true; if (m.s) return (m.s.m || 0) >= 1.6 || !!m.s.ult; const r = BT.row(e, m); return !!(r && r[1] >= 1.6); },
    /* 目標預警秒數 */
    target(rawSec, big) { const fl = big ? 1.4 : 0.8, hard = big ? 0.9 : 0.5; return Math.max(Math.max(rawSec, fl) * BT.dk(), hard); } };

  (function hook() { const B = G.BOSS; if (!B || !B.api) return setTimeout(hook, 50);
    B.onBegin = function (e, m) { m._big = BT.big(e, m); };
    B.onBegun = function (e, m) { if (!e.mv || e.mv !== m) return;
      let W = 0, legacy = 1; const r = BT.row(e, m);
      if (m.k === 'mini' && m.at > 0) W = m.at;
      else if (r && r[0] > 0) { W = r[0]; if (r[2] && e.enc && e.enc.tk0 < 1) legacy = 1 / e.enc.tk0; }
      if (!W) return;
      const T = BT.target(W / 60 * legacy, m._big), k = Math.min(1, W / (T * 60) / BT.sp(e));
      m._W = W; m._k = k; m._T = T; m._warn = m._big && !(r && r[2]) && m.k !== 'mini';
      BT.log.push([e.enc && e.enc.id, BT.key(e, m), W, +(W / 60 * legacy).toFixed(2), +T.toFixed(2), +k.toFixed(2), m._big ? 1 : 0]); if (BT.log.length > 200) BT.log.shift(); };
    /* 表上沒有的招（狂暴、第二型態新招）：第一次出手時記下前搖，之後就套用 */
    const hh0 = G.hurtHero; G.hurtHero = function (atk, sx) { const enc = B.enc;
      if (enc && !enc.done) { const u = enc.units.find(q => Math.abs(q.x - sx) < 0.01), m = u && u.mv;
        if (m && !m._lw && m.k !== 'mini' && m.t > 0) { m._lw = 1; const t = TAB[enc.id] || (TAB[enc.id] = {}), k = BT.key(u, m);
          if (!t[k]) t[k] = [m.t, +(atk / Math.max(1, u.atk)).toFixed(2), B.tg.some(q => q.e === u) ? 1 : 0]; } }
      return hh0.apply(this, arguments); };
    /* 沒有危險區的大招：前搖時頭上紅色「！」 */
    const d0 = G.drawOni; G.drawOni = function (e) { const r = d0.apply(this, arguments); const m = e && e.bb && e.mv;
      if (m && m._warn && m.t < m._W && e.st !== 'dead') { const s = G.SC.depth(e.y), y = e.y - G.HERO_H * (e.size || 1) * s - 14, a = 0.6 + 0.4 * Math.sin(G.t * 0.4);
        G.ctx.save(); G.ctx.globalAlpha = a; G.txt('！', e.x, y, 26 * s + 6, '#ff5a46', 'center', G.FONT_S, 900); G.ctx.restore(); }
      return r; };
  })();
})();
} catch (e) { console.error('122_bal 原123_btempo段', e); }
