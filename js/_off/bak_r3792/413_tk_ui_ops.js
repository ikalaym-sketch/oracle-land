/* ==========================================================================
 * 檔案    : js/413_tk_ui.js
 * 版本    : r3.817.0  (2026-12-20)　天下爭霸戰鬥改用本傳引擎：攻城守城、探索試煉、出征武將全上場、自動作戰、倒下重整、野戰限時
 * 舊版    : r3.815.0  (2026-12-20)　城防設施（城防頁、點城門、升級修理更換、合戰上場、電腦自動蓋）；談判／登用對話加多；城內事件三效果正式化；城內左側鈕可捲動、城名旗淡出；r3.817.0：戰報加「負傷」
 * 舊版    : r3.814.0  (2026-12-19)　天下爭霸：即時戰鬥畫面可左右拖曳（大合戰）；研發畫面（指令列「研發」、分頁、科技卡、說明、派武將研究）；人事改到 416、出征可換武器、拿掉說明字；出陣武將卡重排（兵種六選一、武器左右切換）；出陣頭像不裁切；外交與貿易（417）接入；城內畫面移到 419（舊清單版 pCity 拿掉；子面板底下畫城內場景、面板可接拖曳）；研發分頁、說明欄加第三批科技圖示（TK.techIcon）；tap 把座標傳給按鈕；面板可接縮放（.zoom）、放開慣性（.rel）；建造清單接格子 tile；kit.repTxt（城的旬報用）；回合結束後播大事件（421）；D 期：小地圖（左下）、敵軍來襲警告、迷霧中據點兵力顯示？、部隊斷糧；資訊卡加探索／討伐／試煉（422）；423 情報、結局、年表接線；戰鬥鏡頭遠中近（按鈕、雙指、滾輪、拖曳）；外交事件文字：進貢、出兵承諾；外交／人事結果做成對話場景（TK.CL.scene）；按鈕最大寬 180 置中（BTN_MAX）；U._hits 匯出點擊區、btn 加 b 旗標（給 tools/check_ui.js）；btn 加 o.sk（換一套三態底圖）；按鈕外圍 10px 也算按到；天下爭霸字體與按鈕放大重排（按鈕高 30～36、字 12～15、列高 36～58）；頂部資源顯示倉庫上限；戰前道具（軍需購買、出陣帶 2 種、軍令「道具」、電腦會買會用）；選勢力改版（勢力主半身像＋介紹，拿掉性格與右上說明）；大地圖區域卡「進城」、點左上家紋進主城；「學習特性」改「學習」
 * 舊版    : r3.813.0  (2026-12-19)　新增：第 1 批畫面與操作
 * 說明    : 天下爭霸——第 1 批畫面與操作。
 *           選勢力（22 家卡片、讀檔）→ 天下圖 ⇄ 區域圖；頂列（年季回合、命令數、5 種資源、系統）；指令列（內政、人事、外交、軍事、出征、結束回合）；
 *           據點資訊卡（左下）；面板：領地一覽、城（4 項開發、建築格、本丸、城主、委任）、據點（產出建物、據點等級、升分城）、選武將、選建物、武將一覽、系統（存讀檔、回首頁）。
 *           外交、軍事、出征第 2 批才開放（點了提示）。
 *           操作：點一下＝選取／執行（放開時才算，拖過就不算）；拖曳＝平移地圖或捲動清單；滾輪、雙指＝縮放地圖；Esc＝關面板／回上一層。
 *           按鈕採「每格重建」：畫的同時登記，點擊時找最上層命中；面板開著時底下的按鈕不登記（不會點穿）。
 * 依賴    : 400–404、402_tk_map（TK.MAP）、00_core（G.txt、G.rr）、04_ui（G.UI.toast）
 * ========================================================================== */
