/* ============================================================
 * 檔名    : 324_stfx2.js
 * Version : r3.641.0  (2026-12-10)　記憶體：8GB 以上顯示卡圖片上限 320→450MB；8GB 以下／讀不到（iPhone）敵人與 NPC 圖集解碼後縮半尺寸；設定頁可切換並顯示用量；狀態特效原圖不再上傳
 * 舊版    : r3.640.0  (2026-12-10)　狀態特效：零件合成一張圖集、一般／發光分兩批畫；完整特效只給畫面內最近 4 隻（頭目除外），其餘只畫頭上圖示，畫面外不畫
 * 舊版    : r3.639.0  (2026-12-10)　效能：戰鬥共用圖集與圖示／狀態圖集進地圖先載並常駐；預警層、地面層只裁有畫範圍上傳；霧帶每 3 格重畫
 * 舊版    : r3.638.0  (2026-12-10)　增益列：減益最多 5、增益最多 4（剩餘時間短的優先），超過隱藏；浮窗可拖動／滾輪捲動，排序：減益→短時增益→茶點道具
 * 舊版    : r3.637.0  (2026-12-10)　主角增益／減益圖示：名字右邊一排換新圖（S4～S6），剩 2 秒閃爍；新增主角減益（詛咒、束縛、被咬住、魅惑、緩速、定身）；點血條浮窗加圖示、減益排最前
 * 舊版    : r3.636.0  (2026-12-10)　增益改分來源計時、總和生效（上限 100）；燃燒 0.35／層、冰霜每層緩速 15%、感電受雷傷 +15%、流血每秒 0.36；頭目破韌改破防（硬直 0.5 秒、4 秒防禦歸零＋受傷 +30%）；刪追蹤會心
 * 內容    : ・開關 G.STFX_V2（預設 true；設 false 退回舊版。true 時 88／172／197 的舊狀態畫法停用）。
 *           ・冰凍：每隻敵人用種子組冰殼（底座＋側牆＋主塊＋頂蓋＋冰刺＋氣泡＋高光＋冷霧），由下往上結冰 0.25 秒；
 *             最後 0.4 秒長裂紋；解凍碎裂＝碎塊飛散＋粉末＋冰環＋殘冰。頭目只結下半身。
 *           ・冰霜 1～2 層：腳下霜草＋霜花；燃燒：火苗依層數 1／2／3 階＋火星；感電：間歇電弧＋電光；
 *           ・暈眩：頭上三道墨圈旋轉＋墨點；流血：滴血＋地面血漬；破甲：剛中招甲片爆開。
 *           ・頭上圖示列（S3）取代「緩速」大字；頭目不畫（頭目用血條下方文字）。
 * 依賴    : 88_rune（e.st2）、03_actors（e.stun、e.bleed）、15_skill（e.db）、197_slow（緩速）、26_boss（isBossLike）。
 * ============================================================ */
