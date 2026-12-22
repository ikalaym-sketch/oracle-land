/* ==========================================================================
 * 檔案    : js/235_rg_war.js
 * 版本    : r3.827.0  (2026-12-22)　戰場介面水墨版（跟合戰同一套）
 * 舊版    : r3.665.0  (2026-12-11)　頭目契約：全部頭目（章節、副本、外傳、隱藏、小頭目、世界頭目、五條再戰、蘇爾特、霜巨人王、合戰大將、嵐丸殘影）血量改成『普通難度同等級標準主角持續普攻』小頭目 60／章節 180／外傳 300／隱藏 420 秒；攻擊改標準主角生命 10%×級別；頭目吃難度減傷；五條再戰等級＝主角等級×難度倍率；世界頭目拿掉 ×1.5
 * 舊版    : r3.472.0  (2026-12-01)　挑戰內容難度對齊：副本／合戰＝主角等級×難度倍率（1/1.2/1.5/2）、減傷照挑戰難度（不疊全域）；丘陵合戰＝主角有效等級×1.5（修羅級）；小雪轉身／跑步圖補回大小；薙刀／長槍／和弓／火槍跑步錨點對齊（不再前後跳）
 * 舊版    : r3.471.0  (2026-12-01)　等名額的敵人退外圈繞（起步錯開、速度方向不同、偶爾停下換向，半徑／主角名額／重試隨難度）；支援頭目、命運女神、召喚英靈也會被一般敵人打（受傷 ×0.7，打倒提前退場）；丘陵合戰主角旁有英靈時先打英靈
 * 舊版    : r3.470.0  (2026-12-01)　出手名額：主角近戰3／遠程2、建築本陣4／2、其他（夥伴、士兵、英靈、守軍）2／1；普攻、招式、放箭都要先拿名額；合戰名額滿的士兵先跳過換目標；頭目不受限
 * 舊版    : r3.459.0  (2026-12-01)　卡頓修正：WebGL 上限依手機記憶體、目前武器圖頁常駐、角色圖集不建縮小備份、寬裕時不丟貼圖；希格倫依敵人等級、營火替主帥回血並跳綠字；丘陵合戰助戰（友軍頭目、命運女神、英靈降臨）傷害×2；小雷獸效果拿掉
 * 舊版    : r3.450.0  (2026-12-01)　敵人依類型成長：生命／攻擊／防禦曲線（100 級後另算），攻擊、出手間隔、前搖、移速分類型；合戰士兵與英靈共用同一曲線
 *                                      升級 1～10（花費 80×級），3／6／10 級起帶一點主角的力量；殺敵只給靈氣（沒有經驗與掉落，見 277）；
 *                                      符文石補齊：敵方提爾＝打主角也 +15%、敵方阿爾吉茲＝敵人受傷 −13%、萊多＝攻速（我方英靈＋主角；敵方出手間隔縮短）；左上區域等級顯示敵人等級
 * 舊版    : r3.447.0  (2026-12-05)　上方營地浮窗只在營地被打（5 秒內）或血量低於 30% 時出現，平常只有一行波數／倒數；希格倫參戰見 271
 * 舊版    : r3.444.0  (2026-12-05)　英靈不再原地微動（固定隊形站位、到點就停、待機播待機動作）；接敵在目標四周分站位、分散目標；敵人改直線走向目標；希格倫在營地（271）
 * 舊版    : r3.439.0  (2026-12-05)　符文石範圍改淡光暈（原本藍色橢圓圈）
 * 舊版    : r3.429.0  (2026-12-05)　合戰我方英靈兵腳下藍圈拿掉
 * 舊版    : r3.388.0  (2026-12-01)　補充素材接入：外傳半身像 9＋奧丁重傷／蘇爾特、名物圖示 12、裝備特效圖、指南車本體與零件、守島之碑、諸神黃昏（蘇爾特、淨化英靈兵、女武神、本陣／符文石、圖示、場地特效）
 * 舊版    : r3.382.0  (2026-12-01)　英靈合戰改用合戰同款左下面板：兵／令／略／升（含本陣強化），隊伍軍令前進／固守／回營／搶符文石
 * 舊版    : r3.381.0  (2026-12-04)　新增：英靈合戰（諸神黃昏第 4 段，世界樹丘陵 G12）
 * 說明    : 合戰的北歐版（獨立模式，不動 93_kassen）：
 *           ・資源＝靈氣：開場 300、每秒 +3、殺敵 +10／精英 +40；出兵、戰中升級兵種（Lv1～5，每級血量／攻擊 +15%）。
 *           ・沒有建築；本陣＝英靈營地（火盆＋符文石柱＋圓盾牆，不插旗）：範圍內主角與英靈每秒回 2%；本陣血量歸零或主角倒下＝失敗。
 *           ・兵種 6：英靈劍盾、英靈飛斧（遠）、英靈雙刀、英靈大斧、狼皮狂戰士（血越少越強）、女武神（治療）。一次出一隊（女武神 2 名，其他 3 名），場上最多 18 名。
 *           ・戰略 6（各自冷卻）：戰吼、盾牆、狂戰之怒、女武神降臨、霜之符文、渡鴉偵察。
 *           ・中段 3 顆符文石：我方（含主角）在範圍內、敵方不在，持續 5 秒＝佔領（敵方同樣能搶回）。
 *             提爾＝攻擊 +15%、阿爾吉茲＝防禦 +15%、萊多＝攻擊速度 +15%（誰持有誰生效）。第 4 波起敵人會分兵搶石頭。
 *           ・10 波；第 10 波隊長＝霜巨人王。守過 10 波＝勝利。
 *           素材未到前：本陣、符文石、兵種與戰略圖示用程式畫的簡圖；英靈兵沿用 gd_einherjar_* 圖，腳下藍圈標示我方。
 * 介面    : G.RGWAR.start({ onWin, onLose })、G.RGWAR.on()
 * 依賴    : 03_actors（spawnOni／tryMove／damageOni／hurtHero）、49_party（tap 掛勾）、226（OCC 排序 {y, oc:{fn}}）、221_warnfx
 * ========================================================================== */
