/* ==========================================================================
 * 神諭之地 — 343_dragon.js
 * 版本    : r3.888.0  (2027-01-02)　外傳、守護之龍、終章的物件不能再穿過去，終章 53 張圖重擺物件；終章妖怪縮到跟本傳同級；諸神、德古拉、英靈隊長與天京六位新居民，走動、聊天、名牌跟本傳同一套；士兵會上前打妖怪；西域商人；頭目變身不再被震開打斷
 * 舊版    : r3.887.0  (2027-01-01)　劇情人物都是居民：會走動、互相聊天、跟蒼真一來一往；同一個人不再出現兩個；人會找路，不走到水面、不穿過房子；河岸町可走範圍重做
 * 舊版    : r3.885.0  (2027-01-01)　所有人都會走動、開場不再衝到面前、名牌跟人不重疊、頭目兩段狂暴與免疫冰凍、招式警戒重做、全部招式音效與擊退、留守夥伴、神社守城戰、五個小任務
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 百鬼夜行與守護之龍：劇情、頭目、裝備
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *           3090　343_hyakki
 *           3100　344_dragon_story
 *           3110　345_dragon_boss
 *           3120　346_dragon_gear
 * ========================================================================== */

/* ■ 343_hyakki
 * 說明    : 一、開放：第 12 章任一結局看完（flags.gameClear 或 flags.ending）。
 *           二、第一次（劇情）：回到第一章的水車村（W_R01_01）→ 天黑、阿松說起村口的告示 → 百鬼夜行開始。
 *               ・規則：數到 100 結束、限時 5 分鐘（超時退回，可再來）；場上同時 6 → 10 → 14 隻；
 *                 數到 30／60／90 各出行列精英（朧車／輪入道兩個／一反木綿），精英倒下之前數字停在原地。
 *               ・數到 100：行列停下 → 滑瓢、白霙從行列後走出（劇情一）→ 八咫烏降落 → 飛往海邊平原。
 *           三、海邊平原（T_hk_coast，交接 H01）：劇情二（座敷童子兄妹拍手撐結界）→ 防守戰 3 波（結界耐久＝HW.startFight2 的 guard；
 *               朱柱依耐久換 4 種破損圖）→ 戰後對話。之後海邊平原＝據點：滑瓢、白霙、孩子常駐；八咫烏可送回村子／神社。
 *           四、行列精英（場上障礙，招式依交接段落）：
 *               ・朧車：沿「這張圖可走範圍裡最長的一條橫線」來回衝（預警紅線），撞到擊飛；衝完停下翻白眼 2 秒＝破綻（受傷 ×2）；靠近時吐霧（嗆退）。
 *               ・輪入道（兩個）：在場上彈著滾、碰邊反彈，地上留火痕；滾約 3 秒、靠近主角時煞車 → 停下喘氣 2.7 秒＝破綻（受傷 ×1.5）→ 空轉 0.6 秒再滾；兩個錯開停；打掉一半血火輪碎裂 → 只剩頭在地上暈（受擊範圍縮小、受傷 ×1.5）。
 *               ・一反木綿：在空中盤旋（受傷 ×0.3），低空直線掠過（預警），掠到主角＝捲起 2 秒（連按攻擊可提早掙脫）；掠過後在低處停一下＝破綻。
 *               ・血量＝頭目契約小頭目（G.BAL.bossHP(L,'mini')）× 各自倍率；攻擊＝bossAtk(L,'mini')。
 *           五、守護之龍劇情結束後（flags.dr_done）：百鬼夜行改成世界事件——每 60 分鐘挑一張去過的寬敞野外圖公告，30 分鐘內進圖就開始（同一套規則、不播劇情），
 *               打完給經驗／金錢；最佳紀錄共用 hk_best。測試：G.HYAKKI.test('world')。
 *           六、小雪在不在：暴雨結局（沒有打碎寶珠）小雪不在 → 小雪的句子改由白丸說；打碎寶珠結局多一句滑瓢的話。
 * 存檔    : flags.hk_s0（村子告示）、hk_s1（數完一百）、hk_s2a（海邊平原劇情看過）、hk_s2（海邊平原防守完成）、hk_best（最快毫秒）、hk_w（世界事件 {map, until, done}）、hk_wT（上次公告時間）
 * 依賴    : 157_hubwar（G.HW：run／add／npcGo／startFight2）、20_npc（G.AMB）、139_foeai（U.lane／knockHero）、205_yskill（YSK.ZN 火痕）、26_boss（launchHero）、
 *           284_balance（G.BAL）、217_mapfx（MAPFX.TAB 夜色）、215_ambient（AMBX.sid 重設）、52_hub（HUB.travel）、25_walk（G.WALK 可走格）、108_route（據點）
 */
