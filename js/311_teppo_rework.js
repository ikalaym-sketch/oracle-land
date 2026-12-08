/* ==========================================================================
 * 檔案    : js/311_teppo_rework.js
 * 版本    : r3.541.0  (2026-12-06)　召喚物與分身會打訓練場叫出來的怪
 * 舊版    : r3.539.0  (2026-12-06)　召喚鐵炮隊改合戰鐵砲足輕圖；足輕與金戒指分身對齊判定寬度，子彈不再打空
 * 舊版    : r3.536.0  (2026-12-06)　薙刀普攻去舊特效、千本櫻花瓣分散、分身防卡走、和弓平行箭前移
 * 舊版    : r3.535.0  (2026-12-06)　和弓/鐵炮不斜射、舊特效不再疊、鐵炮12招重做
 * 舊版    : r3.534.0  (2026-12-08)　新增：鐵炮重整（技）——早合連射改「鐵砲足輕」召喚、大筒改常駐大砲
 * 說明    : ・鐵砲足輕（skill_rensha）：召喚鐵砲足輕（外觀同主角），原地朝同一橫線上的敵人水平射擊（不斜射），持續 30 秒，會被敵人攻擊。
 *             能力（攻擊／血量）＝主角 20%；Lv3 50%；Lv5 可自由移動追敵；Lv7 多 2 名；Lv10 80%。重放時舊的足輕先撤掉。
 *           ・大筒（skill_sogeki）：身後召喚大砲停留 10 秒、血量 300、可被攻擊，期間持續朝最近的敵人開砲。
 *             Lv3 開砲間隔縮短；Lv5 每第 4 發巨爆；Lv7 血量 +50%；Lv10 每次開砲兩發。
 *           ・槍口／子彈效果與主角普攻同一套（G.SLASHFX.gFire／gShot），爆炸沿用原本大筒的爆炸。
 *           ・被攻擊：單位放在 G.NPC，敵人選目標經 PARTY.targetOf（附近 300px 內優先打召喚物），受傷經 PARTY.hurt。
 * 依賴    : 117_teppo（G.TPFX、G.TPRW 略過）、304_slashfx（gFire／gShot）、49_party（targetOf／hurt）、03_actors（drawHero／drawNpc）
 * ========================================================================== */
