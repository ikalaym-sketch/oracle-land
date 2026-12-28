/* ==========================================================================
 * 檔案    : js/221_warnfx.js
 * 版本    : r3.861.0  (2026-12-29)　新鏡頭用到全部地圖（第 2～12 章、探索、任務、副本、外傳、守護之龍、終章；城鎮用等比例縮小）；橋的前排欄杆會遮住人、不能站在欄杆上；地面斜線不再有鋸齒、地圖兩端不再有對稱花紋；59 張地圖改名
 * 舊版    : r3.860.0  (2026-12-29)　第 1 章新鏡頭（遠近自然縮放，走路、劇情、頭目戰同一套）；78 張地圖改好懂的名字，台詞、任務、天下爭霸據點一起改；章末由小雪帶你一起回神社、直接接後山封印檢查；披肩、古錢當場說
 * 舊版    : r3.639.0  (2026-12-10)　效能：戰鬥共用圖集與圖示／狀態圖集進地圖先載並常駐；預警層、地面層只裁有畫範圍上傳；霧帶每 3 格重畫
 * 舊版    : r3.594.0  (2026-12-09)　預警統一：危險一律紅、安全一律藍；近戰圓由外往內填滿、飛行長條往目標消失、地面長條填滿、同人 3 個以上一線落點合成長條、扇形由中心往外；短於 0.3 秒不畫
 * 舊版    : r3.365.0  (2026-12-01)　各頭目地面標記與預警改柔光：扇形預警由內往外填滿＋最後 0.2 秒脈動；安全區／火盆／木樁標記亮圈＋文字；毒霧、火場、結界改柔邊；受擊白橢圓改柔光
 * 舊版    : r3.363.0  (2026-12-01)　妖怪村頭目失控：其他頭目住民一起退場、送禮名牌收起、結束後村長與村民回來；頭目地面效果（河童淹水等）WebGL 時不再蓋住角色
 * 說明    : A. 地面預警底色（圈、直線）：原本在 2D 層用路徑填色，WebGL 開啟後會蓋在角色身上。改成先在小畫布（約 1/2～1/3 解析度）
 *              把同色的形狀合成一塊（重疊不會越疊越深），再整張交給 WebGL 畫在地面層（角色之下）。WebGL 關閉時照舊直接畫。
 *           B. 一般敵人起手：原本身上一團紅色漸層氣焰（每隻每格建漸層），WebGL 時改成輪廓紅色邊緣光，越接近出手越亮，最後 3 格閃白。
 *           C. 由內往外填滿：每個預警多一層「進度」底色，從中心長到邊緣，填滿的那一刻就是命中。
 *           D. 最後 0.2 秒（12 格）：外框加亮並快速脈動（139／26 的 drawWarn 讀 G.WARNFX.pulse）。
 * 依賴    : 219_glr（G.GLR.on／pass／rim）、220_glfx（G.GLFX.rimSet）、139_foeai（一般敵人預警）、26_boss（頭目預警）
 * ========================================================================== */
