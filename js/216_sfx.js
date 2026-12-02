/* ==========================================================================
 * 檔案    : js/216_sfx.js
 * 版本    : r3.333.1  (2026-12-01)　音效：弓改用箭飛出去的氣流聲，閃身不出聲
 * 舊版    : r3.332.0  (2026-12-03)　音效第一版：程式合成的和風音效（不用音檔）、分材質命中、會心刀鳴、一閃拔刀＋重低音、連擊太鼓、混音規則
 * 說明    : 1. 全部音效在第一次用到時用程式算出波形（每種 3 個變化），之後直接播放；之後拿到錄音檔，在 SX.FILE 填檔名就會優先用檔案。
 *           2. 音效清單（SX.LIB）：
 *              揮擊：打刀輕揮、野太刀／薙刀重揮、槍刺、弓弦、鐵砲（爆＋迴響）、閃身。
 *              命中：肉（悶擊＋濕響）、甲（金屬撞擊）、靈體（空氣聲＋細鈴）、木石（器物類），各分輕、重。
 *              會心：刀鳴（金屬泛音長尾）；一閃：拔刀「鏘」＋重低音＋殘響，背景音樂壓低 0.6 秒。
 *              連擊：太鼓——10／30／50／100／500／999 音越來越高、越來越重；「極」＝大太鼓＋鈴。
 *              受傷、介面（琴音撥弦）、法術（風鈴＋氣流）。
 *           3. 混音：同時最多 14 個聲音（滿了丟掉最舊的）；同一種 45 毫秒內不重複；每次音高隨機 ±5%；依畫面左右位置分左右聲道；
 *              共用一個殘響（短廳），每種音效各自決定送多少。
 *           4. 接管舊的 G.AU.sfx（swing／hit／heavy／crit／hurt／shot／bow／ui／magic），命中改由這裡依材質與等級播放，避免重複。
 *           5. 設定頁「聲音」：音效 關／開（原本就有）＋新增「音效音量」小／中／大（存檔 D.sfxV，預設中；16_growth）。
 * 依賴    : 16_growth（G.AU：AudioContext、音效開關、BGM 元素）、204_yokai（G.YK 分類）、209_inkfx（G.INK.combo 段數）、03_actors（damageOni、heroStep）
 * ========================================================================== */
