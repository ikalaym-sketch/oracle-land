/* ==========================================================================
 * 檔案    : js/430_tk_live.js
 * 版本    : r3.817.0  (2026-12-20)　新增：天下爭霸戰鬥改用本傳引擎——第 0 期（進出本傳引擎、隔離本傳存檔、天下爭霸數值上場）；r3.817.0：開戰面板「親自操作」野戰接本傳引擎（fromBattle：兵力、武將、地圖照這一戰，打完照剩兵寫回 406）；加盾減傷；r3.817.0：攻城／守城（BT.start→432）、探索試煉（fromExp）、戰中倒下負傷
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
    const s0 = G.STORY.step; G.STORY.step = function () { if (TL.on) { if (G.KBPHYS) G.KBPHYS(); return; } return s0.apply(this, arguments); };   /* 劇情不跑，擊退／浮空物理照跑（不然盟友被打飛會卡在空中） */
    if (G.STORY.later) { const l0 = G.STORY.later; G.STORY.later = function () { if (TL.on) return; return l0.apply(this, arguments); }; }
  }, 1500);
  /* ---------- 進場 ---------- */
  (function hk2() { if (!G.hurtHero) return setTimeout(hk2, 50); const hh = G.hurtHero; G.hurtHero = function (d) { if (TL.on && G.H.tkSh > G.t) arguments[0] = d * 0.6; return hh.apply(this, arguments); }; })();   /* 合戰中被加盾（小雪）：受傷 -40% */
  TL.start = function (o) { if (TL.on) return false; const keep = G.SAVE.data; if (G.UI) { G.UI.ban = null; if (G.UI.bq) G.UI.bq.length = 0; }   /* 之前排著的橫幅不帶進合戰 */
    const sb = JSON.parse(JSON.stringify(keep || G.SAVE.fresh())); sb.flags = sb.flags || {}; sb.flags.prologue = sb.flags.prologue || 1; sb.flags.downs = 0;
    sb.kz = { gk: 0, lv: {}, dl: {}, up: {}, br: {}, kamon: 0, sel: (o.units || ['spear', 'shield', 'bow', 'gun']).slice(0, 4), clr: {} };
    const gens = (o.gens || [{ n: o.hero, k: 'spear', teams: 0 }]).map(q => Object.assign({}, q)), pool = {};
    for (const q of gens) if (q.k) pool[q.k] = (pool[q.k] || 0) + (q.teams || 0);   /* 一位武將帶一種兵 */
    if (sb.rpg) { const ps = gens.map(q => { const at = ((TK.D.HB[q.n] || {}).at || ''), m = /^p_(\w+?)_\d+$/.exec(at); return m ? m[1] : null; }).filter(Boolean).slice(0, 2);   /* 夥伴類武將＝本傳夥伴出戰位 */
      sb.rpg.party = [ps[0] || null, ps[1] || null]; for (const id of ps) { if (id === 'shiro') sb.flags.shiroJoin = 1; else sb.flags['join_' + id] = 1; sb.rpg.comp = sb.rpg.comp || {}; sb.rpg.comp[id] = Object.assign({}, sb.rpg.comp[id] || {}, { lv: o.lv, exp: 0 }); } }
    sb.war = { mode: o.mode || 'home', ch: 0, map: o.map, diff: { off: 0, i: 0, n: '普通', hp: 1, atk: 1, drop: 0, q: 0 }, tk: { lv: o.lv, gens, pool: o.gens ? pool : Object.assign({}, o.pool || {}), out: {}, foe: Object.assign({}, o.foe || {}), fg: o.fg || [], cap: o.cap || 40, build: !!o.build, title: o.title || '野戰', sub: o.sub || '', ekamon: o.ekamon, bf: o.bf || null, gid: o.gid || 0, sg: !!o.S, sgSide: o.sgSide || 0, ef: o.ef || null, exp: o.exp || null, watch: o.watch === undefined ? undefined : !!o.watch } }; TL.S = o.S || null;
    if (sb.rpg) { const r = sb.rpg, w = r.eq && r.eq.weapon; r.lv = o.lv; r.pk = 0; r.eq = w ? { weapon: Object.assign({}, w, { aff: [], set: null, rn: 0, sock: [], lk: 0 }) } : {}; r.bag = []; }   /* 不帶本傳裝備：只留武器種類（招式照武器），詞條、套裝、靈紋、勾玉全拿掉 */
    TL.keep = keep; TL.sb = sb; TL.o = o; TL.on = true; TL.mode0 = G.mode; TL.t0 = G.t; TL.endT = 0;
    G.SAVE.data = sb; G.MENU.open = false; G.DLG.list = null;
    const H = G.H; G.RPG.init(); G.RPG.recalc(); H.hp = H.hpMax; H.dashCd = 0; H.cd = {}; H.act = null; H.inv = 0;
    G.mode = 'play'; G.playT = 0; G.SC.enter(o.map); return true; };
  /* ---------- 離場：換回存檔、回天下爭霸 ---------- */
  function leave(res) { if (!TL.on) return; const o = TL.o; try { if (TK.SG && TK.SG.clean) TK.SG.clean(); } catch (e) {}   /* 攻城戰加的牆障礙拿掉 */
    try { const B = G.BOSS; if (B) { for (const e of B.allies.slice()) B.allyEnd(e); B.enc = null; B.foes.length = 0; for (const k of ['fx', 'proj', 'zones', 'tg', 'props']) if (B[k]) B[k].length = 0; } if (G.MALLY) G.MALLY.clear(); } catch (e) { console.warn('tk live clean', e); }   /* 友軍頭目、敵方頭目、地圖武將不帶回本傳 */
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
    const expW = c.ex ? Math.max(0, c.ex.w) : 0, GN = G.TK.KZ && G.TK.KZ.GEN, down = (tk.gens || []).filter(q => q.n && !q.anon && (q.dead || q.downs > 0)).map(q => q.n);   /* 戰中倒下過的我方武將（戰後負傷） */
    return { ok: !!(c.res && c.res.ok), why: (c.res && c.res.why) || '', my, foe, down, expW, kills: c.kills || 0, bhp: c.bhpMax ? c.bhp / c.bhpMax : 0 }; }
  /* ---------- 天下爭霸開戰面板「親自操作」（野戰）：照這一戰的兩方兵力、武將開本傳引擎合戰，打完照剩下的兵寫回（406 resolve） ---------- */
  const KK = { yari: 'spear', tate: 'shield', yumi: 'bow', teppo: 'gun', nin: 'ninja', musha: 'samurai' }, TT = { spear: 'yari', shield: 'tate', bow: 'yumi', gun: 'teppo', ninja: 'nin', samurai: 'musha' };
  function gensOf(sd) { if (sd.u && sd.u.length) { const L = sd.u.filter(u => u.c > 0 && KK[u.k]).map(u => ({ n: u.n || '', anon: u.n ? 0 : 1, k: KK[u.k], teams: u.c })); for (const n of sd.H || []) if (n && !L.some(q => q.n === n)) L.push({ n, k: L[0] ? L[0].k : 'spear', teams: 0 }); return L; }   /* 出征單位：一位武將帶幾隊什麼兵 */
    const ks = Object.keys(sd.tr || {}).filter(k => sd.tr[k] > 0).sort((a, b) => sd.tr[b] - sd.tr[a]), H = (sd.H || (sd.u || []).map(u => u.n) || []).filter(Boolean), L = [];
    ks.forEach((k, i) => { const n = H[i]; if (n) L.push({ n, k: KK[k], teams: sd.tr[k] }); else L.push({ n: '', anon: 1, k: KK[k], teams: sd.tr[k] }); });   /* 沒武將帶的兵：照樣出陣（無頭像） */
    for (let i = ks.length; i < H.length; i++) L.push({ n: H[i], k: L[0] ? L[0].k : 'spear', teams: 0 }); return L; }
  TL.can = p => { const b = TK.battleOf && TK.battleOf(p); return !!(b && (p.k === 'field' || (p.k === 'siege' && b.site && TK.SG)) && [b.A, b.B].some(s => s.f === TK.S.pf)); };
  TL.fromBattle = function (p, after, opt) { opt = opt || {}; const b = TK.battleOf(p); if (!TL.can(p)) return false; const si = b.A.f === TK.S.pf ? 0 : 1, me = si ? b.B : b.A, en = si ? b.A : b.B;
    const S = p.k === 'siege' ? TK.BAT.start(p) : null, F = S ? S.F : TK.BAT.field(b);   /* 攻城、守城：409 照這一戰建城牆、設施、器具（432 接到本傳引擎） */
    if (p.k === 'siege' && !S) return false;
    const gens = gensOf(me), foe = {}; for (const k in en.tr || {}) if (en.tr[k] > 0) foe[KK[k]] = (foe[KK[k]] || 0) + en.tr[k];
    const fg = (en.H || (en.u || []).map(u => u.n) || []).filter(Boolean).map(n => ({ n }));
    const named = gens.filter(q => !q.anon), hero = (named.find(q => (TK.D.HB[q.n] || {}).at === 'hero') || named[0] || {}).n || '蒼真';
    const sc = S ? TK.SG.scene(F) : F.sc, map = sc && G.D.scenes[sc] ? sc : 'WAR_MOMIJI';
    return TL.start({ map, bf: map === sc ? F.bf : null, S, sgSide: si, hero, watch: !!opt.watch, lv: 40, gens, foe, fg, title: S ? (si ? '守城戰' : '攻城戰') : '野戰', ef: en.f || null, sub: (TK.D.FB[en.f] || {}).n || '野武士', ekamon: en.f ? [...en.f].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 8 : 3,
      done: r => { const d = { A: {}, B: {} }, myId = si ? 'B' : 'A', enId = si ? 'A' : 'B';
        for (const [sd, id, rem] of [[me, myId, r.my || {}], [en, enId, r.foe || {}]]) for (const k in sd.tr) { const left = Math.min(sd.tr[k], Math.ceil((rem[KK[k]] || 0) / 4)), dead = sd.tr[k] - left; if (dead > 0) d[id][k] = dead; sd.tr[k] = left; }   /* 4 名＝1 隊，剩一點也算一隊 */
        const win = r.ok ? myId : enId; if (S) { S.done = { win, retreat: r.why === '撤退', rem: [0, 0] }; try { TK.BAT.sgCommit(S); } catch (x) { console.warn('tk sgCommit', x); } TK.BAT.b = null; TL.S = null; }   /* 牆傷、城防設施耐久、器具寫回 */
        const ev = TK.resolve(p, { win, dA: d.A, dB: d.B, live: 1 });
        for (const n of r.down || []) { const h = TK.S.H[n]; if (h && !h.cap && !h.dead) { h.hurt = Math.max(h.hurt || 0, TK.S.t + 2); ev.push({ k: 'hurt', n }); } }   /* 戰中倒下：負傷 2 回合（被俘照 406） */
        if (after) after(ev, r); } }); };
  /* ---------- 探索／試煉（422 EX.go）：據點地圖照本傳生怪，分波；打完照清掉的波數交給 EX.resolve ---------- */
  TL.fromExp = function (bp, after) { const D = TK.D, s0 = D.S[bp.id] || {}, sc = s0.sc && G.D.scenes[s0.sc] ? s0.sc : 'WAR_MOMIJI', EX = TK.EXP, n = EX.waves(bp.id, bp.m), rb = EX.rb(bp.id), r = s0.r;
    const kind = bp.m === 'trial' ? 'yokai' : rb ? rb.k : (EX.yq(bp.id) >= 50 || ((D.N.terr || {})[r] === 'yokai')) ? 'yokai' : 'bandit';
    const gens = (bp.u || []).filter(u => KK[u.k] && (u.n || u.c)).map(u => ({ n: u.n || '', anon: u.n ? 0 : 1, k: KK[u.k], teams: u.c || 0 })), named = gens.filter(q => !q.anon);
    const hero = (named.find(q => (D.HB[q.n] || {}).at === 'hero') || named[0] || {}).n || '蒼真', src = TK.S.X[bp.src], heal = 0.3 * (1 + 0.1 * (src && TK.bonus ? TK.bonus(src, 'wdT') : 0));
    return TL.start({ map: sc, bf: sc === s0.sc ? s0.bf : null, hero, lv: 40, gens, foe: {}, fg: [], title: bp.m === 'trial' ? '試煉' : '探索', sub: s0.n || '',
      exp: { n, kind, yt: D.YT[r] || D.YT.C || [], trial: bp.m === 'trial', lv: bp.lv || 1, bag: bp.bag || 0, heal },
      done: r2 => { const d = {}; for (const k in bp.tr) { const left = Math.min(bp.tr[k], Math.ceil(((r2.my || {})[KK[k]] || 0) / 4)), dead = bp.tr[k] - left; if (dead > 0) d[k] = dead; bp.tr[k] = left; }
        const cleared = r2.ok ? n : Math.max(0, r2.expW || 0); TK.BAT.b = { ex: { n, w: cleared }, done: { retreat: r2.why === '撤退' || r2.why === '時間到' } };   /* EX.resolve 讀 BT.b.ex */
        let ev = []; try { ev = TK.resolve(bp, { win: r2.ok ? 'A' : 'B', dA: d }); } finally { TK.BAT.b = null; } if (after) after(ev, r2); } }); };
  TL.abort = () => { const c = G.TK.KZ && G.TK.KZ.c; leave(c ? Object.assign(tally(c), { ok: false, why: '撤退' }) : { ok: false, why: '撤退' }); };
  /* 本傳合戰結算後 1.5 秒回天下爭霸（在合戰自己回城之前）；09_main 每格呼叫 */
  TL.tick = function () { if (!TL.on) return; const K = G.TK.KZ, c = K && K.c;
    if (c && c.done && c.res) { if (!TL.endT) TL.endT = G.t + 90; if (G.t >= TL.endT) leave(tally(c)); } };
})();