(function () {
  'use strict';
  if (G.STFX_V2 === undefined) G.STFX_V2 = true;   /* 設 false 可退回舊版 */
  const R = {"I1_2":[0,0,138,256],"I1_3":[140,0,240,256],"I1_6":[382,0,148,256],"I1_7":[532,0,199,256],"I1_8":[733,0,226,256],"I1_9":[961,0,158,256],"I2_1":[1121,0,249,256],"I2_4":[1372,0,189,256],"I3_1":[1563,0,244,256],"I3_2":[1809,0,209,256],"I3_8":[0,258,110,256],"S1_1":[112,258,168,256],"S1_2":[282,258,182,256],"S1_3":[466,258,186,256],"S1_4":[654,258,240,256],"S2_3":[896,258,224,256],"S2_5":[1122,258,142,256],"S1_9":[1266,258,256,254],"I2_9":[1524,258,204,247],"I2_8":[1730,258,230,246],"S2_2":[0,516,256,246],"S2_8":[258,516,256,244],"I3_3":[516,516,256,243],"S2_4":[774,516,256,243],"I2_2":[1032,516,256,238],"S2_9":[1290,516,256,234],"S2_7":[1548,516,256,232],"S1_8":[0,764,256,230],"I2_3":[258,764,256,225],"S1_5":[516,764,256,215],"S2_1":[774,764,256,205],"S2_6":[1032,764,256,193],"I3_6":[1290,764,256,192],"I1_5":[1548,764,256,176],"I1_4":[0,996,256,173],"I3_4":[258,996,256,173],"S1_7":[516,996,256,163],"I2_7":[774,996,256,159],"S1_6":[1032,996,256,156],"I3_7":[1290,996,256,150],"I1_1":[1548,996,256,134],"I3_5":[0,1171,256,133],"I2_6":[258,1171,256,125],"I3_9":[516,1171,256,102],"S3_1":[774,1171,96,96],"S3_2":[872,1171,95,96],"S3_3":[969,1171,95,96],"S3_4":[1066,1171,95,96],"S3_5":[1163,1171,95,96],"S3_6":[1260,1171,95,96],"S3_7":[1357,1171,95,96],"S3_8":[1454,1171,95,96],"S3_9":[1551,1171,95,96],"S4_1":[1648,1171,96,96],"S4_2":[1746,1171,96,96],"S4_3":[1844,1171,96,96],"S4_4":[1942,1171,96,96],"S4_5":[0,1306,96,96],"S4_6":[98,1306,96,96],"S4_7":[196,1306,96,96],"S4_8":[294,1306,96,96],"S4_9":[392,1306,96,96],"S5_1":[490,1306,96,96],"S5_2":[588,1306,96,96],"S5_3":[686,1306,96,96],"S5_4":[784,1306,96,96],"S5_5":[882,1306,96,96],"S5_6":[980,1306,96,96],"S5_7":[1078,1306,96,96],"S5_8":[1176,1306,96,96],"S5_9":[1274,1306,96,96],"S6_1":[1372,1306,96,96],"S6_2":[1470,1306,96,96],"S6_3":[1568,1306,96,96],"S6_4":[1666,1306,96,96],"S6_5":[1764,1306,96,96],"S6_6":[1862,1306,95,96],"S6_7":[0,1404,95,96],"S6_8":[97,1404,95,96],"S6_9":[194,1404,95,96],"I2_5":[291,1404,256,70]};
  const HH = () => G.HERO_H, S = y => G.SC.depth(y), hgt = e => HH() * (e.ratio || 1) * S(e.y);
  const isB = e => !!(G.BOSS && G.BOSS.isBossLike && G.BOSS.isBossLike(e));
  let IMG = null, RDY = false; const img = () => { if (!IMG) { IMG = new Image(); IMG.onload = () => { const fin = () => { RDY = true; IMG.__k = 'sx_st2'; try { preBake(); } catch (x) {} if (ATL && G.GLR && G.GLR.warm) G.GLR.warm(ATL); };   /* r3.641.0：原圖只拿來做圖集，不再上傳顯示卡（省 17MB）；改預先上傳圖集 */ if (IMG.decode) IMG.decode().then(fin, fin); else fin(); }; IMG.src = 'a/p/sx_st2.webp?v=' + G.VER; } return RDY && IMG.naturalWidth ? IMG : null; };
  (function kick() { if (G.mode === 'play') { setTimeout(img, 2000); return; } setTimeout(kick, 500); })();   /* r3.639.0：進遊戲後先載、解碼完預先上傳（原本第一次中狀態才載） */
  const ON = () => !!G.STFX_V2 && !!img();
  /* 上色：灰階零件 × 顏色（保留明暗），快取成小畫布 */
  /* r3.640.0：上色零件改成合成一張圖集（原本每個零件＋顏色各一張小畫布＝各一張貼圖，WebGL 一直換圖，8 隻中狀態時每格約 40 次繪製） */
  const AW = 2048, PAD = 2, TC = {}; let ATL = null, AG = null, ax0 = 0, ay0 = 0, rowH = 0;
  function grow(need) { const H = Math.ceil(need / 256) * 256; if (ATL && ATL.height >= H) return true; if (H > 4096) return false;
    const c = document.createElement('canvas'); c.width = AW; c.height = H; const g = c.getContext('2d'); if (ATL) g.drawImage(ATL, 0, 0); c.__k = 'sx_st2'; ATL = c; AG = g; return true; }
  function tint(k, col) { const id = k + col, hit = TC[id]; if (hit !== undefined) return hit; const im = img(), r = R[k]; if (!im || !r) return null;
    const w = r[2], h = r[3]; if (ax0 + w + PAD > AW) { ax0 = 0; ay0 += rowH + PAD; rowH = 0; } if (!grow(ay0 + h + PAD)) return (TC[id] = null);
    const x = ax0, y = ay0, g = AG; ax0 += w + PAD; rowH = Math.max(rowH, h);
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.drawImage(im, r[0], r[1], w, h, x, y, w, h);
    if (col) { g.globalCompositeOperation = 'multiply'; g.fillStyle = col; g.fillRect(x, y, w, h); g.globalCompositeOperation = 'destination-in'; g.drawImage(im, r[0], r[1], w, h, x, y, w, h); }
    g.restore(); return (TC[id] = { x, y, w, h }); }
  /* 常用組合在圖片載好時一次做好（之後才加的會讓整張重傳一次） */
  const PRE = 'S3_1#8fd0ff S3_2#ff9a8a S3_3#ffd36a S3_4#e0c49a S3_5#ff6a7a S3_6#ffab5a S3_7#bfe6ff S3_8#d4b8ff S3_9#d8d2e6 S3_1#ffb3b3 S6_6#ffb3b3 S6_7#ffb3b3 S6_8#ffb3b3 S6_9#ffb3b3 ' +
    'I1_1#bfe6ff I1_2#bfe6ff I1_3#bfe6ff I1_2#8fcdf5 I1_4#8fcdf5 I1_5#8fcdf5 I1_6#8fcdf5 I1_7#8fcdf5 I1_8#8fcdf5 I2_1#dff3ff I2_2#bfe6ff I2_3#ffffff I2_3#e8f7ff I2_4#ffffff I2_5#bfe6ff I2_6#bfe6ff I2_7#bfe6ff I2_8#e8f7ff ' +
    'I3_1#bfe6ff I3_2#bfe6ff I3_3#bfe6ff I3_4#bfe6ff I3_5#bfe6ff I3_6#e6f6ff I3_7#bfe6ff I3_8#bfe6ff I3_9#bfe6ff ' +
    'S1_1#ff9a3a S1_2#ff9a3a S1_3#ff9a3a S1_1#ffcf6a S1_4#ffcf6a S1_5#ffcf6a S1_6#c6a8ff S1_6#9fe0ff S1_7#c6a8ff S1_7#9fe0ff S1_8#9fe0ff S1_9#c6a8ff ' +
    'S2_1#2a2633 S2_3#2a2633 S2_5#b0182c S2_6#b0182c S2_7#cdb89a S2_8#cdb89a S2_9#d8c8b0 I3_4#b8a68a';
  function preBake() { const L = PRE.split(' ').map(t => { const [k, c] = t.split('#'); return [k, c ? '#' + c : '']; }); for (const k in R) if (/^S[3-6]_/.test(k)) L.push([k, '']);
    L.sort((a, b) => (R[b[0]] ? R[b[0]][3] : 0) - (R[a[0]] ? R[a[0]][3] : 0)); for (const [k, c] of L) tint(k, c); }   /* 由高到矮排，圖集較矮（約 2048×1792） */
  /* 畫零件：w＝寬（像素）；ax/ay 錨點（0～1）；o: a, rot, fx(水平翻), add, col, sy(縱向縮)
   *  r3.640.0：狀態特效畫的時候先排隊，最後一般疊色一批、發光一批（原本兩種交錯，WebGL 每換一次就多一次繪製） */
  const QN = [], QA = []; let DEF = 0, CLIP = 0;
  function P(k, x, y, w, o) { o = o || {}; const t = tint(k, o.col || ''); if (!t) return; const ctx = G.ctx, h = w * t.h / t.w * (o.sy || 1), a = Math.max(0, Math.min(1, o.a == null ? 1 : o.a)); if (a <= 0) return;
    ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); if (o.fx) ctx.scale(-1, 1);
    const dx = -w * (o.ax == null ? 0.5 : o.ax), dy = -h * (o.ay == null ? 0.5 : o.ay);
    if (DEF && !CLIP) { (o.add ? QA : QN).push([ctx.getTransform(), a, t, dx, dy, w, h]); ctx.restore(); return; }
    ctx.globalAlpha = a; if (o.add) ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(ATL, t.x, t.y, t.w, t.h, dx, dy, w, h); ctx.restore(); }
  function qFlush() { if (!QN.length && !QA.length) return; const ctx = G.ctx; ctx.save();
    for (const [Q, op] of [[QN, 'source-over'], [QA, 'lighter']]) { ctx.globalCompositeOperation = op; for (const q of Q) { ctx.setTransform(q[0]); ctx.globalAlpha = q[1]; const t = q[2]; ctx.drawImage(ATL, t.x, t.y, t.w, t.h, q[3], q[4], q[5], q[6]); } Q.length = 0; }
    ctx.restore(); }
  const rnd = s => { s = Math.sin(s * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const ICE = '#bfe6ff', ICE2 = '#8fcdf5', FIRE = '#ff9a3a', FIRE2 = '#ffcf6a', VOLT = '#c6a8ff', VOLT2 = '#9fe0ff', INK = '#2a2633', BLD = '#b0182c';

  /* ---------- 粒子 ---------- */
  const PL = [];
  function pt(k, x, y, w, o) { if (PL.length > 160) return; PL.push(Object.assign({ k, x, y, w, vx: 0, vy: 0, g: 0, rot: 0, vr: 0, t: 0, life: 30, a0: 1, gw: 0, fin: 0 }, o)); }
  function drawPL() { for (let i = PL.length - 1; i >= 0; i--) { const p = PL[i]; p.t++; if (p.t > p.life) { PL.splice(i, 1); continue; }
      p.vy += p.g; p.x += p.vx; p.y += p.vy; p.rot += p.vr; if (p.gy != null && p.y > p.gy) { p.y = p.gy; p.vy *= -0.25; p.vx *= 0.6; p.vr *= 0.5; }
      const q = p.t / p.life, a = p.a0 * (p.fin && q < p.fin ? q / p.fin : 1) * (q > 0.6 ? (1 - q) / 0.4 : 1);
      P(p.k, p.x, p.y, p.w * (1 + p.gw * q), { a, rot: p.rot, col: p.col, add: p.add, fx: p.fx, sy: p.sy, ay: p.ay }); } }

  /* ---------- 冰凍：組裝 ---------- */
  function iceBuild(sd) { const r = i => rnd(sd * 7.3 + i);   /* 每隻敵人固定組合 */
    return { main: r(1) < 0.5 ? 'I1_3' : 'I1_2', cap: r(2) < 0.5 ? 'I1_4' : 'I1_5', capFx: r(3) < 0.5, capOff: (r(4) - 0.5) * 0.25,
      walls: 2 + (r(5) * 3 | 0), spk: [['I1_6', 'I1_7', 'I1_8'][r(6) * 3 | 0], ['I1_6', 'I1_7', 'I1_8'][r(7) * 3 | 0]], spkS: r(8) < 0.5 ? -1 : 1,
      bub: r(9), hi: r(10) }; }
  function drawIce(e, m, s, h) { const B = m.ib || (m.ib = iceBuild(m.sd + (e.id || 0))), boss = isB(e), el = G.t - m.fz, g = Math.min(1, el / 15), w = h * 0.62, x = e.x, y = e.y;
    const top = y - h * (boss ? 0.55 : 1.08), crack = s.frz < 24 ? 1 - s.frz / 24 : 0, ctx = G.ctx;
    /* 地面：霜草＋冷霧（不受結冰遮罩） */
    P('I2_6', x, y + h * 0.02, w * 2.0, { a: 0.55 * g, col: ICE, sy: 0.45 });
    P('I1_1', x, y + h * 0.04, w * 1.45, { a: 0.9 * g, col: ICE, ay: 0.62 });
    const clp = g < 1; if (clp) { qFlush(); ctx.save(); ctx.beginPath(); ctx.rect(x - w * 2, y + h * 0.1 - (y + h * 0.1 - top + h * 0.15) * g, w * 4, h * 2); ctx.clip(); CLIP = 1; }   /* 由下往上長（r3.640.0：長完就不再裁切，裁切中 WebGL 會退回 2D） */
    const sh = boss ? 0.55 : 1;
    if (!boss) P(B.cap, x + w * B.capOff * 0.3, top + h * 0.27, w * 1.16, { a: 0.9, col: ICE2, fx: B.capFx, ay: 0.62 });   /* 圓頂：先畫在後面，下緣被冰殼蓋住接起來；跟側牆同色 */
    for (let i = 0; i < B.walls; i++) { const side = i % 2 ? 1 : -1, k = 0.85 + rnd(B.bub * 9 + i) * 0.3, off = (0.32 + 0.1 * (i >> 1)) * side;
      P('I1_2', x + w * off, y + h * 0.03, w * 0.5 * k, { a: 0.92, col: ICE2, fx: side > 0, ay: 1, sy: sh * (h * (0.78 + 0.2 * k)) / (w * 0.5 * k * 1.855) }); }
    P(B.main, x, y + h * 0.03, w * 1.1, { a: 0.66, col: ICE, ay: 1, sy: sh * (h * 1.08) / (w * 1.15 * (R[B.main][3] / R[B.main][2])) });
    
    P(B.spk[0], x + w * 0.55 * B.spkS, y + h * 0.04, w * 0.42, { a: 0.9, col: ICE2, ay: 1, fx: B.spkS < 0 });
    P(B.spk[1], x - w * 0.5 * B.spkS, y + h * 0.04, w * 0.34, { a: 0.85, col: ICE2, ay: 1, fx: B.spkS > 0 });
    P('I2_2', x + w * (B.bub - 0.5) * 0.4, y - h * sh * 0.45, w * 0.55, { a: 0.55, col: ICE });
    if (clp) { ctx.restore(); CLIP = 0; }
    if (g >= 1) { const tw = (G.t + m.sd) % 70; if (tw < 16) P('I2_8', x + w * (B.hi - 0.5) * 0.7, top + h * 0.2 + h * 0.3 * B.bub, w * 0.4 * Math.sin(tw / 16 * Math.PI), { a: 0.95, add: 1, col: '#e8f7ff' });
      P('I2_1', x - w * 0.18, y - h * sh * 0.55, w * 0.5, { a: 0.35 + 0.15 * Math.sin(G.t * 0.07 + m.sd), add: 1, col: '#dff3ff' }); }
    if (G.t % 9 === 0) pt('I2_7', x + (rnd(G.t) - 0.5) * w, y, w * 0.7, { vy: -0.15, vx: (rnd(G.t + 1) - 0.5) * 0.4, life: 50, a0: 0.35, gw: 0.6, col: ICE, fin: 0.3, sy: 0.6 });
    if (crack > 0) { P('I2_3', x, y - h * sh * 0.5, w * 1.15, { a: Math.min(1, crack * 2.2), col: '#ffffff' }); P('I2_3', x, y - h * sh * 0.5, w * 1.15, { a: Math.min(0.8, crack * 1.6), col: '#e8f7ff', add: 1 }); if (crack > 0.4) P('I2_4', x + w * 0.12, y - h * sh * 0.35, w * 0.7, { a: (crack - 0.4) * 1.6, col: '#ffffff', add: 1 }); } }
  function shatter(e, h, boss) { const w = h * 0.62, x = e.x, y = e.y, sh = boss ? 0.5 : 1;
    pt('I3_6', x, y - h * sh * 0.5, w * 1.2, { life: 14, gw: 0.8, add: 1, col: '#e6f6ff' });
    pt('I3_5', x, y + h * 0.02, w * 1.6, { life: 28, gw: 0.7, col: ICE, sy: 0.55 });
    pt('I3_4', x, y - h * sh * 0.5, w * 1.1, { life: 30, gw: 0.5, col: ICE, a0: 0.9 });
    for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.1 + 0.8 * rnd(G.t + i * 3)), sp = 3 + 4 * rnd(G.t + i * 5), big = i < 2;
      pt(big ? (i ? 'I3_2' : 'I3_1') : (i % 2 ? 'I3_3' : 'I3_7'), x + (rnd(i + G.t) - 0.5) * w * 0.6, y - h * sh * (0.3 + 0.5 * rnd(i * 7 + G.t)), w * (big ? 0.38 : 0.3),
        { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 0.35, vr: (rnd(i) - 0.5) * 0.4, life: 34 + (i * 3), gy: y + h * 0.03, col: ICE }); }
    for (let i = 0; i < 3; i++) pt('I3_8', x + (i - 1) * w * 0.3, y - h * sh * 0.4, w * 0.14, { vy: 1 + i, g: 0.3, life: 26, gy: y, col: ICE });
    pt('I3_9', x, y + h * 0.03, w * 1.1, { life: 90, col: ICE, a0: 0.9, ay: 0.7 }); }

  /* ---------- 其他狀態 ---------- */
  function drawBurn(e, h, n) { const w = h * 0.62, k = n >= 3 ? 'S1_3' : n >= 2 ? 'S1_2' : 'S1_1', fl = 1 + 0.08 * Math.sin(G.t * 0.5 + e.x);
    P(k, e.x, e.y + h * 0.03, w * [0, 0.55, 0.7, 0.88][n], { ay: 0.96, sy: fl, col: FIRE, a: 0.75 + 0.08 * n, add: 1 });   /* 層數＝火焰大小 */
    if (n >= 2) P('S1_1', e.x + w * (n >= 3 ? 0.3 : 0.26), e.y + h * 0.02, w * (n >= 3 ? 0.3 : 0.2), { ay: 1, sy: 2 - fl, col: FIRE2, a: 0.8, add: 1, fx: 1 });
    if (G.t % [0, 9, 6, 4][n] === 0) pt(G.t % 2 ? 'S1_4' : 'S1_5', e.x + (rnd(G.t + e.x) - 0.5) * w * 0.8, e.y - h * (0.2 + 0.5 * rnd(G.t)), w * 0.35, { vy: -1.1, vx: (rnd(G.t * 3) - 0.5) * 0.6, life: 30, add: 1, col: FIRE2, a0: 0.9 }); }
  function drawShock(e, m, h) { const w = h * 0.62, c = (G.t + m.sd) % 16;   /* 間歇：22 格閃 6 格 */
    if (c < 6) { const k = (((G.t + m.sd) / 16) | 0) % 2 ? 'S1_6' : 'S1_7', a = c < 2 ? 1 : 1 - (c - 2) / 4;
      P(k, e.x, e.y - h * 0.5, w * 1.15, { rot: (rnd(m.sd + G.t / 16 | 0) - 0.5) * 1.2, col: c % 2 ? VOLT : VOLT2, add: 1, a });
      P('S1_9', e.x, e.y - h * 0.5, w * 1.1, { col: VOLT, add: 1, a: 0.45 * a }); if (c === 0) P('S1_8', e.x + (rnd(G.t) - 0.5) * w, e.y - h * (0.3 + 0.5 * rnd(G.t + 2)), w * 0.6, { col: VOLT2, add: 1 }); } }
  function drawStun(e, m, h) { const w = h * 0.62, cy = e.y - h * 1.13, rx = w * 0.7, fade = Math.min(1, e.stun / 12);
    for (let i = 0; i < 3; i++) { const a = G.t * 0.07 + i * 2.094;
      G.ctx.save(); G.ctx.translate(e.x, cy); G.ctx.scale(1, 0.38); P('S2_1', Math.cos(a) * rx * 0.12, Math.sin(a) * rx * 0.12, rx * 1.25, { rot: a, col: INK, a: 0.55 * fade }); G.ctx.restore(); }
    for (let i = 0; i < 3; i++) { const a = -G.t * 0.09 + i * 2.094; P('S2_3', e.x + Math.cos(a) * rx * 0.95, cy + Math.sin(a) * rx * 0.33, w * 0.13, { col: INK, a: 0.65 * fade }); } }
  function drawBleed(e, m, h) { const w = h * 0.62; if ((G.t + m.sd) % 18 === 0) { const x = e.x + (rnd(G.t + e.x) - 0.5) * w * 0.6, y = e.y - h * (0.35 + 0.3 * rnd(G.t));
      pt('S2_5', x, y, w * 0.17, { vy: 0.6, g: 0.25, life: 28, gy: e.y + h * 0.02, col: BLD, a0: 0.95 }); pt('S2_6', x, e.y + h * 0.03, w * 0.5, { life: 70, col: BLD, a0: 0.75, sy: 0.4, fin: 0.35 }); } }
  function armorPop(e, h, big) { const w = h * 0.62, y = e.y - h * 0.65, n = big ? 6 : 2, k = big ? 1.5 : 1;   /* big＝頭目破防：甲片更多、更大，加地面碎屑 */
    pt('S2_9', e.x, y, w * 0.42 * k, { life: big ? 24 : 16, gw: 0.4, col: '#d8c8b0' });
    for (let i = 0; i < n; i++) { const a = -Math.PI * (0.15 + 0.7 * (i + 0.5) / n), sp = 2.6 + (big ? 2 * rnd(G.t + i) : 0);
      pt(i % 2 ? 'S2_8' : 'S2_7', e.x, y, w * 0.26 * (big ? 1.2 : 1), { vx: Math.cos(a) * sp * (n === 2 ? 1 : 1.2), vy: Math.sin(a) * sp - 1, g: 0.32, vr: (i % 2 ? 0.18 : -0.18), life: 34 + (big ? 10 : 0), gy: e.y + h * 0.03, col: '#cdb89a' }); }
    if (big) pt('I3_4', e.x, e.y, w * 1.4, { life: 30, gw: 0.4, col: '#b8a68a', a0: 0.8, sy: 0.6 }); }
  /* 頭上圖示列（非頭目）：緩速、易傷、標記、破甲、流血、燃燒、冰霜、感電、暈眩 */
  const ICO = [['S3_1', '#8fd0ff', e => e.db && e.db.slow > 0 && ((e.db.slowT || 0) > 0 || (e.slowT || 0) > 0)], ['S3_2', '#ff9a8a', e => e.db && e.db.vuln > 0],
    ['S3_3', '#ffd36a', e => e.db && e.db.mark > 0 && (e.db.markT || 0) > 0], ['S3_4', '#e0c49a', e => e.st2 && e.st2.ha > 0], ['S3_5', '#ff6a7a', e => e.bleed > 0],
    ['S3_6', '#ffab5a', e => e.st2 && e.st2.bnT > 0], ['S3_7', '#bfe6ff', e => e.st2 && ((e.st2.fr > 0 && !(e.st2.frz > 0)) || (e.st2.frz > 0 && !(e._s2 && e._s2.full)))], ['S3_8', '#d4b8ff', e => e.st2 && e.st2.sk > 0], ['S3_9', '#d8d2e6', e => e.stun > 40 && e.stun < 1e8]];
  function icons(e, h) { const L = []; for (const c of ICO) if (c[2](e)) L.push(c); if (!L.length) return; const n = Math.min(4, L.length), sz = Math.max(16, HH() * S(e.y) * 0.26), y = e.y - h * 1.1 - sz * 0.6 - (e.stun > 40 ? h * 0.2 : 0);
    for (let i = 0; i < n; i++) P(L[i][0], e.x + (i - (n - 1) / 2) * sz * 1.05, y, sz, { col: L[i][1], a: 0.95 }); }

  /* r3.640.0：完整特效只給畫面內、離主角最近的 4 隻（頭目一律完整，不佔名額）；其餘只畫頭上圖示，畫面外不畫。名單有 2 成距離的黏性，避免兩隻輪流閃 */
  const NFULL = 4; G.STFX_NFULL = NFULL;
  const hasSt = e => { const s = e.st2; return !!(s && (s.frz > 0 || s.fr > 0 || s.bnT > 0 || s.sk > 0 || s.ha > 0)) || e.bleed > 0 || (e.stun > 40 && e.stun < 1e8); };
  function inView(e, h) { const SC = G.SC, V = SC.view(), c = SC.cam; return Math.abs(e.x - c.x) < V.vw / 2 + h && Math.abs(e.y - c.y) < V.vh / 2 + h * 1.5; }
  function pick() { const H = G.H, L = []; for (const e of G.E) { const m = e._s2; if (!m) continue; const was = m.full; m.full = 0; m.vis = 0;
      if (e.alpha === 0) continue; const h = hgt(e); if (!inView(e, h)) continue; m.vis = 1; if (e.st === 'dead' || !hasSt(e)) continue;
      if (isB(e)) { m.full = 1; continue; } const d = Math.hypot(e.x - H.x, (e.y - H.y) * 2) * (was ? 0.8 : 1); L.push([d, m]); }
    L.sort((a, b) => a[0] - b[0]); for (let i = 0; i < L.length && i < (G.STFX_NFULL || NFULL); i++) L[i][1].full = 1; }
  function draw() { if (!ON() || !G.E) return; for (const e of G.E) if (!e._s2) e._s2 = { fz: 0, sd: Math.random() * 60 | 0, ha: 0 }; pick(); DEF = 1;
    try { for (const e of G.E) { const s = e.st2, m = e._s2, dead = e.st === 'dead', h = hgt(e);
      if (e.alpha === 0) continue; const boss = isB(e), frz = !!(s && s.frz > 0) && !dead, full = !!m.full;
      if (frz) { if (!m.fz) m.fz = G.t || 1; if (full) drawIce(e, m, s, h); } else if (m.fz) { m.fz = 0; m.ib = null; if (m.vis) shatter(e, h, boss); }
      if (dead) continue;
      const ha0 = !!(s && s.ha > 0); if (!full) { if (ha0 && !m.ha && m.vis) armorPop(e, h); m.ha = ha0; if (m.vis && !boss) icons(e, h); continue; }
      if (!frz && s && s.fr > 0) { const n = Math.min(2, s.fr); P('I2_5', e.x, e.y + h * 0.03, h * 0.62 * (1.1 + 0.25 * n), { col: ICE, a: 0.45 + 0.2 * n, ay: 0.8 }); P('I2_6', e.x, e.y + h * 0.02, h * 0.62 * 1.4, { col: ICE, a: 0.2 + 0.12 * n, sy: 0.4 });
        if (G.t % 14 === 0) pt('I2_8', e.x + (rnd(G.t + e.x) - 0.5) * h * 0.5, e.y - h * rnd(G.t * 2) * 0.8, h * 0.1, { vy: 0.4, life: 30, add: 1, col: '#e8f7ff' }); }
      if (s && s.bnT > 0) drawBurn(e, h, Math.max(1, Math.min(3, s.bn || 1)));
      if (s && s.sk > 0 && !boss) drawShock(e, m, h);
      if (!frz && !boss && e.stun > 40 && e.stun < 1e8 && !(e._an && e._an.u > G.t) && !(s && s.sk > 0)) drawStun(e, m, h);
      if (e.bleed > 0) drawBleed(e, m, h);
      const ha = !!(s && s.ha > 0); if (ha && !m.ha) armorPop(e, h); m.ha = ha;
      if (!boss) icons(e, h); }
    drawPL(); } finally { DEF = 0; CLIP = 0; } qFlush(); }
  /* 冰凍時本體偏冰色 */
  const FF = ['', 'saturate(0.85) brightness(1.04) sepia(0.12) hue-rotate(170deg)', 'saturate(0.55) brightness(1.12) sepia(0.42) hue-rotate(165deg)'];   /* 冰霜 1／2 層：身體逐步偏冰色 */
  const d0 = G.drawOni; G.drawOni = function (e) { const s = e && e.st2; if (!(G.STFX_V2 && s && (s.frz > 0 || s.fr > 0) && e.st !== 'dead' && img() && e._s2 && e._s2.full)) return d0.apply(this, arguments);   /* r3.640.0：只有完整特效的那幾隻染冰色（每隻染色都會讓 WebGL 多切兩次） */
    const ctx = G.ctx; ctx.save(); try { ctx.filter = s.frz > 0 ? 'saturate(0.35) brightness(1.15) hue-rotate(-10deg)' : FF[Math.min(2, s.fr)]; } catch (x) {} let r; try { r = d0.apply(this, arguments); } finally { ctx.restore(); } return r; };
  const df0 = G.drawFx; G.drawFx = function () { const r = df0.apply(this, arguments); try { draw(); } catch (x) { console.warn('stfx2', x); } return r; };
  /* ---------- r3.637.0：主角增益／減益圖示列（取代 88 hud 的舊圖示與字章；位置不變：名字右邊） ---------- */
  const HD = {}; G.HDEB = { set(k, f) { HD[k] = Math.max(HD[k] || 0, G.t + f); }, left: k => Math.max(0, (HD[k] || 0) - G.t) };
  const BIC = [['atk', 'S4_1'], ['aspd', 'S4_2'], ['dr', 'S5_1'], ['armorP', 'S5_1'], ['armor', 'S4_5'], ['crit', 'S4_4'], ['nextCrit', 'S5_2'], ['critD', 'S5_3'], ['spd', 'S4_6'], ['mspd', 'S4_6'], ['ls', 'S4_7'], ['cdr', 'S5_4'], ['regen', 'S5_5'], ['exp', 'S5_6'], ['gold', 'S5_7']];
  const IIC = { revive: 'S5_8', undead: 'S5_9', atkdef: 'S6_1', drop: 'S6_2', jxp: 'S6_3', prof: 'S6_4', exp: 'S5_6', gold: 'S5_7' };
  const DIC = [['curse', 'S6_6', '詛咒', '受到的傷害提高'], ['bind', 'S6_7', '束縛', '被抓住，無法行動'], ['bite', 'S6_8', '被咬住', '連打掙脫'], ['charm', 'S6_9', '魅惑', '身體被拉向敵人'], ['slow', 'S3_1', '緩速', '移動速度減半'], ['stun', 'S3_9', '定身', '無法移動與出手']];
  function heroDeb() { const L = [], H = G.H; for (const [k, ic, n, d] of DIC) { let t = k === 'stun' ? ((H && H._stn > 0 && !G.HDEB.left('bite') && !G.HDEB.left('bind')) ? H._stn : 0) : G.HDEB.left(k); if (t > 0) L.push({ ic, t, n, d }); } return L; }
  function heroBuf(qi) { const B = G.BUFF, L = [], seen = {}; const push = (ic, t) => { if (seen[ic]) { seen[ic].t = Math.max(seen[ic].t, t); return; } L.push(seen[ic] = { ic, t }); };
    if (qi) push('S4_8', qi);
    if (B) for (const [k, ic] of BIC) { let t = 0; for (const q of (B.list ? B.list(k) : [])) if (!String(q.src || '').startsWith('tea:')) t = Math.max(t, q.t); if (t > 0) push(ic, t); }
    const I = G.ITEMS; if (I && I.buf) { const b = I.buf(); for (const e in b) if (b[e] && b[e].t > 0 && IIC[e]) push(IIC[e], b[e].t); }
    const d = G.RPG && G.RPG.d && G.RPG.d(), now = Date.now(); let tt = 0; if (d) for (const k in d.food || {}) { const f = d.food[k]; if (f && f[2] > now) tt = Math.max(tt, (f[2] - now) / 1000 * 60); } if (tt > 0) push('S6_5', tt);
    return L; }
  function icon(ic, x, y, sz, deb, t) { const ctx = G.ctx, bl = t < 120 && t > 0 ? 0.45 + 0.55 * (0.5 + 0.5 * Math.cos(G.t * 0.35)) : 1;   /* 剩 2 秒閃爍 */
    if (deb) { ctx.save(); ctx.globalAlpha = 0.85 * bl; ctx.fillStyle = 'rgba(28,10,16,.9)'; ctx.beginPath(); ctx.arc(x + sz / 2, y + sz / 2, sz * 0.47, 0, 6.283); ctx.fill(); ctx.restore(); }
    P(ic, x + sz / 2, y + sz / 2, sz, { a: bl, col: deb ? '#ffb3b3' : '' }); }
  function hud(qi, x, y) { if (!ON()) return false; const sz = 17, A = heroBuf(qi).sort((a, b) => a.t - b.t).slice(0, 4), D = heroDeb().slice(0, 5);   /* r3.638.0：減益最多 5、增益最多 4（剩餘時間短的優先），超過隱藏；點血條看全部 */
    for (const o of D) { icon(o.ic, x, y - 1, sz, 1, o.t); x += sz + 2; } if (D.length && A.length) x += 4; for (const o of A) { icon(o.ic, x, y - 1, sz, 0, o.t); x += sz + 2; } return true; }   /* 減益排前面 */
  G.STFX2 = { on: ON, draw, P, PL, armorPop: (e, big) => { if (ON() && e) armorPop(e, hgt(e), big); }, hud, heroDeb, icon, BIC, IIC };
  if (G.STFX_V2) img();
})();
