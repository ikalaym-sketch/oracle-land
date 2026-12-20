/* ==========================================================================
 * 檔案    : js/430_tk_live.js
 * 版本    : r3.817.0  (2026-12-20)　新增：天下爭霸戰鬥改用本傳引擎——第 0 期（進出本傳引擎、隔離本傳存檔、天下爭霸數值上場）
 * 說明    : 規劃見專案文件 2026-12-20_1520_TENKA_LIVE_BATTLE_PLAN_v1。
 *           ・TL.start(o)：從天下爭霸進本傳引擎打一場。o = { map（本傳場景 id）, mode（'home'＝本傳合戰守本陣／城門）, hero（天下爭霸武將名）, lv（戰鬥等級）, units（[兵種,…]）, done(res) }
 *           ・本傳存檔隔離：進場前把 G.SAVE.data 換成一份複本（沙盒），戰鬥中 flush 不寫入 localStorage；結束時換回原本那份。
 *             沙盒的合戰軍備（kz）清空，不吃本傳的軍奉行升級；合戰勝負、軍功、獎勵只留在沙盒，換回時一起丟掉。
 *           ・主角數值：照天下爭霸武將——攻擊＝標準主角（284 STD）×(0.55＋武力/150)、生命＝標準主角×(0.55＋統率/150)、減傷＝標準主角；
 *             等級＝o.lv（本傳敵人、合戰士兵的成長曲線用同一個等級，雙方強弱照天下爭霸能力比）。
 *           ・結束：本傳合戰算出勝負（c.res）後約 1.5 秒，換回存檔、回到天下爭霸，呼叫 o.done({ ok, why, kills, wave, bhp })。
 *           ・TL.abort()：中途離開（算輸）。
 *           ・戰鬥中不跑本傳劇情（STORY.step／later 整串，這裡掛在最後一層才擋得住各章的掛勾）；不畫右上任務列（108 show）、不開本傳選單（08 show）、
 *             沙盒不寫入（00 flush）、結算回天下爭霸（09 每格呼叫 TL.tick）都改在原檔裡判斷。
 *           ・主角數值掛在 RPG.recalc 最外層（各模組的加成算完才換成天下爭霸數值，不吃本傳裝備）。
 * 依賴    : 00_core（G.SAVE）、07_rpg（RPG.recalc／init）、09_main（主迴圈 G.mode）、18_world（SC.enter）、22_event（EV.enter → 23_warp.battle → 93_kassen）、284_balance（BAL.std）、412（TK.hs）
 * ========================================================================== */