(function () {
  'use strict';
  const AU = G.AU; if (!AU) return;
  const SX = G.SFX = { on: true, max: 14, voices: [], last: {}, buf: {}, FILE: {}, ready: false };
  const S = () => (G.SAVE && G.SAVE.data && G.SAVE.data.set) || null;
  const VOLS = [0.45, 0.8, 1.15], vol = () => { const s = (G.SAVE && G.SAVE.data) || {}; const v = s.sfxV === undefined ? 1 : s.sfxV; return VOLS[v] || 0.8; };
  const rnd = (a, b) => a + Math.random() * (b - a);
  /* ---------- 合成工具（直接寫波形） ---------- */
  let ac = null, master = null, rev = null, revIn = null, SR = 44100;
  function init() { if (SX.ready) return true; ac = AU.ac; if (!ac) return false; SR = ac.sampleRate;
    master = ac.createGain(); master.gain.value = 1; const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.18; master.connect(comp); comp.connect(ac.destination);
    rev = ac.createConvolver(); const L = Math.floor(SR * 1.7), ir = ac.createBuffer(2, L, SR); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 2.6) * (i < SR * 0.012 ? i / (SR * 0.012) : 1); } rev.buffer = ir;
    revIn = ac.createGain(); revIn.gain.value = 0.55; revIn.connect(rev); rev.connect(master); SX.ready = true; warm(); return true; }
  /* 開聲音後趁空檔把每種先算好一個（每 40 毫秒算一種），戰鬥中第一次出現不會卡 */
  function warm() { const Q = Object.keys(R).flatMap(k => k === 'taiko' ? [0, 1, 2, 3, 4, 5].map(a => [k, a]) : [[k]]); const go = () => { const it = Q.shift(); if (!it) return; getBuf(it[0], it[1]); setTimeout(go, 40); }; setTimeout(go, 200); }
  const mkBuf = (dur, fn) => { const n = Math.max(1, Math.floor(SR * dur)), b = ac.createBuffer(1, n, SR), d = b.getChannelData(0); fn(d, n); let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(d[i])); if (pk > 0.98) for (let i = 0; i < n; i++) d[i] *= 0.98 / pk; return b; };
  /* 狀態變數濾波器（可隨時間改頻率） */
  function svf(x, fAt, q, mode) { let lp = 0, bp = 0; const y = new Float32Array(x.length), k = 1 / q; for (let i = 0; i < x.length; i++) { const f = 2 * Math.sin(Math.PI * Math.min(0.45, fAt(i / SR) / SR)); const hp = x[i] - lp - k * bp; bp += f * hp; lp += f * bp; y[i] = mode === 'lp' ? lp : mode === 'hp' ? hp : bp; } return y; }
  const noise = n => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1; return a; };
  const expSweep = (f0, f1, T) => t => f0 * Math.pow(f1 / f0, Math.min(1, t / T));
  /* 揮空：濾過的氣流聲，頻率由高往低掃、先強後弱 */
  const whoosh = (dur, f0, f1, q, peak, g) => mkBuf(dur, (d, n) => { const y = svf(noise(n), expSweep(f0, f1, dur), q, 'bp'); for (let i = 0; i < n; i++) { const t = i / n, e = t < peak ? Math.pow(t / peak, 1.5) : Math.pow(1 - (t - peak) / (1 - peak), 2.2); d[i] = y[i] * e * g; } });
  /* 悶擊：音高急降的正弦 */
  const thumpInto = (d, n, f0, f1, T, dec, g, off) => { let ph = 0; const o = Math.floor((off || 0) * SR); for (let i = o; i < n; i++) { const t = (i - o) / SR, f = f0 * Math.pow(f1 / f0, Math.min(1, t / T)); ph += 6.2832 * f / SR; d[i] += Math.sin(ph) * Math.exp(-t / dec) * g; } };
  /* 金屬泛音（不諧和） */
  const ringInto = (d, n, f0, parts, g, off) => { const o = Math.floor((off || 0) * SR); for (const [r, a, dec] of parts) { const f = f0 * r, det = 1 + rnd(-0.002, 0.002); let ph = rnd(0, 6.28); for (let i = o; i < n; i++) { const t = (i - o) / SR; ph += 6.2832 * f * det / SR; d[i] += Math.sin(ph) * a * g * Math.exp(-t / dec) * (t < 0.002 ? t / 0.002 : 1); } } };
  const noiseInto = (d, n, fc, q, mode, dur, g, off, atk) => { const o = Math.floor((off || 0) * SR), m = Math.min(n - o, Math.floor(dur * SR)); const y = svf(noise(m), () => fc, q, mode); for (let i = 0; i < m; i++) { const t = i / m; d[o + i] += y[i] * g * (atk && t < atk ? t / atk : 1) * Math.pow(1 - t, 2); } };
  /* ---------- 音效配方（每種回傳一個 AudioBuffer；呼叫 3 次得到 3 個變化） ---------- */
  const R = {
    swing_l: () => whoosh(rnd(0.16, 0.2), rnd(3400, 4200), rnd(900, 1300), 2.2, 0.32, 0.55),
    swing_h: () => mkBuf(0.34, (d, n) => { const a = whoosh(0.34, rnd(1500, 1900), rnd(320, 420), 1.6, 0.4, 0.7).getChannelData(0); for (let i = 0; i < n; i++) d[i] = a[i]; thumpInto(d, n, 110, 70, 0.2, 0.12, 0.12, 0.08); }),
    thrust: () => whoosh(rnd(0.12, 0.15), rnd(2600, 3200), rnd(1600, 2000), 3, 0.2, 0.55),
    bow: () => mkBuf(0.35, (d, n) => { ringInto(d, n, rnd(150, 170), [[1, 0.5, 0.09], [2, 0.25, 0.06], [3, 0.12, 0.04]], 0.6); const a = whoosh(0.25, 3000, 1800, 3, 0.15, 0.3).getChannelData(0); for (let i = 0; i < a.length && i < n; i++) d[i] += a[i]; }),
    shot: () => mkBuf(0.9, (d, n) => { noiseInto(d, n, 2600, 0.7, 'hp', 0.03, 1.0, 0); noiseInto(d, n, 320, 0.8, 'lp', 0.5, 1.1, 0.004); thumpInto(d, n, 90, 38, 0.25, 0.2, 0.7, 0); noiseInto(d, n, 900, 0.5, 'bp', 0.8, 0.12, 0.12, 0.2); }),
    dodge: () => whoosh(0.2, 2200, 5200, 1.4, 0.55, 0.42),
    hit_flesh: () => mkBuf(0.22, (d, n) => { thumpInto(d, n, rnd(150, 180), 55, 0.06, 0.07, 0.9); noiseInto(d, n, rnd(700, 950), 1.2, 'bp', 0.07, 0.55, 0.003); noiseInto(d, n, 3200, 0.8, 'hp', 0.012, 0.28, 0); }),
    hit_flesh_h: () => mkBuf(0.38, (d, n) => { thumpInto(d, n, rnd(120, 140), 42, 0.1, 0.13, 1.0); noiseInto(d, n, rnd(450, 600), 1, 'bp', 0.14, 0.7, 0.004); noiseInto(d, n, 2600, 0.8, 'hp', 0.02, 0.35, 0); }),
    hit_armor: () => mkBuf(0.45, (d, n) => { ringInto(d, n, rnd(380, 460), [[1, 0.35, 0.09], [2.73, 0.3, 0.07], [5.1, 0.22, 0.05], [8.3, 0.12, 0.03]], 0.7); noiseInto(d, n, 4000, 0.8, 'hp', 0.02, 0.6, 0); thumpInto(d, n, 160, 70, 0.05, 0.05, 0.4); }),
    hit_armor_h: () => mkBuf(0.7, (d, n) => { ringInto(d, n, rnd(260, 320), [[1, 0.4, 0.16], [2.76, 0.32, 0.12], [5.4, 0.22, 0.08], [8.9, 0.12, 0.05]], 0.8); noiseInto(d, n, 3000, 0.8, 'hp', 0.03, 0.7, 0); thumpInto(d, n, 120, 50, 0.08, 0.1, 0.7); }),
    hit_spirit: () => mkBuf(0.5, (d, n) => { const a = whoosh(0.3, 3800, 1500, 2.5, 0.12, 0.6).getChannelData(0); for (let i = 0; i < a.length; i++) d[i] += a[i]; ringInto(d, n, rnd(1150, 1350), [[1, 0.25, 0.18], [2.4, 0.12, 0.1]], 0.6, 0.01); }),
    hit_wood: () => mkBuf(0.25, (d, n) => { ringInto(d, n, rnd(520, 640), [[1, 0.5, 0.04], [1.58, 0.35, 0.03], [2.4, 0.2, 0.02]], 0.9); noiseInto(d, n, 1800, 1, 'bp', 0.04, 0.5, 0); thumpInto(d, n, 140, 70, 0.04, 0.05, 0.4); }),
    /* 會心：金屬刀鳴長尾 */
    crit: () => mkBuf(1.2, (d, n) => { noiseInto(d, n, 5200, 0.8, 'hp', 0.015, 0.8, 0); ringInto(d, n, rnd(1480, 1620), [[1, 0.42, 0.42], [1.51, 0.2, 0.3], [2.76, 0.18, 0.22], [4.2, 0.1, 0.12]], 0.7, 0.004); thumpInto(d, n, 150, 55, 0.08, 0.1, 0.6); }),
    /* 一閃：拔刀聲（高頻掃上）→ 重擊 → 長刀鳴 */
    issen: () => mkBuf(1.9, (d, n) => { const a = whoosh(0.16, 2400, 7800, 3, 0.85, 0.5).getChannelData(0); for (let i = 0; i < a.length; i++) d[i] += a[i]; noiseInto(d, n, 6000, 0.8, 'hp', 0.02, 0.9, 0.15); thumpInto(d, n, 70, 30, 0.35, 0.45, 1.1, 0.15); noiseInto(d, n, 260, 0.7, 'lp', 0.4, 0.8, 0.15);
      ringInto(d, n, rnd(1880, 2020), [[1, 0.35, 0.9], [1.5, 0.18, 0.6], [2.76, 0.15, 0.45], [4.1, 0.08, 0.25]], 0.65, 0.16); }),
    /* 太鼓：膜音（起音音高略高再落）＋鼓面拍擊雜音；t＝段數（0～5） */
    taiko: (t) => mkBuf(1.1, (d, n) => { const f = [82, 92, 104, 116, 130, 146][t] || 100; thumpInto(d, n, f * 1.7, f, 0.035, 0.32 + t * 0.03, 1.0); thumpInto(d, n, f * 2.6, f * 1.52, 0.03, 0.1, 0.25); noiseInto(d, n, 900 + t * 120, 0.9, 'lp', 0.07, 0.6, 0); noiseInto(d, n, 2600, 1, 'bp', 0.01, 0.25, 0); }),
    kiwami: () => mkBuf(2.2, (d, n) => { thumpInto(d, n, 120, 62, 0.05, 0.6, 1.1); thumpInto(d, n, 180, 95, 0.04, 0.18, 0.35); noiseInto(d, n, 700, 0.9, 'lp', 0.1, 0.8, 0);
      ringInto(d, n, 620, [[1, 0.3, 1.2], [2.0, 0.16, 0.8], [2.42, 0.18, 0.7], [3.0, 0.1, 0.5], [4.1, 0.08, 0.35]], 0.55, 0.06); }),
    hurt: () => mkBuf(0.32, (d, n) => { thumpInto(d, n, 130, 48, 0.12, 0.12, 0.9); noiseInto(d, n, 420, 1.2, 'bp', 0.14, 0.6, 0.002); noiseInto(d, n, 1600, 1, 'bp', 0.03, 0.3, 0); }),
    guard: () => mkBuf(0.6, (d, n) => { ringInto(d, n, 720, [[1, 0.35, 0.18], [2.7, 0.25, 0.12], [5.3, 0.14, 0.07]], 0.7); noiseInto(d, n, 4200, 0.8, 'hp', 0.02, 0.6, 0); }),
    /* 介面：琴音撥弦（Karplus-Strong） */
    ui: () => mkBuf(0.5, (d, n) => { const f = rnd(620, 680), P = Math.floor(SR / f), buf = noise(P); let j = 0; for (let i = 0; i < n; i++) { const a = buf[j], b = buf[(j + 1) % P]; buf[j] = (a + b) * 0.497; d[i] = a * 0.5 * (i < 40 ? i / 40 : 1); j = (j + 1) % P; } }),
    magic: () => mkBuf(1.0, (d, n) => { const a = whoosh(0.6, 900, 3600, 1.5, 0.4, 0.4).getChannelData(0); for (let i = 0; i < a.length; i++) d[i] += a[i]; ringInto(d, n, 1320, [[1, 0.18, 0.4], [1.5, 0.12, 0.35], [2.0, 0.1, 0.3]], 0.6, 0.05); }) };
  SX.R = R; SX._ac = a => { ac = a; SR = a.sampleRate; };   /* 試聽頁、離線輸出用 */
  /* 每種的混音參數：g＝音量、rv＝殘響量、pv＝音高隨機 */
  const MIX = { swing_l: [0.55, 0.05], swing_h: [0.65, 0.08], thrust: [0.5, 0.04], bow: [0.55, 0.06], shot: [0.8, 0.22], dodge: [0.45, 0.04], hit_flesh: [0.75, 0.06], hit_flesh_h: [0.9, 0.12], hit_armor: [0.6, 0.12], hit_armor_h: [0.72, 0.18],
    hit_spirit: [0.55, 0.2], hit_wood: [0.6, 0.08], crit: [0.62, 0.28], issen: [0.95, 0.4], taiko: [0.8, 0.22], kiwami: [0.85, 0.35], hurt: [0.75, 0.08], guard: [0.6, 0.15], ui: [0.4, 0.06], magic: [0.5, 0.3] };
  function getBuf(k, arg) { const key = arg !== undefined ? k + arg : k, B = SX.buf[key] || (SX.buf[key] = []); if (B.length < 3) { try { B.push(R[k](arg)); } catch (x) { return null; } } return B[(Math.random() * B.length) | 0]; }
  /* ---------- 播放 ---------- */
  SX.play = function (k, o) { o = o || {}; if (!SX.on || !AU.sfxOn() || !init() || !R[k]) return; if (ac.state === 'suspended') ac.resume().catch(() => {}); const t = ac.currentTime, key = k + (o.arg !== undefined ? o.arg : '');
    if (SX.last[key] && t - SX.last[key] < (o.gap || 0.045)) return; SX.last[key] = t; const b = getBuf(k, o.arg); if (!b) return;
    while (SX.voices.length >= SX.max) { const v = SX.voices.shift(); try { v.stop(); } catch (x) {} }
    const src = ac.createBufferSource(); src.buffer = b; src.playbackRate.value = (o.rate || 1) * (o.fixed ? 1 : rnd(0.95, 1.05));
    const m = MIX[k] || [0.6, 0.1], g = ac.createGain(); g.gain.value = m[0] * (o.g || 1) * vol(); let node = g;
    if (ac.createStereoPanner && o.x !== undefined) { const p = ac.createStereoPanner(), sx = G.SC && G.SC.toScreen ? G.SC.toScreen(o.x, 0).x : G.LW / 2; p.pan.value = Math.max(-0.7, Math.min(0.7, (sx / G.LW - 0.5) * 1.4)); g.connect(p); node = p; }
    src.connect(g); node.connect(master); if (m[1]) { const s = ac.createGain(); s.gain.value = m[1]; node.connect(s); s.connect(revIn); }
    src.onended = () => { const i = SX.voices.indexOf(src); if (i >= 0) SX.voices.splice(i, 1); }; SX.voices.push(src); src.start(t); };
  /* 背景音樂壓低一下（一閃、頭目擊破） */
  SX.duck = function (ms, k) { const a = AU.cur && AU.el[AU.cur]; if (!a || a._dk) return; const v0 = a.volume; a._dk = 1; a.volume = v0 * (k || 0.55); setTimeout(() => { a.volume = v0; a._dk = 0; }, ms || 600); };
  /* ---------- 接管舊的 AU.sfx ---------- */
  let inHit = 0; const old = AU.sfx.bind(AU), W = () => (G.WPN && G.WPN.curId && G.WPN.curId()) || 'katana';
  AU.sfx = function (k) { if (!SX.on) return old(k); const H = G.H;
    if (k === 'hit' || k === 'heavy' || k === 'crit') { if (inHit) return; return SX.play(k === 'crit' ? 'crit' : k === 'heavy' ? 'hit_flesh_h' : 'hit_flesh'); }
    if (k === 'swing') { const w = W(); return SX.play(w === 'nodachi' || w === 'naginata' ? 'swing_h' : w === 'yari' ? 'thrust' : 'swing_l', { x: H && H.x }); }
    if (k === 'shot') return SX.play('shot', { x: H && H.x }); if (k === 'bow') return SX.play('dodge', { x: H && H.x });   /* r3.333.1：弓改用氣流聲（箭飛出去），原本的閃身音效移到這裡 */
    if (k === 'hurt') return SX.play('hurt'); if (k === 'ui') return SX.play('ui', { gap: 0.03 }); if (k === 'magic') return SX.play('magic');
    return old(k); };
  /* ---------- 命中：依材質、等級 ---------- */
  const HUM_ARMOR = /doma_shield|kagemusha|taisho|samurai|armor|knight|ashigun|onihei|kurooni|shirooni|golem|gargoyle|taowu|xingtian|komaishi|nurikabe/;
  function mat(e) { const Y = G.YK, i = Y && Y.of && Y.of(e.type); if (i) { const r = Y.role ? Y.role(e.type) : i.d.role, f = i.d.form; if (r === 'armor' || HUM_ARMOR.test(e.type)) return 'armor'; if (f === '浮' || /onryo|ghost|kitsunebi|wisp|banshee|aoandon/.test(e.type)) return 'spirit'; if (f === '器') return 'wood'; return 'flesh'; }
    return HUM_ARMOR.test(e.type) ? 'armor' : 'flesh'; }
  let lastT = -1, bestLv = -1, bestE = null;
  (function hkD() { if (!G.damageOni) return setTimeout(hkD, 60); const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) {
      if (!SX.on || !e || e.st === 'dead') return d0.apply(this, arguments);
      const h0 = e.hp, n0 = G.NUMS.length; inHit++; let r; try { r = d0.apply(this, arguments); } finally { inHit--; } if (!(e.hp < h0) && e.st !== 'dead') return r;
      const nn = G.NUMS.length > n0 ? G.NUMS[G.NUMS.length - 1] : null, crit = !!(nn && nn.crit), kill = e.st === 'dead' || e.hp <= 0, lv = crit && kill ? 3 : crit ? 2 : big ? 1 : 0;
      if (G.t !== lastT) { lastT = G.t; bestLv = -1; } if (lv <= bestLv && lv < 2) return r; bestLv = Math.max(bestLv, lv);   /* 同一格多段：輕擊只響一次 */
      const m = mat(e), x = e.x, party = !!(opt && opt.party), gg = party ? 0.6 : 1;
      if (lv === 3) { SX.play('issen', { x, gap: 0.4 }); SX.duck(700); }
      else { SX.play(m === 'armor' ? (lv ? 'hit_armor_h' : 'hit_armor') : m === 'spirit' ? 'hit_spirit' : m === 'wood' ? 'hit_wood' : (lv ? 'hit_flesh_h' : 'hit_flesh'), { x, g: gg }); if (lv === 2) SX.play('crit', { x, gap: 0.12 }); }
      if (kill && (e.bb || e.boss)) SX.duck(900, 0.5);
      return r; }; })();
  /* ---------- 閃身、連擊太鼓 ---------- */
  let lastAct = null, lastTi = 0, lastN = 0;
  (function hkS() { if (!G.UI || !G.UI.step) return setTimeout(hkS, 60); const s0 = G.UI.step; G.UI.step = function () { const r = s0.apply(this, arguments); if (G.mode !== 'play' || !SX.on) return r; const H = G.H;
      lastAct = H && H.act;   /* r3.333.1：閃身不出聲 */
      const C = G.INK && G.INK.combo; if (C) { const n = C.n || 0, ti = C.ti || 0; if (n < lastN) lastTi = 0; if (ti > lastTi && n >= 10) { if (ti >= 3) SX.play('kiwami', { fixed: 1 }); else SX.play('taiko', { arg: Math.min(5, ti), fixed: 1 }); if (ti >= 3) SX.play('taiko', { arg: Math.min(5, ti), fixed: 1, g: 0.8 }); } lastTi = ti; lastN = n; }
      return r; }; })();
})();
