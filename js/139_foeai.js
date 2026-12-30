/* ==========================================================================
 * 神諭之地 重製版 — 139_foeai.js
 * Version : r3.875.0  (2026-12-31)　所有地圖屋簷滴水、室內不再下雨；攻寨守軍看到人就動；道場升段改成只看任務（新增 8 件）、第一次見面重做、劍豪來訪有事做；稱呼修正；怪物分配、第 5 章鬼王加大；河岸町小路
 * 舊版    : r3.848.0  (2026-12-26)　身法改 8 系 27 招、身法天賦 7 項重做、劍聖判定補上；第一章加 5 種小型怪與等級調整；33 段任務開場；修幻步三閃飛到地圖邊、招式衝出邊界、合戰大將不下令
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.841.0  (2026-12-25)　出怪改成隨機組合（每章 5～6 組、不連續重複）；第一章擊退赤鬼真的出赤鬼；鐵藏不再混在小怪裡；兩岸城橋未修好前橋上沒有人；外傳士兵會攻擊；白丸守門減傷恢復
 * 舊版    : r3.838.0  (2026-12-24)　劇情模式特效全面換新：頭目 98、劍豪對決、龍篇、夥伴 8、一般妖怪改用天下爭霸同一套特效；裝備技 29 招照說明修正效果並換新特效；裝備技頁補說明、圖示、強度
 * 舊版    : r3.832.0  (2026-12-23)　戰鬥成長改制（裝備點數、會心、修練、武技係數）；白丸護衛改頭目減傷；困難以上舊章節敵人跟上主角等級；傷害數字重新設計；圖鑑補齊外傳與守護之龍；四套舊外觀換 400px
 * 變更    : r3.111.0 新增。敵人等級與招式（企劃：每類至少 2 招，預警沿用頭目素材）。
 *           1. 等級：困難以上 敵人 Lv＝地圖等級＋主角等級＋難度加成（困難 +5／修羅 +15／無間 +30），頭目同。輕鬆／普通維持地圖等級。
 *              呼叫端已帶高等級（≥ 主角＋加成，例如召喚、分裂）就不再加，避免一代一代往上疊。
 *           2. 第 1 章：W_R01_03／04／07 改 Lv3／5／7，鎌鼬頭目 Lv9；敵人清單加入赤鬼、木靈、狒狒（突擊）、山姥（術士）。
 *              各章補齊：第 2 章加山賊弓手、短刀山賊改突擊；第 5 章轆轤首改術士；第 6 章加犬神；第 7 章加影弓；
 *              第 8 章野武士改突擊；第 9 章蜘蛛兵改突擊；第 10 章磯女改術士；第 11 章醜女改突擊；出雲副本加犬神。
 *           3. 預警：一般近戰原本的紅色外框橢圓改成頭目同款（x2_boss 的 fx_warn_target／circle／line＋由內往外填色）。
 *              顏色：物理紅、法術紫、重擊橘；精英預警時間 ×0.8、第 2 招冷卻 ×0.5。
 *           4. 招式（r3.111：群聚／雜兵／突擊／遠程／術士；重甲／巨體 r3.112）
 *              群聚　撲咬（原近戰）｜圍攻：附近同伴一起撲向主角腳下（小圈 0.5 秒）
 *              雜兵　砍擊（原近戰）｜踏步斬：往前短直線（0.6 秒）
 *              突擊　衝刺：直線約 4 個身高（0.6 秒）｜迴身斬：衝過頭折返再衝一次（0.4 秒，精英必接）
 *              遠程　單發：細直線預警（0.4 秒）＋箭｜拋射：主角周圍 3 個小圈（1.0 秒）
 *              術士　法球：紫色細直線（0.8 秒）後慢速追蹤（精英 3 顆）｜地爆：主角腳下紫色中圈（0.9 秒）
 *              術士會保持 2.8～5.5 個身高的距離（不瞬移），貼身時才用原本近戰。
 *           5. 妖怪村入口：完成「鎌鼬的巡山」、聽到搬村消息（flags.yv_c1_b_patrol）後才出現在兩岸城。
 *           ・效能：招式只在出手時建立物件；預警／法球各自一份清單，換圖清空。
 * 依賴    : 03_actors（spawnOni／oniStep／hurtHero／drawOni）、131_foes（FOES.CL／_fc）、26_boss（BOSS.tinted、start）、73_diff（GDIFF.i）、86_fx2（VX.x2）、52_hub。
 * ========================================================================== */