G.MOD(3090, '343_hyakki', (function () {
  'use strict';
  const SC = G.SC, H = G.H, A = G.ANIM, TK = 1000 / 60, HH = G.FN.hh, S = G.FN.depth;
  const F = G.FN.flags, rnd = G.FN.rnd, pick = G.FN.pick;
  const say = G.FN.say, nar = G.FN.nar, act = G.FN.act;
  const VIL = 'W_R01_01', CO = 'T_hk_coast';
  const HK = G.HYAKKI = { on: null, ver: 1 };
  const open = () => !!(F().gameClear || F().ending);
  const xueHere = () => !(F().ending === 'storm' && !F().endBreak);
  const 雪 = (t, alt) => xueHere() ? say('xue', t) : (alt ? say('shiro', alt) : null);   /* 〔雪〕／〔白〕 */
  const lv = () => Math.max((SC.def && SC.def.lv) || 1, (G.RPG && (G.RPG.d().lv || 1) + (G.RPG.d().pk || 0)) || 1);   /* r3.832.0：含巔峰 */
  const BAL = () => G.BAL;
  const clean = L => L.filter(Boolean);

  /* ======================= 一、海邊平原（T_hk_coast） ======================= */
  const COAST = { name: '海邊平原', w: 1672, h: 941, lv: 70,
    outer: [[0, 608], [88, 587], [146, 545], [258, 526], [419, 514], [499, 489], [655, 475], [715, 442], [905, 454], [1110, 473], [1290, 488], [1445, 502], [1565, 504], [1590, 517], [1544, 551], [1502, 579], [1615, 591], [1671, 591], [1671, 666], [1565, 695], [1482, 742], [1386, 795], [1245, 839], [1047, 857], [833, 862], [633, 852], [422, 837], [251, 812], [144, 778], [78, 722], [0, 716]],
    obstacles: [], nodes: { west_arrival: [110, 662], center: [836, 660], barrier: [548, 499], campfire: [406, 532], tent: [160, 558], kids: [234, 550], crow: [857, 648], beach1: [1210, 502], beach2: [1340, 535], beach3: [1445, 555] },
    start: [300, 640], portals: [{ id: 'west', to: VIL, rect: [0, 625, 61, 76], arrival: [1510, 665] }] };
  /* 物件（交接 layers_back_to_front；ob_hk 圖集＝已縮成地圖上的大小） */
  const OBL = [['tent_far', 218, 239, 158], ['tent', 52, 248, 212], ['barrier', 439, 230, 216]], FIRE = [347, 362, 116];
  let OB = null, OBI = null; const obLoad = () => { if (OB) return Promise.resolve(); return Promise.all([fetch('a/p/ob_hk.json?v=' + G.VER).then(r => r.json()), G.ASSET.img('ob_hk', 'a/p/ob_hk.webp')]).then(([j, im]) => { OB = j; OBI = im; }); };
  function inPoly(x, y, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
  function grid(id, d) { const W = G.WALK; if (!W || !W.M) return; const s = 4, w = Math.ceil(d.w / s), h = Math.ceil(d.h / s), m = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (inPoly(x * s + 2, y * s + 2, d.outer)) m[y * w + x] = 1;
    const k = { w, h, s, m, portals: {} }; k.d = W.dist(k.m, k.w, k.h); W.M[id] = k; try { W.apply(id); } catch (x) {} }
  (function reg() { const SS = G.D && G.D.scenes; if (!SS || !SS[VIL] || !G.WALK || !G.WALK.M || !G.WORLD || !G.WORLD.ready || !G.WORLD.meta) return G.WAIT(reg, 200); if (SS[CO]) return;   /* 等世界表讀好（meta 會整份換掉）；沒登記 meta＝進圖不載背景 */
    const d = JSON.parse(JSON.stringify(COAST)); Object.assign(d, { ch: 0, region: 'wind', town: true, safe: true }); SS[CO] = d; if (G.WORLD && G.WORLD.meta) G.WORLD.meta[CO] = { ch: 0, region: 'wind', town: true, safe: true }; grid(CO, d); })();
  /* 背景＝底圖＋帳篷＋朱柱（依結界耐久 0～3），合成成一張圖片（不能用畫布：WebGL 層只收圖片） */
  let bgSt = -1, bgBusy = 0;
  function bgState(st) { if (SC.id !== CO || bgBusy || st === bgSt || !OB) return; const base = G.IMG[CO + '_base'] || (SC.img && !SC.img._hk ? SC.img : null); if (!base) return; G.IMG[CO + '_base'] = base; bgBusy = 1;
    const c = document.createElement('canvas'); c.width = base.width; c.height = base.height; const g = c.getContext('2d'); g.drawImage(base, 0, 0); const k = base.width / 1672;
    for (const [n, x, y, sz] of OBL) { const r = OB[n === 'barrier' ? 'barrier' + st : n]; if (r) g.drawImage(OBI, r[0], r[1], r[2], r[3], x * k, y * k, sz * k, sz * k); }
    c.toBlob(b => { const im = new Image(); im.onload = () => { bgBusy = 0; im._hk = 1; if (SC.id === CO) { const old = SC.img; SC.img = im; G.IMG[CO] = im; bgSt = st; if (old && old._hk && old.src && old.src.startsWith('blob:')) URL.revokeObjectURL(old.src); } }; im.onerror = () => { bgBusy = 0; }; im.src = URL.createObjectURL(b); }, 'image/webp', 0.9); }
  /* 篝火（點著）、行列燈籠：畫在地面層（都在可走範圍後方） */
  const LAN = [];
  function drawGround() { if (!OB || !OBI) return; const ctx = G.ctx;
    if (SC.id === CO && !(G.MAPFX && G.MAPFX.fire && G.MAPFX.fire('coast', FIRE[0] + 58, FIRE[1] + 106, 92))) { const f = OB['fire' + (Math.floor(G.t / 6) % 8)]; if (f) ctx.drawImage(OBI, f[0], f[1], f[2], f[3], FIRE[0], FIRE[1], FIRE[2], FIRE[2]); }
  }
  /* 行列燈籠：畫在夜色上面（介面層、換算成畫面座標），夜裡才看得出是點著的 */
  function drawLan() { if (!LAN.length || !OB || !OBI || G.mode !== 'play') return; const ctx = G.ctx, Z = SC.view().Z; ctx.save();
    for (const L of LAN) { const f = OB['lantern' + (Math.floor((G.t + L.ph) / 9) % 6)]; if (!f) continue; const q = SC.toScreen(L.x, L.y + Math.sin((G.t + L.ph) * 0.05) * 4), s = L.s * Z * S(L.y);
      ctx.globalAlpha = L.a; ctx.drawImage(OBI, f[0], f[1], f[2], f[3], q.x - 64 * s, q.y - 13 * s, 128 * s, 128 * s); } ctx.restore(); }
  function lanStep() { if (!HK.on) { if (LAN.length) LAN.length = 0; return; } const W = SC.def.w, vil = SC.id === VIL, ly = () => vil ? rnd(588, 604) : rnd(SC.y0 - 60, SC.y0 - 20), ls = () => vil ? rnd(0.42, 0.5) : rnd(0.42, 0.62);   /* 燈籠沿著可走範圍的後緣飄過（鏡頭看得到） */
    if (!LAN.length) for (let i = 0; i < 7; i++) LAN.push({ x: rnd(60, W - 60), y: ly(), s: ls(), ph: rnd(0, 99), a: 0, v: rnd(0.7, 1.1) });   /* 進場先排一列 */
    if (LAN.length < 9 && G.t % 50 === 0) LAN.push({ x: W + 60, y: ly(), s: ls(), ph: rnd(0, 99), a: 0, v: rnd(0.7, 1.1) });
    for (let i = LAN.length - 1; i >= 0; i--) { const L = LAN[i]; L.x -= L.v; L.a = Math.min(1, L.a + 0.02); if (L.x < -80) LAN.splice(i, 1); } }

  /* ======================= 二、百鬼夜行（數到一百） ======================= */
  const POOL_V = ['kyokotsu', 'biwa_bokuboku', 'maikubi', 'nopperabo', 'kyokotsu', 'biwa_bokuboku', 'karakasa', 'chochin', 'kitsunebi', 'onryo', 'ippon_datara'];
  const POOL_C = ['fuka_ashigaru', 'fuka_sohei', 'fuka_ryoshi', 'fuka_kikori', 'fuka_kaji', 'kyocho', 'kyokotsu', 'maikubi'];
  const ELT = { 30: [['oboroguruma_hk', '行列朧車']], 60: [['wanyudo_hk', '行列輪入道'], ['wanyudo_hk', '行列輪入道']], 90: [['ittan_hk', '行列一反木綿']] };
  const LIM = 5 * 60 * 60;   /* 5 分鐘（格） */
  function setNight(on) { const MF = G.MAPFX; if (!MF || !MF.TAB) return; const id = SC.id; if (on) { if (MF.TAB[id] && MF.TAB[id].indexOf('|yakou|') < 0) HK._tab = [id, MF.TAB[id]]; MF.TAB[id] = 'wisp,mote|0.22|yakou|none|dirt|h'; MF.go('n'); }
    else if (HK._tab) { MF.TAB[HK._tab[0]] = HK._tab[1]; HK._tab = null; } if (G.AMBX) G.AMBX.sid = null; }
  function edges() { const d = SC.def, out = [], y0 = SC.y0, y1 = SC.y1; for (const x of [60, d.w - 60]) for (let k = 0; k < 6; k++) { const y = y0 + (y1 - y0) * (0.15 + k * 0.14); if (SC.walkable(x, y)) out.push([x, y]); }
    return out.length ? out : [[H.x + 300, H.y], [H.x - 300, H.y]]; }
  function start(o) { if (HK.on) return; const types = (o.pool || POOL_V).filter(t => G.ENEMY_IDX && G.ENEMY_IDX[t]);   /* 精英圖集快到門檻才載（省記憶體） */
    HK.on = Object.assign({ map: SC.id, n: 0, t: 0, cap: 30, elites: [], gap: 0, ready: 0, pool: POOL_V, from: edges(), ph: 'run' }, o); setNight(true);
    for (const pt of SC.def.portals || []) SC.lock[pt.id] = '行列還沒走完'; o0 = SC.auto; SC.auto = false;   /* 一般妖怪暫停（只出行列） */
    hush();
    for (const e of G.E) if (e.st !== 'dead' && !e.ally && !e.hkq) { e.hp = 0; e.st = 'dead'; e.t = 99; e.alpha = 0; e.noLoot = 1; }
    G.QST.load(types).then(() => { if (HK.on) HK.on.ready = 1; }); G.UI.banner('百鬼夜行', o.sub || '數到一百之前，別讓行列衝過去'); }
  let o0 = false;
  function unlock() { if (o0 && SC.def && !SC.def.safe) SC.auto = true; o0 = false; for (const pt of (SC.def && SC.def.portals) || []) if (SC.lock[pt.id] === '行列還沒走完') delete SC.lock[pt.id]; }
  function stop(win) { const o = HK.on; if (!o) return; HK.on = null; setNight(false); LAN.length = 0; unlock();
    for (const e of G.E) if (e.hkq && e.st !== 'dead') { e.hp = 0; e.st = 'dead'; e.t = 0; e.noLoot = 1; }
    if (win) { const ms = Math.round(o.t * TK); if (!F().hk_best || ms < F().hk_best) F().hk_best = ms; G.SAVE.markDirty(); if (G.TITLE) G.TITLE.check(); }
    G.STORY.later(30, () => { const cb = win ? o.onWin : o.onFail; cb && cb(o); }); }
  const alive = () => G.E.filter(e => e.hkq && e.st !== 'dead' && e.hp > 0);
  function want(n) { return n < 30 ? 6 : n < 60 ? 10 : 14; }
  function spawnOne(o, type) { const p = pick(o.from), e = G.spawnOni(p[0] + rnd(-30, 30), p[1] + rnd(-20, 20), 10, lv(), type || pick(o.pool)); if (e) { e.hkq = 1; e.face = p[0] > SC.def.w / 2 ? -1 : 1; } return e; }
  function step() { const o = HK.on; if (!o) return; if (SC.id !== o.map) { HK.on = null; setNight(false); LAN.length = 0; return; } lanStep();   /* 換圖（倒下被送回神社）＝這次不算；回村子會重來 */
    if (G.BANTER) G.BANTER.cd = Math.max(G.BANTER.cd || 0, 600);   /* 夜行中夥伴不閒聊 */
    if (G.mode !== 'play' || (G.DLG && G.DLG.active()) || G.MENU.open || SC.trans || !o.ready) return; o.t++;
    for (const e of G.E) if (e.hkq && !e._hkc && (e.st === 'dead' || e.hp <= 0)) { e._hkc = 1; if (!e.hkE) { if (o.n < o.cap) o.n++; } }
    o.elites = o.elites.filter(e => e.st !== 'dead' && e.hp > 0);
    if (o.cap < 100 && o.n >= o.cap - 8 && o.pre !== o.cap) { o.pre = o.cap; G.QST.load((ELT[o.cap] || []).map(x => x[0])); }
    if (o.n >= o.cap && o.cap < 100) { if (!o.eSp) { o.eSp = 1; spawnElites(o); } else if (!o.elites.length && o.eSp === 2) { o.cap = o.cap === 90 ? 100 : o.cap + 30; o.eSp = 0; } }
    if (o.n >= 100) { o.ph = 'done'; stop(true); return; }
    if (o.t > LIM) { stop(false); return; }
    const L = alive().filter(e => !e.hkE).length, w = o.elites.length ? 4 : want(o.n), room = Math.max(0, Math.min(w, o.cap - o.n) - L);
    if (room > 0 && --o.gap <= 0) { o.gap = 24; spawnOne(o); }
    for (const e of o.elites) eliteStep(e); }
  function spawnElites(o) { const L = ELT[o.cap] || []; const tps = L.map(x => x[0]); G.QST.load(tps).then(() => { if (HK.on !== o) return;
      L.forEach(([t, nm], i) => { const e = mkElite(t, nm, i); if (e) o.elites.push(e); }); o.eSp = 2; G.UI.banner(L[0] ? L[0][1] : '', '行列的大傢伙擋住了路'); }); }
  /* ---------- 行列精英 ---------- */
  function lane() { /* 最長的一條橫線（主角所在高度附近找） */ let best = null; for (const dy of [0, -40, 40, -80, 80]) { const y = Math.max(SC.y0 + 20, Math.min(SC.y1 - 20, H.y + dy)); let run = null, b = null;
      for (let x = 20; x <= SC.def.w - 20; x += 16) { if (SC.walkable(x, y)) { if (!run) run = [x, x]; else run[1] = x; } else { if (run && (!b || run[1] - run[0] > b[1] - b[0])) b = run; run = null; } }
      if (run && (!b || run[1] - run[0] > b[1] - b[0])) b = run; if (b && (!best || b[1] - b[0] > (best.x1 - best.x0 + 60) * 1.4)) best = { x0: b[0] + 110, x1: b[1] - 110, y }; } return best; }   /* 先用主角所在高度；別的高度要長很多才換 */
  function mkElite(type, name, i) { const L = lv(), B = BAL(), side = i % 2 ? -1 : 1, x = side > 0 ? SC.def.w - 120 : 120, y = SC.y0 + (SC.y1 - SC.y0) * (0.35 + i * 0.3);
    const e = G.spawnOni(x, y, 0, L, type); if (!e) return null; const K = { oboroguruma_hk: 0.6, wanyudo_hk: 0.35, ittan_hk: 0.5 }[type] || 0.5;
    if (B) { e.hp = e.hpMax = Math.round(B.bossHP(L, 'mini') * K); e.atk = Math.round(B.bossAtk(L, 'mini')); } else { e.hp = e.hpMax = e.hpMax * 8; }
    Object.assign(e, { hkq: 1, hkE: type, elite: name, noAura: 1,   /* 行列精英不畫精英氣焰（會蓋住車身、火輪、布身） */ stun: 1e9, delay: 0, alpha: 1, face: -side, noKB: 1, es: { ph: 'in', i: i || 0, t: 0, vx: -side * 2.4, vy: rnd(-1, 1) } }); if (type === 'oboroguruma_hk') e.ratio *= 1.3; e.r0 = e.ratio; return e; }   /* 朧車：牛車要比人大一截 */
  const play = (e, n, loop) => { if (!e._an || e._an.n !== n || !loop) e._an = { n, t0: G.t, u: G.t + 1e6 }; };
  const playOnce = (e, n) => { e._an = { n, t0: G.t, u: G.t + 1e6 }; };
  const unit = e => G.enemyUnit(e.type), durT = (e, n) => { const u = unit(e), r = u && u.act[n]; return r ? Math.ceil(A.dur(r) / TK) : 30; };
  const kOf = e => HH() * S(e.y) * (G.FOERK ? G.FOERK(e) : 1);
  function hitHero(e, m, kb, up) { if (H.hp <= 0) return false; const ok = G.hurtHero(e.atk * m, e.x); if (ok) { if (kb && G.knockHero) G.knockHero(e.x, e.y, kb); if (up && G.BOSS && G.BOSS.launchHero) G.BOSS.launchHero(up); SC.shake = Math.max(SC.shake || 0, 5); } return ok; }
  const vuln = (e, k, n) => { e._dr = 1 - k; e._drT = G.t + n; };
  function eliteStep(e) { const s = e.es; s.t++; e.stun = 1e9; e.kb = 0; e.alpha = 1;   /* 精英由本檔驅動（oniStep 因 stun 不跑：淡入、擊退都要自己處理） */ if (e.hkE === 'oboroguruma_hk') oboro(e, s); else if (e.hkE === 'wanyudo_hk') wheel(e, s); else if (e.hkE === 'ittan_hk') ittan(e, s); }
  /* 朧車：進場 → 預警 → 衝 → 停下翻白眼（破綻）→ 偶爾吐霧 */
  function oboro(e, s) { const k = kOf(e), U = G.FOEAI && G.FOEAI.U;
    if (s.ph === 'in') { play(e, 'move', 1); vuln(e, 0.5, 2); if (s.t > 50) { s.ph = 'aim'; s.t = 0; } return; }
    if (s.ph === 'aim') { if (s.t === 1) { const L = lane(); if (!L) { s.t = 0; return; } s.L = L; const fromR = Math.abs(e.x - L.x1) < Math.abs(e.x - L.x0); s.x0 = fromR ? L.x1 : L.x0; s.x1 = fromR ? L.x0 : L.x1; s.y = L.y; }
      const q = Math.min(1, s.t / 40); e.x += (s.x0 - e.x) * 0.12; e.y += (s.y - e.y) * 0.12; e.face = Math.sign(s.x1 - s.x0) || e.face; play(e, 'move', 1); vuln(e, 0.5, 2);
      if (s.t === 30 && U) U.lane(e, s.x0, s.y, s.x1, s.y, k * 0.9, 70); if (s.t >= 100 && q >= 1) { s.ph = 'run'; s.t = 0; s.hit = 0; } return; }
    if (s.ph === 'run') { play(e, 'charge', 1); vuln(e, 0.7, 2); const sp = k * 0.1, dir = Math.sign(s.x1 - s.x0); e.x += dir * sp; e.y = s.y; e.face = dir;
      if (!s.hit && Math.abs(H.x - e.x) < k * 0.9 && Math.abs(H.y - e.y) < k * 0.35 && hitHero(e, 1.4, 2.6, 0.8)) s.hit = 1;
      if (s.t % 6 === 0 && G.FX) G.FX.push({ k: 'dust', x: e.x - dir * k * 0.6, y: e.y, t: 0, life: 24 });
      if ((dir > 0 && e.x >= s.x1) || (dir < 0 && e.x <= s.x1) || !SC.walkable(e.x + dir * k, e.y)) { s.ph = 'daze'; s.t = 0; playOnce(e, 'stop_dazed'); SC.shake = Math.max(SC.shake || 0, 7); try { G.YSK.ELFX.go(e, 'wall_impact', e.x + dir * k * 0.6, e.y, { g: 1 }, 40); } catch (x) {} } return; }
    if (s.ph === 'daze') { play(e, 'stop_dazed', 1); vuln(e, 2, 2); if (s.t > 130) { s.ph = Math.hypot(H.x - e.x, H.y - e.y) < k * 2.4 ? 'mist' : 'aim'; s.t = 0; if (s.ph === 'mist') playOnce(e, 'mist'); } return; }
    if (s.ph === 'mist') { play(e, 'mist', 1); vuln(e, 1, 2); e.face = Math.sign(H.x - e.x) || e.face; if (s.t === 6 && U) U.circ(e, e.x + e.face * k * 1.3, e.y, k * 1.0, 18);
      if (s.t === 22) { try { G.YSK.I.evFx(e, { t: 'fx', fx: 'mist', sp: 'caster', d: [131, 145] }, H.x, H.y); } catch (x) {} }
      if (s.t === 29 && Math.hypot(H.x - (e.x + e.face * k * 1.3), (H.y - e.y) * 1.6) < k * 1.0 ) hitHero(e, 0.5, 1.4);
      if (s.t > durT(e, 'mist')) { s.ph = 'aim'; s.t = 0; } } }
  /* 輪入道：彈著滾＋火痕 → 煞車 → 喘氣（破綻）→ 空轉 → 再滾；一半血碎裂 → 頭暈在地上 */
  const WH = { sp: 0.06, roll: 190, wait: 100, brake: 30, pant: 160, wind: 36 };   /* sp＝每格位移（身高倍率，再乘方向 0.8～2.6）；wait＝時間到了還沒靠近主角，最多再滾多久 */
  /* 喘氣：借反彈的張嘴、閉嘴四格，腳點改回輪底（原圖是彈在空中的） */
  function pantAct(u) { if (u.act.pant || !u.act.bounce) return; const B = u.act.bounce.f; if (B.length < 6) return; const fr = (i, ms) => { const f = B[i].slice(); f[5] = f[3] - 1; f[6] = ms; return f; }; u.act.pant = { loop: true, f: [fr(3, 200), fr(4, 170), fr(5, 200), fr(4, 170)] }; }
  function breath(e, k) { if (!G.FX) return; if (G.FXV && !G.FXV.hkbreath) G.FXV.hkbreath = (f, a, c) => { f.x += f.vx; f.y -= 0.25; f.vx *= 0.95; const r = f.r * (0.5 + (1 - a) * 0.9), g = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, r); g.addColorStop(0, 'rgba(240,236,228,' + a * 0.6 + ')'); g.addColorStop(1, 'rgba(240,236,228,0)'); c.fillStyle = g; c.beginPath(); c.arc(f.x, f.y, r, 0, 6.283); c.fill(); };
    G.FX.push({ k: 'hkbreath', x: e.x + e.face * k * 0.22, y: e.y - k * 0.52, vx: e.face * k * 0.016, r: k * 0.2, t: 0, life: 34 }); }
  function wheelDir(e, s) { const a = rnd(-0.95, 0.95) + (Math.random() < 0.5 ? Math.PI : 0); s.vx = Math.cos(a) * 2.6; s.vy = Math.sin(a) * 1.4; if (!SC.walkable(e.x + Math.sign(s.vx) * 90, e.y)) s.vx = -s.vx; }   /* 左右分量至少六成，不會只在原地上下彈 */
  function wheelMove(e, s, k, q) { const sp = k * WH.sp * q, nx = e.x + s.vx * sp, ny = e.y + s.vy * sp; let hit = false;
    if (!SC.walkable(nx, e.y)) { s.vx = -s.vx; hit = true; } else e.x = nx; if (!SC.walkable(e.x, ny)) s.vy = -s.vy; else e.y = ny; e.face = Math.sign(s.vx) || e.face; return hit; }
  function wheel(e, s) { const k = kOf(e), u = unit(e); if (u) pantAct(u);
    if ((s.ph === 'in' || s.ph === 'roll' || s.ph === 'brake' || s.ph === 'pant' || s.ph === 'wind') && e.hp < e.hpMax * 0.5) { s.ph = 'break'; s.t = 0; playOnce(e, 'shatter'); SC.shake = Math.max(SC.shake || 0, 6); try { G.YSK.ELFX.go(e, 'blast', e.x, e.y - k * 0.4, {}, 40); } catch (x) {} return; }
    if (s.ph === 'in') { s.ph = 'roll'; s.t = 0; s.len = WH.roll + (s.i ? 200 : 0); wheelDir(e, s); }   /* 第二個晚一點才停，兩個輪流喘 */
    if (s.ph === 'roll') { if (s.bt > 0) { s.bt--; play(e, 'bounce', 1); } else play(e, 'roll', 1); vuln(e, 0.5, 2);
      if (wheelMove(e, s, k, 1)) { s.bt = durT(e, 'bounce'); SC.shake = Math.max(SC.shake || 0, 3); }
      if (s.t % 10 === 0 && u && u.fx && u.fx.fire_trail && G.YSK) G.YSK.ZN.push({ e, u, r: u.fx.fire_trail, x: e.x - e.face * k * 0.1, y: e.y, t: 0, life: 70, rr: k * 0.3, m: 0.25, sc: G.YSK.I.fxK(e, u) * 1.5, flip: e.face < 0 });
      if (Math.hypot(H.x - e.x, (H.y - e.y) * 1.6) < k * 0.55 && (s.hc || 0) < G.t) { if (hitHero(e, 1.0, 1.8, 0.5)) s.hc = G.t + 50; }
      const dx = H.x - e.x, near = Math.abs(dx) < k * 3.2 && dx * s.vx > 0; if (s.t >= s.len && (near || s.t >= s.len + WH.wait)) { s.ph = 'brake'; s.t = 0; s.bt = 0; } return; }   /* 時間到了，往主角滾過來時才煞車（停在打得到的地方） */
    if (s.ph === 'brake') { play(e, 'roll', 1); vuln(e, 1, 2); wheelMove(e, s, k, 1 - s.t / WH.brake); if (s.t % 5 === 0 && G.FX) G.FX.push({ k: 'dust', x: e.x + e.face * k * 0.3, y: e.y, t: 0, life: 22 }); if (s.t >= WH.brake) { s.ph = 'pant'; s.t = 0; } return; }
    if (s.ph === 'pant') { play(e, u && u.act.pant ? 'pant' : 'bounce', 1); vuln(e, 1.5, 2); if (s.t % 45 === 12) breath(e, k); if (s.t >= WH.pant) { s.ph = 'wind'; s.t = 0; wheelDir(e, s); e.face = Math.sign(s.vx) || e.face; } return; }
    if (s.ph === 'wind') { play(e, 'roll', 1); vuln(e, 1, 2); if (s.t % 7 === 0 && G.FX) G.FX.push({ k: 'dust', x: e.x - e.face * k * 0.35, y: e.y, t: 0, life: 20 }); if (s.t >= WH.wind) { s.ph = 'roll'; s.t = 0; s.len = WH.roll; } return; }
    if (s.ph === 'break') { vuln(e, 1, 2); if (s.t >= durT(e, 'shatter')) { s.ph = 'head'; s.t = 0; e.ratio = (e.r0 || e.ratio) * 0.5; } return; }
    if (s.ph === 'head') { play(e, 'dazed', 1); vuln(e, 1.5, 2); } }
  /* 一反木綿：盤旋 → 預警 → 低空掠過（掠到＝捲住）→ 低處停一下 → 拉高 */
  function ittan(e, s) { const k = kOf(e), U = G.FOEAI && G.FOEAI.U;
    if (s.ph === 'in' || s.ph === 'fly') { s.ph = 'fly'; play(e, 'fly', 1); vuln(e, 0.3, 2); const tx = H.x + (e.x > H.x ? 1 : -1) * k * 2.4, ty = Math.max(SC.y0 + 10, H.y - k * 0.4);
      e.x += (tx - e.x) * 0.02; e.y += (ty - e.y) * 0.02; if (!SC.walkable(e.x, e.y)) { e.x -= (tx - e.x) * 0.02; } e.face = Math.sign(H.x - e.x) || e.face;
      if (s.t > 150) { s.ph = 'aim'; s.t = 0; s.x0 = e.x; s.y0 = e.y; s.x1 = H.x + Math.sign(H.x - e.x) * k * 1.6; s.y1 = H.y; if (U) U.lane(e, e.x, e.y, s.x1, s.y1, k * 0.8, 45); } return; }
    if (s.ph === 'aim') { play(e, 'fly', 1); vuln(e, 0.3, 2); if (s.t >= 45) { s.ph = 'swoop'; s.t = 0; s.n = Math.max(1, durT(e, 'swoop')); playOnce(e, 'swoop'); } return; }
    if (s.ph === 'swoop') { vuln(e, 1, 2); const q = Math.min(1, s.t / s.n); e.x = s.x0 + (s.x1 - s.x0) * q; e.y = s.y0 + (s.y1 - s.y0) * q; if (!SC.walkable(e.x, e.y)) { const p = SC.snap ? SC.snap(e.x, e.y, 'walk', 200) : null; if (p) { e.x = p[0]; e.y = p[1]; } }
      if (!s.got && q > 0.35 && q < 0.85 && Math.hypot(H.x - e.x, (H.y - e.y) * 1.6) < k * 0.6 && H.hp > 0 && !(H.inv > 0)) { if (hitHero(e, 0.6, 0)) { s.got = 1; s.ph = 'wrap'; s.t = 0; s.mash = 0; playOnce(e, 'wrap'); if (G.HDEB) G.HDEB.set('bind', 120); } }
      if (q >= 1 && s.ph === 'swoop') { s.ph = 'low'; s.t = 0; } return; }
    if (s.ph === 'wrap') { e.x = H.x; e.y = H.y + 2; e.face = H.face || 1; H.st = H.st === 'dead' ? H.st : H.st; H.vx = 0; G.H._stn = Math.max(G.H._stn || 0, 2); vuln(e, 1.2, 2);
      const IN = G.IN; if (IN && (IN.atk || IN.c1) && !s.pr) { s.mash++; s.pr = 1; } else if (IN && !IN.atk && !IN.c1) s.pr = 0;
      if (s.t % 40 === 20) hitHero(e, 0.25, 0); if (s.t >= 120 - s.mash * 10) { s.ph = 'off'; s.t = 0; playOnce(e, 'shake_off'); G.H._stn = 0; if (G.HDEB && G.HDEB.clear) G.HDEB.clear('bind'); } return; }
    if (s.ph === 'off') { vuln(e, 1, 2); e.y -= 0.6; if (s.t >= durT(e, 'shake_off')) { s.ph = 'low'; s.t = 30; } return; }
    if (s.ph === 'low') { play(e, 'fly', 1); vuln(e, 1.6, 2); if (s.t > 90) { s.ph = 'fly'; s.t = 0; s.got = 0; } } }

  /* ---------- 畫面上方計數 ---------- */
  function drawHud() { const o = HK.on; if (!o || SC.id !== o.map || G.mode !== 'play') return; const left = Math.max(0, LIM - o.t) / 60, mm = Math.floor(left / 60), ss = String(Math.floor(left % 60)).padStart(2, '0');
    G.SUMI.task({ n: '百鬼　' + Math.min(100, o.n) + '／100', r: mm + ':' + ss, rc: left < 60 ? '#FF8A6A' : null, v: o.n / 100, w: 240 }); }

  /* ======================= 三、劇情 ======================= */
  const HW = () => G.HW;
  function face(n, dx) { if (n && n !== 1) n.face = dx > 0 ? 1 : -1; }
  function lock(n, a) { if (n && n !== 1) { n.hkA = a; n.hkT0 = G.t; n.act = a; n.ms = 0; } }   /* 指定動作：畫的時候蓋過路人自己的待機／走路（見下方 drawNpc） */
  /* 劇情零：村子的告示 */
  function hush() { if (G.AMB) for (const n of G.AMB.list.slice()) if (!n.hk) G.AMB.remove(n); }   /* 夜裡家家閉戶：路人先收起來（回村子會照常出現） */
  function story0() { const W = HW(); if (!W || W.sc || HK.on) return; F().hk_s0 = 1; G.SAVE.markDirty(); setNight(true); hush(); H.face = 1;
    let mt = null; W.add('n_matsu', H.x + 150, H.y - 10, '阿松', { hk: 1 }).then(n => { mt = n; face(n, -1); });
    W.run([{ wait: 40 },
      { say: () => clean([...G.LN('343_hyakki.1'),
        雪('我也感覺到了。……地底下，有什麼在翻身。', '地底的味道變了。像生鏽的鐵。'),
        ...G.LN('343_hyakki.2')]) },
      { fn: () => { if (mt && G.HW) G.HW.npcGo(mt, 314, 600, 2.2, true); }, wait: 50 },
      { say: G.LN('343_hyakki.3') }],
      night0); }
  const night0 = () => start({ onWin: story1, onFail: fail0, sub: '行列裡混進了發狂的妖怪' });
  function fail0() { G.DLG.start([...G.LN('343_hyakki.4'), { choice: [
      { label: '再守一次', then: [act(() => G.STORY.later(20, night0))] }, { label: '先喘口氣', then: G.LN('343_hyakki.5') }] }]); }
  function retry0() { const W = HW(); if (!W || W.sc || HK.on) return; setNight(true); hush(); W.run([{ wait: 30 }, { say: G.LN('343_hyakki.6') }], night0); }
  /* 劇情一：百鬼之後 */
  function story1() { const W = HW(); setNight(true); F().hk_s1 = 1; G.SAVE.markDirty(); if (G.TITLE) G.TITLE.check();
    let nu = null, sh = null, cr = null; const ex = Math.min(SC.def.w - 120, H.x + 420);
    W.add('n_hk_nurarihyon', ex + 80, H.y, '滑瓢', { hk: hkOf('n_hk_nurarihyon') }).then(n => { nu = n; face(n, -1); if (n) W.npcGo(n, H.x + 150, H.y, 1.4); });
    W.run([{ wait: 90 },
      { say: () => clean([...G.LN('343_hyakki.7'),
        ...(F().hkpre3 ? G.LN('343_hyakki.9')   /* r3.753.0：百鬼前兆見過幾次就換開場 */
          : F().hkpre2 ? G.LN('343_hyakki.10')
          : G.LN('343_hyakki.11')),
        ...G.LN('343_hyakki.8')]) },
      { fn: () => { W.add('n_hk_shirami', ex + 60, H.y + 30, '白霙', { hk: hkOf('n_hk_shirami') }).then(n => { sh = n; face(n, -1); if (n) W.npcGo(n, H.x + 230, H.y + 24, 1.6); }); }, wait: 70 },
      { say: () => clean([...G.LN('343_hyakki.12'), F().hkpre1 && !F().hkpre3 ? say('hk_shirami', '……又是你。') : null,
        say('hk_nurarihyon', F().hkpre3 ? '知道了。' : '知道了。……這位是我的副將，白霙。人們叫她雪女。'),
        ...G.LN('343_hyakki.13'),
        雪('地底下的東西，是什麼？', '地底下的東西，是什麼？'),
        ...G.LN('343_hyakki.14'),
        F().endBreak ? say('hk_nurarihyon', '……寶珠被打碎的那天，散開的不只是封印。有些東西往下沉，一路沉到了龍的夢裡。') : null,
        ...G.LN('343_hyakki.15')]) },
      { fn: () => { W.add('n_hk_yatagarasu', H.x - 40, H.y - 40, '八咫烏', { hk: hkOf('n_hk_yatagarasu') }).then(n => { cr = n; if (n) { n.x = H.x - 30; n.y = Math.min(SC.y1 - 10, H.y + 60); lock(n, 'land'); n.face = 1; } }); SC.shake = 6; }, wait: 80 },
      { fn: () => lock(cr, 'perch'), say: () => clean(G.LN('343_hyakki.16')) },
      { fn: () => lock(cr, 'takeoff'), wait: 40 }],
      () => { setNight(false); G.HUB.travel(0, '八咫烏的翅膀一振，村子的燈火就落到了腳下……', [nu, sh, cr].filter(n => n && n !== 1), CO); }); }

  /* 劇情二：海邊平原 */
  /* r3.749.0 身高照人物出圖身高表（成年男 400＝主角 1.047）：孩子、靠著睡的兩人原本都畫成大人高 */
  const HKH = G.HKH = { n_hk_nurarihyon: 1.073, n_hk_shirami: 0.968, n_hk_fuchine: 0.995, n_hk_chiyomaru: 0.667, n_hk_suzu: 0.615, n_hk_sleep_pair: 0.42, n_hk_yatagarasu: 1 }, hkOf = u => HKH[u] || 1;
  const CAST = { nu: ['n_hk_nurarihyon', '滑瓢', 640, 560, -1], sh: ['n_hk_shirami', '白霙', 470, 560, 1], ch: ['n_hk_chiyomaru', '千代丸', 520, 516, 1], su: ['n_hk_suzu', '鈴', 578, 516, -1], cr: ['n_hk_yatagarasu', '八咫烏', 900, 640, -1], fu: ['n_hk_fuchine', '淵音', 1180, 560, 1], sp: ['n_hk_sleep_pair', '千代丸與鈴', 560, 520, 1] };
  const live = {}; let gen = 0;
  function cast(list) { const g = gen; return Promise.all(list.map(k => { if (live[k]) return live[k]; const c = CAST[k]; return G.AMB.add(c[0], c[2], c[3], { name: c[1], hold: 1, pace: 0, hk: hkOf(c[0]), onTalk: () => talk(k) }).then(n => { if (!n || g !== gen || SC.id !== CO) { if (n) G.AMB.remove(n); return null; } n.face = c[4]; n.hk = hkOf(c[0]); n.onTalk = () => talk(k); live[k] = n;   /* 67_cast 會把 onTalk 換成委託選單，這裡蓋回來 */
      if (k === 'nu' || k === 'sh') n.pace = 1; if (k === 'ch' || k === 'su') { if (F().hk_s2) n.pace = 1; else lock(n, 'clap'); }   /* r3.885.0：事情結束後，滑瓢、白霙、兩個孩子在海邊走動 */ if (k === 'cr') lock(n, 'perch'); if (k === 'fu') lock(n, 'float_idle'); if (k === 'sp') lock(n, 'sleep_pair'); return n; }); })); }
  function story2() { const W = HW(); if (!W || W.sc) return; H.x = 300; H.y = 640; H.face = 1;
    cast(['nu', 'sh', 'ch', 'su']).then(() => W.run([{ wait: 30 },
      { say: () => clean([...G.LN('343_hyakki.17'),
        雪('（蹲下）我陪你們拍一會兒，好不好？', '（趴到兩個孩子旁邊）……我陪你們。不過我不會拍手。'),
        xueHere() ? say('hk_suzu', '姊姊會拍手鞠歌嗎？') : say('hk_suzu', '那你搖尾巴！'),
        xueHere() ? say('xue', '會。神社的孩子都會。') : say('shiro', '……只搖一下。'),
        ...G.LN('343_hyakki.18')]) }],
      () => { F().hk_s2a = 1; G.SAVE.markDirty(); defend(); })); }
  function retry2() { const W = HW(); if (!W || W.sc) return; cast(['nu', 'sh', 'ch', 'su']).then(() => W.run([{ wait: 30 }, { say: G.LN('343_hyakki.19') }], () => defend())); }
  function defend() { const N = SC.def.nodes, B = [N.beach1, N.beach2, N.beach3], L = Math.max(70, lv());
    SC.lock.west = '結界還在被攻擊'; bgSt = -1;
    G.HW.startFight2({ map: CO, title: '守住結界', sub: '別讓黑霧碰到朱柱', label: '第', from: B, guard: { x: 548, y: 500, r: 120, name: '結界' },
      waves: [{ t: ['fuka_ashigaru', 'fuka_ryoshi', 'fuka_kikori'], n: 8, lv: 0 }, { t: ['fuka_sohei', 'fuka_kaji', 'kyocho', 'fuka_ashigaru'], n: 10, lv: 1 },
        { t: ['fuka_ryoshi', 'fuka_kikori', 'fuka_sohei', 'kyocho', 'fuka_kaji'], n: 12, lv: 2, elite: '妖虎', eliteT: 'yoko_tora', eliteK: 5, eliteSub: '黑霧裡走出一隻大老虎' }],
      onWin: () => { delete SC.lock.west; after2(); }, onFail: () => { delete SC.lock.west; HW().run([{ say: G.LN('343_hyakki.20') }], () => defend()); } }); }
  function after2() { F().hk_s2 = 1; G.SAVE.markDirty(); for (const k of ['ch', 'su']) if (live[k]) lock(live[k], 'cheer');
    HW().run([{ say: () => clean(G.LN('343_hyakki.21')) }],
      () => { for (const k of ['ch', 'su']) if (live[k]) { lock(live[k], null); live[k].pace = 1; } bgSt = -1; bgState(0); cast(['cr']); }); }
  /* 平時的對話（據點） */
  const TALK = { nu: () => [say('hk_nurarihyon', pick(['浪退得很慢。……急也沒用。', '飯糰？……三天前的，不要了。', '那排岩峰，是牠的背。']))],
    sh: () => [say('hk_shirami', pick(['結界我看著。你先顧好自己。', '大人又在偷懶。', '孩子們睡了。小聲一點。']))],
    ch: () => [say('hk_chiyomaru', pick(['我一點都不累！', '鈴睡著的時候，我一個人拍。']))], su: () => [say('hk_suzu', pick(['狗狗呢？', '手鞠歌，你會唱嗎？']))],
    cr: () => G.LN('343_hyakki.22'), fu: () => [say('hk_fuchine', pick(['那孩子睡得很好。……你聽，浪聲變慢了。', '我會一直在這裡。夢的邊上，總要有人守著。', '海面上那排岩峰，是牠的背。牠在夢裡翻了個身，很輕。']))] };
  /* 守護之龍劇情後：海邊換成白天的底圖（天亮了），常駐三人＋座敷童子＋八咫烏 */
  const day = () => !!F().dr_done || !!F().dr_m6;
  function dayBase() { if (!day()) return Promise.resolve(); const MF = G.MAPFX; if (MF && MF.TAB && MF.TAB.T_hk_coast_day) MF.TAB[CO] = MF.TAB.T_hk_coast_day;
    return G.ASSET.img('T_hk_coast_day', 'a/m/T_hk_coast_day.webp').then(im => { G.IMG[CO + '_base'] = im; bgSt = -1; }, () => {}); }
  /* 劇情九　海邊平原（後日談） */
  function story9() { const W = HW(); if (!W || W.sc) return; H.x = 330; H.y = 640; H.face = 1;
    cast(['nu', 'sh', 'sp', 'fu', 'cr']).then(() => W.run([{ wait: 40 },
      { say: () => clean([...G.LN('343_hyakki.23'),
        雪('那我們會常來。帶飯糰來。', '……下次來，我叼飯糰來。'), ...G.LN('343_hyakki.24')]) }],
      () => { const f = F(); f.dr_done = 1; G.SAVE.markDirty(); if (live.sp) { G.AMB.remove(live.sp); delete live.sp; } cast(['ch', 'su']); if (G.DRAGON && G.DRAGON.reward) G.DRAGON.reward('done');
        G.UI.banner('守護之龍', '巨龍睡回去了　百鬼夜行開始在各地借路'); })); }
  function talk(k) { if (k === 'cr') return G.DLG.start(TALK.cr(), crowMenu); const nm9 = { nu: '滑瓢', sh: '白霙', ch: '千代丸', su: '鈴', fu: '淵音' }[k], d9 = nm9 && Math.random() < 0.65 ? G.AMB.dayLine(G.AMB.list.find(n => n.name === nm9)) : null, f = d9 ? () => d9 : TALK[k], M = F().dr_done && G.DRGEAR && G.DRGEAR.menu && G.DRGEAR.menu[k]; if (f) G.DLG.start(f(), M ? () => G.STORY.later(4, M) : undefined); }   /* 篇章完成後：淵音／白霙／滑瓢多一層選單（346） */
  function crowMenu() { G.DLG.start([...G.LN('343_hyakki.25'), { choice: [
      { label: '回水車村', then: [act(() => G.HUB.travel(0, '八咫烏把你們放在村口……', [], VIL))] },
      { label: '回神社', then: [act(() => G.HUB.travel(0, '八咫烏繞著神社飛了一圈才落下……', [], 'hub_shrine'))] },
      { label: '再待一會兒', then: [] }] }]); }

  /* ======================= 四、守護之龍劇情後：世界事件（隨機地圖） ======================= */
  const WEV_GAP = 60 * 60 * 1000, WEV_WIN = 30 * 60 * 1000;
  const calm = () => G.mode === 'play' && !(G.DLG && G.DLG.active()) && !SC.trans && !(G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) && !G.E.some(e => e.st !== 'dead' && e.hp > 0 && !e.ally && (e.delay || 0) <= 0);
  function wideMaps() { const D = G.D.scenes, seen = (G.SAVE.data.seen) || {}, out = []; for (const id in D) { const d = D[id], M = (G.WORLD && G.WORLD.meta && G.WORLD.meta[id]) || {};
      if (!seen[id] || d.safe || d.town || M.town || d.quest || /^(hub_|T_|D_|A_|BG_)/.test(id) || !d.outer) continue; const xs = d.outer.map(p => p[0]); if (Math.max(...xs) - Math.min(...xs) < 1100) continue; out.push(id); } return out; }
  function wevTick() { const f = F(); if (!f.dr_done || HK.on) return; const now = Date.now(), w = f.hk_w;
    if (w && !w.done && now < w.until) { if (SC.id === w.map && calm()) { w.done = 1; G.SAVE.markDirty(); start({ pool: POOL_C.concat(POOL_V), sub: '今夜的行列從這裡借路', onWin: () => wevWin(), onFail: () => {} }); } return; }
    if (now - (f.hk_wT || 0) < WEV_GAP || !calm()) return; const L = wideMaps(); if (!L.length) return; const m = pick(L); f.hk_w = { map: m, until: now + WEV_WIN }; f.hk_wT = now; G.SAVE.markDirty();
    G.UI.banner('世界事件：百鬼夜行', '今夜百鬼借道「' + ((G.D.scenes[m] || {}).name || '') + '」'); }
  function wevWin() { const L = lv(), ex = Math.round(80 * L), gd = Math.round(30 * L); if (G.RPG && G.RPG.gainExp) G.RPG.gainExp(ex); if (G.RPG) { G.RPG.d().gold += gd; G.SAVE.markDirty(); } if (G.DRGEAR) G.DRGEAR.wick(3); G.UI.banner('百鬼夜行', '行列走遠了　經驗 +' + ex + '　錢 +' + gd); }
  HK.test = k => { if (k === 'world') { F().dr_done = 1; F().hk_wT = 0; F().hk_w = null; } else if (k === 'night') start({ onWin: () => G.UI.toast('數完了'), onFail: () => G.UI.toast('超時') }); else if (k === 'coast') { F().hk_s1 = 1; G.HUB.travel(0, '', [], CO); } else if (k === 'reset') { for (const x of ['hk_s0', 'hk_s1', 'hk_s2a', 'hk_s2']) delete F()[x]; } };
  HK.start = start; HK.stop = stop; HK.elite = (t, nm) => { const o = HK.on; if (!o) return; G.QST.load([t]).then(() => { const e = mkElite(t, nm || t, 0); if (e) { o.elites.push(e); o.eSp = 2; } }); };

  /* r3.842.0：守護之龍列進任務頁（原本全破後要剛好走回第一章的聚落才會開始，也看不到下一步去哪） */
  const DRSTEP = [['hk_s1', '回水車村看看', VIL], ['hk_s2', '到海邊平原，守住結界', CO], ['dr_m1', '從巨龍的尾巴上去', 'HK_H02'], ['dr_m2', '穿過龍身，打碎結晶', 'HK_H03'], ['dr_m3', '和白霙一起凍住地脈', 'HK_H04'],
    ['dr_m4', '到龍頭找裂縫', 'HK_H05'], ['dr_m5', '走進龍的身體裡', 'HK_H06'], ['dr_m6', '到心室，讓巨龍睡回去', 'HK_H07'], ['dr_done', '回海邊平原找滑瓢他們', CO]];
  if (G.QST.extra) G.QST.extra.push(() => { if (!open() || F().dr_done) return []; const r = DRSTEP.find(x => !F()[x[0]]); return r ? [{ kind: '守護之龍', title: '守護之龍', text: r[1], map: r[2] }] : []; });

  /* ======================= 四之二、千代丸和鈴（r3.844.0） =======================
   * 守護之龍結束後（dr_done），每次來海邊平原抽一件，不連續同一件；台詞：2026-12-25_0920_DIALOGUE_B2_BLOCK_KIDS_v1 第二節。
   * 「第一個家」只有一次：海邊 → 溪橋古道的舊屋子（勘婆）→ 回海邊、水車聚落各有後續。「出門玩」在各地的村子偶爾遇到。
   * 存檔：G.SAVE.data.hkd = { last 上次那件, n:{代號:次數}, sb 撿到的小海坊主（1 養著、2 走之前、3 走了）, home（1 去舊屋、2 回來了、3 說過）, out（在哪個村子遇過）, outS（白霙說過沒） } */
  const KID = (() => { const DD = () => { const s = G.SAVE.data; s.hkd = s.hkd || {}; s.hkd.n = s.hkd.n || {}; return s.hkd; }, dirty = G.FN.dirty, SU = t => say('hk_suzu', t);
    const OBJ = G.FN.objImg, RICE = 'a/ic2/gift_onigiri.webp', PQ = { id: 'hkd', title: '', steps: [] }, gift = (k, q) => G.EV.H.reward({ lv: Math.max(70, lv()) }, k, q), XM = () => G.MYE && G.MYE.X, elx = (n, x, y, l) => { const m = XM(); m && m.elx(n, x, y, l); }, ask = (S, L, o) => XM().ask(S, L, o);
    const at = (S, x, y, label, fn, kind) => S.pt('k', x, y, label, () => { S.rm('k'); fn(); }, { obj: null, free: 1, kind: kind || 'talk' });
    const act2 = (k, a, t, S) => { const n = live[k]; if (!n) return; lock(n, a); if (t && S) S.later(t, () => lock(n, 'idle')); };
    /* 兩個孩子在畫面上走動：先解開固定動作 */
    const go = (S, k, x, y, cb, spd) => { const n = live[k]; if (!n) return cb && cb(); lock(n, 'idle'); S.walk({ n, q: [] }, x, y, () => { n.st = 'idle'; lock(n, 'idle'); cb && cb(); }, spd || 1.6); };
    const home = S => { const c = CAST; go(S, 'ch', c.ch[2], c.ch[3]); go(S, 'su', c.su[2], c.su[3]); };
    const done = (S, id, w) => { const d = DD(); d.n[id] = (d.n[id] || 0) + 1; d.last = id; dirty(); S.later(w || 60, () => S.end()); };
    const E = {
      /* 1 狗狗來了 */
      dog: { ok: () => XM().inP('shiro'), run(S) { const n = live.su; at(S, n.x, n.y + 4, '鈴', () => { if (DD().n.dog) return S.say(G.LN('343_hyakki.26'), () => { act2('su', 'clap', 90, S); done(S, 'dog'); });
          act2('su', 'point'); S.say(G.LN('343_hyakki.27'), () => { lock(live.su, 'idle'); S.later(14, () => { act2('su', 'clap', 80, S); S.say(G.LN('343_hyakki.28'), () => { gift(1.2); done(S, 'dog', 90); }); }); }); }); } },
      /* 2 抓到你了 */
      tag: { run(S) { const n = live.ch; at(S, n.x, n.y + 4, '千代丸', () => S.say(G.LN('343_hyakki.29'), () => { const got = {}; go(S, 'ch', 900, 640, () => { got.go = 1; }, 3.2); go(S, 'su', 700, 590, () => { act2('su', 'yawn'); }, 1.8); let vx = 1.9;
          const f = S.every(() => { const c = live.ch, s = live.su, k = HH() * S0(c.y); if (!got.ch && got.go) { const dx = c.x - H.x, dy = c.y - H.y, d = Math.hypot(dx, dy); if (d < k * 3) { let x = c.x + (dx / (d || 1)) * vx, y = c.y + (dy / (d || 1)) * vx * 0.7; if (x < 260 || x > 1300) x = c.x; if (y < 540 || y > 760) y = c.y + (y < 540 ? 1 : -1) * vx; if (SC.walkable(x, y)) { c.x = x; c.y = y; } else if (SC.walkable(c.x, y)) c.y = y; c.st = 'walk'; c.tx = c.x; c.ty = c.y; c.spd = 0; c.face = dx > 0 ? 1 : -1; } else { c.st = 'idle'; } vx = Math.max(1.0, vx - 0.0008); if (d < 36) { got.ch = 1; c.st = 'idle'; lock(c, 'cheer'); S.say(G.LN('343_hyakki.30'), end); return; } }
            if (!got.su && got.go && Math.hypot(s.x - H.x, s.y - H.y) < 40) { got.su = 1; S.say(G.LN('343_hyakki.31'), end); } });
          function end() { if (!got.ch || !got.su) return; S.off(f); lock(live.ch, 'idle'); lock(live.su, 'idle'); S.say(G.LN('343_hyakki.32'), () => { gift(1.4); home(S); done(S, 'tag', 200); }); } })); } },
      /* 3 睡著的守夜人 */
      sleep: { run(S) { for (const k of ['ch', 'su']) if (live[k]) { live[k].x0k = live[k].x; live[k].x = -5000; } const c = CAST.sp; let sp = null; G.AMB.add(c[0], c[2], c[3], { name: '', hold: 1, pace: 0, noAct: 1, hk: hkOf(c[0]) }).then(n => { sp = n; if (n) { n.hk = hkOf(c[0]); n._qsKeep = 1; lock(n, 'sleep_pair'); } }); S.z.kidBack = () => { for (const k of ['ch', 'su']) if (live[k] && live[k].x < -900) { live[k].x = CAST[k][2]; live[k].y = CAST[k][3]; } if (sp) G.AMB.remove(sp); };
          at(S, c[2], c[3] + 6, '千代丸和鈴', () => S.say(G.LN('343_hyakki.33'), () => S.fight('海上來的黑影', [{ t: ['isoonna', 'umibozu', 'enemy_ningyo'], n: 6 }], () => { S.z.kidBack(); S.z.kidBack = null; H.x = Math.max(300, Math.min(900, H.x)); act2('su', 'wake'); act2('ch', 'rub_eyes');
            S.later(30, () => S.say(G.LN('343_hyakki.34'), () => { gift(1.8, 1); act2('ch', 'idle'); act2('su', 'yawn'); done(S, 'sleep', 100); })); })), 'look'); } },
      /* 4 飯糰 */
      rice: { run(S) { const n = live.su; at(S, n.x, n.y + 4, '千代丸和鈴', () => { const P = [S.prop(OBJ('bento_box'), 549, 540, { wk: 0.95 })]; act2('su', 'point'); act2('ch', 'cheer');
          ask(S, G.LN('343_hyakki.35'), [
            ['梅子給鈴', G.LN('343_hyakki.36'), () => { P.forEach(p => S.drop(p)); act2('su', 'clap', 90, S); lock(live.ch, 'idle'); gift(1.2); done(S, 'rice', 100); }],
            ['梅子給千代丸', G.LN('343_hyakki.37'), () => { P.forEach(p => S.drop(p)); act2('su', 'clap', 90, S); lock(live.ch, 'idle'); gift(1.2); done(S, 'rice', 100); }]]); }); } },
      /* 5 撿到的東西（養到好＝之後再來兩次各有一段） */
      found: { ok: () => !DD().sb && !DD().n.found, run(S) { const n = live.ch, p = S.pet('umibozu', n.x - 34, n.y + 2, 0.34, { face: 1 }); at(S, n.x, n.y + 4, '千代丸', () => ask(S, G.LN('343_hyakki.38'), [
            ['養到好', G.LN('343_hyakki.39'), () => { DD().sb = 1; act2('ch', 'cheer', 90, S); act2('su', 'clap', 90, S); p.hop = 3; done(S, 'found', 120); }],
            ['現在就送牠回去', [], () => { const m = S.pet('umibozu', 1330, 400, 2.4, { face: -1, a: 0 }); S.cam(1050, 480); S.go(p, 1290, 520, null, 2.6); const f = S.every(() => { m.a = Math.min(0.85, m.a + 0.008); }); S.later(130, () => S.say(G.LN('343_hyakki.40'), () => { S.off(f); const g = S.every(() => { m.a -= 0.012; p.a = Math.max(0, m.a); if (m.a <= 0) { S.off(g); S.drop(m); S.drop(p); elx('landing_splash', 1290, 510, 40); S.cam(); S.say(G.LN('343_hyakki.41'), () => { DD().sb = 3; gift(2.4, 2); done(S, 'found', 60); }); } }); })); }]])); } },
      found2: { ok: () => DD().sb === 1, first: 1, run(S) { const n = live.su, p = S.pet('umibozu', n.x + 40, n.y + 6, 0.34, { face: -1 }), r = S.prop(OBJ('red_cord'), p.x, p.y + 1, { wk: 0.2, bob: -HH() * S0(p.y) * 0.34 }); void r; at(S, p.x, p.y + 4, '小海坊主', () => S.say(G.LN('343_hyakki.42'), () => { p.hop = 3; DD().sb = 2; done(S, 'found2', 90); }), 'look'); } },
      found3: { ok: () => DD().sb === 2, first: 1, run(S) { const p = S.pet('umibozu', 1000, 560, 0.34, { face: 1 }); at(S, p.x, p.y + 4, '小海坊主', () => S.go(p, 1250, 525, () => { p.face = -1; p.hop = 4; S.say(G.LN('343_hyakki.43'), () => { elx('landing_splash', p.x, p.y, 40); S.off2(p, 1, null, 2); DD().sb = 3; gift(2, 1); done(S, 'found3', 110); }); }, 1.4), 'look'); } },
      /* 6 金色的 */
      gold: { run(S) { const n = live.su; at(S, n.x, n.y + 4, '鈴', () => { act2('su', 'point'); S.say(G.LN('343_hyakki.44'), () => { S.cam(900, 600); G.QST.load(['kinkasa']).then(() => { if (!S.on) return; const e = G.spawnOni(820, 640, 0, Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1) - 1), 'kinkasa'); if (!e) return S.end(); e._qstg = 1; e.elite = '金色的妖怪'; e.hp = e.hpMax = Math.round(e.hpMax * 3); e.noDrop = 1; const f0 = SC.def.safe; SC.def.safe = false;
            S.say(G.LN('343_hyakki.45'), () => { S.cam(); const end = (ok) => { S.off(f); SC.def.safe = f0; lock(live.su, 'idle'); S.later(30, () => S.say(ok ? [SU('我就說吧。')] : G.LN('343_hyakki.46'), () => { if (ok) gift(3.2, 2); done(S, 'gold'); })); };
              const f = S.every(() => { if (e.st === 'dead' || e.hp <= 0) return end(1); e.stun = Math.max(e.stun || 0, 4); if (e.st !== 'hurt') e.st = 'walk'; const t0 = (e._kt = (e._kt || 0) + 1), v = t0 > 900 ? 2.6 : e.flash > 0 ? 0.6 : 1.75, tx = 1420, ty = 560 + Math.sin(S.t * 0.03) * 60, d = Math.hypot(tx - e.x, ty - e.y); e.x += (tx - e.x) / d * v; e.y += (ty - e.y) / d * v; e.face = 1; if (S.t % 24 === 0) elx('holy_glint', e.x, e.y - 24, 30); if (e.x > 1400) { S.smoke(e.x, e.y, 1.2); e.noDrop = 1; e.hp = 0; e.st = 'dead'; e.t = 99; end(0); } }); }); }); }); }); } },
      /* 7 第一個家（海邊這一段） */
      home: { ok: () => !DD().home && Object.keys(DD().n).length >= 2, run(S) { const n = live.su; at(S, n.x, n.y + 4, '鈴', () => S.say(G.LN('343_hyakki.47'), () => { DD().home = 1; DD().last = 'home'; dirty(); S.end(); G.HUB.travel(0, '兩個孩子一人牽著一隻手，走在前面……', [], 'W_R01_03'); })); } },
      home2: { ok: () => DD().home === 2, first: 1, run(S) { const n = live.sh; at(S, n.x, n.y + 4, '白霙', () => S.say(G.LN('343_hyakki.48'), () => { DD().home = 3; done(S, 'home2'); })); } },
      /* 8 出門玩：回到海邊 */
      out2: { ok: () => DD().out && !DD().outS, first: 1, run(S) { const n = live.sh; at(S, n.x, n.y + 4, '白霙', () => S.say(G.LN('343_hyakki.49'), () => { DD().outS = 1; done(S, 'out2'); })); } } };
    const S0 = G.FN.depth; let force = null;
    /* 海邊：人都站好以後抽一件 */
    function coast(n) { if (SC.id !== CO || !F().dr_done) return; if (!XM() || !live.ch || !live.su || !live.sh || SC.trans || G.DLG.active() || (G.HUB && G.HUB.card)) return (n || 0) < 60 ? G.STORY.later(12, () => coast((n || 0) + 1)) : 0; if (G.QSTAGE.Z || HK.on || (G.HW && G.HW.fight)) return; const d = DD(), ks = Object.keys(E), ok = k => !E[k].ok || E[k].ok(); let k = force && E[force] ? force : null; force = null;
      if (!k) { const f = ks.filter(k => E[k].first && ok(k)); if (f.length) k = f[0]; else { const c = ks.filter(k => !E[k].first && k !== d.last && ok(k)), m = Math.min(...c.map(k => d.n[k] || 0)); k = pick(c.filter(k => (d.n[k] || 0) === m)); } } if (!k) return;
      KID.last = k; G.QSTAGE.scene({ q: PQ, map: CO, quiet: false }, S => { S.here('千代丸', '鈴', '白霙', '滑瓢', '千代丸、鈴'); E[k].run(S); const z = S.z, t = setInterval(() => { if (G.QSTAGE.Z !== z) { clearInterval(t); if (z.kidBack && SC.id === CO) z.kidBack(); } }, 400); }); }
    /* 溪橋古道的舊屋子 */
    function oldHouse(n) { if (SC.id !== 'W_R01_03' || DD().home !== 1) return; if (SC.trans || G.DLG.active() || (G.HUB && G.HUB.card) || !XM()) return (n || 0) < 60 ? G.STORY.later(12, () => oldHouse((n || 0) + 1)) : 0; if (G.QSTAGE.Z) return;
      G.QSTAGE.scene({ q: PQ, map: 'W_R01_03', quiet: true }, S => { S.here('千代丸', '鈴'); const X0 = 1300, Y0 = 548; H.x = 1050; H.y = 600; H.face = 1; const hk = u => ({ hk: hkOf(u), r: hkOf(u) }); 
        const c = S.who('n_hk_chiyomaru', '千代丸', 1100, 588, Object.assign({ face: 1 }, hk('n_hk_chiyomaru'))), s = S.who('n_hk_suzu', '鈴', 1140, 612, Object.assign({ face: 1 }, hk('n_hk_suzu'))); for (const [h9, u] of [[c, 'n_hk_chiyomaru'], [s, 'n_hk_suzu']]) S.act(h9, n9 => { n9.hk = hkOf(u); });
        S.cam(1220, 540);
        S.later(50, () => S.say(G.LN('343_hyakki.50'), () => { S.walk(s, X0 + 10, Y0 + 26, () => S.say(G.LN('343_hyakki.51'), () => { const o = S.who('n_p_okan', '勘婆', 1470, 590, { pid: 'okan', face: -1 }); S.walk(o, X0 + 110, Y0 + 30, () => S.say(G.LN('343_hyakki.52'), () => { S.walk(c, X0 - 40, Y0 + 32, () => {
            ask(S, G.LN('343_hyakki.53'), [
              ['他們說，飯糰很好吃', G.LN('343_hyakki.54'), () => fin7(S, c, s, 'tell')],
              ['不說，讓他們坐在她旁邊', [], () => { const y = Y0 + 32; S.walk(c, X0 + 62, y, () => {}, 1.4); S.walk(s, X0 + 158, y, () => S.say(G.LN('343_hyakki.55'), () => fin7(S, c, s, 'sit')), 1.4); }]]); }, 1.6); }), 1.1); }), 2.6); })); }); }
    function fin7(S, c, s, v) { const d = DD(); d.home = 2; d.homeV = v; dirty(); S.cam(); S.do(s, 'clap'); gift(3, 2); S.later(170, () => { S.end(); }); }
    /* 水車聚落的勘婆：之後每次經過 */
    const VG = ['T_ashihomura', 'T_higashimura', 'W_R05_05', 'T_akebi', 'T_kawagishi'];
    function town(id) { const d = DD(); if (id === VIL && d.home >= 2) { let t = 0; const f = () => { if (SC.id !== VIL || t > 900) return; t++; const n = G.NPC.find(o => o && o.name === '勘婆' && o.x > -900) || ((G.HUB && G.HUB.marks) || []).find(m => m && m.label === '勘婆' && m.x > -900); if (n && !G.DLG.active() && Math.hypot(H.x - n.x, (H.y - n.y) * 1.4) < 95) { G.DLG.start(G.LN('343_hyakki.56'), () => { H.hp = H.hpMax; const c = G.SHOP && G.SHOP.cons && G.SHOP.cons(); if (c) { c.herb = Math.min(20, (c.herb || 0) + 1); G.UI.toast('生命補滿　止血草藥 +1'); } }); return; } G.STORY.later(12, f); }; G.STORY.later(80, f); return; }
      if (!F().dr_done || !VG.includes(id) || !XM()) return;
      if (d.out === id && !d.soup) { G.STORY.later(60, () => { if (SC.id !== id) return; const p = G.MEV.at(-150, 30); G.AMB.add('n_t_human_townswoman', p[0], p[1], { name: '村裡的人', hold: true, pace: 1, px: p[0], py: p[1], noMerge: 1, own: 1, onTalk: () => G.DLG.start(G.LN('343_hyakki.57'), () => { if (!d.soup) { d.soup = 1; dirty(); G.BUFF && G.BUFF.add('exp', 10, 36000); H.hp = H.hpMax; G.UI.toast('生命補滿'); } }) }); }); return; }
      if (d.out || (!KID.fout && Math.random() >= 0.15)) return; KID.fout = 0;
      G.STORY.later(70, () => { if (SC.id !== id || G.QSTAGE.Z || G.QST.mapBusy(id)) return; G.QSTAGE.scene({ q: PQ, map: id, quiet: false }, S => { S.here('千代丸', '鈴'); const p = G.MEV.at(190, 10), T = [['n_hk_chiyomaru', '千代丸', -26, 1], ['n_hk_suzu', '鈴', 26, -1]].map(([u, nm, dx, f]) => { const h9 = S.who(u, nm, p[0] + dx, p[1], { face: f, r: hkOf(u) }); S.act(h9, n9 => { n9.hk = hkOf(u); n9.x = p[0] + dx; n9.y = p[1]; }); return h9; }), b = S.prop(OBJ('temari'), p[0], p[1] + 8, { wk: 0.5 }); void b;
        const f = S.every(() => { if (S.t % 130 === 10) S.do(T[(S.t / 130 | 0) % 2], 'clap'); }); at(S, p[0], p[1] + 12, '千代丸和鈴', () => S.say(G.LN('343_hyakki.58'), () => { S.off(f); d.out = id; dirty(); gift(1.4); S.later(40, () => S.end()); })); }); }); }
    /* 舊屋子（和廊下的兩個飯糰）：去過以後就一直在那裡 */
    (function deco() { if (!G.QSTAGE || !G.QSTAGE.DECO) return G.WAIT(deco, 80); G.QSTAGE.DECO.push({ map: 'W_R01_03', when: () => (DD().home || 0) >= 1, props: [[OBJ('zashiki_house'), 1300, 548, { wk: 4.6 }], [RICE, 1326, 551, { wk: 0.3, bob: -14 }], [RICE, 1348, 551, { wk: 0.3, bob: -14 }]] }); })();
    /* 正要去舊屋子：那張圖先不出別的事件（22_event 會問） */
    const busy = id => id === 'W_R01_03' && DD().home === 1;
    return { E, coast, oldHouse, town, busy, D: DD, force: k => { force = k; }, fout: 0 }; })();
  G.HKID = KID;

  /* ======================= 五、掛勾 ======================= */
  const en0 = G.STORY.onEnter.bind(G.STORY);
  G.STORY.onEnter = function (id) { en0(id); gen++; for (const k in live) delete live[k]; bgSt = -1; try { KID.town(id); } catch (x) { console.warn('hkd', x); }
    if (HK.on && id !== HK.on.map) { HK.on = null; setNight(false); }
    if (id === CO) { Promise.all([obLoad(), dayBase()]).then(() => { G.STORY.later(2, () => bgState(0)); }); G.STORY.later(30, () => { if (SC.id !== CO) return; const f = F(); if (f.hk_s1 && !f.hk_s2) { if (f.hk_s2a) retry2(); else story2(); } else if (f.dr_m6 && !f.dr_done) story9(); else cast(['nu', 'sh', 'ch', 'su', 'cr'].concat(f.dr_done ? ['fu'] : [])).then(() => { if (f.dr_done) G.STORY.later(40, () => KID.coast()); }); }); }
    else if (id === 'W_R01_03' && G.SAVE.data.hkd && G.SAVE.data.hkd.home === 1) G.STORY.later(40, () => KID.oldHouse());
    else if (id === VIL && open() && !F().hk_s1) { obLoad(); G.STORY.later(45, () => { if (SC.id !== VIL || HK.on || (G.HW && G.HW.sc)) return; if (!F().hk_s0) story0(); else retry0(); }); } };
  /* 防守戰：沒跟主角纏鬥的腐化妖怪往結界走（不然站遠一點結界就永遠不會被碰到） */
  function march(f) { if (G.mode !== 'play' || (G.DLG && G.DLG.active())) return; const g = f.guard; for (const e of G.E) { if (!e.hwq || e.st !== 'walk' || e.hp <= 0 || e.mv || e.stun > 0) continue;
      const k = HH() * S(e.y); if (Math.hypot(H.x - e.x, (H.y - e.y) * 1.5) < k * 2.2) continue; const dx = g.x - e.x, dy = g.y + 20 - e.y, d = Math.hypot(dx, dy); if (d < g.r * 0.7) continue;
      const v = Math.min(d, 1.1 * S(e.y)), nx = e.x + dx / d * v, ny = e.y + dy / d * v; if (SC.walkable(nx, ny)) { e.x = nx; e.y = ny; e.face = Math.sign(dx) || e.face; } } }
  const ss0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { ss0(); try { step(); if (SC.id === CO && G.HW && G.HW.fight && G.HW.fight.guard) { const d = G.HW.fight.dur; march(G.HW.fight); bgState(d > 75 ? 0 : d > 50 ? 1 : d > 25 ? 2 : 3); } if (G.t % 60 === 0) wevTick(); } catch (x) { console.warn('hyakki', x); } };
  const ob0 = G.STORY.objective.bind(G.STORY); G.STORY.objective = function () { const o = HK.on; if (!G._mainOnly && o && SC.id === o.map) return '百鬼夜行　' + Math.min(100, o.n) + '／100'; return ob0(); };
  (function hkN() { if (!G.drawNpc) return G.WAIT(hkN, 60); const dn = G.drawNpc; G.drawNpc = function (n) { if (n && n.hkA && n.un && n.un.act[n.hkA] && n.st !== 'walk') { n.act = n.hkA; n.ms = (G.t - n.hkT0) * TK; } return dn.apply(this, arguments); }; })();
  (function hkD() { if (!G.drawLoot || !G.UI || !G.UI.draw) return G.WAIT(hkD, 60); const d0 = G.drawLoot; G.drawLoot = function () { try { drawGround(); } catch (x) {} return d0.apply(this, arguments); };
    const u0 = G.UI.draw; G.UI.draw = function () { try { drawLan(); } catch (x) {} u0.apply(this, arguments); try { drawHud(); } catch (x) {} }; })();
  /* ======================= r3.753.0　地圖事件（百鬼前兆＋外傳兄妹共用小引擎 G.MEV） =======================
   * e = { id, u, name, hk, when(), on(mapId), auto(靠近自動開始)／talk(e)（按對話）, dx, dy }
   * ・進圖＋每秒檢查一次：符合就把人放在地圖中央附近（AMB.add，換圖自動清掉）。同一張圖只放一次。
   * ・戰鬥：MEV.fight 借 G.HW.startFight（只認 hwq 怪）；打的期間暫停這張圖的一般出怪（探索圖的批次）。
   * ・錯過、死掉、離開：旗標沒寫，下次進圖再出現；都不擋主線。 */
  const MEV = G.MEV = { L: [], add(e) { MEV.L.push(e); } };
  const otherFight = () => !!((G.BOSS && G.BOSS.enc && !G.BOSS.enc.done && G.E.some(e => e.boss && e.st !== 'dead' && e.hp > 0)) || (G.EV && G.EV.cur && G.E.some(e => e.ev && e.st !== 'dead' && e.hp > 0)));   /* 世界事件只在真的有事件怪在場時才等（受傷旅人、行商之類不擋） */   /* r3.755.0：世界頭目、世界事件進行中，地圖事件先等 */
  const mBusy = () => otherFight() || G.mode !== 'play' || G.DLG.active() || (G.HW && (G.HW.fight || G.HW.sc)) || SC.trans || (G.MENU && G.MENU.open) || HK.on || !!(G.QSTAGE && G.QSTAGE.busy && G.QSTAGE.busy());   /* r3.849.0：任務的戲、護送、守點正在進行 → 地圖事件先等 */
  const mAt = (dx, dy) => { const d = SC.def, n = d.nodes || {}, c = n.center || d.start || [d.w / 2, d.h / 2], p = [c[0] + (dx || 0), c[1] + (dy || 0)]; return (SC.snap && SC.snap(p[0], p[1], 'open', 240)) || (SC.snap && SC.snap(p[0], p[1], 'walk', 260)) || p; };
  MEV.at = mAt; MEV.here = () => MEV.L.filter(e => e._n && !e._go && !e.auto && e._map === SC.id && e._n.x > -900 && !e._n.march && !e._n.evOff && !(e._n.alpha < 0.3)).map(e => ({ n: e._n, name: nmOf(e) }));   /* 現在站在這張圖等你說話的人（名牌用） */
  /* r3.755.0：事件對話不被別的對話蓋掉——等畫面上沒有對話、沒在換圖才開始；中途被別的系統用 G.DLG.start 蓋掉，等那段結束再重播，結束回呼只會呼叫一次 */
  MEV.say = (L, cb) => { let fin = 0; const go = () => { if (fin) return; if (G.mode !== 'play' || G.DLG.active() || SC.trans || otherFight()) return G.STORY.later(20, go);
      G.DLG.start(typeof L === 'function' ? L() : L, () => { if (fin) return; fin = 1; cb && cb(); }); const lst = G.DLG.list;
      const chk = () => { if (fin) return; if (G.DLG.list === lst) return G.STORY.later(20, chk); if (G.DLG.active()) return G.STORY.later(20, chk); go(); }; G.STORY.later(20, chk); }; go(); };
  MEV.bye = (n, dir) => { if (!n) return; const d = SC.def, x = dir > 0 ? Math.min(d.w - 40, n.x + 700) : Math.max(40, n.x - 700); n.face = dir > 0 ? 1 : -1; HW().npcGo(n, x, n.y, 2.6, true); G.STORY.later(260, () => G.AMB && G.AMB.remove(n)); };
  MEV.fight = (title, waves, onWin) => { const c = [H.x, H.y], from = [[c[0] - 330, c[1] + 30], [c[0] + 340, c[1] - 20], [c[0] + 80, c[1] + 110]].map(p => (SC.snap && SC.snap(p[0], p[1], 'walk', 220)) || p);
    for (const x of G.E) if (!x.hwq && !x.hwa && x.st !== 'dead' && !x.ally) { x.hp = 0; x.st = 'dead'; x.t = 0; }   /* 原本在場的一般怪先散掉，只打事件波次 */
    HW().startFight({ map: SC.id, title, sub: '', from, waves, onWin, mev: 1 }); };
  MEV.rm = e => { if (e && e._n && G.AMB) G.AMB.remove(e._n); if (e) e._n = null; };
  const nmOf = e => typeof e.name === 'function' ? e.name() : e.name;
  function mPlace() { if (G.QSTAGE && G.QSTAGE.busy && G.QSTAGE.busy()) return; for (const e of MEV.L) { if (e._n && e._map === SC.id && G.NPC.includes(e._n)) continue; e._n = null;
      if (e._ld === SC.id || e._seen === SC.id) continue; let ok = false; try { ok = !!(e.when() && e.on(SC.id)); } catch (x) { ok = false; } if (!ok) continue;
      e._ld = SC.id; const p = mAt(e.dx == null ? 240 : e.dx, e.dy || 0), id = SC.id;
      HW().add(e.u, p[0], p[1], nmOf(e), { hk: e.hk || undefined }).then(n => { e._ld = null; if (!n || SC.id !== id) return; e._n = n; e._map = id; e._seen = id; n.face = H.x < n.x ? -1 : 1; n.mev = 1; n._evc = 1; if (!e.place && !e.auto) { n.pace = 1; n.hx = n.x; n.hy = n.y; n.R = 150; }   /* r3.885.0：等你去說話的人在附近走動 */ if (e.place) e.place(e, n); }); } }   /* _evc：事件自己的人，67_cast 遇怪不收起來 */
  (function hkM() { if (!G.STORY || !G.STORY.onEnter || !G.STORY.step || !G.HW || !G.AMB) return G.WAIT(hkM, 80);
    const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = en0.apply(this, arguments); for (const e of MEV.L) { e._n = null; e._ld = null; e._seen = null; e._go = 0; } G.STORY.later(50, () => { if (SC.id === id) mPlace(); }); return r; };
    const as0 = SC.autoSpawn; SC.autoSpawn = function () { const f = G.HW && G.HW.fight; if (f && f.mev && f.map === this.id) return; return as0.apply(this, arguments); };
    const sp0 = G.STORY.step.bind(G.STORY); let tk = 0; G.STORY.step = function () { sp0(); if (G.mode !== 'play') return; if (++tk % 60 === 0 && !mBusy()) mPlace();
      for (const e of MEV.L) { const n = e._n; if (!n || e._go || e._map !== SC.id || n.march) continue; const d = Math.hypot(H.x - n.x, (H.y - n.y) * 1.6);
        if (e.auto) { if (d < (e.r || 230) && !mBusy()) { e._go = 1; n.face = H.x < n.x ? -1 : 1; try { e.auto(e); } catch (x) { console.warn('mev', e.id, x); } } }
        else if (d < 120 && !mBusy()) G.UI.near = { label: nmOf(e), own: n, kind: 'talk', run: () => { if (mBusy()) return; n.face = H.x < n.x ? -1 : 1; e.talk(e); } }; } }; })();

  /* ---------- 百鬼前兆（hkpre1～3）：滑瓢、白霙在處理發狂的同伴 ---------- */
  const NU = t => say('hk_nurarihyon', t), NU0 = t => say('hk_nurarihyon|羽織的老人', t), done = k => { F()[k] = 1; G.SAVE.markDirty(); };
  const hd = c => (HK._pc || 0) >= c || !!(G.HUB && G.HUB.done && G.HUB.done(c));   /* HK._pc：測試頁跳前兆時當作已完成到第幾章 */
  const POOLX = ['karakasa', 'chochin', 'kitsunebi', 'kyokotsu', 'biwa_bokuboku', 'maikubi'];
  const wv = (n, k) => ({ t: POOLX.slice(k % 3, k % 3 + 3), n });
  /* r3.760.0：前兆改成 5 次「一般地圖遇到 → 選一起去 → 探索地圖打 → 說幾句離開」（照 225 阿斯蒙德）；台詞依 2026-12-15_0015_HYAKKI_PRELUDE_SCRIPT_v1。
     旗標：hkpre1（見過白霙）、hkpre2（跟滑瓢喝過茶）意思不變；新增 hkpre_s2、hkpre_n2、hkpre_j；hkgo＝選了一起去、還沒打完的那一次 */
  const HUMX = /^(doma_|bandit|sanzoku|ashi|ronin|samurai|kage|taisho|akashinobi|ninja|kunoichi|sohei|nobushi|yaribushi|kuroonmyo)/;
  const exFoes = () => { const T = (SC.def.foes || []).filter(t => !HUMX.test(t) && (!G.ENEMY_IDX || G.ENEMY_IDX[t])); return T.length ? T : POOLX.slice(0, 3); };
  const noS = () => !F().hk_s0;
  const PRE = [
    { k: 1, fk: 'hkpre1', u: 'n_hk_shirami', nm: '白衣的女子', meet: 'W_R06_04', ex: 'E06_1', need: () => hd(5) && !F().hkpre1, waves: [5, 5], elite: ['狂亂的小鬼頭', 'amanojaku', '眼睛紅得認不出自己'],
      talk: () => G.LN('343_hyakki.59'),
      no: () => G.LN('343_hyakki.60'), go: () => G.LN('343_hyakki.61'),
      end: () => G.LN('343_hyakki.62') },
    { k: 2, fk: 'hkpre_s2', u: 'n_hk_shirami', nm: '白衣的女子', meet: 'W_R07_02', ex: 'E07_2', need: () => hd(6) && !!F().hkpre1 && !F().hkpre_s2, waves: [5, 6], elite: ['燒紅的螢火群頭', 'kitsunebi', '亮到看不見自己'],
      talk: () => G.LN('343_hyakki.63'),
      no: () => G.LN('343_hyakki.64'), go: () => G.LN('343_hyakki.65'),
      end: () => G.LN('343_hyakki.66') },
    { k: 3, fk: 'hkpre2', u: 'n_hk_nurarihyon', nm: '羽織的老人', meet: 'W_R09_07', ex: 'E09_1', need: () => hd(8) && !F().hkpre2, waves: [5, 5, 4], elite: ['發狂的老狸', 'baketanuki', '剛剛還在倒茶'],
      talk: () => clean([...G.LN('343_hyakki.67'),
        F().hkpre_s2 ? NU0('白霙說，神社的劍士不會亂砍。我就厚著臉來問了。') : null]),
      no: () => G.LN('343_hyakki.68'), go: () => G.LN('343_hyakki.69'),
      end: () => G.LN('343_hyakki.70') },
    { k: 4, fk: 'hkpre_n2', u: 'n_hk_nurarihyon', nm: '滑瓢', meet: 'W_R10_01', ex: 'E10_1', need: () => hd(9) && !!F().hkpre2 && !F().hkpre_n2, waves: [5, 6, 5], elite: ['敲石的大海坊主', 'umibozu', '一直往下敲'],
      talk: () => G.LN('343_hyakki.71'),
      no: () => G.LN('343_hyakki.72'), go: () => G.LN('343_hyakki.73'),
      end: () => [...G.LN('343_hyakki.74'),
        ...(F().hkpre1 ? G.LN('343_hyakki.76') : G.LN('343_hyakki.77')),
        ...G.LN('343_hyakki.75')] },
    { k: 5, fk: 'hkpre_j', u: 'n_hk_nurarihyon', nm: '滑瓢', two: 1, meet: 'W_R11_02', ex: 'E11_1', need: () => hd(10) && !!F().hkpre_n2 && !F().hkpre_j, waves: [6, 6, 5], elite: ['從地底爬上來的東西', 'skelred', '認不得自己是誰'],
      talk: () => G.LN('343_hyakki.78'),
      no: () => G.LN('343_hyakki.79'), go: () => G.LN('343_hyakki.80'),
      end: () => G.LN('343_hyakki.81') }];
  const sh2 = (e, dx) => { const p = mAt(dx, 30), id = SC.id; HW().add('n_hk_shirami', p[0], p[1], '白霙', { hk: hkOf('n_hk_shirami') }).then(n => { if (!n) return; if (SC.id !== id) return G.AMB.remove(n); e._sh = n; n.face = -1; n._evc = 1; }); };
  const byeAll = e => { MEV.bye(e._n, 1); MEV.bye(e._sh, 1); e._n = e._sh = null; };
  for (const a of PRE) {
    MEV.add({ id: 'hkp' + a.k + 'm', u: a.u, name: a.nm, hk: hkOf(a.u), dx: 300, place: a.two ? e => sh2(e, 400) : undefined,
      when: () => noS() && a.need() && F().hkgo !== a.k, on: id => id === a.meet,
      talk: e => G.DLG.start(a.talk().concat([{ choice: [{ label: '一起去', then: [act(() => { F().hkgo = a.k; G.SAVE.markDirty(); SC.trans = { t: 0, to: a.ex, at: null }; })] }, { label: '下次吧', then: a.no() }] }])) });
    MEV.add({ id: 'hkp' + a.k + 'x', u: a.u, name: a.k === 3 ? '羽織的老人' : a.k === 1 || a.k === 2 ? '白衣的女子' : '滑瓢', hk: hkOf(a.u), dx: 160, r: 420, place: a.two ? e => sh2(e, 60) : undefined,
      when: () => noS() && F().hkgo === a.k && !F()[a.fk], on: id => id === a.ex,
      auto: e => MEV.say(a.go(), () => { const ft = exFoes(), W = a.waves.map(n => ({ t: ft, n })); Object.assign(W[W.length - 1], { elite: a.elite[0], eliteT: G.ENEMY_IDX && !G.ENEMY_IDX[a.elite[1]] ? ft[0] : a.elite[1], eliteSub: a.elite[2], eliteK: 2 + a.k });
        MEV.fight('發狂的妖怪', W, () => MEV.say(a.end(), () => { F().hkgo = 0; done(a.fk); byeAll(e); })); }) }); }
  /* 測試頁：跳到第 n 次（補齊前面的旗標、傳送到一般地圖） */
  HK.pre = n => { const f = F(); delete f.hk_s0; f.hkgo = 0; const K = ['hkpre1', 'hkpre_s2', 'hkpre2', 'hkpre_n2', 'hkpre_j']; K.forEach((k, i) => { if (i < n - 1) f[k] = 1; else delete f[k]; });
    const a = PRE[n - 1]; HK._pc = [5, 6, 8, 9, 10][n - 1]; G.SAVE.markDirty(); SC.trans = { t: 0, to: a.meet, at: null }; };
  MEV.add({ id: 'hkpre3', u: 'n_hk_nurarihyon', name: () => F().hkpre2 ? '滑瓢' : '羽織的老人', hk: hkOf('n_hk_nurarihyon'), dx: 280, r: 250,
    when: () => open() && !F().hkpre3 && !F().hk_s0, on: id => id === 'T_kawagishi',
    place: e => { const p = mAt(360, 30), id = SC.id; HW().add('n_hk_shirami', p[0], p[1], F().hkpre_s2 ? '白霙' : '白衣的女子', { hk: hkOf('n_hk_shirami') }).then(n => { if (!n) return; if (SC.id !== id) return G.AMB.remove(n); e._sh = n; n.face = -1; n._evc = 1; }); },
    auto: e => {
      MEV.say([nar('（河堤上，' + (F().hkpre2 ? '滑瓢' : '羽織的老人') + '和' + (F().hkpre_s2 ? '白霙' : '白衣的女子') + '站在路邊。遠處，幾隻妖怪搖搖晃晃地走過來，眼睛是紅的。）'), F().hkpre2 ? NU('……又來了。蒼真，搭把手。') : NU0('……又來了。年輕人，搭把手。')], () =>
        MEV.fight('混進隊伍的發狂妖怪', [Object.assign(wv(6, 0), { elite: '發狂的提燈', eliteT: 'chochin', eliteSub: '跟著隊伍走了三百年', eliteK: 3 })], () =>
          MEV.say(clean([F().hkpre_j ? NU('說好的，來借路了。') : F().hkpre2 ? NU('這位是白霙，我的副將。') : NU('我叫滑瓢。這位是白霙，我的副將。'), ...G.LN('hkpre3.1')]), () => { done('hkpre3'); MEV.bye(e._n, 1); MEV.bye(e._sh, 1); e._n = e._sh = null; }))); } });
}));