'use strict';
(function () {
  const H = G.H, SC = G.SC, A = G.ANIM, HH = () => G.HERO_H, S = y => SC.depth(y), TK = 1000 / 60, TAU = Math.PI * 2;
  const rnd = (a, b) => a + Math.random() * (b - a);
  G.TPRW = new Set(['skill_rensha', 'skill_sogeki']);
  const SKT = {
    skill_rensha: ['召喚鐵炮隊', '召喚一名鐵砲足輕（主角 20% 能力）30 秒，原地上下移動對準敵人射擊，會被敵人攻擊', '足輕能力 50%', '足輕可自由移動追擊敵人', '足輕多 2 名', '足輕能力 80%'],
    skill_sogeki: ['大筒', '身後召喚大砲停留 10 秒（血量 300，會被敵人攻擊），期間持續朝敵人開砲', '開砲間隔縮短', '每第 4 發巨爆', '大砲血量 +50%', '每次開砲兩發'] };
  const UN = [];   // 場上的足輕＋大砲
  const Q = []; let fr = 0; const later = (n, f) => Q.push([fr + Math.max(1, n | 0), f]);
  const foes = () => G.E.filter(e => e && e.st !== 'dead' && e.hp > 0 && !e.ally && (e.delay || 0) <= 0 && e.alpha !== 0);   /* r3.541：訓練場叫出來的怪（e.train）也要打 */
  const nearFoe = (x, y, R) => { let b = null, bd = R; for (const e of foes()) { const d = Math.hypot(e.x - x, (e.y - y) * 1.4); if (d < bd) { bd = d; b = e; } } return b; };
  const isT = () => G.WPN.curId && G.WPN.curId() === 'teppo';
  const SF = () => G.SLASHFX && G.SLASHFX.ready && G.SLASHFX.ready() ? G.SLASHFX : null;
  const LV = c => (c.a.mvx && c.a.mvx.lv) || 1, RL = c => Math.max(6, Math.round(c.a.T * 0.35));
  function kill(u, quiet) { const i = UN.indexOf(u); if (i < 0) return; UN.splice(i, 1); G.NPC = G.NPC.filter(n => n !== u);
    if (!quiet) { const k = HH() * S(u.y); if (u.cannon && G.TPFX) G.TPFX.boom(u.x, u.y, 1.2, 'heavy'); else if (G.VX.smoke) G.VX.smoke({ x: u.x, y: u.y, z: 0.4 * k, n: 4, r: 0.3, life: 50, a: 0.5, col: '120,112,104' }); } }
  const clear = kind => { for (const u of UN.slice()) if (u[kind]) kill(u, 1); };
  /* ---------- 鐵砲足輕 ---------- */
  /* r3.539：鐵砲隊改用合戰鐵砲足輕（ashigun）的圖；只打同一橫線（子彈判定寬度內）的敵人，會先上下移動對齊 */
  const GUN = 'ashigun', GU = () => G.enemyUnit && G.enemyUnit(GUN), uRec = n => { const un = GU(); return un && un.act && un.act[n]; };
  const durT = r => r ? Math.max(8, Math.round(A.dur(r) / TK)) : 30;
  const laneOf = (u, e) => 15 * S(u.y) * Math.max(0.8, e.ratio || 1);   /* 比子彈判定（22×景深×體型）略窄，確保打得到 */
  function spawnGunner(c, lv) { clear('gunner'); if (!GU() && G.ASSET && G.ASSET.enemies) G.ASSET.enemies([GUN]);
    const pct = lv >= 10 ? 0.8 : lv >= 3 ? 0.5 : 0.2, n = lv >= 7 ? 3 : 1, k = HH() * S(H.y), hp = Math.max(10, Math.round((H.hpMax || 100) * pct));
    const pts = n === 1 ? [[0.6, -0.8]] : [[0.6, -0.9], [1.2, 0.9], [-0.7, -0.4]];
    for (const [dx, dy] of pts) { const x0 = H.x + H.face * dx * k, y0 = H.y + dy * k * 0.9, q = (SC.snap && SC.snap(x0, y0, 'walk', 80)) || [H.x, H.y];
      const u = { gunner: 1, tpUnit: 1, st: 'decoy', name: '', x: q[0], y: q[1], face: H.face, t: 0, life: 1800, hp, hpMax: hp, pct, move: lv >= 5, cst: 'idle', ms: 0, act: null, at: 0, wait: 20 + UN.length * 9, tg: null, hurtT: 0, stk: 0, ph: Math.random() * 1000 };
      UN.push(u); G.NPC.push(u); if (G.VX.smoke) G.VX.smoke({ x: u.x, y: u.y, z: 0.3 * k, n: 5, r: 0.3, life: 40, a: 0.55, col: '150,142,135' }); } }
  function gunFire(u) { const t = u.tg, k = HH() * S(u.y); if (!t) return; const sf = SF(), mx = u.x + u.face * k * 0.55, z = k * 0.52;
    const dmg = e => { G.damageOni(e, u.pct, false, false, { rune: 1, clone: 1 }); };
    if (sf) { sf.gFire(mx, u.y - z, u.face, 0); sf.gShot(mx, u.y, z, u.face, 0, { spd: 0.85, range: 9, onHit: dmg }); }
    else G.VX.shot({ k: 'bullet', x: mx, y: u.y, z, vx: u.face * k * 0.75, vy: 0, range: k * 9, pierce: 1, col: '255,230,190', onHit: dmg });
    if (G.SFX) G.SFX.play('gun', { x: mx, g: 0.5, gap: 0.05 }); }
  function walk(u, tx, ty, sp0) { const dx = tx - u.x, dy = ty - u.y, d = Math.hypot(dx, dy); if (d < 2) { u.cst = 'idle'; return; }
    const sp = Math.min(d, (sp0 || 3.2) * S(u.y)), nx = u.x + dx / d * sp, ny = u.y + dy / d * sp, x0 = u.x, y0 = u.y; if (SC.walkable(nx, ny)) { u.x = nx; u.y = ny; } else if (SC.walkable(u.x, ny)) u.y = ny; else if (SC.walkable(nx, u.y)) u.x = nx;
    if (Math.abs(dx) > 3) u.face = Math.sign(dx); u.cst = 'walk';
    if (Math.hypot(u.x - x0, u.y - y0) < sp * 0.3) { if (++u.stk > 24) { u.stk = 0; u.bad = u.tg; u.badT = u.t + 120; u.tg = null; u.cst = 'idle'; u.wait = 20; } } else u.stk = 0; }   /* 被擋 0.4 秒就換目標 */
  function stepGunner(u) { const k = HH() * S(u.y); u.ms += TK;
    if (u.act) { u.at++; if (!u.hit && u.at >= Math.round(u.act.T * 0.45)) { u.hit = 1; gunFire(u); } if (u.at >= u.act.T) { u.act = null; u.wait = 18; u.cst = 'idle'; } return; }
    if (u.wait > 0) u.wait--;
    if (!u.tg || u.tg.st === 'dead' || u.tg.hp <= 0 || u.t % 20 === 0) { let b = null, bd = k * (u.move ? 10 : 8); for (const e of foes()) { if (e === u.bad && u.t < u.badT) continue; const d = Math.abs(e.x - u.x) + Math.abs(e.y - u.y) * (u.move ? 1.5 : 4); if (d < bd) { bd = d; b = e; } } u.tg = b; }
    const e = u.tg; if (!e) { u.cst = 'idle'; if (u.move) { const hx = H.x - H.face * k * 0.8, hy = H.y + k * 0.3; if (Math.hypot(hx - u.x, hy - u.y) > k * 1.2) walk(u, hx, hy, 2.6); } return; }
    const dx = e.x - u.x, ady = Math.abs(e.y - u.y), inLane = ady < laneOf(u, e);
    if (!inLane) { walk(u, u.move && Math.abs(dx) > k * 5 ? e.x - Math.sign(dx || 1) * k * 3.5 : u.x, e.y, u.move ? 3.2 : 2.4); if (u.cst === 'idle') u.face = Math.sign(dx) || u.face; return; }   /* 先對齊橫線（Lv1 只上下移、不前進） */
    if (u.move && Math.abs(dx) > k * 6) { walk(u, e.x - Math.sign(dx) * k * 3.5, e.y, 3.2); return; }
    u.face = Math.sign(dx) || u.face; u.cst = 'idle';
    if (u.wait <= 0) { const r = uRec('attack'); u.act = { name: 'attack', r, T: durT(r) }; u.at = 0; u.hit = 0; } }
  /* ---------- 常駐大砲 ---------- */
  function spawnCannon(c, lv) { clear('cannon'); const k = HH() * S(H.y), x0 = H.x - H.face * 0.9 * k, y0 = H.y + 0.15 * k, q = (SC.snap && SC.snap(x0, y0, 'walk', 80)) || [H.x, H.y], hp = lv >= 7 ? 450 : 300;
    const u = { cannon: 1, tpUnit: 1, st: 'decoy', name: '', x: q[0], y: q[1], face: H.face, t: 0, life: 600, hp, hpMax: hp, lv, gap: lv >= 3 ? 40 : 55, cd: 14, n: 0, rec: 0, mul: c.mul || 1, hurtT: 0 };
    UN.push(u); G.NPC.push(u); if (G.VX.s2) G.VX.s2('fx_smoke', { x: u.x, y: u.y, z: 0.1 * k, k: 0.9, life: 40, a: 0.7 }); }
  function cannonFire(u) { const k = HH() * S(u.y), e = nearFoe(u.x, u.y, k * 11); if (!e) return false; u.face = Math.sign(e.x - u.x) || u.face; u.n++;
    const big = u.lv >= 5 && u.n % 4 === 0, shots = u.lv >= 10 ? 2 : 1, mx = u.x + u.face * 0.66 * k, my = u.y - 0.4 * k; u.rec = 0.16;
    const sf = SF(); if (sf) sf.gFire(mx, my, u.face, 2); if (G.SFX) G.SFX.play('cannon', { x: mx, g: 1, gap: 0.05 }); SC.shake = Math.max(SC.shake || 0, 4);
    if (G.VX.s2) G.VX.s2('fx_smoke', { x: mx + u.face * 0.3 * k, y: u.y, z: 0.35 * k, k: 0.8, life: 44, a: 0.8 });
    for (let i = 0; i < shots; i++) { const tx = e.x + (i ? rnd(-0.6, 0.6) * k : 0), ty = e.y + (i ? rnd(-0.3, 0.3) * k : 0), R = big ? 2.2 : 1.3, m = big ? 2.6 : 0.9, T = 12 + Math.round(Math.abs(tx - mx) / k) + i * 4;
      const land = () => { if (G.TPFX) G.TPFX.boom(tx, ty, R, big ? 'hiden' : 'heavy'); for (const q of foes()) if (Math.hypot(q.x - tx, (q.y - ty) * 1.6) < R * HH() * S(ty)) { G.damageOni(q, m * u.mul, true, false, { rune: 1 }); q.kb = Math.sign(q.x - tx || 1) * 1.2 * HH() * S(q.y) / 6 / (q.ratio || 1); } };
      if (G.TPFX) G.TPFX.shell(mx, my, tx, ty, T, land); else later(T, land); }
    return true; }
  function stepCannon(u) { u.rec *= 0.82; if (--u.cd <= 0) u.cd = cannonFire(u) ? u.gap : 10; }
  /* ---------- 技：每格把 run 換成新的 ---------- */
  const RUN = {
    skill_rensha: { n: SKT.skill_rensha[0], run(c, t) { if (t === RL(c)) { c.muzzle && c.muzzle(true, 0); spawnGunner(c, LV(c)); } } },
    skill_sogeki: { n: SKT.skill_sogeki[0], run(c, t) { if (t === 4) spawnCannon(c, LV(c)); } } };
  function apply() { const U = G.MV2 && G.MV2.U && G.MV2.U.teppo; if (U) for (const k in RUN) { const d = U[k]; if (d && d.run !== RUN[k].run) { d.run = RUN[k].run; d.n = RUN[k].n; } } }
  let nt = 0;
  function texts() { const W = G.WPN, L = W.LIST && W.LIST.find(w => w.id === 'teppo'), B = W.cur && W.cur(); for (const o of [L, B]) if (o && o.sk) for (const s of o.sk) { const v = SKT[s.id]; if (!v) continue; if (s.n !== v[0]) s.n = v[0]; if (s.d !== v[1]) { s.d = v[1]; s.d3 = v[2]; s.d5 = v[3]; s.d7 = v[4]; s.d10 = v[5]; } } }
  (function hs() { if (!G.heroStep || !G.WPN || !G.WPN.LIST) return setTimeout(hs, 60); const hs0 = G.heroStep; G.heroStep = function () { const r = hs0.apply(this, arguments);
      try { fr++; for (let i = Q.length - 1; i >= 0; i--) if (Q[i][0] <= fr) { const f = Q[i][1]; Q.splice(i, 1); try { f(); } catch (x) { } }
        if (isT()) apply(); if (G.t > nt) { nt = G.t + 30; texts(); }
        if (UN.length && !isT()) for (const u of UN.slice()) kill(u, 1);
        for (const u of UN.slice()) { u.t++; if (u.hurtT > 0) u.hurtT--; if (u.t >= u.life || u.hp <= 0) { kill(u); continue; } if (u.gunner) stepGunner(u); else stepCannon(u); } } catch (x) { console.warn('tp rework', x); }
      return r; }; })();
  if (G.TPFX) G.TPFX.later = later; else (function tl() { if (!G.TPFX) return setTimeout(tl, 60); G.TPFX.later = later; })();
  /* ---------- 敵人會打召喚物 ---------- */
  (function py() { const PY = G.PARTY; if (!PY || !PY.targetOf || !PY.hurt) return setTimeout(py, 80);
    const dc0 = G.DECOY; G.DECOY = () => (dc0 && dc0()) || UN[0] || null;
    const tg0 = PY.targetOf.bind(PY); PY.targetOf = e => { let b = null, bd = 1e9; for (const u of UN) { const d = Math.hypot(e.x - u.x, e.y - u.y); if (d < (u.cannon ? 450 : 300) && d < bd) { bd = d; b = u; } } return b || tg0(e); };
    const hu0 = PY.hurt.bind(PY); PY.hurt = function (P, dmg, ...r) { if (P && P.tpUnit) { if (UN.indexOf(P) >= 0) { P.hp -= Math.max(1, +dmg || 1); P.hurtT = 8; } return true; } return hu0(P, dmg, ...r); }; })();
  /* ---------- 畫 ---------- */
  const KEYS = ['x', 'y', 'face', 'act', 'st', 't', 'ms', 'run', 'hop', 'recov', 'lastFr', 'lastN', 'inv', 'loaded', '_hid', 'guard', 'combo', 'flash'];
  let drawing = 0;
  function bar(ctx, u, k) { if (u.hp >= u.hpMax) return; const w = k * 0.5, x = u.x - w / 2, y = u.y - k * (u.cannon ? 0.75 : 1.12); ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(x - 1, y - 1, w + 2, 5); ctx.fillStyle = '#e0c060'; ctx.fillRect(x, y, w * Math.max(0, u.hp / u.hpMax), 3); }
  (function hd() { if (!G.drawNpc || !G.drawHero) return setTimeout(hd, 60); const dn0 = G.drawNpc;
    G.drawNpc = function (n) { if (!n || !n.tpUnit) return dn0.apply(this, arguments); if (drawing) return; const u = n, ctx = G.ctx, s = S(u.y), k = HH() * s, fa = Math.min(1, u.t / 8) * Math.min(1, (u.life - u.t) / 20);
      ctx.save(); ctx.fillStyle = 'rgba(20,14,8,.22)'; ctx.beginPath(); ctx.ellipse(u.x, u.y, k * (u.cannon ? 0.42 : 0.22), k * 0.07, 0, 0, TAU); ctx.fill(); ctx.restore();
      if (u.cannon) { ctx.save(); if (u.hurtT > 0) ctx.filter = 'brightness(1.6)'; if (!G.VX.draw2 || !G.VX.draw2(ctx, 'war_cannon', 0, u.x - u.face * u.rec * k, u.y, 1.05, { a: fa, flip: u.face < 0 })) { if (G.TPFX) G.TPFX.drawCannon(ctx, u.x, u.y, k, u.face, u.rec, fa, 1); } ctx.restore(); bar(ctx, u, k); return; }
      const un = GU(); if (!un) { if (G.ASSET && G.ASSET.enemies && !u._ld) { u._ld = 1; G.ASSET.enemies([GUN]); } return; }
      const base = HH() * s / (un.vm || un.refE || 140); let rec = null, fr = null;
      if (u.act && u.act.r) { rec = u.act.r; fr = A.frameAt(rec, u.at * TK, u.act.T * TK); }
      else if (u.cst === 'walk' && un.act.walk) { rec = un.act.walk; fr = A.frameAt(rec, G.t * TK + u.ph); }
      else if (u.wait > 0 && un.act.reload) { rec = un.act.reload; fr = A.frameAt(rec, (18 - u.wait) * TK, 18 * TK); }
      else { rec = un.act.idle || un.act.walk; fr = rec && (un.act.idle ? A.frameAt(rec, G.t * TK + u.ph) : rec.f[0]); }
      if (!rec || !fr) return; ctx.save(); if (u.hurtT > 0) ctx.filter = 'brightness(1.7)'; A.draw(un, fr, u.x, u.y, base * (rec.k || 1), u.face < 0, fa); ctx.restore();
      bar(ctx, u, k); }; })();
  (function en() { if (!G.STORY || !G.STORY.onEnter) return setTimeout(en, 60); const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { for (const u of UN.slice()) kill(u, 1); Q.length = 0; return en0(id); }; })();
  G.TPRW2 = { UN, spawnGunner, spawnCannon };
})();
