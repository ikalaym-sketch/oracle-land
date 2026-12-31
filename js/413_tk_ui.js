/* ==========================================================================
 * 神諭之地 — 413_tk_ui.js
 * 版本    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 畫面：地圖、面板、人事、外交、測試頁
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *           3330　402_tk_map
 *           3380　407_tk_port
 *           3390　408_tk_kit
 *           3440　413_tk_ui
 *           3460　416_tk_hero_ui
 *           3480　418_tk_diplo_ui
 *           3550　426_tk_nego
 *           3610　433_tk_test
 * ========================================================================== */

/* ■ 402_tk_map
 * 說明    : 天下爭霸——天下圖、區域圖的繪製與鏡頭（拖曳、滾輪／雙指縮放，最小倍率＝鋪滿畫面）。
 *           天下圖：底圖 tenka_world（1792×1024）→ 各區勢力色淡染 → 陸路（細白線）、海路（藍虛線）→ 直式名條＋家紋圓章（家紋圖未到前用勢力色圓章＋勢力首字）。
 *           區域圖：底圖 → 道路圖層 → 據點建築（a/tk/bld 70 張：風格依區域＝日本／中國 17–28／北歐 13／哥德 15／希臘 16；
 *                   類型：城（本丸 1–2／3–4／5 → 1／2／3 級）、港、關口、社寺（單級）、伐木場（木）、礦場（石）、工坊（鐵）、田畑、市集、村莊（據點等級 1–3）；×1.4 顯示）
 *                   → 名條 → 雲層（43%）；出口畫在邊緣（有 click 用指定操作點；同一點多目的地合成一顆，點了再選）。
 *           家紋：a/tk/crest（勢力色圓底＋白紋）；換區時鏡頭對準回程口內側的落點（arrival）。座標全部來自美術交件 Tenka_Index 的 anchors.json。
 *           命中測試：TK.MAP.pickRegion(p)、TK.MAP.pickSite(p)、TK.MAP.pickExit(p)。
 * 依賴    : 00_core（G.ctx、G.txt、G.rr）、401_tk_data、403_tk_turn
 */
G.MOD(3330, '402_tk_map', (function () {
  'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, M = TK.MAP = {}, W = 1792, H = 1024, IMG = {};
  const ctx = () => G.ctx;
  M.img = function (n, dir) { const k = (dir || 'map') + '/' + n; let i = IMG[k]; if (!i) { i = IMG[k] = new Image(); i.onerror = () => { i._bad = 1; }; i.src = 'a/tk/' + k + '.webp?v=' + G.VER; } return i.complete && i.naturalWidth ? i : null; };
  M.cam = { x: W / 2, y: H / 2, z: 0 };
  M.zMin = () => Math.max(G.LW / W, G.LH / H);
  M.reset = function (x, y, k) { const c = M.cam; c.z = M.zMin() * (k || 1); c.x = x === undefined ? W / 2 : x; c.y = y === undefined ? H / 2 : y; M.clamp(); };
  M.clamp = function () { const c = M.cam, zm = M.zMin(); c.z = Math.max(zm, Math.min(zm * 3.5, c.z || zm));
    const hw = G.LW / 2 / c.z, hh = G.LH / 2 / c.z; c.x = Math.max(hw, Math.min(W - hw, c.x)); c.y = Math.max(hh - M.PT / c.z, Math.min(H - hh + M.PB / c.z, c.y)); };   // 上下可多拖出頂列、指令列的高度
  M.PT = 64; M.PB = 58;
  M.focus = function (pts, k) { const c = M.cam; c.z = M.zMin() * (k || 1); const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]).concat(pts.map(q => q[1] + 40 / c.z)), bc = (M.PT + G.LH - M.PB) / 2;   /* 名牌在據點下方：一起算進可視範圍 */
    c.x = (Math.min(...xs) + Math.max(...xs)) / 2; c.y = (Math.min(...ys) + Math.max(...ys)) / 2 - (bc - G.LH / 2) / c.z; M.clamp(); };
  M.toS = (x, y) => { const c = M.cam; return [(x - c.x) * c.z + G.LW / 2, (y - c.y) * c.z + G.LH / 2]; };
  M.toW = p => { const c = M.cam; return [(p.x - G.LW / 2) / c.z + c.x, (p.y - G.LH / 2) / c.z + c.y]; };
  M.pan = (dx, dy) => { M.cam.x -= dx / M.cam.z; M.cam.y -= dy / M.cam.z; M.clamp(); };
  M.zoom = function (k, p) { const c = M.cam, a = M.toW(p); c.z *= k; M.clamp(); const b = M.toW(p); c.x += a[0] - b[0]; c.y += a[1] - b[1]; M.clamp(); };

  const fcol = f => (f && TK.D.FB[f] ? TK.D.FB[f].col : '#7a7468');
  const PCOL = { 金: '#d9b44a', 糧: '#9cc25a', 木: '#7a9a5a', 石: '#9a9a9a', 鐵: '#7088a8' };
  M.fcol = fcol;
  /* 地圖大小順序：主城＞分城＞據點＞部隊＞商隊、賊寨、人（單位＝地圖座標的圖寬；建築圖的內容佔 170／256） */
  M.siteW = function (id) { const x = TK.S.X[id], t = M.tier(x) - 1; return x.city ? (x.cap || (x.o && TK.S.F[x.o] && TK.S.F[x.o].capId === id) ? 230 : 194) * [0.94, 1, 1.06][t] : [130, 142, 154][/gate|temple/.test(M.bldKey(id)) ? 1 : t]; };
  M.OBJ = z => Math.max(38, 78 * z);   /* 商隊、賊寨、來訪的人 */
  const RSTY = { 13: 'no', 15: 'go', 16: 'gr' }; for (let i = 17; i <= 28; i++) RSTY[i] = 'cn';
  M.rsty = r => RSTY[+r] || 'jp';   /* 區的文化（建築、城牆、防禦設施換圖用） */
  M.bldKey = function (id) { const s = TK.D.S[id], x = TK.S.X[id], st = RSTY[+s.r] || 'jp', lv = M.tier(x), n = s.n;   /* 建築圖：城＞港＞關口＞社寺＞產業＞村莊 */
    if (x.city) return 'bld_castle_' + st + '_' + lv;
    if (s.port) return 'bld_port_' + st + '_' + lv;
    if (s.pass) return 'bld_gate_' + st + '_1';
    if (/社|寺|宮|殿|鳥居|神|廟|祠/.test(n)) return 'bld_temple_' + st + '_1';
    const P = { 木: 'lumber', 石: 'mine', 鐵: 'workshop' }[s.prod]; if (P) return 'bld_' + P + '_common_' + lv;
    if (s.prod === '糧' && /田|畑|稻|阡陌|農|牧/.test(n)) return 'bld_farm_common_' + lv;
    if (s.prod === '金' && /市|商|埠|倉|町|宿|古都/.test(n)) return 'bld_market_common_' + lv;
    return 'bld_village_' + st + '_' + lv; };
  M.tier = x => x.city ? (x.hm >= 5 ? 3 : x.hm >= 3 ? 2 : 1) : Math.max(1, Math.min(3, x.lv));   // 城：本丸 1–2／3–4／5；據點：等級 1–3
  function base(n) { const c = ctx(), im = n && M.img(n), [x0, y0] = M.toS(0, 0), z = M.cam.z;
    if (im) { c.drawImage(im, x0, y0, W * z, H * z); return true; }
    const g = c.createLinearGradient(0, y0, 0, y0 + H * z); g.addColorStop(0, '#3a4a3a'); g.addColorStop(1, '#233023'); c.fillStyle = g; c.fillRect(x0, y0, W * z, H * z);
    c.strokeStyle = 'rgba(255,255,255,.06)'; c.lineWidth = 1; c.beginPath();
    for (let x = 0; x <= W; x += 128) { c.moveTo(x0 + x * z, y0); c.lineTo(x0 + x * z, y0 + H * z); }
    for (let y = 0; y <= H; y += 128) { c.moveTo(x0, y0 + y * z); c.lineTo(x0 + W * z, y0 + y * z); }
    c.stroke(); return false; }
  /* 直式名條＋家紋圓章 */
  M.banner = function (sx, sy, text, col, crest, sel, kind) { const c = ctx(), n = text.length;
    if (kind && TK.U2 && TK.U2.meta && TK.U2.img('u2_flag_red')) { const w = 26, h = n * 16 + 36, x = sx - w / 2, y = sy - h - 14;   /* r3.826：直掛布旗（我方藍、他方紅、無主／迷霧灰）＋金色定位環 */
      TK.U2.draw('u2_flag_' + kind, x, y, w, h); for (let i = 0; i < n; i++) G.txt(text[i], sx, y + 22 + i * 16, 12, '#f6ecd6', 'center', G.FONT_S, 900);
      if (sel) TK.U2.draw('u2_pin', x - 10, y - 8, w + 20, h + 16); TK.U2.draw('u2_route_dot', sx - 6, sy - 16, 12, 12); M.crest(sx, sy + 2, 9, col, crest); return; }
    const w = 21, h = n * 15 + 26, x = sx - w / 2, y = sy - h - 16;   /* 字放大後：旗子加寬加長、字往下（不被上緣裝飾切到） */   /* 原圖 40×240：左帶 (4,16) 寬 6，字心 x=24 */
    if (TK.KIT && TK.KIT.v3('ui_banner_v', x, y, w, h)) { c.fillStyle = col; c.fillRect(x + 1.8, y + 7, 2.7, h - 9); }
    else { c.fillStyle = 'rgba(20,14,12,.86)'; c.fillRect(x, y, w, h); c.fillStyle = col; c.fillRect(x, y, 3, h); }
    if (sel) { c.strokeStyle = '#ffe9a8'; c.lineWidth = 1.5; c.strokeRect(x - 1, y - 1, w + 2, h + 2); }
    for (let i = 0; i < n; i++) G.txt(text[i], x + w * 0.6, y + 20 + i * 15, 11, '#f6ecd6', 'center', G.FONT_S, 900);
    M.crest(sx, sy - 9, 10, col, crest); };
  /* 家紋圓章：勢力色圓底＋白色家紋圖（圖未載好用勢力首字） */
  M.crest = function (cx, cy, r, col, crest) { const c = ctx(); c.beginPath(); c.arc(cx, cy, r * 0.875, 0, 7); c.fillStyle = col; c.fill();
    if (!(TK.KIT && TK.KIT.fix('ui_crest_disc', cx - r, cy - r, r * 2, r * 2))) { c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke(); }   // 原圖：半徑 42／48 的色圓＋金圈
    if (!crest) return; const im = crest.img && M.img(crest.img, 'crest');
    if (im) { const s = r * 1.33; c.drawImage(im, cx - s / 2, cy - s / 2, s, s); } else if (crest.ch) G.txt(crest.ch, cx, cy + .5, r * 0.9, '#fff', 'center', G.FONT_S, 900); };
  M.crestOf = f => f && TK.D.FB[f] ? { img: TK.D.FB[f].crest, ch: TK.D.FB[f].n[0] } : { img: TK.D.map.wildCrest, ch: '野' };
  function line(a, b, dash, col, w) { const c = ctx(), [x1, y1] = M.toS(a[0], a[1]), [x2, y2] = M.toS(b[0], b[1]); c.save(); c.setLineDash(dash || []); c.strokeStyle = col; c.lineWidth = w || 1; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore(); }

  /* ---------- 天下圖 ---------- */
  M.drawWorld = function (selR) { const c = ctx(), D = TK.D, R = D.R; base('tenka_world');
    const z = M.cam.z, done = {};
    const V = TK.visRegs ? TK.visRegs() : null, seen = r => !V || V.has(r);
    for (const r in R) { const o = TK.regOwner(r) || mixOwner(r), [sx, sy] = M.toS(R[r].xy[0], R[r].xy[1]), rad = 70 * z;
      if (!seen(r)) { fog(sx, sy, z); continue; }
      if (!o) continue; const g = c.createRadialGradient(sx, sy, 0, sx, sy, rad); g.addColorStop(0, hexA(fcol(o), .34)); g.addColorStop(1, hexA(fcol(o), 0)); c.fillStyle = g; c.fillRect(sx - rad, sy - rad, rad * 2, rad * 2); }
    for (const r in R) { for (const t of R[r].adj) { const k = r < t ? r + t : t + r; if (done[k]) continue; done[k] = 1; line(R[r].xy, R[t].xy, null, 'rgba(255,255,255,.45)', 1); }
      for (const t of R[r].sea) { const k = 's' + (r < t ? r + t : t + r); if (done[k]) continue; done[k] = 1; line(R[r].xy, R[t].xy, [4, 4], 'rgba(150,200,255,.55)', 1); } }
    for (const r in R) { const o = TK.regOwner(r), m = mixOwner(r), f = o || m, [sx, sy] = M.toS(R[r].xy[0], R[r].xy[1]), cap = f && TK.S.F[f] && TK.D.S[TK.S.F[f].capId].r === r;
      const name = R[r].n;   // 天下圖只放區名（城名在資訊卡），避免東邊幾區名條疊在一起
      if (!seen(r)) { M.banner(sx, sy, name, '#6a6870', { img: null, ch: '？' }, r === selR, 'grey'); continue; }   /* 迷霧：看不到誰占領 */
      M.banner(sx, sy, name, fcol(f), M.crestOf(f), r === selR, !f ? 'grey' : f === TK.S.pf ? 'blue' : 'red');
      const nu = TK.U2 && TK.U2.meta && TK.U2.img('u2_flag_red'); if (cap) G.txt('★', sx + 11, nu ? sy + 2 : sy - 8, 9, '#ffd76a', 'center');
      if (f === TK.S.pf && !nu) { c.strokeStyle = '#ffe9a8'; c.lineWidth = 1.5; c.beginPath(); c.arc(sx, sy - 8, 11.5, 0, 7); c.stroke(); } }
    if (TK.threats) for (const a of TK.threats()) { const t = R[TK.D.S[a.tgt].r].xy, [sx, sy] = M.toS(t[0], t[1]); warnIcon(sx + 16, sy - 30); } };
  /* 迷霧：一團暗雲蓋住那一區 */
  function fog(sx, sy, z) { const c = ctx(), rr = 96 * z; for (const [dx, dy, k] of [[0, 0, 1], [-0.45, 0.2, 0.7], [0.5, -0.15, 0.75], [0.1, 0.45, 0.6]]) { const x = sx + dx * rr, y = sy + dy * rr, r2 = rr * k, g = c.createRadialGradient(x, y, 0, x, y, r2);
      g.addColorStop(0, 'rgba(22,20,30,.62)'); g.addColorStop(0.7, 'rgba(22,20,30,.35)'); g.addColorStop(1, 'rgba(22,20,30,0)'); c.fillStyle = g; c.fillRect(x - r2, y - r2, r2 * 2, r2 * 2); } }
  M.fog = fog;
  function warnIcon(x, y) { const c = ctx(), k = 1 + 0.1 * Math.sin(performance.now() / 160), s = 30 * k, im = M.img('ui_warning', 'ui'); if (im && im.complete && im.naturalWidth) c.drawImage(im, x - s / 2, y - s / 2, s, s); else { c.fillStyle = '#b8352a'; c.beginPath(); c.arc(x, y, s / 2.6, 0, 7); c.fill(); G.txt('！', x, y + 1, 13, '#fff', 'center', G.FONT_S, 900); } }
  M.warnIcon = warnIcon;
  /* 行軍箭頭（ui_arrow_march／attack，原圖朝右） */
  function mixOwner(r) { const cnt = {}; for (const id of TK.D.RS[r] || []) { const o = TK.S.X[id].o; if (o) cnt[o] = (cnt[o] || 0) + 1; } let b = '', n = 0; for (const k in cnt) if (cnt[k] > n) { n = cnt[k]; b = k; } return b; }
  M.mixOwner = mixOwner;
  function hexA(h, a) { const v = parseInt(h.slice(1), 16); return 'rgba(' + (v >> 16 & 255) + ',' + (v >> 8 & 255) + ',' + (v & 255) + ',' + a + ')'; }
  M.hexA = hexA;
  /* ---------- 部隊（a/tk/army：白旗染成勢力色，依風格選圖） ---------- */
  const ASTY = { tenkyo: 'cn', kokko: 'cn', kyoju: 'cn', shinno: 'cn', kunlun: 'cn', saki: 'cn', kyuri: 'cn', norse: 'no', vamp: 'go', greek: 'gr' }, TINT = {};
  M.armyImg = function (f) { const sty = ASTY[f] || 'jp', col = fcol(f), key = sty + col; if (TINT[key]) return TINT[key]; const im = M.img('army_' + sty, 'army'); if (!im) return null;
    const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; const g = cv.getContext('2d'); g.drawImage(im, 0, 0);
    try { const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data, v = parseInt(col.slice(1), 16), cr = v >> 16 & 255, cg = v >> 8 & 255, cb = v & 255;
      for (let i = 0; i < a.length; i += 4) { const r = a[i], gg = a[i + 1], b = a[i + 2], y = (i / 4 / cv.width) | 0;
        if (a[i + 3] > 40 && r > 200 && gg > 200 && b > 200 && y < cv.height * 0.6) { const k = (r + gg + b) / 765; a[i] = cr * k; a[i + 1] = cg * k; a[i + 2] = cb * k; } }   // 只染上半部的白色（旗布）
      g.putImageData(d, 0, 0); } catch (e) { }
    return (TINT[key] = cv); };
  /* 天下圖上的位置：照這一段路走了幾成，在各區中心之間內插 */
  M.armyPos = function (a, pos) { pos = pos == null ? a.pos || 0 : pos; let ai = a.i; if (pos !== a.pos) ai = TK.aAt(a, pos).i; const R = TK.D.R, L = TK.aRoute(a), n = a.path.length, xy = r => R[r].xy; if (n === 1) return [xy(a.path[0])[0], xy(a.path[0])[1] + 18]; let s0 = 0, s1 = 0; for (const q of L) { if (q.i < ai) s0 = q.s + q.e; if (q.i <= ai) s1 = q.s + q.e; } const t = Math.max(0, Math.min(1, (pos - s0) / Math.max(1, s1 - s0)));
    const u = Math.max(0, Math.min(n - 1, ai === 0 ? t * 0.5 : ai === n - 1 ? ai - 0.5 + t * 0.5 : ai - 0.5 + t)), k = Math.min(n - 2, Math.floor(u)), f = u - k, p0 = xy(a.path[k]), p1 = xy(a.path[k + 1]); return [p0[0] + (p1[0] - p0[0]) * f, p0[1] + (p1[1] - p0[1]) * f + 18]; };
  /* ---------- 會走路的隊伍（a/tk/army：行軍八方向 8 格、兵船八方向 16 格、伏兵；a/tk/map：營地、圍城、路障…） ----------
   * 位置：日子一天跳一次，畫面用 vpos 慢慢跟上，不會一格一格跳。腳步照走過的距離換格。原圖 160×160，陸上腳底 (80,140)、船心 (80,80)。 */
  const cul = f => ASTY[f] || 'jp', VP = new WeakMap(), DIR8 = ['', '_se', '_s', '_sw', '_w', '_nw', '_n', '_ne'], FLG = {};
  function vpos(a) { const L = TK.aRoute(a), k = a.path.join() + '|' + a.tgt + '|' + (a.p0 || []).join(), now = performance.now(), to = Math.min(L.tot, a.pos || 0); let v = VP.get(a); if (!v || v.k !== k || Math.abs(to - v.p) > TK.aSpd(a) * 3.2) { v = { k, p: to, ph: v ? v.ph : 0, t: now, fl: 0 }; VP.set(a, v); return v; }
    const dt = Math.min(0.1, (now - v.t) / 1000), V = TK.UI.V; if (now === v.t) return v; v.t = now; v.dt = dt; const st = TK.aSpd(a) * dt * (V.skip ? 12 : Math.max(1, V.run ? V.spd || 1 : 1)) * 1.04; v.mv = to > v.p + 0.01; v.p = Math.min(to, v.p + st); return v; }
  M.vpos = vpos;
  /* 勢力旗：白布染成勢力色 */
  const flagImg = f => { const col = fcol(f), k = cul(f) + col; if (FLG[k]) return FLG[k]; const im = M.img('army_flag_' + cul(f), 'army'); if (!im) return null; const cv = document.createElement('canvas'); cv.width = cv.height = 160; const g = cv.getContext('2d'); g.drawImage(im, 0, 0); try { const d = g.getImageData(0, 0, 160, 160), a = d.data, v = parseInt(col.slice(1), 16), C3 = [v >> 16 & 255, v >> 8 & 255, v & 255]; for (let i = 0; i < a.length; i += 4) { const mx = Math.max(a[i], a[i + 1], a[i + 2]), mn = Math.min(a[i], a[i + 1], a[i + 2]); if (a[i + 3] > 20 && mx > 120 && mx - mn < 46) { const q = Math.pow(mx / 235, 1.3); for (let z = 0; z < 3; z++) a[i + z] = Math.min(255, C3[z] * q * 1.12); } } g.putImageData(d, 0, 0); } catch (e) { } return (FLG[k] = cv); };
  const cell = (im, n, cols, sx, sy, s, ay, fl) => { const c = ctx(); c.save(); c.translate(sx, sy); if (fl) c.scale(-1, 1); c.drawImage(im, (n % cols) * 160, Math.floor(n / cols) * 160, 160, 160, -s / 2, -s * ay, s, s); c.restore(); };
  /* 走路：dx、dy＝畫面上的方向；px＝這一格走了多少畫面像素 */
  function drawMarch(a, sx, sy, s, dx, dy, px, v) { const deg = Math.atan2(Math.abs(dy), Math.abs(dx)) * 57.3, k = !(dx || dy) ? 0 : deg < 18 ? 0 : deg < 66 ? 1 : 2, suf = k === 0 ? '' : k === 1 ? (dy < 0 ? '_ne' : '_se') : dy < 0 ? '_n' : '_s', im = M.img('army_march_' + cul(a.f) + suf, 'army'); if (!im) return false; if (k < 2 && Math.abs(dx) > 0.01) v.fl = dx < 0; if (px > 0) v.ph += Math.min(px / ([60, 46, 26][k] * s / 160), (v.dt || 0.016) * 2.4) * 8; const fi = flagImg(a.f), c = ctx(); if (fi) c.drawImage(fi, sx - s / 2, sy - s * 0.875, s, s); cell(im, px > 0 ? Math.floor(v.ph) % 8 : 0, 8, sx, sy, s, 0.875, k < 2 && v.fl); return true; }
  function drawShip(a, sx, sy, s, dx, dy, mv) { const SH = a.mode === 'sup' && !a.bk ? 'cargo_ship_' : 'troop_ship_'; let n = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)); n = (n + 8) % 8; const im = M.img(SH + cul(a.f) + DIR8[n], 'army'); if (!im) return false; const fr = mv ? Math.floor(performance.now() / 71) % 16 : 0; cell(im, fr, 8, sx, sy, s, 0.5); const L = Math.hypot(dx, dy) || 1, q = s / 160, fx = sx - dx / L * 48 * q, fy = sy - 4 * q - dy / L * 48 * 0.79 * q, fi = flagImg(a.f), fs = s * 0.62; if (fi) ctx().drawImage(fi, fx - fs * 0.45, fy - fs * 0.5, fs, fs); return true; }
  const still = (n, sx, sy, s) => { const im = M.img(n); if (!im) return false; ctx().drawImage(im, sx - s / 2, sy - s * 0.875, s, s); return true; };
  M.still = still;
  /* o＝{ s 大小, d [dx,dy] 方向, px 走了多少, sea, r 區 } */
  M.drawArmy = function (a, sx, sy, sel, o) { o = o || { s: 44 }; const c = ctx(), s = o.s, v = VP.get(a) || { ph: 0 }, [dx, dy] = o.d || [1, 0], there = TK.aThere(a), wait = a.hold > 0, st = M.rsty(o.r); let top = s * 0.72, ok = 0;
    if (!o.sea) { c.beginPath(); c.ellipse(sx, sy - 1, s * 0.44, s * 0.16, 0, 0, 7); c.fillStyle = hexA(fcol(a.f), 0.5); c.fill(); c.strokeStyle = sel ? '#ffe9a8' : a.f === TK.S.pf ? 'rgba(255,233,168,.75)' : 'rgba(20,10,8,.55)'; c.lineWidth = sel ? 2.2 : 1.2; c.stroke(); }   /* 腳下的勢力色圓底：小圖也分得出是哪一家 */
    else if (sel) { c.strokeStyle = '#ffe9a8'; c.lineWidth = 2; c.beginPath(); c.ellipse(sx, sy, s * 0.6, s * 0.34, 0, 0, 7); c.stroke(); }
    if (o.sea) ok = drawShip(a, sx, sy, s * 1.1, dx, dy, !!v.mv);
    else if (a.mode === 'sup' && !a.bk) { const deg = Math.atan2(Math.abs(dy), Math.abs(dx)) * 57.3, k = deg < 18 ? 0 : deg < 66 ? 1 : 2, im = M.img('supply_cart_' + cul(a.f) + (k === 0 ? '' : k === 1 ? (dy < 0 ? '_ne' : '_se') : dy < 0 ? '_n' : '_s'), 'army'); if (im) { if (k < 2 && Math.abs(dx) > 0.01) v.fl = dx < 0; if (o.px > 0) v.ph += Math.min(o.px / ([73, 63, 36][k] * s / 160), (v.dt || 0.016) * 2.2) * 8; const fi = flagImg(a.f); if (fi) c.drawImage(fi, sx - s * 0.6, sy - s * 0.95, s * 0.8, s * 0.8); cell(im, Math.floor(v.ph) % 8, 8, sx, sy, s, 0.875, k < 2 && v.fl); ok = 1; } }
    else if (a.mode === 'amb' && there && !a.gd) { const im = M.img('ambush_unit_' + cul(a.f), 'army'); if (im) { cell(im, 3, 4, sx, sy, s * 0.92, 0.875); ok = 1; top = s * 0.4; } }
    else if (a.mode === 'bes') { ok = still('siege_line_' + cul(a.f), sx, sy, s * 1.05) && drawMarch(a, sx + s * 0.1, sy + s * 0.12, s * 0.72, 1, 0, 0, v); }
    else if ((there && (a.mode === 'fnt' || a.mode === 'rel' || a.xp)) || (wait && (a.pos || 0) > 0)) { ok = still('field_camp_' + cul(a.f), sx, sy, s * 0.95); if (ok) { const fi = flagImg(a.f); if (fi) c.drawImage(fi, sx - s * 0.1, sy - s * 0.95, s * 0.8, s * 0.8); } }
    else if (a.xp && (a.xp.pur === 'way' || a.xp.pur === 'man')) { const im = M.img('scout_party_' + cul(a.f), 'army'); if (im) { if (Math.abs(dx) > 0.01) v.fl = dx < 0; v.ph += (o.px || 0) / 6; cell(im, 0, 1, sx, sy - (o.px > 0 ? Math.abs(Math.sin(v.ph)) * 1.6 : 0), s, 0.875, v.fl); ok = 1; } }
    if (!ok) { if (a.gd && there) still('road_block_' + cul(a.f), sx - s * 0.3, sy + 4, s * 0.85); ok = drawMarch(a, sx, sy, s, dx, dy, o.px || 0, v); }
    if (!ok) { const im = M.armyImg(a.f); if (im) c.drawImage(im, sx - 20, sy - 35, 40, 40); else { c.fillStyle = fcol(a.f); c.fillRect(sx - 6, sy - 16, 12, 12); } top = 30; }   /* 新圖還沒載好 */
    const n = String(a._cn || TK.teams(a.tr) || (a.H || []).length + '人') + (a._cl > 1 ? '・' + a._cl + '隊' : ''); c.font = `900 ${9 * G.FS()}px ${G.FONT}`; const tw = c.measureText(n).width + 8, ny = sy + (o.sea ? s * 0.4 : 3);
    c.fillStyle = 'rgba(10,6,6,.8)'; G.rr(sx - tw / 2, ny, tw, 12, 3); c.fill(); G.txt(n, sx, ny + 6.5, 9, a.mode === 'amb' ? '#9fd2ff' : '#ffe9a8', 'center', G.FONT, 900);
    const tag = (t, bg, x) => { c.fillStyle = bg; G.rr(x - 7, sy - top - 6, 14, 14, 3); c.fill(); G.txt(t, x, sy - top + 1.5, 9, '#fff', 'center', G.FONT_S, 900); };
    if (a.ns && a.f === TK.S.pf) tag('斷', 'rgba(160,40,30,.95)', sx - s * 0.36);   /* 斷糧 */
    if (a.help) tag('援', 'rgba(30,60,120,.9)', sx + s * 0.36);   /* 盟友派來的援軍 */
    else { const tg = a.rt ? ['退', 'rgba(90,60,40,.95)'] : a.mode === 'bes' ? ['圍', 'rgba(150,40,26,.95)'] : a.mode === 'fnt' ? ['佯', 'rgba(110,60,130,.95)'] : a.mode === 'rel' ? ['應', 'rgba(40,80,120,.95)'] : a.mode === 'amb' && a.f === TK.S.pf ? [a.gd ? '守' : '伏', 'rgba(40,70,60,.95)'] : a.xp && (a.mode === 'exp' || a.hold > 0) ? ['探', 'rgba(40,80,60,.95)'] : a.hold > 0 ? ['待', 'rgba(70,70,90,.95)'] : a.mode === 'sup' ? ['糧', 'rgba(130,90,20,.95)'] : a.mode === 'mv' ? [a.bk ? '回' : '輸', 'rgba(40,80,60,.95)'] : null; if (tg) tag(tg[0], tg[1], sx + s * 0.36); }
    a._s = [sx, sy, s]; };
  /* 離得太近的旗子（同一家）併成一面：數字加總，點一下輪流選 */
  function cluster(L, d) { const O = []; for (const q of L) { const g = O.find(o => o.a.f === q.a.f && !o.a.rt === !q.a.rt && Math.hypot(o.x - q.x, o.y - q.y) < d); if (g) g.m.push(q.a); else O.push({ a: q.a, x: q.x, y: q.y, m: [q.a] }); } for (const o of O) for (const a of o.m) { a._cl = o.m.length; a._cn = o.m.reduce((v, z) => v + TK.teams(z.tr), 0); a._gm = o.m.map(z => z.id); } return O; }
  const vis = a => a.f === TK.S.pf || (TK.allied && TK.allied(TK.S.pf, a.f)) || !TK.seen || TK.seen(TK.armyAt(a));
  /* 委任「攻打勢力／往某區」的方向：從那座城畫虛線到目標 */
  const dlP = {}; function dlLines() { const S = TK.S, c = ctx(), D = TK.D; for (const id in S.X) { const x = S.X[id], o = x.od; if (x.o !== S.pf || !o || !TK.dlOn || !TK.dlOn(x)) continue; const to = o.k === 'reg' ? o.t : o.k === 'fac' && S.F[o.t] && S.F[o.t].capId ? D.S[S.F[o.t].capId].r : null, r0 = D.S[id].r; if (!to || to === r0) continue; const k = r0 + '>' + to, P = dlP[k] || (dlP[k] = TK.path(r0, to) || []); if (P.length < 2) continue;
      c.save(); c.setLineDash([7, 6]); c.lineDashOffset = -(G.t * 0.25) % 13; c.lineWidth = 3; c.strokeStyle = 'rgba(20,8,6,.55)'; const Q = P.map(r => M.toS(D.R[r].xy[0], D.R[r].xy[1])); for (const st of ['rgba(20,8,6,.7)', '#ffd36a']) { c.strokeStyle = st; c.lineWidth = st[0] === '#' ? 2.5 : 5; c.beginPath(); Q.forEach(([a, b], i) => (i ? c.lineTo(a, b - 4) : c.moveTo(a, b - 4))); c.stroke(); } c.restore();
      { const [ax, ay] = Q[Q.length - 2], [bx, by] = Q[Q.length - 1], an = Math.atan2(by - ay, bx - ax); c.save(); c.translate(bx - Math.cos(an) * 10, by - 4 - Math.sin(an) * 10); c.rotate(an); c.fillStyle = '#ffd36a'; c.strokeStyle = 'rgba(20,8,6,.8)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(10, 0); c.lineTo(-5, -7); c.lineTo(-5, 7); c.closePath(); c.fill(); c.stroke(); c.restore(); }
      const [ex, ey] = Q[Q.length - 1]; G.txt(x.lord, ex, ey + 12, 11, '#ffe9a8', 'center', G.FONT_S, 900); } }
  /* 走在路上的武將（調任、使者、訪才）：小頭像沿路移動 */
  const TA = {}; const trvs = () => (TK.travelers ? TK.travelers() : []).map(q => { const k = q.n + '|' + q.from + '|' + q.to; let a = TA[k]; if (!a) { const D = TK.D, P = D.S[q.from] && D.S[q.to] && TK.path(D.S[q.from].r, D.S[q.to].r, q.from, q.to); if (!P) return null; a = TA[k] = { f: '', path: P, i: 0, tgt: q.to, from: q.from, p0: D.S[q.from].xy.slice(), pos: 0 }; } const R = TK.aRoute(a); a.pos = Math.max(0, Math.min(1, q.k)) * R.tot; a.i = TK.aXY(a).i; return { n: q.n, a }; }).filter(Boolean);
  function drawTrv(n, x, y) { const c = ctx(), r = 11; c.save(); c.fillStyle = '#1a120c'; c.beginPath(); c.arc(x, y - r, r + 2, 0, 7); c.fill(); c.beginPath(); c.arc(x, y - r, r, 0, 7); c.clip(); if (TK.PORT) TK.PORT.draw(n, x - r, y - r * 2, r * 2, r * 2); c.restore(); c.strokeStyle = '#ffe08a'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y - r, r + 1, 0, 7); c.stroke(); }
  /* 看不到了的敵軍：最後一次看到的位置畫淡旗，下面寫幾天前 */
  const ghosts = f => { const H9 = TK.S.gh || {}, day = TK.day(); for (const k in H9) { const q = H9[k]; if (q.d >= day || (TK.seen && TK.seen(q.r))) continue; f(q, day - q.d); } };
  function drawGhost(q, d, x, y) { const c = ctx(), im = M.armyImg(q.f); c.save(); c.globalAlpha = 0.4; if (im) c.drawImage(im, x - 20, y - 35, 40, 40); c.restore(); c.save(); c.setLineDash([3, 3]); c.strokeStyle = fcol(q.f); c.lineWidth = 1.5; c.beginPath(); c.ellipse(x, y, 15, 5, 0, 0, 7); c.stroke(); c.restore(); const n = '約 ' + q.n + '・' + d + ' 日前'; c.font = `900 ${9 * G.FS()}px ${G.FONT}`; const w = c.measureText(n).width + 8; c.fillStyle = 'rgba(10,6,6,.7)'; G.rr(x - w / 2, y + 2, w, 13, 3); c.fill(); G.txt(n, x, y + 8.5, 9, '#cfc6b4', 'center', G.FONT, 900); }
  /* 兵糧撐不到目標：在糧用完的地方標「糧盡」 */
  const foodEnd = a => { if (a.f !== TK.S.pf || !a.tgt || a.rt || a.fd == null) return null; const v = TK.aSpd(a), L = TK.aRoute(a), at = (a.pos || 0) + Math.max(0, a.fd - (a.hold || 0)) * v; return at < L.tot ? TK.aAt(a, at) : null; };
  function drawEnd(x, y) { const c = ctx(); c.fillStyle = 'rgba(150,40,26,.95)'; G.rr(x - 17, y - 8, 34, 16, 4); c.fill(); G.txt('糧盡', x, y + 0.5, 11, '#fff', 'center', G.FONT_S, 900); }
  M.drawArmiesWorld = function (sel) { const c = ctx(); dlLines(); const L = [], E9 = []; ghosts((q, d) => { const [sx, sy] = M.toS(q.w[0], q.w[1]); drawGhost(q, d, sx, sy); }); for (const a of TK.S.A) { if (!vis(a)) continue; const v0 = VP.get(a), p9 = v0 ? v0.p : 0, v = vpos(a), [x, y] = M.armyPos(a, v.p), [sx, sy] = M.toS(x, y), mine = a.f === TK.S.pf, A1 = M.armyPos(a, Math.min(TK.aRoute(a).tot, v.p + 30)), A0 = M.armyPos(a, Math.max(0, v.p - 30)), od = [A1[0] - A0[0], A1[1] - A0[1]], B0 = v0 ? M.armyPos(a, p9) : [x, y], g9 = TK.aAt(a, v.p); a._o = { s: Math.max(38, Math.min(56, 42 * M.cam.z / M.zMin() / 1.5)), d: od, px: Math.hypot(x - B0[0], y - B0[1]) * M.cam.z, sea: g9.sea, r: g9.r };
      if (a.tgt && (mine || TK.S.X[a.tgt].o === TK.S.pf)) { const P = [[sx, sy - 6]]; for (let k = g9.i + 1; k < a.path.length; k++) { const t = TK.D.R[a.path[k]].xy, [tx, ty] = M.toS(t[0], t[1]); P.push([tx, ty - 4]); } if (P.length > 1) { const cl = mine ? '#ffe08a' : '#ff7a60', nl = a.id === sel; c.save(); c.setLineDash([8, 6]); c.lineDashOffset = -(G.t * 0.3) % 14; for (const [w, cc] of [[nl ? 6 : 4.5, 'rgba(20,8,6,.6)'], [nl ? 3.2 : 2.2, cl]]) { c.lineWidth = w; c.strokeStyle = cc; c.beginPath(); P.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.stroke(); } c.restore(); const [ax, ay] = P[P.length - 2], [bx, by] = P[P.length - 1], an = Math.atan2(by - ay, bx - ax); c.save(); c.translate(bx - Math.cos(an) * 12, by - Math.sin(an) * 12); c.rotate(an); c.fillStyle = cl; c.strokeStyle = 'rgba(20,8,6,.8)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(10, 0); c.lineTo(-5, -6); c.lineTo(-5, 6); c.closePath(); c.fill(); c.stroke(); c.restore(); } }   /* 沿路線畫虛線，終點箭頭（跟區域圖同一套） */
      { const e = foodEnd(a); if (e) { const p9 = TK.D.R[e.r].xy, [ex, ey] = M.toS(p9[0], p9[1]); E9.push([ex, ey + 22]); } }
      L.push({ a, x: sx, y: sy }); }
    for (const o of cluster(L, 34).sort((p, q) => p.y - q.y)) { const z = o.m.find(a => a.id === sel) || o.a; M.drawArmy(z, o.x, o.y, o.m.some(a => a.id === sel), z._o); } for (const q of E9) drawEnd(q[0], q[1]); };
  /* 區域圖：部隊畫在真正的位置，還沒走的路畫虛線；快要進到這一區的，在入口標幾天後到 */
  M.drawArmiesRegion = function (r, sel) { const c = ctx(), z = M.cam.z, L = [], W1 = [], day = TK.day(); ghosts((q, d) => { if (q.r !== r) return; const [sx, sy] = M.toS(q.x, q.y); drawGhost(q, d, sx, sy); }); for (const a of TK.S.A) { const e = foodEnd(a); if (e && e.r === r) { const [ex, ey] = M.toS(e.x, e.y); drawEnd(ex, ey); } }
    for (const a of TK.S.A) { const mine = a.f === TK.S.pf || (TK.allied && TK.allied(TK.S.pf, a.f)), foe = a.tgt && TK.S.X[a.tgt].o === TK.S.pf && !mine; if (!vis(a) && !foe) continue; const R = TK.aRoute(a), here = a.path[a.i] === r;
      if (here && vis(a)) { const v0 = VP.get(a), p9 = v0 ? v0.p : null, v = vpos(a); let q = TK.aAt(a, v.p); if (q.r !== r) q = TK.aXY(a); const [sx, sy] = M.toS(q.x, q.y), B0 = p9 == null ? q : TK.aAt(a, p9), sd = q.sea ? (() => { const n = q.i, A = TK.D.R[a.path[n]].xy, B = (TK.D.R[a.path[n + 1]] || TK.D.R[a.path[n]]).xy; return [B[0] - A[0], B[1] - A[1]]; })() : null; a._o = { s: Math.max(44, Math.min(84, 84 * z)), d: sd || [Math.cos(q.ang), Math.sin(q.ang)], px: B0.r === q.r ? Math.hypot(q.x - B0.x, q.y - B0.y) * z : 0, sea: q.sea, r }; const bx = a.tgt && TK.D.S[a.tgt].r === r && (a.mode === 'bes' || (a.mode === 'fnt' && TK.aThere(a)) || (a.mode === 'rel' && TK.aThere(a))) ? -(M.siteW(a.tgt) * z * 0.33 + a._o.s * 0.42) : 0; L.push({ a, x: sx + bx, y: sy + (bx ? 8 : 0) }); }
      if (!(mine || foe) || a.rt) continue; const col = mine ? '#ffe08a' : '#ff8a70'; let st = 0;
      for (const g of R) { if (g.r !== r || g.sea || g.s + g.e <= (a.pos || 0)) continue; const k = here ? Math.max(0, ((a.pos || 0) - g.s) / g.e) : 0, A = M.toS(g.a[0] + (g.b[0] - g.a[0]) * k, g.a[1] + (g.b[1] - g.a[1]) * k), B2 = M.toS(g.b[0], g.b[1]); c.save(); c.setLineDash([8, 7]); c.lineDashOffset = -(G.t * 0.3) % 15; for (const [w, cc] of [[5, 'rgba(20,8,6,.6)'], [2.5, col]]) { c.lineWidth = w; c.strokeStyle = cc; c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B2[0], B2[1]); c.stroke(); } c.restore(); if (!st && !here) W1.push({ a, x: A[0], y: A[1], d: (a.hold || 0) + Math.ceil((g.s - (a.pos || 0)) / TK.aSpd(a)), col }); st = 1; } }
    for (const q of W1) { const t = q.d + ' 日後 ' + TK.teams(q.a.tr) + ' 隊', x = Math.max(56, Math.min(G.LW - 56, q.x)), y = Math.max(64, Math.min(G.LH - 64, q.y)); c.font = `900 ${11 * G.FS()}px ${G.FONT_S}`; const w = c.measureText(t).width + 16; c.fillStyle = 'rgba(14,8,6,.85)'; G.rr(x - w / 2, y - 11, w, 22, 4); c.fill(); c.strokeStyle = q.col; c.lineWidth = 1.2; G.rr(x - w / 2, y - 11, w, 22, 4); c.stroke(); G.txt(t, x, y + 0.5, 11, q.col, 'center', G.FONT_S, 900); }
    for (const q of trvs()) { const p = TK.aXY(q.a); if (p.r !== r) continue; const [sx, sy] = M.toS(p.x, p.y); drawTrv(q.n, sx, sy); }
    for (const o of cluster(L, 40).sort((p, q) => p.y - q.y)) { const y9 = o.m.find(a => a.id === sel) || o.a; M.drawArmy(y9, o.x, o.y, o.m.some(a => a.id === sel), y9._o); } };
  /* ---------- 城裡的事投影到地圖：誰來了、出了什麼事，點了直接處理（資料＝421 S.CE） ---------- */
  const EVI = G.DATA['402_tk_map'].EVI, ARM = { trade_cart: 1, refugee_boat: 1, pirate_boat: 1 };
  M.evList = function (reg) { const S = TK.S, out = [], CL = TK.CL; if (!CL || !CL.active || !CL.evN) return out; for (const id of TK.citiesOf(S.pf)) { if (reg && TK.D.S[id].r !== reg) continue; const L = CL.active(id).map((e, i) => ({ e, i, ic: EVI[e.k], left: TK.dLeft(e.t0 + 3) })).filter(q => q.ic && q.left > 0).sort((a, b) => a.left - b.left); if (L.length) out.push({ id, L }); } return out; };
  /* push＝登記點擊；同一座城好幾件事合成一個，寫件數，點了先處理最快到期的。天下圖只在該區旗子右上角寫件數，點了進那一區 */
  M.drawEvents = function (scr, reg, push) { const c = ctx(), z = M.cam.z;
    if (scr === 'world') { const N = {}; for (const { id, L } of M.evList(null)) { const r = TK.D.S[id].r; N[r] = (N[r] || 0) + L.length; } for (const r in N) { const [x0, y0] = M.toS(TK.D.R[r].xy[0], TK.D.R[r].xy[1]), x = x0 + 13, y = y0 - TK.D.R[r].n.length * 16 - 46; c.fillStyle = '#b8352a'; c.beginPath(); c.arc(x, y, 8.5, 0, 7); c.fill(); c.strokeStyle = '#ffe9a8'; c.lineWidth = 1.2; c.stroke(); G.txt(String(N[r]), x, y + 0.5, 11, '#fff', 'center', G.FONT, 900); if (push) push({ x: x - 16, y: y - 16, w: 32, h: 32, t: 'mapev_' + r, b: 1, r }); } return; }
    for (const { id, L } of M.evList(reg)) { const q = L[0], s = TK.D.S[id], [x0, y0] = M.toS(s.xy[0], s.xy[1]), sz = M.OBJ(z), dw = M.siteW(id) * z, x = x0 + Math.max(dw * 0.33 + 6, dw * 0.2 + 32) + sz * 0.5, y = y0 + 2; if (x < -30 || y < -30 || x > G.LW + 30 || y > G.LH + 30) continue; const im = M.img(q.ic + '_' + M.rsty(s.r), ARM[q.ic] ? 'army' : 'map'); if (!im) continue; const hop = Math.abs(Math.sin(performance.now() / 420)) * 2.5;
      c.beginPath(); c.ellipse(x, y, sz * 0.36, sz * 0.13, 0, 0, 7); c.fillStyle = 'rgba(255,215,106,.35)'; c.fill(); c.strokeStyle = 'rgba(255,225,150,.8)'; c.lineWidth = 1.2; c.stroke(); c.drawImage(im, x - sz / 2, y - sz * 0.875 - hop, sz, sz);
      const t = (q.e.a && EVI[q.e.k] === 'visitor' && TK.S.H[q.e.a] ? q.e.a : TK.CL.evN(q.e.k)) + ' ' + q.left + ' 日', fz = 11; c.font = `900 ${fz * G.FS()}px ${G.FONT_S}`; const tw = c.measureText(t).width + 12; c.fillStyle = 'rgba(14,8,6,.85)'; G.rr(x - sz / 2, y + 3, tw, 16, 4); c.fill(); G.txt(t, x - sz / 2 + 6, y + 11.5, fz, q.left <= 10 ? '#ff9a80' : '#ffe08a', 'left', G.FONT_S, 900);   /* 牌子從物件左緣往右寫，不蓋到城名 */
      if (L.length > 1) { c.fillStyle = '#b8352a'; c.beginPath(); c.arc(x + sz * 0.34, y - sz * 0.7, 9, 0, 7); c.fill(); G.txt(String(L.length), x + sz * 0.34, y - sz * 0.7 + 0.5, 11, '#fff', 'center', G.FONT, 900); }
      if (push) push({ x: x - Math.max(22, sz * 0.4), y: y - sz * 0.85, w: Math.max(44, sz * 0.8), h: sz * 0.85 + 20, t: 'mapev_' + id, b: 1, f: () => { if (TK.UI.clock) TK.UI.clock.stop(); TK.CL.open({ id, w: 1 }, q.i); } }); } };
  M.pickArmy = function (p) { let best = null, bd = 30; for (const a of TK.S.A) if (a._s) { const d = Math.hypot(p.x - a._s[0], p.y - a._s[1] + (a._s[2] || 40) * 0.35); if (d < bd) { bd = d; best = a; } } if (!best) return null; const g = best._gm && best._gm.length > 1 ? best._gm : null; if (!g) return best.id; const n = (M._pk && M._pk.k === g.join() ? M._pk.i + 1 : 0) % g.length; M._pk = { k: g.join(), i: n }; return g[n]; };
  M.pickRegion = function (p) { let best = null, bd = 28; for (const r in TK.D.R) { const [sx, sy] = M.toS(TK.D.R[r].xy[0], TK.D.R[r].xy[1]), d = Math.hypot(p.x - sx, p.y - (sy - 20)); if (d < bd) { bd = d; best = r; } } return best; };

  /* ---------- 特色建築（feat_<據點>，416×384、地基 (208,324)）：只用在城內畫面（尚未做；M.feat 先備好） ----------
   * 動件：rotate＝依 pivot 轉、drift＝煙往上飄淡出、pulse＝光原位明暗 */
  const FMOT = { '01_0': ['rotate', 105, 274], '28_2': ['rotate', 99, 247], '05_2': ['drift', 220, 110], '05_1': ['drift', 209, 108], '16_2': ['drift', 216, 120], '23_1_b': ['drift', 277, 116], '20_2': ['pulse', 203, 213], '25_2': ['pulse', 208, 164] };
  M.feat = function (id, x, y, w) { const im = M.img('feat_' + id, 'feat'); if (!im) return false; const c = ctx(), k = w / 416, X = x - 208 * k, Y = y - 324 * k; c.drawImage(im, X, Y, w, 384 * k);
    const mo = FMOT[id], mi = mo && M.img('feat_' + id + '_motion', 'feat'); if (mi) { const t = performance.now() / 1000; c.save();
      if (mo[0] === 'rotate') { c.translate(X + mo[1] * k, Y + mo[2] * k); c.rotate(t * 0.8); c.translate(-mo[1] * k, -mo[2] * k); c.drawImage(mi, 0, 0, w, 384 * k); }
      else if (mo[0] === 'drift') { for (let i = 0; i < 2; i++) { const q = (t * 0.35 + i * 0.5) % 1; c.globalAlpha = Math.sin(q * Math.PI) * 0.9; c.drawImage(mi, X, Y - q * 30 * k, w, 384 * k); } }
      else { c.globalAlpha = 0.55 + 0.45 * Math.sin(t * 2.2); c.drawImage(mi, X, Y, w, 384 * k); }
      c.restore(); } return true; };
  /* ---------- 區域圖 ---------- */
  /* 小地圖：天下總圖縮小＋各區勢力色點＋目前視野框 */
  M.drawMini = function (x, y, w, h, scr, reg) { const c = ctx(), im = M.img('tenka_world'), V = TK.visRegs ? TK.visRegs() : null, kx = w / W, ky = h / H;
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); if (im && im.complete && im.naturalWidth) c.drawImage(im, x, y, w, h); else { c.fillStyle = '#2a3a3a'; c.fillRect(x, y, w, h); }
    c.fillStyle = 'rgba(10,8,6,.25)'; c.fillRect(x, y, w, h);
    for (const r in TK.D.R) { const p = TK.D.R[r].xy, o = TK.regOwner(r) || mixOwner(r), px = x + p[0] * kx, py = y + p[1] * ky, hid = V && !V.has(r);
      c.fillStyle = hid ? 'rgba(80,78,90,.9)' : o ? fcol(o) : 'rgba(200,200,200,.7)'; c.beginPath(); c.arc(px, py, r === reg ? 4 : 2.6, 0, 7); c.fill(); if (o === TK.S.pf && !hid) { c.strokeStyle = '#ffe9a8'; c.lineWidth = 1; c.stroke(); } }
    if (TK.threats) for (const a of TK.threats()) { const p = TK.D.R[TK.D.S[a.tgt].r].xy; c.strokeStyle = 'rgba(232,90,70,' + (0.6 + 0.4 * Math.sin(performance.now() / 160)) + ')'; c.lineWidth = 1.5; c.beginPath(); c.arc(x + p[0] * kx, y + p[1] * ky, 6, 0, 7); c.stroke(); }
    if (scr === 'world') { const cm = M.cam, vw = G.LW / cm.z, vh = G.LH / cm.z; c.strokeStyle = '#ffe9a8'; c.lineWidth = 1; c.strokeRect(x + (cm.x - vw / 2) * kx, y + (cm.y - vh / 2) * ky, vw * kx, vh * ky); }
    c.restore(); if (!(TK.KIT && TK.KIT.nine && TK.KIT.nine('ui_minimap_frame', x - 6, y - 6, w + 12, h + 12, 0.18))) { c.strokeStyle = '#c9a45c'; c.lineWidth = 1.5; c.strokeRect(x, y, w, h); } };
  M.miniPick = (x, y, w, h, p) => [(p.x - x) / w * W, (p.y - y) / h * H];
  M.siteName = id => { const s = TK.D.S[id], x = TK.S && TK.S.X[id]; if (!s) return '—'; return x && x.city && s.main ? TK.D.R[s.r].city : s.n; };   /* r3.825：查不到的據點不讓畫面報錯 */
  M.drawRegion = function (r, selS) { const c = ctx(), D = TK.D, R = D.R[r], z = M.cam.z, hasImg = base(R.img);
    const rd = R.img && M.img(R.img + '_roads'), [x0, y0] = M.toS(0, 0); if (rd) c.drawImage(rd, x0, y0, W * z, H * z);
    if (R.ferry) { const F = R.ferry, st = M.rsty(r), T9 = 22000, u = (performance.now() % T9) / T9, go = u < 0.42 ? u / 0.42 : u < 0.5 ? 1 : u < 0.92 ? 1 - (u - 0.5) / 0.42 : 0, bk = u >= 0.5, mv = (u < 0.42) || (u >= 0.5 && u < 0.92), e = go * go * (3 - 2 * go), P = [F.a[0] + (F.b[0] - F.a[0]) * (0.08 + e * 0.84), F.a[1] + (F.b[1] - F.a[1]) * (0.08 + e * 0.84)], [mx, my] = M.toS(P[0], P[1]), s9 = Math.max(38, 76 * z);   /* 渡船：兩岸之間來回 */
      line(F.a, F.b, [6, 5], 'rgba(255,255,255,.45)', 1.2); for (const q of [F.a, F.b]) { const [px, py] = M.toS(q[0], q[1]); still('landing_pier_' + st, px, py + 12 * z, Math.max(30, 58 * z)); }
      let n = Math.round(Math.atan2(F.b[1] - F.a[1], F.b[0] - F.a[0]) / (Math.PI / 4)) + (bk ? 4 : 0); n = (n + 16) % 8; const im = M.img('ferry_boat_' + st + DIR8[n], 'army'); if (im) cell(im, mv ? Math.floor(performance.now() / 86) % 16 : 0, 8, mx, my, s9, 0.5); else G.txt('渡船', mx, my - 8, 9, '#fff', 'center'); }
    for (const id of D.RS[r]) { const s = D.S[id], x = TK.S.X[id], [sx, sy] = M.toS(s.xy[0], s.xy[1]), sz = x.city ? 24 : 18;
      const key = M.bldKey(id), im = M.img(key, 'bld'), dw = M.siteW(id) * z;
      if (im) { c.drawImage(im, sx - dw * 0.5, sy - dw * 196 / 256, dw, dw); }   // 原圖 (128,196) 對準地基中心
      else { c.fillStyle = x.city ? '#5a4a3a' : PCOL[s.prod]; G.rr(sx - sz / 2, sy - sz / 2, sz, sz, 4); c.fill(); }
      const bx = sx + Math.max(13, dw * 0.2), by = sy + 4;   // 等級＋產物小牌
      if (TK.KIT && TK.KIT.fix('ui_badge', bx - 1, by - 8, 28, 17)) { c.fillStyle = PCOL[s.prod]; c.fillRect(bx + 0.8, by - 6.2, 3.4, 13.4); } else { c.fillStyle = 'rgba(16,10,10,.8)'; G.rr(bx - 1, by - 7, 26, 13, 3); c.fill(); c.fillStyle = PCOL[s.prod]; c.fillRect(bx - 1, by - 7, 3, 13); }
      G.txt((x.city ? '城' : s.prod) + (x.city ? x.hm : x.lv), bx + 15, by + 0.5, 9, '#2a1a0c', 'center', G.FONT, 900);
      if (x.q) { c.fillStyle = '#ffb040'; c.beginPath(); c.arc(sx - dw * 0.3, sy - 10, 3.5, 0, 7); c.fill(); }
      const rb = TK.EXP && TK.EXP.rb(id); if (rb && still((rb.k === 'yokai' ? 'yokai_den_' : 'bandit_camp_') + M.rsty(r), sx - dw * 0.33 - M.OBJ(z) * 0.42, sy + 6, M.OBJ(z))) { const s9 = M.OBJ(z), bx9 = sx - dw * 0.33 - s9 * 0.75, by9 = sy + 6 - s9 * 0.72; c.fillStyle = 'rgba(140,40,26,.95)'; G.rr(bx9 - 11, by9 - 7, 22, 14, 4); c.fill(); G.txt('Lv' + rb.lv, bx9, by9 + 0.5, 9, '#fff', 'center', G.FONT, 900); } else if (rb) { const k = 1 + 0.08 * Math.sin(performance.now() / 200), rr = 10 * k; c.fillStyle = rb.k === 'yokai' ? 'rgba(110,40,150,.92)' : 'rgba(150,50,30,.92)'; c.beginPath(); c.arc(sx + 16, sy - 28, rr, 0, 7); c.fill(); c.strokeStyle = '#f0d896'; c.lineWidth = 1.5; c.stroke(); G.txt(rb.k === 'yokai' ? '妖' : '賊', sx + 16, sy - 27.5, 11, '#fff', 'center', G.FONT_S, 900); }   /* 422：作亂 */
      const nm = M.siteName(id); c.font = `700 ${11 * G.FS()}px ${G.FONT}`; const tw = c.measureText(nm).width + 14, ny = sy + Math.max(17, dw * 0.13 + 9);
      c.fillStyle = 'rgba(16,10,10,.82)'; G.rr(sx - tw / 2, ny - 9, tw, 18, 3); c.fill(); c.fillStyle = TK.seen && !TK.seen(r) && x.o !== TK.S.pf ? '#6a6870' : fcol(x.o); c.fillRect(sx - tw / 2, ny - 9, 4, 18);
      if (id === selS) { c.strokeStyle = '#ffe9a8'; c.lineWidth = 1.5; G.rr(sx - tw / 2, ny - 9, tw, 18, 3); c.stroke(); }
      G.txt(nm, sx + 2, ny, 11, '#f6ecd6', 'center'); }
    const cl = M.img('clouds'); if (cl) { c.save(); c.globalAlpha = .43; c.drawImage(cl, x0, y0, W * z, H * z); c.restore(); }
    if (TK.seen && !TK.seen(r)) { c.fillStyle = 'rgba(16,14,22,.42)'; c.fillRect(0, 0, G.LW, G.LH); }   /* 迷霧區：整區壓暗 */
    if (TK.threats) for (const a of TK.threats()) if (D.S[a.tgt].r === r) { const [sx, sy] = M.toS(D.S[a.tgt].xy[0], D.S[a.tgt].xy[1]); const dw = M.siteW(a.tgt) * z, s9 = M.OBJ(z); still('signal_fire_' + M.rsty(r), sx - dw * 0.33 - s9 * 0.3, sy + 4, s9); warnIcon(sx, sy - dw * 0.5 - 8); }
    const placed = []; for (const g of M.exitGroups(r)) { const e = g[0], lbl = '→ ' + g.map(q => D.R[q.to].n).join('／'); let [sx, sy] = exitPos(e);
      c.font = `700 ${11 * G.FS()}px ${G.FONT}`; const tw = c.measureText(lbl).width + 30;   /* 出口牌：右端留給箭頭 */
      for (let k = 0; k < 6 && placed.some(q => Math.abs(q[0] - sx) < (q[2] + tw) / 2 + 4 && Math.abs(q[1] - sy) < 26); k++) sy += sy > G.LH / 2 ? -26 : 26; placed.push([sx, sy, tw]);   /* 兩個出口牌太近就上下錯開 */
      if (!(TK.KIT && TK.KIT.h3('ui_exit_tag', sx - tw / 2, sy - 11, tw, 22))) { c.fillStyle = 'rgba(30,60,90,.85)'; G.rr(sx - tw / 2, sy - 9, tw, 18, 9); c.fill(); }
      G.txt(lbl, sx - 6, sy + 0.5, 11, '#eaf4ff', 'center', G.FONT, 900); g._b = { x: sx - tw / 2, y: sy - 12, w: tw, h: 24 }; } };
  /* 同一個圖邊出口通往多區（中央西口：07、風之海岸）合成一顆，點了再選 */
  M.exitGroups = function (r) { const R = TK.D.R[r]; if (R._eg) return R._eg; const m = {}; for (const e of R.exits) { const k = (e.click || e.xy).join(','); (m[k] = m[k] || []).push(e); } return (R._eg = Object.values(m)); };
  M.arrival = (to, from) => { const e = TK.D.R[to].exits.find(q => q.to === from); return e ? e.arr : null; };
  function exitPos(e) { const p = e.click || e.xy, [sx, sy] = M.toS(p[0], p[1]); let x = Math.max(60, Math.min(G.LW - 60, sx)), y = Math.max(42 + G.SAFE.t, Math.min(G.LH - 52 - G.SAFE.b, sy));
    if (y < 72 && x < 270) y = 76;                          // 避開左上「← 天下」與區名列
    if (y > G.LH - 60 && x > G.LW - 470) y = G.LH - 62;      // 避開右下指令列
    return [x, y]; }
  M.pickSite = function (r, p) { let best = null, bd = 22; for (const id of TK.D.RS[r]) { const s = TK.D.S[id], [sx, sy] = M.toS(s.xy[0], s.xy[1]), w = M.siteW(id) * M.cam.z, d = Math.hypot(p.x - sx, p.y - sy + w * 0.1) * 22 / Math.max(22, w * 0.36); if (d < bd) { bd = d; best = id; } } return best; };
  M.pickExit = function (r, p) { for (const g of M.exitGroups(r)) { const b = g._b; if (b && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) return g.map(e => e.to); } return null; };   // 回傳目的地清單
})();
}));

/* ■ 407_tk_port
 * 說明    : 天下爭霸——武將肖像。TK.PORT.get(名字) → 128×128 畫布（還沒好回 null，背景載入）；TK.PORT.draw(名字, x, y, w, h) 直接畫（沒圖先畫首字）。
 *           1. 有半身像（heroes.json 的 bu → a/bust/bust_*.webp，146 位）：取不透明範圍上半部的正方形（頭肩）。
 *           2. 沒有（84 位，多為妖怪）：載入角色圖集（heroes.json 的 at；一般妖怪用敵人圖集 e_代號），取待機（沒有就跑步／走路）第 1 格，同樣裁頭肩；
 *              裁好後若圖集是為了肖像才載的就釋放。
 *           頭部中心＝不透明範圍最上面 25% 的像素平均位置。同時最多載 2 個圖集；結果快取到離開天下爭霸。
 * 依賴    : 12_anim（G.ANIM.load／free）、401_tk_data
 */
G.MOD(3380, '407_tk_port', (function () {
  'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, P = TK.PORT = {}, C = {}, SZ = 128, Q = []; let busy = 0;
  /* 半身（對話、事件用）：不透明範圍上半部、以頭部為中心的正方形，256×256 透明底 */
  function half(src, sw, sh) { const t = document.createElement('canvas'); t.width = sw; t.height = sh; const g = t.getContext('2d'); g.drawImage(src, 0, 0); let d; try { d = g.getImageData(0, 0, sw, sh).data; } catch (e) { return null; }
    let x0 = sw, y0 = sh, x1 = 0, y1 = 0; for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) if (d[(y * sw + x) * 4 + 3] > 60) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } if (x1 <= x0) return null;
    const bh = y1 - y0 + 1, xs = []; for (let y = Math.round(y0 + bh * 0.35); y < y0 + bh * 0.75; y += 2) for (let x = x0; x <= x1; x++) if (d[(y * sw + x) * 4 + 3] > 60) xs.push(x);   /* 軀幹的中位數（避開舉高的武器） */
    xs.sort((a, b) => a - b); const bw = x1 - x0 + 1, rt = bw / bh, wide = rt > 1.05;   /* 橫長（四足、飛行）整隻放進來；瘦長的人形裁緊一點 */
    const cx = wide || !xs.length ? (x0 + x1) / 2 : xs[xs.length >> 1], side = Math.max(16, wide ? Math.max(bw, bh) * 1.02 : rt < 0.55 ? bh * 0.56 : bh * 0.72), ox = cx - side / 2, oy = wide ? (y0 + y1) / 2 - side * 0.5 : y0 - side * 0.04;
    const o = document.createElement('canvas'); o.width = o.height = 256; const q = o.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(src, ox, oy, side, side, 0, 0, 256, 256);
    const gr = q.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.76, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); q.globalCompositeOperation = 'destination-in'; q.fillStyle = gr; q.fillRect(0, 0, 256, 256); return o; }   /* 下緣淡出 */
  function crop(src, sw, sh) {   // src：Image 或 canvas；回傳 128×128 頭肩
    const k = Math.min(1, 96 / Math.max(sw, sh)), w = Math.max(1, Math.round(sw * k)), h = Math.max(1, Math.round(sh * k)), t = document.createElement('canvas'); t.width = w; t.height = h;
    const g = t.getContext('2d'); g.drawImage(src, 0, 0, sw, sh, 0, 0, w, h); let d; try { d = g.getImageData(0, 0, w, h).data; } catch (e) { d = null; }
    let x0 = w, y0 = h, x1 = 0, y1 = 0; if (d) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 60) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 <= x0) { x0 = 0; y0 = 0; x1 = w - 1; y1 = h - 1; }
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1, lim = y0 + bh * 0.25; let sx = 0, n = 0;
    if (d) for (let y = y0; y < lim; y++) for (let x = x0; x <= x1; x++) if (d[(y * w + x) * 4 + 3] > 60) { sx += x; n++; }
    const cx = n ? sx / n : x0 + bw / 2, side = Math.max(8, Math.min(bw, bh) * 0.8), ox = Math.max(0, Math.min(w - side, cx - side / 2)), oy = Math.max(0, y0 - side * 0.05);
    const o = document.createElement('canvas'); o.width = o.height = SZ; o.getContext('2d').drawImage(src, ox / k, oy / k, side / k, side / k, 0, 0, SZ, SZ); return o; }
  function pump() { while (busy < 2 && Q.length) { const [n, e] = Q.shift(); busy++; atlas(n, e).finally(() => { busy--; pump(); }); } }
  function atlas(n, e) { const k0 = TK.D.HB[n].at, A = G.ANIM; if (!k0 || !A) { e.bad = 1; return Promise.resolve(); }
    const EI = G.ENEMY_IDX && G.ENEMY_IDX[k0], key = EI ? 'e_' + k0 : k0, had = !!A.get(key);   // 一般妖怪走敵人圖集（e_代號，同 01_assets）
    return A.load(key, EI || undefined).then(u => { const ac = u.act || {}, ak = Object.keys(ac), pick = ac.idle || ac[ak.find(k => /idle/.test(k)) || ak.find(k => /run|walk|stand/.test(k)) || ak[0]], f = pick && pick.f && pick.f[0]; if (!f) throw new Error('no frame');
      const pg = f[7] || 0, go = () => { const im = u.imgs[pg]; if (!im) throw new Error('no page'); const t = document.createElement('canvas'); t.width = f[2]; t.height = f[3]; t.getContext('2d').drawImage(im, f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]); e.c = crop(t, f[2], f[3]); e.h = half(t, f[2], f[3]); if (!had && G.mode === 'tenka') A.free(key); };
      return u.imgs[pg] ? go() : Promise.resolve(u.pg && u.pg(pg)).then(go); }).catch(() => { e.bad = 1; }); }
  P.get = function (n) { let e = C[n]; if (e) return e.c; const h = TK.D && TK.D.HB[n]; e = C[n] = { c: null }; if (!h) return null;
    if (h.bu) { const im = new Image(); im.onload = () => { const W = im.naturalWidth, q = h.hd; if (q) { const o = document.createElement('canvas'); o.width = o.height = SZ; const g = o.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, q[0] * W, q[1] * W, q[2] * W, q[2] * W, 0, 0, SZ, SZ); e.c = o; } else e.c = crop(im, W, im.naturalHeight); }; im.onerror = () => { Q.push([n, e]); pump(); }; im.src = 'a/bust/bust_' + h.bu + '.webp?v=' + G.VER; }
    else { Q.push([n, e]); pump(); }
    return null; };
  P.draw = function (n, x, y, w, h, fit) { if (fit) { const z = Math.min(w, h); x += (w - z) / 2; y += (h - z) / 2; w = h = z; }   /* fit：整張頭像放進框內（不裁切） */
    const c = G.ctx, im = P.get(n);
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = '#d8cbb0'; c.fillRect(x, y, w, h);
    if (im) { const s = Math.max(w, h); c.drawImage(im, x + (w - s) / 2, y, s, s); }
    else G.txt(n[0], x + w / 2, y + h / 2, Math.min(w, h) * 0.45, '#8a7f70', 'center', G.FONT_S, 900);
    c.restore(); };
  P.half = n => { P.get(n); const e = C[n]; return e && e.h || null; };   /* 沒有半身像的武將：從角色圖集裁半身（421 對話用） */
  P.clear = () => { for (const k in C) delete C[k]; };
})();
}));

/* ■ 408_tk_kit
 * 說明    : 天下爭霸——介面元件組。讀 a/tk/ui/slices.json（52 件，2× 原圖），圖在 a/tk/ui/*.webp。
 *           K.nine(名, x, y, w, h)：九宮格（四角固定、邊單向伸縮、中心雙向）。
 *           K.h3(名, x, y, w, h)：左右三段（整張依高度等比縮放，左右端固定，中段拉長）；K.v3：上下三段。
 *           K.fix(名, x, y, w, h)：等比整張。K.icon(名, cx, cy, s)：圖示置中。
 *           邊距＝原圖像素÷2×（目標高÷原高×2）；目標小於邊距總和時整組等比縮小；切片邊界取整，避免透底。
 *           圖還沒載好：回傳 false，呼叫端用 K.fb（純色底）代替，不會空白。
 *           K.P＝和紙上的字色（墨、淡墨、茶、綠、朱）；K.L＝漆黑上的字色（和紙白、金、淡金、綠、朱）。
 * 依賴    : 00_core（G.ctx）
 */
G.MOD(3390, '408_tk_kit', (function () {
  'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, K = TK.KIT = {}, IM = {}; let SL = null, pend = null;
  K.P = { ink: '#1e1a17', sub: '#5a4a3a', acc: '#854f0b', ok: '#3b6d11', ng: '#b8352a', dim: '#8a7f70', row: 'rgba(133,79,11,.07)', row2: 'rgba(133,79,11,.13)', line: 'rgba(133,79,11,.25)' };
  K.L = { ink: '#efe6d2', sub: '#cdbfa6', acc: '#c9a45c', ok: '#9fd27a', ng: '#e8806c', dim: '#9a8c78', row: 'rgba(255,255,255,.04)', row2: 'rgba(255,255,255,.08)', line: 'rgba(201,164,92,.3)' };
  K.load = function () { if (SL) return Promise.resolve(); if (pend) return pend;
    pend = fetch('a/tk/ui/slices.json?v=' + G.VER).then(r => r.json()).then(j => { SL = j; for (const k in j) img(k); }).catch(e => { console.warn(e); pend = null; }); return pend; };
  function img(n) { let i = IM[n]; if (!i) { i = IM[n] = new Image(); i.src = 'a/tk/ui/' + n + '.webp?v=' + G.VER; } return i.complete && i.naturalWidth ? i : null; }
  K.ok = n => !!(SL && SL[n] && img(n));
  const c = () => G.ctx;
  function piece(im, sx, sy, sw, sh, dx, dy, dw, dh) { if (sw > 0 && sh > 0 && dw > 0 && dh > 0) c().drawImage(im, sx, sy, sw, sh, Math.round(dx), Math.round(dy), Math.ceil(dw), Math.ceil(dh)); }
  K.nine = function (n, x, y, w, h, k) { const s = SL && SL[n], im = s && img(n); if (!im) return false;
    const [t, r, b, l] = s.i; let q = (k || 0.5); const fit = Math.min(1, w / ((l + r) * q || 1), h / ((t + b) * q || 1)); q *= fit;
    const T = t * q, R = r * q, Bt = b * q, L = l * q, W = s.w, H = s.h, xs = [x, x + L, x + w - R, x + w], ys = [y, y + T, y + h - Bt, y + h], sxs = [0, l, W - r, W], sys = [0, t, H - b, H];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) piece(im, sxs[j], sys[i], sxs[j + 1] - sxs[j], sys[i + 1] - sys[i], xs[j], ys[i], xs[j + 1] - xs[j], ys[i + 1] - ys[i]);
    return true; };
  K.h3 = function (n, x, y, w, h) { const s = SL && SL[n], im = s && img(n); if (!im) return false;
    const q = h / s.h, l = s.i[3], r = s.i[1], fit = Math.min(1, w / ((l + r) * q || 1)), L = l * q * fit, R = r * q * fit;
    piece(im, 0, 0, l, s.h, x, y, L, h); piece(im, l, 0, s.w - l - r, s.h, x + L, y, w - L - R, h); piece(im, s.w - r, 0, r, s.h, x + w - R, y, R, h); return true; };
  K.v3 = function (n, x, y, w, h) { const s = SL && SL[n], im = s && img(n); if (!im) return false;
    const q = w / s.w, t = s.i[0], b = s.i[2], fit = Math.min(1, h / ((t + b) * q || 1)), T = t * q * fit, Bt = b * q * fit;
    piece(im, 0, 0, s.w, t, x, y, w, T); piece(im, 0, t, s.w, s.h - t - b, x, y + T, w, h - T - Bt); piece(im, 0, s.h - b, s.w, b, x, y + h - Bt, w, Bt); return true; };
  K.fix = function (n, x, y, w, h) { const im = SL && SL[n] && img(n); if (!im) return false; c().drawImage(im, x, y, w, h); return true; };
  K.icon = function (n, cx, cy, s) { const im = img(n); if (!im) return false; c().drawImage(im, cx - s / 2, cy - s / 2, s, s); return true; };
  const TINT = {};   /* 深色底上的圖示：整張染成淺色（交接說明：放漆黑底時用透明通道染亮） */
  K.iconL = function (n, cx, cy, s, col) { const im = img(n); if (!im) return false; col = col || '#e8d4a0'; const k = n + col; let t = TINT[k];
    if (!t) { t = TINT[k] = document.createElement('canvas'); t.width = im.naturalWidth; t.height = im.naturalHeight; const g = t.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, t.width, t.height); }
    c().drawImage(t, cx - s / 2, cy - s / 2, s, s); return true; };
  K.fb = function (x, y, w, h, fill, line, r) { const g = c(); g.fillStyle = fill; G.rr(x, y, w, h, r || 4); g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = 1; G.rr(x + .5, y + .5, w - 1, h - 1, r || 4); g.stroke(); } };
  /* 常用組合 */
  K.washi = (x, y, w, h) => K.nine('ui_panel_washi', x, y, w, h, 0.4) || K.fb(x, y, w, h, '#efe6d2', '#1a0f0c', 6);
  K.lacquer = (x, y, w, h) => K.nine('ui_panel_lacquer', x, y, w, h, 0.4) || K.fb(x, y, w, h, '#1a0f0c', '#c9a45c', 6);
  K.dialog = (x, y, w, h) => K.nine('ui_dialog', x, y, w, h, 0.4) || K.washi(x, y, w, h);
  K.bar = function (x, y, w, h, k, col) { const g = c(); if (!col && TK.U2 && TK.U2.meta && TK.U2.draw('u2_bar_bg', x, y, w, h)) { const kk = Math.max(0, Math.min(1, k || 0)); if (kk > 0.01) { g.save(); g.beginPath(); g.rect(x, y, w * kk, h); g.clip(); TK.U2.draw('u2_bar_fill', x, y, w, h); g.restore(); } return; }   /* r3.826：數值條新圖（未指定顏色時） */ g.fillStyle = 'rgba(30,20,14,.55)'; G.rr(x + 2, y + 2, w - 4, h - 4, h / 2); g.fill();
    const fw = Math.max(0, Math.min(1, k)) * (w - 5); if (fw > 0) { if (col) { g.fillStyle = col; G.rr(x + 2.5, y + 2, fw, h - 4, h / 2); g.fill(); } else K.h3('ui_bar_fill', x + 2.5, y, Math.max(h, fw), h) || (g.fillStyle = '#c9a45c', g.fillRect(x + 2.5, y + 2, fw, h - 4)); }
    K.h3('ui_bar_frame', x, y, w, h); };
})();
}));

/* ■ 413_tk_ui
 * 說明    : 天下爭霸——第 1 批畫面與操作。
 *           選勢力（22 家卡片、讀檔）→ 天下圖 ⇄ 區域圖；頂列（年月日、5 種資源、系統）；指令列（內政、人事、外交、軍事、出征、結束回合）；
 *           據點資訊卡（左下）；面板：領地一覽、城（4 項開發、建築格、本丸、城主、委任）、據點（產出建物、據點等級、升分城）、選武將、選建物、武將一覽、系統（存讀檔、回首頁）。
 *           外交、軍事、出征第 2 批才開放（點了提示）。
 *           操作：點一下＝選取／執行（放開時才算，拖過就不算）；拖曳＝平移地圖或捲動清單；滾輪、雙指＝縮放地圖；Esc＝關面板／回上一層。
 *           按鈕採「每格重建」：畫的同時登記，點擊時找最上層命中；面板開著時底下的按鈕不登記（不會點穿）。
 * 依賴    : 400–404、402_tk_map（TK.MAP）、00_core（G.txt、G.rr）、04_ui（G.UI.toast）
 */
G.MOD(3440, '413_tk_ui', (function () {
  'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, U = TK.UI = {}, M = TK.MAP, V = U.V = { scr: 'sel', reg: null, site: null, pnl: null, sc: 0 };
  const K = TK.KIT, C = {};   // 目前字色：地圖／漆黑上用 K.L，和紙面板裡用 K.P（frame 切換）
  function setPal(q) { C.ink = q.ink; C.sub = q.sub; C.gold = q.acc; C.dim = q.dim; C.red = q.ng; C.ok = q.ok; C.row = q.row; C.row2 = q.row2; C.line = q.line; }
  setPal(K.L); const WOOD = '#2a1a0c';
  const BODY = ['統', '武', '智', '政', '魅'];
  let B = [], reg = true; U._hits = () => B;   /* tools/check_ui.js 用：這一格登記的點擊區 */ const ptr = new Map(); let pinch = null, maxSc = 0;
  const ctx = () => G.ctx, S = () => TK.S, D = () => TK.D, pf = () => TK.S.pf;
  const toast = t => G.UI.toast(t);
  const res = r => (r === true ? true : (toast(r), false));

  /* ---------- 小工具 ---------- */
  function box(x, y, w, h, fill, line, r) { const c = ctx(); c.fillStyle = fill; G.rr(x, y, w, h, r || 4); c.fill(); if (line) { c.strokeStyle = line; c.lineWidth = 1; G.rr(x + .5, y + .5, w - 1, h - 1, r || 4); c.stroke(); } }
  const BTN_MAX = 180;   /* 按鈕最大寬度：超過就置中縮到 180（o.wide 可例外） */
  function btn(x, y, w, h, label, f, o) { o = o || {}; if (w > BTN_MAX && !o.wide) { x += (w - BTN_MAX) / 2; w = BTN_MAX; } const off = !!o.off, sk = o.sk, im = sk ? sk + (o.on ? '_p' : off ? '_off' : '_n') : off ? 'ui_btn_wood_off' : (o.on || o.main) ? 'ui_btn_wood_sel' : 'ui_btn_wood_n';   /* o.sk＝換一套三態底圖（例：nego_mat） */   /* 木札按鈕（一般／選中／停用） */
    const nu = !sk && TK.U2 && TK.U2.meta && TK.U2.img('u2_btn_sub_n');   /* r3.826：舊版面的按鈕也換成新圖（主鍵深藍、次鍵和紙、選中＝深藍） */
    const pr = nu && !off && V.press && V.press.x >= x && V.press.x <= x + w && V.press.y >= y && V.press.y <= y + h; if (nu) TK.U2.draw(off ? (o.main ? 'u2_btn_main_off' : 'u2_btn_sub_off') : (o.main || o.on) ? (pr ? 'u2_btn_main_p' : 'u2_btn_main_n') : pr ? 'u2_btn_sub_p' : 'u2_btn_sub_n', x, y, w, h); else if (!K.h3(im, x, y, w, h)) box(x, y, w, h, off ? '#8a8378' : o.on || o.main ? '#e8b860' : '#d9a868', '#6a4a20', o.r);
    const s = o.fs || 11, ic = o.icon && h >= 20 ? Math.min(h - 6, 20) : 0; if (ic) K.icon(o.icon, x + 10 + ic / 2, y + h / 2, ic);
    let fz = s; { const c = ctx(), aw = w - 14 - ic; c.font = `900 ${fz * G.FS()}px ${G.FONT}`; const tw0 = c.measureText(label).width; if (tw0 > aw) fz = Math.max(9, Math.floor(fz * aw / tw0 * 10) / 10); }   /* 字放不下先縮字（最小 9），還不夠才截 */
    G.txt(fit(label, w - 14 - ic, fz), x + w / 2 + ic / 2, y + h / 2 + 1, fz, nu ? (off ? '#8a8270' : (o.main || o.on) ? '#f6ecd6' : '#2a1a10') : sk && o.on ? '#f0d896' : off ? '#4a4a48' : WOOD, 'center', nu ? G.FONT_S : G.FONT, 900);
    if (reg && f) B.push({ x, y, w, h, t: label, b: 1, f: off && !o.offTap ? (o.why ? () => toast(o.why) : null) : f }); }
  function hit(p, b) { return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h; }
  function clip(x, y, w, h, fn) { const c = ctx(); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); try { fn(); } finally { c.restore(); } }
  function fit(t, w, s) { const c = ctx(); c.font = `700 ${s * G.FS()}px ${G.FONT}`; if (c.measureText(t).width <= w) return t; while (t.length > 1 && c.measureText(t + '…').width > w) t = t.slice(0, -1); return t + '…'; }
  const fname = f => (f ? D().FB[f].n : '野怪');
  const regName = r => D().R[r].n;
  const ownTxt = r => { const o = TK.regOwner(r); return o ? fname(o) + '領' : D().RS[r].every(i => !S().X[i].o) ? '野怪占領' : '多方／未統一'; };

  U.open = function (scr) { U.histOn(); V.scr = scr; V.pnl = null; V.sc = 0; if (scr === 'sel') { V.pick = null; V.selCam = null; V.selIn = 0; V.selP = null; V.saves = ['auto', 1, 2, 3].map(k => [k, TK.peek(k)]); } if (scr === 'world') goWorld(); };
  function panel(p) { V.pnl = p; V.sc = 0; }
  function goRegion(r, site, from) { V.scr = 'region'; V.reg = r; V.site = site || null; V.wsel = null; V.army = null; V.pnl = null; const s = site && D().S[site], a = from && M.arrival(r, from); M.focus(s ? [s.xy] : a ? [a] : D().RS[r].map(id => D().S[id].xy)); }   // 從相鄰區過來：鏡頭對準回程口內側的落點
  function goWorld(r) { V.scr = 'world'; V.site = null; V.army = null; V.wsel = null; const xy = D().R[r || D().S[S().F[pf()].capId].r].xy; M.focus([xy], 1.6); }

  /* 給其他畫面檔（416）用的元件 */
  /* 資源顯示（天下圖頂列、城內頂列共用）：上色圓底＋圖示＋「金」字＋數字（＋收支） */
  const RCOL = { gold: '#e0b23a', food: '#9cc25a', wood: '#b07a45', stone: '#a9a9b4', iron: '#7f9bc0' }, RICO = { gold: 'icon_gold', food: 'icon_food', wood: 'icon_wood', stone: 'icon_stone', iron: 'icon_iron' };
  function resChip(r, x, cy, v, d, cmp) { const c = ctx(); if (TK.U2 && TK.U2.draw('u2_res_' + r, x - 2, cy - 12, 24, 24)) {} else {   /* r3.826：資源改用新圖示 */ c.save(); c.beginPath(); c.arc(x + 10, cy, 10, 0, 7); c.fillStyle = RCOL[r]; c.fill(); c.lineWidth = 1.2; c.strokeStyle = 'rgba(255,240,200,.85)'; c.stroke(); c.restore();
    if (!K.icon(RICO[r], x + 10, cy, 15)) G.txt(TK.RN[r], x + 10, cy + 0.5, 11, '#2a1a0c', 'center', G.FONT_S, 900); }
    c.font = `900 ${12 * G.FS()}px ${G.FONT_S}`; const lw = cmp ? -3 : c.measureText(TK.RN[r]).width, vx = x + 24 + lw + 3, vt = v >= 10000 ? (Math.floor(v / 1000) / 10) + '萬' : String(Math.floor(v));   /* r3.825：cmp＝窄畫面，只留圖示＋數值 */   /* 數值接在字後面量寬，大字也不疊 */
    if (!cmp) G.txt(TK.RN[r], x + 24, cy + 0.5, 12, RCOL[r], 'left', G.FONT_S, 900); G.txt(vt, vx, cy + (d ? -5 : 0.5), 12, '#f6ecd6', 'left', G.FONT, 900);
    let vw = (c.font = `900 ${12 * G.FS()}px ${G.FONT}`, c.measureText(vt).width); if (d) { const dt = (d > 0 ? '+' : '') + d; G.txt(dt, vx, cy + 8, 10, d > 0 ? '#a8d888' : '#e8806c', 'left', G.FONT, 900); c.font = `900 ${10 * G.FS()}px ${G.FONT}`; vw = Math.max(vw, c.measureText(dt).width); }
    return vx + vw - x; }
  U.ext = {}; U.goRegion = (...a) => goRegion(...a);   /* r3.826：435 領地一覽用 */ U.kit = { resChip: (...a) => resChip(...a), frame: (...a) => frame(...a), btn: (...a) => btn(...a), box: (...a) => box(...a), fit: (...a) => fit(...a), clip: (...a) => clip(...a), scrollBox: (...a) => scrollBox(...a), slider: (...a) => slider(...a), para: (...a) => para(...a), panel: q => panel(q), toast, res, C, reg: () => reg, push: o => { if (reg) B.push(o); }, setReg: v => { reg = v; }, sealBtn: (...a) => sealBtn(...a), secHead: (...a) => secHead(...a), back: () => closePanel(), maxSc: v => { maxSc = v; }, repTxt: e => repTxt(e) };
  U.step = function () { if (V.pnl && V.pnl.k === 'war' && TK.WAR) TK.WAR.step(); else clock(); };

  /* ======================= 時間：進行／暫停、速度、跳到下件事 =======================
   * V.run＝進行中；V.skip＝跳到下件事（不等，一路跑到有事為止，最多 60 天）。開著任何面板、地圖卡、打仗時，時間都停住。
   * 自動停（V.run 關掉）：接敵、敵軍來襲、來使、浪人來訪。其他事情寫在右側通知，不打斷。 */
  const SPD = [1, 2, 4];
  V.spd = (() => { try { return SPD.includes(+localStorage.getItem('tk_spd')) ? +localStorage.getItem('tk_spd') : 1; } catch (e) { return 1; } })();
  const setSpd = () => { V.spd = SPD[(SPD.indexOf(V.spd) + 1) % SPD.length]; try { localStorage.setItem('tk_spd', V.spd); } catch (e) { } };
  const held = () => !!(!S() || V.scr === 'sel' || V.pnl || V.more || V.site || V.wsel || (V.army && S().A.some(a => a.id === V.army)) || (S().pend || []).length || (TK.LIVE && TK.LIVE.on));
  const stopRun = () => { V.run = 0; V.skip = 0; };
  function toggleRun() { if ((S().pend || []).length && TK.WAR) { TK.WAR.next(); return; } if (V.skip) { V.skip = 0; V.run = 0; return; } V.run = V.run ? 0 : 1; V.ck = 0; if (V.run) { V.wsel = null; V.site = null; V.army = null; } }
  function skipRun() { if ((S().pend || []).length && TK.WAR) { TK.WAR.next(); return; } V.wsel = null; V.site = null; V.army = null; V.skip = 60; V.run = 0; V.ck = 0; }
  function clock() { if (!(V.run || V.skip) || held()) return; V.ck = (V.ck || 0) + 1; if (V.ck < (V.skip ? 3 : 60 / V.spd)) return; V.ck = 0; dayTick(); }
  U.clock = { run: toggleRun, skip: skipRun, tick: () => dayTick(), stop: stopRun, held, note: (t, o) => note(t, o) };
  /* 使者、訪才、探索隊到了：開對應的畫面（使者當天開始辦事，辦完再走回來） */
  function arrivals() { const q = TK.TRIP && TK.TRIP.wait(); if (q) { TK.TRIP.done(q); const h = S().H[q.d.t || ''], e = q.n;
      if (q.k === 'visit') { if (!h || h.dead || h.cap || h.f) { note((q.d.t || '') + (h && h.f === pf() ? ' 已經是我們的人' : ' 已經投靠別家'), { col: '#ffb0a0' }); return true; } if (h.at !== q.to) { note(e + ' 撲空，' + q.d.t + ' 已經離開' + M.siteName(q.to), { col: '#ffb0a0' }); if (TK.rnd() < 0.6) { TK.wildKnow(pf(), q.d.t); note('打聽到 ' + q.d.t + ' 去了' + M.siteName(h.at), { f: siteGo(h.at) }); } return true; } TK.NEGO.open('hire', { t: q.d.t, env: e, trip: 1 }); return true; }
      const g = q.d.g, a = q.d.act, ok = S().F[g] && S().F[g].alive ? TK.dipOk(pf(), g, a, q.d.arg) : fname(g) + '已經滅亡'; if (ok !== true) { note(e + ' 出使' + fname(g) + '：' + ok, { col: '#ffb0a0' }); return true; }
      if (a === 'meet' || a === 'sur' || (TK.DEAL && TK.DEAL.acts.includes(a))) { TK.NEGO.open('dip', { g, act: a, env: e, arg: q.d.arg, trip: 1, back: null }); return true; }
      const r = TK.dip(pf(), g, a, e, q.d.arg); if (r !== true && r !== false) { note(e + '：' + r, { col: '#ffb0a0' }); return true; } const okk = r === true, k = a + (okk ? '_ok' : '_ng'), lead = D().FB[g].lead, AN = { gift: '送禮', split: '離間', sur: '歸順' };
      if (!(TK.CL && TK.CL.scene && TK.CL.scene(a === 'split' && okk ? { f: g, L: e, R: lead, side: 'L', k, back: null } : { f: g, L: e, R: lead, pre: ['L', 'env'], v: { A: AN[a] || '' }, k, back: null }))) note(fname(g) + (okk ? '：同意了' : ' 拒絕了')); return true; }
    const x = TK.EXP && TK.EXP.arrived && TK.EXP.arrived(); if (x) { panel({ k: 'confirm', t: '探索隊到了' + M.siteName(x.tgt), sub: x.H.join('、') + '　' + TK.teams(x.tr) + ' 隊　' + (x.xp.m === 'trial' ? '試煉 Lv' + x.xp.lv : TK.EXP.PUR[x.xp.pur][0]), yes: '開始', no: '撤回', f: () => { V.pnl = null; TK.EXP.begin(x); }, nof: () => { TK.recall(x); V.pnl = null; } }); return true; } return false; }
  /* 右側通知：一則 5 秒，最多 5 則；點了去看那座城／那個人 */
  function note(t, o) { o = o || {}; const L = V.nt = V.nt || []; L.push(Object.assign({ t, t0: performance.now(), d: TK.day() }, o)); if (L.length > 5) L.shift(); }
  const siteGo = id => () => { stopRun(); goRegion(D().S[id].r, id); };
  function dayTick() { const s = S(), mine0 = new Set(TK.sitesOf(pf())); if (TK.INTEL && TK.INTEL.check()) { stopRun(); return; } const ev = TK.nextDay();
    if (!ev) { stopRun(); if (TK.INTEL && TK.INTEL.check()) return; if ((s.pend || []).length && TK.WAR) TK.WAR.next(); else toast('已到第 50 年，天下爭霸結束'); return; }
    let hit = 0; const f = s.F[pf()];
    if (s.d === 0) { TK.save('auto'); V._ec = 1; if (s.t % 3 === 0) { const m0 = V.mon && V.mon.pf === pf() ? V.mon.r : null; if (m0) { const d = ['gold', 'food'].map(r => [r, Math.round(f.res[r] - m0[r])]); note('上月　' + d.map(q => TK.RN[q[0]] + (q[1] >= 0 ? ' +' : ' ') + q[1].toLocaleString('en-US')).join('　'), { col: d.some(q => q[1] < 0) ? '#ffb0a0' : '#e8dcc0' }); } V.mon = { pf: pf(), r: Object.assign({}, f.res) }; }
      const lost = (s.LG || []).filter(e => e.k === 'store' && e.t === s.t - 1).reduce((a, e) => a + Object.values(e.lost || {}).reduce((x, y) => x + y, 0), 0); if (lost && !(s.lsN > s.t)) s.lsN = s.t + 9, note('倉庫放不下，損失 ' + Math.round(lost), { col: '#ffb0a0', f: () => panel({ k: 'trade', tab: 'mk' }) }); }
    if (!V.mon || V.mon.pf !== pf()) V.mon = { pf: pf(), r: Object.assign({}, f.res) };
    /* 差事做完：成果寫在通知，大成功金字 */
    for (const o of (s.jr || []).splice(0)) { hit = 1; note(o.n + (o.big ? '　大成功　' : '　') + o.res.join('、'), { col: o.big ? '#ffd76a' : null, f: o.id && s.X[o.id] ? () => { stopRun(); if (s.X[o.id].city) { goRegion(D().S[o.id].r, o.id); panel({ k: 'city', id: o.id }); } else goRegion(D().S[o.id].r, o.id); } : null }); }
    const EM = { tech: q => '研發「' + q.n + '」Lv' + q.to, lvup: q => q.n + ' 升到 Lv' + q.lv, trait: q => q.n + ' 得到特性「' + q.t + '」', learn: q => q.n + ' 學會「' + q.t + '」', arrive: q => q.n + (q.bk ? ' 回到' : ' 到了') + M.siteName(q.id), defect: q => q.n + ' 離開了', annex: q => fname(q.f) + ' 勸降了 ' + fname(q.g), alEnd: q => '與' + fname(q.g) + '的同盟到期', aiBreak: q => fname(q.f) + ' 撕毀了同盟', tri: q => (q.out ? '進貢給' + fname(q.f) : fname(q.f) + ' 進貢') + ' 金 ' + q.v, pmOk: q => fname(q.f) + '：感謝出兵相助', pmFail: q => fname(q.f) + '：答應的出兵沒有兌現', ms: q => q.n + '　' + TK.JOB.MSN[q.m] + (q.ok ? '完成　' + (q.g > 1 ? q.u + ' +' + Math.round(q.g) : q.u) : '期限到了，沒做完') + (q.up ? '　升任' + q.up : '') };
    for (const [id, q] of ev) { if (EM[q.k]) { note(EM[q.k](q), { f: q.id && D().S[q.id] ? siteGo(q.id) : null, col: q.k === 'defect' || q.k === 'aiBreak' || (q.k === 'ms' && !q.ok) ? '#ffb0a0' : q.k === 'ms' ? '#ffd76a' : null }); if (q.k !== 'lvup') hit = 1; } else if (id && !q.sup) { note(M.siteName(id) + '　' + qName(q) + ' 完成', { f: siteGo(id) }); hit = 1; } }
    if ((s.fr || []).length) hit = 1;
    const R = []; for (const e of s.rep || []) { if (e.k === 'arv') { if (e.n) note('部隊 ' + e.n + ' 隊' + (e.bk ? '回到' : '到了') + M.siteName(e.id), { f: siteGo(e.id) }); hit = 1; } else if (e.k !== 'supd' && e.k !== 'besd') R.push(e); }
    for (const e of (s.LG || []).slice(-6)) if (e.k === 'rin' && e.t === s.t && !e._n) { e._n = 1; note(e.hn + ' 來到' + M.siteName(e.id), { col: '#ffd76a', f: siteGo(e.id) }); hit = 1; }
    for (const e of s.rep || []) if (e.k === 'supd') { hit = 1; note('糧送到了' + (e.id ? M.siteName(e.id) : ' ' + e.to + ' 的部隊') + '，多撐 ' + e.n + ' 日', { col: '#ffd76a' }); } else if (e.k === 'besd') { hit = 1; stopRun(); note(M.siteName(e.id) + ' 糧道被斷，剩餘 ' + TK.storeDays(e.id) + ' 日', { col: '#ffb0a0', f: siteGo(e.id) }); }
    for (const id in s.X) { const q = s.X[id].sup; if (q && s.X[id].o === pf() && TK.besieger(id) && q.n <= 10 && (q.w == null || (q.n <= 0 && q.w > 0))) { q.w = q.n; hit = 1; stopRun(); note(M.siteName(id) + (q.n > 0 ? ' 存糧剩餘 ' + q.n + ' 日' : ' 斷糧，守軍逃散'), { col: '#ffb0a0', f: siteGo(id) }); } }
    for (const a of s.A) if (a.f === pf() && a.mode === 'bes' && s.X[a.tgt].sup) { const z = s.X[a.tgt].sup; if (z.n <= 0 && !z.nt) { z.nt = 1; hit = 1; note(M.siteName(a.tgt) + ' 城裡斷糧了', { col: '#ffd76a', f: () => { stopRun(); goRegion(D().S[a.tgt].r, a.tgt); V.site = null; V.army = a.id; } }); } }
    /* 敵軍來襲：第一次發現就停下來 */
    const th = TK.threats ? TK.threats() : [], seen = s.thS = s.thS || {}; let nw = null; for (const a of th) if (!seen[a.id]) { seen[a.id] = 1; nw = nw || a; } for (const k in seen) if (!s.A.some(a => a.id === +k)) delete seen[k];
    if (nw) { hit = 1; stopRun(); V.warn = { t: performance.now(), L: th.map(a => fname(a.f) + ' → ' + M.siteName(a.tgt)) }; }
    if (V.skip && (--V.skip <= 0 || hit)) V.skip = 0;
    if ((s.pend || []).length && TK.WAR) { stopRun(); TK.WAR.ev = R; TK.WAR.next(); }   /* 跟我方有關的仗：先一場場選觀戰／快進，打完再一起看戰報 */
    else if (R.length) { stopRun(); panel({ k: 'report', L: R }); } else if (s.P.some(q => q.by === pf()) && s.d === 0) { stopRun(); panel({ k: 'pris' }); }
    if ((s.prop || []).length) stopRun();
    if ((TK.TRIP && TK.TRIP.wait()) || (TK.EXP && TK.EXP.arrived && TK.EXP.arrived())) { V.skip = 0; if (!V.pnl && !(s.pend || []).length) arrivals(); }
    if (TK.CL && TK.CL.showBig) TK.CL.showBig(); }

  /* ======================= 繪製 ======================= */
  U.draw = function () { if (V._ec && !V.pnl && !(S().pend && S().pend.length) && TK.INTEL) { V._ec = 0; TK.INTEL.check(); } B = []; const c = ctx(); c.fillStyle = '#0d0b10'; c.fillRect(0, 0, G.LW, G.LH);
    if (V.pnl && V.pnl.k === 'war') { reg = true; drawPanel(); return; }   // 即時戰鬥：只畫戰場
    if (V.scr === 'sel') { reg = !V.pnl; if (U.selDraw && TK.U2 && TK.U2.meta && TK.CARD.btn) U.selDraw(); else drawSel();   /* r3.827：選勢力改新版（435） */ reg = true; if (V.pnl) drawPanel(); return; }
    if (!S()) { U.open('sel'); return; }
    reg = !V.pnl;
    for (const a of S().A) a._s = null;
    if (V.scr === 'world') { M.drawWorld(V.wsel); M.drawArmiesWorld(V.army); } else { M.drawRegion(V.reg, V.site); M.drawArmiesRegion(V.reg, V.army); }
    if (M.drawEvents) M.drawEvents(V.scr, V.reg, o => { if (o.r) o.f = () => goRegion(o.r); if (reg && !V.more) B.push(o); });   /* 城裡有人來訪、出事：地圖上點得到 */
    drawHud(); if (!V.site && !V.army && !(V.scr === 'world' && V.wsel)) drawMini(); if (V.scr === 'region') drawRegionBar(); if (!V.more && !V.army && !V.site && !V.wsel) V.ctK = null;   /* 沒有地圖卡：下次打開回到第一頁 */
    if (V.more) {} else if (V.army && S().A.some(a => a.id === V.army)) drawArmyCard(V.army); else if (V.site && V.scr === 'region') drawCard(V.site); else if (V.scr === 'world' && V.wsel) drawRegCard(V.wsel);   /* 同一時間只有一張卡 */
    if (!V.pnl && S().prop && S().prop.length && U.ext.prop && V.propHide !== S().t) V.pnl = { k: 'prop' };
    if (!V.pnl && U.ext.v2alarm && TK.CARD && S().alarmT !== TK.day() && !(S().pend && S().pend.length) && !(TK.LIVE && TK.LIVE.on)) { S().alarmT = TK.day(); const sn9 = S().alS = S().alS || {}, L = TK.CARD.alarms().filter(q => { const lv = q.t <= 5 ? 2 : 1, k = q.A.join('+'); if ((sn9[k] || 0) >= lv) return false; sn9[k] = lv; return true; }); if (L.length) { stopRun(); V.pnl = { k: 'v2alarm', L, i: 0 }; } }   /* r3.826：告急卡——發現敵軍 30 天內會到時跳一次，剩 5 天再提醒一次（支援／攔截／撤離／自動） */   /* 電腦的外交提議（417）：沒有別的面板時跳出來 */
    reg = true; if (V.pnl) drawPanel(); };

  /* ---------- 選勢力 ---------- */
  U.selStart = () => { TK.newGame(V.pick, (Date.now() & 0x7fffffff) || 7); TK.save('auto'); U.open('world'); toast(TK.timeTxt() + '　' + D().FB[pf()].n + ' 起兵'); };
  function drawSel() { const c = ctx(), F = D().F, x0 = 16 + G.SAFE.l, y0 = 50, PW = Math.min(300, G.LW * 0.36), GW = G.LW - x0 * 2 - PW - 12, cols = Math.max(2, Math.min(4, Math.floor(GW / 120))), gap = 6,   /* r3.825：每格至少 120 寬，名稱不截斷 */ w = (GW - gap * (cols - 1)) / cols;   /* 左：勢力卡；右：勢力主半身像＋介紹 */
    const bg = M.img('tenka_world'); if (bg) { const k = Math.max(G.LW / 1792, G.LH / 1024); c.drawImage(bg, (G.LW - 1792 * k) / 2, (G.LH - 1024 * k) / 2, 1792 * k, 1024 * k); } c.fillStyle = 'rgba(10,6,4,.62)'; c.fillRect(0, 0, G.LW, G.LH);
    if (!K.h3('ui_title_plate', x0, 8, 260, 34)) box(x0, 8, 260, 34, '#1a0f0c', '#c9a45c'); G.txt('天下爭霸　選擇勢力', x0 + 130, 25.5, 15, '#f0d896', 'center', G.FONT_S, 900);
    const by = G.LH - 46 - G.SAFE.b, gh = by - 10 - y0, rows = Math.ceil(F.length / cols), hh = Math.max(38, Math.min(46, (gh - gap * (rows - 1)) / rows)), tot = rows * (hh + gap);
    if (!V.pick) V.pick = F[0].id;
    scrollBox(x0, y0, GW, gh, tot, oy => F.forEach((f, i) => { const x = x0 + (i % cols) * (w + gap), y = y0 + Math.floor(i / cols) * (hh + gap) - oy, on = V.pick === f.id; if (y + hh < y0 || y > y0 + gh) return;
      if (!K.nine('ui_slot_frame', x, y, w, hh, 0.35)) box(x, y, w, hh, '#efe6d2', '#c9a45c');
      if (on) { const g = ctx(); g.strokeStyle = '#b8352a'; g.lineWidth = 2.5; G.rr(x + 1, y + 1, w - 2, hh - 2, 5); g.stroke(); }
      M.crest(x + 21, y + hh / 2, 14, f.col, M.crestOf(f.id));
      G.txt(fit(f.n, w - 46, 15), x + 41, y + 15, 15, K.P.ink, 'left', G.FONT_S, 900); G.txt(fit(f.lead, w - 46, 12), x + 41, y + 33, 12, K.P.sub);
      if (reg && y >= y0 - 2 && y + hh <= y0 + gh + 2) B.push({ x, y, w, h: hh, t: f.n, f: () => { V.pick = f.id; } }); }));
    /* 右：詳情 */ const f = V.pick && D().FB[V.pick], px = G.LW - x0 - PW, py = y0, ph = by - 10 - py;
    if (!K.nine('ui_panel_washi', px, py, PW, ph, 0.4)) box(px, py, PW, ph, '#efe6d2', '#c9a45c');
    if (f) { const bs = Math.min(120, ph * 0.46, PW * 0.34), hs = D().H.filter(h => h.f === f.id).map(h => h.n).filter(n => n !== f.lead), hb = D().HB[f.lead];
      if (TK.CL && TK.CL.drawBust) TK.CL.drawBust(hb && hb.bu, f.lead, px + 10, py + 10, bs, false, false); else TK.PORT.draw(f.lead, px + 10, py + 10, bs, bs);
      const tx = px + bs + 22; M.crest(tx + 12, py + 26, 13, f.col, M.crestOf(f.id)); G.txt(fit(f.n, PW - bs - 60, 18), tx + 32, py + 27, 18, K.P.ink, 'left', G.FONT_S, 900);
      G.txt('勢力主', tx, py + 56, 12, K.P.sub); G.txt(fit(f.lead, PW - bs - 80, PW < 240 ? 13 : 15), tx + 48, py + 56, PW < 240 ? 13 : 15, K.P.ink, 'left', G.FONT_S, 900);   /* r3.825：窄畫面半身像縮小，名稱不截斷 */
      G.txt('領地　' + f.reg.length + ' 區', tx, py + 80, 13, K.P.ink); G.txt('武將　' + (hs.length + 1) + ' 人', tx, py + 100, 13, K.P.ink);
      let yy = py + Math.max(bs, 92) + 26; yy += para(f.d || '', px + 14, yy, PW - 28, 13, K.P.ink, 19) * 19 + 8;
      if (hs.length && yy < py + ph - 24) { G.txt('武將', px + 14, yy, 12, K.P.acc, 'left', G.FONT_S, 900); para(hs.join('、'), px + 52, yy, PW - 66, 12, K.P.sub, 17); } }
    K.lacquer(x0, by - 4, G.LW - x0 * 2, 42);
    btn(G.LW - x0 - 170, by + 2, 160, 32, f ? '以「' + f.n + '」開始' : '開始', () => U.selStart(), { main: 1, off: !f, why: '先選一個勢力', fs: 14 });
    btn(G.LW - x0 - 282, by + 2, 104, 32, '讀取存檔', () => panel({ k: 'load' }), { fs: 13 });
    btn(G.LW - x0 - 394, by + 2, 104, 32, '返回首頁', () => TK.exit(), { fs: 13 }); }

  /* ---------- 頂列、指令列 ---------- */
  /* ---------- r3.826：天下圖新版介面（依 WarCouncil 02_M）：頂列墨條、右上勢力、左側待辦墨籤、左下半身像＋小地圖、底列圓形功能鍵＋更多、右下選中墨條＋進城＋結束回合 ---------- */
  const KN = n => n <= 10 ? '〇一二三四五六七八九十'[n] : String(n);
  const MORE = [['研發', 'u2_ic_kenkyu', '查看研發點與研究進度', () => panel({ k: 'tech', br: 'nai' })], ['貿易', 'u2_ic_boeki', '市場行情、商人、通商與軍需', () => panel({ k: 'trade', tab: 'mk' })], ['出征', 'u2_ic_shussei', '合戰、探索、試煉與守城', () => panel({ k: 'tgts' })], ['情報', 'u2_ic_joho', '各勢力情報、排行與年表', () => panel({ k: 'intel' })]];
  const MAIN = [['內政', 'u2_ic_naisei', () => panel({ k: 'list' })], ['人事', 'u2_ic_jinji', () => panel({ k: 'heroes' })], ['外交', 'u2_ic_gaiko', () => panel({ k: 'dipl' })], ['軍事', 'u2_ic_gunji', () => panel({ k: 'mil' })], ['更多', 'u2_ic_more', () => { V.more = { sel: 0, cam: Object.assign({}, M.cam), wsel: V.wsel }; V.wsel = null; }]];
  function medal(cx, cy, s, ic, label, on, fn) { const U2 = TK.U2; if (!U2.draw('u2_medal', cx - s / 2, cy - s / 2, s, s)) { const c = ctx(); c.fillStyle = '#1e2a50'; c.beginPath(); c.arc(cx, cy, s / 2, 0, 7); c.fill(); c.strokeStyle = '#c9a45c'; c.lineWidth = 2; c.stroke(); }
    if (on) U2.draw('u2_medal_on', cx - s * 0.56, cy - s * 0.56, s * 1.12, s * 1.12); U2.draw(ic, cx - s * 0.29, cy - s * 0.37, s * 0.58, s * 0.58);
    { const c = ctx(); c.save(); c.shadowColor = 'rgba(0,0,0,.9)'; c.shadowBlur = 4; if (label) G.txt(label, cx, cy + s * 0.31, Math.max(11, Math.round(s * 0.2)), '#f6ecd6', 'center', G.FONT_S, 900); c.restore(); }
    if (reg) B.push({ x: cx - s / 2, y: cy - s / 2, w: s, h: s, t: 'cmd_' + label, b: 1, f: fn }); }
  function drawHud2() { if (!V.more && ((V.army && S().A.some(a => a.id === V.army)) || (V.site && V.scr === 'region') || (V.scr === 'world' && V.wsel))) return;   /* 地圖卡開著：卡片自帶頂列，底列不畫 */
    const U2 = TK.U2, CARD = TK.CARD, fs = S().F[pf()], f = D().FB[pf()], T = G.SAFE.t, Lp = G.SAFE.l, Rp = G.SAFE.r, Bp = G.SAFE.b, W = G.LW, H = G.LH, c = ctx();
    /* 頂列：左邊墨色漸層＋戰印＋年季＋資源＋命令 */
    const nmT = f.n === f.lead ? f.n : f.n + '　' + f.lead, nz = W < 900 ? 15 : 17, nw2 = (c.font = `900 ${nz * G.FS()}px ${G.FONT_S}`, Math.min(W * 0.34, c.measureText(nmT).width + (W < 900 ? 84 : 140))), nix = W - 8 - Rp - 34 - 2 - nw2;   /* 右上勢力墨條的位置先算好，左邊資源排到它前面為止 */
    const big = v => v >= 100000 ? Math.floor(v / 10000) + '萬' : v >= 10000 ? (Math.floor(v / 1000) / 10) + '萬' : String(Math.floor(v)), its = ['gold', 'food', 'wood', 'stone', 'iron'].map(r => ['u2_res_' + r, big(fs.res[r]), TK.RN[r], r === 'gold' || r === 'food' ? '#e8c25a' : '#e6dcc4', fs.res[r]]), tt = TK.dateTxt();
    const sx = 8 + Lp, z1 = W < 900 ? 14 : 15; c.font = `900 ${z1 * G.FS()}px ${G.FONT_S}`; const dw = c.measureText(tt).width; c.font = `900 ${z1 * G.FS()}px ${G.FONT}`; const iw = its.map(q => 27 + Math.max(c.measureText(q[1]).width, 12)), room = nix - (sx + 42 + dw + 14) - 8, gp = Math.max(4, Math.min(16, (room - iw.reduce((a, v) => a + v, 0)) / 5)), need = sx + 42 + dw + 14 + iw.reduce((a, v) => a + v + gp, 0) + 8;
    { const g = c.createLinearGradient(0, 0, need + 40, 0); g.addColorStop(0, 'rgba(12,9,7,.86)'); g.addColorStop(Math.min(0.97, need / (need + 40)), 'rgba(12,9,7,.8)'); g.addColorStop(1, 'rgba(12,9,7,0)'); c.fillStyle = g; c.fillRect(0, T, need + 40, 40); }
    if (!U2.draw('u2_top_fade', 0, T, need, 40)) { const g = c.createLinearGradient(0, 0, need, 0); g.addColorStop(0, 'rgba(12,9,7,.9)'); g.addColorStop(1, 'rgba(12,9,7,0)'); c.fillStyle = g; c.fillRect(0, T, need, 40); }
    if (!U2.draw('u2_seal_round', sx, T + 4, 32, 32)) { c.fillStyle = '#9a2418'; c.beginPath(); c.arc(sx + 16, T + 20, 15, 0, 7); c.fill(); } G.txt('戰', sx + 16, T + 20.5, 15, '#f6e6d0', 'center', G.FONT_S, 900);
    { const cp = fs.capId; if (cp && reg) B.push({ x: sx, y: T + 2, w: 36, h: 36, t: 'home', b: 1, f: () => { V.wsel = null; goRegion(D().S[cp].r, cp); panel({ k: 'city', id: cp }); } }); }
    let x = sx + 42; G.txt(tt, x, T + 20.5, z1, '#f3e8d2', 'left', G.FONT_S, 900); x += dw + 14;
    /* 五種資源都寫名字：上面數量、下面名稱；一萬以上寫「萬」 */
    its.forEach((q, i) => { if (!U2.draw(q[0], x, T + 8, 24, 24)) K.icon(RICO[q[0].slice(7)] || 'icon_gold', x + 12, T + 20, 20); G.txt(q[1], x + 27, T + 14, z1, q[3], 'left', G.FONT, 900); G.txt(q[2], x + 27, T + 30, 10, '#cbbd9e', 'left', G.FONT_S, 900); x += iw[i] + gp; });
    /* 右上：勢力墨條＋系統鍵 */
    { const ss = 34, sxr = W - 8 - Rp - ss; medal(sxr + ss / 2, T + 20, ss, 'u2_ic_system', '', false, () => { sysTap(); panel({ k: 'sys' }); }); U._sysR = [sxr, T + 3, ss, ss];
      if (!U2.draw('u2_ink_strip', nix, T - 4, nw2, 50)) { c.fillStyle = 'rgba(12,9,7,.8)'; c.fillRect(nix, T + 6, nw2, 30); } G.txt(fit(nmT, nw2 - (W < 900 ? 34 : 50), nz), nix + nw2 / 2, T + 21, nz, '#f3e8d2', 'center', G.FONT_S, 900); }
    /* 左側待辦墨籤 */
    if (!V.pnl && !V.more) { const T2 = [['待決', (S().pend || []).length, () => TK.WAR && TK.WAR.next()], ['具申', TK.NEWS && TK.NEWS.gsCount ? TK.NEWS.gsCount() : 0, () => panel({ k: 'gushin' })], ['來使', (S().prop || []).length, () => { V.propHide = -1; panel({ k: 'prop' }); }], ['動向', TK.NEWS && TK.NEWS.nwCount ? TK.NEWS.nwCount() : 0, () => panel({ k: 'news' })]].filter(q => q[1]);
      T2.forEach(([t, n, fn], i) => { const tx = Lp, ty = (V.scr === 'region' ? 88 : 52) + T + i * 42, w2 = 132; if (!U2.draw('u2_ink_tag', tx - 6, ty, w2, 36)) { c.fillStyle = 'rgba(12,9,7,.82)'; c.fillRect(tx, ty + 3, w2 - 20, 30); } G.txt(t + '　' + KN(n), tx + 18, ty + 18.5, 16, i === 0 && t === '待決' ? '#e8c25a' : '#f3e8d2', 'left', G.FONT_S, 900); if (reg) B.push({ x: tx, y: ty, w: w2 - 16, h: 36, t: 'todo_' + t, f: fn }); }); }
    const by = H - 8 - Bp;   /* 底線 */
    /* 左下：小地圖貼角、半身像在上 */
    const mw = V.scr === 'region' ? 112 : 132, mh = Math.round(mw * 1024 / 1792), mx = 6 + Lp, my = by - mh; V._mini = [mx, my, mw, mh];
    { const bs = Math.min(H * 0.36, 170), bx = Lp - 6, byy = my - bs + 10; if (TK.CL && TK.CL.drawBust && !V.more) { c.save(); c.beginPath(); c.rect(0, 0, mx + mw + 60, my - 3); c.clip(); TK.CL.drawBust((D().HB[f.lead] || {}).bu, f.lead, bx, byy, bs, false, false); c.restore(); } }   /* 半身像只畫到小地圖框上緣，不壓框線 */
    /* 底列：圓形功能鍵（更多展開時換成 4 個次要鍵） */
    const xr = W - 10 - Rp - 178 - 8, s0 = Math.max(40, Math.min(64, H * 0.15, (xr - (mx + mw + 14)) / 5.8)), gap = s0 * 0.2, x0 = mx + mw + 14 + s0 / 2, cy = by - s0 / 2 - 2;   /* 圓鍵不壓到結束回合 */
    if (V.more) { const m = V.more, n = MORE.length, cx0 = W / 2 - (n - 1) * (s0 * 1.3 + gap) / 2, cy2 = H * 0.62; MORE.forEach(([t, ic, d, fn], i) => medal(cx0 + i * (s0 * 1.3 + gap), cy2, s0 * 1.3, ic, t, m.sel === i, () => { m.sel = i; }));
      const sd = MORE[m.sel], sw = Math.min(W * 0.6, 520), sy = cy2 + s0 * 0.9; if (!U2.draw('u2_ink_strip', W / 2 - sw / 2, sy, sw, 44)) { c.fillStyle = 'rgba(12,9,7,.8)'; c.fillRect(W / 2 - sw / 2, sy + 4, sw, 36); } G.txt(sd[0] + '　' + sd[2], W / 2, sy + 22, 16, '#f3e8d2', 'center', G.FONT_S, 900);
      const close = () => { const m2 = V.more; V.more = null; if (m2) { Object.assign(M.cam, m2.cam); V.wsel = m2.wsel; } };
      CARD.btn(Lp + 12, by - 36, 110, 34, '返回', close, { fs: 15 }); CARD.btn(W - Rp - 12 - 160, by - 36, 160, 34, '開啟' + sd[0], () => { const fn = sd[3]; close(); fn(); }, { main: 1, fs: 15 }); return; }
    MAIN.forEach(([t, ic, fn], i) => medal(x0 + i * (s0 + gap), cy, s0, ic, t, false, fn));
    /* 右下：選中墨條＋進城／出征＋結束回合 */
    { const ew = 178, ex = W - 10 - Rp - ew, eb = by - 36, cap = fs.capId, x1 = x0 + 4 * (s0 + gap) + s0 / 2 + 10; clockBtns(ex, eb, ew, 34);
      const xs = V.scr === 'region' ? null : cap, nw = 92; if (xs && ex - nw - 8 > x1) CARD.btn(ex - nw - 8, eb, nw, 34, '進城', () => { V.wsel = null; goRegion(D().S[xs].r, xs); panel({ k: 'city', id: xs }); }, { fs: 15 });
      if (xs) { const X0 = S().X[xs], t = M.siteName(xs) + '　' + (X0.cap ? '主城直轄' : X0.lord ? '城主 ' + X0.lord : '無城主'), sw = Math.min(W * 0.4, 340); if (eb - 50 > H * 0.5) { if (!U2.draw('u2_ink_strip', W - Rp - sw, eb - 48, sw, 40)) { c.fillStyle = 'rgba(12,9,7,.8)'; c.fillRect(W - Rp - sw, eb - 44, sw, 32); } G.txt(fit(t, sw - 60, 16), W - Rp - sw / 2, eb - 27.5, 16, '#f3e8d2', 'center', G.FONT_S, 900); } } } }
  function drawHud() { if (TK.U2 && TK.U2.meta && TK.CARD && !U.oldHud) { drawHud2(); drawWarn(); drawNotes(); if (!V.pnl && reg && !(S().pend || []).length) { if (arrivals()) {} else if ((S().tro || []).length) panel({ k: 'troff' }); else if (TK.CARDS && TK.CARDS.autoOpen && TK.CARDS.autoOpen()) panel({ k: 'v2cards' }); else if (TK.CL && TK.CL.ronPop && TK.CL.ronPop()) {} else { const k9 = TK.NEWS && TK.NEWS.pending(); if (k9) panel({ k: k9 }); else guide(); } } return; } const fs = S().F[pf()], f = D().FB[pf()], y = 2 + G.SAFE.t, x0 = 4 + G.SAFE.l, W = G.LW - x0 * 2;
    if (!K.h3('ui_topbar', x0, y, W, 30)) box(x0, y, W, 30, 'rgba(26,15,12,.92)', '#c9a45c');
    M.crest(x0 + 18, y + 15, 11, f.col, M.crestOf(f.id));
    G.txt(TK.timeTxt(), x0 + 38, y + 15.5, 12, '#f0d896', 'left', G.FONT_S, 900);
    { const cp = fs.capId; if (cp && reg) B.push({ x: x0, y, w: 30, h: 30, t: 'home', b: 1, f: () => { V.wsel = null; goRegion(D().S[cp].r, cp); panel({ k: 'city', id: cp }); } }); }   /* 點左上家紋：直接進主城 */
    const c0 = ctx(); c0.font = `900 ${12 * G.FS()}px ${G.FONT_S}`; let x = x0 + 38 + c0.measureText(TK.timeTxt()).width + 14;
    const xEnd = G.LW - x0 - 78; for (const r of TK.RES) { if (x + 60 > xEnd) break; x += resChip(r, x, y + 15, fs.res[r], 0) + 12; }   /* 上色圖示＋金／糧／木／石／鐵；量寬排，不壓到系統鈕 */
    if (TK.storeCap) { const t = '上限 ' + TK.storeCap(pf()); c0.font = `700 ${11 * G.FS()}px ${G.FONT}`; if (x + c0.measureText(t).width < xEnd) G.txt(t, x, y + 16, 11, K.L.sub, 'left', G.FONT, 700); }   /* 放得下才顯示倉庫上限 */
    U._sysR = [G.LW - x0 - 72, y + 2, 68, 28]; btn(G.LW - x0 - 72, y + 2, 68, 28, '系統', () => { sysTap(); panel({ k: 'sys' }); }, { fs: 13, icon: 'icon_cmd_system' });
    const bw = 72, gap = 4, L = [['內政', 'icon_cmd_naisei', () => panel({ k: 'list' })], ['人事', 'icon_cmd_jinji', () => panel({ k: 'heroes' })], ['外交', 'icon_cmd_gaiko', () => panel({ k: 'dipl' })], ['軍事', 'icon_cmd_gunji', () => panel({ k: 'mil' })], ['研發', 'icon_cmd_kenkyu', () => panel({ k: 'tech', br: 'nai' })], ['貿易', 'icon_cmd_boeki', () => panel({ k: 'trade', tab: 'mk' })], ['出征', 'icon_cmd_shussei', () => panel({ k: 'tgts' })], ['情報', 'icon_cmd_joho', () => panel({ k: 'intel' })]], by = G.LH - 40 - G.SAFE.b;
    const bw2 = Math.min(bw, Math.floor((G.LW - x0 * 2 - 74 - gap * (L.length - 1)) / L.length)), sm = bw2 < 64;   /* r3.825：窄畫面（邏輯寬 560）縮小按鈕，不讓內政、人事排到畫面外 */
    let bx = G.LW - x0 - (bw2 + gap) * L.length - 70;
    for (const [n, ic, fn] of L) { btn(bx, by, bw2, 36, n, fn, { off: !fn, fs: sm ? 12 : 14, icon: sm ? null : ic }); bx += bw2 + gap; }
    clockBtns(G.LW - x0 - 172, by - 42, 168, 34);
    if (!V.pnl) { const T2 = [['待決', (S().pend || []).length, () => TK.WAR && TK.WAR.next()], ['具申', TK.NEWS && TK.NEWS.gsCount ? TK.NEWS.gsCount() : 0, () => panel({ k: 'gushin' })], ['來使', (S().prop || []).length, () => { V.propHide = -1; panel({ k: 'prop' }); }], ['動向', TK.NEWS && TK.NEWS.nwCount ? TK.NEWS.nwCount() : 0, () => panel({ k: 'news' })]].filter(q => q[1]);   /* r3.826：待辦墨籤（左側）：待決的仗、家臣具申、來使提案 */
      T2.forEach(([t, n, fn], i) => { const tx = G.SAFE.l + 6, ty = 50 + G.SAFE.t + i * 40, tw = 92; { const c = ctx(); c.fillStyle = 'rgba(14,10,8,.86)'; G.rr(tx, ty, tw, 32, 4); c.fill(); c.strokeStyle = 'rgba(201,164,92,.85)'; c.lineWidth = 1.2; G.rr(tx + .5, ty + .5, tw - 1, 31, 4); c.stroke(); }
        G.txt(t, tx + 12, ty + 16, 14, '#f3e8d2', 'left', G.FONT_S, 900); { const c = ctx(); c.fillStyle = '#b8352a'; c.beginPath(); c.arc(tx + tw - 16, ty + 16, 11, 0, 7); c.fill(); } G.txt(String(n), tx + tw - 16, ty + 16.5, 12, '#fff', 'center', G.FONT, 900);
        if (reg) B.push({ x: tx, y: ty, w: tw, h: 32, t: 'todo_' + t, f: fn }); }); }
    drawWarn(); drawNotes(); if (!V.pnl && reg && !(S().pend || []).length) { if (arrivals()) {} else if ((S().tro || []).length) panel({ k: 'troff' }); else if (TK.CARDS && TK.CARDS.autoOpen && TK.CARDS.autoOpen()) panel({ k: 'v2cards' }); else if (TK.CL && TK.CL.ronPop && TK.CL.ronPop()) {} else { const k9 = TK.NEWS && TK.NEWS.pending(); if (k9) panel({ k: k9 }); else guide(); } } }   /* 434：天下動向 → 家臣具申 */   /* 下回合開頭：先聽差事回報，再選等級特性 */   /* 等級特性待選：先跳選擇 */   /* 開局引導：沒有別的面板、沒有待決戰鬥時才出 */
  /* 右下：▶▶ 跳到下件事、速度、進行／暫停 */
  function clockBtns(x, y, w, h) { const CARD = TK.CARD, on = !!(V.run || V.skip), pd = (S().pend || []).length, tri = (cx, cy, r) => { const c = ctx(); c.beginPath(); c.moveTo(cx - r * 0.7, cy - r); c.lineTo(cx + r, cy); c.lineTo(cx - r * 0.7, cy + r); c.closePath(); c.fill(); }, bw = CARD && CARD.btn ? (...a) => CARD.btn(...a) : btn;
    bw(x, y, 44, h, '', skipRun, { fs: 13 }); { const c = ctx(); c.fillStyle = '#4a3010'; tri(x + 16, y + h / 2, 6); tri(x + 26, y + h / 2, 6); c.fillRect(x + 32, y + h / 2 - 6, 2.5, 12); }
    bw(x + 48, y, 38, h, '×' + V.spd, setSpd, { fs: 14 }); bw(x + 90, y, w - 90, h, pd ? '迎戰' : on ? '暫停' : '進行', toggleRun, { main: 1, fs: 15 }); if (on && !held()) { const c = ctx(), k = V.skip ? 1 : (V.ck || 0) / (60 / V.spd); c.fillStyle = '#ffd76a'; c.fillRect(x + 98, y + h - 5, (w - 106) * k, 2); } }
  /* 右側通知 */
  function drawNotes() { const L = V.nt || []; if (!L.length || V.more) return; const now = performance.now(), c = ctx(); if (!V.pnl && !held()) { for (const q of L) q.life = (q.life || 0) + Math.min(80, now - (q.l0 || now)); } for (const q of L) q.l0 = now; V.nt = L.filter(q => (q.life || 0) < 5200); let y = (V.scr === 'region' ? 88 : 52) + G.SAFE.t; const R = G.LW - 10 - G.SAFE.r;
    for (const q of V.nt) { const a = Math.min(1, (5200 - (q.life || 0)) / 500); c.font = `900 ${13 * G.FS()}px ${G.FONT_S}`; const t = fit(q.t, Math.min(G.LW * 0.46, 380), 13), w = c.measureText(t).width + 34; c.save(); c.globalAlpha = a; if (!(TK.U2 && TK.U2.draw('u2_ink_strip', R - w, y, w + 8, 30))) { c.fillStyle = 'rgba(12,9,7,.82)'; c.fillRect(R - w, y + 2, w, 26); } G.txt(t, R - w + 18, y + 15.5, 13, q.col || '#f3e8d2', 'left', G.FONT_S, 900); c.restore(); if (reg && q.f) B.push({ x: R - w, y, w, h: 30, t: 'note', f: q.f }); y += 33; } }
  /* 開局引導：第 1～3 回合各一件事（建言、斥候、使者），不要錢 */
  function guide() { const s = S(), t = s.t, g = s.gd = s.gd || {}; if (t < 1 || t > 3 || g[t] || V.pnl || V.scr === 'sel') return; g[t] = 1; const f = D().FB[pf()], cap = s.F[pf()].capId, hs = TK.heroesOf(pf()).filter(n => n !== f.lead), cx = s.X[cap], lordN = cx && cx.lord && cx.lord !== f.lead ? cx.lord : '', ad = lordN || hs[0] || f.lead, bu = n => (D().HB[n] || {}).bu;   /* r3.825（S-19）：說話的人＝主城實際城主；沒有就是家臣 */
    const T = tgtsOf().filter(q => q[1].o).sort((a, b) => TK.teams(a[1].tr) - TK.teams(b[1].tr)), wood = tgtsOf().find(q => D().S[q[0]].prod === '木'), myW = TK.sitesOf(pf()).find(id => D().S[id].prod === '木'); let seq, opts;
    if (t === 1) { seq = [lordN ? 'v:{L}，城裡的事有我看著。' : 'v:{L}，主城由您直轄，屬下先說幾件要緊的事。', myW ? 'v:本丸要升級得用木材，' + M.siteName(myW) + '那邊產木，記得把產出建物也升上去。' : wood ? 'v:本丸要升級得用木材。附近的' + M.siteName(wood[0]) + '產木，拿下來就不缺了。' : 'v:本丸要升級得用木材，缺的話可以到貿易買。', (() => { const has = k => (cx.b || []).some(b => b && b.k === k), NB = D().N.bld || {}, nm = k => (NB[k] || {}).n || k, miss = ['ichi', 'ta', 'heiei', 'kobo'].filter(k => NB[k] && !has(k));   /* 照城裡實際有的建築建議 */
        return miss.length ? 'v:城內點一塊空地就能蓋建築。現在還缺' + miss.slice(0, 2).map(nm).join('、') + '，先蓋起來' + (miss[0] === 'ichi' || miss[0] === 'ta' ? '，收入會快很多。' : '。') : 'v:城裡該有的建築都齊了，接下來把它們升級，產出會更好。'; })()];
      opts = [{ t: '進城看看', main: 1, f: () => { V.pnl = null; goRegion(D().S[cap].r, cap); panel({ k: 'city', id: cap }); } }, { t: '知道了', f: () => { V.pnl = null; } }]; }
    else if (t === 2) { const q = T[0]; if (!q) return; seq = ['v:{L}，斥候回來了。', 'v:' + fname(q[1].o) + '的' + M.siteName(q[0]) + '只有 ' + TK.teams(q[1].tr) + ' 隊守著。', 'v:出兵前記得留些兵守城。'];
      opts = [{ t: '出征', main: 1, f: () => { V.pnl = { k: 'march', tgt: q[0], u: [] }; } }, { t: '再等等', f: () => { V.pnl = null; } }]; }
    else { seq = ['v:{L}，鄰國都在看我們怎麼出手。', 'v:先跟一家交好，背後就安心了。送個禮、談同盟，都能從外交開始。'];
      opts = [{ t: '去外交', main: 1, f: () => { V.pnl = { k: 'dipl' }; } }, { t: '之後再說', f: () => { V.pnl = null; } }]; }
    const fill = x => x.replace(/\{L\}/g, '主公').replace(/^v:/, ''); panel({ k: 'talk', id: cap, i: 0, seq: seq.map(x => ({ s: 'R', t: fill(x) })), L: { n: f.lead, bu: bu(f.lead) }, R: { n: ad, bu: bu(ad) }, opts, title: [lordN ? '城主建言' : '家臣建言', '斥候回報', '外交'][t - 1] }); }
  /* 出征目標：我方據點所在區、相鄰區（含海路）的敵方據點 */
  function tgtsOf() { const my = new Set(TK.sitesOf(pf()).map(id => D().S[id].r)), near = new Set(my); for (const r of my) { const R = D().R[r]; for (const q of R.adj.concat(R.sea || [])) near.add(q); }
    const out = []; for (const id in D().S) { const x = S().X[id]; if (x.o === pf() || !near.has(D().S[id].r)) continue; out.push([id, x]); } return out; }
  function pTgts(p) { const L = tgtsOf().filter(q => !p.reg || D().S[q[0]].r === p.reg).sort((a, b) => TK.teams(a[1].tr) - TK.teams(b[1].tr)), f = frame(p.reg ? '出征　' + regName(p.reg) : '出征目標', Math.min(620, G.LW - 40), G.LH - 30);
    if (!L.length) { G.txt('附近沒有可以出征的據點', f.x + f.w / 2, f.y + f.h / 2, 13, C.dim, 'center'); return; }
    scrollList(f, L.length, 44, (i, y) => { const [id, x] = L[i], s = D().S[id], ally = x.o && TK.peace && TK.peace(pf(), x.o); box(f.x + 12, y + 2, f.w - 28, 40, i % 2 ? C.row : C.row2);
      if (x.o) M.crest(f.x + 30, y + 22, 10, D().FB[x.o].col, M.crestOf(x.o));
      G.txt(fit(M.siteName(id), 150, 14), f.x + 48, y + 15, 14, C.ink, 'left', G.FONT_S, 900); G.txt(fit(regName(s.r) + '・' + (x.o ? fname(x.o) : '野怪') + (x.city ? '・城' : ''), 150, 11), f.x + 48, y + 32, 11, ally ? C.ok : C.sub);
      const fog = TK.seen && !TK.seen(s.r); G.txt(fog ? '守軍 ？' : '守軍 ' + TK.teams(x.tr) + ' 隊', f.x + 230, y + 22, 13, C.ink, 'left', G.FONT, 900); G.txt('城防 Lv' + x.def.lv, f.x + 330, y + 22, 12, C.sub);
      btn(f.x + f.w - 96, y + 7, 74, 30, '出征', () => panel({ k: 'march', tgt: id, u: [], back: p }), { main: 1, fs: 13, off: !!ally, why: '同盟或停戰中' }); }); }
  /* 確認窗：p.t 標題、p.sub 說明、p.yes 確定鈕、p.f 確定後、p.opt [勾選字, 切換, 目前值] */
  function pConfirm(p) { const f = frame(p.t, Math.min(420, G.LW - 40), (p.opt ? 196 : 164) + (p.sub && p.sub.includes('；') ? 30 : 0)), cx = f.x + f.w / 2;   /* 說明 → 勾選 → 兩顆鈕，全部置中 */
    { const L = p.sub ? G.wrap((ctx().font = `700 ${13 * G.FS()}px ${G.FONT}`, p.sub.replace(/；/g, '\n')), f.w - 40) : []; L.slice(0, 3).forEach((l, i) => G.txt(l, cx, f.y + 56 + i * 20 - (L.length > 1 ? 8 : 0), 13, C.ink, 'center', G.FONT, 700)); }   /* r3.825：多行說明 */
    if (p.opt) { const on = p.opt[2](), c = ctx(), t = p.opt[0]; c.font = `700 ${12 * G.FS()}px ${G.FONT}`; const tw = c.measureText(t).width + 26, bx = cx - tw / 2, by = f.y + 92;
      box(bx, by + 2, 15, 15, on ? '#854f0b' : 'rgba(255,250,236,.9)', '#854f0b', 3); if (on) G.txt('✓', bx + 7.5, by + 10, 12, '#fff0c0', 'center', G.FONT, 900); G.txt(t, bx + 22, by + 10, 12, C.sub, 'left', G.FONT, 700);
      if (reg) B.push({ x: bx - 8, y: by - 6, w: tw + 16, h: 30, t: 'opt', f: p.opt[1] }); }
    btn(cx - 116, f.y + f.h - 48, 110, 34, p.no || '返回', () => { if (p.nof) { V.pnl = null; p.nof(); } else closePanel(); }, { fs: 13 });
    btn(cx + 6, f.y + f.h - 48, 110, 34, p.yes || '確定', () => { V.pnl = null; p.f(); }, { main: 1, fs: 13 }); }
  function qName(q) { const n = TK.D.N.bld; return q.k === 'b' ? n[q.b].n + ' Lv' + q.to : q.k === 'hm' ? '本丸 Lv' + q.to : q.k === 'pb' ? '產出建物 Lv' + q.to : q.k === 'lv' ? '據點 Lv' + q.to : '升為分城'; }
  /* 小地圖（左下）：點了跳過去（天下圖移鏡頭；區域圖跳到最近的區） */
  function drawMini() { if (V.more) return; const nm = V._mini && TK.U2 && TK.U2.meta && !U.oldHud, w = nm ? V._mini[2] : V.scr === 'region' ? 118 : 150, h = Math.round(w * 1024 / 1792), x = nm ? V._mini[0] : 10 + G.SAFE.l, y = nm ? V._mini[1] : G.LH - h - 54 - G.SAFE.b; M.drawMini(x, y, w, h, V.scr, V.reg);
    if (reg) B.push({ x, y, w, h, t: 'mini', f: p => { if (!p) return; const [wx, wy] = M.miniPick(x, y, w, h, p); if (V.scr === 'world') { M.cam.x = wx; M.cam.y = wy; M.clamp(); return; }
      let best = null, bd = 1e9; for (const r in D().R) { const q = D().R[r].xy, d = Math.hypot(q[0] - wx, q[1] - wy); if (d < bd) { bd = d; best = r; } } if (best && best !== V.reg) goRegion(best); } }); }
  function drawWarn() { const w = V.warn; if (!w || performance.now() - w.t > 5000) return; const c = ctx(), t = '敵軍來襲　' + w.L[0] + (w.L.length > 1 ? '　等 ' + w.L.length + ' 路' : ''); c.font = `900 ${13 * G.FS()}px ${G.FONT_S}`;
    const tw = c.measureText(t).width + 64, x = G.LW / 2 - tw / 2, y = (V.scr === 'region' ? 68 : 40) + G.SAFE.t,   /* 地區畫面：放在區名列下面 */ a = Math.min(1, (5000 - (performance.now() - w.t)) / 600); c.save(); c.globalAlpha = a;
    box(x, y, tw, 34, 'rgba(70,14,10,.92)', '#e8806c', 6); if (!K.icon('ui_warning_battle', x + 22, y + 17, 30)) G.txt('！', x + 22, y + 18, 16, '#ffd0c0', 'center', G.FONT_S, 900); G.txt(t, x + 42, y + 18, 13, '#ffe0d0', 'left', G.FONT_S, 900); c.restore(); }
  function drawRegionBar() { const x0 = 6 + G.SAFE.l, y = (TK.U2 && TK.U2.meta && !U.oldHud ? 48 : 36) + G.SAFE.t, R = D().R[V.reg];
    btn(x0, y, 70, 26, '← 天下', () => goWorld(V.reg), { fs: 11 });
    const tw = 210; if (!K.h3('ui_title_plate', x0 + 74, y - 2, tw, 30)) box(x0 + 74, y - 2, tw, 30, '#1a0f0c', '#c9a45c');
    G.txt(fit(R.n + '　' + (TK.seen && !TK.seen(V.reg) ? '？' : ownTxt(V.reg)), tw - 44, 12), x0 + 74 + tw / 2, y + 13, 12, '#f0d896', 'center', G.FONT_S, 900); }

  /* ---------- 資訊卡（左下，卷軸）：左欄標籤＋右欄數值，按鈕放右側；高度取文字與按鈕兩者較高，行距跟字體設定走 ---------- */
  function cardBody(r) { if (reg) B.push({ x: r.cx, y: r.cy, w: r.w, h: r.h, t: 'card', f: () => {} }); }   /* 卡片本體：點卡片上不算點外面 */
  /* o＝{ t 標題, tag 標籤, tc 標籤色, rows [[標籤, 數值, 色]], btns [[字, 函式, 選項]], close } */
  function card(o) { const c = ctx(), fs = G.FS(), LH = Math.round(13 * fs) + 3, BH = 28, BS = 32, BW = 64, PAD = 12, nb = o.btns.length, cols = nb > 3 ? 2 : 1, br = Math.ceil(nb / cols), bcw = cols * BW + (cols - 1) * 6;
    /* 卷軸圖的紙面：左右各 11%h 是軸、上 15%h、下 13.5%h 是邊（ui_scroll_card 640×280 量的） */
    const w = Math.min(G.LW - 8 - G.SAFE.l, Math.round(330 * Math.max(1, fs / 1.15)) + (cols - 1) * 70), TH = Math.round(16 * fs) + 8;
    c.font = `900 ${14 * fs}px ${G.FONT_S}`; const tW = Math.min(c.measureText(o.t).width, 200 * fs); c.font = `700 ${12 * fs}px ${G.FONT}`; const gW = o.tag ? c.measureText(o.tag).width : 0;
    const kW = Math.max(...o.rows.map(q => c.measureText(q[0]).width), 0) + 10;
    let tagLine = false, h = 0; for (let k = 0; k < 2; k++) { const body = Math.max((o.rows.length + (tagLine ? 1 : 0)) * LH, br * BS - 4), inner = TH + body + 2 * 8; h = Math.round(inner / 0.715); tagLine = !!o.tag && tW + 12 + gW > w - 0.22 * h - 2 * PAD - 26 - 10; }   /* 標題列右邊留關閉鈕 */
    const cx = 4 + G.SAFE.l, cy = G.LH - h - 36 - G.SAFE.b; if (!K.h3('ui_scroll_card', cx, cy, w, h)) box(cx, cy, w, h, '#efe6d2', '#5a3a20', 6);
    const x0 = cx + Math.round(0.11 * h) + PAD, x1 = cx + w - Math.round(0.11 * h) - PAD, y0 = cy + Math.round(0.15 * h) + 8, r = { x: x0, y: y0, cx, cy, w, h }; cardBody(r);
    const bx = x1 - bcw, tw = bx - 12 - x0, s0 = 26;
    /* 標題列：名字＋標籤，右上關閉鈕 */
    G.txt(fit(o.t, tagLine || !o.tag ? x1 - s0 - 10 - x0 : x1 - s0 - 22 - gW - x0, 14), x0, y0 + TH / 2 - 2, 14, K.P.ink, 'left', G.FONT_S, 900);
    if (o.tag && !tagLine) G.txt(o.tag, x0 + tW + 12, y0 + TH / 2 - 1, 12, o.tc || K.P.sub, 'left', G.FONT, 700);
    const clx = x1 - s0, cly = y0 + TH / 2 - 2 - s0 / 2; if (!K.fix('ui_btn_close', clx, cly, s0, s0)) box(clx, cly, s0, s0, '#1a0f0c', '#c9a45c', s0 / 2); G.txt('×', clx + s0 / 2, cly + s0 / 2 + 1, 15, '#efe6d2', 'center', G.FONT, 900); if (reg) B.push({ x: clx - 8, y: cly - 8, w: s0 + 16, h: s0 + 16, t: '×', f: o.close });
    let y = y0 + TH; if (tagLine) { G.txt(fit(o.tag, tw, 12), x0, y + LH / 2 - 2, 12, o.tc || K.P.sub, 'left', G.FONT, 700); y += LH; }
    o.rows.forEach(([k, v, col]) => { const yy = y + LH / 2 - 2; G.txt(k, x0, yy, 12, K.P.dim); G.txt(fit(String(v), tw - kW, 12), x0 + kW, yy, 12, col || K.P.ink, 'left', G.FONT, 700); y += LH; });
    /* 按鈕：靠紙面右下角對齊（4 顆以上兩欄；最後一列貼底，不滿的列靠右） */
    const yB = cy + Math.round(0.865 * h) - 8 - BH; o.btns.forEach(([t, f, op], n) => { const row = Math.floor(n / cols), inRow = Math.min(cols, nb - row * cols), col = n % cols; btn(x1 - (inRow - col) * BW - (inRow - col - 1) * 6, yB - (br - 1 - row) * BS, BW, BH, t, f, Object.assign({ fs: 12 }, op || {})); }); return r; }
  /* ---------- r3.826：地圖卡改卷軸卡（依 WarCouncil 04_02 鄰境、05_03 據點情報、02_Mb 行軍中） ---------- */
  const NAVY = '#1e3a6e', RED = '#b8352a', SUB = '#7a6a58';
  const NEWC = () => TK.U2 && TK.U2.meta && TK.CARD && !U.oldHud;
  const ctOf = k => { if (V.ctK !== k) { V.ctK = k; V.ct = null; } return V.ct; };
  function drawRoute(path) { if (!path || path.length < 2) return; const c = ctx(), P = path.map(r => M.toS(D().R[r].xy[0], D().R[r].xy[1] - 8)); c.save(); c.setLineDash([7, 5]); c.lineWidth = 2.6; c.strokeStyle = 'rgba(20,12,6,.55)'; c.beginPath(); P.forEach(([x, y], i) => (i ? c.lineTo(x, y + 1) : c.moveTo(x, y + 1))); c.stroke();
    c.strokeStyle = '#f0c860'; c.lineWidth = 2; c.beginPath(); P.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); c.restore(); for (const [x, y] of [P[0], P[P.length - 1]]) { if (!TK.U2.draw('u2_route_dot', x - 9, y - 9, 18, 18)) { c.strokeStyle = '#f0c860'; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, 6, 0, 7); c.stroke(); } } }
  function regCard2(r0) { const R = D().R[r0], ids = D().RS[r0], mine = ids.filter(i => S().X[i].o === pf()).length, myC = ids.find(i => S().X[i].city && S().X[i].o === pf()), cap = S().F[pf()].capId, r1 = D().S[cap].r, pa = TK.path(r1, r0) || [r1], fog = TK.seen && !TK.seen(r0);
    const tab = ctOf('r' + r0) || 'look', en = tgtsOf().filter(q => D().S[q[0]].r === r0), lead = D().FB[pf()].lead, legs = Math.max(0, pa.length - 1), thr = TK.threats ? TK.threats().filter(a => (a.path || []).some(r => pa.includes(r))).length : 0;
    if (V.ctK2 !== r0) { V.ctK2 = r0; const [sx] = M.toS(R.xy[0], R.xy[1]); if (sx > G.LW * 0.45) { M.cam.x += (sx - G.LW * 0.28) / M.cam.z; if (M.clamp) M.clamp(); } }   /* 選中區域移到卡片左邊看得到 */
    const left = M.toS(R.xy[0], R.xy[1])[0] > G.LW * 0.5;   /* 鏡頭到底還在右半邊：卡片改放左邊 */
    drawRoute(pa); const close = () => { V.wsel = null; V.ctK2 = null; };
    const rows = tab === 'look' ? [['勢力', fog ? '？' : ownTxt(r0)], ['據點', ids.length + ' 處（我方 ' + mine + '）'], ['相鄰', R.adj.map(regName).join('、'), NAVY], ['路程', legs ? legs + ' 區' : '本區']]
      : [['可出征', en.length ? en.length + ' 處' : '沒有可以出征的據點', en.length ? NAVY : RED], ['出發地', M.siteName(cap)], ['沿途', thr ? '有敵軍出沒' : '平靜', thr ? RED : NAVY], ['埋伏', '在這一區埋伏敵軍', NAVY, () => panel({ k: 'march', reg: r0, u: [] })]];
    TK.CARD.draw({ noScene: 1, left, bgTap: close, title: myC ? '我方領地' : '鄰境', seal: '令', sub: R.n + (ids.some(i => S().X[i].city && D().S[i].main) ? '　' + R.city : ''), tabs: [['look', '查看'], ['plan', '規劃行軍']], tab, onTab: k => { V.ct = k; },
      main: legs ? regName(r1) + '　至　' + R.n : R.n, rows, spk: { n: lead, t: tab === 'look' ? '先看清前路，再發兵。' : en.length ? '要攻哪一處，請主公示下。' : '這一區沒有可以攻打的地方。' },
      back: close, act: tab === 'look' ? (myC ? ['進城', () => { V.wsel = null; goRegion(r0, myC); panel({ k: 'city', id: myC }); }] : ['查看區域', () => goRegion(r0)]) : ['出征', () => panel({ k: 'tgts', reg: r0 }), { off: !en.length, why: '這一區沒有可以出征的據點' }] }); }
  function siteCard2(id) { const s = D().S[id], x = S().X[id], inc = TK.mInc(id), fogd = x.o !== pf() && TK.seen && !TK.seen(s.r), mine = x.o === pf(), close = () => { V.site = null; }, bg0 = mine && TK.besieger(id), tab = ctOf('s' + id) || (bg0 ? 'mil' : 'sum');   /* 被圍：直接看軍情 */
    const tabs = [['sum', '概況'], ['mil', '軍情']].concat(mine && !x.city ? [['up', '建設']] : []), rows = [];
    if (tab === 'sum') { if (x.city) rows.push(['本丸', 'Lv' + x.hm + '・治安 ' + Math.round(x.dev.sec)]); else rows.push(['等級', 'Lv' + x.lv + '・產物 ' + s.prod + (s.port ? '・港' : '')]); rows.push(['人口', x.pop + '／' + TK.popCap(x)], ['收入', fogd ? '？' : TK.RES.filter(q => inc[q]).map(q => TK.RN[q] + inc[q]).join('　') || '無', '#2e7d32']); if (x.city) rows.push(['城主', fogd ? '？' : (x.lord || '—') + (x.dl ? '（委任：' + x.dl + '）' : '')]); if (mine && x.o && !TK.inGov(id)) rows.push(['統治範圍', '範圍外（金收入大減）', RED]); if (x.city === 0 && x.lord && !fogd) rows.push(['領主', x.lord]); if (x.q) rows.push(['工程', qName(x.q) + '・剩 ' + TK.qDays(x.q) + ' 日', '#9a5a10']); }
    else if (tab === 'mil') { rows.push(['駐軍', TK.garTxt(id) + (TK.seenTxt(id) ? '（' + TK.seenTxt(id) + '）' : '')], ['兵種', fogd ? '？' : TK.TT.filter(k => x.tr[k]).map(k => TK.ttName(k) + x.tr[k]).join('・') || '—'], ['城防', 'Lv' + x.def.lv]); const th = TK.threats ? TK.threats().filter(a => a.tgt === id) : []; { const bg = TK.besieger(id); if (mine || bg) rows.push(['存糧', bg ? '糧道被斷，' + (TK.storeDays(id) > 0 ? '剩餘 ' + TK.storeDays(id) + ' 日' : '已斷糧') : TK.storeDays(id) + ' 日', bg ? RED : NAVY, mine && bg ? () => { V.site = null; panel({ k: 'v2supply', site: id }); } : null]); } rows.push(['來襲', th.length ? th.length + ' 支・' + th.reduce((a, q) => a + TK.teams(q.tr), 0) + ' 隊' : '無', th.length ? RED : NAVY]); }
    else { const N = D().N; rows.push(['產出建物', 'Lv' + x.pb + '／' + N.siteBld.max], ['據點等級', 'Lv' + x.lv + '／' + N.siteLv.max], ['升城', x.lv >= N.siteLv.max ? '可以升城' : '據點等級升滿才能升城', x.lv >= N.siteLv.max ? '#2e7d32' : SUB]); }
    const rb = TK.EXP && TK.EXP.rb(id); if (rb && tab === 'sum') rows.push(['異狀', rb.k === 'yokai' ? '妖怪巢穴' : '賊寨', RED]);
    const goT = () => panel(mine ? { k: 'v2tgts', from: id, site: id, m: rb ? 'exp' : 'war', sel: rb ? id : null } : { k: 'v2tgts', site: id, sel: id, m: rb ? 'exp' : 'war' });   /* r3.833：合戰、探索、試煉都從「出征」進去；自己的城＝從這座城出發 */
    const act = mine ? (x.city ? ['進入內政', () => panel({ k: 'city', id })] : ['據點建設', () => panel({ k: 'site', id })]) : ['出征', x.o ? () => panel({ k: 'march', tgt: id, u: [] }) : goT];
    if (mine && tab === 'mil') act[0] = x.city ? '軍備' : '調兵', act[1] = () => panel(x.city ? { k: 'arms', id } : { k: 'xfer', id }); if (bg0 && tab === 'mil') act[0] = '送糧', act[1] = () => { V.site = null; panel({ k: 'v2supply', site: id }); };
    const sp = mine && x.city && x.lord ? x.lord : D().FB[pf()].lead;
    TK.CARD.draw({ scene: x.city ? 'hall' : 'village', cul: TK.CARD.cul(id), bgTap: close, title: x.city ? '城池情報' : '據點情報', seal: '令', sub: M.siteName(id) + '　' + (fogd ? '？' : fname(x.o)) + '・' + (x.city ? (x.cap && !fogd ? '主城' : '分城') : '據點'), tabs, tab, onTab: k => { V.ct = k; },
      main: tab === 'up' ? '據點建設' : tab === 'mil' ? (fogd && !TK.lastSeen(id) ? '守軍不明' : '駐軍 ' + TK.garTxt(id)) : M.siteName(id), rows, spk: { n: sp, t: mine ? (x.q ? '工程進行中，完工後再說。' : '這裡交給屬下看著。') : fogd ? '那一帶的情形還看不清楚。' : '要拿下這裡嗎？' }, back: close, act, act2: mine ? ['出征', goT] : null }); }
  function armyCard2(id) { const a = S().A.find(q => q.id === id), left = TK.eta(a), mine = a.f === pf(), close = () => { V.army = null; }, tab = ctOf('a' + id) || 'go', amb = a.mode === 'amb';
    drawRoute((a.path || []).slice(a.i || 0));
    const bes = a.mode === 'bes', x9 = a.tgt && S().X[a.tgt], sup9 = x9 && x9.sup ? x9.sup.n : 0, MD = amb ? (a.gd ? '守路' : '埋伏') : bes ? '圍城' : a.mode === 'fnt' ? '佯攻' : a.mode === 'rel' ? '接應' : a.mode === 'sup' ? '送糧' : a.rt ? '敗退' : a.bk ? '返回' : a.xp ? '探索' : a.mode === 'mv' ? (a.H.length ? '調兵・護送' : '調兵') : '出征';
    const n9 = TK.teams(a.tr), rows = tab === 'go' && bes ? [['圍城', M.siteName(a.tgt) + '・第 ' + (TK.day() - a.bs + 1) + ' 日'], ['守軍', TK.garTxt(a.tgt)], ['守軍兵糧', sup9 > 0 ? '約 ' + sup9 + ' 日' : '已斷糧', sup9 > 0 ? NAVY : '#2e7d32'], ['我軍', n9 + ' 隊・糧 ' + (a.fd < 0 ? '已斷' : (a.fd == null ? 120 : a.fd) + ' 日'), a.fd < 30 ? RED : NAVY, mine ? () => { V.army = null; panel({ k: 'v2supply', aid: a.id }); } : null]] : tab === 'go' ? [['軍勢', fname(a.f) + '・' + MD], [amb ? MD : '目標', amb ? regName(a.path[a.path.length - 1]) : a.ta ? ((S().A.find(q => q.id === a.ta) || { H: [] }).H[0] || '') + ' 的部隊' : M.siteName(a.tgt)], [a.mode === 'mv' ? '到達' : '抵達', left ? left + ' 日後（' + TK.mdTxt(TK.day() + left) + '）' : amb ? '還會等 ' + a.wait + ' 日' : '今天'], ['出征糧', a.fd < 0 ? '已斷糧' : '還有 ' + (a.fd == null ? 120 : a.fd) + ' 日', a.fd < 30 ? RED : NAVY, mine && !a.rt && !a.bk && a.H.length ? () => { V.army = null; panel({ k: 'v2supply', aid: a.id }); } : null]]
      : [['武將', a.H.join('、') || '—'], ['兵力', n9 + ' 隊' + (a.n0 && a.n0 !== n9 ? '（出發 ' + a.n0 + '）' : ''), a.n0 && n9 < a.n0 * 0.7 ? RED : NAVY], ...(mine && a.g ? [['軍資金', '金 ' + a.g]] : []), ...(a.fo ? [['押運', '糧 ' + a.fo + '（' + a.dy + ' 日份）']] : []), ['兵種', TK.TT.filter(k => a.tr[k]).map(k => TK.ttName(k) + a.tr[k]).join('・')]];
    TK.CARD.draw({ scene: 'march', cul: TK.CARD.cul(a.tgt || (TK.D.RS[a.path[a.path.length - 1]] || [])[0]), bgTap: close, title: amb ? MD + '中' : bes ? '圍城中' : a.hold > 0 && !(a.pos > 0) ? '待命中' : '行軍中', seal: '令', sub: fname(a.f) + (mine ? '' : '（敵軍）'), tabs: [['go', '行程'], ['hs', '兵力']], tab, onTab: k => { V.ct = k; },
      main: amb ? MD + '　' + regName(a.path[a.path.length - 1]) : bes ? '圍困 ' + M.siteName(a.tgt) : a.ta ? '送糧給 ' + ((S().A.find(q => q.id === a.ta) || { H: [] }).H[0] || '部隊') : '前往 ' + M.siteName(a.tgt), rows, spk: { n: a.H[0] || D().FB[a.f].lead, t: bes ? (sup9 > 0 ? '城裡還有存糧，再等等。' : '城裡已經沒糧了！') : left ? '行軍中，' + left + ' 日後抵達。' : amb ? '守在這裡，等他們過來。' : '即將接敵！' }, back: close,
      act2: !mine || a.rt || a.xp || a.mode === 'sup' ? null : bes ? ['勸降 ' + Math.round(TK.demandRate(a) * 100) + '%', () => { const r = TK.demand(a); if (Array.isArray(r)) { V.army = null; panel({ k: 'report', L: r }); } else toast(r === false ? '對方不肯投降' : r); }, { off: a.dm != null && TK.day() - a.dm < 10, why: '剛勸過，過幾日再說' }] : ['改道', () => { V.army = null; panel({ k: 'v2route', id: a.id }); }],
      act: mine && bes ? ['強攻', () => { V.army = null; TK.assault(a); TK.WAR.next(); }] : mine && !a.rt && !a.bk ? ['撤回', () => { TK.recall(a); V.army = null; toast('部隊已撤回'); }] : null }); }
  function drawCard(id) { if (NEWC()) return siteCard2(id); const s = D().S[id], x = S().X[id], inc = TK.mInc(id), fogd = x.o !== pf() && TK.seen && !TK.seen(s.r), mine = x.o === pf(), R = [], Bt = [];
    if (x.city) R.push(['本丸', 'Lv' + x.hm + '　治安 ' + Math.round(x.dev.sec)]); else { R.push(['等級', 'Lv' + x.lv + '　產物 ' + s.prod + (s.port ? '・港' : '')]); R.push(['產出', '建物 Lv' + x.pb]); }
    R.push(['人口', x.pop + '／' + TK.popCap(x)]);
    R.push(['收入', fogd ? '？' : TK.RES.filter(q => inc[q]).map(q => TK.RN[q] + inc[q]).join('　') || '無', K.P.ok]);
    R.push(['駐軍', fogd ? '？' : TK.teams(x.tr) + ' 隊（' + (TK.TT.filter(k => x.tr[k]).map(k => TK.ttName(k) + x.tr[k]).join(' ') || '—') + '）']);   /* 迷霧中看不到兵力 */
    R.push(['城防', 'Lv' + x.def.lv]);
    if (x.q) R.push(['工程', qName(x.q) + '　剩 ' + TK.qDays(x.q) + ' 日' + (TK.qs(x).length > 1 ? '　共 ' + TK.qs(x).length + ' 項' : ''), K.P.acc]);
    if (x.city) R.push(['城主', fogd ? '？' : (x.lord || '—') + (x.dl ? '（委任：' + x.dl + '）' : '')]);
    if (mine) { Bt.push([x.city ? '內政' : '建設', () => panel({ k: x.city ? 'city' : 'site', id }), { main: 1 }]); Bt.push([x.city ? '軍備' : '調兵', () => panel(x.city ? { k: 'arms', id } : { k: 'xfer', id })]); }
    else Bt.push(['出征', () => panel({ k: 'march', tgt: id, u: [] }), { main: 1 }]);
    if (TK.EXP) { const rb = TK.EXP.rb(id), tri = TK.EXP.isTrial(id); if (mine || !x.o) Bt.push([rb ? '討伐' : '探索', () => panel({ k: 'exp', id, m: 'exp' }), { main: !!rb }]); if (tri) Bt.push(['試煉', () => panel({ k: 'exp', id, m: 'trial' })]); }   /* 422 */
    card({ t: M.siteName(id), tag: (fogd ? '？' : fname(x.o)) + '・' + (x.city ? (x.cap && !fogd ? '主城' : fogd ? '城' : '分城') : '據點'), tc: mine ? K.P.ok : K.P.ng, rows: R, btns: Bt, close: () => { V.site = null; } }); }
  function drawRegCard(r0) { if (NEWC()) return regCard2(r0); const R = D().R[r0], ids = D().RS[r0], mine = ids.filter(i => S().X[i].o === pf()).length, myC = ids.find(i => S().X[i].city && S().X[i].o === pf()), Bt = [['進入', () => goRegion(r0), { main: !myC }]];   /* 我方城：直接進城內畫面 */
    if (myC) Bt.push(['進城', () => { V.wsel = null; goRegion(r0, myC); panel({ k: 'city', id: myC }); }, { main: 1 }]);
    else { const en = tgtsOf().filter(q => D().S[q[0]].r === r0); Bt.push(['出征', () => panel({ k: 'tgts', reg: r0 }), { main: 1, off: !en.length, why: '這一區沒有可以出征的據點' }]); Bt.push(['埋伏', () => panel({ k: 'march', reg: r0, u: [] })]); }
    card({ t: R.n + (ids.some(i => S().X[i].city && D().S[i].main) ? '　' + R.city : ''), rows: [['勢力', ownTxt(r0)], ['據點', ids.length + ' 處（我方 ' + mine + '）'], ['相鄰', R.adj.map(regName).join('、') + (R.sea.length ? '｜海路 ' + R.sea.map(regName).join('、') : ''), K.P.sub]], btns: Bt, close: () => { V.wsel = null; } }); }
  function drawArmyCard(id) { if (NEWC()) return armyCard2(id); const a = S().A.find(q => q.id === id), left = TK.eta(a), Bt = a.f === pf() ? [['撤回', () => { TK.recall(a); V.army = null; toast('部隊已撤回'); }]] : [];
    card({ t: fname(a.f) + (a.mode === 'amb' ? '　埋伏部隊' : '　出征部隊'), rows: [['武將', a.H.join('、')], ['兵力', TK.teams(a.tr) + ' 隊（' + TK.TT.filter(k => a.tr[k]).map(k => TK.ttName(k) + a.tr[k]).join(' ') + '）' + (a.fd < 0 ? '　斷糧' : ''), a.fd < 0 ? K.P.ng : K.P.ok],
      [a.mode === 'amb' ? '埋伏' : '目標', a.mode === 'amb' ? regName(a.path[a.path.length - 1]) + (left ? '（' + left + ' 日後到）' : '（剩 ' + a.wait + ' 日）') : M.siteName(a.tgt) + (left ? '（' + left + ' 日後到）' : '（今天到）')]], btns: Bt, close: () => { V.army = null; } }); }

  /* ======================= 面板 ======================= */
  function closeBtn(x, y, s) { if (TK.U2 && TK.U2.draw('u2_btn_close', x, y, s, s)) {} else if (!K.fix('ui_btn_close', x, y, s, s)) box(x, y, s, s, '#1a0f0c', '#c9a45c', s / 2); G.txt('×', x + s / 2, y + s / 2 + 1, s * 0.55, '#efe6d2', 'center', G.FONT, 900);   /* r3.826：舊框也換新關閉鈕 */ if (reg) B.push({ x: x - 8, y: y - 8, w: s + 16, h: s + 16, t: '×', f: closePanel }); }   /* 看起來 30、按得到 46 */
  function frame(title, w, h) { if (h >= G.LH - 32 && w >= 400) { w = Math.min(780, G.LW - 20); h = G.LH - 16 - G.SAFE.t - G.SAFE.b; }   /* r3.826：全高的清單頁一律同尺寸（寬 min(780, 畫面−20)）；小對話框照內容 */
    const x = (G.LW - w) / 2, y = Math.max(6 + G.SAFE.t, (G.LH - h) / 2), c = ctx();
    c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(0, 0, G.LW, G.LH); if (!(TK.U2 && TK.U2.draw('u2_card', x, y, w, h))) K.washi(x, y, w, h);   /* r3.826：舊框也用卷軸卡紙框 */
    c.font = `900 ${14 * G.FS()}px ${G.FONT_S}`; const tw = Math.min(w - 80, c.measureText(title).width + 64);
    if (TK.U2 && TK.U2.draw('u2_ink_tag', x + 2, y - 8, tw + 36, 42)) {} else if (!K.h3('ui_title_plate', x + 10, y - 2, tw, 30)) box(x + 10, y - 2, tw, 30, '#1a0f0c', '#c9a45c');
    G.txt(fit(title, tw - 40, 14), x + 10 + tw / 2, y + 13, 14, '#f0d896', 'center', G.FONT_S, 900); closeBtn(x + w - 36, y + 3, 30);
    setPal(K.P);
    if (reg) V.pnlBox = { x, y, w, h }; return { x, y, w, h, tr: x + 10 + tw }; }   /* tr＝標題牌右緣（標題列右邊的字要閃開） */
  function closePanel() { if (V.pnl && V.pnl.k === 'war') return; if (V.pnl && V.pnl.k === 'prop') V.propHide = S().t;   /* 提議關掉＝這回合先不回 */ V.saves2 = null; const p = V.pnl; V.pnl = p && p.back ? p.back : null; if (p && p.k === 'city' && !p.back) V.site = null;   /* r3.833：離開城內＝直接回區域地圖，不再停在城池情報 */ V.sc = 0; if (p && p.nx && TK.WAR && !V.pnl) TK.WAR.next(); if (p && p.no) p.no(); }   /* 快進結果卡關掉＝接下一仗；確認窗關掉＝取消 */
  function drawPanel() { if (V.pnl && V.pnl.k === 'march' && !V.pnl.old && (V.pnl.tgt || V.pnl.reg) && U.ext.v2march) V.pnl = { k: 'v2march', tgt: V.pnl.reg ? null : V.pnl.tgt, reg: V.pnl.reg || null, from: V.pnl.from || null, step: V.pnl.from ? 'form' : 'from', back: V.pnl.back || null };   /* r3.826：埋伏也用新版出征 */   /* r3.826：出征改用新版（出發城 → 編成 → 配備 → 戰前軍議）；埋伏仍用舊版 */
    if (V.pnl && V.pnl.k === 'lord' && U.ext.v2lord) V.pnl = { k: 'v2lord', id: V.pnl.id, back: V.pnl.back || null };   /* r3.826：任命城主改用新版（現任 → 候選比較） */
    if (V.pnl && V.pnl.k === 'arms' && U.ext.v2arms) V.pnl = { k: 'v2arms', id: V.pnl.id, back: V.pnl.back || null };
    if (V.pnl && V.pnl.k === 'xfer' && U.ext.v2xfer) V.pnl = { k: 'v2xfer', id: V.pnl.id, tr: {}, back: V.pnl.back || null };   /* r3.826：調兵、調任、探索／試煉改用新版卷軸卡 */
    if (V.pnl && V.pnl.k === 'hmove' && U.ext.v2hmove) V.pnl = { k: 'v2hmove', n: V.pnl.n, back: V.pnl.back || null };
    if (V.pnl && (V.pnl.k === 'heroes' || V.pnl.k === 'pris') && !V.pnl.old && U.ext.v2heroes) V.pnl = { k: 'v2heroes', tab: V.pnl.k === 'pris' ? 'cap' : V.pnl.tab, sel: V.pnl.sel, at: V.pnl.at, back: V.pnl.back || null };   /* r3.826：人事改用清單＋詳情（舊頁留給特性、關係） */
    if (V.pnl && V.pnl.k === 'tgts' && !V.pnl.old && U.ext.v2tgts) V.pnl = { k: 'v2tgts', reg: V.pnl.reg, back: V.pnl.back || null };   /* r3.826：出征目標（合戰／探索／試煉） */
    if (V.pnl && V.pnl.k === 'mil' && !V.pnl.old && U.ext.v2mil) V.pnl = { k: 'v2mil', back: V.pnl.back || null };   /* r3.826：駐軍、領地改用清單＋詳情 */
    if (V.pnl && (V.pnl.k === 'visit' || V.pnl.k === 'learn') && !V.pnl.old && U.ext['v2' + V.pnl.k]) V.pnl = { k: 'v2' + V.pnl.k, n: V.pnl.n, back: V.pnl.back || null };   /* r3.826：學習、訪才改 C 版型 */
    if (V.pnl && V.pnl.k === 'trade' && !V.pnl.old && U.ext.v2trade) V.pnl = { k: 'v2trade', tab: V.pnl.tab, back: V.pnl.back || null };   /* r3.826：貿易改 C 版型 */
    if (V.pnl && V.pnl.k === 'intel' && !V.pnl.old && U.ext.v2intel) V.pnl = { k: 'v2intel', tab: V.pnl.tab === 'ch' ? 'chron' : V.pnl.tab, back: V.pnl.back || null };   /* r3.826：情報改 C 版型 */
    if (V.pnl && V.pnl.k === 'tech' && !V.pnl.old && U.ext.v2tech) V.pnl = { k: 'v2tech', br: V.pnl.br, sel: V.pnl.sel, back: V.pnl.back || null };   /* r3.826：研發改 C 版型 */
    if (V.pnl && V.pnl.k === 'shuren' && !V.pnl.old && U.ext.v2shuren) V.pnl = { k: 'v2shuren', id: V.pnl.id, n: V.pnl.n, back: V.pnl.back || null };   /* r3.826：修練所改 C 版型 */
    if (V.pnl && (V.pnl.k === 'news' || V.pnl.k === 'gushin') && !V.pnl.old && U.ext['v2' + V.pnl.k]) V.pnl = { k: 'v2' + V.pnl.k, L: V.pnl.L, back: V.pnl.back || null };   /* r3.826：天下動向、家臣具申改 C 版型 */
    if (V.pnl && V.pnl.k === 'site' && !V.pnl.old && U.ext.v2site && S().X[V.pnl.id] && !S().X[V.pnl.id].city) V.pnl = { k: 'v2site', id: V.pnl.id, back: V.pnl.back || null };   /* r3.826：據點建設改卷軸卡 */
    if (V.pnl && V.pnl.k === 'hero' && !V.pnl.old && U.ext.v2hero) V.pnl = Object.assign({}, V.pnl, { k: 'v2hero' });   /* r3.826：選武將（監工、研究）改 C 版型 */
    if (V.pnl && V.pnl.k === 'dact' && !V.pnl.old && U.ext.v2dact) V.pnl = { k: 'v2dact', g: V.pnl.g, a: V.pnl.a, back: V.pnl.back || null };   /* r3.826：交涉改 C 版型（條件 → 使者） */
    if (V.pnl && V.pnl.k === 'report' && !V.pnl.old && U.ext.v2report) V.pnl = Object.assign({}, V.pnl, { k: 'v2report' });   /* r3.826：戰報改 C 版型 */
    if (V.pnl && V.pnl.k === 'exit' && !V.pnl.old && U.ext.v2exit) V.pnl = { k: 'v2exit', to: V.pnl.to, from: V.pnl.from, back: V.pnl.back || null };   /* r3.826：跨區出口改 C 版型 */
    if (V.pnl && V.pnl.k === 'dipl' && !V.pnl.old && U.ext.v2dipl) V.pnl = { k: 'v2dipl', sel: V.pnl.sel, back: V.pnl.back || null };   /* r3.826：外交改 C 版型 */
    if (V.pnl && V.pnl.k === 'list' && !V.pnl.old && U.ext.v2sites) V.pnl = { k: 'v2sites', back: V.pnl.back || null };
    if (V.pnl && V.pnl.k === 'reward' && !V.pnl.old && U.ext.v2reward) V.pnl = { k: 'v2reward', n: V.pnl.n, back: V.pnl.back || null };   /* r3.826：賞賜武將改用新版（名物仍用原本的頁） */
    if (V.pnl && V.pnl.k === 'exp' && U.ext.v2exp) V.pnl = { k: 'v2exp', id: V.pnl.id, m: V.pnl.m || 'exp', lv: V.pnl.lv, back: V.pnl.back || null };   /* r3.826：軍備改用新版（募兵、訓練、築防） */
    const p = V.pnl; if (reg) V.pnlBox = null; const bk = p.back && U.ext[p.back.k]; if (bk && bk.bg) { const r0 = reg; reg = false; bk.bg(p.back); reg = r0; } try { (({ from: pFrom, pickGen: pPickGen, mil: pMil, arms: pArms, hero: pHero, march: pMarch, wisel: pWisel, xfer: pXfer, report: pReport, tech: pTech, exit: pExit, load: pLoad, sys: pSys, list: pList, site: pSite, pickH: pPickH, pickB: pPickB, lord: pLord, tgts: pTgts, confirm: pConfirm })[p.k] || (U.ext[p.k]) || (TK.WAR && TK.WAR.panels[p.k]))(p); } finally { setPal(K.L); } }   /* U.ext：其他檔的面板（416 人事） */
  function scrollList(f, n, rowH, draw) { const top = f.y + 34, hh = f.h - 42; maxSc = Math.max(0, n * rowH - hh); V.sc = Math.max(0, Math.min(maxSc, V.sc));
    clip(f.x + 6, top, f.w - 12, hh, () => { const reg0 = reg; for (let i = 0; i < n; i++) { const y = top + i * rowH - V.sc; if (y + rowH < top || y > top + hh) continue; reg = reg0 && y >= top - 2 && y + rowH <= top + hh + 2; draw(i, y); } reg = reg0; });
    if (maxSc > 0) { const c = ctx(), bh = Math.max(20, hh * hh / (hh + maxSc)), by = top + (hh - bh) * (V.sc / maxSc); c.fillStyle = 'rgba(227,194,122,.4)'; c.fillRect(f.x + f.w - 6, by, 3, bh); } }

  function pExit(p) { const f = frame('往哪一區？', 280, 60 + p.to.length * 34); p.to.forEach((r, i) => btn(f.x + 16, f.y + 38 + i * 34, f.w - 32, 32, '→ ' + regName(r) + '（' + ownTxt(r) + '）', () => goRegion(r, null, p.from), { fs: 13 })); }
  function slotTxt(k, s) { if (!s) return '（空）'; const d = new Date(s.at), f = D().FB[s.pf]; return (f ? f.n : '?') + '　' + TK.timeTxt(s.t) + '　' + (d.getMonth() + 1) + '/' + d.getDate() + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  function pLoad() { const f = frame('讀取存檔', 420, 200); (V.saves || []).forEach(([k, s], i) => { const y = f.y + 40 + i * 36;
      G.txt(k === 'auto' ? '自動' : '欄 ' + k, f.x + 16, y + 14, 13, C.gold); G.txt(slotTxt(k, s), f.x + 60, y + 14, 13, s ? C.ink : C.dim);
      btn(f.x + f.w - 70, y + 2, 56, 32, '讀取', () => { if (!TK.restore(k)) return toast('讀取失敗'); U.open('world'); toast('已讀取：' + TK.timeTxt()); }, { off: !s, fs: 13 }); }); }
  /* r3.819：跟劇情模式一樣，3 秒內連點「系統」5 次開測試頁（test.html 一律開） */
  let sysT = []; U.dev = () => !!U.devOn || /test\.html$/.test(location.pathname);
  function sysTap() { const t = performance.now(); sysT = sysT.filter(q => t - q < 3000).concat(t); if (!U.dev() && sysT.length >= 5) { U.devOn = true; sysT = []; toast('已開啟測試頁'); } }
  function pSys() { const f = frame('系統', 500, 262); if (U._sysR && reg) B.push({ x: U._sysR[0], y: U._sysR[1], w: U._sysR[2], h: U._sysR[3], t: '_sys', f: () => sysTap() });   /* 面板開著也能連點 */ if (U.dev() && U.ext.tktest) btn(f.x + f.w - 150, f.y + 6, 80, 28, '測試', () => panel({ k: 'tktest', back: { k: 'sys' } }), { fs: 13 }); if (!V.saves2) V.saves2 = ['auto', 1, 2, 3].map(k => [k, TK.peek(k)]);
    V.saves2.forEach(([k, s], i) => { const y = f.y + 38 + i * 40;
      G.txt(k === 'auto' ? '自動' : '欄 ' + k, f.x + 16, y + 16, 14, C.gold); G.txt(fit(slotTxt(k, s), 250, 13), f.x + 64, y + 16, 13, s ? C.ink : C.dim);
      if (k !== 'auto') btn(f.x + f.w - 148, y + 1, 64, 30, '存檔', () => { if (TK.save(k)) { toast('已存到欄 ' + k); V.saves2 = null; } else toast('存檔失敗'); }, { fs: 13 });
      btn(f.x + f.w - 78, y + 1, 64, 30, '讀取', () => { if (!TK.restore(k)) return toast('讀取失敗'); V.saves2 = null; V.pnl = null; V.site = null; U.open('world'); toast('已讀取：' + TK.timeTxt()); }, { off: !s, fs: 13 }); });
    btn(f.x + 16, f.y + f.h - 40, 160, 32, '回首頁（自動存檔）', () => { TK.save('auto'); V.saves2 = null; TK.exit(); }, { fs: 13 });
    G.txt('每 10 天自動存一次', f.x + 190, f.y + f.h - 24, 13, C.dim); }

  /* ---------- 領地一覽 ---------- */
  function pList() { const f = frame('內政：領地一覽', Math.min(640, G.LW - 40), G.LH - 30), ids = TK.sitesOf(pf()).sort((a, b) => (S().X[b].city - S().X[a].city) || (a < b ? -1 : 1));
    G.txt('城 ' + ids.filter(i => S().X[i].city).length + '・據點 ' + ids.filter(i => !S().X[i].city).length, f.x + f.w - 44, f.y + 15, 12, C.sub, 'right');
    scrollList(f, ids.length, 40, (i, y) => { const id = ids[i], x = S().X[id], s = D().S[id], inc = TK.mInc(id);
      box(f.x + 10, y + 2, f.w - 24, 36, i % 2 ? C.row : C.row2);
      G.txt(fit(M.siteName(id), 120, 13), f.x + 18, y + 20, 13, x.city ? C.gold : C.ink, 'left', G.FONT_S, 900);
      G.txt(fit(regName(s.r), 54, 12), f.x + 146, y + 20, 12, C.sub);
      G.txt(fit(x.city ? (x.cap ? '主城' : '分城') + ' Lv' + x.hm : '據點 Lv' + x.lv, 84, 12), f.x + 206, y + 20, 12, C.sub);   /* 量寬截字，不疊到收入欄 */
      G.txt(fit(TK.RES.filter(r => inc[r]).map(r => TK.RN[r] + inc[r]).join(' '), (x.q ? f.x + f.w - 156 : f.x + f.w - 100) - (f.x + 296), 12), f.x + 296, y + 20, 12, C.ok);
      if (x.q) G.txt(fit(qName(x.q) + '　剩 ' + TK.qDays(x.q) + ' 日', 140 - 90 + 80, 12), f.x + f.w - 150, y + 20, 12, '#ffb040');
      btn(f.x + f.w - 86, y + 5, 66, 30, x.city ? '內政' : '建設', () => { goRegion(s.r, id); panel({ k: x.city ? 'city' : 'site', id }); }, { fs: 12 }); }); }

  /* ---------- 城 ---------- */
  function secHead(x, y, w, label, right) { G.txt(label, x, y, 12, K.P.acc, 'left', G.FONT_S, 900); if (right) G.txt(right, x + w, y, 12, K.P.sub, 'right');
    const dy = Math.round(6 * G.FS()) + 3; if (!K.h3('ui_divider', x, y + dy, w, 5)) { const c = ctx(); c.fillStyle = K.P.line; c.fillRect(x, y + dy + 1, w, 1); } }   /* 線跟字高走，大字不壓線 */
  /* ---------- 據點 ---------- */
  function pSite(p) { const id = p.id, x = S().X[id], s = D().S[id], N = D().N, f = frame(M.siteName(id) + '　據點 Lv' + x.lv, Math.min(600, G.LW - 30), 262), inc = TK.mInc(id);
    let y = f.y + 36; G.txt(regName(s.r) + '｜產物 ' + s.prod + (s.port ? '・港' : '') + '｜人口 ' + x.pop + '／' + TK.popCap(x) + '｜每月 ' + (TK.RES.filter(r => inc[r]).map(r => TK.RN[r] + inc[r]).join(' ') || '無'), f.x + 14, y, 13, C.sub);
    if (x.q) G.txt('工程中：' + qName(x.q) + '（剩 ' + TK.qDays(x.q) + ' 日）', f.x + 14, y + 16, 12, '#ffb040');
    y += 30;
    const row = (label, info, ok, cost, t, fn, why) => { box(f.x + 14, y, f.w - 28, 48, C.row2, 'rgba(227,194,122,.25)');
      G.txt(label, f.x + 24, y + 14, 14, C.gold, 'left', G.FONT_S, 900); G.txt(fit(info, f.w - 150, 12), f.x + 24, y + 34, 12, cost && !TK.afford(pf(), cost) ? C.red : C.sub);
      btn(f.x + f.w - 108, y + 9, 84, 30, t, fn, { main: 1, fs: 13, off: !ok, why }); y += 54; };
    const pm = N.siteBld.max, lm = N.siteLv.max, pc = x.pb < pm ? TK.pbCost(x.pb + 1, x) : null, lc = x.lv < lm ? TK.lvCost(x.lv + 1, x) : null;
    row('產出建物 Lv' + x.pb + '／' + pm + '（' + s.prod + ' ' + (N.siteProd[x.pb] || 0) * 3 + '／月）', pc ? '→ Lv' + (x.pb + 1) + '：' + TK.costTxt(pc) + '　工期 ' + TK.timeOf(x.pb + 1, x) * 10 + ' 日　產出 ' + N.siteProd[x.pb + 1] * 3 : '已達最高等級', !!pc && !x.q, pc, x.pb ? '升級' : '建造', () => U.supPick('派誰監工產出建物？', n => TK.upPb(pf(), id, 0, n), p), pc ? '已有工程進行中' : '已達最高等級');
    row('據點等級 Lv' + x.lv + '／' + lm, lc ? '→ Lv' + (x.lv + 1) + '：' + TK.costTxt(lc) + '　工期 ' + TK.timeOf(x.lv + 1, x) * 10 + ' 日　人口上限 +' + N.popSiteLv : '已達最高等級', !!lc && !x.q, lc, '升級', () => U.supPick('派誰監工據點升級？', n => TK.upLv(pf(), id, 0, n), p), lc ? '已有工程進行中' : '已達最高等級');
    row('升為分城', x.lv < lm ? '據點等級升滿（Lv' + lm + '）才能升城' : TK.costTxt(N.toCity.c) + '　工期 ' + N.toCity.t * 10 + ' 日　升城後可開發、蓋建築' + (s.main ? '，改稱「' + D().R[s.r].city + '」' : ''), x.lv >= lm && !x.q, x.lv >= lm ? N.toCity.c : null, '升城', () => U.supPick('派誰監工升城？', n => TK.toCity(pf(), id, 0, n), p), x.lv < lm ? '據點等級要先升滿' : '已有工程進行中'); }

  /* ---------- 選武將（開發） ---------- */
  function pPickH(p) { const x = S().X[p.id], si = TK.DEV[p.item][1], f = frame('派誰開發「' + TK.DEV[p.item][0] + '」？', Math.min(480, G.LW - 40), G.LH - 30);
    const L = TK.heroesOf(pf()).sort((a, b) => (S().H[a].busy - S().H[b].busy) || TK.hs(b)[si] - TK.hs(a)[si]);
    G.txt('目前 ' + Math.round(x.dev[p.item]), f.x + f.w - 44, f.y + 15, 13, C.sub, 'right');
    scrollList(f, L.length, 40, (i, y) => { const n = L[i], h = D().HB[n], hs = TK.hs(n), busy = S().H[n].busy, g = TK.devGain(x, p.item, n);
      box(f.x + 10, y + 2, f.w - 24, 36, i % 2 ? C.row : C.row2);
      G.txt(n, f.x + 18, y + 20, 13, busy ? C.dim : C.ink, 'left', G.FONT_S, 900); G.txt(BODY[si] + ' ' + hs[si], f.x + 170, y + 20, 13, C.gold);
      G.txt(busy ? '正在忙' : '+' + g, f.x + 240, y + 20, 13, busy ? C.dim : C.ok);
      btn(f.x + f.w - 86, y + 5, 66, 30, '派遣', () => { if (res(TK.dev(pf(), p.id, p.item, n))) { V.pnl = p.back; jobGo(n, p.back); } }, { fs: 12, off: busy, why: '正在忙' }); }); }

  /* ---------- 選建物 ---------- */
  function pPickB(p) { const x = S().X[p.id], s = D().S[p.id], N = D().N, ks = Object.keys(N.bld).filter(k => k !== 'honmaru' && (!N.bld[k].port || (s.port && (!p.tile || !TK.CG || TK.CG.can(p.id, ...TK.CG.unkey(p.tile), k) === true)))),   /* 420：港口要靠水的格子 */ f = frame('蓋什麼？', Math.min(560, G.LW - 40), G.LH - 30);
    const EF = { souko: '倉庫儲量', heiei: '補兵、訓練', kobo: '攻城器具', kenkyu: '研發', kojo: '武將學習', minato: '航路、通商' };
    scrollList(f, ks.length, 40, (i, y) => { const k = ks[i], b = N.bld[k], c = TK.bldCost(k, 1, x), have = x.b.some(q => q && q.k === k);
      box(f.x + 10, y + 2, f.w - 24, 36, i % 2 ? C.row : C.row2);
      G.txt(b.n + (have ? '（已有）' : ''), f.x + 18, y + 20, 13, C.ink, 'left', G.FONT_S, 900);
      const ef = b.comPt ? '商業 +' + b.comPt + '／級' : b.agrPt ? '農業 +' + b.agrPt + '／級' : b.goldF ? '金 +' + b.goldF + '／級' : b.gold ? '金 +' + b.gold * 100 + '%／級' : b.food ? '糧 +' + b.food * 100 + '%／級' : b.wood ? '木 +' + b.wood + '／級' : b.stone ? '石 +' + b.stone + '／級' : b.iron ? '鐵 +' + b.iron + '／級' : EF[k] || '';
      G.txt(ef, f.x + 120, y + 20, 13, C.sub); G.txt(TK.costTxt(c) + '・' + TK.timeOf(1, x) * 10 + '日', f.x + 270, y + 20, 13, TK.afford(pf(), c) ? C.ok : C.red);
      btn(f.x + f.w - 86, y + 5, 66, 30, '建造', () => U.supPick('派誰監工「' + b.n + '」？', n => TK.build(pf(), p.id, p.slot, k, 0, p.tile, n), p.back), { fs: 12, off: TK.qFull(x), why: '同時施工已滿' }); }); }

  /* ---------- 任命城主 ---------- */
  function pLord(p) { const x = S().X[p.id], f = frame('任命「' + M.siteName(p.id) + '」城主', Math.min(520, G.LW - 40), G.LH - 30), L = [''].concat(TK.heroesOf(pf()).sort((a, b) => (TK.hs(b)[3] + TK.hs(b)[2]) - (TK.hs(a)[3] + TK.hs(a)[2])));
    scrollList(f, L.length, 40, (i, y) => { const n = L[i], h = n && D().HB[n], hs = n ? TK.hs(n) : [], cur = Object.keys(S().X).find(k => S().X[k].lord === n && n);
      box(f.x + 10, y + 2, f.w - 24, 36, i % 2 ? C.row : C.row2);
      G.txt(n || '（不設城主）', f.x + 18, y + 20, 13, C.ink, 'left', G.FONT_S, 900);
      if (h) { G.txt('政 ' + hs[3] + '　智 ' + hs[2], f.x + 150, y + 20, 13, C.gold); if (cur) G.txt('現任 ' + M.siteName(cur) + ' 城主', f.x + 250, y + 20, 13, C.dim); }
      btn(f.x + f.w - 86, y + 5, 66, 30, x.lord === n ? '現任' : '任命', () => { if (res(TK.setLord(pf(), p.id, n))) { V.pnl = p.back; if (n && TK.CL && TK.CL.scene) TK.CL.scene({ f: pf(), L: TK.D.FB[pf()].lead === n ? '' : TK.D.FB[pf()].lead, R: n, k: 'lord', v: { C: M.siteName(p.id) } }); } }, { fs: 12, off: x.lord === n && !!n }); }); }

  /* ---------- 武將一覽 ---------- */

  /* ======================= 軍事（2A） ======================= */
  /* ---------- 研發（410） ---------- */
  function para(t, x, y, w, s, col, lh) { const c = ctx(); c.font = `700 ${s * G.FS()}px ${G.FONT}`; const P = t.split('；'), L = [];   /* 多個效果：一項一行（前面加・），太長再折行 */
    for (const q of P) G.wrap((P.length > 1 ? '・' : '') + q, P.length > 1 ? w - 14 : w).forEach((l, j) => L.push(j && P.length > 1 ? '　' + l : l));   /* 只有多項時才縮排（縮排算進寬度） */
    L.forEach((l, i) => G.txt(l, x, y + i * lh, s, col)); return L.length; }
  const TBI = { nai: 'icon_tech_domestic', jo: 'icon_tech_fortification', ki: 'icon_tech_machinery', hei: 'icon_tech_tactics', rei: 'icon_tech_spirit' };
  const houseIc = f => { const c = D().FB[f] && D().FB[f].crest; return c ? 'icon_tech_house_' + c.slice(-2) : null; };
  TK.techIcon = (br, fac) => (br === 'fac' ? houseIc(fac) : TBI[br]);   /* 研發圖示（第三批）：五支共用分支圖，專屬科技用各家家紋典籍 */
  function pTech(p) { const f = frame('研發', Math.min(780, G.LW - 20), G.LH - 12), F0 = pf(), fs = S().F[F0], T = D().T, BR = T.br, gain = TK.rpGain(F0), X0 = f.x + 16, W = f.w - 32;
    const DW = 214, GW = W - DW - 12; maxSc = 0;   /* 左：科技格；右：說明 */
    let y = f.y + 38;
    /* 研發中 */
    G.txt('研發點　每月 +' + Math.round(gain * 3) + (fs.rp ? '　累積 ' + Math.round(fs.rp) : ''), X0, y + 8, 12, C.ink, 'left', G.FONT, 900);
    btn(X0 + W - 120, y - 4, 120, 28, '派武將研究', () => panel({ k: 'hero', title: '派誰研究？', si: 2, gain: n => '+' + TK.studyGain(F0, n) + ' 研發點', go: n => TK.study(F0, n), back: p }), { fs: 12, off: !fs.rs.length || !fs.cmd, why: !fs.rs.length ? '要先選一項研發' : '命令不足' });
    const sl = TK.techSlots(F0), sw = (W - 8 * (sl - 1)) / sl;
    for (let i = 0; i < sl; i++) { const o = fs.rs[i], x0 = X0 + i * (sw + 8), yy = y + 20;
      if (!K.nine('ui_slot_frame', x0, yy, sw, 30, 0.3)) box(x0, yy, sw, 30, C.row2, C.line);
      if (!o) { G.txt('（空）', x0 + sw / 2, yy + 15, 12, C.dim, 'center'); continue; }
      const need = TK.techCost(F0, o.n, o.to).rp, left = Math.max(0, need - o.p), et = gain ? Math.ceil(left / (gain / fs.rs.length)) : 0;
      G.txt(fit(o.n + ' Lv' + o.to, 110, 12), x0 + 10, yy + 15, 12, C.ink, 'left', G.FONT_S, 900);
      K.bar(x0 + 124, yy + 10, sw - 124 - 70, 10, o.p / need);
      G.txt(gain ? '約 ' + et * 10 + ' 日' : '無研發點', x0 + sw - 10, yy + 15, 12, gain ? C.sub : C.red, 'right'); }
    y += 58;
    /* 分頁 */
    { const tw = Math.min(90, Math.floor((f.x + f.w - 14 - X0) / BR.length)), ic = tw >= 80; BR.forEach(([k, n], i) => btn(X0 + i * tw, y - 4, tw - 4, 32, n, () => { p.br = k; p.sel = null; }, { fs: 13, on: p.br === k, icon: ic ? TK.techIcon(k, F0) : null })); }   /* r3.825：窄畫面分支鍵縮寬，「專屬」不超出 */
    y += 34;
    const L = T.list.filter(q => q.br === p.br), top = y, bot = f.y + f.h - 10;
    const card = (q, cx, cy, cw, ch) => { const st = TK.techState(F0, q.n), on = p.sel === q.n, lock = st.k === 'lock';
      if (!K.nine(lock ? 'ui_slot_lock' : 'ui_slot_frame', cx, cy, cw, ch, 0.3)) box(cx, cy, cw, ch, lock ? 'rgba(0,0,0,.25)' : C.row2, C.line);
      if (on) { const c = ctx(); c.strokeStyle = '#b8352a'; c.lineWidth = 2; G.rr(cx + 1, cy + 1, cw - 2, ch - 2, 4); c.stroke(); }
      const ly = cy + ch - 11, wide = cw >= 150;
      G.txt(fit(q.n, cw - (wide ? 46 : 14), 14), cx + 8, cy + (wide ? ch / 2 : 5 + 7 * G.FS()), 14, lock ? '#cdbfa6' : C.ink, 'left', G.FONT_S, 900);   /* 窄卡：名稱一行、下一行等級點＋狀態；寬卡（專屬）：一行 */
      const px = wide ? cx + cw - 66 : cx + 11, py = wide ? cy + ch / 2 : ly;
      for (let j = 0; j < 3; j++) { const c = ctx(); c.beginPath(); c.arc(px + j * 9, py, 3, 0, 7); c.fillStyle = j < st.lv ? '#c9a45c' : lock ? 'rgba(205,191,166,.35)' : 'rgba(90,74,58,.35)'; c.fill(); }
      const rx = cx + cw - 8, ry = wide ? cy + ch / 2 : ly;
      if (lock) K.icon('ui_slot_lock_icon', rx - 7, ry - 1, 13);
      else if (st.k === 'run') K.bar(wide ? rx - 34 : px + 26, ry - 4, wide ? 34 : rx - px - 26, 8, st.r.p / TK.techCost(F0, q.n, st.r.to).rp);
      else if (st.k === 'max') G.txt('最高', rx, ry, 12, C.gold, 'right', G.FONT, 900);
      else G.txt(TK.techCost(F0, q.n, st.lv + 1).rp + (wide ? ' 點' : ''), rx, ry, 12, C.sub, 'right');   /* 窄卡只寫數字（說明欄寫「研發點」） */
      if (reg) B.push({ x: cx, y: cy, w: cw, h: ch, t: q.n, f: () => { p.sel = q.n; } }); };
    if (p.br === 'fac') { const own = L.filter(q => q.fac === F0), rest = L.filter(q => q.fac !== F0), A = own.concat(rest), cols = 4, gap = 6, cw = (GW - gap * (cols - 1)) / cols, rh = Math.min(43, (bot - top) / Math.ceil(A.length / cols)), ch = rh - 5;
      scrollBox(X0, top, GW, bot - top, Math.ceil(A.length / cols) * rh, (oy) => A.forEach((q, i) => { const cy = top + Math.floor(i / cols) * rh - oy; if (cy + ch < top || cy > bot) return; const r0 = reg; reg = r0 && cy >= top - 1 && cy + ch <= bot + 1; card(q, X0 + (i % cols) * (cw + gap), cy, cw, ch); reg = r0; }));
      if (!p.sel) p.sel = own[0] && own[0].n; }
    else { const tiers = [1, 2, 3, 4, 5], rh = Math.min(54, (bot - top) / 5), lw = 46, gap = 6, mx = Math.max(...tiers.map(t => L.filter(q => q.t === t).length)), cw = Math.min(132, (GW - lw - gap * (mx - 1)) / mx);
      tiers.forEach((t, i) => { const cy = top + i * rh, R = L.filter(q => q.t === t); G.txt('第' + '一二三四五'[i] + '階', X0 + lw / 2 - 2, cy + (rh - 4) / 2, 13, C.gold, 'center', G.FONT_S, 900);
        R.forEach((q, j) => card(q, X0 + lw + j * (cw + gap), cy, cw, rh - 6)); });
      if (!p.sel && L.length) p.sel = L[0].n; }
    /* 說明 */
    const q = p.sel && TK.techOf(p.sel), dx = X0 + GW + 12, dy = top, dh = bot - top; box(dx, dy, DW, dh, C.row2, C.line);
    if (!q) return; const st = TK.techState(F0, q.n), tx = dx + 12, tw = DW - 24, L13 = Math.round(13 * G.FS()) + 4, L12 = Math.round(12 * G.FS()) + 4; let yy = dy + 16;   /* 行高跟字體設定走 */
    if (TK.techIcon(q.br, q.fac) && K.icon(TK.techIcon(q.br, q.fac), tx + 15, yy + 6, 34)) { G.txt(fit(q.n, tw - 40, 16), tx + 38, yy, 16, C.ink, 'left', G.FONT_S, 900); yy += Math.round(16 * G.FS()) + 2; G.txt(q.br === 'fac' ? D().FB[q.fac].n + '專屬' : (BR.find(b => b[0] === q.br) || [, ''])[1] + '・第' + '一二三四五'[q.t - 1] + '階', tx + 38, yy, 12, C.sub, 'left'); yy += L12 + 6; } else { G.txt(q.n, tx, yy, 14, C.ink, 'left', G.FONT_S, 900); yy += L13 + 3; }
    G.txt('目前　Lv' + st.lv + '／3', tx, yy, 13, C.gold, 'left', G.FONT, 900); yy += L13;
    yy += para(st.lv ? q.d[st.lv - 1] : '尚未研發', tx, yy, tw, 12, st.lv ? C.ink : C.dim, L12) * L12 + 6;
    if (st.lv < 3) { G.txt('下一級　Lv' + (st.lv + 1), tx, yy, 13, C.gold, 'left', G.FONT, 900); yy += L13; yy += para(q.d[st.lv], tx, yy, tw, 12, C.ok, L12) * L12 + 6;
      const c = TK.techCost(F0, q.n, st.lv + 1); G.txt('研發點 ' + c.rp + '　金 ' + c.gold, tx, yy, 13, fs.res.gold >= c.gold ? C.sub : C.red); yy += L13;
      if (gain && st.k === 'open') { const n = Math.ceil(Math.max(0, c.rp - (fs.rp || 0)) / gain); G.txt('約 ' + Math.max(1, n * 10 - (S().d || 0)) + ' 日完成', tx, yy, 13, C.sub); } }
    const by = dy + dh - 40;
    if (st.k === 'lock') para(st.why, tx, by - 4, tw, 12, C.red, 16);
    else if (st.k === 'run') btn(tx, by, tw, 32, '取消研發', () => res(TK.techCancel(F0, q.n)), { fs: 13 });
    else if (st.k === 'open') { const full = fs.rs.length >= TK.techSlots(F0); btn(tx, by, tw, 32, st.lv ? '研發 Lv' + (st.lv + 1) : '開始研發', () => { if (res(TK.research(F0, q.n))) toast('開始研發「' + q.n + '」'); }, { fs: 14, main: 1, off: full || !fs.cmd, why: full ? '研發欄已滿' : '命令不足' }); } }
  /* 可捲動的區塊（拖曳捲動共用 V.sc） */
  function scrollBox(x, y, w, h, total, draw) { maxSc = Math.max(0, total - h); V.sc = Math.max(0, Math.min(maxSc, V.sc)); clip(x, y, w, h, () => draw(V.sc));
    if (maxSc > 0) { const c = ctx(), bh = Math.max(20, h * h / (h + maxSc)), by = y + (h - bh) * (V.sc / maxSc); c.fillStyle = 'rgba(133,79,11,.45)'; c.fillRect(x + w - 3, by, 3, bh); } }
  /* r3.821：軍事畫面改版——兵種站姿、兵力條、資源圖示 */
  const RIC = { gold: 'icon_gold', food: 'icon_food', wood: 'icon_wood', stone: 'icon_stone', iron: 'icon_iron' };
  const costIc = (x0, y, c, ok) => { let tx = x0; for (const r of TK.RES) { if (!c || !c[r]) continue; K.icon(RIC[r], tx + 7, y, 14); G.txt(String(c[r]), tx + 16, y + 1, 12, ok ? C.ink : C.red, 'left', G.FONT, 900); ctx().font = `900 ${12 * G.FS()}px ${G.FONT}`; tx += 26 + ctx().measureText(String(c[r])).width; } return tx; };
  const uPic = (k, cx, by, h, fb) => { if (!(TK.WAR && TK.WAR.unitPic && TK.WAR.unitPic(pf(), k, cx, by, h))) { box(cx - h * 0.32, by - h * 0.72, h * 0.64, h * 0.64, 'rgba(133,79,11,.18)', 'rgba(133,79,11,.4)', 6); G.txt(TK.ttName(k).slice(0, 1), cx, by - h * 0.4, Math.round(h * 0.34), C.gold, 'center', G.FONT_S, 900); } };
  function pMil() { const f = frame('軍事：駐軍一覽', Math.min(720, G.LW - 24), G.LH - 20), me = pf(), s = S().F[me], ids = TK.sitesOf(me).sort((a, b) => (S().X[b].city - S().X[a].city) || TK.teams(S().X[b].tr) - TK.teams(S().X[a].tr)), np = S().P.filter(q => q.by === me).length;
    const x0 = f.x + 14, W = f.w - 28; let y = f.y + 40;
    /* 上方：兵種等級（站姿＋Lv）、總兵力、兵餉 */
    const tot = ids.reduce((a, id) => a + TK.teams(S().X[id].tr), 0), wdT = ids.reduce((a, id) => a + (S().X[id].wd || []).reduce((u, w) => u + w[1], 0), 0), pay = TK.payOf ? TK.payOf(me) : 0, pe = D().N.mil.payEvery || 3;
    box(x0, y, W, 58, 'rgba(255,250,236,.72)', 'rgba(133,79,11,.32)', 6); const cw = Math.min(66, (W - 230) / 6);
    TK.TT.forEach((k, i) => { const cx = x0 + 14 + cw / 2 + i * cw; uPic(k, cx, y + 44, 40); G.txt(TK.ttName(k), cx, y + 50, 11, C.ink, 'center', G.FONT_S, 900); box(cx + 8, y + 4, 26, 15, 'rgba(26,15,12,.78)', '#c9a45c', 7); G.txt('Lv' + s.lv[k], cx + 21, y + 12, 10, '#f0d896', 'center', G.FONT, 900); });
    const rx = x0 + W - 10; G.txt('總兵力 ' + tot + ' 隊', rx, y + 16, 13, C.ink, 'right', G.FONT_S, 900); G.txt((wdT ? '傷兵 ' + wdT + '　' : '') + '兵餉 −' + pay + '／月', rx, y + 38, 12, s.res.gold < pay ? C.red : C.sub, 'right', G.FONT_S, 900);
    if (np) btn(rx - 96, y + 44, 92, 24, '俘虜 ' + np + ' 人', () => panel({ k: 'pris', back: V.pnl }), { fs: 11, main: 1 });
    y += 66; const RH = 58, top = y, hh = f.y + f.h - 12 - top;
    maxSc = Math.max(0, ids.length * RH - hh); V.sc = Math.max(0, Math.min(maxSc, V.sc)); const r0 = reg; clip(x0 - 4, top, W + 8, hh, () => {
      ids.forEach((id, i) => { const yy = top + i * RH - V.sc; if (yy + RH < top || yy > top + hh) return; reg = r0 && yy >= top - 1 && yy + RH <= top + hh + 1; const x = S().X[id], n = TK.teams(x.tr), cap = TK.garCap(x), wd = (x.wd || []).reduce((a, w) => a + w[1], 0), dc = TK.defCap(id);
        box(x0, yy + 2, W, RH - 6, i % 2 ? C.row : C.row2, 'rgba(133,79,11,.28)', 6);
        G.txt(fit(M.siteName(id), 118, 14), x0 + 12, yy + 18, 14, x.city ? C.gold : C.ink, 'left', G.FONT_S, 900); G.txt(x.cap ? '主城' : x.city ? '城' : '據點 Lv' + (x.lv || 1), x0 + 12, yy + 38, 11, C.sub, 'left', G.FONT_S, 900);
        /* 兵力條 */ const bx = x0 + 140, bw = Math.min(150, W - 420); G.txt(n + '／' + cap + ' 隊', bx, yy + 16, 13, n > cap ? C.red : C.ink, 'left', G.FONT, 900); K.bar(bx, yy + 26, bw, 10, Math.min(1, n / Math.max(1, cap)));
        G.txt('城防 Lv' + x.def.lv + '／' + dc + (wd ? '　傷兵 ' + wd : ''), bx, yy + 46, 11, wd ? C.red : C.sub, 'left', G.FONT_S, 900);
        /* 兵種組成：小站姿＋數量 */ let tx = bx + bw + 16; const lim = x0 + W - (x.city ? 168 : 90); for (const k of TK.TT) { const v = x.tr[k] || 0; if (!v || tx + 40 > lim) continue; uPic(k, tx + 12, yy + 44, 30); G.txt(String(v), tx + 26, yy + 40, 12, C.ink, 'left', G.FONT, 900); tx += 46; }
        if (x.city) btn(x0 + W - 158, yy + 11, 72, 32, '軍備', () => panel({ k: 'arms', id, back: V.pnl }), { fs: 13, main: 1 });
        btn(x0 + W - 80, yy + 11, 72, 32, '調兵', () => panel({ k: 'xfer', id, tr: {}, back: V.pnl }), { fs: 13 }); }); }); reg = r0; }
  function pArms(p) { const id = p.id, x = S().X[id], s = S().F[pf()], m = D().N.mil, f = frame(M.siteName(id) + '　軍備', Math.min(720, G.LW - 24), G.LH - 20), x0 = f.x + 14, W = f.w - 28;
    let y = f.y + 40; const chip = (t, cx, col) => { ctx().font = `900 ${12 * G.FS()}px ${G.FONT_S}`; const w = ctx().measureText(t).width + 18; box(cx, y, w, 24, 'rgba(26,15,12,.78)', '#c9a45c', 12); G.txt(t, cx + w / 2, y + 12, 12, col || '#f0d896', 'center', G.FONT_S, 900); return cx + w + 8; };
    { let cx = x0; cx = chip('兵營 Lv' + TK.heiei(x), cx); cx = chip('每月補 ' + TK.recSpd(pf(), x) * 3 + ' 隊', cx); cx = chip('兵種上限 Lv' + Math.min(5, TK.trainCap(pf())), cx);
      if (!TK.heiei(x) && TK.CG && TK.CG.best) btn(Math.min(cx + 4, x0 + W - 120), y - 2, 116, 26, '先蓋兵營', () => { const t = TK.CG.best(id, 'heiei'); panel({ k: 'city', id, mode: 'build', bt: t, pick: 'heiei' }); }, { fs: 12, main: 1 }); }   /* r3.825：沒有兵營時，徵兵鍵全灰；直接給建造入口 */
    y += 32; const RH = Math.max(36, Math.min(60, Math.floor((f.y + f.h - 12 - 48 - y) / 6))), bw2 = 50, bx0 = x0 + W - 80 - 3 * (bw2 + 6);
    TK.TT.forEach((k, i) => { const yy = y + i * RH, c = TK.troopCost(k, 1), need = m.xpNeed[s.lv[k]], mx = s.lv[k] >= TK.lvMax(pf(), k);
      box(x0, yy + 1, W, RH - 4, i % 2 ? C.row : C.row2, 'rgba(133,79,11,.28)', 6); uPic(k, x0 + 30, yy + RH - 6, RH - 6);
      G.txt(TK.ttName(k), x0 + 60, yy + RH * 0.32, 15, C.ink, 'left', G.FONT_S, 900); G.txt((x.tr[k] || 0) + ' 隊', x0 + 60, yy + RH * 0.7, 13, (x.tr[k] || 0) ? C.ok : C.dim, 'left', G.FONT, 900);
      const lx = x0 + 132, lw = Math.max(80, bx0 - lx - 150); G.txt('Lv' + s.lv[k], lx, yy + RH * 0.3, 14, C.gold, 'left', G.FONT, 900); G.txt(mx ? '最高' : need != null ? s.xp[k] + '／' + need : '', lx + lw, yy + RH * 0.3, 11, C.sub, 'right', G.FONT, 900); K.bar(lx, yy + RH * 0.48, lw, 9, mx || need == null ? 1 : s.xp[k] / need);
      costIc(lx + lw + 14, yy + RH * 0.3, c, TK.afford(pf(), c)); G.txt('／隊', lx + lw + 14, yy + RH * 0.68, 11, C.sub, 'left', G.FONT_S, 900);
      btn(x0 + W - 74, yy + (RH - 34) / 2, 68, Math.min(32, RH - 6), '訓練', () => panel({ k: 'hero', title: '派誰訓練「' + TK.ttName(k) + '」？', si: 0, gain: n => '+' + TK.trainGain(id, n) + ' 經驗', go: n => TK.train(pf(), id, k, n), back: p }), { fs: 13, off: s.lv[k] >= TK.lvCap(pf(), k) || !TK.heiei(x), why: mx ? '已達最高等級' : '已達兵種上限' }); });
    y += 6 * RH + 4; const cap = TK.defCap(id), dh = f.y + f.h - 12 - y;
    box(x0, y, W, dh, 'rgba(255,250,236,.72)', 'rgba(133,79,11,.32)', 6); const my = y + dh / 2;
    G.txt('城防 Lv' + x.def.lv + '／' + cap, x0 + 14, my - 8, 15, C.gold, 'left', G.FONT_S, 900); const dw = Math.max(100, W - 450); K.bar(x0 + 14, my + 4, dw, 9, x.def.lv >= cap ? 1 : x.def.xp / m.defNeed); G.txt(x.def.lv < cap ? '經驗 ' + x.def.xp + '／' + m.defNeed : '已達上限', x0 + 20 + dw, my + 9, 11, C.sub, 'left', G.FONT, 900);   /* r3.825：經驗數字放在進度條右邊，不壓城防等級 */
    [500, 1000].forEach((amt, j) => btn(x0 + W - 268 + j * 134, my - 16, 126, 32, '投入 金' + amt, () => panel({ k: 'hero', title: '派誰負責城防？', si: 3, gain: n => '+' + TK.fortGain(amt, n, pf()) + ' 經驗', go: n => TK.fortify(pf(), id, 'gold', amt, n), back: p }), { fs: 13, off: x.def.lv >= cap || s.res.gold < amt, why: x.def.lv >= cap ? '城防已達上限' : '金不足' })); }
  function pHero(p) { const f = frame(p.title, Math.min(480, G.LW - 40), G.LH - 30), si = p.si, L = TK.heroesOf(pf()).filter(n => !S().H[n].arm && !S().H[n].learn).sort((a, b) => (S().H[a].busy - S().H[b].busy) || TK.hs(b)[si] - TK.hs(a)[si]);
    if (!L.length) { G.txt('目前沒有可派的武將（都在出征或學習中）', f.x + f.w / 2, f.y + 80, 13, C.sub, 'center', G.FONT_S, 800); return; }   /* r3.825：清單空的時候說明原因 */
    scrollList(f, L.length, 40, (i, y) => { const n = L[i], h = D().HB[n], hs = TK.hs(n), busy = S().H[n].busy;
      box(f.x + 10, y + 2, f.w - 24, 36, i % 2 ? C.row : C.row2);
      G.txt(n, f.x + 18, y + 20, 13, busy ? C.dim : C.ink, 'left', G.FONT_S, 900); G.txt('統 ' + hs[0] + '　政 ' + hs[3] + '　智 ' + hs[2], f.x + 150, y + 20, 13, C.gold);
      G.txt(busy ? '正在忙' : p.gain(n), f.x + 290, y + 20, 13, busy ? C.dim : C.ok);
      btn(f.x + f.w - 86, y + 5, 66, 30, '派遣', () => { if (res(p.go(n))) { V.pnl = p.back; jobGo(n, p.back); } }, { fs: 12, off: busy, why: '正在忙' }); }); }
  /* 428：派出去的武將講一句再走；勢力主自己去的由重臣說 */
  function jobGo(n, back) { if (TK.CL && TK.CL.jobGo) TK.CL.jobGo(n, back); else toast(n + ' 出發'); }
  U.supPick = (title, go, back) => panel({ k: 'hero', title: title || '派誰監工？', si: 3, gain: () => '', go, back });   /* 建設、升級：選監工武將 */

  /* ---------- 出陣（信長式版面：上＝敵我對照、中＝武將卡（一將一兵種）、下＝兵糧／行軍／出陣） ---------- */
  const WS = { paper: '#efe6d2', paper2: '#e2d6bb', ink: '#1e1a17', sub: '#5a4a3a', brown: '#854f0b', lac: '#1a0f0c', gold: '#c9a45c', red: '#b8352a', green: '#5f8f3a' };
  const lacquer = (x, y, w, h) => K.lacquer(x, y, w, h);
  function slider(x, y, w, v, max, set) { const c = ctx(), k = max ? v / max : 0;
    c.fillStyle = WS.paper2; G.rr(x, y + 4, w, 6, 3); c.fill(); c.fillStyle = WS.brown; G.rr(x, y + 4, w * k, 6, 3); c.fill();
    c.beginPath(); c.arc(x + w * k, y + 7, 7, 0, 7); c.fillStyle = WS.paper; c.fill(); c.strokeStyle = WS.brown; c.lineWidth = 2; c.stroke();
    if (reg) B.push({ x: x - 8, y: y - 6, w: w + 16, h: 26, t: 'slider', f: null, drag: px => set(Math.round(Math.max(0, Math.min(1, (px - x) / w)) * max)) }); }
  function marchCtx(p) { const amb = !!p.reg, tgtR = amb ? p.reg : D().S[p.tgt].r;
    const O = TK.sitesOf(pf()).filter(id => TK.teams(S().X[id].tr) > 0).map(id => [id, TK.path(D().S[id].r, tgtR)]).filter(q => q[1]).sort((a, b) => a[1].length - b[1].length || TK.teams(S().X[b[0]].tr) - TK.teams(S().X[a[0]].tr));
    if ((!p.from || !O.some(q => q[0] === p.from)) && O.length) { p.from = O[0][0]; p.u = []; }
    const x = p.from && S().X[p.from], left = k => (x ? x.tr[k] || 0 : 0) - p.u.reduce((a, u) => a + (u.k === k ? u.c : 0), 0);
    return { amb, tgtR, O, x, left, maxG: amb ? D().N.mil.maxGen.city : TK.maxGen(p.tgt) }; }
  function addGen(p, n) { const mc = marchCtx(p), ks = TK.TT.filter(k => mc.left(k) > 0).sort((a, b) => mc.left(b) - mc.left(a)), k = ks[0] || 'yari';
    p.u.push({ n, k, c: Math.min(TK.leadTeams(n), Math.max(0, mc.left(k))) }); }
  function pMarch(p) { p.u = p.u || []; const mc = marchCtx(p), W = G.LW - 20, H = G.LH - 12, x0 = (G.LW - W) / 2, y0 = (G.LH - H) / 2, c = ctx(), sF = S().F[pf()];
    c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(0, 0, G.LW, G.LH); lacquer(x0, y0, W, H); if (reg) V.pnlBox = { x: x0, y: y0, w: W, h: H };
    // 標題列
    const tn = mc.amb ? '埋伏　' + regName(p.reg) : '出陣　→　' + M.siteName(p.tgt);
    G.txt(tn, x0 + 16, y0 + 20, 15, WS.gold, 'left', G.FONT_S, 900);
    G.txt(mc.amb ? '敵軍經過時先攻（戰力 ×' + D().N.mil.ambush + '），埋伏 ' + D().N.mil.ambushT * 10 + ' 日' : regName(D().S[p.tgt].r) + '・' + (S().X[p.tgt].o ? fname(S().X[p.tgt].o) : '野怪'), x0 + 24 + ctx().measureText(tn).width, y0 + 21, 13, '#a8977f');
    closeBtn(x0 + W - 38, y0 + 6, 30);
    const fromTxt = mc.x ? '出發：' + M.siteName(p.from) + '　' + TK.teams(mc.x.tr) + ' 隊 ▾' : '沒有可出發的據點';
    btn(x0 + W - 254, y0 + 8, 206, 30, fromTxt, () => mc.O.length > 1 && panel({ k: 'from', O: mc.O, back: p }), { fs: 12 });
    // 敵我對照
    const tr = TK.unitsTr(p.u), sd = mc.amb ? null : TK.siteSide(p.tgt), me0 = { f: pf(), tr, H: p.u.map(u => u.n) }, my = TK.power(me0, sd), dp = sd ? TK.power(sd, me0) : 0,   /* r3.825：跟接戰同一套（含兵種相剋） */ by = y0 + 44;
    G.txt('我軍 ' + TK.teams(tr) + ' 隊', x0 + 20, by + 7, 13, C.ink);
    const bx = x0 + 110, bw = W - 300; c.fillStyle = '#3a2a22'; G.rr(bx, by, bw, 14, 7); c.fill();
    if (sd) { const k = my + dp ? my / (my + dp) : 0.5; c.fillStyle = my >= dp * 1.2 ? '#7fae5a' : my >= dp ? '#c9a45c' : '#b8352a'; G.rr(bx, by, bw * k, 14, 7); c.fill();
      G.txt(dp ? (my >= dp * 1.2 ? '有把握' : my >= dp ? '勢均力敵' : '兵力不足') + '（' + (my / dp).toFixed(2) + ' 倍）' : '空城', bx + bw / 2, by + 7.5, 13, '#fff', 'center', G.FONT, 900);
      G.txt(fit('守軍 ' + TK.teams(sd.tr) + ' 隊・城防 Lv' + sd.def + (sd.H.length ? '・' + sd.H.slice(0, 2).join('、') : ''), x0 + W - (bx + bw + 12) - 12, 12), bx + bw + 12, by + 7, 13, '#e0a090'); }
    else { c.fillStyle = '#6a8fb0'; G.rr(bx, by, bw * Math.min(1, TK.teams(tr) / 60), 14, 7); c.fill(); }
    // 武將卡
    const n = 5, gap = 8, cw = (W - 32 - gap * (n - 1)) / n, cy = by + 26, ch = H - (cy - y0) - 52;
    for (let i = 0; i < n; i++) { const cx = x0 + 16 + i * (cw + gap), u = p.u[i];
      if (i >= mc.maxG) { c.strokeStyle = 'rgba(90,70,48,.6)'; c.setLineDash([4, 4]); G.rr(cx + .5, cy + .5, cw - 1, ch - 1, 4); c.stroke(); c.setLineDash([]); G.txt(S().X[p.tgt] && !S().X[p.tgt].city && !mc.amb ? '攻城才能' : '最多 ' + mc.maxG + ' 位', cx + cw / 2, cy + ch / 2 - 9, 12, '#8a7458', 'center', G.FONT_S, 900); G.txt(S().X[p.tgt] && !S().X[p.tgt].city && !mc.amb ? '帶 5 位武將' : '武將', cx + cw / 2, cy + ch / 2 + 9, 12, '#8a7458', 'center', G.FONT_S, 900); continue; }   /* 為什麼不能用 */
      if (!u) { c.strokeStyle = 'rgba(201,164,92,.6)'; c.setLineDash([5, 4]); G.rr(cx + .5, cy + .5, cw - 1, ch - 1, 4); c.stroke(); c.setLineDash([]);
        G.txt('＋ 武將', cx + cw / 2, cy + ch / 2, 13, '#c9a45c', 'center', G.FONT_S, 900);
        if (reg) B.push({ x: cx, y: cy, w: cw, h: ch, t: 'slot' + i, f: () => panel({ k: 'pickGen', back: p }) }); continue; }
      if (!K.nine('ui_slot_frame', cx, cy, cw, ch, 0.35)) box(cx, cy, cw, ch, WS.paper, WS.gold, 4);
      /* 武將卡：頭像 → 名字 → 統率／武力／可帶 → 帶的兵種（六選一）→ 隊數 →（蒼真）武器 */
      const WP = (D().SKL[u.n] || {}).wpns, ph = Math.min(cw - 12, ch * 0.27), pz = ph - 4, px = cx + (cw - pz) / 2;
      { const g = c.createLinearGradient(0, cy + 6, 0, cy + 6 + ph); g.addColorStop(0, '#3a2a1c'); g.addColorStop(1, '#1e140c'); c.fillStyle = g; G.rr(cx + 6, cy + 6, cw - 12, ph, 4); c.fill(); }   /* 頭像整張放進框內，左右留深色底 */
      TK.PORT.draw(u.n, px, cy + 8, pz, pz, 1); if (!K.nine('ui_portrait_frame', px - 3, cy + 5, pz + 6, pz + 6, 0.3)) { c.strokeStyle = '#c9a45c'; c.lineWidth = 1.5; c.strokeRect(px - .5, cy + 7.5, pz + 1, pz + 1); }
      let yy = cy + ph + 20; const hs = TK.hs(u.n), lt = TK.leadTeams(u.n);
      G.txt(fit(u.n, cw - 12, 13), cx + cw / 2, yy, 13, WS.ink, 'center', G.FONT_S, 900); yy += 16;
      G.txt('統率 ' + hs[0] + '　武力 ' + hs[1], cx + cw / 2, yy, 13, WS.sub, 'center'); yy += 12;
      yy += 2; const tw = (cw - 18 - 8) / 3;   /* 兵種鈕 2 列 × 3，高 28 */
      TK.TT.forEach((k, j) => { const bx = cx + 9 + (j % 3) * (tw + 4), by2 = yy + Math.floor(j / 3) * 31, on = u.k === k, av = on ? u.c + mc.left(k) : mc.left(k);
        btn(bx, by2, tw, 28, TK.ttName(k), () => { if (on || av <= 0) return; u.k = k; u.c = Math.max(0, Math.min(lt, Math.max(u.c, 1), mc.left(k))); }, { fs: 12, on, off: !on && av <= 0, why: TK.ttName(k) + '沒有兵' }); if (on) { c.strokeStyle = '#b8352a'; c.lineWidth = 2; G.rr(bx - 1, by2 - 1, tw + 2, 30, 4); c.stroke(); } });   /* 選中的兵種：紅框 */
      yy += 72; const mx = Math.max(0, Math.min(lt, u.c + mc.left(u.k)));
      slider(cx + 14, yy, cw - 28, u.c, mx, v => { u.c = v; }); yy += 20;
      G.txt(TK.ttName(u.k) + '　' + u.c + '／' + lt + ' 隊', cx + cw / 2, yy, 13, u.c ? WS.ink : WS.red, 'center', G.FONT, 900);
      if (WP) { const ks2 = Object.keys(WP); u.w = u.w || (ks2.includes(((G.SAVE.data || {}).rpg || {}).weapon) ? G.SAVE.data.rpg.weapon : ks2[0]); yy += 13;
        const iw = ks2.indexOf(u.w), go = d => { u.w = ks2[(iw + d + ks2.length) % ks2.length]; };
        G.txt('武器', cx + 9, yy + 10, 13, WS.brown, 'left', G.FONT_S, 900);
        arrow(cx + 38, yy, 22, 20, -1, () => go(-1)); G.txt(WP[u.w].n, cx + (38 + 22 + cw - 31) / 2, yy + 10.5, 13, WS.ink, 'center', G.FONT_S, 900); arrow(cx + cw - 31, yy, 22, 20, 1, () => go(1)); }
      { const rx = cx + cw - 15, ry = cy + 15; c.fillStyle = 'rgba(26,15,12,.82)'; c.beginPath(); c.arc(rx, ry, 9, 0, 7); c.fill(); c.strokeStyle = '#c9a45c'; c.lineWidth = 1; c.stroke(); G.txt('×', rx, ry + 1, 13, '#efe6d2', 'center', G.FONT, 900); if (reg) B.push({ x: rx - 11, y: ry - 11, w: 22, h: 22, t: 'rm' + i, f: () => { p.u.splice(i, 1); } }); } }   /* 移除這位武將 */
    // 底列
    const fy = y0 + H - 40, food = TK.marchCost(tr), pa = mc.x && TK.path(D().S[p.from].r, mc.tgtR);
    G.txt((food ? '兵糧 −' + food + '　出征後剩 ' : '兵糧 ') + Math.floor(sF.res.food - food), x0 + 20, fy + 6, 13, food > sF.res.food ? '#e0705c' : '#cdbfa6');   /* 扣完剩多少 */ { const et = pa ? '行軍 ' + TK.tripD(pf(), p.from, p.tgt || null, Math.max(1, (p.u || []).reduce((a, u) => a + (u.c || 0), 0)), (p.u || []).map(u => u.n), p.reg) + ' 日' : '', full = pa ? et + (pa.length > 1 ? '（' + pa.map(regName).join(' → ') + '）' : '') : ''; ctx().font = `400 ${12 * G.FS()}px ${G.FONT}`; const tx0 = !mc.amb && p.tgt && S().X[p.tgt] && S().X[p.tgt].o !== pf() && TK.BAT && TK.BAT.engPrev && p.from ? TK.BAT.engPrev(p.from) : null, eg = tx0 ? '器具：' + (tx0.length ? tx0.join('、') : '無（出發城沒有工坊）') : '';   /* r3.825（S-18）：攻城會帶的器具 */
      const M2 = t => ctx().measureText(t).width <= W - 420, line = eg && M2(full + '　' + eg) ? full + '　' + eg : eg && M2(et + '　' + eg) ? et + '　' + eg : M2(full) ? full : et; G.txt(line, x0 + 20, fy + 24, 12, '#cdbfa6'); }   /* r3.825：放不下路線就只寫回合數（原本截成「行軍 1 回合（中央…」） */
    { const WI = (D().N.warItem || {}).list || {}; if (p.wi === undefined) p.wi = (sF.wiLast || []).filter(k => (sF.wi || {})[k] > 0); const lab = p.wi.length ? p.wi.map(k => WI[k].n).join('、') : '不帶';   /* 戰前道具：選 2 種帶進合戰 */
      btn(x0 + W - 400, fy, 160, 30, '道具：' + lab, () => panel({ k: 'wisel', back: p }), { fs: 12, off: !Object.keys(sF.wi || {}).some(k => sF.wi[k] > 0), why: '沒有道具（貿易「軍需」可以買）' }); }
    btn(x0 + W - 230, fy, 96, 28, '自動配兵', () => { p.u = []; const hs = TK.freeHeroes(pf()).sort((a, b) => TK.hs(b)[0] - TK.hs(a)[0]).slice(0, mc.maxG); for (const n of hs) { addGen(p, n); if (marchCtx(p).left(p.u[p.u.length - 1].k) <= 0 && !TK.TT.some(k => marchCtx(p).left(k) > 0)) break; } p.u = p.u.filter(u => u.c > 0); if (mc.x && mc.x.city) { const keep = Math.ceil(TK.teams(mc.x.tr) * 0.3); let over = TK.teams(TK.unitsTr(p.u)) - (TK.teams(mc.x.tr) - keep); for (let i = p.u.length - 1; i >= 0 && over > 0; i--) { const d = Math.min(over, Math.max(0, p.u[i].c - 1)); p.u[i].c -= d; over -= d; } } }, { fs: 12 });   /* 自動配兵：城裡留 3 成兵 */
    const go0 = () => { const r = TK.march(pf(), p.from, p.tgt, p.u, mc.amb ? 'amb' : 'atk', p.reg); if (typeof r === 'string') return toast(r); if (p.wi && p.wi.length) { r.wi = p.wi.slice(); sF.wiLast = p.wi.slice(); } V.pnl = null; V.site = null; V.army = r.id; toast(mc.amb ? '部隊出發埋伏' : '出陣！'); };
    const go = () => { const sx = mc.x, left = sx ? TK.teams(sx.tr) - TK.teams(tr) : 1, near = sx && sx.city ? tgtsOf().filter(q => q[1].o && D().R[D().S[p.from].r].adj.concat([D().S[p.from].r]).includes(D().S[q[0]].r)).map(q => [q[0], TK.teams(q[1].tr)]).sort((a, b) => b[1] - a[1])[0] : null, thr = near ? near[1] : 0;   /* 出陣後城裡剩的兵比附近最大的敵方駐軍少：先確認 */
      const inc = (S().A || []).filter(a => a.f !== pf() && a.tgt === p.from && TK.seen && TK.armyAt && TK.seen(TK.armyAt(a), pf()));   /* r3.825：已偵知正朝這座城來的部隊 */
      if (sx && sx.city && (left < thr || inc.length)) { panel({ k: 'confirm', t: '出陣後城裡空虛', sub: M.siteName(p.from) + ' 留守 ' + left + ' 隊' + (near ? '；附近最大駐軍：' + M.siteName(near[0]) + ' ' + thr + ' 隊' : '') + (inc.length ? '；已偵知 ' + inc.length + ' 支敵軍正往這裡來' : ''), yes: '照樣出陣', no: '回去調整', f: () => { V.pnl = p; go0(); }, back: p }); return; } go0(); };   /* r3.825：分清「附近駐軍」與「來襲部隊」 */
    sealBtn(x0 + W - 124, fy - 4, 108, 36, mc.amb ? '出發' : '出陣', go); }
  /* 左右箭頭（畫三角形，不用字） */
  function arrow(x, y, w, h, d, f) { const c = ctx(); if (!K.h3('ui_btn_wood_n', x, y, w, h)) box(x, y, w, h, '#d9a868', '#6a4a20'); const mx = x + w / 2, my = y + h / 2; c.fillStyle = WOOD; c.beginPath(); c.moveTo(mx + d * 4, my); c.lineTo(mx - d * 3, my - 5); c.lineTo(mx - d * 3, my + 5); c.closePath(); c.fill(); if (reg) B.push({ x, y, w, h, t: 'arr', f }); }
  function sealBtn(x, y, w, h, label, f, fs) { if (!K.fix('ui_btn_seal', x, y, w, h)) { const c = ctx(); c.fillStyle = WS.red; G.rr(x, y, w, h, 4); c.fill(); }   /* 朱印主鈕；窄的時候字拆兩行 */
    const z = fs || 14; if (label.length > 3 && w < 80) { const m = Math.ceil(label.length / 2); G.txt(label.slice(0, m), x + w / 2, y + h / 2 - z * 0.55, z, '#fbeee0', 'center', G.FONT_S, 900); G.txt(label.slice(m), x + w / 2, y + h / 2 + z * 0.65, z, '#fbeee0', 'center', G.FONT_S, 900); }
    else G.txt(label, x + w / 2, y + h / 2 + 1, z, '#fbeee0', 'center', G.FONT_S, 900);
    if (reg) B.push({ x, y, w, h, t: label, f }); }
  function pFrom(p) { const f = frame('從哪裡出發？', Math.min(460, G.LW - 40), G.LH - 30);
    scrollList(f, p.O.length, 40, (i, y) => { const [id, pa] = p.O[i]; btn(f.x + 14, y + 5, f.w - 28, 30, M.siteName(id) + '　' + TK.teams(S().X[id].tr) + ' 隊　行軍 ' + TK.tripD(pf(), id, p.back.tgt || null, 30, null, p.back.reg) + ' 日', () => { p.back.from = id; p.back.u = []; V.pnl = p.back; }, { fs: 12, on: p.back.from === id }); }); }
  function pPickGen(p) { const m = p.back, used = m.u.map(u => u.n), L = TK.freeHeroes(pf()).filter(n => !used.includes(n)).sort((a, b) => TK.hs(b)[0] - TK.hs(a)[0]), f = frame('選擇出陣武將', Math.min(560, G.LW - 30), G.LH - 24);
    scrollList(f, L.length, 40, (i, y) => { const n = L[i], hs = TK.hs(n);
      box(f.x + 10, y + 2, f.w - 24, 36, i % 2 ? C.row : C.row2);
      TK.PORT.draw(n, f.x + 14, y + 5, 30, 30);
      G.txt(n, f.x + 52, y + 20, 13, C.ink, 'left', G.FONT_S, 900);
      G.txt('統率 ' + hs[0] + '　武力 ' + hs[1] + '　智力 ' + hs[2], f.x + 190, y + 20, 13, C.sub);
      G.txt('可帶 ' + TK.leadTeams(n) + ' 隊', f.x + f.w - 150, y + 20, 13, C.gold, 'left', G.FONT, 900);
      btn(f.x + f.w - 66, y + 9, 48, 30, '選擇', () => { addGen(m, n); V.pnl = m; }, { fs: 12, main: 1 }); }); }

  /* 選戰前道具（最多 2 種） */
  function pWisel(p) { const sF = S().F[pf()], WI = (D().N.warItem || {}).list || {}, ks = Object.keys(WI), m = p.back, mx = ((D().N.warItem || {}).max || 2) + (TK.ZONE && TK.ZONE.ffn(pf(), 'enhance') ? 1 : 0), f = frame('帶進合戰的道具（最多 ' + mx + ' 種）', Math.min(520, G.LW - 40), 70 + ks.length * 40);
    m.wi = m.wi || []; ks.forEach((k, i) => { const y = f.y + 40 + i * 40, n = (sF.wi || {})[k] || 0, on = m.wi.includes(k); box(f.x + 12, y, f.w - 24, 36, on ? 'rgba(201,164,92,.28)' : i % 2 ? C.row : C.row2);
      G.txt(WI[k].n, f.x + 24, y + 18, 14, n ? C.ink : C.dim, 'left', G.FONT_S, 900); G.txt('持有 ' + n, f.x + 120, y + 18, 12, n ? C.sub : C.dim); G.txt(fit(WI[k].d, f.w - 320, 12), f.x + 190, y + 18, 12, C.sub);
      btn(f.x + f.w - 100, y + 3, 76, 30, on ? '不帶' : '帶', () => { if (on) m.wi = m.wi.filter(q => q !== k); else if (m.wi.length < mx) m.wi.push(k); else toast('最多帶 ' + mx + ' 種'); }, { fs: 13, on, off: !n && !on, why: '沒有這個道具' }); }); }
  function pXfer(p) { const id = p.id, x = S().X[id], r0 = D().S[id].r, f = frame('調兵：' + M.siteName(id), Math.min(620, G.LW - 30), G.LH - 24);
    const T = TK.sitesOf(pf()).filter(q => q !== id && (D().S[q].r === r0 || D().R[r0].adj.includes(D().S[q].r))).slice(0, 10); if (!p.to && T.length) p.to = T[0];
    const top = f.y + 36, cw = (f.w - 30) / 2; G.txt('調到', f.x + 10, top, 13, C.gold);
    const lt = Math.round(9 * G.FS()) + 9; T.forEach((q, i) => btn(f.x + 10, top + lt + i * 36, Math.min(cw, 200), 32, fit(M.siteName(q), 96, 13) + '　' + TK.teams(S().X[q].tr) + '／' + TK.garCap(S().X[q]), () => { p.to = q; }, { fs: 12, on: p.to === q }));   /* r3.825：目的地顯示上限 */
    if (!T.length) G.txt('附近沒有己方據點', f.x + 10, top + 24, 12, C.red);
    const c3 = f.x + 20 + cw; G.txt('兵力（' + TK.teams(p.tr) + ' 隊）', c3, top, 13, C.gold);
    TK.TT.forEach((k, i) => { const have = x.tr[k] || 0, cur = p.tr[k] || 0, yy = top + 12 + i * 36; if (!have) return; const set = v => { p.tr[k] = Math.max(0, Math.min(have, v)); if (!p.tr[k]) delete p.tr[k]; }, yq = yy + lt - 12;
      if (cw - 198 >= 80) G.txt(fit(TK.ttName(k) + ' ' + cur + '／' + have, cw - 198, 14), c3, yq + 16, 14, C.ink); else { G.txt(TK.ttName(k), c3, yq + 8, 13, C.ink, 'left', G.FONT_S, 900); G.txt(cur + '／' + have, c3, yq + 25, 12, C.sub, 'left', G.FONT, 800); }   /* r3.825：窄畫面兵種、數量分兩行 */ btn(c3 + cw - 190, yq, 36, 32, '－1', () => set(cur - 1), { fs: 12 }); btn(c3 + cw - 150, yq, 36, 32, '+1', () => set(cur + 1), { fs: 12 }); btn(c3 + cw - 110, yq, 42, 32, '+5', () => set(cur + 5), { fs: 13 }); btn(c3 + cw - 62, yq, 60, 32, '全部', () => set(have), { fs: 13 }); });   /* r3.825：可一隊一隊調 */
    if (p.to && TK.teams(p.tr)) { const y2 = S().X[p.to], after = TK.teams(y2.tr) + TK.teams(p.tr), cap = TK.garCap(y2), over = Math.max(0, after - cap), u0 = TK.upkeepOf(pf()); const tr0 = Object.assign({}, x.tr), ty0 = Object.assign({}, y2.tr); for (const k in p.tr) { x.tr[k] -= p.tr[k]; y2.tr[k] = (y2.tr[k] || 0) + p.tr[k]; } const u1 = TK.upkeepOf(pf()); x.tr = tr0; y2.tr = ty0;   /* 試算調動後的駐軍糧耗 */
      G.txt(M.siteName(p.to) + ' 調後 ' + after + '／' + cap + ' 隊' + (over ? '（超額 ' + over + '）' : '') + (u1 > u0 ? '　每月多耗糧 ' + Math.round((u1 - u0) * 3) : ''), f.x + 14, f.y + f.h - 26, 12, over ? C.red : C.sub, 'left', G.FONT, 800); }
    btn(f.x + f.w - 130, f.y + f.h - 42, 116, 32, '調動', () => { if (res(TK.transfer(pf(), id, p.to, p.tr))) { toast('已調動 ' + TK.teams(p.tr) + ' 隊'); p.tr = {}; } }, { main: 1, fs: 14, off: !p.to || !TK.teams(p.tr), why: '先選目的地和兵力' }); }

  function repTxt(e) { const fn = f => (f ? fname(f) : '野怪');
    if (e.k === 'field') return (e.amb ? '埋伏戰' : '野戰') + '（' + regName(e.r) + '）：' + fn(e.a) + ' 對 ' + fn(e.b) + ' → ' + fn(e.win) + ' 勝';
    if (e.k === 'siege' && e.sur) return M.siteName(e.id) + ' 開城投降：' + fn(e.b) + ' 讓出，守軍一半歸順';
    if (e.k === 'sally') return M.siteName(e.id) + ' 守軍殺出來，衝向' + fn(e.b);
    if (e.k === 'siege') return (e.win === e.a ? '攻下 ' : '守住 ') + M.siteName(e.id) + '：' + fn(e.a) + ' 攻 ' + fn(e.b) + (e.win === e.a ? '，' + fn(e.a) + ' 占領' : '，' + fn(e.a) + ' 撤退');
    if (e.k === 'nw') return TK.NEWS.txt(e.q);
    if (e.k === 'awe') return '威風（' + ['', '小', '中', '大'][e.lv] + '）：' + fn(e.a) + ' 威震 ' + regName(e.r) + (e.ids.length ? '，' + fn(e.b) + (e.sc ? ' ' + e.sc + ' 城治安 −' + e.sec : '') + (e.fl ? (e.sc ? '、' : ' ') + '逃兵 ' + e.fl + ' 隊' : '') : '');
    if (e.k === 'cap') return '俘虜：' + e.n + ' 被 ' + fn(e.by) + ' 生擒';
    if (e.k === 'hurt') return '負傷：' + e.n + ' 在戰場上倒下，休養 20 日';
    if (e.k === 'fall') return fn(e.f) + ' 滅亡';
    if (e.k === 'move') return fn(e.f) + ' 主城失守，遷往 ' + M.siteName(e.to);
    if (e.k === 'aret') return M.siteName(e.id) + ' 已由友軍占領，' + fn(e.a) + '的部隊返程';
    if (e.k === 'exp') return (e.m === 'trial' ? '試煉' : '探索') + '　' + M.siteName(e.id) + '：' + (e.win ? (e.m === 'trial' ? '通過' : '清除完成') : e.m === 'trial' ? '清掉 ' + e.done + '／' + e.n + ' 波' : '清掉 ' + Math.round(e.done / Math.max(1, e.n) * 100) + '%') + (e.txt && !e.gn ? '　' + e.txt : '');
    return ''; }
  /* r3.825（S-17）：戰報第二行——損失、撤回地點、援軍、敗因（玩家視角） */
  U.repTxt = e => repTxt(e); U.repSub = e => repSub(e); U.closePanel = () => closePanel();   /* r3.826：給 435 v2report 用 */
  function repSub(e) { if (e.k === 'nw') return e.q.vis ? '' : '傳聞，不一定是真的'; if (e.k === 'exp' && e.gn) return e.gn.concat(e.it.map(n => '名物「' + n + '」'), e.ot, e.nw.length ? ['在野武將消息 ' + e.nw.length + ' 則'] : []).join('　'); if (e.k === 'awe') return e.ids.map(id => M.siteName(id)).join('　'); if (e.k !== 'siege' && e.k !== 'field') return ''; const me = pf(), mA = e.a === me, mine = mA || e.b === me, L = [];
    if (e.lA !== undefined) L.push(mine ? '我方損失 ' + (mA ? e.lA : e.lB) + ' 隊・敵方損失 ' + (mA ? e.lB : e.lA) + ' 隊' : '攻方損失 ' + e.lA + '・守方損失 ' + e.lB + ' 隊');
    const back = e.k === 'siege' && e.win !== e.a && e.back ? '撤回 ' + M.siteName(e.back) : e.k === 'siege' && e.win !== e.a && e.a === me ? '無處可退，部隊潰散' : '', rr = mine ? (mA ? e.rA : e.rB) : null;
    if (mine && e.win !== me) { const r = mA ? e.rt : 1 / Math.max(0.01, e.rt || 1); L.push('敗因：' + (e.why && e.why !== '' ? e.why : r < 0.8 ? '兵力不足（戰力比 ' + r.toFixed(2) + '）' : e.k === 'siege' && mA && e.def >= 3 ? '城防堅固（Lv' + e.def + '）' : '戰況不利')); }
    if (e.rob) L.push((e.win === me ? '搶到' : '被搶走') + [e.rob.g && '軍資金 ' + e.rob.g, e.rob.fo && '糧 ' + e.rob.fo].filter(Boolean).join('、'));
    if (back) L.push(back); if (rr && rr.length) L.push('援軍：' + rr.map(id => M.siteName(id)).join('、'));   /* 敗因排在前面（窄畫面截斷時先保留） */
    return L.join('　'); }
  function pReport(p) { const n = p.L.length, f = frame('戰報　' + TK.timeTxt(), Math.min(560, G.LW - 40), Math.min(G.LH - 30, 54 + n * 66)), np = S().P.filter(q => q.by === pf()).length;   /* r3.826：長句換行（最多兩行＋細項一行），面板高度照筆數 */
    scrollList(f, n, 66, (i, y) => { const e = p.L[i], good = e.win === pf() || (e.k === 'cap' && e.by === pf()) || (e.k === 'fall' && e.f !== pf()), col = good ? C.ok : e.k === 'fall' ? C.gold : C.red, sub = repSub(e), tw = f.w - 50;
      box(f.x + 12, y + 2, f.w - 28, 62, i % 2 ? C.row : C.row2); ctx().fillStyle = col; ctx().fillRect(f.x + 12, y + 2, 4, 56);
      ctx().font = `700 ${13 * G.FS()}px ${G.FONT}`; const L = G.wrap(repTxt(e), tw), ln = L.length > 2 ? [L[0], fit(L.slice(1).join(''), tw, 13)] : L; ctx().font = `700 ${11 * G.FS()}px ${G.FONT}`; const S2 = sub ? G.wrap(sub, tw) : [], sl = ln.length > 1 || S2.length < 2 ? S2.slice(0, 1).map((t, j) => S2.length > 1 ? fit(S2.join(''), tw, 11) : t) : [S2[0], fit(S2.slice(1).join(''), tw, 11)];   /* 細項：主句一行時可換兩行 */
      const n2 = ln.length + sl.length, y0 = y + 33 - (n2 - 1) * 8; ln.forEach((t, j) => G.txt(t, f.x + 24, y0 + j * 16, 13, C.ink, 'left', G.FONT, 700)); sl.forEach((t, j) => G.txt(t, f.x + 24, y0 + (ln.length + j) * 16, 11, C.sub, 'left', G.FONT, 700)); });
    if (np) btn(f.x + f.w - 132, f.y + 4, 90, 22, '俘虜處置', () => panel({ k: 'pris' }), { fs: 10, main: 1 }); }
  const MODAL = { confirm: 1, war: 1, battle: 1, prop: 1, talk: 1, nego: 1, ending: 1, bigev: 1, troff: 1 };
  function tap(p) { for (let i = B.length - 1; i >= 0; i--) if (hit(p, B[i])) { if (B[i].f) B[i].f(p); return; }
    { let bi = -1, bd = 10; for (let i = B.length - 1; i >= 0; i--) { const b = B[i]; if (!b.f || !b.b) continue; const dx = Math.max(b.x - p.x, 0, p.x - b.x - b.w), dy = Math.max(b.y - p.y, 0, p.y - b.y - b.h), d = Math.hypot(dx, dy); if (d < bd) { bd = d; bi = i; } } if (bi >= 0) { B[bi].f(p); return; } }   /* 按鈕外圍 10px 也算按到（最近的那顆） */
    if (V.pnl) { const b = V.pnlBox; if (b && !hit(p, b) && !MODAL[V.pnl.k]) closePanel(); return; }   /* 點面板外＝關（要做決定的面板除外） */
    if (V.more) return;   /* 更多展開中：點地圖不做事 */
    if (V.site || V.army || V.wsel) { V.site = null; V.army = null; V.wsel = null; return; }   /* 卡片開著：點外面任何地方＝關卡片，這一下不做別的事（跟本傳一樣） */
    const ar = M.pickArmy(p); if (ar) { V.army = ar; return; }
    if (V.scr === 'world') { const r = TK.MAP.pickRegion(p); if (r) V.wsel = r; return; }
    if (V.scr === 'region') { const e = M.pickExit(V.reg, p); if (e) { const from = V.reg; if (e.length === 1) goRegion(e[0], null, from); else panel({ k: 'exit', to: e, from }); return; }
      const s = M.pickSite(V.reg, p); V.site = s || null; } }
  /* ======================= 輸入 ======================= */
  U.down = function (p, id) { if (TK.dcClear) TK.dcClear(); V.press = p ? { x: p.x, y: p.y } : null; if (TK.CTRL && TK.CTRL.down(p, id)) return;   /* r3.826：記住按下的位置，按鈕畫按下圖 */   /* 親自操作：搖桿、8 鍵、頭像、軍令 */
    for (let i = B.length - 1; i >= 0; i--) if (B[i].drag && hit(p, B[i])) { V.drag = B[i]; B[i].drag(p.x); return; }
    ptr.set(id, { x: p.x, y: p.y, sx: p.x, sy: p.y, mv: 0 });
    if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) }; } };
  U.move = function (p, id) { if (TK.CTRL && TK.CTRL.move(p, id)) return; if (V.drag) { V.drag.drag(p.x); return; } const q = ptr.get(id); if (!q) return; const dx = p.x - q.x, dy = p.y - q.y; q.x = p.x; q.y = p.y;
    if (Math.hypot(p.x - q.sx, p.y - q.sy) > 6) q.mv = 1; if (!q.mv) return;
    if (pinch && ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y); const ez = (V.pnl && U.ext[V.pnl.k] && U.ext[V.pnl.k].zoom) || (V.pnl && V.pnl.k === 'war' && TK.WAR && TK.BAT.b && !TK.BAT.b.ctl ? TK.WAR.zoom : null);   /* 觀戰可雙指縮放（親自操作時雙指是搖桿＋按鍵，不縮放） */ if (ez && pinch.d > 0) ez(d / pinch.d, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }); else if (!V.pnl && V.scr !== 'sel' && pinch.d > 0) M.zoom(d / pinch.d, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }); pinch.d = d; return; }
    if (V.pnl && V.pnl.k === 'war') { if (TK.WAR && TK.WAR.pan) TK.WAR.pan(dx, dy); return; }   // 大合戰：左右拖曳看戰場
    if (V.pnl && U.ext[V.pnl.k] && U.ext[V.pnl.k].pan) { U.ext[V.pnl.k].pan(dx, dy, { x: q.sx, y: q.sy }); return; }   /* 用按下的位置決定拖的是地圖還是側欄 */   // 城內畫面：拖曳平移（419）
    if (V.pnl) { V.sc = Math.max(0, Math.min(maxSc, V.sc - dy)); return; }
    if (V.scr === 'sel') { if (V.selP && V.selP.pk) V.sc = Math.max(0, Math.min(maxSc, V.sc - dy)); else { V.selGo = 0; M.pan(dx, dy); } return; }   /* r3.827：選勢力——清單開著捲清單，否則拖地圖 */
    if (V.scr === 'world' || V.scr === 'region') M.pan(dx, dy); };
  U.up = function (p, id) { if (TK.dcClear) TK.dcClear(); V.press = null; if (TK.CTRL && TK.CTRL.up(p, id)) return; const er = V.pnl && U.ext[V.pnl.k] && U.ext[V.pnl.k].rel; if (er) er();   /* 419：放開後的慣性 */ if (V.drag) { V.drag = null; return; } const q = ptr.get(id); ptr.delete(id); if (ptr.size < 2) pinch = null; if (!q || q.mv) return; tap(p); };
  U.wheel = function (p, dy) { const ez = (V.pnl && U.ext[V.pnl.k] && U.ext[V.pnl.k].zoom) || (V.pnl && V.pnl.k === 'war' && TK.WAR ? TK.WAR.zoom : null); if (ez && !(V.pnl.sel && p.x > G.LW - 290)) { ez(dy < 0 ? 1.12 : 1 / 1.12, p); return; } if (V.pnl || (V.scr === 'sel' && V.selP && V.selP.pk)) { V.sc = Math.max(0, Math.min(maxSc, V.sc + dy)); return; } if (V.scr === 'world' || V.scr === 'region') M.zoom(dy < 0 ? 1.12 : 1 / 1.12, p); };
  U.key = function (k) { if (TK.CTRL && TK.CTRL.key(k)) return; if (k !== 'escape') { if ((k === 'enter' || k === ' ') && V.scr !== 'sel' && !V.pnl) toggleRun(); return; }
    const ex = V.pnl && U.ext[V.pnl.k]; if (ex && ex.esc && ex.esc(V.pnl)) return;   /* 城內：先關右側詳情窗 */
    if (V.pnl) closePanel(); else if (V.site || V.army || V.wsel) { V.site = null; V.army = null; V.wsel = null; } else if (V.scr === 'region') goWorld(V.reg); else if (V.scr === 'world') panel({ k: 'sys' }); };
  /* 手機返回鍵＝× ／ Esc */
  let hist = 0; U.histOn = function () { if (hist) return; hist = 1; try { history.pushState({ tk: 1 }, ''); addEventListener('popstate', () => { if (G.mode !== 'tenka' && !(TK.LIVE && TK.LIVE.on)) return; try { history.pushState({ tk: 1 }, ''); } catch (e) {} if (G.mode === 'tenka') U.key('escape'); }); } catch (e) {} };
  U._tap = tap; U._B = () => B;   // 測試用
  U.h = { frame, btn, sealBtn, box, fit, closeBtn };   // 給 414 戰鬥畫面共用
})();
}));

/* ■ 416_tk_hero_ui
 * 說明    : 天下爭霸——人事畫面。用 413 給的元件（TK.UI.kit），面板登記在 TK.UI.ext：
 *           heroes＝人事主畫面（左：名單；右：詳情）；pris＝直接開俘虜分頁；reward 賞賜；learn 學習特性；visit 訪才（選使者）。
 *           名單：頭像、名字、等級、所在、狀態；排序：等級、五項能力、忠誠。詳情：大頭像、身分、等級經驗條、忠誠條、五項能力條（綠字＝加成）、特性（點了看說明）、名物 2 格。
 * 依賴    : 407（TK.PORT）、408（TK.KIT）、412（英雄邏輯）、413（TK.UI.kit／ext）
 */
G.MOD(3460, '416_tk_hero_ui', (function () {
  'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, U = TK.UI, K = TK.KIT, X = U.kit, C = X.C;
  const S = () => TK.S, D = () => TK.D, pf = () => TK.S.pf, ctx = () => G.ctx, H = n => TK.S.H[n];
  const TIC = { 內政: 'icon_tr_naisei', 軍事: 'icon_tr_gunji', 謀略: 'icon_tr_boryaku', 個人: 'icon_tr_kojin', 特殊: 'icon_tr_tokushu' };   /* 特性分類圖示 */
  const ST = ['統率', '武力', '智力', '政治', '魅力'], CATC = { 內政: '#3b6d11', 軍事: '#9a3a22', 謀略: '#3a5a8a', 個人: '#7a5a2a', 特殊: '#854f0b' }, RC = { 神器: '#b8352a', 名物: '#854f0b', 珍品: '#3b6d11' };
  const siteName = id => (id && TK.MAP && TK.MAP.siteName ? TK.MAP.siteName(id) : '—');
  const fname = f => (f && D().FB[f] ? D().FB[f].n : '在野');
  const lordOf = n => Object.keys(S().X).find(id => S().X[id].lord === n);
  function chip(x, y, w, h, t, col, fill, s) { const c = ctx(); c.fillStyle = fill || 'rgba(255,250,236,.85)'; G.rr(x, y, w, h, h / 2); c.fill(); c.strokeStyle = col; c.lineWidth = 1; G.rr(x + .5, y + .5, w - 1, h - 1, h / 2); c.stroke(); G.txt(t, x + w / 2, y + h / 2 + 1, s || 10, col, 'center', G.FONT, 900); }
  function bar(x, y, w, h, k, col) { const c = ctx(); c.fillStyle = 'rgba(60,44,30,.18)'; G.rr(x, y, w, h, h / 2); c.fill(); c.fillStyle = col; G.rr(x, y, Math.max(h, w * Math.max(0, Math.min(1, k))), h, h / 2); c.fill(); }
  const loyCol = v => (v < 40 ? '#b8352a' : v < 60 ? '#b8862a' : '#3b6d11');
  function tap(x, y, w, h, f, t) { X.push({ x, y, w, h, t: t || 'tap', f }); }

  /* ---------- 名單 ---------- */
  function listOf(p) { const s = S();
    if (p.tab === 'wild') return Object.keys(s.H).filter(n => { const h = s.H[n]; return !h.f && !h.cap && !h.dead && h.lv && TK.wildKnown(pf(), n); }).sort((a, b) => (TK.wildOk(pf(), b) === true) - (TK.wildOk(pf(), a) === true) || srt(p, a, b));   /* r3.823：只列知道的 */
    if (p.tab === 'cap') return s.P.filter(q => q.by === pf()).map(q => q.n);
    return TK.heroesOf(pf()).sort((a, b) => (TK.isLord(b) - TK.isLord(a)) || srt(p, a, b)); }
  function srt(p, a, b) { const k = p.sort; if (k === 'lv') return H(b).lv - H(a).lv || TK.hs(b).reduce((q, v) => q + v, 0) - TK.hs(a).reduce((q, v) => q + v, 0);
    if (k === 'loy') return H(a).loy - H(b).loy; return TK.hs(b)[k] - TK.hs(a)[k]; }
  function stTag(n) { const h = H(n); if (h.cap) return ['被俘', '#b8352a']; if (!h.f) return ['在野', '#5a4a3a']; if (TK.isLord(n)) return ['勢力主', '#854f0b'];
    if (h.arm) return ['出征中', '#9a3a22']; if (h.learn) return ['學習中', '#3a5a8a']; if (lordOf(n)) return ['城主', '#3b6d11']; if (h.busy) return ['已行動', '#8a7f70']; return null; }

  U.ext.pris = p => { p.k = 'heroes'; p.tab = 'cap'; U.ext.heroes(p); };
  U.ext.heroes = function (p) { p.tab = p.tab || 'mine'; if (p.sort === undefined) p.sort = 'lv';
    const f = X.frame('人事', Math.min(820, G.LW - 16), G.LH - 10), x0 = f.x + 14, top = f.y + 40, NAR = f.w < 700, LW = NAR ? 210 : 290, s = S(); p._nar = NAR;   /* r3.825：窄畫面名單縮窄，詳情才放得下 */
    const L = listOf(p), nW = Object.keys(s.H).filter(n => !s.H[n].f && !s.H[n].cap && !s.H[n].dead && TK.wildKnown(pf(), n)).length, nC = s.P.filter(q => q.by === pf()).length;
    [['mine', '我方武將　' + TK.heroesOf(pf()).length], ['wild', '在野武將　' + nW], ['cap', '俘虜　' + nC]].forEach(([k, t], i) => X.btn(x0 + i * 122, top, 116, 32, t, () => { p.tab = k; p.sel = null; U.V.sc = 0; }, { fs: 13, on: p.tab === k }));
    /* 排序 */ const SO = [['lv', 'Lv']].concat(ST.map((t, i) => [i, t.slice(0, 1)])).concat(p.tab === 'mine' ? [['loy', '忠']] : []);
    const nar = 3 * 122 + SO.length * 50 + 50 > f.w - 28, sy = nar ? top + 36 : top + 1, sx = nar ? x0 + 44 : f.x + f.w - 14 - SO.length * 50;   /* r3.825：窄畫面排序鍵另起一列（原本和分頁疊在一起，點俘虜會按到排序） */
    G.txt('排序', sx - 8, sy + 15, 12, C.sub, 'right');
    SO.forEach(([k, t], i) => X.btn(sx + i * 50, sy, 46, nar ? 28 : 30, t, () => { p.sort = k; }, { fs: 12, on: p.sort === k }));
    const ly = top + (nar ? 72 : 40), lh = f.y + f.h - 12 - ly, RH = 58;
    if (!p.sel || !L.includes(p.sel)) p.sel = L[0] || null;
    /* 左：名單 */
    X.box(x0, ly, LW, lh, 'rgba(255,250,236,.35)', C.line);
    if (!L.length) G.txt(p.tab === 'cap' ? '沒有俘虜' : p.tab === 'wild' ? '沒有在野武將' : '沒有武將', x0 + LW / 2, ly + 40, 12, C.dim, 'center');
    X.scrollBox(x0, ly + 2, LW, lh - 4, L.length * RH, oy => { const r0 = X.reg(); L.forEach((n, i) => { const y = ly + 2 + i * RH - oy; if (y + RH < ly || y > ly + lh) return; X.setReg(r0 && y >= ly - 2 && y + RH <= ly + lh + 2); row(p, n, x0 + 4, y + 2, LW - 12, RH - 4); }); X.setReg(r0); });
    /* 右：詳情 */
    const dx = x0 + LW + 12, dw = f.x + f.w - 14 - dx; X.box(dx, ly, dw, lh, 'rgba(255,250,236,.55)', C.line);
    if (p.sel) detail(p, p.sel, dx, ly, dw, lh); };
  function row(p, n, x, y, w, h) { const on = p.sel === n, c = ctx(), hd = H(n);
    X.box(x, y, w, h, on ? 'rgba(201,164,92,.28)' : 'rgba(255,250,236,.6)', on ? '#b8352a' : C.line);
    TK.PORT.draw(n, x + 5, y + 4, h - 8, h - 8); c.strokeStyle = 'rgba(133,79,11,.55)'; c.lineWidth = 1; c.strokeRect(x + 5.5, y + 4.5, h - 9, h - 9);
    const tx = x + h + 6; G.txt(X.fit(n, Math.min(118, w - h - 72), 15), tx, y + 16, 15, C.ink, 'left', G.FONT_S, 900);
    G.txt('Lv ' + hd.lv, tx, y + 37, 12, C.gold, 'left', G.FONT, 900); if (!p._nar) G.txt(X.fit(siteName(!hd.f && (hd.kn || {})[pf()] && TK.wildOk(pf(), n) !== true ? hd.kn[pf()].at : hd.at), 92, 12), tx + 44, y + 37, 12, C.sub);
    const tg = stTag(n); if (tg) chip(x + w - 58, y + 6, 52, 20, tg[0], tg[1]);
    if (p.tab === 'mine' && !TK.isLord(n)) { G.txt('忠誠 ' + hd.loy, x + w - 8, y + 37, 12, loyCol(hd.loy), 'right', G.FONT, 900); }
    else if (p.tab === 'wild') { const ok = TK.wildOk(pf(), n) === true, kn = (hd.kn || {})[pf()] || {}, ago = S().t - (kn.t || 0); G.txt(ok ? '可拜訪' : TK.wildCd(pf(), n) > 0 ? '冷卻 ' + TK.wildCd(pf(), n) + ' 日' : ago > 0 ? ago * 10 + ' 日前' : '遠方', x + w - 8, y + 37, 12, ok ? C.ok : C.dim, 'right', G.FONT, 900); }
    else if (p.tab === 'cap') G.txt('登用 ' + Math.round(TK.capRate(pf(), n) * 100) + '%', x + w - 8, y + 37, 12, C.gold, 'right', G.FONT, 900);
    tap(x, y, w, h, () => { p.sel = n; p.ts = null; }, n); }

  /* ---------- 詳情 ---------- */
  function detail(p, n, x, y, w, h) { const hd = H(n), b = D().HB[n], st = TK.hs(n), bo = TK.hsBonus(n), c = ctx(), me = hd.f === pf() && !hd.cap;
    const PS = p._nar ? 56 : 80; if (!K.nine('ui_portrait_frame', x + 10, y + 10, PS + 8, PS + 8, 0.3)) X.box(x + 10, y + 10, PS + 8, PS + 8, '#efe6d2', '#854f0b'); TK.PORT.draw(n, x + 14, y + 14, PS, PS);
    const tx = x + PS + 30, rw = w - (tx - x) - 12; G.txt(X.fit(n, rw - 70, 18), tx, y + 24, 18, C.ink, 'left', G.FONT_S, 900);
    const tg = stTag(n); if (tg) chip(x + w - 70, y + 14, 58, 20, tg[0], tg[1], null, 11);
    const L1 = [fname(hd.f), b.b ? b.b + '體型' : '', hd.at ? (!hd.f && (hd.kn || {})[pf()] && TK.wildOk(pf(), n) !== true ? '最後出現　' + siteName(hd.kn[pf()].at) : '所在　' + siteName(hd.at)) : ''].filter(Boolean).join('　'), lc = lordOf(n); G.txt(X.fit(L1 + (lc ? '　城主　' + siteName(lc) : ''), rw, 12), tx, y + 47, 12, C.sub);
    /* 等級、經驗 */ G.txt('Lv ' + hd.lv, tx, y + 70, 15, C.gold, 'left', G.FONT, 900); const need = TK.xpNeed(hd.lv);
    { const bw = Math.max(30, Math.min(170, rw - 130)); bar(tx + 56, y + 66, bw, 8, hd.lv >= 50 ? 1 : hd.xp / need, '#c9a45c'); G.txt(hd.lv >= 50 ? '最高' : hd.xp + '／' + need, tx + 56 + bw + 6, y + 70, 11, C.sub); }
    /* 忠誠 */ if (me && !TK.isLord(n)) { G.txt('忠誠', tx, y + 92, 13, C.ink, 'left', G.FONT_S, 900); bar(tx + 56, y + 88, Math.max(30, Math.min(170, rw - 130)), 8, hd.loy / 100, loyCol(hd.loy)); G.txt(String(hd.loy), tx + 56 + Math.max(30, Math.min(170, rw - 130)) + 8, y + 92, 12, loyCol(hd.loy), 'left', G.FONT, 900); }
    /* 學習中的特性改顯示在按鈕上（不另佔一行） */
    /* 五項能力 */ const sy = y + Math.max(PS + 26, 110), cw = Math.min(250, w * 0.48);
    X.secHead(x + 14, sy, cw - 14, '能力');
    const S0 = Math.round(6 * G.FS()) + 18, SR = Math.min(Math.max(22, Math.round(13 * G.FS()) + 5), Math.max(16, (y + h - 42 - 10 - sy - S0) / 4.4));   /* r3.825：窄畫面五項能力不被底下按鈕蓋住 */ ST.forEach((t, i) => { const yy = sy + S0 + i * SR; G.txt(t, x + 16, yy, 13, C.ink, 'left', G.FONT_S, 900);   /* 行距跟字體設定走，不壓分隔線 */
      bar(x + 58, yy - 4, cw - 120, 8, st[i] / 100, st[i] >= 80 ? '#b8862a' : '#8a6a3a'); G.txt(String(st[i]), x + cw - 44, yy, 14, st[i] >= 80 ? C.gold : C.ink, 'right', G.FONT, 900);
      if (bo[i]) G.txt('+' + bo[i], x + cw - 40, yy, 12, C.ok, 'left', G.FONT, 900); });
    /* 特性／關係：右欄上方兩個分頁 */ const rx = x + cw + 16, rww = w - (rx - x) - 14; p.dt = p.dt || 'tr';
    const CDS = TK.CARDS && TK.CARDS.on && TK.CARDS.on(n) && TK.CARDS.peek ? TK.CARDS : null, TABS = [['tr', '特性'], ['rel', '關係']].concat(CDS ? [['sk', '技能']] : []); if (p.dt === 'sk' && !CDS) p.dt = 'tr';   /* r3.826：技能分頁（天下爭霸招式卡） */
    const tbw = Math.min(64, (rww - 6 * (TABS.length - 1)) / TABS.length - 2); TABS.forEach(([k, t], q) => X.btn(rx + q * (tbw + 6), sy - 4, tbw, 26, t, () => { p.dt = k; p.ts = null; }, { fs: 13, on: p.dt === k }));   /* 分頁放右下，不壓到忠誠列 */
    if (p.dt === 'rel') relList(n, rx, sy + 28, rww, y + h - 8 - sy - 28); else if (p.dt === 'sk') skList(n, rx, sy + 28, rww, y + h - 8 - sy - 28, me, p); else { if (rww - 2 * (tbw + 6) > 30) G.txt((hd.tr || []).length + '／' + D().TR.max, rx + rww, sy + 9, 12, C.sub, 'right');
    
    (hd.tr || []).forEach((t, i) => { const q = TK.trOf(t), yy = sy + 26 + i * 26, on = p.ts === t; X.box(rx, yy, rww, 24, on ? 'rgba(201,164,92,.3)' : 'rgba(255,250,236,.75)', on ? '#b8352a' : q.c === '特殊' ? '#b8862a' : C.line);
      const ic = TK.KIT.icon(TIC[q.c], rx + 16, yy + 12, 20); if (!ic) chip(rx + 6, yy + 3, 36, 18, q.c, CATC[q.c] || '#5a4a3a', null, 10); G.txt(t, rx + (ic ? 34 : 50), yy + 12.5, 14, C.ink, 'left', G.FONT_S, 900);
      tap(rx, yy, rww, 24, () => { p.ts = on ? null : t; }, 'tr' + i); });
    if (!(hd.tr || []).length) G.txt('沒有特性', rx + 6, sy + 40, 13, C.dim);
    const ny = sy + 26 + 3 * 26 + 20;   /* 說明固定兩行的位置，不推擠名物 */
    if (p.ts && TK.trOf(p.ts)) X.para(TK.trOf(p.ts).d, rx + 4, sy + 26 + 3 * 26 + 2, rww - 8, 12, '#5a3a1a', 15);
    /* 名物 */ X.secHead(rx, ny, rww, '名物', (hd.it || []).length + '／' + D().IT.max); const iw = (rww - 8) / 2;
    for (let i = 0; i < D().IT.max; i++) { const t = (hd.it || [])[i], q = t && TK.itOf(t), bx = rx + i * (iw + 8), by = ny + 13;
      if (!K.nine(t ? 'ui_slot_frame' : 'ui_slot_empty', bx, by, iw, 30, 0.3)) X.box(bx, by, iw, 30, 'rgba(255,250,236,.6)', C.line);
      if (q) { G.txt(X.fit(t, iw - 50, 13), bx + 8, by + 15, 13, C.ink, 'left', G.FONT_S, 900); G.txt(ST[q.st].slice(0, 1) + '+' + q.v, bx + iw - 8, by + 15, 12, RC[q.r], 'right', G.FONT, 900); }
      else G.txt('未持有', bx + iw / 2, by + 15, 12, C.dim, 'center'); }
    }
    /* 按鈕：左欄底部 */ const by = y + h - 42, fs = S().F[pf()], bx0 = x + 14;
    if (me) { const ld = TK.isLord(n), nb = ld ? 2 : 3, bw3 = (cw - 14 - (nb - 1) * 8) / nb; let bi = 0; const bx = () => bx0 + (bi++) * (bw3 + 8);   /* r3.825：加「調任」 */
      if (!ld) X.btn(bx(), by, bw3, 34, '賞賜', () => X.panel({ k: 'reward', n, back: p }), { fs: 13, main: 1 });
      X.btn(bx(), by, bw3, 34, hd.learn ? X.fit('學習中 剩 ' + hd.learn.left, bw3 - 8, 12) : '學習', () => X.panel({ k: 'learn', n, back: p }), { fs: 12, off: !!hd.learn, why: '正在學習' });
      X.btn(bx(), by, bw3, 34, hd.mv ? X.fit('調任中', bw3 - 8, 12) : '調任', () => X.panel({ k: 'hmove', n, back: p }), { fs: 12, off: !!(hd.mv || hd.arm || hd.cap), why: hd.mv ? '正在調任途中' : '出征中' }); }
    else if (p.tab === 'wild') { const wk = TK.wildOk(pf(), n, 1), here = wk === true; X.btn(bx0, by, cw - 14, 34, '訪才登用', () => X.panel({ k: 'visit', n, back: p }), { fs: 13, main: 1, off: !here || hd.tried === S().t || !fs.cmd, why: !here ? wk : hd.tried === S().t ? '剛拜訪過' : '命令不足' }); }
    else if (p.tab === 'cap') { const tried = (S().P.find(q => q.n === n) || {}).tried === S().t, b3 = (cw - 30) / 3;
      X.btn(bx0, by, b3 + 16, 34, '登用 ' + Math.round(TK.capRate(pf(), n) * 100) + '%', () => { const r = TK.judge(n, 'hire'), sc = TK.CL && TK.CL.scene, ld = D().FB[pf()].lead; if (r === true) { if (!(sc && sc({ f: pf(), L: ld, R: n, k: 'cap_ok' }))) X.toast(n + ' 加入我方'); } else if (/拒絕/.test(String(r)) && sc && sc({ f: pf(), L: ld, R: n, k: 'cap_ng' })) {} else X.toast(r); }, { fs: 13, main: 1, off: tried, why: '剛勸過，過幾天再說' });
      X.btn(bx0 + b3 + 24, by, b3 - 8, 34, '釋放', () => { if (X.res(TK.judge(n, 'free')) && !(TK.CL && TK.CL.scene && TK.CL.scene({ f: pf(), L: D().FB[pf()].lead, R: n, k: 'free' }))) X.toast('釋放 ' + n); }, { fs: 13 });
      X.btn(bx0 + 2 * b3 + 24, by, b3 - 8, 34, '處斬', () => { if (X.res(TK.judge(n, 'kill'))) X.toast('處斬 ' + n); }, { fs: 13 }); } }

  /* 關係：同勢力（在野看所在地勢力）交好、不和各列前 4 */
  /* 技能：普攻、四格、奧義（只看；我方武將點了開招式頁換招） */
  function skList(n, x, y, w, h, me, p) { const C0 = X.C, C = TK.CARDS, r = C.peek(n); if (!r) { G.txt('沒有招式資料', x + 6, y + 14, 13, C0.dim); return; } const R = ['', '壹', '貳', '參'], hd = H(n), lock = (hd.lv || 1) < 30;
    const L = [['普攻', C.atkNm(n), C.atkLv(n), null]].concat(r.slots.map((k, i) => ['一二三四'[i], k ? C.nm(n, k) : '空位', k ? r.known[k] : 0, k])).concat([['奧義', r.ult ? C.nm(n, r.ult) : lock ? 'Lv30 開放' : '未習得', r.ult ? r.known[r.ult] : 0, r.ult]]);
    const rh = Math.max(16, Math.min(26, Math.floor(h / L.length))), fz = rh < 21 ? 12 : 14;
    L.forEach(([t, nm, lv, k], i) => { const yy = y + i * rh, on = p.ks === i; X.box(x, yy, w, rh - 2, on ? 'rgba(201,164,92,.3)' : 'rgba(255,250,236,.75)', on ? '#b8352a' : C0.line);
      G.txt(t, x + 22, yy + (rh - 2) / 2 + 0.5, 11, C0.sub, 'center', G.FONT_S, 900); const f2 = Math.max(10, Math.min(fz, (w - 64) / Math.max(1, nm.length) / G.FS())); G.txt(X.fit(nm, w - 64, f2), x + 42, yy + (rh - 2) / 2 + 0.5, f2, k || i === 0 ? C0.ink : C0.dim, 'left', G.FONT_S, 900);
      if (lv) G.txt(R[lv], x + w - 10, yy + (rh - 2) / 2 + 0.5, 13, i === 0 ? C0.gold : '#a8321f', 'right', G.FONT_S, 900); if (k) tap(x, yy, w, rh - 2, () => { p.ks = on ? null : i; }, 'sk' + i); });
    let yy = y + L.length * rh + 2; const k = p.ks != null && L[p.ks] ? L[p.ks][3] : null;
    if (k && C.card(n, k) && yy + 14 <= y + h) { const c = C.card(n, k); G.txt(X.fit(C.lvTxt(n, k, r.known[k]) + (C.cdS(n, k) != null ? '　冷卻 ' + C.cdS(n, k) + ' 秒' : ''), w - 8, 12), x + 4, yy + 8, 12, '#5a3a1a', 'left', G.FONT_S, 800); } }   /* 只看；換招在人事的「招式」 */
  function relList(n, x, y, w, h) { const hd = H(n), f = hd.f || (S().X[hd.at] || {}).o, L = TK.hrelList(n, f ? TK.heroesOf(f) : null).filter(q => q[1] !== 0).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])), mx = Math.max(1, Math.floor((h - 16) / 30));
    if (!L.length) G.txt('—', x + 6, y + 12, 13, C.dim); L.slice(0, mx).forEach(([q, v], i) => { const yy = y + i * 30; X.box(x, yy, w, 27, 'rgba(255,250,236,.75)', C.line); TK.PORT.draw(q, x + 3, yy + 2, 23, 23);
      const sm = w < 170; G.txt(X.fit(q, Math.max(24, w - (sm ? 74 : 110)), 13), x + 32, yy + 14, 13, C.ink, 'left', G.FONT_S, 900); if (!sm) G.txt(v >= 60 ? '交好' : v > 0 ? '和睦' : v <= -60 ? '仇視' : '不和', x + w - 52, yy + 14, 12, v > 0 ? C.ok : C.red, 'right', G.FONT_S, 900);   /* r3.825：窄欄只留數值 */ G.txt((v > 0 ? '+' : '') + v, x + w - 8, yy + 14, 13, v > 0 ? C.ok : C.red, 'right', G.FONT, 900); }); }
  /* ---------- 賞賜 ---------- */
  U.ext.reward = function (p) { const n = p.n, hd = H(n), fs = S().F[pf()], f = X.frame('賞賜　' + n, Math.min(560, G.LW - 40), G.LH - 30), x0 = f.x + 18, W = f.w - 36; let y = f.y + 42;
    G.txt('忠誠', x0, y + 4, 12, C.ink, 'left', G.FONT_S, 900); bar(x0 + 44, y, 200, 9, hd.loy / 100, loyCol(hd.loy)); G.txt(hd.loy + '／' + TK.loyCap(n), x0 + 254, y + 4, 12, loyCol(hd.loy), 'left', G.FONT, 900);
    G.txt('金 ' + Math.floor(fs.res.gold), x0 + W, y + 4, 12, fs.cmd ? C.sub : C.red, 'right'); y += 24;
    [[500, 'g500'], [1000, 'g1000']].forEach(([g, k], i) => { const bx = x0 + i * ((W - 10) / 2 + 10), bw = (W - 10) / 2; if (!K.nine('ui_slot_frame', bx, y, bw, 52, 0.3)) X.box(bx, y, bw, 52, 'rgba(255,250,236,.7)', C.line);
      K.icon('icon_gold', bx + 26, y + 26, 26); G.txt('金 ' + g, bx + 48, y + 18, 13, C.ink, 'left', G.FONT_S, 900); G.txt('忠誠 +' + TK.rewardGain(n, g / 100), bx + 48, y + 37, 12, C.ok, 'left', G.FONT, 900);
      X.btn(bx + bw - 78, y + 12, 66, 34, '賞賜', () => { if (X.res(TK.reward(pf(), n, k)) && !(TK.CL && TK.CL.scene && TK.CL.scene({ f: pf(), L: D().FB[pf()].lead === n ? '' : D().FB[pf()].lead, R: n, k: H(n).loy >= 60 ? 'rew_hi' : 'rew_lo', after: q => { q.res = ['忠誠 ' + H(n).loy]; } }))) X.toast(n + ' 忠誠 ' + H(n).loy); }, { fs: 13, main: 1, off: fs.res.gold < g || !fs.cmd || hd.loy >= TK.loyCap(n), why: hd.loy >= TK.loyCap(n) ? '忠誠已滿' : !fs.cmd ? '命令不足' : '金不足' }); });
    y += 64; X.secHead(x0, y, W, '名物', '倉庫 ' + fs.items.length + ' 件'); y += 16;
    const rows = (hd.it || []).map(t => [t, 1]).concat(fs.items.map(t => [t, 0])), bot = f.y + f.h - 12;
    if (!rows.length) { G.txt('倉庫裡沒有名物', x0 + W / 2, y + 30, 12, C.dim, 'center'); return; }
    X.scrollBox(x0, y, W, bot - y, rows.length * 36, oy => { const r0 = X.reg(); rows.forEach(([t, held], i) => { const q = TK.itOf(t), yy = y + i * 36 - oy; if (yy + 36 < y || yy > bot) return; X.setReg(r0 && yy >= y - 1 && yy + 34 <= bot + 1);
      X.box(x0, yy + 2, W - 6, 32, held ? 'rgba(201,164,92,.22)' : 'rgba(255,250,236,.7)', C.line); chip(x0 + 8, yy + 10, 38, 16, q.r, RC[q.r], null, 9);
      G.txt(X.fit(t, 150, 12), x0 + 54, yy + 18, 12, C.ink, 'left', G.FONT_S, 900); G.txt(ST[q.st] + ' +' + q.v, x0 + 214, yy + 18, 12, RC[q.r], 'left', G.FONT, 900);
      if (q.d) G.txt(X.fit(q.d, W - 380, 12), x0 + 280, yy + 18, 12, C.sub);
      if (held) X.btn(x0 + W - 80, yy + 6, 68, 32, '取回', () => X.res(TK.takeItem(pf(), n, t)), { fs: 13 });
      else X.btn(x0 + W - 80, yy + 6, 68, 32, '賞賜', () => { if (X.res(TK.reward(pf(), n, t))) X.toast(n + ' 得到 ' + t); }, { fs: 13, main: 1, off: (hd.it || []).length >= D().IT.max || !fs.cmd, why: !fs.cmd ? '命令不足' : '最多持有 ' + D().IT.max + ' 件' }); }); X.setReg(r0); }); };

  /* ---------- 學習特性 ---------- */
  /* 修練所：左邊選武將、右邊選能力 */
  U.ext.shuren = function (p) { const x = S().X[p.id], fs = S().F[pf()], f = X.frame('修練所　Lv' + TK.shurenLv(x), Math.min(700, G.LW - 20), G.LH - 16), x0 = f.x + 14, top = f.y + 42, bot = f.y + f.h - 12, LW = Math.min(240, f.w * 0.38), SN = D().N.hero.shuren || { max: 10 }, RH = 56;
    const bz = n => { const h = H(n); return h.busy || h.arm || h.learn; };
    const L = TK.heroesOf(pf()).sort((a, b) => ((bz(a) ? 1 : 0) - (bz(b) ? 1 : 0)) || H(b).lv - H(a).lv); if (!p.n || !L.includes(p.n)) { p.n = L.find(n => !bz(n)) || L[0]; p.P = []; }
    /* 左：武將名單（頭像、名字、等級、修練次數） */
    X.scrollBox(x0, top, LW, bot - top, L.length * RH, oy => { const r0 = X.reg(), c = ctx(); L.forEach((n, i) => { const yy = top + i * RH - oy; if (yy + RH < top || yy > bot) return; X.setReg(r0 && yy >= top - 1 && yy + RH - 2 <= bot + 1); const h = H(n), b = bz(n), on = p.n === n;
      X.box(x0, yy + 1, LW - 6, RH - 4, on ? 'rgba(255,236,200,.95)' : i % 2 ? 'rgba(255,250,236,.55)' : 'rgba(255,250,236,.8)', on ? '#b8352a' : C.line);
      if (b) c.globalAlpha = 0.45; TK.PORT.draw(n, x0 + 6, yy + 6, RH - 14, RH - 14); c.globalAlpha = 1; c.strokeStyle = 'rgba(133,79,11,.55)'; c.lineWidth = 1; c.strokeRect(x0 + 6.5, yy + 6.5, RH - 15, RH - 15);
      const tx = x0 + RH; G.txt(X.fit(n, LW - RH - 60, 14), tx, yy + 19, 14, b ? C.dim : C.ink, 'left', G.FONT_S, 900); if (b) G.txt('已行動', x0 + LW - 14, yy + 19, 12, C.dim, 'right', G.FONT, 900);
      G.txt('Lv' + h.lv + '・修練 ' + (h.ts || 0) + '／' + TK.shurenMax(x), tx, yy + 38, 12, (h.ts || 0) >= TK.shurenMax(x) ? C.red : C.sub); tap(x0, yy + 1, LW - 6, RH - 4, () => { p.n = n; p.P = []; }, 'sh_' + n); }); X.setReg(r0); });
    const n = p.n; if (!n) return; const h = H(n), hs = TK.hs(n), rx = x0 + LW + 12, RW = f.x + f.w - 14 - rx, mx = TK.shurenPick(x), c = ctx(); let y = top;
    /* 右：大頭像＋名字＋次數 */
    const PS = 64; if (!K.nine('ui_portrait_frame', rx, y, PS + 8, PS + 8, 0.3)) X.box(rx, y, PS + 8, PS + 8, '#efe6d2', '#854f0b'); TK.PORT.draw(n, rx + 4, y + 4, PS, PS);
    G.txt(n, rx + PS + 20, y + 20, 18, C.ink, 'left', G.FONT_S, 900); G.txt('Lv' + h.lv, rx + PS + 20, y + 46, 13, C.gold, 'left', G.FONT, 900);
    G.txt('修練 ' + (h.ts || 0) + '／' + TK.shurenMax(x), rx + RW, y + 20, 13, (h.ts || 0) >= TK.shurenMax(x) ? C.red : C.sub, 'right', G.FONT, 900); G.txt('可指定 ' + mx + ' 項', rx + RW, y + 46, 12, C.sub, 'right'); y += PS + 16;
    /* 五項能力：點選要修練的（能力條） */
    const RS = 33, full = (h.ts || 0) >= TK.shurenMax(x); ST.forEach((t, i) => { const on = (p.P || []).includes(i), yy = y + i * RS; X.box(rx, yy, RW, RS - 4, on ? 'rgba(255,236,200,.95)' : 'rgba(255,250,236,.8)', on ? '#b8352a' : C.line);
      G.txt(t, rx + 12, yy + (RS - 4) / 2, 13, full ? C.dim : C.ink, 'left', G.FONT_S, 900); G.txt(String(hs[i]), rx + 64, yy + (RS - 4) / 2, 13, C.gold, 'left', G.FONT, 900);
      bar(rx + 100, yy + (RS - 4) / 2 - 5, RW - 140, 10, hs[i] / 100, on ? '#b8352a' : '#c9a45c'); if (on) G.txt('✓', rx + RW - 18, yy + (RS - 4) / 2, 14, '#b8352a', 'center', G.FONT, 900);
      if (!full) tap(rx, yy, RW, RS - 4, () => { const P = p.P = p.P || []; const j = P.indexOf(i); if (j >= 0) P.splice(j, 1); else { if (P.length >= mx) P.shift(); P.push(i); } }, 'shs_' + i); }); y += 5 * RS + 4;
    const by = bot - 38; G.txt(full ? '修練次數已用完' : '金 ' + TK.shurenCost(n, x) + '・' + TK.JOB.D + ' 日', rx, by - 12, 13, full ? C.red : C.ink, 'left', G.FONT, 900); G.txt('金 ' + Math.floor(fs.res.gold), rx + RW, by - 12, 12, C.sub, 'right');
    const ok = TK.shurenOk(pf(), p.id, n, p.P || []); X.btn(rx, by, RW, 36, '修練', () => { if (X.res(TK.shuren(pf(), p.id, n, p.P || []))) { p.P = []; if (TK.CL && TK.CL.jobGo) TK.CL.jobGo(n, p); } }, { main: 1, fs: 14, off: ok !== true, why: ok }); };
  /* 等級特性：3 選 1；滿了要選一個換掉（特殊不能換）或放棄 */
  U.ext.troff = function (p) { const Q = S().tro || [], o = Q[0]; if (!o) { U.V.pnl = null; return; } const n = o.n, hd = H(n);
    if (!hd) { Q.shift(); return; } const full = hd.tr.length >= D().TR.max, f = X.frame(n + '　Lv' + o.lv + '　領悟特性', Math.min(560, G.LW - 24), Math.min(G.LH - 16, full && p.step === 2 ? 300 + hd.tr.length * 40 - 120 + 40 : 330)), x0 = f.x + 18, W = f.w - 36; let y = f.y + 46;
    const card = (t, yy, on, cb, hh) => { const q = TK.trOf(t); if (!q) return; X.box(x0, yy, W, hh, on ? 'rgba(255,236,200,.95)' : 'rgba(255,250,236,.8)', on ? '#b8352a' : q.c === '特殊' ? '#b8862a' : C.line);
      const ic = TK.KIT.icon(TIC[q.c], x0 + 16, yy + 16, 22); if (!ic) chip(x0 + 4, yy + 8, 34, 16, q.c, CATC[q.c] || '#5a4a3a', null, 9);
      G.txt(t, x0 + 34, yy + 16, 14, q.c === '特殊' ? '#854f0b' : C.ink, 'left', G.FONT_S, 900); G.txt(q.c, x0 + W - 8, yy + 16, 12, CATC[q.c] || C.sub, 'right', G.FONT, 900);
      X.para(q.d || '', x0 + 34, yy + 34, W - 44, 12, C.sub, 14); tap(x0, yy, W, hh, cb, 'tro_' + t); };
    if (!full || p.step !== 2) { G.txt(full ? '特性已滿（' + D().TR.max + '），選了之後要換掉一個' : '選一個特性', x0, y, 12, C.sub); y += 12;
      o.L.forEach(t => { card(t, y, p.pick === t, () => { p.pick = t; }, 62); y += 68; });
      const bw = (W - 10) / 2, by = f.y + f.h - 46; X.btn(x0, by, bw, 34, '放棄', () => { TK.trTake(n, null); p.pick = null; }, { fs: 13 });
      X.btn(x0 + bw + 10, by, bw, 34, full ? '下一步' : '領悟', () => { if (!full) { if (X.res(TK.trTake(n, p.pick))) { X.toast(n + ' 領悟「' + p.pick + '」'); p.pick = null; } } else p.rp = null; p.step = full ? 2 : 0; }, { main: 1, fs: 13, off: !p.pick, why: '先選一個特性' }); return; }
    G.txt('要換掉哪一個？（特殊特性不能換）', x0, y, 12, C.sub); y += 12;
    hd.tr.forEach(t => { const q = TK.trOf(t); if (!q) return; if (q.c === '特殊') { X.box(x0, y, W, 34, 'rgba(60,44,30,.12)', C.line); G.txt(t + '（特殊）', x0 + 12, y + 17, 13, C.dim, 'left', G.FONT_S, 900); y += 40; return; }
      X.box(x0, y, W, 34, p.rp === t ? 'rgba(255,236,200,.95)' : 'rgba(255,250,236,.8)', p.rp === t ? '#b8352a' : C.line); G.txt(t, x0 + 12, y + 17, 13, C.ink, 'left', G.FONT_S, 900); G.txt(X.fit(q.d || '', W - 150, 11), x0 + W - 8, y + 17, 11, C.sub, 'right'); tap(x0, y, W, 34, () => { p.rp = t; }, 'trp_' + t); y += 40; });
    G.txt('換成「' + p.pick + '」', x0, y + 4, 13, '#854f0b', 'left', G.FONT_S, 900);
    const bw = (W - 10) / 2, by = f.y + f.h - 46; X.btn(x0, by, bw, 34, '返回', () => { p.step = 0; p.rp = null; }, { fs: 13 });
    X.btn(x0 + bw + 10, by, bw, 34, '替換', () => { if (X.res(TK.trTake(n, p.pick, p.rp))) { X.toast(n + ' 領悟「' + p.pick + '」'); p.pick = null; p.rp = null; p.step = 0; } }, { main: 1, fs: 13, off: !p.rp, why: '先選要換掉的特性' }); };
  U.ext.learn = function (p) { const n = p.n, hd = H(n), fs = S().F[pf()], f = X.frame('學習　' + n, Math.min(640, G.LW - 30), G.LH - 20), x0 = f.x + 18, W = f.w - 36; let y = f.y + 42;
    const ok = TK.canLearnAt(n), full = hd.tr.length >= D().TR.max, cost = TK.learnCost(n), turns = TK.learnT(n);
    G.txt('金 ' + cost + '・' + turns * 10 + ' 日', x0, y + 4, 12, C.ink, 'left', G.FONT, 900); G.txt('金 ' + Math.floor(fs.res.gold), x0 + W, y + 4, 12, C.sub, 'right');
    if (!ok) G.txt('所在的城沒有研究所或校場', x0 + 150, y + 4, 12, C.red, 'left', G.FONT, 900);
    y += 18; /* 目前特性（滿了可以遺忘一般特性） */
    hd.tr.forEach((t, i) => { const q = TK.trOf(t), bx = x0 + i * ((W - 16) / 3 + 8), bw = (W - 16) / 3; X.box(bx, y, bw, 26, 'rgba(255,250,236,.75)', q.c === '特殊' ? '#b8862a' : C.line);
      const ic = TK.KIT.icon(TIC[q.c], bx + 15, y + 13, 20); if (!ic) chip(bx + 5, y + 5, 34, 16, q.c, CATC[q.c] || '#5a4a3a', null, 9); G.txt(X.fit(t, bw - (ic ? 82 : 100), 12), bx + (ic ? 30 : 44), y + 13.5, 12, C.ink, 'left', G.FONT_S, 900);
      if (q.c !== '特殊') X.btn(bx + bw - 50, y + 3, 46, 28, '遺忘', () => X.res(TK.forget(pf(), n, t)), { fs: 12 }); });
    y += 34; const L = D().TR.gen.filter(q => !hd.tr.includes(q.n)).sort((a, b) => (TK.learnOk(n, b.n) === true) - (TK.learnOk(n, a.n) === true)), bot = f.y + f.h - 12;   /* 學得會的排前面 */
    X.scrollBox(x0, y, W, bot - y, L.length * 34, oy => { const r0 = X.reg(); L.forEach((q, i) => { const yy = y + i * 34 - oy; if (yy + 34 < y || yy > bot) return; X.setReg(r0 && yy >= y - 1 && yy + 32 <= bot + 1);
      const why = TK.learnOk(n, q.n); X.box(x0, yy + 2, W - 6, 30, i % 2 ? 'rgba(255,250,236,.55)' : 'rgba(255,250,236,.8)', C.line);
      if (!TK.KIT.icon(TIC[q.c], x0 + 26, yy + 17, 22)) chip(x0 + 8, yy + 9, 36, 16, q.c, CATC[q.c], null, 9); G.txt(q.n, x0 + 52, yy + 17, 12, why === true ? C.ink : C.dim, 'left', G.FONT_S, 900); G.txt(X.fit(q.d, W - 270, 12), x0 + 104, yy + 17, 12, why === true ? C.sub : C.dim); if (why !== true) G.txt(why, x0 + W - 88, yy + 17, 12, C.red, 'right', G.FONT, 900);
      X.btn(x0 + W - 80, yy + 5, 68, 32, '學習', () => { if (X.res(TK.learn(pf(), n, q.n))) { X.toast(n + ' 開始學習「' + q.n + '」'); U.V.pnl = p.back; } }, { fs: 13, main: 1, off: why !== true || !ok || full || fs.res.gold < cost || !fs.cmd || hd.busy || hd.arm,
        why: why !== true ? why : !ok ? '所在的城沒有研究所或校場' : full ? '特性已滿，先遺忘一個' : hd.busy || hd.arm ? '正在忙' : !fs.cmd ? '命令不足' : '金不足' }); }); X.setReg(r0); }); };

  /* ---------- 訪才：選使者 ---------- */
  /* r3.825：調任——選目的地（我方據點，近的在前）；不帶兵；城主調走會讓原城空缺 */
  U.ext.hmove = function (p) { if (!p.n || !H(p.n)) { U.V.pnl = p.back || null; return; } const n = p.n, hd = H(n), f = X.frame('調任　' + n, Math.min(560, G.LW - 40), G.LH - 30), x0 = f.x + 18, W = f.w - 36, y = f.y + 40, bot = f.y + f.h - 12, s = S();
    const L = TK.sitesOf(pf()).filter(id => id !== hd.at).map(id => ({ id, t: TK.moveEta(hd.at, id) })).filter(q => q.t > 0).sort((a, b) => a.t - b.t || (s.X[b.id].city ? 1 : 0) - (s.X[a.id].city ? 1 : 0));
    const lordOf = Object.keys(s.X).find(id => s.X[id].lord === n), here = Object.keys(s.H).filter(q => s.H[q].f === pf() && s.H[q].at === hd.at && !s.H[q].cap).length;
    G.txt(X.fit('現在　' + siteName(hd.at) + (lordOf ? '（城主，調走後城主空缺）' : '') + '　原地武將 ' + here + ' → ' + (here - 1) + ' 名', W, 12), x0, y + 6, 12, lordOf ? C.red : C.ink, 'left', G.FONT_S, 900);
    X.scrollBox(x0, y + 18, W, bot - y - 18, L.length * 40, oy => { const r0 = X.reg(); L.forEach((q, i) => { const yy = y + 18 + i * 40 - oy; if (yy + 40 < y + 18 || yy > bot) return; X.setReg(r0 && yy >= y + 16 && yy + 38 <= bot + 1);
      const x = s.X[q.id], gc = Object.keys(s.H).filter(e => s.H[e].f === pf() && s.H[e].at === q.id && !s.H[e].cap).length; X.box(x0, yy + 2, W - 6, 36, i % 2 ? 'rgba(255,250,236,.55)' : 'rgba(255,250,236,.8)', C.line);
      G.txt(X.fit(siteName(q.id) + (x.city ? '（城）' : ''), W - 300, 13), x0 + 10, yy + 20, 13, C.ink, 'left', G.FONT_S, 900); G.txt('武將 ' + gc + ' 名', x0 + W - 250, yy + 20, 12, C.sub);
      G.txt(q.t + ' 日後到任', x0 + W - 170, yy + 20, 12, C.ink, 'left', G.FONT, 800);
      X.btn(x0 + W - 80, yy + 8, 68, 30, '調任', () => { const r = TK.moveHero(pf(), n, q.id); if (r === true) { X.toast(n + ' 前往 ' + siteName(q.id) + '，' + TK.mdTxt(TK.day() + q.t) + ' 到任'); U.V.pnl = p.back; } else X.toast(r); }, { fs: 12, main: 1, off: !S().F[pf()].cmd, why: '命令不足' }); }); X.setReg(r0); }); };
  U.ext.visit = function (p) { const n = p.n, f = X.frame('訪才　' + n, Math.min(560, G.LW - 40), G.LH - 30), x0 = f.x + 18, W = f.w - 36, y = f.y + 40, bot = f.y + f.h - 12;
    const L = TK.heroesOf(pf()).filter(q => !H(q).arm).sort((a, b) => (H(a).busy - H(b).busy) || TK.visitRate(pf(), b, n) - TK.visitRate(pf(), a, n));
    G.txt('派誰去？', x0, y + 6, 12, C.ink, 'left', G.FONT_S, 900);
    X.scrollBox(x0, y + 18, W, bot - y - 18, L.length * 40, oy => { const r0 = X.reg(); L.forEach((e, i) => { const yy = y + 18 + i * 40 - oy; if (yy + 40 < y + 18 || yy > bot) return; X.setReg(r0 && yy >= y + 16 && yy + 38 <= bot + 1);
      const busy = H(e).busy, rt = Math.round(TK.visitRate(pf(), e, n) * 100); X.box(x0, yy + 2, W - 6, 36, i % 2 ? 'rgba(255,250,236,.55)' : 'rgba(255,250,236,.8)', C.line);
      TK.PORT.draw(e, x0 + 6, yy + 6, 28, 28); G.txt(e, x0 + 42, yy + 20, 12, busy ? C.dim : C.ink, 'left', G.FONT_S, 900); G.txt('魅力 ' + TK.hs(e)[4], x0 + 170, yy + 20, 12, C.sub);
      G.txt(busy ? '正在忙' : '成功率 ' + rt + '%', x0 + 250, yy + 20, 12, busy ? C.dim : rt >= 60 ? C.ok : rt >= 35 ? C.gold : C.red, 'left', G.FONT, 900);
      X.btn(x0 + W - 80, yy + 8, 68, 32, '派遣', () => { if (TK.TRIP) { if (H(n).tried === S().t) { X.toast('剛拜訪過'); return; } const kn9 = (H(n).kn || {})[pf()], r9 = TK.TRIP.send('visit', e, (kn9 && kn9.at) || H(n).at, { t: n }); if (typeof r9 === 'object') { X.toast(e + ' 前往' + siteName(r9.to) + '，' + TK.mdTxt(r9.dd) + ' 到'); U.V.pnl = p.back; } else X.toast(r9); return; } const r = TK.visit(pf(), e, n); if (r === true) { X.toast(n + ' 加入我方'); U.V.pnl = Object.assign(p.back, { tab: 'mine', sel: n }); } else if (r === false) { X.toast(n + ' 婉拒了'); U.V.pnl = p.back; } else X.toast(r); }, { fs: 13, main: 1, off: busy, why: '正在忙' }); }); X.setReg(r0); }); };
})();
}));

/* ■ 418_tk_diplo_ui
 * 說明    : 天下爭霸——外交、貿易畫面。面板登記在 TK.UI.ext：dipl 外交、dact 交涉（選禮物／目標＋使者）、trade 貿易（分頁 mk 市場、mc 商人、rt 通商與商路）。
 * 依賴    : 402（M.crest）、407、408、413（TK.UI.kit）、417
 */
G.MOD(3480, '418_tk_diplo_ui', (function () {
  'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, U = TK.UI, K = TK.KIT, X = U.kit, C = X.C;
  const S = () => TK.S, D = () => TK.D, pf = () => TK.S.pf, ctx = () => G.ctx, H = n => TK.S.H[n];
  const fname = f => (f && D().FB[f] ? D().FB[f].n : '野怪');
  const RELC = { al: '#3b6d11', tr: '#3a5a8a', war: '#b8352a', nt: '#5a4a3a' };
  function chip(x, y, w, h, t, col, s) { const c = ctx(); c.fillStyle = 'rgba(255,250,236,.9)'; G.rr(x, y, w, h, h / 2); c.fill(); c.strokeStyle = col; c.lineWidth = 1; G.rr(x + .5, y + .5, w - 1, h - 1, h / 2); c.stroke(); G.txt(t, x + w / 2, y + h / 2 + 1, s || 10, col, 'center', G.FONT, 900); }
  function bar(x, y, w, h, k, col) { const c = ctx(); c.fillStyle = 'rgba(60,44,30,.18)'; G.rr(x, y, w, h, h / 2); c.fill(); c.fillStyle = col; G.rr(x, y, Math.max(h, w * Math.max(0, Math.min(1, k))), h, h / 2); c.fill(); }
  const frCol = v => (v >= 70 ? '#3b6d11' : v >= 50 ? '#b8862a' : '#b8352a');
  const crest = (f, x, y, r) => TK.MAP.crest(x, y, r, D().FB[f].col, TK.MAP.crestOf(f));
  const tap = (x, y, w, h, f) => X.push({ x, y, w, h, t: 'tap', f });

  /* ======================= 外交 ======================= */
  const AIC = { gift: 'icon_dip_friendship', meet: 'icon_dip_exchange' };   /* 第三批外交圖示；離間、毀約沒有圖 */
  const ACT = [['meet', '會談'], ['gift', '送禮'], ['split', '離間'], ['break', '毀約']];
  U.ext.dipl = function (p) { const f = X.frame('外交', Math.min(820, G.LW - 16), G.LH - 10), me = pf(), x0 = f.x + 14, top = f.y + 40, LW = 300;
    const nb = new Set(TK.neighbors(me)), L = Object.keys(S().F).filter(g => g !== me && S().F[g].alive).sort((a, b) => (nb.has(b) - nb.has(a)) || TK.rel(me, b).fr - TK.rel(me, a).fr);
    if (!p.sel || !L.includes(p.sel)) p.sel = L[0];
    const fs = S().F[me];
    const lh = f.y + f.h - 12 - top, RH = 46;
    X.box(x0, top, LW, lh, 'rgba(255,250,236,.35)', C.line);
    X.scrollBox(x0, top + 2, LW, lh - 4, L.length * RH, oy => { const r0 = X.reg(); L.forEach((g, i) => { const y = top + 2 + i * RH - oy; if (y + RH < top || y > top + lh) return; X.setReg(r0 && y >= top - 2 && y + RH <= top + lh + 2);
      const on = p.sel === g, rel = TK.relOf(me, g), fr = TK.rel(me, g).fr, x = x0 + 4, w = LW - 12;
      X.box(x, y + 2, w, RH - 4, on ? 'rgba(201,164,92,.28)' : 'rgba(255,250,236,.6)', on ? '#b8352a' : C.line);
      crest(g, x + 22, y + RH / 2, 15);
      G.txt(D().FB[g].n, x + 44, y + 16, 13, C.ink, 'left', G.FONT_S, 900); G.txt(D().FB[g].lead + (nb.has(g) ? '　鄰國' : ''), x + 44, y + 33, 12, C.sub);
      chip(x + w - 106, y + 9, 44, 17, rel.n, RELC[rel.k]);
      G.txt(String(fr), x + w - 10, y + 17, 12, frCol(fr), 'right', G.FONT, 900); bar(x + w - 56, y + 31, 46, 5, fr / 100, frCol(fr));
      tap(x, y + 2, w, RH - 4, () => { p.sel = g; }); }); X.setReg(r0); });
    const g = p.sel; if (!g) return; const dx = x0 + LW + 12, dw = f.x + f.w - 14 - dx; X.box(dx, top, dw, lh, 'rgba(255,250,236,.55)', C.line);
    const fd = D().FB[g], rel = TK.relOf(me, g), r = TK.rel(me, g), c = ctx();
    if (!K.nine('ui_portrait_frame', dx + 10, top + 10, 92, 92, 0.3)) X.box(dx + 10, top + 10, 92, 92, '#efe6d2', '#854f0b'); TK.PORT.draw(fd.lead, dx + 14, top + 14, 84, 84, 1);
    crest(g, dx + 94, top + 94, 15);
    const tx = dx + 120, nar = dw < 380; G.txt(X.fit(fd.n, dw - 130 - (nar ? 0 : 80), 18), tx, top + 24, 18, C.ink, 'left', G.FONT_S, 900); if (!nar) chip(dx + dw - 84, top + 14, 70, 20, rel.n + (rel.left ? ' ' + Math.ceil(rel.left / 36 * 10) / 10 + ' 年' : ''), RELC[rel.k], 10);
    G.txt('勢力主　' + fd.lead, tx, top + 46, 12, C.sub);
    G.txt(X.fit((nar ? rel.n + '・' : '') + '城 ' + TK.citiesOf(g).length + '・據點 ' + (TK.sitesOf(g).length - TK.citiesOf(g).length) + '・武將 ' + TK.heroesOf(g).length + (TK.ports(g) ? '・港口 ' + TK.ports(g) : ''), dw - 130, 12), tx, top + 64, 12, C.sub);
    const P = Math.max(1, TK.facPower(me)), Q = TK.facPower(g), k = Q / (P + Q);
    G.txt('國力', tx, top + 84, 12, C.ink, 'left', G.FONT_S, 900); { const bx = tx + 36, bw = dw - (bx - dx) - 60; c.fillStyle = '#3a6aa8'; G.rr(bx, top + 80, bw, 8, 4); c.fill(); c.fillStyle = fd.col; G.rr(bx + bw * (1 - k), top + 80, bw * k, 8, 4); c.fill(); G.txt('×' + (Q / P).toFixed(2), bx + bw + 8, top + 84, 12, Q > P ? C.red : C.ok, 'left', G.FONT, 900); }
    G.txt('友好度', dx + 14, top + 124, 12, C.ink, 'left', G.FONT_S, 900); { const bx = dx + 70, bw = dw - 200; bar(bx, top + 119, bw, 10, r.fr / 100, frCol(r.fr)); for (const m of [50, 70]) { c.fillStyle = 'rgba(30,20,14,.55)'; c.fillRect(bx + bw * m / 100, top + 116, 1.5, 16); } G.txt(String(r.fr), bx + bw + 10, top + 124, 13, frCol(r.fr), 'left', G.FONT, 900); }
    { const cr = TK.cred(me, g); G.txt('信用 ' + cr, dx + dw - 14, top + 124, 12, cr >= 60 ? C.ok : cr < 30 ? C.red : C.ink, 'right', G.FONT_S, 900); }   /* r3.819 */
    if (r.pt) G.txt('通商中　每月金 +' + TK.mPt(me, g), dx + 14, top + 146, 12, C.ok, 'left', G.FONT, 900);
    { const others = Object.keys(S().F).filter(q => q !== g && q !== me && S().F[q].alive), A2 = others.filter(q => TK.allied(g, q)), W2 = others.filter(q => TK.relOf(g, q).k === 'war'), ly = top + (r.pt ? 168 : 150);   /* 對方和別家的關係 */
      G.txt('同盟', dx + 14, ly, 12, C.ink, 'left', G.FONT_S, 900); A2.slice(0, 6).forEach((q, i) => { crest(q, dx + 60 + i * 26, ly, 10); }); if (!A2.length) G.txt('—', dx + 56, ly, 12, C.dim);
      G.txt('交戰', dx + 14, ly + 26, 12, C.ink, 'left', G.FONT_S, 900); W2.slice(0, 6).forEach((q, i) => { crest(q, dx + 60 + i * 26, ly + 26, 10); }); if (!W2.length) G.txt('—', dx + 56, ly + 26, 12, C.dim);
      G.txt('有空武將 ' + TK.freeTxt(), dx + dw - 14, ly + 26, 12, C.sub, 'right', G.FONT, 900); }
    /* 交涉按鈕 */ const gy = top + lh - 46, bw = (dw - 28 - 18) / 4;
    X.secHead(dx + 14, gy - 16, dw - 28, '交涉');
    ACT.forEach(([a, n], i) => { const bx = dx + 14 + (i % 4) * (bw + 6), by = gy + Math.floor(i / 4) * 36, ok = a === 'split' || a === 'gift' ? true : TK.dipOk(me, g, a);
      X.btn(bx, by, bw, 30, n, () => { if (a === 'break') { if (X.res(TK.dip(me, g, 'break')) && !(TK.CL && TK.CL.scene && TK.CL.scene({ f: g, L: D().FB[me].lead, R: D().FB[g].lead, k: 'break' }))) X.toast('撕毀與' + fd.n + '的同盟'); return; } X.panel({ k: 'dact', g, a, back: p }); }, { fs: bw < 70 ? 12 : 13, main: a === 'meet', off: ok !== true, why: ok, icon: bw >= 88 ? AIC[a] : null }); }); };   /* r3.825：窄的時候只放字（原本圖示把字擠掉，看不出是什麼） */

  /* 交涉：左邊選禮物／目標（武將有頭像、據點有圖），右邊選使者 */
  const J0 = k => k;   /* 台詞鍵（city_life.json dlg） */
  U.ext.dact = function (p) { if (!p.g || !S().F[p.g] || !S().F[p.g].alive) { U.V.pnl = p.back || null; return; }
    const me = pf(), g = p.g, a = p.a, fs = S().F[me], n = (ACT.find(q => q[0] === a) || [, ''])[1], f = X.frame(n + '　' + fname(g), Math.min(800, G.LW - 20), G.LH - 14), x0 = f.x + 14, top = f.y + 40, bot = f.y + f.h - 12, c = ctx();
    const RW = 300, LW = f.w - 28 - RW - 12, rx = x0 + LW + 12, isD = a === 'meet', edH = 0;
    X.box(x0, top, LW, bot - top, 'rgba(255,250,236,.45)', C.line); X.box(rx, top, RW, bot - top, 'rgba(255,250,236,.55)', C.line);
    /* 左：參數 */
    const lt = top + 8;
    if (a === 'split') { const L = TK.heroesOf(g).filter(q => !TK.isLord(q)).sort((p1, q1) => H(p1).loy - H(q1).loy);
      if (p.arg === undefined && L.length) p.arg = L[0];
      X.secHead(x0 + 10, lt + 8, LW - 20, '對象', L.length + ' 人');
      const cols = 3, gap = 6, cw = (LW - 20 - gap * (cols - 1)) / cols, ch = 54, gy = lt + 22, gh = bot - gy - 6 - edH;
      if (!L.length) G.txt('沒有可以離間的武將', x0 + LW / 2, gy + 40, 12, C.dim, 'center');
      X.scrollBox(x0 + 10, gy, LW - 20, gh, Math.ceil(L.length / cols) * (ch + gap), oy => { const r0 = X.reg(); L.forEach((q, i) => { const bx = x0 + 10 + (i % cols) * (cw + gap), by = gy + Math.floor(i / cols) * (ch + gap) - oy; if (by + ch < gy || by > gy + gh) return; X.setReg(r0 && by >= gy - 1 && by + ch <= gy + gh + 1);
        const on = p.arg === q; X.box(bx, by, cw, ch, on ? 'rgba(201,164,92,.3)' : 'rgba(255,250,236,.85)', on ? '#b8352a' : C.line); if (on) { c.strokeStyle = '#b8352a'; c.lineWidth = 2; G.rr(bx + 1, by + 1, cw - 2, ch - 2, 4); c.stroke(); }
        { TK.PORT.draw(q, bx + 5, by + 5, ch - 10, ch - 10); c.strokeStyle = 'rgba(133,79,11,.5)'; c.lineWidth = 1; c.strokeRect(bx + 5.5, by + 5.5, ch - 11, ch - 11);
          const tx = bx + ch; G.txt(X.fit(q, cw - ch - 6, 12), tx, by + 16, 12, C.ink, 'left', G.FONT_S, 900); const ly = H(q).loy; G.txt('忠誠 ' + ly, tx, by + 33, 12, ly < 40 ? '#b8352a' : ly < 60 ? '#b8862a' : '#3b6d11', 'left', G.FONT, 900); G.txt('智 ' + TK.hs(q)[2], tx, by + 46, 12, C.sub); }
        tap(bx, by, cw, ch, () => { p.arg = q; }); }); X.setReg(r0); }); }
    else if (a === 'gift') { X.secHead(x0 + 10, lt + 8, LW - 20, '禮物'); const opt = [['gold', 500], ['gold', 1000], ['gold', 3000], ['food', 2000], ['food', 5000]].map(([r, v]) => ({ r, v })).concat(fs.items.map(t => ({ item: t }))), cols = LW < 340 ? 2 : 3, gap = 6,   /* r3.825：窄畫面兩欄（三欄時文字互相疊） */ cw = (LW - 20 - gap * (cols - 1)) / cols, ch = 46, gy = lt + 22;
      if (!p.arg) p.arg = opt[1];
      X.scrollBox(x0 + 10, gy, LW - 20, bot - gy - 6, Math.ceil(opt.length / cols) * (ch + gap), oy => { const r0 = X.reg(); opt.forEach((q, i) => { const bx = x0 + 10 + (i % cols) * (cw + gap), by = gy + Math.floor(i / cols) * (ch + gap) - oy; if (by + ch < gy || by > bot) return; X.setReg(r0 && by >= gy - 1 && by + ch <= bot);
        const on = p.arg && (q.item ? p.arg.item === q.item : !p.arg.item && p.arg.r === q.r && p.arg.v === q.v), poor = !q.item && (fs.res[q.r] || 0) < q.v;
        X.box(bx, by, cw, ch, on ? 'rgba(201,164,92,.3)' : 'rgba(255,250,236,.85)', on ? '#b8352a' : C.line); if (on) { c.strokeStyle = '#b8352a'; c.lineWidth = 2; G.rr(bx + 1, by + 1, cw - 2, ch - 2, 4); c.stroke(); }
        if (q.item) { const it = TK.itOf(q.item); chip(bx + 8, by + 8, 36, 15, it.r, { 神器: '#b8352a', 名物: '#854f0b', 珍品: '#3b6d11' }[it.r], 9); G.txt(X.fit(q.item, cw - 56, 12), bx + 50, by + 16, 12, C.ink, 'left', G.FONT_S, 900); G.txt('友好度 +' + { 神器: 20, 名物: 15, 珍品: 10 }[it.r], bx + 10, by + 34, 12, C.ok, 'left', G.FONT, 900); }
        else { K.icon(IC[q.r], bx + 20, by + ch / 2, 22); G.txt(TK.RN[q.r] + ' ' + q.v, bx + 38, by + 16, 13, poor ? C.red : C.ink, 'left', G.FONT_S, 900); { const gv = Math.min(15, Math.max(1, Math.round(q.v * (q.r === 'gold' ? 1 : 0.5) / 250))); G.txt(cw - 46 < 70 ? '友好 +' + gv : '友好度 +' + gv, bx + 38, by + 33, 12, C.ok, 'left', G.FONT, 900); } }   /* r3.825：窄卡片改短字，不被下一張蓋住 */
        tap(bx, by, cw, ch, () => { if (!poor) p.arg = q; }); }); X.setReg(r0); }); }
    else { X.secHead(x0 + 10, lt + 8, LW - 20, n); const rel = TK.relOf(me, g), r = TK.rel(me, g); let y = lt + 34;
      TK.PORT.draw(D().FB[g].lead, x0 + 14, y, 64, 64, 1); crest(g, x0 + 72, y + 58, 12); G.txt(fname(g), x0 + 92, y + 14, 15, C.ink, 'left', G.FONT_S, 900); chip(x0 + 92, y + 28, 50, 18, rel.n, RELC[rel.k]);
      G.txt('友好度 ' + r.fr, x0 + 152, y + 38, 12, frCol(r.fr), 'left', G.FONT, 900); }
    /* 右：使者 */
    const ok = TK.dipOk(me, g, a, p.arg); X.secHead(rx + 10, top + 16, RW - 20, '使者', '有空 ' + TK.freeTxt());
    const E = TK.heroesOf(me).filter(q => !H(q).arm).sort((p1, q1) => (H(p1).busy - H(q1).busy) || (isD ? TK.hs(q1)[4] - TK.hs(p1)[4] : TK.dipRate(me, g, a, q1, p.arg) - TK.dipRate(me, g, a, p1, p.arg))), ey = top + 30, eb = bot - (ok !== true ? 26 : 6), RH = 44;
    if (ok !== true) G.txt(ok, rx + RW / 2, bot - 13, 12, C.red, 'center', G.FONT, 900);
    X.scrollBox(rx + 6, ey, RW - 12, eb - ey, E.length * RH, oy => { const r0 = X.reg(); E.forEach((e, i) => { const yy = ey + i * RH - oy; if (yy + RH < ey || yy > eb) return; X.setReg(r0 && yy >= ey - 1 && yy + RH - 2 <= eb + 1);
      const busy = H(e).busy, rt = isD ? null : Math.round(TK.dipRate(me, g, a, e, p.arg) * 100), st = TK.hs(e), w = RW - 18; X.box(rx + 6, yy, w, RH - 3, i % 2 ? 'rgba(255,250,236,.55)' : 'rgba(255,250,236,.85)', C.line);
      TK.PORT.draw(e, rx + 10, yy + 4, RH - 11, RH - 11); G.txt(X.fit(e, 86, 14), rx + 10 + RH - 4, yy + 13, 14, busy ? C.dim : C.ink, 'left', G.FONT_S, 900); G.txt((a === 'split' ? '智 ' + st[2] : '魅 ' + st[4]), rx + 10 + RH - 4, yy + 30, 12, C.sub);
      G.txt(busy ? '已行動' : a === 'gift' || isD ? '' : rt + '%', rx + w - 66, yy + 20, 13, busy ? C.dim : rt >= 60 ? C.ok : rt >= 35 ? C.gold : C.red, 'right', G.FONT, 900);
      X.btn(rx + w - 62, yy + 5, 60, 32, '派遣', () => { { const r9 = TK.TRIP.send('dip', e, S().F[g].capId, { g, act: a, arg: p.arg }); if (typeof r9 === 'object') { X.toast(e + ' 出使' + fname(g) + '，' + TK.mdTxt(r9.dd) + ' 到'); U.V.pnl = p.back; } else X.toast(r9); return; } const r = TK.dip(me, g, a, e, p.arg); if (r === true || r === false) { const AN = { gift: '送禮', split: '離間', sur: '歸順' }, ok = r === true, k = a + (ok ? '_ok' : '_ng'), lead = D().FB[g].lead;   /* 結果做成對話場景：使者先開口，對方勢力主回覆（離間成功由使者回報） */
          if (!(TK.CL && TK.CL.scene && TK.CL.scene(a === 'split' && ok ? { f: g, L: e, R: lead, side: 'L', k, back: p.back } : { f: g, L: e, R: lead, pre: ['L', 'env'], v: { A: AN[a] || '' }, k: J0(k), back: p.back }))) { X.toast(fname(g) + (ok ? '：同意了' : ' 拒絕了')); U.V.pnl = p.back; } } else X.toast(r); }, { fs: 13, main: 1, off: busy || ok !== true || !fs.cmd, why: busy ? '正在忙' : ok }); }); X.setReg(r0); }); };

  /* 電腦的提議：接受／拒絕 */
  /* 電腦的使者：先進對話（使者開口提條件，語氣看實力差距）→ 答應／談條件／回絕；對話台詞沒載入時才直接顯示卡片 */
  const offerTxt = d => TK.DEAL ? TK.DEAL.txt(d, 'give') : '';
  function propTalk(q) { const g = q.f, me = pf(), fd = D().FB[g], env = TK.heroesOf(g).filter(n => !S().H[n].cap).sort((a1, b1) => TK.hs(b1)[4] - TK.hs(a1)[4])[0] || fd.lead, gap = Math.max(1, TK.facPower(me)) / Math.max(1, TK.facPower(g)), tone = gap >= 1.5 ? 'low' : gap <= 0.67 ? 'high' : 'even', G2 = offerTxt(q.deal);
    const back0 = () => { U.V.pnl = null; }, W2 = TK.DEAL ? TK.DEAL.txt(q.deal, 'ask') : '', ks = (q.act === 'deal' ? ['propo_deal_' + (q.deal.askSite ? 'site' : 'item')] : W2 && q.act === 'truce' ? ['propo_truce_want'] : []).concat(['propo_' + q.act + '_' + tone + (G2 ? '' : '_n'), 'propo_' + q.act + '_' + tone]);
    return TK.CL && TK.CL.scene && TK.CL.scene({ f: g, L: D().FB[me].lead, R: env, v: { L: TK.NEGO ? TK.NEGO.lordL(g) : undefined, G: G2, W: W2, T: q.tgt ? TK.MAP.siteName(q.tgt) : '', A: { ally: '結盟', truce: '停戰', trade: '通商', help: '出兵', deal: '交換' }[q.act] }, k: ks, back: null,
      after: t => { { const A = { ally: '同盟', truce: '停戰', trade: '通商', help: '請我方出兵', deal: '交換' }[q.act] || '', ask = W2, dur = { ally: '3 年', truce: '1 年', trade: '長期' }[q.act];   /* r3.825：選項上方一直顯示條款（原本變空白） */
        t.ask = fd.n + '提議' + A + (dur ? '（' + dur + '）' : '') + (G2 ? '　對方給：' + G2 : '') + (ask ? '　我方給：' + ask : '') + (q.tgt ? '　目標：' + TK.MAP.siteName(q.tgt) : ''); }
        t.opts = [{ t: '答應', main: 1, f: () => { if (X.res(TK.propAnswer(0, true)) && !(TK.CL.scene({ f: g, L: D().FB[me].lead, R: env, pre: ['L', 'prop_yes'], k: 'prop_ok', back: null }))) back0(); } },
        { t: '改條件', f: () => { U.V.pnl = { k: 'prop' }; TK.NEGO.open('prop', {}); } },
        { t: '回絕', f: () => { TK.propAnswer(0, false); if (!TK.CL.scene({ f: g, L: D().FB[me].lead, R: env, pre: ['L', 'prop_no'], k: 'prop_ng', back: null })) back0(); } }]; } }); }
  U.ext.prop = function (p) { const L = S().prop || []; if (!L.length) { U.V.pnl = null; return; } const q = L[0], g = q.f, fd = D().FB[g], me = pf();
    if (!q.talked) { q.talked = 1; if (propTalk(q)) return; }
    const f = X.frame(fd.n + '的使者', Math.min(480, G.LW - 40), 256), x0 = f.x + 20, y = f.y + 46;
    if (!K.nine('ui_portrait_frame', x0 - 4, y - 4, 96, 96, 0.3)) X.box(x0 - 4, y - 4, 96, 96, '#efe6d2', '#854f0b'); TK.PORT.draw(fd.lead, x0, y, 88, 88, 1); crest(g, x0 + 84, y + 84, 13);
    const tx = x0 + 112, rel = TK.relOf(me, g), r = TK.rel(me, g); G.txt(fd.n, tx, y + 12, 16, C.ink, 'left', G.FONT_S, 900); chip(tx + 70, y + 2, 46, 18, rel.n, RELC[rel.k]); G.txt('友好度 ' + r.fr, tx + 126, y + 12, 12, frCol(r.fr), 'left', G.FONT, 900);
    const T = { ally: ['提議結盟', '期限 3 年'], truce: ['提議停戰', '期限 1 年'], trade: ['提議港口通商', '每月雙方各收金 ' + TK.mPt(me, g)], help: ['請求出兵', '攻打 ' + (q.tgt ? TK.MAP.siteName(q.tgt) : '') + '（四個月內）'], deal: ['想跟我方交換', ''] }[q.act];
    G.txt(T[0], tx, y + 44, 15, '#854f0b', 'left', G.FONT_S, 900); G.txt(T[1], tx, y + 68, 12, C.sub, 'left', G.FONT, 900);
    const dt = q.deal, tl = []; if (dt) { const g1 = TK.DEAL.txt(dt, 'give'), a1 = TK.DEAL.txt(dt, 'ask'); if (g1) tl.push(['對方給', g1, C.ok]); if (a1) tl.push(['要我方給', a1, '#b8352a']); if (dt.tri) tl.push(['每年進貢', '金 ' + dt.tri, C.ok]); }
    tl.forEach(([a1, b1, cl], i) => { G.txt(a1, tx, y + 92 + i * 20, 12, C.sub, 'left', G.FONT_S, 900); G.txt(b1, tx + 70, y + 92 + i * 20, 12, cl, 'left', G.FONT_S, 900); });
    if (L.length > 1) G.txt('還有 ' + (L.length - 1) + ' 件', f.x + f.w - 20, f.y + 15, 12, C.sub, 'right');
    const by = f.y + f.h - 44, bw3 = 110; X.btn(f.x + f.w / 2 - bw3 * 1.5 - 10, by, bw3, 30, '接受', () => { const env = TK.heroesOf(g).sort((a1, b1) => TK.hs(b1)[4] - TK.hs(a1)[4])[0] || fd.lead; if (X.res(TK.propAnswer(0, true)) && !(TK.CL && TK.CL.scene && TK.CL.scene({ f: g, L: D().FB[me].lead, R: env, pre: ['L', 'prop_yes'], k: 'prop_ok', back: null }))) X.toast(q.act === 'help' ? '答應出兵' : '與' + fd.n + ({ ally: '結盟', truce: '停戰', trade: '開始通商', deal: '談成了' })[q.act]); }, { fs: 13, main: 1 });
    X.btn(f.x + f.w / 2 - bw3 / 2, by, bw3, 30, '改條件', () => { TK.NEGO.open('prop', {}); }, { fs: 13, off: !TK.NEGO });
    X.btn(f.x + f.w / 2 + bw3 / 2 + 10, by, bw3, 30, '拒絕', () => { const env = TK.heroesOf(g).sort((a1, b1) => TK.hs(b1)[4] - TK.hs(a1)[4])[0] || fd.lead; TK.propAnswer(0, false); if (TK.CL && TK.CL.scene) TK.CL.scene({ f: g, L: D().FB[me].lead, R: env, k: 'prop_ng', back: null }); }, { fs: 13 }); };

  /* ======================= 貿易 ======================= */
  const RC = { food: '#9a7a2a', wood: '#5f8f3a', stone: '#6a6a7a', iron: '#3a5a8a' }, IC = { gold: 'icon_gold', food: 'icon_food', wood: 'icon_wood', stone: 'icon_stone', iron: 'icon_iron' };
  U.ext.trade = function (p) { p.tab = p.tab || 'mk'; const f = X.frame('貿易', Math.min(820, G.LW - 16), G.LH - 10), x0 = f.x + 14, W = f.w - 28, top = f.y + 40, fs = S().F[pf()];
    [['mk', '市場', 'icon_trade_market'], ['mc', '商人' + (S().MC && S().MC.goods.length ? '（' + S().MC.goods.length + '）' : ''), 'icon_trade_merchant'], ['rt', '通商', 'icon_trade_route'], ['wi', '軍需', 'icon_cmd_gunji']].forEach(([k, t, ic], i) => X.btn(x0 + i * 112, top, 106, 32, t, () => { p.tab = k; U.V.sc = 0; }, { fs: 13, on: p.tab === k, icon: ic }));
    let gx = f.x + f.w - 14; for (const r of ['iron', 'stone', 'wood', 'food', 'gold']) { const t = String(Math.floor(fs.res[r])); gx -= 34 + t.length * 8.5; if (gx < x0 + 4 * 112 + 6) break; K.icon(IC[r], gx + 9, top + 15, 20); G.txt(t, gx + 20, top + 15, 13, C.ink, 'left', G.FONT, 900); }
    const y = top + 40, h = f.y + f.h - 12 - y; X.maxSc(0);
    if (p.tab === 'mk') market(x0, y, W, h); else if (p.tab === 'mc') merchant(x0, y, W, h); else if (p.tab === 'wi') warItems(x0, y, W, h); else routes(x0, y, W, h); };
  /* 軍需：戰前道具（出陣時選 2 種帶進合戰，用了才扣） */
  function warItems(x0, y, W, h) { const me = pf(), fs = S().F[me], WI = (D().N.warItem || {}).list || {}, ks = Object.keys(WI), cols = 2, gap = 10, cw = (W - gap) / cols, ch = 64; fs.wi = fs.wi || {};
    ks.forEach((k, i) => { const d = WI[k], cx = x0 + (i % cols) * (cw + gap), cy = y + Math.floor(i / cols) * (ch + 8), n = fs.wi[k] || 0; X.box(cx, cy, cw, ch, 'rgba(255,250,236,.8)', C.line);
      G.txt(d.n, cx + 14, cy + 18, 15, C.ink, 'left', G.FONT_S, 900); G.txt('持有 ' + n, cx + cw - 150, cy + 44, 12, n ? C.ok : C.dim, 'left', G.FONT, 900); X.para(d.d, cx + 14, cy + 36, cw - 170, 11, C.sub, 13);   /* r3.825：持有接在名稱後；效果說明兩行顯示完整（原本截斷） */
      K.icon('icon_gold', cx + cw - 150, cy + 20, 16); G.txt(String(d.p), cx + cw - 138, cy + 20.5, 13, fs.res.gold >= d.p ? C.ink : C.red, 'left', G.FONT, 900);
      X.btn(cx + cw - 86, cy + 16, 74, 32, '買', () => { if (fs.res.gold < d.p) return X.toast('金不足'); if (n >= 9) return X.toast('最多 9 個'); fs.res.gold -= d.p; fs.wi[k] = n + 1; X.toast('買了' + d.n); }, { fs: 13, main: 1, off: fs.res.gold < d.p || n >= 9, why: fs.res.gold < d.p ? '金不足' : '最多 9 個' }); }); }
  function market(x0, y, W, h) { const me = pf(), fs = S().F[me], M = S().MK, LW = 470, rh = (h - 24) / 4;
    X.box(x0, y, LW, h, 'rgba(255,250,236,.45)', C.line); G.txt('買價', x0 + 128, y + 12, 12, C.sub, 'center'); G.txt('賣價', x0 + 184, y + 12, 12, C.sub, 'center'); G.txt('買入', x0 + 218 + 58, y + 12, 13, C.ok, 'center', G.FONT, 900); G.txt('賣出', x0 + 218 + 124 + 58, y + 12, 13, C.red, 'center', G.FONT, 900);
    TK.MR.forEach((r, i) => { const yy = y + 22 + i * rh, ch = rh - 6, my = yy + ch / 2, pr = TK.mkPrice(r), last = M.h.length > 1 ? M.h[M.h.length - 2][i] : pr, d = pr - last;
      X.box(x0 + 6, yy, LW - 12, ch, i % 2 ? 'rgba(255,250,236,.55)' : 'rgba(255,250,236,.8)', C.line);
      K.icon(IC[r], x0 + 24, my, 22); G.txt(TK.RN[r], x0 + 42, my + 1, 15, C.ink, 'left', G.FONT_S, 900);
      G.txt(String(pr), x0 + 128, my - 7, 15, C.ink, 'center', G.FONT, 900); G.txt(d > 0 ? '▲' + d : d < 0 ? '▼' + (-d) : '—', x0 + 128, my + 11, 12, d > 0 ? C.red : d < 0 ? C.ok : C.dim, 'center', G.FONT, 900);
      G.txt(String(TK.mkSellGain(r, 100)), x0 + 184, my - 7, 15, C.sub, 'center', G.FONT, 900); G.txt('持有 ' + Math.floor(fs.res[r]), x0 + 184, my + 11, 12, C.dim, 'center');
      [['買', 100], ['買', 1000], ['賣', 100], ['賣', 1000]].forEach(([t, q], j) => { const bx = x0 + 218 + j * 60 + (j >= 2 ? 4 : 0), buy = t === '買', c1 = buy ? TK.mkBuyCost(r, q) : 0;
        X.btn(bx, my - 16, 57, 32, String(q), () => X.res(buy ? TK.mkBuy(me, r, q) : TK.mkSell(me, r, q)), { fs: 13, main: buy, off: buy ? fs.res.gold < c1 : (fs.res[r] || 0) < q, why: buy ? '金不足' : TK.RN[r] + '不足' }); }); });
    /* 走勢 */ const cx = x0 + LW + 12, cw = W - LW - 12, c = ctx(); if (cw < 140) return;   /* r3.825：太窄就不畫走勢圖 */ X.box(cx, y, cw, h, 'rgba(255,250,236,.55)', C.line); X.secHead(cx + 12, y + 14, cw - 24, '匯率走勢', '近 ' + M.h.length * 10 + ' 日');
    const px = cx + 34, py = y + 30, pw = cw - 50, ph = h - 64; c.strokeStyle = 'rgba(90,74,58,.25)'; c.lineWidth = 1;
    for (const v of [50, 100, 150, 200]) { const yy = py + ph - (v - 30) / 190 * ph; c.beginPath(); c.moveTo(px, yy); c.lineTo(px + pw, yy); c.stroke(); G.txt(v + '%', px - 4, yy, 11, C.dim, 'right'); }
    TK.MR.forEach((r, i) => { const L = M.h.map(q => q[i] / TK.MBASE[r] * 100); if (L.length < 2) return; c.strokeStyle = RC[r]; c.lineWidth = 2; c.beginPath(); L.forEach((v, j) => { const xx = px + pw * j / Math.max(1, 35), yy = py + ph - (Math.max(30, Math.min(220, v)) - 30) / 190 * ph; j ? c.lineTo(xx, yy) : c.moveTo(xx, yy); }); c.stroke(); });
    TK.MR.forEach((r, i) => { const lx = px + i * (pw / 4); c.fillStyle = RC[r]; c.fillRect(lx, py + ph + 14, 14, 4); G.txt(TK.RN[r], lx + 18, py + ph + 16, 12, C.ink, 'left', G.FONT, 900); }); }
  function merchant(x0, y, W, h) { const me = pf(), fs = S().F[me], M = S().MC; X.box(x0, y, W, h, 'rgba(255,250,236,.45)', C.line);
    if (!M || !M.goods.length) { G.txt(M ? '商品都賣完了' : '這一季沒有商人來', x0 + W / 2, y + h / 2, 13, C.dim, 'center', G.FONT_S, 900); return; }
    G.txt('停留 ' + TK.dLeft(M.until) + ' 日', x0 + W - 12, y + 14, 12, C.sub, 'right', G.FONT, 900);
    const cols = 3, gap = 10, cw = (W - 24 - gap * (cols - 1)) / cols, ch = 96, RK = { 神器: '#b8352a', 名物: '#854f0b', 珍品: '#3b6d11' }, ST = ['統率', '武力', '智力', '政治', '魅力'];
    M.goods.forEach((g, i) => { const q = TK.itOf(g.n), cx = x0 + 12 + (i % cols) * (cw + gap), cy = y + 28 + Math.floor(i / cols) * (ch + gap);
      if (!K.nine('ui_slot_frame', cx, cy, cw, ch, 0.3)) X.box(cx, cy, cw, ch, 'rgba(255,250,236,.8)', C.line);
      chip(cx + 10, cy + 10, 40, 17, q.r, RK[q.r]); G.txt(X.fit(g.n, cw - 70, 13), cx + 58, cy + 19, 13, C.ink, 'left', G.FONT_S, 900);
      G.txt(ST[q.st] + ' +' + q.v, cx + 12, cy + 42, 12, RK[q.r], 'left', G.FONT, 900); if (q.d) G.txt(X.fit(q.d, cw - 24, 12), cx + 12, cy + 60, 12, C.sub);
      K.icon('icon_gold', cx + 20, cy + ch - 18, 16); G.txt(String(g.price), cx + 32, cy + ch - 17.5, 12, fs.res.gold >= g.price ? C.ink : C.red, 'left', G.FONT, 900);
      X.btn(cx + cw - 78, cy + ch - 30, 66, 32, '購買', () => { if (X.res(TK.mcBuy(me, g.n))) X.toast('買下 ' + g.n); }, { fs: 13, main: 1, off: fs.res.gold < g.price, why: '金不足' }); }); }
  function routes(x0, y, W, h) { const me = pf(), P = TK.ptList(me), R = TK.routes(me), half = (W - 12) / 2, inc = TK.mTr(me);
    X.box(x0, y, half, h, 'rgba(255,250,236,.45)', C.line); X.secHead(x0 + 12, y + 14, half - 24, '港口通商', '每月金 +' + inc.port);
    if (!TK.ports(me)) G.txt('沒有港口據點', x0 + half / 2, y + 60, 12, C.dim, 'center'); else if (!P.length) G.txt('還沒有通商對象', x0 + half / 2, y + 60, 12, C.dim, 'center');
    P.forEach((g, i) => { const yy = y + 28 + i * 34; X.box(x0 + 8, yy, half - 16, 30, 'rgba(255,250,236,.8)', C.line); crest(g, x0 + 26, yy + 15, 11); G.txt(fname(g), x0 + 44, yy + 15.5, 12, C.ink, 'left', G.FONT_S, 900); G.txt('金 +' + TK.mPt(me, g), x0 + half - 20, yy + 15.5, 12, C.ok, 'right', G.FONT, 900); });
    const rx = x0 + half + 12; X.box(rx, y, half, h, 'rgba(255,250,236,.45)', C.line); X.secHead(rx + 12, y + 14, half - 24, '商路', '每月金 +' + inc.route);
    if (!R.length) G.txt('沒有商路', rx + half / 2, y + 60, 12, C.dim, 'center');
    R.forEach((q, i) => { const yy = y + 28 + i * 44; X.box(rx + 8, yy, half - 16, 40, 'rgba(255,250,236,.8)', C.line); G.txt(X.fit(q.regs.map(r => D().R[r].n).join('・'), half - 110, 12), rx + 18, yy + 13, 12, C.ink, 'left', G.FONT_S, 900);
      G.txt('城 ' + q.cities + '・區 ' + q.regs.length, rx + 18, yy + 30, 12, C.sub); G.txt('金 +' + Math.round(q.gold * 3), rx + half - 20, yy + 20, 12, C.ok, 'right', G.FONT, 900); }); }
})();
}));

/* ■ 426_tk_nego
 * 說明    : 天下爭霸——會談（談判）。U.ext.nego，p.mode：
 *             dip ：我方派使者 → 左＝我方使者、右＝對方勢力主。花 1 命令、使者本回合行動。
 *             prop：電腦派使者來（改條件）→ 左＝我方勢力主、右＝對方使者。不花命令。
 *             hire：訪才登用 → 左＝我方使者、右＝在野武將。花 1 命令。只有「我方給」。
 *           一張桌子：約定 p.pact（none 不訂約、truce 停戰 1 年、ally 同盟 3 年、trade 通商、sur 歸順）＋我方給 p.give＋對方給 p.take，兩邊各最多 3 項。
 *           每一項 { k, v 或 id, fx }：gold 金錢、food 糧草、item 名物、site 據點、tri 每年進貢（要結盟）、war 出兵（id＝目標）、med 盟友仲介（只有停戰）、lord 當城主（登用）；fx＝電腦原本開的條件。
 *           全部換算成金：NG.score＝對方對約定的意願＋我方給的價值−對方給的代價；≥0 就一定答應，不看機率。
 *             意願：停戰、同盟、通商＝425 DEAL.need（使者魅力有影響）；不訂約＝友好 50 時要多付 300；歸順＝看國力差。
 *             我方給：金 1、糧 0.5、名物（珍品 1500／名物 3000／神器 6000）、據點 2000×等級／城 8000、進貢 ×3、出兵 1500＋守備÷8；對方想要的那一種 ×1.5。
 *             對方給：金 ×1.1、糧 ×1.2、名物 ×1.5、據點 ×2（使者魅力高會便宜一點）；最多給存量三成；據點要跟我方相鄰、不是主城、不是最後一處，同一家一年一處；城和神器只有打輸求和時才肯給。
 *           多給的變友好度（每 500 金 +1，最多 +10）；登用變忠誠（55～85）。談不成：友好 −2，30 日內不再見使者。
 * 依賴    : 405（TK.budget、TK.reserve）、412（TK.visitRate）、417（TK.rel、TK.aiAttack、TK.propAnswer）、421（TK.CL.drawBust）、425（TK.DEAL）、435（TK.CARD）
 */
G.MOD(3550, '426_tk_nego', (function () {
  'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, NG = TK.NEGO = {}, U = TK.UI, X = U.kit, K = TK.KIT, S = () => TK.S, D = () => TK.D, H = n => TK.S.H[n], pf = () => TK.S.pf, ctx = () => G.ctx, M = () => TK.MAP;
  const CF = () => Object.assign({ unit: 30, item: { 珍品: 1500, 名物: 3000, 神器: 6000 }, site: [2000, 8000], wishK: 1.5, lord: 2000, takeK: { gold: 1.1, food: 1.2, item: 1.5, site: 2 }, takeMax: 0.3 }, D().N.nego || {});
  const fname = f => (f && D().FB[f] ? D().FB[f].n : ''), r100 = v => Math.floor(v / 100) * 100, u100 = v => Math.ceil(v / 100) * 100, num = v => Math.round(v).toLocaleString('en-US');
  const KN = NG.KN = { gold: '金錢', food: '糧草', item: '名物', site: '據點', tri: '每年進貢', war: '出兵', med: '請盟友出面', lord: '當城主' }, WN = { gold: '金錢', food: '糧草', item: '名物', site: '領地' };
  const PN = NG.PN = { none: '不訂約', truce: '停戰', ally: '同盟', trade: '通商', sur: '歸順' }, PT = { none: '交換', truce: '停戰', ally: '結盟', trade: '通商', sur: '歸順' }, MAX = 3;

  /* ---------- 候選 ---------- */
  NG.siteCands = (f, g) => { const gr = new Set(TK.sitesOf(g).map(id => D().S[id].r)); return TK.sitesOf(f).filter(id => { const x = S().X[id], r = D().S[id].r; return !x.cap && (gr.has(r) || D().R[r].adj.some(q => gr.has(q))); }); };
  /* 我方答應去打的：對方的敵人、離我方近的 */
  NG.promCands = (f, g) => { const mine = new Set(TK.sitesOf(f).map(id => D().S[id].r)); return Object.keys(S().X).filter(id => { const o = S().X[id].o, r = D().S[id].r; return o && o !== f && o !== g && TK.relOf(g, o).k === 'war' && !TK.peace(f, o) && (mine.has(r) || D().R[r].adj.some(q => mine.has(q))); }).slice(0, 12); };
  /* 請對方去打的：雙方都沒跟它講和，離我方主城近的在前 */
  NG.helpCands = (f, g) => { const r0 = D().S[S().F[f].capId].r, dist = id => (TK.path(r0, D().S[id].r) || []).length || 99; return Object.keys(S().X).filter(id => { const o = S().X[id].o; return o !== f && o !== g && !(o && (TK.peace(g, o) || TK.peace(f, o))); }).map(id => [id, dist(id)]).sort((a, b) => a[1] - b[1] || S().X[b[0]].city - S().X[a[0]].city).slice(0, 30).map(q => q[0]); };
  /* 仲介停戰（v5）：國力比對方強、信用夠的盟友；成交扣信用 */
  NG.medCands = (f, g) => { const c = (D().N.nego || {}).med || { cr: 40 }, Pg = TK.facPower(g); return Object.keys(S().F).filter(q => q !== f && q !== g && S().F[q].alive && TK.allied(f, q) && TK.cred(q, f) >= c.cr && TK.facPower(q) > Pg); };
  /* 打輸的一方求和：g 的國力不到 f 的一半、正在談停戰 */
  const beaten = (g, f, pact) => pact === 'truce' && TK.facPower(g) < TK.facPower(f) * 0.5;
  /* 對方（g）肯割給 f 的據點 */
  NG.takeSites = (g, f, pact) => { const all = TK.sitesOf(g); if (all.length < 2) return []; return NG.siteCands(g, f).filter(id => !S().X[id].city || (beaten(g, f, pact) && TK.citiesOf(g).length > 1)); };
  NG.takeItems = (g, f, pact) => [...new Set(S().F[g].items || [])].filter(n => (TK.itOf(n) || {}).r !== '神器' || beaten(g, f, pact));
  NG.wish = function (g, f) { if (!g || !S().F[g]) return 'gold'; const B = TK.budget(g), R = S().F[g].res, pe = D().FB[g].pers;
    if (B.f < 0 || (R.food || 0) < TK.reserve(g).food * 2) return 'food'; if (pe === 'war' && NG.siteCands(f, g).length) return 'site'; if ((pe === 'plot' || pe === 'calm') && S().F[f].items.length) return 'item'; return 'gold'; };

  /* ---------- 價值（金） ---------- */
  const siteV = id => { const x = id && S().X[id], c = CF(); return x ? (x.city ? c.site[1] : c.site[0] * (x.lv || 1)) : 0; }, itemV = n => CF().item[(TK.itOf(n) || {}).r] || 1500, warV = id => 1500 + (id && S().X[id] ? TK.power(TK.siteSide(id)) / 8 : 1000);
  NG.siteV = siteV; NG.itemV = itemV;
  const charm = p => (p.L && p.L.env ? TK.hs(p.L.env)[4] : 50);
  /* 我方給的一項，對方看值多少 */
  NG.val = function (m, p) { const c = CF(); let v = m.k === 'gold' ? m.v : m.k === 'food' ? m.v * 0.5 : m.k === 'tri' ? m.v * 3 : m.k === 'item' ? itemV(m.id) : m.k === 'site' ? siteV(m.id) : m.k === 'war' ? warV(m.id) : m.k === 'med' ? ((D().N.nego || {}).med || { pt: 100 }).pt * c.unit : m.k === 'lord' ? c.lord : 0;
    if (p.mode !== 'hire' && m.k === p.wish) v *= !m.fx ? c.wishK : m.v > m.fx ? (m.fx + (m.v - m.fx) * c.wishK) / m.v : 1; return Math.round(v); };
  /* 對方給的一項，對方看要換多少 */
  NG.cost = function (m, p) { const c = CF(), k = !m.fx ? c.takeK[m.k] || 1 : m.v > m.fx ? (m.fx + (m.v - m.fx) * (c.takeK[m.k] || 1)) / m.v : 1, ck = m.fx ? 1 : Math.max(0.8, Math.min(1.1, 1 - (charm(p) - 50) / 250));
    if (m.k === 'war') return Math.round(Math.max(300, -TK.DEAL.want(p.g, pf(), 'help', m.id)) * (m.fx ? 1 : ck));
    const v = m.k === 'gold' ? m.v : m.k === 'food' ? m.v * 0.5 : m.k === 'tri' ? m.v * 3 : m.k === 'item' ? itemV(m.id) : m.k === 'site' ? siteV(m.id) : 0; return Math.round(v * k * (m.k === 'item' || m.k === 'site' ? ck : 1)); };
  /* 約定本身：對方有多想要（正）／要多少好處才肯（負） */
  NG.base = function (p) { const c = CF(), me = pf(), g = p.g, ch = p.L.env ? (charm(p) - 50) / 2 * c.unit : 0, k = p.pact;
    if (p.mode === 'hire') return Math.round((TK.visitRate(me, p.L.env, p.t) * 140 - 100) * c.unit);   /* 成功率已含魅力 */
    if (p.mode === 'prop') { const keep = p.fix && p.fixG.every(q => p.give.some(m => m.k === q.k && m.id === q.id && (q.v === undefined || m.v >= q.v))); return Math.round((k === 'none' ? 0 : TK.DEAL.want(g, me, k)) + (keep ? p.fix : 0)); }   /* fix：對方原本要的都還在桌上，照它開的條件答應一定成 */
    if (k === 'none') return -Math.max(50, Math.min(600, Math.round(300 - (TK.rel(me, g).fr - 50) * 10)));
    if (k === 'sur') return Math.round((surRate(p) - 0.5) * 8000);
    if (k === 'truce') { const w = TK.DEAL.want(g, me, k); if (w > 0) { const q = Math.max(0, Math.min(1, (1 - TK.facPower(g) / Math.max(1, TK.facPower(me))) / 0.5)); return Math.round(w * q - TK.truceCost(g) * 0.8 * (1 - q) + ch); } }   /* 對方打輸才肯付代價求和：國力差一半以上付足，差不多時還是我方要付停戰費 */
    const b = -TK.DEAL.need(me, g, k, p.L.env) + ch; return Math.round(k === 'truce' ? b : Math.min(k === 'ally' ? 1000 : 600, b)); };
  const surRate = p => TK.dipRate(pf(), p.g, 'sur', p.L.env);
  NG.score = p => NG.base(p) + p.give.reduce((a, m) => a + NG.val(m, p), 0) - p.take.reduce((a, m) => a + NG.cost(m, p), 0);
  /* 對方意願條：給的／要的 */
  NG.will = p => { const b = NG.base(p), A = p.give.reduce((a, m) => a + NG.val(m, p), 0) + Math.max(0, b), B = p.take.reduce((a, m) => a + NG.cost(m, p), 0) + Math.max(0, -b); return B <= 0 ? 1 : Math.max(0, Math.min(1, A / B)); };
  const lackGold = p => u100(-NG.score(p) / (p.wish === 'gold' && p.mode !== 'hire' ? CF().wishK : 1));   /* 還差多少金 */
  NG.loy = p => Math.round(55 + Math.max(0, Math.min(30, NG.score(p) / CF().unit * 0.3)));

  /* ---------- 台詞 ---------- */
  const lordL = f => { const me = pf(), st = M().rsty(D().S[S().F[f && S().F[f].capId ? f : me].capId].r); return (D().FB[me].lead || '') + (st === 'jp' ? '殿' : '大人'); };   /* 對話裡稱呼我方勢力主：名字＋敬稱 */
  NG.lordL = lordL;
  const pts = p => 100 + NG.score(p) / CF().unit, band = v => v >= 200 ? 4 : v >= 150 ? 3 : v >= 100 ? 2 : v >= 70 ? 1 : 0;
  const line0 = v => v >= 200 ? '這樣的條件，求之不得。' : v >= 150 ? '很好，就這麼辦。' : v >= 100 ? '嗯，這樣的條件可以接受。' : v >= 70 ? '還差一點。' : '這樣的條件，恕難從命。';
  /* 對方的即時反應：依意願分 5 段；放進對方想要的、跟對方要地要名物時換成對應的話；內容改變才換句 */
  const line = p => { const v = pts(p), b = band(v), hire = p.mode === 'hire', wk = !hire && b >= 1 && p.give.some(m => m.k === p.wish) ? 'neg_w_' + p.wish : null, tk = !hire && b < 2 && p.take.length ? ['site', 'item', 'war'].find(k => p.take.some(m => m.k === k)) : null, lk = hire && p.give.some(m => m.k === 'lord') ? 'hneg_lord' : null, key = b + p.pact + '|' + p.give.concat(['/'], p.take).map(m => m === '/' ? m : m.k + (m.id || m.v || '')).join(',');
    if (p._lk === key) return p._lt; const sd = (p._ls = (p._ls || 0) + 1) * 7 + b, alt = tk ? ['neg_t_' + tk] : (wk || lk) && sd % 3 === 0 ? [wk || lk] : [], t = TK.CL && TK.CL.dline ? TK.CL.dline(alt.concat([(hire ? 'hneg_' : 'neg_') + b]), p.g || pf(), sd, lordL(p.g)) : '';
    p._lk = key; p._lt = t || line0(v); return p._lt; };

  /* ---------- 開啟 ---------- */
  const lordOf = f => D().FB[f].lead, bestEnv = f => TK.heroesOf(f).filter(n => !H(n).arm && !H(n).busy && !H(n).cap).sort((a, b) => TK.isLord(a) - TK.isLord(b) || TK.hs(b)[4] - TK.hs(a)[4])[0];   /* 有別人就不派勢力主當使者 */
  NG.open = function (mode, o) { const me = pf(), p = Object.assign({ k: 'nego', mode, pact: 'none', give: [], take: [], back: U.V.pnl }, o);
    if (mode === 'dip') { p.L = { n: o.env, env: o.env }; p.R = { n: lordOf(o.g) }; p.wish = NG.wish(o.g, me);
      const a = o.act; p.pact = PN[a] && a !== 'none' ? a : a !== 'help' && NG.pactOk(p, 'truce') === true ? 'truce' : 'none'; if (a === 'help' && o.arg) p.take.push({ k: 'war', id: o.arg }); }   /* 舊存檔已經出發的使者：原本要談的先選好 */
    else if (mode === 'prop') { const q = (S().prop || [])[0]; p.q = q; p.g = q.f; p.act = q.act; p.arg = q.tgt; p.L = { n: lordOf(me) }; p.R = { n: bestEnv(q.f) || lordOf(q.f) }; p.wish = NG.wish(q.f, me); p.pact = PN[q.act] ? q.act : 'none';
      const d = q.deal || TK.DEAL.empty(); for (const k of ['gold', 'food']) { if (d.ask && d.ask[k]) p.give.push({ k, v: d.ask[k], fx: d.ask[k] }); if (d.give && d.give[k]) p.take.push({ k, v: d.give[k], fx: d.give[k] }); }
      if (d.askSite) p.give.push({ k: 'site', id: d.askSite, fx: 1 }); if (d.askItem) p.give.push({ k: 'item', id: d.askItem, fx: 1 }); if (d.tri) p.take.push({ k: 'tri', v: d.tri, fx: d.tri }); if (d.site) p.take.push({ k: 'site', id: d.site, fx: 1 }); if (d.item) p.take.push({ k: 'item', id: d.item, fx: 1 }); if (q.act === 'help') p.give.push({ k: 'war', id: q.tgt, fx: 1 });
      p.fixG = p.give.map(m => Object.assign({}, m)); p.fixT = p.take.map(m => Object.assign({}, m)); p.fix = Math.max(0, -NG.score(p)); }
    else if (mode === 'hire') { p.L = { n: o.env, env: o.env }; p.R = { n: o.t }; p.act = 'hire'; }
    U.V.pnl = p; };

  /* ---------- 約定、每一項能不能放 ---------- */
  NG.pactOk = function (p, k) { const me = pf(), g = p.g; if (p.mode === 'prop') return k === p.pact ? true : '這次談的是' + PN[p.pact]; if (k === 'none') return true; return TK.dipOk(me, g, k); };
  NG.setPact = function (p, k) { const ok = NG.pactOk(p, k); if (ok !== true) return ok; p.pact = k; const keep = L => L.filter(m => !(m.k === 'tri' && k !== 'ally') && !(m.k === 'med' && k !== 'truce')); p.give = keep(p.give); p.take = k === 'sur' ? [] : keep(p.take).filter(m => m.k === 'site' ? NG.takeSites(p.g, pf(), k).includes(m.id) : m.k === 'item' ? NG.takeItems(p.g, pf(), k).includes(m.id) : true); return true; };
  const KIND = { give: ['gold', 'food', 'tri', 'war', 'med', 'item', 'site'], take: ['gold', 'food', 'tri', 'war', 'item', 'site'], hire: ['gold', 'lord', 'item'] };
  /* side＝give｜take；回傳 true 或不能放的原因 */
  NG.why = function (p, side, k) { const me = pf(), g = p.g, A = S().F[side === 'give' ? me : g], L = p[side], tk = side === 'take';
    if (L.length >= MAX) return '最多 3 項'; if (k !== 'item' && L.some(m => m.k === k)) return '已經放上去了'; if (tk && p.pact === 'sur') return '歸順就全部歸我方';
    if (!tk && p.take.some(m => m.k === k && (k === 'gold' || k === 'food' || k === 'tri'))) return '已經跟對方要了'; if (tk && p.give.some(m => m.k === k && (k === 'gold' || k === 'food' || k === 'tri'))) return '我方已經要給了';
    if (k === 'gold' || k === 'food') return NG.cap(p, side, k) >= (k === 'gold' ? 100 : 200) ? true : tk ? '對方拿不出來' : KN[k] + '不足';
    if (k === 'tri') return p.pact === 'ally' ? true : '要結盟才能進貢'; if (k === 'lord') return true;
    if (k === 'item') { const Q = tk ? NG.takeItems(g, me, p.pact) : A.items || []; return Q.length ? true : tk ? ((A.items || []).length ? '神器只有打輸求和才肯給' : '對方沒有名物') : '沒有名物'; }
    if (k === 'site') { if (!tk) return NG.siteCands(me, g).length ? true : '沒有跟對方相鄰的據點'; const T = TK.rel(me, g).lsT; if (T !== undefined && S().t - T < 36) return '今年已經割過一塊地'; return NG.takeSites(g, me, p.pact).length ? true : '沒有跟我方相鄰、肯割讓的據點'; }
    if (k === 'med') return p.pact !== 'truce' ? '談停戰才需要' : NG.medCands(me, g).length ? true : '沒有比對方強、又信得過我們的盟友';
    if (k === 'war') { if (!tk) return NG.promCands(me, g).length ? true : '附近沒有對方的敵人'; if (!TK.allied(me, g)) return '要先同盟'; const h = TK.rel(me, g).hc; return h > S().t ? '盟友還在整軍（' + TK.dLeft(h) + ' 日後）' : NG.helpCands(me, g).length ? true : '沒有可以攻打的目標'; }
    return true; };
  /* 最多能放多少 */
  NG.cap = function (p, side, k) { const R = S().F[side === 'give' ? pf() : p.g].res, c = CF(); if (k === 'tri') return side === 'give' ? 5000 : Math.max(200, r100((R.gold || 0) * 0.15)); return side === 'give' ? r100(R[k] || 0) : r100((R[k] || 0) * c.takeMax); };
  const STEP = (k, v) => k === 'tri' ? (v < 2000 ? 200 : 500) : k === 'gold' ? (v < 5000 ? 500 : v < 20000 ? 1000 : 5000) : (v < 10000 ? 1000 : v < 40000 ? 2000 : 10000);
  NG.add = function (p, side, k, id) { const w = NG.why(p, side, k); if (w !== true) return w; if (id && p[side].some(m => m.id === id)) return '已經放上去了'; const m = { k }; if (k === 'gold' || k === 'food' || k === 'tri') m.v = Math.min(NG.cap(p, side, k), k === 'gold' ? 1000 : k === 'food' ? 2000 : 200); else if (k !== 'lord') m.id = id; const o = (p[side === 'give' ? 'fixG' : 'fixT'] || []).find(q => q.k === k && q.id === m.id); if (o) m.fx = o.fx; p[side].push(m); return true; };   /* 拿掉再放回電腦原本開的那一項：照原價 */
  NG.bump = function (p, side, m, d) { const st = STEP(m.k, d < 0 ? m.v - 1 : m.v), lo = m.k === 'tri' ? 200 : 100; m.v = Math.max(lo, Math.min(NG.cap(p, side, m.k), d > 0 ? Math.floor(m.v / st) * st + st : Math.ceil(m.v / st) * st - st)); };
  /* 問對方條件：把最少要的放到「我方給」（先放對方想要的那一種，再補金、糧） */
  NG.ask = function (p) { let lack = -NG.score(p); if (lack <= 0) return '這樣就可以了'; const me = pf(), F = S().F[me], c = CF(), tryAmt = k => { lack = -NG.score(p); if (lack <= 0) return; let m = p.give.find(q => q.k === k); if (!m) { if (NG.why(p, 'give', k) !== true) return; m = { k, v: 0 }; p.give.push(m); } const one = NG.val({ k, v: 1000 }, p) / 1000; m.v = Math.min(NG.cap(p, 'give', k), u100(m.v + lack / one)); if (!m.v) p.give.splice(p.give.indexOf(m), 1); };
    if (p.mode !== 'hire') { if (p.wish === 'item' && NG.why(p, 'give', 'item') === true) { const L = F.items.filter(n => !p.give.some(m => m.id === n)).map(n => [n, NG.val({ k: 'item', id: n }, p)]).sort((a, b) => a[1] - b[1]), b = L.find(q => q[1] >= lack * 0.7 && q[1] <= lack * 2); if (b) p.give.push({ k: 'item', id: b[0] }); }
      if (p.wish === 'site' && !p.give.some(m => m.k === 'site') && NG.why(p, 'give', 'site') === true) { const L = NG.siteCands(me, p.g).filter(id => !S().X[id].city).map(id => [id, NG.val({ k: 'site', id }, p)]).sort((a, b) => a[1] - b[1]), b = L.find(q => q[1] >= lack * 0.7 && q[1] <= lack * 1.6); if (b) p.give.push({ k: 'site', id: b[0] }); }
      if (p.wish === 'food') tryAmt('food'); }
    tryAmt('gold'); if (p.mode !== 'hire') tryAmt('food'); return NG.score(p) >= 0 ? true : '我方現在拿不出對方要的'; };

  /* ---------- 決定 ---------- */
  const canPay = p => { const s = S(), me = pf(), R = s.F[me].res, G2 = p.g && s.F[p.g]; for (const m of p.give) { if ((m.k === 'gold' || m.k === 'food') && (R[m.k] || 0) < m.v) return KN[m.k] + '不足'; if (m.k === 'item' && !s.F[me].items.includes(m.id)) return '「' + m.id + '」已經不在手上'; if (m.k === 'site' && s.X[m.id].o !== me) return M().siteName(m.id) + ' 已經不在手上'; }
    for (const m of p.take) { if ((m.k === 'gold' || m.k === 'food') && (G2.res[m.k] || 0) < m.v) return '對方付不出約定的' + KN[m.k]; if (m.k === 'item' && !G2.items.includes(m.id)) return '對方已經沒有「' + m.id + '」'; if (m.k === 'site' && s.X[m.id].o !== p.g) return M().siteName(m.id) + ' 已經不是對方的'; } return true; };
  NG.commit = function (p) { const me = pf(), s = S(), F = s.F[me], g = p.g, sc = NG.score(p), yes = sc >= 0, ok = canPay(p), DL = TK.DEAL; if (ok !== true) return ok; const r = g && TK.rel(me, g);
    if (p.mode === 'prop' && (s.prop || []).indexOf(p.q) < 0) return '提議已過期';
    if (p.mode !== 'prop') { const e = H(p.L.env); if (!e || (e.busy && !p.trip) || e.arm) return '使者正在忙'; if (F.cmd <= 0) return '命令不足'; F.cmd--; e.busy = 1; if (TK.gainXp) TK.gainXp(p.L.env, (TK.D.N.hero && TK.D.N.hero.xpWork) || 0); }
    if (p.mode === 'hire') { const h = H(p.t), loy = NG.loy(p); h.tried = s.t; if (!yes) { if (TK.wildFail) TK.wildFail(me, p.t); return false; } for (const m of p.give) { if (m.k === 'gold') F.res.gold -= m.v; else if (m.k === 'item') { F.items.splice(F.items.indexOf(m.id), 1); h.it.push(m.id); } }
      h.f = me; if (TK.joinAt) TK.joinAt(me, p.t); h.loy = loy; h.low = 0; if (p.give.some(m => m.k === 'lord')) h.wantLord = 1; TK.hBump(); return true; }
    if (!yes) { if (p.mode === 'prop') s.prop.splice(s.prop.indexOf(p.q), 1); else r.ngT = s.t + 3; r.fr = Math.max(0, r.fr - (p.mode === 'prop' ? 3 : 2)); return false; }
    { const w = p.take.find(m => m.k === 'war'); if (w) { r.hc = s.t + 12; if (!TK.aiAttack(g, w.id, me)) { r.hc = s.t; return '盟友派不出兵'; } } }   /* 先確認盟友真的出得了兵，才交付 */
    if (p.mode === 'prop') { s.prop.splice(s.prop.indexOf(p.q), 1); TK.credAdd(me, g, 4); }
    DL.xfer(me, p.pact === 'sur' ? null : g, p.give); DL.xfer(g, me, p.take); if (p.take.some(m => m.k === 'site')) r.lsT = s.t;
    for (const m of p.give) if (m.k === 'war') (s.PM = s.PM || []).push({ f: g, tgt: m.id, until: s.t + 12 }); else if (m.k === 'med') TK.credAdd(me, m.id, -((D().N.nego || {}).med || { cr: 40 }).cr);
    r.fr = Math.min(100, r.fr + Math.min(10, Math.floor(sc / 500)) + (p.pact === 'ally' ? 5 : 0));
    if (p.pact === 'ally') { r.al = s.t + 108; r.tr = 0; } else if (p.pact === 'truce') r.tr = s.t + 36; else if (p.pact === 'trade') r.pt = 1; else if (p.pact === 'sur') TK.annex(me, g); return true; };
  /* 割讓來的據點守不守得到：跟我方相連的據點數、旁邊有沒有敵人 */
  NG.siteTag = function (id) { const s = S(), me = pf(), r = D().S[id].r, R2 = new Set([r].concat(D().R[r].adj || [])), own = Object.keys(s.X).filter(q => q !== id && s.X[q].o === me && R2.has(D().S[q].r)).length, foe = new Set(Object.keys(s.X).filter(q => q !== id && s.X[q].o && s.X[q].o !== me && R2.has(D().S[q].r) && !(TK.peace && TK.peace(me, s.X[q].o))).map(q => s.X[q].o)).size; return (own ? '相連' : '孤立') + (foe ? '・鄰敵 ' + foe + ' 家' : ''); };

  /* 決定：成交或破局，接結果對話 */
  function decide(p) { const me = pf(), v0 = pts(p), fr = p.g ? TK.rel(me, p.g).fr : 50, r = NG.commit(p); if (r !== true && r !== false) { X.toast(r); return; }   /* 結果做成對話場景 */
    const got = r === true && p.take.filter(m => m.k === 'site' && S().X[m.id] && S().X[m.id].o === me && !TK.teams(S().X[m.id].tr))[0], from = got && TK.linked(me, got.id).filter(q => TK.teams(S().X[q].tr) > 10).sort((a, b) => TK.teams(S().X[b].tr) - TK.teams(S().X[a].tr))[0];   /* 新領地沒有駐軍：簽完就問 */
    const ok = r === true, back = got ? { k: 'confirm', t: M().siteName(got.id) + '　駐軍 0 隊', sub: NG.siteTag(got.id) + (from ? '' : '，沒有相連的據點可以調兵'), yes: from ? '派兵接管' : '知道了', f: () => { U.V.pnl = from ? { k: 'v2xfer', id: got.id, tab: 'in' } : null; }, back: null } : p.mode === 'prop' ? null : p.back, sc = TK.CL && TK.CL.scene;
    /* 結果對話：開場（依友好／野心）→ 我方來意 → 對方答覆（大成功、差一點各有台詞）→ 我方收尾 */
    const big = ok && v0 >= 200, near = !ok && v0 >= 70, am = p.mode === 'hire' && H(p.t) ? H(p.t).amb || 50 : 50, act = p.mode === 'hire' ? 'hire' : p.pact !== 'none' ? p.pact : p.take.some(m => m.k === 'war') ? 'help' : 'deal', an = act === 'help' ? '請求出兵' : act === 'deal' ? '交換' : PT[p.pact];
    const rk = b => ok ? (big ? [b + '_ok3', b + '_ok'] : [b + '_ok']) : (near ? [b + '_ng_near', b + '_ng'] : [b + '_ng']);
    const done = sc && (p.mode === 'hire' ? sc({ f: me, L: p.L.n, R: p.R.n, v: { L: lordL(null) }, pre: [['R', am >= 70 ? ['hire_gr_hi', 'hire_gr'] : am <= 40 ? ['hire_gr_lo', 'hire_gr'] : 'hire_gr'], ['L', 'hire_env']], k: rk('hire'), post: [['L', ok ? 'hire_thx' : 'hire_bye']], back })
      : p.mode === 'prop' ? sc({ f: p.g, L: p.L.n, R: p.R.n, v: { A: an, L: lordL(p.g) }, pre: [['L', ok ? 'prop_yes' : 'prop_no']], k: ok ? 'prop_ok' : 'prop_ng', back })
      : sc({ f: me, L: p.L.n, R: p.R.n, pre: [['R', fr >= 60 ? 'greet_hi' : fr <= 30 ? 'greet_lo' : 'greet_mid'], ['L', act === 'deal' ? ['env_deal', 'env'] : 'env']], v: { A: an, L: lordL(p.g) }, k: rk(act), post: [['L', ok ? 'env_thx' : 'env_bye']], back }));
    if (!done) { X.toast(ok ? (p.mode === 'hire' ? p.t + ' 加入了' : fname(p.g) + '：' + an + '談成了') : (p.mode === 'hire' ? p.t : fname(p.g)) + ' 拒絕了'); U.V.pnl = back; } }

  /* ---------- 畫面：兩側大像對坐、中間卷軸卡、下方墨條是對方的話 ---------- */
  U.ext.nego = function (p) { const CARD = TK.CARD, U2 = TK.U2; if (!(CARD && CARD.pickBox && U2)) return;
    const c = ctx(), W = G.LW, Hh = G.LH, L = G.SAFE.l, Rr = G.SAFE.r, me = pf(), INK = '#2a1c12', SUB = '#6b5640', NAVY = '#1f2f5a', RED = '#a8321f', OK = '#2e7d32', fitS = CARD.fitS, F = (t, x, y, z, col, al, f) => G.txt(t, x, y, z, col, al || 'left', f || G.FONT_S, 900), hire = p.mode === 'hire'; if (X.reg()) U.V.pnlBox = { x: 0, y: 0, w: W, h: Hh };
    if ((p.mode === 'prop' && !(S().prop || []).includes(p.q)) || (p.g && (!S().F[p.g] || !S().F[p.g].alive))) { U.V.pnl = null; return; }
    const st = M().rsty(D().S[S().F[p.g || me].capId || S().F[me].capId].r), bg = M().img('dlg_hall_' + (['no', 'go', 'gr', 'cn'].includes(st) ? st : 'jp'), 'scene');
    c.fillStyle = '#120d08'; c.fillRect(0, 0, W, Hh); if (bg && bg.complete && bg.naturalWidth) { const k = Math.max(W / bg.naturalWidth, Hh / bg.naturalHeight); c.drawImage(bg, (W - bg.naturalWidth * k) / 2, (Hh - bg.naturalHeight * k) / 2, bg.naturalWidth * k, bg.naturalHeight * k); } c.fillStyle = 'rgba(10,6,3,.22)'; c.fillRect(0, 0, W, Hh);
    X.push({ x: 0, y: 0, w: W, h: Hh, t: '_bg', f: () => {} });
    const sco = NG.score(p), yes = sco >= 0, aw = W - L - Rr, cw = hire ? Math.max(328, Math.min(400, aw * 0.43)) : Math.max(430, Math.min(560, aw * 0.575)), cx = L + (aw - cw) / 2, cy = 32, sh = 48, ch = Math.min(420, Hh - sh - cy), mx = cx + cw / 2, ix = cx + 22, iw = cw - 44, vw = cx - L;
    /* 兩側大像：頭露在卡片外側；名字在頭上（窄畫面寫在下方墨條） */
    if (TK.CL.bustFit) { const hb = n => D().HB[n] && D().HB[n].bu, yb = Hh - sh + 6, mxS = yb - 62, ov = hire ? 0 : 26, nmT = (n, q) => { const [t, z] = fitS(n, vw - 34, 15, 10); c.font = `900 ${z * G.FS()}px ${G.FONT_S}`; const w = c.measureText(t).width + 66, x = Math.max(L + w / 2 - 14, Math.min(W - Rr - w / 2 + 14, q.x)), y = Math.max(50, q.y - 14); if (!U2.draw('u2_ink_strip', x - w / 2, y - 16, w, 32)) { c.fillStyle = 'rgba(12,9,7,.8)'; c.fillRect(x - w / 2 + 14, y - 13, w - 28, 26); } F(t, x, y + 0.5, z, '#f6ecd6', 'center'); };
      const qL = TK.CL.bustFit(hb(p.L.n), p.L.n, L * 0.4 - ov, cx - 2 + ov, yb, mxS, false), qR = TK.CL.bustFit(hb(p.R.n), p.R.n, cx + cw + 2 - ov, W - Rr * 0.4 + ov, yb, mxS, true); if (vw >= 96) { nmT(p.L.n, qL); nmT(p.R.n, qR); } }
    /* 上方墨條：我方　會談　對方 */
    { const t = hire ? fname(me) + '　訪才　' + p.t : fname(me) + '　會談　' + fname(p.g); c.font = `900 ${16 * G.FS()}px ${G.FONT_S}`; const w = c.measureText(t).width + 130; if (!U2.draw('u2_ink_strip', mx - w / 2, -5, w, 42)) { c.fillStyle = 'rgba(12,9,7,.8)'; c.fillRect(mx - w / 2, 0, w, 32); } F(t, mx, 15.5, 16, '#f3e8d2', 'center'); }
    /* 下方墨條：對方的話 */
    { const y = Hh - sh, g = c.createLinearGradient(0, y - 14, 0, Hh); g.addColorStop(0, 'rgba(12,9,7,0)'); g.addColorStop(0.35, 'rgba(12,9,7,.75)'); g.addColorStop(1, 'rgba(12,9,7,.92)'); c.fillStyle = g; c.fillRect(0, y - 14, W, sh + 14); U2.draw('u2_ink_talk', L - 60, y - 4, W - L + 120, sh + 8);
      const lab = p.R.n, w0 = aw - 60; c.font = `900 ${15 * G.FS()}px ${G.FONT_S}`; const [t, z] = fitS('「' + line(p) + '」', w0 - 110, 16, 11); c.font = `900 ${z * G.FS()}px ${G.FONT_S}`; const tw = c.measureText(t).width; c.font = `900 ${13 * G.FS()}px ${G.FONT_S}`; const lw = c.measureText(lab).width, x0 = L + (aw - tw - lw - 14) / 2; F(lab, x0, y + sh / 2 + 2, 13, '#e8c25a'); F(t, x0 + lw + 14, y + sh / 2 + 2, z, '#f3e8d2'); }
    if (!U2.draw('u2_card_talk', cx, cy, cw, ch)) K.washi(cx, cy, cw, ch); let y = cy + 25;
    if (p.pk) X.setReg(false);   /* 清單開著：卡片先不能按 */ const live = X.reg();
    /* 第一行：關係、對方想要什麼 */
    if (hire) F('野心 ' + (H(p.t).amb || 50), mx, y, 13, SUB, 'center');
    else { const [a, z] = fitS(TK.relOf(me, p.g).n + '　友好 ' + TK.rel(me, p.g).fr + '　信用 ' + TK.cred(me, p.g), iw * 0.6, 13, 10); F(a, ix + 20, y, z, SUB); F('對方想要　' + (WN[p.wish] || '金錢'), ix + iw - 20, y, 13, NAVY, 'right'); }
    y += 15;
    /* 約定 */
    if (!hire) { const T = ['none', 'truce', 'ally', 'trade'].concat(p.pact === 'sur' || (p.mode === 'dip' && TK.surOk(me, p.g)) ? ['sur'] : []), g = 6, tw = (iw - g * (T.length - 1)) / T.length; T.forEach((k, i) => { const on = p.pact === k, ok = NG.pactOk(p, k), x = ix + i * (tw + g); c.fillStyle = on ? 'rgba(31,47,90,.94)' : ok === true ? 'rgba(255,255,255,.5)' : 'rgba(255,255,255,.2)'; G.rr(x, y, tw, 30, 5); c.fill(); c.strokeStyle = on ? '#c9a45c' : 'rgba(133,79,11,' + (ok === true ? '.5' : '.25') + ')'; c.lineWidth = 1; G.rr(x + .5, y + .5, tw - 1, 29, 5); c.stroke(); F(PN[k], x + tw / 2, y + 15.5, 14, on ? '#f6ecd6' : ok === true ? INK : 'rgba(90,70,50,.42)', 'center'); X.push({ x, y: y - 2, w: tw, h: 34, t: 'pact_' + k, b: 1, wide: 1, f: () => { const r = NG.setPact(p, k); if (r !== true) X.toast(r); } }); }); y += 38; } else y += 4;
    /* 桌上：我方給、對方給 */
    const by = cy + ch - 45, gy = by - 25, sides = hire ? ['give'] : ['give', 'take'], gw = (iw - 12 * (sides.length - 1)) / sides.length, hh = gy - 14 - y, rh = Math.max(28, Math.min(44, (hh - 24) / MAX)), top = y;
    sides.forEach((sd, k) => { const x = ix + k * (gw + 12), tk = sd === 'take', col = tk ? OK : RED, LL = p[sd]; c.fillStyle = 'rgba(255,250,236,.55)'; G.rr(x, top, gw, hh, 6); c.fill(); c.strokeStyle = tk ? 'rgba(46,125,50,.5)' : 'rgba(168,50,31,.5)'; c.lineWidth = 1; G.rr(x + .5, top + .5, gw - 1, hh - 1, 6); c.stroke(); F(tk ? '對方給' : '我方給', x + gw / 2, top + 13, 14, col, 'center');
      if (tk && p.pact === 'sur') { F('領地、部隊、名物', x + gw / 2, top + hh / 2 - 6, 14, INK, 'center'); F('全部歸我方', x + gw / 2, top + hh / 2 + 16, 14, INK, 'center'); return; }
      for (let i = 0; i < MAX; i++) { const yy = top + 23 + i * rh, m = LL[i], my = yy + rh / 2; if (i <= LL.length) U2.draw('u2_row', x + 5, yy + 2, gw - 10, rh - 4);
        if (m) { const xb = x + gw - 27; F(m.k === 'site' && S().X[m.id].city ? '城' : KN[m.k].length > 2 ? (m.k === 'tri' ? '進貢' : m.k === 'med' ? '仲介' : '城主') : KN[m.k], x + 13, my + .5, 14, INK); const lx = x + 13 + 14 * G.FS() * 2 + 6;
          if (m.v !== undefined) { const d = 26, a = lx, b = xb - 4 - d, lo = m.v <= (m.k === 'tri' ? 200 : 100), hi = m.v >= NG.cap(p, sd, m.k); CARD.rbtn(a, my - d / 2, d, '－', () => NG.bump(p, sd, m, -1), lo, 0); CARD.rbtn(b, my - d / 2, d, '＋', () => { if (hi) X.toast(tk ? '對方最多拿得出這些' : KN[m.k] + '不足'); else NG.bump(p, sd, m, 1); }, false, 1); const [t, z] = fitS((m.k === 'tri' ? '每年 ' : '') + num(m.v), b - a - d - 6, 15, 9); F(t, (a + d + b) / 2, my + .5, z, NAVY, 'center', G.FONT); }
          else { const t0 = m.k === 'item' ? m.id : m.k === 'lord' ? '交一座城給他' : m.k === 'med' ? fname(m.id) : (m.k === 'war' ? '攻打 ' : '') + M().siteName(m.id), [t, z] = fitS(t0, xb - 8 - lx, 14, 9); F(t, (lx + xb - 6) / 2, my + .5, z, NAVY, 'center'); }
          if (!U2.draw('u2_btn_close', xb, my - 10, 20, 20)) { c.fillStyle = '#2a3a6a'; c.beginPath(); c.arc(xb + 10, my, 9, 0, 7); c.fill(); } F('×', xb + 10, my + .5, 12, '#f6ecd6', 'center'); X.push({ x: xb - 4, y: yy + 1, w: 30, h: rh - 2, t: 'del_' + sd + '_' + m.k, b: 1, f: () => { LL.splice(LL.indexOf(m), 1); } }); }
        else if (i === LL.length) { F('＋ 加一項', x + gw / 2, my + .5, 13, SUB, 'center'); X.push({ x: x + 5, y: yy + 1, w: gw - 10, h: rh - 2, t: 'add_' + sd, b: 1, wide: 1, f: () => { p.pk = sd; U.V.sc = 0; } }); } } });
    /* 對方意願 */
    { const w = NG.will(p), t = yes ? (hire ? '願意加入　忠誠 ' + NG.loy(p) : '願意答應') : '還差　金 ' + num(lackGold(p)); F(hire ? '意願' : '對方意願', ix + 2, gy, 14, INK); c.font = `900 ${14 * G.FS()}px ${G.FONT_S}`; const x1 = ix + 2 + c.measureText(hire ? '意願' : '對方意願').width + 10, tw = c.measureText(t).width, bw = iw - 4 - (x1 - ix) - tw - 12, bh = 10; F(t, ix + iw - 2, gy, 14, yes ? OK : RED, 'right');
      if (!U2.draw('u2_bar_bg', x1, gy - bh / 2, bw, bh)) { c.fillStyle = 'rgba(60,40,20,.2)'; G.rr(x1, gy - bh / 2, bw, bh, bh / 2); c.fill(); } if (w > 0.02) { c.save(); c.beginPath(); c.rect(x1, gy - bh / 2, bw * (yes ? 1 : Math.min(0.97, w)), bh); c.clip(); c.fillStyle = yes ? '#3f8a45' : '#b8523c'; G.rr(x1 + 1, gy - bh / 2 + 1, bw - 2, bh - 2, bh / 2 - 1); c.fill(); c.restore(); } }
    /* 按鈕 */
    { const g = 8, bw = (iw - g * 2) / 3; CARD.btn(ix, by, bw, 34, p.trip ? '告辭' : '返回', () => { U.V.pnl = p.mode === 'prop' ? { k: 'prop' } : p.back; }, { fs: 15 }); CARD.btn(ix + bw + g, by, bw, 34, hire ? '問他條件' : '問對方條件', () => { const r = NG.ask(p); if (r !== true) X.toast(r); }, { fs: 15, off: yes, why: '這樣就可以了' }); CARD.btn(ix + (bw + g) * 2, by, bw, 34, p.mode === 'prop' ? '答覆' : hire ? '相邀' : '提議', () => decide(p), { main: 1, fs: 15 }); }
    /* 換使者 */
    const E = p.mode === 'prop' || p.trip ? [] : TK.heroesOf(me).filter(n => !H(n).arm && !H(n).busy && !H(n).cap).sort((a, b) => TK.hs(b)[4] - TK.hs(a)[4]); if (E.length > 1) CARD.btn(L + 6, Hh - sh - 38, Math.min(118, vw - 6), 32, '換使者', () => { p.pk = 'h'; U.V.sc = 0; }, { fs: 14 });
    X.setReg(live);
    if (p.pk) { X.setReg(true); const right = p.pk.indexOf('take') === 0, w = Math.min(aw - 20, Math.max(320, Math.min(420, aw * 0.46))), bx = right ? cx + cw - w + 14 : cx - 14, q = p.pk === 'h' ? (E.length ? CARD.heroPk(p, '選擇使者', E, p.L.env, [{ t: '魅力', w: 50 }, { t: '智力', w: 50 }], n => [String(TK.hs(n)[4]), String(TK.hs(n)[2])], n => { p.L = { n, env: n }; p.pk = null; }) : null) : pickQ(p); if (q) CARD.pickBox(q, bx, 30, w, Hh - 38); else p.pk = null; } };
  /* 加一項的清單：先列金錢、糧草、進貢、出兵，再列每一件名物、每一處據點；右邊寫值多少 */
  function pickQ(p) { const CARD = TK.CARD, me = pf(), g = p.g, [sd, sub] = p.pk.split(':'), tk = sd === 'take', hire = p.mode === 'hire', R = S().F[tk ? g : me].res, NO = '#9a8a78', price = m => num(tk ? NG.cost(m, p) : NG.val(m, p)), put = (k, id) => { const r = NG.add(p, sd, k, id); if (r !== true) X.toast(r); else p.pk = null; }, rows = [];
    const T = tk ? '跟對方要什麼' : hire ? '答應給他什麼' : '我方給什麼', col = tk ? '要多少金' : '值多少金';
    if (sub === 'war') { const Q = (tk ? NG.helpCands : NG.promCands)(me, g); return { p, k: p.pk, t: tk ? '請對方攻打哪裡' : '答應攻打哪裡', head: '目標', cols: [{ t: '守軍', w: 60 }, { t: col, w: 74 }], sel: null, onSel: id => put('war', id), rows: Q.map(id => ({ id, n: M().siteName(id), sub: (S().X[id].o ? fname(S().X[id].o) : '野怪') + (S().X[id].city ? '・城' : ''), ict: S().X[id].city ? '城' : '據', v: [TK.teams(S().X[id].tr) + ' 隊', price({ k: 'war', id })] })) }; }
    for (const k of hire ? KIND.hire : KIND[sd]) { const w = NG.why(p, sd, k); if (k === 'med' && w !== true && p.pact !== 'truce') continue;
      if (w !== true) { rows.push({ id: k, n: KN[k], sub: w, ict: { gold: '金', food: '糧', tri: '貢', war: '兵', med: '盟', item: '寶', site: '地', lord: '城' }[k], icc: NO, v: [['—', NO]] }); continue; }
      if (k === 'gold' || k === 'food') rows.push({ id: k, n: KN[k], sub: tk ? '對方最多拿得出 ' + num(NG.cap(p, sd, k)) : '持有 ' + num(R[k] || 0), ic: (x, y, s) => TK.KIT.icon('icon_' + k, x + s / 2, y + s / 2, s - 6), v: [['自訂', NAVY2]] });
      else if (k === 'tri') rows.push({ id: k, n: KN[k], sub: '同盟期間，每年正月', ict: '貢', v: [['自訂', NAVY2]] });
      else if (k === 'war') rows.push({ id: 'war', n: KN[k], sub: tk ? '四個月內出兵' : '四個月內要出兵', ict: '兵', v: [['選目標', NAVY2]] });
      else if (k === 'lord') rows.push({ id: k, n: KN[k], sub: '有空城就任命', ict: '城', v: [price({ k })] });
      else if (k === 'med') for (const id of NG.medCands(me, g)) rows.push({ id: 'med:' + id, n: '請' + fname(id) + '出面', sub: '信用 ' + TK.cred(id, me), ict: '盟', v: [price({ k, id })] });
      else if (k === 'item') for (const id of tk ? NG.takeItems(g, me, p.pact) : [...new Set(S().F[me].items)]) { if (p[sd].some(m => m.id === id)) continue; rows.push({ id: 'item:' + id, n: id, sub: (TK.itOf(id) || {}).r, ic: CARD.itIc ? (x, y, s) => CARD.itIc(id, x, y, s) : null, ict: '寶', v: [price({ k, id })] }); }
      else if (k === 'site') for (const id of tk ? NG.takeSites(g, me, p.pact) : NG.siteCands(me, g)) rows.push({ id: 'site:' + id, n: M().siteName(id), sub: (S().X[id].city ? '分城' : '據點 Lv' + (S().X[id].lv || 1)) + (tk ? '・' + NG.siteTag(id) : ''), ict: S().X[id].city ? '城' : '據', v: [price({ k, id })] }); }
    return { p, k: p.pk, t: T, head: '項目', cols: [{ t: col, w: 84 }], sel: null, rows, onSel: id => { const [k, q] = String(id).split(/:(.*)/); if (k === 'war' && NG.why(p, sd, 'war') === true) { p.pk = sd + ':war'; U.V.sc = 0; return; } put(k, q); } }; }
  const NAVY2 = '#1f2f5a';
})();
}));

/* ■ 433_tk_test
 * 說明    : 分頁：資源、回合、武將、城、軍事、外交、事件、結局。會改存檔的按鈕按一次變「再按一次」，2 秒內再按才執行。
 * 依賴    : 413（TK.UI、U.ext、U.kit）、403–432
 */
G.MOD(3610, '433_tk_test', (function () {
  'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK; (function wait() { if (!TK.UI || !TK.UI.ext || !TK.UI.kit) return G.WAIT(wait, 100); init(); })();
  function init() {
    const U = TK.UI, X = U.kit, S = () => TK.S, pf = () => TK.S.pf, H = n => TK.S.H[n];
    const TABS = ['資源', '時間', '武將', '城', '組合町', '軍事', '外交', '事件', '結局'];
    let conf = null, confT = 0;
    const cap = () => S().F[pf()].capId, capX = () => S().X[cap()], foes = () => Object.keys(S().F).filter(g => g !== pf() && S().F[g].alive !== false && TK.sitesOf(g).length);
    const near = () => { const r0 = TK.D.S[cap()].r; return foes().sort((a, b) => TK.path(r0, TK.D.S[S().F[a].capId].r).length - TK.path(r0, TK.D.S[S().F[b].capId].r).length)[0]; };
    const lvUp = (n, k) => { const h = H(n); for (let i = 0; i < k && h.lv < 50; i++) TK.gainXp(n, (TK.D.N.hero && TK.D.N.hero.xpNeed) || 200); };
    const turns = n => { const t0 = S().t; for (let i = 0; i < n; i++) { const t1 = S().t; TK.endTurn(); if (S().end || S().t === t1) break; } const d = S().t - t0; if (d >= n) { TK.save('auto'); return '過了 ' + d * 10 + ' 天（已自動存檔）'; } const pd = (S().pend || []).length; return '過了 ' + d * 10 + '／' + n * 10 + ' 天' + (pd ? '，有 ' + pd + ' 場待決戰鬥要先處理' : S().end ? '，天下爭霸已結束' : ''); };   /* r3.825：照實際前進的回合數回報 */
    const A = {
      資源: [['五種資源 +10000', () => { const r = S().F[pf()].res; for (const k in r) r[k] += 10000; }], ['名物 +3（隨機）', () => { const own = new Set(S().F[pf()].items), L = TK.D.IT.list.filter(q => !own.has(q.n)); for (let i = 0; i < 3 && L.length; i++) S().F[pf()].items.push(L.splice(Math.floor(Math.random() * L.length), 1)[0].n); }],
        ['合戰道具各 +3', () => { const s = S().F[pf()], WL = (TK.D.N.warItem || {}).list || {}; s.wi = s.wi || {}; for (const k in WL) s.wi[k] = Math.min(9, (s.wi[k] || 0) + 3); }], ['研發點 +500', () => TK.studyAdd(pf(), 500)]],
      時間: [['過 10 天', () => turns(1), 1], ['快轉 100 天', () => turns(10), 1], ['快轉 1 年', () => turns(36), 1], ['跳到下一季', () => turns(9 - S().t % 9), 1]],
      武將: [['我方全員 Lv +10', () => TK.heroesOf(pf()).forEach(n => lvUp(n, 10))], ['我方全員忠誠 100', () => TK.heroesOf(pf()).forEach(n => { H(n).loy = 100; })], ['在野武將全部登用', () => { for (const n in S().H) { const h = S().H[n]; if (!h.f && !h.dead) { h.f = pf(); h.at = cap(); h.loy = 70; } } TK.hBump && TK.hBump(); }, 1],
        ['修練次數重置', () => TK.heroesOf(pf()).forEach(n => { H(n).ts = 0; })], ['解除行動中', () => TK.heroesOf(pf()).forEach(n => { const h = H(n); h.busy = 0; h.learn = 0; })], ['特性領悟（Lv10、30、50）', () => TK.heroesOf(pf()).slice(0, 3).forEach(n => { const h = H(n); if (h.lv < 10) lvUp(n, 10 - h.lv); })]],
      城: [['主城開發全滿', () => { const x = capX(); x.dev.agr = x.dev.com = x.dev.tec = TK.devCap('agr'); x.dev.sec = TK.devCap('sec'); }], ['主城本丸 +1', () => { const x = capX(); x.hm = Math.min(5, (x.hm || 1) + 1); }], ['主城建築全部升到上限', () => { const x = capX(); x.b.forEach(b => { if (b) b.lv = Math.min(TK.D.N.bld[b.k].max, x.hm || 1); }); }],
        ['施工全部完成', () => { const x = capX(); for (let i = 0; i < 12 && TK.qs(x).length; i++) for (const q of TK.workStep(x)) if (TK.JOB) TK.JOB.built(cap(), q); }], ['人口補滿', () => { const x = capX(); x.pop = TK.popCap(x); }], ['治安 20（測試一揆）', () => { capX().dev.sec = 20; }]],
      組合町: [['主城蓋出樂市町', () => mk(['ichi', 'ichi', 'ichi', 'shuku'])], ['主城蓋出穀倉地帶', () => mk(['ta', 'ta', 'ta', 'ta', 'ta', 'souko'])], ['主城蓋出武家町', () => mk(['heiei', 'kojo', 'umaya'])], ['主城蓋出門前町', () => mk(['jinja', 'chaya', 'iyaku'])],
        ['地標全部升到 Lv3', () => { (capX().lm || []).forEach(l => { l.lv = 3; }); }], ['季、年效果立即觸發', () => { const t0 = S().t; for (const t of [0, 18]) { S().t = t; TK.ZONE.tick(); } S().t = t0; }]],
      軍事: [['主城兵力各 +20 隊', () => { const x = capX(); x.tr = x.tr || {}; for (const k in TK.D.N.mil.types) x.tr[k] = (x.tr[k] || 0) + 20; }], ['野戰測試', () => fight('field'), 1], ['新介面：軍備', () => { U.V.pnl = { k: 'v2arms', id: cap(), back: { k: 'tktest', back: { k: 'sys' } } }; }, 1], ['新介面：出征', () => { const g = near(); if (!g) return '沒有敵方'; const t = TK.sitesOf(g).find(id => TK.path(TK.D.S[cap()].r, TK.D.S[id].r)); U.V.pnl = { k: 'v2march', tgt: t, back: null }; }, 1], ['敵軍來襲主城', () => { const g = near(); if (!g) return '沒有敵方'; const gx = S().F[g].capId, x = S().X[gx]; x.tr = x.tr || {}; x.tr.yari = (x.tr.yari || 0) + 12; const hs = TK.heroesOf(g).filter(n => !H(n).busy && !H(n).arm).slice(0, 2); if (!hs.length) return '敵方沒有武將';
        const r = TK.march(g, gx, cap(), hs.map((n, i) => ({ n, k: 'yari', c: 6 })), 'atk', null, 1); return r && typeof r === 'object' ? true : r === true ? true : String(r); }, 1]],
      外交: [['最近的敵方來提停戰', () => prop('truce')], ['最近的敵方來提同盟', () => prop('ally')], ['最近的敵方來提通商', () => prop('trade')], ['與最近的敵方開戰', () => { const g = near(); if (g) TK.onAttack(pf(), g); }], ['友好 +20（全部）', () => foes().forEach(g => { const r = TK.rel(pf(), g); r.fr = Math.min(100, r.fr + 20); })], ['友好 −20（全部）', () => foes().forEach(g => { const r = TK.rel(pf(), g); r.fr = Math.max(0, r.fr - 20); })]],
      事件: [['主城居民事件', () => { const r = TK.CL.testEv(cap()); return r && r.length > 8 ? r : true; }], ['主城浪人來訪', () => TK.CL.testEv(cap(), 'ronin')]],
      結局: [['統一結局', () => { S().end = { k: 'unify', rank: 1, t: S().t, pv: 1 }; U.V.pnl = { k: 'ending' }; }, 1], ['滅亡結局', () => { S().end = { k: 'fall', rank: 0, t: S().t, pv: 1 }; U.V.pnl = { k: 'ending' }; }, 1], ['五十年結局', () => { S().end = { k: '50y', rank: 2, t: S().t, pv: 1 }; U.V.pnl = { k: 'ending' }; }, 1]] };
    function mk(L) { const id = cap(), x = capX(), CG = TK.CG; const put = []; x.hm = Math.max(x.hm || 1, 3);
      for (const k of L) { let t = null; const from = put.slice().reverse();
        for (const f0 of from) { const [i, j] = CG.unkey(f0); for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) if (!t && CG.can(id, i + a, j + b, k) === true) t = CG.key(i + a, j + b); if (t) break; }
        if (!t && !put.length) for (let i = 0; i < CG.NN && !t; i++) for (let j = 0; j < CG.NN && !t; j++) { const d = CG.d(i, j); if (d >= 2 && d <= 5 && CG.can(id, i, j, k) === true && [[1, 0], [0, 1], [-1, 0], [0, -1]].filter(([a, b]) => CG.can(id, i + a, j + b) === true).length >= 3) t = CG.key(i, j); }
        if (!t) return '沒有空格'; const s = TK.freeSlot(x); if (s < 0) return '建築已滿'; x.b[s] = { k, lv: 1, t }; CG.autoRoad(id, t); put.push(t); } return true; }
    function prop(act) { const g = near(); if (!g) return '沒有敵方'; if (act === 'truce') TK.onAttack(g, pf()); const s = S(); (s.prop = s.prop || []).push({ f: g, act, t: s.t, deal: TK.DEAL ? TK.DEAL.offer(g, pf(), act) : null }); return true; }
    function fight(k) { const s = S(), en = near(); if (!en) return '沒有敵方'; const r = TK.D.S[cap()].r, mh = TK.heroesOf(pf()).filter(n => !TK.isLord(n)).slice(0, 2), eh = TK.heroesOf(en).slice(0, 2); if (!mh.length || !eh.length) return '武將不足';
      s.A.push({ id: 9901, f: pf(), tr: { yari: 6, yumi: 4 }, H: mh, u: mh.map((n, i) => ({ n, k: i ? 'yumi' : 'yari', c: i ? 4 : 6 })), path: [r], i: 0 }, { id: 9902, f: en, tr: { yari: 6, yumi: 4 }, H: eh, u: eh.map((n, i) => ({ n, k: i ? 'yumi' : 'yari', c: i ? 4 : 6 })), path: [r], i: 0 });
      U.V.pnl = null; TK.LIVE.fromBattle({ k, A: 9901, B: 9902, r }, () => { s.A = s.A.filter(a => a.id !== 9901 && a.id !== 9902); }); return true; }
    TK.TEST = { A, mk };   /* 自動測試用 */
    U.ext.tktest = function (p) { const f = X.frame('測試', Math.min(620, G.LW - 30), G.LH - 30), x0 = f.x + 14, W = f.w - 28; p.tab = p.tab || 0;
      const tw = Math.min(64, (W + 6) / TABS.length - 6); TABS.forEach((t, i) => X.btn(x0 + i * (tw + 6), f.y + 40, tw, 28, t, () => { p.tab = i; }, { fs: 12, main: p.tab === i }));
      const L = A[TABS[p.tab]] || [], cols = W > 480 ? 3 : 2, bw = (W - (cols - 1) * 8) / cols, bh = Math.round(Math.max(36, 36 * G.FS()));
      L.forEach(([t, fn, risky], i) => { const bx = x0 + (i % cols) * (bw + 8), by = f.y + 80 + Math.floor(i / cols) * (bh + 8), wait = conf === t && G.t - confT < 120;
        X.btn(bx, by, bw, bh, wait ? '再按一次確認' : t, () => { if (risky && !wait) { conf = t; confT = G.t; return; } conf = null; let r; try { r = fn(); } catch (e) { r = '錯誤：' + e.message; } X.toast(typeof r === 'string' ? r : t + ' 完成'); }, { fs: 13, main: !!wait }); }); };
  }
})();
}));
