/* ==========================================================================
 * 神諭之地 — 146_bgm.js
 * 版本    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 背景音樂與音效
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *           1410　146_bgm
 *           2930　216_sfx
 * ========================================================================== */

/* ■ 146_bgm
 * 146_bgm.js
 * 說明    : 背景音樂改用交接清單 music_catalog（42 首／44 檔，a/bgm/*.ogg）。
 *           ‧ 城鎮固定主曲；探索每區 3 首輪播（播完換下一首、換圖續播）；
 *           ‧ 普通戰鬥依章節；頭目依頭目指定（大禍津日、九尾等先播前奏再循環）；
 *           ‧ 合戰 epicbattle、神社 sakuya、標題沿用 bgm_title.mp3。
 *           ‧ 只包裝 G.AU.play（16_growth 每 30 格呼叫一次），不另開每幀檢查。
 *           ‧ 設定頁加「音樂來源」（CC BY 4.0 標示）。
 * 依賴    : 16_growth（G.AU）、18_world（G.WORLD.meta）、26_boss（G.BOSS.enc）
 */
G.MOD(1410, '146_bgm', (function () {
  const AU = G.AU; if (!AU) return;
  const SRC = t => t === 'title' ? 'a/au/bgm_title.mp3' : 'a/bgm/bgm_' + t + '.ogg';
  const INTRO = { demise: 1, gothic_dark: 1 };
  const TOWN = { hub_city: 'windmill_village', T_ashihomura: 'harvest2', T_kayamori: 'soft_day', W_R05_05: 'soft_day', T_akebi: 'gentle_theme2', T_yokai: 'harvest6' };
  const EXP = G.DATA['146_bgm'].EXP;
  const BAT = { 1: 'battlefield5', 2: 'fight2', 3: 'kengeki', 4: 'raid_folkmetal2', 5: 'kengeki', 6: 'fight3', 7: 'battlefield5', 8: 'kengeki', 9: 'fight3',
    10: 'fight2', 11: 'fight3', 12: 'crisis', FUJI: 'kengeki', EZO: 'fight3', SKY: 'raid_folkmetal2', IZUMO: 'kengeki', SEAL: 'fight3' };
  const AME = 'amenoshita3', GOT = 'gothic_dark';
  const BOSS = { kappa: AME, raiju: AME, orochi: AME, watatsumi: AME, komakin: AME, kinhannya: AME, akaorochi: AME, susanoo: AME, seimei: AME, takemikazuchi: AME, enno: AME,
    kyubi: GOT, osakabe: GOT, tsuchigumo: GOT, izanami: GOT, omagatsuhi: 'demise' };   // 其餘（鎌鼬、鬼王、酒吞、茨木、道摩、義經、隱藏王、小王…）＝raid

  /* 場景 → 區域鍵（章 1～12 或副本鍵） */
  function region(id) { let m;
    if ((m = /^D_(FUJI|EZO|SKY|IZUMO)/.exec(id))) return m[1];
    if (/^A_|^hub_mountain$/.test(id)) return 'SEAL';
    if ((m = /^(?:W_|BG_)?R(\d\d)/.exec(id)) || (m = /^N_EX(\d\d)/.exec(id))) return +m[1];
    const mt = G.WORLD && G.WORLD.meta && G.WORLD.meta[id], d = G.D.scenes[id] || {};
    if (mt && mt.ch) return mt.ch; if (d.ch) return d.ch;
    const f = (G.SAVE.data && G.SAVE.data.flags) || {}; let c = 1; while (c < 12 && f['ch' + c]) c++; return c; }
  /* 探索曲池輪播位置（每區各自記） */
  const POS = {};
  function base(id) { if (id === 'hub_shrine') return 'sakuya'; if (TOWN[id]) return TOWN[id];
    const r = region(id), L = EXP[r] || EXP[1]; const i = POS[r] || 0; return { pool: r, t: L[i % L.length] }; }
  function bossTrack() { const e = G.BOSS && G.BOSS.enc; return (e && !e.done && BOSS[e.id]) || 'raid'; }
  function resolve(k) { const id = G.SC && G.SC.id;
    if (k === 'boss' && !(G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) && !G.E.some(e => e.boss && e.st !== 'dead')) k = 'battle';   // 舊規則把赤鬼當頭目；沒有真頭目就用普通戰鬥曲
    if (k === 'title') return 'title'; if (k === 'war') return 'epicbattle'; if (k === 'boss') return bossTrack();
    if (k === 'battle') return BAT[region(id)] || 'battlefield5'; if (k === 'shrine') return 'sakuya';
    return base(id); }

  /* 播放器：每首一個 Audio；暫停保留進度（戰鬥結束回來續播） */
  const EL = AU.el;
  function el(t, intro) { const k = intro ? t + '#i' : t; let a = EL[k];
    if (!a) { a = EL[k] = new Audio(G.far(intro ? 'a/bgm/bgm_' + t + '_intro.ogg' : INTRO[t] ? 'a/bgm/bgm_' + t + '_loop.ogg' : t === 'title' ? SRC(t) : 'a/bgm/bgm_' + t + '_loop.ogg'));
      a.preload = 'auto'; a.volume = 0; a.addEventListener('ended', () => onEnd(k)); }
    return a; }
  let curK = null, curPool = null;
  function onEnd(k) {
    if (k !== curK) return;
    if (k.endsWith('#i')) { const t = k.slice(0, -2), a = el(t); a.loop = true; a.volume = AU.vol(); curK = t; const p = a.play(); if (p && p.catch) p.catch(() => {}); return; }
    if (curPool != null) { const L = EXP[curPool]; POS[curPool] = ((POS[curPool] || 0) + 1) % L.length; const a = EL[k]; if (a) a.currentTime = 0; AU.play(AU.want, true); } }
  AU.play = function (k, force) {
    AU.want = k; if (!AU.unlocked) return;
    const r = resolve(k), t = typeof r === 'string' ? r : r.t, pool = typeof r === 'string' ? null : r.pool;
    const same = curK === t || curK === t + '#i';
    if (same && !force) { const a0 = EL[curK]; if (a0 && AU.vol()) { if (a0.ended) onEnd(curK); else if (a0.paused) { const p0 = a0.play(); if (p0 && p0.catch) p0.catch(() => {}); AU.fade(a0, AU.vol(), false); } } return; }   /* r3.817.0：同一首卻被暫停（切到背景、劇情、瀏覽器打斷）或已播完沒接下一首 → 接回來；原本會一直沒聲音，直到下一場戰鬥換曲 */
    const v = AU.vol(); curPool = pool;
    let a, key = t;
    if (INTRO[t] && !(EL[t] && EL[t].currentTime > 0)) { a = el(t, true); key = t + '#i'; a.loop = false; }
    else { a = el(t); a.loop = pool == null; }
    for (const n in EL) if (n !== key) AU.fade(EL[n], 0, true);
    curK = key; AU.cur = k;
    if (!v) return;
    const p = a.play(); if (p && p.catch) p.catch(() => {}); AU.fade(a, v, false); };

  /* 設定頁：音樂來源（CC BY 4.0 標示） */
  (G.SET_EXTRA = G.SET_EXTRA || []).push(() => ['音樂來源', 'PeriTune', () => G.UI.toast('背景音樂：PeriTune / Sei Mutsuki（CC BY 4.0）peritune.com')]);
}));

