/* ==========================================================================
 * 檔案    : js/341_fx_read.js
 * 版本    : r3.717.0  (2026-12-13)　架勢可讀性：架著＝刃上游光＋身前一彎淡光（鐵砲加淡準線），鬆開即消失；接住＝接觸點八道火花＋白芯，6 格後第二道亮線
 * 舊版    : r3.716.0  (2026-12-13)　新增：戰鬥可讀性特效（依《六武器實戰評測》第一批美術細節）
 * 說明    : 不畫線框、不畫圓圈；一律用光點、塵、火星這類跟著動作走的短暫效果。
 *           1. 傷害數字：技能／奧義第 3 下起，一般小傷害不再個別跳字（合計與最後一擊照舊）；數字往敵人外側飄，碰到按鍵範圍自動讓開。
 *           2. 預示：天弓＝天上先落一道引導光到中心，邊緣零星落下光點；焙烙火矢＝落點先迸火星。（落脊的落點裂紋在 306）
 *           3. 位移：衝刺類招式起點留殘影、腳下踢起塵；後退類先在落腳處揚一小撮塵。
 *           4. 命中分級：同一招多段命中，第一下照原本強度，之後降一級（亮度、碎屑變小）。
 *           6. 狀態放到角色身上：鐵砲普攻裝填成功（下一發強化）＝槍口持續冒小火星，射出後熄。
 *           7. 準星：滿弦、穩膛蓄力時，武器前方兩道細光逐漸合攏，蓄滿合成一點。
 * 依賴    : 03_actors（NUMS、heroStep、drawHero）、208_dmgnum（G.DNUM）、111_katana_fx（G.KF）、76_vfx（VX.ghost／impact）、330_combo2（CMB2.RL）、04_ui（UI.B 按鍵位置）
 * ========================================================================== */
