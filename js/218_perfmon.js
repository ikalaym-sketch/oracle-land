/* ==========================================================================
 * 檔案    : js/218_perfmon.js
 * 版本    : r3.832.0  (2026-12-23)　戰鬥成長改制（裝備點數、會心、修練、武技係數）；白丸護衛改頭目減傷；困難以上舊章節敵人跟上主角等級；傷害數字重新設計；圖鑑補齊外傳與守護之龍；四套舊外觀換 400px
 * 舊版    : r3.642.0  (2026-12-10)　效能監看加記憶體行：手機記憶體、顯示卡圖片用量／上限（超過變橘、1.5 倍變紅）、張數（半尺寸）、每秒載圖、JS 記憶體
 * 舊版    : r3.351.0  (2026-12-01)　WebGL 繪圖層第一步：場景中的圖片（背景、角色、敵人、夥伴、遮擋、特效圖集、程式小畫布）改由 WebGL 批次畫在下層，線條文字介面留在 2D 上層；設定可關；效能監看顯示 GL 張數／批次
 * 舊版    : r3.349.0  (2026-12-04)　效能監看：設定→遊戲「效能監看」開啟後，畫面上方中央顯示每秒格數與各段耗時（實機找延遲用）
 * 說明    : 量的是 JS 下指令的時間（不含顯示卡實際畫的時間）；「整格」＝兩次畫面更新的間隔，顯示卡慢會反映在這裡。
 *           欄位：fps／整格 ms（最差）、邏輯（G.step）、場景（drawWorld，含角色、特效、數字）、數字（DNUM.draw）、介面（UI.draw）、
 *           數字個數、敵人數、音效聲道數、自動畫質等級。每 0.5 秒更新一次平均值。
 * 存檔    : SAVE.data.perf（1＝開）。
 * 依賴    : 00_core（G.render／G.step）、03_actors（G.drawWorld）、04_ui（G.UI.draw）、208_dmgnum（G.DNUM）、216_sfx（G.SFX）、217_mapfx（G.AQ）、16_growth（G.SET_EXTRA）
 * ========================================================================== */
(function () {
  'use strict';
  const on = () => !!(G.SAVE && G.SAVE.data && G.SAVE.data.perf);
  const now = () => performance.now();
  const A = { step: 0, world: 0, num: 0, ui: 0, up: 0 }, S = { fps: 0, fr: 0, worst: 0, step: 0, world: 0, num: 0, ui: 0, ups: 0, tx: 0, half: 0 };
  let n = 0, t0 = now(), lastF = 0, worst = 0, sumF = 0;
  const wrap = (obj, key, slot) => { const f0 = obj[key]; if (typeof f0 !== 'function' || f0._pm) return false; const f = function () { if (!on()) return f0.apply(this, arguments); const a = now(); try { return f0.apply(this, arguments); } finally { A[slot] += now() - a; } }; f._pm = 1; obj[key] = f; return true; };
  (function hk() {
    if (!G.render || !G.step || !G.drawWorld || !G.UI || !G.UI.draw) return setTimeout(hk, 200);
    /* 等其他模組都掛完再包在最外層 */
    setTimeout(() => {
      wrap(G, 'step', 'step'); wrap(G, 'drawWorld', 'world'); wrap(G.UI, 'draw', 'ui'); if (G.INK && G.INK.late) wrap(G.INK, 'late', 'num'); else if (G.DNUM) wrap(G.DNUM, 'draw', 'num');
      const r0 = G.render; G.render = function () { const r = r0.apply(this, arguments); if (on()) { try { tick(); draw(); } catch (e) {} } return r; };
    }, 1500);
  })();
  function tick() { const t = now(); if (lastF) { const d = t - lastF; sumF += d; worst = Math.max(worst, d); } lastF = t; n++; 
    if (t - t0 >= 500) { const k = 1 / n; S.fps = Math.round(n * 1000 / (t - t0)); S.fr = sumF * k; S.worst = worst; S.step = A.step * k; S.world = A.world * k; S.num = A.num * k; S.ui = A.ui * k;
      const ui = (G.GLR && G.GLR.upI) || 0; S.ups = Math.round((ui - (S._ui || 0)) * 1000 / (t - t0) * 10) / 10; S._ui = ui; S.tx = 0; S.half = 0; if (G.GLR && G.GLR._TX) for (const [im, e] of G.GLR._TX) if (e.live) { S.tx++; if (im.__hs) S.half++; }   /* r3.642.0：每秒上傳張數、貼圖張數（半尺寸幾張） */
      A.step = A.world = A.num = A.ui = A.up = 0; n = 0; sumF = 0; worst = 0; t0 = t; } }
  function draw() { const c = G.ctx, f = v => v.toFixed(1);
    const l1 = S.fps + ' fps　整格 ' + f(S.fr) + '（最差 ' + Math.round(S.worst) + '）ms', l2 = '邏輯 ' + f(S.step) + '　場景 ' + f(S.world) + '（數字 ' + f(S.num) + '）　介面 ' + f(S.ui),
      l3 = '數字 ' + G.NUMS.length + '　敵 ' + G.E.length + '　音 ' + ((G.SFX && G.SFX.voices.length) || 0) + '　畫質 ' + (G.AQ ? G.AQ.lv : '-') + '　DPR ' + (G.DPR || 1) + '　GL ' + (G.GLR && G.GLR.on ? G.GLR.n + '張／' + G.GLR.calls + '批' : '關');
    /* r3.642.0：記憶體行：手機記憶體、顯示卡圖片 用量／上限（超上限橘、超 1.5 倍紅）、張數（半尺寸）、每秒上傳、JS 記憶體（只有 Chrome 讀得到） */
    const R = G.GLR, mem = R ? R.mem / 1e6 : 0, bud = R ? R.BUD / 1e6 : 0, pm = performance.memory, dm = navigator.deviceMemory;
    const l4 = '記憶體 ' + (dm ? dm + 'GB' : '讀不到') + '　圖片 ' + Math.round(mem) + '／' + Math.round(bud) + 'MB　' + S.tx + '張（半 ' + S.half + '）　載圖 ' + S.ups + '/秒' + (pm ? '　JS ' + Math.round(pm.usedJSHeapSize / 1e6) + 'MB' : '');
    c.save(); c.setTransform(G.cv.width / G.LW, 0, 0, G.cv.height / G.LH, 0, 0); c.globalAlpha = 1; c.font = '700 10px sans-serif'; c.textAlign = 'left'; c.textBaseline = 'top';
    const w = Math.max(c.measureText(l1).width, c.measureText(l2).width, c.measureText(l3).width, c.measureText(l4).width) + 12, x = (G.LW - w) / 2, y = 4;
    c.fillStyle = 'rgba(0,0,0,.62)'; c.fillRect(x, y, w, 52); c.fillStyle = S.fps < 40 ? '#ff8a6a' : '#9ff09a'; c.fillText(l1, x + 6, y + 3); c.fillStyle = '#f3e8d2'; c.fillText(l2, x + 6, y + 15); c.fillText(l3, x + 6, y + 27);
    c.fillStyle = !R ? '#f3e8d2' : mem > bud * 1.5 ? '#ff6a5a' : mem > bud ? '#ffb05a' : '#9ff09a'; c.fillText(l4, x + 6, y + 39); c.restore(); }
  (G.SET_EXTRA = G.SET_EXTRA || []).push(() => ['效能監看', on() ? '開' : '關', () => { G.SAVE.data.perf = on() ? 0 : 1; G.SAVE.markDirty(); }]);
  G.PERFMON = { S };
})();
