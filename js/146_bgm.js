/* ==========================================================================
 * 神諭之地 — 146_bgm.js
 * 版本    : r3.889.0  (2027-01-02)　對話、閒聊、站在地圖上的人、物件圖全部用編號對應（半身像不再用名字找）；補人物與物件編號，發佈前檢查漏編號；妖怪與夥伴音效加大、音效大小改在最後輸出調；馬牛不能穿過；宙斯影子；妖怪村樹根；石像之庭三人與碎石；同行的人在場時任務說不到話修好
 * 舊版    : r3.885.0  (2027-01-01)　所有人都會走動、開場不再衝到面前、名牌跟人不重疊、頭目兩段狂暴與免疫冰凍、招式警戒重做、全部招式音效與擊退、留守夥伴、神社守城戰、五個小任務
 * 舊版    : r3.884.0  (2027-01-01)　新居民、兩座橋分層、夥伴轉向一條規則、劇情排同一條隊、新台詞、舊圖移到備用分支
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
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
 *           ‧ 先整首抓好再播，抓過的存在手機；開始換地圖就先抓（AU.pre，02_scene 呼叫）。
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

  /* 音樂檔先整首抓好再播，抓過的存在手機（Cache Storage），之後直接從本機播，不經過網路。
   * 原本是進了地圖才開始抓，又跟地圖上的人物圖搶網路，而且每次都重抓：兩岸城人物圖最多，晚 5～10 秒才有聲音。
   * ・開始換地圖（02_scene）就先抓那張圖的曲子（AU.pre）；到了以後趁空檔依序抓：這一帶的戰鬥曲、頭目曲、下一首、隔壁地圖的曲子。
   * ・還沒抓完就要播：最多等 WT 毫秒，還沒好就停掉、改成邊抓邊播，等一下空檔再整首存起來。
   * ・換了音樂檔內容要把 BV 加 1，手機裡的舊檔才會重抓。 */
  const EL = AU.el, BL = {}, GET = {}, AC = {}, BV = 1, WT = 700, CN = 'ol-bgm-v' + BV;
  const url = k => { const i = k.endsWith('#i'), t = i ? k.slice(0, -2) : k; return G.far(t === 'title' ? SRC(t) : 'a/bgm/bgm_' + t + (i ? '_intro.ogg' : '_loop.ogg')); };
  function full(k, hi) { if (BL[k]) return Promise.resolve(1); if (GET[k]) return GET[k]; const u = url(k), ab = AC[k] = new AbortController(), net = () => fetch(u, { priority: hi ? 'high' : 'low', signal: ab.signal }).then(r => r.ok && r.status === 200 ? r : Promise.reject(r.status));
    return (GET[k] = (window.caches ? caches.open(CN).then(c => c.match(u).then(r => r || net().then(n => { c.put(u, n.clone()).catch(() => {}); return n; }))).catch(e => { if (ab.signal.aborted) throw e; return net(); }) : net())
      .then(r => r.blob()).then(b => { BL[k] = URL.createObjectURL(b.slice(0, b.size, /mp3/.test(u) ? 'audio/mpeg' : 'audio/ogg')); delete GET[k]; return 1; }, e => { delete GET[k]; throw e; })); }
  try { if (window.caches) caches.keys().then(L => { for (const n of L) if (/^ol-bgm-v/.test(n) && n !== CN) caches.delete(n); }).catch(() => {}); } catch (e) {}
  /* 音效檔也走同一個快取（216） */
  AU.keep = u => { const net = () => fetch(u).then(r => r.ok && r.status === 200 ? r : Promise.reject(r.status)); return window.caches ? caches.open(CN).then(c => c.match(u).then(r => r || net().then(n => { c.put(u, n.clone()).catch(() => {}); return n; }))).catch(net) : net(); };
  const trk = r => typeof r === 'string' ? r : r.t, first = t => INTRO[t] ? t + '#i' : t, safe = p => p.catch(() => {});
  let QT = 0, QL = [];
  const make = k => safe(full(k, 1).then(() => el(k)));   /* 抓好就先把播放器準備好：進圖那一刻最忙，到時候才建要多等一兩秒 */
  const war = id => /^(WAR_|TKB_)/.test(id);
  AU.pre = function (id) { if (!id || !AU.vol()) return; QL = []; clearTimeout(QT); make(war(id) ? 'epicbattle' : first(trk(base(id)))); };
  function more() { const id = G.SC.id; if (!id || !AU.vol() || (navigator.connection && navigator.connection.saveData)) return; const r = region(id), B = G.BOSS && G.BOSS.MAP && G.BOSS.MAP[id], bt = B && (BOSS[B] || 'raid'), L = [];
    if (G.D.scenes[id] && G.D.scenes[id].foes) L.push(BAT[r] || 'battlefield5'); if (bt) L.push(first(bt), bt); const soon = new Set(L);   /* 打起來才換的：播放器也先準備好 */ if (curPool != null) { const E = EXP[curPool]; L.push(E[((POS[curPool] || 0) + 1) % E.length]); }
    for (const p of (G.SC.def && G.SC.def.portals) || []) if (G.D.scenes[p.to]) L.push(trk(base(p.to)));
    if (curK) L.push(curK); QL = [...new Set(L)].filter(k => !BL[k]); const go = () => { const k = QL.shift(); if (k) safe(full(k).then(() => soon.has(k) && el(k))).then(() => { QT = setTimeout(go, 300); }); }; go(); }
  /* 播放器：每首一個 Audio；暫停保留進度（戰鬥結束回來續播） */
  function el(k) { let a = EL[k];
    if (!a) { a = EL[k] = new Audio(BL[k] || url(k)); a._bl = !!BL[k]; a.preload = 'auto'; a.volume = 0; a.addEventListener('ended', () => onEnd(k)); }
    else if (!a._bl && BL[k] && a.paused) { const t = a.currentTime; a._bl = true; a.src = BL[k]; if (t) a.currentTime = t; }   /* 上次是邊抓邊播的，現在有整首了 */
    return a; }
  let curK = null, curPool = null;
  function start(k, loop, v) { if (curK !== k) return; const a = el(k); a.loop = loop; const p = a.play(); if (p && p.catch) p.catch(() => {}); AU.fade(a, v === undefined ? AU.vol() : v, false); }
  function ready(k, f) { if (BL[k] || EL[k]) return f(); let d = 0; const go = () => { if (!d) { d = 1; f(); } }; setTimeout(() => { if (!d && AC[k]) AC[k].abort(); go(); }, WT); full(k, 1).then(go, go); }
  function onEnd(k) {
    if (k !== curK) return;
    if (k.endsWith('#i')) { const t = curK = k.slice(0, -2), a = el(t); a.loop = true; a.volume = AU.vol(); const p = a.play(); if (p && p.catch) p.catch(() => {}); return; }
    if (curPool != null) { const L = EXP[curPool]; POS[curPool] = ((POS[curPool] || 0) + 1) % L.length; const a = EL[k]; if (a) a.currentTime = 0; AU.play(AU.want, true); } }
  AU.play = function (k, force) {
    AU.want = k; if (!AU.unlocked) return;
    const r = resolve(k), t = trk(r), pool = typeof r === 'string' ? null : r.pool;
    const same = curK === t || curK === t + '#i';
    if (same && !force) { const a0 = EL[curK]; if (a0 && AU.vol()) { if (a0.ended) onEnd(curK); else if (a0.paused) { const p0 = a0.play(); if (p0 && p0.catch) p0.catch(() => {}); AU.fade(a0, AU.vol(), false); } } return; }   /* r3.817.0：同一首卻被暫停（切到背景、劇情、瀏覽器打斷）或已播完沒接下一首 → 接回來；原本會一直沒聲音，直到下一場戰鬥換曲 */
    const v = AU.vol(), key = INTRO[t] && !(EL[t] && EL[t].currentTime > 0) ? t + '#i' : t; curPool = pool;
    for (const n in EL) if (n !== key) AU.fade(EL[n], 0, true);
    curK = key; AU.cur = k;
    if (!v) return;
    if (key !== t) safe(full(t, 1));   /* 前奏播的時候先抓好循環段，接得上 */
    ready(key, () => start(key, key === t && pool == null)); clearTimeout(QT); QT = setTimeout(more, 5000); };
  (function head() { if (G.mode !== 'title') return setTimeout(head, 200); if (!AU.vol()) return; const go = () => { const S = G.SAVE && G.SAVE.data; if (S && S.scene && G.D.scenes[S.scene] && G.mode === 'title') AU.pre(S.scene); }; full('title', 1).then(() => { el('title'); go(); }, go); })();   /* 標題畫面時就先抓好：標題曲、上次存檔那張圖的曲子 */

  /* 設定頁：音樂來源（CC BY 4.0 標示） */
  (G.SET_EXTRA = G.SET_EXTRA || []).push(() => ['音樂來源', 'PeriTune', () => G.UI.toast('背景音樂：PeriTune / Sei Mutsuki（CC BY 4.0）peritune.com')]);
}));

