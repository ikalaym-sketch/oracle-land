/* ============================================================
 * 檔名    : 187_norm2.js
 * Version : r3.269.0  (2026-11-30)　新增。普攻 A／B 與二連（樣板：鎌鼬三兄弟、鬼王、河童大將）、頭目強制出招、一般怪二連
 * 內容    : ・四種出招：近身（X 斬）、飛出去（飛行物）、落下（預警圈→從上方落下→裂地碎石）、震地（腳下預警→地裂擴散→碎石噴飛）。
 *           ・二連：基本 40%，生命低於 50% 再 +30%；每下照單招傷害。
 *               近身：站定，兩下間隔約 0.7 秒，中間轉身並往前踏半步，第二下換角度（交叉成 X），收招完才能動。
 *               非近身：施放完就能動；1 秒後同一招再來一次（重新瞄準、有預警），不用再播施放動作。
 *           ・頭目在射程內超過 2.5 秒沒出招 → 強制從普攻 A／B 挑一招（只對有普攻表的頭目）。
 *           ・一般怪：普攻打完有同樣的二連機率，第二下換角度（交叉成 X），中間不移動。
 * 依賴    : 26_boss（B.api、B.enc、B.onBegin）、88_rune（G.AFX）、139_foeai（FOEAI.meleeFx）、03_actors（oniStep 的 atk 狀態）。
 * ============================================================ */