(function () {
  'use strict';
  const H = G.H, SC = G.SC, HH = () => G.HERO_H, S = y => SC.depth(y), rnd = (a, b) => a + Math.random() * (b - a), PI = Math.PI;
  const wid = () => (G.WPN && G.WPN.curId && G.WPN.curId()) || '';
  const FX = G.FXREAD = { on: true };

  /* ---------- 1. 傷害數字 ---------- */
  (function hkD(n) { n = n || 0; if (!G.damageOni || !G.DNUM) { if (n < 400) setTimeout(() => hkD(n + 1), 60); return; } const d0 = G.damageOni;
    G.damageOni = function (e, mult, big, fc, opt) { const n0 = G.NUMS.length, r = d0.apply(this, arguments);
      try { const a = H.act; if (FX.on && a && !(opt && (opt.party || opt.rune)) && (a.kind === 'skill' || a.kind === 'ult') && G.NUMS.length > n0) {
          a._fxN = (a._fxN || 0) + 1; const nn = G.NUMS[G.NUMS.length - 1];
          if (a._fxN >= 3 && nn && typeof nn.v === 'number' && !nn.crit && !nn._kl && !nn.hurt && !nn._sm) G.NUMS.pop(); } } catch (x) {}
      return r; }; })(0);
  function btnHit(sx, sy) { const B = G.UI && G.UI.B; if (!B) return null; for (const k in B) { const b = B[k]; if (!b || b.x == null || !b.r) continue; const d = Math.hypot(sx - b.x, sy - b.y), need = b.r + 34; if (d < need) return [b, d, need]; } return null; }
  (function hkN() { if (!G.fxStep) return setTimeout(hkN, 50); const f0 = G.fxStep; G.fxStep = function () { const r = f0.apply(this, arguments);
      try { if (FX.on && G.NUMS.length) { const Z = (SC.view && SC.view().Z) || 1;
          for (const n of G.NUMS) { if (n.hurt || n.gold || typeof n.v !== 'number') continue;
            if (n._vx === undefined) n._vx = (Math.sign(n.x - H.x) || 1) * rnd(0.5, 0.9);
            if (n.t < 18) n.x += n._vx * (1 - n.t / 18);
            if (n.t <= 24 && SC.toScreen) { const p = SC.toScreen(n.x, n.y), hb = btnHit(p.x, p.y); if (hb) { const [b, d, need] = hb, ux = (p.x - b.x) / (d || 1), uy = (p.y - b.y) / (d || 1), push = (need - d) / Z; n.x += (ux || -1) * push; n.y += (uy || -1) * push; } } } } } catch (x) {}
      return r; }; })();

  /* ---------- 共用：短暫的世界座標特效 ---------- */
  const KF = () => G.KF;
  const add = (life, draw) => { const VX = G.VX; if (VX && VX.custom) VX.custom((o, ctx) => { const u = o.t; if (u > life) return; ctx.save(); try { draw(ctx, u, u / life); } finally { ctx.restore(); } }, life + 1, 'o'); };
  function softDot(ctx, x, y, r, a, col) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,252,236,' + a + ')'); g.addColorStop(0.35, 'rgba(' + col + ',' + (a * 0.8) + ')'); g.addColorStop(1, 'rgba(' + col + ',0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill(); }

  /* ---------- 2. 預示 ---------- */
  function nearFoe(maxK) { const k = HH() * S(H.y); let best = null, bd = 1e9; for (const e of G.E) { if (!e || e.st === 'dead' || e.ally || e.delay > 0) continue; const d = Math.abs(e.x - H.x) + Math.abs(e.y - H.y) * 1.5; if (d < bd && d < maxK * k) { bd = d; best = e; } } return best; }
  function tenkyu() { const k = HH() * S(H.y), e = nearFoe(9), cx = e ? e.x : H.x + (H.face || 1) * 3 * k, cy = e ? e.y : H.y, kk = HH() * S(cy);
    /* 引導光：從天上落到中心，落地後留一團柔光 */
    add(34, (ctx, u) => { ctx.globalCompositeOperation = 'lighter'; const q = Math.min(1, u / 8), top = cy - 7 * kk, y1 = top + (cy - top) * q, a = u < 8 ? 0.9 : Math.max(0, 0.9 * (1 - (u - 8) / 26));
      const g = ctx.createLinearGradient(cx, top, cx, y1); g.addColorStop(0, 'rgba(255,240,200,0)'); g.addColorStop(1, 'rgba(255,248,225,' + a + ')'); ctx.strokeStyle = g; ctx.lineWidth = kk * 0.08; ctx.lineCap = 'round'; ctx.shadowColor = 'rgba(255,220,150,.9)'; ctx.shadowBlur = kk * 0.3; ctx.beginPath(); ctx.moveTo(cx, top); ctx.lineTo(cx, y1); ctx.stroke();
      if (u >= 8) { ctx.save(); ctx.translate(cx, cy); ctx.scale(1, 0.38); softDot(ctx, 0, 0, kk * (0.5 + 0.25 * Math.min(1, (u - 8) / 10)), a * 0.55, '255,214,140'); ctx.restore(); } });
    /* 邊緣：零星落下的光點（不畫圈） */
    for (let i = 0; i < 9; i++) { const ang = (i / 9) * 6.283 + rnd(-0.25, 0.25), R = 1.3 * kk * rnd(0.85, 1.05), px = cx + Math.cos(ang) * R, py = cy + Math.sin(ang) * R * 0.4, d0 = 6 + Math.floor(rnd(0, 16));
      add(d0 + 26, (ctx, u) => { const t = u - d0; if (t < 0) return; ctx.globalCompositeOperation = 'lighter'; const q = Math.min(1, t / 16), y = py - (1 - q) * 1.6 * kk, a = t < 16 ? 0.85 : Math.max(0, 0.85 * (1 - (t - 16) / 10));
        ctx.strokeStyle = 'rgba(255,236,190,' + (a * 0.5) + ')'; ctx.lineWidth = kk * 0.012; ctx.beginPath(); ctx.moveTo(px, y - 0.25 * kk); ctx.lineTo(px, y); ctx.stroke(); softDot(ctx, px, y, kk * 0.06, a, '255,214,140'); }); } }
  function horoku() { const k = HH() * S(H.y), f = H.face || 1, e = nearFoe(6), dd = e && (e.x - H.x) * f > 0 ? Math.min(3.4, Math.max(1.6, Math.abs(e.x - H.x) / k)) : 2.6, cx = H.x + f * dd * k, cy = e ? e.y : H.y;
    for (let i = 0; i < 3; i++) { const x = cx + rnd(-0.35, 0.35) * k, y = cy + rnd(-0.15, 0.15) * k, d0 = i * 3;
      add(d0 + 18, (ctx, u) => { const t = u - d0; if (t < 0) return; ctx.globalCompositeOperation = 'lighter'; const a = Math.max(0, 1 - t / 18);
        for (let j = 0; j < 5; j++) { const an = -PI / 2 + (j - 2) * 0.45, L = (0.12 + 0.25 * Math.min(1, t / 6)) * k; ctx.strokeStyle = 'rgba(255,' + (150 + j * 15) + ',70,' + a + ')'; ctx.lineWidth = k * 0.014; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(an) * L, y + Math.sin(an) * L * 0.8); ctx.stroke(); }
        softDot(ctx, x, y, k * 0.12, a * 0.8, '255,140,60'); }); } }
  /* 落點預示（落脊）：落點的小石子開始震動、彈跳，揚起一縷薄塵；落地瞬間由原本的地裂接手 */
  FX.landPrev = function (x, y, dur) { const k = HH() * S(y), P = []; for (let i = 0; i < 7; i++) P.push({ dx: rnd(-0.55, 0.55) * k, dy: rnd(-0.18, 0.18) * k, r: rnd(0.025, 0.05) * k, ph: rnd(0, 6.28), sp: rnd(0.5, 0.9) });
    add(dur + 4, (ctx, u) => { const q = Math.min(1, u / dur), amp = (0.02 + 0.09 * q * q) * k;
      ctx.globalAlpha = 0.35 + 0.4 * q; const g = ctx.createRadialGradient(x, y, 0, x, y, k * 0.7); g.addColorStop(0, 'rgba(150,130,100,' + (0.18 * q) + ')'); g.addColorStop(1, 'rgba(150,130,100,0)'); ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.32); ctx.translate(-x, -y); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, k * 0.7, 0, 6.283); ctx.fill(); ctx.restore();
      for (const p of P) { const hop = Math.abs(Math.sin(u * p.sp + p.ph)) * amp; ctx.fillStyle = 'rgba(70,58,46,.85)'; ctx.beginPath(); ctx.ellipse(x + p.dx, y + p.dy - hop, p.r, p.r * 0.7, 0, 0, 6.283); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(x + p.dx, y + p.dy + p.r * 0.4, p.r * (1.1 - hop / (amp + 1e-3) * 0.3), p.r * 0.35, 0, 0, 6.283); ctx.fill(); } }); };
  const PRE = { skill_tenkyu: [4, tenkyu], skill_horoku: [2, horoku] }; FX.T = { tenkyu, horoku };

  /* ---------- 3. 位移 ---------- */
  const DASH = new Set(['step_cut', 'advancing_weight', 'gliding_wing', 'side_gap', 'long_pierce', 'flash_cut', 'side_path', 'lateral_step', 'moving_shot', 'aim_shift']);
  const BACK = /retreat|backstep|covered_step|rifle_retreat|withdraw|pulling/;
  function dashFx() { const k = HH() * S(H.y), f = H.face || 1, x = H.x - f * 0.2 * k, y = H.y; if (G.VX && G.VX.ghost) G.VX.ghost(14);
    add(22, (ctx, u) => { const q = u / 22; ctx.globalAlpha = 0.45 * (1 - q); for (let i = 0; i < 5; i++) { const dx = -f * (0.1 + 0.5 * q) * k * (0.6 + i * 0.15), dy = (i - 2) * 0.04 * k; ctx.fillStyle = 'rgba(196,176,140,.8)'; ctx.beginPath(); ctx.ellipse(x + dx, y + dy, k * (0.06 + 0.08 * q), k * (0.025 + 0.03 * q), 0, 0, 6.283); ctx.fill(); } }); }
  function backFx() { const k = HH() * S(H.y), f = H.face || 1, x = H.x - f * 0.9 * k, y = H.y; add(28, (ctx, u) => { const q = u / 28; ctx.globalAlpha = 0.5 * (1 - q); for (let i = 0; i < 6; i++) { const an = PI + (i - 2.5) * 0.35, r = (0.12 + 0.35 * q) * k; ctx.fillStyle = 'rgba(196,176,140,.8)'; ctx.beginPath(); ctx.ellipse(x + Math.cos(an) * r * f * -1, y + Math.sin(an) * r * 0.25, k * (0.07 + 0.06 * q), k * (0.03 + 0.03 * q), 0, 0, 6.283); ctx.fill(); } }); }

  /* ---------- 4. 命中分級：同一招第二下起降一級 ---------- */
  (function hkI(n) { n = n || 0; const VX = G.VX; if (!VX || !VX.impact) { if (n < 300) setTimeout(() => hkI(n + 1), 60); return; } const i0 = VX.impact;
    VX.impact = function (e, lv) { const a = H.act; if (FX.on && a && (a.kind === 'skill' || a.kind === 'ult' || a.kind === 'atk')) { a._fxI = (a._fxI || 0) + 1; if (a._fxI > 1 && a.kind !== 'ult') { const L = Array.from(arguments); L[1] = lv === 'heavy' ? 'mid' : lv === 'mid' ? 'light' : lv; return i0.apply(this, L); } } return i0.apply(this, arguments); }; })(0);

  /* ---------- 每格：偵測新招 → 觸發預示／位移 ---------- */
  let last = null;
  (function hkH() { if (!G.heroStep) return setTimeout(hkH, 50); const s0 = G.heroStep; G.heroStep = function () { const r = s0.apply(this, arguments);
      try { const a = H.act; if (FX.on && a && a !== last) { last = a; const nm = (a.sk && a.sk.id) || a.name || '';
          if (PRE[nm]) { const [d, fn] = PRE[nm]; FX.lastPre = nm; G.STORY.later(d, () => { if (H.act === a) { FX.fired = nm; fn(); } }); }
          if (DASH.has(nm)) dashFx(); else if (BACK.test(nm) && a.kind !== 'hurt') backFx(); }
        if (!a) last = null; } catch (x) {}
      return r; }; })();

  /* ---------- 6＋7. 角色身上的狀態：槍口火星、準星合攏 ---------- */
  const TIP = { yumi: [0.45, 0.6], teppo: [0.7, 0.55] };
  (function hkW() { if (!G.drawHero) return setTimeout(hkW, 80); const dh0 = G.drawHero; G.drawHero = function () { const r = dh0.apply(this, arguments);
      try { if (!FX.on || G.mode !== 'play') return r; const w = wid(), tp = TIP[w]; if (!tp) return r; const ctx = G.ctx, k = HH() * S(H.y), f = H.face || 1, x = H.x + f * tp[0] * k, y = H.y - (H.hop || 0) - tp[1] * k, a = H.act;
        /* 鐵砲：普攻裝填成功、下一發強化中 */
        const RL = G.CMB2 && G.CMB2.RL; if (w === 'teppo' && RL && RL.nextMul > 1) { const t = G.t; ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { const ph = (t * 0.09 + i / 3) % 1, px = x + f * ph * 0.08 * k, py = y - ph * 0.22 * k + Math.sin(t * 0.3 + i) * 0.02 * k; softDot(ctx, px, py, k * 0.06 * (1 - ph * 0.5), 1 - ph * 0.8, '255,170,70'); } ctx.restore(); }
        /* 滿弦／穩膛：兩道細光從遠處往槍口前合攏 */
        const m = a && a.mvx; if (m && m.mode === 'ch' && (a.name === 'full_aim' || a.name === 'steady_rifle')) { const q = Math.min(1, (m.ch || 0) / 180), L = 1.2 * k, gap = (1 - q) * 0.35 * k, ex = x + f * L, col = w === 'yumi' ? '255,236,190' : '255,200,120';
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = k * 0.028; ctx.lineCap = 'round'; ctx.shadowColor = 'rgba(' + col + ',.9)'; ctx.shadowBlur = k * 0.12; for (const sg of [-1, 1]) { const g = ctx.createLinearGradient(x, y, ex, y); g.addColorStop(0, 'rgba(' + col + ',0)'); g.addColorStop(1, 'rgba(' + col + ',' + (0.55 + 0.45 * q) + ')'); ctx.strokeStyle = g; ctx.beginPath(); ctx.moveTo(x + f * 0.1 * k, y + sg * gap * 0.6); ctx.lineTo(ex, y + sg * gap); ctx.stroke(); }
          if (q >= 1) softDot(ctx, ex, y, k * 0.09, 0.8 + 0.2 * Math.sin(G.t * 0.4), col); ctx.restore(); } } catch (x) {}
      return r; }; })();
  /* ---------- 5. 架勢（r3.717.0）：空架只留淡淡的「有效」光，真的接住才炸開；鬆開架勢立即消失 ---------- */
  const isGuard = a => !!(a && (a.kind === 'guard' || (a.mvx && a.mvx.def && a.mvx.def.cat === '架')));
  const GTIP = { katana: [0.55, 0.5], nodachi: [0.7, 0.55], naginata: [0.8, 0.6], yari: [0.95, 0.55], yumi: [0.45, 0.6], teppo: [0.7, 0.55] };
  /* 接住：接觸點火花（八道短光）＋白芯一閃；6 格後沿出手方向再一道亮線（「第二道光」） */
  function guardHit(e) { const k = HH() * S(H.y), f = H.face || 1, cx = e ? (H.x + e.x) / 2 : H.x + f * 0.5 * k, cy = (e ? Math.min(H.y, e.y) : H.y) - 0.55 * k;
    add(16, (ctx, u) => { const q = u / 16; ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 8; i++) { const an = i / 8 * 6.283 + 0.2, L0 = (0.08 + 0.5 * q) * k, L1 = L0 + (0.18 * (1 - q)) * k; ctx.strokeStyle = 'rgba(255,' + (220 + (i % 2) * 30) + ',170,' + (1 - q) + ')'; ctx.lineWidth = k * 0.022 * (1 - q * 0.6); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx + Math.cos(an) * L0, cy + Math.sin(an) * L0 * 0.8); ctx.lineTo(cx + Math.cos(an) * L1, cy + Math.sin(an) * L1 * 0.8); ctx.stroke(); }
      softDot(ctx, cx, cy, k * (0.25 - 0.1 * q), 1 - q, '255,235,190'); });
    add(22, (ctx, u) => { const t = u - 6; if (t < 0) return; const q = t / 16; if (q > 1) return; ctx.globalCompositeOperation = 'lighter'; const y = H.y - 0.55 * k, x0 = H.x - f * 0.2 * k, x1 = H.x + f * (0.3 + 1.6 * Math.min(1, q * 2)) * k;
      const g = ctx.createLinearGradient(x0, y, x1, y); g.addColorStop(0, 'rgba(255,240,200,0)'); g.addColorStop(1, 'rgba(255,250,230,' + (1 - q) + ')'); ctx.strokeStyle = g; ctx.lineWidth = k * 0.04 * (1 - q * 0.5); ctx.lineCap = 'round'; ctx.shadowColor = 'rgba(255,220,150,.9)'; ctx.shadowBlur = k * 0.2; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); }); }
  FX.guardHit = guardHit;
  (function hkC() { const SK = G.SKB; if (!SK || !SK.counter || SK.counter._fx) return setTimeout(hkC, 120); const c0 = SK.counter; SK.counter = function (e) { const a = H.act, r = c0.apply(this, arguments); try { if (FX.on && r && isGuard(a) && !(a._fxG)) { a._fxG = 1; guardHit(e); } } catch (x) {} return r; }; SK.counter._fx = 1; })();
  (function hkG() { if (!G.drawHero) return setTimeout(hkG, 80); const dh0 = G.drawHero; G.drawHero = function () { const r = dh0.apply(this, arguments);
      try { const a = H.act; if (!FX.on || G.mode !== 'play' || !isGuard(a) || a._fxG) return r; const m = a.mvx || {}; if (m.mode === 'ctr' || m.ctr) return r;
        const w = wid(), tp = GTIP[w] || GTIP.katana, ctx = G.ctx, k = HH() * S(H.y), f = H.face || 1, y0 = H.y - (H.hop || 0), t = H.t, inA = Math.min(1, t / 6), hx = H.x + f * 0.12 * k, hy = y0 - 0.5 * k, tx = H.x + f * tp[0] * k, ty = y0 - tp[1] * k;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        /* 武器沿刃一道慢慢游走的光（架著＝有效） */
        const ph = (t % 48) / 48, px = hx + (tx - hx) * ph, py = hy + (ty - hy) * ph; softDot(ctx, px, py, k * 0.06, 0.55 * inA * Math.sin(ph * PI), '255,226,160');
        /* 身前一彎很淡的光（正面才擋得住）：只在架勢成立時出現 */
        const bx = H.x + f * 0.42 * k, by = y0 - 0.55 * k, g = ctx.createLinearGradient(bx, by - 0.5 * k, bx, by + 0.45 * k); g.addColorStop(0, 'rgba(255,230,170,0)'); g.addColorStop(0.5, 'rgba(255,236,190,' + (0.32 * inA * (0.85 + 0.15 * Math.sin(t * 0.15))) + ')'); g.addColorStop(1, 'rgba(255,230,170,0)');
        ctx.strokeStyle = g; ctx.lineWidth = k * 0.03; ctx.lineCap = 'round'; ctx.beginPath(); ctx.ellipse(bx - f * 0.18 * k, by, 0.22 * k, 0.5 * k, 0, f > 0 ? -0.9 : PI - 0.9 + 0, f > 0 ? 0.9 : PI + 0.9); ctx.stroke();
        /* 鐵砲肩架：一條淡準線 */
        if (w === 'teppo') { const L = 1.4 * k, gg = ctx.createLinearGradient(tx, ty, tx + f * L, ty); gg.addColorStop(0, 'rgba(255,200,120,.35)'); gg.addColorStop(1, 'rgba(255,200,120,0)'); ctx.strokeStyle = gg; ctx.lineWidth = k * 0.012; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx + f * L, ty); ctx.stroke(); }
        ctx.restore(); } catch (x) {}
      return r; }; })();
})();