/* ■ 216_sfx
 * 說明    : 音效管理。設定都在 data/table/216_sfx.json（誰用哪一組喊聲、哪個特效用哪個聲音、哪張地圖有什麼環境音、每一類的機率與上限），這裡只有規則。
 *           1. 同時最多 18 聲，2 聲留給預警；滿了先丟不重要的、遠的、快播完的。同一種隔 0.08～0.3 秒才再響；音高隨機 ±5%；依左右位置分聲道、越遠越小聲。
 *              妖怪、頭目、夥伴的聲音另外放大（表的 UP：類別 → 倍數）、遠了少減一點，走自己一條線，不會被主角連續打中的聲音壓下去；最後一起過防爆音。
 *           2. 喊聲：主角連段第一下看機率、最後一下與奧義一定喊；夥伴、妖怪、頭目出招時喊（同一組不連續用同一段）。頭目女性不喊。
 *           2b. 出招聲：普攻、招式真的打下去的那一格才響（SX.land，所有妖怪、頭目同一條規則）；起手只有喊聲。
 *           3. 特效聲照屬性：205（妖怪、頭目舊特效）、26 mx（頭目共用畫面）、305 split（裂地）各叫一次 SX.el／SX.mx，不用每招各寫。
 *           4. 射擊：139（敵方弓、鐵砲）、205（妖怪丟的東西）、49（夥伴）、27（頭目）。
 *           5. 環境音另外算：天氣、地方、鳥叫蟲鳴，慢慢淡入淡出；設定「環境音」關／小／中／大（D.envV）。腳步聲只在附近沒有怪、3 秒沒在打時很小聲地響。
 *           6. 不出聲：閃身、施法起手；會心、一閃不另外出聲；子彈命中不另外出聲。介面用原本的聲音（16_growth）。
 *           7. 音檔打成 5 包＋環境循環（a/sfx，來源見 CREDITS.txt），存在手機；換音檔要把表的 V 加 1。
 * 依賴    : 16_growth（G.AU、每格呼叫 SX.step）、205_yskill（G.YK）、217_mapfx（G.MAPFX、G.AMBX）、03_actors
 */
