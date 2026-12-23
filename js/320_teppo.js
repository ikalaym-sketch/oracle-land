/* ==========================================================================
 * 檔案    : js/320_teppo.js
 * 版本    : r3.832.0  (2026-12-23)　戰鬥成長改制（裝備點數、會心、修練、武技係數）；白丸護衛改頭目減傷；困難以上舊章節敵人跟上主角等級；傷害數字重新設計；圖鑑補齊外傳與守護之龍；四套舊外觀換 400px
 * 舊版    : r3.543.0  (2026-12-08)　新增：鐵炮專屬檔（合併 311_teppo_rework＋312_teppo_moves，內容逐字不變、執行順序不變）
 * 用途    : 鐵炮的技（召喚鐵炮隊、常駐大筒）、12 招、四特技移除、招式說明。
 * 負責範圍: 鐵炮 skill_rensha／skill_sogeki、MV2.D.teppo 12 招的 run、特技 guardshot／precision／reloadshot／scatterback 移除。
 *           （尚在 117_teppo：特效元件、焙烙火矢／霰彈、秘傳、命中與射擊表現；尚在共用檔：78 招式資料、81 秘傳資料、82 百連發、83 技資料）
 * 結構    : 第 1 段＝原 311（召喚物），第 2 段＝原 312（招式）；兩段各自包 try，一段出錯不影響另一段（與原本兩支檔分開載入時相同）。
 * 依賴    : 304_slashfx（gFire／gShot／rShot）、306（G.NDFX）、109（G.KT）、117_teppo（G.TPFX、G.TPRW 略過）、49_party、03_actors
 * 原檔    : js/_off/311_teppo_rework.js、js/_off/312_teppo_moves.js（停用保留，可還原）
 * ========================================================================== */
