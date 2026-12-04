/* ==========================================================================
 * 檔案    : js/252_ol_field.js
 * 版本    : r3.396.0  (2026-12-04)　新增：希臘野外流程（O01～O03 三波＋結界＋頭目；E01 魔物）
 * 說明    : 頭目未打倒：進圖 → 第 1、2 波一般魔物 → 第 3 波＋精英 → 結界消散 → 頭目登場台詞 → 開打 → 勝利台詞、旗標 ol_minotaur／ol_medusa／ol_chimera。
 *           已打倒：一般自動出怪（35% 帶精英）；結界保持打開。E01：鷹身女妖、賽蓮、獨眼巨人＋精英拉米亞。
 * 依賴    : 249_ol_base（G.OL.barrier）、250_ol_mobs、251_ol_bosses、26_boss
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC, F = () => G.SAVE.data.flags, say = (who, text) => ({ who, text }), nar = t => ({ who: '', text: t }), 蒼 = t => say('蒼真', t);
  const P = {
    O01: { lv: 112, foes: ['ol_spartoi', 'ol_centaur'], elite: ['ol_talos', '青銅巨人塔羅斯'], boss: 'ol_minotaur', flag: 'ol_minotaur', nm: '米諾陶洛斯',
      pre: () => [nar('（光牆散去。石門後傳來沉重的鼻息，和鐵鏈拖地的聲音。）'), say('米諾陶洛斯', '……出……不去……一直……出不去……'), 蒼('……被關在這裡多久了。')],
      post: () => [say('米諾陶洛斯', '……門……開了……'), nar('（巨大的身軀倒下。背後的石門，第一次完全敞開。）')] },
    O02: { lv: 116, foes: ['ol_centaur', 'ol_satyr', 'ol_stone_warrior'], elite: ['ol_gorgon_sisters', '戈爾貢姊妹'], boss: 'ol_medusa', flag: 'ol_medusa', nm: '美杜莎',
      pre: () => [nar('（庭院深處，一個披著面紗的身影背對著你。）'), say('美杜莎', '不要看我。'), say('美杜莎', '……每個看著我的人，都變成了石頭。我已經……很久沒有被人好好看過了。'), nar('（提示：她凝視時，背對她，或躲到石像後面。）')],
      post: () => [say('美杜莎', '……你們，沒有變成石頭呢。'), say('美杜莎', '好久沒有……有人站著，跟我說話了……')] },
    O03: { lv: 120, foes: ['ol_stymphalian', 'ol_empusa', 'ol_harpy', 'ol_cyclops'], elite: ['ol_cyclops', '獨眼巨人隊長'], boss: 'ol_chimera', flag: 'ol_chimera', nm: '奇美拉',
      pre: () => [nar('（熔岩的熱氣裡，三種叫聲同時響起——獅吼、羊鳴、蛇嘶。）'), 蒼('三個頭……各打各的。'), nar('（提示：山羊頭會施法、蛇尾守著背後！打斷部位，本體會露出破綻。）')],
      post: () => [nar('（奇美拉沉沉倒下，谷裡的火勢慢慢小了。）')] },
    E01: { lv: 108, foes: ['ol_harpy', 'ol_siren', 'ol_cyclops'], elite: ['ol_lamia', '拉米亞'] } };
  const ST = { map: null, wave: 0, mobs: [], busy: 0 };
  const lvOf = c => Math.max(c.lv, ((G.RPG && G.RPG.d().lv) || 1));
  function elite(c, x, y) { const e = G.spawnOni(x, y, 30, lvOf(c) + 2, c.elite[0]); if (!e) return null; e.elite = c.elite[1]; e.hp = e.hpMax = e.hpMax * 3; if (c.elite[0] === 'ol_cyclops') { e.ratio = (e.ratio || 1) * 1.25; e.atk = Math.round(e.atk * 1.3); } return e; }
  function wave(c, n, withElite) { const d = SC.def, cx = d.nodes.center; ST.mobs = [];
    for (let i = 0, tries = 0; i < n && tries < 200; tries++) { const x = 160 + Math.random() * (1150 - 160), y = SC.y0 + Math.random() * (SC.y1 - SC.y0);
      if (!SC.walkable(x, y) || Math.hypot(x - G.H.x, y - G.H.y) < 240) continue; const e = G.spawnOni(x, y, 30 + i * 40, lvOf(c) + Math.floor(Math.random() * 3), c.foes[i % c.foes.length]); if (e) ST.mobs.push(e); i++; }
    if (withElite) { const p = SC.snap(cx[0] + 160, cx[1], 'walk', 160) || cx; const e = elite(c, p[0], p[1]); if (e) ST.mobs.push(e); }
    G.UI.toast(withElite ? '最後一波——' + c.elite[1] + '出現了' : '第 ' + ST.wave + ' 波'); }
  const alive = () => ST.mobs.some(e => G.E.includes(e) && e.st !== 'dead' && e.hp > 0);
  function step() { const id = SC.id, c = P[id]; if (ST.map !== id || !ST.ready || !c || !c.boss || ST.busy || F()[c.flag]) return; if (G.DLG.active() || (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done)) return;
    if (ST.wave > 0 && alive()) return;
    if (ST.wave < 3) { ST.wave++; wave(c, ST.wave === 1 ? 4 : 5, ST.wave === 3); return; }
    ST.busy = 1; G.OL.barrier(id, 'dissolve'); G.UI.banner('結界消散了', '前方傳來' + c.nm + '的氣息'); G.STORY.later(90, () => bossIn(id)); }
  function bossIn(id) { const c = P[id], B = G.BOSS; if (SC.id !== id) { ST.busy = 0; return; }
    Promise.resolve(B.load(c.boss)).then(() => G.ASSET.enemies(c.boss === 'ol_medusa' ? ['ol_stone_warrior'] : [])).then(() => { if (SC.id !== id) { ST.busy = 0; return; }
      const a = SC.def.nodes.arena_center; G.CAMLOOK = { x: a[0], y: a[1] - 40 };
      G.DLG.start(c.pre(), () => { G.CAMLOOK = null; const enc = B.start(c.boss, { x: a[0] + 120, y: a[1], lv: lvOf(c) + 3, sub: c.nm === '奇美拉' ? '呂基亞的三頭獸' : undefined,
          onWin: () => { F()[c.flag] = true; G.SAVE.markDirty(); ST.busy = 0; G.STORY.later(40, () => G.DLG.start(c.post(), () => { if (G.QST && G.QST.build) G.QST.build(); })); } });
        if (!enc) ST.busy = 0; }); }); }
  /* 進圖 */
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en0(id); ST.map = id; ST.wave = 0; ST.mobs = []; ST.busy = 0; ST.ready = 0; const c = P[id]; if (!c) return;
    G.ASSET.enemies(c.foes.concat([c.elite[0]]));
    G.STORY.later(60, () => { if (SC.id !== id) return; const t0 = G.t, wait = () => { if (SC.id !== id) return; if (!c.foes.every(k => G.enemyUnit(k)) && G.t - t0 < 600) return G.STORY.later(20, wait);
        const QS = G.QST; if (QS && QS.L.some(q => { const s = QS.cur(q.id); return s && s.map === id; })) return;   /* 任務步驟在這張圖：交給任務 */
        ST.ready = 1;
        if (!c.boss || F()[c.flag]) { const d = SC.def; d.foes = c.foes; d.safe = false; d.spawn = [3, 5]; d.lv = c.lv; SC.autoSpawn(); if (Math.random() < 0.35) { const p = d.nodes.center; elite(c, p[0] + 200, p[1]); } return; }
        SC.def.lv = c.lv; SC.def.spawn = null; ST.wave = 0; step(); };
      wait(); }); };
  (function hk() { if (!G.heroStep) return setTimeout(hk, 60); const hs0 = G.heroStep; G.heroStep = function () { try { if ((G.t & 15) === 0) step(); } catch (x) {} return hs0.apply(this, arguments); }; })();
  G.OLF = { P, ST, step, bossIn };
})();
