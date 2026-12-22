/* ==========================================================================
 * 檔案    : js/402_tk_map.js
 * 版本    : r3.826.0  (2026-12-22)　天下爭霸：招式卡與卡面、召喚與隱藏奧義（秘傳試煉）、武將技能分頁、探索用據點自己的地圖與妖怪；電腦後期出兵、買賣；宿場吸引浪人；後期結算與清單畫面加速
 * 舊版    : r3.825.0  (2026-12-21)　天下合戰：拿掉劇情模式介面、城門不變形、補兵輪替修正、雙方援兵、電腦守城與徵兵、戰報細節、調任武將、介面修正
 * 舊版    : r3.818.0  (2026-12-21)　武將差事下回合回報（大成功／一般、出發與回報對話）、建設監工、武將成長與等級特性、修練所、同時施工與建築分類、天下爭霸戰鬥數值；r3.825 siteName 防呆
 * 舊版    : r3.815.0  (2026-12-20)　城防設施（城防頁、點城門、升級修理更換、合戰上場、電腦自動蓋）；談判／登用對話加多；城內事件三效果正式化；城內左側鈕可捲動、城名旗淡出
 * 舊版    : r3.814.0  (2026-12-19)　天下爭霸：區的文化查詢（M.rsty，攻城換圖用）；特色建築繪製 M.feat（城內畫面用）；外交與貿易（417）接入；D 期：戰爭迷霧（暗雲、隱藏占領與敵軍）、行軍／來襲箭頭（沿路線）、來襲警示圖示、斷糧標記、小地圖 M.drawMini；大地圖旗子加寬加長、字往下
 * 舊版    : r3.813.0  (2026-12-19)　新增：天下圖、區域圖繪製與鏡頭
 * 說明    : 天下爭霸——天下圖、區域圖的繪製與鏡頭（拖曳、滾輪／雙指縮放，最小倍率＝鋪滿畫面）。
 *           天下圖：底圖 tenka_world（1792×1024）→ 各區勢力色淡染 → 陸路（細白線）、海路（藍虛線）→ 直式名條＋家紋圓章（家紋圖未到前用勢力色圓章＋勢力首字）。
 *           區域圖：底圖 → 道路圖層 → 據點建築（a/tk/bld 70 張：風格依區域＝日本／中國 17–28／北歐 13／哥德 15／希臘 16；
 *                   類型：城（本丸 1–2／3–4／5 → 1／2／3 級）、港、關口、社寺（單級）、伐木場（木）、礦場（石）、工坊（鐵）、田畑、市集、村莊（據點等級 1–3）；×1.4 顯示）
 *                   → 名條 → 雲層（43%）；出口畫在邊緣（有 click 用指定操作點；同一點多目的地合成一顆，點了再選）。
 *           家紋：a/tk/crest（勢力色圓底＋白紋）；換區時鏡頭對準回程口內側的落點（arrival）。座標全部來自美術交件 Tenka_Index 的 anchors.json。
 *           命中測試：TK.MAP.pickRegion(p)、TK.MAP.pickSite(p)、TK.MAP.pickExit(p)。
 * 依賴    : 00_core（G.ctx、G.txt、G.rr）、401_tk_data、403_tk_turn
 * ========================================================================== */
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
  M.BLDK = 1.4;   // 建築圖示顯示倍率（手機上 Lv1 太小）
  const RSTY = { 13: 'no', 15: 'go', 16: 'gr' }; for (let i = 17; i <= 28; i++) RSTY[i] = 'cn';
  M.rsty = r => RSTY[+r] || 'jp';   /* 區的文化（建築、城牆、防禦設施換圖用） */
  M.bldKey = function (id) { const s = TK.D.S[id], x = TK.S.X[id], st = RSTY[+s.r] || 'jp', lv = M.tier(x), n = s.n;   /* 建築圖：城＞港＞關口＞社寺＞產業＞村莊 */
    if (x.city) return 'bld_castle_' + st + '_' + lv;
    if (s.port) return 'bld_port_' + st + '_' + lv;
    if (s.pass) return 'bld_gate_' + st + '_1';
    if (/社|寺|宮|殿|鳥居|神|廟|祠/.test(n)) return 'bld_temple_' + st + '_1';
    const P = { 木: 'lumber', 石: 'mine', 鐵: 'workshop' }[s.prod]; if (P) return 'bld_' + P + '_common_' + lv;
    if (s.prod === '糧' && /田|畑|稻|阡陌|農|牧/.test(n)) return 'bld_farm_common_' + lv;
    if (s.prod === '金' && /市|商|埠|倉|町|宿/.test(n)) return 'bld_market_common_' + lv;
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
  function arrow(x1, y1, x2, y2, atk) { const c = ctx(), L = Math.hypot(x2 - x1, y2 - y1); if (L < 24) return; const im = M.img(atk ? 'ui_arrow_attack' : 'ui_arrow_march', 'ui');
    if (!(im && im.complete && im.naturalWidth)) { c.save(); c.setLineDash([3, 3]); c.strokeStyle = atk ? 'rgba(232,90,70,.8)' : 'rgba(255,233,168,.6)'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore(); return; }
    const h = Math.min(26, 10 + L * 0.08); c.save(); c.translate(x1, y1); c.rotate(Math.atan2(y2 - y1, x2 - x1)); c.globalAlpha = 0.9; c.drawImage(im, 6, 19, 244, 122, 12, -h / 2, L - 24, h); c.restore(); }
  function mainIsCity(r) { const id = (TK.D.RS[r] || []).find(i => TK.D.S[i].main); return id && TK.S.X[id].city; }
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
  M.armyPos = function (a) { const R = TK.D.R, p0 = R[a.path[a.i]].xy, p1 = R[a.path[Math.min(a.i + 1, a.path.length - 1)]].xy, k = a.i < a.path.length - 1 ? 0.35 : 0;
    return [p0[0] + (p1[0] - p0[0]) * k, p0[1] + (p1[1] - p0[1]) * k + 18]; };
  M.drawArmy = function (a, sx, sy, sel) { const c = ctx(), im = M.armyImg(a.f), s = 40;
    if (sel || a.f === TK.S.pf) { c.strokeStyle = sel ? '#ffe9a8' : 'rgba(255,233,168,.5)'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(sx, sy, 15, 5, 0, 0, 7); c.stroke(); }
    if (im) c.drawImage(im, sx - s / 2, sy - s * 140 / 160, s, s); else { c.fillStyle = fcol(a.f); c.fillRect(sx - 6, sy - 16, 12, 12); }   // 原圖 (80,140) 對準地面
    const n = String(TK.teams(a.tr)); c.font = `900 ${8 * G.FS()}px ${G.FONT}`; const tw = c.measureText(n).width + 8;
    c.fillStyle = 'rgba(10,6,6,.8)'; G.rr(sx - tw / 2, sy + 2, tw, 11, 3); c.fill(); G.txt(n, sx, sy + 7.5, 8, a.mode === 'amb' ? '#9fd2ff' : '#ffe9a8', 'center', G.FONT, 900);
    if (a.ns && a.f === TK.S.pf) { c.fillStyle = 'rgba(160,40,30,.95)'; G.rr(sx - 23, sy - 30, 14, 14, 3); c.fill(); G.txt('斷', sx - 16, sy - 22.5, 9, '#fff', 'center', G.FONT_S, 900); }   /* 斷糧 */
    if (a.help) { c.fillStyle = 'rgba(30,60,120,.9)'; G.rr(sx + 9, sy - 30, 14, 14, 3); c.fill(); G.txt('援', sx + 16, sy - 22.5, 9, '#fff', 'center', G.FONT_S, 900); }   /* 盟友派來的援軍 */
    a._s = [sx, sy]; };
  const vis = a => a.f === TK.S.pf || (TK.allied && TK.allied(TK.S.pf, a.f)) || !TK.seen || TK.seen(TK.armyAt(a));
  M.drawArmiesWorld = function (sel) { for (const a of TK.S.A) { if (!vis(a)) continue; const [x, y] = M.armyPos(a), [sx, sy] = M.toS(x, y), mine = a.f === TK.S.pf;
      if (a.tgt && (mine || TK.S.X[a.tgt].o === TK.S.pf)) { let px = sx, py = sy - 10; for (let k = a.i + 1; k < a.path.length; k++) { const t = TK.D.R[a.path[k]].xy, [tx, ty] = M.toS(t[0], t[1]); arrow(px, py, tx, ty - 10, !mine); px = tx; py = ty - 10; } }   /* 沿路線一段一段畫 */
      M.drawArmy(a, sx, sy, a.id === sel); } };
  M.drawArmiesRegion = function (r, sel) { const L = TK.S.A.filter(a => TK.armyAt(a) === r && vis(a)); L.forEach((a, i) => { const s = a.tgt && TK.D.S[a.tgt].r === r ? TK.D.S[a.tgt].xy : TK.D.R[r].xy && [896, 512], [sx, sy] = M.toS(s[0] - 60 - i * 40, s[1] + 40); M.drawArmy(a, sx, sy, a.id === sel); }); };
  M.pickArmy = function (p) { for (const a of TK.S.A) if (a._s && Math.hypot(p.x - a._s[0], p.y - a._s[1] + 14) < 18) return a.id; return null; };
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
    if (R.ferry) { line(R.ferry.a, R.ferry.b, [6, 5], 'rgba(255,255,255,.8)', 1.5); const [mx, my] = M.toS((R.ferry.a[0] + R.ferry.b[0]) / 2, (R.ferry.a[1] + R.ferry.b[1]) / 2); G.txt('渡船 ' + (R.ferry.t || 1) + ' 回合', mx, my - 8, 9, '#fff', 'center'); }
    for (const id of D.RS[r]) { const s = D.S[id], x = TK.S.X[id], [sx, sy] = M.toS(s.xy[0], s.xy[1]), sz = x.city ? 24 : 18;
      const key = M.bldKey(id), tier = /gate|temple/.test(key) ? 2 : M.tier(x), im = M.img(key, 'bld');   // 社寺、關口單級，顯示用 2 級大小
      const dw = [72, 90, 108][tier - 1] * z * M.BLDK;
      if (im) { c.drawImage(im, sx - dw * 0.5, sy - dw * 196 / 256, dw, dw); }   // 原圖 (128,196) 對準地基中心
      else { c.fillStyle = x.city ? '#5a4a3a' : PCOL[s.prod]; G.rr(sx - sz / 2, sy - sz / 2, sz, sz, 4); c.fill(); }
      const bx = sx + 13, by = sy + 4;   // 等級＋產物小牌
      if (TK.KIT && TK.KIT.fix('ui_badge', bx - 1, by - 8, 28, 17)) { c.fillStyle = PCOL[s.prod]; c.fillRect(bx + 0.8, by - 6.2, 3.4, 13.4); } else { c.fillStyle = 'rgba(16,10,10,.8)'; G.rr(bx - 1, by - 7, 26, 13, 3); c.fill(); c.fillStyle = PCOL[s.prod]; c.fillRect(bx - 1, by - 7, 3, 13); }
      G.txt((x.city ? '城' : s.prod) + (x.city ? x.hm : x.lv), bx + 15, by + 0.5, 9, '#2a1a0c', 'center', G.FONT, 900);
      if (x.q) { c.fillStyle = '#ffb040'; c.beginPath(); c.arc(sx - 14, sy - 10, 3.5, 0, 7); c.fill(); }
      const rb = TK.EXP && TK.EXP.rb(id); if (rb) { const k = 1 + 0.08 * Math.sin(performance.now() / 200), rr = 10 * k; c.fillStyle = rb.k === 'yokai' ? 'rgba(110,40,150,.92)' : 'rgba(150,50,30,.92)'; c.beginPath(); c.arc(sx + 16, sy - 28, rr, 0, 7); c.fill(); c.strokeStyle = '#f0d896'; c.lineWidth = 1.5; c.stroke(); G.txt(rb.k === 'yokai' ? '妖' : '賊', sx + 16, sy - 27.5, 11, '#fff', 'center', G.FONT_S, 900); }   /* 422：作亂 */
      const nm = M.siteName(id); c.font = `700 ${11 * G.FS()}px ${G.FONT}`; const tw = c.measureText(nm).width + 14, ny = sy + 17;
      c.fillStyle = 'rgba(16,10,10,.82)'; G.rr(sx - tw / 2, ny - 9, tw, 18, 3); c.fill(); c.fillStyle = TK.seen && !TK.seen(r) && x.o !== TK.S.pf ? '#6a6870' : fcol(x.o); c.fillRect(sx - tw / 2, ny - 9, 4, 18);
      if (id === selS) { c.strokeStyle = '#ffe9a8'; c.lineWidth = 1.5; G.rr(sx - tw / 2, ny - 9, tw, 18, 3); c.stroke(); }
      G.txt(nm, sx + 2, ny, 11, '#f6ecd6', 'center'); }
    const cl = M.img('clouds'); if (cl) { c.save(); c.globalAlpha = .43; c.drawImage(cl, x0, y0, W * z, H * z); c.restore(); }
    if (TK.seen && !TK.seen(r)) { c.fillStyle = 'rgba(16,14,22,.42)'; c.fillRect(0, 0, G.LW, G.LH); }   /* 迷霧區：整區壓暗 */
    if (TK.threats) for (const a of TK.threats()) if (D.S[a.tgt].r === r) { const [sx, sy] = M.toS(D.S[a.tgt].xy[0], D.S[a.tgt].xy[1]); warnIcon(sx, sy - 52 * z); }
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
  M.pickSite = function (r, p) { let best = null, bd = 22; for (const id of TK.D.RS[r]) { const s = TK.D.S[id], [sx, sy] = M.toS(s.xy[0], s.xy[1]), d = Math.hypot(p.x - sx, p.y - sy - 6); if (d < bd) { bd = d; best = id; } } return best; };
  M.pickExit = function (r, p) { for (const g of M.exitGroups(r)) { const b = g._b; if (b && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) return g.map(e => e.to); } return null; };   // 回傳目的地清單
})();
