/* ==========================================================================
 * 檔案    : js/221_warnfx.js
 * 版本    : r3.359.0  (2026-12-04)　敵人／頭目預警 WebGL 化：地面預警壓在角色腳下、起手改紅色邊緣光、由內往外填滿、最後 0.2 秒脈動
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
    /* B：起手邊緣光——139 的 halo 每格標記，drawOni 時套上 */
    on: () => !!(G.GLR && G.GLR.on && G.GLR.pass && G.GLFX)
  };
  (function hk() { if (!G.drawOni || !G.GLFX) return setTimeout(hk, 100); const d0 = G.drawOni; G.drawOni = function (e) { const w = e && e._wr;
      if (!w || G.t - w.t > 1 || !e._fx3 || !WF.on() || e.st !== 'atk') return d0.apply(this, arguments);
      const args = arguments, self = this, white = w.left <= 3, c = white ? [1, 1, 1] : [1, 0.22 + 0.25 * w.q, 0.12], s = white ? 1 : 0.25 + 0.75 * w.q * w.q;
      return G.GLR.rim(G.GLFX.rimSet(e._fx3[0]), c, s, () => d0.apply(self, args)); }; })();
})();