/* ■ 344_dragon_story
 * 說明    : 一、地圖（交接 H02～H05，1672×941，可走範圍照交接 walkable_outline_px）
 *               HK_H02 龍尾 ↔ HK_H03 龍身・前段 ↔ HK_H04 龍身・後段 ↔ HK_H05 龍頭；海邊平原東邊沙灘（劇情二之後開）→ 龍尾。龍頭中央裂縫（往龍內部）第三批開。
 *               野外地圖：腐化人形＋龍篇妖怪；等級 100 起（主角更高就跟主角）。
 *           二、機關
 *               ・呼吸：龍尾～龍頭每 12 秒（龍身・後段 8 秒）整片地面起伏一次（鏡頭輕晃）。
 *               ・腐化脈絡（龍身・後段，交接 L3 六條）：呼吸時亮起 2.5 秒，踩在上面會受傷；白霙同行時每 15 秒凍住脈絡 6 秒（變冰色、不傷人）。
 *               ・腐化結晶（龍身・前段，交接 4 顆）：是打得壞的物件（完整 → 裂開 → 碎掉）；還沒碎完之前，這張圖的腐化人形受傷 −50%。
 *               ・巨眼（龍頭，交接 L1）：瞳孔跟著主角左右轉；腐化巨龍要咆哮前眼睛發紫光；打贏之後轉成金色；偶爾眨眼。
 *           三、劇情（小雪在不在照 343 同一套；白霙、滑瓢協戰＝345 DRB.ally）
 *               劇情三 龍尾：呼吸 → 腐化人形兩波 → 八岐分身試探（打到兩人其中一人剩 30% 撤退）。
 *               劇情四 龍身・前段：白霙會合 → 打碎四顆結晶＋兩波（白霙協戰）→ 滑瓢先走。
 *               劇情五 龍身・後段：白霙凍脈絡 → 兩波＋精英（妖虎）→ 白霙留守退路（之後常駐這張圖）。
 *               劇情六 龍頭：滑瓢與巨眼 → 八岐分身前哨（打到 50% 沉進岩縫）→ 腐化巨龍人形（滑瓢協戰）→ 跪倒散開、中央裂縫透光。之後滑瓢在裂縫旁等（第三批接龍內部）。
 * 存檔    : flags.dr_m1（龍尾）、dr_m2（龍身・前段）、dr_m3（龍身・後段）、dr_m4（龍頭）
 * 依賴    : 343_hyakki（G.HYAKKI、海邊平原）、345_dragon_boss（G.DRB）、157_hubwar（HW.run／startFight2／add）、20_npc（AMB）、25_walk、18_world
 */
