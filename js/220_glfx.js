/* ==========================================================================
 * 檔案    : js/220_glfx.js
 * 版本    : r3.867.0  (2026-12-30)　人物站位、名牌與對話修正；21 位居民換新圖（頭身比例修正，阿紺、平八的娘、阿鈴、阿春、權太、小太郎、小六改用自己的圖，小六加半身像）；神木大小；外傳隊友台詞；測試頁新增立體模型感開關（預設關）
 * 舊版    : r3.860.0  (2026-12-29)　第 1 章新鏡頭（遠近自然縮放，走路、劇情、頭目戰同一套）；78 張地圖改好懂的名字，台詞、任務、天下爭霸據點一起改；章末由小雪帶你一起回神社、直接接後山封印檢查；披肩、古錢當場說
 * 舊版    : r3.839.0  (2026-12-25)　天下爭霸：合戰高潮（突入、擊破、總攻、潰逃）與電腦指揮、士氣與城牆調整、戰前戰術；玩測報告修正；浪人來訪、具申提案人輪替；探索戰報、盟約到期、委任保留金；本丸升級鷹架
 * 舊版    : r3.837.0  (2026-12-24)　天下爭霸招式重做：普攻62種三段連段、招式283招16池三級變化、玩家電腦敵將同招；頭目不走劇情機關；每招自己的卡面
 * 舊版    : r3.364.0  (2026-12-01)　秘傳不再出黑白（藍色劍氣看得清楚）、黑白至少隔 1.5 秒；雷獸王水窪改淡水面、連鎖閃電鎖定才亮；避雷針安全圈只在萬雷／雷神降臨時亮並標「安全」
 * 舊版    : r3.358.0  (2026-12-01)　合戰出兵加快（每批 4／5／6、5 秒一批、批內 6 格、上限 32／無盡 40）；WebGL：場景文字改走 WebGL、顯示卡記憶體上限 160MB 依久未使用回收、柔邊影子、點光源（灼燒火焰、爆炸、火焰特效、會心／重擊閃光照亮周圍）；灼燒火焰改預畫小圖
 * 說明    : 1. 受擊邊緣光：原本受擊是整張染色剪影（每次重畫一張小畫布），WebGL 時改成角色內緣亮一圈＋淡淡染色（顏色沿用 162 的受擊色，會心偏金）。
 *              2D 模式維持原本剪影。
 *           2. 黑白瞬間：一閃（209 IK.flash）約 0.4 秒、奧義發動約 0.5 秒，場景轉黑白、只留紅色（血、朱印）；介面不受影響。
 *           3. 衝擊波：重擊命中（damageOni 第三參數 big）、大筒／爆炸等，以命中點往外漾一圈；同 8 格內只出一圈，最多同時 4 圈。
 *           8. 水墨暈染換場：換地圖的淡出淡入改成墨從幾個點暈開蓋滿、再收回（1/4 解析度遮罩放大，邊緣自然柔化）；2D 模式也適用。
 *           ・WebGL 關閉時 1～3 不出現（2D 畫不了）；設定「打擊演出」關＝1～3 都不出。
 *           r3.358.0：點光源——爆炸、火焰特效、會心／重擊命中短暫照亮周圍（WebGL 後製）。
 * 依賴    : 219_glr（G.GLR.rim／ring／mono／light／flash）、162_fx3（受擊色 e._hf、e._fx3）、209_inkfx（G.INK.flash）、02_scene（SC.end 換場遮罩）
 * ========================================================================== */