(function () {
  'use strict';
  const cv = G.cv, OC = document.createElement('canvas'), OG = OC.getContext('2d');
  const WB = [1e9, 1e9, -1e9, -1e9], wb = (x, y) => { if (x < WB[0]) WB[0] = x; if (y < WB[1]) WB[1] = y; if (x > WB[2]) WB[2] = x; if (y > WB[3]) WB[3] = y; }, WCC = [document.createElement('canvas'), document.createElement('canvas')]; let wcI = 0;   /* r3.639.0：預警範圍（世界座標） */
  const P3on = () => { const P = G.SC && G.SC.P3; return !!(P && P.w > 0.002 && !P.rz && P.lay()); };
  const GRP = new Map();   /* key＝顏色|層 → { p: Path2D, a } */
  const WF = G.WARNFX = {
    begin() { GRP.clear(); WB[0] = WB[1] = 1e9; WB[2] = WB[3] = -1e9; },
    grp(col, layer, a) { const k = col + '|' + layer; let g = GRP.get(k); if (!g) { g = { col, layer, p: new Path2D(), a: 0 }; GRP.set(k, g); } g.a = Math.max(g.a, a); return g.p; },
    ell(col, layer, a, x, y, rx, ry) { if (rx <= 0.5) return; const p = WF.grp(col, layer, a); wb(x - rx, y - ry); wb(x + rx, y + ry); p.moveTo(x + rx, y); p.ellipse(x, y, rx, ry, 0, 0, 6.283); p.closePath(); },
    lane(col, layer, a, x0, y0, x1, y1, hw) { const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L * hw, ny = dx / L * hw, p = WF.grp(col, layer, a); wb(x0 - nx, y0 - ny); wb(x0 + nx, y0 + ny); wb(x1 - nx, y1 - ny); wb(x1 + nx, y1 + ny);
      p.moveTo(x0 - nx, y0 - ny); p.lineTo(x1 - nx, y1 - ny); p.lineTo(x1 + nx, y1 + ny); p.lineTo(x0 + nx, y0 + ny); p.closePath(); },
    /* 進度：0→1 的緩動（前段快、後段慢，接近命中時看得出「快滿了」） */
    prog: q => 1 - Math.pow(1 - Math.max(0, Math.min(1, q)), 1.6),
    /* D：最後 12 格外框倍率 */
    pulse(t) { const r = t.life - t.t; if (r > 12) return 1; return 1.35 + 0.45 * Math.sin(t.t * 1.3) + (r <= 3 ? 0.5 : 0); },
    flush(ctx) { if (!GRP.size) return; const L = [...GRP.values()].sort((a, b) => a.layer - b.layer), R = G.GLR;
      if (!(R && R.on && R.pass)) { for (const g of L) { ctx.save(); ctx.fillStyle = `rgba(${g.col},${g.a.toFixed(3)})`; ctx.fill(g.p, 'nonzero'); ctx.restore(); } GRP.clear(); return; }
      if (P3on()) {   /* 遠近鏡頭：在地面座標畫好有預警的那一塊，當成貼地的圖交給鏡頭換算（畫面上方看得到的範圍比平面鏡頭大，不能用畫面大小的畫布） */
        const V = G.SC.P3.vis(), x0 = Math.max(WB[0] - 6, V[0]), y0 = Math.max(WB[1] - 6, V[1]), w = Math.min(WB[2] + 6, V[2]) - x0, h = Math.min(WB[3] + 6, V[3]) - y0;
        if (isFinite(w) && w > 1 && h > 1) { const m = ctx.getTransform(), q = Math.min(m.a * 0.5, Math.sqrt(500000 / (w * h))), W = Math.ceil(w * q), H = Math.ceil(h * q), c = WCC[wcI = 1 - wcI], cw = Math.ceil(W / 64) * 64, ch = Math.ceil(H / 64) * 64;
          if (c.width < cw || c.height < ch || c.width > cw * 2 || c.height > ch * 2) { c.width = cw; c.height = ch; } const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(q, 0, 0, q, -x0 * q, -y0 * q);
          for (const p of L) { g.fillStyle = `rgba(${p.col},${p.a.toFixed(3)})`; g.fill(p.p, 'nonzero'); } g.setTransform(1, 0, 0, 1, 0, 0);
          ctx.save(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(c, 0, 0, W, H, x0, y0, W / q, H / q); ctx.restore(); }
        GRP.clear(); WB[0] = WB[1] = 1e9; WB[2] = WB[3] = -1e9; return; }
      const f = Math.min(0.5, Math.sqrt(450000 / (cv.width * cv.height))), W = Math.max(1, Math.round(cv.width * f)), H = Math.max(1, Math.round(cv.height * f));
      if (OC.width !== W || OC.height !== H) { OC.width = W; OC.height = H; } else { OG.setTransform(1, 0, 0, 1, 0, 0); OG.clearRect(0, 0, W, H); }
      const m = ctx.getTransform(); OG.setTransform(m.a * f, m.b * f, m.c * f, m.d * f, m.e * f, m.f * f);
      for (const g of L) { OG.fillStyle = `rgba(${g.col},${g.a.toFixed(3)})`; OG.fill(g.p, 'nonzero'); }
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      /* r3.639.0：只裁有畫的範圍交給 WebGL（原本整張 422×195 有預警就每格上傳） */
      const T = OG.getTransform(), cx = [WB[0], WB[2], WB[0], WB[2]], cy = [WB[1], WB[1], WB[3], WB[3]]; let X0 = 1e9, Y0 = 1e9, X1 = -1e9, Y1 = -1e9;
      for (let i = 0; i < 4; i++) { const X = T.a * cx[i] + T.c * cy[i] + T.e, Y = T.b * cx[i] + T.d * cy[i] + T.f; X0 = Math.min(X0, X); Y0 = Math.min(Y0, Y); X1 = Math.max(X1, X); Y1 = Math.max(Y1, Y); }
      const x0 = Math.max(0, Math.floor(X0) - 2), y0 = Math.max(0, Math.floor(Y0) - 2), x1 = Math.min(W, Math.ceil(X1) + 2), y1 = Math.min(H, Math.ceil(Y1) + 2), kx = cv.width / W, ky = cv.height / H;
      if (isFinite(X0) && x1 > x0 && y1 > y0 && (x1 - x0) * (y1 - y0) < W * H * 0.6) { const w = x1 - x0, h = y1 - y0, c = WCC[wcI = 1 - wcI], cw = Math.min(W, Math.ceil(w / 32) * 32), ch = Math.min(H, Math.ceil(h / 32) * 32);
        if (c.width < cw || c.height < ch || c.width > cw * 2 || c.height > ch * 2) { c.width = cw; c.height = ch; } const g = c.getContext('2d'); g.clearRect(0, 0, w + 1, h + 1); g.drawImage(OC, x0, y0, w, h, 0, 0, w, h); ctx.drawImage(c, 0, 0, w, h, x0 * kx, y0 * ky, w * kx, h * ky); }
      else if (x1 > x0 && y1 > y0) ctx.drawImage(OC, 0, 0, cv.width, cv.height);
      ctx.restore(); GRP.clear(); WB[0] = WB[1] = 1e9; WB[2] = WB[3] = -1e9; },
    /* r3.365.0：頭目地面標記共用畫法（取代平塗＋硬描邊）
     *  soft：柔邊橢圓（中心→邊緣漸淡）；ring：柔光外框（寬淡＋細亮兩道）；mark：場地標記（平常只有底部微光，on 時亮圈＋文字）；
     *  fan：扇形預警（淡底＋由內往外填滿＋最後 12 格脈動，呼叫端先 translate／scale 到扇心） */
    soft(c, x, y, rx, ry, col, a) { if (rx <= 0.5 || a <= 0.005) return; c.save(); c.translate(x, y); c.scale(1, ry / rx); const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
      g.addColorStop(0, `rgba(${col},${a.toFixed(3)})`); g.addColorStop(0.7, `rgba(${col},${(a * 0.75).toFixed(3)})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, 6.283); c.fill(); c.restore(); },
    ring(c, x, y, rx, ry, col, a, lw, a0, a1) { if (rx <= 0.5 || a <= 0.005) return; lw = lw || 2; c.save(); c.lineCap = 'round'; for (const [w, k] of [[lw * 3.2, 0.22], [lw, 1]]) { c.strokeStyle = `rgba(${col},${(a * k).toFixed(3)})`; c.lineWidth = w; c.beginPath(); c.ellipse(x, y, rx, ry, 0, a0 === undefined ? 0 : a0, a1 === undefined ? 6.283 : a1); c.stroke(); } c.restore(); },
    mark(c, x, y, rx, ry, col, on, label, t) { const g = 0.8 + 0.2 * Math.sin((t === undefined ? G.t : t) * 0.2);
      if (!on) { WF.soft(c, x, y, rx * 0.4, ry * 0.4, col, 0.22 * g); return; }
      WF.soft(c, x, y, rx, ry, col, 0.34 * g); WF.ring(c, x, y, rx * 0.97, ry * 0.97, col, 0.6 * g, 1.6); if (label && G.txt) G.txt(label, x, y + ry + 12, 11, `rgb(${col})`, 'center'); },
    fan(c, f, r, a0, a1, col) { const q = f.life ? Math.min(1, f.t / f.life) : 1, pu = WF.pulse(f), pr = r * WF.prog(q);
      const sec = (R, st) => { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R, a0, a1); c.closePath(); c.fillStyle = st; c.fill(); };
      sec(r, `rgba(${col},0.1)`); if (pr > 1) { const g = c.createRadialGradient(0, 0, 0, 0, 0, pr); g.addColorStop(0, `rgba(${col},0.12)`); g.addColorStop(1, `rgba(${col},${(0.24 + 0.12 * q).toFixed(3)})`); sec(pr, g); }
      c.save(); c.lineJoin = 'round'; for (const [w, k] of [[4.5, 0.18], [1.4, 0.7]]) { c.strokeStyle = `rgba(${col},${Math.min(1, k * pu).toFixed(3)})`; c.lineWidth = w; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, a0, a1); c.closePath(); c.stroke(); } c.restore(); },
    /* B：起手邊緣光——139 的 halo 每格標記，drawOni 時套上 */
    on: () => !!(G.GLR && G.GLR.on && G.GLR.pass && G.GLFX)
  };
  /* ---------- r3.594.0：預警統一（一般怪＋頭目） ----------
   * 顏色：危險一律紅；安全／該去的地方一律藍（柔光，不走低解析小畫布）。
   * 近戰圓：紅框，半透明紅由外圈往中心收，填滿＝出招（不畫中心 X）。
   * 飛行（從施放者出發、細的長條）：整條先亮，從施放者那端往目標逐漸消失，消失完＝出招。
   * 地面長條（寬的、衝刺、落點路徑）：從起點往終點填滿＝出招。
   * 同一人同一瞬間 3 個以上落點且排成一線 → 合成一條長條（以第一個落下的時間填滿）；不在一線上維持多落點。
   * 扇形：由中心往外填滿（WF.fan）。 */
  const RED = '232,58,42', SAFE = new Set(['255,255,255', '140,210,255', '150,230,255', '160,230,180', '170,230,200', '255,236,170', '255,190,200', '120,220,200']);
  const isSafe = t => t.safe || SAFE.has(t.col);
  const HHk = y => G.HERO_H * (G.SC && G.SC.depth ? G.SC.depth(y) : 1);
  /* 合併：同一施放者、出現時間差 6 格內的圓 ≥3 且排成一線 */
  function merge(L) { const out = [], used = new Set(), byE = new Map();
    for (const t of L) { if (t.k !== 'circle' || !t.e || isSafe(t)) continue; const b = G.t - t.t; let g = byE.get(t.e); if (!g) byE.set(t.e, g = []); g.push([t, b]); }
    for (const g of byE.values()) { if (g.length < 3) continue; g.sort((p, q) => p[1] - q[1]); const groups = []; for (const it of g) { const last = groups[groups.length - 1]; if (last && it[1] - last[0][1] <= 6) last.push(it); else groups.push([it]); }
      for (const gr of groups) { if (gr.length < 3) continue; const T = gr.map(p => p[0]); let a = T[0], b = T[0], dm = -1;
        for (const p of T) for (const q of T) { const d = Math.hypot(p.x - q.x, p.y - q.y); if (d > dm) { dm = d; a = p; b = q; } }
        const rM = Math.max(...T.map(p => p.r)), L2 = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / L2, uy = (b.y - a.y) / L2;
        if (L2 < rM * 2) continue; if (!T.every(p => Math.abs((p.x - a.x) * uy - (p.y - a.y) * ux) < rM * 0.9)) continue;
        const q = Math.max(...T.map(p => p.t / p.life)), vis = Math.max(...T.map(p => p._v === undefined ? 1 : p._v));
        T.forEach(p => used.add(p)); out.push({ k: 'lane', ground: 1, x0: a.x - ux * rM, y0: a.y - uy * rM, x1: b.x + ux * rM, y1: b.y + uy * rM, w: rM * 2 / 0.6, t: q, life: 1, _v: vis, e: a.e }); } }
    for (const t of L) if (!used.has(t)) out.push(t); return out; }
  /* 飛行判定：從施放者腳下出發、寬度不到 0.75 身 */
  const isShot = t => !t.ground && t.k === 'lane' && t.e && Math.hypot(t.x0 - t.e.x, (t.y0 - t.e.y) * 1.5) < HHk(t.y0) * 0.9 && t.w * 0.6 < HHk(t.y0) * 0.75;
  function safeDraw(c, x, y, rx, ry, a, label) { const g = 0.85 + 0.15 * Math.sin(G.t * 0.12); c.save();
    const gr = c.createRadialGradient(x, y, 0, x, y, rx); gr.addColorStop(0, `rgba(120,200,255,${(0.30 * a * g).toFixed(3)})`); gr.addColorStop(0.65, `rgba(90,170,255,${(0.22 * a * g).toFixed(3)})`); gr.addColorStop(1, 'rgba(70,150,255,0)');
    c.translate(x, y); c.scale(1, ry / rx); c.translate(-x, -y); c.fillStyle = gr; c.beginPath(); c.arc(x, y, rx, 0, 6.283); c.fill(); c.restore();
    c.save(); c.lineCap = 'round'; for (const [w, k] of [[6, 0.18], [2, 0.9]]) { c.strokeStyle = `rgba(${k > 0.5 ? '200,235,255' : '90,170,255'},${(k * a * g).toFixed(3)})`; c.lineWidth = w; c.beginPath(); c.ellipse(x, y, rx * 0.96, ry * 0.96, 0, 0, 6.283); c.stroke(); }
    const s = (G.t * 0.02) % 1; c.strokeStyle = `rgba(200,235,255,${(0.5 * a * (1 - s)).toFixed(3)})`; c.lineWidth = 1.5; c.beginPath(); c.ellipse(x, y, rx * (0.4 + 0.55 * s), ry * (0.4 + 0.55 * s), 0, 0, 6.283); c.stroke(); c.restore();
    if (label && G.txt) G.txt(label, x, y + ry + 12, 11, 'rgb(190,230,255)', 'center'); }
  /* L：預警清單（k、x/y/r 或 x0..y1/w、t、life、e、col；_v＝可見度 0..1） */
  WF.draw = function (ctx, L) { if (!L.length) return; const M = merge(L), D = [], S = [];
    for (const t of M) { if (t.life && t.life < 18 && !t.ground && !isSafe(t)) continue; (isSafe(t) ? S : D).push(t); }   /* 不到 0.3 秒的短招不畫 */
    /* 危險：底色合成一塊（不越疊越深）＋進度＋外框 */
    for (const t of D) { const v = t._v === undefined ? 1 : t._v, q = Math.min(1, t.t / t.life); if (v <= 0) continue;
      if (t.k === 'lane') { const hw = t.w * 0.3, pq = WF.prog(q); if (isShot(t)) { const s0 = pq; WF.lane(RED, 0, 0.16 * v, t.x0 + (t.x1 - t.x0) * s0, t.y0 + (t.y1 - t.y0) * s0, t.x1, t.y1, hw); }
        else { WF.lane(RED, 0, 0.07 * v, t.x0, t.y0, t.x1, t.y1, hw); WF.lane(RED, 1, (0.16 + 0.16 * q) * v, t.x0, t.y0, t.x0 + (t.x1 - t.x0) * pq, t.y0 + (t.y1 - t.y0) * pq, hw); } }
      else { WF.ell(RED, 0, 0.07 * v, t.x, t.y, t.r, t.r * 0.42); } }
    WF.flush(ctx);
    for (const t of D) { const v = t._v === undefined ? 1 : t._v, q = Math.min(1, t.t / t.life), pu = WF.pulse(t.life ? t : { t: 0, life: 99 }); if (v <= 0) continue; ctx.save();
      if (t.k === 'lane') { const hw = t.w * 0.3, sh = isShot(t), s0 = sh ? WF.prog(q) : 0, x0 = t.x0 + (t.x1 - t.x0) * s0, y0 = t.y0 + (t.y1 - t.y0) * s0, dx = t.x1 - x0, dy = t.y1 - y0, Ln = Math.hypot(dx, dy) || 1, nx = -dy / Ln * hw, ny = dx / Ln * hw;
        ctx.lineJoin = 'round'; for (const [w, k] of [[4, 0.16], [1.6, 0.75]]) { ctx.strokeStyle = `rgba(${RED},${Math.min(1, k * v * pu).toFixed(3)})`; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0 - nx, y0 - ny); ctx.lineTo(t.x1 - nx, t.y1 - ny); ctx.lineTo(t.x1 + nx, t.y1 + ny); ctx.lineTo(x0 + nx, y0 + ny); ctx.closePath(); ctx.stroke(); } }
      else { const pq = WF.prog(q), w = t.r * pq;   /* 由外往內收：外圈畫一圈寬度＝已填的厚度 */
        if (w > 0.5) { ctx.save(); ctx.translate(t.x, t.y); ctx.scale(1, 0.42); ctx.strokeStyle = `rgba(${RED},${((0.2 + 0.14 * q) * v).toFixed(3)})`; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(0, 0, Math.max(0.5, t.r - w / 2), 0, 6.283); ctx.stroke(); ctx.restore(); }
        for (const [lw, k] of [[4, 0.16], [1.6, 0.8]]) { ctx.strokeStyle = `rgba(${RED},${Math.min(1, k * v * pu).toFixed(3)})`; ctx.lineWidth = lw; ctx.beginPath(); ctx.ellipse(t.x, t.y, t.r, t.r * 0.42, 0, 0, 6.283); ctx.stroke(); } }
      ctx.restore(); }
    /* 安全：藍色柔光圈 */
    for (const t of S) { const v = t._v === undefined ? 1 : t._v; if (t.k === 'circle') safeDraw(ctx, t.x, t.y, t.r, t.r * 0.42, v); } };
  /* 扇形：一律紅（由中心往外填滿）；場地標記（安全、點火、高處…）：一律藍 */
  { const fan0 = WF.fan; WF.fan = (c, f, r, a0, a1) => fan0(c, f, r, a0, a1, RED); WF.mark = (c, x, y, rx, ry, col, on, label, t) => { if (!on) { safeDraw(c, x, y, rx * 0.45, ry * 0.45, 0.6); return; } safeDraw(c, x, y, rx, ry, 1, label); }; }

  /* r3.363.0：地面層路徑繪製改走 WebGL——頭目 drawUnder（河童淹水、各頭目地面陣）與 drawGround 原本用 2D 路徑填色，
   *  WebGL 開啟時落在上層、蓋住角色（白色半透明方塊）。cap(fn) 期間把路徑／填色指令轉畫到小畫布，遇到貼圖或結束時整張交給 WebGL（保持先後順序） */
  const PC = document.createElement('canvas'), PG = PC.getContext('2d'), FWD = ['beginPath', 'closePath', 'moveTo', 'lineTo', 'arc', 'arcTo', 'ellipse', 'rect', 'roundRect', 'quadraticCurveTo', 'bezierCurveTo', 'fill', 'stroke', 'fillRect', 'strokeRect'];   /* 文字不轉（小畫布解析度低會糊），照舊畫在 2D 層 */
  const ST = ['globalAlpha', 'globalCompositeOperation', 'fillStyle', 'strokeStyle', 'lineWidth', 'lineCap', 'lineJoin', 'font', 'textAlign', 'textBaseline', 'filter'];
  let pf = 1, pDirty = false, capN = 0, PV = null;   /* PV＝遠近鏡頭時小畫布對到的那塊地 { x, y, k（每單位幾像素）, B（鏡頭矩陣） } */
  /* r3.639.0：記錄畫到的範圍（小畫布座標），交給 WebGL 時只裁那一塊上傳（原本整張 506×234 每格上傳 2～3 次） */
  let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9, bFull = false; const bRst = () => { bx0 = by0 = 1e9; bx1 = by1 = -1e9; bFull = false; };
  const PTS = { moveTo: [0], lineTo: [0], quadraticCurveTo: [0, 2], bezierCurveTo: [0, 2, 4], arcTo: [0, 2] }, RAD = { arc: 2, ellipse: 2, arcTo: 4 };
  function bAdd(k, a) { const m = PG.getTransform(), sc = Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d)), lw = (PG.lineWidth || 1) * sc + 3, pt = (x, y, r) => { if (!isFinite(x) || !isFinite(y)) { bFull = true; return; } const X = m.a * x + m.c * y + m.e, Y = m.b * x + m.d * y + m.f, e = r * sc + lw; if (X - e < bx0) bx0 = X - e; if (Y - e < by0) by0 = Y - e; if (X + e > bx1) bx1 = X + e; if (Y + e > by1) by1 = Y + e; };
    if (k === 'rect' || k === 'fillRect' || k === 'strokeRect' || k === 'roundRect') { const [x, y, w, h] = a; pt(x, y, 0); pt(x + w, y, 0); pt(x, y + h, 0); pt(x + w, y + h, 0); return; }
    if (k === 'arc') { pt(a[0], a[1], a[2]); return; } if (k === 'ellipse') { pt(a[0], a[1], Math.max(a[2], a[3])); return; }
    const P = PTS[k]; if (P) { for (const i of P) pt(a[i], a[i + 1], k === 'arcTo' ? a[4] || 0 : 0); return; }
    if ((k === 'fill' || k === 'stroke') && a.length && typeof a[0] === 'object') bFull = true; }
  const CC = [document.createElement('canvas'), document.createElement('canvas')]; let ccI = 0; for (const c of [PC, OC].concat(CC, WCC)) c.__w = 1;   /* 地面座標的圖：蓋滿畫面時也要照地面變形（56_camera） */
  function pSync(ctx) { const m = ctx.getTransform(); if (PV) { const r = PV.k / PV.B.a; PG.setTransform(m.a * r, m.b * r, m.c * r, m.d * r, (m.e - PV.B.e) * r - PV.x * PV.k, (m.f - PV.B.f) * r - PV.y * PV.k); } else PG.setTransform(m.a * pf, m.b * pf, m.c * pf, m.d * pf, m.e * pf, m.f * pf); for (const k of ST) { const v = ctx[k]; if (PG[k] !== v) PG[k] = v; } const d = ctx.getLineDash(); if (d.length || PG.getLineDash().length) { PG.setLineDash(d); PG.lineDashOffset = ctx.lineDashOffset; } }
  function pFlush(ctx, di) { if (!pDirty) return; pDirty = false; const sv = { a: ctx.globalAlpha, o: ctx.globalCompositeOperation, f: ctx.filter, m: ctx.getTransform() };
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none'; if (PV) ctx.setTransform(PV.B);
    const W = PC.width, H = PC.height, x0 = Math.max(0, Math.floor(bx0)), y0 = Math.max(0, Math.floor(by0)), x1 = Math.min(W, Math.ceil(bx1)), y1 = Math.min(H, Math.ceil(by1)), kx = cv.width / W, ky = cv.height / H, P3 = G.SC.P3, rz0 = PV ? P3.rz : 0, put = (c, sx, sy, w, h) => { if (PV) di.call(ctx, c, sx, sy, w, h, PV.x + x0 / PV.k, PV.y + y0 / PV.k, w / PV.k, h / PV.k); else di.call(ctx, c, sx, sy, w, h, x0 * kx, y0 * ky, w * kx, h * ky); };
    if (PV) P3.rz = 0;   /* 貼地的圖一律照地面換算（就算是在畫某個掉落物的途中送出） */
    if (!bFull && x1 > x0 && y1 > y0 && (x1 - x0) * (y1 - y0) < W * H * 0.6) { const w = x1 - x0, h = y1 - y0, c = CC[ccI = 1 - ccI], cw = Math.min(W, Math.ceil(w / 32) * 32), ch = Math.min(H, Math.ceil(h / 32) * 32);
      if (c.width < cw || c.height < ch || c.width > cw * 2 || c.height > ch * 2) { c.width = cw; c.height = ch; } const g = c.getContext('2d'); g.clearRect(0, 0, w + 1, h + 1); g.drawImage(PC, x0, y0, w, h, 0, 0, w, h);
      put(c, 0, 0, w, h); }
    else if (x1 > x0 && y1 > y0 || bFull) { if (!PV) di.call(ctx, PC, 0, 0, cv.width, cv.height); else di.call(ctx, PC, 0, 0, W, H, PV.x, PV.y, W / PV.k, H / PV.k); }
    if (PV) P3.rz = rz0;
    ctx.setTransform(sv.m); ctx.globalAlpha = sv.a; ctx.globalCompositeOperation = sv.o; ctx.filter = sv.f; PG.setTransform(1, 0, 0, 1, 0, 0); PG.clearRect(0, 0, PC.width, PC.height); bRst(); }
  WF.cap = function (fn) { const ctx = G.ctx; if (capN || !WF.on()) return fn();
    PV = null; pf = Math.min(0.6, Math.sqrt(700000 / (cv.width * cv.height))); let W = Math.max(1, Math.round(cv.width * pf)), H = Math.max(1, Math.round(cv.height * pf));
    if (P3on()) { const V = G.SC.P3.vis(), B = G.SC.P3.B(), w = V[2] - V[0], h = V[3] - V[1], k = Math.min(B.a * pf, Math.sqrt(1100000 / (w * h))); PV = { x: V[0], y: V[1], k, B }; W = Math.ceil(w * k / 32) * 32; H = Math.ceil(h * k / 32) * 32; }
    if (PC.width !== W || PC.height !== H) { PC.width = W; PC.height = H; } else { PG.setTransform(1, 0, 0, 1, 0, 0); PG.clearRect(0, 0, W, H); } bRst();
    const own = {}, di = ctx.drawImage; for (const k of FWD) { own[k] = Object.prototype.hasOwnProperty.call(ctx, k) ? ctx[k] : undefined; const pk = PG[k]; if (typeof pk !== 'function') continue;
      ctx[k] = function () { if (PV) { const m = ctx.getTransform(); if (G.SC.P3.rz || (!m.b && !m.c && !m.e && !m.f && (m.a < PV.B.a * 0.99 || m.a === 1 || Math.abs(m.a * G.SC.P3.Z - PV.B.a) < 1e-4))) {   /* 整片染色（用畫面座標畫的）、已經換到某一排的東西：不再經過地面換算 */
            pFlush(ctx, di); const v = PV; PV = null; try { pSync(ctx); { const qx = PC.width / cv.width, qy = PC.height / cv.height; PG.setTransform(m.a * qx, m.b * qy, m.c * qx, m.d * qy, m.e * qx, m.f * qy); } if (/^(fill|stroke)/.test(k)) pDirty = true; bAdd(k, arguments); const r = pk.apply(PG, arguments); pFlush(ctx, di); return r; } finally { PV = v; } } }
        pSync(ctx); if (/^(fill|stroke)/.test(k)) pDirty = true; bAdd(k, arguments); return pk.apply(PG, arguments); }; }
    const ownDI = Object.prototype.hasOwnProperty.call(ctx, 'drawImage') ? ctx.drawImage : undefined; ctx.drawImage = function () { pFlush(ctx, di); return di.apply(ctx, arguments); };
    capN = 1; try { return fn(); } finally { capN = 0; for (const k of FWD) { if (own[k] === undefined) delete ctx[k]; else ctx[k] = own[k]; } if (ownDI === undefined) delete ctx.drawImage; else ctx.drawImage = ownDI; pFlush(ctx, di); PV = null; } };
  /* r3.360.0：妖怪招式殘留清理——頭目戰結束、換地圖時清掉；平常場上沒有敵人超過 2 秒也清（原本頭目被移走後，地面區／投射物沒人收） */
  G.CLEARFOEFX = function () { const Y = G.YSK, F = G.FOEAI; if (Y) { Y.FXL.length = 0; Y.PRJ.length = 0; Y.ZN.length = 0; } if (F) { F.W.length = 0; F.ORB.length = 0; } if (G.GLR && G.GLR.fxs) { G.GLR.fxs.rings.length = 0; G.GLR.fxs.monoT = 0; } };
  (function hkL() { if (!G.drawLoot || !G.BOSS || !G.BOSS.DEF) return setTimeout(hkL, 100); const l0 = G.drawLoot; G.drawLoot = function () { const a = arguments, self = this; return WF.cap(() => l0.apply(self, a)); }; })();
  let idleT = 0; (function hkS() { if (!G.UI || !G.UI.step) return setTimeout(hkS, 100); const us = G.UI.step; G.UI.step = function () { const r = us.apply(this, arguments);
      try { if (G.mode === 'play' && !(G.BOSS && G.BOSS.enc) && !G.E.some(e => e && e.st !== 'dead' && e.hp > 0 && !e.ally)) { if (++idleT === 120) { const Y = G.YSK; if (Y && (Y.ZN.length || Y.PRJ.length)) { Y.ZN.length = 0; Y.PRJ.length = 0; } } } else idleT = 0; } catch (x) {}
      return r; }; })();
  (function hk() { if (!G.drawOni || !G.GLFX) return setTimeout(hk, 100); const d0 = G.drawOni; G.drawOni = function (e) { const w = e && e._wr;
      if (!w || G.t - w.t > 1 || !e._fx3 || !WF.on() || e.st !== 'atk') return d0.apply(this, arguments);
      const args = arguments, self = this, white = w.left <= 3, c = white ? [1, 1, 1] : [1, 0.22 + 0.25 * w.q, 0.12], s = white ? 1 : 0.25 + 0.75 * w.q * w.q;
      return G.GLR.rim(G.GLFX.rimSet(e._fx3[0]), c, s, () => d0.apply(self, args)); }; })();
})();
