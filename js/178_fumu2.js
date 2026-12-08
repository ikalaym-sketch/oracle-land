/* ============================================================
 * 檔名    : 178_fumu2.js
 * Version : r3.579.0  (2026-12-09)　封務眾身高校正：朱鷺 1.06、玄朔 1.11、鐵藏 1.21（主角畫面高＝1.056）
 * 舊版    : r3.306.3  (2026-12-01)　台詞改用人物編號（第四批：對話陣列、台詞檔）
 * 舊版    : r3.306.2  (2026-12-01)　台詞改用人物編號（第三批）
 * 舊版    : r3.282.0  (2026-12-01)　「扛」改成承擔／分擔
 * 舊版    : r3.278.1  (2026-12-01)　用詞統一：守珠巫女→守珠者
 * 舊版    : r3.259.0  (2026-11-29)　新增。封務眾單挑（第 12 章）＋立約殿道摩半血時三人亂入
 * 內容    : ・單挑：斷權鳥居＝鐵藏（夥伴談話做完後）、五證映心殿＝朱鷺、鎮災社群＝玄朔（守點打完後）。
 *             開打前說自己為什麼跟道摩，打完說退場的話。用 45 小頭目招式模板（有預兆、有破綻）。
 *           ・立約殿：道摩血量剩一半時無敵，三人衝進來一起打；三人都倒下才解除無敵。
 *             沒被寶珠吞掉＝道摩看到家臣倒下就收手（接 102 的收手）；被吞掉＝道摩連家臣都不認得，繼續打（之後照常變身）。
 *           ・被奪的玉多（魔化）：三人身上有黑氣，血量、攻擊較高，台詞也不同。
 * 存檔    : flags.fumuD_<id>（單挑打完）。
 * 依賴    : 26_boss（reg／start／api）、45_boss_mini（招式模板、helper）、177_fumu（R、meet）、40_boss_doma、102_fstory（收手）。
 * 圖集    : a/p/b_fumu_<id>.json（頁面共用 e_<id>_0／e_<id>_1）。
 * ============================================================ */
