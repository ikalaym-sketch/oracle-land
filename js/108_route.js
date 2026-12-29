/* ==========================================================================
 * 神諭之地 重製版 — 108_route.js
 * Version : r3.866.0  (2026-12-29)　五段一直跑的地圖（第7章追長壁姬、第10章逃往神社、外傳黑松林、終章地宮崩塌、龍的體內）、14張分層地圖縮圖修正
 * 舊版    : r3.865.0  (2026-12-29)　第11章逃出黃泉（一直跑的地圖、由右往左）、兩岸城夜間／戰火／戰場／重建與後山夜間改成地面＋物件分層、沒有居民的地圖對話泡泡修正
 * 舊版    : r3.863.0  (2026-12-29)　六武器秘傳／奧義／技的特效與運鏡重做；14 張地圖改成分層（遠近縮放、建築不變形）；神社內殿與收容版同步
 * 舊版    : r3.861.0  (2026-12-29)　新鏡頭用到全部地圖（第 2～12 章、探索、任務、副本、外傳、守護之龍、終章；城鎮用等比例縮小）；橋的前排欄杆會遮住人、不能站在欄杆上；地面斜線不再有鋸齒、地圖兩端不再有對稱花紋；59 張地圖改名
 * 舊版    : r3.860.0  (2026-12-29)　第 1 章新鏡頭（遠近自然縮放，走路、劇情、頭目戰同一套）；78 張地圖改好懂的名字，台詞、任務、天下爭霸據點一起改；章末由小雪帶你一起回神社、直接接後山封印檢查；披肩、古錢當場說
 * 舊版    : r3.858.0  (2026-12-28)　第 11 章照新順序（分藥、送亡魂、小雪失蹤、後山遺物、下黃泉）；漲潮重做、避潮台用得到；奪回兩岸城改 8 波；潮汐祭重做；同一張圖一次只打一件；說話與打鬥的人原地交接、同一人不再站兩個；普攻漏傷害補回；轉生後外傳不再直接開
 * 變更    : r3.66.0 新增。兩岸城城南告示牌改成「街道路程圖」畫面（原本是對話選項＋◆／✓ 符號、每頁 5 個）：
 *           ・左：12 章直式木札（可捲動），左側圓印寫章數，右側蓋章表示狀態——朱印「進行中」、墨印「平定」、未開放＝暗木札「未踏」。
 *           ・右：和紙面板——該章地圖縮圖、敵人等級、主線／支線進度、目前任務地點、兩個探索區（可直接出發）。
 *           ・下：主按鈕「出發・地圖名」（右上「離開」）。走進城南範圍時照舊自動開啟。
 *           ・效能：縮圖第一次選到該章時才載入，縮成 320×150 小圖後丟掉原圖（不常駐整張地圖）；清單只在畫面開著時畫。
 * 依賴    : 65_maps（城南觸發→對話開頭「（告示牌上畫著城南街道…」改由本畫面接手）、52_hub（open／done／cur／firstOf／travel／chName）、
 *           98_explore（EXPLORE.EX）、53_quest（Q.L）、08_menu（M.ui）。
 * ========================================================================== */
