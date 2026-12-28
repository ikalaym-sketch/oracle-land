/* ==========================================================================
 * 檔案    : js/209_inkfx.js
 * 版本    : r3.860.0  (2026-12-29)　第 1 章新鏡頭（遠近自然縮放，走路、劇情、頭目戰同一套）；78 張地圖改好懂的名字，台詞、任務、天下爭霸據點一起改；章末由小雪帶你一起回神社、直接接後山封印檢查；披肩、古錢當場說
 * 舊版    : r3.837.0  (2026-12-24)　天下爭霸招式重做：普攻62種三段連段、招式283招16池三級變化、玩家電腦敵將同招；頭目不走劇情機關；每招自己的卡面
 * 舊版    : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
 * 舊版    : r3.832.0  (2026-12-23)　戰鬥成長改制（裝備點數、會心、修練、武技係數）；白丸護衛改頭目減傷；困難以上舊章節敵人跟上主角等級；傷害數字重新設計；圖鑑補齊外傳與守護之龍；四套舊外觀換 400px
 * 舊版    : r3.567.0  (2026-12-09)　打怪節奏④：小型事件加量且剩 2 隻就出下一波、單隻事件帶手下、精英機率提高、連擊給經驗加成
 * 舊版    : r3.562.0  (2026-12-08)　JS整理⑬：刪除 32 支檔裡宣告了卻沒人用的 59 個小函式
 * 說明    : 傷害數字「墨斬」與連擊。數字用手寫墨字圖（a/ui/ink_digits.webp），萬／億、會心、一閃、筆刷、墨爆用 a/ui/ink_fx.webp、ink_issen.webp。
 *           1. 一般：粗墨字砸下、站定後縮小；同一隻敵人 26 格內的傷害滾進同一個數字，每下再彈一次、越打越大。
 *           2. 會心：朱紅大字從 2.3 倍砸下，背後爆墨約 0.2 秒就散；「會心」印同時只出現一個。
 *           3. 一閃（普攻會心擊殺）：濃墨橫掃、白字砸下、斜斬劈開，約半秒結束；畫面反白一閃。
 *           4. 合計（多段招式打完）：各隻身上的數字吸過來，合成金色大字砸下、滾到定位再震一下；有會心擊殺時劈開。
 *           5. 位置：在敵人頭頂、血條上方；同時最多 4 個，最痛的最大，其餘縮小；避開左上血條、右上任務列、右下按鍵。
 *           6. 夥伴、合戰兵、大筒、流血＝小字，同時最多 5 個。
 *           7. 連擊：3 連起顯示在夥伴列下方；10／30／50／100／500 升段時大字砸一次，平常縮小；底線＝剩餘時間。
 *           ・畫的時機：場景畫完、介面之前（IK.late），所以不會被血條、刀光、霧蓋住。
 *           ・介面：G.INK.add（登記）、total（合計）、side（秘傳演出右側累計）、flash（反白）、expBonus（連擊經驗加成）、combo。
 *           ・受傷（主角、夥伴）、文字類維持 208。每個字合成一張小圖快取，載好素材後先做好，第一次出現不會卡。
 * 依賴    : 208_dmgnum（登記傷害、招式合計；受傷與文字的畫法）、03_actors（drawFx 呼叫）、04_ui（G.UI.draw）、49_party（PY.hud）
 * ========================================================================== */
