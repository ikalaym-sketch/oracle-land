/* ==========================================================================
 * 神諭之地 重製版 — 102_fstory.js
 * Version : r3.862.0  (2026-12-29)　城鎮、村子改回平面（房子不再歪斜），聖露西亞港、水軍礁島、神社後山封印石、神社內殿也改回；橋的欄杆與橋墩、前排的屋頂與樹叢不再跟著地面斜；第十章避潮台改成立著的物件、漲潮時地圖兩側不再留乾沙地；鏡頭調到最遠不再露出黑邊（迎賓大廳）；最後一擊的墨痕不再被壓扁
 * 舊版    : r3.860.0  (2026-12-29)　第 1 章新鏡頭（遠近自然縮放，走路、劇情、頭目戰同一套）；78 張地圖改好懂的名字，台詞、任務、天下爭霸據點一起改；章末由小雪帶你一起回神社、直接接後山封印檢查；披肩、古錢當場說
 * 舊版    : r3.858.0  (2026-12-28)　第 11 章照新順序（分藥、送亡魂、小雪失蹤、後山遺物、下黃泉）；漲潮重做、避潮台用得到；奪回兩岸城改 8 波；潮汐祭重做；同一張圖一次只打一件；說話與打鬥的人原地交接、同一人不再站兩個；普攻漏傷害補回；轉生後外傳不再直接開
 * 舊版    : r3.847.0  (2026-12-26)　第 5 批任務改版：第 3、7、10、11、12 章的玩法與台詞；演出撞圖改排隊；城中一日不會卡住；水妖會搶竹筒
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.844.0  (2026-12-25)　任務改版第一批（第 1、2、8、9 章、東村）與第二批（地圖上的妖怪、變異的人和劍豪、整條路堵住、千代丸和鈴）
 * 變更    : r3.62.0 新增。F 項目第一批：
 *           1. 寶珠碎片：每章一片。章節頭目打倒時結算——壞抉擇（頭目變強的那一邊）＝被道摩奪走；第 10 章獻給海神＝獻；其他＝守住。
 *              道摩軍世界事件沒打完就離開＝道摩多奪 1 片（最多 3 片）。角色頁顯示進度；被奪 4 片以上＝魔化路線。
 *           2. 魔化道摩條件：非魔化路線——立約殿道摩打到一半就收手（不會魔化，戰鬥較短）；
 *              魔化路線——第 11 章進黃泉時道摩吸收黃泉之力（劇情），立約殿道摩血量 +30%、照原本魔化；結局：真結局門檻變高（羈絆 −2 計算），羈絆不足直接走暴雨。
 *           3. 第 10 章潮汐：珊瑚海灘各地圖 90 秒一輪（早潮→滿潮→退潮）。滿潮時低處淹水：移動變慢、每秒扣 1% 生命，站上「避潮台」反而回血；
 *              退潮時低處露出一處寶物（每輪一次）。畫面上方顯示目前潮位與剩餘秒數。
 *           4. 第 12 章天空：大禍津日甦醒後（擊敗立約殿道摩）R12 各圖轉為赤空＋落灰；結局後依結局換天色：真＝晴空、暴雨＝暴雨、無名＝黎明。
 *           ・效能：碎片結算只在頭目擊敗／進場時算一次；潮汐、天空每格只畫一層半透明色塊與少量粒子。
 * 存檔    : flags.domaLost（道摩事件放棄次數）、flags.majinSeen、flags.shard_<c>（已提示）、flags.yomiAbsorb。
 * 依賴    : 53_quest（choice、bossMod、by）、52_hub（bossOf、marks）、26_boss（onEnd、DEF.doma）、22_event（EV.cur）、15_skill（BUFF mspd）、100_meibutsu（mspd）。
 * ========================================================================== */