'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, TL = TK.LIVE = { on: false, o: null };
  /* ---------- 主角數值：照天下爭霸武將 ---------- */
  (function hk() { if (!G.RPG || !G.RPG.recalc || !G.BAL) return setTimeout(hk, 50); const R = G.RPG, rc0 = R.recalc;
    R.recalc = function () { const s = rc0.apply(this, arguments); if (!TL.on || !TL.o || !s) return s;
      const st = TK.hs(TL.o.hero), [a, hp, dr] = G.BAL.std(TL.o.lv), H = G.H, old = H.hpMax;
      for (const k in s) if (typeof s[k] === 'number' && !/^_/.test(k)) s[k] = 0;   /* 先清空本傳加成，再填天下爭霸數值 */
      s.atk = Math.round(a * (0.55 + st[1] / 150)); s.hp = Math.round(hp * (0.55 + st[0] / 150)); s.def = Math.round(dr / Math.max(0.05, 1 - dr) * 80);
      s.crit = 5 + Math.round(st[1] / 20); s.critD = 150; s.cdr = Math.min(30, Math.round(st[2] / 6)); s.spd = 0; s.ls = 0; s.mf = 0; s.gf = 0; s._atk0 = s.atk;
      R.S = s; H.hpMax = s.hp; H.hp = Math.min(H.hpMax, old ? H.hp : H.hpMax); return s; }; })();
  /* ---------- 天下爭霸的仗不跑本傳劇情、不畫右上任務列（章節完結橫幅、主線目標都是本傳的） ---------- */
  setTimeout(function hk() { if (!G.STORY || !G.STORY.step) return setTimeout(hk, 200);
    const s0 = G.STORY.step; G.STORY.step = function () { if (TL.on) return; return s0.apply(this, arguments); };
    if (G.STORY.later) { const l0 = G.STORY.later; G.STORY.later = function () { if (TL.on) return; return l0.apply(this, arguments); }; }
  }, 1500);
  /* ---------- 進場 ---------- */
  TL.start = function (o) { if (TL.on) return false; const keep = G.SAVE.data;
    const sb = JSON.parse(JSON.stringify(keep || G.SAVE.fresh())); sb.flags = sb.flags || {}; sb.flags.prologue = sb.flags.prologue || 1; sb.flags.downs = 0;
    sb.kz = { gk: 0, lv: {}, dl: {}, up: {}, br: {}, kamon: 0, sel: (o.units || ['spear', 'shield', 'bow', 'gun']).slice(0, 4), clr: {} };
    const gens = (o.gens || [{ n: o.hero, k: 'spear', teams: 0 }]).map(q => Object.assign({}, q)), pool = {};
    for (const q of gens) if (q.k) pool[q.k] = (pool[q.k] || 0) + (q.teams || 0);   /* 一位武將帶一種兵 */
    if (sb.rpg) { const ps = gens.map(q => { const at = ((TK.D.HB[q.n] || {}).at || ''), m = /^p_(\w+?)_\d+$/.exec(at); return m ? m[1] : null; }).filter(Boolean).slice(0, 2);   /* 夥伴類武將＝本傳夥伴出戰位 */
      sb.rpg.party = [ps[0] || null, ps[1] || null]; for (const id of ps) { if (id === 'shiro') sb.flags.shiroJoin = 1; else sb.flags['join_' + id] = 1; sb.rpg.comp = sb.rpg.comp || {}; sb.rpg.comp[id] = Object.assign({}, sb.rpg.comp[id] || {}, { lv: o.lv, exp: 0 }); } }
    sb.war = { mode: o.mode || 'home', ch: 0, map: o.map, diff: { off: 0, i: 0, n: '普通', hp: 1, atk: 1, drop: 0, q: 0 }, tk: { lv: o.lv, gens, pool: o.gens ? pool : Object.assign({}, o.pool || {}), out: {}, foe: Object.assign({}, o.foe || {}), fg: o.fg || [], cap: o.cap || 40, build: !!o.build, title: o.title || '野戰', sub: o.sub || '', ekamon: o.ekamon } };
    if (sb.rpg) { const r = sb.rpg, w = r.eq && r.eq.weapon; r.lv = o.lv; r.pk = 0; r.eq = w ? { weapon: Object.assign({}, w, { aff: [], set: null, rn: 0, sock: [], lk: 0 }) } : {}; r.bag = []; }   /* 不帶本傳裝備：只留武器種類（招式照武器），詞條、套裝、靈紋、勾玉全拿掉 */
    TL.keep = keep; TL.sb = sb; TL.o = o; TL.on = true; TL.mode0 = G.mode; TL.t0 = G.t; TL.endT = 0;
    G.SAVE.data = sb; G.MENU.open = false; G.DLG.list = null;
    const H = G.H; G.RPG.init(); G.RPG.recalc(); H.hp = H.hpMax; H.dashCd = 0; H.cd = {}; H.act = null; H.inv = 0;
    G.mode = 'play'; G.playT = 0; G.SC.enter(o.map); return true; };
  /* ---------- 離場：換回存檔、回天下爭霸 ---------- */
  function leave(res) { if (!TL.on) return; const o = TL.o;
    try { if (G.TK.KZ) { G.TK.KZ.on = false; G.TK.KZ.c = null; G.TK.KZ.menu = null; } if (G.EV) G.EV.cur = null; G.E.length = 0; if (G.LOOT) G.LOOT.length = 0; } catch (e) { console.warn(e); }
    G.SAVE.data = TL.keep; TL.on = false; TL.o = null; TL.sb = null; TL.keep = null;
    try { G.RPG.init(); G.RPG.recalc(); } catch (e) {}
    G.mode = 'tenka'; G.MENU.open = false; G.DLG.list = null; if (TK.UI && TK.UI.V && !TK.UI.V.pnl) TK.UI.open('world');
    if (o && o.done) try { o.done(res); } catch (e) { console.warn(e); } }
  /* 結算：我方各兵種剩幾名（場上活著＋還沒出的隊×4）、敵方剩幾名 */
  function tally(c) { const tk = c.tk || {}, my = {}, foe = {};
    for (const k in tk.pool || {}) my[k] = (tk.pool[k] || 0) * 4; for (const u of c.units || []) if (u.hp > 0) my[u.k] = (my[u.k] || 0) + 1;
    for (const q of (c.foeQ || []).concat(c.spawnQ || [], c.bq || [])) if (q.tk) foe[q.tk] = (foe[q.tk] || 0) + 1;
    if (c.tkLeft) for (const k in c.tkLeft) foe[k] = (foe[k] || 0) + c.tkLeft[k]; else for (const e of G.E) if (e.kz && !e.wo && e.st !== 'dead' && e.tkK) foe[e.tkK] = (foe[e.tkK] || 0) + 1;
    return { ok: !!(c.res && c.res.ok), why: (c.res && c.res.why) || '', my, foe, kills: c.kills || 0, bhp: c.bhpMax ? c.bhp / c.bhpMax : 0 }; }
  TL.abort = () => { const c = G.TK.KZ && G.TK.KZ.c; leave(c ? Object.assign(tally(c), { ok: false, why: '撤退' }) : { ok: false, why: '撤退' }); };
  /* 本傳合戰結算後 1.5 秒回天下爭霸（在合戰自己回城之前）；09_main 每格呼叫 */
  TL.tick = function () { if (!TL.on) return; const K = G.TK.KZ, c = K && K.c;
    if (c && c.done && c.res) { if (!TL.endT) TL.endT = G.t + 90; if (G.t >= TL.endT) leave(tally(c)); } };
})();
