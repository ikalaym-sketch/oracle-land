/* ==========================================================================
 * 檔案    : js/435_tk_card.js
 * 版本    : r3.837.0  (2026-12-24)　天下爭霸招式重做：普攻62種三段連段、招式283招16池三級變化、玩家電腦敵將同招；頭目不走劇情機關；每招自己的卡面
 * 舊版    : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
 * 舊版    : r3.833.0  (2026-12-23)　天下爭霸：全武將招式特效、切換武將蒼真留場、蒼真換武器、出征統一、布陣站定、頭目走到前線；特效計數卡死修正；上色改走顯示卡
 * 舊版    : r3.827.0  (2026-12-22)　劇情模式水墨介面：對話框、選單、店舖、圖鑑、合戰面板；城內縮放移動修正；百鬼夜行兩隻快妖會停下喘氣
 * 舊版    : r3.826.0  (2026-12-21)　新增：新版介面試做——左側場景插畫＋右側卷軸卡＋左下說話者（UI_UNIFY_PLAN_v2 的 A 版型）；軍備（募兵、訓練、築防）、出征（出發城 → 編成 → 配備 → 戰前軍議）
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
    /* ---------- r3.826：新版介面零件（a/tk/u2，2 倍素材；u2.json＝切法與切邊）。圖沒載好就回傳 false，呼叫端改用程式畫的 ---------- */
    const U2 = TK.U2 = { meta: null }; fetch('a/tk/u2/u2.json?v=' + G.VER).then(r => r.json()).then(j => { U2.meta = j; }).catch(() => {});
    U2.img = k => M.img(k, 'u2');
    U2.draw = function (k, x, y, w, h, al) { const m = U2.meta && U2.meta[k], im = m && U2.img(k); if (!im) return false; const c = ctx(), iw = m.width, ih = m.height; if (al != null) { c.save(); c.globalAlpha = al; }
      if (m.mode === 'nine') { let l = m.left / 2, r = m.right / 2, t = m.top / 2, b = m.bottom / 2; const sk = Math.min(1, w / (l + r + 2), h / (t + b + 2)); l *= sk; r *= sk; t *= sk; b *= sk;
        const sx = [0, m.left, iw - m.right, iw], sy = [0, m.top, ih - m.bottom, ih], dx = [x, x + l, x + w - r, x + w], dy = [y, y + t, y + h - b, y + h];
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const sw = sx[i + 1] - sx[i], sh = sy[j + 1] - sy[j], dw = dx[i + 1] - dx[i], dh = dy[j + 1] - dy[j]; if (sw > 0 && sh > 0 && dw > 0 && dh > 0) c.drawImage(im, sx[i], sy[j], sw, sh, dx[i], dy[j], dw + (i < 2 ? 0.5 : 0), dh + (j < 2 ? 0.5 : 0)); } }
      else if (m.mode === 'horizontal') { const kk = h / ih, l = Math.min(w / 2, m.left * kk), r = Math.min(w / 2, m.right * kk); if (m.left) c.drawImage(im, 0, 0, m.left, ih, x, y, l + 0.5, h); if (iw - m.left - m.right > 0) c.drawImage(im, m.left, 0, iw - m.left - m.right, ih, x + l, y, w - l - r + 0.5, h); if (m.right) c.drawImage(im, iw - m.right, 0, m.right, ih, x + w - r, y, r, h); }
      else if (m.mode === 'vertical') { const kk = w / iw, t = Math.min(h / 2, m.top * kk), b = Math.min(h / 2, m.bottom * kk); c.drawImage(im, 0, 0, iw, m.top, x, y, w, t + 0.5); c.drawImage(im, 0, m.top, iw, ih - m.top - m.bottom, x, y + t, w, h - t - b + 0.5); c.drawImage(im, 0, ih - m.bottom, iw, m.bottom, x, y + h - b, w, b); }
      else c.drawImage(im, x, y, w, h);
      if (al != null) c.restore(); return true; };
    /* 水墨卷軸：紙底九宮格＋上方山水等比疊放（交接文件第 2 節） */
    U2.inkCard = function (x, y, w, h) { if (!U2.draw('u2_card', x, y, w, h)) return false; const im = U2.img('u2_card_ink'); if (im) { const c = ctx(), W2 = w * 2, H2 = h * 2, k = Math.min(W2 / 840, H2 / 960), dw = Math.round(840 * k), dh = Math.round(400 * k), dx = Math.round((W2 - dw) / 2);
        c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.drawImage(im, 0, 0, 840, 400, x + dx / 2, y, dw / 2, dh / 2); c.restore(); } return true; };

    /* ---------- 共用版型 ---------- */
    CARD.draw = function (o) { if (o.spk && o.spk.n && TK.lordTalk) o.spk.t = TK.lordTalk(o.spk.n, o.spk.t);   /* 勢力主不自稱屬下 */ const c = ctx(), W = G.LW, Hh = G.LH, live = X.reg();
      if (live) U.V.pnlBox = { x: 0, y: 0, w: W, h: Hh };
      /* 場景：等比放大蓋滿，靠左對齊（右側 40% 是卷軸卡的位置） */
      if (!o.noScene) { const im = sceneImg(o.scene, o.cul || 'jp'); c.fillStyle = '#1a120c'; c.fillRect(0, 0, W, Hh);
        if (im) { const k = Math.max(W / 2048, Hh / 960), dw = 2048 * k, dh = 960 * k; c.drawImage(im, 0, (Hh - dh) / 2, dw, dh); } }   /* r3.826：noScene＝地圖卡，底下照看得到天下圖 */
      X.push({ x: 0, y: 0, w: W, h: Hh, t: '_bg', f: o.bgTap || (() => {}) });   /* 擋住下層的點擊 */
      /* 頂列：令、時間、金、糧、命令 */
      const fs = S().F[pf()], th = 30 + G.SAFE.t, T0 = G.SAFE.t; if (!U2.draw('u2_top_fade', 0, T0, W * 0.62, 34)) { const g = c.createLinearGradient(0, 0, W * 0.6, 0); g.addColorStop(0, 'rgba(14,10,8,.85)'); g.addColorStop(1, 'rgba(14,10,8,0)'); c.fillStyle = g; c.fillRect(0, 0, W * 0.62, th); }   /* r3.826：頂列改用新圖（印、資源圖示） */
      let tx = 8 + G.SAFE.l; if (!U2.draw('u2_seal_round', tx, T0 + 3, 26, 26)) { c.fillStyle = '#7a1f14'; c.beginPath(); c.arc(tx + 13, T0 + 16, 12, 0, 7); c.fill(); } G.txt('令', tx + 13, T0 + 16.5, 12, '#f3e3c0', 'center', G.FONT_S, 900); tx += 34;
      const tt = o.top || TK.timeTxt().replace(/・第.*$/, ''); G.txt(tt, tx, T0 + 16, 13, '#f3e3c0', 'left', G.FONT_S, 900); c.font = `900 ${13 * G.FS()}px ${G.FONT_S}`; tx += c.measureText(tt).width + 14;
      for (const r of ['gold', 'food']) { const t = Math.floor(fs.res[r] || 0) >= 10000 ? (Math.floor(fs.res[r] / 1000) / 10) + '萬' : String(Math.floor(fs.res[r] || 0)); if (!U2.draw('u2_res_' + r, tx, T0 + 4, 24, 24)) X.resChip(r, tx, T0 + 16, fs.res[r] || 0, 0, true); G.txt(t, tx + 27, T0 + 16.5, 13, '#e8c25a', 'left', G.FONT, 900); c.font = `900 ${13 * G.FS()}px ${G.FONT}`; tx += 27 + c.measureText(t).width + 14; }
      G.txt('令 ' + fs.cmd, tx + 2, T0 + 16.5, 13, fs.cmd ? '#f3e3c0' : '#e8806c', 'left', G.FONT_S, 900);
      /* 卷軸卡 */
      const big = o.size !== 'S',   /* r3.826：一律用大卡（Laymu）；要小卡才傳 size:'S' */ cw = big ? Math.max(330, Math.min(560, W * 0.48)) : Math.max(300, Math.min(420, W * 0.38)),   /* r3.826：大卡＝內容放不下、或不用半身像的頁 */ cx = o.left ? 10 + G.SAFE.l : W - cw - 10 - G.SAFE.r, cy = th + 6,   /* r3.826：o.left＝卡片放左邊（地圖卡：選中的區域在右側時） */ ch = Hh - cy - 8 - G.SAFE.b, pad = 16, ix = cx + pad, iw = cw - pad * 2;
      if (!(o.ink ? U2.inkCard(cx, cy, cw, ch) : U2.draw('u2_card', cx, cy, cw, ch)) && !K.washi(cx, cy, cw, ch)) X.box(cx, cy, cw, ch, '#efe6d2', '#854f0b');
      let y = cy + 30; c.font = `900 ${20 * G.FS()}px ${G.FONT_S}`; const tw = c.measureText(o.title).width;
      G.txt(o.title, cx + cw / 2 - (o.seal ? 12 : 0), y, 20, INK, 'center', G.FONT_S, 900);
      if (o.seal) { const sx = cx + cw / 2 - 12 + tw / 2 + 8; if (!U2.draw('u2_seal_sq', sx - 1, y - 11, 22, 22)) { c.fillStyle = RED; c.fillRect(sx, y - 10, 20, 20); } G.txt(o.seal, sx + 10, y + 0.5, 12, '#f6e6d0', 'center', G.FONT_S, 900); }
      y += 20; c.strokeStyle = LINE; c.lineWidth = 1; c.beginPath(); c.moveTo(ix + 10, y); c.lineTo(ix + iw - 10, y); c.stroke();
      y += 18; if (o.sub) { G.txt(X.fit(o.sub, iw, 14), cx + cw / 2, y, 14, INK, 'center', G.FONT_S, 900); y += 24; }
      const tabs = (T, cur, set, yy, small) => { const n = T.length, gw = 4, bw = (iw - gw * (n - 1)) / n, bh = small ? 24 : 26; T.forEach(([k, t], i) => { const bx = ix + i * (bw + gw), on = cur === k;
          if (on && !U2.draw('u2_tab_ink', bx - 2, yy - 2, bw + 4, bh + 4)) { c.fillStyle = 'rgba(24,18,14,.88)'; G.rr(bx, yy, bw, bh, bh / 2); c.fill(); }
          G.txt(X.fit(t, bw - 6, small ? 12 : 13), bx + bw / 2, yy + bh / 2 + 1, small ? 12 : 13, on ? '#f3e3c0' : INK, 'center', G.FONT_S, 900); X.push({ x: bx, y: yy, w: bw, h: bh, t, b: 1, wide: 1, f: () => { if (U.V.pnl) U.V.pnl.pk = null; set(k); } }); }); return bh; };
      if (o.tabs) y += tabs(o.tabs, o.tab, o.onTab, y - 8) + 6;
      const by1 = cy + ch - 46;
      if (o.body) {   /* r3.827：武將詳細——底部分頁＋自訂內容（內容區給滿） */ const gy = o.tabs2 ? by1 - 36 : by1 - 6; if (o.tabs2) tabs(o.tabs2, o.tab2, o.onTab2, gy + 4, 1); o.body(ix, y - 8, iw, gy - y + 4); }
      else {
      /* 主結論 */
      if (o.pair) { y += 12; const ps = 52, gx = cx + cw / 2; o.pair.forEach((n, i) => { const px = i ? gx + 22 : gx - 22 - ps; c.fillStyle = 'rgba(60,44,30,.15)'; G.rr(px, y - 4, ps, ps, 5); c.fill(); if (n) TK.PORT.draw(n, px, y - 4, ps, ps, 1); else G.txt('—', px + ps / 2, y + ps / 2 - 4, 20, SUB, 'center');
          c.strokeStyle = i ? '#b8862a' : 'rgba(133,79,11,.6)'; c.lineWidth = i ? 2 : 1; G.rr(px, y - 4, ps, ps, 5); c.stroke(); G.txt(i ? '候選' : '現任', px + ps / 2, y - 12, 11, SUB, 'center', G.FONT_S, 900); });
        G.txt('→', gx, y + ps / 2 - 4, 18, '#b8862a', 'center', G.FONT_S, 900); y += ps + 2; }   /* 現任 → 候選 */
      if (o.icons) { const n = o.icons.length; o.icons.forEach((ic, i) => K.icon(ic, cx + cw / 2 + (i - (n - 1) / 2) * 40, y + 10, 30)); y += 30; }
      if (o.adj) { const ay = y + 6; CARD.rbtn(ix + 6, ay - 4, 30, '－', o.adj[0], !!o.adj[2], 0); CARD.rbtn(ix + iw - 36, ay - 4, 30, '＋', o.adj[1], !!o.adj[3], 1); }
      G.txt(X.fit(o.main || '', iw - (o.adj ? 80 : 10), 18), cx + cw / 2, y + 11, 18, o.mainCol || NAVY, 'center', G.FONT_S, 900); y += 32;
      if (!U2.draw('u2_rule', ix + 6, y - 6, iw - 12, 12)) { c.strokeStyle = 'rgba(150,100,50,.55)'; c.beginPath(); c.moveTo(ix + 10, y); c.lineTo(ix + iw - 10, y); c.stroke(); c.fillStyle = 'rgba(150,100,50,.8)'; for (const ex of [ix + 10, ix + iw - 10]) { c.beginPath(); c.arc(ex, y, 2.2, 0, 7); c.fill(); } }
      y += 8;
      /* 名稱｜數值 */
      const by0 = cy + ch - 46, T2 = o.tabs2, per2 = T2 ? (T2.every(q => String(q[1]).length <= 2) ? Math.min(T2.length, 6) : Math.min(T2.length, 4)) : 1, rows2 = T2 ? Math.ceil(T2.length / per2) : 0, gy0 = T2 ? by0 - 8 - rows2 * 28 : by0 - 6;   /* 底部分頁的位置先算好，列表不准壓過去 */
      const GR = o.grid ? Math.ceil(o.grid.length / 2) * 30 + 4 : 0, nr = (o.rows || []).length + (o.note ? 0.8 : 0), rh = Math.min(34, Math.max(20, (gy0 - 4 - y - GR) / Math.max(1, nr)));

      for (const r of o.rows || []) { if (r[3]) { if (!U2.draw('u2_row', ix - 2, y + 1, iw + 4, rh - 2)) { c.fillStyle = 'rgba(201,164,92,.18)'; G.rr(ix - 2, y + 1, iw + 4, rh - 2, 4); c.fill(); }   /* r3.826：可點的列底新圖 */ X.push({ x: ix - 2, y: y + 1, w: iw + 4, h: rh - 2, t: r[0], row: 1, f: r[3] }); }   /* 可點的列（底色淡金、右邊加 ›） */
        G.txt(X.fit(r[0], iw * 0.42, 14), ix + 4, y + rh / 2, 14, r[4] || INK, 'left', G.FONT_S, 900); { const [vt, vz] = fitS(r[1], iw * 0.62 - (r[3] ? 22 : 8), 14, 10); G.txt(vt, ix + iw - (r[3] ? 16 : 4), y + rh / 2, vz, r[2] || NAVY, 'right', G.FONT_S, 900); } if (r[3]) G.txt('›', ix + iw - 4, y + rh / 2, 16, SUB, 'right', G.FONT_S, 900);
        y += rh; c.strokeStyle = LINE; c.beginPath(); c.moveTo(ix, y); c.lineTo(ix + iw, y); c.stroke(); }
      if (o.grid) { const gw2 = (iw - 6) / 2; o.grid.forEach((g, i) => { const gx = ix + (i % 2) * (gw2 + 6), gyy = y + Math.floor(i / 2) * 30 + 2;   /* 兩欄小卡（出征編成的武將） */
          c.fillStyle = g.f ? 'rgba(201,164,92,.2)' : 'rgba(255,255,255,.3)'; G.rr(gx, gyy, gw2, 26, 5); c.fill(); c.strokeStyle = 'rgba(133,79,11,.35)'; c.lineWidth = 1; G.rr(gx + .5, gyy + .5, gw2 - 1, 25, 5); c.stroke();
          G.txt(X.fit(g.t, gw2 * 0.5, 13), gx + 6, gyy + 13.5, 13, g.col || INK, 'left', G.FONT_S, 900); G.txt(X.fit(g.v || '', gw2 * 0.5 - 8, 12), gx + gw2 - 6, gyy + 13.5, 12, g.vcol || NAVY, 'right', G.FONT_S, 900);
          if (g.f) X.push({ x: gx, y: gyy, w: gw2, h: 26, t: g.t, b: 1, wide: 1, f: g.f }); }); y += GR; }
      if (o.note) { G.txt(X.fit(o.note, iw, 12), cx + cw / 2, y + rh * 0.4, 12, SUB, 'center', G.FONT_S, 800); y += rh * 0.8; }
      if (T2) { const per = per2, bh2 = 24; for (let r = 0; r < rows2; r++) tabs(T2.slice(r * per, r * per + per), o.tab2, o.onTab2, gy0 + r * (bh2 + 4), 1); }
      }
      const by = by1;
      /* 返回＋主鍵 */
      const nb = o.act2 ? 3 : 2, bw = (iw - 10 * (nb - 1)) / nb; CARD.btn(ix, by, o.act ? bw : iw, 34, o.backT || '返回', o.back || (() => X.back()), { fs: 15 });   /* r3.826：兩顆一樣寬；r3.833：act2＝中間多一顆 */
      if (o.act2) CARD.btn(ix + bw + 10, by, bw, 34, o.act2[0], o.act2[1], Object.assign({ fs: 15 }, o.act2[2] || {}));
      if (o.act) CARD.btn(ix + (bw + 10) * (nb - 1), by, bw, 34, o.act[0], o.act[1], Object.assign({ fs: 15, main: 1 }, o.act[2] || {}));
      if (live && !o.pick && U.V.pnl && U.V.pnl.pk) U.V.pnl.pk = null; const pkOn = o.pick && o.pick.p.pk === o.pick.k; if (pkOn) { const px = o.left ? cx + cw + 8 : 8 + G.SAFE.l; CARD.pickBox(o.pick, px, cy, (o.left ? W - 8 - G.SAFE.r : cx - 8) - px, ch); return; }   /* r3.827：點「負責」等列→左邊跳出清單，點了右卡即時更新 */
      if (o.bigb) o.bigb(8 + G.SAFE.l, cy, cx - 16 - G.SAFE.l, Hh - cy - G.SAFE.b);
      /* 左下：說話者 */
      if (o.spk && o.spk.n) {   /* r3.826：長條水墨在下（名字+台詞寫在墨裡），半身像往上抬、站在墨條上（Laymu） */
        const L0 = o.left ? cx + cw + 6 : 0, L1 = o.left ? W : cx, sh = 88, stripY = Hh - sh + 2 - G.SAFE.b, stripW = L1 - L0 - 6, bs = Math.min(stripY - 40, 200), sx = o.left ? W - bs - 6 - G.SAFE.r : 6 + G.SAFE.l, sy = stripY - bs + 10;
        if (TK.CL && TK.CL.drawBust) TK.CL.drawBust(busOf(o.spk.n), o.spk.n, sx, sy, bs, !!o.left, false);
        c.save(); c.beginPath(); c.rect(L0 - 4, stripY - 10, L1 - L0 + 8, sh + 20); c.clip(); const ik = U2.draw('u2_ink_talk', L0 - (o.left ? 130 : 170), stripY, L1 - L0 + 300, sh); if (ik) U2.draw('u2_ink_talk', L0 - (o.left ? 130 : 170), stripY, L1 - L0 + 300, sh); c.restore();   /* 墨條兩端淡尾推到畫面外/卡片下，濃墨段落在文字區 */
        if (!ik) {   /* 疊兩次：墨色夠濃，字壓得住 */ const g = c.createLinearGradient(0, 0, stripW, 0); g.addColorStop(0, 'rgba(12,9,7,.92)'); g.addColorStop(0.85, 'rgba(12,9,7,.8)'); g.addColorStop(1, 'rgba(12,9,7,0)'); c.fillStyle = g; c.fillRect(L0, stripY, stripW, sh); }
        const lx = L0 + 18 + (o.left ? 0 : G.SAFE.l), tw = stripW - (lx - L0) - 30; G.txt(o.spk.n, lx, stripY + 26, 12, '#e8c25a', 'left', G.FONT_S, 900); c.font = `900 ${14 * G.FS()}px ${G.FONT_S}`; const L2 = wrap2(o.spk.t || '', tw);
        if (L2.length > 1) { G.txt(L2[0], lx, stripY + 45, 13, '#f3e8d2', 'left', G.FONT_S, 900); G.txt(X.fit(L2.slice(1).join(''), tw, 13), lx, stripY + 62, 13, '#f3e8d2', 'left', G.FONT_S, 900); } else G.txt(L2[0] || '', lx, stripY + 50, 14, '#f3e8d2', 'left', G.FONT_S, 900); }
      else if (o.spk && o.spk.t) { const stripY = Hh - 46 - G.SAFE.b, stripW = cx - 16, g = c.createLinearGradient(0, 0, stripW, 0); g.addColorStop(0, 'rgba(12,9,7,0)'); g.addColorStop(0.15, 'rgba(12,9,7,.8)'); g.addColorStop(0.85, 'rgba(12,9,7,.8)'); g.addColorStop(1, 'rgba(12,9,7,0)'); c.fillStyle = g; c.fillRect(0, stripY, stripW, 34); G.txt(X.fit(o.spk.t, stripW - 40, 14), stripW / 2, stripY + 17, 14, '#f3e8d2', 'center', G.FONT_S, 900); }
    };
    /* 台詞兩行：從中間附近找標點斷開，兩行長度接近，不會剩一兩個字掉到第二行 */
    CARD.lines = (t, w) => G.wrap(String(t), w);   /* 用目前 c.font 換行：標點不放行首、數字跟單位不拆開 */
    function wrap2(t, w) { const c = ctx(), mw = q => c.measureText(q).width; if (mw(t) <= w) return [t]; let best = -1, bs = 1e9; for (let i = 1; i < t.length; i++) { const a = t.slice(0, i), b = t.slice(i); if (mw(a) > w || mw(b) > w) continue; const sc = Math.abs(mw(a) - mw(b)) - ('，、。！？'.includes(t[i - 1]) ? w * 0.5 : 0); if (sc < bs) { bs = sc; best = i; } } return best > 0 ? [t.slice(0, best), t.slice(best)] : G.wrap(t, w); }
    /* r3.827：字放不下先縮小（到 min），還放不下才截斷 */
    const fitS = CARD.fitS = (t, w, sz, min) => { const c = ctx(); t = String(t); for (let q = sz; q >= (min || 11); q--) { c.font = `900 ${q * G.FS()}px ${G.FONT_S}`; if (c.measureText(t).width <= w) return [t, q]; } return [X.fit(t, w, min || 11), min || 11]; };
    const heroIc = q => (x, y, s2) => { TK.PORT.draw(q, x, y, s2, s2); const c = ctx(); c.strokeStyle = 'rgba(133,79,11,.6)'; c.lineWidth = 1; c.strokeRect(x + .5, y + .5, s2 - 1, s2 - 1); };
    const heroPk = (p, t, L, cur, cols, vf, onSel) => ({ p, k: 'h', t, cols, rows: L.map(n => ({ id: n, n: n || '（不設城主）', sub: n ? 'Lv ' + H(n).lv + '　' + M.siteName(H(n).at) : '', ic: n ? heroIc(n) : null, ict: n ? null : '—', v: vf(n) })), sel: cur, onSel });
    const sitePk = (p, t, L, cur, cols, vf, onSel) => ({ p, k: 's', t, head: '據點', cols, rows: L.map(id => { const x = S().X[id] || {}; return { id, n: M.siteName(id), sub: x.cap ? '主城' : x.city ? '分城' : '據點', ict: x.city ? '城' : '據', icc: x.city ? RED : SUB, v: vf(id) }; }), sel: cur, onSel });
    /* r3.833：蒼真的武器（6 種）——招式、奧義跟著換；記在武將資料上，下次出征、守城都沿用 */
    const wpsOf = n => ((D().SKL || {})[n] || {}).wpns || null, wpOf = n => { const W = wpsOf(n); if (!W) return null; const w = (S().H[n] || {}).w; return W[w] ? w : Object.keys(W)[0]; };
    const wpPk = (p, n) => ({ p, k: 'w', t: '選擇武器', head: '武器', cols: [{ t: '奧義', w: 84 }], rows: Object.keys(wpsOf(n)).map(id => { const q = wpsOf(n)[id]; return { id, n: q.n, sub: q.s.slice(0, 4).map(r => r[2]).join('・'), ict: { katana: '刀', nodachi: '野', naginata: '薙', yari: '槍', yumi: '弓', teppo: '銃' }[id] || q.n[0], icc: NAVY, v: [q.un || ''] }; }), sel: wpOf(n), onSel: id => { S().H[n].w = id; p.pk = null; } });
    const wpRow = (p, us) => { const q = us.find(e => wpsOf(e.n)); return q ? [q.n + ' 武器', wpsOf(q.n)[wpOf(q.n)].n, NAVY, pkTap(p, 'w')] : null; }, wpPick = (p, us) => { const q = us.find(e => wpsOf(e.n)); return q ? wpPk(p, q.n) : null; };
    CARD.wpOf = wpOf; CARD.heroPk = heroPk; const pkTap = (p, k) => () => { p.pk = p.pk === k ? null : k; U.V.sc = 0; };
    /* 左側選擇清單：q＝{ p, k, t 標題, head, cols:[{t,w}], rows:[{id,n,sub,ic,ict,v}], sel, onSel, keep } */
    CARD.pickBox = function (q, x, y, w, h) { const c = ctx(), live = X.reg(); frameP(x, y, w, h); if (live) { const B0 = U._hits(); for (let i = B0.length - 1; i >= 0; i--) { const e = B0[i], ox = Math.min(e.x + e.w, x + w) - Math.max(e.x, x), oy = Math.min(e.y + e.h, y + h) - Math.max(e.y, y); if (ox > 0 && oy > 0 && ox * oy > e.w * e.h * 0.3) B0.splice(i, 1); } }   /* 被清單蓋住的按鈕不接點擊 */ X.push({ x, y, w, h, t: 'pane', f: () => {} }); const ix = x + 14, iw = w - 28; let yy = y + 24;
      G.txt(X.fit(q.t, iw - 40, 16), ix + 2, yy, 16, INK, 'left', G.FONT_S, 900); const d = 28, bx = x + w - d - 12, close = () => { q.p.pk = null; };
      if (!U2.draw('u2_btn_close', bx, yy - d / 2, d, d)) X.btn(bx, yy - d / 2, d, d, '×', close, { fs: 14 }); else { G.txt('×', bx + d / 2, yy + 0.5, 15, '#f6ecd6', 'center', G.FONT_S, 900); X.push({ x: bx - 5, y: yy - d / 2 - 5, w: d + 10, h: d + 10, t: '×', b: 1, f: close }); }
      yy += 20; c.strokeStyle = LINE; c.lineWidth = 1; c.beginPath(); c.moveTo(ix, yy); c.lineTo(ix + iw, yy); c.stroke(); yy += 4;
      let cols = q.cols || [], off = 0; const sum = () => cols.reduce((a, e) => a + e.w, 0); while (cols.length > 1 && (iw - 110) / sum() < 0.64) { cols = cols.slice(1); off++; }   /* 太窄：少列一欄，不擠在一起 */ const cw0 = sum(), k = Math.max(0.5, Math.min(1, (iw - 46 - 76) / Math.max(1, cw0))), cx0 = []; { let xx = ix + iw - 4; for (let j = cols.length - 1; j >= 0; j--) { xx -= cols[j].w * k; cx0[j] = xx; } } const nameW = iw - cw0 * k - 50;
      G.txt(q.head || '武將', ix + 46, yy + 9, 12, SUB, 'left', G.FONT_S, 900); cols.forEach((e, j) => G.txt(e.t, cx0[j] + e.w * k / 2, yy + 9, 12, SUB, 'center', G.FONT_S, 900)); yy += 20;
      const top = yy, hh = y + h - 12 - top, L = q.rows || [], f9 = L.length ? hh / L.length : 46, RH = f9 < 46 && f9 >= 40 ? Math.floor(f9) : 46;   /* 差一點點就放得下：列高縮到剛好，不要最後一列被切掉 */
      X.scrollBox(ix - 4, top, iw + 8, hh, L.length * RH, oy => { L.forEach((r, j) => { const ry = top + j * RH - oy; if (ry + RH < top || ry > top + hh) return; X.setReg(live && ry + RH / 2 >= top && ry + RH / 2 <= top + hh); const on = r.id === q.sel, my = ry + RH / 2;
          if (on && U2.draw('u2_row_sel', ix - 6, ry + 1, iw + 8, RH - 2)) {} else if (on) lacq(ix - 2, ry + 1, iw + 4, RH - 2, 2, true); else if (j % 2 && U2.draw('u2_row_alt', ix, ry + 1, iw, RH - 2)) {} else { c.strokeStyle = 'rgba(133,79,11,.18)'; c.beginPath(); c.moveTo(ix, ry + RH - 0.5); c.lineTo(ix + iw, ry + RH - 0.5); c.stroke(); }
          if (r.ic) r.ic(ix + 4, my - 18, 36); else if (r.ict) { c.fillStyle = on ? 'rgba(255,255,255,.12)' : 'rgba(133,79,11,.12)'; G.rr(ix + 4, my - 16, 32, 32, 6); c.fill(); G.txt(r.ict, ix + 20, my + 1, 15, on ? '#e8c25a' : r.icc || SUB, 'center', G.FONT_S, 900); }
          { const [t, z] = fitS(r.n, nameW, 15, 11); G.txt(t, ix + 46, r.sub ? my - 7 : my + 1, z, on ? '#f6ecd6' : INK, 'left', G.FONT_S, 900); } if (r.sub) G.txt(X.fit(r.sub, nameW, 11), ix + 46, my + 11, 11, on ? '#c9cde0' : SUB, 'left', G.FONT_S, 800);
          cols.forEach((e, m) => { const v = (r.v || [])[m + off]; if (v == null) return; const [t0, col] = Array.isArray(v) ? v : [v], [t, z] = fitS(t0, e.w * k - 2, 15, 10); G.txt(t, cx0[m] + e.w * k / 2, my + 1, z, on ? '#f6ecd6' : col || NAVY, 'center', G.FONT, 900); });
          X.push({ x: ix - 2, y: ry + 1, w: iw + 4, h: RH - 2, t: 'pk_' + r.n, row: 1, f: () => q.onSel(r.id) }); }); X.setReg(live); });
      if (!L.length) G.txt('沒有可選的對象', x + w / 2, top + 36, 14, SUB, 'center', G.FONT_S, 900); };
    /* 說話的人：該城城主，沒有就挑一位在城的家臣 */
    const spkOf = id => { const x = S().X[id], lead = D().FB[pf()].lead; if (x && x.lord) return x.lord; const L = TK.heroesOf(pf()).filter(n => H(n).at === id && !H(n).arm); return L.find(n => n !== lead) || L[0] || lead; };
    const costTxt = cst => Object.keys(cst).filter(r => cst[r] > 0).map(r => TK.RN[r] + ' ' + cst[r]).join('　') || '—';

    /* ---------- 軍備（募兵、訓練、築防） ---------- */
    U.ext.v2arms = function (p) { const id = p.id, x = S().X[id], f = pf(), s = S().F[f], m = D().N.mil; if (!x || x.o !== f) { U.V.pnl = null; return; } p.tab = p.tab || 'rec';
      const ks = TK.TT.filter(k => m.types[k]); p.uk = p.uk && ks.includes(p.uk) ? p.uk : ks[0]; const tn = k => TK.ttName(k);
      const base = { cul: cul(id), title: { rec: '補充士兵', tr: '操練軍士', def: '築防' }[p.tab], seal: '令', sub: M.siteName(id), tabs: [['rec', '補兵'], ['tr', '訓練'], ['def', '築防']], tab: p.tab, onTab: k => { p.tab = k; p.n = null; p.hi = 0; }, back: () => { U.V.pnl = p.back || null; } };
      const free = TK.heroesOf(f).filter(n => H(n).at === id && !H(n).busy && !H(n).arm).sort((a, b) => TK.hs(b)[0] - TK.hs(a)[0]);
      if (p.tab === 'rec') { const hei = TK.heiei(x);
        if (!hei) return CARD.draw(Object.assign(base, { scene: 'drill', main: '兵營尚未建立', mainCol: RED, rows: ks.slice(0, 3).map(k => [tn(k), '須有兵營', RED]), spk: { n: spkOf(id), t: '先為新兵準備落腳的地方。' }, act: ['興建兵營', () => { U.V.pnl = { k: 'city', id }; X.toast('選一塊空地蓋兵營'); }] }));
        /* v5：每回合自動補兵；這裡調兵種比重、暫停 */ const mix = TK.mixOf(f), w = mix[p.uk] || 0, sum = ks.reduce((q, k) => q + (mix[k] || 0), 0), tot = TK.armyTot(f), lim = TK.levyTot(f), cst = TK.recCost(f, x, p.uk);
        return CARD.draw(Object.assign(base, { scene: 'drill', main: tn(p.uk) + '　比重 ' + w + (sum ? '（' + Math.round(w / sum * 100) + '%）' : ''), adj: [() => { mix[p.uk] = Math.max(0, w - 1); }, () => { mix[p.uk] = Math.min(5, w + 1); }, w <= 0 || sum <= w, w >= 5],
          rows: [['全軍兵力', tot + '／' + lim + ' 隊', tot >= lim ? '#8a5a12' : NAVY], ['這座城每回合', '補 ' + TK.recSpd(f, x) + ' 隊' + (x.rc ? '・上回合 ' + x.rc : '')], ['每隊費用', costTxt(cst)], ['補兵', s.recOff ? '暫停中' : s.recW || '進行中', s.recOff || s.recW ? RED : '#2e7d32']],
          tabs2: ks.map(k => [k, tn(k) + (mix[k] || 0)]), tab2: p.uk, onTab2: k => { p.uk = k; },
          spk: { n: spkOf(id), t: s.recOff ? '補兵先停著，省下的錢另作他用。' : tot >= lim ? '兵已經滿了，要再多，得讓百姓多起來。' : '新兵會自己補上，要哪種兵多一些？' },
          act: [s.recOff ? '恢復補兵' : '暫停補兵', () => { s.recOff = s.recOff ? 0 : 1; X.toast(s.recOff ? '全部的城暫停補兵' : '恢復補兵'); }] })); }
      if (p.tab === 'tr') { const lv = s.lv[p.uk], need = m.xpNeed[lv], cap = TK.lvCap ? TK.lvCap(f, p.uk) : 5; p.hi = Math.min(p.hi || 0, Math.max(0, free.length - 1)); const h = free[p.hi];
        const capd = lv >= cap; return CARD.draw(Object.assign(base, { scene: 'drill', main: tn(p.uk) + (capd ? '　已達上限' : '操練'), mainCol: capd ? RED : null, rows: [['兵種等級', 'Lv' + lv + '／' + cap + (need != null && !capd ? '　' + s.xp[p.uk] + '／' + need : '')], ['教官', h ? h + '（統率 ' + TK.hs(h)[0] + '）' : '沒有空閒的武將', h ? NAVY : RED, free.length > 1 ? pkTap(p, 'h') : null], ['本回合增加', h ? '+' + TK.trainGain(id, h) + ' 經驗' : '—']],
          pick: heroPk(p, '選擇教官', free, h, [{ t: '統率', w: 56 }, { t: '經驗', w: 60 }], n => [String(TK.hs(n)[0]), ['+' + TK.trainGain(id, n), '#2e7d32']], n => { p.hi = free.indexOf(n); }),
          tabs2: ks.map(k => [k, tn(k)]), tab2: p.uk, onTab2: k => { p.uk = k; },
          spk: { n: h || spkOf(id), t: capd ? '要先研發兵法，才能再往上練。' : h ? '交給我，這一回合把' + tn(p.uk) + '練起來。' : '城裡沒有空閒的人手。' },
          act: [h ? '派 ' + h + ' 操練' : '沒有教官', () => { const r = TK.train(f, id, p.uk, h); if (r === true) X.toast(h + ' 開始操練' + tn(p.uk)); else X.toast(r); }, { off: !h || !s.cmd || capd, why: capd ? '已達上限，要先研發兵法' : !h ? '沒有空閒的武將' : '命令不足' }] })); }
      /* 築防 */ { const cap = TK.defCap(id), amt = p.amt || 500;   /* 金額：每次 100，100～1000 */ free.sort((a, b) => TK.fortGain(500, b, f) - TK.fortGain(500, a, f));   /* r3.827：築防看智力＋政治，依實際增加排序 */ p.hi = Math.min(p.hi || 0, Math.max(0, free.length - 1)); const h = free[p.hi], full = x.def.lv >= cap;
        return CARD.draw(Object.assign(base, { scene: 'workshop', main: '投入 金 ' + amt, adj: [() => { p.amt = Math.max(100, amt - 100); }, () => { p.amt = Math.min(1000, amt + 100); }, amt <= 100, amt >= 1000],
          rows: [['城防', 'Lv' + x.def.lv + '／' + cap + (full ? '（已達上限）' : '　經驗 ' + x.def.xp + '／' + m.defNeed), full ? RED : NAVY], ['負責人', h ? h + '（智 ' + TK.hs(h)[2] + '・政 ' + TK.hs(h)[3] + '）' : '沒有空閒的武將', h ? NAVY : RED, free.length > 1 ? pkTap(p, 'h') : null], ['經驗增加', h ? '+' + TK.fortGain(amt, h, f) : '—'], ['金', Math.floor(s.res.gold) + ' → ' + Math.floor(s.res.gold - amt), s.res.gold >= amt ? NAVY : RED]],
          pick: heroPk(p, '選擇負責人', free, h, [{ t: '智力', w: 48 }, { t: '政治', w: 48 }, { t: '經驗', w: 56 }], n => [String(TK.hs(n)[2]), String(TK.hs(n)[3]), ['+' + TK.fortGain(amt, n, f), '#2e7d32']], n => { p.hi = free.indexOf(n); }),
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
        rows: [['負責', h ? h + '（' + ST[si] + ' ' + TK.hs(h)[si] + '）' : '沒有空閒的武將', h ? NAVY : RED, L.length > 1 ? pkTap(p, 'h') : null], [TK.DEV[k][0], full ? Math.round(v) + '（已達上限）' : Math.round(v) + ' → ' + Math.round(Math.min(cp, v + g)), full ? RED : NAVY], ['工期', '一回合'], ['費用', '金 ' + N.dev.cost, fs.res.gold >= N.dev.cost ? NAVY : RED]],
        note: J.length ? J.map(o => o.n).join('、') + ' 執行中' : '',
        pick: heroPk(p, '選擇負責武將', L, h, [{ t: ST[si], w: 56 }, { t: TK.DEV[k][0], w: 60 }], n => [String(TK.hs(n)[si]), ['+' + Math.round(Math.min(cp, v + TK.devGain(x, k, n)) - v), '#2e7d32']], n => { p.hi = L.indexOf(n); }),
        spk: { n: h || spkOf(id), t: full ? '這一項已經做到頂了。' : h ? { agr: '給我一回合，先把田渠疏通。', com: '市集熱絡起來，稅收自然多。', sec: '巡夜加派人手，城裡會安穩些。', tec: '工匠們手藝精進，城裡自然興旺。' }[k] || '交給我吧。' : '城裡沒有空閒的人手。' },
        act: [h ? '派遣' + h : '無人可派', () => { const r = TK.dev(f, id, k, h); if (r === true) { X.toast(h + ' 前往開發' + TK.DEV[k][0]); p.hi = 0; } else X.toast(r); }, { off: !h || full || !fs.cmd || fs.res.gold < N.dev.cost, why: full ? '已達上限' : !h ? '沒有空閒的武將' : !fs.cmd ? '命令不足' : '資源不足' }] })); };

    /* ---------- 任命城主（現任 → 候選比較） ---------- */
    U.ext.v2lord = function (p) { const id = p.id, x = S().X[id], f = pf(), lead = D().FB[f].lead; if (!x || x.o !== f || !x.city) { U.V.pnl = p.back || null; return; }
      const L = [''].concat(TK.heroesOf(f).filter(n => n !== x.lord).sort((a, b) => (TK.hs(b)[3] + TK.hs(b)[2]) - (TK.hs(a)[3] + TK.hs(a)[2]))); if (p.pick && p.ci == null) { const j = L.indexOf(p.pick); if (j >= 0) p.ci = j; } p.ci = Math.max(0, Math.min(p.ci == null ? 1 : p.ci, L.length - 1));
      const n = L[p.ci], cur = x.lord || '', hs0 = cur ? TK.hs(cur) : null, hs1 = n ? TK.hs(n) : null, now = n && Object.keys(S().X).find(k => S().X[k].lord === n);
      const cmp = (lab, i) => { const a = hs0 ? hs0[i] : 0, b2 = hs1 ? hs1[i] : 0, d = b2 - a; return [lab, (hs0 ? a : '—') + ' → ' + (hs1 ? b2 : '—') + (hs0 && hs1 ? '　' + (d >= 0 ? '+' : '') + d : ''), !hs0 || !hs1 ? NAVY : d >= 0 ? '#3b6d11' : RED]; };
      const busy = n && (H(n).arm || H(n).cap), cap = x.cap;
      return CARD.draw({ scene: 'hall', cul: cul(id), ink: 1, title: '任命城主', seal: '令', sub: M.siteName(id) + (cap ? '　主城直轄' : ''), pair: [cur, n], main: n || '（不設城主）',
        rows: [...(L.length > 1 ? [['候選', n || '不設城主', NAVY, pkTap(p, 'h')]] : []), cmp('政治', 3), cmp('統率', 0), ['現職', !n ? '—' : now ? M.siteName(now) + ' 城主' : H(n).arm ? '出征中' : '所在 ' + M.siteName(H(n).at), now || busy ? '#9a5a10' : NAVY]],
        pick: heroPk(p, '選擇城主', L, n, [{ t: '統率', w: 50 }, { t: '政治', w: 50 }], q => q ? [String(TK.hs(q)[0]), String(TK.hs(q)[3])] : [], q => { p.ci = L.indexOf(q); }),
        note: cap ? '主城由主公下令，不會自動開發' : now ? '調來後，' + M.siteName(now) + ' 城主空缺' : '', back: () => { U.V.pnl = p.back || null; },
        spk: { n: n || cur || lead, t: !n ? '不設城主，城中諸事由主公親裁。' : busy ? '屬下正在出征，回城後才能就任。' : H(n).at !== id ? '屬下在' + M.siteName(H(n).at) + '，要先調任過去。' : '城中諸事，交給我吧！' },
        act: ['任命', () => { const r = TK.setLord(f, id, n); if (r === true) { U.V.pnl = n && !cap ? { k: 'v2deleg', id, back: p.back || null } : p.back || null;   /* r3.826：分城任命後接委任方針 */ if (n && TK.CL && TK.CL.scene) TK.CL.scene({ f, L: lead === n ? '' : lead, R: n, k: 'lord', v: { C: M.siteName(id) } }); } else X.toast(r); }, { off: !!busy || !!(n && H(n).at !== id), why: busy ? '出征或被俘中' : n + ' 不在這座城，要先調任' }] }); };

    /* ---------- 委任方針（卷軸卡；任命分城城主後接這張） ---------- */
    U.ext.v2deleg = function (p) { const id = p.id, x = S().X[id], f = pf(); if (!x || x.o !== f || !x.city || x.cap) { U.V.pnl = p.back || null; return; }
      const DS = { '': ['不委任', '由主公親自下令', '城主不會自動開發'], 內政: ['內政', '自動開發農商治技', '以政治高低決定效率'], 軍事: ['軍事', '自動蓋兵營、工坊，築城防', '以統率高低決定效率'], 均衡: ['均衡', '內政、軍事輪流', '兩邊兼顧，各慢一點'] };
      if (p.dl == null) p.dl = x.dl || ''; const d = DS[p.dl], hs = x.lord ? TK.hs(x.lord) : null;
      return CARD.draw({ scene: 'hall', cul: cul(id), title: '委任方針', seal: '令', sub: M.siteName(id) + '　城主 ' + (x.lord || '未任命'), tabs: TK.DL.map(k => [k || '_', DS[k][0]]), tab: p.dl || '_', onTab: k => { p.dl = k === '_' ? '' : k; }, main: d[0],
        rows: [['內容', d[1]], ['效率', d[2]], ['城主能力', hs ? '政治 ' + hs[3] + '・統率 ' + hs[0] : '—'], ['目前', DS[x.dl || ''][0], (x.dl || '') === p.dl ? '#2e7d32' : NAVY]],
        spk: x.lord ? { n: x.lord, t: p.dl === '' ? '一切聽從主公吩咐。' : p.dl === '軍事' ? '練兵築城之事，交給屬下。' : p.dl === '內政' ? '田地商市，屬下會好好打理。' : '內外兩事，屬下兼顧。' } : null,
        back: () => { U.V.pnl = p.back || null; }, act: ['確定', () => { const r = TK.setDeleg(f, id, p.dl); if (r === true) { X.toast(M.siteName(id) + '：' + d[0]); U.V.pnl = p.back || null; } else X.toast(r); }, { off: !!p.dl && !x.lord, why: '要先任命城主' }] }); };

    /* ---------- 來使提案（卷軸卡：答應／還價／回絕） ---------- */
    { const old = U.ext.prop; U.ext.prop = function (p) { const L = S().prop || []; if (!L.length) { U.V.pnl = null; return; } const q = L[0]; if (!q.talked || p.old) return old(p);   /* 先播對話（418 propTalk） */
      const g = q.f, fd = D().FB[g], me = pf(), rl = TK.relOf(me, g), r = TK.rel(me, g), env = TK.heroesOf(g).sort((a, b) => TK.hs(b)[4] - TK.hs(a)[4])[0] || fd.lead;
      const T = { ally: ['提議結盟', '期限 3 年'], truce: ['提議停戰', '期限 1 年'], trade: ['提議港口通商', '每回合雙方各收金 ' + TK.ptGold(me, g)], help: ['請求出兵', '攻打 ' + (q.tgt ? M.siteName(q.tgt) : '') + '（12 回合內）'] }[q.act] || ['提議', ''];
      const dt = q.deal, tx2 = o => ['gold', 'food', 'iron'].filter(k => o && o[k]).map(k => TK.RN[k] + ' ' + o[k]).join('、'), rows = [['內容', T[1]], ['關係・友好', rl.n + '・' + r.fr, RELC2[rl.k]]];
      if (dt) { if (tx2(dt.give)) rows.push(['對方給', tx2(dt.give), '#2e7d32']); if (tx2(dt.ask)) rows.push(['要求我方', tx2(dt.ask), RED]); if (dt.tri) rows.push(['每年進貢', '金 ' + dt.tri, '#2e7d32']); if (dt.site) rows.push(['割讓', M.siteName(dt.site), '#2e7d32']); }
      if (TK.NEGO) rows.push(['條件', '還價', NAVY, () => { TK.NEGO.open('prop', {}); }]);
      return CARD.draw({ scene: 'hall', cul: cul(S().F[g].capId), title: fd.n + '的使者', seal: '使', sub: '使者 ' + env + (L.length > 1 ? '　還有 ' + (L.length - 1) + ' 件' : ''), main: T[0], rows,
        spk: { n: env, t: { ally: '我家主公願與貴方結為同盟，共圖大業。', truce: '兵戈相見，兩敗俱傷。不如暫且罷兵。', trade: '港口互通有無，對雙方都有好處。', help: '還請貴方依盟約出兵相助。' }[q.act] || '還請貴方考慮。' },
        backT: '回絕', back: () => { TK.propAnswer(0, false); if (TK.CL && TK.CL.scene) TK.CL.scene({ f: g, L: D().FB[me].lead, R: env, k: 'prop_ng', back: null }); },
        act: ['答應', () => { if (X.res(TK.propAnswer(0, true)) && !(TK.CL && TK.CL.scene && TK.CL.scene({ f: g, L: D().FB[me].lead, R: env, pre: ['L', 'prop_yes'], k: 'prop_ok', back: null }))) X.toast(q.act === 'help' ? '答應出兵' : '與' + fd.n + ({ ally: '結盟', truce: '停戰', trade: '開始通商' })[q.act]); }] }); }; }

    /* ---------- 據點建設（卷軸卡：產出建物／據點等級／升城） ---------- */
    U.ext.v2site = function (p) { const id = p.id, x = S().X[id], s = D().S[id], N = D().N, f = pf(); if (!x || x.o !== f || x.city) { U.V.pnl = p.back || null; return; } p.tab = p.tab || 'pb';
      const pm = N.siteBld.max, lm = N.siteLv.max, pc = x.pb < pm ? TK.pbCost(x.pb + 1, x) : null, lc = x.lv < lm ? TK.lvCost(x.lv + 1, x) : null, inc = TK.siteIncome(id), busy = !!x.q;
      let main = '', rows = [], act = null, spk = '';
      if (p.tab === 'pb') { main = '產出建物 Lv' + x.pb + (pc ? ' → Lv' + (x.pb + 1) : '（最高）'); rows = [['產物', s.prod + '・每回合 ' + (N.siteProd[x.pb] || 0) + (pc ? ' → ' + N.siteProd[x.pb + 1] : ''), pc ? '#2e7d32' : NAVY], ['費用', pc ? TK.costTxt(pc) : '—', pc && !TK.afford(f, pc) ? RED : NAVY], ['工期', pc ? TK.timeOf(x.pb + 1, x) + ' 回合' : '—']];
        act = [x.pb ? '升級' : '建造', () => U.supPick('派誰監工產出建物？', n => TK.upPb(f, id, 0, n), p), { off: !pc || busy, why: busy ? '已有工程進行中' : '已達最高等級' }]; spk = pc ? '多蓋一些，產出就多一些。' : '產出建物已經蓋到最好了。'; }
      else if (p.tab === 'lv') { main = '據點等級 Lv' + x.lv + (lc ? ' → Lv' + (x.lv + 1) : '（最高）'); rows = [['人口', x.pop + '／' + TK.popCap(x) + (lc ? '・上限 +' + N.popSiteLv : '')], ['費用', lc ? TK.costTxt(lc) : '—', lc && !TK.afford(f, lc) ? RED : NAVY], ['工期', lc ? TK.timeOf(x.lv + 1, x) + ' 回合' : '—']];
        act = ['升級', () => U.supPick('派誰監工據點升級？', n => TK.upLv(f, id, 0, n), p), { off: !lc || busy, why: busy ? '已有工程進行中' : '已達最高等級' }]; spk = lc ? '據點大了，人也會跟著來。' : '據點已經是最高等級。'; }
      else { const nCity = TK.regCities(id), can = x.lv >= lm && nCity < (N.toCity.perReg || 3); main = '升為分城'; rows = [['條件', nCity >= (N.toCity.perReg || 3) ? '這一區已有 ' + nCity + ' 座城' : can ? '已符合' : '據點等級升滿（Lv' + lm + '）', can ? '#2e7d32' : RED], ['費用', TK.costTxt(N.toCity.c), can && !TK.afford(f, N.toCity.c) ? RED : NAVY], ['工期', N.toCity.t + ' 回合'], ['升城後', s.main ? '改稱「' + D().R[s.r].city + '」' : '可開發、蓋建築']];
        act = ['升城', () => U.supPick('派誰監工升城？', n => TK.toCity(f, id, 0, n), p), { off: !can || busy, why: !can ? (nCity >= (N.toCity.perReg || 3) ? '這一區不能再升城' : '據點等級要先升滿') : '已有工程進行中' }]; spk = can ? '升為分城，這裡就能好好經營了。' : '等據點再大一些，才能升城。'; }
      if (busy) rows.push(['工程中', qName2(x.q) + '・剩 ' + x.q.left + ' 回合', '#9a5a10']);
      const RL = [''].concat(TK.heroesOf(f).filter(n => !TK.isLord(n) && !H(n).arm && !H(n).cap && !H(n).mv && !H(n).learn && !Object.keys(S().X).some(k => S().X[k].lord === n && (S().X[k].city || k === id))).sort((a, b) => (H(b).at === id) - (H(a).at === id) || TK.hs(b)[3] - TK.hs(a)[3]));   /* v5：據點領主 */
      if (rows.length < 5) rows.push(['領主', x.lord ? x.lord + (H(x.lord) && H(x.lord).mv ? '（赴任中）' : '') : '未派', x.lord ? NAVY : SUB, pkTap(p, 'h')]);
      const pickR = heroPk(p, '選擇領主', x.lord ? RL : RL.filter(Boolean), x.lord || '', [{ t: '政治', w: 50 }, { t: '等級', w: 50 }], n => n ? [String(TK.hs(n)[3]), 'Lv' + H(n).lv] : [], n => { const r = TK.setRyo(f, id, n); p.pk = null; if (r === true) X.toast(n ? n + ' 就任領主，會自己升級據點' : '已撤下領主'); else X.toast(r); });
      const lead = D().FB[f].lead, sp = x.lord || Object.keys(S().H).find(n => S().H[n].f === f && S().H[n].at === id) || lead;
      return CARD.draw({ scene: 'village', cul: cul(id), title: '據點建設', seal: '令', sub: M.siteName(id) + '　據點 Lv' + x.lv + '・每回合 ' + (TK.RES.filter(r => inc[r]).map(r => TK.RN[r] + inc[r]).join(' ') || '無'), tabs: [['pb', '產出建物'], ['lv', '據點等級'], ['city', '升城']], tab: p.tab, onTab: k => { p.tab = k; }, main, rows, pick: pickR,
        spk: { n: sp, t: busy ? '工程還在進行，完工後再說。' : spk }, act, back: () => { U.V.pnl = p.back || null; } }); };
    const qName2 = q => !q ? '' : q.k === 'pb' ? '產出建物 Lv' + q.to : q.k === 'lv' ? '據點 Lv' + q.to : '升為分城';

    /* ---------- 城主（城內側欄 → 卷軸卡：城主、方針；任命、委任） ---------- */
    CARD.cul = cul;
    U.ext.v2citylord = function (p) { const id = p.id, x = S().X[id], f = pf(); if (!x || x.o !== f) { U.V.pnl = p.back || null; return; } const n = x.lord, hs = n ? TK.hs(n) : null, DN = { '': '不委任', 內政: '內政', 軍事: '軍事', 均衡: '均衡' }, here = Object.keys(S().H).filter(q => S().H[q].f === f && S().H[q].at === id && !S().H[q].cap).length;
      return CARD.draw({ scene: 'hall', cul: cul(id), title: '城主', seal: '令', sub: M.siteName(id) + (x.cap ? '　主城' : '　分城'), main: n || '未任命', mainCol: n ? NAVY : RED,
        rows: [['統率・政治', hs ? hs[0] + '・' + hs[3] : '—'], ['方針', x.cap ? '主城由主公直轄' : DN[x.dl || ''] + (n ? '　變更' : ''), NAVY, !x.cap && n ? () => { U.V.pnl = { k: 'v2deleg', id, back: p }; } : null], ['城內武將', here + ' 名', NAVY, () => { U.V.pnl = { k: 'heroes', at: id, back: p }; }], ['治安', String(Math.round(x.dev.sec)), x.dev.sec < 30 ? RED : NAVY], ['統治範圍', TK.inGov(id) ? '範圍內' : '範圍外（金收入大減）', TK.inGov(id) ? '#2e7d32' : RED]],
        spk: n ? { n, t: x.cap ? '主城諸事，聽候主公吩咐。' : x.dl ? '城中事務，屬下照方針打理。' : '請主公示下方針。' } : { n: D().FB[f].lead, t: '這座城還沒有城主。' },
        back: () => { U.V.pnl = p.back || null; }, act: [n ? '換城主' : '任命', () => { U.V.pnl = { k: 'v2lord', id, back: p }; }] }); };

    /* ---------- 出征（出發城 → 編成 → 配備 → 戰前軍議） ---------- */
    const keepOf = (x, mode) => mode === 'def' ? Math.max(x.city ? 10 : 5, Math.ceil(TK.teams(x.tr) * 0.3)) : (x.city ? 10 : 5);
    function plan(p) { const S0 = S(), f = pf(), x = S0.X[p.from], keep = keepOf(x, p.mode), pool = Object.assign({}, x.tr); let cut = keep;
      for (const k of Object.keys(pool).sort((a, b) => pool[a] - pool[b])) { const v = Math.min(pool[k], cut); pool[k] -= v; cut -= v; if (!cut) break; }   /* 留守先扣少的兵種，主力留給出陣 */
      const hs = TK.freeHeroes(f).filter(n => S0.H[n].at === p.from && !S0.H[n].learn && !(S0.H[n].away > S0.t)).sort((a, b) => TK.hs(b)[0] - TK.hs(a)[0]).slice(0, p.tgt ? TK.maxGen(p.tgt) : D().N.mil.maxGen.city), u = [];
      for (const n of hs) { const k = Object.keys(pool).sort((a, b) => pool[b] - pool[a])[0]; if (!k || !pool[k]) break; const c2 = Math.min(TK.leadTeams(n), pool[k]); u.push({ n, k, c: c2 }); pool[k] -= c2; }
      return { u, keep, hs, have: TK.teams(x.tr) }; }
    U.ext.v2march = function (p) { const S0 = S(), f = pf(), amb = !!p.reg && !p.tgt, tgt = p.tgt, tx = amb ? { o: null, tr: {} } : S0.X[tgt]; if (!amb && !tx) { U.V.pnl = null; return; }   /* r3.826：p.reg＝埋伏（選區，不選城） */ p.step = p.step || 'from'; p.mode = p.mode || 'def'; if (p.step !== 'from' && (!p.from || !S0.X[p.from] || S0.X[p.from].o !== f)) { p.from = null; p.step = 'from'; p.u = null; }   /* 出發城不見了（失守等）→ 回到選出發城 */
      const r1 = amb ? p.reg : D().S[tgt].r, C0 = TK.sitesOf(f).map(id => { const pa = TK.path(D().S[id].r, r1); return pa ? { id, pa, eta: Math.max(1, TK.eta({ f, path: pa, i: 0 })), spare: Math.max(0, TK.teams(S0.X[id].tr) - keepOf(S0.X[id], 'atk')), gen: TK.freeHeroes(f).filter(n => S0.H[n].at === id).length } : null; }).filter(q => q && q.gen > 0 && q.spare > 0);
      p.sort = p.sort || 'eta'; C0.sort((a, b) => p.sort === 'eta' ? a.eta - b.eta || b.spare - a.spare : p.sort === 'tr' ? b.spare - a.spare : (TK.BAT.engPrev(b.id).length - TK.BAT.engPrev(a.id).length) || a.eta - b.eta);
      const back = () => { const pr = { from: null, form: 'from', edit: 'form', eq: 'form', conf: amb ? 'form' : 'eq' }[p.step]; if (pr) p.step = pr; else U.V.pnl = p.back || null; }, tn = amb ? D().R[p.reg].n + '（埋伏）' : M.siteName(tgt), tc = amb ? cul((D().RS[p.reg] || [])[0]) : cul(tgt);
      if (p.step === 'from') { if (!C0.length) return CARD.draw({ scene: 'march', cul: tc, title: '出發城', seal: '令', sub: tn, main: '沒有可出陣的據點', mainCol: RED, rows: [['武將', '至少 1 名'], ['駐軍', '多於留守']], back, spk: { n: D().FB[pf()].lead, t: '兵將不足，先整備再說。' } });
        p.fi = Math.max(0, Math.min(p.fi || 0, C0.length - 1)); const q = C0[p.fi], eg = TK.BAT.engPrev(q.id);
        return CARD.draw({ scene: 'march', cul: cul(q.id), title: '出發城', seal: '令', sub: '目標　' + tn, tabs: [['eta', '抵達'], ['tr', '可派兵'], ['eng', '工坊']], tab: p.sort, onTab: k => { p.sort = k; p.fi = 0; },
          main: M.siteName(q.id),
          rows: [...(C0.length > 1 ? [['出發城', M.siteName(q.id), NAVY, pkTap(p, 's')]] : []), ['抵達', q.eta + ' 回合後'], ['可派兵', q.spare + ' 隊'], ['可用武將', q.gen + ' 名'], ['可帶器械', tx.o ? (eg.join('、') || '無（沒有工坊）') : '—']], note: '依「' + { eta: '抵達', tr: '可派兵', eng: '工坊' }[p.sort] + '」排序',
          pick: sitePk(p, '選擇出發城', C0.map(e => e.id), q.id, [{ t: '抵達', w: 56 }, { t: '可派', w: 50 }, { t: '武將', w: 46 }], id => { const e = C0.find(z => z.id === id); return [e.eta + '回合', String(e.spare), String(e.gen)]; }, id => { p.fi = C0.findIndex(e => e.id === id); }),
          back, spk: { n: spkOf(q.id), t: eg.length && tx.o ? '若從此城出兵，便能帶上' + eg[0] + '。' : '從這裡出兵，' + q.eta + ' 回合可到。' }, act: ['選定此城', () => { if (p.from !== q.id) p.u = null; p.from = q.id; p.step = 'form'; }] }); }
      const P0 = plan(p); if (p.mode === 'man' && !p.u) p.u = P0.u.map(q => Object.assign({}, q)); const u = p.mode === 'man' ? p.u : P0.u, tr = TK.unitsTr(u), n = TK.teams(tr), sd = amb ? null : TK.siteSide(tgt), me0 = { f, tr, H: u.map(q => q.n) }, my = amb ? 1 : TK.power(me0, sd), dp = amb ? 0 : TK.power(sd, me0), rt = dp ? my / dp : 9;
      const fx = S0.X[p.from], freeAt = () => TK.freeHeroes(f).filter(q => S0.H[q].at === p.from && !S0.H[q].learn && !(S0.H[q].away > S0.t)).sort((a, b) => TK.hs(b)[0] - TK.hs(a)[0]), mg = amb ? D().N.mil.maxGen.city : TK.maxGen(tgt);
      const usedK = (k, ex) => u.filter((q, i) => q.k === k && i !== ex).reduce((a, q) => a + q.c, 0), leftK = (k, ex) => Math.max(0, (fx.tr[k] || 0) - usedK(k, ex));   /* 城裡這種兵還剩多少（扣掉其他武將已帶的） */
      if (p.step === 'form') { const man = p.mode === 'man', rows = [['留守', (P0.have - n) + ' 隊', P0.have - n < keepOf(fx, 'atk') ? RED : NAVY], amb ? ['任務', '在這一區埋伏來犯敵軍', NAVY] : ['對守軍', rt >= 9 ? '空城' : rt.toFixed(2) + ' 倍', rt >= 1.2 ? NAVY : RED]];
        let grid = null; if (man) { grid = u.map((q, i) => ({ t: q.n, v: TK.ttName(q.k) + q.c, f: () => { p.ei = i; p.step = 'edit'; } }));
          const fr = freeAt().filter(q => !u.some(e => e.n === q)); if (u.length < mg && fr.length) grid.push({ t: '＋ 武將', v: '還可 ' + (mg - u.length), col: NAVY, vcol: SUB, f: () => { const k = Object.keys(fx.tr).filter(k2 => leftK(k2) > 0).sort((a, b) => leftK(b) - leftK(a))[0] || Object.keys(fx.tr)[0]; u.push({ n: fr[0], k, c: Math.min(TK.leadTeams(fr[0]), leftK(k)) }); p.ei = u.length - 1; p.step = 'edit'; } }); }
        else rows.unshift(['城內原有', P0.have + ' 隊']), rows.push(['武將', u.map(q => q.n + ' ' + TK.ttName(q.k) + q.c).join('、') || '沒有可出陣的武將']);
        { const wr = wpRow(p, u); if (wr) rows.push(wr); }
        return CARD.draw({ pick: wpPick(p, u), scene: 'council', cul: cul(p.from), title: '出征編成', seal: '令', sub: M.siteName(p.from) + '　→　' + tn, tabs: [['def', '守城優先'], ['atk', '攻城優先'], ['man', '手動']], tab: p.mode, onTab: k => { p.mode = k; if (k === 'man' && !p.u) p.u = P0.u.map(q => Object.assign({}, q)); },
          main: '出陣 ' + n + ' 隊', rows, grid, note: man && u.length <= 2 ? '點武將可換人、換兵種、改隊數' : '', back, spk: { n: u[0] ? u[0].n : spkOf(p.from), t: rt < 1 ? '兵力不足，硬攻只怕吃虧。' : '請確認守將與行軍糧秣。' }, act: [amb ? '下一步' : '查看配備', () => { p.step = amb ? 'conf' : 'eq'; }, { off: !n, why: '沒有可出陣的兵' }] }); }
      if (p.step === 'edit') { const q = u[p.ei]; if (!q) { p.step = 'form'; return; } const lead = TK.leadTeams(q.n), mx = Math.min(lead, leftK(q.k, p.ei)), ks = Object.keys(fx.tr).filter(k => (fx.tr[k] || 0) > 0);
        q.c = Math.max(0, Math.min(q.c, mx)); const others = freeAt().filter(e => e === q.n || !u.some(o2 => o2.n === e));
        return CARD.draw({ scene: 'council', cul: cul(p.from), title: '調整隊將', seal: '令', sub: q.n + '　統率 ' + TK.hs(q.n)[0] + '・帶兵上限 ' + lead + ' 隊',
          main: TK.ttName(q.k) + '　' + q.c + ' 隊', adj: [() => { q.c = Math.max(0, q.c - 1); }, () => { q.c = Math.min(mx, q.c + 1); }, q.c <= 0, q.c >= mx],
          rows: [['城內' + TK.ttName(q.k), '還剩 ' + (leftK(q.k, p.ei) - q.c) + ' 隊'], ['隊將', others.length > 1 ? q.n : '沒有其他人選', others.length > 1 ? NAVY : SUB, others.length > 1 ? pkTap(p, 'h') : null],
            ['帶滿', mx + ' 隊', NAVY, () => { q.c = mx; }], ['移出編成', '', RED, () => { u.splice(p.ei, 1); p.step = 'form'; }, RED]],
          pick: heroPk(p, '選擇隊將', others, q.n, [{ t: '統率', w: 50 }, { t: '帶兵', w: 56 }], n => [String(TK.hs(n)[0]), TK.leadTeams(n) + '隊'], n => { q.n = n; }),
          tabs2: ks.map(k => [k, TK.ttName(k)]), tab2: q.k, onTab2: k => { q.k = k; q.c = Math.min(TK.leadTeams(q.n), leftK(k, p.ei)); },
          back: () => { p.step = 'form'; }, spk: { n: q.n, t: q.c >= lead ? '帶滿了，再多就管不動。' : '屬下願領' + TK.ttName(q.k) + q.c + '隊出陣。' }, act: ['完成', () => { if (!q.c) u.splice(p.ei, 1); p.step = 'form'; }] }); }
      if (p.step === 'eq') { const eg = tx.o ? TK.BAT.engPrev(p.from) : [], E = (D().N.mil.siege || {}).eng || {}, ek = Object.keys(E).filter(k => eg.includes(E[k].n));
        return CARD.draw({ scene: 'workshop', cul: cul(p.from), title: '攻城器械', seal: '印', sub: M.siteName(p.from), main: eg.length ? '工坊　自動配備' : '這一戰不帶器械', mainCol: eg.length ? NAVY : SUB,
          rows: (ek.length ? ek.map(k => [E[k].n, X.fit(E[k].d || '攻城用', 160, 14)]) : [['原因', tx.o ? '出發城沒有工坊' : '目標沒有城牆']]).concat([['出發前', '再次確認']]),
          back, spk: { n: spkOf(p.from), t: eg.length ? '本軍將攜' + eg.join('、') + '出陣。' : '沒有器械，只能靠兵力硬攻。' }, act: ['下一步', () => { p.step = 'conf'; }] }); }
      /* 戰前軍議 */ { const pa = TK.path(D().S[p.from].r, r1), eta = Math.max(1, TK.eta({ f, path: pa, i: 0 })), food = TK.marchCost(tr), rv = !amb && TK.REIN ? TK.REIN.expect(f, tgt) : 0, fs = S0.F[f], WI = (D().N.warItem || {}).list || {}; if (p.wi === undefined) p.wi = (fs.wiLast || []).filter(k => (fs.wi || {})[k] > 0); const hasWi = Object.keys(fs.wi || {}).some(k => fs.wi[k] > 0);   /* r3.826：戰前道具 */
        return CARD.draw({ scene: 'council', cul: cul(p.from), title: '戰前軍議', seal: '令', sub: M.siteName(p.from) + '　→　' + tn, main: '出陣 ' + n + ' 隊・' + eta + ' 回合後抵達',
          rows: [['兵糧', (food ? '−' + food : '0') + '（剩 ' + Math.floor(fs.res.food - food) + '）', fs.res.food >= food ? NAVY : RED], ['出征糧', '離開領地後可撐 ' + TK.ration(f, fx) + ' 回合'], ...(fx.city ? [['備戰', TK.prepRdy(fx) ? '完成　攻擊 +10%' : TK.prepOn(fx) ? '準備中　剩 ' + (fx.prep.r - S0.t) + ' 回合' : '不備戰，直接出陣', TK.prepRdy(fx) ? '#2e7d32' : NAVY, TK.prepRdy(fx) || TK.prepOn(fx) ? null : () => { U.V.pnl = { k: 'confirm', t: '先備戰再出陣？', sub: '準備 6 回合，這座城暫停開發；之後 12 回合內出陣攻擊 +10%、多帶 2 回合糧', yes: '備戰', f: () => { if (X.res(TK.prep(f, p.from))) X.toast(M.siteName(p.from) + ' 開始備戰'); U.V.pnl = p; }, back: p }; }]] : []), amb ? ['埋伏', D().R[p.reg].n + '・等敵軍經過'] : ['戰力比', rt >= 9 ? '空城' : rt.toFixed(2) + ' 倍', rt >= 1.2 ? NAVY : RED], ['附近可援', rv ? '最多 ' + rv + ' 隊' : '無'], ['道具', p.wi.length ? p.wi.map(k => WI[k].n).join('、') : hasWi ? '不帶（點選）' : '沒有道具', p.wi.length ? '#2e7d32' : SUB, hasWi ? () => { U.V.pnl = { k: 'v2wisel', back: p }; } : null]],
          back, spk: { n: u[0] ? u[0].n : spkOf(p.from), t: rt >= 1.2 ? '萬事俱備，只待主公一聲令下。' : '敵眾我寡，主公三思。' },
          act: ['出陣', () => { const u9 = u.map(q => Object.assign({ n: q.n, k: q.k, c: q.c }, wpOf(q.n) ? { w: wpOf(q.n) } : {})), r = amb ? TK.march(f, p.from, null, u9, 'amb', p.reg) : TK.march(f, p.from, tgt, u9, 'atk'); if (r && typeof r === 'object') { if (p.wi && p.wi.length) { r.wi = p.wi.slice(); fs.wiLast = p.wi.slice(); } X.toast((amb ? '部隊出發埋伏：' : '出陣：') + n + ' 隊，' + eta + ' 回合後抵達'); U.V.pnl = null; } else X.toast(String(r)); }, { off: !n || fs.res.food < food || !fs.cmd, why: !n ? '沒有兵' : fs.res.food < food ? '兵糧不足' : '命令不足' }] }); } };

    /* ---------- 戰前道具（C 版型：帶進合戰，最多 2 種） ---------- */
    U.ext.v2wisel = function (p) { const fs = S().F[pf()], WI = (D().N.warItem || {}).list || {}, ks = Object.keys(WI), m = p.back || {}, mx = ((D().N.warItem || {}).max || 2) + (TK.ZONE && TK.ZONE.ffn(pf(), 'enhance') ? 1 : 0); m.wi = m.wi || []; if (!ks.includes(p.sel)) p.sel = ks.find(k => (fs.wi || {})[k] > 0) || ks[0];
      const k = p.sel, d = WI[k], n = (fs.wi || {})[k] || 0, on = m.wi.includes(k);
      const rows = ks.map(q => { const c = (fs.wi || {})[q] || 0; return { id: q, n: WI[q].n, sub: X.fit(WI[q].d || '', 150, 11), ict: '需', icc: '#8a5a12', v: [[String(c), c ? NAVY : SUB], m.wi.includes(q) ? ['帶', '#2e7d32'] : ['', SUB]] }; });
      CARD.split({ scene: 'council', cul: 'jp', title: '戰前道具', seal: '令', sub: '最多帶 ' + mx + ' 種', stats: [['已選', m.wi.length + '／' + mx]], head: '道具', cols: [{ t: '持有', w: 56 }, { t: '', w: 50 }], rows, sel: k, onSel: q => { p.sel = q; }, det: p.det, onDet: v => { p.det = v; },
        detail: d ? (x2, y, w, h) => { G.txt(d.n, x2, y + 14, 18, INK, 'left', G.FONT_S, 900); const c = ctx(); c.font = `800 ${14 * G.FS()}px ${G.FONT_S}`; CARD.lines(d.d || '', w).slice(0, 3).forEach((s2, i) => G.txt(s2, x2, y + 46 + i * 21, 14, NAVY, 'left', G.FONT_S, 800)); CARD.kv(x2, y + h - 54, w, [['持有', n + ' 個'], ['用了才扣', '沒用到不扣']], 26); } : null,
        hint: m.wi.length ? '帶：' + m.wi.map(q => WI[q].n).join('、') : '不帶道具', backT: '完成', back: () => { U.V.pnl = p.back || null; },
        act: d ? [on ? '不帶' : '帶', () => { if (on) m.wi = m.wi.filter(q => q !== k); else if (m.wi.length < mx) m.wi.push(k); else X.toast('最多帶 ' + mx + ' 種'); }, { off: !n && !on, why: '沒有這個道具（貿易「軍需」可以買）' }] : null }); };

    /* ---------- 調兵（33_30）：數量＋兵種分頁；原城 → 目的城、糧耗前後 ---------- */
    U.ext.v2xfer = function (p) { const S0 = S(), f = pf(), id = p.id, x = S0.X[id]; if (!x || x.o !== f) { U.V.pnl = p.back || null; return; } p.tr = p.tr || {};
      const r0 = D().S[id].r, T = TK.sitesOf(f).filter(q => q !== id && (D().S[q].r === r0 || D().R[r0].adj.includes(D().S[q].r))); if (!T.includes(p.to)) p.to = T[0] || null;
      const ks = TK.TT.filter(k => (x.tr[k] || 0) > 0); if (!ks.includes(p.uk)) p.uk = ks[0]; const back = () => { U.V.pnl = p.back || null; }, base = { scene: 'march', cul: cul(id), title: '調兵', seal: '令', sub: M.siteName(id) + (p.to ? '　→　' + M.siteName(p.to) : ''), back };
      if (!T.length || !ks.length) return CARD.draw(Object.assign(base, { main: !T.length ? '附近沒有己方據點' : '城內沒有兵', mainCol: RED, rows: [['條件', '同區或相鄰區']], spk: { n: spkOf(id), t: !T.length ? '附近沒有自家的城，兵調不出去。' : '城裡已經沒有兵可以調了。' } }));
      const k = p.uk, have = x.tr[k] || 0, cur = p.tr[k] || 0, set = v => { p.tr[k] = Math.max(0, Math.min(have, v)); if (!p.tr[k]) delete p.tr[k]; }, y2 = S0.X[p.to], n = TK.teams(p.tr);
      const a0 = TK.teams(x.tr), b0 = TK.teams(y2.tr), cap = TK.garCap(y2), u0 = TK.upkeepOf(f); let u1 = u0; if (n) { const t0 = Object.assign({}, x.tr), t1 = Object.assign({}, y2.tr); for (const q in p.tr) { x.tr[q] -= p.tr[q]; y2.tr[q] = (y2.tr[q] || 0) + p.tr[q]; } u1 = TK.upkeepOf(f); x.tr = t0; y2.tr = t1; }
      const over = Math.max(0, b0 + n - cap);
      CARD.draw(Object.assign(base, { adj: [() => set(cur - 1), () => set(cur + 1), cur <= 0, cur >= have], main: TK.ttName(k) + '　' + cur + '／' + have + ' 隊',
        pick: sitePk(p, '選擇目的地', T, p.to, [{ t: '駐軍', w: 50 }, { t: '上限', w: 50 }], q => [String(TK.teams(S0.X[q].tr)), String(TK.garCap(S0.X[q]))], q => { p.to = q; }),
        rows: [['目的地', M.siteName(p.to), NAVY, T.length > 1 ? pkTap(p, 's') : null], ['原城', a0 + ' → ' + (a0 - n) + ' 隊'], ['目的地駐軍', (b0) + ' → ' + (b0 + n) + '／' + cap, over ? RED : NAVY], ['每回合糧耗', Math.round(u0) + ' → ' + Math.round(u1), u1 > u0 ? RED : NAVY]],
        grid: null, note: '本次共調 ' + n + ' 隊' + (over ? '・超額 ' + over : ''), tabs2: ks.map(q => [q, TK.ttName(q)]), tab2: k, onTab2: q => { p.uk = q; },
        spk: { n: spkOf(id), t: !n ? '要調哪一種兵、調幾隊？' : over ? M.siteName(p.to) + '住不下這麼多兵。' : '調去' + M.siteName(p.to) + '，路上不會耽擱。' },
        act: ['確認調兵', () => { const r = TK.transfer(f, id, p.to, p.tr); if (r === true || (r && typeof r === 'object')) { X.toast('已調動 ' + n + ' 隊到 ' + M.siteName(p.to)); p.tr = {}; } else X.toast(r); }, { off: !n, why: '先選兵種和隊數' }] })); };

    /* ---------- 調任（16_T）：只選人，不帶兵 ---------- */
    U.ext.v2hmove = function (p) { const S0 = S(), f = pf(), n = p.n, hd = H(n); if (!hd || hd.f !== f) { U.V.pnl = p.back || null; return; }
      const L = TK.sitesOf(f).filter(id => id !== hd.at).map(id => ({ id, t: TK.moveEta(hd.at, id) })).filter(q => q.t > 0).sort((a, b) => a.t - b.t || (S0.X[b.id].city ? 1 : 0) - (S0.X[a.id].city ? 1 : 0));
      if (!L.some(q => q.id === p.to)) p.to = L[0] ? L[0].id : null; const back = () => { U.V.pnl = p.back || null; };
      const gc = id => Object.keys(S0.H).filter(e => S0.H[e].f === f && S0.H[e].at === id && !S0.H[e].cap).length, lordOf = Object.keys(S0.X).find(id => S0.X[id].lord === n), q = L.find(e => e.id === p.to);
      if (!q) return CARD.draw({ scene: 'march', cul: cul(hd.at), title: '調任', seal: '令', sub: n, main: '沒有可去的據點', mainCol: RED, rows: [], back, spk: { n, t: '屬下就留在這裡吧。' } });
      const why = hd.mv ? '調任途中' : hd.arm ? '出征中' : hd.cap ? '被俘中' : !S0.F[f].cmd ? '命令不足' : '';
      CARD.draw({ scene: 'march', cul: cul(p.to), title: '調任', seal: '令', sub: n + '　統率 ' + TK.hs(n)[0] + '・政治 ' + TK.hs(n)[3],
        main: M.siteName(hd.at) + ' → ' + M.siteName(p.to), rows: [...(L.length > 1 ? [['目的地', M.siteName(p.to), NAVY, pkTap(p, 's')]] : []), ['行程', q.t + ' 回合（不帶兵）'], ['原城武將', gc(hd.at) + ' → ' + (gc(hd.at) - 1) + ' 名', gc(hd.at) - 1 ? NAVY : RED], ['目的地武將', gc(p.to) + ' → ' + (gc(p.to) + 1) + ' 名'], ['城主', lordOf ? M.siteName(lordOf) + ' 將空缺' : '—', lordOf ? RED : NAVY]],
        pick: sitePk(p, '選擇目的地', L.map(e => e.id), p.to, [{ t: '行程', w: 60 }, { t: '武將', w: 46 }], id => [L.find(e => e.id === id).t + '回合', String(gc(id))], id => { p.to = id; }),
        note: '依行程排序', back, spk: { n, t: lordOf ? '屬下一走，' + M.siteName(lordOf) + '就沒有城主了。' : '遵命，' + q.t + ' 回合後到' + M.siteName(p.to) + '報到。' },
        act: ['確認調任', () => { const r = TK.moveHero(f, n, p.to); if (r === true) { X.toast(n + ' 前往 ' + M.siteName(p.to) + '，' + q.t + ' 回合後到任'); U.V.pnl = p.back || null; } else X.toast(r); }, { off: !!why, why }] }); };

    /* ---------- 探索、試煉（45_42）：選將帶兵（每將一種兵、按隊，最多 3 將 5 隊）→ 兵糧袋 → 出發 ---------- */
    U.ext.v2exp = function (p) { const EX = TK.EXP, S0 = S(), f = pf(), id = p.id, trial = p.m === 'trial', rb = EX.rb ? EX.rb(id) : null; if (!S0.X[id]) { U.V.pnl = p.back || null; return; }
      if (!p.init) { p.init = 1; p.lv = p.lv || Math.min(5, EX.trialLv(id) + 1); p.src = p.src && S0.X[p.src] && S0.X[p.src].o === f ? p.src : EX.srcOf(id); p.bag = 1; p.step = 'form'; p.u = []; const fr = TK.freeHeroes(f).filter(q => !S0.H[q].learn); const src = S0.X[p.src], pool = Object.assign({}, src.tr);
        for (const q of fr.slice(0, 1)) { const k = Object.keys(pool).sort((a, b) => pool[b] - pool[a])[0]; p.u.push({ n: q, k: k || 'yari', c: k ? Math.min(5, pool[k]) : 0 }); } }
      const src = S0.X[p.src], back = () => { if (p.step === 'edit') p.step = 'form'; else if (p.step === 'conf') p.step = 'form'; else U.V.pnl = p.back || null; }, tot = p.u.reduce((a, q) => a + q.c, 0);
      const title = trial ? '試煉' : rb ? (rb.k === 'yokai' ? '討伐妖怪巢穴' : '討伐賊寨') : '探索', sub = M.siteName(id) + (trial ? '　Lv' + p.lv : ''), n = EX.waves(id, p.m), kk = EX.kOf(id, p.m, p.lv), st = Math.max(1, Math.min(5, Math.round((kk - 0.6) / 0.35)));
      const base = { scene: 'shrine', cul: cul(id), title, seal: '令', sub, back }, spk0 = p.u[0] ? p.u[0].n : spkOf(p.src);
      if (p.step === 'edit') { const q = p.u[p.ei]; if (!q) { p.step = 'form'; return; } const left = k => (src.tr[k] || 0) - p.u.filter(e => e !== q && e.k === k).reduce((a, e) => a + e.c, 0), cap = Math.min(left(q.k), q.c + 5 - tot);
        const ks = TK.TT.filter(k => left(k) > 0 || k === q.k), others = TK.freeHeroes(f).filter(h => !p.u.some(e => e.n === h) && !S0.H[h].learn);
        return CARD.draw(Object.assign(base, { title: '調整隊將', sub: q.n + '　統率 ' + TK.hs(q.n)[0], adj: [() => { q.c = Math.max(0, q.c - 1); }, () => { q.c = Math.min(cap, q.c + 1); }, q.c <= 0, q.c >= cap], main: TK.ttName(q.k) + '　' + q.c + ' 隊',
          rows: [['出發城' + TK.ttName(q.k), '還剩 ' + Math.max(0, left(q.k) - q.c) + ' 隊'], ['隊將', others[0] ? q.n : '沒有其他人選', others[0] ? NAVY : SUB, others[0] ? pkTap(p, 'h') : null], ['移出編成', '', RED, () => { p.u.splice(p.ei, 1); p.step = 'form'; }, RED]],
          pick: heroPk(p, '選擇隊將', [q.n].concat(others).sort((a, b) => TK.hs(b)[0] - TK.hs(a)[0]), q.n, [{ t: '統率', w: 50 }, { t: '武力', w: 50 }], n => [String(TK.hs(n)[0]), String(TK.hs(n)[1])], n => { q.n = n; }),
          tabs2: ks.map(k => [k, TK.ttName(k)]), tab2: q.k, onTab2: k => { q.k = k; q.c = Math.min(q.c, left(k)); }, spk: { n: q.n, t: tot >= 5 ? '探索最多帶 5 隊，人少才走得快。' : '屬下願領' + TK.ttName(q.k) + q.c + '隊同行。' }, act: ['完成', () => { p.step = 'form'; }] })); }
      const ok = EX.can(id, p.m), food = p.bag * 300, why = ok !== true ? ok : !p.u.length ? '要選武將' : (S0.F[f].res.food || 0) < food ? '糧不足' : !S0.F[f].cmd ? '命令不足' : null;
      if (p.step === 'conf') return CARD.draw(Object.assign(base, { title: '出發確認', adj: [() => { p.bag = Math.max(0, p.bag - 1); }, () => { p.bag = Math.min(3, p.bag + 1); }, p.bag <= 0, p.bag >= 3], main: '兵糧袋 ' + p.bag + ' 袋（' + food + '）',
        rows: [['敵勢', EX.foeTxt(p.m, n) + '　' + '★'.repeat(st) + '☆'.repeat(5 - st), st >= 4 ? RED : NAVY], ['隊伍', p.u.length + ' 將・' + tot + ' 隊'], ['出發城', M.siteName(p.src) + '（駐軍 ' + TK.teams(src.tr) + '）'], ['兵糧', S0.F[f].res.food + ' → ' + (S0.F[f].res.food - food), S0.F[f].res.food >= food ? NAVY : RED]],
        note: '兵糧袋：戰中補兵、回血用', spk: { n: spk0, t: why ? why + '，還不能出發。' : st >= 4 ? '這一趟凶險，主公要多帶兵糧。' : '準備好了，隨時可以出發。' },
        act: ['出發', () => { if (why) { X.toast(why); return; } goU(p); }, { off: !!why, why }] }));
      const grid = p.u.map((q, i) => ({ t: (i ? '' : '★') + q.n, v: TK.ttName(q.k) + ' ' + q.c, col: i ? INK : '#8a5a12', f: () => { p.ei = i; p.step = 'edit'; } })); if (p.u.length < 3) grid.push({ t: '＋ 武將', v: '', col: SUB, f: () => { const h = TK.freeHeroes(f).find(q => !p.u.some(e => e.n === q) && !S0.H[q].learn); if (h) { const k = TK.TT.find(k => (src.tr[k] || 0) - p.u.filter(e => e.k === k).reduce((a, e) => a + e.c, 0) > 0) || 'yari'; p.u.push({ n: h, k, c: 0 }); p.ei = p.u.length - 1; p.step = 'edit'; } else X.toast('沒有空閒的武將'); } });
      CARD.draw(Object.assign(base, { tabs: trial ? [1, 2, 3, 4, 5].map(i => [i, 'Lv' + i]) : null, tab: p.lv, onTab: i => { if (i > EX.trialLv(id) + 1) X.toast('要先通過 Lv' + (i - 1)); else p.lv = i; }, main: '出陣 ' + p.u.length + ' 將・' + tot + '／5 隊',
        rows: [['敵勢', EX.foeTxt(p.m, n) + '　' + '★'.repeat(st) + '☆'.repeat(5 - st), st >= 4 ? RED : NAVY], trial ? ['通過紀錄', EX.trialLv(id) ? 'Lv' + EX.trialLv(id) : '尚未通過'] : ['妖氣', String(EX.yq(id))]].concat(wpRow(p, p.u) ? [wpRow(p, p.u)] : []), pick: wpPick(p, p.u),
        grid, note: '★帶隊　點武將可換人、換兵種、改隊數', spk: { n: spk0, t: ok !== true ? ok : p.m === 'trial' ? '前方' + n + '波敵勢，屬下打頭陣。' : '那一帶約有 ' + EX.foeTxt(p.m, n) + '敵人，屬下打頭陣。' }, act: ['下一步', () => { p.step = 'conf'; }, { off: !p.u.length || ok !== true, why: ok !== true ? ok : '要選武將' }] })); };
    /* 出發：照編成從出發城抽兵（每將一種兵），之後同 422 EX.go */
    function goU(p) { const s = S(), f = pf(), src = s.X[p.src], tr = {}; for (const q of p.u) { const c = Math.min(q.c, src.tr[q.k] || 0); q.c = c; if (c > 0) { tr[q.k] = (tr[q.k] || 0) + c; src.tr[q.k] -= c; } } TK.addTr(src.tr, {});
      s.F[f].cmd--; s.F[f].res.food -= p.bag * 300; const H0 = p.u.map(q => q.n); H0.forEach(h => { s.H[h].arm = 'exp'; });
      const bp = { k: 'exp', m: p.m || 'exp', id: p.id, H: H0, u: p.u.map(q => Object.assign({ n: q.n, k: q.k, c: q.c }, wpOf(q.n) ? { w: wpOf(q.n) } : {})), tr, src: p.src, bag: p.bag, lv: p.lv, a: 1 };
      if (TK.LIVE && TK.LIVE.fromExp) { TK.UI.V.pnl = null; TK.LIVE.fromExp(bp, (ev, r) => { if (TK.WAR) TK.WAR.live(ev, r); }); return; }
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
        if (!L.some(q => q.id === p.src)) { p.src = L[0].id; p.n = null; } const q = L.find(e => e.id === p.src); if (p.n == null) p.n = Math.min(q.spare, Math.max(1, Math.ceil(al.n * 1.1) - have)); p.n = Math.max(1, Math.min(q.spare, p.n));
        const after = have + p.n, rt = al.n ? after / al.n : 9;
        return CARD.draw(Object.assign(base, { adj: [() => { p.n--; }, () => { p.n++; }, p.n <= 1, p.n >= q.spare], main: '派 ' + p.n + ' 隊支援',
          rows: [['敵軍', ena, RED], ['來源', M.siteName(q.id) + '（可派 ' + q.spare + '）', NAVY, L.length > 1 ? pkTap(p, 's') : null], ['合流後', have + ' → ' + after + ' 隊'], ['對敵', rt.toFixed(2) + ' 倍', rt >= 1 ? NAVY : RED]],
          pick: sitePk(p, '選擇支援來源', L.map(e => e.id), q.id, [{ t: '可派', w: 60 }], id => [L.find(e => e.id === id).spare + '隊'], id => { p.src = id; p.n = null; }),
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
        rows: [['忠誠', hd.loy + ' → ' + (hd.loy + real), real ? '#2e7d32' : NAVY], ['原可增加', '+' + gain], ['實際增加', '+' + real + (real < gain ? '（上限 ' + cap + '）' : ''), real < gain ? RED : NAVY], ['金', Math.floor(fs.res.gold) + ' → ' + Math.floor(fs.res.gold - g), fs.res.gold >= g ? NAVY : RED], ['名物', '持有 ' + (hd.it || []).length + '・倉庫 ' + (fs.items || []).length + ' 件', NAVY, () => { U.V.pnl = { k: 'v2items', n, back: p }; }]],
        spk: { n, t: why === '忠誠已滿' ? '主公厚愛，屬下已無二心。' : hd.loy < 60 ? '……屬下會記得這份恩情。' : '謝主公賞賜！' },
        act: ['賞賜', () => { const r = TK.reward(f, n, k); if (r === true || (r && typeof r === 'object')) { if (!(TK.CL && TK.CL.scene && TK.CL.scene({ f, L: D().FB[f].lead === n ? '' : D().FB[f].lead, R: n, k: H(n).loy >= 60 ? 'rew_hi' : 'rew_lo', after: q => { q.res = ['忠誠 ' + H(n).loy]; } }))) X.toast(n + ' 忠誠 ' + H(n).loy); } else X.toast(r); }, { off: !!why, why }] }); };

    /* ======================================================================
       C 版型：清單＋詳情（Tenka_Lists）——深藍頂列、左清單卷軸、右大圖＋詳情卷軸、深藍底列
       o = { title, seal, sub, stats:[[k,v]], tabs, tab, onTab, cols:[{t,w,sort}], sortK, onSort, rows:[{id,n,sub,ic,ict,nc,v:[...],mark}], sel, onSel,
             right:(x,y,w,h)=>{} 右上大圖, rtitle, tag 直書名牌, detail:(x,y,w,h)=>{} 詳情內容, hint, hintIc, sec:[label,fn,opt], act:[label,fn,opt], back, foot }
       窄畫面（邏輯寬 < 700）：清單 → 詳情兩層（o.det 切換） */
    const NAVY2 = '#1F2F5A', GOLD = '#C9A45C';
    function lacq(x, y, w, h, r, top, key) { if (key && U2.draw(key, x, y, w, h)) return; const c = ctx(), g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#24356a'); g.addColorStop(1, '#141f40'); c.fillStyle = g; G.rr(x, y, w, h, r); c.fill(); c.strokeStyle = GOLD; c.lineWidth = 1.2; c.beginPath(); if (top) { c.moveTo(x, y + 0.5); c.lineTo(x + w, y + 0.5); } else { c.moveTo(x, y + h - 0.5); c.lineTo(x + w, y + h - 0.5); } c.stroke(); }
    CARD.paper = (x, y, w, h, det) => frameP(x, y, w, h, det);   /* 合戰的勝敗卡、暫停面板用 */
    CARD.btn = function (x, y, w, h, t, f, o) { o = o || {}; const c = ctx(), off = !!o.off, pr = !off && U.V.press && U.V.press.x >= x && U.V.press.x <= x + w && U.V.press.y >= y && U.V.press.y <= y + h, k2 = o.main ? (off ? 'u2_btn_main_off' : pr ? 'u2_btn_main_p' : 'u2_btn_main_n') : (off ? 'u2_btn_sub_off' : pr ? 'u2_btn_sub_p' : 'u2_btn_sub_n');   /* r3.826：按下圖 */
      if (U2.draw(k2, x, y, w, h)) {} else if (o.main) { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, off ? '#5a6075' : '#34497f'); g.addColorStop(1, off ? '#454a5c' : '#1a2850'); c.fillStyle = g; } else c.fillStyle = off ? '#cfc7b6' : '#f1e8d4';
      if (!U2.img(k2) || !U2.meta) { G.rr(x, y, w, h, h / 2); c.fill(); c.strokeStyle = off ? '#8a8270' : GOLD; c.lineWidth = 1.6; G.rr(x + 1, y + 1, w - 2, h - 2, h / 2 - 1); c.stroke(); }
      const tc = o.main ? (off ? '#c8ccd8' : '#f6ecd6') : (off ? '#8a8270' : INK), fz = o.fs || 15; if (o.icon && U2.img(o.icon)) { c.font = `900 ${fz * G.FS()}px ${G.FONT_S}`; const is = Math.min(h - 8, w < 80 ? 18 : 22), lt = X.fit(t, w - is - 7, fz), tw2 = c.measureText(lt).width, sx = x + (w - is - 3 - tw2) / 2; if (off) c.globalAlpha = 0.5; U2.draw(o.icon, sx, y + (h - is) / 2, is, is); c.globalAlpha = 1; G.txt(lt, sx + is + 3, y + h / 2 + 1, fz, tc, 'left', G.FONT_S, 900); }   /* r3.826：圖示＋字一起置中 */
      else G.txt(X.fit(t, w - (w < 52 ? 6 : 16), fz), x + w / 2, y + h / 2 + 1, fz, tc, 'center', G.FONT_S, 900);
      if (!o.noHit) X.push({ x, y, w, h, t, b: 1, wide: 1, f: () => { if (off) { if (o.why) X.toast(o.why); return; } f(); } }); };   /* 卡片底部成對按鈕：寬度是版型決定的 */
    CARD.rbtn = function (x, y, d, t, f, off, plus) { if (!U2.draw(off ? 'u2_btn_round_off' : plus ? 'u2_btn_plus' : 'u2_btn_minus', x, y, d, d)) { X.btn(x, y, d, d, t, f, { fs: 15, off }); return; } G.txt(t, x + d / 2, y + d / 2 + 1, 15, off ? '#8a8270' : plus ? '#f6ecd6' : INK, 'center', G.FONT_S, 900); X.push({ x, y, w: d, h: d, t, b: 1, f: () => { if (!off) f(); } }); };
    function frameP(x, y, w, h, det) { const c = ctx(); if (U2.draw(det ? 'u2_detail_frame' : 'u2_list_frame', x, y, w, h)) return; if (!K.washi(x, y, w, h)) X.box(x, y, w, h, '#efe6d2', '#854f0b'); c.strokeStyle = GOLD; c.lineWidth = 2;   /* 四角金色包角 */
      for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { c.beginPath(); c.moveTo(cx + sx * 4, cy + sy * 26); c.lineTo(cx + sx * 4, cy + sy * 4); c.lineTo(cx + sx * 26, cy + sy * 4); c.stroke(); c.fillStyle = GOLD; c.beginPath(); c.arc(cx + sx * 4, cy + sy * 4, 2.6, 0, 7); c.fill(); } }
    function inkTab(x, y, w, h, on) { const c = ctx(); if (!on) return; c.fillStyle = 'rgba(20,14,10,.9)'; c.beginPath(); c.moveTo(x + 6, y + 3); c.lineTo(x + w - 2, y + 1); c.lineTo(x + w - 10, y + h / 2); c.lineTo(x + w, y + h - 2); c.lineTo(x + 2, y + h - 3); c.lineTo(x + 8, y + h / 2); c.closePath(); c.fill(); }
    CARD.split = function (o) {  const c = ctx(), W = G.LW, Hh = G.LH, L = G.SAFE.l, R = G.SAFE.r, T = G.SAFE.t, B = G.SAFE.b, live = X.reg(); if (live) U.V.pnlBox = { x: 0, y: 0, w: W, h: Hh };
      const im = sceneImg(o.scene || 'hall', o.cul || 'jp'); c.fillStyle = '#1a120c'; c.fillRect(0, 0, W, Hh); if (im) { const k = Math.max(W / 2048, Hh / 960); c.drawImage(im, W - 2048 * k, (Hh - 960 * k) / 2, 2048 * k, 960 * k); }
      X.push({ x: 0, y: 0, w: W, h: Hh, t: '_bg', f: () => {} });
      /* 頂列 */ const th = 40 + T; lacq(0, 0, W, th, 0, false, 'u2_bar_top'); const cr = TK.MAP.crestOf ? TK.MAP.crestOf(pf()) : null; if (cr && TK.MAP.crest) TK.MAP.crest(18 + L + 4, T + 20, 15, (D().FB[pf()] || {}).col || '#334', cr);
      let tx = 44 + L; G.txt(o.title, tx, T + 21, 20, '#f6ecd6', 'left', G.FONT_S, 900); c.font = `900 ${20 * G.FS()}px ${G.FONT_S}`; tx += c.measureText(o.title).width + 6;
      if (o.seal) { if (!U2.draw('u2_seal_sq', tx - 1, T + 9, 22, 22)) { c.fillStyle = RED; c.fillRect(tx, T + 10, 20, 20); c.strokeStyle = '#f0d0b0'; c.lineWidth = 1; c.strokeRect(tx + 2, T + 12, 16, 16); } G.txt(o.seal, tx + 10, T + 20.5, 12, '#f6e6d0', 'center', G.FONT_S, 900); tx += 30; }
      if (o.sub) { G.txt(X.fit(o.sub, W * 0.25, 14), tx, T + 21, 14, '#e8c25a', 'left', G.FONT_S, 900); c.font = `900 ${14 * G.FS()}px ${G.FONT_S}`; tx += Math.min(W * 0.25, c.measureText(o.sub).width) + 16; }
      { const cx = W - 26 - R; if (o.noX) {} else if (!U2.draw('u2_btn_close_red', cx - 15, T + 5, 30, 30)) { c.fillStyle = '#7a1f14'; c.beginPath(); c.arc(cx, T + 20, 14, 0, 7); c.fill(); c.strokeStyle = GOLD; c.lineWidth = 1.6; c.stroke(); } if (!o.noX) { G.txt('×', cx, T + 20.5, 16, '#f6ecd6', 'center', G.FONT_S, 900); X.push({ x: cx - 18, y: T + 2, w: 36, h: 36, t: '×', b: 1, f: o.back || (() => { U.V.pnl = null; }) }); }
        c.strokeStyle = 'rgba(201,164,92,.5)'; c.beginPath(); c.moveTo(cx - 24, T + 8); c.lineTo(cx - 24, T + 32); c.stroke(); let sx = cx - 34;
        for (const st of (o.stats || []).slice().reverse()) { const t = st[0] + '　' + st[1]; c.font = `900 ${14 * G.FS()}px ${G.FONT_S}`; const w = c.measureText(t).width; if (sx - w < tx + 10) break; G.txt(t, sx, T + 21, 14, st[2] || '#f6ecd6', 'right', G.FONT_S, 900); sx -= w + 22; } }
      /* 底列 */ const bh = 46 + B, by = Hh - bh; lacq(0, by, W, bh, 0, true, 'u2_bar_bottom'); const b1 = 92;
      CARD.btn(10 + L, by + 8, b1, 32, o.backT || '返回', o.back || (() => { U.V.pnl = null; }), { fs: 15 });
      const bw = Math.min(170, W * 0.19), ax = W - 10 - R - bw, sx2 = ax - 10 - bw; if (o.act) CARD.btn(ax, by + 8, bw, 32, o.act[0], o.act[1], Object.assign({ main: 1 }, o.act[2] || {})); if (o.sec) CARD.btn(sx2, by + 8, bw, 32, o.sec[0], o.sec[1], o.sec[2] || {});
      { const hx = 10 + L + b1 + 14, hw = (o.sec ? sx2 : o.act ? ax : W - 10) - hx - 10; if (o.hintIc) K.icon(o.hintIc, hx + 12, by + 24, 22); G.txt(X.fit(o.hint || '', hw - (o.hintIc ? 30 : 0), 14), hx + (o.hintIc ? 30 : 0), by + 24.5, 14, '#f3e8d2', 'left', G.FONT_S, 900); }
      /* 中段 */ const my = th + 6, mh = by - 6 - my, nar = W < 700, lw = nar ? W - 16 - L - R : Math.round((W - 24 - L - R) * (o.lwk || 0.46)), lx = 8 + L;
      const showList = !nar || !o.det, showDet = !nar || o.det;
      if (showList) { frameP(lx, my, lw, mh); const ix = lx + 16, iw = lw - 32; let y = my + 12;
        if (o.tabs) { const n = o.tabs.length, tw2 = iw / n; o.tabs.forEach(([k, t], j) => { const bx = ix + j * tw2, on = o.tab === k; if (!(on && U2.draw('u2_tab_ink', bx + 2, y - 1, tw2 - 4, 32))) inkTab(bx + 4, y, tw2 - 8, 30, on); const [t3, z3] = fitS(t, tw2 - 10, 15, 10); G.txt(t3, bx + tw2 / 2, y + 16, z3, on ? '#f3e3c0' : INK, 'center', G.FONT_S, 900); X.push({ x: bx, y, w: tw2, h: 30, t, b: 1, wide: 1, f: () => o.onTab(k) }); }); y += 36;
          c.strokeStyle = 'rgba(150,100,50,.55)'; c.lineWidth = 1; c.beginPath(); c.moveTo(ix, y); c.lineTo(ix + iw, y); c.stroke(); y += 6; }
        if (o.leftBody) o.leftBody(ix, y, iw, my + mh - 10 - y); else {   /* r3.826：左欄可改畫自訂內容（研發樹） */
        const cols0 = o.cols || [], cwA = cols0.reduce((a, q) => a + q.w, 0), kc = Math.max(0.7, Math.min(1, (iw - 50 - 88) / Math.max(1, cwA))), cols = kc < 1 ? cols0.map(q => Object.assign({}, q, { w: q.w * kc })) : cols0, cw = cwA * kc, nameW = iw - cw - 50, cx0 = [];   /* r3.827：窄清單先縮欄寬，名字至少留 88 */ { let xx = ix + iw - 8; for (let j = cols.length - 1; j >= 0; j--) { xx -= cols[j].w; cx0[j] = xx; } }
        G.txt(o.head || '名稱', ix + 50 + nameW / 2, y + 10, 12, SUB, 'center', G.FONT_S, 900); cols.forEach((q, j) => { const on = o.sortK != null && o.sortK === q.sort; G.txt(q.t, cx0[j] + q.w / 2 - (on ? 7 : 0), y + 10, 12, on ? INK : SUB, 'center', G.FONT_S, 900); if (on) { c.font = `900 ${12 * G.FS()}px ${G.FONT_S}`; const ax = cx0[j] + q.w / 2 - 7 + c.measureText(q.t).width / 2 + 2; if (!U2.draw('u2_sort_arrow', ax, y + 3, 14, 14)) G.txt('▼', ax + 7, y + 10, 11, INK, 'center'); } if (q.sort != null && o.onSort) X.push({ x: cx0[j], y: y - 2, w: q.w, h: 24, t: 'sort_' + q.t, f: () => o.onSort(q.sort) }); }); y += 22;
        const top = y, hh = my + mh - 10 - (o.foot ? 22 : 0) - top, RH = o.rh || 50, Lr = o.rows || [];
        X.scrollBox(ix - 4, top, iw + 8, hh, Lr.length * RH, oy => { const r0 = X.reg(); Lr.forEach((r, j) => { const yy = top + j * RH - oy; if (yy + RH < top || yy > top + hh) return; X.setReg(r0 && yy >= top - 1 && yy + RH <= top + hh + 1); const on = r.id === o.sel, cy = yy + RH / 2;
            if (on && U2.draw('u2_row_sel', ix - 8, yy + 1, iw + 10, RH - 2)) {} else if (on) { lacq(ix - 2, yy + 1, iw + 4, RH - 2, 2, true); c.strokeStyle = GOLD; c.beginPath(); c.moveTo(ix - 2, yy + RH - 1.5); c.lineTo(ix + iw + 2, yy + RH - 1.5); c.stroke(); c.fillStyle = '#e8c25a'; c.beginPath(); c.moveTo(ix - 6, cy - 6); c.lineTo(ix + 1, cy); c.lineTo(ix - 6, cy + 6); c.fill(); }
            else if (j % 2 && U2.draw('u2_row_alt', ix, yy + 1, iw, RH - 2)) {} else { c.fillStyle = j % 2 ? 'rgba(120,90,50,.07)' : 'rgba(255,255,255,0)'; c.fillRect(ix, yy + 1, iw, RH - 2); c.strokeStyle = 'rgba(133,79,11,.18)'; c.beginPath(); c.moveTo(ix, yy + RH - 0.5); c.lineTo(ix + iw, yy + RH - 0.5); c.stroke(); }
            const ink = on ? '#f6ecd6' : INK; if (r.ic) r.ic(ix + 4, cy - 19, 38); else if (r.ict) { c.fillStyle = on ? 'rgba(255,255,255,.12)' : 'rgba(133,79,11,.12)'; G.rr(ix + 4, cy - 17, 34, 34, 6); c.fill(); G.txt(r.ict, ix + 21, cy + 1, 15, on ? '#e8c25a' : r.icc || SUB, 'center', G.FONT_S, 900); }
            { const [t1, z1] = fitS(r.n, nameW - 5, 16, 11); G.txt(t1, ix + 50, r.sub ? cy - 7 : cy + 1, z1, on ? '#f6ecd6' : r.nc || INK, 'left', G.FONT_S, 900); } if (r.sub) { const sx2 = r.subIc && U2.draw(r.subIc, ix + 50, cy + 4, 14, 14) ? 16 : 0; G.txt(X.fit(r.sub, nameW - sx2, 11), ix + 50 + sx2, cy + 11, 11, on ? '#c9cde0' : SUB, 'left', G.FONT_S, 800); } if (r.stIc) U2.draw(r.stIc, ix + 28, cy - 22, 18, 18);   /* 漲跌、狀態小圖示 */
            cols.forEach((q, k) => { const v = (r.v || [])[k]; if (v == null) return; const [t, col, bar] = Array.isArray(v) ? v : [v]; if (bar != null) { const bw3 = q.w * 0.55, bx = cx0[k] + 2; const kb = Math.max(0, Math.min(1, bar)); if (!on && U2.draw('u2_bar_bg', bx, cy - 5, bw3, 10)) { if (kb > 0.01) { c.save(); c.beginPath(); c.rect(bx, cy - 6, bw3 * kb, 12); c.clip(); U2.draw('u2_bar_fill', bx, cy - 5, bw3, 10); c.restore(); } } else { c.fillStyle = on ? 'rgba(255,255,255,.2)' : 'rgba(60,40,20,.15)'; c.fillRect(bx, cy - 3, bw3, 6); c.fillStyle = on ? '#e8c25a' : '#2e6b5a'; c.fillRect(bx, cy - 3, bw3 * kb, 6); }   /* r3.826：數值條新圖 */ G.txt(X.fit(String(t), q.w * 0.45 - 2, 15), cx0[k] + q.w - 2, cy + 1, 15, on ? '#f6ecd6' : col || NAVY, 'right', G.FONT, 900); }
              else { const [t2, z2] = fitS(t, q.w - 4, 15, 9); G.txt(t2, cx0[k] + q.w / 2, cy + 1, z2, on ? (col === RED ? '#ff9a8a' : '#f6ecd6') : col || NAVY, 'center', G.FONT, 900); } });
            X.push({ x: ix - 2, y: yy + 1, w: iw + 4, h: RH - 2, t: 'row_' + r.n, row: 1, f: () => { o.onSel(r.id); if (nar) o.onDet && o.onDet(true); } }); }); X.setReg(r0); });
        if (!Lr.length) G.txt(o.empty || '沒有資料', lx + lw / 2, top + 40, 14, SUB, 'center', G.FONT_S, 900); }
        if (o.foot) G.txt(X.fit(o.foot, iw, 12), lx + lw / 2, my + mh - 18, 12, SUB, 'center', G.FONT_S, 800); }
      if (showDet && o.sel != null) { const rx = nar ? lx : lx + lw + 8, rw = nar ? lw : W - 8 - R - rx, low = mh < 440 && o.right;   /* r3.826：矮畫面：詳情卷軸放左、半身像放右邊整欄高，臉才看得到 */
        let dh = Math.round(Math.max(mh * (o.dh || 0.52), Math.min(mh - 40, 210))), dy = my + mh - dh, dX = rx, dW = rw;
        if (o.bare) o.bare(rx, my, rw, mh); else {   /* r3.827：右邊只放半身像＋按鈕（人事） */
        if (!o.right && !o.dh) { dh = mh - 40; dy = my + 40; }   /* 沒有大圖：詳情卷軸用整欄高 */
        if (low) { dh = mh - 40; dy = my + 40; dW = Math.round(rw * (o.ldw || 0.62)); }
        if (o.right && !low) o.right(rx, my, rw, mh);   /* r3.826：大圖用整欄高度畫，下半被詳情卷軸蓋住 */
        }
        if (o.rtitle) { const tw = Math.min(rw * 0.8, 340), ty = my + 18; if (U2.draw('u2_title_strip', rx + (rw - tw) / 2 - 20, ty - 20, tw + 40, 40)) {} else { c.fillStyle = 'rgba(14,10,8,.82)'; c.beginPath(); c.moveTo(rx + (rw - tw) / 2, ty - 16); c.lineTo(rx + (rw + tw) / 2, ty - 18); c.lineTo(rx + (rw + tw) / 2 - 18, ty); c.lineTo(rx + (rw + tw) / 2, ty + 17); c.lineTo(rx + (rw - tw) / 2 + 6, ty + 16); c.lineTo(rx + (rw - tw) / 2 - 10, ty); c.closePath(); c.fill(); } G.txt(X.fit(o.rtitle, tw - 30, 17), rx + rw / 2, ty + 1, 17, '#f3e8d2', 'center', G.FONT_S, 900); }
        if (o.tag) { const tg = [...o.tag].slice(0, 4), tw3 = 30, th3 = tg.length * 22 + 18, tx3 = rx + rw - tw3 - 10, ty3 = my + 8; if (!U2.draw('u2_name_tag', tx3, ty3, tw3, th3)) { c.fillStyle = '#8a2418'; c.fillRect(tx3, ty3, tw3, th3); c.strokeStyle = GOLD; c.lineWidth = 1.4; c.strokeRect(tx3 + 2, ty3 + 2, tw3 - 4, th3 - 4); } tg.forEach((ch, q) => G.txt(ch, tx3 + tw3 / 2, ty3 + 20 + q * 22, 17, '#f6ecd6', 'center', G.FONT_S, 900)); }
        if (!o.bare) frameP(dX, dy, dW, dh, 1); if (o.detail && !o.bare) o.detail(dX + 18, dy + 14, dW - 36, dh - 24);
        if (o.right && low && !o.bare) o.right(dX + dW - 8, my + 34, rx + rw - (dX + dW - 8), mh - 34, 1);   /* r3.826：矮畫面：半身像獨立一欄、畫在卷軸之後，不被遮 */
        if (nar && o.onDet) CARD.btn(rx + 8, my + 6, 74, 28, '‹ 清單', () => o.onDet(false), { fs: 13 }); } };
    /* 詳情卷軸裡的小元件 */
    CARD.kv = (x, y, w, L, rh) => { rh = rh || 26; L.forEach(([k, v, col], i) => { const yy = y + i * rh; G.txt(k, x, yy + rh / 2, 14, INK, 'left', G.FONT_S, 900); G.txt(X.fit(String(v), w * 0.62, 14), x + w, yy + rh / 2, 14, col || NAVY, 'right', G.FONT, 900); const c = ctx(); c.strokeStyle = 'rgba(133,79,11,.2)'; c.beginPath(); c.moveTo(x, yy + rh); c.lineTo(x + w, yy + rh); c.stroke(); }); return y + L.length * rh; };
    CARD.trio = (x, y, w, L) => { const n = L.length, cw = w / n, c = ctx(); L.forEach(([k, v, sub, col], i) => { const cx = x + cw * (i + 0.5); G.txt(k, cx, y + 10, 13, SUB, 'center', G.FONT_S, 900); G.txt(X.fit(String(v), cw - 8, 22), cx, y + 36, 22, col || NAVY, 'center', G.FONT, 900); if (sub) G.txt(X.fit(sub, cw - 6, 11), cx, y + 60, 11, SUB, 'center', G.FONT_S, 800); if (i) { c.strokeStyle = 'rgba(133,79,11,.3)'; c.beginPath(); c.moveTo(x + cw * i, y); c.lineTo(x + cw * i, y + 66); c.stroke(); } }); return y + 70; };
    CARD.radar = (cx, cy, r, vals, labs) => { const c = ctx(), n = vals.length, pt = (i, k) => [cx + Math.sin(i / n * Math.PI * 2) * r * k, cy - Math.cos(i / n * Math.PI * 2) * r * k];
      if (!(n === 5 && U2.draw('u2_radar_bg', cx - r * 1.08, cy - r * 1.08, r * 2.16, r * 2.16))) for (const k of [0.33, 0.66, 1]) { c.strokeStyle = 'rgba(90,70,50,.35)'; c.lineWidth = 1; c.beginPath(); for (let i = 0; i <= n; i++) { const [px, py] = pt(i % n, k); i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); }
      c.beginPath(); vals.forEach((v, i) => { const [px, py] = pt(i, Math.max(0.05, Math.min(1, v / 100))); i ? c.lineTo(px, py) : c.moveTo(px, py); }); c.closePath(); c.fillStyle = 'rgba(52,73,127,.4)'; c.fill(); c.strokeStyle = NAVY2; c.lineWidth = 2; c.stroke();
      vals.forEach((v, i) => { const [px, py] = pt(i, Math.max(0.05, Math.min(1, v / 100))); c.fillStyle = RED; c.beginPath(); c.arc(px, py, 3, 0, 7); c.fill(); const [lx2, ly2] = pt(i, 1.32); G.txt(labs[i] + ' ' + v, lx2, ly2, 13, INK, 'center', G.FONT, 900); }); };
    const bustAt = (n, x, y, w, h, bot) => { if (!TK.CL || !TK.CL.drawBust) return; if (bot) { const s = Math.min(h, w + 8); TK.CL.drawBust(busOf(n), n, x + w - s, y + h - s, s, false, false); return; } const s = Math.min(h * 1.05, w * 0.95); TK.CL.drawBust(busOf(n), n, x + (w - s) / 2, y - s * 0.04, s, false, false); };   /* 頭在上方、身體往下延伸到詳情卷軸後面 */

    /* ---------- 人事（我方武將／在野／俘虜） ---------- */
    U.ext.v2heroes = function (p) { const S0 = S(), f = pf(), ST = ['統率', '武力', '智力', '政治', '魅力']; p.tab = p.tab || 'mine'; if (p.sort === undefined) p.sort = 'lv';
      const nW = Object.keys(S0.H).filter(n => { const h = S0.H[n]; return !h.f && !h.cap && !h.dead && h.lv && TK.wildKnown(f, n); }), nC = S0.P.filter(q => q.by === f).map(q => q.n);
      const srt = (a, b) => p.sort === 'lv' ? H(b).lv - H(a).lv || TK.hs(b)[0] - TK.hs(a)[0] : p.sort === 'loy' ? (H(a).loy || 0) - (H(b).loy || 0) : TK.hs(b)[p.sort] - TK.hs(a)[p.sort];
      let L = p.tab === 'wild' ? nW.slice().sort((a, b) => (TK.wildOk(f, b) === true) - (TK.wildOk(f, a) === true) || srt(a, b)) : p.tab === 'cap' ? nC : TK.heroesOf(f).sort((a, b) => (TK.isLord(b) - TK.isLord(a)) || srt(a, b));
      if (p.at) L = L.filter(n => H(n).at === p.at); if (!L.includes(p.sel)) p.sel = L[0] || null; const n = p.sel, hd = n && H(n), fs = S0.F[f], lc = n && Object.keys(S0.X).find(k => S0.X[k].lord === n);
      const tag = q => { const h = H(q); return h.cap ? ['被俘', RED] : !h.f ? ['在野', SUB] : TK.isLord(q) ? ['主君', '#8a5a12'] : h.arm ? ['出征中', RED] : h.mv ? ['調任中', '#3a5a8a'] : h.learn ? ['學習中', '#3a5a8a'] : h.busy ? ['已行動', SUB] : null; };
      const stI = q => { const h = H(q); return h.cap ? 'u2_st_capt' : h.away > S0.t ? 'u2_st_away' : h.hurt > S0.t || h.inj ? 'u2_st_hurt' : h.mv ? 'u2_st_move' : h.learn ? 'u2_st_learn' : Object.keys(S0.X).some(k => S0.X[k].lord === q && S0.X[k].dl) ? 'u2_st_deleg' : Object.keys(S0.X).some(k => S0.X[k].lord === q) ? 'u2_st_lordmark' : h.busy ? 'u2_st_busy' : null; };   /* r3.826：狀態小圖示（頭像右上） */
      const rows = L.map(q => { const h = H(q), st = TK.hs(q), tg = tag(q); return { id: q, n: q, stIc: stI(q), sub: M.siteName(h.at) || '', ic: (x, y, s2) => { TK.PORT.draw(q, x, y, s2, s2); const c = ctx(); c.strokeStyle = 'rgba(133,79,11,.6)'; c.strokeRect(x + .5, y + .5, s2 - 1, s2 - 1); },
        v: [String(h.lv), String(st[0]), String(st[1]), p.tab === 'mine' ? (TK.isLord(q) ? ['主君', '#8a5a12'] : tg && tg[0] !== '主君' && p.tab !== 'mine' ? tg : [String(h.loy), h.loy < 50 ? RED : NAVY]) : tg ? tg : '—'] }; });
      const back = () => { U.V.pnl = p.back || null; }, st = n ? TK.hs(n) : null, bo = n ? TK.hsBonus(n) : null;
      let act = null, sec = null, hint = ''; if (n) { if (p.tab === 'mine') { const ld = TK.isLord(n); act = p.at && S0.X[p.at] && S0.X[p.at].city && S0.X[p.at].o === f ? [S0.X[p.at].lord === n ? '委任方針' : '任命為城主', () => { U.V.pnl = S0.X[p.at].lord === n ? (S0.X[p.at].cap ? { k: 'v2citylord', id: p.at, back: p } : { k: 'v2deleg', id: p.at, back: p }) : { k: 'v2lord', id: p.at, pick: n, back: p }; }, { off: !!(hd.arm || hd.cap), why: '出征中' }]   /* r3.826：城內人事＝這座城的城主任命（城主本人則看委任） */
            : ['任命城主', () => { U.V.pnl = { k: 'v2pickcity', n, back: p }; }, { icon: 'u2_ic_ninmei', off: !!(hd.arm || hd.cap), why: '出征中' }]; sec = ['調任', () => { U.V.pnl = { k: 'v2hmove', n, back: p }; }, { off: !!(hd.mv || hd.arm || hd.cap), why: hd.mv ? '調任途中' : '出征中' }];
          hint = bo.some(v => v) ? ST.map((t, i) => bo[i] ? t.slice(0, 1) + '+' + bo[i] : '').filter(Boolean).join('、') + ' 已計入能力值' : lc ? M.siteName(lc) + '城主' : '所在 ' + M.siteName(hd.at); }
        else if (p.tab === 'wild') { const wk = TK.wildOk(f, n, 1); act = ['訪才', () => { U.V.pnl = { k: 'visit', n, back: p }; }, { off: wk !== true || hd.tried === S0.t || !fs.cmd, why: wk !== true ? wk : hd.tried === S0.t ? '本回合已經拜訪過' : '命令不足' }]; hint = wk === true ? '可派使者拜訪' : String(wk); }
        else { const tried = (S0.P.find(q => q.n === n) || {}).tried === S0.t; act = ['登用 ' + Math.round(TK.capRate(f, n) * 100) + '%', () => { const r = TK.judge(n, 'hire'), sc = TK.CL && TK.CL.scene, ld = D().FB[f].lead; if (r === true) { if (!(sc && sc({ f, L: ld, R: n, k: 'cap_ok' }))) X.toast(n + ' 加入我方'); } else if (/拒絕/.test(String(r)) && sc && sc({ f, L: ld, R: n, k: 'cap_ng' })) {} else X.toast(r); }, { off: tried, why: '本回合已經勸過' }];
          sec = ['釋放', () => { if (X.res(TK.judge(n, 'free'))) X.toast('釋放 ' + n); }]; hint = '原屬 ' + ((D().FB[(S0.P.find(q => q.n === n) || {}).f] || {}).n || '—'); } }
      CARD.split({ scene: 'hall', cul: n ? cul(hd.at) : 'jp', title: '人事', seal: '人', sub: '武將名冊', stats: [[p.at ? M.siteName(p.at) : M.siteName(S0.F[f].capId), ''], ['武將', TK.heroesOf(f).length + ' 人']],
        tabs: [['mine', '我方武將 ' + TK.heroesOf(f).length], ['wild', '在野 ' + nW.length], ['cap', '俘虜 ' + nC.length]], tab: p.tab, onTab: k => { p.tab = k; p.sel = null; p.det = false; },
        head: '武將', cols: [{ t: '等級', w: 56, sort: 'lv' }, { t: '統率', w: 56, sort: 0 }, { t: '武力', w: 56, sort: 1 }, { t: p.tab === 'mine' ? '忠誠' : '狀態', w: 70, sort: p.tab === 'mine' ? 'loy' : null }], sortK: p.sort, onSort: k => { p.sort = k; },
        rows, sel: n, onSel: id => { p.sel = id; }, det: p.det, onDet: v => { p.det = v; }, empty: p.tab === 'cap' ? '沒有俘虜' : p.tab === 'wild' ? '沒有已知的在野武將' : '沒有武將',
        foot: p.at ? '只列在 ' + M.siteName(p.at) + ' 的武將' : '點欄名可以排序',
        rtitle: n ? (TK.isLord(n) ? '勢力主' : lc ? M.siteName(lc) + '城主' : tag(n) ? tag(n)[0] : '家臣') + '　Lv ' + hd.lv : null, tag: n,
        bare: (x, y, w, h) => { if (!n) return;   /* r3.827（Laymu）：右邊只放大張半身像＋靠右兩顆鍵；能力、特性等都在「詳細」 */
          const B2 = [['詳細', () => { U.V.pnl = { k: 'v2info', n, L, back: p }; }]].concat(p.tab === 'mine' ? [['比較', () => { U.V.pnl = { k: 'v2cmp', n, back: p }; }]] : []);   /* 只留詳細、比較，靠右、不加底框；學習、賞賜、招式、修練、處斬都在詳細裡 */
          const bs = Math.min(h - 18, w + 60), c = ctx(); c.save(); c.beginPath(); c.rect(x - 60, y - 6, w + 120, h + 12); c.clip(); if (TK.CL && TK.CL.drawBust) TK.CL.drawBust(busOf(n), n, x + (w - bs) / 2 - Math.min(20, w * 0.05), y + 24, bs, false, false); c.restore();
          const bw = Math.min(110, w * 0.3); B2.slice().reverse().forEach(([t, fn], i) => CARD.btn(x + w - 4 - bw - i * (bw + 8), y + h - 40, bw, 36, t, fn, { fs: 15 })); },
        hint, hintIc: 'icon_cmd_jinji', act, sec, back }); };
    /* ---------- r3.827：武將詳細（WarCouncil 14_12b～d）：左＝大立繪＋直式名條；右＝卷軸卡，底部分頁 能力／特性／招式／名物／關係／職務 ---------- */
    const STN = ['統率', '武力', '智力', '政治', '魅力'];
    const five = (x, y, w, st) => { const c = ctx(), cw = w / 5; st.forEach((v, i) => { const bx = x + cw * i + 4, bw = cw - 8, hi = v >= 80; G.txt(STN[i].slice(0, 1), bx + 2, y + 8, 13, SUB, 'left', G.FONT_S, 900); G.txt(String(v), bx + bw - 2, y + 8, 16, hi ? '#9a5a10' : NAVY, 'right', G.FONT, 900); c.fillStyle = 'rgba(60,40,20,.15)'; c.fillRect(bx, y + 19, bw, 4); c.fillStyle = hi ? '#b8862a' : '#34497f'; c.fillRect(bx, y + 19, bw * Math.min(1, v / 100), 4); }); return y + 30; };
    const meter = (x, y, w, h, k, col) => { const c = ctx(); if (k > 0 && !col && U2.draw('u2_bar_bg', x, y, w, h)) { c.save(); c.beginPath(); c.rect(x, y, w * Math.min(1, k), h); c.clip(); U2.draw('u2_bar_fill', x, y, w, h); c.restore(); return; } c.fillStyle = 'rgba(60,40,20,.15)'; G.rr(x, y, w, h, h / 2); c.fill(); if (k <= 0) return; c.fillStyle = col || '#b8862a'; G.rr(x, y, Math.max(h, w * Math.min(1, k)), h, h / 2); c.fill(); };
    const paraN = (t, x, y, w, sz, col, lh, max) => { const c = ctx(); c.font = `800 ${sz * G.FS()}px ${G.FONT_S}`; let L = CARD.lines(t, w); for (let i = 1; i < L.length; i++) while (/^[，。、；：！？」）]/.test(L[i])) { L[i - 1] += L[i][0]; L[i] = L[i].slice(1); } L = L.filter(Boolean); if (L.length > max) { L = L.slice(0, max); L[max - 1] = L[max - 1].slice(0, -1) + '…'; } L.forEach((q, i) => G.txt(q, x, y + i * lh, sz, col, 'left', G.FONT_S, 800)); return L.length; };
    U.ext.v2info = function (p) { const S0 = S(), f = pf(), n = p.n, hd = H(n); if (!hd) { U.V.pnl = p.back || null; return; } const c = ctx(), me = hd.f === f && !hd.cap, lead = TK.isLord(n), st = TK.hs(n), bo = TK.hsBonus(n), CD = TK.CARDS && TK.CARDS.on && TK.CARDS.on(n) && TK.CARDS.peek && TK.CARDS.peek(n) ? TK.CARDS : null;
      const lc = Object.keys(S0.X).find(k => S0.X[k].lord === n), fn = hd.f ? (D().FB[hd.f] || {}).n : '', far = !hd.f && (hd.kn || {})[f] && TK.wildOk(f, n) !== true, at = far ? hd.kn[f].at : hd.at;
      const role = hd.cap ? '俘虜' : !hd.f ? '在野' : lead ? '勢力主' : lc ? M.siteName(lc) + '城主' : '家臣', state = hd.cap ? '被俘' : hd.arm ? '出征中' : hd.mv ? '調任中' : hd.learn ? '學習中　剩 ' + hd.learn.left + ' 回合' : hd.away > S0.t ? '省親中' : hd.busy ? '本回合已行動' : '待命';
      const T2 = [['ab', '能力'], ['tr', '特性']].concat(CD ? [['sk', '招式']] : []).concat([['it', '名物'], ['rel', '關係'], ['job', '職務']]); if (!T2.some(t => t[0] === p.tab)) p.tab = 'ab';
      const go = o => () => { U.V.pnl = Object.assign({ n, back: p }, o); }, why = hd.mv ? '調任途中' : hd.arm ? '出征中' : '';
      const shr = me && S0.X[hd.at] && S0.X[hd.at].o === f && TK.shurenLv(S0.X[hd.at]);
      const act = hd.cap ? (S0.P.some(q => q.n === n && q.by === f) ? ['處斬', () => { U.V.pnl = { k: 'confirm', t: '處斬 ' + n, sub: '處斬後無法復原；其他武將可能不滿', yes: '處斬', f: () => { if (X.res(TK.judge(n, 'kill'))) X.toast('處斬 ' + n); const b = p.back || null; if (b && b.k === 'v2heroes') b.sel = null; U.V.pnl = b; }, back: p }; }] : null)   /* 處斬要先確認（不能復原） */
        : !me ? (!hd.f && p.tab !== 'rel' ? ['訪才', go({ k: 'visit' }), { off: TK.wildOk(f, n, 1) !== true || hd.tried === S0.t || !S0.F[f].cmd, why: TK.wildOk(f, n, 1) !== true ? TK.wildOk(f, n, 1) : hd.tried === S0.t ? '本回合已經拜訪過' : '命令不足' }] : null)
        : { ab: shr ? ['修練', go({ k: 'v2shuren', id: hd.at })] : ['比較武將', go({ k: 'v2cmp' })], tr: ['學習特性', go({ k: 'learn' }), { off: !!hd.learn, why: '正在學習' }], sk: CD && CD.rec(n) ? ['更換招式', go({ k: 'v2cslot' })] : null, it: ['名物倉庫', go({ k: 'v2items' })], rel: lead ? null : ['賞賜', go({ k: 'v2reward' })], job: ['調任', go({ k: 'v2hmove' }), { off: !!why, why }] }[p.tab];
      const body = (x, y, w, h) => { let yy = y;
        if (p.tab === 'ab') { const lw = Math.round(w * 0.54), rh = Math.min(28, h / 5); st.forEach((v, i) => { const cy = yy + rh * (i + 0.5); G.txt(STN[i], x + 2, cy, 14, INK, 'left', G.FONT_S, 900); const bx = x + 44, bw = lw - 44 - 68; meter(bx, cy - 4, bw, 8, v / 100, v >= 80 ? '#b8862a' : '#34497f'); G.txt(String(v), bx + bw + 34, cy, 16, v >= 80 ? '#9a5a10' : NAVY, 'right', G.FONT, 900); if (bo[i]) G.txt('+' + bo[i], bx + bw + 36, cy, 12, '#2e7d32', 'left', G.FONT, 900); });
          const rx = x + lw + 10, rw = w - lw - 10, need = TK.xpNeed(hd.lv); c.strokeStyle = LINE; c.beginPath(); c.moveTo(rx - 6, y + 4); c.lineTo(rx - 6, y + h - 4); c.stroke();
          const kv = (k, v, cy, col, bar, bc) => { G.txt(k, rx + 2, cy, 13, SUB, 'left', G.FONT_S, 900); const [t, z] = fitS(v, rw - 44, 14, 10); G.txt(t, rx + rw - 2, cy, z, col || NAVY, 'right', G.FONT, 900); if (bar != null) meter(rx + 2, cy + 10, rw - 4, 5, bar, bc); };
          const rr = Math.min(36, h / 4); kv('等級', 'Lv ' + hd.lv, yy + rr * 0.4, '#9a5a10'); kv('經驗', hd.lv >= 50 ? '已滿級' : hd.xp + '／' + need, yy + rr * 1.25, null, hd.lv >= 50 ? 1 : hd.xp / need, '#b8862a'); if (me && !lead) kv('忠誠', hd.loy + '／' + TK.loyCap(n), yy + rr * 2.3, hd.loy < 50 ? RED : NAVY, hd.loy / 100, hd.loy < 40 ? '#b8352a' : hd.loy < 60 ? '#b8862a' : '#3b6d11'); kv('帶兵', TK.leadTeams(n) + ' 隊', yy + rr * (me && !lead ? 3.35 : 2.3)); return; }
        yy = five(x, yy, w, st) + 4; const bh = y + h - yy;
        if (p.tab === 'tr') { const L = hd.tr || [], mx = D().TR.max; if (!L.length) G.txt('還沒有特性', x + w / 2, yy + bh / 2, 14, SUB, 'center', G.FONT_S, 900); const kf = G.FS() / 1.15, rh = Math.min(48 * kf, bh / Math.max(2, L.length)); L.forEach((t, i) => { const q = TK.trOf(t) || {}, ry = yy + i * rh, s = Math.min(34, rh - 4), ln = Math.max(1, Math.min(2, Math.floor((rh - 21 * kf) / (14 * kf)))), ty = ry + 10 * kf; CARD.trIc(t, x + 2, ry + (rh - s) / 2, s); G.txt(t, x + s + 12, ty, 15, q.c === '特殊' ? '#9a5a10' : RED, 'left', G.FONT_S, 900); G.txt(q.c || '', x + w - 4, ty, 12, SUB, 'right', G.FONT_S, 900); paraN(q.d || '', x + s + 12, ry + 28 * kf, w - s - 16, 12, INK, 14 * kf, ln); if (i) { c.strokeStyle = 'rgba(133,79,11,.2)'; c.beginPath(); c.moveTo(x, ry); c.lineTo(x + w, ry); c.stroke(); } }); if (L.length && L.length < mx && L.length * rh + 16 < bh) G.txt('還可領悟 ' + (mx - L.length) + ' 項', x + w / 2, yy + L.length * rh + 12, 12, SUB, 'center', G.FONT_S, 800); return; }
        if (p.tab === 'sk') { const r = CD.peek(n), R = ['', '壹', '貳', '參'], lock = (hd.lv || 1) < 30, L = [['普', CD.atkNm(n), CD.atkLv(n), null]].concat(r.slots.map((k, i) => ['一二三四'[i], k ? CD.nm(n, k) : '空位', k ? r.known[k] : 0, k])).concat([['奧', r.ult ? CD.nm(n, r.ult) : lock ? 'Lv30 開放' : '未習得', r.ult ? r.known[r.ult] : 0, r.ult]]); if (p.ks == null || !L[p.ks] || !L[p.ks][3]) p.ks = L.findIndex(q => q[3]); const dh = 34, rh = Math.min(28, (bh - dh) / 3), cw = (w - 8) / 2;
          L.forEach(([t, nm, lv, k], i) => { const bx = x + (i % 2) * (cw + 8), ry = yy + Math.floor(i / 2) * rh, on = p.ks === i && k; c.fillStyle = on ? 'rgba(31,47,90,.92)' : 'rgba(255,255,255,.35)'; G.rr(bx, ry, cw, rh - 3, 4); c.fill(); c.strokeStyle = on ? GOLD : 'rgba(133,79,11,.3)'; c.lineWidth = 1; G.rr(bx + .5, ry + .5, cw - 1, rh - 4, 4); c.stroke(); const cy = ry + (rh - 3) / 2 + 0.5; G.txt(t, bx + 13, cy, 12, on ? '#e8c25a' : SUB, 'center', G.FONT_S, 900); const [t1, z1] = fitS(nm, cw - 50, 14, 9); G.txt(t1, bx + 27, cy, z1, on ? '#f6ecd6' : k || !i ? INK : '#8a7a66', 'left', G.FONT_S, 900); if (lv) G.txt(R[lv], bx + cw - 6, cy, 13, on ? '#e8c25a' : RED, 'right', G.FONT_S, 900); if (k) X.push({ x: bx, y: ry, w: cw, h: rh - 2, t: 'sk' + i, b: 1, wide: 1, f: () => { p.ks = i; } }); });
          const k = L[p.ks] && L[p.ks][3], q = k && CD.card(n, k); if (q) paraN(CD.lvTxt(n, k, r.known[k]) + (CD.cdS(n, k) != null ? '　冷卻 ' + CD.cdS(n, k) + ' 秒' : ''), x + 4, yy + rh * 3 + 10, w - 8, 12, NAVY, 15, 2); return; }
        if (p.tab === 'it') { const mx = D().IT.max, rh = Math.min(52, bh / mx); for (let i = 0; i < mx; i++) { const t = (hd.it || [])[i], q = t && TK.itOf(t), ry = yy + i * rh, s = Math.min(42, rh - 6); c.fillStyle = 'rgba(133,79,11,.08)'; G.rr(x, ry + 1, w, rh - 4, 5); c.fill(); if (q) { CARD.itIc(t, x + 6, ry + (rh - 2 - s) / 2, s); G.txt(t, x + s + 16, ry + rh * 0.34, 15, INK, 'left', G.FONT_S, 900); G.txt(q.r, x + s + 16, ry + rh * 0.68, 12, SUB, 'left', G.FONT_S, 900); G.txt(STN[q.st] + ' +' + q.v, x + w - 10, ry + rh / 2, 15, '#2e7d32', 'right', G.FONT_S, 900); } else G.txt('未持有', x + w / 2, ry + rh / 2, 14, '#8a7a66', 'center', G.FONT_S, 900); } return; }
        if (p.tab === 'rel') { const ff = hd.f || (S0.X[hd.at] || {}).o, L = TK.hrelList(n, ff ? TK.heroesOf(ff) : null).filter(q => q[1] !== 0).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])); if (!L.length) { G.txt('同陣營沒有特別的關係', x + w / 2, yy + bh / 2, 14, SUB, 'center', G.FONT_S, 900); return; } const rh = 38, cw = (w - 8) / 2, r0 = X.reg(), sc0 = U.V.sc; if (p.pk) U.V.sc = 0;
          X.scrollBox(x, yy, w, bh, Math.ceil(L.length / 2) * rh, oy => { L.forEach(([q, v], i) => { const bx = x + (i % 2) * (cw + 8), ry = yy + Math.floor(i / 2) * rh - oy; if (ry + rh < yy || ry > yy + bh) return; c.fillStyle = 'rgba(255,255,255,.35)'; G.rr(bx, ry, cw, rh - 4, 4); c.fill(); heroIc(q)(bx + 3, ry + 2, rh - 8); const [t, z] = fitS(q, cw - rh - 34, 13, 9); G.txt(t, bx + rh + 1, ry + 11, z, INK, 'left', G.FONT_S, 900); G.txt(v >= 60 ? '交好' : v > 0 ? '和睦' : v <= -60 ? '仇視' : '不和', bx + rh + 1, ry + 27, 10, v > 0 ? '#2e7d32' : RED, 'left', G.FONT_S, 900); G.txt((v > 0 ? '+' : '') + v, bx + cw - 6, ry + 18, 15, v > 0 ? '#2e7d32' : RED, 'right', G.FONT, 900); }); }); X.setReg(r0); if (p.pk) U.V.sc = sc0; return; }
        /* 職務 */ const J = (S0.JB || []).filter(o => o.n === n), DL = lc && S0.X[lc].dl, rows = [['陣營', fn || '在野'], [far ? '最後出現' : '所在', M.siteName(at) || '—'], ['職務', role + (lc && !S0.X[lc].cap ? '　委任 ' + (DL || '無') : '')], ['狀態', state, state === '待命' ? '#2e7d32' : /俘|出征/.test(state) ? RED : NAVY]]; CARD.kv(x, yy, w, rows, Math.min(28, bh / rows.length)); };
      CARD.draw({ scene: 'hall', cul: cul(at), title: n, seal: hd.cap ? '俘' : hd.f ? '將' : '野', sub: role + '　Lv ' + hd.lv + '　' + state, body, tabs2: T2, tab2: p.tab, onTab2: k => { p.tab = k; U.V.sc = 0; }, act, back: () => { const b = p.back || null; if (b && b.k === 'v2heroes') b.sel = n; U.V.pnl = b; },
        pick: p.L && p.L.length > 1 ? heroPk(p, '選擇武將', p.L.filter(q => H(q)), n, [{ t: '統率', w: 48 }, { t: '武力', w: 48 }, { t: '政治', w: 48 }], q => { const v = TK.hs(q); return [String(v[0]), String(v[1]), String(v[3])]; }, q => { p.n = q; p.ks = null; }) : null,
        bigb: (x, y, w, h) => { const s = Math.min(h + 6, w + 50); if (TK.CL && TK.CL.drawBust) TK.CL.drawBust(busOf(n), n, x + (w - s) / 2, y + h - s, s, false, false);
          const tg = [...n].slice(0, 6), lh = tg.length > 5 ? 19 : 22, th3 = tg.length * lh + 20, tx3 = x + w - 38, ty3 = y + 6; if (!U2.draw('u2_name_tag', tx3, ty3, 32, th3)) { c.fillStyle = '#8a2418'; c.fillRect(tx3, ty3, 32, th3); c.strokeStyle = GOLD; c.strokeRect(tx3 + 2, ty3 + 2, 28, th3 - 4); } tg.forEach((ch, q) => G.txt(ch, tx3 + 16, ty3 + 21 + q * lh, 17, '#f6ecd6', 'center', G.FONT_S, 900));
          if (p.L && p.L.length > 1) CARD.btn(x, y + 2, 92, 32, '換武將', pkTap(p, 'h'), { fs: 14 }); } }); };
    /* ---------- r3.827：選擇勢力（WarCouncil 01_S：天下圖＋勢力主大像＋墨條＋「其他勢力」清單） ---------- */
    U.selDraw = function () { const V = U.V, c = ctx(), W = G.LW, Hh = G.LH, L = G.SAFE.l, Rr = G.SAFE.r, T = G.SAFE.t, B = G.SAFE.b, F = D().F, live = X.reg(); if (!V.pick) V.pick = F[0].id; const f = D().FB[V.pick], RG = D().R, xy = RG[f.cap].xy, pp = V.selP || (V.selP = {}), flip = xy[0] < 760 && pp.pk !== 'f',   /* 西邊的勢力：大像換到右邊；清單開著固定在左 */ hero = D().H.filter(h => h.f === f.id).map(h => h.n), rest = hero.filter(n => n !== f.lead), capId = (D().RS[f.cap] || []).find(id => D().S[id].main) || D().RS[f.cap][0], capN = RG[f.cap].city || D().S[capId].n;
      /* 鏡頭：選中的勢力移到空的那一側中間；拖曳後不再自動跟 */
      const z = Math.max(M.zMin() * 1.9, 0.95), tx = W * (flip ? 0.3 : 0.69), ty = T + 158, btnY = Hh - B - 42, sh = 108, sy0 = btnY - sh - 2; if (V.selCam !== V.pick) { V.selCam = V.pick; V.selGo = 1; if (!V.selIn) { V.selIn = 1; M.cam.z = z; M.cam.x = xy[0] - (tx - W / 2) / z; M.cam.y = xy[1] - (ty - Hh / 2) / z; } }
      if (V.selGo) { const gx = xy[0] - (tx - W / 2) / z, gy = xy[1] - (ty - Hh / 2) / z, k = 0.16; M.cam.z += (z - M.cam.z) * k; M.cam.x += (gx - M.cam.x) * k; M.cam.y += (gy - M.cam.y) * k; } M.clamp(); M.cam.y = Math.max(M.cam.y, (Hh / 2 - 38 - T) / M.cam.z);
      c.fillStyle = '#0d0b10'; c.fillRect(0, 0, W, Hh); const bg = M.img('tenka_world'), [x0, y0] = M.toS(0, 0), cz = M.cam.z; if (bg) c.drawImage(bg, x0, y0, 1792 * cz, 1024 * cz);
      X.push({ x: 0, y: 0, w: W, h: Hh, t: 'selMap', f: () => {} });
      /* 領地光暈＋各勢力圓章，選中的用布旗 */
      for (const q of F) { const on = q.id === f.id; for (const rg of q.reg) { const [sx, sy] = M.toS(RG[rg].xy[0], RG[rg].xy[1]), rad = (on ? 92 : 62) * cz, g = c.createRadialGradient(sx, sy, 0, sx, sy, rad); g.addColorStop(0, M.hexA(q.col, on ? 0.6 : 0.34)); g.addColorStop(1, M.hexA(q.col, 0)); c.fillStyle = g; c.fillRect(sx - rad, sy - rad, rad * 2, rad * 2); } }
      for (const q of F) { if (q.id === f.id) continue; const [sx, sy] = M.toS(RG[q.cap].xy[0], RG[q.cap].xy[1]); if (sx < -30 || sx > W + 30 || sy < T + 54 || sy > sy0 - 34) continue; M.crest(sx, sy, 13, q.col, M.crestOf(q.id)); c.save(); c.shadowColor = 'rgba(0,0,0,.95)'; c.shadowBlur = 4; G.txt(q.n, sx, sy + 22, 12, '#f6ecd6', 'center', G.FONT_S, 900); G.txt(q.n, sx, sy + 22, 12, '#f6ecd6', 'center', G.FONT_S, 900); c.restore(); X.push({ x: sx - 20, y: sy - 18, w: 40, h: 48, t: 'sel_' + q.n, b: 1, f: () => { V.pick = q.id; V.selGo = 1; } }); }
      { const [sx, sy] = M.toS(xy[0], xy[1]); M.banner(sx, sy, capN, f.col, M.crestOf(f.id), true, 'blue'); }
      /* 頂列：左標題、右勢力 */
      if (!U2.draw('u2_top_fade', 0, T, W * 0.6, 40)) { const g = c.createLinearGradient(0, 0, W * 0.6, 0); g.addColorStop(0, 'rgba(12,9,7,.9)'); g.addColorStop(1, 'rgba(12,9,7,0)'); c.fillStyle = g; c.fillRect(0, T, W * 0.6, 40); }
      { const sx = 8 + L; if (!U2.draw('u2_seal_round', sx, T + 4, 32, 32)) { c.fillStyle = '#9a2418'; c.beginPath(); c.arc(sx + 16, T + 20, 15, 0, 7); c.fill(); } G.txt('戰', sx + 16, T + 20.5, 15, '#f6e6d0', 'center', G.FONT_S, 900); G.txt('天下爭霸　選擇勢力', sx + 42, T + 20.5, 17, '#f3e8d2', 'left', G.FONT_S, 900); }
      { const t = f.n === f.lead ? f.n : f.n + '　' + f.lead; c.font = `900 ${17 * G.FS()}px ${G.FONT_S}`; const w2 = Math.min(W * 0.4, c.measureText(t).width + 140), ix = W - Rr - w2 + 16; if (!U2.draw('u2_ink_strip', ix, T - 4, w2, 50)) { c.fillStyle = 'rgba(12,9,7,.8)'; c.fillRect(ix, T + 6, w2, 30); } const [t1, z1] = fitS(t, w2 - 60, 17, 11); G.txt(t1, ix + w2 / 2, T + 21, z1, '#f3e8d2', 'center', G.FONT_S, 900); }
      /* 下方墨條：勢力、主城、武將人數、介紹 */
      const bw0 = Math.min(W * 0.38, Hh * 0.9), bs = Math.min(Hh - T - 40, bw0 + 20), open = pp.pk === 'f', pw = Math.max(280, bs * 0.92 - 8), side = open ? L + pw + 14 : L + bs * 0.92, x1 = flip ? 14 + L : side + 6, x2 = flip ? W - Rr - bs * 0.92 - 6 : W - 14 - Rr, tw = x2 - x1;
      { const g = c.createLinearGradient(0, sy0 - 26, 0, Hh); g.addColorStop(0, 'rgba(12,9,7,0)'); g.addColorStop(0.2, 'rgba(12,9,7,.72)'); g.addColorStop(1, 'rgba(12,9,7,.9)'); c.fillStyle = g; c.fillRect(0, sy0 - 26, W, Hh - sy0 + 26); }
      c.save(); c.beginPath(); c.rect(0, sy0 - 12, W, sh + 24); c.clip(); U2.draw('u2_ink_talk', x1 - 150, sy0 - 4, tw + 300, sh + 8); c.restore();
      /* 勢力主大像／勢力清單（同一個位置） */
      if (pp.pk !== 'f') { const bx = flip ? W - Rr - bs + 6 : L - 6; if (TK.CL && TK.CL.drawBust) TK.CL.drawBust(busOf(f.lead), f.lead, bx, Hh - bs + 10, bs, flip, false); }
      { M.crest(x1 + 16, sy0 + 23, 14, f.col, M.crestOf(f.id)); G.txt(f.n, x1 + 38, sy0 + 23.5, 20, '#f6ecd6', 'left', G.FONT_S, 900); c.font = `900 ${20 * G.FS()}px ${G.FONT_S}`; const nx = x1 + 38 + c.measureText(f.n).width + 18, t = capN + '　領地 ' + f.reg.length + ' 區　武將 ' + hero.length + ' 人', [t1, z1] = fitS(t, x2 - nx, 15, 10); G.txt(t1, nx, sy0 + 24, z1, '#e8c25a', 'left', G.FONT_S, 900);
        const n = paraN(f.d || '', x1 + 4, sy0 + 48, tw - 8, 13, '#f3e8d2', 18, tw < 300 ? 3 : 2); if (rest.length && n < 3) { const [t2, z2] = fitS('武將　' + rest.join('、'), tw - 8, 12, 11); G.txt(t2, x1 + 4, sy0 + 48 + Math.max(n, 2) * 18 + 1, z2, '#cbbd9e', 'left', G.FONT_S, 800); } }
      /* 按鈕 */
      const g2 = 8, mw = Math.min(190, tw * (open && tw < 400 ? 0.6 : 0.36)), few = open && tw < 400, shortL = !few && (tw - Math.min(190, tw * 0.36) - 24) / 3 < 84, sw = few ? Math.min(104, tw - mw - g2) : Math.min(104, (tw - mw - g2 * 3) / 3); let bx = x2 - mw; CARD.btn(bx, btnY, mw, 36, '以「' + f.n + '」開始', () => U.selStart(), { main: 1, fs: fitS('以「' + f.n + '」開始', mw - 34, 15, 11)[1] }); bx -= sw + g2; CARD.btn(bx, btnY, sw, 36, few ? '關清單' : shortL ? '勢力' : '其他勢力', () => { pp.pk = pp.pk === 'f' ? null : 'f'; V.selGo = 1; V.sc = Math.max(0, F.findIndex(q => q.id === V.pick) * 46 - 92); }, { fs: 14 }); if (!few) { bx -= sw + g2; CARD.btn(bx, btnY, sw, 36, shortL ? '讀檔' : '讀取存檔', () => X.panel({ k: 'load' }), { fs: 14 }); bx -= sw + g2; CARD.btn(bx, btnY, sw, 36, shortL ? '返回' : '返回首頁', () => TK.exit(), { fs: 14 }); }
      if (open) { const px = 8 + L; CARD.pickBox({ p: pp, k: 'f', t: '選擇勢力', head: '勢力', cols: [{ t: '領地', w: 46 }, { t: '武將', w: 46 }], sel: f.id, onSel: id => { V.pick = id; V.selGo = 1; }, rows: F.map(q => ({ id: q.id, n: q.n, sub: q.lead, ic: (x, y, s2) => M.crest(x + s2 / 2, y + s2 / 2, s2 / 2 - 2, q.col, M.crestOf(q.id)), v: [String(q.reg.length), String(D().H.filter(h => h.f === q.id).length)] })) }, px, T + 44, pw, Hh - T - 44 - 8 - B); } };
    /* 任命城主：先選城（人事 → 任命） */
    U.ext.v2pickcity = function (p) { const S0 = S(), f = pf(), n = p.n, hd = H(n), L = TK.sitesOf(f).filter(id => S0.X[id].city); if (!L.includes(p.sel)) p.sel = L.find(id => id === hd.at) || L[0];
      const x = S0.X[p.sel], here = p.sel === hd.at, eta = here ? 0 : TK.moveEta(hd.at, p.sel);
      CARD.split({ scene: 'hall', cul: cul(p.sel), title: '任命城主', seal: '令', sub: n, stats: [['所在', M.siteName(hd.at)]], head: '城', cols: [{ t: '現任城主', w: 110 }, { t: '路程', w: 70 }],
        rows: L.map(id => ({ id, n: M.siteName(id), sub: S0.X[id].cap ? '主城' : '分城', ict: '城', icc: RED, v: [S0.X[id].lord || ['空缺', RED], id === hd.at ? ['同城', '#2e7d32'] : TK.moveEta(hd.at, id) + ' 回合'] })), sel: p.sel, onSel: id => { p.sel = id; }, det: p.det, onDet: v => { p.det = v; },
        right: (x2, y, w, h, bot) => bustAt(n, x2, y, w, h, bot), rtitle: M.siteName(p.sel), tag: n,
        detail: (x2, y, w, h) => { CARD.kv(x2, y, w, [['現任', x.lord || '空缺', x.lord ? NAVY : RED], ['候選', n], ['路程', here ? '同城，可直接任命' : eta + ' 回合（要先調任）', here ? '#2e7d32' : RED], ['方式', x.cap ? '主城由主公直轄' : '分城，任命後可設委任']], 30); },
        hint: here ? '同城可直接任命' : '外地武將要先調任，到任後才能任命', act: here ? ['前往任命', () => { U.V.pnl = { k: 'v2lord', id: p.sel, pick: n, back: p }; }] : ['先調任', () => { U.V.pnl = { k: 'v2hmove', n, to: p.sel, back: p }; }], back: () => { U.V.pnl = p.back || null; } }); };

    /* ---------- r3.826：特性圖示（u2_tr_01～30 依 traits.json gen 順序；專屬特性共用 u2_tr_sp） ---------- */
    /* r3.826：拉桿（點軌道直接設值；兩端 －／＋ 微調）。數量：每格 step */
    CARD.slider = function (x, y, w, h, v, lo, hi, step, set) { const c = ctx(), d = h, tx = x + d + 4, tw = w - d * 2 - 8, k = (v - lo) / Math.max(1, hi - lo), ky = y + h / 2;
      CARD.rbtn(x, y, d, '－', () => set(Math.max(lo, v - step)), v <= lo); CARD.rbtn(x + w - d, y, d, '＋', () => set(Math.min(hi, v + step)), v >= hi, 1);
      if (!U2.draw('u2_slider_track', tx, ky - 7, tw, 14)) { c.fillStyle = 'rgba(90,60,30,.3)'; G.rr(tx, ky - 4, tw, 8, 4); c.fill(); } c.fillStyle = 'rgba(184,53,42,.35)'; G.rr(tx + 3, ky - 3, Math.max(0, (tw - 6) * k), 6, 3); c.fill();
      const kx = tx + 6 + (tw - 12) * k; if (!U2.draw('u2_slider_knob', kx - 11, ky - 11, 22, 22)) { c.fillStyle = RED; c.beginPath(); c.arc(kx, ky, 9, 0, 7); c.fill(); c.strokeStyle = GOLD; c.lineWidth = 2; c.stroke(); }
      G.txt(String(v), kx, y - 6, 13, INK, 'center', G.FONT, 900);
      X.push({ x: tx, y: y - 6, w: tw, h: h + 12, t: 'slider', f: pt => { if (!pt) return; const r = Math.max(0, Math.min(1, (pt.x - tx - 6) / (tw - 12))); set(Math.round((lo + r * (hi - lo)) / step) * step); } }); };
    CARD.itIc = (t, x, y, s) => { const q = TK.itOf(t) || {}, rk = { 神器: 'god', 名物: 'mei', 珍品: 'chin' }[q.r], L = ((D().IT || {}).list || []).filter(e => e.r === q.r), i = L.findIndex(e => e.n === t);   /* r3.826：名物圖 u2_it_<god|mei|chin>_NN（依 items.json 同稀有度順序）＋稀有度底章 */
      if (rk) U2.draw('u2_it_r_' + rk, x, y, s, s); if (rk && i >= 0 && U2.draw('u2_it_' + rk + '_' + String(i + 1).padStart(2, '0'), x + s * 0.08, y + s * 0.08, s * 0.84, s * 0.84)) return true; G.txt((q.r || '名').slice(0, 1), x + s / 2, y + s / 2, 15, RED, 'center', G.FONT_S, 900); return false; };
    CARD.trIc = (t, x, y, s) => { const i = (D().TR.gen || []).findIndex(q => q.n === t), k = i >= 0 ? 'u2_tr_' + String(i + 1).padStart(2, '0') : 'u2_tr_sp'; if (U2.draw(k, x, y, s, s)) return true; const q = TK.trOf(t) || {}; G.txt((q.c || '特').slice(0, 1), x + s / 2, y + s / 2, 15, RED, 'center', G.FONT_S, 900); return false; };
    /* ---------- 學習（C 版型：左特性清單、右武將大圖＋說明） ---------- */
    U.ext.v2learn = function (p) { const S0 = S(), f = pf(), n = p.n, hd = H(n); if (!hd || hd.f !== f) { U.V.pnl = p.back || null; return; } p.tab = p.tab || 'new'; const fs = S0.F[f], TRD = D().TR;
      const ok = TK.canLearnAt(n), full = hd.tr.length >= TRD.max, cost = TK.learnCost(n), turns = TK.learnT(n);
      const L = p.tab === 'own' ? hd.tr.slice() : TRD.gen.filter(q => !hd.tr.includes(q.n)).sort((a, b) => (TK.learnOk(n, b.n) === true) - (TK.learnOk(n, a.n) === true)).map(q => q.n);
      if (!L.includes(p.sel)) p.sel = L[0] || null; const t = p.sel, q = t && TK.trOf(t), why = t && p.tab === 'new' ? TK.learnOk(n, t) : true;
      const rows = L.map(k => { const r = TK.trOf(k) || {}, w2 = p.tab === 'new' ? TK.learnOk(n, k) : true; return { id: k, n: k, sub: r.c || '專屬', stIc: p.tab === 'new' && w2 !== true ? 'u2_st_lock' : null, ic: (x, y, s2) => CARD.trIc(k, x, y, s2), v: [p.tab === 'own' ? (r.c === '特殊' || !r.c ? ['專屬', '#8a5a12'] : '一般') : w2 === true ? ['可學', '#2e7d32'] : [X.fit(String(w2), 96, 12), RED]] }; });
      const bad = !ok ? '所在的城沒有研究所或校場' : full ? '特性已滿，先遺忘一個' : hd.busy || hd.arm ? '武將本回合已行動' : hd.learn ? '正在學習中' : !fs.cmd ? '命令不足' : fs.res.gold < cost ? '金不足' : null;
      let act = null, hint = '';
      if (t && p.tab === 'new') { act = ['學習', () => { if (X.res(TK.learn(f, n, t))) { X.toast(n + ' 開始學習「' + t + '」'); U.V.pnl = p.back || null; } }, { off: why !== true || !!bad, why: why !== true ? String(why) : bad }]; hint = bad || ('金 ' + cost + '・' + turns + ' 回合'); }
      else if (t) { const sp = !q || q.c === '特殊'; act = ['遺忘', () => { if (X.res(TK.forget(f, n, t))) { X.toast('遺忘「' + t + '」'); p.sel = null; } }, { off: sp, why: '專屬特性不能遺忘' }]; hint = sp ? '專屬特性不能遺忘' : '遺忘後可再學新的'; }
      CARD.split({ scene: 'hall', cul: cul(hd.at), title: '學習', seal: '學', sub: n, stats: [['特性', hd.tr.length + '／' + TRD.max], ['金', Math.floor(fs.res.gold)]],
        tabs: [['new', '可學特性'], ['own', '現有 ' + hd.tr.length]], tab: p.tab, onTab: k => { p.tab = k; p.sel = null; p.det = false; },
        head: '特性', cols: [{ t: p.tab === 'own' ? '種類' : '條件', w: 110 }], rows, sel: t, onSel: id => { p.sel = id; }, det: p.det, onDet: v => { p.det = v; }, empty: p.tab === 'own' ? '還沒有特性' : '沒有可學的特性',
        right: (x2, y, w, h, bot) => bustAt(n, x2, y, w, h, bot), rtitle: n + '　Lv ' + hd.lv, tag: n,
        detail: (x2, y, w, h) => { if (!t) return; CARD.trIc(t, x2, y, 40); G.txt(t, x2 + 50, y + 20, 18, INK, 'left', G.FONT_S, 900); G.txt((q && q.c) || '專屬', x2 + w, y + 20, 13, SUB, 'right', G.FONT_S, 900);
          const c = ctx(); c.font = `800 ${13 * G.FS()}px ${G.FONT_S}`; const ls = CARD.lines((q && q.d) || '', w); ls.slice(0, 3).forEach((s2, i) => G.txt(s2, x2, y + 56 + i * 19, 13, NAVY, 'left', G.FONT_S, 800));
          if (p.tab === 'new') CARD.kv(x2, y + h - 56, w, [['條件', why === true ? '符合' : String(why), why === true ? '#2e7d32' : RED], ['費用', '金 ' + cost + '・' + turns + ' 回合']], 26); },
        hint, act, back: () => { U.V.pnl = p.back || null; } }); };
    /* ---------- 訪才（C 版型：左使者清單、右在野武將大圖） ---------- */
    U.ext.v2visit = function (p) { const S0 = S(), f = pf(), n = p.n, hd = H(n); if (!hd || hd.f) { U.V.pnl = p.back || null; return; }
      const L = TK.heroesOf(f).filter(q => !H(q).arm && !H(q).cap).sort((a, b) => (H(a).busy - H(b).busy) || TK.visitRate(f, b, n) - TK.visitRate(f, a, n)); if (!L.includes(p.sel)) p.sel = L[0] || null; const e = p.sel;
      const rt = e => Math.round(TK.visitRate(f, e, n) * 100), rc = r => r >= 60 ? '#2e7d32' : r >= 35 ? '#8a5a12' : RED, tried = hd.tried === S0.t;
      const rows = L.map(q => { const b = H(q).busy, r = rt(q); return { id: q, n: q, sub: M.siteName(H(q).at) || '', ic: (x, y, s2) => TK.PORT.draw(q, x, y, s2, s2), v: [String(TK.hs(q)[4]), b ? ['已行動', SUB] : [r + '%', rc(r)]] }; });
      const st = TK.hs(n), go = () => { if (TK.NEGO) { TK.NEGO.open('hire', { t: n, env: e }); return; } const r = TK.visit(f, e, n); if (r === true) { X.toast(n + ' 加入我方'); U.V.pnl = Object.assign(p.back || {}, { tab: 'mine', sel: n }); } else if (r === false) { X.toast(n + ' 婉拒了'); U.V.pnl = p.back || null; } else X.toast(r); };
      CARD.split({ scene: 'hall', cul: cul(hd.at), title: '訪才', seal: '訪', sub: n, stats: [['最後出現', M.siteName((hd.kn && hd.kn[f] && hd.kn[f].at) || hd.at)], ['命令', S0.F[f].cmd]],
        head: '使者', cols: [{ t: '魅力', w: 60 }, { t: '成功率', w: 80 }], rows, sel: e, onSel: id => { p.sel = id; }, det: p.det, onDet: v => { p.det = v; }, empty: '沒有可派的武將',
        right: (x2, y, w, h, bot) => bustAt(n, x2, y, w, h, bot), rtitle: '在野　' + n, tag: n,
        detail: (x2, y, w, h) => { const tr = (hd.tr || [])[0]; CARD.kv(x2, y, w, [['能力', '統 ' + st[0] + '・武 ' + st[1] + '・智 ' + st[2]], ['特性', tr || '—', tr ? RED : SUB], ['使者', e || '—'], ['成功率', e ? (H(e).busy ? '本回合已行動' : rt(e) + '%') : '—', e && !H(e).busy ? rc(rt(e)) : SUB]], 30); },
        hint: tried ? '本回合已經拜訪過' : '魅力越高越容易說動', act: ['派遣', go, { off: !e || !!H(e).busy || tried || !S0.F[f].cmd, why: tried ? '本回合已經拜訪過' : !e ? '沒有使者' : H(e).busy ? '本回合已行動' : '命令不足' }], back: () => { U.V.pnl = p.back || null; } }); };

    /* ---------- 外交（C 版型：左勢力清單、右勢力主大圖＋關係＋8 種交涉） ---------- */
    const DACT = [['gift', '送禮', 'gift'], ['ally', '同盟', 'ally'], ['truce', '停戰', 'truce'], ['trade', '通商', 'trade'], ['split', '離間', 'split'], ['sur', '勸降', 'yield'], ['help', '請兵', 'ask'], ['break', '毀約', 'break']];
    const RELC2 = { al: '#3b6d11', tr: '#3a5a8a', war: '#b8352a', nt: '#5a4a3a' }, frC = v => (v >= 70 ? '#2e7d32' : v >= 50 ? '#8a5a12' : RED);
    const crestAt = (g, x, y, r) => { if (TK.MAP.crest) TK.MAP.crest(x, y, r, D().FB[g].col, TK.MAP.crestOf(g)); };
    U.ext.v2dipl = function (p) { const S0 = S(), me = pf(), fs = S0.F[me], nb = new Set(TK.neighbors(me));
      const L = Object.keys(S0.F).filter(g => g !== me && S0.F[g].alive).sort((a, b) => (nb.has(b) - nb.has(a)) || TK.rel(me, b).fr - TK.rel(me, a).fr); if (!L.includes(p.sel)) p.sel = L[0] || null; const g = p.sel, fd = g && D().FB[g];
      const rows = L.map(q => { const rl = TK.relOf(me, q), fr = TK.rel(me, q).fr; return { id: q, n: D().FB[q].n, sub: D().FB[q].lead + (nb.has(q) ? '・鄰國' : ''), ic: (x, y, s2) => crestAt(q, x + s2 / 2, y + s2 / 2, s2 / 2 - 2), v: [[rl.n, RELC2[rl.k]], [String(fr), frC(fr)]] }; });
      const go = a => { if (a === 'break') { if (X.res(TK.dip(me, g, 'break')) && !(TK.CL && TK.CL.scene && TK.CL.scene({ f: g, L: D().FB[me].lead, R: fd.lead, k: 'break' }))) X.toast('撕毀與' + fd.n + '的同盟'); return; } U.V.pnl = { k: 'dact', g, a, back: p }; };
      CARD.split({ scene: 'hall', cul: g ? cul(S0.F[g].capId) : 'jp', title: '外交', seal: '外', sub: '諸勢力', stats: [['命令', fs.cmd], ['金', Math.floor(fs.res.gold)]],
        head: '勢力', cols: [{ t: '關係', w: 70 }, { t: '友好', w: 56 }], rows, sel: g, onSel: id => { p.sel = id; }, det: p.det, onDet: v => { p.det = v; }, empty: '沒有其他勢力',
        right: (x2, y, w, h, bot) => { if (fd) bustAt(fd.lead, x2, y, w, h, bot); }, rtitle: fd ? fd.n + '　' + fd.lead : null, tag: fd ? fd.lead : null,
        detail: (x2, y, w, h) => { if (!g) return; const r = TK.rel(me, g), rl = TK.relOf(me, g), P = Math.max(1, TK.facPower(me)), Q = TK.facPower(g), cr = TK.cred(me, g), oth = Object.keys(S0.F).filter(q => q !== g && q !== me && S0.F[q].alive);
          CARD.kv(x2, y, w, [['關係', rl.n + (rl.left ? '（剩 ' + Math.ceil(rl.left / 36 * 10) / 10 + ' 年）' : ''), RELC2[rl.k]], ['國力', '對方 ×' + (Q / P).toFixed(2), Q > P ? RED : '#2e7d32'], ['友好・信用', r.fr + '・' + cr, frC(r.fr)], ['通商', r.pt ? '每回合金 +' + TK.ptGold(me, g) : '未通商', r.pt ? '#2e7d32' : SUB]], 24);
          const ly = y + 4 * 24 + 12; [['同盟', oth.filter(q => TK.allied(g, q))], ['交戰', oth.filter(q => TK.relOf(g, q).k === 'war')]].forEach(([t, A], j) => { const bx = x2 + j * (w / 2); G.txt(t, bx, ly, 13, INK, 'left', G.FONT_S, 900); A.slice(0, Math.floor((w / 2 - 44) / 22)).forEach((q, i) => crestAt(q, bx + 46 + i * 22, ly, 9)); if (!A.length) G.txt('—', bx + 42, ly, 13, SUB, 'left'); });
          const gap = 5, bw = (w - gap * 3) / 4, bh = 30, by0 = y + h - bh * 2 - gap; DACT.forEach(([a, t, ik], i) => { const ok = a === 'split' || a === 'gift' ? true : a === 'help' ? (TK.allied(me, g) ? true : '要先同盟') : TK.dipOk(me, g, a), bx = x2 + (i % 4) * (bw + gap), by = by0 + Math.floor(i / 4) * (bh + gap), off = ok !== true || !fs.cmd;
            CARD.btn(bx, by, bw, bh, t, () => go(a), { fs: 13, main: a === 'ally', off, why: ok !== true ? String(ok) : '命令不足', icon: bw >= 56 ? 'u2_dip_' + ik : null }); }); },
        hint: g ? (nb.has(g) ? '鄰國・' : '') + '勢力主 ' + fd.lead + '・城 ' + TK.citiesOf(g).length + '・武將 ' + TK.heroesOf(g).length : '', back: () => { U.V.pnl = p.back || null; } }); };

    /* ---------- 貿易（C 版型：分頁 市場／商人／通商／軍需；左品項、右明細與數量） ---------- */
    const RIC = { gold: 'icon_gold', food: 'icon_food', wood: 'icon_wood', stone: 'icon_stone', iron: 'icon_iron' }, RCOL = { food: '#9a7a2a', wood: '#5f8f3a', stone: '#6a6a7a', iron: '#3a5a8a' }, ICX = (k, x, y, s) => TK.KIT.icon(k, x + s / 2, y + s / 2, s - 6);
    U.ext.v2trade = function (p) { const S0 = S(), me = pf(), fs = S0.F[me], MK = S0.MK, MC = S0.MC, WI = ((D().N || {}).warItem || {}).list || {}; p.tab = p.tab || 'mk'; fs.wi = fs.wi || {};
      const q = p.q = Math.max(100, Math.min(5000, p.q || 100)), RK = { 神器: '#b8352a', 名物: '#854f0b', 珍品: '#3b6d11' }, ST5 = ['統率', '武力', '智力', '政治', '魅力'];
      let rows = [], cols = [], head = '', detail = null, act = null, sec = null, hint = '', empty = '';
      if (p.tab === 'mk') { head = '資源'; cols = [{ t: '買價', w: 70 }, { t: '持有', w: 76 }]; const ix = r => TK.MR.indexOf(r), dlt = r => { const pr = TK.mkPrice(r), l = MK.h.length > 1 ? MK.h[MK.h.length - 2][ix(r)] : pr; return pr - l; };
        rows = TK.MR.map(r => { const d = dlt(r); return { id: r, n: TK.RN[r], subIc: d > 0 ? 'u2_mk_up' : d < 0 ? 'u2_mk_down' : 'u2_mk_flat', sub: d > 0 ? '漲 ' + d : d < 0 ? '跌 ' + (-d) : '持平', ic: (x, y, s2) => ICX(RIC[r], x, y, s2), v: [String(TK.mkPrice(r)), String(Math.floor(fs.res[r] || 0))] }; }); if (!TK.MR.includes(p.sel)) p.sel = TK.MR[0];
        const r = p.sel, bc = TK.mkBuyCost(r, q), sg = TK.mkSellGain(r, q), has = Math.floor(fs.res[r] || 0);
        detail = (x2, y, w, h) => { ICX(RIC[r], x2, y, 40); G.txt(TK.RN[r], x2 + 50, y + 20, 18, INK, 'left', G.FONT_S, 900); G.txt('持有 ' + has, x2 + w, y + 20, 14, NAVY, 'right', G.FONT_S, 900);
          const c = ctx(), px = x2, py = y + 46, pw = w, ph = Math.max(30, h - 46 - 52), L2 = MK.h.map(v => v[ix(r)] / TK.MBASE[r] * 100); c.strokeStyle = 'rgba(90,74,58,.25)'; c.lineWidth = 1; c.strokeRect(px + .5, py + .5, pw - 1, ph - 1); { const lo0 = Math.min(90, ...L2) - 5, hi0 = Math.max(110, ...L2) + 5, yy = py + ph - (100 - lo0) / (hi0 - lo0) * ph; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(px, yy); c.lineTo(px + pw, yy); c.stroke(); c.setLineDash([]); }
          const lo = Math.min(90, ...L2) - 5, hi = Math.max(110, ...L2) + 5;   /* 依資料縮放，波動看得出來 */ if (L2.length > 1) { c.strokeStyle = RCOL[r]; c.lineWidth = 2; c.beginPath(); L2.forEach((v, j) => { const xx = px + pw * j / Math.max(1, L2.length - 1), yy = py + ph - (v - lo) / (hi - lo) * ph; j ? c.lineTo(xx, yy) : c.moveTo(xx, yy); }); c.stroke(); } G.txt('近 ' + MK.h.length + ' 回合', px + pw - 4, py + 10, 11, SUB, 'right');
          const ay = py + ph + 8, d = 30; CARD.slider(x2, ay, d * 2 + 60, d, q, 100, 5000, 100, v => { p.q = v; });
          CARD.kv(x2 + d * 2 + 76, ay - 6, w - d * 2 - 76, [['買入花費', '金 ' + bc, fs.res.gold >= bc ? NAVY : RED], ['賣出所得', '金 ' + sg, has >= q ? NAVY : SUB]], 22); };
        act = ['買入 ' + q, () => X.res(TK.mkBuy(me, r, q)), { off: fs.res.gold < bc, why: '金不足' }]; sec = ['賣出 ' + q, () => X.res(TK.mkSell(me, r, q)), { off: has < q, why: TK.RN[r] + '不足' }]; hint = '一次最多 5000；買多會漲、賣多會跌'; }
      else if (p.tab === 'mc') { head = '商品'; cols = [{ t: '等級', w: 60 }, { t: '價格', w: 76 }]; const L = MC ? MC.goods : []; if (!L.find(g => g.n === p.sel)) p.sel = L[0] ? L[0].n : null; empty = MC ? '商品都賣完了' : '這一季沒有商人來';
        rows = L.map(g => { const it = TK.itOf(g.n); return { id: g.n, n: g.n, sub: ST5[it.st] + ' +' + it.v, ic: (x, y, s2) => CARD.itIc(g.n, x, y, s2), v: [[it.r, RK[it.r]], [String(g.price), fs.res.gold >= g.price ? NAVY : RED]] }; });
        const g = L.find(e => e.n === p.sel); if (g) { const it = TK.itOf(g.n); detail = (x2, y, w, h) => { CARD.itIc(g.n, x2, y, 44); G.txt(g.n, x2 + 52, y + 18, 18, INK, 'left', G.FONT_S, 900); G.txt(it.r, x2 + w, y + 18, 14, RK[it.r], 'right', G.FONT_S, 900); const c = ctx(); c.font = `800 ${13 * G.FS()}px ${G.FONT_S}`; CARD.lines(it.d || '', w).slice(0, 3).forEach((s2, i) => G.txt(s2, x2, y + 60 + i * 19, 13, NAVY, 'left', G.FONT_S, 800));
          CARD.kv(x2, y + h - 80, w, [['效果', ST5[it.st] + ' +' + it.v, RK[it.r]], ['價格', '金 ' + g.price, fs.res.gold >= g.price ? NAVY : RED], ['停留', MC.until - S0.t > 1 ? (MC.until - S0.t) + ' 回合' : '本回合離開']], 26); };
          act = ['購買', () => { if (X.res(TK.mcBuy(me, g.n))) X.toast('買下 ' + g.n); }, { off: fs.res.gold < g.price, why: '金不足' }]; } hint = MC ? '名物買下後放進倉庫，可賞賜武將' : ''; }
      else if (p.tab === 'wi') { head = '軍需'; cols = [{ t: '價格', w: 70 }, { t: '持有', w: 60 }]; const ks = Object.keys(WI); if (!ks.includes(p.sel)) p.sel = ks[0] || null; empty = '沒有軍需';
        rows = ks.map(k => ({ id: k, n: WI[k].n, sub: X.fit(WI[k].d || '', 150, 11), ict: '需', icc: '#8a5a12', v: [String(WI[k].p), [String(fs.wi[k] || 0), fs.wi[k] ? '#2e7d32' : SUB]] }));
        const k = p.sel, d = k && WI[k], n = k ? fs.wi[k] || 0 : 0; if (d) { detail = (x2, y, w, h) => { G.txt(d.n, x2, y + 18, 18, INK, 'left', G.FONT_S, 900); const c = ctx(); c.font = `800 ${13 * G.FS()}px ${G.FONT_S}`; CARD.lines(d.d || '', w).slice(0, 4).forEach((s2, i) => G.txt(s2, x2, y + 48 + i * 19, 13, NAVY, 'left', G.FONT_S, 800)); CARD.kv(x2, y + h - 54, w, [['價格', '金 ' + d.p, fs.res.gold >= d.p ? NAVY : RED], ['持有', n + '／9']], 26); };
          act = ['購買', () => { fs.res.gold -= d.p; fs.wi[k] = n + 1; X.toast('買了' + d.n); }, { off: fs.res.gold < d.p || n >= 9, why: fs.res.gold < d.p ? '金不足' : '最多 9 個' }]; } hint = '出陣時選 2 種帶進合戰，用了才扣'; }
      else { head = '通商'; cols = [{ t: '種類', w: 60 }, { t: '每回合', w: 80 }]; const P = TK.ptList(me), R = TK.routes(me), inc = TK.tradeIncome(me); empty = TK.ports(me) ? '還沒有通商對象或商路' : '沒有港口，也沒有商路';
        rows = P.map(g => ({ id: 'p:' + g, n: D().FB[g].n, sub: '港口通商', ic: (x, y, s2) => crestAt(g, x + s2 / 2, y + s2 / 2, s2 / 2 - 2), v: ['通商', ['金 +' + TK.ptGold(me, g), '#2e7d32']] })).concat(R.map((r, i) => ({ id: 'r:' + i, n: r.regs.map(e => D().R[e].n).join('・'), sub: '城 ' + r.cities + '・區 ' + r.regs.length, ict: '路', icc: '#8a5a12', v: ['商路', ['金 +' + r.gold, '#2e7d32']] })));
        if (!rows.find(e => e.id === p.sel)) p.sel = rows[0] ? rows[0].id : '_'; detail = (x2, y, w, h) => CARD.kv(x2, y, w, [['港口通商', '每回合金 +' + inc.port, '#2e7d32'], ['商路', '每回合金 +' + inc.route, '#2e7d32'], ['港口', (TK.ports(me) || 0) + ' 處'], ['通商對象', P.length + ' 家']], 30); hint = '到外交頁和其他勢力談通商'; act = ['前往外交', () => { U.V.pnl = { k: 'v2dipl', back: p }; }]; }
      CARD.split({ scene: 'hall', cul: 'jp', title: '貿易', seal: '商', sub: { mk: '市場', mc: '商人', rt: '通商', wi: '軍需' }[p.tab], stats: [['金', Math.floor(fs.res.gold)], ['糧', Math.floor(fs.res.food)]],
        tabs: [['mk', '市場'], ['mc', '商人' + (MC && MC.goods.length ? ' ' + MC.goods.length : '')], ['rt', '通商'], ['wi', '軍需']], tab: p.tab, onTab: k => { p.tab = k; p.sel = null; p.det = false; },
        head, cols, rows, sel: p.sel, onSel: id => { p.sel = id; }, det: p.det, onDet: v => { p.det = v; }, empty, rtitle: { mk: '匯率', mc: '商人', rt: '通商收入', wi: '軍需' }[p.tab], detail, hint, act, sec, back: () => { U.V.pnl = p.back || null; } }); };

    /* ---------- 情報（C 版型：分頁 勢力／排行／年表／我方） ---------- */
    U.ext.v2intel = function (p) { const S0 = S(), me = pf(), IN = TK.INTEL; p.tab = p.tab || 'fac'; const sea = D().N.seasons;
      let rows = [], cols = [], head = '', detail = null, right = null, rtitle = null, tagN = null, hint = '', act = null, empty = '';
      if (p.tab === 'fac') { const L = IN.alive().sort((a, b) => (b === me) - (a === me) || TK.sitesOf(b).length - TK.sitesOf(a).length); if (!L.includes(p.sel)) p.sel = L[0] || null; head = '勢力'; cols = [{ t: '城', w: 44 }, { t: '兵力', w: 64 }, { t: '關係', w: 70 }];
        rows = L.map(g => { const st = IN.stat(g), sn = IN.seen(g), rl = g === me ? null : TK.relOf(me, g); return { id: g, n: D().FB[g].n, sub: D().FB[g].lead || '', ic: (x, y, s2) => crestAt(g, x + s2 / 2, y + s2 / 2, s2 / 2 - 2), v: [sn ? String(st.city) : '？', sn ? String(st.tr) : '？', rl ? [rl.n, RELC2[rl.k]] : ['我方', '#8a5a12']] }; });
        const g = p.sel, fd = g && D().FB[g]; if (g) { const st = IN.stat(g), sn = IN.seen(g), v = q => sn ? String(q) : '？';
          right = (x2, y, w, h, bot) => bustAt(fd.lead, x2, y, w, h, bot); rtitle = fd.n + '　' + fd.lead; tagN = fd.lead;
          detail = (x2, y, w, h) => CARD.kv(x2, y, w, [['城・據點', v(st.city) + '・' + v(st.site)], ['兵力', v(st.tr) + ' 隊'], ['武將', v(st.hero) + ' 名'], ['金・糧', v(st.gold) + '・' + v(st.food)], ['關係', g === me ? '我方' : TK.relOf(me, g).n + '・友好 ' + Math.round(TK.rel(me, g).fr), g === me ? '#8a5a12' : RELC2[TK.relOf(me, g).k]]], Math.min(34, h / 5));
          hint = sn ? (g === me ? '我方勢力' : '目前看得到的情報') : '沒有視野，看不到詳細數字'; if (g !== me) act = ['外交', () => { U.V.pnl = { k: 'v2dipl', sel: g, back: p }; }]; } }
      else if (p.tab === 'rank') { const L = IN.alive(), C2 = [['site', '領地', f => TK.sitesOf(f).length], ['tr', '兵力', f => IN.stat(f).tr], ['inc', '收入', f => { const o = TK.factionIncome(f); return o.gold + o.food; }], ['hero', '武將', f => TK.heroesOf(f).length]]; if (!C2.find(q => q[0] === p.sel)) p.sel = 'site'; head = '項目'; cols = [{ t: '我方名次', w: 90 }];
        if (!p._rk || p._rk.t !== S0.t || G.t - p._rk.g > 30 || G.t < p._rk.g) p._rk = { t: S0.t, g: G.t, m: new Map() };   /* r3.826 效能：排行半秒算一次，不每格重算 */
        const rk = fn => { const k = String(fn), c0 = p._rk.m.get(k); if (c0) return c0; const all = L.map(f => [f, fn(f)]).sort((a, b) => b[1] - a[1]), r = { all, me: all.findIndex(q => q[0] === me) + 1 }; p._rk.m.set(k, r); return r; };
        rows = C2.map(([k, t, fn]) => ({ id: k, n: t, sub: '天下 ' + L.length + ' 家', ict: t.slice(0, 1), icc: '#8a5a12', v: [['第 ' + rk(fn).me + ' 名', rk(fn).me <= 3 ? '#2e7d32' : NAVY]] }));
        const cc = C2.find(q => q[0] === p.sel), R2 = rk(cc[2]); detail = (x2, y, w, h) => { const top = R2.all.filter(q => IN.seen(q[0])).slice(0, Math.max(3, Math.floor((h - 30) / 30))), mx = Math.max(1, ...top.map(q => q[1])), c = ctx();
          G.txt(cc[1] + '排行（看得到的勢力）', x2, y + 12, 15, INK, 'left', G.FONT_S, 900); top.forEach(([f, v2], i) => { const yy = y + 36 + i * 30, fb = D().FB[f], r2 = R2.all.findIndex(q => q[0] === f) + 1, bw = (w - 170) * v2 / mx;
            G.txt(r2 + '', x2 + 10, yy + 10, 14, r2 <= 3 ? RED : SUB, 'center', G.FONT_S, 900); crestAt(f, x2 + 34, yy + 10, 9); G.txt(X.fit(fb.n, 80, 13), x2 + 48, yy + 10, 13, f === me ? '#8a5a12' : INK, 'left', G.FONT_S, 900); c.fillStyle = TK.MAP.hexA(fb.col, 0.85); c.fillRect(x2 + 134, yy + 3, Math.max(2, bw), 14); G.txt(String(Math.round(v2)), x2 + 140 + bw, yy + 10, 12, SUB, 'left', G.FONT, 900); }); };
        hint = '我方　' + cc[1] + ' 天下第 ' + R2.me + ' 名'; }
      else if (p.tab === 'chron') { const L = (S0.CH || []).slice(-60).reverse(); head = '大事'; cols = [{ t: '時間', w: 110 }]; empty = '天下還算太平';
        rows = L.map((e, i) => ({ id: i, n: X.fit(e.s, 200, 13), sub: '', ict: '事', icc: RED, v: ['第 ' + TK.year(e.t) + ' 年 ' + sea[TK.season(e.t)]] })); if (p.sel == null || p.sel >= L.length) p.sel = L.length ? 0 : null; const e = p.sel != null && L[p.sel];
        if (e) detail = (x2, y, w, h) => { G.txt('第 ' + TK.year(e.t) + ' 年 ' + sea[TK.season(e.t)], x2, y + 12, 14, SUB, 'left', G.FONT_S, 900); const c = ctx(); c.font = `900 ${16 * G.FS()}px ${G.FONT_S}`; CARD.lines(e.s, w).slice(0, 5).forEach((s2, i) => G.txt(s2, x2, y + 44 + i * 26, 16, INK, 'left', G.FONT_S, 900)); };
        hint = '最近 ' + L.length + ' 件'; }
      else { const ids = TK.sitesOf(me).sort((a, b) => (S0.X[b].city - S0.X[a].city) || (S0.X[b].cap ? 1 : 0) - (S0.X[a].cap ? 1 : 0)), tot = TK.factionIncome(me), up = TK.upkeepOf(me), pay = TK.payOf ? TK.payOf(me) : 0, pe = D().N.mil.payEvery || 3; head = '據點'; cols = [{ t: '金', w: 56 }, { t: '糧', w: 56 }, { t: '駐軍', w: 70 }];
        if (!ids.includes(p.sel)) p.sel = ids[0] || null; rows = ids.map(id => { const x = S0.X[id], o = TK.siteIncome(id), n = TK.teams(x.tr), cp = TK.garCap(x); return { id, n: M.siteName(id), sub: x.cap ? '主城' : x.city ? '分城' : '據點', ict: x.city ? '城' : '據', icc: x.city ? RED : SUB, v: [o.gold ? String(o.gold) : '—', o.food ? String(o.food) : '—', [n + '／' + cp, n > cp ? RED : NAVY]] }; });
        const id = p.sel, x = id && S0.X[id]; if (x) { const o = TK.siteIncome(id); detail = (x2, y, w, h) => { CARD.kv(x2, y, w, [['金・糧', (o.gold || 0) + '・' + (o.food || 0)], ['木・石・鐵', (o.wood || 0) + '・' + (o.stone || 0) + '・' + (o.iron || 0)], ['駐軍', TK.teams(x.tr) + '／' + TK.garCap(x) + ' 隊'], ['治安', x.city ? Math.round(x.dev.sec) : '—', x.city && x.dev.sec < 30 ? RED : NAVY]], 28);
            CARD.kv(x2, y + h - 84, w, [['全境收入', '金 +' + tot.gold + '・糧 +' + tot.food, '#2e7d32'], ['駐軍糧耗', '−' + up, RED], ['兵餉／' + pe + ' 回合', '−' + pay, S0.F[me].res.gold < pay ? RED : NAVY]], 28); };
          act = ['前往', () => { U.V.pnl = null; if (U.goRegion) U.goRegion(D().S[id].r); }]; } hint = '糧淨收 ' + ((tot.food - up) >= 0 ? '+' : '') + (tot.food - up); }
      CARD.split({ scene: 'hall', cul: 'jp', title: '情報', seal: '情', sub: { fac: '勢力一覽', rank: '排行', chron: '年表', mine: '我方總覽' }[p.tab], stats: [['第 ' + TK.year(S0.t) + ' 年', sea[TK.season(S0.t)]]],
        tabs: [['fac', '勢力'], ['rank', '排行'], ['chron', '年表'], ['mine', '我方']], tab: p.tab, onTab: k => { p.tab = k; p.sel = null; p.det = false; },
        head, cols, rows, sel: p.sel, onSel: id => { p.sel = id; }, det: p.det, onDet: v => { p.det = v; }, empty, right, rtitle, tag: tagN, detail, hint, act, back: () => { U.V.pnl = p.back || null; } }); };

    /* ---------- 研發（C 版型：分頁＝五支＋專屬；左科技清單（依階）、右說明） ---------- */
    CARD.techIc = (q, x, y, s) => { if (q.br !== 'fac') { const i = D().T.list.filter(e => e.br === q.br).indexOf(q); if (i >= 0 && U2.draw('u2_tech_' + q.br + '_' + String(i + 1).padStart(2, '0'), x, y, s, s)) return true; } const k = TK.techIcon && TK.techIcon(q.br, q.fac); return !!(k && TK.KIT.icon(k, x + s / 2, y + s / 2, s - 4)); };
    /* 政策（v5）：左清單（目前等級、下次費用）、右說明；提高／降低，跟兵餉同一天付費後生效 */
    U.ext.v2pol = function (p) { const f = pf(), fs = S().F[f], L = TK.polList(), pe = D().N.mil.payEvery || 3; if (!L.find(q => q.k === p.sel)) p.sel = L[0].k; const q = L.find(e => e.k === p.sel), lv = TK.polLv(f, q.k), ln = TK.polLv(f, q.k, 1), mx = q.c.length, now = TK.polCost(f), nx = TK.polCost(f, 1), left = pe - S().t % pe;
      const fv = (e, i) => (i ? '+' + (e.u === '%' ? Math.round(e.v[i - 1] * 100) + '%' : e.v[i - 1] + (e.u ? ' ' + e.u : '')) : '—');
      CARD.split({ scene: 'council', cul: 'jp', title: '政策', seal: '政', sub: '每 ' + pe + ' 回合付費', stats: [['金', Math.floor(fs.res.gold)], ['下次付', nx + ' 金', nx > fs.res.gold ? '#ff9a8a' : null], ['還有', left + ' 回合']],
        tabs: D().T.br.map(([k, n]) => [k, n]).concat([['pol', '政策']]), tab: 'pol', onTab: k => { if (k !== 'pol') U.V.pnl = { k: 'v2tech', br: k, back: p.back }; }, head: '政策', cols: [{ t: '等級', w: 70 }, { t: '效果', w: 76 }, { t: '費用', w: 70 }],
        rows: L.map(e => { const a = TK.polLv(f, e.k), b = TK.polLv(f, e.k, 1); return { id: e.k, n: e.n, sub: e.d, ict: '政', icc: a ? '#2e7d32' : SUB, v: [[a === b ? 'Lv' + a : 'Lv' + a + '→' + b, a === b ? NAVY : '#8a5a12'], fv(e, b), b ? String(e.c[b - 1]) : '—'] }; }), sel: p.sel, onSel: k => { p.sel = k; }, det: p.det, onDet: v => { p.det = v; },
        rtitle: q.n, detail: (x2, y, w, h) => { G.txt(q.d + '提高', x2, y + 10, 14, INK, 'left', G.FONT_S, 900); CARD.kv(x2, y + 26, w, q.c.map((c, i) => ['Lv' + (i + 1) + '　' + fv(q, i + 1), c + ' 金', i + 1 === ln ? '#2e7d32' : i + 1 === lv ? '#8a5a12' : NAVY]), Math.min(30, (h - 30) / q.c.length)); },
        hint: lv === ln ? (nx > fs.res.gold ? '金不夠付，到時政策會全部停止' : '目前費用 ' + now + ' 金') : left + ' 回合後付費，付完才生效', sec: ['降低', () => { TK.setPol(f, q.k, ln - 1); }, { off: ln <= 0, why: '還沒有實施' }], act: ['提高', () => { TK.setPol(f, q.k, ln + 1); }, { off: ln >= mx, why: '已達最高等級' }], back: () => { U.V.pnl = p.back || null; } }); };
    U.ext.v2tech = function (p) { if (p.br === 'pol') { U.V.pnl = { k: 'v2pol', back: p.back || null }; return; } const S0 = S(), F0 = pf(), fs = S0.F[F0], T = D().T, BR = T.br, gain = TK.rpGain(F0), TN = '一二三四五', c = ctx(); p.br = p.br || 'nai'; p.selB = p.selB || {};   /* r3.826：技術系譜（樹狀）——分階欄、同階共用連線、圓形節點、鎖頭角標 */
      let L = T.list.filter(q => q.br === p.br); if (p.br === 'fac') L = L.filter(q => q.fac === F0).concat(L.filter(q => q.fac !== F0)); else L = L.slice().sort((a, b) => a.t - b.t);
      if (!L.find(q => q.n === p.sel)) p.sel = p.selB[p.br] && L.find(q => q.n === p.selB[p.br]) ? p.selB[p.br] : L[0] ? L[0].n : null; p.selB[p.br] = p.sel; const q = p.sel && TK.techOf(p.sel), st = q && TK.techState(F0, q.n);
      const stv = s2 => s2.k === 'lock' ? ['未解鎖', SUB] : s2.k === 'run' ? ['研發中', '#3a5a8a'] : s2.k === 'max' ? ['已滿級', '#8a5a12'] : ['可研發', '#2e7d32'];
      const sl = TK.techSlots(F0), run = fs.rs || [], full = run.length >= sl, nar = G.LW < 700;
      const node = (e, cx, cy, ns, mw) => { mw = mw || ns * 1.5; const s2 = TK.techState(F0, e.n), on = e.n === p.sel, lock = s2.k === 'lock';
        if (!U2.draw(on ? 'u2_node_ring_on' : 'u2_node_ring', cx - ns / 2, cy - ns / 2, ns, ns)) { c.fillStyle = '#f3e6c8'; c.beginPath(); c.arc(cx, cy, ns / 2, 0, 7); c.fill(); c.strokeStyle = on ? RED : 'rgba(110,70,30,.7)'; c.lineWidth = on ? 3 : 1.4; c.stroke(); }
        if (lock) c.globalAlpha = 0.55; CARD.techIc(e, cx - ns * 0.36, cy - ns * 0.36, ns * 0.72); c.globalAlpha = 1;
        if (lock && !U2.draw('u2_node_lock', cx + ns * 0.18, cy + ns * 0.18, ns * 0.32, ns * 0.32)) G.txt('鎖', cx + ns * 0.34, cy + ns * 0.34, 10, SUB, 'center', G.FONT_S, 900);
        if (s2.k === 'run') U2.draw(s2.r.p >= TK.techCost(F0, e.n, s2.r.to).rp ? 'u2_st_pending' : 'u2_st_research', cx + ns * 0.16, cy - ns * 0.5, ns * 0.34, ns * 0.34);   /* 點數已足＝待結算 */
        for (let k = 0; k < 3; k++) { c.fillStyle = k < s2.lv ? '#c9a45c' : 'rgba(90,74,58,.3)'; c.beginPath(); c.arc(cx - 8 + k * 8, cy + ns / 2 + 4, 2.4, 0, 7); c.fill(); }
        G.txt(X.fit(e.n, mw - 4, 13), cx, cy + ns / 2 + 16, 13, on ? RED : lock ? SUB : INK, 'center', G.FONT_S, 900);
        X.push({ x: cx - Math.min(ns * 0.7, mw / 2), y: cy - ns / 2 - 2, w: Math.min(ns * 1.4, mw), h: ns + 26, t: 'node_' + e.n, f: () => { p.sel = e.n; p.selB[p.br] = e.n; if (nar) p.det = true; } }); };
      const tree = (ix, y0, iw, ih) => { if (p.br === 'fac') { const cols = nar ? 4 : 5, cw = iw / cols, ns = Math.min(54, cw * 0.56), rh = ns + 34, rows = Math.ceil(L.length / cols);
          X.scrollBox(ix - 4, y0, iw + 8, ih, rows * rh + 8, oy => { const r0 = X.reg(); L.forEach((e, k) => { const cx = ix + (k % cols + 0.5) * cw, cy = y0 + 6 + Math.floor(k / cols) * rh + ns / 2 - oy; if (cy + ns < y0 || cy - ns > y0 + ih) return; X.setReg(r0 && cy - ns / 2 >= y0 - 2 && cy + ns / 2 + 20 <= y0 + ih + 2); node(e, cx, cy, ns); }); X.setReg(r0); }); return; }
        const cw = iw / 5, top = y0 + 22, h2 = ih - 22, pos = {}, mwOf = {}, cnt = t => L.filter(e => e.t === t).length, mxN = Math.max(1, ...[1, 2, 3, 4, 5].map(cnt));
        const rows = Math.min(mxN, 3), scOf = t => Math.max(1, Math.ceil(cnt(t) / rows)), ns = Math.max(26, Math.min(58, (h2 - 4) / rows - 30, ...[1, 2, 3, 4, 5].map(t => cw / scOf(t) * 0.66)));   /* 一階最多排 3 列，超過就同一階分成小欄 */
        [1, 2, 3, 4, 5].forEach(t => { G.txt('第' + TN[t - 1] + '階', ix + (t - 0.5) * cw, y0 + 8, 13, SUB, 'center', G.FONT_S, 900); const R0 = L.filter(e => e.t === t), sc = scOf(t), nr = Math.ceil(R0.length / sc);
          R0.forEach((e, k) => { const col = k % sc, row = Math.floor(k / sc); pos[e.n] = [ix + (t - 1) * cw + cw * (col + 0.5) / sc, top + (h2 - 18) * (row + 0.5) / nr]; mwOf[e.n] = cw / sc; }); });
        c.strokeStyle = 'rgba(120,80,40,.7)'; c.lineWidth = 1.5;   /* 同階共用連線：前一階任一項即可解鎖 */
        for (let t = 1; t < 5; t++) { const A = L.filter(e => e.t === t), B2 = L.filter(e => e.t === t + 1); if (!A.length || !B2.length) continue; const bx = ix + t * cw, ys = A.concat(B2).map(e => pos[e.n][1]); c.beginPath(); c.moveTo(bx, Math.min(...ys)); c.lineTo(bx, Math.max(...ys)); c.stroke();
          for (const e of A) { const [x1, y1] = pos[e.n]; c.beginPath(); c.moveTo(x1 + ns / 2, y1); c.lineTo(bx, y1); c.stroke(); } for (const e of B2) { const [x1, y1] = pos[e.n]; c.beginPath(); c.moveTo(bx, y1); c.lineTo(x1 - ns / 2, y1); c.stroke(); } c.fillStyle = 'rgba(120,80,40,.8)'; c.beginPath(); c.arc(bx, (Math.min(...ys) + Math.max(...ys)) / 2, 3, 0, 7); c.fill(); }
        L.forEach(e => node(e, pos[e.n][0], pos[e.n][1], ns, mwOf[e.n])); };
      const runTxt = run.length ? '研發中：' + run.map(o => o.n + ' Lv' + o.to + ' ' + Math.round(o.p / TK.techCost(F0, o.n, o.to).rp * 100) + '%').join('　') : p.br === 'fac' ? '勢力專屬：只能研發自己勢力的項目' : '完成同分支前一階的任一項，即可解鎖下一階';
      let act = null, sec = ['派將研究', () => { U.V.pnl = { k: 'hero', title: '派誰研究？', si: 2, gain: n => '+' + TK.studyGain(F0, n) + ' 研發點', go: n => TK.study(F0, n), back: p }; }, { off: !run.length || !fs.cmd, why: !run.length ? '要先選一項研發' : '命令不足' }];
      if (st && st.k === 'run') act = ['取消研發', () => { U.V.pnl = { k: 'confirm', t: '取消研發「' + q.n + '」', sub: '已投入的研發點退回；金與命令不退', yes: '取消研發', f: () => { X.res(TK.techCancel(F0, q.n)); U.V.pnl = p; }, back: p }; }];
      else if (st && st.k === 'open') { const c2 = TK.techCost(F0, q.n, st.lv + 1); act = [st.lv ? '研發 Lv' + (st.lv + 1) : '開始研發', () => { if (X.res(TK.research(F0, q.n))) X.toast('開始研發「' + q.n + '」'); }, { off: full || !fs.cmd || fs.res.gold < c2.gold, why: full ? '研發欄已滿' : !fs.cmd ? '命令不足' : '金不足' }]; }
      const SC = { nai: 'village', jo: 'workshop', ki: 'workshop', hei: 'drill', rei: 'shrine', fac: 'council' };
      CARD.split({ scene: SC[p.br] || 'hall', cul: 'jp', title: '研發', seal: '研', sub: '技術系譜', stats: [['研發點', Math.round(fs.rp || 0)], ['每回合', '+' + gain], ['研究中', run.length + '／' + sl]], lwk: 0.62, dh: 0.6,
        tabs: BR.map(([k, n]) => [k, n]).concat([['pol', '政策']]), tab: p.br, onTab: k => { p.br = k; p.sel = null; p.det = false; }, leftBody: tree, rows: [], sel: p.sel, onSel: id => { p.sel = id; }, det: p.det, onDet: v => { p.det = v; },
        rtitle: q ? (q.br === 'fac' ? D().FB[q.fac].n + '專屬' : (BR.find(b => b[0] === q.br) || [, ''])[1] + '　第' + TN[q.t - 1] + '階') : null,
        detail: q ? (x2, y, w, h) => { CARD.techIc(q, x2, y, 44); G.txt(q.n, x2 + 56, y + 12, 18, INK, 'left', G.FONT_S, 900); const [sv, sc] = stv(st); G.txt((st.lv ? '等級 ' + st.lv : '未研究') + (st.lv < 3 ? '　→　等級 ' + (st.lv + 1) : ''), x2 + 56, y + 34, 13, NAVY, 'left', G.FONT_S, 900); G.txt(sv, x2 + w, y + 12, 13, sc, 'right', G.FONT_S, 900);
          const rows = [['目前', st.lv ? q.d[st.lv - 1] : '尚未研發', st.lv ? NAVY : SUB]]; if (st.lv < 3) rows.push(['下一級', q.d[st.lv], '#2e7d32']);
          if (st.k === 'open') { const c2 = TK.techCost(F0, q.n, st.lv + 1), n2 = gain ? Math.ceil(Math.max(0, c2.rp - (fs.rp || 0)) / gain) : 99; rows.push(['研發點', Math.round(fs.rp || 0) + ' → ' + Math.max(0, Math.round((fs.rp || 0) - c2.rp))], ['所需金錢', c2.gold + ' 金', fs.res.gold >= c2.gold ? NAVY : RED], ['完成時間', n2 <= 1 ? '下回合' : '約 ' + n2 + ' 回合']); }
          else if (st.k === 'run') { const need = TK.techCost(F0, q.n, st.r.to).rp, n2 = gain ? Math.ceil(Math.max(0, need - st.r.p) / (gain / run.length)) : 99; rows.push(['進度', Math.round(st.r.p) + '／' + need], ['完成時間', n2 <= 1 ? '下回合' : '約 ' + n2 + ' 回合']); }
          else if (st.k === 'lock') rows.push(['條件', String(st.why || ''), RED]);
          CARD.kv(x2, y + 52, w, rows.slice(0, Math.max(2, Math.floor((h - 52) / 26))), 26); } : null,
        hint: runTxt, hintIc: 'icon_tech_domestic', act, sec, back: () => { U.V.pnl = p.back || null; } }); };

    /* ---------- 修練所（C 版型：左武將、右大圖＋五項能力選擇） ---------- */
    U.ext.v2shuren = function (p) { const S0 = S(), f = pf(), id = p.id, x = S0.X[id], fs = S0.F[f]; if (!x || x.o !== f) { U.V.pnl = p.back || null; return; } const ST = ['統率', '武力', '智力', '政治', '魅力'];
      const bz = n => { const h = H(n); return h.busy || h.arm || h.learn; }, L = TK.heroesOf(f).sort((a, b) => ((bz(a) ? 1 : 0) - (bz(b) ? 1 : 0)) || H(b).lv - H(a).lv); if (!L.includes(p.n)) { p.n = L.find(n => !bz(n)) || L[0] || null; p.P = []; }
      const n = p.n, hd = n && H(n), mx = TK.shurenPick(x), max = TK.shurenMax(x), P = p.P = p.P || [];
      const rows = L.map(q => { const h = H(q), b = bz(q), used = h.ts || 0; return { id: q, n: q, sub: 'Lv ' + h.lv + (h.at !== id ? '・' + M.siteName(h.at) : ''), ic: (x2, y, s2) => TK.PORT.draw(q, x2, y, s2, s2), v: [b ? ['已行動', SUB] : [used + '／' + max, used >= max ? RED : NAVY]] }; });
      const ok = n ? TK.shurenOk(f, id, n, P) : '沒有武將', full = hd && (hd.ts || 0) >= max;
      CARD.split({ scene: 'hall', cul: cul(id), title: '修練所', seal: '練', sub: M.siteName(id) + '　Lv ' + TK.shurenLv(x), stats: [['金', Math.floor(fs.res.gold)], ['命令', fs.cmd]],
        head: '武將', cols: [{ t: '修練', w: 80 }], rows, sel: n, onSel: q => { p.n = q; p.P = []; }, det: p.det, onDet: v => { p.det = v; }, empty: '沒有武將',
        right: (x2, y, w, h, bot) => { if (n) bustAt(n, x2, y, w, h, bot); }, rtitle: n ? n + '　Lv ' + hd.lv : null, tag: n,
        detail: (x2, y, w, h) => { if (!n) return; const hs = TK.hs(n), c = ctx(), rh = Math.min(34, (h - 34) / 5); G.txt(full ? '修練次數已用完' : '選 ' + mx + ' 項要修練的能力', x2, y + 8, 13, full ? RED : SUB, 'left', G.FONT_S, 900);
          ST.forEach((t, i) => { const on = P.includes(i), yy = y + 24 + i * rh; if (on) { c.fillStyle = 'rgba(184,53,42,.12)'; c.fillRect(x2 - 6, yy, w + 12, rh - 3); } G.txt(t, x2, yy + rh / 2, 14, full ? SUB : INK, 'left', G.FONT_S, 900); G.txt(String(hs[i]), x2 + 56, yy + rh / 2, 14, '#8a5a12', 'left', G.FONT, 900);
            const bx = x2 + 92, bw = w - 92 - 26; c.fillStyle = 'rgba(60,40,20,.15)'; c.fillRect(bx, yy + rh / 2 - 4, bw, 8); c.fillStyle = on ? RED : '#c9a45c'; c.fillRect(bx, yy + rh / 2 - 4, bw * Math.min(1, hs[i] / 100), 8); if (on) G.txt('✓', x2 + w - 8, yy + rh / 2, 15, RED, 'center', G.FONT, 900);
            if (!full) X.push({ x: x2 - 6, y: yy, w: w + 12, h: rh - 3, t: 'shs_' + i, f: () => { const j = P.indexOf(i); if (j >= 0) P.splice(j, 1); else { if (P.length >= mx) P.shift(); P.push(i); } } }); }); },
        hint: n ? (full ? '修練次數已用完' : '金 ' + TK.shurenCost(n, x) + '・命令 1・下回合回報') : '', act: ['修練', () => { if (X.res(TK.shuren(f, id, n, P))) { p.P = []; if (TK.CL && TK.CL.jobGo) TK.CL.jobGo(n, p); } }, { off: ok !== true, why: String(ok) }], back: () => { U.V.pnl = p.back || null; } }); };

    /* r3.826：確認窗等疊在 v2 頁上時，底下照畫原頁（不收點擊） */
    setTimeout(() => { for (const k in U.ext) if (/^v2/.test(k) && typeof U.ext[k] === 'function' && !U.ext[k].bg) { const fn = U.ext[k]; fn.bg = p => { const cur = U.V.pnl; if (cur && /^v2/.test(cur.k)) return; fn(p); };   /* 上層也是全螢幕 v2 頁就不畫，省效能 */ } }, 0);
    /* ---------- 名物（C 版型：分頁 持有／倉庫；賞賜、取回） ---------- */
    U.ext.v2items = function (p) { const S0 = S(), f = pf(), n = p.n, hd = H(n), fs = S0.F[f]; if (!hd || hd.f !== f) { U.V.pnl = p.back || null; return; } fs.items = fs.items || []; hd.it = hd.it || [];
      const RK = { 神器: '#b8352a', 名物: '#854f0b', 珍品: '#3b6d11' }, ST5 = ['統率', '武力', '智力', '政治', '魅力'], mx = D().IT.max; p.tab = p.tab || (hd.it.length ? 'own' : 'box');
      const L = p.tab === 'own' ? hd.it.slice() : fs.items.slice(); if (!L.includes(p.sel)) p.sel = L[0] || null; const t = p.sel, q = t && TK.itOf(t);
      const rows = L.map(k => { const r = TK.itOf(k) || {}; return { id: k, n: k, sub: ST5[r.st] + ' +' + r.v, ic: (x, y, s2) => CARD.itIc(k, x, y, s2), v: [[r.r || '—', RK[r.r] || SUB]] }; });
      let act = null; if (t && p.tab === 'own') act = ['取回', () => { if (X.res(TK.takeItem(f, n, t))) X.toast('取回 ' + t); }]; else if (t) act = ['賞賜', () => { if (X.res(TK.reward(f, n, t))) X.toast(n + ' 得到 ' + t); }, { off: hd.it.length >= mx || !fs.cmd, why: !fs.cmd ? '命令不足' : '最多持有 ' + mx + ' 件' }];
      CARD.split({ scene: 'hall', cul: cul(hd.at), title: '名物', seal: '寶', sub: n, stats: [['持有', hd.it.length + '／' + mx], ['倉庫', fs.items.length + ' 件']],
        tabs: [['own', '持有 ' + hd.it.length], ['box', '倉庫 ' + fs.items.length]], tab: p.tab, onTab: k => { p.tab = k; p.sel = null; p.det = false; },
        head: '名物', cols: [{ t: '等級', w: 70 }], rows, sel: t, onSel: id => { p.sel = id; }, det: p.det, onDet: v => { p.det = v; }, empty: p.tab === 'own' ? '還沒有名物' : '倉庫裡沒有名物',
        right: (x2, y, w, h, bot) => bustAt(n, x2, y, w, h, bot), rtitle: n + '　Lv ' + hd.lv, tag: n,
        detail: (x2, y, w, h) => { if (!q) return; CARD.itIc(t, x2, y, 52); G.txt(t, x2 + 60, y + 14, 18, INK, 'left', G.FONT_S, 900); G.txt(q.r, x2 + w, y + 14, 14, RK[q.r], 'right', G.FONT_S, 900); G.txt(ST5[q.st] + ' +' + q.v, x2 + 60, y + 40, 15, RK[q.r], 'left', G.FONT_S, 900);
          const c = ctx(); c.font = `800 ${13 * G.FS()}px ${G.FONT_S}`; CARD.lines(q.d || '', w).slice(0, 4).forEach((s2, i) => G.txt(s2, x2, y + 70 + i * 19, 13, NAVY, 'left', G.FONT_S, 800)); },
        hint: p.tab === 'own' ? '取回後放進倉庫' : '賞賜名物也會提升忠誠', act, back: () => { U.V.pnl = p.back || null; } }); };

    /* ---------- 比較武將（C 版型：左選對手、右兩人能力對照） ---------- */
    U.ext.v2cmp = function (p) { const S0 = S(), f = pf(), a = p.n, ha = H(a); if (!ha) { U.V.pnl = p.back || null; return; } const ST = ['統率', '武力', '智力', '政治', '魅力'];
      const L = TK.heroesOf(f).filter(q => q !== a).concat(Object.keys(S0.H).filter(q => { const h = S0.H[q]; return !h.f && !h.cap && !h.dead && h.lv && TK.wildKnown(f, q); })); if (!L.includes(p.sel)) p.sel = L[0] || null; const b = p.sel, sa = TK.hs(a), sb = b ? TK.hs(b) : null;
      const rows = L.map(q => { const s2 = TK.hs(q), d = s2.reduce((x, v) => x + v, 0) - sa.reduce((x, v) => x + v, 0); return { id: q, n: q, sub: H(q).f ? 'Lv ' + H(q).lv : '在野', ic: (x, y, s3) => TK.PORT.draw(q, x, y, s3, s3), v: [[(d >= 0 ? '+' : '') + d, d >= 0 ? '#2e7d32' : RED]] }; });
      CARD.split({ scene: 'hall', cul: cul(ha.at), title: '比較武將', seal: '較', sub: a, stats: [['總和', String(sa.reduce((x, v) => x + v, 0))]],
        head: '對象', cols: [{ t: '總和差', w: 80 }], rows, sel: b, onSel: id => { p.sel = id; }, det: p.det, onDet: v => { p.det = v; }, empty: '沒有可比較的武將', rtitle: b ? a + '　對　' + b : a,
        detail: (x2, y, w, h) => { if (!b) return; const ps = Math.min(52, h * 0.22); TK.PORT.draw(a, x2, y, ps, ps); TK.PORT.draw(b, x2 + w - ps, y, ps, ps); G.txt(a, x2 + ps + 8, y + ps / 2, 15, INK, 'left', G.FONT_S, 900); G.txt(b, x2 + w - ps - 8, y + ps / 2, 15, INK, 'right', G.FONT_S, 900);
          const rh = Math.min(30, (h - ps - 16) / 6), c = ctx(), mid = x2 + w / 2, bw = w / 2 - 50; ST.forEach((t, i) => { const yy = y + ps + 12 + i * rh + rh / 2, va = sa[i], vb = sb[i];
            G.txt(t, mid, yy, 13, SUB, 'center', G.FONT_S, 900); c.fillStyle = va >= vb ? '#3a6aa8' : 'rgba(58,106,168,.45)'; c.fillRect(mid - 24 - bw * va / 100, yy - 5, bw * va / 100, 10); c.fillStyle = vb >= va ? RED : 'rgba(184,53,42,.45)'; c.fillRect(mid + 24, yy - 5, bw * vb / 100, 10);
            G.txt(String(va), mid - 30 - bw * va / 100, yy, 13, va >= vb ? NAVY : SUB, 'right', G.FONT, 900); G.txt(String(vb), mid + 30 + bw * vb / 100, yy, 13, vb >= va ? RED : SUB, 'left', G.FONT, 900); });
          const yy = y + ps + 12 + 5 * rh + rh / 2, tr = q => (H(q).tr || [])[0] || '—'; G.txt(X.fit(tr(a), w / 2 - 30, 13), x2, yy, 13, NAVY, 'left', G.FONT_S, 900); G.txt('特性', mid, yy, 13, SUB, 'center', G.FONT_S, 900); G.txt(X.fit(tr(b), w / 2 - 30, 13), x2 + w, yy, 13, RED, 'right', G.FONT_S, 900); },
        hint: '藍＝' + a + '　紅＝對象', back: () => { U.V.pnl = p.back || null; } }); };

    /* ---------- 天下動向（C 版型：左事件、右內容） ---------- */
    U.ext.v2news = function (p) { const s = S(), N = TK.NEWS; s.nwSeen = s.t; const L = p.L || (p.L = N.ofTurn(s.t - 1)); if (p.sel == null || p.sel >= L.length) p.sel = L.length ? 0 : null; const e = p.sel != null && L[p.sel];
      const KC = { cap: RED, fall: '#4a2a5a', move: '#9a5a10', sue: '#3b6d11', awe: RED, rumor: '#7a7468', dip_ally: '#3a6a9a', dip_truce: '#3b6d11', dip_break: RED, dip_trade: '#3b6d11', lm: '#854f0b', big: '#6a4a20', field: '#9a3a22', hold: '#5a6a3a' };
      const rows = L.map((q, i) => ({ id: i, n: X.fit(N.txt(q), 230, 13), sub: q.vis ? '' : '傳聞', ic: q.a && D().FB[q.a] ? (x, y, s2) => crestAt(q.a, x + s2 / 2, y + s2 / 2, s2 / 2 - 2) : null, ict: '報', icc: KC[q.k] || SUB, v: [q.imp >= 2 ? ['大事', RED] : ['', SUB]] }));
      CARD.split({ scene: 'hall', cul: 'jp', title: '天下動向', seal: '報', sub: TK.timeTxt(s.t - 1), stats: [['消息', L.length + ' 則']], head: '消息', cols: [{ t: '', w: 50 }], rows, sel: p.sel, onSel: id => { p.sel = id; }, det: p.det, onDet: v => { p.det = v; }, empty: '天下還算太平',
        detail: e ? (x2, y, w, h) => { let cx = x2; for (const g of [e.a, e.b]) if (g && D().FB[g]) { crestAt(g, cx + 16, y + 16, 15); G.txt(D().FB[g].n, cx + 36, y + 16, 14, INK, 'left', G.FONT_S, 900); cx += 130; }
          const c = ctx(); c.font = `900 ${16 * G.FS()}px ${G.FONT_S}`; CARD.lines(N.txt(e), w).slice(0, 5).forEach((s2, i) => G.txt(s2, x2, y + 56 + i * 26, 16, e.vis ? INK : SUB, 'left', G.FONT_S, 900)); if (!e.vis) G.txt('傳聞，不一定是真的', x2, y + h - 10, 13, SUB, 'left', G.FONT_S, 900); } : null,
        hint: '共 ' + L.length + ' 則，點消息看內容', act: e && e.r && D().R[e.r] ? ['看地圖', () => { U.V.pnl = null; U.V.scr = 'world'; TK.MAP.focus([D().R[e.r].xy], 1.6); }] : null, backT: '知道了', back: () => { U.V.pnl = null; } }); };
    /* ---------- 家臣具申（C 版型：左提案、右提案人大圖＋內容；准／不准） ---------- */
    U.ext.v2gushin = function (p) { const s = S(), N = TK.NEWS; s.gsSeen = s.t; if (!p.ck) { N.recheck(); p.ck = 1; } const no = s.gsNo || {}, L = (s.GS || []).filter(q => !(no[N.gKey(q)] > s.t) || q.done); if (!L.length) { U.V.pnl = p.back || null; return; }
      if (p.sel == null || p.sel >= L.length) p.sel = Math.max(0, L.findIndex(q => !q.done)); const q = L[p.sel];
      const rows = L.map((g, i) => ({ id: i, n: g.n, sub: X.fit(g.txt || '', 150, 11), ic: (x, y, s2) => TK.PORT.draw(g.n, x, y, s2, s2), v: [g.done ? [g.done, g.done === '已准' ? '#2e7d32' : SUB] : ['待決', RED]] }));
      const nx = () => { const j = L.findIndex(o => !o.done); if (j >= 0) p.sel = j; };
      CARD.split({ scene: 'hall', cul: 'jp', title: '家臣具申', seal: '申', sub: TK.timeTxt(s.t), stats: [['待決', L.filter(o => !o.done).length + ' 件']], head: '提案人', cols: [{ t: '狀態', w: 70 }], rows, sel: p.sel, onSel: id => { p.sel = id; }, det: p.det, onDet: v => { p.det = v; },
        right: (x2, y, w, h, bot) => bustAt(q.n, x2, y, w, h, bot), rtitle: q.n, tag: q.n,
        detail: (x2, y, w, h) => { G.txt('主公，屬下有一事相稟：', x2, y + 12, 14, '#8a5a12', 'left', G.FONT_S, 900); const c = ctx(); c.font = `900 ${15 * G.FS()}px ${G.FONT_S}`; CARD.lines(q.txt || '', w).slice(0, 5).forEach((s2, i) => G.txt(s2, x2, y + 42 + i * 24, 15, INK, 'left', G.FONT_S, 900)); if (q.done) G.txt(q.done, x2 + w, y + h - 10, 15, q.done === '已准' ? '#2e7d32' : SUB, 'right', G.FONT_S, 900); },
        hint: q.done ? '已處理' : '准了就交給 ' + q.n + ' 去辦', backT: '退下', back: () => { U.V.pnl = p.back || null; },
        act: q.done ? null : ['准', () => { const r = N.run(q); if (r === 'open') return; if (r === true) { q.done = '已准'; X.toast('已交給 ' + q.n); nx(); } else X.toast(typeof r === 'string' ? r : '無法執行'); }],
        sec: q.done ? null : ['不准', () => { q.done = '不准'; (s.gsNo = s.gsNo || {})[N.gKey(q)] = s.t + 18; nx(); }] }); };

    /* ---------- 領悟特性（升級時 3 選 1；滿了再選要換掉哪個） ---------- */
    { const old = U.ext.troff; U.ext.troff = function (p) { if (p.old) return old(p); const Q = S().tro || [], o = Q[0]; if (!o) { U.V.pnl = null; return; } const n = o.n, hd = H(n); if (!hd) { Q.shift(); return; }
      const full = hd.tr.length >= D().TR.max, st2 = full && p.step === 2, L = st2 ? hd.tr.slice() : o.L.slice(); if (!L.includes(p.cur)) p.cur = st2 ? (L.find(t => (TK.trOf(t) || {}).c !== '特殊') || L[0]) : (p.pick && L.includes(p.pick) ? p.pick : L[0]); const t = p.cur, q = TK.trOf(t) || {};
      const rows = L.map(k => { const r = TK.trOf(k) || {}, sp = r.c === '特殊'; return { id: k, n: k, sub: r.c || '', ic: (x, y, s2) => CARD.trIc(k, x, y, s2), v: [st2 ? (sp ? ['不能換', SUB] : ['可換', NAVY]) : [p.pick === k ? '已選' : '', '#2e7d32']] }; });
      const sp = st2 && q.c === '特殊';
      CARD.split({ scene: 'hall', cul: cul(hd.at), title: st2 ? '要換掉哪一個' : '領悟特性', seal: '悟', sub: n + '　Lv ' + o.lv, stats: [['特性', hd.tr.length + '／' + D().TR.max]], head: '特性', cols: [{ t: '', w: 70 }], rows, sel: t, onSel: k => { p.cur = k; if (!st2) p.pick = k; }, det: p.det, onDet: v => { p.det = v; },
        right: (x2, y, w, h, bot) => bustAt(n, x2, y, w, h, bot), rtitle: n + '　Lv ' + o.lv, tag: n,
        detail: (x2, y, w, h) => { CARD.trIc(t, x2, y, 40); G.txt(t, x2 + 50, y + 20, 18, INK, 'left', G.FONT_S, 900); G.txt(q.c || '', x2 + w, y + 20, 13, SUB, 'right', G.FONT_S, 900); const c = ctx(); c.font = `800 ${14 * G.FS()}px ${G.FONT_S}`; CARD.lines(q.d || '', w).slice(0, 4).forEach((s2, i) => G.txt(s2, x2, y + 60 + i * 21, 14, NAVY, 'left', G.FONT_S, 800));
          if (st2) G.txt('換成「' + p.pick + '」', x2, y + h - 10, 14, '#8a5a12', 'left', G.FONT_S, 900); },
        noX: 1, hint: st2 ? (sp ? '專屬特性不能換' : '換掉「' + t + '」，學會「' + p.pick + '」') : full ? '特性已滿（' + D().TR.max + '），選了要換掉一個' : '選一個特性領悟',
        backT: st2 ? '返回' : '放棄', back: st2 ? () => { p.step = 0; p.cur = p.pick; } : () => { TK.trTake(n, null); p.pick = null; p.cur = null; },
        act: st2 ? ['替換', () => { if (X.res(TK.trTake(n, p.pick, t))) { X.toast(n + ' 領悟「' + p.pick + '」'); p.pick = p.cur = null; p.step = 0; } }, { off: sp, why: '專屬特性不能換' }]
          : [full ? '下一步' : '領悟', () => { if (!p.pick) p.pick = t; if (!full) { if (X.res(TK.trTake(n, p.pick))) { X.toast(n + ' 領悟「' + p.pick + '」'); p.pick = p.cur = null; } } else { p.step = 2; p.cur = null; } }] }); }; }

    /* ---------- 選武將（派遣／監工／研究；C 版型） ---------- */
    U.ext.v2hero = function (p) { const S0 = S(), f = pf(), si = p.si || 0, ST = ['統率', '武力', '智力', '政治', '魅力'];
      const L = TK.heroesOf(f).filter(n => !S0.H[n].arm && !S0.H[n].learn && !S0.H[n].cap).sort((a, b) => (S0.H[a].busy - S0.H[b].busy) || TK.hs(b)[si] - TK.hs(a)[si]); if (!L.includes(p.sel)) p.sel = L.find(n => !S0.H[n].busy) || L[0] || null; const n = p.sel, hd = n && H(n);
      const rows = L.map(q => { const hs = TK.hs(q), b = S0.H[q].busy; return { id: q, n: q, sub: M.siteName(S0.H[q].at) || '', ic: (x, y, s2) => TK.PORT.draw(q, x, y, s2, s2), v: [[String(hs[si]), b ? SUB : '#8a5a12'], b ? ['已行動', SUB] : [(String(p.gain ? p.gain(q) : '').split(' ')[0]) || '可派', '#2e7d32']] }; });
      CARD.split({ scene: 'hall', cul: n ? cul(hd.at) : 'jp', title: p.title || '派誰去？', seal: '令', sub: '依' + ST[si] + '排序', stats: [['命令', S0.F[f].cmd]], head: '武將', cols: [{ t: ST[si].slice(0, 1), w: 50 }, { t: '效果', w: 80 }], rows, sel: n, onSel: q => { p.sel = q; }, det: p.det, onDet: v => { p.det = v; }, empty: '目前沒有可派的武將（都在出征或學習中）',
        right: n ? (x2, y, w, h, bot) => bustAt(n, x2, y, w, h, bot) : null, rtitle: n ? n + '　Lv ' + hd.lv : null, tag: n,
        detail: n ? (x2, y, w, h) => { const hs = TK.hs(n); CARD.kv(x2, y, w, [['統率・武力', hs[0] + '・' + hs[1]], ['智力・政治', hs[2] + '・' + hs[3]], ['效果', String(p.gain ? p.gain(n) : '') || '—', '#2e7d32'], ['所在', M.siteName(hd.at)], ['狀態', hd.busy ? '本回合已行動' : '有空', hd.busy ? RED : '#2e7d32']], 30); } : null,
        hint: n && hd.busy ? '本回合已行動' : '派出後本回合不能再行動', act: n ? ['派遣', () => { if (X.res(p.go(n))) { U.V.pnl = p.back || null; if (TK.CL && TK.CL.jobGo) TK.CL.jobGo(n, p.back); } }, { off: !!hd.busy, why: '本回合已行動' }] : null, back: () => { U.V.pnl = p.back || null; } }); };

    /* ---------- 交涉（C 版型：有條件的先選條件，再選使者） ---------- */
    U.ext.v2dact = function (p) { const S0 = S(), me = pf(), g = p.g, a = p.a, fs = S0.F[me]; if (!g || !S0.F[g] || !S0.F[g].alive) { U.V.pnl = p.back || null; return; } const fd = D().FB[g], an = (DACT.find(q => q[0] === a) || [, '交涉'])[1], isD = TK.NEGO && TK.DEAL && TK.DEAL.acts.includes(a), RK = { 神器: '#b8352a', 名物: '#854f0b', 珍品: '#3b6d11' };
      const hasArg = a === 'gift' || a === 'split' || a === 'help'; let A = [];
      if (a === 'gift') A = [['gold', 500], ['gold', 1000], ['gold', 3000], ['food', 2000], ['food', 5000]].map(([r, v]) => ({ id: r + v, r, v })).concat((fs.items || []).map(t => ({ id: 'it:' + t, item: t })));
      else if (a === 'split') A = TK.heroesOf(g).filter(q => !TK.isLord(q)).sort((x, y) => H(x).loy - H(y).loy).map(q => ({ id: q, n: q }));
      else if (a === 'help') { const r0c = D().S[fs.capId].r, dist = id => (TK.path(r0c, D().S[id].r) || []).length || 99; A = Object.keys(S0.X).filter(id => { const o = S0.X[id].o; return o !== me && o !== g && !(o && (TK.peace(g, o) || TK.peace(me, o))); }).sort((x, y) => dist(x) - dist(y) || (S0.X[y].city - S0.X[x].city)).slice(0, 40).map(id => ({ id, site: id })); }
      const argOf = id => { const q = A.find(e => e.id === id); return !q ? undefined : q.item ? { item: q.item } : q.r ? { r: q.r, v: q.v } : q.n || q.site; };
      const gv = q => q.item ? { 神器: 20, 名物: 15, 珍品: 10 }[TK.itOf(q.item).r] : Math.min(15, Math.max(1, Math.round(q.v * (q.r === 'gold' ? 1 : 0.5) / 250)));
      if (hasArg && !A.find(e => e.id === p.aid)) p.aid = (A.find(e => !(e.r && (fs.res[e.r] || 0) < e.v)) || A[0] || {}).id; const arg = argOf(p.aid), aq = A.find(e => e.id === p.aid);
      const argTxt = !aq ? '—' : aq.item ? aq.item : aq.r ? TK.RN[aq.r] + ' ' + aq.v : aq.n ? aq.n : M.siteName(aq.site);
      const step = hasArg && p.step !== 'env' ? 'arg' : 'env', back = () => { U.V.pnl = p.back || null; };
      if (step === 'arg') { const rows = A.map(q => q.n ? { id: q.id, n: q.n, sub: '忠誠 ' + H(q.n).loy + '・智 ' + TK.hs(q.n)[2], ic: (x, y, s2) => TK.PORT.draw(q.n, x, y, s2, s2), v: [[String(H(q.n).loy), H(q.n).loy < 40 ? RED : H(q.n).loy < 60 ? '#8a5a12' : '#2e7d32']] }
          : q.site ? { id: q.id, n: M.siteName(q.site), sub: (S0.X[q.site].o ? (D().FB[S0.X[q.site].o] || {}).n : '野怪') + (S0.X[q.site].city ? '・城' : ''), ict: S0.X[q.site].city ? '城' : '據', icc: RED, v: [TK.teams(S0.X[q.site].tr) + ' 隊'] }
          : q.item ? { id: q.id, n: q.item, sub: TK.itOf(q.item).r, ic: (x, y, s2) => CARD.itIc(q.item, x, y, s2), v: [['友好 +' + gv(q), '#2e7d32']] }
          : { id: q.id, n: TK.RN[q.r] + ' ' + q.v, sub: '持有 ' + Math.floor(fs.res[q.r] || 0), ic: (x, y, s2) => ICX(RIC[q.r], x, y, s2), v: [(fs.res[q.r] || 0) < q.v ? ['不足', RED] : ['友好 +' + gv(q), '#2e7d32']] });
        const poor = aq && aq.r && (fs.res[aq.r] || 0) < aq.v;
        return CARD.split({ scene: 'hall', cul: cul(fs.capId), title: an, seal: '外', sub: fd.n, stats: [['命令', fs.cmd], ['金', Math.floor(fs.res.gold)]], head: a === 'gift' ? '禮物' : a === 'split' ? '對象' : '目標', cols: [{ t: a === 'split' ? '忠誠' : a === 'help' ? '守軍' : '效果', w: 84 }], rows, sel: p.aid, onSel: id => { p.aid = id; }, det: p.det, onDet: v => { p.det = v; }, empty: a === 'split' ? '沒有可以離間的武將' : a === 'help' ? '沒有可以攻打的目標' : '沒有禮物',
          right: a === 'split' && aq ? (x2, y, w, h, bot) => bustAt(aq.n, x2, y, w, h, bot) : null, rtitle: argTxt, tag: a === 'split' && aq ? aq.n : null,
          detail: aq ? (x2, y, w, h) => CARD.kv(x2, y, w, [['對象勢力', fd.n], [a === 'gift' ? '禮物' : a === 'split' ? '離間對象' : '攻打目標', argTxt], ...(a === 'gift' ? [['友好度', '+' + gv(aq), '#2e7d32']] : a === 'split' ? [['忠誠', String(H(aq.n).loy)], ['智力', String(TK.hs(aq.n)[2])]] : [['守軍', TK.teams(S0.X[aq.site].tr) + ' 隊'], ['期限', '12 回合內']])], 30) : null,
          hint: '選好後再選使者', act: aq ? ['下一步', () => { p.step = 'env'; }, { off: !!poor, why: '資源不足' }] : null, back }); }
      const ok = TK.dipOk(me, g, a, arg), E = TK.heroesOf(me).filter(q => !H(q).arm && !H(q).cap).sort((x, y) => (H(x).busy - H(y).busy) || TK.dipRate(me, g, a, y, arg) - TK.dipRate(me, g, a, x, arg)); if (!E.includes(p.sel)) p.sel = E.find(q => !H(q).busy) || E[0] || null; const e = p.sel, si = a === 'split' || a === 'sur' ? 2 : 4;
      const rt = q => Math.round(TK.dipRate(me, g, a, q, arg) * 100), rc = r => r >= 60 ? '#2e7d32' : r >= 35 ? '#8a5a12' : RED;
      const rows = E.map(q => ({ id: q, n: q, sub: M.siteName(H(q).at) || '', ic: (x, y, s2) => TK.PORT.draw(q, x, y, s2, s2), v: [String(TK.hs(q)[si]), H(q).busy ? ['已行動', SUB] : a === 'gift' || isD ? ['可派', '#2e7d32'] : [rt(q) + '%', rc(rt(q))]] }));
      const L2 = a === 'ally' ? '期限 3 年' : a === 'truce' ? '期限 1 年' + (isD ? '' : '・金 ' + TK.truceCost(g)) : a === 'trade' ? '每回合雙方各收金 ' + TK.ptGold(me, g) : a === 'sur' ? '領地、部隊、名物全部歸我方' : a === 'break' ? '撕毀同盟' : argTxt, r = TK.rel(me, g), rl = TK.relOf(me, g);
      const go = () => { if (isD) { TK.NEGO.open('dip', { g, act: a, env: e, arg }); return; } const res = TK.dip(me, g, a, e, arg); if (res === true || res === false) { const AN = { gift: '送禮', split: '離間', sur: '歸順' }, okk = res === true, k = a + (okk ? '_ok' : '_ng'), lead = fd.lead;
          if (!(TK.CL && TK.CL.scene && TK.CL.scene(a === 'split' && okk ? { f: g, L: e, R: lead, side: 'L', k, back: p.back } : { f: g, L: e, R: lead, pre: ['L', 'env'], v: { A: AN[a] || '' }, k, back: p.back }))) { X.toast(fd.n + (okk ? '：同意了' : ' 拒絕了')); U.V.pnl = p.back || null; } } else X.toast(res); };
      return CARD.split({ scene: 'hall', cul: cul(fs.capId), title: an + '　選使者', seal: '使', sub: fd.n, stats: [['命令', fs.cmd]], head: '使者', cols: [{ t: si === 2 ? '智' : '魅', w: 48 }, { t: a === 'gift' || isD ? '狀態' : '成功率', w: 76 }], rows, sel: e, onSel: q => { p.sel = q; }, det: p.det, onDet: v => { p.det = v; }, empty: '沒有可派的武將',
        right: e ? (x2, y, w, h, bot) => bustAt(e, x2, y, w, h, bot) : null, rtitle: e ? '使者　' + e : null, tag: e,
        detail: e ? (x2, y, w, h) => CARD.kv(x2, y, w, [['對象', fd.n + '・' + rl.n, RELC2[rl.k]], ['友好度', String(r.fr), frC(r.fr)], ['內容', L2], ['使者', e], ['成功率', H(e).busy ? '本回合已行動' : a === 'gift' ? '必定送達' : isD ? '進入交涉後決定' : rt(e) + '%', H(e).busy ? SUB : '#2e7d32']], 30) : null,
        hint: ok !== true ? String(ok) : isD ? '進入交涉，可談條件' : '派出後本回合不能再行動', sec: hasArg ? ['改' + (a === 'gift' ? '禮物' : a === 'split' ? '對象' : '目標'), () => { p.step = 'arg'; }] : null,
        act: e ? [isD ? '交涉' : '派遣', go, { icon: 'u2_dip_envoy', off: !!H(e).busy || ok !== true || !fs.cmd, why: H(e).busy ? '本回合已行動' : ok !== true ? String(ok) : '命令不足' }] : null, back }); };

    /* ---------- 戰報（C 版型：左各場結果、右內容） ---------- */
    U.ext.v2report = function (p) { const S0 = S(), me = pf(), L = p.L || []; if (p.sel == null || p.sel >= L.length) p.sel = L.length ? 0 : null; const e = p.sel != null && L[p.sel], np = S0.P.filter(q => q.by === me).length;
      const tag = q => { const good = q.win === me || (q.k === 'cap' && q.by === me) || (q.k === 'fall' && q.f !== me) || (q.k === 'awe' && q.a === me); return q.k === 'nw' ? ['報', '#6a4a20'] : q.k === 'awe' ? ['威', good ? '#2e7d32' : RED] : q.k === 'cap' ? ['俘', good ? '#2e7d32' : RED] : q.k === 'fall' ? ['亡', '#8a5a12'] : q.k === 'exp' ? ['探', '#3a5a8a'] : q.k === 'hurt' ? ['傷', RED] : [good ? '勝' : '敗', good ? '#2e7d32' : RED]; };
      const rows = L.map((q, i) => { const [t, c] = tag(q); return { id: i, n: X.fit(U.repTxt(q), 230, 13), sub: X.fit(U.repSub(q) || '', 230, 11), ict: t, icc: c, v: [] }; });
      const onlyN = L.length && L.every(q => q.k === 'nw'); CARD.split({ scene: 'march', cul: 'jp', title: onlyN ? '天下動向' : '戰報', seal: '報', sub: TK.timeTxt(), stats: [['共', L.length + ' 筆']], head: onlyN ? '消息' : '戰況', cols: [], rows, sel: p.sel, onSel: id => { p.sel = id; }, det: p.det, onDet: v => { p.det = v; }, empty: '這回合沒有戰事',
        detail: e && e.k === 'exp' && e.gn ? (x2, y, w, h) => { const c = ctx(); G.txt(tag(e)[0], x2 + 16, y + 16, 22, tag(e)[1], 'center', G.FONT_S, 900); G.txt(X.fit((e.m === 'trial' ? '試煉　' : '探索　') + M.siteName(e.id), w - 130, 16), x2 + 40, y + 16, 16, INK, 'left', G.FONT_S, 900); G.txt(e.win ? (e.m === 'trial' ? '通過' : '清除完成') : e.done + '／' + e.n + ' 波', x2 + w, y + 16, 14, e.win ? '#2e7d32' : RED, 'right', G.FONT_S, 900);   /* r3.833：獲得、名物、在野武將消息分開列，一項一行 */
          const R = []; if (e.gn.length) R.push(['獲得', e.gn.join('　')]); e.it.forEach((n, i) => R.push([i ? '' : '名物', n, '#8a5a12'])); e.ot.forEach(n => R.push(['其他', n])); e.nw.forEach(([n, at], i) => R.push([i ? '' : '在野武將', n + '（' + M.siteName(at) + '）'])); if (!R.length) R.push(['獲得', '沒有收穫', SUB]); CARD.kv(x2, y + 38, w, R, Math.min(30, (h - 40) / Math.max(1, R.length))); }
          : e ? (x2, y, w, h) => { const [t, col] = tag(e), c = ctx(); G.txt(t, x2 + 16, y + 16, 22, col, 'center', G.FONT_S, 900); c.font = `900 ${15 * G.FS()}px ${G.FONT_S}`; const A = CARD.lines(U.repTxt(e), w - 40).slice(0, 3); A.forEach((s2, i) => G.txt(s2, x2 + 40, y + 16 + i * 22, 15, INK, 'left', G.FONT_S, 900));
          const sb = U.repSub(e); if (sb) { c.font = `800 ${13 * G.FS()}px ${G.FONT_S}`; sb.split(/[　；]+/).filter(Boolean).flatMap(q => CARD.lines(q, w)).slice(0, 7).forEach((s2, i) => G.txt(s2, x2, y + 34 + A.length * 22 + i * 21, 13, NAVY, 'left', G.FONT_S, 800));   /* 細項一項一行 */ } } : null,
        hint: np ? '有 ' + np + ' 名俘虜待處置' : '點各場看細節', act: np ? ['俘虜處置', () => { U.V.pnl = { k: 'pris' }; }] : null, backT: '知道了', back: () => { U.closePanel(); } }); };

    /* ---------- 戰後結算（即時合戰、探索打完；左邊武將、右邊雙方損失與收穫） ---------- */
    U.ext.v2after = function (p) { const r = p.r, Z = r.sum, ev = p.ev || [], me = pf(), fnm = f => (f ? D().FB[f].n : '野武士'); if (p.det === undefined) p.det = true; const L = Z.xp || []; if (p.sel == null) p.sel = L.length ? 0 : -1;
      const rows = L.map(([n, v, a, b], i) => ({ id: i, n, ic: (x, y, s) => TK.PORT.draw(n, x, y, s, s), sub: (b > a ? 'Lv' + a + ' → Lv' + b : 'Lv' + b) + (Z.lost.includes(n) ? '　被俘' : Z.hurt.includes(n) ? '　負傷' : ''), v: [['+' + v, v ? '#2e7d32' : SUB]] }));
      const lossA = Z.n0[0] - Z.n1[0], lossB = Z.n0[1] - Z.n1[1], pct = (a, b) => (b > 0 ? Math.round(a / b * 100) + '%' : ''), ot = ev.filter(e => !['siege', 'field', 'cap', 'hurt', 'exp'].includes(e.k)).map(e => U.repTxt(e)).filter(Boolean), ex = ev.find(e => e.k === 'exp'), cp = ev.find(e => e.k === 'siege' && e.win === e.a);
      const done = () => { U.V.pnl = null; if (TK.WAR) TK.WAR.next(); };
      CARD.split({ scene: 'march', cul: 'jp', title: '戰後結算', seal: r.ok ? '勝' : '敗', sub: Z.md + '　' + Z.at, head: '武將', cols: [{ t: '經驗', w: 90 }], rows, sel: p.sel, onSel: id => { p.sel = id; }, det: p.det, onDet: v => { p.det = v; }, empty: '沒有武將出陣',
        detail: (x, y, w, h) => { G.txt(r.ok ? '勝利' : '敗北', x, y + 16, 24, r.ok ? '#a8401c' : NAVY, 'left', G.FONT_S, 900); G.txt(X.fit(r.why || '', w - 90, 14), x + w, y + 17, 14, INK, 'right', G.FONT_S, 900);
          let yy = CARD.trio(x, y + 38, w, [['我軍損失', lossA + ' 隊', '剩 ' + Z.n1[0] + ' 隊　' + pct(lossA, Z.n0[0]), lossA ? RED : NAVY], Z.ex ? ['清除', Z.md === '試煉' ? Z.ex[0] + '／' + Z.ex[1] + ' 波' : Math.round(Z.ex[0] / Math.max(1, Z.ex[1]) * 100) + '%', r.kills + ' 隻', NAVY] : ['敵軍損失', lossB + ' 隊', '剩 ' + Z.n1[1] + ' 隊　' + pct(lossB, Z.n0[1]), '#2e7d32']]) + 2; const R = [];
          if (cp) R.push(['據點', cp.a === me ? '攻下 ' + M.siteName(cp.id) : M.siteName(cp.id) + ' 失守', cp.a === me ? '#2e7d32' : RED]);
          if (ex) { if (ex.gn.length) R.push(['獲得', ex.gn.join('　')]); ex.it.forEach(n => R.push(['名物', n, '#8a5a12'])); ex.ot.forEach(n => R.push(['其他', n])); ex.nw.forEach(([n, at]) => R.push(['在野武將', n + '（' + M.siteName(at) + '）'])); }
          else { const g = []; if (Z.gold > 0) g.push('金 +' + Z.gold.toLocaleString()); if (Z.food > 0) g.push('糧 +' + Z.food.toLocaleString()); if (g.length) R.push(['戰利品', g.join('　')]); }
          if (r.got && r.got.length) R.push(['帶回', r.got.join('、')]); if (Z.cap.length) R.push(['俘虜', Z.cap.join('、'), '#2e7d32']); if (Z.lost.length) R.push(['被俘', Z.lost.join('、'), RED]); if (Z.hurt.length) R.push(['負傷', Z.hurt.join('、'), RED]); ot.forEach(t => R.push(['消息', t]));
          if (R.length) CARD.kv(x, yy, w, R, Math.max(20, Math.min(28, (y + h - yy) / R.length))); },
        hint: Z.cap.length ? '俘虜在人事處置' : '', act: Z.cap.length ? ['俘虜處置', () => { U.V.pnl = { k: 'pris', back: p }; }] : null, backT: '繼續', back: done }); };

    /* ---------- 跨區出口（C 版型：目的區、相鄰城、可見威脅；查看不移軍，帶兵才規劃出征） ---------- */
    U.ext.v2exit = function (p) { const S0 = S(), f = pf(), L = p.to || []; if (!L.includes(p.sel)) p.sel = L[0] || null; const r = p.sel, thr = TK.threats ? TK.threats() : [];
      const ownT = r0 => { const o = TK.regOwner(r0); return o ? (D().FB[o] || {}).n + '領' : (D().RS[r0] || []).every(i => !S0.X[i].o) ? '野怪' : '多方'; }, cityOf = r0 => (D().RS[r0] || []).find(i => S0.X[i].city), fog = r0 => TK.seen && !TK.seen(r0);
      const rows = L.map(q => { const ct = cityOf(q), th = thr.filter(a => (a.path || []).includes(q)).length; return { id: q, n: D().R[q].n, sub: fog(q) ? '看不清楚' : ownT(q), ict: '區', icc: '#8a5a12', v: [ct ? M.siteName(ct) : '—', th ? [th + ' 支', RED] : ['無', '#2e7d32']] }; });
      const en = r && TK.sitesOf(f).length ? Object.keys(S0.X).filter(id => D().S[id].r === r && S0.X[id].o !== f && !(S0.X[id].o && TK.peace && TK.peace(f, S0.X[id].o))) : [];
      CARD.split({ scene: 'march', cul: r ? cul(cityOf(r) || (D().RS[r] || [])[0]) : 'jp', title: '往哪一區', seal: '令', sub: p.from ? '從 ' + D().R[p.from].n : '', head: '目的區', cols: [{ t: '相鄰城', w: 96 }, { t: '威脅', w: 60 }], rows, sel: r, onSel: q => { p.sel = q; }, det: p.det, onDet: v => { p.det = v; },
        detail: r ? (x2, y, w, h) => CARD.kv(x2, y, w, [['目的區', D().R[r].n], ['勢力', fog(r) ? '？' : ownT(r)], ['據點', (D().RS[r] || []).length + ' 處'], ['相鄰', (D().R[r].adj || []).map(q => D().R[q].n).join('、'), NAVY], ['兵糧', '查看不消耗']], 30) : null,
        hint: '查看只移動畫面，不會移動部隊', sec: en.length ? ['規劃出征', () => { U.V.pnl = { k: 'tgts', reg: r, back: p }; }] : null, act: r ? ['查看區域', () => { U.V.pnl = null; U.goRegion(r, null, p.from); }] : null, back: () => { U.V.pnl = p.back || null; } }); };

    /* ---------- 駐軍一覽（C 版型） ---------- */
    U.ext.v2mil = function (p) { const S0 = S(), f = pf(), s0 = S0.F[f], all = TK.sitesOf(f), tot = all.reduce((a, id) => a + TK.teams(S0.X[id].tr), 0), pay = TK.payOf ? TK.payOf(f) : 0, pe = D().N.mil.payEvery || 3; p.tab = p.tab || 'all'; if (p.sort === undefined) p.sort = 'n';
      const typ = id => { const x = S0.X[id]; return x.cap ? 'cap' : x.city ? 'city' : 'site'; }, over = id => TK.teams(S0.X[id].tr) > TK.garCap(S0.X[id]);
      let L = all.filter(id => p.tab === 'all' || (p.tab === 'over' ? over(id) : p.tab === 'city' ? S0.X[id].city : typ(id) === 'site')); L.sort((a, b) => p.sort === 'n' ? TK.teams(S0.X[b].tr) - TK.teams(S0.X[a].tr) : p.sort === 'cap' ? (TK.garCap(S0.X[b]) - TK.teams(S0.X[b].tr)) - (TK.garCap(S0.X[a]) - TK.teams(S0.X[a].tr)) : (S0.X[b].city - S0.X[a].city));
      if (!L.includes(p.sel)) p.sel = L[0] || null; const id = p.sel, x = id && S0.X[id], np = S0.P.filter(q => q.by === f).length;
      const bic = q => { const X0 = S0.X[q]; return X0.city ? 'bld_castle_' + cul(q) + '_' + Math.min(3, X0.hm || 1) : null; };
      CARD.split({ scene: 'drill', cul: id ? cul(id) : 'jp', title: '駐軍一覽', seal: '軍', sub: '軍事', stats: [['全軍', TK.armyTot(f) + '／' + TK.levyTot(f) + ' 隊'], ['每 ' + pe + ' 回合兵餉', pay + ' 金', s0.res.gold < pay ? '#ff9a8a' : null]],
        tabs: [['all', '全部 ' + all.length], ['city', '城 ' + all.filter(q => S0.X[q].city).length], ['site', '據點 ' + all.filter(q => !S0.X[q].city).length], ['over', '超額 ' + all.filter(over).length]], tab: p.tab, onTab: k => { p.tab = k; p.sel = null; p.det = false; },
        head: '領地', cols: [{ t: '城防', w: 58 }, { t: '駐軍', w: 110, sort: 'n' }, { t: '上限', w: 56, sort: 'cap' }], sortK: p.sort, onSort: k => { p.sort = k; },
        rows: L.map(q => { const X0 = S0.X[q], n = TK.teams(X0.tr), cap = TK.garCap(X0); return { id: q, n: M.siteName(q), sub: X0.cap ? '主城' : X0.city ? '分城' : '據點 Lv' + (X0.lv || 1), nc: X0.city ? '#8a5a12' : INK, ict: X0.city ? '城' : '據', icc: X0.city ? RED : SUB, v: ['Lv' + (X0.def && X0.def.lv || 1), [String(n), n > cap ? RED : NAVY, n / Math.max(1, cap)], String(cap)] }; }),
        sel: id, onSel: q => { p.sel = q; }, det: p.det, onDet: v => { p.det = v; }, foot: np ? '俘虜 ' + np + ' 人待處置' : '點欄名可以排序',
        rtitle: id ? M.siteName(id) + '　' + (x.cap ? '主城' : x.city ? '分城' : '據點') : null,
        detail: (dx, dy, w, h) => { if (!x) return; const n = TK.teams(x.tr), cap = TK.garCap(x), ks = TK.TT.filter(k => x.tr[k]); G.txt('兵種構成', dx, dy + 12, 16, INK, 'left', G.FONT_S, 900); G.txt(n + '／' + cap + ' 隊', dx + w, dy + 12, 16, n > cap ? RED : NAVY, 'right', G.FONT, 900);
          const cw = w / Math.max(3, ks.length), c = ctx(), uy = dy + 30, uh = Math.max(40, h - 110); ks.forEach((k, i) => { const cx = dx + cw * (i + 0.5); if (!(TK.WAR && TK.WAR.unitPic && TK.WAR.unitPic(f, k, cx, uy + uh, uh))) G.txt(TK.ttName(k), cx, uy + uh / 2, 16, SUB, 'center'); G.txt(TK.ttName(k) + ' ' + x.tr[k], cx, uy + uh + 14, 14, NAVY, 'center', G.FONT_S, 900); });
          const COL = ['#1F2F5A', '#2e6b5a', '#8a2418', '#8a5a12', '#4a3a6a', '#3a5a2a']; let bx = dx; ks.forEach((k, i) => { const bw = w * x.tr[k] / Math.max(1, n); c.fillStyle = COL[i % COL.length]; c.fillRect(bx, uy + uh + 28, bw - 2, 8); bx += bw; });
          G.txt('全境占比 ' + Math.round(n / Math.max(1, tot) * 100) + '%', dx + w * 0.25, dy + h - 8, 13, INK, 'center', G.FONT_S, 900); G.txt(n > cap ? '超額 ' + (n - cap) + ' 隊' : '尚可增駐 ' + (cap - n) + ' 隊', dx + w * 0.72, dy + h - 8, 13, n > cap ? RED : INK, 'center', G.FONT_S, 900); },
        hint: id ? (x.city ? '軍備可調補兵、訓練、築防；調兵移到鄰近己方據點' : '據點只能調兵') : '', hintIc: 'icon_cmd_gunji',
        sec: x && x.city ? ['軍備', () => { U.V.pnl = { k: 'v2arms', id, back: p }; }] : null, act: id ? ['調兵', () => { U.V.pnl = { k: 'v2xfer', id, tr: {}, back: p }; }] : null, back: () => { U.V.pnl = p.back || null; } }); };
    /* ---------- 領地一覽（C 版型） ---------- */
    U.ext.v2sites = function (p) { const S0 = S(), f = pf(), all = TK.sitesOf(f).sort((a, b) => (S0.X[b].city - S0.X[a].city) || (a < b ? -1 : 1)); p.tab = p.tab || 'all';
      const L = all.filter(id => { const x = S0.X[id]; return p.tab === 'all' || (p.tab === 'city' ? x.city : p.tab === 'site' ? !x.city : x.city && !x.cap && !x.lord); }); if (!L.includes(p.sel)) p.sel = L[0] || null;
      const id = p.sel, x = id && S0.X[id], inc = TK.siteIncome, sum = r => L.reduce((a, q) => a + (inc(q)[r] || 0), 0), q0 = id ? inc(id) : {};
      const outTxt = q => TK.RES.filter(r => q[r]).map(r => TK.RN[r] + q[r]).join(' ') || '—';
      CARD.split({ scene: 'village', cul: id ? cul(id) : 'jp', title: '領地一覽', seal: '政', sub: '內政', stats: [['城', all.filter(q => S0.X[q].city).length], ['據點', all.filter(q => !S0.X[q].city).length]],
        tabs: [['all', '全部 ' + all.length], ['city', '城 ' + all.filter(q => S0.X[q].city).length], ['site', '據點 ' + all.filter(q => !S0.X[q].city).length], ['nolord', '缺城主 ' + all.filter(q => S0.X[q].city && !S0.X[q].cap && !S0.X[q].lord).length]], tab: p.tab, onTab: k => { p.tab = k; p.sel = null; p.det = false; },
        head: '領地', cols: [{ t: '類型', w: 60 }, { t: '產出', w: 130 }, { t: '等級', w: 56 }],
        rows: L.map(q => { const X0 = S0.X[q]; return { id: q, n: M.siteName(q), sub: D().R[D().S[q].r].n + (X0.q ? '・施工中' : ''), nc: X0.city ? '#8a5a12' : INK, ict: X0.city ? '城' : '據', icc: X0.city ? RED : SUB, v: [X0.cap ? '主城' : X0.city ? '分城' : '據點', [outTxt(inc(q)), '#2e6b5a'], 'Lv' + (X0.city ? X0.hm : X0.lv || 1)] }; }),
        sel: id, onSel: q => { p.sel = q; }, det: p.det, onDet: v => { p.det = v; },
        rtitle: id ? M.siteName(id) + '　' + D().R[D().S[id].r].n : null, tag: x && x.lord ? null : null,
        detail: (dx, dy, w, h) => { if (!x) return; const c = ctx(); if (x.city) { const ps = 52; if (x.lord) TK.PORT.draw(x.lord, dx, dy, ps, ps); else { c.fillStyle = 'rgba(133,79,11,.12)'; G.rr(dx, dy, ps, ps, 6); c.fill(); G.txt('空缺', dx + ps / 2, dy + ps / 2, 13, RED, 'center', G.FONT_S, 900); }
            G.txt('城主　' + (x.lord || '空缺'), dx + ps + 14, dy + 14, 17, x.lord ? INK : RED, 'left', G.FONT_S, 900); G.txt(X.fit((x.cap ? '主城直轄' : x.dl ? '委任：' + x.dl : '尚未委任') + '　Lv ' + x.hm, w - ps - 14, 13), dx + ps + 14, dy + 38, 13, NAVY, 'left', G.FONT_S, 900); }
          else { G.txt('據點 Lv ' + (x.lv || 1), dx, dy + 14, 17, INK, 'left', G.FONT_S, 900); G.txt(X.fit(x.q ? '施工中' : '可升級產出建物或據點等級', w, 13), dx, dy + 38, 13, NAVY, 'left', G.FONT_S, 900); }
          const ty = dy + 64; c.strokeStyle = 'rgba(150,100,50,.55)'; c.beginPath(); c.moveTo(dx, ty); c.lineTo(dx + w, ty); c.stroke();
          CARD.trio(dx, ty + 8, w, [...(x.city ? [['金錢', '+' + (q0.gold || 0), (x.cap ? '主城' : '分城') + ' Lv' + x.hm, '#2e6b5a'], ['兵糧', '+' + (q0.food || 0), '城防 Lv' + ((x.def && x.def.lv) || 1), '#2e6b5a']] : [['產出', outTxt(q0), '每回合', '#2e6b5a'], ['等級', 'Lv' + (x.lv || 1), '城防 Lv' + ((x.def && x.def.lv) || 1)]]), ['駐軍', TK.teams(x.tr) + ' 隊', '駐軍 ' + Math.round(TK.teams(x.tr) / Math.max(1, TK.garCap(x)) * 100) + '%']]); },
        hint: '這 ' + L.length + ' 處合計　金 ' + sum('gold') + '　糧 ' + sum('food') + (sum('wood') ? '　木 ' + sum('wood') : ''), hintIc: 'icon_gold',
        sec: x && x.city && !x.cap ? ['城主詳情', () => { U.V.pnl = { k: 'v2lord', id, back: p }; }] : null, act: id ? [x.city ? '進入內政' : '據點建設', () => { if (U.goRegion) U.goRegion(D().S[id].r, id); U.V.pnl = { k: x.city ? 'city' : 'site', id, back: p }; }] : null, back: () => { U.V.pnl = p.back || null; } }); };

    /* ---------- 出征目標（C 版型）：合戰／探索／試煉 ---------- */
    U.ext.v2tgts = function (p) { const S0 = S(), f = pf(), EX = TK.EXP; p.m = p.m || 'war'; if (p.sort === undefined) p.sort = 'tr';
      const AL0 = CARD.alarms(), TB = [['war', '合戰'], ['exp', '探索'], ['trial', '試煉'], ['def', '守城' + (AL0.length ? ' ' + AL0.length : '')]].concat(TK.CARDS && TK.CARDS.hidTab && S0.cards && S0.cards.on ? [['hid', '秘傳']] : []), onTab = k => { p.m = k; p.sel = p.site || null; p.sort = k === 'war' ? 'tr' : 'd'; p.det = false; p.step = 0; };
      if (p.m === 'hid' && TK.CARDS && TK.CARDS.hidTab) return TK.CARDS.hidTab(p, TB, onTab);   /* r3.826：秘傳試煉（隱藏奧義解鎖，436） */
      if (p.m === 'def') { const AL = AL0; if (!AL.find(q => q.id === p.sel)) p.sel = AL[0] ? AL[0].id : null; const a = AL.find(q => q.id === p.sel), x = a && S0.X[a.id];   /* r3.826：守城迎擊＝告急清單 */
        const rows = AL.map(q => ({ id: q.id, n: M.siteName(q.id), sub: S0.X[q.id].city ? '城' : '據點', ic: (x, y, s2) => { if (!U2.draw('u2_st_warn', x + 4, y + 4, s2 - 8, s2 - 8)) G.txt('急', x + s2 / 2, y + s2 / 2, 15, RED, 'center', G.FONT_S, 900); else G.txt('！', x + s2 / 2, y + s2 / 2 + 1, 14, '#fff', 'center', G.FONT_S, 900); }, v: [[q.n + ' 隊', RED], [q.t <= 1 ? '下回合' : q.t + ' 回合', q.t <= 1 ? RED : NAVY]] }));
        return CARD.split({ scene: 'march', cul: a ? cul(a.id) : 'jp', title: '出征目標', seal: '征', sub: '軍事', stats: [['告急', AL.length + ' 處']], tabs: TB, tab: p.m, onTab,
          head: '據點', cols: [{ t: '敵軍', w: 70 }, { t: '到達', w: 70 }], rows, sel: p.sel, onSel: q => { p.sel = q; }, det: p.det, onDet: v => { p.det = v; }, empty: '目前沒有敵軍來襲',
          detail: a ? (x2, y, w, h) => CARD.kv(x2, y, w, [['據點', M.siteName(a.id)], ['來襲', a.n + ' 隊・' + a.A.length + ' 支'], ['到達', a.t <= 1 ? '下回合' : a.t + ' 回合後', a.t <= 1 ? RED : NAVY], ['守軍', TK.teams(x.tr) + ' 隊'], ['城防', 'Lv' + x.def.lv]], 30) : null,
          hint: '可以支援、攔截、撤離或交給自動', act: a ? ['應對', () => { U.V.pnl = { k: 'v2alarm', L: AL, i: AL.indexOf(a), back: p }; }] : null, back: () => { U.V.pnl = p.back || null; } }); }
      const my = new Set(TK.sitesOf(f).map(id => D().S[id].r)), near = new Set(my); for (const r of my) { const R0 = D().R[r]; for (const q of R0.adj.concat(R0.sea || [])) near.add(q); }
      const cap = S0.F[f].capId, fog = id => !TK.seen(D().S[id].r, f), dist = id => { const pa = TK.path(D().S[cap].r, D().S[id].r); return pa ? pa.length : 99; };
      let L = Object.keys(D().S).filter(id => near.has(D().S[id].r) && (p.m === 'war' ? S0.X[id].o !== f : p.m === 'exp' ? EX && EX.can(id, 'exp') === true : EX && EX.isTrial(id)));
      if (p.reg) L = L.filter(id => D().S[id].r === p.reg);
      L.sort((a, b) => p.sort === 'tr' ? (fog(a) - fog(b)) || (fog(a) ? 0 : TK.teams(S0.X[a].tr) - TK.teams(S0.X[b].tr)) : p.sort === 'd' ? dist(a) - dist(b) : p.sort === 'def' ? (S0.X[a].def.lv - S0.X[b].def.lv) : String(S0.X[a].o).localeCompare(String(S0.X[b].o)));   /* 未知守軍排最後，不用真實兵數排序 */
      if (!L.includes(p.sel)) p.sel = L[0] || null; const id = p.sel, x = id && S0.X[id], ally = x && x.o && TK.peace && TK.peace(f, x.o);
      const fn = o => o ? (D().FB[o] || {}).n || o : '野怪', icF = q => { const o = S0.X[q].o; return o ? (x2, y2, s2) => { TK.MAP.crest(x2 + s2 / 2, y2 + s2 / 2, s2 / 2 - 2, D().FB[o].col, TK.MAP.crestOf(o)); } : null; };
      const cols = p.m === 'war' ? [{ t: '勢力', w: 64, sort: 'f' }, { t: '守軍', w: 64, sort: 'tr' }, { t: '城防', w: 56, sort: 'def' }] : [{ t: p.m === 'exp' ? '妖氣' : '通過', w: 64 }, { t: p.m === 'exp' ? '敵數' : '波數', w: 56 }, { t: '路程', w: 56, sort: 'd' }];
      const rows = L.map(q => { const X0 = S0.X[q]; return { id: q, n: M.siteName(q), sub: D().R[D().S[q].r].n + (X0.city ? '・城' : ''), ic: p.m === 'war' ? icF(q) : null, ict: p.m === 'war' ? '野' : p.m === 'exp' ? '探' : '試',
        v: p.m === 'war' ? [fn(X0.o), fog(q) ? ['？', SUB] : TK.teams(X0.tr) + ' 隊', 'Lv' + X0.def.lv] : [p.m === 'exp' ? String(EX.yq(q)) : (EX.trialLv(q) ? 'Lv' + EX.trialLv(q) : '—'), p.m === 'exp' ? EX.foeTxt('exp', EX.waves(q, 'exp')).split(' ')[0] : String(EX.waves(q, p.m)), dist(q) + ' 區'] }; });
      const fr = p.from && S0.X[p.from] && S0.X[p.from].o === f ? p.from : null, frOk = fr && TK.path(D().S[fr].r, D().S[id || fr].r) && TK.teams(S0.X[fr].tr) > keepOf(S0.X[fr], 'atk') && TK.freeHeroes(f).some(n => S0.H[n].at === fr);   /* 從城池情報進來：這座城有兵有將就直接當出發城 */
      const go = () => { if (p.m === 'war') U.V.pnl = Object.assign({ k: 'v2march', tgt: id, back: p }, frOk ? { from: fr, step: 'form' } : {}); else U.V.pnl = { k: 'v2exp', id, m: p.m, src: fr && TK.teams(S0.X[fr].tr) > 0 ? fr : null, back: p }; };
      CARD.split({ scene: p.m === 'war' ? 'march' : 'shrine', cul: id ? cul(id) : 'jp', title: '出征目標', seal: '征', sub: '軍事', stats: [['出發地', M.siteName(fr || cap)], ['駐軍', TK.teams(S0.X[fr || cap].tr) + ' 隊']],
        tabs: TB, tab: p.m, onTab,
        head: '目標', cols, sortK: p.sort, onSort: k => { p.sort = k; }, rows, sel: id, onSel: q => { p.sel = q; }, det: p.det, onDet: v => { p.det = v; }, empty: p.m === 'war' ? '附近沒有可以出征的據點' : p.m === 'exp' ? '附近沒有可探索的地點' : '附近沒有試煉地',
        rtitle: id ? ((fr || cap) === id ? '' : M.siteName(fr || cap) + '　→　') + M.siteName(id) : null,
        detail: (dx, dy, w, h) => { if (!x) return; G.txt(M.siteName(id), dx, dy + 14, 22, INK, 'left', G.FONT_S, 900); G.txt(X.fit(p.m === 'war' ? fn(x.o) + '領　' + (x.city ? '大合戰' : '小合戰') : p.m === 'exp' ? (EX.rb(id) ? '討伐' : '探索') : '試煉 Lv' + Math.min(5, EX.trialLv(id) + 1), w * 0.5, 14), dx + w, dy + 16, 14, RED, 'right', G.FONT_S, 900);
          const c = ctx(); c.strokeStyle = 'rgba(150,100,50,.55)'; c.beginPath(); c.moveTo(dx, dy + 34); c.lineTo(dx + w, dy + 34); c.stroke();
          if (p.m === 'war') CARD.trio(dx, dy + 44, w, [['已知守軍', fog(id) ? '？' : TK.teams(x.tr) + ' 隊', fog(id) ? '派人偵察或靠近才看得到' : ''], ['城防', 'Lv' + x.def.lv], ['出陣上限', TK.maxGen(id) + ' 將']]);
          else CARD.trio(dx, dy + 44, w, [['敵勢', EX.foeTxt(p.m, EX.waves(id, p.m))], [p.m === 'exp' ? '妖氣' : '通過', p.m === 'exp' ? String(EX.yq(id)) : (EX.trialLv(id) ? 'Lv' + EX.trialLv(id) : '尚未')], ['上限', '3 將・5 隊']]);
          if (ally) G.txt('同盟或停戰中，不能攻打', dx + w / 2, dy + h - 8, 13, RED, 'center', G.FONT_S, 900); },
        hint: p.m === 'war' ? '守軍數不含途中攔截部隊；編成後再估算戰力' : '探索、試煉最多 3 將 5 隊，可帶兵糧袋', hintIc: 'icon_cmd_shussei',
        sec: p.m === 'war' && id ? ['埋伏', () => { U.V.pnl = { k: 'march', reg: D().S[id].r, u: [], back: p }; }] : null,
        act: id ? ['進入編成', go, { off: !!ally || (p.m !== 'war' && EX.can(id, p.m) !== true), why: ally ? '同盟或停戰中' : String(EX && EX.can(id, p.m)) }] : null, back: () => { U.V.pnl = p.back || null; } }); };
  }
})();
