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
    const CARD = TK.CARD = { autoL: true };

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
      const big = o.size !== 'S',   /* r3.826：一律用大卡（Laymu）；要小卡才傳 size:'S' */ cw = big ? Math.max(330, Math.min(560, W * 0.48)) : Math.max(300, Math.min(420, W * 0.38)),   /* r3.826：大卡＝內容放不下、或不用半身像的頁 */ cx = W - cw - 10 - G.SAFE.r, cy = th + 6, ch = Hh - cy - 8 - G.SAFE.b, pad = 16, ix = cx + pad, iw = cw - pad * 2;
      if (!K.washi(cx, cy, cw, ch)) X.box(cx, cy, cw, ch, '#efe6d2', '#854f0b');
      let y = cy + 30; c.font = `900 ${20 * G.FS()}px ${G.FONT_S}`; const tw = c.measureText(o.title).width;
      G.txt(o.title, cx + cw / 2 - (o.seal ? 12 : 0), y, 20, INK, 'center', G.FONT_S, 900);
      if (o.seal) { const sx = cx + cw / 2 - 12 + tw / 2 + 8; c.fillStyle = RED; c.fillRect(sx, y - 10, 20, 20); G.txt(o.seal, sx + 10, y + 0.5, 12, '#f6e6d0', 'center', G.FONT_S, 900); }
      y += 20; c.strokeStyle = LINE; c.lineWidth = 1; c.beginPath(); c.moveTo(ix + 10, y); c.lineTo(ix + iw - 10, y); c.stroke();
      y += 18; if (o.sub) { G.txt(X.fit(o.sub, iw, 14), cx + cw / 2, y, 14, INK, 'center', G.FONT_S, 900); y += 24; }
      const tabs = (T, cur, set, yy, small) => { const n = T.length, gw = 4, bw = (iw - gw * (n - 1)) / n, bh = small ? 24 : 26; T.forEach(([k, t], i) => { const bx = ix + i * (bw + gw), on = cur === k;
          if (on) { c.fillStyle = 'rgba(24,18,14,.88)'; G.rr(bx, yy, bw, bh, bh / 2); c.fill(); }
          G.txt(X.fit(t, bw - 6, small ? 12 : 13), bx + bw / 2, yy + bh / 2 + 1, small ? 12 : 13, on ? '#f3e3c0' : INK, 'center', G.FONT_S, 900); X.push({ x: bx, y: yy, w: bw, h: bh, t, b: 1, wide: 1, f: () => set(k) }); }); return bh; };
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
          if (g.f) X.push({ x: gx, y: gyy, w: gw2, h: 26, t: g.t, b: 1, wide: 1, f: g.f }); }); y += GR; }
      if (o.note) { G.txt(X.fit(o.note, iw, 12), cx + cw / 2, y + rh * 0.4, 12, SUB, 'center', G.FONT_S, 800); y += rh * 0.8; }
      const by = by0;
      if (T2) { const per = per2, bh2 = 24; for (let r = 0; r < rows2; r++) tabs(T2.slice(r * per, r * per + per), o.tab2, o.onTab2, gy0 + r * (bh2 + 4), 1); }
      /* 返回＋主鍵 */
      const bw = (iw - 10) / 2; X.btn(ix, by, o.act ? bw : iw, 34, '返回', o.back || (() => X.back()), { fs: 14 });   /* r3.826：兩顆一樣寬 */
      if (o.act) X.btn(ix + bw + 10, by, bw, 34, o.act[0], o.act[1], Object.assign({ fs: 14, main: 1 }, o.act[2] || {}));
      /* 左下：說話者 */
      if (o.spk && o.spk.n) { const bs = Math.min(Hh * 0.5, 210), sx = 4 + G.SAFE.l, sy = Hh - bs - 6 - G.SAFE.b, stripY = Hh - 56 - G.SAFE.b, stripW = cx - 16;
        if (TK.CL && TK.CL.drawBust) TK.CL.drawBust(busOf(o.spk.n), o.spk.n, sx, sy, bs, false, false);
        const g = c.createLinearGradient(0, 0, stripW, 0); g.addColorStop(0, 'rgba(12,9,7,.9)'); g.addColorStop(0.8, 'rgba(12,9,7,.75)'); g.addColorStop(1, 'rgba(12,9,7,0)'); c.fillStyle = g; c.fillRect(0, stripY, stripW, 54);
        const lx = 12 + G.SAFE.l;   /* r3.826：名字切齊左上、台詞靠左（Laymu） */ G.txt(o.spk.n, lx, stripY + 12, 12, '#e8c25a', 'left', G.FONT_S, 900); c.font = `900 ${14 * G.FS()}px ${G.FONT_S}`; const L2 = wrap2(o.spk.t || '', stripW - lx - 16); if (L2.length > 1) { G.txt(L2[0], lx, stripY + 28, 13, '#f3e8d2', 'left', G.FONT_S, 900); G.txt(X.fit(L2.slice(1).join(''), stripW - lx - 16, 13), lx, stripY + 44, 13, '#f3e8d2', 'left', G.FONT_S, 900); } else G.txt(L2[0] || '', lx, stripY + 32, 14, '#f3e8d2', 'left', G.FONT_S, 900); }   /* 窄畫面台詞換兩行 */
      else if (o.spk && o.spk.t) { const stripY = Hh - 46 - G.SAFE.b, stripW = cx - 16, g = c.createLinearGradient(0, 0, stripW, 0); g.addColorStop(0, 'rgba(12,9,7,0)'); g.addColorStop(0.15, 'rgba(12,9,7,.8)'); g.addColorStop(0.85, 'rgba(12,9,7,.8)'); g.addColorStop(1, 'rgba(12,9,7,0)'); c.fillStyle = g; c.fillRect(0, stripY, stripW, 34); G.txt(X.fit(o.spk.t, stripW - 40, 14), stripW / 2, stripY + 17, 14, '#f3e8d2', 'center', G.FONT_S, 900); }
    };
    /* 台詞兩行：從中間附近找標點斷開，兩行長度接近，不會剩一兩個字掉到第二行 */
    function wrap2(t, w) { const c = ctx(), mw = q => c.measureText(q).width; if (mw(t) <= w) return [t]; let best = -1, bs = 1e9; for (let i = 1; i < t.length; i++) { const a = t.slice(0, i), b = t.slice(i); if (mw(a) > w || mw(b) > w) continue; const sc = Math.abs(mw(a) - mw(b)) - ('，、。！？'.includes(t[i - 1]) ? w * 0.5 : 0); if (sc < bs) { bs = sc; best = i; } } return best > 0 ? [t.slice(0, best), t.slice(best)] : G.wrap(t, w); }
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
        const capd = lv >= cap; return CARD.draw(Object.assign(base, { scene: 'drill', main: tn(p.uk) + (capd ? '　已達上限' : '操練'), mainCol: capd ? RED : null, rows: [['兵種等級', 'Lv' + lv + '／' + cap + (need != null && !capd ? '　' + s.xp[p.uk] + '／' + need : '')], ['教官', h ? h + '（統率 ' + TK.hs(h)[0] + '）' : '沒有空閒的武將', h ? NAVY : RED, free.length > 1 ? () => { p.hi = (p.hi + 1) % free.length; } : null], ['本旬增加', h ? '+' + TK.trainGain(id, h) + ' 經驗' : '—']],
          tabs2: ks.map(k => [k, tn(k)]), tab2: p.uk, onTab2: k => { p.uk = k; },
          spk: { n: h || spkOf(id), t: capd ? '要先研發兵法，才能再往上練。' : h ? '交給我，這一旬把' + tn(p.uk) + '練起來。' : '城裡沒有空閒的人手。' },
          act: [h ? '派 ' + h + ' 操練' : '沒有教官', () => { const r = TK.train(f, id, p.uk, h); if (r === true) X.toast(h + ' 開始操練' + tn(p.uk)); else X.toast(r); }, { off: !h || !s.cmd || capd, why: capd ? '已達上限，要先研發兵法' : !h ? '沒有空閒的武將' : '命令不足' }] })); }
      /* 築防 */ { const cap = TK.defCap(id), amt = p.amt || 500;   /* 金額：每次 100，100～1000 */ p.hi = Math.min(p.hi || 0, Math.max(0, free.length - 1)); const h = free[p.hi], full = x.def.lv >= cap;
        return CARD.draw(Object.assign(base, { scene: 'workshop', main: '投入 金 ' + amt, adj: [() => { p.amt = Math.max(100, amt - 100); }, () => { p.amt = Math.min(1000, amt + 100); }, amt <= 100, amt >= 1000],
          rows: [['城防', 'Lv' + x.def.lv + '／' + cap + (full ? '（已達上限）' : '　經驗 ' + x.def.xp + '／' + m.defNeed), full ? RED : NAVY], ['負責人', h || '沒有空閒的武將', h ? NAVY : RED, free.length > 1 ? () => { p.hi = (p.hi + 1) % free.length; } : null], ['經驗增加', h ? '+' + TK.fortGain(amt, h, f) : '—'], ['金', Math.floor(s.res.gold) + ' → ' + Math.floor(s.res.gold - amt), s.res.gold >= amt ? NAVY : RED]],
          spk: { n: h || spkOf(id), t: full ? '城防已經修到頂了。' : '加固城牆，敵來時也安心。' },
          act: ['投入', () => { const r = TK.fortify(f, id, 'gold', amt, h); if (r === true) X.toast('城防經驗 +' + TK.fortGain(amt, h, f)); else X.toast(r); }, { off: !h || full || s.res.gold < amt || !s.cmd, why: full ? '已達上限' : !h ? '沒有空閒的武將' : '資源或命令不足' }] })); } };

    /* ---------- 開發（農業、商業、治安、技術）＋賞賜人民 ---------- */
    U.ext.v2dev = function (p) { const id = p.id, x = S().X[id], f = pf(), fs = S().F[f], N = D().N; if (!x || x.o !== f || !x.city) { U.V.pnl = p.back || null; return; }
      const items = Object.keys(TK.DEV); p.it = p.it || items[0]; const back = () => { U.V.pnl = p.back || null; };
      const base = { scene: 'village', cul: cul(id), seal: '令', sub: M.siteName(id), tabs: items.map(k => [k, TK.DEV[k][0]]).concat([['rel', '賞賜']]), tab: p.it, onTab: k => { p.it = k; p.hi = 0; }, back };
      if (p.it === 'rel') { const wt = TK.reliefWait(x); p.rr = p.rr || 'gold'; const cst = p.ra = Math.max(100, Math.min(1000, p.ra || 500)), gn = TK.reliefAmt(x, p.rr, cst), ok = !wt && gn > 0 && fs.cmd > 0 && (fs.res[p.rr] || 0) >= cst;   /* 金額：每次 100，100～1000 */
        return CARD.draw(Object.assign(base, { title: '賞賜人民', main: TK.RN[p.rr] + ' ' + cst, adj: [() => { p.ra = cst - 100; }, () => { p.ra = cst + 100; }, cst <= 100, cst >= 1000], rows: [['治安', Math.round(x.dev.sec) + ' → ' + Math.round(x.dev.sec + gn), gn > 0 ? '#2e7d32' : RED], [TK.RN[p.rr], Math.floor(fs.res[p.rr] || 0) + ' → ' + Math.floor((fs.res[p.rr] || 0) - cst), (fs.res[p.rr] || 0) >= cst ? NAVY : RED], ['下次可賞賜', wt ? wt + ' 回合後' : '現在', wt ? RED : NAVY]],
          tabs2: [['gold', '支付金錢'], ['food', '發放兵糧']], tab2: p.rr, onTab2: k => { p.rr = k; }, spk: { n: spkOf(id), t: wt ? '剛賞賜過，再等一等。' : gn <= 0 ? '城中安定，不必再賞。' : p.rr === 'food' ? '先留足兵糧，再開倉。' : '賞些銀錢，百姓自然安心。' },
          act: ['賞賜', () => { const r = TK.relief(f, id, p.rr, cst); if (r === true) X.toast('治安 +' + gn); else X.toast(r); }, { off: !ok, why: wt ? '剛賞賜過' : gn <= 0 ? '治安已滿' : !fs.cmd ? '命令不足' : '資源不足' }] })); }
      const k = p.it, si = TK.DEV[k][1], v = x.dev[k], cp = TK.devCap(k), full = v >= cp, L = TK.heroesOf(f).filter(n => H(n).at === id && !H(n).busy && !H(n).arm && !H(n).learn).sort((a, b) => TK.hs(b)[si] - TK.hs(a)[si]);
      p.hi = Math.max(0, Math.min(p.hi || 0, L.length - 1)); const h = L[p.hi], g = h ? TK.devGain(x, k, h) : 0, J = (S().JB || []).filter(o => o.k === 'dev' && o.id === id && o.item === k), ST = ['統率', '武力', '智力', '政治', '魅力'];
      return CARD.draw(Object.assign(base, { title: '開發' + TK.DEV[k][0], icons: null, main: full ? TK.DEV[k][0] + '已達上限' : TK.DEV[k][0] + ' +' + Math.round(Math.min(cp, v + g) - v), mainCol: full || !h ? RED : NAVY,
        rows: [['負責', h ? h + '（' + ST[si] + ' ' + TK.hs(h)[si] + '）' : '沒有空閒的武將', h ? NAVY : RED, L.length > 1 ? () => { p.hi = (p.hi + 1) % L.length; } : null], [TK.DEV[k][0], full ? Math.round(v) + '（已達上限）' : Math.round(v) + ' → ' + Math.round(Math.min(cp, v + g)), full ? RED : NAVY], ['工期', '一旬'], ['費用', '金 ' + N.dev.cost, fs.res.gold >= N.dev.cost ? NAVY : RED]],
        note: J.length ? J.map(o => o.n).join('、') + ' 執行中' : '',
        spk: { n: h || spkOf(id), t: full ? '這一項已經做到頂了。' : h ? { agr: '給我一旬，先把田渠疏通。', com: '市集熱絡起來，稅收自然多。', sec: '巡夜加派人手，城裡會安穩些。', tec: '工匠們手藝精進，城裡自然興旺。' }[k] || '交給我吧。' : '城裡沒有空閒的人手。' },
        act: [h ? '派遣' + h : '無人可派', () => { const r = TK.dev(f, id, k, h); if (r === true) { X.toast(h + ' 前往開發' + TK.DEV[k][0]); p.hi = 0; } else X.toast(r); }, { off: !h || full || !fs.cmd || fs.res.gold < N.dev.cost, why: full ? '已達上限' : !h ? '沒有空閒的武將' : !fs.cmd ? '命令不足' : '資源不足' }] })); };

    /* ---------- 任命城主（現任 → 候選比較） ---------- */
    U.ext.v2lord = function (p) { const id = p.id, x = S().X[id], f = pf(), lead = D().FB[f].lead; if (!x || x.o !== f || !x.city) { U.V.pnl = p.back || null; return; }
      const L = [''].concat(TK.heroesOf(f).filter(n => n !== x.lord).sort((a, b) => (TK.hs(b)[3] + TK.hs(b)[2]) - (TK.hs(a)[3] + TK.hs(a)[2]))); p.ci = Math.max(0, Math.min(p.ci == null ? 1 : p.ci, L.length - 1));
      const n = L[p.ci], cur = x.lord || '', hs0 = cur ? TK.hs(cur) : null, hs1 = n ? TK.hs(n) : null, now = n && Object.keys(S().X).find(k => S().X[k].lord === n);
      const cmp = (lab, i) => { const a = hs0 ? hs0[i] : 0, b2 = hs1 ? hs1[i] : 0, d = b2 - a; return [lab, (hs0 ? a : '—') + ' → ' + (hs1 ? b2 : '—') + (hs0 && hs1 ? '　' + (d >= 0 ? '+' : '') + d : ''), !hs0 || !hs1 ? NAVY : d >= 0 ? '#3b6d11' : RED]; };
      const busy = n && (H(n).arm || H(n).cap), cap = x.cap;
      return CARD.draw({ scene: 'hall', cul: cul(id), title: '任命城主', seal: '令', sub: M.siteName(id) + (cap ? '　主城直轄' : ''), pair: [cur, n], main: n || '（不設城主）',
        rows: [...(L.length > 1 ? [['候選', (p.ci + 1) + '／' + L.length + '　換人', NAVY, () => { p.ci = (p.ci + 1) % L.length; }]] : []), cmp('政治', 3), cmp('統率', 0), ['現職', !n ? '—' : now ? M.siteName(now) + ' 城主' : H(n).arm ? '出征中' : '所在 ' + M.siteName(H(n).at), now || busy ? '#9a5a10' : NAVY]],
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
    U.ext.v2march = function (p) { const S0 = S(), f = pf(), tgt = p.tgt, tx = S0.X[tgt]; if (!tx) { U.V.pnl = null; return; } p.step = p.step || 'from'; p.mode = p.mode || 'def'; if (p.step !== 'from' && (!p.from || !S0.X[p.from] || S0.X[p.from].o !== f)) { p.from = null; p.step = 'from'; p.u = null; }   /* 出發城不見了（失守等）→ 回到選出發城 */
      const r1 = D().S[tgt].r, C0 = TK.sitesOf(f).map(id => { const pa = TK.path(D().S[id].r, r1); return pa ? { id, pa, eta: Math.max(1, TK.eta({ f, path: pa, i: 0 })), spare: Math.max(0, TK.teams(S0.X[id].tr) - keepOf(S0.X[id], 'atk')), gen: TK.freeHeroes(f).filter(n => S0.H[n].at === id).length } : null; }).filter(q => q && q.gen > 0 && q.spare > 0);
      p.sort = p.sort || 'eta'; C0.sort((a, b) => p.sort === 'eta' ? a.eta - b.eta || b.spare - a.spare : p.sort === 'tr' ? b.spare - a.spare : (TK.BAT.engPrev(b.id).length - TK.BAT.engPrev(a.id).length) || a.eta - b.eta);
      const back = () => { const pr = { from: null, form: 'from', edit: 'form', eq: 'form', conf: 'eq' }[p.step]; if (pr) p.step = pr; else U.V.pnl = p.back || null; }, tn = M.siteName(tgt), tc = cul(tgt);
      if (p.step === 'from') { if (!C0.length) return CARD.draw({ scene: 'march', cul: tc, title: '出發城', seal: '令', sub: tn, main: '沒有可出陣的據點', mainCol: RED, rows: [['武將', '至少 1 名'], ['駐軍', '多於留守']], back, spk: { n: D().FB[pf()].lead, t: '兵將不足，先整備再說。' } });
        p.fi = Math.max(0, Math.min(p.fi || 0, C0.length - 1)); const q = C0[p.fi], eg = TK.BAT.engPrev(q.id);
        return CARD.draw({ scene: 'march', cul: cul(q.id), title: '出發城', seal: '令', sub: '目標　' + tn, tabs: [['eta', '抵達旬'], ['tr', '可派兵'], ['eng', '工坊']], tab: p.sort, onTab: k => { p.sort = k; p.fi = 0; },
          main: M.siteName(q.id),
          rows: [...(C0.length > 1 ? [['出發城', (p.fi + 1) + '／' + C0.length + '　換一座', NAVY, () => { p.fi = (p.fi + 1) % C0.length; }]] : []), ['抵達', q.eta + ' 回合後'], ['可派兵', q.spare + ' 隊'], ['可用武將', q.gen + ' 名'], ['可帶器械', tx.o ? (eg.join('、') || '無（沒有工坊）') : '—']], note: '依「' + { eta: '抵達旬', tr: '可派兵', eng: '工坊' }[p.sort] + '」排序',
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

    /* ---------- 調兵（33_30）：數量＋兵種分頁；原城 → 目的城、糧耗前後 ---------- */
    U.ext.v2xfer = function (p) { const S0 = S(), f = pf(), id = p.id, x = S0.X[id]; if (!x || x.o !== f) { U.V.pnl = p.back || null; return; } p.tr = p.tr || {};
      const r0 = D().S[id].r, T = TK.sitesOf(f).filter(q => q !== id && (D().S[q].r === r0 || D().R[r0].adj.includes(D().S[q].r))); if (!T.includes(p.to)) p.to = T[0] || null;
      const ks = TK.TT.filter(k => (x.tr[k] || 0) > 0); if (!ks.includes(p.uk)) p.uk = ks[0]; const back = () => { U.V.pnl = p.back || null; }, base = { scene: 'march', cul: cul(id), title: '調兵', seal: '令', sub: M.siteName(id) + (p.to ? '　→　' + M.siteName(p.to) : ''), back };
      if (!T.length || !ks.length) return CARD.draw(Object.assign(base, { main: !T.length ? '附近沒有己方據點' : '城內沒有兵', mainCol: RED, rows: [['條件', '同區或相鄰區']], spk: { n: spkOf(id), t: !T.length ? '附近沒有自家的城，兵調不出去。' : '城裡已經沒有兵可以調了。' } }));
      const k = p.uk, have = x.tr[k] || 0, cur = p.tr[k] || 0, set = v => { p.tr[k] = Math.max(0, Math.min(have, v)); if (!p.tr[k]) delete p.tr[k]; }, y2 = S0.X[p.to], n = TK.teams(p.tr);
      const a0 = TK.teams(x.tr), b0 = TK.teams(y2.tr), cap = TK.garCap(y2), u0 = TK.upkeepOf(f); let u1 = u0; if (n) { const t0 = Object.assign({}, x.tr), t1 = Object.assign({}, y2.tr); for (const q in p.tr) { x.tr[q] -= p.tr[q]; y2.tr[q] = (y2.tr[q] || 0) + p.tr[q]; } u1 = TK.upkeepOf(f); x.tr = t0; y2.tr = t1; }
      const over = Math.max(0, b0 + n - cap), nxt = () => { p.to = T[(T.indexOf(p.to) + 1) % T.length]; };
      CARD.draw(Object.assign(base, { adj: [() => set(cur - 1), () => set(cur + 1), cur <= 0, cur >= have], main: TK.ttName(k) + '　' + cur + '／' + have + ' 隊',
        rows: [['目的地', M.siteName(p.to) + (T.length > 1 ? '（換）' : ''), NAVY, T.length > 1 ? nxt : null], ['原城', a0 + ' → ' + (a0 - n) + ' 隊'], ['目的地駐軍', (b0) + ' → ' + (b0 + n) + '／' + cap, over ? RED : NAVY], ['每回合糧耗', Math.round(u0) + ' → ' + Math.round(u1), u1 > u0 ? RED : NAVY]],
        grid: null, note: '本次共調 ' + n + ' 隊' + (over ? '・超額 ' + over : ''), tabs2: ks.map(q => [q, TK.ttName(q)]), tab2: k, onTab2: q => { p.uk = q; },
        spk: { n: spkOf(id), t: !n ? '要調哪一種兵、調幾隊？' : over ? M.siteName(p.to) + '住不下這麼多兵。' : '調去' + M.siteName(p.to) + '，路上不會耽擱。' },
        act: ['確認調兵', () => { const r = TK.transfer(f, id, p.to, p.tr); if (r === true || (r && typeof r === 'object')) { X.toast('已調動 ' + n + ' 隊到 ' + M.siteName(p.to)); p.tr = {}; } else X.toast(r); }, { off: !n, why: '先選兵種和隊數' }] })); };

    /* ---------- 調任（16_T）：只選人，不帶兵 ---------- */
    U.ext.v2hmove = function (p) { const S0 = S(), f = pf(), n = p.n, hd = H(n); if (!hd || hd.f !== f) { U.V.pnl = p.back || null; return; }
      const L = TK.sitesOf(f).filter(id => id !== hd.at).map(id => ({ id, t: TK.moveEta(hd.at, id) })).filter(q => q.t > 0).sort((a, b) => a.t - b.t || (S0.X[b.id].city ? 1 : 0) - (S0.X[a.id].city ? 1 : 0));
      if (!L.some(q => q.id === p.to)) p.to = L[0] ? L[0].id : null; const back = () => { U.V.pnl = p.back || null; };
      const gc = id => Object.keys(S0.H).filter(e => S0.H[e].f === f && S0.H[e].at === id && !S0.H[e].cap).length, lordOf = Object.keys(S0.X).find(id => S0.X[id].lord === n), q = L.find(e => e.id === p.to);
      if (!q) return CARD.draw({ scene: 'march', cul: cul(hd.at), title: '調任', seal: '令', sub: n, main: '沒有可去的據點', mainCol: RED, rows: [], back, spk: { n, t: '屬下就留在這裡吧。' } });
      const i = L.indexOf(q), why = hd.mv ? '調任途中' : hd.arm ? '出征中' : hd.cap ? '被俘中' : !S0.F[f].cmd ? '命令不足' : '';
      CARD.draw({ scene: 'march', cul: cul(p.to), title: '調任', seal: '令', sub: n + '　統率 ' + TK.hs(n)[0] + '・政治 ' + TK.hs(n)[3],
        main: M.siteName(hd.at) + ' → ' + M.siteName(p.to), rows: [...(L.length > 1 ? [['目的地', (i + 1) + '／' + L.length + '　換一處', NAVY, () => { p.to = L[(i + 1) % L.length].id; }]] : []), ['行程', q.t + ' 回合（不帶兵）'], ['原城武將', gc(hd.at) + ' → ' + (gc(hd.at) - 1) + ' 名', gc(hd.at) - 1 ? NAVY : RED], ['目的地武將', gc(p.to) + ' → ' + (gc(p.to) + 1) + ' 名'], ['城主', lordOf ? M.siteName(lordOf) + ' 將空缺' : '—', lordOf ? RED : NAVY]],
        note: '依行程排序', back, spk: { n, t: lordOf ? '屬下一走，' + M.siteName(lordOf) + '就沒有城主了。' : '遵命，' + q.t + ' 回合後到' + M.siteName(p.to) + '報到。' },
        act: ['確認調任', () => { const r = TK.moveHero(f, n, p.to); if (r === true) { X.toast(n + ' 前往 ' + M.siteName(p.to) + '，' + q.t + ' 回合後到任'); U.V.pnl = p.back || null; } else X.toast(r); }, { off: !!why, why }] }); };

    /* ---------- 探索、試煉（45_42）：選將帶兵（每將一種兵、按隊，最多 3 將 5 隊）→ 兵糧袋 → 出發 ---------- */
    U.ext.v2exp = function (p) { const EX = TK.EXP, S0 = S(), f = pf(), id = p.id, trial = p.m === 'trial', rb = EX.rb ? EX.rb(id) : null; if (!S0.X[id]) { U.V.pnl = p.back || null; return; }
      if (!p.init) { p.init = 1; p.lv = p.lv || Math.min(5, EX.trialLv(id) + 1); p.src = EX.srcOf(id); p.bag = 1; p.step = 'form'; p.u = []; const fr = TK.freeHeroes(f).filter(q => !S0.H[q].learn); const src = S0.X[p.src], pool = Object.assign({}, src.tr);
        for (const q of fr.slice(0, 1)) { const k = Object.keys(pool).sort((a, b) => pool[b] - pool[a])[0]; p.u.push({ n: q, k: k || 'yari', c: k ? Math.min(5, pool[k]) : 0 }); } }
      const src = S0.X[p.src], back = () => { if (p.step === 'edit') p.step = 'form'; else if (p.step === 'conf') p.step = 'form'; else U.V.pnl = p.back || null; }, tot = p.u.reduce((a, q) => a + q.c, 0);
      const title = trial ? '試煉' : rb ? (rb.k === 'yokai' ? '討伐妖怪巢穴' : '討伐賊寨') : '探索', sub = M.siteName(id) + (trial ? '　Lv' + p.lv : ''), n = EX.waves(id, p.m), kk = EX.kOf(id, p.m, p.lv), st = Math.max(1, Math.min(5, Math.round((kk - 0.6) / 0.35)));
      const base = { scene: 'shrine', cul: cul(id), title, seal: '令', sub, back }, spk0 = p.u[0] ? p.u[0].n : spkOf(p.src);
      if (p.step === 'edit') { const q = p.u[p.ei]; if (!q) { p.step = 'form'; return; } const left = k => (src.tr[k] || 0) - p.u.filter(e => e !== q && e.k === k).reduce((a, e) => a + e.c, 0), cap = Math.min(left(q.k), q.c + 5 - tot);
        const ks = TK.TT.filter(k => left(k) > 0 || k === q.k), others = TK.freeHeroes(f).filter(h => !p.u.some(e => e.n === h) && !S0.H[h].learn);
        return CARD.draw(Object.assign(base, { title: '調整隊將', sub: q.n + '　統率 ' + TK.hs(q.n)[0], adj: [() => { q.c = Math.max(0, q.c - 1); }, () => { q.c = Math.min(cap, q.c + 1); }, q.c <= 0, q.c >= cap], main: TK.ttName(q.k) + '　' + q.c + ' 隊',
          rows: [['出發城' + TK.ttName(q.k), '還剩 ' + Math.max(0, left(q.k) - q.c) + ' 隊'], ['換人', others[0] ? others[0] + '（統率 ' + TK.hs(others[0])[0] + '）' : '沒有空閒的武將', others[0] ? NAVY : SUB, others[0] ? () => { q.n = others[0]; } : null], ['移出編成', '', RED, () => { p.u.splice(p.ei, 1); p.step = 'form'; }, RED]],
          tabs2: ks.map(k => [k, TK.ttName(k)]), tab2: q.k, onTab2: k => { q.k = k; q.c = Math.min(q.c, left(k)); }, spk: { n: q.n, t: tot >= 5 ? '探索最多帶 5 隊，人少才走得快。' : '屬下願領' + TK.ttName(q.k) + q.c + '隊同行。' }, act: ['完成', () => { p.step = 'form'; }] })); }
      const ok = EX.can(id, p.m), food = p.bag * 300, why = ok !== true ? ok : !p.u.length ? '要選武將' : (S0.F[f].res.food || 0) < food ? '糧不足' : !S0.F[f].cmd ? '命令不足' : null;
      if (p.step === 'conf') return CARD.draw(Object.assign(base, { title: '出發確認', adj: [() => { p.bag = Math.max(0, p.bag - 1); }, () => { p.bag = Math.min(3, p.bag + 1); }, p.bag <= 0, p.bag >= 3], main: '兵糧袋 ' + p.bag + ' 袋（' + food + '）',
        rows: [['敵勢', n + ' 波　' + '★'.repeat(st) + '☆'.repeat(5 - st), st >= 4 ? RED : NAVY], ['隊伍', p.u.length + ' 將・' + tot + ' 隊'], ['出發城', M.siteName(p.src) + '（駐軍 ' + TK.teams(src.tr) + '）'], ['兵糧', S0.F[f].res.food + ' → ' + (S0.F[f].res.food - food), S0.F[f].res.food >= food ? NAVY : RED]],
        note: '兵糧袋：戰中補兵、回血用', spk: { n: spk0, t: why ? why + '，還不能出發。' : st >= 4 ? '這一趟凶險，主公要多帶兵糧。' : '準備好了，隨時可以出發。' },
        act: ['出發', () => { if (why) { X.toast(why); return; } goU(p); }, { off: !!why, why }] }));
      const grid = p.u.map((q, i) => ({ t: (i ? '' : '★') + q.n, v: TK.ttName(q.k) + ' ' + q.c, col: i ? INK : '#8a5a12', f: () => { p.ei = i; p.step = 'edit'; } })); if (p.u.length < 3) grid.push({ t: '＋ 武將', v: '', col: SUB, f: () => { const h = TK.freeHeroes(f).find(q => !p.u.some(e => e.n === q) && !S0.H[q].learn); if (h) { const k = TK.TT.find(k => (src.tr[k] || 0) - p.u.filter(e => e.k === k).reduce((a, e) => a + e.c, 0) > 0) || 'yari'; p.u.push({ n: h, k, c: 0 }); p.ei = p.u.length - 1; p.step = 'edit'; } else X.toast('沒有空閒的武將'); } });
      CARD.draw(Object.assign(base, { tabs: trial ? [1, 2, 3, 4, 5].map(i => [i, 'Lv' + i]) : null, tab: p.lv, onTab: i => { if (i > EX.trialLv(id) + 1) X.toast('要先通過 Lv' + (i - 1)); else p.lv = i; }, main: '出陣 ' + p.u.length + ' 將・' + tot + '／5 隊',
        rows: [['敵勢', n + ' 波　' + '★'.repeat(st) + '☆'.repeat(5 - st), st >= 4 ? RED : NAVY], trial ? ['通過紀錄', EX.trialLv(id) ? 'Lv' + EX.trialLv(id) : '尚未通過'] : ['妖氣', String(EX.yq(id))]],
        grid, note: '★帶隊　點武將可換人、換兵種、改隊數', spk: { n: spk0, t: ok !== true ? ok : '前方' + n + '波敵勢，屬下打頭陣。' }, act: ['下一步', () => { p.step = 'conf'; }, { off: !p.u.length || ok !== true, why: ok !== true ? ok : '要選武將' }] })); };
    /* 出發：照編成從出發城抽兵（每將一種兵），之後同 422 EX.go */
    function goU(p) { const s = S(), f = pf(), src = s.X[p.src], tr = {}; for (const q of p.u) { const c = Math.min(q.c, src.tr[q.k] || 0); q.c = c; if (c > 0) { tr[q.k] = (tr[q.k] || 0) + c; src.tr[q.k] -= c; } } TK.addTr(src.tr, {});
      s.F[f].cmd--; s.F[f].res.food -= p.bag * 300; const H0 = p.u.map(q => q.n); H0.forEach(h => { s.H[h].arm = 'exp'; });
      const bp = { k: 'exp', m: p.m || 'exp', id: p.id, H: H0, u: p.u.map(q => ({ n: q.n, k: q.k, c: q.c })), tr, src: p.src, bag: p.bag, lv: p.lv, a: 1 };
      if (TK.LIVE && TK.LIVE.fromExp) { TK.UI.V.pnl = null; TK.LIVE.fromExp(bp, ev => { const W = TK.WAR; if (W) { W.ev.push(...(ev || [])); if (!W.next()) TK.UI.V.pnl = null; } }); return; }
      const B = TK.BAT.start(bp); if (!B) return; TK.CTRL.begin(B); TK.WAR.cam = 0; TK.WAR.man = 0; TK.UI.V.pnl = { k: 'war' }; }

    /* ---------- 告急（52_A）：敵軍朝我方據點來（3 回合內）——支援／攔截／撤離／自動，由玩家選；自動也先寫出要怎麼做 ---------- */
    const KEEP = () => Object.assign({ keepCity: 10, keepSite: 5 }, (D().N.mil || {}).rein || {});
    const pick = (y, n) => { const tr = {}; let left = n; for (const k of Object.keys(y.tr).sort((a, b) => y.tr[b] - y.tr[a])) { const v = Math.min(y.tr[k], left); if (v > 0) { tr[k] = v; left -= v; } if (!left) break; } return tr; };
    CARD.alarms = function () { const S0 = S(), f = pf(), inc = {}; for (const a of TK.threats(f)) { const t = TK.eta(a); if (t > 3) continue; const q = inc[a.tgt] || (inc[a.tgt] = { id: a.tgt, n: 0, t: 9, A: [] }); q.n += TK.teams(a.tr); q.t = Math.min(q.t, t); q.A.push(a.id); }
      return Object.values(inc).sort((a, b) => a.t - b.t || b.n - a.n); };
    function supSrc(id) { const S0 = S(), f = pf(), r0 = D().S[id].r, RC = KEEP(), L = []; for (const r of [r0].concat(D().R[r0].adj)) for (const sid of D().RS[r] || []) { const y = S0.X[sid]; if (sid === id || !y || y.o !== f) continue; const spare = TK.teams(y.tr) - (y.city ? RC.keepCity : RC.keepSite); if (spare > 0) L.push({ id: sid, spare }); } return L.sort((a, b) => b.spare - a.spare); }
    function retreatTo(id) { const S0 = S(), f = pf(), r0 = D().S[id].r; let best = null; for (const q of TK.sitesOf(f)) { if (q === id || !S0.X[q].city) continue; const pa = TK.path(r0, D().S[q].r); if (pa && (!best || pa.length < best.l)) best = { id: q, l: pa.length }; } return best && best.id; }
    function autoPlan(al) { const S0 = S(), x = S0.X[al.id], need = Math.ceil(al.n * 1.1) - TK.teams(x.tr); if (need <= 0) return { k: 'ok', need: 0 }; const L = supSrc(al.id), out = []; let got = 0;
      for (const q of L) { if (got >= need) break; const n = Math.min(q.spare, need - got); out.push({ id: q.id, n }); got += n; }
      if (got >= need) return { k: 'sup', out, got, need }; if (!x.city && TK.teams(x.tr) + got < al.n * 0.6) { const to = retreatTo(al.id); if (to) return { k: 'ret', to, need }; } return { k: got ? 'part' : 'none', out, got, need }; }
    function intercept(al) { const S0 = S(), f = pf(), L = []; for (const aid of al.A) { const a = S0.A.find(q => q.id === aid); if (!a) continue; let te = -(a.wt || 0);
        for (let j = a.i + 1; j < a.path.length; j++) { te += TK.legT(a, j - 1); const r = a.path[j]; let best = null; for (const sid of TK.sitesOf(f)) { if (!TK.freeHeroes(f).some(n => S0.H[n].at === sid)) continue; const pa = TK.path(D().S[sid].r, r); if (!pa) continue; const t = Math.max(1, TK.eta({ f, path: pa, i: 0 })); if (t <= te && (!best || t < best.t)) best = { sid, t }; }
          if (best) { L.push({ r, te, from: best.sid, t: best.t, a: aid }); break; } } } return L[0] || null; }
    U.ext.v2alarm = function (p) { const S0 = S(), f = pf(); p.L = p.L || CARD.alarms(); const al = p.L[p.i || 0]; if (!al || !S0.X[al.id] || S0.X[al.id].o !== f) { if (p.L.length > (p.i || 0) + 1) { p.i = (p.i || 0) + 1; return; } U.V.pnl = p.back || null; return; }
      p.tab = p.tab || 'auto'; const x = S0.X[al.id], have = TK.teams(x.tr), nm = M.siteName(al.id), nxt = () => { p.i = (p.i || 0) + 1; p.tab = null; p.n = null; p.src = null; if (p.i >= p.L.length) U.V.pnl = p.back || null; };
      const base = { scene: 'march', cul: cul(al.id), title: '告急', seal: '急', sub: nm + (p.L.length > 1 ? '　' + ((p.i || 0) + 1) + '／' + p.L.length : ''), tabs: [['sup', '支援'], ['int', '攔截'], ['ret', '撤離'], ['auto', '自動']], tab: p.tab, onTab: k => { p.tab = k; }, back: nxt };
      const main = (al.t ? al.t + ' 回合後' : '本回合') + '敵軍抵達（' + al.n + ' 隊）', spk0 = spkOf(al.id), ena = al.n + ' 隊・' + (al.t ? al.t + ' 回合後到' : '本回合到');
      if (p.tab === 'sup') { const L = supSrc(al.id); if (!L.length) return CARD.draw(Object.assign(base, { main, mainCol: RED, rows: [['本地守軍', have + ' 隊'], ['支援來源', '同區、鄰區都沒有可調的兵', RED]], spk: { n: spk0, t: '附近調不出兵，只能另想辦法。' } }));
        if (!L.some(q => q.id === p.src)) { p.src = L[0].id; p.n = null; } const q = L.find(e => e.id === p.src), j = L.indexOf(q); if (p.n == null) p.n = Math.min(q.spare, Math.max(1, Math.ceil(al.n * 1.1) - have)); p.n = Math.max(1, Math.min(q.spare, p.n));
        const after = have + p.n, rt = al.n ? after / al.n : 9;
        return CARD.draw(Object.assign(base, { adj: [() => { p.n--; }, () => { p.n++; }, p.n <= 1, p.n >= q.spare], main: '派 ' + p.n + ' 隊支援',
          rows: [['敵軍', ena, RED], ['來源', M.siteName(q.id) + '（可派 ' + q.spare + '）', NAVY, L.length > 1 ? () => { p.src = L[(j + 1) % L.length].id; p.n = null; } : null], ['合流後', have + ' → ' + after + ' 隊'], ['對敵', rt.toFixed(2) + ' 倍', rt >= 1 ? NAVY : RED]],
          spk: { n: spk0, t: rt >= 1.1 ? '援軍一到，必能守住。' : '兵力還是不夠，主公三思。' }, act: ['派出援軍', () => { const r = TK.transfer(f, q.id, al.id, pick(S0.X[q.id], p.n)); if (r === true) { X.toast(M.siteName(q.id) + ' 派 ' + p.n + ' 隊到 ' + nm); nxt(); } else X.toast(r); }] })); }
      if (p.tab === 'int') { const it = intercept(al); if (!it) return CARD.draw(Object.assign(base, { main, mainCol: RED, rows: [['攔截', '來不及趕到敵軍路上', RED], ['建議', '改為支援或守城']], spk: { n: spk0, t: '敵軍來得太快，攔不住了。' } }));
        return CARD.draw(Object.assign(base, { main: '在 ' + D().R[it.r].n + ' 攔截', rows: [['敵軍', ena, RED], ['出發', M.siteName(it.from) + '（' + it.t + ' 回合到）'], ['敵軍經過', it.te + ' 回合後'], ['趕得上', it.t < it.te ? '可先埋伏 ' + (it.te - it.t) + ' 回合' : '剛好趕上', NAVY]],
          spk: { n: spk0, t: '在半路截住他們，城就不必挨打。' }, act: ['預覽攔截', () => { U.V.pnl = { k: 'march', reg: it.r, u: [], back: p }; }] })); }
      if (p.tab === 'ret') { const to = retreatTo(al.id), fd = (x.dev && x.dev.agr) || 0, inc0 = TK.incomeOf ? TK.incomeOf(al.id) : null;
        return CARD.draw(Object.assign(base, { main: to ? '撤到 ' + M.siteName(to) : '沒有可撤的城', mainCol: to ? NAVY : RED, rows: [['敵軍', ena, RED], ['帶走', have + ' 隊'], ['失守後', x.city ? '失去城池與城內設施' : '少收這個據點的產出', RED], ['在途援軍', S0.A.some(a => a.f === f && a.tgt === al.id) ? '要改道' : '無']],
          spk: { n: spk0, t: x.city ? '棄城是大事，主公要想清楚。' : '保住兵力，日後再奪回來。' }, act: ['撤離', () => { const r = TK.transfer(f, al.id, to, Object.assign({}, x.tr)); if (r === true) { X.toast('已撤到 ' + M.siteName(to)); nxt(); } else X.toast(r); }, { off: !to || !have, why: !to ? '附近沒有己方的城' : '沒有兵可撤' }] })); }
      const pl = autoPlan(al), txt = pl.k === 'ok' ? '守軍足夠，不必調兵' : pl.k === 'sup' || pl.k === 'part' ? pl.out.map(q => M.siteName(q.id) + ' ' + q.n + ' 隊').join('、') + ' 支援' : pl.k === 'ret' ? '撤到 ' + M.siteName(pl.to) : '附近沒有可派的兵';
      CARD.draw(Object.assign(base, { main, mainCol: RED, rows: [['本地守軍', have + ' 隊'], ['自動', X.fit(txt, 200, 13), pl.k === 'none' ? RED : NAVY], pl.k === 'part' ? ['不足', '仍差 ' + (pl.need - pl.got) + ' 隊', RED] : ['合流後', (have + (pl.got || 0)) + ' 隊']],
        note: '照這樣做；要改就換上面的分頁', spk: { n: spk0, t: pl.k === 'ok' ? '守軍夠了，屬下守得住。' : pl.k === 'none' ? '附近無兵可調，只能死守。' : '屬下照這個安排去辦。' },
        act: [pl.k === 'ok' || pl.k === 'none' ? '知道了' : '照此執行', () => { if (pl.k === 'sup' || pl.k === 'part') for (const q of pl.out) TK.transfer(f, q.id, al.id, pick(S0.X[q.id], q.n)); else if (pl.k === 'ret') TK.transfer(f, al.id, pl.to, Object.assign({}, x.tr)); nxt(); }] })); };

    /* ---------- 城防設施：更換、新建（49_D）——原設施 → 新設施，效果、工期、所需 ---------- */
    U.ext.v2wall = function (p) { const DF = TK.DFX, S0 = S(), f = pf(), id = p.id, x = S0.X[id]; if (!DF || !x || x.o !== f || !x.city) { U.V.pnl = p.back || null; return; }
      const L = DF.of(id) || [], cur = L[p.i], ks = DF.kinds(id).filter(k => !cur || k !== cur.k); if (!ks.includes(p.fk)) p.fk = ks[0]; const k = p.fk, cost = DF.cost(k, 1), can = TK.afford(f, cost), CF = D().N.dfx || {}, ds = (CF.d || {})[k] || '';
      const back = () => { U.V.pnl = p.back || null; }, lack = Object.keys(cost).filter(r => (S0.F[f].res[r] || 0) < cost[r]).map(r => TK.RN[r]).join('、');
      if (!k) return CARD.draw({ scene: 'workshop', cul: cul(id), title: '城防設施', seal: '令', sub: M.siteName(id), main: '沒有可換的設施', mainCol: RED, rows: [['城防', 'Lv' + DF.lvOf(id)]], back, spk: { n: spkOf(id), t: '要先提升城防等級，才有新的設施可蓋。' } });
      CARD.draw({ scene: 'workshop', cul: cul(id), title: cur ? '更換城防設施' : '新建城防設施', seal: '令', sub: M.siteName(id) + '　第 ' + (p.i + 1) + ' 格', main: cur ? DF.name(cur.k) + ' → ' + DF.name(k) : '新建 ' + DF.name(k),
        rows: [['現有', cur ? DF.name(cur.k) + ' Lv' + cur.lv + (cur.r > 0 ? '' : '（已毀）') : '空位', cur && !(cur.r > 0) ? RED : NAVY], ['效果', ds || '—'], ['工期', ((CF.t || [2])[0]) + ' 回合'], ['所需', Object.keys(cost).filter(r => cost[r] > 0).map(r => TK.RN[r] + cost[r]).join(' '), can ? NAVY : RED]], tabs2: ks.map(q => [q, DF.name(q)]), tab2: k, onTab2: q => { p.fk = q; },
        spk: { n: spkOf(id), t: !can ? lack + '不夠，蓋不起來。' : cur ? '改蓋' + DF.name(k) + '？舊的等級不保留。' : '這一格就蓋' + DF.name(k) + '吧。' },
        act: [cur ? '確認更換' : '確認建造', () => { const r = DF.build(f, id, p.i, k); if (r === true) { X.toast(DF.name(k) + ' 開工'); back(); } else X.toast(r); }, { off: !can || !!(cur && cur.q), why: cur && cur.q ? '工程進行中' : '資源不足' }] }); };

    /* ---------- 賞賜武將（18_15）：金額（－／＋）→ 忠誠前後、原可增加、實際增加；名物另走原本的頁 ---------- */
    U.ext.v2reward = function (p) { const S0 = S(), f = pf(), n = p.n, hd = H(n), fs = S0.F[f]; if (!hd || hd.f !== f) { U.V.pnl = p.back || null; return; }
      const g = p.ga = Math.max(100, Math.min(1000, p.ga || 500)), k = 'g' + g,   /* 金額：每次 100，100～1000 */ cap = TK.loyCap(n), gain = TK.rewardGain(n, g / 100), real = Math.max(0, Math.min(cap, hd.loy + gain) - hd.loy), back = () => { U.V.pnl = p.back || null; };
      const why = TK.isLord(n) ? '勢力主不需要賞賜' : hd.loy >= cap ? '忠誠已滿' : !fs.cmd ? '命令不足' : fs.res.gold < g ? '金不足' : '';
      CARD.draw({ scene: 'hall', cul: cul(hd.at), title: '賞賜武將', seal: '令', sub: n + '　所在 ' + M.siteName(hd.at), adj: [() => { p.ga = g - 100; }, () => { p.ga = g + 100; }, g <= 100, g >= 1000], main: '金 ' + g,
        rows: [['忠誠', hd.loy + ' → ' + (hd.loy + real), real ? '#2e7d32' : NAVY], ['原可增加', '+' + gain], ['實際增加', '+' + real + (real < gain ? '（上限 ' + cap + '）' : ''), real < gain ? RED : NAVY], ['金', Math.floor(fs.res.gold) + ' → ' + Math.floor(fs.res.gold - g), fs.res.gold >= g ? NAVY : RED], ['名物', (fs.items || []).length ? '倉庫 ' + fs.items.length + ' 件' : '倉庫沒有名物', NAVY, (fs.items || []).length ? () => { U.V.pnl = { k: 'reward', n, old: 1, back: p }; } : null]],
        spk: { n, t: why === '忠誠已滿' ? '主公厚愛，屬下已無二心。' : hd.loy < 60 ? '……屬下會記得這份恩情。' : '謝主公賞賜！' },
        act: ['賞賜', () => { const r = TK.reward(f, n, k); if (r === true || (r && typeof r === 'object')) { if (!(TK.CL && TK.CL.scene && TK.CL.scene({ f, L: D().FB[f].lead === n ? '' : D().FB[f].lead, R: n, k: H(n).loy >= 60 ? 'rew_hi' : 'rew_lo', after: q => { q.res = ['忠誠 ' + H(n).loy]; } }))) X.toast(n + ' 忠誠 ' + H(n).loy); } else X.toast(r); }, { off: !!why, why }] }); };

    /* ---------- B 版型：清單頁（試做）——場景底圖＋置中卷軸；表頭統計 → 分頁 → 欄名 → 列（整列可點，沒有列內按鈕）→ 底部提示 ---------- */
    CARD.list = function (o) { const c = ctx(), W = G.LW, Hh = G.LH, live = X.reg(); if (live) U.V.pnlBox = { x: 0, y: 0, w: W, h: Hh };
      const im = sceneImg(o.scene || 'hall', o.cul || 'jp'); c.fillStyle = '#1a120c'; c.fillRect(0, 0, W, Hh); if (im) { const k = Math.max(W / 2048, Hh / 960); c.drawImage(im, 0, (Hh - 960 * k) / 2, 2048 * k, 960 * k); }
      c.fillStyle = 'rgba(14,10,8,.55)'; c.fillRect(0, 0, W, Hh); X.push({ x: 0, y: 0, w: W, h: Hh, t: '_bg', f: () => {} });
      const pw = Math.min(780, W - 20 - G.SAFE.l - G.SAFE.r), px = (W - pw) / 2, py = 8 + G.SAFE.t, ph = Hh - py - 8 - G.SAFE.b, ix = px + 18, iw = pw - 36;
      if (!K.washi(px, py, pw, ph)) X.box(px, py, pw, ph, '#efe6d2', '#854f0b');
      /* 標題列：標題＋印記（左）、統計（右）、關閉 */
      let y = py + 24; G.txt(o.title, ix, y, 19, INK, 'left', G.FONT_S, 900); c.font = `900 ${19 * G.FS()}px ${G.FONT_S}`; const tw = c.measureText(o.title).width;
      if (o.seal) { c.fillStyle = RED; c.fillRect(ix + tw + 8, y - 10, 20, 20); G.txt(o.seal, ix + tw + 18, y + 0.5, 12, '#f6e6d0', 'center', G.FONT_S, 900); }
      X.btn(px + pw - 44, py + 8, 32, 32, '×', o.back || (() => { U.V.pnl = null; }), { fs: 16 });
      let sx = px + pw - 54; for (const st of (o.stats || []).slice().reverse()) { c.font = `900 ${12 * G.FS()}px ${G.FONT}`; const t = st[0] + ' ' + st[1], w = c.measureText(t).width + 18; if (sx - w < ix + tw + 40) break; sx -= w + 6; c.fillStyle = 'rgba(60,40,20,.1)'; G.rr(sx, y - 11, w, 22, 11); c.fill(); G.txt(st[0], sx + 9, y, 12, SUB, 'left', G.FONT_S, 900); c.font = `900 ${12 * G.FS()}px ${G.FONT_S}`; G.txt(String(st[1]), sx + 9 + c.measureText(st[0] + ' ').width, y, 12, st[2] || NAVY, 'left', G.FONT, 900); }
      y += 18; c.strokeStyle = LINE; c.lineWidth = 1; c.beginPath(); c.moveTo(ix, y); c.lineTo(ix + iw, y); c.stroke(); y += 8;
      if (o.tabs) { const n = o.tabs.length, bw = Math.min(110, (iw - 4 * (n - 1)) / n); o.tabs.forEach(([k, t], j) => { const bx = ix + j * (bw + 4), on = o.tab === k; if (on) { c.fillStyle = 'rgba(24,18,14,.88)'; G.rr(bx, y, bw, 26, 13); c.fill(); } else { c.strokeStyle = 'rgba(133,79,11,.35)'; G.rr(bx + .5, y + .5, bw - 1, 25, 13); c.stroke(); }
          G.txt(X.fit(t, bw - 8, 13), bx + bw / 2, y + 14, 13, on ? '#f3e3c0' : INK, 'center', G.FONT_S, 900); X.push({ x: bx, y, w: bw, h: 26, t, b: 1, f: () => o.onTab(k) }); }); y += 34; }
      /* 欄名 */
      const cols = o.cols || [], cwSum = cols.reduce((a, q) => a + q.w, 0), nameW = iw - cwSum - 64, colX = []; { let xx = ix + iw - 22; for (let j = cols.length - 1; j >= 0; j--) { xx -= cols[j].w; colX[j] = xx; } }
      G.txt(o.head || '名稱', ix + 52, y + 6, 11, SUB, 'left', G.FONT_S, 900); cols.forEach((q, j) => G.txt(q.t, colX[j] + q.w - 4, y + 6, 11, SUB, 'right', G.FONT_S, 900)); y += 14;
      const foot = o.foot ? 30 : 6, top = y, hh = py + ph - foot - 8 - top, RH = o.rh || 52, L = o.rows || [];
      X.scrollBox(ix - 4, top, iw + 8, hh, L.length * RH, oy => { const r0 = X.reg(); L.forEach((r, j) => { const yy = top + j * RH - oy; if (yy + RH < top || yy > top + hh) return; X.setReg(r0 && yy >= top - 1 && yy + RH <= top + hh + 1);
          c.fillStyle = r.hi ? 'rgba(201,164,92,.28)' : j % 2 ? 'rgba(255,252,240,.55)' : 'rgba(255,252,240,.82)'; G.rr(ix, yy + 2, iw, RH - 5, 7); c.fill(); if (r.mark) { c.fillStyle = r.mark; G.rr(ix, yy + 2, 4, RH - 5, 2); c.fill(); }
          const cy = yy + RH / 2; if (r.ic) r.ic(ix + 8, cy - 18, 36); else { c.fillStyle = 'rgba(133,79,11,.14)'; G.rr(ix + 8, cy - 18, 36, 36, 6); c.fill(); if (r.ict) G.txt(r.ict, ix + 26, cy, 15, r.icc || SUB, 'center', G.FONT_S, 900); }
          G.txt(X.fit(r.n, nameW, 15), ix + 52, r.sub ? cy - 8 : cy, 15, r.nc || INK, 'left', G.FONT_S, 900); if (r.sub) G.txt(X.fit(r.sub, nameW, 11), ix + 52, cy + 10, 11, SUB, 'left', G.FONT_S, 800);
          cols.forEach((q, k) => { const v = (r.v || [])[k]; if (v == null) return; const [t, col, sub2] = Array.isArray(v) ? v : [v]; if (q.bar && Array.isArray(v) && v[3] != null) { const bw2 = q.w - 8, by = cy + 7; c.fillStyle = 'rgba(60,40,20,.15)'; G.rr(colX[k] + 4, by, bw2, 5, 2.5); c.fill(); c.fillStyle = v[3] >= 0.9 ? '#b8862a' : '#5a7a3a'; G.rr(colX[k] + 4, by, bw2 * Math.min(1, v[3]), 5, 2.5); c.fill(); }
            G.txt(X.fit(String(t), q.w - 4, 13), colX[k] + q.w - 4, sub2 || (q.bar && v[3] != null) ? cy - 6 : cy, 13, col || NAVY, 'right', G.FONT, 900); if (sub2) G.txt(X.fit(sub2, q.w - 4, 11), colX[k] + q.w - 4, cy + 10, 11, SUB, 'right', G.FONT_S, 800); });
          if (r.f) { G.txt('›', ix + iw - 8, cy, 18, SUB, 'right', G.FONT_S, 900); X.push({ x: ix, y: yy + 2, w: iw, h: RH - 5, t: r.n, row: 1, f: r.f }); } }); X.setReg(r0); });
      if (!L.length) G.txt(o.empty || '沒有資料', px + pw / 2, top + 40, 13, SUB, 'center', G.FONT_S, 900);
      if (o.foot) { const fy = py + ph - 22; G.txt(X.fit(o.foot, iw - (o.act ? 150 : 0), 12), ix, fy, 12, SUB, 'left', G.FONT_S, 800); if (o.act) X.btn(ix + iw - 130, fy - 15, 130, 30, o.act[0], o.act[1], Object.assign({ fs: 13, main: 1 }, o.act[2] || {})); } };
    /* 試做：領地一覽 */
    U.ext.v2sites = function (p) { const S0 = S(), f = pf(), ids = TK.sitesOf(f).sort((a, b) => (S0.X[b].city - S0.X[a].city) || (a < b ? -1 : 1)); p.tab = p.tab || 'all'; const sel = ids.filter(id => p.tab === 'all' || (p.tab === 'city' ? S0.X[id].city : p.tab === 'site' ? !S0.X[id].city : !S0.X[id].lord && S0.X[id].city));
      const inc = ids.map(id => TK.siteIncome(id)), sum = r => inc.reduce((a, q) => a + (q[r] || 0), 0);
      CARD.list({ scene: 'village', title: '領地一覽', seal: '政', stats: [['城', ids.filter(i => S0.X[i].city).length], ['據點', ids.filter(i => !S0.X[i].city).length], ['每回合 金', '+' + sum('gold')], ['糧', '+' + sum('food')]],
        tabs: [['all', '全部'], ['city', '城'], ['site', '據點'], ['nolord', '缺城主']], tab: p.tab, onTab: k => { p.tab = k; }, head: '領地', cols: [{ t: '等級', w: 70 }, { t: '城主', w: 84 }, { t: '駐軍', w: 70 }, { t: '每回合產出', w: 120 }],
        rows: sel.map(id => { const x = S0.X[id], q = TK.siteIncome(id); return { n: M.siteName(id), sub: D().R[D().S[id].r].n + (x.q ? '・施工中' : ''), nc: x.city ? '#8a5a12' : INK, ict: x.city ? '城' : '據', icc: x.city ? RED : SUB, mark: x.cap ? RED : null,
          v: [x.city ? (x.cap ? '主城' : '分城') + ' Lv' + x.hm : 'Lv' + (x.lv || 1), x.city ? (x.lord || ['不設', SUB]) : ['—', SUB], [TK.teams(x.tr) + '／' + TK.garCap(x), NAVY, null, TK.teams(x.tr) / Math.max(1, TK.garCap(x))], [TK.RES.filter(r => q[r]).map(r => TK.RN[r] + q[r]).join(' ') || '—', '#2e7d32']],
          f: () => { U.V.pnl = { k: x.city ? 'city' : 'site', id }; } }; }), foot: '點一列進入該城的內政或建設', back: () => { U.V.pnl = p.back || null; } }); };
    /* 試做：駐軍一覽 */
    U.ext.v2mil = function (p) { const S0 = S(), f = pf(), s = S0.F[f], ids = TK.sitesOf(f).sort((a, b) => (S0.X[b].city - S0.X[a].city) || TK.teams(S0.X[b].tr) - TK.teams(S0.X[a].tr)), tot = ids.reduce((a, id) => a + TK.teams(S0.X[id].tr), 0), pay = TK.payOf ? TK.payOf(f) : 0;
      CARD.list({ scene: 'drill', title: '駐軍一覽', seal: '軍', stats: [['總兵力', tot + ' 隊'], ['兵餉', '−' + pay + '／' + ((D().N.mil.payEvery || 3)) + ' 回合', s.res.gold < pay ? RED : NAVY]], head: '據點', cols: [{ t: '駐軍／上限', w: 104, bar: 1 }, { t: '兵種', w: 150 }, { t: '城防', w: 64 }],
        rows: ids.map(id => { const x = S0.X[id], n = TK.teams(x.tr), cap = TK.garCap(x); return { n: M.siteName(id), sub: x.cap ? '主城' : x.city ? '城' : '據點 Lv' + (x.lv || 1), nc: x.city ? '#8a5a12' : INK, ict: x.city ? '城' : '據', icc: x.city ? RED : SUB, mark: x.cap ? RED : null,
          v: [[n + '／' + cap, n > cap ? RED : NAVY, null, n / Math.max(1, cap)], [TK.TT.filter(k => x.tr[k]).map(k => TK.ttName(k) + x.tr[k]).join(' ') || '—', INK], 'Lv' + (TK.DFX && x.city ? TK.DFX.lvOf(id) : (x.def && x.def.lv) || 1)],
          f: () => { U.V.pnl = { k: x.city ? 'arms' : 'xfer', id, tr: {}, back: p }; } }; }), foot: '點一列：城＝軍備（募兵、訓練、築防），據點＝調兵', back: () => { U.V.pnl = p.back || null; } }); };
    /* 試做：訪才（派誰去） */
    U.ext.v2visit = function (p) { const n = p.n, f = pf(), L = TK.heroesOf(f).filter(q => !H(q).arm).sort((a, b) => (H(a).busy - H(b).busy) || TK.visitRate(f, b, n) - TK.visitRate(f, a, n));
      CARD.list({ scene: 'market', title: '訪才　' + (n || ''), seal: '人', stats: [['命令', S().F[f].cmd]], head: '使者', cols: [{ t: '魅力', w: 60 }, { t: '成功率', w: 76 }, { t: '狀態', w: 90 }],
        rows: L.map(q => ({ n: q, sub: M.siteName(H(q).at), ic: (x, y, s2) => TK.PORT.draw(q, x, y, s2, s2), v: [String(TK.hs(q)[4]), [Math.round(TK.visitRate(f, q, n) * 100) + '%', TK.visitRate(f, q, n) >= 0.3 ? '#2e7d32' : RED], H(q).busy ? ['忙碌中', SUB] : ['可派', NAVY]], f: () => { U.V.pnl = { k: 'visit', n, pick: q, back: p.back }; } })),
        foot: '點一位家臣派去尋訪', back: () => { U.V.pnl = p.back || null; } }); };
  }
})();
