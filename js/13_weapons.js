/* ==========================================================================
 * 神諭之地 — 13_weapons.js
 * 版本    : r3.896.0  (2027-01-03)　修練與天命重新規劃：基礎、進階、輔助、身法、天命各 10 項，舊點數退回，巔峰每級多 1 點技能點；進階頁也有圓圈；跳過鍵只在說話時出現；回到標題的確認畫面修正
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 武器資料、基本行為、主角武器動作
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *             90　13_weapons
 *            100　15_skill
 *            570　55_wpn_v2
 * ========================================================================== */

/* ■ 13_weapons
 * 說明    : 10 種武器資料（普攻連段、技×4、特技×4、奧義×1）與熟練度。
 * 說明    : 數值依「成長試算表／武器技能」：技 Lv1 倍率×1、每級 +20%、冷卻 6 秒；特技 +10%、12 秒；奧義 +25%、需滿「氣」。
 *           解鎖靠武器熟練度（同類武器永久共用）：技 1/3/5/7、特技 4/6/8/10、奧義 12。
 *           技能等級 Lv1–2 用 basic 動畫、Lv3–4 evolved、Lv5 master（質變）。
 *           實際判定（形狀／距離／命中時間／位移／無敵）來自各動作合約（a/p/w_*.json 的 c 欄）。
 *           存檔：rpg.wp[武器]={lv,exp}、rpg.wsk['武器:招']=等級、rpg.wslot[武器]={A,B}、rpg.weapon＝目前武器。
 */
G.MOD(90, '13_weapons', (function () {
  'use strict';
  const LIST = G.DATA['13_weapons'].LIST;
  const EXTRA = G.DATA['13_weapons'].EXTRA;
  const BY = {}; for (const w of LIST) { BY[w.id] = w; w.SK = {}; for (const s of w.sk) w.SK[s.id] = s; Object.assign(w, EXTRA[w.id]); w.MV = {}; for (const m of w.mv) w.MV[m.id] = m; w.BD = {}; for (const b of w.body) w.BD[b.id] = b; }
  const PROF_MAX = 100, profNeed = lv => lv < 12 ? 40 + lv * 40 : 520 + (lv - 12) * 20;   /* r3.798.0：熟練度上限 12 → 100（12 級以前照舊，之後每級 +20） */
  const W = G.WPN = { LIST, BY, PROF_MAX, profNeed,
    /* r3.140.0：普攻節奏（實測每下間隔→目標）：打刀 14→20、野太刀 26→32、薙刀 23→24、槍 20→24、和弓 17→28、鐵砲 1 */
    /* r3.142.0：普攻連段加成（第幾下 → 倍率）：野太刀第二擊 +30%、第三擊 +50% */
    CMB: { nodachi: [1, 1.3, 1.5] },
    RHY: { katana: 0.7, nodachi: 0.81, naginata: 0.96, yari: 0.83, yumi: 0.61, teppo: 1 },
    curId() { const d = G.RPG.d(); return d && BY[d.weapon] ? d.weapon : 'katana'; },
    cur() { return BY[W.curId()]; },
    prof(w) { const d = G.RPG.d(); w = w || W.curId(); d.wp = d.wp || {}; return d.wp[w] || (d.wp[w] = { lv: 1, exp: 0 }); },
    gainProf(n) { const p = W.prof(); if (p.lv >= PROF_MAX) return; p.exp += n;
      while (p.lv < PROF_MAX && p.exp >= profNeed(p.lv)) { p.exp -= profNeed(p.lv); p.lv++; const w = W.cur();
        if (p.lv % 10 === 0) G.UI.banner(w.n + '熟練度　Lv ' + p.lv, w.n + '傷害 +' + Math.round(Math.min(12, p.lv) * 20 / 12 + Math.max(0, p.lv - 12) * .15) + '%'); }   /* r3.850.0：熟練度只加傷害，每 10 級提示一次（原本每級跳、還寫「解鎖」） */
      G.SAVE.markDirty(); },
    key: (s, w) => (w || W.curId()) + ':' + s,
    lv(sid, w) { const d = G.RPG.d(); return (d.wsk || {})[W.key(sid, w)] || 0; },
    unlocked(s) { return !G.DOJO || G.DOJO.skillOpen(s); },   /* 技能由道場段位開放（還沒入門＝技 1） */
    canLearn(s) { const d = G.RPG.d(); return W.unlocked(s) && W.lv(s.id) < 5 && (d.sp > 0 || G.CHEAT && G.CHEAT.on.free); },
    learn(s) { if (!W.canLearn(s)) return false; const d = G.RPG.d(); d.wsk = d.wsk || {}; if (!(G.CHEAT && G.CHEAT.on.free)) d.sp--;
      d.wsk[W.key(s.id)] = W.lv(s.id) + 1;
      if (s.t !== '奧義' && W.lv(s.id) === 1) { const sl = W.slots(); if (!sl.A) sl.A = s.id; else if (!sl.B && sl.A !== s.id) sl.B = s.id; }
      G.SAVE.markDirty(); return true; },
    slots(w) { const d = G.RPG.d(); w = w || W.curId(); if (W.lsn && w === W.curId()) return W.lsn;   /* 道場傳授中：按鍵暫時換成正在教的招（333），不動存檔 */ d.wslot = d.wslot || {}; const s = d.wslot[w] || (d.wslot[w] = { A: null, B: null });
      if (!s.C) s.C = BY[w].mv.slice(0, 3).map(m => m.id); if (!s.M) s.M = ['roll', 'shunpo']; return s; },
    /* 招式（組合技 3 鍵）：由道場師父依段位傳授，等級也看段位（332 mvOpen／mvLv） */
    mvOk(m) { return !G.DOJO || !!W.lsn || G.DOJO.mvOpen(m); },
    mvLv() { return 1; },
    setC(i, id) { W.setChain(i, 0, id); },
    /* 招式鍵：每鍵最多 3 段，連按依序出招（可自由搭配、可重複）。舊存檔 sl.C[i] → K[i][0] */
    chain(i) { const sl = W.slots(); if (!sl.K) sl.K = [0, 1, 2].map(j => [sl.C[j] || null, null, null]); return sl.K[i]; },
    setChain(i, seg, id) { const c = W.chain(i); c[seg] = id || null; W.slots().C[i] = c[0]; G.SAVE.markDirty(); },
    chainCd(i) { const wp = W.cur(); let m = 0; for (const id of W.chain(i)) { const mv = id && wp.MV[id]; if (mv) m = Math.max(m, mv.cd); } return m; },
    setM(i, id) { const sl = W.slots(); const j = sl.M.indexOf(id); if (j >= 0) sl.M[j] = sl.M[i]; sl.M[i] = id; G.SAVE.markDirty(); },
    /* 進化（Lv3–4）與極意（Lv5）的實際效果：由表上說明文字解析成效果旗標，逐級累加 */
    mods(s, lv) { const o = { area: 1, extra: 0, wave: 0, dot: 0, stun: 0, crit: 0, heal: 0, pierce: 0, pull: 0, cdr: 0 };
      const ap = (t, k) => { if (!t) return;
        if (/範圍|半徑|全畫面|圈數|長度|距離/.test(t)) o.area *= 1 + 0.3 * k;
        if (/段|再爆發|再傷|兩次|2 次|連震|二段|回程|多 1|斬擊次數|\+\d+ ?(箭|發|道|刺|顆|隻)|[三五七]箭|[2３3] ?(道|顆|支|隻|排)/.test(t)) o.extra += 1;
        if (/劍氣|飛行|衝擊波|放出|彈射|風刃|劍陣|光柱|箭雨|落雷/.test(t)) o.wave = 1;
        if (/燃燒|流血|冥火|岩漿|持續|殘留|裂痕|花瓣|星痕|旋風/.test(t)) o.dot = 1;
        if (/暈眩|定身|冰凍|捆|束縛|擊倒|緩速/.test(t)) o.stun = 1;
        if (/會心/.test(t)) o.crit = 1;
        if (/回復|回滿|吸血|回 \d+ 氣力|回血/.test(t)) o.heal = 1;
        if (/穿透|貫穿/.test(t)) o.pierce = 1;
        if (/拉近|拉回|吸入|聚集/.test(t)) o.pull = 1;
        if (/冷卻/.test(t)) o.cdr = 1; };
      if (lv >= 3) ap(s.d3, 1); if (lv >= 5) ap(s.d5, 1.5); return o; },
    /* 屬性特效：依招式說明配共用特效（沒有專屬特效時使用） */
    elemFx(s) { const t = (s.n || '') + (s.d || '');
      return /雷|千鳥|神雷/.test(t) ? 'skill_lightning_strike_a' : /冰|寒|雪/.test(t) ? 'skill_ice_frost_a' : /火|炎|爆|焙烙|熔|岩漿/.test(t) ? 'skill_fire_ground_a'
        : /光|日輪|破邪|神|結界|淨/.test(t) ? 'skill_light_pillar_a' : /暗|冥|鬼|百鬼|魂/.test(t) ? 'skill_dark_strike_a' : /水|潮|流|嵐/.test(t) ? 'skill_water_break_a'
        : /風|旋|颶|鎌鼬|燕|月|櫻|劍氣/.test(t) ? 'skill_wind_vortex_a' : null; },
    setSlot(k, sid) { const sl = W.slots(); if (sl.A === sid) sl.A = null; if (sl.B === sid) sl.B = null; sl[k] = sid; G.SAVE.markDirty(); },
    ult() { return W.cur().sk.find(s => s.t === '奧義'); },
    tier: lv => lv >= 5 ? 2 : lv >= 3 ? 1 : 0,
    clipOf(s, lv) { return s.a[W.tier(lv || 1)] || s.a[0]; },
    mult(s, lv) { return 1 + s.st * ((lv || 1) - 1); },
    cd(s) { return s.cd * (1 - (G.RPG.S ? G.RPG.S.cdr : 0) / 100); },
    /* 換武器：先背景載入圖集，載好才切換（不會出現空白主角） */
    equip(id) { if (!BY[id]) return; if (id === W.curId() && G.ANIM.get('w_' + id)) return;
      G.UI.toast('武器準備中…'); W.loading = id;
      G.ANIM.useWeapon(id).then(() => { if (W.loading !== id) return; W.loading = null; G.RPG.d().weapon = id; W.prof(id); G.SAVE.markDirty();
        G.H.st = 'idle'; G.H.t = 0; G.H.act = null; G.UI.toast('換上' + BY[id].n); }).catch(e => { W.loading = null; G.UI.toast('武器載入失敗，請重試'); console.error(e); }); },
    unit() { return G.ANIM.get('w_' + W.curId()); }
  };
  /* ---------- r3.143.0：武器特性（主角出手；夥伴／符文／持續傷害不算） ---------- */
  W.TR = { kb: () => (W.curId() === 'naginata' ? 1.3 : 1) };
  /* r3.145.0：普攻命中停頓（格）：輕快→沉重；最後一擊 +3 */
  W.HS = { katana: 3, yari: 4, naginata: 4, nodachi: 6, yumi: 2, teppo: 4 };
  { const dm0 = G.damageOni; if (dm0) G.damageOni = function (e, mult, big, fc, opt) { const H = G.H, id = W.curId(), mine = !(opt && (opt.party || opt.rune)) && !G._bleedTick && H && H.act;
      if (!mine || !e || e.st === 'dead') return dm0.apply(this, arguments);
      let o = opt, S = G.RPG && G.RPG.S, c0 = null;
      if (id === 'katana') { if (S) { c0 = S.crit; S.crit = (S.crit || 0) + 5; }   // 會心率 +5%
        if (H._pfT && G.t - H._pfT < 90 && !H._pfU) { H._pfU = 1; mult *= 1.3; } }   // 完美閃避後 1.5 秒內第一擊 +30%
      if (id === 'teppo') o = Object.assign({}, opt, { ign: Math.min(100, ((opt && opt.ign) || 0) + 30) });   // 無視防禦 30%
      try { const r = dm0.call(this, e, mult, big, fc, o); if (id === 'naginata' && e.kb) e.kb *= 1.3;
        if (H.act.kind === 'atk' && !G.EXTD(opt)) { const fin = H.combo === W.cur().combo.length - 1, hs = (W.HS[id] || 3) + (fin ? 3 : 0); G.hitstop = Math.max(G.hitstop || 0, hs); if (fin && G.SC) G.SC.shake = Math.max(G.SC.shake || 0, id === 'nodachi' ? 6 : 3); }   // r3.145.0：普攻命中停頓依武器
        return r; } finally { if (c0 !== null) S.crit = c0; } }; }
}));

/* ■ 15_skill
 * 說明    : 技／特技／奧義「行為引擎」：每招依說明指定行為（不再全部套同一種判定）。
 * 說明    : 行為表 BEH[武器][招]＝{t 型別, m 每擊倍率, n 次數, r 半徑(H), d 距離(H), dur 持續(格), fx 特效, m3 進化, m5 極意}
 *           型別：突進 dash/charge/side、連斬 multi/cross/turn/launch、範圍 spin/nova/sweep/quake/frenzy、
 *                 遠程 wave/shot/throw/shard/bomb/barrage、落下 rain/storm、設置 trap/zone/orbit、
 *                 位移 back/leap、瞬移 blink、拉近 pull、地裂 line、架勢 stance（被打才反擊）、增益 buff/qi/heal/mark。
 *           進化（Lv3–4）＝m3、極意（Lv5）＝m3＋m5；數值鍵（dist r m knock）相乘、次數鍵（n dur）相加、其他覆寫。
 *           時機：以動作合約第 1 個命中格為起點；多段平均分布到動作 85% 處。依賴 03_actors（G.damageOni / G.spawnFx / G.tryMove）。
 */