'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, U = TK.UI = {}, M = TK.MAP, V = U.V = { scr: 'sel', reg: null, site: null, pnl: null, sc: 0 };
  const K = TK.KIT, C = {};   // 目前字色：地圖／漆黑上用 K.L，和紙面板裡用 K.P（frame 切換）
  function setPal(q) { C.ink = q.ink; C.sub = q.sub; C.gold = q.acc; C.dim = q.dim; C.red = q.ng; C.ok = q.ok; C.row = q.row; C.row2 = q.row2; C.line = q.line; }
  setPal(K.L); const WOOD = '#2a1a0c';
  const PERS = { war: '好戰', plot: '謀略', calm: '穩健', guard: '守成' }, BODY = ['統', '武', '智', '政', '魅'];
  let B = [], reg = true; U._hits = () => B;   /* tools/check_ui.js 用：這一格登記的點擊區 */ const ptr = new Map(); let pinch = null, maxSc = 0;
  const ctx = () => G.ctx, S = () => TK.S, D = () => TK.D, pf = () => TK.S.pf;
  const toast = t => G.UI.toast(t);
  const res = r => (r === true ? true : (toast(r), false));

  /* ---------- 小工具 ---------- */
  function box(x, y, w, h, fill, line, r) { const c = ctx(); c.fillStyle = fill; G.rr(x, y, w, h, r || 4); c.fill(); if (line) { c.strokeStyle = line; c.lineWidth = 1; G.rr(x + .5, y + .5, w - 1, h - 1, r || 4); c.stroke(); } }
  const BTN_MAX = 180;   /* 按鈕最大寬度：超過就置中縮到 180（o.wide 可例外） */
  function btn(x, y, w, h, label, f, o) { o = o || {}; if (w > BTN_MAX && !o.wide) { x += (w - BTN_MAX) / 2; w = BTN_MAX; } const off = !!o.off, sk = o.sk, im = sk ? sk + (o.on ? '_p' : off ? '_off' : '_n') : off ? 'ui_btn_wood_off' : (o.on || o.main) ? 'ui_btn_wood_sel' : 'ui_btn_wood_n';   /* o.sk＝換一套三態底圖（例：nego_mat） */   /* 木札按鈕（一般／選中／停用） */
    if (!K.h3(im, x, y, w, h)) box(x, y, w, h, off ? '#8a8378' : o.on || o.main ? '#e8b860' : '#d9a868', '#6a4a20', o.r);
    const s = o.fs || 11, ic = o.icon && h >= 20 ? Math.min(h - 6, 20) : 0; if (ic) K.icon(o.icon, x + 10 + ic / 2, y + h / 2, ic);
    G.txt(fit(label, w - 14 - ic, s), x + w / 2 + ic / 2, y + h / 2 + 1, s, sk && o.on ? '#f0d896' : off ? '#4a4a48' : WOOD, 'center', G.FONT, 900);
    if (reg && f) B.push({ x, y, w, h, t: label, b: 1, f: off && !o.offTap ? (o.why ? () => toast(o.why) : null) : f }); }
  function hit(p, b) { return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h; }
  function clip(x, y, w, h, fn) { const c = ctx(); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); try { fn(); } finally { c.restore(); } }
  function fit(t, w, s) { const c = ctx(); c.font = `700 ${s * G.FS()}px ${G.FONT}`; if (c.measureText(t).width <= w) return t; while (t.length > 1 && c.measureText(t + '…').width > w) t = t.slice(0, -1); return t + '…'; }
  const fname = f => (f ? D().FB[f].n : '野怪');
  const regName = r => D().R[r].n;
  const ownTxt = r => { const o = TK.regOwner(r); return o ? fname(o) + '領' : D().RS[r].every(i => !S().X[i].o) ? '野怪占領' : '多方／未統一'; };

  U.open = function (scr) { V.scr = scr; V.pnl = null; V.sc = 0; if (scr === 'sel') { V.pick = null; V.saves = ['auto', 1, 2, 3].map(k => [k, TK.peek(k)]); } if (scr === 'world') goWorld(); };
  function panel(p) { V.pnl = p; V.sc = 0; }
  function goRegion(r, site, from) { V.scr = 'region'; V.reg = r; V.site = site || null; V.pnl = null; const s = site && D().S[site], a = from && M.arrival(r, from); M.focus(s ? [s.xy] : a ? [a] : D().RS[r].map(id => D().S[id].xy)); }   // 從相鄰區過來：鏡頭對準回程口內側的落點
  function goWorld(r) { V.scr = 'world'; V.site = null; V.wsel = r || null; const xy = D().R[r || D().S[S().F[pf()].capId].r].xy; M.focus([xy], 1.6); }

  /* 給其他畫面檔（416）用的元件 */
  U.ext = {}; U.kit = { frame: (...a) => frame(...a), btn: (...a) => btn(...a), box: (...a) => box(...a), fit: (...a) => fit(...a), clip: (...a) => clip(...a), scrollBox: (...a) => scrollBox(...a), para: (...a) => para(...a), panel: q => panel(q), toast, res, C, reg: () => reg, push: o => { if (reg) B.push(o); }, setReg: v => { reg = v; }, sealBtn: (...a) => sealBtn(...a), secHead: (...a) => secHead(...a), back: () => closePanel(), maxSc: v => { maxSc = v; }, repTxt: e => repTxt(e) };
  U.step = function () { if (V.pnl && V.pnl.k === 'war' && TK.WAR) TK.WAR.step(); };

  /* ======================= 繪製 ======================= */
  U.draw = function () { if (V._ec && !V.pnl && !(S().pend && S().pend.length) && TK.INTEL) { V._ec = 0; TK.INTEL.check(); } B = []; const c = ctx(); c.fillStyle = '#0d0b10'; c.fillRect(0, 0, G.LW, G.LH);
    if (V.pnl && V.pnl.k === 'war') { reg = true; drawPanel(); return; }   // 即時戰鬥：只畫戰場
    if (V.scr === 'sel') { reg = !V.pnl; drawSel(); reg = true; if (V.pnl) drawPanel(); return; }
    if (!S()) { U.open('sel'); return; }
    reg = !V.pnl;
    for (const a of S().A) a._s = null;
    if (V.scr === 'world') { M.drawWorld(V.wsel); M.drawArmiesWorld(V.army); } else { M.drawRegion(V.reg, V.site); M.drawArmiesRegion(V.reg, V.army); }
    drawHud(); if (!V.site && !V.army && !(V.scr === 'world' && V.wsel)) drawMini(); if (V.scr === 'region') drawRegionBar(); if (V.site && V.scr === 'region') drawCard(V.site); if (V.army && S().A.some(a => a.id === V.army)) drawArmyCard(V.army); else if (V.scr === 'world' && V.wsel) drawRegCard(V.wsel);
    if (!V.pnl && S().prop && S().prop.length && U.ext.prop && V.propHide !== S().t) V.pnl = { k: 'prop' };   /* 電腦的外交提議（417）：沒有別的面板時跳出來 */
    reg = true; if (V.pnl) drawPanel(); };

  /* ---------- 選勢力 ---------- */
  function drawSel() { const c = ctx(), F = D().F, x0 = 16 + G.SAFE.l, y0 = 50, PW = Math.min(300, G.LW * 0.36), GW = G.LW - x0 * 2 - PW - 12, cols = 4, gap = 6, w = (GW - gap * (cols - 1)) / cols;   /* 左：勢力卡；右：勢力主半身像＋介紹 */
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
    if (f) { const bs = Math.min(120, ph * 0.46), hs = D().H.filter(h => h.f === f.id).map(h => h.n).filter(n => n !== f.lead), hb = D().HB[f.lead];
      if (TK.CL && TK.CL.drawBust) TK.CL.drawBust(hb && hb.bu, f.lead, px + 10, py + 10, bs, false, false); else TK.PORT.draw(f.lead, px + 10, py + 10, bs, bs);
      const tx = px + bs + 22; M.crest(tx + 12, py + 26, 13, f.col, M.crestOf(f.id)); G.txt(fit(f.n, PW - bs - 60, 18), tx + 32, py + 27, 18, K.P.ink, 'left', G.FONT_S, 900);
      G.txt('勢力主', tx, py + 56, 12, K.P.sub); G.txt(fit(f.lead, PW - bs - 80, 15), tx + 48, py + 56, 15, K.P.ink, 'left', G.FONT_S, 900);
      G.txt('領地　' + f.reg.length + ' 區', tx, py + 80, 13, K.P.ink); G.txt('武將　' + (hs.length + 1) + ' 人', tx, py + 100, 13, K.P.ink);
      let yy = py + bs + 26; yy += para(f.d || '', px + 14, yy, PW - 28, 13, K.P.ink, 19) * 19 + 8;
      if (hs.length && yy < py + ph - 24) { G.txt('武將', px + 14, yy, 12, K.P.acc, 'left', G.FONT_S, 900); para(hs.join('、'), px + 52, yy, PW - 66, 12, K.P.sub, 17); } }
    K.lacquer(x0, by - 4, G.LW - x0 * 2, 42);
    btn(G.LW - x0 - 170, by + 2, 160, 32, f ? '以「' + f.n + '」開始' : '開始', () => { TK.newGame(V.pick, (Date.now() & 0x7fffffff) || 7); TK.save('auto'); U.open('world'); toast(TK.timeTxt() + '　' + D().FB[pf()].n + ' 起兵'); }, { main: 1, off: !f, why: '先選一個勢力', fs: 14 });
    btn(G.LW - x0 - 282, by + 2, 104, 32, '讀取存檔', () => panel({ k: 'load' }), { fs: 13 });
    btn(G.LW - x0 - 394, by + 2, 104, 32, '返回首頁', () => TK.exit(), { fs: 13 }); }

  /* ---------- 頂列、指令列 ---------- */
  function drawHud() { const fs = S().F[pf()], f = D().FB[pf()], y = 2 + G.SAFE.t, x0 = 4 + G.SAFE.l, W = G.LW - x0 * 2;
    if (!K.h3('ui_topbar', x0, y, W, 30)) box(x0, y, W, 30, 'rgba(26,15,12,.92)', '#c9a45c');
    M.crest(x0 + 18, y + 15, 11, f.col, M.crestOf(f.id));
    G.txt(TK.timeTxt(), x0 + 38, y + 15.5, 12, '#f0d896', 'left', G.FONT_S, 900);
    { const cp = fs.capId; if (cp && reg) B.push({ x: x0, y, w: 30, h: 30, t: 'home', b: 1, f: () => { V.wsel = null; goRegion(D().S[cp].r, cp); panel({ k: 'city', id: cp }); } }); }   /* 點左上家紋：直接進主城 */
    let x = x0 + 250; K.iconL('icon_st_cmd', x + 8, y + 15, 20); G.txt(fs.cmd + '／' + TK.cmdMax(pf()), x + 20, y + 15.5, 12, fs.cmd ? K.L.ink : K.L.ng, 'left', G.FONT, 900); x += 66;
    const IC = { gold: 'icon_gold', food: 'icon_food', wood: 'icon_wood', stone: 'icon_stone', iron: 'icon_iron' };
    for (const r of TK.RES) { if (!K.iconL(IC[r], x + 9, y + 15, 20)) G.txt(TK.RN[r], x + 9, y + 15.5, 12, K.L.acc, 'center'); G.txt(String(Math.floor(fs.res[r])), x + 22, y + 15.5, 12, K.L.ink, 'left', G.FONT, 900); x += r === 'gold' || r === 'food' ? 82 : 70; }
    if (TK.storeCap) G.txt('上限 ' + TK.storeCap(pf()), x + 2, y + 16, 11, K.L.sub, 'left', G.FONT, 700);   /* 糧木石鐵顯示倉庫上限 */
    btn(G.LW - x0 - 72, y + 2, 68, 28, '系統', () => panel({ k: 'sys' }), { fs: 13, icon: 'icon_cmd_system' });
    const bw = 72, gap = 4, L = [['內政', 'icon_cmd_naisei', () => panel({ k: 'list' })], ['人事', 'icon_cmd_jinji', () => panel({ k: 'heroes' })], ['外交', 'icon_cmd_gaiko', () => panel({ k: 'dipl' })], ['軍事', 'icon_cmd_gunji', () => panel({ k: 'mil' })], ['研發', 'icon_cmd_kenkyu', () => panel({ k: 'tech', br: 'nai' })], ['貿易', 'icon_cmd_boeki', () => panel({ k: 'trade', tab: 'mk' })], ['出征', 'icon_cmd_shussei', () => toast('點選敵方據點出征')], ['情報', 'icon_cmd_joho', () => panel({ k: 'intel' })]], by = G.LH - 40 - G.SAFE.b;
    let bx = G.LW - x0 - (bw + gap) * L.length - 70;
    for (const [n, ic, fn] of L) { btn(bx, by, bw, 36, n, fn, { off: !fn, fs: 14, icon: ic }); bx += bw + gap; }
    sealBtn(G.LW - x0 - 66, by - 16, 62, 52, '結束回合', endTurn, 13); drawWarn(); }
  function endTurn() { if (TK.INTEL && TK.INTEL.check()) return; const ev = TK.next(); V._ec = 1; if (!ev) { if (TK.INTEL && TK.INTEL.check()) return; if (S().pend && S().pend.length && TK.WAR) TK.WAR.next(); return; }
    { const th = TK.threats ? TK.threats() : []; V.warn = th.length ? { t: performance.now(), L: th.map(a => fname(a.f) + ' → ' + M.siteName(a.tgt)) } : null; }   /* 來襲警告 */
    if (S().pend && S().pend.length && TK.WAR) { TK.WAR.ev = (S().rep || []).slice(); TK.WAR.next(); }   // 跟我方有關的仗：先一場場選觀戰／快進，打完再一起看戰報
    else if (S().rep && S().rep.length) panel({ k: 'report', L: S().rep.slice() }); else if (S().P.some(q => q.by === pf())) panel({ k: 'pris' }); const EM = { tech: q => '研發「' + q.n + '」Lv' + q.to, lvup: q => q.n + ' 升到 Lv' + q.lv, trait: q => q.n + ' 得到特性「' + q.t + '」', learn: q => q.n + ' 學會「' + q.t + '」', defect: q => q.n + ' 離開了', annex: q => fname(q.f) + ' 勸降了 ' + fname(q.g), alEnd: q => '與' + fname(q.g) + '的同盟到期', aiBreak: q => fname(q.f) + ' 撕毀了同盟', tri: q => (q.out ? '進貢給' + fname(q.f) : fname(q.f) + ' 進貢') + ' 金 ' + q.v, pmOk: q => fname(q.f) + '：感謝出兵相助', pmFail: q => fname(q.f) + '：答應的出兵沒有兌現' }, msgs = ev.map(([id, q]) => EM[q.k] ? EM[q.k](q) : M.siteName(id) + '：' + qName(q) + ' 完成'); toast(TK.timeTxt() + (msgs.length ? '　' + msgs.slice(0, 2).join('、') + (msgs.length > 2 ? ' 等' + msgs.length + '項' : '') : '')); if (TK.CL && TK.CL.showBig) TK.CL.showBig(); }   /* 421：大事件演出 */
  function qName(q) { const n = TK.D.N.bld; return q.k === 'b' ? n[q.b].n + ' Lv' + q.to : q.k === 'hm' ? '本丸 Lv' + q.to : q.k === 'pb' ? '產出建物 Lv' + q.to : q.k === 'lv' ? '據點 Lv' + q.to : '升為分城'; }
  /* 小地圖（左下）：點了跳過去（天下圖移鏡頭；區域圖跳到最近的區） */
  function drawMini() { const w = 150, h = Math.round(w * 1024 / 1792), x = 10 + G.SAFE.l, y = G.LH - h - 54 - G.SAFE.b; M.drawMini(x, y, w, h, V.scr, V.reg);
    if (reg) B.push({ x, y, w, h, t: 'mini', f: p => { if (!p) return; const [wx, wy] = M.miniPick(x, y, w, h, p); if (V.scr === 'world') { M.cam.x = wx; M.cam.y = wy; M.clamp(); return; }
      let best = null, bd = 1e9; for (const r in D().R) { const q = D().R[r].xy, d = Math.hypot(q[0] - wx, q[1] - wy); if (d < bd) { bd = d; best = r; } } if (best && best !== V.reg) goRegion(best); } }); }
  function drawWarn() { const w = V.warn; if (!w || performance.now() - w.t > 5000) return; const c = ctx(), t = '敵軍來襲　' + w.L[0] + (w.L.length > 1 ? '　等 ' + w.L.length + ' 路' : ''); c.font = `900 ${13 * G.FS()}px ${G.FONT_S}`;
    const tw = c.measureText(t).width + 64, x = G.LW / 2 - tw / 2, y = 40 + G.SAFE.t, a = Math.min(1, (5000 - (performance.now() - w.t)) / 600); c.save(); c.globalAlpha = a;
    box(x, y, tw, 34, 'rgba(70,14,10,.92)', '#e8806c', 6); if (!K.icon('ui_warning_battle', x + 22, y + 17, 30)) G.txt('！', x + 22, y + 18, 16, '#ffd0c0', 'center', G.FONT_S, 900); G.txt(t, x + 42, y + 18, 13, '#ffe0d0', 'left', G.FONT_S, 900); c.restore(); }
  function drawRegionBar() { const x0 = 6 + G.SAFE.l, y = 36 + G.SAFE.t, R = D().R[V.reg];
    btn(x0, y, 70, 26, '← 天下', () => goWorld(V.reg), { fs: 11 });
    const tw = 210; if (!K.h3('ui_title_plate', x0 + 74, y - 2, tw, 30)) box(x0 + 74, y - 2, tw, 30, '#1a0f0c', '#c9a45c');
    G.txt(fit(R.n + '　' + (TK.seen && !TK.seen(V.reg) ? '？' : ownTxt(V.reg)), tw - 44, 12), x0 + 74 + tw / 2, y + 13, 12, '#f0d896', 'center', G.FONT_S, 900); }

  /* ---------- 資訊卡（左下，卷軸）：左欄標籤＋右欄數值，按鈕放右側 ---------- */
  function scroll(rows, w) { const h = Math.round((34 + rows * 15) / 0.66), cx = 4 + G.SAFE.l, cy = G.LH - h - 36 - G.SAFE.b; if (!K.h3('ui_scroll_card', cx, cy, w, h)) box(cx, cy, w, h, '#efe6d2', '#5a3a20', 6); return { x: cx + Math.round(h * 0.215) + 4, y: cy + Math.round(h * 0.165) + 2, cx, cy, w, h }; }   // 卷軸紙面＝上下各留 16.5%、左右各留軸寬
  function kv(r, i, k, v, col) { const y = r.y + 24 + i * 15; G.txt(k, r.x, y, 12, K.P.dim); G.txt(v, r.x + 40, y, 12, col || K.P.ink, 'left', G.FONT, 700); }
  function cardClose(r, f) { const s = 20, x = r.cx + r.w - Math.round(r.h * 0.215) - s + 2, y = r.cy + Math.round(r.h * 0.12); if (!K.fix('ui_btn_close', x, y, s, s)) box(x, y, s, s, '#1a0f0c', '#c9a45c', s / 2); G.txt('×', x + s / 2, y + s / 2 + 1, 12, '#efe6d2', 'center', G.FONT, 900); if (reg) B.push({ x, y, w: s, h: s, t: '×', f }); }
  function drawCard(id) { const s = D().S[id], x = S().X[id], inc = TK.siteIncome(id), fogd = x.o !== pf() && TK.seen && !TK.seen(s.r), rows = x.city ? 6 : 5, r = scroll(rows, 340), bx = r.cx + r.w - Math.round(r.h * 0.215) - 66;
    G.txt(fit(M.siteName(id), 170, 14), r.x, r.y + 6, 14, K.P.ink, 'left', G.FONT_S, 900);
    G.txt((fogd ? '？' : fname(x.o)) + '・' + (x.city ? (x.cap && !fogd ? '主城' : fogd ? '城' : '分城') : '據點'), r.x + 172, r.y + 7, 12, x.o === pf() ? K.P.ok : K.P.ng, 'right');
    let i = 0;
    kv(r, i++, x.city ? '本丸' : '等級', x.city ? 'Lv' + x.hm + '　治安 ' + Math.round(x.dev.sec) : 'Lv' + x.lv + '　產物 ' + s.prod + (s.port ? '・港' : '') + '　產出建物 Lv' + x.pb);
    kv(r, i++, '人口', x.pop + '／' + TK.popCap(x));
    kv(r, i++, '收入', fogd ? '？' : fit(TK.RES.filter(q => inc[q]).map(q => TK.RN[q] + inc[q]).join('　') || '無', 130, 12), K.P.ok);
    kv(r, i++, '駐軍', fogd ? '？' : fit(TK.teams(x.tr) + ' 隊（' + (TK.TT.filter(k => x.tr[k]).map(k => TK.ttName(k) + x.tr[k]).join(' ') || '—') + '）', 130, 12));   /* 迷霧中看不到兵力 */
    kv(r, i++, '城防', 'Lv' + x.def.lv + (x.q ? '　工程：' + qName(x.q) + '・' + x.q.left : ''), x.q ? K.P.acc : K.P.ink);
    if (x.city) kv(r, i++, '城主', fogd ? '？' : (x.lord || '—') + (x.dl ? '（委任：' + x.dl + '）' : ''));
    const mine = x.o === pf();
    if (mine) { btn(bx, r.y + 18, 62, 24, x.city ? '內政' : '建設', () => panel({ k: x.city ? 'city' : 'site', id }), { main: 1, fs: 11 });
      btn(bx, r.y + 46, 62, 24, x.city ? '軍備' : '調兵', () => panel(x.city ? { k: 'arms', id } : { k: 'xfer', id }), { fs: 11 }); }
    else btn(bx, r.y + 18, 62, 24, '出征', () => panel({ k: 'march', tgt: id, u: [] }), { main: 1, fs: 11 });
    if (TK.EXP) { const rb = TK.EXP.rb(id), tri = TK.EXP.isTrial(id), ex = mine || !x.o; let yy = r.y + (mine ? 74 : 46); if (ex) { btn(bx, yy, 62, 24, rb ? '討伐' : '探索', () => panel({ k: 'exp', id, m: 'exp' }), { fs: 11, main: !!rb }); yy += 28; } if (tri) btn(bx, yy, 62, 24, '試煉', () => panel({ k: 'exp', id, m: 'trial' }), { fs: 11 }); }   /* 422 */
    cardClose(r, () => { V.site = null; }); }
  function drawRegCard(r0) { const R = D().R[r0], ids = D().RS[r0], mine = ids.filter(i => S().X[i].o === pf()).length, r = scroll(3, 340), bx = r.cx + r.w - Math.round(r.h * 0.215) - 66;
    G.txt(R.n + (ids.some(i => S().X[i].city && D().S[i].main) ? '　' + R.city : ''), r.x, r.y + 6, 14, K.P.ink, 'left', G.FONT_S, 900);
    kv(r, 0, '勢力', ownTxt(r0)); kv(r, 1, '據點', ids.length + ' 處（我方 ' + mine + '）');
    kv(r, 2, '相鄰', fit(R.adj.map(regName).join('、') + (R.sea.length ? '｜海路 ' + R.sea.map(regName).join('、') : ''), 150, 12), K.P.sub);
    const myC = ids.find(i => S().X[i].city && S().X[i].o === pf());   /* 我方城：直接進城內畫面 */
    btn(bx - 4, r.y + 14, 70, 30, '進入', () => goRegion(r0), { main: !myC, fs: 13 });
    if (myC) btn(bx - 4, r.y + 48, 70, 30, '進城', () => { V.wsel = null; goRegion(r0, myC); panel({ k: 'city', id: myC }); }, { main: 1, fs: 13 }); else btn(bx - 4, r.y + 48, 70, 30, '埋伏', () => panel({ k: 'march', reg: r0, u: [] }), { fs: 13 });
    cardClose(r, () => { V.wsel = null; }); }
  function drawArmyCard(id) { const a = S().A.find(q => q.id === id), left = TK.eta(a), r = scroll(3, 340), bx = r.cx + r.w - Math.round(r.h * 0.215) - 66;
    G.txt(fname(a.f) + (a.mode === 'amb' ? '　埋伏部隊' : '　出征部隊'), r.x, r.y + 6, 14, K.P.ink, 'left', G.FONT_S, 900);
    kv(r, 0, '武將', fit(a.H.join('、'), 150, 12));
    kv(r, 1, '兵力', fit(TK.teams(a.tr) + ' 隊（' + TK.TT.filter(k => a.tr[k]).map(k => TK.ttName(k) + a.tr[k]).join(' ') + '）' + (a.ns ? '　斷糧 ' + a.ns + ' 回合' : ''), 150, 12), a.ns ? K.P.ng : K.P.ok);
    kv(r, 2, a.mode === 'amb' ? '埋伏' : '目標', a.mode === 'amb' ? regName(a.path[a.path.length - 1]) + (left ? '（' + left + ' 回合後到）' : '（剩 ' + a.wait + ' 回合）') : fit(M.siteName(a.tgt), 90, 12) + (left ? '（' + left + ' 回合後到）' : '（本回合結算）'));
    if (a.f === pf()) btn(bx, r.y + 18, 62, 24, '撤回', () => { TK.recall(a); V.army = null; toast('部隊已撤回'); }, { fs: 11 });
    cardClose(r, () => { V.army = null; }); }

  /* ======================= 面板 ======================= */
  function closeBtn(x, y, s) { if (!K.fix('ui_btn_close', x, y, s, s)) box(x, y, s, s, '#1a0f0c', '#c9a45c', s / 2); G.txt('×', x + s / 2, y + s / 2 + 1, s * 0.55, '#efe6d2', 'center', G.FONT, 900); if (reg) B.push({ x, y, w: s, h: s, t: '×', f: closePanel }); }
  function frame(title, w, h) { const x = (G.LW - w) / 2, y = Math.max(6 + G.SAFE.t, (G.LH - h) / 2), c = ctx();
    c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(0, 0, G.LW, G.LH); K.washi(x, y, w, h);
    c.font = `900 ${14 * G.FS()}px ${G.FONT_S}`; const tw = Math.min(w - 80, c.measureText(title).width + 64);
    if (!K.h3('ui_title_plate', x + 10, y - 2, tw, 30)) box(x + 10, y - 2, tw, 30, '#1a0f0c', '#c9a45c');
    G.txt(fit(title, tw - 40, 14), x + 10 + tw / 2, y + 13, 14, '#f0d896', 'center', G.FONT_S, 900); closeBtn(x + w - 34, y + 4, 26);
    setPal(K.P);
    if (reg) V.pnlBox = { x, y, w, h }; return { x, y, w, h }; }
  function closePanel() { if (V.pnl && V.pnl.k === 'war') return; if (V.pnl && V.pnl.k === 'prop') V.propHide = S().t;   /* 提議關掉＝這回合先不回 */ V.saves2 = null; const p = V.pnl; V.pnl = p && p.back ? p.back : null; V.sc = 0; }
  function drawPanel() { const p = V.pnl; const bk = p.back && U.ext[p.back.k]; if (bk && bk.bg) { const r0 = reg; reg = false; bk.bg(p.back); reg = r0; } try { (({ from: pFrom, pickGen: pPickGen, mil: pMil, arms: pArms, hero: pHero, march: pMarch, wisel: pWisel, xfer: pXfer, report: pReport, tech: pTech, exit: pExit, load: pLoad, sys: pSys, list: pList, site: pSite, pickH: pPickH, pickB: pPickB, lord: pLord })[p.k] || (U.ext[p.k]) || (TK.WAR && TK.WAR.panels[p.k]))(p); } finally { setPal(K.L); } }   /* U.ext：其他檔的面板（416 人事） */
  function scrollList(f, n, rowH, draw) { const top = f.y + 34, hh = f.h - 42; maxSc = Math.max(0, n * rowH - hh); V.sc = Math.max(0, Math.min(maxSc, V.sc));
    clip(f.x + 6, top, f.w - 12, hh, () => { const reg0 = reg; for (let i = 0; i < n; i++) { const y = top + i * rowH - V.sc; if (y + rowH < top || y > top + hh) continue; reg = reg0 && y >= top - 2 && y + rowH <= top + hh + 2; draw(i, y); } reg = reg0; });
    if (maxSc > 0) { const c = ctx(), bh = Math.max(20, hh * hh / (hh + maxSc)), by = top + (hh - bh) * (V.sc / maxSc); c.fillStyle = 'rgba(227,194,122,.4)'; c.fillRect(f.x + f.w - 6, by, 3, bh); } }

  function pExit(p) { const f = frame('往哪一區？', 280, 60 + p.to.length * 34); p.to.forEach((r, i) => btn(f.x + 16, f.y + 38 + i * 34, f.w - 32, 32, '→ ' + regName(r) + '（' + ownTxt(r) + '）', () => goRegion(r, null, p.from), { fs: 13 })); }
  function slotTxt(k, s) { if (!s) return '（空）'; const d = new Date(s.at), f = D().FB[s.pf]; return (f ? f.n : '?') + '　' + TK.timeTxt(s.t) + '　' + (d.getMonth() + 1) + '/' + d.getDate() + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  function pLoad() { const f = frame('讀取存檔', 420, 200); (V.saves || []).forEach(([k, s], i) => { const y = f.y + 40 + i * 36;
      G.txt(k === 'auto' ? '自動' : '欄 ' + k, f.x + 16, y + 14, 13, C.gold); G.txt(slotTxt(k, s), f.x + 60, y + 14, 13, s ? C.ink : C.dim);
      btn(f.x + f.w - 70, y + 2, 56, 32, '讀取', () => { if (!TK.restore(k)) return toast('讀取失敗'); U.open('world'); toast('已讀取：' + TK.timeTxt()); }, { off: !s, fs: 13 }); }); }
  function pSys() { const f = frame('系統', 500, 262); if (!V.saves2) V.saves2 = ['auto', 1, 2, 3].map(k => [k, TK.peek(k)]);
    V.saves2.forEach(([k, s], i) => { const y = f.y + 38 + i * 40;
      G.txt(k === 'auto' ? '自動' : '欄 ' + k, f.x + 16, y + 16, 14, C.gold); G.txt(fit(slotTxt(k, s), 250, 13), f.x + 64, y + 16, 13, s ? C.ink : C.dim);
      if (k !== 'auto') btn(f.x + f.w - 148, y + 1, 64, 30, '存檔', () => { if (TK.save(k)) { toast('已存到欄 ' + k); V.saves2 = null; } else toast('存檔失敗'); }, { fs: 13 });
      btn(f.x + f.w - 78, y + 1, 64, 30, '讀取', () => { if (!TK.restore(k)) return toast('讀取失敗'); V.saves2 = null; V.pnl = null; V.site = null; U.open('world'); toast('已讀取：' + TK.timeTxt()); }, { off: !s, fs: 13 }); });
    btn(f.x + 16, f.y + f.h - 40, 160, 32, '回首頁（自動存檔）', () => { TK.save('auto'); V.saves2 = null; TK.exit(); }, { fs: 13 });
    G.txt('每回合結束自動存一次', f.x + 190, f.y + f.h - 24, 13, C.dim); }

  /* ---------- 領地一覽 ---------- */
  function pList() { const f = frame('內政：領地一覽', Math.min(640, G.LW - 40), G.LH - 30), ids = TK.sitesOf(pf()).sort((a, b) => (S().X[b].city - S().X[a].city) || (a < b ? -1 : 1));
    G.txt('城 ' + ids.filter(i => S().X[i].city).length + '・據點 ' + ids.filter(i => !S().X[i].city).length, f.x + f.w - 44, f.y + 15, 12, C.sub, 'right');
    scrollList(f, ids.length, 40, (i, y) => { const id = ids[i], x = S().X[id], s = D().S[id], inc = TK.siteIncome(id);
      box(f.x + 10, y + 2, f.w - 24, 36, i % 2 ? C.row : C.row2);
      G.txt(fit(M.siteName(id), 120, 13), f.x + 18, y + 20, 13, x.city ? C.gold : C.ink, 'left', G.FONT_S, 900);
      G.txt(regName(s.r), f.x + 146, y + 20, 12, C.sub);
      G.txt(x.city ? (x.cap ? '主城' : '分城') + ' 本丸' + x.hm : '據點 Lv' + x.lv + ' ' + s.prod + x.pb, f.x + 206, y + 20, 12, C.sub);
      G.txt(fit(TK.RES.filter(r => inc[r]).map(r => TK.RN[r] + inc[r]).join(' '), 170, 12), f.x + 296, y + 20, 12, C.ok);
      if (x.q) G.txt(qName(x.q) + '・' + x.q.left, f.x + f.w - 150, y + 20, 12, '#ffb040');
      btn(f.x + f.w - 86, y + 5, 66, 30, x.city ? '內政' : '建設', () => { goRegion(s.r, id); panel({ k: x.city ? 'city' : 'site', id }); }, { fs: 12 }); }); }

  /* ---------- 城 ---------- */
  function secHead(x, y, w, label, right) { G.txt(label, x, y, 12, K.P.acc, 'left', G.FONT_S, 900); if (right) G.txt(right, x + w, y, 12, K.P.sub, 'right');
    if (!K.h3('ui_divider', x, y + 9, w, 5)) { const c = ctx(); c.fillStyle = K.P.line; c.fillRect(x, y + 10, w, 1); } }
  /* ---------- 據點 ---------- */
  function pSite(p) { const id = p.id, x = S().X[id], s = D().S[id], N = D().N, f = frame(M.siteName(id) + '　據點 Lv' + x.lv, Math.min(600, G.LW - 30), 262), inc = TK.siteIncome(id);
    let y = f.y + 36; G.txt(regName(s.r) + '｜產物 ' + s.prod + (s.port ? '・港' : '') + '｜人口 ' + x.pop + '／' + TK.popCap(x) + '｜每回合 ' + (TK.RES.filter(r => inc[r]).map(r => TK.RN[r] + inc[r]).join(' ') || '無'), f.x + 14, y, 13, C.sub);
    if (x.q) G.txt('工程中：' + qName(x.q) + '（剩 ' + x.q.left + ' 回合）', f.x + 14, y + 16, 12, '#ffb040');
    y += 30;
    const row = (label, info, ok, cost, t, fn, why) => { box(f.x + 14, y, f.w - 28, 48, C.row2, 'rgba(227,194,122,.25)');
      G.txt(label, f.x + 24, y + 14, 14, C.gold, 'left', G.FONT_S, 900); G.txt(fit(info, f.w - 150, 12), f.x + 24, y + 34, 12, cost && !TK.afford(pf(), cost) ? C.red : C.sub);
      btn(f.x + f.w - 108, y + 9, 84, 30, t, fn, { main: 1, fs: 13, off: !ok, why }); y += 54; };
    const pm = N.siteBld.max, lm = N.siteLv.max, pc = x.pb < pm ? TK.pbCost(x.pb + 1, x) : null, lc = x.lv < lm ? TK.lvCost(x.lv + 1, x) : null;
    row('產出建物 Lv' + x.pb + '／' + pm + '（' + s.prod + ' ' + (N.siteProd[x.pb] || 0) + '／回合）', pc ? '→ Lv' + (x.pb + 1) + '：' + TK.costTxt(pc) + '　工期 ' + TK.timeOf(x.pb + 1, x) + ' 回合　產出 ' + N.siteProd[x.pb + 1] : '已達最高等級', !!pc && !x.q, pc, x.pb ? '升級' : '建造', () => res(TK.upPb(pf(), id)), pc ? '已有工程進行中' : '已達最高等級');
    row('據點等級 Lv' + x.lv + '／' + lm, lc ? '→ Lv' + (x.lv + 1) + '：' + TK.costTxt(lc) + '　工期 ' + TK.timeOf(x.lv + 1, x) + ' 回合　人口上限 +' + N.popSiteLv : '已達最高等級', !!lc && !x.q, lc, '升級', () => res(TK.upLv(pf(), id)), lc ? '已有工程進行中' : '已達最高等級');
    row('升為分城', x.lv < lm ? '據點等級升滿（Lv' + lm + '）才能升城' : TK.costTxt(N.toCity.c) + '　工期 ' + N.toCity.t + ' 回合　升城後可開發、蓋建築' + (s.main ? '，改稱「' + D().R[s.r].city + '」' : ''), x.lv >= lm && !x.q, x.lv >= lm ? N.toCity.c : null, '升城', () => res(TK.toCity(pf(), id)), x.lv < lm ? '據點等級要先升滿' : '已有工程進行中'); }

  /* ---------- 選武將（開發） ---------- */
  function pPickH(p) { const x = S().X[p.id], si = TK.DEV[p.item][1], f = frame('派誰開發「' + TK.DEV[p.item][0] + '」？', Math.min(480, G.LW - 40), G.LH - 30);
    const L = TK.heroesOf(pf()).sort((a, b) => (S().H[a].busy - S().H[b].busy) || TK.hs(b)[si] - TK.hs(a)[si]);
    G.txt('目前 ' + Math.round(x.dev[p.item]), f.x + f.w - 44, f.y + 15, 13, C.sub, 'right');
    scrollList(f, L.length, 40, (i, y) => { const n = L[i], h = D().HB[n], hs = TK.hs(n), busy = S().H[n].busy, g = TK.devGain(x, p.item, n);
      box(f.x + 10, y + 2, f.w - 24, 36, i % 2 ? C.row : C.row2);
      G.txt(n, f.x + 18, y + 20, 13, busy ? C.dim : C.ink, 'left', G.FONT_S, 900); G.txt(BODY[si] + ' ' + hs[si], f.x + 170, y + 20, 13, C.gold);
      G.txt(busy ? '本回合已行動' : '+' + g, f.x + 240, y + 20, 13, busy ? C.dim : C.ok);
      btn(f.x + f.w - 86, y + 5, 66, 30, '派遣', () => { if (res(TK.dev(pf(), p.id, p.item, n))) { V.pnl = p.back; toast(n + ' 開發' + TK.DEV[p.item][0] + ' +' + g); } }, { fs: 12, off: busy, why: '本回合已行動' }); }); }

  /* ---------- 選建物 ---------- */
  function pPickB(p) { const x = S().X[p.id], s = D().S[p.id], N = D().N, ks = Object.keys(N.bld).filter(k => k !== 'honmaru' && (!N.bld[k].port || (s.port && (!p.tile || !TK.CG || TK.CG.can(p.id, ...TK.CG.unkey(p.tile), k) === true)))),   /* 420：港口要靠水的格子 */ f = frame('蓋什麼？', Math.min(560, G.LW - 40), G.LH - 30);
    const EF = { souko: '倉庫儲量', heiei: '徵兵、訓練', kobo: '攻城器具', kenkyu: '研發', kojo: '武將學習', minato: '航路、通商' };
    scrollList(f, ks.length, 40, (i, y) => { const k = ks[i], b = N.bld[k], c = TK.bldCost(k, 1, x), have = x.b.some(q => q && q.k === k);
      box(f.x + 10, y + 2, f.w - 24, 36, i % 2 ? C.row : C.row2);
      G.txt(b.n + (have ? '（已有）' : ''), f.x + 18, y + 20, 13, C.ink, 'left', G.FONT_S, 900);
      const ef = b.gold ? '金 +' + b.gold * 100 + '%／級' : b.food ? '糧 +' + b.food * 100 + '%／級' : b.wood ? '木 +' + b.wood + '／級' : b.stone ? '石 +' + b.stone + '／級' : b.iron ? '鐵 +' + b.iron + '／級' : EF[k] || '';
      G.txt(ef, f.x + 120, y + 20, 13, C.sub); G.txt(TK.costTxt(c) + '・' + TK.timeOf(1, x) + '回合', f.x + 270, y + 20, 13, TK.afford(pf(), c) ? C.ok : C.red);
      btn(f.x + f.w - 86, y + 5, 66, 30, '建造', () => { if (res(TK.build(pf(), p.id, p.slot, k, 0, p.tile))) { V.pnl = p.back; toast(b.n + ' 開工'); } }, { fs: 12, off: !!x.q, why: '已有工程進行中' }); }); }

  /* ---------- 任命城主 ---------- */
  function pLord(p) { const x = S().X[p.id], f = frame('任命「' + M.siteName(p.id) + '」城主', Math.min(520, G.LW - 40), G.LH - 30), L = [''].concat(TK.heroesOf(pf()).sort((a, b) => (TK.hs(b)[3] + TK.hs(b)[2]) - (TK.hs(a)[3] + TK.hs(a)[2])));
    scrollList(f, L.length, 40, (i, y) => { const n = L[i], h = n && D().HB[n], hs = n ? TK.hs(n) : [], cur = Object.keys(S().X).find(k => S().X[k].lord === n && n);
      box(f.x + 10, y + 2, f.w - 24, 36, i % 2 ? C.row : C.row2);
      G.txt(n || '（不設城主）', f.x + 18, y + 20, 13, C.ink, 'left', G.FONT_S, 900);
      if (h) { G.txt('政 ' + hs[3] + '　智 ' + hs[2], f.x + 150, y + 20, 13, C.gold); if (cur) G.txt('現任 ' + M.siteName(cur) + ' 城主', f.x + 250, y + 20, 13, C.dim); }
      btn(f.x + f.w - 86, y + 5, 66, 30, x.lord === n ? '現任' : '任命', () => { if (res(TK.setLord(pf(), p.id, n))) { V.pnl = p.back; if (n && TK.CL && TK.CL.scene) TK.CL.scene({ f: pf(), L: TK.D.FB[pf()].lead === n ? '' : TK.D.FB[pf()].lead, R: n, k: 'lord', v: { C: M.siteName(p.id) } }); } }, { fs: 12, off: x.lord === n && !!n }); }); }

  /* ---------- 武將一覽 ---------- */
  function lvTxt() { const s = S().F[pf()]; return TK.TT.map(k => TK.ttName(k) + s.lv[k]).join('　'); }

  /* ======================= 軍事（2A） ======================= */
  const trTxt = tr => TK.TT.filter(k => tr[k]).map(k => TK.ttName(k) + tr[k]).join(' ') || '無';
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
    G.txt('研發點　每回合 +' + gain + (fs.rp ? '　累積 ' + Math.round(fs.rp) : ''), X0, y + 8, 12, C.ink, 'left', G.FONT, 900);
    btn(X0 + W - 120, y - 4, 120, 28, '派武將研究', () => panel({ k: 'hero', title: '派誰研究？', si: 2, gain: n => '+' + TK.studyGain(F0, n) + ' 研發點', go: n => TK.study(F0, n), back: p }), { fs: 12, off: !fs.rs.length || !fs.cmd, why: !fs.rs.length ? '要先選一項研發' : '命令不足' });
    const sl = TK.techSlots(F0), sw = (W - 8 * (sl - 1)) / sl;
    for (let i = 0; i < sl; i++) { const o = fs.rs[i], x0 = X0 + i * (sw + 8), yy = y + 20;
      if (!K.nine('ui_slot_frame', x0, yy, sw, 30, 0.3)) box(x0, yy, sw, 30, C.row2, C.line);
      if (!o) { G.txt('（空）', x0 + sw / 2, yy + 15, 12, C.dim, 'center'); continue; }
      const need = TK.techCost(F0, o.n, o.to).rp, left = Math.max(0, need - o.p), et = gain ? Math.ceil(left / (gain / fs.rs.length)) : 0;
      G.txt(fit(o.n + ' Lv' + o.to, 110, 12), x0 + 10, yy + 15, 12, C.ink, 'left', G.FONT_S, 900);
      K.bar(x0 + 124, yy + 10, sw - 124 - 70, 10, o.p / need);
      G.txt(gain ? '約 ' + et + ' 回合' : '無研發點', x0 + sw - 10, yy + 15, 12, gain ? C.sub : C.red, 'right'); }
    y += 58;
    /* 分頁 */
    BR.forEach(([k, n], i) => btn(X0 + i * 90, y - 4, 86, 32, n, () => { p.br = k; p.sel = null; }, { fs: 13, on: p.br === k, icon: TK.techIcon(k, F0) }));
    y += 34;
    const L = T.list.filter(q => q.br === p.br), top = y, bot = f.y + f.h - 10;
    const card = (q, cx, cy, cw, ch) => { const st = TK.techState(F0, q.n), on = p.sel === q.n, lock = st.k === 'lock';
      if (!K.nine(lock ? 'ui_slot_lock' : 'ui_slot_frame', cx, cy, cw, ch, 0.3)) box(cx, cy, cw, ch, lock ? 'rgba(0,0,0,.25)' : C.row2, C.line);
      if (on) { const c = ctx(); c.strokeStyle = '#b8352a'; c.lineWidth = 2; G.rr(cx + 1, cy + 1, cw - 2, ch - 2, 4); c.stroke(); }
      const ly = cy + ch - 11, wide = cw >= 150;
      G.txt(fit(q.n, cw - (wide ? 46 : 14), 14), cx + 8, cy + (wide ? ch / 2 : 13), 14, lock ? '#cdbfa6' : C.ink, 'left', G.FONT_S, 900);   /* 窄卡：名稱一行、下一行等級點＋狀態；寬卡（專屬）：一行 */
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
    if (!q) return; const st = TK.techState(F0, q.n), tx = dx + 12, tw = DW - 24; let yy = dy + 16;
    if (TK.techIcon(q.br, q.fac) && K.icon(TK.techIcon(q.br, q.fac), tx + 15, yy + 6, 34)) { G.txt(fit(q.n, tw - 40, 16), tx + 38, yy, 16, C.ink, 'left', G.FONT_S, 900); yy += 18; G.txt(q.br === 'fac' ? D().FB[q.fac].n + '專屬' : (BR.find(b => b[0] === q.br) || [, ''])[1] + '・第' + '一二三四五'[q.t - 1] + '階', tx + 38, yy, 12, C.sub, 'left'); yy += 22; } else { G.txt(q.n, tx, yy, 14, C.ink, 'left', G.FONT_S, 900); yy += 20; }
    G.txt('目前　Lv' + st.lv + '／3', tx, yy, 13, C.gold, 'left', G.FONT, 900); yy += 17;
    yy += para(st.lv ? q.d[st.lv - 1] : '尚未研發', tx, yy, tw, 12, st.lv ? C.ink : C.dim, 16) * 16 + 6;
    if (st.lv < 3) { G.txt('下一級　Lv' + (st.lv + 1), tx, yy, 13, C.gold, 'left', G.FONT, 900); yy += 17; yy += para(q.d[st.lv], tx, yy, tw, 12, C.ok, 16) * 16 + 6;
      const c = TK.techCost(F0, q.n, st.lv + 1); G.txt('研發點 ' + c.rp + '　金 ' + c.gold, tx, yy, 13, fs.res.gold >= c.gold ? C.sub : C.red); yy += 17;
      if (gain && st.k === 'open') { const n = Math.ceil(Math.max(0, c.rp - (fs.rp || 0)) / gain); G.txt(n <= 1 ? '下回合完成' : '約 ' + n + ' 回合完成', tx, yy, 13, C.sub); } }
    const by = dy + dh - 40;
    if (st.k === 'lock') para(st.why, tx, by - 4, tw, 12, C.red, 16);
    else if (st.k === 'run') btn(tx, by, tw, 32, '取消研發', () => res(TK.techCancel(F0, q.n)), { fs: 13 });
    else if (st.k === 'open') { const full = fs.rs.length >= TK.techSlots(F0); btn(tx, by, tw, 32, st.lv ? '研發 Lv' + (st.lv + 1) : '開始研發', () => { if (res(TK.research(F0, q.n))) toast('開始研發「' + q.n + '」'); }, { fs: 14, main: 1, off: full || !fs.cmd, why: full ? '研發欄已滿' : '命令不足' }); } }
  /* 可捲動的區塊（拖曳捲動共用 V.sc） */
  function scrollBox(x, y, w, h, total, draw) { maxSc = Math.max(0, total - h); V.sc = Math.max(0, Math.min(maxSc, V.sc)); clip(x, y, w, h, () => draw(V.sc));
    if (maxSc > 0) { const c = ctx(), bh = Math.max(20, h * h / (h + maxSc)), by = y + (h - bh) * (V.sc / maxSc); c.fillStyle = 'rgba(133,79,11,.45)'; c.fillRect(x + w - 3, by, 3, bh); } }
  function pMil() { const f = frame('軍事：駐軍一覽', Math.min(680, G.LW - 30), G.LH - 24), ids = TK.sitesOf(pf()).sort((a, b) => (S().X[b].city - S().X[a].city) || TK.teams(S().X[b].tr) - TK.teams(S().X[a].tr)), np = S().P.filter(q => q.by === pf()).length;
    G.txt('兵種等級　' + lvTxt(), f.x + f.w - 44, f.y + 15, 12, C.sub, 'right');
    if (np) btn(f.x + f.w - 132, f.y + 4, 90, 22, '俘虜 ' + np + ' 人', () => panel({ k: 'pris', back: V.pnl }), { fs: 10, main: 1 });
    scrollList(f, ids.length, 40, (i, y) => { const id = ids[i], x = S().X[id], wd = (x.wd || []).reduce((a, w) => a + w[1], 0);
      box(f.x + 10, y + 2, f.w - 24, 36, i % 2 ? C.row : C.row2);
      G.txt(fit(M.siteName(id), 110, 13), f.x + 18, y + 20, 13, x.city ? C.gold : C.ink, 'left', G.FONT_S, 900);
      G.txt(TK.teams(x.tr) + ' 隊', f.x + 136, y + 20, 12, C.ink); G.txt(fit(trTxt(x.tr), 210, 12), f.x + 186, y + 20, 12, C.sub);
      G.txt('城防 Lv' + x.def.lv + '／' + TK.defCap(id) + (wd ? '　傷兵 ' + wd : ''), f.x + 402, y + 20, 12, C.sub);
      if (x.city) btn(f.x + f.w - 160, y + 5, 66, 30, '軍備', () => panel({ k: 'arms', id, back: V.pnl }), { fs: 12 });
      btn(f.x + f.w - 86, y + 5, 66, 30, '調兵', () => panel({ k: 'xfer', id, tr: {}, back: V.pnl }), { fs: 12 }); }); }
  function pArms(p) { const id = p.id, x = S().X[id], s = S().F[pf()], m = D().N.mil, f = frame(M.siteName(id) + '　軍備', Math.min(680, G.LW - 30), G.LH - 24), left = TK.recruitLeft(pf(), id);
    G.txt('兵營 Lv' + TK.heiei(x) + '　本回合可徵 ' + left + '／' + TK.recruitCap(pf(), x) + ' 隊　人口 ' + x.pop + '　命令 ' + s.cmd + '　兵種上限 Lv' + Math.min(5, TK.trainCap(pf())), f.x + f.w - 44, f.y + 15, 12, C.sub, 'right');
    let y = f.y + 34;
    TK.TT.forEach((k, i) => { const yy = y + i * 38, c = TK.troopCost(k, 1), need = m.xpNeed[s.lv[k]];
      box(f.x + 10, yy, f.w - 20, 35, i % 2 ? C.row : C.row2);
      G.txt(TK.ttName(k), f.x + 18, yy + 18, 14, C.ink, 'left', G.FONT_S, 900); G.txt((x.tr[k] || 0) + ' 隊', f.x + 70, yy + 18, 12, C.ok);
      G.txt('Lv' + s.lv[k] + (s.lv[k] < TK.lvMax(pf(), k) && need != null ? '（' + s.xp[k] + '／' + need + '）' : '（最高）'), f.x + 130, yy + 18, 12, C.sub); G.txt(TK.costTxt(c) + '／隊', f.x + 250, yy + 18, 12, TK.afford(pf(), c) ? C.sub : C.red);
      [1, 5, 10].forEach((n, j) => btn(f.x + 352 + j * 58, yy + 3, 52, 30, '+' + n, () => res(TK.recruit(pf(), id, k, n)), { fs: 13, off: !left || !TK.heiei(x), why: TK.heiei(x) ? '本回合已達徵兵上限' : '要先蓋兵營' }));
      btn(f.x + f.w - 84, yy + 3, 68, 30, '訓練', () => panel({ k: 'hero', title: '派誰訓練「' + TK.ttName(k) + '」？', si: 0, gain: n => '+' + TK.trainGain(id, n) + ' 經驗', go: n => TK.train(pf(), id, k, n), back: p }), { fs: 13, off: s.lv[k] >= TK.lvCap(pf(), k) || !TK.heiei(x), why: s.lv[k] >= TK.lvMax(pf(), k) ? '已達最高等級' : '已達兵種上限' }); });
    y += 6 * 38 + 6; const cap = TK.defCap(id);
    G.txt('城防 Lv' + x.def.lv + '／' + cap + (x.def.lv < cap ? '（經驗 ' + x.def.xp + '／' + m.defNeed + '）' : '（已達上限）'), f.x + 18, y + 15, 13, C.gold);
    [500, 1000].forEach((amt, j) => btn(f.x + 300 + j * 130, y, 120, 30, '投入 金' + amt, () => panel({ k: 'hero', title: '派誰負責城防？', si: 3, gain: n => '+' + TK.fortGain(amt, n, pf()) + ' 經驗', go: n => TK.fortify(pf(), id, 'gold', amt, n), back: p }), { fs: 13, off: x.def.lv >= cap || s.res.gold < amt, why: x.def.lv >= cap ? '城防已達上限' : '金不足' })); }
  function pHero(p) { const f = frame(p.title, Math.min(480, G.LW - 40), G.LH - 30), si = p.si, L = TK.heroesOf(pf()).filter(n => !S().H[n].arm).sort((a, b) => (S().H[a].busy - S().H[b].busy) || TK.hs(b)[si] - TK.hs(a)[si]);
    scrollList(f, L.length, 40, (i, y) => { const n = L[i], h = D().HB[n], hs = TK.hs(n), busy = S().H[n].busy;
      box(f.x + 10, y + 2, f.w - 24, 36, i % 2 ? C.row : C.row2);
      G.txt(n, f.x + 18, y + 20, 13, busy ? C.dim : C.ink, 'left', G.FONT_S, 900); G.txt('統 ' + hs[0] + '　政 ' + hs[3] + '　智 ' + hs[2], f.x + 150, y + 20, 13, C.gold);
      G.txt(busy ? '本回合已行動' : p.gain(n), f.x + 290, y + 20, 13, busy ? C.dim : C.ok);
      btn(f.x + f.w - 86, y + 5, 66, 30, '派遣', () => { if (res(p.go(n))) { V.pnl = p.back; toast(n + '：完成'); } }, { fs: 12, off: busy, why: '本回合已行動' }); }); }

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
    G.txt(mc.amb ? '敵軍經過時先攻（戰力 ×' + D().N.mil.ambush + '），埋伏 ' + D().N.mil.ambushT + ' 回合' : regName(D().S[p.tgt].r) + '・' + (S().X[p.tgt].o ? fname(S().X[p.tgt].o) : '野怪'), x0 + 24 + ctx().measureText(tn).width, y0 + 21, 13, '#a8977f');
    closeBtn(x0 + W - 34, y0 + 6, 26);
    const fromTxt = mc.x ? '出發：' + M.siteName(p.from) + '　' + TK.teams(mc.x.tr) + ' 隊 ▾' : '沒有可出發的據點';
    btn(x0 + W - 250, y0 + 8, 206, 30, fromTxt, () => mc.O.length > 1 && panel({ k: 'from', O: mc.O, back: p }), { fs: 12 });
    // 敵我對照
    const tr = TK.unitsTr(p.u), my = TK.power({ f: pf(), tr, H: p.u.map(u => u.n) }), sd = mc.amb ? null : TK.siteSide(p.tgt), dp = sd ? TK.power(sd) : 0, by = y0 + 44;
    G.txt('我軍 ' + TK.teams(tr) + ' 隊', x0 + 20, by + 7, 13, C.ink);
    const bx = x0 + 110, bw = W - 300; c.fillStyle = '#3a2a22'; G.rr(bx, by, bw, 14, 7); c.fill();
    if (sd) { const k = my + dp ? my / (my + dp) : 0.5; c.fillStyle = my >= dp * 1.2 ? '#7fae5a' : my >= dp ? '#c9a45c' : '#b8352a'; G.rr(bx, by, bw * k, 14, 7); c.fill();
      G.txt(dp ? (my >= dp * 1.2 ? '有把握' : my >= dp ? '勢均力敵' : '兵力不足') + '（' + (my / dp).toFixed(2) + ' 倍）' : '空城', bx + bw / 2, by + 7.5, 13, '#fff', 'center', G.FONT, 900);
      G.txt(fit('守軍 ' + TK.teams(sd.tr) + ' 隊・城防 Lv' + sd.def + (sd.H.length ? '・' + sd.H.slice(0, 2).join('、') : ''), x0 + W - (bx + bw + 12) - 12, 12), bx + bw + 12, by + 7, 13, '#e0a090'); }
    else { c.fillStyle = '#6a8fb0'; G.rr(bx, by, bw * Math.min(1, TK.teams(tr) / 60), 14, 7); c.fill(); }
    // 武將卡
    const n = 5, gap = 8, cw = (W - 32 - gap * (n - 1)) / n, cy = by + 26, ch = H - (cy - y0) - 52;
    for (let i = 0; i < n; i++) { const cx = x0 + 16 + i * (cw + gap), u = p.u[i];
      if (i >= mc.maxG) { c.strokeStyle = 'rgba(90,70,48,.6)'; c.setLineDash([4, 4]); G.rr(cx + .5, cy + .5, cw - 1, ch - 1, 4); c.stroke(); c.setLineDash([]); G.txt('—', cx + cw / 2, cy + ch / 2, 13, '#5a4630', 'center'); continue; }
      if (!u) { c.strokeStyle = 'rgba(201,164,92,.6)'; c.setLineDash([5, 4]); G.rr(cx + .5, cy + .5, cw - 1, ch - 1, 4); c.stroke(); c.setLineDash([]);
        G.txt('＋ 武將', cx + cw / 2, cy + ch / 2, 13, '#c9a45c', 'center', G.FONT_S, 900);
        if (reg) B.push({ x: cx, y: cy, w: cw, h: ch, t: 'slot' + i, f: () => panel({ k: 'pickGen', back: p }) }); continue; }
      if (!K.nine('ui_slot_frame', cx, cy, cw, ch, 0.35)) box(cx, cy, cw, ch, WS.paper, WS.gold, 4);
      /* 武將卡：頭像 → 名字 → 統率／武力／可帶 → 帶的兵種（六選一）→ 隊數 →（蒼真）武器 */
      const WP = (D().SKL[u.n] || {}).wpns, ph = Math.min(cw - 12, ch * 0.36), pz = ph - 4, px = cx + (cw - pz) / 2;
      { const g = c.createLinearGradient(0, cy + 6, 0, cy + 6 + ph); g.addColorStop(0, '#3a2a1c'); g.addColorStop(1, '#1e140c'); c.fillStyle = g; G.rr(cx + 6, cy + 6, cw - 12, ph, 4); c.fill(); }   /* 頭像整張放進框內，左右留深色底 */
      TK.PORT.draw(u.n, px, cy + 8, pz, pz, 1); if (!K.nine('ui_portrait_frame', px - 3, cy + 5, pz + 6, pz + 6, 0.3)) { c.strokeStyle = '#c9a45c'; c.lineWidth = 1.5; c.strokeRect(px - .5, cy + 7.5, pz + 1, pz + 1); }
      let yy = cy + ph + 20; const hs = TK.hs(u.n), lt = TK.leadTeams(u.n);
      G.txt(fit(u.n, cw - 12, 13), cx + cw / 2, yy, 13, WS.ink, 'center', G.FONT_S, 900); yy += 16;
      G.txt('統率 ' + hs[0] + '　武力 ' + hs[1], cx + cw / 2, yy, 13, WS.sub, 'center'); yy += 12;
      G.txt('兵種', cx + 9, yy + 2, 13, WS.brown, 'left', G.FONT_S, 900); yy += 8;
      const tw = (cw - 18 - 8) / 3;
      TK.TT.forEach((k, j) => { const bx = cx + 9 + (j % 3) * (tw + 4), by2 = yy + Math.floor(j / 3) * 22, on = u.k === k, av = on ? u.c + mc.left(k) : mc.left(k);
        btn(bx, by2, tw, 19, TK.ttName(k), () => { if (on || av <= 0) return; u.k = k; u.c = Math.max(0, Math.min(lt, Math.max(u.c, 1), mc.left(k))); }, { fs: 12, on, off: !on && av <= 0, why: TK.ttName(k) + '沒有兵' }); if (on) { c.strokeStyle = '#b8352a'; c.lineWidth = 2; G.rr(bx - 1, by2 - 1, tw + 2, 21, 4); c.stroke(); } });   /* 選中的兵種：紅框 */
      yy += 50; const mx = Math.max(0, Math.min(lt, u.c + mc.left(u.k)));
      slider(cx + 14, yy, cw - 28, u.c, mx, v => { u.c = v; }); yy += 20;
      G.txt(TK.ttName(u.k) + '　' + u.c + '／' + lt + ' 隊', cx + cw / 2, yy, 13, u.c ? WS.ink : WS.red, 'center', G.FONT, 900);
      if (WP) { const ks2 = Object.keys(WP); u.w = u.w || (ks2.includes(((G.SAVE.data || {}).rpg || {}).weapon) ? G.SAVE.data.rpg.weapon : ks2[0]); yy += 13;
        const iw = ks2.indexOf(u.w), go = d => { u.w = ks2[(iw + d + ks2.length) % ks2.length]; };
        G.txt('武器', cx + 9, yy + 10, 13, WS.brown, 'left', G.FONT_S, 900);
        arrow(cx + 38, yy, 22, 20, -1, () => go(-1)); G.txt(WP[u.w].n, cx + (38 + 22 + cw - 31) / 2, yy + 10.5, 13, WS.ink, 'center', G.FONT_S, 900); arrow(cx + cw - 31, yy, 22, 20, 1, () => go(1)); }
      { const rx = cx + cw - 15, ry = cy + 15; c.fillStyle = 'rgba(26,15,12,.82)'; c.beginPath(); c.arc(rx, ry, 9, 0, 7); c.fill(); c.strokeStyle = '#c9a45c'; c.lineWidth = 1; c.stroke(); G.txt('×', rx, ry + 1, 13, '#efe6d2', 'center', G.FONT, 900); if (reg) B.push({ x: rx - 11, y: ry - 11, w: 22, h: 22, t: 'rm' + i, f: () => { p.u.splice(i, 1); } }); } }   /* 移除這位武將 */
    // 底列
    const fy = y0 + H - 40, food = TK.marchCost(tr), pa = mc.x && TK.path(D().S[p.from].r, mc.tgtR);
    G.txt('兵糧 ' + food + '／' + Math.floor(sF.res.food), x0 + 20, fy + 6, 13, food > sF.res.food ? '#e0705c' : '#cdbfa6'); G.txt(fit(pa ? '行軍 ' + Math.max(1, TK.eta({ f: pf(), path: pa, i: 0 })) + ' 回合' + (pa.length > 1 ? '（' + pa.map(regName).join(' → ') + '）' : '（同區，本回合結算）') : '', W - 420, 12), x0 + 20, fy + 24, 12, '#cdbfa6');
    { const WI = (D().N.warItem || {}).list || {}; if (p.wi === undefined) p.wi = (sF.wiLast || []).filter(k => (sF.wi || {})[k] > 0); const lab = p.wi.length ? p.wi.map(k => WI[k].n).join('、') : '不帶';   /* 戰前道具：選 2 種帶進合戰 */
      btn(x0 + W - 400, fy, 160, 30, '道具：' + lab, () => panel({ k: 'wisel', back: p }), { fs: 12, off: !Object.keys(sF.wi || {}).some(k => sF.wi[k] > 0), why: '沒有道具（貿易「軍需」可以買）' }); }
    btn(x0 + W - 230, fy, 96, 28, '自動配兵', () => { p.u = []; const hs = TK.freeHeroes(pf()).sort((a, b) => TK.hs(b)[0] - TK.hs(a)[0]).slice(0, mc.maxG); for (const n of hs) { addGen(p, n); if (marchCtx(p).left(p.u[p.u.length - 1].k) <= 0 && !TK.TT.some(k => marchCtx(p).left(k) > 0)) break; } p.u = p.u.filter(u => u.c > 0); }, { fs: 12 });
    const go = () => { const r = TK.march(pf(), p.from, p.tgt, p.u, mc.amb ? 'amb' : 'atk', p.reg); if (typeof r === 'string') return toast(r); if (p.wi && p.wi.length) { r.wi = p.wi.slice(); sF.wiLast = p.wi.slice(); } V.pnl = null; V.army = r.id; toast(mc.amb ? '部隊出發埋伏' : '出陣！'); };
    sealBtn(x0 + W - 124, fy - 4, 108, 36, mc.amb ? '出發' : '出陣', go); }
  /* 左右箭頭（畫三角形，不用字） */
  function arrow(x, y, w, h, d, f) { const c = ctx(); if (!K.h3('ui_btn_wood_n', x, y, w, h)) box(x, y, w, h, '#d9a868', '#6a4a20'); const mx = x + w / 2, my = y + h / 2; c.fillStyle = WOOD; c.beginPath(); c.moveTo(mx + d * 4, my); c.lineTo(mx - d * 3, my - 5); c.lineTo(mx - d * 3, my + 5); c.closePath(); c.fill(); if (reg) B.push({ x, y, w, h, t: 'arr', f }); }
  function sealBtn(x, y, w, h, label, f, fs) { if (!K.fix('ui_btn_seal', x, y, w, h)) { const c = ctx(); c.fillStyle = WS.red; G.rr(x, y, w, h, 4); c.fill(); }   /* 朱印主鈕；窄的時候字拆兩行 */
    const z = fs || 14; if (label.length > 3 && w < 80) { const m = Math.ceil(label.length / 2); G.txt(label.slice(0, m), x + w / 2, y + h / 2 - z * 0.55, z, '#fbeee0', 'center', G.FONT_S, 900); G.txt(label.slice(m), x + w / 2, y + h / 2 + z * 0.65, z, '#fbeee0', 'center', G.FONT_S, 900); }
    else G.txt(label, x + w / 2, y + h / 2 + 1, z, '#fbeee0', 'center', G.FONT_S, 900);
    if (reg) B.push({ x, y, w, h, t: label, f }); }
  function pFrom(p) { const f = frame('從哪裡出發？', Math.min(460, G.LW - 40), G.LH - 30);
    scrollList(f, p.O.length, 40, (i, y) => { const [id, pa] = p.O[i]; btn(f.x + 14, y + 5, f.w - 28, 30, M.siteName(id) + '　' + TK.teams(S().X[id].tr) + ' 隊　行軍 ' + Math.max(1, TK.eta({ f: pf(), path: pa, i: 0 })) + ' 回合', () => { p.back.from = id; p.back.u = []; V.pnl = p.back; }, { fs: 12, on: p.back.from === id }); }); }
  function pPickGen(p) { const m = p.back, used = m.u.map(u => u.n), L = TK.freeHeroes(pf()).filter(n => !used.includes(n)).sort((a, b) => TK.hs(b)[0] - TK.hs(a)[0]), f = frame('選擇出陣武將', Math.min(560, G.LW - 30), G.LH - 24);
    scrollList(f, L.length, 40, (i, y) => { const n = L[i], hs = TK.hs(n);
      box(f.x + 10, y + 2, f.w - 24, 36, i % 2 ? C.row : C.row2);
      TK.PORT.draw(n, f.x + 14, y + 5, 30, 30);
      G.txt(n, f.x + 52, y + 20, 13, C.ink, 'left', G.FONT_S, 900);
      G.txt('統率 ' + hs[0] + '　武力 ' + hs[1] + '　智力 ' + hs[2], f.x + 190, y + 20, 13, C.sub);
      G.txt('可帶 ' + TK.leadTeams(n) + ' 隊', f.x + f.w - 150, y + 20, 13, C.gold, 'left', G.FONT, 900);
      btn(f.x + f.w - 66, y + 9, 48, 30, '選擇', () => { addGen(m, n); V.pnl = m; }, { fs: 12, main: 1 }); }); }

  /* 選戰前道具（最多 2 種） */
  function pWisel(p) { const sF = S().F[pf()], WI = (D().N.warItem || {}).list || {}, ks = Object.keys(WI), m = p.back, mx = (D().N.warItem || {}).max || 2, f = frame('帶進合戰的道具（最多 ' + mx + ' 種）', Math.min(520, G.LW - 40), 70 + ks.length * 40);
    m.wi = m.wi || []; ks.forEach((k, i) => { const y = f.y + 40 + i * 40, n = (sF.wi || {})[k] || 0, on = m.wi.includes(k); box(f.x + 12, y, f.w - 24, 36, on ? 'rgba(201,164,92,.28)' : i % 2 ? C.row : C.row2);
      G.txt(WI[k].n, f.x + 24, y + 18, 14, n ? C.ink : C.dim, 'left', G.FONT_S, 900); G.txt('持有 ' + n, f.x + 120, y + 18, 12, n ? C.sub : C.dim); G.txt(fit(WI[k].d, f.w - 320, 12), f.x + 190, y + 18, 12, C.sub);
      btn(f.x + f.w - 100, y + 3, 76, 30, on ? '不帶' : '帶', () => { if (on) m.wi = m.wi.filter(q => q !== k); else if (m.wi.length < mx) m.wi.push(k); else toast('最多帶 ' + mx + ' 種'); }, { fs: 13, on, off: !n && !on, why: '沒有這個道具' }); }); }
  function pXfer(p) { const id = p.id, x = S().X[id], r0 = D().S[id].r, f = frame('調兵：' + M.siteName(id), Math.min(620, G.LW - 30), G.LH - 24);
    const T = TK.sitesOf(pf()).filter(q => q !== id && (D().S[q].r === r0 || D().R[r0].adj.includes(D().S[q].r))).slice(0, 10); if (!p.to && T.length) p.to = T[0];
    const top = f.y + 36, cw = (f.w - 30) / 2; G.txt('調到', f.x + 10, top, 13, C.gold);
    T.forEach((q, i) => btn(f.x + 10, top + 12 + i * 36, Math.min(cw, 180), 32, fit(M.siteName(q), 110, 13) + '　' + TK.teams(S().X[q].tr) + '隊', () => { p.to = q; }, { fs: 13, on: p.to === q }));
    if (!T.length) G.txt('附近沒有己方據點', f.x + 10, top + 24, 12, C.red);
    const c3 = f.x + 20 + cw; G.txt('兵力（' + TK.teams(p.tr) + ' 隊）', c3, top, 13, C.gold);
    TK.TT.forEach((k, i) => { const have = x.tr[k] || 0, cur = p.tr[k] || 0, yy = top + 12 + i * 36; if (!have) return; const set = v => { p.tr[k] = Math.max(0, Math.min(have, v)); if (!p.tr[k]) delete p.tr[k]; };
      G.txt(TK.ttName(k) + ' ' + cur + '／' + have, c3, yy + 16, 14, C.ink); btn(c3 + cw - 158, yy, 42, 32, '－5', () => set(cur - 5), { fs: 13 }); btn(c3 + cw - 110, yy, 42, 32, '+5', () => set(cur + 5), { fs: 13 }); btn(c3 + cw - 62, yy, 60, 32, '全部', () => set(have), { fs: 13 }); });
    btn(f.x + f.w - 130, f.y + f.h - 42, 116, 32, '調動', () => { if (res(TK.transfer(pf(), id, p.to, p.tr))) { toast('已調動 ' + TK.teams(p.tr) + ' 隊'); p.tr = {}; } }, { main: 1, fs: 14, off: !p.to || !TK.teams(p.tr), why: '先選目的地和兵力' }); }

  function repTxt(e) { const fn = f => (f ? fname(f) : '野怪');
    if (e.k === 'field') return (e.amb ? '埋伏戰' : '野戰') + '（' + regName(e.r) + '）：' + fn(e.a) + ' 對 ' + fn(e.b) + ' → ' + fn(e.win) + ' 勝';
    if (e.k === 'siege') return (e.win === e.a ? '攻下 ' : '守住 ') + M.siteName(e.id) + '：' + fn(e.a) + ' 攻 ' + fn(e.b) + (e.win === e.a ? '，' + fn(e.a) + ' 占領' : '，' + fn(e.a) + ' 撤退');
    if (e.k === 'cap') return '俘虜：' + e.n + ' 被 ' + fn(e.by) + ' 生擒';
    if (e.k === 'hurt') return '負傷：' + e.n + ' 在戰場上倒下，休養 2 回合';
    if (e.k === 'fall') return fn(e.f) + ' 滅亡';
    if (e.k === 'move') return fn(e.f) + ' 主城失守，遷往 ' + M.siteName(e.to);
    if (e.k === 'exp') return (e.m === 'trial' ? '試煉' : '探索') + '　' + M.siteName(e.id) + '：' + (e.win ? (e.m === 'trial' ? '通過' : '清除完成') : '清掉 ' + e.done + '／' + e.n + ' 波') + (e.txt ? '　' + e.txt : '');
    return ''; }
  function pReport(p) { const f = frame('戰報　' + TK.timeTxt(), Math.min(560, G.LW - 40), G.LH - 30), np = S().P.filter(q => q.by === pf()).length;
    scrollList(f, p.L.length, 40, (i, y) => { const e = p.L[i], good = e.win === pf() || (e.k === 'cap' && e.by === pf()) || (e.k === 'fall' && e.f !== pf()), col = good ? C.ok : e.k === 'fall' ? C.gold : C.red;
      box(f.x + 12, y + 2, f.w - 28, 36, i % 2 ? C.row : C.row2); ctx().fillStyle = col; ctx().fillRect(f.x + 12, y + 2, 4, 26);
      G.txt(fit(repTxt(e), f.w - 50, 12), f.x + 24, y + 20, 13, C.ink, 'left', G.FONT, 700); });
    if (np) btn(f.x + f.w - 132, f.y + 4, 90, 22, '俘虜處置', () => panel({ k: 'pris' }), { fs: 10, main: 1 }); }
  function tap(p) { for (let i = B.length - 1; i >= 0; i--) if (hit(p, B[i])) { if (B[i].f) B[i].f(p); return; }
    { let bi = -1, bd = 10; for (let i = B.length - 1; i >= 0; i--) { const b = B[i]; if (!b.f || !b.b) continue; const dx = Math.max(b.x - p.x, 0, p.x - b.x - b.w), dy = Math.max(b.y - p.y, 0, p.y - b.y - b.h), d = Math.hypot(dx, dy); if (d < bd) { bd = d; bi = i; } } if (bi >= 0) { B[bi].f(p); return; } }   /* 按鈕外圍 10px 也算按到（最近的那顆） */
    if (V.pnl) { const b = V.pnlBox; if (b && !hit(p, b)) closePanel(); return; }
    const ar = M.pickArmy(p); if (ar) { V.army = ar; return; } V.army = null;
    if (V.scr === 'world') { const r = TK.MAP.pickRegion(p); if (r) { if (V.wsel === r) goRegion(r); else V.wsel = r; } return; }
    if (V.scr === 'region') { const e = M.pickExit(V.reg, p); if (e) { const from = V.reg; if (e.length === 1) goRegion(e[0], null, from); else panel({ k: 'exit', to: e, from }); return; }
      const s = M.pickSite(V.reg, p); V.site = s || null; } }
  /* ======================= 輸入 ======================= */
  U.down = function (p, id) { if (TK.CTRL && TK.CTRL.down(p, id)) return;   /* 親自操作：搖桿、8 鍵、頭像、軍令 */
    for (let i = B.length - 1; i >= 0; i--) if (B[i].drag && hit(p, B[i])) { V.drag = B[i]; B[i].drag(p.x); return; }
    ptr.set(id, { x: p.x, y: p.y, sx: p.x, sy: p.y, mv: 0 });
    if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) }; } };
  U.move = function (p, id) { if (TK.CTRL && TK.CTRL.move(p, id)) return; if (V.drag) { V.drag.drag(p.x); return; } const q = ptr.get(id); if (!q) return; const dx = p.x - q.x, dy = p.y - q.y; q.x = p.x; q.y = p.y;
    if (Math.hypot(p.x - q.sx, p.y - q.sy) > 6) q.mv = 1; if (!q.mv) return;
    if (pinch && ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y); const ez = (V.pnl && U.ext[V.pnl.k] && U.ext[V.pnl.k].zoom) || (V.pnl && V.pnl.k === 'war' && TK.WAR && TK.BAT.b && !TK.BAT.b.ctl ? TK.WAR.zoom : null);   /* 觀戰可雙指縮放（親自操作時雙指是搖桿＋按鍵，不縮放） */ if (ez && pinch.d > 0) ez(d / pinch.d, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }); else if (!V.pnl && V.scr !== 'sel' && pinch.d > 0) M.zoom(d / pinch.d, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }); pinch.d = d; return; }
    if (V.pnl && V.pnl.k === 'war') { if (TK.WAR && TK.WAR.pan) TK.WAR.pan(dx, dy); return; }   // 大合戰：左右拖曳看戰場
    if (V.pnl && U.ext[V.pnl.k] && U.ext[V.pnl.k].pan) { U.ext[V.pnl.k].pan(dx, dy, p); return; }   // 城內畫面：拖曳平移（419）
    if (V.pnl) { V.sc = Math.max(0, Math.min(maxSc, V.sc - dy)); return; }
    if (V.scr === 'world' || V.scr === 'region') M.pan(dx, dy); };
  U.up = function (p, id) { if (TK.CTRL && TK.CTRL.up(p, id)) return; const er = V.pnl && U.ext[V.pnl.k] && U.ext[V.pnl.k].rel; if (er) er();   /* 419：放開後的慣性 */ if (V.drag) { V.drag = null; return; } const q = ptr.get(id); ptr.delete(id); if (ptr.size < 2) pinch = null; if (!q || q.mv) return; tap(p); };
  U.wheel = function (p, dy) { const ez = (V.pnl && U.ext[V.pnl.k] && U.ext[V.pnl.k].zoom) || (V.pnl && V.pnl.k === 'war' && TK.WAR ? TK.WAR.zoom : null); if (ez && !(V.pnl.sel && p.x > G.LW - 290)) { ez(dy < 0 ? 1.12 : 1 / 1.12, p); return; } if (V.pnl) { V.sc = Math.max(0, Math.min(maxSc, V.sc + dy)); return; } if (V.scr === 'world' || V.scr === 'region') M.zoom(dy < 0 ? 1.12 : 1 / 1.12, p); };
  U.key = function (k) { if (TK.CTRL && TK.CTRL.key(k)) return; if (k !== 'escape') { if (k === 'enter' && V.scr !== 'sel' && !V.pnl) endTurn(); return; }
    if (V.pnl) closePanel(); else if (V.scr === 'region') goWorld(V.reg); else if (V.scr === 'world') panel({ k: 'sys' }); };
  U._tap = tap; U._B = () => B;   // 測試用
  U.h = { frame, btn, sealBtn, box, fit, closeBtn };   // 給 414 戰鬥畫面共用
})();
