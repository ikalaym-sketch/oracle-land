/* ==========================================================================
 * 檔案    : js/345_dragon_boss.js
 * 版本    : r3.746.0  (2026-12-14)　新增：百鬼夜行・龍篇第二批——八岐分身（赫灼／沙霧）、腐化巨龍人形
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
  const lv = () => Math.max((SC.def && SC.def.lv) || 1, (G.RPG && G.RPG.d().lv) || 1);
  const unit = e => G.enemyUnit(e.type);
  const durMs = (e, n) => { const u = unit(e), r = u && u.act[n]; return r ? A.dur(r) : 600; };
  const hitMs = (e, n, i) => { const u = unit(e), r = u && u.act[n]; return (r && r.hitMs && r.hitMs[i || 0]) || durMs(e, n) * 0.45; };

  /* ---------- 生成 ---------- */
  function mk(type, x, y, o) { const e = G.spawnOni(x, y, 0, lv(), type); if (!e) return null;
    Object.assign(e, { elite: null, _pal: null, hkb: 1, name: o.name,   /* 生成時別的模組可能隨機加成菁英（氣焰、血條）：頭目不要 */ stun: 1e9, delay: 0, alpha: 1, noLoot: 1, noDrop: 1, noExp: 1, _nobar: 1, hp: o.hp, hpMax: o.hp, atk: o.atk, floor: Math.round(o.hp * (o.floor || 0)),
      face: sgn(H.x - x), bs: { ph: 'idle', t: 0, cd: 90, mv: null, rage: 0 }, r0: o.r, ratio: o.r, sp: 1 });
    if (G.LVS && G.LVS.def) e.def = G.LVS.def(lv()); return e; }
  /* 不會被打死（撤退戰／戰敗演出）：跟 205 骨堆同一招，扣血前先墊高，扣完夾在下限 */
  (function hkDm() { if (!G.damageOni) return setTimeout(hkDm, 60); const d0 = G.damageOni; G.damageOni = function (e) { if (!e || !e.hkb || e.st === 'dead') return d0.apply(this, arguments);
      if (e.bs && e.bs.armor > 0) { const h0 = e.hp; e.hp += 1e9; let r; try { r = d0.apply(this, arguments); } finally { e.hp -= 1e9; } const lost = h0 - e.hp; e.hp = h0 - lost * 0.3; e.bs.armor -= lost; if (e.bs.armor <= 0) armorBreak(e); if (e.hp < e.floor) e.hp = e.floor; return r; }
      const vk = e.bs && e.bs.vulT > G.t ? 1.5 : 1, h0 = e.hp; e.hp += 1e9; let r; try { r = d0.apply(this, arguments); } finally { e.hp -= 1e9; } if (vk > 1) e.hp = h0 - (h0 - e.hp) * vk;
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
  const shake = n => { SC.shake = Math.max(SC.shake || 0, n); };
  /* 蛇頭（交接 1024×512，圖集 hkfx）：掛在施放者身上畫（身前） */
  function snake(e, name, dir, k) { const u = G.enemyUnit('hkfx'); if (!u || !u.fx || !u.fx[name] || !Y()) return; const s = (e._sc || 0.4) * 1.67 * (k || 1), x = e.x + dir * 23 * (e._sc || 0.4), y = e.y - 147 * (e._sc || 0.4);
    Y().FXL.push({ e, u, r: u.fx[name], x, y, t: 0, sc: s, flip: dir < 0, at: null, body: 1, life: Math.ceil(A.dur(u.fx[name]) / TK), loop: 0, a: 1 }); }
  /* 毒區 */
  const PZ = [];
  function pzStep() { for (let i = PZ.length - 1; i >= 0; i--) { const z = PZ[i]; z.t++; if (z.t % 30 === 15 && inCirc(z.x, z.y, z.r)) { if (G.hurtHero(z.e.atk * 0.22, z.x) && G.HDEB) G.HDEB.set('poison', 60); } if (z.t % 40 === 1) efx(z.e, 'rot_mist', z.x + rnd(-1, 1) * K(z.y) * z.r * 0.6, z.y, { g: 1 }, 50); if (z.t > z.life) PZ.splice(i, 1); } }

  /* ======================= 八岐分身 ======================= */
  const TW = {
    kakushaku: { n: '赫灼', moves: ['rope', 'rope', 'thunder', 'firehead'] },
    sagiri: { n: '沙霧', moves: ['rope', 'rope', 'wave', 'mist', 'waterhead'] } };
  function rope(e, then) { const seq = ['atk1', 'atk2', 'atk3'], n = e.bs.rage ? 3 : 1 + ((Math.random() * 3) | 0); let i = 0;
    const one = () => { const a = seq[i], k = K(e.y); e.face = sgn(H.x - e.x); tLane(e, e.x, e.y, e.x + e.face * k * 1.6, e.y, k * 0.6, Math.round(hitMs(e, a) / TK));
      play(e, a, [{ ms: hitMs(e, a), fn: () => { const big = a === 'atk3'; if (inFront(e, 1.7, 0.9) && hitHero(e, big ? 1.0 : 0.65, big ? 1.6 : 0.6, big ? 0.5 : 0)) efx(e, e.tw === 'kakushaku' ? 'blast' : 'landing_splash', H.x, H.y - k * 0.4, {}, 40); if (big) shake(4); } }],
        { then: () => { i++; if (i < n) one(); else then(); } }); }; one(); }
  function thunder(e, then) { const k = K(e.y), pts = [[H.x, H.y], [H.x + rnd(0.8, 1.4) * k, H.y + rnd(-0.3, 0.3) * k], [H.x - rnd(0.8, 1.4) * k, H.y + rnd(-0.3, 0.3) * k]];
    if (e.bs.rage) pts.push([H.x + rnd(-2, 2) * k, H.y + rnd(-0.4, 0.4) * k]); e.face = sgn(H.x - e.x);
    for (const p of pts) tCirc(e, p[0], p[1], K(p[1]) * 0.7, 27);
    play(e, 'skill1', [{ ms: 290, fn: () => { for (const p of pts) ufx(e, 'thunder', p[0], p[1], { g: 1, k: 1.15 }); } },
      { ms: 450, fn: () => { let hit = 0; for (const p of pts) if (!hit && inCirc(p[0], p[1], 0.7)) hit = hitHero(e, 1.1, 0.8, 0.4); shake(5); for (const p of pts) efx(e, 'lightning_strike', p[0], p[1], { g: 1 }, 40); } }], { then }); }
  function firehead(e, then) { const k = K(e.y); e.face = sgn(H.x - e.x); const L = 4.2 * k * (e.bs.rage ? 1.15 : 1), x1 = e.x + e.face * L;
    tLane(e, e.x, e.y, x1, e.y, k * 0.9, 32);
    play(e, 'skill2', [{ ms: 100, fn: () => snake(e, 'fx_snake_fire', e.face, e.bs.rage ? 1.15 : 1) }, { ms: 540, fn: () => { if (inLane(e.x, e.y, x1, e.y, k * 0.9)) hitHero(e, 1.6, 2.6, 0.8); shake(6); efx(e, 'eruption', x1 - e.face * k * 0.6, e.y, { g: 1 }, 50); } }], { then }); }
  function wave(e, then) { const k = K(e.y); e.face = sgn(H.x - e.x); const L = 5 * k, x1 = e.x + e.face * L; tLane(e, e.x, e.y, x1, e.y, k * 0.8, 27);
    play(e, 'skill1', [{ ms: 450, fn: () => { const it = ufx(e, 'water_wave', e.x + e.face * k * 0.8, e.y, { g: 1, k: 1.1 }); if (it) { const x0 = it.x; it.at = () => [x0 + e.face * Math.min(1, it.t / 40) * L * 0.8, it.y]; } } },
      { ms: 620, fn: () => { if (inLane(e.x, e.y, x1, e.y, k * 0.8)) { hitHero(e, 1.1, 1.8, 0.3); efx(e, 'landing_splash', H.x, H.y, { g: 1 }, 40); } } }], { then }); }
  function mist(e, then) { const k = K(e.y), r = e.bs.rage ? 1.7 : 1.35; tCirc(e, e.x, e.y, k * r, 20);
    play(e, 'skill2', [{ ms: 330, fn: () => { ufx(e, 'mist_ring', e.x, e.y, { g: 1, k: r / 1.35 }); if (inCirc(e.x, e.y, r)) hitHero(e, 0.6, 1.2); PZ.push({ e, x: e.x, y: e.y, r, t: 0, life: 240 }); } }], { then }); }
  function waterhead(e, then) { const k = K(e.y); e.face = sgn(H.x - e.x); const L = 4.5 * k * (e.bs.rage ? 1.15 : 1), x1 = e.x + e.face * L; tLane(e, e.x, e.y, x1, e.y, k * 0.75, 32);
    play(e, 'skill3', [{ ms: 100, fn: () => snake(e, 'fx_snake_water', e.face, e.bs.rage ? 1.15 : 1) }, { ms: 540, fn: () => { if (inLane(e.x, e.y, x1, e.y, k * 0.75)) hitHero(e, 1.5, 2.2, 0.5); shake(5); } }], { then }); }
  const TM = { rope, thunder, firehead, wave, mist, waterhead };
  function rageUp(e) { const R = e.bs; R.rage = 1; const an = e.tw === 'kakushaku' ? 'skill3' : 'rage';
    play(e, an, [{ ms: 485, fn: () => { e.type = 'hkb_' + e.tw + '_r'; e._ysk = undefined; shake(6); efx(e, e.tw === 'kakushaku' ? 'fire_burst' : 'dark_wave', e.x, e.y, { g: 1 }, 50); } }], { then: () => { e.sp = 1.15; } }); }
  function twinStep(e, D) { const R = e.bs; R.t++; e.stun = 1e9; e.kb = 0; e.alpha = 1; if (runMv(e)) return;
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
    if (C.t === 84) { if (inLane(...C.l1, k * 0.7) || inLane(...C.l2, k * 0.7)) hitHero(a, 2.0, 3, 1); shake(9); efx(a, 'eruption', C.cx, C.y, { g: 1 }, 60); }
    if (C.t > 120) { D.combo = null; for (const e of D.list) { e.bs.cd = 80; } } else for (const e of D.list) runMv(e); }
  DRB.twins = function (o) { if (DRB.on) return; const L = lv(), B = G.BAL, base = (B ? B.bossHP(L, 'ch') : 1e6) * 0.5 * (o.hpK || 1), atk = B ? B.bossAtk(L, 'ch') : 500, k = K(H.y);
    const types = ['hkb_kakushaku', 'hkb_sagiri', 'hkfx']; return G.QST.load(types).then(() => {   /* 暴走圖集等血量快到才載（省顯示卡記憶體） */
      const xa = Math.min(SC.def.w - 150, H.x + 3.2 * k), list = [];
      for (const [tw, dy] of [['kakushaku', -0.45], ['sagiri', 0.45]]) { const e = mk('hkb_' + tw, xa + (tw === 'sagiri' ? 0.8 * k : 0), H.y + dy * k, { name: TW[tw].n, hp: Math.round(base), atk: Math.round(atk * (tw === 'kakushaku' ? 1.05 : 0.95)), r: tw === 'kakushaku' ? 1.047 : 0.982, floor: o.floor }); if (e) { e.tw = tw; e.bs.cd = 60 + list.length * 40; list.push(e); } }
      DRB.on = { kind: 'twins', list, o, t: 0, allowRage: o.rage !== false, comboCd: 900 }; return DRB.on; }); };
  /* ======================= 腐化巨龍・人形 ======================= */
  function armorBreak(e) { const R = e.bs; R.armor = 0; R.mv = null; play(e, 'armor_break', [{ ms: 200, fn: () => { ufx(e, 'armor_shards', e.x, e.y - 152 * (e._sc || 0.4), { k: 1 }); shake(6); efx(e, 'stone_crack', e.x, e.y, { g: 1 }, 50); } }], { then: () => { R.vulT = G.t + 180; R.cd = 150; } }); G.UI.toast('岩甲碎了'); }
  const IW = {
    claw(e, then) { const seq = ['atk1', 'atk2', 'atk3']; let i = 0; const one = () => { const a = seq[i], k = K(e.y); e.face = sgn(H.x - e.x); const big = a === 'atk3';
        if (big) tCirc(e, e.x + e.face * k * 1.0, e.y, k * 1.6, Math.round(hitMs(e, a) / TK)); else tLane(e, e.x, e.y, e.x + e.face * k * 2, e.y, k * 0.8, Math.round(hitMs(e, a) / TK));
        play(e, a, [{ ms: hitMs(e, a), fn: () => { if (big) { if (inCirc(e.x + e.face * k, e.y, 1.6)) hitHero(e, 1.3, 2.4, 0.9); shake(8); efx(e, 'stomp', e.x + e.face * k, e.y, { g: 1 }, 60); }
          else if (inFront(e, 2.1, 1.0) && hitHero(e, 0.8, a === 'atk2' ? 0.6 : 1.2, a === 'atk2' ? 0.7 : 0)) efx(e, 'bone_crush', H.x, H.y - k * 0.4, {}, 40); } }], { then: () => { i++; if (i < 3 && (i < 2 || Math.random() < 0.8)) one(); else then(); } }); }; one(); },
    spear(e, then) { const k = K(e.y); e.face = sgn(H.x - e.x); const n = 6, sx = e.x + e.face * k * 0.9, step = k * 0.85, x1 = sx + e.face * step * (n - 1); tLane(e, sx, e.y, x1, e.y, k * 0.7, 36);
      play(e, 'skill1', [{ ms: 600, fn: () => { for (let j = 0; j < n; j++) { const x = sx + e.face * step * j; if (!SC.walkable(x, e.y)) break; setTimeout(() => { if (!DRB.on) return; ufx(e, 'rock_pillar', x, e.y, { g: 1, k: 0.91 }); efx(e, 'stone_crack', x, e.y, { g: 1 }, 40); if (Math.abs(H.x - x) < step * 0.6 && Math.abs(H.y - e.y) < k * 0.4) hitHero(e, 0.9, 0.6, 1.0); shake(3); }, j * 90); } } }], { then }); },
    roar(e, then) { const k = K(e.y); e.face = sgn(H.x - e.x); DRB.eyeGlow = G.t + 50; tCirc(e, e.x, e.y, k * 6, 26);
      play(e, 'skill2', [{ ms: 440, fn: () => { const it = ufx(e, 'roar', e.x + e.face * k * 0.5, e.y - k * 1.0, { k: 0.66 }); if (it) { const x0 = it.x, y0 = it.y; it.at = () => [x0 + e.face * it.t * TK * 0.12 * (e._sc || 0.4) * 2, y0 - it.t * TK * 0.04 * (e._sc || 0.4)]; } shake(7);
        hitHero(e, 0.45, 1.6, 0.3); } }], { then }); },
    armor(e, then) { play(e, 'skill3', [{ ms: 400, fn: () => { e.bs.armor = e.hpMax * 0.08; efx(e, 'stone_skin', e.x, e.y, {}, 60); } }], { then }); } };
  function iwStep(e, D) { const R = e.bs; R.t++; e.stun = 1e9; e.kb = 0; e.alpha = 1; if (runMv(e)) return; const k = K(e.y), dx = H.x - e.x, d = Math.hypot(dx, (H.y - e.y) * 1.5); e.face = sgn(dx);
    if (--R.cd > 0) { if (d > k * 1.6) { const sp = 1.7 * S(e.y), nx = e.x + dx / d * sp, ny = e.y + (H.y - e.y) / d * sp; if (SC.walkable(nx, ny)) { e.x = nx; e.y = ny; } if (!e._an || e._an.n !== 'walk') e._an = { n: 'walk', t0: G.t, u: G.t + 1e6 }; } else if (!e._an || e._an.n !== 'idle') e._an = { n: 'idle', t0: G.t, u: G.t + 1e6 }; return; }
    const W = d < k * 2.2 ? ['claw', 'claw', 'roar', 'spear'] : ['spear', 'roar', 'spear']; if (!R.armor && !(R.vulT > G.t) && e.hp < e.hpMax * 0.8 && Math.random() < 0.25) W.push('armor', 'armor');
    IW[pick(W)](e, () => { R.cd = Math.round(rnd(45, 80)); }); }
  DRB.iwamori = function (o) { if (DRB.on) return; const L = lv(), B = G.BAL, hp = (B ? B.bossHP(L, 'gd') : 1e6) * 0.5 * (o.hpK || 1), atk = B ? B.bossAtk(L, 'gd') : 600, k = K(H.y);
    return G.QST.load(['hkb_iwamori']).then(() => { const e = mk('hkb_iwamori', o.x || Math.min(SC.def.w - 150, H.x + 3 * k), o.y || H.y, { name: '腐化巨龍', hp: Math.round(hp), atk: Math.round(atk), r: 1.47, floor: o.floor === undefined ? 0.001 : o.floor });
      if (e) e.bs.cd = 70; DRB.on = { kind: 'iwamori', list: e ? [e] : [], o, t: 0 }; return DRB.on; }); };

  /* ======================= 共通：每格、結束、血條 ======================= */
  DRB.end = function (r) { const D = DRB.on; if (!D) return; DRB.on = null; PZ.length = 0; for (const e of D.list) { e.bs.mv = null; e._an = { n: 'idle', t0: G.t, u: G.t + 1e6 }; } if (D.o.onEnd) D.o.onEnd(r, D); };
  function step() { const D = DRB.on; if (!D) return; if (G.mode !== 'play' || (G.DLG && G.DLG.active()) || SC.trans) return; if (SC.id !== D.o.map) { DRB.on = null; PZ.length = 0; return; } D.t++; pzStep();
    if (D.lost) { DRB.end('lose'); return; } if (D.pause) { for (const e of D.list) { e.stun = 1e9; e.kb = 0; e.alpha = 1; } return; }
    if (D.kind === 'twins') { if (D.combo) comboStep(D); else { for (const e of D.list) twinStep(e, D); if (--D.comboCd <= 0 && D.list.length === 2 && D.list.every(e => e.hp < e.hpMax * 0.5 && !e.bs.mv)) comboStart(D); }
      if (D.list.some(e => e.hp <= e.floor)) DRB.end('floor'); }
    else if (D.kind === 'iwamori') { const e = D.list[0]; if (!e) return DRB.end('none'); iwStep(e, D); if (e.hp <= e.floor) DRB.end('floor'); } }
  (function hkS() { if (!G.STORY || !G.STORY.step) return setTimeout(hkS, 60); const s0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { s0(); try { step(); } catch (x) { console.warn('drb', x); } }; })();
  function bar(x, y, w, e, col) { const c = G.ctx, p = Math.max(0, e.hp / e.hpMax), f = e.floor / e.hpMax; c.fillStyle = 'rgba(10,8,14,.78)'; G.rr(x - 6, y - 4, w + 12, 28, 8); c.fill();
    G.txt(e.name + (e.bs.rage ? '・暴走' : '') + (e.bs.armor > 0 ? '・岩甲' : ''), x, y + 6, 11, '#f1e3c2', 'left', G.FONT, 800);
    c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(x, y + 14, w, 6); c.fillStyle = col; c.fillRect(x, y + 14, w * p, 6); if (f > 0.01) { c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x + w * f - 1, y + 12, 2, 10); } }
  (function hkU() { if (!G.UI || !G.UI.draw) return setTimeout(hkU, 60); const u0 = G.UI.draw; G.UI.draw = function () { u0.apply(this, arguments); const D = DRB.on; if (!D || G.mode !== 'play') return;
      try { const t = 40 + (G.SAFE ? G.SAFE.t : 0), n = D.list.length, w = n > 1 ? 190 : 300, gap = 16, x0 = (G.LW - (w * n + gap * (n - 1))) / 2;
        D.list.forEach((e, i) => bar(x0 + i * (w + gap), t, w, e, e.tw === 'sagiri' ? '#4fa3c9' : e.tw === 'kakushaku' ? '#d2553a' : '#9b6ad6')); } catch (x) {} }; })();
  /* ======================= 協戰 ======================= */
  DRB.ally = function (u, name, hk, o) { const M = G.MALLY; if (!M) return null; o = o || {}; const L = lv(), seq = o.seq || ['atk1', 'atk2', 'atk3', 'skill1'], fxn = o.fx || 'cross_cut';
    const s = M.spawn({ map: SC.id, x: o.x || H.x - 60, y: o.y || H.y + 20, u, lv: L, hpK: 6, atkK: o.atkK || 2.2, leash: HH() * 12, name, hk, cl: { idle: 'idle', walk: 'run', attack: seq[0], hurt: 'hurt' },
      hfx: (s, e, k) => { efx(e, fxn, e.x, e.y - k * 0.45, {}, 40); s.cl.attack = seq[(seq.indexOf(s.cl.attack) + 1) % seq.length]; } }); return s; };
  /* 頭目戰中不會真的倒下：剩 1 血＝這場輸了（可以再來） */
  (function hkH() { if (!G.hurtHero) return setTimeout(hkH, 60); const h0 = G.hurtHero; G.hurtHero = function () { const r = h0.apply(this, arguments); const D = DRB.on; if (D && H.hp <= 0) { H.hp = 1; H.inv = 120; D.lost = 1; } return r; }; })();
  (function hkE() { if (!G.STORY || !G.STORY.onEnter) return setTimeout(hkE, 60); const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function () { DRB.on = null; PZ.length = 0; return en0.apply(this, arguments); }; })();
})();