G.MOD(100, '15_skill', (function () {
  'use strict';
  const BEH = G.DATA['15_skill'].BEH;
  const H = G.H, SC = G.SC, HH = G.FN.hh;
  const MUL = ['dist', 'r', 'm', 'knock', 'qiX', 'grow'], ADD = ['n', 'dur'];
  function merge(b, lv) { const o = Object.assign({}, b); if (b.rl) o.r = (o.r || 1.5) * (1 + b.rl * (lv - 1)); /* rl：每升一級，範圍多這麼多 */ const ap = M => { if (!M) return; for (const k in M) { if (MUL.includes(k) && k !== 'm' && k !== 'r') o[k] = (o[k] || 1) * M[k];
        else if (k === 'r') o.r = (o.r || 1.5) * M.r; else if (k === 'm') o.m = (o.m || 1) * M.m; else if (ADD.includes(k)) o[k] = (o[k] || 0) + M[k]; else o[k] = M[k]; } };
    if (lv >= 3) ap(b.m3); if (lv >= 5) ap(b.m5); if (lv >= 10) { o.r = (o.r || 1.5) * 1.2; if (o.n) o.n += 1; }   // r3.99.0：Lv10 極：範圍 +20%、多 1 段
    o.dist = (o.d || 0) * (o.dist || 1); return o; }
  /* ---------- 增益與敵人狀態 ---------- */
  /* r3.636.0：增益改成「每個來源各自計時，生效值＝當下總和（上限 100）」。原本數值、時間各取最大，會把強而短＋弱而長拼成強又長。
     ・同數值再加一次＝刷新該筆時間（同一招連放不會自己疊自己）；帶 src 的同來源＝取代（茶點、鬼丸）。
     ・v／t 仍是彙總（v＝總和、t＝最長剩餘），舊程式直接改 v／t（計數用的 home、nextShot、nextCrit 用掉歸零）會被偵測到並收斂成單筆。 */
  const BI = {}, SV = {}, ST = {}, CAP = 100;
  const agg = k => { const L = BI[k] || []; let v = 0, t = 0; for (const o of L) if (o.t > 0) { v += o.v; t = Math.max(t, o.t); } BUF.v[k] = SV[k] = Math.min(CAP, v); BUF.t[k] = ST[k] = t; };
  const sync = k => { if (BUF.v[k] === SV[k] && BUF.t[k] === ST[k]) return; const v = BUF.v[k] || 0, t = BUF.t[k] || 0; BI[k] = v > 0 && t > 0 ? [{ v, t, src: 'ext' }] : []; SV[k] = BUF.v[k]; ST[k] = BUF.t[k]; };
  const BUF = G.BUFF = { v: {}, t: {}, I: BI, CAP,
    add(k, v, t, src) { if (!(v > 0) || !(t > 0)) return; sync(k); const L = BI[k] || (BI[k] = []);
      const o = L.find(q => src ? q.src === src : (!q.src && q.v === v)); if (o) { if (src) { o.v = v; o.t = t; } else o.t = Math.max(o.t, t); } else L.push({ v, t, src: src || '' }); agg(k); },
    drop(k, src) { sync(k); if (BI[k]) { BI[k] = BI[k].filter(q => q.src !== src); agg(k); } },
    get: k => { sync(k); return BUF.t[k] > 0 ? BUF.v[k] || 0 : 0; },
    list: k => { sync(k); return (BI[k] || []).filter(q => q.t > 0 && q.v > 0); },
    step() { for (const k in BUF.t) { sync(k); const L = BI[k]; if (!L || !L.length) continue; for (const o of L) o.t--; BI[k] = L.filter(o => o.t > 0); agg(k); } },
    clear() { BUF.v = {}; BUF.t = {}; for (const k in BI) delete BI[k]; for (const k in SV) delete SV[k]; for (const k in ST) delete ST[k]; } };
  function deb(e, k, v, t) { e.db = e.db || {}; e.db[k] = Math.max(e.db[k] || 0, v); e.db[k + 'T'] = Math.max(e.db[k + 'T'] || 0, t); }
  G.enemyDebStep = e => { if (!e.db) return; for (const k in e.db) if (k.endsWith('T') && e.db[k] > 0 && --e.db[k] <= 0) e.db[k.slice(0, -1)] = 0; };
  /* 傷害包裝：倍率×技能倍率，處理暴擊／暈眩／擊退／降防／無視防禦／易傷 */
  function hit(e, a, mult, o) { o = o || {}; const B = a.B || {};
    if (B.boss && (e.boss || e.bb)) G.DZ.add(B.boss / 100); if (B.yokai) G.DZ.add(B.yokai / 100);   // r3.94.0：增傷區
    if (a._cut === 1) return;   /* r3.832.0：被閃避中斷的武技，剩下的段數作廢 */
    G.hitN(a, () => G.damageOni(e, mult * (a.mult || 1), !!o.big, o.crit || B.crit && o.last || B.critBroken && e.db && e.db.def > 0, { ign: B.ignoreDef || 0 }));
    if (B.defdown) deb(e, 'def', B.defdown, 300 * (B.debuffT || 1)); if (B.vuln && o.last) deb(e, 'vuln', B.vuln, 240); if (B.mark && o.last) deb(e, 'mark', B.mark, 300);
    const st = o.stun || (o.last && B.stun) || (B.down && o.last ? 70 : 0); if (st) e.stun = Math.max(e.stun || 0, st);
    if (B.root && o.root) e.stun = Math.max(e.stun || 0, B.root);
    if (B.slow) deb(e, 'slow', 50, 180);
    if (o.kb !== undefined) e.kb = o.kb; else if (B.knock) e.kb = H.face * 7 * B.knock;
    if (B.qiHit) G.RPG.d().qi = Math.min(100, G.RPG.d().qi + 1);
    if (B.healHit) H.hp = Math.min(H.hpMax, H.hp + H.hpMax * 0.01);
    G.SKB.fxHit(e); }
  const alive = e => e.st !== 'dead' && e.delay <= 0;
  const s0 = () => SC.depth(H.y);
  /* 幾何判定 */
  function inFront(e, reach, half) { const dx = (e.x - H.x) * H.face, dy = Math.abs(e.y - H.y); return dx > -14 && dx < reach + 20 && dy < half; }
  function inCircle(e, x, y, r) { return Math.hypot(e.x - x, (e.y - y) * 1.8) < r + 16; }
  function each(f) { for (const e of G.E) if (alive(e)) f(e); }
  function fx(name, x, y, k) { G.spawnFx(name, 0, x, y, H.face, s0() * (k || 1.8)); }
  const chest = () => H.y - HH() * 0.52 * s0(), front = k => H.x + H.face * HH() * (k || 0.45) * s0();
  function shake(big) { G.hitstop = big ? 6 : 3; SC.shake = big ? 7 : 3; }

  const SKB = G.SKB = { BEH, hitE: (e, a, m, o) => hit(e, a, m, o),
    get(wid, sid) { return (BEH[wid] || {})[sid]; },
    fxHit(e) { const wp = G.WPN.cur(), s = SC.depth(e.y); G.spawnFx({ cut: 'weapon_cut_a', thrust: 'weapon_thrust_a', blunt: 'weapon_blunt_a' }[wp.hitfx], 0, e.x - H.face * 6, e.y - HH() * 0.5 * e.ratio * s, H.face, s * 1.4); },
    /* 出招：建立時間表 */
    start(a, s, lv) { const b = SKB.get(G.WPN.curId(), s.id); if (!b) return false; const B = a.B = merge(b, lv), RK = G.GROW && G.GROW.rangeK ? G.GROW.rangeK(a) : 1; if (RK !== 1) B.r = (B.r || 1.5) * RK; a.beh = B.t; a.ev = []; a.noMv = true; a.sched = [];
      const c = a.c, first = c && c.ev && c.ev.length ? c.ev[0].at : Math.round(a.T * 0.35), t0 = Math.max(2, first + (B.charge || 0)), t1 = Math.max(t0 + 1, Math.round(a.T * 0.85));
      if (B.charge) { a.T += B.charge; fx('skill_light_glyph_a', H.x, chest(), 1.4); }
      const at = (i, n) => n <= 1 ? t0 : Math.round(t0 + (t1 - t0) * i / (n - 1)), push = (t, f) => a.sched.push({ t, f });
      const R = HH() * (B.r || 1.5) * s0(), D = HH() * (B.dist || 0) * s0(), n = Math.max(1, Math.round(B.n || 1)), m = B.m || 1;
      switch (B.t) {
        case 'dash': case 'charge': case 'side': {   // 突進：沿路徑每隻敵人打一次
          a.mv2 = { d: D * (B.t === 'side' ? 0 : 1), dy: B.t === 'side' ? (Math.random() < .5 ? -1 : 1) * HH() * 0.8 : 0, f0: t0 - 2, f1: t0 + 10 }; a.pathHit = { m, r: HH() * 0.55 * s0() }; if (B.inv) a.invAll = true;
          push(t0, () => { fx(b.fx, front(), chest(), 2.2); if (B.t === 'side') each(e => { if (inFront(e, R * 1.2, R * 0.7)) hit(e, a, m, { last: true, big: true }); }); });   // 側移：出招時橫掃前方
          if (B.twice) { a.T += 16; push(t0 + 16, () => { a.mv2 = { d: D, f0: H.t, f1: H.t + 10 }; a.pathHits = []; fx(b.fx, front(), chest(), 2.2); }); }
          if (B.back) { a.T += 18; push(t0 + 16, () => { H.face = -H.face; a.mv2 = { d: D, f0: H.t, f1: H.t + 12 }; a.pathHits = []; }); }
          push(t0 + 12, () => { if (B.burst) G.ZONES.push({ k: 'burst', x: H.x, y: H.y, r: HH() * 1.4 * s0(), t: 0, life: 60, m: m * 1.2, a, fx: 'skill_light_pillar_a' });
            if (B.dot) G.ZONES.push({ k: 'field', x: H.x - H.face * D / 2, y: H.y, r: Math.max(D / 2, HH()), t: 0, life: B.dot.t, m: B.dot.m, a, fx: B.dot.fx || 'skill_fire_ground_a' });
            if (B.markBurst) each(e => { if (e.mk) G.ZONES.push({ k: 'burst', x: e.x, y: e.y, r: HH() * 0.8, t: 0, life: 180, m: 1.5, a, fx: 'skill_fire_rim_a' }); });
            if (B.resetDodge) for (const k in H.cd) if (k.startsWith('m:')) H.cd[k] = 0;
            if (B.echo) G.ZONES.push({ k: 'burst', x: H.x, y: H.y, r: HH() * 1.2, t: 0, life: 40, m: m * 0.6, a, fx: 'weapon_cut_b' }); });
          break; }
        case 'multi': case 'cross': case 'turn': case 'launch': {   // 連斬：前方多段
          for (let i = 0; i < n; i++) push(at(i, n), () => { const last = i === n - 1; if (B.t === 'turn' && i === 0) H.face = -H.face;
            const reach = R * (B.line ? 1.4 : 1), half = B.line ? HH() * 0.4 * s0() : Math.max(30, R * 0.55);
            fx(b.fx, front(B.line ? 0.8 : 0.5), chest() - (B.t === 'launch' ? HH() * 0.2 : 0), B.t === 'cross' ? 2.4 : 2);
            let any = 0; each(e => { if (inFront(e, reach, half)) { any++; hit(e, a, m * (last && B.last ? B.last : 1), { last, big: last, kb: B.t === 'launch' ? H.face * 2 : undefined, stun: B.t === 'launch' && last ? 40 : 0 }); } });
            if (B.adv) G.tryMove(H, H.face * HH() * B.adv * 0.4, 0);
            if (last) { if (B.wave) SKB.wave(a, 1, HH() * 6, m, b.fx5 || 'skill_wind_blade_a'); if (B.pull) each(e => { if (inFront(e, R * 2, R)) e.x = H.x + H.face * HH() * 0.6; });
              if (B.burst) G.ZONES.push({ k: 'burst', x: front(1.2), y: H.y, r: HH() * 1.2 * s0(), t: 0, life: 40, m: m * 1.5, a, fx: 'skill_fire_rim_a' }); }
            if (any) shake(last); }); break; }
        case 'spin': case 'nova': case 'sweep': case 'quake': case 'frenzy': {   // 範圍：以自身為中心
          const N = B.t === 'nova' || B.t === 'sweep' ? 1 : n, T2 = B.t === 'frenzy' ? (B.dur || 150) : 0; if (T2) { a.T = Math.max(a.T, t0 + T2); a.loop = true; }
          const tAt = i => T2 ? t0 + Math.round(T2 * i / N) : at(i, N);
          for (let i = 0; i < N; i++) push(tAt(i), () => { const last = i === N - 1, rr = R * (B.t === 'quake' && B.grow ? 1 + 0.35 * i : 1) * (B.t === 'quake' && last && B.screen ? 3 : 1);
            fx(b.fx, B.t === 'sweep' ? front(0.8) : H.x, chest(), 2.2 * Math.sqrt(rr / (HH() * 1.5)));
            if (B.t === 'quake' || B.t === 'frenzy') SC.shake = 8;
            each(e => { const ok = B.t === 'sweep' ? inFront(e, rr * 1.3, rr * 0.7) : inCircle(e, H.x, H.y, rr); if (ok) hit(e, a, m, { last, big: last, kb: B.knock ? H.face * 8 * B.knock : undefined }); });
            if (B.move && !last) G.tryMove(H, H.face * HH() * 0.25 * B.move, 0);
            if (last) { if (B.gather || B.pull) each(e => { if (inCircle(e, H.x, H.y, rr * 2)) { e.x += (H.x + H.face * 20 - e.x) * 0.7; e.y += (H.y - e.y) * 0.5; } });
              if (B.ring || B.wave) { SKB.wave(a, 1, HH() * 5, m, 'skill_wind_blade_a'); H.face = -H.face; SKB.wave(a, 1, HH() * 5, m, 'skill_wind_blade_a'); H.face = -H.face; }
              if (B.dot) G.ZONES.push({ k: 'field', x: H.x, y: H.y, r: rr, t: 0, life: B.dot.t, m: B.dot.m, a, fx: B.dot.fx || b.fx2 || 'skill_wind_vortex_b', home: B.home });
              if (B.twice) push(H.t + 14 - 0, () => {});
              if (B.armor) BUF.add('armor', 1, 150); if (B.ls) BUF.add('ls', B.ls, 150);
              if (b.fx2) fx(b.fx2, H.x, H.y - HH() * 0.9 * s0(), 2.4); } });
          if (B.t === 'quake' && B.twice) push(t1, () => each(e => { if (inCircle(e, H.x, H.y, R)) hit(e, a, m * 0.8, { last: true }); }));
          if (B.t !== 'quake' && B.twice) push(t1, () => { fx(b.fx, H.x, chest(), 2.2); each(e => { if (inCircle(e, H.x, H.y, R)) hit(e, a, m * 0.8, { last: true }); }); });
          if (B.stun && B.t === 'nova') ;   // 由 hit 的 last 處理
          if (B.armor) BUF.add('armor', 1, a.T); break; }
        case 'wave': push(t0, () => { SKB.wave(a, n, HH() * (B.dist || 5) * s0(), m, b.fx, B.pierce ? 9 : 3, B.ret); if (B.dot) G.ZONES.push({ k: 'field', x: front(2.5), y: H.y, r: HH() * 1.2, t: 0, life: B.dot.t, m: B.dot.m, a, fx: B.dot.fx }); }); break;
        case 'shot': case 'throw': case 'shard': case 'bomb': case 'barrage': {   // 遠程
          const N = B.t === 'barrage' ? n : n, gap = B.seq || 0, T2 = B.t === 'barrage' ? (B.dur || 110) : 0; if (T2) a.T = Math.max(a.T, t0 + T2);
          for (let i = 0; i < N; i++) push(t0 + (T2 ? Math.round(T2 * i / N) : gap * i), () => { const last = i === N - 1, sp = B.spread || (B.t === 'shard' ? 0.7 : 0), an = N > 1 && !gap && !T2 ? -sp / 2 + sp * i / (N - 1) : (T2 ? (Math.random() - 0.5) * 0.25 : 0);
            const homing = B.home || (BUF.get('home') > 0 && (BUF.v.home--, BUF.v.home >= 0));
            SKB.proj(a, { img: B.img || b.fx || 'projectile_release_a', an, d: HH() * (B.dist || 5) * s0(), m: m * (last && B.bigLast ? 4 : 1), pierce: B.pierce || (last && B.pierceLast) ? 9 : 1, home: homing,
              bomb: B.t === 'bomb' ? R : (last && B.bigLast ? HH() * 2 : 0), lob: B.lob, ret: B.t === 'throw' && B.ret, boom: B.t === 'throw', fx: b.fx, stun: last && (B.stun || B.downLast) ? 50 : 0, crit: B.crit || (homing && B.homeCrit), last,
              split: B.split, scatter: last && B.scatterLast, ign: B.ignoreDef }); });
          break; }
        case 'rain': case 'storm': {   // 前方區域落下
          const T2 = B.dur || Math.max(40, (t1 - t0) * 2), N = n; a.T = Math.max(a.T, t0 + Math.min(T2, 90));
          G.ZONES.push({ k: B.t, x: B.t === 'storm' ? front(1.5) : (B.far ? front(B.far * 1.2) : H.x + H.face * R * 0.4), y: H.y, r: R, t: 0, life: T2, n: N, m, a, fx: b.fx2 || b.fx, fx0: b.fx, follow: B.followHero || B.follow, chain: B.chain, burst: B.burst, end: B.healFull ? 'heal' : B.pillar ? 'pillar' : null });
          push(t0, () => fx(b.fx, H.x, chest(), 2.6));
          if (B.rain) push(t1, () => G.ZONES.push({ k: 'rain', x: H.x, y: H.y, r: HH() * 4 * s0(), t: 0, life: B.rain.t, n: 9, m: B.rain.m * 0.5, a, fx: B.rain.fx }));
          if (B.field) push(t1, () => { G.ZONES.push({ k: 'field', x: H.x, y: H.y, r: R, t: 0, life: B.field.t, m: B.field.m, a, fx: 'skill_light_glyph_b' }); if (B.field.buff) BUF.add('crit', B.field.buff.crit, B.field.buff.t); });
          break; }
        case 'trap': push(t0, () => { const x = H.x + H.face * HH() * (B.d < 0 ? B.d : 0.3) * s0(); if (B.back) a.mv2 = { d: -HH() * B.back * s0(), f0: H.t, f1: H.t + 10 };
            G.ZONES.push({ k: 'trap', x, y: H.y, len: HH() * Math.abs(B.dist || B.d || 1.5) * s0(), r: HH() * 0.8 * s0(), t: 0, life: (B.delay || 30) + (B.twice ? 40 : 0) + 2, at: B.delay || 30, twice: B.twice, m, a, fx: b.fx, burst: B.burst, face: H.face }); fx(b.fx, x, H.y - 10, 1.6); }); break;
        case 'zone': push(t0, () => { G.ZONES.push({ k: 'zone', x: H.x, y: H.y, r: R, t: 0, life: B.dur || 300, a, fx: b.fx, dr: B.dr || 30, slow: B.slow }); fx(b.fx, H.x, H.y - 10, 2.6); }); break;
        case 'orbit': push(t0, () => G.ZONES.push({ k: 'orbit', x: H.x, y: H.y, r: R, t: 0, life: B.dur || 300, n, m, a, fx: b.fx, heal: B.healHit })); break;
        case 'back': case 'leap': {   // 位移後出手
          const back = B.t === 'back'; a.mv2 = back ? { d: -D, f0: t0 + 1, f1: t0 + 12 } : { d: D, f0: t0 - 6, f1: t0 + 6, hop: true };   // 後撤：先斬再退；跳劈：先跳再落 if (B.inv || back) a.invAll = true;
          push(back && !B.shoot ? t0 : t0 + 6, () => { const last = true;
            if (B.shoot) { const N = Math.max(1, B.shoot) + (B.n || 0); for (let i = 0; i < N; i++) SKB.proj(a, { img: B.img, an: N > 1 ? -0.3 + 0.6 * i / (N - 1) : 0, d: HH() * 5 * s0(), m, pierce: 1, last: i === N - 1 }); }
            else { fx(b.fx, back ? front(0.5) : H.x, back ? chest() : H.y - HH() * 0.3 * s0(), 2.4); each(e => { if (back ? inFront(e, HH() * 1.4 * s0(), 40) : inCircle(e, H.x, H.y, R)) hit(e, a, m, { last, big: true }); }); if (!back) SC.shake = 8; }
            if (B.burst) G.ZONES.push({ k: 'burst', x: H.x + H.face * D, y: H.y, r: HH() * 1.2 * s0(), t: 0, life: 60, m: m * 1.5, a, fx: 'skill_fire_rim_a' });
            if (B.ring) { SKB.wave(a, 1, HH() * 4, m * 0.8, 'skill_wind_blade_a'); }
            if (B.wall) G.ZONES.push({ k: 'wall', x: H.x + H.face * D, y: H.y, r: HH() * 0.7, t: 0, life: 240, fx: 'projectile_stone_b' });
            if (B.dot) G.ZONES.push({ k: 'field', x: H.x, y: H.y, r: R, t: 0, life: B.dot.t, m: B.dot.m, a, fx: B.dot.fx || 'skill_fire_ground_a' });
            if (B.nextUp) BUF.add('atk', B.nextUp, 120); if (B.stun && !back) each(e => { if (inCircle(e, H.x, H.y, R)) e.stun = Math.max(e.stun || 0, B.stun); }); });
          break; }
        case 'blink': {   // 瞬移斬：依序閃到畫面內敵人身邊
          a.invAll = true; const N = n; a.T = Math.max(a.T, t0 + N * 7 + 10);
          for (let i = 0; i < N; i++) push(t0 + i * 7, () => { const L = G.E.filter(alive); if (!L.length) return; const e = L[i % L.length]; G.FX.push({ k: 'ghost', u: G.WPN.unit().key, fr: G.heroFrame(), x: H.x, y: H.y, face: H.face, s: s0() * G.WPN.actK(H.act && H.act.name), t: 0, life: 14 });
            H.face = e.x > H.x ? 1 : -1; H.x = e.x - H.face * HH() * 0.5; H.y = e.y; fx(b.fx, e.x, e.y - HH() * 0.5 * s0(), 2.2); hit(e, a, m, { last: i === N - 1, big: true }); });
          push(t0 + N * 7 + 2, () => { if (b.fx2) fx(b.fx2, H.x, H.y - HH() * s0(), 3); if (B.rain) G.ZONES.push({ k: 'rain', x: H.x, y: H.y, r: HH() * 4 * s0(), t: 0, life: B.rain.t, n: 9, m: B.rain.m * 0.5, a, fx: B.rain.fx }); });
          break; }
        case 'pull': push(t0, () => { const L = G.E.filter(e => alive(e) && Math.hypot(e.x - H.x, (e.y - H.y) * 1.5) < R).sort((p, q) => Math.abs(p.x - H.x) - Math.abs(q.x - H.x)).slice(0, B.one ? (B.two ? 2 : 1) : 99);
            for (const e of L) { e.x = H.x + H.face * HH() * 0.55; e.y += (H.y - e.y) * 0.6; e.stun = Math.max(e.stun || 0, 20); }
            fx(b.fx, front(0.6), chest(), 2.4); for (const e of L) hit(e, a, m, { last: true, big: true });
            if (B.twice) a.sched.push({ t: H.t + 14, f: () => { for (const e of L) if (alive(e)) { e.x = H.x + H.face * HH() * 0.55; hit(e, a, m * 0.8, { last: true }); } } });
            if (B.dot) G.ZONES.push({ k: 'field', x: H.x + H.face * HH() * 0.6, y: H.y, r: HH() * 1.4, t: 0, life: B.dot.t, m: B.dot.m, a, fx: B.dot.fx }); shake(true); }); break;
        case 'line': push(t0, () => { const L = HH() * (B.dist || 3) * s0(), rows = B.rows || 1;
            for (let k = 0; k < 5; k++) a.sched.push({ t: H.t + k * 4, f: () => { for (let rI = 0; rI < rows; rI++) { const x = H.x + H.face * L * (k + 1) / 5, y = H.y + (rows > 1 ? (rI - 0.5) * 24 : 0); fx(b.fx, x, y - 14, 1.6);
                  each(e => { if (Math.abs(e.x - x) < L / 5 + 10 && Math.abs(e.y - y) < 26 && !(e.lh === a && e.lk === k)) { e.lh = a; e.lk = k; hit(e, a, m, { last: k === 4, big: k === 4 }); } }); }
                if (B.side && k === 4) for (const sgn of [-1, 1]) { const x = H.x + H.face * L; fx(b.fx, x, H.y + sgn * 34, 1.4); each(e => { if (Math.abs(e.x - x) < 40 && Math.abs(e.y - (H.y + sgn * 34)) < 24) hit(e, a, m * 0.7, {}); }); } } });
            if (B.dot) G.ZONES.push({ k: 'field', x: H.x + H.face * L / 2, y: H.y, r: L / 2, t: 0, life: B.dot.t, m: B.dot.m, a, fx: B.dot.fx }); SC.shake = 6; }); break;
        case 'stance': {   // 架勢：不主動攻擊；期間被打 → 格擋反擊
          const dur = B.dur || 60; a.T = Math.max(a.T, t0 + dur); a.stance = { from: 2, to: t0 + dur, m, crit: B.crit, reflect: B.reflect, qi: B.qi, shot: B.shot, fx: b.fx };
          push(2, () => fx(b.fx, H.x + H.face * 10, chest(), 1.6)); break; }
        case 'buff': push(t0, () => { const bb = B.buff || {}; for (const k in bb) if (k !== 't') BUF.add(k, B.atkX && k === 'atk' ? B.atkX : B.homeN && k === 'home' ? B.homeN : B.nextCrit && k === 'nextCrit' ? B.nextCrit : bb[k], bb.t);
            if (B.buffCdr) BUF.add('cdr', B.buffCdr, bb.t); if (B.critD) BUF.add('critD', B.critD, bb.t); fx(b.fx, H.x, chest(), 2.2); G.UI.toast(s.n + '：效果發動'); }); break;
        case 'qi': push(t0, () => { const d = G.RPG.d(); d.qi = Math.min(100, d.qi + (B.v || 30) * (B.qiX || 1)); if (B.buff) BUF.add('aspd', B.buff.aspd, B.buff.t); fx(b.fx, H.x, chest(), 2.2); G.UI.toast('氣 +' + Math.round((B.v || 30) * (B.qiX || 1))); }); break;
        case 'heal': push(t0, () => { H.hp = Math.min(H.hpMax, H.hp + H.hpMax * (B.v || 10) / 100); if (B.buff) BUF.add('dr', B.buff.dr, B.buff.t); fx(b.fx, H.x, H.y - HH() * 0.3, 2.4); G.NUMS.push({ x: H.x, y: H.y - HH() - 6, v: '+' + Math.round(H.hpMax * (B.v || 10) / 100), gold: true, t: 0 }); }); break;
        case 'mark': push(t0, () => { const L = G.E.filter(e => alive(e) && inFront(e, HH() * (B.d || 6) * s0(), 60)).sort((p, q) => Math.abs(p.x - H.x) - Math.abs(q.x - H.x));
            const e = L[0]; if (!e) { G.UI.toast('前方沒有目標'); return; } deb(e, 'mark', B.mark || 15, B.dur || 300); e.mk = B.transfer ? 2 : 1; fx(b.fx, e.x, e.y - HH() * 0.9, 1.6); G.UI.toast('標記：受傷 +' + (B.mark || 15) + '%'); }); break;
        default: return false;
      }
      a.sched.sort((p, q) => p.t - q.t); return true; },
    /* 每格：時間表、自帶位移、路徑判定 */
    tick(a, mx, my) { const t = H.t;
      while (a.sched.length && a.sched[0].t <= t) { const x = a.sched.shift(); x.f(); }
      const v = a.mv2; if (v && t >= v.f0 && t < v.f1) { const k = 1 / (v.f1 - v.f0); G.tryMove(H, H.face * v.d * k, (v.dy || 0) * k + my * 0.5); if (v.hop) H.hop = Math.sin((t - v.f0) / (v.f1 - v.f0) * Math.PI) * 18; }
      else if (H.hop) H.hop = 0;
      if (a.pathHit && v && t >= v.f0 && t < v.f1 + 2) { a.pathHits = a.pathHits || []; each(e => { if (!a.pathHits.includes(e) && Math.abs(e.x - H.x) < a.pathHit.r + 14 && Math.abs(e.y - H.y) < 30) { a.pathHits.push(e); hit(e, a, a.pathHit.m, { last: true, big: true }); shake(true); } });
        if (t % 2 === 0) G.FX.push({ k: 'ghost', u: G.WPN.unit().key, fr: G.heroFrame(), x: H.x, y: H.y, face: H.face, s: s0() * G.WPN.actK(H.act && H.act.name), t: 0, life: 14 }); }
      if (a.invAll) H.inv = Math.max(H.inv, 2);
      H.guard = !!(a.stance && t >= a.stance.from && t < a.stance.to); },
    /* 架勢被打：反擊 */
    counter(e) { const a = H.act, st = a && a.stance; if (!st) return false;
      G.spawnFx('feedback_guard_a', 0, H.x + H.face * 12, chest(), H.face, s0() * 1.6);
      if (st.shot) SKB.proj(a, { img: 'projectile_bullet_a', an: 0, d: HH() * 6, m: st.m, pierce: 1, last: true });
      else { fx(st.fx === 'feedback_guard_b' ? 'weapon_blunt_b' : 'weapon_cut_b', e.x, e.y - HH() * 0.5, 2); hit(e, a, st.m * (st.reflect ? 1.6 : 1), { last: true, big: true, crit: st.crit, stun: 40 }); }
      if (st.qi) G.RPG.d().qi = Math.min(100, G.RPG.d().qi + st.qi); G.hitstop = 8; SC.shake = 6; G.UI.toast('格擋反擊！'); return true; },
    wave(a, n, dist, m, img, pierce, ret) { for (let i = 0; i < n; i++) G.PROJ.push({ x: H.x + H.face * 24 * s0(), y: H.y + (n > 1 ? (i - (n - 1) / 2) * 18 : 0), h: HH() * 0.5 * s0(), vx: H.face * 8, vy: 0, left: dist, d0: dist, mult: m * (a.mult || 1), raw: m, a, big: true, pierce: pierce || 9, hits: [], face: H.face, img: img || 'skill_wind_blade_a', sc: 2.4, ret }); },
    proj(a, o) { const sp = o.lob ? 5 : 8, an = o.an || 0;
      G.PROJ.push({ x: H.x + H.face * 22 * s0(), y: H.y, h: HH() * 0.52 * s0(), vx: H.face * Math.cos(an) * sp, vy: Math.sin(an) * sp * 0.6, left: o.d, mult: o.m * (a.mult || 1), raw: o.m, ign: o.ign, big: o.last, pierce: o.pierce || 1, hits: [], face: H.face, img: o.img, sc: o.boom ? 2.4 : 2.2,
        home: o.home, bomb: o.bomb, lob: o.lob, d0: o.d, ret: o.ret, boom: o.boom, stun: o.stun, crit: o.crit, split: o.split, scatter: o.scatter, a }); },
    /* 設置物：陷阱／領域／光球／落雨／颶風／持續區／延遲爆發 */
    step() { BUF.step(); if (!G.ZONES.length) return;
      for (const z of G.ZONES) { z.t++; const a = z.a || {};
        if (z.follow && z.k !== 'storm') { z.x = H.x + H.face * z.r * 0.4; z.y = H.y; }
        if (z.k === 'field') { if (z.home) { const e = G.E.find(alive); if (e) { z.x += (e.x - z.x) * 0.03; z.y += (e.y - z.y) * 0.03; } }
          if (z.t % 30 === 0) each(e => { if (inCircle(e, z.x, z.y, z.r)) G.damageOni(e, z.m, false); }); if (z.t % 40 === 1) G.spawnFx(z.fx, 0, z.x, z.y - 14, 1, SC.depth(z.y) * 1.6); }
        else if (z.k === 'burst') { if (z.t === z.life - 1) { G.spawnFx(z.fx, 0, z.x, z.y - 20, 1, SC.depth(z.y) * 2.4); SC.shake = 7; each(e => { if (inCircle(e, z.x, z.y, z.r)) hit(e, a, z.m, { last: true, big: true }); }); } }
        else if (z.k === 'trap') { if (z.t === z.at || (z.twice && z.t === z.at + 40)) { const x0 = Math.min(z.x, z.x + z.face * z.len), x1 = Math.max(z.x, z.x + z.face * z.len);
            for (let k = 0; k < 4; k++) G.spawnFx(z.fx, 0, x0 + (x1 - x0) * k / 3, z.y - 14, z.face, SC.depth(z.y) * 1.5);
            each(e => { if (e.x > x0 - 20 && e.x < x1 + 20 && Math.abs(e.y - z.y) < 30) hit(e, a, z.m, { last: true, big: true, root: true }); });
            if (z.burst) G.ZONES.push({ k: 'burst', x: (x0 + x1) / 2, y: z.y, r: HH() * 1.3, t: 0, life: 30, m: 1.5, a, fx: 'skill_fire_rim_a' }); } }
        else if (z.k === 'zone') { if (z.t % 45 === 1) G.spawnFx(z.fx, 0, z.x, z.y - 10, 1, SC.depth(z.y) * 2.2 * z.r / (HH() * 2)); if (Math.hypot(H.x - z.x, (H.y - z.y) * 1.8) < z.r) BUF.add('dr', z.dr, 3);
          if (z.slow) each(e => { if (inCircle(e, z.x, z.y, z.r)) deb(e, 'slow', 50, 10); }); }
        else if (z.k === 'orbit') { z.x = H.x; z.y = H.y; for (let i = 0; i < z.n; i++) { const an = z.t * 0.09 + i * 6.283 / z.n, ox = z.x + Math.cos(an) * z.r, oy = z.y - HH() * 0.4 + Math.sin(an) * z.r * 0.4;
            if (z.t % 4 === 0) G.FX.push({ k: 'orb', x: ox, y: oy, t: 0, life: 6 });
            if (z.t % 20 === i) each(e => { if (Math.hypot(e.x - ox, (e.y - HH() * 0.4 - oy) * 1.2) < 28) { hit(e, a, z.m, {}); if (z.heal) H.hp = Math.min(H.hpMax, H.hp + H.hpMax * 0.01); } }); } }
        else if (z.k === 'rain' || z.k === 'storm') { const every = Math.max(4, Math.floor(z.life / Math.max(1, z.n)));
          if (z.k === 'storm') { const e = z.follow ? G.E.filter(alive).sort((p, q) => Math.abs(p.x - z.x) - Math.abs(q.x - z.x))[0] : null; z.x += e ? Math.sign(e.x - z.x) * 1.6 : H.face * 0.8;
            if (z.t % 24 === 1) G.spawnFx(z.fx, 0, z.x, z.y - HH() * 0.6, 1, SC.depth(z.y) * 2.6);
            if (z.t % 15 === 0) each(e => { if (inCircle(e, z.x, z.y, z.r)) { hit(e, a, z.m, {}); e.x += (z.x - e.x) * 0.3; } });
            if (z.t === z.life - 1 && z.burst) G.ZONES.push({ k: 'burst', x: z.x, y: z.y, r: z.r * 1.4, t: 0, life: 2, m: 2.5, a, fx: 'skill_wind_vortex_b' }); }
          else if (z.t % every === 0) { const tg = Math.random() < 0.6 ? G.E.filter(e => alive(e) && inCircle(e, z.x, z.y, z.r)) : [], te = tg.length ? tg[Math.floor(Math.random() * tg.length)] : null;   // 六成落在區域內的敵人身上
            const x = te ? te.x + (Math.random() - 0.5) * 16 : z.x + (Math.random() - 0.5) * z.r * 2, y = te ? te.y : z.y + (Math.random() - 0.5) * z.r * 0.6; G.spawnFx(z.fx, 0, x, y - HH() * 0.5, 1, SC.depth(y) * 2);
            let tgt = null; each(e => { if (Math.hypot(e.x - x, (e.y - y) * 1.6) < HH() * 1.1) { hit(e, a, z.m, {}); tgt = e; } });
            if (z.chain && tgt) { const e2 = G.E.find(e => alive(e) && e !== tgt && Math.hypot(e.x - tgt.x, e.y - tgt.y) < HH() * 3); if (e2) { G.spawnFx(z.fx, 0, e2.x, e2.y - HH() * 0.5, 1, SC.depth(e2.y) * 1.6); hit(e2, a, z.m * 0.7, {}); } } }
          if (z.t === z.life - 1 && z.end === 'heal') { H.hp = H.hpMax; G.UI.toast('日輪：生命全滿'); }
          if (z.end === 'pillar' && z.t % every === 0) G.spawnFx('skill_light_pillar_a', 0, z.x + (Math.random() - 0.5) * z.r * 2, z.y - HH() * 0.6, 1, SC.depth(z.y) * 1.8); }
        else if (z.k === 'wall') { each(e => { if (Math.abs(e.x - z.x) < z.r && Math.abs(e.y - z.y) < 30) e.x = z.x + Math.sign(e.x - z.x || 1) * z.r; }); if (z.t % 40 === 1) G.spawnFx(z.fx, 0, z.x, z.y - 20, 1, SC.depth(z.y) * 2); } }
      G.ZONES = G.ZONES.filter(z => z.t < z.life); }
  };
  G.ZONES = [];
}));