'use strict';
(function () {
  const M = G.MENU, HUB = G.HUB, ctx = G.ctx; if (!M || !HUB) return;
  const nm = id => ((G.D.scenes[id] || {}).name || '').replace(/^探索・/, '');
  const RT = G.ROUTE = { sel: 1, th: {}, open(boat) { RT.boat = boat ? 1 : 0; RT.sel = HUB.cur ? Math.min(12, HUB.cur()) : 1; if (!HUB.open(RT.sel)) RT.sel = 1; M.route = 1; M.scroll.inkroute = Math.max(0, (RT.sel - 3) * 36); M.show(); } };
  /* 對話開頭是城南告示牌 → 改開本畫面 */
  const ds0 = G.DLG.start.bind(G.DLG); G.DLG.start = function (list, done) { const L = list && list[0];
    if (L && typeof L.text === 'string' && L.text.indexOf('（告示牌上畫著城南街道') === 0) { RT.open(); return; } return ds0(list, done); };
  const close0 = M.close.bind(M); M.close = function () { M.route = 0; close0(); };
  /* 縮圖：載入一次、縮小後保存 */
  /* r3.831.0：這些地圖最上面有一段是補的天空（鏡頭看不到），縮圖從這個高度開始取 */
  const SKY = { Q_kyoto_day: 228, Q_kyoto_night: 226, W_R03_03: 178, W_R03_06: 106, W_R03_07: 64, W_R04_02: 154, W_R04_04: 104, W_R04_06: 206, W_R05_01: 162, W_R05_02: 170, W_R05_04: 156, W_R05_05: 236, W_R05_07: 62, W_R06_01: 166, W_R06_03: 218, W_R06_04: 130, W_R06_05: 144, W_R06_06: 152, W_R07_01: 194, W_R07_03: 194, W_R07_04: 196, W_R07_05: 216, W_R07_07: 220, W_R08_01: 182, W_R08_03: 182, W_R08_04: 184, W_R08_05: 166, W_R09_01: 148, W_R09_03: 150, W_R09_05: 154, W_R09_07: 206, W_R10_01: 60, W_R10_04: 106, W_R10_06B: 122, W_R12_01: 160, W_R12_02: 114, W_R12_02B: 102, W_R12_03: 176, W_R12_07: 172 };
  function thumb(id0) { const T = RT.th, base = (G.EXPLORE && G.EXPLORE.EX[id0] && G.EXPLORE.EX[id0].b) || id0, lk = G.OCC && G.OCC.key ? G.OCC.key(base) : '', id = lk ? '=' + lk : id0; if (T[id] !== undefined) return T[id]; T[id] = null;
    const mk = img => { const c = document.createElement('canvas'); c.width = 320; c.height = 150; const g = c.getContext('2d'), s = Math.max(320 / img.width, 150 / img.height), sk = (SKY[base] || 0) * img.height / 941;
      if (sk) { const h = Math.min(img.height - sk, img.width * 150 / 320), w = h * 320 / 150; g.imageSmoothingQuality = 'high'; g.drawImage(img, (img.width - w) / 2, sk, w, h, 0, 0, 320, 150); T[id] = c; return; }
      g.drawImage(img, (320 - img.width * s) / 2, (150 - img.height * s) * 0.4, img.width * s, img.height * s); T[id] = c; };
    if (lk) { G.OCC.flat(base).then(mk, () => { T[id] = false; }); return null; }   /* 分層地圖：記憶體裡那張只有地面，要跟房子、樹合起來 */
    if (G.IMG[id]) { mk(G.IMG[id]); return T[id]; }
    const tryL = ['a/m/' + base + '.webp', 'a/' + base + '.webp'];
    const go = k => { if (k >= tryL.length) { T[id] = false; return; } const i = new Image(); i.onload = () => mk(i); i.onerror = () => go(k + 1); (G.PACK ? G.PACK.src(tryL[k]) : Promise.resolve(tryL[k])).then(s => { i.src = s; }, () => go(k + 1)); };
    go(0); return null; }
  const exOf = c => { const EX = (G.EXPLORE && G.EXPLORE.EX) || {}; return Object.keys(EX).filter(k => EX[k].c === c && G.D.scenes[k]).sort(); };
  function stat(c) { const Q = G.QST, qs = G.SAVE.data.qs || {}, L = Q ? Q.L.filter(q => q.ch === c) : [], mn = L.filter(q => q.main), sd = L.filter(q => !q.main), dn = q => !!(qs[q.id] && qs[q.id].done);
    const spots = []; for (const q of L) { const s = qs[q.id]; if (!s || s.done) continue; const st = q.steps[s.s]; if (st && st.map && G.D.scenes[st.map]) { const n = nm(st.map); if (n && !spots.includes(n)) spots.push(n); } }
    return { m: mn.filter(dn).length, mt: mn.length, s: sd.filter(dn).length, st: sd.length, spots }; }
  function seal(x, y, r, txt, col, fill) { ctx.save(); ctx.translate(x, y); ctx.rotate(-0.12); ctx.globalAlpha = 0.92;
    if (fill) { ctx.fillStyle = col; G.rr(-r, -r * 0.62, r * 2, r * 1.24, 4); ctx.fill(); }
    ctx.strokeStyle = col; ctx.lineWidth = 1.6; G.rr(-r + 2, -r * 0.62 + 2, r * 2 - 4, r * 1.24 - 4, 3); ctx.stroke(); ctx.globalAlpha = 1; ctx.restore();
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.12); G.txt(txt, 0, 1, 11, fill ? '#fbeee0' : col, 'center', G.FONT_S, 900); ctx.restore(); }
  RT.thumb = thumb; RT.seal = seal;   /* r3.668.0：給和風驛站（23 G.WAFU）共用 */
  function go(to, c, text) { const L = G.EV && G.EV.bossLock && G.EV.bossLock(); if (L) return G.UI.toast(L); M.close(); HUB.travel(c, text, [], to); }
  /* r3.827.0：畫面改水墨（447 IP.route／IP.atlas）；這裡只留資料與動作 */
  const draw0 = M.draw; M.draw = function () { if (!M.route) return draw0.apply(this, arguments); G.INKP.frame(M.route === 2 ? G.INKP.atlas : G.INKP.route); };
  /* ======================================================================
   * r3.153.0：行旅繪圖（點右上小地圖打開）＋右上小地圖
   * ・左：據點＋12 章木札；右：和紙面板＝該章走過的地圖縮圖（照路線蛇形排列、虛線相連）＋下方資訊與「前往」。
   * ・前往規則：完成時雨的委託前＝據點、安全區、各章第一張；完成後＝走過的地圖都能去。頭目戰、任務波次、城戰／防守戰、劇情中不能用（r3.791.0 起一般野怪在場可用）。
   * ・小地圖：進圖時把地圖縮成一張小圖（只做一次），每格只畫幾個點。
   * ====================================================================== */
  const F = () => G.SAVE.data.flags, seen = () => G.SAVE.data.seen || (G.SAVE.data.seen = {});
  const SHORT = { hub_city: '兩岸城', T_kawagishi: '河岸町', T_yukimi: '雪見舊神社' };   /* r3.505.0：縮圖下的短名（「兩岸城」與「…・河岸町」截字後一樣） */
  const HUBL = ['hub_shrine', 'hub_mountain', 'hub_city', 'T_kawagishi', 'T_dojo', 'T_dojo_yard', 'W_R01_01', 'T_higashimura', 'T_ashihomura', 'W_R05_05', 'T_akebi', 'T_yokai', 'T_yukimi', 'T_hk_coast'];   /* r3.745.0：海邊平原（百鬼夜行） */   /* r3.743.0：玄武館本館／庭院 */   /* r3.505.0：河岸町、雪見舊神社（走過一次才能前往） */
  const free = () => !!(F() && F().atlas);
  const isHub = id => { const d = G.D.scenes[id] || {}; return HUBL.includes(id) || !!(d.safe || d.town); };
  const isSafe = id => isHub(id) && !(G.ROAMIDS && G.ROAMIDS.has(id));   /* r3.482.0：外傳會出怪的野外不標安全區（仍可直接前往） */
  const listOf = c => (c === 0 ? HUBL : HUB.ids(c)).filter(id => G.D.scenes[id]);
  const canGo = (id, c) => seen()[id] && id !== G.SC.id && !(HUB.locked && HUB.locked(id)) && (free() || isHub(id) || (c > 0 && HUB.firstOf(c) === id));
  /* r3.791.0：一般野怪、精英在場也能旅行；只擋頭目戰、任務波次、城戰／防守戰、劇情對話中 */
  function busy() { const L = G.EV && G.EV.bossLock && G.EV.bossLock(); if (L) return L; if (G.E.some(e => e.boss && e.st !== 'dead' && e.hp > 0)) return '頭目戰中，無法移動';
    if (G.QWAVE && G.QWAVE.on) return '妖怪還沒退散，先把牠們打完吧'; if (G.HW && (G.HW.fight || G.HW.sc || (G.HW.w7 && G.HW.w7.on))) return (G.HW.fight && G.HW.fight.title ? G.HW.fight.title : '城戰') + '中，無法移動';
    if ((G.STORY && G.STORY.cut) || (G.DLG && G.DLG.active()) || (G.HUB && G.HUB.card)) return '劇情進行中，無法移動'; return ''; }
  G.TRAVEL_BUSY = busy;
  function qOf(id) { const Q = G.QST, qs = G.SAVE.data.qs || {}; if (!Q) return null; for (const q of Q.L) { const s = qs[q.id]; if (!s || s.done) continue; const st = q.steps[s.s]; if (st && st.map === id) return q; } return null; }
  RT.atlas = function (c) { RT.tab = ''; const here = G.SC.id, hc = HUB.chOf(here); RT.ac = c !== undefined ? c : (isHub(here) && !hc ? 0 : hc || 0); RT.pick = here; M.route = 2; M.scroll.inkatl = Math.max(0, (RT.ac - 2) * 36); M.show(); };
  function goAtlas(id) { const b = busy(); if (b) return G.UI.toast(b); M.close(); HUB.travel(0, '你們循著行旅繪圖，往「' + nm(id) + '」去……', [], id); }
  RT.X = { nm, stat, exOf, go, seen, SHORT, free, isHub, isSafe, listOf, canGo, qOf, goAtlas };
  /* ---------- 右上小地圖 ---------- */
  const MM = G.MMAP = { box: null, id: null, cv: null };
  /* r3.827.0：出口狀態只在這裡判斷（小地圖箭頭與右上出口文字共用）：0 不顯示、1 可通行、2 上鎖 */
  MM.exitSt = p => !p || !p.to || !G.D.scenes[p.to] || p.hide || p.hidden ? 0 : G.SC.lock && G.SC.lock[p.id] ? 2 : 1;
  function build(id) { const img = G.SC.img, d = G.SC.def; MM.id = id; MM.src = img; MM.cv = null; if (!img || !img.width || !d) return;
    const y0 = Math.max(0, G.SC.y0 - 60), y1 = Math.min(d.h, G.SC.y1 + 20), sx = img.width / d.w, W = 300, Hh = Math.round(Math.max(56, Math.min(110, W * (y1 - y0) / d.w)));
    const c2 = document.createElement('canvas'); c2.width = W; c2.height = Hh; const g2 = c2.getContext('2d'); if (d.loop) { const k = img.width / d.loop.w, n = d.w / d.loop.w; for (let i = 0; i < n; i++) g2.drawImage(img, 0, y0 * k, img.width, (y1 - y0) * k, W * i / n, 0, W / n + 0.5, Hh); } else g2.drawImage(img, 0, y0 * sx, img.width, (y1 - y0) * sx, 0, 0, W, Hh); if (G.OCC && G.OCC.paint) { g2.setTransform(W / d.w, 0, 0, Hh / (y1 - y0), 0, -y0 * Hh / (y1 - y0)); G.OCC.paint(g2, id); g2.setTransform(1, 0, 0, 1, 0, 0); } MM.cv = c2; MM.y0 = y0; MM.y1 = y1; }
  const show = () => !(G.TK && G.TK.LIVE && G.TK.LIVE.on) && G.mode === 'play' && !G.MENU.open && (!G.DLG.active() || G.SHGTUT) && !(G.STORY && G.STORY.cut) && G.SC.def && !G.SC.trans && !HUB.card;
  MM.show = show; MM.draw = (x, y, w, h) => { try { return mini(x, y, w, h); } catch (e) { console.warn('mmap', e); } };   // r3.168.0：給右上面板畫
  const udM = G.UI.draw; G.UI.draw = function () { MM.box = null; udM.apply(this, arguments); };
  function mini(rx, ry, rw, rh) { const B = G.UI.B, d = G.SC.def; if (!B || !B.menu) return; if (MM.id !== G.SC.id || MM.src !== G.SC.img || !MM.cv) { if (MM.id !== G.SC.id || MM.src !== G.SC.img || G.t % 30 === 0) build(G.SC.id); if (!MM.cv) return; }   /* r3.827.0：同一張地圖換日夜底圖也重做縮圖 */
    const w = rw, h = Math.min(rh, rw * MM.cv.height / MM.cv.width), x = rx, y = ry + (rh - h) / 2, X = v => x + w * v / d.w, Y = v => y + h * Math.max(0, Math.min(1, (v - MM.y0) / (MM.y1 - MM.y0)));
    ctx.globalAlpha = 0.9; ctx.drawImage(MM.cv, x, y, w, h); ctx.globalAlpha = 1;
    const v = G.SC.view(), cx = G.SC.cam.x; ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1; ctx.strokeRect(Math.max(x, X(cx - v.vw / 2)) + .5, y + .5, Math.min(w, X(cx + v.vw / 2) - Math.max(x, X(cx - v.vw / 2))) - 1, h - 1);
    for (const p of d.portals || []) { const es = MM.exitSt(p); if (!es) continue; const px = p.line ? p.line[0][0] : p.rect ? p.rect[0] : p.x; if (px === undefined) continue; const L2 = px < d.w / 2, ax = L2 ? x + 3 : x + w - 3, ay = p.line ? Y((p.line[0][1] + p.line[1][1]) / 2) : y + h / 2;
      if (es === 2) { const lx = L2 ? x + 7 : x + w - 7; ctx.fillStyle = 'rgba(24,21,18,.92)'; ctx.beginPath(); ctx.arc(lx, ay, 6.5, 0, 6.283); ctx.fill(); ctx.strokeStyle = '#D8D0C0'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(lx, ay - 1.4, 2, Math.PI, 0); ctx.stroke(); ctx.fillStyle = '#D8D0C0'; ctx.fillRect(lx - 3, ay - 1.2, 6, 4.4); continue; }   /* 上鎖：灰鎖 */
      ctx.fillStyle = '#8fd38f'; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax + (L2 ? 6 : -6), ay - 4); ctx.lineTo(ax + (L2 ? 6 : -6), ay + 4); ctx.fill(); }
    for (const e of G.E) { if (e.st === 'dead' || e.hp <= 0 || e.x < 0 || e.x > d.w) continue; const r = e.elite || e.boss ? 3.2 : 2.2; ctx.fillStyle = '#e8584a'; ctx.beginPath(); ctx.arc(X(e.x), Y(e.y), r, 0, 6.283); ctx.fill(); }
    const tg = G.STORY.target && G.STORY.target(); if (tg && tg.x >= 0 && tg.x <= d.w) { const tx = X(tg.x), ty = Y(tg.y); ctx.fillStyle = '#f3d98a'; ctx.beginPath(); ctx.moveTo(tx, ty - 5); ctx.lineTo(tx + 4, ty); ctx.lineTo(tx, ty + 5); ctx.lineTo(tx - 4, ty); ctx.fill(); }
    const hx = X(G.H.x), hy = Y(G.H.y); ctx.fillStyle = '#7ec8ff'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(hx, hy, 3.4, 0, 6.283); ctx.fill(); ctx.stroke();
    MM.box = { x, y, w, h }; return h; }
  /* ---------- 時雨的委託：完成後解鎖「走過的地方都能去」 ---------- */
  const Q = G.QST, say = (who, text) => ({ who, text });
  if (Q && Q.add) Q.add({ id: 'side_atlas', ch: 2, after: 'c2_after', title: '行旅繪圖', desc: '傳送役時雨想畫一份各地的行旅繪圖。', reward: { exp: 160, gold: 150 },
    giver: { map: 'hub_city', at: 'center', dx: 120, u: 'n_t_human_clerk', name: '時雨', pid: 'shigure', lines: [say('shigure', '蒼真大人，各地的路越來越亂，連驛馬都常走錯。'), say('shigure', '我想畫一份行旅繪圖，把走過的路都記下來。'), say('shigure', '能幫我到兩個地方立測量樁嗎？畫好之後，您走過的地方都能直接送您過去。')] },
    steps: [{ t: 'look', map: 'W_R01_04', at: 'center', label: '立測量樁', text: '到竹林舊社立測量樁', lines: [say('soma', '（把時雨給的測量樁插進土裡，記下四周的地形。）')] },
      { t: 'look', map: 'W_R02_01', at: 'center', label: '立測量樁', text: '到共岸河堤立測量樁', lines: [say('soma', '（河堤的風很大，測量樁插深一點才站得穩。）')] },
      { t: 'talk', map: 'hub_city', at: 'center', dx: 120, u: 'n_t_human_clerk', name: '時雨', pid: 'shigure', text: '把記錄交給時雨', lines: [say('shigure', '辛苦了！有了這兩根樁，整張繪圖就對得起來了。'), say('shigure', '以後點右上的小地圖，就能打開行旅繪圖。走過的地方，都能直接前往。')] }],
    done() { F().atlas = 1; G.SAVE.markDirty(); G.UI.banner('行旅繪圖', '走過的地方都能直接前往'); } });
})();