G.MOD(3100, '344_dragon_story', (function () {
  'use strict';
  const SC = G.SC, H = G.H, TK = 1000 / 60, S = G.FN.depth, K = G.FN.hhAt;
  const F = G.FN.flags, rnd = G.FN.rnd, pick = G.FN.pick;
  const say = G.FN.say, act = G.FN.act, clean = L => L.filter(Boolean);
  const xueHere = () => !(F().ending === 'storm' && !F().endBreak), 雪 = (t, alt) => xueHere() ? say('xue', t) : (alt ? say('shiro', alt) : null);
  const HW = () => G.HW, DRB = () => G.DRB;
  const CO = 'T_hk_coast', M2 = 'HK_H02', M3 = 'HK_H03', M4 = 'HK_H04', M5 = 'HK_H05', M6 = 'HK_H06', M7 = 'HK_H07';
  const DS = G.DRAGON = {};

  /* ======================= 一、地圖 ======================= */
  const R = (x, y, w, h) => [x, y, x + w, y + h];
  const FO = { [M2]: ['fuka_ryoshi', 'fuka_ashigaru', 'kyokotsu', 'maikubi', 'kyocho'], [M3]: ['fuka_sohei', 'fuka_kikori', 'fuka_kaji', 'setotaisho', 'kyocho'],
    [M4]: ['fuka_sohei', 'fuka_ashigaru', 'fuka_kaji', 'ippon_datara', 'biwa_bokuboku', 'yoko_tora'], [M5]: ['fuka_sohei', 'fuka_kikori', 'yoko_tora'] };
  const MAPS = {
    [M2]: { at: [300, 606], name: '龍尾', lv: 100, outer: [[0, 450], [148, 425], [318, 407], [512, 391], [753, 388], [963, 384], [1200, 399], [1390, 410], [1584, 442], [1671, 456], [1671, 774], [1476, 792], [1298, 803], [1158, 821], [986, 814], [762, 816], [531, 794], [370, 806], [192, 799], [0, 776]],
      portals: [{ id: 'west', to: CO, rect: R(0, 560, 60, 80), arrival: [1422, 552] }, { id: 'east', to: M3, rect: R(1612, 564, 60, 72), arrival: [150, 599] }] },
    [M3]: { at: [300, 618], name: '龍身・前段', lv: 101, outer: [[0, 463], [93, 452], [158, 475], [240, 480], [306, 417], [404, 391], [571, 412], [770, 399], [960, 382], [1129, 397], [1338, 394], [1420, 480], [1520, 487], [1581, 444], [1671, 462], [1671, 788], [1610, 754], [1560, 719], [1436, 709], [1333, 825], [1134, 839], [920, 830], [742, 846], [555, 831], [304, 818], [218, 720], [96, 729], [0, 768]],
      portals: [{ id: 'west', to: M2, rect: R(0, 560, 60, 80), arrival: [1520, 609] }, { id: 'east', to: M4, rect: R(1612, 564, 60, 72), arrival: [150, 661] }] },
    [M4]: { at: [300, 653], name: '龍身・後段', lv: 102, outer: [[0, 544], [172, 514], [258, 486], [446, 472], [546, 450], [777, 430], [872, 416], [1042, 420], [1192, 399], [1422, 380], [1540, 383], [1671, 369], [1671, 640], [1510, 662], [1435, 690], [1292, 705], [1198, 759], [1062, 769], [921, 789], [785, 812], [574, 817], [417, 828], [265, 821], [0, 785]],
      portals: [{ id: 'west', to: M3, rect: R(0, 560, 60, 80), arrival: [1520, 601] }, { id: 'east', to: M5, rect: R(1612, 564, 60, 72), arrival: [150, 642] }] },
    [M5]: { at: [300, 643], name: '龍頭', lv: 103, outer: [[0, 477], [207, 453], [341, 452], [463, 456], [658, 440], [874, 438], [1031, 446], [1210, 458], [1303, 444], [1494, 454], [1618, 471], [1644, 538], [1649, 680], [1621, 782], [1508, 816], [1293, 805], [1114, 836], [957, 831], [843, 854], [716, 835], [526, 833], [406, 820], [265, 837], [124, 823], [0, 810]],
      portals: [{ id: 'west', to: M4, rect: R(0, 560, 60, 80), arrival: [1520, 522] }, { id: 'crack', to: M6, rect: R(762, 618, 148, 54), arrival: [120, 660] }] },
    /* 第三批：龍內部通道（心跳越往內越快）、心室（晶體心臟） */
    [M6]: { name: '龍的體內・通道', lv: 104, at: [120, 660], outer: [[0, 449], [164, 433], [282, 410], [489, 425], [571, 411], [746, 397], [961, 423], [1082, 397], [1258, 388], [1386, 389], [1566, 351], [1671, 346], [1671, 778], [1500, 799], [1296, 815], [1044, 846], [809, 866], [583, 848], [406, 821], [277, 852], [133, 841], [0, 827]],
      portals: [{ id: 'west', to: M5, rect: R(0, 620, 60, 80), arrival: [640, 700] }, { id: 'east', to: M7, rect: R(1612, 620, 60, 80), arrival: [129, 660] }] },
    [M7]: { name: '心室', lv: 105, at: [129, 660], safe: 1, outer: [[0, 637], [67, 583], [162, 533], [285, 481], [492, 457], [665, 438], [895, 438], [1142, 452], [1320, 469], [1482, 501], [1593, 550], [1645, 609], [1641, 683], [1576, 755], [1430, 799], [1208, 845], [960, 879], [751, 884], [540, 861], [308, 826], [166, 794], [75, 748], [0, 716]],
      portals: [{ id: 'west', to: M6, rect: R(0, 646, 60, 56), arrival: [1550, 660] }] } };
  FO[M6] = ['fuka_sohei', 'fuka_ashigaru', 'fuka_kaji', 'kyokotsu']; FO[M7] = [];
  function inPoly(x, y, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
  function grid(id, d) { const W = G.WALK; if (!W || !W.M) return; const s = 4, w = Math.ceil(d.w / s), h = Math.ceil(d.h / s), m = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (inPoly(x * s + 2, y * s + 2, d.outer)) m[y * w + x] = 1;
    const k = { w, h, s, m, portals: {} }; k.d = W.dist(k.m, k.w, k.h); W.M[id] = k; try { W.apply(id); } catch (x) {} }
  (function reg() { const SS = G.D && G.D.scenes; if (!SS || !SS[CO] || !G.WALK || !G.WALK.M || !G.WORLD || !G.WORLD.ready || !G.WORLD.meta) return G.WAIT(reg, 250);
    for (const id in MAPS) { if (SS[id]) continue; const m = MAPS[id], at = m.at || [116, 600], meta = { ch: 0, region: 'wind', town: false, lv: m.lv, spawn: m.safe ? [0, 0] : [4, 6], foes: FO[id] };
      if (m.safe) meta.safe = true;
      const d = { name: m.name, w: 1672, h: 941, outer: m.outer, obstacles: [], nodes: { spawn_west: at, spawn_east: [1556, at[1]], center: [836, 620] }, start: at, portals: m.portals };
      Object.assign(d, meta); SS[id] = d; G.WORLD.meta[id] = meta; grid(id, d); }
    const C = SS[CO]; if (C && !C.portals.find(p => p.id === 'east')) C.portals.push({ id: 'east', to: M2, rect: R(1480, 506, 90, 34), arrival: [150, 609] }); })();
  /* 交接座標的物件：結晶、脈絡、巨眼（ob_hkr 圖集） */
  let OB = null, OBI = null; const obLoad = () => OB ? Promise.resolve() : Promise.all([fetch('a/p/ob_hkr.json?v=' + G.VER).then(r => r.json()), G.ASSET.img('ob_hkr', 'a/p/ob_hkr.webp')]).then(([j, im]) => { OB = j; OBI = im; });
  const VEIN = [[0, 88, 548, -16], [1, 580, 407, 3], [3, 1091, 434, -9], [2, 71, 793, -11], [3, 574, 695, -11], [1, 1077, 597, -10]];   /* [圖, x, y, 順時針角度] */
  const VSEG = VEIN.map(([i, x, y, a]) => { const r = a * Math.PI / 180; return [x, y, x + Math.cos(r) * 512, y + Math.sin(r) * 512]; });
  const CRY = [[112, 285, 163, 0, [194, 434]], [1400, 315, 143, 1, [1472, 446]], [65, 620, 170, 1, [150, 776]], [1407, 594, 188, 0, [1501, 766]]];   /* [x, y, 邊長, 翻面, 根部] */

  /* ======================= 二、機關 ======================= */
  const BR = { t: 0, glow: 0, frz: 0, frzT: 0 };
  const period = () => SC.id === M4 ? 480 : 720;
  /* 心跳：通道越往東越快（70 → 42 格一下）；心室跟晶體心臟同一個節奏（960 毫秒） */
  const HB = { t: 0, n: 0, fl: 0 };
  function beat() { const id = SC.id; if (id !== M6 && id !== M7) return; const per = id === M7 ? 58 : Math.round(70 - 28 * Math.max(0, Math.min(1, H.x / SC.def.w)));
    if (++HB.t >= per) { HB.t = 0; HB.n++; HB.fl = 16; SC.shake = Math.max(SC.shake || 0, id === M7 ? 1.5 : (G.DRB && G.DRB.on ? 1.5 : 2.5)); } if (HB.fl > 0) HB.fl--; }
  function mechStep() { const id = SC.id; if (!MAPS[id] || G.mode !== 'play' || (G.DLG && G.DLG.active())) return; beat(); if (id === M6 || id === M7) return; BR.t++;
    if (BR.t % period() === 0) { SC.shake = Math.max(SC.shake || 0, 3); BR.glow = 150; }
    if (BR.glow > 0) BR.glow--;
    if (id === M4) { const sh = DS.ally && DS.ally.map === M4 && DS.ally.st !== 'dead'; if (sh && ++BR.frzT % 900 === 600) { BR.frz = 360; if (G.AMB && G.AMB.bubble && DS.allyN) G.AMB.bubble(DS.allyN, '凍住了。快走。', 90); try { G.YSK.ELFX.go(H, 'ice_spires', H.x, H.y, { g: 1 }, 50); } catch (x) {} } if (BR.frz > 0) BR.frz--;
      if (BR.glow > 0 && BR.frz <= 0 && BR.t % 30 === 0 && H.hp > 0 && !(H.inv > 0)) for (const s of VSEG) if (segD(H.x, H.y, s) < 16 * S(H.y)) { G.hurtHero(H.hpMax * 0.06, H.x); break; } }
    if (id === M3 && DS.cry) { const left = DS.cry.filter(e => e.st !== 'dead' && e.hp > 0).length; for (const e of G.E) if (/^fuka_/.test(e.type) && e.st !== 'dead') { e._dr = 0.5 * left / 4; e._drT = G.t + 3; }
      for (const e of DS.cry) { e.stun = 1e9; e.kb = 0; if (e.st !== 'dead' && e.hp < e.hpMax * 0.5 && (!e._an || e._an.n !== 'crack')) e._an = { n: 'crack', t0: G.t, u: G.t + 1e6 }; } } }
  function segD(px, py, s) { const [x0, y0, x1, y1] = s, dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy, t = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / L)); return Math.hypot(px - (x0 + dx * t), py - (y0 + dy * t)); }
  /* 地面層：脈絡、碎掉的結晶、巨眼 */
  let HC = null, HCI = null; const hcLoad = () => HC ? Promise.resolve() : Promise.all([fetch('a/p/ob_hkc.json?v=' + G.VER).then(r => r.json()), G.ASSET.img('ob_hkc', 'a/p/ob_hkc.webp')]).then(([j, im]) => { HC = j; HCI = im; });
  const HMS = [100, 66, 62, 75, 65, 70, 72, 65, 75, 85, 105, 120], HTOT = HMS.reduce((a, b) => a + b, 0);
  DS.drops = [];   /* 落在地上的鱗（劇情七） */
  function drawInner() { const id = SC.id, c = G.ctx; if ((id !== M6 && id !== M7) || !HC || !HCI) return;
    if (HB.fl > 0 && SC.img && !SC.img._hk) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.16 * HB.fl / 16; c.drawImage(SC.img, 0, 0, SC.def.w, SC.def.h); c.restore(); }   /* 牆面跟著心跳亮一下（同一張底圖疊亮） */
    if (id === M7) { const pure = !!F().dr_m6 || DS.pure; let r;
      if (pure) r = HC.purified; else { let ms = ((HB.n * 58 + HB.t) * TK) % HTOT, i = 0; while (ms >= HMS[i]) { ms -= HMS[i]; i++; } r = HC['heart' + i]; }
      const sc = pure ? 1 + 0.015 * Math.sin(G.t * 0.11) : 1, w = 310 * sc; c.drawImage(HCI, r[0], r[1], r[2], r[3], 836 - w / 2, 213 - w / 2, w, w);
      if (pure || HB.fl > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = pure ? 0.25 + 0.1 * Math.sin(G.t * 0.11) : 0.35 * HB.fl / 16; c.drawImage(HCI, r[0], r[1], r[2], r[3], 836 - w / 2, 213 - w / 2, w, w); c.restore(); } }
    for (const d of DS.drops) { const r = HC[d.n]; if (!r) continue; const t = Math.min(1, (G.t - d.t0) / 40), y = d.y - 90 * (1 - t) * (1 - t), s = 56 * S(d.y); c.save(); c.globalAlpha = Math.min(1, t * 2);
      c.drawImage(HCI, r[0], r[1], r[2], r[3], d.x - s / 2, y - s, s, s); if (t >= 1) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.3 + 0.2 * Math.sin(G.t * 0.2); c.drawImage(HCI, r[0], r[1], r[2], r[3], d.x - s / 2, y - s, s, s); } c.restore(); } }
  function drawGround() { const id = SC.id; drawInner(); if (!MAPS[id] || !OB || !OBI) return; const c = G.ctx;
    if (id === M4) { const g = BR.glow > 0 ? Math.min(1, BR.glow / 30, (150 - BR.glow + 10) / 20) : 0, ice = BR.frz > 0;
      VEIN.forEach(([i, x, y, a]) => { c.save(); c.translate(x, y); c.rotate(a * Math.PI / 180); const r0 = OB['vein' + i]; c.globalAlpha = 0.7; c.drawImage(OBI, r0[0], r0[1], r0[2], r0[3], 0, -64, 512, 128);
        const r1 = OB['vein' + i + (ice ? 'i' : 'g')]; if (ice || g > 0) { c.globalAlpha = ice ? 0.5 : 0.85 * g * (0.75 + 0.25 * Math.sin(G.t * 0.3)); c.drawImage(OBI, r1[0], r1[1], r1[2], r1[3], 0, -64, 512, 128); } c.restore(); }); }
    if (id === M3) { const st = DS.cry ? DS.cry : null; CRY.forEach(([x, y, sz, fl], i) => { const e = st && st[i], broken = (!st && F().dr_m2) || (e && (e.st === 'dead' || e.hp <= 0)); if (!broken) return; const r = OB.crystal2;
        c.save(); if (fl) { c.translate(x + sz, y); c.scale(-1, 1); c.drawImage(OBI, r[0], r[1], r[2], r[3], 0, 0, sz, sz); } else c.drawImage(OBI, r[0], r[1], r[2], r[3], x, y, sz, sz); c.restore(); }); }
    if (id === M5) { const gold = !!F().dr_m4, n = 13, off = Math.max(-1, Math.min(1, (H.x - 841) / 700)), i = Math.round((off + 1) / 2 * (n - 1)), blink = (G.t % 340) < 8;
      const r = OB[blink ? 'eyelid' : 'eye_' + (gold ? 'g' : 'p') + i]; if (r) { c.drawImage(OBI, r[0], r[1], r[2], r[3], 585, 65, 512, 384);
        if (!blink && G.DRB && G.DRB.eyeGlow > G.t) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.6 + 0.3 * Math.sin(G.t * 0.5); c.drawImage(OBI, r[0], r[1], r[2], r[3], 585, 65, 512, 384); c.restore(); } } } }
  /* 結晶＝打得壞的物件（敵人型別 hk_crystal：同一張圖集的三種狀態） */
  (function regC() { if (!G.ENEMY_IDX) return G.WAIT(regC, 200); obLoad().then(() => { const f = n => { const r = OB[n]; return [r[0], r[1], r[2], r[3], 100, 183, 1000, 0]; };
      G.ENEMY_IDX.hk_crystal = { pages: ['ob_hkr.webp'], vm: 200, v2: 1, ps: 0.5, act: { idle: { loop: true, f: [f('crystal0')] }, walk: { loop: true, f: [f('crystal0')] }, attack: { loop: false, f: [f('crystal0')] }, crack: { loop: true, f: [f('crystal1')] }, hit: { loop: false, f: [f('crystal1')] }, death: { loop: false, hold: true, f: [f('crystal2')] } } }; }).catch(() => {}); })();
  function crystals() { const L = Math.max(103, (G.RPG.d().lv || 1)), B = G.BAL, hp = Math.round((B ? B.bossHP(L, 'mini') : 2e4) * 0.06);
    return G.QST.load(['hk_crystal']).then(() => { DS.cry = CRY.map(([x, y, sz, fl, root]) => { const e = G.spawnOni(root[0], root[1], 0, L, 'hk_crystal'); if (!e) return null;
      Object.assign(e, { elite: null, hp, hpMax: hp, atk: 0, stun: 1e9, delay: 0, alpha: 1, ratio: sz / 105, r0: sz / 105, face: fl ? -1 : 1, noLoot: 1, noDrop: 1, noExp: 1, name: '腐化結晶', hkC: 1 }); e.x = root[0]; e.y = root[1]; return e; }).filter(Boolean); return DS.cry; }); }

  /* ======================= 三、劇情 ======================= */
  const NPC = (u, name, x, y, face) => HW().add(u, x, y, name, { hk: (G.HKH && G.HKH[u]) || 1 }).then(n => { if (n) n.face = face || -1; return n; });
  const gone = n => { if (n && G.AMB) G.AMB.remove(n); };
  function dropAlly() { const a = DS.ally; if (a) { a.st = 'dead'; a.t = 61; a.hp = 0; } DS.ally = null; }
  function dropSu() { const s = DS.su; DS.su = null; if (s && G.BOSS && G.BOSS.allies.includes(s)) G.BOSS.allyEnd(s); }
  function suJoin(x, y) { return G.BOSS.load('susanoo').then(() => { dropSu(); DS.su = G.BOSS.allyStart('susanoo', { x, y, hpk: 2, name: '須佐之男' }); return DS.su; }, () => null); }
  const tag = (n, a) => { if (n) { n.hkA = a; n.hkT0 = G.t; } };   /* 指定 NPC 動作（343 的 drawNpc 掛勾負責畫） */
  function solo(on) { SC.auto = !on && !SC.def.safe; if (on) for (const e of G.E) if (e.st !== 'dead' && !e.hkb && !e.hkC) { e.hp = 0; e.st = 'dead'; e.t = 99; e.alpha = 0; e.noLoot = 1; } }
  function lockExits(msg) { for (const p of SC.def.portals) if (msg) SC.lock[p.id] = msg; else if (SC.lock[p.id]) delete SC.lock[p.id]; }
  function waves(title, W, from, done) { G.HW.startFight2({ map: SC.id, title, label: '第', from, waves: W, onWin: done }); }
  const E2 = () => [[1500, 520], [1560, 640], [1500, 760]];
  function lose(retry) { if (G.DRB.purge) G.DRB.purge(); dropAlly(); dropSu(); G.DLG.start([...G.LN('344_dragon_story.1'), { choice: [{ label: '再來一次', then: [act(() => G.STORY.later(30, retry))] }, { label: '先喘口氣', then: [act(() => { lockExits(null); solo(false); })] }] }]); }
  /* 劇情三：龍尾 */
  function s3() { const W = HW(); if (!W || W.sc) return; solo(true); lockExits('腳下的地面還在起伏'); H.x = 300; H.y = 600; H.face = 1; let nu = null;
    NPC('n_hk_nurarihyon', 220, 620, 1).then(n => { nu = n; });
    W.run([{ wait: 40 }, { fn: () => { SC.shake = 4; }, say: () => clean(G.LN('344_dragon_story.2')) }],
      () => { gone(nu); waves('龍尾', [{ t: ['fuka_ryoshi', 'fuka_ashigaru', 'kyokotsu'], n: 7 }, { t: ['fuka_ashigaru', 'kyocho', 'maikubi', 'fuka_ryoshi'], n: 9 }], E2(), s3b); }); }
  function s3b() { const W = HW(); DRB().twins({ map: M2, floor: 0.3, hpK: 0.6, rage: false, onEnd: r => r === 'floor' ? s3c() : lose(s3b) }).then(D => { if (!D) return; D.pause = 1; for (const e of D.list) e._an = { n: 'rise', t0: G.t, u: G.t + 60 };
      W.run([{ wait: 60 }, { say: () => clean(G.LN('344_dragon_story.3')) }], () => { D.pause = 0; }); }); }
  function s3c() { const list = G.E.filter(e => e.hkb && e.st !== 'dead'); for (const e of list) e._an = { n: 'hurt', t0: G.t, u: G.t + 40 };
    HW().run([{ say: G.LN('344_dragon_story.4') },
      { fn: () => { for (const e of list) e._an = { n: 'sink', t0: G.t, u: G.t + 1e6 }; }, wait: 56 }, { fn: () => { G.E = G.E.filter(e => !list.includes(e)); } }],
      () => { F().dr_m1 = 1; G.SAVE.markDirty(); lockExits(null); solo(false); G.UI.banner('龍尾', '往龍身走'); }); }
  /* 劇情四：龍身・前段（白霙會合、打碎結晶） */
  function s4() { const W = HW(); if (!W || W.sc) return; solo(true); lockExits('結晶還在吸地脈'); H.x = 300; H.y = 610; H.face = 1; let sh = null, nu = null;
    Promise.all([NPC('n_hk_nurarihyon', 230, 630, 1), NPC('n_hk_shirami', 520, 520, -1)]).then(([a, b]) => { nu = a; sh = b; });
    W.run([{ wait: 40 }, { say: () => clean(G.LN('344_dragon_story.5')) }],
      () => { gone(nu); gone(sh); DS.ally = G.DRB.ally('n_hk_shirami', '白霙', 0.968, { x: 520, y: 600, seq: ['atk1', 'atk2', 'atk3', 'skill1'], fx: 'ice_spires', atkK: 2.0 });
        crystals().then(() => { let wv = 0; waves('打碎腐化結晶', [{ t: ['fuka_sohei', 'fuka_kikori', 'fuka_kaji'], n: 7 }, { t: ['fuka_kaji', 'setotaisho', 'kyocho', 'fuka_sohei'], n: 9 }], E2(), () => { wv = 1; });
          DS.wait = () => wv && DS.cry.every(e => e.st === 'dead' || e.hp <= 0); DS.next = s4b; }); }); }
  function s4b() { DS.wait = null; const W = HW(); let sh = null, nu = null; Promise.all([NPC('n_hk_shirami', H.x + 120, H.y, -1), NPC('n_hk_nurarihyon', H.x + 220, H.y - 20, -1)]).then(([a, b]) => { sh = a; nu = b; });
    W.run([{ wait: 30 }, { say: () => clean([...G.LN('344_dragon_story.6'), 雪('白霙小姐，你們……認識很久了嗎？', '……你們認識很久了？'), ...G.LN('344_dragon_story.7')]) },
      { fn: () => { if (nu) HW().npcGo(nu, SC.def.w + 40, nu.y, 2.4, true); }, wait: 60 }],
      () => { gone(sh); F().dr_m2 = 1; G.SAVE.markDirty(); lockExits(null); solo(false); dropAlly(); G.UI.banner('龍身・前段', '結晶碎了，脈絡暗了下來'); }); }
  /* 劇情五：龍身・後段（白霙凍脈絡、精英戰） */
  function s5() { const W = HW(); if (!W || W.sc) return; solo(true); lockExits('脈絡還在發光'); H.x = 260; H.y = 640; H.face = 1; let sh = null; NPC('n_hk_shirami', 380, 620, -1).then(n => { sh = n; });
    W.run([{ wait: 40 }, { fn: () => { BR.frz = 300; }, say: () => clean(G.LN('344_dragon_story.8')) }],
      () => { gone(sh); DS.ally = G.DRB.ally('n_hk_shirami', '白霙', 0.968, { x: 380, y: 640, seq: ['atk1', 'atk2', 'atk3', 'skill2'], fx: 'ice_spires', atkK: 2.0 }); DS.allyN = null;
        waves('龍身・後段', [{ t: ['fuka_sohei', 'fuka_ashigaru', 'biwa_bokuboku'], n: 8 }, { t: ['fuka_kaji', 'ippon_datara', 'fuka_ashigaru', 'kyocho'], n: 9, elite: '妖虎', eliteT: 'yoko_tora', eliteK: 6, eliteSub: '岩峰後面跳下一隻大老虎' }], E2(), s5b); }); }
  function s5b() { const W = HW(); dropAlly(); let sh = null; NPC('n_hk_shirami', H.x + 110, H.y, -1).then(n => { sh = n; });
    W.run([{ wait: 30 }, { say: G.LN('344_dragon_story.9') }],
      () => { gone(sh); F().dr_m3 = 1; G.SAVE.markDirty(); lockExits(null); solo(false); stay(); }); }
  /* 劇情六：龍頭 */
  function s6() { const W = HW(); if (!W || W.sc) return; solo(true); lockExits('巨眼正看著你'); H.x = 520; H.y = 640; H.face = 1; let nu = null; NPC('n_hk_nurarihyon', 700, 620, -1).then(n => { nu = n; });
    W.run([{ wait: 50 }, { fn: () => { if (nu) nu.face = 1; }, say: () => clean(G.LN('344_dragon_story.10')) }],
      () => { s6b(nu); }); }
  function s6b(nu) { DRB().twins({ map: M5, floor: 0.5, hpK: 1, onEnd: r => r === 'floor' ? s6c(nu) : lose(() => s6b(nu)) }).then(D => { if (!D) return; D.pause = 1; for (const e of D.list) e._an = { n: 'rise', t0: G.t, u: G.t + 60 };
      HW().run([{ wait: 60 }, { say: G.LN('344_dragon_story.11') }], () => { D.pause = 0; }); }); }
  function s6c(nu) { const list = G.E.filter(e => e.hkb && e.st !== 'dead'); for (const e of list) e._an = { n: 'hurt', t0: G.t, u: G.t + 40 };
    HW().run([{ say: G.LN('344_dragon_story.12') }, { fn: () => { for (const e of list) e._an = { n: 'sink', t0: G.t, u: G.t + 1e6 }; G.DRB.eyeGlow = G.t + 120; SC.shake = 8; }, wait: 56 },
      { fn: () => { G.E = G.E.filter(e => !list.includes(e)); } }], () => s6d(nu)); }
  function s6d(nu) { DRB().iwamori({ map: M5, floor: 0.001, x: 1100, y: 600, onEnd: r => r === 'floor' ? s6e() : lose(() => s6d(nu)) }).then(D => { if (!D) return; D.pause = 1; const e = D.list[0]; if (e) { e.alpha = 1; e.face = -1; }
      HW().run([{ wait: 30 }, { say: () => clean(G.LN('344_dragon_story.13')) }],
        () => { gone(nu); DS.ally = G.DRB.ally('n_hk_nurarihyon', '滑瓢', 1.073, { x: H.x + 60, y: H.y - 30, seq: ['atk1', 'atk2', 'atk3', 'skill1', 'skill3'], fx: 'cross_cut', atkK: 2.4 }); D.pause = 0; }); }); }
  function s6e() { const e = G.E.find(o => o.hkb && o.st !== 'dead'); dropAlly(); if (e) e._an = { n: 'down', t0: G.t, u: G.t + 1e6 }; let nu = null; NPC('n_hk_nurarihyon', H.x + 120, H.y, 1).then(n => { nu = n; });
    HW().run([{ wait: 60 }, { say: G.LN('344_dragon_story.14') }, { fn: () => { if (e) e._an = { n: 'fade', t0: G.t, u: G.t + 1e6 }; SC.shake = 6; }, wait: 110 },
      { fn: () => { if (e) G.E = G.E.filter(o => o !== e); F().dr_m4 = 1; G.SAVE.markDirty(); try { G.YSK.ELFX.go(H, 'inward_vortex', 836, 645, { g: 1 }, 120); } catch (x) {} },
        say: G.LN('344_dragon_story.15') }],
      () => { gone(nu); lockExits(null); solo(false); stay(); G.UI.banner('龍頭', '裂縫深處，傳來很慢的心跳'); }); }
  /* 劇情七：龍的體內・通道（八岐分身決戰；兩人倒下 → 復活一次＋須佐之男加入） */
  function s7() { const W = HW(); if (!W || W.sc) return; solo(true); lockExits('心跳聲越來越近'); H.x = 380; H.y = 660; H.face = 1; let nu = null; NPC('n_hk_nurarihyon', 250, 690, 1).then(n => { nu = n; });
    W.run([{ wait: 50 }, { say: () => clean(G.LN('344_dragon_story.16')) }], () => s7a(nu)); }
  function s7a(nu) { DRB().twins({ map: M6, final: 1, floor: 0.001, hpK: 1.3, onEnd: r => r === 'floor' ? s7b(nu) : lose(() => s7a(nu)) }).then(D => { if (!D) return; D.pause = 1; for (const e of D.list) e._an = { n: 'rise', t0: G.t, u: G.t + 60 };
      HW().run([{ wait: 60 }, { say: G.LN('344_dragon_story.17') }],
        () => { gone(nu); nu = null; DS.ally = G.DRB.ally('n_hk_nurarihyon', '滑瓢', 1.073, { x: H.x - 60, y: H.y + 20, seq: ['atk1', 'atk2', 'atk3', 'skill1', 'skill3'], fx: 'cross_cut', atkK: 2.4 }); D.pause = 0; }); }); }
  function s7b() { const list = G.E.filter(e => e.hkb && e.st !== 'dead'); for (const e of list) e._an = { n: 'down', t0: G.t, u: G.t + 1e6 };
    HW().run([{ wait: 40 }, { say: G.LN('344_dragon_story.18') },
      { fn: () => { for (const e of list) { e._an = { n: 'rise', t0: G.t, u: G.t + 60 }; try { G.YSK.ELFX.go(e, 'dark_wave', e.x, e.y, { g: 1 }, 60); } catch (x) {} } SC.shake = 6; }, wait: 50,
        say: G.LN('344_dragon_story.19') },
      { fn: () => { SC.shake = 10; try { G.YSK.ELFX.go(H, 'lightning_strike', H.x - 120, H.y - 10, { g: 1 }, 60); G.YSK.ELFX.go(H, 'blast', H.x - 120, H.y - 10, { g: 1 }, 40); } catch (x) {} suJoin(H.x - 120, H.y - 10); }, wait: 40,
        say: G.LN('344_dragon_story.20') }],
      () => { const R = DRB().revive(list, { map: M6, final: 1, onEnd: r => r === 'floor' ? s7c(list) : lose(() => { dropSu(); s7a(null); }) }); if (R) R.pause = 0; G.UI.banner('八岐分身', '鱗痕亮了——兩人一起暴走'); }); }
  function s7c(list) { for (const e of list) e._an = { n: 'down', t0: G.t, u: G.t + 1e6 }; dropAlly();
    HW().run([{ wait: 40 }, { say: G.LN('344_dragon_story.21') },
      { fn: () => { for (const e of list) { e._an = { n: 'sink', t0: G.t, u: G.t + 1e6 }; DS.drops.push({ n: 'scale_' + e.tw, x: e.x, y: e.y, t0: G.t + 40 }); } }, wait: 70 },
      { fn: () => { G.E = G.E.filter(e => !list.includes(e)); }, say: G.LN('344_dragon_story.22') },
      { fn: () => { DS.drops.length = 0; if (DS.reward) DS.reward('twins'); }, wait: 10 }],
      () => { dropSu(); F().dr_m5 = 1; G.SAVE.markDirty(); lockExits(null); solo(false); stay(); G.UI.banner('龍的體內・通道', '撿起兩片鱗　往心室走'); }); }
  /* 劇情八：心室（淵音；腐化巨龍人形 → 龍形；淵音介入兩次） */
  function s8() { const W = HW(); if (!W || W.sc) return; solo(true); lockExits('心臟的光一明一暗'); H.x = 420; H.y = 700; H.face = 1; let nu = null, fu = null;
    Promise.all([NPC('n_hk_nurarihyon', 290, 730, 1), NPC('n_hk_fuchine', 836, 520, -1)]).then(([a, b]) => { nu = a; fu = b; tag(fu, 'float_idle'); }); suJoin(330, 650);
    W.run([{ wait: 60 }, { fn: () => { G.CAMFOCUS = { x: 836, y: 240, until: G.t + 420 }; }, say: () => clean(G.LN('344_dragon_story.23')) },
      { fn: () => { tag(fu, 'talk'); }, say: () => clean(G.LN('344_dragon_story.24')) }],
      () => { tag(fu, 'float_idle'); s8a(nu, fu); }); }
  function s8a(nu, fu) { DS.fu = fu; DRB().iwamori({ map: M7, floor: 0.001, big: 1.25, x: 1060, y: 640, onEnd: r => r === 'floor' ? s8b() : lose(() => { suJoin(H.x - 100, H.y); s8a(null, DS.fu); }) }).then(D => { if (!D) return; D.pause = 1; const e = D.list[0]; if (e) { e.alpha = 1; e.face = -1; }
      SC.shake = 8; try { G.YSK.ELFX.go(H, 'dark_wave', 1060, 640, { g: 1 }, 60); } catch (x) {}
      HW().run([{ wait: 30 }, { say: G.LN('344_dragon_story.25') }],
        () => { gone(nu); DS.ally = G.DRB.ally('n_hk_nurarihyon', '滑瓢', 1.073, { x: H.x - 60, y: H.y - 20, seq: ['atk1', 'atk2', 'atk3', 'skill1', 'skill3'], fx: 'cross_cut', atkK: 2.4 }); D.pause = 0; }); }); }
  function s8b() { const e = G.E.find(o => o.hkb && o.st !== 'dead' && o.type === 'hkb_iwamori'); if (e) e._an = { n: 'fade', t0: G.t, u: G.t + 1e6 };
    HW().run([{ wait: 70 }, { fn: () => { if (e) G.E = G.E.filter(o => o !== e); SC.shake = 12; }, wait: 30, say: G.LN('344_dragon_story.26') }], () => s8c()); }
  function s8c() { DRB().dragon({ map: M7, onCall: (k, go) => { const fu = DS.fu; tag(fu, 'call');
        G.DLG.start(k === 0 ? G.LN('344_dragon_story.27') : G.LN('344_dragon_story.28'), () => { tag(fu, 'float_idle'); go(); G.UI.banner('', '龍頭停住了——紫色的瞳孔閃過一點金色'); }); },
      onEnd: r => r === 'floor' ? s8d() : lose(() => { DRB().clear(); suJoin(H.x - 100, H.y); s8c(); }) }).then(D => { if (!D) return; D.pause = 1;
      HW().run([{ wait: 80 }, { say: G.LN('344_dragon_story.29') }], () => { D.pause = 0; }); }); }
  /* 念到一半，兩個孩子跑來拍手唱歌；守在旁邊，不讓剩下的黑影靠近，最後一句由玩家說 */
  function lullaby(D, fu, go) { const END = { a: G.LN('344_dragon_story.30'), b: G.LN('344_dragon_story.31'), c: G.LN('344_dragon_story.32') };
    if (!G.QSTAGE) return go(END.a);
    G.QSTAGE.scene({ map: M7, quiet: false, done() { } }, S => { S.here('千代丸', '鈴', '滑瓢', '淵音', '八咫烏', '磐守', '腐化巨龍'); const cr = S.pet('n_hk_yatagarasu', 836, 640, 1.15, { z: 260, noSh: 1 }); let t = 0, rdy = 0; Promise.all(['n_hk_chiyomaru', 'n_hk_suzu'].map(k => G.ANIM.load(k))).then(() => { rdy = 1; }, () => { rdy = 1; }); S.cam(836, 700); const f = S.every(() => { t++; cr.z = Math.max(0, 260 - t * 3.2); if (t < 90 || !rdy) return; S.off(f); cr.noSh = 0; S.smoke(836, 640, 2);
        const c = S.who('n_hk_chiyomaru', '千代丸', 790, 650, { pid: 'hk_chiyomaru', face: 1 }), z = S.who('n_hk_suzu', '鈴', 872, 652, { pid: 'hk_suzu', face: -1 });
        S.later(30, () => S.say(G.LN('344_dragon_story.33'), () => { S.cam(); let q = 0; const cl = S.every(() => { if (++q % 60 === 1) { S.do(c, 'clap'); S.do(z, 'clap'); G.AU && G.AU.sfx && G.AU.sfx('ui'); } });
          S.guard({ who: c, dur: 30, guard: 1, hitDmg: 6, keepHero: 1, foes: ['chionryo', 'onryo'], maxN: 4, every: 300, dist: 380, elite: false, sigil: false, aura: false, shards: false, inflow: false, marks: [33, 66], fin: 'calm', sfx: ['fx_foeorb', 'dark', '120,80,170', 1.0], title: '守住唱歌的孩子', sub: '別讓剩下的黑影靠近', barLabel: '千代丸和鈴', failTitle: '歌停了', doneTitle: '黑影散了', lines: { hit: '哇！', near: '黑影靠近孩子了！', 33: { who: 'hk', text: '一拍，山睡了。' }, 66: { who: 'hk', text: '二拍，海睡了。' } } }, () => { S.off(cl); S.cam(836, 700); let v = 'a';
            S.say([...G.LN('344_dragon_story.34'), { choice: [{ label: '睡吧。', then: [{ do: () => { v = 'a'; } }] }, { label: '明天見。', then: [{ do: () => { v = 'b'; } }] }, { label: '幫你留一盞燈。', then: [{ do: () => { v = 'c'; } }] }] }], () => { S.cam(); S.end(); G.STORY.later(4, () => go(END[v])); }); }); })); }); }); }
  function s8d() { const D = G.DRB.on; dropAlly(); if (D) G.DRB.dragonCalm(D); DS.pure = 0; const fu = DS.fu;
    HW().run([{ wait: 60, say: G.LN('344_dragon_story.35') },
      { fn: () => { tag(fu, 'pray'); }, say: G.LN('344_dragon_story.36') }],
      () => lullaby(D, fu, say9 => HW().run([
      { fn: () => { DS.pure = 1; G.CAMFOCUS = { x: 836, y: 240, until: G.t + 480 }; try { G.YSK.ELFX.go(H, 'inward_vortex', 836, 300, { g: 1 }, 120); } catch (x) {} if (D) D.head.vis = 0; }, wait: 60,
        say: [...G.LN('344_dragon_story.37'), ...say9] },
      { fn: () => { G.DRB.clear(); G.E = G.E.filter(e => !e.hkb); tag(fu, 'float_idle'); }, say: () => clean([...G.LN('344_dragon_story.38'),
          雪('（看著心臟）牠在做夢嗎？', '（看著心臟）……牠在做夢嗎？'), ...G.LN('344_dragon_story.39')]) },
      { fn: () => { if (DS.reward) DS.reward('dragon'); }, wait: 10 }],
      () => { dropSu(); F().dr_m6 = 1; G.SAVE.markDirty(); lockExits(null); solo(false); G.UI.banner('心室', '巨龍睡回去了　八咫烏在海邊等你們');
        G.STORY.later(90, () => { if (SC.id !== M7) return; G.DLG.start(G.LN('344_dragon_story.40'), () => G.HUB.travel(0, '八咫烏穿過裂縫，把你們載回海邊……', [], CO)); }); }))); }
  /* 劇情之後的常駐：白霙守在龍身・後段、滑瓢在龍頭裂縫旁 */
  const LIVE = {}; let gen = 0;
  function stay() { const id = SC.id, g = gen; const put = (k, u, nm, x, y, f, lines) => { if (LIVE[k]) return; LIVE[k] = 1; G.AMB.add(u, x, y, { name: nm, hold: 1, pace: 1, px: x, py: y, R: 200, hk: (G.HKH && G.HKH[u]) || 1 }).then(n => { if (!n || g !== gen || SC.id !== id) { if (n) G.AMB.remove(n); return; } n.face = f; n.hk = (G.HKH && G.HKH[u]) || 1; n.onTalk = () => G.DLG.start([say(nm === '白霙' ? 'hk_shirami' : 'hk_nurarihyon', pick(lines))]); LIVE[k] = n; }); };
    if (id === M4 && F().dr_m3) put('sh', 'n_hk_shirami', '白霙', 210, 600, 1, ['退路我守著。', '冰撐得住。……你別回頭。', '那個人有沒有好好吃飯？']);
    if (id === M5 && F().dr_m4 && !F().dr_m6) put('nu', 'n_hk_nurarihyon', '滑瓢', 980, 660, -1, ['下面很深。……準備好了再下去。', '牠在做惡夢。我聽得到。', '那兩個蛇，在等我們。']); }

  /* r3.866.0：從龍頭的裂縫進去，先跑過一段往裡面走的路（一直跑的地圖，規則在 356）：身後的晶體一根一根長出來把路封死，心跳快就跑、慢就打 */
  const CR = i => 'a/p/objs/run_crystal' + i + '.webp', CW = [150, 150, 170]; let hb = 0;
  (G.RUNMAPS = G.RUNMAPS || {}).Q_run_drag = { name: '龍的體內・深處', dir: 1, from: M6, hpK: 0.8, atkK: 0.7, band: [530, 826], seq: ['a', 'b', 'a', 'b', 'a', 'b', 'a', 'e'], cam: { yt: 404, yb: 836, k: 420, sq: 0.8 }, units: ['x2_core'], lamps: [[70, 560, 7, 0.7]],
    rk: [[CR(0), 140], [CR(1), 140], [CR(2), 150, 0.9]], rocks: [[1300, 610, 1], [1850, 790, 3], [2400, 700, 2], [2950, 600, 1], [3400, 800, 2], [5250, 640, 3], [5750, 790, 1], [6300, 600, 2], [6800, 730, 1], [7350, 800, 2], [7850, 620, 3], [9800, 770, 1], [10300, 620, 2], [10800, 710, 1], [11300, 800, 3], [11800, 600, 2], [12300, 730, 1]],
    gates: [[4400, ['fuka_ashigaru', 'fuka_sohei', 'fuka_ashigaru', 'fuka_sohei']], [8900, ['kyokotsu', 'fuka_sohei', 'fuka_kaji', 'kyokotsu']]], cpt: [420, 3500, 4500, 8000, 9000],
    chase: { cl: ['#2c0d12', '#3d141a', '#1c080c', '#4e1c20', '#140507'], ev: 11, amb: (T, x, y, g) => { const i = Math.random() * 3 | 0, n = T.prop(CR(i), x, y, { w: 4, base: 0.96, face: Math.random() < 0.5 ? 1 : -1 }); let t = 0; const f = T.every(() => { n.w = Math.min(CW[i], 4 + CW[i] * ++t / 9); if (t > (g ? 420 : 170)) { T.off(f); T.drop(n); } }); },
      grab: (T, x, y, m, r) => { for (let i = 0; i < Math.min(4, m); i++) { const n = T.prop(CR(i % 3), x + (Math.random() - 0.5) * r * 2, y + (Math.random() - 0.5) * r * 0.6, { w: 4, base: 0.96 }); let t = 0; const f = T.every(() => { n.w = Math.min(110, 4 + 110 * ++t / 6); if (t > 46) { T.off(f); T.smoke(n.x, n.y, 0.8); T.drop(n); } }); } } },
    wall: { act: 'smash', hw: 90, P: [0, 1, 2, 3, 4].map(i => [CR(i % 2), 150, 40 + i * 61, (i % 2) * 36, 0.96]), fx: (T, x, y0, y1) => { for (let i = 0; i < 4; i++) { const y = y0 + 20 + i * (y1 - y0) / 4; T.fx('x2_core', 'fx_debris', { x, y: y - K(y) * 0.4, size: K(y) * 2, by: 'w', tpf: 3, tint: '236,150,120' }); } } },
    fall: { kind: 'rise', im: CR(0), w: 140, tint: '255,130,90', hit: (T, x, y, k) => T.fx('x2_core', 'fx_debris', { x, y: y - k * 0.3, size: k * 1.7, by: 'w', tpf: 3, tint: '236,150,120' }) },
    tick: (T, g) => { if (++hb >= (g ? 72 : 36)) { hb = 0; SC.shake = Math.max(SC.shake || 0, g ? 2 : 3); T.fx('x2_core', 'fx_crack_glow_l', { x: H.x + rnd(-260, 260), y: rnd(560, 810), size: K(700) * 2.6, by: 'w', sy: 0.5, tpf: 6, layer: 'g', a: 0.6, tint: '255,120,80', add: 1 }); } },
    mates: [{ id: 'nu', u: 'n_hk_nurarihyon', name: '滑瓢', bk: 90, dy: 14 }], fell: ['nu', '起來。這裡不是睡覺的地方。'], open: () => clean(G.LN('344_dragon_story.41')),
    start: ['快跑！', '往右，心跳的方向'], shut: ['晶體封住了路', '打倒前面的敵人'], go: ['碎開了！', '心跳變快了，跑！'], bar: ['離深處還有 # 步', '擋路的還有 # 隻'],
    talk: [[1800, ['ghost', '……痛……好痛……'], ['nu', '是那條龍。牠在說夢話。']], [6200, ['ghost', '……不要……再叫我了……'], ['nu', '有人一直在牠耳邊叫牠。']], [10400, ['nu', '心跳很近了。別停。']]] };
  /* ======================= 四、掛勾 ======================= */
  const en0 = G.STORY.onEnter.bind(G.STORY);
  G.STORY.onEnter = function (id) { en0(id); gen++; for (const k in LIVE) delete LIVE[k]; BR.t = 0; BR.glow = 0; BR.frz = 0; HB.t = 0; HB.fl = 0; DS.cry = null; DS.wait = null; DS.drops.length = 0; DS.su = null; DS.pure = 0; if (DS.ally && DS.ally.map !== id) DS.ally = null;
    if (id === M5 && !F().dr_m4) SC.lock.crack = '岩縫還是閉著的'; if (id === M6 && !F().dr_m5) SC.lock.west = '回頭的路被肉壁擠住了'; if (id === M6 || id === M7) hcLoad();
    if (id === CO && !F().hk_s2) SC.lock.east = '浪還沒退，路還沒露出來';
    if (!MAPS[id]) return; obLoad();
    if (id === M6 && F().dr_m4 && !F().dr_m5 && !F().dr_run) { G.QSTAGE.runTo('Q_run_drag', null, () => { F().dr_run = 1; G.SAVE.markDirty(); SC.trans = { t: 0, to: M6, at: [120, 660] }; }); SC.trans.t = 23; return; }   /* 畫面還是黑的時候就接過去 */
    G.STORY.later(40, () => { if (SC.id !== id || (G.HW && G.HW.sc)) return; const f = F();
      if (id === M2 && !f.dr_m1) s3(); else if (id === M3 && f.dr_m1 && !f.dr_m2) s4(); else if (id === M4 && f.dr_m2 && !f.dr_m3) s5(); else if (id === M5 && f.dr_m3 && !f.dr_m4) s6(); else if (id === M6 && f.dr_m4 && !f.dr_m5) s7(); else if (id === M7 && f.dr_m5 && !f.dr_m6) s8(); else stay();
      if (id === M6 && !f.dr_m5) SC.lock.east = '前面的肉壁在收縮';
      if ((id === M3 && !f.dr_m1) || (id === M4 && !f.dr_m2) || (id === M5 && !f.dr_m3)) { for (const p of SC.def.portals) if (p.id === 'east') SC.lock.east = '前面的岩鱗還在震動'; } }); };
  const ss0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { ss0(); try { mechStep(); if (DS.wait && DS.wait() && !(G.HW && G.HW.sc)) { const n = DS.next; DS.wait = null; n && n(); } } catch (x) { console.warn('dragon', x); } };
  (function hkD() { if (!G.drawLoot) return G.WAIT(hkD, 60); const d0 = G.drawLoot; G.drawLoot = function () { try { drawGround(); } catch (x) {} return d0.apply(this, arguments); }; })();
  DS.test = k => { const f = F(); f.gameClear = 1; f.hk_s0 = f.hk_s1 = f.hk_s2 = 1; const m = { tail: [M2, 0], front: [M3, 1], back: [M4, 2], head: [M5, 3], tunnel: [M6, 4], heart: [M7, 5], after: [CO, 6] }[k]; if (!m) return; for (let i = 1; i <= 6; i++) f['dr_m' + i] = i <= m[1] ? 1 : 0; if (k === 'after') f.dr_done = 0; f.dr_run = k === 'tunnel' ? 1 : 0; G.SC.trans = { t: 0, to: m[0], at: [300, 660] }; };
  DS.M = { M6, M7 };
  /* r3.782.0：行旅繪圖「守護之龍篇」（第 18 組）：篇章完成後，龍尾～龍頭走過的能直接去（龍內部、心室不列） */
  (function hn() { const HB = G.HUB; if (!HB || !HB.chName || !HB.maxCh || !HB.ids) return G.WAIT(hn, 90);
    const DRM = [M2, M3, M4, M5], c0 = HB.chName, o0 = HB.open, ids0 = HB.ids, f0 = HB.firstOf, ch0 = HB.chOf, m0 = HB.maxCh;
    HB.chName = c => c === 18 ? '外傳　守護之龍' : c0(c); HB.open = c => c === 18 ? !!F().dr_done : o0(c);
    HB.ids = c => c === 18 ? DRM.slice() : ids0(c); HB.firstOf = c => c === 18 ? M2 : f0(c);
    HB.chOf = id => DRM.includes(id) ? 18 : ch0(id); HB.maxCh = () => F().dr_done ? Math.max(18, m0()) : m0(); })();
}));

