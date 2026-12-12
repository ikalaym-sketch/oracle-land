/* ==========================================================================
 * 檔案    : js/342_body2.js
 * 版本    : r3.719.0  (2026-12-13)　新增：三種身法（縮地、疾駆、霧隱）＋閃身／後跳／分身距離 ×1.35
 * 說明    : 身法仍是兩顆鍵，從清單裡選兩種。
 *           ・縮地：瞬間移到最近的遠程（或術士）敵人面前；沒有遠程就找最近的敵人。起點留殘影。冷卻 4 秒。
 *           ・疾駆：按住身法鍵向前疾跑（最長 1 秒，搖桿可微調上下），正面飛來的箭和彈被刀風打散。冷卻 3 秒。
 *           ・霧隱：放煙後小退半步，周圍敵人 1 秒內失去目標、不出手。冷卻 6 秒。
 *           距離：閃身、後跳、分身（kind＝dodge）的位移倍率 ×1.35；瞬步不變。
 * 依賴    : 03_actors（startAct 身法：wp.BD／H.lastBody／GROW.distMul）、16_growth、131_foes（G.EPROJ、G.FOES_ONSCR）、76_vfx、128_bunshin（載入順序在後）
 * ========================================================================== */
(function () {
  'use strict';
  const W = G.WPN, H = G.H, SC = G.SC, GR = G.GROW, HH = () => G.HERO_H, S = y => SC.depth(y), PI = Math.PI, rnd = (a, b) => a + Math.random() * (b - a);
  if (!W || !GR) return;
  const DEFS = [
    { id: 'shukuchi', n: '縮地', a: 'shunpo', cd: 240, u: 3, d: '瞬間移到最近的遠程敵人面前（沒有遠程就找最近的敵人）' },
    { id: 'shikku', n: '疾駆', a: 'shunpo', cd: 180, u: 3, d: '按住向前疾跑（最長 1 秒），正面的箭和彈被刀風打散' },
    { id: 'kiri', n: '霧隱', a: 'backstep', cd: 360, u: 4, d: '放煙小退半步，周圍敵人 1 秒內失去目標、不出手' }];
  for (const w of W.LIST) if (w.BD) for (const d of DEFS) if (!w.BD[d.id]) { const b = Object.assign({}, d); w.body.push(b); w.BD[d.id] = b; }
  /* 距離 ×1.35（閃身、後跳、分身） */
  if (GR.distMul) { const dm0 = GR.distMul.bind(GR); GR.distMul = function (kind) { const v = dm0.apply(this, arguments); return kind === 'dodge' ? v * 1.35 : v; }; }
  const K = y => HH() * S(y);
  const alive = e => e && e.st !== 'dead' && e.hp > 0 && !e.ally && !(e.delay > 0);
  const onScr = e => (G.FOES_ONSCR ? G.FOES_ONSCR(e) : true);
  function dust(x, y, sc) { if (G.FX) G.FX.push({ k: 'dust', x, y, t: 0, life: Math.round(18 * (sc || 1)) }); }

  /* ---------- 縮地 ---------- */
  function shukuchi(a) { const k = K(H.y); let best = null, bd = 1e9, far = false;
    for (const pass of [1, 0]) { for (const e of G.E) { if (!alive(e) || !onScr(e)) continue; const rg = e._fc === 'ranged' || e._fc === 'spirit'; if (pass && !rg) continue; const d = Math.hypot(e.x - H.x, (e.y - H.y) * 1.5); if (d < bd && d < 7 * k) { bd = d; best = e; } } if (best) break; }
    a.dm = 0; if (!best) { far = true; }
    const x0 = H.x, y0 = H.y; if (G.VX && G.VX.ghost) G.VX.ghost(18); dust(x0, y0, 1);
    if (best) { const dir = Math.sign(H.x - best.x) || -(H.face || 1), tx = best.x + dir * (0.75 * K(best.y) + (G.bodyX ? G.bodyX(best) : 0)), ty = best.y; const q = (SC.snap && SC.snap(tx, ty, 'walk', 90)) || [tx, ty];
      if (SC.walkable(q[0], q[1])) { H.x = q[0]; H.y = q[1]; } H.face = Math.sign(best.x - H.x) || H.face; a.face0 = H.face; dust(H.x, H.y, 1.2); }
    H.inv = Math.max(H.inv || 0, 18); a.T = Math.min(a.T, H.t + 8); if (best) a._lock = [H.x, H.y];
    const x1 = H.x, y1 = H.y; if (G.VX && G.VX.custom && !far) G.VX.custom((o, ctx) => { const q = o.t / 12; if (q > 1) return; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(x0, y0 - 0.5 * k, x1, y1 - 0.5 * k); g.addColorStop(0, 'rgba(255,240,210,0)'); g.addColorStop(1, 'rgba(255,248,230,' + (0.8 * (1 - q)) + ')');
      ctx.strokeStyle = g; ctx.lineWidth = k * 0.05 * (1 - q * 0.7); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0 - 0.5 * k); ctx.lineTo(x1, y1 - 0.5 * k); ctx.stroke(); ctx.restore(); }, 13, 'o'); }

  /* ---------- 疾駆 ---------- */
  const heldBody = () => { const IN = G.IN, sl = W.slots ? W.slots() : null; if (!sl || !IN || !IN.down) return false; const i = (sl.M || []).indexOf('shikku'); if (i < 0) return false; return IN.down('m' + (i + 1)) || (IN.keys && IN.keys.has(i ? 'l' : 'k')); };
  function shikkuStep(a) { const k = K(H.y), f = a.face0 || H.face || 1, IN = G.IN; a.dm = 0; a._sk = (a._sk || 0) + 1;
    const hold = a._sk <= 8 || (heldBody() && a._sk <= 60); if (hold) a.T = H.t + 4; else if (!a._skEnd) { a._skEnd = 1; a.T = H.t + 6; }
    if (hold) { const sp = k * 0.11, ny = H.y + (IN && IN.my ? IN.my * k * 0.03 : 0); if (G.tryMove) G.tryMove(H, f * sp, ny - H.y); else { H.x += f * sp; H.y = ny; } if (a._sk % 3 === 0 && G.VX && G.VX.ghost) G.VX.ghost(8); if (a._sk % 5 === 0) dust(H.x - f * 0.3 * k, H.y, 0.6);
      /* 刀風：正面的飛行道具打散 */
      for (const P of (G.EPROJ || [])) { if (P.dead) continue; const rel = (P.x - H.x) * f; if (rel > -0.2 * k && rel < 1.1 * k && Math.abs(P.y - H.y) < 0.45 * k) { P.dead = 1; spark(P.x, P.y - (P.z || 0.5 * k)); } } } }
  function spark(x, y) { const k = K(y); if (G.VX && G.VX.custom) G.VX.custom((o, ctx) => { const q = o.t / 12; if (q > 1) return; ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) { const an = i / 6 * 6.283, L0 = 0.05 * k + 0.3 * k * q, L1 = L0 + 0.12 * k * (1 - q); ctx.strokeStyle = 'rgba(255,236,190,' + (1 - q) + ')'; ctx.lineWidth = k * 0.018; ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * L0, y + Math.sin(an) * L0 * 0.8); ctx.lineTo(x + Math.cos(an) * L1, y + Math.sin(an) * L1 * 0.8); ctx.stroke(); } ctx.restore(); }, 13, 'o'); }

  /* ---------- 霧隱 ---------- */
  const FOG = { until: 0, x: 0, y: 0 };
  function kiri(a) { const k = K(H.y); a.dm = 0.35; FOG.until = G.t + 60; FOG.x = H.x; FOG.y = H.y; H.inv = Math.max(H.inv || 0, 14);
    for (const e of G.E) { if (!alive(e)) continue; if (Math.hypot(e.x - H.x, (e.y - H.y) * 1.5) > 6.5 * k) continue; e.cd = Math.max(e.cd || 0, 60); e._fireT = Math.max(e._fireT || 0, G.t + 60); for (const m of ['_m1', '_m2', '_m3']) e[m] = Math.max(e[m] || 0, G.t + 60); e._kiriT = G.t + 60; }
    if (G.VX && G.VX.smoke) G.VX.smoke({ x: H.x, y: H.y, z: k * 0.4, n: 14, r: 1.2, col: '200,200,205', life: 70 });
    if (G.VX && G.VX.custom) { const x = H.x, y = H.y, P = []; for (let i = 0; i < 9; i++) P.push([rnd(-0.9, 0.9) * k, rnd(-0.3, 0.3) * k, rnd(0.35, 0.6) * k, rnd(0, 6.28)]);
      G.VX.custom((o, ctx) => { const q = o.t / 70; if (q > 1) return; ctx.save(); for (const [dx, dy, r, ph] of P) { const rr = r * (0.7 + 0.6 * Math.min(1, q * 3)), a = 0.38 * (q < 0.15 ? q / 0.15 : 1 - (q - 0.15) / 0.85), cx = x + dx + Math.sin(o.t * 0.04 + ph) * 0.1 * k, cy = y - 0.4 * k + dy - q * 0.3 * k; const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rr); g.addColorStop(0, 'rgba(222,222,228,' + a + ')'); g.addColorStop(1, 'rgba(222,222,228,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, rr, 0, 6.283); ctx.fill(); } ctx.restore(); }, 71, 'o'); } }
  /* 霧中：敵人不出手（近戰在 03 的 e.cd、遠程在 131 的 _fireT、特殊招在 139 的 _m1～3） */
  (function hkO() { if (!G.oniStep) return setTimeout(hkO, 80); const o0 = G.oniStep; G.oniStep = function (e) { if (e && e._kiriT && G.t < e._kiriT) { e.cd = Math.max(e.cd || 0, 2); e._fireT = Math.max(e._fireT || 0, G.t + 2); } return o0.apply(this, arguments); }; })();

  /* ---------- 每格：偵測身法開始 ---------- */
  let last = null;
  (function hkH() { if (!G.heroStep) return setTimeout(hkH, 50); const s0 = G.heroStep; G.heroStep = function () { const r = s0.apply(this, arguments);
      try { const a = H.act; if (a && a !== last && (a.kind === 'dodge' || a.kind === 'dash')) { last = a; const id = H.lastBody; a._b2 = id;
          if (id === 'shukuchi') shukuchi(a); else if (id === 'kiri') kiri(a); }
        if (a && a._b2 === 'shikku') shikkuStep(a);
        if (a && a._lock) { H.x = a._lock[0]; H.y = a._lock[1]; }
        if (!a) last = null; } catch (x) { console.warn('body2', x); }
      return r; }; })();
  G.BODY2 = { DEFS, FOG };
})();
