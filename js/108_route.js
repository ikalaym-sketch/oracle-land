/* ==========================================================================
 * 神諭之地 重製版 — 108_route.js
 * Version : r3.827.0  (2026-12-22)　選章頁可以走水路（渡船）
 * 舊版    : r3.817.0  (2026-12-20)　天下爭霸戰鬥改用本傳引擎：攻城守城、探索試煉、出征武將全上場、自動作戰、倒下重整、野戰限時
 * 舊版    : r3.798.0  (2026-12-18)　行旅繪圖地圖多時改成捲動（縮圖不再縮小）；天下爭霸的仗（430 TK.LIVE.on）時的判斷
 * 舊版    : r3.791.0  (2026-12-17)　旅行：野怪在場也能用，只擋頭目戰、任務波次、城戰／防守戰、劇情中
 * 舊版    : r3.745.0  (2026-12-14)　百鬼夜行・龍篇第一批：百鬼夜行（第一章村子）、行列精英三種、新妖怪 12 種、腐化外觀、海邊平原（防守戰、據點、八咫烏）、圖鑑與稱號
 * 舊版    : r3.743.0  (2026-12-14)　道場／劍豪：人物身高以主角為基準統一、對話去章節字眼、敵方劍豪登錄圖鑑、劍豪圖鑑補故事與原型、任務頁列出道場任務／稽古掛札／劍豪傳聞、玄武館加入據點
 * 舊版    : r3.669.0  (2026-12-11)　時雨教學：第一次到兩岸城（舊存檔下次進城或第一次找他）自我介紹、傳送，並說明右上小地圖（分頁看任務、再點收起、鏡頭遠近、點小圖開行旅繪圖・還在畫）；說明時小地圖外框閃金光；守家改名防衛；時雨自稱改「我」；頭上標籤傳送役改渡口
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
  const M = G.MENU, HUB = G.HUB, ctx = G.ctx, C = G.C; if (!M || !HUB) return;
  const NUM = ['', '壱', '弐', '参', '肆', '伍', '陸', '漆', '捌', '玖', '拾', '拾壱', '拾弐'];
  const PAPER = '#e8dcc2', PAPER2 = '#d6c7a6', INK = '#2a1d16', INK2 = '#5b4636', SHU = '#b8322a', GOLD = C.gold;
  const nm = id => ((G.D.scenes[id] || {}).name || '').replace(/^探索・/, '');
  const RT = G.ROUTE = { sel: 1, th: {}, open(boat) { RT.boat = boat ? 1 : 0; RT.sel = HUB.cur ? Math.min(12, HUB.cur()) : 1; if (!HUB.open(RT.sel)) RT.sel = 1; M.route = 1; M.scroll.inkroute = Math.max(0, (RT.sel - 3) * 36); M.show(); } };
  /* 對話開頭是城南告示牌 → 改開本畫面 */
  const ds0 = G.DLG.start.bind(G.DLG); G.DLG.start = function (list, done) { const L = list && list[0];
    if (L && typeof L.text === 'string' && L.text.indexOf('（告示牌上畫著城南街道') === 0) { RT.open(); return; } return ds0(list, done); };
  const close0 = M.close.bind(M); M.close = function () { M.route = 0; close0(); };
  /* 縮圖：載入一次、縮小後保存 */
  function thumb(id) { const T = RT.th; if (T[id] !== undefined) return T[id]; T[id] = null;
    const mk = img => { const c = document.createElement('canvas'); c.width = 320; c.height = 150; const g = c.getContext('2d'), s = Math.max(320 / img.width, 150 / img.height);
      g.drawImage(img, (320 - img.width * s) / 2, (150 - img.height * s) * 0.4, img.width * s, img.height * s); T[id] = c; };
    if (G.IMG[id]) { mk(G.IMG[id]); return T[id]; }
    const base = (G.EXPLORE && G.EXPLORE.EX[id] && G.EXPLORE.EX[id].b) || id, tryL = ['a/m/' + base + '.webp', 'a/' + base + '.webp'];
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
  const SHORT = { hub_city: '兩岸城', T_kawagishi: '河岸町', T_yukimi: '雪見社跡' };   /* r3.505.0：縮圖下的短名（「潮綾兩岸城」與「…・河岸町」截字後一樣） */
  const HUBL = ['hub_shrine', 'hub_mountain', 'hub_city', 'T_kawagishi', 'T_dojo', 'T_dojo_yard', 'W_R01_01', 'T_ashihomura', 'W_R05_05', 'T_akebi', 'T_yokai', 'T_yukimi', 'T_hk_coast'];   /* r3.745.0：海邊平原（百鬼夜行） */   /* r3.743.0：玄武館本館／庭院 */   /* r3.505.0：河岸町、雪見社跡（走過一次才能前往） */
  const free = () => !!(F() && F().atlas);
  const isHub = id => { const d = G.D.scenes[id] || {}; return HUBL.includes(id) || !!(d.safe || d.town); };
  const isSafe = id => isHub(id) && !(G.ROAMIDS && G.ROAMIDS.has(id));   /* r3.482.0：外傳會出怪的野外不標安全區（仍可直接前往） */
  const listOf = c => (c === 0 ? HUBL : HUB.ids(c)).filter(id => G.D.scenes[id]);
  const canGo = (id, c) => seen()[id] && id !== G.SC.id && (free() || isHub(id) || (c > 0 && HUB.firstOf(c) === id));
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
    const c2 = document.createElement('canvas'); c2.width = W; c2.height = Hh; c2.getContext('2d').drawImage(img, 0, y0 * sx, img.width, (y1 - y0) * sx, 0, 0, W, Hh); MM.cv = c2; MM.y0 = y0; MM.y1 = y1; }
  const show = () => !(G.TK && G.TK.LIVE && G.TK.LIVE.on) && G.mode === 'play' && !G.MENU.open && (!G.DLG.active() || G.SHGTUT) && !(G.STORY && G.STORY.cut) && G.SC.def && !G.SC.trans && !HUB.card;
  MM.show = show; MM.draw = (x, y, w, h) => { try { return mini(x, y, w, h); } catch (e) { console.warn('mmap', e); } };   // r3.168.0：給右上面板畫
  const udM = G.UI.draw; G.UI.draw = function () { MM.box = null; if (show() && !G.HUD2) try { mini(); } catch (e) { console.warn('mmap', e); } udM.apply(this, arguments); };
  function mini(rx, ry, rw, rh) { const B = G.UI.B, d = G.SC.def; if (!B || !B.menu) return; if (MM.id !== G.SC.id || MM.src !== G.SC.img || !MM.cv) { if (MM.id !== G.SC.id || MM.src !== G.SC.img || G.t % 30 === 0) build(G.SC.id); if (!MM.cv) return; }   /* r3.827.0：同一張地圖換日夜底圖也重做縮圖 */
    const emb = rx !== undefined, w = emb ? rw : 150, h = emb ? Math.min(rh, rw * MM.cv.height / MM.cv.width) : MM.cv.height / 2, x = emb ? rx : B.menu.x + B.menu.w - w, y = emb ? ry + (rh - h) / 2 : B.menu.y + B.menu.h + 22, X = v => x + w * v / d.w, Y = v => y + h * Math.max(0, Math.min(1, (v - MM.y0) / (MM.y1 - MM.y0)));
    if (!emb) { ctx.fillStyle = 'rgba(12,8,10,.78)'; G.rr(x - 4, y - 18, w + 8, h + 22, 7); ctx.fill(); ctx.strokeStyle = 'rgba(227,194,122,.55)'; ctx.lineWidth = 1; G.rr(x - 3.5, y - 17.5, w + 7, h + 21, 7); ctx.stroke();
    G.txt(nm(G.SC.id), x, y - 9, 10, GOLD, 'left', G.FONT_S, 900); } ctx.globalAlpha = 0.9; ctx.drawImage(MM.cv, x, y, w, h); ctx.globalAlpha = 1;
    const v = G.SC.view(), cx = G.SC.cam.x; ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1; ctx.strokeRect(Math.max(x, X(cx - v.vw / 2)) + .5, y + .5, Math.min(w, X(cx + v.vw / 2) - Math.max(x, X(cx - v.vw / 2))) - 1, h - 1);
    for (const p of d.portals || []) { const es = MM.exitSt(p); if (!es) continue; const px = p.line ? p.line[0][0] : p.rect ? p.rect[0] : p.x; if (px === undefined) continue; const L2 = px < d.w / 2, ax = L2 ? x + 3 : x + w - 3, ay = p.line ? Y((p.line[0][1] + p.line[1][1]) / 2) : y + h / 2;
      if (es === 2) { const lx = L2 ? x + 7 : x + w - 7; ctx.fillStyle = 'rgba(24,21,18,.92)'; ctx.beginPath(); ctx.arc(lx, ay, 6.5, 0, 6.283); ctx.fill(); ctx.strokeStyle = '#D8D0C0'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(lx, ay - 1.4, 2, Math.PI, 0); ctx.stroke(); ctx.fillStyle = '#D8D0C0'; ctx.fillRect(lx - 3, ay - 1.2, 6, 4.4); continue; }   /* 上鎖：灰鎖 */
      ctx.fillStyle = '#8fd38f'; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax + (L2 ? 6 : -6), ay - 4); ctx.lineTo(ax + (L2 ? 6 : -6), ay + 4); ctx.fill(); }
    for (const e of G.E) { if (e.st === 'dead' || e.hp <= 0 || e.x < 0 || e.x > d.w) continue; const r = e.elite || e.boss ? 3.2 : 2.2; ctx.fillStyle = '#e8584a'; ctx.beginPath(); ctx.arc(X(e.x), Y(e.y), r, 0, 6.283); ctx.fill(); }
    const tg = G.STORY.target && G.STORY.target(); if (tg && tg.x >= 0 && tg.x <= d.w) { const tx = X(tg.x), ty = Y(tg.y); ctx.fillStyle = '#f3d98a'; ctx.beginPath(); ctx.moveTo(tx, ty - 5); ctx.lineTo(tx + 4, ty); ctx.lineTo(tx, ty + 5); ctx.lineTo(tx - 4, ty); ctx.fill(); }
    const hx = X(G.H.x), hy = Y(G.H.y); ctx.fillStyle = '#7ec8ff'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(hx, hy, 3.4, 0, 6.283); ctx.fill(); ctx.stroke();
    MM.box = emb ? { x, y, w, h } : { x: x - 4, y: y - 18, w: w + 8, h: h + 22 }; return h; }
  /* ---------- 時雨的委託：完成後解鎖「走過的地方都能去」 ---------- */
  const Q = G.QST, say = (who, text) => ({ who, text });
  if (Q && Q.add) Q.add({ id: 'side_atlas', ch: 2, after: 'c2_after', title: '行旅繪圖', desc: '傳送役時雨想畫一份各地的行旅繪圖。', reward: { exp: 160, gold: 150 },
    giver: { map: 'hub_city', at: 'center', dx: 120, u: 'n_t_human_clerk', name: '時雨', pid: 'shigure', lines: [say('shigure', '蒼真大人，各地的路越來越亂，連驛馬都常走錯。'), say('shigure', '我想畫一份行旅繪圖，把走過的路都記下來。'), say('shigure', '能幫我到兩個地方立測量樁嗎？畫好之後，您走過的地方都能直接送您過去。')] },
    steps: [{ t: 'look', map: 'W_R01_04', at: 'center', label: '立測量樁', text: '到竹海舊社立測量樁', lines: [say('soma', '（把時雨給的測量樁插進土裡，記下四周的地形。）')] },
      { t: 'look', map: 'W_R02_01', at: 'center', label: '立測量樁', text: '到共岸河堤立測量樁', lines: [say('soma', '（河堤的風很大，測量樁插深一點才站得穩。）')] },
      { t: 'talk', map: 'hub_city', at: 'center', dx: 120, u: 'n_t_human_clerk', name: '時雨', pid: 'shigure', text: '把記錄交給時雨', lines: [say('shigure', '辛苦了！有了這兩根樁，整張繪圖就對得起來了。'), say('shigure', '以後點右上的小地圖，就能打開行旅繪圖。走過的地方，都能直接前往。')] }],
    done() { F().atlas = 1; G.SAVE.markDirty(); G.UI.banner('行旅繪圖', '走過的地方都能直接前往'); } });
})();