/* ■ 345_dragon_boss
 * 說明    : 一、共用：頭目＝一般敵人圖集（hkb_*），由本檔驅動（stun＝不走一般 AI）；血量照頭目契約 G.BAL.bossHP(L, 層級)；
 *               floor＝血量下限（撤退戰打到門檻就停，不會被打死、不掉寶）；上方血條本檔自己畫（兩人＝兩條）。
 *               預警用 139 的紅色範圍（U.lane／U.circ），判定在動作的命中時間；大招會擊退或擊飛主角。
 *           二、八岐分身（G.DRB.twins）
 *               赫灼（火・雷）：火繩三段（前方近身）、雷落（主角腳下＋兩旁三點落雷，交接雷圖）、八岐火頭（交接蛇頭火，前方一長條、擊飛）。
 *               沙霧（水・毒）：濡繩三段、水蛇波（地面水浪往前推，交接水浪圖）、毒霧圈（腳下霧環＋4 秒毒區）、八岐水頭（交接蛇頭水柱，貫穿一長條）。
 *               暴走：血量掉到 55% 播變身（赫灼 skill3／沙霧 rage）→ 換暴走圖集，出手間隔 ×0.75、招式加大。
 *               八頭相喰：兩人都在、都低於一半血 → 兩人退到左右兩側同時推掌，火蛇、水蛇對穿整個場地（兩條預警）。
 *           三、腐化巨龍・人形（G.DRB.iwamori）
 *               岩爪三連（第三下砸地裂開、擊飛）、岩槍（爪尖落點起一列岩柱依序突出）、腐蝕咆哮（全場小傷＋震退，出招前龍眼發紫光）、
 *               岩甲（受傷 −70%，挨到 8% 最大血量就碎甲 → 3 秒破綻、受傷 ×1.5）。
 *           四、協戰：G.DRB.ally(u, 名字, 身高, 招式表)＝281 地圖友軍（不會倒下），每次出手輪換普攻／技能，命中附 ELFX 特效。
 * 介面    : G.DRB.twins({ map, floor:0.3, hpK, onEnd(r) })、G.DRB.iwamori({ floor, onEnd(r) })、G.DRB.end()、G.DRB.on
 * 依賴    : 284_balance（BAL）、139_foeai（U.lane／circ／inLane、knockHero）、205_yskill（YSK.fx／FXL／ELFX）、26_boss（launchHero）、281_mapally（MALLY）
 */
