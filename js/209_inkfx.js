/* ==========================================================================
 * 檔案    : js/209_inkfx.js
 * 版本    : r3.319.0  (2026-12-02)　水墨傷害數字＋連擊（試做，預設關閉：G.INK.on = true 才啟用）
 * 說明    : 純黑白水墨為主，朱紅、金只留給會心與高連擊。數字用手寫墨字圖（a/ui/ink_digits.webp，0～9），萬／億／！用粗明體補。
 *           1. 一般：黑墨字＋細白暈邊；往右上微移→隨機 −20°～+20° 拋物線飄開→0.4 秒墨痕乾涸碎散（雜訊挖空）。
 *           2. 重擊（大招、最後一擊）：1.5 倍砸下彈回；後方由左往右刷出濃墨底紋＋淡墨煙；最後一擊照舊震字。
 *           3. 會心：0.0 秒畫面反白一閃＋大片濃墨底＋「一閃」「會心」印記→0.1 秒白色刀光斜切數字、紅金碎片往兩側噴→
 *              0.2 秒高頻小震→0.5 秒字沿刀光切成兩半往兩側碎散。白字壓在濃墨上。
 *           4. 連擊：主角連續打中累加（1.5 秒沒打中歸零），3 連起顯示在左邊中間，蓋過夥伴頭像與招式泡泡（那區先不畫）。
 *              熱度：10 連起墨點飛散、30 連起焦墨飛白＋風勁線、50 連起金箔描邊＋朱紅落款＋反白閃。每下打中縮放跳一下。
 *              招式合計的「N Hit」改由連擊顯示（合計數字保留）。
 *           ・受傷（主角、夥伴）維持 208 的紅字下沉＋抖。
 *           ・效能：每個數字第一次畫時把墨字合成一張小圖快取，之後只貼圖；乾涸用 4 張預先做好的雜訊遮罩；同時最多 24 個墨字數字。
 * 依賴    : 208_dmgnum（DNUM.draw、分類 _kl／_ink／_sm、damageOni 外層）、03_actors（drawFx 呼叫）、04_ui（G.UI.draw）、49_party（PY.hud）
 * ========================================================================== */
