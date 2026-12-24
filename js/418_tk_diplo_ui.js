/* ==========================================================================
 * 檔案    : js/418_tk_diplo_ui.js
 * 版本    : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.825.0  (2026-12-21)　天下合戰：拿掉劇情模式介面、城門不變形、補兵輪替修正、雙方援兵、電腦守城與徵兵、戰報細節、調任武將、介面修正
 * 舊版    : r3.820.0  (2026-12-21)　天下爭霸：接上地標、地形、底圖、道路、民居新圖；外交信用與結盟門檻；r3.825 Playtest_1 修正（存讀檔工程、零回收率、外交先查後付、城主補任、窄畫面排版、合戰器具指令等）
 * 舊版    : r3.819.0  (2026-12-21)　天下爭霸：經濟新模型、17×17 城內與地形帶、自動小路與大路、組合町 30 種與 2×2 地標、測試頁、電腦治安與開發；r3.820：外交信用（守約、毀約、停戰中出兵）、結盟門檻提高、只算交戰中的強鄰
 * 舊版    : r3.815.0  (2026-12-20)　城防設施（城防頁、點城門、升級修理更換、合戰上場、電腦自動蓋）；談判／登用對話加多；城內事件三效果正式化；城內左側鈕可捲動、城名旗淡出
 * 舊版    : r3.814.0  (2026-12-19)　新增：外交畫面（勢力名單、關係、8 種交涉、選使者）、貿易畫面（市場匯率走勢、商人、通商與商路）；提議彈窗；交涉改成左右排；外交行動、貿易分頁加第三批圖示；425 交涉條件編輯、還價、電腦提議顯示條件與還價；談判改用 426 畫面（交涉、還價）；外交／人事結果做成對話場景（TK.CL.scene）；天下爭霸字體與按鈕放大重排（按鈕高 30～36、字 12～15、列高 36～58）；戰前道具（軍需購買、出陣帶 2 種、軍令「道具」、電腦會買會用）
 * 說明    : 天下爭霸——外交、貿易畫面。面板登記在 TK.UI.ext：dipl 外交、dact 交涉（選禮物／目標＋使者）、trade 貿易（分頁 mk 市場、mc 商人、rt 通商與商路）。
 * 依賴    : 402（M.crest）、407、408、413（TK.UI.kit）、417
 * ========================================================================== */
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
  const AIC = { gift: 'icon_dip_friendship', ally: 'icon_dip_alliance', truce: 'icon_dip_truce', trade: 'icon_dip_exchange', sur: 'icon_dip_submission', help: 'icon_dip_defense' };   /* 第三批外交圖示；離間、毀約沒有圖 */
  const ACT = [['gift', '送禮'], ['ally', '同盟'], ['truce', '停戰'], ['trade', '通商'], ['split', '離間'], ['sur', '勸降'], ['help', '請求出兵'], ['break', '毀約']], ACS = { help: '請兵' };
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
    /* 交涉按鈕 */ const gy = top + lh - 82, bw = (dw - 28 - 18) / 4;
    X.secHead(dx + 14, gy - 16, dw - 28, '交涉');
    ACT.forEach(([a, n], i) => { const bx = dx + 14 + (i % 4) * (bw + 6), by = gy + Math.floor(i / 4) * 36, ok = a === 'split' || a === 'help' || a === 'gift' ? (a === 'help' && !TK.allied(me, g) ? '要先同盟' : true) : TK.dipOk(me, g, a);
      X.btn(bx, by, bw, 30, bw < 88 && ACS[a] ? ACS[a] : n, () => { if (a === 'break') { if (X.res(TK.dip(me, g, 'break')) && !(TK.CL && TK.CL.scene && TK.CL.scene({ f: g, L: D().FB[me].lead, R: D().FB[g].lead, k: 'break' }))) X.toast('撕毀與' + fd.n + '的同盟'); return; } X.panel({ k: 'dact', g, a, back: p }); }, { fs: bw < 70 ? 12 : 13, main: a === 'ally', off: ok !== true, why: ok, icon: bw >= 88 ? AIC[a] : null }); }); };   /* r3.825：窄的時候只放字（原本圖示把字擠掉，看不出是什麼） */

  /* 交涉：左邊選禮物／目標（武將有頭像、據點有圖），右邊選使者 */
  const J0 = k => k;   /* 台詞鍵（city_life.json dlg） */
  U.ext.dact = function (p) { if (!p.g || !S().F[p.g] || !S().F[p.g].alive) { U.V.pnl = p.back || null; return; }
    const me = pf(), g = p.g, a = p.a, fs = S().F[me], n = (ACT.find(q => q[0] === a) || [, ''])[1], f = X.frame(n + '　' + fname(g), Math.min(800, G.LW - 20), G.LH - 14), x0 = f.x + 14, top = f.y + 40, bot = f.y + f.h - 12, c = ctx();
    const RW = 300, LW = f.w - 28 - RW - 12, rx = x0 + LW + 12, isD = TK.NEGO && TK.DEAL && TK.DEAL.acts.includes(a), edH = 0;
    X.box(x0, top, LW, bot - top, 'rgba(255,250,236,.45)', C.line); X.box(rx, top, RW, bot - top, 'rgba(255,250,236,.55)', C.line);
    /* 左：參數 */
    const lt = top + 8;
    if (a === 'split' || a === 'help') { const r0c = D().S[S().F[me].capId].r, dist = id => (TK.path(r0c, D().S[id].r) || []).length || 99;
      const L = a === 'split' ? TK.heroesOf(g).filter(q => !TK.isLord(q)).sort((p1, q1) => H(p1).loy - H(q1).loy) : Object.keys(S().X).filter(id => { const o = S().X[id].o; return o !== me && o !== g && !(o && (TK.peace(g, o) || TK.peace(me, o))); }).sort((p1, q1) => dist(p1) - dist(q1) || (S().X[q1].city - S().X[p1].city)).slice(0, 40);
      if (p.arg === undefined && L.length) p.arg = L[0];
      X.secHead(x0 + 10, lt + 8, LW - 20, a === 'split' ? '對象' : '目標', L.length + (a === 'split' ? ' 人' : ' 處'));
      const cols = 3, gap = 6, cw = (LW - 20 - gap * (cols - 1)) / cols, ch = 54, gy = lt + 22, gh = bot - gy - 6 - edH;
      if (!L.length) G.txt(a === 'split' ? '沒有可以離間的武將' : '沒有可以攻打的目標', x0 + LW / 2, gy + 40, 12, C.dim, 'center');
      X.scrollBox(x0 + 10, gy, LW - 20, gh, Math.ceil(L.length / cols) * (ch + gap), oy => { const r0 = X.reg(); L.forEach((q, i) => { const bx = x0 + 10 + (i % cols) * (cw + gap), by = gy + Math.floor(i / cols) * (ch + gap) - oy; if (by + ch < gy || by > gy + gh) return; X.setReg(r0 && by >= gy - 1 && by + ch <= gy + gh + 1);
        const on = p.arg === q; X.box(bx, by, cw, ch, on ? 'rgba(201,164,92,.3)' : 'rgba(255,250,236,.85)', on ? '#b8352a' : C.line); if (on) { c.strokeStyle = '#b8352a'; c.lineWidth = 2; G.rr(bx + 1, by + 1, cw - 2, ch - 2, 4); c.stroke(); }
        if (a === 'split') { TK.PORT.draw(q, bx + 5, by + 5, ch - 10, ch - 10); c.strokeStyle = 'rgba(133,79,11,.5)'; c.lineWidth = 1; c.strokeRect(bx + 5.5, by + 5.5, ch - 11, ch - 11);
          const tx = bx + ch; G.txt(X.fit(q, cw - ch - 6, 12), tx, by + 16, 12, C.ink, 'left', G.FONT_S, 900); const ly = H(q).loy; G.txt('忠誠 ' + ly, tx, by + 33, 12, ly < 40 ? '#b8352a' : ly < 60 ? '#b8862a' : '#3b6d11', 'left', G.FONT, 900); G.txt('智 ' + TK.hs(q)[2], tx, by + 46, 12, C.sub); }
        else { const x = S().X[q], im = TK.MAP.img(TK.MAP.bldKey(q), 'bld'), iw = 52; c.fillStyle = 'rgba(60,44,30,.12)'; G.rr(bx + 4, by + 4, iw, ch - 8, 3); c.fill(); if (im) { const k = Math.min(iw / im.width, (ch - 8) / im.height); c.drawImage(im, bx + 4 + (iw - im.width * k) / 2, by + 4 + (ch - 8 - im.height * k) / 2, im.width * k, im.height * k); }
          const tx = bx + iw + 10; G.txt(X.fit(TK.MAP.siteName(q), cw - iw - 14, 12), tx, by + 16, 12, C.ink, 'left', G.FONT_S, 900);
          if (x.o) crest(x.o, tx + 7, by + 34, 7); G.txt(X.fit(fname(x.o), cw - iw - 34, 12), tx + (x.o ? 18 : 0), by + 34, 12, C.sub); G.txt(TK.teams(x.tr) + ' 隊' + (x.city ? '・城' : ''), tx, by + 47, 12, C.sub); }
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
      G.txt('友好度 ' + r.fr, x0 + 152, y + 38, 12, frCol(r.fr), 'left', G.FONT, 900); y += 84;
      const L2 = a === 'ally' ? ['期限 3 年'] : a === 'truce' ? ['期限 1 年', '金 ' + TK.truceCost(g)] : a === 'trade' ? ['每月雙方各收金 ' + TK.mPt(me, g)] : a === 'sur' ? [fname(g) + '的領地、部隊、名物全部歸我方'] : [];
      L2.filter(t => !(isD && /^金 /.test(t))).forEach((t, i) => G.txt(t, x0 + 16, y + i * 22, 13, C.ink, 'left', G.FONT_S, 900)); }
    /* 右：使者 */
    const ok = TK.dipOk(me, g, a, p.arg); X.secHead(rx + 10, top + 16, RW - 20, '使者', '有空 ' + TK.freeTxt());
    const E = TK.heroesOf(me).filter(q => !H(q).arm).sort((p1, q1) => (H(p1).busy - H(q1).busy) || TK.dipRate(me, g, a, q1, p.arg) - TK.dipRate(me, g, a, p1, p.arg)), ey = top + 30, eb = bot - (ok !== true ? 26 : 6), RH = 44;
    if (ok !== true) G.txt(ok, rx + RW / 2, bot - 13, 12, C.red, 'center', G.FONT, 900);
    X.scrollBox(rx + 6, ey, RW - 12, eb - ey, E.length * RH, oy => { const r0 = X.reg(); E.forEach((e, i) => { const yy = ey + i * RH - oy; if (yy + RH < ey || yy > eb) return; X.setReg(r0 && yy >= ey - 1 && yy + RH - 2 <= eb + 1);
      const busy = H(e).busy, rt = isD ? null : Math.round(TK.dipRate(me, g, a, e, p.arg) * 100), st = TK.hs(e), w = RW - 18; X.box(rx + 6, yy, w, RH - 3, i % 2 ? 'rgba(255,250,236,.55)' : 'rgba(255,250,236,.85)', C.line);
      TK.PORT.draw(e, rx + 10, yy + 4, RH - 11, RH - 11); G.txt(X.fit(e, 86, 14), rx + 10 + RH - 4, yy + 13, 14, busy ? C.dim : C.ink, 'left', G.FONT_S, 900); G.txt((a === 'split' || a === 'sur' ? '智 ' + st[2] : '魅 ' + st[4]), rx + 10 + RH - 4, yy + 30, 12, C.sub);
      G.txt(busy ? '已行動' : a === 'gift' || isD ? '' : rt + '%', rx + w - 66, yy + 20, 13, busy ? C.dim : rt >= 60 ? C.ok : rt >= 35 ? C.gold : C.red, 'right', G.FONT, 900);
      X.btn(rx + w - 62, yy + 5, 60, 32, '派遣', () => { { const r9 = TK.TRIP.send('dip', e, S().F[g].capId, { g, act: a, arg: p.arg }); if (typeof r9 === 'object') { X.toast(e + ' 出使' + fname(g) + '，' + TK.mdTxt(r9.dd) + ' 到'); U.V.pnl = p.back; } else X.toast(r9); return; } const r = TK.dip(me, g, a, e, p.arg); if (r === true || r === false) { const AN = { gift: '送禮', split: '離間', sur: '歸順' }, ok = r === true, k = a + (ok ? '_ok' : '_ng'), lead = D().FB[g].lead;   /* 結果做成對話場景：使者先開口，對方勢力主回覆（離間成功由使者回報） */
          if (!(TK.CL && TK.CL.scene && TK.CL.scene(a === 'split' && ok ? { f: g, L: e, R: lead, side: 'L', k, back: p.back } : { f: g, L: e, R: lead, pre: ['L', 'env'], v: { A: AN[a] || '' }, k: J0(k), back: p.back }))) { X.toast(fname(g) + (ok ? '：同意了' : ' 拒絕了')); U.V.pnl = p.back; } } else X.toast(r); }, { fs: 13, main: 1, off: busy || ok !== true || !fs.cmd, why: busy ? '正在忙' : ok }); }); X.setReg(r0); }); };

  /* 電腦的提議：接受／拒絕 */
  /* 電腦的使者：先進對話（使者開口提條件，語氣看實力差距）→ 答應／談條件／回絕；對話台詞沒載入時才直接顯示卡片 */
  const offerTxt = d => { if (!d) return ''; const a = ['gold', 'food', 'iron'].filter(k => d.give && d.give[k]).map(k => TK.RN[k] + ' ' + d.give[k]); if (d.site) a.push('「' + TK.MAP.siteName(d.site) + '」'); return a.join('、'); };
  function propTalk(q) { const g = q.f, me = pf(), fd = D().FB[g], env = TK.heroesOf(g).filter(n => !S().H[n].cap).sort((a1, b1) => TK.hs(b1)[4] - TK.hs(a1)[4])[0] || fd.lead, gap = Math.max(1, TK.facPower(me)) / Math.max(1, TK.facPower(g)), tone = gap >= 1.5 ? 'low' : gap <= 0.67 ? 'high' : 'even', G2 = offerTxt(q.deal);
    const back0 = () => { U.V.pnl = null; }, ks = ['propo_' + q.act + '_' + tone + (G2 ? '' : '_n'), 'propo_' + q.act + '_' + tone];
    return TK.CL && TK.CL.scene && TK.CL.scene({ f: g, L: D().FB[me].lead, R: env, v: { G: G2, T: q.tgt ? TK.MAP.siteName(q.tgt) : '', A: { ally: '結盟', truce: '停戰', trade: '通商', help: '出兵' }[q.act] }, k: ks, back: null,
      after: t => { { const A = { ally: '同盟', truce: '停戰', trade: '通商', help: '請我方出兵' }[q.act] || '', ask = q.deal && q.deal.ask ? Object.keys(q.deal.ask).filter(k => q.deal.ask[k]).map(k => TK.RN[k] + ' ' + q.deal.ask[k]).join('、') : '', dur = { ally: '3 年', truce: '1 年', trade: '長期' }[q.act];   /* r3.825：選項上方一直顯示條款（原本變空白） */
        t.ask = fd.n + '提議' + A + (dur ? '（' + dur + '）' : '') + (G2 ? '　對方給：' + G2 : '') + (ask ? '　我方付：' + ask : '') + (q.tgt ? '　目標：' + TK.MAP.siteName(q.tgt) : ''); }
        t.opts = [{ t: '答應', main: 1, f: () => { if (X.res(TK.propAnswer(0, true)) && !(TK.CL.scene({ f: g, L: D().FB[me].lead, R: env, pre: ['L', 'prop_yes'], k: 'prop_ok', back: null }))) back0(); } },
        { t: '談條件', f: () => { U.V.pnl = { k: 'prop' }; TK.NEGO.open('prop', {}); } },
        { t: '回絕', f: () => { TK.propAnswer(0, false); if (!TK.CL.scene({ f: g, L: D().FB[me].lead, R: env, pre: ['L', 'prop_no'], k: 'prop_ng', back: null })) back0(); } }]; } }); }
  U.ext.prop = function (p) { const L = S().prop || []; if (!L.length) { U.V.pnl = null; return; } const q = L[0], g = q.f, fd = D().FB[g], me = pf();
    if (!q.talked) { q.talked = 1; if (propTalk(q)) return; }
    const f = X.frame(fd.n + '的使者', Math.min(480, G.LW - 40), 256), x0 = f.x + 20, y = f.y + 46;
    if (!K.nine('ui_portrait_frame', x0 - 4, y - 4, 96, 96, 0.3)) X.box(x0 - 4, y - 4, 96, 96, '#efe6d2', '#854f0b'); TK.PORT.draw(fd.lead, x0, y, 88, 88, 1); crest(g, x0 + 84, y + 84, 13);
    const tx = x0 + 112, rel = TK.relOf(me, g), r = TK.rel(me, g); G.txt(fd.n, tx, y + 12, 16, C.ink, 'left', G.FONT_S, 900); chip(tx + 70, y + 2, 46, 18, rel.n, RELC[rel.k]); G.txt('友好度 ' + r.fr, tx + 126, y + 12, 12, frCol(r.fr), 'left', G.FONT, 900);
    const T = { ally: ['提議結盟', '期限 3 年'], truce: ['提議停戰', '期限 1 年'], trade: ['提議港口通商', '每月雙方各收金 ' + TK.mPt(me, g)], help: ['請求出兵', '攻打 ' + (q.tgt ? TK.MAP.siteName(q.tgt) : '') + '（四個月內）'] }[q.act];
    G.txt(T[0], tx, y + 44, 15, '#854f0b', 'left', G.FONT_S, 900); G.txt(T[1], tx, y + 68, 12, C.sub, 'left', G.FONT, 900);
    const dt = q.deal, tl = []; if (dt) { const tx2 = o => ['gold', 'food', 'iron'].filter(k => o && o[k]).map(k => TK.RN[k] + ' ' + o[k]).join('、'); if (tx2(dt.give)) tl.push(['對方給', tx2(dt.give), C.ok]); if (tx2(dt.ask)) tl.push(['要求我方', tx2(dt.ask), '#b8352a']); if (dt.tri) tl.push(['每年進貢', '金 ' + dt.tri, C.ok]); if (dt.site) tl.push(['割讓', TK.MAP.siteName(dt.site), C.ok]); }
    tl.forEach(([a1, b1, cl], i) => { G.txt(a1, tx, y + 92 + i * 20, 12, C.sub, 'left', G.FONT_S, 900); G.txt(b1, tx + 70, y + 92 + i * 20, 12, cl, 'left', G.FONT_S, 900); });
    if (L.length > 1) G.txt('還有 ' + (L.length - 1) + ' 件', f.x + f.w - 20, f.y + 15, 12, C.sub, 'right');
    const by = f.y + f.h - 44, bw3 = 110; X.btn(f.x + f.w / 2 - bw3 * 1.5 - 10, by, bw3, 30, '接受', () => { const env = TK.heroesOf(g).sort((a1, b1) => TK.hs(b1)[4] - TK.hs(a1)[4])[0] || fd.lead; if (X.res(TK.propAnswer(0, true)) && !(TK.CL && TK.CL.scene && TK.CL.scene({ f: g, L: D().FB[me].lead, R: env, pre: ['L', 'prop_yes'], k: 'prop_ok', back: null }))) X.toast(q.act === 'help' ? '答應出兵' : '與' + fd.n + ({ ally: '結盟', truce: '停戰', trade: '開始通商' })[q.act]); }, { fs: 13, main: 1 });
    X.btn(f.x + f.w / 2 - bw3 / 2, by, bw3, 30, '還價', () => { TK.NEGO.open('prop', {}); }, { fs: 13, off: !TK.NEGO });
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