(function () {
  'use strict';
  const DN = G.DNUM; if (!DN) return;
  const H = G.H, cl = (v, a, b) => v < a ? a : v > b ? b : v;
  const IK = G.INK = { on: true, keepT: 110, combo: { n: 0, t: -999, pop: -99, hi: 0, last: 0 } };
  let ATL = null; (function ld() { if (!G.ASSET || !G.ASSET.img) return setTimeout(ld, 100); G.ASSET.img('ink_digits', 'a/ui/ink_digits.webp').then(im => { ATL = im; }).catch(() => {}); })();
  /* r3.326.0：水墨素材圖集（GPT 交件 9 組：爆散、橫刷、彎弧、淡墨煙、墨點／碎墨、刀光、碎片、毛筆字、細筆數字、朱印框） */
  const FR = {"burst_a":[0,0,230,209],"burst_c":[232,0,334,195],"smoke_r":[568,0,104,179],"k_man":[674,0,120,127],"d0":[796,0,98,124],"d1":[896,0,62,124],"d2":[960,0,111,124],"d3":[1073,0,90,124],"d4":[1165,0,88,124],"d5":[1255,0,110,124],"d6":[1367,0,79,124],"d7":[1448,0,76,124],"d8":[1526,0,90,124],"d9":[1618,0,74,124],"d.":[1694,0,20,124],"d!":[1716,0,51,124],"burst_b":[0,211,334,122],"arc":[336,211,334,121],"seal":[672,211,119,117],"k_oku":[793,211,127,103],"k_kiwami":[922,211,127,97],"k_go":[1051,211,127,95],"slash":[1180,211,353,90],"k_issen":[1535,211,127,87],"brush_b":[1664,211,297,84],"k_kaishin":[0,335,127,79],"smoke_d":[129,335,179,69],"brush_a":[310,335,334,66],"p13":[646,335,22,65],"k_combo":[670,335,127,59],"p03":[799,335,63,57],"p23":[864,335,54,50],"sh0":[920,335,39,49],"p12":[961,335,53,48],"p11":[1016,335,50,47],"sh1":[1068,335,59,47],"p21":[1129,335,49,46],"sh4":[1180,335,53,45],"sh3":[1235,335,52,43],"sh2":[1289,335,52,40],"brush_c":[1343,335,334,39],"p22":[1679,335,62,39],"p20":[1743,335,40,38],"p02":[1785,335,37,33],"p10":[1824,335,61,21],"sh5":[1887,335,49,20],"p01":[1938,335,23,18],"p00":[1963,335,13,10]};
  let FXA = null; (function ld2() { if (!G.ASSET || !G.ASSET.img) return setTimeout(ld2, 100); G.ASSET.img('ink_fx', 'a/ui/ink_fx.webp').then(im => { FXA = im; }).catch(() => {}); })();
  /* 畫一個素材：中心 (x,y)、寬 w（高照比例）、旋轉、染色、透明度；clipQ＝由左往右畫出的比例（筆刷刷出來） */
  /* r3.350.0：染色改成只染用到的那一塊（原本每種顏色整張 2048×414 複製一份，十幾種顏色吃掉 30MB 以上貼圖記憶體） */
  const TCR = new Map(); function tcrop(k, r, col) { const key = k + col; let c = TCR.get(key); if (c) return c; if (!FXA) return null; c = document.createElement('canvas'); c.width = r[2]; c.height = r[3]; const g = c.getContext('2d'); g.drawImage(FXA, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, r[2], r[3]); TCR.set(key, c); return c; }
  function spr(ctx, k, x, y, w, o) { const r = FR[k]; if (!r || !FXA) return false; o = o || {}; const T = o.col ? tcrop(k, r, o.col) : null, h = w * r[3] / r[2], q = o.q === undefined ? 1 : cl(o.q, 0, 1); if (q <= 0) return true;
    ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); if (o.fx) ctx.scale(-1, 1); ctx.globalAlpha *= cl(o.a === undefined ? 1 : o.a, 0, 1);
    if (T) ctx.drawImage(T, 0, 0, r[2] * q, r[3], -w / 2, -h / 2, w * q, h); else ctx.drawImage(FXA, r[0], r[1], r[2] * q, r[3], -w / 2, -h / 2, w * q, h); ctx.restore(); return true; }
  /* r3.329.0 刀光：只有一刀——兩端尖的弧形光刃，外圈金暈、芯白（沒有直角、沒有旁邊的細線）。
     在已經轉好角度的座標上沿 x 軸畫；head／tail＝刀尖、刀尾在全長的位置（0～1），兩個一起往前跑就是一刀掃過去 */
  function blade(ctx, L, th, head, tail, a) { if (a <= 0.01 || head - tail < 0.02) return; const x0 = -L / 2 + L * tail, x1 = -L / 2 + L * head, w = x1 - x0, m = x0 + w * 0.62, bow = w * 0.03;
    const lens = t => { ctx.beginPath(); ctx.moveTo(x0, 0); ctx.quadraticCurveTo(m, -t - bow, x1, 0); ctx.quadraticCurveTo(m, t * 0.4 - bow * 0.6, x0, 0); ctx.closePath(); ctx.fill(); };
    ctx.save(); ctx.globalAlpha *= cl(a, 0, 1); ctx.shadowColor = '#ffcf6a'; ctx.shadowBlur = th * 4; ctx.fillStyle = 'rgba(255,206,120,.45)'; lens(th * 1.9); ctx.shadowColor = '#ffffff'; ctx.shadowBlur = th * 1.4; ctx.fillStyle = '#fffdf7'; lens(th); ctx.restore(); }
  /* 沿刀路把東西切成兩半畫：P(sg) 回傳 [x, y, 轉角]（刀路座標，已含方向），sg＝-1 上半、+1 下半；seam＝切口亮邊強度 */
  function cut2(ctx, ang, P, draw, seam, seamL) { for (const sg of [-1, 1]) { const [s1, s2, rot] = P(sg); ctx.save(); ctx.rotate(ang); ctx.beginPath(); ctx.rect(-900, sg < 0 ? -900 : 0, 1800, 900); ctx.clip(); ctx.translate(s1, s2); ctx.rotate(rot); ctx.rotate(-ang); draw();
      if (seam > 0.01) { ctx.rotate(ang); blade(ctx, seamL, 1.4, 1, 0, seam); } ctx.restore(); } }
  let ISS = null; (function ld3() { if (!G.ASSET || !G.ASSET.img) return setTimeout(ld3, 100); G.ASSET.img('ink_issen', 'a/ui/ink_issen.webp').then(im => { ISS = im; }).catch(() => {}); })();
  const IT = {}; const issT = col => { if (!ISS) return null; if (IT[col]) return IT[col]; const c = document.createElement('canvas'); c.width = ISS.width; c.height = ISS.height; const g = c.getContext('2d'); g.drawImage(ISS, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return (IT[col] = c); };
  /* 毛筆字落款（可加朱印框） */
  function stampK(ctx, k, x, y, w, col, a, rot, seal) { if (!FXA) return; if (seal) spr(ctx, 'seal', x, y, w * 1.05, { col: '#b8231c', a: a * 0.95, rot }); if (col === '#f4efe4') spr(ctx, k, x + 1.2, y + 1.2, w, { a: a * 0.7, rot }); spr(ctx, k, x, y, w * (seal ? 0.78 : 1), { col, a, rot }); }
  /* ---------- 數字「墨斬」（r3.832.0）：砸得重、收得快；同一隻敵人只有一個數字 ---------- */
  const GD = { 0: [12, 11, 94, 103], 1: [158, 6, 62, 115], 2: [280, 8, 104, 110], 3: [411, 6, 88, 115], 4: [537, 5, 101, 120], 5: [669, 8, 110, 120], 6: [802, 0, 89, 119], 7: [936, 6, 93, 128], 8: [1068, 7, 89, 116], 9: [1202, 6, 87, 128] };   /* 只取筆畫，不含格線 */
  const STY = { ink: { f: ['#3a2a21', '#120c09', '#0a0605'], rim: '#fbf3e0', rw: 7, sh: 'rgba(0,0,0,.55)' }, crit: { f: ['#ff7a4a', '#e0241a', '#8c0d0b'], rim: '#fff4e0', rw: 6, out: '#2a0504', ow: 4, sh: 'rgba(40,0,0,.6)' },
    gold: { f: ['#fffce6', '#ffd04a', '#e8741a'], rim: '#3b1303', rw: 8, sh: 'rgba(255,140,30,.85)' }, iss: { f: ['#ffffff', '#fffaf0', '#ffe9c4'], rim: '#b5160f', rw: 6, out: '#1a0302', ow: 5, sh: 'rgba(0,0,0,.6)' }, ally: { f: ['#f3ead6', '#d9cdb4', '#c9bb9e'], rim: '#1c1410', rw: 7 } };
  const GH0 = 118, PD = 24, GC = {};
  function glyph(st, ch) { const key = st + ch; if (GC[key]) return GC[key]; const S = STY[st], d = GD[ch], K = ch === '萬' ? 'k_man' : ch === '億' ? 'k_oku' : null; if ((d && !ATL) || (K && !FXA)) return null;
    let w, h, y; const m = document.createElement('canvas'), g = m.getContext('2d');
    if (d) { h = d[3]; w = d[2]; y = (GH0 - h) / 2; } else if (K) { const r = FR[K]; h = GH0 * 0.74; w = r[2] * h / r[3]; y = GH0 - h; } else { h = 30; w = ch === '.' ? 26 : 60; y = GH0 - 30; }
    m.width = Math.ceil(w + PD * 2); m.height = Math.ceil(GH0 + PD * 2 + 10); if (d) g.drawImage(ATL, d[0], d[1], d[2], d[3], PD, PD + y, w, h); else if (K) { const r = FR[K]; g.drawImage(FXA, r[0], r[1], r[2], r[3], PD, PD + y, w, h); } else if (ch === '.') { g.beginPath(); g.arc(PD + 12, PD + GH0 - 12, 11, 0, 6.283); g.fill(); } else { g.font = `900 100px ${G.FONT_S}`; g.fillText(ch, PD, PD + GH0 - 8); }
    const tint = c => { const q = document.createElement('canvas'); q.width = m.width; q.height = m.height; const e = q.getContext('2d'); e.drawImage(m, 0, 0); e.globalCompositeOperation = 'source-in'; if (typeof c === 'string') e.fillStyle = c; else { const G2 = e.createLinearGradient(0, PD, 0, PD + GH0); c.forEach((v, i) => G2.addColorStop(i / (c.length - 1), v)); e.fillStyle = G2; } e.fillRect(0, 0, q.width, q.height); return q; };
    const c = document.createElement('canvas'); c.width = m.width; c.height = m.height; const e = c.getContext('2d'), ring = (im, r) => { for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; e.drawImage(im, Math.cos(a) * r, Math.sin(a) * r); } };
    if (S.sh) { e.save(); e.shadowColor = S.sh; e.shadowBlur = 12; e.shadowOffsetY = st === 'gold' ? 0 : 4; ring(tint(S.out || S.rim), S.rw); e.restore(); } if (S.out) ring(tint(S.out), S.rw + S.ow); ring(tint(S.rim), S.rw); e.drawImage(tint(S.f), 0, 0);
    return (GC[key] = { c, w }); }
  const slam = (t, s0) => t < 3 ? s0 + (0.88 - s0) * Math.pow(t / 3, 0.7) : t < 6 ? 0.88 + 0.12 * (t - 3) / 3 : 1;
  const wOf = (s, st, h) => { let w = 0; for (const ch of s) { const q = glyph(st, ch); w += (q ? q.w : 60) * 0.9; } return w * h / GH0; };
  /* 以 (0,0) 為中心寫一串數字；t＝落下後第幾格（每個字晚 stg 格落下）、s0＝起始倍數 */
  function ndraw(ctx, s, st, h, o) { const k = h / GH0; let x = -wOf(s, st, h) / 2, i = 0; const t = o.t === undefined ? 99 : o.t, stg = o.stg || 0; for (const ch of s) { const q = glyph(st, ch); if (!q) { i++; continue; } const lt = t - i * stg, aw = q.w * 0.9 * k; if (lt >= 0) { const z = slam(lt, o.s0 || 1.6), b = ((i * 7 + (o.sd || 0) * 10 | 0) % 3 - 1) * 0.03 * h, w = q.c.width * k * z, hh = q.c.height * k * z; ctx.globalAlpha = cl((o.a === undefined ? 1 : o.a) * (lt < 1 ? 0.6 : 1), 0, 1); ctx.drawImage(q.c, x + aw / 2 - w / 2, b - (PD + GH0 / 2) * k * z, w, hh); } x += aw; i++; } }
  const lab = v => String(G.fmtN(v)).replace(/,/g, '');
  /* 進場登記（208 分類時呼叫）：同一隻敵人 26 格內的傷害滾進同一個數字 */
  let isT0 = -99, burstL = [];
  const burstOK = () => { burstL = burstL.filter(t => G.t - t < 12); if (burstL.length >= 2) return false; burstL.push(G.t); return true; };
  IK.add = function (e, n, al, dead) { const D = e._dn || (e._dn = {}), key = al ? 'a' : 'm', L = D[key], inSk = H.act && (H.act.kind === 'skill' || H.act.kind === 'ult');
    if (L && !L._off && G.NUMS.includes(L) && G.t - L.th < 26 && !L._sk && !L._is) { n._mg = 1; L.v += n.v; L.k++; L.th = G.t; L.t = 0; if (n.crit && !al) { if (!L.crit) L.tb = G.t; L.crit = true; if (G.t - (L.bt || -99) > 16 && burstOK()) L.bt = G.t; } if (dead) L.kl = G.t; if (dead && L.crit && !al && !inSk && G.t - isT0 > 30) { isT0 = G.t; L._is = G.t; IK.flash(); } return L; }
    Object.assign(n, { k: 1, tb: G.t, th: G.t, e, al, dv: 0, sd: Math.random(), hy: n.y - e.y }); if (al) n.crit = false; D[key] = n; if (dead) n.kl = G.t; if (n.crit) { if (burstOK()) n.bt = G.t; if (dead && !inSk && G.t - isT0 > 30) { isT0 = G.t; n._is = G.t; IK.flash(); } } return n; };
  /* 招式打完：各隻身上的數字吸過來，合成一個金字 */
  IK.total = function (s) { const x = (s.x + H.x) / 2, y = Math.min(s.y, H.y) - G.HERO_H * G.SC.depth(s.y) * 1.75, T = { x, y, v: Math.round(s.d), t: 0, _sm: s.n, tb: G.t, th: G.t, sd: Math.random(), iss: s.kc ? 1 : 0 }; let c = 0; IK.totT = G.t;
    for (const n of G.NUMS) { if (n._mg) continue; if (n._sm) { n._off = G.t; continue; } if (!n.e || n.al || n._sk || n._is || Math.abs(n.x - x) > 480) continue; n._sk = { t: G.t + Math.min(5, c++), to: T }; } T.tb += c ? 5 : 0; G.NUMS.push(T); if (T.iss) isT0 = G.t; return T; };
  const hold = (n, q) => { const u = cl((q - 6) / 7, 0, 1), e = u * u * (3 - 2 * u); return 1 - (n.crit ? 0.34 : 0.24) * e; };
  const big = n => 1 + Math.min(0.36, ((n.k || 1) - 1) * 0.04);
  function one(ctx, n, iz, px, py) { const t = G.t - n.tb, q = G.t - n.th, crit = n.crit && !n.al, d = n.v - (n.dv || 0); n.dv = Math.abs(d) < 1 || !n.dv ? (n.k > 1 && n.dv ? n.dv + d * 0.45 : n.v) : n.dv + d * 0.45; if (Math.abs(n.v - n.dv) < Math.max(1, n.v * 0.01)) n.dv = n.v; const s = lab(Math.round(n.dv));
    let a = 1, sc = 1, x = px, y = py; if (n._sk) { const u = (G.t - n._sk.t) / 7; if (u >= 1) { n.t = 99; return; } if (u > 0) { const e = u * u; x += (n._sk.to.x - x) * e; y += (n._sk.to.y - y) * e; sc = 1 - 0.5 * e; a = 1 - 0.5 * e; } }
    ctx.save(); ctx.translate(x, y); ctx.scale(iz, iz);
    if (n.al) { const o = q > 16 ? (q - 16) / 8 : 0; if (o >= 1) { n.t = 99; ctx.restore(); return; } ndraw(ctx, s, 'ally', 15, { t, s0: 1.3, a: 0.8 * (1 - o) }); ctx.restore(); return; }
    if (n._is) { issen(ctx, n, s); ctx.restore(); return; }
    const life = crit ? 22 : 18, o = !n._sk && q > life ? (q - life) / 7 : 0; if (o >= 1) { n.t = 99; ctx.restore(); return; } const st = crit ? 'crit' : 'ink', h = (crit ? 44 : 30) * big(n) * (n.r2 || 1) * (n.kl ? 1.1 : 1) * hold(n, q), pch = n.k > 1 && q < 9 ? 1 + 0.3 * Math.exp(-q / 2.2) : 1, jx = q < 6 ? Math.sin(q * 2.9 + n.sd * 9) * 2.4 * (1 - q / 6) : 0;
    ctx.translate(jx, -o * 12); ctx.rotate(-0.07); const w = wOf(s, st, h);
    if (crit && n.bt !== undefined && G.t - n.bt < 11) { const b = G.t - n.bt, e = 1 - Math.pow(1 - Math.min(1, b / 4), 3); spr(ctx, 'burst_' + 'abc'[(n.sd * 3) | 0], 0, 0, Math.max(w * 1.35, h * 2.4) * (0.55 + 0.5 * e), { a: a * (b < 4 ? 0.92 : 0.92 * (1 - (b - 4) / 7)), rot: n.sd * 0.6 - 0.3 }); }
    if (n.kl && G.t - n.kl < 14) { const b = G.t - n.kl; for (let i = 0; i < 7; i++) { const an = i * 0.9 + n.sd * 6, r = h * (0.5 + b * 0.13); spr(ctx, 'sh' + i % 6, Math.cos(an) * r * 1.6, Math.sin(an) * r + b * b * 0.09, 12 + i % 3 * 5, { a: a * (1 - b / 14), rot: an + b * 0.25, col: i % 3 ? '#140d0a' : '#c3231a' }); } }
    ctx.save(); ctx.scale(sc * pch, sc * pch); ndraw(ctx, s, st, h, { t, s0: crit ? 2.3 : 1.7, stg: crit ? 0.7 : 0, a: a * (1 - o), sd: n.sd }); ctx.restore();
    if (crit && !n._sk && n === IK._kp) { const e = slam(Math.max(0, t - 2), 2.2); if (t >= 2) { const K1 = kai(); if (K1) { const kw = 48 * e * Math.sqrt(hold(n, q)), kh = kw * K1.height / K1.width; ctx.save(); ctx.translate(-w * 0.5 - 8, -h * 0.6); ctx.rotate(-0.12); ctx.globalAlpha = 1 - o; ctx.drawImage(K1, -kw / 2, -kh / 2, kw, kh); ctx.restore(); } } }
    ctx.restore(); }
  let KAI = null; const kai = () => { if (KAI || !FXA) return KAI; const r = FR.k_kaishin, p = 10, k = 1; KAI = document.createElement('canvas'); KAI.width = r[2] * k + p * 2; KAI.height = r[3] * k + p * 2; const g = KAI.getContext('2d'), A1 = tcrop('k_kaishin', r, '#fff4e0'), B1 = tcrop('k_kaishin', r, '#b5160f'); for (let i = 0; i < 16; i++) g.drawImage(A1, p + Math.cos(i / 16 * 6.283) * 6, p + Math.sin(i / 16 * 6.283) * 6); g.drawImage(B1, p, p); return KAI; };
  /* 一閃：濃墨橫掃 → 白字砸下 → 斜斬劈開，30 格結束 */
  function issen(ctx, n, s) { const t = G.t - n._is, L = 31; if (t >= L) { n.t = 99; return; } const h = 64, w = wOf(s, 'iss', h), cutAt = 16, e = t < cutAt ? 0 : 1 - Math.exp(-(t - cutAt) / 5), a = t > 21 ? 1 - (t - 21) / 10 : 1;
    ctx.rotate(-0.09); const body = () => { spr(ctx, 'brush_a', w * 0.04, h * 0.05, w * 1.75, { q: Math.min(1, (t + 1) / 4), a: 0.94 * a }); ndraw(ctx, s, 'iss', h, { t: t - 1, s0: 2.7, stg: 0.6, a, sd: n.sd }); };
    if (t < cutAt) body(); else cut2(ctx, -0.42, sg => [sg * 8 * e, sg * (3 + 8 * e + (t - cutAt) * 0.5), sg * 0.045 * e], body, Math.max(0, 1 - (t - cutAt) / 8) * a, w * 1.1);
    if (t >= cutAt - 2 && t < cutAt + 6) { const u = t - cutAt + 2; ctx.save(); ctx.rotate(-0.42); blade(ctx, w * 1.7, 5, Math.min(1, u / 2.5), Math.max(0, (u - 2) / 6), 1); ctx.restore(); }
    if (t >= 3) stampI(ctx, -w * 0.5 - 12, -h * 0.78, 92 * slam(t - 3, 2.4), a); }
  let ISK = null; function stampI(ctx, x, y, w, a) { if (!ISK) { const A1 = issT('#fff6e4'), B1 = issT('#b5160f'); if (!A1) return; const p = Math.round(ISS.width * 0.05), q = ISS.width * 0.026; ISK = document.createElement('canvas'); ISK.width = ISS.width + p * 2; ISK.height = ISS.height + p * 2; const g = ISK.getContext('2d'); for (let i = 0; i < 16; i++) g.drawImage(A1, p + Math.cos(i / 16 * 6.283) * q, p + Math.sin(i / 16 * 6.283) * q); g.drawImage(B1, p, p); }
    w *= 1.1; const h = w * ISK.height / ISK.width; ctx.save(); ctx.translate(x, y); ctx.rotate(-0.08); ctx.globalAlpha = cl(a, 0, 1); ctx.drawImage(ISK, -w / 2, -h / 2, w, h); ctx.restore(); }
  /* 合計：墨筆由左掃出 → 金字一個個砸下、數字滾到定位 → 震一下；有一閃擊殺時最後斜斬劈開 */
  function total(ctx, n, iz, px, py) { const t = G.t - n.tb, L = n._off ? Math.min(46, n._off - n.tb + 7) : 46; if (t >= L) { n.t = 99; return; } if (t < 0) return; const u = Math.min(1, t / 9), v = Math.round(n.v * (0.3 + 0.7 * (1 - Math.pow(1 - u, 2)))), s = lab(t >= 9 ? n.v : v), h = 58 + Math.min(20, n._sm * 1.3), w = wOf(lab(n.v), 'gold', h), a = t > L - 9 ? (L - t) / 9 : 1;
    if (t >= 9 && !n._hit) { n._hit = 1; G.SC.shake = Math.max(G.SC.shake || 0, 5); if (n.iss) IK.flash(); } const p = t >= 9 ? 1 + 0.34 * Math.exp(-(t - 9) / 2.4) : 1, jx = t >= 9 && t < 17 ? Math.sin(t * 2.7) * 3 * (1 - (t - 9) / 8) : 0;
    ctx.save(); ctx.translate(px, py); ctx.scale(iz, iz); ctx.rotate(-0.08); ctx.translate(jx, 0); const body = () => { spr(ctx, 'brush_b', w * 0.05, h * 0.16, w * 1.62, { q: Math.min(1, (t + 1) / 5), a: 0.92 * a, rot: 0.1 }); ctx.save(); ctx.scale(p, p); ndraw(ctx, s, 'gold', h, { t, s0: 2.6, stg: 0.8, a, sd: n.sd }); ctx.restore(); };
    if (n.iss && t >= 24) { const e = 1 - Math.exp(-(t - 24) / 6); cut2(ctx, -0.36, sg => [sg * 8 * e, sg * (3 + 8 * e + (t - 24) * 0.5), sg * 0.04 * e], body, Math.max(0, 1 - (t - 24) / 9) * a, w * 1.1); if (t < 31) { ctx.save(); ctx.rotate(-0.36); blade(ctx, w * 1.6, 5, Math.min(1, (t - 23) / 2.5), Math.max(0, (t - 25) / 6), 1); ctx.restore(); } } else body();
    if (t >= 9 && t < 21) { const b = t - 9; for (let i = 0; i < 12; i++) { const an = i / 12 * 6.283 + n.sd, r = h * (0.7 + b * 0.11); spr(ctx, (i % 3 ? 'p0' : 'p1') + i % 4, Math.cos(an) * r * 2, Math.sin(an) * r * 0.9, 10 + i % 4 * 4, { a: a * (1 - b / 12), rot: an + 1.57, col: i % 2 ? '#1a0f0a' : '#ffbf45' }); } }
    if (t >= 6) { const z = slam(t - 6, 2.2); if (n.iss) stampI(ctx, -w * 0.5 - 20, -h * 0.72, 96 * z, a); else stampK(ctx, 'k_go', -w * 0.5 - 20, -h * 0.36, 38 * z, '#fff4e0', a, -0.1, 1); }
    ctx.restore(); }
  /* 會心擊殺：畫面瞬間反白（0～2 格） */
  let flashT = -99; IK.flash = () => { if (G.t - flashT > 30) flashT = G.t; };
  /* ---------- 接管 208 的畫法：傷害數字在這裡畫，受傷、文字類交回 208 ---------- */
  /* 畫的時機：場景畫完、介面之前。血條和刀光畫在上層畫布，數字要在它們上面 → 先記住鏡頭，交給 G.UI.draw 開頭畫（IK.late） */
  const d0 = DN.draw; let PEND = null; DN.draw = function (Z) { if (!IK.on || !ATL) return d0.call(this, Z); PEND = { Z, m: G.ctx.getTransform(), t: G.t }; return true; };
  IK.late = function () { const P0 = PEND; PEND = null; if (!P0 || G.t - P0.t > 2) return; const ctx = G.ctx; ctx.save(); ctx.setTransform(P0.m); try { paint(P0.Z); } finally { ctx.restore(); } };
  function paint(Z) { const ctx = G.ctx, keep = [], L = [], AL = [], T = []; for (const n of G.NUMS) { if (n._mg) { n.t = 99; continue; } if (n.hurt || n.gold || n.col || typeof n.v !== 'number' || n.txt) { keep.push(n); continue; } if (n.tb === undefined) Object.assign(n, { k: 1, tb: G.t, th: G.t, sd: Math.random(), al: n._al }); if (n.t < 90) n.t = 0; (n._sm ? T : n.al ? AL : L).push(n); }
    const iz = 1 / Z, m = ctx.getTransform(), D = G.DPR || 2, sy = y => (m.d * y + m.f) / D, sx = x => (m.a * x + m.e) / D, HX = 0.355 * G.LW + (G.SAFE.l || 0), HR = 0.625 * G.LW - (G.SAFE.r || 0), low = (y, h, x, w) => { const hp = h * m.d / D, tp = (G.SAFE.t || 0) + (x !== undefined && (sx(x - w / 2) < HX || sx(x + w / 2) > HR) ? 80 : 40) + hp / 2, s = sy(y); return s < tp ? y + (tp - s) * D / m.d : y; }, inx = (x, l, r) => { const s = sx(x), q = cl(s, l, r); return x + (q - s) * D / m.a; };
    /* 遠近鏡頭：數字要照敵人站的那一排放。V＝世界的點 → 這裡用的平面座標（gy＝腳底） */
    const P3 = G.SC.P3 && G.SC.P3.w > 0.002 ? G.SC.P3 : null, V = (x, y, gy) => { if (!P3) return [x, y]; const p = G.SC.toScreen(x, y, gy); return [(p.x * D - m.e) / m.a, (p.y * D - m.f) / m.d]; };
    if (P3) for (const n of T) { if (n._ox === undefined) { n._ox = n.x; n._oy = n.y; } [n.x, n.y] = V(n._ox, n._oy, n._oy + G.HERO_H * 1.6); }
    const topY = (e, n) => { if (e.boss || e.bb || !e.type) return e.y + n.hy; const s = G.SC.depth(e.y); return Math.min(e.y + n.hy, e.y - G.HERO_H * (e.ratio || 1) * (G.EDK ? G.EDK(e) : 1) * s - 7); };
    if (AL.length > 5) for (const n of AL.slice(0, AL.length - 5)) n.t = 99;
    /* 位置：跟著敵人；重疊時往上錯開（慢慢移過去，不跳） */
    L.sort((a, b) => (b._is ? 1 : 0) - (a._is ? 1 : 0) || b.v - a.v); IK._kp = L.filter(n => n.crit && !n._is).sort((a, b) => b.tb - a.tb)[0]; const P = [], BT = Object.values((G.UI && G.UI.B) || {}).filter(b => b && b.r && b.x != null), onBtn = (x, y, w, h) => { const X = sx(x), Y = sy(y), W = w * m.a / D / 2, HH = h * m.d / D / 2; return BT.some(b => Math.hypot(Math.max(0, Math.abs(b.x - X) - W), Math.max(0, Math.abs(b.y - Y) - HH)) < b.r); }; let rk = 0;
    for (const n of T) { const h = (58 + Math.min(20, n._sm * 1.3)) * iz, w = (wOf(lab(n.v), 'gold', h / iz) + 60) * iz; n.qx = inx(n.x, G.LW * 0.3, G.LW * 0.66); n.qy = low(n.y, h * 1.9, n.qx, 0); P.push({ x: n.qx - 20 * iz, y: n.qy, w, h: h * 1.15 }); }   /* 合計先佔位，新的數字避開 */
    for (const n of L) { const e = n.e, act = G.t - n.th < 5; n.rs = n._is ? 1 : rk === 0 ? 1.12 : L.length < 3 ? 0.86 : [0, 0.76, 0.64][rk] || 0.54; if (rk > 3 && !n._is && !n._sk) { rk++; n._hide = 1; n.px = n.py = undefined; continue; } rk++; n.r2 = n.r2 === undefined ? n.rs : n.r2 + (n.rs - n.r2) * 0.3;
      const st = n._is ? 'iss' : n.crit ? 'crit' : 'ink', h0 = n._is ? 64 : (n.crit ? 44 : 30) * big(n) * n.rs * hold(n, Math.max(0, G.t - n.th)), h = h0 * iz * 1.02, w = (wOf(lab(n.v), st, h0) + 10) * iz, ep = e ? V(e.x, topY(e, n), e.y) : [n.x, n.y], bx = inx(ep[0], w * m.a / D / 2 + 10 + (G.SAFE.l || 0), G.LW - w * m.a / D / 2 - 10 - (G.SAFE.r || 0)), ht = h * (n._is ? 1.9 : 1), by = low(ep[1] - h * 0.5, ht, bx, w);
      /* 找最近的空位：原位 → 上 → 左右上 → 下 */ let bst = null; for (const [dx, dy] of [[0, 0], [0, -1], [0.62, -0.6], [-0.62, -0.6], [0.95, 0], [-0.95, 0], [0.5, -1.4], [-0.5, -1.4], [0, 0.9], [0, -2], [1.05, 0.8], [-1.05, 0.8], [-1.6, -0.3]]) { const x = bx + dx * w, y = low(by + dy * h, ht, x, w); if (P.some(o => Math.abs(o.x - x) < (o.w + w) * 0.52 && Math.abs(o.y - y) < (o.h + h) * 0.46) || onBtn(x, y, w, h)) continue; bst = [x, y]; break; }
      if (!bst) { if (!act && !n._is) n.th = Math.min(n.th, G.t - 27); n._hide = 1; n.px = bx; n.py = by; continue; } n._hide = 0; P.push({ x: bst[0], y: bst[1], w, h }); n.px = n.px === undefined ? bst[0] : n.px + (bst[0] - n.px) * 0.45; n.py = n.py === undefined ? bst[1] : n.py + (bst[1] - n.py) * 0.45; n.x = n.px; n.y = n.py; }
    const safe = f => { try { f(); } catch (x) { if (!IK.err) { IK.err = String(x && x.stack || x); console.warn('ink', x); } } };
    for (const n of AL) safe(() => { const p = n.e ? V(n.e.x, n.e.y + n.hy, n.e.y) : [n.x, n.y]; one(ctx, n, iz, p[0] + 26 * iz, p[1] + 12 * iz); }); for (let i = L.length - 1; i >= 0; i--) { const n = L[i]; if (n._hide) { if (G.t - n.th > 26 || n._sk) n.t = 99; continue; } safe(() => one(ctx, n, iz, n.px, n.py)); }
    for (const n of T) { n.x = n.qx; n.y = n.qy; safe(() => total(ctx, n, iz, n.qx, n.qy)); }
    const all = G.NUMS; G.NUMS = keep; if (P3) for (const n of keep) { n._sx = n.x; n._sy = n.y; [n.x, n.y] = V(n.x, n.y, n.y + G.HERO_H * 0.9); } try { d0.call(DN, Z); } finally { G.NUMS = all; if (P3) for (const n of keep) { n.x = n._sx; n.y = n._sy; } } }
  /* ---------- 連擊 ---------- */
  const C = IK.combo;
  (function hk() { if (!G.damageOni) return setTimeout(hk, 60); const dm = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { const h0 = e && e.hp, r = dm.apply(this, arguments);
      const p9 = G.TK && G.TK.KZ && G.TK.KZ.pos; if (e && e.hp < h0 && (p9 ? opt && opt.tkA && opt.tkA === p9.tks : !(opt && opt.party))) { /* 天下爭霸操作別的武將時：只算那位武將打的，電腦打的蒼真不算 */ if (G.t - C.t > IK.keepT) C.n = 0;   /* r3.320.0：歸零與顯示同一個門檻（原本 90／110 不一致） */ C.n++; C.t = G.t; C.pop = G.t; C.hi = Math.max(C.hi, C.n); if (C.n === 30 || C.n === 50 || C.n === 100) C.lv = G.t; }
      return r; }; })();
  const comboOn = () => C.n >= 3 && G.t - C.t <= IK.keepT;
  IK.expBonus = () => !comboOn() ? 0 : C.n >= 100 ? 0.3 : C.n >= 50 ? 0.2 : C.n >= 30 ? 0.1 : 0;   /* r3.567：連擊 30／50／100 起，擊殺經驗 +10／20／30%（133_bal10 套用） */
  /* 秘傳演出時右側的累計數字（162 呼叫）：n 段數、v 傷害、q 距上一下幾格、a 透明度 */
  IK.side = function (n, v, q, a) { if (!ATL || !FXA) return; const ctx = G.ctx, x = G.LW - 150 - (G.SAFE.r || 0), y = G.LH * 0.42, s = lab(Math.round(v)), h = 44, w = wOf(s, 'gold', h), p = 1 + 0.28 * Math.exp(-q / 2.4);
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.07); spr(ctx, 'brush_b', 4, 8, w * 1.6, { a: 0.9 * a, rot: 0.08 }); G.txt(n + ' 連擊', -w * 0.5, -h * 0.72, 12, '#ffe0a0', 'left', G.FONT_S, 900); ctx.scale(p, p); ndraw(ctx, s, 'gold', h, { a, sd: 0.3 }); ctx.restore(); };
  /* 先把會用到的字做好（每 60 毫秒一個），第一次出現不會卡 */
  (function warm() { if (!ATL || !FXA || !ISS) return setTimeout(warm, 500); const Q = []; for (const st of ['ink', 'crit', 'ally', 'gold', 'iss']) for (const ch of '0123456789.萬') Q.push([st, ch]); (function go() { const q = Q.shift(); if (!q) { kai(); return; } glyph(q[0], q[1]); setTimeout(go, 60); })(); })();
  /* 連擊（r3.832.0）：升段（10／30／50／100／500）大字砸下一次，平常縮小；底線＝剩餘時間 */
  const TIERS = [{ n: 0, st: 'ink', lab: '#fbf3e0' }, { n: 10, st: 'ink', lab: '#e8843a' }, { n: 30, st: 'crit', lab: '#e0402e' }, { n: 50, st: 'gold', lab: '#ffc63a', kj: 1 }, { n: 100, st: 'gold', lab: '#ffd96a', kj: 1 }, { n: 500, st: 'iss', lab: '#fff3d6', kj: 1 }];
  const tierOf = n => { let i = 0; for (let k = 0; k < TIERS.length; k++) if (n >= TIERS[k].n) i = k; return i; };
  function drawCombo() { const ctx = G.ctx, on = comboOn(); if (!FXA || !ATL) return; if (on) { C.last = C.n; const ti = tierOf(C.n); if (ti !== C.ti) { if (ti > (C.ti || 0)) C.tiT = G.t; C.ti = ti; } } else if (!C.last) return;
    const n = C.last, ti = C.ti || 0, T = TIERS[ti], idle = G.t - C.t, pt = G.t - C.pop, tt = G.t - (C.tiT === undefined ? -999 : C.tiT), pn = G.PARTY && G.PARTY.list ? G.PARTY.list.length : 0, x = (G.SAFE.l || 0) + 24, y = G.LH * (pn ? 0.36 + pn * 0.105 : 0.42);
    let a = 1; if (!on) { const bt = idle - IK.keepT; if (bt < 0 || bt > 22 || C.n < 3) { C.last = 0; C.ti = 0; C.tiT = -999; return; } a = 1 - bt / 22; }
    const s = String(n), up = tt < 22 ? 1 + 0.75 * Math.pow(1 - tt / 22, 2) : 1, h = 40 * up, p = pt < 8 ? 1 + 0.26 * Math.exp(-pt / 2.2) : 1, w = wOf(s, T.st, h);
    ctx.save(); ctx.translate(x, y); ctx.globalAlpha = a;
    if (tt < 16) { const e = 1 - Math.pow(1 - Math.min(1, tt / 5), 3); spr(ctx, 'burst_b', w * 0.5 + 10, 0, (w + 90) * (0.6 + 0.5 * e), { a: a * (tt < 6 ? 0.9 : 0.9 * (1 - (tt - 6) / 10)) }); }
    ctx.save(); ctx.translate(w / 2, 0); ctx.rotate(-0.08); ctx.scale(p, p); ndraw(ctx, s, T.st, h, { t: tt < 22 ? tt : 99, s0: 2, a, sd: 0.3 }); ctx.restore();
    spr(ctx, 'k_combo', w + 27, 10, 50, { col: '#0c0908', a: 0.75 * a, rot: -0.1 }); spr(ctx, 'k_combo', w + 26, 9, 50, { col: T.lab, a, rot: -0.1 });
    if (T.kj && tt < 34) { const z = slam(tt, 2.6), b = tt > 24 ? 1 - (tt - 24) / 10 : 1; spr(ctx, 'k_kiwami', w + 72, -16, 62 * z, { col: '#fff4e0', a: a * b, rot: 0.08 }); spr(ctx, 'k_kiwami', w + 71, -17, 58 * z, { col: '#c3231a', a: a * b, rot: 0.08 }); }
    const lf = on ? cl(1 - idle / IK.keepT, 0, 1) : 0; if (lf > 0) spr(ctx, 'brush_c', 58, 27, 124, { q: lf, a: 0.85 * a, col: ti >= 2 ? T.lab : '#fbf3e0' });
    const b = G.TK && G.TK.LIVE && G.TK.LIVE.on ? 0 : IK.expBonus(); if (b) G.txt('經驗 +' + Math.round(b * 100) + '%', 2, 40, 11.5, '#ffe9b0', 'left', G.FONT_S, 900); ctx.restore(); }
  (function hu() { if (!G.UI || !G.UI.draw) return setTimeout(hu, 80);
    const ud = G.UI.draw; G.UI.draw = function () { try { IK.late(); } catch (x) { if (!IK.err) IK.err = String(x && x.stack || x); } const r = ud.apply(this, arguments); if (IK.on && G.mode === 'play') try { drawCombo(); if (G.t - flashT < 3) { const c = G.ctx; c.save(); c.globalAlpha = 0.28 * (1 - (G.t - flashT) / 3); c.fillStyle = '#fffaf0'; c.fillRect(0, 0, G.LW, G.LH); c.restore(); } } catch (x) { } return r; }; })();
  /* 招式合計：Hit 字改由連擊顯示 */
  IK.noHit = true;
})();
