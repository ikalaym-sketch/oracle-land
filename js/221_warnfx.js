/* ==========================================================================
 * 檔案    : js/221_warnfx.js
 * 版本    : r3.365.0  (2026-12-01)　各頭目地面標記與預警改柔光：扇形預警由內往外填滿＋最後 0.2 秒脈動；安全區／火盆／木樁標記亮圈＋文字；毒霧、火場、結界改柔邊；受擊白橢圓改柔光
 * 舊版    : r3.363.0  (2026-12-01)　妖怪村頭目失控：其他頭目住民一起退場、送禮名牌收起、結束後村長與村民回來；頭目地面效果（河童淹水等）WebGL 時不再蓋住角色
 * 舊版    : r3.360.0  (2026-12-01)　修正：名牌／對話文字被底框蓋住（場景文字改回 2D）；畫布清空也會更新 WebGL 貼圖；頭目失控結束、換地圖、場上無敵人 2 秒時清掉妖怪招式殘留；離開妖怪村時失控事件一併結束；預載下一張地圖的城鎮 NPC；NPC 圖集不再被記憶體回收、城鎮 NPC 保留上限 14→28
 * 舊版    : r3.359.0  (2026-12-04)　敵人／頭目預警 WebGL 化：地面預警壓在角色腳下、起手改紅色邊緣光、由內往外填滿、最後 0.2 秒脈動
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
  const GRP = new Map();   /* key＝顏色|層 → { p: Path2D, a } */
  const WF = G.WARNFX = {
    begin() { GRP.clear(); },
    grp(col, layer, a) { const k = col + '|' + layer; let g = GRP.get(k); if (!g) { g = { col, layer, p: new Path2D(), a: 0 }; GRP.set(k, g); } g.a = Math.max(g.a, a); return g.p; },
    ell(col, layer, a, x, y, rx, ry) { if (rx <= 0.5) return; const p = WF.grp(col, layer, a); p.moveTo(x + rx, y); p.ellipse(x, y, rx, ry, 0, 0, 6.283); p.closePath(); },
    lane(col, layer, a, x0, y0, x1, y1, hw) { const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L * hw, ny = dx / L * hw, p = WF.grp(col, layer, a);
      p.moveTo(x0 - nx, y0 - ny); p.lineTo(x1 - nx, y1 - ny); p.lineTo(x1 + nx, y1 + ny); p.lineTo(x0 + nx, y0 + ny); p.closePath(); },
    /* 進度：0→1 的緩動（前段快、後段慢，接近命中時看得出「快滿了」） */
    prog: q => 1 - Math.pow(1 - Math.max(0, Math.min(1, q)), 1.6),
    /* D：最後 12 格外框倍率 */
    pulse(t) { const r = t.life - t.t; if (r > 12) return 1; return 1.35 + 0.45 * Math.sin(t.t * 1.3) + (r <= 3 ? 0.5 : 0); },
    flush(ctx) { if (!GRP.size) return; const L = [...GRP.values()].sort((a, b) => a.layer - b.layer), R = G.GLR;
      if (!(R && R.on && R.pass)) { for (const g of L) { ctx.save(); ctx.fillStyle = `rgba(${g.col},${g.a.toFixed(3)})`; ctx.fill(g.p, 'nonzero'); ctx.restore(); } GRP.clear(); return; }
      const f = Math.min(0.5, Math.sqrt(450000 / (cv.width * cv.height))), W = Math.max(1, Math.round(cv.width * f)), H = Math.max(1, Math.round(cv.height * f));
      if (OC.width !== W || OC.height !== H) { OC.width = W; OC.height = H; } else { OG.setTransform(1, 0, 0, 1, 0, 0); OG.clearRect(0, 0, W, H); }
      const m = ctx.getTransform(); OG.setTransform(m.a * f, m.b * f, m.c * f, m.d * f, m.e * f, m.f * f);
      for (const g of L) { OG.fillStyle = `rgba(${g.col},${g.a.toFixed(3)})`; OG.fill(g.p, 'nonzero'); }
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(OC, 0, 0, cv.width, cv.height); ctx.restore(); GRP.clear(); },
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
  /* r3.363.0：地面層路徑繪製改走 WebGL——頭目 drawUnder（河童淹水、各頭目地面陣）與 drawGround 原本用 2D 路徑填色，
   *  WebGL 開啟時落在上層、蓋住角色（白色半透明方塊）。cap(fn) 期間把路徑／填色指令轉畫到小畫布，遇到貼圖或結束時整張交給 WebGL（保持先後順序） */
  const PC = document.createElement('canvas'), PG = PC.getContext('2d'), FWD = ['beginPath', 'closePath', 'moveTo', 'lineTo', 'arc', 'arcTo', 'ellipse', 'rect', 'roundRect', 'quadraticCurveTo', 'bezierCurveTo', 'fill', 'stroke', 'fillRect', 'strokeRect'];   /* 文字不轉（小畫布解析度低會糊），照舊畫在 2D 層 */
  const ST = ['globalAlpha', 'globalCompositeOperation', 'fillStyle', 'strokeStyle', 'lineWidth', 'lineCap', 'lineJoin', 'font', 'textAlign', 'textBaseline', 'filter'];
  let pf = 1, pDirty = false, capN = 0;
  function pSync(ctx) { const m = ctx.getTransform(); PG.setTransform(m.a * pf, m.b * pf, m.c * pf, m.d * pf, m.e * pf, m.f * pf); for (const k of ST) { const v = ctx[k]; if (PG[k] !== v) PG[k] = v; } const d = ctx.getLineDash(); if (d.length || PG.getLineDash().length) { PG.setLineDash(d); PG.lineDashOffset = ctx.lineDashOffset; } }
  function pFlush(ctx, di) { if (!pDirty) return; pDirty = false; const sv = { a: ctx.globalAlpha, o: ctx.globalCompositeOperation, f: ctx.filter, m: ctx.getTransform() };
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none'; di.call(ctx, PC, 0, 0, cv.width, cv.height);
    ctx.setTransform(sv.m); ctx.globalAlpha = sv.a; ctx.globalCompositeOperation = sv.o; ctx.filter = sv.f; PG.setTransform(1, 0, 0, 1, 0, 0); PG.clearRect(0, 0, PC.width, PC.height); }
  WF.cap = function (fn) { const ctx = G.ctx; if (capN || !WF.on()) return fn();
    pf = Math.min(0.6, Math.sqrt(700000 / (cv.width * cv.height))); const W = Math.max(1, Math.round(cv.width * pf)), H = Math.max(1, Math.round(cv.height * pf));
    if (PC.width !== W || PC.height !== H) { PC.width = W; PC.height = H; } else { PG.setTransform(1, 0, 0, 1, 0, 0); PG.clearRect(0, 0, W, H); }
    const own = {}, di = ctx.drawImage; for (const k of FWD) { own[k] = Object.prototype.hasOwnProperty.call(ctx, k) ? ctx[k] : undefined; const pk = PG[k]; if (typeof pk !== 'function') continue;
      ctx[k] = function () { pSync(ctx); if (/^(fill|stroke)/.test(k)) pDirty = true; return pk.apply(PG, arguments); }; }
    const ownDI = Object.prototype.hasOwnProperty.call(ctx, 'drawImage') ? ctx.drawImage : undefined; ctx.drawImage = function () { pFlush(ctx, di); return di.apply(ctx, arguments); };
    capN = 1; try { return fn(); } finally { capN = 0; for (const k of FWD) { if (own[k] === undefined) delete ctx[k]; else ctx[k] = own[k]; } if (ownDI === undefined) delete ctx.drawImage; else ctx.drawImage = ownDI; pFlush(ctx, di); } };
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