(function () {
  'use strict';
  const B = G.BOSS, Q = G.QST, SC = G.SC, F = () => G.SAVE.data.flags; if (!B || !B.MINI || !Q) return;
  const MN = B.MINI, { S, play, HH } = B.api, say = (who, text) => ({ who, text }), nar = t => say('', t), mark = () => { G.SAVE.markDirty && G.SAVE.markDirty(); };
  const majin = () => !!(G.JW && G.JW.count().majin);
  /* ---------- 招式（45 模板）：t 類型、c 動作、r／len 範圍（身高倍）、at 預兆秒、m 倍率 ---------- */
  const MD = {
    toki: { u: 'b_fumu_toki', size: 1.06, walk: 'run', range: 1.6, spd: 2.4, cdK: 0.8, moves: [
      { t: 'arc', c: 'horizontal_cut', r: 1.5, at: 0.5, m: 1.1 }, { t: 'lane', c: 'pursuit_thrust', len: 3.6, w: 0.8, at: 0.55, m: 1.2, dash: 1 },
      { t: 'ring', c: 'return_cut', r: 1.4, at: 0.55, m: 1.0 }, { t: 'drop', c: 'seal_throw', r: 0.9, at: 0.75, m: 0.9, n: 2, gap: 0.35, bind: 0.6 }] },
    tetsuzo: { u: 'b_fumu_tetsuzo', size: 1.21, walk: 'walk', range: 1.8, spd: 1.6, moves: [
      { t: 'lane', c: 'spear_thrust', len: 3.0, w: 0.8, at: 0.65, m: 1.3 }, { t: 'arc', c: 'return_sweep', r: 1.8, at: 0.7, m: 1.2, kb: 0.8 },
      { t: 'ring', c: 'flag_command', r: 2.0, at: 0.9, m: 1.0, call: 1 }, { t: 'guard', c: 'guard_retreat', r: 1.4, at: 0.9, m: 1.0, post: 0.8 }] },
    gensaku: { u: 'b_fumu_gensaku', size: 1.11, walk: 'walk', range: 3.0, spd: 1.6, moves: [
      { t: 'drop', c: 'cancel_seals', r: 0.9, at: 0.8, m: 0.9, n: 3, gap: 0.4 }, { t: 'lane', c: 'baton_line', len: 4.2, w: 0.7, at: 0.7, m: 1.1 },
      { t: 'drop', c: 'road_seals', r: 1.2, at: 0.9, m: 0.9, bind: 1.2 }, { t: 'guard', c: 'formation_hold', r: 1.5, at: 1.0, m: 1.0, post: 0.9 }] } };
  for (const k in MD) { MD[k].noMugen = 1; MD[k].idleN = () => 'idle'; MD[k].onPick = (e, s) => { if (s.call) call(e); }; MN.DEF[k] = MD[k]; }
  /* 鐵藏揮旗：叫 2 名道摩兵 */
  function call(e) { const L = ['doma_soldier', 'doma_spear_soldier'].filter(t => G.ENEMY_IDX && G.ENEMY_IDX[t]); if (!L.length) return; if (G.E.filter(x => x._fumuCall && x.st !== 'dead').length >= 4) return;
    G.ASSET.enemies(L).then(() => { for (let i = 0; i < 2; i++) { const p = SC.snap(e.x + (i ? 1 : -1) * HH() * 1.5, e.y + (i ? 30 : -30), 'open', 200) || [e.x, e.y]; const s = G.spawnOni(p[0], p[1], 30 + i * 10, Math.max(1, e.lv - 2), L[i % L.length]); if (s) s._fumuCall = 1; } }); }
  const NM = { toki: '朱鷺', tetsuzo: '鐵藏', gensaku: '玄朔' };
  for (const k in MD) B.reg('fumu_' + k, { name: '封務眾・' + NM[k], sub: '道摩的家臣', unit: MD[k].u, hpK: 4, atkK: 1.3, nat: 1, dir: 'right3q', map: [],
    actors: [{ id: k, name: NM[k], size: MD[k].size, unit: MD[k].u, moves: [] }], mv: MN.MV, director: MN.director, drawOver: MN.drawOver,
    idle: e => MN.idle(e), init(enc) { enc.v = { mshots: [], t: 0 }; enc.units.forEach(e => { e.md = MD[e.actor]; e.mcd = S(1.2); e.mgc = 0; }); },
    finish(enc) { enc.v.mshots = []; enc.v.bindT = 0; for (const x of G.E) if (x._fumuCall && x.st !== 'dead') { x.hp = 0; x.st = 'dead'; } },
    preDamage: e => MN.preGuard(e), onDamage(e) { if (e.open > 0) { e.st = e.mv ? 'atk' : 'walk'; return true; } return false; } });
  /* ---------- 單挑台詞 ---------- */
  const DUEL = {
    tetsuzo: { map: 'W_R12_01', ok: () => Q.isDone('c12_m1'),
      pre: [['', '（斷權鳥居下，鐵藏把軍旗往地上一插。）'], ['tetsuzo', '劍士！就在這裡分個高下！立約殿門前太窄，老子的槍施展不開！'], ['soma', '……你為什麼要跟著道摩？'],
        ['tetsuzo', '為什麼？哈！十二年前，北邊鬧饑荒。領主把米倉封了，說那是神社的祭米，一粒都不准動。'], ['tetsuzo', '我娘餓死在倉門口。……整村的人，連名字都沒人記，就那樣被埋了。'],
        ['tetsuzo', '是主上一刀劈開了倉門。他說：「餓死的人，也有名字。」'], ['tetsuzo', '老子不懂什麼寶珠、什麼守珠者。主上說要讓誰都不被忘記——那老子就替他扛這面旗！'],
        ['shiro', '……他不是壞人。只是嗓門太大。'], ['tetsuzo', '少囉嗦！來！']],
      post: [['tetsuzo', '……哈、哈……好槍法……不對，是好刀。'], ['tetsuzo', '劍士，老子輸了。可是主上那裡，老子還是會去。……那是老子的命。'], ['xue', '……你娘的名字，叫什麼？'],
        ['tetsuzo', '（愣了一下）……阿芳。'], ['xue', '阿芳。我記住了。'], ['', '（鐵藏低下頭，扛起軍旗，往立約殿的方向走了。）']] },
    toki: { map: 'W_R12_02', ok: () => Q.isDone('c12_m1'),
      pre: [['', '（映心殿的鏡子裡，一道紅影從這面跳到那面。）'], ['toki', '慢吞吞的。等你們等到鏡子都看膩了。'], ['soma', '朱鷺。妳為什麼替道摩做事？'],
        ['toki', '「替」？說得好像我是他養的狗。……我是自己要跟的。'], ['toki', '我小時候在一座山寺長大。寺裡養了十幾個女孩，沒有名字，只有號碼——等哪一代巫女被寶珠吞掉，就拿去補位。'],
        ['toki', '我是七號。'], ['xue', '……「器」的候補……'], ['toki', '對，就是妳那個位子的備用品。主上燒了那座寺，把我們一個一個背出來，還給了我名字。'],
        ['toki', '他說，等他當上守珠者，世上就再也不需要備用品了。……妳懂嗎？他要承擔的，也有我們那一份。'], ['shiro', '……所以妳才一直替他搶玉。'],
        ['toki', '少廢話。打贏我，再來跟我說什麼「一起分擔」。']],
      post: [['toki', '……嘖。被你追上了。'], ['toki', '（她看著小雪）妳……真的不怕被忘記？'], ['xue', '怕。可是我有名字，也有記得我的人。……七號那些女孩，也會有。'],
        ['toki', '……哼。說得好聽。'], ['', '（紅影一閃，鏡子裡只剩下你們。地上留著一片朱鷺的羽毛。）']] },
    gensaku: { map: 'W_R12_03', ok: () => Q.isDone('c12_m3'),
      pre: [['', '（鎮災社的石燈旁，玄朔不知道什麼時候，已經站在那裡了。）'], ['gensaku', '……'], ['soma', '你是來攔我們的？'], ['gensaku', '……封務眾，本是神社的封印役。'],
        ['gensaku', '三百年前，族人守的是一位巫女。……名字，族裡沒有一個人記得。'], ['gensaku', '只有主上記得。'], ['shiro', '……雪。'], ['gensaku', '（他第一次抬起眼睛）……是。雪大人。'],
        ['gensaku', '族人守了三百年的封，卻不知道在守誰。是主上告訴我們的。……此恩，以命還。'], ['xue', '那你更該知道——道摩這樣做，他自己也會被忘記。'], ['gensaku', '……知道。所以，由我們記。'], ['gensaku', '……請。']],
      post: [['gensaku', '……雪大人的劍士。果然。'], ['gensaku', '（他把一張泛黃的舊符放在地上）族裡最後一張，雪大人親手寫的封符。……給你們。'], ['xue', '……這是，雪的字。'],
        ['gensaku', '主上……就拜託了。'], ['', '（玄朔轉身，往立約殿走去。）']] } };
  const T = A => A.map(l => say(l[0], l[1]));
  /* ---------- 觸發：進圖、這張圖沒有進行中的劇情時 ---------- */
  let busy = null;
  const storyHere = id => { const qs = G.SAVE.data.qs || {}; return Q.L.some(q => { const s = qs[q.id], st = s && !s.done && q.steps[s.s]; return st && st.map === id; }); };
  function want(id) { if (!F().ch12 || F().boss_W_R12_04 || (G.SAVE.data.qs && G.SAVE.data.qs.c12_m4 && G.SAVE.data.qs.c12_m4.done)) return null;
    for (const k in DUEL) { const d = DUEL[k]; if (d.map === id && !F()['fumuD_' + k] && d.ok()) return k; } return null; }
  function tryDuel(n) { n = n || 0; const id = SC.id, k = want(id); if (!k || busy) return; if (n > 300) return;
    if (G.DLG.active() || B.enc || storyHere(id) || (G.EV && G.EV.cur && !G.EV.cur.done) || SC.trans) return G.STORY.later(40, () => { if (SC.id === id) tryDuel(n + 1); });
    busy = k; const d = DUEL[k], L = T(d.pre); if (majin()) L.splice(L.length - 1, 0, say('shiro', '小心。他身上……也有寶珠的黑氣。'));
    if (G.FUMU) { const s = F().fumuSeen || (F().fumuSeen = {}); s[k] = 1; }
    B.load('fumu_' + k).then(() => { if (SC.id !== id) { busy = null; return; } G.DLG.start(L, () => start(k, id)); }, () => { busy = null; }); }
  function start(k, id) { if (SC.id !== id) { busy = null; return; } const n = (SC.def.nodes && SC.def.nodes.center) || [G.H.x + 200, G.H.y], mj = majin();
    const enc = B.start('fumu_' + k, { x: G.H.x + (G.H.x < n[0] ? 1 : -1) * HH() * 3.2, y: G.H.y, lv: Math.max(SC.def.lv || 1, G.RPG.d().lv || 1) + 2, sub: mj ? '寶珠的黑氣纏在身上' : '道摩的家臣',
      onWin: () => { F()['fumuD_' + k] = 1; mark(); busy = null; G.STORY.later(30, () => G.DLG.start(T(DUEL[k].post))); } });
    if (!enc) { busy = null; return; } if (mj) for (const e of enc.units) { e.hp = e.hpMax = Math.round(e.hpMax * 1.25); e.atk = Math.round(e.atk * 1.2); e.dk = 1; } }
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = en0.apply(this, arguments); busy = null; G.STORY.later(90, () => { if (SC.id === id) tryDuel(); }); return r; };
  /* 敗北後重進圖：B.enc 被清掉、busy 釋放 */
  /* ---------- 立約殿：道摩半血，三人亂入 ---------- */
  const IN = {
    tetsuzo: { met: '主上！鐵藏，來遲了！', new: '主上！封務眾鐵藏，參上！', down: '……主上……旗……還立著嗎……' },
    toki: { met: '說好了不原諒你們的。……主上，我來了。', new: '主上，別一個人逞強。', down: '……主上……七號……沒有被忘記……' },
    gensaku: { met: '……主上。', new: '……封務眾玄朔，參上。', down: '……雪大人……主上……就……' } };
  let RUSH = null;
  function rush(enc, dm) { const ks = ['tetsuzo', 'toki', 'gensaku'].filter(k => G.ENEMY_IDX && G.ENEMY_IDX[k]), mj = !!enc.majin; if (!ks.length) return;
    RUSH = { enc, dm, hs: [], done: 0, t: 0, mj }; dm.inv = 1e9; if (dm.mv) { try { B.api.end(dm); } catch (x) {} }
    Promise.all(ks.map(k => B.load('fumu_' + k))).then(() => { if (!RUSH || RUSH.enc !== B.enc) return;
      const hp = Math.round(dm.hpMax * (mj ? 0.11 : 0.09));
      ks.forEach((k, i) => { const p = SC.snap(G.H.x + (i - 1) * HH() * 2.6, G.H.y + [-40, 50, -10][i], 'open', 300) || [G.H.x + (i - 1) * 90, G.H.y]; const h = MN.helper(dm, k, p[0], p[1], hp); if (!h) return;
        h.D = Object.assign({}, h.D, { onDamage(e) { if (e.open > 0) { e.st = e.mv ? 'atk' : 'walk'; return true; } return false; }, preDamage: e => MN.preGuard(e) });
        h.name = NM[k]; h.atk = Math.round(dm.atk * (mj ? 0.75 : 0.6)); h.fumuK = k; h.mcd = S(1.5 + i * 0.8); h.face = G.H.x < h.x ? -1 : 1; RUSH.hs.push(h); });
      RUSH.hs.forEach(h => { h.mates = RUSH.hs; });
      const L = [nar('（立約殿的門被撞開。三道身影擋在道摩身前。）')];
      for (const h of RUSH.hs) L.push(say(h.name, F()['fumuD_' + h.fumuK] ? IN[h.fumuK].met : IN[h.fumuK].new));
      const unseen = RUSH.hs.filter(h => !F()['fumuD_' + h.fumuK]); if (unseen.length) L.push(say('shiro', unseen.map(h => h.name).join('、') + '……路上沒交過手的，也來了。'));
      if (mj) L.push(say('doma', '……你們……是誰……？'), say('toki', '主上……！'), say('shiro', '他連自己的家臣都不認得了……先讓他們倒下，道摩的黑氣才會散開！'));
      else L.push(say('doma', '退下！這是我一個人的事！'), say('tetsuzo', '不退！主上的事，就是我們的事！'), say('shiro', '道摩被他們護住了——先讓他們三個倒下！'));
      G.UI.banner('封務眾　亂入', '道摩無敵：先擊倒三名家臣'); G.DLG.start(L); }); }
  function step() { const enc = B.enc; if (RUSH && RUSH.enc !== enc) { for (const h of RUSH.hs) { h.st = 'dead'; h.alpha = 0; } G.E = G.E.filter(x => !RUSH.hs.includes(x)); RUSH = null; }
    if (!enc || enc.id !== 'doma' || SC.id !== 'W_R12_04' || enc.done) return; const dm = enc.units[0]; if (!dm || dm.st === 'dead') return;
    if (!RUSH && !enc._fumu && dm.hp < dm.hpMax * 0.55) { enc._fumu = 1; rush(enc, dm); return; }
    if (!RUSH || RUSH.done) return; RUSH.t++; dm.inv = 1e9; enc.cd = Math.max(enc.cd || 0, 30);   /* 家臣在場時道摩不出招，只站著 */
    for (const h of RUSH.hs) { if (h.inv > 0 && h.inv < 1e8) h.inv--; if (h.open > 0) h.open--; if (h.st === 'dead' && !h._dn) { h._dn = 1; G.UI.toast(h.name + '：「' + IN[h.fumuK].down + '」'); } if (h.st === 'dead' && h.t > 60) h.alpha = Math.max(0, h.alpha - 0.04); }
    if (RUSH.hs.length && RUSH.hs.every(h => h.st === 'dead')) { RUSH.done = 1; dm.inv = S(0.5); const mj = RUSH.mj;
      const L = mj ? [nar('（三人倒在道摩腳邊。纏在道摩身上的黑氣，散開了一角。）'), say('doma', '……吵……死……'), say('shiro', '黑氣散開了——現在！')]
        : [nar('（三人倒在道摩腳邊，還是一個一個撐著站起來，擋在他前面。）'), say('doma', '……鐵藏、朱鷺、玄朔。'), say('doma', '夠了。……夠了。'),
          nar('（道摩把手放在鐵藏的肩上，把他輕輕推回身後。）'), say('doma', '我說要讓誰都不被忘記。……卻差點讓你們替我被忘記。')];
      G.STORY.later(50, () => { G.DLG.start(L, () => { if (!mj && dm.st !== 'dead' && dm.hp >= dm.hpMax * 0.5) dm.hp = Math.round(dm.hpMax * 0.49); }); }); } }   /* 沒被吞掉：把血壓到一半以下 → 102 的收手接手 */
  /* 一刀把血打穿一半（102 會直接收手）：先卡在 55%，交給亂入 */
  const dg0 = G.damageOni; G.damageOni = function (e) { const r = dg0.apply(this, arguments); try { const enc = e && e.bb && e.enc;
      if (enc && enc.id === 'doma' && !enc._fumu && SC.id === 'W_R12_04' && e === enc.units[0] && e.st !== 'dead' && e.hp < e.hpMax * 0.55) { e.hp = Math.ceil(e.hpMax * 0.55); enc._fumu = 1; rush(enc, e); } } catch (x) { console.warn(x); } return r; };
  const fs0 = G.fxStep; G.fxStep = function () { fs0(); try { step(); } catch (x) { console.warn('fumu rush', x); } };
  G.FUMU2 = { MD, DUEL, want, tryDuel, rush: () => RUSH };
})();