G.MOD(3110, '345_dragon_boss', (function () {
  'use strict';
  const SC = G.SC, H = G.H, A = G.ANIM, TK = 1000 / 60, HH = G.FN.hh, S = G.FN.depth, K = G.FN.hhAt;
  const rnd = G.FN.rnd, pick = G.FN.pick, sgn = v => v < 0 ? -1 : 1;
  const U = () => G.FOEAI && G.FOEAI.U, Y = () => G.YSK;
  const DRB = G.DRB = { on: null };
  const lv = () => Math.max((SC.def && SC.def.lv) || 1, (G.RPG && (G.RPG.d().lv || 1) + (G.RPG.d().pk || 0)) || 1);   /* r3.832.0：含巔峰 */
  const unit = e => G.enemyUnit(e.type);
  const durMs = (e, n) => { const u = unit(e), r = u && u.act[n]; return r ? A.dur(r) : 600; };
  const hitMs = (e, n, i) => { const u = unit(e), r = u && u.act[n]; return (r && r.hitMs && r.hitMs[i || 0]) || durMs(e, n) * 0.45; };

  /* ---------- 生成 ---------- */
  function mk(type, x, y, o) { const e = G.spawnOni(x, y, 0, lv(), type); if (!e) return null;
    Object.assign(e, { elite: null, _pal: null, hkb: 1, name: o.name,   /* 生成時別的模組可能隨機加成精英（氣焰、血條）：頭目不要 */ stun: 1e9, delay: 0, alpha: 1, noLoot: 1, noDrop: 1, noExp: 1, _nobar: 1, hp: o.hp, hpMax: o.hp, atk: o.atk, floor: Math.round(o.hp * (o.floor || 0)),
      face: sgn(H.x - x), bs: { ph: 'idle', t: 0, cd: 90, mv: null, rage: 0 }, r0: o.r, ratio: o.r, sp: 1 });
    if (G.LVS && G.LVS.def) e.def = G.LVS.def(lv()); return e; }
  /* 不會被打死（撤退戰／戰敗演出）：跟 205 骨堆同一招，扣血前先墊高，扣完夾在下限 */
  (function hkDm() { if (!G.damageOni) return G.WAIT(hkDm, 60); const d0 = G.damageOni; G.damageOni = function (e) { if (!e || !e.hkb || e.st === 'dead') return d0.apply(this, arguments);
      if (e.bs && e.bs.armor > 0) { const h0 = e.hp; e.hp += 1e9; let r; try { r = d0.apply(this, arguments); } finally { e.hp -= 1e9; } const lost = h0 - e.hp; e.hp = h0 - lost * 0.3; e.bs.armor -= lost; if (e.bs.armor <= 0) armorBreak(e); if (e.hp < e.floor) e.hp = e.floor; return r; }
      if (e.bs) { const L = e.bs.hits || (e.bs.hits = []); L.push(G.t); while (L.length && G.t - L[0] > 150) L.shift(); }   /* 連續挨打紀錄（震開招式） */
      const vk = e.bs && e.bs.vulT > G.t ? (e.bs.vulK || 1.5) : 1, h0 = e.hp; e.hp += 1e9; let r; try { r = d0.apply(this, arguments); } finally { e.hp -= 1e9; } if (vk > 1) e.hp = h0 - (h0 - e.hp) * vk;
      e.stun = 1e9; e.kb = 0; if (e.hp < e.floor) e.hp = e.floor; return r; }; })();

  /* ---------- 動作播放 ---------- */
  function play(e, n, ev, o) { o = o || {}; const sp = e.sp || 1; e._an = { n, t0: G.t, u: G.t + 1e6 }; e.bs.mv = { n, t: 0, sp, dur: o.dur || durMs(e, n), ev: (ev || []).map(x => Object.assign({ done: 0 }, x)), then: o.then, mvx: o.mvx || 0 }; }
  function runMv(e) { const m = e.bs.mv; if (!m) return false; m.t++; const ms = m.t * TK * m.sp; if (m.mvx) { const nx = e.x + m.mvx * S(e.y); if (SC.walkable(nx, e.y)) e.x = nx; }
    for (const v of m.ev) if (!v.done && ms >= v.ms) { v.done = 1; try { v.fn(e); } catch (x) { console.warn('drb ev', x); } }
    if (ms >= m.dur) { e.bs.mv = null; e._an = { n: 'idle', t0: G.t, u: G.t + 1e6 }; if (m.then) m.then(e); return false; } return true; }
  /* 判定 */
  function hitHero(e, m, kb, up) { if (H.hp <= 0) return false; const ok = G.hurtHero(e.atk * m, e.x); if (ok) { if (kb && G.knockHero) G.knockHero(e.x, e.y, kb); if (up && G.BOSS && G.BOSS.launchHero) G.BOSS.launchHero(up); } return ok; }
  const inFront = (e, r, w) => { const k = K(e.y), dx = (H.x - e.x) * e.face; return dx > -k * 0.3 && dx < r * k && Math.abs(H.y - e.y) < w * k * 0.5; };
  const inCirc = (x, y, r) => Math.hypot(H.x - x, (H.y - y) * 1.6) < r * K(y);
  const inLane = (x0, y0, x1, y1, w) => { const u = U(); return u && u.inLane ? u.inLane(x0, y0, x1, y1, w) : false; };
  const tLane = (e, x0, y0, x1, y1, w, life) => { const u = U(); if (u && u.lane) u.lane(e, x0, y0, x1, y1, w, life); };
  const tCirc = (e, x, y, r, life) => { const u = U(); if (u && u.circ) u.circ(e, x, y, r, life); };
  const efx = (e, n, x, y, o, life) => { try { Y().ELFX.go(e, n, x, y, o || {}, life || 50); } catch (x) {} };
  const ufx = (e, n, x, y, o) => { try { return Y().fx(e, n, x, y, o || {}); } catch (x) { return null; } };
  /* ---------- 新特效（431 G.MFX＋436 特效庫）：開打就載自己那一組圖，圖到了用新的，沒到用舊的 efx／ufx ----------
   * 只管畫面：傷害、預警、位移不動；交接的蛇頭、水浪、岩柱、落石圖照用，這裡補命中、地裂、爆發 */
  const bx = (sh, el, f) => (X, o) => { const B = G.TK && G.TK.KZ && G.TK.KZ.FXK && G.TK.KZ.FXK.BX; if (B && B[sh]) B[sh](X, Object.assign({ el }, o, f ? f(X, o) : null)); };
  const whip = (p, bit) => (X, o) => { const S9 = [['ktM01', 'x'], ['ktU09', '-x'], ['ngA1', 'x']][(o.i || 0) % 3], w = o.big ? 3.0 : 2.4; X.m(S9[0], o.big ? 1.2 : 1.0, 0.58, w, { p, life: 20, wipe: S9[1], wd: 5, s0: 1, gl: 0.35 }); X.bits(bit, X.x(1.1), X.y(0.55), o.big ? 8 : 4, { p, sp: 4.4 }); X.dust(X.x(0.9), X.s.y, o.big ? 1.9 : 1.3, 2); };
  const DT = {
    twins: { $: 'ktM01 ktU09 ngA1', fsw: whip('crimson', 'b.ember'), wsw: whip('tide', 'b.drop'), fhit: bx('impact', 'hell'), whit: bx('splash', 'water'), bolt: bx('strike', 'thunder'), fend: bx('zone', 'hell'), flane: bx('pillar', 'fire', () => ({ h: 1.7 })), wend: bx('zone', 'water'), wash: bx('wave', 'water'), mist: bx('pool', 'poison'), fpush: bx('zone', 'hell'), wpush: bx('zone', 'water'), frage: bx('blast', 'hell'), wrage: bx('blast', 'water') },
    iwamori: { sw: bx('claw', 'earth'), hit: bx('impact', 'earth'), slam(X, o) { bx('nquake', 'earth')(X, o); bx('stomp', 'earth', () => ({ w: 0 }))(X, { x: o.x, y: o.y, r: o.r * 0.8 }); }, spk: bx('impact', 'earth'), roar: bx('roar', 'dark'), skin(X, o) { X.g('eSlam', X.s.x, X.s.y, 2.2, { life: 34, s0: 1.4, sd: 16 }); X.gather('b.rock', 14, 34, 1.7, { p: 'stone' }); X.at(26, () => { X.crack(X.s.x, X.s.y, 2.2); X.b('eBImp', X.s.x, X.s.y, 1.8, { life: 30 }); X.dust(X.s.x, X.s.y, 2.0); }); }, push: bx('zone', 'earth'), brk: bx('zone', 'earth') },
    dragon: { roar(X, o) { for (let i = 0; i < 4; i++) X.c('aHowl', o.x + o.f * (0.3 + i * 0.55) * X.h, o.y, 1.2 + i * 0.5, { rc: 'dark', f: -o.f, life: 26, wt: i * 6, s0: 0.5, fo: 12, vx: o.f * 0.03 * X.h }); X.shake(6); }, quake: bx('nquake', 'earth'), slam(X, o) { bx('nquake', 'earth')(X, o); bx('zone', 'earth')(X, o); X.crack(o.x, o.y, X.wr(o.r, o.y) * 1.1); }, rock: bx('zone', 'earth'),
      /* 腐化吐息：從嘴一路推到場地另一頭，一排一排紫火竄起、地面留腐蝕 */
      breath(X, o) { const k = HH() * S(o.y), f = o.f || 1, st = 1.55 * k, n = Math.max(5, Math.min(14, Math.ceil((o.len || 1200) / st))), h = 1 / X.h; for (let i = 0; i < n; i++) { const x = o.x + f * (i + 0.6) * st, T = 3 + i * 2, up = i % 2 ? -1 : 1;
          X.at(T, () => { X.g('dMark', x, o.y, 3.0 * k * h, { p: 'dark', life: 88, lp: 7, fi: 6, fo: 22, s0: 0.5, sd: 10, flat: 0.5, a: 0.8 }); X.b('dBind', x, o.y + up * 0.7 * k, 0, { h: X.rnd(2.0, 2.7) * k, life: 40, s0: 0.7, sd: 8, f: up }); });
          X.at(T + 30, () => X.b('dBind', x + f * 0.5 * k, o.y - up * 0.8 * k, 0, { h: X.rnd(1.7, 2.3) * k, life: 40, s0: 0.7, sd: 8, f: -up })); X.at(T + 58, () => { X.b('dBind', x, o.y + up * 0.2 * k, 0, { h: X.rnd(1.5, 2.1) * k, life: 36, s0: 0.7, sd: 8, f: up }); if (i % 2) X.bits('b.ember', x, o.y, 3, { p: 'dark', sp: 3, up: 2.6, g: 0.4 }); }); }
        for (let i = 0; i < 5; i++) X.at(i * 16, () => X.c('aHowl', o.mx + f * 0.8 * k, o.my, 2.0 * k / X.h, { rc: 'dark', f: -f, life: 24, s0: 0.5, vx: f * 0.05 * k })); } } };
  const DV = (e, fn, o) => { const M = G.MFX; if (!M || !M.on || !e) return false; const k = e.type === 'hk_proxy' ? 'dragon' : e.tw ? 'twins' : 'iwamori', id = 'drg:' + k; if (!M.on(id)) { if (!M.on(id, 1)) M.need(id, DT[k]); if (!M.use(id)) return false; } const f = fn && DT[k][fn]; if (!f) return false; M.run(e, 2, f, o || {}); return true; };
  const LDW = (types, k) => { const M = G.MFX; if (!M || !M.wait) return G.QST.load(types); if (!M.on('drg:' + k, 1)) M.need('drg:' + k, DT[k]); return Promise.all([G.QST.load(types), M.wait('drg:' + k)]); };   /* 圖集和特效圖都到齊才開打 */
  const shake = G.FN.shake;
  /* 蛇頭（交接 1024×512，圖集 hkfx）：掛在施放者身上畫（身前） */
  function snake(e, name, dir, k) { const u = G.enemyUnit('hkfx'); if (!u || !u.fx || !u.fx[name] || !Y()) return; const s = (e._sc || 0.4) * 1.67 * (k || 1), x = e.x + dir * 23 * (e._sc || 0.4), y = e.y - 147 * (e._sc || 0.4);
    Y().FXL.push({ e, u, r: u.fx[name], x, y, t: 0, sc: s, flip: dir < 0, at: null, body: 1, life: Math.ceil(A.dur(u.fx[name]) / TK), loop: 0, a: 1 }); }
  /* 毒區 */
  const PZ = [];
  function pzStep() { for (let i = PZ.length - 1; i >= 0; i--) { const z = PZ[i]; z.t++; if (z.t % 30 === 15 && inCirc(z.x, z.y, z.r)) { if (G.hurtHero(z.e.atk * 0.22, z.x) && G.HDEB) G.HDEB.set('poison', 60); } if (z.t % 40 === 1) efx(z.e, 'rot_mist', z.x + rnd(-1, 1) * K(z.y) * z.r * 0.6, z.y, { g: 1 }, 50); if (z.t > z.life) PZ.splice(i, 1); } }

  /* ---------- 震開（防連續近身）：2.5 秒內挨 7 下、主角又貼在 1.6 身高內 → 短起手（紅圈 0.3 秒）＋身邊一圈震飛；冷卻 6 秒 ----------
   * 特效：既有粒子招式（ELFX）——赫灼 fire_burst＋blast、沙霧 dark_wave＋landing_splash、腐化巨龍 stomp_wave＋stone_crack */
  const PUSH = { kakushaku: ['fire_burst', 'blast', 'guard'], sagiri: ['dark_wave', 'landing_splash', 'guard'], iwamori: ['stomp_wave', 'stone_crack', 'guard'] };
  function wantPush(e) { const R = e.bs, L = R.hits || []; if ((R.pushCd || 0) > G.t || L.length < 7) return false; return Math.hypot(H.x - e.x, (H.y - e.y) * 1.5) < K(e.y) * 1.6; }
  function push(e, then) { const R = e.bs, k = K(e.y), P = PUSH[e.tw || 'iwamori'] || PUSH.iwamori, r = e.tw ? 1.7 : 2.1; R.pushCd = G.t + 360; R.hits = []; e.face = sgn(H.x - e.x);
    tCirc(e, e.x, e.y, k * r, 18); if (!DV(e)) efx(e, P[0], e.x, e.y, { g: 1 }, 40);
    play(e, P[2], [{ ms: 300, fn: () => { if (!DV(e, e.tw === 'kakushaku' ? 'fpush' : e.tw ? 'wpush' : 'push', { x: e.x, y: e.y, r })) { efx(e, P[1], e.x, e.y - k * 0.3, {}, 40); efx(e, P[0], e.x, e.y, { g: 1 }, 50); } shake(6); if (inCirc(e.x, e.y, r)) hitHero(e, 0.45, 3.2, 0.6); } }], { dur: 560, then }); }
  DRB.push = push; DRB.wantPush = wantPush;

  /* ======================= 八岐分身 ======================= */
  const TW = {
    kakushaku: { n: '赫灼', moves: ['rope', 'rope', 'thunder', 'firehead'] },
    sagiri: { n: '沙霧', moves: ['rope', 'rope', 'wave', 'mist', 'waterhead'] } };
  function rope(e, then) { const seq = ['atk1', 'atk2', 'atk3'], n = e.bs.rage ? 3 : 1 + ((Math.random() * 3) | 0); let i = 0;
    const one = () => { const a = seq[i], k = K(e.y); e.face = sgn(H.x - e.x); tLane(e, e.x, e.y, e.x + e.face * k * 1.6, e.y, k * 0.6, Math.round(hitMs(e, a) / TK));
      play(e, a, [{ ms: hitMs(e, a), fn: () => { const big = a === 'atk3', fr = e.tw === 'kakushaku'; DV(e, fr ? 'fsw' : 'wsw', { i, big }); if (inFront(e, 1.7, 0.9) && hitHero(e, big ? 1.0 : 0.65, big ? 1.6 : 0.6, big ? 0.5 : 0)) DV(e, fr ? 'fhit' : 'whit', { x: H.x, y: H.y, w: k * (big ? 1.9 : 1.3) }) || efx(e, fr ? 'blast' : 'landing_splash', H.x, H.y - k * 0.4, {}, 40); if (big) shake(4); } }],
        { then: () => { i++; if (i < n) one(); else then(); } }); }; one(); }
  function thunder(e, then) { const k = K(e.y), pts = [[H.x, H.y], [H.x + rnd(0.8, 1.4) * k, H.y + rnd(-0.3, 0.3) * k], [H.x - rnd(0.8, 1.4) * k, H.y + rnd(-0.3, 0.3) * k]];
    if (e.bs.rage) pts.push([H.x + rnd(-2, 2) * k, H.y + rnd(-0.4, 0.4) * k]); e.face = sgn(H.x - e.x);
    for (const p of pts) tCirc(e, p[0], p[1], K(p[1]) * 0.7, 27);
    play(e, 'skill1', [{ ms: 290, fn: () => { if (!DV(e)) for (const p of pts) ufx(e, 'thunder', p[0], p[1], { g: 1, k: 1.15 }); } },
      { ms: 450, fn: () => { let hit = 0; for (const p of pts) if (!hit && inCirc(p[0], p[1], 0.7)) hit = hitHero(e, 1.1, 0.8, 0.4); shake(5); for (const p of pts) DV(e, 'bolt', { x: p[0], y: p[1] }) || efx(e, 'lightning_strike', p[0], p[1], { g: 1 }, 40); } }], { then }); }
  function firehead(e, then) { const k = K(e.y); e.face = sgn(H.x - e.x); const L = 4.2 * k * (e.bs.rage ? 1.15 : 1), x1 = e.x + e.face * L;
    tLane(e, e.x, e.y, x1, e.y, k * 0.9, 32);
    play(e, 'skill2', [{ ms: 100, fn: () => snake(e, 'fx_snake_fire', e.face, e.bs.rage ? 1.15 : 1) }, { ms: 540, fn: () => { if (inLane(e.x, e.y, x1, e.y, k * 0.9)) hitHero(e, 1.6, 2.6, 0.8); shake(6); if (DV(e, 'fend', { x: x1 - e.face * k * 0.6, y: e.y, r: 1.1 })) for (let j = 1; j < 4; j++) DV(e, 'flane', { x: e.x + e.face * L * j / 4.6, y: e.y }); else efx(e, 'eruption', x1 - e.face * k * 0.6, e.y, { g: 1 }, 50); } }], { then }); }
  function wave(e, then) { const k = K(e.y); e.face = sgn(H.x - e.x); const L = 5 * k, x1 = e.x + e.face * L; tLane(e, e.x, e.y, x1, e.y, k * 0.8, 27);
    play(e, 'skill1', [{ ms: 450, fn: () => { const it = ufx(e, 'water_wave', e.x + e.face * k * 0.8, e.y, { g: 1, k: 1.1 }); if (it) { const x0 = it.x; it.at = () => [x0 + e.face * Math.min(1, it.t / 40) * L * 0.8, it.y]; } } },
      { ms: 620, fn: () => { DV(e, 'wash', { x: e.x + e.face * k * 2.6, y: e.y, w: k * 2.2, f: e.face }); if (inLane(e.x, e.y, x1, e.y, k * 0.8)) { hitHero(e, 1.1, 1.8, 0.3); DV(e, 'whit', { x: H.x, y: H.y, w: k * 1.8 }) || efx(e, 'landing_splash', H.x, H.y, { g: 1 }, 40); } } }], { then }); }
  function mist(e, then) { const k = K(e.y), r = e.bs.rage ? 1.7 : 1.35; tCirc(e, e.x, e.y, k * r, 20);
    play(e, 'skill2', [{ ms: 330, fn: () => { DV(e, 'mist', { x: e.x, y: e.y, r, life: 230 }); ufx(e, 'mist_ring', e.x, e.y, { g: 1, k: r / 1.35 }); if (inCirc(e.x, e.y, r)) hitHero(e, 0.6, 1.2); PZ.push({ e, x: e.x, y: e.y, r, t: 0, life: 240 }); } }], { then }); }
  function waterhead(e, then) { const k = K(e.y); e.face = sgn(H.x - e.x); const L = 4.5 * k * (e.bs.rage ? 1.15 : 1), x1 = e.x + e.face * L; tLane(e, e.x, e.y, x1, e.y, k * 0.75, 32);
    play(e, 'skill3', [{ ms: 100, fn: () => snake(e, 'fx_snake_water', e.face, e.bs.rage ? 1.15 : 1) }, { ms: 540, fn: () => { if (inLane(e.x, e.y, x1, e.y, k * 0.75)) hitHero(e, 1.5, 2.2, 0.5); shake(5); DV(e, 'wend', { x: x1 - e.face * k * 0.6, y: e.y, r: 1.0 }); DV(e, 'whit', { x: e.x + e.face * L * 0.45, y: e.y, w: k * 1.8 }); } }], { then }); }
  const TM = { rope, thunder, firehead, wave, mist, waterhead };
  function rageUp(e) { const R = e.bs; R.rage = 1; const an = e.tw === 'kakushaku' ? 'skill3' : 'rage';
    play(e, an, [{ ms: 485, fn: () => { e.type = 'hkb_' + e.tw + '_r'; e._ysk = undefined; shake(6); DV(e, e.tw === 'kakushaku' ? 'frage' : 'wrage', { x: e.x, y: e.y - 0.45 * K(e.y), gy: e.y, w: K(e.y) * 3 }) || efx(e, e.tw === 'kakushaku' ? 'fire_burst' : 'dark_wave', e.x, e.y, { g: 1 }, 50); } }], { then: () => { e.sp = 1.15; } }); }
  function twinStep(e, D) { const R = e.bs; R.t++; e.stun = 1e9; e.kb = 0; e.alpha = 1;
    if (R.down) { if (!e._an || e._an.n !== 'down') e._an = { n: 'down', t0: G.t, u: G.t + 1e6 }; return; }   /* 決戰：倒下的那個跪著（另一個暴走） */
    if (R.mv && R.mv.t * TK < R.mv.dur * 0.3 && R.mv.n !== 'guard' && wantPush(e)) { R.mv = null; push(e, () => { R.cd = 40; }); return; }
    if (runMv(e)) return; if (wantPush(e)) { push(e, () => { R.cd = 40; }); return; }
    if (D.combo) return;   /* 合體技中由 comboStep 控制 */
    if (!R.rage && D.allowRage && e.hp < e.hpMax * 0.7 && !R.preR) { R.preR = 1; G.QST.load(['hkb_' + e.tw + '_r']); }
    if (!R.rage && e.hp < e.hpMax * 0.55 && D.allowRage && G.enemyUnit('hkb_' + e.tw + '_r')) { rageUp(e); return; }
    const k = K(e.y), dx = H.x - e.x, d = Math.hypot(dx, (H.y - e.y) * 1.5); e.face = sgn(dx);
    if (--R.cd > 0) { /* 走位：赫灼貼近、沙霧保持中距離；兩人錯開 */ const want = e.tw === 'kakushaku' ? 1.3 : 2.6, mate = D.list.find(o => o !== e), oy = mate && Math.abs(mate.y - e.y) < k * 0.4 ? (e.y < mate.y ? -0.5 : 0.5) * k : 0;
      const tx = H.x - sgn(dx) * want * k, ty = H.y + oy, ddx = tx - e.x, ddy = ty - e.y, dd = Math.hypot(ddx, ddy);
      if (dd > k * 0.25) { const sp = (e.bs.rage ? 2.4 : 2) * S(e.y), nx = e.x + ddx / dd * sp, ny = e.y + ddy / dd * sp; if (SC.walkable(nx, ny)) { e.x = nx; e.y = ny; } e._an = { n: dd > k * 1.5 ? 'run' : 'walk', t0: e._an && (e._an.n === 'run' || e._an.n === 'walk') ? e._an.t0 : G.t, u: G.t + 1e6 }; }
      else if (!e._an || e._an.n !== 'idle') e._an = { n: 'idle', t0: G.t, u: G.t + 1e6 }; return; }
    let mv = pick(TW[e.tw].moves); if (mv === 'rope' && d > k * 2.2) mv = e.tw === 'kakushaku' ? pick(['thunder', 'firehead']) : pick(['wave', 'waterhead']);
    TM[mv](e, () => { R.cd = Math.round(rnd(50, 90) * (R.rage ? 0.75 : 1)); }); }
  /* 八頭相喰 */
  function comboStart(D) { const [a, b] = D.list, cx = Math.max(SC.def.w * 0.3, Math.min(SC.def.w * 0.7, H.x)), y = H.y, k = K(y); D.combo = { t: 0, cx, y }; D.comboCd = 1500;
    for (const e of D.list) { e.bs.mv = null; e._an = { n: 'run', t0: G.t, u: G.t + 1e6 }; }
    a.bs.cx = cx - 3.2 * k; b.bs.cx = cx + 3.2 * k; G.UI.banner('八頭相喰', ''); }
  function comboStep(D) { const C = D.combo; C.t++; const k = K(C.y), [a, b] = D.list;
    if (C.t < 50) { for (const e of D.list) { e.x += (e.bs.cx - e.x) * 0.12; e.y += (C.y - e.y) * 0.12; e.face = sgn(C.cx - e.x); } return; }
    if (C.t === 50) { const y1 = C.y - 0.35 * k, y2 = C.y + 0.35 * k; C.l1 = [a.x, y1, b.x, y1]; C.l2 = [b.x, y2, a.x, y2]; tLane(a, ...C.l1, k * 0.7, 34); tLane(b, ...C.l2, k * 0.7, 34);
      for (const e of D.list) play(e, 'combo', [], { then: () => {} }); snake(a, 'fx_snake_fire', 1, 1.5); snake(b, 'fx_snake_water', -1, 1.5); }
    if (C.t === 84) { if (inLane(...C.l1, k * 0.7) || inLane(...C.l2, k * 0.7)) hitHero(a, 2.0, 3, 1); shake(9); if (DV(a, 'fend', { x: C.cx, y: C.y, r: 1.6 })) { DV(b, 'wend', { x: C.cx, y: C.y, r: 1.5 }); for (const j of [-1.8, -0.9, 0.9, 1.8]) DV(j < 0 ? a : b, j < 0 ? 'flane' : 'whit', { x: C.cx + j * k, y: C.y + (j < 0 ? -0.3 : 0.3) * k, w: j < 0 ? 0 : k * 1.8 }); } else efx(a, 'eruption', C.cx, C.y, { g: 1 }, 60); }
    if (C.t > 120) { D.combo = null; for (const e of D.list) { e.bs.cd = 80; } } else for (const e of D.list) runMv(e); }
  DRB.twins = function (o) { if (DRB.on) return; const L = lv(), B = G.BAL, base = (B ? B.bossHP(L, 'ch') : 1e6) * 0.5 * (o.hpK || 1), atk = B ? B.bossAtk(L, 'ch') : 500, k = K(H.y);
    const types = ['hkb_kakushaku', 'hkb_sagiri', 'hkfx'].concat(o.final ? ['hkb_kakushaku_r', 'hkb_sagiri_r'] : []); return LDW(types, 'twins').then(() => {   /* 暴走圖集等血量快到才載（省顯示卡記憶體） */
      const xa = Math.min(SC.def.w - 150, H.x + 3.2 * k), list = [];
      for (const [tw, dy] of [['kakushaku', -0.45], ['sagiri', 0.45]]) { const e = mk('hkb_' + tw, xa + (tw === 'sagiri' ? 0.8 * k : 0), H.y + dy * k, { name: TW[tw].n, hp: Math.round(base), atk: Math.round(atk * (tw === 'kakushaku' ? 1.05 : 0.95)), r: tw === 'kakushaku' ? 1.047 : 0.982, floor: o.floor }); if (e) { e.tw = tw; e.bs.cd = 60 + list.length * 40; list.push(e); } }
      DRB.on = { kind: 'twins', list, o, t: 0, allowRage: o.rage !== false, comboCd: 900 }; return DRB.on; }); };
  /* 決戰的復活：兩人鱗痕發光站起來（回 60%、直接暴走） */
  DRB.revive = function (list, o) { const D = { kind: 'twins', list, o, t: 0, allowRage: true, comboCd: 300 }; for (const e of list) { e.bs.down = 0; e.bs.mv = null; e.hp = Math.round(e.hpMax * 0.6); e.floor = Math.round(e.hpMax * 0.001); e.bs.cd = 60;
      if (G.enemyUnit('hkb_' + e.tw + '_r')) { e.type = 'hkb_' + e.tw + '_r'; e.bs.rage = 1; e.sp = 1.15; } } DRB.on = D; return D; };
  /* ======================= 腐化巨龍・人形 ======================= */
  function armorBreak(e) { const R = e.bs; R.armor = 0; R.mv = null; play(e, 'armor_break', [{ ms: 200, fn: () => { ufx(e, 'armor_shards', e.x, e.y - 152 * (e._sc || 0.4), { k: 1 }); shake(6); DV(e, 'brk', { x: e.x, y: e.y, r: 1.2 }) || efx(e, 'stone_crack', e.x, e.y, { g: 1 }, 50); } }], { then: () => { R.vulT = G.t + 180; R.cd = 150; } }); G.UI.toast('岩甲碎了'); }
  const IW = {
    claw(e, then) { const seq = ['atk1', 'atk2', 'atk3']; let i = 0; const one = () => { const a = seq[i], k = K(e.y); e.face = sgn(H.x - e.x); const big = a === 'atk3';
        if (big) tCirc(e, e.x + e.face * k * 1.0, e.y, k * 1.6, Math.round(hitMs(e, a) / TK)); else tLane(e, e.x, e.y, e.x + e.face * k * 2, e.y, k * 0.8, Math.round(hitMs(e, a) / TK));
        play(e, a, [{ ms: hitMs(e, a), fn: () => { if (big) { if (inCirc(e.x + e.face * k, e.y, 1.6)) hitHero(e, 1.3, 2.4, 0.9); shake(8); DV(e, 'slam', { x: e.x + e.face * k, y: e.y, r: 1.6 }) || efx(e, 'stomp', e.x + e.face * k, e.y, { g: 1 }, 60); }
          else { DV(e, 'sw', { x: e.x + e.face * k * 1.1, y: e.y - k * 0.6, w: k * 2.2, f: e.face }); if (inFront(e, 2.1, 1.0) && hitHero(e, 0.8, a === 'atk2' ? 0.6 : 1.2, a === 'atk2' ? 0.7 : 0)) DV(e, 'hit', { x: H.x, y: H.y, w: k * 1.5 }) || efx(e, 'bone_crush', H.x, H.y - k * 0.4, {}, 40); } } }], { then: () => { i++; if (i < 3 && (i < 2 || Math.random() < 0.8)) one(); else then(); } }); }; one(); },
    spear(e, then) { const k = K(e.y); e.face = sgn(H.x - e.x); const n = 6, sx = e.x + e.face * k * 0.9, step = k * 0.85, x1 = sx + e.face * step * (n - 1); tLane(e, sx, e.y, x1, e.y, k * 0.7, 36);
      play(e, 'skill1', [{ ms: 600, fn: () => { for (let j = 0; j < n; j++) { const x = sx + e.face * step * j; if (!SC.walkable(x, e.y)) break; setTimeout(() => { if (!DRB.on) return; ufx(e, 'rock_pillar', x, e.y, { g: 1, k: 0.91 }); DV(e, 'spk', { x, y: e.y, w: k * 1.35 }) || efx(e, 'stone_crack', x, e.y, { g: 1 }, 40); if (Math.abs(H.x - x) < step * 0.6 && Math.abs(H.y - e.y) < k * 0.4) hitHero(e, 0.9, 0.6, 1.0); shake(3); }, j * 90); } } }], { then }); },
    roar(e, then) { const k = K(e.y); e.face = sgn(H.x - e.x); DRB.eyeGlow = G.t + 50; tCirc(e, e.x, e.y, k * 6, 26);
      play(e, 'skill2', [{ ms: 440, fn: () => { const it = DV(e, 'roar', { f: e.face }) ? null : ufx(e, 'roar', e.x + e.face * k * 0.5, e.y - k * 1.0, { k: 0.66 }); if (it) { const x0 = it.x, y0 = it.y; it.at = () => [x0 + e.face * it.t * TK * 0.12 * (e._sc || 0.4) * 2, y0 - it.t * TK * 0.04 * (e._sc || 0.4)]; } shake(7);
        hitHero(e, 0.45, 1.6, 0.3); } }], { then }); },
    armor(e, then) { play(e, 'skill3', [{ ms: 400, fn: () => { e.bs.armor = e.hpMax * 0.08; DV(e, 'skin') || efx(e, 'stone_skin', e.x, e.y, {}, 60); } }], { then }); } };
  function iwStep(e, D) { const R = e.bs; R.t++; e.stun = 1e9; e.kb = 0; e.alpha = 1;
    if (R.mv && R.mv.t * TK < R.mv.dur * 0.3 && R.mv.n !== 'guard' && R.mv.n !== 'armor_break' && wantPush(e)) { R.mv = null; push(e, () => { R.cd = 40; }); return; }
    if (runMv(e)) return; if (wantPush(e)) { push(e, () => { R.cd = 40; }); return; } const k = K(e.y), dx = H.x - e.x, d = Math.hypot(dx, (H.y - e.y) * 1.5); e.face = sgn(dx);
    if (--R.cd > 0) { if (d > k * 1.6) { const sp = 1.7 * S(e.y), nx = e.x + dx / d * sp, ny = e.y + (H.y - e.y) / d * sp; if (SC.walkable(nx, ny)) { e.x = nx; e.y = ny; } if (!e._an || e._an.n !== 'walk') e._an = { n: 'walk', t0: G.t, u: G.t + 1e6 }; } else if (!e._an || e._an.n !== 'idle') e._an = { n: 'idle', t0: G.t, u: G.t + 1e6 }; return; }
    const W = d < k * 2.2 ? ['claw', 'claw', 'roar', 'spear'] : ['spear', 'roar', 'spear']; if (!R.armor && !(R.vulT > G.t) && e.hp < e.hpMax * 0.8 && Math.random() < 0.25) W.push('armor', 'armor');
    IW[pick(W)](e, () => { R.cd = Math.round(rnd(45, 80)); }); }
  DRB.iwamori = function (o) { if (DRB.on) return; const L = lv(), B = G.BAL, hp = (B ? B.bossHP(L, 'gd') : 1e6) * 0.5 * (o.hpK || 1), atk = B ? B.bossAtk(L, 'gd') : 600, k = K(H.y);
    return LDW(['hkb_iwamori'], 'iwamori').then(() => { const e = mk('hkb_iwamori', o.x || Math.min(SC.def.w - 150, H.x + 3 * k), o.y || H.y, { name: '腐化巨龍', hp: Math.round(hp), atk: Math.round(atk), r: 1.47 * (o.big || 1), floor: o.floor === undefined ? 0.001 : o.floor });
      if (e) e.bs.cd = 70; DRB.on = { kind: 'iwamori', list: e ? [e] : [], o, t: 0 }; return DRB.on; }); };

  /* ======================= 腐化巨龍・龍形態（第三批・心室） =======================
   * 龍頭從場地左／右邊緣探出（交接畫布錨點在邊緣，地圖上龍頭寬約 1075 px）、岩爪落地；看得到的龍頭／岩爪由本檔畫，
   * 實際挨打的是龍頭下方地面的「弱點」（透明的 hk_proxy，砸地時移到爪上）。退回 → 從另一側探出。
   * 招式：咆哮（全場小傷＋往外震退）、腐化吐息（蓄力 1.1 秒預先標出上半場或下半場一整條，紫魂火粒子；跑到另一半才安全）、岩爪重砸（落在主角位置）、落石（六顆）。
   * 淵音介入：血量 66%、33% 各一次（對話）→ 龍頭轉金停住 3 秒（受傷 ×2）。 */
  const DGS = 2.0, CLS = 0.67 / 0.35;   /* 圖集像素 → 地圖像素（ps 0.35） */
  (function regP() { if (!G.ENEMY_IDX) return G.WAIT(regP, 200); G.ENEMY_IDX.hk_proxy = { pages: ['ob_hkc.webp'], vm: 20, v2: 1, ps: 0.5, act: { idle: { loop: true, f: [[1800, 880, 20, 20, 10, 20, 1000, 0]] } } };
    for (const a of ['walk', 'attack', 'hit', 'death']) G.ENEMY_IDX.hk_proxy.act[a] = G.ENEMY_IDX.hk_proxy.act.idle; })();
  const DU = () => G.enemyUnit('hkb_dragon');
  function dPlay(D, part, an) { D[part] = { an, t0: G.t, vis: 1 }; }
  function dMs(D, part) { return (G.t - D[part].t0) * TK; }
  const edgeX = D => D.side < 0 ? 0 : SC.def.w;
  const mouth = D => [edgeX(D) - D.side * 925 * 0.7, 445 + 142 * 0.7];   /* 交接 mouth＋(-65,-36)，×0.7 */
  function dragonDraw() { const D = DRB.on; if (!D || D.kind !== 'dragon') return; const u = DU(); if (!u) return; const fl = D.side > 0;
    if (D.head && D.head.vis) { const r = u.act[D.head.an]; if (r) { const fr = A.frameAt(r, dMs(D, 'head')); A.draw(u, fr, edgeX(D), 445, DGS, fl, 1); } }
    if (D.claw && D.claw.vis) { const r = u.act[D.claw.an]; if (r) { const fr = A.frameAt(r, dMs(D, 'claw')); A.draw(u, fr, D.claw.x, D.claw.y, CLS, fl, 1); } } }
  function dragonFx(D, name, x, y, sc, life, loop, body) { const u = DU(); if (!u || !u.fx[name] || !Y()) return null; const it = { e: D.p, u, r: u.fx[name], x, y, t: 0, sc, flip: D.side > 0, at: null, body: 0, life: life || Math.ceil(A.dur(u.fx[name]) / TK), loop: loop ? 1 : 0, a: 1 }; Y().FXL.push(it); return it; }
  const DM = {
    roar(D, then) { dPlay(D, 'head', 'roar'); const k = K(600); DRB.eyeGlow = G.t + 40; D.seq = [{ t: Math.round(360 / TK), fn: () => { shake(9); const [mx, my] = mouth(D); if (DV(D.p, 'roar', { x: mx, y: my, f: -D.side })) DV(D.p, 'quake', { x: H.x, y: H.y, r: 0.9 }); else { efx(D.p, 'bear_roar', mx, my, {}, 50); efx(D.p, 'stomp_wave', H.x, H.y, { g: 1 }, 40); } if (hitHero(D.p, 0.35, 1.8)) {} } }, { t: Math.round(900 / TK), fn: then }]; },
    /* 腐化吐息（粒子）：蓄力 1.1 秒時預先標出範圍——隨機上半場或下半場一整條（寬 3.6 身高，兩半在中間重疊，沒有永遠安全的位置）；吐出後紫魂火從嘴一路推到場地另一頭，地面留燒痕 */
    breath(D, then) { dPlay(D, 'head', 'breath_charge'); const [mx, my] = mouth(D), up = Math.random() < 0.5, yb = up ? 580 : 770, k = K(yb), W = 3.6, x1 = D.side < 0 ? SC.def.w : 0, T0 = Math.round(1100 / TK);
      tLane(D.p, mx, yb, x1, yb, k * W, T0); DRB.eyeGlow = G.t + T0;
      D.seq = [{ t: T0, fn: () => { dPlay(D, 'head', 'breath'); shake(6); if (!DV(D.p, 'breath', { x: mx, y: yb, f: -D.side, len: Math.abs(x1 - mx), mx, my })) try { Y().ELFX.go(H, 'dr_band_curse', mx, yb, { g: 1, f: -D.side, L: Math.abs(x1 - mx) / k, W0: W, W1: W, my, adv: 16 }, 96); } catch (x) {} } }];
      for (let i = 0; i < 5; i++) D.seq.push({ t: T0 + 10 + i * 18, fn: () => { shake(3); if (Math.abs(H.y - yb) < K(yb) * W * 0.5 && (H.x - mx) * -D.side > -K(yb) * 0.5) hitHero(D.p, 0.55, 1.0); } });
      D.seq.push({ t: T0 + 104, fn: () => { dPlay(D, 'head', 'idle'); then(); } }); },
    claw(D, then, quick) { const tip = 884 * 0.67, cx = D.side < 0 ? Math.max(-250, Math.min(420, H.x - tip)) : Math.min(SC.def.w + 250, Math.max(SC.def.w - 420, H.x + tip)), cy = Math.max(640, Math.min(840, H.y)), tx = cx - D.side * tip, k = K(cy);
      D.claw = { an: 'raise', t0: G.t, vis: 1, x: cx, y: cy }; const rw = quick ? 420 : 760; if (quick) D.claw.t0 = G.t - Math.round(340 / TK);
      tCirc(D.p, tx, cy, k * 1.5, Math.round((rw + 263) / TK));
      D.seq = [{ t: Math.round(rw / TK), fn: () => { D.claw = { an: 'slam', t0: G.t, vis: 1, x: cx, y: cy }; } },
        { t: Math.round((rw + 263) / TK), fn: () => { shake(10); if (!DV(D.p, 'slam', { x: tx, y: cy, r: 1.5 })) { efx(D.p, 'stomp', tx, cy, { g: 1 }, 60); efx(D.p, 'stone_crack', tx, cy, { g: 1 }, 60); } if (inCirc(tx, cy, 1.5)) hitHero(D.p, 1.3, 2.6, 0.9); D.p.x = tx; D.p.y = cy; D.p._ivT = 0; } },
        { t: Math.round((rw + 263) / TK) + 80, fn: () => { D.claw = { an: 'withdraw', t0: G.t, vis: 1, x: cx, y: cy }; } },
        { t: Math.round((rw + 263) / TK) + 80 + Math.round(620 / TK), fn: () => { D.claw = null; const w = weak(D); D.p.x = w[0]; D.p.y = w[1]; then(); } }]; },
    rocks(D, then) { dPlay(D, 'head', 'roar'); const k = K(H.y), pts = []; for (let i = 0; i < 6; i++) { const x = H.x + rnd(-2.6, 2.6) * k, y = Math.max(480, Math.min(860, H.y + rnd(-0.8, 0.8) * k)); if (SC.walkable(x, y)) pts.push([x, y]); } pts.push([H.x, H.y]);
      D.seq = []; pts.forEach((p, i) => { const t0 = 20 + i * 10; D.seq.push({ t: t0, fn: () => { tCirc(D.p, p[0], p[1], K(p[1]) * 0.7, 20); } }, { t: t0 + 2, fn: () => dragonFx(D, 'fx_rock_fall', p[0], p[1], 1.9 * S(p[1]) / S(600)) }, { t: t0 + 22, fn: () => { shake(3); DV(D.p, 'rock', { x: p[0], y: p[1], r: 0.7 }); if (inCirc(p[0], p[1], 0.7)) hitHero(D.p, 0.8, 1.2, 0.4); } }); });
      D.seq.push({ t: 20 + pts.length * 10 + 40, fn: () => { dPlay(D, 'head', 'idle'); then(); } }); },
    swap(D, then) { dPlay(D, 'head', 'retreat'); D.p._ivT = G.t + 200; D.seq = [{ t: Math.round(950 / TK), fn: () => { D.side = -D.side; D.head.vis = 0; const w = weak(D); D.p.x = w[0]; D.p.y = w[1]; } },
      { t: Math.round(950 / TK) + 30, fn: () => { dPlay(D, 'head', 'emerge'); shake(6); } }, { t: Math.round(950 / TK) + 30 + Math.round(1080 / TK), fn: () => { dPlay(D, 'head', 'idle'); D.p._ivT = 0; then(); } }]; } };
  const weak = D => [D.side < 0 ? 600 : SC.def.w - 600, 640];
  function dragonStep(D) { D.t++; const e = D.p; e.stun = 1e9; e.kb = 0; e.alpha = 1; e.face = -D.side;
    if (D.seq) { D.st = (D.st || 0) + 1; for (const v of D.seq) if (!v.done && D.st >= v.t) { v.done = 1; try { v.fn(); } catch (x) { console.warn('dragon', x); } } if (D.seq && D.seq.every(v => v.done)) { D.seq = null; } return; }
    if (D.calmT > 0) { D.calmT--; if (D.calmT === 0) { e.bs.vulT = 0; dPlay(D, 'head', 'idle'); D.cd = 30; } return; }
    const p = e.hp / e.hpMax; for (const [th, k] of [[0.66, 0], [0.33, 1]]) if (p < th && !D.call[k]) { D.call[k] = 1; if (D.o.onCall) D.o.onCall(k, () => { dPlay(D, 'head', 'calm'); D.head.t0 = G.t; D.calmT = 180; e.bs.vulT = G.t + 180; e.bs.vulK = 2; }); D.cd = 999; return; }
    if (--D.cd > 0) return; D.st = 0; const L = e.bs.hits || [];
    if (wantPush(e) || (L.length >= 7 && Math.hypot(H.x - e.x, H.y - e.y) < K(e.y) * 1.8)) { e.bs.hits = []; DM.claw(D, () => { D.cd = 40; }, 1); return; }
    D.n = (D.n || 0) + 1; const mv = D.n % 5 === 0 ? 'swap' : pick(['breath', 'claw', 'claw', 'rocks', 'roar']); DM[mv](D, () => { D.cd = Math.round(rnd(40, 70)); }); }
  DRB.dragon = function (o) { if (DRB.on) return; const L = lv(), B = G.BAL, hp = (B ? B.bossHP(L, 'gd') : 1e6) * 0.5 * (o.hpK || 1), atk = B ? B.bossAtk(L, 'gd') : 600;
    return LDW(['hkb_dragon', 'hk_proxy'], 'dragon').then(() => { const D = { kind: 'dragon', side: -1, o, t: 0, list: [], call: [0, 0], cd: 90, head: null, claw: null };
      const w = weak(D), e = mk('hk_proxy', w[0], w[1], { name: '腐化巨龍', hp: Math.round(hp), atk: Math.round(atk), r: 2.4, floor: 0.001 }); if (!e) return null; e.noShadow = 1; D.p = e; D.list = [e];
      dPlay(D, 'head', 'emerge'); D.seq = [{ t: Math.round(1080 / TK), fn: () => dPlay(D, 'head', 'idle') }]; DRB.on = D; return D; }); };
  DRB._DM = DM;   /* 測試用 */
  DRB.dragonCalm = function (D) { D = D || DRB.on; if (!D || D.kind !== 'dragon') return; D.seq = null; D.claw = null; dPlay(D, 'head', 'calm'); };   /* 結尾：閉上眼睛 */

  /* ======================= 共通：每格、結束、血條 ======================= */
  DRB.end = function (r) { const D = DRB.on; if (!D) return; if (r === 'floor' && G.BESTIARY && G.BESTIARY.won) for (const e of D.list) if (e.floor < e.hpMax * 0.02 && !e._bw) { e._bw = 1; G.BESTIARY.won(e.type); }   /* 圖鑑：撤退戰不算討伐 */ DRB.on = D.kind === 'dragon' ? Object.assign(D, { ended: 1 }) : null; PZ.length = 0; for (const e of D.list) { if (!e.bs) continue; e.bs.mv = null; if (D.kind !== 'dragon') e._an = { n: 'idle', t0: G.t, u: G.t + 1e6 }; } if (D.kind === 'dragon') { D.seq = null; if (D.br) D.br.t = D.br.life; } if (D.o.onEnd) D.o.onEnd(r, D); };
  DRB.purge = function () { DRB.on = null; PZ.length = 0; G.E = G.E.filter(e => !e.hkb); };   /* 輸了重來：舊的頭目收掉 */
  DRB.clear = function () { DRB.on = null; PZ.length = 0; };   /* 龍形結束後演出播完再收 */
  function step() { const D = DRB.on; if (!D) return; if (G.mode !== 'play' || (G.DLG && G.DLG.active()) || SC.trans) return; if (SC.id !== D.o.map) { DRB.on = null; PZ.length = 0; return; } D.t++; pzStep();
    if (D.t % 30 === 1 && D.list[0]) DV(D.list[0]); if (D.ended) return; if (D.lost) { DRB.end('lose'); return; } if (D.pause) { for (const e of D.list) { e.stun = 1e9; e.kb = 0; e.alpha = 1; } return; }
    if (D.kind === 'twins') { if (D.combo) comboStep(D); else { for (const e of D.list) twinStep(e, D); if (--D.comboCd <= 0 && D.list.length === 2 && D.list.every(e => e.hp < e.hpMax * 0.5 && !e.bs.mv && !e.bs.down)) comboStart(D); }
      if (D.o.final) { for (const e of D.list) if (!e.bs.down && e.hp <= e.floor + 1) { e.bs.down = 1; e.bs.mv = null; const m = D.list.find(o => o !== e && !o.bs.down); if (m) { m.bs.cd = 20; if (!m.bs.rage && G.enemyUnit('hkb_' + m.tw + '_r')) rageUp(m); m.sp = 1.3; G.UI.banner(m.name + '・暴走', '吸收了' + e.name + '的力量'); } }
        if (D.list.every(e => e.bs.down)) DRB.end('floor'); }
      else if (D.list.some(e => e.hp <= e.floor)) DRB.end('floor'); }
    else if (D.kind === 'iwamori') { const e = D.list[0]; if (!e) return DRB.end('none'); iwStep(e, D); if (e.hp <= e.floor) DRB.end('floor'); }
    else if (D.kind === 'dragon') { dragonStep(D); if (D.p.hp <= D.p.floor) DRB.end('floor'); } }
  (function hkS() { if (!G.STORY || !G.STORY.step) return G.WAIT(hkS, 60); const s0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { s0(); try { step(); } catch (x) { console.warn('drb', x); } }; })();
  function bar(x, y, w, e) { const p = Math.max(0, e.hp / e.hpMax), f = e.floor / e.hpMax;   /* 跟頭目同一種血條 */
    G.SUMI.card(x, y, w, { bare: 1, n: e.name + (e.bs.rage ? '・暴走' : '') + (e.bs.armor > 0 ? '・岩甲' : ''), r: Math.round(p * 100) + '%', v: p, marks: f > 0.01 ? [[f]] : [] }); }
  (function hkU() { if (!G.UI || !G.UI.draw) return G.WAIT(hkU, 60); const u0 = G.UI.draw; G.UI.draw = function () { u0.apply(this, arguments); const D = DRB.on; if (!D || D.ended || G.mode !== 'play') return;
      try { const n = D.list.length, bb = G.UI.bossBar(), t = bb.y, gap = 14, w = (bb.w - 20 - gap * (n - 1)) / Math.max(1, n), x0 = bb.x + 10; if (n) G.SUMI.both(bb.x - 12, t - 4, bb.w + 24, G.SUMI.cardH() + 8, 24);
        D.list.forEach((e, i) => bar(x0 + i * (w + gap), t, w, e)); G.SUMI.hold(t + G.SUMI.cardH() + 8); } catch (x) {} }; })();
  (function hkDD() { if (!G.drawLoot) return G.WAIT(hkDD, 60); const d0 = G.drawLoot; G.drawLoot = function () { try { dragonDraw(); } catch (x) {} return d0.apply(this, arguments); }; })();
  /* ======================= 協戰 ======================= */
  DRB.ally = function (u, name, hk, o) { const M = G.MALLY; if (!M) return null; o = o || {}; const L = lv(), seq = o.seq || ['atk1', 'atk2', 'atk3', 'skill1'], fxn = o.fx || 'cross_cut';
    const s = M.spawn({ map: SC.id, x: o.x || H.x - 60, y: o.y || H.y + 20, u, lv: L, hpK: 6, atkK: o.atkK || 2.2, leash: HH() * 12, name, hk, cl: { idle: 'idle', walk: 'run', attack: seq[0], hurt: 'hurt' },
      hfx: (s, e, k) => { efx(e, fxn, e.x, e.y - k * 0.45, {}, 40); s.cl.attack = seq[(seq.indexOf(s.cl.attack) + 1) % seq.length]; } }); return s; };
  /* 頭目戰中不會真的倒下：剩 1 血＝這場輸了（可以再來） */
  (function hkH() { if (!G.hurtHero) return G.WAIT(hkH, 60); const h0 = G.hurtHero; G.hurtHero = function () { const r = h0.apply(this, arguments); const D = DRB.on; if (D && H.hp <= 0) { H.hp = 1; H.inv = 120; D.lost = 1; } return r; }; })();
  (function hkE() { if (!G.STORY || !G.STORY.onEnter) return G.WAIT(hkE, 60); const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function () { DRB.on = null; PZ.length = 0; return en0.apply(this, arguments); }; })();
}));

