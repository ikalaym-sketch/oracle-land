/* ==========================================================================
 * 檔案    : js/413_tk_ui.js
 * 版本    : r3.814.0  (2026-12-19)　天下爭霸：即時戰鬥畫面可左右拖曳（大合戰）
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
  let B = [], reg = true; const ptr = new Map(); let pinch = null, maxSc = 0;
  const ctx = () => G.ctx, S = () => TK.S, D = () => TK.D, pf = () => TK.S.pf;
  const toast = t => G.UI.toast(t);
  const res = r => (r === true ? true : (toast(r), false));

  /* ---------- 小工具 ---------- */
  function box(x, y, w, h, fill, line, r) { const c = ctx(); c.fillStyle = fill; G.rr(x, y, w, h, r || 4); c.fill(); if (line) { c.strokeStyle = line; c.lineWidth = 1; G.rr(x + .5, y + .5, w - 1, h - 1, r || 4); c.stroke(); } }
  function btn(x, y, w, h, label, f, o) { o = o || {}; const off = !!o.off, im = off ? 'ui_btn_wood_off' : (o.on || o.main) ? 'ui_btn_wood_sel' : 'ui_btn_wood_n';   /* 木札按鈕（一般／選中／停用） */
    if (!K.h3(im, x, y, w, h)) box(x, y, w, h, off ? '#8a8378' : o.on || o.main ? '#e8b860' : '#d9a868', '#6a4a20', o.r);
    const s = o.fs || 11, ic = o.icon && h >= 20 ? Math.min(h - 6, 20) : 0; if (ic) K.icon(o.icon, x + 10 + ic / 2, y + h / 2, ic);
    G.txt(fit(label, w - 14 - ic, s), x + w / 2 + ic / 2, y + h / 2 + 1, s, off ? '#4a4a48' : WOOD, 'center', G.FONT, 900);
    if (reg && f) B.push({ x, y, w, h, t: label, f: off && !o.offTap ? (o.why ? () => toast(o.why) : null) : f }); }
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

  U.step = function () { if (V.pnl && V.pnl.k === 'war' && TK.WAR) TK.WAR.step(); };

  /* ======================= 繪製 ======================= */
  U.draw = function () { B = []; const c = ctx(); c.fillStyle = '#0d0b10'; c.fillRect(0, 0, G.LW, G.LH);
    if (V.pnl && V.pnl.k === 'war') { reg = true; drawPanel(); return; }   // 即時戰鬥：只畫戰場
    if (V.scr === 'sel') { reg = !V.pnl; drawSel(); reg = true; if (V.pnl) drawPanel(); return; }
    if (!S()) { U.open('sel'); return; }
    reg = !V.pnl;
    for (const a of S().A) a._s = null;
    if (V.scr === 'world') { M.drawWorld(V.wsel); M.drawArmiesWorld(V.army); } else { M.drawRegion(V.reg, V.site); M.drawArmiesRegion(V.reg, V.army); }
    drawHud(); if (V.scr === 'region') drawRegionBar(); if (V.site && V.scr === 'region') drawCard(V.site); if (V.army && S().A.some(a => a.id === V.army)) drawArmyCard(V.army); else if (V.scr === 'world' && V.wsel) drawRegCard(V.wsel);
    reg = true; if (V.pnl) drawPanel(); };

  /* ---------- 選勢力 ---------- */
  function drawSel() { const c = ctx(), F = D().F, cols = G.LW > 760 ? 6 : 5, gap = 8, x0 = 16 + G.SAFE.l, w = (G.LW - x0 * 2 - gap * (cols - 1)) / cols, y0 = 50;
    const bg = M.img('tenka_world'); if (bg) { const k = Math.max(G.LW / 1792, G.LH / 1024); c.drawImage(bg, (G.LW - 1792 * k) / 2, (G.LH - 1024 * k) / 2, 1792 * k, 1024 * k); } c.fillStyle = 'rgba(10,6,4,.62)'; c.fillRect(0, 0, G.LW, G.LH);
    if (!K.h3('ui_title_plate', x0, 8, 260, 34)) box(x0, 8, 260, 34, '#1a0f0c', '#c9a45c'); G.txt('天下爭霸　選擇勢力', x0 + 130, 25.5, 15, '#f0d896', 'center', G.FONT_S, 900);
    G.txt('開局只有首都是城，其餘領地是據點', G.LW - x0, 20, 10, K.L.sub, 'right'); G.txt('第 14 區、風之海岸由野怪占領', G.LW - x0, 35, 10, K.L.sub, 'right');
    const rows = Math.ceil(F.length / cols), hh = Math.min(58, (G.LH - y0 - 58 - gap * (rows - 1)) / rows);
    F.forEach((f, i) => { const x = x0 + (i % cols) * (w + gap), y = y0 + Math.floor(i / cols) * (hh + gap), on = V.pick === f.id;
      if (!K.nine('ui_slot_frame', x, y, w, hh, 0.35)) box(x, y, w, hh, '#efe6d2', '#c9a45c');
      if (on) { const g = ctx(); g.strokeStyle = '#b8352a'; g.lineWidth = 2; G.rr(x + 1, y + 1, w - 2, hh - 2, 5); g.stroke(); }
      M.crest(x + 20, y + hh / 2, 13, f.col, M.crestOf(f.id));
      G.txt(fit(f.n, w - 44, 13), x + 39, y + hh * 0.3, 13, K.P.ink, 'left', G.FONT_S, 900);
      G.txt(fit(f.lead, w - 44, 10), x + 39, y + hh * 0.56, 10, K.P.sub);
      G.txt(PERS[f.pers] + '・' + f.reg.length + ' 區', x + 39, y + hh * 0.8, 10, K.P.acc);
      if (reg) B.push({ x, y, w, h: hh, t: f.n, f: () => { V.pick = f.id; } }); });
    const by = G.LH - 46 - G.SAFE.b, f = V.pick && D().FB[V.pick];
    K.lacquer(x0, by - 4, G.LW - x0 * 2, 42);
    if (f) { const hs = D().H.filter(h => h.f === f.id).map(h => h.n).filter(n => n !== f.lead);
      G.txt('君主　' + f.lead, x0 + 14, by + 8, 11, '#f0d896', 'left', G.FONT_S, 900); G.txt(fit('武將　' + hs.join('、'), G.LW - x0 * 2 - 400, 10), x0 + 14, by + 25, 10, K.L.sub); }
    else G.txt('點一個勢力看詳情', x0 + 14, by + 16, 11, K.L.sub);
    btn(G.LW - x0 - 150, by + 2, 140, 30, f ? '以「' + f.n + '」開始' : '開始', () => { TK.newGame(V.pick, (Date.now() & 0x7fffffff) || 7); TK.save('auto'); U.open('world'); toast(TK.timeTxt() + '　' + D().FB[pf()].n + ' 起兵'); }, { main: 1, off: !f, why: '先選一個勢力', fs: 12 });
    btn(G.LW - x0 - 252, by + 2, 96, 30, '讀取存檔', () => panel({ k: 'load' }), { fs: 11 });
    btn(G.LW - x0 - 344, by + 2, 86, 30, '返回首頁', () => TK.exit(), { fs: 11 }); }

  /* ---------- 頂列、指令列 ---------- */
  function drawHud() { const fs = S().F[pf()], f = D().FB[pf()], y = 2 + G.SAFE.t, x0 = 4 + G.SAFE.l, W = G.LW - x0 * 2;
    if (!K.h3('ui_topbar', x0, y, W, 30)) box(x0, y, W, 30, 'rgba(26,15,12,.92)', '#c9a45c');
    M.crest(x0 + 18, y + 15, 11, f.col, M.crestOf(f.id));
    G.txt(TK.timeTxt(), x0 + 38, y + 15.5, 12, '#f0d896', 'left', G.FONT_S, 900);
    let x = x0 + 250; K.iconL('icon_st_cmd', x + 8, y + 15, 20); G.txt(fs.cmd + '／' + TK.cmdMax(pf()), x + 20, y + 15.5, 12, fs.cmd ? K.L.ink : K.L.ng, 'left', G.FONT, 900); x += 66;
    const IC = { gold: 'icon_gold', food: 'icon_food', wood: 'icon_wood', stone: 'icon_stone', iron: 'icon_iron' };
    for (const r of TK.RES) { if (!K.iconL(IC[r], x + 9, y + 15, 20)) G.txt(TK.RN[r], x + 9, y + 15.5, 11, K.L.acc, 'center'); G.txt(String(Math.floor(fs.res[r])), x + 22, y + 15.5, 12, K.L.ink, 'left', G.FONT, 900); x += r === 'gold' || r === 'food' ? 82 : 70; }
    btn(G.LW - x0 - 62, y + 4, 56, 22, '系統', () => panel({ k: 'sys' }), { fs: 11, icon: 'icon_cmd_system' });
    const bw = 62, gap = 4, L = [['內政', 'icon_cmd_naisei', () => panel({ k: 'list' })], ['人事', 'icon_cmd_jinji', () => panel({ k: 'heroes' })], ['外交', 'icon_cmd_gaiko'], ['軍事', 'icon_cmd_gunji', () => panel({ k: 'mil' })], ['出征', 'icon_cmd_shussei', () => toast('點選敵方據點出征')]], by = G.LH - 32 - G.SAFE.b;
    let bx = G.LW - x0 - (bw + gap) * L.length - 70;
    for (const [n, ic, fn] of L) { btn(bx, by, bw, 28, n, fn, { off: !fn, fs: 11, icon: ic }); bx += bw + gap; }
    sealBtn(G.LW - x0 - 64, by - 18, 60, 46, '結束回合', endTurn, 11); }
  function endTurn() { const ev = TK.next(); if (!ev) { if (S().pend && S().pend.length && TK.WAR) TK.WAR.next(); return; }
    if (S().pend && S().pend.length && TK.WAR) { TK.WAR.ev = (S().rep || []).slice(); TK.WAR.next(); }   // 跟我方有關的仗：先一場場選觀戰／快進，打完再一起看戰報
    else if (S().rep && S().rep.length) panel({ k: 'report', L: S().rep.slice() }); else if (S().P.some(q => q.by === pf())) panel({ k: 'pris' }); const msgs = ev.map(([id, q]) => M.siteName(id) + '：' + qName(q) + ' 完成'); toast(TK.timeTxt() + (msgs.length ? '　' + msgs.slice(0, 2).join('、') + (msgs.length > 2 ? ' 等' + msgs.length + '項' : '') : '')); }
  function qName(q) { const n = TK.D.N.bld; return q.k === 'b' ? n[q.b].n + ' Lv' + q.to : q.k === 'hm' ? '本丸 Lv' + q.to : q.k === 'pb' ? '產出建物 Lv' + q.to : q.k === 'lv' ? '據點 Lv' + q.to : '升為分城'; }
  function drawRegionBar() { const x0 = 6 + G.SAFE.l, y = 36 + G.SAFE.t, R = D().R[V.reg];
    btn(x0, y, 70, 26, '← 天下', () => goWorld(V.reg), { fs: 11 });
    const tw = 210; if (!K.h3('ui_title_plate', x0 + 74, y - 2, tw, 30)) box(x0 + 74, y - 2, tw, 30, '#1a0f0c', '#c9a45c');
    G.txt(fit(R.n + '　' + ownTxt(V.reg), tw - 44, 12), x0 + 74 + tw / 2, y + 13, 12, '#f0d896', 'center', G.FONT_S, 900); }

  /* ---------- 資訊卡（左下，卷軸）：左欄標籤＋右欄數值，按鈕放右側 ---------- */
  function scroll(rows, w) { const h = Math.round((34 + rows * 15) / 0.66), cx = 4 + G.SAFE.l, cy = G.LH - h - 36 - G.SAFE.b; if (!K.h3('ui_scroll_card', cx, cy, w, h)) box(cx, cy, w, h, '#efe6d2', '#5a3a20', 6); return { x: cx + Math.round(h * 0.215) + 4, y: cy + Math.round(h * 0.165) + 2, cx, cy, w, h }; }   // 卷軸紙面＝上下各留 16.5%、左右各留軸寬
  function kv(r, i, k, v, col) { const y = r.y + 24 + i * 15; G.txt(k, r.x, y, 10, K.P.dim); G.txt(v, r.x + 40, y, 10, col || K.P.ink, 'left', G.FONT, 700); }
  function cardClose(r, f) { const s = 20, x = r.cx + r.w - Math.round(r.h * 0.215) - s + 2, y = r.cy + Math.round(r.h * 0.12); if (!K.fix('ui_btn_close', x, y, s, s)) box(x, y, s, s, '#1a0f0c', '#c9a45c', s / 2); G.txt('×', x + s / 2, y + s / 2 + 1, 11, '#efe6d2', 'center', G.FONT, 900); if (reg) B.push({ x, y, w: s, h: s, t: '×', f }); }
  function drawCard(id) { const s = D().S[id], x = S().X[id], inc = TK.siteIncome(id), rows = x.city ? 6 : 5, r = scroll(rows, 340), bx = r.cx + r.w - Math.round(r.h * 0.215) - 66;
    G.txt(fit(M.siteName(id), 170, 14), r.x, r.y + 6, 14, K.P.ink, 'left', G.FONT_S, 900);
    G.txt(fname(x.o) + '・' + (x.city ? (x.cap ? '主城' : '分城') : '據點'), r.x + 172, r.y + 7, 10, x.o === pf() ? K.P.ok : K.P.ng, 'right');
    let i = 0;
    kv(r, i++, x.city ? '本丸' : '等級', x.city ? 'Lv' + x.hm + '　治安 ' + Math.round(x.dev.sec) : 'Lv' + x.lv + '　產物 ' + s.prod + (s.port ? '・港' : '') + '　產出建物 Lv' + x.pb);
    kv(r, i++, '人口', x.pop + '／' + TK.popCap(x));
    kv(r, i++, '收入', fit(TK.RES.filter(q => inc[q]).map(q => TK.RN[q] + inc[q]).join('　') || '無', 130, 10), K.P.ok);
    kv(r, i++, '駐軍', fit(TK.teams(x.tr) + ' 隊（' + (TK.TT.filter(k => x.tr[k]).map(k => TK.ttName(k) + x.tr[k]).join(' ') || '—') + '）', 130, 10));
    kv(r, i++, '城防', 'Lv' + x.def.lv + (x.q ? '　工程：' + qName(x.q) + '・' + x.q.left : ''), x.q ? K.P.acc : K.P.ink);
    if (x.city) kv(r, i++, '城主', (x.lord || '—') + (x.dl ? '（委任：' + x.dl + '）' : ''));
    const mine = x.o === pf();
    if (mine) { btn(bx, r.y + 18, 62, 24, x.city ? '內政' : '建設', () => panel({ k: x.city ? 'city' : 'site', id }), { main: 1, fs: 11 });
      btn(bx, r.y + 46, 62, 24, x.city ? '軍備' : '調兵', () => panel(x.city ? { k: 'arms', id } : { k: 'xfer', id }), { fs: 11 }); }
    else btn(bx, r.y + 18, 62, 24, '出征', () => panel({ k: 'march', tgt: id, u: [] }), { main: 1, fs: 11 });
    cardClose(r, () => { V.site = null; }); }
  function drawRegCard(r0) { const R = D().R[r0], ids = D().RS[r0], mine = ids.filter(i => S().X[i].o === pf()).length, r = scroll(3, 340), bx = r.cx + r.w - Math.round(r.h * 0.215) - 66;
    G.txt(R.n + (ids.some(i => S().X[i].city && D().S[i].main) ? '　' + R.city : ''), r.x, r.y + 6, 14, K.P.ink, 'left', G.FONT_S, 900);
    kv(r, 0, '勢力', ownTxt(r0)); kv(r, 1, '據點', ids.length + ' 處（我方 ' + mine + '）');
    kv(r, 2, '相鄰', fit(R.adj.map(regName).join('、') + (R.sea.length ? '｜海路 ' + R.sea.map(regName).join('、') : ''), 150, 10), K.P.sub);
    btn(bx, r.y + 18, 62, 24, '進入', () => goRegion(r0), { main: 1, fs: 11 });
    btn(bx, r.y + 46, 62, 24, '埋伏', () => panel({ k: 'march', reg: r0, u: [] }), { fs: 11 });
    cardClose(r, () => { V.wsel = null; }); }
  function drawArmyCard(id) { const a = S().A.find(q => q.id === id), left = TK.eta(a), r = scroll(3, 340), bx = r.cx + r.w - Math.round(r.h * 0.215) - 66;
    G.txt(fname(a.f) + (a.mode === 'amb' ? '　埋伏部隊' : '　出征部隊'), r.x, r.y + 6, 14, K.P.ink, 'left', G.FONT_S, 900);
    kv(r, 0, '武將', fit(a.H.join('、'), 150, 10));
    kv(r, 1, '兵力', fit(TK.teams(a.tr) + ' 隊（' + TK.TT.filter(k => a.tr[k]).map(k => TK.ttName(k) + a.tr[k]).join(' ') + '）', 150, 10), K.P.ok);
    kv(r, 2, a.mode === 'amb' ? '埋伏' : '目標', a.mode === 'amb' ? regName(a.path[a.path.length - 1]) + (left ? '（' + left + ' 回合後到）' : '（剩 ' + a.wait + ' 回合）') : fit(M.siteName(a.tgt), 90, 10) + (left ? '（' + left + ' 回合後到）' : '（本回合結算）'));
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
  function closePanel() { if (V.pnl && V.pnl.k === 'war') return; V.saves2 = null; const p = V.pnl; V.pnl = p && p.back ? p.back : null; V.sc = 0; }
  function drawPanel() { const p = V.pnl; try { (({ from: pFrom, pickGen: pPickGen, mil: pMil, arms: pArms, hero: pHero, march: pMarch, xfer: pXfer, report: pReport, pris: pPris, exit: pExit, load: pLoad, sys: pSys, list: pList, city: pCity, site: pSite, pickH: pPickH, pickB: pPickB, heroes: pHeroes, lord: pLord })[p.k] || (TK.WAR && TK.WAR.panels[p.k]))(p); } finally { setPal(K.L); } }
  function scrollList(f, n, rowH, draw) { const top = f.y + 34, hh = f.h - 42; maxSc = Math.max(0, n * rowH - hh); V.sc = Math.max(0, Math.min(maxSc, V.sc));
    clip(f.x + 6, top, f.w - 12, hh, () => { const reg0 = reg; for (let i = 0; i < n; i++) { const y = top + i * rowH - V.sc; if (y + rowH < top || y > top + hh) continue; reg = reg0 && y >= top - 2 && y + rowH <= top + hh + 2; draw(i, y); } reg = reg0; });
    if (maxSc > 0) { const c = ctx(), bh = Math.max(20, hh * hh / (hh + maxSc)), by = top + (hh - bh) * (V.sc / maxSc); c.fillStyle = 'rgba(227,194,122,.4)'; c.fillRect(f.x + f.w - 6, by, 3, bh); } }

  function pExit(p) { const f = frame('往哪一區？', 280, 60 + p.to.length * 34); p.to.forEach((r, i) => btn(f.x + 16, f.y + 38 + i * 34, f.w - 32, 26, '→ ' + regName(r) + '（' + ownTxt(r) + '）', () => goRegion(r, null, p.from), { fs: 11 })); }
  function slotTxt(k, s) { if (!s) return '（空）'; const d = new Date(s.at), f = D().FB[s.pf]; return (f ? f.n : '?') + '　' + TK.timeTxt(s.t) + '　' + (d.getMonth() + 1) + '/' + d.getDate() + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  function pLoad() { const f = frame('讀取存檔', 420, 200); (V.saves || []).forEach(([k, s], i) => { const y = f.y + 40 + i * 36;
      G.txt(k === 'auto' ? '自動' : '欄 ' + k, f.x + 16, y + 14, 10, C.gold); G.txt(slotTxt(k, s), f.x + 60, y + 14, 10, s ? C.ink : C.dim);
      btn(f.x + f.w - 70, y + 2, 56, 24, '讀取', () => { if (!TK.restore(k)) return toast('讀取失敗'); U.open('world'); toast('已讀取：' + TK.timeTxt()); }, { off: !s }); }); }
  function pSys() { const f = frame('系統', 440, 236); if (!V.saves2) V.saves2 = ['auto', 1, 2, 3].map(k => [k, TK.peek(k)]);
    V.saves2.forEach(([k, s], i) => { const y = f.y + 38 + i * 34;
      G.txt(k === 'auto' ? '自動' : '欄 ' + k, f.x + 16, y + 13, 10, C.gold); G.txt(fit(slotTxt(k, s), 240, 10), f.x + 58, y + 13, 10, s ? C.ink : C.dim);
      if (k !== 'auto') btn(f.x + f.w - 128, y + 1, 54, 24, '存檔', () => { if (TK.save(k)) { toast('已存到欄 ' + k); V.saves2 = null; } else toast('存檔失敗'); });
      btn(f.x + f.w - 68, y + 1, 54, 24, '讀取', () => { if (!TK.restore(k)) return toast('讀取失敗'); V.saves2 = null; V.pnl = null; V.site = null; U.open('world'); toast('已讀取：' + TK.timeTxt()); }, { off: !s }); });
    btn(f.x + 16, f.y + f.h - 34, 110, 26, '回首頁（自動存檔）', () => { TK.save('auto'); V.saves2 = null; TK.exit(); }, { fs: 10 });
    G.txt('每回合結束自動存一次', f.x + 140, f.y + f.h - 21, 10, C.dim); }

  /* ---------- 領地一覽 ---------- */
  function pList() { const f = frame('內政：領地一覽', Math.min(640, G.LW - 40), G.LH - 30), ids = TK.sitesOf(pf()).sort((a, b) => (S().X[b].city - S().X[a].city) || (a < b ? -1 : 1));
    G.txt('城 ' + ids.filter(i => S().X[i].city).length + '・據點 ' + ids.filter(i => !S().X[i].city).length, f.x + f.w - 44, f.y + 15, 10, C.sub, 'right');
    scrollList(f, ids.length, 30, (i, y) => { const id = ids[i], x = S().X[id], s = D().S[id], inc = TK.siteIncome(id);
      box(f.x + 10, y + 2, f.w - 24, 26, i % 2 ? C.row : C.row2);
      G.txt(fit(M.siteName(id), 120, 11), f.x + 18, y + 15, 11, x.city ? C.gold : C.ink, 'left', G.FONT_S, 900);
      G.txt(regName(s.r), f.x + 146, y + 15, 10, C.sub);
      G.txt(x.city ? (x.cap ? '主城' : '分城') + ' 本丸' + x.hm : '據點 Lv' + x.lv + ' ' + s.prod + x.pb, f.x + 206, y + 15, 10, C.sub);
      G.txt(fit(TK.RES.filter(r => inc[r]).map(r => TK.RN[r] + inc[r]).join(' '), 170, 9), f.x + 296, y + 15, 10, C.ok);
      if (x.q) G.txt(qName(x.q) + '・' + x.q.left, f.x + f.w - 150, y + 15, 10, '#ffb040');
      btn(f.x + f.w - 66, y + 4, 48, 22, x.city ? '內政' : '建設', () => { goRegion(s.r, id); panel({ k: x.city ? 'city' : 'site', id }); }, { fs: 10 }); }); }

  /* ---------- 城 ---------- */
  function secHead(x, y, w, label, right) { G.txt(label, x, y, 12, K.P.acc, 'left', G.FONT_S, 900); if (right) G.txt(right, x + w, y, 10, K.P.sub, 'right');
    if (!K.h3('ui_divider', x, y + 9, w, 5)) { const c = ctx(); c.fillStyle = K.P.line; c.fillRect(x, y + 10, w, 1); } }
  function pCity(p) { const id = p.id, x = S().X[id], f = frame(M.siteName(id) + '　' + (x.cap ? '主城' : '分城'), Math.min(720, G.LW - 24), G.LH - 14), inc = TK.siteIncome(id), N = D().N;
    const fs = S().F[pf()], X0 = f.x + 18, W = f.w - 36; let y = f.y + 40;
    G.txt('人口 ' + x.pop + '／' + TK.popCap(x) + '　　治安係數 ×' + TK.secF(x) + '　　收入 ' + TK.RES.filter(r => inc[r]).map(r => TK.RN[r] + inc[r]).join('　'), X0, y, 11, C.ink);
    G.txt('命令 ' + fs.cmd, X0 + W, y, 11, fs.cmd ? C.gold : C.red, 'right', G.FONT, 900); y += 18;
    secHead(X0, y, W, '開發', '每次花 1 道命令＋金 ' + N.dev.cost + '，派 1 位武將'); y += 16;
    const dw = (W - 18) / 4;
    Object.keys(TK.DEV).forEach((k, i) => { const bx = X0 + i * (dw + 6), v = x.dev[k];
      if (!K.nine('ui_slot_frame', bx, y, dw, 62, 0.3)) box(bx, y, dw, 62, C.row2, C.line);
      G.txt(TK.DEV[k][0], bx + 10, y + 13, 12, C.ink, 'left', G.FONT_S, 900); G.txt('看' + BODY[TK.DEV[k][1]], bx + 44, y + 13, 10, C.dim);
      G.txt(String(Math.round(v)), bx + dw - 10, y + 13, 13, C.ink, 'right', G.FONT, 900);
      K.bar(bx + 8, y + 22, dw - 16, 10, v / 1000, k === 'sec' && v < 60 ? '#b8352a' : null);
      btn(bx + 8, y + 36, dw - 16, 22, '開發', () => panel({ k: 'pickH', id, item: k, back: p }), { fs: 11, off: v >= 1000 || !fs.cmd, why: v >= 1000 ? '已達上限' : '命令不足' }); });
    y += 72;
    const n = TK.slots(x), cols = 8, sw = (W - (cols - 1) * 6) / cols;
    secHead(X0, y, W, '建築格　' + x.b.filter(Boolean).length + '／' + n, x.q ? '工程中：' + qName(x.q) + '（剩 ' + x.q.left + ' 回合）' : '點空地蓋建物，點建物看升級'); y += 16;
    for (let i = 0; i < cols; i++) { const bx = X0 + i * (sw + 6), b = x.b[i], lock = i >= n, sel = p.bs === i, sh = 44;
      const art = lock ? 'ui_slot_lock' : b ? 'ui_slot_frame' : 'ui_slot_empty'; if (!K.nine(art, bx, y, sw, sh, 0.3)) box(bx, y, sw, sh, lock ? 'rgba(0,0,0,.3)' : C.row2, C.line);
      if (sel) { const c = ctx(); c.strokeStyle = '#b8352a'; c.lineWidth = 2; G.rr(bx + 1, y + 1, sw - 2, sh - 2, 4); c.stroke(); }
      if (lock) { K.icon('ui_slot_lock_icon', bx + sw / 2, y + 15, 16); G.txt('本丸 Lv' + (i - 3), bx + sw / 2, y + 34, 10, '#cdbfa6', 'center'); }
      else if (b) { G.txt(N.bld[b.k].n, bx + sw / 2, y + 16, 12, C.ink, 'center', G.FONT_S, 900); G.txt('Lv ' + b.lv, bx + sw / 2, y + 32, 10, C.gold, 'center', G.FONT, 900); }
      else G.txt('＋ 空地', bx + sw / 2, y + 22, 11, C.sub, 'center');
      if (reg && !lock) B.push({ x: bx, y, w: sw, h: sh, t: 'slot' + i, f: () => { if (b) p.bs = i; else panel({ k: 'pickB', id, slot: i, back: p }); } }); }
    y += 52;
    const showHm = p.bs === undefined || p.bs === -1, k = showHm ? 'honmaru' : x.b[p.bs] && x.b[p.bs].k, lv = showHm ? x.hm : x.b[p.bs] && x.b[p.bs].lv;
    if (k) { const bd = N.bld[k], cap = showHm ? bd.max : Math.min(bd.max, x.hm), max = lv >= cap, cost = max ? null : TK.bldCost(k, lv + 1, x);
      box(X0, y, W, 34, C.row2, C.line);
      G.txt(bd.n + '　Lv ' + lv, X0 + 10, y + 11, 12, C.ink, 'left', G.FONT_S, 900);
      G.txt(max ? (lv >= bd.max ? '已達最高等級' : '上限＝本丸 Lv' + x.hm + '，要先升本丸') : '升 Lv' + (lv + 1) + '：' + TK.costTxt(cost) + '　工期 ' + TK.timeOf(lv + 1, x) + ' 回合', X0 + 10, y + 25, 10, max ? C.sub : TK.afford(pf(), cost) ? C.sub : C.red);
      if (!showHm) btn(X0 + W - 184, y + 5, 64, 24, '看本丸', () => { p.bs = -1; }, { fs: 11 });
      btn(X0 + W - 112, y + 5, 108, 24, '升級', () => res(TK.upBld(pf(), id, showHm ? -1 : p.bs)), { main: 1, fs: 11, off: max || !!x.q, why: max ? (lv >= bd.max ? '已達最高等級' : '建築等級不能超過本丸') : '已有工程進行中' }); }
    y += 46;
    secHead(X0, y, W, '城主與委任', x.cap ? '主城不能委任' : '委任：城主每回合自動做一件事，不花命令'); y += 18;
    G.txt('城主', X0, y + 11, 11, C.dim); G.txt(x.lord || '—', X0 + 34, y + 11, 12, C.ink, 'left', G.FONT_S, 900);
    btn(X0 + 140, y, 66, 24, '任命', () => panel({ k: 'lord', id, back: p }), { fs: 11 });
    if (!x.cap) { G.txt('委任', X0 + 240, y + 11, 11, C.dim); G.txt(x.dl || '不委任', X0 + 274, y + 11, 12, C.ink, 'left', G.FONT_S, 900);
      btn(X0 + 340, y, 66, 24, '切換', () => { const L = TK.DL, nx = L[(L.indexOf(x.dl) + 1) % L.length]; res(TK.setDeleg(pf(), id, nx)); }, { fs: 11 }); } }

  /* ---------- 據點 ---------- */
  function pSite(p) { const id = p.id, x = S().X[id], s = D().S[id], N = D().N, f = frame(M.siteName(id) + '　據點 Lv' + x.lv, Math.min(560, G.LW - 30), 230), inc = TK.siteIncome(id);
    let y = f.y + 36; G.txt(regName(s.r) + '｜產物 ' + s.prod + (s.port ? '・港' : '') + '｜人口 ' + x.pop + '／' + TK.popCap(x) + '｜每回合 ' + (TK.RES.filter(r => inc[r]).map(r => TK.RN[r] + inc[r]).join(' ') || '無'), f.x + 14, y, 10, C.sub);
    if (x.q) G.txt('工程中：' + qName(x.q) + '（剩 ' + x.q.left + ' 回合）', f.x + 14, y + 16, 10, '#ffb040');
    y += 30;
    const row = (label, info, ok, cost, t, fn, why) => { box(f.x + 14, y, f.w - 28, 40, C.row2, 'rgba(227,194,122,.25)');
      G.txt(label, f.x + 24, y + 12, 11, C.gold, 'left', G.FONT_S, 900); G.txt(info, f.x + 24, y + 28, 10, cost && !TK.afford(pf(), cost) ? C.red : C.sub);
      btn(f.x + f.w - 100, y + 9, 78, 22, t, fn, { main: 1, fs: 10, off: !ok, why }); y += 46; };
    const pm = N.siteBld.max, lm = N.siteLv.max, pc = x.pb < pm ? TK.pbCost(x.pb + 1, x) : null, lc = x.lv < lm ? TK.lvCost(x.lv + 1, x) : null;
    row('產出建物 Lv' + x.pb + '／' + pm + '（' + s.prod + ' ' + (N.siteProd[x.pb] || 0) + '／回合）', pc ? '→ Lv' + (x.pb + 1) + '：' + TK.costTxt(pc) + '　工期 ' + TK.timeOf(x.pb + 1, x) + ' 回合　產出 ' + N.siteProd[x.pb + 1] : '已達最高等級', !!pc && !x.q, pc, x.pb ? '升級' : '建造', () => res(TK.upPb(pf(), id)), pc ? '已有工程進行中' : '已達最高等級');
    row('據點等級 Lv' + x.lv + '／' + lm, lc ? '→ Lv' + (x.lv + 1) + '：' + TK.costTxt(lc) + '　工期 ' + TK.timeOf(x.lv + 1, x) + ' 回合　人口上限 +' + N.popSiteLv : '已達最高等級', !!lc && !x.q, lc, '升級', () => res(TK.upLv(pf(), id)), lc ? '已有工程進行中' : '已達最高等級');
    row('升為分城', x.lv < lm ? '據點等級升滿（Lv' + lm + '）才能升城' : TK.costTxt(N.toCity.c) + '　工期 ' + N.toCity.t + ' 回合　升城後可開發、蓋建築' + (s.main ? '，改稱「' + D().R[s.r].city + '」' : ''), x.lv >= lm && !x.q, x.lv >= lm ? N.toCity.c : null, '升城', () => res(TK.toCity(pf(), id)), x.lv < lm ? '據點等級要先升滿' : '已有工程進行中'); }

  /* ---------- 選武將（開發） ---------- */
  function pPickH(p) { const x = S().X[p.id], si = TK.DEV[p.item][1], f = frame('派誰開發「' + TK.DEV[p.item][0] + '」？（看' + BODY[si] + '）', Math.min(480, G.LW - 40), G.LH - 30);
    const L = TK.heroesOf(pf()).sort((a, b) => (S().H[a].busy - S().H[b].busy) || D().HB[b].s[si] - D().HB[a].s[si]);
    G.txt('目前 ' + Math.round(x.dev[p.item]), f.x + f.w - 44, f.y + 15, 10, C.sub, 'right');
    scrollList(f, L.length, 28, (i, y) => { const n = L[i], h = D().HB[n], busy = S().H[n].busy, g = TK.devGain(x, p.item, n);
      box(f.x + 10, y + 2, f.w - 24, 24, i % 2 ? C.row : C.row2);
      G.txt(n, f.x + 18, y + 14, 11, busy ? C.dim : C.ink, 'left', G.FONT_S, 900); G.txt(BODY[si] + ' ' + h.s[si], f.x + 170, y + 14, 10, C.gold);
      G.txt(busy ? '本回合已行動' : '+' + g, f.x + 240, y + 14, 10, busy ? C.dim : C.ok);
      btn(f.x + f.w - 70, y + 4, 52, 20, '派遣', () => { if (res(TK.dev(pf(), p.id, p.item, n))) { V.pnl = p.back; toast(n + ' 開發' + TK.DEV[p.item][0] + ' +' + g); } }, { fs: 10, off: busy, why: '本回合已行動' }); }); }

  /* ---------- 選建物 ---------- */
  function pPickB(p) { const x = S().X[p.id], s = D().S[p.id], N = D().N, ks = Object.keys(N.bld).filter(k => k !== 'honmaru' && (!N.bld[k].port || s.port)), f = frame('第 ' + (p.slot + 1) + ' 格：蓋什麼？', Math.min(560, G.LW - 40), G.LH - 30);
    const EF = { souko: '分城倉庫額度', heiei: '徵兵、訓練', kobo: '攻城器具', kenkyu: '研發', kojo: '學習特性', minato: '航路、通商' };
    scrollList(f, ks.length, 30, (i, y) => { const k = ks[i], b = N.bld[k], c = TK.bldCost(k, 1, x), have = x.b.some(q => q && q.k === k);
      box(f.x + 10, y + 2, f.w - 24, 26, i % 2 ? C.row : C.row2);
      G.txt(b.n + (have ? '（已有）' : ''), f.x + 18, y + 15, 11, C.ink, 'left', G.FONT_S, 900);
      const ef = b.gold ? '金 +' + b.gold * 100 + '%／級' : b.food ? '糧 +' + b.food * 100 + '%／級' : b.wood ? '木 +' + b.wood + '／級' : b.stone ? '石 +' + b.stone + '／級' : b.iron ? '鐵 +' + b.iron + '／級' : EF[k] || '';
      G.txt(ef, f.x + 120, y + 15, 10, C.sub); G.txt(TK.costTxt(c) + '・' + TK.timeOf(1, x) + '回合', f.x + 270, y + 15, 10, TK.afford(pf(), c) ? C.ok : C.red);
      btn(f.x + f.w - 66, y + 5, 48, 20, '建造', () => { if (res(TK.build(pf(), p.id, p.slot, k))) { V.pnl = p.back; toast(b.n + ' 開工'); } }, { fs: 10, off: !!x.q, why: '已有工程進行中' }); }); }

  /* ---------- 任命城主 ---------- */
  function pLord(p) { const x = S().X[p.id], f = frame('任命「' + M.siteName(p.id) + '」城主', Math.min(520, G.LW - 40), G.LH - 30), L = [''].concat(TK.heroesOf(pf()).sort((a, b) => (D().HB[b].s[3] + D().HB[b].s[2]) - (D().HB[a].s[3] + D().HB[a].s[2])));
    scrollList(f, L.length, 28, (i, y) => { const n = L[i], h = n && D().HB[n], cur = Object.keys(S().X).find(k => S().X[k].lord === n && n);
      box(f.x + 10, y + 2, f.w - 24, 24, i % 2 ? C.row : C.row2);
      G.txt(n || '（不設城主）', f.x + 18, y + 14, 11, C.ink, 'left', G.FONT_S, 900);
      if (h) { G.txt('政 ' + h.s[3] + '　智 ' + h.s[2], f.x + 150, y + 14, 10, C.gold); if (cur) G.txt('現任 ' + M.siteName(cur) + ' 城主', f.x + 250, y + 14, 10, C.dim); }
      btn(f.x + f.w - 70, y + 4, 52, 20, x.lord === n ? '現任' : '任命', () => { if (res(TK.setLord(pf(), p.id, n))) { V.pnl = p.back; } }, { fs: 10, off: x.lord === n && !!n }); }); }

  /* ---------- 武將一覽 ---------- */
  function pHeroes() { const f = frame('人事：武將一覽', Math.min(720, G.LW - 30), G.LH - 24), key = V.hs || 0, L = TK.heroesOf(pf()).sort((a, b) => key < 5 ? D().HB[b].s[key] - D().HB[a].s[key] : (a < b ? -1 : 1));
    const cx = [18, 150, 196, 232, 268, 304, 340, 380, 560];
    ['武將', '體型'].forEach((t, i) => G.txt(t, f.x + cx[i], f.y + 40, 10, C.dim));
    BODY.forEach((t, i) => { btn(f.x + cx[2 + i] - 8, f.y + 31, 34, 20, t + (key === i ? '▼' : ''), () => { V.hs = i; }, { fs: 9, on: key === i }); });
    G.txt('所在', f.x + cx[7], f.y + 40, 10, C.dim); G.txt('狀態', f.x + cx[8], f.y + 40, 10, C.dim);
    const g = { x: f.x, y: f.y + 18, w: f.w, h: f.h - 18 };
    scrollList(g, L.length, 24, (i, y) => { const n = L[i], h = D().HB[n], st = S().H[n], lord = Object.keys(S().X).find(k => S().X[k].lord === n);
      box(f.x + 10, y + 2, f.w - 24, 22, i % 2 ? C.row : C.row2);
      G.txt(fit(n, 128, 11) + (n === D().FB[pf()].lead ? ' ★' : ''), f.x + cx[0], y + 13, 11, C.ink, 'left', G.FONT_S, 900); G.txt(h.b, f.x + cx[1], y + 13, 10, C.sub);
      h.s.forEach((v, j) => G.txt(String(v), f.x + cx[2 + j], y + 13, 10, v >= 80 ? C.gold : C.ink));
      G.txt(fit(st.arm ? '（部隊）' : M.siteName(st.at), 170, 9), f.x + cx[7], y + 13, 10, C.sub);
      G.txt(st.arm ? '出征中' : lord ? '城主' : st.busy ? '已行動' : '待命', f.x + cx[8], y + 13, 10, st.busy ? C.dim : C.ok); }); }

  /* ======================= 軍事（2A） ======================= */
  const trTxt = tr => TK.TT.filter(k => tr[k]).map(k => TK.ttName(k) + tr[k]).join(' ') || '無';
  function lvTxt() { const s = S().F[pf()]; return TK.TT.map(k => TK.ttName(k) + s.lv[k]).join('　'); }
  function pMil() { const f = frame('軍事：駐軍一覽', Math.min(680, G.LW - 30), G.LH - 24), ids = TK.sitesOf(pf()).sort((a, b) => (S().X[b].city - S().X[a].city) || TK.teams(S().X[b].tr) - TK.teams(S().X[a].tr)), np = S().P.filter(q => q.by === pf()).length;
    G.txt('兵種等級　' + lvTxt(), f.x + f.w - 44, f.y + 15, 10, C.sub, 'right');
    if (np) btn(f.x + f.w - 132, f.y + 4, 90, 22, '俘虜 ' + np + ' 人', () => panel({ k: 'pris', back: V.pnl }), { fs: 10, main: 1 });
    scrollList(f, ids.length, 30, (i, y) => { const id = ids[i], x = S().X[id], wd = (x.wd || []).reduce((a, w) => a + w[1], 0);
      box(f.x + 10, y + 2, f.w - 24, 26, i % 2 ? C.row : C.row2);
      G.txt(fit(M.siteName(id), 110, 11), f.x + 18, y + 15, 11, x.city ? C.gold : C.ink, 'left', G.FONT_S, 900);
      G.txt(TK.teams(x.tr) + ' 隊', f.x + 136, y + 15, 10, C.ink); G.txt(fit(trTxt(x.tr), 210, 9), f.x + 186, y + 15, 10, C.sub);
      G.txt('城防 Lv' + x.def.lv + '／' + TK.defCap(id) + (wd ? '　傷兵 ' + wd : ''), f.x + 402, y + 15, 10, C.sub);
      if (x.city) btn(f.x + f.w - 122, y + 4, 50, 20, '軍備', () => panel({ k: 'arms', id, back: V.pnl }), { fs: 10 });
      btn(f.x + f.w - 66, y + 4, 48, 20, '調兵', () => panel({ k: 'xfer', id, tr: {}, back: V.pnl }), { fs: 10 }); }); }
  function pArms(p) { const id = p.id, x = S().X[id], s = S().F[pf()], m = D().N.mil, f = frame(M.siteName(id) + '　軍備', Math.min(680, G.LW - 30), G.LH - 24), left = TK.recruitLeft(pf(), id);
    G.txt('兵營 Lv' + TK.heiei(x) + '　本回合可徵 ' + left + '／' + TK.recruitCap(pf(), x) + ' 隊　人口 ' + x.pop + '　命令 ' + s.cmd + '　兵種上限 Lv' + Math.min(5, TK.trainCap(pf())), f.x + f.w - 44, f.y + 15, 10, C.sub, 'right');
    let y = f.y + 34;
    TK.TT.forEach((k, i) => { const yy = y + i * 30, c = TK.troopCost(k, 1), need = m.xpNeed[s.lv[k]];
      box(f.x + 10, yy, f.w - 20, 27, i % 2 ? C.row : C.row2);
      G.txt(TK.ttName(k), f.x + 18, yy + 14, 11, C.ink, 'left', G.FONT_S, 900); G.txt((x.tr[k] || 0) + ' 隊', f.x + 70, yy + 14, 10, C.ok);
      G.txt('Lv' + s.lv[k] + (s.lv[k] < TK.lvMax(pf(), k) && need != null ? '（' + s.xp[k] + '／' + need + '）' : '（最高）'), f.x + 130, yy + 14, 10, C.sub); G.txt(TK.costTxt(c) + '／隊', f.x + 250, yy + 14, 10, TK.afford(pf(), c) ? C.sub : C.red);
      [1, 5, 10].forEach((n, j) => btn(f.x + 360 + j * 50, yy + 4, 44, 20, '+' + n, () => res(TK.recruit(pf(), id, k, n)), { fs: 10, off: !left || !TK.heiei(x), why: TK.heiei(x) ? '本回合已達徵兵上限' : '要先蓋兵營' }));
      btn(f.x + f.w - 72, yy + 4, 56, 20, '訓練', () => panel({ k: 'hero', title: '派誰訓練「' + TK.ttName(k) + '」？（看統率）', si: 0, gain: n => '+' + TK.trainGain(id, n) + ' 經驗', go: n => TK.train(pf(), id, k, n), back: p }), { fs: 10, off: s.lv[k] >= TK.lvCap(pf(), k) || !TK.heiei(x), why: s.lv[k] >= TK.lvMax(pf(), k) ? '已達最高等級' : '已達兵種上限（看勢力最高兵營等級）' }); });
    y += 6 * 30 + 8; const cap = TK.defCap(id);
    G.txt('城防 Lv' + x.def.lv + '／' + cap + (x.def.lv < cap ? '（經驗 ' + x.def.xp + '／' + m.defNeed + '）' : '（已達上限）'), f.x + 18, y + 12, 11, C.gold);
    [500, 1000].forEach((amt, j) => btn(f.x + 250 + j * 110, y + 1, 100, 22, '投入 金' + amt, () => panel({ k: 'hero', title: '派誰負責城防？（看政治＋智力）', si: 3, gain: n => '+' + TK.fortGain(amt, n, pf()) + ' 經驗', go: n => TK.fortify(pf(), id, 'gold', amt, n), back: p }), { fs: 10, off: x.def.lv >= cap || s.res.gold < amt, why: x.def.lv >= cap ? '城防已達上限' : '金不足' })); }
  function pHero(p) { const f = frame(p.title, Math.min(480, G.LW - 40), G.LH - 30), si = p.si, L = TK.heroesOf(pf()).filter(n => !S().H[n].arm).sort((a, b) => (S().H[a].busy - S().H[b].busy) || D().HB[b].s[si] - D().HB[a].s[si]);
    scrollList(f, L.length, 28, (i, y) => { const n = L[i], h = D().HB[n], busy = S().H[n].busy;
      box(f.x + 10, y + 2, f.w - 24, 24, i % 2 ? C.row : C.row2);
      G.txt(n, f.x + 18, y + 14, 11, busy ? C.dim : C.ink, 'left', G.FONT_S, 900); G.txt('統 ' + h.s[0] + '　政 ' + h.s[3] + '　智 ' + h.s[2], f.x + 150, y + 14, 10, C.gold);
      G.txt(busy ? '本回合已行動' : p.gain(n), f.x + 290, y + 14, 10, busy ? C.dim : C.ok);
      btn(f.x + f.w - 70, y + 4, 52, 20, '派遣', () => { if (res(p.go(n))) { V.pnl = p.back; toast(n + '：完成'); } }, { fs: 10, off: busy, why: '本回合已行動' }); }); }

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
    G.txt(mc.amb ? '敵軍經過時先攻（戰力 ×' + D().N.mil.ambush + '），埋伏 ' + D().N.mil.ambushT + ' 回合' : regName(D().S[p.tgt].r) + '・' + (S().X[p.tgt].o ? fname(S().X[p.tgt].o) : '野怪'), x0 + 24 + ctx().measureText(tn).width, y0 + 21, 10, '#a8977f');
    closeBtn(x0 + W - 34, y0 + 6, 26);
    const fromTxt = mc.x ? '出發：' + M.siteName(p.from) + '　' + TK.teams(mc.x.tr) + ' 隊 ▾' : '沒有可出發的據點';
    btn(x0 + W - 250, y0 + 8, 206, 22, fromTxt, () => mc.O.length > 1 && panel({ k: 'from', O: mc.O, back: p }), { fs: 10 });
    // 敵我對照
    const tr = TK.unitsTr(p.u), my = TK.power({ f: pf(), tr, H: p.u.map(u => u.n) }), sd = mc.amb ? null : TK.siteSide(p.tgt), dp = sd ? TK.power(sd) : 0, by = y0 + 44;
    G.txt('我軍 ' + TK.teams(tr) + ' 隊', x0 + 20, by + 7, 11, C.ink);
    const bx = x0 + 110, bw = W - 300; c.fillStyle = '#3a2a22'; G.rr(bx, by, bw, 14, 7); c.fill();
    if (sd) { const k = my + dp ? my / (my + dp) : 0.5; c.fillStyle = my >= dp * 1.2 ? '#7fae5a' : my >= dp ? '#c9a45c' : '#b8352a'; G.rr(bx, by, bw * k, 14, 7); c.fill();
      G.txt(dp ? (my >= dp * 1.2 ? '有把握' : my >= dp ? '勢均力敵' : '兵力不足') + '（' + (my / dp).toFixed(2) + ' 倍）' : '空城', bx + bw / 2, by + 7.5, 10, '#fff', 'center', G.FONT, 900);
      G.txt(fit('守軍 ' + TK.teams(sd.tr) + ' 隊・城防 Lv' + sd.def + (sd.H.length ? '・' + sd.H.slice(0, 2).join('、') : ''), x0 + W - (bx + bw + 12) - 12, 10), bx + bw + 12, by + 7, 10, '#e0a090'); }
    else { c.fillStyle = '#6a8fb0'; G.rr(bx, by, bw * Math.min(1, TK.teams(tr) / 60), 14, 7); c.fill(); }
    // 武將卡
    const n = 5, gap = 8, cw = (W - 32 - gap * (n - 1)) / n, cy = by + 26, ch = H - (cy - y0) - 52;
    for (let i = 0; i < n; i++) { const cx = x0 + 16 + i * (cw + gap), u = p.u[i];
      if (i >= mc.maxG) { c.strokeStyle = 'rgba(90,70,48,.6)'; c.setLineDash([4, 4]); G.rr(cx + .5, cy + .5, cw - 1, ch - 1, 4); c.stroke(); c.setLineDash([]); G.txt('—', cx + cw / 2, cy + ch / 2, 11, '#5a4630', 'center'); continue; }
      if (!u) { c.strokeStyle = 'rgba(201,164,92,.6)'; c.setLineDash([5, 4]); G.rr(cx + .5, cy + .5, cw - 1, ch - 1, 4); c.stroke(); c.setLineDash([]);
        G.txt('＋ 武將', cx + cw / 2, cy + ch / 2, 12, '#c9a45c', 'center', G.FONT_S, 900);
        if (reg) B.push({ x: cx, y: cy, w: cw, h: ch, t: 'slot' + i, f: () => panel({ k: 'pickGen', back: p }) }); continue; }
      if (!K.nine('ui_slot_frame', cx, cy, cw, ch, 0.35)) box(cx, cy, cw, ch, WS.paper, WS.gold, 4);
      const ph = Math.min(cw - 12, ch * 0.42); TK.PORT.draw(u.n, cx + 6, cy + 6, cw - 12, ph); c.strokeStyle = 'rgba(133,79,11,.5)'; c.strokeRect(cx + 6.5, cy + 6.5, cw - 13, ph - 1);
      let yy = cy + ph + 18; const h = D().HB[u.n], lt = TK.leadTeams(u.n);
      G.txt(fit(u.n, cw - 12, 12), cx + cw / 2, yy, 12, WS.ink, 'center', G.FONT_S, 900); yy += 17;
      G.txt('統率 ' + h.s[0] + '　武力 ' + h.s[1], cx + cw / 2, yy, 10, WS.sub, 'center'); yy += 14;
      G.txt('可帶 ' + lt + ' 隊', cx + cw / 2, yy, 10, WS.brown, 'center', G.FONT, 900); yy += 10;
      const ks = TK.TT.filter(k => k === u.k || mc.left(k) > 0);
      box(cx + 8, yy, cw - 16, 22, WS.paper2, WS.brown, 3); G.txt('兵種：' + TK.ttName(u.k) + (ks.length > 1 ? '　▸' : ''), cx + cw / 2, yy + 11.5, 10, WS.ink, 'center', G.FONT, 900);
      if (reg) B.push({ x: cx + 8, y: yy, w: cw - 16, h: 22, t: 'type' + i, f: () => { const L = ks; u.k = L[(L.indexOf(u.k) + 1) % L.length]; u.c = Math.max(0, Math.min(u.c, lt, mc.left(u.k) + u.c)); } });
      yy += 30; const mx = Math.max(0, Math.min(lt, u.c + mc.left(u.k)));
      slider(cx + 14, yy, cw - 28, u.c, mx, v => { u.c = v; }); yy += 24;
      G.txt(u.c + '／' + lt + ' 隊' + (mx < lt ? '（' + TK.ttName(u.k) + '只剩 ' + mx + '）' : ''), cx + cw / 2, yy, 10, u.c ? WS.ink : WS.red, 'center', G.FONT, 900);
      btn(cx + cw - 22, cy + 4, 18, 18, '×', () => { p.u.splice(i, 1); }, { fs: 9 }); }
    // 底列
    const fy = y0 + H - 40, food = TK.marchCost(tr), pa = mc.x && TK.path(D().S[p.from].r, mc.tgtR);
    G.txt('兵糧 ' + food + '／' + Math.floor(sF.res.food) + '　　' + (pa ? '行軍 ' + Math.max(1, TK.eta({ f: pf(), path: pa, i: 0 })) + ' 回合' + (pa.length > 1 ? '（' + pa.map(regName).join(' → ') + '）' : '（同區，本回合結算）') : ''), x0 + 20, fy + 14, 10, food > sF.res.food ? '#e0705c' : '#cdbfa6');
    btn(x0 + W - 230, fy, 96, 28, '自動配兵', () => { p.u = []; const hs = TK.freeHeroes(pf()).sort((a, b) => D().HB[b].s[0] - D().HB[a].s[0]).slice(0, mc.maxG); for (const n of hs) { addGen(p, n); if (marchCtx(p).left(p.u[p.u.length - 1].k) <= 0 && !TK.TT.some(k => marchCtx(p).left(k) > 0)) break; } p.u = p.u.filter(u => u.c > 0); }, { fs: 10 });
    const go = () => { const r = TK.march(pf(), p.from, p.tgt, p.u, mc.amb ? 'amb' : 'atk', p.reg); if (typeof r === 'string') return toast(r); V.pnl = null; V.army = r.id; toast(mc.amb ? '部隊出發埋伏' : '出陣！'); };
    sealBtn(x0 + W - 124, fy - 4, 108, 36, mc.amb ? '出發' : '出陣', go); }
  function sealBtn(x, y, w, h, label, f, fs) { if (!K.fix('ui_btn_seal', x, y, w, h)) { const c = ctx(); c.fillStyle = WS.red; G.rr(x, y, w, h, 4); c.fill(); }   /* 朱印主鈕；窄的時候字拆兩行 */
    const z = fs || 14; if (label.length > 3 && w < 80) { const m = Math.ceil(label.length / 2); G.txt(label.slice(0, m), x + w / 2, y + h / 2 - z * 0.55, z, '#fbeee0', 'center', G.FONT_S, 900); G.txt(label.slice(m), x + w / 2, y + h / 2 + z * 0.65, z, '#fbeee0', 'center', G.FONT_S, 900); }
    else G.txt(label, x + w / 2, y + h / 2 + 1, z, '#fbeee0', 'center', G.FONT_S, 900);
    if (reg) B.push({ x, y, w, h, t: label, f }); }
  function pFrom(p) { const f = frame('從哪裡出發？', Math.min(460, G.LW - 40), G.LH - 30);
    scrollList(f, p.O.length, 30, (i, y) => { const [id, pa] = p.O[i]; btn(f.x + 14, y + 3, f.w - 28, 24, M.siteName(id) + '　' + TK.teams(S().X[id].tr) + ' 隊　行軍 ' + Math.max(1, TK.eta({ f: pf(), path: pa, i: 0 })) + ' 回合', () => { p.back.from = id; p.back.u = []; V.pnl = p.back; }, { fs: 10, on: p.back.from === id }); }); }
  function pPickGen(p) { const m = p.back, used = m.u.map(u => u.n), L = TK.freeHeroes(pf()).filter(n => !used.includes(n)).sort((a, b) => D().HB[b].s[0] - D().HB[a].s[0]), f = frame('選擇出陣武將', Math.min(560, G.LW - 30), G.LH - 24);
    G.txt('統率越高可帶越多隊：80 以上 25 隊、60–79 20 隊、以下 15 隊', f.x + f.w - 44, f.y + 15, 10, C.dim, 'right');
    scrollList(f, L.length, 40, (i, y) => { const n = L[i], h = D().HB[n];
      box(f.x + 10, y + 2, f.w - 24, 36, i % 2 ? C.row : C.row2);
      TK.PORT.draw(n, f.x + 14, y + 5, 30, 30);
      G.txt(n, f.x + 52, y + 20, 12, C.ink, 'left', G.FONT_S, 900);
      G.txt('統率 ' + h.s[0] + '　武力 ' + h.s[1] + '　智力 ' + h.s[2], f.x + 190, y + 20, 10, C.sub);
      G.txt('可帶 ' + TK.leadTeams(n) + ' 隊', f.x + f.w - 150, y + 20, 10, C.gold, 'left', G.FONT, 900);
      btn(f.x + f.w - 66, y + 9, 48, 22, '選擇', () => { addGen(m, n); V.pnl = m; }, { fs: 10, main: 1 }); }); }

  function pXfer(p) { const id = p.id, x = S().X[id], r0 = D().S[id].r, f = frame('調兵：' + M.siteName(id), Math.min(620, G.LW - 30), G.LH - 24);
    const T = TK.sitesOf(pf()).filter(q => q !== id && (D().S[q].r === r0 || D().R[r0].adj.includes(D().S[q].r))).slice(0, 10); if (!p.to && T.length) p.to = T[0];
    G.txt('同區或相鄰區，不花命令、當回合到', f.x + f.w - 44, f.y + 15, 10, C.dim, 'right');
    const top = f.y + 36, cw = (f.w - 30) / 2; G.txt('調到', f.x + 10, top, 10, C.gold);
    T.forEach((q, i) => btn(f.x + 10, top + 10 + i * 26, cw, 22, fit(M.siteName(q), cw - 60, 10) + '　' + TK.teams(S().X[q].tr) + '隊', () => { p.to = q; }, { fs: 9, on: p.to === q }));
    if (!T.length) G.txt('附近沒有己方據點', f.x + 10, top + 24, 10, C.red);
    const c3 = f.x + 20 + cw; G.txt('兵力（' + TK.teams(p.tr) + ' 隊）', c3, top, 10, C.gold);
    TK.TT.forEach((k, i) => { const have = x.tr[k] || 0, cur = p.tr[k] || 0, yy = top + 10 + i * 26; if (!have) return; const set = v => { p.tr[k] = Math.max(0, Math.min(have, v)); if (!p.tr[k]) delete p.tr[k]; };
      G.txt(TK.ttName(k) + ' ' + cur + '／' + have, c3, yy + 11, 10, C.ink); btn(c3 + cw - 128, yy, 30, 22, '−5', () => set(cur - 5), { fs: 9 }); btn(c3 + cw - 94, yy, 30, 22, '+5', () => set(cur + 5), { fs: 9 }); btn(c3 + cw - 60, yy, 56, 22, '全部', () => set(have), { fs: 9 }); });
    btn(f.x + f.w - 110, f.y + f.h - 34, 96, 26, '調動', () => { if (res(TK.transfer(pf(), id, p.to, p.tr))) { toast('已調動 ' + TK.teams(p.tr) + ' 隊'); p.tr = {}; } }, { main: 1, fs: 11, off: !p.to || !TK.teams(p.tr), why: '先選目的地和兵力' }); }

  function repTxt(e) { const fn = f => (f ? fname(f) : '野怪');
    if (e.k === 'field') return (e.amb ? '埋伏戰' : '野戰') + '（' + regName(e.r) + '）：' + fn(e.a) + ' 對 ' + fn(e.b) + ' → ' + fn(e.win) + ' 勝';
    if (e.k === 'siege') return (e.win === e.a ? '攻下 ' : '守住 ') + M.siteName(e.id) + '：' + fn(e.a) + ' 攻 ' + fn(e.b) + (e.win === e.a ? '，' + fn(e.a) + ' 占領' : '，' + fn(e.a) + ' 撤退');
    if (e.k === 'cap') return '俘虜：' + e.n + ' 被 ' + fn(e.by) + ' 生擒';
    if (e.k === 'fall') return fn(e.f) + ' 滅亡';
    if (e.k === 'move') return fn(e.f) + ' 主城失守，遷往 ' + M.siteName(e.to);
    return ''; }
  function pReport(p) { const f = frame('戰報　' + TK.timeTxt(), Math.min(560, G.LW - 40), G.LH - 30), np = S().P.filter(q => q.by === pf()).length;
    scrollList(f, p.L.length, 30, (i, y) => { const e = p.L[i], good = e.win === pf() || (e.k === 'cap' && e.by === pf()) || (e.k === 'fall' && e.f !== pf()), col = good ? C.ok : e.k === 'fall' ? C.gold : C.red;
      box(f.x + 12, y + 2, f.w - 28, 26, i % 2 ? C.row : C.row2); ctx().fillStyle = col; ctx().fillRect(f.x + 12, y + 2, 4, 26);
      G.txt(fit(repTxt(e), f.w - 50, 12), f.x + 24, y + 15, 12, C.ink, 'left', G.FONT, 700); });
    if (np) btn(f.x + f.w - 132, f.y + 4, 90, 22, '俘虜處置', () => panel({ k: 'pris' }), { fs: 10, main: 1 }); }
  function pPris() { const L = S().P.filter(q => q.by === pf()), f = frame('俘虜處置', Math.min(560, G.LW - 40), G.LH - 30);
    if (!L.length) G.txt('沒有俘虜', f.x + 20, f.y + 50, 11, C.dim);
    scrollList(f, L.length, 30, (i, y) => { const n = L[i].n, h = D().HB[n], of = S().H[n].f;
      box(f.x + 10, y + 2, f.w - 24, 26, C.row2);
      G.txt(n, f.x + 18, y + 15, 11, C.ink, 'left', G.FONT_S, 900); G.txt((of ? fname(of) : '在野') + '　' + h.s.map((v, j) => BODY[j] + v).join(' '), f.x + 130, y + 15, 10, C.sub);
      btn(f.x + f.w - 186, y + 4, 52, 20, '登用', () => { res(TK.judge(n, 'hire')) && toast(n + ' 加入我方'); }, { fs: 10, main: 1 });
      btn(f.x + f.w - 128, y + 4, 52, 20, '釋放', () => { res(TK.judge(n, 'free')) && toast('釋放 ' + n); }, { fs: 10 });
      btn(f.x + f.w - 70, y + 4, 52, 20, '處斬', () => { res(TK.judge(n, 'kill')) && toast('處斬 ' + n); }, { fs: 10 }); }); }

  /* ======================= 輸入 ======================= */
  U.down = function (p, id) { if (TK.CTRL && TK.CTRL.down(p, id)) return;   /* 親自操作：搖桿、8 鍵、頭像、軍令 */
    for (let i = B.length - 1; i >= 0; i--) if (B[i].drag && hit(p, B[i])) { V.drag = B[i]; B[i].drag(p.x); return; }
    ptr.set(id, { x: p.x, y: p.y, sx: p.x, sy: p.y, mv: 0 });
    if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) }; } };
  U.move = function (p, id) { if (TK.CTRL && TK.CTRL.move(p, id)) return; if (V.drag) { V.drag.drag(p.x); return; } const q = ptr.get(id); if (!q) return; const dx = p.x - q.x, dy = p.y - q.y; q.x = p.x; q.y = p.y;
    if (Math.hypot(p.x - q.sx, p.y - q.sy) > 6) q.mv = 1; if (!q.mv) return;
    if (pinch && ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (!V.pnl && V.scr !== 'sel' && pinch.d > 0) M.zoom(d / pinch.d, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }); pinch.d = d; return; }
    if (V.pnl && V.pnl.k === 'war') { if (TK.WAR && TK.WAR.pan) TK.WAR.pan(dx); return; }   // 大合戰：左右拖曳看戰場
    if (V.pnl) { V.sc = Math.max(0, Math.min(maxSc, V.sc - dy)); return; }
    if (V.scr === 'world' || V.scr === 'region') M.pan(dx, dy); };
  U.up = function (p, id) { if (TK.CTRL && TK.CTRL.up(p, id)) return; if (V.drag) { V.drag = null; return; } const q = ptr.get(id); ptr.delete(id); if (ptr.size < 2) pinch = null; if (!q || q.mv) return; tap(p); };
  function tap(p) { for (let i = B.length - 1; i >= 0; i--) if (hit(p, B[i])) { if (B[i].f) B[i].f(); return; }
    if (V.pnl) { const b = V.pnlBox; if (b && !hit(p, b)) closePanel(); return; }
    const ar = M.pickArmy(p); if (ar) { V.army = ar; return; } V.army = null;
    if (V.scr === 'world') { const r = TK.MAP.pickRegion(p); if (r) { if (V.wsel === r) goRegion(r); else V.wsel = r; } return; }
    if (V.scr === 'region') { const e = M.pickExit(V.reg, p); if (e) { const from = V.reg; if (e.length === 1) goRegion(e[0], null, from); else panel({ k: 'exit', to: e, from }); return; }
      const s = M.pickSite(V.reg, p); V.site = s || null; } }
  U.wheel = function (p, dy) { if (V.pnl) { V.sc = Math.max(0, Math.min(maxSc, V.sc + dy)); return; } if (V.scr === 'world' || V.scr === 'region') M.zoom(dy < 0 ? 1.12 : 1 / 1.12, p); };
  U.key = function (k) { if (TK.CTRL && TK.CTRL.key(k)) return; if (k !== 'escape') { if (k === 'enter' && V.scr !== 'sel' && !V.pnl) endTurn(); return; }
    if (V.pnl) closePanel(); else if (V.scr === 'region') goWorld(V.reg); else if (V.scr === 'world') panel({ k: 'sys' }); };
  U._tap = tap; U._B = () => B;   // 測試用
  U.h = { frame, btn, sealBtn, box, fit, closeBtn };   // 給 414 戰鬥畫面共用
})();
