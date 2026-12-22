/* ==========================================================================
 * 檔案    : js/435_tk_card.js
 * 版本    : r3.826.0  (2026-12-21)　新增：新版介面試做——左側場景插畫＋右側卷軸卡＋左下說話者（UI_UNIFY_PLAN_v2 的 A 版型）；軍備（募兵、訓練、築防）、出征（出發城 → 編成 → 配備 → 戰前軍議）
 * 說明    : 天下爭霸——卷軸卡共用版型 TK.CARD.draw(o)，以及兩組試做頁 U.ext.v2arms、U.ext.v2march。
 *           場景圖：a/tk/scene/scene_<場景>_<文化>.webp（2048×960，右側 40% 放卷軸、左下放半身像）。
 *           文化＝該據點所在區的建築文化（402 rsty）；圖沒載好先用純色底。
 *           卡片結構：標題＋印記 → 副標 → 分頁 → 主結論一行 → 3～4 列「名稱｜數值」 → 附註 → 底部分頁 → 返回＋主鍵。
 * 依賴    : 402（MAP.img、rsty、siteName）、405、406、409（BAT.engPrev）、408（KIT）、413（UI.kit）、421（CL.drawBust）、424（REIN）
 * ========================================================================== */
'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK;
  (function boot() { if (!TK.UI || !TK.UI.kit || !TK.UI.ext || !TK.KIT || !TK.MAP) return setTimeout(boot, 80); init(); })();
  function init() {
    const U = TK.UI, X = U.kit, K = TK.KIT, M = TK.MAP, C = X.C, S = () => TK.S, D = () => TK.D, pf = () => TK.S.pf, ctx = () => G.ctx, H = n => TK.S.H[n];
    const INK = '#2a1c12', SUB = '#6b5640', NAVY = '#1f2f5a', RED = '#a8321f', LINE = 'rgba(120,80,40,.35)';
    const cul = id => (id && D().S[id] ? M.rsty(D().S[id].r) : 'jp') || 'jp';
    const sceneImg = (k, c) => M.img('scene_' + k + '_' + c, 'scene') || M.img('scene_' + k + '_jp', 'scene');
    const busOf = n => (D().HB[n] || {}).bu;
    const CARD = TK.CARD = {};

    /* ---------- 共用版型 ---------- */
    CARD.draw = function (o) { const c = ctx(), W = G.LW, Hh = G.LH, live = X.reg();
      if (live) U.V.pnlBox = { x: 0, y: 0, w: W, h: Hh };
      /* 場景：等比放大蓋滿，靠左對齊（右側 40% 是卷軸卡的位置） */
      const im = sceneImg(o.scene, o.cul || 'jp'); c.fillStyle = '#1a120c'; c.fillRect(0, 0, W, Hh);
      if (im) { const k = Math.max(W / 2048, Hh / 960), dw = 2048 * k, dh = 960 * k; c.drawImage(im, 0, (Hh - dh) / 2, dw, dh); }
      X.push({ x: 0, y: 0, w: W, h: Hh, t: '_bg', f: () => {} });   /* 擋住下層的點擊 */
      /* 頂列：令、時間、金、糧、命令 */
      const fs = S().F[pf()], th = 30 + G.SAFE.t; { const g = c.createLinearGradient(0, 0, W * 0.6, 0); g.addColorStop(0, 'rgba(14,10,8,.85)'); g.addColorStop(1, 'rgba(14,10,8,0)'); c.fillStyle = g; c.fillRect(0, 0, W * 0.62, th); }
      let tx = 10 + G.SAFE.l; c.fillStyle = '#7a1f14'; c.beginPath(); c.arc(tx + 11, G.SAFE.t + 15, 11, 0, 7); c.fill(); c.strokeStyle = '#e8c25a'; c.lineWidth = 1.2; c.stroke(); G.txt('令', tx + 11, G.SAFE.t + 15.5, 12, '#f3e3c0', 'center', G.FONT_S, 900); tx += 30;
      const tt = o.top || TK.timeTxt().replace(/・第.*$/, ''); G.txt(tt, tx, G.SAFE.t + 15, 13, '#f3e3c0', 'left', G.FONT_S, 900); c.font = `900 ${13 * G.FS()}px ${G.FONT_S}`; tx += c.measureText(tt).width + 14;
      for (const r of ['gold', 'food']) { const u = X.resChip(r, tx, G.SAFE.t + 15, fs.res[r] || 0, 0, true); tx += Math.max(u + 12, 60); }
      G.txt('令 ' + fs.cmd, tx + 4, G.SAFE.t + 15, 13, fs.cmd ? '#f3e3c0' : '#e8806c', 'left', G.FONT_S, 900);
      /* 卷軸卡 */
      const cw = Math.max(300, Math.min(420, W * 0.38)), cx = W - cw - 10 - G.SAFE.r, cy = th + 6, ch = Hh - cy - 8 - G.SAFE.b, pad = 16, ix = cx + pad, iw = cw - pad * 2;
      if (!K.washi(cx, cy, cw, ch)) X.box(cx, cy, cw, ch, '#efe6d2', '#854f0b');
      let y = cy + 30; c.font = `900 ${20 * G.FS()}px ${G.FONT_S}`; const tw = c.measureText(o.title).width;
      G.txt(o.title, cx + cw / 2 - (o.seal ? 12 : 0), y, 20, INK, 'center', G.FONT_S, 900);
      if (o.seal) { const sx = cx + cw / 2 - 12 + tw / 2 + 8; c.fillStyle = RED; c.fillRect(sx, y - 10, 20, 20); G.txt(o.seal, sx + 10, y + 0.5, 12, '#f6e6d0', 'center', G.FONT_S, 900); }
      y += 20; c.strokeStyle = LINE; c.lineWidth = 1; c.beginPath(); c.moveTo(ix + 10, y); c.lineTo(ix + iw - 10, y); c.stroke();
      y += 18; if (o.sub) { G.txt(X.fit(o.sub, iw, 14), cx + cw / 2, y, 14, INK, 'center', G.FONT_S, 900); y += 24; }
      const tabs = (T, cur, set, yy, small) => { const n = T.length, gw = 4, bw = (iw - gw * (n - 1)) / n, bh = small ? 24 : 26; T.forEach(([k, t], i) => { const bx = ix + i * (bw + gw), on = cur === k;
          if (on) { c.fillStyle = 'rgba(24,18,14,.88)'; G.rr(bx, yy, bw, bh, bh / 2); c.fill(); }
          G.txt(X.fit(t, bw - 6, small ? 12 : 13), bx + bw / 2, yy + bh / 2 + 1, small ? 12 : 13, on ? '#f3e3c0' : INK, 'center', G.FONT_S, 900); X.push({ x: bx, y: yy, w: bw, h: bh, t, b: 1, f: () => set(k) }); }); return bh; };
      if (o.tabs) y += tabs(o.tabs, o.tab, o.onTab, y - 8) + 6;
      /* 主結論 */
      if (o.pair) { y += 12; const ps = 52, gx = cx + cw / 2; o.pair.forEach((n, i) => { const px = i ? gx + 22 : gx - 22 - ps; c.fillStyle = 'rgba(60,44,30,.15)'; G.rr(px, y - 4, ps, ps, 5); c.fill(); if (n) TK.PORT.draw(n, px, y - 4, ps, ps, 1); else G.txt('—', px + ps / 2, y + ps / 2 - 4, 20, SUB, 'center');
          c.strokeStyle = i ? '#b8862a' : 'rgba(133,79,11,.6)'; c.lineWidth = i ? 2 : 1; G.rr(px, y - 4, ps, ps, 5); c.stroke(); G.txt(i ? '候選' : '現任', px + ps / 2, y - 12, 11, SUB, 'center', G.FONT_S, 900); });
        G.txt('→', gx, y + ps / 2 - 4, 18, '#b8862a', 'center', G.FONT_S, 900); y += ps + 2; }   /* 現任 → 候選 */
      if (o.icons) { const n = o.icons.length; o.icons.forEach((ic, i) => K.icon(ic, cx + cw / 2 + (i - (n - 1) / 2) * 40, y + 10, 30)); y += 30; }
      if (o.adj) { const ay = y + 6; X.btn(ix + 6, ay - 4, 30, 30, '－', o.adj[0], { fs: 15, off: !!o.adj[2] }); X.btn(ix + iw - 36, ay - 4, 30, 30, '＋', o.adj[1], { fs: 15, off: !!o.adj[3] }); }
      G.txt(X.fit(o.main || '', iw - (o.adj ? 80 : 10), 18), cx + cw / 2, y + 11, 18, o.mainCol || NAVY, 'center', G.FONT_S, 900); y += 32;
      c.strokeStyle = 'rgba(150,100,50,.55)'; c.beginPath(); c.moveTo(ix + 10, y); c.lineTo(ix + iw - 10, y); c.stroke(); c.fillStyle = 'rgba(150,100,50,.8)'; for (const ex of [ix + 10, ix + iw - 10]) { c.beginPath(); c.arc(ex, y, 2.2, 0, 7); c.fill(); }
      y += 8;
      /* 名稱｜數值 */
      const by0 = cy + ch - 46, T2 = o.tabs2, per2 = T2 ? (T2.every(q => String(q[1]).length <= 2) ? Math.min(T2.length, 6) : Math.min(T2.length, 4)) : 1, rows2 = T2 ? Math.ceil(T2.length / per2) : 0, gy0 = T2 ? by0 - 8 - rows2 * 28 : by0 - 6;   /* 底部分頁的位置先算好，列表不准壓過去 */
      const GR = o.grid ? Math.ceil(o.grid.length / 2) * 30 + 4 : 0, nr = (o.rows || []).length + (o.note ? 0.8 : 0), rh = Math.min(34, Math.max(20, (gy0 - 4 - y - GR) / Math.max(1, nr)));

      for (const r of o.rows || []) { if (r[3]) { c.fillStyle = 'rgba(201,164,92,.18)'; G.rr(ix - 2, y + 1, iw + 4, rh - 2, 4); c.fill(); X.push({ x: ix - 2, y: y + 1, w: iw + 4, h: rh - 2, t: r[0], row: 1, f: r[3] }); }   /* 可點的列（底色淡金、右邊加 ›） */
        G.txt(X.fit(r[0], iw * 0.42, 14), ix + 4, y + rh / 2, 14, r[4] || INK, 'left', G.FONT_S, 900); G.txt(X.fit(String(r[1]), iw * 0.58 - (r[3] ? 22 : 8), 14), ix + iw - (r[3] ? 16 : 4), y + rh / 2, 14, r[2] || NAVY, 'right', G.FONT_S, 900); if (r[3]) G.txt('›', ix + iw - 4, y + rh / 2, 16, SUB, 'right', G.FONT_S, 900);
        y += rh; c.strokeStyle = LINE; c.beginPath(); c.moveTo(ix, y); c.lineTo(ix + iw, y); c.stroke(); }
      if (o.grid) { const gw2 = (iw - 6) / 2; o.grid.forEach((g, i) => { const gx = ix + (i % 2) * (gw2 + 6), gyy = y + Math.floor(i / 2) * 30 + 2;   /* 兩欄小卡（出征編成的武將） */
          c.fillStyle = g.f ? 'rgba(201,164,92,.2)' : 'rgba(255,255,255,.3)'; G.rr(gx, gyy, gw2, 26, 5); c.fill(); c.strokeStyle = 'rgba(133,79,11,.35)'; c.lineWidth = 1; G.rr(gx + .5, gyy + .5, gw2 - 1, 25, 5); c.stroke();
          G.txt(X.fit(g.t, gw2 * 0.5, 13), gx + 6, gyy + 13.5, 13, g.col || INK, 'left', G.FONT_S, 900); G.txt(X.fit(g.v || '', gw2 * 0.5 - 8, 12), gx + gw2 - 6, gyy + 13.5, 12, g.vcol || NAVY, 'right', G.FONT_S, 900);
          if (g.f) X.push({ x: gx, y: gyy, w: gw2, h: 26, t: g.t, b: 1, f: g.f }); }); y += GR; }
      if (o.note) { G.txt(X.fit(o.note, iw, 12), cx + cw / 2, y + rh * 0.4, 12, SUB, 'center', G.FONT_S, 800); y += rh * 0.8; }
      const by = by0;
      if (T2) { const per = per2, bh2 = 24; for (let r = 0; r < rows2; r++) tabs(T2.slice(r * per, r * per + per), o.tab2, o.onTab2, gy0 + r * (bh2 + 4), 1); }
      /* 返回＋主鍵 */
      const bw = (iw - 10) / 2; X.btn(ix, by, bw * 0.8, 34, '返回', o.back || (() => X.back()), { fs: 14 });
      if (o.act) X.btn(ix + bw * 0.8 + 10, by, iw - bw * 0.8 - 10, 34, o.act[0], o.act[1], Object.assign({ fs: 14, main: 1 }, o.act[2] || {}));
      /* 左下：說話者 */
      if (o.spk && o.spk.n) { const bs = Math.min(Hh * 0.5, 210), sx = 4 + G.SAFE.l, sy = Hh - bs - 6 - G.SAFE.b, stripY = Hh - 56 - G.SAFE.b, stripW = cx - 16;
        if (TK.CL && TK.CL.drawBust) TK.CL.drawBust(busOf(o.spk.n), o.spk.n, sx, sy, bs, false, false);
        const g = c.createLinearGradient(0, 0, stripW, 0); g.addColorStop(0, 'rgba(12,9,7,.9)'); g.addColorStop(0.8, 'rgba(12,9,7,.75)'); g.addColorStop(1, 'rgba(12,9,7,0)'); c.fillStyle = g; c.fillRect(0, stripY, stripW, 54);
        const lx = Math.min(sx + bs * 0.62, stripW * 0.35); G.txt(o.spk.n, lx, stripY + 12, 12, '#e8c25a', 'left', G.FONT_S, 900); c.font = `900 ${14 * G.FS()}px ${G.FONT_S}`; const L2 = G.wrap(o.spk.t || '', stripW - lx - 16); if (L2.length > 1) { G.txt(L2[0], lx, stripY + 28, 13, '#f3e8d2', 'left', G.FONT_S, 900); G.txt(X.fit(L2.slice(1).join(''), stripW - lx - 16, 13), lx, stripY + 44, 13, '#f3e8d2', 'left', G.FONT_S, 900); } else G.txt(L2[0] || '', lx, stripY + 32, 14, '#f3e8d2', 'left', G.FONT_S, 900); }   /* 窄畫面台詞換兩行 */
      else if (o.spk && o.spk.t) { const stripY = Hh - 46 - G.SAFE.b, stripW = cx - 16, g = c.createLinearGradient(0, 0, stripW, 0); g.addColorStop(0, 'rgba(12,9,7,0)'); g.addColorStop(0.15, 'rgba(12,9,7,.8)'); g.addColorStop(0.85, 'rgba(12,9,7,.8)'); g.addColorStop(1, 'rgba(12,9,7,0)'); c.fillStyle = g; c.fillRect(0, stripY, stripW, 34); G.txt(X.fit(o.spk.t, stripW - 40, 14), stripW / 2, stripY + 17, 14, '#f3e8d2', 'center', G.FONT_S, 900); }
    };
    /* 說話的人：該城城主，沒有就挑一位在城的家臣 */
    const spkOf = id => { const x = S().X[id], lead = D().FB[pf()].lead; if (x && x.lord) return x.lord; const L = TK.heroesOf(pf()).filter(n => H(n).at === id && !H(n).arm); return L.find(n => n !== lead) || L[0] || lead; };
    const costTxt = cst => Object.keys(cst).filter(r => cst[r] > 0).map(r => TK.RN[r] + ' ' + cst[r]).join('　') || '—';

    /* ---------- 軍備（募兵、訓練、築防） ---------- */
    U.ext.v2arms = function (p) { const id = p.id, x = S().X[id], f = pf(), s = S().F[f], m = D().N.mil; if (!x || x.o !== f) { U.V.pnl = null; return; } p.tab = p.tab || 'rec';
      const ks = TK.TT.filter(k => m.types[k]); p.uk = p.uk && ks.includes(p.uk) ? p.uk : ks[0]; const tn = k => TK.ttName(k);
      const base = { cul: cul(id), title: { rec: '招募士兵', tr: '操練軍士', def: '築防' }[p.tab], seal: '令', sub: M.siteName(id), tabs: [['rec', '募兵'], ['tr', '訓練'], ['def', '築防']], tab: p.tab, onTab: k => { p.tab = k; p.n = null; }, back: () => { U.V.pnl = p.back || null; } };
      const free = TK.heroesOf(f).filter(n => H(n).at === id && !H(n).busy && !H(n).arm).sort((a, b) => TK.hs(b)[0] - TK.hs(a)[0]);
      if (p.tab === 'rec') { const hei = TK.heiei(x);
        if (!hei) return CARD.draw(Object.assign(base, { scene: 'drill', main: '兵營尚未建立', mainCol: RED, rows: ks.slice(0, 3).map(k => [tn(k), '須有兵營', RED]), spk: { n: spkOf(id), t: '先為新兵準備落腳的地方。' }, act: ['興建兵營', () => { U.V.pnl = { k: 'city', id }; X.toast('選一塊空地蓋兵營'); }] }));
        const left = TK.recruitLeft(f, id), have = x.tr[p.uk] || 0; if (p.n == null) p.n = Math.min(5, left); p.n = Math.max(0, Math.min(p.n, left)); const cst = TK.troopCost(p.uk, p.n, f), ok = p.n > 0 && TK.afford(f, cst);
        return CARD.draw(Object.assign(base, { scene: 'drill', main: tn(p.uk) + '　' + p.n + ' 隊', adj: [() => { p.n = Math.max(0, p.n - 1); }, () => { p.n = Math.min(left, p.n + 1); }, p.n <= 0, p.n >= left],
          rows: [['城內' + tn(p.uk), have + ' → ' + (have + p.n) + ' 隊'], ['費用', costTxt(cst), ok || !p.n ? NAVY : RED], ['本旬還可徵', left + ' 隊・每旬糧 +' + Math.round(p.n * (m.upkeep || 1))]],
          tabs2: ks.map(k => [k, tn(k)]), tab2: p.uk, onTab2: k => { p.uk = k; p.n = null; },
          spk: { n: spkOf(id), t: !left ? '本旬已徵滿，下一旬再說。' : !ok && p.n ? '錢糧不夠，先少徵幾隊。' : '本旬還能徵 ' + left + ' 隊。' },
          act: ['徵募 ' + p.n + ' 隊', () => { const r = TK.recruit(f, id, p.uk, p.n); if (r === true) { X.toast('徵募 ' + tn(p.uk) + ' ' + p.n + ' 隊'); p.n = null; } else X.toast(r); }, { off: !ok, why: !left ? '本旬徵兵已達上限' : '資源不足' }] })); }
      if (p.tab === 'tr') { const lv = s.lv[p.uk], need = m.xpNeed[lv], cap = TK.lvCap ? TK.lvCap(f, p.uk) : 5; p.hi = Math.min(p.hi || 0, Math.max(0, free.length - 1)); const h = free[p.hi];
        const capd = lv >= cap; return CARD.draw(Object.assign(base, { scene: 'drill', main: tn(p.uk) + (capd ? '　已達上限' : '操練'), mainCol: capd ? RED : null, rows: [['兵種等級', 'Lv' + lv + '／' + cap + (need != null && !capd ? '　' + s.xp[p.uk] + '／' + need : '')], ['教官', h ? h + '（統率 ' + TK.hs(h)[0] + '）' : '沒有空閒的武將', h ? NAVY : RED], ['本旬增加', h ? '+' + TK.trainGain(id, h) + ' 經驗' : '—']],
          note: free.length > 1 ? '－／＋ 換教官' : '', tabs2: ks.map(k => [k, tn(k)]), tab2: p.uk, onTab2: k => { p.uk = k; },
          spk: { n: h || spkOf(id), t: capd ? '要先研發兵法，才能再往上練。' : h ? '交給我，這一旬把' + tn(p.uk) + '練起來。' : '城裡沒有空閒的人手。' },
          act: [h ? '派 ' + h + ' 操練' : '沒有教官', () => { const r = TK.train(f, id, p.uk, h); if (r === true) X.toast(h + ' 開始操練' + tn(p.uk)); else X.toast(r); }, { off: !h || !s.cmd || capd, why: capd ? '已達上限，要先研發兵法' : !h ? '沒有空閒的武將' : '命令不足' }],
          adj: free.length > 1 ? [() => { p.hi = (p.hi + free.length - 1) % free.length; }, () => { p.hi = (p.hi + 1) % free.length; }] : null })); }
      /* 築防 */ { const cap = TK.defCap(id), amt = p.amt || 500; p.hi = Math.min(p.hi || 0, Math.max(0, free.length - 1)); const h = free[p.hi], full = x.def.lv >= cap;
        return CARD.draw(Object.assign(base, { scene: 'workshop', main: '城防 Lv' + x.def.lv + '／' + cap, adj: free.length > 1 ? [() => { p.hi = (p.hi + free.length - 1) % free.length; }, () => { p.hi = (p.hi + 1) % free.length; }] : null,
          rows: [['經驗', full ? '已達上限' : x.def.xp + '／' + m.defNeed], ['負責人', h || '沒有空閒的武將', h ? NAVY : RED], ['投入 金' + amt, h ? '經驗 +' + TK.fortGain(amt, h, f) : '—', s.res.gold >= amt ? NAVY : RED]],
          note: free.length > 1 ? '－／＋ 換負責人' : '', tabs2: [[500, '方案一　金500'], [1000, '方案二　金1000']], tab2: amt, onTab2: v => { p.amt = v; },
          spk: { n: h || spkOf(id), t: full ? '城防已經修到頂了。' : '加固城牆，敵來時也安心。' },
          act: ['投入 金' + amt, () => { const r = TK.fortify(f, id, 'gold', amt, h); if (r === true) X.toast('城防經驗 +' + TK.fortGain(amt, h, f)); else X.toast(r); }, { off: !h || full || s.res.gold < amt || !s.cmd, why: full ? '已達上限' : !h ? '沒有空閒的武將' : '資源或命令不足' }] })); } };

    /* ---------- 開發（農業、商業、治安、技術）＋賞賜人民 ---------- */
    U.ext.v2dev = function (p) { const id = p.id, x = S().X[id], f = pf(), fs = S().F[f], N = D().N; if (!x || x.o !== f || !x.city) { U.V.pnl = p.back || null; return; }
      const items = Object.keys(TK.DEV); p.it = p.it || items[0]; const back = () => { U.V.pnl = p.back || null; };
      const base = { scene: 'village', cul: cul(id), seal: '令', sub: M.siteName(id), tabs: items.map(k => [k, TK.DEV[k][0]]).concat([['rel', '賞賜']]), tab: p.it, onTab: k => { p.it = k; p.hi = 0; }, back };
      if (p.it === 'rel') { const wt = TK.reliefWait(x), gn = TK.reliefGain(x); p.rr = p.rr || 'gold'; const cst = TK.reliefCost(x, p.rr), ok = !wt && gn > 0 && fs.cmd > 0 && (fs.res[p.rr] || 0) >= cst;
        return CARD.draw(Object.assign(base, { title: '賞賜人民', main: '安撫城民', icons: [p.rr === 'gold' ? 'icon_gold' : 'icon_food'], rows: [['現有治安', Math.round(x.dev.sec) + ' → ' + Math.round(x.dev.sec + (ok ? gn : 0))], ['支出', TK.RN[p.rr] + ' ' + cst, (fs.res[p.rr] || 0) >= cst ? NAVY : RED], ['下次可賞賜', wt ? wt + ' 回合後' : '現在', wt ? RED : NAVY]],
          tabs2: [['gold', '支付金錢'], ['food', '發放兵糧']], tab2: p.rr, onTab2: k => { p.rr = k; }, spk: { n: spkOf(id), t: wt ? '剛賞賜過，再等一等。' : gn <= 0 ? '城中安定，不必再賞。' : p.rr === 'food' ? '先留足兵糧，再開倉。' : '賞些銀錢，百姓自然安心。' },
          act: ['核對賞賜', () => { const r = TK.relief(f, id, p.rr); if (r === true) X.toast('治安 +' + gn); else X.toast(r); }, { off: !ok, why: wt ? '剛賞賜過' : gn <= 0 ? '治安已滿' : !fs.cmd ? '命令不足' : '資源不足' }] })); }
      const k = p.it, si = TK.DEV[k][1], v = x.dev[k], cp = TK.devCap(k), full = v >= cp, L = TK.heroesOf(f).filter(n => H(n).at === id && !H(n).busy && !H(n).arm && !H(n).learn).sort((a, b) => TK.hs(b)[si] - TK.hs(a)[si]);
      p.hi = Math.max(0, Math.min(p.hi || 0, L.length - 1)); const h = L[p.hi], g = h ? TK.devGain(x, k, h) : 0, J = (S().JB || []).filter(o => o.k === 'dev' && o.id === id && o.item === k), ST = ['統率', '武力', '智力', '政治', '魅力'];
      return CARD.draw(Object.assign(base, { title: '開發' + TK.DEV[k][0], icons: null, main: h || '沒有空閒的武將', mainCol: h ? NAVY : RED, adj: L.length > 1 ? [() => { p.hi = (p.hi + L.length - 1) % L.length; }, () => { p.hi = (p.hi + 1) % L.length; }] : null,
        rows: [[ST[si], h ? String(TK.hs(h)[si]) : '—'], [TK.DEV[k][0], full ? Math.round(v) + '（已達上限）' : Math.round(v) + ' → ' + Math.round(Math.min(cp, v + g)), full ? RED : NAVY], ['工期', '一旬'], ['費用', '金 ' + N.dev.cost, fs.res.gold >= N.dev.cost ? NAVY : RED]],
        note: J.length ? J.map(o => o.n).join('、') + ' 執行中' : L.length > 1 ? '－／＋ 換人（依' + ST[si] + '排序）' : '',
        spk: { n: h || spkOf(id), t: full ? '這一項已經做到頂了。' : h ? { agr: '給我一旬，先把田渠疏通。', com: '市集熱絡起來，稅收自然多。', sec: '巡夜加派人手，城裡會安穩些。', tec: '工匠們手藝精進，城裡自然興旺。' }[k] || '交給我吧。' : '城裡沒有空閒的人手。' },
        act: [h ? '派遣' + h : '無人可派', () => { const r = TK.dev(f, id, k, h); if (r === true) { X.toast(h + ' 前往開發' + TK.DEV[k][0]); p.hi = 0; } else X.toast(r); }, { off: !h || full || !fs.cmd || fs.res.gold < N.dev.cost, why: full ? '已達上限' : !h ? '沒有空閒的武將' : !fs.cmd ? '命令不足' : '資源不足' }] })); };

    /* ---------- 任命城主（現任 → 候選比較） ---------- */
    U.ext.v2lord = function (p) { const id = p.id, x = S().X[id], f = pf(), lead = D().FB[f].lead; if (!x || x.o !== f || !x.city) { U.V.pnl = p.back || null; return; }
      const L = [''].concat(TK.heroesOf(f).filter(n => n !== x.lord).sort((a, b) => (TK.hs(b)[3] + TK.hs(b)[2]) - (TK.hs(a)[3] + TK.hs(a)[2]))); p.ci = Math.max(0, Math.min(p.ci == null ? 1 : p.ci, L.length - 1));
      const n = L[p.ci], cur = x.lord || '', hs0 = cur ? TK.hs(cur) : null, hs1 = n ? TK.hs(n) : null, now = n && Object.keys(S().X).find(k => S().X[k].lord === n);
      const cmp = (lab, i) => { const a = hs0 ? hs0[i] : 0, b2 = hs1 ? hs1[i] : 0, d = b2 - a; return [lab, (hs0 ? a : '—') + ' → ' + (hs1 ? b2 : '—') + (hs0 && hs1 ? '　' + (d >= 0 ? '+' : '') + d : ''), !hs0 || !hs1 ? NAVY : d >= 0 ? '#3b6d11' : RED]; };
      const busy = n && (H(n).arm || H(n).cap), cap = x.cap;
      return CARD.draw({ scene: 'hall', cul: cul(id), title: '任命城主', seal: '令', sub: M.siteName(id) + (cap ? '　主城直轄' : ''), pair: [cur, n], main: n || '（不設城主）', adj: L.length > 1 ? [() => { p.ci = (p.ci + L.length - 1) % L.length; }, () => { p.ci = (p.ci + 1) % L.length; }] : null,
        rows: [cmp('政治', 3), cmp('統率', 0), ['現職', !n ? '—' : now ? M.siteName(now) + ' 城主' : H(n).arm ? '出征中' : '所在 ' + M.siteName(H(n).at), now || busy ? '#9a5a10' : NAVY]],
        note: cap ? '主城由主公下令，不會自動開發' : now ? '調來後，' + M.siteName(now) + ' 城主空缺' : '', back: () => { U.V.pnl = p.back || null; },
        spk: { n: n || cur || lead, t: !n ? '不設城主，城中諸事由主公親裁。' : busy ? '屬下正在出征，回城後才能就任。' : '城中諸事，交給我吧！' },
        act: ['任命', () => { const r = TK.setLord(f, id, n); if (r === true) { U.V.pnl = p.back || null; if (n && TK.CL && TK.CL.scene) TK.CL.scene({ f, L: lead === n ? '' : lead, R: n, k: 'lord', v: { C: M.siteName(id) } }); } else X.toast(r); }, { off: !!busy, why: '出征或被俘中' }] }); };

    /* ---------- 出征（出發城 → 編成 → 配備 → 戰前軍議） ---------- */
    const keepOf = (x, mode) => mode === 'def' ? Math.max(x.city ? 10 : 5, Math.ceil(TK.teams(x.tr) * 0.3)) : (x.city ? 10 : 5);
    function plan(p) { const S0 = S(), f = pf(), x = S0.X[p.from], keep = keepOf(x, p.mode), pool = Object.assign({}, x.tr); let cut = keep;
      for (const k of Object.keys(pool).sort((a, b) => pool[a] - pool[b])) { const v = Math.min(pool[k], cut); pool[k] -= v; cut -= v; if (!cut) break; }   /* 留守先扣少的兵種，主力留給出陣 */
      const hs = TK.freeHeroes(f).filter(n => S0.H[n].at === p.from && !S0.H[n].learn && !(S0.H[n].away > S0.t)).sort((a, b) => TK.hs(b)[0] - TK.hs(a)[0]).slice(0, TK.maxGen(p.tgt)), u = [];
      for (const n of hs) { const k = Object.keys(pool).sort((a, b) => pool[b] - pool[a])[0]; if (!k || !pool[k]) break; const c2 = Math.min(TK.leadTeams(n), pool[k]); u.push({ n, k, c: c2 }); pool[k] -= c2; }
      return { u, keep, hs, have: TK.teams(x.tr) }; }
    U.ext.v2march = function (p) { const S0 = S(), f = pf(), tgt = p.tgt, tx = S0.X[tgt]; if (!tx) { U.V.pnl = null; return; } p.step = p.step || 'from'; p.mode = p.mode || 'def';
      const r1 = D().S[tgt].r, C0 = TK.sitesOf(f).map(id => { const pa = TK.path(D().S[id].r, r1); return pa ? { id, pa, eta: Math.max(1, TK.eta({ f, path: pa, i: 0 })), spare: Math.max(0, TK.teams(S0.X[id].tr) - keepOf(S0.X[id], 'atk')), gen: TK.freeHeroes(f).filter(n => S0.H[n].at === id).length } : null; }).filter(q => q && q.gen > 0 && q.spare > 0);
      p.sort = p.sort || 'eta'; C0.sort((a, b) => p.sort === 'eta' ? a.eta - b.eta || b.spare - a.spare : p.sort === 'tr' ? b.spare - a.spare : (TK.BAT.engPrev(b.id).length - TK.BAT.engPrev(a.id).length) || a.eta - b.eta);
      const back = () => { const pr = { from: null, form: 'from', edit: 'form', eq: 'form', conf: 'eq' }[p.step]; if (pr) p.step = pr; else U.V.pnl = p.back || null; }, tn = M.siteName(tgt), tc = cul(tgt);
      if (p.step === 'from') { if (!C0.length) return CARD.draw({ scene: 'march', cul: tc, title: '出發城', seal: '令', sub: tn, main: '沒有可出陣的據點', mainCol: RED, rows: [['武將', '至少 1 名'], ['駐軍', '多於留守']], back, spk: { n: D().FB[pf()].lead, t: '兵將不足，先整備再說。' } });
        p.fi = Math.max(0, Math.min(p.fi || 0, C0.length - 1)); const q = C0[p.fi], eg = TK.BAT.engPrev(q.id);
        return CARD.draw({ scene: 'march', cul: cul(q.id), title: '出發城', seal: '令', sub: '目標　' + tn, tabs: [['eta', '抵達旬'], ['tr', '可派兵'], ['eng', '工坊']], tab: p.sort, onTab: k => { p.sort = k; p.fi = 0; },
          main: M.siteName(q.id), adj: C0.length > 1 ? [() => { p.fi = (p.fi + C0.length - 1) % C0.length; }, () => { p.fi = (p.fi + 1) % C0.length; }] : null,
          rows: [['抵達', q.eta + ' 回合後'], ['可派兵', q.spare + ' 隊'], ['可用武將', q.gen + ' 名'], ['可帶器械', tx.o ? (eg.join('、') || '無（沒有工坊）') : '—']], note: (p.fi + 1) + '／' + C0.length + '　依「' + { eta: '抵達旬', tr: '可派兵', eng: '工坊' }[p.sort] + '」排序',
          back, spk: { n: spkOf(q.id), t: eg.length && tx.o ? '若從此城出兵，便能帶上' + eg[0] + '。' : '從這裡出兵，' + q.eta + ' 回合可到。' }, act: ['選定此城', () => { if (p.from !== q.id) p.u = null; p.from = q.id; p.step = 'form'; }] }); }
      const P0 = plan(p); if (p.mode === 'man' && !p.u) p.u = P0.u.map(q => Object.assign({}, q)); const u = p.mode === 'man' ? p.u : P0.u, tr = TK.unitsTr(u), n = TK.teams(tr), sd = TK.siteSide(tgt), me0 = { f, tr, H: u.map(q => q.n) }, my = TK.power(me0, sd), dp = TK.power(sd, me0), rt = dp ? my / dp : 9;
      const fx = S0.X[p.from], freeAt = () => TK.freeHeroes(f).filter(q => S0.H[q].at === p.from && !S0.H[q].learn && !(S0.H[q].away > S0.t)).sort((a, b) => TK.hs(b)[0] - TK.hs(a)[0]), mg = TK.maxGen(tgt);
      const usedK = (k, ex) => u.filter((q, i) => q.k === k && i !== ex).reduce((a, q) => a + q.c, 0), leftK = (k, ex) => Math.max(0, (fx.tr[k] || 0) - usedK(k, ex));   /* 城裡這種兵還剩多少（扣掉其他武將已帶的） */
      if (p.step === 'form') { const man = p.mode === 'man', rows = [['留守', (P0.have - n) + ' 隊', P0.have - n < keepOf(fx, 'atk') ? RED : NAVY], ['對守軍', rt >= 9 ? '空城' : rt.toFixed(2) + ' 倍', rt >= 1.2 ? NAVY : RED]];
        let grid = null; if (man) { grid = u.map((q, i) => ({ t: q.n, v: TK.ttName(q.k) + q.c, f: () => { p.ei = i; p.step = 'edit'; } }));
          const fr = freeAt().filter(q => !u.some(e => e.n === q)); if (u.length < mg && fr.length) grid.push({ t: '＋ 武將', v: '還可 ' + (mg - u.length), col: NAVY, vcol: SUB, f: () => { const k = Object.keys(fx.tr).filter(k2 => leftK(k2) > 0).sort((a, b) => leftK(b) - leftK(a))[0] || Object.keys(fx.tr)[0]; u.push({ n: fr[0], k, c: Math.min(TK.leadTeams(fr[0]), leftK(k)) }); p.ei = u.length - 1; p.step = 'edit'; } }); }
        else rows.unshift(['城內原有', P0.have + ' 隊']), rows.push(['武將', u.map(q => q.n + ' ' + TK.ttName(q.k) + q.c).join('、') || '沒有可出陣的武將']);
        return CARD.draw({ scene: 'council', cul: cul(p.from), title: '出征編成', seal: '令', sub: M.siteName(p.from) + '　→　' + tn, tabs: [['def', '守城優先'], ['atk', '攻城優先'], ['man', '手動']], tab: p.mode, onTab: k => { p.mode = k; if (k === 'man' && !p.u) p.u = P0.u.map(q => Object.assign({}, q)); },
          main: '出陣 ' + n + ' 隊', rows, grid, note: man && u.length <= 2 ? '點武將可換人、換兵種、改隊數' : '', back, spk: { n: u[0] ? u[0].n : spkOf(p.from), t: rt < 1 ? '兵力不足，硬攻只怕吃虧。' : '請確認守將與行軍糧秣。' }, act: ['查看配備', () => { p.step = 'eq'; }, { off: !n, why: '沒有可出陣的兵' }] }); }
      if (p.step === 'edit') { const q = u[p.ei]; if (!q) { p.step = 'form'; return; } const lead = TK.leadTeams(q.n), mx = Math.min(lead, leftK(q.k, p.ei)), ks = Object.keys(fx.tr).filter(k => (fx.tr[k] || 0) > 0);
        q.c = Math.max(0, Math.min(q.c, mx)); const others = freeAt().filter(e => e === q.n || !u.some(o2 => o2.n === e)), hi = others.indexOf(q.n);
        return CARD.draw({ scene: 'council', cul: cul(p.from), title: '調整隊將', seal: '令', sub: q.n + '　統率 ' + TK.hs(q.n)[0] + '・帶兵上限 ' + lead + ' 隊',
          main: TK.ttName(q.k) + '　' + q.c + ' 隊', adj: [() => { q.c = Math.max(0, q.c - 1); }, () => { q.c = Math.min(mx, q.c + 1); }, q.c <= 0, q.c >= mx],
          rows: [['城內' + TK.ttName(q.k), '還剩 ' + (leftK(q.k, p.ei) - q.c) + ' 隊'], ['換人', others.length > 1 ? others[(hi + 1) % others.length] + '（統率 ' + TK.hs(others[(hi + 1) % others.length])[0] + '）' : '沒有其他人選', others.length > 1 ? NAVY : SUB, others.length > 1 ? () => { q.n = others[(hi + 1) % others.length]; } : null],
            ['帶滿', mx + ' 隊', NAVY, () => { q.c = mx; }], ['移出編成', '', RED, () => { u.splice(p.ei, 1); p.step = 'form'; }, RED]],
          tabs2: ks.map(k => [k, TK.ttName(k)]), tab2: q.k, onTab2: k => { q.k = k; q.c = Math.min(TK.leadTeams(q.n), leftK(k, p.ei)); },
          back: () => { p.step = 'form'; }, spk: { n: q.n, t: q.c >= lead ? '帶滿了，再多就管不動。' : '屬下願領' + TK.ttName(q.k) + q.c + '隊出陣。' }, act: ['完成', () => { if (!q.c) u.splice(p.ei, 1); p.step = 'form'; }] }); }
      if (p.step === 'eq') { const eg = tx.o ? TK.BAT.engPrev(p.from) : [], E = (D().N.mil.siege || {}).eng || {}, ek = Object.keys(E).filter(k => eg.includes(E[k].n));
        return CARD.draw({ scene: 'workshop', cul: cul(p.from), title: '攻城器械', seal: '印', sub: M.siteName(p.from), main: eg.length ? '工坊　自動配備' : '這一戰不帶器械', mainCol: eg.length ? NAVY : SUB,
          rows: (ek.length ? ek.map(k => [E[k].n, X.fit(E[k].d || '攻城用', 160, 14)]) : [['原因', tx.o ? '出發城沒有工坊' : '目標沒有城牆']]).concat([['出發前', '再次確認']]),
          back, spk: { n: spkOf(p.from), t: eg.length ? '本軍將攜' + eg.join('、') + '出陣。' : '沒有器械，只能靠兵力硬攻。' }, act: ['下一步', () => { p.step = 'conf'; }] }); }
      /* 戰前軍議 */ { const pa = TK.path(D().S[p.from].r, r1), eta = Math.max(1, TK.eta({ f, path: pa, i: 0 })), food = TK.marchCost(tr), rv = TK.REIN ? TK.REIN.expect(f, tgt) : 0, fs = S0.F[f];
        return CARD.draw({ scene: 'council', cul: cul(p.from), title: '戰前軍議', seal: '令', sub: M.siteName(p.from) + '　→　' + tn, main: '出陣 ' + n + ' 隊・' + eta + ' 回合後抵達',
          rows: [['兵糧', (food ? '−' + food : '0') + '（剩 ' + Math.floor(fs.res.food - food) + '）', fs.res.food >= food ? NAVY : RED], ['戰力比', rt >= 9 ? '空城' : rt.toFixed(2) + ' 倍', rt >= 1.2 ? NAVY : RED], ['附近可援', rv ? '最多 ' + rv + ' 隊' : '無'], ['命令', fs.cmd + ' 點', fs.cmd ? NAVY : RED]],
          back, spk: { n: u[0] ? u[0].n : spkOf(p.from), t: rt >= 1.2 ? '萬事俱備，只待主公一聲令下。' : '敵眾我寡，主公三思。' },
          act: ['出陣', () => { const r = TK.march(f, p.from, tgt, u.map(q => ({ n: q.n, k: q.k, c: q.c })), 'atk'); if (r && typeof r === 'object') { X.toast('出陣：' + n + ' 隊，' + eta + ' 回合後抵達'); U.V.pnl = null; } else X.toast(String(r)); }, { off: !n || fs.res.food < food || !fs.cmd, why: !n ? '沒有兵' : fs.res.food < food ? '兵糧不足' : '命令不足' }] }); } };
  }
})();