'use strict';
(function () {
  let H = G.H; const SC = G.SC, HH = () => G.HERO_H, S = y => SC.depth(y), rnd = (a, b) => a + Math.random() * (b - a), F = () => G.SAVE.data.flags, TK = 1000 / 60;
  const gi = () => (G.GDIFF && G.GDIFF.i ? G.GDIFF.i() : 1), hlv = () => (G.RPG && G.RPG.effLv ? G.RPG.effLv() : (G.RPG && G.RPG.d() && G.RPG.d().lv) || 1);   /* r3.268.0：敵人看有效等級（含巔峰） */
  /* ======================= 1. 等級 ======================= */
  const ADD = [0, 0, 2, 6, 12], on = () => gi() >= 2;   /* r3.222.0：困難以上敵人等級加成 +5／+15／+30 → +2／+6／+12（打不動） */
  /* 呼叫端帶的等級：接近地圖等級（±10）＝以地圖為基準 → 加主角＋難度；已經 ≥ 主角＋難度−6（召喚、分裂、頭目小兵）＝已換算過 → 不再加 */
  /* r3.119.0：轉生輪次加成 rb（第二輪 +20／三 +50／四 +75／五以後 +100），加在地圖等級上，且敵人不低於主角（輕鬆／普通也適用） */
  function lvOf(lv) { const rb = (G.REBIRTH && G.REBIRTH.bonus()) || 0, m0 = (SC.def && SC.def.lv) || 1, m = m0 + rb, a = ADD[gi()] || 0, h = hlv(); if (G.TRAIN && G.TRAIN.on) return lv || m0;
    if (G.BAL && G.BAL.chap(SC.id)) return lv || m0;   /* r3.469.0：主線、外傳地圖改用章節等級（284：底線／固定、轉生、難度倍率都已算進地圖等級），不再跟主角＋難度加等級 */
    if (lv) { if (Math.abs(lv - m0) <= 10) lv += rb; else if (lv >= h + a - 6 + rb) return lv; else lv += rb; }
    const b = lv || m; if (!on()) return rb ? Math.max(b, h) : b; return MODE.max ? Math.max(b, h) + a : b + h + a; }
  const MODE = { max: 1 };   /* r3.112.0：使用者同意改「取地圖與主角較高者＋難度」；max:0＝舊的三者相加 */
  (function hkS() { if (!G.spawnOni || !G.FOES) return setTimeout(hkS, 50); const sp0 = G.spawnOni; G.spawnOni = function (x, y, delay, lv, type, ...rest) { return sp0.call(this, x, y, delay, lvOf(lv), type, ...rest); }; })();
  (function hkB() { const B = G.BOSS; if (!B || !B.start) return setTimeout(hkB, 50); const bs0 = B.start; B.start = function (id, o) { o = Object.assign({}, o || {});
      if (id === 'kama' && !o.lv) o.lv = 9; if (G.BAL && G.BAL.chap(SC.id)) { o.lv = G.BAL.bossLv(SC.id); return bs0.call(this, id, o); }   /* r3.469.0：主線、外傳頭目＝章固定＋5（含轉生、難度倍率） */
      if (on() || (G.REBIRTH && G.REBIRTH.bonus())) o.lv = lvOf(o.lv || (SC.def.lv || 1) + 2); return bs0.call(this, id, o); }; })();
  /* ======================= 2. 第 1 章等級、各章敵人清單 ======================= */
  const C1 = { W_R01_03: 3, W_R01_04: 5, W_R01_07: 7 }, ADDD = { IZUMO: ['inugami'] };
  const RECL = { bandit_knife: 'assault', rokuro: 'spirit', nobushi: 'assault', kumohei: 'assault', isoonna: 'spirit', shikome: 'assault', hihi: 'assault', yamauba: 'spirit', kodama: 'swarm' };
  /* 出怪組合：每章好幾組，每張圖每次進去抽一組（離開後重抽，不連續同一組）；一組只有 3 種，載入也比較快。
   *  前面的字：a／b／c＝第 1 章第一張／第二張／後面幾張（由小到大）；h＝人類（祕境不出）；d＝守護之龍結束後才會出現 */
  const SETS = {   /* r3.875.0：每一種最多出現在 3 章；以前只在副本或完全沒有的（天狗、雪女、白鎧鬼、四種雷神）排進來 */
    1: ['a karakasa chochin tesso', 'a kogumo gaki onichochin', 'a hitotsume onichochin gaki', 'a kodama kogumo kitsunebi', 'a kinkasa akachochin tesso',   /* r3.848.0：a（第一張圖）只出小型；b 重甲、巨體拿掉，一組裡最多一種中型；加入 5 種小型：鐵鼠、狐火、青狐火、鬼提燈、金唐傘 */
      'b bamboo yamauba kogumo', 'b baketanuki tesso tsurube_otoshi', 'b yamawaro kitsunebi_ao hitotsume', 'b kodama bamboo akakappa', 'b rokuro kinkasa onichochin', 'b kitsunebi kitsunebi_ao tesso',
      'c akaoni kioni midorioni', 'c hihi yamauba yamawaro', 'c kurooni onihei gaki', 'c tsurube_otoshi bamboo amanojaku', 'c ippon_datara baketanuki shirooni', 'd fuka_kikori kyocho fuka_kaji'],
    2: ['aokappa akakappa nozuchi', 'banditanuki chadanuki hitotsume', 'h sanzoku bandit_knife bandit_archer', 'nopperabo nopperabo_f chochin', 'konaki_jiji karakasa baku', 'd fuka_ryoshi fuka_ashigaru kyocho'],
    3: ['kitsunebi kitsunebi_ao yokyubi', 'kijo onryo shikigami', 'nekomata mikoshi_nyudo kudagitsune', 'nekomata futakuchi_onna akachochin', 'biwa_bokuboku baketanuki kitsunebi_ao', 'd yoko_tora fuka_kikori kyocho'],
    4: ['enemy_raiju muraiju naruikazuchi', 'kanakuma yamawaro fushiikazuchi', 'h bandit_axe sanzoku bandit_archer', 'nopperabo nopperabo_f amanojaku', 'nue sakuikazuchi wakaikazuchi', 'ippon_datara yamauba onichochin', 'oikazuchi kuroikazuchi muraiju', 'hoikazuchi tsuchiikazuchi enemy_raiju', 'd yoko_tora fuka_kaji fuka_sohei'],
    5: ['kasha onichochin yoioni', 'hitotsume rokuro futakuchi_onna', 'tesso sunakake_baba kioni', 'wanyudo kasha akachochin', 'shirooni akaoni midorioni', 'd fuka_kaji fuka_ashigaru kyocho'],
    6: ['komaishi nurikabe shikigami', 'h kagemiko kuroonmyo sohei', 'yukionna yuki_doji satori', 'enemy_karasu tengu aotengu', 'itsumade inugami ittan', 'mikoshi_nyudo satori inugami', 'd fuka_sohei yoko_tora fuka_ashigaru'],
    7: ['kinkasa ittan kudagitsune', 'h kunoichi ninja kageshinobi', 'h kageyumi akashinobi kunoichi', 'hone_onna oboroguruma aoonryo', 'hannya hone_onna shikigami', 'domeki rokuro kinkasa', 'd fuka_ashigaru fuka_kaji fuka_ryoshi'],
    8: ['h bandit_archer bandit_leader sanzoku', 'h nobushi yaribushi ashigun', 'h sohei yaribushi nobushi', 'domeki tsurube_otoshi konaki_jiji', 'gashadokuro fuhai hone_onna', 'hihi yamawaro kyokotsu', 'yoioni shirooni onihei', 'd fuka_sohei fuka_kikori yoko_tora'],
    9: ['jorogumo kumohei kogumo', 'kijo ubume onryo', 'nure_onna omukade kumohei', 'akahannya aoonryo kijo', 'bamboo omukade kogumo', 'biwa_bokuboku nekomata sunakake_baba', 'd fuka_kikori yoko_tora kyocho'],
    10: ['umibozu isoonna enemy_ningyo', 'wani aokappa tenaga_ashinaga', 'mizuchi oogama nure_onna', 'ushioni isoonna wani', 'maikubi akakappa enemy_ningyo', 'd fuka_ryoshi fuka_ashigaru maikubi'],
    11: ['skel skelgun skelred', 'yomigun shikome chionryo', 'aoandon gaki aoonryo', 'fuhai gashadokuro skel', 'itsumade shikome gaki', 'kyokotsu hone_onna aoandon', 'd fuka_ashigaru fuka_sohei yomigun'],
    12: ['h doma_spear_soldier doma_shield_soldier doma_archer', 'h doma_ritualist doma_spear_soldier kuroonmyo', 'h kagemusha taisho doma_archer', 'baku kudagitsune onimiko', 'akahannya wanyudo biwa_bokuboku', 'kintengu shirokarasu karasugun', 'd fuka_sohei fuka_ashigaru yoko_tora'] };
  for (const c in SETS) SETS[c] = SETS[c].map(l => { const w = l.split(' '), f = w[0].length === 1 ? w.shift() : ''; return { f, t: w }; });
  const chM = id => { const m = /^(?:W_R|E)(\d\d)_/.exec(id || ''); return m ? +m[1] : 0; }, TIER = { W_R01_02: 'a', W_R01_03: 'a', W_R01_04: 'b' };
  function setsOf(id) { const c = chM(id), D = G.D.scenes[id] || {}, tr = c === 1 ? (TIER[id] || (/^E/.test(id) ? 'b' : 'c')) : ''; return (SETS[c] || []).filter(q => q.t.every(t => G.ENEMY_IDX[t]) && !(q.f === 'h' && D.hidden) && (q.f === 'd' || c !== 1 || q.f === tr)); }
  function roll(id) { const d = G.D.scenes[id]; if (!d || d.safe || !SETS[chM(id)] || !(C1[id] || (d.foes && d.foes.length))) return; const all = setsOf(id), L = all.filter(q => q.f !== 'd' || F().dr_done); if (!L.length) return;
    const N = L.filter(q => q !== d._fset), q = (N.length ? N : L)[Math.floor(Math.random() * (N.length || L.length))]; d._fset = q; d.foes = q.t.slice(); d.foesAll = [...new Set([].concat(...all.map(o => o.t)))];
    const mt = G.WORLD && G.WORLD.meta && G.WORLD.meta[id]; if (mt) mt.foes = d.foes; d._ready = false; }   /* _ready＝false：下次進圖先把這組的圖載好 */
  G.FOESET = { roll, sets: setsOf };
  function patch() { const D = G.D && G.D.scenes; if (!D || !G.FOES || !G.ENEMY_IDX) return false; for (const t in RECL) G.FOES.CL[t] = RECL[t];
    for (const id in C1) if (D[id]) D[id].lv = C1[id];
    const meta = (G.WORLD && G.WORLD.meta) || {};
    for (const id in D) { const d = D[id]; if (chM(id)) continue; const dg = /^D_([A-Z]+)_/.exec(id), add = dg ? ADDD[dg[1]] : null; if (!add || !d.foes) continue;
      for (const t of add) if (!d.foes.includes(t)) d.foes.push(t); if (meta[id] && meta[id].foes && meta[id].foes !== d.foes) for (const t of add) if (!meta[id].foes.includes(t)) meta[id].foes.push(t); }
    return true; }
  (function hkP() { if (!G.WORLD || !G.WORLD.ready || !G.ENEMY_IDX || !G.D || !G.D.scenes || !G.D.scenes.W_R02_01) return setTimeout(hkP, 200); patch();
    let n = 0; const all = () => { for (const id in G.D.scenes) if (!G.D.scenes[id]._fset && id !== SC.id) roll(id); if (++n < 20) setTimeout(all, 500); }; all(); })();   /* 探索圖比較晚才建好，前 10 秒補抽 */
  /* 換圖：離開的那張重抽；第 1 章三張圖不在 world.json（進圖不會等載圖），隔壁先載好 */
  (function hkE() { if (!G.STORY || !G.STORY.onEnter) return setTimeout(hkE, 60); const en0 = G.STORY.onEnter.bind(G.STORY); let last = null; G.STORY.onEnter = function (id) { W.length = 0; ORB.length = 0; const d = G.D.scenes[id];
      if (last && last !== id) roll(last); last = id; const ld = L => { if (L && G.ASSET && G.ASSET.enemies) Promise.resolve(G.ASSET.enemies(L)).catch(() => 0); };
      if (C1[id] && d) { d.lv = C1[id]; ld(d.foes); }
      for (const p of (d && d.portals) || []) if (C1[p.to] && G.D.scenes[p.to]) ld(G.D.scenes[p.to].foes);
      return en0(id); }; })();
  /* ======================= 3. 預警（頭目同款） ======================= */
  const W = [], ORB = [], RED = '230,60,40', MAG = '170,90,255', HEV = '255,150,40';
  const lane = (e, x0, y0, x1, y1, w, life, col) => { const t = { k: 'lane', e, x0, y0, x1, y1, w, t: 0, life, col: col || RED, hid: H !== G.H }; W.push(t); return t; };   /* hid：這招瞄的不是主角（夥伴）→ 不畫 */
  const circ = (e, x, y, r, life, col) => { const t = { k: 'circle', e, x, y, r, t: 0, life, col: col || RED, hid: H !== G.H }; W.push(t); return t; };
  function art(u, n, fi, col, x, y, sx, sy, rot, a) { const T = G.BOSS && G.BOSS.tinted; if (!T) return; const [c, fr] = T(u, n, fi, col), ctx = G.ctx; ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.scale(sx, sy); ctx.drawImage(c, -fr[4], -fr[5]); ctx.restore(); }
  function drawWarn(t, u) { const ctx = G.ctx, q = Math.min(1, t.t / t.life), pul = (0.3 + 0.5 * Math.max(0, (q - 0.65) / 0.35)) * (0.85 + 0.15 * Math.sin(t.t * 0.35));   /* r3.145.0：預警調淡，出手前 35% 才變亮 */
    if (t.k === 'lane') { const ang = Math.atan2(t.y1 - t.y0, t.x1 - t.x0), L = Math.hypot(t.x1 - t.x0, t.y1 - t.y0), bh = t.w * 0.6;
      if (u) art(u, 'fx_warn_line', 0, t.col, (t.x0 + t.x1) / 2, (t.y0 + t.y1) / 2, L / 610, bh / 88, ang, pul * (t._vis || 0) * (G.WARNFX ? G.WARNFX.pulse(t) : 1)); return; }
    if (!u) return; const pv = pul * (t._vis || 0) * (G.WARNFX ? G.WARNFX.pulse(t) : 1); if (t.r <= HH() * 0.8) { const fi = Math.min(3, Math.floor(q / 0.35 * 4)), k = 2 * t.r / 80; art(u, 'fx_warn_target', fi, t.col, t.x, t.y, k, k * 0.42, 0, pv); }
    else { const k = 2 * t.r / 300; art(u, 'fx_warn_circle', 0, t.col, t.x, t.y, k, k * 0.42, 0, pv); } }
  /* r3.198.0：地面預警減量——
   * A 普通攻擊（近戰、遠程單發）不畫地面，改成怪物身上起手閃光＋紅色氣焰（越接近出手越亮，出手前再閃一次）；
   * B 招式預警在出手前 45% 才出現（原本一起手就畫）；
   * C 同色預警疊在一起時合成一塊，不再越疊越深；
   * D 底色改成很淡，只有出手前一瞬間才填亮，平常以邊框圖為主。 */
  const SHOW = 0.2;
  function halo(t) { const e = t.e; if (!e || e.hp <= 0 || e.st !== 'atk') return; const WF = G.WARNFX; if (WF && WF.on()) { e._wr = { t: G.t, q: Math.min(1, t.t / t.life), left: t.life - t.t }; return; }   /* r3.359.0：WebGL 時改輪廓邊緣光（221） */ const ctx = G.ctx, q = Math.min(1, t.t / t.life), k = HH() * S(e.y) * Math.min(1.8, e.ratio || 1), x = e.x + e.face * k * 0.12, y = e.y - k * 0.55, R = k * 0.58, a = 0.05 + 0.24 * q * q;   /* 氣焰縮小、調淡：一群怪同時起手時不會連成一片紅霧 */
    const g = ctx.createRadialGradient(x, y, R * 0.15, x, y, R); g.addColorStop(0, `rgba(255,96,56,${a})`); g.addColorStop(0.6, `rgba(230,50,36,${a * 0.55})`); g.addColorStop(1, 'rgba(230,50,36,0)'); ctx.save(); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, R * 0.8, R, 0, 0, 6.283); ctx.fill(); ctx.restore();
    const late = t.life > 18 && t.t >= t.life - 10; if ((!t._g1 || (late && !t._g2)) && G.KF && G.KF.use) { if (late) t._g2 = 1; t._g1 = 1; try { G.KF.use('ember', () => G.KF.glint(e.x + e.face * k * 0.3, e.y, 0.8 * Math.min(1.8, e.ratio || 1), late ? 0.5 : 0.34, late ? 10 : 12)); } catch (x2) {} } }
  function drawAll(u) { const ctx = G.ctx, GP = {}, DL = [];
    for (const t of W) { if (t.hid) { t._vis = 0; continue; } if (t.basic) { halo(t); continue; } const q = Math.min(1, t.t / t.life); t._vis = 0; const t0 = Math.min(t.life * SHOW, Math.max(0, t.life - 34)); if (t.t < t0) continue; const vis = Math.min(1, (t.t - t0 + 1) / 4),   /* r3.213.0：預警提早出現（起手 20% 後就畫，且至少留約 0.55 秒可見）——上一版出手前 45% 才出現，短招只剩 0.25 秒，來不及反應 */ fin = t.life - t.t <= 5; t._vis = vis;
      /* r3.359.0：底色交給 221（同色合成一塊、WebGL 時畫在腳下）＋由內往外的進度層 */
      const WF = G.WARNFX, ab = vis * (fin ? 0.2 : u ? 0.06 : 0.12), pq = WF ? WF.prog(q) : q, ap = vis * (fin ? 0.3 : 0.14);
      if (WF && WF.draw) { t._v = vis; DL.push(t); continue; }   /* r3.594.0：交給統一畫法 */
      if (WF) { if (t.k === 'lane') { WF.lane(t.col, 0, ab, t.x0, t.y0, t.x1, t.y1, t.w * 0.3); WF.lane(t.col, 1, ap, t.x0, t.y0, t.x0 + (t.x1 - t.x0) * pq, t.y0 + (t.y1 - t.y0) * pq, t.w * 0.3); }
        else { WF.ell(t.col, 0, ab, t.x, t.y, t.r, t.r * 0.42); WF.ell(t.col, 1, ap, t.x, t.y, t.r * pq, t.r * 0.42 * pq); } continue; }
      const g = GP[t.col] || (GP[t.col] = { p: new Path2D(), a: 0 }); g.a = Math.max(g.a, vis * (fin ? 0.26 : u ? 0.06 : 0.12));
      if (t.k === 'lane') { const dx = t.x1 - t.x0, dy = t.y1 - t.y0, L = Math.hypot(dx, dy) || 1, h = t.w * 0.3, ux = dx / L, uy = dy / L, nx = -uy * h, ny = ux * h; g.p.moveTo(t.x0 - nx, t.y0 - ny); g.p.lineTo(t.x1 - nx, t.y1 - ny); g.p.lineTo(t.x1 + nx, t.y1 + ny); g.p.lineTo(t.x0 + nx, t.y0 + ny); g.p.closePath(); }
      else { g.p.moveTo(t.x + t.r, t.y); g.p.ellipse(t.x, t.y, t.r, t.r * 0.42, 0, 0, 6.283); g.p.closePath(); } }
    if (DL.length) { G.WARNFX.draw(ctx, DL); return; }
    if (G.WARNFX) G.WARNFX.flush(ctx);
    for (const c in GP) { ctx.save(); ctx.fillStyle = `rgba(${c},${GP[c].a.toFixed(3)})`; ctx.fill(GP[c].p, 'nonzero'); ctx.restore(); }
    for (const t of W) if (!t.basic && t._vis > 0) drawWarn(t, u); }

  /* ======================= 4. 招式 ======================= */
  const dist = e => Math.hypot(H.x - e.x, (H.y - e.y) * 1.6) / (HH() * S(e.y));
  const el = e => !!e.elite, wk = (e, f) => Math.max(20, Math.round(f * 0.72 * (el(e) ? 0.7 : 1))), cd2 = (e, f) => Math.round(f * 0.75 * (el(e) ? 0.5 : 1) * (e._fc === 'spirit' ? 0.8 : 1));   /* r3.564：招式前搖 ×0.72（最少 20 格）、招式冷卻 ×0.75；外傳怪（對馬、吸血鬼、希臘）也用 wk */   /* r3.450.0：術士招式冷卻 ×0.8 */
  const inLaneAt = (hx, hy, x0, y0, x1, y1, w) => { const dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((hx - x0) * dx + (hy - y0) * dy) / L2)), px = x0 + dx * u, py = y0 + dy * u; return Math.abs(hx - px) < w * 0.5 && Math.abs(hy - py) < Math.max(18, w * 0.35); };
  const inCircAt = (hx, hy, x, y, r) => Math.hypot(hx - x, (hy - y) / 0.42) < r;
  /* r3.720.0：閃避中，原位置會被打到而現在位置躲開 → 通知完美判定 */
  const dodgeO = () => { const a = G.H.act; return H === G.H && a && a.kind === 'dodge' && a.ox != null ? a : null; };
  const inLane = (x0, y0, x1, y1, w) => { const r = inLaneAt(H.x, H.y, x0, y0, x1, y1, w); if (!r) { const a = dodgeO(); if (a && G.FOEHIT && inLaneAt(a.ox, a.oy, x0, y0, x1, y1, w)) G.FOEHIT(null); } return r; };
  const inCirc = (x, y, r) => { const q = inCircAt(H.x, H.y, x, y, r); if (!q) { const a = dodgeO(); if (a && G.FOEHIT && inCircAt(a.ox, a.oy, x, y, r)) G.FOEHIT(null); } return q; };
  /* r3.221.0：kb＝擊退（身高倍數）；ox,oy＝從哪裡推開（預設敵人位置）；dir＝固定方向（衝刺） */
  const hurt = (e, m, kb, ox, oy, dir) => { if (H.hp <= 0) return; if (H !== G.H) { if (G.PARTY && G.PARTY.hurt) G.PARTY.hurt(H, e.atk * m, e.x, e); if (kb && G.knockAlly) G.knockAlly(H, ox === undefined ? e.x : ox, oy === undefined ? e.y : oy, kb, 0); return; }   /* r3.289.0：被嘲諷時招式打夥伴 */ const hp0 = H.hp; G.hurtHero(e.atk * m, e.x); if (kb && H.hp < hp0 && G.knockHero) G.knockHero(ox === undefined ? e.x : ox, oy === undefined ? e.y : oy, kb, dir); };
  const dust = (x, y) => G.FX.push({ k: 'dust', x, y, t: 0, life: 20 });
  function begin(e, k, Wf, o) { e.mv = Object.assign({ k, t: 0, W: Wf }, o || {}); e.st = 'atk'; e.t = 0; e.atkHit = true; e.hm = Wf * TK; e.hold = 200; e.atkMs = Math.max(500, Wf * TK / 0.48); if (Math.abs(H.x - e.x) > 4) e.face = Math.sign(H.x - e.x); e._atkA = Math.atan2(H.y - e.y, H.x - e.x); }   /* r3.266.1：出招當下鎖定方向，特效照這個方向畫 */
  function finish(e) { const m = e.mv; e.mv = null; for (const t of W) if (t.e === e) t.t = t.life; if (e.st === 'atk') { e.st = 'walk'; e.t = 0; } e.cd = (32 + Math.random() * 26) * (e._cit || 1); return m; }   /* r3.564：50～90 → 32～58 格 */
  const walkTo = (e, x, y) => { if (SC.walkable(x, y)) { e.x = x; e.y = y; return true; } return false; };
  /* r3.289.0：突進改成「從目前位置往路線上的點走，每格最多走 v」——原本直接把位置設到路線上，被擠開或卡一下之後會瞬間跳回來（一格跳 40 多 px） */
  const glide = (e, m, x, y, L, n) => { const v = m.v || (m.v = Math.max(1.2, L / n * 1.15)), dx = x - e.x, dy = y - e.y, d = Math.hypot(dx, dy); if (d < 0.5) return true; const s = Math.min(d, v); return walkTo(e, e.x + dx / d * s, e.y + dy / d * s); };
  /* 招式表：pick(e,d) 回傳是否開始 */
  const NF = (d, y, f) => Math.max(10, Math.round(d / (2.75 * Math.min(f, f >= 1.3 ? 0.9 : 0.8) * S(y))));   /* r3.289.0：突進類一律主角跑速 ×0.8（巨體衝撞 ×0.9） */   /* r3.127.2：位移格數（主角跑速約 2.75×深度 px／格） */
  const scr = e => (G.FOES_ONSCR ? G.FOES_ONSCR(e) : true);
  const MV = {
    /* 群聚：圍攻 */
    /* r3.127.2：位移招式統一速度：距離 ÷（主角跑速 × 倍率）＝格數；突進／跳撲／盾擊 1.1 倍、巨體衝撞 1.3 倍 */
    pack: { ok: (e, d) => d > 1.2 && d < 3.5, start(e) { const k = HH() * S(e.y), mates = [];   /* r3.289.0：群撲不再帶同伴一起跳（全場同時只 1 隻突進） */
        for (const o of [e].concat(mates)) { const tx = H.x + rnd(-0.3, 0.3) * k, ty = H.y + rnd(-10, 10), Wf = wk(o, 30); begin(o, 'leap', Wf, { tx, ty, sx: o.x, sy: o.y, n: NF(Math.hypot(tx - o.x, ty - o.y), o.y, 1.1) }); o.mv.w = circ(o, tx, ty, k * 0.45, Wf); o._m2 = G.t + cd2(o, 360); } } },
    leap: { step(e, m) { if (m.t < m.W) return; const n = m.n || 12, q = Math.min(1, (m.t - m.W) / n), k = HH() * S(e.y); glide(e, m, m.sx + (m.tx - m.sx) * q, m.sy + (m.ty - m.sy) * q, Math.hypot(m.tx - m.sx, m.ty - m.sy), n);
        if (q >= 1 && !m.hit) { m.hit = 1; meleeFx(e, 0, m.tx, m.ty); if (inCirc(m.tx, m.ty, k * 0.45)) hurt(e, 1.0, 0.35); dust(m.tx, m.ty); } return m.t > m.W + n + 20; } },
    /* 雜兵：踏步斬 */
    stepcut: { ok: (e, d) => d > 1.0 && d < 1.7,   /* r3.832.0：各招的出手距離改成「真的打得到」的距離（原本踏步斬 2.3、衝刺 4.8、橫掃 1.8、盾擊 2.4、重踩 2.2，站著不動也常打空） */
      start(e) { const k = HH() * S(e.y), a = Math.atan2(H.y - e.y, H.x - e.x), L = k * 1.5, x1 = e.x + Math.cos(a) * L, y1 = e.y + Math.sin(a) * L * 0.6, Wf = wk(e, 36);
        begin(e, 'cut', Wf, { sx: e.x, sy: e.y, x1, y1, L, n: NF(L * 0.85, e.y, 1.1) }); lane(e, e.x, e.y, x1, y1, k * 0.55, Wf); e._m2 = G.t + cd2(e, 300); } },
    cut: { step(e, m) { if (m.t < m.W) return; const n = m.n || 10, q = Math.min(1, (m.t - m.W) / n), k = HH() * S(e.y); glide(e, m, m.sx + (m.x1 - m.sx) * q * 0.85, m.sy + (m.y1 - m.sy) * q * 0.85, Math.hypot(m.x1 - m.sx, m.y1 - m.sy) * 0.85, n);
        if (!m.fx && q > 0.5) { m.fx = 1; meleeFx(e); } if (!m.hit && q > 0.5 && inLane(m.sx, m.sy, m.x1, m.y1, k * 0.55)) { m.hit = 1; hurt(e, 1.2, 0.4); } if (q >= 1 && !m.d) { m.d = 1; dust(e.x + e.face * k * 0.4, e.y); } return m.t > m.W + n + 24; } },
    /* 突擊：衝刺＋迴身斬 */
    dash: { ok: (e, d) => d > 1.8 && d < 3.1 && G.E.filter(o => o.mv && o.mv.k === 'run').length < 2, start(e, turn) { const k = HH() * S(e.y), a = Math.atan2(H.y - e.y, H.x - e.x), L = Math.min(k * 2.5, dist(e) * k + k), x1 = e.x + Math.cos(a) * L, y1 = e.y + Math.sin(a) * L * 0.6, Wf = wk(e, turn ? 44 : 60), n = Math.max(14, Math.round(Math.hypot(x1 - e.x, y1 - e.y) / (2.75 * 0.8 * S(e.y))));   /* r3.214.0：衝刺放慢——起手 44 → 60 格（迴身 30 → 44），衝過來的速度約降兩成（跟主角跑步差不多） */   /* 實測約主角跑步 ×1.2（含縱向位移） */
        begin(e, 'run', Wf, { sx: e.x, sy: e.y, x1, y1, turn, n }); lane(e, e.x, e.y, x1, y1, k * 0.6, Wf); if (!turn) e._m1 = G.t + 240; } },
    run: { step(e, m) { if (m.t < m.W) return; const n = m.n || 16, q = Math.min(1, (m.t - m.W) / n), k = HH() * S(e.y); if (!glide(e, m, m.sx + (m.x1 - m.sx) * q, m.sy + (m.y1 - m.sy) * q, Math.hypot(m.x1 - m.sx, m.y1 - m.sy), n)) m.t = Math.max(m.t, m.W + n);
        if (!m.hit && inLane(m.sx, m.sy, e.x, e.y, k * 0.6) && Math.hypot(H.x - e.x, H.y - e.y) < k * 0.7) { m.hit = 1; meleeFx(e); hurt(e, m.turn ? 1.1 : 1.3, 0.9, 0, 0, [e.x - m.sx, e.y - m.sy]); }
        if (m.t === m.W + n) dust(e.x, e.y);
        if (m.t > m.W + n + 6) { if (!m.turn && H.hp > 0 && (el(e) || Math.random() < 0.25) && G.t >= (e._m2 || 0)) { e._m2 = G.t + cd2(e, 420); e.mv = null; MV.dash.start(e, 1); return false; } return true; } return false; } },
    /* 遠程：拋射 */
    /* r3.719.0：遠距離招式 4.5 身高內、而且敵人在畫面內才出 */
    lob: { ok: (e, d) => d > 2.5 && d < 4.5 && scr(e), start(e) { const k = HH() * S(H.y), Wf = wk(e, 60), P = [];
        for (let i = 0; i < 3; i++) { const a = i * 2.094 + rnd(0, 1), r = i ? k * 0.55 : 0, x = H.x + Math.cos(a) * r, y = H.y + Math.sin(a) * r * 0.42; P.push([x, y]); }
        const C = [P.reduce((s, p) => s + p[0], 0) / 3, P.reduce((s, p) => s + p[1], 0) / 3]; circ(e, C[0], C[1], k * 1.0, Wf);   /* r3.269.0：三支箭合成一個預警範圍 */
        begin(e, 'rain', Wf, { P, C }); e._m2 = G.t + cd2(e, 420); } },
    rain: { step(e, m) { const k = HH() * S(H.y); if (m.t === Math.max(1, m.W - 14)) for (const p of m.P) fall(p[0], p[1], 14, k);
        if (m.t === m.W) { let hit = 0; for (const p of m.P) { dust(p[0], p[1]); if (G.AFX) for (let i = 0; i < 3; i++) G.AFX.play('x2_core', 'fx_arrow_s', { x: p[0] + rnd(-0.22, 0.22) * k, y: p[1] - k * 0.4 + rnd(-0.06, 0.06) * k, size: k * 0.95, by: 'w', ang: 1.5708 + rnd(-0.22, 0.22), tpf: 34, fade: 12, layer: 'o' });   /* r3.200.0：落地後箭插在地上半秒 */ if (!hit && (m.C ? inCirc(m.C[0], m.C[1], k * 1.0) : inCirc(p[0], p[1], k * 0.4))) { hit = 1; hurt(e, 0.7); } } } return m.t > m.W + 20; } },
    /* 術士：法球 */
    orb: { ok: (e, d) => d > 1.6 && d < 4.5 && scr(e), start(e) { const k = HH() * S(e.y), Wf = wk(e, 48), a = Math.atan2((H.y - e.y) / 0.6, H.x - e.x), L = Math.max(Math.min(dist(e), 6) * k, Math.hypot(H.x - e.x, (H.y - e.y) / 0.6));   /* r3.213.0：法球直飛後，瞄準線要真的通過主角起手時的位置（上下方向原本只走六成，靠追蹤補回來） */
        const st = styOf(e), P = STY[st].p.filter(q => q !== e._lp || STY[st].p.length < 2), pt = P[Math.floor(Math.random() * P.length)]; e._lp = pt;   /* r3.790.0：彈種依妖怪、招式隨機輪換（不連出同一招） */
        begin(e, 'cast', Wf, { a, pt, tx: H.x, ty: H.y });
        if (pt === 'lob') circ(e, H.x, H.y, k * 0.5, Wf + 30, MAG); else if (pt === 'seek') lane(e, e.x, e.y, e.x + Math.cos(a) * L * 0.45, e.y + Math.sin(a) * L * 0.27, k * 0.2, Wf, MAG);
        else if (pt === 'fan3') for (const da of [-0.3, 0, 0.3]) lane(e, e.x, e.y, e.x + Math.cos(a + da) * L, e.y + Math.sin(a + da) * L * 0.6, k * 0.2, Wf, MAG);
        else lane(e, e.x, e.y, e.x + Math.cos(a) * L * (pt === 'pierce' ? 1.4 : 1), e.y + Math.sin(a) * L * 0.6 * (pt === 'pierce' ? 1.4 : 1), k * (pt === 'pierce' ? 0.18 : 0.3), Wf, MAG); e._m1 = G.t + 200; } },
    cast: { step(e, m) { if (m.t === m.W) { const pt = m.pt || 'line';
        if (pt === 'fan3') { const n = el(e) ? 5 : 3; for (let i = 0; i < n; i++) orb(e, m.a + (i - (n - 1) / 2) * 0.3, { pt, m: 0.7 }); }
        else if (pt === 'lob') orb(e, m.a, { pt, tx: m.tx, ty: m.ty, m: 1.1 });
        else { const n = el(e) && pt === 'line' ? 3 : 1; for (let i = 0; i < n; i++) orb(e, m.a + (i - (n - 1) / 2) * 0.35, { pt, m: pt === 'seek' ? 0.8 : pt === 'pierce' ? 0.9 : 1 }); } } return m.t > m.W + 24; } },
    /* 術士：地爆 */
    burst: { ok: (e, d) => d > 1.5 && d < 7, start(e) { const k = HH() * S(H.y), Wf = wk(e, 54), x = H.x, y = H.y; begin(e, 'boom', Wf, { x, y, r: k * 0.75 }); circ(e, x, y, k * 0.75, Wf, MAG); e._m2 = G.t + cd2(e, 420); } },
    boom: { step(e, m) { if (m.t === m.W) { boomFx(m.x, m.y, m.r, e); if (inCirc(m.x, m.y, m.r)) hurt(e, 1.3, 0.8, m.x, m.y); } return m.t > m.W + 24; } },
    /* r3.112.0 重甲：橫掃 */
    sweep: { ok: (e, d) => d < 1.45, start(e) { const k = HH() * S(e.y), Wf = wk(e, 48); if (Math.abs(H.x - e.x) > 4) e.face = Math.sign(H.x - e.x); const x = e.x + e.face * k * 0.6, y = e.y;
        begin(e, 'swing', Wf, { x, y, r: k * 0.95 }); circ(e, x, y, k * 0.95, Wf); e._m1 = G.t + 240; } },
    swing: { step(e, m) { if (m.t === m.W) { meleeFx(e, 1, m.x, m.y); dust(m.x, m.y); G.SC.shake = Math.max(G.SC.shake || 0, 4); if (inCirc(m.x, m.y, m.r)) hurt(e, 1.3, 0.8, m.x, m.y); } return m.t > m.W + 28; } },
    /* 重甲：盾擊（擊退＋暈 0.5 秒） */
    bash: { ok: (e, d) => d > 0.8 && d < 1.9, start(e) { const k = HH() * S(e.y), a = Math.atan2(H.y - e.y, H.x - e.x), L = k * 1.6, x1 = e.x + Math.cos(a) * L, y1 = e.y + Math.sin(a) * L * 0.6, Wf = wk(e, 36);
        begin(e, 'shove', Wf, { sx: e.x, sy: e.y, x1, y1, a, n: NF(L * 0.8, e.y, 1.1) }); lane(e, e.x, e.y, x1, y1, k * 0.6, Wf); e._m2 = G.t + cd2(e, 420); } },
    shove: { step(e, m) { if (m.t < m.W) return; const n = m.n || 10, q = Math.min(1, (m.t - m.W) / n), k = HH() * S(e.y); glide(e, m, m.sx + (m.x1 - m.sx) * q * 0.8, m.sy + (m.y1 - m.sy) * q * 0.8, Math.hypot(m.x1 - m.sx, m.y1 - m.sy) * 0.8, n);
        if (!m.hit && inLane(m.sx, m.sy, m.x1, m.y1, k * 0.6) && Math.hypot(H.x - e.x, H.y - e.y) < k * 0.8) { m.hit = 1; meleeFx(e); const hp0 = H.hp; hurt(e, 1.0, 0.5);
          if (H.hp < hp0) { for (let i = 0; i < 6; i++) { const nx = H.x + Math.cos(m.a) * k * 0.12; if (SC.walkable(nx, H.y)) H.x = nx; } H._stn = 30; G.NUMS.push({ x: H.x, y: H.y - HH() * S(H.y) - 20, v: '暈', t: 0, col: '#ffd08a' }); } }
        return m.t > m.W + n + 20; } },
    /* 巨體：重踩（自身大圈＋震波） */
    stomp: { ok: (e, d) => d < 1.45, start(e) { const k = HH() * S(e.y), Wf = wk(e, 60); begin(e, 'quake', Wf, { x: e.x, y: e.y, r: k * 1.5 }); circ(e, e.x, e.y, k * 1.5, Wf, HEV); e._m1 = G.t + 300; } },
    quake: { step(e, m) { if (m.t === m.W) { if (!shock(m.x, m.y, m.r, e)) { const N2 = G.NORM2, kk = HH() * S(m.y) * Math.min(1.8, e.ratio || 1); if (N2 && N2.crack) { N2.crack(m.x, m.y, kk * 2.4, 'fx_crack_l'); N2.debris(m.x, m.y, kk, 12); } }   /* r3.270.0：踩地加地裂＋碎石噴飛 */ if (inCirc(m.x, m.y, m.r)) hurt(e, 1.5, 1.0, m.x, m.y); } return m.t > m.W + 30; } },
    /* 巨體：衝撞（撞牆暈 1 秒） */
    ram: { ok: (e, d) => d > 2 && d < 6, start(e) { const k = HH() * S(e.y), a = Math.atan2(H.y - e.y, H.x - e.x), L = Math.min(k * 5, dist(e) * k + k), x1 = e.x + Math.cos(a) * L, y1 = e.y + Math.sin(a) * L * 0.6, Wf = wk(e, 54);
        begin(e, 'charge', Wf, { sx: e.x, sy: e.y, x1, y1, n: NF(Math.hypot(x1 - e.x, y1 - e.y), e.y, 1.3) }); lane(e, e.x, e.y, x1, y1, k * 0.9, Wf, HEV); e._m2 = G.t + cd2(e, 480); } },
    charge: { step(e, m) { if (m.t < m.W) return; if (m.t === m.W) BXF('dash', e, { x: m.sx, y: m.sy, x1: m.x1, y1: m.y1 }, 'earth'); const n = m.n || 22, q = Math.min(1, (m.t - m.W) / n), k = HH() * S(e.y);
        if (!m.wall && !glide(e, m, m.sx + (m.x1 - m.sx) * q, m.sy + (m.y1 - m.sy) * q, Math.hypot(m.x1 - m.sx, m.y1 - m.sy), n)) { m.wall = 1; shock(e.x, e.y, k * 0.8, e); e.stun = 60; G.NUMS.push({ x: e.x, y: e.y - HH() * S(e.y) * (e.ratio || 1) - 18, v: '撞牆・暈', t: 0, col: '#ffd08a' }); return true; }
        if (!m.hit && Math.hypot(H.x - e.x, (H.y - e.y) * 1.6) < k * 0.8) { m.hit = 1; hurt(e, 1.6, 1.2); }
        if (m.t === m.W + n) dust(e.x, e.y); return m.t > m.W + n + 18; } } };
  /* ======================= r3.270.0：各類型新招＋精英加招 ======================= */
  const PX = (u, n, o) => G.AFX && G.AFX.play(u, n, o), NM2 = () => G.NORM2 || {};
  function swing(e, n, second, mul) { const k = HH() * S(e.y) * Math.min(1.8, e.ratio || 1), ang = second ? -0.75 : 0.55;
    PX('fx_common', n, { x: e.x + e.face * k * 0.55, y: e.y - k * 0.45, size: k * 1.4 * (mul || 1), by: 'w', flip: e.face < 0, ang: e.face < 0 ? -ang : ang, tpf: 3 }); }
  Object.assign(MV, {
    /* 雜兵：二連斬（X 字） */
    x2cut: { ok: (e, d) => d < 1.5, start(e) { const k = HH() * S(e.y), Wf = wk(e, 40); begin(e, 'x2cutS', Wf); const cx = e.x + e.face * k * 0.7; e.mv.cx = cx; circ(e, cx, e.y, k * 0.6, Wf); e._m1 = G.t + cd2(e, 330); } },
    x2cutS: { step(e, m) { const k = HH() * S(e.y); if (m.t === m.W + 12) { if (Math.abs(H.x - e.x) > 4) e.face = Math.sign(H.x - e.x); e.t = 0; e.hm = 30 * TK; m.cx = e.x + e.face * k * 0.7; }
        if (m.t === m.W || m.t === m.W + 42) { swing(e, 'weapon_cut_b', m.t > m.W); if (inCirc(m.cx, e.y, k * 0.6)) hurt(e, 0.9, 0.2); } return m.t > m.W + 60; } },
    /* 雜兵精英：重劈 */
    heavy: { ok: (e, d) => d < 1.7, start(e) { const k = HH() * S(e.y), Wf = wk(e, 52); begin(e, 'heavyS', Wf); e.mv.cx = e.x + e.face * k * 0.8; circ(e, e.mv.cx, e.y, k * 0.85, Wf); } },
    heavyS: { step(e, m) { const k = HH() * S(e.y); if (m.t === m.W) { swing(e, 'weapon_blunt_a', 0, 1.5); dust(m.cx, e.y); G.SC.shake = Math.max(G.SC.shake || 0, 5); if (inCirc(m.cx, e.y, k * 0.85)) hurt(e, 1.5, 0.6); } return m.t > m.W + 26; } },
    /* 群聚：撲咬（精英：連撲＝再撲一次） */
    pounce: { ok: (e, d) => d > 1.1 && d < 3, start(e, rep) { const k = HH() * S(e.y), Wf = wk(e, 36); begin(e, 'pounceS', Wf, { rep: rep ? 1 : 0 }); aimP(e, e.mv, k); e._m1 = G.t + cd2(e, 300); } },
    pounce2: { ok: (e, d) => d > 1.1 && d < 3, start(e) { MV.pounce.start(e, 1); e._m3 = G.t + 540; } },
    pounceS: { step(e, m) { const k = HH() * S(e.y);
        const pn = m.pn || (m.pn = NF(Math.hypot(m.x1 - m.sx, m.y1 - m.sy), e.y, 0.8));   /* r3.289.0：撲擊原本 12 格衝完（約主角跑速 8 倍），改成跑速 ×0.8 */
        if (m.t > m.W && m.t <= m.W + pn) { const q = (m.t - m.W) / pn; glide(e, m, m.sx + (m.x1 - m.sx) * q, m.sy + (m.y1 - m.sy) * q, Math.hypot(m.x1 - m.sx, m.y1 - m.sy), pn); }
        if (m.t === m.W + pn) { swing(e, 'weapon_claw_b', m.rep === 2); if (inCirc(e.x, e.y, k * 0.7)) hurt(e, 1.0, 0.3); }
        if (m.rep === 1 && m.t === m.W + pn + 28) { m.rep = 2; aimP(e, m, k); m.pn = 0; m.v = 0; m.W = m.t + 18; e.t = 0; }
        return m.t > m.W + pn + 18 && m.rep !== 1; } },
    /* 突擊：回身斬（精英：三連突） */
    turncut: { ok: (e, d) => d < 1.3, start(e) { const k = HH() * S(e.y), Wf = wk(e, 34); begin(e, 'turnS', Wf); circ(e, e.x, e.y, k * 0.85, Wf); e._m2 = G.t + cd2(e, 300); } },
    turnS: { step(e, m) { const k = HH() * S(e.y); if (m.t === m.W) { e.face = -e.face; swing(e, 'weapon_cut_a', 0, 1.3); e.face = -e.face; swing(e, 'weapon_cut_a', 1, 1.3); if (inCirc(e.x, e.y, k * 0.85)) hurt(e, 1.0, 0.3); } return m.t > m.W + 22; } },
    tri: { ok: (e, d) => d < 2.6, start(e) { const k = HH() * S(e.y), Wf = wk(e, 40), a = Math.atan2(H.y - e.y, H.x - e.x), L = k * 2.2; begin(e, 'triS', Wf, { x1: e.x + Math.cos(a) * L, y1: e.y + Math.sin(a) * L * 0.6, a }); lane(e, e.x, e.y, e.mv.x1, e.mv.y1, k * 0.6, Wf); e._m3 = G.t + 540; } },
    triS: { step(e, m) { const k = HH() * S(e.y); for (const t of [m.W, m.W + 30, m.W + 60]) if (m.t === t) { if (t > m.W) { e.t = 0; e.hm = 10 * TK; }
          PX('fx_common', 'weapon_thrust_b', { x: (e.x + m.x1) / 2, y: (e.y + m.y1) / 2 - k * 0.45, size: k * 2.2, by: 'w', ang: Math.atan2((m.y1 - e.y), m.x1 - e.x) * (e.face < 0 ? -1 : 1), flip: e.face < 0, tpf: 2 }); if (inLane(e.x, e.y, m.x1, m.y1, k * 0.6)) hurt(e, 0.7, 0.15); }
        return m.t > m.W + 76; } },
    /* 重甲精英：震地（碎石噴飛） */
    equake: { ok: (e, d) => d < 1.8, start(e) { const k = HH() * S(e.y), Wf = wk(e, 50); begin(e, 'equakeS', Wf); circ(e, e.x, e.y, k * 1.4, Wf); e._m3 = G.t + 600; } },
    equakeS: { step(e, m) { const k = HH() * S(e.y) * Math.min(1.6, e.ratio || 1); if (m.t === m.W) { if (NM2().crack) NM2().crack(e.x, e.y, k * 2.2, 'fx_crack_m'); if (NM2().debris) NM2().debris(e.x, e.y, k, 12); G.SC.shake = Math.max(G.SC.shake || 0, 6); if (inCirc(e.x, e.y, HH() * S(e.y) * 1.4)) hurt(e, 1.3, 0.5); } return m.t > m.W + 26; } },
    /* 遠程精英：三連射（扇形三箭） */
    tri3: { ok: (e, d) => d > 2 && d < 4.5 && scr(e), start(e) { const k = HH() * S(e.y), Wf = wk(e, 46), a = Math.atan2(H.y - e.y, H.x - e.x), L = k * 6, P = [-0.25, 0, 0.25].map(o => [e.x + Math.cos(a + o) * L, e.y + Math.sin(a + o) * L * 0.6]);
        begin(e, 'tri3S', Wf, { P }); for (const q of P) lane(e, e.x, e.y, q[0], q[1], k * 0.25, Wf); e._m3 = G.t + 540; } },
    tri3S: { step(e, m) { const k = HH() * S(e.y); if (m.t === m.W) { let hit = 0; for (const q of m.P) { const sx = e.x, sy = e.y - k * 0.5, dx = q[0] - sx, dy = q[1] - k * 0.5 - sy, an = Math.atan2(dy, dx);
            PX('x2_core', 'fx_arrow_f', { at: u => u > 16 ? null : [sx + dx * u / 16, sy + dy * u / 16, an], size: k * 0.8, by: 'w', tpf: 4, loop: 6 }); if (!hit && inLane(e.x, e.y, q[0], q[1], k * 0.35)) { hit = 1; hurt(e, 0.8); } } } return m.t > m.W + 20; } },
    /* 術士精英：法陣（指定地點落下） */
    sigil: { ok: (e, d) => d < 4.5 && scr(e), start(e) { const k = HH() * S(H.y), Wf = wk(e, 54); begin(e, 'sigilS', Wf, { tx: H.x, ty: H.y }); circ(e, H.x, H.y, k * 0.9, Wf); e._m3 = G.t + 600; } },
    sigilS: { step(e, m) { const k = HH() * S(m.ty); if (m.t === m.W) { if (BXF('sigil', e, { x: m.tx, y: m.ty, w: k * 1.8, life: 34 })) BXF('impact', e, { x: m.tx, y: m.ty, w: k * 1.5, own: 1 }); else { PX('x2_core', 'fx_sigil_onmyo', { x: m.tx, y: m.ty, size: k * 2, by: 'w', sy: 0.45, tpf: 4, layer: 'g' }); PX('fx_common', 'skill_dark_strike_a', { x: m.tx, y: m.ty, size: k * 1.4, by: 'h', anc: 'b', tpf: 3 }); } if (inCirc(m.tx, m.ty, k * 0.9)) hurt(e, 1.2); } return m.t > m.W + 20; } },
    /* 巨體精英：連踩（震地兩次） */
    stomp2: { ok: (e, d) => d < 2.4, start(e) { const k = HH() * S(e.y), Wf = wk(e, 54); begin(e, 'stomp2S', Wf); circ(e, e.x, e.y, k * 1.6, Wf); e._m3 = G.t + 600; } },
    stomp2S: { step(e, m) { const k = HH() * S(e.y), kk = k * Math.min(1.8, e.ratio || 1); if (m.t === m.W + 18) circ(e, e.x, e.y, k * 1.6, 30);
        if (m.t === m.W || m.t === m.W + 48) { if (m.t > m.W) { e.t = 0; } if (NM2().crack) NM2().crack(e.x, e.y, kk * 2.4, 'fx_crack_glow_l'); if (NM2().debris) NM2().debris(e.x, e.y, kk, 14); G.SC.shake = Math.max(G.SC.shake || 0, 7); if (inCirc(e.x, e.y, k * 1.6)) hurt(e, 1.2, 0.5); }
        return m.t > m.W + 70; } } });
  function aimP(e, m, k) { m.sx = e.x; m.sy = e.y; const a = Math.atan2(H.y - e.y, H.x - e.x), L = Math.max(0, Math.hypot(H.x - e.x, H.y - e.y) - k * 0.4); m.x1 = e.x + Math.cos(a) * L; m.y1 = e.y + Math.sin(a) * L; if (Math.abs(H.x - e.x) > 4) e.face = Math.sign(H.x - e.x); lane(e, e.x, e.y, m.x1, m.y1, k * 0.5, 30); }
  const KIT3 = { grunt: 'heavy', swarm: 'pounce2', assault: 'tri', armor: 'equake', ranged: 'tri3', spirit: 'sigil', giant: 'stomp2' };
  /* 每類：[招式 1, 招式 2]；null＝原本近戰 */
  const KIT = { swarm: ['pounce', 'pack'], grunt: ['x2cut', 'stepcut'], assault: ['dash', 'turncut'], ranged: [null, 'lob'], spirit: ['orb', 'burst'], armor: ['sweep', 'bash'], giant: ['stomp', 'ram'] };
  /* r3.112.0：重甲正面受傷 −30%、輕攻擊不硬直；巨體完全不硬直 */
  (function hkDm() { if (!G.damageOni) return setTimeout(hkDm, 50); const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { if (!e || skip(e) || (e._fc !== 'armor' && e._fc !== 'giant')) return d0.apply(this, arguments);
      const st = e.st, t = e.t, src = (opt && opt.party && opt.party.x !== undefined) ? opt.party : H; let m = mult; if (e._fc === 'armor' && Math.sign(src.x - e.x) === e.face) m *= 0.7;
      const r = d0.call(this, e, m, big, fc, opt); if (e.st === 'hurt' && st !== 'hurt' && e.hp > 0 && (e._fc === 'giant' || !big)) { e.st = st; e.t = t; e.kb = (e.kb || 0) * 0.2; } return r; }; })();
  /* r3.197.0：敵人招式改用手繪素材（原本近戰沒有特效、法球／地爆／震波是漸層色塊）。素材第一次用到才下載；沒載好的那一次維持舊畫法 */
  const AX = () => G.AFX, CLAW = /raiju|inugami|hihi|kasha|nue|wani|neko|kumo|okami|gaki|kappa|kodama|karasu|kitsune|itsumade|ningyo|mizuchi|kuma|ushioni/;
  /* 近戰揮擊：獸類＝爪痕；其餘＝橫掃弧光。big＝重甲橫掃 */
  /* r3.266.1：爪痕／斬光改成八方向——用出招時鎖定的方向（命中判定同一個向量）算位置與角度；畫面上下被壓扁 0.6，角度限制在 ±50° 內 */
  function meleeFx(e, big, x, y) { const A2 = AX(); if (!A2) return; const k = HH() * S(e.y) * Math.min(1.8, e.ratio || 1), a = e.mv && e._atkA !== undefined && Math.sign(Math.cos(e._atkA)) === (e.face < 0 ? -1 : 1) ? e._atkA : Math.atan2((H.y - e.y) * 0.5, e.face < 0 ? -Math.abs(H.x - e.x) - 1 : Math.abs(H.x - e.x) + 1), ca = Math.cos(a), sa = Math.sin(a);
    const v = Math.atan2(sa * 0.6, Math.abs(ca)), vv = Math.max(-0.87, Math.min(0.87, v)), fl = ca < 0, ang = vv;
    const px = x === undefined ? e.x + ca * k * 0.55 : x, py = (y === undefined ? e.y + sa * k * 0.33 : y) - k * 0.5;
    const EL = G.YSK && G.YSK.ELFX; if (EL && EL.melee && EL.melee(e, big, px, py, ang, fl, CLAW.test(e.type || '') && !big ? 'claw' : ({ grunt: 'cut', swarm: 'claw', assault: 'thrust', armor: 'blunt' })[e._fc] || 'arc')) return;   /* r3.571.0：普攻改 Gemini 單格圖（205 ELFX.melee），失敗才用舊圖 */
    if (CLAW.test(e.type || '') && !big) A2.play('fx_common', 'weapon_claw_a', { x: px, y: py, size: k * 1.1, flip: fl, ang, tpf: 3, hold: 1 });
    else if (!big && CFX[e._fc]) A2.play('fx_common', CFX[e._fc], { x: px, y: py, size: k * 1.4, by: 'w', flip: fl, ang, tpf: 3, hold: 1 });   /* r3.270.0：依類型用選定的普攻特效 */
    else A2.play('b_mb_benkei', 'benkei_sweep_arc', { x: px, y: py + k * 0.1, size: k * (big ? 2.5 : 1.7), by: 'w', flip: fl, ang, tpf: 3, hold: 1 }); }
  const CFX = { grunt: 'weapon_cut_a', swarm: 'weapon_claw_a', assault: 'weapon_thrust_a', armor: 'weapon_blunt_a' };
  function shock(x, y, r, e) { const VX = G.VX; G.SC.shake = Math.max(G.SC.shake || 0, 7); if (BXF('nquake', e, { x, y, r: r / (HH() * S(y)) }, 'earth')) return true;   /* 裂地＋揚塵，大小＝紅圈 */ dust(x - r * 0.4, y); dust(x + r * 0.4, y); if (G.ICO && G.ICO.burst) G.ICO.burst({ x, y }, 'fxp_rock_chip', 6, { z: 0.2 });
    if (AX() && AX().play('b_ibaraki', 'ibaraki_shock_wave', { x, y, size: u => r * (1.9 + u * 0.05), by: 'w', layer: 'g', tpf: 4 })) return;   /* 重踩震波＝茨木的手繪衝擊波 */
    if (VX && VX.custom) VX.custom((q, c) => { const u = q.t / q.life, R = r * (0.3 + u * 0.9), a = (1 - u) * 0.8; c.save(); c.translate(x, y); c.scale(1, 0.42);
      const g = c.createRadialGradient(0, 0, R * 0.55, 0, 0, R); g.addColorStop(0, 'rgba(255,170,60,0)'); g.addColorStop(0.7, `rgba(255,170,60,${a * 0.55})`); g.addColorStop(0.88, `rgba(255,220,150,${a})`); g.addColorStop(1, 'rgba(255,150,40,0)');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, 6.283); c.fill(); c.restore(); }, 24, 'o'); }
  /* r3.289.0：突進類（拉近距離的招）——要先追 1.5 秒、每 0.5 秒擲一次 35%、全場同時只有 1 隻在突進 */
  const GAP = new Set(['pack', 'pounce', 'pounce2', 'dash', 'stepcut', 'bash', 'ram']), GAPM = new Set(['leap', 'pounceS', 'run', 'cut', 'shove', 'charge']);
  const gapBusy = () => G.E.some(o => o.mv && GAPM.has(o.mv.k) && o.st !== 'dead');
  function gapOk(e, k) { if (!GAP.has(k)) return true; if (!e._seenT || G.t - e._seenT < 90) return false; if (gapBusy()) return false;
    if (G.t >= (e._rollT || 0)) { e._rollT = G.t + 30; e._roll = Math.random() < 0.35; } return !!e._roll; }
  function tryMove(e) { if (G.SLOT && !G.SLOT.ok(e, H)) return false;   /* r3.470.0：出手名額 */ if (H.hp > 0 && G.YSK && G.YSK.tryS(e, dist(e))) return true;   /* r3.314.0：新版妖怪圖的專屬技能（205_yskill） */
    const kit = KIT[e._fc]; if (!kit || H.hp <= 0) return false; const d = dist(e);
    const k2 = kit[1], k1 = kit[0];
    const k3 = el(e) && KIT3[e._fc]; if (k3 && G.t >= (e._m3 || e._m2i || 0) && MV[k3].ok(e, d) && gapOk(e, k3)) { MV[k3].start(e); return true; }   /* r3.270.0：精英加招 */
    if (k2 && G.t >= (e._m2 || e._m2i || 0) && MV[k2].ok(e, d) && gapOk(e, k2)) { MV[k2].start(e); return true; }
    if (k1 && G.t >= (e._m1 || 0) && MV[k1].ok(e, d) && gapOk(e, k1)) { MV[k1].start(e); return true; }
    return false; }
  /* ---------- 箭雨、法球、爆裂（程式繪製：漸層柔邊，不畫外框線） ---------- */
  function fall(x, y, n, k) { const VX = G.VX; if (!VX || !VX.custom) return; for (let i = 0; i < 3; i++) { const ox = rnd(-0.15, 0.15) * k, dl = i * 2;
      VX.custom((q, c) => { if (q.t < dl) return; const u = Math.min(1, (q.t - dl) / (n - dl)), z = (1 - u) * k * 2.2; if (G.AFX && z > 2) G.AFX.fr('b_mb_ise', 'ise_yoshimori_arrow_trail', 1 + Math.floor(q.t / 3) % 2, x + ox, y - z - k * 0.75, { size: k * 1.5, by: 'w', ang: 1.5708, a: 0.85 });   /* r3.200.0：箭雨的箭放大、拖光痕 */ if (G.AFX && G.AFX.fr('x2_core', 'fx_arrow_s', 0, x + ox, y - z - k * 0.42, { size: k * 0.95, by: 'w', ang: 1.5708 })) return;   /* r3.199.0：箭雨的箭＝手繪箭矢 */ c.save(); c.translate(x + ox, y - z); c.rotate(1.5708); if (VX.arrow2) VX.arrow2(c, k * 0.55, '', false); c.restore(); }, n, 'o'); } }
  /* r3.790.0：妖怪遠程彈種——圖＝fx_foeorb（各頭目飛行彈剪成的小圖集，tools/pack_foeorb.py）
     p＝可用招式：line 直射／fan3 扇形三連／seek 慢速追蹤（前 1.5 秒會轉彎）／lob 拋物落點（地上先出圈）／pierce 貫穿快彈
     r＝圖的朝向：dir 依飛行方向轉／tail 火焰尾巴拖在後面／spin 自轉／up 不轉；hit＝落地或命中時播的圖 */
  const STY = {
    fox: { a: 'fox', sz: 1.0, r: 'dir', p: ['line', 'seek', 'fan3'] }, wisp: { a: 'wisp', sz: 0.95, r: 'dir', p: ['seek', 'line', 'fan3'] },
    talisman: { a: 'talisman', sz: 0.8, r: 'dir', p: ['pierce', 'fan3', 'line'], hit: 'tal_hit' }, fan: { a: 'fan', sz: 0.75, r: 'dir', p: ['fan3', 'pierce', 'line'] },
    feather: { a: 'feather', sz: 0.85, r: 'dir', p: ['fan3', 'pierce'] }, net: { a: 'net', sz: 0.6, r: 'spin', p: ['lob', 'line'] },
    water: { a: 'water', sz: 0.95, r: 'dir', p: ['line', 'pierce', 'lob'] }, fire: { a: 'fire', sz: 0.6, r: 'tail', p: ['line', 'lob', 'fan3'], hit: 'fire' },
    poison: { a: 'poison', sz: 0.7, r: 'up', p: ['lob', 'seek'], hit: 'poison' }, needle: { a: 'needle', sz: 0.7, r: 'dir', p: ['pierce', 'fan3'] },
    ice: { a: 'needle', sz: 0.7, r: 'dir', tint: '150,210,255', p: ['pierce', 'lob'], hit: 'ice' }, dark: { a: 'dark', sz: 0.8, r: 'up', p: ['line', 'seek', 'lob'] } };
  const STY_T = [[/kitsune|kyubi|yokyubi|kuda/, 'fox'], [/tengu|feilian/, 'fan'], [/jiufeng|cockatrice|karasu|harpy|feiyi|stymph/, 'feather'], [/jorogumo|kumo/, 'net'],
    [/isoonna|ningyo|shen\b|shen_|fuzhu|umibozu|kappa|siren/, 'water'], [/hanba|zhuyin|yamauba|kasha|chochin/, 'fire'], [/gorgon|huashe|sunakake|fuhai/, 'poison'],
    [/yukionna|yuki/, 'ice'], [/biwa|domeki|yushiqie|maikubi/, 'needle'], [/doma|kurofu|onmyo|miko|shikigami|gensaku|volva/, 'talisman'], [/onryo|banshee|rokuro|aoandon|baku|kodama|konaki|bride|villager/, 'wisp']];
  const FEL = { fire: 'fire', ice: 'ice', wind: 'fan', holy: 'talisman', thunder: 'needle' };
  const styOf = e => e._sty || (e._sty = (STY_T.find(r => r[0].test(e.type || '')) || [])[1] || FEL[e.fel] || 'dark');
  function orb(e, a, o) { o = o || {}; const k = HH() * S(e.y), pt = o.pt || 'line', st = styOf(e), x0 = e.x + e.face * k * 0.3;
    const q = { e, tg: H, x: x0, y: e.y, z: k * 0.6, a, sp: k * 0.04 * (pt === 'pierce' ? 2 : pt === 'seek' ? 0.7 : 1), t: 0, life: pt === 'pierce' ? 120 : pt === 'seek' ? 230 : 200, atk: Math.round(e.atk * (o.m || 1)), tr: [], pt, st };
    if (pt === 'lob') { q.x0 = x0; q.y0 = e.y; q.tx = o.tx; q.ty = o.ty; q.life = 42; q.lr = k * 0.5; } ORB.push(q); }
  /* 新特效庫（436 BX）：法球命中、地爆、符陣照彈種的屬性畫；圖還沒到才用下面的舊圖 */
  const STE = { fox: 'fox', wisp: 'fox', fan: 'wind', feather: 'wind', net: 'beast', water: 'water', fire: 'fire', poison: 'poison', needle: 'steel', ice: 'ice', dark: 'dark', talisman: 'paper' }, STB = [[/bride/, 'rose'], [/kodama|mandrake|treant/, 'leaf'], [/konaki/, 'earth'], [/baku|vp_/, 'dark'], [/onmyo|doma|gensaku/, 'seal']], stbOf = e => e._stb || (e._stb = (STB.find(r => r[0].test(e.type || '')) || [])[1] || STE[styOf(e)] || 'dark'),   /* 地爆、符陣：先看這種妖怪本身，再看彈種 */
    BXF = (sh, e, o, el) => { const B = G.BOSS; return !!(e && B && B.mz && B.mz(sh, e, Object.assign({ gy: o.y }, o), null, el ? el : sh === 'impact' && !o.own ? STE[styOf(e)] || 'dark' : stbOf(e))); };
  function hitFx(o, x, y, k) { if (BXF('impact', o.e, { x, y, w: k * 1.15 })) { G.SC.shake = Math.max(G.SC.shake || 0, 3); return; } const s = STY[o.st] || STY.dark; if (s.hit && AX() && AX().play('fx_foeorb', s.hit, { x, y, size: k * (s.hit === 'ice' ? 0.9 : 0.75), by: 'h', anc: 'b', tpf: 3, tint: s.tint })) { G.SC.shake = Math.max(G.SC.shake || 0, 3); return; } boomFx(x, y, k * 0.3); }
  function boomFx(x, y, r, e) { const VX = G.VX; G.SC.shake = Math.max(G.SC.shake || 0, 4); if (BXF('zone', e, { x, y, r: r / (HH() * S(y)) })) return; if (G.ICO && G.ICO.burst) G.ICO.burst({ x, y }, 'fxp_talisman', 5, { z: 0.2 });
    if (AX() && AX().play('b_doma', 'domac_devouring_domain_fx', { x, y, size: r * 3, by: 'w', anc: [0.5, 0.8], tpf: 3 })) return;   /* 地爆＝道摩的手繪咒域 */
    if (VX && VX.custom) VX.custom((q, c) => { const u = q.t / q.life, R = r * (0.5 + u * 0.8), a = (1 - u) * 0.85; c.save(); c.translate(x, y); c.scale(1, 0.42); c.globalCompositeOperation = 'lighter';
      const g = c.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, `rgba(235,210,255,${a})`); g.addColorStop(0.45, `rgba(170,90,255,${a * 0.7})`); g.addColorStop(1, 'rgba(90,30,160,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, 6.283); c.fill(); c.restore();
      c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const an = i * 1.2566 + q.t * 0.05, hx = x + Math.cos(an) * r * 0.5 * u, hy = y - u * r * 1.2 - i * 3; const g2 = c.createRadialGradient(hx, hy, 0, hx, hy, r * 0.25); g2.addColorStop(0, `rgba(210,160,255,${a * 0.8})`); g2.addColorStop(1, 'rgba(120,50,200,0)'); c.fillStyle = g2; c.beginPath(); c.arc(hx, hy, r * 0.25, 0, 6.283); c.fill(); } c.restore(); }, 26, 'o'); }
  function orbStep() { for (let i = ORB.length - 1; i >= 0; i--) { const o = ORB[i]; o.t++; /* r3.213.0：直射照發射時瞄準的方向直飛；r3.790.0：追蹤彈只在前 90 格慢慢轉彎、拋物彈落地才判定 */
      const T = o.tg && o.tg !== G.H && o.tg.st !== 'down' && o.tg.hp > 0 ? o.tg : G.H;   /* r3.289.0：瞄準夥伴的法球打夥伴 */
      const hurt = () => { if (T === G.H) G.hurtHero(o.atk, o.x); else if (G.PARTY) G.PARTY.hurt(T, o.atk, o.x, o.e); };
      if (o.pt === 'lob') { const u = o.t / o.life, k = HH() * S(o.ty); o.x = o.x0 + (o.tx - o.x0) * u; o.y = o.y0 + (o.ty - o.y0) * u; o.z = k * 0.6 * (1 - u) + Math.sin(u * Math.PI) * k * 1.6;
        if (o.t >= o.life) { if (T.hp > 0 && Math.hypot(T.x - o.tx, (T.y - o.ty) * 1.6) < o.lr) hurt(); hitFx(o, o.tx, o.ty, k); ORB.splice(i, 1); } continue; }
      if (o.pt === 'seek' && o.t < 90 && T.hp > 0) { const want = Math.atan2((T.y - o.y) / 0.6, T.x - o.x); let d = want - o.a; while (d > Math.PI) d -= 6.283; while (d < -Math.PI) d += 6.283; o.a += Math.max(-0.03, Math.min(0.03, d)); }
      o.x += Math.cos(o.a) * o.sp; o.y += Math.sin(o.a) * o.sp * 0.6; o.tr.push([o.x, o.y]); if (o.tr.length > 8) o.tr.shift(); const k = HH() * S(o.y);
      if (!o.hit && Math.abs(T.x - o.x) < k * 0.28 && Math.abs(T.y - o.y) < 20 && T.hp > 0) { hurt(); if (o.pt === 'pierce') { o.hit = 1; continue; } hitFx(o, o.x, o.y, k); ORB.splice(i, 1); continue; }
      if (o.t > o.life || !SC.walkable(o.x, o.y)) { if (o.t <= o.life) hitFx(o, o.x, o.y, k * 0.8); ORB.splice(i, 1); } } }
  function orbDraw() { const c = G.ctx; for (const o of ORB) { const k = HH() * S(o.y), R = k * 0.13, a = Math.min(1, (o.life - o.t) / 15);
      const sy = STY[o.st] || STY.dark, va = Math.atan2(Math.sin(o.a) * 0.6, Math.cos(o.a)), R2 = AX() && AX().rec('fx_foeorb', sy.a), nf = R2 ? R2[1].f.length : 1, fi = sy.a === 'dark' ? (o.t < 4 ? 0 : 1 + Math.floor(o.t / 5) % 2) : Math.floor(o.t / 4) % nf;
      const vang = o.pt === 'lob' ? Math.atan2(o.ty - o.y0, o.tx - o.x0) : va, op = sy.r === 'dir' ? { ang: Math.cos(vang) < 0 ? Math.PI - vang : vang, flip: Math.cos(vang) < 0 } : sy.r === 'tail' ? { ang: vang + Math.PI * 1.5 } : sy.r === 'spin' ? { ang: o.t * 0.15 } : { flip: Math.cos(vang) < 0 };
      if (R2 && AX().fr('fx_foeorb', sy.a, fi, o.x, o.y - o.z, Object.assign({ size: k * sy.sz * (o.pt === 'pierce' ? 1.15 : 1), a, tint: sy.tint }, op))) { c.save(); c.fillStyle = `rgba(30,10,40,${0.18 * a})`; c.beginPath(); c.ellipse(o.x, o.y, R * 1.2, R * 0.4, 0, 0, 6.283); c.fill(); c.restore(); continue; }   /* r3.790.0：彈種圖 */
      if (AX() && AX().fr('b_omagatsuhi', 'omagatsuhi_dark_orb', o.t < 4 ? 0 : 1 + Math.floor(o.t / 5) % 2, o.x, o.y - o.z, { size: k * 0.8, flip: Math.cos(o.a) < 0, a })) { c.save(); c.fillStyle = `rgba(30,10,40,${0.18 * a})`; c.beginPath(); c.ellipse(o.x, o.y, R * 1.2, R * 0.4, 0, 0, 6.283); c.fill(); c.restore(); continue; }   /* 法球＝大禍津日的手繪黑球 */
      c.save(); c.globalCompositeOperation = 'lighter';
      o.tr.forEach((p, i) => { const f = (i + 1) / o.tr.length, rr = R * (0.4 + 0.6 * f); const g = c.createRadialGradient(p[0], p[1] - o.z, 0, p[0], p[1] - o.z, rr); g.addColorStop(0, `rgba(190,120,255,${0.35 * f * a})`); g.addColorStop(1, 'rgba(110,40,200,0)'); c.fillStyle = g; c.beginPath(); c.arc(p[0], p[1] - o.z, rr, 0, 6.283); c.fill(); });
      const pu = 1 + 0.15 * Math.sin(o.t * 0.4), g = c.createRadialGradient(o.x, o.y - o.z, 0, o.x, o.y - o.z, R * 1.8 * pu); g.addColorStop(0, `rgba(250,235,255,${a})`); g.addColorStop(0.3, `rgba(190,110,255,${0.9 * a})`); g.addColorStop(1, 'rgba(100,30,190,0)');
      c.fillStyle = g; c.beginPath(); c.arc(o.x, o.y - o.z, R * 1.8 * pu, 0, 6.283); c.fill(); c.restore();
      c.save(); c.fillStyle = `rgba(30,10,40,${0.18 * a})`; c.beginPath(); c.ellipse(o.x, o.y, R * 1.2, R * 0.4, 0, 0, 6.283); c.fill(); c.restore(); } }
  /* ---------- 術士保持距離（不瞬移） ---------- */
  function kite(e) { if (e.st !== 'walk' || e.delay > 0 || e.stun > 0 || H.hp <= 0) return false; const d = dist(e); if (d < 1.3 || d > 8) return false;
    e.t++; if (e.flash > 0) e.flash--; if (e.kb) { const nx = e.x + e.kb; if (SC.walkable(nx, e.y)) e.x = nx; e.kb *= 0.8; if (Math.abs(e.kb) < 0.2) e.kb = 0; } if (G.enemyDebStep) G.enemyDebStep(e);
    const dx = H.x - e.x, dy = H.y - e.y, sp = (e._csp || 1) /* r3.295.0 緩速改由 197_slow 整體放慢 */; if (Math.abs(dx) > 4) e.face = Math.sign(dx);
    if (d < 2.8) { const nx = e.x - Math.sign(dx || 1) * 0.9 * sp; if (SC.walkable(nx, e.y)) e.x = nx; } else if (d > 5.5) { const nx = e.x + Math.sign(dx) * 0.9 * sp; if (SC.walkable(nx, e.y)) e.x = nx; }
    if (Math.abs(dy) > 10) { const ny = e.y + Math.sign(dy) * 0.45 * sp; if (SC.walkable(e.x, ny)) e.y = ny; } return true; }
  /* ---------- 接上 oniStep ---------- */
  const skip = e => !e || e.bb || e.boss || e.kz || e.train || e.doll;
  /* r3.289.0：被夥伴嘲諷中（鎖定目標是夥伴）→ 招式的瞄準、距離、命中都對那位夥伴 */
  const tgt = e => { const P = G.PARTY, T = e.tgO; return P && P.list && T && T !== G.H && e.tgT > 0 && T.st !== 'down' && (P.list.includes(T) || T.lure) ? T : G.H; };   /* r3.796.0：T.lure＝任務要保護的對象（356） */
  /* r3.289.0：要先「發現」主角才開始追：6 個身高內、被打到、波次／任務敵人一出來就算；進圖頭 1.5 秒不出招 */
  let enT = 0; (function hkEn() { if (!G.STORY || !G.STORY.onEnter) return setTimeout(hkEn, 50); const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function () { enT = G.t; return en0.apply(this, arguments); }; })();
  function seen(e) { if (e._seenT) return true; if (!e._bornT) { e._bornT = G.t; e._sns = 240 + Math.random() * 360; }   /* r3.596.0：出現 4～10 秒後，遠處的也會察覺主角、照尋路走過來（原本 6 個身高外一直在原地晃） */
    if (e.hwq || e.wv || e.qid || e.hp < e.hpMax || e.flash > 0 || G.t - e._bornT > e._sns || Math.hypot(G.H.x - e.x, (G.H.y - e.y) * 1.6) < HH() * S(e.y) * 6) { e._seenT = G.t; return true; } return false; }
  (function hkO() { if (!G.oniStep || !G.FOES) return setTimeout(hkO, 50); const os0 = G.oniStep;
    G.oniStep = function (e) { if (skip(e)) return os0.apply(this, arguments);
      if (!seen(e)) { if (e.st === 'walk' && !(e.delay > 0)) { e.t++; if (e.flash > 0) e.flash--; if (e.kb) { const nx = e.x + e.kb; if (SC.walkable(nx, e.y)) e.x = nx; e.kb *= 0.8; if (Math.abs(e.kb) < 0.2) e.kb = 0; }
        if (!(G.t < (e._wdT || 0))) { e._wdT = G.t + 90 + Math.random() * 150; e._wd = Math.random() < 0.35 ? null : Math.random() * 6.283; } if (e._wd != null) { const nx = e.x + Math.cos(e._wd) * 0.45, ny = e.y + Math.sin(e._wd) * 0.25; if (SC.walkable(nx, ny)) { e.x = nx; e.y = ny; if (Math.abs(Math.cos(e._wd)) > 0.2) e.face = Math.sign(Math.cos(e._wd)); } else e._wd = null; } return; } return os0(e); }   /* 還沒發現：慢慢閒晃，不追 */
      if (G.t - enT < 90 && !e.mv) { e._m1 = Math.max(e._m1 || 0, enT + 90); e._m2 = Math.max(e._m2 || 0, enT + 90); e._m3 = Math.max(e._m3 || 0, enT + 90); }
      H = tgt(e); try { return step2(e); } finally { H = G.H; } };
    function step2(e) {
      if (!e._fc && G.FOES.initFoe) G.FOES.initFoe(e); if (e._fc === 'assault' && !e._ai) { e._ai = 1; e._dashT = 1e12; } if (!e._ai) { e._ai = 1; e._m2i = G.t + 120 + Math.random() * 180; }
      if (e.mv) { if (e.st !== 'atk' || e.hp <= 0) { finish(e); return os0(e); }
        e.t++; if (e.flash > 0) e.flash--; const m = e.mv; m.t++; const done = MV[m.k].step(e, m); if (done && e.mv === m) finish(e); return; }
      if (e.st === 'walk' && !(e.delay > 0) && !(e.stun > 0) && tryMove(e)) return;
      if (e._fc === 'spirit' && kite(e)) return;
      const r = os0(e);
      /* 原本近戰／遠程單發：開始出手時補上頭目同款預警 */
      if (e.st === 'atk' && !e.mv && e.t <= 1 && e._wk !== e.atkMs + '@' + e._fireT && aimHero(e)) { e._wk = e.atkMs + '@' + e._fireT; const s = S(e.y), k = HH() * s;
        if (e._fc === 'ranged') lane(e, e.x, e.y, H.x, H.y, k * 0.22, 26).basic = 1;
        else { const rr = e.ratio / 1.38, bx = G.bodyX ? G.bodyX(e) : 0, reach = Math.max(54, 104 * Math.min(rr, 1.05)) + bx; circ(e, e.x + e.face * reach * 0.5, e.y, Math.max(k * 0.35, reach * 0.5), Math.max(10, Math.round(e.atkMs * 0.48 / TK))).basic = 1; } }
      if (e.st !== 'atk') e._wk = null;
      return r; } })();
  /* r3.445.0：這一下是不是打主角（合戰：e.kt 有目標且不是主角＝打士兵／建築／本陣；一般：夥伴系統挑的目標不是主角） */
  function aimHero(e) { if ((e.kz || e._rg) && e.kt && !e.kt.hero) return false; if (H !== G.H) return false; const T = e.tgO; if (T && T !== G.H && e.tgT > 0 && T.st !== 'down') return false; return true; }   /* H＝這一步的目標（290 tgt） */
  /* ---------- 每格：預警計時、法球 ---------- */
  (function hkH() { if (!G.heroStep) return setTimeout(hkH, 50); const hs0 = G.heroStep; G.heroStep = function () {
      for (let i = W.length - 1; i >= 0; i--) { const t = W[i]; t.t++; if (t.t >= t.life || (t.e && (t.e.st === 'dead' || !(t.e.hp > 0) || (t.basic && t.e.st !== 'atk')))) W.splice(i, 1); }
      if (ORB.length) orbStep(); if (H._stn > 0) { H._stn--; return; } return hs0.apply(this, arguments); }; })();   /* r3.112.0：盾擊暈眩＝主角停 0.5 秒 */
  (function hkD() { if (!G.drawLoot) return setTimeout(hkD, 50); const d0 = G.drawLoot; G.drawLoot = function () { if (W.length) { const u2 = G.ANIM.get('x2_boss'); if (!u2 && G.VX && G.VX.x2) G.VX.x2('x2_boss'); drawAll(u2 && u2.fx && u2.fx.fx_warn_circle ? u2 : null); }
      d0.apply(this, arguments); if (ORB.length) orbDraw(); }; })();
  /* ======================= 5. 妖怪村入口 ======================= */
  let tk = 0; (function hkY() { if (!G.STORY || !G.STORY.step) return setTimeout(hkY, 60); const st0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st0();
      if (++tk % 20 || SC.id !== 'hub_city' || F().yv_c1_b_patrol || !G.HUB || !G.HUB.marks) return; if (G.HUB.marks.some(m => m.id === 'yokai_path')) G.HUB.marks = G.HUB.marks.filter(m => m.id !== 'yokai_path'); }; })();
  G.FOEAI = { MODE, on, lvOf, ADD, KIT, MV, W, ORB, tryMove, patch, meleeFx, shock, boomFx, orb, GAPM,
    U: { begin, finish, lane, circ, hurt, inLane, inCirc, dust, glide, NF, wk, cd2, dist, walkTo, el, tgt: () => H } };   /* r3.314.0：給 205_yskill 用 */
  /* r3.197.0：場上有哪類敵人，就先備好那類招式的手繪素材（每秒看一次；已載入的不重讀） */
  setInterval(() => { try { if (G.mode !== 'play' || !G.AFX || !G.E.length) return; const L = {}; for (const e of G.E) { const c = e._fc; if (c === 'ranged') L.b_mb_ise = 1; if (c === 'spirit') { L.fx_foeorb = 1; L.b_doma = 1; } else if (c === 'giant') L.b_ibaraki = 1; if (c && c !== 'spirit' && c !== 'ranged' && !CLAW.test(e.type || '')) L.b_mb_benkei = 1; } G.AFX.pre(Object.keys(L)); } catch (x) {} }, 1000);
  /* ---------- r3.154.0：受擊後仰＋敵人互相推開 ---------- */
  /* 受擊後仰：重擊（big）打中一般妖怪 → 往被打的方向後仰約 0.2 秒（12 格）；頭目、大型單位不仰 */
  (function hkLean() { if (!G.damageOni || !G.drawOni) return setTimeout(hkLean, 50);
    const dm = G.damageOni; G.damageOni = function (e, mult, big) { const r = dm.apply(this, arguments);
      if (big && e && !e.bb && !e.boss && e.st !== 'dead' && e.hp > 0) { e.lean = 12; e.leanD = Math.sign(e.kb || 0) || -(e.face || 1); } return r; };
    const dw = G.drawOni; G.drawOni = function (e) { if (!e || !(e.lean > 0) || e.st === 'dead') return dw.apply(this, arguments);
      const k = e.lean / 12, a = e.leanD * 0.2 * Math.sin(k * Math.PI * 0.5 + 0.35); e.lean--;
      const ctx = G.ctx; ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(a); ctx.translate(-e.x, -e.y); try { return dw.apply(this, arguments); } finally { ctx.restore(); } }; })();
  /* 推開：每格一次，兩隻一般妖怪靠太近 → 各往外推一點（最多 0.9px／格）。
     被吸住、被擊退時（位置一格移動超過 3px）先不推，等 40 格（約 0.7 秒）不再被拉才恢復——吸怪招式結束後才會散開 */
  let sepT = -1;
  function separate() { const L = G.E.filter(e => e.st !== 'dead' && e.hp > 0 && !e.bb && !e.boss && !e.wo && !(e.delay > 0)); if (L.length < 2 || L.length > 40) { for (const e of L) e._px = e.x; return; }
    const ak = H.act && H.act.kind, casting = ak && !['atk', 'dash', 'dodge', 'guard', 'hurt'].includes(ak);   /* 主角放招中（含吸怪招）→ 全部先不推，招式結束 0.5 秒後才散開 */
    for (const e of L) { if (casting) e.sepOff = Math.max(e.sepOff || 0, 30); else if (e._px !== undefined && Math.abs(e.x - e._px) > 3) e.sepOff = 40; else if (e.sepOff > 0) e.sepOff--; }
    for (let i = 0; i < L.length; i++) { const a = L[i]; for (let j = i + 1; j < L.length; j++) { const b = L[j]; if (a.sepOff > 0 || b.sepOff > 0) continue;
      const dy = b.y - a.y; if (Math.abs(dy) > 22) continue; const s = SC.depth((a.y + b.y) / 2), need = (G.bodyX(a) + G.bodyX(b)) * 0.6 + 46 * s * Math.min(1.3, (a.ratio + b.ratio) / 2 / 1.2), dx = b.x - a.x, ad = Math.abs(dx);
      if (ad >= need) continue; const sg = dx ? Math.sign(dx) : (i % 2 ? 1 : -1), p = Math.min(0.9, (need - ad) * 0.08);
      if (SC.walkable(a.x - sg * p, a.y)) a.x -= sg * p; if (SC.walkable(b.x + sg * p, b.y)) b.x += sg * p;
      if (ad < need * 0.35) { const py = (dy ? Math.sign(dy) : sg) * 0.4; if (SC.walkable(a.x, a.y - py)) a.y -= py; if (SC.walkable(b.x, b.y + py)) b.y += py; } } }
    for (const e of L) e._px = e.x; }
  (function hkSep() { if (!G.oniStep) return setTimeout(hkSep, 50); const os = G.oniStep; G.oniStep = function (e) { if (sepT !== G.t) { sepT = G.t; try { separate(); } catch (x) { console.warn('sep', x); } } return os.apply(this, arguments); }; })();
  /* ---------- r3.221.0：擊退（主角、夥伴被打）與夥伴出手的命中停格 ---------- */
  { const PY = G.PARTY, HH = G.HERO_H, KB = { x: 0, y: 0 };
    const armored = () => (G.BUFF && G.BUFF.get('armor')) || (G.GROW && G.GROW.armor && G.GROW.armor()) || (PY && PY.armorT > 0);
    /* 從 (ox,oy) 往外推 kb 個身高；dir＝[dx,dy] 指定方向。霸體不退、架擋只退三成 */
    G.knockHero = function (ox, oy, kb, dir) { if (!kb || armored()) return; let dx = dir ? dir[0] : H.x - ox, dy = dir ? dir[1] : (H.y - oy) * 0.6; const L = Math.hypot(dx, dy) || 1, d = kb * HH * SC.depth(H.y) * (H.guard ? 0.3 : 1) / 5;
      KB.x = dx / L * d; KB.y = dy / L * d * 0.6; };
    const push = (o, v) => { if (!v.x && !v.y) return; const nx = o.x + v.x, ny = o.y + v.y; if (SC.walkable(nx, ny)) { o.x = nx; o.y = ny; } else if (SC.walkable(nx, o.y)) o.x = nx; else { v.x = v.y = 0; return; } v.x *= 0.8; v.y *= 0.8; if (Math.abs(v.x) < 0.2 && Math.abs(v.y) < 0.2) v.x = v.y = 0; };
    /* 夥伴、地圖盟友被頭目／精英擊退、震飛：跟主角同一套距離（kb 身高）；lift＝震飛高度（身高）；期間不能行動 */
    G.knockAlly = function (o, ox, oy, kb, lift) { if (!o || o.st === 'down' || o.st === 'dead' || o.armor > 0 || (o._kbG || 0) > G.t) return; o._kbG = G.t + 12; const dx = o.x - ox, dy = (o.y - oy) * 0.6, L = Math.hypot(dx, dy) || 1, d = (kb || 0) * HH * SC.depth(o.y) / 5;
      if (d) o.kbv = { x: (dx / L || (Math.random() < 0.5 ? -1 : 1)) * d, y: dy / L * d * 0.6 }; let f = Math.round((kb || 0) * 7);
      if (lift > 0) { const v = Math.sqrt(2 * 0.55 * lift * HH * SC.depth(o.y)); o.air = { z: 0.01, v }; f = Math.max(f, Math.round(v / 0.55 * 2) + 18); }
      o._kbT = Math.max(o._kbT || 0, G.t + f); };
    const air = o => { const a = o.air; if (!a) return; a.z += a.v; a.v -= 0.55; if (a.z <= 0) o.air = null; };
    const st0 = G.STORY.step.bind(G.STORY); G.KBPHYS = function () { if (G.mode !== 'play' || SC.trans) { KB.x = KB.y = 0; return; } push(H, KB);
      if (G.MALLY) for (const s of G.MALLY.list) { if (s.kbv) { push(s, s.kbv); if (!s.kbv.x && !s.kbv.y) s.kbv = null; } air(s); }
      if (PY && PY.list) for (const P of PY.list) { air(P); if (P.kbv) { push(P, P.kbv); if (!P.kbv.x && !P.kbv.y) P.kbv = null; }
        if (P.hold > 0) { P.hold--; if (P.st === 'cast' && P.cur) { P.ms = Math.max(0, P.ms - TK); P.cur.t = Math.max(0, P.cur.t - TK); } } } };   // 夥伴命中停格：動作與時間軸一起停
    G.STORY.step = function () { st0(); G.KBPHYS(); };   /* 擊退、浮空物理另外拿出來（天下爭霸合戰擋劇情時照樣跑，430） */
    if (PY && PY.hurt) { const ph0 = PY.hurt; PY.hurt = function (P, atk, srcX, src) { const r = ph0.apply(this, arguments); if (r && P && P.st !== 'down' && !(P.armor > 0)) { if (src && (src.elite || src.bb || src.boss)) { if (!(P._kbT > G.t)) G.knockAlly(P, srcX, src.y === undefined ? P.y : src.y, src.bb || src.boss ? 1.4 : 1.0, 0); } else { const k = src && (src.ratio || 1) > 1.25 ? 0.5 : 0.25, d = k * HH * SC.depth(P.y) / 5; P.kbv = { x: (Math.sign(P.x - srcX) || 1) * d, y: 0 }; } } return r; }; }   /* 頭目／精英打到夥伴：真的擊退 */
    const dmK = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { const P = opt && opt.party, h0 = e && e.hp, r = dmK.apply(this, arguments);
      if (P && typeof P === 'object' && !opt.rune && e && e.hp < h0 && P.st === 'cast' && !(P.hold > 0) && (P._hT || 0) < G.t) { P.hold = big ? 12 : 7; P._hT = G.t + 40; } return r; }; }
})();