/* ■ 216_sfx
 * 說明    : 1. 音檔（a/sfx/*.mp3，錄音素材疊層，來源見 a/sfx/CREDITS.txt）：開聲音後依序載入、切掉開頭靜音；揮擊（打刀輕／野太刀薙刀重／槍刺）、
 *              命中（肉輕重、甲輕重、靈體、木石）、主角受傷、格擋。弓＝程式合成的箭飛聲。
 *           2. 不出聲：閃身、施法動作；會心、一閃不另外出聲（用重擊命中）。介面、法術用原本的聲音（舊 G.AU.sfx）。
 *           6. 鐵砲：開槍＝shot；大筒開砲＝cannon；爆炸落地＝boom（117_teppo 的 cannon／boom 呼叫）；子彈命中不另外出聲。
 *           3. 混音：同時最多 14 個聲音（滿了丟掉最舊的）；同一種 45 毫秒內不重複；每次音高隨機 ±5%；依畫面左右位置分左右聲道；共用一個短殘響。
 *           4. 接管舊的 G.AU.sfx（swing／hit／heavy／crit／hurt／bow），命中改由這裡依材質與等級播放，同一格多段只響一次。
 *           5. 格擋：跟格擋特效（feedback_guard_a）同一刻出聲。設定頁「音效音量」小／中／大（D.sfxV）。
 * 依賴    : 16_growth（G.AU：AudioContext、音效開關、BGM 元素）、204_yokai（G.YK 分類）、03_actors（damageOni、heroStep）
 */
