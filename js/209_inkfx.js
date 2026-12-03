/* ==========================================================================
 * 檔案    : js/209_inkfx.js
 * 版本    : r3.352.0  (2026-12-01)　WebGL 第二步：雨絲／塵點／水滴改小貼圖（天候全部走 WebGL）、水墨連擊字改畫在 WebGL 層、WebGL 開啟時自動畫質門檻放寬（30ms 持續 2.5 秒才降）、手機開局全開（不支援 WebGL 才從 1 級起）
 * 舊版    : r3.350.0  (2026-12-01)　減負第二批：主角六武器圖縮到 refH 130（貼圖記憶體約減半）、水墨字染色只染用到的區塊、同一張圖頁共用不重複解碼、手機自動畫質 2 級起解析度降到 1.25 倍
 * 舊版    : r3.349.0  (2026-12-01)　減負：友軍傷害數字簡化（不出會心／一閃、最多 8 個）、數字淡出不再逐格合成、連擊光暈拿掉、介面圖示縮圖快取、背景中品質、音效殘響縮短＋聲道 8、自動畫質不再來回切換＋手機開局 1 級＋畫質低中對應、新增效能監看
 * 舊版    : r3.328.0  (2026-12-01)　水墨傷害數字正式開啟：細筆一般數字＋墨影、會心墨刷（35% 劈開、10 秒最多 2 次、5 種隨機）、一閃劈開（2 種、刀角隨機）、連擊 2 種隨機＋段數配色與極
 * 舊版    : r3.320.0  (2026-12-02)　照 Gemini 審閱修正：有機乾涸遮罩、墨煙／刀光預先貼圖、白暈改陰影模糊、一般 34 格、會心第 4 格就劈開、連擊門檻統一＋斷連預警（仍預設關閉）
 * 舊版    : r3.319.0  (2026-12-02)　水墨傷害數字＋連擊（試做，預設關閉：G.INK.on = true 才啟用）
 * 說明    : 純黑白水墨為主，朱紅、金只留給會心與高連擊。數字用手寫墨字圖（a/ui/ink_digits.webp，0～9），萬／億／！用粗明體補。
 *           1. 一般：黑墨字＋細白暈邊；往右上微移→隨機 −20°～+20° 拋物線飄開→0.4 秒墨痕乾涸碎散（雜訊挖空）。
 *           2. 重擊（大招、最後一擊）：1.5 倍砸下彈回；後方由左往右刷出濃墨底紋＋淡墨煙；最後一擊照舊震字。
 *           （r3.320.0 分級：一般（普攻重手放大 1.2 倍、沒爆擊的最後一擊震字）／會心＝爆擊（墨刷底）／一閃＝爆擊＋最後一擊）
 *           3. 一閃：0.0 秒畫面反白一閃＋大片濃墨底＋「一閃」「會心」印記→0.1 秒白色刀光斜切數字、紅金碎片往兩側噴→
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
  const IK = G.INK = { on: true, halo: true, critCut: 0.35, max: 24, keepT: 110, warnT: 80, combo: { n: 0, t: -999, pop: -99, hi: 0, show: 0, last: 0 } };
  const DG = { 0: [0, 0, 126, 126], 1: [130, 0, 128, 126], 2: [262, 0, 127, 126], 3: [393, 0, 127, 126], 4: [524, 0, 128, 128], 5: [656, 0, 128, 132], 6: [788, 0, 128, 127], 7: [920, 0, 127, 134], 8: [1051, 0, 127, 128], 9: [1182, 0, 128, 134] }, GH = 128;
  let ATL = null; (function ld() { if (!G.ASSET || !G.ASSET.img) return setTimeout(ld, 100); G.ASSET.img('ink_digits', 'a/ui/ink_digits.webp').then(im => { ATL = im; }).catch(() => {}); })();
  /* r3.326.0：水墨素材圖集（GPT 交件 9 組：爆散、橫刷、彎弧、淡墨煙、墨點／碎墨、刀光、碎片、毛筆字、細筆數字、朱印框） */
  const FR = {"burst_a":[0,0,230,209],"burst_c":[232,0,334,195],"smoke_r":[568,0,104,179],"k_man":[674,0,120,127],"d0":[796,0,98,124],"d1":[896,0,62,124],"d2":[960,0,111,124],"d3":[1073,0,90,124],"d4":[1165,0,88,124],"d5":[1255,0,110,124],"d6":[1367,0,79,124],"d7":[1448,0,76,124],"d8":[1526,0,90,124],"d9":[1618,0,74,124],"d.":[1694,0,20,124],"d!":[1716,0,51,124],"burst_b":[0,211,334,122],"arc":[336,211,334,121],"seal":[672,211,119,117],"k_oku":[793,211,127,103],"k_kiwami":[922,211,127,97],"k_go":[1051,211,127,95],"slash":[1180,211,353,90],"k_issen":[1535,211,127,87],"brush_b":[1664,211,297,84],"k_kaishin":[0,335,127,79],"smoke_d":[129,335,179,69],"brush_a":[310,335,334,66],"p13":[646,335,22,65],"k_combo":[670,335,127,59],"p03":[799,335,63,57],"p23":[864,335,54,50],"sh0":[920,335,39,49],"p12":[961,335,53,48],"p11":[1016,335,50,47],"sh1":[1068,335,59,47],"p21":[1129,335,49,46],"sh4":[1180,335,53,45],"sh3":[1235,335,52,43],"sh2":[1289,335,52,40],"brush_c":[1343,335,334,39],"p22":[1679,335,62,39],"p20":[1743,335,40,38],"p02":[1785,335,37,33],"p10":[1824,335,61,21],"sh5":[1887,335,49,20],"p01":[1938,335,23,18],"p00":[1963,335,13,10]};
  let FXA = null; (function ld2() { if (!G.ASSET || !G.ASSET.img) return setTimeout(ld2, 100); G.ASSET.img('ink_fx', 'a/ui/ink_fx.webp').then(im => { FXA = im; }).catch(() => {}); })();
  const FT = {}; function fxa(col) { if (!FXA) return null; if (!col) return FXA; if (FT[col]) return FT[col]; const c = document.createElement('canvas'); c.width = FXA.width; c.height = FXA.height; const g = c.getContext('2d'); g.drawImage(FXA, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return (FT[col] = c); }
  /* 畫一個素材：中心 (x,y)、寬 w（高照比例）、旋轉、染色、透明度；clipQ＝由左往右畫出的比例（筆刷刷出來） */
  /* r3.350.0：染色改成只染用到的那一塊（原本每種顏色整張 2048×414 複製一份，十幾種顏色吃掉 30MB 以上貼圖記憶體） */
  const TCR = new Map(); function tcrop(k, r, col) { const key = k + col; let c = TCR.get(key); if (c) return c; if (!FXA) return null; c = document.createElement('canvas'); c.width = r[2]; c.height = r[3]; const g = c.getContext('2d'); g.drawImage(FXA, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, r[2], r[3]); TCR.set(key, c); return c; }
  function spr(ctx, k, x, y, w, o) { const r = FR[k]; if (!r || !FXA) return false; o = o || {}; const T = o.col ? tcrop(k, r, o.col) : null, h = w * r[3] / r[2], q = o.q === undefined ? 1 : cl(o.q, 0, 1); if (q <= 0) return true;
    ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); if (o.fx) ctx.scale(-1, 1); ctx.globalAlpha *= cl(o.a === undefined ? 1 : o.a, 0, 1);
    if (T) ctx.drawImage(T, 0, 0, r[2] * q, r[3], -w / 2, -h / 2, w * q, h); else ctx.drawImage(FXA, r[0], r[1], r[2] * q, r[3], -w / 2, -h / 2, w * q, h); ctx.restore(); return true; }
  /* 染色版（白、金、朱紅）：整張圖集染一次 */
  const TINT = {}; function atlas(col) { if (!ATL) return null; if (!col) return ATL; if (TINT[col]) return TINT[col]; const c = document.createElement('canvas'); c.width = ATL.width; c.height = ATL.height; const g = c.getContext('2d'); g.drawImage(ATL, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return (TINT[col] = c); }
  /* 雜訊遮罩 4 級（乾涸剝落用） */
  /* r3.320.0：圓斑＋斜橢圓（不再用方格），由稀到密 4 級；同時把墨煙、白刀光先畫成貼圖（不再每格建漸層） */
  const NZ = [], NZP = [], TG0 = document.createElement('canvas').getContext('2d'); let SMK = null, SLH = null;
  (function () { const hs = (i, k, a, b) => Math.abs(Math.sin(i * a + k * b) * 43758.5453) % 1;
    for (let k = 0; k < 4; k++) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#000';
      for (let i = 0, N = 42 + k * 48; i < N; i++) { const x = hs(i, k, 12.9898, 78.233) * 128, y = hs(i, k, 39.346, 11.135) * 128, h3 = hs(i, k, 93.989, 67.345), r = 1.5 + h3 * (3.5 + k * 2.8); g.beginPath(); g.ellipse(x, y, r * 1.35, r * 0.85, h3 * 3.14, 0, 6.283); g.fill(); }
      NZ.push(c); NZP.push(TG0.createPattern(c, 'repeat')); }
    const sc = document.createElement('canvas'); sc.width = sc.height = 64; const sg = sc.getContext('2d'), gr = sg.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(36,32,30,.45)'); gr.addColorStop(0.55, 'rgba(42,38,36,.2)'); gr.addColorStop(1, 'rgba(42,38,36,0)'); sg.fillStyle = gr; sg.fillRect(0, 0, 64, 64); SMK = sc;
    const lc = document.createElement('canvas'); lc.width = 160; lc.height = 32; const lg = lc.getContext('2d'), lgr = lg.createLinearGradient(0, 16, 160, 16); lgr.addColorStop(0, 'rgba(255,255,255,0)'); lgr.addColorStop(0.5, 'rgba(255,255,255,1)'); lgr.addColorStop(1, 'rgba(255,255,255,0)'); lg.fillStyle = lgr; lg.beginPath(); lg.moveTo(0, 16); lg.quadraticCurveTo(80, 7, 160, 16); lg.quadraticCurveTo(80, 25, 0, 16); lg.fill(); SLH = lc; })();
  /* ---------- 把一串字合成一張小圖（快取在數字上） ---------- */
  const ADV = 0.6;   /* 字距（字高倍數） */
  function build(s, h, col, rim, thin) { const A = thin ? fxa(col) : atlas(col), sc = h / (thin ? 124 : GH); let w = 0; const parts = [];
    for (const ch of s) { const tk = 'd' + (ch === '！' ? '!' : ch); if (thin && FR[tk] && A) { const r = FR[tk], ww = r[2] * sc; parts.push({ d: r, x: w, w: ww, th: 1 }); w += ww + h * 0.02; }
      else if (!thin && DG[ch] && A) { const d = DG[ch], ww = d[2] * sc; parts.push({ d, x: w, w: ww }); w += h * ADV; } else { parts.push({ ch, x: w }); w += h * (ch === '.' ? 0.3 : ch === '!' || ch === '！' ? 0.42 : 0.85); } }
    w += h * 0.5; const pad = Math.ceil(h * 0.25), c = document.createElement('canvas'); c.width = Math.ceil(w + pad * 2); c.height = Math.ceil(h * 1.35 + pad * 2); const g = c.getContext('2d');
    const draw = (A2, f) => { for (const p of parts) { if (p.d) g.drawImage(A2, p.d[0], p.d[1], p.d[2], p.d[3], pad + p.x - (p.th ? 0 : h * 0.1), pad, p.w, p.d[3] * sc); else { g.font = `900 ${Math.round(h * (p.ch === '萬' || p.ch === '億' ? 0.62 : 0.9))}px ${G.FONT_S}`; g.textBaseline = 'alphabetic'; g.fillStyle = f; g.fillText(p.ch === '!' ? '！' : p.ch, pad + p.x, pad + h * 0.95); } } };
    if (rim) { const R = thin ? fxa(rim) : atlas(rim); if (R) { g.save(); g.shadowColor = rim; g.shadowBlur = Math.max(3, Math.ceil(h * 0.14)); g.globalAlpha = 0.92; draw(R, rim); draw(R, rim); g.restore(); } }   /* r3.320.0：白暈改用陰影模糊一次做好（不再 8 方向重畫，縮放沒有重影） */
    draw(A, col || '#0e0a08'); return { c, w: c.width, h: c.height, pad }; }
  const TMP = document.createElement('canvas'), TG = TMP.getContext('2d');
  /* r3.349.0：乾涸碎散改成直接淡出——原本每格先在暫存畫布挖雜訊再貼回，手機上每個數字每格都要重新上傳貼圖（很貴） */
  function blit(ctx, B, x, y, s, a, dis, cut) { const w = B.w * s, h = B.h * s; ctx.save(); ctx.globalAlpha = cl(a * (dis > 0 ? 1 - cl(dis, 0, 1) : 1), 0, 1);
    if (dis > 0 && IK.dissolve) { if (TMP.width < B.w || TMP.height < B.h) { TMP.width = Math.max(TMP.width, B.w); TMP.height = Math.max(TMP.height, B.h); } TG.clearRect(0, 0, B.w, B.h); TG.globalCompositeOperation = 'source-over'; TG.drawImage(B.c, 0, 0);
      TG.globalCompositeOperation = 'destination-out'; TG.fillStyle = NZP[Math.min(3, (dis * 4) | 0)]; TG.fillRect(0, 0, B.w, B.h); TG.globalCompositeOperation = 'source-over'; ctx.drawImage(TMP, 0, 0, B.w, B.h, x - w / 2, y - h / 2, w, h); }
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
  function smoke(ctx, x, y, R, a) { if (!SMK || a <= 0.02) return; ctx.save(); for (let i = 0; i < 3; i++) { const r = R * (0.75 + i * 0.22); ctx.globalAlpha = cl(a * (0.85 - i * 0.18), 0, 1); ctx.drawImage(SMK, x + i * R * 0.38 - r, y - i * R * 0.32 - r, r * 2, r * 2); } ctx.restore(); }
  function splat(ctx, x, y, R, a, sd) { ctx.save(); ctx.globalAlpha = cl(a, 0, 1); for (const [k, al] of [[1.18, 0.35], [1.0, 0.92]]) { ctx.fillStyle = `rgba(11,8,7,${al})`; ctx.beginPath(); const N = 40, pts = []; for (let i = 0; i < N; i++) { const an = i / N * 6.283, r = R * k * (0.8 + 0.12 * Math.sin(sd * 5 + i * 0.9) + 0.08 * Math.sin(sd * 3 + i * 2.3)); pts.push([x + Math.cos(an) * r * 1.4, y + Math.sin(an) * r * 0.78]); } ctx.moveTo((pts[0][0] + pts[N - 1][0]) / 2, (pts[0][1] + pts[N - 1][1]) / 2); for (let i = 0; i < N; i++) { const a2 = pts[i], b2 = pts[(i + 1) % N]; ctx.quadraticCurveTo(a2[0], a2[1], (a2[0] + b2[0]) / 2, (a2[1] + b2[1]) / 2); } ctx.closePath(); ctx.fill(); }
    if (SMK) { ctx.globalAlpha = cl(a * 0.65, 0, 1); ctx.drawImage(SMK, x - R * 2.1, y - R * 1.35, R * 4.2, R * 2.7); } ctx.restore(); dots(ctx, x, y, 14, R * 1.9, a, '#0b0807', sd, 2.6); }
  function stamp(ctx, t, x, y, sz, col, a, rot) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.globalAlpha = cl(a, 0, 1); ctx.font = `900 ${sz}px ${G.FONT_S}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = sz * 0.16; ctx.strokeStyle = col === '#f4efe4' ? 'rgba(10,8,6,.9)' : 'rgba(250,244,230,.85)'; ctx.strokeText(t, 0, 0); ctx.fillStyle = col; ctx.fillText(t, 0, 0); ctx.restore(); }
  /* r3.326.0：素材版墨點（首列圓墨滴、次列飛墨、末列乾裂墨片），沒載好退回程式畫的 */
  function pdots(ctx, x, y, n, R, a, sd, row, sz) { if (!FXA) return dots(ctx, x, y, n, R, a, '#0b0807', sd, sz); for (let i = 0; i < n; i++) { const an = sd * 7 + i * 2.399, r = R * (0.4 + ((Math.sin(sd * 13 + i * 3.7) + 1) / 2) * 0.8), w = (sz || 2.2) * 4.2 * (0.5 + ((i * 7) % 5) / 5), k = 'p' + (row === undefined ? (i % 3 ? 0 : 1) : row) + ((i + (sd * 10 | 0)) % 4); spr(ctx, k, x + Math.cos(an) * r, y + Math.sin(an) * r * 0.75, w, { a, rot: row === 1 ? an : 0 }); } }
  /* r3.326.0：外圍墨影——濃淡不同的墨滴、飛墨往外散開，後面墊一團淡墨（數字更有份量） */
  function halo(ctx, tt, R, sd, n, aM, life, puff) { if (!IK.halo || !FXA || tt > life) return; const q = tt / life, e = 1 - Math.pow(1 - q, 2.2), fade = q < 0.15 ? q / 0.15 : 1 - Math.max(0, q - 0.45) / 0.55;
    if (puff) spr(ctx, sd < 0.5 ? 'smoke_d' : 'smoke_r', 0, 0, R * 2.6 * (0.8 + e * 0.35), { a: aM * 0.32 * fade, rot: sd * 2 });
    for (let i = 0; i < n; i++) { const an = sd * 11 + i * 2.399, dn = 0.18 + 0.82 * (((i * 5 + (sd * 7 | 0)) % 7) / 6), r = R * (0.55 + 0.25 * ((i * 3) % 5) / 4 + e * (0.35 + dn * 0.3)), w = R * (0.16 + 0.22 * (1 - dn) + (i % 3) * 0.04);
      spr(ctx, (i % 3 === 0 ? 'p1' : 'p0') + ((i + (sd * 10 | 0)) % 4), Math.cos(an) * r, Math.sin(an) * r * 0.7, w, { a: aM * dn * fade, rot: i % 3 === 0 ? an + 1.57 : 0 }); } }
  /* r3.329.0 刀光：只有一刀——兩端尖的弧形光刃，外圈金暈、芯白（沒有直角、沒有旁邊的細線）。
     在已經轉好角度的座標上沿 x 軸畫；head／tail＝刀尖、刀尾在全長的位置（0～1），兩個一起往前跑就是一刀掃過去 */
  function blade(ctx, L, th, head, tail, a) { if (a <= 0.01 || head - tail < 0.02) return; const x0 = -L / 2 + L * tail, x1 = -L / 2 + L * head, w = x1 - x0, m = x0 + w * 0.62, bow = w * 0.03;
    const lens = t => { ctx.beginPath(); ctx.moveTo(x0, 0); ctx.quadraticCurveTo(m, -t - bow, x1, 0); ctx.quadraticCurveTo(m, t * 0.4 - bow * 0.6, x0, 0); ctx.closePath(); ctx.fill(); };
    ctx.save(); ctx.globalAlpha *= cl(a, 0, 1); ctx.shadowColor = '#ffcf6a'; ctx.shadowBlur = th * 4; ctx.fillStyle = 'rgba(255,206,120,.45)'; lens(th * 1.9); ctx.shadowColor = '#ffffff'; ctx.shadowBlur = th * 1.4; ctx.fillStyle = '#fffdf7'; lens(th); ctx.restore(); }
  /* 沿刀路把東西切成兩半畫：P(sg) 回傳 [x, y, 轉角]（刀路座標，已含方向），sg＝-1 上半、+1 下半；seam＝切口亮邊強度 */
  function cut2(ctx, ang, P, draw, seam, seamL) { for (const sg of [-1, 1]) { const [s1, s2, rot] = P(sg); ctx.save(); ctx.rotate(ang); ctx.beginPath(); ctx.rect(-900, sg < 0 ? -900 : 0, 1800, 900); ctx.clip(); ctx.translate(s1, s2); ctx.rotate(rot); ctx.rotate(-ang); draw();
      if (seam > 0.01) { ctx.rotate(ang); blade(ctx, seamL, 1.4, 1, 0, seam); } ctx.restore(); } }
  /* r3.329.0 劈開的樣式（試做頁選定）：一閃 A2 頓停再炸開／A6 甩開（少碎）隨機；會心 B1～B5 隨機，35%、10 秒內最多 2 次 */
  const SPLIT_A = {
    A2: { sweep: 2, freeze: 8, k: 1.1, life: 14, shN: 8, dotN: 10, P: (sg, e, sp) => [sg * (40 * e + sp * 1.4), sg * (8 + 14 * e) + (sg > 0 ? sp * sp * 0.09 : 0), sg * 0.14 * e] },
    A6: { sweep: 2, freeze: 0, k: 1.6, life: 16, shN: 3, dotN: 4, P: (sg, e, sp) => [sg * (30 * e + Math.max(0, sp - 8) * 1.6), sg * (5 + 10 * e) + (sg > 0 && sp > 5 ? Math.pow(sp - 5, 2) * 0.13 : sg < 0 && sp > 9 ? (sp - 9) * 0.5 : 0), sg * (sg > 0 ? 0.12 : 0.09) * e] } };
  const SPLIT_B = [
    { ang: 0.42, at: 8, k: 10, P: (sg, e, sp) => [sg * (9 * e + sp * 0.28), sg * (1.5 + 3 * e) + (sg > 0 ? sp * 0.1 : 0), sg * 0.025 * e] },
    { ang: -0.36, at: 8, k: 10, P: (sg, e, sp) => [sg * (9 * e + sp * 0.28), sg * (1.5 + 3 * e) + (sg > 0 ? sp * 0.1 : 0), sg * 0.025 * e] },
    { ang: 0.1, at: 8, k: 9, P: (sg, e, sp) => sg < 0 ? [-(12 * e + sp * 0.45), 1 + 3 * e + sp * 0.12, -0.03 * e] : [0, 0.5, 0] },
    { ang: 0.5, at: 8, k: 12, P: (sg, e, sp) => sg < 0 ? [0, -0.5, 0] : [14 * e + sp * 0.35, 1.5 + 2 * e, 0.03 * e] },
    { ang: 0.3, at: 8, k: 4, P: (sg, e) => [sg * 5 * e, sg * 1.5 * e, 0] }];
  const cutLog = []; function pickCut() { if (!FXA || Math.random() >= IK.critCut) return 0; while (cutLog.length && G.t - cutLog[0] > 600) cutLog.shift(); if (cutLog.length >= 2) return 0; cutLog.push(G.t); return 1 + ((Math.random() * SPLIT_B.length) | 0); }
  let ISS = null; (function ld3() { if (!G.ASSET || !G.ASSET.img) return setTimeout(ld3, 100); G.ASSET.img('ink_issen', 'a/ui/ink_issen.webp').then(im => { ISS = im; }).catch(() => {}); })();
  const IT = {}; const issT = col => { if (!ISS) return null; if (IT[col]) return IT[col]; const c = document.createElement('canvas'); c.width = ISS.width; c.height = ISS.height; const g = c.getContext('2d'); g.drawImage(ISS, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return (IT[col] = c); };
  /* 毛筆字落款（可加朱印框）；沒載好退回字型 */
  function stampK(ctx, k, t, x, y, w, col, a, rot, seal) { if (!FXA) return stamp(ctx, t, x, y, w * 0.6, col, a, rot); if (seal) spr(ctx, 'seal', x, y, w * 1.05, { col: '#b8231c', a: a * 0.95, rot }); if (col === '#f4efe4') spr(ctx, k, x + 1.2, y + 1.2, w, { a: a * 0.7, rot }); spr(ctx, k, x, y, w * (seal ? 0.78 : 1), { col, a, rot }); }
  /* ---------- 數字 ---------- */
  const lab = n => typeof n.v === 'number' ? String(G.fmtN(n.v)).replace(/,/g, '') : String(n.v);
  function inkNum(ctx, n, Z) { const tx = n.tx || 0, tt = n.t + tx, pt = n.pop != null ? G.t - n.pop : tt, sd = n.sd || (n.sd = Math.random()), iz = 1 / Z;
    const kind = n._al ? 'norm' : n._sm ? 'sum' : n._kl && n.crit ? 'crit' : n.crit ? 'heavy' : 'norm';   /* r3.320.0：只看爆擊——會心＝墨刷底；一閃＝爆擊＋最後一擊；普攻重手、沒爆擊的最後一擊都算一般（重手放大 1.2 倍，最後一擊震字） */
    if (!n._ink2) { const h = n._al ? 26 : kind === 'crit' ? 58 : kind === 'heavy' || kind === 'sum' ? 42 : n._bg ? 43 : 36;   /* r3.326.0：一般數字放大 1.2 倍 */ n._ink2 = { B: build(lab(n), h, kind === 'crit' ? '#f4efe4' : null, kind === 'crit' || n._al ? null : '#f4efe4', kind === 'norm' && !!FXA), a0: rnd(-20, 20) * Math.PI / 180, h }; }
    const I = n._ink2, B = I.B; ctx.save(); ctx.translate(n.x, n.y); ctx.scale(iz, iz);
    if (kind === 'norm') { /* r3.320.0：34 格——0～4 彈出（1.25→1）、5～20 拋物線打飛（初速 +25%）、20 起乾涸、28 起淡出 */ if (tt > 34) { ctx.restore(); return; } let x = 0, y = 0; if (tt < 4) { x = tt * 0.8; y = -tt * 0.45; } else { const u = tt - 4; x = 3.2 + Math.sin(I.a0) * u * 1.45 + u * 0.4; y = -1.8 - u * 1.55 + u * u * 0.058; }
      const dis = tt > 20 ? (tt - 20) / 14 : 0, a = 1 - Math.max(0, tt - 28) / 6; if (n._kl && tt > 2 && tt < 18) { const w = 2.4 * Math.pow(1 - (tt - 2) / 16, 1.6); x += Math.sin(tt * 2.4 + sd * 9) * w; y += Math.cos(tt * 2.1) * w * 0.5; }   /* 沒爆擊的最後一擊：由大到小震字 */
      ctx.translate(x, y + tt * 0.6); if (!n._al) { halo(ctx, tt, B.h * 0.75, sd, n._kl || n._bg ? 7 : 5, 0.6, 24, 0); pdots(ctx, -B.w * 0.12, 4, 3, 13, Math.max(0, 0.65 - tt / 18), sd, tt > 16 ? 2 : undefined, 1.4); } blit(ctx, B, 0, 0, tt < 3 ? 1.25 - tt * 0.083 : 1, a, dis); }
    else if (kind === 'heavy' || kind === 'sum') { const s = tt < 5 ? 1.5 - 0.5 * (tt / 5) : 1, hold = n._kl ? 18 : kind === 'sum' ? 40 : 10, by = Math.min(tt, hold) * 0.6 + Math.max(0, tt - hold) * 0.3, dis = tt > 38 ? (tt - 38) / 10 : 0; let jx = 0, jy = 0; if (n._kl && tt > 3 && tt < 20) { const w = 2.6 * Math.pow(1 - (tt - 3) / 17, 1.6); jx = Math.sin(tt * 2.4 + sd * 9) * w; jy = Math.cos(tt * 2.1) * w * 0.5; }
      ctx.translate(jx, by + jy); const fa = Math.min(1, (50 - n.t) / 10), q5 = 1 - Math.pow(1 - Math.min(1, tt / 5), 3);
      if (FXA) spr(ctx, sd < 0.5 ? 'smoke_d' : 'smoke_r', B.w * 0.22 + tt * 0.4, -B.h * 0.2 - tt * 0.25, B.h * 2.2, { a: Math.min(1, tt / 5) * fa * 0.75 }); else smoke(ctx, B.w * 0.25, -B.h * 0.25, B.h * 0.55, Math.min(1, tt / 5) * fa * 0.8);
      /* 墨痕＋數字一起畫（劈開時兩樣一起被切） */
      const body = sc => { if (FXA) spr(ctx, sd < 0.5 ? 'brush_a' : 'brush_b', 0, B.h * 0.18, B.w * 1.55, { a: 0.92 * fa, q: q5, rot: -0.06 }); else { const L = B.w * 0.62; ctx.save(); ctx.beginPath(); ctx.rect(-L - 10, -B.h, (2 * L + 20) * q5, B.h * 2); ctx.clip(); swoosh(ctx, -L, B.h * 0.32, 0, B.h * 0.5, L, -B.h * 0.05, B.h * 0.2, `rgba(12,9,8,${0.88 * fa})`, sd * 10); ctx.restore(); } blit(ctx, B, 0, 0, sc, fa, dis); };
      pdots(ctx, B.w * 0.5, 0, 9, B.h * 0.7, fa * Math.min(1, tt / 3), sd, undefined, 2.2); halo(ctx, tt, B.w * 0.42, sd, 10, 0.62 * fa, 32, 1);
      if (n._sv === undefined) n._sv = kind === 'heavy' && n.crit ? pickCut() : 0;
      const V = SPLIT_B[n._sv - 1];
      if (V && tt >= V.at) { const ct = tt - V.at, sp = Math.max(0, ct - 2), e = 1 - Math.exp(-sp / V.k); cut2(ctx, V.ang, sg => V.P(sg, e, sp), () => body(1), sp > 0 ? Math.max(0, 0.85 - sp / 14) * fa : 0, B.w * 1.25);
        if (ct < 9) { ctx.save(); ctx.rotate(V.ang); blade(ctx, B.w * 1.3, 2.6, Math.min(1, (ct + 1) / 2.5), Math.max(0, (ct - 1) / 5), fa); ctx.restore(); } }
      else body(s);
      if (kind === 'sum') stampK(ctx, 'k_go', '合', -B.w * 0.55, -B.h * 0.2, 24, '#f4efe4', fa, -0.1, 1); }
    else { /* r3.329.0 一閃：濃墨砸下 → 一刀掃過 → 依樣式（A2 頓停再炸開／A6 甩開少碎）裂成兩半；「一閃」大字在刀過瞬間砸下 */
      const V = SPLIT_A[n._iv || (n._iv = Math.random() < 0.5 ? 'A2' : 'A6')], ang = n._ang || (n._ang = rnd(0.3, 0.75)), fa = Math.min(1, (50 - n.t) / 10), S0 = tt < 4 ? 1.55 - 0.55 * (tt / 4) : 1, cutT = tt - 6, sw = V.sweep, sp = cutT - sw * 0.7 - V.freeze, hold = V.freeze && cutT >= sw * 0.7 && sp < 0;
      const e = sp <= 0 ? 0 : 1 - Math.exp(-sp / V.k), dis = sp > V.life + 4 ? Math.min(1, (sp - V.life - 4) / 10) : 0, aS = sp > V.life ? fa * Math.max(0, 1 - (sp - V.life) / 12) : fa, bk = 'burst_' + 'abc'[(sd * 3) | 0], bw = B.h * 1.85 * Math.min(1, 0.65 + tt / 4);
      let jx = 0, jy = 0; if (tt >= 4 && tt < 14) { const w = 2.6 * (1 - (tt - 4) / 10); jx = Math.sin(tt * 3.4) * w; jy = Math.cos(tt * 2.8) * w * 0.6; } ctx.translate(jx, Math.min(tt, 20) * 0.35 + jy);
      const body = sc => { if (!(FXA && spr(ctx, bk, 0, 0, bw, { a: aS * 0.92 }))) splat(ctx, 0, 0, B.h * 0.62 * Math.min(1, 0.65 + tt / 4), aS * 0.95, sd); blit(ctx, B, 0, 0, sc, aS, dis); };
      if (FXA) { pdots(ctx, 0, 0, V.dotN, B.h * 1.5, fa * Math.max(0, 1 - tt / 20), sd, 1, 2.8); halo(ctx, tt, B.h * 1.05, sd, V.dotN + 4, 0.7 * fa, 36, 0); }
      if (cutT < sw * 0.7) body(S0); else if (hold) cut2(ctx, ang, sg => [sg * 2.5, sg * 2, 0], () => body(1), fa, B.w * 1.1); else cut2(ctx, ang, sg => V.P(sg, e, sp), () => body(1), Math.max(0, 1 - sp / 9) * fa, B.w * 1.1);
      if (cutT >= 0 && cutT < sw + 5) { ctx.save(); ctx.rotate(ang); blade(ctx, B.w * 1.3, 4, Math.min(1, (cutT + 1) / sw), Math.max(0, (cutT - sw * 0.5) / (sw + 3)), fa); ctx.restore(); }
      if (cutT >= sw * 0.7 && cutT < 22) { const c0 = cutT - sw * 0.7; ctx.save(); ctx.rotate(ang); ctx.globalAlpha = cl(fa * (1 - Math.max(0, cutT - 10) / 12), 0, 1);
        for (let i = 0; i < V.shN; i++) { const s2 = i % 2 ? 1 : -1, d = (6 + (i % 4) * 6) * Math.min(1, c0 / 5) + Math.max(0, c0 - 5) * 1.1, col = i % 3 === 0 ? '#e0b046' : i % 3 === 1 ? '#b8231c' : '#1a100c'; ctx.save(); ctx.translate((i - V.shN / 2) * B.w / 7 + s2 * d * 0.3, s2 * d); ctx.rotate(i + c0 * 0.3 * s2); if (!(FXA && spr(ctx, 'sh' + (i % 6), 0, 0, 8 + (i % 3) * 4, { col }))) { ctx.fillStyle = col; ctx.fillRect(-3, -1.2, 6 + (i % 3) * 3, 2.4); } ctx.restore(); } ctx.restore(); }
      /* 「一閃」大字：刀過瞬間砸下（2.2→0.95→1），墊一筆濃墨，白字黑影 */
      { const lt = cutT - 1; if (lt >= 0 && tt < 62) { const sc = lt < 3 ? 2.2 - 1.25 * lt / 3 : lt < 6 ? 0.95 + 0.05 * (lt - 3) / 3 : 1, a = fa * Math.min(1, (lt + 1) / 2) * (tt > 44 ? Math.max(0, (62 - tt) / 18) : 1), W = 118 * sc, W2 = W * 0.62;
        ctx.save(); ctx.translate(-B.w * 0.5, -B.h * 0.62); ctx.rotate(-0.1); if (FXA) spr(ctx, 'brush_a', 8, 10, W * 1.25, { a: a * 0.85, rot: 0.05 });
        const iw = issT('#f4efe4'), ik = issT('#0c0908'); if (iw) { const h = W * ISS.height / ISS.width; ctx.globalAlpha *= cl(a, 0, 1); ctx.drawImage(ik, -W / 2 + 3, -h / 2 + 4, W, h); ctx.drawImage(iw, -W / 2, -h / 2, W, h); } else { ctx.restore(); ctx.save(); stampK(ctx, 'k_issen', '一閃', -B.w * 0.5, -B.h * 0.62, W2, '#f4efe4', a, -0.1); }
        ctx.restore(); } } }
    ctx.restore(); }
  /* 會心：畫面瞬間反白（0～2 格） */
  let flashT = -99; IK.flash = () => { if (G.t - flashT > 30) flashT = G.t; };
  /* ---------- 接管 208 的畫法：墨字版本先畫，受傷、文字類交回 208 ---------- */
  const d0 = DN.draw; DN.draw = function (Z) { if (!IK.on || !ATL) return d0.call(this, Z); const ctx = G.ctx, keep = [], ink = []; for (const n of G.NUMS) { if (!n.hurt && !n.gold && !n.col && typeof n.v === 'number' && !n.txt) ink.push(n); else keep.push(n); }
    if (ink.length > IK.max) for (const n of ink.slice(0, ink.length - IK.max)) n.t = Math.max(n.t, 46);
    for (const n of ink) { if (n.crit && n._kl && !n._fl && n.t < 2) { n._fl = 1; IK.flash(); } try { inkNum(ctx, n, Z); } catch (x) { if (!IK.err) { IK.err = String(x && x.stack || x); console.warn("ink", x); } } }
    const all = G.NUMS; G.NUMS = keep; try { d0.call(this, Z); } finally { G.NUMS = all; } return true; };
  /* ---------- 連擊 ---------- */
  const C = IK.combo;
  (function hk() { if (!G.damageOni) return setTimeout(hk, 60); const dm = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { const h0 = e && e.hp, n0 = G.NUMS.length, r = dm.apply(this, arguments);
      if (e && e.hp < h0 && !(opt && opt.party)) { if (G.t - C.t > IK.keepT) C.n = 0;   /* r3.320.0：歸零與顯示同一個門檻（原本 90／110 不一致） */ C.n++; C.t = G.t; C.pop = G.t; C.hi = Math.max(C.hi, C.n); if (C.n === 30 || C.n === 50 || C.n === 100) C.lv = G.t; }
      const nn = G.NUMS.length > n0 ? G.NUMS[G.NUMS.length - 1] : null; if (nn && big) nn._bg = 1; return r; }; })();
  const comboOn = () => C.n >= 3 && G.t - C.t <= IK.keepT;
  /* r3.330.0 連擊（試做頁 C1／C2，每串隨機一種）：段數配色——COMBO 字先變色，數字 10 格後跟上；50／100／500／999 「極」砸下；每打一下外圍彈一圈墨影，30 段起混火星 */
  const TIERS = [{ n: 0, lab: '#f4efe4', fill: null, rim: '#f4efe4', spark: null, dots: 4 }, { n: 10, lab: '#e8843a', fill: null, rim: '#e8843a', spark: null, dots: 6 }, { n: 30, lab: '#e0402e', fill: null, rim: '#e0402e', spark: '#e0402e', dots: 8 },
    { n: 50, lab: '#e8b64a', fill: '#e8b64a', rim: '#2a1208', spark: '#ffd27a', dots: 10, kj: 1 }, { n: 100, lab: '#ffcf5a', fill: '#ffcf5a', rim: '#9e1b12', spark: '#ff8a3a', dots: 12, kj: 1 },
    { n: 500, lab: '#fff3d6', fill: '#fff6e4', rim: '#d9a441', spark: '#fff0b0', dots: 14, kj: 1, glow: '#ffd98a' }, { n: 999, lab: '#ffcf5a', fill: '#1a0d08', rim: '#ffcf5a', spark: '#ff5a2a', dots: 16, kj: 1, glow: '#ff6a2a' }];
  const tierOf = n => { let i = 0; for (let k = 0; k < TIERS.length; k++) if (n >= TIERS[k].n) i = k; return i; };
  const CN = new Map(); function cnum(n, ti) { const k = n * 8 + ti; let B = CN.get(k); if (!B) { if (CN.size > 60) CN.clear(); B = build(String(n), 70, TIERS[ti].fill, TIERS[ti].rim); CN.set(k, B); } return B; }
  function cLabel(ctx, x, y, ti, tt, s) { const T = TIERS[ti], fl = tt < 8 ? 1 - tt / 8 : 0, w = (ti >= 3 ? 94 : 86) * (s || 1); spr(ctx, 'k_combo', x + 44, y + 52, w, { col: '#0c0908', a: 0.7, rot: -0.12 }); ctx.save(); if (T.glow) { ctx.shadowColor = T.glow; ctx.shadowBlur = 10 + fl * 14; }   /* r3.349.0：每下打中的光暈（陰影模糊）拿掉，只留 500 段以上 */ spr(ctx, 'k_combo', x + 42, y + 50, w * (1 + fl * 0.18), { col: T.lab, rot: -0.12 }); ctx.restore(); }
  function cRing(ctx, cx, cy, n, ti, pt) { const T = TIERS[ti]; if (pt > 14) return; const q = pt / 14, e = 1 - Math.pow(1 - q, 2);
    for (let i = 0; i < T.dots; i++) { const an = i / T.dots * 6.283 + n * 0.7, r = 36 + e * (30 + ti * 6), dn = 0.25 + 0.75 * ((i * 5 + n) % 7) / 6; spr(ctx, 'p' + (i % 3 ? 0 : 1) + ((i + n) % 4), cx + Math.cos(an) * r * 1.3, cy + Math.sin(an) * r * 0.7, 5 + (1 - dn) * 7 + ti, { a: (1 - q) * dn * 0.9, rot: i % 3 ? 0 : an + 1.57 }); }
    if (T.spark) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = T.spark; for (let i = 0; i < T.dots / 2; i++) { const an = -1.2 + i * 0.5 + n, r = 20 + e * (40 + ti * 8); ctx.globalAlpha = (1 - q) * 0.9; ctx.beginPath(); ctx.arc(cx + Math.cos(an) * r * 1.4, cy + Math.sin(an) * r * 0.8 - e * 10, 1.6 + ti * 0.3, 0, 6.283); ctx.fill(); } ctx.restore(); } }
  function cKanji(ctx, x, y, n, ti, tt) { const T = TIERS[ti]; if (!T.kj) return; const big = tt < 26, sc = tt < 3 ? 2.4 - 1.4 * tt / 3 : tt < 6 ? 0.95 + 0.05 * (tt - 3) / 3 : 1, W = big ? (tt < 20 ? 96 : 96 - (tt - 20) * 7) * sc : 54, nx = x + 30 + String(n).length * 42, px = big ? nx + 50 - Math.min(1, Math.max(0, tt - 20) / 6) * 10 : nx + 34, py = big ? y - 40 : y - 48;
    ctx.save(); ctx.translate(px, py); ctx.rotate(0.08); if (big) spr(ctx, 'brush_a', 6, 8, W * 1.4, { a: Math.min(1, tt / 2) * 0.85, rot: -0.1 }); spr(ctx, 'k_kiwami', 2, 3, W, { col: '#0c0908', a: 0.75 }); if (T.glow) { ctx.shadowColor = T.glow; ctx.shadowBlur = 14; } spr(ctx, 'k_kiwami', 0, 0, W, { col: T.lab }); ctx.restore();
    if (tt < 4) { ctx.save(); ctx.globalAlpha = 0.18 * (1 - tt / 4); ctx.fillStyle = '#fff8e8'; ctx.fillRect(0, 0, G.LW, G.LH); ctx.restore(); } }
  const CSTY = {
    C1: { draw(ctx, x, y, n, ti, numTi, pt) { const hv = Math.min(3, ti); spr(ctx, 'arc', x + 96 + hv * 12, y + 36, 250 + hv * 30, { a: 0.88 }); const B = cnum(n, numTi), ps = pt < 6 ? 1 + 0.15 * (1 - pt / 6) : 1, tl = (n % 2 ? 1 : -1) * 0.044 * Math.max(0, 1 - pt / 10);
        ctx.save(); ctx.translate(x + B.w * 0.5 - 10, y - 8); ctx.rotate(tl); if (TIERS[numTi].glow) { ctx.shadowColor = TIERS[numTi].glow; ctx.shadowBlur = 12; } blit(ctx, B, 0, 0, ps, 1, 0); ctx.restore(); },
      brk(ctx, bt, x, y, n, ti) { if (bt > 40) return true; ctx.globalAlpha *= 1 - bt / 40; ctx.translate(0, bt * 0.8); spr(ctx, 'arc', x + 120, y + 36, 300, { a: 0.85 }); const B = cnum(n, ti); blit(ctx, B, x + B.w * 0.5 - 10, y - 8, 1, 1, 0); cLabel(ctx, x, y, ti, 99); } },
    C2: { draw(ctx, x, y, n, ti, numTi, pt) { const q = Math.min(1, pt / 4), e = 1 - Math.pow(1 - q, 3), hv = Math.min(3, ti); ctx.save(); ctx.beginPath(); ctx.rect(x - 30, y - 80, (300 + hv * 30) * e, 200); ctx.clip(); spr(ctx, 'brush_a', x + 110, y + 18, 260 + hv * 36, { a: 0.9 }); if (ti >= 2) spr(ctx, 'brush_c', x + 120, y + 48, 220, { a: 0.7 }); ctx.restore();
        const B = cnum(n, numTi); ctx.save(); if (TIERS[numTi].glow) { ctx.shadowColor = TIERS[numTi].glow; ctx.shadowBlur = 12; } blit(ctx, B, x + B.w * 0.5 - 10 - (1 - e) * 24, y - 6, 1, Math.min(1, 0.4 + e), 0); ctx.restore(); },
      brk(ctx, bt, x, y, n, ti) { if (bt > 46) return true; ctx.globalAlpha *= 1 - Math.max(0, bt - 14) / 32; spr(ctx, 'brush_a', x + 110, y + 18, 300, { a: 0.9 * Math.max(0, 1 - bt / 30) }); const B = cnum(n, ti); blit(ctx, B, x + B.w * 0.5 - 10, y - 6 + bt * 0.3, 1, 1 - bt / 46, 0);
        for (let i = 0; i < 14; i++) { const an = i * 2.4, r = bt * (1.4 + (i % 4) * 0.5); spr(ctx, 'p2' + (i % 4), x + 60 + (i - 7) * 16 + Math.cos(an) * r, y + 20 + Math.sin(an) * r * 0.5 + bt * bt * 0.02 * (1 + i % 3), 10 + (i % 3) * 5, { a: Math.min(1, bt / 4) * (1 - bt / 46), rot: i + bt * 0.1 }); } } } };
  function drawCombo() { const ctx = G.ctx, on = comboOn(); if (!FXA) return;
    if (on) { if (!C.sty || C.n < C.last) C.sty = Math.random() < 0.5 ? 'C1' : 'C2'; C.last = C.n; const ti = tierOf(C.n); if (ti !== C.ti) { C.ti = ti; C.tiT = G.t; } C.show = 1; }
    else if (!C.last) { C.show = 0; return; }
    const x = (G.SAFE.l || 0) + 30, y = G.LH * 0.46, n = C.last, ti = C.ti || 0, S = CSTY[C.sty || 'C1'], idle = G.t - C.t, pt = G.t - C.pop, tt = G.t - (C.tiT || -999);
    ctx.save();
    if (!on) { const bt = idle - IK.keepT; if (bt < 0 || C.n < 3) { C.last = 0; C.show = 0; ctx.restore(); return; } const done = S.brk(ctx, bt, x, y, n, ti); ctx.restore(); if (done) { C.last = 0; C.show = 0; C.ti = 0; C.tiT = -999; } else C.show = 1; return; }
    const warn = idle > IK.warnT ? (idle - IK.warnT) / (IK.keepT - IK.warnT) : 0; if (warn) { ctx.globalAlpha = 0.55 + 0.45 * Math.abs(Math.cos(idle * 0.35)); ctx.translate(0, warn * 8); }
    const numTi = tt < 10 ? Math.max(0, ti - 1) : ti;
    S.draw(ctx, x, y, n, ti, numTi, pt); cLabel(ctx, C.sty === 'C2' ? x + 6 : x, C.sty === 'C2' ? y + 4 : y, ti, tt); cRing(ctx, x + 60, y - 4, n, ti, pt); cKanji(ctx, x, y, n, ti, tt);
    ctx.restore(); }
  (function hu() { if (!G.UI || !G.UI.draw || !G.PARTY || !G.PARTY.hud) return setTimeout(hu, 80);
    const ph = G.PARTY.hud; G.PARTY.hud = function () { if (IK.on && C.show > 0.05) return; return ph.apply(this, arguments); };   /* 連擊出現時，夥伴頭像與招式泡泡那區先不畫 */
    const ud = G.UI.draw; G.UI.draw = function () { const r = ud.apply(this, arguments); if (IK.on && G.mode === 'play') try { if (G.GLR && G.GLR.extra) G.GLR.extra(drawCombo); else drawCombo(); if (G.t - flashT < 3) { const c = G.ctx; c.save(); c.globalAlpha = 0.28 * (1 - (G.t - flashT) / 3); c.fillStyle = '#fffaf0'; c.fillRect(0, 0, G.LW, G.LH); c.restore(); } } catch (x) { } return r; }; })();
  /* 招式合計：Hit 字改由連擊顯示 */
  IK.noHit = true;
})();
/* r3.328.0：水墨傷害數字、劈開、連擊段數正式開啟（G.INK.on = true） */