/* ■ 346_dragon_gear
 * 說明    : 一、專屬裝備（比照名物：固定名稱、固定詞條＋2 條 Lv3 靈紋；不進一般名物隨機池）
 *               ・磐守の龍鎧（身）：光劍陣（常駐）＋裝備技「巨龍吐息」。擊敗腐化巨龍取得（同時解鎖外觀「磐守龍鎧」）。
 *               ・赫灼の火繩／沙霧の濡れ注連（護符）：通道決戰後取得。宵鳴（護符）：百鬼夜行之後，找滑瓢拿。
 *           二、光劍陣：背後繞圈的 3 把光劍（磐鱗片強化到 4、5 把），每 2 秒一把：蓄勢 → 弧線飛出拖光 → 刺穿 60% → 折返；每 4 輪齊射（從天上插下，光柱＋地裂，每把 100%）。
 *               圖＝fx_drgear 圖集（sw_idle／sw_fly／sw_hit）。安全區不出現。
 *           三、巨龍吐息（30 秒）：身後浮現金色粒子龍影（聚合 0.72 秒）→ 金光粒子流 3 秒共 8 段，每段 112.5%（總計 900%）→ 消散。
 *               範圍＝嘴前方 10 身高、寬 2.5→5 身高（越遠越寬）；龍影跟著主角走，方向固定在出手時。龍影＝dr_emerge／dr_breath／dr_disperse；吐息＝ELFX 寬帶粒子（dr_band_holy）。
 *           四、素材（存 rpg.drm）：磐鱗片（龍身地圖的腐化妖怪 25%）、腐化結晶（腐化人形 15%，篇章完成後各地也會掉）、百鬼燈芯（世界事件百鬼夜行通關 +3、結界守備 +2）。
 *               用途：淵音＝強化光劍陣／再鍛龍鎧；滑瓢＝百鬼燈芯換飾品。
 *           五、協戰「滑瓢＆白霙」（r3.797.0 改）：頭目戰一定來、附近 4 隻以上敵人 35%，冷卻 90 秒；每 6 秒輪流放招（百鬼借路／雪華），頭目大招打斷一次（斷影）。原：20%、冷卻 4 分鐘 秒（冷卻 4 分鐘）。
 *           六、每日委託「結界守備」：海邊找白霙，一天一次，兩波防守。
 * 存檔    : flags.dr_g1（分身飾品已給）、dr_g2（龍鎧已給）、sk_dragon（外觀）、dr_sw（光劍強化 0～2）、hk_yoi（宵鳴已拿）、hk_daily（日期）；rpg.drm={scale,cry,wick}
 * 依賴    : 100_meibutsu（UQ、make、ON）、257_eqskill（ESK.L）、176_skin2（SKIN2.IDS）、281_mapally（MALLY）、345_dragon_boss（DRB.ally）、343_hyakki、344_dragon_story、157_hubwar（startFight2）
 */