G.MOD(2930, '216_sfx', (function () {
  'use strict';
  const AU = G.AU; if (!AU) return; const T = G.DATA['216_sfx'].T, GR = T.GR, IDX = T.IDX, CL = T.CL, SC = G.SC, H = G.H, HH = G.FN.hh, rnd = G.FN.rnd;
  const SX = G.SFX = { on: true, max: 18, voices: [], last: {}, FILE: {}, ready: false, T, log: null };
  const D = () => (G.SAVE && G.SAVE.data) || {}, VOLS = [[0.4, 1, 0], [0.8, 1, 0], [1, 1.8, 2]], ENVV = [0, 0.5, 1, 1.7], lvV = () => { const i = D().sfxV === undefined ? 1 : D().sfxV; return VOLS[i] ? i : 1; }, vol = () => 1.5, envL = 0.8,   /* 音效小／中／大＝最後輸出才調（VOLS：[輸出, 過防爆音之前加多少, 要不要軟頂]）；前面的混音固定，不然一大聲就全被壓成一樣。envL＝環境音的基準，跟音效分開 */ envV = () => ENVV[D().envV === undefined ? 2 : D().envV];
  let ac = null, master = null, foeBus = null, revIn = null, pre9 = null, post9 = null, top9 = null, lv9 = -1, SR = 44100;
  function level() { const i = lvV(); if (!post9 || i === lv9) return; lv9 = i; const [o, k, s] = VOLS[i]; pre9.gain.value = k; post9.disconnect(); if (s) { post9.gain.value = o / s; post9.connect(top9); } else { post9.gain.value = o; post9.connect(ac.destination); } }   /* 設定換了才改；大：先除 2 再進軟頂（軟頂的曲線自己乘 2） */
  /* ---------- 開聲音：總線＋壓縮（很多聲音一起響不會爆）＋一個共用短殘響 ---------- */
  function init() { if (SX.ready) return true; ac = AU.ac; if (!ac) return false; SR = ac.sampleRate;
    master = ac.createGain(); const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.18; master.connect(comp);
    /* 妖怪、頭目、夥伴自己一條線，主角連續打中的時候不會被壓下去；兩條線最後一起過防爆音 */
    foeBus = ac.createGain(); const c2 = ac.createDynamicsCompressor(); c2.threshold.value = -14; c2.knee.value = 10; c2.ratio.value = 3; c2.attack.value = 0.004; c2.release.value = 0.15; foeBus.connect(c2);
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -4; lim.knee.value = 3; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.08; pre9 = ac.createGain(); comp.connect(pre9); c2.connect(pre9); pre9.connect(lim); post9 = ac.createGain(); lim.connect(post9);
    /* 軟頂：只有「大」會經過，0.7 以下原樣，以上慢慢收住、不超過 0.98，不會破音 */
    top9 = ac.createWaveShaper(); { const N = 2049, c = new Float32Array(N); for (let i = 0; i < N; i++) { const x = i / (N - 1) * 2 - 1, a = Math.abs(x) * 2; c[i] = Math.sign(x) * (a <= 0.7 ? a : 0.7 + 0.28 * Math.tanh((a - 0.7) / 0.28)); } top9.curve = c; } top9.connect(ac.destination); lv9 = -1; level();
    const rev = ac.createConvolver(), L = Math.floor(SR * 0.8), ir = ac.createBuffer(2, L, SR); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 2.6) * (i < SR * 0.012 ? i / (SR * 0.012) : 1); } rev.buffer = ir;
    revIn = ac.createGain(); revIn.gain.value = 0.55; revIn.connect(rev); rev.connect(master); SX.ready = true;
    Object.keys(OLD).forEach((k, i) => setTimeout(() => get(k).catch(() => {}), 120 + i * 60)); ['v', 'r', 'm'].forEach((g, i) => setTimeout(() => pack(g).catch(() => {}), 1200 + i * 500)); return true; }
  /* ---------- 音檔：打成幾包（a/sfx/pk_*.mp3），用到哪一個才解哪一個；解好的最多留 70 秒長，太久沒用的先丟 ---------- */
  const OLD = { swing_l: 1, swing_h: 1, thrust: 1, hit_flesh: 1, hit_flesh_h: 1, hit_armor: 1, hit_armor_h: 1, hit_spirit: 1, hit_wood: 1, hurt: 1, guard: 1, shot: 1, cannon: 1, boom: 1 };
  const PK = {}, BF = new Map(), WAIT9 = {}, url = f => 'a/sfx/' + f + '.mp3?s=' + T.V;
  const bytes = f => PK[f] || (PK[f] = AU.keep(url(f)).then(r => r.arrayBuffer()).catch(e => { delete PK[f]; throw e; })), pack = g => bytes('pk_' + g);
  /* mp3 開頭會多一小段靜音，切掉讓打擊即時 */
  function trim(b) { const d = b.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < 0.004) i++; i = Math.max(0, i - 24); if (i < 64) return b; const o = ac.createBuffer(b.numberOfChannels, b.length - i, b.sampleRate); for (let c = 0; c < b.numberOfChannels; c++) o.getChannelData(c).set(b.getChannelData(c).subarray(i)); return o; }
  const dec = a => new Promise((ok, no) => ac.decodeAudioData(a, ok, no));
  /* 弓放箭：氣流掃過去（程式合成，唯一不是音檔的） */
  function whoosh() { const n = Math.floor(SR * 0.2), b = ac.createBuffer(1, n, SR), y = b.getChannelData(0); let lp = 0, bp = 0; for (let i = 0; i < n; i++) { const t = i / n, f = 2 * Math.sin(Math.PI * Math.min(0.45, 2200 * Math.pow(5200 / 2200, t) / SR)), hp = Math.random() * 2 - 1 - lp - bp / 1.4; bp += f * hp; lp += f * bp; y[i] = bp * (t < 0.55 ? Math.pow(t / 0.55, 1.5) : Math.pow(1 - (t - 0.55) / 0.45, 2.2)) * 0.42; } return b; }
  function get(k) { const h = BF.get(k); if (h) { h.t = ac.currentTime; return Promise.resolve(h.b); } if (WAIT9[k]) return WAIT9[k]; const I = IDX[k];
    const p = k === 'dodge' ? Promise.resolve().then(whoosh) : OLD[k] ? bytes(k).then(a => dec(a.slice(0))).then(trim) : I ? pack(I[0]).then(a => dec(a.slice(I[1], I[1] + I[2]))).then(trim) : Promise.reject('沒有 ' + k);
    return (WAIT9[k] = p.then(b => { delete WAIT9[k]; BF.set(k, { b, t: ac.currentTime }); let s = 0; for (const v of BF.values()) s += v.b.duration; if (s > 70) for (const [q, v] of [...BF].filter(x => !OLD[x[0]]).sort((x, y) => x[1].t - y[1].t)) { if (s <= 55 || q === k) break; BF.delete(q); s -= v.b.duration; } return b; }, e => { delete WAIT9[k]; throw e; })); }
  /* ---------- 播放 ----------
   * SX.play(名字或組名, { cl 類別, x, y 位置, g 音量, rate 音高, p 機率 })
   * 類別（CL）＝[機率, 同類最多幾聲, 同一種至少隔幾秒, 優先順序, 音量]。同時最多 18 聲，其中 2 個留給預警（優先 ≥9）。
   * 滿了：丟優先順序最低的；一樣低就丟最遠、快播完的。同類滿了：比現有最遠的那個近，才換掉它。畫面外的不響（頭目、預警除外）。 */
  const AL = { gun: 'e05' }, LC = { hit_flesh: 'heroHit', hit_flesh_h: 'heroHit', hit_armor: 'heroHit', hit_armor_h: 'heroHit', hit_spirit: 'heroHit', hit_wood: 'heroHit', hurt: 'heroHurt', guard: 'guard' };
  const MIX = { swing_l: [0.5, 0.04], swing_h: [0.6, 0.06], thrust: [0.5, 0.04], dodge: [0.45, 0.04], hit_flesh: [0.8, 0.05], hit_flesh_h: [0.9, 0.08], hit_armor: [0.7, 0.08], hit_armor_h: [0.85, 0.1], hit_spirit: [0.7, 0.12], hit_wood: [0.7, 0.05], hurt: [0.8, 0.05], guard: [0.75, 0.1], shot: [0.8, 0.1], cannon: [1.0, 0.14], boom: [0.9, 0.12] };
  const NO9 = {}, one = L => { if (L.length < 2) return L[0]; let k; do k = L[(Math.random() * L.length) | 0]; while (k === NO9[L]); return (NO9[L] = k); };
  const far = o => o.x === undefined ? 0 : Math.hypot(o.x - H.x, ((o.y === undefined ? H.y : o.y) - H.y) * 1.4) / ((SC.view ? SC.view().vw : 900) / 2);
  const cut = v => { try { v.g.gain.setTargetAtTime(0, ac.currentTime, 0.008); v.s.stop(ac.currentTime + 0.04); } catch (e) {} const i = SX.voices.indexOf(v); if (i >= 0) SX.voices.splice(i, 1); };
  SX.play = function (k, o) { o = o || {}; if (!SX.on || !AU.sfxOn() || !init()) return false; k = AL[k] || k; const grp = GR[k], cl = o.cl || LC[k] || 'hero', C = CL[cl] || CL.hero; if (grp ? !grp.length : !(IDX[k] || OLD[k] || k === 'dodge')) return false;
    const t = ac.currentTime, d = far(o), gap = o.gap || C[2], lk = cl + (C[5] ? '' : k); if (d > 1.3 && C[3] < 8) return false; if (SX.last[lk] !== undefined && t - SX.last[lk] < gap) return false; if (Math.random() >= (o.p === undefined ? C[0] : o.p)) return false;
    const V = SX.voices, same = V.filter(v => v.cl === cl); if (same.length >= C[1]) { const w = same.reduce((a, b) => b.d > a.d ? b : a); if (w.d <= d + 0.15) return false; cut(w); }
    const lim = C[3] >= 9 ? SX.max : SX.max - 2; if (V.length >= lim) { const w = V.reduce((a, b) => b.pr < a.pr || (b.pr === a.pr && (b.d - a.d > 0.1 || (Math.abs(b.d - a.d) <= 0.1 && b.end < a.end))) ? b : a); if (w.pr >= C[3]) return false; cut(w); }
    SX.last[lk] = t; const id = grp ? one(grp) : k, v = { cl, pr: C[3], d, end: t + 1, s: null, g: null }; V.push(v); const off = () => { const i = V.indexOf(v); if (i >= 0) V.splice(i, 1); };
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    get(id).then(b => { if (!V.includes(v)) return; if (ac.currentTime - t > 0.16) return off();   /* 第一次用要先解檔；超過 0.16 秒就不響，免得跟畫面對不上 */
      level(); const s = ac.createBufferSource(), g = ac.createGain(), m = MIX[id] || [C[4], 0.05]; s.buffer = b; s.playbackRate.value = (o.rate || 1) * (o.fixed ? 1 : rnd(0.95, 1.05)); const up = T.UP[cl]; g.gain.value = m[0] * (o.g || 1) * vol() * (up || 1) * (1 - (up ? 0.3 : 0.55) * Math.min(1, d)); let n = g; s.connect(g);
      if (ac.createStereoPanner && o.x !== undefined) { const p = ac.createStereoPanner(), sx = SC.toScreen ? SC.toScreen(o.x, 0).x : G.LW / 2; p.pan.value = Math.max(-0.7, Math.min(0.7, (sx / G.LW - 0.5) * 1.4)); g.connect(p); n = p; }
      n.connect(up ? foeBus : master); if (m[1]) { const r = ac.createGain(); r.gain.value = m[1]; n.connect(r); r.connect(revIn); } s.onended = off; v.s = s; v.g = g; v.end = ac.currentTime + b.duration / s.playbackRate.value; s.start(); if (SX.log) SX.log.push([G.t, id, cl, Math.round(d * 100) / 100, o.g || 1, s.playbackRate.value]); }, off); return true; };
  /* 背景音樂壓低一下（頭目擊破） */
  SX.duck = function (ms, k) { const a = AU.cur && AU.el[AU.cur]; if (!a || a._dk) return; const v0 = a.volume; a._dk = 1; a.volume = v0 * (k || 0.55); setTimeout(() => { a.volume = v0; a._dk = 0; }, ms || 600); };
  /* ---------- 主角：揮擊（舊的 AU.sfx 入口）＋喝聲（連段第一下看機率，最後一下、奧義一定喊） ---------- */
  let inHit = 0; const old = AU.sfx.bind(AU), W = () => (G.WPN && G.WPN.curId && G.WPN.curId()) || 'katana', FIN = { katana: 'normal_3', nodachi: 'normal_3' };
  function cry() { const a = H.act; if (!a || a._cry) return; a._cry = 1; const n = a.name || '', ult = a.kind === 'ult' || (a.mvx && a.mvx.ul), fin = a.kind === 'atk' && (/finisher/.test(n) || n === FIN[W()]); if (a.kind === 'atk' && !fin && n !== 'normal_1') return; SX.play('v_hero', { cl: 'heroCry', p: ult || fin ? 1 : undefined, g: ult ? 1.25 : 1 }); if (ult && G.SLASHFX && G.SLASHFX.curEl) SX.cast(G.SLASHFX.curEl(), H); }
  AU.sfx = function (k) { if (!SX.on) return old(k);
    if (k === 'hit' || k === 'heavy' || k === 'crit') { if (inHit) return; return SX.play(k === 'hit' ? 'hit_flesh' : 'hit_flesh_h'); }
    if (k === 'swing' || k === 'shot' || k === 'bow') { cry(); const w = W(); return SX.play(k === 'shot' ? 'shot' : k === 'bow' ? 'dodge' : w === 'nodachi' || w === 'naginata' ? 'swing_h' : w === 'yari' ? 'thrust' : 'swing_l', { x: H.x, y: H.y }); }
    if (k === 'hurt') return SX.play('hurt'); if (k === 'boom') return SX.play('boom');
    return old(k); };   /* 介面、法術：用原本（音效系統前）的聲音 */
  /* ---------- 命中：依材質、等級 ---------- */
  const HUM_ARMOR = /doma_shield|kagemusha|taisho|samurai|armor|knight|ashigun|onihei|kurooni|shirooni|golem|gargoyle|taowu|xingtian|komaishi|nurikabe/;
  function mat(e) { const Y = G.YK, i = Y && Y.of && Y.of(e.type); if (i) { const r = Y.role ? Y.role(e.type) : i.d.role, f = i.d.form; if (r === 'armor' || HUM_ARMOR.test(e.type)) return 'armor'; if (f === '浮' || /onryo|ghost|kitsunebi|wisp|banshee|aoandon/.test(e.type)) return 'spirit'; if (f === '器') return 'wood'; return 'flesh'; }
    return HUM_ARMOR.test(e.type) ? 'armor' : 'flesh'; }
  let lastT = -1, bestLv = -1;
  (function hkD() { if (!G.damageOni) return G.WAIT(hkD, 60); const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) {
      if (!SX.on || !e || e.st === 'dead' || G.AOE) return d0.apply(this, arguments);   /* r3.340.0：大量命中時只響前幾下 */
      const h0 = e.hp, n0 = G.NUMS.length; inHit++; let r; try { r = d0.apply(this, arguments); } finally { inHit--; } if (!(e.hp < h0) && e.st !== 'dead') return r;
      const nn = G.NUMS.length > n0 ? G.NUMS[G.NUMS.length - 1] : null, crit = !!(nn && nn.crit), kill = e.st === 'dead' || e.hp <= 0, lv = crit && kill ? 3 : crit ? 2 : big ? 1 : 0, party = !!(opt && opt.party), pt = party && opt.party; if (pt && !pt.enc && !(pt.id && T.ALLY[pt.id]) && !pt._s9) SX.ally9(pt.x === undefined ? e.x : pt.x, pt.y === undefined ? e.y : pt.y, big, '', 1, pt.u);
      if (!party) { if (G.t !== lastT) { lastT = G.t; bestLv = -1; } if (lv <= bestLv && lv < 2) return r; bestLv = Math.max(bestLv, lv); }   /* 同一格多段：輕擊只響一次 */
      const m = mat(e); SX.play(m === 'armor' ? (lv ? 'hit_armor_h' : 'hit_armor') : m === 'spirit' ? 'hit_spirit' : m === 'wood' ? 'hit_wood' : (lv ? 'hit_flesh_h' : 'hit_flesh'), { cl: party ? 'foeHurt' : 'heroHit', x: e.x, y: e.y, g: party ? 0.6 : 1 });   /* 會心、一閃不另外出聲，用重擊 */
      if (kill && (e.bb || e.boss)) SX.duck(900, 0.5); return r; }; })();
  (function hkG() { if (!G.spawnFx) return G.WAIT(hkG, 60); const f0 = G.spawnFx; G.spawnFx = function (nm, a1, x) { if (nm === 'feedback_guard_a') SX.play('guard', { x }); return f0.apply(this, arguments); }; })();
  /* ---------- 誰用哪一組喊聲：名單（T.WHO）先查；沒寫的照妖怪目錄的外形分；沒登記的當人 ---------- */
  const VC = {}; function voice(ty) { if (ty in VC) return VC[ty]; const K = T.WHO.find(r => new RegExp(r[0]).test(ty)), i = G.YK && G.YK.of && G.YK.of(ty), d = i && i.d; let g = K ? K[1] : d ? (d.form === '獸' ? '獸類' : d.form === '長' ? '蛇龍' : d.form === '飛' ? '飛鳥' : d.form === '蟲' ? '蟲蛛' : d.form === '浮' ? '怨靈' : d.form === '器' ? '' : d.sz === 'S' ? '小妖' : '鬼族') : 'v_em';
    const r = (K && K[2]) || (g === 'v_em' || g === 'v_ef' ? [0.9, 0.96, 1.03, 1.08][[...ty].reduce((a, c) => a + c.charCodeAt(0), 0) % 4] : d && d.sz === 'S' ? 1.1 : d && d.sz === 'L' ? 0.88 : 1); return (VC[ty] = g && (GR[g] ? GR[g].length : IDX[g]) ? [g, r] : null); }
  const bossV = e => { const id = e.enc && e.enc.id, r = T.BOSS[e.actor] || T.BOSS[String(e.unit || '').replace(/^b_/, '')] || T.BOSS[id]; return r === undefined ? voice(e.type || '') : r ? [r[0], r[1] || 1] : null; };
  const vg = (v, big) => big && GR[v[0] + 'L'] && GR[v[0] + 'L'].length ? v[0] + 'L' : v[0];   /* 大招、現身、倒下用長的那幾段（組名後面加 L）；沒有就用同一組 */
  function foeAct(e, big) { const bb = e.bb || e.boss, v = bb ? bossV(e) : voice(e.type || ''), o = { x: e.x, y: e.y }; if (v) SX.play(vg(v, big), Object.assign(o, { cl: bb ? 'boss' : e.elite ? 'elite' : 'foe', rate: v[1] * (e.elite && !bb ? 0.93 : 1), p: big ? 1 : undefined, g: big ? 1.2 : 1 }));
    if (!bb && (e.kz || e._rg) && !/gun|yumi|archer|bow|sling/.test(e.type || '')) SX.play((e.ratio || 1) > 1.3 ? 'swing_h' : 'swing_l', { cl: 'foeSwing', x: e.x, y: e.y, g: 0.55 }); }
  /* ---------- 特效：照屬性分（跟畫面的色系同一張表），所有妖怪、頭目、招式共用 ---------- */
  SX.el = function (p, kd, n, x, y, e) { if (/heal|sigil|glint|trail|band|cloud|aura/.test(kd || '') || T.QUIET.includes(n)) return; if (kd === 'cry') { const v = e && (e.bb ? bossV(e) : voice(e.type || '')); if (v) SX.play(vg(v, 1), { cl: 'elite', x, y, p: 1, rate: v[1], g: 1.15 }); return; }
    const m = T.EL[p]; if (!m) return; if (e) e._sfA = G.t; SX.play(kd === 'breath' && GR[m[1]] && GR[m[1]].length ? m[1] : m[0], { cl: e && (e.bb || e.boss) ? 'elB' : e && e !== H ? 'elF' : 'elH', x, y });
    if (/^(earth|wind|water|fire|holy)$/.test(p) && (!e || e === H || e.bb) && Math.random() < 0.5) { const k = m[0] + 'x'; if (GR[k]) G.STORY.later(12, () => SX.play(k, { cl: 'tail', x, y })); } };   /* 餘音：碎石散落、旋風、水花退去（主角、頭目的大招才有） */
  /* 施法起手：頭目大招預警、會放法術的妖怪、主角奧義（有屬性的時候） */
  SX.cast = (p, e, big) => { const k = T.CAST[T.ELN[p] || p]; if (k) SX.play(k, { cl: big ? 'warn' : e === H ? 'elH' : 'elF', x: e.x, y: e.y }); };
  SX.mx = function (sh, e, o) { const k = T.MX[sh]; if (!k || !e) return; if (sh === 'pre') { if (o.big) { foeAct(e, 1); SX.cast(o.el, e, 1); } return; } e._sfA = G.t; SX.play(k, { cl: 'elB', x: o.x, y: o.y }); };
  /* 頭目自己那套特效（26 B.mf）：照特效名（T.VF）決定是揮、砸、放還是屬性聲；沒列的名字（預兆、拖尾、身上的光）不出聲 */
  SX.mf = (k, e, o, el) => { const v = T.VF[k]; if (v) SX.land(e, { kd: v === '#' ? '術' : v, el: v === '#' || v === '放' ? el || 'dark' : undefined, x: o.x, y: o.y }); };
  /* 妖怪丟的、吐的東西；打中的聲音 */
  SX.prj = (n, e) => { const k = T.PRJ[n]; if (k) { e._sfA = G.t; SX.play(k, { cl: 'foeShot', x: e.x, y: e.y, p: e.kz || e._rg ? undefined : 1 }); } }; SX.prjHit = (n, x, y) => { const k = T.PHIT[n]; if (k) SX.play(k, { cl: 'foeShot', x, y, p: 1 }); };
  /* ---------- 打下去的那一格：所有妖怪、頭目、每一招共用這一條 ----------
   * 誰來叫：普攻判定（03）、紅色預警時間到（139、26）、招式的每一下（139 共用招、205 專屬招與加招）、法球發射與落地（139）。
   * 聲音怎麼選：o.kd（怎麼打）→ T.LD（這一種招怎麼打）→ 看體型：大型、重甲、範圍大＝砸地，其餘＝揮擊；有屬性的用屬性聲（o.el，或招式分類 o.pool → T.POOL）。
   * 同一隻 9 格內已經出過聲（舊特效的屬性聲、投射物、上一下）就不再疊。等這一格最後才決定，讓這一招自己的特效聲先登記。 */
  const LQ = [], WT = {}, SPEAR = /yari|spear|lance|trident|naginata|spartoi|rider|centaur|dullahan|bow_|ashigaru/;
  const info = e => { const i = G.YK && G.YK.of && G.YK.of(e.type || ''); return (i && i.d) || {}; };
  function wt(e) { const r = e.ratio || e.size || 1, z = r >= 1.6 ? 3 : r >= 1.3 ? 2 : 1; if (e.bb || e.boss) return z; const k = e.type || ''; if (!(k in WT)) { const d = info(e), ro = d.role || e._fc; WT[k] = ro === 'giant' ? 3 : ro === 'armor' || d.sz === 'L' ? 2 : 1; } return Math.max(WT[k], z); }
  /* 這一下是怎麼打的：{ kd 打法, el 屬性, W 體重 1～3, s 砸地大小 }；聲音（landS）和被打的反應（139 G.REACT）共用 */
  function kindOf(e, o) { const W = wt(e), y = o.y === undefined ? e.y : o.y, a = (o.r || 0) / (HH() * G.FN.depth(y)), k0 = e.mv && typeof e.mv === 'object' ? e.mv.k : '', d = info(e);
    let kd = o.kd || (o.pool ? T.MK[o.mk] || T.POOL[o.pool] : o.basic ? (W > 1 ? '重揮' : '揮') : o.late ? '砸' : T.LDT[e.type + ':' + (e.mv && e.mv.an || '')] || T.LDT[e.type + ':' + k0] || T.LD[k0]) || '', el = o.el && T.EL[T.ELN[o.el] || o.el] ? T.ELN[o.el] || o.el : o.el === undefined ? '' : 'curse';
    if (kd[0] === '#') { el = kd.slice(1); kd = ''; } if (/^(steel|claw|blood)$/.test(el)) el = ''; if (/^(重揮|揮|刺|衝|撲|撞|砸|箭|斬|重斬|-|叫)$/.test(kd)) el = '';
    if (!el && (!kd || kd === '放' || kd === '術' || kd === '著')) kd = e.bb || e.boss ? (W > 1 ? (a >= 1.25 ? '砸' : '重揮') : o.m >= 1.6 ? '重斬' : o.lane ? '衝' : '揮') : W > 1 || (a >= 1.25 && d.form && d.form !== '人') ? '砸' : o.lane ? '衝' : '揮';
    return { kd, el, W, d, s: W + (a >= 1.4 ? 1 : 0) + (a >= 2.1 ? 1 : 0) }; }
  SX.kindOf = kindOf;
  function landS(e, o, t) { if (!o.add && ((e._sfA !== undefined && Math.abs(t - e._sfA) < 9) || (e._ldT !== undefined && t - e._ldT < 9))) return;
    const x = o.x === undefined ? e.x : o.x, y = o.y === undefined ? e.y : o.y, bb = e.bb || e.boss, cl = bb ? 'elB' : e.kz || e._rg ? 'foeSwing' : 'foeAtk', { kd, el, W, d, s } = kindOf(e, o); if (kd === '-') return;
    if (e.mv !== e._ldM) { e._ldM = e.mv; e._ldN = 0; } const n9 = e.mv && ++e._ldN > 2 ? 0.7 : 1, P = (k, g, rate, gap) => SX.play(k, { cl, x, y, g: g * n9, rate, gap });   /* 同一招連打很多下：第三下起小聲一點 */
    e._ldT = t; if (kd === '叫') { const v = bb ? bossV(e) : voice(e.type || ''); if (v) SX.play(vg(v, 1), { cl: 'elite', x, y, p: 1, rate: v[1], g: 1.15 }); return; }
    if (el) { const m = T.EL[el]; P(kd === '放' ? m[1] || m[0] : m[0], 0.95, 1, 0.14); return; }
    const spear = SPEAR.test(e.type || ''), man = !d.form || d.form === '人';
    if (kd === '揮') { if (spear) P('thrust', 1); else P(W > 1 || (man && d.sz !== 'S') ? 'swing_h' : 'swing_l', 0.95, W > 1 ? 0.88 : d.sz === 'S' ? 1.1 : 1); }
    else if (kd === '重揮') { P('swing_h', 0.9, W > 2 ? 0.78 : 0.86); P('g_砸', W > 1 ? 0.95 : 0.75, W > 2 ? 0.85 : W > 1 ? 0.95 : 1.1); }
    else if (kd === '斬') P('swing_h', 0.95, 1.06); else if (kd === '重斬') P('swing_h', 1.15, 0.84);
    else if (kd === '刺') P('thrust', 1, W > 1 ? 0.85 : 1); else if (kd === '衝') { P('swing_h', 1, W > 1 ? 0.72 : 0.85); if (W > 1) P('g_砸', 0.6, 0.9); } else if (kd === '撲') P(W > 1 ? 'swing_h' : 'swing_l', 0.95, W > 1 ? 0.8 : 0.92);
    else if (kd === '撞') P('g_砸', 0.9, 1.12); else if (kd === '箭') P('e01', 1); else if (T.ONE[kd]) P(T.ONE[kd], 1);
    else { if (s >= 3) P('f_裂地', 1.15, s > 3 ? 0.92 : 1, 0.14); else P('g_砸', s > 1 ? 1.1 : 0.9, s > 1 ? 0.95 : 1.12); } }
  /* 加招出手那一格：遠的招＝射出去的聲音，補血、加持＝結界聲；近身招等打到才響 */
  SX.cast9 = (e, pool, ai, mk) => { if (/heal|buff|rally/.test(ai || '')) return SX.land(e, { kd: '盾' }); if (!/shot|orb|ysk|summon/.test(ai || '')) return; const q = T.MK[mk] || T.POOL[pool] || ''; SX.land(e, q[0] === '#' ? { kd: '放', el: q.slice(1) } : { kd: pool === '弓' ? '箭' : '揮' }); };
  SX.land = (e, o) => { if (SX.ready && e && e !== H && LQ.length < 40) LQ.push([G.t, e, o || {}]); };
  SX.flush = () => { if (!LQ.length) return; const L = LQ.splice(0); if (SX.on && AU.sfxOn()) for (const q of L) landS(q[1], q[2], q[0]); };   /* 每格最後由 09_main 叫：同一格就響，不會被命中停格拖慢 */
  /* 夥伴：出招（揮擊＋喊聲）；射出去的東西 */
  /* 出招那一下只有喊聲（普攻看機率，招式一定喊）；揮、砸、火雷水冰等到 49 的事件真的發生那一格才響：看特效名（T.PFX），沒有就看這位夥伴打的方式（T.PDEF：[一般, 大招]） */
  SX.allyAct = P => { const a = T.ALLY[P.id]; if (a && a[0]) SX.play(a[0], { cl: 'allyCry', x: P.x, y: P.y, rate: a[2] || 1, p: P.cur && P.cur.sid !== 'ordinary' ? 1 : undefined }); };
  const aL = (L, x, y, g) => { if (L) for (const q of L) SX.play(q[0], { cl: 'ally', x, y, g: (q[1] || 1) * (g || 1), rate: q[2] || 1 }); };
  SX.allyEv = (P, ev, c) => { if (!SX.ready || ev.k === 'proj' || ev.k === 'taunt') return; const d = T.PDEF[P.id] || T.PDEF[''], e = (c && c.tg) || P.tg, far9 = ev.ranged && e; aL(T.PFX[ev.fx] || (ev.k === 'hit' ? d[ev.big || ev.r ? 1 : 0] : T.PEV[ev.z] || T.PEV[ev.k]), far9 ? e.x : P.x, far9 ? e.y : P.y, ev.echo ? 0.6 : 1); };
  SX.allyHit = p => { if (SX.ready) aL(T.PFX[p.ev.hitFx], p.x, p.gy, 0.85); };
  /* 友軍（士兵、助陣的人、英靈）：打中的那一格揮擊聲＋喊聲；在 damageOni 裡統一叫，弓、鐵砲由 279 自己指定 */
  SX.ally9 = (x, y, big, k, cry, u) => { if (!SX.ready) return; const w = G.TK && G.TK.LIVE && G.TK.LIVE.on, cl = w ? 'foeSwing' : 'ally'; SX.play(k || (big ? 'swing_h' : 'swing_l'), { cl, x, y, g: 0.95, rate: big ? 0.9 : 1 }); if (cry && !w && u) SX.play(new RegExp(T.FEM).test(u) ? 'v_ef' : 'v_am', { cl: 'allyCry', x, y, rate: 0.94 }); };
  SX.allyShot = (P, ev, sid, i) => { const a = T.ASHOT[P.id]; if (!a) return; const k = a[ev.fx] || (i ? a.next : 0) || a['']; if (k) SX.play(k, { cl: 'ally', x: P.x, y: P.y }); };
  /* ---------- 每一格：誰開始出招、腳步、起風、閃電 ---------- */
  let st9 = 0, gust9 = null, fl9 = 0, thT = -9, calmT = 0;
  SX.step = function () { if (!SX.on || !SX.ready || !AU.sfxOn()) return; const MF = G.MAPFX, AX = G.AMBX; let near = 0; const vw = SC.view ? SC.view().vw : 900;
    for (const e of G.E) { if (e.st === 'dead' || !(e.hp > 0)) continue; if (!e.ally && !(e.delay > 0) && Math.abs(e.x - H.x) < vw * 0.9) near = 1; const m = e.mv && typeof e.mv === 'object' ? e.mv : null, on = m ? m !== e._sm : e.st === 'atk' && (e._ss !== 'atk' || e.t < e._su); if (m) e._sm = m; e._ss = e.st; e._su = e.t; if (e.bb && !e._rr) { e._rr = 1; const v = bossV(e); if (v && /貓虎|狼犬|獸|蛇龍|豬/.test(v[0])) SX.play('roar', { cl: 'warn', x: e.x, y: e.y, rate: v[1] < 0.75 ? 0.85 : 1 }); } const ka = e.ka && e.ka.hits.length ? e.ka : e.fwA && e.fwA.ev.length ? e.fwA : null; if (ka && ka !== e._ska) foeAct(e); e._ska = ka; if (on) { foeAct(e); if (m && e.bb) for (const q of T.BK) if (new RegExp(q[0]).test(m.k)) { const k = q[1]; G.STORY.later(10, () => { if (e.hp > 0) SX.play(k, { cl: 'elB', x: e.x, y: e.y }); }); break; } if (/rider|centaur|dullahan|cavalry/.test(e.type || '')) SX.play('hoof', { cl: 'foeSwing', x: e.x, y: e.y, p: 1, gap: 2 }); } }
    if (G.BOSS && G.BOSS.allies) for (const q of G.BOSS.allies) for (const u of q.units) { const m = u.mv && typeof u.mv === 'object' ? u.mv : null; if (m && m !== u._sm) foeAct(u); u._sm = m; }   /* 友軍頭目出招也喊 */
    const PL = G.PARTY && G.PARTY.list; if (PL) for (const P of PL) if (P.cur !== P._sc) { P._sc = P.cur; if (P.cur) SX.allyAct(P); }
    if (near || H.act) calmT = G.t; if (AX && AX.gust && AX.gust !== gust9 && envV()) { env('gust', 0.2); } gust9 = AX && AX.gust;
    if (MF && MF.fl > fl9 && envV()) { const n = Math.random() < 0.35, t = ac.currentTime; if (t - thT > 7) { thT = t; G.STORY.later(n ? 12 : 40 + ((Math.random() * 50) | 0), () => env(n ? 'thn' : 'thf', n ? 0.55 : 0.4)); } } fl9 = (MF && MF.fl) || 0;
    /* 腳步：附近沒有怪、3 秒沒在打，才很小聲地響；一出現怪就停。落腳時間照走路圖的長度，一輪兩步 */
    if (H.st === 'walk' && G.t - calmT > 180 && envV()) { const u = G.WPN.unit && G.WPN.unit(), r = u && u.act && (u.act[H.run ? 'run' : 'walk'] || u.act.walk), T2 = (r && G.ANIM.dur(r) / 2) || 300, k = Math.floor((H.ms || 0) / T2); if (k !== st9) { st9 = k; const c = MF && MF.cur, g = T.STEP[(c && c.wet && /dirt|mud/.test(c.ground)) || (MF && MF.wxNow === 'r') ? 'water' : (c && c.ground) || 'dirt'] || T.STEP.dirt; env(g[0], 0.09 * g[1], g[2]); } } };
  /* ---------- 環境音：不算在 16 聲裡。天氣一條、地方最多兩條、鳥叫蟲鳴一條；慢慢淡入淡出 ---------- */
  function env(k, g, rate) { if (!init() || document.hidden) return; const L = GR[k]; if (!L || !L.length) return; get(one(L)).then(b => { const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = b; s.playbackRate.value = (rate || 1) * rnd(0.94, 1.06); level(); v.gain.value = g * envV() * envL; s.connect(v); v.connect(master); s.start(); if (SX.log) SX.log.push([G.t, k, 'env', 0]); }, () => {}); }
  SX.env = env; SX.leave = (a, b) => { const M = G.MAPFX; if (SX.ready && AU.sfxOn() && M && M.indoor && !!M.indoor(a) !== !!M.indoor(b)) SX.play('door', { cl: 'ui' }); }; SX.forge = () => { SX.play('anvil', { cl: 'ui' }); setTimeout(() => SX.play('forge', { cl: 'ui' }), 380); };
  const EN = SX.EN = {};
  function want() { const w = {}, id = SC.id, MF = G.MAPFX; if (!SX.on || !AU.sfxOn() || !envV() || document.hidden || G.mode !== 'play' || !id || !MF) return w; const c = MF.sid === id ? MF.cur : null, ind = MF.indoor && MF.indoor(id), wx = MF.wxNow || '', P = (c && c.parts) || [], rain = wx === 'r' || P.includes('rain') || MF.rainAt === id, k = T.PLACE[(G.EXPLORE && G.EXPLORE.IMG && G.EXPLORE.IMG[id]) || id] || T.PLACE[id];
    if (rain) w[ind ? 'roof' : (G.AMBX && G.AMBX.heavy) || (c && c.flash) ? 'storm' : 'rain'] = ind ? 0.3 : 0.4; if (wx === 'R' || (P.includes('snow') && c.wind)) w.snow = wx === 'R' ? 0.34 : 0.16; if (wx === 'S') w.sand = 0.4;
    if (k) for (const [n, g] of k) w[n] = Math.max(w[n] || 0, g * (ind ? 0.4 : 1));
    if (!ind && !rain && !/[RS]/.test(wx) && MF.can && MF.can(id) && !new RegExp(T.NOLIFE).test(id)) { const n = MF.isNight() || (MF.isN && MF.isN(id)); if (n) w[new RegExp(T.BUG).test(id) ? 'bug' : 'cricket'] = 0.2; else if (!w.sea1 && !w.sea2) w.bird = 0.17; }
    if (id === 'hub_city' && G.HUBV && G.HUBV.state && G.HUBV.state() === 'war') w.blaze = 0.2;
    const f = G.t - calmT < 180 ? 0.65 : 1; for (const n in w) w[n] *= f; return w; }
  setInterval(() => { if (!SX.ready) return; level(); const w = want(), v0 = envV() * envL * 0.8, t = ac.currentTime;
    for (const n in w) if (!EN[n]) { const o = EN[n] = { g: ac.createGain(), s: null, z: 0 }; o.g.gain.value = 0; o.g.connect(master); bytes('amb_' + n).then(a => dec(a.slice(0))).then(b => { delete PK['amb_' + n]; if (EN[n] !== o) return; const s = o.s = ac.createBufferSource(), l = T.LOOP[n] || b.duration - 0.45; s.buffer = b; s.loop = true; s.loopStart = 0.1; s.loopEnd = Math.min(b.duration - 0.02, 0.1 + l); s.connect(o.g); s.start(0, 0.1 + Math.random() * l * 0.9); }, () => { if (EN[n] === o) delete EN[n]; }); }
    for (const n in EN) { const o = EN[n], g = (w[n] || 0) * v0; o.g.gain.setTargetAtTime(g, t, 0.7); if (w[n]) o.z = 0; else if (++o.z > 8) { try { if (o.s) o.s.stop(); } catch (e) {} o.g.disconnect(); delete EN[n]; } }
    /* 屋簷滴水、山洞滴水、夜裡遠遠的狼嚎 */
    if (G.mode === 'play' && envV() && !document.hidden) { const AX = G.AMBX, MF = G.MAPFX, c = MF && MF.cur; if (AX && AX.drip.length > 2 ? Math.random() < 0.6 : c && /cave|under/.test(c.tone || '') && Math.random() < 0.13) env('drip', AX && AX.drip.length > 2 ? 0.12 : 0.2); if (MF && MF.isNight && new RegExp(T.WOLF).test(SC.id) && (MF.isNight() || MF.isN(SC.id)) && Math.random() < 0.007) env('howl', 0.16); } }, 500);
  document.addEventListener('visibilitychange', () => { if (!SX.ready) return; if (document.hidden) { for (const n in EN) EN[n].g.gain.setTargetAtTime(0, ac.currentTime, 0.05); } });
}));

