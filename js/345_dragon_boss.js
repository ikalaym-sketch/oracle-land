/* ==========================================================================
 * 檔案    : js/345_dragon_boss.js
 * 版本    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.839.0  (2026-12-25)　天下爭霸：合戰高潮（突入、擊破、總攻、潰逃）與電腦指揮、士氣與城牆調整、戰前戰術；玩測報告修正；浪人來訪、具申提案人輪替；探索戰報、盟約到期、委任保留金；本丸升級鷹架
 * 舊版    : r3.838.0  (2026-12-24)　劇情模式特效全面換新：頭目 98、劍豪對決、龍篇、夥伴 8、一般妖怪改用天下爭霸同一套特效；裝備技 29 招照說明修正效果並換新特效；裝備技頁補說明、圖示、強度
 * 舊版    : r3.832.0  (2026-12-23)　戰鬥成長改制（裝備點數、會心、修練、武技係數）；白丸護衛改頭目減傷；困難以上舊章節敵人跟上主角等級；傷害數字重新設計；圖鑑補齊外傳與守護之龍；四套舊外觀換 400px
 * 舊版    : r3.828.0  (2026-12-22)　劇情模式水墨：頭目血條全部統一（本傳、外傳、終章、野外頭目、劍豪、龍篇），任務條、提示字、路人說話泡泡換新；修正外傳與終章頭目血條誤用多隻頭目的小字版；窄螢幕血條不再被小地圖蓋住
 * 舊版    : r3.747.0  (2026-12-14)　全頭目「震開」（防連續近身，既有粒子招式）；分身決戰（倒下／暴走吸收／復活）；腐化巨龍龍形態（吐息、岩爪、落石、換邊、淵音介入）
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
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC, H = G.H, A = G.ANIM, TK = 1000 / 60, HH = () => G.HERO_H, S = y => SC.depth(y), K = y => HH() * S(y);
  const rnd = (a, b) => a + Math.random() * (b - a), pick = L => L[(Math.random() * L.length) | 0], sgn = v => v < 0 ? -1 : 1;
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
  (function hkDm() { if (!G.damageOni) return setTimeout(hkDm, 60); const d0 = G.damageOni; G.damageOni = function (e) { if (!e || !e.hkb || e.st === 'dead') return d0.apply(this, arguments);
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
  const DV = (e, fn, o) => { const M = G.MFX, D = DRB.on; if (!M || !M.on || !e) return false; const k = e.type === 'hk_proxy' ? 'dragon' : e.tw ? 'twins' : 'iwamori', id = 'drg:' + k; if (!M.on(id)) { if (!M.on(id, 1)) M.need(id, DT[k]); if (!M.use(id)) return false; } const f = fn && DT[k][fn]; if (!f) return false; M.run(e, 2, f, o || {}); return true; };
  const LDW = (types, k) => { const M = G.MFX; if (!M || !M.wait) return G.QST.load(types); if (!M.on('drg:' + k, 1)) M.need('drg:' + k, DT[k]); return Promise.all([G.QST.load(types), M.wait('drg:' + k)]); };   /* 圖集和特效圖都到齊才開打 */
  const shake = n => { SC.shake = Math.max(SC.shake || 0, n); };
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
  (function regP() { if (!G.ENEMY_IDX) return setTimeout(regP, 200); G.ENEMY_IDX.hk_proxy = { pages: ['ob_hkc.webp'], vm: 20, v2: 1, ps: 0.5, act: { idle: { loop: true, f: [[1800, 880, 20, 20, 10, 20, 1000, 0]] } } };
    for (const a of ['walk', 'attack', 'hit', 'death']) G.ENEMY_IDX.hk_proxy.act[a] = G.ENEMY_IDX.hk_proxy.act.idle; })();
  const DU = () => G.enemyUnit('hkb_dragon');
  function dPlay(D, part, an) { D[part] = { an, t0: G.t, vis: 1 }; }
  function dMs(D, part) { return (G.t - D[part].t0) * TK; }
  function dDur(an) { const u = DU(), r = u && u.act[an]; return r ? A.dur(r) : 800; }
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
  (function hkS() { if (!G.STORY || !G.STORY.step) return setTimeout(hkS, 60); const s0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { s0(); try { step(); } catch (x) { console.warn('drb', x); } }; })();
  function bar(x, y, w, e) { const p = Math.max(0, e.hp / e.hpMax), f = e.floor / e.hpMax;   /* 跟頭目同一種血條 */
    G.SUMI.card(x, y, w, { bare: 1, n: e.name + (e.bs.rage ? '・暴走' : '') + (e.bs.armor > 0 ? '・岩甲' : ''), r: Math.round(p * 100) + '%', v: p, marks: f > 0.01 ? [[f]] : [] }); }
  (function hkU() { if (!G.UI || !G.UI.draw) return setTimeout(hkU, 60); const u0 = G.UI.draw; G.UI.draw = function () { u0.apply(this, arguments); const D = DRB.on; if (!D || D.ended || G.mode !== 'play') return;
      try { const n = D.list.length, bb = G.UI.bossBar(), t = bb.y, gap = 14, w = (bb.w - 20 - gap * (n - 1)) / Math.max(1, n), x0 = bb.x + 10; if (n) G.SUMI.both(bb.x - 12, t - 4, bb.w + 24, G.SUMI.cardH() + 8, 24);
        D.list.forEach((e, i) => bar(x0 + i * (w + gap), t, w, e)); G.SUMI.hold(t + G.SUMI.cardH() + 8); } catch (x) {} }; })();
  (function hkDD() { if (!G.drawLoot) return setTimeout(hkDD, 60); const d0 = G.drawLoot; G.drawLoot = function () { try { dragonDraw(); } catch (x) {} return d0.apply(this, arguments); }; })();
  /* ======================= 協戰 ======================= */
  DRB.ally = function (u, name, hk, o) { const M = G.MALLY; if (!M) return null; o = o || {}; const L = lv(), seq = o.seq || ['atk1', 'atk2', 'atk3', 'skill1'], fxn = o.fx || 'cross_cut';
    const s = M.spawn({ map: SC.id, x: o.x || H.x - 60, y: o.y || H.y + 20, u, lv: L, hpK: 6, atkK: o.atkK || 2.2, leash: HH() * 12, name, hk, cl: { idle: 'idle', walk: 'run', attack: seq[0], hurt: 'hurt' },
      hfx: (s, e, k) => { efx(e, fxn, e.x, e.y - k * 0.45, {}, 40); s.cl.attack = seq[(seq.indexOf(s.cl.attack) + 1) % seq.length]; } }); return s; };
  /* 頭目戰中不會真的倒下：剩 1 血＝這場輸了（可以再來） */
  (function hkH() { if (!G.hurtHero) return setTimeout(hkH, 60); const h0 = G.hurtHero; G.hurtHero = function () { const r = h0.apply(this, arguments); const D = DRB.on; if (D && H.hp <= 0) { H.hp = 1; H.inv = 120; D.lost = 1; } return r; }; })();
  (function hkE() { if (!G.STORY || !G.STORY.onEnter) return setTimeout(hkE, 60); const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function () { DRB.on = null; PZ.length = 0; return en0.apply(this, arguments); }; })();
})();