G.MOD(3120, '346_dragon_gear', (function () {
  'use strict';
  const R = G.RPG, H = G.H, SC = G.SC, A = G.ANIM, MB = G.MEIBUTSU, TK = 1000 / 60; if (!R || !MB) return;
  const F = G.FN.flags, K = G.FN.hhAt, alive = e => e && !e.ally && e.st !== 'dead' && e.hp > 0 && !(e.delay > 0) && !e.hkC;
  const say = G.FN.say, act = G.FN.act, cheat = () => !!(G.CHEAT && G.CHEAT.on && G.CHEAT.on.unlock);
  const efx = (n, x, y, o, life) => { try { G.YSK.ELFX.go(H, n, x, y, o || {}, life || 50); } catch (x) {} };
  const GEAR = G.DATA['346_dragon_gear'].GEAR;
  for (const k in GEAR) MB.UQ[k] = GEAR[k];
  const TAG = { dr_kakushaku: '【八岐】', dr_sagiri: '【八岐】', dr_yoinari: '【百鬼】', dr_armor: '' };
  (function hn() { if (!R.name) return G.WAIT(hn, 100); const nm0 = R.name.bind(R); R.name = function (it) { if (it && it.uq && GEAR[it.uq]) return TAG[it.uq] + GEAR[it.uq][0]; return nm0(it); }; })();
  const ON = id => (MB.ON() || {})[id], kOf = it => (1 + Math.min(100, it.lv || 1) / 200) * (1 + ((it.rk || 1) - 1) * 0.5);   /* r3.832.0：同 100（名物強度） */
  const DG = G.DRGEAR = { GEAR };

  /* ---------- 圖示：龍鎧＝交接圖示；兩件分身飾品＝落下的鱗；宵鳴用部位圖示 ---------- */
  const IC = { dr_armor: 'ic_dr_armor', dr_kakushaku: 'ic_dr_kakushaku', dr_sagiri: 'ic_dr_sagiri' }, IM = {};
  const img = k => { let im = IM[k]; if (!im) { im = IM[k] = new Image(); im.src = 'a/p/' + k + '.webp?v=' + G.VER; } return im.complete && im.naturalWidth ? im : null; };
  (function hi() { if (!R.icon || !G.drawIcon) return G.WAIT(hi, 100); const ic0 = R.icon, d0 = G.drawIcon;
    R.icon = it => { const n = ic0(it); return it && IC[it.uq] ? 'drrelic:' + IC[it.uq] + '|' + (n || '') : n; };
    G.drawIcon = function (k, x, y, s, a) { if (typeof k !== 'string' || !k.startsWith('drrelic:')) return d0.apply(this, arguments); const [id, fb] = k.slice(8).split('|'), im = img(id);
      if (!im) return fb ? d0.call(this, fb, x, y, s, a) : false; const c = G.ctx, a0 = c.globalAlpha; if (a !== undefined) c.globalAlpha = a0 * a; c.drawImage(im, x, y, s, s); c.globalAlpha = a0; return true; }; })();

  /* ---------- 外觀「磐守龍鎧」（戴盔版；對話半身像跟著換） ---------- */
  (function reg(n) { const S = G.SKIN2; if (!S || !S.IDS) { if ((n || 0) < 300) setTimeout(() => reg((n || 0) + 1), 60); return; }
    S.IDS.dragon = { n: '磐守龍鎧', key: 'sk_dragon', fac: '太刀', bust: 'bust_soma_dragon', desc: '岩灰的龍鱗鎧、龍角岩冠。', how: '擊敗腐化巨龍', lock: () => !!F().sk_dragon || cheat() }; })();

  /* ---------- 素材 ---------- */
  const MN = { scale: '磐鱗片', cry: '腐化結晶', wick: '百鬼燈芯' };
  const drm = () => { const d = R.d(); return d.drm || (d.drm = { scale: 0, cry: 0, wick: 0 }); };
  function gain(k, n, x, y) { const m = drm(); m[k] = (m[k] || 0) + n; G.SAVE.markDirty(); if (x !== undefined && G.NUMS) G.NUMS.push({ x, y, v: MN[k] + ' +' + n, t: 0 }); else G.UI.toast('獲得 ' + MN[k] + ' ×' + n); }
  DG.gain = gain; DG.wick = n => gain('wick', n);
  const mats = () => { const m = drm(); return '磐鱗片 ' + m.scale + '　腐化結晶 ' + m.cry + '　百鬼燈芯 ' + m.wick; };
  { const k0 = R.onKill.bind(R); R.onKill = function (e) { k0(e); try { if (!e || e.ally || e.hkb || e.hkC) return; const hk = /^HK_/.test(SC.id || ''), fu = /^fuka_/.test(e.type || '');
      if (hk && Math.random() < 0.25) gain('scale', 1, e.x, e.y - K(e.y) * 1.2); if (fu && (hk || F().dr_done) && Math.random() < 0.15) gain('cry', 1, e.x, e.y - K(e.y) * 1.45); } catch (x) {} }; }

  /* ---------- 給裝備 ---------- */
  function give(id, why) { const it = MB.make(id, R.d().lv || 1); if (!it) return null; if (!R.addItem(it)) G.LOOT.push({ x: H.x + 30, y: H.y + 6, t: 0, kind: 'item', it }); G.UI.banner(why || '取得裝備', R.name(it)); return it; }
  DG.give = give;
  (function hkR() { const D = G.DRAGON; if (!D) return G.WAIT(hkR, 200); D.reward = k => { const f = F();
      if (k === 'twins' && !f.dr_g1) { f.dr_g1 = 1; give('dr_kakushaku'); give('dr_sagiri'); G.UI.banner('兩片濕透的鱗', '赫灼の火繩、沙霧の濡れ注連'); }
      if (k === 'dragon' && !f.dr_g2) { f.dr_g2 = 1; f.sk_dragon = 1; give('dr_armor'); G.UI.banner('磐守の龍鎧', '獲得外觀「磐守龍鎧」'); }
      G.SAVE.markDirty(); }; })();

  /* ======================= 光劍陣 ======================= */
  /* 待機：背後繞圈慢轉、刀尖偶爾閃光。出手：往後拉蓄勢＋刀尖閃 → 弧線高速飛出、拖金色光粒子 → 刺穿目標再折返。命中：金光碎裂＋頓幀。
   * 每 4 輪「齊射」：全部升空，依序從天上插進敵群，落點光柱＋地裂，每把 100%。 */
  const SW = { list: [], cd: 90, ld: 0, n: 0, vol: null };
  const U = () => { const u = A.get('fx_drgear'); if (u && u.ready) return u; if (!SW.ld) { SW.ld = 1; A.load('fx_drgear').catch(() => { SW.ld = 0; }); } return null; };
  const nSw = () => 3 + Math.min(2, F().dr_sw || 0);
  const quiet = () => G.mode !== 'play' || !SC.def || SC.def.safe || SC.def.town;
  const go = (n, x, y, o, life) => { try { G.YSK.ELFX.go(H, n, x, y, Object.assign({ g: 1 }, o || {}), life || 40); } catch (x) {} };
  function home(i, n) { const k = K(H.y), a = i / n * Math.PI * 2 + G.t * 0.025, cx = H.x - H.face * k * 0.35, cy = H.y - k * 1.3; return [cx + Math.cos(a) * k * 0.55, cy + Math.sin(a) * k * 0.2, Math.sin(a)]; }
  function target(x, y, not) { let b = null, bd = 1e9; for (const e of G.E) { if (!alive(e) || (not && not.includes(e))) continue; const d = Math.hypot(e.x - x, (e.y - y) * 1.4); if (d < K(H.y) * 5 && d < bd) { bd = d; b = e; } } return b; }
  const bez = (a, c, b, t) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * c + t * t * b;
  function hitFx(x, y, big) { go('holy_burst', x, y, {}, 30); G.hitstop = Math.max(G.hitstop || 0, big ? 4 : 2); SC.shake = Math.max(SC.shake || 0, big ? 4 : 2); }
  function swStep() { const it = ON('dr_armor'); if (!it || quiet()) { SW.list.length = 0; SW.vol = null; return; } if (!U()) return; const n = nSw(), k = K(H.y), m = kOf(it);
    while (SW.list.length < n) SW.list.push({ st: 'idle', t: 0 }); SW.list.length = n;
    SW.list.forEach((s, i) => { s.t++; const p = home(i, n);
      if (s.st === 'idle') { s.x = p[0]; s.y = p[1]; s.ang = 0; s.z = p[2]; if (Math.random() < 0.006) go('holy_glint', s.x, s.y + k * 0.42, { g: 0 }, 20); }
      else if (s.st === 'wind') { const f = s.t / 9; s.x = s.x0 - s.dx * 0.35 * k * f; s.y = s.y0 - 0.25 * k * f; if (s.t === 4) go('holy_glint', s.x, s.y + k * 0.42, {}, 20); if (s.t >= 9) { s.st = 'fly'; s.t = 0; s.x0 = s.x; s.y0 = s.y; } }
      else if (s.st === 'fly') { const e = s.e; if (alive(e)) { s.tx = e.x; s.ty = e.y - K(e.y) * 0.45; } const q = Math.min(1, s.t / 10), cx = (s.x0 + s.tx) / 2, cy = Math.min(s.y0, s.ty) - k * 1.1, ox = s.x, oy = s.y;
        s.x = bez(s.x0, cx, s.tx, q); s.y = bez(s.y0, cy, s.ty, q); s.ang = Math.atan2(s.y - oy, s.x - ox) - Math.PI / 2; go('holy_trail', s.x, s.y, {}, 12);
        if (q >= 1) { if (alive(e)) G.damageOni(e, 0.6 * m, false, false, { rune: 1 }); hitFx(s.tx, s.ty + K(s.ty) * 0.45); s.st = 'pierce'; s.t = 0; s.vx = s.x - ox; s.vy = s.y - oy; } }
      else if (s.st === 'pierce') { s.x += s.vx * 0.6; s.y += s.vy * 0.6; s.vx *= 0.8; s.vy *= 0.8; if (s.t >= 8) { s.st = 'back'; s.t = 0; } }
      else if (s.st === 'back') { s.x += (p[0] - s.x) * 0.2; s.y += (p[1] - s.y) * 0.2; s.ang = s.ang * 0.8; if (s.t % 2) go('holy_trail', s.x, s.y, {}, 10); if (Math.hypot(p[0] - s.x, p[1] - s.y) < 5 || s.t > 30) { s.st = 'idle'; s.t = 0; } }
      else if (s.st === 'rise') { s.x += (s.vx0 - s.x) * 0.15; s.y += (s.vy0 - s.y) * 0.15; s.ang = Math.PI; if (s.t % 3 === 0) go('holy_trail', s.x, s.y, {}, 10); }
      else if (s.st === 'drop') { const q = Math.min(1, s.t / 6); const hy = s.ty - K(s.ty) * 0.75; s.x = s.dx0 + (s.tx - s.dx0) * q; s.y = s.dy0 + (hy - s.dy0) * q; s.ang = 0; go('holy_trail', s.x, s.y - k * 0.3, {}, 10);
        if (q >= 1) { const kk = K(s.ty); go('holy_strike', s.tx, s.ty, {}, 30); go('stone_crack', s.tx, s.ty, {}, 40); hitFx(s.tx, s.ty, 1); for (const e of G.E) if (alive(e) && Math.hypot(e.x - s.tx, (e.y - s.ty) * 1.5) < kk * 0.9) G.damageOni(e, 1.0 * m, true, false, { rune: 1 }); s.st = 'stuck'; s.t = 0; s.x = s.tx; s.y = s.ty - kk * 0.75; } }
      else if (s.st === 'stuck') { if (s.t >= 26) { s.st = 'back'; s.t = 0; } } });
    const V = SW.vol; if (V) { V.t++; for (let i = 0; i < SW.list.length; i++) { const s = SW.list[i]; if (s.st === 'rise' && V.t >= 14 + i * 6) { const e = V.tg[i % V.tg.length]; s.tx = alive(e) ? e.x + (Math.random() - 0.5) * K(e.y) * 0.4 : s.x; s.ty = alive(e) ? e.y : H.y; s.dx0 = s.tx; s.dy0 = s.ty - K(s.ty) * 3; s.x = s.dx0; s.y = s.dy0; s.st = 'drop'; s.t = 0; } } if (V.t > 14 + SW.list.length * 6 + 10) SW.vol = null; return; }
    if (--SW.cd > 0) return; SW.cd = 120; const e = target(H.x, H.y); if (!e) return; SW.n++;
    if (SW.n % 4 === 0 && SW.list.every(s => s.st === 'idle')) { const tg = []; for (let i = 0; i < SW.list.length; i++) { const t = target(H.x, H.y, tg); if (t) tg.push(t); } if (!tg.length) tg.push(e);
      SW.vol = { t: 0, tg }; SW.list.forEach((s, i) => { s.st = 'rise'; s.t = 0; s.vx0 = H.x + (i - (SW.list.length - 1) / 2) * k * 0.5; s.vy0 = H.y - k * 2.6; }); go('holy_glint', H.x, H.y - k * 2.6, {}, 30); return; }
    const s = SW.list.find(q => q.st === 'idle'); if (!s) return; s.st = 'wind'; s.t = 0; s.e = e; s.x0 = s.x; s.y0 = s.y; s.dx = Math.sign(e.x - H.x) || H.face; }
  function swDraw() { if (!SW.list.length) return; const u = U(); if (!u) return; const k = K(H.y), sc = k * 0.85 / 170, c = G.ctx, L = 170 * sc;
    for (const s of SW.list) { if (s.x === undefined) continue; c.save(); c.globalCompositeOperation = 'lighter';
      const r = s.st === 'idle' || s.st === 'stuck' ? u.act.sw_idle : s.st === 'wind' ? u.act.sw_idle : u.act.sw_fly, ms = s.st === 'idle' ? G.t * TK + SW.list.indexOf(s) * 260 : s.t * TK;
      c.translate(s.x, s.y + L * 0.5); c.rotate(s.ang || 0); A.draw(u, A.frameAt(r, ms), 0, L * 0.5, sc, false, s.st === 'idle' ? 0.8 + 0.15 * (s.z || 0) : 1); c.restore();
      if (s.st === 'stuck' && s.t < 18) { c.save(); c.globalCompositeOperation = 'lighter'; A.draw(u, A.frameAt(u.act.sw_hit, s.t * TK), s.tx, s.ty, sc * 1.3, false, 1); c.restore(); } } }

  /* ======================= 巨龍吐息（裝備技） ======================= */
  /* 金色粒子龍影（交接圖）在身後聚合 → 嘴前噴出金光粒子流：長 10 身高、寬 2.5→5 身高（越遠越寬）、3 秒 8 段共 900% → 消散 */
  const BR = { on: null };
  const EM = 43, BT = 180, DT = 36, BL = 10, BW0 = 2.5, BW1 = 5;
  function brStart() { const it = ON('dr_armor'); if (!it || !U()) return false; BR.on = { t: 0, f: H.face, k: kOf(it), n: 0 }; H.inv = Math.max(H.inv || 0, EM); G.UI.banner('巨龍吐息', ''); return true; }
  function brGeo(B) { const k = K(H.y), ds = k * 3.4 / 384, ax = H.x - B.f * k * 0.6, ay = H.y - k * 1.15; return { k, ds, ax, ay, mx: ax + B.f * 137 * ds, my: ay + 37 * ds }; }
  function brStep() { const B = BR.on; if (!B) return; if (G.mode !== 'play' || (G.DLG && G.DLG.active())) return; B.t++; const g = brGeo(B);
    if (B.t === EM + 1) { SC.shake = Math.max(SC.shake || 0, 5); go('dr_band_holy', g.mx, H.y, { f: B.f, L: BL, W0: BW0, W1: BW1, my: g.my, adv: 14 }, BT); }
    if (B.t > EM && B.t <= EM + BT && (B.t - EM) % 22 === 1 && B.n < 8) { B.n++; const L = g.k * BL, last = B.n === 8; SC.shake = Math.max(SC.shake || 0, last ? 6 : 2); let fx = 0;
      for (const e of G.E) { if (!alive(e)) continue; const dx = (e.x - g.mx) * B.f; if (dx < -g.k * 0.5 || dx > L) continue; const q = Math.max(0, dx) / L; if (Math.abs(e.y - H.y) > g.k * 0.5 * (BW0 + (BW1 - BW0) * q)) continue;
        G.damageOni(e, 1.125 * B.k, last, false, { rune: 1 }); if (fx++ < 4) go('holy_burst', e.x, e.y, {}, 25); } }
    if (B.t >= EM + BT + DT) BR.on = null; }
  function brDraw() { const B = BR.on; if (!B) return; const u = U(); if (!u) return; const g = brGeo(B), c = G.ctx, fl = B.f < 0; let r, ms;
    if (B.t <= EM) { r = u.act.dr_emerge; ms = B.t * TK; } else if (B.t <= EM + BT) { r = u.act.dr_breath; ms = (B.t - EM) * TK; } else { r = u.act.dr_disperse; ms = (B.t - EM - BT) * TK; }
    c.save(); c.globalCompositeOperation = 'lighter'; A.draw(u, A.frameAt(r, ms), g.ax, g.ay, g.ds, fl, 0.95); c.restore(); }
  DG.breath = brStart; DG._sw = SW;   /* 測試用 */
  (function regE() { const E = G.ESK; if (!E || !E.L) return G.WAIT(regE, 200); if (!E.L.some(q => q.id === 'dr_breath')) E.L.push({ id: 'dr_breath', n: '巨龍吐息', src: '磐守の龍鎧', cd: 30, ok: () => !!ON('dr_armor'), pw: () => { const it = ON('dr_armor'); return it ? kOf(it) : 1; }, run() { brStart(); } }); })();
  (function hkE() { if (!G.STORY || !G.STORY.onEnter) return G.WAIT(hkE, 80); const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function () { BR.on = null; SW.list.length = 0; SW.vol = null; DUO.off(); return en0.apply(this, arguments); }; })();

  /* ======================= 飾品特效 ======================= */
  let kaCd = 0, saCd = 0, saT = 0, yoT = 0;
  (function hkD() { if (!G.damageOni) return G.WAIT(hkD, 80); const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) {
      if (e && e.st !== 'dead' && !e.ally && !(opt && (opt.party || opt.rune))) { const Z = G.DZ;
        const yo = ON('dr_yoinari'); if (yo) { if (yoT > G.t) { yoT = 0; Z.add(0.6 * kOf(yo)); } if (G.HYAKKI && G.HYAKKI.on) Z.add(0.15); }
        const ka = ON('dr_kakushaku'); if (ka && big && G.t >= kaCd && Math.random() < 0.25) { kaCd = G.t + 60; const x = e.x, y = e.y, m = 1.5 * kOf(ka); G.STORY.later(4, () => { efx('fire_burst', x, y, { g: 1 }, 45); for (const q of G.E) if (alive(q) && Math.hypot(q.x - x, (q.y - y) * 1.5) < K(y) * 1.2) G.damageOni(q, m, false, false, { rune: 1 }); }); } }
      return d0.apply(this, arguments); }; })();
  (function hkG() { if (!G.GROW || !G.GROW.taken) return G.WAIT(hkG, 80); const t0 = G.GROW.taken; G.GROW.taken = function () { let v = t0.apply(this, arguments);
      const sa = ON('dr_sagiri'); if (sa && v > 0) { if (saT > G.t) v = Math.round(v * 0.7); else if (G.t >= saCd && Math.random() < 0.2) { saCd = G.t + 480; saT = G.t + 180; efx('landing_splash', H.x, H.y, { g: 1 }, 50); G.UI.toast('水幕'); v = Math.round(v * 0.7); } }
      return v; }; })();

  /* ======================= 協戰：滑瓢＆白霙 ======================= */
  const DUO = { list: [], until: 0, cd: 0, chk: 0, ld: 0,
    off() { for (const s of this.list) if (s) { s.st = 'dead'; s.t = 61; s.hp = 0; } this.list = []; this.until = 0; },
    ready() { if (this.ld === 2) return true; if (!this.ld) { this.ld = 1; Promise.all([A.load('n_hk_nurarihyon'), A.load('n_hk_shirami')]).then(() => { this.ld = 2; }, () => { this.ld = 0; }); } return false; },
    go() { const D = G.DRB; if (!D || !D.ally) return; this.off(); const k = K(H.y);
      this.list = [D.ally('n_hk_nurarihyon', '滑瓢', 1.073, { x: H.x - H.face * k * 1.2, y: H.y - 20, seq: ['atk1', 'atk2', 'atk3', 'skill1', 'skill3'], fx: 'cross_cut', atkK: 2.4 }),
        D.ally('n_hk_shirami', '白霙', 0.968, { x: H.x - H.face * k * 1.2, y: H.y + 24, seq: ['atk1', 'atk2', 'atk3', 'skill1', 'skill2'], fx: 'ice_spires', atkK: 2.0 })].filter(Boolean);
      if (!this.list.length) return; this.until = G.t + 1800; this.cd = G.t + 5400; this.sk = G.t + 90; this.nx = 0; this.cut = 0; efx('dark_wave', H.x - H.face * k * 1.2, H.y, { g: 1 }, 50); G.UI.banner('百鬼夜行借路', '滑瓢與白霙來助陣');
      const f = F(); if (!f.dr_duoTip) { f.dr_duoTip = 1; G.SAVE.markDirty(); G.STORY.later(150, () => G.UI.toast('滑瓢「百鬼借路」：聚怪、打斷大招　白霙「雪華」：凍住敵人、全隊冰盾')); } },
    /* r3.797.0：兩人的招式（每 6 秒輪流）——滑瓢「百鬼借路」：整群拖到他面前＋重擊，頭目放大招時打斷一次；白霙「雪華」：冰柱環＋凍住 3 秒（頭目 1 秒）＋全隊冰盾 */
    nu(n) { const k = K(n.y), fx = n.x + (n.face || H.face) * k * 1.4, fy = n.y, L = G.E.filter(e => alive(e) && Math.hypot(e.x - fx, (e.y - fy) * 1.4) < k * 6);
      G.UI.banner('滑瓢　百鬼借路', '「行列要過了。……讓個路吧。」'); efx('dark_wave', n.x, n.y, { g: 1 }, 60); efx('inward_vortex', fx, fy, {}, 55);
      for (let i = 0; i < 6; i++) G.STORY.later(i * 3, () => efx('bat_swarm', fx + (Math.random() - 0.5) * k * 3, fy - k * (0.3 + Math.random() * 0.6), {}, 40));
      for (const e of L) { e._pull = { x: fx + (Math.random() - 0.5) * k * 0.8, y: fy + (Math.random() - 0.5) * k * 0.4, t: 18 }; }
      G.STORY.later(20, () => { if (G.SC) G.SC.shake = Math.max(G.SC.shake || 0, 7); efx('cross_cut', fx, fy - k * 0.4, {}, 40); efx('blood_burst', fx, fy - k * 0.3, {}, 45);
        for (const e of L) if (alive(e)) { G.damageOni(e, e.boss || e.bb ? 3 : 4.5, true, false, { rune: 1 }); e.stun = Math.max(e.stun || 0, e.boss || e.bb ? 0 : 40); } }); },
    yu(n) { const k = K(n.y), L = G.E.filter(e => alive(e) && Math.hypot(e.x - H.x, (e.y - H.y) * 1.4) < k * 6);
      G.UI.banner('白霙　雪華', '「……別動。凍著，比較不痛。」'); efx('frost_breath', n.x, n.y - k * 0.4, {}, 50);
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; G.STORY.later(i * 2, () => efx('ice_spires', H.x + Math.cos(a) * k * 2.2, H.y + Math.sin(a) * k * 0.9, { g: 1 }, 48)); }
      G.STORY.later(16, () => { for (const e of L) if (alive(e)) { const s = e.st2 = e.st2 || {}, b = e.boss || e.bb; G.damageOni(e, b ? 2 : 3, true, false, { rune: 1 }); s.fr = 0; s.frz = Math.max(s.frz || 0, b ? 60 : 180); s.frzCd = G.t + 360; }
        const GR = G.GROW; if (GR && GR.st) GR.st.shield = Math.max(GR.st.shield || 0, Math.round(H.hpMax * 0.2)); efx('protective_ward', H.x, H.y, { g: 1 }, 60); G.UI.toast('冰盾：擋下最大生命 20% 的傷害'); }); },
    /* 頭目放大招（有預警範圍）→ 滑瓢從影子裡一刀斬斷，每次現身限一次 */
    cutBoss() { const B = G.BOSS, enc = B && B.enc; if (this.cut || !enc || enc.done) return; const nu = this.list[0]; if (!nu || nu.st === 'dead') return;
      const e = enc.units.find(u => u && u.st !== 'dead' && u.mv && (u.mv._big || (B.zones && B.zones.length) || (B.tg && B.tg.length))); if (!e || (e.mv.t || 0) < 8) return; this.cut = 1;
      const k = K(e.y); nu.x = e.x - (e.face || 1) * k * 0.9; nu.y = e.y + 4; efx('dark_wave', nu.x, nu.y, { g: 1 }, 40); G.STORY.later(6, () => { efx('cross_cut', e.x, e.y - k * 0.6, {}, 40); efx('blade_dance', e.x, e.y - k * 0.5, {}, 45); if (G.SC) G.SC.shake = 10; });
      e.mv = null; e.st = 'hurt'; e.t = 0; e.stun = Math.max(e.stun || 0, 90); B.zones.length = 0; B.tg.length = 0; G.damageOni(e, 4, true, true, { rune: 1 });
      G.UI.banner('滑瓢　斷影', '「那一招——借我收下了。」'); },
    step() { if (this.list.length && (G.t >= this.until || quiet())) this.off();
      if (this.list.length) { for (const e of G.E) { const p = e._pull; if (!p) continue; if (!alive(e) || --p.t <= 0) { e._pull = null; continue; } e.x += (p.x - e.x) * 0.22; e.y += (p.y - e.y) * 0.22; }
        try { this.cutBoss(); } catch (x) {} if (G.t >= this.sk) { const nu = this.list[0], yu = this.list[1], i = this.nx++ % 2, n = i ? yu : nu; this.sk = G.t + 360; if (n && n.st !== 'dead') try { i ? this.yu(n) : this.nu(n); } catch (x) { console.warn('duo sk', x); } } return; }
      if (!F().dr_done || quiet() || (G.DRB && G.DRB.on) || (G.HW && G.HW.sc) || G.HYAKKI && G.HYAKKI.on) return;
      if (++this.chk % 60) return; const k = K(H.y), enc = G.BOSS && G.BOSS.enc, boss = enc && !enc.done && !enc.ally, n = G.E.filter(e => alive(e) && Math.hypot(e.x - H.x, e.y - H.y) < k * 6).length;
      if (!this.ready()) return; if (boss && this.lastEnc !== enc) { this.lastEnc = enc; this.go(); return; }   /* 頭目戰一定來（不看冷卻） */
      if (G.t < this.cd) return; if (n >= 4 && Math.random() < 0.35) this.go(); } };
  DG.duo = () => { DUO.cd = 0; DUO.ld = 0; DUO.ready(); setTimeout(() => DUO.go(), 600); };

  /* ======================= 每日委託「結界守備」 ======================= */
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  function daily() { const f = F(); if (f.hk_daily === today()) return G.DLG.start(G.LN('346_dragon_gear.1')); const N = SC.def.nodes, L = Math.max(100, R.d().lv || 1);
    G.DLG.start(G.LN('346_dragon_gear.2'), () => { SC.lock.west = '結界還在被攻擊';
      G.HW.startFight2({ map: SC.id, title: '結界守備', sub: '別讓黑霧碰到朱柱', label: '第', from: [N.beach1, N.beach2, N.beach3], guard: { x: 548, y: 500, r: 120, name: '結界' },
        waves: [{ t: ['fuka_ashigaru', 'fuka_ryoshi', 'fuka_kikori', 'fuka_sohei'], n: 10, lv: 0 }, { t: ['fuka_kaji', 'fuka_sohei', 'kyocho', 'fuka_ashigaru'], n: 12, lv: 1, elite: '妖虎', eliteT: 'yoko_tora', eliteK: 5, eliteSub: '黑霧裡走出一隻大老虎' }],
        onWin: () => { delete SC.lock.west; f.hk_daily = today(); const ex = Math.round(60 * L), gd = Math.round(25 * L); if (R.gainExp) R.gainExp(ex); R.d().gold += gd; gain('scale', 5); gain('cry', 5); gain('wick', 2);
          G.DLG.start(G.LN('346_dragon_gear.3')); G.UI.banner('結界守備', '經驗 +' + ex + '　錢 +' + gd); },
        onFail: () => { delete SC.lock.west; G.DLG.start(G.LN('346_dragon_gear.4')); } }); }); }

  DG.daily = daily;
  /* ======================= 海邊選單（篇章完成後） ======================= */
  const EXQ = { dr_kakushaku: 12, dr_sagiri: 12, dr_yoinari: 10 };
  DG.menu = {
    fu() { const f = F(), m = drm(), lvl = f.dr_sw || 0, c = 30 * (lvl + 1), C = [];
      if (lvl < 2) C.push({ label: '強化光劍陣（磐鱗片 ' + c + '）', then: [act(() => { if (m.scale < c) return G.UI.toast('磐鱗片不夠（' + m.scale + '／' + c + '）'); m.scale -= c; f.dr_sw = lvl + 1; G.SAVE.markDirty(); G.UI.banner('光劍陣', '光劍 ' + nSw() + ' 把'); })] });
      C.push({ label: '再鍛一件龍鎧（磐鱗片 20、腐化結晶 10）', then: [act(() => { if (m.scale < 20 || m.cry < 10) return G.UI.toast('素材不夠'); m.scale -= 20; m.cry -= 10; G.SAVE.markDirty(); give('dr_armor', '淵音把鱗片敲進了鎧甲'); })] });
      C.push({ label: '先不用', then: [] });
      G.DLG.start([...G.LN('346_dragon_gear.5'), say('', '（' + mats() + '）'), { choice: C }]); },
    sh() { G.DLG.start([{ choice: [{ label: '結界守備', then: [act(() => G.STORY.later(4, daily))] }, { label: '先不用', then: [] }] }]); },
    nu() { const f = F(), m = drm(), C = [];
      if (!f.hk_yoi) C.push({ label: '收下「宵鳴」', then: [act(() => { f.hk_yoi = 1; G.SAVE.markDirty(); give('dr_yoinari', '滑瓢的佩飾'); })] });
      for (const id in EXQ) C.push({ label: '百鬼燈芯 ' + EXQ[id] + ' 換「' + GEAR[id][0] + '」', then: [act(() => { if (m.wick < EXQ[id]) return G.UI.toast('百鬼燈芯不夠（' + m.wick + '／' + EXQ[id] + '）'); m.wick -= EXQ[id]; G.SAVE.markDirty(); give(id, '百鬼燈芯換來的'); })] });
      C.push({ label: '先不用', then: [] });
      G.DLG.start([say('hk_nurarihyon', f.hk_yoi ? '燈芯攢夠了？……行列裡還有幾件好東西。' : '這個給你。……宵鳴的月鍔，缺的那一角，是你們補上的。'), say('', '（' + mats() + '）'), { choice: C }]); } };

  /* ======================= 掛勾：每格、繪製 ======================= */
  (function hkS() { if (!G.STORY || !G.STORY.step) return G.WAIT(hkS, 80); const s0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { s0();
      try { const a = H.act; if (a && (a.kind === 'dodge' || a.kind === 'dash') && !a._yo) { a._yo = 1; if (ON('dr_yoinari')) yoT = G.t + 60; }
        if (G.mode === 'play' && !(G.DLG && G.DLG.active())) { swStep(); brStep(); DUO.step(); } } catch (x) { console.warn('drgear', x); } }; })();
  (function hkL() { if (!G.drawLoot || !G.drawFx) return G.WAIT(hkL, 80); const dl0 = G.drawLoot; G.drawLoot = function () { const r = dl0.apply(this, arguments); try { brDraw(); } catch (x) {} return r; };
    const df0 = G.drawFx; G.drawFx = function () { const r = df0.apply(this, arguments); try { swDraw(); } catch (x) {} return r; }; })();

  /* ---------- 測試 ---------- */
  DG.test = k => { if (k === 'all') { for (const id in GEAR) give(id, '測試'); F().sk_dragon = 1; } else if (k === 'mats') { const m = drm(); m.scale += 100; m.cry += 50; m.wick += 50; } G.SAVE.markDirty(); };
}));
