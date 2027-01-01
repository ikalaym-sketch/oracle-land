/* ==========================================================================
 * 神諭之地 — 104_side.js
 * 版本    : r3.884.0  (2027-01-01)　新居民、兩座橋分層、夥伴轉向一條規則、劇情排同一條隊、新台詞、舊圖移到備用分支
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 支線
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *           1010　102_fstory
 *           1030　104_side
 *           1450　151_side1
 * ========================================================================== */

/* ■ 102_fstory
 * 說明    : F 項目第一批：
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
 */
G.MOD(1010, '102_fstory', (function () {
  'use strict';
  const Q = G.QST, HUB = G.HUB, SC = G.SC, H = G.H, F = G.FN.flags, ctx = G.ctx; if (!Q || !HUB) return;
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
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const ev = G.EV && G.EV.cur;
    const isD = ev && (ev.k === 'doma' || ev.wk === 'doma' || /道摩/.test(ev.n || '')) && !ev.war;
    if (G.JW && isD) { if (!ev.done) G.JW.army(); else if (!ev._jw) { ev._jw = 1; G.JW.armyWin(); } }   /* r3.238.0：沒打完＝帶走一顆玉；打完＝追回一顆（每章 1 次） */
    else if (ev && !ev.done && (ev.k === 'doma' || ev.wk === 'doma' || /道摩/.test(ev.n || '')) && !ev.war) { F().domaLost = Math.min(3, (F().domaLost || 0) + 1); G.SAVE.markDirty(); G.STORY.later(60, () => G.UI.toast('道摩軍帶著一片寶珠碎片離開了（被奪 ' + count().stolen + '／' + TH + '）')); }
    en0(id); try { onEnter(id); } catch (e) { console.warn('fstory', e); } };
  /* ---------- 2. 魔化道摩 ---------- */
  function doma() { const D = G.BOSS && G.BOSS.DEF && G.BOSS.DEF.doma; if (!D) return G.WAIT(doma, 100); if (D._f) return; D._f = 1;
    const in0 = D.init; D.init = function (enc) { in0.apply(this, arguments); enc.majin = majin(); { const ns = G.JW ? G.JW.count().stolen : 0; if (ns) for (const u of enc.units || []) { u.hp = u.hpMax = Math.round(u.hpMax * (1 + 0.06 * ns)); } }   /* r3.238.0：每顆被奪的玉，道摩血量 +6% */
      if (enc.majin) { for (const u of enc.units || []) { u.hp = u.hpMax = Math.round(u.hpMax * 1.3); } G.STORY.later(80, () => G.UI.banner('道摩', '寶珠的碎片……在我體內燒著')); } };
    const dir0 = D.director; D.director = function (enc) { const v = enc.v, e = (enc.units || [])[0];
      if (!enc.majin && e && e.st !== 'dead' && v && !v.cor) { if (v.yield) { if (G.t - v.yield >= 150) { v.cor = 1; e.inv = 0; e.hp = 0; e.st = 'dead'; e.t = 0; G.RPG.onKill(e); G.STORY.onKill(e); } return; }
        if (e.hp < e.hpMax * 0.5) { v.yield = G.t; v.corT = 1; e.inv = 999; e.mv = null; for (const k of v.kids || []) if (k.st !== 'dead') { k.st = 'dead'; k.t = 0; } if (G.BOSS.tg) G.BOSS.tg.length = 0;
          G.UI.banner('道摩', '……夠了。憑我手裡這幾顆，連替她撐一夜都不夠。'); return; } }
      return dir0.apply(this, arguments); }; }
  doma();
  /* 結局：魔化路線讓真結局更難（羈絆 −2 計算） */
  (function endHook() { const q = Q.by && Q.by.c12_end; if (!q) return G.WAIT(endHook, 100); if (q._f) return; q._f = 1; const st = q.steps[0], l0 = st.lines;
    st.lines = function () { const b0 = Q.bond, mj = majin(), fv = Q.choice ? Q.choice('c12_final') : null; if (mj && fv !== 'seal' && fv !== 'break') Q.bond = () => b0.call(Q) - 2; let L; try { L = typeof l0 === 'function' ? l0.apply(this, arguments) : l0; } finally { Q.bond = b0; }
      if (mj) L = G.LN('102_fstory.1').concat(L); return L; }; })();
  /* ---------- 進場：第 11 章吸收黃泉、第 10 章潮汐 ---------- */
  const TIDE = { on: false, t: 0, seat: [], gift: null, ph: -1 };
  /* r3.843.0：任務用的淹水（第 2 章河灣）：G.FLOOD(水位 0～3, 每格變化)；換圖自動退掉。只有畫面，不影響走路 */
  TIDE.man = null; TIDE.to = 0; TIDE.sp = 0; G.FLOOD = (lv, sp) => { if (lv === null) { TIDE.man = null; return; } if (TIDE.man === null) TIDE.man = sp ? 0 : lv; TIDE.to = lv; TIDE.sp = sp || 9; };
  G.TIDEOFF = off => { TIDE.on = !off && !!SC.def && /^W_R10_0[1-6]B?$/.test(SC.id); };   /* r3.847.0：任務演出自己管海水的時候，平常的漲退潮先停（356 S.noTide） */
  function onEnter(id) { TIDE.man = null; TIDE.on = /^W_R10_0[1-6]B?$/.test(id); TIDE.seat = []; TIDE.gift = null; TIDE.ph = -1;
    if (/^W_R11_/.test(id) && majin() && !F().yomiAbsorb) { F().yomiAbsorb = 1; G.SAVE.markDirty(); G.QST.solo('yomiAbsorb', { pr: 0, go: end => G.DLG.start(G.LN('102_fstory.2'), end) }); }
    if (TIDE.on) { wgInit(); placeSeats(); } }
  /* 避潮台：每 560px 一座，放在會淹到的地面正中間（原本放在最上面三成，水永遠淹不到，用不上） */
  function placeSeats() { const d = SC.def, N = Math.max(3, Math.round(d.w / 560)), P9 = (d.portals || []).map(p => p.arrival || (p.rect ? [(p.rect[0] + p.rect[2]) / 2, p.rect[1]] : null)).filter(Boolean);
    for (let i = 0; i < N; i++) { let best = null; for (let k = -5; k <= 5; k++) { const x = d.w * (i + 0.5) / N + k * 26, c = Math.floor(x / GS), rows = []; if (c < 1 || c >= WG.cw - 1) continue; for (let y = 0; y < WG.ch; y++) if (WG.walk[y * WG.cw + c] && y * GS > lowY(0.62)) rows.push(y); if (rows.length < 4) continue; const y = rows[Math.floor(rows.length * 0.42)] * GS;
        if (![[0, 0], [-90, 0], [90, 0], [0, -26], [0, 26]].every(o => SC.walkable(x + o[0], y + o[1])) || P9.some(p => Math.hypot(p[0] - x, p[1] - y) < 170)) continue; const v = Math.abs(k) - rows.length * 0.2; if (!best || v < best[0]) best = [v, x, y]; } if (best) TIDE.seat.push([best[1], best[2]]); } }
  /* 潮汐：低潮 → 漲潮 → 滿潮 → 退潮，每一段長短、每一次淹多高都不一樣（小潮淹六成地面、大潮淹九成多）；對話中潮水停住。
     水形：每張圖先把可走區域取樣成 16px 格；水位以下的「可走地面」＋「海那一側（每欄最低可走處以下）」才淹，岩石、屋子、高處保持乾的。
     畫法：格子遮罩放大（自然柔邊）→ 水色漸層 → 兩層流動波紋 → 閃光點；水邊一圈浪花。人物站在水裡：腳邊蓋一圈水面＋走動時水波。
     避潮台用木台圖（obj_stage_edge），台上不會淹；退潮寶物用海箱（x2_obj obj_sea_chest）。倒數在右上區域等級下方。 */
  const GS = 16, HH = G.FN.hh, RND = (a, b) => Math.round((a + Math.random() * (b - a)) * 60);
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
    const ph = tidePh(), Hh = WG.ch * GS, sc = 2, PD = 17, ow = (WG.cw + PD * 2) * sc,   /* PD＝左右各多畫幾格：遠近鏡頭看得到圖外一點點，水面要跟著出去 */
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
  (function hkW() { if (!G.drawOni || !G.drawNpc || !G.drawHero || !G.PARTY || !G.PARTY.draw) return G.WAIT(hkW, 80);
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
}));

/* ■ 104_side
 * 內容    : 一、各章支線第三、四條（第 2～12 章，共 22 件；第 1 章在 54_story_a）：每件都有自己的玩法，現場用 356_qstage。
 *           二、立約殿最終抉擇（第 12 章「終焉高台」開頭）：
 *              分給所有人（重新立約）＝照原本條件判定結局；讓小雪成為封印＝無名結局；打碎寶珠＝暴雨結局。
 *           ・第一件在村裡接（以前從公告板做完的不再出現，flags.s2a_章）；第二件在城裡接，河岸町的位置由 295 換。
 * 存檔    : qc.c12_final（最終抉擇）、c2_dish／c3_bell／c5_coal／c7_water／c10_oar（支線的選擇）；任務進度沿用 53_quest。
 * 依賴    : 53_quest（Q.add、by、choice、bond、xue）、52_hub（firstOf／ids）、356_qstage（現場）。
 */
G.MOD(1030, '104_side', (function () {
  'use strict';
  const Q = G.QST, F = G.FN.flags, C = G.FN.choice; if (!Q) return;
  const say = G.FN.say, nar = G.FN.nar, Lx = Q.Lx, ifp = Q.ifp, 蒼 = t => say('soma', t), 雪 = t => say('xue', t), OBJ = G.FN.objImg, OB2 = n => 'a/p/objs/' + n + '.webp';
  const SCENE = (q, done, run, o) => G.QSTAGE ? G.QSTAGE.scene(Object.assign({ q, done }, o || {}), run) : done(), HHY = G.FN.hhAt, inP = id => !!(G.PARTY && G.PARTY.slots && G.PARTY.slots().includes(id));
  const late = f => { const go = () => (G.QSTAGE && G.QSTAGE.DECO && G.QSTAGE.mate ? f() : setTimeout(go, 60)); go(); }, DECO = d => late(() => G.QSTAGE.DECO.push(d));
  const MATE = o => { const m = { h: { q: [], get n() { return m.r && m.r.h.n; }, set n(v) { } }, get hold() { return m.r ? m.r.hold : 0; }, set hold(v) { if (m.r) m.r.hold = v; } }; late(() => { m.r = G.QSTAGE.mate(o); }); return m; };
  const STP = id => { const s = G.SAVE.data && G.SAVE.data.qs && G.SAVE.data.qs[id]; return s && !s.done ? s.s : -1; }, set = (k, v) => Q.setChoice(k, v), P2 = c => String(c).padStart(2, '0');
  const splash = (S, x, y, k) => { S.fx('b_kappa', 'kappataisho_water_splash', { x, y, size: HHY(y) * (k || 1), by: 'w', anc: 'b', tpf: 3 }); G.AU && G.AU.sfx && G.AU.sfx('ui'); };
  /* 各章第一件：村裡接（以前從公告板做完的不再出現）；第二件：在城裡接，做完在城裡遇得到委託人 */
  const main1 = c => { const q = Q.L.find(q => q.ch === c && q.main); return !!q && Q.isDone(q.id); };
  const A2 = (c, o) => Q.add({ id: 'c' + c + '_s2_a', ch: c, self: 1, title: o.title, desc: o.desc, reward: { exp: 160 + c * 40, gold: 120 + c * 30 }, mig: { v: 1, m: [0, o.steps.length - 1] },
    giver: { map: 'W_R' + P2(c) + '_01', at: 'center', dx: 220, u: o.u, name: o.name, pid: o.pid, need: () => !!F()['ch' + c] && !F()['s2a_' + c] && !(c === 12 && Q.P12()) && (!o.need || o.need()), lines: o.lines }, steps: o.steps });   /* 第 12 章那兩件是決戰前的事：打完就不再找人（已經接的照樣能做完） */
  const B2 = (c, o) => { const dx = -260 + c * 30; return Q.add({ id: 'c' + c + '_s2_b', ch: c, self: 1, title: o.title, desc: o.desc, reward: { exp: 140 + c * 36, gold: 100 + c * 28 }, mig: { v: 1, m: [0, o.steps.length - 1] },
    giver: Object.assign({ map: 'hub_city', at: 'center', dx, u: o.u, name: o.name, pid: o.pid, need: () => !!F()['ch' + c] && main1(c) && !(c === 12 && Q.P12()) && (!o.need || o.need()), lines: o.lines }, o.giver || {}), steps: o.steps,
    after2: Object.assign({ map: 'hub_city', at: 'center', dx, u: o.u2 || o.u, name: o.name, pid: o.pid, lines: () => [say(o.pid || o.name, F()['ch' + (c + 1)] || (c === 12 && F().end) ? (typeof o.next === 'function' ? o.next() : o.next) : '那件事，真的謝謝你。')] }, o.after || {}) }); };
  const BKA = c => ({ t: 'talk', map: 'W_R' + P2(c) + '_01', at: 'center', dx: 220 }), BKB = c => ({ t: 'talk', map: 'hub_city', at: 'center', dx: -260 + c * 30 });

  /* ======================= 第 2 章 ======================= */
  /* 不聽話的水妖：三簍魚從上游放到下游，水妖排隊跟著走；大的會來搶，打到牠肯退開就好 */
  { const MAP = 'W_R02_01', SP = [[700, 494], [470, 500], [140, 512]], HEAD = (S, x, y) => S.pet('umibozu', x, y + 24, 0.95, { clipY: y, noSh: 1, face: G.H.x < x ? -1 : 1 });
    A2(2, { title: '不聽話的水妖', desc: '共岸河堤的水妖，老是來搶漁夫的魚。', u: 'n_t_kappa_mentor', name: '河童長者', pid: 'kappa_elder', lines: G.LN('104_side.1'),
      steps: [{ t: 'fn', map: MAP, text: '把三簍魚從上游放到下游', run: (q, done) => SCENE(q, done, S => { const T = S.train({ gap: 0.7 }); let left = 3; const note = () => { S.z.note = '魚簍　剩 ' + left + ' 簍'; }, put = i => { const [x, y] = SP[i]; left--; note(); if (!left) S.z.note = null; const b = S.prop(OBJ('fish_basket'), x, y, { wk: 0.55 }); S.smoke(x, y, 0.5); return b; };
          const come = (x, n) => { for (let j = 0; j < n; j++) S.later(j * 14, () => { splash(S, x + j * 34 - 30, 486, 0.9); const p = S.pet('umibozu', x + j * 34 - 30, 500, 0.5 + j * 0.06, { ph: j * 300 }); T.add(p); }); };
          const pt = (i, f) => S.pt('k', SP[i][0], SP[i][1] + 6, '放一簍魚', () => { S.rm('k'); put(i); f(); }, { obj: null, free: 1 });
          note(); pt(0, () => { const hd = HEAD(S, SP[0][0] - 62, 474); splash(S, hd.x, 474, 1.1); S.cam(SP[0][0] - 20, 500); S.later(46, () => S.say(G.LN('104_side.2'), () => { S.cam(); splash(S, hd.x, 474, 1); S.drop(hd); come(SP[0][0] - 40, 3);
            pt(1, () => { S.later(20, () => S.say(Lx(nar('（水妖排成一排，跟在你後面。）'), ifp('shiro', '……牠們把你當成送魚的。')), () => { splash(S, SP[1][0] + 60, 484, 2); S.say(G.LN('104_side.3'), () => S.drive('大水妖來搶魚', '打到牠肯退開就好', [{ t: 'umibozu', k: 1.2, hp: 1.3, at: [SP[1][0] + 150, 590] }], big => { S.say(G.LN('104_side.4'), () => { T.add(big);
              pt(2, () => { S.cam(SP[2][0] + 60, 520); for (let j = 0; j < 4; j++) S.later(10 + j * 12, () => { const x = 60 + j * 44; splash(S, x, 484, 1.1); const fsh = S.prop(OBJ('fish_ground'), x, 484, { wk: 0.4, bob: 0 }); let t = 0; const f = S.every(() => { t++; fsh.bob = -Math.sin(t / 34 * Math.PI) * HHY(500) * 0.8; if (t < 34) return; S.off(f); S.drop(fsh); splash(S, x, 484, 0.8); }); });
                S.later(70, () => S.say(G.LN('104_side.5'), () => { T.stop(); T.L.forEach((n, j) => S.go(n, 70 + j * 46, 500, () => { splash(S, n.x, 490, 1); S.drop(n); }, 1.8)); S.later(90, () => { S.cam(); S.end(); }); })); }); }); }, { stay: 1 })); })); }); })); }); }) },
        Object.assign(BKA(2), { u: 'n_t_kappa_mentor', name: '河童長者', pid: 'kappa_elder', text: '回報河童長者', lines: G.LN('104_side.6') })] });
    DECO({ map: MAP, when: () => Q.isDone('c2_s2_a'), props: [[OBJ('fish_basket'), 140, 512, { wk: 0.55 }]], pets: [['umibozu', 82, 498, 0.95, { clipY: 474, noSh: 1 }], ['umibozu', 196, 500, 0.8, { clipY: 476, noSh: 1, face: -1, ph: 500 }]] }); }

  /* 河童的小皿：小河童一起去，頭上的水會乾，走一段就要到水邊潑一次 */
  { const BAY = 'W_R02_02', W1 = [900, 504], RD = [1210, 590], W2 = [720, 504], BR = [440, 512], ID9 = 'c2_s2_b', KID = MATE({ name: '小河童', pid: 'kappa_child', u: 'n_kappa_child', maps: ['T_kawagishi', 'hub_city', BAY, 'W_R02_01'], when: () => STP(ID9) === 0, gap: 0.6 });
    B2(2, { title: '河童的小皿', desc: '小河童把頭上的皿弄丟了。', u: 'n_p_otoku', name: '阿常婆婆', pid: 'otsune', lines: G.LN('104_side.7'),
      next: '那孩子現在每天幫我提水。人家說河童會把人拖下水——騙人的，他連跌倒都會先護著我。',
      steps: [{ t: 'fn', map: BAY, text: '陪小河童去歸帆灣找皿', run: (q, done) => SCENE(q, done, S => { let wet = 0.55, lx = G.H.x, ly = G.H.y, dry = 0, busy = 0; const H = G.H, h = KID.h; S.here('小河童');
          S.every(() => { const d = Math.hypot(H.x - lx, H.y - ly); lx = H.x; ly = H.y; if (d < 40 && !busy) wet = Math.max(0, wet - d / 1500); S.z.note = '頭上的水　' + (wet > 0.66 ? '滿滿的' : wet > 0.3 ? '剩一半' : wet > 0 ? '快乾了' : '乾了');
            if (wet <= 0 && !dry && !busy) { dry = 1; KID.hold = 1; S.bub(h, '……頭好暈。'); const n = h.n; S.pt('dry', n ? n.x : H.x, n ? n.y : H.y, '抱他去水邊', () => { S.rm('dry'); const W = [W1, W2, BR].sort((a, b) => Math.abs(a[0] - H.x) - Math.abs(b[0] - H.x))[0]; S.fade(() => { H.x = W[0] + 30; H.y = W[1] + 14; lx = H.x; ly = H.y; if (h.n) { h.n.x = W[0] - 10; h.n.y = W[1] + 4; } splash(S, W[0], W[1] - 12, 0.9); wet = 1; dry = 0; KID.hold = 0; }, () => S.bub(h, '……好多了。')); }, { obj: null, free: 1 }); } });
          const wash = (id, W, L, cb) => S.pt(id, W[0], W[1], '水邊', () => { S.rm(id); busy = 1; KID.hold = 1; S.walk(h, W[0] - 34, W[1] - 2, () => { KID.hold = 1; if (h.n) h.n.face = 1; splash(S, W[0] - 30, W[1] - 14, 0.8); S.later(20, () => { wet = 1; S.say(L, () => { busy = 0; KID.hold = 0; cb(); }); }); }, 1.6); }, { obj: null, free: 1 });
          S.prop(OBJ('flat_reeds'), RD[0], RD[1]); const pier = S.prop(OBJ('bridge_pier_dish'), BR[0], BR[1]);
          wash('a', W1, G.LN('104_side.8'), () => S.pt('b', RD[0], RD[1] + 8, '蘆葦叢', () => S.say(G.LN('104_side.9'), () => { S.rm('b'); wet = Math.min(wet, 0.5);
            wash('c', W2, G.LN('104_side.10'), () => S.pt('d', BR[0], BR[1] + 10, '小橋下', () => { busy = 1; KID.hold = 1; S.walk(h, BR[0] + 62, BR[1] + 8, () => { KID.hold = 1; if (h.n) h.n.face = -1; S.ask(G.LN('104_side.11'), [['我去拿', G.LN('104_side.12'), 'me'], ['我拉著你，你自己拿', G.LN('104_side.13'), 'self']],
              v => { set('c2_dish', v); S.rm('d'); splash(S, BR[0] + 30, BR[1] - 6, 1.3); S.fade(() => { S.drop(pier); }, () => S.say(Lx(nar('（小河童把皿戴回頭上。水晃了一下，沒有灑出來。）'), ifp('shiro', '……一滴都沒少。')), () => S.end())); }); }, 1.6); }, { obj: null, free: 1 })); }), { obj: null, free: 1 })); }) },
        { t: 'talk', map: 'T_kawagishi', at: [498, 548], u: 'n_t_kappa_mentor', name: '河童長者', pid: 'kappa_elder', text: '帶小河童回去', lines: G.LN('104_side.14') }] });
    DECO({ map: 'T_kawagishi', when: () => !!F().ch2 && main1(2) && !Q.state(ID9), who: [['n_kappa_child', '小河童', 476, 556, ['……皿不見了。', '……我沒有哭。是水。'], { pid: 'kappa_child' }]] });
    DECO({ map: BAY, when: () => Q.isDone(ID9), pets: [['n_t_kappa_mentor', 640, 498, 0.62, { clipY: 474, noSh: 1 }]], tick: L => { const n = L[0], u = G.t * 0.006; n.x = 610 + Math.sin(u) * 190; n.face = Math.cos(u) > 0 ? 1 : -1; if (G.t % 40 === 0 && G.QSTAGE) G.QSTAGE.play('b_kappa', 'kappataisho_water_splash', { x: n.x - n.face * 16, y: 476, size: HHY(480) * 0.6, by: 'w', anc: 'b', tpf: 3, a: 0.8 }); } }); }

  /* ======================= 第 3 章 ======================= */
  /* 被符迷住的野狐：打到沒力氣就停手，撕掉背上的符 */
  { const CAVE = 'E03_1', FX = 'n_a_fox', PEEL = [G.LN('104_side.15'), G.LN('104_side.16'), G.LN('104_side.17'), G.LN('104_side.18')];
    A2(3, { title: '被符迷住的野狐', desc: '幾隻年輕的野狐，被貼了道摩的符。', u: 'n_t_fox_elder', name: '狐族長者', pid: 'fox_elder', lines: G.LN('104_side.19'),
      steps: [{ t: 'fn', map: CAVE, text: '撕掉野狐背上的符', run: (q, done) => SCENE(q, done, S => { S.here('野狐', '最小的野狐'); const L = []; let n = 0; S.z.note = '還有 4 隻';
          const peel = (p, i) => { const of = S.prop(OBJ('ofuda'), p.x - 4 * p.face, p.y + 1, { wk: 0.13, bob: -HHY(p.y) * 0.3 }); S.pt('f' + i, p.x, p.y + 6, '撕掉符', () => { S.rm('f' + i); G.H.face = p.x < G.H.x ? -1 : 1; const x = p.x, y = p.y; S.drop(of); S.drop(p); const x2 = S.pet(FX, x, y, 0.55, { face: p.face }); L.push(x2); S.fx('fx_seal_big', 'shatter', { x, y: y - HHY(y) * 0.3, size: HHY(y) * 0.9, by: 'w', tpf: 3, add: 1, tint: '190,150,255' }); const k = n++; S.z.note = n < 4 ? '還有 ' + (4 - n) + ' 隻' : null;
              S.later(18, () => S.say(Lx(PEEL[k], k === 0 ? ifp('kuzuha', '撕的時候輕一點。毛會跟著掉。') : null), () => { if (n >= 4) S.later(20, small); })); }, { obj: null, free: 1 }); };
          const small = () => { const s = S.pet(FX, 1500, 560, 0.36, { face: 1 }); S.cam(1440, 580); S.later(50, () => { S.cam(); S.pt('s', 1500, 568, '縮在角落的小狐狸', () => S.say(G.LN('104_side.20'), () => { S.rm('s'); const b = L[L.length - 1]; b.act = 'walk'; S.go(b, 1448, 566, () => { b.act = 'idle'; b.face = 1; S.later(16, () => S.say(G.LN('104_side.21'), () => { b.act = s.act = 'walk'; S.go(b, 60, 600, null, 2.2); S.go(s, 60, 606, null, 2.2); L.forEach((o, j) => { if (o === b) return; o.act = 'walk'; S.go(o, 40, 590 + j * 12, null, 2.4); }); S.later(100, () => S.end()); })); }, 2.6); }), { obj: null, free: 1 }); }); };
          S.say(G.LN('104_side.22'), () => S.drive('把野狐打醒', '打到沒力氣就停手', [{ t: 'yokyubi', n: 4 }], null, { each: (p, e, left) => { p.act = 'hit'; S.later(24, () => { p.act = 'idle'; peel(p, left); }); } })); }) },
        Object.assign(BKA(3), { u: 'n_t_fox_elder', name: '狐族長者', pid: 'fox_elder', text: '回報狐族長者', lines: G.LN('104_side.23'),
          play: (q, nx) => SCENE(q, nx, S => { S.here('狐族長者'); const H = G.H; for (let i = 0; i < 4; i++) S.pet(FX, H.x - 60 - i * 40, H.y + 34 + (i % 2) * 14, 0.5, { face: 1 }); S.later(20, () => S.say(Q.sl(q, 1), () => S.end())); }, { quiet: false }) })] }); }

  /* 嫁入行列的鈴鐺：三個地方在響，狐火學得很急，真的很慢 */
  { const ROAD = 'W_R03_02', PT = [[330, 590], [860, 740], [1370, 600]];
    B2(3, { title: '嫁入行列的鈴鐺', desc: '新娘手上的鈴鐺掉了。', u: 'n_sagitsune', name: '鷺狐', pid: 'sagikitsune', next: '新娘說，明年春天要來兩岸城看櫻花。到時候，鈴鐺會一路響過橋。',
      lines: G.LN('104_side.24'),
      steps: [{ t: 'fn', map: ROAD, text: '在迎親小路聽鈴聲，找出真的那個', run: (q, done) => SCENE(q, done, S => { const ok = Math.random() * 3 | 0, B = PT.map(([x, y]) => S.prop(OBJ('bush'), x, y, { wk: 0.8 })), gone = {}; let near = 0; S.sky({ night: 1 });
          S.every(() => PT.forEach(([x, y], i) => { if (gone[i]) return; const T = i === ok ? 128 : 34 + i * 5; if ((S.t + i * 17) % T) return; const k = HHY(y); S.fx('fx_foeorb', 'tal_hit', { x, y: y - k * 0.5, size: k * (i === ok ? 0.95 : 0.6), tpf: 3, add: 1, tint: i === ok ? '255,226,150' : '170,205,255' }); B[i].jit = 3; S.later(4, () => { B[i].jit = 0; }); if (S.near(x, y, 5)) { near = 1; G.AU && G.AU.sfx && G.AU.sfx('ui'); } }));
          const good = i => { const [x, y] = PT[i]; S.drop(B[i]); gone[i] = 1; const c = S.prop(OBJ('fox_cub_bell'), x, y, { wk: 0.5 }), end = L => { S.sky({}); S.say(L, () => S.end()); };
            S.say([...G.LN('104_side.25'), { choice: [{ label: '用糰子跟牠換', then: [{ do: () => set('c3_bell', 'dango') }] }, { label: '等牠睡醒', then: [{ do: () => set('c3_bell', 'wait') }] }] }], () => { if (C('c3_bell') !== 'wait') return end(G.LN('104_side.26'));
              S.fade(() => { S.sky({}); S.drop(c); S.pet('n_a_fox', x, y, 0.38, {}); G.H.x = x - 60; G.H.y = y + 12; G.H.face = 1; }, () => S.say(G.LN('104_side.27'), () => S.end())); }); };
          const bad = i => { const [x, y] = PT[i]; gone[i] = 1; S.drop(B[i]); const w = S.pet('kitsunebi_ao', x, y, 0.6, { noSh: 1 }); S.say(G.LN('104_side.28'), () => { S.drop(w); S.fight('狐火撲了上來', [{ t: ['kitsunebi', 'kitsunebi_ao'], n: 4 }], () => {}); }); };
          S.say(Lx(nar('（路邊有三個地方在響。叮叮叮。叮叮叮叮。……叮。）'), ifp('kuzuha', '狐火學東西，都學得太急。')), () => PT.forEach(([x, y], i) => S.pt('b' + i, x, y + 10, '會響的草叢', () => { S.rm('b' + i); (i === ok ? good : bad)(i); }, { obj: null, free: 1 }))); }) },
        Object.assign(BKB(3), { u: 'n_t_fox_elder', name: '狐族長者', pid: 'fox_elder', text: '把鈴鐺送回去', lines: Lx(...G.LN('104_side.29'), () => C('c3_bell') === 'wait' ? say('sagikitsune', '今天早上門口來了一隻小狐狸。牠說，牠是來喝喜酒的。') : null) })] }); }

  /* ======================= 第 4 章 ======================= */
  /* 青苔石坡的雷妖：雷一直落下來；看三棵樹，找出被釘釘子的那棵，拔掉 */
  { const MAP = 'E04_2', TR = [[250, 486], [960, 392], [1300, 328]], FO = ['enemy_raiju', 'muraiju', 'naruikazuchi'];
    A2(4, { title: '青苔石坡的雷妖', desc: '青苔石坡這幾天，一天落十幾次雷。', u: 'n_t_tengu_elder', name: '天狗長者', pid: 'tengu_elder', lines: G.LN('104_side.30'),
      steps: [{ t: 'fn', map: MAP, text: '看看三棵大樹，找出是什麼在叫雷', run: (q, done) => SCENE(q, done, S => { let stop = 0; S.sky({ rain: 1 }); const nail = S.prop(OBJ('seal_nail'), TR[2][0], TR[2][1] + 1, { wk: 0.24, cutB: 0.26, rot: -1.25, bob: -HHY(330) * 0.55 });
          const st = S.strike({ every: 84, warn: 56, dmg: 0.09, first: 40, off: () => stop, at: () => { const x = G.H.x + (Math.random() - 0.4) * 260; return G.SC.snap(x, G.H.y + (Math.random() - 0.5) * 60, 'walk', 160) || [G.H.x, G.H.y]; } });
          S.pt('a', TR[0][0], TR[0][1] + 8, '燒焦的樹', () => S.say(G.LN('104_side.31'), () => S.rm('a')), { obj: null, free: 1 });
          S.pt('b', TR[1][0], TR[1][1] + 8, '有鳥窩的樹', () => S.say(Lx(nar('（窩裡有三隻小鳥，擠在一起發抖。）'), ifp('hayate', '……我把牠們移到那邊去。你繼續找！')), () => S.rm('b')), { obj: null, free: 1 });
          S.pt('c', TR[2][0], TR[2][1] + 12, '樹幹上的鐵釘', () => S.say(Lx(nar('（樹幹上釘著一根黑鐵釘，上面刻著符。）'), ifp('hayate', '跟雷獸身上的一樣！')), () => { ['a', 'b', 'c'].forEach(S.rm); stop = 1;
            S.guard({ p: [TR[2][0], TR[2][1] + 22], caster: false, channel: 1, keepHero: 1, dur: 13, foes: FO, maxN: 4, every: 260, dist: 260, elite: false, sigil: false, aura: false, inflow: false, shards: false, marks: [], fin: 'plain', bolts: 130, title: '拔掉鐵釘', sub: '雷妖圍上來了', barLabel: '拔釘子', doneTitle: '釘子拔出來了', lines: { far: '靠近樹才能拔！', near: '雷妖靠過來了！', hit: '手滑了一下！' } }, () => { S.drop(nail); S.prop(OBJ('seal_nail_pulled'), TR[2][0] - 20, TR[2][1] + 24, { wk: 0.42 }); S.sky({}); S.later(20, () => S.say(G.LN('104_side.32'), () => S.end())); }); }), { obj: null, free: 1 }); }) },
        Object.assign(BKA(4), { u: 'n_t_tengu_elder', name: '天狗長者', pid: 'tengu_elder', text: '回報天狗長者', lines: Lx(...G.LN('104_side.33'), ifp('hayate', '鳥窩那三隻，我去看過了。昨天都會飛了！')) })] }); }
  /* 礦坑的平安符：三根避雷柱輪流被打，看準空檔走過去 */
  { const MAP = 'W_R04_02', PO = [[420, 640], [880, 760], [1330, 640]];
    B2(4, { title: '礦坑的平安符', desc: '平八把娘縫的平安符掉在礦坑附近了。', u: 'n_p_heihachi', name: '平八', pid: 'heihachi', next: '我娘把那個燒黑的平安符，跟我爹的牌位放在一起。她說，那是我們家被雷劈過還活著的證據。',
      lines: G.LN('104_side.34'),
      steps: [{ t: 'fn', map: MAP, text: '看準雷打完的空檔，找避雷柱底下', run: (q, done) => SCENE(q, done, S => { let i = 0, n = 0; PO.forEach(([x, y]) => S.prop(OB2('camp_dm_pillar_off'), x, y - 6, { wk: 0.62 }));
          S.strike({ every: 26, warn: 66, r: 1.35, dmg: 0.12, first: 0, at: () => { const p = PO[i++ % 3]; return [p[0], p[1] + 4]; } });
          const it = [[-34, 'bento_box', 0.4, '飯盒', G.LN('104_side.35')], [36, 'broken_geta', 0.34, '斷掉的木屐', G.LN('104_side.36')], [40, 'thunder_cairn', 0.62, '雷紋石', G.LN('104_side.37')]];
          it.forEach(([dx, im, wk, nm, L], j) => { const x = PO[j][0] + dx, y = PO[j][1] + 14, p = S.prop(OBJ(im), x, y, { wk }); S.pt('p' + j, x, y + 4, nm, () => { S.rm('p' + j); S.say(L, () => { if (j < 2) S.drop(p); if (++n >= 3) S.later(20, () => S.end()); }); }, { obj: null, free: 1 }); });
          S.say(G.LN('104_side.38')); }) },
        Object.assign(BKB(4), { dx: -260 + 120 + 62, u: 'n_farm_wife', name: '平八的娘', pid: 'heihachi_mother', text: '把東西送回去', lines: G.LN('104_side.39') })] }); }

  /* ======================= 第 5 章 ======================= */
  /* 搶炭的野盜：追著炭車跑，打掉護車的人，躲開丟下來的炭袋，最後輪子卡住 */
  { const MAP = 'E05_1';
    A2(5, { title: '搶炭的野盜', desc: '守爐用的炭，被野盜整車推走了。', u: 'n_t_oni_veteran', name: '鬼鍛冶權六', pid: 'gonroku', lines: G.LN('104_side.40'),
      steps: [{ t: 'fn', map: MAP, text: '追上推著炭車的野盜', run: (q, done) => SCENE(q, done, S => { S.here('野盜', '野盜頭', '另一個野盜'); const H = G.H; if (H.x > 420) { H.x = 200; H.y = 520; } H.face = 1; const Y = 560, cart = S.prop(OBJ('log_cart'), 620, Y, { wk: 1.5, face: -1 }), SK = [0, 1, 2].map(i => S.prop(OBJ('rice_bag'), 620, Y + 0.5, { wk: 0.42 })), PU = ['nobushi', 'bandit_leader'].map((t, i) => S.pet(t, 560 - i * 40, Y + 6 - i * 12, 1, { face: 1, act: 'walk' })); let roll = 0, on = 1;
          S.every(() => { const k = HHY(Y), mv = Math.abs(cart.x - (cart._l || cart.x)) > 0.05; cart._l = cart.x; roll += mv ? 0.3 : 0; cart.bob = mv ? -Math.abs(Math.sin(roll)) * 2 : 0; SK.forEach((s, i) => { if (!s || s._off) return; s.x = cart.x - k * 0.42 + i * k * 0.36; s.y = Y + 0.5 + i * 0.1; s.bob = cart.bob - k * 0.5; }); if (on) PU.forEach((p, i) => { p.x = cart.x - k * (0.95 + i * 0.5); p.act = mv ? 'walk' : 'idle'; }); if (mv && S.t % 16 === 0) S.fx('x2_core', 'fx_dust', { x: cart.x - k * 0.5, y: Y, size: k * 0.7, by: 'w', tpf: 3, a: 0.5, layer: 'g' }); });
          /* 往主角腳邊丟一袋：先亮圈再落下 */
          const toss = () => { const s = S.prop(OBJ('rice_bag'), cart.x, Y + 8, { wk: 0.42 }), x0 = cart.x, tx = H.x, ty = H.y, k = HHY(ty); let t = 0; S.fx('x2_boss', 'fx_warn_circle', { x: tx, y: ty, size: k * 1.7, by: 'w', sy: 0.45, tpf: 6, loop: 8, layer: 'g', a: 0.9, tint: '255,190,110' });
            const f = S.every(() => { t++; const u = Math.min(1, t / 46); s.x = x0 + (tx - x0) * u; s.y = Y + (ty - Y) * u; s.bob = -Math.sin(u * Math.PI) * k * 1.7 - k * 0.5 * (1 - u); if (u < 1) return; S.off(f); s.bob = 0; S.fx('x2_core', 'fx_dust', { x: tx, y: ty, size: k * 1.6, by: 'w', tpf: 3, a: 0.8 }); G.SC.shake = 4; if (Math.hypot(H.x - tx, (H.y - ty) * 1.5) < k * 0.85 && G.hurtHero) try { G.hurtHero(Math.round(H.hpMax * 0.06), tx); } catch (x) {} S.later(170, () => { S.smoke(s.x, s.y, 0.8); S.drop(s); }); }); };
          const ride = (x, spd, cb) => S.walk({ n: cart, q: [] }, x, Y, cb, spd), clear = (L, cb) => { const f = S.every(() => { if (L.some(e => e.st !== 'dead' && e.hp > 0)) return; S.off(f); cb(); }); };
          S.say(G.LN('104_side.41'), () => { ride(930, 0.9); G.UI.banner('追上炭車', '打掉護車的人');
            S.mob([{ t: 'nobushi', n: 2 }, { t: 'bandit_knife', n: 1 }], L => clear(L, () => S.say(G.LN('104_side.42'), () => { SK[2]._off = 1; S.drop(SK[2]); toss(); S.later(66, toss); S.later(132, toss); ride(1330, 1.15);
              S.later(150, () => S.mob([{ t: 'nobushi', n: 2 }, { t: 'sanzoku', n: 2 }], L2 => clear(L2, () => { const go = () => { if (Math.abs(cart.x - 1330) > 4) return S.later(10, go); stuck(); }; go(); }), { front: 1, dist: 260 })); })), { front: 1, dist: 240 }); });
          const stuck = () => { let t = 0; const f = S.every(() => { t++; cart.jit = Math.sin(t * 0.8) * 2; if (t < 40) return; S.off(f); cart.jit = 0; cart.rot = 0.09; G.SC.shake = 4; S.later(16, () => S.ask(G.LN('104_side.43'), [['炭拿走，放他們走', G.LN('104_side.44'), 'let'], ['叫他們自己推回去', G.LN('104_side.45'), 'push']], v => { set('c5_coal', v); on = 0; cart.rot = undefined;
                if (v === 'push') { cart.face = 1; PU.forEach((p, i) => { p.x = cart.x + 70 + i * 34; p.face = -1; p.act = 'walk'; }); S.walk({ n: cart, q: [] }, -120, Y, null, 1.4); PU.forEach((p, i) => S.go(p, -50 + i * 34, p.y, null, 1.4)); return S.later(150, () => S.end()); }
                PU.forEach(p => { p.face = 1; p.act = 'walk'; S.go(p, 1760, p.y, null, 2.2); }); S.later(80, () => S.end()); })); }); }; }) },
        Object.assign(BKA(5), { u: 'n_t_oni_veteran', name: '鬼鍛冶權六', pid: 'gonroku', text: '回報鬼鍛冶權六', lines: () => G.LN('104_side.46').concat(C('c5_coal') === 'push' ? G.LN('104_side.47') : G.LN('104_side.48')) })] });
    DECO({ map: 'W_R05_01', when: () => Q.isDone('c5_s2_a'), props: [[OBJ('log_cart'), 640, 640, { wk: 1.5 }], [OBJ('rice_bag'), 616, 641, { wk: 0.42, bob: -30 }], [OBJ('rice_bag'), 646, 641.1, { wk: 0.42, bob: -30 }]] }); }
  /* 長屋的失物：三處線索不變；竹簍裡另外三樣東西，問清楚是誰的 */
  { const MAP = 'W_R05_02', OW = [['okyu', '阿久婆婆', 'n_p_otoku', 1060, 640, 'pin', G.LN('104_side.49'), G.LN('104_side.50')], ['jinzo', '甚藏', 'n_jinzo', 1390, 620, 'key', G.LN('104_side.51'), G.LN('104_side.52')], ['kid', '小孩', 'n_renta', 820, 760, 'top', G.LN('104_side.53'), G.LN('104_side.54')]], IT = { pin: '髮簪', top: '木陀螺', key: '鑰匙' };
    B2(5, { title: '長屋的失物', desc: '千景在找娘留下的梳子。', u: 'n_chikage', name: '千景', pid: 'chikage', next: () => C('c5_truth') === 'truth' ? '共灶重新點起來以後，我每天早上都在灶前梳頭。權太先生說，看起來很像我娘。' : (Q.isDone('c6_s_record') ? '我每天早上都在灶前梳頭。權太先生出獄回來以後，話變少了，可是每天都會來添柴。' : '我每天早上都在灶前梳頭。灶前空著一個位置……我一直替權太先生留著。'),
      lines: G.LN('104_side.55'),
      steps: [{ t: 'gather', map: MAP, text: '在大灶廣場找梳子', spots: [{ at: 'center', dx: -260, label: '灶房後', lines: G.LN('104_side.56') }, { at: 'center', dx: 40, label: '井邊', lines: Lx(...G.LN('104_side.57')) }, { at: 'center', dx: 300, label: '晾衣竿下', lines: G.LN('104_side.58') }] },
        { t: 'fn', _si: 'n0', map: MAP, text: '把竹簍裡的東西還給人', run: (q, done) => SCENE(q, done, S => { const left = ['pin', 'top', 'key']; const note = () => { S.z.note = '還有　' + left.map(k => IT[k]).join('、'); }; note();
          OW.forEach(([pid, nm, u, x, y, want, yes, no]) => { const h = S.who(u, nm, x, y, Object.assign({ pid }, u === 'n_renta' ? { r: 0.72 } : {})); S.pt(pid, x, y + 4, nm, () => { S.face(h, G.H.x < x ? -1 : 1); S.ask([nar('（要把哪一樣拿給' + nm + '？）')], left.map(k => [IT[k], k === want ? yes : no, k]).concat([['等一下', [], 0]]), v => { if (v !== want) return; left.splice(left.indexOf(v), 1); S.rm(pid); note(); if (!left.length) { S.z.note = null; S.later(20, () => S.end()); } }); }, { obj: null, free: 1, kind: 'talk' }); }); }, { quiet: false }) },
        Object.assign(BKB(5), { u: 'n_chikage', name: '千景', pid: 'chikage', text: '把梳子還給千景', lines: G.LN('104_side.59') })] }); }

  /* ======================= 第 6 章 ======================= */
  /* 會動的石佛：背對牠們的時候會偷偷靠近；看出來就去敲一敲 */
  { const MAP = 'E06_2', XS = [260, 460, 660, 860, 1060, 1260, 1460];
    const ART = { a: OBJ('stone_buddha'), b: OBJ('stone_buddha_turn') }, art = k => ART[k];
    A2(6, { title: '會動的石佛', desc: '石佛山坡的石佛，數來數去多了三尊。', u: 'n_mohei', name: '茂兵衛爺', pid: 'mohei', lines: G.LN('104_side.60'),
      steps: [{ t: 'fn', map: MAP, text: '找出三尊會動的石佛', run: (q, done) => SCENE(q, done, S => { const H = G.H, wk = 0.62, all = [], pick = [1, 3, 5, 7, 9, 11, 13].sort(() => Math.random() - 0.5).slice(0, 3); H.x = Math.max(120, Math.min(420, H.x)); S.img(art('b')); const IK = k9 => 'zs_' + art(k9).replace(/\W/g, '_'); let got = 0, bad = 0, busy = 0, heard = 0, cur = null;
          for (let r = 0; r < 2; r++) XS.forEach((x, i) => { const n = S.prop(art('a'), x + (r ? 60 : 0), r ? 700 : 560, { wk }); n.i = all.length; n.x0 = n.x; n.mv = pick.includes(n.i); all.push(n); });
          S.every(() => { if (busy) return; const k = HHY(H.y); let best = null, bd = k * 1.25; for (const n of all) { if (n.ok) continue; const pk = n.mv && Math.abs(n.x - n.x0) > k * 0.6; n.qsimg = IK(pk ? 'b' : 'a'); if (pk) n.face = H.x > n.x ? 1 : -1;   /* 動過的那幾尊，頭會偷偷轉過來看你 */ const dx = n.x - H.x, back = Math.sign(dx) !== H.face && Math.abs(dx) > k * 1.6;
                if (n.mv && back && Math.abs(dx) > k * 2 && Math.abs(n.x - n.x0) < k * 2.4) { n.x -= Math.sign(dx) * 0.9; n.jit = Math.sin(S.t) * 0.8; if (S.t % 22 === 0) { S.fx('x2_core', 'fx_dust', { x: n.x, y: n.y, size: k * 0.6, by: 'w', tpf: 3, a: 0.5, layer: 'g' }); G.AU && G.AU.sfx && G.AU.sfx('ui'); } if (!heard && Math.abs(n.x - n.x0) > k * 0.8) { heard = 1; H.face = -H.face; S.say(Lx(...G.LN('104_side.61'), ifp('shiro', '我當了三百年的石頭。石頭不會動。會動的，就不是石頭。'))); } } else n.jit = 0;
                const d = Math.hypot(dx, (n.y - H.y) * 1.4); if (d < bd) { bd = d; best = n; } }
              if (best !== cur) { cur = best; S.rm('n'); if (best) S.pt('n', best.x, best.y + 14, '敲一敲', () => knock(best), { obj: null, free: 1 }); } else if (cur) { const m = S.z.marks.find(q9 => q9.zid === 'n'); if (m) m.x = cur.x; } });
          const knock = n => { S.rm('n'); cur = null; H.face = n.x < H.x ? -1 : 1; G.AU && G.AU.sfx && G.AU.sfx('hit'); n.jit = 0; if (!n.mv) { bad++; return S.say(bad === 1 ? G.LN('104_side.62') : Lx(nar('（硬邦邦的。是真的石佛。）'), bad === 2 ? ifp('shiro', '再敲下去，佛都要生氣了。') : null)); }
            n.ok = 1; got++; busy = 1; S.z.note = '找到　' + got + '／3';
            if (got < 3) { S.fx('fx_seal_big', 'shatter', { x: n.x, y: n.y - HHY(n.y) * 0.5, size: HHY(n.y) * 1.3, by: 'w', tpf: 3, tint: '210,200,180' }); return S.say(G.LN('104_side.63'), () => { S.smoke(n.x, n.y, 1.4); S.drop(n); S.fight('裝成石佛的妖怪', [{ t: ['nurikabe', 'konaki_jiji'], n: 3 }], () => { busy = 0; }); }); }
            S.z.note = null; S.smoke(n.x, n.y, 1.4); S.drop(n); const p = S.pet('konaki_jiji', n.x, n.y, 0.95, {}); p.hop = 1; S.here('妖怪');
            S.say(G.LN('104_side.64'), () => S.end()); };
        }) },
        Object.assign(BKA(6), { u: 'n_mohei', name: '茂兵衛爺', pid: 'mohei', text: '回報茂兵衛爺', lines: G.LN('104_side.65') })] });
    DECO({ map: MAP, when: () => Q.isDone('c6_s2_a'), props: [[OB2('item_onigiri_one'), 900, 566, { wk: 0.2 }]], pets: [['konaki_jiji', 862, 556, 0.95, { fz: 0, face: 1 }]] }); }
  /* 古約的抄本：風把三張紙吹得滿橋跑，追回來再排順序 */
  { const MAP = 'W_R06_02', PG = ['……地先載', '之，天後覆', '之，人立其中。'];
    B2(6, { title: '古約的抄本', desc: '花澄找到一本缺頁的抄本。', u: 'n_hanasumi', name: '花澄', pid: 'hanasumi', next: '爺爺把抄本補好了，說要拿去給私塾當課本。我、我負責唸給小孩子聽！',
      lines: G.LN('104_side.66'),
      steps: [{ t: 'fn', map: MAP, text: '在雪中石橋追回三張紙', run: (q, done) => SCENE(q, done, S => { const H = G.H; S.prop(OBJ('plank_rail'), 700, 640); const TH = S.prop(OBJ('collapsed_teahouse'), 1360, 690, { wk: 2.2 }); let got = 0, L = [], wind = 0;
          S.every(() => { if (wind && S.t % 10 === 0) S.fx('b_kama', 'kama_wind_lane', { x: H.x + (Math.random() - 0.3) * 620, y: 610 + Math.random() * 230, size: 150 + Math.random() * 130, by: 'w', tpf: 3, a: 0.4 });
            for (const p of L.slice()) { const k = HHY(p.y), dx = p.x - H.x, dy = p.y - H.y, d = Math.hypot(dx, dy * 1.4); p.w += 0.05; p.bob = -k * (0.45 + 0.3 * Math.sin(p.w * 1.7)); p.rot = Math.sin(p.w * 2.3) * 0.7; if (p.home) { p.x += (1290 - p.x) * 0.03; p.y += (716 - p.y) * 0.03; if (Math.abs(p.x - 1290) < 8) { p.home = 0; p.land = 1; p.bob = 0; p.rot = 0.2; L = L.filter(o => o !== p); last(p); } continue; }
              let vx = Math.sin(p.w) * 1.2 + (d < k * 3 ? Math.sign(dx || 1) * 1.7 : 0), vy = Math.cos(p.w * 0.8) * 0.5 + (d < k * 2 ? Math.sign(dy || 1) * 0.5 : 0); p.gust = Math.max(0, (p.gust || 0) - 1); if (!p.gust && d < k * 1.6 && Math.random() < 0.02) p.gust = 26; if (p.gust) vx += Math.sign(dx || 1) * 2; p.x = Math.max(180, Math.min(1180, p.x + vx)); p.y = Math.max(640, Math.min(830, p.y + vy)); if (p.x <= 182 || p.x >= 1178) p.w += 1.6;
              if (d < k * 0.75) { L = L.filter(o => o !== p); S.drop(p); got++; S.smoke(p.x, p.y, 0.5); G.AU && G.AU.sfx && G.AU.sfx('ui'); S.z.note = '紙　' + got + '／3'; if (got === 1) S.say(G.LN('104_side.67')); if (got === 2) { const z = L[0]; if (z) z.home = 1; } } } });
          const last = p => { S.cam(1300, 700); S.later(30, () => S.say(Lx(nar('（紙飄到倒塌的茶屋前。茶屋的梁下，壓著一個布包。）'), ifp('shiro', '……有人想把它帶走，可是沒能逃出來。')), () => { S.cam(); S.pt('z', 1290, 726, '茶屋前的紙', () => { S.rm('z'); S.drop(p); got = 3; S.z.note = null; wind = 0; S.say(G.LN('104_side.68'), sort); }, { obj: null, free: 1 }); })); };
          const sort = () => { const o = []; const ask = () => { const rest = [0, 1, 2].filter(i => !o.includes(i)), nm = ['第一張', '第二張', '第三張'][o.length]; if (rest.length === 1) { o.push(rest[0]); return fin(); } S.ask([雪(nm + '是哪一張？')], [2, 0, 1].filter(i => rest.includes(i)).map(i => [PG[i], [], i + 1]), v => { o.push(v - 1); ask(); }); }; const fin = () => { const t = o.map(i => PG[i].replace('……', '')).join(''); if (o.join() === '0,1,2') return S.say(G.LN('104_side.69'), () => S.end()); S.say([雪('「' + t.replace(/。$/, '') + '」……唸起來怪怪的。')], sort); }; ask(); };
          S.pt('r', 700, 660, '扶手上的紙', () => { S.rm('r'); wind = 1; S.fx('b_kama', 'kama_wind_lane', { x: 700, y: 640, size: 320, by: 'w', tpf: 3, a: 0.8 }); [[640, 700], [760, 680], [820, 760]].forEach(([x, y], i) => { const p = S.prop(OBJ('name_paper'), x, y, { wk: 0.3 }); p.w = i * 2; L.push(p); }); S.z.note = '紙　0／3'; S.later(30, () => S.say(G.LN('104_side.70'))); }, { obj: null, free: 1 }); }) },
        Object.assign(BKB(6), { u: 'n_mohei', name: '茂兵衛爺', pid: 'mohei', text: '把抄本送回去', lines: G.LN('104_side.71') })] }); }

  /* ======================= 第 7 章 ======================= */
  /* 古道上的紙兵：砍不斷；引到水邊，一碰水就垮 */
  { const MAP = 'E07_1', BANK = 536;
    A2(7, { title: '古道上的紙兵', desc: '紙閣逃出來的紙兵，躲進地底的洞裡。', u: 'n_fumiya', name: '文也', pid: 'fumiya', lines: G.LN('104_side.72'),
      steps: [{ t: 'fn', map: MAP, text: '把紙兵引到水邊', run: (q, done) => SCENE(q, done, S => { const H = G.H; let L = [], wave = 0, seen = 0, wet1 = 0, kept = null;
          S.every(() => { if (S.t % 24 === 0) { const x = H.x + (Math.random() - 0.5) * 700; S.fx('b_kappa', 'kappataisho_tide_wave', { x, y: 508, size: HHY(508) * 1.3, by: 'w', anc: 'b', tpf: 5, a: 0.5 }); }
            for (const e of L.slice()) { if (e.st === 'dead' || e.hp <= 0) { L = L.filter(o => o !== e); continue; } const k = HHY(e.y);
              if (e.y < BANK && !(e.delay > 0)) { splash(S, e.x, e.y, 1.2); L = L.filter(o => o !== e); if (wave >= 2 && !L.length && !kept) { kept = e; const x = e.x, y = e.y; S.off3(e); return S.later(20, () => solo(x, Math.max(y, 560))); } S.fx('fx_seal_big', 'shatter', { x: e.x, y: e.y - k * 0.4, size: k, by: 'w', tpf: 3, tint: '220,225,240' }); S.off3(e); G.UI.toast('紙兵垮了'); if (!wet1) { wet1 = 1; S.say(G.LN('104_side.73')); } continue; }
              if (e.hp < e.hpMax * 0.45) { e.hp = e.hpMax; e.stun = Math.max(e.stun || 0, 24); S.fx('x2_core', 'fx_smoke', { x: e.x, y: e.y - k * 0.3, size: k * 1.1, by: 'w', tpf: 3, a: 0.7 }); if (!seen) { seen = 1; S.say(G.LN('104_side.74')); } }
              /* 主角站在水邊時，紙兵會一路跟到水邊 */
              if (H.y < BANK + 16 && !(e.delay > 0) && (e.st === 'walk' || e.st === 'idle') && Math.abs(e.x - H.x) < k * 4 && G.SC.walkable(e.x, e.y - 1.1)) e.y -= 1.1; }
            if (wave && !L.length && !kept && !S.z.sp) go(); });   /* 第二批沒碰到水就被打倒（一刀砍死）＝再來一批，不然沒有最後那一隻，任務卡住 */
          const go = () => { wave++; S.z.sp = 1; S.mob([{ t: 'shikigami_doll', n: wave === 1 ? 4 : 5, hp: 1.4 }], l => { L = l; S.z.sp = 0; }, { dist: 320 }); };
          const solo = (x, y) => { S.z.note = null; const p = S.pet('shikigami_doll', x, y, 1, { fz: 0 }); S.cam(x, y - 20); S.later(40, () => S.say(G.LN('104_side.75'), () => { S.cam(); S.pt('p', x, y + 6, '撕掉符', () => { S.rm('p'); S.drop(p); S.smoke(x, y, 0.8); S.prop(OBJ('paper_pile'), x, y, { wk: 0.6 }); S.later(20, () => S.say(G.LN('104_side.76'), () => S.end())); }, { obj: null, free: 1 }); })); };
          G.UI.banner('洞裡的紙兵', ''); go(); }) },
        Object.assign(BKA(7), { u: 'n_fumiya', name: '文也', pid: 'fumiya', text: '回報文也', lines: G.LN('104_side.77') })] }); }
  /* 布街的染料：從水缸提水潑開紙人，找回三樣東西；最後一桶水怎麼用 */
  { const MAP = 'W_R07_02', 芳 = t => say('yoshian', t), JAR = [180, 566], G3 = [[560, 600, 'indigo_seeds', 0.62, '石縫裡的種子'], [940, 620, 'dye_vat', 0.8, '藍色的染缸'], [1380, 640, 'indigo_basket', 0.62, '裝草根的竹簍']];
    B2(7, { title: '布街的染料', desc: '紙人把染坊的藍缸全搬走了。', u: 'n_hoan', name: '芳庵', pid: 'yoshian', next: '小雪姑娘的頭巾染好了。顏色……比我年輕時染的還漂亮。', lines: G.LN('104_side.78'),
      steps: [{ t: 'fn', map: MAP, text: '提水潑開紙人，找回三樣東西', run: (q, done) => SCENE(q, done, S => { const H = G.H; let full = 0, open = 0; S.prop(OBJ('indoor_water_jar'), JAR[0], JAR[1], { wk: 0.62 }); S.prop(OBJ('black_paper_heap'), 1040, 600, { wk: 0.8 });
          const PP = G3.map(([x, y, im, wk]) => { S.prop(OBJ(im), x, y, { wk }); return [0, 1, 2].map(j => S.pet('shikigami_doll', x - 46 + j * 44, y + 26 + (j % 2) * 10, 0.82, { ph: j * 200 })); }), bk = S.prop(OBJ('mine_bucket'), -999, 0, { wk: 0.26 });
          S.every(() => { const k = HHY(H.y); if (full) { bk.x = H.x + H.face * k * 0.28; bk.y = H.y + 1; bk.bob = -k * 0.3; } else bk.x = -999; PP.forEach((L, i) => { if (L.length && S.t % 70 === i * 20) L[S.t / 70 % L.length | 0].hop = 1; }); S.z.note = full ? '水桶　滿的' : '水桶　空的'; });
          const jar = () => S.pt('j', JAR[0], JAR[1] + 12, '水缸', () => { if (full) return; full = 1; splash(S, JAR[0], JAR[1] - 20, 0.7); }, { obj: null, free: 1 }); jar();
          const wet = i => { full = 0; const [x, y] = G3[i]; splash(S, x, y + 20, 1.9); PP[i].forEach((n, j) => S.later(j * 6, () => { S.fx('x2_core', 'fx_smoke', { x: n.x, y: n.y - 10, size: HHY(n.y) * 0.8, by: 'w', tpf: 3, a: 0.6 }); S.drop(n); })); PP[i] = []; };
          const block = i => { const [x, y, , , nm] = G3[i]; S.pt('g' + i, x, y + 40, '擋路的紙人', () => { if (!full) return S.say(G.LN('104_side.79')); S.rm('g' + i); wet(i); S.later(24, () => S.say(open++ ? null : G.LN('104_side.80'), () => S.pt('t' + i, x, y + 12, nm, () => { S.rm('t' + i); take(i); }, { obj: null, free: 1 }))); }, { obj: null, free: 1 }); };
          let got = 0; const take = i => { got++; if (i === 0) return S.say(G.LN('104_side.81'), chk); if (i === 1) return S.say(G.LN('104_side.82'), chk); }; const chk = () => { if (got === 2) { S.later(10, () => block(2)); } };
          /* 最後一樣：紙人又站起來，桶裡只剩一點水 */
          const root = () => { S.z.note = null; const [x, y] = G3[2]; const NP = [0, 1, 2, 3, 4].map(j => S.pet('shikigami_doll', x - 190 - (j % 2) * 34, y - 40 + j * 34, 0.82, { face: 1, ph: j * 160 })); NP.forEach(n => S.smoke(n.x, n.y, 0.8)); S.later(16, () => S.ask(G.LN('104_side.83'), [['澆在草根上', [], 'root'], ['潑向紙人', [], 'splash']], v => { set('c7_water', v); if (v === 'splash') { NP.forEach((n, j) => S.later(j * 5, () => { splash(S, n.x, n.y, 1.1); S.drop(n); })); return S.later(40, () => S.say(G.LN('104_side.84'), () => S.end())); }
              splash(S, x, y, 0.7); S.fx('fx_seal_big', 'mend', { x, y: y - 20, size: HHY(y) * 1.2, by: 'w', tpf: 3, add: 1, tint: '150,255,170' }); S.later(20, () => S.say(G.LN('104_side.85'), () => { NP.forEach(n => S.drop(n)); S.fight('衝出糧倉', [{ t: ['shikigami_doll'], n: 6 }], () => S.end()); })); })); };
          { const o = S.pt; S.pt = (id, x, y, nm, fn, p) => o(id, x, y, nm, id === 't2' ? () => { S.rm('t2'); root(); } : fn, p); }
          S.say(G.LN('104_side.86'), () => { block(0); block(1); }); }) },
        Object.assign(BKB(7), { u: 'n_hoan', name: '芳庵', pid: 'yoshian', text: '把東西送回去', lines: () => [芳(C('c7_water') === 'splash' ? '根乾了一點。……沒事，它比我還倔。' : '根還是濕的……你一路護著它？'), ...G.LN('104_side.87')] })] }); }

  /* ======================= 第 8 章 ======================= */
  /* 茶屋的醉鬼：四個鬼，喝醉的帶去瀑布沖醒，沒喝酒的問他在躲誰 */
  { const MAP = 'E08_2', FALL = [1230, 520];
    const ON = G.DATA['104_side'].ON;
    A2(8, { title: '茶屋的醉鬼', desc: '幾個鬼跑進霧瀑的山谷，叫都叫不回來。', u: 'n_t_oni_veteran', name: '鬼鍛冶權六', pid: 'gonroku', lines: G.LN('104_side.88'),
      steps: [{ t: 'fn', map: MAP, text: '看看山谷裡的四個鬼', run: (q, done) => SCENE(q, done, S => { S.here('赤鬼', '青鬼', '胖鬼', '鬼族的婦人', '封務眾'); let n = 0; const P = {}; S.prop(OBJ('mossy_boulder'), 366, 606, { wk: 0.5 }); for (let i = 0; i < 7; i++) S.prop(OBJ('two_sake_jars'), 890 + i * 18, 588, { wk: 0.24 }); S.prop(OBJ('mossy_boulder'), 1500, 690, { wk: 1.0 });
          for (const o of ON) { P[o.k] = o.npc ? S.who(o.u, o.nm, o.x, o.y, { face: -1 }) : S.pet(o.u, o.x, o.y, o.k2 || 1, { face: o.dr ? 1 : -1, spdK: o.dr ? 0.5 : 1.6 }); } const kid = S.who('n_oni_child', '', 1478, 668, { face: -1 });
          const ok = () => { S.z.note = '弄清楚了　' + (++n) + '／4'; if (n >= 4) S.later(30, raid); }, sy = (o, t) => say(o.nm, t);
          const pt = o => S.pt(o.k, o.x, o.y + 8, o.nm, () => S.ask([nar(o.look)], [['帶去瀑布沖一沖', o.dr ? [] : o.k === 'w' ? G.LN('104_side.89') : [sy(o, o.wash)], 'wash'], ['問他在躲誰', [sy(o, o.ask)], 'ask'], ['先看別的', [], 0]], v => { if (!v || (v === 'wash') !== !!o.dr) return; S.rm(o.k); if (!o.dr) return ok(); const p = P[o.k]; p.act = 'walk'; p.spdK = 0.9; S.go(p, FALL[0] - 40, FALL[1], () => { p.act = 'hit'; for (let i = 0; i < 4; i++) S.later(i * 9, () => splash(S, p.x + (i % 2 ? 14 : -14), p.y, 1.6)); S.later(44, () => { p.act = 'idle'; p.spdK = 1; p.face = -1; S.say([...G.LN('104_side.90'), sy(o, o.wash)], () => { p.act = 'walk'; const tx = o.k === 'r' ? 1080 : 1160, ty = o.k === 'r' ? 600 : 690; S.go(p, tx, ty, () => { p.act = 'idle'; }, 1.6); ok(); }); }); }, 2.4); }), { obj: null, free: 1, kind: 'talk' });
          ON.forEach(pt);
          const raid = () => { S.z.note = null; const A = [0, 1, 2].map(i => S.pet(i % 2 ? 'doma_spear_soldier' : 'doma_soldier', 60 + i * 40, 600 + i * 40, 1, { face: 1, act: 'walk' })); S.cam(260, 620); A.forEach((p, i) => S.go(p, 220 + i * 44, p.y, () => { p.act = 'idle'; }, 2)); S.later(80, () => S.say(G.LN('104_side.91'), () => { S.cam(); A.forEach(p => S.drop(p));
              S.fight('封務眾', [{ t: ['doma_soldier', 'doma_spear_soldier'], n: 4 }], () => { S.say(G.LN('104_side.92'), () => { const r = P.r; S.drop(r); const al = S.ally('赤鬼', 'akaoni', r.x, r.y, { hk: 1, atkK: 1.6 }); S.fight('封務眾的援兵', [{ t: ['doma_soldier', 'doma_spear_soldier', 'doma_archer'], n: 6 }], () => { if (al) S.unally(al); S.end(); }); }); }); })); }; }) },
        Object.assign(BKA(8), { u: 'n_t_oni_veteran', name: '鬼鍛冶權六', pid: 'gonroku', text: '回報鬼鍛冶權六', lines: G.LN('104_side.93') })] }); }
  /* 山路宿場的信：三輛車，找出下大雨那天跑的那一輛 */
  { const MAP = 'W_R08_02';
    B2(8, { title: '山路宿場的信', desc: '阿鈴十年沒有弟弟的消息。', u: 'n_village_woman', name: '阿鈴', pid: 'orin', next: '我把回信交給鬼族的商隊帶上山了。信封上，我畫了一個小娃娃——他說，那是我的姪子。',
      lines: G.LN('104_side.94'),
      steps: [{ t: 'fn', map: MAP, text: '到山路宿場，問馬伕信在哪裡', run: (q, done) => SCENE(q, done, S => { const m = S.who('n_t_human_carrier', '馬伕', 760, 620, { face: -1 }); S.prop(OBJ('log_cart'), 430, 660, { wk: 1.7 }); S.prop(OB2('camp_sg_wagon'), 1040, 690, { wk: 1.9 }); S.prop(OBJ('salt_cart'), 1420, 660, { wk: 1.6 }); S.pet('n_a_packhorse', 1330, 664, 0.95, { face: -1, spdK: 0.5 });
          const V = [['a', 430, 676, '沒有車頂的車', G.LN('104_side.95'), 0], ['b', 1040, 706, '舖著油布的車', G.LN('104_side.96'), 1], ['c', 1400, 678, '老馬拉的車', G.LN('104_side.97'), 0]];
          const cars = () => V.forEach(([id, x, y, nm, L, ok]) => S.pt(id, x, y, nm, () => S.ask(L, [['翻開座位底下', [], 1], ['看看別輛', [], 0]], v => { if (!v) return; if (!ok) return S.say(G.LN('104_side.98')); V.forEach(z => S.rm(z[0])); S.prop(OBJ('secret_letter'), x - 60, y + 6, { wk: 0.4 }); S.say(G.LN('104_side.99'), () => S.end()); }), { obj: null, free: 1 }));
          S.pt('m', 760, 630, '馬伕', () => { S.face(m, G.H.x < 760 ? -1 : 1); S.say(G.LN('104_side.100'), () => { S.rm('m'); cars(); }); }, { obj: null, free: 1, kind: 'talk' }); }, { quiet: false }) },
        Object.assign(BKB(8), { u: 'n_village_woman', name: '阿鈴', pid: 'orin', text: '把十封信交給阿鈴', lines: G.LN('104_side.101') })] });
    DECO({ map: MAP, when: () => Q.isDone('c8_s2_b'), props: [[OB2('camp_sg_wagon'), 1040, 690, { wk: 1.9 }]], who: [['n_t_human_carrier', '馬伕', 900, 700, ['阿鈴的信送到了。……她寫得好厚，超重。', '下次下雨天，我也敢跑了。']]] }); }

  /* ======================= 第 9 章 ======================= */
  /* 竹林裡的小蜘蛛：照蛛窟的選擇，兩種完全不同的任務 */
  { const MAP = 'E09_1', kind = () => C('c9_spider') !== 'purge', HO = [1520, 560], SP = [[300, 690], [560, 560], [800, 700], [1040, 556], [1240, 700]];
    A2(9, { title: '竹林裡的小蜘蛛', desc: '蛛絲竹林裡，都是小蜘蛛。', u: 'n_toma', name: '冬馬', pid: 'toma', need: () => !!C('c9_spider'), lines: () => kind() ? G.LN('104_side.102') : G.LN('104_side.103'),
      steps: [{ t: 'fn', map: MAP, text: () => kind() ? '拿著線團，找走散的小蜘蛛' : '把小蜘蛛趕進深山', run: (q, done) => SCENE(q, done, S => { const H = G.H;
          if (!kind()) { let i = 0; const X = [420, 860, 1240]; const next = () => { if (i >= 3) return S.later(20, () => { S.cam(HO[0] - 60, 560); S.later(40, () => S.say(G.LN('104_side.104'), () => { S.cam(); S.end(); })); }); const x = X[i]; const N = [-60, 10, 70, 30].map((d, j) => S.pet('kogumo', x + d, 560 + j * 40, 0.4, { ph: j * 220 })); S.pt('g', x, 640, '縮成一團的小蜘蛛', () => { S.rm('g'); N.forEach(n => S.drop(n)); S.drive('小蜘蛛撲了過來', '趕走就好，不要殺', N.map(n => ({ t: 'kogumo', k: 0.5, hp: 0.6, at: [n.x, n.y] })), null, { each: (n, e, left) => { n.act = 'walk'; n.face = 1; const x1 = n.x + 150; S.later(14, () => S.go(n, x1, n.y, () => { n.act = 'idle'; n.face = -1; S.later(44, () => { n.face = 1; n.act = 'walk'; S.off2(n, 1, null, 5); }); }, 2.6)); if (!left) S.later(100, () => { i++; S.say(i === 1 ? G.LN('104_side.105') : null, next); }); } }); }, { obj: null, free: 1 }); }; return next(); }
          const T = S.train({ gap: 0.5 }), ball = S.prop(OBJ('snow_cocoon'), H.x, H.y, { wk: 0.2 }), K = []; let n = 0, ride = null; S.z.note = '小蜘蛛　0／5';
          S.every(() => { const k = HHY(H.y); ball.x = H.x + H.face * k * 0.3; ball.y = H.y + 1; ball.bob = -k * 0.42; ball.rot = undefined; if (ride) { const w = G.PARTY && G.PARTY.list && G.PARTY.list.find(m => m.id === 'shiro' && m.st !== 'down'); if (w) { ride._stay = 1; ride.x = w.x + (w.face || 1) * 8; ride.y = w.y + 1; ride.z = k * 0.5 / G.SC.depth(H.y); ride.noSh = 1; } else { ride._stay = 0; ride.z = 0; } } });
          const L9 = [G.LN('104_side.106'), null, G.LN('104_side.107'), Lx(ifp('shiro', '……別往我身上爬。'), () => inP('shiro') ? nar('（牠已經在白丸頭上了。）') : null), null];
          SP.forEach(([x, y], i) => { const p = S.pet('kogumo', x, y, 0.36, i === 2 ? { z: 34, rot: Math.PI, noSh: 1 } : { face: -1 }); K.push(p); S.pt('s' + i, x, y + 6, '小蜘蛛', () => { S.rm('s' + i); p.z = 0; p.rot = undefined; p.noSh = 0; p.hop = 1; const k = n++; S.z.note = '小蜘蛛　' + n + '／5'; S.say(L9[k], () => { if (k === 3 && inP('shiro')) ride = p; T.add(p); if (n === 3) return S.later(50, () => S.say(G.LN('104_side.108'), () => S.fight('有妖怪來搶', [{ t: ['kijo', 'akahannya'], n: 4 }], () => {}))); if (n === 5) home(); }); }, { obj: null, free: 1 }); });
          const home = () => { S.z.note = '帶牠們到山壁的洞口'; S.pt('h', HO[0], HO[1], '山壁的洞口', () => { S.rm('h'); S.z.note = null; T.stop(); ride = null; S.drop(ball); T.L.forEach((p, i) => { p.z = 0; p.noSh = 0; p._stay = 1; p.act = 'walk'; S.go(p, HO[0] - 70 + i * 26, 540 + (i % 2) * 14, () => { p.act = 'idle'; p.face = 1; }, 2.2); }); S.cam(HO[0] - 60, 520); const big = S.pet('b_tsuchigumo', 1610, 520, 2.3, { face: -1, a: 0, clipY: 498, noSh: 1 }); let t = 0; const f = S.every(() => { t++; big.a = Math.min(0.96, t / 60); big.x = 1610 - Math.min(1, t / 70) * 34; if (t !== 90) return; S.off(f);
                S.say(G.LN('104_side.109'), () => { T.L.forEach((p, i) => S.later(i * 8, () => { p.act = 'walk'; S.go(p, 1560 + i * 6, 500, () => S.drop(p), 2.6); })); S.later(80, () => S.say(G.LN('104_side.110'), () => { S.cam(); S.end(); })); }); }); }, { obj: null, free: 1 }); }; }) },
        Object.assign(BKA(9), { u: 'n_toma', name: '冬馬', pid: 'toma', text: '回報冬馬', lines: () => kind() ? G.LN('104_side.111') : G.LN('104_side.112') })] }); }
  /* 斷掉的絲線：絲上打了幾個結，對照牆上的說明讀出來 */
  { const MAP = 'W_R09_02', PT = [[330, 640, 'echo_stone', 0.42, '回音石', G.LN('104_side.113'), 2, G.LN('104_side.114')], [860, 580, 'silk_thread', 0.9, '蛛網下', G.LN('104_side.115'), 1, G.LN('104_side.116')], [1420, 640, 'wet_crack_silk', 0.8, '牆角石縫', G.LN('104_side.117'), 3, G.LN('104_side.118')]];
    B2(9, { title: '斷掉的絲線', desc: '八絃丟在路上的絲，每一段都打了結。', u: 'n_sasane', name: '笹音', pid: 'sasane', next: '腰帶織好了。姐姐繫上以後第一次笑了，說結打得太醜——可是她每天都繫著。',
      lines: G.LN('104_side.119'),
      steps: [{ t: 'fn', map: MAP, text: '找出三段絲，讀出上面的結', run: (q, done) => SCENE(q, done, S => { let n = 0; const W = ['等', '別', '回']; S.pt('w', 600, 520, '牆上打了結的線', () => S.say(G.LN('104_side.120')), { obj: null, free: 1 });
          PT.forEach(([x, y, im, wk, nm, L, k, R], i) => { S.prop(OBJ(im), x, y, { wk }); S.every(() => { if (S.t % 60 === i * 20) S.fx('fx_foeorb', 'wisp', { x, y: y - HHY(y) * 0.3, size: HHY(y) * 0.4, tpf: 5, loop: 2, add: 1, tint: '220,230,255' }); }); S.pt('s' + i, x, y + 8, nm, () => S.ask(L.concat(G.LN('104_side.121')), W.map((w, j) => ['「' + w + '」', j + 1 === k ? R : G.LN('104_side.122'), j + 1 === k ? 1 : 0]).concat([['先去看牆上寫的', [], 0]]), v => { if (!v) return; S.rm('s' + i); if (++n >= 3) S.later(20, () => S.end()); }), { obj: null, free: 1 }); }); }, { quiet: false }) },
        Object.assign(BKB(9), { u: 'n_sasane', name: '笹音', pid: 'sasane', text: '把絲交給笹音', lines: G.LN('104_side.123') })] }); }

  /* ======================= 第 10 章 ======================= */
  const 汀 = t => say('migiwae', t);
  /* 礁灣的海賊：打倒搬貨的，別讓船裝滿 */
  { const MAP = 'W_R10_02', BOAT = [1420, 600];
    A2(10, { title: '礁灣的海賊', desc: '海賊把漁村的東西全搬走了。', u: 'n_migiwae', name: '汀江', pid: 'migiwae', lines: G.LN('104_side.124'),
      steps: [{ t: 'fn', map: MAP, text: '趁海賊還沒裝滿船，攔下搬貨的', run: (q, done) => { if (!G.QSTAGE) return done(); let boat = { qsimg: 'zs_pi9', x: BOAT[0], y: BOAT[1] - 40, wk: 1.9, base: 1, face: -1, name: '', deco: 1, hold: true, keep: 1, _evc: 1, _qsKeep: 1 }; G.ASSET.img('zs_pi9', OB2('camp_pi_boat_free')).catch(() => {}); const id0 = G.SC.id; G.TIDEOFF && G.TIDEOFF(1);
          const alive9 = G.QSTAGE.tick(() => { if (G.SC.id !== id0) { G.TIDEOFF && G.TIDEOFF(0); return false; } if (!boat) return false; if (!G.NPC.includes(boat)) G.NPC.push(boat); });
          G.QSTAGE.chase({ map: MAP, from: [260, 680], exit: BOAT, runners: { foes: ['sanzoku', 'bandit_knife'], n: 5, k: 1 }, escort: { foes: ['nobushi', 'bandit_archer'], n: 3 }, runSpd: 0.95, carry: [OBJ('dock_crate'), 0.5, 0.95], title: '攔下搬貨的海賊', sub: '別讓他們把貨搬上船', barLabel: '搶回來的貨', gotText: '搶回一箱', doneTitle: '貨都搶回來了', escTitle: '搬上一箱了！', intro: G.LN('104_side.125') }, () => { const old = boat; boat = null;
            SCENE(q, done, S => { S.noTide(); S.here('海賊頭'); G.NPC = G.NPC.filter(n => n !== old); const b = S.prop(OB2('camp_pi_boat_free'), BOAT[0], BOAT[1] - 40, { wk: 1.9, face: -1 }), h = S.pet('bandit_leader', 1240, 640, 1, { face: 1 }), oar = S.prop(OBJ('drift_log'), 1330, 640, { wk: 0.7 }); h.act = 'walk'; S.cam(1360, 540);
              S.go(h, 1420, 562, () => { h.act = 'idle'; h._on = 1; let t = 0; const f = S.every(() => { t++; b.y -= 0.9; b.x += 0.25; h.x = b.x; h.y = b.y + 0.5; h.z = 16; b.bob = Math.sin(t * 0.1) * 2; if (t % 12 === 0) splash(S, b.x - 30, b.y, 1); if (t < 90) return; S.off(f); const bobF = S.every(() => { b.bob = Math.sin(S.t * 0.07) * 2; h.x = b.x; h.y = b.y + 0.5; }); h.face = -1;
                S.ask(G.LN('104_side.126'), [['丟給他', [], 'throw'], ['不丟', [], 'no']], v => { set('c10_oar', v);
                  if (v === 'throw') { let u = 0; const x0 = oar.x, y0 = oar.y; const g = S.every(() => { u += 1 / 40; oar.x = x0 + (b.x - x0) * u; oar.y = y0 + (b.y + 1 - y0) * u; oar.bob = -Math.sin(Math.min(1, u) * Math.PI) * 60 - 44 * u; oar.rot = u * 9; if (u < 1) return; S.off(g); S.drop(oar); h.act = 'hit'; G.SC.shake = 4; S.fx('x2_core', 'fx_hit_blunt', { x: h.x, y: h.y - 70, size: 50, by: 'h', tpf: 2 }); G.AU && G.AU.sfx && G.AU.sfx('hit'); S.later(24, () => S.say(G.LN('104_side.127'), () => { S.cam(); S.end(); })); }); return; }
                  let u = 0; const g = S.every(() => { u++; const a = u / 150 * 6.283; b.x += Math.cos(a) * 1.3; b.y += Math.sin(a) * 0.5 + 0.55; b.face = Math.cos(a) > 0 ? -1 : 1; if (u % 16 === 0) splash(S, b.x, b.y, 0.9); if (u < 150) return; S.off(g); S.say(G.LN('104_side.128'), () => { S.off(bobF); h.z = 0; h.act = 'walk'; S.go(h, b.x - 60, 640, null, 1.6); S.later(50, () => { S.cam(); S.end(); }); }); }); }); }); }, 2.4); }); }); } },
        Object.assign(BKA(10), { u: 'n_migiwae', name: '汀江', pid: 'migiwae', text: '回報汀江', lines: () => [...G.LN('104_side.129'), C('c10_oar') === 'throw' ? 汀('剛才有個頭上腫了一包的人，說要來學捕魚。你認識嗎？') : 汀('……怎麼還多了一支槳？')] })] }); }
  /* 潮見舞台的面具：退潮跑過去拿，漲潮前跑回來 */
  { const MAP = 'W_R10_02', MX = [150, 640], SAFE = 700;
    B2(10, { title: '潮見舞台的面具', desc: '祭典的面具被浪捲走了。', u: 'n_migiwae', name: '汀江', pid: 'migiwae', next: '海神祭辦了。汐音姑娘在舞台上唱歌，整個漁村都安靜下來聽。', lines: G.LN('104_side.130'),
      steps: [{ t: 'gather', map: MAP, text: '在破船礁灣找面具', spots: [{ at: 'center', dx: -260, label: '舞台下', lines: G.LN('104_side.131') }, { at: 'center', dx: 40, label: '礁石間', lines: G.LN('104_side.132') }, { at: 'center', dx: 300, label: '船骸旁', lines: G.LN('104_side.133') }] },
        { t: 'fn', _si: 'n0', map: MAP, text: '等退潮，跑過去拿面具', run: (q, done) => SCENE(q, done, S => { const H = G.H; S.noTide(); const MA = S.prop(OBJ('mast_mask'), MX[0], MX[1], { wk: 0.9 }), kids = [S.who('n_renta', '岸上的小孩', 930, 640, { face: -1, r: 0.72 }), S.who('n_yuzukichi', '', 980, 660, { face: -1, r: 0.72 })]; if (H.x < SAFE + 40) { H.x = SAFE + 90; H.y = 680; } const w = S.sea(560, 520, 850); let ph = 0, t = 0, has = 0, over = 0, mk = null, said = 0; S.here('岸上的小孩'); S.cam(520, 620); S.later(70, () => { S.cam(); S.say([蒼('等它退。')]); });
            S.every(() => { if (over) return; t++; const lo = 40, hi = 600; if (ph === 0 && t > 170) { ph = 1; t = 0; G.UI.toast('水退了'); } else if (ph === 1) { w.x = Math.max(lo, w.x - 5); if (t > 420) { ph = 2; t = 0; G.UI.toast('水漲上來了！'); } } else if (ph === 2) { w.x = Math.min(hi, w.x + 2.5); if (w.x >= hi) { ph = 0; t = 0; } }
              if (mk) { const k = HHY(H.y); mk.x = H.x + H.face * k * 0.06; mk.y = H.y + 1; mk.bob = -k * 0.72; mk.face = 1; }
              if (H.x < w.x - 14 && w.x > lo + 20) { splash(S, H.x, H.y, 1.8); H.x = SAFE; H.y = 690; H.face = -1; H.act = null; G.UI.toast('被浪推回來了'); if (has && ph !== 1) { } }
              if (has && !said && H.x < 420) { said = 1; } if (has && H.x > SAFE - 30) { over = 1; const f = S.every(() => { w.x = Math.max(300, w.x - 2); }); S.say(G.LN('104_side.134'), () => { S.drop(mk); mk = null; S.end(); }); } });
            S.pt('m', MX[0] + 40, MX[1] + 14, '桅杆上的面具', () => { S.rm('m'); has = 1; S.drop(MA); S.prop(OBJ('drift_log'), MX[0], MX[1], { wk: 0.9 }); mk = S.prop('a/sumi/q_foxmask.webp', H.x, H.y, { wk: 0.34 }); if (ph === 1) t = Math.max(t, 330); S.say(G.LN('104_side.135')); }, { obj: null, free: 1 }); }) },
        Object.assign(BKB(10), { u: 'n_old_man', name: '漁村的老漁夫', pid: 'old_fisher', text: '把面具送回去', lines: G.LN('104_side.136') })] }); }

  /* ======================= 第 11 章 ======================= */
  /* 迷路的亡者：提著燈，亡者跟著光走；餓鬼來搶人，只打餓鬼 */
  { const MAP = 'E11_1', GO = [1540, 570];
    const PP = [['n_old_man', 340, 690, '老農夫', G.LN('104_side.137')], ['n_t_human_townswoman', 640, 550, '年輕的母親', G.LN('104_side.138')], ['doma_soldier', 930, 690, '士兵', G.LN('104_side.139')], ['n_p_otoku', 1220, 560, '老婆婆', G.LN('104_side.140')]];
    A2(11, { title: '迷路的亡者', desc: '有些亡者走錯了路，困在黃泉洞窟裡。', u: 'n_fuyuno', name: '冬乃', pid: 'fuyuno', lines: G.LN('104_side.141'),
      steps: [{ t: 'fn', map: MAP, text: '提著燈，把亡者帶到出口', run: (q, done) => SCENE(q, done, S => { const H = G.H, T = S.train({ gap: 0.72 }); let n = 0; S.here('亡者', '老婆婆'); S.sky({ night: 1 }); const lp = S.prop(OBJ('banquet_lantern'), H.x, H.y, { wk: 0.16 }); S.z.note = '跟上來的人　0／4';
          S.every(() => { const k = HHY(H.y); lp.x = H.x + H.face * k * 0.3; lp.y = H.y + 1; lp.bob = -k * 0.12; if (S.t % 5 === 0) S.fx('fx_foeorb', 'fire', { x: lp.x, y: lp.y - k * 0.42, size: k * 0.5, by: 'h', tpf: 5, add: 1, a: 0.5, tint: '255,214,140' }); if (S.t % 40 === 0) for (const p of T.L) S.fx('fx_foeorb', 'wisp', { x: p.x, y: p.y - HHY(p.y) * 0.9, size: HHY(p.y) * 0.24, tpf: 5, loop: 2, add: 1, tint: '190,220,255' }); });
          PP.forEach(([u, x, y, nm, L], i) => { const p = S.pet(u, x, y, 1, { a: 0.62, noSh: 1, face: -1 }); S.pt('g' + i, x, y + 6, nm, () => { S.rm('g' + i); S.say(L, () => { T.add(p); n++; S.z.note = '跟上來的人　' + n + '／4'; if (n === 2 || n === 4) { p._stay = 1; S.later(20, () => S.guard({ who: { n: p, q: [] }, guard: 1, wave: { foes: ['gaki'], n: n === 2 ? 4 : 5 }, dist: 320, keepHero: 1, title: '餓鬼來搶人了', sub: '別讓牠們碰到亡者', barLabel: '亡者', failTitle: '亡者被拖走了', doneTitle: '餓鬼退了', hitDmg: 6, sigil: false, aura: false, inflow: false, shards: false, fin: 'plain', lines: { hit: { who: 'xue', text: '別讓牠們碰到他！' }, near: '餓鬼靠近亡者了！' } }, () => { p._stay = 0; if (n === 4) exit(); })); } }); }, { obj: null, free: 1, kind: 'talk' }); });
          const exit = () => { S.every(() => { if (S.t % 40 === 0) S.fx('fx_common', 'skill_light_pillar_b', { x: GO[0] + 40, y: GO[1], size: HHY(GO[1]) * 2.4, by: 'h', anc: 'b', tpf: 5, add: 1, a: 0.75 }); }); S.lamp([GO[0] + 44, GO[1] - HHY(GO[1]) * 0.8], 3.4, 0.5); S.lamp([GO[0] + 44, GO[1] - HHY(GO[1]) * 0.5], 1.6, 0.45); S.z.note = '帶他們到有光的洞口'; S.pt('o', GO[0], GO[1], '有光的洞口', () => { S.rm('o'); S.z.note = null; T.stop(); S.cam(GO[0] - 90, 560); T.L.forEach((p, i) => { p._stay = 1; if (i === 3) return S.go(p, GO[0] - 70, 584, () => { p.act = 'idle'; p.face = 1; }, 1.4); p.act = 'walk'; S.later(i * 34, () => S.go(p, GO[0] + 40, 566, () => { S.fx('fx_foeorb', 'tal_hit', { x: p.x, y: p.y - 30, size: 60, tpf: 2, add: 1, tint: '210,230,255' }); S.drop(p); }, 1.8)); });
              S.later(190, () => S.say(G.LN('104_side.142'), () => { const g = S.pet('n_old_man', GO[0] + 60, 566, 1, { a: 0, noSh: 1, face: -1 }); let t = 0; const f = S.every(() => { t++; g.a = Math.min(0.6, t / 70); if (t !== 80) return; S.off(f); S.say(G.LN('104_side.143'), () => { const o = T.L[3]; o.act = 'walk'; S.go(o, GO[0] + 36, 567, () => { let a = 1; const h = S.every(() => { a -= 1 / 60; o.a = g.a = Math.max(0, a * 0.6); if (a > 0) return; S.off(h); S.cam(); S.end(); }); }, 1.2); }); }); })); }, { obj: null, free: 1 }); }; }) },
        Object.assign(BKA(11), { map: 'hub_shrine', u: 'n_fuyuno', name: '冬乃', pid: 'fuyuno', text: '回報冬乃', lines: G.LN('104_side.144') })] }); }
  /* 亡者的口信：聽她怎麼說，選出哪一個是她爹 */
  { const MAP = 'W_R11_02', ID9 = 'c11_s2_b', KZ = MATE({ name: '梢葉', pid: 'kozue', u: 'n_kozueha', maps: ['hub_shrine', 'W_R11_01', MAP], when: () => STP(ID9) === 0, gap: 0.62 });
    B2(11, { title: '亡者的口信', desc: '梢葉想聽爹最後說了什麼。', u: 'n_kozueha', name: '梢葉', pid: 'kozue', giver: { map: 'hub_shrine', at: [1130, 470], dx: 0 }, after: { map: 'T_kawagishi', at: [1474, 334], dx: 0 }, next: '我把爹的外衣拿出來穿了。有點大……可是很暖。',
      lines: G.LN('104_side.145'),
      steps: [{ t: 'fn', map: MAP, text: '陪梢葉去黃泉崖路，找出她爹的聲音', run: (q, done) => SCENE(q, done, S => { S.here('梢葉'); S.prop(OBJ('stone_lantern_on'), 1330, 650, { wk: 1.1 }); const PT = [[430, 610], [880, 620], [1330, 664]]; let on = [1, 0, 0]; S.every(() => { PT.forEach(([x, y], i) => { if (!on[i] || S.t % 16) return; const a = Math.random() * 6.283, k = HHY(y); S.fx('fx_foeorb', 'wisp', { x: x + Math.cos(a) * k * 0.7, y: y - k * (0.5 + Math.random() * 0.7), size: k * 0.26, tpf: 6, loop: 2, add: 1, a: 0.8, tint: '200,215,255' }); }); });
          const spot = (i, nm, f) => { on = [0, 0, 0]; on[i] = 1; S.pt('v', PT[i][0], PT[i][1] + 8, nm, () => { S.rm('v'); f(); }, { obj: null, free: 1 }); };
          spot(0, '綁著繩子的大石', () => S.ask(G.LN('104_side.146'), [['「梢葉，爹的乖女兒！」', G.LN('104_side.147'), false], ['「……喂。外衣。」', G.LN('104_side.148'), 1], ['「梢葉小姐，這邊請。」', G.LN('104_side.149'), false]], () =>
            spot(1, '枯樹枝底下', () => S.ask(G.LN('104_side.150'), [['「那天是妳不對。」', G.LN('104_side.151'), false], ['「對不起，都是爹不好。」', G.LN('104_side.152'), false], ['「……飯在鍋裡。」', G.LN('104_side.153'), 1]], () =>
              spot(2, '冥燈旁', () => { S.say(G.LN('104_side.154'), () => S.end()); }))))); }) },
        { t: 'talk', map: 'hub_shrine', at: [1130, 470], u: 'n_kozueha', name: '梢葉', pid: 'kozue', text: '陪梢葉回到神社', lines: G.LN('104_side.155') }] }); }

  /* ======================= 第 12 章 ======================= */
  /* 決戰前的掃蕩：旗子還在，倒下的兵就會再站起來；守在旗子旁邊把它拔掉 */
  { const MAP = 'W_R12_05', FL = [[250, 570], [560, 790], [860, 570]], FO = ['doma_spear_soldier', 'doma_shield_soldier', 'doma_archer'];
    A2(12, { title: '決戰前的掃蕩', desc: '破月石庭的道摩殘兵，打倒了又站起來。', u: 'n_kagetsuna', name: '景綱', pid: 'kagetsuna', lines: G.LN('104_side.156'),
      steps: [{ t: 'fn', map: MAP, text: '拔掉石庭裡的三面旗', run: (q, done) => SCENE(q, done, S => { let n = 0, L = [], said = 0; const A = FL.map(([x, y]) => S.prop(OB2('camp_dm_flag'), x, y, { wk: 0.7 })), up = [1, 1, 1]; S.z.note = '旗子　還有 3 面';
          const drop = (x, y) => { const p = S.prop(OBJ('black_talismans'), x, y, { wk: 0.5 }); S.later(260, () => S.drop(p)); };
          /* 旗子還在：倒下的兵過一會兒又從旗子底下爬出來 */
          S.every(() => { if (G.QSTAGE.R) return; for (const e of L.slice()) { if (e.st !== 'dead' && e.hp > 0) continue; L = L.filter(o => o !== e); const i = up.findIndex(v => v); if (i < 0) continue; const [fx, fy] = FL[i]; S.fx('fx_foeorb', 'dark', { x: e.x, y: e.y - 20, size: 46, tpf: 4, loop: 6, add: 0, at: u => { const q9 = Math.min(1, u / 60); return [e.x + (fx - e.x) * q9, e.y - 20 + (fy - e.y) * q9, 0]; } });
              S.later(150, () => { if (!up[i] || G.QSTAGE.R || L.length > 5) return; S.fx('fx_common', 'skill_dark_core_a', { x: fx, y: fy - 20, size: HHY(fy) * 1.4, by: 'w', tpf: 3, add: 1 }); S.mob([{ t: e.type, at: [fx + 30, fy + 10] }], l => { L = L.concat(l); if (!said) { said = 1; S.say(G.LN('104_side.157')); } }); }); } });
          S.mob([{ t: FO[0], n: 2 }, { t: FO[1], n: 1 }, { t: FO[2], n: 1 }], l => { L = L.concat(l); });
          FL.forEach(([x, y], i) => S.pt('f' + i, x, y + 14, '道摩的軍旗', () => { FL.forEach((_, j) => S.rm('f' + j)); L.forEach(e => S.off3(e)); L = [];
            S.guard({ p: [x, y + 16], caster: false, channel: 1, keepHero: 1, dur: 11, foes: FO, maxN: 4, every: 220, dist: 260, elite: false, sigil: false, aura: false, inflow: false, shards: false, marks: [], fin: 'plain', title: '拔掉軍旗', sub: '站在旗子旁邊', barLabel: '拔旗', doneTitle: '拔掉一面旗', lines: { far: '回到旗子旁邊！', near: '道摩兵過來了！', hit: '旗子又插深了！' } }, () => { up[i] = 0; n++; S.drop(A[i]); S.prop(OB2('camp_dm_flag_down'), x, y + 6, { wk: 1.1 }); [[-60, 20], [50, 34], [90, 4]].forEach(([dx, dy]) => drop(x + dx, y + dy)); S.z.note = n < 3 ? '旗子　還有 ' + (3 - n) + ' 面' : null;
              S.later(20, () => S.say(n === 1 ? G.LN('104_side.158') : n === 2 ? [雪('剩一面！')] : Lx(nar('（風吹過來，黑紙全部散掉了。）'), ifp('shiro', '……沒有人味。從頭到尾，一個人都沒有。')), () => { if (n >= 3) return S.end(); FL.forEach((_, j) => up[j] && re(j)); S.mob([{ t: FO[0], n: 2 }, { t: FO[2], n: 1 }], l => { L = L.concat(l); }); })); }); }, { obj: null, free: 1 })); const re = j => { const [x, y] = FL[j]; S.pt('f' + j, x, y + 14, '道摩的軍旗', RUN[j], { obj: null, free: 1 }); }, RUN = FL.map((_, j) => S.z.marks.find(m => m.zid === 'f' + j).run); }) },
        Object.assign(BKA(12), { u: 'n_kagetsuna', name: '景綱', pid: 'kagetsuna', text: '回報景綱', lines: G.LN('104_side.159') })] }); }
  /* 大家的護符：收齊以後，看上面寫的話，親手交給對的人 */
  { const 白 = t => say('shiro', t);
    const PP = [['shiro', '白丸', [720, 640], null, 'moss', G.LN('104_side.160'), [白('我不打鐵。')]], ['gon', '權六', [1240, 700], 'n_t_oni_veteran', 'glove', G.LN('104_side.161'), G.LN('104_side.162')], ['kag', '景綱', [560, 500], 'n_kagetsuna', 'rest', G.LN('104_side.163'), G.LN('104_side.164')], ['xue', '小雪', [880, 474], null, 'smile', G.LN('104_side.165'), G.LN('104_side.166')]], TX = { moss: '「不要長青苔」', glove: '「打鐵要戴手套」', rest: '「十年了，請你休假」', smile: '「妳不用每次都笑」', back: '「一定要回來」' };
    B2(12, { title: '大家的護符', desc: '城裡的人，替決戰的你們準備了護符。', u: 'n_toma', name: '冬馬', pid: 'toma', next: '護符我收回來了。每一個，都還給了寫名字的人。', lines: G.LN('104_side.167'),
      steps: [{ t: 'gather', map: 'W_R12_02', text: '收齊三處的護符', spots: [{ at: 'center', dx: -260, label: '月下小社', lines: G.LN('104_side.168') }, { at: 'center', dx: 40, label: '月下鳥居', lines: G.LN('104_side.169') }, { at: 'center', dx: 300, label: '立約殿前', lines: G.LN('104_side.170') }] },
        { t: 'fn', _si: 'n0', map: 'hub_shrine', text: '在神社，把護符親手交給對的人', run: (q, done) => SCENE(q, done, S => { const left = ['glove', 'smile', 'back', 'rest', 'moss']; const note = () => { S.z.note = '護符　還有 ' + left.length + ' 個'; }; note(); const tm = S.who('n_toma', '冬馬', 1010, 560, { pid: 'toma', face: -1 });
          PP.forEach(([id, nm, at, u, want, yes, no]) => { const pm = u ? null : ((G.PARTY && G.PARTY.list) || []).find(n => n.id === id && n.x > -900), st = u ? null : pm || G.NPC.find(n => n && n.x > -900 && (n.npc === id || n.pid === id || n.name === nm)), x = st ? st.x : at[0], y = st ? st.y : at[1]; let h = null;   /* 白丸就跟在身邊：點跟著他走，不另外站一個 */ if (u) h = S.who(u, nm === '權六' ? '鬼鍛冶權六' : nm, x, y, { pid: id === 'gon' ? 'gonroku' : 'kagetsuna', face: -1 });
            const mk = S.pt(id, x, y + 10, '交給' + nm, () => { if (h) S.face(h, G.H.x < x ? -1 : 1); S.ask([nar('（要把哪一個交給' + nm + '？）')], left.map(k => [TX[k], k === want ? yes : k === 'back' ? [say(id === 'gon' ? 'gonroku' : id === 'kag' ? 'kagetsuna' : id, '……這個，不是給我的吧。')] : no, k]).concat([['等一下', [], 0]]), v => { if (v !== want) return; left.splice(left.indexOf(v), 1); S.rm(id); note(); if (left.length === 1) S.later(20, me); }); }, { obj: null, free: 1, kind: pm ? 'look' : 'talk' }); if (pm) S.every(() => { mk.x = pm.x; mk.y = pm.y + 10; }); });
          const me = () => { S.z.note = null; S.walk(tm, G.H.x + 54, G.H.y + 2, () => { S.face(tm, -1); G.H.face = 1; S.say(G.LN('104_side.171'), () => S.end()); }, 2.2); }; }, { quiet: false }) }] }); }

  /* ======================= 最終抉擇 ======================= */
  let built = 0; function build() { if (built) return; built = 1;
    /* 最終抉擇：終焉高台之前 */
    const m5 = Q.by.c12_m5; if (m5 && !m5._final) { m5._final = 1;
      m5.steps.unshift({ t: 'choice', map: 'W_R12_04', at: 'center', dx: 120, name: '小雪', pid: 'xue', key: 'c12_final', text: '寶珠要怎麼守？', lines: () => { const z = G.JW ? G.JW.count() : { safe: 9, majin: 0 }; return [...G.LN('104_side.172'), z.safe < 6 ? say('xue', '我們守住的玉只有 ' + z.safe + ' 顆……不夠分給大家一起分擔。') : say('xue', '我們守住的 ' + z.safe + ' 顆玉，每一顆都有願意一起分擔的人。'), z.majin ? say('shiro', '道摩吞下的玉，已經跟寶珠長在一起了。現在打碎寶珠，碎掉的力量沒有人接得住……會連大家一起吞掉。') : null, say('xue', z.safe >= 6 ? '我想和大家分。要是有人接不住，我想先聽他自己說。' : '我想和大家分……可是玉不夠。你怎麼想？')].filter(Boolean); },   /* r3.238.0：選項依守住的玉數量開放 */
        opts: [{ label: '把玉分給大家，一起守住寶珠', v: 'share', ok: () => !G.JW || G.JW.count().safe >= 6, lines: G.LN('104_side.173') },
          { label: '讓小雪一個人守住寶珠', v: 'seal', lines: G.LN('104_side.174') },
          { label: '打碎寶珠，不再讓任何人守', v: 'break', ok: () => !G.JW || !G.JW.count().majin, lines: G.LN('104_side.175') }] }); }
    const ed = Q.by.c12_end; if (ed && !ed._final) { ed._final = 1; const st = ed.steps[0], l0 = st.lines;
      st.lines = function () { const v = Q.choice ? Q.choice('c12_final') : null, b0 = Q.bond, x0 = Q.xue;
        if (v === 'seal') { Q.bond = () => 0; Q.xue = () => 0; } else if (v === 'break') Q.bond = () => -9;
        try { return typeof l0 === 'function' ? l0.apply(this, arguments) : l0; } finally { Q.bond = b0; Q.xue = x0; } }; } }
  const bt0 = G.ASSET.boot.bind(G.ASSET); G.ASSET.boot = () => bt0().then(r => { try { build(); } catch (e) { console.warn('side', e); } return r; });
}));

/* ■ 151_side1
 * 151_side1.js
 * 說明    : 劇情補完・支線第 1 批。
 *           1. 劇情支線 6 條（第 2～7 章）：
 *              c2_s_kid 河童與東村的孩子（依第 2 章封印石給誰分兩條）／c3_s_ascetic 山裡的修行者（役小角線索）／
 *              c4_s_thunder 雷紋石的聲音（建御雷線索）／c5_s_kuzuha 狐火與爐火（葛葉心事：葛葉傷害 +10%、第 8 章多一句）／
 *              c6_s_shiro 守門的理由（白丸心事：白丸傷害 +10%）／c7_s_book 文也的書（依紙閣抉擇分兩條，記到 fumiyaBook 給第 12 章用）。
 *           2. 跑腿支線處理：
 *              ‧ 各章「探索區討伐」（s2_a）不再找人接，改成委託公告板的指名委託（95_board）；已經接了的照舊能完成。
 *              ‧ 各章「尋物送件」（s2_b）改寫：委託時說清楚東西的來歷、三處調查各有線索、送回時多幾句，
 *                之後再到城裡，委託人會提到後來的事（下一章開始後才說）。
 * 依賴    : 53_quest、104_side、95_board
 */
G.MOD(1450, '151_side1', (function () {
(function () {
  const Q = G.QST; if (!Q || !Q.by.c8_m3) return;
  const F = G.FN.flags, C = G.FN.choice, say = G.FN.say, nar = G.FN.nar;

  /* ================= 1. 劇情支線 ================= */
  /* --- 第 2 章：河童與東村的孩子 --- */
  const east = () => C('c2_stone') === 'east';
  Q.add({ id: 'c2_s_kid', ch: 2, mig: { v: 1, m: [1, 3] }, title: '河童與東村的孩子', desc: '東村的孩子掉進河裡，被河童救了起來。', reward: { exp: 260, gold: 180 },
    giver: { map: 'T_higashimura', at: 'center', dx: -200, u: 'n_oharu', name: '東村的阿春', need: () => !!C('c2_stone') && !!F().boss_W_R02_06,
      lines: () => east() ? G.LN('c2_s_kid.1')
        : G.LN('c2_s_kid.2') },
    /* r3.843.0：陪小太郎沿河走（交給河童）／帶阿吉走回東村（交給東村）；說清楚的地方改在東村 */
    steps: [{ t: 'fn', _si: 'n0', skip: east, map: 'W_R02_02', text: '陪小太郎沿著河走，去找河童', run: (q, done) => G.QSTAGE.scene({ q, done }, S => { const cy = G.SC.def.nodes.center[1], k = S.who('n_kotaro', '小太郎', G.H.x - 60, G.H.y, { pid: 'kotaro' }); S.follow(k, true);
        const P = [[620, G.LN('c2_s_kid.3')], [1060, G.LN('c2_s_kid.4')]]; let i = 0, st = 0;
        S.every(() => { if (st) return; if (i < 2 && G.H.x > P[i][0]) { st = 1; const L = P[i++][1]; S.follow(k, false); S.walk(k, G.H.x + 190, cy - 90, () => { S.bub(k, '哇！', 90); S.pt('k', k.n.x, k.n.y + 6, '小太郎', () => { S.rm('k'); S.say(L, () => { S.follow(k, true); st = 0; }); }, { obj: null, kind: 'talk', free: 1, lh: 1.1 }); }, 2.4); }
          else if (i >= 2 && G.H.x > 1400) { st = 1; S.end(); } }); }) },
      { t: 'talk', _si: 0, map: 'W_R02_03', at: 'center', u: 'n_t_kappa_mentor', name: '河童長者', pid: 'kappa_elder', text: '到沉根沼澤找河童長者', lines: () => east()
        ? G.LN('c2_s_kid.5')
        : G.LN('c2_s_kid.6') },
      { t: 'fn', _si: 'n1', skip: () => !east(), map: 'W_R02_02', text: '帶阿吉走回東村', run: (q, done) => G.QSTAGE.scene({ q, done }, S => { const cy = G.SC.def.nodes.center[1], a = S.who('n_kappa_child', '阿吉', G.H.x + 60, G.H.y, { }); S.follow(a, true); let st = 0;
        const v1 = S.who('n_t_human_carrier', '東村的人', 560, cy - 20, { face: 1 }), v2 = S.who('n_handcart_porter', '東村的人', 500, cy + 40, { face: 1 });
        S.every(() => { if (st === 0 && G.H.x < 900) { st = 1; S.say(G.LN('c2_s_kid.7'), () => { st = 2; }); }
          else if (st === 2 && G.H.x < 660) { st = 3; S.say(G.LN('c2_s_kid.8'), () => { S.walk(v1, 560, cy - 80); S.walk(v2, 500, cy + 100); st = 4; }); } else if (st === 4 && G.H.x < 330) { st = 5; S.end(); } }); }) },
      { t: 'talk', _si: 1, map: 'T_higashimura', at: 'center', dx: 40, u: 'n_old_man', name: '東村的長老', pid: 'ashiho_elder', text: '回東村把事情說清楚', lines: () => east()
        ? G.LN('c2_s_kid.9')
        : G.LN('c2_s_kid.10') }],
    done() { F().kid2 = east() ? 'testify' : 'thanks'; } });

  /* --- 第 3 章：山裡的修行者（役小角線索） --- */
  /* 白紙鶴（式神飛行的圖）：z 離地高度；離太遠牠會飛回來繞一圈 */
  const CRANE = (S, x, y, zk) => { const hh = G.HERO_H, H = G.H, n = S.pet('b_seimei', x, y, 1, { act: 'fx_crane_flight', z: hh * zk, hh, noSh: 1, face: 1, spdK: 0.7 }); const z0 = () => n.z0 = n.z; let t = 0; S.every(() => { t++; n.z += Math.sin(t * 0.07) * 0.5; });
    n.o = { spd: 2.1, far: 5, onFar: () => { if (S.crSaid) return; S.crSaid = 1; n._pause = 1; z0(); const p = [n.x, n.y]; let u = 0; const f = S.every(() => { u++; const k = hh * G.SC.depth(H.y); if (u < 150) { const tx = H.x + Math.cos(u * 0.07) * k * 0.9, ty = H.y + Math.sin(u * 0.07) * k * 0.3, v = Math.min(1, u / 40) * 0.12; n.face = tx > n.x ? 1 : -1; n.x += (tx - n.x) * v; n.y += (ty - n.y) * v; return; } S.off(f);
        S.say(Q.Lx(nar('（白紙鶴飛回來，在你頭上繞了一圈。）'), Q.ifp('kuzuha', '牠在等你。……比有些人有耐心。')), () => S.go(n, p[0], p[1], () => { n._pause = 0; }, 3)); }); } }; return n; };
  Q.add({ id: 'c3_s_ascetic', ch: 3, title: '山裡的修行者', desc: '茂兵衛爺說，山裡有人在用白色的式神。', reward: { exp: 300, gold: 200, item: [6, 3] },
    giver: { map: 'hub_shrine', at: 'archive_stand', u: 'n_mohei', name: '茂兵衛爺', pid: 'mohei', need: () => !!F().boss_W_R03_05,
      lines: G.LN('c3_s_ascetic.1') },
    /* r3.847.0：真的跟著白紙鶴走——牠飛一段、停下來等你，停在誰旁邊就跟誰說話 */
    steps: [{ t: 'fn', map: 'W_R03_01', text: '在紅葉狐徑跟著白紙鶴走', run: (q, done) => G.QSTAGE.scene({ q, done }, S => { const cr = CRANE(S, 1000, 590, 1.5); let on = 0; S.every(() => { if (on || !S.near(1000, 590, 2.4)) return; on = 1;
        S.say(G.LN('c3_s_ascetic.2'), () => S.lead(cr, [[1160, 650, 50], [1330, 600, 40], [1470, 596, 20]], cr.o, () => S.say(G.LN('c3_s_ascetic.3'), () => S.end()))); }); }) },
      { t: 'fn', map: 'W_R03_03', text: '在稻架農家跟著白紙鶴走', run: (q, done) => G.QSTAGE.scene({ q, done }, S => { const cr = CRANE(S, 210, 660, 1.3); S.who('n_old_man', '農家的老爺爺', 420, 660, { pid: 'grandpa', face: 1 }); S.who('n_renta', '放牛的孩子', 770, 690, { pid: 'cowherd', face: 1 }); const cow = S.pet('n_a_cow', 880, 684, 1.02, { face: -1 });
        S.lead(cr, [[380, 640]], cr.o, () => S.pt('a', 420, 676, '農家的老爺爺', () => S.say(G.LN('c3_s_ascetic.4'), () => { S.rm('a'); let zz = 0; const f = S.every(() => { if (cr.x > 720) { cr.z += (0.92 * cr.hh - cr.z) * 0.06; if (++zz > 200) S.off(f); } });
          S.lead(cr, [[560, 720, 30], [880, 684.5]], cr.o, () => { S.later(30, () => S.pt('b', 770, 706, '放牛的孩子', () => S.say(G.LN('c3_s_ascetic.5'), () => { S.rm('b'); const g = S.every(() => { cr.z += (1.3 * cr.hh - cr.z) * 0.05; });
            S.lead(cr, [[1080, 700, 30], [1340, 650]], cr.o, () => S.pt('c', 1362, 666, '稻架下的符', () => S.say(G.LN('c3_s_ascetic.6'), () => S.end()))); }), { obj: null, free: 1, kind: 'talk' })); }); }), { obj: null, free: 1, kind: 'talk' })); }) },
      { t: 'fn', map: 'W_R03_07', text: '在鳥居坂跟著白紙鶴走', run: (q, done) => G.QSTAGE.scene({ q, done }, S => { const cr = CRANE(S, 280, 640, 1.3); S.pt('h', 760, 636, '鳥居上的護符', () => G.UI.toast('白紙鶴還在前面等你'));
        S.lead(cr, [[430, 690, 40], [600, 660, 30], [782, 634]], cr.o, () => { const f = S.every(() => { cr.z += (2.72 * cr.hh - cr.z) * 0.06; }); S.pt('h', 760, 636, '鳥居上的護符', () => S.say(G.LN('c3_s_ascetic.7'), () => { S.rm('h'); S.off(f); S.cam(782, 520); S.later(40, () => { const g = S.every(() => { cr.a = Math.max(0, (cr.a === undefined ? 1 : cr.a) - 0.02); }); S.fx('fx_foeorb', 'tal_hit', { x: cr.x, y: cr.y - cr.z * G.SC.depth(cr.y), size: cr.hh * 0.9, tpf: 3, add: 1, tint: '255,250,235' });
            S.later(60, () => S.say(G.LN('c3_s_ascetic.8'), () => { S.cam(); S.end(); })); }); })); }); }) },
      { t: 'talk', map: 'hub_shrine', at: 'archive_stand', u: 'n_mohei', name: '茂兵衛爺', pid: 'mohei', text: '回神社告訴茂兵衛爺', lines: G.LN('c3_s_ascetic.9') }],
    done() { F().clue_enno = 1; G.UI.banner('隱藏王線索', '役小角——「山若有難，吾必再來」'); } });

  /* --- 第 4 章：雷紋石的聲音（建御雷線索） --- */
  Q.add({ id: 'c4_s_thunder', ch: 4, title: '雷紋石的聲音', desc: '平八撿到一塊會在夜裡發出聲音的雷紋石。', reward: { exp: 320, gold: 220, item: [22, 3] },
    giver: { map: 'W_R04_03', at: 'center', dx: 180, u: 'n_p_heihachi', name: '平八', pid: 'heihachi', need: () => !!F().boss_W_R04_07,
      lines: G.LN('c4_s_thunder.1') },
    steps: [{ t: 'look', map: 'W_R04_04', at: 'center', dx: 140, label: '井邊的雷紋', text: '帶著雷紋石到雷原水井', lines: G.LN('c4_s_thunder.2') },
      { t: 'kill', map: 'W_R04_05', at: 'center', n: 6, foes: ['enemy_raiju', 'muraiju', 'naruikazuchi'], text: '在雷鳴高原擊退被石頭引來的雷妖' },
      { t: 'look', map: 'W_R04_07', at: 'center', dx: -120, label: '神池的石台', text: '把雷紋石放回海崖神池的石台', lines: G.LN('c4_s_thunder.3') },
      { t: 'talk', map: 'W_R04_03', at: 'center', dx: 180, u: 'n_p_heihachi', name: '平八', pid: 'heihachi', text: '回工棚告訴平八', lines: G.LN('c4_s_thunder.4') }],
    done() { F().clue_takemi = 1; G.UI.banner('隱藏王線索', '建御雷——「等你夠強的時候，來找我比一場」'); } });

  /* --- 第 5 章：狐火與爐火（葛葉心事） --- */
  Q.add({ id: 'c5_s_kuzuha', ch: 5, title: '狐火與爐火', desc: '葛葉一個人蹲在共灶前，很久都沒有說話。', reward: { exp: 340, gold: 220 },
    giver: { map: 'W_R05_01', at: 'center', dx: 200, u: 'n_fuyuno', name: '冬乃', pid: 'fuyuno', need: () => !!F().boss_W_R05_07,
      lines: G.LN('c5_s_kuzuha.1') },
    steps: [{ t: 'look', map: 'W_R05_01', at: 'center', dx: -60, label: '共灶前的葛葉', text: '到共灶前找葛葉', lines: G.LN('c5_s_kuzuha.2') },
      { t: 'talk', map: 'W_R05_01', at: 'center', dx: 200, u: 'n_fuyuno', name: '冬乃', pid: 'fuyuno', text: '請冬乃幫忙', lines: G.LN('c5_s_kuzuha.3') },
      { t: 'cut', map: 'W_R05_01', lines: G.LN('c5_s_kuzuha.4') }],
    done() { F().kz_heart = 1; G.UI.banner('葛葉的心事', '葛葉傷害 +10%'); } });

  /* --- 第 6 章：守門的理由（白丸心事） --- */
  Q.add({ id: 'c6_s_shiro', ch: 6, title: '守門的理由', desc: '白丸站在八岐試煉場的門前，一動也不動。', reward: { exp: 360, gold: 240 },
    giver: { map: 'W_R06_05', at: 'center', dx: 160, u: 'n_chogaku', name: '澄岳', pid: 'chogaku', need: () => !!F().boss_W_R06_07,
      lines: G.LN('c6_s_shiro.1') },
    steps: [{ t: 'look', map: 'W_R06_05', at: 'center', dx: -80, label: '門前的白丸', text: '去門前找白丸', lines: G.LN('c6_s_shiro.2') },
      { t: 'cut', map: 'W_R06_05', lines: G.LN('c6_s_shiro.3') }],
    done() { F().shiro_heart = 1; G.UI.banner('白丸的心事', '白丸傷害 +10%'); } });

  /* --- 第 7 章：文也的書 --- */
  const burnt = () => C('c7_paper') === 'burn';
  Q.add({ id: 'c7_s_book', ch: 7, title: '文也的書', desc: '紙閣的事情之後，文也一直悶悶不樂。', reward: { exp: 380, gold: 260 },
    giver: { map: 'hub_city', at: 'center', dx: -140, dy: -10, u: 'n_fumiya', name: '文也', pid: 'fumiya', need: () => !!C('c7_paper') && !!F().boss_R07_OSAKABE_TRIAL,
      lines: () => burnt() ? G.LN('c7_s_book.1')
        : G.LN('c7_s_book.2') },
    steps: [{ t: 'gather', map: 'W_R07_05', text: '在千扇紙閣前找文也的書頁', spots: [
        { at: 'center', dx: -220, label: '門前的紙堆', lines: () => burnt() ? G.LN('c7_s_book.3')
          : G.LN('c7_s_book.4') },
        { at: 'center', dx: 60, label: '倒下的書架', lines: () => burnt() ? G.LN('c7_s_book.5')
          : G.LN('c7_s_book.6') },
        { at: 'center', dx: 300, label: '門檻下', lines: () => burnt() ? G.LN('c7_s_book.7')
          : G.LN('c7_s_book.8') }] },
      { t: 'cut', map: 'W_R07_05', lines: () => burnt() ? G.LN('c7_s_book.9')
        : G.LN('c7_s_book.10') }],
    done() { F().fumiyaBook = burnt() ? 'pages' : 'twin'; } });

  /* 夥伴心事：傷害 +10% */
  const dm0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { const P = opt && opt.party;
    if (P && typeof P === 'object' && ((P.id === 'kuzuha' && F().kz_heart) || (P.id === 'shiro' && F().shiro_heart))) mult *= 1.1;
    return dm0.call(this, e, mult, big, fc, opt); };
  /* 第 8 章赴宴：葛葉多一句 */
  { const q = Q.by.c8_m3, s = q && q.steps.find(x => x.t === 'choice'); if (s) { const L0 = s.lines; s.lines = () => { const L = (typeof L0 === 'function' ? L0() : L0).slice();
      if (F().kz_heart) L.splice(Math.max(0, L.length - 1), 0, say('kuzuha', '（葛葉拉了拉你的袖子。）……鬼族的宴席上，也會有灶吧？那我想坐進去看看。'));
      return L; }; } }

})();

/* ===== r3.560 合併：原 152_side2.js 全文（逐字搬入；本來就緊鄰載入，順序不變。原檔移到 js/_off 保留） ===== */
try {
(function () {
  const Q = G.QST, B = G.BOSS, SC = G.SC; if (!Q || !Q.by.c12_m2) return;
  const F = G.FN.flags, C = G.FN.choice, D = G.FN.isDone, say = G.FN.say, act = G.FN.act, T = (w, ...l) => l.map(t => say(w, t));
  const night = v => act(() => { F().ch8_market_night = v; G.SAVE.markDirty(); });

  /* ---------- 第 8 章：和平夜市 ---------- */
  Q.add({ id: 'c8_s_market', ch: 8, title: '人與鬼的夜市', desc: '兩岸城要辦第一次人鬼一起擺攤的夜市。', reward: { exp: 360, gold: 300 },
    giver: { map: 'T_akebi', at: 'center', dx: -160, u: 'n_t_oni_veteran', name: '鬼鍛冶權六', pid: 'gonroku', need: () => !!F().boss_W_R08_07 && C('c8_feast') === 'peace',
      lines: [...G.LN('c8_s_market.1'), night(1)] },
    steps: [{ t: 'gather', map: 'hub_city', text: '在夜市裡幫忙', spots: [
        { at: [520, 612], label: '鬼族的烤魚攤', lines: G.LN('c8_s_market.2') },
        /* r3.843.0：布棚和烤爐自己擺；客人走得過去才算擺好 */
        { at: [1000, 612], label: '吵架的兩個人', lines: [], play: (q, nx) => G.QSTAGE.scene({ q, done: nx, quiet: false }, S => { const at = { river: [1085, 652], road: [905, 652] }, A = 'a/p/objs/obj_fest_apple.webp', B = 'a/p/objs/obj_fest_fish.webp'; let a = S.prop(A, 1000, 640), b = S.prop(B, 1030, 660);
          S.who('n_vendor_human', '人類的攤販', 950, 690, { pid: 'vendor_human', face: 1 }); S.who('n_oni_uncle', '鬼族的攤販', 1060, 696, { pid: 'vendor_oni', face: -1 }); const opt = [['往河邊', [], 'river'], ['往路口', [], 'road']];
          const place = L => S.ask(L.concat(G.LN('c8_s_market.3')), opt, x => S.ask(G.LN('c8_s_market.4'), opt, y => { S.drop(a); S.drop(b); a = S.prop(A, ...at[x]); b = S.prop(B, at[y][0] + (x === y ? 34 : 0), at[y][1] + (x === y ? 14 : 0)); S.smoke(...at[x], 1.2); S.smoke(...at[y], 1.2);
            const P = ['n_yuzukichi', 'n_t_human_townswoman', 'n_oni_child'].map((u, i) => S.who(u, '', 770 - i * 26, 628 + i * 10, { face: 1 })), X = x === y ? at[x][0] - 74 : 1210; let n = 0; P.forEach((h, i) => S.walk(h, X - i * 34, 628 + i * 10, () => { if (++n < 3) return;
              if (x === y) return S.say(G.LN('c8_s_market.5'), () => { P.forEach(h2 => S.gone(h2)); place([]); });
              S.say(G.LN('c8_s_market.6'), () => S.end()); }, 2.2)); }));
          place(G.LN('c8_s_market.7')); }) },
        { at: [1236, 640], label: '橋上的燈籠', lines: G.LN('c8_s_market.8') }] },
      { t: 'cut', map: 'hub_city', lines: [...G.LN('c8_s_market.9'), night(0)] }],
    done() { F().market8 = 1; } });

  /* ---------- 第 8 章：宵禁的夜（突襲） ---------- */
  Q.add({ id: 'c8_s_curfew', ch: 8, title: '宵禁的夜', desc: '突襲之後，兩岸城下了宵禁。城裡藏著一個鬼族的孩子。', reward: { exp: 360, gold: 260 }, mig: { v: 1, m: [0, 2] },
    giver: { map: 'hub_city', at: 'gate', dx: 60, u: 'n_kagetsuna', name: '景綱', pid: 'kagetsuna', need: () => !!F().boss_W_R08_07 && C('c8_feast') === 'raid',
      lines: [...G.LN('c8_s_curfew.1'), night(1)] },
    steps: [{ t: 'gather', map: 'hub_city', text: '在宵禁的夜裡找鬼族的孩子', spots: [
        { at: [1430, 812], label: '米埠的米袋', lines: G.LN('c8_s_curfew.2') },
        { at: [1078, 470], label: '雨廊下', lines: G.LN('c8_s_curfew.3') },
        { at: [300, 612], label: '布街的布棚下', lines: G.LN('c8_s_curfew.4') }] },
      /* r3.843.0：帶孩子避開巡邏走出城；被看到就退回最近的角落 */
      { t: 'fn', _si: 'n0', map: 'hub_city', text: '避開巡邏，帶孩子走出城', run: (q, done) => G.QSTAGE.scene({ q, done, quiet: false }, S => { const H = G.H, K0 = [310, 632]; H.x = K0[0]; H.y = K0[1]; H.face = 1; const kid = S.who('n_oni_child', '鬼族的孩子', K0[0] - 34, K0[1] + 8, { pid: 'oni_child', face: 1 }); let goal = null, safe = K0.slice(), cd = 0, over = 0;
        const COR = [K0, [560, 640], [930, 632], [1290, 640], [818, 470]], G2 = [[S.who('n_t_human_guard', '', 700, 616, { face: 1 }), [430, 616], [1010, 616]], [S.who('n_t_human_guard', '', 812, 330, { face: 1 }), [812, 340], [812, 585]]].map(([h, a, b]) => ({ h, a, b, to: b, d: [1, 0] }));
        S.ask([...T('xue', '出城有兩條路。蒼真，走哪一條？')], [['走排水口', G.LN('c8_s_curfew.5'), 'drain'], ['拿景綱的手令走城門', G.LN('c8_s_curfew.6'), 'gate']], v => { goal = v === 'drain' ? [1424, 812] : [808, 284]; S.follow(kid, true); S.pt('g', goal[0], goal[1], v === 'drain' ? '排水口' : '城門', () => { over = 1; S.rm('g');
          S.say(v === 'drain' ? G.LN('c8_s_curfew.7') : G.LN('c8_s_curfew.8'), () => S.end()); }, { obj: null, free: 1 }); });
        S.every(() => { for (const g of G2) { const n = g.h.n; if (!n) continue; const dx = g.to[0] - n.x, dy = g.to[1] - n.y, d = Math.hypot(dx, dy); if (d < 3) { g.to = g.to === g.a ? g.b : g.a; continue; } g.d = [dx / d, dy / d]; n.x += dx / d * 1.05; n.y += dy / d * 1.05; n.st = 'walk'; n.tx = g.to[0]; n.ty = g.to[1]; n.spd = 0; if (Math.abs(dx) > 3) n.face = Math.sign(dx); g.ex = n.x + g.d[0] * 62; g.ey = n.y + g.d[1] * 46;
            if (S.t % 34 === 0) S.fx('x2_boss', 'fx_warn_circle', { x: g.ex, y: g.ey, size: 120, by: 'w', sy: 0.5, tpf: 5, loop: 1, layer: 'g', a: 0.45, tint: '255,214,120' }); }
          if (!goal || over) return; for (const c of COR) if (Math.hypot(H.x - c[0], H.y - c[1]) < 60) safe = c; if (cd > 0) { cd--; return; }
          if (G2.some(g => g.ex && Math.hypot(H.x - g.ex, (H.y - g.ey) * 1.6) < 60)) { cd = 60; S.say(T('xue', '有人！先退回布棚下面！'), () => { S.smoke(H.x, H.y, 1); H.x = safe[0]; H.y = safe[1]; if (kid.n) { kid.n.x = safe[0] - 30; kid.n.y = safe[1] + 8; } cd = 90; }); } }); }) },
      { t: 'talk', map: 'W_R08_01', at: 'center', dx: 120, u: 'n_t_oni_veteran', name: '鬼族的母親', pid: 'oni_mother', text: '送孩子回楓谷村', lines: [...G.LN('c8_s_curfew.9'), night(0)] }],
    done() { F().curfew8 = 1; } });

  /* ---------- 第 10 章：河童長者的海外親戚 ---------- */
  Q.add({ id: 'c10_s_kappa', ch: 10, title: '河童長者的海外親戚', desc: '漁港來了一隻說話很奇怪的河童。', reward: { exp: 400, gold: 300 }, mig: { v: 1, m: [0, 2] },
    giver: { map: 'W_R10_01', at: 'center', dx: -200, u: 'n_t_kappa_mentor', name: '海邊的河童', pid: 'kappa_sea', need: () => !!F().ch10,
      lines: G.LN('c10_s_kappa.1') },
    steps: [{ t: 'talk', map: 'W_R02_03', at: 'center', u: 'n_t_kappa_mentor', name: '河童長者', pid: 'kappa_elder', text: '回共岸找河童長者', lines: G.LN('c10_s_kappa.2') },
      /* r3.847.0：回到漁港，水妖來搶竹筒（搶到就往海裡跑，打倒拿得回來；最後一筒搶不走） */
      { t: 'fn', map: 'W_R10_01', text: '帶著河水回泊岸漁港', run: (q, done) => { if (!G.QSTAGE) return done(); G.QSTAGE.scene({ q, done }, S => { S.noTide(); const TUBE = 'a/p/objs/obj_water_tubes.webp', bag = S.prop(TUBE, G.H.x, G.H.y, { wk: 0.34 }), o = { left: 3 }; let c = null;
          S.every(() => { const H = G.H, k = G.HERO_H * G.SC.depth(H.y); bag.x = H.x - (H.face || 1) * k * 0.2; bag.y = H.y - 1; bag.z = k * 0.42; S.z.note = '竹筒　剩 ' + (c ? c.left : o.left) + ' 筒'; });
          const go = n => { c = S.loot({ foes: ['isoonna', 'umibozu'], m: 3, left: o.left, exit: [1470, 480], carry: [TUBE, 0.42], title: '水妖來搶河水', sub: n ? '又從海裡爬上來了' : '別讓牠們跑回海裡', got: '竹筒被搶走一筒！', back: '竹筒搶回來了', lost: '一筒河水被帶進海裡了' }, left => { o.left = left; if (!n && left > 0) return S.later(50, () => go(1)); F().c10tube = left; G.SAVE.markDirty(); S.end(); }); };
          S.later(20, () => S.say(G.LN('c10_s_kappa.3'), () => go(0))); }); } },
      { t: 'talk', map: 'W_R10_01', at: 'center', dx: -200, u: 'n_t_kappa_mentor', name: '海邊的河童', pid: 'kappa_sea', text: '把河水交給海邊的河童', lines: () => [...G.LN('c10_s_kappa.4'), say('kappa_sea', { 1: '只剩一筒喀？……那這筒，我不喝，也不潑喀。', 2: '少一筒？沒關係喀，反正有一筒是用來打翻的喀。' }[F().c10tube] || '三筒都在喀？……表哥還記得我會打翻一筒喀。'),
        ...G.LN('c10_s_kappa.5')] }],
    done() { F().kappa10 = 1; } });

  /* ---------- 第 10 章：珊瑚海灘的人魚歌 ---------- */
  /* r3.847.0：漁網纏了三處，一處一處解；選完再護著她沿淺水游到深水邊，水妖來搶兩次 */
  const NY = 'enemy_ningyo', MERX = 640, MERY = 470, STRIP = S => { const im = S.img('a/p/objs/tide_strip.webp'); S.draw('g', c => { const m = im(); if (m) c.drawImage(m, 300 + Math.sin(G.t * 0.03) * 6, 396 + Math.sin(G.t * 0.02) * 3, 1330, 126); }); }, nyL = t => say('mermaid', t), inP9 = Q.ifp;
  const reef = () => G.STORY.later(2, () => G.QSTAGE.decoRe('W_R10_05'));
  function nets10(q, done) { if (!G.QSTAGE) return done(); G.QSTAGE.scene({ q, done: () => { done(); reef(); } }, S => { S.noTide(); STRIP(S); const m = S.pet(NY, MERX, MERY, 0.86, { face: 1 }), N = [[500, 486], [640, 512], [790, 484]]; let n = 0; const nt = N.map(([x, y]) => S.prop('a/p/objs/obj_net_tangle.webp', x, y, { wk: 0.95 }));
      S.every(() => { m.z = Math.sin(G.t * 0.05) * 2; }); let on = 0; S.every(() => { if (on || !S.near(MERX, 560, 3.2)) return; on = 1; S.say(Q.Lx(...G.LN('151_side1.1'), inP9('shion', '別拉。網是往內收的，要從外面解。')),
        () => N.forEach(([x, y], i) => S.pt('n' + i, x, y + 14, '漁網', () => { S.rm('n' + i); S.cut(x, y, 0.4); S.drop(nt[i]); S.prop('a/p/objs/obj_net_tangle_cut.webp', x, y, { wk: 0.95 }); n++; m.x += n === 1 ? 6 : 0;
          if (n === 3) { S.later(16, () => { S.fx('b_gd_jorm', 'jor_fx_splash', { x: MERX, y: MERY + 10, size: G.HERO_H * 2.6, by: 'w', anc: 'b', tpf: 3 }); G.SC.shake = 5; S.later(26, () => S.say(G.LN('151_side1.2'), () => S.end())); }); return; }
          S.later(14, () => S.say(nyL(n === 1 ? '……尾巴有感覺了。' : '你的手好燙。陸上的人都這麼燙嗎？'))); }, { obj: null, free: 1 }))); }); }); }
  function swim10(q, done) { if (!G.QSTAGE) return done(); G.QSTAGE.scene({ q, done }, S => { reef(); S.noTide(); STRIP(S); const home = C('c10_mermaid') === 'shion', H = G.H, m = S.pet(NY, MERX, MERY, 0.86, { face: 1 }), h = { n: m, q: [] }; S.every(() => { m.z = Math.sin(G.t * 0.06) * 2.5; });
      const FO = [['isoonna', 'isoonna'], ['isoonna', 'umibozu']];
      const stop = i => { m._pause = 1; S.guard({ who: h, guard: 1, wave: { foes: FO[i], n: 4 + i }, dist: 300, title: '水妖聞到血味', sub: '別讓牠們靠近人魚', barLabel: '人魚安危', failTitle: '人魚被拖走了', doneTitle: '水妖退了', keepHero: 1, hitDmg: 5, shards: false, lines: { hit: '……！', near: '水妖靠近人魚了！' } }, () => { S.say(Q.Lx(i === 0 ? [...G.LN('151_side1.3'), !home && inP9('hayate', '妳游泳的時候最好也別摔倒！')] : null), () => { m._pause = 0; }); }); };
      const sail = () => S.lead(m, [[860, 468, 0, () => stop(0)], [1150, 474, 0, () => stop(1)], [1400, 462, 10]], { spd: 1.15, far: 4.6, onFar: () => G.UI.toast('人魚停下來等你') }, () => S.say(home ? G.LN('151_side1.4') : G.LN('151_side1.5'), () => { S.fx('b_gd_jorm', 'jor_fx_splash', { x: 1400, y: 470, size: G.HERO_H * 1.8, by: 'w', anc: 'b', tpf: 3 }); let t = 0; const f = S.every(() => { t++; m.x += 0.5; m.y -= 1.1; m.a = Math.max(0, 1 - t / 80); if (t % 20 === 0) S.fx('b_kappa', 'kappataisho_tide_wave', { x: m.x, y: m.y, size: G.HERO_H * 0.9, by: 'w', anc: 'b', tpf: 5 }); if (t < 90) return; S.off(f); S.drop(m);
        S.say(home ? G.LN('151_side1.6') : G.LN('151_side1.7'), () => S.end()); }); }));
      if (!home) return S.later(20, sail); m.a = 0; S.fade(() => { m.a = 1; H.x = 560; H.y = 600; H.face = 1; }, () => S.say(Q.Lx(...G.LN('151_side1.8')), sail)); }); }
  Q.add({ id: 'c10_s_mermaid', ch: 10, title: '珊瑚海灘的人魚歌', desc: '每到夜裡，珊瑚海灘就傳來歌聲。', reward: { exp: 420, gold: 300 },
    giver: { map: 'W_R10_01', at: 'center', dx: 180, u: 'n_migiwae', name: '汀江', pid: 'migiwae', need: () => !!F().ch10 && D('c10_m3'),
      lines: G.LN('c10_s_mermaid.1') },
    steps: [{ t: 'fn', map: 'W_R10_05', text: '去珊瑚海灘找唱歌的人', run: nets10 },
      { t: 'choice', map: 'W_R10_05', at: [MERX, 530], name: '受傷的人魚', pid: 'mermaid', obj: null, key: 'c10_mermaid', text: '看看人魚的傷', lines: G.LN('c10_s_mermaid.2'),
      opts: [{ label: '包好傷口，送她回海裡', v: 'sea', lines: G.LN('c10_s_mermaid.3') },
        { label: '帶她去汐音家養傷', v: 'shion', lines: G.LN('c10_s_mermaid.4') }] },
      { t: 'fn', map: 'W_R10_05', text: '護著人魚游到深水邊', run: swim10 }],
    done() { F().mermaid10 = C('c10_mermaid'); } });
  { const go = () => { if (!(G.QSTAGE && G.QSTAGE.DECO)) return G.WAIT(go, 60); const on = i => Q.active('c10_s_mermaid') && Q.cur('c10_s_mermaid') === Q.by.c10_s_mermaid.steps[i];
      G.QSTAGE.DECO.push({ map: 'W_R10_05', when: () => on(1), props: [['a/p/objs/tide_strip.webp', 965, 398, { aw: 1330, bob: 124 }], ['a/p/objs/obj_net_tangle_cut.webp', 500, 486, { wk: 0.95 }], ['a/p/objs/obj_net_tangle_cut.webp', 790, 484, { wk: 0.95 }]], pets: [[NY, MERX, MERY, 0.86, { face: 1 }]] });
      G.QSTAGE.DECO.push({ map: 'W_R02_03', when: () => Q.active('c10_s_kappa') && Q.cur('c10_s_kappa') === Q.by.c10_s_kappa.steps[0], props: [['a/p/objs/obj_water_tubes.webp', 900, 690, { wk: 0.42 }]] });
      G.QSTAGE.DECO.push({ map: 'W_R10_01', when: () => Q.isDone('c10_s_kappa'), props: [['a/p/objs/obj_water_tubes.webp', 700, 628, { wk: 0.36 }]] }); }; go(); }

  /* ---------- 第 11 章：茨木心事 ---------- */
  Q.add({ id: 'c11_s_ibaraki', ch: 11, title: '茨木心事', desc: '黃泉的霧裡，茨木看見了一個不該在這裡的人。', reward: { exp: 460, gold: 320 },
    need: () => !!F().join_ibaraki && !!F().ch11 && D('c11_m2'),
    steps: [{ t: 'look', map: 'W_R11_03', at: 'center', dx: -100, label: '霧裡的少女', text: '在迷霧斷崖找茨木看見的人', lines: G.LN('c11_s_ibaraki.1') },
      { t: 'cut', map: 'W_R11_03', lines: G.LN('c11_s_ibaraki.2') }],
    done() { F().ibaraki_heart = 1; G.UI.banner('茨木的心事', '茨木傷害 +10%'); } });

  /* ---------- 第 12 章：營地落成 ---------- */
  const peace = () => C('c8_feast') === 'peace', P12 = () => Q.P12();
  Q.add({ id: 'c12_s_home', ch: 12, title: '營地落成', desc: '曙火營地終於蓋好了，茂兵衛爺想辦一場落成禮。', reward: { exp: 480, gold: 360 },   /* P12＝決戰已經打完（這一輪）：台詞換成打完以後的 */
    giver: { map: 'T_akebi', at: 'west_arrival', dx: 160, u: 'n_mohei', name: '茂兵衛爺', pid: 'mohei', need: () => !!F().ch12 && D('c8_s_akebi'),
      lines: () => [...G.LN('c12_s_home.1'), say('mohei', P12() ? '仗打完了，老夫想辦一場落成禮。……大家也該好好坐下來，一起吃頓飯。' : '決戰之前，老夫想辦一場落成禮。……就當是給大家一個回來的理由。'), ...G.LN('c12_s_home.2')] },
    steps: [{ t: 'talk', map: 'hub_city', at: 'center', dx: 300, u: 'n_p_iwakura', name: '岩藏', pid: 'iwakura', text: '到城裡拿營地的匾', lines: G.LN('c12_s_home.3') },
      { t: 'cut', map: 'T_akebi', lines: () => [...G.LN('c12_s_home.4'),
        ...(peace() ? G.LN('c12_s_home.5')
          : [...G.LN('c12_s_home.6'), ...(F().curfew8 ? G.LN('c12_s_home.7') : G.LN('c12_s_home.8'))]),
        ...(!P12() ? G.LN('c12_s_home.9') : F().ending === 'true' || F().endBreak ? G.LN('c12_s_home.10') : G.LN('c12_s_home.11'))] }],
    done() { F().home12 = 1; } });

  /* ---------- 第 12 章：鬼族的出陣式 ---------- */
  Q.add({ id: 'c12_s_march', ch: 12, title: '鬼族的出陣式', desc: '酒吞要在決戰前，辦一場鬼族的出陣式。', reward: { exp: 500, gold: 380 },
    giver: { map: 'T_akebi', at: 'center', dx: 120, u: 'n_t_oni_veteran', name: '鬼族使者', pid: 'oni_envoy', need: () => !!F().ch12 && !P12() && peace() && !!F().boss_W_R08_07,   /* 出陣式：決戰打完就不再找人 */
      lines: G.LN('c12_s_march.1') },
    steps: [{ t: 'cut', map: 'W_R08_05', lines: () => [...G.LN('c12_s_march.2'), ...(F().join_ibaraki ? G.LN('c12_s_march.4') : []),
        ...(F().kijo_guard ? G.LN('c12_s_march.5') : []),
        ...G.LN('c12_s_march.3')] }],
    done() { F().oniMarch = 1; F().oniFriend = 1; } });

  /* ---------- 第 12 章：神諭之地記 ---------- */
  const REC = () => { const L = [];
    L.push(say('fumiya', '那時候在水車村，你把小太從鎌鼬的山裡帶回來，那時候你還不知道，自己會走這麼遠。'));
    L.push(say('fumiya', C('c2_stone') === 'east' ? '共岸那件事。封印石給了東村。河童搬走了……可是後來，有一隻河童救了東村的孩子。' : '共岸那件事。封印石留給了河童。東村的人到現在還會在河邊放黃瓜。'));
    L.push(say('fumiya', C('c3_bride') === 'reveal' ? '狐族的婚禮。你當場揭穿了假新娘。狐族說，那是他們看過最乾脆的人類。' : '狐族的婚禮。你沒有揭穿，跟著式神走了一整晚。葛葉到現在都說你太慢。'));
    L.push(say('fumiya', C('c4_well') === 'seal' ? (D('c7_s_workers') ? '雷原。井封了，工人們下山找新工作。平八現在跟著岩藏打鐵。' : '雷原。井封了，工人們下山了。……後來他們在哪裡落腳，我還沒問到。') : '雷原。雷脈改了道，礦場還開著。雷流到了爐殿……那也是你們一起收拾的。'));
    L.push(say('fumiya', C('c5_truth') === 'truth' ? '炭里。你說出了真相，權太被放了出來。共灶前，現在留著一個鬼族的位置。' : '炭里。權太替別人背了罪。……這一頁，我寫了很久。'));
    L.push(say('fumiya', C('c6_confess') === 'confess' ? '八岐那一戰。你在試煉場前承認了自己的錯。小雪說，那是她第一次覺得你也會害怕。' : '八岐那一戰。你沒有承認。八岐吞下的「過」，你們是用刀一刀一刀砍回來的。'));
    L.push(say('fumiya', C('c7_paper') === 'burn' ? '古都，紙閣燒了。我的書也燒了。……所以你現在聽到的，是我重寫的版本。' : '古都，紙閣封印了。紙閣替我寫了一本，我自己也寫了一本。兩本合起來，才是全部。'));
    L.push(say('fumiya', C('c8_feast') === 'peace' ? '鬼宴。你打翻了毒酒。人和鬼第一次坐在同一張桌子前。' : D('c8_s_curfew') ? '鬼宴那晚，你們上了山。山上的火燒了三天。……可是你送回了一個鬼族的孩子，這件事我也寫進去了。' : '鬼宴那晚，你們上了山。山上的火燒了三天。……城裡下了宵禁，聽說有個鬼族的孩子躲在城裡，後來被人送回去了。是誰送的，我沒問到。'));
    L.push(say('fumiya', C('c9_spider') === 'spare' ? '蛛窟。你放過了幼蛛。八絃說，她會教牠們織不傷人的網。' : '蛛窟。幼蛛都燒了。孫六說這是對的，可是你那天晚上一句話都沒說。'));
    L.push(say('fumiya', C('c10_tide') === 'refuse' ? '海邊。海神要小雪代替寶珠。你說「不」。海神到現在還在生你的氣，可是也還在看著你們。' : '海邊。海神的要求……你們答應了一部分。小雪說，她不後悔。'));
    if (D('hw1')) L.push(say('fumiya', '……也是那一夜，兩岸城淪陷了。孫六帶出去二十四個人，回來十一個。'));
    L.push(say('fumiya', D('hw8') ? '黃泉那一卷，我想好名字了——「名字」。黃泉裡你們沒有回頭；城門前，我念了二十四個名字，一個都沒漏。' : '黃泉。你們走下去，又走了回來。一次都沒有回頭。'));
    return L; };
  Q.add({ id: 'c12_s_record', ch: 12, title: '神諭之地記', desc: '文也說，他的書只差最後一章了。', reward: { exp: 520, gold: 400 },
    giver: { map: 'hub_city', at: 'center', dx: -140, dy: -10, u: 'n_fumiya', name: '文也', pid: 'fumiya', need: () => !!F().ch12 && D('c12_m2'),
      lines: G.LN('c12_s_record.1') },
    steps: [{ t: 'cut', map: 'hub_city', lines: () => [...REC(), ...G.LN('c12_s_record.2'),
      ...(P12() ? G.LN('c12_s_record.3') : G.LN('c12_s_record.4')),
      ...(F().fumiyaBook === 'pages' ? G.LN('c12_s_record.5') : F().fumiyaBook === 'twin' ? G.LN('c12_s_record.6') : [])] }],
    done() { F().record12 = 1; } });

  /* ---------- 夥伴心事：茨木傷害 +10% ---------- */
  const dm0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { const P = opt && opt.party; if (P && typeof P === 'object' && P.id === 'ibaraki' && F().ibaraki_heart) mult *= 1.1; return dm0.call(this, e, mult, big, fc, opt); };

  /* ---------- 終章：海河童水砲、鬼族箭雨、茨木的一句話 ---------- */
  if (B && B.start) { const bs0 = B.start; B.start = function (id) { const enc = bs0.apply(this, arguments);
    if (enc && id === 'omagatsuhi' && SC.id !== 'hub_city') { const S = enc._sup = []; let t = 200;   /* r3.165.0：只在終焉高台，奪回兩岸城的幻影戰不觸發 */
      if (F().kappa10) { S.push({ n: 3, t: t += 240, who: '海河童', col: '120,200,255', k: 0.015 }); G.STORY.later(t - 60, () => G.UI.banner('海河童', '「表哥說要幫忙，我也來了喀！」')); }
      if (F().oniMarch) { S.push({ n: 4, t: t += 240, who: '鬼族箭雨', col: '255,120,80', k: 0.02 }); G.STORY.later(t - 60, () => G.UI.banner('鬼族', '「鬼族——放箭！」')); }
      if (F().ibaraki_heart) G.STORY.later(90, () => G.UI.toast('茨木：「阿菊，妳看著。這一次，我是站在人類這邊的。」')); }
    return enc; }; }
  const ls0 = G.lootStep; G.lootStep = function () { ls0.apply(this, arguments); const enc = B.enc; if (!enc || enc.done || !enc._sup || G.DLG.active()) return;
    for (const a of enc._sup) { if (a.n <= 0 || --a.t > 0) continue; a.t = 600; a.n--;
      const hit = u => { if (u.st === 'dead' || u.hp <= 1) return; const d = Math.round(u.hpMax * a.k); u.hp = Math.max(1, u.hp - d); u.flash = 10; G.NUMS.push({ x: u.x, y: u.y - (G.HERO_H || 90) * 1.2, v: d, t: 0 });
        if (G.VX && G.VX.ring) G.VX.ring({ x: u.x, y: u.y, r1: 1.6, life: 20, col: a.col }); SC.shake = Math.max(SC.shake || 0, 4); };
      const L = enc.units.filter(u => u.st !== 'dead' && u.hp > 1), AL = G.ALLY;   /* r3.143.0：看得到誰在幫忙 */
      if (a.who === '海河童' && AL && AL.cameo) AL.cameo(KAPPA, { onHit: () => L.forEach(hit) });
      else if (a.who === '鬼族箭雨' && AL && AL.rain) L.forEach(u => { for (let i = 0; i < 12; i++) AL.rain(u, 'arrow', i === 11 ? hit : null, i * 3); });
      else L.forEach(hit);
      G.UI.toast(a.who + '！（剩 ' + a.n + ' 輪）'); } };
  const KAPPA = { name: '海河童', anim: 'b_kappa', idle: 'kappataisho_idle_right3q', walk: 'kappataisho_walk_right3q', atk: ['kappataisho_spit_right3q'], hk: 0.8, nat: 1, say: '表哥說要幫忙，我也來了喀！' };
  /* r3.141.0：人魚站在任務點（Q.STAT 立繪）；鬼女圖進圖前先載 */
  if (Q.STAT) Q.STAT['受傷的人魚'] = ['e_kijo', 0.9];
  { const en1 = SC.enter; SC.enter = function (id) { if (id === 'W_R10_05' && G.ASSET && G.ASSET.enemies && G.ENEMY_IDX && G.ENEMY_IDX.kijo) G.ASSET.enemies(['kijo']); return en1.apply(this, arguments); }; }
})();
} catch (e) { console.error('151_side1 原152段', e); }

/* ===== r3.560 合併：原 153_side3.js 全文（逐字搬入；本來就緊鄰載入，順序不變。原檔移到 js/_off 保留） ===== */
try {
(function () {
  const Q = G.QST, B = G.BOSS, SC = G.SC, H = G.H; if (!Q || !B) return;
  const F = G.FN.flags, C = G.FN.choice, D = G.FN.isDone, say = G.FN.say, act = G.FN.act;
  const qc = () => (G.SAVE.data.qc = G.SAVE.data.qc || {}), later = (n, f) => G.STORY.later(n, f);
  const joined = id => !!F()['join_' + id], inParty = id => !!(G.PARTY && G.PARTY.list && G.PARTY.list.some(p => p && p.id === id));

  /* 共用：在目前地圖開一場頭目戰；stop＝打到剩多少比例就收手 */
  let FT = null;
  function fight(id, map, o, done, tries) { tries = tries || 0; const Df = B.DEF[id], again = () => { if (SC.id === map && tries < 6) G.STORY.later(40, () => fight(id, map, o, done, tries + 1)); };   /* r3.266.0：頭目圖集還沒好、開戰失敗 → 隔一下重試（原本直接沒事發生，任務卡住） */
    Promise.all([B.load(id), G.ASSET.enemies((Df && Df.foes) || [])]).then(() => { if (SC.id !== map) return; if (B.enc) return again();
    const p = SC.snap(H.x + 240, H.y, 'open', 300) || [H.x + 200, H.y];
    const enc = B.start(id, { x: p[0], y: p[1], lv: (SC.def.lv || 1) + (o.lv || 2), sub: o.sub, onWin: () => later(10, done) });
    if (!enc) return again(); if (o.name) enc.name = o.name; for (const u of enc.units) u.hp = Math.round(u.hpMax * (o.hp || 1)); if (o.stop) { enc._thr = enc.units[0].hpMax * o.stop; FT = { enc, msg: o.msg }; } }, again); }
  G.SIDE3 = { fight };   /* r3.219.0：給 166_heart4 用 */
  function ftStep() { const f = FT, enc = f.enc; if (!enc || B.enc !== enc) { FT = null; return; } if (enc.done) return; const u = enc.units[0];
    if (u && u.hp <= enc._thr) { for (const x of enc.units) x.hp = Math.max(x.hp, 1); enc.done = true; enc.winT = 0; B.tg.length = 0; B.zones.length = 0; B.proj.length = 0; G.UI.banner(f.msg[0], f.msg[1]); FT = null; } }

  /* ================= 副本頭目線 ================= */
  /* --- 富士：弁慶的薙刀 --- */
  Q.add({ id: 'dg_fuji', ch: 7, boss: true, postBoss: true, title: '弁慶的薙刀', desc: '富士山頂，義經的身影還站在鳥居下。', reward: { exp: 600, gold: 500 },
    giver: { map: 'D_FUJI_04', at: 'center', dx: -160, name: '源義經', pid: 'yoshitsune', need: () => !!F().boss_D_FUJI_04,
      lines: G.LN('dg_fuji.1') },
    steps: [{ t: 'look', map: 'W_R02_04', at: 'center', dx: 140, label: '橋墩下的木柄', text: '在水閘木橋找薙刀的柄', lines: G.LN('dg_fuji.2') },
      { t: 'look', map: 'W_R06_02', at: 'center', dx: -140, label: '石橋上的刀身', text: '在雪中石橋找薙刀的刀身', lines: G.LN('dg_fuji.3') },
      { t: 'look', map: 'W_R08_04', at: 'center', dx: 160, label: '宿場的石突', text: '在山路宿場找薙刀的石突', lines: G.LN('dg_fuji.4') },
      { t: 'choice', map: 'D_FUJI_04', at: 'center', dx: -160, name: '源義經', pid: 'yoshitsune', key: 'dg_naginata', text: '把薙刀帶回富士山頂', lines: G.LN('dg_fuji.5'),
        opts: [{ label: '交還給弁慶', v: 'give', lines: G.LN('dg_fuji.6') },
          { label: '埋在富士山頂，陪著你', v: 'bury', lines: G.LN('dg_fuji.7') }] },
      { t: 'talk', map: 'Q_gojo_bridge_duel', at: 'center', name: '武藏坊弁慶', text: '把薙刀交給五條大橋的弁慶', skip: () => C('dg_naginata') === 'bury', lines: G.LN('dg_fuji.8') }],
    done() { F().hasso = 1; G.UI.banner('習得：八艘跳', '閃身／瞬步之後 1 秒內，可免冷卻再接 2 次'); } });
  { const qy = Q.by.c12_s_yoshitsune, t = qy && qy.steps.find(s => s.t === 'talk'); if (t) { const L0 = t.lines; t.lines = () => { const L = (typeof L0 === 'function' ? L0() : L0 || []).slice(), v = C('dg_naginata');
      if (v === 'give') L.push(...G.LN('151_side1.9')); else if (v === 'bury') L.push(say('yoshitsune', '富士山頂那把刀，替我守著。……我走了，劍士。'));
      return L; }; } }

  /* --- 蝦夷：爐火與熊靈 --- */
  const EZO = [['熊靈會吃人，村子必須趕走牠。', 'bad'], ['熊靈一直守著爐火的火種。村子的火，本來就是牠給的。', 'ok'], ['女神說沒問題，大家照做就好。', 'bad']];
  function ezoTalk(q, done) { const go = () => G.DLG.start([...G.LN('151_side1.10'),
      { choice: EZO.map(([label, v]) => ({ label, then: v === 'ok' ? [act(() => { qc().dg_ezo = 'ok'; })] : [act(() => { qc().dg_ezo = ''; }), ...G.LN('151_side1.11')] })) }],
    () => { if (qc().dg_ezo !== 'ok') return later(20, go); G.DLG.start(G.LN('151_side1.12'), done); }); go(); }
  Q.add({ id: 'dg_ezo', ch: 9, boss: true, postBoss: true, title: '爐火與熊靈', desc: '雪原的村子不讓爐火女神與熊靈靠近。', reward: { exp: 600, gold: 500 },
    giver: { map: 'D_EZO_04', at: 'center', dx: -140, name: '爐火女神', pid: 'hearth_goddess', need: () => !!F().boss_D_EZO_04,
      lines: G.LN('dg_ezo.1') },
    steps: [{ t: 'look', map: 'D_EZO_03', at: 'center', dx: 120, label: '雪地裡的熊靈', text: '在寒風雪原找熊靈', lines: G.LN('dg_ezo.2') },
      { t: 'fn', map: 'D_EZO_01', text: '在雪原入口說服村長', run: ezoTalk }],
    done() { F().hearth = 1; G.UI.banner('爐火加護', '倒下時原地站起一次（每 10 分鐘）'); } });
  let hearthT = -1e9; const hh0 = G.hurtHero; G.hurtHero = function () { const r = hh0.apply(this, arguments);
    if (H.hp <= 0 && F().hearth && Date.now() - hearthT > 600000) { hearthT = Date.now(); H.hp = Math.round(H.hpMax * 0.4); H.inv = Math.max(H.inv || 0, 120); G.UI.banner('爐火加護', '胸口一陣溫暖——你又站了起來'); }
    return r; };

  /* --- 天空：斬蛇劍的古約 --- */
  Q.add({ id: 'dg_sky', ch: 10, boss: true, postBoss: true, title: '斬蛇劍的古約', desc: '須佐之男說，八岐那時候的古約還沒有修好。', reward: { exp: 650, gold: 520 },
    giver: { map: 'D_SKY_04', at: 'center', dx: -160, name: '須佐之男', pid: 'susanoo', need: () => !!F().boss_D_SKY_04 && D('c6_b_sword'),
      lines: G.LN('dg_sky.1') },
    steps: [{ t: 'look', map: 'W_R06_07', at: 'center', dx: -160, label: '古約碑', text: '到雲海展望台讀古約碑', lines: G.LN('dg_sky.2') },
      { t: 'fn', map: 'D_SKY_04', text: '在天空神殿接受須佐之男的試劍', run: (q, done) => G.DLG.start(G.LN('dg_sky.3'), () =>
        fight('susanoo', 'D_SKY_04', { hp: 0.7, stop: 0.35, sub: '試劍', msg: ['須佐之男收劍了', '「夠了。」'] }, () => G.DLG.start(G.LN('dg_sky.4'), done))) }],
    done() { F().yakumo = 1; G.UI.banner('習得：八雲斬', '頭目戰中，頭目第一次降到一半血時，八道斬擊打全場'); } });

  /* --- 出雲：道摩的舊式神 --- */
  Q.add({ id: 'dg_izumo', ch: 11, boss: true, postBoss: true, title: '道摩的舊式神', desc: '安倍晴明想說一段關於道摩的往事。', reward: { exp: 650, gold: 520 },
    giver: { map: 'D_IZUMO_04', at: 'center', dx: -160, name: '安倍晴明', pid: 'seimei', need: () => !!F().boss_D_IZUMO_04,
      lines: G.LN('dg_izumo.1') },
    steps: [{ t: 'kill', map: 'Q_kyoto_night', at: 'center', n: 2, foes: ['kuroonmyo'], text: '到古都・夜晚平息遊蕩的式神' },
      { t: 'choice', map: 'Q_kyoto_night', at: 'center', dx: 160, name: '最後一隻式神', key: 'dg_shiki', text: '面對最後一隻式神', lines: G.LN('dg_izumo.2'),
        opts: [{ label: '放它走', v: 'spare', lines: G.LN('dg_izumo.3') },
          { label: '打散它', v: 'destroy', lines: G.LN('dg_izumo.4') }] }],
    done() { if (C('dg_shiki') === 'spare') { if (G.JW) { if (!G.JW.recover('qingming')) G.UI.banner('道摩的舊式神', '紙鶴飛向立約殿'); } else { F().domaLost = (F().domaLost || 0) - 1; G.UI.banner('道摩的舊式神', '紙鶴飛向立約殿'); } } }   /* r3.238.0：放走式神＝追回一顆被奪的玉 */ });

  /* ================= 隱藏夥伴心事 ================= */
  Q.add({ id: 'pt_yorimitsu', ch: 8, title: '童子切的重量', desc: '源賴光說，有一筆舊帳想親自去算。', reward: { exp: 600, gold: 400 },
    need: () => joined('yorimitsu') && !!F().boss_W_R08_07,
    steps: [{ t: 'choice', map: 'W_R08_05', at: 'center', dx: 120, name: '酒吞童子', pid: 'shuten', key: 'pt_yori', text: '帶源賴光到鬼宴會場見酒吞', lines: G.LN('pt_yorimitsu.1'),
      opts: [{ label: '道歉吧', v: 'sorry', lines: G.LN('pt_yorimitsu.2') },
        { label: '不必道歉，那是你們各自的戰爭', v: 'pride', lines: G.LN('pt_yorimitsu.3') }] }],
    done() { if (C('pt_yori') === 'sorry') { F().gourd = 1; G.UI.banner('酒吞的葫蘆', '頭目戰中每 90 秒，酒吞出手橫掃'); } else { F().doujigiri = 1; G.UI.banner('童子切覺醒', '源賴光對鬼族與頭目傷害 +25%'); } } });
  Q.add({ id: 'pt_takemi', ch: 4, title: '雷神的誓', desc: '建御雷說，雷原上有一隻小雷獸很怕他。', reward: { exp: 600, gold: 400 },
    need: () => joined('takemikazuchi') && !!F().boss_W_R04_07,
    steps: [{ t: 'cut', map: 'W_R04_05', lines: G.LN('pt_takemi.1') },
      /* r3.796.0：雷妖衝著小雷獸去（不是原地守點）；小雷獸會怕得發抖、被打到白閃；畫面上方顯示小雷獸安危與剩餘秒數（356 ritual 守護模式） */
      { t: 'fn', map: 'W_R04_05', at: 'center', text: '守住小雷獸 30 秒', run: (q, done) => { if (!G.QSTAGE) return done(); const me = q.steps.find(x => x.text === '守住小雷獸 30 秒'), intro = me && me.lines ? (typeof me.lines === 'function' ? me.lines() : me.lines) : null, c = (SC.def.nodes || {}).center || [836, 600], p = (SC.snap && SC.snap(c[0] - 260, c[1] + 40, 'walk', 200)) || [c[0] - 260, c[1] + 40];
        G.QSTAGE.ritual({ map: 'W_R04_05', p, intro, pet: { type: 'muraiju', k: 0.2 }, guard: 1, dur: 30, hitDmg: 5, foes: ['naruikazuchi', 'enemy_raiju'], maxN: 4, every: 360, elite: false, sigil: 'fx_sigil_raiden', sigK: 0.45, sigA: 0.45, tint: '170,210,255', cam: 0.8, aura: false, shards: false, inflow: false, marks: [], fin: 'calm',
          sfx: ['b_gd_eqfx', 'fx_thunder_hit', '200,220,255', 0.8], title: '守住小雷獸', sub: '雷妖要搶牠身上的雷', barLabel: '小雷獸', failTitle: '小雷獸被抓走了', doneTitle: '雷妖散了', voice: 'takemikazuchi',
          lines: { start: { who: 'takemikazuchi', text: '……別讓牠們碰到那孩子。' }, hit: { who: 'takemikazuchi', text: '那孩子在發抖……快！' }, near: '雷妖撲向小雷獸了！' } }, done); } },
      { t: 'cut', map: 'W_R04_05', lines: G.LN('pt_takemi.2') }],
    done() { F().raiPet = 1; G.UI.banner('守住了小雷獸', '牠留在建御雷身邊'); } });   /* r3.459.0：小雷獸的支援效果全部拿掉（落雷、建御雷 +30%） */
  Q.add({ id: 'pt_enno', ch: 6, title: '前鬼與後鬼', desc: '役小角的前鬼和後鬼吵架離家出走了。', reward: { exp: 600, gold: 400 },
    need: () => joined('enno') && !!F().ch6,
    steps: [{ t: 'cut', map: 'W_R06_02', lines: G.LN('pt_enno.1') },
      { t: 'fn', map: 'W_R06_02', text: '在雪中石橋打醒前鬼與後鬼', run: (q, done) => fight('mb_izumo3', 'W_R06_02', { hp: 0.8, sub: '離家出走的式鬼' }, () => G.DLG.start(G.LN('pt_enno.2'), done)) }],
    done() { F().ennoHeart = 1; G.UI.banner('前鬼與後鬼', '役小角傷害 +15%'); } });

  /* ================= 效果 ================= */
  /* 傷害：賴光／建御雷／役小角 */
  const dm0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { const P = opt && opt.party; if (P && typeof P === 'object') {
      if (P.id === 'yorimitsu' && F().doujigiri && e && (e.boss || e.bb || /oni|shuten|ibaraki/.test(e.type || e.actor || ''))) mult *= 1.25;
      if (P.id === 'enno' && F().ennoHeart) mult *= 1.15; }
    return dm0.call(this, e, mult, big, fc, opt); };
  /* 八艘跳：閃身／瞬步後 1 秒內免冷卻再接 2 次 */
  let hs = { n: 0, t: 0, last: null };
  function hassoStep() { if (!F().hasso) return; const a = H.act, lb = H.lastBody;
    if (a && (a.kind === 'dodge' || a.kind === 'dash') && a !== hs.last) { hs.last = a; if (G.t - hs.t > 60) hs.n = 0; hs.t = G.t; if (hs.n < 2) { hs.n++; if (lb) H.cd['m:' + lb] = 0; } else if (hs.n === 2) { hs.n = 3; } } }
  /* 八雲斬、酒吞的葫蘆、小雷獸 */
  const HH = () => G.HERO_H || 90, ring = (x, y, col) => { if (G.VX && G.VX.ring) G.VX.ring({ x, y, r1: 1.6, life: 20, col }); };
  function hitAll(k, col) { for (const e of G.E) { if (e.st === 'dead' || e.ally) continue; if (e.boss || e.bb) { const d = Math.round(e.hpMax * k); e.hp = Math.max(1, e.hp - d); e.flash = 8; G.NUMS.push({ x: e.x, y: e.y - HH() * 1.2, v: d, t: 0 }); } else G.damageOni(e, 2, true, false, { rune: 1 }); ring(e.x, e.y, col); } }
  let pet = 0, gd = 0, rp = null;
  const SHUTEN = { name: '酒吞童子', pid: 'shuten', anim: 'b_shuten', idle: 'shuten_idle_right3q', walk: 'shuten_walk_right3q', atk: ['shuten_combo_right3q', 'shuten_slam_right3q'], hk: 1.2, nat: 1, say: '喝了我的酒，就得讓我砍一刀！' };
  const RAIJU = { name: '小雷獸', anim: 'x2_pt', idle: 'rai_pup_idle', walk: 'rai_pup_run', atk: ['rai_pup_peek'], hk: 0.4, nat: 1 };   /* r3.231.0：改用小雷獸自己的圖（原本是雷獸王縮小） */
  const slashes = u => { if (!G.VX || !G.VX.custom) return; for (let i = 0; i < 8; i++) G.VX.custom((o, c) => { const q = (o.t - o.d) / 10; if (q < 0 || q > 1) return; const k = HH() * SC.depth(u.y), a = -1.2 + i * 0.37, L = k * 1.6, cx = u.x, cy = u.y - k * 0.6;
      c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(210,235,255,' + (1 - q) + ')'; c.lineWidth = Math.max(2, k * 0.06 * (1 - q)); c.beginPath(); c.moveTo(cx - Math.cos(a) * L, cy - Math.sin(a) * L); c.lineTo(cx + Math.cos(a) * L * (0.3 + q * 0.7), cy + Math.sin(a) * L * (0.3 + q * 0.7)); c.stroke(); c.restore(); }, 12 + i * 8, 'o', { d: i * 8 }); };   /* r3.143.0：八雲斬刀光 */
  function fxStep() { const enc = B.enc;
    if (F().yakumo && enc && !enc.done && !enc._yk) { const u = enc.units[0]; if (u && u.hp < u.hpMax * 0.5) { enc._yk = 1; G.UI.banner('八雲斬', '八道斬擊劈開了雲'); slashes(u); let i = 0; const go = () => { if (i++ >= 8) return; hitAll(0.01, '200,230,255'); SC.shake = 5; later(8, go); }; go(); } }
    if (F().gourd && inParty('yorimitsu') && enc && !enc.done) { if (++gd >= 5400) { gd = 0; if (G.ALLY && G.ALLY.cameo) G.ALLY.cameo(SHUTEN, { onHit: () => { hitAll(0.03, '255,140,90'); SC.shake = 7; } }); else { G.UI.toast('酒吞：「喝了我的酒，就得讓我砍一刀！」'); hitAll(0.03, '255,140,90'); SC.shake = 7; } } } else gd = Math.min(gd, 4800);
    /* r3.293.5：小雷獸改成「叫出來才出現」：平常不跟在身邊；戰鬥中每 8 秒從旁邊衝出來，撲向最近的敵人落一道雷，打完就走 */
    if (rp && G.ALLY && G.ALLY.cam && G.ALLY.cam.includes(rp) && rp.pet) { rp.out = 1; rp = null; }   /* 舊存檔：原本跟在身邊的那隻收回去 */
    if (false && F().raiPet && G.t % 120 === 0 && G.ANIM && !G.ANIM.get('b_raiju') && !(G.ANIM.wait && G.ANIM.wait.b_raiju)) G.ANIM.load('b_raiju').catch(() => {});   /* 落雷圖先備好 */
    if (false && F().raiPet && G.mode === 'play' && !SC.trans && !(G.DLG && G.DLG.active()) && ++pet >= 480) { let b = null, bd = 420; for (const e of G.E) { if (e.st === 'dead' || e.hp <= 0 || e.ally || e.train) continue; const d = Math.hypot(e.x - H.x, e.y - H.y); if (d < bd) { bd = d; b = e; } }
      if (b) { pet = 0; const hit = (o, e) => { e = e || b; if (!e || e.st === 'dead') return; G.damageOni(e, 1.2, false, false, { rune: 1 }); ring(e.x, e.y, '170,210,255'); SC.shake = Math.max(SC.shake || 0, 3); if (G.VX && G.VX.spr) G.VX.spr({ u: 'b_raiju', n: 'raijuo_bolt', x: e.x, y: e.y, z: 0, w: 1.2, add: 1, life: 16 }); };
        if (G.ALLY && G.ALLY.cameo) { rp = G.ALLY.cameo(RAIJU, { onHit: hit }); if (rp) { const sd = b.x > H.x ? -1 : 1, q = (SC.snap && SC.snap(H.x + sd * HH() * 1.6, H.y + 14, 'walk', 200)) || [H.x + sd * HH() * 1.6, H.y + 14]; rp.x = q[0]; rp.y = q[1]; rp.t = 0; } }   /* 從主角身後衝出去，看得到牠跑到敵人身邊再落雷 */
        else hit(null, b); } else pet = Math.min(pet, 470); } }

  /* ================= 夥伴同行副本對話 ================= */
  const TALK = {
    D_FUJI: { who: 'yorimitsu', enter: G.LN('151_side1.13'),
      start: G.LN('151_side1.14'), half: '源義經：「賴光公，你也覺得我傻吧！」', end: G.LN('151_side1.15') },
    D_SKY: { who: 'takemikazuchi', enter: G.LN('151_side1.16'),
      start: G.LN('151_side1.17'), half: '須佐之男：「建御雷！你的雷變軟了！」', end: G.LN('151_side1.18') },
    D_IZUMO: { who: 'enno', enter: G.LN('151_side1.19'),
      start: G.LN('151_side1.20'), half: '安倍晴明：「役小角，你的腳步還是那麼吵。」', end: G.LN('151_side1.21') },
    D_EZO: { who: 'enno', enter: G.LN('151_side1.22'),
      start: G.LN('151_side1.23'), half: '爐火女神：「人類，你們為什麼這麼拚命？」', end: G.LN('151_side1.24') } };
  const BOSSMAP = { yoshitsune: 'D_FUJI', susanoo: 'D_SKY', seimei: 'D_IZUMO', ezo: 'D_EZO' }, said = {};
  const pairs = { D_IZUMO: 'yorimitsu' };   // 出雲另一位相關夥伴：賴光（當年與晴明一起討伐酒吞）
  const PAIR = G.LN('151_side1.25');
  const en0 = G.STORY.onEnter; G.STORY.onEnter = function (id) { en0.apply(this, arguments); const k = /^(D_[A-Z]+)_01$/.exec(id || ''); if (!k) return; const t = TALK[k[1]]; if (!t || !inParty(t.who) || said[id]) return;
    G.QST.solo('dgn:' + id, { pr: 1, alive: () => inParty(t.who), go: end => { said[id] = 1; const L = t.enter.slice(); if (pairs[k[1]] && inParty(pairs[k[1]])) L.push(...PAIR); G.DLG.start(L, end); } }); };
  if (B.start) { const bs0 = B.start; B.start = function (id) { const enc = bs0.apply(this, arguments); const k = BOSSMAP[id], t = k && TALK[k];
    if (enc && t && inParty(t.who) && SC.id && SC.id.startsWith(k)) { enc._pt = t; later(60, () => { if (B.enc === enc && !G.DLG.active()) G.DLG.start(t.start.slice()); }); } return enc; }; }
  const oe0 = B.onEnd; B.onEnd = function (enc) { if (oe0) oe0.apply(this, arguments); const t = enc && enc._pt; if (t && !enc._spar) later(200, () => { if (!G.DLG.active()) G.DLG.start(t.end.slice()); }); };
  function ptStep() { const enc = B.enc; if (!enc || enc.done || !enc._pt || enc._ph) return; const u = enc.units[0]; if (u && u.hp < u.hpMax * 0.5) { enc._ph = 1; G.UI.toast(enc._pt.half); } }

  const ls0 = G.lootStep; G.lootStep = function () { ls0.apply(this, arguments); if (FT) ftStep(); hassoStep(); fxStep(); ptStep(); };
  /* r3.141.0：最後一隻式神＝紙鶴，飄在任務點上 */
  { const df0 = G.drawFx; G.drawFx = function () { const r = df0.apply(this, arguments);
      try { const VX = G.VX; if (VX && VX.draw2 && SC.id === 'Q_kyoto_night') for (const m of G.QST.marks) if (m.label === '最後一隻式神' && !m.dead && m.x > -999) VX.draw2(G.ctx, 'shiki_crane', Math.floor(G.t / 6) % 4, m.x, m.y - 70 + Math.sin(G.t / 20) * 6, 1.1, { flip: G.H.x < m.x }); } catch (e) {}
      return r; }; }
})();
} catch (e) { console.error('151_side1 原153段', e); }
}));
