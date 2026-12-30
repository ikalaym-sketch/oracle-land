/* ==========================================================================
 * 神諭之地 重製版 — 56_camera.js
 * Version : r3.873.0  (2026-12-30)　打怪卡頓修正：大圖背景解碼、分段上傳，腳底陰影不再重讀原圖，精英金邊改顯示卡染色；草木、布簾的動拿掉，只留水面；介面字型放進遊戲
 * 舊版    : r3.871.0  (2026-12-30)　全地圖日夜補齊、水草布會動、夜燈、自己畫的人物補影子、52 位居民新圖
 * 舊版    : r3.869.0  (2026-12-30)　打烊的店收掉名牌；屋前燈光不再忽然變暗；一個人一道影子、光從背景照過來；說話與大招換焦點；霧有前後
 * 舊版    : r3.867.0  (2026-12-30)　人物站位、名牌與對話修正；21 位居民換新圖（頭身比例修正，阿紺、平八的娘、阿鈴、阿春、權太、小太郎、小六改用自己的圖，小六加半身像）；神木大小；外傳隊友台詞；測試頁新增立體模型感開關（預設關）
 * 舊版    : r3.865.0  (2026-12-29)　第11章逃出黃泉（一直跑的地圖、由右往左）、兩岸城夜間／戰火／戰場／重建與後山夜間改成地面＋物件分層、沒有居民的地圖對話泡泡修正
 * 舊版    : r3.864.0  (2026-12-29)　分層地圖的房子釘在著地線（不再漂移）、只有主角被擋住才透明；荒廢的拜殿不再站人；小雪不掛名牌；掉落物名牌不再上下跳；刪掉沒用到的舊圖
 * 變更    : r3.17.0 新增。鏡頭三項優化：
 *           A. 依地圖調預設距離：城鎮／神社（hub_、T_）自動拉近 18%；「遠／中／近」仍可手動切換（在各地圖基準上再調）。
 *           B. 情境自動鏡頭：對話時拉近成特寫（−20%）；戰鬥時依附近敵人分布自動拉遠把敵人框進畫面（最多 +30%），
 *              戰鬥結束後慢慢拉回；過場不自動變焦。
 *           C. 鏡頭前導：移動時鏡頭往前看（走 10%／跑 18% 畫面寬），平順跟隨；對話時鏡頭略下移，主角落在對話框上方。
 * 說明    : 只改 SC.zoom／SC.camTarget／SC.snapCam，並在 SC.step 每格平滑一次（不在 zoom() 內計算，避免每格重算多次）。
 * 依賴    : 02_scene（G.SC）、00_core（G.ZOOMS、G.LW、G.LH）。
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC, H = G.H, TOWN = 0.82, TALK = 0.8, FIGHT_MAX = 1.3;
  const st = { vis: 0, lead: 0, leadY: 0 };
  const mapK = () => SC.def && SC.def.visK ? SC.def.visK : SC.id === 'hub_city' ? 0.68 : /^(hub_|T_)/.test(SC.id || '') ? TOWN : 1;   /* 地圖資料的 visK：這張圖固定看遠一點（一直跑的地圖）；leadX：主角站在畫面偏左，前方多看一段 */   /* r3.220.0：兩岸城人物縮小後，鏡頭再拉近一點 */
  /* r3.206.0：鏡頭微調（設定 › 畫面 ›「鏡頭微調」五段）：在遠／中／近之上再乘一個倍率，−2＝再拉遠 20%… +2＝再拉近 20% */
  const ZK = [1.2, 1.1, 1, 0.9, 0.8]; G.ZOOMK = () => { const v = G.SAVE.data.zk; return ZK[v === undefined ? 2 : Math.max(0, Math.min(4, v))]; };
  /* ---------- 遠近鏡頭 ----------
   * 地面照「離主角多遠」一排一排縮放：往前走，後面的房子跟著變小變遠；往後走就慢慢變大。主角自己的大小幾乎不變。
   *   第 y 排的縮放 s＝1÷(1＋k(Hy−y))，畫面高度 Y＝hs−m(Hy−y)÷(1＋k(Hy−y))；Hy＝主角那一排（由鏡頭位置換算），hs＝它在畫面上的高度。
   *   w＝開啟程度（0＝原本的平面鏡頭）。這張圖有 persp 就從進圖第一格到離開都是 1：劇情、頭目戰也一樣，中途切換會像「平面突然變立體」。
   *   人、怪、物件用 row()＝換成「那一排的普通鏡頭」去畫；地上的圖、預警圈、特效用 layer() 在畫圖那一刻換算。 */
  const P3 = SC.P3 = { w: 0, low: 0.29, rz: 0, K: 1 / 350, SQ: 0.8, sq: 0.8, VIS: [442, 340, 265] };
  /* 哪些地圖用哪一種：1＝側面看的圖（上面是立起來的背景、下面是地面）；2＝整張都是地面、遠的等比例縮小不壓扁（會讓畫在地圖上的房子變形，目前沒有地圖使用）；0＝平面。
   *   一般大小（高 941）的圖和兩張小圖（暴風海礁岩、冥界之門）都是 1，下面這張表另外指定；3000 寬的攻寨、合戰維持平面。地圖資料寫了 persp 的照地圖資料 */
  const PTOWN = {};   /* 要維持平面的地圖寫在這裡（代號: 0）。城鎮、村子已經拆成地面＋物件（48_occlude LAY），照遠近畫；兩岸城的夜間／戰火／重建、後山的夜間還沒拆，用的是一整張圖，自動維持平面 */
  /* 不是分層地圖、但要自己的遠近設定（室內：人比較大、地板比較短，用緩一點的） */
  const PSET = P3.PSET = { Q_yomi_run: { yt: 560, yb: 850, k: 350, sq: 0.8 }, hub_shrine_inner: { yt: 462, yb: 900, k: 1400, sq: 0.95 } };
  P3.mode = () => { const d = SC.def; if (!d) return 0; if (G.OCC && G.OCC.LAY && G.OCC.LAY[SC.id]) return G.OCC.on(SC.id) ? 1 : 0; const t = P3.TOWN[SC.id]; return t !== undefined ? t : d.persp !== undefined ? d.persp : SC.id === 'G15' || SC.id === 'G16' || Math.abs(d.h - 941) < 4 && d.w > 1600 && d.w < 1700 ? 1 : 0; }; P3.TOWN = PTOWN;
  const p3on = () => !!(P3.mode() && !G.SAVE.data.flatcam && !(G.KASSEN && G.KASSEN.c));
  const setMode = () => { P3.iso = P3.mode() === 2; const l = PSET[SC.id] || G.OCC && G.OCC.LAY && G.OCC.on(SC.id); P3.K = P3.iso ? 1 / 620 : 1 / (l ? l.k : 350); P3.sq = l ? l.sq : P3.SQ; };   /* 分層地圖有自己的遠近設定 */
  /* 主角那一排放在畫面多低：平常 0.29、說話時 0.1（不被對話框蓋住）、看向指定地點或秘傳演出時 0（那一點放正中央） */
  const lowT = () => (G.CINE && G.CINE.on) || (G.CAMFOCUS && G.t < G.CAMFOCUS.until) || (G.CAMLOOK && !G.CAMLOOK.dl) || (H.act && H.act.mvx && H.act.mvx.hd) ? 0 : G.DLG && G.DLG.active() ? 0.1 : 0.29;
  const baseVis = () => { const v = G.ZOOMS[G.ZI()].vis; return (P3.w > 0 ? v + (Math.max(v, P3.VIS[G.ZI()]) - v) * P3.w : v) * mapK() * G.ZOOMK(); };
  /* 目標可視高度：基準 × 情境係數 */
  function targetVis() { const b = baseVis();
    if (G.CAMZOOM && G.t < G.CAMZOOM.until && H.act && H.act.mvx && H.act.mvx.hiden) return b * G.CAMZOOM.k;   /* r3.179.0：個別秘傳指定鏡頭距離 */
    if (H.act && H.act.mvx && H.act.mvx.hd) return b * 1.22;   /* r3.177.0：秘傳時鏡頭拉遠，演出放得下 */
    if (G.CAMLOOK) return b * (G.CAMLOOK.z || 1.3);   /* r3.798.0：CAMLOOK.z＝要拉多遠（劇情鏡頭放不下全部人物時再拉遠） */   // r3.56.0：看向指定點（封印石）時拉遠，人和石頭都入鏡
    if (G.STORY && G.STORY.cut) return b;
    if (G.DLG && G.DLG.active()) return b * TALK;
    const s = SC.depth(H.y), R = G.HERO_H * s * 6, L = (G.E || []).filter(e => e.st !== 'dead' && !(e.delay > 0) && Math.hypot(e.x - H.x, (e.y - H.y) * 1.4) < R);
    if (!L.length) return b;
    let x0 = H.x, x1 = H.x, y0 = H.y - G.HERO_H * s, y1 = H.y; for (const e of L) { x0 = Math.min(x0, e.x); x1 = Math.max(x1, e.x); y0 = Math.min(y0, e.y - G.HERO_H * s); y1 = Math.max(y1, e.y); }
    const need = Math.max((y1 - y0) * 1.35, (x1 - x0) * 1.25 * G.LH / G.LW);
    return Math.min(b * FIGHT_MAX, Math.max(b, need)); }
  /* 秘傳、奧義的演出鏡頭（r3.863.0）：從現在的位置用 n 格移過去，先快後慢；n＝0 直接切。演出期間鏡頭照這裡走，不再慢慢追；招式結束自動交還。用法見 77_moves MV2.mx.cam／punch */
  const CN = G.CINE = { on: 0, p: 0, to(f, z, n, T) { const c = SC.cam || { x: H.x, y: H.y }; CN.x0 = c.x; CN.y0 = c.y; CN.v0 = st.vis || baseVis(); CN.f = f; CN.z = G.TK && G.TK.LIVE && G.TK.LIVE.on ? Math.max(1, z) : z; /* 天下爭霸好幾位武將一起打：只拉遠，不貼近一個人 */ CN.n = n; CN.T = T || 60; CN.t = 0; CN.on = 1; CN.a = H.act; } };
  function cineStep() { if (!CN.on) { CN.p *= 0.75; return; } if (++CN.t > CN.T || !H.act || H.act !== CN.a || G.mode !== 'play') { CN.on = 0; return; }
    const q = CN.n > 0 ? Math.min(1, CN.t / CN.n) : 1, e = 1 - Math.pow(1 - q, 3), P = CN.f(), d = SC.def, v = CN.v0 + (baseVis() * CN.z - CN.v0) * e; st.vis = v * (1 - CN.p); CN.p *= 0.78;
    const vw = SC.view().vw, L = P3.w > 0.002 ? P3.lim() : null, vh = SC.view().vh; let x = CN.x0 + (P[0] - CN.x0) * e, y = CN.y0 + (P[1] - CN.y0) * e;
    x = vw >= d.w ? d.w / 2 : Math.max(vw / 2, Math.min(d.w - vw / 2, x)); y = L ? Math.max(L[0], Math.min(L[1], y)) : vh >= d.h ? d.h / 2 : Math.max(vh / 2, Math.min(d.h - vh / 2, y)); SC.cam.x = x; SC.cam.y = y; }
  SC.zoom = function () { if (P3.rz) return P3.rz; const v = st.vis || baseVis(); return G.LH / (P3.w > 0.002 && P3.vmax && SC.def ? Math.min(v, P3.vmax()) : v); };
  const ct0 = SC.camTarget.bind(SC);
  /* 遠近鏡頭的中心最高、最低能到哪 */
  P3.lim = function (ob) { const Z = SC.zoom(), vh = G.LH / Z, lo = P3.hyMin(Z) - P3.low * vh; if (ob === undefined) ob = G.DLG && G.DLG.active() ? vh * 0.16 : 0; return [lo, Math.max(lo, P3.hyMax(Z, ob) - P3.low * vh)]; };
  SC.camTarget = function () { const { vw, vh } = SC.view(), d = SC.def; if (!d) return ct0();
    let F = G.CAMFOCUS && G.t < G.CAMFOCUS.until && G.mode === 'play' ? G.CAMFOCUS : null;   /* r3.173.0：演出鏡頭（秘傳） */
    if (!F && G.mode === 'play' && H.act && H.act.mvx && H.act.mvx.hd) {   /* r3.176.0：各武器秘傳通用演出鏡頭——對準主角與附近敵人群的中間，有人被挑飛就往上帶 */
      const k = G.HERO_H * SC.depth(H.y); let n = 0, sx = 0, sy = 0, up = 0; for (const e of G.E || []) { if (e.st === 'dead' || e.delay > 0 || Math.hypot(e.x - H.x, (e.y - H.y) * 1.5) > 6 * k) continue; n++; sx += e.x; sy += e.y; up = Math.max(up, e.lz || 0); }
      if (n) { const fx = H.x * 0.4 + sx / n * 0.6, fy = H.y * 0.4 + sy / n * 0.6 - 0.45 * k - Math.min(1.2 * k, up * 0.6); st.fx = st.fx === undefined ? fx : st.fx + (fx - st.fx) * 0.08; st.fy = st.fy === undefined ? fy : st.fy + (fy - st.fy) * 0.08; F = { x: st.fx, y: st.fy }; } } else if (!F) { st.fx = st.fy = undefined; }
    const x = F ? F.x : H.x + (st.lead + (d.leadX || 0)) * vw, y = F ? F.y : H.y - 40 * (1 - P3.w) - P3.low * P3.w * vh + st.leadY * (1 - P3.w * 0.6) * vh;
    const ob = G.DLG && G.DLG.active() ? vh * 0.16 : 0;   /* r3.800.0：對話時鏡頭可往地圖下緣外多走一點（會被對話框蓋住），站在地圖最下面的人才不會躲在對話框後面 */
    if (P3.w > 0.002) { const L = P3.lim(ob); return { x: vw >= d.w ? d.w / 2 : Math.max(vw / 2, Math.min(d.w - vw / 2, x)), y: Math.max(L[0], Math.min(L[1], y)) }; }   /* 遠近鏡頭：最下面、最上面都不露出圖外 */
    return { x: vw >= d.w ? d.w / 2 : Math.max(vw / 2, Math.min(d.w - vw / 2, x)), y: vh >= d.h ? d.h / 2 + ob : Math.max(vh / 2, Math.min(d.h - vh / 2 + ob, y)) }; };
  const sn0 = SC.snapCam.bind(SC);
  SC.snapCam = function () { setMode(); P3.w = p3on() ? 1 : 0; P3.low = lowT(); st.vis = targetVis(); st.lead = 0; st.leadY = 0; sn0(); };
  const sp0 = SC.step.bind(SC);
  SC.step = function () { if (SC.def) {
      { const on = p3on() ? 1 : 0; setMode(); P3.w += (on - P3.w) * 0.05; if (Math.abs(on - P3.w) < 0.004) P3.w = on; P3.low += (lowT() - P3.low) * (CN.on ? 0.25 : 0.05); }
      const tv = targetVis(); st.vis = st.vis ? st.vis + (tv - st.vis) * (G.CAMZOOM && G.t < G.CAMZOOM.until ? 0.13 : tv > st.vis ? 0.04 : 0.025) : tv;   // 拉遠快一點、拉回慢一點
      const moving = H.st === 'walk' && !(G.DLG && G.DLG.active()) && !(G.STORY && G.STORY.cut), ux = moving ? (H.ux !== undefined ? H.ux : H.face) : 0, uy = moving ? (H.uy || 0) : 0, k = H.run ? 0.18 : 0.1;
      const talk = G.DLG && G.DLG.active() ? 0.14 : 0;   // 對話時鏡頭下移，讓主角落在對話框上方
      st.lead += (ux * k - st.lead) * 0.035; st.leadY += (uy * k * 0.5 + talk - st.leadY) * 0.035; }
    sp0(); if (SC.def) cineStep();
    if (SC.def && P3.w > 0.5 && SC.cam) { const L = P3.lim(); SC.cam.y = Math.max(L[0], Math.min(L[1], SC.cam.y)); } };   /* 鏡頭是慢慢移過去的，途中也不能露出圖外 */
  G.CAM = st;
  /* ---------- 遠近鏡頭的換算與繪製 ---------- */
  { const ctx = G.ctx, own = Object.prototype.hasOwnProperty; let B = null, sX = 0, sY = 0, lay = null, dpr = 1;
    P3.m = Z => Z * (1 - (1 - P3.sq) * P3.w);
    P3.hy = () => SC.cam.y + P3.low * SC.view().vh;
    /* 牆腳線 P3.yt 以上是立起來的背景：整塊同一個縮放，站在那裡的人和物件也跟背景黏在一起 */
    /* 主角站到牆腳線裡面（後緣是斜的圖）時，從牆腳線開始算，主角不會被放大 */
    /* 前排線 botOf() 以下（最前面的欄杆、橋墩、屋頂、樹叢）也是立起來的：同一個縮放，不會跟著地面斜（r3.862.0）。FRONT＝欄杆比可走範圍高的圖，指定從欄杆頂開始 */
    P3.FRONT = { W_R01_03: 574, Q_gojo_bridge_duel: 551 };
    const cl = y => { const t = P3.yt || 0; return P3.iso ? Math.max(y, t) : Math.min(Math.max(y, t), Math.max(t, botOf())); }, den = y => Math.max(0.18, 1 + P3.K * P3.w * (cl(P3.Hy) - cl(y)));
    P3.s = y => 1 / den(y);
    P3.Y = y => { const g = cl(y), h = cl(P3.Hy), n = den(g); return P3.hs - (P3.iso ? P3.Z * Math.log(n) / (P3.K * P3.w) : P3.mm * (h - g) / n) - (g - y) * P3.Z / n + (h - P3.Hy) * P3.Z; };
    /* 鏡頭最高能到哪：再上去，圖的最上緣就會露出來 */
    let HM = { k: '' }; P3.hyMin = Z => { const k = SC.id + '|' + Z.toFixed(3) + '|' + P3.low.toFixed(3) + '|' + P3.w.toFixed(3) + '|' + P3.K; if (HM.k === k) return HM.v; const sv = [P3.Z, P3.mm, P3.Hy, P3.hs, P3.yt]; P3.Z = Z; P3.mm = P3.m(Z); P3.hs = (0.5 + P3.low) * G.LH; P3.yt = topOf(); let a = 0, b = SC.def.h; P3.Hy = a; if (P3.Y(0) > 0) { for (let i = 0; i < 18; i++) { const c = (a + b) / 2; P3.Hy = c; if (P3.Y(0) > 0) a = c; else b = c; } P3.Hy = b; if (P3.Y(0) > 0.5 || P3.Y(SC.def.h) < G.LH - 0.5) { a = 0; b = SC.def.h; for (let i = 0; i < 18; i++) { const c = (a + b) / 2; P3.Hy = c; if (P3.Y(SC.def.h) > G.LH) a = c; else b = c; } b = a; } /* 圖比畫面矮、上下不能都貼齊時：下緣貼齊畫面（原本會整張圖被推到上面，下面露出一大片黑） */ } else b = 0; [P3.Z, P3.mm, P3.Hy, P3.hs, P3.yt] = sv; HM = { k, v: b }; return b; };
    /* 鏡頭最低能到哪：再下去，圖的最下緣（說話時可以多 ob）就會露出來 */
    let XM = { k: '' }; P3.hyMax = (Z, ob) => { const k = SC.id + '|' + Z.toFixed(3) + '|' + P3.low.toFixed(3) + '|' + P3.w.toFixed(3) + '|' + P3.K + '|' + Math.round(ob || 0); if (XM.k === k) return XM.v; const sv = [P3.Z, P3.mm, P3.Hy, P3.hs, P3.yt], H9 = SC.def.h + (ob || 0); P3.Z = Z; P3.mm = P3.m(Z); P3.hs = (0.5 + P3.low) * G.LH; P3.yt = topOf(); let a = 0, b = H9; for (let i = 0; i < 18; i++) { const c = (a + b) / 2; P3.Hy = c; if (P3.Y(H9) >= G.LH) a = c; else b = c; } [P3.Z, P3.mm, P3.Hy, P3.hs, P3.yt] = sv; XM = { k, v: a }; return a; };
    /* 鏡頭最遠能拉到哪（r3.861.0）：再遠，整張圖的高度就填不滿畫面，上下會露出黑邊（秘傳拉遠鏡頭時）。先把圖的下緣貼齊畫面下緣，看上緣還在不在畫面外 */
    let VM = { k: '' }; P3.vmax = () => { const k = SC.id + '|' + SC.def.h + '|' + P3.low.toFixed(3) + '|' + P3.w.toFixed(2) + '|' + P3.K + '|' + P3.iso + '|' + G.LH + '|' + G.LW; if (VM.k === k) return VM.v; const sv = [P3.Z, P3.mm, P3.Hy, P3.hs, P3.yt], H9 = SC.def.h; P3.hs = (0.5 + P3.low) * G.LH; P3.yt = topOf();
      const ok = v => { P3.Z = G.LH / v; P3.mm = P3.m(P3.Z); let a = 0, b = H9; for (let i = 0; i < 18; i++) { const c = (a + b) / 2; P3.Hy = c; if (P3.Y(H9) > G.LH) a = c; else b = c; } P3.Hy = a; if (P3.Y(0) > -4) return false; if (!P3.iso) { P3.Hy = Math.min(a, botOf()); if (P3.Y(0) > -4) return false; } return true; };   /* 留 4 點餘裕；主角站到前排線那裡，遠景縮得最小、上緣最容易露出來，也要看 */
      let a = 60, b = H9 * 3; for (let i = 0; i < 18; i++) { const c = (a + b) / 2; if (ok(c)) a = c; else b = c; }   /* 從最近開始找：玩家自己把鏡頭調到最遠時，本來的距離就已經超過（迎賓大廳下面一大片黑就是這樣來的） */ [P3.Z, P3.mm, P3.Hy, P3.hs, P3.yt] = sv; VM = { k, v: a }; return a; };
    /* 每一排的左右中心：遠的那一排看得比較寬，走到地圖兩端時會超出圖外。
     *   停住不捲＝近的地面在動、遠的背景停著，像背景跟地面切開；照捲＝要在圖外接一段左右相反的圖，花紋對稱很明顯。
     *   做法：整張地圖從左到右，鏡頭跟著慢慢轉一點（走到左端時略往右看，走到右端時略往左看）。中心位置跟「1÷縮放」成正比，直的東西還是直的，每一排都一起捲，圖外只會露出 OUT 那一小份。
     *   鏡頭拉很遠、整排比地圖還寬時才會用到兩側接出去的圖（最多 EXT） */
    const EXT = 260, OUT = 0.15;
    P3.cx = s => { const w = SC.def.w, h = G.LW / (P3.Z * s) / 2, h0 = Math.min(w / 2, G.LW / P3.Z / 2); if (h0 >= w / 2) return w / 2; const q = Math.max(0, Math.min(1, (P3.camx - h0) / (w - 2 * h0))), a = h0 + (h - h0) * (1 - OUT); return a >= w / 2 ? w / 2 : a + (w - 2 * a) * q; };
    let XT = null; const wide = im => { if (XT && XT.im === im) return XT; const W = SC.def.w, H9 = SC.def.h, iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, k = iw / W, e = Math.round(EXT * k), c = (XT && XT.c) || document.createElement('canvas'); c.width = iw + e * 2; c.height = ih; const g = c.getContext('2d');
      g.drawImage(im, e, 0); g.save(); g.translate(e, 0); g.scale(-1, 1); g.drawImage(im, 0, 0, e, ih, 0, 0, e, ih); g.restore(); g.save(); g.translate(iw + e * 2, 0); g.scale(-1, 1); g.drawImage(im, iw - e, 0, e, ih, 0, 0, e, ih); g.restore();
      /* 接出去的那一段：離地圖邊越遠越糊、越暗，像視線外的遠景——不然左右對稱的花紋一眼就看出來。糊＝縮成很小再放大（每種手機都能用） */
      { const q = 14, sw = Math.max(2, Math.round((e + 40) / q)), sh = Math.max(2, Math.round(ih / q)), a = document.createElement('canvas'), b = document.createElement('canvas'), ag = a.getContext('2d'), bg = b.getContext('2d'); a.width = sw; a.height = sh; b.width = e; b.height = ih;
        for (const L of [1, 0]) { const x0 = L ? 0 : iw + e - 40; ag.clearRect(0, 0, sw, sh); ag.imageSmoothingQuality = 'high'; ag.drawImage(c, x0, 0, e + 40, ih, 0, 0, sw, sh); bg.globalCompositeOperation = 'source-over'; bg.clearRect(0, 0, e, ih); bg.imageSmoothingQuality = 'high'; bg.drawImage(a, 0, 0, sw, sh, L ? 0 : -40, 0, e + 40, ih);
          const d = bg.createLinearGradient(L ? e : 0, 0, L ? 0 : e, 0); d.addColorStop(0, 'rgba(14,16,20,0)'); d.addColorStop(1, 'rgba(14,16,20,.5)'); bg.fillStyle = d; bg.fillRect(0, 0, e, ih);
          const m = bg.createLinearGradient(L ? e : 0, 0, L ? 0 : e, 0); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(Math.min(0.9, 24 * k / e), 'rgba(0,0,0,1)'); bg.globalCompositeOperation = 'destination-in'; bg.fillStyle = m; bg.fillRect(0, 0, e, ih); g.drawImage(b, L ? 0 : iw + e, 0); } a.width = b.width = 1; }
      c.__v = (c.__v || 0) + 1; return (XT = { im, c, k, e }); };
    const prep = () => { P3.Z = SC.zoom(); P3.mm = P3.m(P3.Z); P3.Hy = P3.hy(); P3.hs = (0.5 + P3.low) * G.LH; P3.camx = SC.cam.x; P3.yt = topOf(); };
    P3.scr = function (x, y, gy) { if (P3.rz) return { x: G.LW / 2 + (x - SC.cam.x) * P3.rz, y: G.LH / 2 + (y - SC.cam.y) * P3.rz }; prep(); const g = gy === undefined ? y : gy, s = P3.s(g), z = P3.Z * s; return { x: G.LW / 2 + (x - P3.cx(s)) * z, y: P3.Y(g) + (y - g) * z }; };
    /* 可走範圍最上緣（含障礙）以上＝遠景，整塊同一個縮放；以下是地面，一排一排縮放 */
    const LY = () => { const l = PSET[SC.id] || G.OCC && G.OCC.LAY && G.OCC.LAY[SC.id]; return l && G.D.scenes[SC.id] === SC.def ? l : null; };   /* 換圖那一刻地圖資料和代號可能還對不上，不能記下來 */
    function topOf() { if (P3.iso) return 0; const d = SC.def, l = LY(); if (l) return l.yt; if (d._ptop === undefined) { if (G.D.scenes[SC.id] !== d) return SC.y0; const F = []; for (let x = 10; x < d.w; x += 20) for (let y = SC.y0; y < SC.y1; y += 2) if (SC.walkable(x, y)) { F.push(y); break; } F.sort((a, b) => a - b); d._ptop = Math.round(F.length ? F[Math.floor((F.length - 1) * 0.8)] : SC.y0); } return d._ptop; }   /* 牆腳線：八成的地方從這裡開始是地面（取太高，房子底部會跟上半截分開動） */
    /* 每一直排最前面走得到的地方，取偏後面的（兩成），橋面短、路面長的圖才會從橋邊開始 */
    function botOf() { const d = SC.def, l = LY(); if (l) return l.yb; if (d._pbot === undefined) { if (G.D.scenes[SC.id] !== d) return SC.y1; const F = []; if (!P3.FRONT[SC.id]) for (let x = 10; x < d.w; x += 20) for (let y = SC.y1; y > SC.y0; y -= 2) if (SC.walkable(x, y)) { F.push(y); break; } F.sort((a, b) => a - b); d._pbot = P3.FRONT[SC.id] || (F.length ? F[Math.floor((F.length - 1) * 0.2)] : SC.y1); } return d._pbot; }
    /* 一直跑的地圖（def.loop）：幾張同樣大小、左右接得起來的圖輪流接下去，走到哪畫到哪；稜線後面是另一張遠景，捲得比較慢。
     *   loop：{ w 一張多寬, seq:[圖的代號…] 從左到右, far 遠景的代號, fk 遠景捲多快（1＝跟路一樣） } */
    const loopG = (O, sx, sy) => { const W1 = O.w, H9 = SC.def.h, Z = P3.Z, yt = P3.yt, s0 = P3.s(yt), z0 = Z * s0, Y0 = P3.Y(yt), L9 = G.LW, h = L9 / 2 + sx, q0 = ctx.imageSmoothingQuality, ok = i => i && i.complete !== false && i.naturalWidth > 0, F = G.IMG[O.far], R = []; ctx.imageSmoothingQuality = 'medium';
      if (ok(F) && Y0 > 0) { const w = F.naturalWidth * z0, fh = F.naturalHeight * z0; let x = -(((P3.camx * O.fk * z0) % w) + w) % w + sx; for (; x < L9 + 20; x += w) if (x + w > -20) ctx.drawImage(F, x, Y0 - fh + sy, w + 0.7, fh); }
      const gl = G.GLR && G.GLR.quadOk && ok(SC.img) && G.GLR.quadOk(SC.img), st = gl ? 6 : 3; let y = yt, Y = Y0; if (Y < -20) { while (y < H9 && P3.Y(y + 4) < -20) y += 4; Y = P3.Y(y); }
      { let s = P3.s(y), c = P3.cx(s); R.push([y, Y, s, c]); while (Y < G.LH + 14 && y < H9) { let y2 = y + 1, Y2 = P3.Y(y2); while (Y2 - Y < st && y2 < H9) { y2++; Y2 = P3.Y(y2); } y = y2; Y = Y2; s = P3.s(y); c = P3.cx(s); R.push([y, Y, s, c]); } }
      if (gl) G.GLR.zset(yt); const c0 = P3.cx(s0), hw = (L9 / 2 + 20) / z0, i0 = Math.floor((c0 - hw) / W1), i1 = Math.floor((c0 + hw) / W1), n = O.seq.length, T = ctx.getTransform(), ka = T.a, C = 8, P = [0, 0, 0, 0, 0, 0, 0, 0], U = [0, 0, 0, 0, 0, 0, 0, 0];
      for (let i = i0; i <= i1; i++) { let im = G.IMG[O.seq[((i % n) + n) % n]]; if (!ok(im)) im = SC.img; if (!ok(im)) continue; const k = im.naturalWidth / W1, X = i * W1;
        if (Y0 > -14) { const m = Math.min(yt, (Y0 + 14) / z0); if (m > 0) ctx.drawImage(im, 0, (yt - m) * k, W1 * k, m * k, h + (X - c0) * z0, Y0 - m * z0 + sy, W1 * z0 + 0.6, m * z0 + (gl ? 0 : 0.7)); }
        if (!gl) { for (let j = 0; j + 1 < R.length; j++) { const a = R[j], b = R[j + 1], s = P3.s((a[0] + b[0]) / 2), z = Z * s, x = h + (X - P3.cx(s)) * z; if (x < L9 && x + W1 * z > 0) ctx.drawImage(im, 0, a[0] * k, W1 * k, (b[0] - a[0]) * k, x, a[1] + sy, W1 * z + 0.6, b[1] - a[1] + 0.7); } continue; }
        for (let j = 0; j + 1 < R.length; j++) { const a = R[j], b = R[j + 1], za = Z * a[2], zb = Z * b[2], ta = T.f + (a[1] + sy) * ka, tb = T.f + (b[1] + sy) * ka; G.GLR.zset((a[0] + b[0]) / 2);
          for (let q = 0; q < C; q++) { const m0 = X + W1 * q / C, m1 = X + W1 * (q + 1) / C, xa = h + (m0 - a[3]) * za, xb = h + (m1 - a[3]) * za, xc = h + (m0 - b[3]) * zb, xd = h + (m1 - b[3]) * zb; if (Math.min(xa, xc) > L9 || Math.max(xb, xd) < 0) continue;
            P[0] = T.e + xa * ka; P[2] = T.e + xb * ka; P[4] = T.e + xc * ka; P[6] = T.e + xd * ka; P[1] = P[3] = ta; P[5] = P[7] = tb; U[0] = U[4] = W1 * k * q / C; U[2] = U[6] = W1 * k * (q + 1) / C; U[1] = U[3] = a[0] * k; U[5] = U[7] = b[0] * k; G.GLR.quad(im, P, U); } } if (gl) G.GLR.zset(null); }
      ctx.imageSmoothingQuality = q0; };
    P3.ground = function (sx, sy) { prep(); sX = sx; sY = sy; if (SC.def.loop) return loopG(SC.def.loop, sx, sy); const xt = wide(SC.img), im = xt.c, W = SC.def.w, H9 = SC.def.h, Z = P3.Z, ks = xt.k, yt = P3.yt, q0 = ctx.imageSmoothingQuality; ctx.imageSmoothingQuality = 'medium';
      const put = (y, dy, Y0, Y1, s) => { const c = P3.cx(s), hw = G.LW / (Z * s) / 2 + 12 / Z, x0 = Math.max(-EXT, c - hw), x1 = Math.min(W + EXT, c + hw); ctx.drawImage(im, x0 * ks + xt.e, y * ks, (x1 - x0) * ks, dy * ks, G.LW / 2 + (x0 - c) * Z * s + sx, Y0 + sy, (x1 - x0) * Z * s, Y1 - Y0); };
      /* 有 WebGL：一條一條的梯形，每條的上緣就是上一條的下緣（位置、寬度都接得上）；原本每條只有一個寬度，木板、石板的斜線會變成鋸齒 */
      if (G.GLR && G.GLR.quadOk && G.GLR.quadOk(im)) { const T = ctx.getTransform(), ka = T.a, C = 8, L9 = G.LW, P = [0, 0, 0, 0, 0, 0, 0, 0], U = [0, 0, 0, 0, 0, 0, 0, 0];
        const band = (a, Ya, sa, b, Yb, sb) => { const ca = P3.cx(sa), cb = P3.cx(sb), ta = T.f + (Ya + sy) * ka, tb = T.f + (Yb + sy) * ka; for (let i = 0; i < C; i++) { const X0 = L9 * i / C, X1 = L9 * (i + 1) / C, h = L9 / 2 + sx;
          P[0] = P[4] = T.e + X0 * ka; P[2] = P[6] = T.e + X1 * ka; P[1] = P[3] = ta; P[5] = P[7] = tb; U[0] = (ca + (X0 - h) / (Z * sa)) * ks + xt.e; U[2] = (ca + (X1 - h) / (Z * sa)) * ks + xt.e; U[4] = (cb + (X0 - h) / (Z * sb)) * ks + xt.e; U[6] = (cb + (X1 - h) / (Z * sb)) * ks + xt.e; U[1] = U[3] = a * ks; U[5] = U[7] = b * ks; G.GLR.quad(im, P, U); } };
        const mv = G.GLR.mapGround && G.GLR.mapGround(im, xt.e, ks);   /* 水會流（219） */
        const s0 = P3.s(yt), Y0 = P3.Y(yt); if (Y0 > -14) { const n = Math.min(yt, (Y0 + 14) / (Z * s0)); if (n > 0) { G.GLR.zset(yt); band(yt - n, Y0 - n * Z * s0, s0, yt, Y0, s0); } }
        let y = yt, Y = Y0; if (Y < -20) { while (y < H9 && P3.Y(y + 4) < -20) y += 4; Y = P3.Y(y); } let s = P3.s(y);
        while (Y < G.LH + 14 && y < H9) { let y2 = y + 1, Y2 = P3.Y(y2); while (Y2 - Y < 6 && y2 < H9) { y2++; Y2 = P3.Y(y2); } const s2 = P3.s(y2); G.GLR.zset((y + y2) / 2); band(y, Y, s, y2, Y2, s2); y = y2; Y = Y2; s = s2; }
        if (mv) G.GLR.mapEnd(); G.GLR.zset(null); ctx.imageSmoothingQuality = q0; return; }
      const st0 = P3.s(yt), Yt = P3.Y(yt); if (Yt > 0) { const n = Math.min(yt, (Yt + 14) / (Z * st0)); put(yt - n, n, Yt - n * Z * st0, Yt + 0.7, st0); }
      let y = yt, Y = Yt; if (Y < -20) { while (y < H9 && P3.Y(y + 4) < -20) y += 4; Y = P3.Y(y); }
      while (Y < G.LH + 14 && y < H9) { let y2 = y + 1, Y2 = P3.Y(y2); while (Y2 - Y < 3 && y2 < H9) { y2++; Y2 = P3.Y(y2); } put(y, y2 - y, Y, Y2 + 0.7, P3.s((y + y2) / 2)); y = y2; Y = Y2; }
      ctx.imageSmoothingQuality = q0; };
    P3.base = () => { B = ctx.getTransform(); dpr = B.a / P3.Z; }; P3.B = () => B; P3.lay = () => lay;
    /* 看得到的地面範圍 [左, 上, 右, 下]（世界座標；預警、地面圈用） */
    P3.vis = () => { const W = SC.def.w, H9 = SC.def.h; let y0 = topOf(); while (y0 < H9 && P3.Y(y0) < -8) y0 += 8; let y1 = P3.Hy; while (y1 < H9 && P3.Y(y1) < G.LH + 8) y1 += 8; y1 = Math.min(H9, y1); const s = P3.s(y0), c = P3.cx(s), hw = G.LW / (P3.Z * s) / 2 + 8; return [Math.max(0, c - hw), Math.max(0, y0 - 4), Math.min(W, c + hw), y1]; };
    /* 立著的東西（分層地圖的房子、樹、欄杆）：每一段釘在自己的著地線上（at＝x → 著地的 y），不會跟地面滑開。
     *   lie＝往後躺的比例：0 直直站著（樹、鳥居、燈籠），1 整個平貼地面；房子的屋頂往後斜，有一部分是深度，取中間值 */
    P3.foot = (o, x, y, at, lie) => { const L = at(x); return y >= L ? L : L - lie * (L - y); };
    P3.pin = function (x, y, g) { const s = P3.s(g), z = P3.Z * s; return [G.LW / 2 + (x - P3.cx(s)) * z, P3.Y(g) + (y - g) * z, z]; };
    P3.stand = function (im, o, x0, x1, at, lie, bend) { /* 直切：著地線轉彎的地方才切，斜的那段再細分 */ const X = [x0], C = o[9]; if (bend) for (let i = 1, a = C[0]; i < C.length; a = C[i++]) { const n = Math.max(1, Math.ceil(Math.abs(C[i][1] - a[1]) / 32)); for (let j = 1; j <= n; j++) { const x = a[0] + (C[i][0] - a[0]) * j / n; if (x > x0 + 3 && x < x1 - 3) X.push(x); } } X.push(x1); const N = X.length - 1, R = lie > 0.3 ? Math.max(1, Math.ceil(o[3] / 36)) : lie ? Math.max(1, Math.ceil(o[3] / 110)) : 1, gl = G.GLR && G.GLR.quadOk && G.GLR.quadOk(im), P = [0, 0, 0, 0, 0, 0, 0, 0], U = [0, 0, 0, 0, 0, 0, 0, 0];
      const V = X.map(x => { const c = []; for (let j = 0; j <= R; j++) { const y = o[5] + o[3] * j / R; c.push(P3.pin(o[4] + x, y, P3.foot(o, x, y, at, lie))); } return c; }), T = gl ? null : ctx.getTransform();
      for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) { const a = V[i][j], b = V[i + 1][j], c = V[i][j + 1], d = V[i + 1][j + 1]; if (Math.max(b[0], d[0]) < -8 || Math.min(a[0], c[0]) > G.LW + 8 || Math.max(c[1], d[1]) < -8 || Math.min(a[1], b[1]) > G.LH + 8) continue; const u0 = o[0] + X[i], u1 = o[0] + X[i + 1], v0 = o[1] + o[3] * j / R, v1 = o[1] + o[3] * (j + 1) / R;
        if (gl) { P[0] = dpr * (a[0] + sX); P[1] = dpr * (a[1] + sY); P[2] = dpr * (b[0] + sX); P[3] = dpr * (b[1] + sY); P[4] = dpr * (c[0] + sX); P[5] = dpr * (c[1] + sY); P[6] = dpr * (d[0] + sX); P[7] = dpr * (d[1] + sY); U[0] = U[4] = u0; U[2] = U[6] = u1; U[1] = U[3] = v0; U[5] = U[7] = v1; G.GLR.quad(im, P, U); }
        else { /* 沒有 WebGL：用平行四邊形貼近 */ const w = u1 - u0, h = v1 - v0; ctx.setTransform(dpr * (b[0] - a[0]) / w, dpr * (b[1] - a[1]) / w, dpr * (c[0] - a[0]) / h, dpr * (c[1] - a[1]) / h, dpr * (a[0] + sX), dpr * (a[1] + sY)); ctx.drawImage(im, u0, v0, w, h, 0, 0, w + 0.6, h + 0.6); } }
      if (T) ctx.setTransform(T); };
    P3.row = function (y0, fn) { if (P3.rz || !B) return fn(); const s = P3.s(y0), z = P3.Z * s, Y0 = P3.Y(y0), cx = P3.cx(s), cam = SC.cam; ctx.save(); ctx.setTransform(dpr * z, 0, 0, dpr * z, dpr * (G.LW / 2 - cx * z + sX), dpr * (Y0 - y0 * z + sY)); P3.rz = z; SC.cam = { x: cx, y: y0 + (G.LH / 2 - Y0) / z };
      try { return fn(); } finally { P3.rz = 0; SC.cam = cam; ctx.restore(); } };
    /* layer('g'＝貼在地上／'o'＝立起來的)：畫每一筆之前，照那一筆的位置換到對的那一排。寫死座標的看圖的位置，先 translate 過去的看原點 */
    const HK = ['drawImage', 'fillRect', 'strokeRect', 'fillText', 'strokeText', 'moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo', 'arc', 'ellipse', 'rect', 'roundRect', 'arcTo', 'fill', 'stroke'];
    /* 目前座標系裡的點 (x, y) 對到的世界 y */
    const wy = (T, x, y) => (T.b * x + T.d * y + T.f - B.f) / B.d, moved = T => Math.abs(T.f - B.f) > B.d * 0.5, ui = T => { const k = Math.hypot(T.a, T.b) / dpr; return P3.Z > 1.05 && k > 0.6 && k < 1.35; };
    const at = (T, g, flat, keep) => { const s = P3.s(g), z = P3.Z * s, ex = (T.e - B.e) / B.a, ey = (T.f - B.f) / B.d, q = keep ? 1 : s, v = keep ? 1 : flat && !P3.iso ? P3.mm / (P3.Z * den(g) * den(g)) : s; return [T.a * q, T.b * v, T.c * q, T.d * v, dpr * (G.LW / 2 + (ex - P3.cx(s)) * z + sX), dpr * (P3.Y(g) + (ey - g) * (keep ? z : P3.Z * v) + sY)]; };
    const LIFT = () => G.HERO_H * 0.42, SCR = T => !T.b && !T.c && !T.e && !T.f && (T.a === 1 || Math.abs(T.a - dpr) < 1e-6),
      /* 用鏡頭範圍畫滿整個畫面的（雨、霧、血月、火光…）：直接貼滿，不照遠近縮 */
      FULL = (T, x, y, w, h) => { if (T.b || T.c) return false; const x0 = T.a * x + T.e, x1 = T.a * (x + w) + T.e, y0 = T.d * y + T.f, y1 = T.d * (y + h) + T.f, W = G.LW * dpr, H = G.LH * dpr, a = Math.min(x0, x1), b = Math.max(x0, x1), c = Math.min(y0, y1), e = Math.max(y0, y1); return a <= W * 0.02 && a > -W * 0.25 && b >= W * 0.98 && b < W * 1.25 && c <= H * 0.02 && c > -H * 0.25 && e >= H * 0.98 && e < H * 1.25; };   /* 要跟畫面差不多大才算；地上的大東西（鳥居遮罩、整場的預警）標 __w＝1，一律照地面變形 */   /* SCR＝直接用畫面座標的（整片染色、貼回整張畫布），不換算 */
    /* 立起來的特效：貼近哪個人（主角、夥伴、敵人、NPC）就跟那個人同一排，整招才不會被壓扁；附近沒有人才用高度估 */
    let ACT = null; const acts = () => { const L = ACT = [], H = G.H, k = G.HERO_H, sd = y => SC.depth(y); if (H) L.push([H.x, H.y, k * sd(H.y), k]); for (const P of (G.PARTY && G.PARTY.list) || []) if (P && P.x !== undefined) L.push([P.x, P.y, k * sd(P.y), 0]);
      for (const e of G.E) if (e && !(e.delay > 0)) L.push([e.x, e.y, k * sd(e.y) * (e.ratio || 1), 0]); for (const n of G.NPC) if (n && n.x !== undefined) L.push([n.x, n.y, k * sd(n.y), 0]); };
    const by = (x, y) => { let g, b = 1e9; for (const a of ACT) { const dx = Math.abs(x - a[0]), up = a[1] - y; if (dx > a[2] * 3.2 || up < -a[2] * 0.3 || up > a[2] * 2.1) continue; const c = dx + Math.abs(up - a[2] * 0.45) - a[3]; if (c < b) { b = c; g = a[1]; } } return g; };
    /* yb＝圖的下緣：從天上直落到地面的高圖（光柱、落雷）中心離地太高，改看下緣站在哪一排；整個在天上的（天裂、星光）跟左右最近的人同一排 */
    const pick = (x, y, yb) => { if (!ACT) acts(); let g = by(x, y); if (g !== undefined) return g; const L = LIFT(); if (yb !== undefined && yb - y > L) { g = by(x, yb - L * 0.5); if (g !== undefined) return g; y = yb - L; } if (y + L >= (P3.yt || 0)) return y + L; let b = 1e9; g = y + L; for (const a of ACT) { const d = Math.abs(x - a[0]) - a[3]; if (d < b) { b = d; g = a[1]; } } return g; };
    const wx = (T, x, y) => (T.a * x + T.c * y + T.e - B.e) / B.a;
    function draw(raw) { const g0 = lay === 'g', row = (T, x, y, yb) => g0 ? wy(T, x, y) : pick(wx(T, x, y), wy(T, x, y), yb === undefined ? yb : wy(T, x, yb)); let pg = null;   /* pg＝這條路徑用的那一排（填色、描邊時沿用） */
      const run = (name, g, T, A, flat, keep) => { ctx.setTransform(...at(T, g, flat, keep)); try { return raw[name].apply(ctx, A); } finally { ctx.setTransform(T); } };
      ctx.beginPath = function () { pg = null; return raw.beginPath.call(ctx); };
      ctx.drawImage = function (im) { if (P3.rz) return raw.drawImage.apply(ctx, arguments); const A = arguments, n = A.length, T = ctx.getTransform(); if (SCR(T)) return raw.drawImage.apply(ctx, A); let dx = A[1], dy = A[2], dw, dh, sx = 0, sy = 0, sw, sh; const kk = im.__hs || 1, iw = (im.naturalWidth || im.width) / kk, ih = (im.naturalHeight || im.height) / kk;
        if (n >= 9) { sx = A[1]; sy = A[2]; sw = A[3]; sh = A[4]; dx = A[5]; dy = A[6]; dw = A[7]; dh = A[8]; } else { sw = iw; sh = ih; dw = n >= 5 ? A[3] : iw; dh = n >= 5 ? A[4] : ih; }
        if (!im.__w && FULL(T, dx, dy, dw, dh)) return raw.drawImage.apply(ctx, A);
        const keep = moved(T) && ui(T); if (keep) return run('drawImage', row(T, 0, 0), T, A, false, true);
        const y0 = wy(T, dx + dw / 2, dy), y1 = wy(T, dx + dw / 2, dy + dh), hh = Math.abs(y1 - y0);
        if (g0 && Math.abs(T.b) < 1e-4 && Math.abs(T.c) < 1e-4) {   /* 貼地的圖：切成橫條，每條照自己那一排（圈圈、長條都貼著地面） */
          const N = Math.max(1, Math.min(40, Math.ceil(hh / 9))), fl = T.a < 0 ? -1 : 1, X0 = (T.a * dx + T.e - B.e) / B.a, W9 = Math.abs(T.a * dw) / B.a, ga = Math.abs(dh) < 1e-6; if (ga) return;
          if (G.GLR && G.GLR.quadOk && G.GLR.quadOk(im)) {   /* 同地面：上下緣接得上的梯形 */ const M = Math.max(1, Math.min(24, Math.ceil(hh / 10))), C = Math.max(1, Math.min(8, Math.ceil(W9 / 90))), P = [0, 0, 0, 0, 0, 0, 0, 0], U = [0, 0, 0, 0, 0, 0, 0, 0]; let ya = 0, xa = 0, wa = 0;
            for (let i = 0; i <= M; i++) { const g = y0 + (y1 - y0) * i / M, s = P3.s(g), z = P3.Z * s, yb = dpr * (P3.Y(g) + sY), xb = dpr * (G.LW / 2 + (X0 - P3.cx(s)) * z + sX), wb = dpr * W9 * z * fl;
              if (i) for (let c = 0; c < C; c++) { const p = c / C, q = (c + 1) / C; P[0] = xa + wa * p; P[2] = xa + wa * q; P[4] = xb + wb * p; P[6] = xb + wb * q; P[1] = P[3] = ya; P[5] = P[7] = yb; U[0] = U[4] = sx + sw * p; U[2] = U[6] = sx + sw * q; U[1] = U[3] = sy + sh * (i - 1) / M; U[5] = U[7] = sy + sh * i / M; G.GLR.quad(im, P, U); }
              ya = yb; xa = xb; wa = wb; } return; }
          for (let i = 0; i < N; i++) { const a = y0 + (y1 - y0) * i / N, b = y0 + (y1 - y0) * (i + 1) / N, s = P3.s((a + b) / 2), z = P3.Z * s, Ya = P3.Y(a), Yb = P3.Y(b), px = G.LW / 2 + (X0 - P3.cx(s)) * z + sX; ctx.setTransform(dpr * fl, 0, 0, dpr, dpr * px, dpr * (Math.min(Ya, Yb) + sY)); raw.drawImage.call(ctx, im, sx, sy + sh * i / N, sw, sh / N, 0, 0, W9 * z, Math.abs(Yb - Ya) + (N > 1 ? 0.35 : 0)); }
          ctx.setTransform(T); return; }
        return run('drawImage', row(T, dx + dw / 2, dy + dh / 2, dy + dh), T, A, g0, false); };
      const pt = { fillRect: A => [A[0] + A[2] / 2, A[1] + A[3] / 2], strokeRect: A => [A[0] + A[2] / 2, A[1] + A[3] / 2], rect: A => [A[0] + A[2] / 2, A[1] + A[3] / 2], roundRect: A => [A[0] + A[2] / 2, A[1] + A[3] / 2], fillText: A => [A[1], A[2]], strokeText: A => [A[1], A[2]], moveTo: A => [A[0], A[1]], lineTo: A => [A[0], A[1]], quadraticCurveTo: A => [A[2], A[3]], bezierCurveTo: A => [A[4], A[5]], arc: A => [A[0], A[1]], ellipse: A => [A[0], A[1]], arcTo: A => [A[2], A[3]] };
      for (const k of HK) { if (k === 'drawImage' || k === 'fill' || k === 'stroke' || !raw[k]) continue; const txt = /Text$/.test(k), line = /To$/.test(k);
        ctx[k] = function () { if (P3.rz) return raw[k].apply(ctx, arguments); const A = arguments, T = ctx.getTransform(); if (SCR(T) || (/Rect$/.test(k) && FULL(T, A[0], A[1], A[2], A[3]))) return raw[k].apply(ctx, A); const mv = moved(T), keep = txt || (mv && ui(T)); let g; if (pg !== null && !g0 && !txt && !/Rect$/.test(k)) g = pg; else if (mv && !(g0 && !keep && line)) g = row(T, 0, 0); else { const q = pt[k](A); g = row(T, q[0], q[1], /Rect$/.test(k) ? A[1] + A[3] : undefined); } if (pg === null || (g0 && !mv)) pg = g; else if (!txt && !/Rect$/.test(k)) g = g0 && !mv ? g : pg; return run(k, g, T, A, g0 && !keep, keep); }; }
      ctx.fill = function () { if (P3.rz || pg === null || arguments[0] instanceof Path2D) { if (!P3.rz && arguments[0] instanceof Path2D) return run('fill', P3.Hy, ctx.getTransform(), arguments, g0, false); return raw.fill.apply(ctx, arguments); } const T = ctx.getTransform(); return run('fill', pg, T, arguments, g0 && !(moved(T) && ui(T)), moved(T) && ui(T)); };
      ctx.stroke = function () { if (P3.rz || pg === null || arguments[0] instanceof Path2D) { if (!P3.rz && arguments[0] instanceof Path2D) return run('stroke', P3.Hy, ctx.getTransform(), arguments, g0, false); return raw.stroke.apply(ctx, arguments); } const T = ctx.getTransform(); return run('stroke', pg, T, arguments, g0 && !(moved(T) && ui(T)), moved(T) && ui(T)); }; }
    P3.layer = function (k, fn) { if (lay || P3.rz || !B) return fn(); const raw = {}, had = {}; for (const n of HK.concat('beginPath')) { had[n] = own.call(ctx, n) ? ctx[n] : null; raw[n] = ctx[n]; } lay = k; ACT = null; draw(raw);
      try { return fn(); } finally { lay = null; for (const n in had) if (had[n]) ctx[n] = had[n]; else delete ctx[n]; } }; }
  /* r3.800.1：一般對話也固定取景——這段對話講過話、人在附近的角色和主角都入鏡（講話的人在畫面外時才接手；終章劇情另由 350 管） */
  const DLF = { list: null, who: new Set(), n: 0 };
  /* 現在這一句是誰說的、站在哪裡（219 焦點用）；旁白或人不在場＝null */
  let SPL = null, SPO = null, SPT = -99; SC.speaker = function () { const D = G.DLG, L = D && D.list && D.list[D.i]; if (!L || !L.who) return null; if (SPL === L && G.t - SPT < 20 && (!SPO || SPO.x > -999)) return SPO; SPL = L; SPT = G.t; if (L.who === '蒼真') return (SPO = H);
    const same = G.CAST && G.CAST.same, ok = q => q && q.x > -999 && !(q.alpha < 0.3) && q.st !== 'dead' && Math.abs(q.x - H.x) < SC.view().vw * 1.2 && Math.abs(q.y - H.y) < 500, pool = G.NPC.concat((G.PARTY && G.PARTY.list) || [], G.E || [], (G.HW && G.HW.actors) || []);
    return (SPO = pool.find(q => ok(q) && q.name === L.who) || (same ? pool.find(q => ok(q) && q.name && same(q.name, L.who)) : null) || null); };
  function dlgFrame() { const D = G.DLG, own = G.CAMLOOK && G.CAMLOOK.dl;
    const sz = G.SZSTORY && G.SZSTORY.scene && G.SZSTORY.scene();
    if (!D || !D.active() || !D.list || sz || G.mode !== 'play') { if (own && ++DLF.n > 45) { G.CAMLOOK = null; DLF.n = 0; } if (!D || !D.active()) DLF.list = null; return; }
    DLF.n = 0; if (G.CAMLOOK && !own) return; if ((G.STORY && G.STORY.cut) || (G.CAMFOCUS && G.t < G.CAMFOCUS.until)) return;
    if (DLF.list !== D.list) { DLF.list = D.list; DLF.who = new Set(); }
    const L = D.list[D.i]; if (L && L.who) DLF.who.add(L.who);
    const vw = SC.view().vw, pool = G.NPC.concat(G.E || [], (G.HW && G.HW.actors) || []), all = [];
    for (const nm of DLF.who) { const o = pool.find(q => q && q.name === nm && q.x > -999 && !(q.alpha < 0.3) && q.st !== 'dead' && Math.abs(q.x - H.x) < vw * 1.4 && Math.abs(q.y - H.y) < 500); if (o) all.push(o); }
    if (!all.length) return;
    let x0 = H.x, x1 = H.x, y0 = H.y, y1 = H.y; for (const o of all) { x0 = Math.min(x0, o.x); x1 = Math.max(x1, o.x); y0 = Math.min(y0, o.y); y1 = Math.max(y1, o.y); }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 - 40;
    if (!own) { if (all.every(o => Math.abs(o.x - H.x) < vw * 0.38)) return; G.CAMLOOK = { x: cx, y: cy, dl: 1, z: 1 }; return; }
    const C = G.CAMLOOK, half = vw * 0.44; if (x0 < C.x - half || x1 > C.x + half) { C.x = cx; C.y = cy; }
    if ((x1 - x0) * 1.15 + G.HERO_H > vw && C.z < 2) C.z = Math.min(2, C.z * 1.012); }   /* 放不下：慢慢拉遠（最多 2 倍） */
  (function hk() { if (G.mode !== 'title' && G.mode !== 'play') return setTimeout(hk, 200); const c0 = SC.camTarget.bind(SC); SC.camTarget = function () { try { dlgFrame(); } catch (e) {} return c0(); }; })();   /* 全部檔案載完（到標題畫面）才掛，保證在最外層，放開鏡頭的判斷每格都會跑 */
})();
