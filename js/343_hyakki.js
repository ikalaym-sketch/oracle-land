/* ==========================================================================
 * 檔案    : js/343_hyakki.js
 * 版本    : r3.849.0  (2026-12-26)　第 6 批任務改版：第 1、4、5、6 章的玩法與台詞；獸徑與工具箱改由白丸說話；小太圖片修正；白天下雨看得清楚
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.844.0  (2026-12-25)　任務改版第一批（第 1、2、8、9 章、東村）與第二批（地圖上的妖怪、變異的人和劍豪、整條路堵住、千代丸和鈴）
 * 舊版    : r3.842.0  (2026-12-25)　調查物件換成對的圖和大小；劍豪聽到傳聞後一定遇得到、會來道場；汐音的歌自己唱完；公告板委託名稱和地點一致；河岸町交任務的人站對位置；白羽交給颯；守護之龍列進任務頁
 * 舊版    : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
 * 說明    : 一、開放：第 12 章任一結局看完（flags.gameClear 或 flags.ending）。
 *           二、第一次（劇情）：回到第一章的藥路水車聚落（W_R01_01）→ 天黑、阿松說起村口的告示 → 百鬼夜行開始。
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
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC, H = G.H, A = G.ANIM, TK = 1000 / 60, HH = () => G.HERO_H, S = y => SC.depth(y);
  const F = () => G.SAVE.data.flags, rnd = (a, b) => a + Math.random() * (b - a), pick = L => L[(Math.random() * L.length) | 0];
  const say = (who, text) => ({ who, text }), nar = t => say('', t), act = fn => ({ do: fn });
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
  (function reg() { const SS = G.D && G.D.scenes; if (!SS || !SS[VIL] || !G.WALK || !G.WALK.M || !G.WORLD || !G.WORLD.ready || !G.WORLD.meta) return setTimeout(reg, 200); if (SS[CO]) return;   /* 等世界表讀好（meta 會整份換掉）；沒登記 meta＝進圖不載背景 */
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
  const POOL_V = ['kyokotsu', 'biwa_bokuboku', 'maikubi', 'setotaisho', 'kyokotsu', 'biwa_bokuboku', 'karakasa', 'chochin', 'kitsunebi', 'onryo', 'ippon_datara'];
  const POOL_C = ['fuka_ashigaru', 'fuka_sohei', 'fuka_ryoshi', 'fuka_kikori', 'fuka_kaji', 'kyocho', 'kyokotsu', 'maikubi'];
  const ELT = { 30: [['oboroguruma_hk', '行列朧車']], 60: [['wanyudo_hk', '行列輪入道'], ['wanyudo_hk', '行列輪入道']], 90: [['ittan_hk', '行列一反木綿']] };
  const LIM = 5 * 60 * 60;   /* 5 分鐘（格） */
  function setNight(on) { const MF = G.MAPFX; if (!MF || !MF.TAB) return; const id = SC.id; if (on) { if (MF.TAB[id] && MF.TAB[id].indexOf('|yakou|') < 0) HK._tab = [id, MF.TAB[id]]; MF.TAB[id] = 'wisp,mote|0.22|yakou|none|dirt|h'; }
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
      { say: () => clean([nar('（天黑了。水車停了，家家戶戶的門都關得緊緊的。）'),
        say('matsu', '蒼真！你來得正好。……你看村口那根木樁。'),
        say('matsu', '傍晚有人在上面貼了一張紙。「今夜子時，百鬼過境，家家閉戶。」'),
        say('matsu', '沒有署名。墨還是濕的。'),
        say('soma', '百鬼夜行？'),
        say('matsu', '我奶奶說過，每年有那麼一夜，妖怪會排成一列走過人間。不害人，只是借路。關好門、別偷看就好。'),
        say('matsu', '可是今年……山裡的妖怪，最近都怪怪的。小太說，河邊的鴨子昨晚叫了一整夜。'),
        雪('我也感覺到了。……地底下，有什麼在翻身。', '地底的味道變了。像生鏽的鐵。'),
        say('soma', '今晚我守在村口。阿松，大家都待在屋裡。'),
        say('matsu', '……嗯。你小心。')]) },
      { fn: () => { if (mt && G.HW) G.HW.npcGo(mt, 314, 600, 2.2, true); }, wait: 50 },
      { say: [nar('（遠處響起一串鈴聲。河對岸的路上，一盞、兩盞……燈籠排成一列，慢慢走了過來。）'), say('shiro', '來了。……不對，裡面有東西在鬧。')] }],
      night0); }
  const night0 = () => start({ onWin: story1, onFail: fail0, sub: '行列裡混進了發狂的妖怪' });
  function fail0() { G.DLG.start([nar('（行列的燈籠一盞一盞熄了。百鬼退回河對岸，可是鈴聲還沒有走遠。）'), say('shiro', '牠們還會再過來。'), { choice: [
      { label: '再守一次', then: [act(() => G.STORY.later(20, night0))] }, { label: '先喘口氣', then: [nar('（等準備好了，再回到村口。）')] }] }]); }
  function retry0() { const W = HW(); if (!W || W.sc || HK.on) return; setNight(true); hush(); W.run([{ wait: 30 }, { say: [nar('（天又黑了。河對岸的路上，燈籠一盞一盞亮起來。）'), say('soma', '……又來了。這次一隻也別放過去。')] }], night0); }
  /* 劇情一：百鬼之後 */
  function story1() { const W = HW(); setNight(true); F().hk_s1 = 1; G.SAVE.markDirty(); if (G.TITLE) G.TITLE.check();
    let nu = null, sh = null, cr = null; const ex = Math.min(SC.def.w - 120, H.x + 420);
    W.add('n_hk_nurarihyon', ex + 80, H.y, '滑瓢', { hk: hkOf('n_hk_nurarihyon') }).then(n => { nu = n; face(n, -1); if (n) W.npcGo(n, H.x + 150, H.y, 1.4); });
    W.run([{ wait: 90 },
      { say: () => clean([nar('（行列停了下來。最後一盞燈籠底下，有人慢慢走出來。）'),
        say('hk_nurarihyon', '……一百。數得真準。'),
        ...(F().hkpre3 ? [say('hk_nurarihyon', '……果然混進來了。說好要幫忙的，謝了。'), say('hk_nurarihyon', '我是這支行列的帶頭人。本來只是借路，還是讓你們動了刀。')]   /* r3.753.0：百鬼前兆見過幾次就換開場 */
          : F().hkpre2 ? [say('hk_nurarihyon', '又是你。……上次的茶，還沒喝完呢。'), say('hk_nurarihyon', '這支行列，是我帶的。本來只是借路。沒想到隊伍裡混進了不聽話的東西，還讓你們動了刀。')]
          : [say('soma', '你是誰？'), say('hk_nurarihyon', '失禮了。我是這支行列的帶頭人，大家叫我滑瓢。'), say('hk_nurarihyon', '本來只是借路。沒想到隊伍裡混進了不聽話的東西，還讓你們動了刀。')]),
        say('soma', '牠們不是你的人？'),
        say('hk_nurarihyon', '一半是，一半已經不是了。（他看著地上散去的黑霧）被地底的東西咬過，就認不得自己是誰。')]) },
      { fn: () => { W.add('n_hk_shirami', ex + 60, H.y + 30, '白霙', { hk: hkOf('n_hk_shirami') }).then(n => { sh = n; face(n, -1); if (n) W.npcGo(n, H.x + 230, H.y + 24, 1.6); }); }, wait: 70 },
      { say: () => clean([say('hk_shirami', '大人，報告晚了。海邊的結界，今晚又裂了兩寸。'), F().hkpre1 && !F().hkpre3 ? say('hk_shirami', '……又是你。') : null,
        say('hk_nurarihyon', F().hkpre3 ? '知道了。' : '知道了。……這位是我的副將，白霙。人們叫她雪女。'),
        say('hk_shirami', '（點頭）……謝謝你們沒有把清醒的孩子也一起砍了。'),
        雪('地底下的東西，是什麼？', '地底下的東西，是什麼？'),
        say('hk_nurarihyon', '一條龍。一條很老、很溫柔的龍。牠睡在這座島的底下，用身體撐著整片列島。'),
        say('hk_nurarihyon', '寶珠碎了以後，玉被各地的地脈收著。可是玉裂開的地方，漏出了一點禍津之氣。'),
        F().endBreak ? say('hk_nurarihyon', '……寶珠被打碎的那天，散開的不只是封印。有些東西往下沉，一路沉到了龍的夢裡。') : null,
        say('hk_nurarihyon', '一點一點，從每一條地脈流下去，最後全匯到牠身上。'),
        say('hk_shirami', '牠快醒了。醒著的牠，會認不得我們。'),
        say('soma', '牠醒了會怎樣？'), say('hk_nurarihyon', '牠一翻身，這座島就會沉。'),
        nar('（沉默。遠處傳來一聲很低、很長的聲音，像大地在喘氣。）'),
        say('hk_nurarihyon', '我本來不想把人類扯進來。……可是你們剛才那一手，我想借。'),
        say('soma', '說吧，要去哪裡。'), say('hk_nurarihyon', '（笑）爽快。……八咫烏！')]) },
      { fn: () => { W.add('n_hk_yatagarasu', H.x - 40, H.y - 40, '八咫烏', { hk: hkOf('n_hk_yatagarasu') }).then(n => { cr = n; if (n) { n.x = H.x - 30; n.y = Math.min(SC.y1 - 10, H.y + 60); lock(n, 'land'); n.face = 1; } }); SC.shake = 6; }, wait: 80 },
      { fn: () => lock(cr, 'perch'), say: () => clean([nar('（夜空裡響起一聲鴉鳴。三隻腳的巨鳥從雲裡落下，翅膀把村口的燈籠全吹滅了。）'),
        say('hk_nurarihyon', '海邊平原。我們的結界在那裡。上去吧，牠飛得很穩。'),
        say('shiro', '……我不喜歡飛。'), say('hk_nurarihyon', '那就閉上眼睛。牠不會讓你掉下去的。')]) },
      { fn: () => lock(cr, 'takeoff'), wait: 40 }],
      () => { setNight(false); G.HUB.travel(0, '八咫烏的翅膀一振，村子的燈火就落到了腳下……', [nu, sh, cr].filter(n => n && n !== 1), CO); }); }

  /* 劇情二：海邊平原 */
  /* r3.749.0 身高照人物出圖身高表（成年男 400＝主角 1.047）：孩子、靠著睡的兩人原本都畫成大人高 */
  const HKH = G.HKH = { n_hk_nurarihyon: 1.073, n_hk_shirami: 0.968, n_hk_fuchine: 0.995, n_hk_chiyomaru: 0.667, n_hk_suzu: 0.615, n_hk_sleep_pair: 0.42, n_hk_yatagarasu: 1 }, hkOf = u => HKH[u] || 1;
  const CAST = { nu: ['n_hk_nurarihyon', '滑瓢', 640, 560, -1], sh: ['n_hk_shirami', '白霙', 470, 560, 1], ch: ['n_hk_chiyomaru', '千代丸', 520, 516, 1], su: ['n_hk_suzu', '鈴', 578, 516, -1], cr: ['n_hk_yatagarasu', '八咫烏', 900, 640, -1], fu: ['n_hk_fuchine', '淵音', 1180, 560, 1], sp: ['n_hk_sleep_pair', '千代丸與鈴', 560, 520, 1] };
  const live = {}; let gen = 0;
  function cast(list) { const g = gen; return Promise.all(list.map(k => { if (live[k]) return live[k]; const c = CAST[k]; return G.AMB.add(c[0], c[2], c[3], { name: c[1], hold: 1, pace: 0, hk: hkOf(c[0]), onTalk: () => talk(k) }).then(n => { if (!n || g !== gen || SC.id !== CO) { if (n) G.AMB.remove(n); return null; } n.face = c[4]; n.hk = hkOf(c[0]); n.onTalk = () => talk(k); live[k] = n;   /* 67_cast 會把 onTalk 換成委託選單，這裡蓋回來 */
      if (k === 'ch' || k === 'su') lock(n, F().hk_s2 ? 'idle' : 'clap'); if (k === 'cr') lock(n, 'perch'); if (k === 'fu') lock(n, 'float_idle'); if (k === 'sp') lock(n, 'sleep_pair'); return n; }); })); }
  function story2() { const W = HW(); if (!W || W.sc) return; H.x = 300; H.y = 640; H.face = 1;
    cast(['nu', 'sh', 'ch', 'su']).then(() => W.run([{ wait: 30 },
      { say: () => clean([nar('（海風很冷。結界的兩根朱柱之間，兩個小孩正在拍手唱歌。）'),
        say('hk_chiyomaru', '滑瓢大人回來了！'), say('hk_suzu', '還帶了人類！好多人類！'), say('hk_chiyomaru', '鈴，別一直指人家。'),
        say('hk_suzu', '可是那個人有狗。'), say('shiro', '……我不是狗。'), say('hk_suzu', '會說話的狗！'),
        say('hk_shirami', '千代丸、鈴，結界。'), say('hk_chiyomaru', '是——！'), nar('（兩人重新拍手，結界的光亮了一點。）'),
        say('hk_nurarihyon', '座敷童子。結界靠他們的拍手撐著。他們拍一下，結界就多撐一口氣。'),
        say('soma', '他們拍了多久？'), say('hk_shirami', '三天。換手睡覺。'), say('hk_chiyomaru', '我不累！'), say('hk_suzu', '我有點累……'),
        雪('（蹲下）我陪你們拍一會兒，好不好？', '（趴到兩個孩子旁邊）……我陪你們。不過我不會拍手。'),
        xueHere() ? say('hk_suzu', '姊姊會拍手鞠歌嗎？') : say('hk_suzu', '那你搖尾巴！'),
        xueHere() ? say('xue', '會。神社的孩子都會。') : say('shiro', '……只搖一下。'),
        nar('（海面忽然暗了下去。浪裡爬出一片黑霧，黑霧裡有東西在走。）'),
        say('hk_shirami', '來了。今晚第三次。'), say('hk_nurarihyon', '蒼真，結界前面交給你們。我和白霙守左右。')]) }],
      () => { F().hk_s2a = 1; G.SAVE.markDirty(); defend(); })); }
  function retry2() { const W = HW(); if (!W || W.sc) return; cast(['nu', 'sh', 'ch', 'su']).then(() => W.run([{ wait: 30 }, { say: [say('hk_shirami', '黑霧又爬上來了。'), say('hk_nurarihyon', '蒼真，前面交給你們。')] }], () => defend())); }
  function defend() { const N = SC.def.nodes, B = [N.beach1, N.beach2, N.beach3], L = Math.max(70, lv());
    SC.lock.west = '結界還在被攻擊'; bgSt = -1;
    G.HW.startFight2({ map: CO, title: '守住結界', sub: '別讓黑霧碰到朱柱', label: '第', from: B, guard: { x: 548, y: 500, r: 120, name: '結界' },
      waves: [{ t: ['fuka_ashigaru', 'fuka_ryoshi', 'fuka_kikori'], n: 8, lv: 0 }, { t: ['fuka_sohei', 'fuka_kaji', 'kyocho', 'fuka_ashigaru'], n: 10, lv: 1 },
        { t: ['fuka_ryoshi', 'fuka_kikori', 'fuka_sohei', 'kyocho', 'fuka_kaji'], n: 12, lv: 2, elite: '妖虎', eliteT: 'yoko_tora', eliteK: 5, eliteSub: '黑霧裡走出一隻大老虎' }],
      onWin: () => { delete SC.lock.west; after2(); }, onFail: () => { delete SC.lock.west; HW().run([{ say: [say('hk_shirami', '退後！……結界我來補。'), say('hk_nurarihyon', '喘口氣，再來一次。')] }], () => defend()); } }); }
  function after2() { F().hk_s2 = 1; G.SAVE.markDirty(); for (const k of ['ch', 'su']) if (live[k]) lock(live[k], 'cheer');
    HW().run([{ say: () => clean([say('hk_chiyomaru', '撐住了！結界撐住了！'), say('hk_suzu', '（打呵欠）……下一次什麼時候來？'), say('hk_shirami', '不會再等下一次了。'),
      say('hk_nurarihyon', '（看向海上那排岩峰）巨龍的尾巴，就在那裡。我們從尾巴上去，一路走到頭。'),
      say('hk_nurarihyon', '牠的心，在最深的地方。要讓牠醒過來之前先睡回去，只能去那裡。'),
      say('hk_shirami', '大人，結界——'), say('hk_nurarihyon', '孩子們撐得住。……對吧？'), say('hk_chiyomaru', '撐得住！'), say('hk_suzu', '撐得住！'),
      say('hk_nurarihyon', '天一亮，浪退下去，尾巴那頭的路就會露出來。先歇一會兒。')]) }],
      () => { for (const k of ['ch', 'su']) if (live[k]) lock(live[k], 'idle'); bgSt = -1; bgState(0); cast(['cr']); }); }
  /* 平時的對話（據點） */
  const TALK = { nu: () => [say('hk_nurarihyon', pick(['浪退得很慢。……急也沒用。', '飯糰？……三天前的，不要了。', '那排岩峰，是牠的背。']))],
    sh: () => [say('hk_shirami', pick(['結界我看著。你先顧好自己。', '大人又在偷懶。', '孩子們睡了。小聲一點。']))],
    ch: () => [say('hk_chiyomaru', pick(['我一點都不累！', '鈴睡著的時候，我一個人拍。']))], su: () => [say('hk_suzu', pick(['狗狗呢？', '手鞠歌，你會唱嗎？']))],
    cr: () => [nar('（八咫烏歪著頭看你，額前的太陽紋閃了一下。）')], fu: () => [say('hk_fuchine', pick(['那孩子睡得很好。……你聽，浪聲變慢了。', '我會一直在這裡。夢的邊上，總要有人守著。', '海面上那排岩峰，是牠的背。牠在夢裡翻了個身，很輕。']))] };
  /* 守護之龍劇情後：海邊換成白天的底圖（天亮了），常駐三人＋座敷童子＋八咫烏 */
  const day = () => !!F().dr_done || !!F().dr_m6;
  function dayBase() { if (!day()) return Promise.resolve(); const MF = G.MAPFX; if (MF && MF.TAB && MF.TAB.T_hk_coast_day) MF.TAB[CO] = MF.TAB.T_hk_coast_day;
    return G.ASSET.img('T_hk_coast_day', 'a/m/T_hk_coast_day.webp').then(im => { G.IMG[CO + '_base'] = im; bgSt = -1; }, () => {}); }
  /* 劇情九　海邊平原（後日談） */
  function story9() { const W = HW(); if (!W || W.sc) return; H.x = 330; H.y = 640; H.face = 1;
    cast(['nu', 'sh', 'sp', 'fu', 'cr']).then(() => W.run([{ wait: 40 },
      { say: () => clean([nar('（天亮了。結界的朱柱下，千代丸和鈴靠在一起睡著。）'), say('hk_shirami', '……回來了。'), say('hk_nurarihyon', '回來了。飯糰呢？'), say('hk_shirami', '新的。在帳篷裡。'),
        say('hk_fuchine', '（站在海邊，身影比在心室時清楚一點）我會留在這裡。那孩子睡著的時候，總要有人守著牠的夢。'),
        say('hk_nurarihyon', '地脈的苦水還會流下去。只要禍津之氣沒散乾淨，就會一直流。'), say('hk_shirami', '我們留在這裡。妖怪從海裡爬上來，就在這裡擋住。'),
        say('soma', '一直守？'), say('hk_nurarihyon', '一直守。……我們本來就是在夜裡走路的。守夜，我們最會。'),
        雪('那我們會常來。帶飯糰來。', '……下次來，我叼飯糰來。'), say('hk_suzu', '（醒來）有飯糰？'), say('hk_chiyomaru', '（揉眼睛）……我也要。'),
        say('hk_nurarihyon', '蒼真。'), say('hk_nurarihyon', '你們需要幫忙的時候，喊一聲。不管在哪裡，百鬼夜行都會借路過去。'), say('hk_shirami', '……我也會去。'),
        say('hk_nurarihyon', '你剛才不是說要留在這裡——'), say('hk_shirami', '你一個人去，一定又會忘了吃飯。'),
        nar('（滑瓢笑了。海面上，那排岩峰靜靜的，像一條睡著的龍的背。）'), say('hk_fuchine', '（遞出一片岩色的鱗）這是那孩子的鱗。帶著它。那孩子的力量，會保護你們。')]) }],
      () => { const f = F(); f.dr_done = 1; G.SAVE.markDirty(); if (live.sp) { G.AMB.remove(live.sp); delete live.sp; } cast(['ch', 'su']); if (G.DRAGON && G.DRAGON.reward) G.DRAGON.reward('done');
        G.UI.banner('守護之龍', '巨龍睡回去了　百鬼夜行開始在各地借路'); })); }
  function talk(k) { if (k === 'cr') return G.DLG.start(TALK.cr(), crowMenu); const f = TALK[k], M = F().dr_done && G.DRGEAR && G.DRGEAR.menu && G.DRGEAR.menu[k]; if (f) G.DLG.start(f(), M ? () => G.STORY.later(4, M) : undefined); }   /* 篇章完成後：淵音／白霙／滑瓢多一層選單（346） */
  function crowMenu() { G.DLG.start([say('hk_nurarihyon', '要回去的話，讓八咫烏送你。'), { choice: [
      { label: '回藥路水車聚落', then: [act(() => G.HUB.travel(0, '八咫烏把你們放在村口……', [], VIL))] },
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
  const DRSTEP = [['hk_s1', '回藥路水車聚落看看', VIL], ['hk_s2', '到海邊平原，守住結界', CO], ['dr_m1', '從巨龍的尾巴上去', 'HK_H02'], ['dr_m2', '穿過龍身，打碎結晶', 'HK_H03'], ['dr_m3', '和白霙一起凍住地脈', 'HK_H04'],
    ['dr_m4', '到龍頭找裂縫', 'HK_H05'], ['dr_m5', '走進龍的身體裡', 'HK_H06'], ['dr_m6', '到心室，讓巨龍睡回去', 'HK_H07'], ['dr_done', '回海邊平原找滑瓢他們', CO]];
  if (G.QST.extra) G.QST.extra.push(() => { if (!open() || F().dr_done) return []; const r = DRSTEP.find(x => !F()[x[0]]); return r ? [{ kind: '守護之龍', title: '守護之龍', text: r[1], map: r[2] }] : []; });

  /* ======================= 四之二、千代丸和鈴（r3.844.0） =======================
   * 守護之龍結束後（dr_done），每次來海邊平原抽一件，不連續同一件；台詞：2026-12-25_0920_DIALOGUE_B2_BLOCK_KIDS_v1 第二節。
   * 「第一個家」只有一次：海邊 → 溪橋古道的舊屋子（勘婆）→ 回海邊、水車聚落各有後續。「出門玩」在各地的村子偶爾遇到。
   * 存檔：G.SAVE.data.hkd = { last 上次那件, n:{代號:次數}, sb 撿到的小海坊主（1 養著、2 走之前、3 走了）, home（1 去舊屋、2 回來了、3 說過）, out（在哪個村子遇過）, outS（白霙說過沒） } */
  const KID = (() => { const DD = () => { const s = G.SAVE.data; s.hkd = s.hkd || {}; s.hkd.n = s.hkd.n || {}; return s.hkd; }, dirty = () => G.SAVE.markDirty(), CH = t => say('hk_chiyomaru', t), SU = t => say('hk_suzu', t), SH = t => say('hk_shirami', t), NU = t => say('hk_nurarihyon', t), so = t => say('soma', t), okan = t => say('okan', t);
    const OBJ = n => 'a/p/objs/obj_' + n + '.webp', RICE = 'a/ic2/gift_onigiri.webp', PQ = { id: 'hkd', title: '', steps: [] }, gift = (k, q) => G.EV.H.reward({ lv: Math.max(70, lv()) }, k, q), XM = () => G.MYE && G.MYE.X, elx = (n, x, y, l) => { const m = XM(); m && m.elx(n, x, y, l); }, ask = (S, L, o) => XM().ask(S, L, o);
    const h = k => ({ n: live[k], q: [] }), at = (S, x, y, label, fn, kind) => S.pt('k', x, y, label, () => { S.rm('k'); fn(); }, { obj: null, free: 1, kind: kind || 'talk' });
    const act2 = (k, a, t, S) => { const n = live[k]; if (!n) return; lock(n, a); if (t && S) S.later(t, () => lock(n, 'idle')); };
    /* 兩個孩子在畫面上走動：先解開固定動作 */
    const go = (S, k, x, y, cb, spd) => { const n = live[k]; if (!n) return cb && cb(); lock(n, 'idle'); S.walk({ n, q: [] }, x, y, () => { n.st = 'idle'; lock(n, 'idle'); cb && cb(); }, spd || 1.6); };
    const home = S => { const c = CAST; go(S, 'ch', c.ch[2], c.ch[3]); go(S, 'su', c.su[2], c.su[3]); };
    const done = (S, id, w) => { const d = DD(); d.n[id] = (d.n[id] || 0) + 1; d.last = id; dirty(); S.later(w || 60, () => S.end()); };
    const E = {
      /* 1 狗狗來了 */
      dog: { ok: () => XM().inP('shiro'), run(S) { const n = live.su; at(S, n.x, n.y + 4, '鈴', () => { if (DD().n.dog) return S.say([SU('今天可以摸幾下？'), say('shiro', '……兩下。')], () => { act2('su', 'clap', 90, S); done(S, 'dog'); });
          act2('su', 'point'); S.say([SU('（指著白丸）狗狗！'), CH('鈴，牠說過牠不是狗。'), say('shiro', '我是石狛犬。'), SU('石頭做的狗狗！'), say('shiro', '……只准摸一下。')], () => { lock(live.su, 'idle'); S.later(14, () => { act2('su', 'clap', 80, S); S.say([nar('（鈴摸了一下。又摸了一下。）'), say('shiro', '兩下了。'), SU('剛才那下是千代丸的。')], () => { gift(1.2); done(S, 'dog', 90); }); }); }); }); } },
      /* 2 抓到你了 */
      tag: { run(S) { const n = live.ch; at(S, n.x, n.y + 4, '千代丸', () => S.say([CH('你當鬼！我們跑！')], () => { const got = {}; go(S, 'ch', 900, 640, () => { got.go = 1; }, 3.2); go(S, 'su', 700, 590, () => { act2('su', 'yawn'); }, 1.8); let vx = 1.9;
          const f = S.every(() => { const c = live.ch, s = live.su, k = HH() * S0(c.y); if (!got.ch && got.go) { const dx = c.x - H.x, dy = c.y - H.y, d = Math.hypot(dx, dy); if (d < k * 3) { let x = c.x + (dx / (d || 1)) * vx, y = c.y + (dy / (d || 1)) * vx * 0.7; if (x < 260 || x > 1300) x = c.x; if (y < 540 || y > 760) y = c.y + (y < 540 ? 1 : -1) * vx; if (SC.walkable(x, y)) { c.x = x; c.y = y; } else if (SC.walkable(c.x, y)) c.y = y; c.st = 'walk'; c.tx = c.x; c.ty = c.y; c.spd = 0; c.face = dx > 0 ? 1 : -1; } else { c.st = 'idle'; } vx = Math.max(1.0, vx - 0.0008); if (d < 36) { got.ch = 1; c.st = 'idle'; lock(c, 'cheer'); S.say([CH('啊！被抓到了！……再一次！')], end); return; } }
            if (!got.su && got.go && Math.hypot(s.x - H.x, s.y - H.y) < 40) { got.su = 1; S.say([SU('我沒有在跑。我在休息。')], end); } });
          function end() { if (!got.ch || !got.su) return; S.off(f); lock(live.ch, 'idle'); lock(live.su, 'idle'); S.say([CH('換我當鬼！你躲好，我數到十！'), SU('他那麼高，躲不起來的。')], () => { gift(1.4); home(S); done(S, 'tag', 200); }); } })); } },
      /* 3 睡著的守夜人 */
      sleep: { run(S) { for (const k of ['ch', 'su']) if (live[k]) { live[k].x0k = live[k].x; live[k].x = -5000; } const c = CAST.sp; let sp = null; G.AMB.add(c[0], c[2], c[3], { name: '', hold: 1, pace: 0, noAct: 1, hk: hkOf(c[0]) }).then(n => { sp = n; if (n) { n.hk = hkOf(c[0]); n._qsKeep = 1; lock(n, 'sleep_pair'); } }); S.z.kidBack = () => { for (const k of ['ch', 'su']) if (live[k] && live[k].x < -900) { live[k].x = CAST[k][2]; live[k].y = CAST[k][3]; } if (sp) G.AMB.remove(sp); };
          at(S, c[2], c[3] + 6, '千代丸和鈴', () => S.say([nar('（結界的朱柱下，兩個孩子靠在一起睡著了。海面上，有黑影往這邊來。）')], () => S.fight('海上來的黑影', [{ t: ['isoonna', 'umibozu', 'enemy_ningyo'], n: 6 }], () => { S.z.kidBack(); S.z.kidBack = null; H.x = Math.max(300, Math.min(900, H.x)); act2('su', 'wake'); act2('ch', 'rub_eyes');
            S.later(30, () => S.say([SU('（跳起來）我沒有睡！'), CH('（揉眼睛）……我也沒有！'), so('嗯。守得很好。'), SH('（從帳篷後面走出來）……我都看到了。讓他們再睡一會兒吧。')], () => { gift(1.8, 1); act2('ch', 'idle'); act2('su', 'yawn'); done(S, 'sleep', 100); })); })), 'look'); } },
      /* 4 飯糰 */
      rice: { run(S) { const n = live.su; at(S, n.x, n.y + 4, '千代丸和鈴', () => { const P = [S.prop(OBJ('bento_box'), 549, 540, { wk: 0.95 })]; act2('su', 'point'); act2('ch', 'cheer');
          ask(S, [nar('（你帶了三個飯糰：梅子、鮭魚、昆布。）'), SU('飯糰！'), SH('手。'), nar('（兩個孩子一起把手藏到背後。）'), SH('去洗。'), CH('滑瓢大人也沒洗！'), NU('（把飯糰藏進袖子裡）……我洗過了。'), SH('大人。')], [
            ['梅子給鈴', [SU('你怎麼知道我最喜歡梅子？')], () => { P.forEach(p => S.drop(p)); act2('su', 'clap', 90, S); lock(live.ch, 'idle'); gift(1.2); done(S, 'rice', 100); }],
            ['梅子給千代丸', [CH('（酸到閉上眼睛）……鈴，我跟你換。'), SU('好！')], () => { P.forEach(p => S.drop(p)); act2('su', 'clap', 90, S); lock(live.ch, 'idle'); gift(1.2); done(S, 'rice', 100); }]]); }); } },
      /* 5 撿到的東西（養到好＝之後再來兩次各有一段） */
      found: { ok: () => !DD().sb && !DD().n.found, run(S) { const n = live.ch, p = S.pet('umibozu', n.x - 34, n.y + 2, 0.34, { face: 1 }); at(S, n.x, n.y + 4, '千代丸', () => ask(S, [nar('（千代丸把什麼東西藏在背後。）'), CH('……我們可以養牠嗎？'), nar('（是一隻很小的海坊主，手上破了一塊皮。）')], [
            ['養到好', [SH('三天。三天以後，牠要回家。'), say('hk_chiyomaru|千代丸、鈴', '三天！')], () => { DD().sb = 1; act2('ch', 'cheer', 90, S); act2('su', 'clap', 90, S); p.hop = 3; done(S, 'found', 120); }],
            ['現在就送牠回去', [], () => { const m = S.pet('umibozu', 1330, 400, 2.4, { face: -1, a: 0 }); S.cam(1050, 480); S.go(p, 1290, 520, null, 2.6); const f = S.every(() => { m.a = Math.min(0.85, m.a + 0.008); }); S.later(130, () => S.say([nar('（海面上，慢慢浮出一個很大很大的影子，低下頭來。）'), SU('是牠媽媽！')], () => { S.off(f); const g = S.every(() => { m.a -= 0.012; p.a = Math.max(0, m.a); if (m.a <= 0) { S.off(g); S.drop(m); S.drop(p); elx('landing_splash', 1290, 510, 40); S.cam(); S.say([nar('（兩個影子一起沉下去。沙灘上留下一顆很大的珍珠。）'), SU('……我們的媽媽呢？'), SH('（把手放在兩個人頭上）……飯要涼了。回去吃吧。')], () => { DD().sb = 3; gift(2.4, 2); done(S, 'found', 60); }); } }); })); }]])); } },
      found2: { ok: () => DD().sb === 1, first: 1, run(S) { const n = live.su, p = S.pet('umibozu', n.x + 40, n.y + 6, 0.34, { face: -1 }), r = S.prop(OBJ('red_cord'), p.x, p.y + 1, { wk: 0.2, bob: -HH() * S0(p.y) * 0.34 }); void r; at(S, p.x, p.y + 4, '小海坊主', () => S.say([nar('（小海坊主的頭上，綁著鈴的紅繩。）')], () => { p.hop = 3; DD().sb = 2; done(S, 'found2', 90); }), 'look'); } },
      found3: { ok: () => DD().sb === 2, first: 1, run(S) { const p = S.pet('umibozu', 1000, 560, 0.34, { face: 1 }); at(S, p.x, p.y + 4, '小海坊主', () => S.go(p, 1250, 525, () => { p.face = -1; p.hop = 4; S.say([nar('（小海坊主走進海裡，回頭揮了揮手。）'), SU('要記得吃飯喔！')], () => { elx('landing_splash', p.x, p.y, 40); S.off2(p, 1, null, 2); DD().sb = 3; gift(2, 1); done(S, 'found3', 110); }); }, 1.4), 'look'); } },
      /* 6 金色的 */
      gold: { run(S) { const n = live.su; at(S, n.x, n.y + 4, '鈴', () => { act2('su', 'point'); S.say([SU('（指著遠處）有金色的！'), CH('那是太陽。'), SU('太陽不會跑。')], () => { S.cam(900, 600); G.QST.load(['kinkasa']).then(() => { if (!S.on) return; const e = G.spawnOni(820, 640, 0, Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1) - 1), 'kinkasa'); if (!e) return S.end(); e._qstg = 1; e.elite = '金色的妖怪'; e.hp = e.hpMax = Math.round(e.hpMax * 3); e.noDrop = 1; const f0 = SC.def.safe; SC.def.safe = false;
            S.say([nar('（真的有一隻金色的妖怪。）')], () => { S.cam(); const end = (ok) => { S.off(f); SC.def.safe = f0; lock(live.su, 'idle'); S.later(30, () => S.say(ok ? [SU('我就說吧。')] : [SU('跑掉了。……你好慢。')], () => { if (ok) gift(3.2, 2); done(S, 'gold'); })); };
              const f = S.every(() => { if (e.st === 'dead' || e.hp <= 0) return end(1); e.stun = Math.max(e.stun || 0, 4); if (e.st !== 'hurt') e.st = 'walk'; const t0 = (e._kt = (e._kt || 0) + 1), v = t0 > 900 ? 2.6 : e.flash > 0 ? 0.6 : 1.75, tx = 1420, ty = 560 + Math.sin(S.t * 0.03) * 60, d = Math.hypot(tx - e.x, ty - e.y); e.x += (tx - e.x) / d * v; e.y += (ty - e.y) / d * v; e.face = 1; if (S.t % 24 === 0) elx('holy_glint', e.x, e.y - 24, 30); if (e.x > 1400) { S.smoke(e.x, e.y, 1.2); e.noDrop = 1; e.hp = 0; e.st = 'dead'; e.t = 99; end(0); } }); }); }); }); }); } },
      /* 7 第一個家（海邊這一段） */
      home: { ok: () => !DD().home && Object.keys(DD().n).length >= 2, run(S) { const n = live.su; at(S, n.x, n.y + 4, '鈴', () => S.say([SU('我夢到以前的家了。聽得到水車的聲音。'), CH('那個家，已經沒有人了。'), SU('……我想回去看看。'), so('走吧。')], () => { DD().home = 1; DD().last = 'home'; dirty(); S.end(); G.HUB.travel(0, '兩個孩子一人牽著一隻手，走在前面……', [], 'W_R01_03'); })); } },
      home2: { ok: () => DD().home === 2, first: 1, run(S) { const n = live.sh; at(S, n.x, n.y + 4, '白霙', () => S.say([SH('他們今天很安靜。……眼睛紅紅的，可是一直在笑。')], () => { DD().home = 3; done(S, 'home2'); })); } },
      /* 8 出門玩：回到海邊 */
      out2: { ok: () => DD().out && !DD().outS, first: 1, run(S) { const n = live.sh; at(S, n.x, n.y + 4, '白霙', () => S.say([SH('他們昨天又溜出去了。回來的時候，袖子上都是紅豆。')], () => { DD().outS = 1; done(S, 'out2'); })); } } };
    const S0 = y => SC.depth(y); let force = null;
    /* 海邊：人都站好以後抽一件 */
    function coast(n) { if (SC.id !== CO || !F().dr_done) return; if (!XM() || !live.ch || !live.su || !live.sh || SC.trans || G.DLG.active() || (G.HUB && G.HUB.card)) return (n || 0) < 60 ? G.STORY.later(12, () => coast((n || 0) + 1)) : 0; if (G.QSTAGE.Z || HK.on || (G.HW && G.HW.fight)) return; const d = DD(), ks = Object.keys(E), ok = k => !E[k].ok || E[k].ok(); let k = force && E[force] ? force : null; force = null;
      if (!k) { const f = ks.filter(k => E[k].first && ok(k)); if (f.length) k = f[0]; else { const c = ks.filter(k => !E[k].first && k !== d.last && ok(k)), m = Math.min(...c.map(k => d.n[k] || 0)); k = pick(c.filter(k => (d.n[k] || 0) === m)); } } if (!k) return;
      KID.last = k; G.QSTAGE.scene({ q: PQ, map: CO, quiet: false }, S => { S.here('千代丸', '鈴', '白霙', '滑瓢', '千代丸、鈴'); E[k].run(S); const z = S.z, t = setInterval(() => { if (G.QSTAGE.Z !== z) { clearInterval(t); if (z.kidBack && SC.id === CO) z.kidBack(); } }, 400); }); }
    /* 溪橋古道的舊屋子 */
    function oldHouse(n) { if (SC.id !== 'W_R01_03' || DD().home !== 1) return; if (SC.trans || G.DLG.active() || (G.HUB && G.HUB.card) || !XM()) return (n || 0) < 60 ? G.STORY.later(12, () => oldHouse((n || 0) + 1)) : 0; if (G.QSTAGE.Z) return;
      G.QSTAGE.scene({ q: PQ, map: 'W_R01_03', quiet: true }, S => { S.here('千代丸', '鈴'); const X0 = 1300, Y0 = 548; H.x = 1050; H.y = 600; H.face = 1; const hk = u => ({ hk: hkOf(u), r: hkOf(u) }); 
        const c = S.who('n_hk_chiyomaru', '千代丸', 1100, 588, Object.assign({ face: 1 }, hk('n_hk_chiyomaru'))), s = S.who('n_hk_suzu', '鈴', 1140, 612, Object.assign({ face: 1 }, hk('n_hk_suzu'))); for (const [h9, u] of [[c, 'n_hk_chiyomaru'], [s, 'n_hk_suzu']]) S.act(h9, n9 => { n9.hk = hkOf(u); });
        S.cam(1220, 540);
        S.later(50, () => S.say([nar('（屋子空了很久。可是門口掃得很乾淨，風鈴也是新的。）'), CH('奇怪。沒有人住，為什麼這麼乾淨？')], () => { S.walk(s, X0 + 10, Y0 + 26, () => S.say([SU('（跑到廊下）有飯糰！兩個！')], () => { const o = S.who('n_p_okan', '勘婆', 1470, 590, { pid: 'okan', face: -1 }); S.walk(o, X0 + 110, Y0 + 30, () => S.say([nar('（有人走過來。是水車聚落的勘婆，手上拿著掃把。）'), okan('……蒼真？你怎麼在這裡。'), so('這裡是妳家？'), okan('小時候的家。我嫁到下面的聚落以後，就空著了。'), okan('以前啊，家裡有兩個只有我看得見的朋友。我每天放兩個飯糰在這裡，早上就不見了。'), okan('長大以後，就看不見了。……飯糰還是一直放。大概都是被老鼠吃了吧。')], () => { S.walk(c, X0 - 40, Y0 + 32, () => {
            ask(S, [CH('……阿勘？'), SU('是阿勘！她的手好皺。'), nar('（勘婆看不到他們。她低著頭，把廊下的落葉掃乾淨。）')], [
              ['他們說，飯糰很好吃', [okan('（掃把停了下來）……他們？'), so('一個老是說不累。一個老是打呵欠。'), nar('（勘婆很久沒有說話。）'), okan('……愛打呵欠的那個，喜歡梅子的。'), SU('她記得！千代丸，她還記得！'), okan('你跟他們說，下個月，我多包兩個。')], () => fin7(S, c, s, 'tell')],
              ['不說，讓他們坐在她旁邊', [], () => { const y = Y0 + 32; S.walk(c, X0 + 62, y, () => {}, 1.4); S.walk(s, X0 + 158, y, () => S.say([nar('（兩個孩子在她身邊坐下，一人一邊。）'), okan('……奇怪。今天的風，怎麼暖暖的。'), nar('（她笑了一下，坐著沒有動。）')], () => fin7(S, c, s, 'sit')), 1.4); }]]); }, 1.6); }), 1.1); }), 2.6); })); }); }
    function fin7(S, c, s, v) { const d = DD(); d.home = 2; d.homeV = v; dirty(); S.cam(); S.do(s, 'clap'); gift(3, 2); S.later(170, () => { S.end(); }); }
    /* 水車聚落的勘婆：之後每次經過 */
    const VG = ['T_ashihomura', 'T_higashimura', 'W_R05_05', 'T_akebi', 'T_kawagishi'];
    function town(id) { const d = DD(); if (id === VIL && d.home >= 2) { let t = 0; const f = () => { if (SC.id !== VIL || t > 900) return; t++; const n = G.NPC.find(o => o && o.name === '勘婆' && o.x > -900) || ((G.HUB && G.HUB.marks) || []).find(m => m && m.label === '勘婆' && m.x > -900); if (n && !G.DLG.active() && Math.hypot(H.x - n.x, (H.y - n.y) * 1.4) < 95) { G.DLG.start([okan('我飯糰包太多了，你拿兩個去。……給誰吃都好。')], () => { H.hp = H.hpMax; const c = G.SHOP && G.SHOP.cons && G.SHOP.cons(); if (c) { c.herb = Math.min(20, (c.herb || 0) + 1); G.UI.toast('生命補滿　止血草藥 +1'); } }); return; } G.STORY.later(12, f); }; G.STORY.later(80, f); return; }
      if (!F().dr_done || !VG.includes(id) || !XM()) return;
      if (d.out === id && !d.soup) { G.STORY.later(60, () => { if (SC.id !== id) return; const p = G.MEV.at(-150, 30); G.AMB.add('n_t_human_townswoman', p[0], p[1], { name: '村裡的人', hold: true, pace: 1, px: p[0], py: p[1], noMerge: 1, own: 1, onTalk: () => G.DLG.start([say('村裡的人', '最近什麼事都很順，真奇怪。……紅豆湯煮多了，你們拿去喝。')], () => { if (!d.soup) { d.soup = 1; dirty(); G.BUFF && G.BUFF.add('exp', 10, 36000); H.hp = H.hpMax; G.UI.toast('生命補滿'); } }) }); }); return; }
      if (d.out || (!KID.fout && Math.random() >= 0.15)) return; KID.fout = 0;
      G.STORY.later(70, () => { if (SC.id !== id || G.QSTAGE.Z || G.QST.mapBusy(id)) return; G.QSTAGE.scene({ q: PQ, map: id, quiet: false }, S => { S.here('千代丸', '鈴'); const p = G.MEV.at(190, 10), T = [['n_hk_chiyomaru', '千代丸', -26, 1], ['n_hk_suzu', '鈴', 26, -1]].map(([u, nm, dx, f]) => { const h9 = S.who(u, nm, p[0] + dx, p[1], { face: f, r: hkOf(u) }); S.act(h9, n9 => { n9.hk = hkOf(u); n9.x = p[0] + dx; n9.y = p[1]; }); return h9; }), b = S.prop(OBJ('temari'), p[0], p[1] + 8, { wk: 0.5 }); void b;
        const f = S.every(() => { if (S.t % 130 === 10) S.do(T[(S.t / 130 | 0) % 2], 'clap'); }); at(S, p[0], p[1] + 12, '千代丸和鈴', () => S.say([nar('（屋簷下，兩個孩子在玩手鞠。大人從旁邊走過去，沒有人發現。）'), SU('噓。我們今天是這家的小孩。'), CH('這家在煮紅豆。婆婆數碗的時候，多拿了兩個。')], () => { S.off(f); d.out = id; dirty(); gift(1.4); S.later(40, () => S.end()); })); }); }); }
    /* 舊屋子（和廊下的兩個飯糰）：去過以後就一直在那裡 */
    (function deco() { if (!G.QSTAGE || !G.QSTAGE.DECO) return setTimeout(deco, 80); G.QSTAGE.DECO.push({ map: 'W_R01_03', when: () => (DD().home || 0) >= 1, props: [[OBJ('zashiki_house'), 1300, 548, { wk: 4.6 }], [RICE, 1326, 551, { wk: 0.3, bob: -14 }], [RICE, 1348, 551, { wk: 0.3, bob: -14 }]] }); })();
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
  (function hkN() { if (!G.drawNpc) return setTimeout(hkN, 60); const dn = G.drawNpc; G.drawNpc = function (n) { if (n && n.hkA && n.un && n.un.act[n.hkA] && n.st !== 'walk') { n.act = n.hkA; n.ms = (G.t - n.hkT0) * TK; } return dn.apply(this, arguments); }; })();
  (function hkD() { if (!G.drawLoot || !G.UI || !G.UI.draw) return setTimeout(hkD, 60); const d0 = G.drawLoot; G.drawLoot = function () { try { drawGround(); } catch (x) {} return d0.apply(this, arguments); };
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
  MEV.at = mAt;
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
      HW().add(e.u, p[0], p[1], nmOf(e), { hk: e.hk || undefined }).then(n => { e._ld = null; if (!n || SC.id !== id) return; e._n = n; e._map = id; e._seen = id; n.face = H.x < n.x ? -1 : 1; n.mev = 1; n._evc = 1; if (e.place) e.place(e, n); }); } }   /* _evc：事件自己的人，67_cast 遇怪不收起來 */
  (function hkM() { if (!G.STORY || !G.STORY.onEnter || !G.STORY.step || !G.HW || !G.AMB) return setTimeout(hkM, 80);
    const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = en0.apply(this, arguments); for (const e of MEV.L) { e._n = null; e._ld = null; e._seen = null; e._go = 0; } G.STORY.later(50, () => { if (SC.id === id) mPlace(); }); return r; };
    const as0 = SC.autoSpawn; SC.autoSpawn = function () { const f = G.HW && G.HW.fight; if (f && f.mev && f.map === this.id) return; return as0.apply(this, arguments); };
    const sp0 = G.STORY.step.bind(G.STORY); let tk = 0; G.STORY.step = function () { sp0(); if (G.mode !== 'play') return; if (++tk % 60 === 0 && !mBusy()) mPlace();
      for (const e of MEV.L) { const n = e._n; if (!n || e._go || e._map !== SC.id || n.march) continue; const d = Math.hypot(H.x - n.x, (H.y - n.y) * 1.6);
        if (e.auto) { if (d < (e.r || 230) && !mBusy()) { e._go = 1; n.face = H.x < n.x ? -1 : 1; try { e.auto(e); } catch (x) { console.warn('mev', e.id, x); } } }
        else if (d < 120 && !mBusy()) G.UI.near = { label: nmOf(e), kind: 'talk', run: () => { if (mBusy()) return; n.face = H.x < n.x ? -1 : 1; e.talk(e); } }; } }; })();

  /* ---------- 百鬼前兆（hkpre1～3）：滑瓢、白霙在處理發狂的同伴 ---------- */
  const NU = t => say('hk_nurarihyon', t), SH = t => say('hk_shirami', t), SH0 = t => say('hk_shirami|白衣的女子', t), NU0 = t => say('hk_nurarihyon|羽織的老人', t), done = k => { F()[k] = 1; G.SAVE.markDirty(); };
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
      talk: () => [nar('（迴廊的柱子底下結了一層薄冰。一個穿白和服的女子蹲著，在看地上的爪痕。）'), SH0('……人類。'), SH0('這附近的妖怪，前幾天還好好的。今天早上，一隻接一隻往斷崖那邊跑，眼睛都是紅的。'), SH0('我一個人追，追不完。')],
      no: () => [SH0('……那我自己去。')], go: () => [SH0('別砍那隻小的。牠是嚇到了，不是壞。')],
      end: () => [nar('（她走過去，用袖子把倒在地上的小妖怪眼睛蓋起來。）'), SH0('……最近發瘋的越來越多。不是牠們想這樣。'), say('soma', '妳是誰？'), SH0('路過的。……謝了。'), nar('（冷風吹過，人就不見了。）')] },
    { k: 2, fk: 'hkpre_s2', u: 'n_hk_shirami', nm: '白衣的女子', meet: 'W_R07_02', ex: 'E07_2', need: () => hd(6) && !!F().hkpre1 && !F().hkpre_s2, waves: [5, 6], elite: ['燒紅的螢火群頭', 'kitsunebi', '亮到看不見自己'],
      talk: () => [nar('（糧庫的門縫裡結著霜。白衣的女子站在米袋堆旁邊。）'), SH0('又是你。'), SH0('竹林裡的螢火妖，昨晚整群亂飛，把一個孩子引進去了。孩子我帶出來了，螢火還在裡面發瘋。')],
      no: () => [SH0('……我在這裡等到天黑。')], go: () => [SH0('螢火別打散。散了，就回不了家。')],
      end: () => [nar('（竹林慢慢暗下來，剩下的螢火一點一點飛回竹葉底下。）'), SH('我叫白霙。……上次沒說。'), say('soma', '發瘋的，到底是怎麼回事？'), SH('不知道。只知道是從下面來的。'), nar('（她用腳尖點了點地。）'), SH('我得回去報告。……我家大人，比我會說話。')] },
    { k: 3, fk: 'hkpre2', u: 'n_hk_nurarihyon', nm: '羽織的老人', meet: 'W_R09_07', ex: 'E09_1', need: () => hd(8) && !F().hkpre2, waves: [5, 5, 4], elite: ['發狂的老狸', 'baketanuki', '剛剛還在倒茶'],
      talk: () => clean([nar('（崖邊茶屋的長凳上，一個穿羽織的老人跟幾隻小妖在喝茶。）'), NU0('喲，年輕人，要不要來一杯？'), NU0('……喝之前，先幫老人家一個忙。峽谷裡的蜘蛛，昨天開始不認人了。我這幾個小的，有親戚在裡面。'),
        F().hkpre_s2 ? NU0('白霙說，神社的劍士不會亂砍。我就厚著臉來問了。') : null]),
      no: () => [NU0('茶我替你留著。')], go: () => [NU0('網別全砍斷。牠們醒了，還得住。')],
      end: () => [NU('我叫滑瓢，帶著一群夜裡走路的傢伙。'), NU('這陣子，好好的妖怪說瘋就瘋。我們在查，還沒查出個所以然。'), NU('回去吧，茶涼了。……下次再喝。')] },
    { k: 4, fk: 'hkpre_n2', u: 'n_hk_nurarihyon', nm: '滑瓢', meet: 'W_R10_01', ex: 'E10_1', need: () => hd(9) && !!F().hkpre2 && !F().hkpre_n2, waves: [5, 6, 5], elite: ['敲石的大海坊主', 'umibozu', '一直往下敲'],
      talk: () => [nar('（碼頭邊，滑瓢蹲著看退潮後的岩洞，手裡還端著茶碗。）'), NU('又見面了。……上次的茶，你還欠我一杯。'), NU('海蝕洞裡，有東西晚上在敲石頭。漁夫說是浪，我說不是。')],
      no: () => [NU('那我再喝一碗等你。')], go: () => [NU('聽。……不是浪聲。')],
      end: () => [nar('（洞底的石頭上，留著一圈一圈的裂紋，像是從下面被頂上來的。）'), NU('……往下的。都是往下的。'),
        ...(F().hkpre1 ? [nar('（白霙從洞口走進來。）'), SH('大人，海邊那邊，我們的人說晚上又聽到了。'), NU('知道了。……蒼真，這是我的副將。你們見過了吧。')] : [NU('我有個副將在海邊守著。下次介紹給你。')]),
        say('soma', '海邊在守什麼？'), NU('現在說，你也聽不懂。……時候到了，我會來找你。')] },
    { k: 5, fk: 'hkpre_j', u: 'n_hk_nurarihyon', nm: '滑瓢', two: 1, meet: 'W_R11_02', ex: 'E11_1', need: () => hd(10) && !!F().hkpre_n2 && !F().hkpre_j, waves: [6, 6, 5], elite: ['從地底爬上來的東西', 'skelred', '認不得自己是誰'],
      talk: () => [nar('（崖徑上，滑瓢和白霙站在路邊。遠處的岩窟口冒著黑霧。）'), NU('蒼真。來得正好。'), SH('岩窟裡的妖怪，全瘋了。一隻都沒剩。'), NU('這次，我們兩個也一起進去。')],
      no: () => [SH('……別太久。')], go: () => [NU('白霙，左邊。蒼真，前面交給你。')],
      end: () => [nar('（黑霧散了。岩窟最深處的地上，有一道很長的裂縫，裡面很暗，聽得到很低的聲音，像有東西在喘氣。）'), SH('……又近了一點。'), NU('蒼真，等你手上的事做完——'),
        NU('我們的隊伍，要借你們的路走一趟。到時候，會有人去找你。'), nar('（兩人往黑霧散去的方向走了。）')] }];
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
          MEV.say(clean([F().hkpre_j ? NU('說好的，來借路了。') : F().hkpre2 ? NU('這位是白霙，我的副將。') : NU('我叫滑瓢。這位是白霙，我的副將。'), NU('過幾天，我們的隊伍要借路，經過你們那個水車聚落。'), NU('隊伍一長，就怕又混進發瘋的。到時候，可以幫個忙嗎？'),
            SH('……我會先去跟村子裡的人打招呼，別讓他們嚇到。'), say('soma', '好。')]), () => { done('hkpre3'); MEV.bye(e._n, 1); MEV.bye(e._sh, 1); e._n = e._sh = null; }))); } });

})();