(function () {
  'use strict';
  const H = G.H, SC = G.SC;
  const X2 = e => { const r = e.hp / e.hpMax; return Math.random() < 0.4 + (r < 0.5 ? 0.3 : 0); };   /* 二連機率 */
  /* ---------- 普攻表（頭目 id → 角色 id → [A, B]）：an＝動作、fx＝[圖集, 特效]、t＝類型 ---------- */
  const NA = {
    kama: { kama1: [{ an: 'spin', fx: ['fx_common', 'weapon_claw_b'], t: 'melee' }, { an: 'storm', fx: ['b_kama', 'kama_spin_wake'], t: 'melee', ring: 1 }],
      kama2: [{ an: 'throw', fx: ['b_kama', 'kama_flying_sickle'], t: 'proj' }, { an: 'bamboo', fx: ['b_kama', 'kama_bamboo_impact'], t: 'fall' }] },
    oni: { oniking: [{ an: 'sweep', fx: ['fx_common', 'weapon_cut_b'], t: 'melee' }, { an: 'slam', fx: ['x2_core', 'fx_crack_l'], t: 'quake' }] },
    kappa: { kappataisho: [{ an: 'bow', fx: ['b_kappa', 'kappataisho_tide_wave'], t: 'melee', far: 1 }, { an: 'shiko', fx: ['b_kappa', 'kappataisho_falls_column'], t: 'fall' }] } };
  G.NORM2 = { NA };
  const J = [];   /* 延後的第二下（非近身） */
  let A = null;   /* B.api */
  const AF = () => G.AFX;
  const S = s => Math.round(s * 60);
  const big = e => G.HERO_H * SC.depth(e.y) * (e.size || 1);
  const hk = y => G.HERO_H * SC.depth(y);
  function face(e) { if (Math.abs(H.x - e.x) > 4) e.face = Math.sign(H.x - e.x); }
  /* 共用：碎石噴飛＋揚塵＋震動 */
  /* 碎石：x2_core 的 fx_debris 是 4 種石塊（不是動畫）→ 當粒子拋出去：往外飛、拋物線落地、彈一下後淡出 */
  function debris(x, y, k, n) { n = n || 10; const F = AF(); if (G.ICO && G.ICO.burst) G.ICO.burst({ x, y }, 'fxp_rock_chip', Math.round(n / 2), { z: 0.35 });
    if (F) F.play('x2_core', 'fx_dust', { x, y, size: k * 2.2, by: 'w', sy: 0.45, tpf: 4, a: 0.7, tint: '196,168,128', layer: 'g' });   /* 貼地揚塵環（染成土色） */
    if (!F || !G.KF || !G.KF.add) return;
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, sp = k * (0.025 + Math.random() * 0.035), vx = Math.cos(a) * sp, vy = Math.sin(a) * sp * 0.4, v0 = k * (0.05 + Math.random() * 0.05), g = k * 0.0035, fi = i % 4, sz = k * (0.12 + Math.random() * 0.12), rot = (Math.random() - 0.5) * 0.3, life = 46;
      G.KF.add(life, 'o', (c, u) => { let z = v0 * u - g * u * u / 2, bx = 0; const tl = 2 * v0 / g; if (u > tl) { const u2 = u - tl; z = Math.max(0, v0 * 0.3 * u2 - g * u2 * u2 / 2); bx = 1; }
        const px = x + vx * Math.min(u, tl * 1.3), py = y + vy * Math.min(u, tl * 1.3) - z; F.fr('x2_core', 'fx_debris', fi, px, py, { size: sz, ang: rot * Math.min(u, tl) * (bx ? 0.3 : 1), a: Math.min(1, (life - u) / 10) }); }); } }
  function crack(x, y, k, s) { if (AF()) AF().play('x2_core', s || 'fx_crack_m', { x, y, size: k, by: 'w', sy: 0.55, tpf: 5, hold: 20, layer: 'g' }); }
  /* ---------- 每一下的實際效果 ---------- */
  function meleeHit(e, d, second) { const k = big(e), x = e.x + e.face * k * 0.85, y = e.y - k * 0.45;
    const ang = (second ? -0.75 : 0.55) * (d.ring ? 0 : 1);   /* 第二下換角度 → 交叉成 X */
    if (AF()) AF().play(d.fx[0], d.fx[1], { x: d.ring ? e.x : x, y: d.ring ? e.y - k * 0.15 : y, size: k * (d.ring ? 2.2 : d.far ? 2.4 : 2.0), by: 'w', flip: e.face < 0, ang: e.face < 0 ? -ang : ang, tpf: 3, sy: d.ring ? 0.5 : undefined });
    const ok = d.ring ? A.inCircle(e.x, e.y, k * 1.25) : A.inCircle(e.x + e.face * k * (d.far ? 1.3 : 0.8), e.y, k * (d.far ? 1.2 : 0.95)); if (ok) A.hit(e, 1.1); G.SC.shake = Math.max(G.SC.shake || 0, 3); }
  function fallAt(e, d, x, y) { const k = hk(y);
    if (AF()) AF().play(d.fx[0], d.fx[1], { x, y: y + k * 0.05, size: k * 1.9, by: 'h', anc: 'b', tpf: 3 });
    crack(x, y, k * 1.6); debris(x, y, k, 8); G.SC.shake = Math.max(G.SC.shake || 0, 5); if (A.inCircle(x, y, k * 0.9)) A.hit(e, 1.2); }
  function quakeAt(e, d, x, y) { const k = big(e);
    crack(x, y, k * 2.6, d.fx[1]); setTimeout(() => crack(x + e.face * k * 0.6, y, k * 1.6, 'fx_crack_glow_m'), 120);   /* 地裂往外擴散 */
    debris(x, y, k, 16); G.SC.shake = Math.max(G.SC.shake || 0, 8); if (A.inCircle(x, y, k * 1.7)) A.hit(e, 1.25); }
  function projFrom(e, d) { const k = big(e), sx = e.x + e.face * k * 0.6, sy = e.y - k * 0.5, tx = H.x, ty = H.y - hk(H.y) * 0.45, L = Math.hypot(tx - sx, ty - sy) || 1, sp = hk(H.y) * 0.16, life = Math.max(12, Math.min(90, Math.round(L / sp) + 8));
    const ux = (tx - sx) / L, uy = (ty - sy) / L, p = { e, x: sx, y: sy, t: 0, life, hit: 0 };
    if (AF()) AF().play(d.fx[0], d.fx[1], { at: u => { const q = Math.min(u, life); return [sx + ux * sp * q, sy + uy * sp * q, 0]; }, size: k * 0.9, by: 'w', flip: ux < 0, tpf: 3, loop: 99, fade: 4 });
    J.push({ k: 'proj', p, ux, uy, sp }); }
  /* ---------- 登錄成頭目的招式 ---------- */
  function mvDef(d) {
    if (d.t === 'melee') return {
      go(e, m) { face(e); A.play(e, d.an); const k = big(e); A.circle(e.x + e.face * k * (d.ring ? 0 : 0.8), e.y, k * (d.ring ? 1.25 : d.far ? 1.2 : 0.95), S(0.55)); m.W = S(0.55); m.two = X2(e); },
      step(e, m) { if (m.t === m.W) meleeHit(e, d, 0);
        if (!m.two) return m.t >= m.W + S(0.45);
        const t2 = m.W + S(0.7); if (m.t === t2 - S(0.3)) { face(e); A.play(e, d.an); const k = big(e), nx = e.x + e.face * k * 0.3; if (SC.walkable(nx, e.y) && Math.abs(H.x - e.x) > k * 0.6) e.x = nx; }   /* 兩下中間：轉身、踏半步 */
        if (m.t === t2) meleeHit(e, d, 1); return m.t >= t2 + S(0.45); } };
    if (d.t === 'proj') return {
      go(e, m) { face(e); A.play(e, d.an); m.W = S(0.5); m.two = X2(e); A.lane(e.x, e.y, H.x, H.y, hk(H.y) * 0.4, m.W); },
      step(e, m) { if (m.t === m.W) { projFrom(e, d); if (m.two) J.push({ k: 'again', e, d, t: S(1), warn: S(0.4) }); } return m.t >= m.W + S(0.35); } };
    if (d.t === 'fall') return {
      go(e, m) { face(e); A.play(e, d.an); m.W = S(0.7); m.x = H.x; m.y = H.y; m.two = X2(e); A.circle(m.x, m.y, hk(m.y) * 0.9, m.W); },
      step(e, m) { if (m.t === m.W) { fallAt(e, d, m.x, m.y); if (m.two) J.push({ k: 'again', e, d, t: S(1), warn: S(0.6) }); } return m.t >= m.W + S(0.4); } };
    if (d.t === 'quake') return {
      go(e, m) { face(e); A.play(e, d.an); m.W = S(0.7); m.two = X2(e); A.circle(e.x, e.y, big(e) * 1.7, m.W); },
      step(e, m) { if (m.t === m.W) { quakeAt(e, d, e.x, e.y); if (m.two) J.push({ k: 'again', e, d, t: S(1), warn: S(0.5) }); } return m.t >= m.W + S(0.4); } };
  }
  /* 延後第二下與飛行物（每格） */
  function tick() { const B = G.BOSS; for (const j of J) { j.t--;
      const e = j.e || (j.p && j.p.e), live = e && e.st !== 'dead' && B.enc && !B.enc.done;
      if (!live) { j.dead = 1; continue; }
      if (j.k === 'proj') { const p = j.p; p.t++; p.x += j.ux * j.sp; p.y += j.uy * j.sp; if (!p.hit && A.inCircle(p.x, p.y + hk(H.y) * 0.45, hk(H.y) * 0.5)) { p.hit = 1; A.hit(e, 1.0); } if (p.t >= p.life) j.dead = 1; continue; }
      if (j.k === 'again') { const d = j.d;
        if (j.t === j.warn) { j.x = d.t === 'quake' ? e.x : H.x; j.y = d.t === 'quake' ? e.y : H.y; if (d.t === 'proj') A.lane(e.x, e.y, H.x, H.y, hk(H.y) * 0.4, j.warn); else A.circle(j.x, j.y, d.t === 'quake' ? big(e) * 1.7 : hk(j.y) * 0.9, j.warn); }
        if (j.t <= 0) { j.dead = 1; if (d.t === 'proj') projFrom(e, d); else if (d.t === 'fall') fallAt(e, d, j.x, j.y); else quakeAt(e, d, j.x, j.y); } } }
    for (let i = J.length - 1; i >= 0; i--) if (J[i].dead) J.splice(i, 1); }
  /* 強制出招：射程內 2.5 秒沒出招 */
  function force() { const B = G.BOSS, enc = B && B.enc; if (!enc || enc.done || G.DLG.active() || G.mode !== 'play') return; const T = NA[enc.id]; if (!T) return;
    for (const e of enc.units) { if (e.st === 'dead' || e.ally || !T[e.actor]) continue;
      if (e.mv || e.open > 0 || e.rec > 0 || e.stun > 0 || e.st === 'hurt' || e.dizzy) { e._idle = 0; continue; }
      const k = big(e), d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.6); if (d > k * 4.5) { e._idle = 0; continue; }
      if (++e._idle >= S(2.5)) { e._idle = 0; A.begin(e, Math.random() < 0.5 ? 'nA' : 'nB'); } } }
  (function hkB(n) { n = n || 0; const B = G.BOSS; if (!B || !B.api || !B.start || !G.fxStep) { if (n < 400) setTimeout(() => hkB(n + 1), 50); return; } A = B.api;
    const bs0 = B.start; B.start = function (id) { const enc = bs0.apply(this, arguments); try { const T = NA[id];
        if (enc && T) { const D = enc.D; D.mv = D.mv || {}; for (const u of enc.units) { const L = T[u.actor]; if (!L) continue; D.mv['nA'] = D.mv['nA'] || mvDef(L[0]);
            /* 同一隻頭目有多位角色（鎌鼬）時，招式依角色分開 */ D.mv['nA_' + u.actor] = mvDef(L[0]); D.mv['nB_' + u.actor] = mvDef(L[1]);
            if (u.def0 && u.def0.moves && !u.def0._n2) { u.def0._n2 = 1; u.def0.moves = u.def0.moves.concat(['nA_' + u.actor, 'nB_' + u.actor]); } }
          const mv0 = D.mv; for (const k of ['nA', 'nB']) mv0[k] = { go(e, m) { const r = mv0[k + '_' + e.actor]; m.k = k + '_' + e.actor; return r && r.go(e, m); }, step(e, m) { const r = mv0[m.k]; return r ? r.step(e, m) : true; } }; } }
      catch (x) { console.warn('norm2', x); } return enc; };
    const ob0 = B.onBegin; B.onBegin = function (e, m) { if (e) e._idle = 0; return ob0 && ob0.apply(this, arguments); };
    const fs0 = G.fxStep; G.fxStep = function () { fs0.apply(this, arguments); try { if (J.length) tick(); force(); } catch (x) { console.warn('norm2 tick', x); } }; })();
  /* ======================= 一般怪：普攻二連（交叉成 X） ======================= */
  (function hkO() { if (!G.oniStep || !G.FOEAI || !G.FOEAI.meleeFx) return setTimeout(hkO, 60);
    const os0 = G.oniStep; G.oniStep = function (e) { const was = e && e.st === 'atk' && !e.mv && !e.bb && !e.boss; const r = os0.apply(this, arguments);
      if (was && e.st === 'walk' && !e.mv && e.hp > 0 && !e.ally && !e.stun) {
        if (!e._x2 && X2(e)) { e._x2 = 1; face(e); e.st = 'atk'; e.t = 0; e.atkHit = false; e.hold = 0; e.atkMs = 1400; }   /* 第二下：約 0.67 秒後判定，中間不移動 */
        else { e._x2 = 0; } }
      return r; };
    const mf0 = G.FOEAI.meleeFx; G.FOEAI.meleeFx = function (e) { if (!e || !e._x2) return mf0.apply(this, arguments); const A0 = G.AFX, p0 = A0 && A0.play;
      if (!p0) return mf0.apply(this, arguments); A0.play = function (u, n, o) { if (o && o.ang !== undefined) o = Object.assign({}, o, { ang: -(o.ang || 0) - (e.face < 0 ? -0.7 : 0.7) }); return p0.call(this, u, n, o); };
      try { return mf0.apply(this, arguments); } finally { A0.play = p0; } }; })();
})();
