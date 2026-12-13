/* ==========================================================================
 * 神諭之地 重製版 — 304_slashfx.js
 * Version : r3.740.0  (2026-12-13)　打刀弧形元件改走原本刀光畫法（屬性外緣）；居合・瞬拔跡（人隨墨跡衝刺＋一字刀光）；一閃刃界；雷脈／千鳥拿掉橘色雷線；火舌不再壓成細線（打刀＋野太刀）
 * 舊版    : r3.739.0  (2026-12-13)　野太刀招式／技能／秘傳／奧義／分支刀光照交接外形（大車輪、鬼斬車、天斷保留原本），出刀時機與屬性畫法照原本；不放白色斬擊圖；斬鐵拿掉白線
 * 舊版    : r3.738.0  (2026-12-13)　打刀刀光重寫：還原到換包前，交接元件改照交接表原圖顯示（不變形、寬×1.2且不超過普攻、照表不透明度與格數），上色照普攻（墨底＋屬性漸層＋乾筆墨紋＋亮芯）；各招在原呼叫處直接換交接元件；白色動作圖斬擊（03／207）兩個出口都擋；分支提示光跟屬性色；舊檔備份 js/_off/bak_r3737
 * 舊版    : r3.690.0  (2026-12-12)　分支改好按：第二段按住不放 0.2 秒就直接出分支（按住派生）；停頓派生的時間窗改成第二段一收就開始、0.5 秒；分支時機到了斬鍵外圈亮金光（倒數一圈），按住時外圈依按住進度畫滿；拿掉招式名提示。分支刀光改用新版刀光（帶屬性顏色）：打刀居合＝橫一文字大刀光、野太刀旋身＝大橫掃正反兩刀、薙刀車輪＝每圈一刀舞、長槍払い＝橫薙；舊版通用刀痕不再出現
 * 舊版    : r3.681.0  (2026-12-11)　普攻手感 v2 第一批（330_combo2）：往前踏步一律在判定前完成；非收招段打中後 5 格就能接下一段；出招轉向最近的敵人、敵人稍遠時踏步加長；停頓依武器與段數分級（輕段 3～6、收招 9～12）；收招打死敵人有 0.25 秒慢動作；霸王斬地裂開放給野太刀蓄力收招使用
 * 舊版    : r3.656.0  (2026-12-11)　雷刀光：連續主電弧、分層、分岔、閃爍退場與殘電火花，刀身不再斷三截；測試新增「刀光」分頁（依屬性調整），火／水預設改用調好的值
 * 內容    : 只接管「打刀普攻」的刀光與命中（招式、技、特技、秘傳不動）：
 *           ・軌跡庫：橫斬／逆袈裟／袈裟／C 字劈，每刀隨機抽（不連續重複）＋小幅 Z 軸變化（整面轉 ±7°、縱向 ±15%、位移）。
 *           ・最後一段（combo_finish）＝重擊：刀光放大、重刀光圖、受擊點固定「爆裂＋墨暈＋揚塵＋碎屑」、較長停頓與推鏡。
 *           ・刀光：WebGL 彎曲網格貼 Gemini 刀光圖（外緣＝刀尖亮邊、內緣墨色刀身、刀頭端最寬）；墨框／色帶／白芯三層；尾端雜訊溶解。
 *           ・屬性：預設＝水（打刀主題）；身上勾玉 4 顆屬性共鳴（wel_火／雷／冰／風／水）就換成該屬性的色帶、墨色與粒子。
 *           ・粒子：Gemini 屬性粒子圖集（sx_el_atlas）——沿途甩飛、刀光帶內碎屑、命中噴飛、地面殘留、冰寒霧／火黑煙、雷的周圍電弧。
 *           ・不支援 WebGL 或圖還沒載好：退回 168 原本的打刀普攻畫法。
 * 依賴    : 111_katana_fx（G.KF.K／add）、168_wfx（G.WFX.smear／hit 入口）、129_magatama（G.MAGA.AG().E 的 wel_ 屬性）、02_scene（SC.shake）
 * ========================================================================== */