'use strict';
(function () {
  const ctx = G.ctx, SC = G.SC, H = G.H, A = G.ANIM, HH = () => G.HERO_H, S = y => SC.depth(y), TK = 1000 / 60;
  const R = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
  const MAP = 'G12', CAMP = [300, 650], SPAWN = [[1560, 700], [1500, 560], [1300, 520]];
  const STONE = [['tiwaz', 'ᛏ', '提爾', '攻擊', 760, 560], ['algiz', 'ᛉ', '阿爾吉茲', '防禦', 920, 760], ['raidho', 'ᚱ', '萊多', '攻速', 1090, 620]];
  const UNIT = {
    sword: { n: '英靈劍盾', u: 'rg_einherjar_sword', cost: 60, hp: 1.4, atk: 0.35, reach: 54, sp: 1.25, cd: 60 },
    axe: { n: '英靈飛斧', u: 'rg_einherjar_axe', cost: 80, hp: 0.8, atk: 0.3, reach: 230, sp: 1.2, cd: 70, rg: 1 },
    twin: { n: '英靈雙刀', u: 'rg_einherjar_twin', cost: 90, hp: 0.9, atk: 0.28, reach: 50, sp: 1.8, cd: 34 },
    great: { n: '英靈大斧', u: 'rg_einherjar_great', cost: 130, hp: 1.6, atk: 0.75, reach: 62, sp: 1.05, cd: 95 },
    ulf: { n: '狼皮狂戰士', u: 'rg_ulfhednar', cost: 110, hp: 1.1, atk: 0.42, reach: 54, sp: 1.6, cd: 50, fury: 1 },
    valk: { n: '女武神', u: 'rg_valkyrie', cost: 150, hp: 1.0, atk: 0.25, reach: 210, sp: 1.4, cd: 80, rg: 1, heal: 1, n0: 2 } };
  const UK = ['sword', 'axe', 'twin', 'great', 'ulf', 'valk'];
  const TAC = [['cry', '戰吼', '全軍攻擊 +20%（15 秒）', 40], ['wall', '盾牆', '我方受傷 −30%（10 秒）', 45], ['fury', '狂戰之怒', '我方攻擊速度 +25%（12 秒）', 45],
    ['valk', '女武神降臨', '補一隊女武神＋全軍回 15%', 70], ['frost', '霜之符文', '敵軍減速 40%（8 秒）', 50], ['raven', '渡鴉偵察', '標出下兩波的來向', 30]];
  const FOES = ['gd_frost_giant', 'gd_fire_giant', 'gd_draugr', 'gd_dark_elf', 'gd_muspell'];
  let W = null;
  const on = () => !!(W && !W.done && SC.id === MAP);

  /* ============================ 開始／結束 ============================ */
  function start(o) { if (W && !W.done) return; G.ASSET.enemies(UK.map(k => UNIT[k].u).concat(FOES));
    const hl = G.RPG.effLv ? G.RPG.effLv() : G.RPG.d().lv, lv = Math.round(hl * 1.5), base   /* r3.472.0：丘陵合戰＝主角有效等級 × 1.5（等同修羅；減傷 +20%） */ = (H.hpMax || 200) * 8;
    W = { o: o || {}, hl, t: 0, wave: 0, ph: 'prep', T: 600, sp: 300, lv, units: [], q: [], qT: 0, camp: { x: CAMP[0], y: CAMP[1], hp: base, hpMax: base, fl: 0 }, ulv: {}, buf: {}, tcd: {}, scout: null, sqN: {}, cu: {}, ordAll: 'atk', stAll: null, sel: null, tab: 'u', fold: 0,
      stones: STONE.map(s => ({ k: s[0], g: s[1], n: s[2], d: s[3], x: s[4], y: s[5], own: 0, prog: 0, who: 0 })), kills: 0, done: false };
    for (const p of ['west', 'p13', 'p14', 'p15', 'p16']) SC.lock[p] = '英靈合戰中，不能離開';
    G.UI.banner('英靈合戰', '守住英靈營地 10 波・中間的符文石搶下來有加成'); }
  function finish(ok, why) { if (!W || W.done) return; W.done = true; for (const k in SC.lock) if (/合戰/.test(SC.lock[k] || '')) SC.lock[k] = null;
    for (const e of G.E) if (e._rg && e.st !== 'dead') { e.hp = 0; e.st = 'dead'; e.t = 0; }
    G.UI.banner(ok ? '英靈合戰　勝利' : '英靈合戰　失敗', why || ''); const o = W.o; G.STORY.later(90, () => { (ok ? o.onWin : o.onLose) && (ok ? o.onWin() : o.onLose()); }); }

  /* ============================ 波次 ============================ */
  function waveList(w) { const L = [], n = 6 + w * 2; for (let i = 0; i < n; i++) L.push({ t: pick(w < 3 ? ['gd_draugr', 'gd_frost_giant'] : w < 6 ? ['gd_draugr', 'gd_frost_giant', 'gd_fire_giant', 'gd_dark_elf'] : ['gd_frost_giant', 'gd_fire_giant', 'gd_dark_elf']), r: SPAWN[(i + w) % SPAWN.length] });
    if (w >= 5) L.push({ t: 'gd_muspell', r: SPAWN[0], elite: 1 }); if (w === 10) L.push({ t: 'gd_frost_giant', r: SPAWN[1], boss: 1 }); return L; }
  function nextWave() { if (W.wave >= 10) return finish(true, '守住了 10 波'); W.wave++; W.ph = 'wave'; W.q = waveList(W.wave); W.qT = 0; G.UI.toast('第 ' + W.wave + '／10 波' + (W.wave === 10 ? '・霜巨人王來了！' : ''));
    if (W.scout && W.scout.n > 0) W.scout.n--; }
  function spawnFoe(q) { const e = G.spawnOni(q.r[0] + R(-30, 30), q.r[1] + R(-30, 30), 10, W.lv, q.t); if (!e) return; if (G.FOES && !q.boss) G.FOES.initFoe(e); e._rg = 1; e.ev = 1; e.cd = 40 + Math.random() * 40;
    const k = 1 + W.wave * 0.12; e.hp = e.hpMax = Math.round(e.hpMax * k); if (q.elite) { e.elite = '炎之巨人'; e.hp = e.hpMax = e.hpMax * 3; }
    if (q.boss) { e.boss = true; e.elite = '霜巨人王'; e.ratio *= 1.5; e.hp = e.hpMax = e.hpMax * 14; e.atk = Math.round(e.atk * 1.6); if (G.BAL && G.BAL.applyBoss) G.BAL.applyBoss(e, 'mini', { keepAtk: 1 }); W.bossE = e; }   /* r3.665.0 頭目契約 */
    if (W.wave >= 4 && Math.random() < 0.3) e.rgS = pick(W.stones); }
  function waveStep() { if (W.q.length && --W.qT <= 0) { spawnFoe(W.q.shift()); W.qT = 70; }
    if (!W.q.length && !G.E.some(e => e._rg && e.st !== 'dead')) { if (W.wave >= 10) return finish(true, '守住了 10 波'); W.ph = 'rest'; W.T = 480; W.sp += 60; G.UI.toast('第 ' + W.wave + ' 波擊退・靈氣 +60・休息 8 秒'); } }

  /* ============================ 敵人 AI：打主角交給原本；否則打英靈、搶符文石、打本陣 ============================ */
  const oni0 = G.oniStep; G.oniStep = function (e) { if (!e || !e._rg || !on()) return oni0(e); return foeStep(e); };
  const campT = () => ({ b: W.camp, x: W.camp.x, y: W.camp.y, r: HH() * 1.2, alive: () => W.camp.hp > 0, hurt: d => { W.camp.hp -= d; W.camp.fl = 6; W.camp.hT = W.t; if (W.camp.hp <= 0) finish(false, '英靈營地被攻破'); } });
  const unitT = u => ({ u, x: u.x, y: u.y, r: 10, alive: () => u.hp > 0, hurt: d => hurtUnit(u, d) });
  function target(e) { const dh = Math.hypot(H.x - e.x, (H.y - e.y) * 1.4);
    /* r3.471.0：主角在旁邊時，英靈／希格倫／支援比主角近（或差不多近）就先打他們；支援頭目、召喚英靈也會被打 */
    if (H.hp > 0 && dh < 200) { let near = false; for (const u of W.units) if (u.hp > 0 && Math.hypot(u.x - e.x, (u.y - e.y) * 1.4) <= dh + 40 && (!G.SLOT || G.SLOT.free(e, unitT(u)))) { near = true; break; }
      const sw = G.SUPT && G.SUPT.near(e, dh + 40, 200); if (sw) return sw; if (!near) return null; }
    if (W.wave % 2 === 0 && /giant/.test(e.type || '')) { /* r3.449.0：偶數波的巨人直衝營地，只掃擋在面前的英靈 */ for (const u of W.units) if (u.hp > 0 && Math.hypot(u.x - e.x, (u.y - e.y) * 1.4) < 60) return unitT(u); return campT(); }
    let b = null, bd = 170; for (const u of W.units) { if (u.hp <= 0) continue; const d = Math.hypot(u.x - e.x, (u.y - e.y) * 1.4); if (d < bd) { bd = d; b = u; } }
    const sg = G.RGSIG && G.RGSIG.T && G.RGSIG.T(); if (sg && Math.hypot(sg.x - e.x, (sg.y - e.y) * 1.4) < bd) return sg;
    { const sw = G.SUPT && G.SUPT.near(e, bd, 170); if (sw) return sw; }   /* r3.448.0：希格倫也會被當目標 */
    if (b) return unitT(b);
    if (e.rgS && e.rgS.own !== -1) return { x: e.rgS.x, y: e.rgS.y, r: 0, stone: 1, alive: () => e.rgS.own !== -1, hurt: () => {} };
    return campT(); }
  function foeStep(e) { if (e.delay > 0 || e.st === 'dead' || e.st === 'hurt' || e.stun > 0) return oni0(e);
    if (e.kt === undefined || G.t % 15 === (e.ph | 0) % 15 || (e.kt && !e.kt.alive())) e.kt = target(e); const T = e.kt; if (!T) { /* 打主角：交給原本的近戰，敵方提爾 +15%、萊多攻速 +15% */ const a0 = e.atk; if (theirs('tiwaz')) e.atk = Math.round(a0 * 1.15); if (theirs('raidho') && e.st === 'walk' && e.cd > 0) e.cd -= 0.15; try { return oni0(e); } finally { e.atk = a0; } }
    e.t++; if (e.flash > 0) e.flash--; if (e.kb) { const nx = e.x + e.kb; if (SC.walkable(nx, e.y)) e.x = nx; e.kb *= 0.8; if (Math.abs(e.kb) < 0.2) e.kb = 0; }
    G.enemyDebStep && G.enemyDebStep(e);
    const bx = G.bodyX(e), reach = T.stone ? 30 : (T.r || 20) + 34 + bx, dx = T.x - e.x, dy = T.y - e.y, dd = Math.hypot(dx, dy * 1.4);
    const slow = W.buf.frost > W.t ? 0.6 : 1, sp = (e.boss ? 0.9 : 1.05) * slow, ras = theirs('raidho') ? 1.15 : 1;   /* r3.448.0：敵方萊多＝攻速（原本誤做成移動） */
    if (e.st === 'walk') { if (Math.abs(dx) > 4) e.face = Math.sign(dx); e.cd -= ras;
      if (dd <= reach) { if (!T.stone && e.cd <= 0 && (!G.SLOT || G.SLOT.ok(e, T))) { e.st = 'atk'; e.t = 0; e.atkHit = false; const u = G.enemyUnit(e.type), rec = u && (u.act.attack || u.act.atk); e.atkMs = (rec ? Math.max(600, A.dur(rec)) : 966) * 1.5 * (e._cwu || 1) / ras; } }
      else { const n = Math.hypot(dx, dy) || 1; G.tryMove(e, dx / n * sp, dy / n * sp * 0.75); } }
    else if (e.st === 'atk') { const ms = e.t * TK; if (!e.atkHit && ms >= e.atkMs * 0.48) { e.atkHit = true; if (T.alive() && dd <= reach * 1.3) { const k = theirs('tiwaz') ? 1.15 : 1; T.hurt(e.atk * k, e); G.FX.push({ k: 'dust', x: T.x, y: T.y, t: 0, life: 16 }); } }
      if (ms >= e.atkMs) { e.st = 'walk'; e.t = 0; e.cd = (60 + Math.random() * 50) * (e._cit || 1); } } }

  /* ============================ 英靈 ============================ */
  /* r3.448.0：英靈強度＝同級基準（主角有效等級，不加 50）×等級倍率；3／6／10 級起帶主角的力量；照原本合戰套遊戲難度 */
  const TIER = [0.6, 0.68, 0.76, 0.84, 0.92, 1.0, 1.1, 1.2, 1.3, 1.4], ULV = 10, UPC = 80, CAL = { hp: 1, atk: 1 };
  const tier = k => TIER[Math.min(ULV, W.ulv[k] || 1) - 1], heroB = k => { const L = W.ulv[k] || 1; return L >= 10 ? 0.3 : L >= 6 ? 0.15 : L >= 3 ? 0.05 : 0; };
  const gdf = () => (G.GDIFF && G.GDIFF.cur ? G.GDIFF.cur() : { hp: 1, atk: 1 }), refHp = () => G.LVS.hp(W.hl) * (G.EHP || 1) * gdf().hp, refAtk = () => G.LVS.atk(W.hl) * gdf().atk;
  const uHp = k => ((refHp() * tier(k) + (H.hpMax || 200) * heroB(k)) * UNIT[k].hp * CAL.hp), uAtk = k => (refAtk() * tier(k) + ((G.RPG.S && G.RPG.S.atk) || 0) * heroB(k)) * CAL.atk;
  const lvK = () => 1, campR = () => HH() * 2.5 * (1 + 0.15 * ((W.cu.heal || 1) - 1));
  /* 本陣強化：營地盾牆（血量 +20%／級）、營火（回血範圍 +15%／級），Lv1～5，花費 120×級 */
  function campUp(k) { const L = W.cu[k] || 1; if (L >= 5) return G.UI.toast('已經是最高級'); const c = 120 * L; if (W.sp < c) return G.UI.toast('靈氣不夠（升級要 ' + c + '）'); W.sp -= c; W.cu[k] = L + 1;
    if (k === 'hp') { const r = W.camp.hp / W.camp.hpMax; W.camp.hpMax *= 1.2; W.camp.hp = W.camp.hpMax * r; } G.UI.toast((k === 'hp' ? '營地盾牆' : '營火') + ' 升到 Lv' + (L + 1)); }
  /* 軍令：對全軍（之後出的隊也套用）或單一隊伍下令 */
  function command(k, st) { const sq = W.sel; if (sq) { sq.ord = k; sq.stone = st || null; } else { W.ordAll = k; W.stAll = st || null; for (const u of W.units) if (u.sq) { u.sq.ord = k; u.sq.stone = st || null; } }
    G.UI.toast((sq ? UNIT[sq.k].n + sq.i + ' 隊' : '全軍') + '：' + ({ atk: '前進', hold: '固守', camp: '回營', stone: '搶' + ((W.stones.find(q => q.k === st) || {}).n || '') + '符文石' })[k]); }
  const mine = k => W.stones.some(s => s.k === k && s.own === 1), theirs = k => W.stones.some(s => s.k === k && s.own === -1);
  function dispatch(k, free) { const U = UNIT[k]; if (!free) { if (W.sp < U.cost) return G.UI.toast('靈氣不夠（' + Math.floor(W.sp) + '／' + U.cost + '）'); if (W.units.filter(u => u.hp > 0).length >= 18) return G.UI.toast('英靈已經滿了'); }
    else if (W.units.filter(u => u.hp > 0).length >= 24) return;   /* 希格倫叫的援軍：免費、上限放寬到 24 */
    if (!free) W.sp -= U.cost; W.sqG = (W.sqG || 0) + 1; const n = U.n0 || 3, hp = uHp(k), sq = { k, i: (W.sqN[k] = (W.sqN[k] || 0) + 1), g: W.sqG, ord: W.ordAll || 'atk', stone: W.stAll || null };
    for (let i = 0; i < n; i++) W.units.push({ k, U, sq, x: W.camp.x + 40 + R(-20, 20), y: W.camp.y + (i - 1) * 22, hp, hpMax: hp, face: 1, st: 'walk', t: 0, cd: 20 + i * 10, ph: Math.random() * 1000, fl: 0, si: i });
    G.FX.push({ k: 'dust', x: W.camp.x + 40, y: W.camp.y, t: 0, life: 20 }); }
  function upgrade(k) { const L = W.ulv[k] || 1; if (L >= ULV) return G.UI.toast(UNIT[k].n + ' 已經是最高級'); const c = UPC * L; if (W.sp < c) return G.UI.toast('靈氣不夠（升級要 ' + c + '）'); W.sp -= c; W.ulv[k] = L + 1;
    for (const u of W.units) if (u.k === k && u.hp > 0) { const r = u.hp / u.hpMax; u.hpMax = uHp(k); u.hp = u.hpMax * r; } G.UI.toast(UNIT[k].n + ' 升到 Lv' + (L + 1)); }
  function hurtUnit(u, d) { if (u.hp <= 0) return; let k = 1; if (W.buf.wall > W.t) k *= 0.7; if (mine('algiz')) k *= 0.85; u.hp -= d * k * 0.6; u.fl = 6; if (u.hp <= 0) { u.hp = 0; u.st = 'dead'; u.t = 0; W.lost = (W.lost || 0) + 1; } }
  const foes = () => G.E.filter(e => e._rg && e.st !== 'dead' && e.delay <= 0);
  function unitStep(u) { u.t++; if (u.fl > 0) u.fl--; if (u.st === 'dead') return;
    const O = u.sq ? u.sq.ord : 'atk', aggro = O === 'hold' ? 150 : O === 'camp' ? 120 : O === 'stone' ? 220 : 420; if (O === 'hold') { if (u.hx === undefined) { u.hx = u.x; u.hy = u.y; } } else u.hx = undefined;
    const F = foes(); let b = null, bd = aggro; for (const e of F) { const d0 = Math.hypot(e.x - u.x, (e.y - u.y) * 1.4); if (d0 >= aggro) continue; let n = 0; for (const o of W.units) if (o !== u && o.hp > 0 && o.tb === e) n++; const d = d0 + 45 * n; if (d < bd) { bd = d; b = e; } }   /* r3.444.0：已經很多人在打的敵人優先度降低 */
    u.tb = b;
    if (u.U.heal && u.cd <= 0) { const hurt = W.units.filter(o => o.hp > 0 && o.hp < o.hpMax * 0.7 && Math.hypot(o.x - u.x, o.y - u.y) < 220); if (hurt.length || (H.hp < H.hpMax * 0.7 && Math.hypot(H.x - u.x, H.y - u.y) < 220)) {
        for (const o of hurt) o.hp = Math.min(o.hpMax, o.hp + o.hpMax * 0.12); if (Math.hypot(H.x - u.x, H.y - u.y) < 220) H.hp = Math.min(H.hpMax, H.hp + Math.round(H.hpMax * 0.03)); u.cd = 150; u.st = 'atk'; u.t = 0; u.heal = 1; return; } }
    const aspd = (W.buf.fury > W.t ? 1.25 : 1) * (mine('raidho') ? 1.15 : 1);
    if (u.st === 'atk') { if (u.t * TK >= 700 / aspd) { u.st = 'walk'; u.t = 0; u.heal = 0; } else if (!u.hit && u.t * TK >= 330 / aspd && u.tg && u.tg.st !== 'dead' && !u.heal) { u.hit = 1; let m = 4 * u.U.atk * (W.buf.cry > W.t ? 1.2 : 1) * (W.buf.sig > W.t ? 1.2 : 1) * (mine('tiwaz') ? 1.15 : 1); if (u.U.fury) m *= 1 + (1 - u.hp / u.hpMax);
        G.damageOni(u.tg, m, false, false, { party: u, atk: uAtk(u.k), crit: 5, critD: 150 }); if (u.U.rg) G.FX.push({ k: 'dust', x: u.tg.x, y: u.tg.y, t: 0, life: 10 }); } return; }
    if (u.cd > 0) u.cd--;
    /* r3.444.0：固定隊形（每隊一列 3 人縱排、隊與隊前後錯開）；目的地不再每格亂數 → 到點就停 */
    const g = (u.sq && u.sq.g) || 1, band = Math.floor((g - 1) / 3) % 2, fx = ((g - 1) % 3) * 54 + band * 27, fy = ((u.si | 0) - 1) * 36 + (band ? 60 : -60);   /* 每隊一縱列 3 人（間隔 36）；三隊一排（間隔 54），第 4 隊起換到下一排 */
    let tx, ty;
    if (b) { const rch = u.U.reach + G.bodyX(b), dx0 = b.x - u.x, dy0 = b.y - u.y, d0 = Math.hypot(dx0, dy0 * 1.4), ln = ((u.si | 0) + g) % 3 - 1;
      if (d0 <= rch && Math.abs(dy0) < (u.U.rg ? 400 : 34)) { u.mv = 0; u.face = Math.sign(dx0) || u.face; if (u.cd <= 0) { u.st = 'atk'; u.t = 0; u.hit = 0; u.tg = b; u.cd = u.U.cd / aspd; } return; }
      if (u.U.rg) { const k = rch * 0.85 / Math.max(1, d0); tx = b.x - dx0 * k; ty = b.y - dy0 * k + ln * 16; }   /* 遠程：停在射程 85% 處 */
      else { const side = Math.sign(-dx0) || -1; tx = b.x + side * Math.max(24, rch * 0.75); ty = b.y + ln * 20; } }   /* 近戰：目標左右、上中下分站位 */
    else if (O === 'camp') { tx = W.camp.x + 150 + fx; ty = W.camp.y + fy; }
    else if (O === 'hold') { tx = u.hx; ty = u.hy; }
    else if (O === 'stone' && u.sq.stone) { const st = W.stones.find(q => q.k === u.sq.stone); tx = st.x + fx * 0.5 - 35; ty = st.y + fy * 0.5; }
    else { const st = W.stones.find(s => s.own !== 1); if (st) { tx = st.x + fx * 0.5 - 35; ty = st.y + fy * 0.5; }
      else { const fx0 = Math.max(W.camp.x + 200, Math.min(H.x, 1200)); if (W.front === undefined || Math.abs(fx0 - W.front) > 120) W.front = fx0; tx = W.front + fx; ty = W.camp.y - 40 + fy; } }   /* 前線位置跟主角，但移動超過 120 才換 */
    const dx = tx - u.x, dy = ty - u.y, d = Math.hypot(dx, dy * 1.4), thr = u.mv ? 6 : (b ? 10 : 18);
    if (d > thr) { const sp = u.U.sp, nx = u.x + dx / d * sp, ny = u.y + dy / d * sp * 0.7; if (SC.walkable(nx, ny)) { u.x = nx; u.y = ny; } else if (SC.walkable(nx, u.y)) u.x = nx; if (Math.abs(dx) > 3) u.face = Math.sign(dx); u.mv = 1; }
    else { u.mv = 0; if (b) u.face = Math.sign(b.x - u.x) || u.face; } }
  function sep() { const L = W.units.filter(u => u.hp > 0); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], dx = b.x - a.x, dy = (b.y - a.y) * 1.4, d = Math.hypot(dx, dy); if (d > 0 && d < 22) { const k = (22 - d) / d * 0.25; a.x -= dx * k; b.x += dx * k; a.y -= dy * k / 1.4; b.y += dy * k / 1.4; } } }

  /* ============================ 戰略 ============================ */
  function tactic(k) { const T = TAC.find(t => t[0] === k); if ((W.tcd[k] || 0) > W.t) return G.UI.toast(T[1] + ' 冷卻中（' + Math.ceil((W.tcd[k] - W.t) / 60) + ' 秒）'); W.tcd[k] = W.t + T[3] * 60;
    if (k === 'cry') W.buf.cry = W.t + 900; else if (k === 'wall') W.buf.wall = W.t + 600; else if (k === 'fury') W.buf.fury = W.t + 720; else if (k === 'frost') W.buf.frost = W.t + 480;
    else if (k === 'valk') { const sp0 = W.sp; W.sp += UNIT.valk.cost; dispatch('valk'); if (W.sp > sp0) W.sp = sp0; for (const u of W.units) if (u.hp > 0) u.hp = Math.min(u.hpMax, u.hp + u.hpMax * 0.15); H.hp = Math.min(H.hpMax, H.hp + Math.round(H.hpMax * 0.15)); }
    else if (k === 'raven') W.scout = { n: 2 };
    G.UI.banner(T[1], T[2]); SC.shake = Math.max(SC.shake || 0, 3); }

  /* ============================ 每格 ============================ */
  const fs0 = G.fxStep; G.fxStep = function () { fs0(); if (!on()) return; W.t++;
    if (W.ph === 'prep' || W.ph === 'rest') { if (--W.T <= 0) nextWave(); } else waveStep(); if (!W || W.done) return;
    if (W.t % 60 === 0) W.sp += 3;
    for (const u of W.units) unitStep(u); if (W.t % 3 === 0) sep(); W.units = W.units.filter(u => u.hp > 0 || u.t < 60);
    /* 本陣回血 */
    if (W.t % 60 === 0) { if (Math.hypot(H.x - W.camp.x, (H.y - W.camp.y) * 1.4) < campR() && H.hp > 0 && H.hp < H.hpMax) { const v = Math.round(H.hpMax * 0.02); H.hp = Math.min(H.hpMax, H.hp + v); G.NUMS.push({ x: H.x, y: H.y - HH() - 10, v: '+' + v, heal: true, t: 0 }); }   /* r3.459.0：營火回血跳綠字 */ for (const u of W.units) if (u.hp > 0 && Math.hypot(u.x - W.camp.x, (u.y - W.camp.y) * 1.4) < campR()) u.hp = Math.min(u.hpMax, u.hp + u.hpMax * 0.02); }
    if (W.camp.fl > 0) W.camp.fl--;
    /* 符文石 */
    for (const s of W.stones) { const r = HH() * 1.5, inR = (x, y) => Math.hypot(x - s.x, (y - s.y) * 1.4) < r;
      const us = (H.hp > 0 && inR(H.x, H.y)) || W.units.some(u => u.hp > 0 && inR(u.x, u.y)), them = foes().some(e => inR(e.x, e.y)), side = us && !them ? 1 : them && !us ? -1 : 0;
      if (side && side !== s.own) { if (s.who !== side) { s.who = side; s.prog = 0; } if (++s.prog >= 300) { s.own = side; s.prog = 0; G.UI.toast((side > 0 ? '佔領了' : '敵人搶走了') + s.n + '符文石（' + s.d + ' +15%）'); } } else if (!side) s.prog = Math.max(0, s.prog - 2); else s.prog = 0; }
    /* 主角的加成（攻擊、防禦）：持有中每秒刷新 */
    if (W.t % 60 === 0 && G.BUFF) { if (mine('tiwaz') || W.buf.cry > W.t) G.BUFF.add('atk', (mine('tiwaz') ? 15 : 0) + (W.buf.cry > W.t ? 20 : 0), 70); if (mine('algiz') || W.buf.wall > W.t) G.BUFF.add('dr', (mine('algiz') ? 15 : 0) + (W.buf.wall > W.t ? 30 : 0), 70); if (mine('raidho')) G.BUFF.add('aspd', 15, 70); }
    if (H.hp <= 0) finish(false, '主角倒下了');
    if (W.bossE && W.bossE.st === 'dead' && !W.bossDone) { W.bossDone = 1; W.sp += 200; G.UI.banner('打倒霜巨人王', '靈氣 +200'); } };
  /* 殺敵給靈氣 */
  /* r3.448.0：敵方持有阿爾吉茲 → 敵人受到的傷害 −13%（主角、英靈、希格倫都算） */
  const dmA = G.damageOni; G.damageOni = function (e, mult) { if (on() && e && e._rg && theirs('algiz') && typeof mult === 'number') arguments[1] = mult * 0.87; return dmA.apply(this, arguments); };
  const ok0 = G.RPG.onKill; G.RPG.onKill = function (e) { ok0.apply(this, arguments); if (on() && e && e._rg) W.sp += e.elite ? 40 : 10; };
  const en0 = SC.enter.bind(SC); SC.enter = function (id) { if (W && !W.done && id !== MAP) { W.done = true; for (const k in SC.lock) SC.lock[k] = null; } return en0.apply(SC, arguments); };

  /* ============================ 繪製：本陣、符文石、英靈（與角色依 y 排序） ============================ */
  function drawCamp() { const c = W.camp, k = HH() * S(c.y), x = c.x, y = c.y, WF = G.WARNFX;
    if (WF) WF.soft(ctx, x, y, campR(), campR() * 0.36, '255,170,80', 0.16);
    if (!(G.RGART && G.RGART.camp(W))) { ctx.save(); for (let i = 0; i < 9; i++) { const a = Math.PI * (0.15 + i * 0.0875) + Math.PI, sx = x + Math.cos(a) * k * 1.5, sy = y + Math.sin(a) * k * 0.55;   /* 圓盾牆（後半圈） */
      ctx.fillStyle = ['#7a4a2a', '#3c5a7a', '#8a2f2a'][i % 3]; ctx.beginPath(); ctx.ellipse(sx, sy - k * 0.25, k * 0.2, k * 0.26, 0, 0, 6.283); ctx.fill(); ctx.strokeStyle = '#d8c08a'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#c9b27a'; ctx.beginPath(); ctx.arc(sx, sy - k * 0.25, k * 0.05, 0, 6.283); ctx.fill(); }
    ctx.fillStyle = '#6b6258'; ctx.fillRect(x - k * 0.12, y - k * 1.3, k * 0.24, k * 1.3); ctx.fillStyle = '#9fd0ff'; ctx.font = (k * 0.32 | 0) + 'px serif'; ctx.textAlign = 'center'; ctx.fillText('ᛟ', x, y - k * 0.75);   /* 符文石柱 */
    for (const s of [-1, 1]) { const bx = x + s * k * 0.75, by = y + k * 0.1; ctx.fillStyle = '#3a3330'; ctx.fillRect(bx - k * 0.12, by - k * 0.5, k * 0.24, k * 0.5); const f = 0.8 + 0.2 * Math.sin(G.t * 0.3 + s);   /* 火盆 */
      const g = ctx.createRadialGradient(bx, by - k * 0.6, 1, bx, by - k * 0.6, k * 0.35 * f); g.addColorStop(0, 'rgba(255,240,180,.95)'); g.addColorStop(0.5, 'rgba(255,140,40,.8)'); g.addColorStop(1, 'rgba(200,40,10,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(bx, by - k * 0.6, k * 0.22 * f, k * 0.36 * f, 0, 0, 6.283); ctx.fill(); }
    ctx.restore(); } const w = k * 2, r = c.hp / c.hpMax; if ((c.hT !== undefined && W.t - c.hT < 300) || r < 0.3) return;   /* 上方已經有營地血條，場上這條就不重複畫 */ ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(x - w / 2, y - k * 1.55, w, 5); ctx.fillStyle = c.fl ? '#fff' : '#ffb35a'; ctx.fillRect(x - w / 2, y - k * 1.55, w * Math.max(0, r), 5); }
  function drawStone(s) { const k = HH() * S(s.y), col = s.own > 0 ? '120,190,255' : s.own < 0 ? '255,110,90' : '190,190,190', WF = G.WARNFX;
    if (WF) (WF.soft ? WF.soft(ctx, s.x, s.y, HH() * 1.5, HH() * 0.55, col, s.own ? 0.22 : 0.12) : WF.ring(ctx, s.x, s.y, HH() * 1.5, HH() * 0.55, col, 0.45, 1.5));   /* r3.439.0：搶奪範圍改成地上的淡光暈（不畫藍圈） */ if (!(G.RGART && G.RGART.stone(s))) { ctx.save(); ctx.fillStyle = '#5c5a55'; ctx.beginPath(); ctx.moveTo(s.x - k * 0.28, s.y); ctx.lineTo(s.x - k * 0.22, s.y - k * 1.1); ctx.lineTo(s.x, s.y - k * 1.25); ctx.lineTo(s.x + k * 0.24, s.y - k * 1.05); ctx.lineTo(s.x + k * 0.28, s.y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgb(' + col + ')'; ctx.shadowColor = 'rgba(' + col + ',.9)'; ctx.shadowBlur = s.own ? 12 : 0; ctx.font = 'bold ' + (k * 0.5 | 0) + 'px serif'; ctx.textAlign = 'center'; ctx.fillText(s.g, s.x, s.y - k * 0.45); ctx.restore(); }
    if (s.prog > 0) { ctx.save(); ctx.strokeStyle = s.who > 0 ? '#9fd0ff' : '#ff8a6a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(s.x, s.y - k * 1.5, 9, -Math.PI / 2, -Math.PI / 2 + 6.283 * s.prog / 300); ctx.stroke(); ctx.restore(); }
    G.txt(s.n + '・' + s.d, s.x, s.y + 14, 9, s.own > 0 ? '#bfe0ff' : s.own < 0 ? '#ffb0a0' : '#ddd', 'center'); }
  function drawU(u) { const un = G.enemyUnit(u.U.u); if (!un) return; const X = un.act, s = S(u.y), sc0 = HH() * (un.ratio || 1) * s / (un.vm || un.refE || 140);
    const rec = u.st === 'dead' ? X.death || X.hit : u.st === 'atk' ? (u.heal ? X.skill : (u.U.fury && u.hp < u.hpMax * 0.5 && X.attack_frenzy) || X.attack) || X.walk : (!u.mv && X.idle) ? X.idle : X.walk;   /* r3.444.0：停下就播待機（原本看座標有沒有變，被互推一下就播走路） */
    const fr = A.frameAt(rec, u.st === 'walk' ? G.t * TK + u.ph : u.t * TK, u.st === 'atk' ? 700 : undefined);
    A.draw(un, fr, u.x, u.y, sc0 * (rec.k || 1), u.face < 0, u.st === 'dead' ? Math.max(0, 1 - u.t / 60) : 1);
    if (u.st !== 'dead') { const w = 24 * s; ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(u.x - w / 2, u.y - HH() * 1.25 * s, w, 3); ctx.fillStyle = '#7fc8ff'; ctx.fillRect(u.x - w / 2, u.y - HH() * 1.25 * s, w * u.hp / u.hpMax, 3); } }
  (function hk() { const O = G.OCC; if (!O || !O.add) return setTimeout(hk, 80); const oa = O.add.bind(O);
    O.add = function (L) { oa(L); if (!on()) return; L.push({ y: W.camp.y, oc: { fn: drawCamp } }); for (const s of W.stones) L.push({ y: s.y, oc: { fn: () => drawStone(s) } }); for (const u of W.units) L.push({ y: u.y, oc: { fn: () => drawU(u) } }); }; })();
  /* 渡鴉偵察：在出兵點畫箭頭 */
  const dl0 = G.drawLoot; G.drawLoot = function () { const r = dl0.apply(this, arguments); if (on() && W.scout && W.scout.n > 0 && G.WARNFX) for (const p of SPAWN) G.WARNFX.mark(ctx, p[0], p[1], HH() * 0.8, HH() * 0.3, '255,200,120', true, '來襲', W.t); return r; };

  /* ============================ 介面：跟合戰同一套左下面板（兵／令／略／升，沒有「建」），上方一行戰況 ============================ */
  const BT = []; let TZ = null;
  const btn = (x, y, w, h, f) => { if (TZ) { x = TZ.x + (x - TZ.x) * TZ.z; y = TZ.y + (y - TZ.y) * TZ.z; w *= TZ.z; h *= TZ.z; } BT.push({ x, y, w, h, f }); };
  function panel(x, y, w, h) { if (G.UIV2 && G.UIV2.on) return G.UIV2.card(x, y, w, h); if (h <= 40) G.SUMI.both(x - 16, y - 4, w + 32, h + 8, 26); else G.SUMI.block(x - 5, y - 5, w + 10, h + 10); }
  /* 兵種頭像：從英靈兵待機圖裁上半身（圖示素材到之前先用） */
  function face(k, x, y, sz, a) { if (G.RGART && G.RGART.ico(k, x, y, sz, a)) return; const un = G.enemyUnit(UNIT[k].u); if (!un) return; const c = un.act.idle || un.act.walk; if (!c) return; const fr = c.f[0], im = un.imgs[fr[7] || 0]; if (!im) return;
    const sh = Math.min(fr[2], fr[3] * 0.48); ctx.save(); ctx.globalAlpha *= a; ctx.drawImage(im, fr[0] + fr[2] / 2 - sh / 2, fr[1], sh, sh, x, y, sz, sz); ctx.restore(); }
  const ORD = { atk: '前進', hold: '固守', camp: '回營', stone: '搶石' };
  function hud() { BT.length = 0; if (!on() || G.mode !== 'play' || (G.DLG && G.DLG.active())) return;
    /* 上方：營地血條＋靈氣，下面一行波數與符文石 */
    const fs = G.FS(), r = Math.max(0, W.camp.hp / W.camp.hpMax), T1 = (W.ph === 'wave' ? '第 ' + W.wave + '／10 波' : (W.wave ? '休息 ' : '布陣 ') + Math.ceil(W.T / 60) + ' 秒') + '　' + W.stones.map(s => (s.own > 0 ? '◆' : s.own < 0 ? '◇' : '・') + s.n).join(' '); ctx.font = `900 ${14 * fs}px ${G.FONT_S}`; const tw = ctx.measureText(T1).width + 20, MD = G.SUMI.mid(Math.max(236, tw), W.ph === 'wave' ? 46 : 12), cx = MD.cx, top = MD.top, bw = Math.max(80, Math.min(190, MD.w - 132));
    const hot = (W.camp.hT !== undefined && W.t - W.camp.hT < 300) || r < 0.3;   /* r3.447.0：營地沒被打就不顯示浮窗（靈氣在左下面板） */
    if (hot) { const x0 = cx - bw / 2 - 8; panel(x0 - 50, top, bw + 104, 26); G.txt('營地', x0 - 42, top + 14, 14, '#E8BB60', 'left', G.FONT_S, 900);
      ctx.fillStyle = 'rgba(255,240,208,.17)'; G.rr(x0, top + 9, bw, 8, 4); ctx.fill(); ctx.fillStyle = r > 0.5 ? '#5aa0e8' : r > 0.25 ? '#e3b24a' : '#D63C26'; G.rr(x0, top + 9, Math.max(8, bw * r), 8, 4); ctx.fill(); G.txt(Math.round(r * 100) + '%', x0 + bw + 44, top + 14, 14, '#FFF0D0', 'right', G.FONT_S, 900); }
    const y1 = top + (hot ? 32 : 1); G.SUMI.low(y1 + (W.ph !== 'wave' ? 62 : 26)); panel(cx - Math.min(MD.w - 20, tw) / 2, y1, Math.min(MD.w - 20, tw), 24); G.INKP.fit1(T1, cx, y1 + 13, Math.min(MD.w - 20, tw) - 8, 14, '#FFF0D0', 'center');
    if (W.ph !== 'wave') { const x = cx - 46, y = y1 + 34; G.SUMI.btn(x, y, 92, 26, W.wave ? '下一波' : '開戰', 1); btn(x, y, 92, 26, () => { W.T = 1; }); }
    /* 左下面板（收合時只剩一顆鍵） */
    const px = 8 + (G.SAFE.l || 0);
    if (W.fold) { const y = G.LH - 8 - (G.SAFE.b || 0) - 30; G.SUMI.btn(px, y, 96, 30, '▲ 英靈軍'); btn(px, y, 96, 30, () => { W.fold = 0; }); return; }
    const tab = W.tab, PW = 330, PH = 158, Z = Math.min(0.86, Math.max(0.74, G.LW * 0.32 / 304)), py = G.LH - 8 - (G.SAFE.b || 0) - PH * Z;
    G.SUMI.block(px - 6, py - 7, PW * Z + 12, PH * Z + 12); ctx.save(); ctx.translate(px, py); ctx.scale(Z, Z); ctx.translate(-px, -py); TZ = { x: px, y: py, z: Z };
    try {
      btn(px, py, PW, PH, () => {});
      { const x = px + PW - 26, y = py - 14; G.SUMI.btn(x, y, 24, 20, '▼'); btn(x, y, 24, 20, () => { W.fold = 1; }); }
      const TW = 52, TH = (PH - 8) / 4;
      [['u', '出兵'], ['o', '號令'], ['s', '軍略'], ['g', '升級']].forEach(([k, n], j) => { const x = px + 4, y = py + 4 + j * TH, onT = tab === k;
        if (onT) G.SUMI.red(x - 3, y - 1, TW + 8, TH - 1); G.txt(n, x + TW / 2 + 1, y + (TH - 3) / 2 + 1, 17, onT ? '#FFF0D0' : '#CDBFA2', 'center', G.FONT_S, 900); btn(x, y, TW, TH - 3, () => { W.tab = k; }); });
      const cx0 = px + TW + 10, cw = PW - TW - 16, sz = 40, r0 = py + 26, rowH = 64;
      G.txt('英靈', cx0 + 6, py + 11, 13, '#CDBFA2', 'left', G.FONT_S, 800); G.txt(W.units.filter(u => u.hp > 0).length + '／18', cx0 + 6 + 31 * fs, py + 11, 14, '#FFF0D0', 'left', G.FONT_S, 900); const rx = cx0 + 6 + 104 * fs; G.txt('靈氣', rx, py + 11, 13, '#CDBFA2', 'left', G.FONT_S, 800); G.txt('' + Math.floor(W.sp), rx + 31 * fs, py + 11, 14, '#9FD8FF', 'left', G.FONT_S, 900); ctx.fillStyle = 'rgba(232,187,96,.35)'; ctx.fillRect(cx0, py + 22, cw, 1);
      const cell = (cols, i) => { const c = cw / cols; return [cx0 + c * (i % cols) + c / 2 - sz / 2, r0 + Math.floor(i / cols) * rowH]; };
      const disc = (x, y, ok, hot, up) => { ctx.fillStyle = hot ? 'rgba(150,30,18,.95)' : up && ok ? 'rgba(40,60,90,.9)' : 'rgba(18,14,20,.85)'; ctx.beginPath(); ctx.arc(x + sz / 2, y + sz / 2, sz / 2, 0, 6.283); ctx.fill(); };
      const ring = (x, y, ok, col) => { ctx.strokeStyle = ok ? (col || 'rgba(227,194,122,.85)') : 'rgba(227,194,122,.3)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x + sz / 2, y + sz / 2, sz / 2, 0, 6.283); ctx.stroke(); };
      const glyph = (x, y, t, label, ok, hot, cd, cdMax, f, col) => { disc(x, y, ok, hot); const ik = t[0] === '@' ? t.slice(1).split('|') : null; if (ik) t = ik[1]; if (!(ik && G.RGART && G.RGART.ico(ik[0], x + 3, y + 3, sz - 6, ok ? 1 : 0.45))) G.txt(t, x + sz / 2, y + sz / 2 + 1, t.length > 2 ? 12 : 17, ok ? (col || '#f3e8d2') : '#8a7f74', 'center', G.FONT_S, 900);
        if (cd > 0) { ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.moveTo(x + sz / 2, y + sz / 2); ctx.arc(x + sz / 2, y + sz / 2, sz / 2, -Math.PI / 2, -Math.PI / 2 + 6.283 * Math.min(1, cd / cdMax)); ctx.fill(); ctx.restore(); G.txt(Math.ceil(cd / 60) + '', x + sz / 2, y + sz / 2 + 1, 12, '#fff', 'center', G.FONT, 900); }
        ring(x, y, ok || hot); G.txt(label, x + sz / 2, y + sz + 9, 10, ok || hot ? '#f3d98a' : '#a07a6a', 'center', G.FONT, 800); if (f) btn(x, y, sz, sz, f); };
      const unitCell = (k, x, y, up) => { const U = UNIT[k], ul = W.ulv[k] || 1, uc = UPC * ul, ok = up ? ul < ULV && W.sp >= uc : W.sp >= U.cost, cnt = W.units.filter(u => u.k === k && u.hp > 0).length;
        disc(x, y, ok, false, up); ctx.save(); ctx.beginPath(); ctx.arc(x + sz / 2, y + sz / 2, sz / 2 - 3, 0, 6.283); ctx.clip(); face(k, x + 3, y + 3, sz - 6, ok ? 1 : 0.4); ctx.restore(); ring(x, y, ok, up ? 'rgba(140,200,255,.9)' : null);
        if (ul > 1) { ctx.fillStyle = 'rgba(30,60,110,.95)'; G.rr(x + sz - 12, y - 5, 22, 14, 7); ctx.fill(); G.txt('+' + (ul - 1), x + sz - 1, y + 2, 9, '#cfe6ff', 'center', G.FONT, 900); }
        if (!up && cnt) { ctx.fillStyle = 'rgba(20,20,24,.9)'; G.rr(x - 8, y - 5, 20, 14, 7); ctx.fill(); G.txt('' + cnt, x + 2, y + 2, 9, '#e8f0ff', 'center', G.FONT, 900); }
        const nm = U.n.replace('英靈', '').replace('狼皮', '');
        G.txt(up ? nm + (ul >= ULV ? ' 滿' : ' ▲' + uc) : nm + ' ' + U.cost, x + sz / 2, y + sz + 9, 10, up ? (ok ? '#9fd0ff' : '#6f8aa0') : ok ? '#f3d98a' : '#a07a6a', 'center', G.FONT, 800);
        btn(x, y, sz, sz, () => up ? upgrade(k) : dispatch(k)); };
      if (tab === 'u') UK.forEach((k, j) => { const [x, y] = cell(3, j); unitCell(k, x, y, false); });
      else if (tab === 'g') { [['hp', 'ᛟ', '營地'], ['heal', 'ᚲ', '營火']].forEach(([k, g, n], j) => { const L = W.cu[k] || 1, c = 120 * L, [x, y] = cell(4, j); glyph(x, y, g, n + (L >= 5 ? ' 滿' : ' ▲' + c), L < 5 && W.sp >= c, false, 0, 1, () => campUp(k), '#ffd28a'); });
        UK.forEach((k, j) => { const [x, y] = cell(4, 2 + j); unitCell(k, x, y, true); }); }
      else if (tab === 'o') { const sqs = []; for (const u of W.units) if (u.hp > 0 && u.sq && !sqs.includes(u.sq)) sqs.push(u.sq); if (W.sel && !sqs.includes(W.sel)) W.sel = null;
        const sq = W.sel, cur = sq ? sq.ord : W.ordAll, cst = sq ? sq.stone : W.stAll, P = i => cell(4, i);
        glyph(...P(0), sq ? UNIT[sq.k].n.replace('英靈', '').replace('狼皮', '').slice(0, 2) + sq.i : '全軍', '對象 ▸', true, false, 0, 1, () => { const i = sqs.indexOf(W.sel); W.sel = i + 1 < sqs.length ? sqs[i + 1] : null; });
        glyph(...P(1), '進', '前進', true, cur === 'atk', 0, 1, () => command('atk'));
        glyph(...P(2), '守', '固守', true, cur === 'hold', 0, 1, () => command('hold'));
        glyph(...P(3), '營', '回營', true, cur === 'camp', 0, 1, () => command('camp'));
        W.stones.forEach((s, j) => glyph(...P(4 + j), s.g, '搶' + s.d, true, cur === 'stone' && cst === s.k, 0, 1, () => command('stone', s.k), s.own > 0 ? '#9fd0ff' : s.own < 0 ? '#ff9a80' : null));
        G.txt(sq ? ORD[sq.ord] : '', cx0 + cw - 2, py + 11, 12, '#E8BB60', 'right', G.FONT_S, 900); }
      else if (tab === 's') { const RG = ['ᚦ', 'ᛉ', 'ᚢ', 'ᚹ', 'ᛁ', 'ᚨ']; TAC.forEach((t, j) => { const [x, y] = cell(4, j), left = Math.max(0, (W.tcd[t[0]] || 0) - W.t); glyph(x, y, '@t_' + t[0] + '|' + RG[j], t[1].length > 4 ? t[1].slice(0, 4) : t[1], left <= 0, false, left, t[3] * 60, () => tactic(t[0]), '#ffe0a0'); }); }
    } finally { TZ = null; ctx.restore(); } }
  const ud0 = G.UI.draw.bind(G.UI); G.UI.draw = function () { ud0(); hud(); };
  (function hkT() { const PY = G.PARTY; if (!PY || !PY.tap) return setTimeout(hkT, 80); const tp0 = PY.tap; PY.tap = function (p) { if (on()) for (let i = BT.length - 1; i >= 0; i--) { const b = BT[i]; if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { b.f(); return true; } } return tp0.apply(this, arguments); }; })();

  G.RGWAR = { start, on, finish, dispatch: (k, free) => dispatch(k, free), upgrade: k => upgrade(k), mine: k => mine(k), theirs: k => theirs(k), uHp: k => uHp(k), uAtk: k => uAtk(k), CAL, TIER, W: () => W, UNIT, TAC, BT: () => BT };
})();