G.MOD(2930, '216_sfx', (function () {
  'use strict';
  const AU = G.AU; if (!AU) return;
  const SX = G.SFX = { on: true, max: 8, voices: [], last: {}, buf: {}, FILE: {}, ready: false };
  const VOLS = [0.45, 0.8, 1.15], vol = () => { const s = (G.SAVE && G.SAVE.data) || {}; const v = s.sfxV === undefined ? 1 : s.sfxV; return VOLS[v] || 0.8; };
  const rnd = G.FN.rnd;
  /* ---------- 合成工具（直接寫波形） ---------- */
  let ac = null, master = null, rev = null, revIn = null, SR = 44100;
  function init() { if (SX.ready) return true; ac = AU.ac; if (!ac) return false; SR = ac.sampleRate;
    master = ac.createGain(); master.gain.value = 1; const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.18; master.connect(comp); comp.connect(ac.destination);
    rev = ac.createConvolver(); const L = Math.floor(SR * 0.8), ir = ac.createBuffer(2, L, SR); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 2.6) * (i < SR * 0.012 ? i / (SR * 0.012) : 1); } rev.buffer = ir;
    revIn = ac.createGain(); revIn.gain.value = 0.55; revIn.connect(rev); rev.connect(master); SX.ready = true; warm(); loadFiles(); return true; }
  /* 開聲音後趁空檔把每種先算好一個（每 40 毫秒算一種），戰鬥中第一次出現不會卡 */
  function warm() { const Q = Object.keys(R).map(k => [k]); const go = () => { const it = Q.shift(); if (!it) return; getBuf(it[0], it[1]); setTimeout(go, 40); }; setTimeout(go, 200); }
  const mkBuf = (dur, fn) => { const n = Math.max(1, Math.floor(SR * dur)), b = ac.createBuffer(1, n, SR), d = b.getChannelData(0); fn(d, n); let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(d[i])); if (pk > 0.98) for (let i = 0; i < n; i++) d[i] *= 0.98 / pk; return b; };
  /* 狀態變數濾波器（可隨時間改頻率） */
  function svf(x, fAt, q, mode) { let lp = 0, bp = 0; const y = new Float32Array(x.length), k = 1 / q; for (let i = 0; i < x.length; i++) { const f = 2 * Math.sin(Math.PI * Math.min(0.45, fAt(i / SR) / SR)); const hp = x[i] - lp - k * bp; bp += f * hp; lp += f * bp; y[i] = mode === 'lp' ? lp : mode === 'hp' ? hp : bp; } return y; }
  const noise = n => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1; return a; };
  const expSweep = (f0, f1, T) => t => f0 * Math.pow(f1 / f0, Math.min(1, t / T));
  /* 揮空：濾過的氣流聲，頻率由高往低掃、先強後弱 */
  const whoosh = (dur, f0, f1, q, peak, g) => mkBuf(dur, (d, n) => { const y = svf(noise(n), expSweep(f0, f1, dur), q, 'bp'); for (let i = 0; i < n; i++) { const t = i / n, e = t < peak ? Math.pow(t / peak, 1.5) : Math.pow(1 - (t - peak) / (1 - peak), 2.2); d[i] = y[i] * e * g; } });
  /* 悶擊：音高急降的正弦 */
  /* 金屬泛音（不諧和） */
  /* ---------- 音效配方（每種回傳一個 AudioBuffer；呼叫 3 次得到 3 個變化） ---------- */
  /* r3.334.0：合成音效只留「箭飛出去」（弓）；其餘改用錄音素材疊層的音檔（a/sfx），上一版合成的命中、會心、一閃、太鼓、介面、法術都拿掉 */
  const R = { dodge: () => whoosh(0.2, 2200, 5200, 1.4, 0.55, 0.42) };
  SX.FILE = { swing_l: 1, swing_h: 1, thrust: 1, hit_flesh: 1, hit_flesh_h: 1, hit_armor: 1, hit_armor_h: 1, hit_spirit: 1, hit_wood: 1, hurt: 1, guard: 1, shot: 1, cannon: 1, boom: 1 };
  const FB = SX.FB = {};   /* 解碼好的音檔 */
  function loadFiles() { Object.keys(SX.FILE).forEach((k, i) => setTimeout(() => {
      fetch('a/sfx/' + k + '.mp3').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(a => ac.decodeAudioData(a)).then(b => { FB[k] = trim(b); }).catch(() => {}); }, 120 + i * 60)); }
  /* mp3 開頭會多一小段靜音，切掉讓打擊即時 */
  function trim(b) { const d = b.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < 0.004) i++; i = Math.max(0, i - 24); if (i < 64) return b;
    const o = ac.createBuffer(b.numberOfChannels, b.length - i, b.sampleRate); for (let c = 0; c < b.numberOfChannels; c++) o.getChannelData(c).set(b.getChannelData(c).subarray(i)); return o; }
  SX.R = R; SX._ac = a => { ac = a; SR = a.sampleRate; };   /* 試聽頁、離線輸出用 */
  /* 每種的混音參數：g＝音量、rv＝殘響量、pv＝音高隨機 */
  const MIX = { swing_l: [0.5, 0.04], swing_h: [0.6, 0.06], thrust: [0.5, 0.04], dodge: [0.45, 0.04], hit_flesh: [0.8, 0.05], hit_flesh_h: [0.9, 0.08], hit_armor: [0.7, 0.08], hit_armor_h: [0.85, 0.1],
    hit_spirit: [0.7, 0.12], hit_wood: [0.7, 0.05], hurt: [0.8, 0.05], guard: [0.75, 0.1], shot: [0.8, 0.1], cannon: [1.0, 0.14], boom: [0.9, 0.12] };
  function getBuf(k, arg) { if (FB[k]) return FB[k]; if (!R[k]) return null; const key = arg !== undefined ? k + arg : k, B = SX.buf[key] || (SX.buf[key] = []); if (B.length < 3) { try { B.push(R[k](arg)); } catch (x) { return null; } } return B[(Math.random() * B.length) | 0]; }
  /* ---------- 播放 ---------- */
  SX.play = function (k, o) { o = o || {}; if (!SX.on || !AU.sfxOn() || !init() || !(R[k] || SX.FILE[k])) return; if (ac.state === 'suspended') ac.resume().catch(() => {}); const t = ac.currentTime, key = k + (o.arg !== undefined ? o.arg : '');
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
    if (k === 'hit' || k === 'heavy' || k === 'crit') { if (inHit) return; return SX.play(k === 'hit' ? 'hit_flesh' : 'hit_flesh_h'); }
    if (k === 'swing') { const w = W(); return SX.play(w === 'nodachi' || w === 'naginata' ? 'swing_h' : w === 'yari' ? 'thrust' : 'swing_l', { x: H && H.x }); }
    if (k === 'shot') return SX.play('shot', { x: H && H.x });
    if (k === 'bow') return SX.play('dodge', { x: H && H.x });   /* r3.333.1：弓改用氣流聲（箭飛出去），原本的閃身音效移到這裡 */
    if (k === 'hurt') return SX.play('hurt');   /* 介面、法術：用原本（音效系統前）的聲音 */
    return old(k); };
  /* ---------- 命中：依材質、等級 ---------- */
  const HUM_ARMOR = /doma_shield|kagemusha|taisho|samurai|armor|knight|ashigun|onihei|kurooni|shirooni|golem|gargoyle|taowu|xingtian|komaishi|nurikabe/;
  function mat(e) { const Y = G.YK, i = Y && Y.of && Y.of(e.type); if (i) { const r = Y.role ? Y.role(e.type) : i.d.role, f = i.d.form; if (r === 'armor' || HUM_ARMOR.test(e.type)) return 'armor'; if (f === '浮' || /onryo|ghost|kitsunebi|wisp|banshee|aoandon/.test(e.type)) return 'spirit'; if (f === '器') return 'wood'; return 'flesh'; }
    return HUM_ARMOR.test(e.type) ? 'armor' : 'flesh'; }
  let lastT = -1, bestLv = -1;
  (function hkD() { if (!G.damageOni) return G.WAIT(hkD, 60); const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) {
      if (!SX.on || !e || e.st === 'dead' || G.AOE) return d0.apply(this, arguments);   /* r3.340.0：大量命中時只響前幾下 */
      const h0 = e.hp, n0 = G.NUMS.length; inHit++; let r; try { r = d0.apply(this, arguments); } finally { inHit--; } if (!(e.hp < h0) && e.st !== 'dead') return r;
      const nn = G.NUMS.length > n0 ? G.NUMS[G.NUMS.length - 1] : null, crit = !!(nn && nn.crit), kill = e.st === 'dead' || e.hp <= 0, lv = crit && kill ? 3 : crit ? 2 : big ? 1 : 0;
      if (G.t !== lastT) { lastT = G.t; bestLv = -1; } if (lv <= bestLv && lv < 2) return r; bestLv = Math.max(bestLv, lv);   /* 同一格多段：輕擊只響一次 */
      const m = mat(e), x = e.x, party = !!(opt && opt.party), gg = party ? 0.6 : 1;
      SX.play(m === 'armor' ? (lv ? 'hit_armor_h' : 'hit_armor') : m === 'spirit' ? 'hit_spirit' : m === 'wood' ? 'hit_wood' : (lv ? 'hit_flesh_h' : 'hit_flesh'), { x, g: gg });   /* 會心、一閃不另外出聲，用重擊 */
      if (kill && (e.bb || e.boss)) SX.duck(900, 0.5);
      return r; }; })();
  /* ---------- 格擋：主角架勢擋下時（跟格擋特效同一刻） ---------- */
  (function hkG() { if (!G.spawnFx) return G.WAIT(hkG, 60); const f0 = G.spawnFx; G.spawnFx = function (nm, a1, x) { if (nm === 'feedback_guard_a') SX.play('guard', { x, gap: 0.12 }); return f0.apply(this, arguments); }; })();
}));
