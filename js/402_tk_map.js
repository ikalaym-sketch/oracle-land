/* ==========================================================================
 * 檔案    : js/402_tk_map.js
 * 版本    : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.826.0  (2026-12-22)　天下爭霸：招式卡與卡面、召喚與隱藏奧義（秘傳試煉）、武將技能分頁、探索用據點自己的地圖與妖怪；電腦後期出兵、買賣；宿場吸引浪人；後期結算與清單畫面加速
 * 舊版    : r3.825.0  (2026-12-21)　天下合戰：拿掉劇情模式介面、城門不變形、補兵輪替修正、雙方援兵、電腦守城與徵兵、戰報細節、調任武將、介面修正
 * 舊版    : r3.818.0  (2026-12-21)　武將差事下回合回報（大成功／一般、出發與回報對話）、建設監工、武將成長與等級特性、修練所、同時施工與建築分類、天下爭霸戰鬥數值；r3.825 siteName 防呆
 * 舊版    : r3.815.0  (2026-12-20)　城防設施（城防頁、點城門、升級修理更換、合戰上場、電腦自動蓋）；談判／登用對話加多；城內事件三效果正式化；城內左側鈕可捲動、城名旗淡出
 * 舊版    : r3.814.0  (2026-12-19)　天下爭霸：區的文化查詢（M.rsty，攻城換圖用）；特色建築繪製 M.feat（城內畫面用）；外交與貿易（417）接入；D 期：戰爭迷霧（暗雲、隱藏占領與敵軍）、行軍／來襲箭頭（沿路線）、來襲警示圖示、斷糧標記、小地圖 M.drawMini；大地圖旗子加寬加長、字往下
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
  const EVI = { ronin: 'visitor', rchal: 'visitor', rtea: 'visitor', rband: 'visitor', rgrudge: 'visitor', rblade: 'visitor', rbroker: 'visitor', scholar: 'visitor', doctor: 'visitor', missionary: 'visitor', master: 'visitor', caravan: 'trade_cart', escort: 'cart_raid', seized: 'cart_raid', bandit: 'bandit_camp', yokai: 'yokai_den', refugee: 'refugee_boat', pirates: 'pirate_boat', smuggle: 'pirate_boat', foxfire: 'fox_lights', foxwed: 'fox_lights', ghostmkt: 'ghost_market', tomb: 'old_tomb', oldblade: 'old_tomb', meteor: 'fallen_star', lost: 'lost_child' }, ARM = { trade_cart: 1, refugee_boat: 1, pirate_boat: 1 };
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