(function () {
  'use strict';
  const SC = G.SC, R = () => G.GLR, juice = () => !(G.SAVE && G.SAVE.data && G.SAVE.data.juice === 0);
  /* r3.364.0：秘傳期間不出黑白（藍色劍氣會被洗成灰）；黑白至少隔 90 格（1.5 秒）才再出 */
  let monoAt = -999; const hdOn = () => { const a = G.H && G.H.act; return !!(a && a.mvx && a.mvx.hd); };
  const mono = n => { { const Z = G.TK && G.TK.KZ; if (Z && (Z.hAI || (Z.c && Z.c.tk && Z.c.tk.watch))) return; }   /* 天下爭霸：蒼真由電腦操作、自動作戰時，整個畫面不變黑白 */ if (hdOn() || G.t - monoAt < 90) return; monoAt = G.t; R().mono(n); };
  /* ---------- 2. 黑白：一閃、奧義 ---------- */
  (function hkI() { if (!G.INK || !G.INK.flash) return setTimeout(hkI, 100); const f0 = G.INK.flash; G.INK.flash = function () { if (R() && juice()) mono(22); return f0.apply(this, arguments); }; })();
  let lastUlt = null;
  (function hkU() { if (!G.UI || !G.UI.step) return setTimeout(hkU, 100); const us = G.UI.step; G.UI.step = function () { const r = us.apply(this, arguments);
      try { const a = G.H && G.H.act; if (a && a.kind === 'ult' && a !== lastUlt && !(G.TK && G.TK.KZ && G.TK.KZ.hAI) && G.mode === 'play' && R() && juice()) { lastUlt = a; mono(30); const q = SC.toScreen(G.H.x, G.H.y - G.HERO_H * 0.5 * SC.depth(G.H.y), G.H.y); R().ring(q.x, q.y, 220, 14, 30); } else if (!a) lastUlt = null; } catch (x) {}
      return r; }; })();
  /* ---------- 3. 衝擊波：重擊命中 ---------- */
  let ringT = -99;
  (function hkD() { if (!G.damageOni) return setTimeout(hkD, 100); const d0 = G.damageOni; G.damageOni = function (e, mult, big) { const h0 = e && e.hp, r = d0.apply(this, arguments);
      try { if (big && e && e.hp < h0 && G.t - ringT >= 8 && R() && R().on && juice() && !G.AOE) { ringT = G.t; const k = SC.depth(e.y), q = SC.toScreen(e.x, e.y - G.HERO_H * 0.45 * k * (e.ratio || 1), e.y), Z = SC.view().Z; R().ring(q.x, q.y, 120 * k * Z * Math.min(1.6, e.ratio || 1), 9, 20); } } catch (x) {}
      return r; }; })();
  /* ---------- r3.358.0 點光源：爆炸、火焰特效、重擊閃光 ---------- */
  (function hkV() { const VX = G.VX; if (!VX || !VX.s2) return setTimeout(hkV, 120); const s0 = VX.s2; VX.s2 = function (n, o) { const r = s0.apply(this, arguments);
      try { const L = R(); if (L && L.on && o && typeof n === 'string' && o.x !== undefined) { const k = o.k || 1, hh = G.HERO_H * SC.depth(o.y || 0);
          if (/blast|boom|explo|bomb/.test(n)) L.flash(o.x, o.y - hh * 0.3, hh * 2.0 * k, [1, 0.78, 0.45], 0.9, 16);
          else if (/burn|fire|flame|ember/.test(n)) L.flash(o.x, o.y - hh * 0.2, hh * 1.3 * k, [1, 0.5, 0.18], 0.5, Math.min(40, o.life || 20)); } } catch (x) {} return r; }; })();
  (function hkH() { if (!G.damageOni) return setTimeout(hkH, 120); const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { const h0 = e && e.hp, n0 = G.NUMS.length, r = d0.apply(this, arguments);
      try { const L = R(); if (L && L.on && e && e.hp < h0 && !G.AOE && juice() && !(opt && (opt.party || opt.rune))) { const nn = G.NUMS.length > n0 ? G.NUMS[G.NUMS.length - 1] : null, cr = nn && nn.crit, k = SC.depth(e.y), hy = e.y - G.HERO_H * 0.5 * k * (e.ratio || 1);
          if (cr || big) L.flash(e.x, hy, G.HERO_H * k * (big ? 1.8 : 1.3), cr ? [1, 0.85, 0.45] : [1, 0.95, 0.85], big ? 0.9 : 0.6, 9); } } catch (x) {} return r; }; })();
  /* ---------- 8. 水墨暈染換場 ---------- */
  const IC = document.createElement('canvas'), IG = IC.getContext('2d'); let F = null, fW = 0, fH = 0, fT = null, img = null;
  const hash = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  function noise(x, y, s) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  function field(T) { fW = Math.ceil(G.LW / 4); fH = Math.ceil(G.LH / 4); IC.width = fW; IC.height = fH; img = IG.createImageData(fW, fH); F = new Float32Array(fW * fH); const sd = Math.random() * 100;
    const B = Array.from({ length: 4 + (Math.random() * 3 | 0) }, () => [Math.random() * fW, Math.random() * fH, 0.6 + Math.random() * 0.6]), D = Math.hypot(fW, fH);
    let mn = 9, mx = -9; for (let y = 0; y < fH; y++) for (let x = 0; x < fW; x++) { let d = 9; for (const b of B) d = Math.min(d, Math.hypot(x - b[0], (y - b[1]) * 1.3) / D / b[2]);
      const n = noise(x / 14, y / 14, sd) * 0.6 + noise(x / 6, y / 6, sd + 9) * 0.3 + noise(x / 3.2, y / 3.2, sd + 3) * 0.1, v = d * 1.6 + n * 0.5; F[y * fW + x] = v; mn = Math.min(mn, v); mx = Math.max(mx, v); }
    for (let i = 0; i < F.length; i++) F[i] = (F[i] - mn) / (mx - mn); fT = T; }
  G.inkVeil = function (a) { a = Math.max(0, Math.min(1, a)); const T = SC.trans; if (!T) return G.veil(a); if (fT !== T || fW !== Math.ceil(G.LW / 4)) field(T);
    if (a >= 0.985) return G.veil(1); if (a <= 0.01) return;
    const th = a * 1.2 - 0.05, d = img.data; for (let i = 0, j = 0; i < F.length; i++, j += 4) { const v = (th - F[i]) / 0.13, al = v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v);
      /* 墨邊略帶褐（暈開的淡墨），中心是墨黑 */ d[j] = 8 + (1 - al) * 22; d[j + 1] = 5 + (1 - al) * 14; d[j + 2] = 8 + (1 - al) * 10; d[j + 3] = al * 255 | 0; }
    IG.putImageData(img, 0, 0); const c = G.ctx; c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'medium'; c.drawImage(IC, 0, 0, G.LW, G.LH); c.restore(); };
  /* ---------- 1. 受擊邊緣光：給 162 用 ---------- */
  const SETS = new WeakMap(); G.GLFX = { rimSet: u => { let s = SETS.get(u); if (!s || s.size !== u.imgs.length) { s = new Set(u.imgs); SETS.set(u, s); } return s; }, on: () => !!(R() && R().on && R().pass && juice()) };
})();
