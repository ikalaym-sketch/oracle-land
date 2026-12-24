/* ==========================================================================
 * 檔案    : js/430_tk_live.js
 * 版本    : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.839.0  (2026-12-25)　天下爭霸：合戰高潮（突入、擊破、總攻、潰逃）與電腦指揮、士氣與城牆調整、戰前戰術；玩測報告修正；浪人來訪、具申提案人輪替；探索戰報、盟約到期、委任保留金；本丸升級鷹架
 * 舊版    : r3.837.0  (2026-12-24)　天下爭霸招式重做：普攻62種三段連段、招式283招16池三級變化、玩家電腦敵將同招；頭目不走劇情機關；每招自己的卡面
 * 舊版    : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
 * 舊版    : r3.833.0  (2026-12-23)　天下爭霸：全武將招式特效、切換武將蒼真留場、蒼真換武器、出征統一、布陣站定、頭目走到前線；特效計數卡死修正；上色改走顯示卡
 * 舊版    : r3.827.0  (2026-12-22)　劇情模式水墨介面：對話框、選單、店舖、圖鑑、合戰面板；城內縮放移動修正；百鬼夜行兩隻快妖會停下喘氣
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
      const st = TK.hs(TL.o.hero), [a, hp, dr] = G.BAL.std(TL.o.lv), H = G.H, old = H.hpMax, K9 = TK.KZ && TK.KZ.TKS, g = K9 ? K9.fx(K9.gen(TL.o.hero), 0, { gen: 1, n: TL.o.hero, main: ((TL.o.gens || []).find(q => !q.anon) || {}).n === TL.o.hero }) : null;
      for (const k in s) if (typeof s[k] === 'number' && !/^_/.test(k)) s[k] = 0;   /* 先清空本傳加成，再填天下爭霸數值 */
      s.atk = Math.round(a * (0.55 + st[1] / 150)); s.hp = Math.round(hp * (0.55 + st[0] / 150)); s.def = Math.round(dr / Math.max(0.05, 1 - dr) * 80);
      s.crit = 5 + Math.round(st[1] / 20); s.critD = 150; s.cdr = Math.min(30, Math.round(st[2] / 6)); s.spd = 0; s.ls = 0; s.mf = 0; s.gf = 0; s._atk0 = s.atk;
      if (g) { if (TL.o.pk && TL.o.pk[0]) g.atk = Math.round(g.atk * (1 + TL.o.pk[0])); s.hp = g.hp; s.atk = g.atk; s.def = g.def; g.mine = 2; H.tks = g; }   /* 照天下爭霸：生命、攻擊（武力）、防禦 */
      R.S = s; H.hpMax = s.hp; H.hp = old && old !== H.hpMax ? Math.max(H.hp > 0 ? 1 : 0, Math.round(H.hpMax * Math.min(1, H.hp / old))) : Math.min(H.hpMax, old ? H.hp : H.hpMax);   /* 上限改變時照比例 */ return s; }; })();
  /* ---------- 天下爭霸的仗不跑本傳劇情、不畫右上任務列（章節完結橫幅、主線目標都是本傳的） ---------- */
  setTimeout(function hk() { if (!G.STORY || !G.STORY.step) return setTimeout(hk, 200);
    const s0 = G.STORY.step; G.STORY.step = function () { if (TL.on) { if (G.KBPHYS) G.KBPHYS(); if (G.mode === 'play') { G.CAMLOOK = null;   /* 劇情頭目開場會把鏡頭固定在場景某處，等劇情演完才放；天下爭霸不演劇情，鏡頭就一直停在別的地方（斯芬克斯） */ const X = G.OLB && G.OLB.GX; if (X) X.step(); if (G.BOSS && G.BOSS.airStep) G.BOSS.airStep(); } return; }   /* r3.833：頭目招式的畫面閃白、變暗、聚電、主角擊飛也要每格推進——原本停住，宙斯等武將一放招，整場畫面就一直蓋著一層白 */ return s0.apply(this, arguments); };   /* 劇情不跑，擊退／浮空物理照跑（不然盟友被打飛會卡在空中） */
    if (G.STORY.later) { const l0 = G.STORY.later; G.STORY.later = function () { if (TL.on) return; return l0.apply(this, arguments); }; }
  }, 1500);
  /* ---------- 進場 ---------- */
  /* 蒼真在合戰中：招式鍵（c1～c3）＋技 A＝這把武器原本的 4 個技能（天下爭霸招式表的順序），奧義＝這把武器的奧義；本傳的招式、技 B、秘傳不出現 */
  /* 合戰中：本傳的閒聊泡泡、劇情對話（沙盒存檔裡的任務進度會觸發）一律不出 */
  (function hkD() { if (!G.BANTER || !G.BANTER.say || !G.DLG || !G.DLG.start) return setTimeout(hkD, 50); const sy = G.BANTER.say, ds = G.DLG.start; G.BANTER.say = function () { if (TL.on) return; return sy.apply(this, arguments); }; if (G.BANTER.draw) { const bd = G.BANTER.draw; G.BANTER.draw = function () { if (TL.on) return; return bd.apply(this, arguments); }; } G.DLG.start = function () { if (TL.on) return; return ds.apply(this, arguments); }; })();
  (function hk4() { const W = G.WPN; if (!W || !W.lv) return setTimeout(hk4, 50); const lv0 = W.lv;
    W.tk4 = () => (G.TK.KZ && G.TK.KZ.pos && !G.TK.KZ.hRun ? null : W.tk4R());   /* hRun：電腦操作蒼真的那一格 */ W.tk4R = () => { if (!TL.on) return null; const T = ((TK.D && TK.D.SKL) || {})['蒼真'], w = T && T.wpns && T.wpns[W.curId()], wp = W.cur(); if (!w || !wp || !wp.SK) return null; if (W._tk4 && W._tk4w === W.curId()) return W._tk4;
      const m = {}, ks = ['c1', 'c2', 'c3', 'skA']; let i = 0; for (const r of w.s) { const id = r[0].replace(/_basic$/, ''); if (wp.SK[id] && i < 4) m[ks[i++]] = id; } W._tk4 = i ? m : null; W._tk4w = W.curId(); return W._tk4; };
    W.lv = function (sid) { const v = lv0.apply(this, arguments); return TL.on && !v && W.tk4R() ? 1 : v; }; })();   /* 合戰沙盒：還沒學的技能也能用（Lv1） */
  (function hkC() { const W = G.WPN; if (!W || !W.chain) return setTimeout(hkC, 50); const ch0 = W.chain; W.chain = function () { const c = ch0.apply(this, arguments); return TL.on && c ? [c[0], null, null] : c; }; })();   /* 合戰中招式鍵只出第一段（一鍵一招，不接連段、不出秘傳） */
  (function hk2() { if (!G.hurtHero) return setTimeout(hk2, 50); const hh = G.hurtHero; G.hurtHero = function (d) { if (TL.on && G.H.tkSh > G.t) arguments[0] = d * 0.6; return hh.apply(this, arguments); }; })();   /* 合戰中被加盾（小雪）：受傷 -40% */
  TL.mob = () => { try { return matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } };   /* 手機：場上人數上限降到 26（卡頓） */
  TL.start = function (o) { if (TL.on) return false; const keep = G.SAVE.data; if (G.UI) { G.UI.ban = null; if (G.UI.bq) G.UI.bq.length = 0; }   /* 之前排著的橫幅不帶進合戰 */
    const sb = G.SAVE.fresh(); for (const k of ['zoom', 'textSpeed', 'font', 'bgm', 'sfx', 'sfxV', 'gfx', 'glr', 'pad', 'vib']) if (keep && keep[k] !== undefined) sb[k] = keep[k];   /* 全新空白存檔：不帶本傳的外觀、被動修煉、名物、任務進度（只留畫面、音量設定） */
    sb.flags.prologue = 1; sb.flags.downs = 0; sb.rpg = G.RPG.fresh(); { const hw = o.wpn || ((o.gens || []).find(q => q.n === o.hero) || {}).w || heroW(o); if (hw && G.WPN && G.WPN.BY && G.WPN.BY[hw]) { sb.rpg.weapon = hw; sb.rpg.wp[hw] = { lv: 1, exp: 0 }; } }   /* 武器＝出征時選的那把 */
    sb.kz = { gk: 0, lv: {}, dl: {}, up: {}, br: {}, kamon: 0, sel: (o.units || ['spear', 'shield', 'bow', 'gun']).slice(0, 4), clr: {} };
    const gens = (o.gens || [{ n: o.hero, k: 'spear', teams: 0 }]).map(q => Object.assign({}, q)), pool = {};
    for (const q of gens) if (q.k) pool[q.k] = (pool[q.k] || 0) + (q.teams || 0);   /* 一位武將帶一種兵 */
    if (sb.rpg) { const ps = gens.map(q => { const at = ((TK.D.HB[q.n] || {}).at || ''), m = /^p_(\w+?)_\d+$/.exec(at); return m ? m[1] : null; }).filter(Boolean).slice(0, 4);   /* 夥伴類武將＝本傳夥伴出戰位 */
      sb.rpg.party = ps.concat([null, null]).slice(0, Math.max(2, ps.length)); for (const id of ps) { if (id === 'shiro') sb.flags.shiroJoin = 1; else sb.flags['join_' + id] = 1; sb.rpg.comp = sb.rpg.comp || {}; sb.rpg.comp[id] = Object.assign({}, sb.rpg.comp[id] || {}, { lv: o.lv, exp: 0 }); } }
    sb.war = { mode: o.mode || 'home', ch: 0, map: o.map, diff: { off: 0, i: 0, n: '普通', hp: 1, atk: 1, drop: 0, q: 0 }, tk: { lv: o.lv, gens, pool: o.gens ? pool : Object.assign({}, o.pool || {}), out: {}, foe: Object.assign({}, o.foe || {}), fg: o.fg || [], pk: o.pk || [0, 0], fl: o.fl || null, noRe: o.noRe ? 1 : 0, cap: o.cap || (TL.mob() ? 26 : 40), build: !!o.build, title: o.title || '野戰', sub: o.sub || '', ekamon: o.ekamon, bf: o.bf || null, gid: o.gid || 0, sg: !!o.S, sgSide: o.sgSide || 0, ef: o.ef || null, exp: o.exp || null, wi: o.wi || [], mk: o.mk || null, tv: o.tv || [{}, {}], ter: o.ter || 'plain', amb: o.amb === undefined ? -1 : o.amb, sp0: o.sp0 || null, fn: o.fn || [], fwi: (o.fwi || []).slice(), watch: o.watch === undefined ? undefined : !!o.watch, plan: o.plan || null } }; TL.S = o.S || null;
    if (sb.rpg) { const r = sb.rpg, w = r.eq && r.eq.weapon; r.lv = o.lv; r.pk = 0; r.eq = w ? { weapon: Object.assign({}, w, { aff: [], set: null, rn: 0, sock: [], lk: 0 }) } : {}; r.bag = []; }   /* 不帶本傳裝備：只留武器種類（招式照武器），詞條、套裝、靈紋、勾玉全拿掉 */
    TL.keep = keep; TL.sb = sb; TL.o = o; TL.on = true; TL.mode0 = G.mode; TL.t0 = G.t; TL.endT = 0;
    G.SAVE.data = sb; G.MENU.open = false; G.DLG.list = null;
    const H = G.H; G.RPG.init(); G.RPG.recalc(); H.hp = H.hpMax; H.dashCd = 0; H.cd = {}; H.act = null; H.inv = 0;
    if (G.BANTER) { G.BANTER.cur = null; if (G.BANTER.queue) G.BANTER.queue.length = 0; } G.mode = 'play'; G.playT = 0; G.SC.enter(o.map); if (G.UI) G.UI.layout(); return true; };   /* 換成合戰的 8 鍵排列 */
  /* 沒寫武器的仗（守城等）：用武將資料上記的那把（435 出征頁選的） */
  function heroW(o) { const h = TK.S && TK.S.H && TK.S.H[o.hero]; return (h && h.w) || null; }
  /* ---------- 離場：換回存檔、回天下爭霸 ---------- */
  function leave(res) { if (!TL.on) return; const o = TL.o; try { TL.reinEnd(); } catch (e) { console.warn('tk rein end', e); } TL.errs = []; try { if (TK.SG && TK.SG.clean) TK.SG.clean(); } catch (e) {}   /* 攻城戰加的牆障礙拿掉 */
    try { const B = G.BOSS; if (B) { for (const e of B.allies.slice()) B.allyEnd(e); B.enc = null; B.foes.length = 0; for (const k of ['fx', 'proj', 'zones', 'tg', 'props']) if (B[k]) B[k].length = 0; } if (G.MALLY) G.MALLY.clear(); if (G.OLB && G.OLB.GX) G.OLB.GX.reset(); } catch (e) { console.warn('tk live clean', e); }   /* 友軍頭目、敵方頭目、地圖武將不帶回本傳 */
    try { if (G.TK.KZ) { if (G.TK.KZ.clearQ) G.TK.KZ.clearQ(); if (G.TK.KZ.FXK && G.TK.KZ.FXK.drop) G.TK.KZ.FXK.drop(); G.TK.KZ.NT = null; G.TK.KZ.look = null; G.TK.KZ.camF = null; G.TK.KZ.on = false; G.TK.KZ.c = null; G.TK.KZ.menu = null; G.TK.KZ.pos = null; } if (G.EV) G.EV.cur = null; G.E.length = 0; if (G.LOOT) G.LOOT.length = 0; } catch (e) { console.warn(e); }
    if (G.SC) G.SC.lock = {}; delete G.H.tks; delete G.H.tkMv; for (const P of (G.PARTY && G.PARTY.list) || []) if (P) delete P.tkMv; G.SAVE.data = TL.keep; TL.on = false; TL.pz = null; if (G.GLR) G.GLR.TK = null; if (G.UI) G.UI.layout(); TL.o = null; TL.sb = null; TL.keep = null;
    try { G.RPG.init(); G.RPG.recalc(); } catch (e) {}
    G.mode = 'tenka'; G.MENU.open = false; G.DLG.list = null; if (TK.UI && TK.UI.V && !TK.UI.V.pnl && !['world', 'region'].includes(TK.UI.V.scr)) TK.UI.open('world');   /* 打完回到原本的畫面（地區畫面就留在地區） */
    try { bring(res); } catch (e) { console.warn('tk bring', e); }
    if (o && o.done) try { o.done(res); } catch (e) { console.warn(e); } }
  /* 結算：我方各兵種剩幾名（場上活著＋還沒出的隊×4）、敵方剩幾名 */
  function tally(c) { const tk = c.tk || {}, my = {}, foe = {};
    for (const k in tk.pool || {}) my[k] = (tk.pool[k] || 0) * 4; const R1 = o => Math.max(0, Math.min(1, o.hp / (o.hpMax || 1))); for (const u of c.units || []) if (u.hp > 0) my[u.k] = (my[u.k] || 0) + R1(u);   /* 受傷的兵照剩餘生命算 */
    for (const q of (c.foeQ || []).concat(c.spawnQ || [], c.bq || [])) if (q.tk) foe[q.tk] = (foe[q.tk] || 0) + 1;
    if (c.tkLeft) for (const k in c.tkLeft) foe[k] = (foe[k] || 0) + c.tkLeft[k]; else for (const e of G.E) if (e.kz && !e.wo && e.st !== 'dead' && e.tkK && !e.tkGen) foe[e.tkK] = (foe[e.tkK] || 0) + R1(e);
    const expW = c.ex ? Math.max(0, c.ex.w) : 0, GN = G.TK.KZ && G.TK.KZ.GEN, down = (tk.gens || []).filter(q => q.n && !q.anon && (q.dead || q.downs > 0)).map(q => q.n);   /* 戰中倒下過的我方武將（戰後負傷） */
    return { ok: !!(c.res && c.res.ok), why: (c.res && c.res.why) || '', turn: TK.KZ.MO ? TK.KZ.MO.top(c) : [], my, foe, down, expW, kills: c.kills || 0, bhp: c.bhpMax ? c.bhp / c.bhpMax : 0, items: (c.items || []).slice(), wi0: (tk.wi || []).slice(), capt: c.capt ? 1 : 0, capt2: c.capt2 ? 1 : 0, rice: Math.max(0, (c.rice || 0) - (c.rice0 || 0)), exN: c.ex && c.ex.N ? [c.ex.N - (c.ex.left === undefined ? c.ex.N : c.ex.left), c.ex.N] : null }; }
  /* 戰後帶回（r3.818.2）：沒用完的合戰道具收進勢力倉庫、戰中多拿到的兵糧換成勢力的糧 */
  function bring(res) { const S = TK.S, fs = S && S.F[S.pf]; if (!fs || !res) return; const got = [], WL = (TK.D.N.warItem || {}).list || {}; fs.wi = fs.wi || {};
    { const L = (res.items || []).slice(); for (const k of res.wi0 || []) { const i = L.indexOf(k); if (i >= 0) L.splice(i, 1); else if (fs.wi[k] > 0) fs.wi[k]--; } res.items = L; }   /* 出征帶的：用掉才扣，沒用掉的不重複加 */
    for (const k of res.items || []) if (WL[k]) { fs.wi[k] = (fs.wi[k] || 0) + 1; got.push(WL[k].n); } if (res.rice > 0) { fs.res.food += res.rice; got.push('糧 +' + res.rice); }
    const cnt = {}; for (const g of got) cnt[g] = (cnt[g] || 0) + 1; const G2 = Object.keys(cnt).map(k => k + (cnt[k] > 1 ? '×' + cnt[k] : '')); if (G2.length && fs.capId) TK.log(fs.capId, { k: 'big', n: '戰場帶回　' + G2.join('、') }); res.got = G2; }
  /* ---------- 天下爭霸開戰面板「親自操作」（野戰）：照這一戰的兩方兵力、武將開本傳引擎合戰，打完照剩下的兵寫回（406 resolve） ---------- */
  const KK = { yari: 'spear', tate: 'shield', yumi: 'bow', teppo: 'gun', nin: 'ninja', musha: 'samurai' }, TT = { spear: 'yari', shield: 'tate', bow: 'yumi', gun: 'teppo', ninja: 'nin', samurai: 'musha' };
  function gensOf(sd) { if (sd.u && sd.u.length) { const L = sd.u.filter(u => u.c > 0 && KK[u.k]).map(u => ({ n: u.n || '', anon: u.n ? 0 : 1, k: KK[u.k], teams: u.c, w: u.w })); for (const n of sd.H || []) if (n && !L.some(q => q.n === n)) L.push({ n, k: L[0] ? L[0].k : 'spear', teams: 0 }); return L; }   /* 出征單位：一位武將帶幾隊什麼兵 */
    const ks = Object.keys(sd.tr || {}).filter(k => sd.tr[k] > 0).sort((a, b) => sd.tr[b] - sd.tr[a]), H = (sd.H || (sd.u || []).map(u => u.n) || []).filter(Boolean), L = [];
    ks.forEach((k, i) => { const n = H[i]; if (n) L.push({ n, k: KK[k], teams: sd.tr[k] }); else L.push({ n: '', anon: 1, k: KK[k], teams: sd.tr[k] }); });   /* 沒武將帶的兵：照樣出陣（無頭像） */
    for (let i = ks.length; i < H.length; i++) L.push({ n: H[i], k: L[0] ? L[0].k : 'spear', teams: 0 }); return L; }
  /* 戰後結算用：打之前先記武將經驗、金糧、俘虜，打完比較 */
  const snap = L => { const S = TK.S, f = S.F[S.pf], h = {}; for (const n of L) if (n && S.H[n]) h[n] = [S.H[n].lv || 1, S.H[n].xp || 0, S.H[n].hurt || 0]; return { h, g: f.res.gold, fo: f.res.food, p: S.P.map(q => q.n) }; };
  const diff = q => { const S = TK.S, f = S.F[S.pf], xp = [], hurt = [], P = S.P.filter(z => !q.p.includes(z.n)), tot = (a, b) => { let v = 0; for (let l = a; l < b; l++) v += TK.xpNeed(l); return v; }; for (const n in q.h) { const h = S.H[n]; if (!h) continue; xp.push([n, Math.max(0, tot(q.h[n][0], h.lv) + (h.xp || 0) - q.h[n][1]), q.h[n][0], h.lv]); if ((h.hurt || 0) > q.h[n][2]) hurt.push(n); } return { xp, hurt, cap: P.filter(z => z.by === S.pf).map(z => z.n), lost: P.filter(z => S.H[z.n] && S.H[z.n].f === S.pf).map(z => z.n), gold: f.res.gold - q.g, food: f.res.food - q.fo }; };
  TL.can = p => { const b = TK.battleOf && TK.battleOf(p); return !!(b && (p.k === 'field' || (p.k === 'siege' && b.site && TK.SG)) && [b.A, b.B].some(s => s.f === TK.S.pf)); };
  /* 一方的全軍加成：研發＋在場武將的特性、名物（412 sideTV）＋同伴關係＋夜之王吸血＋鬼宴（上一場打贏）＋伏兵倍率 */
  const tvOf = (sd, k) => { const L = (sd.H || (sd.u || []).map(u => u.n) || []).filter(Boolean), o = Object.assign({}, sd.f && TK.sideTV ? TK.sideTV(sd.f, L) : {}), F = sd.f && TK.S.F[sd.f], rl = TK.hrelArmyK ? TK.hrelArmyK(L) : 0, nt = L.reduce((a, n) => a + (TK.hv ? TK.hv(n, 'night', 'x') : 0), 0);
    o.allAtk = (o.allAtk || 0) + (rl || 0) + (F && F.feast ? o.feast || 0 : 0) + ((k || 1) - 1); if (nt) o.steal = (o.steal || 0) + nt; return o; };
  /* 開場靈力：基本＋研發＋城內事件留下的靈氣；有神社的城守城 ×1.5 */
  const spOf = (sd, V, site, def) => { const Y = ((TK.D.N.mil || {}).yk || {}).sp || {}, F = sd.f && TK.S.F[sd.f], b = F && F.spB && F.spB.u >= TK.S.t ? F.spB.v : 0; if (b) delete F.spB; const x = def && site && TK.S.X[site]; return ((Y.start || 30) + (V.spStart || 0) + b) * (x && x.city && (x.b || []).some(q => q && q.k === 'jinja' && q.t) ? 1.5 : 1); };
  TL.fromBattle = function (p, after, opt) { opt = opt || {}; const b = TK.battleOf(p); if (!TL.can(p)) return false; const si = b.A.f === TK.S.pf ? 0 : 1, me = si ? b.B : b.A, en = si ? b.A : b.B;
    const tv = [me, en].map(q => tvOf(q, (q.k || 1) / (1 + (q.pk || 0)))), sp0 = [me, en].map((q, i) => spOf(q, tv[i], b.site, p.k === 'siege' && i === (si ? 0 : 1))), ter = (TK.D.N.terr || {})[b.r] || 'plain', amb = b.amb ? (b.amb === (si ? 'B' : 'A') ? 0 : 1) : -1;
    const S = p.k === 'siege' ? TK.BAT.start(p) : null, F = S ? S.F : TK.BAT.field(b);   /* 攻城、守城：409 照這一戰建城牆、設施、器具（432 接到本傳引擎） */
    if (p.k === 'siege' && !S) return false;
    const gens = gensOf(me), foe = {}; for (const k in en.tr || {}) if (en.tr[k] > 0) foe[KK[k]] = (foe[KK[k]] || 0) + en.tr[k];
    /* 大軍：雙方照同一個比例縮小（多的一方最多 per.max 隊），一名士兵代表更多隊；打完照同一比例換算回來 */
    const PM = ((TK.D.N.mil || {}).per || {}).max || 60, tg = gens.reduce((a, q) => a + (q.teams || 0), 0), tf = Object.values(foe).reduce((a, v) => a + v, 0), per = Math.max(1, Math.max(tg, tf) / PM), sc2 = [{}, {}];
    for (const q of gens) if (q.teams > 0) { q.teams = Math.max(1, Math.round(q.teams / per)); sc2[0][q.k] = (sc2[0][q.k] || 0) + q.teams; } for (const k in foe) { foe[k] = Math.max(1, Math.round(foe[k] / per)); sc2[1][k] = foe[k]; }
    const NG = 6, isH = q => (TK.D.HB[q.n] || {}).at === 'hero'; { const nm = gens.filter(q => !q.anon), hi = nm.findIndex(isH); if (hi >= NG) { gens.splice(gens.indexOf(nm[hi]), 1); gens.unshift(nm[hi]); } let c9 = 0; for (const q of gens) if (!q.anon && ++c9 > NG) { q.anon = 1; q.n = ''; } }   /* 一邊最多 6 名武將上場，其他人的兵照樣出 */
    const fg = (en.H || (en.u || []).map(u => u.n) || []).filter(Boolean).slice(0, NG).map(n => ({ n }));
    const fl = {}; { const L = gensOf(en), all = L.filter(q => q.n).map(q => q.n); for (const q of L) if (q.n && !fl[q.k]) fl[q.k] = q.n; fl._ = all[0] || null; }   /* 敵方各兵種由誰帶（帶兵加成跟我方同一套） */
    const named = gens.filter(q => !q.anon), hero = (named.find(q => (TK.D.HB[q.n] || {}).at === 'hero') || named[0] || {}).n || '蒼真';
    const sc = S || F.big ? TK.SG.scene(F) : F.sc, map = sc && G.D.scenes[sc] ? sc : 'WAR_MOMIJI';
    const arm = TK.S.A.find(a => a.id === (p.k === 'field' ? (si ? p.B : p.A) : si ? -1 : p.a)), wi = TK.BAT.wiPick(me.f, arm && arm.wi), sm = o => Object.values(o).reduce((a, v) => a + v, 0), mk = [me, en].map((q, i) => (sm(sc2[i]) ? TK.teams(q.tr) / sm(sc2[i]) : 1));   /* wi：這支部隊帶的道具（守城、沒選＝庫存最多的兩種）；mk：場上一隊代表幾隊 */
    TL.errs = []; TL.rb = { me, en, si, site: b.site || (TK.D.RS[b.r] || [])[0], atk: [p.k === 'siege' && si === 0, p.k === 'siege' && si === 1], n: [0, 0], used: [[], []], q: [], aiT: 0, per, sc: sc2 }; const RB = TL.rb;   /* r3.825：即時合戰的援兵（雙方） */
    return TL.start({ map, bf: map === sc ? F.bf : null, S, sgSide: si, hero, watch: !!opt.watch, plan: opt.plan, lv: 40, gens, foe, fg, pk: [me.pk || 0, en.pk || 0], fl, wi, mk, tv, ter, amb, sp0, fn: [me.f, en.f], fwi: en.f ? TK.BAT.wiPick(en.f, (TK.S.A.find(a => a.id === (p.k === 'field' ? (si ? p.A : p.B) : si ? p.a : -1)) || {}).wi) : [], title: S ? (si ? '守城戰' : '攻城戰') : '野戰', ef: en.f || null, sub: (TK.D.FB[en.f] || {}).n || '野武士', ekamon: en.f ? [...en.f].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 8 : 3,
      done: r => { const d = { A: {}, B: {} }, myId = si ? 'B' : 'A', enId = si ? 'A' : 'B';
        const n0 = [TK.teams(me.tr), TK.teams(en.tr)];
        for (const [sd, id, rem, sc] of [[me, myId, r.my || {}, RB.sc[0]], [en, enId, r.foe || {}, RB.sc[1]]]) for (const k in sd.tr) { const t = sc[KK[k]] || 0, left = t ? Math.min(sd.tr[k], Math.ceil(sd.tr[k] * (rem[KK[k]] || 0) / (t * 4) - 1e-6)) : sd.tr[k], dead = sd.tr[k] - left; if (dead > 0) d[id][k] = dead; sd.tr[k] = left; }   /* 剩下的比例 × 原本的隊數 */
        const n1 = [TK.teams(me.tr), TK.teams(en.tr)], sn = snap(me.H.concat(r.down || []));
        const win = r.ok ? myId : enId; if (S) { S.done = { win, retreat: r.why === '撤退', rem: [0, 0] }; try { TK.BAT.sgCommit(S); } catch (x) { console.warn('tk sgCommit', x); } TK.BAT.b = null; TL.S = null; }   /* 牆傷、城防設施耐久、器具寫回 */
        const ev = TK.resolve(p, { win, dA: d.A, dB: d.B, live: 1, capt: [r.capt && me.f, r.capt2 && en.f].filter(Boolean), why: r.ok ? '' : (r.why || '') });
        for (const n of r.down || []) { const h = TK.S.H[n]; if (h && !h.cap && !h.dead) { h.hurt = Math.max(h.hurt || 0, TK.S.t + 2); ev.push({ k: 'hurt', n }); } }   /* 戰中倒下：負傷 2 回合（被俘照 406） */
        r.sum = Object.assign(diff(sn), { md: S ? (si ? '守城' : '攻城') : '野戰', at: S ? TK.MAP.siteName(b.site) : TK.D.R[b.r].n, en: en.f || '', n0, n1, per: RB.per }); if (after) after(ev, r); } }); };
  /* ---------- 探索／試煉（422 EX.go）：據點地圖照本傳生怪，分波；打完照清掉的波數交給 EX.resolve ---------- */
  TL.fromExp = function (bp, after) { TK.SG.reg(); const D = TK.D, s0 = D.S[bp.id] || {}, bf0 = TK.siteBf ? TK.siteBf(bp.id) : s0.bf, sc = bf0 ? s0.sc : 'TKB_' + (((TK.D.N.terr || {})[s0.r]) || 'plain'),   /* r3.826：探索一律用這個據點自己的地圖；只有本傳俯視城鎮（hub）才用這一區地形的戰場圖 */ EX = TK.EXP, n = EX.waves(bp.id, bp.m, bp.lv), rb = EX.rb(bp.id), r = s0.r;
    const kind = bp.m === 'trial' ? 'yokai' : rb ? rb.k : (EX.yq(bp.id) >= 50 || ((D.N.terr || {})[r] === 'yokai')) ? 'yokai' : 'bandit';
    const gens = (bp.u || []).filter(u => KK[u.k] && (u.n || u.c)).map(u => ({ n: u.n || '', anon: u.n ? 0 : 1, k: KK[u.k], teams: u.c || 0 })), named = gens.filter(q => !q.anon);
    const hero = (named.find(q => (D.HB[q.n] || {}).at === 'hero') || named[0] || {}).n || '蒼真', src = TK.S.X[bp.src], heal = 0.3 * (1 + 0.1 * (src && TK.bonus ? TK.bonus(src, 'wdT') : 0));
    const wk = TL.wildK(bp, rb);   /* r3.826：野怪強度（天下爭霸自己的設定，不照本傳等級） */
    const me9 = { f: TK.S.pf, H: bp.H }, tv = [tvOf(me9), {}];
    return TL.start({ map: sc, bf: sc === s0.sc ? bf0 : null, hero, lv: 40, gens, foe: {}, fg: [], tv, ter: (D.N.terr || {})[r] || 'plain', sp0: [spOf(me9, tv[0]), 0], fn: [TK.S.pf, ''], title: bp.m === 'trial' ? '試煉' : '探索', sub: s0.n || '',
      exp: { n, kind, yt: D.YT[r] || D.YT.C || [], rf: TL.regFoes(r, bp.id), trial: bp.m === 'trial', lv: bp.lv || 1, bag: bp.bag || 0, heal, wk, rb: rb ? rb.lv || 1 : 0 },
      done: r2 => { const d = {}; for (const k in bp.tr) { const left = Math.min(bp.tr[k], Math.ceil(((r2.my || {})[KK[k]] || 0) / 4)), dead = bp.tr[k] - left; if (dead > 0) d[k] = dead; bp.tr[k] = left; }
        const cleared = r2.ok ? n : Math.max(0, r2.expW || 0); TK.BAT.b = { ex: { n, w: cleared }, done: { retreat: r2.why === '撤退' || r2.why === '時間到' } };   /* EX.resolve 讀 BT.b.ex */
        const n1 = TK.teams(bp.tr), n0 = n1 + TK.teams(d), sn = snap(bp.H || []), yq0 = EX.yq(bp.id); let ev = []; try { ev = TK.resolve(bp, { win: r2.ok ? 'A' : 'B', dA: d }); } finally { TK.BAT.b = null; }
        r2.sum = Object.assign(diff(sn), { md: bp.m === 'trial' ? '試煉' : '探索', at: TK.MAP.siteName(bp.id), n0: [n0, 0], n1: [n1, 0], ex: [cleared, n], exN: r2.ok && r2.exN ? [r2.exN[1], r2.exN[1]] : r2.exN, cost: (bp.bag || 0) * 300, yq: [yq0, EX.yq(bp.id)] }); if (after) after(ev, r2); } }); };
  /* ---------- r3.826：探索野怪 ----------
   * 強度倍率＝年份（每 5 年 +10%）×妖氣（0→0.8、100→1.4）×試煉等級（每級 +15%）×巢穴等級（每級 +10%）；表在 numbers.json mil.wild。
   * regFoes：同一區其他據點地圖的本傳原生怪（這張圖本身沒設怪時用）。 */
  const WN = () => Object.assign({ yr: 0.1, yq0: 0.8, yq1: 1.4, trial: 0.15, rb: 0.1 }, (TK.D.N.mil || {}).wild || {});
  TL.wildK = function (bp, rb) { const N = WN(), y = Math.floor(((TK.year ? TK.year() : 1) - 1) / 5), q = Math.max(0, Math.min(100, TK.EXP.yq(bp.id) || 0)) / 100;
    let k = (1 + N.yr * y) * (N.yq0 + (N.yq1 - N.yq0) * q); if (bp.m === 'trial') k *= 1 + N.trial * Math.max(0, (bp.lv || 1) - 1); if (rb) k *= 1 + N.rb * (rb.lv || 1); return Math.round(k * 100) / 100; };
  TL.regFoes = function (r, id) { const D = TK.D, L = []; for (const sid of D.RS[r] || []) { const s = D.S[sid], d = s && s.sc && G.D.scenes[s.sc]; if (d && d.foes) for (const t of d.foes) if (!L.includes(t)) L.push(t); } return L; };
  /* ---------- r3.825：即時合戰援兵（424 的來源規則；我方按軍令「援兵」，電腦方兵力落後自動叫；觀戰時我方也自動叫） ---------- */
  const RC = () => Object.assign({ reach: 1, day: 4, part: 0.5, max: 30, min: 3, calls: 2, food: 30, t0: 30, tD: 10 }, (TK.D.N.mil || {}).rein || {});
  TL.reinInfo = function (side) { const R = TL.rb, RE = TK.REIN; if (!R || !RE || !R.site) return { ok: false, why: '這一戰不能叫援兵' }; const sd = side ? R.en : R.me, f = sd && sd.f, c0 = RC();
    if (!f) return { ok: false, why: '這一戰不能叫援兵' }; const left = c0.calls - R.n[side]; if (left <= 0) return { ok: false, why: '援兵已用完' };
    const L = RE.cands(f, R.site, R.atk[side], R.used[side]); if (!L.length) return { ok: false, why: '附近沒有可派兵的據點', left };
    const q = L[0], cost = q.n * c0.food; if ((TK.S.F[f].res.food || 0) < cost) return { ok: false, why: '糧不足（需 ' + cost + '）', left, q, cost };
    return { ok: true, left, q, cost, sec: c0.t0 + c0.tD * q.d }; };
  /* 暫停：右上選單鍵（本傳選單不開）；音量改完寫回原本的存檔 */
  TL.pause = () => { const c = TK.KZ && TK.KZ.c; if (!TL.on || !c || c.done || !c.ready) return; TL.pz = TL.pz ? null : {}; if (G.IN) { G.IN.stick = null; G.IN.keys.clear(); } };
  TL.vol = (k, v) => { G.SAVE.data[k] = v; if (TL.keep) TL.keep[k] = v; if (k === 'bgm' && G.AU && G.AU.setVol) G.AU.setVol(); };
  TL.reinCall = function (side) { const I = TL.reinInfo(side); if (!I.ok) return I.why; const R = TL.rb, sd = side ? R.en : R.me;
    TK.S.F[sd.f].res.food -= I.cost; const tr = TK.REIN.take(I.q.id, I.q.n); R.n[side]++; R.used[side].push(I.q.id); R.q.push({ at: G.t + I.sec * 60, tr, id: I.q.id, side, f: sd.f });
    G.UI.toast((side ? '敵方援兵：' : '援兵：') + TK.MAP.siteName(I.q.id) + ' ' + I.q.n + ' 隊，約 ' + I.sec + ' 秒後到' + (side ? '' : '（糧 −' + I.cost + '）')); return null; };
  TL.reinStep = function (c) { const R = TL.rb; if (!R) return; const K = G.TK.KZ;
    for (const q of R.q.slice()) { if (G.t < q.at) continue; R.q.splice(R.q.indexOf(q), 1); const sd = q.side ? R.en : R.me; const side = q.side ? 1 : 0, mo = c.tk.mo; for (const k in q.tr) { sd.tr[k] = (sd.tr[k] || 0) + q.tr[k]; if (q.tr[k] > 0 && KK[k]) { q.tr[k] = Math.max(1, Math.round(q.tr[k] / (R.per || 1))); R.sc[side][KK[k]] = (R.sc[side][KK[k]] || 0) + q.tr[k]; if (mo) mo[side ? 'B0' : 'A0'] += q.tr[k] * 4; } }   /* 到達＝併進這一方（戰後照剩下的兵寫回）；場上照同一個縮小比例 */
      if (!q.side) { for (const k in q.tr) { const kk = KK[k]; if (!kk || !(q.tr[k] > 0)) continue; c.tk.gens.push({ n: '', anon: 1, k: kk, teams: q.tr[k], kind: 'anon' }); c.tk.pool[kk] = (c.tk.pool[kk] || 0) + q.tr[k]; } G.UI.banner('援兵到達', TK.MAP.siteName(q.id) + ' 的部隊趕到'); if (K.MO && K.MO.warn) K.MO.warn(c, 'rein' + q.id, '援兵到達　' + TK.MAP.siteName(q.id), c.M.base.x + 60, c.M.base.y); }
      else { for (const k in q.tr) if (KK[k]) K.foeAdd(c, KK[k], q.tr[k]); G.UI.banner('敵方援兵到達', TK.MAP.siteName(q.id) + ' 的部隊趕到'); } }
    if (c.ph !== 'wave' || G.t < (R.aiT || 0)) return; R.aiT = G.t + 3600;   /* 每 60 秒看一次 */
    const mine = c.units.filter(u => u.hp > 0).length + Object.values(c.tk.pool || {}).reduce((a, v) => a + v * 4, 0), foe = G.E.filter(e => e.kz && !e.wo && e.st !== 'dead').length + (c.foeQ || []).length + (c.spawnQ || []).length;
    if (foe < mine * 0.9 && TL.reinInfo(1).ok) TL.reinCall(1);   /* 電腦方：兵力落後就叫 */
    if (c.tk.watch && mine < foe * 0.9 && TL.reinInfo(0).ok) TL.reinCall(0); };   /* 觀戰：我方也照同一條規則自動叫 */
  TL.reinEnd = function () { const R = TL.rb; if (!R) return; for (const q of R.q) { const x = TK.S.X[q.id]; if (x && x.o === q.f) for (const k in q.tr) x.tr[k] = (x.tr[k] || 0) + q.tr[k]; } R.q = []; TL.rb = null; };   /* 還在路上的援兵回原據點 */
  /* r3.825：合戰中的程式錯誤：同一個錯誤只記一次，畫面左下角顯示最近一則（截圖就能看到是哪裡） */
  TL.errs = []; TL.err = function (k, e) { const m = k + '：' + String((e && e.message) || e).slice(0, 80), st = String((e && e.stack) || '').split('\n')[1] || ''; if (!TL.errs.some(q => q.m === m)) { TL.errs.push({ m, st: st.trim().replace(/https?:\/\/[^/]+\//, ''), t: G.t }); if (TL.errs.length > 20) TL.errs.shift(); console.error('tk live', m, st); } };
  (function hkE() { if (!G.UI || !G.UI.draw) return setTimeout(hkE, 80); const d0 = G.UI.draw; G.UI.draw = function () { const r = d0.apply(this, arguments); if (TL.on && TL.errs.length) { const q = TL.errs[TL.errs.length - 1], x = G.ctx, t = '錯誤 ' + TL.errs.length + '｜' + q.m + '｜' + q.st.slice(0, 60);
      x.font = `700 ${9 * G.FS()}px ${G.FONT}`; const w = Math.min(G.LW - 20, x.measureText(t).width + 12); x.fillStyle = 'rgba(80,10,10,.85)'; G.rr(8, G.LH - 22 - G.SAFE.b, w, 16, 4); x.fill(); G.txt(t, 14, G.LH - 14 - G.SAFE.b, 9, '#ffd0c0', 'left', G.FONT, 700); } return r; }; })();
  TL.abort = () => { const c = G.TK.KZ && G.TK.KZ.c; leave(c ? Object.assign(tally(c), { ok: false, why: '撤退' }) : { ok: false, why: '撤退' }); };
  /* 本傳合戰結算後 1.5 秒回天下爭霸（在合戰自己回城之前）；09_main 每格呼叫 */
  TL.tick = function () { if (!TL.on) return; const K = G.TK.KZ, c = K && K.c; try { if (c && !c.done) TL.reinStep(c); } catch (e) { console.warn('tk rein', e); } if (c && c.rice0 === undefined && c.rice !== undefined) c.rice0 = c.rice;   /* 開場的兵糧不算戰利品 */
    if (c && c.done && c.res) { if (!TL.endT) TL.endT = G.t + 110; if (G.t >= TL.endT) leave(tally(c)); } };
  /* ---------- r3.824：進合戰前，雙方武將的圖、動作、招式特效全部載好才進場（載入畫面＋進度） ---------- */
  TL.need = function (o) { const D = TK.D, KZ = G.TK.KZ, A = G.ANIM, J = [], seen = new Set();
    const add = (lab, key, fn) => { if (!key || seen.has(key)) return; seen.add(key); J.push({ lab, key, fn }); };
    { const hw = o.wpn || ((o.gens || []).find(q => q.n === o.hero) || {}).w || heroW(o), wid = hw && G.WPN && G.WPN.BY && G.WPN.BY[hw] ? hw : ((G.RPG.fresh && G.RPG.fresh().weapon) || 'katana'); add(o.hero || '蒼真', 'w_' + wid, () => A.useWeapon(wid)); }   /* 蒼真的武器圖（從標題直接進天下爭霸時，本傳沒載過這把＝蒼真不會出現） */
    if (o.map && G.ASSET && G.ASSET.img) add('戰場', 'map:' + o.map, () => G.ASSET.img(o.map, 'a/m/' + o.map + '.webp'));   /* 戰場底圖 */
    const names = (o.gens || []).filter(q => !q.anon && q.n).map(q => q.n).concat((o.fg || []).map(q => q.n).filter(Boolean));
    for (const n of names) { const at = (D.HB[n] || {}).at || '';
      if (at && at !== 'hero') { if (/^b_/.test(at)) add(n, at, () => { try { return G.BOSS.load(at.slice(2)); } catch (e) { return A.load(at); } });
        else if (/^p_/.test(at)) { const m = /^p_(\w+?)_\d+$/.exec(at); add(n, at, () => Promise.all([A.load(at)].concat(m && G.PARTY && G.PARTY.load ? [G.PARTY.load(m[1])] : []))); }
        else if (/^n_/.test(at)) add(n, at, () => A.load(at));
        else add(n, 'e:' + at, () => KZ.fxLoad('e:' + at)); }
    }
    if (names.length) add('招式特效', 'tkfx', () => KZ.FXK.loadFor(names));
    return J; };
  TL.ld = null;
  { const st0 = TL.start; TL.start = function (o) { if (TL.on || TL.ld) return false; if (o._pre) return st0.call(TL, o);
      let J = []; try { J = TL.need(o); } catch (e) { console.warn('tk need', e); } if (!J.length) return st0.call(TL, o);
      const L = TL.ld = { n: 0, m: J.length, bad: [] };
      const one = j => new Promise(res => { let d = 0; const fin = ok => { if (d) return; d = 1; L.n++; if (!ok) L.bad.push(j.lab + '（' + j.key + '）'); res(); };
        try { Promise.resolve(j.fn()).then(() => fin(1), () => fin(0)); } catch (e) { fin(0); } setTimeout(() => fin(0), 20000); });
      Promise.all(J.map(one)).then(() => { TL.ld = null; o._pre = 1; if (!G.SC.def && G.D.scenes[o.map]) G.SC.def = G.D.scenes[o.map];   /* 從標題直接進來時還沒有場景：先填上，換圖載入的那幾格不會報錯 */ if (L.bad.length) { console.warn('tk preload fail', L.bad); G.UI.toast('有 ' + L.bad.length + ' 個圖檔載入失敗：' + L.bad.slice(0, 2).join('、')); } st0.call(TL, o); });
      return true; }; }
  (function hkL() { if (!TK.draw || !TK.down) return setTimeout(hkL, 60); const d0 = TK.draw, w0 = TK.down;
    TK.draw = function () { d0.apply(this, arguments); const L = TL.ld; if (!L) return; const x = G.ctx, W = G.LW, Hh = G.LH, bw = Math.min(420, W * 0.6), bx = (W - bw) / 2, by = Hh / 2 + 10;
      x.save(); x.fillStyle = 'rgba(12,8,6,.82)'; x.fillRect(0, 0, W, Hh); G.txt('出陣準備中…', W / 2, Hh / 2 - 22, 20, '#f3d98a', 'center', G.FONT_S, 900);
      x.fillStyle = 'rgba(255,255,255,.12)'; G.rr(bx, by, bw, 12, 6); x.fill(); x.fillStyle = '#e8c25a'; G.rr(bx, by, Math.max(12, bw * L.n / L.m), 12, 6); x.fill();
      G.txt(L.n + '／' + L.m, W / 2, by + 32, 13, '#e9dcc2', 'center', G.FONT, 800); x.restore(); };
    TK.down = function () { if (TL.ld) return; return w0.apply(this, arguments); }; })();
})();