'use strict';
(function () {
  const Q = G.QST, HUB = G.HUB, SC = G.SC, H = G.H, F = () => G.SAVE.data.flags, ctx = G.ctx; if (!Q || !HUB) return;
  const TH = 4, C = k => Q.choice ? Q.choice(k) : null, CK = { 2: 'c2_stone', 3: 'c3_bride', 4: 'c4_well', 5: 'c5_truth', 6: 'c6_confess', 8: 'c8_feast', 10: 'c10_tide' };
  /* ---------- 1. 寶珠碎片 ---------- */
  function shardOf(c) { const map = HUB.bossOf ? HUB.bossOf(c) : 'W_R' + String(c).padStart(2, '0') + '_07'; if (!F()['boss_' + map]) return null;
    if (c === 10 && C('c10_tide') === 'offer') return 'given';
    const ck = CK[c]; if (!ck || !C(ck)) return 'safe';   // 沒做抉擇的章節不算被奪
    const f = Q.bossMod[map]; let m = null; try { m = f && f(); } catch (e) {} if (m && ((m.hp || 1) > 1 || (m.atk || 1) > 1)) return 'stolen'; return 'safe'; }
  function count() { const z = { safe: 0, given: 0, stolen: 0 }; for (let c = 1; c <= 12; c++) { const s = shardOf(c); if (s) z[s]++; } z.stolen += Math.min(3, F().domaLost || 0); z.majin = z.stolen >= TH; return z; }
  const majin = () => (G.JW ? G.JW.count() : count()).majin;   /* r3.238.0：改由 173 的寶珠之玉計算 */
  G.SHARD = { TH, count, shardOf, majin, show: () => !!(F().ch6 || count().stolen) };
  if (G.BOSS) { const oe0 = G.BOSS.onEnd; G.BOSS.onEnd = function (enc) { oe0 && oe0(enc); try { const id = SC.id; for (let c = 1; c <= 12; c++) { if ((HUB.bossOf ? HUB.bossOf(c) : '') !== id) continue;
      if (G.JW) { G.JW.settle(c, true); continue; }   /* r3.238.0：交給 173（玉的演出） */
      G.STORY.later(240, () => { const s = shardOf(c); if (!s || F()['shard_' + c]) return; F()['shard_' + c] = 1; G.SAVE.markDirty(); const z = count();
        G.UI.banner('寶珠碎片（第 ' + c + ' 章）', s === 'safe' ? '守住了。小雪把它收進了護符裡' : s === 'given' ? '獻給了海神，道摩拿不走' : '被道摩的式神奪走了……　' + z.stolen + '／' + TH);
        if (z.majin && !F().majinSeen) { F().majinSeen = 1; G.STORY.later(300, () => G.UI.banner('道摩的魔化開始了', '被奪走的碎片太多了……他正在變成別的東西')); } }); } } catch (e) { console.warn('shard', e); } }; }
  /* 道摩軍世界事件沒打完就離開 → 多被奪一片 */
  let lastEv = null; const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const ev = G.EV && G.EV.cur;
    const isD = ev && (ev.k === 'doma' || ev.wk === 'doma' || /道摩/.test(ev.n || '')) && !ev.war;
    if (G.JW && isD) { if (!ev.done) G.JW.army(); else if (!ev._jw) { ev._jw = 1; G.JW.armyWin(); } }   /* r3.238.0：沒打完＝帶走一顆玉；打完＝追回一顆（每章 1 次） */
    else if (ev && !ev.done && (ev.k === 'doma' || ev.wk === 'doma' || /道摩/.test(ev.n || '')) && !ev.war) { F().domaLost = Math.min(3, (F().domaLost || 0) + 1); G.SAVE.markDirty(); G.STORY.later(60, () => G.UI.toast('道摩軍帶著一片寶珠碎片離開了（被奪 ' + count().stolen + '／' + TH + '）')); }
    en0(id); try { onEnter(id); } catch (e) { console.warn('fstory', e); } };
  /* ---------- 2. 魔化道摩 ---------- */
  function doma() { const D = G.BOSS && G.BOSS.DEF && G.BOSS.DEF.doma; if (!D) return setTimeout(doma, 100); if (D._f) return; D._f = 1;
    const in0 = D.init; D.init = function (enc) { in0.apply(this, arguments); enc.majin = majin(); { const ns = G.JW ? G.JW.count().stolen : 0; if (ns) for (const u of enc.units || []) { u.hp = u.hpMax = Math.round(u.hpMax * (1 + 0.06 * ns)); } }   /* r3.238.0：每顆被奪的玉，道摩血量 +6% */
      if (enc.majin) { for (const u of enc.units || []) { u.hp = u.hpMax = Math.round(u.hpMax * 1.3); } G.STORY.later(80, () => G.UI.banner('道摩', '寶珠的碎片……在我體內燒著')); } };
    const dir0 = D.director; D.director = function (enc) { const v = enc.v, e = (enc.units || [])[0];
      if (!enc.majin && e && e.st !== 'dead' && v && !v.cor) { if (v.yield) { if (G.t - v.yield >= 150) { v.cor = 1; e.inv = 0; e.hp = 0; e.st = 'dead'; e.t = 0; G.RPG.onKill(e); G.STORY.onKill(e); } return; }
        if (e.hp < e.hpMax * 0.5) { v.yield = G.t; v.corT = 1; e.inv = 999; e.mv = null; for (const k of v.kids || []) if (k.st !== 'dead') { k.st = 'dead'; k.t = 0; } if (G.BOSS.tg) G.BOSS.tg.length = 0;
          G.UI.banner('道摩', '……夠了。憑我手裡這幾顆，連替她撐一夜都不夠。'); return; } }
      return dir0.apply(this, arguments); }; }
  doma();
  /* 結局：魔化路線讓真結局更難（羈絆 −2 計算） */
  (function endHook() { const q = Q.by && Q.by.c12_end; if (!q) return setTimeout(endHook, 100); if (q._f) return; q._f = 1; const st = q.steps[0], l0 = st.lines;
    st.lines = function () { const b0 = Q.bond, mj = majin(), fv = Q.choice ? Q.choice('c12_final') : null; if (mj && fv !== 'seal' && fv !== 'break') Q.bond = () => b0.call(Q) - 2; let L; try { L = typeof l0 === 'function' ? l0.apply(this, arguments) : l0; } finally { Q.bond = b0; }
      if (mj) L = [{ who: 'doma', text: '（倒下的道摩身上，黑色的碎片一片片剝落。）……我奪走的，你們替我還回去吧。' }].concat(L); return L; }; })();
  /* ---------- 進場：第 11 章吸收黃泉、第 10 章潮汐 ---------- */
  const TIDE = { on: false, t: 0, seat: [], gift: null, ph: -1 };
  /* r3.843.0：任務用的淹水（第 2 章河灣）：G.FLOOD(水位 0～3, 每格變化)；換圖自動退掉。只有畫面，不影響走路 */
  TIDE.man = null; TIDE.to = 0; TIDE.sp = 0; G.FLOOD = (lv, sp) => { if (lv === null) { TIDE.man = null; return; } if (TIDE.man === null) TIDE.man = sp ? 0 : lv; TIDE.to = lv; TIDE.sp = sp || 9; };
  G.TIDEOFF = off => { TIDE.on = !off && !!SC.def && /^W_R10_0[1-6]B?$/.test(SC.id); };   /* r3.847.0：任務演出自己管海水的時候，平常的漲退潮先停（356 S.noTide） */
  function onEnter(id) { TIDE.man = null; TIDE.on = /^W_R10_0[1-6]B?$/.test(id); TIDE.seat = []; TIDE.gift = null; TIDE.ph = -1;
    if (/^W_R11_/.test(id) && majin() && !F().yomiAbsorb) { F().yomiAbsorb = 1; G.SAVE.markDirty(); G.STORY.later(90, () => G.DLG.start([{ who: '', text: '（黃泉的風倒灌上來。遠方的崖上，有個身影張開了雙手。）' },
      { who: 'doma', text: '黃泉之力……加上被你們弄丟的碎片。夠了，夠我站上立約殿了。' }, { who: 'xue', text: '……他身上的氣，已經不是人了。' }])); }
    if (TIDE.on) { wgInit(); placeSeats(); } }
  /* 避潮台：每 560px 一座，放在會淹到的地面正中間（原本放在最上面三成，水永遠淹不到，用不上） */
  function placeSeats() { const d = SC.def, N = Math.max(3, Math.round(d.w / 560)), P9 = (d.portals || []).map(p => p.arrival || (p.rect ? [(p.rect[0] + p.rect[2]) / 2, p.rect[1]] : null)).filter(Boolean);
    for (let i = 0; i < N; i++) { let best = null; for (let k = -5; k <= 5; k++) { const x = d.w * (i + 0.5) / N + k * 26, c = Math.floor(x / GS), rows = []; if (c < 1 || c >= WG.cw - 1) continue; for (let y = 0; y < WG.ch; y++) if (WG.walk[y * WG.cw + c] && y * GS > lowY(0.62)) rows.push(y); if (rows.length < 4) continue; const y = rows[Math.floor(rows.length * 0.42)] * GS;
        if (![[0, 0], [-90, 0], [90, 0], [0, -26], [0, 26]].every(o => SC.walkable(x + o[0], y + o[1])) || P9.some(p => Math.hypot(p[0] - x, p[1] - y) < 170)) continue; const v = Math.abs(k) - rows.length * 0.2; if (!best || v < best[0]) best = [v, x, y]; } if (best) TIDE.seat.push([best[1], best[2]]); } }
  /* 潮汐：低潮 → 漲潮 → 滿潮 → 退潮，每一段長短、每一次淹多高都不一樣（小潮淹六成地面、大潮淹九成多）；對話中潮水停住。
     水形：每張圖先把可走區域取樣成 16px 格；水位以下的「可走地面」＋「海那一側（每欄最低可走處以下）」才淹，岩石、屋子、高處保持乾的。
     畫法：格子遮罩放大（自然柔邊）→ 水色漸層 → 兩層流動波紋 → 閃光點；水邊一圈浪花。人物站在水裡：腳邊蓋一圈水面＋走動時水波。
     避潮台用木台圖（obj_stage_edge），台上不會淹；退潮寶物用海箱（x2_obj obj_sea_chest）。倒數在右上區域等級下方。 */
  const GS = 16, HH = () => G.HERO_H, RND = (a, b) => Math.round((a + Math.random() * (b - a)) * 60);
  /* 潮水自己的時鐘：ph 0 低潮、1 漲潮、2 滿潮、3 退潮；big＝這一輪是大潮 */
  const TS = TIDE.S = { ph: 0, t: 0, dur: RND(12, 26), big: Math.random() < 0.6, cov: 0.93 };
  const DUR = () => TS.ph === 0 ? RND(22, 58) : TS.ph === 1 ? RND(12, 22) : TS.ph === 2 ? (TS.big ? RND(24, 42) : RND(16, 28)) : RND(12, 20);
  function tideNext() { TS.ph = (TS.ph + 1) % 4; TS.t = 0; if (TS.ph === 1) { TS.big = TS.last ? Math.random() < 0.5 : true; TS.last = TS.big; TS.cov = TS.big ? 0.9 + Math.random() * 0.06 : 0.56 + Math.random() * 0.14; } TS.dur = DUR(); }
  const tidePh = () => TS.ph;
  const PHN = ['低潮', '漲潮', '滿潮', '退潮'];
  const lowY = cov => { if (WG.id !== SC.id) wgInit(); let n = WG.nw * cov; for (let r = WG.ch - 1; r >= 0; r--) { n -= WG.rows[r]; if (n <= 0) return r * GS; } return SC.y0; };   /* 這條線以下的地面占全部的 cov */
  const LOW = () => TIDE.man !== null ? SC.y1 - (SC.y1 - SC.y0) * 0.34 : lowY(TS.cov);
  const lvlNow = () => { if (TIDE.man !== null) return TIDE.man; const q = Math.min(1, TS.t / TS.dur), e = q * q * (3 - 2 * q); return TS.ph === 0 ? 0 : TS.ph === 1 ? e : TS.ph === 2 ? 1 : 1 - e; };
  const topY = lvl => SC.y1 + 50 - (SC.y1 + 50 - LOW()) * lvl;
  const WG = { id: null, cw: 0, ch: 0, walk: null, lastW: null, water: null, top: 1e9, mc: null, edge: [], rows: [], nw: 1 };
  function wgInit() { const d = SC.def, cw = Math.ceil(d.w / GS), ch = Math.ceil(d.h / GS), walk = new Uint8Array(cw * ch), lastW = new Int16Array(cw).fill(-1), rows = new Uint16Array(ch); let nw = 0;
    for (let r = 0; r < ch; r++) for (let c = 0; c < cw; c++) { const x = c * GS + GS / 2, y = r * GS + GS / 2; if (SC.walkable(x, y)) { walk[r * cw + c] = 1; lastW[c] = r; rows[r]++; nw++; } }
    Object.assign(WG, { id: SC.id, cw, ch, walk, lastW, rows, nw: nw || 1, water: new Uint8Array(cw * ch), top: 1e9, mc: null, edge: [] }); }
  function wgUpdate(top) { if (WG.id !== SC.id) wgInit(); if (Math.abs(top - WG.top) < GS / 2 && WG.mc) return; WG.top = top; const { cw, ch, walk, lastW, water } = WG;
    const r0 = Math.max(0, Math.floor(top / GS)); water.fill(0);
    for (let c = 0; c < cw; c++) { const lw = lastW[c]; for (let r = r0; r < ch; r++) { const i = r * cw + c; if (walk[i] || (lw >= 0 && r > lw)) water[i] = 1; } }
    { let L = 0, R = cw - 1; while (L < cw && lastW[L] < 0) L++; while (R > L && lastW[R] < 0) R--; if (L < R) for (let r = r0; r < ch; r++) { for (let c = 0; c < L; c++) water[r * cw + c] = water[r * cw + L]; for (let c = R + 1; c < cw; c++) water[r * cw + c] = water[r * cw + R]; } }   /* 圖的最左、最右那幾格走不到，水面照旁邊那一格補滿，邊上才不會留一條乾的 */
    const mc = WG.mc || (WG.mc = document.createElement('canvas')); mc.width = cw; mc.height = ch; const g = mc.getContext('2d'), im = g.createImageData(cw, ch);
    for (let i = 0; i < water.length; i++) if (water[i]) { im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = 255; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0);
    const E = WG.edge = []; for (let c = 0; c < cw; c++) for (let r = r0; r < ch; r++) { const i = r * cw + c; if (water[i] && (r === 0 || !water[i - cw])) { E.push([c * GS + GS / 2, r * GS + 2, (c * 37) % 100]); break; } } }
  const seatW = p => HH() * SC.depth(p[1]) * 2.5, seatAt = (x, y) => TIDE.on && TIDE.seat.some(p => { const w = seatW(p); return Math.hypot((x - p[0]) / (w * 0.5), (y - p[1]) / (w * 0.2)) < 1; });   /* 站在台子的木板上 */
  const wetAt = (x, y) => { if (!(TIDE.on || TIDE.man !== null) || WG.id !== SC.id || !WG.water) return false; const c = Math.floor(x / GS), r = Math.floor(y / GS); return c >= 0 && r >= 0 && c < WG.cw && r < WG.ch && !!WG.water[r * WG.cw + c] && !seatAt(x, y); };
  /* 波紋圖（一次產生、可平鋪） */
  let RP = null; function ripple() { if (RP) return RP; const c = document.createElement('canvas'); c.width = 256; c.height = 96; const g = c.getContext('2d'); g.strokeStyle = 'rgba(225,245,255,.55)'; g.lineCap = 'round';
    for (let k = 0; k < 26; k++) { const y = Math.random() * 96, x = Math.random() * 256, L = 18 + Math.random() * 46, a = 2 + Math.random() * 3; g.lineWidth = 0.8 + Math.random() * 1.4; g.globalAlpha = 0.35 + Math.random() * 0.5; g.beginPath();
      for (let i = 0; i <= 12; i++) { const px = x + L * i / 12, py = y + Math.sin(i / 12 * Math.PI) * -a; i ? g.lineTo(px % 256, py) : g.moveTo(px % 256, py); } g.stroke(); } return (RP = c); }
  let OC = null; const SEAT_IM = new Image(); SEAT_IM.src = 'a/p/objs/obj_stage_edge.webp?v=' + G.VER;
  function tideDraw() { if (TIDE.man !== null) TIDE.man += Math.max(-TIDE.sp, Math.min(TIDE.sp, TIDE.to - TIDE.man)); if (!(TIDE.on || TIDE.man !== null) || WG.id !== SC.id && !SC.def) return; const lvl = lvlNow(), top = topY(lvl); wgUpdate(top); if (!WG.mc) return;
    const ph = tidePh(), W = SC.def.w, Hh = WG.ch * GS, sc = 2, PD = 17, ow = (WG.cw + PD * 2) * sc,   /* PD＝左右各多畫幾格：遠近鏡頭看得到圖外一點點，水面要跟著出去 */
      oh = WG.ch * sc, oc = OC || (OC = document.createElement('canvas')); if (oc.width !== ow || oc.height !== oh) { oc.width = ow; oc.height = oh; }
    const g = oc.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, ow, oh); g.imageSmoothingEnabled = true; g.drawImage(WG.mc, PD * sc, 0, WG.cw * sc, oh); g.imageSmoothingEnabled = false; g.drawImage(WG.mc, 0, 0, 1, WG.ch, 0, 0, PD * sc + 1, oh); g.drawImage(WG.mc, WG.cw - 1, 0, 1, WG.ch, (PD + WG.cw) * sc - 1, 0, PD * sc + 1, oh); g.imageSmoothingEnabled = true;
    g.globalCompositeOperation = 'source-in'; const ty = top / GS * sc, gr = g.createLinearGradient(0, ty, 0, oh); gr.addColorStop(0, 'rgba(120,195,225,' + (0.38 + 0.12 * lvl) + ')'); gr.addColorStop(0.35, 'rgba(60,140,195,' + (0.5 + 0.12 * lvl) + ')'); gr.addColorStop(1, 'rgba(25,80,140,' + (0.62 + 0.1 * lvl) + ')'); g.fillStyle = gr; g.fillRect(0, 0, ow, oh);
    if (!(G.AQ && G.AQ.lv >= 3)) { g.globalCompositeOperation = 'source-atop'; const rp = ripple(), s1 = 0.55;
      for (const [sp, al, k] of [[0.35, 0.45, 1], [-0.22, 0.3, 0.7]]) { g.globalAlpha = al; const pw = 256 * s1 * k, ph2 = 96 * s1 * k, ox = ((G.t * sp) % pw + pw) % pw; for (let y = Math.floor(ty / ph2) * ph2; y < oh; y += ph2) for (let x = -ox; x < ow; x += pw) g.drawImage(rp, x, y + Math.sin(G.t * 0.02 + y) * 1.5, pw, ph2); }
      g.globalAlpha = 1; g.fillStyle = 'rgba(255,255,255,.85)'; for (let k = 0; k < 26; k++) { const x = ((k * 97 + Math.floor(G.t / 50) * 131) % ow), y = ty + ((k * 53 + Math.floor(G.t / 50) * 71) % Math.max(1, oh - ty)), a = Math.max(0, Math.sin((G.t + k * 23) * 0.09)); if (a > 0.6) { g.globalAlpha = (a - 0.6) * 2; g.fillRect(x, y, 1.2, 1.2); } } g.globalAlpha = 1; }
    g.globalCompositeOperation = 'source-over';
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(oc, 0, 0, ow, oh, -PD * GS, 0, (WG.cw + PD * 2) * GS, Hh);
    /* 水邊浪花（柔光點，隨波前後） */
    ctx.globalCompositeOperation = 'lighter'; for (const e of WG.edge) { const w = Math.sin(G.t * 0.045 + e[2]) , a = 0.16 + 0.12 * (w + 1) / 2, y = e[1] + w * 3; ctx.fillStyle = 'rgba(235,248,255,' + a + ')'; ctx.beginPath(); ctx.ellipse(e[0], y, GS * 0.9, 3.2, 0, 0, 6.283); ctx.fill(); }
    ctx.globalCompositeOperation = 'source-over';
    /* 避潮台 */
    for (const p of TIDE.seat) SC.row(p[1], () => { if (SEAT_IM.complete && SEAT_IM.naturalWidth) { const k = seatW(p) / SEAT_IM.naturalWidth, w = SEAT_IM.naturalWidth * k, h = SEAT_IM.naturalHeight * k; if (ph === 1 || ph === 2) { const gl = ctx.createRadialGradient(p[0], p[1], 4, p[0], p[1], w * 0.6); gl.addColorStop(0, 'rgba(255,225,140,.35)'); gl.addColorStop(1, 'rgba(255,225,140,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.ellipse(p[0], p[1], w * 0.6, w * 0.22, 0, 0, 6.283); ctx.fill(); } ctx.drawImage(SEAT_IM, p[0] - w / 2, p[1] - h * 0.72, w, h); } });   /* 木台是立著的物件：整座用同一個比例畫，不跟著地面斜 */
    /* 退潮寶物：海箱＋光 */
    const gf = TIDE.gift; if (gf && !wetAt(gf.x, gf.y)) SC.row(gf.y, () => { const a = 0.45 + 0.25 * Math.sin(G.t * 0.1), gl = ctx.createRadialGradient(gf.x, gf.y - 6, 2, gf.x, gf.y - 6, 34); gl.addColorStop(0, 'rgba(255,236,160,' + a + ')'); gl.addColorStop(1, 'rgba(255,236,160,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(gf.x, gf.y - 6, 34, 0, 6.283); ctx.fill();
      if (!(G.AFX && G.AFX.fr('x2_obj', 'obj_sea_chest', 0, gf.x, gf.y, { size: HH() * SC.depth(gf.y) * 0.4, by: 'w', anc: 'b' }))) { ctx.fillStyle = 'rgba(255,230,140,.9)'; ctx.beginPath(); ctx.arc(gf.x, gf.y - 8, 6, 0, 6.283); ctx.fill(); } });
    ctx.restore(); }
  /* 人物站在水裡：腳邊一圈水面（蓋住腳）＋走動時水波 */
  function wade(x, y, k, mov) { if (!wetAt(x, y)) return; const s = SC.depth(y), rw = HH() * s * 0.3 * (k || 1), rh = rw * 0.26, lvl = lvlNow();
    ctx.save(); const gr = ctx.createRadialGradient(x, y, 1, x, y, rw); gr.addColorStop(0, 'rgba(80,160,205,' + (0.34 + 0.16 * lvl) + ')'); gr.addColorStop(0.7, 'rgba(80,160,205,' + (0.2 + 0.1 * lvl) + ')'); gr.addColorStop(1, 'rgba(70,150,200,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(x, y - rh * 0.2, rw, rh, 0, 0, 6.283); ctx.fill(); ctx.strokeStyle = 'rgba(230,248,255,' + (0.35 + 0.2 * Math.sin(G.t * 0.12 + x)) + ')'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(x, y - rh * 0.2, rw * 0.82, rh * 0.8, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke(); ctx.restore();
    if (mov && G.VX && G.VX.ring && G.t % 16 === 0) G.VX.ring({ x, y, r0: 0.15, r1: 0.7, lw: 0.05, life: 26, col: '215,240,255' }); }
  (function hkW() { if (!G.drawOni || !G.drawNpc || !G.drawHero || !G.PARTY || !G.PARTY.draw) return setTimeout(hkW, 80);
    const o0 = G.drawOni; G.drawOni = function (e) { const r = o0.apply(this, arguments); if ((TIDE.on || TIDE.man) && e && e.st !== 'dead' && !e.bb && !e.fly) try { wade(e.x, e.y, (e.ratio || 1) * 0.9, e.st === 'walk'); } catch (x) {} return r; };
    const n0 = G.drawNpc; G.drawNpc = function (n) { const r = n0.apply(this, arguments); if ((TIDE.on || TIDE.man) && n && (n.u || n.anim || n.npc) && !n.prop && !n.objd && !n.evOff && !n.fly) try { wade(n.x, n.y, 0.9, n.st === 'walk' || n.walking); } catch (x) {} return r; };
    const h0 = G.drawHero; G.drawHero = function () { const r = h0.apply(this, arguments); if (TIDE.on || TIDE.man) try { wade(H.x, H.y, 1, !!(H.mv || H.st === 'walk' || H.st === 'run' || Math.abs(H.vx || 0) > 0.5)); } catch (x) {} return r; };
    const p0 = G.PARTY.draw; G.PARTY.draw = function (P) { const r = p0.apply(this, arguments); if ((TIDE.on || TIDE.man) && P) try { wade(P.x, P.y, 0.9, P.st === 'walk' || P.st === 'run'); } catch (x) {} return r; }; })();
  function tideStep() { if (!TIDE.on || SC.trans || G.DLG.active()) return; if (++TS.t >= TS.dur) tideNext(); wgUpdate(topY(lvlNow())); const ph = TS.ph;
    if (ph !== TIDE.ph) { const first = TIDE.ph < 0; TIDE.ph = ph; const T = first && ph === 0 ? '' : ph === 1 ? (TS.big ? '大潮要來了！快上避潮台' : '漲潮了') : ph === 2 ? (TS.big ? '滿潮！站在水裡會一直受傷' : '') : ph === 3 ? '退潮了，沙地上好像露出了什麼' : ''; if (T) G.UI.toast(T);
      if (ph === 3) { let p = null; const low = LOW() + 20; for (let k = 0; k < 80 && !p; k++) { const x = 160 + Math.random() * (SC.def.w - 320), y = low + Math.random() * Math.max(10, SC.y1 - low - 10); if (SC.walkable(x, y) && !seatAt(x, y)) p = [x, y]; } TIDE.gift = p ? { x: p[0], y: p[1] } : null; } else if (ph === 1) TIDE.gift = null; }
    const onSeat = seatAt(H.x, H.y), wet = !onSeat && wetAt(H.x, H.y), deep = wet && H.y - topY(lvlNow()) > 46;   /* 水邊只是踩水，離岸遠了才會受傷 */
    if (wet) TIDE.slow = 10; if (deep && ph >= 1 && ph <= 2 && G.t % 60 === 0 && H.hp > 1) H.hp = Math.max(1, H.hp - H.hpMax * (TS.big ? 0.018 : 0.012));
    if (onSeat && ph >= 1 && ph <= 2 && G.t % 60 === 0 && H.hp < H.hpMax) H.hp = Math.min(H.hpMax, H.hp + H.hpMax * 0.01);
    const g = TIDE.gift; if (g && !wetAt(g.x, g.y) && Math.hypot(H.x - g.x, (H.y - g.y) * 1.5) < 40) {   /* 水退到寶物那裡才看得到、撿得到 */ TIDE.gift = null; const lv = G.RPG.d().lv; G.LOOT.push({ x: g.x, y: g.y, t: 0, kind: 'gold', v: 40 + lv * 9 });
      const mk = Object.keys(G.RPG.MATS); G.LOOT.push({ x: g.x + 12, y: g.y, t: 0, kind: 'mat', id: mk[Math.floor(Math.random() * mk.length)], n: 3 }); if (Math.random() < 0.35) G.LOOT.push({ x: g.x - 12, y: g.y, t: 0, kind: 'item', it: G.RPG.roll(lv, 'water') }); G.UI.toast('退潮後的寶物！'); } }
  const dl0 = G.drawLoot; G.drawLoot = function (Z) { try { tideDraw(); } catch (e) {} return dl0.apply(this, arguments); };
  /* ---------- 第 12 章天空 ---------- */
  const SKY = { crimson: ['rgba(120,20,20,.28)', 'ash'], true: ['rgba(255,236,190,.12)', null], storm: ['rgba(20,30,50,.38)', 'rain'], nameless: ['rgba(255,170,140,.16)', null] };
  const P = []; for (let i = 0; i < 70; i++) P.push({ x: Math.random(), y: Math.random(), v: 0.4 + Math.random() * 0.8 });
  function sky() { if (!/^W_R12_/.test(SC.id || '') || G.mode !== 'play') return null; const e = F().ending; return e && SKY[e] ? e : F().boss_W_R12_04 ? 'crimson' : null; }
  const ud0 = G.UI.draw; G.UI.draw = function () { const k = sky();
    if (k) { const [col, fx] = SKY[k]; ctx.save(); ctx.fillStyle = col; ctx.fillRect(0, 0, G.LW, G.LH);
      if (k === 'true') { const g = ctx.createRadialGradient(G.LW * 0.8, 0, 10, G.LW * 0.8, 0, G.LW * 0.7); g.addColorStop(0, 'rgba(255,240,200,.25)'); g.addColorStop(1, 'rgba(255,240,200,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, G.LW, G.LH); }
      if (fx) for (const p of P) { p.y += (fx === 'rain' ? 0.03 : 0.004) * p.v; p.x += fx === 'rain' ? 0.004 : Math.sin(G.t * 0.01 + p.v * 9) * 0.0008; if (p.y > 1) { p.y = 0; p.x = Math.random(); }
        const x = p.x * G.LW, y = p.y * G.LH; if (fx === 'rain') { ctx.strokeStyle = 'rgba(190,210,240,.45)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 14); ctx.stroke(); }
        else { ctx.fillStyle = 'rgba(60,40,40,.6)'; ctx.fillRect(x, y, 2, 2); } }
      ctx.restore(); }
    if (TIDE.on && G.mode === 'play') { const ph = tidePh(), left = Math.ceil((TS.dur - TS.t) / 60), FS = G.FS ? G.FS() : 1, tag = '潮汐　' + (TS.big && (ph === 1 || ph === 2) ? '大潮・' : '') + PHN[ph] + '　' + left + ' 秒';   /* r3.788.0：移到右上區域等級下方 */
      const h = Math.round(12.5 * FS + 9), R = G.SUMI.tag(G.LW - 6 - (G.SAFE.r || 0), (G.UI.tagB || (G.HUD2 && G.HUD2.bot) || 42) + 2 + h / 2, tag, { z: 10, al: 'right', col: ph === 1 || ph === 2 ? '#7FD0FF' : '#CFE6F5' }), q = Math.min(1, TS.t / TS.dur);
      ctx.fillStyle = ph === 1 || ph === 2 ? 'rgba(90,180,240,.8)' : 'rgba(120,180,210,.6)'; ctx.fillRect(R.x + 14, R.y + h - 3, Math.max(2, (R.w - 28) * (1 - q)), 2);
      if ((ph === 1 || ph === 2) && !seatAt(H.x, H.y)) for (const p of TIDE.seat) { const s = SC.toScreen(p[0], p[1] - HH() * SC.depth(p[1]) * 0.7, p[1]); if (s.x > 0 && s.x < G.LW) G.txt('避潮台', s.x, s.y, 10, '#f3d98a', 'center', G.FONT, 800); } }
    return ud0.apply(this, arguments); };
  if (G.GROW && G.GROW.spdBonus) { const sb0 = G.GROW.spdBonus; G.GROW.spdBonus = function () { return sb0.apply(this, arguments) - (TIDE.slow > 0 ? 30 : 0); }; }   // 滿潮淹水：移速 −30
  let tk = 0; const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0(); tk++; if (TIDE.slow > 0) TIDE.slow--; try { tideStep(); } catch (e) { console.warn('tide', e); } };
  G.FSTORY = { TIDE, tidePh, sky, wetAt };
})();
