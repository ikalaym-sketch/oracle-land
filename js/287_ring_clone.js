/* ==========================================================================
 * 檔案    : js/287_ring_clone.js
 * 版本    : r3.541.0  (2026-12-06)　召喚物與分身會打訓練場叫出來的怪
 * 舊版    : r3.539.0  (2026-12-06)　召喚鐵炮隊改合戰鐵砲足輕圖；足輕與金戒指分身對齊判定寬度，子彈不再打空
 * 舊版    : r3.536.0  (2026-12-06)　薙刀普攻去舊特效、千本櫻花瓣分散、分身防卡走、和弓平行箭前移
 * 舊版    : r3.535.0  (2026-12-06)　和弓/鐵炮不斜射、舊特效不再疊、鐵炮12招重做
 * 舊版    : r3.530.0  (2026-12-06)　和弓重整：移除四特技；三連矢改破壞矢、追魂矢改蓄力擊退→後跳→多支追魂矢、爆裂矢補 Lv7/10；12 招重做＋Lv3/Lv5＋說明；奧義落箭加倍；薙刀技能說明不再亂跳；金戒指分身出手補上刀光
 * 舊版    : r3.476.0  (2026-12-05)　新增：閃爍的金戒指——普攻命中 30% 召喚分身（10 秒、自動普攻）
 * 說明    : ・觸發：裝備「閃爍的金戒指」（vp_ring），主角普攻（H.act.kind＝atk）命中時 30% 機率；冷卻 15 秒；場上最多 1 個。
 *           ・分身：持續 10 秒（最後 0.5 秒淡出）。自己找 10 身高內最近的敵人 → 跑過去 → 依目前武器的普攻段數輪流出手；沒敵人就跟在主角身後。
 *             近戰：出手時間 45% 打前方 1.3 身高扇形內的敵人；和弓／火槍：站在 4 身高外放箭／開槍（VX.shot）。傷害＝主角攻擊 50%（每下）。
 *             不會被打、不佔出手名額、不觸發其他裝備效果（傷害帶 rune 標記）。
 *           ・外觀：畫的時候把主角的位置／動作暫時換成分身的，直接呼叫 G.drawHero——跟主角目前的外觀、武器、職業外觀完全一致；半透明＋腳下紅光。
 *           ・效能：分身放在 G.NPC（跟角色一起依 y 排序繪製），每格只算一個單位；換地圖清空。
 * 依賴    : 03_actors（drawHero／heroFrame／drawNpc／damageOni）、12_anim、13_weapons（WPN.unit／cur／actK）、76_vfx（VX.shot）、100_meibutsu（ON）
 * ========================================================================== */