'use strict';
(function () {
  function boot() {
    if (!(G.WFX && G.KF && G.KF.add && G.WPN)) return setTimeout(boot, 50);
    const PI = Math.PI, TAU = PI * 2, rnd = (a, b) => a + Math.random() * (b - a), eo3 = t => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
    const SC = G.SC, KY = y => G.KF.K(y), add = function () { return G.KF.add.apply(G.KF, arguments); }, MS = 16.67;
    const wid = () => G.WPN.curId(), isKat = () => !!WPN[wid()], normAct = () => { const A = G.H && G.H.act; return !!(A && A.mvx && A.mvx.norm); };
    const heavyOf = n => /finish|fin/.test(n || '') || (wid() === 'nodachi' && n === 'normal_3');
    /* ---------- 圖 ---------- */
    const KTM = ['kt_L01', 'kt_L02', 'kt_L03', 'kt_L04', 'kt_L05', 'kt_L06', 'kt_L07', 'kt_L08', 'kt_L09', 'kt_L10', 'kt_H01', 'kt_H02'];   /* r3.738.0：打刀普攻刀光遮罩（L＝普攻十款、H＝第四段重弧） */
    const IMN = KTM.concat(['fx_light', 'fx_heavy', 'fx_burst', 'fx_soft', 'fx_lines', 'fx_debris', 'fx_spikes', 'el_atlas', 'yr_beam', 'yr_ring', 'yr_tip', 'yr_pierce', 'ng_B1', 'ng_B3', 'ng_D1', 'ng_D2', 'ng_E2', 'ng_E3', 'ng_B2', 'ink_atlas', 'ym_A1', 'ym_A2', 'ym_B1', 'ym_B2', 'ym_B3', 'ym_C1', 'ym_C2', 'ym_C3', 'ym_D1', 'ym_D2', 'ym_D3', 'ym_E1', 'ym_E2', 'ym_E3', 'tp_A1', 'tp_A2', 'tp_A3', 'tp_B1', 'tp_B2', 'tp_B3', 'tp_C1', 'tp_C2', 'tp_C3', 'tp_D1', 'tp_D2', 'tp_D3', 'tp_E1', 'tp_E2', 'tp_E3', 'nd_flame', 'nd_streak', 'nd_ember', 'nd_smoke', 'nd_chips', 'nd_scorch', 'nd_wisp', 'nd_spark', 'ng_C1', 'yr_combo', 'ng_A1', 'ng_A3']), IM = {}; let nOK = 0;
    for (const n of IMN) { const im = new Image(); im.onload = () => { IM[n] = im; nOK++; if (gl && nOK === IMN.length) try { texInit(); } catch (e) { console.warn('slashfx tex', e); dead = 1; } }; im.src = 'a/p/sx_' + n + '.png'; }
    /* ---------- 屬性 ---------- */
    const RAMP = {
      fire: [[0, '#ffffff'], [.1, '#fff4c0'], [.28, '#ffc23a'], [.5, '#ff6a18'], [.75, '#c8240a'], [1, '#3a0a04']],
      water: [[0, '#ffffff'], [.14, '#e4fcff'], [.38, '#62d6ff'], [.68, '#1d6fe0'], [1, '#0b2a7a']],
      thunder: [[0, '#ffffff'], [.2, '#f6f3ff'], [.45, '#ddd6f2'], [.7, '#9a8fc4'], [.88, '#4a3f70'], [1, '#1e1035']],
      wind: [[0, '#f4fff0'], [.15, '#d8f8cf'], [.4, '#a6ee9c'], [.65, '#4ccf62'], [.85, '#1f8a3a'], [1, '#15331b']],
      ice: [[0, '#ffffff'], [.13, '#e8f7ff'], [.32, '#9fdcff'], [.56, '#4fb3f0'], [.8, '#2a6a9a'], [1, '#162a38']],
      none: [[0, '#ffffff'], [.3, '#fffbe8'], [.65, '#ffe6a0'], [1, '#b8913c']],
      pink: [[0, '#ffffff'], [.2, '#ffe4ef'], [.5, '#f59ac0'], [.8, '#d2477e'], [1, '#5a1430']],   /* r3.738.0：千本櫻／櫻花亂舞元件 */
      fire_v2: [[0, '#ffffff'], [.1, '#fff4c0'], [.26, '#ffc23a'], [.46, '#ff6a18'], [.66, '#b8240a'], [.84, '#3a1206'], [1, '#120806']] };   /* v2 火：最暗端改焦黑 */   /* 無屬性：白金刀光、純墨 */
    const EL = { none: { ink: '#111111', g: 0.04, up: 0 }, fire: { ink: '#1a0d08', g: -0.03, up: 0.8 }, water: { ink: '#13384a', g: 0.28, up: -1 }, thunder: { ink: '#1e1035', g: 0, up: 0, zap: 1 },
      wind: { ink: '#15331b', g: -0.015, up: 0.3, swirl: 0.09 }, ice: { ink: '#162a38', g: 0.36, up: -0.5, bounce: 1 } };
    const ELK = ['fire', 'thunder', 'ice', 'wind', 'water'];
    if (G.SLASHFX_V2 === undefined) G.SLASHFX_V2 = true;   /* r3.632.0：屬性刀光 v2 正式啟用；設 G.SLASHFX_V2 = false 可切回舊版 */
    const V2 = () => !!G.SLASHFX_V2;
    const curEl = () => { if (G.SLTUNE && G.SLTUNE.force) return G.SLTUNE.force; const M = G.MAGA, E = M && M.AG && M.AG().E; if (E) for (const k of ELK) if (E['wel_' + k]) return k; return 'none'; };   /* 預設無屬性；身上屬性勾玉 4 顆共鳴（wel_）才換成該屬性 */
    const rampAt = (el, q) => { const r = RAMP[el]; for (let i = 1; i < r.length; i++) if (q <= r[i][0]) return r[i][1]; return r[r.length - 1][1]; };
    const hex3 = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
    /* ---------- 軌跡庫（試看頁的數值，單位＝試看頁像素，主角身高≈230；y 向下、以腳底為原點） ---------- */
    const TR = {
      yoko: { c: [129, 145, 0.57, 0], a0: -2.79, a1: 2.0, R: 308, sp: 0, bw: 135, h0: 0.6, pk: 0.32, hq: 0.25, tl: 4.7, D: 110 },
      gyaku: { c: [-317, 556, 1, 0], a0: 1.08, a1: 0.33, R: 648, sp: 0, bw: 85, h0: 0.35, pk: 0.5, hq: 0.42, tl: 0.78, D: 80 },
      kesa: { c: [-317, 556, 1, 0, undefined, 0, 1, 1, -160], a0: 1.08, a1: 0.33, R: 648, sp: 0, bw: 85, h0: 0.35, pk: 0.5, hq: 0.33, tl: 0.78, D: 80 },
      crc: { c: [75, 108, 0.72, 0], a0: -3.0, a1: 0.72, R: 205, sp: 0.45, bw: 145, h0: 0.7, pk: 0.3, hq: 0.5, tl: 3.5, D: 100 } };
    Object.assign(TR, {   /* 野太刀：大橫掃／貼地逆袈裟；收尾固定垂直大劈砍 */
      ndyoko: { c: [200, 100, 0.32, -0.04], a0: -2.85, a1: 1.95, R: 440, sp: 0, bw: 200, h0: 0.75, pk: 0.28, hq: 0.8, tl: 4.6, D: 210 },
      ndgyaku: { c: [-317, 556, 1, 0, undefined, 0, 1, 1.5], a0: 1.12, a1: 0.33, R: 648, sp: 0, bw: 150, h0: 0.55, pk: 0.4, hq: 0.92, tl: 0.85, D: 195 },
      ndkudaki: { c: [115, 150, 0.68, 0], a0: -2.35, a1: 1.12, R: 290, sp: 0.3, bw: 225, h0: 0.8, pk: 0.25, hq: 0.96, tl: 3.4, D: 205, fin: 1 } });
    Object.assign(TR, {   /* 薙刀：長柄離心大弧（試看頁 v29）；hq＝原本輕快曲線下的命中點，沉重加速時在 pick 換算 */
      ngyoko: { c: [190, 135, 0.42, -0.03], a0: -2.85, a1: 2.05, R: 440, sp: 0, bw: 150, h0: 0.6, pk: 0.3, hq: 0.3, tl: 4.8, D: 150 },
      nggyaku: { c: [-317, 556, 1, 0, undefined, 0, 1, 1.3], a0: 1.12, a1: 0.33, R: 648, sp: 0, bw: 120, h0: 0.5, pk: 0.45, hq: 0.42, tl: 0.85, D: 110 },
      ngmai: { c: [15, 135, 0.3, 0.06], a0: PI, a1: PI + TAU * 1.08, R: 450, sp: 0, bw: 85, h0: 0.7, pk: 0.2, hq: 0.46, tl: 5.2, D: 340, mai: 1 },
      ngdrop: { c: [95, 150, 0.7, 0], a0: -2.55, a1: 1.12, R: 310, sp: 0.3, bw: 170, h0: 0.8, pk: 0.25, hq: 0.55, tl: 3.3, D: 120, fin: 1 } });
    /* 武器設定：wgt＝墨框／色帶／白芯強度；wk＝刀身轉墨比例；ease＝掃過曲線；bite＝命中卡頓；stop／shake＝每段頓幀格數／震動；at＝前搖後的命中時間（格，60fps） */
    const WPN = {
      yari: { yari: 1, pool: [], fin: null, el: 'thunder', pal: 'lance', ease: 'light', wk: 0, wgt: [0.55, 0.85, 1.3], inkS: 1.02, bwK: 1, holdL: 60, holdH: 100, lifeL: 320, lifeH: 500,
        stop: [4, 3, 4, 5], shake: [0, 0, 1, 3], hmL: [['pierce']], hmH: ['burst', 'pierce'], at: { normal_1: 9, normal_2: 10, normal_3: 10, combo_finisher_1: 12 } },
      katana: { pool: ['yoko', 'gyaku', 'kesa', 'crc'], fin: null, el: 'water', pal: 'moon', ease: 'light', wk: 0, wgt: [0.6, 0.85, 1.35], inkS: 1.02, bwK: 0.82, holdL: 50, holdH: 90, lifeL: 300, lifeH: 480,
        stop: [3, 3, 5], shake: [0, 0, 1], hmL: [['mark', 'lines'], ['mark'], ['mark', 'lines'], ['lines', 'ink'], ['mark', 'debris']], hmH: ['burst', 'ink', 'mark'], at: { normal_1: 5, normal_2: 5, normal_3: 9 } },
      nodachi: { pool: ['ndyoko', 'ndgyaku'], fin: 'ndkudaki', el: 'fire', pal: 'ember', ease: 'heavy', bite: 1, inkDrop: 1, gdust: 1, wk: 0.42, wgt: [1.0, 1.3, 0.85], inkS: 1.06, bwK: 1, holdL: 160, holdH: 220, lifeL: 520, lifeH: 700,
        stop: [5, 5, 7], shake: [2, 2, 4], hmL: [['ink', 'dust', 'debris'], ['ink', 'dust', 'mark'], ['ink', 'debris']], hmH: ['burst', 'ink', 'dust', 'debris'], at: { normal_1: 12, normal_2: 13, normal_3: 13 } },
      naginata: { seq: ['ngyoko', 'nggyaku', 'ngmai'], fin: 'ngdrop', pool: [], el: 'wind', pal: 'gale', ease: 'heavy', Dk: 1.6, wk: 0.15, wgt: [0.7, 1.0, 0.7], inkS: 1.03, bwK: 1, holdL: 210, holdH: 260, lifeL: 520, lifeH: 640,
        stop: [4, 3, 5], shake: [1, 1, 4], hmL: [['mark', 'lines', 'dust']], hmBy: { ngyoko: ['mark', 'lines', 'dust'], nggyaku: ['mark', 'dust'], ngmai: ['xcut'], ngdrop: ['ink', 'dust', 'debris'] }, hmH: ['burst', 'ink', 'dust', 'debris'], at: { normal_1: 16, normal_2: 16, combo_finisher_2: 15 } } };
    const EZ = { light: x => eo3(x), heavy: x => Math.pow(Math.min(1, Math.max(0, x)), 2.2) }, ezOf = d => EZ[d.ez || d.wp.ease];
    let lastTr = null;
    let NORD = [0, 1, 2];
    /* r3.727.0：打刀普攻新刀光（打刀刀光完整交接）：第 1、2 段從十款抽（不連續同款），第 1 段用該款軌跡 1、第 2 段用軌跡 2；
     *  第 3 段固定斜落；第 4 段重弧 H01／H02 隨機。數值已含段位倍率（不再 ×1.1／×1.12），判定照刀光（G.SLHIT 讀同一份）。 */
    const KTV = {"L01":[["yoko",129,145,0.46,0,308,-2.79,2,4.7,101,0.32,0.47,0,1,110,50,0,-0.05,0.155],["yoko",129,145,0.46,0,308,2,-1.45,3.38,101,0.32,0.47,0,1,110,50,0,-0.05,0.155]],"L02":[["kesa",-53,-105,1,0,380,-1.31,-0.215,1.1,78,0.44,0.35,0,1,80,50,0,-0.05,0.155],["gyaku",-53,402,1,0,380,1.31,0.215,1.1,78,0.44,0.35,0,1,80,50,0,-0.05,0.155]],"L03":[["yoko",96,140,0.4,0.04,281,-1.92,0.78,2.45,96,0.28,0.41,0,1,110,50,0,-0.05,0.155],["yoko",96,140,0.4,-0.1,281,0.95,-1.2,2.15,96,0.32,0.38,0,1,110,50,0,-0.05,0.155]],"L04":[["yoko",98,140,0.83,0,224,-1.35,0.61,1.96,82,0.36,0.32,0,1,110,50,0,-0.05,0.155],["yoko",98,140,0.83,0,224,0.61,-1.35,1.96,82,0.36,0.32,0,1,110,50,0,-0.05,0.155]],"L05":[["yoko",108,91,0.26,0,300,-2.38,1.8,3.94,83,0.29,0.3,0,1,110,50,0,-0.05,0.155],["yoko",113,103,0.41,-0.23,282,1.8,-1.08,2.78,83,0.29,0.3,0,1,110,50,0,-0.05,0.155]],"L06":[["yoko",98,172,0.4,0.38,295,-2.15,1.34,3.35,98,0.35,0.39,0,1,110,50,0,-0.05,0.155],["yoko",98,172,0.4,-0.38,295,2.15,-1.34,3.35,98,0.35,0.39,0,1,110,50,0,-0.05,0.155]],"L07":[["yoko",117,210,0.33,-0.08,292,-2.78,1.95,4.2,86,0.28,0.36,0,1,110,50,0,-0.05,0.155],["yoko",117,211,0.34,-0.08,292,1.95,-1.31,3.26,86,0.28,0.36,0,1,110,50,0,-0.05,0.155]],"L08":[["kesa",-48,-199,1,0,475,-1.42,-0.58,0.84,79,0.41,0.33,0,1,80,50,0,-0.05,0.155],["gyaku",-48,511,1,0,475,1.42,0.58,0.84,79,0.41,0.33,0,1,80,50,0,-0.05,0.155]],"L09":[["yoko",100,151,0.44,-0.39,286,-2.05,1.64,3.49,94,0.39,0.44,0,1,110,50,0,-0.05,0.155],["yoko",100,151,0.44,0.39,286,1.68,-1.32,3,94,0.39,0.44,0,1,110,50,0,-0.05,0.155]],"L10":[["yoko",95,146,0.67,0,250,-2.48,0.82,3.22,96,0.37,0.4,0,1,110,50,0,-0.05,0.155],["yoko",95,146,0.67,0,250,0.82,-1.48,2.3,96,0.37,0.4,0,1,110,50,0,-0.05,0.155]]};
    const KTF = { normal_3: ["kesa",-106,-164,1,0,462,-1.28,-0.4,0.9,76.67,0.46,0.33,0,1,80,50,0,-0.05,0.155], combo_finish_1: ["crc",75,108,0.72,0,225.5,-2.82,0.725,3.18,132.891,0.33,0.48,0.45,1.12,110,90,1,-0.05,0.155] };
    let ktLast = null; const KTON = () => G.KTSLASH !== false && wid() === 'katana' && KTM.every(n => tSl[n]);
    G.KTSLASH_FORCE = null;   /* 測試用：指定款式（例 'L08'） */
    function ktPick(heavy, idx) { const W = WPN.katana; let r, tx, vid;
      if (heavy) { r = KTF.combo_finish_1; vid = Math.random() < 0.5 ? 'H01' : 'H02'; tx = 'kt_' + vid; }
      else if (idx >= 2) { r = KTF.normal_3; vid = 'L01'; tx = 'kt_L01'; }
      else { const ids = Object.keys(KTV).filter(k => k !== ktLast); vid = G.KTSLASH_FORCE || ids[Math.floor(Math.random() * ids.length)]; ktLast = vid; r = KTV[vid][idx ? 1 : 0]; tx = 'kt_' + vid; }
      const [tp, cx, cy, sq, rot, R, a0, a1, tl, bw, pk, h0, sp, js, D, hold, fv, io, iw] = r, b = TR[tp] || TR.yoko;
      const c = [cx + rnd(-6, 6), cy + rnd(-5, 5), sq, rot, undefined, 0, 1, js];
      return { k: 'kt' + vid, kv: vid, c, a0, a1, R, sp, bw, h0, pk, hq: b.hq, tl, D, tex: tx, fv, hold, life: heavy ? W.lifeH : W.lifeL, heavy,
        hm: heavy ? W.hmH : W.hmL[Math.floor(Math.random() * W.hmL.length)], wp: W, io, iw, noTier: 1 }; }
    let FORCE = null; let pick = function (heavy, idx) { if (!FORCE && KTON()) { try { return ktPick(heavy, idx || 0); } catch (e) { console.warn('kt pick', e); } } const W = WPN[wid()]; let k; if (FORCE) k = FORCE; else if (heavy && W.fin) k = W.fin;
      else if (W.seq) { if (!idx || NORD.ok !== 1) { NORD = [0, 1, 2]; for (let i = 2; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [NORD[i], NORD[j]] = [NORD[j], NORD[i]]; } NORD.ok = 1; } k = W.seq[NORD[Math.min(2, idx || 0)]]; }   /* 薙刀：每輪洗牌，前段不重複 */
      else { const pool = W.pool.filter(x => x !== lastTr); k = pool[Math.floor(Math.random() * pool.length)]; } lastTr = k;
      const b = TR[k], js = heavy ? 1.12 : 1, c = b.c.slice(); while (c.length < 8) c.push(undefined);
      c[5] = rnd(-0.12, 0.12); c[6] = rnd(0.85, 1.15); c[7] = js * (b.c[7] || 1); c[0] += rnd(-12, 12); c[1] += rnd(-10, 10);
      return Object.assign({}, b, { k, c, bw: b.bw * js * (heavy ? 1.12 : 1) * W.bwK, tex: heavy || W.wk ? 'fx_heavy' : 'fx_light', fv: heavy || W.wk ? 1 : 0, hold: heavy ? W.holdH : W.holdL, life: heavy ? W.lifeH : W.lifeL,
        D: b.D * (heavy ? 1.1 : 1) * (W.Dk || 1), hm: W.hmBy && W.hmBy[k] ? W.hmBy[k] : heavy ? W.hmH : W.hmL[Math.floor(Math.random() * W.hmL.length)], heavy, wp: W, io: rnd(-0.32, 0.32), iw: rnd(0.1, wid() === 'nodachi' ? 0.3 : 0.2) }, W.Dk ? { hq: Math.pow(b.mai ? b.hq : eo3(b.hq), 1 / 2.2) } : null); };   /* 沉重加速：換算刀光掃到敵人的實際時間點 */
    const pick0 = pick; pick = function (h, i) { const d = pick0(h, i); if (!d.kv) d.life = Math.max(d.life, d.D + d.hold + 260); return d; };   /* 慢速長軌跡：保證收尾淡出時間 */
    /* 試看頁座標 → 世界座標：S＝{x,y 腳底, f 面向, u 每試看像素的世界長} */
    function slP(S, c, a, r) { const lx = Math.cos(a) * r, ly = Math.sin(a) * r * c[2], cs = Math.cos(c[3]), sn = Math.sin(c[3]); let x0 = c[0] + lx * cs - ly * sn, y0 = -c[1] + lx * sn + ly * cs;
      if (c[4] !== undefined) x0 = 2 * c[4] - x0; if (c[8] !== undefined) y0 = 2 * c[8] - y0;
      const jr = c[5] || 0, jy = c[6] || 1, js = c[7] || 1, px = 120, py = -120, dx = (x0 - px) * js, dy = (y0 - py) * jy * js, C = Math.cos(jr), Sn = Math.sin(jr);
      return [S.x + S.f * (px + dx * C - dy * Sn) * S.u, S.y + (py + dx * Sn + dy * C) * S.u]; }
    const Rof = (d, a) => d.R * (1 + (d.sp || 0) * Math.min(1.6, Math.max(0, (d.a1 - a) / (d.a1 - d.a0))));
    const pfW = (u, d) => { if (d.flat) return 1; const k = d.pk || 0.03, h0 = d.h0 === undefined ? 0.85 : d.h0; if (u < k) { const t = u / k; return h0 + (1 - h0) * t * t * (3 - 2 * t); } return Math.pow(Math.max(0, 1 - (u - k) / (1 - k)), 0.8); };
    /* r3.655.0：火／水外圈每刀隨機（設定值的 lo～hi 倍）＋水外圈沿刀弧起伏；數值可在 測試 › 開關 › 刀光外圈 調（存 SAVE.data.sltune） */
    const TUNE0 = { fLo: 0.6, fHi: 1, wLo: 0.6, wHi: 1.1, amp: 0.15, wav: 2.25, rph: 1, sag: 18, fK: 1, wK: 1, iK: 1, nK: 1,
      tW: 1, tJit: 1, tBr: 3, tHold: 0.6, tSpk: 3, tMs: 40, tGlow: 1 };   /* r3.656.0：火／水預設照測試頁調好的值；雷新參數 */
    const TU = () => { const d = G.SAVE && G.SAVE.data; if (!d) return TUNE0; const t = d.sltune || (d.sltune = Object.assign({}, TUNE0)); for (const k in TUNE0) if (t[k] === undefined) t[k] = TUNE0[k]; return t; };
    const frRoll = el => { const t = TU(); return el === 'fire' ? rnd(t.fLo, t.fHi) : el === 'water' ? rnd(t.wLo, t.wHi) : 1; };
    const wvK = (o, a) => { if (o.el !== 'water' || !o.d) return 1; const t = TU(), d = o.d, q = (a - d.a0) / ((d.a1 - d.a0) || 1); return Math.max(0.05, 1 + t.amp * Math.sin(6.2832 * t.wav * q + (o.wph || 0))); };
    G.SLTUNE = { TU, TUNE0, force: null };
    /* 測試頁：測試 › 刀光（依屬性分頁調整；存 SAVE.data.sltune） */
    const PDEF = { fire: [['fK', '外圈基準倍率', 0.05, 0, 3], ['fLo', '每刀隨機下限', 0.05, 0, 2], ['fHi', '每刀隨機上限', 0.05, 0, 2]],
      water: [['wK', '外圈基準倍率', 0.05, 0, 3], ['wLo', '每刀隨機下限', 0.05, 0, 2], ['wHi', '每刀隨機上限', 0.05, 0, 2], ['amp', '起伏幅度', 0.05, 0, 0.95], ['wav', '浪數', 0.25, 0.5, 6], ['sag', '收刀下垂', 2, 0, 120]],
      thunder: [['tW', '電弧粗細', 0.1, 0.2, 3], ['tJit', '抖動幅度', 0.1, 0, 3], ['tBr', '分岔數', 1, 0, 6], ['tHold', '刀身保留（倍）', 0.05, 0.1, 1.5], ['tSpk', '殘電火花數', 1, 0, 8], ['tMs', '重畫間隔（毫秒）', 5, 15, 120], ['tGlow', '光暈強度', 0.1, 0, 3]],
      ice: [['iK', '外圈基準倍率', 0.05, 0, 3]], wind: [['nK', '外圈基準倍率', 0.05, 0, 3]] };
    const ELN = [['fire', '火'], ['water', '水'], ['thunder', '雷'], ['ice', '冰'], ['wind', '風']];
    (function hkT() { const I = G.ID; if (!I || !I.page) return setTimeout(hkT, 400); if (I.page._slt) return; const p0 = I.page; I.page = function (k, u, btn) { const r = p0.apply(this, arguments); if (k !== 'slash') return r;
        try { const t = TU(), F = G.SLTUNE, sel = F.sel || (F.sel = 'water'), f2 = v => (Math.round(v * 100) / 100).toString();
          u.head('選擇屬性'); u.grid(ELN, 5, ([e, n], bx, by, bw) => btn(bx, by, bw, u.RH, n, () => { F.sel = e; }, e === sel ? 'on' : 'test'));
          u.head((ELN.find(q => q[0] === sel) || [])[1] + '屬性刀光'); const L = [];
          for (const [key, nm, st, lo, hi] of PDEF[sel] || []) { const pair = { fLo: 'fHi', wLo: 'wHi' }[key], pairH = { fHi: 'fLo', wHi: 'wLo' }[key];
            L.push(['－', () => { t[key] = Math.max(lo, Math.round((t[key] - st) * 100) / 100); if (pair) t[key] = Math.min(t[key], t[pair]); G.SAVE.markDirty(); }]);
            L.push([nm + '　' + f2(t[key]), () => {}]); L.push(['＋', () => { t[key] = Math.min(hi, Math.round((t[key] + st) * 100) / 100); if (pairH) t[key] = Math.max(t[key], t[pairH]); G.SAVE.markDirty(); }]); }
          if (sel === 'water') L.push(['浪峰位置隨機：' + (t.rph ? '開' : '關'), () => { t.rph = t.rph ? 0 : 1; G.SAVE.markDirty(); }], ['', null], ['', null]);
          u.grid(L, 3, ([n, fn], bx, by, bw) => { if (n) btn(bx, by, bw, u.RH, n, fn); });
          u.head('預覽'); u.grid([['預覽屬性：' + (F.force ? (ELN.find(q => q[0] === F.force) || [])[1] : '照勾玉'), () => { F.force = F.force === sel ? null : sel; }, F.force ? 'on' : 'test'],
            ['試砍 3 刀', () => { G.MENU.close(); let n = 0; const go = () => { G.IN.atk = true; if (++n < 3) G.STORY.later(16, go); }; G.STORY.later(20, go); }],
            ['此屬性恢復預設', () => { for (const q of PDEF[sel] || []) t[q[0]] = TUNE0[q[0]]; if (sel === 'water') t.rph = TUNE0.rph; G.SAVE.markDirty(); }]], 3, ([n, fn, kd], bx, by, bw) => btn(bx, by, bw, u.RH, n, fn, kd));
          u.text('「預覽屬性」按一下改成目前選的屬性（不用裝勾玉），再按一下回到照勾玉。');
          const cur = {}; for (const q of PDEF[sel] || []) cur[q[0]] = t[q[0]]; if (sel === 'water') cur.rph = t.rph; u.text('目前數值：' + JSON.stringify(cur), G.C.ink); } catch (x) { console.warn('sltune page', x); }
        return r; }; I.page._slt = 1; })();
    const FRGo = o => (o.d && o.d.ft || 1) * FRG(o.el) * (G.SLASHFX_V2 && WSZ[o.wid] && WSZ[o.wid].fr || 1) * (o.frR || 1) * ({ fire: TU().fK, water: TU().wK, ice: TU().iK, wind: TU().nK }[o.el] || 1), FRG = el => el === 'fire' ? (G.SLASHFX_V2 ? 2.5 : 0.26) : el === 'water' ? (G.SLASHFX_V2 ? 1.2 : 0.22) : el === 'wind' ? (G.SLASHFX_V2 ? 0.6 : 0.34) : el === 'ice' && G.SLASHFX_V2 ? 0.35 : 0, ELKN = el => el === 'fire' ? 1 : el === 'water' ? 2 : el === 'ice' ? 3 : el === 'wind' ? 4 : 0;
    function edgeP(S, d, a, sc, u, fr) { const p = slP(S, d.c, a, Rof(d, a)), q = slP(S, d.c, a + 0.01, Rof(d, a + 0.01)), cc = slP(S, d.c, 0, 0); let nx = -(q[1] - p[1]), ny = q[0] - p[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      if (nx * (cc[0] - p[0]) + ny * (cc[1] - p[1]) < 0) { nx = -nx; ny = -ny; } const w = d.bw * S.u * sc * pfW(u, d), ox = (sc - 1) * 60 * S.u + w * (fr || 0); if (d.rad) { const pi = slP(S, d.c, a, Math.max(0, Rof(d, a) - d.bw * sc * pfW(u, d))); return [p[0] - nx * ox, p[1] - ny * ox, pi[0], pi[1]]; } return [p[0] - nx * ox, p[1] - ny * ox, p[0] + nx * w, p[1] + ny * w]; }   /* d.rad：內緣往中心等比縮 */
    const slHead = (o, t) => { const d = o.d, x = Math.min(1, Math.max(0, t / d.D)), q = ezOf(d)(x); return { q, h: d.a0 + (d.a1 - d.a0) * q, x }; };
    /* ---------- WebGL ---------- */
    let glc = null, gl = null, dead = 0, P2, buf2, U2 = {}, tSl = {}, tRamp = {}, tNz;
    try { glc = document.createElement('canvas'); gl = glc.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: true }); } catch (e) { gl = null; }
    /* r3.650.0：手機顯示卡記憶體吃緊時瀏覽器會收回這個獨立的 WebGL；原本收回後 dead=1 永久沒有新刀光（只剩舊版 smear，要連按到某些段才看得到）。
     *  改成：收回時先停畫，恢復後重建程式與貼圖。 */
    if (!gl) dead = 1; else { glc.addEventListener('webglcontextlost', ev => { ev.preventDefault(); dead = 1; texOK = 0; }, false);
      glc.addEventListener('webglcontextrestored', () => { try { U2 = {}; tSl = {}; tRamp = {}; if (nOK === IMN.length) texInit(); dead = 0; G.SLRST = (G.SLRST || 0) + 1; } catch (e) { console.warn('slashfx restore', e); } }, false); }
    /* 單一刀光畫壞只丟掉那一刀，不再整個關掉（原本任何一次例外就 dead=1 到重開遊戲） */
    let errN = 0; const bad = (o, e, w) => { if (errN++ < 5) console.warn(w, e); if (o && o.d) o.t = o.d.life + 1; };
    const VS = 'attribute vec2 p;attribute vec2 uv;uniform vec2 res;uniform vec3 m0;uniform vec3 m1;varying vec2 vUv;void main(){vUv=uv;vec2 c=vec2(m0.x*p.x+m0.y*p.y+m0.z,m1.x*p.x+m1.y*p.y+m1.z);gl_Position=vec4(c.x/res.x*2.-1.,1.-c.y/res.y*2.,0,1);}';
    const FS = `precision highp float;uniform sampler2D tex;uniform sampler2D ramp;uniform sampler2D nz;uniform float dis;uniform float now;uniform float len;uniform float mode;uniform float fv;uniform vec3 ink;uniform vec3 wgt;uniform float wk;uniform float elk;uniform float fr;uniform float hp;uniform float io;uniform float iw;uniform float v2;uniform float thn;uniform float tier;uniform sampler2D msk;uniform float mk;uniform vec2 mr;
varying vec2 vUv;
void main(){float u=vUv.x,vr=vUv.y,v0=fr/(1.+fr);
if(mk>0.5){float s=(hp-u*len)*mr.x;vec4 e=texture2D(msk,vec2(clamp(s,0.,1.),0.5));if(e.a<0.5)discard;float vb=(vr-v0)/(1.-v0),eo=e.r,ei=max(e.g,e.r+0.04);   /* r3.739.0 交接外形：原本刀光照畫（位置／大小／時機／刀身／火舌不變），只依交接圖每一段的外緣 eo／內緣 ei 把刀身收進交接輪廓；外緣外側照原本長火舌 */
  if(vb<eo)vr=v0-(eo-vb)*(1.-v0);else{float vn=(vb-eo)/(ei-eo);if(vn>1.)discard;vr=v0+vn*(1.-v0);}}
if(vr<v0){float q=(v0-vr)/v0;float th0=dis*1.25-0.25;float nn=texture2D(nz,vec2(u*1.6-now*0.0012,0.3)).r;float kp=smoothstep(th0,th0+0.18,nn*0.6+(1.-u)*0.4);
  float hd=smoothstep(0.,0.06,u)*(1.-u*0.75)*kp;if(hd<0.01)discard;
  float P=hp-u*len;   /* 沿弧的絕對位置：邊緣圖案釘在軌跡上，刀頭掃過就一路長出、往後拖 */
  if(elk>3.5){float Ps=P+now*0.0005,fm=0.;for(int si=0;si<3;si++){float s=0.22+float(si)*0.3;float cn=s+0.07*sin(Ps*9.+s*7.+now*0.004);float ln=smoothstep(0.05,0.,abs(q-cn));float br=smoothstep(0.32,0.62,texture2D(nz,vec2(Ps*4.+s*3.,s+now*0.0003)).r);fm=max(fm,ln*br);}   /* 風：外緣 3 條交錯的細氣流絲帶，飛白斷續、往刀尾流 */
    fm*=hd*(1.-q*0.4)*(v2>0.5?0.55:1.);if(fm<0.01)discard;vec3 c=mix(vec3(0.75,1.,0.88),vec3(1.),1.-q);
    if(mode>1.5){float k=fm*0.35;gl_FragColor=vec4(ink*k,k);}else if(mode<0.5){float k=fm*0.85;gl_FragColor=vec4(c*k,k);}else{float k=fm*0.6;gl_FragColor=vec4(vec3(k),k);}}
  else if(elk<1.5&&v2>0.5){float Pf=P+q*0.2-now*0.0012+(sin(now*0.009+P*7.)*0.03+sin(now*0.017+P*13.)*0.012)*q*q*2.5;   /* v2 火：火焰密度場（多層雜訊、往外上升），火舌自然長出、分叉、斷開，沿斬擊方向前傾並隨風擺 */
    hd=smoothstep(0.,0.04,u)*smoothstep(1.,0.88,u)*kp;   /* 火舌沿全長分布 */
    float f1=texture2D(nz,vec2(Pf*2.6,q*1.0-now*0.0032)).r,f2=texture2D(nz,vec2(Pf*6.3+f1*0.45,q*2.2-now*0.0055)).r,f3=texture2D(nz,vec2(Pf*13.+f2*0.35,q*4.6-now*0.0085)).r,w0=texture2D(nz,vec2(Pf*0.8,0.71)).r;
    float f=f1*0.52+f2*0.3+f3*0.18,dn=f*1.3-q*(1.75-0.7*smoothstep(0.35,0.8,w0))+0.02;   /* 低頻 w0：一段段大火舌／小火舌交錯 */
    float fm=smoothstep(0.,0.09,dn)*hd;if(fm<0.01)discard;float r=clamp(1.-dn*2.3,0.,1.);   /* r：0＝焰心熱、1＝焰尖冷 */
    vec3 c=texture2D(ramp,vec2(clamp(0.14+pow(r,1.1)*0.6+u*0.08,0.,0.8),.5)).rgb*(0.85+0.25*f2);
    if(mode>1.5){float k=fm*smoothstep(0.75,1.,r)*0.3;gl_FragColor=vec4(ink*k,k);}else if(mode<0.5){float k=fm*(1.-smoothstep(0.6,1.,r)*0.7);gl_FragColor=vec4(c*k,k);}else{float k=fm*pow(max(0.,1.-r),2.5)*0.45;gl_FragColor=vec4(vec3(1.,0.8,0.45)*k,k);}}
  else if(elk<1.5){float Pf=P+q*0.05+now*0.00025;   /* 火：沿軌跡拉長的雜訊火焰（不用週期尖角），尖端柔和淡出、往刀尾流 */
    float f1=texture2D(nz,vec2(Pf*1.3,q*0.3+now*0.0006)).r,f2=texture2D(nz,vec2(Pf*3.4+f1*0.4,q*0.75-now*0.0011)).r,f3=texture2D(nz,vec2(Pf*7.,q*1.4+now*0.002)).r;
    float fl=f1*0.55+f2*0.35+f3*0.2;float fm=v2>0.5?smoothstep(q*0.95+0.12,q*0.95+0.3,fl)*hd*pow(1.-q,1.2):smoothstep(q*0.9+0.05,q*0.9+0.45,fl)*hd*pow(1.-q,0.6);if(fm<0.01)discard;   /* 火：外緣鋸齒火舌往外竄 */
    vec3 c=texture2D(ramp,vec2(clamp(0.06+q*0.5+u*0.3,0.,1.),.5)).rgb;
    if(mode>1.5){float k=fm*smoothstep(0.55,1.,q)*0.5;gl_FragColor=vec4(ink*k,k);}else if(mode<0.5){float k=fm*0.9;gl_FragColor=vec4(c*k,k);}else{float k=fm*(1.-q)*0.7;gl_FragColor=vec4(vec3(1.,0.93,0.7)*k,k);}}
  else if(elk>2.5&&elk<3.5&&v2>0.5){float fz=texture2D(nz,vec2(P*6.,q*1.5)).r,fm=smoothstep(q-0.12,q+0.12,0.35+0.5*fz)*hd*(1.-q*0.6);if(fm<0.01)discard;   /* v2 冰：外緣一層淡霜絨 */
    float spk=smoothstep(0.84,0.88,texture2D(nz,vec2(P*30.,q*4.)).r)*(0.5+0.5*sin(now*0.02+P*90.));vec3 c=mix(vec3(0.55,0.78,1.),vec3(1.),spk);
    if(mode>1.5){gl_FragColor=vec4(0.);}else if(mode<0.5){float k=max(fm*0.45,spk*fm);gl_FragColor=vec4(c*k,k);}else{float k=spk*fm*0.9;gl_FragColor=vec4(vec3(k),k);}}
  else if(elk>2.5){float Pc=P*(v2>0.5?30.:70.),ci=floor(Pc),lx=fract(Pc),hs=fract(sin(ci*12.9898)*43758.5453),hs2=fract(sin(ci*78.233)*12345.678);   /* 冰：細碎不規則霜晶（高低不一、部分留空），清脆不流動 */
    float ht=hs2<(v2>0.5?0.3:0.55)?0.:(v2>0.5?0.35+0.65*hs:0.25+0.75*hs);float sk=v2>0.5?0.15+0.7*hs2:0.35+0.3*hs;float prof=ht*(lx<sk?lx/sk:(1.-lx)/(1.-sk));if(v2>0.5){prof=ht*pow(lx<sk?lx/sk:(1.-lx)/(1.-sk),1.6);float Pc2=P*53.+3.7,c2=floor(Pc2),l2=fract(Pc2),h2=fract(sin(c2*12.9898)*43758.5453),g2=fract(sin(c2*78.233)*12345.678),k2=0.2+0.6*g2,p2=(g2<0.35?0.:0.15+0.45*h2)*pow(l2<k2?l2/k2:(1.-l2)/(1.-k2),1.4);if(p2>prof){prof=p2;lx=l2;sk=k2;}}float fm=smoothstep(q-0.02,q+0.02,prof)*hd;   /* v2 冰：兩層大小冰刺、寬窄斜度與長短隨機，尖端收更細 */if(fm<0.01)discard;
    if(mode>1.5){float k=fm*0.55;gl_FragColor=vec4(ink*k,k);}else if(mode<0.5){vec3 c=mix(vec3(0.62,0.86,1.),vec3(1.),smoothstep(0.,0.8,q));float k=fm*0.95;gl_FragColor=vec4(c*k,k);}else{float k=fm*(lx<sk?0.9:0.3);gl_FragColor=vec4(vec3(k),k);}}
  else if(v2>0.5){float Pw=P+q*0.1-now*0.0016+sin(now*0.008+P*6.)*0.02*q*q*2.;   /* v2 水：浪的密度場（多層雜訊、往外湧、往刀頭流），浪身自然起伏、浪尖碎成白沫與水花 */
    hd=smoothstep(0.,0.04,u)*smoothstep(1.,0.88,u)*kp;   /* 刀尾到刀頭都有浪 */
    float f1=texture2D(nz,vec2(Pw*2.2,q*0.9-now*0.0022)).r,f2=texture2D(nz,vec2(Pw*5.5+f1*0.5,q*2.-now*0.004)).r,f3=texture2D(nz,vec2(Pw*12.+f2*0.3,q*4.2-now*0.007)).r,w0=texture2D(nz,vec2(Pw*0.7+hp*0.3,0.83+now*0.0004)).r;
    float f=f1*0.5+f2*0.32+f3*0.18,dn=f*1.3-q*(2.0-0.85*smoothstep(0.3,0.8,w0))+0.02;   /* 低頻 w0：一段段大浪／小浪隨機交錯 */
    float fm=smoothstep(0.,0.07,dn)*hd,rr=clamp(1.-dn*2.6,0.,1.);float foam=smoothstep(0.45,0.85,rr)*fm*smoothstep(0.15,0.45,f3+0.25);
    float spr=smoothstep(0.6,0.68,texture2D(nz,vec2(Pw*14.,q*2.6-now*0.005)).r)*smoothstep(-0.35,-0.03,dn)*step(dn,0.)*hd;
    float al=max(fm,spr);if(al<0.01)discard;vec3 c=mix(vec3(0.08,0.26,0.58),vec3(0.38,0.77,0.95),rr)*(0.85+0.3*f2);c=mix(c,vec3(0.97,0.99,1.),max(foam,spr));
    if(mode>1.5){float k=fm*(1.-rr)*0.28;gl_FragColor=vec4(ink*k,k);}else if(mode<0.5){float k=max(fm*(0.5+0.25*(1.-rr)),max(foam,spr));gl_FragColor=vec4(c*k,k);}else{float k=max(foam,spr)*0.45;gl_FragColor=vec4(vec3(k),k);}}
  else{float Pw=P+q*0.035;float cr=0.45+0.3*sin(Pw*30.+now*0.007+nn*3.)+0.12*sin(Pw*71.+now*0.012);float fm=smoothstep(q-0.03,q+0.18,cr)*hd*(1.-q*0.6);if(fm<0.01)discard;   /* 水：浪形起伏的外緣＋浪頭白沫 */
    float foam=smoothstep(cr-0.12,cr-0.02,q)*smoothstep(cr+0.06,cr-0.02,q);vec3 c=texture2D(ramp,vec2(0.3+q*0.2,.5)).rgb;
    if(mode>1.5){float k=fm*0.25;gl_FragColor=vec4(ink*k,k);}else if(mode<0.5){float k=fm*0.55;gl_FragColor=vec4(mix(c,vec3(1.),foam*0.6)*k,k);}else{float k=foam*fm*0.8;gl_FragColor=vec4(vec3(k),k);}}
  return;}
float v=(vr-v0)/(1.-v0);if(v2>0.5&&thn>0.5){float jh=texture2D(nz,vec2(u*2.6+fract(floor(now*0.05)*0.37),0.37)).r;v=clamp(v+(jh-0.5)*0.18*smoothstep(0.,0.15,u),0.,1.);}vec2 tc=vec2(u*len,fv>0.5?1.-v:v);
float n=texture2D(nz,vec2(u*1.6-now*0.0012,v*0.9+now*0.0004)).r;
vec2 wob=v2>0.5?vec2((n-0.5)*0.09*u,(n-0.5)*0.13*u):vec2((n-0.5)*0.03*u,(n-0.5)*0.05*u);if(v2>0.5&&((elk>1.5&&elk<2.5)||elk>3.5))wob+=vec2(-dis*(elk>3.5?0.35:0.22)*u*len,(n-0.5)*dis*0.12);vec4 t=texture2D(tex,tc+wob);
float td=clamp(t.a*dot(t.rgb,vec3(.33))*1.4,0.,1.);if(v2>0.5)td*=smoothstep(1.,0.82,tc.x+(n-0.5)*0.1);else if(tc.x>1.)td=0.;td*=smoothstep(0.03,0.28,u);
float n2=texture2D(nz,vec2(u*3.2-now*0.002,v*2.3)).r;
float body=smoothstep(0.,0.03,v)*smoothstep(1.02,0.5+0.45*n2,v+u*0.25);   /* 外緣（刀尖側）銳利、內緣（刀柄側）被火舌吃掉 */
float m=clamp(body*(0.62+0.38*n2)*mix(1.,0.45+0.9*td,0.55)+td*0.25,0.,1.);
float edge=smoothstep(0.,0.09,u+v*0.035-(n-0.5)*0.04)*smoothstep(1.,0.85,u);   /* 刀頭端柔化，不是一刀切齊 */
float th=dis*1.25-0.25;float keep=smoothstep(th,th+0.18,n*0.6+(1.-u)*0.4);float burn=0.;
if(v2>0.5){if(elk>0.5&&elk<1.5&&dis>0.001){float d=(1.-u)+0.16*(n-0.5)-dis*1.2;keep=smoothstep(0.,0.035,d);burn=(1.-smoothstep(0.,0.1,d))*step(0.,d);}
  if(((elk>1.5&&elk<2.5)||elk>3.5)&&dis>0.001){keep=smoothstep(th,th+0.4,n*0.45+(1.-u)*0.55)*(1.-dis*0.35);}
  if(elk>2.5&&elk<3.5&&dis>0.001&&v2>0.5){keep=smoothstep(th,th+0.3,n*0.6+(1.-u)*0.4);}
  else if(elk>2.5&&elk<3.5&&dis>0.001){float cu=u*13.+(n-0.5)*0.9+step(0.5,v)*0.5,cf=fract(cu),hr=fract(sin(floor(cu)*91.7+step(0.5,v)*13.)*437.5);keep=step(dis*1.15,hr)*smoothstep(0.,0.07,cf)*smoothstep(1.,0.93,cf)*smoothstep(0.,0.05,abs(v-0.5+(hr-0.5)*0.2));}   /* v2 冰：先凍住，消散時碎成一塊塊冰片隨機掉落 */
  }
float a=m*edge*keep;if(a<0.003)discard;float hw=1.,gn=1.,fw=0.;if(v2>0.5&&elk>0.5&&elk<2.5){fw=1.;float hol=smoothstep(0.18,0.45,v)*smoothstep(1.02,0.82,v)*0.85,bs=texture2D(nz,vec2(u*0.22+hp*0.5,v*2.4+io)).r,bs2=texture2D(nz,vec2(u*1.1+hp,v*6.)).r;hw=mix(1.,0.45+0.55*smoothstep(0.38,0.6,bs)*(0.7+0.3*bs2),hol);gn=0.8+0.4*texture2D(nz,vec2(u*9.+hp,v*7.)).r;}   /* v2 火/水：刀身中段中空化＋順軌跡乾筆斷層＋水彩顆粒 */
float heat=clamp(0.2+(1.-m)*0.35+u*0.65+dis*0.3+(n-0.5)*0.3,0.,1.);
if(mode>1.5){float k=clamp(m*1.4*wgt.x+burn*0.5,0.,1.)*edge*keep*0.85*(v2>0.5?0.55:1.);k*=hw*(v2>0.5&&thn>0.5?1.6:v2>0.5&&elk>3.5?0.:v2>0.5&&elk>2.5?0.35:1.);gl_FragColor=vec4(ink*(1.-burn*0.5)*k,k);}
else if(mode<0.5){vec3 c=texture2D(ramp,vec2(heat,.5)).rgb;float bc=0.5+io,br=texture2D(nz,vec2(u*0.9-now*0.0002,v*9.)).r,band=smoothstep(iw,iw*0.2,abs(v-bc+(n-0.5)*0.18))*smoothstep(0.04,0.22,u)*smoothstep(0.22,0.55,br);c=mix(c,ink*0.55,band);if(elk>2.5&&elk<3.5){float rim=smoothstep(0.22,0.,v),sk=texture2D(nz,vec2(u*11.+hp*3.,v*5.)).r,cr=texture2D(nz,vec2(u*25.+hp*7.,v*14.)).r;c=mix(c,vec3(0.93,0.98,1.),rim*smoothstep(0.42,0.7,sk)*0.85+smoothstep(0.72,0.8,cr)*0.35*(1.-v));float fz=smoothstep(0.04,0.35,u)*(1.-dis*0.5),fc=texture2D(nz,vec2(u*7.+hp*2.,v*2.6)).r,fl2=smoothstep(0.06,0.,abs(fract(fc*4.)-0.5)-0.44);c=mix(c,mix(vec3(0.78,0.92,1.),vec3(0.97,1.,1.),smoothstep(0.3,0.,v)),fz*0.75);c=mix(c,vec3(0.25,0.45,0.62),fl2*fz*0.6);a=max(a,fz*0.8*edge*keep*smoothstep(0.,0.05,v)*smoothstep(1.,0.85,v));}   /* 冰：刀過之處凍成冰帶（半透明冰藍＋裂紋），停留後碎裂 */   /* 冰：刀鋒外緣結一層霜（斑駁白霜＋細冰紋），不往外長刺 */a=max(a,band*0.95*edge*keep*smoothstep(0.,0.06,v)*smoothstep(1.,0.92,v));   /* 每刀隨機位置的乾筆墨帶 */float sm=smoothstep(0.42,0.95,u+(n-0.5)*0.25);c=mix(c,ink*0.9,max(sm*0.85,wk*smoothstep(0.02,0.35,u+(1.-v)*0.25+(n-0.5)*0.2)));if(v2>0.5){float nb=texture2D(nz,vec2(u*2.4+hp*1.3-now*0.0004,v*3.2)).r,lip=smoothstep(0.62,0.05,v),st2=texture2D(nz,vec2(u*0.8+hp,v*14.)).r;c=mix(mix(ink*0.9,c,0.75),c,lip);a*=mix(1.,smoothstep(0.1+0.5*v,0.22+0.5*v,nb),smoothstep(0.25,0.7,v));a*=mix(1.,smoothstep(0.3,0.48,st2),smoothstep(0.45,0.95,v)*0.6);
    if(elk>1.5&&elk<2.5){float sl=texture2D(nz,vec2(u*0.35+hp+now*0.0014,v*3.2-now*0.0002)).r,fl=smoothstep(0.03,0.008,abs(sl-0.56))*smoothstep(0.08,0.3,u)*(1.-dis);c=mix(c,vec3(0.93,0.98,1.),fl*0.75);a=max(a,fl*0.55*edge*keep);float bl=texture2D(nz,vec2(u*1.3+hp*0.7,v*1.6-now*0.0003)).r;c=mix(c,c*vec3(0.62,0.8,1.05),smoothstep(0.45,0.8,bl)*0.55);}
    if(thn>0.5){float cv=texture2D(nz,vec2(u*2.2+fract(floor(now*0.025)*0.37),v*1.4+hp)).r,vein=smoothstep(0.03,0.006,abs(cv-0.5))*smoothstep(0.04,0.2,u)*(1.-dis);c=mix(c*vec3(0.75,0.6,0.95),vec3(0.97,0.92,1.),vein);a=max(a,vein*0.95*edge*keep);}   /* v2 雷：刀身內閃爍的白紫電紋（每 40ms 換形） */
    if(elk>3.5){float ia=0.,ga=0.;for(int si=0;si<4;si++){float fi=float(si),hs=fract(sin((fi+1.)*17.3+hp)*91.7),cv=0.08+0.27*fi+0.04*sin(u*6.+fi*2.),w=(si==0?0.1:si==2?0.035:0.05+0.04*hs)*(si==1||si==3?1.5:1.),o0=0.04*fi+0.1*hs,o1=0.55+0.4*fract(hs*7.3),seg=smoothstep(o0,o0+0.08,u)*smoothstep(o1,o1-0.2,u),br=smoothstep(0.3,0.5,texture2D(nz,vec2(u*1.3+hp+fi*0.31,fi*0.25+v*0.5)).r),ln=smoothstep(w,w*0.35,abs(v-cv))*seg;if(si==1||si==3)ga=max(ga,ln*0.7);else ia=max(ia,ln*mix(1.,br,0.4));}   /* v2 風：拆成幾道分開的細長墨線（乾筆）＋夾半透明淡綠綢帶 */
      c=mix(vec3(0.5,0.84,0.58),ink*0.8,ia/max(ia+ga,0.001));a=min(1.,max(ia,ga)*1.25)*edge*keep;}
    if(elk>2.5&&elk<3.5){c=mix(vec3(0.62,0.83,1.),vec3(1.),max(lip,0.2));a*=0.85;float be=smoothstep(0.16,0.,v)*0.5+smoothstep(0.8,1.,v);c=mix(c,vec3(0.3,0.58,0.92),be*0.65);a=max(a,be*0.75*edge*keep);   /* 淡藍邊：淺色地面也看得到 */float sp=smoothstep(0.82,0.86,texture2D(nz,vec2(u*20.+hp,v*8.)).r)*(0.5+0.5*sin(now*0.02+u*40.));c=mix(c,vec3(1.),sp);a=max(a,sp*edge*keep);}}   /* v2 冰：半透明淡青白霜帶＋閃光點 */
a=clamp(a*(1.55+sm*0.5)*wgt.y,0.,1.)*hw;c*=gn;if(burn>0.){c=mix(c,vec3(1.,0.5,0.12),burn*0.85);a=max(a,burn*0.9*edge);}gl_FragColor=vec4(c*a,a);}
else{float ln=(thn>0.5&&v2>0.5?smoothstep(0.11,0.,v)*1.7:smoothstep(0.2,0.,v))*pow(max(0.,1.-u*1.25),0.7)*(0.7+0.5*n);float fl=elk<1.5&&elk>0.5?smoothstep(0.09,0.,u)*smoothstep(0.,0.6,v)*1.3:0.;if(fw>0.5||(v2>0.5&&elk>3.5))ln=smoothstep(0.09,0.,v)*1.5*pow(max(0.,1.-u*1.25),0.7)*(0.7+0.5*n);float hl=v2>0.5?smoothstep(0.07,0.,u)*smoothstep(0.3,0.,v)*(1.-dis)*1.8:0.;   /* v2：刀頭亮點 */
float k=hl+(pow(m,2.2)*pow(1.-u,1.5)*(fw>0.5?smoothstep(0.3,0.,v)*0.5:v2>0.5&&elk>3.5?smoothstep(0.25,0.,v)*0.25:1.)+ln*0.9+fl)*(1.-dis)*smoothstep(0.,0.04,u)*keep*wgt.z;vec3 c=mix(texture2D(ramp,vec2(0.12,.5)).rgb,vec3(1.),0.55);if(burn>0.){k+=burn*1.3*edge;c=mix(c,vec3(1.,0.62,0.2),burn);}gl_FragColor=vec4(c*k,k);}}`;   /* 試看頁 v29 刀光著色器：屬性外緣（沿弧錨定）、隨機墨帶、冰帶 */
    let texOK = 0;
    function texInit() { const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(o); return o; };
      P2 = gl.createProgram(); gl.attachShader(P2, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P2, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P2); if (!gl.getProgramParameter(P2, gl.LINK_STATUS)) throw gl.getProgramInfoLog(P2);
      for (const k of ['res', 'm0', 'm1', 'tex', 'ramp', 'nz', 'dis', 'now', 'len', 'mode', 'fv', 'ink', 'wgt', 'wk', 'elk', 'fr', 'hp', 'io', 'iw', 'v2', 'thn', 'tier', 'msk', 'mk', 'mr']) U2[k] = gl.getUniformLocation(P2, k); buf2 = gl.createBuffer();
      const tex = (src, rep) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, rep ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, rep ? gl.REPEAT : gl.CLAMP_TO_EDGE); return t; };
      for (const k in RAMP) { const c = document.createElement('canvas'); c.width = 256; c.height = 1; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 256, 0); RAMP[k].forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, 256, 1); tRamp[k] = tex(c, false); }
      tNz = tex(noiseCanvas(), true); tSl.fx_light = tex(IM.fx_light, false); tSl.fx_heavy = tex(IM.fx_heavy, false); for (const n of KTM) if (IM[n]) tSl[n] = tex(IM[n], false); texOK = 1; }
    function noiseCanvas() { const w = 256, h = 64, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), d = g.createImageData(w, h);
      const L = (gw, gh) => { const v = []; for (let i = 0; i < gw * gh; i++) v.push(Math.random()); return (x, y) => { const fx = x * gw, fy = y * gh, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0, s = t => t * t * (3 - 2 * t);
        const at = (i, j) => v[((j % gh + gh) % gh) * gw + ((i % gw + gw) % gw)]; const a = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * s(tx), b = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * s(tx); return a + (b - a) * s(ty); }; };
      const o = [L(4, 8), L(8, 16), L(16, 32)];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = x / w, v = y / h; let n = o[0](u, v) * 0.55 + o[1](u, v) * 0.3 + o[2](u, v) * 0.15; n = Math.min(1, Math.max(0, (n - 0.25) * 1.8)); const i = (y * w + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = n * 255; d.data[i + 3] = 255; }
      g.putImageData(d, 0, 0); return c; }
    const ready = () => !dead && texOK && nOK === IMN.length;
    /* 一道刀光：網格（外緣＝刀尖軌跡、內緣往弧心推 bw）→ WebGL 墨框／色帶／白芯三次 → 只貼回有畫到的範圍 */
    function slMesh(o, t, sc, bk) { const d = o.d, S = o.S, { q, h, x } = slHead(o, t); if (d.wp.ease === 'heavy' || d.ez === 'heavy') sc *= 0.55 + 0.45 * Math.min(1, x / 0.55); const sg = Math.sign(d.a1 - d.a0), L = d.tl * Math.min(1, q * 1.3 + 0.05), N = 64, V = [], sag = V2() && o.el === 'water' && !d.free ? Math.pow(Math.max(0, (t - d.D - d.hold) / (d.life - d.D - d.hold)), 1.6) * TU().sag * S.u : 0; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (let j = 0; j < N; j++) { const u0 = j / N, u1 = (j + 1) / N, A = h - sg * L * u0, B = h - sg * L * u1, o0 = edgeP(S, d, A, sc, u0, FRGo(o) * wvK(o, A)), o1 = edgeP(S, d, B, sc, u1, FRGo(o) * wvK(o, B)); if (sag) { const s0 = sag * (0.35 + u0), s1 = sag * (0.35 + u1); o0[1] += s0; o0[3] += s0 * 0.8; o1[1] += s1; o1[3] += s1 * 0.8; }   /* v2 水：消散時整條浪受重力往下垮 */
        if (d.mai && (Math.sin((A + B) / 2) < 0) !== !!bk) continue;   /* 圓舞：上半圈＝身後（淡）、下半圈＝身前 */
        for (let k = 0; k < 4; k++) { const v0 = k / 4, v1 = (k + 1) / 4, P = (o, t) => [o[0] + (o[2] - o[0]) * t, o[1] + (o[3] - o[1]) * t], a0 = P(o0, v0), b0 = P(o0, v1), a1 = P(o1, v0), b1 = P(o1, v1);   /* 橫向切 4 條，避免梯形格子貼圖扭成放射條紋 */
          V.push(a0[0], a0[1], u0, v0, b0[0], b0[1], u0, v1, a1[0], a1[1], u1, v0, a1[0], a1[1], u1, v0, b0[0], b0[1], u0, v1, b1[0], b1[1], u1, v1); }
        for (const p of [o0, o1]) { x0 = Math.min(x0, p[0], p[2]); x1 = Math.max(x1, p[0], p[2]); y0 = Math.min(y0, p[1], p[3]); y1 = Math.max(y1, p[1], p[3]); } }
      if (!V.length) x0 = y0 = x1 = y1 = 0; return { V, hp: (h - d.a0) * sg / d.tl, len: L / d.tl, dis: Math.max(0, (t - d.D - d.hold) / (d.life - d.D - d.hold)), bb: [x0, y0, x1, y1] }; }
    function drawSlash(ctx, o, t) { if (o.d.mai) drawSl(ctx, o, t, 0); else drawSl(ctx, o, t); }
    function drawBack(ctx) { for (const o of SL) if (o.d.mai && o.t >= 0 && o.t < o.d.life) { try { drawSl(ctx, o, o.t, 1); } catch (e) { bad(o, e, 'slashfx back'); } } try { ksDraw(ctx, 1); } catch (e) { } }   /* 圓舞身後半圈、分層元件後片：由 03 在主角前一層呼叫（深度排序），被人物擋住 */
    function drawSl(ctx, o, t, bk) { const cv = ctx.canvas, M = ctx.getTransform(); if (glc.width !== cv.width || glc.height !== cv.height) { glc.width = cv.width; glc.height = cv.height; }
      const m = slMesh(o, t, 1, bk), mi = slMesh(o, t, o.d.wp.inkS, bk); if (!m.V.length || !mi.V.length) return; const bb = mi.bb, P = (x, y) => [M.a * x + M.c * y + M.e, M.b * x + M.d * y + M.f];
      const cs = [P(bb[0], bb[1]), P(bb[2], bb[1]), P(bb[0], bb[3]), P(bb[2], bb[3])], sx = Math.max(0, Math.floor(Math.min(...cs.map(p => p[0])) - 4)), sy = Math.max(0, Math.floor(Math.min(...cs.map(p => p[1])) - 4)),
        ex = Math.min(cv.width, Math.ceil(Math.max(...cs.map(p => p[0])) + 4)), ey = Math.min(cv.height, Math.ceil(Math.max(...cs.map(p => p[1])) + 4)), sw = ex - sx, shh = ey - sy; if (sw <= 0 || shh <= 0) return;
      gl.useProgram(P2); gl.viewport(0, 0, glc.width, glc.height); gl.enable(gl.BLEND); gl.enable(gl.SCISSOR_TEST); gl.scissor(sx, glc.height - ey, sw, shh);
      gl.uniform2f(U2.res, glc.width, glc.height); gl.uniform3f(U2.m0, M.a, M.c, M.e); gl.uniform3f(U2.m1, M.b, M.d, M.f); gl.uniform1f(U2.now, t);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tRamp[V2() && tRamp[o.el + '_v2'] ? o.el + '_v2' : o.el]); gl.uniform1i(U2.ramp, 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tNz); gl.uniform1i(U2.nz, 2);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tSl[o.d.tex]); gl.uniform1i(U2.tex, 0); gl.uniform1f(U2.fv, o.d.fv);
      const io = o.d.inkOnly, ik = io ? [0.07, 0.06, 0.05] : hex3(EL[o.el].ink).map(v => v * 0.9); gl.uniform3f(U2.ink, ik[0], ik[1], ik[2]);   /* d.inkOnly：純墨筆跡（不上屬性色、不畫外緣） */ const wg = o.d.wp.wgt, bf = bk ? 0.5 : 1, fk = o.el === 'thunder' ? (Math.random() < 0.3 ? 0.4 : 1.15) : 1; const tk = V2() && !o.d.free ? [0.72, 0.88, 1, 1.12][o.tier || 0] : 1; gl.uniform3f(U2.wgt, wg[0] * (V2() && WSZ[o.wid] && WSZ[o.wid].ink || 1), wg[1] * bf * fk * tk, wg[2] * bf * fk * tk);   /* v2：連段漸進（第 1 刀淡、收尾全開） */ if (io) gl.uniform3f(U2.wgt, 1.5, 0, 0); gl.uniform1f(U2.wk, o.d.wp.wk);   /* 雷：刀光本體高頻明滅 */
      gl.uniform1f(U2.elk, io ? 0 : ELKN(o.el)); gl.uniform1f(U2.fr, FRGo(o)); gl.uniform1f(U2.hp, m.hp || 0); gl.uniform1f(U2.io, o.d.io || 0); gl.uniform1f(U2.iw, o.d.iw || 0.15); gl.uniform1f(U2.v2, V2() && !io ? 1 : 0); gl.uniform1f(U2.thn, o.el === 'thunder' && !o.d.nothn && !io ? 1 : 0); gl.uniform1f(U2.tier, o.tier || 0); const mt = o.d.msk && tx3(o.d.msk); gl.uniform1f(U2.mk, mt ? 1 : 0); if (mt) { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, mt); gl.uniform1i(U2.msk, 3); gl.uniform2f(U2.mr, o.d.tl / Math.max(0.01, Math.abs(o.d.a1 - o.d.a0)), 0); } else { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, tNz); gl.uniform1i(U2.msk, 3); }
      gl.bindBuffer(gl.ARRAY_BUFFER, buf2); const lp = gl.getAttribLocation(P2, 'p'), lu = gl.getAttribLocation(P2, 'uv');
      for (const [md, cm, mm] of io ? [[2, 'source-over', mi]] : [[2, 'source-over', mi], [0, 'source-over', m], [1, 'lighter', m]]) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform1f(U2.mode, md); md === 1 ? gl.blendFunc(gl.ONE, gl.ONE) : gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.uniform1f(U2.dis, mm.dis); gl.uniform1f(U2.len, mm.len); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mm.V), gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 16, 0); gl.enableVertexAttribArray(lu); gl.vertexAttribPointer(lu, 2, gl.FLOAT, false, 16, 8); gl.drawArrays(gl.TRIANGLES, 0, mm.V.length / 4);
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.beginPath(); ctx.rect(sx, sy, sw, shh); ctx.clip(); ctx.globalCompositeOperation = cm; ctx.drawImage(glc, sx, sy, sw, shh, sx, sy, sw, shh); ctx.restore(); }   /* 裁切讓 219 走 2D 直接畫（WebGL 畫布不會更新版本號，走批次會貼到舊內容） */
      gl.disable(gl.SCISSOR_TEST); }
    /* ---------- 粒子（圖集）＋命中模組，一個驅動統一更新／繪製 ---------- */
    const ATL_R = {"water_splash":[[0,0,173,195],[602,0,228,180]],"wind_swirl":[[175,0,220,193],[397,0,203,192]],"fire_smoke":[[832,0,140,166],[0,197,220,177],[562,374,184,214]],"wind_gust":[[222,197,220,153],[444,197,140,153]],"fire_flame":[[586,197,82,153],[670,197,85,153],[757,197,113,153]],"fire_ember":[[872,197,149,153],[0,376,59,151],[61,376,62,151],[125,376,128,150]],"water_drop":[[0,529,93,148],[95,529,94,148]],"ice_shard":[[255,376,140,152],[397,376,153,147],[749,376,132,140],[883,376,140,140],[191,529,140,137],[333,529,140,137],[475,529,140,137]],"wind_leaf":[[617,590,140,135],[759,590,140,135],[0,679,140,135],[142,679,140,135]],"thunder_bolt":[[284,679,138,140],[424,679,140,140],[566,727,140,140],[708,727,140,140]],"thunder_spark":[[850,727,140,140]],"thunder_burst":[[0,816,140,69]],"wind_dust":[[142,821,140,64]],"ice_snow":[[284,821,140,64],[426,869,140,16]],"water_swirl":[[850,869,140,16]]};
    const EFX = { none: { spray: [], hit: [] }, fire: { spray: ['fire_ember', 'fire_ember', 'fire_flame'], hit: ['fire_flame', 'fire_ember', 'fire_ember'], big: 'fire_flame', patch: '#2a120a', mist: 'fire_smoke' },
      water: { spray: ['water_drop', 'water_drop', 'water_splash'], hit: ['water_drop', 'water_splash', 'water_drop'], big: 'water_splash', ring: 'water_swirl', patch: '#4aa3e6' },
      ice: { spray: ['ice_shard', 'ice_shard', 'ice_snow'], hit: ['ice_shard', 'ice_shard', 'ice_shard', 'ice_snow'], crys: 1, patch: '#e8f7ff', mist: 'fire_smoke' },
      wind: { carry: 1, spray: ['wind_dust'], hit: ['wind_dust', 'wind_dust'], big: 'wind_swirl', gust: 'wind_gust', patch: '#a08c68' },
      thunder: { spray: ['thunder_spark'], hit: ['thunder_bolt', 'thunder_spark', 'thunder_bolt'], big: 'thunder_burst', patch: '#1e1035' } };
    const SPK = {
      fire_ember: { col: 'ramp', mode: 'lighter', s: [0.18, 0.32], life: [260, 420], g: -0.05, vr: 0.04 }, fire_flame: { col: 'ramp', mode: 'lighter', s: [0.22, 0.4], life: [220, 360], g: -0.09, vr: 0.01, up: 1 },
      fire_smoke: { col: 'INK', mode: 'source-over', s: [0.22, 0.36], life: [600, 900], g: -0.02, a: 0.3, grow: 0.8, vr: 0.004 },
      water_drop: { col: '#3f9be0', mode: 'source-over', s: [0.18, 0.3], life: [300, 480], g: 0.3, vr: 0.02, hi: 1, edge: 1 }, water_splash: { col: '#3f9be0', mode: 'source-over', s: [0.35, 0.5], life: [260, 380], g: 0.05, vr: 0, grow: 0.4, hi: 1, still: 1 },
      water_swirl: { col: '#7fd0ff', mode: 'lighter', s: [0.4, 0.5], life: [380, 500], g: 0, vr: 0.05, grow: 0.5, a: 0.7, still: 1 },
      ice_shard: { col: '#bfe9ff', mode: 'source-over', s: [0.2, 0.36], life: [600, 950], g: 0.36, vr: 0.08, hi: 1, edge: 1 }, ice_snow: { col: '#eaf8ff', mode: 'lighter', s: [0.25, 0.4], life: [400, 650], g: 0.02, vr: 0.02 },
      wind_leaf: { col: '#4f9a4a', mode: 'source-over', s: [0.14, 0.24], life: [600, 900], g: -0.01, vr: 0.1, edge: 1 }, wind_dust: { col: '#a08c68', mode: 'source-over', s: [0.25, 0.4], life: [400, 600], g: 0.02, vr: 0.02, a: 0.6 },
      wind_swirl: { col: '#c4f5b8', mode: 'lighter', s: [0.35, 0.5], life: [380, 520], g: 0, vr: 0.12, grow: 0.5, a: 0.75, still: 1 }, wind_gust: { col: '#c4f5b8', mode: 'lighter', s: [0.35, 0.5], life: [300, 420], g: 0, vr: 0, a: 0.7, gust: 1 },
      thunder_bolt: { col: '#efe4ff', mode: 'lighter', s: [0.25, 0.42], life: [90, 160], g: 0, vr: 0, flick: 1, still: 1, glow: '#9d4edd' }, thunder_spark: { col: '#e4d4ff', mode: 'lighter', s: [0.3, 0.45], life: [160, 260], g: 0, vr: 0.02, flick: 1 },
      thunder_burst: { col: '#d8c2ff', mode: 'lighter', s: [0.35, 0.5], life: [160, 240], g: 0, vr: 0, grow: 0.5, still: 1 } };
    const TC = new Map(); function tint(img, key, col, r) { const k = key + (r ? r.join() : '') + col; let c = TC.get(k); if (c) return c; const w = r ? r[2] : img.width, h = r ? r[3] : img.height; c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d'); r ? g.drawImage(img, r[0], r[1], w, h, 0, 0, w, h) : g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, w, h); if (TC.size > 400) TC.clear(); TC.set(k, c); return c; }
    let PT = [], IMP = [], SL = [], drvEnd = -1, lastU = null;
    const clk = () => G.KF.now ? G.KF.now() : (G.t || 0);
    /* r3.653.0：驅動層（推進＋畫刀光）原本只看 drvEnd；特效同時超過 360 個時，76 會從最舊的開始丟——最舊的常常就是這一層，
     *  丟掉後最多 0.6 秒刀光整個不畫（野太刀火焰層最多，最容易遇到）。改成：驅動層標記不可丟，並確認它還在清單裡 */
    let drvO = null, drvB = null;
    function ensureDrv() { const nw = clk(), L = G.VX && G.VX.L; if (drvEnd > nw + 5 && drvO && L && L.includes(drvO)) return; drvEnd = nw + 600; lastU = null;
      drvO = add(600, 'o', (ctx, u) => { const dt = lastU === null ? 0 : Math.max(0, u - lastU); lastU = u; step(dt * MS); draw(ctx); }); drvB = 1; if (drvO) drvO.keep = 1; }   /* r3.738.0：身後層改由 03 深度排序呼叫 G.SLASHFX.back（地面層在部分地圖被蓋住） */
    function leafOrb(o, aa, rad, U) { const d = o.d, sg = Math.sign(d.a1 - d.a0), p = slP(o.S, d.c, aa, rad); leaf(p[0], p[1], 0, 0, U, 1); const L = IMP[IMP.length - 1]; Object.assign(L, { orb: 1, S: o.S, c: d.c, ang: aa, rad, om: sg * rnd(0.0035, 0.007), rel: rnd(220, 480) }); }   /* 落葉沿斬擊弧線被風帶著繞一段再甩出 */
    function leaf(x, y, vx, vy, U, n) { for (let i = 0; i < (n || 1); i++) IMP.push({ k: 'leaf', lf: 1, x: x + rnd(-6, 6) * U, y: y + rnd(-6, 6) * U, vx: vx + rnd(-1, 1) * U, vy: vy + rnd(-1.2, 0.4) * U, t: 0, life: rnd(750, 1200), U, s: rnd(0.75, 1.25), rot: rnd(0, TAU), vr: rnd(-0.09, 0.09), ph: rnd(0, TAU), col: ['#c9a24a', '#8aa23c', '#b0662c', '#d8b860'][Math.floor(Math.random() * 4)] }); }   /* v2 風：落葉（翻轉＋左右飄＋緩落） */
    function flake(x, y, vx, vy, U, n, big) { for (let i = 0; i < (n || 1); i++) IMP.push({ k: 'snow', sn: 1, x, y, vx: vx + rnd(-0.6, 0.6) * U, vy: vy + rnd(-0.6, 0.3) * U, t: 0, life: rnd(700, 1150), U, r: (big || Math.random() < 0.25 ? rnd(13, 19) : rnd(6, 10)), rot: rnd(0, TAU), vr: rnd(-0.03, 0.03), ph: rnd(0, TAU) }); }   /* v2 冰：六角雪結晶（主枝＋分叉、旋轉閃爍、緩緩飄落） */
    function sprP(el, key, x, y, vx, vy, U, o) { if (key === 'ice_shard' && V2()) { if (Math.random() < 0.6) flake(x, y, vx * 0.5, vy * 0.5, U, 1); return; } if ((key === 'wind_swirl' || key === 'wind_gust') && V2()) { if (key === 'wind_gust') { if (Math.random() < 0.5) leaf(x, y, vx, vy, U, 1); return; } leaf(x, y, vx, vy - 1.5 * U, U, 4); return; } const K = SPK[key], L = ATL_R[key]; if (!K || !L) return; const r = L[Math.floor(Math.random() * L.length)];
      if (V2()) { if (key === 'fire_smoke' && !(o && o.fz)) { if (Math.random() < 0.4) return; o = Object.assign({ life: rnd(360, 540), a: 0.18 }, o || {}); }   /* v2：黑煙少一點、短一點、淡一點 */
        if (PT.length >= (FRN - BRF < 12 ? 200 : 100)) { let i = PT.findIndex(p => p.key === 'fire_smoke' || p.key === 'wind_dust' || p.key === 'ice_snow'); if (i < 0) i = 0; PT.splice(i, 1); } }   /* v2：屬性粒子全場上限 100，先淘汰煙塵類 */
      PT.push(Object.assign({ spr: r, key, x, y, vx: K.still ? 0 : vx, vy: K.still ? 0 : vy - (K.up ? rnd(0.5, 1.2) * U : 0), g: K.g, t: 0, life: rnd(K.life[0], K.life[1]), s: rnd(K.s[0], K.s[1]), U, rot: K.gust ? Math.atan2(vy, vx) : rnd(0, TAU), vr: rnd(-1, 1) * K.vr, el, q0: rnd(0, 0.2) }, o || {})); }
    function step(dms) { const k = dms / MS; if (k <= 0) return; FRN++; ksStep(dms);
      for (const o of SL) { if (o.bite > 0) { const b = Math.min(o.bite, dms); o.bite -= b; o.t += b * 0.35 + (dms - b); } else o.t += dms; if (o.mx) o.S.x = o.x0 + o.mx * eo3(Math.min(1, o.t / o.mxT)); }
      for (const o of SL) slashEmit(o);
      SL = SL.filter(o => o.t < o.d.life);
      for (const o of TH) { o.t += dms; yStep(o); } TH = TH.filter(o => o.t < o.m.life);
      if (V2() && wid() === 'katana' && G.ZONES) for (const z of G.ZONES) if (z.k === 'rain' && Math.random() < 0.8) { const el = curEl(), U = uAt(z.y), k = KY(z.y), px = z.x + rnd(-1, 1) * (z.r || k * 3) * 0.8, py = z.y + rnd(-0.3, 0.3) * k - rnd(1.5, 3) * k;   /* v2：打刀櫻花雨（奧義 Lv5）加該屬性的落下粒子 */
        if (el === 'fire') sprP('fire', 'fire_ember', px, py, rnd(-0.5, 0.5) * U, rnd(2, 4) * U, U, { big: rnd(0.3, 0.5), g: 0.1, life: rnd(500, 800) }); else if (el === 'water') sprP('water', 'water_drop', px, py, 0, rnd(3, 5) * U, U, { big: rnd(0.5, 0.9), g: 0.3, gy: z.y + rnd(-0.3, 0.3) * k }); else if (el === 'thunder') { if (Math.random() < 0.15) IMP.push({ k: 'zap', x: 0, y: 0, a: [px, py], b: [px + rnd(-20, 20) * U, z.y], t: 0, life: 120, U, el }); } else if (el === 'ice') flake(px, py, rnd(-0.3, 0.3) * U, rnd(1, 2) * U, U, 1); else if (el === 'wind') leaf(px, py, rnd(-1, 1) * U, rnd(1, 2) * U, U, 1); }
      fmStep(); for (const o of EMT) { o.t += dms; emStep(o, dms); } EMT = EMT.filter(o => o.t < o.life); if (EMT.length || YV.length || FM.length) ensureDrv();   /* 長時間發射器（龍捲、劍陣等）期間維持繪製迴圈 */
      for (const o of YV) { o.t += dms; if (o.t >= 0) yV2(o, yTip(o, o.t), o.U); } YV = YV.filter(o => o.t < o.m.life);   /* v2 長槍秘傳：槍線／槍氣上的屬性效果 */
      for (const p of PT) { if (p.fol) { p.fol.t += dms; const pos = folPos(p.fol); if (pos) { p.t += dms; p.vx = (pos[0] - p.x) / k; p.vy = (pos[1] - p.y) / k; p.x = pos[0]; p.y = pos[1]; p.rot += 0.15 * k * p.fol.sp; continue; } p.fol = null; p.vx *= 0.6; p.vy *= 0.6; p.g = 0.04; }
        p.t += dms; const E = EL[p.el] || {}; if (E.swirl && !p.inkD) { const c = Math.cos(E.swirl * k), s = Math.sin(E.swirl * k), vx = p.vx; p.vx = vx * c - p.vy * s; p.vy = vx * s + p.vy * c; }
        if (E.zap && !p.inkD && Math.random() < 0.3) { p.x += rnd(-6, 6) * p.U; p.y += rnd(-6, 6) * p.U; }
        p.x += p.vx * k; p.y += p.vy * k; p.vy += p.g * p.U * k; p.vx *= Math.pow(E.swirl && !p.inkD ? 0.985 : 0.95, k); p.rot += p.vr * k; if (E.bounce && p.gy !== undefined && p.y > p.gy && p.vy > 0) { p.y = p.gy; p.vy *= -0.35; p.vx *= 0.6; } }
      { const VP = G.VX && G.VX.P; if (VP) for (const p of VP) if (p.sxr && !p.dead && Math.random() < 0.6) rTrail(p); }
      if (V2() && isRng() && ready()) { const VP = G.VX && G.VX.P; if (VP) for (const p of VP) { if (p.sxr || !p.hits) continue; const n = p.hits.length; if (n > (p._v2h || 0)) { for (let i = p._v2h || 0; i < n; i++) { const e = p.hits[i], U = uAt(e.y); v2Burst(curEl(), p.x, e.y - 40 * U, U, Math.sign(p.vx) || 1, p.k === 'bigarrow' || p.big ? 1.4 : 1); } p._v2h = n; } } }   /* v2 弓／鐵炮技能、奧義、秘傳的投射物命中也炸屬性效果 */
      for (const T of TMR) T.t -= dms; for (const T of TMR.filter(T => T.t <= 0)) T.fn(); TMR = TMR.filter(T => T.t > 0); if (PSTOP) { G.hitstop = Math.max(G.hitstop || 0, PSTOP); PSTOP = 0; }
      inkStep(dms); for (const o of SL) if (o.kbH && !o.kbH.done) { const e = o.kbH.e; if (e && e.kb && Math.abs(e.kb) > Math.abs(o.kbH.kb)) o.kbH.kb = e.kb; if (e) e.kb = 0; }   /* 薙刀收尾：擊退壓到第二刀才放 */
      PT = PT.filter(p => p.t < p.life); for (const o of IMP) { o.t += dms; if (o.sn) { const k = dms / 16.7; o.vx *= Math.pow(0.95, k); o.vy = o.vy * Math.pow(0.95, k) + 0.018 * k * o.U; o.x += (o.vx + Math.sin(o.t * 0.005 + o.ph) * 0.35 * o.U) * k; o.y += o.vy * k; o.rot += o.vr * k; } if (o.orb && o.t < o.rel) { const k = Math.max(0.01, dms / 16.7); o.ang += o.om * dms; o.rad += (rnd(-0.3, 0.6)) * o.U * k; const p = slP(o.S, o.c, o.ang, o.rad); o.vx = (p[0] - o.x) / k; o.vy = (p[1] - o.y) / k; o.x = p[0]; o.y = p[1]; o.rot += o.vr * k * 2; } else if (o.lf) { const k = dms / 16.7; o.vx *= Math.pow(0.965, k); o.vy = o.vy * Math.pow(0.965, k) + 0.055 * k * o.U; o.x += (o.vx + Math.sin(o.t * 0.007 + o.ph) * 0.9 * o.U) * k; o.y += o.vy * k; o.rot += o.vr * k; } if (o.at) { const q = o.at(); if (q) { o.x = q[0]; o.y = q[1]; } else if (o.t < o.life - 80) o.t = o.life - 80; }   /* r3.618.0：跟隨對象消失＝快速淡出 */ } IMP = IMP.filter(o => o.t < o.life); if (V2()) { let n = 0; for (const o of IMP) if (o.lf || o.sn || o.k === 'zap') n++; if (n > 80) { let cut = n - 80; IMP = IMP.filter(o => !(cut > 0 && (o.lf || o.sn || o.k === 'zap') && cut--)); } } }   /* v2：落葉／雪花／電弧合計上限 80，超過先移除最舊 */   /* r3.609.0：o.at 跟隨（白丸結界跟著主角） */
    /* 刀光沿途：刀勢甩飛＋刀光帶內碎屑＋刀尖掃地噴濺＋冰寒霧／火黑煙 */
    /* ---------- v2：接地互動、雷的截間電弧、火的燃燒線餘燼 ---------- */
    function v2Emit(o, q, h, sg, U) { const d = o.d, S = o.S, el = o.el, L = d.tl * Math.min(1, q * 1.3 + 0.05);
      if (!o.gnd && o.t <= d.D) { const hp = slP(S, d.c, h, Rof(d, h)); if (hp[1] > S.y - 16 * U) { o.gnd = 1; v2Ground(o, hp[0], S.y, U); } }
      if (el === 'thunder' && o.t < d.D + d.hold) { for (let k = 0; k < 4; k++) { const uc = (k - (o.d.io || 0) * 1.7 - 0.5) / 3; if (uc < 0.04 || uc > 0.96 || Math.random() > 0.75) continue;
          const pa = slP(S, d.c, h - sg * L * Math.max(0, uc - 0.05), Rof(d, h) - d.bw * rnd(0.05, 0.3) * S.u), pb = slP(S, d.c, h - sg * L * Math.min(1, uc + 0.05), Rof(d, h) - d.bw * rnd(0.05, 0.3) * S.u);
          IMP.push({ k: 'zap', x: 0, y: 0, a: pa, b: pb, t: 0, life: 140, U, el }); }
        if (Math.random() < 0.55) { const aa = h - sg * L * rnd(0.03, 0.7), r0 = Rof(d, aa), pa = slP(S, d.c, aa, r0), pb = slP(S, d.c, aa - sg * rnd(0, 0.12), r0 + rnd(18, 48) * U); IMP.push({ k: 'zap', x: 0, y: 0, a: pa, b: pb, t: 0, life: rnd(90, 160), U, el }); }   /* v2 雷：刀鋒外緣往外竄出分岔電弧 */
        if (Math.random() < 0.4) { const aa = h - sg * L * rnd(0, 0.5), p0 = slP(S, d.c, aa, Rof(d, aa)); sprP('thunder', 'thunder_spark', p0[0], p0[1], rnd(-1, 1) * U, rnd(-1, 1) * U, U, { big: rnd(0.4, 0.7), life: rnd(70, 240) }); } }
      if (el === 'ice' && o.t < d.D + d.hold && Math.random() < 0.75) { const aa = h - sg * L * rnd(0.02, 0.6), p0 = slP(S, d.c, aa, Rof(d, aa) + d.bw * S.u * rnd(-0.6, 0.4)); flake(p0[0], p0[1], rnd(-0.5, 0.5) * U, -rnd(0.2, 0.8) * U, U, 1); }   /* v2 冰：揮刀時沿刀光冒出雪結晶 */
      if (el === 'ice' && !o.shat && o.t >= d.D + d.hold) { o.shat = 1; for (let k = 0; k < 10; k++) { const aa = h - sg * d.tl * rnd(0.05, 0.95), p0 = slP(S, d.c, aa, Rof(d, aa) - d.bw * S.u * rnd(0, 0.8)); flake(p0[0], p0[1], rnd(-0.8, 0.8) * U, rnd(-0.6, 0.4) * U, U, 1); } }   /* v2 冰：凍結停留後一口氣碎裂，冰片往外迸、落地 */
      if (el === 'wind' && o.t > d.D + d.hold && o.t < d.life - 60 && Math.random() < 0.35) { const aa = h - sg * d.tl * rnd(0.3, 1), p0 = slP(S, d.c, aa, Rof(d, aa) - d.bw * S.u * rnd(0, 0.6)), p1 = slP(S, d.c, aa - sg * 0.06, Rof(d, aa)), tx = p1[0] - p0[0], ty = p1[1] - p0[1], tl = Math.hypot(tx, ty) || 1; if (Math.random() < 0.45) leaf(p0[0], p0[1], tx / tl * rnd(3, 6) * U, ty / tl * rnd(3, 6) * U - 0.5 * U, U, 1); else sprP('wind', 'wind_dust', p0[0], p0[1], tx / tl * rnd(3, 6) * U, ty / tl * rnd(3, 6) * U - 0.5 * U, U, { big: rnd(0.4, 0.7) }); }   /* v2 風：消散時沿切線被吹走（落葉＋塵） */
      if (el === 'wind' && o.t < d.D + d.hold + 120) for (let k = 0; k < 3; k++) { if (Math.random() > 0.75) continue; const aa = h - sg * L * rnd(0.02, 1), r0 = Rof(d, aa) - d.bw * S.u * rnd(-0.4, 1); leafOrb(o, aa, r0, U); }   /* v2 風：落葉沿整條刀光被風帶著跑 */
      if (el === 'water') { const dis = Math.max(0, (o.t - d.D - d.hold) / (d.life - d.D - d.hold));   /* v2 水：浪頭沿切線甩水珠；消散時往下滴 */
        if (o.t < d.D + d.hold + 60) { if (Math.random() < 0.3) { const aa = h - sg * L * rnd(0.02, 1), ps = slP(S, d.c, aa, Rof(d, aa) + d.bw * S.u * 0.8); sprP('water', 'water_splash', ps[0], ps[1], 0, -0.4 * U, U, { big: rnd(0.45, 0.75), col: '#d8f0ff' }); }   /* 刀頭附近浪花炸開 */
          for (let k = 0; k < 5; k++) { if (Math.random() > 0.75) continue; const uf = rnd(0.02, 1), aa = h - sg * L * uf, p0 = slP(S, d.c, aa, Rof(d, aa) + d.bw * S.u * rnd(0.4, 1.2)), p1 = slP(S, d.c, aa + sg * 0.05, Rof(d, aa) + d.bw * S.u * 0.6), tx = p1[0] - p0[0], ty = p1[1] - p0[1], tl = Math.hypot(tx, ty) || 1, sp = rnd(2.5, 6) * U;
          sprP('water', 'water_drop', p0[0], p0[1], tx / tl * sp, ty / tl * sp - rnd(1, 3) * U, U, { big: rnd(0.5, 1), g: 0.3, gy: S.y, col: Math.random() < 0.55 ? '#e4f5ff' : undefined }); } }
        else if (dis > 0 && dis < 0.8 && Math.random() < 0.35) { const aa = h - sg * d.tl * rnd(0.1, 0.9), p0 = slP(S, d.c, aa, Rof(d, aa) - d.bw * S.u * rnd(0, 0.8)); sprP('water', 'water_drop', p0[0], p0[1], rnd(-0.3, 0.3) * U, rnd(0.5, 1.5) * U, U, { big: rnd(0.3, 0.5), g: 0.3, gy: S.y }); } }
      if (el === 'fire' && o.t < d.D + d.hold + 60) { for (let k = 0; k < 2; k++) { if (Math.random() > 0.6) continue; const uf = rnd(0.05, 0.7), aa = h - sg * L * uf, p0 = slP(S, d.c, aa, Rof(d, aa) + d.bw * rnd(0, 0.35) * S.u), p1 = slP(S, d.c, aa + sg * 0.05, Rof(d, aa) + d.bw * rnd(0, 0.35) * S.u), tx = p1[0] - p0[0], ty = p1[1] - p0[1], tl = Math.hypot(tx, ty) || 1;   /* v2 殘焰：沿外緣冒小火舌，往刀頭方向竄＋上竄 */
          sprP('fire', 'fire_flame', p0[0], p0[1], tx / tl * rnd(1, 2.5) * U, ty / tl * rnd(1, 2.5) * U - rnd(0.6, 1.4) * U, U, { big: rnd(0.35, 0.6) }); } }
      if (el === 'fire' && o.t > d.D * 0.6 && Math.random() < 0.5) { const uf = rnd(0.35, 0.95), aa = h - sg * L * uf, p0 = slP(S, d.c, aa, Rof(d, aa) + d.bw * S.u * FRGo(o) * rnd(0.4, 1)); sprP('fire', 'fire_smoke', p0[0], p0[1], rnd(-0.3, 0.3) * U, -rnd(0.5, 1.1) * U, U, { big: rnd(0.45, 0.8), col: '#2b2420', a: 0.32 }); }   /* v2 火：刀尾外側淡墨煙往上飄 */
      if (el === 'fire') { const dis = Math.max(0, (o.t - d.D - d.hold) / (d.life - d.D - d.hold)); if (dis > 0 && dis < 0.85 && Math.random() < 0.85) { const uf = Math.max(0, 1 - dis * 1.2), aa = h - sg * d.tl * uf, p0 = slP(S, d.c, aa, Rof(d, aa) - d.bw * rnd(0, 0.8) * S.u);
          sprP('fire', 'fire_ember', p0[0], p0[1], rnd(-0.6, 0.6) * U, -rnd(0.4, 1.4) * U, U, { big: 0.6 }); } } }
    function v2Ground(o, x, y, U) { const el = o.el, big = o.d.heavy; if (G.SC) G.SC.shake = Math.max(G.SC.shake || 0, big ? 5 : 2);
      if (el === 'fire') { for (let j = 0; j < (big ? 22 : 12); j++) { const a = -PI / 2 + rnd(-1.2, 1.2), sp = rnd(2, 6) * U; sprP('fire', 'fire_ember', x + rnd(-24, 24) * U, y - 4 * U, Math.cos(a) * sp, Math.sin(a) * sp, U, { big: rnd(0.6, 1) }); } groundPatch('fire', x, y, U, big ? 3 : 2, big); }
      else if (el === 'thunder') { for (let j = 0; j < 5; j++) { const a = rnd(-0.4, 0.4) + (j % 2 ? 0 : PI), L2 = rnd(40, 90) * U; IMP.push({ k: 'zap', x: 0, y: 0, a: [x, y], b: [x + Math.cos(a) * L2, y + rnd(-6, 6) * U], t: -j * 20, life: 160, U, el, gnd: 1 }); } for (let j = 0; j < 8; j++) sprP('thunder', 'thunder_spark', x + rnd(-30, 30) * U, y - rnd(0, 10) * U, 0, 0, U, { big: 0.6 }); }
      else if (el === 'water') { IMP.push({ k: 'wring', x, y: y + 2 * U, t: 0, life: 700, r: big ? 80 : 60, U, el }); for (let j = 0; j < (big ? 12 : 7); j++) { const a = -PI / 2 + rnd(-1, 1), sp = rnd(3, 6) * U; sprP('water', 'water_drop', x + rnd(-15, 15) * U, y - 4 * U, Math.cos(a) * sp, Math.sin(a) * sp, U, { big: rnd(0.5, 1), g: 0.32, gy: y }); } sprP('water', 'water_splash', x, y - 8 * U, 0, -0.5 * U, U, { big: big ? 1 : 0.7 }); groundPatch('water', x, y, U, big ? 2 : 1, big); }
      else if (el === 'ice') { for (let j = 0; j < (big ? 10 : 6); j++) { const a = -PI / 2 + rnd(-0.9, 0.9), sp = rnd(2, 5) * U; sprP('ice', 'ice_shard', x + rnd(-20, 20) * U, y - 4 * U, Math.cos(a) * sp, Math.sin(a) * sp, U, { big: rnd(0.35, 0.6), g: 0.36, gy: y }); } frost(x, y, 0, 0, U, 1); }
      else if (el === 'wind') { leaf(x, y - 8 * U, rnd(-1, 1) * U, -2 * U, U, 3); for (let j = 0; j < 6; j++) sprP('wind', 'wind_dust', x + rnd(-30, 30) * U, y, rnd(-2, 2) * U, -rnd(0.2, 0.8) * U, U, { big: 0.6 }); }
      else { for (let j = 0; j < 6; j++) sprP('wind', 'wind_dust', x + rnd(-30, 30) * U, y, rnd(-1.5, 1.5) * U, -rnd(0.2, 0.8) * U, U, { big: 0.6, col: '#5a5048' }); } }   /* v2：接地依屬性（水＝水紋水珠、冰＝碎冰寒霧、風＝旋塵、墨＝墨塵） */
    function slashEmit(o) { const d = o.d, S = o.S, E = EFX[o.el], U = S.u; if (!E || o.t < 0) return; const { q, h } = slHead(o, o.t), sg = Math.sign(d.a1 - d.a0);
      ngEmit(o, q, h, sg, U); elEmit(o, q, h, sg, U); inkFling(o, q, h, sg); if (V2()) { if (!d.free) v2Emit(o, q, h, sg, U); else { let nF = 0; for (const z of SL) if (z.d.free && z.t >= 0 && z.t < z.d.life) nF++; if (Math.random() < Math.min(1, 1.6 / Math.max(1, nF))) v2Emit(o, q, h, sg, U); } }   /* v2：技／奧義／秘傳刀光也冒屬性粒子；同時多道時依數量降頻 */
      if (o.carry > 0 && q < 0.95 && Math.random() < 0.6) { o.carry--; carry(o, 1, U); }
      if (o.el === 'ice' && q < 1) { if (Math.random() < 0.7) { const aa = h - sg * rnd(0.05, 0.4), p0 = slP(S, d.c, aa, Rof(d, aa) - d.bw * rnd(0.2, 0.9)); frost(p0[0], p0[1], rnd(-0.4, 0.4) * U, rnd(0, 0.3) * U, U, d.heavy ? 1.2 : 0.9); }
        if (Math.random() < 0.5) { const aa = h - sg * rnd(0, 0.5), p0 = slP(S, d.c, aa, Rof(d, aa) - d.bw * rnd(0, 0.6)); sprP('ice', 'ice_snow', p0[0], p0[1], rnd(-0.3, 0.3) * U, rnd(0, 0.4) * U, U, { big: 0.5, life: rnd(400, 700) }); } }
      if (q < 1) { const p0 = slP(S, d.c, h, Rof(d, h) - d.bw * rnd(0, 0.7)), p1 = slP(S, d.c, h + sg * 0.05, Rof(d, h)), cc = slP(S, d.c, 0, 0), tx = p1[0] - p0[0], ty = p1[1] - p0[1], tl = Math.hypot(tx, ty) || 1, ox = p0[0] - cc[0], oy = p0[1] - cc[1], ol = Math.hypot(ox, oy) || 1;
        for (let j = 0; j < (d.heavy ? 2 : 1); j++) if (Math.random() < 0.7) { const sp = rnd(4, d.heavy ? 10 : 8) * U, so = rnd(0.5, 3) * U; sprP(o.el, E.spray[Math.floor(Math.random() * E.spray.length)], p0[0], p0[1], tx / tl * sp + ox / ol * so, ty / tl * sp + oy / ol * so, U, { gy: S.y }); }
        for (let j = 0; j < (d.heavy ? 2 : 1); j++) if (E.spray.length && Math.random() < 0.55) { const aa = h - sg * rnd(0, 0.25), rr = Rof(d, aa) - d.bw * rnd(0.05, 0.85), a0 = slP(S, d.c, aa, rr), a1 = slP(S, d.c, aa + sg * 0.05, rr), x2 = a1[0] - a0[0], y2 = a1[1] - a0[1], l2 = Math.hypot(x2, y2) || 1, sp = rnd(0.4, 1.4) * U;
          sprP(o.el, E.spray[Math.floor(Math.random() * E.spray.length)], a0[0], a0[1], x2 / l2 * sp, y2 / l2 * sp, U, { g: SPK[E.spray[0]].g * 0.15, life: rnd(d.hold + 150, d.life * 0.9), big: rnd(0.4, 0.7), gy: S.y }); } }
      if (d.wp.inkDrop && q > 0.02 && q < 1) for (let j = 0; j < (d.heavy ? 3 : 2); j++) { const aa = h - sg * rnd(0, 0.3), p0 = slP(S, d.c, aa, Rof(d, aa) - d.bw * rnd(0, 0.9)), p1 = slP(S, d.c, aa + sg * 0.05, Rof(d, aa)), cc = slP(S, d.c, 0, 0), tx = p1[0] - p0[0], ty = p1[1] - p0[1], tl = Math.hypot(tx, ty) || 1, ox = p0[0] - cc[0], oy = p0[1] - cc[1], ol = Math.hypot(ox, oy) || 1, sp = rnd(3, 10) * U, so = rnd(0.5, 3) * U;
        PT.push({ inkD: Math.random() < 0.45 ? 2 : 1, deb: Math.floor(rnd(0, 8)), x: p0[0], y: p0[1], vx: tx / tl * sp + ox / ol * so, vy: ty / tl * sp + oy / ol * so, g: 0.22, U, t: 0, life: rnd(330, 600), r: rnd(0.8, 3.5), rot: rnd(0, TAU), vr: rnd(-0.3, 0.3), el: o.el, key: '' }); }   /* 野太刀：沿刀勢甩出墨沫＋墨點 */
      if (d.wp.gdust && q > 0.02 && q < 1) { const hp = slP(S, d.c, h, Rof(d, h)); if (hp[1] > S.y - 40 * U) {   /* 野太刀：刀刃掠過地表就揚塵（不論有沒有砍中） */
          if (Math.random() < 0.8) IMP.push({ k: 'spr', img: 'fx_soft', x: hp[0] + rnd(-10, 10) * U, y: S.y + rnd(-4, 4) * U, t: 0, life: rnd(500, 800), rot: rnd(0, TAU), s: rnd(0.12, 0.2), sy: 0.5, grow: 1.3, rise: 18, vx: rnd(-0.6, 0.6), mode: 'source-over', col: '#9c8862', a: 0.5, U, el: o.el });
          if (Math.random() < 0.18) G.KF.use(d.wp.pal, () => G.KF.rocks(hp[0], S.y, 2, 0.6)); }
        if (d.fin && !o.slam && hp[1] > S.y - 12 * U) { o.slam = 1; slam(o, hp[0]); } }
      if (!o.gnd && q > 0.05 && q < 1) { const hp = slP(S, d.c, h, Rof(d, h)); if (hp[1] > S.y - 12 * U) { o.gnd = 1;
        for (let j = 0; j < (d.heavy ? 12 : 7); j++) { const a = -PI / 2 + rnd(-1, 1); sprP(o.el, E.spray[j % E.spray.length], hp[0], S.y - 4 * U, Math.cos(a) * rnd(3, 8) * U, -rnd(3, 7) * U, U, { gy: S.y }); } groundPatch(o.el, hp[0], S.y, U, d.heavy ? 2 : 1, d.heavy); } }
      if (o.el === 'ice' && !o.cold && !o.noCold) { o.cold = 1; for (let j = 0; j < 5; j++) sprP('ice', 'fire_smoke', S.x - S.f * rnd(20, 120) * U, S.y - rnd(0, 30) * U, -S.f * rnd(0.3, 0.9) * U, -rnd(0, 0.2) * U, U, { big: rnd(0.8, 1.2) }); }
      if (E.mist && !o.mist && o.t > d.D + d.hold) { o.mist = 1; for (let j = 0; j < (d.heavy ? 4 : 2); j++) { const aa = d.a1 - sg * d.tl * rnd(0.45, 0.95), p0 = slP(S, d.c, aa, Rof(d, aa) - d.bw * 0.3); sprP(o.el, E.mist, p0[0], p0[1], rnd(-0.4, 0.4) * U, -rnd(0.2, 0.5) * U, U); } } }
    /* 命中屬性加成：冰＝較長頓幀；雷＝短促頓幀＋刺角電閃＋放射火花；風重擊＝外圍旋轉氣渦＋擴散風壓 */
    function elHit(el, x, y, U, burst) {
      if (el === 'ice') G.hitstop = Math.max(G.hitstop || 0, burst ? 6 : 4);
      else if (el === 'thunder') { G.hitstop = Math.min(G.hitstop || 0, burst ? 4 : 2); SC.shake = Math.max(SC.shake || 0, burst ? 3 : 2);
        IMP.push({ k: 'spr', img: 'fx_spikes', x, y, t: 0, life: 140, rot: rnd(0, PI), s: burst ? 0.75 : 0.5, sx0: 0.5, sx1: 1.2, mode: 'lighter', col: '#e6d6ff', U, el }, { k: 'spr', img: 'fx_spikes', x, y, t: 20, life: 120, rot: rnd(0, PI), s: burst ? 0.55 : 0.38, sx0: 0.6, sx1: 1.1, mode: 'lighter', col: '#ffffff', U, el });
        for (let j = 0; j < (burst ? 18 : 10); j++) { const a = rnd(0, TAU), sp = rnd(6, 13) * U; sprP(el, 'thunder_spark', x, y, Math.cos(a) * sp, Math.sin(a) * sp, U, { g: 0, life: rnd(90, 180), big: rnd(0.35, 0.7) }); } }
      else if (el === 'wind' && burst) IMP.push({ k: 'spr', img: 'ng_B2', x, y: y + 20 * U, t: 0, life: 420, rot: 0, s: 0.55, sy: 0.6, grow: 1.1, mode: 'lighter', col: '#b8f0a8', a: 0.5, U, el }, { k: 'spr', img: 'ng_B3', x, y, t: 0, life: 480, rot: 0, spin: 0.015, s: 0.5, grow: 0.6, mode: 'lighter', col: '#d4f8c8', a: 0.5, U, el }); }
    function elSlam(el, x, y, U) { if (el === 'ice') { for (let j = 0; j < 12; j++) { const a = -PI / 2 + rnd(-1.2, 1.2), sp = rnd(4, 10) * U; sprP(el, 'ice_shard', x + rnd(-20, 20) * U, y - 8 * U, Math.cos(a) * sp, Math.sin(a) * sp, U, { big: rnd(1.1, 1.9), g: 0.4, gy: y }); }   /* 冰：大塊冰碴＋地面霜環 */
        IMP.push({ k: 'patch', x, y: y + 3 * U, t: 0, life: 1500, s: 0.75 * U, col: '#e8f7ff', rot: 0, el, U }, { k: 'wring', x, y: y + 3 * U, t: 0, life: 600, r: 160, ice: 1, U, el }); for (let j = 0; j < 6; j++) frost(x + rnd(-80, 80) * U, y - rnd(0, 20) * U, rnd(-0.6, 0.6) * U, -rnd(0, 0.2) * U, U, 1.3); }
      if (el === 'thunder') IMP.push({ k: 'gzap', x, y: y + 2 * U, t: 0, life: 300, n: 7, U, el }); }
    /* 屬性沿途（試看頁 v29）：火舌往刀尾拖＋尾段黑煙；水＝貼地波紋低霧＋切線水珠；冰＝霜花滯留、刀光停留後冰帶碎裂；雷＝無重力跳躍火花 */
    function elEmit(o, q, h, sg, U) { const d = o.d, S = o.S, el = o.el, wt = d.wp === WPN.nodachi ? 1.5 : 1, cc = slP(S, d.c, 0, 0), t = o.t;
      if (el === 'fire') { if (q < 1 && Math.random() < 0.55) { const aa = h - sg * rnd(0.02, 0.45), p0 = slP(S, d.c, aa, Rof(d, aa) + 4), pb = slP(S, d.c, aa - sg * 0.05, Rof(d, aa) + 4), ox = p0[0] - cc[0], oy = p0[1] - cc[1], ol = Math.hypot(ox, oy) || 1, bx = pb[0] - p0[0], by = pb[1] - p0[1], bl = Math.hypot(bx, by) || 1, bs = rnd(1.5, 3.5);
          sprP(el, 'fire_flame', p0[0], p0[1], (bx / bl * bs + ox / ol * rnd(0.6, 1.6)) * U, (by / bl * bs + oy / ol * rnd(0.6, 1.6) - rnd(0.5, 1.2)) * U, U, { big: rnd(0.45, 0.8) * wt, life: rnd(180, 300), rot: Math.atan2(by, bx) + PI / 2, vr: 0 }); }
        if (t > d.D * 0.5 && t < d.D + d.hold + 200 && Math.random() < (wt > 1 ? 0.5 : 0.28)) { const aa = d.a1 - sg * d.tl * rnd(0.35, 0.95) * Math.min(1, q * 1.3), p0 = slP(S, d.c, aa, Rof(d, aa) - d.bw * rnd(0.2, 0.7)); sprP(el, 'fire_smoke', p0[0], p0[1], rnd(-0.3, 0.3) * U, -rnd(0.3, 0.8) * U, U, { big: rnd(0.45, 0.8) * wt, life: rnd(600, 900) }); } }
      else if (el === 'water') { const hp = slP(S, d.c, h, Rof(d, h));
        if (q < 1 && hp[1] > S.y - 60 * U && Math.random() < 0.5) { IMP.push({ k: 'wring', x: hp[0] + rnd(-10, 10) * U, y: S.y + rnd(-2, 6) * U, t: 0, life: rnd(500, 750), r: rnd(40, 70) * wt, U, el }); if (Math.random() < 0.5) sprP(el, 'fire_smoke', hp[0], S.y - 6 * U, rnd(-0.4, 0.4) * U, -rnd(0, 0.15) * U, U, { big: 0.6 * wt, life: rnd(600, 900), fz: 1 }); }
        if (q < 1 && Math.random() < 0.6) { const aa = h - sg * rnd(0, 0.3), p0 = slP(S, d.c, aa, Rof(d, aa) - d.bw * rnd(0, 0.3)), p1 = slP(S, d.c, aa + sg * 0.05, Rof(d, aa)), tx = p1[0] - p0[0], ty = p1[1] - p0[1], tl = Math.hypot(tx, ty) || 1, sp = rnd(3, 8) * U;
          sprP(el, 'water_drop', p0[0], p0[1], tx / tl * sp, ty / tl * sp - rnd(0.5, 2) * U, U, { big: rnd(0.4, 1.1) * (Math.random() < 0.2 ? 1.6 : 1) * wt, g: 0.32, gy: S.y }); } }
      else if (el === 'ice') { if (t > d.D * 0.4 && Math.random() < 0.6) { const aa = h - sg * d.tl * rnd(0.2, 0.7) * Math.min(1, q * 1.3), p0 = slP(S, d.c, aa, Rof(d, aa) - d.bw * rnd(0, 0.8)); sprP(el, 'ice_snow', p0[0], p0[1], rnd(-0.15, 0.15) * U, rnd(-0.1, 0.05) * U, U, { g: -0.002, life: rnd(260, 380), big: rnd(0.3, 0.55) }); }
        if (!o.shat && t > d.D + d.hold) { o.shat = 1; const L = d.tl;   /* 冰帶碎裂：沿軌跡迸出碎冰往下掉＋寒霧 */
          for (let k = 0; k < (d.heavy ? 22 : 14); k++) { const u = rnd(0.02, 0.95), aa = d.a1 - sg * L * u, p0 = slP(S, d.c, aa, Rof(d, aa) - d.bw * rnd(0.05, 0.8) * pfW(u, d)); sprP(el, 'ice_shard', p0[0], p0[1], rnd(-1.5, 1.5) * U, rnd(-2.5, 0.5) * U, U, { big: rnd(0.35, 0.75) * (d.heavy ? 1.3 : 1), g: 0.36, life: rnd(380, 600), gy: S.y }); }
          for (let k = 0; k < 4; k++) { const u = rnd(0.1, 0.9), aa = d.a1 - sg * L * u, p0 = slP(S, d.c, aa, Rof(d, aa) - d.bw * 0.4); frost(p0[0], p0[1], rnd(-0.4, 0.4) * U, rnd(0, 0.3) * U, U, 1); } } }
      else if (el === 'thunder' && q < 1 && t > 0) { o.spA = (o.spA || 0) + 2; while (o.spA >= 1) { o.spA--; const aa = h - sg * rnd(0, 0.5), p0 = slP(S, d.c, aa, Rof(d, aa) - d.bw * rnd(-0.1, 0.8)), a = rnd(0, TAU), sp = rnd(5, 12) * U; sprP(el, 'thunder_spark', p0[0], p0[1], Math.cos(a) * sp, Math.sin(a) * sp, U, { g: 0, life: rnd(70, 150), big: rnd(0.3, 0.6) }); } } }
    /* 噴墨（Gemini 墨點圖集）：揮刀中段一次（80%）、重擊收刀再一次；一般 3～8、重擊 10～15 顆；6～18px；沿刀弧外緣往外甩；全場上限 30 顆 */
    const INK_R = {"cl_dry":[[0,0,289,282]],"cl_arc":[[291,0,274,273]],"cl_arc2":[[567,0,275,258]],"drop":[[844,0,157,135],[0,284,108,113],[110,284,91,105],[203,284,88,101],[293,284,81,100],[376,284,108,97],[486,284,73,92],[561,284,91,89],[654,284,98,87],[754,284,34,86],[790,284,24,73],[816,284,55,62],[873,284,47,58],[922,284,28,57],[952,284,62,55],[0,399,35,53],[37,399,30,48],[69,399,60,43],[131,399,51,43],[184,399,43,41],[229,399,32,40],[263,399,51,39]],"fleck":[[316,399,46,32],[364,399,17,31],[383,399,21,30],[406,399,23,28],[431,399,27,25],[460,399,24,21],[486,399,15,21],[503,399,28,18],[533,399,14,18],[549,399,17,17],[568,399,21,17],[591,399,16,17],[609,399,22,17],[633,399,20,17],[655,399,19,16],[676,399,18,16],[696,399,17,16],[715,399,15,16],[732,399,16,16],[750,399,17,16],[769,399,17,16],[788,399,19,16],[809,399,15,15],[826,399,17,14]]}, INK_CAP = 30; let INK = [];
    function inkPush(p) { INK.push(p); while (INK.length > (G.SLASHFX_V2 ? 70 : INK_CAP)) INK.shift(); }
    function inkSpawn(o, aa, n, heavy) { if (G.SLASHFX_V2 && o.tier >= 2) n = Math.round(n * 1.1); const d = o.d, S = o.S, U = S.u, sg = Math.sign(d.a1 - d.a0), cc = slP(S, d.c, 0, 0), ex = G.SLASHFX_V2 ? 8 + d.bw * U * FRGo(o) * 0.7 : 8, p0 = slP(S, d.c, aa, Rof(d, aa) + ex), p1 = slP(S, d.c, aa + sg * 0.05, Rof(d, aa) + ex), tx = p1[0] - p0[0], ty = p1[1] - p0[1], tl = Math.hypot(tx, ty) || 1, ox = p0[0] - cc[0], oy = p0[1] - cc[1], ol = Math.hypot(ox, oy) || 1;
      const ba = Math.atan2(oy / ol * 0.7 + ty / tl * 0.7, ox / ol * 0.7 + tx / tl * 0.7), el = o.el;
      if (G.SLASHFX_V2 || Math.random() < 0.5) inkPush({ cl: 1, r: INK_R[Math.random() < 0.5 ? 'cl_arc' : 'cl_arc2'][0], x: p0[0] + Math.cos(ba) * 30 * U, y: p0[1] + Math.sin(ba) * 30 * U, vx: Math.cos(ba) * 3 * U, vy: Math.sin(ba) * 3 * U, rot: ba - PI / 4 + (sg * S.f < 0 ? PI / 2 : 0), s: (heavy ? 0.42 : 0.32) * U, t: 0, life: rnd(220, 330), el, U });
      for (let k = 0; k < n; k++) { const fl = Math.random() < 0.45, L = INK_R[fl ? 'fleck' : 'drop'], r = L[Math.floor(Math.random() * L.length)], a = ba + rnd(-0.3, 0.3), sp = (G.SLASHFX_V2 ? rnd(9, 17) : rnd(5, 11)) * U, px = (G.SLASHFX_V2 ? rnd(14, 44) : rnd(6, 18)) * rnd(0.6, 1.3) * (heavy ? 1.15 : 1);
        inkPush({ r, x: p0[0] + rnd(-6, 6) * U, y: p0[1] + rnd(-6, 6) * U, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, fl, s: px / Math.max(r[2], r[3]) * U, t: 0, life: G.SLASHFX_V2 ? rnd(300, 500) : rnd(150, 350), dr: G.SLASHFX_V2 ? 0.93 : 0.88, g: G.SLASHFX_V2 ? 0.2 : 0.05, el, U }); } }
    function inkFling(o, q, h, sg) { const d = o.d; if (d.mai2 || d.xcr) return;
      if (!o.ink1 && q > 0.35) { o.ink1 = 1; const v2 = G.SLASHFX_V2; if (v2 || Math.random() < 0.8) { inkSpawn(o, h - sg * rnd(0.05, 0.2), Math.floor(v2 ? rnd(9, 16) : rnd(3, 9)), d.heavy); o.inkT = o.t; } }
      if (G.SLASHFX_V2 && !d.heavy && !o.ink3 && q > 0.8) { o.ink3 = 1; inkSpawn(o, h - sg * rnd(0, 0.08), Math.floor(rnd(8, 14)), false); }
      if (G.SLASHFX_V2 && !o.ink4 && q > 0.6) { o.ink4 = 1; inkSpawn(o, h - sg * rnd(0.1, 0.3), Math.floor(rnd(5, 9)), d.heavy); }   /* v2：刀尾再甩一次潑墨 */
      if (d.heavy && !o.ink2 && q > 0.85 && o.t - (o.inkT === undefined ? -1e9 : o.inkT) > 120) { o.ink2 = 1; inkSpawn(o, h, Math.floor(rnd(10, 16)), true); } }
    function inkTipY(o, T) { const m = o.m, U = o.U, n = m.heavy ? Math.floor(rnd(10, 16)) : Math.floor(rnd(3, 9));   /* 長槍：槍尖前方往前、往上下兩側甩墨 */
      for (let k = 0; k < n; k++) { const fl = Math.random() < 0.45, L = INK_R[fl ? 'fleck' : 'drop'], r = L[Math.floor(Math.random() * L.length)], a = T.a + rnd(-0.5, 0.5), sp = rnd(6, 12) * U, px = rnd(6, 18) * rnd(0.6, 1.3) * (m.heavy ? 1.15 : 1);
        inkPush({ r, x: T.x + rnd(-6, 6) * U, y: T.y + rnd(-6, 6) * U, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, fl, s: px / Math.max(r[2], r[3]) * U, t: 0, life: rnd(150, 350), el: o.el, U }); } }
    function inkStep(dms) { const k = dms / MS; for (const p of INK) { p.t += dms; const dr = Math.pow(p.dr || 0.88, k); p.vx *= dr; p.vy *= dr; p.vy += (p.g || 0.05) * k * p.U; p.x += p.vx * k; p.y += p.vy * k; } INK = INK.filter(p => p.t < p.life); }
    function inkDraw(ctx) { const im = IM.ink_atlas; if (!im || !INK.length) return; ctx.save(); ctx.globalCompositeOperation = 'source-over';
      const v2 = G.SLASHFX_V2; for (const p of INK) { const T = tint(im, 'ink_atlas', v2 && p.el === 'water' ? '#3d7fb0' : EL[p.el].ink), q = p.t / p.life, sc = p.s * (q < 0.5 ? 1 : 1 - (q - 0.5) * 0.8), w = p.r[2] * sc, hh = p.r[3] * sc; ctx.globalAlpha = q < 0.5 ? 0.95 : 0.95 * (1 - (q - 0.5) / 0.5);
        if (v2 && p.el === 'water') ctx.globalAlpha *= 0.6; const rt = p.cl ? p.rot : p.fl ? p.t * 0.01 : Math.atan2(p.vy, p.vx) - PI * 0.75;
        if (v2 && !p.cl) { const ga = ctx.globalAlpha, sp = Math.hypot(p.vx, p.vy) / (p.U || 1); if (sp > 1.5) for (let j = 3; j >= 1; j--) { ctx.globalAlpha = ga * (0.42 - j * 0.1); const f = 1 - j * 0.16; ctx.save(); ctx.translate(p.x - p.vx * j * 1.1, p.y - p.vy * j * 1.1); ctx.rotate(rt); ctx.drawImage(T, p.r[0], p.r[1], p.r[2], p.r[3], -w * f / 2, -hh * f / 2, w * f, hh * f); ctx.restore(); } ctx.globalAlpha = ga; }   /* v2：飛行中的墨點拖出殘影，看起來是被甩出去 */
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(rt); ctx.drawImage(T, p.r[0], p.r[1], p.r[2], p.r[3], -w / 2, -hh / 2, w, hh); ctx.restore(); } ctx.restore(); }
    /* 薙刀：圓舞第二道環（左右鏡像反轉）、收尾接大橫掃成十字、貼地斬風波、風切線、尾端氣渦 */
    function ngEmit(o, q, h, sg, U) { const d = o.d, S = o.S, ng = !!d.wp.seq;
      if (d.mai && !d.mai2 && !o.twin && o.t > 90) { o.twin = 1; const c2 = d.c.slice(); c2[1] += 55; c2[3] = -d.c[3] - 0.05; c2[2] *= 0.85;
        SL.push({ d: Object.assign({}, d, { c: c2, R: d.R * 0.86, bw: d.bw * 0.85, mai2: 1, a0: PI - d.a0, a1: PI - d.a1 }), S, el: o.el, t: 0, si: o.si, carry: 0 }); }
      if (d.mai && !d.mai2 && !o.maiR && !G.NG3) { o.maiR = 1; const c0 = slP(S, d.c, 0, 0); IMP.push({ k: 'spr', img: 'ng_B1', x: c0[0], y: S.y - 6 * U, t: 0, life: d.D + 200, rot: 0, s: 0.9, sy: 0.35, grow: 0.2, mode: 'lighter', col: '#cfe8b0', a: 0.3, U, el: o.el }); }
      if (ng && d.fin && !d.xcr && !o.xc && o.t > d.D + 40) { o.xc = 1; const b = TR.ngyoko;
        SL.push({ d: Object.assign({}, d, b, { c: b.c.concat([undefined, rnd(-0.05, 0.05), 1, 1]), bw: b.bw * 1.1, tex: 'fx_light', fv: 0, ez: 'heavy', D: 290, hq: 0.66, hold: d.hold + 80, life: d.life + 200, fin: 0, heavy: 0, xcr: 1 }), S, el: o.el, t: 0, si: 2, carry: 0, lastE: o.lastE, kbH: o.kbH }); if (o.kbH) o.kbH = null; }
      if (d.xcr && !o.xh && q >= d.hq) { o.xh = 1; const LE = o.lastE || (LHE && performance.now() - LHE.t < 1500 ? LHE : null), ap = slP(S, d.c, d.a0 + (d.a1 - d.a0) * d.hq, d.R - d.bw * 0.3), x = LE ? LE.x : ap[0], y = LE ? LE.y : ap[1], gy = LE ? LE.gy : S.y, el = o.el, E = EFX[el];   /* 十字交會：爆點＋交叉斬痕，一氣呵成不頓幀 */
        IMP.push({ k: 'star', x, y, t: 0, life: 160, s: 0.9, rot: PI / 4, U, el }, { k: 'burst', x, y, t: 0, life: 300, s: 0.7, rot: rnd(-0.3, 0.3), U, el },
          { k: 'spr', img: 'fx_spikes', x, y, t: 0, life: 220, rot: PI / 4, s: 0.5, sx0: 0.3, sx1: 1.2, mode: 'lighter', col: '#b8f0a8', a: 0.7, ink: true, U, el }, { k: 'spr', img: 'fx_spikes', x, y, t: 0, life: 220, rot: -PI / 4, s: 0.5, sx0: 0.3, sx1: 1.2, mode: 'lighter', col: '#b8f0a8', a: 0.7, ink: true, U, el });
        if (E && E.big) sprP(el, E.big, x, y, 0, 0, U, { big: 1.4, life: 280 }); if (E) for (let j = 0; j < 12; j++) { const a = rnd(-PI, PI), sp = rnd(4, 10) * U; sprP(el, E.hit[j % E.hit.length], x, y, Math.cos(a) * sp, Math.sin(a) * sp - rnd(1, 3) * U, U, { big: rnd(1, 1.4), gy }); }
        IMP.push({ k: 'burst', x: x + 25 * U * S.f, y: y - 20 * U, t: -70, life: 260, s: 0.55, rot: rnd(1, 2), U, el }, { k: 'ring', x, y: gy + 2 * U, t: 0, life: 420, r: 170, U, el }, { k: 'ring', x, y: gy + 2 * U, t: -90, life: 420, r: 120, U, el });   /* 收尾炸裂：移到第二刀 */
        G.KF.use(d.wp.pal, () => { G.KF.crack(x, gy + 2 * U, 0.75, 55); G.KF.rocks(x, gy, 6, 1); }); elHit(el, x, y, U, true); elSlam(el, x, gy, U); if (G.CAM && G.CAM.vis) G.CAM.vis *= 0.97;
        const KH = o.kbH; if (KH && !KH.done) { KH.done = 1; if (KH.e && KH.e.hp > 0) KH.e.kb = (KH.kb || (S.f * 7)) * 1.2; }   /* 擊退在第二刀才放 */
        SC.shake = Math.max(SC.shake || 0, 4); }
      if (ng && !d.mai && !o.ngD && q > 0.05 && q < 1) { const hp = slP(S, d.c, h, Rof(d, h)); if (hp[1] > S.y - 70 * U) { o.ngD = 1; const fx = (hp[0] - S.x) * S.f > 0 ? 1 : -1;
        IMP.push({ k: 'spr', img: 'ng_D1', x: hp[0] + S.f * sg * 60 * U, y: S.y - 10 * U, t: 0, life: 420, rot: 0, s: 0.7, sy: 0.7, sx0: 0.5, sx1: 1.1, mode: 'lighter', col: '#8fd67e', a: 0.55, fx: fx * S.f, U, el: o.el },
          { k: 'spr', img: 'ng_D2', x: hp[0], y: S.y - 18 * U, t: 40, life: 650, rot: 0, s: 0.6, grow: 0.4, rise: 10, mode: 'source-over', col: '#b5a27c', a: 0.6, fx: fx * S.f, U, el: o.el }); } }
      if (o.el === 'wind') { if (q < 1) { o.wlA = (o.wlA || 0) + 1; if (o.wlA % 2 === 0) { const aa = h - sg * rnd(0.05, 0.5), p0 = slP(S, d.c, aa, Rof(d, aa) + rnd(4, 20)), p1 = slP(S, d.c, aa + sg * 0.05, Rof(d, aa));   /* 風：沿弧外側的風切線 */
            IMP.push({ k: 'spr', img: 'fx_lines', x: p0[0], y: p0[1], t: 0, life: 200, rot: Math.atan2(p1[1] - p0[1], p1[0] - p0[0]), s: rnd(0.35, 0.55), sx0: 0.5, sx1: 1.4, mode: 'lighter', col: '#d4f8c8', drift: 2.5, U, el: o.el }); } }
        if (!o.wv && o.t > d.D * 0.6) { o.wv = 1; const aa = d.a1 - sg * d.tl * 0.85, p0 = slP(S, d.c, aa, Rof(d, aa) - d.bw * 0.4);   /* 風：刀光尾端捲成小氣渦 */
          IMP.push({ k: 'spr', img: 'ng_B3', x: p0[0], y: p0[1], t: 0, life: 520, rot: rnd(0, TAU), spin: -sg * S.f * 0.012, s: d.heavy || d.mai ? 0.55 : 0.38, grow: 0.5, mode: 'lighter', col: '#b8f0a8', a: 0.8, U, el: o.el }); } } }
    function groundPatch(el, x, gy, U, n, heavy) { const E = EFX[el]; if (!E || !E.patch) return; for (let j = 0; j < n; j++) IMP.push({ k: 'patch', x: x + rnd(-50, 50) * U, y: gy + rnd(-4, 8) * U, t: -j * 30, life: heavy ? 1600 : 1100, s: rnd(0.25, heavy ? 0.5 : 0.38) * U, col: E.patch, rot: rnd(-0.3, 0.3), el }); }
    /* 冰：寒氣霧（淡藍白、擴散下沉）＋沿軌跡外緣結霜小冰刺；風：被軌跡捲著走的落葉 */
    function frost(x, y, vx, vy, U, big) { sprP('ice', 'fire_smoke', x, y, vx, vy, U, { g: 0.01, life: rnd(700, 1100), big: (big || 1) * rnd(0.7, 1.1), fz: 1 }); }
    function folPos(F) { const o = F.o; if (o.d) { const d = o.d, S = o.S; if (o.t > d.D + d.hold * 0.6 || SL.indexOf(o) < 0 || o.t < 0) return null; const { h } = slHead(o, o.t), sg = Math.sign(d.a1 - d.a0), aa = h - sg * F.lag * Math.min(1, o.t / d.D + 0.1),
          rr = Rof(d, aa) - d.bw * F.r + Math.sin(F.ph + F.t * 0.03) * 16, p = slP(S, d.c, aa, rr); return [p[0], p[1] + Math.cos(F.ph + F.t * 0.03) * 8 * S.u]; }
      const m = o.m; if (o.t > m.D + m.hold * 0.6 || TH.indexOf(o) < 0) return null; const T = yTip(o, o.t), back = F.lag * T.L, ang = F.ph + F.t * 0.028, rad = (m.heavy ? 46 : 30) * F.r * o.U;
      return [T.x - Math.cos(T.a) * back - Math.sin(T.a) * Math.sin(ang) * rad, T.y - Math.sin(T.a) * back + Math.cos(T.a) * Math.sin(ang) * rad]; }
    function carry(o, n, U) { for (let j = 0; j < n; j++) { const F = { o, lag: rnd(0.05, o.d ? 0.5 : 0.7), r: rnd(0, o.d ? 0.9 : 1), ph: rnd(0, TAU), sp: rnd(-1, 1), t: 0 }, pos = folPos(F); if (!pos) return; sprP('wind', 'wind_leaf', pos[0], pos[1], 0, 0, U, { fol: F, life: rnd(700, 1000), big: rnd(0.9, 1.3) }); } }
    /* 野太刀收尾砸地：遊戲原本的地裂＋碎石（111 crack／rocks）＋土色爆裂＋雙衝擊環＋揚塵＋震地 */
    function slam(o, x) { const S = o.S, U = S.u, y = S.y; G.KF.use(o.d.wp.pal, () => { G.KF.crack(x, y + 2 * U, 1.0, 66); G.KF.rocks(x, y, 10, 1.6); });
      IMP.push({ k: 'spr', img: 'fx_burst', x, y: y - 20 * U, t: 0, life: 320, rot: rnd(-0.2, 0.2), s: 0.9, sy: 0.7, grow: 0.3, mode: 'source-over', col: '#5a4630', a: 0.9, U, el: o.el },
        { k: 'ring', x, y: y + 2 * U, t: 0, life: 460, r: 190, U, el: o.el }, { k: 'ring', x, y: y + 2 * U, t: -80, life: 460, r: 130, U, el: o.el });
      for (let j = 0; j < 8; j++) IMP.push({ k: 'spr', img: 'fx_soft', x: x + rnd(-90, 90) * U, y: y + rnd(-6, 4) * U, t: -rnd(0, 60), life: rnd(600, 900), rot: rnd(0, TAU), s: rnd(0.16, 0.26), sy: 0.5, grow: 1.4, rise: 26, vx: rnd(-1.2, 1.2), mode: 'source-over', col: '#9c8862', a: 0.55, U, el: o.el });
      elSlam(o.el, x, y, U); SC.shake = Math.max(SC.shake || 0, 4); if (G.CAM && G.CAM.vis) G.CAM.vis *= 0.985; }
    /* ---------- 長槍：直線突刺（試看頁 v19.9）。單位＝試看頁像素 × S.u；特效從槍頭前方開始 ---------- */
    const YM = [
      { k: 'thrust', ang: 0, len: 250, rings: 2, D: 70, hold: 70, life: 320 },
      { k: 'lift', ang: 0.22, len: 120, arc: -1, rings: 0, D: 55, hold: 20, life: 160 },
      { k: 'press', ang: -0.5, len: 120, arc: 1, rings: 0, D: 55, hold: 20, life: 160 },
      { k: 'spiral', ang: 0, len: 420, rings: 2, helix: 1, D: 110, hold: 120, life: 520, heavy: 1 } ];
    let TH = [], YORD = [0, 1, 2];
    const yIdx = n => n === 'normal_1' ? 0 : n === 'normal_2' ? 1 : n === 'normal_3' ? 2 : 3;
    function yPick(i) { if (i === 0) { YORD = [0, 1, 2]; for (let k = 2; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [YORD[k], YORD[j]] = [YORD[j], YORD[k]]; } }   /* 1～3 段洗牌不重複，第 4 段固定 */
      const m = i < 3 ? YM[YORD[i]] : YM[3], j = m.heavy ? 0.03 : 0.06; return Object.assign({}, m, { ang: m.ang + rnd(-j, j), len: m.len * rnd(0.94, 1.06), si: i, hm: m.heavy ? ['burst', 'pierce', 'ink', 'debris'] : [['pierce'], ['pierce', 'lines'], ['pierce', 'ink']][Math.floor(Math.random() * 3)] }); }
    const yLead = m => m.arc ? m.D * 0.6 + 43 : m.D * 0.85;
    function ySpawn(m, x, y, f) { const W = WPN.yari, U = KY(y) * 0.9 / 230, S = { x, y, f, u: U }, el = curEl(), o = { m, S, U, el, t: 0, hx: x + f * 345 * U, hy: y - 146 * U, wa: f > 0 ? m.ang : PI - m.ang, carry: EFX[el] && EFX[el].carry ? (m.heavy ? 14 : 9) : 0 };
      TH.push(o); curY = o;
      for (let j = 0; j < (m.heavy ? 5 : 3); j++) IMP.push({ k: 'spr', img: 'fx_soft', x: x - f * (40 + rnd(-15, 10)) * U, y: y + rnd(-4, 4) * U, t: -j * 20, life: rnd(380, 560), rot: rnd(0, TAU), s: rnd(0.1, 0.16), sy: 0.5, grow: 1.1, rise: 14, vx: -f * rnd(0.6, 1.4), mode: 'source-over', col: '#9c8862', a: 0.5, U, el });   /* 後腳蹬地揚塵 */
      if (m.arc) { const up = m.arc < 0, d = { c: [70, 140, 0.85, 0], a0: up ? 0.42 : -1.15, a1: up ? -1.05 : 0.45, R: 420, sp: 0, bw: 150, h0: 0.75, pk: 0.2, hq: 0.6, tl: 1.45, D: 95, tex: 'fx_light', fv: up ? 0 : 1, hold: 80, life: 400, hm: [], heavy: false, wp: W };
        const sl = { d, S, el, t: -m.D * 0.6, noCold: 1, wid: 'yari' }; SL.push(sl); v2adj(sl); }   /* 上挑／下壓：以握手為圓心，槍的前段掃出一道弧 */
      ensureDrv(); return o; }
    function yTip(o, t) { const m = o.m, e = eo3(Math.min(1, Math.max(0, t / m.D))), L = m.len * o.U * e; return { a: o.wa, L, e, x: o.hx + Math.cos(o.wa) * L, y: o.hy + Math.sin(o.wa) * L }; }
    function yStep(o) { const m = o.m, t = o.t, T = yTip(o, t), E = EFX[o.el], U = o.U;
      if (o.carry > 0 && t > 0 && t < m.D + 40 && Math.random() < 0.7) { o.carry--; carry(o, 1, U); }
      if (E && E.spray.length && t > 0 && t < m.D && Math.random() < 0.8) sprP(o.el, E.spray[Math.floor(Math.random() * E.spray.length)], T.x, T.y, (Math.cos(T.a) * rnd(3, 8) + rnd(-1, 1)) * U, (Math.sin(T.a) * rnd(3, 8) + rnd(-1.5, 1)) * U, U, { gy: o.S.y });
      if (o.el === 'ice' && t > 0 && t < m.D + m.hold) { const u = rnd(0.1, 1), px = o.hx + (T.x - o.hx) * u, py = o.hy + (T.y - o.hy) * u; if (Math.random() < 0.6) frost(px, py + rnd(-10, 10) * U, rnd(-0.3, 0.3) * U, rnd(0, 0.3) * U, U, m.heavy ? 1.2 : 0.9); }
      if (t > 0 && t < m.D + m.hold * 0.5) { const ux = Math.cos(T.a), uy = Math.sin(T.a), nx = -uy, ny = ux, side = Math.random() < 0.5 ? -1 : 1, u = rnd(0.2, 1), px = o.hx + (T.x - o.hx) * u + nx * side * rnd(8, 18) * U, py = o.hy + (T.y - o.hy) * u + ny * side * rnd(8, 18) * U;
        if (o.el === 'fire' && Math.random() < 0.7) sprP('fire', 'fire_flame', px, py, (-ux * rnd(2, 4) + nx * side * rnd(0.3, 1)) * U, (-uy * rnd(2, 4) + ny * side * rnd(0.3, 1) - rnd(0.5, 1.2)) * U, U, { big: rnd(0.45, 0.8) * (m.heavy ? 1.3 : 1), life: rnd(160, 260), rot: Math.atan2(-uy, -ux) + PI / 2, vr: 0 });   /* 火：光束兩側火舌往槍尾拖 */
        if (o.el === 'water' && Math.random() < 0.6) sprP('water', 'water_drop', px, py, (ux * rnd(2, 5) + nx * side * rnd(1, 3)) * U, (uy * rnd(2, 5) + ny * side * rnd(1, 3) - rnd(0.5, 1.5)) * U, U, { big: rnd(0.4, 1) * (m.heavy ? 1.3 : 1), g: 0.32, gy: o.S.y }); }   /* 水：沿光束甩出水珠 */
      if (o.el === 'wind' && t > 0 && t < m.D + 40 && Math.random() < 0.6) { const u = rnd(0.1, 1), nx = -Math.sin(T.a), ny = Math.cos(T.a), sd = (Math.random() < 0.5 ? -1 : 1) * rnd(14, 34) * U;   /* 風：沿槍芒的風切線 */
        IMP.push({ k: 'spr', img: 'fx_lines', x: o.hx + (T.x - o.hx) * u + nx * sd, y: o.hy + (T.y - o.hy) * u + ny * sd, t: 0, life: 180, rot: T.a, s: rnd(0.35, 0.55), sx0: 0.5, sx1: 1.4, mode: 'lighter', col: '#d4f8c8', drift: 3, U, el: o.el }); }
      if (!o.inkY && t > m.D * 0.85) { o.inkY = 1; if (V2() || Math.random() < 0.8) inkTipY(o, T); }
      if (V2()) yV2(o, T, U); }
    function yV2(o, T, U) { const m = o.m, t = o.t, el = o.el, hk = m.heavy ? 1.3 : 1, ux = Math.cos(T.a), uy = Math.sin(T.a), nx = -uy, ny = ux, live = t > 0 && t < m.D + m.hold, fad = t >= m.D + m.hold;   /* v2 長槍：保留原本槍芒，沿整條槍芒加屬性效果 */
      const at = (u, off) => [o.hx + (T.x - o.hx) * u + nx * off, o.hy + (T.y - o.hy) * u + ny * off], ut = () => 1 - Math.pow(Math.random(), 2.2) * 0.95;   /* 沿槍芒的分布往槍尖集中 */
      if (!o.v2b && t >= m.D) { o.v2b = 1; v2Burst(el, T.x, T.y, U, Math.cos(T.a) >= 0 ? 1 : -1, m.heavy ? 1.8 : 1.25); inkTipY(o, T); }   /* 刺到底：槍尖爆發一次 */
      if (live) {
        if (el === 'fire') for (let k = 0; k < 2; k++) { if (Math.random() > 0.7) continue; const sd = Math.random() < 0.5 ? -1 : 1, p = at(ut(), sd * rnd(6, 16) * U); sprP('fire', 'fire_flame', p[0], p[1], (ux * rnd(1, 2.5) + nx * sd * rnd(0.5, 1.5)) * U, (uy * rnd(1, 2.5) + ny * sd * rnd(0.5, 1.5) - rnd(0.6, 1.4)) * U, U, { big: rnd(0.35, 0.65) * hk, life: rnd(200, 320) }); }   /* 火：整條槍芒兩側小火舌往槍尖竄、往上飄 */
        if (el === 'fire' && Math.random() < 0.3) { const p = at(rnd(0.2, 0.9), rnd(-10, 10) * U); sprP('fire', 'fire_smoke', p[0], p[1], 0, -rnd(0.5, 1) * U, U, { big: rnd(0.4, 0.7), col: '#2b2420', a: 0.3 }); }
        if (el === 'water') { for (let k = 0; k < 3; k++) { if (Math.random() > 0.7) continue; const sd = Math.random() < 0.5 ? -1 : 1, p = at(ut(), sd * rnd(4, 14) * U); sprP('water', 'water_drop', p[0], p[1], (ux * rnd(1, 4) + nx * sd * rnd(1, 3)) * U, (uy * rnd(1, 4) + ny * sd * rnd(1, 3) - rnd(0.5, 2)) * U, U, { big: rnd(0.5, 1) * hk, g: 0.3, gy: o.S.y, col: Math.random() < 0.55 ? '#e4f5ff' : undefined }); }
          if (Math.random() < 0.5) { const sd = Math.random() < 0.5 ? -1 : 1; sprP('water', 'water_drop', T.x, T.y, (ux * rnd(2, 5) + nx * sd * rnd(0.5, 2.5)) * U, (uy * rnd(2, 5) + ny * sd * rnd(0.5, 2.5) - rnd(0.5, 1.5)) * U, U, { big: rnd(0.5, 0.9) * hk, g: 0.3, gy: o.S.y, col: Math.random() < 0.5 ? '#e4f5ff' : undefined }); }   /* 槍尖往前噴水珠 */
          if (Math.random() < 0.2) { const p = at(ut(), 0); sprP('water', 'water_splash', p[0], p[1], 0, -0.4 * U, U, { big: rnd(0.4, 0.7) * hk, col: '#d8f0ff' }); } }   /* 水：整條槍芒甩水珠＋浪花 */
        if (el === 'thunder') { if (Math.random() < 0.45) { const sd = Math.random() < 0.5 ? -1 : 1, u = rnd(0.1, 1), a = at(u, 0), b = at(Math.min(1.05, u + rnd(-0.08, 0.12)), sd * rnd(18, 44) * U * hk); IMP.push({ k: 'zap', x: 0, y: 0, a, b, t: 0, life: rnd(90, 160), U, el }); }   /* 雷：槍芒往兩側竄出分岔電弧 */
          if (Math.random() < 0.4) { const p = at(ut(), 0); sprP('thunder', 'thunder_spark', p[0], p[1], rnd(-1, 1) * U, rnd(-1, 1) * U, U, { big: rnd(0.4, 0.7), life: rnd(70, 240) }); } }
        if (el === 'ice' && Math.random() < 0.6) { const p = at(ut(), rnd(-12, 12) * U); flake(p[0], p[1], ux * rnd(0.3, 1) * U, -rnd(0.2, 0.7) * U, U, 1); }   /* 冰：沿槍芒冒雪結晶 */
        if (el === 'wind' && Math.random() < 0.7) { const sd = Math.random() < 0.5 ? -1 : 1, p = at(ut(), sd * rnd(4, 20) * U); leaf(p[0], p[1], (ux * rnd(4, 8) + nx * sd * rnd(0.5, 2)) * U, (uy * rnd(4, 8) + ny * sd * rnd(0.5, 2)) * U, U, 1); } }   /* 風：落葉被槍風往槍尖方向帶走 */
      if (fad && Math.random() < 0.35) { const p = at(rnd(0.1, 1), rnd(-8, 8) * U);   /* 收槍消散：水滴落、雪飄落、葉被吹走 */
        if (el === 'water') sprP('water', 'water_drop', p[0], p[1], rnd(-0.3, 0.3) * U, rnd(0.5, 1.5) * U, U, { big: rnd(0.3, 0.5), g: 0.3, gy: o.S.y });
        if (el === 'ice') flake(p[0], p[1], rnd(-0.4, 0.4) * U, rnd(0, 0.4) * U, U, 1);
        if (el === 'wind') leaf(p[0], p[1], ux * rnd(2, 4) * U, uy * rnd(2, 4) * U, U, 1); } }
    function zp(pts, jit) { const out = [pts[0]]; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; for (let k = 1; k <= 3; k++) { const t = k / 3; out.push([a[0] + (b[0] - a[0]) * t + rnd(-jit, jit), a[1] + (b[1] - a[1]) * t + rnd(-jit, jit)]); } } return out; }
    function yDraw(ctx, o) { const m = o.m, t = o.t, U = o.U, el = o.el, ik = EL[el].ink; if (t < 0) return; const T = yTip(o, t), fade = t > m.D + m.hold ? 1 - (t - m.D - m.hold) / (m.life - m.D - m.hold) : 1; if (fade <= 0) return;
      const back = t > m.D + m.hold ? (1 - fade) * 0.85 : 0, sx = o.hx + Math.cos(T.a) * T.L * back, sy = o.hy + Math.sin(T.a) * T.L * back, Ln = Math.hypot(T.x - sx, T.y - sy), th = (m.heavy ? 56 : 30) * U * (0.6 + 0.4 * fade), cMain = rampAt(el, el === 'thunder' ? 0.66 : 0.4), cRing = rampAt(el, el === 'thunder' ? 0.5 : 0.25);
      ctx.save();
      const beam = (col, mode, al, wk, hk) => { const im = tint(IM.yr_beam, 'yr_beam', col); ctx.save(); ctx.translate(T.x, T.y); ctx.rotate(T.a); ctx.globalCompositeOperation = mode; ctx.globalAlpha = al * fade; ctx.drawImage(im, -Ln * 1.05 * wk, -th * hk / 2, Ln * 1.05 * wk, th * hk); ctx.restore(); };
      if (Ln > 4 * U) { beam(ik, 'source-over', 0.6, 1.02, 1.35); beam(cMain, 'lighter', 1, 1, 1); beam('#ffffff', 'lighter', 0.9, 0.85, 0.45); }
      if (m.helix && Ln > 20 * U) { const ux = Math.cos(T.a), uy = Math.sin(T.a), nx = -uy, ny = ux; ctx.lineCap = 'round';   /* r3.538：重擊螺旋紋拿掉，改成沿槍芒往前竄的平行速度線（疾、直） */
        const SL = o.sl || (o.sl = [[-0.95, 0.55, 0], [-0.6, 0.8, 0.3], [-0.3, 0.65, 0.12], [0.3, 0.7, 0.22], [0.62, 0.85, 0.05], [0.92, 0.5, 0.38]]);
        for (const q of SL) { const off = q[0] * th * 0.85, len = Ln * q[1], head = Math.min(1, (t / Math.max(1, m.D)) * 1.25 + q[2] * 0.2), e = Ln * Math.min(1, head), b = Math.max(0, e - len), w = (2.2 + 2.2 * (1 - Math.abs(q[0]))) * U;
          if (e - b < 6 * U) continue; const x0 = sx + ux * b + nx * off, y0 = sy + uy * b + ny * off, x1 = sx + ux * e + nx * off, y1 = sy + uy * e + ny * off;
          for (const [lw, c, aa, mode] of [[w + 2.5 * U, ik, 0.5, 'source-over'], [w, cRing, 0.9, 'source-over'], [w * 0.4, '#ffffff', 0.8, 'lighter']]) {
            ctx.globalCompositeOperation = mode; ctx.globalAlpha = aa * fade; ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x0 + (x1 - x0) * 0.35, y0 + (y1 - y0) * 0.35); ctx.lineTo(x1, y1); ctx.stroke(); } } }
      for (let r = 0; r < m.rings; r++) { const at = [0.02, 0.5][r], tr = t - m.D * at * 0.8 - r * 10; if (tr < 0 || tr > 260) continue; const q = tr / 260, sy2 = 0.45 + 0.55 * eo3(Math.min(1, tr / 110)), al = (1 - q * q) * fade, px = o.hx + Math.cos(o.wa) * m.len * U * at, py = o.hy + Math.sin(o.wa) * m.len * U * at, im = IM.yr_ring, h2 = (m.heavy ? 300 : 160) * U * sy2 * (1 - r * 0.18), w2 = h2 * im.width / im.height * 0.9;
        ctx.save(); ctx.translate(px, py); ctx.rotate(o.wa); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = al * 0.8; ctx.drawImage(tint(im, 'yr_ring', ik), -w2 * 0.56, -h2 * 0.53, w2 * 1.12, h2 * 1.06);
        ctx.globalAlpha = al * 0.9; ctx.drawImage(tint(im, 'yr_ring', cRing), -w2 / 2, -h2 / 2, w2, h2); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = al * 0.7; ctx.drawImage(tint(im, 'yr_ring', '#ffffff'), -w2 * 0.3, -h2 * 0.46, w2 * 0.6, h2 * 0.92);
        if (el === 'thunder') { const pts = [], a0 = rnd(0, TAU), sp = rnd(1.2, 2.4); for (let k = 0; k <= 6; k++) { const aa = a0 + sp * k / 6; pts.push([Math.cos(aa) * w2 * 0.5, Math.sin(aa) * h2 * 0.5]); } const P = zp(pts, 5 * U); ctx.lineJoin = 'round';   /* 音爆環帶電弧跳動 */
          const st = (w, c, a2, mode) => { ctx.globalCompositeOperation = mode; ctx.globalAlpha = a2 * al; ctx.strokeStyle = c; ctx.lineWidth = w * U; ctx.beginPath(); P.forEach((v, i) => i ? ctx.lineTo(v[0], v[1]) : ctx.moveTo(v[0], v[1])); ctx.stroke(); }; st(4.5, '#2a1050', 0.6, 'source-over'); st(2.4, '#b07cff', 1, 'source-over'); st(1, '#ffffff', 1, 'lighter'); }
        ctx.restore(); }
      if (t < m.D + 80) { const q = Math.min(1, t / (m.D + 80)), im = IM.yr_tip, w3 = (m.heavy ? 90 : 64) * U * (1 - q * 0.4), h3 = w3 * im.height / im.width; ctx.save(); ctx.translate(T.x, T.y); ctx.rotate(T.a); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - q; ctx.drawImage(tint(im, 'yr_tip', rampAt(el, 0.2)), -w3 * 0.75, -h3 / 2, w3, h3); ctx.restore(); }
      if (el === 'thunder' && Ln > 30 * U && fade > 0.2) { ctx.lineJoin = 'round'; for (let j = 0; j < (m.heavy ? 4 : 2); j++) { const off = (j % 2 ? -1 : 1) * rnd(10, 22) * U, u0 = rnd(0, 0.5), u1 = u0 + rnd(0.25, 0.5), nx = -Math.sin(T.a), ny = Math.cos(T.a), pts = [];
          for (let k = 0; k <= 4; k++) { const u = u0 + (u1 - u0) * k / 4; pts.push([sx + (T.x - sx) * u + nx * off, sy + (T.y - sy) * u + ny * off]); } const P = zp(pts, 7 * U);
          const st = (w, c, al, mode) => { ctx.globalCompositeOperation = mode; ctx.globalAlpha = al * fade; ctx.strokeStyle = c; ctx.lineWidth = w * U; ctx.beginPath(); P.forEach((v, i) => i ? ctx.lineTo(v[0], v[1]) : ctx.moveTo(v[0], v[1])); ctx.stroke(); };
          st(5, '#2a1050', 0.6, 'source-over'); st(2.6, '#b07cff', 1, 'source-over'); st(1.2, '#ffffff', 1, 'lighter'); } }
      ctx.restore(); if (V2()) yTipFx(ctx, o, T, fade); }
    function flakeP(ctx, R, al) { for (const [w, col, ka] of [[2.8, '140,205,255', 0.35], [1.1, '255,255,255', 0.95]]) { ctx.strokeStyle = 'rgba(' + col + ',' + (al * ka).toFixed(3) + ')'; ctx.lineWidth = Math.max(0.8, w * R / 8); ctx.lineCap = 'round'; ctx.beginPath();
        for (let i = 0; i < 6; i++) { const an = i * PI / 3, cx = Math.cos(an), sy = Math.sin(an); ctx.moveTo(0, 0); ctx.lineTo(cx * R, sy * R); for (const f of [0.45, 0.72]) { const bx = cx * R * f, by = sy * R * f, bl = R * (f < 0.5 ? 0.32 : 0.22); for (const sgn of [-1, 1]) { const a2 = an + sgn * PI / 4; ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(a2) * bl, by + Math.sin(a2) * bl); } } } ctx.stroke(); } }
    function yTipFx(ctx, o, T, fade) { const m = o.m, t = o.t, el = o.el, U = o.U, s = U * 1.9 * (m.heavy ? 1.3 : 1), now = performance.now(), bk = Math.floor(t / 45), hr = i => { const x = Math.sin((bk * 13.1 + i * 7.7 + (o.sd || (o.sd = Math.random() * 100))) * 12.9898) * 43758.5453; return x - Math.floor(x); };   /* v2 長槍：槍尖屬性造型（跟著槍尖刺出，收槍淡出） */
      const grow = Math.min(1, t / Math.max(1, m.D * 0.6)), A = fade * grow; if (A <= 0.01) return; ctx.save(); ctx.translate(T.x, T.y); ctx.rotate(T.a);
      if (el === 'fire') { ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) { const L = (55 + 45 * hr(i)) * s, W = (7 + 6 * hr(i + 9)) * s, oy = (hr(i + 3) - 0.5) * 14 * s, bend = (hr(i + 5) - 0.5) * 18 * s, g = ctx.createLinearGradient(8 * s, 0, -L, 0);   /* 火：彗星火焰槍頭，火舌往後拖、每 45ms 換形 */
          g.addColorStop(0, 'rgba(255,250,215,' + (0.9 * A) + ')'); g.addColorStop(0.25, 'rgba(255,190,60,' + (0.75 * A) + ')'); g.addColorStop(0.6, 'rgba(235,80,20,' + (0.45 * A) + ')'); g.addColorStop(1, 'rgba(120,20,5,0)'); ctx.fillStyle = g;
          ctx.beginPath(); ctx.moveTo(10 * s, 0); ctx.quadraticCurveTo(-L * 0.35, oy - W, -L, oy + bend); ctx.quadraticCurveTo(-L * 0.35, oy + W, 10 * s, 0); ctx.fill(); }
        const rg = ctx.createRadialGradient(0, 0, 0, 0, 0, 16 * s); rg.addColorStop(0, 'rgba(255,255,235,' + A + ')'); rg.addColorStop(1, 'rgba(255,140,30,0)'); ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(0, 0, 16 * s, 0, TAU); ctx.fill(); }
      else if (el === 'water') { ctx.globalCompositeOperation = 'source-over';   /* 水：槍頭裹著往後流的水流（多股、平滑擺動），白色高光流線 */
        for (let i = 0; i < 5; i++) { const ph = now * 0.009 + i * 1.7, L = (50 + 22 * Math.sin(ph * 0.7 + i)) * s, W = (6 + 3 * Math.sin(ph + i * 2.1)) * s, oy = Math.sin(ph * 1.3 + i) * 5 * s, bend = Math.sin(ph * 0.9 + i * 3.3) * 10 * s, g = ctx.createLinearGradient(8 * s, 0, -L, 0);
          g.addColorStop(0, 'rgba(225,245,255,' + (0.85 * A) + ')'); g.addColorStop(0.2, 'rgba(110,185,240,' + (0.7 * A) + ')'); g.addColorStop(0.65, 'rgba(40,110,190,' + (0.4 * A) + ')'); g.addColorStop(1, 'rgba(30,80,160,0)'); ctx.fillStyle = g;
          ctx.beginPath(); ctx.moveTo(9 * s, 0); ctx.quadraticCurveTo(-L * 0.4, oy - W, -L, oy + bend); ctx.quadraticCurveTo(-L * 0.4, oy + W, 9 * s, 0); ctx.fill(); }
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.8 * A) + ')'; ctx.lineCap = 'round'; for (let i = 0; i < 2; i++) { const ph = now * 0.011 + i * 2.4; ctx.lineWidth = 1.3 * s; ctx.beginPath(); ctx.moveTo(4 * s, (i ? 2 : -2) * s); ctx.quadraticCurveTo(-20 * s, (i ? 6 : -6) * s + Math.sin(ph) * 3 * s, -(38 + 10 * Math.sin(ph * 0.8)) * s, (i ? 4 : -4) * s + Math.sin(ph * 1.4) * 5 * s); ctx.stroke(); } }
      else if (el === 'thunder') { ctx.globalCompositeOperation = 'lighter'; const r = (13 + 4 * hr(1)) * s, rg = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.8); rg.addColorStop(0, 'rgba(255,255,255,' + A + ')'); rg.addColorStop(0.35, 'rgba(200,160,255,' + (0.85 * A) + ')'); rg.addColorStop(1, 'rgba(110,40,200,0)'); ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(0, 0, r * 1.8, 0, TAU); ctx.fill();   /* 雷：槍尖電球＋往前竄出的分岔電弧 */
        for (let i = 0; i < 3; i++) { const a = (hr(i) - 0.5) * 1.1, L = (40 + 40 * hr(i + 4)) * s; for (const [w, col] of [[3.2, '157,78,221'], [1.3, '245,240,255']]) { ctx.strokeStyle = 'rgba(' + col + ',' + A + ')'; ctx.lineWidth = w * s; ctx.beginPath(); ctx.moveTo(0, 0); for (let k = 1; k <= 5; k++) { const q = k / 5; ctx.lineTo(Math.cos(a) * L * q + (hr(i * 7 + k) - 0.5) * 10 * s, Math.sin(a) * L * q + (hr(i * 5 + k + 20) - 0.5) * 12 * s); } ctx.stroke(); } } }
      else if (el === 'ice') { ctx.globalCompositeOperation = 'lighter'; const rg = ctx.createRadialGradient(0, 0, 0, 0, 0, 26 * s); rg.addColorStop(0, 'rgba(225,245,255,' + (0.7 * A) + ')'); rg.addColorStop(1, 'rgba(120,190,255,0)'); ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(0, 0, 26 * s, 0, TAU); ctx.fill();   /* 冰：槍尖大雪結晶旋轉 */
        ctx.save(); ctx.rotate(now * 0.004 - T.a); flakeP(ctx, 20 * s, A); ctx.restore(); }
      else if (el === 'wind') { ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; for (let i = 0; i < 3; i++) { const ph = ((now * 0.004 + i / 3) % 1), d = (6 + ph * 40) * s, al = A * (1 - ph) * 0.9; ctx.strokeStyle = 'rgba(215,250,220,' + al + ')'; ctx.lineWidth = (3.2 - ph * 2) * s; ctx.beginPath(); ctx.arc(-10 * s + d, 0, (14 + ph * 22) * s, -1.05, 1.05); ctx.stroke(); } }   /* 風：槍尖前方一圈圈往前推的弧形風壓 */
      else { ctx.globalCompositeOperation = 'source-over'; const g = ctx.createLinearGradient(10 * s, 0, -60 * s, 0); g.addColorStop(0, 'rgba(30,26,22,' + (0.85 * A) + ')'); g.addColorStop(1, 'rgba(30,26,22,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(12 * s, 0); ctx.quadraticCurveTo(-20 * s, -9 * s, -60 * s, (hr(1) - 0.5) * 8 * s); ctx.quadraticCurveTo(-20 * s, 9 * s, 12 * s, 0); ctx.fill(); }   /* 墨：墨色槍尖 */
      ctx.restore(); }
    let curY = null, YV = [], EMT = [];
    /* v2 屬性發射器：旋風（跟著主角繞圈）／地裂（沿地面往上冒），取代薙刀旋渦、秘傳地裂沿線的屬性效果 */
    function elDot(el, px, py, U) { const vx = rnd(-1.5, 1.5) * U, vy = -rnd(0.5, 2) * U;
      if (el === 'fire') sprP('fire', 'fire_flame', px, py, vx, vy, U, { big: rnd(0.5, 0.9), life: rnd(240, 380) });
      else if (el === 'water') sprP('water', 'water_drop', px, py, vx, vy, U, { big: rnd(0.5, 1), g: 0.3, gy: py + 60 * U, col: Math.random() < 0.5 ? '#e4f5ff' : undefined });
      else if (el === 'thunder') sprP('thunder', 'thunder_spark', px, py, vx, vy, U, { big: rnd(0.4, 0.7), life: rnd(70, 240) });
      else if (el === 'ice') flake(px, py, vx * 0.5, vy * 0.5, U, 1);
      else if (el === 'wind') leaf(px, py, vx * 1.5, vy, U, 1);
      else sprP('wind', 'wind_dust', px, py, vx, vy, U, { big: 0.5, col: '#5a5048' }); }
    function emAdd(o) { if (!V2() || !ready() || EMT.length > 10) return; EMT.push(Object.assign({ t: 0, el: curEl(), life: 800, R: 1.5 }, o)); ensureDrv(); }
    function emStep(o, dms) { const H = G.H, x0 = o.pos ? o.pos[0] : o.follow ? H.x : o.x, y0 = o.pos ? o.pos[1] : o.follow ? H.y : o.y, U = uAt(y0), k = KY(y0), el = o.el, n = dms / 16.7, fade = Math.min(1, (o.life - o.t) / 200);
      for (let i = 0; i < (o.mode === 'vortex' ? 4 : 2); i++) { if (Math.random() > 0.55 * n * fade) continue;
        if (o.mode === 'vortex') { const an = rnd(0, TAU), rr = o.R * k * rnd(0.55, 1), px = x0 + Math.cos(an) * rr, py = y0 - rnd(0.1, 1.4) * k * 0.8 + Math.sin(an) * rr * 0.3, tx = -Math.sin(an), ty = Math.cos(an) * 0.3, sp = rnd(2, 4) * U;
          if (el === 'fire') sprP('fire', 'fire_flame', px, py, tx * sp, ty * sp - rnd(1, 2) * U, U, { big: rnd(0.9, 1.5), life: rnd(300, 480) });
          else if (el === 'water') sprP('water', 'water_drop', px, py, tx * sp, ty * sp - rnd(1, 2.5) * U, U, { big: rnd(0.5, 1), g: 0.25, gy: y0, col: Math.random() < 0.5 ? '#e4f5ff' : undefined });
          else if (el === 'thunder') { if (Math.random() < 0.5) IMP.push({ k: 'zap', x: 0, y: 0, a: [px, py], b: [px + tx * rnd(20, 40) * U, py + ty * rnd(20, 40) * U - rnd(-10, 10) * U], t: 0, life: rnd(90, 150), U, el }); else sprP('thunder', 'thunder_spark', px, py, tx * sp, ty * sp, U, { big: rnd(0.4, 0.7), life: rnd(70, 240) }); }
          else if (el === 'ice') flake(px, py, tx * sp * 0.6, ty * sp * 0.6 - 0.5 * U, U, 1);
          else if (el === 'wind') leaf(px, py, tx * sp * 1.5, ty * sp * 1.5 - 0.8 * U, U, 1);
          else sprP('wind', 'wind_dust', px, py, tx * sp, ty * sp, U, { big: 0.5, col: '#5a5048' }); }
        else { const px = x0 + rnd(-1, 1) * o.R * k * 0.6, py = y0 + rnd(-0.12, 0.12) * k;
          if (el === 'fire') sprP('fire', 'fire_flame', px, py, rnd(-0.4, 0.4) * U, -rnd(1.5, 3) * U, U, { big: rnd(0.5, 0.9), life: rnd(260, 420) });
          else if (el === 'water') sprP('water', 'water_drop', px, py, rnd(-1, 1) * U, -rnd(2, 4.5) * U, U, { big: rnd(0.5, 1), g: 0.3, gy: py, col: Math.random() < 0.5 ? '#e4f5ff' : undefined });
          else if (el === 'thunder') { if (Math.random() < 0.4) { const a = rnd(-PI, 0); IMP.push({ k: 'zap', x: 0, y: 0, a: [px, py], b: [px + Math.cos(a) * rnd(16, 36) * U, py + Math.sin(a) * rnd(16, 36) * U], t: 0, life: rnd(90, 150), U, el, gnd: 1 }); } else sprP('thunder', 'thunder_spark', px, py, rnd(-1, 1) * U, -rnd(0.5, 2) * U, U, { big: rnd(0.4, 0.7), life: rnd(70, 240) }); }
          else if (el === 'ice') flake(px, py - 6 * U, rnd(-0.4, 0.4) * U, -rnd(0.4, 1.2) * U, U, 1);
          else if (el === 'wind') leaf(px, py, rnd(-2, 2) * U, -rnd(2, 4) * U, U, 1);
          else sprP('wind', 'wind_dust', px, py, rnd(-1, 1) * U, -rnd(0.3, 1) * U, U, { big: 0.6, col: '#5a5048' }); } } }
    /* v2 月牙劍氣：舊的實心月牙改成跟著飛的屬性刀光 */
    let FM = [], FRN = 0;
    function moonFly(x, y, R, f, al, k) { const now = FRN; let m = FM.find(z => now - z.last <= 3 && Math.abs(z.x - x) < R * 3 && z.f === f);
      if (!m) { const sl = freeSlash({ x, y: y + 0.55 * k, f, a0: -1.25, a1: 1.25, r: R / k * 1.05, w: 0.32, cy: 0.55, sq: 0.9, dur: 2, life: 24, tier: 2, lv: 'hiden' }); if (!sl) return; sl.d.hold = 4000; sl.d.life = sl.d.D + sl.d.hold + 260; m = { sl, x, f, last: now, x0: x, sx0: sl.S.x }; FM.push(m); }
      m.last = now; m.sl.S.x = m.sx0 + (x - m.x0); m.x = x; }
    function fmStep() { const now = FRN; for (const m of FM) if (now - m.last > 4 && !m.end) { m.end = 1; const d = m.sl.d; m.sl.t = Math.max(m.sl.t, d.D + d.hold); } FM = FM.filter(m => !m.end || m.sl.t < m.sl.d.life); }
    { const KF = G.KF;
      const mo0 = KF.moonShape; if (mo0) KF.moonShape = function (ctx, x, y, R, f, al, k) { if (V2() && ready() && al > 0.05) { try { moonFly(x, y, R, f, al, k); return; } catch (e) { console.warn('slashfx moon', e); } } return mo0.apply(this, arguments); };
      const ck0 = KF.crack; if (ck0) KF.crack = function (x, y, r, life) { const out = ck0.apply(this, arguments); try { const A = G.H && G.H.act; if (V2() && A && A.mvx && A.mvx.hd) emAdd({ mode: 'crack', x, y, R: Math.max(0.5, r || 1), life: Math.min(1400, (life || 40) * 16.7 * 0.6) }); } catch (e) { } return out; };   /* 秘傳地裂沿線冒屬性效果 */
      const lv0 = KF.leaves; if (lv0) KF.leaves = function (x, y, z, n) { try { const A = G.H && G.H.act; if (V2() && ready() && wid() === 'naginata' && A && curEl() !== 'wind') { emAdd({ mode: 'crack', x, y, R: 0.8, life: 300 }); return; } } catch (e) { } return lv0.apply(this, arguments); }; }   /* 薙刀：非風屬性時葉片換成該屬性粒子 */
    function yvAdd(x, y, dx, dy, L, Dms, holdms, big) { if (!V2() || !ready() || wid() !== 'yari' || YV.length > 12) return; const U = uAt(y), el = curEl(); YV.push({ m: { D: Dms, hold: holdms, life: Dms + holdms + 160, heavy: big > 1.3, len: L / U }, hx: x, hy: y, wa: Math.atan2(dy, dx), S: { x, y, f: dx >= 0 ? 1 : -1, u: U }, U, el, t: 0 }); ensureDrv(); }
    const hdOn = () => { const A = G.H && G.H.act; return !!(A && A.mvx && A.mvx.hd); };
    { const th0 = G.VX && G.VX.thrust; if (th0) G.VX.thrust = function (o) { const r = th0.apply(this, arguments); try { if (o && hdOn()) { const k = KY(o.y), cy = o.cy === undefined ? 0.55 : o.cy, f = o.face || 1, a = o.ang || 0; yvAdd(o.x, o.y - cy * k, f * Math.cos(a), Math.sin(a), (o.len || 1.6) * k, (o.ext || 3) * 16.7, Math.max(60, ((o.life || 12) - (o.ext || 3)) * 16.7 * 0.6), o.big || 1); } } catch (e) { } return r; }; }   /* v2：秘傳的突刺也套屬性槍尖與粒子 */
    function yHit(e, z) { const o = curY, m = o.m, U = o.U, f = o.S.f, k = KY(e.y), el = o.el, E = EFX[el], burst = !!m.heavy, ang = o.wa;
      const x = e.x - f * 25 * U, y = Math.min(e.y - 50 * U, Math.max(e.y - 220 * U, o.hy + Math.tan(ang) * (x - o.hx))), bx = e.x + f * 45 * U, by = y + Math.tan(ang) * f * 70 * U, M = new Set(m.hm);
      IMP.push({ k: 'star', x, y, t: 0, life: burst ? 170 : 110, s: burst ? 1.15 : 0.7, rot: rnd(0, PI), U, el }); if (V2()) v2Burst(el, x, y, U, f, burst ? 1.1 : 0.7);
      IMP.push({ k: 'spr', img: 'yr_pierce', x: bx, y: by, t: 0, life: burst ? 260 : 190, rot: ang, s: burst ? 0.42 : 0.3, sx0: 0.35, sx1: 1.2, mode: 'lighter', col: null, ink: true, drift: 1.5, U, el });   /* 從敵人背後穿出 */
      if (M.has('lines')) for (let j = 0; j < 2; j++) IMP.push({ k: 'spr', img: 'fx_lines', x: bx + f * (30 + j * 20) * U, y: by + rnd(-14, 14) * U, t: -j * 15, life: 170, rot: ang, s: rnd(0.45, 0.6), sx0: 0.4, sx1: 1.3, mode: 'lighter', col: null, drift: 2.2, U, el });
      if (M.has('ink')) IMP.push({ k: 'spr', img: 'fx_soft', x: bx, y: by, t: 0, life: 420, rot: rnd(0, TAU), s: 0.36, grow: 0.5, mode: 'source-over', col: 'INK', a: 0.5, U, el });
      if (burst) { IMP.push({ k: 'spr', img: 'yr_pierce', x: bx + f * 30 * U, y: by, t: 40, life: 300, rot: ang, s: 0.5, sx0: 0.5, sx1: 1.3, mode: 'source-over', col: 'INK', a: 0.9, U, el });
        for (let j = 0; j < 14; j++) { const a2 = ang + rnd(-0.55, 0.55); PT.push({ inkD: 1, x: bx, y: by, vx: Math.cos(a2) * rnd(4, 11) * U, vy: (Math.sin(a2) * rnd(3, 8) - rnd(0.5, 2)) * U, g: 0.22, U, t: 0, life: rnd(400, 650), r: rnd(1.5, 5), rot: 0, vr: 0, el, key: '' }); }
        G.KF.use('lance', () => { G.KF.crack(e.x, e.y + 2 * U, 0.6, 50); G.KF.rocks(e.x, e.y, 5, 1); }); if (G.CAM && G.CAM.vis) G.CAM.vis *= 0.975; }
      if (m.k === 'press') G.KF.use('lance', () => { G.KF.crack(e.x - f * 20 * U, e.y + 2 * U, 0.45, 45); G.KF.rocks(e.x, e.y, 4, 0.8); });
      if (E) { const sprA = m.k === 'lift' ? -PI / 2 + 0.3 * f : m.k === 'press' ? PI / 2 - 0.2 * f : ang, n = el === 'ice' ? (burst ? 9 : 4) : burst ? 16 : 8;
        if (E.crys) { IMP.push({ k: 'crys', x: bx, y: by, t: 0, life: burst ? 240 : 170, s: burst ? 1.0 : 0.65, rot: sprA, seed: Math.random() * 1e3, U, el }); for (let j = 0; j < 3; j++) frost(bx + rnd(-20, 20) * U, by + rnd(-15, 15) * U, rnd(-0.5, 0.5) * U, rnd(-0.3, 0.1) * U, U, 1); }
        if (E.big) sprP(el, E.big, bx, by, 0, 0, U, { big: el === 'thunder' ? 0.8 : 1.1, life: 240 });
        for (let j = 0; j < n; j++) { const key = E.hit[j % E.hit.length], a = sprA + rnd(-0.6, 0.6), sp = rnd(5, burst ? 12 : 9) * U; sprP(el, key, bx, by, Math.cos(a) * sp, Math.sin(a) * sp - rnd(1, 3) * U, U, { big: rnd(1, 1.3), gy: e.y }); } }
      elHit(el, bx, by, U, burst); if (burst) elSlam(el, e.x, e.y, U);
      const W = WPN.yari, si = Math.min(3, m.si); G.hitstop = Math.max(G.hitstop || 0, W.stop[si]); if (W.shake[si]) SC.shake = Math.max(SC.shake || 0, W.shake[si]);
      ensureDrv(); return true; }

    /* ---------- 和弓／鐵砲普攻（試看頁 v33，Gemini 三連擊）：底層墨＋上層亮芯；屬性勾玉共鳴＝換箭種／彈種 ---------- */
    const RNG = { yumi: 1, teppo: 1 }, isRng = () => !!RNG[wid()], rSeg = n => n === 'normal_1' ? 0 : n === 'normal_2' ? 1 : 2;
    const coreC = el => el === 'none' ? '#fff6dc' : rampAt(el, 0.3), glowC = el => el === 'none' ? '#ffe2a0' : rampAt(el, 0.55);
    let TMR = [], PSTOP = 0, NOIMP = null; const pY = p => p.y - (p.z !== undefined ? p.z : p.h || 0) - (p.arc || 0);
    function RS(img, x, y, U, f, el, o) { const r = Object.assign({ k: 'rs', img, x, y, t: 0, rot: 0, s: 0.5, life: 200, U, el, fx: f }, o); if (r.mode !== 'source-over' && r.ink === undefined) r.ink = 0.45; IMP.push(r); ensureDrv(); }
    const mzl = () => G.WPN.muzzle && G.WPN.muzzle(), uAt = y => KY(y) * 0.9 / 230;
    function rCharge(A) { const H = G.H, f = H.face || 1, U = uAt(H.y), el = curEl(), si = rSeg(A.name), m = mzl() || [H.x + f * 80 * U, H.y - 160 * U];
      if (wid() === 'yumi') { const big = si === 2; RS('ym_A1', m[0] - f * 10 * U, m[1], U, f, el, { life: big ? 300 : 170, s: big ? 0.45 : 0.28, grow: -0.6, spin: -0.012, col: big ? glowC(el) : '#ffffff', a: 0.7, fi: 0.3 });   /* 聚氣氣旋 */
        if (big) RS('ym_C2', m[0], m[1], U, f, el, { t: -120, life: 220, s: 0.32, sx0: 0.4, sx1: 1.3, rot: PI / 2, col: '#ffffff', a: 0.7 }); }
      else RS('tp_A1', m[0] - f * 60 * U, m[1] + 6 * U, U, f, el, { t: -100, life: 90, s: 0.18, col: '#ffe9b0', a: 1 }); }   /* 火門點火 */
    function rFireFx(A, ps) { const H = G.H, f = H.face || 1, U = uAt(H.y), el = curEl(), si = rSeg(A.name), m = mzl() || [H.x + f * 80 * U, H.y - 160 * U], X = (dx) => m[0] + f * dx * U;
      if (wid() === 'yumi') { RS('ym_C2', X(6), m[1], U, f, el, { life: si === 2 ? 260 : 150, s: si === 2 ? 0.34 : 0.18, sx0: 0.5, sx1: si === 2 ? 1.6 : 1.1, rot: PI / 2, mode: 'source-over', col: '#ffffff', a: 0.75 });   /* 弓弦音爆環 */
        if (si === 2) { RS('ym_E1', H.x + f * 10 * U, H.y + 2 * U, U, f, el, { life: 380, s: 0.5, sx0: 0.6, sx1: 1.3, sy: 0.6, col: '#ffffff', a: 0.6 }); SC.shake = Math.max(SC.shake || 0, 2); } }   /* 腳下微型衝擊環 */
      else { RS('tp_A2', X(30), m[1] - 4 * U, U, f, el, { life: si === 2 ? 900 : 600, s: si === 2 ? 0.42 : 0.26, grow: 0.7, rise: 18, mode: 'source-over', col: '#5a5550', a: 0.55, fi: 0.15 });   /* 團狀硝煙（壓暗） */
        RS('tp_A3', X(34), m[1], U, f, el, { life: 160, s: si === 2 ? 0.36 : 0.22, sx0: 0.5, sx1: 1.25, ax: 0.65, col: '#ffffff', a: 0.8 });   /* 槍口氣壓環 */
        RS('tp_E2', H.x - f * 70 * U, H.y - 10 * U, U, f, el, { life: 600, s: si === 2 ? 0.55 : 0.35, grow: 0.5, sy: 0.7, fl: 1, mode: 'source-over', col: '#a89878', a: 0.6, rise: 6 });   /* 後座塵浪 */
        if (si === 0) { RS('tp_B1', X(6), m[1], U, f, el, { life: 60, s: 0.32, col: '#ffffff', a: 1, fi: 0.01 }); RS('tp_B1', X(6), m[1], U, f, el, { life: 90, s: 0.5, col: glowC(el), a: 0.6, fi: 0.01 }); }   /* 十字槍口閃光 */
        else if (si === 1) { for (const [dl, dy] of [[0, -6], [85, 6]]) RS('tp_C2', X(18), m[1] + dy * U, U, f, el, { t: -dl, life: 90, s: 0.3, ax: 0.1, col: '#fff0c8', a: 1, fi: 0.01 }); }   /* 雙連發鋸齒爆焰 */
        else { RS('tp_D1', X(10), m[1], U, f, el, { life: 110, s: 0.24, col: '#ffffff', a: 0.75, fi: 0.01 }); RS('tp_D1', X(10), m[1], U, f, el, { life: 150, s: 0.4, col: glowC(el), a: 0.5, fi: 0.01 });   /* 巨型槍口星芒 */
          RS('tp_D2', X(8), m[1], U, f, el, { life: 420, s: 0.55, sx0: 0.4, sx1: 1.2, ax: 0, col: glowC(el), a: 0.6, ink: 0.4, fp: 1.6 }); RS('tp_E1', X(90), m[1] + 10 * U, U, f, el, { t: -220, life: 1400, s: 0.55, grow: 0.5, rise: 14, mode: 'source-over', col: '#4a4642', a: 0.5, fi: 0.2 });
          PSTOP = Math.max(PSTOP, 5); SC.shake = Math.max(SC.shake || 0, 5); } }
      for (const p of ps) { p.sxr = { rng: wid(), si, el, x0: p.x, U, f }; } }
    /* 命中：小／中／大三級；大＝敵人背後貫穿噴射錐＋散落火花＋碎石 */
    function v2Burst(el, x, y, U, f, k) {   /* v2 弓／鐵炮命中：打擊點炸出該屬性的新效果（k＝強度 1／1.6） */
      const n = c => Math.round(c * k), out = (s0, s1) => { const a = rnd(-PI, PI), sp = rnd(s0, s1) * U; return [Math.cos(a) * sp + f * rnd(0.5, 2) * U, Math.sin(a) * sp]; };
      if (el === 'fire') { IMP.push({ k: 'fburst', x, y, t: 0, life: 300, U, s: k, rot: rnd(0, TAU), sd: rnd(0, 100) });   /* 放射狀火焰炸開 */
        for (let j = 0; j < n(8); j++) { const v = out(1.5, 4); sprP('fire', 'fire_flame', x, y, v[0], v[1] - rnd(0.5, 1.5) * U, U, { big: rnd(0.9, 1.4) * k, life: rnd(260, 420) }); } for (let j = 0; j < n(8); j++) { const v = out(2, 6); sprP('fire', 'fire_ember', x, y, v[0], v[1] - 1.5 * U, U, { big: rnd(0.2, 0.35), g: 0.15, life: rnd(300, 500) }); } for (let j = 0; j < n(2); j++) sprP('fire', 'fire_smoke', x, y - 8 * U, rnd(-0.4, 0.4) * U, -rnd(0.6, 1.2) * U, U, { big: rnd(0.5, 0.8), col: '#2b2420', a: 0.32 }); }
      else if (el === 'water') { sprP('water', 'water_splash', x, y, 0, -0.4 * U, U, { big: 0.7 * k, col: '#d8f0ff' }); for (let j = 0; j < n(12); j++) { const v = out(2, 6); sprP('water', 'water_drop', x, y, v[0], v[1] - 2 * U, U, { big: rnd(0.5, 1), g: 0.3, gy: y + 40 * U, col: Math.random() < 0.55 ? '#e4f5ff' : undefined }); } }
      else if (el === 'thunder') { for (let j = 0; j < n(4); j++) { const a = rnd(-PI, PI), L = rnd(24, 50) * U * k; IMP.push({ k: 'zap', x: 0, y: 0, a: [x, y], b: [x + Math.cos(a) * L, y + Math.sin(a) * L], t: 0, life: rnd(100, 170), U, el }); } for (let j = 0; j < n(6); j++) { const v = out(1, 4); sprP('thunder', 'thunder_spark', x, y, v[0], v[1], U, { big: rnd(0.4, 0.7), life: rnd(70, 240) }); } }
      else if (el === 'ice') { for (let j = 0; j < n(7); j++) { const v = out(1, 3); flake(x, y, v[0], v[1] - 0.8 * U, U, 1, j === 0); } frost(x, y, 0, 0, U, k); }
      else if (el === 'wind') { for (let j = 0; j < n(8); j++) { const v = out(2, 6); leaf(x, y, v[0] + f * 2 * U, v[1] - 1.5 * U, U, 1); } }
      else { for (let j = 0; j < n(6); j++) { const v = out(1, 4); sprP('wind', 'wind_dust', x, y, v[0], v[1], U, { big: 0.5, col: '#5a5048' }); } } }
    function rHit(e, p) { const R = p.sxr, U = R.U, f = R.f, el = R.el, yumi = R.rng === 'yumi', big = R.si === 2, mid = R.si === 1, x = p.x, y = pY(p), E = EFX[el];
      if (V2()) v2Burst(el, e.x - f * 6 * U, y, U, f, big ? 2 : mid ? 1.5 : 1.25);
      if (yumi) { if (big) { RS('ym_C3', x, y, U, f, el, { life: 280, s: 0.48, col: glowC(el), a: 0.75, fi: 0.04 }); RS('ym_C3', x, y, U, f, el, { life: 220, s: 0.3, col: '#ffffff', a: 0.7, fi: 0.04 });
          RS('ym_D2', x + f * 30 * U, y, U, f, el, { t: -20, life: 380, s: 0.6, sx0: 0.5, sx1: 1.2, ax: 0, mode: 'source-over', col: 'INK', a: 0.85 }); RS('ym_D3', x + f * 60 * U, y, U, f, el, { life: 700, s: 0.45, grow: 0.6, col: glowC(el), a: 0.6 });
          RS('ym_E3', x + f * 20 * U, e.y - 30 * U, U, f, el, { t: -60, life: 600, s: 0.4, grow: 0.4, mode: 'source-over', col: '#4a3e30', a: 0.8 }); PSTOP = Math.max(PSTOP, 5); SC.shake = Math.max(SC.shake || 0, 4); }
        else if (mid) { RS('ym_C3', x, y, U, f, el, { life: 220, s: 0.42, col: '#ffffff', a: 0.95 }); for (let j = 0; j < 6; j++) sprP(el === 'none' ? 'fire' : el, 'fire_ember', x, y, f * rnd(-3, 5) * U, rnd(-4, 1) * U, U, { big: rnd(0.2, 0.35), g: 0.2, life: rnd(260, 420) }); PSTOP = Math.max(PSTOP, 2); }
        else { RS('ym_B3', x, y, U, f, el, { life: 160, s: 0.45, rot: rnd(0, PI), col: '#ffffff', a: 1 }); PSTOP = Math.max(PSTOP, 2); } }
      else { if (big) { RS('tp_D1', x, y, U, f, el, { life: 180, s: 0.26, col: glowC(el), a: 0.75, fi: 0.02 }); RS('tp_D3', x + f * 30 * U, y, U, f, el, { t: -10, life: 420, s: 0.65, sx0: 0.5, sx1: 1.2, ax: 0, mode: 'source-over', col: 'INK', a: 0.9 }); RS('tp_D3', x + f * 30 * U, y, U, f, el, { t: -10, life: 300, s: 0.6, sx0: 0.5, sx1: 1.15, ax: 0, col: glowC(el), a: 0.6 });   /* 破甲貫穿噴射錐 */
          RS('tp_E3', x + f * 10 * U, e.y - 30 * U, U, f, el, { t: -40, life: 560, s: 0.4, grow: 0.4, mode: 'source-over', col: '#3a3028', a: 0.85 }); G.KF.use('ember', () => G.KF.rocks(e.x, e.y, 4, 0.9)); SC.shake = Math.max(SC.shake || 0, 4); }
        else { RS('tp_B3', x, y, U, f, el, { life: 150, s: mid ? 0.36 : 0.3, rot: rnd(0, PI), col: '#ffffff', a: 1 }); if (Math.random() < 0.35) RS('tp_E3', x, e.y - 20 * U, U, f, el, { life: 380, s: 0.22, mode: 'source-over', col: '#3a3028', a: 0.7 }); PSTOP = Math.max(PSTOP, mid ? 2 : 2); } }
      if (el !== 'none' && E) { elHit(el, x, y, U, big); for (let j = 0; j < (big ? 14 : 6); j++) { const a = (f > 0 ? 0 : PI) + rnd(-0.8, 0.8), sp = rnd(3, big ? 10 : 7) * U; sprP(el, E.hit[j % E.hit.length], x, y, Math.cos(a) * sp, Math.sin(a) * sp - rnd(0.5, 2) * U, U, { big: rnd(0.7, 1.2), gy: e.y }); } }
      ensureDrv(); }
    /* 飛行中：沿途屬性粒子、鐵砲連發的餘燼與墨點、和弓連珠的殘影 */
    function rTrail(p) { const R = p.sxr, U = R.U, f = R.f, el = R.el, x = p.x, y = pY(p);
      if (R.rng === 'teppo' && R.si === 1) { if (Math.random() < 0.5) { const fl = Math.random() < 0.6, L = INK_R[fl ? 'fleck' : 'drop'], r = L[Math.floor(Math.random() * L.length)]; inkPush({ r, x: x - f * rnd(10, 60) * U, y: y + rnd(-6, 6) * U, vx: rnd(-1, 1) * U, vy: rnd(-1.5, 1.5) * U, fl, s: rnd(5, 10) / Math.max(r[2], r[3]) * U, t: 0, life: rnd(150, 300), el, U }); }
        if (Math.random() < 0.35) sprP(el === 'none' ? 'fire' : el, 'fire_ember', x - f * rnd(0, 40) * U, y, rnd(-1, 1) * U, rnd(-1.5, 0.5) * U, U, { big: rnd(0.25, 0.45), life: rnd(160, 260) }); }
      if (R.rng === 'yumi' && R.sub && Math.random() < 0.6) RS('ym_D1', x - f * 60 * U, y, U, f, el, { life: 140, s: 0.3, sx0: 1, sx1: 0.4, sy: 0.35, ax: 0.6, col: '#ffffff', a: 0.55 });
      if (el !== 'none' && Math.random() < 0.5) { const E = EFX[el]; if (E && E.spray.length) sprP(el, E.spray[Math.floor(Math.random() * E.spray.length)], x - f * rnd(0, 50) * U, y + rnd(-5, 5) * U, -f * rnd(1, 3) * U, rnd(-1, 1) * U, U, { big: rnd(0.3, 0.55), life: rnd(160, 300) }); } }
    /* 箭氣／彈道：底層墨＋屬性外暈＋亮芯；和弓箭頭套破風尖錐 */
    function drawShot(p, c) { const R = p.sxr, U = R.U, f = Math.sign(p.vx) || R.f, el = R.el, yumi = R.rng === 'yumi', big = R.si === 2, mid = R.si === 1, x = p.x, y = pY(p);
      const L = Math.min(Math.abs(x - R.x0), (yumi ? (big ? 680 : mid ? 480 : 420) : (big ? 420 : 300)) * U), img = yumi ? (big || mid ? 'ym_C1' : 'ym_B1') : (mid ? 'tp_C1' : 'tp_B2'), im0 = IM[img]; if (!im0 || L < 4) return;
      const th = (yumi ? (big ? 44 : mid ? 30 : 20) : (big ? 38 : mid ? 24 : 12)) * U;
      c.save(); c.translate(x, y); c.scale(f, 1); c.rotate(Math.atan2(p.vy || 0, Math.abs(p.vx) || 1));   /* r3.535：斜射時箭／彈跟著飛行方向轉 */
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.55; c.drawImage(tint(im0, img, EL[el].ink), -L * 1.03, -th * 0.62, L * 1.06, th * 1.24);
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.75; c.drawImage(tint(im0, img, glowC(el)), -L, -th * 0.55, L, th * 1.1); c.globalAlpha = 1; c.drawImage(tint(im0, img, coreC(el)), -L * 0.9, -th * 0.3, L * 0.9, th * 0.6);
      if (yumi) { const cn = IM.ym_B2, tt = clk() * MS, cs = (big ? 0.55 : mid ? 0.42 : 0.34) * (0.92 + 0.08 * Math.sin(tt * 0.08)) * U; c.scale(-1, 1); c.rotate(Math.sin(tt * 0.05) * 0.06);
        c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.5; c.drawImage(tint(cn, 'ym_B2', EL[el].ink), -cn.width * cs * 0.17, -cn.height * cs * 0.53, cn.width * cs * 1.04, cn.height * cs * 1.06);
        c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.95; c.drawImage(tint(cn, 'ym_B2', coreC(el)), -cn.width * cs * 0.15, -cn.height * cs / 2, cn.width * cs, cn.height * cs); }
      c.restore(); }
    const kp0 = G.KF.pierce; if (kp0) G.KF.pierce = function () { if (isRng() && normAct() && ready()) return; return kp0.apply(this, arguments); };   /* 和弓普攻：舊的金光貫穿改由新命中效果取代 */
    /* 普攻時間軸（85 MV2.N）改寫：照 Gemini——和弓第 2 段三箭（傷害 0.5／0.25／0.25，間隔 4 格），鐵砲第 2 段雙發（各 0.6，間隔 5 格）、第 3 段單發貫穿整排 */
    const atF = c => { const e = c.a.ev0 && c.a.ev0[0]; return e ? e.at : 8; }, dmF = c => { const e = c.a.ev0 && c.a.ev0[0]; return e && e.damage ? e.damage / 16 : 1; };
    function rShot(c, kind, o, si, dz, sub) { let ln = 0; if (!o.home && o.ang) { ln = Math.sin(o.ang); o = Object.assign({}, o, { ang: 0 }); }   /* r3.535：不斜射（追蹤箭除外）：有角度的改成平行錯開 */ const p = c.shoot(kind, Object.assign({}, o, { onHit: (e, p2, c2) => { const r0 = o.onHit ? o.onHit(e, p2, c2) : undefined; if (r0 === false) return false; if (p2.sxr && ready()) { NOIMP = e; try { rHit(e, p2); } catch (err) { console.warn('slashfx rhit', err); } } } }));
      if (p && ln) { const kk = KY(G.H.y), ny = p.y + ln * kk * 1.1, nx = p.x + c.f * Math.abs(ln) * kk * 0.6; if (SC.walkable(nx, ny)) { p.y = ny; p.x = nx; } } if (p && ready()) { const H = G.H, U = uAt(H.y); p.sxr = { rng: wid(), si, el: curEl(), x0: p.x, U, f: c.f, sub }; p.k = 'sx'; p.trail = 0; if (dz) p.z += dz * U; ensureDrv(); } return p; }
    /* r3.534：任意位置的鐵砲槍口效果／子彈（奧義幻影、鐵砲兵、大砲共用，與主角普攻同一套） */
    function gFire(x, y, f, si) { if (!ready()) return; const U = uAt(y), el = curEl(), X = dx => x + f * dx * U;
      RS('tp_A2', X(30), y - 4 * U, U, f, el, { life: si === 2 ? 900 : 600, s: si === 2 ? 0.42 : 0.26, grow: 0.7, rise: 18, mode: 'source-over', col: '#5a5550', a: 0.55, fi: 0.15 });
      RS('tp_A3', X(34), y, U, f, el, { life: 160, s: si === 2 ? 0.36 : 0.22, sx0: 0.5, sx1: 1.25, ax: 0.65, col: '#ffffff', a: 0.8 });
      if (si === 2) { RS('tp_D1', X(10), y, U, f, el, { life: 110, s: 0.24, col: '#ffffff', a: 0.75, fi: 0.01 }); RS('tp_D1', X(10), y, U, f, el, { life: 150, s: 0.4, col: glowC(el), a: 0.5, fi: 0.01 }); }
      else { RS('tp_B1', X(6), y, U, f, el, { life: 60, s: 0.32, col: '#ffffff', a: 1, fi: 0.01 }); RS('tp_B1', X(6), y, U, f, el, { life: 90, s: 0.5, col: glowC(el), a: 0.6, fi: 0.01 }); } }
    function gShot(x, y, z, f, si, o) { const k = KY(y) * 0.9, sp = (o.spd || 0.8) * k;
      const p = G.VX.shot({ k: 'bullet', x, y, z, vx: f * sp, vy: 0, range: (o.range || 9) * k, pierce: o.pierce || 1, col: '255,230,190', trail: 0,
        onHit: (e, p2) => { if (o.onHit && o.onHit(e, p2) === false) return; if (p2.sxr && ready()) { NOIMP = e; try { rHit(e, p2); } catch (err) { } } } });
      if (p && ready()) { p.sxr = { rng: 'teppo', si, el: curEl(), x0: x, U: uAt(y), f }; p.k = 'sx'; ensureDrv(); } return p; }
    const RT = {
      yumi: [
        { run(c, t) { const f = atF(c); if (t === Math.max(1, f - 9)) rCharge(c.a); if (t === f) { rFireFx(c.a, []); rShot(c, 'arrow', { m: dmF(c), spd: 0.45, range: 9, lv: 'mid' }, 0); } } },
        { run(c, t) { const f = atF(c), m = dmF(c); if (t === Math.max(1, f - 9)) rCharge(c.a); if (t === f) rFireFx(c.a, []); if (t === f) rShot(c, 'arrow', { m: m * 0.5, spd: 0.45, range: 9, lv: 'mid' }, 1); if (t === f + 4) rShot(c, 'arrow', { m: m * 0.25, spd: 0.47, range: 9, lv: 'light' }, 1, 14, 1); if (t === f + 8) rShot(c, 'arrow', { m: m * 0.25, spd: 0.47, range: 9, lv: 'light' }, 1, -12, 1); } },
        { run(c, t) { const f = atF(c); if (t === Math.max(1, f - 9)) rCharge(c.a); if (t === f) { rFireFx(c.a, []); rShot(c, 'bigarrow', { m: dmF(c), spd: 0.6, range: 11, pierce: 3, lv: 'heavy', kb: 0.8 }, 2); } } } ],
      teppo: [
        { run(c, t) { const f = atF(c); if (t === Math.max(1, f - 9)) rCharge(c.a); if (t === f) { rFireFx(c.a, []); rShot(c, 'bullet', { m: dmF(c), spd: 0.75, range: 8, lv: 'mid', kb: 0.3 }, 0); } if (t > f && t < f + 5) c.move(-0.03, 0); } },
        { run(c, t) { const f = atF(c), m = dmF(c); if (t === Math.max(1, f - 9)) rCharge(c.a); if (t === f) rFireFx(c.a, []); if (t === f) rShot(c, 'bullet', { m: m * 0.6, spd: 0.75, range: 8, lv: 'mid', kb: 0.2 }, 1); if (t === f + 5) rShot(c, 'bullet', { m: m * 0.6, spd: 0.75, range: 8, lv: 'mid', kb: 0.2 }, 1, 12, 1); if (t > f && t < f + 8) c.move(-0.03, 0); } },
        { run(c, t) { const f = atF(c); if (t === Math.max(1, f - 9)) rCharge(c.a); if (t === f) { rFireFx(c.a, []); rShot(c, 'bullet', { m: dmF(c), spd: 0.8, range: 9, pierce: 9, lv: 'heavy', kb: 0.6 }, 2); } if (t > f && t < f + 7) c.move(-0.06, 0); } } ] };
    const rtSwap = A => { if (!A || !A.mvx || !A.mvx.norm || A.mvx._sx || !isRng() || !ready()) return; const w = wid(), C = G.WPN.cur && G.WPN.cur(), i = C && C.combo ? C.combo.indexOf(A.name) : -1, d = RT[w] && RT[w][i]; if (!d) return; A.mvx._sx = 1;
      const r0 = d.run, o0 = A.mvx.def; A.mvx.def = Object.assign({}, o0, { run(c, t) { try { return r0(c, t); } catch (e) { console.warn('slashfx rt', e && e.message); return o0 && o0.run && o0.run(c, t); } } }); };   /* 普攻一開始就把時間軸換成新版（圖沒載好就不換） */
    const vi0 = G.VX && G.VX.impact; if (vi0) G.VX.impact = function (e) { if (NOIMP && e === NOIMP) { NOIMP = null; return; } return vi0.apply(this, arguments); };   /* 新命中效果已畫，舊的受擊碎光不重畫 */
    /* ---------- 繪製 ---------- */
    function draw(ctx) { const now = G.KF.now ? G.KF.now() * MS : 0;
      for (const o of IMP) if (o.k === 'patch' && o.t >= 0) drawImp(ctx, o);
      for (const o of SL) if (o.t >= 0 && o.t < o.d.life) { try { drawSlash(ctx, o, o.t); } catch (e) { bad(o, e, 'slashfx draw'); } if (o.el === 'thunder') drawZap(ctx, o); }
      try { ksDraw(ctx, 0); } catch (e) { console.warn('kt draw', e); KS.length = 0; }
      for (const o of TH) yDraw(ctx, o);
      for (const o of YV) { if (o.t < 0) continue; const m = o.m, fd = o.t > m.D + m.hold ? 1 - (o.t - m.D - m.hold) / (m.life - m.D - m.hold) : 1; if (fd > 0) yTipFx(ctx, o, yTip(o, o.t), fd); }
      const VP = G.VX && G.VX.P; if (VP) for (const p of VP) if (p.sxr && !p.dead) { try { drawShot(p, ctx); } catch (e) { console.warn('slashfx shot', e); } }
      inkDraw(ctx); drawPT(ctx); for (const o of IMP) if (o.k !== 'patch' && o.t >= 0) drawImp(ctx, o); }
    function drawPT(ctx) { const atl = IM.el_atlas; for (const p of PT) { if (p.inkD) { const q = p.t / p.life, ik = EL[p.el].ink; ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1 - q * q;
          if (p.inkD === 2) { const D = IM.fx_debris, cw = D.width / 4, ch = D.height / 2, r = rnd(4, 9) * 0 + (p.r * 2.4 + 3) * p.U; ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.drawImage(tint(D, 'fx_debris', ik), (p.deb % 4) * cw, Math.floor(p.deb / 4) * ch, cw, ch, -r * 2, -r * 2, r * 4, r * 4); }
          else { ctx.fillStyle = ik; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r * p.U * (1 + Math.hypot(p.vx, p.vy) / p.U * 0.25), p.r * p.U, Math.atan2(p.vy, p.vx), 0, TAU); ctx.fill(); }
          ctx.restore(); continue; }
        const K = SPK[p.key], q = p.t / p.life;
        let a = (p.a || K.a || 1) * (q < 0.12 ? q / 0.12 : 1 - Math.pow((q - 0.12) / 0.88, 1.6)); if (K.flick) a *= Math.random() < 0.3 ? 0.25 : 1; if (a <= 0) continue;
        const col = p.colF ? p.colF(q) : p.col ? p.col : K.col === 'ramp' ? rampAt(p.el, Math.min(1, p.q0 + q * 0.75)) : K.col === 'INK' ? (p.el === 'ice' ? '#d8f0ff' : EL[p.el].ink) : K.col, sc = p.s * 1.1 * (1 + (p.grow !== undefined ? p.grow : K.grow || 0) * q) * (p.big || 1) * p.U, w = p.spr[2] * sc, hh = p.spr[3] * sc;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        if (K.glow) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * 0.6; ctx.drawImage(tint(atl, 'A', K.glow, p.spr), -w * 0.56, -hh * 0.56, w * 1.12, hh * 1.12); }
        if (K.edge) { ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = a * 0.75; const ik = tint(atl, 'A', EL[p.el].ink, p.spr), o2 = 1.6 * p.U; for (const [ox, oy] of [[o2, 0], [-o2, 0], [0, o2], [0, -o2]]) ctx.drawImage(ik, -w / 2 + ox, -hh / 2 + oy, w, hh); }
        ctx.globalCompositeOperation = p.mode || K.mode; ctx.globalAlpha = a * (p.fz ? 1.9 : p.key === 'fire_smoke' && p.el === 'ice' ? 0.8 : 1); ctx.drawImage(tint(atl, 'A', p.fz ? '#d8f0ff' : col, p.spr), -w / 2, -hh / 2, w, hh);
        if (K.hi) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * 0.45; ctx.drawImage(tint(atl, 'A', '#ffffff', p.spr), -w * 0.42, -hh * 0.48, w * 0.84, hh * 0.84); }
        ctx.restore(); } }
    /* 雷：刀光周圍跳動的電弧（每 40ms 重生＝閃爍） */
    function zapPath(pts, jit) { const out = [pts[0]]; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; for (let k = 1; k <= 3; k++) { const t = k / 3; out.push([a[0] + (b[0] - a[0]) * t + rnd(-jit, jit), a[1] + (b[1] - a[1]) * t + rnd(-jit, jit)]); } } return out; }
    /* r3.656.0：雷外圈重做——一條連續主電弧（沿整段刀光、不再斷成多截）＋白芯／紫光暈分層、刀頭粗刀尾細、抖動刀頭大刀尾小；
     *  分岔 2～3 條（細、往外漸淡、每次重畫換位置）；結束時閃爍退場，最後留幾顆電火花沿刀弧爬行。參數見測試 › 刀光 › 雷 */
    function drawZap(ctx, o) { const d = o.d, S = o.S, U = S.u, age = o.t, T = TU(), end = d.D + d.hold; if (age < 0 || age > end + 200) return;
      if (age < d.D && Math.random() < 0.5) { const { h: hh } = slHead(o, age), tp = slP(S, d.c, hh, Rof(d, hh)), im = tint(IM.fx_spikes, 'fx_spikes', Math.random() < 0.5 ? '#ffffff' : '#c9a6ff'), sc = rnd(0.18, 0.32) * (d.heavy ? 1.4 : 1) * U;   /* 刀頭刺角瞬閃 */
        ctx.save(); ctx.translate(tp[0], tp[1]); ctx.rotate(rnd(0, PI)); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.95; ctx.drawImage(im, -im.width * sc / 2, -im.height * sc / 2, im.width * sc, im.height * sc); ctx.restore(); }
      const N = 16, sg = Math.sign(d.a1 - d.a0);
      if (!o.zb) { o.zb = []; for (let k = 0; k <= N; k++) o.zb.push(rnd(-1, 1)); }   /* 每刀固定的基本起伏，重畫時只小幅抖動 → 形狀連貫 */
      const tA = Math.min(age, end), { q, h } = slHead(o, tA), L = d.tl * Math.min(1, q * 1.3 + 0.05), path = k => { const u = k / N, aa = h - sg * L * u, r = Rof(d, aa) + d.bw * pfW(u, d) * 0.15, p = slP(S, d.c, aa, r), c = slP(S, d.c, 0, 0), ox = p[0] - c[0], oy = p[1] - c[1], ol = Math.hypot(ox, oy) || 1, j = (1 - u * 0.75) * 14 * U * T.tJit; return [p[0] + ox / ol * j * o.zb[Math.round(k)], p[1] + oy / ol * j * o.zb[Math.round(k)], ox / ol, oy / ol]; };
      if (!o.zap || age - o.zapT > T.tMs || age < o.zapT) { o.zapT = age; const main = []; for (let k = 0; k <= N; k++) { const p = path(k), jj = (1 - k / N * 0.7) * 5 * U * T.tJit; main.push([p[0] + rnd(-jj, jj), p[1] + rnd(-jj, jj), 1 - k / N]); }
        const br = []; for (let b = 0; b < Math.round(T.tBr); b++) { const i0 = Math.floor(rnd(1, N * 0.7)), s0 = main[i0], p = path(i0), sgo = Math.random() < 0.7 ? 1 : -1; let x = s0[0], y = s0[1], an = Math.atan2(p[3], p[2]) * (sgo > 0 ? 1 : 1) + (sgo > 0 ? 0 : PI) + rnd(-0.6, 0.6); const bp = [[x, y, 1]];
          for (let k = 1; k <= 4; k++) { an += rnd(-0.5, 0.5); const st = rnd(5, 11) * U * (1 - k * 0.12); x += Math.cos(an) * st; y += Math.sin(an) * st; bp.push([x, y, 1 - k / 4]); } br.push(bp); }
        o.zap = { main, br, fl: rnd(0.75, 1) }; }
      let fade = 1; if (age > end) fade = 0; else if (age > end - 90) { const qq = (end - age) / 90; fade = qq * (Math.random() < 0.35 ? 0.35 : 1); }   /* 閃爍退場 */
      ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      const seg = (P, w0, col, al, op) => { ctx.globalCompositeOperation = op || 'source-over'; ctx.strokeStyle = col; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], w = Math.max(0.3, w0 * (0.35 + 0.65 * (a[2] + b[2]) / 2)) * U * T.tW; ctx.globalAlpha = al * fade * o.zap.fl * (0.4 + 0.6 * (a[2] + b[2]) / 2); ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); } };
      if (fade > 0) { const Z = o.zap, gl = T.tGlow;
        seg(Z.main, 12, '#7b2cbf', 0.18 * gl); seg(Z.main, 6, '#3a1670', 0.55); for (const b of Z.br) seg(b, 3, '#3a1670', 0.45);
        seg(Z.main, 3.2, '#b98cff', 0.95); for (const b of Z.br) seg(b, 1.8, '#b98cff', 0.8);
        seg(Z.main, 1.4, '#ffffff', 1, 'lighter'); for (const b of Z.br) seg(b, 0.7, '#ffffff', 0.75, 'lighter'); }
      if (age > end - 20 && T.tSpk > 0) { if (!o.spk) { o.spk = []; for (let i = 0; i < Math.round(T.tSpk); i++) o.spk.push({ u: rnd(0.1, 0.9), v: rnd(0.0015, 0.004) * (Math.random() < 0.5 ? -1 : 1), t0: age }); }   /* 殘電火花沿刀弧爬 0.2 秒 */
        ctx.globalCompositeOperation = 'lighter'; for (const sp of o.spk) { const k = (age - sp.t0) / 200; if (k < 0 || k > 1) continue; const uu = Math.min(1, Math.max(0, sp.u + sp.v * (age - sp.t0))), p = path(uu * N), r = (1 - k) * 3.2 * U;
          ctx.globalAlpha = (1 - k) * (Math.random() < 0.3 ? 0.4 : 1); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(p[0], p[1], r * 0.45, 0, 6.283); ctx.fill(); ctx.fillStyle = '#b98cff'; ctx.globalAlpha *= 0.5; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 6.283); ctx.fill(); } }
      ctx.restore(); }
    function star(g, r, w) { g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * PI / 2, b = a + PI / 4; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(b) * w, Math.sin(b) * w); } g.closePath(); }
    function drawImp(ctx, o) { const q = o.t / o.life, U = o.U || 1; if (q < 0 || q >= 1) return; ctx.save(); ctx.translate(o.x, o.y); ctx.globalCompositeOperation = 'lighter';
      if (o.k === 'fburst') { ctx.globalCompositeOperation = 'lighter'; const g0 = Math.min(1, q / 0.25), A = 1 - Math.pow(q, 1.6), s = U * o.s; ctx.rotate(o.rot);
        for (let i = 0; i < 9; i++) { const hr = Math.sin((o.sd + i * 7.3) * 12.9898) * 43758.5453 % 1, h = Math.abs(hr), a = i / 9 * TAU + h * 0.4, L = (26 + 30 * h) * s * (0.4 + 0.6 * g0) * (1 + q * 0.5), W = (6 + 5 * h) * s * (1 - q * 0.5), gr = ctx.createLinearGradient(0, 0, Math.cos(a) * L, Math.sin(a) * L);
          gr.addColorStop(0, 'rgba(255,250,215,' + (0.9 * A) + ')'); gr.addColorStop(0.35, 'rgba(255,170,50,' + (0.75 * A) + ')'); gr.addColorStop(0.75, 'rgba(220,60,15,' + (0.45 * A) + ')'); gr.addColorStop(1, 'rgba(120,20,5,0)'); ctx.fillStyle = gr;
          ctx.save(); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(L * 0.4, -W, L, (h - 0.5) * W); ctx.quadraticCurveTo(L * 0.4, W, 0, 0); ctx.fill(); ctx.restore(); }
        const rg = ctx.createRadialGradient(0, 0, 0, 0, 0, 20 * s); rg.addColorStop(0, 'rgba(255,255,230,' + A + ')'); rg.addColorStop(1, 'rgba(255,140,30,0)'); ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(0, 0, 20 * s, 0, TAU); ctx.fill(); ctx.restore(); return; }
      if (o.k === 'snow') { const al = (q < 0.12 ? q / 0.12 : 1) * (1 - Math.pow(q, 3)) * (0.75 + 0.25 * Math.sin(o.t * 0.02 + o.ph)), R = o.r * U; ctx.rotate(o.rot);
        for (const [w, col, ka] of [[2.8, '140,205,255', 0.35], [1.1, '255,255,255', 0.95]]) { ctx.strokeStyle = 'rgba(' + col + ',' + (al * ka).toFixed(3) + ')'; ctx.lineWidth = Math.max(0.8, w * U * o.r / 8); ctx.lineCap = 'round'; ctx.beginPath();
          for (let i = 0; i < 6; i++) { const an = i * PI / 3, cx = Math.cos(an), sy = Math.sin(an); ctx.moveTo(0, 0); ctx.lineTo(cx * R, sy * R); for (const f of [0.45, 0.72]) { const bx = cx * R * f, by = sy * R * f, bl = R * (f < 0.5 ? 0.32 : 0.22); for (const sgn of [-1, 1]) { const a2 = an + sgn * PI / 4; ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(a2) * bl, by + Math.sin(a2) * bl); } } } ctx.stroke(); }
        ctx.restore(); return; }
      if (o.k === 'leaf') { ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = Math.min(1, (1 - q) / 0.35); const L = 13 * U * o.s, W = 5.4 * U * o.s; ctx.rotate(o.rot); ctx.scale(0.2 + 0.8 * Math.abs(Math.cos(o.t * 0.011 + o.ph)), 1);   /* 翻轉：寬度隨時間縮放 */
        ctx.beginPath(); ctx.moveTo(-L, 0); ctx.quadraticCurveTo(0, -W * 1.6, L, 0); ctx.quadraticCurveTo(0, W * 1.6, -L, 0); ctx.fillStyle = o.col; ctx.fill(); ctx.strokeStyle = 'rgba(40,32,20,0.75)'; ctx.lineWidth = 0.9 * U; ctx.stroke(); ctx.beginPath(); ctx.moveTo(-L * 1.25, 0); ctx.lineTo(L * 0.8, 0); ctx.stroke(); ctx.restore(); return; }
      if (o.k === 'zap') { ctx.restore(); ctx.save(); ctx.globalCompositeOperation = 'lighter'; const a = 1 - q, [ax, ay] = o.a, [bx, by] = o.b, n = 6, bk = Math.floor(o.t / 40);
        if (!o.pts || o.bk !== bk) { o.bk = bk; const j = (o.gnd ? 5 : 9) * U * 1.6; o.pts = [[ax, ay]]; for (let i = 1; i < n; i++) { const t2 = i / n; o.pts.push([ax + (bx - ax) * t2 + rnd(-j, j), ay + (by - ay) * t2 + rnd(-j, j) * (o.gnd ? 0.35 : 1)]); } o.pts.push([bx, by]);
          const m = o.pts[2 + Math.floor(Math.random() * 2)], fa = Math.atan2(by - ay, bx - ax) + rnd(-1, 1), fl = Math.hypot(bx - ax, by - ay) * rnd(0.25, 0.45); o.fk = [m, [m[0] + Math.cos(fa) * fl * 0.5 + rnd(-j, j), m[1] + Math.sin(fa) * fl * 0.5 + rnd(-j, j)], [m[0] + Math.cos(fa) * fl, m[1] + Math.sin(fa) * fl]]; }   /* 同一道電弧兩層共用路徑，每 40ms 重抖一次並帶分岔 */
        for (const [w, col, al] of [[3.2, '157,78,221', 0.55], [1.3, '245,240,255', 1]]) { ctx.strokeStyle = 'rgba(' + col + ',' + (a * al).toFixed(3) + ')'; ctx.lineWidth = w * U * 1.6; ctx.beginPath(); o.pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); if (!o.gnd) { ctx.moveTo(o.fk[0][0], o.fk[0][1]); ctx.lineTo(o.fk[1][0], o.fk[1][1]); ctx.lineTo(o.fk[2][0], o.fk[2][1]); } ctx.stroke(); }
        ctx.restore(); return; }
      if (o.k === 'star') { const pop = q < 0.18 ? q / 0.18 * 1.15 : 1.15 - (q - 0.18) * 0.5, a = 1 - q * q, c = rampAt(o.el, 0.3), s = o.s * U;
        ctx.globalAlpha = a * 0.5; const fl = ctx.createRadialGradient(0, 0, 0, 0, 0, 34 * s); fl.addColorStop(0, '#fff'); fl.addColorStop(0.4, c); fl.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = fl; ctx.beginPath(); ctx.arc(0, 0, 34 * s, 0, TAU); ctx.fill();
        ctx.rotate(o.rot); ctx.globalAlpha = a; ctx.fillStyle = c; star(ctx, 40 * s * pop, 5 * s); ctx.fill(); ctx.fillStyle = '#fff'; star(ctx, 30 * s * pop, 3 * s); ctx.fill(); }
      else if (o.k === 'spr') { const im0 = IM[o.img], col = o.col === 'INK' ? EL[o.el].ink : o.col || rampAt(o.el, 0.25), im = tint(im0, o.img, col), e = eo3(Math.min(1, q / 0.25)), s = o.s * U;
        const sx = (o.sx0 !== undefined ? o.sx0 + (o.sx1 - o.sx0) * e : 1) * (1 + (o.grow || 0) * q), sy = (o.sy || 1) * (o.sx0 !== undefined ? 1 - q * 0.5 : 1 + (o.grow || 0) * q), A = (o.a || 1) * (q < 0.1 ? q / 0.1 : 1 - (q - 0.1) / 0.9);
        ctx.translate((o.vx || 0) * q * 40 * U + Math.cos(o.rot) * (o.drift || 0) * q * 30 * U, -(o.rise || 0) * q * U + Math.sin(o.rot) * (o.drift || 0) * q * 30 * U); ctx.rotate(o.rot + (o.spin || 0) * o.t); if (o.fx) ctx.scale(o.fx, 1);
        if (o.ink) { ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = A * 0.7; const ik = tint(im0, o.img, '#140c08'); ctx.drawImage(ik, -im.width * s * sx * 0.52, -im.height * s * sy * 0.56, im.width * s * sx * 1.04, im.height * s * sy * 1.12); }
        ctx.globalCompositeOperation = o.mode; ctx.globalAlpha = A; ctx.drawImage(im, -im.width * s * sx / 2, -im.height * s * sy / 2, im.width * s * sx, im.height * s * sy); }
      else if (o.k === 'burst') { const im = tint(IM.fx_burst, 'fx_burst', rampAt(o.el, 0.35)), s = o.s * U * (0.85 + 0.3 * q), a = q < 0.12 ? q / 0.12 : 1 - (q - 0.12) / 0.88; ctx.rotate(o.rot); ctx.globalAlpha = a * 0.85; ctx.drawImage(im, -im.width * s / 2, -im.height * s / 2, im.width * s, im.height * s); }
      else if (o.k === 'ring') { ctx.scale(1, 0.28); ctx.globalAlpha = (1 - q) * 0.75; ctx.strokeStyle = rampAt(o.el, 0.3); ctx.lineWidth = (12 * (1 - q) + 1) * U; ctx.beginPath(); ctx.arc(0, 0, (30 + eo3(q) * o.r) * U, 0, TAU); ctx.stroke(); }
      else if (o.k === 'crack') { ctx.globalCompositeOperation = 'source-over'; const a = q < 0.7 ? 0.8 : 0.8 * (1 - (q - 0.7) / 0.3); let s = o.seed; const R2 = () => (s = (s * 9301 + 49297) % 233280) / 233280;
        ctx.globalAlpha = a; ctx.strokeStyle = '#1e140c'; ctx.lineCap = 'round'; for (let b = 0; b < 7; b++) { let an = (b / 7) * TAU + R2() * 0.5, px = 0, py = 0; const len = (30 + R2() * 70) * U; ctx.beginPath(); ctx.moveTo(0, 0);
          for (let k2 = 0; k2 < 4; k2++) { an += (R2() - 0.5) * 0.8; px += Math.cos(an) * len / 4; py += Math.sin(an) * len / 4 * 0.3; ctx.lineTo(px, py); } ctx.lineWidth = 3 * U; ctx.stroke(); } }
      else if (o.k === 'crys') { const pop = q < 0.15 ? q / 0.15 * 1.1 : 1.1 - (q - 0.15) * 0.3, A = 1 - Math.pow(q, 1.5); let sd = o.seed; const R2 = () => (sd = (sd * 9301 + 49297) % 233280) / 233280, s = o.s * U;
        const sp = []; for (let j = 0; j < 16; j++) { const an = o.rot + (j / 16) * TAU + (R2() - 0.5) * 0.3, ln = (j % 2 ? 0.45 : 1) * (40 + R2() * 70) * s * pop * (Math.abs(Math.cos(an - o.rot)) * 0.6 + 0.5), w = (4 + R2() * 6) * s; sp.push([an, ln, w]); }
        const pass = (col, k, mode, al) => { ctx.globalCompositeOperation = mode; ctx.globalAlpha = A * al; ctx.fillStyle = col; for (const [an, ln, w] of sp) { const cx = Math.cos(an), cy = Math.sin(an); ctx.beginPath(); ctx.moveTo(-cy * w * k, cx * w * k); ctx.lineTo(cx * ln * k, cy * ln * k); ctx.lineTo(cy * w * k, -cx * w * k); ctx.closePath(); ctx.fill(); } };
        pass('#162a38', 1.12, 'source-over', 0.55); pass('#9fdcff', 1, 'source-over', 0.95); pass('#ffffff', 0.72, 'lighter', 1); }
      else if (o.k === 'rs') { const im0 = IM[o.img]; if (!im0) { ctx.restore(); return; } const col = o.col === 'INK' ? EL[o.el].ink : o.col || rampAt(o.el, 0.25), im = tint(im0, o.img, col), e = eo3(Math.min(1, q / 0.25)), fi = o.fi || 0.08;   /* 遠程元件：錨點 ax（0 左端、1 右端）、面向 fx */
        const sx = o.s * U * (o.sx0 !== undefined ? o.sx0 + (o.sx1 - o.sx0) * e : 1) * (1 + (o.grow || 0) * q), sy = o.s * U * (o.sy || 1) * (1 + (o.grow || 0) * q), A = (o.a || 1) * (q < fi ? q / fi : 1 - Math.pow((q - fi) / (1 - fi), o.fp || 1)), w = im.width * sx, h = im.height * sy, ax = o.ax === undefined ? 0.5 : o.ax;
        ctx.translate(0, -(o.rise || 0) * q * U); if (o.fx) ctx.scale(o.fx, 1); ctx.rotate(o.rot + (o.spin || 0) * o.t); if (o.fl) ctx.scale(-1, 1);
        if (o.ink) { ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = A * o.ink; ctx.drawImage(tint(im0, o.img, EL[o.el].ink), -w * ax - w * 0.03, -h * 0.58, w * 1.06, h * 1.16); }
        ctx.globalCompositeOperation = o.mode || 'lighter'; ctx.globalAlpha = A; ctx.drawImage(im, -w * ax, -h / 2, w, h); }
      else if (o.k === 'wring') { ctx.globalCompositeOperation = 'source-over'; ctx.scale(1, 0.26); const r = o.r * U * (0.3 + eo3(q) * 0.9), A = (1 - q) * 0.75; ctx.lineWidth = (3 * (1 - q) + 1) * U;   /* 水／冰：貼地同心波紋 */
        ctx.globalAlpha = A * 0.6; ctx.strokeStyle = EL.water.ink; ctx.beginPath(); ctx.arc(0, 0, r + 2 * U, 0, TAU); ctx.stroke(); ctx.globalAlpha = A; ctx.strokeStyle = o.ice ? '#f2fbff' : '#bfe8ff'; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke(); ctx.globalAlpha = A * 0.6; ctx.beginPath(); ctx.arc(0, 0, r * 0.6, 0, TAU); ctx.stroke(); }
      else if (o.k === 'gzap') { if (!o.P || Math.random() < 0.5) { o.P = []; for (let j = 0; j < o.n; j++) { const an = j / o.n * TAU + rnd(-0.3, 0.3), L = rnd(90, 170) * U, pts = []; for (let k = 0; k <= 5; k++) pts.push([Math.cos(an) * L * k / 5, Math.sin(an) * L * k / 5 * 0.28]); o.P.push(zapPath(pts, 7 * U)); } }   /* 雷：落點放射狀地面電弧 */
        const st = (P, w, c, al, mode) => { ctx.globalCompositeOperation = mode; ctx.globalAlpha = al * (1 - q); ctx.strokeStyle = c; ctx.lineWidth = w * U; ctx.beginPath(); P.forEach((v, i) => i ? ctx.lineTo(v[0], v[1]) : ctx.moveTo(v[0], v[1])); ctx.stroke(); };
        ctx.lineJoin = 'round'; for (const P of o.P) { st(P, 5, '#2a1050', 0.6, 'source-over'); st(P, 2.6, '#b07cff', 1, 'source-over'); st(P, 1.1, '#ffffff', 1, 'lighter'); } }
      else if (o.k === 'patch') { const im = tint(IM.fx_soft, 'fx_soft', o.col), A = (q < 0.08 ? q / 0.08 : 1 - Math.max(0, (q - 0.55) / 0.45)) * (o.el === 'ice' ? 0.75 : o.el === 'water' ? 0.45 : 0.55);
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = A; ctx.rotate(o.rot); ctx.scale(1, 0.26); const w = im.width * o.s * (0.7 + 0.3 * eo3(Math.min(1, q * 4))), hh = w * im.height / im.width; ctx.drawImage(im, -w / 2, -hh / 2, w, hh);
        if (o.el === 'ice') { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = A * 0.5; ctx.drawImage(tint(IM.fx_soft, 'fx_soft', '#ffffff'), -w * 0.3, -hh * 0.3, w * 0.6, hh * 0.6); } }
      ctx.restore(); }
    /* ---------- 前搖：普攻命中格提前／延後到 WPN.at，命中前的動作改成「快速舉刀 → 頂點停住 → 砍下」 ---------- */
    const TKMS = 1000 / 60;
    const pa0 = G.WPN.patchAct; G.WPN.patchAct = function (name, r) { if (pa0) pa0.apply(this, arguments); try { const W = WPN[wid()], at = W && W.at[name];
        if (!at || r._pre || !r.c || !r.c.ev || !r.c.ev.length || !r.hit || !r.hit.length) return; r._pre = 1;
        const T = r.c.dur, at0 = r.c.ev[0].at, hi = r.hit[0], f = r.f, nat = f.reduce((a, x) => a + x[6], 0), pre = nat * at / T, pk = Math.max(0, hi - 1);
        const post0 = f.slice(hi).reduce((a, x) => a + x[6], 0), post = nat - pre, nf = f.map(x => x.slice());
        for (let i = 0; i < hi; i++) nf[i][6] = i === pk ? pre * 0.5 : pre * 0.5 / Math.max(1, pk);
        for (let i = hi; i < f.length; i++) nf[i][6] = f[i][6] * post / Math.max(1, post0);
        r.f = nf; const d = at - at0; r.c = Object.assign({}, r.c, { ev: r.c.ev.map((e, k) => Object.assign({}, e, { at: Math.max(1, e.at + d) })) }); } catch (e) { console.warn('slashfx pre', e); } };
    /* ---------- 入口：普攻開始就排好刀光（刀光要在命中前就開始掃），命中時 smear 不再重畫 ---------- */
    let cur = null, pend = null, lastAct = null, LHE = null;
    function spawn(heavy, x, y, f, name) { const d = pick(heavy, yIdx(name)), S = { x, y, f, u: KY(y) * 0.9 / 230 }, sl = { d, S, el: curEl(), t: 0, si: name === 'normal_2' ? 1 : 0, tier: heavy ? 3 : name === 'normal_2' ? 1 : name === 'normal_3' ? 2 : 0 }; sl.carry = EFX[sl.el] && EFX[sl.el].carry ? (d.heavy ? 14 : 9) : 0; if (V2()) for (const p of SL) if (!p.d.free && p.t > 0 && p.t < p.d.D + p.d.hold) p.t = p.d.D + p.d.hold;   /* v2：新一刀出現，舊刀立刻進入消散 */
      sl.frR = frRoll(sl.el); sl.wph = TU().rph ? rnd(0, 6.2832) : 0; SL.push(sl); sl.act = G.H && G.H.act; cur = sl; G.SLN = (G.SLN || 0) + 1; v2adj(sl); ensureDrv(); return sl; }
    /* r3.643.0：刀光命中——拿這一刀整段掃過的弧形（本體寬；有屬性再加外圈）跟敵人身體（腳到頭）比對，碰到就算命中。
     *  由 03 的普攻判定呼叫（原本的地面判定照留，兩者任一成立即可）。只在主角前方、上下深度 1.3 個身高內才算，避免打穿整排後方 */
    G.SLHIT = function (e, A) { const o = cur; if (!o || !o.d || !o.S || o.d.free || (A && o.act !== A) || !V2() || !ready()) return false;
      const H = G.H, k = SC.depth(e.y), HHk = G.HERO_H * k, d = o.d, S = o.S, bx = G.bodyX(e);
      if ((e.x - H.x) * H.face < -12 - bx || Math.abs(e.y - H.y) > G.HERO_H * SC.depth(H.y) * 1.3) return false;
      const hw = Math.max(bx + 0.3 * HHk, 0.22 * HHk), ht = HHk * (e.ratio || 1), X0 = e.x - hw, X1 = e.x + hw, Y0 = e.y - (e.lz || 0) - ht, Y1 = e.y - (e.lz || 0);
      const fr = o.el && o.el !== 'none' ? FRGo(o) : 0, M = 40;
      for (let i = 0; i <= M; i++) { const a = d.a0 + (d.a1 - d.a0) * i / M, p = slP(S, d.c, a, Rof(d, a)), q = slP(S, d.c, a + 0.01, Rof(d, a + 0.01)), cc = slP(S, d.c, 0, 0);
        let nx = -(q[1] - p[1]), ny = q[0] - p[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; if (nx * (cc[0] - p[0]) + ny * (cc[1] - p[1]) < 0) { nx = -nx; ny = -ny; }
        const w = d.bw * S.u * 0.5, out = d.bw * S.u * fr * wvK(o, a) * 0.4;   /* 看得到的範圍：本體約刀光網格寬的一半（刀尖亮邊＋墨色刀身），屬性外圈約外推寬度的 4 成 */
        for (let j = 0; j <= 6; j++) { const t = -out + (w + out) * j / 6, x = p[0] + nx * t, y = p[1] + ny * t; if (x >= X0 && x <= X1 && y >= Y0 && y <= Y1) return true; } }
      return false; };
    G.SLHIT.poly = function () { const o = cur; if (!o || !o.d) return null; const d = o.d, S = o.S, fr = o.el && o.el !== 'none' ? FRGo(o) : 0, O = [], I = [], C = [], Q = {};   /* 驗證用：判定範圍外緣／內緣／本體外緣 */
      for (let i = 0; i <= 40; i++) { const a = d.a0 + (d.a1 - d.a0) * i / 40, p = slP(S, d.c, a, Rof(d, a)), q = slP(S, d.c, a + 0.01, Rof(d, a + 0.01)), cc = slP(S, d.c, 0, 0);
        let nx = -(q[1] - p[1]), ny = q[0] - p[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; if (nx * (cc[0] - p[0]) + ny * (cc[1] - p[1]) < 0) { nx = -nx; ny = -ny; } const w = d.bw * S.u;
        O.push([p[0] - nx * w * fr * 0.4, p[1] - ny * w * fr * 0.4]); C.push(p); I.push([p[0] + nx * w * 0.5, p[1] + ny * w * 0.5]); for (const f of [0.25, 0.5, 0.75]) (Q[f] = Q[f] || []).push([p[0] + nx * w * f, p[1] + ny * w * f]); for (const f of [0.25, 0.5]) (Q['o' + f] = Q['o' + f] || []).push([p[0] - nx * w * fr * f, p[1] - ny * w * fr * f]); } return { O, I, C, Q }; };
    /* v2 各武器刀光尺寸表（效果全武器共用，只差大小厚度；1＝沿用原本參數。野太刀原本已有厚 ×1.35、半徑 ×1.12） */
    const WSZ = { katana: { bw: 1, R: 1, tl: 1 }, nodachi: { bw: 0.82, R: 1, tl: 1, fr: 0.65, ink: 0.55 },   /* 野太刀：刀光收 0.82、燃燒／浪等外緣 ×0.65、墨條 ×0.55 */ naginata: { bw: 1, R: 1, tl: 1 }, yari: { bw: 0.55, R: 0.85, tl: 1 } };   /* 長槍挑／壓弧：比打刀細、比野太刀小 */
    function v2adj(sl) { if (!V2() || sl.adj === sl.d || sl.d.noWsz) return; const z = WSZ[sl.wid || (sl.wid = wid())] || WSZ.katana, tk = sl.d.noTier ? 1 : sl.tier >= (sl.d.free ? 1 : 2) ? 1.1 : 1; if (tk !== 1 || z.bw !== 1 || z.R !== 1 || z.tl !== 1) sl.d = Object.assign({}, sl.d, { bw: sl.d.bw * z.bw * tk, R: sl.d.R * z.R * tk, tl: sl.d.tl * z.tl });   /* v2：第 3 刀／重擊全屬性 ×1.1 */
      sl.adj = sl.d; if (sl.el === 'thunder') { sl.d = Object.assign({}, sl.d, { hold: sl.d.hold * TU().tHold }); sl.d.life = sl.d.D + sl.d.hold + 220; sl.adj = sl.d; } }   /* v2 雷：最快消失 */
    const hs0 = G.heroStep; G.heroStep = function () { const r = hs0.apply(this, arguments); try { const H = G.H, A = H.act;
        rtSwap(A);
        /* r3.652.0：85_normal 換時間軸（a.mvx.norm、ev 清空搬到 ev0）的那層包裝若在本層外面，普攻開始那一格這裡還看不到 mvx，
         *  原本就直接記成「已處理」→ 那一刀沒有新刀光（掉成舊版 smear）。改成：開頭 3 格內還沒掛 mvx 就下一格再看；出手時間改讀 ev0 */
        const EV = A && (A.ev && A.ev.length ? A.ev : A.ev0);
        if (A !== lastAct && !(A && A.kind === 'atk' && (isKat() || isRng()) && (!normAct() || !ready()) && H.t <= 3)) { lastAct = A; pend = null; if (A && A.kind === 'atk' && (isKat() || isRng()) && normAct() && ready() && EV && EV.length) { if (isRng()) pend = null; else if (wid() === 'yari') { const ym = yPick(yIdx(A.name)); pend = { A, ym, y: 1, lead: yLead(ym), hitMs: EV[0].at * TKMS }; } else { const heavy = heavyOf(A.name), d0 = pick(heavy, yIdx(A.name)), hitMs = EV[0].at * TKMS; if (d0.D * d0.hq > hitMs - 10) d0.D = Math.max(60, (hitMs - 10) / d0.hq);   /* 前搖不夠長就把這一刀壓快一點，刀光仍在命中時剛好掃到 */
            pend = { A, d0, heavy, hitMs, lead: d0.D * d0.hq }; } } }
        if (pend && pend.A === A && !pend.done) { const el = H.t * TKMS - (pend.hitMs - pend.lead);
          if (el >= 0) { pend.done = 1; if (pend.rg) { rCharge(A); ensureDrv(); } else if (pend.y) { const o = ySpawn(pend.ym, H.x, H.y, H.face || 1); o.t = Math.min(el, pend.lead); for (const s2 of SL) if (s2.S === o.S) s2.t += o.t; } else { const d = pend.d0, sl = spawn(pend.heavy, H.x, H.y, H.face || 1, A.name); sl.d = d; v2adj(sl); sl.t = Math.min(el, pend.lead); } } } } catch (e) { console.warn('slashfx step', e); } return r; };
    const sm0 = G.WFX.smear; G.WFX.smear = function (o) {
      if (!isKat() || wid() === 'yari' || !normAct() || !ready()) return sm0.apply(this, arguments);
      try { const A = G.H.act; if (pend && pend.A === A && pend.done) return {};
        const sl = spawn(heavyOf(A && A.name), o.x, o.y, o.f || o.face || (G.H && G.H.face) || 1, A && A.name); sl.t = sl.d.D * sl.d.hq; if (pend && pend.A === A) pend.done = 1; return {}; } catch (e) { console.warn('slashfx', e); return sm0.apply(this, arguments); } };
    for (const nm of ['spear', 'swing', 'stab']) { const f0 = G.WFX[nm]; if (!f0) continue; G.WFX[nm] = function (o) {   /* 長槍普攻：開始時已排好突刺，原本的槍光不畫 */
      if (wid() !== 'yari' || !normAct() || !ready()) return f0.apply(this, arguments);
      try { const A = G.H.act; if (pend && pend.A === A && pend.done) return {}; const ym = yPick(yIdx(A && A.name)); ySpawn(ym, G.H.x, G.H.y, G.H.face || 1).t = yLead(ym); if (pend && pend.A === A) pend.done = 1; return {}; } catch (e) { console.warn('slashfx yari', e); return f0.apply(this, arguments); } }; }
    /* ---------- 入口：打刀普攻命中 ---------- */
    const hit0 = G.WFX.hit; G.WFX.hit = function (e, z, pw) {
      if (!isKat() || !normAct() || !ready() || !e) return hit0.apply(this, arguments);
      if (wid() === 'yari') { if (!curY) return hit0.apply(this, arguments); try { return yHit(e, z); } catch (err) { console.warn('slashfx yhit', err); return hit0.apply(this, arguments); } }
      if (!cur) return hit0.apply(this, arguments);
      try { const d = cur.d, S = cur.S, U = S.u, k = KY(e.y), heavy = d.heavy, el = cur.el, x = e.x, y = e.y - z * k - (e.lz || 0), E = EFX[el];
        const ta = d.a0 + (d.a1 - d.a0) * ezOf(d)(d.hq), t0 = slP(S, d.c, ta, Rof(d, ta)), t2 = slP(S, d.c, ta + 0.03 * Math.sign(d.a1 - d.a0), Rof(d, ta)), ang = Math.atan2(t2[1] - t0[1], t2[0] - t0[0]);
        const M = new Set(d.hm), burst = M.has('burst');
        IMP.push({ k: 'star', x, y, t: 0, life: burst ? 170 : 120, s: burst ? 1.25 : 0.85 * rnd(0.9, 1.1), rot: rnd(0, PI), U, el }); if (V2()) v2Burst(el, x, y, U, S.f || 1, heavy || burst ? 1.2 : 0.75);   /* v2：近戰命中也炸屬性效果 */
        cur.lastE = LHE = { x, y, gy: e.y, t: performance.now() }; if (M.has('xcut')) IMP.push({ k: 'spr', img: 'ng_E2', x, y, t: 0, life: 200, rot: ang + rnd(-0.3, 0.3), s: 0.42, sx0: 0.4, sx1: 1.15, mode: 'lighter', col: '#ffffff', ink: true, U, el }, { k: 'spr', img: 'ng_E3', x, y, t: 0, life: 260, rot: rnd(0, TAU), s: 0.45, grow: 0.6, mode: 'lighter', col: null, U, el });   /* 圓舞：交錯切痕＋碎花飛星 */
        if (M.has('mark')) IMP.push({ k: 'spr', img: 'fx_spikes', x, y, t: 0, life: 200, rot: ang + PI / 4 * 0.9, s: 0.42, sx0: 0.3, sx1: 1.15, mode: 'lighter', col: '#ffffff', ink: true, U, el });
        if (M.has('lines')) for (let j = 0; j < 3; j++) IMP.push({ k: 'spr', img: 'fx_lines', x: x + Math.cos(ang) * (30 + j * 18) * U, y: y + (Math.sin(ang) * (30 + j * 18) + rnd(-14, 14)) * U, t: -j * 15, life: 170, rot: ang, s: rnd(0.45, 0.6), sx0: 0.4, sx1: 1.3, mode: 'lighter', col: null, drift: 2.2, U, el });
        if (M.has('ink')) IMP.push({ k: 'spr', img: 'fx_soft', x, y, t: 0, life: 420, rot: rnd(0, TAU), s: 0.42, grow: 0.5, mode: 'source-over', col: 'INK', a: 0.55, U, el });
        if (M.has('dust')) for (let j = 0; j < 6; j++) IMP.push({ k: 'spr', img: 'fx_soft', x: e.x + rnd(-70, 60) * U, y: e.y + rnd(-6, 4) * U, t: -rnd(0, 80), life: rnd(450, 700), rot: rnd(0, TAU), s: rnd(0.12, 0.2), sy: 0.55, grow: 1.2, rise: 22, vx: rnd(-1, 1), mode: 'source-over', col: '#a08c68', a: 0.5, U, el });
        if (M.has('debris')) for (let j = 0; j < 8; j++) { const a = ang + rnd(-0.8, 0.8); sprP(el, 'wind_dust', x, y, Math.cos(a) * rnd(3, 7) * U, (Math.sin(a) * rnd(3, 7) - rnd(1, 3)) * U, U, { g: 0.32, big: 0.6, gy: e.y }); }
        if (burst) { IMP.push({ k: 'burst', x, y, t: 0, life: 300, s: 0.85, rot: rnd(-0.3, 0.3), U, el }, { k: 'burst', x: x + 25 * U * S.f, y: y - 20 * U, t: -70, life: 260, s: 0.55, rot: rnd(1, 2), U, el },
            { k: 'ring', x: e.x, y: e.y + 2 * U, t: 0, life: 420, r: 170, U, el }, { k: 'ring', x: e.x, y: e.y + 2 * U, t: -90, life: 420, r: 120, U, el });
          G.KF.use(d.wp.pal, () => { G.KF.crack(e.x, e.y + 2 * U, 0.75, 55); G.KF.rocks(e.x, e.y, 6, 1); });
          if (G.CAM && G.CAM.vis) G.CAM.vis *= 0.97; }
        { const W = d.wp, si = d.heavy ? 2 : Math.min(1, cur.si || 0); G.hitstop = Math.max(G.hitstop || 0, d.mai ? 1 : W.stop[si]); if (W.shake[si]) SC.shake = Math.max(SC.shake || 0, W.shake[si]); if (W.bite) cur.bite = 110; }
        /* 屬性：主體＋沿刀勢噴飛＋地面殘留 */
        if (E) { const n = el === 'ice' ? (burst ? 9 : 4) : burst ? 26 : 14; if (E.crys) for (let j = 0; j < (burst ? 5 : 3); j++) frost(x + rnd(-20, 20) * U, y + rnd(-15, 15) * U, rnd(-0.5, 0.5) * U, rnd(-0.3, 0.1) * U, U, burst ? 1.3 : 1);
          if (E.crys) IMP.push({ k: 'crys', x, y, t: 0, life: burst ? 240 : 170, s: burst ? 1.0 : 0.65, rot: ang, seed: Math.random() * 1e3, U, el });
          if (E.big) sprP(el, E.big, x, y, 0, 0, U, { big: (burst ? 1.9 : 1.3) * (el === 'thunder' ? 0.65 : 1), life: burst ? 320 : 240 });
          if (E.ring) sprP(el, E.ring, x, y, 0, 0, U, { big: burst ? 1.6 : 1.1 });
          if (E.gust) for (let j = 0; j < 2; j++) sprP(el, E.gust, x + Math.cos(ang) * 40 * U, y + rnd(-20, 20) * U, Math.cos(ang) * 6 * U, Math.sin(ang) * 2 * U, U);
          for (let j = 0; j < n; j++) { const key = E.hit[j % E.hit.length], a = ang + rnd(-0.75, 0.75) * (Math.random() < 0.2 ? 2 : 1), sp = rnd(5, burst ? 13 : 9) * U; sprP(el, key, x + rnd(-8, 8) * U, y + rnd(-8, 8) * U, Math.cos(a) * sp, Math.sin(a) * sp - rnd(1, 3) * U, U, { big: rnd(1, burst ? 1.6 : 1.3), gy: e.y }); }
          groundPatch(el, e.x - S.f * 10 * U, e.y, U, burst ? 3 : 2, burst);
          if (burst && E.mist) for (let j = 0; j < 4; j++) sprP(el, E.mist, x + rnd(-30, 30) * U, y + rnd(-20, 10) * U, rnd(-0.6, 0.6) * U, -rnd(0.2, 0.6) * U, U); }
        elHit(el, x, y, U, burst); if (burst) elSlam(el, e.x, e.y, U);
        if (d.wp.seq && d.fin && !d.xcr) cur.kbH = { e, kb: e.kb || 0 };   /* 薙刀收尾：這一刀先不擊退，留給第二刀大橫掃 */
        ensureDrv(); return true; } catch (err) { console.warn('slashfx hit', err); return hit0.apply(this, arguments); } };
    /* ---------- 打刀招式／技／秘傳也改用新刀光（r3.523.0）：舊的 KF.smear／WFX.arc／VX.ribbon 參數換算成新網格刀光；受擊改新命中 ---------- */
    const KU = 230 / 0.9, nonNorm = () => { const A = G.H && G.H.act; return !!(A && (wid() === 'katana' || wid() === 'nodachi' || (wid() === 'naginata' || (wid() === 'yari' && (A.kind !== 'ult' || (A.mvx && A.mvx.hd))))) && !normAct() && ready()); };   /* r3.531.0：秘傳的 kind 也是 ult，要算進來（只排除真正的奧義） */   /* r3.529.0：薙刀（奧義除外）也換 */   /* r3.526.0：長槍（奧義除外）也換 */   /* r3.525.0：野太刀一起換 */
    /* r3.739.0 野太刀交接外形：弧線／縱比／傾角／帶寬照交接圖量出（[cx, cy, 縱比, 傾角, 起角, 收角, 外半徑, 帶寬, 徑向, 平均刀身粗細（佔帶寬）]；徑向＝內緣往中心等比縮（捲曲的刀光不會折到）），位置照交接圖（相對角色腳底），等比放大到剛好放進原本那一刀的外框；
     *  出現時機、速度、刀身畫法、火舌、燒散都沿用原本那一刀。sx_ndp_*：沿弧 256 段的外緣／內緣，只用來裁出交接輪廓 */
    const NDS = {"A01":[1.0195,0.5601,0.32,0.0,3.4046,-1.4025,1.2682,0.6127,1,0.425],"A03":[1.0368,-24.4592,1.0,0.0,-1.6035,-1.5255,25.1276,0.2523,0,0.424],"A04":[0.9737,0.4685,0.25,0.0,0.3226,4.7315,1.2782,0.6852,1,0.361],"A05":[-0.0753,0.4369,0.2787,-0.0419,3.1416,-3.2044,1.6075,0.4188,0,0.262],"A06":[-14.6618,-18.7119,1.0,0.0,-0.8532,-0.933,25.0752,0.1558,0,0.543],"A07":[1.2706,0.2738,0.32,0.0,-1.3621,2.4459,0.9759,0.6429,1,0.418],"A09":[-1.9042,0.7796,0.2,0.0,0.9565,-0.271,3.7242,0.5919,1,0.238],"B04":[0.0322,0.557,0.2845,-0.0835,3.1416,-3.2044,1.5386,0.4109,0,0.225],"B05":[0.9768,0.5618,0.32,0.0,-1.3323,2.4728,1.2344,0.4237,1,0.369],"M01":[1.0748,0.5974,0.25,0.0,-1.4435,3.262,1.3908,1.0994,1,0.372],"M02":[0.6969,0.5999,0.25,0.0,-0.6784,2.0913,1.4101,0.3565,1,0.502],"M03":[1.4713,1.238,1.0,0.0,1.4126,3.314,1.2881,0.2573,1,0.485],"M04":[0.9499,0.1977,0.32,0.0,3.6757,0.3199,0.9558,0.9328,1,0.356],"M05":[0.9235,0.4437,0.32,0.0,2.4462,-0.2673,1.2908,0.3099,1,0.466],"M06":[-0.0207,0.5164,0.2671,-0.1071,3.1416,-3.2044,1.596,0.2885,0,0.305],"M07":[19.9752,-15.8408,1.0,0.0,-2.4595,-2.3823,25.2426,0.4668,0,0.332],"M08":[-22.3096,-8.8627,1.0,0.0,-0.4236,-0.3588,25.1596,0.2571,0,0.521],"M09":[-13.7662,-19.43,1.0,0.0,-0.9075,-0.981,25.1341,0.3754,0,0.502],"P01":[22.5371,-11.9282,1.0,0.0,-2.5673,-2.6494,25.211,0.346,0,0.246],"P02":[0.6419,0.7862,1.0,0.0,-1.8692,0.8963,0.9859,0.4813,1,0.407],"P03":[-0.0207,0.4577,0.2793,-0.1225,3.1416,-3.2044,1.3554,0.2581,0,0.283],"P04":[0.159,0.4218,0.289,-0.0536,3.1416,-3.2044,1.5452,0.3733,0,0.231],"P06":[0.8227,-24.332,1.0,0.0,-1.5048,-1.6085,25.0694,0.1392,0,0.496],"P07":[-17.5904,-16.2311,1.0,0.0,-0.6978,-0.7929,25.3316,0.5985,0,0.362],"P09":[1.0994,-24.4399,1.0,0.0,-1.6204,-1.5148,25.063,0.1322,0,0.46],"S01":[-0.0094,0.5024,0.2093,-0.1658,3.1416,-3.2044,1.452,0.2849,0,0.338],"S02":[0.0706,0.492,0.3238,-0.056,3.1416,-3.2044,1.4362,0.3433,0,0.249],"S03":[-0.1032,0.4818,0.249,-0.0442,3.1416,-3.2044,1.4283,0.3366,0,0.302],"S04":[3.1337,1.0351,0.4,0.0,3.4647,2.1095,2.9678,0.2471,1,0.456],"S05":[0.4286,1.3558,1.0,0.0,0.0071,1.7411,1.3197,0.2609,1,0.416],"S06":[0.5281,0.6915,1.0,0.0,-1.6433,1.3056,0.8101,0.2597,1,0.546],"S07":[0.8589,0.782,1.0,0.0,1.2023,-2.4499,0.9554,0.2947,1,0.567],"S08":[-16.683,-16.971,1.0,0.0,-0.7427,-0.8242,25.0448,0.0837,0,0.612],"S09":[18.3723,-17.5015,1.0,0.0,-2.2915,-2.3715,25.1215,0.2476,0,0.289],"U03":[0.7443,0.4981,1.0,0.0,-2.0043,0.4406,1.2998,0.4578,1,0.332]};
    for (const id in NDS) { const n = 'ndp_' + id, im = new Image(); im.onload = () => { IM[n] = im; }; im.src = 'a/p/sx_' + n + '.png'; }
    function bbOf(d) { const S = { x: 0, y: 0, f: 1, u: 1 }; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i <= 48; i++) { const a = d.a0 + (d.a1 - d.a0) * i / 48; for (const r of [d.R, Math.max(0, d.R - d.bw)]) { const p = slP(S, d.c, a, r); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } } return [x0, y0, x1, y1]; }
    function ndShape(sl, id) { const A = NDS[id]; if (!A || !IM['ndp_' + id] || G.KTSLASH === false) return; const d0 = sl.d, Bo = bbOf(d0), span = Math.abs(A[5] - A[4]);
      const d = Object.assign({}, d0, { c: [A[0] * KU, A[1] * KU, A[2], A[3], undefined, 0, 1, 1], a0: A[4], a1: A[5], R: A[6] * KU, bw: A[7] * KU, sp: 0, tl: span, flat: 1, rad: A[8] ? 1 : 0, ft: A[9] || 1, msk: 'ndp_' + id, noWsz: 1 });   /* 位置照交接圖（相對角色腳底） */
      const Bh = bbOf(d), k = Math.min((Bo[2] - Bo[0]) / Math.max(1e-6, Bh[2] - Bh[0]), (Bo[3] - Bo[1]) / Math.max(1e-6, Bh[3] - Bh[1]));   /* 等比放大到剛好放進原本那一刀的外框（寬高都不超過原本） */
      const mx = (Bh[0] + Bh[2]) / 2, my = (Bh[1] + Bh[3]) / 2; d.c[0] = mx + (d.c[0] - mx) * k; d.c[1] = -my + (d.c[1] + my) * k; d.R *= k; d.bw *= k;   /* 以交接圖中心為準放大（中心位置不變） */
      d.ft = Math.min(1, Math.max(A[9] || 1, d0.bw / Math.max(1, d.bw)));   /* 外緣火舌寬度不小於原本刀光（避免火舌被壓成細線） */
      if (span > 5.5) { d.mai = 1; d.mai2 = 1; } else { delete d.mai; delete d.mai2; const b = bbOf(d), fx = 0.5 * KU; if (b[0] < fx) d.c[0] += fx - b[0]; }   /* 非迴旋刀光整把在角色前方（後緣含外緣火舌不碰到角色身體：身前 0.5 身高） */
      sl.d = sl.adj = d; if (G.H && G.H.act) G.H.act._ndk = 1; }
    /* r3.740.0 打刀交接元件改走原本刀光畫法（同野太刀 r3.739.0）：弧形元件的弧線／縱比／傾角／帶寬照交接圖量出（[cx, cy, 縱比, 傾角, 起角, 收角, 外半徑, 帶寬, 徑向, 平均刀身粗細]），
     *  位置與大小照交接表（同元件：寬 ×1.2、上限 2.34／1.52 身高）；刀身、屬性外緣（火舌／浪／冰刺／風絲／雷紋）、燒散走普攻同一支著色器。直線／十字／星形／花瓣類元件照舊用元件圖 */
    const KTS = {"A01":[0.7765,0.5169,0.2379,-0.0424,3.1416,-3.2044,0.8654,0.3158,1,0.426],"A02":[1.3484,1.1588,1.0,0.0,3.0206,1.5743,0.9961,0.1853,1,0.243],"A03":[1.3701,0.0851,1.0,0.0,-3.0606,-1.5879,0.9958,0.1689,1,0.292],"A04":[1.4417,-24.5001,1.0,0.0,-1.5682,-1.6194,25.0293,0.0549,0,0.511],"A05":[0.5446,0.5266,1.0,0.0,-1.9983,0.7758,0.6997,0.1796,1,0.398],"A06":[0.372,0.5641,0.32,0.0,-1.0402,1.8302,1.1361,0.2345,1,0.419],"A07":[-18.6049,-14.8913,1.0,0.0,-0.6501,-0.7061,25.088,0.1293,0,0.25],"A08":[-0.0088,0.4753,0.2632,-0.0204,3.1416,-3.2044,1.3545,0.4699,1,0.379],"A09":[0.8835,0.6389,0.32,0.0,-0.4101,2.7344,0.7785,0.2746,1,0.467],"M01":[0.7752,0.5963,0.4,0.0,-0.737,2.537,0.9066,0.4196,1,0.318],"M02":[-0.1931,0.5482,0.25,0.0,1.071,-1.0128,1.699,0.4028,1,0.473],"M04":[0.5119,0.9745,1.0,0.0,-0.1791,1.8818,0.8805,0.2844,1,0.376],"M05":[0.0323,0.5267,0.2222,0.0055,3.1416,-3.2044,1.2962,0.5452,1,0.432],"M06":[1.1246,0.8443,1.0,0.0,3.3212,1.1265,0.7557,0.2226,1,0.297],"M07":[-19.0419,-14.3876,1.0,0.0,-0.6173,-0.6785,25.1476,0.3196,0,0.386],"M08":[0.6838,0.6246,1.0,0.0,1.4352,-1.2022,0.6041,0.1827,1,0.443],"M09":[18.9317,-16.5852,1.0,0.0,-2.3556,-2.4082,25.0726,0.1226,0,0.414],"P01":[-23.5562,-0.3214,1.0,0.0,-0.0139,-0.0647,25.1537,0.3552,0,0.284],"P02":[-15.926,-17.7841,1.0,0.0,-0.7993,-0.8595,25.0813,0.1289,0,0.427],"P05":[1.0105,0.7183,1.0,0.0,0.8249,3.9684,0.7541,0.2656,1,0.406],"P06":[-17.639,-16.1174,1.0,0.0,-0.7059,-0.7676,25.0862,0.2138,0,0.293],"P07":[0.7315,0.7387,1.0,0.0,2.1288,-0.508,0.7372,0.3868,1,0.221],"P08":[0.4893,0.332,1.0,0.0,0.2287,-1.7373,0.8848,0.2576,1,0.316],"S02":[1.0508,0.5874,0.32,0.0,-3.3909,0.857,1.0661,1.0188,1,0.442],"S04":[0.0811,0.5906,0.2542,-0.0858,3.1416,-3.2044,1.1376,0.6753,1,0.241],"S07":[0.4843,0.8022,0.8,0.0,1.769,-0.4056,0.8846,0.2815,1,0.334],"S08":[1.2634,0.9372,0.8,0.0,3.3753,1.4708,1.0923,0.3591,1,0.242],"S09":[0.6876,0.593,0.25,0.0,-1.1263,1.911,1.3449,0.7388,1,0.272],"U02":[18.1044,-17.7308,1.0,0.0,-2.3548,-2.2986,25.1618,0.3519,0,0.253],"U03":[-17.6014,-16.4311,1.0,0.0,-0.7185,-0.7764,25.2045,0.3684,0,0.283],"U09":[0.6819,0.8453,0.8,0.0,0.1878,2.7986,0.9418,0.5203,1,0.204]}, KTRING = { M05: 1, A08: 1, S04: 1 };
    for (const id in KTS) { const n = 'ktp_' + id, im = new Image(); im.onload = () => { IM[n] = im; }; im.src = 'a/p/sx_' + n + '.png'; }
    function ktMesh(id, x, y, f, o) { const A = KTS[id], D = KTD[id], im = IM['kt_' + id]; if (!A || !D || !im || !IM['ktp_' + id]) return null;
      const span = Math.abs(A[5] - A[4]), sl = freeSlash({ a0: A[4], a1: A[5], r: 1, x, y, f, dur: Math.max(2, Math.min(5, D[5] * 0.4)), life: D[5] + 4 }); if (!sl) return null;
      let s = Math.min(1.2, 2.34 / D[2]); const hh = D[2] * s * im.height / im.width * D[3]; if (hh > 1.52) s *= 1.52 / hh;
      const cx = D[0] * KU, cu = D[1] * KU, d = Object.assign({}, sl.d, { c: [cx + (A[0] * KU - cx) * s, cu + (A[1] * KU - cu) * s, A[2], A[3], undefined, 0, 1, 1], a0: A[4], a1: A[5], R: A[6] * KU * s, bw: A[7] * KU * s, sp: 0, tl: span, flat: 1, rad: A[8] ? 1 : 0, ft: A[9] || 1, msk: 'ktp_' + id, noWsz: 1, noTier: 1, nothn: 1 });
      d.ft = Math.min(1, Math.max(A[9] || 1, sl.d.bw / Math.max(1, d.bw)));   /* 外緣火舌寬度不小於原本刀光（避免火舌被壓成細線） */   /* 打刀交接元件：雷屬性不加細電紋 */
      if (KTRING[id]) { d.mai = 1; d.mai2 = 1; } else { delete d.mai; delete d.mai2; }
      if (o.at) { const U = sl.S.u; sl.S.x = o.at[0] - f * cx * U; sl.S.y = o.at[1] + cu * U; }
      if (o.mx) { sl.mx = o.mx; sl.x0 = sl.S.x; sl.mxT = (o.mxT || 12) * MS; }
      sl.d = sl.adj = d; return sl; }
    /* r3.740.0 筆跡刀光（居合・瞬「拔跡」、一閃「刃界」）：外形由 sx_brp_*（沿筆畫 256 段的筆壓外緣／內緣、飛白斷點），刀身／屬性外緣／燒散走原本刀光畫法。
     *  o：{ id, x, y, f, c:[cx, 上移, 縱比, 傾角]（身高單位）, a0, a1, R, W（身高單位）, dur（格）, hold（ms）, mai, ft（外緣寬度倍率）, ink（純墨筆跡） } */
    for (const id of ['X01', 'X02', 'X03']) { const n = 'brp_' + id, im = new Image(); im.onload = () => { IM[n] = im; }; im.src = 'a/p/sx_' + n + '.png'; }
    function brush(o) { if (!IM['brp_' + o.id] || G.KTSLASH === false) return null; const dur = o.dur || 3, sl = freeSlash({ a0: o.a0, a1: o.a1, r: 1, x: o.x, y: o.y, f: o.f, dur, life: dur + 8 }); if (!sl) return null;
      const d = Object.assign({}, sl.d, { c: [o.c[0] * KU, o.c[1] * KU, o.c[2], o.c[3] || 0, undefined, 0, 1, 1], a0: o.a0, a1: o.a1, R: o.R * KU, bw: o.W * KU, sp: 0, tl: Math.abs(o.a1 - o.a0), flat: 1, rad: 0, ft: o.ink ? 0.02 : o.ft || 1, inkOnly: o.ink ? 1 : 0, msk: 'brp_' + o.id, noWsz: 1, noTier: 1, nothn: 1, tex: 'fx_heavy', fv: 1, D: dur * MS, hold: o.hold || 90 });
      d.life = d.D + d.hold + 260; if (o.mai) { d.mai = 1; d.mai2 = 1; } else { delete d.mai; delete d.mai2; } sl.d = sl.adj = d; return sl; }
    function freeSlash(o) { const H = G.H, y = o.y === undefined ? H.y : o.y, U = uAt(y), f = o.f || o.face || H.face || 1, span = o.a1 - o.a0, tier = o.tier || (o.lv === 'heavy' ? 1 : 0) + (o.lv === 'hiden' ? 2 : 0);
      const nd = wid() === 'nodachi', dur = Math.max(Math.max(3, Math.min(10, o.dur || o.sw || 4)) * (nd ? 1.4 : wid() === 'naginata' ? 1.25 : 1), Math.min(16, Math.abs(span) / 0.6)),   /* r3.629.0：大角度／整圈迴旋限制每格最多轉 0.6 弧度（整圈約 10 格，連續迴旋（大車輪每 10 格一圈）剛好接上）（原本整圈 4 格轉完＝每格跳 90°，看起來一段一段） */ life = Math.max(dur + 6, o.life || dur + 10), W = nd ? WPN.nodachi : WPN.katana;   /* 野太刀：慢、大、重 */
      const d = { c: [0, (o.cy === undefined ? 0.55 : o.cy) * KU, o.sq === undefined ? 0.6 : o.sq, o.rot || 0, undefined, 0, 1, 1], a0: o.a0, a1: o.a1, R: (o.r || 1.2) * KU * (nd ? 1.12 : 1), sp: 0, bw: Math.min(1.1, o.w || 0.32) * KU * (nd ? 1.35 : 1.15), h0: 0.6, pk: 0.3, hq: 0.5,
        tl: Math.abs(span) > 5.5 ? Math.abs(span) : Math.min(Math.abs(span), o.trail || 2.4),   /* r3.629.0：整圈迴旋拖尾＝整圈，轉完是一個完整的圓再收 */ D: dur * MS, hold: Math.max(nd ? 150 : 70, (life - dur) * MS * (nd ? 0.9 : 0.6)), tex: tier || nd ? 'fx_heavy' : 'fx_light', fv: tier || nd ? 1 : 0, ez: nd ? 'heavy' : undefined, heavy: tier > 1, hm: [], wp: W, free: 1, io: rnd(-0.32, 0.32), iw: rnd(0.1, 0.2) };
      if (o.mai) { d.mai = 1; d.mai2 = 1; }
      if (Math.abs(span) > 5.5) d.hold = Math.max(d.hold, 160);   /* r3.629.0：整圈轉完停留一下 */
      { const wd = wid(); if (Math.abs(span) > 5.5) { d.mai = 1; d.mai2 = 1; d.c[1] = Math.max(0.45 * KU, d.c[1]); d.c[2] = Math.max(0.14, Math.min(0.3, d.c[1] * 0.85 / Math.max(1, d.R))); }   /* r3.629.0：壓扁程度依半徑：前緣剛好在腳上方，不穿到地下 */   /* r3.605.0：整圈迴旋一律腰高、壓扁、後半圈在身後（不在腳下） */
        d.c[3] += rnd(-0.09, 0.09); d.R *= rnd(0.93, 1.07); d.c[1] += rnd(-6, 6);   /* r3.605.0：技能／招式刀光每次輕微變化（角度、大小、高度） */
        const FD = { katana: 50, naginata: 80, nodachi: 120 }[wd] || 80;   /* 連續斬擊一刀一刀：前一刀收掉的速度（打刀快、野太刀慢） */
        if (o.solo || (o.solo !== 0 && (wd === 'katana' || wd === 'nodachi'))) { d.solo = 1; for (const p of SL) if (p.d.solo && p.t > 50 && p.t < p.d.life) { const h = Math.max(0, p.t - p.d.D); if (h < p.d.hold) { p.d.hold = h; p.d.life = Math.min(p.d.life, p.d.D + h + FD); } } } }   /* r3.604.0：連續斬擊一刀一刀：新的一刀出來時，前一刀快速收掉 */   /* r3.604.0：迴旋刀光（後半圈畫在人物後面；不長第二圈、腳下不放圈） */
      d.life = d.D + d.hold + 260; const sl = { d, S: { x: o.follow ? H.x : (o.x === undefined ? H.x : o.x), y, f, u: U }, el: curEl(), t: 0, si: 0 }; sl.carry = EFX[sl.el] && EFX[sl.el].carry ? 6 : 0; sl.tier = tier; if (sl.frR == null) { sl.frR = frRoll(sl.el); sl.wph = TU().rph ? rnd(0, 6.2832) : 0; } SL.push(sl); v2adj(sl); if (o.msk) ndShape(sl, o.msk); ensureDrv(); return sl; }   /* v2：重擊／秘傳刀光 ×1.1；o.msk＝換成交接外形 */
    function genHit(e, lv) { const k = KY(e.y), U = uAt(e.y), el = curEl(), E = EFX[el], f = G.H.face || 1, x = e.x - f * 6 * U, y = e.y - 0.55 * k * Math.min(1.6, e.ratio || 1) - (e.lz || 0), big = lv === 'heavy' || lv === 'hiden';
      IMP.push({ k: 'star', x, y, t: 0, life: big ? 170 : 120, s: big ? 1.15 : 0.8, rot: rnd(0, PI), U, el }, { k: 'spr', img: 'fx_spikes', x, y, t: 0, life: 200, rot: (f > 0 ? -0.6 : PI + 0.6) + rnd(-0.3, 0.3), s: big ? 0.5 : 0.4, sx0: 0.3, sx1: 1.15, mode: 'lighter', col: '#ffffff', ink: true, U, el });
      if (big) IMP.push({ k: 'burst', x, y, t: 0, life: 280, s: 0.7, rot: rnd(-0.3, 0.3), U, el });
      if (E && el !== 'none') { elHit(el, x, y, U, big); for (let j = 0; j < (big ? 12 : 6); j++) { const a = (f > 0 ? -0.4 : PI + 0.4) + rnd(-0.9, 0.9), sp = rnd(4, big ? 10 : 7) * U; sprP(el, E.hit[j % E.hit.length], x, y, Math.cos(a) * sp, Math.sin(a) * sp - rnd(1, 3) * U, U, { big: rnd(0.8, 1.2), gy: e.y }); } }
      ensureDrv(); }
    { const kf0 = G.KF.smear; G.KF.smear = function (o) { if (nonNorm() && o) { try { freeSlash(o); return; } catch (e) { console.warn('slashfx free', e); } } return kf0.apply(this, arguments); };
      const ar0 = G.WFX.arc; G.WFX.arc = function (o, Rk) { if (nonNorm() && o && o.free) { try { freeSlash(Object.assign({}, o, { r: Math.max(o.r || 0, Rk || 0) || 1.3 })); return; } catch (e) { console.warn('slashfx free', e); } } return ar0.apply(this, arguments); };
      const sw0 = G.WFX.swing; G.WFX.swing = function (o) { if (V2() && nonNorm() && o && o.free) { try { freeSlash(Object.assign({}, o, { r: o.R || 1.7, sq: o.sq || 1 })); return; } catch (e) { console.warn('slashfx swing', e); } } return sw0.apply(this, arguments); };   /* v2：長槍招式／秘傳的槍擺（WFX.swing 直接呼叫內部 arc，繞過上面的 hook）也改新刀光 */
      const ms0 = G.WFX.msmear; G.WFX.msmear = function (o) { if (nonNorm() && o) { try { freeSlash(o); return; } catch (e) { console.warn('slashfx free', e); } } return ms0.apply(this, arguments); };
      const VX = G.VX, rb0 = VX && VX.ribbon; if (rb0) VX.ribbon = function (o) { if (nonNorm() && o && (o.life || 0) > 0) { try { freeSlash(Object.assign({}, o, { f: o.face, dur: o.sw })); return {}; } catch (e) { console.warn('slashfx free', e); } } return rb0.apply(this, arguments); };
      const im0 = VX && VX.impact; if (im0) VX.impact = function (e, lv) { if (e && nonNorm() && !NOIMP) { try { G.hitstop = Math.max(G.hitstop || 0, lv === 'hiden' ? 6 : lv === 'heavy' ? 5 : lv === 'mid' ? 3 : 2); if (lv === 'heavy' || lv === 'hiden') SC.shake = Math.max(SC.shake || 0, lv === 'hiden' ? 4 : 2); e.flash = 4; genHit(e, lv); if (V2()) { const U = uAt(e.y); v2Burst(curEl(), e.x, e.y - 40 * U, U, G.H.face || 1, lv === 'hiden' ? 1.4 : lv === 'heavy' ? 1.1 : 0.7); } return; } catch (x) { console.warn('slashfx imp', x); } } return im0.apply(this, arguments); }; }
    /* ---------- 打刀點綴改色（r3.524.0）：殘月藍色盤（碎光、月牙、燕形劍氣、斬痕、聚氣…）改成跟勾玉屬性走；預設無屬性＝白金＋墨；光柱不動 ---------- */
    const KPAL = { none: { ink: '28,22,16', deep: '120,98,60', mid: '214,196,150', lite: '248,240,218', ice: '255,248,230', hot: '255,252,242', fog: '180,170,150', core: '255,252,242' },
      water: { ink: '20,45,140', deep: '40,95,230', mid: '95,155,255', lite: '170,205,255', ice: '150,210,255', hot: '225,238,255', fog: '130,165,225', core: '235,244,255' },
      fire: { ink: '70,22,10', deep: '175,60,22', mid: '240,128,48', lite: '255,200,120', ice: '255,170,90', hot: '255,236,200', fog: '150,122,98', core: '255,240,215' },
      ice: { ink: '22,42,56', deep: '79,179,240', mid: '159,220,255', lite: '232,247,255', ice: '200,240,255', hot: '245,252,255', fog: '190,215,235', core: '250,254,255' },
      thunder: { ink: '30,16,53', deep: '123,44,191', mid: '176,124,255', lite: '228,212,255', ice: '210,190,255', hot: '246,240,255', fog: '154,143,196', core: '248,244,255' },
      wind: { ink: '21,51,27', deep: '31,138,58', mid: '76,207,98', lite: '200,245,190', ice: '166,238,156', hot: '244,255,240', fog: '160,190,150', core: '244,255,240' } };
    let palEl = null, palW = null, EMB0 = null, LAN0 = null, GAL0 = null, HOL0 = null; const palSync = () => { if (!G.SAVE.data) return; const w = wid(), EM = G.KF && G.KF.PAL && G.KF.PAL.ember; if (EM && !EMB0) EMB0 = Object.assign({}, EM);
      if (w !== 'nodachi' && palW === 'nodachi' && EM && EMB0) { Object.assign(EM, EMB0); palEl = null; }
      const LA = G.KF && G.KF.PAL && G.KF.PAL.lance; if (LA && !LAN0) LAN0 = Object.assign({}, LA); if (w !== 'yari' && palW === 'yari' && LA && LAN0) { Object.assign(LA, LAN0); palEl = null; }
      const GA = G.KF && G.KF.PAL && G.KF.PAL.gale; if (GA && !GAL0) GAL0 = Object.assign({}, GA); if (w !== 'naginata' && palW === 'naginata' && GA && GAL0) { Object.assign(GA, GAL0); palEl = null; }
      const HO = G.KF && G.KF.PAL && G.KF.PAL.holy; if (HO && !HOL0) HOL0 = Object.assign({}, HO); if (w !== 'yumi' && palW === 'yumi' && HO && HOL0) { Object.assign(HO, HOL0); palEl = null; }   /* r3.527.0：長槍秘傳點綴（lance 色盤）也跟勾玉 */   /* 換掉野太刀：赤金色盤還原 */
      if (w !== 'katana' && w !== 'nodachi' && w !== 'yari' && w !== 'naginata' && w !== 'yumi') { palW = w; return; } const el = curEl(); if (el === palEl && w === palW) return; palEl = el; palW = w; const P = KPAL[el] || KPAL.none;
      const tgt = w === 'nodachi' ? [EM] : w === 'yari' ? [LA] : w === 'naginata' ? [GA] : w === 'yumi' ? (curEl() === 'none' ? (HO && HOL0 && Object.assign(HO, HOL0), []) : [HO]) : [G.KF && G.KF.PAL && G.KF.PAL.moon, G.KF && G.KF.BL, G.KT && G.KT.BL]; for (const o of tgt) if (o) for (const k in P) if (k in o || o === (G.KF.PAL && G.KF.PAL.moon)) o[k] = P[k]; };
    setInterval(palSync, 250);
    { const VX = G.VX, RC = { cut: 1, glow: 1, ring: 1, thrust: 1, spark: 1, streak: 1, bolt: 1, wind: 1 };   /* 秘傳／技直接指定顏色的點綴也換成屬性色（光柱 beam、碎石 shard 不動） */
      for (const nm in RC) { const f0 = VX && VX[nm]; if (!f0) continue; VX[nm] = function (o) { if (o && nonNorm()) { const P = KPAL[curEl()] || KPAL.none; o = Object.assign({}, o); if (o.col) o.col = nm === 'cut' ? P.lite : P.mid; if (o.glowC) o.glowC = P.deep; if (o.edge) o.edge = P.lite; if (o.tip) o.tip = P.hot; arguments[0] = o; } return f0.apply(this, arguments); }; } }
    /* 給招式用：在世界座標放一張元件圖（含墨底），屬性色跟勾玉 */
    function fxSpr(img, x, y, o) { if (!ready() || !IM[img]) return; const U = uAt(y), el = curEl(); RS(img, x, y, U, o && o.f || 1, el, Object.assign({ col: rampAt(el, el === 'none' ? 0.5 : 0.3) }, o || {})); }   /* r3.528.0：無屬性也走白金色階（原本寫死白色） */
    /* r3.527.0：直刺元件用——屬性色、沿刺線噴屬性粒子＋槍尖屬性命中光 */
    const elCol = q => { const el = curEl(); return el === 'none' ? null : rampAt(el, q === undefined ? 0.25 : q); };
    function stabFx(x0, y, f, L, ang) { if (!ready()) return; const el = curEl(), E = EFX[el], U = uAt(y), ca = Math.cos(ang || 0), sa = Math.sin(ang || 0), tx = x0 + f * ca * L, ty = y + sa * L;
      if (E && el !== 'none' && E.spray.length) { for (let j = 0; j < 16; j++) { const q = rnd(0.15, 1), px = x0 + f * ca * L * q, py = y + sa * L * q; sprP(el, E.spray[j % E.spray.length], px, py, f * ca * rnd(2, 6) * U, (sa * rnd(2, 6) - rnd(0.5, 2)) * U, U, { big: rnd(0.8, 1.3), gy: y + 0.55 * KY(y) }); } elHit(el, tx, ty, U, false); }
      for (let j = 0; j < 6; j++) { const q = rnd(0.4, 1); PT.push({ inkD: 1, x: x0 + f * ca * L * q, y: y + sa * L * q, vx: f * ca * rnd(2, 6) * U, vy: (rnd(-2, 1)) * U, g: 0.22, U, t: 0, life: rnd(350, 560), r: rnd(1, 3), rot: 0, vr: 0, el, key: '' }); } ensureDrv(); }
    /* r3.528.0：直刺元件（探海長刺／槍影）跟刀光同一套上色：墨底 → 屬性外光 → 主色 → 白芯；不再寫死白色 */
    function stab(img, x0, y, f, L, ang, o) { if (!ready() || !IM[img]) return; o = o || {}; if (hdOn()) { const lf = o.life || 360; yvAdd(x0, y, f * Math.cos(ang || 0), Math.sin(ang || 0), L, lf * 0.35, lf * 0.3, o.big || 1); }   /* v2：秘傳槍氣也套屬性效果 */ const el = curEl(), U = uAt(y), s = L / Math.max(1, IM[img].width * U), b = o.big || 1, life = o.life || 360, rot = ang || 0, base = { f, rot, ax: 0, sx0: o.sx0 === undefined ? 0.3 : o.sx0, sx1: 1, fi: 0.05, fl: o.fl };
      RS(img, x0, y, U, f, el, Object.assign({}, base, { s: s * 1.02, sy: 2.0 * b * (o.sy || 1), life, col: rampAt(el, el === 'none' ? 0.7 : 0.55), mode: 'lighter', a: 0.55, ink: 0.55 }));
      RS(img, x0, y, U, f, el, Object.assign({}, base, { s, sy: 1.1 * b * (o.sy || 1), life: life * 0.85, t: -10, col: rampAt(el, el === 'none' ? 0.45 : 0.28), mode: 'lighter', a: 0.9, ink: 0 }));
      RS(img, x0, y, U, f, el, Object.assign({}, base, { s: s * 0.9, sy: 0.35 * b * (o.sy || 1), life: life * 0.6, t: -25, col: '#ffffff', mode: 'lighter', a: 0.85, ink: 0, sx0: 0.5 }));
      if (!o.noFx) stabFx(x0, y, f, L, rot); }
    /* r3.529.0：指定普攻刀光（例：薙刀全周圓舞 ngmai）給技能用 */
    function spawnK(k, x, y, f, heavy) { if (!ready() || !TR[k]) return null; const c0 = cur; FORCE = k; try { return spawn(!!heavy, x, y, f, ''); } finally { FORCE = null; cur = c0; } }
    /* r3.530.0：金戒指分身出手也有普攻刀光（分身沒有走普攻時間軸，原本揮了看不到刀光） */
    function cloneFx(x, y, f, i) { if (!ready()) return; const w = wid(); if (w === 'yari') { stab('ng_C1', x + f * 0.2 * KY(y), y - 0.55 * KY(y), f, 2.0 * KY(y), 0, { life: 300, noFx: 1 }); return; } if (!WPN[w] || w === 'yumi' || w === 'teppo') return;
      const c0 = cur; try { spawn((i % 3) === 2, x, y, f, 'normal_' + ((i % 3) + 1)); } finally { cur = c0; } }
    /* r3.531.0：給手繪秘傳用——直接在 ctx 畫一張上色的元件圖（三層：墨底／屬性色／白芯） */
    function drawSpr(ctx, img, x, y, w, rot, a, fl) { const im = IM[img]; if (!im || a <= 0.01) return; if (img === 'ng_A1' && V2() && fl === undefined && Math.random() < 0.7) { const U = uAt(y), r = w / 3; try { elDot(curEl(), x + rnd(-r, r) * 0.8, y + rnd(-r, r) * 0.8, U); elDot(curEl(), x + rnd(-r, r) * 0.8, y + rnd(-r, r) * 0.8, U); } catch (e) { } }   /* v2：薙刀弦月沿途撒該屬性粒子 */ const el = curEl(), h = w * im.height / im.width;
      const L = [['#1a1410', 'source-over', 0.45, 1.06], [rampAt(el, el === 'none' ? 0.45 : 0.28), 'lighter', 0.95, 1.0], ['#ffffff', 'lighter', 0.55, 0.92]];
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); if (fl) ctx.scale(-1, 1);
      for (const [col, mode, al, sc] of L) { const t = tint(im, img, col); ctx.globalCompositeOperation = mode; ctx.globalAlpha = al * a; ctx.drawImage(t, -w * sc / 2, -h * sc / 2, w * sc, h * sc); }
      ctx.restore(); }
    /* 魔獸化火焰吐息：血紅火流（粒子錐形、越遠越寬越淡、根部金黃→深紅→黑煙）＋沿路地火＋尾端翻捲＋命中炸火 */
    const hx2 = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)], BLD = [[0, '#fff2c8'], [0.14, '#ffc24a'], [0.38, '#f0502a'], [0.62, '#b8142c'], [0.84, '#5a0a18'], [1, '#22060c']].map(([t, c]) => [t, hx2(c)]);
    const bldCol = q => { let i = 1; while (i < BLD.length - 1 && BLD[i][0] < q) i++; const [t0, a] = BLD[i - 1], [t1, b] = BLD[i], u = Math.min(1, Math.max(0, (q - t0) / (t1 - t0))), c = a.map((v, j) => Math.round(v + (b[j] - v) * u)); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); };
    let BRF = -99;
    function breathTick(px, py, ang, L, gy, t) { if (!ready()) return; BRF = FRN;   /* 吐息期間粒子上限放寬到 200 */ const U = uAt(gy), ca = Math.cos(ang), sa = Math.sin(ang), n = 5;
      for (let i = 0; i < n + 1; i++) { const core = i < 2, life = core ? rnd(220, 320) : rnd(400, 540), sp = L / (life / 16.7) * (core ? rnd(0.5, 0.65) : rnd(1.05, 1.35)), a = ang + rnd(-0.17, 0.17);   /* 焰心（疊加、短）＋火身（正常混色才出得來深紅，越飛越大） */
        if (core) sprP('fire', 'fire_flame', px + ca * rnd(0, 8) * U, py + sa * rnd(0, 8) * U, Math.cos(a) * sp, Math.sin(a) * sp, U, { big: rnd(0.7, 1), life, g: -0.01, grow: 1.2, colF: q => bldCol(q * 0.45), rot: a + PI / 2, vr: rnd(-0.03, 0.03) });
        else sprP('fire', 'fire_smoke', px + ca * rnd(0, 8) * U, py + sa * rnd(0, 8) * U, Math.cos(a) * sp, Math.sin(a) * sp, U, { big: rnd(0.7, 1.1), life, g: -0.012, grow: 2.6, colF: q => bldCol(0.18 + q * 0.82), mode: i % 2 ? 'lighter' : 'source-over', a: i % 2 ? 0.55 : 0.7, rot: rnd(0, TAU), vr: rnd(-0.03, 0.03) }); }   /* 火身用柔邊煙團上色（不會出現硬邊碎片），一半疊加提亮 */
      if (Math.random() < 0.6) { const a = ang + rnd(-0.2, 0.2), sp = L / 28 * rnd(0.6, 1), sd = Math.random() < 0.5 ? -1 : 1; sprP('fire', 'fire_flame', px, py, Math.cos(a) * sp - sa * sd * U, Math.sin(a) * sp + ca * sd * U, U, { big: rnd(0.5, 0.8), life: rnd(300, 420), g: -0.06, grow: 0.8, colF: q => bldCol(0.2 + q * 0.6) }); }   /* 火流外緣竄出的小火舌 */
      if (Math.random() < 0.7) { const a = ang + rnd(-0.18, 0.18), sp = L / 26 * rnd(0.7, 1.2); sprP('fire', 'fire_ember', px, py, Math.cos(a) * sp, Math.sin(a) * sp, U, { big: rnd(0.25, 0.45), g: 0.02, life: rnd(420, 640), colF: q => bldCol(0.15 + q * 0.5) }); }
      if (t % 3 === 0) { const d = rnd(0.55, 1) * L, x = px + ca * d, y = py + sa * d; sprP('fire', 'fire_smoke', x, y - 10 * U, ca * rnd(1, 2) * U, -rnd(0.8, 1.6) * U, U, { big: rnd(0.8, 1.3), col: '#2a0a10', a: 0.34 }); }   /* 尾端黑紅煙 */
      if (t % 2 === 0) { const d = rnd(0.35, 1) * L, x = px + ca * d; sprP('fire', 'fire_flame', x + rnd(-10, 10) * U, gy + rnd(-6, 6) * U, rnd(-1.2, 1.2) * U, -rnd(0.6, 1.4) * U, U, { big: rnd(0.45, 0.8), life: rnd(320, 520), g: -0.04, grow: 0.6, colF: q => bldCol(0.3 + q * 0.7), mode: 'source-over', a: 0.85 }); }   /* 沿路低矮地火 */
      if (t % 4 === 0) { const x = px + ca * L, y = py + sa * L; for (let j = 0; j < 2; j++) sprP('fire', 'fire_flame', x + rnd(-14, 14) * U, y + rnd(-8, 8) * U, ca * rnd(0.3, 1) * U, -rnd(1.5, 3) * U, U, { big: rnd(0.9, 1.4), life: rnd(320, 460), g: -0.06, grow: 1.4, colF: q => bldCol(0.3 + q * 0.7), mode: 'source-over', a: 0.85 }); }   /* 射程尾端往上翻捲 */
      if (t % 18 === 0) groundPatch('fire', px + ca * rnd(0.4, 0.95) * L, gy, U, 1, false);   /* 焦痕 */
      ensureDrv(); }
    function breathHit(x, y) { if (!ready()) return; const U = uAt(y); for (let j = 0; j < 7; j++) { const a = rnd(-PI, 0), sp = rnd(1.5, 4) * U; sprP('fire', 'fire_flame', x, y, Math.cos(a) * sp, Math.sin(a) * sp - U, U, { big: rnd(0.7, 1.1), life: rnd(240, 380), grow: 1, colF: q => bldCol(0.1 + q * 0.85) }); } for (let j = 0; j < 5; j++) sprP('fire', 'fire_ember', x, y, rnd(-3, 3) * U, -rnd(1, 4) * U, U, { big: rnd(0.25, 0.4), g: 0.12, life: rnd(300, 500), colF: q => bldCol(0.2 + q * 0.5) }); ensureDrv(); }
    function breathEnd(px, py) { if (!ready()) return; const U = uAt(py); for (let j = 0; j < 4; j++) sprP('fire', 'fire_smoke', px + rnd(-6, 6) * U, py, rnd(-0.5, 1) * U, -rnd(0.6, 1.4) * U, U, { big: rnd(0.6, 1), col: '#2a0a10', a: 0.4 }); ensureDrv(); }

    /* ---------- r3.738.0 打刀交接元件（M／A／S／P／F／U／T，交接 p.3、12、13）----------
     *  ・原圖不變形（交接：「T 與新圖為已成形光痕，勿再套一層弧形變形」），只等比放大：寬＝交接寬 H ×1.2，且不超過普攻最大刀光（寬 2.34H／高 1.52H）。
     *  ・掛點、縱比、不透明度、壽命（格）照交接表；淡入 2 格、後 40% 收光。
     *  ・上色照普攻：墨底（屬性墨色）→ 屬性漸層（普攻同一張 ramp）＋乾筆墨紋 → 亮芯；雷屬性不抖動。千本櫻／櫻花亂舞用櫻色漸層。
     *  ・M05、A08、S04、S05、U01、U05 分前後片：後片畫在人物之前（深度排序），前片畫在人物之後。 */
    const KTD = {"T01":[0.8,0.19,1.12,1,0.5,5],"T02":[0.85,0.55,1.45,1,0.35,6],"M01":[0.8,0.55,1.42,0.79,0.78,8],"M02":[0.88,0.55,1.07,0.83,0.77,7],"M03":[0.85,0.15,1.46,0.5,0.74,10],"M04":[0.83,0.65,1.22,1,0.88,9],"M05":[0,0.54,2.48,0.68,0.68,11],"M06":[0.86,0.57,1.13,1,0.82,8],"M07":[0.77,0.64,1.18,1,0.89,10],"M08":[1,0.56,0.63,1,0.8,9],"M09":[0.82,0.61,1.05,1,0.86,7],"A01":[0.8,0.55,1.68,0.77,0.76,9],"A02":[0.86,0.6,1.09,1,0.69,9],"A03":[0.86,0.6,1.09,1,0.74,8],"A04":[0.86,0.5,1.42,1,0.88,6],"A05":[0.74,0.62,1.16,1,0.81,8],"A06":[0.76,0.53,1.49,1,0.82,7],"A07":[0.85,0.77,1.07,1,0.83,7],"A08":[0,0.51,2.79,0.7,0.68,10],"A09":[0.86,0.57,1.56,1,0.8,7],"S01":[0.81,0.55,1.56,1,0.86,6],"S02":[0.84,0.62,1.95,0.87,0.58,10],"S03":[0.82,0.55,2.02,1,0.84,9],"S04":[0,0.53,2.15,0.62,0.61,8],"S05":[0,0.57,2.23,0.58,0.58,10],"S06":[1.13,0.53,1.3,1,0.81,22],"S07":[0.83,0.62,1.25,1,0.83,7],"S08":[0.81,0.62,1.29,1,0.86,7],"S09":[0.86,0.55,1.63,1,0.71,7],"P01":[1.23,0.64,0.75,1,0.88,16],"P02":[0.92,0.61,1.24,1,0.74,6],"P03":[0.95,0.57,1.77,0.76,0.84,9],"P04":[0.84,0.61,1.23,1,0.69,6],"P05":[0.87,0.62,1.26,1,0.71,9],"P06":[0.81,0.62,1.29,1,0.87,8],"P07":[0.83,0.61,1.14,1,0.84,7],"P08":[0.83,0.61,1.14,1,0.84,7],"P09":[0.89,0.58,1.02,1,0.65,5],"U01":[0,0.61,1,0.95,0.56,12],"U02":[0.81,0.6,1.2,1,0.76,6],"U03":[0.81,0.6,1.2,1,0.76,6],"U04":[-0.53,0.52,1.18,1,0.46,5],"U05":[0,0.57,1.92,0.63,0.58,8],"U06":[0.94,0.61,1.36,1,0.85,9],"U07":[0.22,0.62,1.28,1,0.46,32],"U08":[0.99,0.56,0.55,1,0.9,6],"U09":[0.8,0.5,1.79,0.8,0.66,7],"F01":[-0.12,0.47,0.36,1,0.93,4],"F02":[0.96,0.55,0.34,1,0.92,5],"F03":[0.96,0.55,0.6,1,0.9,6],"F04":[0.96,0.55,0.5,1,0.93,5],"F05":[0.96,0.55,0.49,1,0.93,6],"F06":[0.75,0.27,0.92,0.72,0.86,8],"F07":[0.8,0.57,0.97,1,0.83,7],"F08":[0.36,0.58,0.55,1,0.74,5],"F09":[0.98,0.56,0.74,1,0.91,6]};   /* [X(H), 上移(H), 寬(H), 縱比, 不透明, 格] */
    const KTLY = { M05: 1, A08: 1, S04: 1, S05: 1, U01: 1, U05: 1 }, KTHIT = { F02: 0, F03: 1, F04: 0, F05: 0, F06: 1, F09: 1, M08: 1 };
    for (const id in KTD) for (const sf of KTLY[id] ? ['', '_back', '_front'] : ['']) { const n = 'kt_' + id + sf, im = new Image(); im.onload = () => { IM[n] = im; }; im.src = 'a/p/sx_' + n + '.png'; }
    const KS = []; let P3 = null, U3 = {}, buf3 = null;
    const KFS = 'precision mediump float;varying vec2 vUv;uniform sampler2D tex;uniform sampler2D ramp;uniform sampler2D nz;uniform vec3 ink;uniform float al;uniform float mode;uniform float now;uniform float sd;uniform vec2 px;' +
      'void main(){vec4 t=texture2D(tex,vUv);float a=t.a*max(max(t.r,t.g),t.b);' +
      'if(mode<0.5){float d=a;for(int i=0;i<8;i++){float an=float(i)*0.7854;vec2 o=vec2(cos(an),sin(an))*px*3.;vec4 q=texture2D(tex,vUv+o);d=max(d,q.a*max(max(q.r,q.g),q.b));}float k=d*0.5*al;if(k<0.004)discard;gl_FragColor=vec4(ink*k,k);return;}' +
      'if(a<0.004)discard;float n=texture2D(nz,vUv*vec2(2.,5.)+vec2(sd,now*0.0003)).r,n2=texture2D(nz,vUv*vec2(6.,1.5)+vec2(sd*1.7,0.)).r;' +
      'if(mode<1.5){float heat=clamp(0.4+(1.-a)*0.4+(n-0.5)*0.22+abs(vUv.x-0.5)*0.18,0.,1.);vec3 c=texture2D(ramp,vec2(heat,.5)).rgb;float st=smoothstep(0.58,0.8,n2)*smoothstep(0.25,0.6,a);c=mix(c,ink*0.85,st*0.6);float k=clamp(a*1.15,0.,1.)*al;gl_FragColor=vec4(c*k,k);return;}' +
      'float k=smoothstep(0.8,1.,a)*0.38*al*(0.8+0.4*n);gl_FragColor=vec4(vec3(k),k);}';
    const tx3 = n => { if (tSl[n]) return tSl[n]; const im = IM[n]; if (!im || !gl || !texOK) return null; const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); tSl[n] = t; return t; };
    function ks3() { if (P3) return true; if (!gl || !texOK) return false; const sh = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(o); return o; };
      const P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, KFS)); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw gl.getProgramInfoLog(P);
      for (const k of ['res', 'm0', 'm1', 'tex', 'ramp', 'nz', 'ink', 'al', 'mode', 'now', 'sd', 'px']) U3[k] = gl.getUniformLocation(P, k); buf3 = gl.createBuffer(); P3 = P; return true; }
    /* 交接元件：x、y＝角色腳底；o.at＝直接給中心點；o.pink＝櫻色；o.mx／o.mxT＝往前飛（P01） */
    function ktSpray(id, px, py, f, y, D, w, h) { const el = curEl(), U = uAt(py), Hh = G.HERO_H * SC.depth(y); w = w || D[2] * 1.2 * Hh; h = h || w * 0.4;   /* 元件附帶的屬性噴濺（火星／水花／冰屑／風葉／電光） */
      if (el !== 'none' && EFX[el]) { try { if (!(id in KTHIT) && id[0] !== 'F') { const E = EFX[el]; if (E.spray && E.spray.length) for (let j = 0; j < 8; j++) sprP(el, E.spray[j % E.spray.length], px + rnd(-0.45, 0.45) * w, py + rnd(-0.3, 0.3) * h, f * rnd(1, 4) * U, rnd(-2, 0.5) * U, U, { big: rnd(0.7, 1.1), gy: y + 0.1 * Hh }); } } catch (e) { } } }
    function ktSpr(id, x, y, f, o) { o = o || {}; const D = KTD[id]; if (!D || !ready()) return null; f = f || 1;
      if (!o.pink && KTS[id] && G.KTSLASH !== false && G.KTMESH !== false) { const sl = ktMesh(id, x, y, f, o); if (sl) { ktSpray(id, o.at ? o.at[0] : x + f * D[0] * G.HERO_H * SC.depth(y), o.at ? o.at[1] : y - D[1] * G.HERO_H * SC.depth(y), f, y, D); return sl; } }   /* r3.740.0 弧形元件走原本刀光畫法 */
      const cy = o.at ? o.at[1] : y, Hh = G.HERO_H * SC.depth(o.at ? o.at[1] + D[1] * G.HERO_H * SC.depth(cy) : y), px = o.at ? o.at[0] : x + f * D[0] * Hh, py = o.at ? o.at[1] : y - D[1] * Hh;
      const el = o.pink ? 'pink' : curEl(), U = uAt(py), base = 'kt_' + id, im = IM[base]; if (!im) return null;
      let w = Math.min(D[2] * 1.2, 2.34) * Hh, h = w * im.height / im.width * D[3]; if (h > 1.52 * Hh) { const q = 1.52 * Hh / h; w *= q; h *= q; }
      const life = D[5] * MS, sd = Math.random() * 7, layers = KTLY[id] && IM[base + '_back'] && IM[base + '_front'] ? [[base + '_back', 1], [base + '_front', 0]] : [[base, 0]];
      for (const [n, back] of layers) KS.push({ n, x: px, y: py, x0: px, w, h, f, a: D[4], life: life + 5 * MS, t: 0, el, sd, back, mx: o.mx || 0, mxT: (o.mxT || 12) * MS });
      if (!o.pink) ktSpray(id, px, py, f, y, D, w, h);
      ensureDrv(); return KS[KS.length - 1]; }
    function ksStep(dms) { for (const k of KS) { k.t += dms; if (k.mx) k.x = k.x0 + k.mx * eo3(Math.min(1, k.t / k.mxT)); } for (let i = KS.length - 1; i >= 0; i--) if (KS[i].t >= KS[i].life) KS.splice(i, 1); }
    function ksDraw(ctx, back) { if (!KS.length || !ks3()) return; const cv = ctx.canvas, M = ctx.getTransform(), now = G.KF.now ? G.KF.now() * MS : 0;
      for (const k of KS) { if (!!k.back !== !!back) continue; const t = tx3(k.n); if (!t || !tRamp[k.el]) continue;
        const L = k.life - 5 * MS, fin = Math.min(1, k.t / (2 * MS)), fo = k.t < L * 0.6 ? 1 : Math.max(0, 1 - (k.t - L * 0.6) / (k.life - L * 0.6)), al = k.a * fin * fo; if (al < 0.01) continue;
        if (glc.width !== cv.width || glc.height !== cv.height) { glc.width = cv.width; glc.height = cv.height; }
        const hw = k.w / 2, hh = k.h / 2, u0 = k.f < 0 ? 1 : 0, u1 = 1 - u0, X0 = k.x - hw, X1 = k.x + hw, Y0 = k.y - hh, Y1 = k.y + hh;
        const V = [X0, Y0, u0, 0, X1, Y0, u1, 0, X0, Y1, u0, 1, X0, Y1, u0, 1, X1, Y0, u1, 0, X1, Y1, u1, 1], P = (x, y) => [M.a * x + M.c * y + M.e, M.b * x + M.d * y + M.f];
        const cs = [P(X0, Y0), P(X1, Y0), P(X0, Y1), P(X1, Y1)], pd = 8, sx = Math.max(0, Math.floor(Math.min(...cs.map(q => q[0])) - pd)), sy = Math.max(0, Math.floor(Math.min(...cs.map(q => q[1])) - pd)), ex = Math.min(cv.width, Math.ceil(Math.max(...cs.map(q => q[0])) + pd)), ey = Math.min(cv.height, Math.ceil(Math.max(...cs.map(q => q[1])) + pd)), sw = ex - sx, shh = ey - sy; if (sw <= 0 || shh <= 0) continue;
        gl.useProgram(P3); gl.viewport(0, 0, glc.width, glc.height); gl.enable(gl.BLEND); gl.enable(gl.SCISSOR_TEST); gl.scissor(sx, glc.height - ey, sw, shh);
        gl.uniform2f(U3.res, glc.width, glc.height); gl.uniform3f(U3.m0, M.a, M.c, M.e); gl.uniform3f(U3.m1, M.b, M.d, M.f); gl.uniform1f(U3.now, now); gl.uniform1f(U3.sd, k.sd); gl.uniform1f(U3.al, al);
        const im = IM[k.n]; gl.uniform2f(U3.px, 1 / im.width, 1 / im.height); const ik = hex3(k.el === 'pink' ? '#5a1430' : EL[k.el].ink); gl.uniform3f(U3.ink, ik[0], ik[1], ik[2]);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(U3.tex, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tRamp[k.el]); gl.uniform1i(U3.ramp, 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tNz); gl.uniform1i(U3.nz, 2);
        gl.bindBuffer(gl.ARRAY_BUFFER, buf3); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.DYNAMIC_DRAW); const lp = gl.getAttribLocation(P3, 'p'), lu = gl.getAttribLocation(P3, 'uv');
        gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 16, 0); gl.enableVertexAttribArray(lu); gl.vertexAttribPointer(lu, 2, gl.FLOAT, false, 16, 8);
        for (const [md, cm] of [[0, 'source-over'], [1, 'source-over'], [2, 'lighter']]) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform1f(U3.mode, md); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLES, 0, 6);
          ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.beginPath(); ctx.rect(sx, sy, sw, shh); ctx.clip(); ctx.globalCompositeOperation = cm; ctx.drawImage(glc, sx, sy, sw, shh, sx, sy, sw, shh); ctx.restore(); }
        gl.disable(gl.SCISSOR_TEST); } }
    G.SLASHFX = { WPN, TR, spawnAs(k, heavy, x, y, f, name) { FORCE = k; try { return spawn(heavy, x, y, f, name); } finally { FORCE = null; } }, lead(k, heavy) { FORCE = k; try { const d = pick(heavy, 0); return d.D * d.hq; } finally { FORCE = null; } }, breath: breathTick,   /* r3.690.0：指定軌跡出刀光（330 分支招用） */ breathHit, breathEnd, bldCol, burst: (x, y, k) => { try { if (V2() && ready()) v2Burst(curEl(), x, y, uAt(y), 1, k || 1); } catch (e) { } }, vortex: o => { try { emAdd(Object.assign({ mode: 'vortex' }, o)); } catch (e) { } }, v2: () => V2() && ready(), gFire: (x, y, f, si) => { try { gFire(x, y, f, si || 0); } catch (e) { } }, gShot, ready, curEl, TR, fxSpr, elCol, stabFx, stab, spawnK, cloneFx, drawSpr, ramp: q => rampAt(curEl(), q), rShot: (c, k, o, si, dz, sub) => rShot(c, k, o, si, dz, sub), rCharge: A => { try { rCharge(A); } catch (e) { } }, rFire: A => { try { rFireFx(A, []); } catch (e) { } }, free: o => ready() ? freeSlash(o) : null, genHit, uAt, RS: (img, x, y, o) => { if (!ready() || !IM[img]) return; const U = uAt(y); RS(img, x, y, U, (o && o.f) || 1, curEl(), o || {}); }, sprP: (key, x, y, vx, vy, o) => { if (ready()) sprP('fire', key, x, y, vx, vy, uAt(y), o); }, addIm: (n, im) => { IM[n] = im; }, hasIm: n => !!IM[n], brush: o => { try { return brush(o); } catch (e) { console.warn('brush', e); return null; } }, shape: (sl, id) => { try { if (sl) ndShape(sl, id); } catch (e) { console.warn('ndShape', e); } return sl; }, ktSpr: (id, x, y, f, o) => { try { return ktSpr(id, x, y, f, o); } catch (e) { console.warn('ktSpr', e); return null; } }, back: ctx => { try { drawBack(ctx); } catch (e) { } }, imH: n => IM[n] ? IM[n].height : 0, imW: n => IM[n] ? IM[n].width : 0, get sl() { return SL; }, get n() { return { sl: SL.length, pt: PT.length, imp: IMP.length, ks: KS.length, kt: KS.map(k => Math.round(k.t)) }; } };
  }
  boot();
})();