(function () {
  'use strict';
  const DN = G.DNUM; if (!DN) return;
  const H = G.H, rnd = (a, b) => a + Math.random() * (b - a), cl = (v, a, b) => v < a ? a : v > b ? b : v;
  const IK = G.INK = { on: false, max: 24, combo: { n: 0, t: -999, pop: -99, hi: 0, show: 0, last: 0 } };
  const DG = { 0: [0, 0, 126, 126], 1: [130, 0, 128, 126], 2: [262, 0, 127, 126], 3: [393, 0, 127, 126], 4: [524, 0, 128, 128], 5: [656, 0, 128, 132], 6: [788, 0, 128, 127], 7: [920, 0, 127, 134], 8: [1051, 0, 127, 128], 9: [1182, 0, 128, 134] }, GH = 128;
  let ATL = null; (function ld() { if (!G.ASSET || !G.ASSET.img) return setTimeout(ld, 100); G.ASSET.img('ink_digits', 'a/ui/ink_digits.webp').then(im => { ATL = im; }).catch(() => {}); })();
  /* 染色版（白、金、朱紅）：整張圖集染一次 */
  const TINT = {}; function atlas(col) { if (!ATL) return null; if (!col) return ATL; if (TINT[col]) return TINT[col]; const c = document.createElement('canvas'); c.width = ATL.width; c.height = ATL.height; const g = c.getContext('2d'); g.drawImage(ATL, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return (TINT[col] = c); }
  /* 雜訊遮罩 4 級（乾涸剝落用） */
  const NZ = []; (function () { for (let k = 0; k < 4; k++) { const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'), th = 0.25 + k * 0.2; for (let y = 0; y < 96; y += 3) for (let x = 0; x < 96; x += 3) { const v = (Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1, n = Math.abs(v); if (n < th) { g.fillStyle = '#000'; g.fillRect(x, y, 3 + (n * 7 | 0) % 3, 3); } } NZ.push(c); } })();
  /* ---------- 把一串字合成一張小圖（快取在數字上） ---------- */
  const ADV = 0.6;   /* 字距（字高倍數） */
  function build(s, h, col, rim) { const A = atlas(col), sc = h / GH; let w = 0; const parts = [];
    for (const ch of s) { if (DG[ch] && A) { const d = DG[ch], ww = d[2] * sc; parts.push({ d, x: w, w: ww }); w += h * ADV; } else { parts.push({ ch, x: w }); w += h * (ch === '.' ? 0.3 : ch === '!' || ch === '！' ? 0.42 : 0.85); } }
    w += h * 0.5; const pad = Math.ceil(h * 0.25), c = document.createElement('canvas'); c.width = Math.ceil(w + pad * 2); c.height = Math.ceil(h * 1.35 + pad * 2); const g = c.getContext('2d');
    const draw = (A2, f) => { for (const p of parts) { if (p.d) g.drawImage(A2, p.d[0], p.d[1], p.d[2], p.d[3], pad + p.x - h * 0.1, pad, p.w, p.d[3] * sc); else { g.font = `900 ${Math.round(h * (p.ch === '萬' || p.ch === '億' ? 0.62 : 0.9))}px ${G.FONT_S}`; g.textBaseline = 'alphabetic'; g.fillStyle = f; g.fillText(p.ch === '!' ? '！' : p.ch, pad + p.x, pad + h * 0.95); } } };
    if (rim) { const R = atlas(rim); if (R) { g.globalAlpha = 0.75; for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-0.7, -0.7], [0.7, 0.7], [0.7, -0.7], [-0.7, 0.7]]) { g.save(); g.translate(ox * h / 34, oy * h / 34); draw(R, rim); g.restore(); } g.globalAlpha = 1; } }
    draw(A, col || '#0e0a08'); return { c, w: c.width, h: c.height, pad }; }
  const TMP = document.createElement('canvas'), TG = TMP.getContext('2d');
  function blit(ctx, B, x, y, s, a, dis, cut) { const w = B.w * s, h = B.h * s; ctx.save(); ctx.globalAlpha = cl(a, 0, 1);
    if (dis > 0) { if (TMP.width < B.w || TMP.height < B.h) { TMP.width = Math.max(TMP.width, B.w); TMP.height = Math.max(TMP.height, B.h); } TG.clearRect(0, 0, TMP.width, TMP.height); TG.globalCompositeOperation = 'source-over'; TG.drawImage(B.c, 0, 0);
      TG.globalCompositeOperation = 'destination-out'; TG.fillStyle = TG.createPattern(NZ[Math.min(3, (dis * 4) | 0)], 'repeat'); TG.fillRect(0, 0, B.w, B.h); TG.globalCompositeOperation = 'source-over'; ctx.drawImage(TMP, 0, 0, B.w, B.h, x - w / 2, y - h / 2, w, h); }
    else ctx.drawImage(B.c, x - w / 2, y - h / 2, w, h); ctx.restore(); }
  /* ---------- 程式畫的墨：濃墨刷、墨點、墨煙、刀光 ---------- */
  function brush(ctx, x, y, L, th, q, ang, col, sd) { const e = 1 - Math.pow(1 - cl(q, 0, 1), 3), l = L * e; if (l < 2) return; ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(-L / 2, th * 0.1); ctx.quadraticCurveTo(-L / 2 + l * 0.1, -th * 0.55, -L / 2 + l * 0.35, -th * 0.5); ctx.lineTo(-L / 2 + l * 0.9, -th * 0.35); ctx.quadraticCurveTo(-L / 2 + l * 1.02, -th * 0.05, -L / 2 + l, th * 0.12); ctx.lineTo(-L / 2 + l * 0.75, th * 0.45); ctx.quadraticCurveTo(-L / 2 + l * 0.3, th * 0.55, -L / 2 + l * 0.05, th * 0.35); ctx.closePath(); ctx.fill();
    ctx.globalAlpha *= 0.55; for (let i = 0; i < 6; i++) { const yy = -th * 0.45 + i * th * 0.17 + Math.sin(sd + i * 1.3) * th * 0.05; ctx.fillRect(-L / 2 + l * 0.6, yy, l * (0.35 + 0.1 * Math.sin(sd * 2 + i)), Math.max(1, th * 0.05)); } ctx.restore(); }
  /* 彎弧墨刷（連擊底）：沿二次曲線，兩端收尖，帶乾筆細線 */
  function swoosh(ctx, x0, y0, cx, cy, x1, y1, th, col, sd) { const N = 28, P = [], Q = []; for (let i = 0; i <= N; i++) { const t = i / N, x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1, y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1, dx = 2 * (1 - t) * (cx - x0) + 2 * t * (x1 - cx), dy = 2 * (1 - t) * (cy - y0) + 2 * t * (y1 - cy), L = Math.hypot(dx, dy) || 1, w = th * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.15)), 0.7) * (0.85 + 0.15 * Math.sin(sd + t * 9)); P.push([x - dy / L * w, y + dx / L * w]); Q.push([x + dy / L * w * 0.6, y - dx / L * w * 0.6]); }
    ctx.save(); ctx.fillStyle = col; ctx.beginPath(); P.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p[0], p[1])); for (let i = Q.length - 1; i >= 0; i--) ctx.lineTo(Q[i][0], Q[i][1]); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = col; ctx.globalAlpha *= 0.5; ctx.lineWidth = 1; for (let k = 0; k < 4; k++) { ctx.beginPath(); for (let i = 6; i <= N; i++) { const p = P[i], q = Q[i], f = 0.15 + k * 0.25; ctx[i === 6 ? 'moveTo' : 'lineTo'](p[0] + (q[0] - p[0]) * f + 6 + k * 3, p[1] + (q[1] - p[1]) * f + th * (0.9 + k * 0.25)); } ctx.stroke(); } ctx.restore(); }
  function dots(ctx, x, y, n, R, a, col, sd, sz) { ctx.save(); ctx.fillStyle = col; ctx.globalAlpha = cl(a, 0, 1); for (let i = 0; i < n; i++) { const an = sd * 7 + i * 2.399, r = R * (0.4 + ((Math.sin(sd * 13 + i * 3.7) + 1) / 2) * 0.8), s = (sz || 2.2) * (0.5 + ((i * 7) % 5) / 5); ctx.beginPath(); ctx.arc(x + Math.cos(an) * r, y + Math.sin(an) * r * 0.75, s, 0, 6.283); ctx.fill(); } ctx.restore(); }
  function smoke(ctx, x, y, R, a) { ctx.save(); for (let i = 0; i < 3; i++) { const g = ctx.createRadialGradient(x + i * R * 0.4, y - i * R * 0.35, 0, x + i * R * 0.4, y - i * R * 0.35, R * (0.7 + i * 0.2)); g.addColorStop(0, `rgba(40,36,34,${0.35 * a})`); g.addColorStop(1, 'rgba(40,36,34,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x + i * R * 0.4, y - i * R * 0.35, R * (0.7 + i * 0.2), 0, 6.283); ctx.fill(); } ctx.restore(); }
  function splat(ctx, x, y, R, a, sd) { ctx.save(); ctx.globalAlpha = cl(a, 0, 1); for (const [k, al] of [[1.18, 0.35], [1.0, 0.92]]) { ctx.fillStyle = `rgba(11,8,7,${al})`; ctx.beginPath(); const N = 40, pts = []; for (let i = 0; i < N; i++) { const an = i / N * 6.283, r = R * k * (0.8 + 0.12 * Math.sin(sd * 5 + i * 0.9) + 0.08 * Math.sin(sd * 3 + i * 2.3)); pts.push([x + Math.cos(an) * r * 1.4, y + Math.sin(an) * r * 0.78]); } ctx.moveTo((pts[0][0] + pts[N - 1][0]) / 2, (pts[0][1] + pts[N - 1][1]) / 2); for (let i = 0; i < N; i++) { const a2 = pts[i], b2 = pts[(i + 1) % N]; ctx.quadraticCurveTo(a2[0], a2[1], (a2[0] + b2[0]) / 2, (a2[1] + b2[1]) / 2); } ctx.closePath(); ctx.fill(); }
    const g = ctx.createRadialGradient(x, y, R * 0.6, x, y, R * 1.9); g.addColorStop(0, 'rgba(20,16,14,.55)'); g.addColorStop(1, 'rgba(20,16,14,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, R * 2.2, R * 1.4, 0, 0, 6.283); ctx.fill(); ctx.restore(); dots(ctx, x, y, 14, R * 1.9, a, '#0b0807', sd, 2.6); }
  function stamp(ctx, t, x, y, sz, col, a, rot) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.globalAlpha = cl(a, 0, 1); ctx.font = `900 ${sz}px ${G.FONT_S}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = sz * 0.16; ctx.strokeStyle = col === '#f4efe4' ? 'rgba(10,8,6,.9)' : 'rgba(250,244,230,.85)'; ctx.strokeText(t, 0, 0); ctx.fillStyle = col; ctx.fillText(t, 0, 0); ctx.restore(); }
  /* ---------- 數字 ---------- */
  const lab = n => typeof n.v === 'number' ? String(G.fmtN(n.v)).replace(/,/g, '') : String(n.v);
  function inkNum(ctx, n, Z) { const tx = n.tx || 0, tt = n.t + tx, pt = n.pop != null ? G.t - n.pop : tt, sd = n.sd || (n.sd = Math.random()), iz = 1 / Z;
    const kind = n._sm ? 'sum' : n._kl && n.crit || (n.crit && !n.hurt) ? 'crit' : n._kl || n._bg ? 'heavy' : 'norm';
    if (!n._ink2) { const h = kind === 'crit' ? 58 : kind === 'heavy' || kind === 'sum' ? 42 : 30; n._ink2 = { B: build(lab(n), h, kind === 'crit' ? '#f4efe4' : kind === 'sum' ? null : null, kind === 'crit' ? null : '#f4efe4'), a0: rnd(-20, 20) * Math.PI / 180, h }; }
    const I = n._ink2, B = I.B; ctx.save(); ctx.translate(n.x, n.y); ctx.scale(iz, iz);
    if (kind === 'norm') { /* 誕生→右上微移→拋物線→乾涸 */ const q = tt; let x = 0, y = 0; if (q < 6) { x = q * 0.6; y = -q * 0.25; } else { const u = q - 6; x = 3.6 + Math.sin(I.a0) * u * 1.2 + u * 0.35; y = -1.5 - u * 1.3 + u * u * 0.045; }
      const dis = tt > 24 ? (tt - 24) / 14 : 0, a = 1 - Math.max(0, tt - 34) / 6; ctx.translate(x, y + tt * 0.6); dots(ctx, -B.w * 0.15, 4, 4, 14, Math.max(0, 0.7 - tt / 20), '#0b0807', sd, 1.4); blit(ctx, B, 0, 0, tt < 3 ? 1.12 - tt * 0.04 : 1, a, dis); }
    else if (kind === 'heavy' || kind === 'sum') { const s = pt < 5 ? 1.5 - 0.5 * (pt / 5) : 1, hold = n._kl ? 18 : kind === 'sum' ? 40 : 10, by = Math.min(tt, hold) * 0.6 + Math.max(0, tt - hold) * 0.3, dis = tt > 38 ? (tt - 38) / 10 : 0; let jx = 0, jy = 0; if (n._kl && pt > 3 && pt < 20) { const w = 2.6 * Math.pow(1 - (pt - 3) / 17, 1.6); jx = Math.sin(pt * 2.4 + sd * 9) * w; jy = Math.cos(pt * 2.1) * w * 0.5; }
      ctx.translate(jx, by + jy); const fa = Math.min(1, (50 - n.t) / 10); smoke(ctx, B.w * 0.25, -B.h * 0.25, B.h * 0.55, Math.min(1, pt / 6) * fa * 0.8); { const q = Math.min(1, pt / 6), L = B.w * 0.62; ctx.save(); ctx.beginPath(); ctx.rect(-L - 10, -B.h, (2 * L + 20) * (1 - Math.pow(1 - q, 3)), B.h * 2); ctx.clip(); swoosh(ctx, -L, B.h * 0.32, 0, B.h * 0.5, L, -B.h * 0.05, B.h * 0.2, `rgba(12,9,8,${0.88 * fa})`, sd * 10); ctx.restore(); } dots(ctx, B.w * 0.5, 0, 9, B.h * 0.7, fa * Math.min(1, pt / 3), '#0b0807', sd, 2.2);
      blit(ctx, B, 0, 0, s, fa, dis); if (kind === 'sum') stamp(ctx, '合', -B.w * 0.55, -B.h * 0.2, 13, '#b02a20', fa, -0.1); }
    else { /* 會心一閃 */ const fa = Math.min(1, (50 - n.t) / 10), S0 = pt < 4 ? 1.35 - 0.35 * (pt / 4) : 1; let jx = 0, jy = 0; if (pt >= 6 && pt < 16) { const w = 3 * (1 - (pt - 6) / 10); jx = Math.sin(pt * 3.3) * w; jy = Math.cos(pt * 2.7) * w * 0.6; }
      ctx.translate(jx, Math.min(tt, 24) * 0.6 + Math.max(0, tt - 24) * 0.25 + jy);
      splat(ctx, 0, 0, B.h * 0.62 * Math.min(1, 0.6 + pt / 5), fa * 0.95, sd);
      const cutT = pt - 6, sp = cutT > 24 ? Math.min(1, (cutT - 24) / 12) : 0, dis = sp > 0.3 ? (sp - 0.3) / 0.7 : 0, ang = -0.85;
      if (sp <= 0) blit(ctx, B, 0, 0, S0, fa, 0); else { for (const sg of [-1, 1]) { ctx.save(); ctx.beginPath(); ctx.rotate(ang); ctx.rect(-400, sg < 0 ? -400 : 0, 800, 400); ctx.rotate(-ang); ctx.clip(); const off = sp * 14 * sg; blit(ctx, B, Math.cos(ang + 1.57) * off, Math.sin(ang + 1.57) * off, 1, fa * (1 - sp * 0.6), dis); ctx.restore(); } }
      if (cutT >= 0 && cutT < 18) { const q = cutT / 18, L = B.w * 1.3, e = Math.min(1, cutT / 3); ctx.save(); ctx.rotate(ang); ctx.globalAlpha = fa * (1 - q * 0.8); const g = ctx.createLinearGradient(-L / 2, 0, L / 2, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-L / 2 * e, 0); ctx.quadraticCurveTo(0, -4, L / 2 * e, 0); ctx.quadraticCurveTo(0, 4, -L / 2 * e, 0); ctx.fill();
        for (let i = 0; i < 10; i++) { const s2 = i % 2 ? 1 : -1, d = (8 + i * 5) * Math.min(1, cutT / 8), col = i % 3 === 0 ? '#e0b046' : i % 3 === 1 ? '#b8231c' : '#1a100c'; ctx.fillStyle = col; ctx.save(); ctx.translate((i - 5) * L / 12, s2 * d); ctx.rotate(i); ctx.fillRect(-3, -1.2, 6 + (i % 3) * 3, 2.4); ctx.restore(); } ctx.restore(); }
      if (pt < 34) { const sa = fa * Math.min(1, pt / 2) * (pt > 26 ? (34 - pt) / 8 : 1), ss = pt < 4 ? 1.6 - 0.15 * pt : 1; stamp(ctx, '一閃', -B.w * 0.28, -B.h * 0.62, 17 * ss, '#f4efe4', sa, -0.08); stamp(ctx, '會心', B.w * 0.36, B.h * 0.55, 14 * ss, '#c0261c', sa, 0.06); } }
    ctx.restore(); }
  /* 會心：畫面瞬間反白（0～2 格） */
  let flashT = -99; IK.flash = () => { if (G.t - flashT > 30) flashT = G.t; };
  /* ---------- 接管 208 的畫法：墨字版本先畫，受傷、文字類交回 208 ---------- */
  const d0 = DN.draw; DN.draw = function (Z) { if (!IK.on || !ATL) return d0.call(this, Z); const ctx = G.ctx, keep = [], ink = []; for (const n of G.NUMS) { if (!n.hurt && !n.gold && !n.col && typeof n.v === 'number' && !n.txt) ink.push(n); else keep.push(n); }
    if (ink.length > IK.max) for (const n of ink.slice(0, ink.length - IK.max)) n.t = Math.max(n.t, 46);
    for (const n of ink) { if (n.crit && !n._fl && n.t < 2) { n._fl = 1; IK.flash(); } try { inkNum(ctx, n, Z); } catch (x) { if (!IK.err) { IK.err = String(x && x.stack || x); console.warn("ink", x); } } }
    const all = G.NUMS; G.NUMS = keep; try { d0.call(this, Z); } finally { G.NUMS = all; } return true; };
  /* ---------- 連擊 ---------- */
  const C = IK.combo;
  (function hk() { if (!G.damageOni) return setTimeout(hk, 60); const dm = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { const h0 = e && e.hp, n0 = G.NUMS.length, r = dm.apply(this, arguments);
      if (e && e.hp < h0 && !(opt && opt.party)) { if (G.t - C.t > 90) C.n = 0; C.n++; C.t = G.t; C.pop = G.t; C.hi = Math.max(C.hi, C.n); if (C.n === 30 || C.n === 50 || C.n === 100) C.lv = G.t; }
      const nn = G.NUMS.length > n0 ? G.NUMS[G.NUMS.length - 1] : null; if (nn && big) nn._bg = 1; return r; }; })();
  const comboOn = () => C.n >= 3 && G.t - C.t < 110;
  function drawCombo() { const ctx = G.ctx, on = comboOn(); C.show = cl(C.show + (on ? 0.25 : -0.06), 0, 1); if (C.show <= 0) return; if (on) C.last = C.n;
    const n = C.last, heat = n >= 50 ? 3 : n >= 30 ? 2 : n >= 10 ? 1 : 0, x = (G.SAFE.l || 0) + 34, y = G.LH * 0.46, pt = G.t - C.pop, ps = pt < 6 ? 1 + 0.22 * (1 - pt / 6) : 1, a = C.show, sd = n * 0.37;
    const B = (C.B && C.Bn === n) ? C.B : (C.B = build(String(n), 70, null, heat >= 3 ? '#e0b046' : '#f4efe4'), C.Bn = n, C.B);
    ctx.save(); ctx.globalAlpha = a;
    /* 底：彎弧濃墨（熱度越高越長越粗） */ swoosh(ctx, x - 26, y + 58, x + 40, y + 70, x + 190 + heat * 26, y + 22, 13 + heat * 2, heat >= 3 ? 'rgba(20,10,8,.86)' : 'rgba(12,9,8,.8)', 3 + heat);
    if (heat >= 2) { ctx.save(); ctx.strokeStyle = 'rgba(30,24,20,.55)'; ctx.lineWidth = 1.2; for (let i = 0; i < 5; i++) { const yy = y + 4 + i * 9, ph = (G.t * 6 + i * 40) % 260; ctx.beginPath(); ctx.moveTo(x - 20 + ph * 0.3, yy); ctx.quadraticCurveTo(x + 80, yy - 6, x + 200 - ph * 0.2, yy + 3); ctx.stroke(); } ctx.restore(); }
    if (heat >= 3) { ctx.save(); ctx.globalAlpha = a * 0.9; ctx.strokeStyle = '#e0b046'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 10, y + 52); ctx.quadraticCurveTo(x + 90, y + 40, x + 230, y + 18); ctx.stroke(); ctx.restore(); }
    if (pt < 14 && heat >= 1) dots(ctx, x + 40, y - 10, 6 + heat * 4, 40 + heat * 12, (1 - pt / 14), heat >= 3 ? '#b8231c' : '#0b0807', sd, 2.4);
    blit(ctx, B, x + B.w * 0.5 * ps - 10, y - 8, ps, a, 0);
    ctx.font = `900 ${heat >= 2 ? 19 : 17}px ${G.FONT_S}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(245,238,224,.85)'; ctx.save(); ctx.translate(x + 2, y + 50); ctx.rotate(-0.12); ctx.strokeText('COMBO', 0, 0); ctx.fillStyle = heat >= 3 ? '#8a1a14' : '#0e0a08'; ctx.fillText('COMBO', 0, 0); ctx.restore();
    if (heat >= 3) stamp(ctx, '極', x + 150, y - 24, 18, '#c0261c', a, 0.1);
    if (C.lv && G.t - C.lv < 4) { ctx.globalAlpha = 0.35 * (1 - (G.t - C.lv) / 4); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, G.LW, G.LH); }
    ctx.restore(); }
  (function hu() { if (!G.UI || !G.UI.draw || !G.PARTY || !G.PARTY.hud) return setTimeout(hu, 80);
    const ph = G.PARTY.hud; G.PARTY.hud = function () { if (IK.on && C.show > 0.05) return; return ph.apply(this, arguments); };   /* 連擊出現時，夥伴頭像與招式泡泡那區先不畫 */
    const ud = G.UI.draw; G.UI.draw = function () { const r = ud.apply(this, arguments); if (IK.on && G.mode === 'play') try { drawCombo(); if (G.t - flashT < 3) { const c = G.ctx; c.save(); c.globalAlpha = 0.28 * (1 - (G.t - flashT) / 3); c.fillStyle = '#fffaf0'; c.fillRect(0, 0, G.LW, G.LH); c.restore(); } } catch (x) { } return r; }; })();
  /* 招式合計：Hit 字改由連擊顯示 */
  const d1 = DN.draw; IK.noHit = true;
})();