/* ■ 55_wpn_v2
 * 說明    : 主角武器重做（依「武器招式重設計規格」，一次一種武器；本版：打刀）。
 *           ・身法全武器共用 3 種：閃身／瞬步／後跳（滑行、空蟬移除；舊存檔自動替換）。
 *           ・打刀招式 12→4：踏步引刃（突進）、回身分月（環身清場）、挑刃散勢（控制）、交鋒返脈（防守反擊）；舊存檔的招式鍵依類型換成新招。
 *           ・每招尺寸校正 ACTK（以待機為 1；離線依身體面積量測），解決出招時人物忽大忽小。
 *           ・刃線錨點 BLADE（離線偵測每格刀身位置）：刀光從刀身出現並跟著動作逐格移動。
 *           ・普攻判定改以身高 H 為單位；技／特技／奧義／招式三階數值照規格表；新增向量特效（刀光線、環形刀光、半月光、白氣、劍痕、花瓣）。
 * 依賴    : 13_weapons（G.WPN）、15_skill（G.SKB）、03_actors（G.spawnFx／heroFrame）。
 */
G.MOD(570, '55_wpn_v2', (function () {
  'use strict';
  const ACTK = G.DATA['55_wpn_v2'].ACTK;
  const BLADE = G.DATA['55_wpn_v2'].BLADE;
  const W = G.WPN, H = G.H, SC = G.SC, HH = G.FN.hh, TK = 1000 / 60, s0 = () => SC.depth(H.y);

  /* ---------- 1. 身法共用 3 種、打刀招式 4 招 ---------- */
  /* r3.848.0：身法 8 系（招與按法在 342_body2）；cd＝第一招的冷卻格數。舊的閃身→翻滾、後跳／分身→衝刺 */
  const BODY8 = [['guard', '格擋', 48], ['dash', '衝刺', 20], ['roll', '翻滾', 20], ['jump', '跳躍', 30], ['shunpo', '瞬步', 150], ['shukuchi', '縮地', 240], ['shikku', '疾驅', 180], ['kiri', '霧隱', 360]], BODY = ['roll', 'shunpo', 'dash'], BMAP = { dodge: 'roll', backstep: 'dash', bunshin: 'dash', slide: 'dash', utsu: 'dash' };
  const KEEP_MV = G.DATA['55_wpn_v2'].KEEP_MV;
  const MAPMV = G.DATA['55_wpn_v2'].MAPMV;
  for (const w of W.LIST) {
    { const sp = w.body.find(b => b.id === 'shunpo'); w.body = BODY8.map(([id, n, cd]) => ({ id, n, cd: id === 'shunpo' && sp ? sp.cd : cd })); w.BD = {}; for (const b of w.body) w.BD[b.id] = b; }
    const km = KEEP_MV[w.id]; if (km) { w.mv = km.map(([id, n, k, u, cd]) => ({ id, n, k, u, cd })); w.MV = {}; for (const m of w.mv) w.MV[m.id] = m; } }
  const slots0 = W.slots;
  W.slots = function (wid) { const id = wid || W.curId(), s = slots0.call(W, id), w = W.BY[id];
    if (s._b8 !== 1) { s._b8 = 1; s.M = (s.M || []).map(m => BMAP[m] || m).filter((m, i, A) => w.BD[m] && A.indexOf(m) === i); for (const b of BODY) if (s.M.length < 2 && !s.M.includes(b)) s.M.push(b); G.SAVE.markDirty(); }   /* r3.848.0：身法改 8 系 */
    if (s._v2 !== 2) { s._v2 = 2; const mp = MAPMV[id] || {}, fix = m => m && (w.MV[m] ? m : mp[m] || null);
      s.M = (s.M || []).filter(m => w.BD[m]); for (const b of BODY) if (s.M.length < 2 && !s.M.includes(b) && w.BD[b]) s.M.push(b);
      if (KEEP_MV[id]) { if (s.C) s.C = s.C.map(fix); if (s.K) s.K = s.K.map(c => c.map(fix)); }
      G.SAVE.markDirty(); }
    return s; };
  /* 招式等級：職業系統上線前固定 Lv1；測試可用 G.WPN.mvLvSet 指定 */
  W.mvLv = () => W._mvLv || 1; W.mvLvSet = n => { W._mvLv = n; };

  /* ---------- 2. 每招尺寸校正 ---------- */
  W.HERO_K = 0.9;   // r3.18.2：主角整體縮到與成年 NPC 同高（原本比 NPC 高 6～17%）
  /* r3.342.0：蒼真新圖（refH 180、每格倍率 1、各動作同比例）→ 不再用舊圖的每招尺寸校正；刃線／槍口錨點表仍是舊圖座標，用舊 refH 換算 */
  const OLDREF = { katana: 125.3, nodachi: 127.8, naginata: 133.2, yari: 124.2, yumi: 137.2, teppo: 134.3 }, newArt = u => !!(u && (u.v2 || u.refH >= 160) && OLDREF[W.curId()]);   /* r3.350.0：新圖縮成 refH 130（v2 標記） */
  W.actK = name => { const u = W.unit && W.unit(); return W.HERO_K * (newArt(u) ? 1 : ((name && (ACTK[W.curId()] || {})[name]) || 1)); };   // r3.19.5：走／跑恢復原校正（跑步不再變大）
  const ancK = (u, name) => newArt(u) ? HH() * s0() / OLDREF[W.curId()] * W.HERO_K : HH() * s0() / ((u && u.refH) || 130) * W.actK(name);

  /* ---------- 3. 刃線錨點（刀身中段～刀尖） ---------- */
  W.bladePt = function () { const a = H.act; if (!a) return null; const L = (BLADE[W.curId()] || {})[a.name]; if (!L) return null;
    const fr = G.heroFrame(), i = a.r.f.indexOf(fr); if (i < 0) return null; let p = L[i];
    for (let d = 1; !p && d < L.length; d++) p = L[i - d] || L[i + d];
    if (!p) return null; const u = W.unit(), sc = ancK(u, a.name);
    return [H.x + H.face * p[0] * sc, H.y - (H.hop || 0) + p[1] * sc]; };
  /* 刀身特效：在主角附近出現的刀光改從刀身出，並跟著動作移動 */
  const BLADE_FX = /^(fx_tier_katana_|hero_katana_iai_fx_)/;
  const sp0 = G.spawnFx;
  G.spawnFx = function (name, tier, x, y, face, s) {
    /* r3.738.0：打刀交接元件（櫻色）：櫻花亂舞每刀 U02／U03 交錯、換位殘尾 U04、中段 U05、倒數第二刀 U09、末斬 U06＋U08＋落櫻 U07；命中碎光 F02（技能、秘傳＝屬性色，櫻＝櫻色） */
    const KO = G.KT && G.KT.on && G.KT.on(), A = H.act, skid = A && A.sk && A.sk.id;
    if (KO && name === 'weapon_cut_a' && A && (A._kt || skid === 'sakura' || skid === 'sakuramai')) { G.KT.kts('F02', 0, 0, face || H.face || 1, { at: [x, y], pink: skid === 'sakura' || skid === 'sakuramai' ? 1 : 0 }); return null; }
    if (A && name === 'hero_katana_sakura_fx_a') { if (KO) A._kt = 1; A._kn = (A._kn || 0) + 1; const rk = (A.B && A.B.r || 1.2) * 1.12; if (A._kn === 1) A._tw = petalTorn({ r: rk, h: 1.9 + 0.35 * rk, life: Math.max(44, A.T - H.t + 34), end: 20, fol: 1 }); else if (A._tw) A._tw.pw = 0.16; }   /* 每多一段迴旋斬，旋風就再轉快一下 */
    if (KO && A && name === 'hero_katana_sakura_fx_b') { A._kt = 1; const n = (W.lv('sakuramai') || 1) >= 10 ? 12 : (W.lv('sakuramai') || 1) >= 3 ? 11 : 8, f = H.face || 1, i = A._kn = (A._kn || 0) + 1;
      if (i === 1) G.KT.kts('U01', H.x, H.y, f, { pink: 1 }); if (A._kp) G.KT.kts('U04', A._kp[0], A._kp[1], A._kp[2], { pink: 1 }); A._kp = [H.x, H.y, f];
      if (i >= n) { G.KT.kts('U06', 0, 0, f, { at: [x, y], pink: 1 }); G.KT.kts('U08', 0, 0, f, { at: [x, y], pink: 1 }); G.KT.kts('U07', H.x, H.y, f, { pink: 1 }); }
      else if (i === n - 1) G.KT.kts('U09', H.x, H.y, f, { pink: 1 }); else if (i === Math.round(n / 2)) G.KT.kts('U05', H.x, H.y, f, { pink: 1 }); else G.KT.kts(i % 2 ? 'U02' : 'U03', H.x, H.y, f, { pink: 1 });
      return VF('petalburst', { x, y, r: HH() * 0.6 * s0(), life: 18 }) && null; }
    if (name === 'hero_katana_sakura_fx_a') return null;   // 千本櫻：花瓣旋風在上面 petalTorn／櫻花亂舞：改用程式繪製的櫻花特效
    if (name === 'hero_katana_sakura_fx_b') { VF('slashline', { x0: x - HH() * 0.5 * s0(), y0: y - HH() * 0.3 * s0(), x1: x + HH() * 0.5 * s0(), y1: y + HH() * 0.3 * s0(), w: 4, life: 12, col: '255,190,215' }); VF('slashline', { x0: x - HH() * 0.5 * s0(), y0: y + HH() * 0.25 * s0(), x1: x + HH() * 0.5 * s0(), y1: y - HH() * 0.25 * s0(), w: 3, life: 12, col: '255,235,245' }); return VF('petalburst', { x, y, r: HH() * 0.6 * s0(), life: 18 }) && null; }
    if (name === 'hero_katana_sakura_fall') return VF('petalfall', { x, y: y + HH() * 0.6 * s0(), r: HH() * 1.5 * s0(), life: 60 }) && null;
    if (name === 'skyarrow') return VF('skyarrow', { x, y: y + HH() * 0.5 * s0(), h: HH() * s0(), life: 12 }) && null;
    const bp = H.act && BLADE_FX.test(name || '') && Math.abs(x - H.x) < HH() * 2 * s0() ? W.bladePt() : null;
    const f = sp0(name, tier, bp ? bp[0] : x, bp ? bp[1] : y, face, s); if (f && bp) { f.act = H.act; f.fol = 1; } return f; };

  /* ---------- 4. 普攻判定（身高 H 為單位；reach 換回合約單位 ÷1.4） ---------- */
  const EVP = { teppo: { normal_1: { pk: 'lead', d: 7 }, combo_finisher_1: { pk: 'pellet', d: 3, arc: 60, pellets: 5, kb: 0.5 } },
    yumi: { normal_1: { pk: 'arrow', d: 9 }, normal_2: { pk: 'arrow', d: 9 }, combo_finisher_1: { pk: 'arrow', d: 10, pierce: 3, trail: 1 } }, katana: { normal_1: { d: 1.3, arc: 90 }, normal_2: { d: 1.3, arc: 90 }, normal_3: { d: 1.3, arc: 90 }, combo_finish_1: { d: 1.4, arc: 120, kb: 0.5 } } };   /* r3.227.0：普攻判定距離對齊新軌跡（1.0 → 1.3） */
  W.patchAct = function (name, r) { r._p = 1; const P = (EVP[W.curId()] || {})[name]; if (!P || P.pk || !r.c || !r.c.ev) return;
    r.c = Object.assign({}, r.c, { ev: r.c.ev.map(e => Object.assign({}, e, { reach: P.d * HH() / 1.4, arc: P.arc * Math.PI / 180 }, P.kb ? { kb: P.kb } : {})) }); };

  /* ---------- 5. 打刀行為表（技／特技／奧義／招式；m3＝進化、m5＝極意） ---------- */
  const SKB = G.SKB;
  Object.assign(SKB.BEH.katana, G.DATA['55_wpn_v2'].T);

  const alive = e => e.st !== 'dead' && e.delay <= 0;
  const inFront = (e, reach, half) => { const dx = (e.x - H.x) * H.face; return dx > -14 && dx < reach + 20 && Math.abs(e.y - H.y) < half; };
  const VF = (k, o) => G.FX.push(Object.assign({ k, t: 0 }, o));
  const chestY = () => H.y - HH() * 0.52 * s0();

  /* 一閃：蓄力 → 瞬移到最近敵人（≤4H）身後一斬，畫一道橫向白光 */
  function behind(a, s, lv, b) { const B = a.B = Object.assign({}, b, lv >= 3 ? b.m3 : {}, lv >= 5 ? b.m5 : {}); a.beh = 'behind'; a.ev = []; a.noMv = true; a.sched = [];
    const c = a.c, t0 = Math.max(2, (c && c.ev && c.ev.length ? c.ev[0].at : Math.round(a.T * 0.35))) + B.charge; a.T += B.charge;
    G.spawnFx('skill_light_glyph_a', 0, H.x, chestY(), H.face, s0() * 1.4);
    a.sched.push({ t: t0, f: () => { const R = HH() * B.d * s0(), L = G.E.filter(e => alive(e) && Math.hypot(e.x - H.x, (e.y - H.y) * 1.5) < R).sort((p, q) => Math.abs(p.x - H.x) - Math.abs(q.x - H.x)), e = L[0];
      const x0 = H.x, y0 = chestY();
      if (e) { H.face = e.x > H.x ? 1 : -1; const tx = e.x + H.face * HH() * 0.6 * s0(); if (SC.walkable(tx, e.y)) { H.x = tx; H.y = e.y; } H.face = -H.face; }
      else G.tryMove(H, H.face * HH() * 2 * s0(), 0);
      VF('slashline', { x0, y0, x1: H.x, y1: chestY(), w: 5, life: 20, col: '255,255,255' });
      G.spawnFx(b.fx, 0, (x0 + H.x) / 2, chestY(), H.face, s0() * 2.2);
      if (e) { SKB.hitE(e, a, B.m, { last: true, big: true, crit: !!B.crit }); G.hitstop = 8; SC.shake = 7; }
      if (B.resetDodge && e) for (const k in H.cd) if (k.startsWith('m:')) H.cd[k] = 0; } });
    return true; }

  /* 原引擎出招後，加上打刀專屬的特效與極意機制 */
  function extras(a, s, lv, b) { const B = a.B; if (!B) return;
    const wrap = g => { for (const x of a.sched) { const f = x.f, t = x.t; x.f = () => { f(); g(t); }; } };
    if (B.trail || B.rePath) { const x0 = H.x, y0 = H.y, mv = a.mv2;   // 突進：路徑刀光；極意：1 秒後原路徑再爆
      a.sched.push({ t: (mv ? mv.f1 : 12) + 1, f: () => { VF('slashline', { x0, y0: y0 - HH() * 0.5 * s0(), x1: H.x, y1: chestY(), w: 4, life: 22, col: '230,245,255' });
        if (B.rePath) G.ZONES.push({ k: 'trap', x: x0, y: y0, len: Math.abs(H.x - x0), r: HH() * 0.6 * s0(), t: 0, life: 62, at: 60, m: B.m * 0.8, a, fx: b.fx, face: H.face }); } }); }
    if (B.alt) { let i = 0; wrap(() => { const up = i++ % 2 === 0, cy = chestY(), L = HH() * 1.0 * s0();   // 燕返：上下交錯刀光
      VF('slashline', { x0: H.x + H.face * L * 0.1, y0: cy + (up ? 1 : -1) * L * 0.45, x1: H.x + H.face * L, y1: cy + (up ? -1 : 1) * L * 0.45, w: 4, life: 14, col: '220,240,255' }); }); }
    if (B.thrust) wrap(() => VF('slashline', { x0: H.x + H.face * HH() * 0.3 * s0(), y0: chestY(), x1: H.x + H.face * HH() * 1.6 * s0(), y1: chestY(), w: 3, life: 10, col: '200,235,255' }));
    if (B.up) wrap(() => VF('slashline', { x0: H.x + H.face * HH() * 0.2 * s0(), y0: H.y - HH() * 0.1 * s0(), x1: H.x + H.face * HH() * 0.9 * s0(), y1: H.y - HH() * 1.1 * s0(), w: 5, life: 14, col: '255,240,210' }));
    if (B.ringFx) wrap(() => VF('ring', { x: H.x, y: H.y, r: HH() * (B.r || 1) * s0(), life: 18 }));
    if (B.compress) { const ts = [...new Set(a.sched.map(x => x.t))].sort((p, q) => p - q), t0 = ts[0]; for (const x of a.sched) x.t = t0 + ts.indexOf(x.t) * B.compress; a.T = t0 + (ts.length - 1) * B.compress + 8; }   // 千本櫻：四段迴旋加快，打完立刻收招
    if (B.storm) a.sched.push({ t: 2, f: () => VF('petalstorm', { x: H.x, y: H.y, r: HH() * (B.r || 1.2) * s0(), life: Math.max(30, a.T + 10), n: b.t === 'blink' ? 30 : 24 }) });
    if (B.aura) a.sched.push({ t: 2, f: () => VF('aura', { x: H.x, y: H.y, life: 50 }) });
    if (B.moon) a.sched.push({ t: Math.max(3, a.T - 6), f: () => VF('moon', { x: H.x, y: chestY(), r: HH() * 0.9 * s0(), face: H.face, life: 18 }) });
    if (B.scar) { const x0 = H.x, y0 = H.y; a.sched.push({ t: 2, f: () => { VF('scar', { x: x0, y: y0, len: HH() * 1.0 * s0(), face: H.face, life: 62 });
      G.ZONES.push({ k: 'burst', x: x0 + H.face * HH() * 0.4 * s0(), y: y0, r: HH() * 0.8 * s0(), t: 0, life: 60, m: B.m * 1.2, a, fx: 'weapon_cut_b' }); } }); }
    const lastT = a.sched.length ? a.sched[a.sched.length - 1].t : 0;
    if (B.petals) wrap(t => { if (t !== lastT) return; const TG = G.E.filter(e => e.st !== 'dead' && e.hp > 0 && !(e.delay > 0) && !e.ally && Math.hypot(e.x - H.x, e.y - H.y) < HH() * 8).sort((p, q) => Math.hypot(p.x - H.x, p.y - H.y) - Math.hypot(q.x - H.x, q.y - H.y)); for (let k = 0; k < B.petals; k++) { const an = k * 6.283 / B.petals;   // 花瓣 5 片追蹤；r3.536：每片分配不同敵人（輪流），不再全追同一隻
      G.PROJ.push({ x: H.x + Math.cos(an) * 20, y: H.y, h: HH() * 0.6 * s0(), vx: Math.cos(an) * 4, vy: Math.sin(an) * 2, left: HH() * 6, d0: HH() * 6, mult: B.m * 0.6 * (a.mult || 1), raw: B.m * 0.6, a, pierce: 1, hits: [], face: H.face, home: 1, tgt: TG.length ? TG[k % TG.length] : null, petal: 1, img: 'petal' }); } });
    if (B.rain && B.rain.r) wrap(() => { for (const z of G.ZONES) if (z.a === a && z.k === 'rain') z.r = HH() * B.rain.r * (1 + (B.rl || 0) * (lv - 1)) * s0(); }); }
  const st0 = SKB.start;
  SKB.start = function (a, s, lv) { const b = SKB.get(W.curId(), s.id); if (!b) return false;
    if (b.t === 'behind') return behind(a, s, lv, b);
    if (b.t === 'fire' || b.t === 'evade') return custom(a, s, lv, b);
    const ok = st0.call(SKB, a, s, lv); if (ok) { extras(a, s, lv, b); a.sched.sort((p, q) => p.t - q.t); const tl = a.sched.length ? a.sched[a.sched.length - 1].t : 0, pad = b.t === 'line' ? 26 : 4; if (tl + pad > a.T) a.T = tl + pad; } return ok; };   // 動作長度至少涵蓋最後一個排程（連射第 3～5 發不會被截掉）
  /* 架勢反擊：前扇範圍內全部反擊（cr＝半徑 H）；接刃火花；交鋒返脈極意：反擊後可立刻接普攻第 4 段 */
  const ct0 = SKB.counter;
  SKB.counter = function (e) { const a = H.act, B = a && a.B, ok = ct0.call(SKB, e); if (!ok || !B) return ok;
    if (B.cr) for (const o of G.E) if (o !== e && alive(o) && inFront(o, HH() * B.cr * s0(), HH() * 0.5 * s0())) SKB.hitE(o, a, B.m, { last: true, big: true, crit: B.crit });
    if (B.spark) for (let k = 0; k < 10; k++) G.FX.push({ k: 'spark', x: H.x + H.face * 14, y: chestY(), vx: H.face * (1 + Math.random() * 3), vy: -1 - Math.random() * 3, t: 0, life: 22 });
    if (B.moon) VF('moon', { x: H.x, y: chestY(), r: HH() * 1.1 * s0(), face: H.face, life: 20 });
    if (B.toFinish) { H.toFinish = 1; a.T = Math.min(a.T, H.t + 4); G.UI.toast('反擊！接普攻第 4 段'); }
    return ok; };

  /* ---------- 6. 向量特效 ---------- */
  /* 手繪的櫻花瓣（fx_wx.webp：四款、每款 8 格翻面）；圖還沒到才用程式畫的 */
  const petal = (c, x, y, sz, rot, al, i) => { c.save(); c.translate(x, y); c.rotate(rot * 0.6); c.globalAlpha = al; const A = G.AMBX, n = i | 0; if (A && A.pic && A.pic(c, 'sak' + ['', '1', '2', '3'][n % 4], ((rot * 1.6 + n * 3) % 8 + 8) % 8, 0, 0, sz * (2.1 + (n * 5 % 3) * 0.35))) return c.restore(); c.fillStyle = '#ffb7cd'; c.beginPath(); c.moveTo(0, -sz); c.quadraticCurveTo(sz * 0.9, -sz * 0.2, 0, sz); c.quadraticCurveTo(-sz * 0.9, -sz * 0.2, 0, -sz); c.fill();
    c.fillStyle = '#ffe9f1'; c.beginPath(); c.ellipse(0, -sz * 0.2, sz * 0.25, sz * 0.5, 0, 0, 6.283); c.fill(); c.restore(); };
  /* 花瓣旋風（r3.876.0）：手繪花瓣排成一條往上繞的線，底下繞得寬、越往上越收，像捲起來的風；後半圈畫在人後面。
   * o：r 底部半徑（人高）、h 高、life 格數、end 最後幾格往外散開、fol 跟著主角 */
  const TW = { LP: 3.6, IN: (() => { const N = 200, A = [0]; for (let i = 1; i <= N; i++) A.push(A[i - 1] + 1 - 0.84 * Math.pow((i - 0.5) / N, 0.85)); const T = []; for (let i = 0, k = 0; i <= N; i++) { while (k < N && A[k] < A[N] * i / N) k++; T.push(k / N); } return p => { const x = p * N, j = Math.min(N - 1, x | 0); return T[j] + (T[j + 1] - T[j]) * (x - j); }; })() };   /* IN：讓花瓣沿著線等距排（底下圈大、花瓣就多） */
  const twR = q => 1 - 0.84 * Math.pow(q, 0.85), sakLv = id => 1 + 0.05 * ((W.lv(id) || 1) - 1);
  const slow = () => Math.max(0.5, Math.min(1, (G.FXK || 1) * ((G.AMBX && G.AMBX.aqK) || 1)));   /* 手機跑不動、自動降畫質時，花瓣跟著變少 */
  function petalTorn(o) { const VX = G.VX; if (!VX || !VX.custom) return null; const K = HH() * s0(), R = K * o.r, HT = K * (o.h || 2.5), L = o.life, E = o.end || 18, n = Math.round(Math.min(230, 84 * o.r + 10) * slow()), f = H.face || 1, sd = Math.random() * 6.283, T = { x: H.x, y: H.y, a0: H.act, pw: 0, sp: 0 };
    const an = (q, t) => sd - f * (q * TW.LP * 6.283 + t * 0.17 + T.sp), rd = q => R * twR(q), ht = q => HT * (0.03 + 0.97 * q);
    const half = front => (ob, c) => { const t = ob.t; if (front) { if (o.fol && H.act === T.a0) { T.x = H.x; T.y = H.y; } T.pw *= 0.9; T.sp += T.pw; } const gw = 1 - Math.pow(1 - Math.min(1, t / (o.grow || 13)), 2), op = t > L - E ? (t - (L - E)) / E : 0;
      for (let i = 0; i < n; i++) { const q = TW.IN((i / n + t * 0.0045) % 1); if (q > gw) continue; const g = an(q, t) + ((i * 7 % 5) - 2) * 0.03, sn = Math.sin(g); if ((sn >= 0) !== front) continue; const lo = i % 9 === 3 ? 1.2 + (i % 3) * 0.12 : 1 + ((i * 13 % 9) - 4) * 0.012, fly = op * (1.2 - 0.5 * op) * K * (1.1 + (i * 11 % 6) * 0.32);
        const rr = rd(q) * lo * (0.6 + 0.4 * Math.min(1, t / 8)) + fly, y = T.y - ht(q) - ((i * 5 % 7) - 3) * 0.014 * K + sn * rr * 0.27 + op * op * ht(q) * 0.45, al = Math.min(1, t / 4, (gw - q) * 8 + 0.2) * (1 - op * op) * (front ? 1 : 0.78);
        petal(c, T.x + Math.cos(g) * rr, y, K * (0.05 + (i * 3 % 4) * 0.009) * (1 + 0.28 * sn), g * 1.3 + i + t * 0.16, al, i); } };
    const cl = h => (ob, c) => { if (G.GLR && G.GLR.sharp) G.GLR.sharp(T.y, 2, () => h(ob, c)); else h(ob, c); }; VX.custom(cl(half(false)), L, 'g', { up: T.y }); VX.custom(cl(half(true)), L, 'o'); twWind(T, { K, L, E, R, f, rd, ht }); return T; }
  /* 旋風裡的風：櫻色的風痕一道一道沿著圈掃過去（a/tk 的 WI1） */
  const TWF = { $: 'WI1', go(X, o) { const { T, K, L, E, f, rd, ht } = o;
      for (let t = 2, i = 0; t < L - E; t += 3, i++) { const q = [0.03, 0.31, 0.59, 0.17, 0.45, 0.75][i % 6], w = rd(q) / K * 2.2; X.at(t, () => X.c('WI1', T.x, T.y, w, { f: -f, p: '#ffb4d0,#fff4f8,#dc7aa4', life: 16, a: 0.46, fi: 5, fo: 9, s0: 0.9, sd: 8, gl: 0.15, flat: 0.62, rot: 0.05 * f, at: u => [T.x + f * (0.16 - u * 0.022) * K, T.y - ht(q) - u * 0.008 * K + rd(q) * 0.12] })); } } }, TWK = 'esk:sakura';
  function twWind(T, o) { const M = G.MFX; if (M && M.on && M.on(TWK, 1) && M.use(TWK)) M.run(H, 1, TWF.go, Object.assign({ T, x: T.x, y: T.y }, o)); }
  { let k = 0; const st9 = G.STORY.step; G.STORY.step = function () { const r = st9.apply(this, arguments); if (++k % 60 === 0) { const M = G.MFX; if (M && M.on && W.curId) { const sl = W.curId() === 'katana' && W.slots ? W.slots() : null, U0 = sl && W.ult && W.ult(), on = !!sl && (Object.values(sl).some(v => v === 'sakura' || v === 'sakuramai') || !!(U0 && U0.id === 'sakuramai')); if (on && !M.on(TWK, 1)) M.need(TWK, TWF); else if (!on && M.on(TWK, 1)) M.free(TWK); } } return r; }; }   /* 有裝這兩招才載圖 */
  /* 滿地落櫻：花瓣先從旋風頂上往四面拋出去，再一路飄落、躺在地上慢慢淡掉。r 半徑（人高）、life 格數（飄多久）、n 花瓣數 */
  function petalScatter(x0, y0, r, life, n) { const VX = G.VX; if (!VX || !VX.custom) return; n = Math.round(n * slow()); const K = HH() * SC.depth(y0), R = K * r, rnd = (a, b) => a + Math.random() * (b - a), P = [];
    for (let i = 0; i < n; i++) { const first = i < n * 0.5, an = Math.random() * 6.283, d = Math.sqrt(Math.random()), D = rnd(58, 88), w = first ? rnd(0, 8) : rnd(14, Math.max(16, life - 60)); P.push({ i, first, w, D, x: x0 + Math.cos(an) * d * R, y: y0 + Math.sin(an) * d * R * 0.34, h: K * (first ? 2.5 : rnd(2.4, 3.6)), z: rnd(0.085, 0.125), s: rnd(0, 6.283), sw: rnd(0.1, 0.24) * K }); }
    const L = life + 60, half = front => (ob, c) => { const t = ob.t; for (const p of P) { if ((p.y >= y0) !== front) continue; const u = t - p.w; if (u < 0) continue; const q = Math.min(1, u / p.D), k = SC.depth(p.y) / SC.depth(y0), rest = u - p.D, al = Math.min(1, u / 6) * (rest > 0 ? Math.max(0, 1 - rest / 46) : 1) * Math.min(1, (L - t) / 20); if (al <= 0.02) continue;
        const e = p.first ? 1 - Math.pow(1 - Math.min(1, u / 34), 2.4) : 1, wv = Math.sin(u * 0.09 + p.s) * p.sw * (1 - q), X = p.first ? x0 + (p.x - x0) * e : p.x, Y = p.first ? y0 + (p.y - y0) * e : p.y, up = p.first ? p.h * (1 - q) * (1 + 0.5 * Math.sin(Math.min(1, q * 2) * 3.14)) : p.h * (1 - q);
        petal(c, X + wv, Y - up, K * p.z * k, rest > 0 ? p.s : p.s + u * 0.11, al, p.i); } };
    VX.custom(half(false), L, 'g', { up: y0 }); VX.custom(half(true), L, 'o'); }
  G.SAKFX = { torn: petalTorn, scatter: petalScatter, lv: sakLv, petal };
  G.FXV = {
    petalstorm(f, a, c) { f.x = H.x; f.y = H.y; const sz = HH() * s0() * 0.1;   // 櫻花風暴：花瓣繞身旋轉、半徑隨時間擴張
      for (let i = 0; i < f.n; i++) { const an = f.t * 0.16 + i * 6.283 / f.n, rr = f.r * (0.55 + 0.45 * ((i * 7) % 5) / 4) * (0.7 + 0.3 * Math.min(1, f.t / 12)), x = f.x + Math.cos(an) * rr, y = f.y - HH() * s0() * (0.25 + 0.5 * ((i * 3) % 4) / 3) + Math.sin(an) * rr * 0.35;
        petal(c, x, y, sz, an * 2 + i, Math.min(1, a * 2), i); } },
    petalburst(f, a, c) { const k = 1 - a, sz = HH() * s0() * 0.09; 
      /* 花瓣貼著地面往外推開一圈，越外面揚得越高 */
      { const K = HH() * s0(), e = 1 - (1 - k) * (1 - k), n = 26; for (let i = 0; i < n; i++) { const an = i * 6.283 / n + f.x * 0.01 + k * 0.7, rr = f.r * (0.4 + 0.85 * e) * (0.86 + 0.28 * (i * 7 % 5) / 4), up = K * (0.04 + 0.4 * k * (i * 3 % 4) / 3); petal(c, f.x + Math.cos(an) * rr, f.y + K * 0.45 + Math.sin(an) * rr * 0.4 - up, sz * (0.8 + (i * 11 % 4) * 0.14), an + f.t * 0.22 + i, Math.min(1, a * 1.8), i); } }
      for (let i = 0; i < 16; i++) { const an = i * 0.3927 + f.x * 0.01, rr = f.r * (0.2 + k * 0.9); petal(c, f.x + Math.cos(an) * rr, f.y + Math.sin(an) * rr * 0.45, sz, an + f.t * 0.3, a, i); } },
    petalfall(f, a, c) { const sz = HH() * s0() * 0.052; for (let i = 0; i < 18; i++) { const ph = (f.t * 1.2 + i * 29) % 70, x = f.x + (((i * 53) % 100) / 50 - 1) * f.r + Math.sin(ph * 0.1 + i) * 6, y = f.y - HH() * s0() * 1.6 + ph * HH() * s0() * 1.6 / 70;
        petal(c, x, y, sz, ph * 0.12 + i, Math.min(1, a * 2) * (1 - ph / 90), i); } },
    slashline(f, a, c) { const g = c.createLinearGradient(f.x0, f.y0, f.x1, f.y1); g.addColorStop(0, 'rgba(' + f.col + ',0)'); g.addColorStop(0.7, 'rgba(' + f.col + ',' + a + ')'); g.addColorStop(1, 'rgba(255,255,255,' + a + ')');
      c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = g; c.lineCap = 'round';
      for (const [w, k] of [[f.w * 3, 0.25], [f.w, 1]]) { c.globalAlpha = k; c.lineWidth = w * (0.4 + a * 0.6); c.beginPath(); c.moveTo(f.x0, f.y0); c.lineTo(f.x1, f.y1); c.stroke(); } c.restore(); },
    ring(f, a, c) { const p = Math.min(1, f.t / (f.life * 0.6)); c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(225,240,255,' + a + ')'; c.lineWidth = 2 + 4 * a;
      c.beginPath(); c.ellipse(f.x, f.y - 4, f.r, f.r * 0.42, 0, -Math.PI / 2, -Math.PI / 2 + p * 6.283); c.stroke(); c.restore(); },
    moon(f, a, c) { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,236,170,' + a + ')'; c.lineWidth = 3 + 5 * a; c.lineCap = 'round';
      const r = f.r * (0.8 + 0.2 * (1 - a)); c.beginPath();
      if (f.face > 0) c.arc(f.x, f.y, r, -1.4, 1.4); else c.arc(f.x, f.y, r, Math.PI - 1.4, Math.PI + 1.4); c.stroke(); c.restore(); },
    aura(f, a, c) { f.x = H.x; f.y = H.y; c.save(); c.globalCompositeOperation = 'lighter'; const col = f.col || '235,245,255';
      const h = HH() * s0(), g = c.createRadialGradient(f.x, f.y - h * 0.5, 0, f.x, f.y - h * 0.5, h * 0.7); g.addColorStop(0, 'rgba(' + col + ',' + a * 0.35 + ')'); g.addColorStop(1, 'rgba(' + col + ',0)');
      c.fillStyle = g; c.beginPath(); c.ellipse(f.x, f.y - h * 0.5, h * 0.45, h * 0.7, 0, 0, 6.283); c.fill();   // 身上白氣：柔光＋上升氣流
      for (let i = 0; i < 10; i++) { const ph = (f.t * 1.8 + i * 17) % 60, x = f.x + Math.sin(i * 2.1 + f.t * 0.06) * h * 0.28, y = f.y - h * 0.1 - ph * h / 55; c.fillStyle = 'rgba(245,250,255,' + (a * 0.7 * (1 - ph / 60)) + ')';
        c.beginPath(); c.ellipse(x, y, h * 0.04, h * 0.1, 0, 0, 6.283); c.fill(); } c.restore(); },
    scar(f, a, c) { const fl = f.t > f.life - 10 ? 1 : 0.5 + 0.3 * Math.sin(f.t * 0.6); c.save(); c.globalCompositeOperation = 'lighter';
      c.strokeStyle = 'rgba(255,' + (120 + 100 * (1 - fl)) + ',120,' + fl + ')'; c.lineWidth = 2 + 3 * fl; c.beginPath(); c.moveTo(f.x, f.y - 2); c.lineTo(f.x + f.face * f.len, f.y - 8); c.stroke(); c.restore(); },
    petal(p, c) { const an = (G.t || 0) * 0.2 + p.x * 0.05; petal(c, p.x, p.y - p.h, HH() * SC.depth(p.y) * 0.11, an, 1, 1); }
  };

  /* ======== 7. 鐵砲／和弓 ======== */
  Object.assign(ACTK, G.DATA['55_wpn_v2'].T_2);
  const MUZ = G.DATA['55_wpn_v2'].MUZ;
  W.muzzle = function () { const a = H.act, nm = a && (a.cn || a.name), L = a && (MUZ[W.curId()] || {})[nm]; if (!L) return null; const fr = G.heroFrame(), i = a.r.f.indexOf(fr); let p = i >= 0 ? L[i] : null;
    for (let d = 1; !p && d < L.length; d++) p = L[i - d] || L[i + d]; if (!p) return null;
    const u = W.unit(), sc = ancK(u, nm); return [H.x + H.face * p[0] * sc, H.y - (H.hop || 0) + p[1] * sc]; };
  const PK = { teppo: { projectile_bullet_a: 'lead', projectile_bullet_b: 'lead', skill_fire_ball_a: 'bomb' }, yumi: { projectile_arrow_a: 'arrow', projectile_arrow_b: 'barrow' } };
  function muzzleFx(big) { const m = W.muzzle(); if (!m) return; const h = HH() * s0();
    if (W.curId() === 'teppo') { VF('flash', { x: m[0], y: m[1], r: h * (big ? 0.36 : 0.2), face: H.face, life: 6 }); VF('smoke', { x: m[0], y: m[1], face: H.face, life: 42, n: big ? 6 : 3, h }); }
    else if (W.curId() === 'yumi') VF('twang', { x: m[0] - H.face * h * 0.06, y: m[1], h: h * 0.55, life: 8 }); }
  const aimFrom = p => { const m = W.muzzle(); if (m) { p.x = m[0]; p.h = Math.max(4, H.y - m[1]); } };
  const BF = G.BUFF, take = k => { const v = BF.get(k); if (v > 0) { BF.v[k]--; if (BF.v[k] <= 0) BF.t[k] = 0; } return v; };
  const nextShotMul = () => { const v = BF.get('nextShot'); if (v) BF.t.nextShot = 0; return 1 + v / 100; };
  /* 普攻（合約 projectile）→ 依招式分類的飛行物，從槍口／弓弦發出 */
  W.shoot = function (ev, a, mult, big) { const P = (EVP[W.curId()] || {})[a.name]; if (!P || !P.pk) return false;
    const N = P.pellets || 1, sp = (P.arc || 0) * Math.PI / 180, s = s0(), pr = take('pierceShots') > 0, mul = nextShotMul();
    for (let k = 0; k < N; k++) { const an = N > 1 ? -sp / 2 + sp * k / (N - 1) : 0, spd = P.pk === 'pellet' ? 10 : 11;
      const p = { x: H.x + H.face * 20 * s, y: H.y, h: HH() * 0.52 * s, vx: H.face * Math.cos(an) * spd, vy: Math.sin(an) * spd * 0.5, left: P.d * HH() * s, mult: mult * mul * (N > 1 ? 1.6 / N : 1), big,
        pierce: pr ? 9 : P.pierce || 1, hits: [], face: H.face, pk: P.pk, trail: P.trail, kb: P.kb ? P.kb * HH() * s / 5 : 0 };
      aimFrom(p); G.PROJ.push(p); }
    muzzleFx(big); return true; };
  /* 技能飛行物：散彈展開、最近目標、射程覆寫、分類外觀、槍口出手 */
  const pj0 = SKB.proj;
  SKB.proj = function (a, o) { const B = (a && a.B) || {}, wid = W.curId(), s = s0(), mul = nextShotMul();
    if (B.near) { const e = G.E.filter(e => alive(e) && (e.x - H.x) * H.face > 0 && Math.abs(e.x - H.x) < HH() * 6 * s).sort((p, q) => Math.abs(p.x - H.x) - Math.abs(q.x - H.x))[0]; if (e) o = Object.assign({}, o, { d: Math.max(HH() * s, Math.abs(e.x - H.x)) }); }
    if (B.pd) o = Object.assign({}, o, { d: HH() * B.pd * s });
    if (B.sway) o = Object.assign({}, o, { an: Math.sin(H.t * 0.12) * 0.35 });
    const one = (oo, an, pk) => { const n0 = G.PROJ.length; pj0.call(SKB, a, Object.assign({}, oo, { an, m: oo.m * mul })); const p = G.PROJ[n0]; if (!p) return; aimFrom(p);
      p.pk = pk || B.pk || (PK[wid] || {})[oo.img]; if (B.fast) { p.vx *= 2; p.vy *= 2; } if (B.trailP) p.trail = 1;
      if (pk === 'pellet') { p.left = Math.min(p.left, oo.d); const kb = (o.last && B.knockLast ? 1 : 0) || B.kbP || 0; if (kb) p.kb = kb * HH() * s / 5; if (B.stunP) p.stun = B.stunP; }
      else if (B.kbP) p.kb = B.kbP * HH() * s / 5;
      if (a.stance && B.knockC) p.kb = HH() * s / 5; if (B.dot && p.bomb) p.dotZ = B.dot; };
    if (B.pellets) { const N = o.last && B.lastPellets ? B.lastPellets : B.pellets, sp = o.last && B.lastSpread ? B.lastSpread : B.spreadP || 0.8;
      for (let k = 0; k < N; k++) one(Object.assign({}, o, { m: o.m * 1.6 / N }), (o.an || 0) - sp / 2 + sp * k / (N - 1), 'pellet'); }
    else one(o, o.an || 0);
    muzzleFx(o.last && (B.bigFlash || B.downLast)); };
  /* 自訂型別：火花斷進（地面火線）、換步藏弓（閃避＋下一箭強化） */
  let custom = function (a, s, lv, b) { const B = a.B = Object.assign({}, b, lv >= 3 ? b.m3 : {}, lv >= 5 ? b.m5 : {}); a.beh = b.t; a.ev = []; a.noMv = true; a.sched = [];
    const c = a.c, t0 = Math.max(2, c && c.ev && c.ev.length ? c.ev[0].at : Math.round(a.T * 0.35)), hs = HH() * s0();
    if (b.t === 'fire') a.sched.push({ t: t0, f: () => { const x = H.x + H.face * hs * 3; muzzleFx(true); for (let k = 0; k < 14; k++) G.FX.push({ k: 'spark', x: H.x + H.face * hs * (0.5 + k * 0.18), y: H.y - hs * 0.3, vx: H.face * 2, vy: -1 - Math.random() * 2, t: 0, life: 26 });
      G.ZONES.push({ k: B.burn ? 'field' : 'slowz', x, y: H.y, r: hs * 0.9, t: 0, life: B.dur, m: B.burn || 0, a, fx: 'skill_fire_ground_a', slow: 30 }); } });   // 無灼燒時只緩速（不造成傷害）
    else { a.mv2 = { d: -hs * B.d, f0: 1, f1: 12 }; H.inv = Math.max(H.inv, B.inv); a.sched.push({ t: 2, f: () => { G.FX.push({ k: 'ghost', u: W.unit().key, fr: G.heroFrame(), x: H.x, y: H.y, face: H.face, s: s0() * W.actK(a.name), t: 0, life: 20 });
      BF.add('nextShot', 50, 300); if (B.nextCrit) BF.add('nextCrit', 100, 300); G.UI.toast('下一箭傷害 +50%' + (B.nextCrit ? '・必會心' : '')); } }); }
    return true; }
  /* 火線緩速、炮彈落點燃燒區 */
  const zs0 = SKB.step; SKB.step = function () { zs0.call(SKB); for (const z of G.ZONES) if (z.k === 'slowz' && z.t % 40 === 1) G.spawnFx(z.fx, 0, z.x, z.y - 14, 1, SC.depth(z.y) * 1.6);
    for (const z of G.ZONES) if (z.slow) for (const e of G.E) if (alive(e) && Math.hypot(e.x - z.x, (e.y - z.y) * 1.8) < z.r + 16) { e.db = e.db || {}; e.db.slow = Math.max(e.db.slow || 0, z.slow); e.db.slowT = Math.max(e.db.slowT || 0, 10); } };
  const ps0 = G.projStep; G.projStep = function () { const L = G.PROJ.slice(), nh = L.map(p => p.hits.length); ps0();
    L.forEach((p, i) => { const B = p.a && p.a.B; if (!B || !B.slowArrow || p.hits.length === nh[i]) return; const e = p.hits[p.hits.length - 1], sl = o => { o.db = o.db || {}; o.db.slow = Math.max(o.db.slow || 0, 50); o.db.slowT = Math.max(o.db.slowT || 0, B.slowT ? 180 : 120); };   // 壓弦拒進：緩速 2 秒（進化 3 秒）；極意：擊退撞到的敵人也緩速
      sl(e); if (B.slowChain) for (const o of G.E) if (o !== e && alive(o) && Math.hypot(o.x - e.x, o.y - e.y) < HH() * 1.2) sl(o); }); for (const p of L) if (p.done && p.dotZ && !p.dz) { p.dz = 1; G.ZONES.push({ k: 'field', x: p.x, y: p.y, r: HH() * s0(), t: 0, life: p.dotZ.t, m: p.dotZ.m, a: p.a, fx: p.dotZ.fx }); } };

  Object.assign(SKB.BEH.teppo, G.DATA['55_wpn_v2'].T_3);
  Object.assign(SKB.BEH.yumi, G.DATA['55_wpn_v2'].T_4);
  /* 遠程專屬的追加：瞄準線、增益光、裝填後增益、終幕炮彈、側移、冷卻縮短、標記箭、箭雨對準最近敵人 */
  const ex0 = extras; extras = function (a, s, lv, b) { ex0(a, s, lv, b); const B = a.B; if (!B) return; const hs = HH() * s0();
    if (B.aim) VF('aim', { life: B.charge || 30, len: hs * (B.d || 10) });
    if (B.glow) a.sched.push({ t: 2, f: () => VF('aura', { x: H.x, y: H.y, life: 60, col: B.glow === 'gold' ? '255,225,150' : '170,215,255' }) });
    if (B.after || B.pierceShots) a.sched.push({ t: a.T - 1, f: () => { if (B.after) BF.add('aspd', B.after.aspd, B.after.t); if (B.pierceShots) { BF.add('pierceShots', B.pierceShots, 600); G.UI.toast('之後 3 發普攻穿透'); } } });
    if (B.fastAct) { a.T = Math.round(a.T * B.fastAct); for (const x of a.sched) x.t = Math.min(a.T - 1, Math.round(x.t * B.fastAct)); }
    if (B.finalBomb) a.sched.push({ t: a.T - 2, f: () => { pj0.call(SKB, a, { img: 'skill_fire_ball_a', d: hs * 5, m: 3, pierce: 1, bomb: hs * 2, lob: 1, last: true }); const p = G.PROJ[G.PROJ.length - 1]; if (p) { aimFrom(p); p.pk = 'bomb'; } muzzleFx(true); } });
    if (B.sideStep) a.mv2 = { d: 0, dy: (Math.random() < 0.5 ? -1 : 1) * hs, f0: 1, f1: 12 };
    if (B.inv && (b.t === 'back' || B.sideStep)) a.invAll = true;
    if (B.cdr && a.chainK !== undefined) a.sched.push({ t: 1, f: () => { const k = 'k:' + a.chainK; if (H.cd[k]) H.cd[k] = Math.round(H.cd[k] * B.cdr); } });
    if (B.shootMark) a.sched.push({ t: Math.max(2, Math.round(a.T * 0.4)), f: () => SKB.proj(a, { img: 'projectile_arrow_a', d: hs * 10, m: 1, pierce: 1, last: true }) });
    if (B.impact) a.sched.push({ t: Math.max(2, Math.round(a.T * 0.4)), f: () => { const m = W.muzzle() || [H.x, H.y - hs * 0.55]; VF('slashline', { x0: m[0], y0: m[1], x1: m[0] + H.face * hs * 4, y1: m[1], w: 3, life: 12, col: '255,255,255' }); } });
    if (B.nearZ) a.sched.push({ t: 1, f: () => { const z = G.ZONES.find(z => z.a === a), e = G.E.filter(e => alive(e) && Math.abs(e.x - H.x) < hs * 6).sort((p, q) => Math.abs(p.x - H.x) - Math.abs(q.x - H.x))[0]; if (z && e && !z.follow) { z.x = e.x; z.y = e.y; } } }); };
  const ct1 = SKB.counter; SKB.counter = function (e) { const a = H.act, B = a && a.B, ok = ct1.call(SKB, e); if (ok && B && B.blockCrit) { BF.add('nextCrit', 100, 300); G.UI.toast('下一發必會心'); } return ok; };

  /* 向量飛行物與特效（大小以身高 H 為單位） */
  Object.assign(G.FXV, {
    proj(p, c) { const s = SC.depth(p.y), h = HH() * s, y = p.y - p.h - (p.arc || 0), dir = Math.sign(p.vx) || p.face, an = Math.atan2(p.vy * 0.5, Math.abs(p.vx)) * dir; c.save(); c.translate(p.x, y);
      if (p.pk === 'lead' || p.pk === 'pellet') { const L = Math.min(h * (p.pk === 'lead' ? 1.1 : 0.5), Math.abs(p.vx) * 5), g = c.createLinearGradient(-dir * L, 0, 0, 0); g.addColorStop(0, 'rgba(255,220,140,0)'); g.addColorStop(1, 'rgba(255,236,180,.9)');
        c.rotate(an * dir); c.strokeStyle = g; c.lineWidth = Math.max(1, h * 0.03); c.beginPath(); c.moveTo(-dir * L, 0); c.lineTo(0, 0); c.stroke(); c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(0, 0, h * (p.pk === 'lead' ? 0.04 : 0.03), 0, 6.283); c.fill(); }
      else if (p.pk === 'bomb') { c.fillStyle = '#1d1a18'; c.beginPath(); c.arc(0, 0, h * 0.125, 0, 6.283); c.fill(); c.strokeStyle = '#6b5a48'; c.lineWidth = 1.5; c.stroke();
        c.fillStyle = 'rgba(255,' + (150 + Math.random() * 100 | 0) + ',60,.95)'; c.beginPath(); c.arc(h * 0.08, -h * 0.13, h * 0.035 + Math.random() * 1.5, 0, 6.283); c.fill(); }
      else { const L = h * 0.45, w = L / 8; c.rotate(Math.atan2(p.vy * 0.5, p.vx)); const col = p.pk === 'rarrow' ? '255,120,90' : p.pk === 'barrow' ? '140,200,255' : '255,250,235';
        if (p.pk === 'barrow' || p.trail) { const g = c.createLinearGradient(-L * 2.2, 0, 0, 0); g.addColorStop(0, 'rgba(' + col + ',0)'); g.addColorStop(1, 'rgba(' + col + ',.55)'); c.strokeStyle = g; c.lineWidth = w * 1.4; c.beginPath(); c.moveTo(-L * 2.2, 0); c.lineTo(0, 0); c.stroke(); }
        c.strokeStyle = '#6b4a2e'; c.lineWidth = Math.max(1, w * 0.45); c.beginPath(); c.moveTo(-L, 0); c.lineTo(-w, 0); c.stroke();   // 箭桿
        c.fillStyle = p.pk === 'rarrow' ? '#ff6a4a' : '#dfe6ee'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-w * 2.2, -w * 0.7); c.lineTo(-w * 2.2, w * 0.7); c.fill();   // 箭頭
        c.fillStyle = '#f2efe6'; c.beginPath(); c.moveTo(-L, 0); c.lineTo(-L + w * 2, -w * 0.9); c.lineTo(-L + w * 2.4, 0); c.lineTo(-L + w * 2, w * 0.9); c.fill(); }   // 箭羽
      c.restore(); },
    flash(f, a, c) { c.save(); c.globalCompositeOperation = 'lighter'; const r = f.r * (0.6 + 0.4 * a), g = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, r); g.addColorStop(0, 'rgba(255,250,220,' + a + ')'); g.addColorStop(0.4, 'rgba(255,190,90,' + a * 0.8 + ')'); g.addColorStop(1, 'rgba(255,120,40,0)');
      c.fillStyle = g; c.beginPath(); c.ellipse(f.x + f.face * r * 0.5, f.y, r * 1.3, r * 0.6, 0, 0, 6.283); c.fill(); c.restore(); },
    smoke(f, a, c) { for (let i = 0; i < f.n; i++) { const k = f.t / f.life, x = f.x + f.face * (f.h * 0.1 + i * f.h * 0.06) * (1 + k * 2), y = f.y - k * f.h * 0.35 - i * 2, r = f.h * (0.06 + k * 0.12);
        c.fillStyle = 'rgba(200,200,195,' + a * 0.35 + ')'; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill(); } },
    twang(f, a, c) { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(230,245,255,' + a * 0.8 + ')'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(f.x, f.y - f.h / 2); c.quadraticCurveTo(f.x + Math.sin(f.t * 2) * 4, f.y, f.x, f.y + f.h / 2); c.stroke(); c.restore(); },
    skyarrow(f, a, c) { const k = Math.min(1, f.t / 5), y0 = f.y - f.h * 2.2, y1 = y0 + (f.y - y0) * k; c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createLinearGradient(f.x, y1 - f.h * 0.5, f.x, y1); g.addColorStop(0, 'rgba(255,240,180,0)'); g.addColorStop(1, 'rgba(255,248,210,' + a + ')');
      c.strokeStyle = g; c.lineWidth = Math.max(1.6, f.h * 0.04); c.beginPath(); c.moveTo(f.x, y1 - f.h * 0.7); c.lineTo(f.x, y1); c.stroke(); c.fillStyle = 'rgba(255,252,230,' + a + ')'; c.beginPath(); c.arc(f.x, y1, f.h * 0.03, 0, 6.283); c.fill(); if (k >= 1) { c.fillStyle = 'rgba(255,240,190,' + a * 0.5 + ')'; c.beginPath(); c.ellipse(f.x, f.y, f.h * 0.18 * a, f.h * 0.05, 0, 0, 6.283); c.fill(); } c.restore(); },
    aim(f, a, c) { const m = W.muzzle(); if (!m || !H.act) return; c.save(); c.strokeStyle = 'rgba(255,60,60,' + (0.35 + 0.4 * Math.abs(Math.sin(f.t * 0.4))) + ')'; c.lineWidth = 1.2; c.setLineDash([6, 4]); c.beginPath(); c.moveTo(m[0], m[1]); c.lineTo(m[0] + H.face * f.len, m[1]); c.stroke(); c.restore(); } });

  /* ======== 8. 長槍／斧 ======== */
  Object.assign(ACTK, G.DATA['55_wpn_v2'].T_5);
  Object.assign(BLADE, G.DATA['55_wpn_v2'].T_6);
  Object.assign(KEEP_MV, { yari: [['long_pierce', '長驅', 'attack', 1, 30], ['ground_sweep', '盤槍掃', 'attack', 3, 40], ['shaft_break', '天墜石突', 'attack', 6, 36], ['shaft_gate', '柄返', 'guard', 9, 30]],
    ono: [['stepping_cleave', '踏劈開門', 'attack', 1, 30], ['heavy_sweep', '橫岳重掃', 'attack', 3, 48], ['wedge_break', '楔刃破甲', 'attack', 6, 36], ['axe_brace', '架斧候隙', 'guard', 9, 30]] });
  Object.assign(MAPMV, { yari: { double_thrust: 'long_pierce', fixed_line: 'shaft_gate', focused_point: 'shaft_break', intercept_thrust: 'shaft_gate', pulling_retreat: 'long_pierce', rising_point: 'shaft_break', side_gap: 'long_pierce', tip_probe: 'long_pierce' },
    ono: { falling_ground: 'heavy_sweep', hook_probe: 'wedge_break', lifting_weight: 'heavy_sweep', low_pivot: 'heavy_sweep', peeling_drag: 'stepping_cleave', pivot_face: 'axe_brace', retreat_axe: 'axe_brace', shoulder_advance: 'stepping_cleave' } });
  for (const id of ['yari', 'ono']) { const w = W.BY[id]; w.mv = KEEP_MV[id].map(([i, n, k, u, cd]) => ({ id: i, n, k, u, cd })); w.MV = {}; for (const m of w.mv) w.MV[m.id] = m; }
  Object.assign(EVP, { yari: { normal_1: { shape: 'line', d: 2.0, tfx: 1 }, normal_2: { shape: 'line', d: 2.0, tfx: 1 }, combo_finisher_1: { shape: 'line', d: 2.0, tfx: 1 }, combo_finisher_2: { shape: 'line', d: 2.2, kb: 1, tfx: 2 } },
    ono: { normal_1: { d: 1.2, arc: 100, bleed: 1 }, normal_2: { d: 1.2, arc: 100, bleed: 1 }, combo_finisher_1: { shape: 'circle', d: 0.9, cx: 0.8, crack: 1 } } });
  const pa0 = W.patchAct; W.patchAct = function (name, r) { pa0(name, r); const P = (EVP[W.curId()] || {})[name]; if (!P || P.pk || !r.c || !r.c.ev || !P.shape) return; r.c = Object.assign({}, r.c, { ev: r.c.ev.map(e => Object.assign({}, e, { shape: P.shape }, P.cx ? { cx: P.cx } : {})) }); };
  /* 普攻追加：槍尖刺光（從槍尖往前）、下劈裂口 */
  W.onFire = function (ev, a, bp) { const P = (EVP[W.curId()] || {})[a.name]; if (!P) return; const hs = HH() * s0();
    if (P.tfx) { const p = bp || [H.x + H.face * hs * 0.8, H.y - hs * 0.5]; VF('slashline', { x0: p[0] - H.face * hs * 0.2, y0: p[1], x1: p[0] + H.face * hs * (P.tfx > 1 ? 1.0 : 0.6), y1: p[1], w: P.tfx > 1 ? 5 : 3, life: 10, col: '210,235,255' }); }
    if (P.crack) VF('crack', { x: H.x + H.face * hs * P.cx, y: H.y, r: hs * P.d, life: 30 }); };
  /* 命中記錄（同一招打到誰）＋流血：斧普攻、帶 bleed 的招式；流血＝每 0.5 秒小傷害＋紅色滴落 */
  const dmg0 = G.damageOni; G.damageOni = function (e, ...r) { const a = H.act; if (a && e && !G._bleedTick) { (a.hs = a.hs || new Set()).add(e); const P = (EVP[W.curId()] || {})[a.name];
      if ((P && P.bleed) || (a.B && a.B.bleed) || a.bleedNext) e.bleed = Math.max(e.bleed || 0, 180); }
    return dmg0.call(this, e, ...r); };
  const zs1 = SKB.step; SKB.step = function () { zs1.call(SKB);
    for (const e of G.E) if (e.bleed > 0 && alive(e)) { e.bleed--; if (e.bleed % 30 === 0) { G._bleedTick = 1; dmg0(e, 0.18, false); G._bleedTick = 0; }   /* r3.636.0：0.12→0.18（每秒 0.36） */
      if (e.bleed % 8 === 0 && !(G.STFX_V2 && G.STFX2)) VF('drip', { x: e.x + (Math.random() - 0.5) * 16, y: e.y - HH() * 0.6 * SC.depth(e.y) * (e.ratio || 1), vy: 0, g: e.y, life: 26 }); }
    for (const z of G.ZONES) if (z.k === 'ebomb') { if (alive(z.e)) { z.x = z.e.x; z.y = z.e.y; } if (z.t % 20 === 1) VF('ring', { x: z.x, y: z.y, r: HH() * 0.5 * s0(), life: 14 });
      if (z.t === z.life - 1) { G.spawnFx('skill_light_pillar_a', 0, z.x, z.y - 20, 1, SC.depth(z.y) * 2.2); SC.shake = 6; if (alive(z.e)) SKB.hitE(z.e, z.a, z.m, { last: true, big: true }); } } };
  /* 斧旋風：進化後旋轉中可移動 */
  const tk0 = SKB.tick; SKB.tick = function (a, mx, my) { tk0.call(SKB, a, mx, my); if (a.B && a.B.mobile) { const m = Math.hypot(mx, my); if (m > 0.2) G.tryMove(H, mx / m * 1.4, my / m * 1.0); } };
  /* 斧刃錨點：斧頭的刀光也跟著斧頭 */
  const BF2 = /^fx_tier_(yari|ono)_/; const sp1 = G.spawnFx;
  G.spawnFx = function (name, tier, x, y, face, s) { if (name === 'quakeseg') { const hs = HH() * s0(); VF('crack', { x, y: y + 14, r: hs * 0.45, life: 26 }); G.FX.push({ k: 'dust', x, y: y + 14, t: 0, life: 16 }); for (let k = 0; k < 3; k++) G.FX.push({ k: 'spark', x, y: y + 8, vx: (Math.random() - .5) * 3, vy: -1 - Math.random() * 3, t: 0, life: 16 }); SC.shake = Math.max(SC.shake || 0, 4); return null; }
    if (name === 'spike') return VF('spike', { x, y: y + 14, h: HH() * s0(), life: 20 }) && null;
    const bp = H.act && BF2.test(name || '') && Math.abs(x - H.x) < HH() * 2 * s0() ? W.bladePt() : null; const f = sp1(name, tier, bp ? bp[0] : x, bp ? bp[1] : y, face, s); if (f && bp) { f.act = H.act; f.fol = 1; } return f; };
  PK.ono = { hero_ono_projectile_flight: 'axe' };
  /* 山崩：三次巨劈，落點逐次前移、半徑遞增；極意最後一劈全畫面震地 */
  const cu0 = custom; custom = function (a, s, lv, b) { if (b.t !== 'quake3') return cu0(a, s, lv, b);
    const B = a.B = Object.assign({}, b, lv >= 3 ? b.m3 : {}, lv >= 5 ? b.m5 : {}); a.beh = b.t; a.ev = []; a.noMv = true; a.sched = []; const c = a.c, hs = HH() * s0();
    const t0 = Math.max(4, c && c.ev && c.ev.length ? c.ev[0].at : Math.round(a.T * 0.35)); a.T = Math.max(a.T, t0 + 34); a.invAll = true;
    for (let i = 0; i < 3; i++) a.sched.push({ t: t0 + i * 14, f: () => { const x = H.x + H.face * hs * (1.5 + i), r = hs * (B.grow ? 1.2 + 0.4 * i : 1.2), last = i === 2;
      G.spawnFx(b.fx, 0, x, H.y - hs * 0.4, H.face, s0() * 2.2 * r / (hs * 1.2)); VF('crack', { x, y: H.y, r, life: 34 }); SC.shake = last && B.screen ? 14 : 8; G.hitstop = 4;
      for (const e of G.E) if (alive(e) && (last && B.screen ? Math.abs(e.x - H.x) < hs * 8 : Math.hypot(e.x - x, (e.y - H.y) * 1.8) < r + 16)) SKB.hitE(e, a, B.m, { last, big: true }); } });
    return true; };
  const sk1 = SKB.start; SKB.start = function (a, s, lv) { const b = SKB.get(W.curId(), s.id); if (b && b.t === 'quake3') return custom(a, s, lv, b); return sk1.call(SKB, a, s, lv); };
  /* 長槍／斧專屬追加 */
  const ex1 = extras; extras = function (a, s, lv, b) { ex1(a, s, lv, b); const B = a.B; if (!B) return; const hs = HH() * s0(), lastT = a.sched.length ? a.sched[a.sched.length - 1].t : 0;
    const wrapLast = g => { for (const x of a.sched) if (x.t === lastT) { const f = x.f; x.f = () => { f(); g(); }; break; } };
    if (B.lastLong) wrapLast(() => { VF('slashline', { x0: H.x, y0: chestY(), x1: H.x + H.face * hs * B.lastLong, y1: chestY(), w: 5, life: 14, col: '220,240,255' }); for (const e of G.E) if (alive(e) && inFront(e, hs * B.lastLong, hs * 0.35)) SKB.hitE(e, a, B.m * 1.5, { last: true, big: true }); });
    if (B.followUp) a.sched.push({ t: lastT + 14, f: () => { VF('slashline', { x0: H.x + H.face * hs * 0.2, y0: H.y - hs * 1.2, x1: H.x + H.face * hs * 1.2, y1: H.y - hs * 1.6, w: 4, life: 12, col: '220,240,255' }); for (const e of a.hs || []) if (alive(e)) SKB.hitE(e, a, B.m * 0.8, { last: true, big: true }); } });
    if (B.dragonUp) wrapLast(() => { VF('dragon', { x0: H.x + H.face * hs * 0.6, y0: H.y, x1: H.x + H.face * hs * 0.6, y1: H.y - hs * 3, w: hs * 0.5, life: 30 }); for (const e of G.E) if (alive(e) && inFront(e, hs * 1.3, hs * 0.6)) SKB.hitE(e, a, B.m * 0.8, { last: true, big: true }); });
    if (B.dragon) { const x0 = H.x, y0 = chestY(); a.sched.push({ t: (a.mv2 ? a.mv2.f1 : 12) + 1, f: () => VF('dragon', { x0, y0, x1: H.x, y1: chestY(), w: hs, life: 30 }) }); }
    if (B.markLater) a.sched.push({ t: a.T - 1, f: () => { for (const e of a.hs || []) if (alive(e)) G.ZONES.push({ k: 'ebomb', e, x: e.x, y: e.y, t: 0, life: 180, m: B.m, a }); } });
    if (B.qiEnd) a.sched.push({ t: a.T - 1, f: () => { const d = G.RPG.d(); d.qi = Math.min(100, d.qi + B.qiEnd); G.UI.toast('氣 +' + B.qiEnd); } });
    if (B.shards) wrap2(a, () => { for (const e of a.hs || []) for (let k = 0; k < 6; k++) G.FX.push({ k: 'spark', x: e.x, y: e.y - hs * 0.5, vx: H.face * (0.5 + Math.random() * 2.5), vy: -1 - Math.random() * 2.5, t: 0, life: 20 }); });
    if (B.crack) a.sched.push({ t: (a.mv2 ? a.mv2.f1 : lastT) + 1, f: () => VF('crack', { x: H.x, y: H.y, r: hs * (B.r || 1), life: 34 }) });
    if (B.armorAct) BF.add('armor', 1, a.T);
    if (B.deny) for (let t = 4; t < (B.dur || 120); t += 6) a.sched.push({ t, f: () => { const bp = W.bladePt(); if (bp && t % 24 === 4) VF('glint', { x: bp[0], y: bp[1], life: 14 });   // 架勢拒進：前方 1.5H 內的敵人被刺停
      for (const e of G.E) if (alive(e) && inFront(e, hs * 1.5, hs * 0.5) && !(e.dnT > H.t)) { e.dnT = H.t + 30; e.kb = H.face * 6; e.stun = Math.max(e.stun || 0, 24); if (B.denyHit) SKB.hitE(e, a, B.denyHit, { last: true }); } } }); };
  const wrap2 = (a, g) => { for (const x of a.sched) { const f = x.f; x.f = () => { f(); g(); }; } };
  const ct2 = SKB.counter; SKB.counter = function (e) { const a = H.act, B = a && a.B, ok = ct2.call(SKB, e); if (ok && B && B.bleedC) { e.bleed = 360; for (const o of a.hs || []) o.bleed = 360; } return ok; };
  Object.assign(SKB.BEH.yari, G.DATA['55_wpn_v2'].T_7);
  Object.assign(SKB.BEH.ono, G.DATA['55_wpn_v2'].T_8);
  Object.assign(G.FXV, {
    crack(f, a, c) { c.save(); c.strokeStyle = 'rgba(60,40,25,' + a * 0.8 + ')'; c.lineWidth = 2; for (let i = 0; i < 7; i++) { const an = i * 0.9 + f.x * 0.01; c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x + Math.cos(an) * f.r * 0.9, f.y + Math.sin(an) * f.r * 0.35); c.stroke(); }
      c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,190,110,' + a * 0.6 + ')'; c.lineWidth = 3; c.beginPath(); c.ellipse(f.x, f.y, f.r * (1.2 - a * 0.2), f.r * 0.4, 0, 0, 6.283); c.stroke(); c.restore(); },
    drip(f, a, c) { f.vy += 0.25; f.y = Math.min(f.g, f.y + f.vy); c.fillStyle = 'rgba(200,20,30,' + Math.min(1, a * 1.6) + ')'; c.beginPath(); c.ellipse(f.x, f.y, 1.8, f.y >= f.g ? 1.2 : 3, 0, 0, 6.283); c.fill(); },
    spike(f, a, c) { const k = Math.min(1, f.t / 4), top = f.y - f.h * 0.75 * k; c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createLinearGradient(f.x, f.y, f.x, top); g.addColorStop(0, 'rgba(160,210,255,0)'); g.addColorStop(1, 'rgba(235,248,255,' + a + ')');
      c.fillStyle = g; c.beginPath(); c.moveTo(f.x - f.h * 0.05, f.y); c.lineTo(f.x, top); c.lineTo(f.x + f.h * 0.05, f.y); c.fill(); c.restore(); },
    dragon(f, a, c) { c.save(); c.globalCompositeOperation = 'lighter'; const L = Math.hypot(f.x1 - f.x0, f.y1 - f.y0) || 1, nx = -(f.y1 - f.y0) / L, ny = (f.x1 - f.x0) / L;
      for (let k = 0; k < 3; k++) { c.strokeStyle = k === 0 ? 'rgba(120,200,255,' + a * 0.35 + ')' : k === 1 ? 'rgba(255,215,120,' + a * 0.6 + ')' : 'rgba(255,255,240,' + a + ')'; c.lineWidth = f.w * (k === 0 ? 1 : k === 1 ? 0.45 : 0.15); c.lineCap = 'round'; c.beginPath();
        for (let i = 0; i <= 24; i++) { const u = i / 24, w = Math.sin(u * 9 + f.t * 0.5) * f.w * 0.25 * (1 - u * 0.5); const x = f.x0 + (f.x1 - f.x0) * u + nx * w, y = f.y0 + (f.y1 - f.y0) * u + ny * w; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
      c.fillStyle = 'rgba(255,240,190,' + a + ')'; c.beginPath(); c.arc(f.x1, f.y1, f.w * 0.35, 0, 6.283); c.fill(); c.restore(); },
    glint(f, a, c) { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(220,240,255,' + a + ')'; c.lineWidth = 1.5; const r = 8 * a + 3; c.beginPath(); c.moveTo(f.x - r, f.y); c.lineTo(f.x + r, f.y); c.moveTo(f.x, f.y - r); c.lineTo(f.x, f.y + r); c.stroke(); c.restore(); } });
  const fp0 = G.FXV.proj; G.FXV.proj = function (p, c) { if (p.pk !== 'axe') return fp0(p, c); const h = HH() * SC.depth(p.y), y = p.y - p.h; c.save(); c.translate(p.x, y); c.rotate((G.t || 0) * 0.5 * (p.face || 1));
    c.strokeStyle = '#5a3d24'; c.lineWidth = Math.max(2, h * 0.04); c.beginPath(); c.moveTo(-h * 0.17, 0); c.lineTo(h * 0.17, 0); c.stroke();
    c.fillStyle = '#c9ced4'; c.strokeStyle = '#3a3f46'; c.lineWidth = 1; c.beginPath(); c.moveTo(h * 0.08, -h * 0.02); c.quadraticCurveTo(h * 0.26, -h * 0.16, h * 0.2, h * 0.02); c.quadraticCurveTo(h * 0.26, h * 0.16, h * 0.08, h * 0.02); c.fill(); c.stroke();
    c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, h * 0.24, 0, 6.283); c.stroke(); c.restore(); };

  /* ======== 9. 錫杖（法術）／金棒（重擊） ======== */
  Object.assign(ACTK, G.DATA['55_wpn_v2'].T_9);
  Object.assign(BLADE, G.DATA['55_wpn_v2'].T_10);
  Object.assign(KEEP_MV, { staff: [['staff_point', '點杖探邪', 'attack', 1, 24], ['ring_step', '震環開步', 'attack', 3, 40], ['unseal_point', '解印破封', 'attack', 6, 40], ['staff_mudra', '架符候勢', 'guard', 9, 30]],
    kanabo: [['descending_press', '墜棒壓勢', 'attack', 1, 36], ['barrier_sweep', '橫關重掃', 'attack', 3, 48], ['armor_bell', '破甲沉鐘', 'attack', 6, 40], ['club_brace', '架棒待震', 'guard', 9, 30]] });
  Object.assign(MAPMV, G.DATA['55_wpn_v2'].T_11);
  for (const id of ['staff', 'kanabo']) { const w = W.BY[id]; w.mv = KEEP_MV[id].map(([i, n, k, u, cd]) => ({ id: i, n, k, u, cd })); w.MV = {}; for (const m of w.mv) w.MV[m.id] = m; }
  W.BY.staff.combo = ['cast_tama', 'cast_tama', 'cast_fuda', 'cast_gogyo'];   // 錫杖普攻改用施法動作
  /* 借用夥伴特效圖（葛葉：符陣／封印、汐音：回復、白丸：震地）：第一次用到時背景載入 */
  const BORROW = { staff: ['p_kuzuha_fx', 'p_shion_fx'], kanabo: ['p_shiro_fx'] }, A = G.ANIM, bl = {};
  const pre = () => { for (const k of BORROW[W.curId()] || []) if (!bl[k]) { bl[k] = 1; Promise.resolve(A.load(k)).catch(() => { bl[k] = 0; }); } };
  const bfx = (pack, name, x, y, face, sc) => { pre(); const u = A.get(pack), r = u && u.fx && u.fx[name]; if (!r) return null; const f = { k: 'spr', u: u.key || pack, r, x, y, face, s: sc, t: 0, life: Math.max(6, Math.round(A.dur(r) / TK)) }; G.FX.push(f); return f; };
  W.bfx = bfx;
  /* 施法普攻：給施法動作補上合約（出手時間、可接下一段的時間） */
  const pa1 = W.patchAct; W.patchAct = function (name, r) { pa1(name, r); if (W.curId() !== 'staff' || !/^cast_/.test(name)) return;
    const T = Math.max(22, Math.round(A.dur(r) / TK)); r.c = { n: name, k: 'attack', dur: T, ev: [{ at: Math.round(T * 0.45), damage: 16, shape: 'projectile', reach: 50, width: 6, arc: 0, active: 2 }], cx: [Math.round(T * 0.62), Math.round(T * 0.62), Math.round(T * 0.62)] }; };
  const near = (R, n) => G.E.filter(e => alive(e) && Math.hypot(e.x - H.x, (e.y - H.y) * 1.5) < R).sort((p, q) => Math.hypot(p.x - H.x, p.y - H.y) - Math.hypot(q.x - H.x, q.y - H.y)).slice(0, n || 99);
  const head = () => W.bladePt() || [H.x + H.face * HH() * 0.5 * s0(), H.y - HH() * 0.9 * s0()];
  const sh0 = W.shoot; W.shoot = function (ev, a, mult, big) { if (W.curId() !== 'staff') return sh0(ev, a, mult, big); pre();
    const i = H.combo, s = s0(), hs = HH() * s, hp = head(); VF('halo', { x: hp[0], y: hp[1], r: hs * 0.22, life: 12 });
    if (i === 3) { const e = near(hs * 6, 1)[0], x = e ? e.x : H.x + H.face * hs * 2.5, y = e ? e.y : H.y;   // 普攻 4：光柱自地面升起（最近敵人 ≤6H）
      G.spawnFx('skill_light_pillar_a', 0, x, y - hs * 0.5, 1, s * 2); for (const o of G.E) if (alive(o) && Math.hypot(o.x - x, (o.y - y) * 1.8) < hs * 0.8 + 16) { G.damageOni(o, mult * 1.4, true); hitFx(o); } SC.shake = 4; return true; }
    const N = i === 1 ? 2 : 1; for (let k = 0; k < N; k++) { const an = N > 1 ? (k ? 0.13 : -0.13) : 0, sp = 8;
      const p = { x: hp[0], y: H.y, h: Math.max(4, H.y - hp[1]), vx: H.face * Math.cos(an) * sp, vy: Math.sin(an) * sp * 0.5, left: hs * (i === 2 ? 9 : 8), mult: mult * (i === 2 ? 1.5 : N > 1 ? 0.7 : 1), big: i === 2, pierce: i === 2 ? 2 : 1, hits: [], face: H.face, pk: i === 2 ? 'borb' : 'lorb' };
      G.PROJ.push(p); }
    return true; };
  const hitFx = e => G.spawnFx('feedback_hit_a', 0, e.x, e.y - HH() * 0.5 * SC.depth(e.y), H.face, SC.depth(e.y) * 1.4);
  Object.assign(PK, { staff: { skill_light_beam_a: 'borb', needle: 'needle' }, kanabo: { projectile_stone_a: 'rock' } });
  /* 自訂型別：神雷（最近 3 敵落雷＋連鎖）、日輪（每 0.5 秒照射全部）、封印（後撤＋地面符印） */
  const cu1 = custom; custom = function (a, s, lv, b) { if (!['thunder', 'sun', 'seal'].includes(b.t)) return cu1(a, s, lv, b); pre();
    const B = a.B = Object.assign({}, b, lv >= 3 ? b.m3 : {}, lv >= 5 ? b.m5 : {}); a.beh = b.t; a.ev = []; a.noMv = true; a.sched = []; const c = a.c, hs = HH() * s0();
    const t0 = Math.max(4, c && c.ev && c.ev.length ? c.ev[0].at : Math.round(a.T * 0.4));
    if (b.t === 'thunder') { a.sched.push({ t: Math.max(2, t0 - 8), f: () => { const p = head(); VF('halo', { x: p[0], y: p[1], r: hs * 0.3, life: 14, col: '200,220,255' }); for (let k = 0; k < 6; k++) G.FX.push({ k: 'spark', x: p[0], y: p[1], vx: (Math.random() - .5) * 4, vy: -Math.random() * 3, t: 0, life: 12 }); } });
      a.sched.push({ t: t0, f: () => { const L = near(hs * 7, B.n); if (!L.length) G.UI.toast('附近沒有目標');
        for (const e of L) { if (B.sealFx) bfx('p_kuzuha_fx', 'seal_hit', e.x, e.y - hs * 0.5, H.face, SC.depth(e.y) * 2); else G.spawnFx('skill_lightning_strike_a', 0, e.x, e.y - hs * 0.6, 1, SC.depth(e.y) * 2.2); for (const o of G.E) if (alive(o) && Math.hypot(o.x - e.x, (o.y - e.y) * 1.8) < hs * 0.6 + 16) SKB.hitE(o, a, B.m, { last: true, big: true });
          if (B.chain) { let from = e; for (let k = 0; k < 2; k++) { const nx = G.E.filter(o => alive(o) && o !== from && o !== e && Math.hypot(o.x - from.x, o.y - from.y) < hs * 3).sort((p, q) => Math.hypot(p.x - from.x, p.y - from.y) - Math.hypot(q.x - from.x, q.y - from.y))[0]; if (!nx) break;
              VF('bolt', { x0: from.x, y0: from.y - hs * 0.6, x1: nx.x, y1: nx.y - hs * 0.6, life: 12 }); SKB.hitE(nx, a, B.m * 0.6, {}); from = nx; } } }
        SC.shake = 6; } }); a.T = Math.max(a.T, t0 + 8); }
    else if (b.t === 'sun') { a.invAll = true; const T2 = B.dur; a.T = Math.max(a.T, t0 + 20); const z = { k: 'sunz', x: H.x, y: H.y, t: 0, life: T2, a, m: B.m, heal: B.healEnd }; G.ZONES.push(z); VF('sun', { life: T2 }); bfx('p_kuzuha_fx', 'sixfold', H.x, H.y - hs * 0.4, H.face, s0() * 2); }
    else { const x0 = H.x, y0 = H.y; a.mv2 = { d: -hs * 1.5, f0: t0, f1: t0 + 12 }; a.invAll = true;
      a.sched.push({ t: t0, f: () => { G.ZONES.push({ k: 'sealz', x: x0, y: y0, r: hs * 0.9, t: 0, life: B.net ? 120 : 180, slow: 40, root: B.root, burst: B.burst, net: B.net, a, m: 1.5 }); if (!B.net) bfx('p_kuzuha_fx', 'bind_ring', x0, y0 - 6, H.face, s0() * 1.8); } }); }
    return true; };
  const sk2 = SKB.start; SKB.start = function (a, s, lv) { const b = SKB.get(W.curId(), s.id); pre(); if (b && ['thunder', 'sun', 'seal'].includes(b.t)) return custom(a, s, lv, b); return sk2.call(SKB, a, s, lv); };
  const zs2 = SKB.step; SKB.step = function () { zs2.call(SKB); const hs = HH() * s0();
    for (const z of G.ZONES) {
      if (z.k === 'sunz') { if (z.t % 30 === 15) { for (const e of G.E) if (alive(e) && Math.abs(e.x - H.x) < hs * 8) { G.spawnFx('skill_light_pillar_b', 0, e.x, e.y - hs * 0.5, 1, SC.depth(e.y) * 1.8); SKB.hitE(e, z.a, z.m, { big: true }); } SC.shake = 3; }
        if (z.t === z.life - 1 && z.heal) { H.hp = H.hpMax; for (const P of (G.PARTY && G.PARTY.list) || []) if (P.hpMax) P.hp = P.hpMax; G.UI.toast('日輪：全隊回滿'); } }
      else if (z.k === 'sealz') { if (z.t % 6 === 0) VF(z.net ? 'chainring' : 'sigil', { x: z.x, y: z.y + (z.net ? HH() * s0() * 0.35 : 0), r: z.r, life: 8, col: '255,214,120' });
        for (const e of G.E) if (alive(e) && Math.hypot(e.x - z.x, (e.y - z.y) * 1.8) < z.r + 16) { e.db = e.db || {}; e.db.slow = Math.max(e.db.slow || 0, z.slow); e.db.slowT = Math.max(e.db.slowT || 0, 10); if (z.root && !e.sealed) { e.sealed = 1; e.stun = Math.max(e.stun || 0, z.root); } }
        if (z.t === z.life - 1 && z.burst) { G.spawnFx('skill_light_pillar_a', 0, z.x, z.y - 20, 1, SC.depth(z.y) * 2.2); for (const e of G.E) if (alive(e) && Math.hypot(e.x - z.x, (e.y - z.y) * 1.8) < z.r * 1.3) SKB.hitE(e, z.a, z.m, { big: true, last: true }); SC.shake = 6; } }
      else if (z.k === 'zone' && z.ward && z.t % 6 === 0) VF('sigil', { x: z.x, y: z.y, r: z.r, life: 8, col: '170,215,255' }); } };
  /* 錫杖／金棒追加 */
  const ex2 = extras; extras = function (a, s, lv, b) { ex2(a, s, lv, b); const B = a.B; if (!B) return; const hs = HH() * s0();
    if (B.ward) a.sched.push({ t: 2, f: () => { const z = G.ZONES.find(z => z.a === a && z.k === 'zone'); if (z) { z.ward = 1; z.r = hs * B.r; } bfx('p_kuzuha_fx', 'guard_ward', H.x, H.y - hs * 0.3, H.face, s0() * 2); } });
    if (B.lightWall) a.sched.push({ t: 2, f: () => VF('wallv', { x: H.x + H.face * hs * 0.6, y: H.y, h: hs * 1.3, life: (B.dur || 120) - 4, face: H.face }) });
    if (B.link) a.sched.push({ t: 3, f: () => { for (const P of (G.PARTY && G.PARTY.list) || []) VF('linkv', { p: P, life: 90 }); bfx('p_kuzuha_fx', 'cleanse', H.x, H.y - hs * 0.5, H.face, s0() * 1.8); } });
    if (B.party) a.sched.push({ t: Math.max(2, Math.round(a.T * 0.4)), f: () => { const v = (B.v || 10) / 100; for (const P of (G.PARTY && G.PARTY.list) || []) if (P.hpMax && P.hp > 0) { P.hp = Math.min(P.hpMax, P.hp + P.hpMax * v); bfx('p_shion_fx', 'heal_echo', P.x, P.y - hs * 0.4, 1, SC.depth(P.y) * 1.6); }
      bfx('p_shion_fx', 'heal_main', H.x, H.y - hs * 0.4, H.face, s0() * 2); if (B.drAfter) BF.add('dr', 15, 300); } });
    if (B.bell) wrap2(a, () => VF('bell', { x: H.x, y: H.y, r: hs * (B.r || 1.2), life: 26 }));
    if (B.quakeFx) wrap2(a, () => { bfx('p_shiro_fx', 'heavy_quake', H.x + H.face * hs * (B.qx || 0.5), H.y - 4, H.face, s0() * 2); VF('crack', { x: H.x + H.face * hs * (B.qx || 0.5), y: H.y, r: hs * (B.qr || B.r || 1), life: 30 }); });
    if (B.suck) a.sched.unshift({ t: 1, f: () => VF('suck', { x: H.x, y: H.y, r: hs * (B.r || 2.5), life: 22 }) });
    if (B.mudra) a.sched.push({ t: 2, f: () => VF('wallv', { x: H.x + H.face * hs * 0.45, y: H.y, h: hs * 1.0, life: (B.dur || 36), face: H.face, col: '255,236,170' }) });
    if (B.needle) a.sched.push({ t: 1, f: () => {} });
    if (B.kishin) a.sched.push({ t: 2, f: () => { const t = B.buff.t; BF.add('kishin', 1, t); W._kishin = { t0: G.t, t }; VF('aura', { x: H.x, y: H.y, life: t, col: '255,200,80' }); if (B.buff.armor) BF.add('armor', 1, t); if (B.buff.ls) BF.add('ls', B.buff.ls, t); G.UI.toast('鬼神降：普攻變成砸地'); } }); };
  /* 架符候勢：擋下時對攻擊者落雷（極意 3 道）；架棒待震：環身反擊（極意暈眩） */
  const ct3 = SKB.counter; SKB.counter = function (e) { const a = H.act, B = a && a.B, ok = ct3.call(SKB, e); if (!ok || !B) return ok; const hs = HH() * s0();
    if (B.boltC) { const L = [e].concat(near(hs * 5, 3).filter(o => o !== e)).slice(0, B.boltC); for (const o of L) { G.spawnFx('skill_lightning_strike_a', 0, o.x, o.y - hs * 0.6, 1, SC.depth(o.y) * 2); SKB.hitE(o, a, B.m, { last: true, big: true }); } }
    if (B.ringC) { VF('bell', { x: H.x, y: H.y, r: hs * B.ringC, life: 22 }); for (const o of G.E) if (alive(o) && Math.hypot(o.x - H.x, (o.y - H.y) * 1.8) < hs * B.ringC + 16) { SKB.hitE(o, a, B.m, { last: true, big: true }); if (B.stunC) o.stun = Math.max(o.stun || 0, B.stunC); } }
    return ok; };
  /* 金棒：重擊感（命中頓幀加長、畫面震動、腳下衝擊環與土塊）；鬼神降期間普攻改砸地、體型 1→1.15 漸變 */
  let shockT = -9;
  const dmg1 = G.damageOni; G.damageOni = function (e, m, big, ...r) { const out = dmg1.call(this, e, m, big, ...r);
    if (W.curId() === 'kanabo' && H.act && e && !G._bleedTick) { if (H.act.name === 'combo_finisher_2' && Math.random() < 0.2) e.stun = Math.max(e.stun || 0, 40); G.hitstop = Math.max(G.hitstop, big ? 9 : 6); SC.shake = Math.max(SC.shake || 0, big ? 9 : 5);
      if (G.t !== shockT) { shockT = G.t; const s = SC.depth(e.y); VF('shock', { x: e.x, y: e.y, r: HH() * s * 0.6, life: 14 }); for (let k = 0; k < 5; k++) G.FX.push({ k: 'spark', x: e.x, y: e.y - 6, vx: (Math.random() - .5) * 5, vy: -1 - Math.random() * 3, t: 0, life: 18, col: 'dirt' }); } }
    return out; };
  const of0 = W.onFire; W.onFire = function (ev, a, bp) { of0(ev, a, bp); if (W.curId() !== 'kanabo') return; const P = (EVP.kanabo || {})[a.name] || {}, hs = HH() * s0();
    if (P.dust || BF.get('kishin') > 0) { const x = H.x + H.face * hs * 0.8; G.FX.push({ k: 'dust', x, y: H.y, t: 0, life: 18 }); VF('crack', { x, y: H.y, r: hs, life: 26 }); bfx('p_shiro_fx', 'heavy_quake', x, H.y - 4, H.face, s0() * 1.8); }
    if (BF.get('kishin') > 0) { const x = H.x + H.face * hs * 0.8; for (const e of G.E) if (alive(e) && Math.hypot(e.x - x, (e.y - H.y) * 1.8) < hs * 1.2 + 16) G.damageOni(e, 1.2 * (a.mult || 1), true); } };
  const ak0 = W.actK; W.actK = name => { let k = ak0(name); const kk = W._kishin; if (kk && W.curId() === 'kanabo' && BF.get('kishin') > 0) { const t = G.t - kk.t0, up = Math.min(1, t / 18), dn = Math.min(1, (kk.t - t) / 18); k *= 1 + 0.15 * Math.max(0, Math.min(up, dn)); } return k; };
  Object.assign(EVP, { kanabo: { normal_1: { d: 1.25, arc: 90 }, combo_finisher_1: { d: 1.3, arc: 90 }, combo_finisher_2: { shape: 'circle', d: 1.0, cx: 0.8, dust: 1, stun20: 1 } } });
  Object.assign(SKB.BEH.staff, G.DATA['55_wpn_v2'].T_12);
  Object.assign(SKB.BEH.kanabo, G.DATA['55_wpn_v2'].T_13);
  Object.assign(G.FXV, {
    halo(f, a, c) { c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r); g.addColorStop(0, 'rgba(' + (f.col || '255,245,200') + ',' + a + ')'); g.addColorStop(1, 'rgba(255,230,150,0)'); c.fillStyle = g; c.beginPath(); c.arc(f.x, f.y, f.r, 0, 6.283); c.fill(); c.restore(); },
    bolt(f, a, c) { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(200,225,255,' + a + ')'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(f.x0, f.y0); for (let i = 1; i < 6; i++) { const u = i / 6; c.lineTo(f.x0 + (f.x1 - f.x0) * u + (Math.random() - .5) * 14, f.y0 + (f.y1 - f.y0) * u + (Math.random() - .5) * 14); } c.lineTo(f.x1, f.y1); c.stroke(); c.restore(); },
    sun(f, a, c) { const hs = HH() * s0(), x = H.x, y = H.y - hs * 2.4, r = hs * 0.55; c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y, 0, x, y, r * 2.2); g.addColorStop(0, 'rgba(255,250,215,' + Math.min(1, a * 3) + ')'); g.addColorStop(0.35, 'rgba(255,215,120,' + Math.min(1, a * 3) * 0.7 + ')'); g.addColorStop(1, 'rgba(255,180,60,0)');
      c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2.2, 0, 6.283); c.fill(); c.strokeStyle = 'rgba(255,235,170,' + Math.min(1, a * 3) * 0.8 + ')'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r * (1.1 + 0.08 * Math.sin(f.t * 0.2)), 0, 6.283); c.stroke(); c.restore(); },
    sigil(f, a, c) { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(' + f.col + ',.55)'; c.lineWidth = 2; const ry = f.r * 0.42, rot = (G.t || 0) * 0.02;
      c.beginPath(); c.ellipse(f.x, f.y, f.r, ry, 0, 0, 6.283); c.stroke(); c.beginPath(); c.ellipse(f.x, f.y, f.r * 0.72, ry * 0.72, 0, 0, 6.283); c.stroke();
      c.beginPath(); for (let i = 0; i <= 5; i++) { const an = rot + i * 6.283 * 2 / 5; const x = f.x + Math.cos(an) * f.r * 0.72, y = f.y + Math.sin(an) * ry * 0.72; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); c.restore(); },
    wallv(f, a, c) { if (!H.act) return; c.save(); c.globalCompositeOperation = 'lighter'; const x = H.x + H.face * Math.abs(f.x - H.x), g = c.createLinearGradient(x - 6, 0, x + 6, 0), col = f.col || '200,230,255'; g.addColorStop(0, 'rgba(' + col + ',0)'); g.addColorStop(0.5, 'rgba(' + col + ',.45)'); g.addColorStop(1, 'rgba(' + col + ',0)');
      c.fillStyle = g; c.fillRect(x - 8, H.y - f.h, 16, f.h); c.strokeStyle = 'rgba(' + col + ',.7)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, H.y - f.h); c.lineTo(x, H.y); c.stroke(); c.restore(); },
    linkv(f, a, c) { const P = f.p; if (!P) return; const hs = HH() * s0(); c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,230,150,' + a * 0.7 + ')'; c.lineWidth = 2; c.setLineDash([6, 5]); c.lineDashOffset = -f.t;
      c.beginPath(); c.moveTo(H.x, H.y - hs * 0.55); c.lineTo(P.x, P.y - hs * 0.5); c.stroke(); c.restore(); },
    bell(f, a, c) { c.save(); c.globalCompositeOperation = 'lighter'; for (let k = 0; k < 3; k++) { const u = Math.min(1, f.t / f.life + k * 0.18), r = f.r * u; c.strokeStyle = 'rgba(255,225,160,' + (1 - u) * 0.8 + ')'; c.lineWidth = 3; c.beginPath(); c.ellipse(f.x, f.y - 4, r, r * 0.42, 0, 0, 6.283); c.stroke(); } c.restore(); },
    suck(f, a, c) { c.save(); c.strokeStyle = 'rgba(160,120,200,' + a * 0.6 + ')'; c.lineWidth = 2; for (let i = 0; i < 8; i++) { const an = i * 0.785 + f.t * 0.15, r = f.r * (1 - f.t / f.life); c.beginPath(); c.arc(f.x, f.y - 10, Math.max(4, r), an, an + 0.5); c.stroke(); } c.restore(); },
    shock(f, a, c) { c.save(); const u = 1 - a; c.strokeStyle = 'rgba(255,240,210,' + a + ')'; c.lineWidth = 3 * a + 1; c.beginPath(); c.ellipse(f.x, f.y - 3, f.r * (0.4 + u), f.r * (0.4 + u) * 0.38, 0, 0, 6.283); c.stroke(); c.restore(); } });
  const fp1 = G.FXV.proj; G.FXV.proj = function (p, c) { if (!['lorb', 'borb', 'needle', 'rock'].includes(p.pk)) return fp1(p, c); const h = HH() * SC.depth(p.y), y = p.y - p.h - (p.arc || 0), dir = Math.sign(p.vx) || p.face; c.save();
    if (p.pk === 'rock') { c.translate(p.x, y); c.rotate((G.t || 0) * 0.3); c.fillStyle = '#6d6258'; c.strokeStyle = '#3b332c'; c.lineWidth = 1.2; const r = h * 0.11; c.beginPath(); for (let i = 0; i < 7; i++) { const an = i * 0.9, rr = r * (0.75 + 0.25 * ((i * 37) % 5) / 4); i ? c.lineTo(Math.cos(an) * rr, Math.sin(an) * rr) : c.moveTo(rr, 0); } c.closePath(); c.fill(); c.stroke(); c.restore(); return; }
    c.globalCompositeOperation = 'lighter';
    if (p.pk === 'needle') { const L = h * 0.6, g = c.createLinearGradient(p.x - dir * L, y, p.x, y); g.addColorStop(0, 'rgba(200,235,255,0)'); g.addColorStop(1, 'rgba(240,250,255,1)'); c.strokeStyle = g; c.lineWidth = 2; c.beginPath(); c.moveTo(p.x - dir * L, y); c.lineTo(p.x, y); c.stroke(); c.restore(); return; }
    const r = h * (p.pk === 'borb' ? 0.15 : 0.09), L = h * 0.5, tg = c.createLinearGradient(p.x - dir * L, y, p.x, y); tg.addColorStop(0, 'rgba(255,230,150,0)'); tg.addColorStop(1, 'rgba(255,240,190,.6)');
    c.strokeStyle = tg; c.lineWidth = r * 1.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x - dir * L, y); c.lineTo(p.x, y); c.stroke();
    const g = c.createRadialGradient(p.x, y, 0, p.x, y, r * 1.8); g.addColorStop(0, 'rgba(255,255,240,1)'); g.addColorStop(0.45, 'rgba(255,225,130,.85)'); g.addColorStop(1, 'rgba(255,190,80,0)'); c.fillStyle = g; c.beginPath(); c.arc(p.x, y, r * 1.8, 0, 6.283); c.fill(); c.restore(); };

  /* ======== 10. 野太刀／薙刀／鎖鎌 ======== */
  Object.assign(ACTK, G.DATA['55_wpn_v2'].T_14);
  Object.assign(BLADE, G.DATA['55_wpn_v2'].T_15);
  Object.assign(KEEP_MV, G.DATA['55_wpn_v2'].T_16);
  Object.assign(MAPMV, G.DATA['55_wpn_v2'].T_17);
  for (const id of ['nodachi', 'naginata', 'kusarigama']) { const w = W.BY[id]; w.mv = KEEP_MV[id].map(([i, n, k, u, cd]) => ({ id: i, n, k, u, cd })); w.MV = {}; for (const m of w.mv) w.MV[m.id] = m; }
  Object.assign(EVP, G.DATA['55_wpn_v2'].T_18);
  const BF3 = /^fx_tier_(nodachi|naginata|kusarigama)_/; const sp2 = G.spawnFx;
  G.spawnFx = function (name, tier, x, y, face, s) { if (name === 'swordarr') return VF('swordarr', { x, y: y + 14, r: HH() * 2 * s0(), life: 42 }) && null;
    const bp = H.act && BF3.test(name || '') && Math.abs(x - H.x) < HH() * 2 * s0() ? W.bladePt() : null; const f = sp2(name, tier, bp ? bp[0] : x, bp ? bp[1] : y, face, s); if (f && bp) { f.act = H.act; f.fol = 1; } return f; };
  const hand = () => [H.x + H.face * HH() * 0.3 * s0(), H.y - HH() * 0.55 * s0()];
  /* 鎖鏈拖回：敵人沿鎖鏈被拉到身前（逐格移動，不瞬移） */
  const drag = (e, d) => { const tx = H.x + H.face * HH() * (d || 0.6) * s0(); e.drag = { tx, ty: H.y + (e.y - H.y) * 0.4, t: 10 }; VF('chain', { e, life: 14 }); };
  const of1 = W.onFire; W.onFire = function (ev, a, bp) { of1(ev, a, bp); const P = (EVP[W.curId()] || {})[a.name]; if (!P) return; const hs = HH() * s0();
    if (P.ring) VF('ring', { x: H.x, y: H.y, r: hs * P.d, life: 16 });
    if (P.chain) { const L = G.E.filter(e => alive(e) && inFront(e, hs * P.d, hs * 0.3)).sort((p, q) => Math.abs(p.x - H.x) - Math.abs(q.x - H.x)), e = L[0];
      VF('chain', { x1: e ? e.x : H.x + H.face * hs * P.d, y1: e ? e.y - hs * 0.5 : H.y - hs * 0.5, life: 12 });
      for (const o of L) { if (P.slow) { o.db = o.db || {}; o.db.slow = Math.max(o.db.slow || 0, P.slow); o.db.slowT = 120; } } if (P.drag && e) drag(e, 0.6); } };
  /* 共用：環身衝擊波、招式後增益、鎖鏈視覺、大型劍陣、颶風視覺 */
  const shockAt = (a, x, y, R, m) => { VF('bell', { x, y, r: R, life: 24 }); SC.shake = 7; for (const e of G.E) if (alive(e) && Math.hypot(e.x - x, (e.y - y) * 1.8) < R + 16) SKB.hitE(e, a, m, { big: true, last: true }); };
  const cu2 = custom; custom = function (a, s, lv, b) { if (b.t !== 'tenchi') return cu2(a, s, lv, b);
    const B = a.B = Object.assign({}, b, lv >= 3 ? b.m3 : {}, lv >= 5 ? b.m5 : {}); a.beh = b.t; a.ev = []; a.noMv = true; a.sched = []; const c = a.c, hs = HH() * s0();
    const t0 = Math.max(6, c && c.ev && c.ev.length ? c.ev[0].at : Math.round(a.T * 0.45)); a.invAll = true;
    a.sched.push({ t: Math.max(2, t0 - 10), f: () => VF('giant', { x: H.x + H.face * hs * 3, y: H.y, h: hs * 3.2, life: 14 }) });
    a.sched.push({ t: t0, f: () => { const x = H.x + H.face * hs * 3, R = hs * 2 * (B.rk || 1); G.spawnFx(b.fx, 0, x, H.y - hs * 0.5, H.face, s0() * 2.6); VF('crack', { x, y: H.y, r: R, life: 40 }); SC.shake = 12; G.hitstop = 8;
      for (const e of G.E) if (alive(e) && Math.hypot(e.x - x, (e.y - H.y) * 1.8) < R + 16) SKB.hitE(e, a, B.m, { big: true, last: true });
      G.ZONES.push({ k: 'field', x, y: H.y, r: R, t: 0, life: B.ft, m: 0.3, a, fx: 'swordarr' }); if (B.critBuf) BF.add('crit', 20, B.ft); } });
    a.T = Math.max(a.T, t0 + 10); return true; };
  const sk3 = SKB.start; SKB.start = function (a, s, lv) { const b = SKB.get(W.curId(), s.id); if (b && b.t === 'tenchi') return custom(a, s, lv, b); return sk3.call(SKB, a, s, lv); };
  const ex3 = extras; extras = function (a, s, lv, b) { ex3(a, s, lv, b); const B = a.B; if (!B) return; const hs = HH() * s0(), lastT = a.sched.length ? a.sched[a.sched.length - 1].t : 0;
    if (B.shock) a.sched.push({ t: Math.max(lastT, a.mv2 ? a.mv2.f1 : 0) + 2, f: () => shockAt(a, H.x, H.y, hs * B.shock, B.m * 0.8) });
    if (B.afterBuf) a.sched.push({ t: a.T - 1, f: () => { for (const k in B.afterBuf) if (k !== 't') BF.add(k, B.afterBuf[k], B.afterBuf.t); G.UI.toast(s.n + '：效果發動'); } });
    if (B.lineFx) wrap2(a, () => VF('slashline', { x0: H.x, y0: chestY(), x1: H.x + H.face * hs * B.lineFx, y1: chestY(), w: 3, life: 12, col: '255,255,255' }));
    if (B.bolt) { const x0 = H.x; a.sched.push({ t: (a.mv2 ? a.mv2.f1 : 12) + 1, f: () => { VF('bolt', { x0, y0: chestY(), x1: H.x, y1: chestY(), life: 14 }); VF('bolt', { x0, y0: chestY() + 6, x1: H.x, y1: chestY() - 4, life: 10 }); } }); }
    if (B.halfMoon) wrap2(a, () => VF('moon', { x: H.x, y: chestY(), r: hs * (B.r || 1.5) * 1.1, face: H.face, life: 16 }));
    if (B.chainFx) wrap2(a, () => { const e = [...(a.hs || [])].filter(alive).sort((p, q) => Math.abs(p.x - H.x) - Math.abs(q.x - H.x))[0]; VF('chain', { x1: e ? e.x : H.x + H.face * hs * (B.chainFx || 3), y1: e ? e.y - hs * 0.5 : chestY(), life: 12 }); });
    if (B.chainRing) wrap2(a, () => VF('chainring', { x: H.x, y: H.y, r: hs * (B.r || 1.5), life: 14 }));
    if (B.dragPull) wrap2(a, () => { for (const e of a.hs || []) if (alive(e) && !e.drag && Math.abs(e.x - H.x) > hs * 0.8) drag(e, 0.6); });
    if (B.xChain) wrap2(a, () => { const L = hs * (B.r || 2) * 1.4; VF('chain', { x0: H.x, y0: H.y - hs * 0.9, x1: H.x + H.face * L, y1: H.y, life: 16 }); VF('chain', { x0: H.x, y0: H.y, x1: H.x + H.face * L, y1: H.y - hs * 0.9, life: 16 }); });
    if (B.nextCritAfter) a.sched.push({ t: a.T - 1, f: () => { BF.add('nextCrit', 100, 300); G.UI.toast('下一擊必會心'); } });
    if (B.wisps) a.sched.push({ t: a.T - 1, f: () => { for (let k = 0; k < B.wisps; k++) { const an = k * 6.283 / B.wisps; G.PROJ.push({ x: H.x + Math.cos(an) * 24, y: H.y, h: hs * 0.6, vx: Math.cos(an) * 3, vy: Math.sin(an) * 2, left: hs * 8, d0: hs * 8, mult: B.m * 0.8 * (a.mult || 1), raw: B.m * 0.8, a, pierce: 1, hits: [], face: H.face, home: 1, pk: 'wisp', ttl: 150 }); } } }); };
  const zs3 = SKB.step; SKB.step = function () { zs3.call(SKB);
    for (const e of G.E) if (e.drag && alive(e)) { const d = e.drag; e.x += (d.tx - e.x) * 0.3; e.y += (d.ty - e.y) * 0.3; if (--d.t <= 0) e.drag = null; }
    for (const z of G.ZONES) if (z.k === 'storm' && z.t % 5 === 0) VF('tornado', { x: z.x, y: z.y, r: z.r, life: 6 });
    for (const p of G.PROJ) if (p.ttl !== undefined) { const sp = Math.hypot(p.vx, p.vy) || 1; p.vx *= 5 / sp; p.vy *= 5 / sp; if (--p.ttl <= 0) p.left = 0; } };   // 鬼火：固定速度追蹤，2.5 秒後消失
  const ct4 = SKB.counter; SKB.counter = function (e) { const a = H.act, B = a && a.B, ok = ct4.call(SKB, e); if (ok && B && B.kbC) for (const o of G.E) if (alive(o) && Math.hypot(o.x - H.x, (o.y - H.y) * 1.8) < HH() * s0() * 1.4) o.kb = Math.sign(o.x - H.x || 1) * HH() * s0() * B.kbC / 5; return ok; };
  Object.assign(SKB.BEH.nodachi, G.DATA['55_wpn_v2'].T_19);
  Object.assign(SKB.BEH.naginata, G.DATA['55_wpn_v2'].T_20);
  Object.assign(SKB.BEH.kusarigama, G.DATA['55_wpn_v2'].T_21);
  // 返鏈截進：投出的鎌刀與手之間畫鎖鏈
  const pj1 = SKB.proj; SKB.proj = function (a, o) { pj1.call(SKB, a, o); if (W.curId() === 'kusarigama') { const p = G.PROJ[G.PROJ.length - 1]; if (p) VF('chain', { p, life: 90 }); } };
  Object.assign(G.FXV, {
    chain(f, a, c) { const h = hand(), x0 = f.x0 !== undefined ? f.x0 : h[0], y0 = f.y0 !== undefined ? f.y0 : h[1]; let x1 = f.x1, y1 = f.y1;
      if (f.e) { if (!alive(f.e)) return; x1 = f.e.x; y1 = f.e.y - HH() * SC.depth(f.e.y) * 0.5; } if (f.p) { if (!G.PROJ.includes(f.p)) { f.t = f.life; return; } x1 = f.p.x; y1 = f.p.y - f.p.h; }
      const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(L / 7)); c.save(); c.strokeStyle = 'rgba(70,70,78,' + Math.min(1, a * 2) + ')'; c.lineWidth = 1.6;
      for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u + Math.sin(u * 3.14) * Math.min(10, L * 0.04); c.beginPath(); c.ellipse(x, y, 3, 1.8, Math.atan2(y1 - y0, x1 - x0) + (i % 2) * 1.2, 0, 6.283); c.stroke(); }
      c.fillStyle = '#9aa0a8'; c.beginPath(); c.arc(x1, y1, 3, 0, 6.283); c.fill(); c.restore(); },
    chainring(f, a, c) { const n = Math.max(26, Math.round(f.r / 4)), rot = f.t * 0.35; c.save(); c.strokeStyle = 'rgba(55,55,62,' + Math.min(1, a * 1.5) + ')'; c.lineWidth = 2.2; for (let i = 0; i < n; i++) { const an = rot + i * 6.283 / n, x = f.x + Math.cos(an) * f.r, y = f.y - HH() * s0() * 0.35 + Math.sin(an) * f.r * 0.4;
      c.beginPath(); c.ellipse(x, y, 3, 1.8, an + (i % 2) * 1.2, 0, 6.283); c.stroke(); } c.restore(); },
    giant(f, a, c) { const k = Math.min(1, f.t / f.life), y1 = f.y - f.h * (1 - k), w = f.h * 0.08; c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createLinearGradient(f.x, y1 - f.h, f.x, y1); g.addColorStop(0, 'rgba(200,230,255,0)'); g.addColorStop(1, 'rgba(240,250,255,.9)');
      c.fillStyle = g; c.beginPath(); c.moveTo(f.x - w, y1 - f.h); c.lineTo(f.x + w, y1 - f.h); c.lineTo(f.x, y1); c.fill(); c.restore(); },
    swordarr(f, a, c) { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(190,225,255,' + a * 0.6 + ')'; c.lineWidth = 2; c.beginPath(); c.ellipse(f.x, f.y, f.r, f.r * 0.42, 0, 0, 6.283); c.stroke();
      for (let i = 0; i < 8; i++) { const an = i * 0.785 + (G.t || 0) * 0.01, x = f.x + Math.cos(an) * f.r * 0.85, y = f.y + Math.sin(an) * f.r * 0.36, h = HH() * s0() * 0.5; c.strokeStyle = 'rgba(230,245,255,' + a * 0.8 + ')'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - h); c.stroke(); } c.restore(); },
    tornado(f, a, c) { c.save(); c.strokeStyle = 'rgba(230,245,240,.45)'; c.lineWidth = 2; const hgt = HH() * SC.depth(f.y) * 2.2, tt = G.t || 0; for (let i = 0; i < 9; i++) { const u = i / 8, rr = f.r * (0.25 + 0.75 * u), y = f.y - hgt * u, an = tt * 0.3 + i;
      c.beginPath(); c.ellipse(f.x + Math.sin(tt * 0.05 + u * 3) * 6, y, rr, rr * 0.3, 0, an % 6.283, an % 6.283 + 4); c.stroke(); } c.restore(); } });
  const fp2 = G.FXV.proj; G.FXV.proj = function (p, c) { if (p.pk !== 'wisp') return fp2(p, c); const y = p.y - p.h, r = HH() * SC.depth(p.y) * 0.1; c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(p.x, y, 0, p.x, y, r * 2); g.addColorStop(0, 'rgba(200,240,255,1)'); g.addColorStop(0.5, 'rgba(110,170,255,.7)'); g.addColorStop(1, 'rgba(80,120,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(p.x, y, r * 2, 0, 6.283); c.fill(); c.restore(); };
  /* r3.342.0：新增普攻段（薙刀／長槍／和弓 normal_3、火繩槍 normal_2・3）——錨點沿用來源姿勢、判定沿用同武器普攻 */
  { const AL = { naginata: { normal_3: ['combo_finisher_1', 'normal_2'] }, yari: { normal_3: ['combo_finisher_2', 'normal_2'] }, yumi: { normal_3: ['moving_shot', '側閃雙矢'] }, teppo: { normal_2: ['normal_1', 'normal_1'], normal_3: ['normal_1', 'normal_1'] } };
    for (const w in AL) for (const n in AL[w]) { const [pose, data] = AL[w][n]; if (BLADE[w] && !BLADE[w][n] && BLADE[w][pose]) BLADE[w][n] = BLADE[w][pose]; if (MUZ[w] && !MUZ[w][n] && MUZ[w][pose]) MUZ[w][n] = MUZ[w][pose]; if (EVP[w] && !EVP[w][n] && EVP[w][data]) EVP[w][n] = EVP[w][data]; } }
}));