'use strict';
/* ===== 第 1 段：原 311_teppo_rework.js ===== */
try {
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
  const CNK = [0.82, 0.72, 0.63, 0.57, 0.51, 0.52, 0.52, 0.45, 0.38, 0.3];   /* r3.832.0：逐級校正（10 秒總傷害 8 → 30 倍；原本 10 級 100 倍） */
  function spawnCannon(c, lv) { clear('cannon'); const k = HH() * S(H.y), x0 = H.x - H.face * 0.9 * k, y0 = H.y + 0.15 * k, q = (SC.snap && SC.snap(x0, y0, 'walk', 80)) || [H.x, H.y], hp = lv >= 7 ? 450 : 300;
    const u = { cannon: 1, tpUnit: 1, st: 'decoy', name: '', x: q[0], y: q[1], face: H.face, t: 0, life: 600, hp, hpMax: hp, lv, gap: lv >= 3 ? 40 : 55, cd: 14, n: 0, rec: 0, mul: (c.mul || 1) * CNK[Math.max(0, Math.min(9, lv - 1))], hurtT: 0 };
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
} catch (e) { console.error('320_teppo 第1段（原311）', e); }
/* ===== 第 2 段：原 312_teppo_moves.js ===== */
try {
(function () {
  const DROP = new Set(['special_guardshot', 'special_precision', 'special_reloadshot', 'special_scatterback']);
  const MVD = {
    retreat_shot: '後退一步射擊；招式 Lv3 後退時無敵、Lv5 射兩發',
    point_shot: '精準一發；招式 Lv3 暴擊率 +30%、Lv5 必定暴擊',
    aim_shift: '側移對準敵人所在的橫線後射擊，命中的敵人被標記（受傷 +20%，6 秒）；招式 Lv3 標記 10 秒、Lv5 標記兩隻',
    pressure_shot: '連射三發壓制，命中緩速；招式 Lv3 四發、Lv5 五發',
    focused_shot: '蓄力一發炸裂彈；招式 Lv3 炸裂範圍 +30%、Lv5 擊退',
    close_scatter: '近距離散彈；招式 Lv3 彈數 +2、Lv5 命中擊退',
    ramrod_load: '快速裝填，下一發威力 +50%；招式 Lv3 裝填更快、Lv5 下兩發威力 +50%',
    denial_fire: '擊退彈，阻止敵人靠近；招式 Lv3 擊退加大、Lv5 命中暈眩',
    steady_rifle: '按下後不按其他鍵、不移動就蓄力，放開（按其他鍵或移動）射出貫穿彈；蓄滿 3 秒巨彈貫穿全場並把敵人震飛；招式 Lv3 蓄力時不會被打斷、Lv5 射兩發',
    rifle_retreat: '往後跳開時射擊；招式 Lv3 跳退距離 +50%、Lv5 落地再射一發',
    shoulder_guard: '按下後不按其他鍵、不移動就架著槍；被打時近距離轟擊反擊並擊退；招式 Lv3 架起時減傷 +15%（30 秒）、Lv5 架著時可以移動',
    stock_deflect: '槍托擋住攻擊，擋下後槍托重擊加近距一槍；招式 Lv3 擋下的敵人暈眩、Lv5 擋下回 10 氣力' };
  function boot() { const W = G.WPN, MV2 = G.MV2, KT = G.KT, SF = G.SLASHFX, NF = G.NDFX;
    if (!W || !W.BY || !W.BY.teppo || !W.LIST || !W.slots || !MV2 || !MV2.D || !MV2.D.teppo || !KT || !KT.ST || !SF || !SF.rShot || !SF.gFire || !NF || !NF.fly || !W.unit || !G.BUFF) return setTimeout(boot, 80);
    const H = G.H, SC = G.SC, IN = G.IN, HH = () => G.HERO_H, S = y => SC.depth(y), K = y => HH() * S(y), lv = () => (W.mvLv ? W.mvLv() : 1), TK = 1000 / 60;
    const rnd = (a, b) => a + Math.random() * (b - a);
    const stop = n => { G.hitstop = Math.max(G.hitstop || 0, n); }, shake = n => { SC.shake = Math.max(SC.shake || 0, n); };
    const tag = (txt, col) => G.NUMS.push({ x: H.x, y: H.y - HH() * S(H.y) - 10, v: txt, t: 0, col: col || '#ffe9b8' });
    const unitAct = n => { const u = W.unit(); const r = u && u.act && u.act[n]; if (r && !r._p && W.patchAct) W.patchAct(n, r); return r; };
    const swap = (c, n) => { const m = c.a.mvx; if (!m._r) { m._r = 1; const r = unitAct(n); if (r) { c.a.r = r; c.a.animMs = undefined; } } };
    const S0 = c => { const m = c.a.mvx; if (m._s === undefined) m._s = Math.max(2, Math.min(KT.ST(c), c.a.T - 3)); return m._s; };
    const foes = () => G.E.filter(e => e && e.st !== 'dead' && e.hp > 0 && !(e.delay > 0) && !e.ally);
    const near = (c, n, R) => foes().filter(e => Math.hypot(e.x - H.x, (e.y - H.y) * 1.5) < (R || 9) * c.hh).sort((a, b) => Math.hypot(a.x - H.x, a.y - H.y) - Math.hypot(b.x - H.x, b.y - H.y)).slice(0, n);
    const aim = c => 0;   /* 不斜射：一律朝正前方 */
    const muz = c => { const mz = W.muzzle && W.muzzle(); return mz || [H.x + c.f * 0.9 * c.hh, H.y - 0.62 * c.hh]; };
    let OTH = 0; { const hs0 = G.heroStep; G.heroStep = function () { OTH = !!(IN.atk || IN.skA || IN.skB || IN.ult || IN.c1 || IN.c2 || IN.c3 || IN.m1 || IN.m2); return hs0.apply(this, arguments); }; }
    const moving = () => Math.abs(IN.mx || 0) + Math.abs(IN.my || 0) > 0.2;
    /* 一發：si 0 輕／1 中／2 重；裝填加成；沒指定角度就瞄準 */
    function fire(c, o, si, kind) { o = Object.assign({ m: 1.0, spd: 0.8, range: 9, lv: si === 2 ? 'heavy' : 'mid' }, o); if (o.ang === undefined) o.ang = 0;
      if ((H.tpLd || 0) > 0 && kind !== 'pellet') { H.tpLd--; o.m *= 1.5; }
      const [mx, my] = muz(c); SF.gFire(mx, my, c.f, si || 0); return SF.rShot(c, kind || 'bullet', o, si || 0); }
    const scatter = (c, n, spread, o) => { const a0 = aim(c); for (let i = 0; i < n; i++) fire(c, Object.assign({ m: 0.42, ang: a0 + (i - (n - 1) / 2) * (spread / Math.max(1, n - 1)) + rnd(-0.03, 0.03), spd: 0.55, range: 3.4, kb: 0.8 }, o), 1, 'pellet'); shake(3); };
    const markE = (e, v, T) => { e.db = e.db || {}; e.db.mark = Math.max(e.db.mark || 0, v); e.db.markT = T; KT.tag && KT.tag(e, '標記', '#ff8a7a'); SF.fxSpr && SF.fxSpr('tp_D1', e.x, e.y - 0.6 * K(e.y), { life: 420, s: 0.25, mode: 'lighter', a: 0.9, ink: 0.3 }); };
    const slow = e => { e.db = e.db || {}; e.db.slow = 40; e.slowT = 150; };
    const qi = v => { const d = G.RPG.d(); d.qi = Math.min(100, (d.qi || 0) + v); };
    const blast = (x, y, R) => { const k = K(y); NF.split(x, y, k, R * 0.8); NF.chips(x, y, k, R * 0.7); NF.dust(x, y, k, R); };

    /* ================= 特技移除、說明 ================= */
    const clean = () => { const L = W.LIST.find(x => x.id === 'teppo'), B = W.BY.teppo;
      for (const o of [L, B]) if (o && o.sk && o.sk.some(s => DROP.has(s.id))) o.sk = o.sk.filter(s => !DROP.has(s.id));
      if (B && B.SK) for (const id of DROP) delete B.SK[id];
      const MD = MV2.D.teppo; for (const id in MVD) { if (MD[id] && MD[id].d !== MVD[id]) MD[id].d = MVD[id]; if (B && B.mv) for (const m of B.mv) if (m.id === id && m.d !== MVD[id]) m.d = MVD[id]; } };
    clean(); setInterval(clean, 1000);
    { const s0 = W.slots; W.slots = function () { const sl = s0.apply(this, arguments);
        try { if (sl && W.curId() === 'teppo') for (const k of ['A', 'B']) if (sl[k] && DROP.has(sl[k])) { sl[k] = null; const B = W.BY.teppo, nx = B.sk.find(s => s.t === '技' && W.lv(s.id) >= 1 && s.id !== sl.A && s.id !== sl.B); if (nx) sl[k] = nx.id; if (G.SAVE && G.SAVE.markDirty) G.SAVE.markDirty(); } } catch (e) { console.warn('tpmv', e); }
        return sl; }; }

    /* ================= 招式 ================= */
    const RUN = {
      retreat_shot(c, t) { const s = S0(c), L = lv(); if (t === 1 && L >= 5) c.a.T = Math.max(c.a.T, s + 10);
        if (t <= 10) { c.move(-0.11, 0); if (L >= 3) c.inv(3); if (t % 3 === 0) c.ghost(10); }
        if (t === s) fire(c, { m: 1.1 }, 0); if (L >= 5 && t === s + 7) fire(c, { m: 0.8 }, 0); },
      point_shot(c, t) { const s = S0(c), L = lv(); if (t === s) fire(c, { m: 1.0, spd: 0.9, crit: L >= 5 || (L >= 3 && Math.random() < 0.3) }, 1); },
      aim_shift(c, t) { const s = S0(c), L = lv(), m = c.a.mvx; if (m.dy === undefined) { const e = near(c, 9, 9).find(q => (q.x - H.x) * (H.face || 1) > 0); m.ty = e ? e.y : null; m.dy = e ? Math.sign(e.y - H.y) : (IN.my || 0) < -0.2 ? -1 : (IN.my || 0) > 0.2 ? 1 : (H.y > (SC.y0 + SC.y1) / 2 ? -1 : 1); }
        if (t < s && !(m.ty !== null && Math.abs(H.y - m.ty) < 4)) { const y0 = H.y; c.move(0, m.dy * 0.05); if (m.ty !== null && (H.y - m.ty) * (y0 - m.ty) < 0) H.y = m.ty; }   /* 側移對齊敵人所在的橫線 */
        if (t === s) { const T = L >= 3 ? 600 : 360; let n = 0; fire(c, { m: 0.8, onHit: e => { if (n < (L >= 5 ? 2 : 1)) { n++; markE(e, 20, T); if (L >= 5) { const o = near(c, 3, 9).find(q => q !== e); if (o) markE(o, 20, T); n = 9; } } } }, 1); } },
      pressure_shot(c, t) { const s = S0(c), L = lv(), n = L >= 5 ? 5 : L >= 3 ? 4 : 3; if (t === 1) c.a.T = Math.max(c.a.T, s + (n - 1) * 5 + 8);
        for (let i = 0; i < n; i++) if (t === s + i * 5) { fire(c, { m: 0.6, ang: aim(c) + rnd(-0.04, 0.04), onHit: slow }, 1); c.move(-0.02, 0); } },
      focused_shot(c, t) { const s = S0(c), L = lv(), R = 1.0 * (L >= 3 ? 1.3 : 1); if (t === s - 8) { const [mx, my] = muz(c); SF.RS && SF.RS('tp_A1', mx - c.f * 40 * SF.uAt(H.y), my, { f: c.f, life: 140, s: 0.2, col: '#fff0c8', a: 0.9 }); }
        if (t === s) { let done = 0; const ex = (x, y) => { if (done) return; done = 1; blast(x, y, R); c.hit({ shape: 'circle', x, y, r: R, m: 0.9, lv: 'heavy', kind: 'blunt', kb: L >= 5 ? 2.2 : 0.3 }); shake(4); };
          fire(c, { m: 1.3, spd: 0.85, onHit: e => ex(e.x, e.y), onEnd: q => ex(q.x, q.y) }, 2); stop(3); } },
      close_scatter(c, t) { const s = S0(c), L = lv(); if (t === s) { scatter(c, L >= 3 ? 9 : 7, 1.0, { kb: L >= 5 ? 2.0 : 0.8 }); c.move(-0.15, 0); } },
      ramrod_load(c, t) { const s = S0(c), L = lv(); if (t === 1 && L >= 3) c.a.T = Math.max(8, Math.round(c.a.T * 0.7)); if (t === 2) { c.a.mvx.hit = 1; MV2.onHit(c.a); }
        if (t === Math.min(c.a.T - 2, L >= 3 ? 10 : 16)) { H.tpLd = L >= 5 ? 2 : 1; tag(L >= 5 ? '下兩發 +50%' : '下一發 +50%'); const [mx, my] = muz(c); SF.gFire(mx - c.f * 0.3 * c.hh, my, c.f, 0); } },
      denial_fire(c, t) { swap(c, 'counter'); const s = S0(c), L = lv(); if (t === s) { fire(c, { m: 1.0, kb: L >= 3 ? 3.6 : 2.4, stun: L >= 5 ? 60 : 0, lv: 'mid', onHit: e => NF.dust(e.x, e.y, K(e.y), 0.7) }, 2); stop(3); shake(4); c.move(-0.08, 0); } },
      steady_rifle(c, t) { const L = lv(), m = c.a.mvx, FULL = 180;
        if (!m.mode) { m.mode = 'ch'; m.ch = 0; }
        if (m.mode === 'ch') { if (t > 4 && (OTH || moving()) || m.ch >= FULL) { m.mode = 'go'; m.g0 = t; m.full = m.ch >= FULL; c.a.animMs = undefined; c.a.T = t + 22 + (L >= 5 ? 10 : 0); }
          else { m.ch++; c.a.T = t + 30; const nat = (c.a.r && G.ANIM && G.ANIM.dur) ? G.ANIM.dur(c.a.r) : 800; c.a.animMs = Math.min(nat * 0.45, m.ch * TK); if (L >= 3) G.BUFF.add('armor', 1, 4);
            if (m.ch % 24 === 1) { const [mx, my] = muz(c); SF.RS && SF.RS('tp_A1', mx - c.f * 40 * SF.uAt(H.y), my, { f: c.f, life: 140, s: 0.2, col: '#fff0c8', a: 0.9 }); }
            if (m.ch === FULL - 1) { tag('蓄滿！'); G.KF.light && G.KF.light(H.x, H.y, 1.0, 16, 0.5, 0.5); } return; } }
        const u = t - m.g0; const go = mm => { const ch = Math.min(1, m.ch / FULL); fire(c, { m: mm * (1 + ch) * (m.full ? 1.4 : 1), pierce: m.full ? 99 : 3, range: m.full ? 16 : 10, spd: 1.0, lv: 'heavy', onHit: e => { if (m.full) NF.fly(e, 1.2, 2.8, c.f); } }, 2);
          if (m.full) { const [mx, my] = muz(c); SF.stab('ng_C1', mx, my, c.f, 7 * K(H.y), aim(c) * 0.6, { big: 1.6, life: 420 }); } stop(m.full ? 8 : 4); shake(m.full ? 8 : 4); c.move(-0.1, 0); };
        if (u === 2) go(1.6); if (L >= 5 && u === 12) go(1.0); },
      rifle_retreat(c, t) { const s = S0(c), L = lv(), k = L >= 3 ? 1.5 : 1; if (t === 1 && L >= 5) c.a.T = Math.max(c.a.T, 22);
        if (t <= 12) { c.move(-0.12 * k, 0); c.inv(3); if (t % 3 === 0) c.ghost(10); }
        if (t === Math.min(s, 10)) scatter(c, 5, 0.7, { m: 0.55, kb: 1 }); if (L >= 5 && t === 16) fire(c, { m: 1.0 }, 1); } };
    /* ---------- 肩架護膛：架著 → 被打近距轟擊反擊 ---------- */
    const SG = function (c, t) { const m = c.a.mvx, L = lv(); m.t = t;
      if (!m.mode) { m.mode = 'hold'; const r = unitAct('guard'); if (r) c.a.r = r; if (L >= 3) { G.BUFF.add('dr', 15, 1800); tag('減傷 +15%'); } }
      if (m.mode === 'hold') { const mv = moving(); if (t > 4 && (OTH || (mv && L < 5))) { c.a.T = t; c.a.animMs = undefined; return; }
        c.a.T = t + 12; const nat = (c.a.r && G.ANIM && G.ANIM.dur) ? G.ANIM.dur(c.a.r) : 600; c.a.animMs = Math.min(nat * 0.6, t * TK);
        if (mv && L >= 5) { const sp = K(H.y) * 0.025, nx = H.x + (IN.mx || 0) * sp, ny = H.y + (IN.my || 0) * sp * 0.6; if (SC.walkable(nx, ny)) { H.x = nx; H.y = ny; } if (Math.abs(IN.mx || 0) > 0.2) { H.face = Math.sign(IN.mx); c.a.face0 = H.face; } } return; }
      if (m.mode === 'ctr') { const u = t - m.c0; c.a.animMs = undefined; if (u === 4) { scatter(c, 9, 0.9, { m: 0.6, range: 3, kb: 2.4 }); fire(c, { m: 1.2, kb: 2.0, noAim: 1, ang: 0 }, 2); stop(5); shake(6); c.move(-0.12, 0); } } };
    const SGC = function (c, e) { const m = c.a.mvx; if (m.mode === 'ctr') return; m.mode = 'ctr'; m.c0 = m.t || 1; const r = unitAct('counter'); if (r) c.a.r = r; c.a.T = m.c0 + 24; c.inv(20); if (e) { H.face = Math.sign(e.x - H.x) || H.face; c.a.face0 = H.face; } KT.tag && KT.tag(e, '擋', '#ffe9b8'); };
    /* ---------- 槍托反擊：開頭擋招窗口 → 槍托重擊；擋下時再補近距一槍 ---------- */
    const SD = function (c, t) { const m = c.a.mvx, s = S0(c), L = lv(); m.t = t;
      if (m.ctr) { const u = t - m.c0; if (u === 3) bash(c, L, 1); if (u === 9) { fire(c, { m: 1.2, kb: 1.5, noAim: 1, ang: 0 }, 2); stop(4); } return; }
      if (t <= 6) c.move(0.05, 0); if (t === s) bash(c, L, 0); };
    function bash(c, L, ctr) { const k = c.hh, x = H.x + c.f * 0.8 * k, y = H.y; SF.spawnK && SF.spawnK('normal_2', x, y, c.f, 1);
      const hs = c.hit({ shape: 'sector', r: 1.1, arc: 1.6, m: ctr ? 1.4 : 1.0, lv: 'heavy', kind: 'blunt', kb: 1.6 }); if (hs && hs.length) { NF.chips(x, y, K(y), 0.7); NF.dust(x, y, K(y), 0.7); if (ctr && L >= 3) for (const e of hs) e.stun = Math.max(e.stun || 0, 60); } shake(4); }
    const SDC = function (c, e) { const m = c.a.mvx, L = lv(); if (m.ctr || (m.t || 0) > S0(c)) return; m.ctr = 1; m.c0 = m.t || 1; c.a.T = m.c0 + 22; c.inv(16); if (L >= 5) { qi(10); tag('氣力 +10'); } if (e) { H.face = Math.sign(e.x - H.x) || H.face; c.a.face0 = H.face; } KT.tag && KT.tag(e, '擋', '#ffe9b8'); };
    for (const f of Object.values(RUN).concat([SG, SD])) f.__tp = 1; SGC.__tp = SDC.__tp = 1;
    const apply = () => { const D = MV2.D.teppo; if (!D) return; for (const id in RUN) if (D[id] && D[id].run !== RUN[id]) D[id].run = RUN[id];
      const g = D.shoulder_guard; if (g && g.run !== SG) { g.run = SG; g.counter = SGC; g.kind = 'guard'; g.noHit = 0; }
      const d = D.stock_deflect; if (d && d.run !== SD) { d.run = SD; d.counter = SDC; d.kind = 'guard'; } };
    apply(); { const hs1 = G.heroStep; G.heroStep = function () { if (W.curId() === 'teppo') try { apply(); } catch (e) { } return hs1.apply(this, arguments); }; }
  }
  boot();
})();
} catch (e) { console.error('320_teppo 第2段（原312）', e); }
