/* ==========================================================================
 * 檔案    : js/320_teppo.js
 * 版本    : r3.869.0  (2026-12-30)　打烊的店收掉名牌；屋前燈光不再忽然變暗；一個人一道影子、光從背景照過來；說話與大招換焦點；霧有前後
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.835.1  (2026-12-24)　弓和鐵砲：子彈與箭變形修正、特效配色統一跟武器與屬性（不再冒藍光）、直線招式出手前對準敵人那一排、爆炸跟屬性變色、折返擊 Lv3 暈眩 1 秒；槍點星舊紫色閃電換新
 * 舊版    : r3.835.0  (2026-12-24)　鐵砲、和弓 24 招重做（走位、躍起、翻滾、爆炸地裂、命中加寬、每把只留一招反擊）；貼身開槍打空修正；沉蓄、一點突改 0.75 秒蓄滿；勾玉屬性攻擊卡頓修正
 * 舊版    : r3.832.0  (2026-12-23)　戰鬥成長改制（裝備點數、會心、修練、武技係數）；白丸護衛改頭目減傷；困難以上舊章節敵人跟上主角等級；傷害數字重新設計；圖鑑補齊外傳與守護之龍；四套舊外觀換 400px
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
      if (G.shE) G.shE(ctx, u.x, u.y, k * (u.cannon ? 0.42 : 0.22), k * 0.07, null, .22);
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
    retreat_shot: '往後躍起，在空中開一槍；招式 Lv3 全程無敵、Lv5 落地再射一發',
    point_shot: '往前踏一大步開槍，被後座力頂回半步；招式 Lv3 會心率 +30%、Lv5 必定會心',
    aim_shift: '滾到敵人那一排，起身開槍並標記（受傷 +20%，6 秒）；招式 Lv3 標記 10 秒、Lv5 標記兩隻',
    pressure_shot: '一步一槍往前逼近，連射三發，命中緩速；招式 Lv3 四發、Lv5 五發',
    focused_shot: '低身滑進敵人腳下，朝上轟爆，敵人浮空；招式 Lv3 爆炸範圍 +30%、Lv5 轟飛',
    close_scatter: '用肩膀撞進敵人懷裡，貼身轟出散彈；招式 Lv3 彈數 +2、Lv5 擊退加大',
    ramrod_load: '繞敵人半圈，槍托掃開四周並裝彈，下一發威力 +50%；招式 Lv3 動作更快、Lv5 下兩發威力 +50%',
    denial_fire: '往前跳起，朝地面重轟，爆炸震開一圈敵人；招式 Lv3 震得更遠、Lv5 命中暈眩',
    steady_rifle: '壓低滑行蓄力半秒，急停射穿整排敵人並震飛；招式 Lv3 蓄力時不會被打斷、Lv5 再射一發',
    rifle_retreat: '衝到敵人背後，回身開一槍；招式 Lv3 衝過的敵人暈眩 1 秒、Lv5 回身射兩發',
    shoulder_guard: '從上排跑到下排，每一排開一槍；招式 Lv3 每槍貫穿整排、Lv5 回到中間再補一槍',
    stock_deflect: '頂出槍托，擋下攻擊就重砸並貼身轟爆；沒擋到也會打出槍托和一槍；招式 Lv3 擋下的敵人暈眩、Lv5 擋下回 10 氣力' };
  function boot() { const W = G.WPN, MV2 = G.MV2, KT = G.KT, SF = G.SLASHFX, NF = G.NDFX;
    if (!W || !W.BY || !W.BY.teppo || !W.LIST || !W.slots || !MV2 || !MV2.D || !MV2.D.teppo || !KT || !KT.ST || !SF || !SF.rShot || !SF.gFire || !NF || !NF.fly || !W.unit || !G.BUFF) return setTimeout(boot, 80);
    const H = G.H, SC = G.SC, IN = G.IN, HH = () => G.HERO_H, S = y => SC.depth(y), K = y => HH() * S(y), lv = () => (W.mvLv ? W.mvLv() : 1), TK = 1000 / 60;
    const rnd = (a, b) => a + Math.random() * (b - a);
    const stop = n => { G.hitstop = Math.max(G.hitstop || 0, n); }, shake = n => { SC.shake = Math.max(SC.shake || 0, n); };
    const tag = (txt, col) => G.NUMS.push({ x: H.x, y: H.y - HH() * S(H.y) - 10, v: txt, t: 0, col: col || '#ffe9b8' });
    const unitAct = n => { const u = W.unit(); const r = u && u.act && u.act[n]; if (r && !r._p && W.patchAct) W.patchAct(n, r); return r; };
    const markE = (e, v, T) => { e.db = e.db || {}; e.db.mark = Math.max(e.db.mark || 0, v); e.db.markT = T; KT.tag && KT.tag(e, '標記', '#ff8a7a'); SF.fxSpr && SF.fxSpr('tp_D1', e.x, e.y - 0.6 * K(e.y), { life: 420, s: 0.25, mode: 'lighter', a: 0.9, ink: 0.3 }); };
    const slow = e => { e.db = e.db || {}; e.db.slow = 40; e.slowT = 150; };
    const qi = v => { const d = G.RPG.d(); d.qi = Math.min(100, (d.qi || 0) + v); };

    /* ================= 特技移除、說明 ================= */
    const clean = () => { const L = W.LIST.find(x => x.id === 'teppo'), B = W.BY.teppo;
      for (const o of [L, B]) if (o && o.sk && o.sk.some(s => DROP.has(s.id))) o.sk = o.sk.filter(s => !DROP.has(s.id));
      if (B && B.SK) for (const id of DROP) delete B.SK[id];
      const MD = MV2.D.teppo; for (const id in MVD) { if (MD[id] && MD[id].d !== MVD[id]) MD[id].d = MVD[id]; if (B && B.mv) for (const m of B.mv) if (m.id === id && m.d !== MVD[id]) m.d = MVD[id]; } };
    clean(); setInterval(clean, 1000);
    { const s0 = W.slots; W.slots = function () { const sl = s0.apply(this, arguments);
        try { if (sl && W.curId() === 'teppo') for (const k of ['A', 'B']) if (sl[k] && DROP.has(sl[k])) { sl[k] = null; const B = W.BY.teppo, nx = B.sk.find(s => s.t === '技' && W.lv(s.id) >= 1 && s.id !== sl.A && s.id !== sl.B); if (nx) sl[k] = nx.id; if (G.SAVE && G.SAVE.markDirty) G.SAVE.markDirty(); } } catch (e) { console.warn('tpmv', e); }
        return sl; }; }

    /* ================= 招式（12 招）：每招都帶身法；命中寬度用 hw 指定，子彈外形不變 ================= */
    const MX = MV2.mx, HW = [0.6, 0.6, 0.9], TAU = 6.2832, len = (c, T, cx, kp) => { c.a.T = T; if (c.a.c) c.a.c.cx = [cx, cx]; MX.keep(c, kp === undefined ? cx - 2 : kp); };
    const relOf = n => { const r = unitAct(n), ev = r && r.c && r.c.ev && r.c.ev[0], d = r && r.c && r.c.dur; return ev && d ? Math.max(0.2, Math.min(0.8, ev.at / d)) : 0.45; };
    const lift = (e, h) => { if (KT.lift && !e.boss && !e.bb && (e.ratio || 1) < 2.2) KT.lift(e, h); };
    const muz2 = c => (W.muzzle && W.muzzle()) || [H.x + c.f * 0.98 * c.hh, H.y - (H.hop || 0) - 0.62 * c.hh];
    /* 一發：si 0 輕／1 中／2 重；裝填加成；空中射出會先壓到胸口高度再平飛 */
    function fire(c, o, si, kind) { si = si || 0; o = Object.assign({ m: 1.0, spd: 0.8, range: 9, lv: si === 2 ? 'heavy' : 'mid', pierce: 2, hw: HW[si], ang: 0 }, o);
      if ((H.tpLd || 0) > 0 && kind !== 'pellet') { H.tpLd--; o.m *= 1.5; }
      const M = muz2(c); o.from = [(M[0] - H.x) * c.f / c.hh, (H.y - M[1]) / c.hh]; if ((H.hop || 0) > 6) { o.fall = 0.28; o.zf = 0.5; }
      SF.gFire(M[0], M[1], c.f, si); return SF.rShot(c, kind || 'bullet', o, si); }
    const scatter = (c, n, wide, o) => { for (let i = 0; i < n; i++) fire(c, Object.assign({ m: 0.3, ang: Math.asin(Math.max(-0.95, Math.min(0.95, ((i / (n - 1)) * 2 - 1) * wide / 1.1))) + rnd(-0.03, 0.03), spd: rnd(0.5, 0.62), range: 3.4, kb: 0.8, pierce: 1, hw: 0.36 }, o), i === (n >> 1) ? 1 : 0, 'pellet'); };
    const fr = (c, d) => [H.x + c.f * d * c.hh, H.y];
    const trail = (c, t, n, sc) => { if (t % n === 0) NF.dust(H.x - c.f * 0.35 * c.hh, H.y, c.hh, sc || 0.45); };
    const ring = (x, y, s) => SF.fxSpr('ym_E1', x, y, { life: 420, s: s || 0.8, sx0: 0.4, sx1: 1.25, sy: 0.75, mode: 'lighter', a: 0.8, ink: 0.4 });
    const spk = () => { const el = SF.curEl(); return el === 'none' || el === 'fire' ? undefined : SF.ramp(0.36); };   /* 火星的顏色：有屬性就跟屬性 */
    const sweepAll = (c, r, x, y) => SF.free({ x, y, f: c.f, hold: 20, a0: -2.6, a1: 3.65, r, w: 0.36, sq: 0.3, cy: 0.5, dur: 8, life: 12, lv: 'heavy' });
    /* 槍托／肩撞：前方短打 */
    function bash(c, r, m, o) { const x = H.x + c.f * 0.6 * c.hh, y = H.y; SF.fxSpr('tp_D3', x, y - 0.5 * c.hh, { f: c.f, ax: 0, life: 260, s: 0.42, sx0: 0.4, sx1: 1.25, mode: 'lighter', a: 0.85, ink: 0.5 }); SF.fxSpr('tp_B3', x + c.f * 0.15 * c.hh, y - 0.5 * c.hh, { life: 200, s: 0.5, rot: rnd(0, 3), mode: 'lighter', a: 1, ink: 0.5 });   /* 鈍擊：迸散碎屑＋打擊星芒（槍托、肩膀沒有刀刃，不用刀光） */
      const hs = c.hit(Object.assign({ shape: 'circle', x, y, r, m, lv: 'heavy', kind: 'blunt', kb: 1.0 }, o)) || []; if (hs.length) { NF.chips(x, y, c.hh, 0.7); NF.dust(x, y, c.hh, 0.7); } shake(4); return hs; }

    const RUN = {
      /* 後躍擊：往後躍起，最高點開槍，落地揚塵 */
      retreat_shot(c, t) { const L = lv(), k = c.hh, A = 17; if (t === 1) { len(c, L >= 5 ? 40 : 34, 24); NF.dust(H.x, H.y, k, 0.9); NF.chips(H.x + c.f * 0.2 * k, H.y, k, 0.45); }
        MX.go(c, t, 1, A, -1.55); if (t <= A) { c.hop(Math.sin(t / A * Math.PI) * 0.62); c.inv(L >= 3 ? 4 : t < 9 ? 3 : 0); } if (t === 4 || t === 8) c.ghost(12);
        MX.seg(c, t, [[1, 5, 'jump_start', 0.4, 1], [5, A, 'air', 0.3, 0.95], [A, 99, 'land', 0, 1]]); c.body(t < 9 ? -0.14 * t / 9 : t < A ? -0.3 + 0.3 * (t - 9) / (A - 9) : 0, 1, t >= A && t < A + 5 ? 0.92 : 1);
        if (t === 9) { fire(c, { m: 1.1, pierce: 2 }, 1); stop(2); } if (t === A) { c.hop(0); NF.dust(H.x, H.y, k, 1.0); shake(2); } if (L >= 5 && t === A + 5) fire(c, { m: 0.8 }, 1); },
      /* 踏進射：前踏一大步踩裂地面，開槍後被後座力頂回半步 */
      point_shot(c, t) { const L = lv(), k = c.hh, r = c.a.mvx.r0 || (c.a.mvx.r0 = relOf('normal_1')); if (t === 1) { len(c, 28, 18); c.ghost(10); }
        if (t <= 8) { const a = MX.eo((t - 1) / 8), b = MX.eo(t / 8); MX.adv(c, 1.0 * (b - a), 0.8); trail(c, t, 3, 0.4); } MX.go(c, t, 12, 18, -0.42);
        MX.seg(c, t, [[1, 9, 'slide', 0.15, 0.62], [9, 12, 'normal_1', r * 0.7, r], [12, 99, 'normal_1', r, 1]]); c.body(t < 9 ? 0.12 : t < 12 ? 0.02 : t < 20 ? -0.16 * (1 - (t - 12) / 8) : 0, 1, t >= 9 && t < 12 ? 0.94 : 1);
        if (t === 9) { const [x, y] = fr(c, 0.4); NF.split(x, y, k, 0.6); shake(4); } if (t === 11) { fire(c, { m: 1.0, spd: 0.9, crit: L >= 5 || (L >= 3 && Math.random() < 0.3) }, 1); stop(3); } if (t === 13) NF.dust(H.x, H.y, k, 0.6); },
      /* 橫滾射：滾到敵人那一排（已同排就往前滾），起身單膝開槍並標記 */
      aim_shift(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, A = 13; if (t === 1) { len(c, 34, 23); const e = MX.tgt(c, 9, 1.7, 0); let d = e ? e.y - H.y : (IN.my || 0) * 0.9 * k; m.y0 = H.y; m.y1 = Math.abs(d) < 0.3 * k ? H.y : MX.okY(H.y, Math.max(-1.6 * k, Math.min(1.6 * k, d))); m.fw = Math.abs(m.y1 - H.y) < 0.3 * k ? 1.1 : 0.35; NF.dust(H.x, H.y, k, 0.8); }
        if (t <= A) { const a = MX.eo((t - 1) / A), b = MX.eo(t / A); MX.adv(c, m.fw * (b - a), 0.8); const ny = H.y + (m.y1 - m.y0) * (b - a); if (SC.walkable(H.x, ny)) H.y = ny; c.hop(Math.sin(t / A * Math.PI) * 0.16); c.body(b * TAU, 1, 0.86); trail(c, t, 4, 0.45); c.inv(3); } else c.body(t >= 17 && t < 23 ? -0.1 * (1 - (t - 17) / 6) : 0);
        if (t === A + 1) c.hop(0); MX.seg(c, t, [[1, A + 1, 'getup', 0.42, 0.55], [A + 1, 17, 'thrust', 0.25, 0.5], [17, 99, 'thrust', 0.55, 1]]);
        if (t === 17) { const T = L >= 3 ? 600 : 360; let n = 0; fire(c, { m: 0.8, pierce: 2, onHit: e => { if (n < (L >= 5 ? 2 : 1)) { n++; markE(e, 20, T); } } }, 1); NF.dust(H.x, H.y, k, 0.5); } },
      /* 進逼連射：一步一槍往前壓 */
      pressure_shot(c, t) { const L = lv(), n = L >= 5 ? 5 : L >= 3 ? 4 : 3, s = 6, g = 8, k = c.hh; if (t === 1) len(c, s + (n - 1) * g + 14, s + (n - 1) * g + 5);
        for (let i = 0; i < n; i++) { const f0 = s + i * g; if (t >= f0 - 5 && t < f0) { MX.adv(c, 0.11, 0.9); c.body(0.07); c.hop(Math.sin((t - f0 + 6) / 6 * Math.PI) * 0.05); }
          if (t === f0) { c.hop(0); fire(c, { m: 0.6, ang: rnd(-0.05, 0.05), onHit: slow }, 1); c.move(-0.06, 0); c.body(-0.09); NF.dust(H.x + c.f * 0.25 * k, H.y, k, 0.45); shake(2); } }
        const q = ((t + 2) % (g * 2)) / (g * 2); MX.seg(c, t, [[1, s + (n - 1) * g + 3, 'dash_attack', 0.12 + 0.55 * q, 0.12 + 0.55 * q], [s + (n - 1) * g + 3, 99, 'dash_attack', 0.7, 1]]); if (t > s + (n - 1) * g + 2) c.body(0); },
      /* 滑鏟轟：低身滑進敵人腳下，槍口朝上轟爆、敵人浮空 */
      focused_shot(c, t) { const L = lv(), k = c.hh, R = 1.1 * (L >= 3 ? 1.3 : 1), A = 13; if (t === 1) { len(c, 38, 26); NF.dust(H.x, H.y, k, 0.8); }
        if (t <= A) { const a = MX.eo((t - 1) / A), b = MX.eo(t / A); MX.adv(c, 2.2 * (b - a), 0.35); trail(c, t, 2, 0.5); if (t % 3 === 0) for (let j = 0; j < 2; j++) SF.sprP('fire_ember', H.x + rnd(-0.3, 0.3) * k, H.y - rnd(0, 0.3) * k, rnd(-2, 2) * k / 100, -rnd(1, 2.5) * k / 100, { big: rnd(0.7, 1.2), col: spk() }); c.body(-0.34, 1, 0.84); c.inv(3); } else c.body(t < 17 ? -0.2 : t < 24 ? -0.28 * (1 - (t - 17) / 7) : 0, 1, t < 17 ? 0.9 : 1);
        MX.seg(c, t, [[1, A + 1, 'slide', 0.4, 0.6], [A + 1, 18, 'rising', 0.28, 0.5], [18, 99, 'rising', 0.5, 1]]);
        if (t === 17) { const [x, y] = fr(c, 0.6); SF.gFire(H.x + c.f * 0.55 * k, H.y - 0.95 * k, c.f, 2); SF.fxSpr('tp_D3', x, y - 0.5 * k, { rot: -Math.PI / 2, f: 1, ax: 0, life: 420, s: 0.75, sx0: 0.4, sx1: 1.2, mode: 'lighter', a: 0.95, ink: 0.5 });
          NF.blast(x, y, k, 0.85 * R); NF.split(x, y, k, 0.85 * R); for (const e of c.hit({ shape: 'circle', x, y, r: R, m: 1.5, lv: 'heavy', kind: 'blunt' }) || []) { lift(e, 1.7); if (L >= 5) NF.fly(e, 1.7, 2.4, c.f); } stop(6); shake(6); } },
      /* 突肩散擊：肩膀撞進懷裡，貼身散彈轟開，自己被震退 */
      close_scatter(c, t) { const L = lv(), k = c.hh, m = c.a.mvx; if (t === 1) { len(c, 38, 28); m.ct = 0; NF.dust(H.x, H.y, k, 0.8); c.ghost(10); }
        if (!m.ct) { const e = MX.adv(c, 0.19, 0.38); trail(c, t, 3, 0.4); c.body(0.2, 1, 0.95); MX.seg(c, t, [[1, 99, 'run', 0.1 + (t % 12) / 14, 0.1 + (t % 12) / 14]]); if (t === 5) c.ghost(10); if ((e && t > 2) || t >= 10) { m.ct = t; bash(c, 0.85, 0.35, { lv: 'mid', kb: 0.1 }); stop(4); len(c, t + 28, t + 17); } return; }
        const u = t - m.ct, r = m.r0 || (m.r0 = relOf('release')); MX.go(c, u, 7, 13, -0.6); MX.seg(c, u, [[0, 6, 'release', 0.1, r], [6, 99, 'release', r, 1]]); c.body(u < 6 ? 0.16 * (1 - u / 6) : u < 14 ? -0.2 * (1 - (u - 6) / 8) : 0);
        if (u === 6) { scatter(c, L >= 3 ? 9 : 7, 0.75, { kb: L >= 5 ? 2.4 : 1.2 }); const M = muz2(c); SF.gFire(M[0], M[1], c.f, 2); SF.fxSpr('tp_D2', M[0], M[1], { f: c.f, ax: 0, life: 380, s: 0.8, sx0: 0.4, sx1: 1.2, mode: 'lighter', a: 0.8, ink: 0.4 }); const [x, y] = fr(c, 1.5); NF.dust(x, y, k, 1.4); NF.chips(x, y, k, 0.9); stop(5); shake(6); } if (u === 9 || u === 12) NF.dust(H.x, H.y, k, 0.5); },
      /* 旋身裝填：繞敵人半圈，槍托掃開四周，同時裝好下一發 */
      ramrod_load(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, A = 14; if (t === 1) { len(c, L >= 3 ? 24 : 30, L >= 3 ? 17 : 21); const e = m.e = MX.tgt(c, 2.6, 0.9); m.f0 = c.f; m.x0 = H.x; m.y0 = H.y; if (e) { m.cx = e.x; m.cy = e.y; m.R = 0.8 * k + G.bodyX(e); m.dir = SC.walkable(e.x, e.y + 0.5 * k) ? 1 : -1; } m.hit = 1; MV2.onHit(c.a); }
        if (t <= A) { const q = MX.eo(t / A), th = q * Math.PI; if (m.e) { const w = Math.min(1, t / 5), px = m.cx - m.f0 * m.R * Math.cos(th), py = m.cy + m.dir * m.R * 0.6 * Math.sin(th); MX.put(m.x0 + (px - m.x0) * w, m.y0 + (py - m.y0) * w); } else MX.adv(c, 0.06, 0.7);
          const sp = Math.cos(t / A * TAU); c.body(0.05, Math.abs(sp) < 0.2 ? 0.2 * (sp < 0 ? -1 : 1) : sp, 0.96); trail(c, t, 3, 0.5); }
        if (t === A) { c.body(0); if (m.e) { c.turn(Math.sign(m.e.x - H.x) || -m.f0); } }
        MX.seg(c, t, [[1, A + 1, 'sweep', 0.25, 0.5], [A + 1, 99, 'maintenance', 0.45, 0.95]]);
        const ox = m.e ? m.cx : H.x, oy = m.e ? m.cy : H.y; if (t === 5) { sweepAll(c, 1.35, ox, oy); ring(ox, oy, 0.9); } if (t === 8) { for (const e of c.hit({ shape: 'circle', x: ox, y: oy, r: 1.5, m: 0.7, lv: 'mid', kind: 'blunt', kb: 0.4 }) || []) NF.chips(e.x, e.y, K(e.y), 0.5); shake(3); }
        if (t === (L >= 3 ? 15 : 19)) { H.tpLd = L >= 5 ? 2 : 1; tag(L >= 5 ? '下兩發 +50%' : '下一發 +50%'); const M = muz2(c); SF.gFire(M[0] - c.f * 0.3 * k, M[1], c.f, 0); G.KF.mine(() => G.KF.glint(M[0] - c.f * 0.3 * k, H.y, 0.62, 0.45, 12)); } },
      /* 躍空轟地：往前跳起，朝地面重轟，地裂爆炸震開一圈 */
      denial_fire(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, A = 13, B = 26; if (t === 1) { len(c, 42, 31); const e = MX.tgt(c, 3.4, 1.0), rel = e ? (e.x - H.x) * c.f / k : 0; m.D = e ? Math.max(0, Math.min(2.1, rel - 1.1)) : 1.4; m.ix = H.x + c.f * (m.D + 1.15) * k; m.iy = e ? H.y + (e.y - H.y) * 0.6 : H.y; NF.dust(H.x, H.y, k, 1.0); if (G.FXREAD && G.FXREAD.landPrev) G.FXREAD.landPrev(m.ix, m.iy, A); }
        MX.go(c, t, 1, A, m.D); if (t < A) c.hop(1.0 * MX.eo(t / A)); else if (t < B) { const q = (t - A) / (B - A); c.hop((1.0 + 0.55 * q) * (1 - q * q)); if (t < A + 8) c.move(-0.05, 0); } if (t === 4 || t === 9) c.ghost(12); if (t < A) c.inv(2);
        MX.seg(c, t, [[1, 5, 'jump_start', 0.3, 1], [5, B, 'air', 0.3, 0.95], [B, 99, 'land', 0, 1]]); c.body(t < A - 4 ? 0.05 : t < A ? 0.5 : t < B ? 0.5 * (1 - (t - A) / (B - A)) - 0.1 : 0, 1, t >= B && t < B + 5 ? 0.9 : 1);
        if (t === A) { const mx = H.x + c.f * 0.75 * k, my = H.y - H.hop - 0.25 * k, dx = m.ix - mx, dy = m.iy - my; SF.gFire(mx, my, c.f, 2); SF.stab('ng_C1', mx, my, c.f, Math.hypot(dx, dy), Math.atan2(dy, Math.abs(dx)), { big: 1.8, life: 260, noFx: 1 }); }
        if (t === A + 1) { const x = m.ix, y = m.iy, kk = K(y); NF.split(x, y, kk, 1.45); NF.blast(x, y, kk, 1.15); ring(x, y, 1.3); for (const e of c.hit({ shape: 'circle', x, y, r: 1.6, m: 1.7, lv: 'heavy', kind: 'blunt', stun: L >= 5 ? 60 : 0 }) || []) NF.fly(e, 0.9, L >= 3 ? 3.0 : 2.0, Math.sign(e.x - x) || c.f); stop(9); shake(9); }
        if (t === B) { c.hop(0); NF.dust(H.x, H.y, k, 1.0); shake(3); } },
      /* 滑步貫通：壓低滑行蓄力 0.5 秒，急停射穿整排；彈道下的地面依序裂開 */
      steady_rifle(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, F = 30, r = m.r0 || (m.r0 = relOf('normal_3')); if (t === 1) { len(c, L >= 5 ? 68 : 58, L >= 5 ? 54 : 44); m.mode = 'ch'; m.ch = 0; m.fl = F; NF.dust(H.x, H.y, k, 0.8); }
        if (t <= F) { m.ch = t; const a = MX.eo((t - 1) / F), b = MX.eo(t / F); MX.adv(c, 1.5 * (b - a), 1.1); trail(c, t, 4, 0.4 + 0.3 * t / F); if (L >= 3) G.BUFF.add('armor', 1, 4); if (t % 7 === 1) { const M = muz2(c); SF.RS && SF.RS('tp_A1', M[0] - c.f * 40 * SF.uAt(H.y), M[1], { f: c.f, life: 140, s: 0.16 + 0.12 * t / F, col: spk() || '#fff0c8', a: 0.95 }); } if (t % 2 === 0) { const M = muz2(c), a2 = rnd(0, TAU), R = rnd(0.35, 0.7) * k; SF.sprP('fire_ember', M[0] + Math.cos(a2) * R, M[1] + Math.sin(a2) * R, -Math.cos(a2) * R / 12, -Math.sin(a2) * R / 12, { big: rnd(0.35, 0.6), life: 200, col: spk() }); } c.body(0.1, 1, 0.92); }
        else { m.mode = 'go'; c.body(t < 34 ? -0.04 : t < 48 ? -0.2 * (1 - (t - 34) / 14) : 0, 1, t < 34 ? 0.94 : 1); }
        MX.seg(c, t, [[1, F + 1, 'charge', 0.18, 0.5], [F + 1, 34, 'normal_3', r * 0.8, r], [34, 99, 'normal_3', r, 0.75]]); MX.go(c, t, 35, 45, -0.85); if (t > 35 && t < 45 && t % 3 === 0) NF.dust(H.x + c.f * 0.3 * k, H.y, k, 0.7);
        if (t === F + 1) { const [x, y] = fr(c, 0.4); NF.split(x, y, k, 0.65); shake(3); G.KF.mine(() => G.KF.light(H.x, H.y, 1.0, 14, 0.5, 0.6)); }
        const go = (mm, big) => { fire(c, { m: mm, pierce: 99, range: 16, spd: 1.1, onHit: e => NF.fly(e, 1.0, 2.6, c.f) }, 2); const M = muz2(c); SF.stab('ng_C1', M[0], M[1], c.f, 7 * k, 0, { big: big ? 1.7 : 1.2, life: 420 }); stop(big ? 9 : 5); shake(big ? 9 : 5);
          if (big) { const x0 = H.x, y0 = H.y, f = c.f; for (let i = 0; i < 6; i++) c.later(1 + i * 2, () => { const x = x0 + f * (1.5 + i * 1.05) * k; if (SC.walkable(x, y0)) { NF.split(x, y0, k, 0.62 + i * 0.05); } }); } };
        if (t === 34) go(1.9, 1); if (L >= 5 && t === 46) go(1.1, 0); },
      /* 折返擊：衝過敵人身後，轉身回頭一槍 */
      rifle_retreat(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, A = 9; if (t === 1) { len(c, L >= 5 ? 42 : 34, L >= 5 ? 31 : 24); const e = m.e = MX.tgt(c, 3.6, 0.9, 0); m.D = e ? (e.x - H.x) * c.f / k + 1.15 + G.bodyX(e) / k : 1.8; m.x0 = H.x; m.ya = H.y; m.yb = e ? e.y : H.y; NF.dust(H.x, H.y, k, 0.9); }
        if (t <= A) { const x1 = H.x + c.f * m.D * k / A; if (!MX.put(x1, m.ya + (m.yb - m.ya) * t / A)) MX.put(x1, H.y); c.inv(4); if (t % 2 === 0) c.ghost(12); c.body(0.22, 1.05, 0.93); trail(c, t, 3, 0.5); }
        if (t === 5) { SF.stab('ng_C1', m.x0, m.ya - 0.45 * k, c.f, Math.max(0.6, m.D) * k, 0, { big: 0.8, life: 240, noFx: 1 }); for (const e of c.hit({ shape: 'line', x: m.x0, y: m.ya, len: m.D, w: 0.5, m: 0.4, lv: 'mid', kind: 'blunt', kb: 0, stun: L >= 3 ? 60 : 0 }) || []) NF.dust(e.x, e.y, K(e.y), 0.5); }
        if (t === A + 1 && m.e) c.turn(Math.sign(m.e.x - H.x) || -c.f); if (m.e) MX.go(c, t, A + 1, A + 6, -0.45); if (t === A + 2 || t === A + 5) NF.dust(H.x - c.f * 0.2 * k, H.y, k, 0.8);
        const r = m.r0 || (m.r0 = relOf('normal_2')); MX.seg(c, t, [[1, A + 1, 'slide', 0.45, 0.6], [A + 1, 16, 'normal_2', 0.05, r], [16, 99, 'normal_2', r, 1]]); if (t > A) c.body(t < 16 ? -0.14 : t < 23 ? -0.12 * (1 - (t - 16) / 7) : 0, 1, t < 14 ? 0.92 : 1);
        if (t === 16 || (L >= 5 && t === 24)) { fire(c, { m: t === 16 ? 1.4 : 0.9, pierce: 3, hw: 0.75, kb: 0.8 }, 1); stop(4); shake(4); } },
      /* 三列掃射：從上排跑到下排，每排一槍 */
      shoulder_guard(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, G0 = 9; if (t === 1) { len(c, L >= 5 ? 50 : 40, L >= 5 ? 40 : 30); m.y0 = H.y; m.Y = [MX.okY(H.y, -0.95 * k), H.y, MX.okY(H.y, 0.95 * k), H.y]; NF.dust(H.x, H.y, k, 0.7); c.ghost(10); }
        const n = L >= 5 ? 4 : 3, i = Math.floor((t - 1) / G0), u = (t - 1) % G0; if (i < n) { if (u < 7) { MX.lane(c, u, 0, 6, m.Y[i]); c.body(0.1, 1, 0.95); c.hop(Math.sin((u + 1) / 8 * Math.PI) * 0.1); if (u === 2 || u === 5) NF.dust(H.x, H.y, k, 0.5); if (u === 3) c.ghost(8); }
          if (u === 7) { c.hop(0); fire(c, { m: 1.25, pierce: L >= 3 ? 99 : 3, range: 11 }, 1); c.body(-0.12); c.move(-0.08, 0); stop(3); shake(4); const y = H.y, x0 = H.x, f = c.f; for (let j = 0; j < 3; j++) c.later(j * 2, () => NF.dust(x0 + f * (1.4 + j * 1.3) * k, y, k, 0.55)); } } else c.body(0);
        const q = 0.12 + 0.55 * (((t + 3) % 18) / 18); MX.seg(c, t, [[1, n * G0, 'dash_attack', q, q], [n * G0, 99, 'dash_attack', 0.7, 1]]); } };
    /* ---------- 槍托返擊（唯一反擊）：前踏頂出槍托；擋中＝重砸＋貼身爆轟，沒擋到也會打出去 ---------- */
    const SD = function (c, t) { const m = c.a.mvx, L = lv(), k = c.hh; m.t = t; if (t === 1) len(c, 32, 22, 0);
      if (m.ctr) { const u = t - m.c0; MX.seg(c, u, [[0, 9, 'sweep', 0.2, 0.42], [9, 99, 'release', 0.3, 1]]); c.body(u < 4 ? -0.1 : u < 9 ? 0.22 : u < 20 ? -0.22 * (1 - (u - 9) / 11) : 0); MX.go(c, u, 2, 5, 0.35); MX.go(c, u, 11, 18, -0.6);
        if (u === 4) { bash(c, 1.15, 1.6, { kb: 0.1, stun: L >= 3 ? 60 : 20 }); const [x, y] = fr(c, 0.6); NF.split(x, y, k, 0.8); stop(7); shake(6); }
        if (u === 10) { const [x, y] = fr(c, 1.0); NF.blast(x, y, k, 0.9); fire(c, { m: 1.9, kb: 2.4, pierce: 3 }, 2); stop(7); shake(8); } if (u === 13) NF.dust(H.x, H.y, k, 0.8); return; }
      if (t === 17) { c.a.kind = 'skill'; H.st = 'skill'; H.guard = false; }   /* 接招時機只有前 16 格 */
      MX.go(c, t, 1, 7, 0.4); MX.seg(c, t, [[1, 11, 'counter', 0.1, 0.4], [11, 18, 'sweep', 0.3, 0.5], [18, 99, 'release', 0.4, 1]]); c.body(t < 9 ? -0.06 : t < 14 ? 0.14 : 0); if (t === 2) NF.dust(H.x, H.y, k, 0.4);
      if (t === 12) bash(c, 1.0, 0.7, { kb: 0.3 }); if (t === 19) { fire(c, { m: 0.6 }, 0); c.move(-0.1, 0); } };
    const SDC = function (c, e) { const m = c.a.mvx, L = lv(); if (m.ctr || (m.t || 0) > 16) return; m.ctr = 1; m.c0 = m.t || 1; c.a.T = m.c0 + 34; if (c.a.c) c.a.c.cx = [m.c0 + 22, m.c0 + 22]; MX.keep(c, m.c0 + 14); c.inv(24); if (L >= 5) { qi(10); tag('氣力 +10'); } if (e) c.turn(Math.sign(e.x - H.x) || c.f); G.KF.mine(() => G.KF.light(H.x, H.y, 1.1, 14, 0.55, 0.6)); KT.tag && KT.tag(e, '擋', '#ffe9b8'); };
    const LN = { retreat_shot: 8, point_shot: 8, pressure_shot: 6, focused_shot: 8, close_scatter: 7, steady_rifle: 8 };   /* 出手前對準敵人那一排的格數 */
    for (const id in RUN) { RUN[id] = MX.from1(RUN[id], LN[id]); RUN[id].__tp = 1; } const SD1 = MX.from1(SD); SD1.__tp = 1; SDC.__tp = 1;
    const apply = () => { const D = MV2.D.teppo; if (!D) return; for (const id in RUN) if (D[id] && D[id].run !== RUN[id]) { D[id].run = RUN[id]; if (D[id].counter) delete D[id].counter; D[id].kind = undefined; D[id].noHit = 0; }
      const d = D.stock_deflect; if (d && d.run !== SD1) { d.run = SD1; d.counter = SDC; d.kind = 'guard'; } };
    apply(); { const hs1 = G.heroStep; G.heroStep = function () { if (W.curId() === 'teppo') try { apply(); } catch (e) { } return hs1.apply(this, arguments); }; }
  }
  boot();
})();
} catch (e) { console.error('320_teppo 第2段（原312）', e); }