'use strict';
(function () {
  const H = G.H, SC = G.SC, A = G.ANIM, HH = () => G.HERO_H, S = y => SC.depth(y), TK = 1000 / 60;
  const P = 0.3, CD = 900, LIFE = 600, DMG = 0.5;
  const on = () => { try { return !!G.MEIBUTSU.ON().vp_ring; } catch (x) { return false; } };
  let C = null, cd = 0;
  const foes = () => G.E.filter(e => e && e.st !== 'dead' && e.hp > 0 && !e.ally && (e.delay || 0) <= 0 && e.alpha !== 0);   /* r3.541：訓練場叫出來的怪（e.train）也要打 */
  const ranged = () => /yumi|teppo/.test(G.WPN.curId() || '');
  function clip(n) { const u = G.WPN.unit(); const r = u && u.act[n]; if (r && !r._p && G.WPN.patchAct) G.WPN.patchAct(n, r); return r; }
  const ticks = r => r.c && r.c.dur ? r.c.dur : Math.max(6, Math.round(A.dur(r) / TK));
  function spawn() { const k = HH() * S(H.y), x0 = H.x - H.face * k * 0.7, y0 = H.y + k * 0.25, q = (SC.snap && SC.snap(x0, y0, 'walk', 80)) || [H.x, H.y];
    C = { ringClone: 1, st: 'decoy', name: '', x: q[0], y: q[1], face: H.face, t: 0, life: LIFE, cst: 'idle', ms: 0, act: null, at: 0, ci: 0, wait: 10, tg: null, hp: 1, hpMax: 1 };
    G.NPC.push(C); if (G.VX && G.VX.ring) G.VX.ring({ x: C.x, y: C.y, r0: 0.2, r1: 1.2, lw: 0.1, life: 16, col: '255,70,70' }); }
  function kill() { if (!C) return; const c = C; C = null; G.NPC = G.NPC.filter(n => n !== c); }
  /* 觸發：主角普攻命中 */
  (function hk() { if (!G.damageOni || !G.MEIBUTSU) return setTimeout(hk, 80); const d0 = G.damageOni;
    G.damageOni = function (e, m, big, fc, opt) { const h0 = e && e.hp, r = d0.apply(this, arguments);
      try { if (!C && cd <= 0 && e && e.hp < h0 && !e.ally && !(opt && (opt.party || opt.rune)) && H.act && H.act.kind === 'atk' && G.mode === 'play' && on() && Math.random() < P) { cd = CD; spawn(); } } catch (x) {}
      return r; }; })();
  /* 出手 */
  function hit(c) { const k = HH() * S(c.y), D = { rune: 1, clone: 1 };
    if (ranged()) { const t = c.tg; if (!t || !G.VX || !G.VX.shot) return; const teppo = G.WPN.curId() === 'teppo', z = k * (teppo ? 0.62 : 0.7), dx = t.x - c.x, dy = t.y - c.y, d = Math.hypot(dx, dy) || 1, sp = HH() * S(c.y) * (teppo ? 0.75 : 0.3);
      G.VX.shot({ k: teppo ? 'bullet' : 'arrow', x: c.x + c.face * k * 0.6, y: c.y, z, vx: (Math.sign(dx) || c.face) * sp, vy: 0, range: k * 9, pierce: 1,  col: teppo ? '255,190,100' : '255,240,200', trail: teppo ? 0 : 4,
        onHit: e => { G.damageOni(e, DMG, false, false, D); if (G.VX.impact) G.VX.impact(e, 'light', teppo ? 'shot' : 'arrow'); } }); return; }
    try { if (G.SLASHFX && G.SLASHFX.cloneFx) G.SLASHFX.cloneFx(c.x, c.y, c.face, (c.ci || 1) - 1); } catch (x) {}   /* r3.530.0：分身出手畫普攻刀光 */
    let n = 0; for (const e of foes()) { const dx = (e.x - c.x) * c.face, bx = G.bodyX ? G.bodyX(e) : 0; if (dx > -k * 0.3 && dx < k * 1.3 + bx && Math.abs(e.y - c.y) < k * 0.45 + bx * 0.3) { G.damageOni(e, DMG, false, false, D); n++; } }
    if (n && G.VX && G.VX.impact && c.tg && c.tg.hp > 0) G.VX.impact(c.tg, 'light', 'cut'); }
  function walk(c, tx, ty, run) { const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy); if (d < 5) { c.cst = 'idle'; c.stk = 0; return true; }
    const sp = (run ? 3.0 : 2.2) * S(c.y), nx = c.x + dx / d * sp, ny = c.y + dy / d * sp * 0.75, x0 = c.x, y0 = c.y; if (SC.walkable(nx, ny)) { c.x = nx; c.y = ny; } else if (SC.walkable(nx, c.y)) c.x = nx; else if (SC.walkable(c.x, ny)) c.y = ny;
    else { const px = -dy / d * sp, py = dx / d * sp * 0.75, sg = c.sg || (c.sg = Math.random() < 0.5 ? 1 : -1); if (SC.walkable(c.x + px * sg, c.y + py * sg)) { c.x += px * sg; c.y += py * sg; } else c.sg = -sg; }   /* r3.536：正面被擋就沿牆側移 */
    c.face = Math.sign(dx) || c.face; c.cst = 'walk'; c.run = run;
    if (Math.hypot(c.x - x0, c.y - y0) < sp * 0.3) { if ((c.stk = (c.stk || 0) + 1) > 24) { c.stk = 0; if (c.tg) { c.bad = c.tg; c.badT = c.t + 180; } c.tg = null; c.cst = 'idle'; c.wait = 10; } } else c.stk = 0;   /* 原地走 0.4 秒：放棄這個目標 3 秒，避免一直原地踏步 */
    return false; }
  function step(c) { c.t++; c.ms += TK; const k = HH() * S(c.y);
    if (c.act) { c.at++; if (!c.hit && c.at >= Math.round(c.act.T * (ranged() ? 0.5 : 0.45))) { c.hit = 1; hit(c); } if (c.at >= c.act.T) { c.act = null; c.wait = ranged() ? 14 : 6; c.cst = 'idle'; } return; }
    if (c.wait > 0) c.wait--;
    if (!c.tg || c.tg.st === 'dead' || c.tg.hp <= 0 || c.t % 20 === 0) { let b = null, bd = HH() * 10; for (const e of foes()) { if (e === c.bad && c.t < c.badT) continue; const d = Math.hypot(e.x - c.x, (e.y - c.y) * 1.4); if (d < bd) { bd = d; b = e; } } c.tg = b; }
    const e = c.tg;
    if (!e) { const hx = H.x - H.face * k * 0.9, hy = H.y + k * 0.2; if (Math.hypot(hx - c.x, hy - c.y) > k * 0.4) walk(c, hx, hy, Math.hypot(hx - c.x, hy - c.y) > k * 2); else { c.cst = 'idle'; c.face = H.face; } return; }
    const bx = G.bodyX ? G.bodyX(e) : 0, R = ranged(), want = R ? k * 4 : k * 0.75 + bx, dx = e.x - c.x, dy = e.y - c.y, d = Math.hypot(dx, dy * 1.4);
    if ((R ? d <= k * 5.5 && Math.abs(dy) < 15 * S(c.y) * Math.max(0.8, e.ratio || 1) : d <= want + k * 0.15 && Math.abs(dy) < k * 0.35)) { c.face = Math.sign(dx) || c.face; c.cst = 'idle';
      if (c.wait <= 0) { const L = (G.WPN.cur() && G.WPN.cur().combo) || []; const n = L[c.ci % Math.max(1, L.length)], r = n && clip(n); c.ci++;
        if (r) { c.act = { name: n, r, T: ticks(r), kind: 'atk' }; c.at = 0; c.hit = 0; c.cst = 'atk'; } } }
    else walk(c, e.x - Math.sign(dx || 1) * want, e.y, d > k * 2.5); }
  /* 每格：計時、分身行動 */
  (function hs() { if (!G.heroStep) return setTimeout(hs, 60); const hs0 = G.heroStep; G.heroStep = function () { const r = hs0.apply(this, arguments);
      try { if (cd > 0) cd--; if (C) { if (!on() || C.t >= C.life) kill(); else step(C); } } catch (x) { console.warn('ring clone', x); kill(); }
      return r; }; })();
  /* 畫：把主角狀態換成分身的，呼叫 drawHero（外觀、武器、職業外觀都跟主角一樣） */
  const KEYS = ['x', 'y', 'face', 'act', 'st', 't', 'ms', 'run', 'hop', 'recov', 'lastFr', 'lastN', 'inv', 'loaded', '_hid', 'guard', 'combo', 'flash'];
  let drawing = 0;
  (function hd() { if (!G.drawNpc || !G.drawHero) return setTimeout(hd, 60); const dn0 = G.drawNpc;
    G.drawNpc = function (n) { if (!n || !n.ringClone) return dn0.apply(this, arguments); if (drawing) return; const c = n, ctx = G.ctx, s = S(c.y), k = HH() * s;
      const fa = Math.min(1, c.t / 10) * Math.min(1, (c.life - c.t) / 30);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 * fa * (0.75 + 0.25 * Math.sin(G.t * 0.15)); const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, k * 0.45);
      g.addColorStop(0, 'rgba(255,60,60,1)'); g.addColorStop(1, 'rgba(255,60,60,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(c.x, c.y, k * 0.45, k * 0.13, 0, 0, 6.283); ctx.fill(); ctx.restore();
      const bak = {}; for (const q of KEYS) bak[q] = H[q];
      H.x = c.x; H.y = c.y; H.face = c.face; H.act = c.act; H.st = c.act ? 'atk' : c.cst; H.t = c.at; H.ms = c.ms; H.run = !!c.run; H.hop = 0; H.recov = 0; H.inv = 0; H.loaded = 0; H._hid = 0; H.guard = false; H.flash = 0;
      drawing = 1; ctx.save(); ctx.globalAlpha = 0.72 * fa;
      try { G.drawHero(); } catch (x) {} finally { ctx.restore(); drawing = 0; for (const q of KEYS) H[q] = bak[q]; } }; })();
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { C = null; return en0(id); };
  G.RINGCLONE = { get c() { return C; }, spawn, kill, get cd() { return cd; }, rst: () => { cd = 0; } };
})();
