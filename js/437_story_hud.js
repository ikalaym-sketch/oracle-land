/* ==========================================================================
 * 神諭之地 — 437_story_hud.js
 * 版本    : r3.896.0  (2027-01-03)　修練與天命重新規劃：基礎、進階、輔助、身法、天命各 10 項，舊點數退回，巔峰每級多 1 點技能點；進階頁也有圓圈；跳過鍵只在說話時出現；回到標題的確認畫面修正
 * 舊版    : r3.895.0  (2027-01-03)　第一章不再出重甲、巨體怪；回到標題移到「遊戲」分頁，先確認並存檔
 * 舊版    : r3.894.0  (2027-01-03)　新手教學重做（五個人、選單教學、白丸陪練、鐵心強化）；任務追蹤全部任務共用一套指路；劇情走位被擋住時直接走過去；河童改用水妖叫聲
 * 舊版    : r3.889.0  (2027-01-02)　對話、閒聊、站在地圖上的人、物件圖全部用編號對應（半身像不再用名字找）；補人物與物件編號，發佈前檢查漏編號；妖怪與夥伴音效加大、音效大小改在最後輸出調；馬牛不能穿過；宙斯影子；妖怪村樹根；石像之庭三人與碎石；同行的人在場時任務說不到話修好
 * 舊版    : r3.888.0  (2027-01-02)　外傳、守護之龍、終章的物件不能再穿過去，終章 53 張圖重擺物件；終章妖怪縮到跟本傳同級；諸神、德古拉、英靈隊長與天京六位新居民，走動、聊天、名牌跟本傳同一套；士兵會上前打妖怪；西域商人；頭目變身不再被震開打斷
 * 舊版    : r3.886.0  (2027-01-01)　四種結局與終章結局改成到各地實際演出、夥伴信物八件與晚上的小劇情、介面省電、第一章光柱拿掉、白丸休息一定在神社
 * 說明    : 水墨介面：HUD、頁面外框、選單、店舖
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *           3670　437_story_hud
 *           3680　438_ink_page
 *           3690　441_ink_menu
 *           3700　440_ink_shop
 *           3720　447_tut
 * ========================================================================== */

/* ■ 437_story_hud
 * 內容    : ・G.SUMI：墨筆素材（a/ui/sumi_ink.webp：黑 3 筆、紅、米）；stroke 一筆、panel 整塊墨底（組好後快取）
 *           ・shore 墨岸（對話框底，跟選單下緣同一張圖）、block 包住內容的墨塊（四邊筆刷毛邊）、both 兩端飛白、one 一筆、btn 筆刷按鈕、mid 上方中間的空位
 *           ・hero：主角半身像＋名字／等級／生命＋生命條（30% 刻度、扣血殘影）＋氣條；危急＝暗紅墨點，奧義可用＝金色斜切
 *           ・party／ally：夥伴與助戰妖怪一列（半身像、名字、狀態、生命條、連攜細線）；一列一個點擊區
 *           ・look／actBust：主角目前的外觀；沒有半身像的外觀用動作圖站姿的上半身
 * 說明    : 天下爭霸不使用；素材沒載到時改畫深色底，操作不受影響。
 * 依賴    : 04_ui（UI.draw 呼叫 hero）、49_party（PY.hud 呼叫 party）、142_yvent（ally）、161_hud2（panel、tab）、176_skin2、145_leon
 */
G.MOD(3670, '437_story_hud', (function () {
  'use strict';
  const ctx = G.ctx, SU = G.SUMI = {}, H = G.H;
  const COL = SU.COL = { ink: '#181512', txt: '#FFF0D0', sub: '#CDBFA2', hp: '#D63C26', loss: '#E8A46A', qi: '#44D7C9', ally: '#7FD36B', gold: '#E8BB60', bad: '#87251E', warn: '#FF8A6A' };
  /* ---------- 墨筆 ---------- */
  const IM = new Image(); let ok = 0; IM.onload = () => { ok = 1; PC.clear(); }; IM.src = 'a/ui/sumi_ink.webp?v=' + G.VER;
  const ROW = { a: 0, b: 1, c: 2, red: 3, cream: 4 }, SW = 1200, SH = 120, TL = 170, HD = 26, PC = new Map();
  SU.ready = () => ok;
  /* 一筆：飛白在左（flip＝在右），中段照比例取一段，不拉寬筆絲 */
  SU.stroke = function (c, k, x, y, w, h, tail, flip) { c = c || ctx; const sy = ROW[k] * SH;
    if (!ok) { c.fillStyle = k === 'red' ? 'rgba(150,30,18,.9)' : k === 'cream' ? 'rgba(200,170,120,.95)' : 'rgba(24,21,18,.92)'; c.fillRect(x + (flip ? 0 : tail * .5), y + h * .08, w - tail * .5, h * .84); return; }
    c.save(); if (flip) { c.translate(x * 2 + w, 0); c.scale(-1, 1); }
    const hd = Math.min(HD * h / SH, w * .2), mid = w - tail - hd, sm = Math.min(SW - TL - HD, Math.max(60, mid / h * SH));
    c.drawImage(IM, 0, sy, TL, SH, x, y, tail + .6, h); c.drawImage(IM, TL, sy, sm, SH, x + tail, y, mid + .6, h); c.drawImage(IM, SW - HD, sy, HD, SH, x + w - hd, y, hd, h); c.restore(); };
  /* 組好的墨底：同樣大小只組一次 */
  function cached(key, w, h, f) { const s = G.DPR || 2, k = key + '|' + Math.round(w) + 'x' + Math.round(h) + '@' + s + ok; let c = PC.get(k); if (c) { PC.delete(k); PC.set(k, c); return c; }
    c = document.createElement('canvas'); c.width = Math.ceil(w * s); c.height = Math.ceil(h * s); const g = c.getContext('2d'); g.scale(s, s); f(g); PC.set(k, c); if (PC.size > 96) PC.delete(PC.keys().next().value); return c; }
  /* 整塊墨底（右上面板）：幾筆疊起來，左緣是飛白 */
  SU.panel = function (x, y, w, h, tail) { const c = cached('pan', w, h, g => { const n = Math.max(1, Math.round(h / 34)), st = h / n, off = [0, 9, 3, 13, 6, 11]; for (let i = 0; i < n; i++) { const o = off[i % 6]; SU.stroke(g, 'abc'[i % 3], o, i * st - (i ? 5 : 0), w - o + 14, st + (i ? 5 : 0) + (i < n - 1 ? 5 : 0), tail); } });
    ctx.save(); ctx.globalAlpha *= .94; ctx.drawImage(c, x, y, w, h); ctx.restore(); };
  /* 墨岸：y＝實心墨開始的高度，往下鋪到螢幕底。上緣一張、下面墨紋一張（拉高），高度不同也只組一次 */
  SU.shore = function (y) { const LW = G.LW, im = G.INKP && G.INKP.file && G.INKP.file('ink_frame'), k = .46, up = 48, eh = 81; if (!im) { ctx.fillStyle = 'rgba(35,30,26,.96)'; ctx.fillRect(0, y - 8, LW, G.LH - y + 8); return; }
    const hw = LW * .58, sw = hw / .6, two = (g, sy, sh, h) => { const D = G.DPR || 2, half = (sx, flip) => { const q = document.createElement('canvas'); q.width = Math.ceil(hw * D); q.height = Math.ceil(h * D); const e = q.getContext('2d'); e.imageSmoothingQuality = 'high'; if (flip) { e.translate(q.width, 0); e.scale(-1, 1); } e.drawImage(im, sx, sy, sw, sh, 0, 0, q.width, q.height); e.setTransform(1, 0, 0, 1, 0, 0); e.globalCompositeOperation = 'destination-in';
        const o = .27, f = e.createLinearGradient(0, 0, q.width, 0); f.addColorStop(flip ? 0 : 1, 'rgba(0,0,0,0)'); f.addColorStop(flip ? o * .55 : 1 - o * .55, '#000'); f.addColorStop(flip ? 1 : 0, '#000'); e.fillStyle = f; e.fillRect(0, 0, q.width, q.height); return q; }; g.drawImage(half(350, 0), 0, 0, hw, h); g.drawImage(half(560, 1), LW - hw, 0, hw, h); };   /* 左右兩半在中間互相淡接，不留接縫 */
    const top = cached('shoreT', LW, eh, g => { g.fillStyle = '#231E1A'; g.fillRect(0, eh - 18, LW, 18); two(g, 551, eh / k, eh); }), low = cached('shoreB', LW, 60, g => { g.fillStyle = '#231E1A'; g.fillRect(0, 0, LW, 60); two(g, 551 + eh / k - 1, 780 - 551 - eh / k, 60); const f = g.createLinearGradient(0, 0, 0, 60); f.addColorStop(0, 'rgba(35,30,26,0)'); f.addColorStop(.35, 'rgba(35,30,26,.85)'); f.addColorStop(1, 'rgba(35,30,26,.92)'); g.fillStyle = f; g.fillRect(0, 0, LW, 60); });   /* 拉高的墨紋蓋淡，不露出顆粒 */
    const y0 = y - up, y1 = y0 + eh; ctx.save(); ctx.globalAlpha *= .97; ctx.drawImage(top, 0, y0, LW, eh); if (G.LH > y1) ctx.drawImage(low, 0, y1 - .5, LW, G.LH - y1 + 1); ctx.restore(); };
  /* 剛好包住內容的墨塊：四邊用筆刷的長邊，不會一條一條 */
  SU.block = function (x, y, w, h) { const c = cached('block', w, h, g => { if (!ok) { g.fillStyle = 'rgba(24,21,18,.94)'; g.fillRect(2, 2, w - 4, h - 4); return; } const e = 15, k = .5, m = 5, r = 7, D = G.DPR || 2;
      const side = (len, row, off) => { const q = document.createElement('canvas'); q.width = Math.ceil(len * D); q.height = Math.ceil(e * D); const p = q.getContext('2d'), n = Math.min(.4, 7 / len); p.scale(D, D); p.drawImage(IM, TL + off, ROW[row] * SH, Math.min(SW - TL - HD - off, len / k), e / k, 0, 0, len, e); p.globalCompositeOperation = 'destination-in'; const f = p.createLinearGradient(0, 0, len, 0); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(n, '#000'); f.addColorStop(1 - n, '#000'); f.addColorStop(1, 'rgba(0,0,0,0)'); p.fillStyle = f; p.fillRect(0, 0, len, e); return q; };
      g.save(); g.beginPath(); g.moveTo(m + r, m); g.arcTo(w - m, m, w - m, h - m, r); g.arcTo(w - m, h - m, m, h - m, r); g.arcTo(m, h - m, m, m, r); g.arcTo(m, m, w - m, m, r); g.closePath(); g.clip(); g.drawImage(IM, TL + 40, ROW.b * SH + 24, Math.min(700, w / k), 72, 0, 0, w, h); g.fillStyle = 'rgba(20,18,16,.55)'; g.fillRect(0, 0, w, h); g.restore();
      const put = (tx, ty, a, len, row, off) => { g.save(); g.translate(tx, ty); g.rotate(a); g.drawImage(side(len - 4, row, off), 2, 0, len - 4, e); g.restore(); }; put(0, 0, 0, w, 'a', 0); put(w, h, Math.PI, w, 'c', 60); put(0, h, -Math.PI / 2, h, 'b', 120); put(w, 0, Math.PI / 2, h, 'c', 200); });
    ctx.save(); ctx.globalAlpha *= .94; ctx.drawImage(c, x, y, w, h); ctx.restore(); };
  /* 一筆；both＝兩端都有飛白 */
  SU.one = function (k, x, y, w, h, tail) { const c = cached('one' + k, w, h, g => SU.stroke(g, k, 0, 0, w, h, tail || Math.min(14, w * .2))); ctx.drawImage(c, x, y, w, h); };
  SU.both = function (x, y, w, h, tail, key) { key = key || 'b'; const c = cached('both' + key, w, h, g => { const m = w / 2; g.save(); g.beginPath(); g.rect(0, 0, m + .4, h); g.clip(); SU.stroke(g, key, 0, 0, w, h, tail); g.restore(); g.save(); g.beginPath(); g.rect(m, 0, m, h); g.clip(); SU.stroke(g, key, 0, 0, w, h, tail, true); g.restore(); if (key === 'cream') { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(252,242,220,.66)'; g.fillRect(0, 0, w, h); } }); ctx.save(); if (key === 'b') ctx.globalAlpha *= .94; ctx.drawImage(c, x, y, w, h); ctx.restore(); };
  /* 筆刷按鈕：on＝朱紅，off＝淡；字太長就縮 */
  SU.btn = function (x, y, w, h, t, on, off, s) { s = s || 14; ctx.save(); if (off) ctx.globalAlpha *= .5; SU.one(on ? 'red' : 'a', x - 4, y - 2, w + 8, h + 4, 10); const f = G.FS(); ctx.font = `900 ${s * f}px ${G.FONT_S}`; const q = ctx.measureText(t).width, m = w - 6; if (q > m) s = Math.max(8, s * m / q); G.txt(t, x + w / 2 + 1, y + h / 2 + 1, s, COL.txt, 'center', G.FONT_S, 900); ctx.restore(); };
  /* 上方中間的空位：need＝要多寬。左右面板之間放得下就放中間，放不下就往下移到面板下面 */
  /* 上方中央戰場面板的下緣（泡泡、橫幅要排在它下面）；沒有面板時是 0 */
  let fr = 0, lowY = 0, lowF = -9, hoY = 0, hoF = -9; SU.low = y => { if (y !== undefined) { lowY = lowF === fr ? Math.max(lowY, y) : y; lowF = fr; } return fr - lowF < 2 ? lowY : 0; };   /* 以畫面張數算（不用遊戲時間：手機掉幀時一張畫面會走好幾步，會誤判成沒有） */
  let paY = 0, paF = -9; SU.pad = y => { paY = paF === fr ? Math.max(paY, y) : y; paF = fr; }; SU.lowA = () => Math.max(SU.low(), fr - paF < 2 ? paY : 0);   /* 畫在世界裡、但收到上緣的條（守護目標）：只給夥伴泡泡讓位用 */
  SU.hold = y => { hoY = y; hoF = fr; SU.low(y); };   /* 單挑、龍篇的血條固定在最上面：其他條排到 y 以下 */
  SU.mid = function (need, y, wide) { const L = (G.UI.PR || 0) + 4, R = G.LW - 10 - G.SAFE.r - Math.min(236, G.LW * .27) - 26, top = y + G.SAFE.t; if (R - L >= need) return { cx: (L + R) / 2, top, w: R - L };
    const pt = G.PARTY && G.PARTY.list && G.PARTY.list.length, L2 = pt ? (wide && R - 218 * K() >= 190 ? 218 : 178) * K() : 20 + G.SAFE.l, w = Math.min(R - L2, 360), t2 = 93 * K() + Math.max(0, y - 12) + G.SAFE.t; return w >= 190 ? { cx: R - w / 2, top: t2, w } : { cx: G.LW / 2, top: t2, w: Math.min(G.LW - 40, 300) }; };
  /* ---------- r3.828.0：血條、任務條、提示字、路人泡泡（頭目、劍豪、龍、百鬼、守護、護送全部用這一套） ---------- */
  const wd = SU.wd = (t, z) => { ctx.font = `900 ${z * G.FS()}px ${G.FONT_S}`; return ctx.measureText(t).width; }, fitT = SU.fit = (t, x, y, w, z, col, al) => { const q = wd(t, z); if (q > w) z = Math.max(8, z * w / q); G.txt(t, x, y, z, col, al || 'left', G.FONT_S, 900); return Math.min(q, w); };
  /* 條：v＝0～1；marks＝[[位置, 顏色]] */
  SU.gauge = function (x, y, w, h, v, col, marks) { v = Math.max(0, Math.min(1, v || 0)); ctx.fillStyle = 'rgba(255,240,208,.17)'; G.rr(x, y, w, h, h / 2); ctx.fill(); if (v > 0) { ctx.fillStyle = col || COL.hp; G.rr(x, y, Math.max(h, w * v), h, h / 2); ctx.fill(); } for (const [p, c] of marks || []) { ctx.fillStyle = c || (v < p ? 'rgba(255,240,208,.32)' : '#FFF0D0'); ctx.fillRect(x + w * p - .8, y - 1.5, 1.6, h + 3); } };
  SU.cardH = () => Math.round(20 * G.FS() + 17);
  /* 一張條：墨底、名字（左）、小字（中）、數字（右）、條。ico＝名字左邊讓出的寬度，rw＝右邊讓出的寬度 */
  SU.card = function (x, y, w, o) { const k = G.FS(), h = SU.cardH(), ny = y + 11 * k, barY = y + 20 * k + 1, ico = o.ico || 0; if (!o.bare) SU.both(x - 20, y - 4, w + 40, h + 7, 24);
    const rw = o.rw || (o.r ? wd(o.r, 14) + 8 : 0), av = w - ico - rw, z0 = o.ns || 14, mw = o.mid ? wd(o.mid, 11) : 0, n0 = wd(o.n, z0), md = mw && Math.min(n0, av - mw - 10) >= n0 * .8, nw = fitT(o.n, x + ico, ny, md ? Math.min(av, Math.max(n0 * .8, av - mw - 10)) : av, z0, o.nc || COL.gold); if (o.r) G.txt(o.r, x + w, ny, 14, o.rc || COL.txt, 'right', G.FONT_S, 900);
    if (md) G.txt(o.mid, Math.max(x + ico + nw + 8, Math.min(x + w / 2 - mw / 2, x + w - rw - mw)), ny, 11, COL.sub, 'left', G.FONT_S, 700);   /* 名字長時接在名字後面，放不下就先縮名字（最多縮兩成） */
    SU.gauge(x, barY, w, 8, o.v, o.col, o.marks); return { x, w, ny, barY, barH: 8, bot: y + h }; };
  /* 上方中間往下排：同一格畫面裡，後畫的排在先畫的下面；頭目在場時排在頭目血條下面 */
  let stk = 0, ebT = -999, RC = [], RP = []; SU.over = (x, y, w, h) => RC.concat(RP).some(r => x < r[0] + r[2] && x + w > r[0] && y < r[1] + r[3] && y + h > r[1]);   /* 上方這一格與上一格畫過的條：夥伴招名要讓開 */
  const mark = SU.mark = (x, y, w, h) => { RC.push([x, y, w, h]); };
  SU.reset = () => { stk = 0; }; const topOf = y => Math.max(y, stk, G.UI.BCARD ? G.UI.BCARD.bot + 8 : 0, fr - hoF < 2 ? hoY : 0), put = b => { stk = b + 8; SU.low(stk); };
  SU.eb = () => G.t - ebT < 120 && G.t >= ebT;   /* 最近兩秒有沒有精英／野外頭目的血條（合戰的狀態列要讓位） */
  SU.task = function (o) { const MD = SU.mid(o.min || 230, 12, 1), w = Math.min(o.w || 260, MD.w - 40), r = SU.card(MD.cx - w / 2, topOf(MD.top), w, o); put(r.bot); mark(r.x - 16, r.ny - 12, w + 32, r.bot - r.ny + 12); if (o.eb) ebT = G.t; return r; };
  SU.note = function (t, col, z, t2, col2) { z = z || 14; const k = G.FS(), MD = SU.mid(230, 12, 1), w = Math.min(Math.max(wd(t, z), t2 ? wd(t2, 12) : 0) + 28, Math.max(MD.w, 240)), h = (t2 ? 43 : 25) * k, y = topOf(MD.top); SU.both(MD.cx - w / 2 - 12, y, w + 24, h, 20); fitT(t, MD.cx, y + 12.5 * k + 1, w - 20, z, col || COL.txt, 'center'); if (t2) fitT(t2, MD.cx, y + 31 * k, w - 20, 12, col2 || COL.txt, 'center'); put(y + h - 4); mark(MD.cx - w / 2 - 8, y, w + 16, h); };
  (function hk() { if (!G.UI || !G.UI.draw) return G.WAIT(hk, 60); const u0 = G.UI.draw; G.UI.draw = function () { stk = 0; fr++; RP = RC; RC = []; return u0.apply(this, arguments); }; })();
  SU.bubY = y => Math.max(y, G.UI.ban && G.UI.banB > SU.low() ? G.UI.banB + 44 * G.FS() : SU.low() + 56 * G.FS());   /* 對手的喊話：讓開上方的血條與橫幅 */
  /* 路人說話：和紙色的一筆，尖角在 (x, y)。o＝{ max, a, z, keep }；keep＝不超出畫面（螢幕座標時用） */
  SU.bub = function (x, y, t, o) { o = o || {}; const z = o.z || 11.5, fs = z * G.FS(); ctx.save(); ctx.globalAlpha *= o.a === undefined ? 1 : Math.max(0, Math.min(1, o.a)); ctx.font = `700 ${fs}px ${G.FONT_S}`; const L = G.wrap(t, o.max || 190 * G.FS()), w = Math.max(...L.map(l => ctx.measureText(l).width)) + 34, h = L.length * fs * 1.42 + 13; let bx = x - w / 2; if (o.keep) bx = Math.max(4 + G.SAFE.l, Math.min(G.LW - w - 4 - G.SAFE.r, bx));
    if (o.top !== undefined && y - h - 6 < o.top) y = (o.alt === undefined ? o.top : Math.max(o.top, o.alt)) + h + 6;   /* 上面放不下：往下收（top＝可用的最上緣；alt＝頭上有名牌時改從名牌下方開始） */
    const tx = Math.max(bx + 22, Math.min(bx + w - 22, x)), by = y - h - 6; SU.both(bx, by, w, h, 18, 'cream'); ctx.fillStyle = '#EFE2C6'; ctx.beginPath(); ctx.moveTo(tx - 6, y - 8.5); ctx.lineTo(tx + 6, y - 8.5); ctx.lineTo(x, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2B211A'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; L.forEach((l, i) => ctx.fillText(l, bx + w / 2, by + 7 + fs * .71 + i * fs * 1.42)); ctx.restore(); };
  /* 名牌、小標、提示：一筆墨，兩端飛白（on＝朱紅）。cx＝中心（al＝'right' 時是右緣）、cy＝中線；o＝{ z 字級, col, on, ico 左邊留給圖示的寬, max 字最寬 }；寬度取 8 的倍數，同寬共用快取 */
  /* 名牌錯開（r3.885.0）：人會走來走去，名牌碰在一起時，後畫的往上挪一格；own＝牌子的主人，挪的距離慢慢變，不會跳 */
  const TR = []; let TF = -1; const lay = (own, x, y, w, h) => { const M = ctx.getTransform(), k = Math.abs(M.a) || 1, X = M.e / k + x, Y = M.f / k + y; if (TF !== G.RN) { TF = G.RN; TR.length = 0; } if (!TR.some(q => q[4] === own)) { let dy = 0;
      for (let i = 0; i < 8; i++) { const q = TR.find(q => X < q[0] + q[2] + 4 && q[0] < X + w + 4 && Y + dy < q[1] + q[3] + 2 && q[1] < Y + dy + h + 2); if (!q) break; dy = q[1] - h - 3 - Y; } TR.push([X, Y + dy, w, h, own]); own._tdy = own._tdy === undefined ? dy : Math.abs(dy - own._tdy) < 0.5 ? dy : own._tdy + (dy - own._tdy) * 0.22; own._trY = Y + own._tdy; own._trN = G.RN; } return own._tdy || 0; };
  /* 頭上已經有名牌（或驚嘆號）的人說話：泡泡放在牌子上面；回傳泡泡底部要在哪（畫面座標），沒有牌子＝null */
  SU.above = o => o && o._trN >= G.RN - 1 ? o._trY - 3 - (o._trQ >= G.RN - 1 ? 17 * G.FS() : 0) : null;
  SU.rects = () => TR;
  SU.tag = function (cx, cy, t, o) { o = o || {}; const z = o.z || 12, ico = o.ico || 0, q = Math.min(wd(t, z), o.max || 1e9), w = Math.ceil((q + ico + 28) / 8) * 8, h = Math.round(z * G.FS() * 1.25 + 9), x = o.al === 'right' ? cx - w : cx - w / 2, dy = o.own ? lay(o.own, x, cy - h / 2, w, h) : 0; cy += dy;
    SU.both(x, cy - h / 2, w, h, Math.min(16, w * .2), o.on ? 'red' : 'b'); fitT(t, x + (w + ico) / 2, cy + 1, q + 1, z, o.col || COL.txt, 'center'); return { x, y: cy - h / 2, w, h, dy, tx: x + (w + ico) / 2 - q / 2 }; };
  SU.red = function (x, y, w, h) { const c = cached('red', w, h, g => SU.stroke(g, 'red', 0, 0, w, h, Math.min(12, w * .2))); ctx.drawImage(c, x, y, w, h); };
  /* 左上用：飛白在右 */
  const plate = (key, x, y, w, h, tail) => { const c = cached('pl' + key, w, h, g => SU.stroke(g, key, 0, 0, w, h, tail, true)); ctx.save(); ctx.globalAlpha *= .95; ctx.drawImage(c, x, y, w, h); ctx.restore(); };

  /* ---------- 主角外觀 ---------- */
  const look = SU.look = () => { try { if (G.LEON && G.LEON.on && G.LEON.on()) return 'leon'; const s = G.SKIN2 && G.SKIN2.cur && G.SKIN2.cur(); if (s && G.SKIN2.okId(s)) return s; } catch (e) {} return 'samurai'; };
  /* 沒有半身像的外觀：用自己的動作圖（站姿）上半身 */
  const AB = {};
  SU.actBust = function () { const l = look(); if (AB[l]) return AB[l]; const p = l === 'leon' ? G.LEON.ghost(H) : G.SKIN2 && G.SKIN2.pose && G.SKIN2.pose(); if (!p || !p.u || !p.u.act) return null;
    const r = p.u.act.idle, f = (r && r.f && r.f[0]) || p.fr, im = f && p.u.imgs[f[7] || 0]; if (!im) return null; const h = f[3] * .5, c = document.createElement('canvas'); c.width = f[2] * 2; c.height = h * 2; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, f[0], f[1], f[2], h, 0, 0, c.width, c.height); return AB[l] = c; };
  SU.bust = function () { const l = look(), s = G.SKIN2 && G.SKIN2.IDS[l]; if (l === 'leon' || (s && !s.bust)) { const c = SU.actBust(); if (c) return c; }
    if (!G.IMG.bust_soma && !G.IMG._req_bust_soma) { G.IMG._req_bust_soma = 1; G.ASSET.img('bust_soma', 'a/bust/bust_soma.webp?v=' + G.VER).catch(() => {}); } return G.IMG.bust_soma || G.IMG.face_soma; };

  /* ---------- 半身像：量出看得到的範圍，縮成要用的大小存起來（下緣淡出） ---------- */
  const BB = new WeakMap(), CUT = new WeakMap();
  function bbox(im) { let b = BB.get(im); if (b) return b; const n = 64, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, n, n); let x0 = n, x1 = 0, y0 = n, y1 = 0;
    try { const d = g.getImageData(0, 0, n, n).data; for (let i = 0; i < n * n; i++) if (d[i * 4 + 3] > 24) { const x = i % n, y = i / n | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } } catch (e) { x0 = y0 = 0; x1 = y1 = n - 1; }
    if (x1 < x0) { x0 = y0 = 0; x1 = y1 = n - 1; } b = [x0 / n, y0 / n, (x1 + 1 - x0) / n, (y1 + 1 - y0) / n]; BB.set(im, b); return b; }
  /* top＝只取上面幾成；回傳 { c, w, h }（邏輯尺寸） */
  function cut(im, h, top) { const W0 = im.naturalWidth || im.width, H0 = im.naturalHeight || im.height; if (!W0) return null; const k = Math.round(h) + '|' + top + '@' + (G.DPR || 2); let m = CUT.get(im); if (!m) CUT.set(im, m = {}); if (m[k]) return m[k];
    const b = bbox(im), sx = b[0] * W0, sy = b[1] * H0, sw = b[2] * W0, sh = b[3] * H0 * top, w = h * sw / sh, s = G.DPR || 2, c = document.createElement('canvas'); c.width = Math.ceil(w * s); c.height = Math.ceil(h * s); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
    g.drawImage(im, sx, sy, sw, sh, 0, 0, c.width, c.height); g.globalCompositeOperation = 'destination-in'; const gr = g.createLinearGradient(0, 0, 0, c.height); gr.addColorStop(0, '#000'); gr.addColorStop(.8, '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
    return m[k] = { c, w, h }; }
  SU.cut = cut; SU.bbox = bbox;

  /* ---------- 小工具 ---------- */
  const tw = (t, s, w, f) => { ctx.font = `${w || 700} ${s * G.FS()}px ${f || G.FONT}`; return ctx.measureText(t).width; };
  const bar = (x, y, w, h, r, col, back) => { ctx.fillStyle = back || 'rgba(255,240,208,.17)'; G.rr(x, y, w, h, h / 2); ctx.fill(); if (r > 0) { ctx.fillStyle = col; G.rr(x, y, Math.max(h, w * Math.min(1, r)), h, h / 2); ctx.fill(); } };
  const K = () => Math.max(1, G.FS());   /* 大字時整塊一起放大 */
  /* 奧義真的能放（跟右下奧義鍵同一個判斷） */
  const ultReady = () => { try { const W = G.WPN, u = W.ult(); return !!(u && W.lv(u.id) > 0 && G.RPG.d().qi >= 100 && !(G.BEAST && G.BEAST.on())); } catch (e) { return false; } };
  const X0 = () => Math.min(G.SAFE.l, 6) + 8;
  SU.right = () => X0() + 104 * K() + 172 * K() + 26;   /* 左上面板右緣（給頭目血條、對話泡泡讓位） */

  /* ---------- 主角 ---------- */
  SU.hero = function (PH, rd, low, full) { const k = K(), x = X0(), y = G.SAFE.t + 6, im = PH.port ? null : SU.bust(), tp = G.LEON && G.LEON.on && G.LEON.on() ? 7 : 0;
    const bx = x + 90 * k, bw = 166 * k, ny = y + 28 * k, by = y + 39 * k, bh = 9 * k, qy = by + bh + 5 * k, qh = 6.5 * k, iy = y + 13 * k, ih = 54 * k + tp, R = SU.right();
    G.UI.HPB = { bx, bw, by, qy, qh, py: iy, ph: ih };
    /* 扣血殘影：換人操作就重算 */
    const id = PH.nm || 'soma', mx = Math.max(1, PH.hpMax || 0); let L = G.UI._loss; if (!L || L.id !== id) L = G.UI._loss = { hp: PH.hp, last: PH.hp, t: 0, id };
    if (PH.hp > L.last) L.hp = PH.hp; else if (PH.hp < L.last) L.t = G.t + 48; if (G.t > L.t) L.hp += (PH.hp - L.hp) * .15; if (L.hp < PH.hp) L.hp = PH.hp; L.last = PH.hp;
    /* 數字、條的長度（半點為單位）、狀態有變才重畫（04_ui UI.part） */
    const q2 = v => Math.round(v * bw * 2), rdy = ultReady(), nm = PH.nm || '蒼真', lv = rd.pk ? '巔' + rd.pk : 'Lv.' + rd.lv, hp = Math.ceil(Math.max(0, PH.hp)).toLocaleString() + ' / ' + Math.round(PH.hpMax || 0).toLocaleString(), ret = { x: x - 6, y: Math.max(0, y - 6), w: 92 * k, h: iy + ih - y + 4 };
    SU.top = iy + ih; G.UI.part('hero', [k, x, y, q2(L.hp / mx), q2(PH.hp / mx), Math.round(rd.qi * 2), rdy ? 1 : 0, low ? 1 : 0, full ? 1 : 0, nm, lv, hp, im ? im.src || im.width : 0, PH.port ? G.t : 0, tp].join('|'), 0, 0, R + 34 * k, iy + ih + 10, () => {
    plate('a', x + 46 * k, iy, R - x - 46 * k, ih, 34 * k);
    /* 生命、氣 */
    bar(bx, by, bw, bh, L.hp / mx, COL.loss); if (PH.hp > 0) bar(bx, by, bw, bh, PH.hp / mx, COL.hp, 'rgba(0,0,0,0)');
    { const mx3 = bx + bw * .3; ctx.fillStyle = COL.gold; ctx.beginPath(); ctx.moveTo(mx3 - 3.2 * k, by + bh - 3 * k); ctx.lineTo(mx3 + 3.2 * k, by + bh - 3 * k); ctx.lineTo(mx3, by + bh + 1.6 * k); ctx.fill(); }
    const qw = bw - 32 * k; bar(bx, qy, qw, qh, rd.qi / 100, full ? '#8FF3E8' : COL.qi);
    G.txt(full ? '氣滿' : '氣' + Math.floor(rd.qi), bx + bw, qy + qh / 2 + .5, 11, full ? '#A8FFF4' : COL.txt, 'right', G.FONT_S, 900);
    if (rdy) { const gx = bx + bw + 7 * k, gy = qy - 2 * k, gh = qh + 6 * k; ctx.fillStyle = COL.gold; ctx.beginPath(); ctx.moveTo(gx + 6 * k, gy); ctx.lineTo(gx + 10 * k, gy - 1); ctx.lineTo(gx + 4.5 * k, gy + gh); ctx.lineTo(gx + 1.5 * k, gy + gh - 1); ctx.fill(); ctx.fillStyle = 'rgba(255,236,170,.8)'; ctx.fillRect(gx + 11 * k, gy + 2, 1, gh * .5); }
    if (low) { ctx.fillStyle = COL.bad; [[14, -3, 2.6], [21, 1, 1.7], [18, 8, 3.1], [26, 5, 1.3], [27, -5, 1.1]].forEach(([dx, dy, r]) => { ctx.beginPath(); ctx.ellipse(bx + bw + dx * k, by + dy * k, r * k, r * k * .86, dx, 0, 6.283); ctx.fill(); }); }
    /* 半身像 */
    if (im) { const c = cut(im, 68 * k, 1); if (c) { const w = Math.min(c.w, 84 * k); ctx.drawImage(c.c, x + 48 * k - w / 2, y - 1, w, c.h * w / c.w); } }
    else if (PH.port) { const r = 28 * k, cx = x + 46 * k, cy = y + 36 * k; ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); ctx.clip(); PH.port(cx - r, cy - r, r * 2); ctx.restore(); }
    /* 名字、等級、生命 */
    G.txt(nm, bx, ny, 14, COL.txt, 'left', G.FONT_S, 900); const n1 = tw(nm, 14, 900, G.FONT_S); G.txt(lv, bx + n1 + 7 * k, ny + .5, 11, rd.pk ? '#FFB27A' : COL.gold, 'left', G.FONT_S, 900);
    const n2 = n1 + 7 * k + tw(lv, 11, 900, G.FONT_S), room = bw - n2 - 6 * k, ht = low ? '危急 ' + hp : hp; let fs = 11.5; while (fs > 8.5 && tw(ht, fs, 800) > room) fs -= .5;
    G.txt(hp, bx + bw, ny + .5, fs, low ? COL.warn : COL.txt, 'right', G.FONT, 800); if (low) G.txt('危急', bx + bw - tw(hp + ' ', fs, 800), ny + .5, fs, COL.warn, 'right', G.FONT_S, 900);
    /* 選單 */
    ctx.fillStyle = 'rgba(24,21,18,.8)'; G.rr(x - 3, y + 45 * k, 19 * k, 19 * k, 5); ctx.fill(); ctx.fillStyle = COL.txt; for (let i = -1; i <= 1; i++) { G.rr(x + 1 * k, y + (54.5 + i * 5) * k - 1, 11 * k, 2 * k, 1); ctx.fill(); } });
    return ret; };

  /* ---------- 夥伴／助戰一列 ---------- */
  /* 第一列往下讓 6，血條下面那排是增益圖示 */ const PITCH = () => 45 * K(), rowY = i => (SU.top || G.SAFE.t + 73) + 19 * K() + i * PITCH();
  let WR = 64;
  /* o：{ im 半身像, top 取幾成, nm, st, stc, hp 0～1, link 0～100, life 0～1, down } */
  function row(i, o) { const k = K(), x = X0(), y = rowY(i), bx = x + 52 * k, bw = WR; G.UI.part('pt' + i, [k, x, y, bw, o.im ? o.im.src || o.im.width : 0, o.nm, o.st, o.stc, Math.round(o.hp * bw * 2), Math.round((o.link || 0) * 2), o.life === undefined ? '' : Math.round(o.life * bw * 2), o.down ? 1 : 0, o.top].join('|'), 0, y - 8 * k, bx + bw + 26 * k, 46 * k, () => { ctx.save(); if (o.down) ctx.globalAlpha *= .6;
    plate('bca'[i % 3], x + 30 * k, y + 1 * k, bx + bw + 20 * k - x - 30 * k, 30 * k, 18 * k);
    const c = o.im && cut(o.im, 33 * k, o.top || .8); if (c) { const w = Math.min(c.w, 48 * k), h = c.h * w / c.w; ctx.drawImage(c.c, x + 26 * k - w / 2, y + 31 * k - h, w, h); } else G.txt(o.nm[0], x + 28 * k, y + 16 * k, 18, COL.txt, 'center', G.FONT_S, 900);
    G.txt(o.nm, bx, y + 11 * k, 11.5, COL.txt, 'left', G.FONT_S, 900); if (o.st) G.txt(o.st, bx + bw, y + 11 * k, 11, o.stc || COL.txt, 'right', G.FONT_S, 900);
    bar(bx, y + 19 * k, bw, 5 * k, o.hp, o.down ? '#8A8478' : COL.ally);
    if (o.link > 0 && !o.down) { const f = o.link >= 100; ctx.fillStyle = f ? COL.gold : '#5FB8FF'; ctx.fillRect(bx + 1, y + 25.6 * k, (bw - 2) * Math.min(1, o.link / 100), 1.8 * k); }
    if (o.life !== undefined) { ctx.fillStyle = COL.gold; ctx.fillRect(bx + 1, y + 25.6 * k, (bw - 2) * Math.max(0, Math.min(1, o.life)), 1.8 * k); }
    ctx.restore(); }); return { x: x - 4, y: y + 16 * k - PITCH() / 2, w: bx + bw + 14 * k - x, h: PITCH(), r: bx + bw + 14 * k, m: y + 14 * k }; }
  const bustOf = (id, face) => { const n = 'bust_' + id, I = G.IMG; if (I[n]) return I[n]; if (!I['_rq_' + n]) { I['_rq_' + n] = 1; G.ASSET.img(n, 'a/bust/' + n + '.webp?v=' + G.VER).catch(() => {}); } if (I[face]) return I[face]; if (!I['_rq_' + face]) { I['_rq_' + face] = 1; G.ASSET.img(face, 'a/' + face + '.webp').catch(() => {}); } return null; };
  SU.party = function (PY, BTN, bubble) { const L = PY.list.filter(P => !P.gst).map(P => { const D = PY.DEF[P.id], cd = P.cd.cmd || 0, down = P.st === 'down', rd = P.link >= 100; return { P, D, down, st: down ? '倒地' : rd ? '大連攜' : cd > 0 ? Math.ceil(cd / 60) + ' 秒' : '指令', stc: down ? '#B8AFA0' : rd ? COL.gold : cd > 0 ? COL.sub : COL.txt }; });
    let w = 66 * K(); for (const o of L) w = Math.max(w, tw(o.D.name, 11.5, 900, G.FONT_S) + tw('大連攜', 11, 900, G.FONT_S) + 8 * K()); WR = w;   /* 每一列的條一樣長 */
    L.forEach((o, i) => { const P = o.P, b = row(i, { im: bustOf(P.id, o.D.face), nm: o.D.name, st: o.st, stc: o.stc, hp: P.hp / Math.max(1, P.hpMax), link: P.link, down: o.down }); BTN.push({ x: b.x, y: b.y, w: b.w, h: b.h, P }); bubble(P, b.r + 2, b.m); });
    SU.bot = rowY(L.length); };
  SU.ally = function (i, o) { WR = Math.max(WR, 66 * K(), tw(o.nm, 11.5, 900, G.FONT_S) + 4); row(i, o); SU.bot = rowY(i + 1); };
}));

/* ■ 438_ink_page
 * 內容    : ・IP.open(o)：左墨色選單（圖示＋標題＋分頁＋數字）、右和紙內容、下墨色底列（說明＋返回）；開關與捲動沿用 UV.openNpc
 *           ・元件：head 標題線、list 清單（選中＝紅筆）、name 大標＋紅印、diff 一排選項、row 一行資料、btn 墨筆按鈕、para 折行、art 大圖
 *           ・rematch(o)：再戰頁（清單＋對手大圖＋難度與獎勵＋出戰），五條大橋、劍豪、鎮妖塔、器魂、隱藏頭目共用
 * 說明    : 外框每種尺寸只組一次；大圖用半身像（512），沒有半身像的頭目用動作圖、不硬放大。素材沒載到時改畫純色底，操作不受影響。
 *           天下爭霸不使用。
 * 依賴    : 188_uiv2（openNpc、M.draw）、437_story_hud（G.SUMI.stroke／cut）
 */
G.MOD(3680, '438_ink_page', (function () {
  'use strict';
  const ctx = G.ctx, M = G.MENU, UV = G.UIV2, SU = G.SUMI, A = G.ANIM; if (!M || !UV || !SU) return;
  const IP = G.INKP = {}, F = () => G.FONT_S, C = IP.C = { ink: '#2A1C12', sub: '#6A4E36', dim: '#A58C70', red: '#A02E1E', gold: '#E0AC58', cream: '#FFF0D0', up: '#2F6B36', line: 'rgba(140,100,70,.42)' };

  /* ---------- 素材（第一次打開才載） ---------- */
  const IMS = {}; const file = k => { let o = IMS[k]; if (o) return o.ok ? o.im : null; o = IMS[k] = { im: new Image(), ok: 0 }; o.im.onload = () => { o.ok = 1; BG = null; }; o.im.src = 'a/ui/' + k + '.webp?v=' + G.VER; return null; };
  IP.preload = () => { file('ink_frame'); file('ink_paper'); file('ink_icons'); };
  const ICN = ['battle', 'journey', 'memory', 'study', 'quest', 'shop', 'partner', 'skill', 'equip', 'arms', 'forge', 'dungeon', 'codex', 'chara', 'system'], ICC = {};
  IP.file = file; IP.fit1 = (t, x, y, w, s, c, al) => { ctx.font = `900 ${s * G.FS()}px ${G.FONT_S}`; const q = ctx.measureText(t).width; G.txt(t, x, y, q > w ? Math.max(8, s * w / q) : s, c, al || 'left', G.FONT_S, 900); };
  IP.icon = (k, x, y, s) => icon(k, x, y, s);
  function icon(k, x, y, s) { const im = file('ink_icons'), i = ICN.indexOf(k); if (!im || i < 0) return; const n = Math.ceil(s * (G.DPR || 2)), key = k + n; let c = ICC[key]; if (!c) { c = ICC[key] = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, i * 80, 0, 80, 80, 0, 0, n, n); g.globalCompositeOperation = 'source-in'; g.fillStyle = C.gold; g.fillRect(0, 0, n, n); } ctx.drawImage(c, x, y, s, s); }

  /* ---------- 外框 ---------- */
  const IW = 1688, IH = 720; let BG = null;
  function geo(pine) { const LW = G.LW, S = G.SAFE, LH = G.LH - S.b, z = Math.max(1, Math.min(1.7, Math.min(LW / 868, LH / 390))), fs = Math.max(1, G.FS0 ? G.FS0() : G.FS()), s = Math.min(LH / IH, LW / 1338), mw = 118 * z * Math.min(1.18, fs), ax = Math.max(0, S.l + mw - 83 * s);
    const x = S.l + mw + 26 * z; return { LW, LH, H: G.LH, z, s, mw, ax, sl: S.l, x, S0: S.b, r: LW - Math.max(S.r, 0) - 18 * z, top: S.t + (pine ? 16 : 14) * z, bot: LH - 122 * s - 2, base: LH - 26 * z, pine }; }
  function compose(g) { const D = Math.min(2, G.DPR || 2), key = [g.LW, g.H, Math.round(g.ax), g.LH, g.pine ? 1 : 0, D].join(); if (BG && BG.key === key) return BG.c; const im = file('ink_frame'), pa = file('ink_paper');
    const c = document.createElement('canvas'); c.width = Math.ceil(g.LW * D); c.height = Math.ceil(g.H * D); const q = c.getContext('2d'); q.scale(D, D); q.imageSmoothingQuality = 'high';
    if (pa) q.drawImage(pa, 0, 0, g.LW, g.H); else { q.fillStyle = '#F2D8BC'; q.fillRect(0, 0, g.LW, g.H); }
    const { s, ax, LW, LH, H } = g;
    if (!im) { q.fillStyle = '#211D19'; q.fillRect(0, 0, ax + 70 * s, H); q.fillRect(0, LH - 80 * s, LW, H); return c; }
    const R1 = v => Math.round(v * D) / D, P = (sx, sy, sw, sh, x, y, w, h) => { const x1 = R1(x + (w === undefined ? sw * s : w)), y1 = R1(y + (h === undefined ? sh * s : h)); x = R1(x); y = R1(y); q.drawImage(im, sx, sy, sw, sh, x, y, x1 - x, y1 - y); }, X = v => ax + (v - 230) * s, R = v => LW - (IW - v) * s, B = v => LH - (IH - v) * s, m0 = 330 * s, m1 = B(470);
    /* 右下的墨帶本來會往下收，慢慢墊高 50，讓「返回」整個落在墨上 */
    const xr = R(860), x6 = X(600), xs = Math.max(xr, x6), ov = 90 * s, rise = () => { const k = document.createElement('canvas'), w0 = LW - xs, h0 = 250 * s, S0 = s * D; k.width = Math.ceil(w0 * D); k.height = Math.ceil(h0 * D); const e = k.getContext('2d'); e.imageSmoothingQuality = 'high';
      for (let v = 860 + (xs - xr) / s; v < IW; v += 10) { const w = Math.min(10, IW - v), t = Math.max(0, Math.min(1, (v - 1000) / 260)), x0 = Math.round((v - 860 - (xs - xr) / s) * S0), x1 = Math.round((v + w - 860 - (xs - xr) / s) * S0); e.drawImage(im, v, 470 + 50 * t * t * (3 - 2 * t), w, 250, x0, 0, x1 - x0, k.height); }
      e.globalCompositeOperation = 'destination-in'; const f = e.createLinearGradient(0, 0, ov * D, 0); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, '#000'); e.fillStyle = f; e.fillRect(0, 0, k.width, k.height); q.drawImage(k, R1(xs), R1(m1), k.width / D, k.height / D); };
    if (ax > 0) { P(20, 0, 210, 330, 0, 0, ax, m0); P(20, 330, 210, 140, 0, m0, ax, m1 - m0); P(20, 470, 210, 250, 0, m1, ax, 250 * s); }
    P(230, 0, 760, 200, ax, 0); P(230, 200, 610, 130, ax, 200 * s); P(840, 200, 290, 130, Math.max(X(840), (X(840) + R(900)) / 2), 200 * s);
    P(230, 330, 370, 140, ax, m0, 370 * s, m1 - m0);
{ const k = document.createElement('canvas'), w0 = xs + ov * 1.6 - ax, W6 = 370 * s, wm = w0 - W6; k.width = Math.ceil(w0 * D); k.height = Math.ceil(250 * s * D); const e = k.getContext('2d'); e.imageSmoothingQuality = 'high'; e.drawImage(im, 230, 470, 370, 250, 0, 0, Math.round(W6 * D), k.height); if (wm > 0) e.drawImage(im, 600, 470, Math.min(400, wm / s), 250, Math.round(W6 * D), 0, k.width - Math.round(W6 * D), k.height);
      e.globalCompositeOperation = 'destination-in'; const f = e.createLinearGradient(k.width - ov * D, 0, k.width, 0); f.addColorStop(0, '#000'); f.addColorStop(1, 'rgba(0,0,0,0)'); e.fillStyle = f; e.fillRect(0, 0, k.width, k.height); q.drawImage(k, R1(ax), R1(m1), k.width / D, k.height / D); } rise(); P(1340, 310, 348, 210, R(1340), B(260));
    if (g.pine) P(990, 0, 698, 200, R(990), 0);
    if (H > LH) { q.fillStyle = '#211D19'; q.fillRect(0, LH - 1, LW, H - LH + 1); }
    BG = { key, c }; return c; }

  /* ---------- 小工具 ---------- */
  const fsz = () => G.FS(), wid = (t, s, w) => { ctx.font = `${w || 700} ${s * fsz()}px ${F()}`; return ctx.measureText(t).width; };
  const fit = (t, max, s, w, min) => { t = String(t); const a = wid(t, s, w); if (a <= max) return [t, s]; const s2 = Math.max(min || 9.5, s * (max - .5) / a); if (wid(t, s2, w) > max + .5) { while (t.length > 1 && wid(t + '…', s2, w) > max) t = t.slice(0, -1); t += '…'; } return [t, s2]; };
  const T = IP.txt = (t, x, y, s, col, al, w) => G.txt(t, x, y, s, col, al || 'left', F(), w || 700);
  const TF = IP.fit = (t, x, y, max, s, col, al, w, min) => { const [a, b] = fit(t, max, s, w || 700, min); G.txt(a, x, y, b, col, al || 'left', F(), w || 700); };
  /* 同一份名單的字一樣大：放得下就用原本的大小；有一個放不下，全部一起小一號，太長的折成兩行（折點優先】、・、空格、括號前），不再各縮各的 */
  const NC = new Map(), cutAt = (t, s, max) => { let n = t.length; while (n > 1 && wid(t.slice(0, n), s, 900) > max) n--; let b = 0; for (const m of t.matchAll(/】|・|　| |／|：|，|（/g)) { const e = m.index + (m[0] === '（' ? 0 : 1); if (e && e <= n && e < t.length && wid(t.slice(e), s, 900) <= max) b = e; } if (!b) b = n; return [t.slice(0, b).replace(/[　 ]+$/, ''), t.slice(b).replace(/^[　 ]+/, '')]; };
  IP.names = function (key, L, max, s0, s1) { const sg = [Math.round(max), s0, fsz(), L.join('|')].join('~'), o = NC.get(key); if (o && o.sg === sg) return o; let s = s0; { const mw = Math.max(0, ...L.map(t => wid(t, s0, 900))); if (mw > max) { const k = max / mw * .995; s = k >= .86 ? s0 * k : s1 || s0 * .9; } } let two = false; const T2 = L.map(t => { if (wid(t, s, 900) <= max) return [t]; two = true; const q = cutAt(t, s, max); if (wid(q[1], s, 900) > max) q[1] = fit(q[1], max, s, 900, s)[0]; return q; }); const v = { sg, s, L: T2, two }; NC.set(key, v); if (NC.size > 40) NC.delete(NC.keys().next().value); return v; };
  IP.lines = (q, i, x, cy, col, al, w) => { const t = q.L[i], lh = q.s * 1.16 * fsz(); t.forEach((v, k) => T(v, x, cy + (k - (t.length - 1) / 2) * lh, q.s, col, al || 'left', w || 700)); };
  /* 一排字共用一個大小（按鈕、難度） */
  const same = IP.same = (L, max, s, w, min) => Math.min(...L.map(t => fit(t, max, s, w, min)[1]));
  IP.wid = wid; const chev = IP.chev = (x, y, r, c) => { ctx.strokeStyle = c; ctx.lineWidth = 1.5 * IP.z; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.stroke(); ctx.lineCap = 'butt'; };
  const hit = (x, y, w, h, f) => M.hits.push({ x, y, w, h, f });
  /* r3.894.0：新手教學要指得到畫面上的東西：教學中把按鈕、清單列、分頁……的位置照名字記下來（每格重記） */
  const mark = IP.mark = (k, x, y, w, h) => { if (G.TUT && G.TUT.on) M.nm[k] = [x, y, w, h]; }; M.nm = {};
  const line = IP.line = (x, y, w, c, t) => { ctx.fillStyle = c || C.line; ctx.fillRect(x, y, w, t || .8); };
  const dia = IP.dia = (x, y, r, c) => { ctx.fillStyle = c || C.red; ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath(); ctx.fill(); };
  /* 組好的筆畫：同尺寸只組一次 */
  const PC = new Map(); function brush(k, w, h, tail, mode) { const D = G.DPR || 2, key = [k, Math.round(w), Math.round(h), mode, D, SU.ready()].join(); let c = PC.get(key); if (c) { PC.delete(key); PC.set(key, c); return c; }
    c = document.createElement('canvas'); c.width = Math.ceil(w * D); c.height = Math.ceil(h * D); const g = c.getContext('2d'); g.scale(D, D);
    if (mode === 'both') { const m = w * .5; g.save(); g.beginPath(); g.rect(0, 0, m + .4, h); g.clip(); SU.stroke(g, k, 0, 0, w, h, tail); g.restore(); g.save(); g.beginPath(); g.rect(m, 0, w - m, h); g.clip(); SU.stroke(g, k, 0, 0, w, h, tail, true); g.restore(); }
    else SU.stroke(g, k, 0, 0, w, h, tail, mode === 'flip');
    PC.set(key, c); if (PC.size > 24) PC.delete(PC.keys().next().value); return c; }
  const BR = IP.brush = (k, x, y, w, h, tail, mode, p) => { const c = brush(k, w, h, tail, mode); if (p !== undefined && p < 1) { const sw = Math.max(1, c.width * p); ctx.drawImage(c, 0, 0, sw, c.height, x, y, w * p, h); } else ctx.drawImage(c, x, y, w, h); };
  /* 換選項時紅筆由左刷開 */
  let SW0 = { k: '', t: 0 }; const wipe = k => { const n = performance.now(); if (SW0.k !== k) SW0 = { k, t: n }; const p = Math.min(1, (n - SW0.t) / 150); return .25 + .75 * (1 - (1 - p) * (1 - p)); };

  /* ---------- 元件 ---------- */
  IP.head = function (t, x, y, w, rt) { const z = IP.z; if (rt && wid(t, 12, 900) + wid(rt, 12, 700) > w - 34 * z) rt = '';   /* 太窄：右邊的數字讓給標題 */ const rw = rt ? wid(rt, 12, 700) + 8 * z : 0; TF(t, x + 26 * z, y, w - 38 * z - rw, 16, C.ink, 'left', 900, 11); if (rt) T(rt, x + w - 12 * z, y, 12, C.sub, 'right', 700); const ly = y + 14 * z * Math.max(1, G.FS0()); line(x + 8 * z, ly, w - 12 * z, 'rgba(110,74,48,.75)', 1); dia(x + w - 4 * z, ly + .5, 3.2 * z); return ly + 7 * z; };
  /* items：{ n, tag, tagc, dim, icon, ring, mark（◆勾選／◇沒勾）, col }；選中＝紅筆 */
  IP.list = function (key, x, y, w, h, L, cur, set, o) { o = o || {}; const z = IP.z, U = M.ui, ic = w > 165 * z, tw0 = Math.max(0, ...L.map(it => it.tag ? wid(it.tag, 11, 700) + 10 * z : 0)), nx0 = L.some(it => it.mark !== undefined) ? 27.4 * z : ic && L.some(it => it.icon) ? 8 * z + Math.min(27 * z, (o.rh || Math.max(35 * z, 29 * fsz())) - 7 * z) + 7 * z : 8 * z, Q = IP.names(key, L.map(it => String(it.n)), Math.max(40 * z, w - 14 * z - tw0 - nx0), 14.5, 13), RH = Math.max(o.rh || Math.max(35 * z, 29 * fsz()), Q.two ? 2.8 * Q.s * fsz() : 0), tot = L.length * RH; if (tot > h) h = Math.floor(h / RH) * RH; const off = U.scrollArea(key, x, y, w, h, tot); U.clip(x - 8 * z, y, w + 10 * z, h);
    L.forEach((it, i) => { const yy = y + off + i * RH, on = i === cur; if (yy > y + h || yy + RH < y) return;
      if (on) BR('red', x - 6 * z, yy + 2 * z, w + 2 * z, RH - 4 * z, 24 * z, '', wipe(key + i)); else if (i < L.length - 1 && i + 1 !== cur) line(x + 2 * z, yy + RH - .5, w - 12 * z);
      if (it.tag) { T(it.tag, x + w - 12 * z, yy + RH / 2 + 2, 11, on ? '#FFDFA8' : it.tagc || C.sub, 'right', 700); }
      let nx = x + 8 * z; if (it.mark !== undefined) { const r = 5.2 * z, my = yy + RH / 2; if (it.mark) dia(nx + r, my, r, C.red); else { ctx.strokeStyle = 'rgba(110,74,48,.6)'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(nx + r, my - r); ctx.lineTo(nx + r * 2, my); ctx.lineTo(nx + r, my + r); ctx.lineTo(nx, my); ctx.closePath(); ctx.stroke(); } nx += r * 2 + 9 * z; } else if (it.icon && w > 165 * z) { const is = Math.min(27 * z, RH - 7 * z), cx = x + 8 * z + is / 2, cy = yy + RH / 2; ctx.fillStyle = '#2B211A'; ctx.beginPath(); ctx.arc(cx, cy, is / 2, 0, 6.283); ctx.fill(); ctx.strokeStyle = it.ring || 'rgba(224,172,88,.75)'; ctx.lineWidth = 1.2; ctx.stroke(); it.icon(cx - is * .4, cy - is * .4, is * .8); nx += is + 7 * z; }
      IP.lines(Q, i, nx, yy + RH / 2 + 2, on ? C.cream : it.dim ? C.dim : it.col || C.ink, 'left', on ? 900 : 700);
      const t0 = Math.max(yy, y), b0 = Math.min(yy + RH, y + h); if (b0 > t0) { mark('row:' + it.n, x - 4 * z, t0, w, b0 - t0); hit(x - 4 * z, t0, w, b0 - t0, () => set(i)); } });
    mark('list:' + key, x - 4 * z, y, w, Math.min(h, tot)); ctx.restore(); IP.more(x + w / 2 - 4 * z, y + h + 5 * z, -off + h < tot - 4); };
  /* 可捲動的一塊：f(y) 畫內容並回傳結尾 y；內容高度記在 key，下一格就有捲動範圍 */
  /* 捲動邊緣淡出：把底圖那一條用漸層蓋回去（同位置同尺寸只做一次） */
  const FD = new Map(); function fade(x, y, w, h, up) { const c0 = BG && BG.c; if (!c0) return; const D = c0.width / Math.ceil(G.LW * Math.min(2, G.DPR || 2)) * Math.min(2, G.DPR || 2), X = Math.max(0, Math.round(x * D)), Y = Math.round(y * D), W = Math.min(c0.width - X, Math.round(w * D)), H = Math.round(h * D), k = [BG.key, X, Y, W, H, up].join(); let c = FD.get(k); if (!c) { c = document.createElement('canvas'); c.width = Math.max(1, W); c.height = Math.max(1, H); const g = c.getContext('2d'); g.drawImage(c0, X, Y, W, H, 0, 0, W, H); g.globalCompositeOperation = 'destination-in'; const q = g.createLinearGradient(0, up ? H : 0, 0, up ? 0 : H); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(.85, '#000'); g.fillStyle = q; g.fillRect(0, 0, W, H); FD.set(k, c); if (FD.size > 8) FD.delete(FD.keys().next().value); } ctx.drawImage(c, X / D, Y / D, W / D, H / D); }
  const TOT = {}; IP.scroll = function (key, x, y, w, h, f) { const U = M.ui, z = IP.z, tot = TOT[key] || 0, off = U.scrollArea(key, x - 4 * z, y, w + 8 * z, h, tot); U.clip(x - 6 * z, y, w + 12 * z, h); let e = y; try { e = f(y + off); } finally { ctx.restore(); } TOT[key] = e - (y + off); if (-off + h < tot - 6) fade(x - 6 * z, y + h - 20 * z, w + 12 * z, 20 * z, 0); if (off < -2) fade(x - 6 * z, y, w + 12 * z, 14 * z, 1); IP.more(x + w / 2, y + h - 1 * z, -off + h < tot - 6); };
  /* 圓格：每列 cols 個；items { n, draw(x, y, s), ring, up, dot, lk, dim, sub }；選中＝朱紅底 */
  IP.grid = function (key, x, y, w, h, L, cur, set, o) { o = o || {}; const z = IP.z, U = M.ui, cols = o.cols || 3, CW = w / cols, Q = IP.names(key + 'g', L.map(it => String(it.n)), CW - 6 * z, 12.5, 11), lh = (Q.two ? 2.4 * Q.s : 15) * fsz(), rows = Math.max(o.rows || 2, Math.floor(h / (Math.min(CW * .92, 82 * z) + lh + 10 * z))), RH = h / rows, tot = Math.ceil(L.length / cols) * RH, r = Math.min(CW * .4, (RH - lh - 10 * z) / 2, 38 * z), off = U.scrollArea(key, x, y, w, h, tot); U.clip(x - 4 * z, y, w + 8 * z, h);
    L.forEach((it, i) => { const cx = x + (i % cols + .5) * CW, yy = y + off + Math.floor(i / cols) * RH, cy = yy + r + 4 * z, on = i === cur; if (yy > y + h || yy + RH < y) return; IP.disc(cx, cy, r, on, it.ring); if (it.draw) { ctx.save(); if (it.dim) ctx.globalAlpha *= .4; it.draw(cx - r * .74, cy - r * .74, r * 1.48); ctx.restore(); }
      if (it.up) T('▲', cx + r * .72, cy - r * .68, 13, '#2F8F3A', 'center', 900); if (it.dot) { ctx.fillStyle = '#D8432C'; ctx.beginPath(); ctx.arc(cx - r * .74, cy - r * .7, 4 * z, 0, 6.283); ctx.fill(); } if (it.lk) { ctx.fillStyle = C.red; G.rr(cx + r * .42, cy + r * .5, 17 * z, 17 * z, 3); ctx.fill(); T('鎖', cx + r * .42 + 8.5 * z, cy + r * .5 + 9 * z, 10.5, C.cream, 'center', 900); }
      IP.lines(Q, i, cx, cy + r + 5 * z + (Q.two ? Q.L[i].length * .58 * Q.s * fsz() : lh / 2), on ? C.red : it.dim ? C.dim : C.ink, 'center', on ? 900 : 700); U.hit(cx - CW / 2, yy, CW, RH, () => set(i)); });
    mark('list:' + key, x, y, w, Math.min(h, tot)); ctx.restore(); IP.more(x + w / 2, y + h + 1 * z, -off + h < tot - 6); };
  IP.disc = (cx, cy, r, on, ring) => { const g = ctx.createRadialGradient(cx - r * .3, cy - r * .4, r * .1, cx, cy, r); g.addColorStop(0, on ? '#B53A26' : '#43332A'); g.addColorStop(1, on ? '#7E1E12' : '#251A14'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); ctx.fill(); ctx.strokeStyle = ring || (on ? '#E9B06A' : 'rgba(224,172,88,.8)'); ctx.lineWidth = Math.max(1.4, r * .05); ctx.stroke(); if (on) { ctx.strokeStyle = '#A02E1E'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, r + 2.6, 0, 6.283); ctx.stroke(); } };
  /* 裝備說明：名字＋品質印＋每列數值（有 cmp＝跟身上比，變好的排前面）＋套裝、靈紋；by＝下面按鈕的上緣 */
  IP.item = function (a, x, w, it, cmp, by, pt) {   /* pt＝夥伴的裝備：套裝效果只算主角身上的，夥伴頁不列 */ const z = a.z, Rr = G.RPG, t = Rr.TPL[it.t], q = Rr.QUAL[it.q], st = Rr.itemStats(it), cs = cmp && cmp !== it ? Rr.itemStats(cmp) : null, req = Rr.reqOf(it), nm0 = Rr.name(it), y0 = IP.name(wid(nm0, 13, 900) > w - wid(q.n, 12, 900) - 24 * z ? nm0.replace(/^【[^】]*】/, '') : nm0, x, a.y + 48 * z, w, q.n, 20, UV.inv(q.c)), K = Math.max(1, G.FS0()), rh = Math.max(24 * z, 20.5 * fsz()), un = k => { const f = Rr.AFF[k]; return f ? f[2] || '' : ''; }, nm = k => Rr.STATN[k] || (Rr.AFF[k] || [k])[0], nf = (v, k) => (Math.abs(v) >= 1000 && un(k) !== '%' ? Math.round(v) : Math.round(v * 10) / 10) + un(k);
    IP.scroll('inkit' + (it.u || 0), x, y0, w, by - y0 - 4 * z, y => { y = IP.row(Rr.SLOTN[t.slot] + '　Lv ' + it.lv + (it.en ? '　+' + it.en : ''), '需求 Lv ' + req, x, y, w, rh, req > Rr.d().lv ? C.red : C.sub);
      const rk = k => cs ? st[k] === undefined ? 4 : cs[k] === undefined ? 1 : st[k] > cs[k] ? 0 : st[k] === cs[k] ? 2 : 3 : 0, ks = Object.keys(st).filter(k => st[k]).concat(cs ? Object.keys(cs).filter(k => st[k] === undefined && cs[k]) : []).map((k, i) => [k, i]).sort((p, r) => rk(p[0]) - rk(r[0]) || p[1] - r[1]).map(p => p[0]), dw = cs ? wid('▲0000.0', 12.5, 900) : 0;
      for (const k of ks) { const dv = cs ? Math.round(((st[k] || 0) - (cs[k] || 0)) * 10) / 10 : 0, lost = st[k] === undefined; T(nm(k), x, y + rh / 2 + 1, 13, C.sub); T(lost ? '失去' : '+' + nf(st[k], k) + (Rr.RT[k] ? ' (' + Math.round(Rr.rtPct(st[k]) * 10) / 10 + '%)' : ''), x + w - dw - (cs ? 8 * z : 0), y + rh / 2 + 1, 13, lost ? C.dim : C.ink, 'right'); if (cs) T(dv ? (dv > 0 ? '▲' : '▼') + nf(Math.abs(dv), k) : '—', x + w, y + rh / 2 + 1, 12.5, dv > 0 ? C.up : dv < 0 ? C.red : C.dim, 'right', 900); line(x, y + rh - .5, w); y += rh; }
      if (it.set && !pt) { const S = Rr.SETS[it.set], n = (Rr.S.setCount || {})[it.set] || 0; y += 6 * z; dia(x + 5 * z, y + 9 * z * K, 3.6 * z); T('套裝【' + S.n + '】已穿 ' + n + '／4', x + 14 * z, y + 10 * z * K, 13, C.red, 'left', 900); y += 20 * z * K; y = IP.para('2 件：' + S.d2, x + 14 * z, y, w - 14 * z, 12, n >= 2 ? C.up : C.sub); y = IP.para('4 件：' + S.d4, x + 14 * z, y, w - 14 * z, 12, n >= 4 ? C.up : C.sub); }
      const RL = G.RUNE && G.RUNE.lines ? G.RUNE.lines(it) : []; if (RL.length) { y += 6 * z; dia(x + 5 * z, y + 9 * z * K, 3.6 * z); T('靈紋・招式', x + 14 * z, y + 10 * z * K, 13, C.red, 'left', 900); y += 20 * z * K; for (const [s] of RL) y = IP.para(s, x + 14 * z, y, w - 14 * z, 12, C.ink); }
      return y + 4 * z; }); };
  /* 小標＋說明 */
  IP.sec = (h, v, x, y, w, col, s) => { const z = IP.z, K = Math.max(1, G.FS0()); mark('sec:' + h, x, y, w, 40 * z * K); dia(x + 5 * z, y + 9 * z * K, 3.6 * z); T(h, x + 14 * z, y + 10 * z * K, 13, C.red, 'left', 900); return IP.para(v, x + 14 * z, y + 19 * z * K, w - 14 * z, s || 13, col || C.ink) + 5 * z; };
  /* 一排按鈕（最後一個＝主要） */
  IP.btns = function (x, y, w, L) { const z = IP.z, n = L.length, mw = n === 1 ? Math.min(w, 176 * z) : (w - (n - 1) * 5 * z) / n; let bx = n === 1 ? x + (w - mw) / 2 : x; const h = IP.BH(), bs = same(L.map(q => String(q[0])), mw - Math.min(h * 1.1, mw * .3), 15, 900, 9.5); for (const [t, f, k] of L) { IP.btn(bx, y, mw, h, t, f, k || 'sub', n > 1 ? bs : 0); bx += mw + 5 * z; } };
  /* 下面還有：小紅三角 */
  IP.more = function (x, y, on) { if (!on) return; const z = IP.z, d = Math.sin(performance.now() / 260) * 1.2; ctx.fillStyle = C.red; ctx.beginPath(); ctx.moveTo(x - 6 * z, y - 3 + d); ctx.lineTo(x + 6 * z, y - 3 + d); ctx.lineTo(x, y + 4 * z + d); ctx.closePath(); ctx.fill(); };
  IP.seal = function (t, rx, cy, col) { const z = IP.z, w = wid(t, 12, 700) + 14 * z, h = 19 * z * Math.max(1, G.FS0() * .96); ctx.fillStyle = col || C.red; G.rr(rx - w, cy - h / 2, w, h, 3); ctx.fill(); T(t, rx - w / 2, cy + 1, 12, C.cream, 'center', 700); return w; };
  IP.name = function (t, x, y, w, seal, s, sc) { const z = IP.z; mark('name', x, y - 17 * z, w, 36 * z); const sw = seal ? IP.seal(seal, x + w, y, sc) + 8 * z : 0; TF(t, x, y, w - sw, s || 24, C.ink, 'left', 900, 13); const ly = y + 17 * z * Math.max(1, G.FS0()); line(x, ly, w, 'rgba(110,74,48,.6)', 1); return ly + 6 * z; };
  /* 一排選項（難度）：選中＝紅筆；off＝還不能選 */
  IP.diff = function (x, y, w, h, L, cur, set) { const n = L.length, iw = w / n, ds = same(L.map(it => String(it.t)), iw - 6, 13.5, 900, 9.5); L.forEach((it, i) => { const ix = x + i * iw, on = i === cur; if (on) BR('red', ix - 2, y + h * .06, iw + 2, h * .88, Math.min(20 * IP.z, iw * .3), ''); TF(it.t, ix + iw / 2, y + h / 2 + 2, iw - 6, ds, on ? C.cream : it.off ? C.dim : C.ink, 'center', on ? 900 : 700); if (!on && !it.off) hit(ix, y, iw, h, () => set(i)); }); return y + h; };
  IP.row = function (l, v, x, y, w, h, col) { mark('line:' + l, x, y, w, h); T(l, x, y + h / 2 + 1, 13, C.sub, 'left', 700); const lw = wid(l, 13, 700); if (v !== undefined) TF(v, x + w, y + h / 2 + 1, w - lw - 12 * IP.z, 13, col || C.ink, 'right', 700); line(x, y + h - .5, w); return y + h; };
  IP.rh = () => Math.max(26 * IP.z, 22 * fsz());
  /* 按鈕：main 黑筆、sub 米色筆、off 淡掉（按了照樣回報原因） */
  IP.btn = function (x, y, w, h, t, f, kind, fs) { const off = kind === 'off', sub = kind === 'sub'; ctx.save(); if (off) ctx.globalAlpha *= .42; BR(sub ? 'cream' : 'a', x, y, w, h, Math.min(h * .9, w * .24), 'both'); ctx.restore(); TF(t, x + w / 2, y + h / 2 + 2, w - Math.min(h * 1.1, w * .3), fs || (sub ? 14 : 15.5), sub ? C.ink : off ? '#5A4634' : C.cream, 'center', 900); mark('btn:' + String(t).split('　')[0], x, y - 3, w, h + 6); if (f) hit(x, y - 3, w, h + 6, f); };
  IP.BH = () => 37 * IP.z * Math.min(1.12, Math.max(1, G.FS0()));
  IP.para = function (t, x, y, w, s, col, lh, wt, max) { ctx.font = `${wt || 700} ${s * fsz()}px ${F()}`; let L = G.wrap(String(t), w); if (max && L.length > max) { L = L.slice(0, max); L[max - 1] = L[max - 1].slice(0, -1) + '…'; } lh = (lh || s * 1.5) * fsz(); L.forEach((q, i) => T(q, x, y + lh * (i + .5), s, col || C.ink, 'left', wt || 700)); return y + L.length * lh; };

  /* ---------- 大圖 ---------- */
  const BI = new Map(); function bust(k) { let o = BI.get(k); if (o) { BI.delete(k); BI.set(k, o); return o; } o = { im: new Image(), ok: 0, bad: 0 }; o.im.onload = () => { o.ok = 1; }; o.im.onerror = () => { o.bad = 1; }; o.im.src = 'a/bust/bust_' + k + '.webp?v=' + G.VER; BI.set(k, o); if (BI.size > 8) BI.delete(BI.keys().next().value); return o; }
  const ST = G.DATA['438_ink_page'].ST;
  /* 不只一位的頭目：每一位都要出現。b＝半身像、u＝動作圖集、p＝圖集裡的動作字首、n＝名字；沒有 b 的先畫動作圖（補了半身像只要在這裡加 b） */
  const MB = G.DATA['438_ink_page'].MB;
  /* 圖集裡只取某一位的動作 */
  const SB = new WeakMap(); IP.sub = (u, p) => { if (!u || !p) return u; let m = SB.get(u); if (!m) SB.set(u, m = {}); if (!m[p]) { const act = {}; for (const k in u.act) if (k.indexOf(p + '_') === 0) act[k] = u.act[k]; m[p] = Object.assign(Object.create(u), { act }); } return m[p]; };
  /* 頭目 id → { b: 半身像 [], u: 動作圖 [], m: 每一位 [] } */
  const AR = {}; IP.boss = function (id, nm) { if (AR[id]) return AR[id]; const D = (G.BOSS && G.BOSS.DEF[id]) || {}, BN = (G.DLG && G.DLG.BN) || {}; let b = ST[id] || (BN[nm || D.name] ? [BN[nm || D.name]] : id.indexOf('sz_') === 0 ? [id.slice(3)] : D.bust ? [D.bust] : [id]);
    const m = MB[id]; if (m && m.every(q => q.b)) b = m.map(q => q.b);
    return AR[id] = { m, b, u: (D.actors && D.actors.length ? D.actors.map(a => a.unit || D.unit) : [D.unit]).filter(Boolean).filter((q, i, L) => L.indexOf(q) === i).slice(0, 2), id }; };
  const UA = {}; function unit(k) { const u = A.get(k); if (u && u.ready !== false && u.act) return u; if (!UA[k]) { UA[k] = 1; A.load(k).catch(() => { UA[k] = 0; }); } return null; }
  const idle = (u, id) => { const K = Object.keys(u.act), pre = id === 'ezo_shadow' ? 'bear' : ''; return K.find(k => /^[a-z0-9]+(_p1)?_idle(_right3q|_left3q)?$/.test(k) && k.indexOf(pre) === 0) || K.find(k => /idle/.test(k) && k.indexOf(pre) === 0 && !/fox|_x$/.test(k)) || K.find(k => /idle/.test(k)) || K[0]; };
  /* 原圖在左右邊界被切齊的（手臂、披風），補一段淡出，不留直線 */
  const FE = new WeakMap(); function art(im, h, ov) { const c0 = SU.cut(im, Math.round(h), 1); if (!c0) return null; let c = FE.get(c0.c); if (c) return c; const b = SU.bbox(im), wide = ov && c0.w > ov, l = wide || b[0] < .02, r = wide || b[0] + b[2] > .98; if (!l && !r) { FE.set(c0.c, c0); return c0; }
    const k = document.createElement('canvas'), W = k.width = c0.c.width, H = k.height = c0.c.height, g = k.getContext('2d'); g.drawImage(c0.c, 0, 0); g.globalCompositeOperation = 'destination-in'; const q = g.createLinearGradient(0, 0, W, 0); q.addColorStop(0, l ? 'rgba(0,0,0,0)' : '#000'); q.addColorStop(.17, '#000'); q.addColorStop(.83, '#000'); q.addColorStop(1, r ? 'rgba(0,0,0,0)' : '#000'); g.fillStyle = q; g.fillRect(0, 0, W, H); c = { c: k, w: c0.w, h: c0.h }; FE.set(c0.c, c); return c; }
  /* 在框裡畫對手：底對齊；沒有半身像的用動作圖，最多放大 1.25 倍（以實際像素計） */
  /* 每一位都畫：有半身像的在後面當主圖，其他人站前面；都沒有半身像就並排 */
  const figK = () => 1.7 / (G.DPR || 2) * 1.3; function fig(q, cx, by, mw, mh, id) { const u0 = unit(q.u), u = IP.sub(u0, q.p); if (!u) return 0; const an = idle(u, id), r = u.act[an], f0 = r.f[0], X = G.BESTIARY && G.BESTIARY.X;
    if (id === 'kyubi' && X) { const b = X.ubox(u, { code: 'B:kyubi', kind: 'b', id }), k = Math.min(figK() * 1.25, mh / (b.up + b.dn), mw / (2 * Math.max(b.l, b.r))), bw = 2 * Math.max(b.l, b.r) * k / .72, bh = (b.up + b.dn) * k / .72; X.drawUnit(u, an, cx - bw / 2, by - bh, bw, bh, G.t * 16.7, false, b, { id, D: G.BOSS.DEF.kyubi }, true); return (b.up + b.dn) * k; }
    const f = A.frameAt ? A.frameAt(r, G.t * 16.7) : f0, im = u.imgs[f[7] || 0], k = Math.min(figK(), mh / f0[3], mw / f0[2]); if (!im) { if (u0.pg) u0.pg(f[7] || 0); return f0[3] * k; } ctx.save(); ctx.fillStyle = 'rgba(40,26,16,.28)'; ctx.beginPath(); ctx.ellipse(cx, by, f0[2] * k * .42, 6 * IP.z, 0, 0, 6.283); ctx.fill(); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(im, f[0], f[1], f[2], f[3], cx - f0[2] * k / 2 + (f0[4] - f[4]) * k, by - f[5] * k, f[2] * k, f[3] * k); ctx.restore(); return f0[3] * k; }
  function many(o, x, y, w, h, lab) { const z = IP.z, B = o.m.filter(q => q.b), U = o.m.filter(q => !q.b), lb = lab && o.m.length > 1, by = y + h - (lb ? 24 : 14) * z, tag = (n, cx, b) => { if (lb && n) { b = b || y + h; const tw = IP.wid(n, 12, 900) + 14 * z; ctx.fillStyle = 'rgba(43,33,26,.82)'; G.rr(cx - tw / 2, b - 19 * z, tw, 17 * z, 3); ctx.fill(); IP.txt(n, cx, b - 10 * z, 12, C.cream, 'center', 900); } };
    /* 窄直欄（平板）：上下排，不擠在一起 */
    if (o.m.length > 1 && w < h * .8) { const ch = h / o.m.length; o.m.forEach((q, i) => { const b = y + ch * (i + 1), cx = x + w / 2, lh = lb ? 22 * z : 6 * z; if (q.b) { const g = bust(q.b); if (g.ok) { let hh = ch - lh * .4, c = SU.cut(g.im, Math.round(hh), 1); if (c && c.w > w) hh = hh * w / c.w; c = art(g.im, hh, 0); if (c) ctx.drawImage(c.c, cx - c.w / 2, b - lh * .4 - c.h, c.w, c.h); } } else fig(q, cx, b - lh - 2 * z, w * .92, ch - lh - 6 * z, o.id); tag(q.n, cx, b); }); return; }
    if (B.length) { const fw = U.length ? w * Math.min(.52, .3 * U.length + .08) : 0, bw = w - fw * .62, q = bust(B[0].b); if (q.ok) { let hh = h * (U.length ? .92 : 1), c = SU.cut(q.im, Math.round(hh), 1); const mx = bw + (U.length ? 10 : 40) * z; if (c && c.w > mx) hh = hh * mx / c.w; c = art(q.im, hh, U.length ? 0 : w); if (c) ctx.drawImage(c.c, U.length ? x - 4 * z : x + (w - c.w) / 2, y + h - c.h, c.w, c.h); } if (U.length) { const cw = fw / U.length; tag(B[0].n, x + (w - fw) * .5); U.forEach((q, i) => { const cx = x + w - fw + cw * (i + .5) - 6 * z; fig(q, cx, by, cw * 1.22, h * .62, o.id); tag(q.n, cx); }); } return; }
    const cw = w / U.length; U.forEach((q, i) => { const cx = x + cw * (i + .5); fig(q, cx, by, cw * 1.1, h * .82, o.id); tag(q.n, cx); }); }
  IP.art = function (o, x, y, w, h, lab) { if (!o || w < 90) return; if (o.m && !(o.m.length > 1 && o.m.every(q => q.b))) return many(o, x, y, w, h, lab); const list = (o.b || []).map(bust), L = list.filter(q => !q.bad);
    /* 三位都有半身像：錯開站，第一位在最前面 */
    if (L.length > 2) { const n = L.length, hh0 = h * .64; for (let j = n - 1; j >= 0; j--) { const q = L[j]; if (!q.ok) continue; let hh = hh0, c = SU.cut(q.im, Math.round(hh), 1); if (!c) continue; if (c.w > w * .74) hh = hh * w * .74 / c.w; c = art(q.im, hh, 0); if (c) ctx.drawImage(c.c, j % 2 ? x + w - c.w : x, y + h - c.h - (h - hh) * j / (n - 1), c.w, c.h); } return; }
    if (list.length && L.length) { const two = L.length > 1; [...L].reverse().forEach((q, j) => { if (!q.ok) return; const back = two && j === 0; let hh = h * (two ? .86 : 1), c = SU.cut(q.im, Math.round(hh), 1); if (!c) return; const mx = two ? w * .8 : w + 40 * IP.z; if (c.w > mx) hh = hh * mx / c.w; c = art(q.im, hh, two ? 0 : w);
        ctx.save(); if (back) ctx.globalAlpha *= .8; ctx.drawImage(c.c, back ? x + w - c.w : two ? x : x + (w - c.w) / 2, y + h - c.h - (back ? h * .14 : 0), c.w, c.h); ctx.restore(); }); return; }
    const U = (o.u || []).map(unit), n = U.length; U.forEach((u, j) => { if (!u) return; const an = idle(u, o.id), r = u.act[an], f = A.frameAt ? A.frameAt(r, G.t * 16.7) : r.f[0], im = u.imgs[f[7] || 0]; if (!im) { if (u.pg) u.pg(f[7] || 0); return; }
      const D = G.DPR || 2, f0 = r.f[0], k = Math.min(1.7 / D * 1.25, h * .8 / f0[3], w / n / f0[2] * 1.12), cx = x + w * (j + .5) / n, by = y + h - 14 * IP.z; ctx.save(); ctx.fillStyle = 'rgba(40,26,16,.28)'; ctx.beginPath(); ctx.ellipse(cx, by, f0[2] * k * .42, 6 * IP.z, 0, 0, 6.283); ctx.fill(); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(im, f[0], f[1], f[2], f[3], cx - f0[2] * k / 2 + (f0[4] - f[4]) * k, by - f[5] * k, f[2] * k, f[3] * k); ctx.restore(); }); };

  /* 店舖／任務物件圖（a/sumi，512）：載好時淡入 */
  const SI = new Map(); IP.sumi = function (k, cx, cy, s, a) { let o = SI.get(k); if (o) { SI.delete(k); SI.set(k, o); } else { o = { im: new Image(), ok: 0 }; o.im.onload = () => { o.ok = 1; o.t = performance.now(); }; o.im.src = 'a/sumi/' + k + '.webp?v=' + G.VER; SI.set(k, o); if (SI.size > 10) SI.delete(SI.keys().next().value); }
    if (!o.ok) return; const p = Math.min(1, (performance.now() - o.t) / 160); ctx.save(); ctx.globalAlpha *= (a === undefined ? 1 : a) * p;
    ctx.imageSmoothingQuality = 'high'; ctx.drawImage(o.im, cx - s / 2, cy - s / 2, s, s); ctx.restore(); };
  /* 風景縮圖：邊緣暈開（同一張同尺寸只做一次） */
  const SC1 = new WeakMap(); IP.scene = function (im, x, y, w, h, a) { if (!im || !(im.width || im.naturalWidth)) return false; const D = G.DPR || 2, k = Math.round(w) + 'x' + Math.round(h) + '@' + D; let m = SC1.get(im); if (!m) SC1.set(im, m = {});
    let c = m[k]; if (!c) { for (const q in m) delete m[q]; c = m[k] = document.createElement('canvas'); c.width = Math.ceil(w * D); c.height = Math.ceil(h * D); const g = c.getContext('2d'), iw = im.width, ih = im.height, s = Math.max(c.width / iw, c.height / ih); g.imageSmoothingQuality = 'high'; g.drawImage(im, (c.width - iw * s) / 2, (c.height - ih * s) * .15, iw * s, ih * s);
      const f = Math.min(c.width, c.height) * .2; g.globalCompositeOperation = 'destination-in'; for (const [x0, y0, x1, y1] of [[0, 0, c.width, 0], [0, 0, 0, c.height]]) { const L = x1 || y1, q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(f / L, '#000'); q.addColorStop(1 - f / L, '#000'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, c.width, c.height); } }
    ctx.save(); if (a !== undefined) ctx.globalAlpha *= a; ctx.drawImage(c, x, y, w, h); ctx.restore(); return true; };
  /* 物品圖（a/ic2，128）：墨暈當底，不放大超過原尺寸太多 */
  const PI = {}; IP.pic = function (n, cx, cy, s, a) { let o = PI[n]; if (!o) { o = PI[n] = { im: new Image(), ok: 0 }; o.im.onload = () => { o.ok = 1; }; o.im.src = 'a/ic2/' + n + '.webp?v=' + G.VER; } s = Math.min(s, 200 / (G.DPR || 2) * 1.1); const g = ctx.createRadialGradient(cx, cy, s * .1, cx, cy, s * .85); g.addColorStop(0, 'rgba(60,40,26,.34)'); g.addColorStop(.6, 'rgba(60,40,26,.14)'); g.addColorStop(1, 'rgba(60,40,26,0)'); ctx.fillStyle = g; ctx.fillRect(cx - s, cy - s, s * 2, s * 2);
    if (o.ok) { ctx.save(); if (a !== undefined) ctx.globalAlpha *= a; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(o.im, cx - s / 2, cy - s / 2, s, s); ctx.restore(); } };

  /* ---------- 開頁與外框 ---------- */
  IP.open = function (o) { IP.preload(); SW0 = { k: '', t: 0 }; UV.openNpc({ glyph: '', title: o.title, ink: o, draw() {}, onClose: () => { if (o.onClose) o.onClose(); } }); };
  /* 選單關掉就把外框、筆畫、大圖還回去 */
  IP.free = () => { BG = null; FD.clear(); PC.clear(); BI.clear(); SI.clear(); }; { const cl0 = M.close; M.close = function () { const r = cl0.apply(this, arguments); if (!M.open) IP.free(); return r; }; }
  IP.frame = function (o) { M.hits = []; M.area = []; M.nm = {}; const FS = G.FS; G.FS0 = FS; const pine = o.pine !== false, g = geo(pine), z = IP.z = g.z; IP.tall = Math.max(1, Math.min(1.35, g.LH / (390 * z)));   /* r3.831.0：平板比手機高多少（主角、格子、主選單間距用） */ G.FS = () => FS() * z; if (BG === null) BG = undefined;
    try { ctx.drawImage(compose(g), 0, 0, G.LW, G.LH); const K = Math.min(1.18, Math.max(1, FS()));
      /* 左：標題、分頁、數字 */
      const lx = g.sl + (g.sl > 20 ? 0 : 12 * z), ty = G.SAFE.t + 40 * z, tab = o.tabs ? o.tabs() : [], is = 28 * z * K, mr = g.sl + g.mw; if (!o.bare) { icon(o.icon, lx, ty - is / 2, is); TF(o.title, lx + is + 7 * z, ty + 1, mr - lx - is - 9 * z, 20, C.gold, 'left', 900, 12); if (o.titleTap) hit(0, 0, mr, ty + is * .7, o.titleTap); }
      const st = o.stat && o.stat(), sy = g.bot - 26 * z, t0 = ty + 48 * z, ph = tab.length > 1 ? Math.min(46 * z, (sy - 32 * z * K - t0) / (tab.length - 1)) : 0, th = Math.min(32 * z * K, ph ? ph - 4 * z : 99);
      tab.forEach((b, i) => { const cy = t0 + i * ph, on = !!b.on; if (on) { BR('cream', lx - 14 * z, cy - th / 2, mr + 26 * z - lx + 14 * z, th, 40 * z, 'flip'); dia(lx + 5 * z, cy, 4.2 * z); } TF(b.t, lx + 17 * z, cy + 2, mr - lx - 17 * z, 17, on ? C.ink : b.off ? '#8E8068' : C.cream, 'left', on ? 900 : 700);
        if (b.dot) dia(lx + 17 * z + Math.min(wid(b.t, 17, 700), mr - lx - 17 * z) + 7 * z, cy - 7 * z, 3 * z, '#E2563C'); mark('tab:' + b.t, Math.max(0, lx - 14 * z), cy - ph / 2, mr + 20 * z - lx + 14 * z, ph); if (!on) hit(Math.max(0, lx - 14 * z), cy - ph / 2, mr + 20 * z - lx + 14 * z, ph, () => { b.f(); }); });
      /* 沒有分頁的頁面：左邊放主人的半身像 */
      if (!tab.length && o.host) { const q = bust(o.host); if (q.ok) { const top = ty + 26 * z, bh = Math.min(sy - 16 * z - top, 170 * z), c0 = art(q.im, bh); if (c0 && bh > 60) { const mx = mr + 14 * z - g.sl, k = Math.min(1, mx / c0.w), c = k < 1 ? art(q.im, bh * k) : c0; ctx.drawImage(c.c, g.sl + (mx - c.w) / 2 - 4 * z, sy - 14 * z - c.h, c.w, c.h); } } }
      const lk = o.link && o.link(); if (lk) { const w0 = Math.min(wid(lk.t, 15, 900), mr - lx - 22 * z); TF(lk.t, lx + 4 * z, sy, mr - lx - 22 * z, 15, C.gold, 'left', 900); chev(lx + 4 * z + w0 + 9 * z, sy, 4 * z, C.gold); hit(Math.max(0, lx - 10 * z), sy - 20 * z, w0 + 48 * z, 40 * z, lk.f); }
      if (st) { T(st[0], lx + 4 * z, sy, 13, '#CDBFA2', 'left', 700); const w0 = wid(st[0], 13, 700); TF(st[1], lx + 4 * z + w0 + 9 * z, sy, mr - lx - w0 - 13 * z, 15, C.gold, 'left', 900); }
      /* 下：說明、返回 */
      const nt = o.note && o.note(), aw = 20 * z, bw = wid('返回', 16, 900) + aw + 9 * z; if (nt) TF(nt, g.x, g.base + 1, g.r - g.x - bw - 24 * z, 13, C.gold, 'left', 700);
      T('返回', g.r, g.base + 1, 16, C.cream, 'right', 900); { const x0 = g.r - bw, y0 = g.base - .5; ctx.strokeStyle = C.cream; ctx.lineWidth = 1.6 * z; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x0 + aw, y0); ctx.lineTo(x0, y0); ctx.moveTo(x0 + 6 * z, y0 - 5 * z); ctx.lineTo(x0, y0); ctx.lineTo(x0 + 6 * z, y0 + 5 * z); ctx.stroke(); ctx.lineCap = 'butt'; } mark('back', g.r - bw - 10 * z, g.bot + 12 * z, bw + 20 * z, G.LH - g.S0 - g.bot - 20 * z); hit(g.r - bw - 18 * z, g.bot + 8 * z, bw + 18 * z + (G.LW - g.r), G.LH - g.bot - 8 * z, () => (o.back ? o.back() : 0) || M.close());
      /* 底列其他項目：{ t, v, f }；v＝目前的值（金字），f＝點了做什麼 */
      /* 底列圓圖：{ items:[{ draw(cx, cy, r), ring, off, dot }], cur, set(i), more:{ t, f } }；放不下就以選中的為中心，兩邊箭頭換一個 */
      const sp = o.strip && o.strip(); if (sp && sp.items.length) { const L = sp.items, mt = sp.more, m0 = mt ? wid(mt.t, 14, 900) + 26 * z : 0, x1 = g.r - bw - 26 * z - m0, r = Math.min(19 * z, (G.LH - g.S0 - g.bot) * .32), st1 = r * 2 + 8 * z, ar = 16 * z, n = Math.max(1, Math.min(L.length, Math.floor((x1 - g.x - ar * 2) / st1))), i0 = Math.max(0, Math.min(L.length - n, sp.cur - Math.floor(n / 2))), cy = g.base - 1.5 * z, xs = g.x + ar;
        if (L.length > n) { const go = d => () => sp.set(Math.max(0, Math.min(L.length - 1, sp.cur + d))); ctx.save(); ctx.globalAlpha = sp.cur > 0 ? 1 : .3; ctx.translate(g.x, 0); ctx.scale(-1, 1); chev(-7 * z, cy, 5 * z, C.gold); ctx.restore(); ctx.save(); ctx.globalAlpha = sp.cur < L.length - 1 ? 1 : .3; chev(xs + n * st1 + 2 * z, cy, 5 * z, C.gold); ctx.restore(); hit(g.x - 10 * z, g.bot + 8 * z, ar + 10 * z, G.LH - g.bot - 8 * z, go(-1)); hit(xs + n * st1 - 2 * z, g.bot + 8 * z, ar + 8 * z, G.LH - g.bot - 8 * z, go(1)); }
        for (let i = i0; i < i0 + n; i++) { const cx = xs + (i - i0 + .5) * st1, on = i === sp.cur, it = L[i], q = on ? r * 1.08 : r; IP.disc(cx, cy, q, on, it.ring); ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, q - 1, 0, 6.283); ctx.clip(); if (it.off) ctx.globalAlpha *= .45; it.draw(cx, cy, q); ctx.restore(); if (it.dot) { ctx.fillStyle = '#D8432C'; ctx.beginPath(); ctx.arc(cx + q * .72, cy - q * .72, 4 * z, 0, 6.283); ctx.fill(); } hit(cx - st1 / 2, g.bot + 8 * z, st1, G.LH - g.bot - 8 * z, () => sp.set(i)); }
        if (mt) { const mx = x1 + 12 * z; T(mt.t, mx, g.base + 1, 14, C.gold, 'left', 900); const e = mx + wid(mt.t, 14, 900); if (mt.f) { chev(e + 6 * z, g.base, 4 * z, C.gold); hit(mx - 8 * z, g.bot + 8 * z, e - mx + 22 * z, G.LH - g.bot - 8 * z, () => { IP._fx = mx; mt.f(); }); } } }
      const ft = (!(sp && sp.items.length) && o.foot && o.foot() || []).filter(Boolean); if (ft.length) { const W0 = g.r - g.x - bw - 26 * z, nw = ft.map(q => (q.t ? wid(q.t, 14, 700) + 9 * z : 0) + (q.v ? wid(q.v, 14, 900) : 0) + 26 * z), sum = nw.reduce((p, v) => p + v, 0), eq = W0 / ft.length, ov = Math.max(...nw) > eq, WS = nw.map(v => !ov ? eq : sum <= W0 ? v + (W0 - sum) / ft.length : v * W0 / sum); let xf = g.x; ft.forEach((q, i) => { const cw = WS[i], x0 = xf, tm = cw - 20 * z, tw = q.t ? (q.v ? wid(q.t, 14, 700) + 9 * z : Math.min(tm, wid(q.t, 14, 700))) : 0, mv = cw - tw - 24 * z; if (q.t) { if (q.v) T(q.t, x0, g.base + 1, 14, C.cream, 'left', 700); else TF(q.t, x0, g.base + 1, tm, 14, C.gold, 'left', 700); } let e = x0 + tw; if (q.v) { const [vt, vs] = fit(q.v, mv, 14, 900); T(vt, e, g.base + 1, vs, C.gold, 'left', 900); e += wid(vt, vs, 900); } mark('foot:' + (q.t || q.v), x0 - 8 * z, g.bot + 12 * z, e - x0 + 24 * z, G.LH - g.S0 - g.bot - 20 * z);
        if (q.f) { chev(e + 8 * z, g.base, 4 * z, C.gold); hit(x0 - 8 * z, g.bot + 8 * z, e - x0 + 28 * z, G.LH - g.bot - 8 * z, () => { IP._fx = x0; q.f(); }); } xf += cw; }); }
      o.draw({ g, x: g.x, y: g.top, w: g.r - g.x, h: g.bot - g.top, bot: g.bot, z, brush: x => { const X = (x - g.ax) / g.s + 230, E = [[300, 240], [345, 170], [390, 100], [440, 62], [500, 37], [600, 16], [660, 0], [9999, 0]]; for (let i = 1; i < E.length; i++) if (X <= E[i][0]) { const a = E[i - 1], b = E[i], p = Math.max(0, (X - a[0]) / (b[0] - a[0])); return (a[1] + (b[1] - a[1]) * p) * g.s; } return 0; } });
    } catch (e) { console.warn('ink page', e); } finally { G.FS = FS; } };

  /* 原本的和紙頁放進外框：寬度不到 minW 就整塊等比縮小（字和按鈕一起縮，點擊區、捲動區跟著換算） */
  /* 放進來的頁面改用墨筆元件：框＝淡淡一層紙、按鈕＝墨筆、牌子＝紅菱標題、選中列＝淡朱 */
  const SM = new Map(), SK = { map(c) { if (SM.has(c)) return SM.get(c); let v, m = /^rgba\(\s*(\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)$/.exec(c); if (m) { const a = +m[4], q = [m[1], m[2], m[3]].join(); if (q === '255,255,255' && a <= .16) v = 'rgba(110,74,48,' + Math.min(.16, a * 1.5).toFixed(3) + ')'; else if (q === '120,80,30' || q === '150,92,36') v = 'rgba(176,58,36,' + Math.max(.16, a * .42).toFixed(3) + ')'; } SM.set(c, v); return v; },
    card(x, y, w, h) { UV.rawRun(() => { ctx.fillStyle = 'rgba(255,244,228,.30)'; G.rr(x, y, w, h, 4); ctx.fill(); ctx.fillStyle = 'rgba(110,74,48,.38)'; ctx.fillRect(x + 6, y + h - 1, w - 12, .8); }); },
    lacquer(x, y, w, h, r) { UV.rawRun(() => { ctx.fillStyle = C.red; G.rr(x, y, w, h, Math.min(r || 4, 4)); ctx.fill(); }); },
    button(x, y, w, h, t, f, kind) { const off = kind === 'off', main = kind === 'main'; UV.rawRun(() => { ctx.save(); if (off) ctx.globalAlpha *= .4; BR(main ? 'a' : 'cream', x, y, w, h, Math.min(h * .8, w * .2), 'both'); ctx.restore(); const F0 = G.FS; G.FS = () => 1; try { TF(t, x + w / 2, y + h / 2 + 1.5, w - Math.min(h * .8, w * .22), 13.5, main && !off ? C.cream : off ? '#7A6450' : C.ink, 'center', 900, 8.5); } finally { G.FS = F0; } }); if (!off && f) hit(x, y, w, h, f); },
    zebra(x, y, w, h) { UV.rawRun(() => { ctx.fillStyle = C.line; ctx.fillRect(x, y + h, w, .7); }); } };
  IP.SK = SK; IP.fitIn = function (x, y, w, h, minW, f) { const k = Math.min(1, w / minW), n0 = M.hits.length, a0 = M.area.length, F0 = G.FS, FN = G.FONT, s0 = UV.skin; G.FS = () => F0() * .92; UV.skin = SK; G.FONT = G.FONT_S; UV.begin(); ctx.save(); if (k < 1) { ctx.translate(x, y); ctx.scale(k, k); ctx.translate(-x, -y); }
    try { f(x, y, w / k, h / k); } finally { ctx.restore(); UV.end(); G.FS = F0; UV.skin = s0; G.FONT = FN; } if (k >= 1) return; const mp = q => { q.x = x + (q.x - x) * k; q.y = y + (q.y - y) * k; q.w *= k; q.h *= k; };
    M.hits.slice(M.hits.length < n0 ? 0 : n0).forEach(mp); M.area.slice(M.area.length < a0 ? 0 : a0).forEach(mp); };

  /* 三欄：左清單、中大圖、右明細（窄畫面沒有中欄） */
  IP.cols = a => { const z = a.z, rw = Math.max(224 * z, Math.min(292 * z, a.w * .415)), lw = Math.max(136 * z, Math.min(212 * z, a.w * (a.w < 480 * z ? .4 : .315)) * Math.min(1.16, Math.max(1, G.FS0()))); return { lw, rw, rx: a.x + a.w - rw, hy: Math.max(a.y + 14 * z, a.brush(a.x + 14 * z) - 2) }; };

  /* ---------- 再戰頁 ----------
   * o = { icon, title, head, tabs:[{ t, items(), dif?, rows?, go?, seal? }], stat, note, dif:{ L(), get(), set(i) }, rows(it, di), seal(it), art(it), go(it, di), btn }
   * items：{ n, tag, … }；沒有對手的分頁不顯示 */
  IP.rematch = function (o) { const S = { t: o.tabs.findIndex(t => !t.link && t.items().length), s: {} }; if (S.t < 0) return false;
    const vis = () => o.tabs.map((t, i) => ({ t, i, n: t.link ? 1 : t.items().length })).filter(q => q.n);
    IP.open({ icon: o.icon || 'battle', title: o.title, stat: o.stat, host: o.host, tabs: () => { const V = vis(); return o.tabs.length > 1 ? V.map(q => ({ t: q.t.t, on: q.i === S.t, f: () => { if (q.t.link) return q.t.link(); S.t = q.i; M.scroll['ink' + q.i] = 0; } })) : []; },
      note: () => { const tb = o.tabs[S.t], it = tb.items()[S.s[S.t] || 0]; return it && (tb.note || o.note) ? (tb.note || o.note)(it) : ''; },
      draw(a) { const z = a.z, tb = o.tabs[S.t], L = tb.items(); if (!L.length) return; const s = S.s[S.t] = Math.min(S.s[S.t] || 0, L.length - 1), it = L[s], di = tb.dif || o.dif, K = Math.max(1, G.FS0());
        const { lw, rx, rw, hy } = IP.cols(a);
        IP.art((tb.art || o.art)(it), a.x + lw + 2 * z, a.y + 34 * z, rx - a.x - lw - 10 * z, a.h - 32 * z);
        const top = IP.head(tb.head || o.head, a.x, hy, lw); IP.list('ink' + S.t, a.x, top, lw, a.bot - top - 14 * z, L, s, i => { S.s[S.t] = i; });
        const n = di ? di.L() : []; let cd = di ? di.get() : 0; if (di && (!n[cd] || n[cd].off)) { cd = 0; di.set(0); } const by = a.bot - IP.BH() - 4 * z; let y = IP.name(it.n, rx, a.y + 48 * z, rw, (tb.seal || o.seal) ? (tb.seal || o.seal)(it) : null);
        if (di) y = IP.diff(rx - 4 * z, y, rw + 8 * z, 31 * z * Math.min(1.1, K), n, cd, di.set) + 5 * z; const R = (tb.rows || o.rows)(it, cd), rh = Math.min(IP.rh() + 2 * z, (by - y - 4 * z) / R.length); for (const [l, v, c] of R) y = IP.row(l, v, rx, y, rw, rh, c);
        const bw = Math.min(rw, 170 * z); IP.btn(rx + (rw - bw) / 2, by, bw, IP.BH(), it.btn || tb.btn || o.btn || '出戰　〉', () => { M.close(); (tb.go || o.go)(it, cd); }, 'main'); } }); return true; };

  /* ---------- 委託頁（委託公告板、稽古掛札） ----------
   * o = { icon, title, head, stat, note, empty, tabs:[{ t, items() }], onClose }；items：{ id, n, tag, seal, map, rows, text, btns:[{ t, f, k }] } */
  IP.board = function (o) { const S = { t: 0, id: null }; if (!o.tabs[0].items().length && o.tabs[1] && o.tabs[1].items().length) S.t = 1;
    IP.open({ icon: o.icon || 'quest', title: o.title, stat: o.stat, note: o.note, onClose: o.onClose, host: o.host, tabs: () => o.tabs.length < 2 ? [] : o.tabs.map((t, i) => ({ t: t.t, on: i === S.t, dot: t.dot && t.dot(), f: () => { S.t = i; S.id = null; M.scroll.inkbd = 0; } })), draw(a) { const z = a.z, L = o.tabs[S.t].items(), { lw, rx, rw, hy } = IP.cols(a);
      const top = IP.head(o.tabs[S.t].head || o.head, a.x, hy, lw, L.length ? String(L.length) : ''); if (!L.length) { T(o.tabs[S.t].empty || o.empty, a.x + a.w / 2, a.y + a.h / 2, 15, C.sub, 'center'); return; }
      let s = L.findIndex(q => q.id === S.id); if (s < 0) s = 0; const it = L[s]; S.id = it.id; const mw = rx - a.x - lw, im = it.map && G.ROUTE && G.ROUTE.thumb ? G.ROUTE.thumb(it.map) : null;
      const mid = mw > 90 * z, sh = (mw + 2 * z) * (it.text ? .66 : .82), sy = a.y + (it.text ? 62 : 74) * z; if (mid && im) IP.scene(im, a.x + lw - 4 * z, sy, mw + 2 * z, sh);
      if (mid && it.text) IP.para(it.text, a.x + lw + 10 * z, sy + sh + 4 * z, mw - 26 * z, 12.5, C.sub, 18, 700, Math.floor((a.bot - sy - sh - 10 * z) / (18 * G.FS())));
      IP.list('inkbd', a.x, top, lw, a.bot - top - 14 * z, L, s, i => { S.id = L[i].id; });
      const bh = IP.BH(), by = a.bot - bh - 4 * z; let y = IP.name(it.n, rx, a.y + 48 * z, rw, it.seal, 20); const rh = Math.min(IP.rh() + 1 * z, (by - y - 4 * z) / Math.max(4, it.rows.length)); for (const [l, v, c] of it.rows) y = IP.row(l, v, rx, y, rw, rh, c);
      if (!mid && it.text) { const lh = 18 * G.FS(), mx = Math.floor((by - y - 8 * z) / lh); if (mx > 0) IP.para(it.text, rx, y + 5 * z, rw, 12.5, C.sub, 18, 700, mx); }
      const n = it.btns.length, bw = Math.min((rw - 8 * z * (n - 1)) / n, 170 * z), x0 = rx + (rw - bw * n - 8 * z * (n - 1)) / 2; it.btns.forEach((b, i) => IP.btn(x0 + i * (bw + 8 * z), by, bw, bh, b.t, b.f, b.k || 'main')); } }); };
}));

/* ■ 441_ink_menu
 * 內容    : 選單水墨頁：主選單、任務、角色、裝備、技能、夥伴、圖鑑、勾玉、系統
 *   【439】任務
 *     ・左分頁＋件數；中間清單（★＝追蹤中，主線／支線／委託用字色分）；任務物件圖（a/sumi）；右邊說明、目標與進度、地點、獎勵、追蹤鍵
 *     ・底列：指引（自動追蹤／關閉）、章節（進選章頁）；左下「選單」回其他選單頁
 *     ・資料、排序、存檔欄位（rpg.qtab／qch／qsel／qold／track）沿用 107（G.QPAGE），只換畫面
 *     ・QI：任務 → 圖；沒有列到的任務用同章主線的圖
 *   【441】主選單、分組頁、狀態、設定、穿戴
 *     ・主選單（M.hub）：左邊七個入口，中間主角全身像（跟外觀走；武士跟武器走），右邊直書地名，下面名字／等級／生命
 *     ・分組頁：左分頁＝子頁，左下連結，下列＝這一頁的類別選單；「返回」一層一層回主選單，再返回才關閉
 *     ・重新排版的頁：狀態、稱號、設定、穿戴（部位→候選比較）、道具、素材；其餘頁面放進同一個外框（IP.fitIn）
 *     ・IP.hero：a/full/*.webp（原始檔站姿 8 格）；沒有原始檔的外觀用動作圖，不硬放大；只有主選單、狀態、外觀三頁畫（r3.880.0）
 *   【442】職業、修練、外觀、背包、道具、素材
 *     ・職業：左五職業、右加成與轉職；下列切換「能力路線」「兼修」
 *     ・修練：左兩欄項目（圓點＝等級）、右說明與升級；類別含天命、心得
 *     ・外觀：左清單、中大圖、右說明與更換
 *     ・背包：圓格一次六格、上下捲；右邊直接跟身上比較
 *     ・道具、素材：清單＋圖＋說明
 *     只換排版，資料與動作都呼叫原本的函式（243、16、126、332、176、145、08、256、134）。
 *   【443】熟練度、技能、裝備技、按鍵、秘傳書
 *     ・熟練度：左六武器、中全身像拿那把武器、右熟練與已學技能、換上
 *     ・技能：左技能／招式／身法清單、中全身像、右說明與學習
 *     ・按鍵：右邊照戰鬥畫面排的圓鍵、左邊選招（招式鍵三段、技 A／B、身法）
 *     ・秘傳書：五招清單、順序提示、已參悟的可整組放到招式鍵
 *     資料與動作都呼叫 13_weapons、77_moves、257_eqskill 原本的函式；換成里歐時沿用里歐自己的頁（145）。
 *   【444】夥伴、同行
 *     ・下列圓頭像換夥伴；大半身像在中間，右邊是資料
 *     ・資料：等級、能力、五種招式說明、專長、出戰位
 *     ・技能樹：兩條路線並排、右邊看效果與學習／裝配；切磋、重置在下列
 *     ・裝備：六部位、看現在這件、換上最強／卸下／空位全部裝上
 *     資料與動作都呼叫 49／51／75／99／163／360 原本的函式。
 *   【445】圖鑑
 *     ・大圖用原始檔另外輸出的靜態圖（a/bst/*.webp，最長 660），不再把遊戲裡的小圖放大
 *     ・「看動作」：大圖旁邊用遊戲原尺寸播待機與攻擊
 *     ・下列圓圖快速切換；「名錄」＝整頁圓格
 *     ・頭目一位一筆（同一場有兩、三位的都分開；拆法在 325 的 ONE）
 *     ・沒有原始檔的頭目用半身像；人物用半身像，蒼真用全身像
 *     ・沒遇見的只畫剪影（剪影用離屏上色，iPhone 也正常）
 *     資料、收錄、領獎全部沿用 325_bestiary。
 *   【446】勾玉
 *     ・鑲嵌：左選裝備／夥伴、右看孔與裡面的玉；「挑勾玉」換成挑選頁，直接看共鳴會多還是少
 *     ・玉匣：圓格＋說明、鎖定、分解（按兩次才分解）；共鳴、玉銘：清單＋說明
 *     ・功能、篩選、排序都在下列
 *     規則、數值、存檔全部沿用 129_magatama（G.MAGA.X）。
 *   【450】里歐的技能與按鍵
 *     ・技能：左清單（類別在下列切換）、右說明與學習
 *     ・按鍵：左選招、右按鍵配置（位置跟戰鬥畫面一樣）
 *     資料、學習、裝鍵沿用 145_leon（G.LEON.X），這裡只管畫面。
 * 依賴    : 438_ink_page、107_ux2（QPAGE）、17_menu2（分組）、16_growth、103_title、134_econ、256_items、176_skin2、145_leon、163_heart、195_book、325_bestiary、129_magatama
 */
G.MOD(3690, '441_ink_menu', (function () {
  'use strict';
/* ==================== 【439】任務 ==================== */
(function () {
  const IP = G.INKP, M = G.MENU, Q = G.QST, QP = G.QPAGE; if (!IP || !M || !Q || !QP) return; const C = IP.C, ctx = G.ctx;
  const KC = { main: '#8A5414', side: '#4A7434', boss: '#33608A' }, KS = { main: '主線', side: '支線', boss: '委託' };
  const QI = {}; { const T = G.DATA['441_ink_menu'].T; for (const k in T) for (const q of T[k].split(' ')) QI[q] = k; }
  const XI = { '稽古掛札': 'q_bokken', '劍豪傳聞': 'q_oldsword', '守護之龍': 'q_festival' };
  const chImg = c => { const q = Q.L.find(q => q.main && QP.chOf(q) === c && QI[q.id]); return q ? QI[q.id] : 'm_seal'; };
  const imgOf = q => QI[q.id] || chImg(QP.chOf(q) || QP.cur()); IP.questImg = imgOf;
  const d = G.FN.rpg, dirty = G.FN.dirty, st = { ch: 0, g: 0, c: null, o: null };
  const gdOff = () => d().track === 'off', trk = () => { const t = d().track; return t && t !== 'off' ? t : (Q.pinned && Q.pinned() ? Q.pinned().id : null); };

  /* ---------- 資料（同 107） ---------- */
  function data() { const D = d(), TABS = QP.tabs(), tab = TABS.find(t => t[0] === D.qtab) || TABS[0], all = Q.L.filter(QP.started), C0 = QP.cur(), tr = trk(), chOf = QP.chOf;
    const chs = [...new Set(all.map(chOf).concat([C0]))].filter(k => k).sort((a, b) => a - b);
    const autoAll = !D.qch && tab[0] !== 'open' && tab[0] !== 'book' && !all.some(q => tab[2](q) && (chOf(q) === C0 || !chOf(q))) && all.some(q => tab[2](q));
    const selCh = D.qch === 'all' || autoAll ? 'all' : (D.qch && chs.includes(D.qch) ? D.qch : C0), inCh = q => selCh === 'all' || chOf(q) === selCh || !chOf(q);
    const L = tab[0] === 'open' || tab[0] === 'book' ? [] : QP.order(all.filter(q => tab[2](q) && inCh(q)), tr), older = selCh === C0 && tab[0] === 'all' ? QP.order(all.filter(q => tab[2](q) && chOf(q) && chOf(q) < C0), tr) : [];
    return { D, TABS, tab, all, C0, tr, chs, selCh, L, older, XT: tab[0] === 'all' ? extras() : [], nOpen: k => all.filter(q => chOf(q) === k && !QP.done(q)).length }; }
  const extras = () => [].concat(...(Q.extra || []).map(f => { try { return f() || []; } catch (x) { return []; } }));
  const cnt = (k, f) => k === 'open' ? (G.HEART ? G.HEART.openCount() : 0) : Q.L.filter(QP.started).filter(f).length + (k === 'all' ? extras().length : 0);
  /* 件數每 0.5 秒算一次就好（可接要逐件查條件） */
  let CN = { t: -1 }; const counts = () => { const n = performance.now(); if (CN.t < 0 || n - CN.t > 500) { CN = { t: n, c: {} }; for (const [k, , f] of QP.tabs()) if (k !== 'book') CN.c[k] = cnt(k, f); } return CN.c; };
  let RW = { t: -1, L: [] }; const openRows = () => { const n = performance.now(); if (RW.t < 0 || n - RW.t > 500) RW = { t: n, L: G.HEART ? G.HEART.openRows().map((r, i) => Object.assign(r, { i })).sort((a, b) => G.HEART.qRank(a) - G.HEART.qRank(b) || (a.ch || 0) - (b.ch || 0) || a.i - b.i) : [] }; return RW.L; };

  /* ---------- 右欄：可捲的內文 ---------- */
  function detail(key, x, y, w, h, f) { const U = M.ui, T = M.cardTot = M.cardTot || {}, off = U.scrollArea(key, x, y, w, h, Math.max(h, T[key] || 0)); U.clip(x - 4, y, w + 8, h); const y1 = f(y + off); T[key] = y1 - y - off + 4; ctx.restore(); IP.more(x + w / 2, y + h - 1, -off + h < T[key] - 6); }
  const bar = (x, y, w, a, b) => { const h = 4 * IP.z; ctx.fillStyle = 'rgba(110,74,48,.22)'; G.rr(x, y, w, h, h / 2); ctx.fill(); ctx.fillStyle = C.red; G.rr(x, y, Math.max(h, w * Math.min(1, a / Math.max(1, b))), h, h / 2); ctx.fill(); };
  const step = (cur, t, x, y, w) => { const z = IP.z, s = cur ? 14 : 12.5; if (cur) IP.dia(x + 5 * z, y + s * .78 * G.FS(), 3.8 * z); else IP.txt('✓', x, y + s * .78 * G.FS(), 12, C.dim, 'left', 900); return IP.para(t, x + 18 * z, y, w - 18 * z, s, cur ? C.ink : C.dim, s * 1.5, cur ? 900 : 700) + 2 * z; };
  const rewards = q => { const R = q.reward || {}, L = []; if (R.gold || R.exp || R.item) L.push('經驗', '錢'); if (R.item) L.push(q.main ? '稀品以上裝備' : '精品以上裝備'); if (R.title) L.push('稱號'); return L.join('、'); };

  /* ---------- 任務（進行中／已完成） ---------- */
  function drawList(a) { const z = a.z, X = data(), D = X.D, { lw, rx, rw, hy } = IP.cols(a), dn0 = X.tab[0] === 'done', by = a.bot - IP.BH() - 4 * z;
    const rows = X.L.map(q => ({ q })).concat(X.XT.map((e, i) => ({ e, id: 'x' + i })), X.older.length ? [{ more: 1 }].concat(D.qold ? X.older.map(q => ({ q, old: 1 })) : []) : []);
    let cur = rows.findIndex(r => (r.q && r.q.id === D.qsel) || (r.e && r.id === D.qsel)); if (cur < 0) cur = rows.findIndex(r => !r.more);
    const lab = QP.chLab(X.selCh).split('　'), top = IP.head(X.selCh === 'all' ? '全部章節' : lab[1] || lab[0], a.x, hy, lw, X.L.length ? X.L.length + ' 件' : '');
    if (!rows.length) { IP.txt(dn0 ? '還沒有完成的任務' : '這一章目前沒有任務', a.x + a.w / 2, a.y + a.h * .5, 16, C.sub, 'center'); IP.btn(a.x + a.w / 2 - 85 * z, a.y + a.h * .5 + 22 * z, 170 * z, IP.BH(), '看其他章節', () => { st.ch = 1; }, 'main'); return; }
    IP.list('inkq', a.x, top, lw, a.bot - top - 14 * z, rows.map(r => r.more ? { n: (D.qold ? '收起' : '前面章節') + '　' + X.older.length + ' 件', tag: D.qold ? '▴' : '▾', dim: 0, tagc: C.red } : r.e ? { n: r.e.title, tag: r.e.kind.slice(0, 2), tagc: KC.boss } : { n: (r.q.id === X.tr ? '★ ' : '') + r.q.title, tag: KS[QP.kind(r.q)], tagc: KC[QP.kind(r.q)], dim: QP.done(r.q) && !dn0 }), cur, i => { const r = rows[i]; if (r.more) D.qold = !D.qold; else { D.qsel = r.q ? r.q.id : r.id; M.scroll.inkqd = 0; } dirty(); });
    const r = rows[cur]; if (!r) return; const mw = rx - a.x - lw; const pic = k => { if (mw > 90 * z) IP.sumi(k, a.x + lw + mw / 2 - 2 * z, a.y + a.h * .56, Math.min(mw * 1.12, 200 * z)); };
    if (r.e) { pic(XI[r.e.kind] || 'q_bounty'); let y = IP.name(r.e.title, rx, a.y + 48 * z, rw, '委託', 21) + 3 * z; y = IP.para(r.e.text || '', rx, y, rw, 13.5) + 6 * z; if (QP.nmMap(r.e.map)) IP.row('地點', QP.nmMap(r.e.map), rx, y, rw, IP.rh()); return; }
    const q = r.q, s = Q.state(q.id) || { s: 0 }, dn = QP.done(q), k = QP.kind(q), isTr = q.id === X.tr, sm = q.id === 'story_main'; pic(imgOf(q));
    const y0 = IP.name(q.title, rx, a.y + 48 * z, rw, dn ? '已完成' : KS[k], 21), btnOn = !dn && !sm, h = (btnOn ? by - 6 * z : a.bot - 8 * z) - y0;
    detail('inkqd', rx, y0, rw, h, y => { y += 3 * z; if (q.desc) y = IP.para(q.desc, rx, y, rw, 13, C.sub, 19) + 5 * z; const last = dn ? q.steps.length - 1 : Math.min(s.s, q.steps.length - 1);
      if (!dn) { const t0 = QP.stepTx(q, s).replace(/　\d+／\d+$/, ''), pr = QP.prog(q, s), loc = QP.nmMap(G.QST.mapOf(q.steps[s.s] || {})); y = step(1, t0, rx, y, rw);
        if (pr) { const t = pr[0] + '／' + pr[1], w1 = IP.wid(t, 12, 900) + 8 * z; bar(rx + 16 * z, y + 6 * z, rw - 16 * z - w1, pr[0], pr[1]); IP.txt(t, rx + rw, y + 8 * z, 12, C.ink, 'right', 900); y += 17 * z; }
        const rh = IP.rh(), rwd = sm ? '' : rewards(q); if (loc) y = IP.row('地點', loc, rx, y, rw, rh); if (X.selCh === 'all' || r.old) y = IP.row('章節', QP.chLab(QP.chOf(q)).split('　')[0], rx, y, rw, rh); if (rwd) y = IP.row('獎勵', rwd, rx, y, rw, rh); y += 5 * z; }
      if (!sm) for (let i = dn ? 0 : last - 1; dn ? i <= last : i >= 0; dn ? i++ : i--) y = step(0, (Q.stepText ? Q.stepText(q, q.steps[i], { s: i, k: 1e9 }) : q.steps[i].text || '').replace(/　\d+／\d+$/, ''), rx, y, rw); return y; });
    const bw = Math.min(rw, 184 * z), bx = rx + (rw - bw) / 2;
    if (btnOn) IP.btn(bx, by, bw, IP.BH(), isTr ? '取消追蹤' : '追蹤這個任務', () => { D.track = isTr ? null : q.id; dirty(); }, isTr ? 'sub' : 'main'); }

  /* ---------- 可接 ---------- */
  function drawOpen(a) { const z = a.z, HT = G.HEART, L = openRows(), { lw, rx, rw, hy } = IP.cols(a), top = IP.head('等著你的人', a.x, hy, lw, L.length ? L.length + ' 件' : ''); if (!L.length) { IP.txt('目前沒有等著你的委託', a.x + a.w / 2, a.y + a.h * .54, 16, C.sub, 'center'); return; }
    const id = r => r.heart ? 'h' + r.heart : r.q.id; let cur = L.findIndex(r => id(r) === st.o); if (cur < 0) cur = 0; const r = L[cur], q = r.q, hq = r.heart && HT.by[r.heart];
    IP.list('inkqo', a.x, top, lw, a.bot - top - 14 * z, L.map(r => ({ n: r.t, tag: r.k, tagc: r.heart ? C.red : r.k === '委託' ? KC.boss : KC.side })), cur, i => { st.o = id(L[i]); M.scroll.inkqd = 0; });
    const mw = rx - a.x - lw; if (mw > 90 * z) IP.sumi(q ? imgOf(q) : QI[hq && hq.qid] || 'q_letter', a.x + lw + mw / 2 - 2 * z, a.y + a.h * .56, Math.min(mw * 1.12, 200 * z));
    const by = a.bot - IP.BH() - 4 * z, y0 = IP.name(r.t, rx, a.y + 48 * z, rw, r.k, 21); detail('inkqd', rx, y0, rw, by - 6 * z - y0, y => { y += 3 * z; const rh = IP.rh();
      if (r.heart) { y = IP.para(r.nm + '有話想跟你說。', rx, y, rw, 13.5) + 5 * z; return IP.row('地點', '神社、城鎮', rx, y, rw, rh); }
      if (q.desc) y = IP.para(q.desc, rx, y, rw, 13, C.sub, 19) + 5 * z; y = IP.row('委託人', r.nm || '？', rx, y, rw, rh); y = IP.row('地點', QP.nmMap(q.giver.map), rx, y, rw, rh); if (q.ch) y = IP.row('章節', QP.chLab(q.ch).split('　')[0], rx, y, rw, rh); const rwd = rewards(q); if (rwd) y = IP.row('獎勵', rwd, rx, y, rw, rh); return y; });
    const bw = Math.min(rw, 184 * z), bx = rx + (rw - bw) / 2; if (r.heart) return IP.btn(bx, by, bw, IP.BH(), '去夥伴頁', () => { const ids = Object.keys(G.PARTY.DEF); M.sel.pt = ids.indexOf(r.heart); M.sel.ptab = 4; const i = M.TABS.indexOf('夥伴'); if (i >= 0) M.show(i); }, 'main');
    const why = HT.goWhy(q); IP.btn(bx, by, bw, IP.BH(), why ? '無法前往' : G.SC.id === q.giver.map ? '找委託人　〉' : '前往　〉', () => why ? G.UI.toast(why) : HT.goGiver(q), why ? 'off' : 'main'); }

  /* ---------- 選章 ---------- */
  function drawCh(a) { const z = a.z, X = data(), G0 = groups(X), g = G0[Math.min(st.g, G0.length - 1)], { lw, rx, rw, hy } = IP.cols(a), top = IP.head(g.name, a.x, hy, lw, g.chs.length + ' 章'); let cur = g.chs.indexOf(st.c); if (cur < 0) cur = Math.max(0, g.chs.indexOf(X.selCh)); const c = g.chs[cur], P = k => QP.chLab(k).split('　');
    IP.list('inkqc', a.x, top, lw, a.bot - top - 14 * z, g.chs.map(k => { const n = X.nOpen(k), [p, t] = P(k); return { n: t ? p.replace(/^第|章$/g, '') + '　' + t : p, tag: n ? n + ' 件' : '', dim: !n }; }), cur, i => { st.c = g.chs[i]; });
    const mw = rx - a.x - lw; if (mw > 90 * z) IP.sumi(chImg(c), a.x + lw + mw / 2 - 2 * z, a.y + a.h * .56, Math.min(mw * 1.12, 200 * z));
    const by = a.bot - IP.BH() - 4 * z, [p, t] = P(c), qs = QP.order(X.all.filter(q => QP.chOf(q) === c), X.tr), op = qs.filter(q => !QP.done(q)); let y = IP.name(t || p, rx, a.y + 48 * z, rw, t ? p : g.name, 21); const rh = IP.rh(), mx = Math.max(1, Math.floor((by - y - 4 * z) / rh) - 1);
    y = IP.row('進行中', op.length + ' 件', rx, y, rw, rh, op.length ? C.red : C.dim); y = IP.row('已完成', qs.length - op.length + ' 件', rx, y, rw, rh); op.slice(0, mx - 1).forEach(q => { IP.dia(rx + 5 * z, y + rh / 2, 3 * z, KC[QP.kind(q)]); IP.fit(q.title, rx + 15 * z, y + rh / 2 + 1, rw - 16 * z, 13, C.ink); y += rh; });
    const bw = Math.min(rw, 184 * z); IP.btn(rx + (rw - bw) / 2, by, bw, IP.BH(), '看這一章', () => pickCh(c, X), 'main'); }
  const groups = X => { const r = QP.chGrp(X.chs, X.nOpen).groups; return r.map(g => ({ name: g.name, chs: g.idx.map(i => X.chs[i]), n: g.idx.reduce((s, i) => s + X.nOpen(X.chs[i]), 0) })); };
  const pickCh = (c, X) => { const D = d(); D.qch = c === 'all' ? 'all' : c === X.C0 ? null : c; D.qsel = null; M.scroll.inkq = 0; st.ch = 0; dirty(); };

  /* ---------- 神諭之地記：左卷目、右內文 ---------- */
  /* 任務頁、首頁回憶共用；R＝哪一趟旅程的紀錄 */
  IP.book = function (a, R) { if (!R) return; const z = a.z, V = G.BOOK.pages(R), i = Math.min(st.bk || 0, V.length - 1), { lw, hy } = IP.cols(a), t = G.BOOK.text(i, R), x = a.x + lw + 20 * z, w = Math.min(a.x + a.w - x, 460 * z), top = IP.head('卷目', a.x, hy, lw);
    IP.list('inkbk', a.x, top, lw, a.bot - top - 14 * z, V.map(v => ({ n: v.n, tag: v.v })), i, j => { st.bk = j; }); const y0 = IP.name(t.name, x, a.y + 48 * z, w, '第 ' + (R.n || 1) + ' 次旅程', 22); IP.scroll('inkbk' + i, x, y0, w, a.bot - y0 - 6 * z, y => { y += 3 * z; for (const l of t.L) y = IP.para(l, x, y, w, 14, C.ink, 22) + 7 * z; return y; }); };

  /* ---------- 頁 ---------- */
  IP.MP = IP.MP || {}; IP.MP['任務'] = { icon: 'quest', get title() { return st.ch ? '選章' : '任務'; }, get pine() { return true; },
    tabs() { if (st.ch) { const X = data(), G0 = groups(X); if (st.g >= G0.length) st.g = 0; return G0.map((g, i) => ({ t: g.name + (g.n ? ' ' + g.n : ''), on: i === st.g, f: () => { st.g = i; st.c = null; M.scroll.inkqc = 0; } })); }
      const D = d(), c = counts(), T = QP.tabs(), on = T.some(t => t[0] === D.qtab) ? D.qtab : T[0][0]; return T.map(([k, n]) => ({ t: k === 'book' ? n : n + ' ' + c[k], on: k === on, f: () => { D.qtab = k; D.qsel = null; M.scroll.inkq = M.scroll.inkqd = 0; dirty(); } })); },
    link: () => st.ch ? { t: '任務', f: () => { st.ch = 0; } } : { t: '選單', f: () => { M.grp = 0; } },
    foot() { if (st.ch) return [{ t: '全部章節', f: () => pickCh('all', data()) }]; const D = d(); if (D.qtab === 'book') return []; const L = [{ t: '指引', v: gdOff() ? '關閉' : '自動追蹤', f: () => { D.track = gdOff() ? null : 'off'; dirty(); } }];
      if (D.qtab !== 'open') { const X = data(), n = QP.chLab(X.selCh).split('　')[0]; L.push({ t: '章節', v: X.selCh === 'all' ? '全部' : n, f: () => { const G0 = groups(X); st.ch = 1; st.c = X.selCh === 'all' ? X.C0 : X.selCh; st.g = Math.max(0, G0.findIndex(g => g.chs.includes(st.c))); M.scroll.inkqc = 0; } }); } return L; },
    back() { if (st.ch) { st.ch = 0; return true; } return false; },
    draw(a) { if (st.ch) return drawCh(a); const k = data().tab[0]; if (k === 'open') return drawOpen(a); if (k === 'book' && G.BOOK) return IP.book(a, G.BOOK.last()); return drawList(a); } };
  { const cl = M.close; M.close = function () { st.ch = 0; CN.t = RW.t = -1; return cl.apply(this, arguments); }; }
})();

/* ==================== 【441】主選單、分組頁、狀態、設定、穿戴 ==================== */
(function () {
  const IP = G.INKP, M = G.MENU, UV = G.UIV2, SU = G.SUMI; if (!IP || !M || !M.groupsNow) return; const C = IP.C, ctx = G.ctx, R = () => G.RPG, num = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',');
  /* ---------- 主角全身像 ---------- [格數, 格寬, 格高, 腳的中心 x] */
  const FL = { soma_katana: [8, 260, 405, 124], soma_nodachi: [8, 524, 407, 150], soma_naginata: [8, 566, 403, 224], soma_yari: [8, 651, 403, 280], soma_yumi: [8, 268, 499, 143], soma_teppo: [8, 422, 409, 149], norse: [8, 274, 412, 125], hoplite: [8, 310, 403, 154], hunter: [8, 325, 408, 125], dragon: [8, 295, 409, 156], sterne: [8, 435, 411, 183], mont: [8, 330, 406, 191], ramza: [8, 267, 403, 179], leon: [8, 456, 409, 192] }, FI = {};
  const full = k => { let o = FI[k]; if (!o) { for (const q in FI) delete FI[q]; o = FI[k] = { im: new Image(), ok: 0 }; o.im.onload = () => { o.ok = 1; }; o.im.src = 'a/full/' + k + '.webp?v=' + G.VER; } return o.ok ? o.im : null; };
  /* cx＝腳中心、by＝腳底、h＝身高、mw＝最寬 */
  /* 武器伸出中欄的部分淡掉，不蓋到兩邊的字 */
  let SCR = null, SKY = ''; const soft = (im, sx, sw, sh, x, y, w, hh, x0, x1) => { const D = G.DPR || 2, W = Math.ceil((x1 - x0) * D), H = Math.ceil(hh * D), key = [im.src, sx, W, H, Math.round((x - x0) * D)].join(); if (!SCR) SCR = document.createElement('canvas'); if (SKY === key) { ctx.drawImage(SCR, x0, y, x1 - x0, hh); return; } SKY = key; if (SCR.width !== W || SCR.height !== H) { SCR.width = W; SCR.height = H; } const g = SCR.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); g.imageSmoothingQuality = 'high'; g.drawImage(im, sx, 0, sw, sh, (x - x0) * D, 0, w * D, H); g.globalCompositeOperation = 'destination-in'; const q = g.createLinearGradient(0, 0, W, 0); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(.12, '#000'); q.addColorStop(.88, '#000'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H); ctx.drawImage(SCR, x0, y, x1 - x0, hh); };
  IP.hero = function (cx, by, h, mw, a, look, wid) { const l = look || SU.look(), k = l === 'samurai' ? 'soma_' + (wid || G.WPN.curId()) : l, f = FL[k], z = IP.z; h = Math.max(h, Math.min(h * (IP.tall || 1), by - G.SAFE.t - 26 * z, mw ? mw * 2.5 : 1e4, mw && f ? (mw + 14 * z) * 406 / f[1] : 1e4));   /* 平板畫面較高：放大到放得下為止 */ ctx.save(); if (a !== undefined) ctx.globalAlpha *= a; const g = ctx.createRadialGradient(0, 0, 1, 0, 0, h * .3); g.addColorStop(0, 'rgba(30,20,12,.42)'); g.addColorStop(1, 'rgba(30,20,12,0)'); ctx.save(); ctx.translate(cx, by - 2 * z); ctx.scale(1, .16); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, h * .3, 0, 6.283); ctx.fill(); ctx.restore(); ctx.imageSmoothingQuality = 'high';
    if (f) { const im = full(k); if (im) { let s = Math.min(h / 406, (by - G.SAFE.t - 8 * z) / f[2]); const w = f[1] * s, c0 = cx; if (mw && w > mw * 1.6) s *= mw * 1.6 / w; if (mw) { const L = f[3] * s - mw / 2, Rr = (f[1] - f[3]) * s - mw / 2, m0 = mw * .2; if (L > 0 || Rr > 0) cx += Math.max(-m0, Math.min(m0, Math.max(-Math.max(0, Rr), Math.min(Math.max(0, L), (L - Rr) / 2)))); }   /* 長柄、長刀：身體往反方向挪一點，刀尖少壓到右邊的字 */ const i = Math.floor(performance.now() / 150) % f[0]; if (mw && f[1] * s > mw + 16 * z) soft(im, i * f[1], f[1] - 2, f[2], cx - f[3] * s, by - f[2] * s, (f[1] - 2) * s, f[2] * s, c0 - mw / 2 - 8 * z, c0 + mw / 2 + 8 * z); else ctx.drawImage(im, i * f[1], 0, f[1] - 2, f[2], cx - f[3] * s, by - f[2] * s, (f[1] - 2) * s, f[2] * s); } }
    else { const uk = l === 'leon' ? 'lv_base' : (G.SKIN2 && G.SKIN2.IDS[l] || {}).key, u = uk && G.ANIM.get(uk), p = { u }; if (uk && !u && !IP['_q' + uk]) { IP['_q' + uk] = 1; G.ANIM.load(uk).catch(() => { IP['_q' + uk] = 0; }); } if (p.u && p.u.act) { const r = p.u.act.idle || p.u.act.walk || p.u.act[Object.keys(p.u.act)[0]], q = G.ANIM.frameAt ? G.ANIM.frameAt(r, performance.now()) : r.f[0], im = p.u.imgs[q[7] || 0]; if (im) { const s = Math.min(h * .8 / r.f[0][3], 2.2 / (G.DPR || 2) * 1.2); ctx.drawImage(im, q[0], q[1], q[2], q[3], cx - q[4] * s, by - q[5] * s, q[2] * s, q[3] * s); } } }
    ctx.restore(); };

  /* ---------- 主選單 ---------- */
  const GI = { 角色: 'chara', 裝備: 'equip', 技能: 'battle', 夥伴: 'partner', 任務: 'quest', 圖鑑: 'codex', 系統: 'system' };
  const upN = () => M.upSlots && Object.keys(M.upSlots()).length;
  const hub = { icon: null, title: '', tabs: () => [], bare: 1,
    draw(a) { const z = a.z, GS = M.groupsNow(), g = a.g, lx = g.sl + (g.sl > 20 ? 0 : 12 * z), mr = g.sl + g.mw, y0 = G.SAFE.t + 30 * z, ph = Math.min(44 * z * IP.tall, (g.LH - 24 * z - y0) / Math.max(1, GS.length - 1)), th = Math.min(33 * z, ph - 3 * z), is = 25 * z;
      GS.forEach(([n], i) => { const cy = y0 + i * ph, on = i === M.grp; if (on) IP.brush('cream', lx + is + 2 * z, cy - th / 2, mr + 26 * z - lx - is, th, 40 * z, 'flip'); IP.icon(GI[n] || 'chara', lx, cy - is / 2, is); if (on) IP.dia(lx + is + 15 * z, cy, 4 * z); IP.fit(n, lx + is + 26 * z, cy + 2, mr - lx - is - 24 * z, 19, on ? C.ink : C.cream, 'left', 900);
        IP.mark('hub:' + n, 0, cy - ph / 2, mr + 24 * z, ph); if (n === '裝備' && upN()) IP.txt('▲', lx + is + 26 * z + IP.wid(n, 19, 900) + 5 * z, cy + 1, 12, on ? '#2F8F3A' : '#7FE08A', 'left', 900); M.hits.push({ x: 0, y: cy - ph / 2, w: mr + 24 * z, h: ph, f: () => { M.grp = i; M.hub = 0; } }); });
      const cx = a.x + a.w * .44; IP.hero(cx, a.bot + 6 * z, Math.min(268 * z, a.bot - G.SAFE.t - 22 * z), a.w * .7);
      /* 右：直書地名、章節 */
      const sc = G.SC && G.SC.def || {}, nm = String(sc.name || (G.D.scenes[G.SC.id] || {}).name || '').replace(/[・　 ]/g, ''), ch = G.HUB && G.HUB.chOf ? G.HUB.chOf(G.SC.id) : 0, cl = (ch && G.HUB.chName ? G.HUB.chName(ch) : '').split('　')[0], s = 21, vh = s * 1.16 * G.FS(), vx = a.x + a.w - 14 * z, vy = a.y + 46 * z; [...nm].slice(0, Math.floor((a.bot - vy - 6 * z) / vh)).forEach((c, i) => IP.txt(c, vx, vy + i * vh, s, C.ink, 'center', 900)); if (nm) { const n = Math.min(nm.length, Math.floor((a.bot - vy - 6 * z) / vh)); ctx.fillStyle = 'rgba(110,74,48,.55)'; ctx.fillRect(vx - 17 * z * Math.max(1, G.FS0()), vy - vh * .5, 1, vh * n); }
      if (cl) [...cl].forEach((c, i) => IP.txt(c, vx - 29 * z * Math.max(1, G.FS0() * .95), vy + i * 15 * G.FS(), 13, C.sub, 'center', 900));
      /* 下：名字、等級、生命 */
      const H = G.H, d = R().d(), bx = g.x + 6 * z, by = g.base; IP.txt('蒼真', bx, by + 1, 18, C.cream, 'left', 900); let x = bx + IP.wid('蒼真', 18, 900) + 9 * z; const lv = 'Lv ' + d.lv; IP.txt(lv, x, by + 1, 13, C.gold, 'left', 900); x += IP.wid(lv, 13, 900) + 18 * z; const bw = Math.min(170 * z, g.r - x - 110 * z); if (bw > 60 * z) { IP.txt('生命', x, by - 5 * z, 11, '#CDBFA2'); IP.txt(num(H.hp) + ' / ' + num(H.hpMax), x + bw, by - 5 * z, 12, C.cream, 'right', 900); ctx.fillStyle = 'rgba(255,240,208,.2)'; ctx.fillRect(x, by + 6 * z, bw, 3 * z); ctx.fillStyle = '#C8402C'; ctx.fillRect(x, by + 6 * z, bw * Math.max(0, Math.min(1, H.hp / H.hpMax)), 3 * z); } } };

  /* ---------- 分組頁 ---------- */
  const N = {};   /* 重新排版的頁：N[頁名] = { draw(a), foot(), link(), back(), pine } */ IP.MP = IP.MP || {};
  let quitAsk = 0;   /* r3.896.0：「回到標題」確認中；關掉選單、換到別頁都歸零 */
  const cur = () => { const GS = M.groupsNow(); if (M.grp >= GS.length) M.grp = 0; const g = GS[M.grp], i = Math.min(M.sub[M.grp] || 0, g[1].length - 1); return { gn: g[0], subs: g[1], i, page: g[1][i][1] }; };
  IP.popup = (items, c, set) => { const z = IP.z || 1; UV.dd = { x: IP._fx || 200, y: G.LH - 40 * z, w: 130 * z, h: 30, items, cur: c, set }; };
  IP.N = N; const page = { get icon() { return GI[cur().gn]; }, get title() { return cur().gn; }, get pine() { const p = N[cur().page]; return p ? (typeof p.pine === 'function' ? p.pine() : p.pine !== false) : false; }, titleTap: () => { if (cur().gn === '系統') M.sysTap(); },
    tabs() { const c = cur(), p = c.page; if (c.gn === '系統') { const O = M.OPTS['設定'], L = O.list().map((q, j) => ({ t: q[0], on: p === '設定' && O.get() === j, f: () => { M.sub[M.grp] = c.subs.findIndex(s => s[1] === '設定'); O.set(j); } })); c.subs.forEach((s, j) => { if (s[1] !== '設定') L.push({ t: s[0], on: j === c.i, f: () => { M.sub[M.grp] = j; } }); }); return L; }
      if (c.gn === '夥伴') { const T = M.HTABS['夥伴'], h = T.get(); return T.list().map((t, j) => ({ t, on: p === '夥伴' && h === j, f: () => { M.sub[M.grp] = c.subs.findIndex(s => s[1] === '夥伴'); T.set(j); } })); }
      if (c.gn === '圖鑑' && N[p] && N[p].tabs) return N[p].tabs(); return c.subs.map(([t, q], j) => ({ t, on: j === c.i, dot: q === '裝備' && upN() > 0, f: () => { M.sub[M.grp] = j; if (N[q] && N[q].enter) N[q].enter(); } })); },
    link() { const c = cur(), p = N[c.page]; if (p && p.link) { const l = p.link(); if (l) return l; } if (c.gn === '夥伴') { const j = c.subs.findIndex(s => s[1] === '同行'); if (j >= 0) return { t: '同行', f: () => { M.sub[M.grp] = c.i === j ? 0 : j; } }; } return null; },
    foot() { const c = cur(), p = N[c.page]; if (p && p.foot) return p.foot(); const O = M.OPTS[c.page]; if (!O || c.page === '設定') return []; const L = O.list().map(q => q[0]), i = O.get(); return [{ t: c.page === '背包' ? '部位' : c.page === '勾玉' ? '功能' : '類別', v: L[i] || L[0], f: () => IP.popup(L, i, j => O.set(j)) }]; },
    back() { const p = N[cur().page]; if (p && p.back && p.back()) return true; M.hub = 1; return true; },
    strip() { const p = N[cur().page]; return p && p.strip ? p.strip() : null; },
    draw(a) { const c = cur(), p = N[c.page]; if (c.page !== '設定') quitAsk = 0; if (p) return p.draw(a); IP.pageIn(a, c.page); } };
  /* 其他頁放進外框 */
  IP.pageIn = (a, name, minW) => { const z = a.z, x0 = a.x - 2 * z, y0 = Math.max(G.SAFE.t + 10 * z, a.brush(x0 + 12 * z) - 10 * z); IP.fitIn(x0, y0, a.x + a.w - x0, a.bot - y0 - 2 * z, (minW || 640) * z, (x, y, w, h) => M.PAGE[name](x, y, w, h)); };
  Object.defineProperty(IP, 'menu', { get() { if (M.hub) return hub; const c = cur(); return IP.MP[c.page] || page; } });
  { const k0 = M.close; M.close = function () { const r = k0.apply(this, arguments); if (!M.open) { M.hub = 0; quitAsk = 0; for (const k in FI) delete FI[k]; } return r; }; }
  /* 主選單的「返回」＝關閉；底下頁面返回主選單。鍵盤、手機返回鍵沿用 M.close */
  if (IP.MP['任務']) { const Q = IP.MP['任務'], b0 = Q.back, l0 = Q.link; Q.back = () => { if (b0()) return true; M.hub = 1; return true; }; Q.link = () => { const l = l0(); return l && l.t === '選單' ? null : l; }; }

  /* ---------- 角色 › 狀態 ---------- */
  const SV = { v: 0, t: 0 }; const more = a => { const z = a.z, { lw, rx, hy } = IP.cols(a), Rr = R(), top = IP.head('詳細能力', a.x, hy, lw); IP.list('inkhsl', a.x, top, lw, a.bot - top - 14 * z, ['能力', '詞條', '套裝'].map(n => ({ n })), SV.t, i => { SV.t = i; M.scroll.inkhs = 0; });
    const x = Math.max(a.x + lw + 16 * z, a.x + a.w - 400 * z), w = a.x + a.w - x; void rx; let y0;
    if (SV.t === 0) { const { sp, KN, fmt } = UV.heroStat(), x1 = x + w * .54, x2 = x + w * .77, x3 = x + w; [['本身', x1], ['裝備', x2], ['合計', x3]].forEach(([t, q]) => IP.txt(t, q, hy, 12.5, C.sub, 'right')); IP.line(x, top - 7 * z, w, 'rgba(110,74,48,.6)', 1); y0 = top; IP.scroll('inkhs', x, y0, w, a.bot - y0 - 6 * z, y => { const rh = IP.rh(); for (const k of Object.keys(KN)) { const b = sp.base[k] || 0, t = sp.tot[k] || 0, g = t - b, cy = y + rh / 2 + 1; IP.txt(KN[k], x, cy, 13, C.sub); IP.txt(fmt(k, b), x1, cy, 13, C.ink, 'right'); IP.txt(Math.abs(g) < .05 ? '—' : (g > 0 ? '+' : '') + fmt(k, g), x2, cy, 13, Math.abs(g) < .05 ? C.dim : g > 0 ? C.up : C.red, 'right', 900); IP.txt(fmt(k, t), x3, cy, 13.5, C.ink, 'right', 900); IP.line(x, y + rh - .5, w); y += rh; } return y; }); return; }
    y0 = IP.name(SV.t === 1 ? '詞條' : '套裝', x, a.y + 48 * z, w, '', 22); IP.scroll('inkhs', x, y0, w, a.bot - y0 - 6 * z, y => { const S2 = G.STATUI, rh = IP.rh(); if (SV.t === 1) { const A = S2.affix(), row = (n, v, t) => { IP.txt(n, x, y + rh / 2 + 1, 13, C.sub); IP.txt(v, x + w * .76, y + rh / 2 + 1, 13, C.up, 'right', 900); IP.txt(t, x + w, y + rh / 2 + 1, 12, C.dim, 'right'); IP.line(x, y + rh - .5, w); y += rh; }; if (!A.ks.length) y = IP.para('沒有詞條', x, y + 3 * z, w, 13, C.sub) + 4 * z; for (const k of A.ks) row(Rr.STATN[k] || k, '+' + (Rr.RT[k] ? Math.round(A.sum[k].v * 10) / 10 + ' (' + Math.round(Rr.rtPct(A.sum[k].v) * 10) / 10 + '%)' : S2.num(k, A.sum[k].v)), A.sum[k].n + ' 條'); y = IP.sec('勾玉', Object.keys(A.gem).length ? '' : '沒有鑲嵌勾玉', x, y + 6 * z, w, C.sub); for (const k of Object.keys(A.gem)) { const g = A.gem[k]; row(g.nm || k, '+' + Math.round(g.v * 10) / 10, g.n ? g.n + ' 顆' : ''); } return y; }
      const cnt = (Rr.S && Rr.S.setCount) || {}; for (const k of Object.keys(Rr.SETS || {}).sort((p, q) => (cnt[q] || 0) - (cnt[p] || 0))) { const q = Rr.SETS[k], n = cnt[k] || 0; y += 4 * z; IP.txt(q.n, x, y + rh / 2, 14.5, n ? C.ink : C.dim, 'left', 900); IP.txt(n + '／6', x + w, y + rh / 2, 13, n ? C.red : C.dim, 'right', 900); y += rh; y = IP.para('2 件：' + q.d2, x, y, w, 12.5, n >= 2 ? C.up : C.dim); y = IP.para('4 件：' + q.d4, x, y, w, 12.5, n >= 4 ? C.up : C.dim) + 4 * z; IP.line(x, y, w); } return y + 4 * z; }); };
  N['角色'] = { link: () => G.TITLE ? { t: '稱號', f: () => G.TITLE.open() } : null, enter: () => { SV.v = 0; }, back: () => { if (SV.v) { SV.v = 0; return true; } return false; }, pine: () => !SV.v,
    draw(a) { if (SV.v) return more(a); const z = a.z, Rr = R(), d = Rr.d(), S = Rr.S, need = Rr.needNow(), rw = Math.max(224 * z, Math.min(300 * z, a.w * .44)), rx = a.x + a.w - rw, by = a.bot - IP.BH() - 4 * z; IP.hero(a.x + (rx - a.x) * .5, a.bot + 4 * z, Math.min(252 * z, a.bot - G.SAFE.t - 30 * z), rx - a.x);
      let y = IP.name('蒼真', rx, a.y + 48 * z, rw, 'Lv ' + d.lv + (d.pk ? '・巔峰 ' + d.pk : ''), 23); const L = [['經驗', null], ['生命', num(S.hp)], ['攻擊', num(S.atk)], ['防禦', num(S.def)], ['會心率', S.crit + '%'], ['會心傷害', S.critD + '%'], ['技能點', String(d.sp), d.sp ? C.red : C.ink]], rh = Math.min(IP.rh() + 2 * z, (by - y - 6 * z) / L.length);
      for (const [k, v, c] of L) { if (v !== null) { y = IP.row(k, v, rx, y, rw, rh, c); continue; } const p = Math.max(0, Math.min(1, d.exp / need)), t = Math.floor(p * 100) + '%', w0 = IP.wid('經驗', 13, 700) + 12 * z, w1 = IP.wid('100%', 13, 700) + 8 * z; IP.txt(k, rx, y + rh / 2 + 1, 13, C.sub); IP.txt(t, rx + rw, y + rh / 2 + 1, 13, C.ink, 'right'); ctx.fillStyle = 'rgba(110,74,48,.22)'; ctx.fillRect(rx + w0, y + rh / 2 - 2 * z, rw - w0 - w1, 4 * z); ctx.fillStyle = C.gold; ctx.fillRect(rx + w0, y + rh / 2 - 2 * z, (rw - w0 - w1) * p, 4 * z); IP.line(rx, y + rh - .5, rw); y += rh; }
      const bw = Math.min(rw, 176 * z); IP.btn(rx + (rw - bw) / 2, by, bw, IP.BH(), '詳細能力　〉', () => { SV.v = 1; M.scroll.inkhs = 0; }, 'main'); },
    foot: () => [{ t: '稱號', v: G.TITLE ? G.TITLE.name() : '—', f: () => G.TITLE && G.TITLE.open() }, { t: '錢', v: num(R().d().gold) }] };

  /* ---------- 稱號 ---------- */
  IP.titlePage = { icon: 'chara', title: '稱號', tabs: () => [], stat: () => { const D = R().d().titles || {}; return ['解鎖', G.TITLE.T.filter(t => D[t[0]]).length + '／' + G.TITLE.T.length]; }, back: () => { M.title = 0; return true; },
    draw(a) { const z = a.z, TL = G.TITLE, T = TL.T, own = R().d().titles || {}, c = TL.cur(), { lw, rx, rw, hy } = IP.cols(a), top = IP.head('全部稱號', a.x, hy, lw); IP.list('inktl', a.x, top, lw, a.bot - top - 14 * z, T.map(t => ({ n: t[1], dim: !own[t[0]], tag: c === t[0] ? '配戴' : '', tagc: C.red })), TL.sel, i => { TL.sel = i; });
      const t = T[TL.sel], ok = own[t[0]]; const by = a.bot - IP.BH() - 4 * z; let y = IP.name(t[1], rx, a.y + 48 * z, rw, ok ? (c === t[0] ? '配戴中' : '已解鎖') : '未解鎖', 21) + 4 * z;
      const sec = (h, v, col) => { IP.dia(rx + 5 * z, y + 9 * z, 3.6 * z); IP.txt(h, rx + 14 * z, y + 10 * z, 13, C.red, 'left', 900); y = IP.para(v, rx + 14 * z, y + 20 * z * Math.max(1, G.FS0() * .95), rw - 14 * z, 13.5, col) + 7 * z; }; sec('條件', t[2], C.ink); sec('加成', t[5], ok ? C.up : C.sub); const pr = TL.prog && TL.prog(t[0]); if (pr) sec('目前', pr, C.sub);
      const bw = Math.min(rw, 176 * z); IP.btn(rx + (rw - bw) / 2, by, bw, IP.BH(), c === t[0] ? '配戴中' : ok ? '配戴這個稱號' : '還沒解鎖', ok && c !== t[0] ? () => TL.wear(t[0]) : null, ok && c !== t[0] ? 'main' : 'off'); } };

  /* ---------- 系統 › 設定 ---------- */
  const save = () => { const D = G.SAVE.data; D.x = G.H.x; D.y = G.H.y; D.hp = G.H.hp; G.SAVE.markDirty(); G.UI.toast(G.SAVE.flush() ? '已存檔' : '存檔失敗'); };
  /* r3.895.0：回到標題從左下角（容易誤觸）移到「遊戲」分頁最後一列，先確認、先存檔才離開 */
  const quit = () => { const D = G.SAVE.data; D.x = G.H.x; D.y = G.H.y; D.hp = G.H.hp; G.SAVE.markDirty(); if (!G.SAVE.flush()) { quitAsk = 0; return G.UI.toast('存檔失敗，先不離開'); } quitAsk = 0; M.close(); G.toTitle(); };
  N['設定'] = { back: () => { if (quitAsk) { quitAsk = 0; return true; } return false; }, foot: () => [{ t: '立即存檔', f: save }],
    draw(a) { const z = a.z, GR = M.setRows(), i = Math.max(0, Math.min(GR.length - 1, M.sel.setAcc || 0)), game = GR[i][0] === '遊戲', rows = game ? GR[i][1].concat([{ n: '回到標題', v: '存檔並離開', f: () => { quitAsk = 1; } }]) : GR[i][1]; if (!game) quitAsk = 0;
      if (quitAsk) { const w = Math.min(a.w - 24 * z, 400 * z), x = a.x + 12 * z, y = IP.head('回到標題', a.x, Math.max(a.y + 14 * z, a.brush(a.x + 14 * z) - 2), Math.min(a.w, 420 * z)) + 12 * z, y2 = IP.para('會先存檔，再回到標題畫面。', x, y, w, 15, C.ink); IP.btns(x, y2 + 18 * z, w, [['取消', () => { quitAsk = 0; }, 'sub'], ['存檔並回標題', quit, 'main']]); return; }
      const hy = Math.max(a.y + 14 * z, a.brush(a.x + 14 * z) - 2), top = IP.head(GR[i][0], a.x, hy, Math.min(a.w, 420 * z)), vh0 = a.bot - top - 8 * z, RH = Math.max(30 * z, 27 * G.FS(), Math.min(38 * z, vh0 / rows.length)), vh = rows.length * RH > vh0 + 1 ? Math.floor((vh0 + 1) / RH) * RH : vh0, W = Math.min(a.w, 600 * z), off = M.ui.scrollArea('setAcc', a.x, top, a.w, vh, rows.length * RH), hit = (x, y, w, h, f) => { const t = Math.max(y, top), b = Math.min(y + h, top + vh); if (b > t) M.hits.push({ x, y: t, w, h: b - t, f }); };
      const iwOf = r => { const n = r.opts.length; return Math.min(66 * z * Math.max(1, G.FS0() * .95), (W - 26 * z - Math.max(IP.wid(r.n, 15, 700), 78 * z)) / n); }, os = Math.min(14, ...rows.filter(r => r.opts).map(r => IP.same(r.opts.map(String), iwOf(r) - 8 * z, 14, 900, 9)));   /* 選項的字全頁一樣大 */
      M.ui.clip(a.x - 6 * z, top, a.w + 8 * z, vh); rows.forEach((r, k) => { const y = top + off + k * RH, cy = y + RH / 2; if (y > top + vh || y + RH < top) return; IP.txt(r.n, a.x + 12 * z, cy + 1, 15, C.ink, 'left', 700); IP.line(a.x + 4 * z, y + RH - .5, W);
        if (r.opts) { const n = r.opts.length, x1 = a.x + W, iw = iwOf(r); r.opts.forEach((o, j) => { const x = x1 - (n - j) * iw, on = j === r.cur; if (on) IP.brush('red', x, cy - RH * .4, iw - 2 * z, RH * .8, Math.min(16 * z, iw * .28), ''); IP.fit(o, x + iw / 2 - z, cy + 1, iw - 8 * z, os, on ? C.cream : C.sub, 'center', on ? 900 : 700, 9); hit(x, y, iw, RH, () => r.set(j)); }); }
        else { const vt = String(r.v || ''); IP.chev(a.x + W - 12 * z, cy, 4 * z, C.red); IP.fit(vt, a.x + W - 22 * z, cy + 1, W - 60 * z - IP.wid(r.n, 15, 700), 14, C.red, 'right', 900); hit(a.x, y, W, RH, r.f); } }); ctx.restore(); IP.more(a.x + W / 2, top + vh + 4 * z, -off + vh < rows.length * RH - 4); } };

  /* ---------- 裝備 › 穿戴 ---------- */
  const EQ = { cand: 0 }, slotIc = (it, s) => { const r = R(); return it ? (r.icon ? r.icon(it) : r.TPL[it.t].slot === 'weapon' ? 'wpn:' + G.WPN.curId() : 'slot_' + r.TPL[it.t].slot) : s === 'weapon' ? 'wpn:' + G.WPN.curId() : 'slot_' + s; };
  N['裝備'] = { enter: () => { EQ.cand = 0; }, back: () => { if (EQ.cand) { EQ.cand = 0; M.sel.cand = null; return true; } return false; }, pine: () => !EQ.cand,
    draw(a) { const z = a.z, Rr = R(), d = Rr.d(), sl = M.sel.slot || (M.sel.slot = 'weapon'), up = M.upSlots(), { rx, rw, hy } = IP.cols(a);
      /* r3.846.0：拿掉中間的全身圖，寬度讓給左邊的名單 */
      const gw = Math.min(400 * z, rx - a.x - 20 * z);
      if (EQ.cand) { const iw = Math.min(a.w * .48, 312 * z), ix = a.x + a.w - iw, cw = Math.min(400 * z, ix - a.x - 16 * z), cu = d.eq[sl] ? Rr.power(d.eq[sl]) : 0, L = d.bag.map((it, i) => [it, i]).filter(([it]) => Rr.TPL[it.t].slot === sl).sort((p, q) => Rr.power(q[0]) - Rr.power(p[0])), top = IP.head(Rr.SLOTN[sl] + '候選', a.x, hy, cw, L.length + ' 件'); let k = L.findIndex(([it]) => it.u === M.sel.cand); if (k < 0) k = 0;
        if (!L.length) { IP.txt('背包裡沒有這個部位的裝備', a.x + a.w / 2, a.y + a.h * .5, 16, C.sub, 'center'); IP.btn(a.x + a.w / 2 - 80 * z, a.y + a.h * .5 + 22 * z, 160 * z, IP.BH(), '回到穿戴', () => { EQ.cand = 0; }, 'main'); return; }
        IP.list('inkeq', a.x, top, cw, a.bot - top - 14 * z, L.map(([it]) => { const dp = Rr.power(it) - cu; return { n: Rr.name(it), icon: (x, y, s) => G.drawIcon && G.drawIcon(slotIc(it, sl), x, y, s), ring: Rr.QUAL[it.q].c, tag: (dp >= 0 ? '▲' : '▼') + Math.abs(dp), tagc: dp >= 0 ? C.up : C.red }; }), k, i => { M.sel.cand = L[i][0].u; });
        const [it, bi] = L[k], by = a.bot - IP.BH() - 4 * z; IP.item(a, ix, iw, it, d.eq[sl], by);
        IP.btns(ix, by, iw, [['分解', () => { if (it.lk) return G.UI.toast('已鎖定，先解鎖才能分解'); const g = Rr.salvage(bi); M.sel.cand = null; G.UI.toast('分解　錢 +' + g); }, it.lk ? 'off' : 'sub'], ['裝備', () => { if (Rr.equip(bi)) { M.sel.cand = null; EQ.cand = 0; G.UI.toast('已裝備'); } }, 'main']]); return; }
      const n = Rr.SLOT.length, top = IP.head('穿在身上', a.x, hy, gw), RH = Math.min((a.bot - top - 6 * z) / n, 42 * z), is = Math.min(33 * z, RH - 5 * z), Q = IP.names('inkwear', Rr.SLOT.map(s => d.eq[s] ? Rr.name(d.eq[s]) : '空'), gw - 56 * z - is, 14.5, 13); Rr.SLOT.forEach((s, i) => { const y = top + i * RH, cy = y + RH / 2, on = s === sl, it = d.eq[s], cx = a.x + 10 * z + is / 2; if (on) IP.brush('red', a.x - 6 * z, y + 2 * z, gw + 2 * z, RH - 4 * z, 24 * z, ''); ctx.fillStyle = '#2B211A'; ctx.beginPath(); ctx.arc(cx, cy, is / 2, 0, 6.283); ctx.fill(); ctx.strokeStyle = it ? Rr.QUAL[it.q].c : 'rgba(224,172,88,.5)'; ctx.lineWidth = 1.5; ctx.stroke(); if (G.drawIcon) G.drawIcon(slotIc(it, s), cx - is * .4, cy - is * .4, is * .8, it ? 1 : .35);
        const tx = cx + is / 2 + 8 * z; IP.lines(Q, i, tx, cy + 1, on ? C.cream : it ? C.ink : C.dim, 'left', on ? 900 : 700); if (up[s]) IP.txt('▲', a.x + gw - 10 * z, cy + 1, 13, on ? '#8CF09A' : '#2F8F3A', 'right', 900); M.hits.push({ x: a.x - 4 * z, y, w: gw, h: RH, f: () => { M.sel.slot = s; } }); }); IP.mark('slots', a.x - 4 * z, top, gw * .5, n * RH);
      const it = d.eq[sl], by = a.bot - IP.BH() - 4 * z, cn = d.bag.filter(q => Rr.TPL[q.t].slot === sl).length;
      if (it) IP.item(a, rx, rw, it, null, by); else IP.name(Rr.SLOTN[sl], rx, a.y + 48 * z, rw, '空', 21);
      const chg = ['更換' + (cn ? '　' + cn : ''), () => { EQ.cand = 1; M.sel.cand = null; M.scroll.inkeq = 0; }, cn ? 'main' : 'off']; IP.btns(rx, by, rw, it && sl !== 'weapon' ? [['卸下', () => Rr.unequip(sl)], chg] : [chg]); },
    foot: () => { const d = R().d(); return EQ.cand ? [{ t: '目前', v: d.eq[M.sel.slot] ? R().name(d.eq[M.sel.slot]) : '空' }] : [{ t: '蒼真', v: 'Lv ' + d.lv }]; } };
})();

/* ==================== 【442】職業、修練、外觀、背包、道具、素材 ==================== */
(function () {
  const IP = G.INKP, M = G.MENU; if (!IP || !IP.N) return; const N = IP.N, C = IP.C, ctx = G.ctx, GR = G.GROW, R = () => G.RPG, d = G.FN.rpg, dirty = G.FN.dirty, K = () => Math.max(1, G.FS0());
  const right = (a, o) => { const c = IP.cols(a); c.by = a.bot - IP.BH() - 4 * a.z; c.mw = c.rx - a.x - c.lw; c.mx = a.x + c.lw + c.mw / 2; return Object.assign(c, o); };

  /* ---------- 角色 › 職業 ---------- */
  const JV = { v: '', slot: 0 }, STN = { atkP: '攻擊', defP: '防禦', hpP: '生命', profP: '熟練度獲得', crit: '會心率', critD: '會心傷害', cdr: '冷卻縮減', ls: '吸血', regen: '每秒回復', aoeP: '範圍傷害', brkC: '破防率', ctrC: '反擊率', jxpP: '職業經驗', allyDmg: '夥伴傷害', dr: '減傷' };
  const jobs = () => (G.JOB2 && G.JOB2.NJ) || [], jd = () => GR.jd(), jl = id => jd().lv[id] || 0, leon = () => !!(G.LEON && G.LEON.on && G.LEON.on()), extOf = () => { const j = jd(), all = GR.extList(), n = GR.extSlots(); return { all, n, use: j.ext.slice(0, n).filter(k => k && all.includes(k)).length }; };
  N['職業'] = { enter: () => { JV.v = ''; }, back: () => { if (JV.v) { JV.v = ''; return true; } return false; }, pine: () => JV.v !== 'ext',
    foot: () => { const e = extOf(); return [{ t: '能力路線', v: JV.v === 'ab' ? '收起' : '', f: () => { JV.v = JV.v === 'ab' ? '' : 'ab'; } }, { t: '兼修', v: JV.v === 'ext' ? '收起' : e.use + '／' + e.n, f: () => { JV.v = JV.v === 'ext' ? '' : 'ext'; } }]; },
    draw(a) { const z = a.z, NJ = jobs(), JB = GR.JB, j = jd(), sel = JB[M.sel.jobN] ? M.sel.jobN : j.cur, jb = JB[sel], L = jl(sel), { lw, rx, rw, hy, by } = right(a);
      if (JV.v === 'ext') return ext(a);
      if (JV.v === 'ab') { const ab = jb.ab, top = IP.head(jb.n + '的能力', a.x, hy, lw, 'Lv ' + L); let s = M.sel.abN; if (s === null || s === undefined || !ab[s]) s = Math.max(0, ab.findIndex(q => L < q[0]) - 1); IP.list('inkab', a.x, top, lw, a.bot - top - 14 * z, ab.map(q => ({ n: q[2], tag: 'Lv ' + q[0], dim: L < q[0] })), s, i => { M.sel.abN = i; });
        const q = ab[s], got = L >= q[0], own = q[1] === '專屬'; let y = IP.name(q[2], rx, a.y + 48 * z, rw, own ? '專屬' : '被動', 21) + 3 * z; y = IP.row('需要', jb.n + ' Lv ' + q[0], rx, y, rw, IP.rh() + z); y = IP.row('目前', got ? '已學會' : '未學會', rx, y, rw, IP.rh() + z, got ? C.up : C.dim); y = IP.row('兼修', own ? '不可' : '可', rx, y, rw, IP.rh() + z) + 6 * z; IP.para(q[3], rx, y, rw, 13.5, C.ink); return; }
      const top = IP.head('職業', a.x, hy, lw); IP.list('inkjob', a.x, top, lw, a.bot - top - 14 * z, NJ.map(q => { const ok = GR.reqOk(q); return { n: q.n, tag: q.id === j.cur && !leon() ? '目前' : ok ? 'Lv ' + jl(q.id) : '未開放', tagc: q.id === j.cur ? C.red : C.sub, dim: !ok }; }), NJ.findIndex(q => q.id === sel), i => { M.sel.jobN = NJ[i].id; M.sel.abN = null; });
      const need = G.JOB2.need(Math.max(1, L)), xp = Math.floor(j.xp[sel] || 0), isCur = sel === j.cur && !leon(), ok = GR.reqOk(jb), can = GR.canChange(); let y = IP.name(jb.n, rx, a.y + 48 * z, rw, jb.role, 23);
      const P = Object.keys(jb.per).map(k => [STN[k] || k, (k === 'cdr' ? '−' : '+') + (Math.round(jb.per[k] * L * 100) / 100) + '%']), rows = [['等級', 'Lv ' + L + '／' + jb.max], ['下一級', L >= jb.max ? '已滿級' : xp + '／' + need]].concat(P), rh = Math.min(IP.rh() + 2 * z, (by - y - 5 * z) / rows.length); for (const [k, v] of rows) y = IP.row(k, v, rx, y, rw, rh);
      IP.btns(rx, by, rw, [[isCur ? '目前職業' : !ok ? GR.reqText(jb) : can ? '轉職為' + jb.n : '到神社才能轉職', isCur || !ok || !can ? null : () => GR.change(sel), isCur || !ok || !can ? 'off' : 'main']]); } };
  function ext(a) { const z = a.z, j = jd(), JB = GR.JB, e = extOf(), { lw, hy } = IP.cols(a), top = IP.head('兼修能力', a.x, hy, lw, e.use + '／' + e.n), val = i => (j.ext[i] && e.all.includes(j.ext[i]) ? j.ext[i] : null); JV.slot = Math.min(JV.slot, e.n - 1);
    IP.list('inkext', a.x, top, lw, a.bot - top - 14 * z, [0, 1, 2, 3, 4].map(i => { const k = i < e.n && val(i); return i >= e.n ? { n: JB[j.cur].n + ' Lv' + (i === 3 ? 50 : 100), dim: 1, tag: '未開放' } : { n: k ? GR.abOf(k)[1][2] : '空', tag: '第 ' + (i + 1) + ' 格', dim: !k }; }), JV.slot, i => { if (i < e.n) JV.slot = i; });
    const x = a.x + lw + 16 * z, w = a.x + a.w - x, cur = val(JV.slot), L = e.all.filter(k => !j.ext.some((q, i) => i !== JV.slot && i < e.n && q === k)), set = k => { j.ext[JV.slot] = k; R().recalc(); dirty(); };
    if (!L.length) { IP.para('其他職業練到 Lv 10，才有能兼修的被動', x + 10 * z, a.y + a.h * .4, w - 20 * z, 14, C.sub); return; }
    if (!L.includes(JV.k)) JV.k = cur || L[0]; const t2 = IP.head('可以放進第 ' + (JV.slot + 1) + ' 格', x, hy, w), by = a.bot - IP.BH() - 4 * z, lh = Math.max(84 * z, (by - t2) * .56); IP.list('inkex2', x, t2, w, lh, L.map(k => { const [jb, q] = GR.abOf(k); return { n: q[2], tag: k === cur ? '使用中' : jb.n, tagc: k === cur ? C.red : C.sub }; }), L.indexOf(JV.k), i => { JV.k = L[i]; });
    IP.para(GR.abOf(JV.k)[1][3], x + 8 * z, t2 + lh + 10 * z, w - 16 * z, 13.5, C.ink, 0, 700, 3); const bw = Math.min(w, 250 * z); IP.btns(x + (w - bw) / 2, by, bw, cur === JV.k ? [['卸下', () => set(null), 'main']] : cur ? [['卸下目前', () => set(null)], ['換上', () => set(JV.k), 'main']] : [['放進這一格', () => set(JV.k), 'main']]); }

  /* ---------- 角色 › 修練（含天命、心得） ---------- */
  const O = () => M.OPTS['修練'], cat = () => { const L = O().list().map(q => q[0]); return L[O().get()] || L[0]; };
  /* 等級圓點：1～5 朱、6～10 金 */
  const pips = (x, cy, n, mx, r) => { for (let i = 0; i < mx; i++) { const cx = x + i * (r * 2 + 2.4 * IP.z) + r + (i >= 5 ? 3 * IP.z : 0), c = i >= 5 ? '#B98A2E' : C.red; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); if (i < n) { ctx.fillStyle = c; ctx.fill(); } else { ctx.strokeStyle = i >= 5 ? 'rgba(170,125,40,.75)' : 'rgba(110,74,48,.55)'; ctx.lineWidth = 1; ctx.stroke(); } } }; const pw = (mx, r) => mx * (r * 2 + 2.4 * IP.z) + (mx > 5 ? 3 * IP.z : 0);
  /* 兩欄項目：{ n, lv, mx, tag, dim, can }。圓點和右邊的標籤（需 Lv）可以同時有：窄的兩行（名稱＋標籤／圓點），寬的一行（名稱、標籤、圓點） */
  function two(a, key, x, y, w, h, L, cur, set) { const z = a.z, U = M.ui, n = Math.ceil(L.length / 2), RH = Math.max(30 * z, 23 * G.FS(), Math.min(54 * z, h / Math.max(1, n))), CW = (w - 8 * z) / 2, vh = n * RH > h + 1 ? Math.floor((h + 1) / RH) * RH : h, off = U.scrollArea(key, x, y, w, vh, n * RH); U.clip(x - 8 * z, y, w + 12 * z, vh);
    const dbl = t => RH > 40 * z && !!t.mx && CW < 190 * z, rOf = t => Math.min(2.7 * z, (CW - 19 * z) / (t.mx || 1) / 2.9), tgw = t => t.tag ? IP.wid(t.tag, 11, 700) + 6 * z : 0, rsv = t => tgw(t) + (t.mx && !dbl(t) ? pw(t.mx, rOf(t)) + 6 * z : 0), fs = Math.min(...L.map(t => IP.same([t.n], CW - 18 * z - rsv(t), 15, 900, 10)));
    L.forEach((t, i) => { const cx = x + (i % 2) * (CW + 8 * z), yy = y + off + Math.floor(i / 2) * RH, cy = yy + RH / 2, on = i === cur; if (yy > y + vh || yy + RH < y) return; const d2 = dbl(t), bh = d2 ? RH - 5 * z : Math.min(RH - 4 * z, 38 * z); if (on) IP.brush('red', cx - 5 * z, cy - bh / 2, CW + 6 * z, bh, 22 * z, ''); else IP.line(cx + 2 * z, yy + RH - .5, CW - 8 * z);
      const r = rOf(t), pwz = t.mx ? pw(t.mx, r) : 0, ty = d2 ? cy - 7 * z : cy + 1, px = d2 ? cx + 9 * z : cx + CW - 10 * z - pwz, py = d2 ? cy + 9 * z : cy; IP.fit(t.n, cx + 8 * z, ty, CW - 18 * z - rsv(t), fs, on ? C.cream : t.dim ? C.dim : C.ink, 'left', on ? 900 : 700);
      if (t.tag) IP.txt(t.tag, d2 || !t.mx ? cx + CW - 10 * z : px - 8 * z, ty, 11, on ? '#FFDFA8' : t.tagc || C.sub, 'right');
      if (t.mx) { if (on) { ctx.save(); ctx.fillStyle = C.cream; for (let q = 0; q < t.mx; q++) { ctx.beginPath(); ctx.arc(px + q * (r * 2 + 2.4 * z) + r + (q >= 5 ? 3 * z : 0), py, r, 0, 6.283); if (q < t.lv) { ctx.fillStyle = q >= 5 ? '#FFD98A' : C.cream; ctx.fill(); } else { ctx.strokeStyle = 'rgba(255,240,208,.6)'; ctx.lineWidth = 1; ctx.stroke(); } } ctx.restore(); } else pips(px, py, t.lv, t.mx, r); }
      if (t.can) IP.txt('▲', cx + CW - 4 * z, yy + 9 * z, 10, on ? '#9CF0A4' : '#2F8F3A', 'center', 900); IP.mark('cell:' + t.n, cx - 4 * z, yy, CW + 4 * z, RH); M.ui.hit(cx - 4 * z, yy, CW + 4 * z, RH, () => set(i)); }); ctx.restore(); IP.more(x + w / 2, y + vh + 4 * z, -off + vh < n * RH - 4); }
  IP.two = two; N['修練'] = { pine: () => false, foot: () => { const L = O().list().map(q => q[0]), r = d(), c = cat(), pk = c === '天命'; const F = [{ t: '類別', v: c, f: () => IP.popup(L, L.indexOf(c), i => O().set(i)) }]; if (c === '心得') return F; F.push(pk ? { t: '巔峰點數', v: String(r.pp || 0) } : { t: '點數', v: String(r.sp) }); if (!pk) { const n = GR.tResetCost(); F.push({ t: '重置', v: n ? n + ' 錢' : '', f: () => GR.tReset() }); } return F; },
    draw(a) { const z = a.z, c = cat(), rw = Math.max(224 * z, Math.min(292 * z, a.w * .415)), rx = a.x + a.w - rw, lw = rx - a.x - 14 * z, hy = Math.max(a.y + 14 * z, a.brush(a.x + 14 * z) - 2), by = a.bot - IP.BH() - 4 * z, r = d(), vh = t => a.bot - t - 12 * z;
      if (c === '天命') { const PK = G.PEAK, F = PK.FATE, top = IP.head('天命', a.x, hy, lw), on = (r.pk || 0) > 0; let s = Math.min(M.sel.ftn || 0, F.length - 1); two(a, 'inkfate', a.x, top, lw, vh(top), F.map(f => ({ n: f[1], lv: PK.fl(f[0]), mx: 10, dim: !PK.fl(f[0]) && !on, can: on && PK.fl(f[0]) < 10 && (r.pp || 0) >= 3 })), s, i => { M.sel.ftn = i; }); const f = F[s], L = PK.fl(f[0]); const y0 = IP.name(f[1], rx, a.y + 48 * z, rw, 'Lv ' + L + '／10', 22); IP.scroll('inkftd', rx, y0, rw, by - y0 - 4 * z, y => { y = IP.sec('每級', f[2], rx, y + 3 * z, rw); y = IP.sec('Lv 10　極', f[3], rx, y, rw, L >= 10 ? C.up : C.sub); return on ? y : IP.para('角色 Lv 100 後開放', rx, y + 2 * z, rw, 12, C.sub); }); const ok = on && L < 10 && (r.pp || 0) >= 3; IP.btns(rx, by, rw, [[L >= 10 ? '已到極致' : '提升一級　3 點', L < 10 && on ? () => PK.fLearn(f[0]) : null, ok ? 'main' : 'off']]); return; }
      if (c === '心得') { const DJ = G.DOJO, o = DJ.st(), n = DJ.slots(), rk = DJ.real(), KG = DJ.KG, top = IP.head('劍豪心得', a.x, hy, lw, '裝 ' + o.eq.filter(q => o.kg[q]).length + '／' + n); let s = Math.min(M.sel.kgn || 0, KG.length - 1); two(a, 'inkkg', a.x, top, lw, vh(top), KG.map(q => ({ n: o.kg[q.id] ? q.n : '？？？', dim: !o.kg[q.id], tag: !o.kg[q.id] ? '未取得' : o.eq.includes(q.id) ? '裝備中' : ' ', tagc: C.red })), s, i => { M.sel.kgn = i; });
        const q = KG[s], own = !!o.kg[q.id], on = o.eq.includes(q.id), y0 = IP.name(own ? q.n : '？？？', rx, a.y + 48 * z, rw, rk < 0 ? '未入門' : DJ.RANKN[rk], 22); IP.scroll('inkkgd', rx, y0, rw, by - y0 - 4 * z, y => { y = IP.sec(own ? '效果' : '取得', own ? q.d : '擊敗' + DJ.KGN[q.from], rx, y + 3 * z, rw);
          y = IP.sec('心眼', rk >= 0 ? '揮擊中打落遠距離攻擊 ' + DJ.SHIN[rk] + '%' : '入門學會', rx, y, rw, rk >= 0 ? C.ink : C.dim, 12); y = IP.sec('無刀取', rk >= 4 ? '揮擊中抵消正面近戰攻擊，冷卻 ' + (rk >= 6 ? 2 : 4) + ' 秒' : '四段學會', rx, y, rw, rk >= 4 ? C.ink : C.dim, 12); if (DJ.samu() && rk >= 1) y = IP.sec('武士段位', DJ.SAMU.slice(1, rk + 1).filter(Boolean).map(t => t[0] + '：' + t[1]).join('\n'), rx, y, rw, C.ink, 12); return y; });
        IP.btns(rx, by, rw, [[!own ? '未取得' : on ? '卸下' : '裝上', own ? () => DJ.wear(q) : null, own ? 'main' : 'off']]); return; }
      const mx = GR.tMax ? GR.tMax() : 5, L = GR.TRAIN.filter(q => q.cat === c).slice().sort((p, q) => (r.lv < p.req) - (r.lv < q.req) || p.req - q.req), canUp = t => { const lv = GR.tLv(t.id); return r.lv >= t.req && !t.na && lv < mx && (lv >= 5 ? r.sp >= 2 : r.sp > 0); }; if (!L.some(t => t.id === M.sel.tal)) M.sel.tal = L[0] && L[0].id; const s = L.findIndex(t => t.id === M.sel.tal), t = L[s]; if (!t) return;
      const top = IP.head(c, a.x, hy, lw, '點數 ' + r.sp); two(a, 'inktr', a.x, top, lw, vh(top), L.map(q => ({ n: q.n, lv: GR.tLv(q.id), mx, dim: r.lv < q.req || q.na, tag: r.lv < q.req ? '需 Lv' + q.req : '', can: canUp(q) })), s, i => { M.sel.tal = L[i].id; });
      const lv = GR.tLv(t.id), lock = r.lv < t.req, now = GR.tNow && GR.tNow(t.id, lv), y0 = IP.name(t.n, rx, a.y + 48 * z, rw, 'Lv ' + lv + '／' + mx, 22); IP.scroll('inktrd', rx, y0, rw, by - y0 - 4 * z, y => { y = IP.sec('每級', t.d1, rx, y + 3 * z, rw); if (now) y = IP.sec('目前', now + (lv < mx ? '　→　' + GR.tNow(t.id, lv + 1) : ''), rx, y, rw, C.up); y = IP.sec('Lv 5', t.d5, rx, y, rw, lv >= 5 ? C.up : C.ink); return IP.sec('Lv 10　巔峰' + (mx > 5 ? '' : '　巔峰後開啟'), t.d10 || '效果翻倍', rx, y, rw, lv >= 10 ? C.up : C.sub); });
      const ok = canUp(t); IP.btns(rx, by, rw, [[lock ? '角色 Lv' + t.req + ' 解鎖' : lv >= mx ? '已滿級' : lv >= 5 ? '提升一級　2 點' : '提升一級', ok ? () => GR.tLearn(t.id) : null, ok ? 'main' : 'off']]); } };

  /* ---------- 角色 › 外觀 ---------- */
  const looks = () => { const S = G.SKIN2, L = [{ id: 'samurai', n: '武士', ok: 1, d: '紅頭帶、朱紅鎧甲的武士。' }]; if (S) for (const id in S.IDS) { const q = S.IDS[id], ok = S.okId(id); if (!q.lock && !ok) continue; L.push({ id, n: ok ? q.n : '？？？', ok, d: ok ? q.desc : '', f: q.fac, st: ok && q.st }); } if (G.LEON && G.LEON.unlocked && G.LEON.unlocked()) L.push({ id: 'leon', n: '里歐', ok: 1, d: '使雙劍與晶術的劍士。', f: '雙劍・晶術' }); return L; };
  const lookNow = () => G.SUMI.look();
  N['外觀'] = { draw(a) { const z = a.z, L = looks(), now = lookNow(), { lw, rx, rw, hy, by, mw, mx } = right(a); let s = L.findIndex(q => q.id === (M.sel.lk || now)); if (s < 0) s = 0; const q = L[s], use = q.id === now, top = IP.head('外觀', a.x, hy, lw); IP.list('inklook', a.x, top, lw, a.bot - top - 14 * z, L.map(t => ({ n: t.n, dim: !t.ok, tag: t.id === now ? '使用中' : t.ok ? '' : '未取得', tagc: C.red })), s, i => { M.sel.lk = L[i].id; });
      if (q.ok && mw > 90 * z) IP.hero(mx, a.bot + 4 * z, 232 * z, mw + 20 * z, 1, q.id); else if (!q.ok && mw > 60 * z) IP.txt('？', mx, a.y + a.h * .52, 64, 'rgba(110,74,48,.35)', 'center', 900);
      let y = IP.name(q.n, rx, a.y + 48 * z, rw, use ? '使用中' : q.ok ? '可更換' : '未取得', q.n.length > 6 ? 18 : 23) + 5 * z; if (q.f) y = IP.row('武器造型', q.f, rx, y, rw, IP.rh() + z) + 5 * z; if (q.st) y = IP.row(q.st[0], q.st[1], rx, y - 5 * z, rw, IP.rh() + z) + 5 * z; if (q.id === 'leon') { const e = G.LEON.SAV(); y = IP.row('等級', 'Lv ' + e.lv, rx, y, rw, IP.rh()); y = IP.row('招式點數', String(e.pt), rx, y, rw, IP.rh()) + 5 * z; } if (q.d) IP.para(q.d, rx, y, rw, 13.5, C.ink);
      const cc = q.id !== 'leon' || GR.canChange(), go = () => { if (q.id === 'leon') { G.LEON.setOn(1); G.UI.toast('轉職為「里歐」'); return; } if (leon() && G.LEON.setOn) G.LEON.setOn(0); GR.setSkin(q.id); R().recalc(); if (q.id === 'samurai') G.UI.toast('外觀：武士'); };
      IP.btns(rx, by, rw, [[use ? '使用中' : !q.ok ? '未取得' : cc ? '換上' : '到神社才能轉職', use || !q.ok || !cc ? null : go, use || !q.ok || !cc ? 'off' : 'main']]); } };

  /* ---------- 裝備 › 背包 ---------- */
  const SO = [['q', '品質'], ['lv', '等級'], ['sl', '部位'], ['new', '最新']], icOf = it => { const r = R(); return r.icon ? r.icon(it) : r.TPL[it.t].slot === 'weapon' ? 'wpn:' + G.WPN.curId() : 'slot_' + r.TPL[it.t].slot; };
  N['背包'] = { pine: () => false, foot: () => { const P = M.OPTS['背包'], L = P.list().map(q => q[0]), so = Math.max(0, SO.findIndex(q => q[0] === (M.sel.bagSort || 'q'))); return [{ t: '部位', v: L[P.get()] || '全部', f: () => IP.popup(L, P.get(), i => { P.set(i); M.scroll.inkbag = 0; }) }, { t: '排序', v: SO[so][1], f: () => IP.popup(SO.map(q => q[1]), so, i => { M.sel.bagSort = SO[i][0]; M.scroll.inkbag = 0; }) }, { t: '分解凡品・良品', f: () => { const g = R().salvageBelow(1); G.UI.toast(g ? '分解完成　錢 +' + g : '沒有可分解的凡品、良品'); } }]; },
    draw(a) { const z = a.z, Rr = R(), e = d(), so = M.sel.bagSort || 'q', eqP = sl => e.eq[sl] ? Rr.power(e.eq[sl]) : 0, SI = Rr.SLOT, rw = Math.max(224 * z, Math.min(292 * z, a.w * .415)), rx = a.x + a.w - rw, lw = rx - a.x - 14 * z, hy = Math.max(a.y + 14 * z, a.brush(a.x + 14 * z) - 2), by = a.bot - IP.BH() - 4 * z;
      const L = e.bag.map((it, i) => [it, i]).filter(([it]) => M.filter < 0 || Rr.TPL[it.t].slot === SI[M.filter]); L.sort((p, q) => so === 'lv' ? q[0].lv - p[0].lv || q[0].q - p[0].q : so === 'sl' ? SI.indexOf(Rr.TPL[p[0].t].slot) - SI.indexOf(Rr.TPL[q[0].t].slot) || q[0].q - p[0].q : so === 'new' ? q[1] - p[1] : q[0].q - p[0].q || q[0].lv - p[0].lv);
      const top = IP.head(M.filter < 0 ? '全部' : Rr.SLOTN[SI[M.filter]], a.x, hy, lw, e.bag.length + '／' + e.bagMax); if (!L.length) { IP.txt(e.bag.length ? '這個部位沒有裝備' : '背包是空的', a.x + a.w / 2, a.y + a.h * .5, 16, C.sub, 'center'); return; } let k = L.findIndex(([it]) => it.u === M.sel.bag); if (k < 0) { k = 0; M.sel.bag = L[0][0].u; }
      IP.grid('inkbag', a.x, top, lw, a.bot - top - 8 * z, L.map(([it]) => { const sl = Rr.TPL[it.t].slot; return { n: Rr.name(it).replace(/^【[^】]*】/, ''), ring: Rr.QUAL[it.q].c, draw: (x, y, s) => G.drawIcon && G.drawIcon(icOf(it), x, y, s), up: Rr.power(it) > eqP(sl) && Rr.reqOf(it) <= e.lv, dot: it.nw, lk: it.lk }; }), k, i => { M.sel.bag = L[i][0].u; }, { cols: 3, rows: 2 });
      const [it, bi] = L[k]; if (it.nw) { it.nw = 0; dirty(); } IP.item(a, rx, rw, it, e.eq[Rr.TPL[it.t].slot], by);
      IP.btns(rx, by, rw, [[it.lk ? '解鎖' : '鎖定', () => { it.lk = !it.lk; dirty(); }], ['分解', () => { if (it.lk) return G.UI.toast('已鎖定，先解鎖才能分解'); const g = Rr.salvage(bi); M.sel.bag = null; G.UI.toast('分解　錢 +' + g); }, it.lk ? 'off' : 'sub'], ['裝備', () => { if (Rr.equip(bi)) { M.sel.bag = null; G.UI.toast('已裝備'); } }, 'main']]); } };

  /* 物品大圖：深色圓底＋金邊（原圖 96～128，不放大到糊） */
  const medal = (cx, cy, r, f) => { const g = ctx.createRadialGradient(cx, cy, r * .5, cx, cy, r * 1.6); g.addColorStop(0, 'rgba(60,40,26,.3)'); g.addColorStop(1, 'rgba(60,40,26,0)'); ctx.fillStyle = g; ctx.fillRect(cx - r * 1.7, cy - r * 1.7, r * 3.4, r * 3.4); IP.disc(cx, cy, r, false); f(cx - r * .72, cy - r * .72, r * 1.44); }; IP.medal = medal;

  /* ---------- 裝備 › 道具 ---------- */
  const mmss = t => { const s = Math.ceil(t / 60); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const fxNow = () => { const I = G.ITEMS, b = I.buf(), L = []; for (const e in b) if (b[e].t > 0 && I.IT[b[e].id]) L.push([I.IT[b[e].id].n, b[e].t]); try { const S = G.SHOP2, fd = d().food || {}, BI = G.BUFF && G.BUFF.I; if (S && BI) for (const c of ['food', 'drink']) { const f = S.TEA.find(o => o.c === c && fd[o.k]), o = f && (BI[f.b] || []).find(q => q.src === 'tea:' + c && q.t > 0); if (o) L.push([f.n, o.t]); } } catch (x) {} return L; };
  const itIc = (it, x, y, s) => { const im = (G.IC2 && G.IC2(it.ic)) || G.IMG[it.ic]; if (im) ctx.drawImage(im, x, y, s, s); else if (!(it.ic && G.drawIcon && G.drawIcon(it.ic, x, y, s))) IP.txt(it.n[0], x + s / 2, y + s / 2 + 1, s * .5 / G.FS(), C.cream, 'center', 900); };
  let sync = 0; N['道具'] = { foot: () => [{ t: '獵魔徽章', v: String(d().vpk || 0) }, { t: '神諭石', v: String(d().olk || 0) }, { t: '英靈之證', v: String(d().eiyu || 0) }, { t: '妖玉', v: String(d().yg || 0) }],
    draw(a) { if (G.SZITEMS && sync++ % 30 === 1) G.SZITEMS.sync(); const z = a.z, I = G.ITEMS, c = I.inv(), ids = Object.keys(I.IT).filter(k => c[k] > 0).sort((p, q) => (I.IT[p].key ? 1 : 0) - (I.IT[q].key ? 1 : 0)), { lw, rx, rw, hy, by, mw, mx } = right(a), FX = fxNow(), fx = (y, bot) => { IP.dia(rx + 5 * z, y + 9 * z * K(), 3.6 * z); IP.txt('目前的效果', rx + 14 * z, y + 10 * z * K(), 13, C.red, 'left', 900); y += 20 * z * K(); if (!FX.length) { IP.txt('沒有', rx + 14 * z, y + 9 * z, 13, C.dim); return; } IP.scroll('inkfx', rx, y, rw, Math.max(24 * z, bot - y), q => { for (const [n, t] of FX) q = IP.row(n, mmss(t), rx + 14 * z, q, rw - 14 * z, IP.rh(), C.up); return q; }); };
      const top = IP.head('隨身道具', a.x, hy, lw, ids.length ? ids.length + ' 種' : ''); if (!ids.length) { IP.para('身上沒有道具', a.x + 8 * z, top + 8 * z, lw + mw - 26 * z, 14, C.sub); fx(IP.name('道具', rx, a.y + 48 * z, rw, '空', 22) + 4 * z, a.bot - 8 * z); return; }
      let s = ids.indexOf(M.sel.itm); if (s < 0) s = 0; const id = M.sel.itm = ids[s], it = I.IT[id]; IP.list('inkitm', a.x, top, lw, a.bot - top - 14 * z, ids.map(k => ({ n: I.IT[k].n, tag: '×' + c[k], icon: (x, y, q) => itIc(I.IT[k], x, y, q) })), s, i => { M.sel.itm = ids[i]; });
      if (mw > 90 * z) medal(mx, a.y + a.h * .52, Math.min(46 * z, mw * .36), (x, y, q) => itIc(it, x, y, q)); let y = IP.name(it.n, rx, a.y + 48 * z, rw, it.key ? '劇情' : '道具', 21); y = IP.row('持有', String(c[id]), rx, y, rw, IP.rh() + z) + 5 * z; y = IP.para(it.d, rx, y, rw, 13.5, C.ink, 0, 700, 4) + 6 * z; if (it.key) return; fx(y, by - 6 * z);
      IP.btns(rx, by, rw, [['使用一份', () => I.use(id), 'main']]); } };

  /* ---------- 裝備 › 素材 ---------- */
  const PROP = { 打造素材: 'p_ore', 勾玉材料: 'p_magatama' };
  N['素材'] = { foot: () => { const Q = G.ECON.MATREG, L = Q.CATS.filter(c => Q.of(c).length), i = Math.max(0, L.indexOf(M.sel.matc)); return [{ t: '素材分類', v: L[i], f: () => IP.popup(L, i, j => { M.sel.matc = L[j]; M.sel.mat = null; M.scroll.inkmat = 0; }) }]; },
    draw(a) { const z = a.z, Q = G.ECON.MATREG, cs = Q.CATS.filter(c => Q.of(c).length), c = cs.includes(M.sel.matc) ? M.sel.matc : cs[0], L = Q.of(c).map(q => [q, q.get()]).sort((p, q) => (q[1] > 0) - (p[1] > 0)), { lw, rx, rw, hy, mw, mx } = right(a); let s = L.findIndex(q => q[0].id === M.sel.mat); if (s < 0) s = 0; const [q, n] = L[s], dr = (o, x, y, w) => Q.drawIc(o.ic, x + w / 2, y + w / 2, w, 1, o.fb);
      const top = IP.head(c, a.x, hy, lw, L.length + ' 種'); IP.list('inkmat', a.x, top, lw, a.bot - top - 14 * z, L.map(([o, k]) => ({ n: Q.nameOf(o), dim: !k, tag: o.key ? (k ? '有' : '') : '×' + k, icon: (x, y, w) => dr(o, x, y, w) })), s, i => { M.sel.mat = L[i][0].id; });
      if (mw > 90 * z) { const p = PROP[c]; if (p) IP.sumi(p, mx, a.bot - 48 * z, Math.min(112 * z, mw * .86)); medal(mx, a.y + (p ? 74 : a.h / z * .5) * z, Math.min(42 * z, mw * .34), (x, y, w) => dr(q, x, y, w)); }
      let y = IP.name(Q.nameOf(q), rx, a.y + 48 * z, rw, '素材', 22); y = IP.row('持有', q.key ? (n ? '已取得' : '未取得') : String(n), rx, y, rw, IP.rh() + 2 * z, n ? C.ink : C.dim) + 8 * z; if (q.use) y = IP.sec('用途', q.use, rx, y, rw) + 4 * z; if (q.src) IP.sec('哪裡取得', q.src, rx, y, rw); } };
})();

/* ==================== 【443】熟練度、技能、裝備技、按鍵、秘傳書 ==================== */
(function () {
  const IP = G.INKP, M = G.MENU; if (!IP || !IP.N) return; const N = IP.N, C = IP.C, ctx = G.ctx, W = () => G.WPN, d = G.FN.rpg, K = () => Math.max(1, G.FS0()), leon = () => !!(G.LEON && G.LEON.on && G.LEON.on()), gated = () => !!(G.DOJO && G.DOJO.gated());
  const right = a => { const c = IP.cols(a); c.by = a.bot - IP.BH() - 4 * a.z; c.mw = c.rx - a.x - c.lw; c.mx = a.x + c.lw + c.mw / 2; return c; };
  const sec = n => Math.round(n / 6) / 10 + ' 秒';

  /* ---------- 熟練度 ---------- */
  N['武器'] = { draw(a) { const z = a.z, w = W(), L = w.LIST, cur = w.curId(), { lw, rx, rw, hy, by } = right(a); if (M.sel.wp === undefined) M.sel.wp = Math.max(0, L.findIndex(q => q.id === cur)); const s = Math.min(M.sel.wp, L.length - 1), wp = L[s], p = w.prof(wp.id), use = wp.id === cur;
      const top = IP.head('武器熟練度', a.x, hy, lw); IP.list('inkwp', a.x, top, lw, a.bot - top - 14 * z, L.map(q => ({ n: q.n, tag: q.id === cur ? '使用中' : 'Lv ' + w.prof(q.id).lv, tagc: q.id === cur ? C.red : C.sub, icon: (x, y, t) => G.drawIcon && G.drawIcon('wpn:' + q.id, x, y, t) })), s, i => { M.sel.wp = i; });
      const y0 = IP.name(wp.n, rx, a.y + 48 * z, rw, '熟練 Lv ' + p.lv, 23), need = w.profNeed(p.lv), full = p.lv >= w.PROF_MAX;
      IP.scroll('inkwpd' + s, rx, y0, rw, by - y0 - 4 * z, y => { y = IP.row('型', wp.style + '　普攻 ' + wp.combo.length + ' 段', rx, y, rw, IP.rh() + z); y = IP.row('下一級', full ? '已滿' : p.exp + '／' + need, rx, y, rw, IP.rh() + z); if (gated()) y = IP.row('此武器傷害', '+' + Math.round(Math.min(12, p.lv) * 20 / 12 + Math.max(0, p.lv - 12) * .15) + '%', rx, y, rw, IP.rh() + z, C.up);
        const rk = Math.max(0, G.DOJO.real()); let si = 0; for (const q of wp.sk) { const l = w.lv(q.id, wp.id), nd = q.t === '奧義' ? 5 : si++, ok = l || rk >= nd; y = IP.row((q.t === '奧義' ? '奧義　' : '') + q.n, l ? 'Lv ' + l : ok ? '可學習' : '道場' + G.DOJO.RANKN[nd], rx, y, rw, IP.rh(), ok ? C.up : C.dim); } return IP.sec('特性', wp.trait, rx, y + 5 * z, rw, C.ink, 12.5); });
      IP.btns(rx, by, rw, [[use ? '使用中' : w.loading === wp.id ? '載入中…' : '換上' + wp.n, use || w.loading ? null : () => w.equip(wp.id), use || w.loading ? 'off' : 'main']]); } };

  /* ---------- 技能 ---------- */
  /* 身法一系（r3.848.0）：每招一段＝名字、按法、效果；下一招顯示用了幾次；再後面的只列名字 */
  const BS = (o, y, rx, rw) => { const B = G.BODY2; if (!B || !B.SYS[o.id]) return y; const nx = B.nextOf(o.id); for (const [id, n, key, d] of B.SYS[o.id]) { if (B.got(id)) y = IP.sec(n + '　' + key, d, rx, y, rw, C.ink, 12.5); else if (nx && nx[0] === id) y = IP.sec(n, '戰鬥中使用　' + B.count(o.id) + '／' + B.SURE, rx, y, rw, C.sub, 12.5); else y = IP.row(n, '未學會', rx, y, rw, IP.rh(), C.dim); } return y; };
  const bcnt = id => { const B = G.BODY2, L = B && B.SYS[id]; return L ? L.filter(m => B.got(m[0])).length + '／' + L.length : ''; };
  N['技能'] = { foot: () => leon() ? IP.leon.foot() : [{ t: '技能點', v: String(d().sp) }, { t: '武器', v: W().cur().n }], draw(a) { if (leon()) return IP.leon.skill(a); const z = a.z, w = W(), wp = w.cur(), sl = w.slots(), { lw, rx, rw, hy, by } = right(a), items = wp.sk.map(s => ({ k: 'sk', o: s })).concat(wp.mv.map(m => ({ k: 'mv', o: m })), wp.body.map(b => ({ k: 'bd', o: b }))), key = q => q.k + ':' + q.o.id; let s = items.findIndex(q => key(q) === M.sel.sk2); if (s < 0) s = 0;
      const info = q => { const o = q.o; if (q.k === 'sk') { const lv = w.lv(o.id), lock = !w.unlocked(o); return { lock, tag: sl.A === o.id ? '技A' : sl.B === o.id ? '技B' : o.t === '奧義' ? '奧' : lock ? '' : lv ? 'Lv ' + lv : '可學' }; } if (q.k === 'mv') { const j = sl.C.indexOf(o.id); return { lock: !w.mvOk(o), tag: j >= 0 ? '招' + (j + 1) : '' }; } const j = sl.M.indexOf(o.id); return { lock: false, tag: j >= 0 ? '身' + (j + 1) : bcnt(o.id) }; };
      const top = IP.head(wp.n, a.x, hy, lw, '點數 ' + d().sp); IP.list('inksk', a.x, top, lw, a.bot - top - 14 * z, items.map(q => { const f = info(q); return { n: q.o.n, dim: f.lock, tag: f.tag, tagc: C.red }; }), s, i => { M.sel.sk2 = key(items[i]); });
      const q = items[s], o = q.o, f = info(q), kind = q.k === 'sk' ? o.t : q.k === 'mv' ? '招式' : '身法', y0 = IP.name(o.n, rx, a.y + 48 * z, rw, kind, 22), lv = q.k === 'sk' ? w.lv(o.id) : 0, can = q.k === 'sk' && w.canLearn(o), bot = q.k === 'sk' ? by : a.bot;
      IP.scroll('inkskd' + key(q), rx, y0, rw, bot - y0 - 4 * z, y => { const P = (h, v, on) => { y = IP.sec(h, v, rx, y, rw, on ? C.up : C.sub, 12.5); };
        if (q.k === 'sk') { y = IP.row('等級', f.lock ? G.DOJO.lockText(o) : lv ? 'Lv ' + lv + '／10' : '未學習', rx, y, rw, IP.rh(), f.lock ? C.dim : C.ink); y = IP.row(o.t === '奧義' ? '消耗' : '冷卻', o.t === '奧義' ? '「氣」全滿' : Math.round(w.cd(o) * 10) / 10 + ' 秒', rx, y, rw, IP.rh()); y = IP.row('倍率', '×' + ((G.FOES && G.FOES.skw && G.FOES.skw(o.id, Math.max(1, lv))) || Math.round(w.mult(o, Math.max(1, lv)) * 100) / 100), rx, y, rw, IP.rh()) + 4 * z; y = IP.para(o.d, rx, y, rw, 13, C.ink) + 5 * z; P('Lv 3', o.d3, lv >= 3); P('Lv 5', o.d5, lv >= 5); if (o.d7) { P('Lv 7', o.d7, lv >= 7); P('Lv 10', o.d10, lv >= 10); } }
        else if (q.k === 'mv') { const DD = G.MV2 && G.MV2.D && G.MV2.D[w.curId()], ds = o.d || (DD && DD[o.id] && DD[o.id].d) || '', mm = /^(.*?)；招式 Lv3 (.*?)(?:、Lv5 (.*))?$/.exec(ds), L = w.mvLv ? w.mvLv() : 1; y = IP.row('等級', f.lock ? '未學會' : 'Lv ' + L, rx, y, rw, IP.rh(), f.lock ? C.dim : C.ink); y = IP.row('冷卻', sec(o.cd), rx, y, rw, IP.rh()); y = IP.row('學會', G.DOJO.mvText(o), rx, y, rw, IP.rh(), f.lock ? C.dim : C.up) + 4 * z; y = IP.para(mm ? mm[1] : ds || (o.k === 'guard' ? '出招期間被打中會自動格擋並反擊' : ''), rx, y, rw, 13, C.ink) + 5 * z; if (mm) { P('招式 Lv 3', mm[2], L >= 3); if (mm[3]) P('招式 Lv 5', mm[3], L >= 5); } }
        else y = BS(o, y + 2 * z, rx, rw); return y; });
      if (q.k === 'sk') IP.btns(rx, by, rw, [[lv >= 10 ? '已滿級' : lv ? '升級' : f.lock ? '還不能學' : '學習', can ? () => w.learn(o) : null, can ? 'main' : 'off']]); } };

  /* ---------- 裝備技 ---------- */
  N['裝備技'] = { draw(a) { const z = a.z, E = G.ESK, L = E.avail(), cur = E.cur(), rest = E.L.length - L.length, { lw, rx, rw, hy, by, mw, mx } = right(a), top = IP.head('裝備技', a.x, hy, lw, L.length ? L.length + ' 個' : '');
      if (!L.length) { IP.para('還沒有裝備技', a.x + 8 * z, top + 6 * z, lw, 14, C.sub); let y = IP.name('取得方式', rx, a.y + 48 * z, rw, rest + ' 個', 21); for (const [k, v] of [['套裝', '湊齊 4 件'], ['三神器', '湊齊 3 件'], ['名物', '劍豪、龍鎧、外傳']]) y = IP.row(k, v, rx, y, rw, IP.rh() + 2 * z); return; }
      let s = L.findIndex(q => q.id === M.sel.esk); if (s < 0) s = Math.max(0, L.indexOf(cur)); const q = L[s], on = q === cur; IP.list('inkesk', a.x, top, lw, a.bot - top - 14 * z, L.map(t => ({ n: t.n, tag: t === cur ? '生效中' : '', tagc: C.red, icon: (x, y, r) => G.drawIcon && G.drawIcon('sk_eq_' + t.id, x, y, r) })), s, i => { M.sel.esk = L[i].id; });
      if (mw > 90 * z) IP.medal(mx, a.y + a.h * .5, Math.min(48 * z, mw * .36), (x, y, r) => G.drawIcon && G.drawIcon('sk_eq_' + q.id, x, y, r)); let y = IP.name(q.n, rx, a.y + 48 * z, rw, on ? '生效中' : '可使用', 21); y = IP.row('來源', q.src, rx, y, rw, IP.rh() + 2 * z); y = IP.row('冷卻', q.cd + ' 秒', rx, y, rw, IP.rh() + 2 * z); { const pw = q.pw && q.pw(); if (pw && pw > 1.005) y = IP.row('強度', '傷害 ×' + pw.toFixed(2), rx, y, rw, IP.rh() + 2 * z); } y += 6 * z; IP.para(E.DESC[q.id] || '', rx, y, rw, 13.5, C.ink);
      IP.btns(rx, by, rw, [[on ? '生效中' : '選這個', on ? null : () => { d().esel = q.id; G.SAVE.markDirty(); }, on ? 'off' : 'main']]); } };

  /* ---------- 按鍵 ---------- */
  const KD = { atk: ['斬', '普攻'], c1: ['招一', '招式鍵一'], c2: ['招二', '招式鍵二'], c3: ['招三', '招式鍵三'], m1: ['身一', '身法一'], m2: ['身二', '身法二'], skA: ['技A', '技能 A'], skB: ['技B', '技能 B'], ult: ['奧', '奧義'] };
  const PO = { atk: [0, 0, 40], c1: [180, 76, 22], c2: [135, 76, 22], c3: [90, 76, 22], m1: [196, 146, 23], m2: [168, 150, 23], skA: [132, 150, 24], skB: [104, 146, 24], ult: [72, 140, 24] };
  const nameOf = k => { const w = W(), wp = w.cur(), sl = w.slots(); if (k[0] === 'c') { const m = wp.MV[w.chain(+k[1] - 1)[0]]; return m && m.n; } if (k === 'skA' || k === 'skB') { const s = wp.SK[sl[k === 'skA' ? 'A' : 'B']]; return s && s.n; } if (k === 'm1' || k === 'm2') { const b = wp.BD[sl.M[k === 'm1' ? 0 : 1]]; return b && b.n; } if (k === 'ult') { const u = w.ult(); return u && u.n; } return '普攻'; };
  /* 按鍵配置：跟戰鬥畫面一樣的位置（里歐共用） */
  function pad(a, kx, kw, KD, sel, nameOf, chain, set) { const z = a.z;
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const k in PO) { const [g, r0, r] = PO[k], x = Math.cos(g * Math.PI / 180) * r0 + (k === 'atk' ? 14 : 0), y = -Math.sin(g * Math.PI / 180) * r0 + (k === 'atk' ? 14 : 0); x0 = Math.min(x0, x - r * 1.16); x1 = Math.max(x1, x + r * 1.16); y0 = Math.min(y0, y - r * 1.16); y1 = Math.max(y1, y + r * 1.16); }
      const kt = G.SAFE.t + 20 * z, kh = a.bot - 8 * z - kt, sc = Math.min(kw / (x1 - x0), kh / (y1 - y0)), ox = kx + (kw - (x1 - x0) * sc) / 2 - x0 * sc, oy = kt + (kh - (y1 - y0) * sc) / 2 - y0 * sc;
      for (const k in PO) { const [g, r0, r] = PO[k], big = k === 'atk', x = ox + (Math.cos(g * Math.PI / 180) * r0 + (big ? 14 : 0)) * sc, y = oy + (-Math.sin(g * Math.PI / 180) * r0 + (big ? 14 : 0)) * sc, R = r * sc * 1.1, on = k === sel, nm = nameOf(k), ch = chain(k), F = G.FS; IP.disc(x, y, R, on);
        G.FS = () => 1; try { const fs1 = Math.min(R * .46, 19); IP.txt(KD[k][0], x, y - (big ? -1 : R * .28), big ? R * .62 : fs1, on ? '#FFF6DC' : '#F0D49A', 'center', 900); if (!big) IP.fit(nm || '未設', x, y + R * .3, R * 1.72, Math.min(R * .38, 14), nm ? (on ? '#FFE9C0' : '#D8C49A') : '#8E7A62', 'center', 700, 7); } finally { G.FS = F; }
        if (ch) for (let j = 0; j < 3; j++) { ctx.fillStyle = ch[j] ? C.red : 'rgba(110,74,48,.35)'; ctx.beginPath(); ctx.arc(x + (j - 1) * 6.5 * z, y + R + 6 * z, 2.3 * z, 0, 6.283); ctx.fill(); } IP.mark('pad:' + k, x - R, y - R, R * 2, R * 2); M.hits.push({ x: x - R, y: y - R, w: R * 2, h: R * 2, f: () => { set(k); M.scroll.inkkey = 0; } }); } }
  IP.pad = pad;
  N['按鍵'] = { pine: () => false, foot: () => leon() ? IP.leon.foot() : [{ t: '武器', v: W().cur().n }], draw(a) { if (leon()) return IP.leon.keys(a); const z = a.z, w = W(), wp = w.cur(), sl = w.slots(), sel = KD[M.sel.key] ? M.sel.key : 'c1', kw = Math.max(210 * z, Math.min(300 * z, a.w * .47)), kx = a.x + a.w - kw, lw = kx - a.x - 10 * z, hy = Math.max(a.y + 14 * z, a.brush(a.x + 14 * z) - 2);
      pad(a, kx, kw, KD, sel, nameOf, k => (k[0] === 'c' ? w.chain(+k[1] - 1) : null), k => { M.sel.key = k; M.sel.seg = 0; });
      /* 左：選招 */
      let y = IP.head(KD[sel][1], a.x, hy, lw, sel[0] === 'c' ? '連按出三段' : ''); const list = (L, cur, pick) => IP.list('inkkey', a.x, y, lw, a.bot - y - 14 * z, L, cur, i => { if (!L[i].dim) pick(i); });
      if (sel[0] === 'c') { const ci = +sel[1] - 1, ch = w.chain(ci), seg = M.sel.seg || 0, h = 48 * z * Math.min(1.12, K()), iw = (lw - 8 * z) / 3, fs = IP.same([0, 1, 2].map(j => wp.MV[ch[j]] ? wp.MV[ch[j]].n : '空'), iw - 12 * z, 14.5, 900, 10); for (let j = 0; j < 3; j++) { const m = wp.MV[ch[j]], on = j === seg, x = a.x + j * iw; if (on) IP.brush('red', x - 3 * z, y + 1 * z, iw + 2 * z, h - 4 * z, 18 * z, ''); else IP.line(x + 6 * z, y + h - 3 * z, iw - 14 * z); IP.txt('第' + '一二三'[j] + '段', x + iw / 2, y + h * .29, 11, on ? '#FFDFA8' : C.sub, 'center', 700); IP.fit(m ? m.n : '空', x + iw / 2, y + h * .66, iw - 12 * z, fs, on ? C.cream : m ? C.ink : C.dim, 'center', 900); M.hits.push({ x, y, w: iw, h, f: () => { M.sel.seg = j; } }); } y += h + 4 * z;
        const L = wp.mv.map(m => ({ n: m.n, id: m.id, dim: !w.mvOk(m), tag: w.mvOk(m) ? ((G.MV2 && G.MV2.CATN[m.cat]) || (m.k === 'guard' ? '架勢' : '攻擊')) + '・' + sec(m.cd) : '道場' + G.DOJO.RANKN[m.r], icon: (x, y2, s) => G.drawIcon && G.drawIcon('mv:' + m.id, x, y2, s) })), clr = ch[seg] ? [{ n: '清除第' + '一二三'[seg] + '段', id: null, tag: '' }] : []; const A = L.concat(clr); list(A, A.findIndex(m => m.id && ch[seg] === m.id), i => { if (!A[i].id) { w.setChain(ci, seg, null); return; } w.setChain(ci, seg, A[i].id); if (seg < 2 && !ch[seg + 1]) M.sel.seg = seg + 1; }); }
      else if (sel === 'skA' || sel === 'skB') { const q = sel === 'skA' ? 'A' : 'B', L = wp.sk.filter(s => s.t !== '奧義').map(s => ({ n: s.n, id: s.id, dim: !w.lv(s.id), tag: w.lv(s.id) ? (sl.A === s.id && q !== 'A' ? '在技A' : sl.B === s.id && q !== 'B' ? '在技B' : 'Lv ' + w.lv(s.id)) : '未學會', icon: (x, y2, r) => G.drawIcon && G.drawIcon('mv:' + s.id, x, y2, r) })); list(L, L.findIndex(s => s.id === sl[q]), i => w.setSlot(q, L[i].id)); }
      else if (sel === 'm1' || sel === 'm2') { const i0 = sel === 'm1' ? 0 : 1, L = wp.body.map(b => ({ n: b.n, id: b.id, tag: sl.M[1 - i0] === b.id ? '在身' + (i0 ? '一' : '二') : bcnt(b.id) })); list(L, L.findIndex(b => b.id === sl.M[i0]), i => w.setM(i0, L[i].id)); }
      else { y += 6 * z; const u = w.ult(); if (sel === 'ult') { y = IP.row(u ? u.n : '這把武器還沒有奧義', u ? (w.lv(u.id) ? 'Lv ' + w.lv(u.id) : '未學會') : '', a.x + 8 * z, y, lw - 16 * z, IP.rh() + 4 * z) + 8 * z; y = IP.row('使用', '氣 100', a.x + 8 * z, y, lw - 16 * z, IP.rh() + 2 * z); IP.row('學會', '道場五段', a.x + 8 * z, y, lw - 16 * z, IP.rh() + 2 * z); } else { y = IP.row('普攻', '連按 ' + wp.combo.length + ' 段', a.x + 8 * z, y, lw - 16 * z, IP.rh() + 4 * z) + 8 * z; } } } };

  /* ---------- 秘傳書 ---------- */
  N['秘傳書'] = { foot: () => [{ t: '武器', v: W().cur().n }], draw(a) { const z = a.z, w = W(), L = (G.MV2 && G.MV2.HD[w.curId()]) || [], r = d(), hd = r.hiden || {}, hh = r.hhint || {}, { lw, rx, rw, hy, by, mw, mx } = right(a), top = IP.head('秘傳書', a.x, hy, lw, '參悟 ' + L.filter(q => hd[q.id]).length + '／' + L.length); if (!L.length) { IP.txt('這把武器沒有秘傳', a.x + a.w / 2, a.y + a.h / 2, 15, C.sub, 'center'); return; }
      let s = L.findIndex(q => q.id === M.sel.hdn); if (s < 0) s = 0; const q = L[s], got = hd[q.id], hint = hh[q.id]; IP.list('inkhd', a.x, top, lw, a.bot - top - 14 * z, L.map(t => ({ n: t.n, tag: hd[t.id] ? '參悟' : '', tagc: C.red, dim: !hd[t.id] })), s, i => { M.sel.hdn = L[i].id; });
      if (mw > 80 * z) IP.sumi('m_scrolls3', mx, a.y + a.h * .52, Math.min(168 * z, mw * 1.06), got ? 1 : .72);
      const y0 = IP.name(q.n, rx, a.y + 48 * z, rw, got ? '秘傳' : '未參悟', 21), nm = id => (w.cur().MV[id] || {}).n || id, at = id => { for (let k = 0; k < 3; k++) { const j = (w.chain(k) || []).indexOf(id); if (j >= 0) return '鍵' + '一二三'[k] + '・第' + '一二三'[j] + '段'; } return '未裝'; }, can = got && hint;
      IP.scroll('inkhdd', rx, y0, rw, (can ? by : a.bot) - y0 - 4 * z, y => { q.seq.forEach((id, i) => { y = IP.row('第' + '一二三'[i] + '招　' + (hint ? nm(id) : '？？？'), hint ? at(id) : '', rx, y, rw, IP.rh() + 2 * z); }); return IP.row('間隔', '1 秒內', rx, y, rw, IP.rh() + 2 * z); });
      if (can) { const ok = q.seq.every(id => { const m = w.cur().MV[id]; return m && (!w.mvOk || w.mvOk(m)); }); IP.btns(rx, by, rw, [0, 1, 2].map(k => { const c = w.chain(k) || [], same = q.seq.every((id, j) => c[j] === id); return [same ? '在鍵' + '一二三'[k] : '放鍵' + '一二三'[k], ok && !same ? () => { q.seq.forEach((id, j) => w.setChain(k, j, id)); if (G.H.chainSt) G.H.chainSt = null; G.UI.toast('「' + q.n + '」已放到鍵 ' + (k + 1)); } : null, same ? 'main' : ok ? 'sub' : 'off']; })); } } };
})();

/* ==================== 【444】夥伴、同行 ==================== */
(function () {
  const IP = G.INKP, M = G.MENU, PY = G.PARTY; if (!IP || !IP.N || !PY) return; const N = IP.N, C = IP.C, ctx = G.ctx, d = G.FN.rpg, F = G.FN.flags, dirty = G.FN.dirty;
  const ids = () => Object.keys(PY.DEF), si = () => Math.min(ids().length - 1, M.sel.pt || 0), CHN = { p: '被動', ordinary: '普攻', autonomous: '自主', command: '指令', smallCombo: '小連攜', grandCombo: '大連攜' }, NUM = ['一', '二'];
  const face = (id, cx, cy, r) => { const k = PY.DEF[id].face, im = G.IMG[k]; if (!im) { if (!G.IMG['_req_' + k]) { G.IMG['_req_' + k] = 1; G.ASSET.img(k, 'a/' + k + '.webp').catch(() => {}); } return; } ctx.imageSmoothingQuality = 'high'; ctx.drawImage(im, cx - r, cy - r, r * 2, r * 2); };
  const right = a => { const rw = Math.max(224 * a.z, Math.min(292 * a.z, a.w * .415)); return { rw, rx: a.x + a.w - rw, by: a.bot - IP.BH() - 4 * a.z, hy: Math.max(a.y + 14 * a.z, a.brush(a.x + 14 * a.z) - 2) }; };
  const big = (a, id, x0, x1) => IP.art({ b: [id] }, x0, G.SAFE.t + 26 * a.z, x1 - x0, a.bot + 4 * a.z - G.SAFE.t - 26 * a.z);
  const seal = id => { const i = PY.slots().indexOf(id); return i >= 0 ? '出戰' + NUM[i] : '休息'; };

  const T0 = {
    /* 資料 */
    0(a, id, def) { const z = a.z, { rw, rx, by } = right(a), c = PY.data(id), s = PY.stats(id), need = G.RPG.need(c.lv), y0 = IP.name(def.name, rx, a.y + 48 * z, rw, seal(id), 24); big(a, id, a.x, rx - 6 * z);
      IP.scroll('inkpt' + id, rx, y0, rw, by - y0 - 4 * z, y => { const rh = IP.rh(); y = IP.row('Lv ' + c.lv + '　第 ' + PY.stage(id) + ' 階', def.role + '・經驗 ' + Math.floor(100 * Math.min(1, c.exp / need)) + '%', rx, y, rw, rh); for (const [k, v] of [['生命', s.hp], ['攻擊', s.atk], ['防禦', s.def]]) y = IP.row(k, String(Math.round(v)), rx, y, rw, rh); y = IP.row('會心率', Math.round(s.crit || 0) + '%', rx, y, rw, rh); if (PY.free(id) > 0) y = IP.row('技能點', String(PY.free(id)), rx, y, rw, rh, C.red); y += 7 * z;
        for (const ch of ['ordinary', 'autonomous', 'command', 'smallCombo', 'grandCombo']) { const sk = G.PKIT[id] && G.PKIT[id][PY.variant(id, ch)]; if (!sk) continue; const t = String((PY.moveText && PY.moveText(id, ch)) || '').replace(/\n/g, '　').replace(/^[^：]*：/, ''); y = IP.sec(CHN[ch] + '　' + sk.name, t || '—', rx, y, rw, C.ink, 12); }
        const SP = PY.SPEC && PY.SPEC[id]; if (SP) SP.forEach((q, i) => { const lv = i ? 50 : 20, on = c.lv >= lv; y = IP.sec('專長' + NUM[i] + '　' + q[0] + (on ? '' : '（Lv ' + lv + ' 開啟）'), q[1], rx, y, rw, on ? C.ink : C.dim, 12); }); return y; });
      /* 出戰位；結局告別後回到各自地方的夥伴要先去找回來 */
      const sl = PY.slots().indexOf(id), f = F(), MM = G.MAINMORE, H = MM && MM.HOME && MM.HOME[id]; if (f.post_bye && H && (f.post_away || []).includes(id) && !f['post_back_' + id] && sl < 0) { const sc = G.D.scenes[H[0]]; IP.para('人在' + ((sc && sc.name) || H[0]), rx, by, rw, 13, C.red); return; }
      IP.btns(rx, by, rw, [0, 1].map(q => ['出戰' + NUM[q], sl === q ? null : () => PY.setSlot(q, id), sl === q ? 'main' : 'sub']).concat([['休息', sl < 0 ? null : () => PY.setSlot(sl, null), sl < 0 ? 'main' : 'sub']])); },
    /* 技能樹 */
    1(a, id) { const z = a.z, { rw, rx, by, hy } = right(a), tr = PY.TREE[id], c = PY.data(id), lw = rx - a.x - 14 * z, CW = (lw - 8 * z) / 2, K = []; for (let i = 1; i <= 6; i++) K.push('A' + i, 'B' + i); let k = K.includes(M.sel.pnode) ? M.sel.pnode : 'A1'; const nm = q => String(q).split('・')[0], t1 = IP.head(nm(tr.A), a.x, hy, CW), t2 = IP.head(nm(tr.B), a.x + CW + 8 * z, hy, CW), top = Math.max(t1, t2);
      IP.two(a, 'inktree', a.x, top, lw, a.bot - top - 10 * z, K.map(q => { const nd = tr.n[q], L = PY.nodeLv(id, q), ok = !PY.canLearn(id, q); return { n: (nd.ch !== 'p' && c.sel[nd.ch] === q ? '◆' : '') + nd.n, lv: L, mx: PY.nodeMax(id, q), dim: !L && !ok, can: ok }; }), K.indexOf(k), i => { M.sel.pnode = K[i]; });
      const nd = tr.n[k], L = PY.nodeLv(id, k), mx = PY.nodeMax(id, k), why = PY.canLearn(id, k), tx = PY.nodeText ? PY.nodeText(id, k) : [nd.d, nd.d5 || ''], eq = nd.ch !== 'p' && c.sel[nd.ch] === k, y0 = IP.name(nd.n, rx, a.y + 48 * z, rw, CHN[nd.ch] || '招式', 20);
      IP.scroll('inktrd' + id + k, rx, y0, rw, by - y0 - 4 * z, y => { y = IP.row('等級', L + '／' + mx, rx, y, rw, IP.rh() + z); y = IP.row('技能點', String(PY.free(id)), rx, y, rw, IP.rh() + z, PY.free(id) > 0 ? C.red : C.dim); if (nd.ch !== 'p') y = IP.row('裝配', eq ? '使用中' : L ? '未裝配' : '—', rx, y, rw, IP.rh() + z, eq ? C.up : C.sub); y += 6 * z; y = IP.sec('效果', tx[0] || nd.d, rx, y, rw); if (tx[1]) y = IP.sec('滿級', tx[1].replace(/^滿級：/, ''), rx, y, rw, L >= mx ? C.up : C.sub); if (why && why !== '已滿級') y = IP.sec('還不能學', why, rx, y, rw, C.red, 12.5); return y; });
      const B = [[why === '已滿級' ? '已滿級' : L ? '升級' : '學習', why ? null : () => PY.learn(id, k), why ? 'off' : 'main']]; if (nd.ch !== 'p' && L > 0) B.unshift([eq ? '取消裝配' : '裝配', () => { c.sel[nd.ch] = eq ? null : k; dirty(); }, 'sub']); IP.btns(rx, by, rw, B); },
    /* 裝備 */
    2(a, id) { const z = a.z, R = G.RPG, { rx, rw, hy } = IP.cols(a), lw = Math.min(400 * z, rx - a.x - 20 * z), by = a.bot - IP.BH() - 4 * z, c = PY.data(id), S = R.SLOT, sl = S.includes(M.sel.pslot) ? M.sel.pslot : 'weapon', top = IP.head(PY.DEF[id].name + '的裝備', a.x, hy, lw), RH = Math.min((a.bot - top - 6 * z) / S.length, 42 * z), best = q => d().bag.filter(it => R.TPL[it.t] && R.TPL[it.t].slot === q).sort((p, r) => R.power(r) - R.power(p))[0];   /* r3.846.0：大頭像拿掉，寬度給裝備名（下面一排頭像看得出是誰） */
      const up = {}; for (const q of S) { const b = PY.slotOpen(id, q) && best(q); if (b && (!c.eq[q] || R.power(b) > R.power(c.eq[q]))) up[q] = b; }
      const Q = IP.names('inkpwear', S.map(q => c.eq[q] ? R.name(c.eq[q]) : PY.slotOpen(id, q) ? R.SLOTN[q] : 'Lv ' + PY.SLOTLV[q] + ' 開放'), lw - 56 * z - Math.min(33 * z, RH - 5 * z), 14.5, 13);
      S.forEach((q, i) => { const y = top + i * RH, cy = y + RH / 2, on = q === sl, it = c.eq[q], r = Math.min(16.5 * z, RH / 2 - 2.5 * z), cx = a.x + 10 * z + r; if (on) IP.brush('red', a.x - 6 * z, y + 2 * z, lw + 2 * z, RH - 4 * z, 24 * z, ''); IP.disc(cx, cy, r, false, it ? R.QUAL[it.q].c : null); if (G.drawIcon) G.drawIcon(it ? (R.icon ? R.icon(it) : 'slot_' + q) : q === 'weapon' ? 'wpn:katana' : 'slot_' + q, cx - r * .8, cy - r * .8, r * 1.6, it ? 1 : .3);
        const tx = cx + r + 8 * z; IP.lines(Q, i, tx, cy + 1, on ? C.cream : it ? C.ink : C.dim, 'left', on ? 900 : 700); if (up[q]) IP.txt('▲', a.x + lw - 10 * z, cy + 1, 13, on ? '#8CF09A' : '#2F8F3A', 'right', 900); M.hits.push({ x: a.x - 4 * z, y, w: lw, h: RH, f: () => { M.sel.pslot = q; } }); });
      const it = c.eq[sl], open = PY.slotOpen(id, sl), U = S.filter(q => up[q]); if (it) IP.item(a, rx, rw, it, null, by, 1); else { const y = IP.name(R.SLOTN[sl], rx, a.y + 48 * z, rw, open ? '空' : '未開放', 21) + 4 * z; IP.para(open ? (up[sl] ? '' : '背包裡沒有這個部位的裝備') : '夥伴 Lv ' + PY.SLOTLV[sl] + ' 開放', rx, y, rw, 13.5, C.sub); }
      const B = []; if (it) B.push(['卸下', () => { const D = d(); if (D.bag.length >= D.bagMax) return G.UI.toast('背包已滿'); D.bag.push(it); c.eq[sl] = null; dirty(); G.UI.toast('已卸下'); }, 'sub']); if (U.length > 1) B.push(['全部最強', () => { for (const q of U) PY.equip(id, q); }, 'sub']); B.push([up[sl] ? '換上最強' : it ? '已是最強' : '沒有可用的', up[sl] ? () => PY.equip(id, sl) : null, up[sl] ? 'main' : 'off']); IP.btns(rx, by, rw, B); },
    /* 屬性 */
    3(a, id, def) { const z = a.z, R = G.RPG, { rw, rx } = right(a), s = PY.stats(id), c = PY.data(id), g = {}; big(a, id, a.x, rx - 6 * z); for (const k in c.eq || {}) if (c.eq[k]) { const st = R.itemStats(c.eq[k]); for (const q of ['hp', 'atk', 'def', 'critD']) g[q] = (g[q] || 0) + (st[q] || 0); } g.crit = R.rtDR(s.rtc || 0);
      let y = IP.name(def.name, rx, a.y + 48 * z, rw, 'Lv ' + c.lv, 24); const x1 = rx + rw * .52, x2 = rx + rw * .745, x3 = rx + rw, rh = Math.min(38 * z, IP.rh() + 7 * z), f = (k, v) => (k === 'crit' || k === 'critD' ? Math.round(v * 10) / 10 + '%' : String(Math.round(v))); [['本身', x1], ['裝備', x2], ['合計', x3]].forEach(([t, x]) => IP.txt(t, x, y + 11 * z, 12, C.sub, 'right')); y += 22 * z;
      for (const k of ['hp', 'atk', 'def', 'crit', 'critD']) { const t = s[k] || 0, e = Math.min(g[k] || 0, t), cy = y + rh / 2 + 1; IP.txt(k === 'crit' ? '會心率' : R.STATN[k] || k, rx, cy, 13.5, C.sub); IP.txt(f(k, t - e), x1, cy, 13.5, C.ink, 'right'); IP.txt(e >= .05 ? '+' + f(k, e) : '—', x2, cy, 13.5, e >= .05 ? C.up : C.dim, 'right', 900); IP.txt(f(k, t), x3, cy, 14.5, C.ink, 'right', 900); IP.line(rx, y + rh - .5, rw); y += rh; } },
    /* 心事 */
    4(a, id, def) { const z = a.z, HT = G.HEART, h = HT && HT.by[id], { rw, rx, by } = right(a); big(a, id, a.x, rx - 6 * z); if (!h) { IP.para('沒有心事', rx, IP.name(def.name, rx, a.y + 48 * z, rw, '心事', 22) + 6 * z, rw, 13.5, C.sub); return; }
      const st = HT.state(id), q = h.q, SN = ['還沒到時候', '想跟你說', '進行中', '已解開'], y0 = IP.name(st >= 2 ? h.sub : h.name, rx, a.y + 48 * z, rw, SN[st], 21), hot = (st === 1 && HT.safe()) || st === 2;
      IP.scroll('inkht' + id, rx, y0, rw, (hot ? by : a.bot) - y0 - 4 * z, y => { y += 6 * z; if (st === 0) return IP.para(h.who + '好像有話放在心裡，只是還沒到開口的時候。', rx, y, rw, 13.5, C.ink); if (st === 1) { y = IP.para('「' + h.open[0] + '」', rx, y, rw, 14.5, C.ink, 0, 900) + 8 * z; return HT.safe() ? y : IP.para('回神社或城鎮再聽', rx, y, rw, 12.5, C.sub); }
        if (st === 2) { const s = G.QST.state(h.qid), sp = q.steps[s.s] || {}; if (q.desc) y = IP.para(q.desc, rx, y, rw, 13, C.ink) + 8 * z; return IP.sec('接下來', G.QST.plain(sp.text || sp.label || '繼續前進') + (sp.map && G.D.scenes[sp.map] && !String(sp.text || '').includes(G.D.scenes[sp.map].name) ? '　' + G.D.scenes[sp.map].name : ''), rx, y, rw); } if (q.desc) y = IP.para(q.desc, rx, y, rw, 12.5, C.sub) + 8 * z; y = IP.sec('效果', h.eff, rx, y, rw, C.up); const k = G.ART2 && G.ART2.keepsake && G.ART2.keepsake(id); if (!k) return y; y = IP.sec('信物', k.n, rx, y + 4 * z, rw); const im = k.im, S = 64 * z; if (im.complete && im.naturalWidth) { const s = Math.min(S / im.naturalWidth, S / im.naturalHeight); ctx.drawImage(im, rx, y + 2 * z, im.naturalWidth * s, im.naturalHeight * s); } return y + S + 6 * z; });
      if (st === 1 && HT.safe()) IP.btns(rx, by, rw, [['聽' + h.who + '說', () => { M.close(); HT.talk(id); }, 'main']]); if (st === 2) { const on = d().track === h.qid; IP.btns(rx, by, rw, [[on ? '取消追蹤' : '追蹤這件事', () => { d().track = on ? null : h.qid; dirty(); }, on ? 'sub' : 'main']]); } } };
  /* 切磋、重置 */
  const spar = id => { const c = PY.data(id), nm = PY.DEF[id].name; if (!(G.SC.def && (G.SC.def.safe || /^hub_|^T_/.test(G.SC.id)))) return G.UI.toast('在神社或城鎮才能切磋'); if (!c.prac) { c.prac = 1; dirty(); return G.UI.toast(nm + '：切磋完成，技能點 +1'); } const m = d().mats, k = Object.keys(m).find(q => m[q] >= 10); if (!k) return G.UI.toast('需要任一素材 ×10'); m[k] -= 10; c.exp += G.RPG.need(c.lv) * .5; dirty(); G.UI.toast('切磋：獲得經驗'); };
  G.PARTY.sparDo = spar;
  N['夥伴'] = { pine: () => (M.sel.ptab || 0) !== 1, enter: () => {},
    strip() { const L = ids(), HT = G.HEART, id = L[si()], j = PY.joined(id), s = PY.slots(); return { cur: si(), set: i => { M.sel.pt = i; M.sel.pnode = null; }, more: j && M.sel.ptab === 1 ? { t: '切磋・重置', f: () => IP.popup([PY.data(id).prac ? '切磋　素材 ×10' : '首次切磋　技能點 +1', '重置技能樹'], -1, i => (i ? PY.reset(id) : spar(id))) } : null, items: L.map(k => { const on = PY.joined(k); return { ring: s.includes(k) ? '#F0C05A' : null, off: !on, dot: on && ((HT && HT.mark(k)) || PY.free(k) > 0), draw: (x, y, r) => (on ? face(k, x, y, r) : IP.txt('？', x, y + 1, 15, '#A58C70', 'center', 900)) }; }) }; },
    draw(a) { const z = a.z, id = ids()[si()], def = PY.DEF[id]; if (PY.joined(id)) return T0[M.sel.ptab || 0](a, id, def); const { rw, rx } = right(a), q = G.RPG.COMP.find(t => t.id === id), y = IP.name('？？？', rx, a.y + 48 * z, rw, '未加入', 24) + 6 * z; IP.txt('？', (a.x + rx) / 2, a.y + a.h * .52, 90, 'rgba(110,74,48,.3)', 'center', 900); if (q && q.hidden) IP.sec('加入方式', q.hidden, rx, y, rw); else IP.sec('加入方式', '主線途中', rx, y, rw); } };

  /* ---------- 同行（終章後；吸血鬼獵人的主線結束後也會出現） ---------- */
  const BF = { li: 'li_changge', luo: 'luo_qianji', vm: 'ep_hunter_m', vs: 'ep_hunter_f' }; let fs1 = 0;
  N['同行'] = { draw(a) { const z = a.z, S = G.SZFOL, { lw, rx, rw, hy } = IP.cols(a), by = a.bot - IP.BH() - 4 * z; if (!S || !S.open()) { IP.txt('還沒有可以同行的人', a.x + a.w / 2, a.y + a.h * .44, 18, C.ink, 'center', 900); return; }
      const ks = Object.keys(S.WHO).filter(k => S.CAN[k]()), s = Math.min(fs1, ks.length - 1), k = ks[s], met = S.REC[k](), on = met && S.on(k), top = IP.head('同行的人', a.x, hy, lw); IP.list('inkfol', a.x, top, lw, a.bot - top - 14 * z, ks.map(q => ({ n: S.REC[q]() ? S.WHO[q].name : '？？？', dim: !S.REC[q](), tag: S.on(q) ? '同行' : '', tagc: C.red })), s, i => { fs1 = i; });
      if (met) IP.art({ b: [BF[k]] }, a.x + lw - 10 * z, G.SAFE.t + 30 * z, rx - a.x - lw + 6 * z, a.bot - G.SAFE.t - 26 * z); let y = IP.name(met ? S.WHO[k].name : '？？？', rx, a.y + 48 * z, rw, !met ? '尚未相遇' : on ? '同行中' : '等候中', 22) + 6 * z; if (!met) { IP.para(S.HINT[k], rx, y, rw, 13.5, C.sub); return; }
      y = IP.para(S.DESC[k], rx, y, rw, 13.5, C.ink) + 7 * z; if (!on) IP.row('人在', S.WHO[k].homeN, rx, y, rw, IP.rh() + 2 * z); IP.btns(rx, by, rw, [['請' + (S.WHO[k].she ? '她' : '他') + (on ? '先回去' : '同行'), () => S.setFol(k, !on), on ? 'sub' : 'main']]); } };
})();

/* ==================== 【445】圖鑑 ==================== */
(function () {
  const IP = G.INKP, M = G.MENU; if (!IP || !IP.N) return; const N = IP.N, C = IP.C, ctx = G.ctx, B = () => G.BESTIARY, X = () => G.BESTIARY.X;
  const HAS = new Set('Y171 Y172 Y173 Y174 Y175 Y176 Y177 Y178 Y179 Y180 Y181 Y182 Y183 Y184 Y185 Y186 Y187 Y188 Y189 Y190 Y191 Y192 Y193 Y194 Y195 Y196 Y197 Y198 Y199 Y200 Y201 Y202 Y203 Y204 Y205 Y206 B_hkb_kakushaku B_hkb_sagiri B_hkb_iwamori B_hkb_dragon B_gd_fenrir B_w_hel B_w_garm B_w_urd B_w_verdandi B_w_skuld B_gd_hraes B_gd_jorm B_gd_loki B_gd_oslin B_gd_sigrun B_ol_athena B_ol_chimera B_ol_medusa B_ol_minotaur B_ol_nemean_lion B_ol_polyphemus B_ol_sphinx B_ol_zeus B_sz_ab_fenrir B_sz_ab_loki B_sz_ab_surtr B_sz_av_donghuang B_sz_av_fuxi B_sz_av_haotian B_sz_av_kongtong B_sz_av_kunlun B_sz_av_lianyao B_sz_av_nuwa B_sz_av_pangu B_sz_av_shennong B_sz_av_xuanyuan B_sz_chiyou_axe B_sz_dafeng B_sz_fengxi B_sz_helian_mo B_sz_hugong B_sz_hundun B_sz_hyperion B_sz_iapetus B_sz_jiguan_chief B_sz_jiuying B_sz_kronos B_sz_kui_king B_sz_luo_duel B_sz_niumo B_sz_niumo_bull B_sz_qiongqi B_sz_satan B_sz_satan_fallen B_sz_taotie B_sz_taowu B_sz_tu_gang B_sz_xiangliu B_sz_xiushe B_sz_zaochi B_ts_chiyou B_ts_oni B_vp_dracula Y001 Y002 Y003 Y004 Y005 Y006 Y007 Y008 Y009 Y010 Y011 Y012 Y013 Y014 Y015 Y016 Y017 Y018 Y019 Y020 Y021 Y022 Y023 Y024 Y025 Y026 Y027 Y028 Y029 Y030 Y031 Y032 Y033 Y034 Y035 Y036 Y037 Y038 Y039 Y040 Y041 Y042 Y043 Y044 Y045 Y046 Y047 Y048 Y049 Y050 Y051 Y052 Y053 Y054 Y055 Y056 Y057 Y058 Y059 Y060 Y061 Y062 Y063 Y064 Y065 Y066 Y067 Y068 Y069 Y070 Y071 Y072 Y073 Y074 Y075 Y076 Y077 Y078 Y079 Y080 Y081 Y082 Y083 Y084 Y085 Y086 Y087 Y088 Y089 Y090 Y091 Y092 Y093 Y094 Y095 Y096 Y097 Y098 Y099 Y100 Y101 Y102 Y103 Y104 Y105 Y106 Y107 Y108 Y109 Y110 Y111 Y112 Y113 Y114 Y115 Y116 Y117 Y118 Y119 Y120 Y121 Y122 Y123 Y124 Y125 Y126 Y127 Y128 Y129 Y130 Y131 Y132 Y133 Y134 Y135 Y136 Y137 Y138 Y139 Y140 Y141 Y142 Y143 Y144 Y145 Y146 Y147 Y148 Y149 Y150 Y151 Y152 Y153 Y154 Y155 Y156 Y157 Y158 Y159 Y160 Y161 Y162 Y163 Y164 Y165 Y166 Y167 Y168 Y169 Y170'.split(' '));
  const st = () => M.sel.bst || (M.sel.bst = { reg: 'jp', sel: {}, an: 'idle' }), place = m => (m && G.D.scenes[m] ? G.D.scenes[m].name : '');
  /* 靜態大圖：最多留 4 張 */
  const SI = new Map(); const still = c => { const k = c.replace(':', '_'); if (!HAS.has(k)) return null; let o = SI.get(k); if (o) { SI.delete(k); SI.set(k, o); return o; } o = { im: new Image(), ok: 0 }; o.im.onload = () => { o.ok = 1; o.t = performance.now(); }; o.im.src = 'a/bst/' + k + '.webp?v=' + G.VER; SI.set(k, o); if (SI.size > 4) SI.delete(SI.keys().next().value); return o; };
  /* 縮圖／剪影：64 張以內的小畫布 */
  const TC = new Map(), AT = {}; const atlas = n => { let o = AT[n]; if (!o) { o = AT[n] = { im: new Image(), ok: 0 }; o.im.onload = () => { o.ok = 1; }; o.im.src = 'a/p/' + n + '.webp?v=' + G.VER; } return o.ok ? o.im : null; };
  const thumb = (code, sil) => { const k = code + (sil ? '#' : ''); let c = TC.get(k); if (c) { TC.delete(k); TC.set(k, c); return c; } const T = X().TI, n1 = T.i[code], n2 = X().TI2[code], im = n1 != null ? atlas('bst_thumbs') : n2 != null ? atlas('bst_thumbs2') : null, n = n1 != null ? n1 : n2; if (!im) return null; c = document.createElement('canvas'); c.width = c.height = 112; const g = c.getContext('2d'); g.drawImage(im, (n % 16) * 112, Math.floor(n / 16) * 112, 112, 112, 0, 0, 112, 112); if (sil) { g.globalCompositeOperation = 'source-in'; g.fillStyle = '#8A7258'; g.fillRect(0, 0, 112, 112); } TC.set(k, c); if (TC.size > 64) TC.delete(TC.keys().next().value); return c; };
  const pic = (code, sil, cx, cy, r) => { const c = thumb(code, sil); if (c) { ctx.imageSmoothingQuality = 'high'; ctx.drawImage(c, cx - r * .86, cy - r * .86, r * 1.72, r * 1.72); } else IP.txt(sil ? '？' : '・', cx, cy + 1, 15, '#A58C70', 'center', 900); };
  { const f0 = IP.free; const k0 = M.close; M.close = function () { const r = k0.apply(this, arguments); if (!M.open) { SI.clear(); TC.clear(); } return r; }; void f0; }

  const SM = new WeakMap(); const silOf = im => { let c = SM.get(im); if (!c) { c = document.createElement('canvas'); c.width = im.naturalWidth || im.width; c.height = im.naturalHeight || im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#5A4634'; g.fillRect(0, 0, c.width, c.height); SM.set(im, c); } return c; };
  /* 大圖：底對齊，最多放大 1.3 倍（以實際像素計） */
  function bigStill(o, cx, by, w, h, seen) { if (!o.ok) return; const im = seen ? o.im : silOf(o.im), iw = o.im.naturalWidth, ih = o.im.naturalHeight, D = G.DPR || 2, s = Math.min(w / iw, h / ih, 1.3 / D * (IP.z > 1 ? IP.z : 1) * 1.15), p = Math.min(1, (performance.now() - o.t) / 180); ctx.save(); ctx.globalAlpha *= p; ctx.save(); ctx.translate(cx, by); ctx.scale(1, .14); const R = iw * s * .46, g = ctx.createRadialGradient(0, 0, 1, 0, 0, R); g.addColorStop(0, 'rgba(30,20,12,.4)'); g.addColorStop(1, 'rgba(30,20,12,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.283); ctx.fill(); ctx.restore(); if (!seen) ctx.globalAlpha *= .5; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(im, cx - iw * s / 2, by - ih * s, iw * s, ih * s); ctx.restore(); }
  const T0 = performance.now();
  /* 動作小圖：遊戲原尺寸，不放大 */
  /* 圖集裡有好幾位的，只取這一位的動作 */
  function action(e, cx, by, mw, mh) { const q = e.kind === 'b' && (IP.boss(e.id, e.n).m || [])[0], u = IP.sub(X().unitOf(e, true), q && q.p); if (!u) { IP.txt('載入中…', cx, by - 30 * IP.z, 12, C.sub, 'center'); return; } const a0 = B().actOf(u, e, 'idle'), a1 = B().actOf(u, e, 'atk'), b = X().ubox(u, e), D = G.DPR || 2, bw = 2 * Math.max(b.l, b.r), bh = b.up + b.dn, s = Math.min(1.25 / D, mw / bw, mh / bh), t = performance.now() - T0, ph = a1 && Math.floor(t / 1900) % 2, w = bw * s, h = bh * s;
    if (e.code === 'B:orochi') { X().drawOrochi(u, cx - mw / 2, by - mh, mw, mh, false); return; } X().drawUnit(u, ph ? a1 : a0, cx - w / 2, by - h, w, h, t % 1900, false, b, e, true); }

  const REGN = [['jp', '日本'], ['cn', '神州大陸'], ['eu', '南蠻'], ['boss', '頭目'], ['ppl', '人物']];
  const people = () => { const P = B().PL, c = st().pc || '全部'; return Object.keys(P).filter(k => c === '全部' || P[k].c === c); };
  const entries = () => (st().reg === 'ppl' ? people() : B().lists()[st().reg]), codeOf = e => (typeof e === 'string' ? e : e.code), seenOf = e => (typeof e === 'string' ? B().pd()[e] != null : X().seenE(e));
  const curI = L => { const s = st(), v = s.reg === 'ppl' ? s.sel.ppl : s.sel[s.reg], i = L.findIndex(e => codeOf(e) === v); return i < 0 ? 0 : i; }, pickI = i => { const s = st(), L = entries(); if (L[i]) s.sel[s.reg] = codeOf(L[i]); };
  const nClaim = () => X().REG.reduce((a, r) => a + X().claimable(r[0]), 0) + (X().allSeen() >= X().allN() && !X().cl()['t:bst_all'] ? 1 : 0);
  const pthumb = (id, on, cx, cy, r) => { const P = B().PL[id], im = P.c === '隱藏' && !on ? null : on ? X().thumb(id) : null; if (im) { ctx.imageSmoothingQuality = 'high'; ctx.drawImage(im, cx - r * 1.15, cy - r * 1.02, r * 2.3, r * 2.3); } else IP.txt(on ? P.n[0] : '？', cx, cy + 1, 15, on ? C.cream : '#A58C70', 'center', 900); };

  N['妖怪圖鑑'] = {
    pine: () => !st().rw && !st().grid,
    tabs: () => REGN.map(([k, n]) => ({ t: n, on: !st().rw && st().reg === k, f: () => { const s = st(); s.reg = k; s.rw = 0; } })),
    link: () => { const n = nClaim(); return { t: '收集獎勵' + (n ? ' ' + n : ''), f: () => { st().rw = st().rw ? 0 : 1; } }; },
    back: () => { const s = st(); if (s.rw) { s.rw = 0; return true; } if (s.grid) { s.grid = 0; return true; } return false; },
    strip: () => { const s = st(); if (s.rw || s.grid) return null; const L = entries(); if (!L.length) return null; return { cur: curI(L), set: pickI, more: { t: '名錄', f: () => { s.grid = 1; } }, items: L.map(e => { const on = seenOf(e); return { off: false, draw: (x, y, r) => (typeof e === 'string' ? pthumb(e, on, x, y, r) : pic(e.code, !on, x, y, r)) }; }) }; },
    foot: () => { const s = st(); if (s.rw || !s.grid) return []; const L = entries(), n = L.filter(seenOf).length, F = [{ t: '收錄', v: n + '／' + L.length }]; if (s.reg === 'ppl') { const c = ['全部'].concat(X().PCAT.map(q => q[0])); F.unshift({ t: '類別', v: s.pc || '全部', f: () => IP.popup(c, c.indexOf(s.pc || '全部'), i => { s.pc = c[i]; M.scroll.inkbg = 0; }) }); } return F; },
    draw(a) { const s = st(); if (s.rw) return reward(a); if (s.grid) return grid(a); return s.reg === 'ppl' ? person(a) : beast(a); } };

  function grid(a) { const z = a.z, L = entries(), hy = Math.max(a.y + 14 * z, a.brush(a.x + 14 * z) - 2), s = st(), top = IP.head(REGN.find(q => q[0] === s.reg)[1] + '名錄', a.x, hy, a.w), cols = Math.max(4, Math.min(8, Math.floor(a.w / (92 * z)))); if (!L.length) return;
    IP.grid('inkbg', a.x, top, a.w, a.bot - top - 6 * z, L.map(e => { const on = seenOf(e), p = typeof e === 'string', k = p ? 0 : X().killE(e); return { n: on ? (p ? B().PL[e].n : e.n) : '？？？', dim: !on, ring: k >= X().KB ? '#F0C05A' : null, draw: (x, y, q) => { ctx.save(); ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(x + q / 2, y + q / 2, q * .66, 0, 6.283); ctx.clip(); if (p) pthumb(e, on, x + q / 2, y + q / 2, q * .66); else pic(e.code, !on, x + q / 2, y + q / 2, q * .62); ctx.restore(); } }; }), curI(L), i => { pickI(i); s.grid = 0; }, { cols, rows: 2 }); }

  function beast(a) { const z = a.z, L = entries(), i = curI(L), e = L[i], s = st(), seen = X().seenE(e), kn = X().killE(e), lo = B().LORE[e.code], rw = Math.max(224 * z, Math.min(296 * z, a.w * .42)), rx = a.x + a.w - rw, KB = X().KB, mw = rx - a.x - 10 * z, o = still(e.code), act = s.act && seen && !e.na;
    const cx = a.x + mw * (act ? .6 : .5), ww = mw * (act ? .8 : .98), hh = a.bot - G.SAFE.t - 34 * z, bo = e.kind === 'b' ? IP.boss(e.id, e.n) : null, up = mw < hh * .9 && (o || (bo && bo.m && !bo.m[0].b)) ? 44 * z : 0;   /* 平板直欄窄：全身圖抬高，腳不被「動作」鈕蓋住 */
    if (o) bigStill(o, cx, a.bot + 2 * z - up, ww, hh - up, seen); else if (bo && seen) IP.art(bo, a.x, G.SAFE.t + 30 * z, mw, a.bot - G.SAFE.t - 26 * z - up, 1); else IP.txt('？', cx, a.y + a.h * .52, 90, 'rgba(110,74,48,.3)', 'center', 900);
    /* 左下圓鈕：平常是「動作」，點開變大、用遊戲原尺寸播動作 */
    if (seen && !e.na) { const r = (act ? 46 : 21) * z, x = a.x + r + 4 * z, y = a.bot - r - 6 * z; if (!act) { IP.disc(x, y, r, false); IP.txt('動作', x, y + 1, 12 / Math.max(1, G.FS0() * .92), C.gold, 'center', 900); } else { ctx.save(); ctx.fillStyle = 'rgba(255,246,230,.82)'; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill(); ctx.strokeStyle = 'rgba(160,46,30,.75)'; ctx.lineWidth = 1.6; ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, r - 1, 0, 6.283); ctx.clip(); action(e, x, y + r * .7, r * 1.7, r * 1.45); ctx.restore(); } M.hits.push({ x: x - r - 4 * z, y: y - r - 4 * z, w: r * 2 + 8 * z, h: r * 2 + 8 * z, f: () => { s.act = act ? 0 : 1; } }); }
    const y0 = IP.name(seen ? e.n : '？？？', rx, a.y + 48 * z, rw, e.kind === 'y' ? e.code : '頭目', 24), bot = a.bot - 2 * z; IP.scroll('inkbs' + e.code, rx, y0, rw, bot - y0 - 4 * z, y => { const rh = IP.rh(), d = e.d; if (seen && e.sub) y = IP.row(e.sub, undefined, rx, y, rw, rh); if (seen && lo && lo.r) y = IP.row('讀音', lo.r, rx, y, rw, rh); if (e.kind === 'y' && seen) y = IP.row([X().ROLE[d.role] || d.role, X().SZ[d.sz] || d.sz].join('・'), d.hab.map(q => q + '地').join('、'), rx, y, rw, rh); y = IP.row('討伐', kn ? (e.kind === 'b' ? kn + ' 次' : kn < KB ? kn + '／' + KB : kn + ' 隻') : '—', rx, y, rw, rh, kn ? C.red : C.dim); y = IP.row('初遇', seen ? place(X().firstE(e)) || '—' : '尚未遇見', rx, y, rw, rh, seen ? C.ink : C.dim) + 6 * z;
      if (!seen) return e.kind === 'y' ? IP.sec('常出沒的地方', d.hab.map(q => q + '地').join('、'), rx, y, rw, C.sub) : IP.para('還沒有遇見這個頭目。', rx, y, rw, 13, C.sub); if (lo) { y = IP.sec('傳說', lo.t.join('\n'), rx, y, rw, C.ink, 12.5); y = IP.sec('出處', lo.src, rx, y, rw, C.sub, 12); if (lo.g) y = IP.sec('特徵', lo.g, rx, y, rw, C.ink, 12.5); }
      if (e.kind === 'y') { const W = [...new Set((G.YK.where(e.ids[0]) || []).map(place).filter(Boolean))]; if (W.length) y = IP.sec('出沒地圖', W.join('、'), rx, y, rw, C.ink, 12); y = IP.sec('討伐加成', kn >= KB ? '已達成：對' + e.n + '的傷害 +5%' : '打倒 ' + KB + ' 隻後，對' + e.n + '的傷害 +5%', rx, y, rw, kn >= KB ? C.up : C.sub, 12); } return y; }); }

  function person(a) { const z = a.z, L = entries(), i = curI(L), id = L[i], q = B().PL[id], p = B().pd(), seen = p[id] != null, hid = q.c === '隱藏' && !seen, rw = Math.max(224 * z, Math.min(296 * z, a.w * .42)), rx = a.x + a.w - rw, mw = rx - a.x - 6 * z; if (!seen) IP.txt('？', a.x + mw / 2, a.y + a.h * .52, 90, 'rgba(110,74,48,.3)', 'center', 900); else if (id === 'soma') IP.hero(a.x + mw * .48, a.bot + 4 * z, 262 * z, mw, 1, 'samurai', 'katana'); else IP.art({ b: [id] }, a.x, G.SAFE.t + 26 * z, mw, a.bot - G.SAFE.t - 22 * z);
    const y0 = IP.name(seen ? q.n : '？？？', rx, a.y + 48 * z, rw, q.c, 24); IP.scroll('inkbp' + id, rx, y0, rw, a.bot - y0 - 6 * z, y => { y = IP.row('初遇', seen ? place(p[id]) || '—' : '尚未相遇', rx, y, rw, IP.rh() + z, seen ? C.ink : C.dim) + 6 * z; if (hid) return IP.para('傳說中的人物。有人說，要走完很長很長的路，才見得到這個人。', rx, y, rw, 13, C.sub); if (!seen) return IP.para('還沒有見過這個人。', rx, y, rw, 13, C.sub);
      for (const t of q.t) { IP.dia(rx + 5 * z, y + 10 * z * Math.max(1, G.FS0()), 3 * z, C.gold); y = IP.para(t, rx + 14 * z, y, rw - 14 * z, 13, C.ink) + 4 * z; } if (q.x && (q.xq ? G.QST && G.QST.isDone(q.xq) : G.SAVE.data.flags.boss_W_R12_06)) y = IP.sec('後記', q.x.join('\n'), rx, y + 3 * z, rw, C.ink, 12.5); if (q.src) y = IP.sec('原型', q.src, rx, y + 3 * z, rw, C.sub, 12); return y; }); }

  /* 收集獎勵 */
  function reward(a) { const Q = X(), z = a.z, hy = Math.max(a.y + 14 * z, a.brush(a.x + 14 * z) - 2), top = IP.head('收集獎勵', a.x, hy, a.w), all = Q.allN(), sn = Math.min(all, Q.allSeen()), got = !!Q.cl()['t:bst_all'], K = Math.max(1, G.FS0()), RH = Math.max(68 * z, 58 * G.FS()); Q.claimAll();
    IP.scroll('inkrw', a.x, top, a.w, a.bot - top - 8 * z, y0 => { let y = y0; const lw = 92 * z * Math.min(1.12, K), cw = (a.w - lw - 6 * z) / 4;
      for (const [reg, nm] of Q.REG) { const n = Q.seenIn(reg), t = B().lists()[reg].length; IP.fit(nm, a.x + 6 * z, y + RH * .34, lw - 12 * z, 15, C.ink, 'left', 900); IP.txt(n + '／' + t, a.x + 6 * z, y + RH * .72, 12, C.sub);
        Q.RW[reg].forEach(([need, r], i) => { const x = a.x + lw + i * cw, done = !!Q.cl()[reg + ':' + need], ok = n >= need && !done; if (ok) IP.brush('red', x - 6 * z, y + 3 * z, cw + 4 * z, RH - 7 * z, 18 * z, ''); IP.txt(need + ' 種', x + 9 * z, y + RH * .25, 12, ok ? C.cream : done ? C.dim : C.ink, 'left', 900); IP.txt(done ? '已領' : ok ? '領取' : '', x + cw - 11 * z, y + RH * .25, 10.5, ok ? '#FFDFA8' : C.dim, 'right', 900); const L = r.length > 1 ? r.map(q => Q.rwTxt([q])) : [Q.rwTxt(r)]; L.forEach((t, k) => IP.fit(t, x + 9 * z, y + RH * (L.length > 1 ? .5 + k * .24 : .6), cw - 22 * z, 12, ok ? C.cream : done ? C.dim : C.sub, 'left', 700, 8)); if (ok) M.ui.hit(x, y, cw - 2 * z, RH, () => Q.claim(reg, need)); });
        IP.line(a.x + 2 * z, y + RH - .5, a.w - 6 * z); y += RH; }
      IP.fit('全部收錄 ' + sn + '／' + all, a.x + 6 * z, y + RH * .34, a.w * .5, 15, got ? C.dim : C.ink, 'left', 900); IP.fit('稱號「妖怪博士」　生命 +5%、會心率 +2%', a.x + 6 * z, y + RH * .72, a.w - 90 * z, 12, C.sub); IP.txt(got ? '已獲得' : '未達成', a.x + a.w - 12 * z, y + RH * .5, 13, got ? C.up : C.dim, 'right', 900); return y + RH; }); }
})();

/* ==================== 【446】勾玉 ==================== */
(function () {
  const IP = G.INKP, M = G.MENU; if (!IP || !IP.N || !G.MAGA || !G.MAGA.X) return; const N = IP.N, C = IP.C, ctx = G.ctx, Q = G.MAGA, X = Q.X, R = G.RPG, PY = G.PARTY, S = X.S, K = Q.K, GRP = Q.GRP, dirty = G.FN.dirty, qc = g => G.UIV2.inv(R.QUAL[g.q].c);
  const gem = (g, cx, cy, s, a) => { ctx.save(); if (a !== undefined) ctx.globalAlpha *= a; if (!(G.ICO && G.ICO.drawC(G.ICO.gem(g.k), cx, cy, s))) X.mag(cx, cy, s * .4, K[g.k][2], K[g.k][0] === 'h'); ctx.restore(); };
  const cols = a => { const rw = Math.max(224 * a.z, Math.min(296 * a.z, a.w * .42)); return { rw, rx: a.x + a.w - rw, lw: a.w - rw - 14 * a.z, by: a.bot - IP.BH() - 4 * a.z, hy: Math.max(a.y + 14 * a.z, a.brush(a.x + 14 * a.z) - 2) }; };
  const FT = () => { const O = M.OPTS['勾玉']; if (!O) return null; const L = O.list().map(q => q[0]), i = O.get(); return { t: '功能', v: L[i], f: () => IP.popup(L, i, j => { O.set(j); S().pk = 0; }) }; };
  const fOpt = () => ['all'].concat(X.FAC).map(k => [k, k === 'all' ? '全部' : GRP[k].n]), eOpt = () => ['all'].concat(X.ELS, ['none']).map(k => [k, k === 'all' ? '全部' : k === 'none' ? '無屬性' : K[k][1]]);

  /* 勾玉說明；cmp＝要被換掉的那顆 */
  function body(g, x, y, w, cmp, hero) { const z = IP.z, rh = IP.rh(), AG = Q.AG(); y = IP.row(X.TN[g.t] + '階・' + R.QUAL[g.q].n, '品相 ' + g.f + '%' + (g.lv ? '　淬鍊 +' + g.lv : ''), x, y, w, rh) + 4 * z; y = IP.para(Q.gMain(g), x, y, w, 13.5, C.ink, 0, 900) + 4 * z;
    if (cmp) { const a = Q.gStats(g), b = Q.gStats(cmp), ks = [...new Set(Object.keys(a).concat(Object.keys(b)))].filter(k => Math.abs((a[k] || 0) - (b[k] || 0)) >= .05); if (ks.length) { y = IP.sec('跟現在這顆比', '', x, y, w); for (const k of ks) { const v = (a[k] || 0) - (b[k] || 0); y = IP.row(X.SN[k], (v > 0 ? '▲' : '▼') + X.fmt(Math.abs(v)) + X.unit(k), x + 14 * z, y, w - 14 * z, rh, v > 0 ? C.up : C.red); } y += 4 * z; } }
    if ((g.a || []).length) { y = IP.sec('詞綴', '', x, y, w); for (const q of g.a) y = IP.row(X.SN[q[0]], '+' + X.fmt(X.affV(g, q)) + X.unit(q[0]), x + 14 * z, y, w - 14 * z, rh, X.SPK.includes(q[0]) ? C.red : C.ink); y += 4 * z; } if (g.m) y = IP.sec('玉銘', X.insTxt(X.INSB[g.m], g.t).replace(/^玉銘・/, ''), x, y, w, C.up);
    const gk = X.GOF[g.k]; if (hero !== false && gk) { const n = (AG.gc || {})[gk] || 0; y = IP.sec('共鳴', GRP[gk].n + '系，身上 ' + n + ' 顆' + (g.el ? '；' + K[g.el][1] + '屬性，身上 ' + ((AG.gc || {})[g.el] || 0) + ' 顆' : '') + '。2／4／6 顆各有效果。', x, y, w, C.sub, 12); } if (K[g.k][0] === 'h') y = IP.para('秘法：每件裝備限 1 顆，同名只算最高。', x, y, w, 12, C.sub); return y; }

  /* ---------- 鑲嵌 ---------- */
  function mount(a) { const z = a.z, s = S(), m = Q.data(), TG = X.mtTargets(), { lw: L0, by, hy } = cols(a); if (!TG.length) { IP.txt('還沒有裝備', a.x + a.w / 2, a.y + a.h / 2, 15, C.sub, 'center'); return; } if (!(s.mt < TG.length)) s.mt = 0; const tg = TG[s.mt], SK = X.mtSocks(tg), hero = tg.k === 'eq'; if (!(s.ms < SK.length) || SK[s.ms].st !== 'open') s.ms = Math.max(0, SK.findIndex(q => q.st === 'open')); const cur = SK[s.ms] && SK[s.ms].st === 'open' ? SK[s.ms].g : null, loc = hero ? { w: 'eq', it: tg.it, i: s.ms } : { w: 'pt', id: tg.id, i: s.ms }, nm = o => (o.k === 'eq' ? R.name(o.it) : PY.DEF[o.id].name);
    if (s.pk) return picker(a, tg, SK, cur, hero);
    const lw = Math.min(L0, 230 * z), x = a.x + lw + 18 * z, w = a.x + a.w - x, top = IP.head('裝備與夥伴', a.x, hy, lw); IP.list('inkmt', a.x, top, lw, a.bot - top - 14 * z, TG.map(o => { const k = X.mtSocks(o).filter(q => q.st === 'open'), f = k.filter(q => q.g).length; return { n: nm(o), tag: f + '／' + k.length, tagc: f < k.length ? C.red : C.sub, ring: o.k === 'eq' ? R.QUAL[o.it.q].c : null, icon: (x0, y0, q) => { if (o.k === 'eq') G.drawIcon && G.drawIcon(R.icon ? R.icon(o.it) : 'slot_weapon', x0, y0, q); else { const im = G.IMG[PY.DEF[o.id].face]; ctx.save(); ctx.beginPath(); ctx.arc(x0 + q / 2, y0 + q / 2, q * .6, 0, 6.283); ctx.clip(); if (im) ctx.drawImage(im, x0 - q * .1, y0 - q * .1, q * 1.2, q * 1.2); else IP.txt(PY.DEF[o.id].name[0], x0 + q / 2, y0 + q / 2 + 1, 12, C.cream, 'center', 900); ctx.restore(); } } }; }), s.mt, i => { s.mt = i; s.ms = 0; s.mpg = null; });
    let y = IP.name(nm(tg), x, a.y + 48 * z, w, hero ? '主角' : '夥伴', 21) + 6 * z; const n = SK.length, cw = Math.min(62 * z, w / Math.max(4, n)), r = cw * .4; SK.forEach((q, i) => { const cx = x + (i + .5) * cw, cy = y + r + 2 * z, on = i === s.ms && q.st === 'open'; ctx.save(); if (q.st !== 'open') ctx.globalAlpha *= .5; IP.disc(cx, cy, r, on, q.g ? R.QUAL[q.g.q].c : null); if (q.g) gem(q.g, cx, cy, r * 1.55); else IP.txt(q.st === 'open' ? '空' : q.st === 'drill' ? '開孔' : q.st === 'awl' ? '錐' : 'Lv' + q.lv, cx, cy + 1, q.st === 'open' ? 13 : 10.5, '#D8C49A', 'center', 900); ctx.restore();
      M.hits.push({ x: cx - cw / 2, y: cy - r - 3 * z, w: cw, h: r * 2 + 6 * z, f: () => { if (q.st === 'open') { s.ms = i; s.mpg = null; } else if (q.st === 'drill') G.FORGE.drill(tg.it); else if (q.st === 'awl') { if (m.it.awl > 0) X.useAwl(tg.it); else G.UI.toast('要有穿玉錐才能多開一孔'); } else G.UI.toast('夥伴 Lv' + q.lv + ' 開放'); } }); }); y += r * 2 + 10 * z; IP.line(x, y, w); y += 4 * z;
    if (cur) { IP.fit(Q.gName(cur), x, y + 13 * z, w, 16, qc(cur), 'left', 900); y += 25 * z; IP.scroll('inkmg' + s.mt + '_' + s.ms, x, y, w, by - y - 4 * z, t => body(cur, x, t, w, null, hero)); } else IP.para(SK.some(q => q.st === 'open') ? '空孔' : '還沒有開孔', x, y + 6 * z, w, 13.5, C.sub);
    const open = SK[s.ms] && SK[s.ms].st === 'open', B = []; if (cur) B.push(['卸下　' + X.unCost(cur) + ' 錢', () => Q.sockOut(loc), 'sub']); B.push([cur ? '換一顆' : '挑勾玉', open ? () => { s.pk = 1; s.mpg = null; M.scroll.inkpk = 0; } : null, open ? 'main' : 'off']); const bw = Math.min(w, B.length > 1 ? 330 * z : w); IP.btns(x + (w - bw) / 2, by, bw, B); }
  /* 挑勾玉 */
  function picker(a, tg, SK, cur, hero) { const z = a.z, s = S(), m = Q.data(), { lw, rx, rw, by, hy } = cols(a), f = s.mf || 'all', e = s.me || 'all', L = X.sorted(m.inv.filter(g => (hero || X.PALLOW.includes(g.k)) && (f === 'all' || X.facG(g) === f) && (e === 'all' || (e === 'none' ? !g.el : g.el === e))), 0), top = IP.head('挑勾玉　第 ' + (s.ms + 1) + ' 孔', a.x, hy, lw, '玉匣 ' + m.inv.length + '／' + X.CAP); if (!L.length) { IP.para(m.inv.length ? '沒有符合的勾玉。' : '玉匣是空的', a.x + 8 * z, top + 8 * z, lw - 16 * z, 14, C.sub); return; }
    const i = Math.max(0, L.indexOf(s.mpg)), g = s.mpg = L[i]; gemGrid('inkpk', a, top, lw, L, i, j => { s.mpg = L[j]; }); const y0 = IP.name(Q.gName(g), rx, a.y + 48 * z, rw, X.TN[g.t] + '階', 18, qc(g)), gc = Q.AG().gc || {}, dl = {}; if (hero) { const add = (q, v) => { if (!q) return; const k = X.facG(q); if (k) dl[k] = (dl[k] || 0) + v; if (q.el) dl[q.el] = (dl[q.el] || 0) + v; }; add(cur, -1); add(g, 1); }
    IP.scroll('inkpkd' + (g.u || i), rx, y0, rw, by - y0 - 4 * z, y => { for (const k in dl) if (dl[k]) { const n = gc[k] || 0; y = IP.row(GRP[k].n + (GRP[k].el ? '屬性' : '系') + '共鳴', n + ' → ' + (n + dl[k]) + ' 顆', rx, y, rw, IP.rh(), dl[k] > 0 ? C.up : C.red); } return body(g, rx, y, rw, cur, false); });
    const why = hero && X.canItem(tg.it, s.ms, g); IP.btns(rx, by, rw, [[why ? why : cur ? '換上（' + X.unCost(cur) + ' 錢）' : '鑲入', why ? null : () => { const ok = hero ? Q.sockIn(tg.it, s.ms, g) : Q.pIn(tg.id, s.ms, g); if (ok) { s.mpg = null; s.pk = 0; const j = X.mtSocks(tg).findIndex(q => q.st === 'open' && !q.g); if (j >= 0) s.ms = j; } }, why ? 'off' : 'main']]); }
  function gemGrid(key, a, top, lw, L, cur, set) { IP.grid(key, a.x, top, lw, a.bot - top - 8 * a.z, L.map(g => ({ n: Q.gName(g).replace(/〔.*$/, '').replace(/^[^・]*・(?=.+(之勾玉|秘玉)$)/, ''), ring: R.QUAL[g.q].c, lk: g.lk, draw: (x, y, s) => { gem(g, x + s / 2, y + s / 2, s); IP.txt(X.TN[g.t], x + s * .94, y + s * .06, 11, C.gold, 'center', 900); if (g.el) X.elIco(g.el, x + s * .04, y + s * .08, 15 * a.z); } })), cur, set, { cols: Math.max(3, Math.min(5, Math.floor(lw / (84 * a.z)))), rows: 2 }); }

  /* ---------- 玉匣 ---------- */
  function box(a) { const z = a.z, s = S(), m = Q.data(), { lw, rx, rw, by, hy } = cols(a), L = X.sorted(X.filt(m.inv, s.f), s.so), top = IP.head('玉匣', a.x, hy, lw, m.inv.length + '／' + X.CAP); if (!L.length) { IP.para(m.inv.length ? '這個分類沒有勾玉。' : '玉匣是空的', a.x + 8 * z, top + 8 * z, lw - 16 * z, 14, C.sub); return; }
    const i = Math.max(0, L.indexOf(s.sel)), g = L[i]; gemGrid('inkmb', a, top, lw, L, i, j => { s.sel = L[j]; s.cfS = null; }); const y0 = IP.name(Q.gName(g), rx, a.y + 48 * z, rw, X.TN[g.t] + '階', 18, qc(g)); IP.scroll('inkmbd' + (g.u || i), rx, y0, rw, by - y0 - 4 * z, y => body(g, rx, y, rw)); const n = X.dustOf(g), arm = s.cfS === g && G.t - (s.cfT || 0) < 180;
    IP.btns(rx, by, rw, [[g.lk ? '解鎖' : '鎖定', () => { g.lk = !g.lk; s.cfS = null; dirty(); }], [arm ? '確定分解' : '分解　+' + n, () => { if (g.lk) return G.UI.toast('鎖定中，先解除鎖定'); if (!arm) { s.cfS = g; s.cfT = G.t; if (g.m || K[g.k][0] === 'h') G.UI.toast(g.m ? '這顆有玉銘，再按一次才分解' : '這顆是秘法，再按一次才分解'); return; } X.take(g); m.dust += n; s.cfS = null; s.sel = null; dirty(); G.UI.toast('已分解 ' + Q.gName(g) + '：玉屑 +' + n); }, g.lk ? 'off' : arm ? 'main' : 'sub']]); }

  /* ---------- 共鳴 ---------- */
  function reso(a) { const z = a.z, s = S(), m = Q.data(), AG = Q.AG(), fL = X.fateL('resonance'), spk = GRP[m.spec] ? m.spec : X.GOF[m.spec], ks = Object.keys(GRP), hi = Object.keys(AG.hi || {}), { lw, rx, rw, hy } = IP.cols(a), by = a.bot - IP.BH() - 4 * z, i = Math.min(s.rs || 0, ks.length), top = IP.head('共鳴派系', a.x, hy, lw); IP.list('inkrs', a.x, top, lw, a.bot - top - 14 * z, ks.map(k => ({ n: GRP[k].n + (GRP[k].el ? '屬性' : '') + (spk === k ? '★' : ''), tag: ((AG.gc || {})[k] || 0) + ' 顆', dim: !((AG.gc || {})[k] || 0) })).concat([{ n: '秘法', tag: hi.length + ' 種', dim: !hi.length }]), i, j => { s.rs = j; });
    const x = Math.max(a.x + lw + 18 * z, a.x + a.w - 380 * z), w = a.x + a.w - x; void rx; void rw; if (i === ks.length) { const y0 = IP.name('秘法', x, a.y + 48 * z, w, hi.length + ' 種', 22); if (!hi.length) { IP.para('身上沒有秘法勾玉', x, y0 + 6 * z, w, 13.5, C.sub); return; } IP.scroll('inkrsh', x, y0, w, a.bot - y0 - 6 * z, y => { for (const k of hi) y = IP.sec(K[k][1], Q.HI[k][2](X.fmt(AG.hi[k])), x, y + 3 * z, w); return y; }); return; }
    const k = ks[i], P = GRP[k], n = (AG.gc || {})[k] || 0, sp = spk === k, mul = sp ? 1 + .03 * fL : 1, can = fL > 0, y0 = IP.name(P.n + (P.el ? '屬性' : '系'), x, a.y + 48 * z, w, '身上 ' + n + ' 顆', 23); IP.scroll('inkrsd' + k, x, y0, w, (can ? by : a.bot) - y0 - 5 * z, y => { P.fx.forEach((o, j) => { const v = (j + 1) * 2, on = n >= v; y = IP.sec(v + ' 顆' + (on ? '（生效中）' : ''), X.fxTxt(o, mul, P.n), x, y + 3 * z, w, on ? C.up : C.dim); }); y = IP.sec('算進這一系的勾玉', P.ks.concat(P.hk).map(q => K[q][1]).join('、'), x, y + 3 * z, w, C.sub, 12.5); return y; });
    if (can) IP.btns(x, by, w, [[sp ? '專精中' : '設為專精（+' + 3 * fL + '%）', sp ? null : () => { m.spec = k; R.recalc(); dirty(); }, sp ? 'off' : 'main']]); }

  /* ---------- 玉銘 ---------- */
  function ins(a) { const z = a.z, s = S(), m = Q.data(), AG = Q.AG(), own = {}, see = g => { if (g && g.m) own[g.m] = Math.max(own[g.m] || 0, g.t); }; m.inv.forEach(see); Q.heroItems().forEach(it => (it.sock || []).forEach(see)); const L = Q.INS, i = Math.min(s.ii || 0, L.length - 1), q = L[i], on = AG.ins[q[0]], o = own[q[0]], { lw, hy } = IP.cols(a), top = IP.head('玉銘', a.x, hy, lw, Object.keys(own).length + '／' + L.length); IP.list('inkins', a.x, top, lw, a.bot - top - 14 * z, L.map(t => ({ n: t[2], tag: AG.ins[t[0]] ? '生效' : own[t[0]] ? '持有' : '', tagc: AG.ins[t[0]] ? C.up : C.sub, dim: !own[t[0]] })), i, j => { s.ii = j; });
    const x = Math.max(a.x + lw + 18 * z, a.x + a.w - 380 * z), w = a.x + a.w - x; let y = IP.name('玉銘・' + q[2], x, a.y + 48 * z, w, on ? '生效中' : o ? '持有' : '未取得', 21); y = IP.row('來自', q[1], x, y, w, IP.rh() + 3 * z); y = IP.row(X.SN[q[3]], '+' + X.fmt(q[4] + q[5] * (on || o || 1)) + X.unit(q[3]) + (on || o ? '（' + X.TN[on || o] + '階）' : ' 起'), x, y, w, IP.rh() + 3 * z, on ? C.up : C.ink) + 7 * z; }

  IP.maga = { gem, body, picker, gemGrid, cols, fOpt, eOpt };   /* 工坊、研究頁（449）共用 */
  N['勾玉'] = { pine: () => false, enter: () => { S().pk = 0; }, back: () => { const s = S(); if (s.pk) { s.pk = 0; s.mpg = null; return true; } return false; },
    foot: () => { if (!Q.data().on) return []; const s = S(), t = s.tab || 0, F = []; if (t === 0 && s.pk) { const f = fOpt(), e = eOpt(), fi = Math.max(0, f.findIndex(q => q[0] === (s.mf || 'all'))), ei = Math.max(0, e.findIndex(q => q[0] === (s.me || 'all'))); return [{ t: '派系', v: f[fi][1], f: () => IP.popup(f.map(q => q[1]), fi, i => { s.mf = f[i][0]; s.mpg = null; M.scroll.inkpk = 0; }) }, { t: '屬性', v: e[ei][1], f: () => IP.popup(e.map(q => q[1]), ei, i => { s.me = e[i][0]; s.mpg = null; M.scroll.inkpk = 0; }) }]; }
      F.push(FT()); if (t === 1) F.push({ t: '篩選', v: X.FL[s.f], f: () => IP.popup(X.FL, s.f, i => { s.f = i; M.scroll.inkmb = 0; }) }, { t: '排序', v: X.SO[s.so], f: () => IP.popup(X.SO, s.so, i => { s.so = i; }) }); else F.push({ t: '玉屑', v: String(Q.data().dust || 0) }); if (t === 0) F.push({ t: '穿玉錐', v: String(Q.data().it.awl || 0) }); return F; },
    draw(a) { const z = a.z, m = Q.data(); if (!m.on) { IP.sumi('p_magatama', a.x + a.w * .5, a.y + a.h * .42, 150 * z, .55); IP.txt('還沒有開啟', a.x + a.w * .5, a.y + a.h * .78, 18, C.ink, 'center', 900); return; } const s = S(); s.ro = 0; [mount, box, reso, ins][s.tab || 0](a); } };
})();

/* ==================== 【450】里歐的技能與按鍵 ==================== */
(function () {
  const IP = G.INKP, M = G.MENU, LN = G.LEON; if (!IP || !IP.pad || !LN || !LN.X) return; const C = IP.C, X = LN.X, K = () => Math.max(1, G.FS0()), W = () => G.WPN, dirty = G.FN.dirty;
  const KD = { atk: ['斬', '普攻'], c1: ['招一', '招式鍵一'], c2: ['招二', '招式鍵二'], c3: ['招三', '招式鍵三'], m1: ['身一', '身法一'], m2: ['身二', '身法二'], skA: ['技A', '技能 A（晶術）'], skB: ['技B', '技能 B（晶術）'], ult: ['奧', '秘奧義'] };
  const st = { cat: 0, sel: null, key: 'c1', seg: 0 }, TC = ['招一', '招二', '招三', '技A', '技B', '奧'], load = c => { LN.LD('lv_' + c).catch(() => {}); if (c === 'majinken_souga') LN.LD('lv_majinken').catch(() => {}); };
  const wait = a => { LN.boot(); if (LN.META) return false; IP.txt('載入中…', a.x + a.w / 2, a.y + a.h / 2, 15, C.sub, 'center'); return true; }, ic = c => (x, y, s) => X.drawIc(c, x, y, s, 1);
  function skill(a) { if (wait(a)) return; const z = a.z, d = LN.SAV(), MT = LN.META, cat = X.CATS[st.cat], L = Object.keys(MT).filter(c => X.typ(c) === cat).sort((p, q) => MT[p][0] - MT[q][0]); if (!L.includes(st.sel)) st.sel = L[0]; const c = st.sel, m = MT[c], lv = d.sk[c] || 0, lock = d.lv < m[3], { lw, rx, rw, hy } = IP.cols(a), by = a.bot - IP.BH() - 4 * z, mw = rx - a.x - lw;
    const top = IP.head(cat, a.x, hy, lw, '點數 ' + d.pt); IP.list('inklv' + st.cat, a.x, top, lw, a.bot - top - 14 * z, L.map(k => { const kk = X.keyOf(k), l = d.sk[k] || 0, lk = d.lv < MT[k][3]; return { n: MT[k][1], icon: ic(k), dim: lk, tag: kk >= 0 ? TC[kk] : lk ? 'Lv ' + MT[k][3] : l ? 'Lv ' + l : '可學', tagc: kk >= 0 ? C.red : C.sub }; }), L.indexOf(c), i => { st.sel = L[i]; });
    if (mw > 90 * z) IP.medal(a.x + lw + mw / 2, a.y + a.h * .5, Math.min(48 * z, mw * .36), ic(c)); const y0 = IP.name(m[1], rx, a.y + 48 * z, rw, m[2], 21); IP.scroll('inklvd' + c, rx, y0, rw, by - y0 - 4 * z, y => { const rh = IP.rh(); y = IP.row('等級', lock ? '里歐 Lv' + m[3] + ' 學會' : lv ? 'Lv ' + lv + '／5' : '未學習', rx, y, rw, rh, lock ? C.dim : C.ink); y = IP.row('消耗', m[2] === '秘奧義' ? '「氣」全滿' : 'TP ' + LN.tpCost(c), rx, y, rw, rh); y = IP.row(c === 'heal' ? '效果' : '段數', c === 'heal' ? '全隊回復' : c === 'majinken_souga' ? '1 斬＋2 道劍氣' : Math.max(1, m[10]) + ' 段', rx, y, rw, rh); y = IP.row('倍率', '×' + (m[5] + m[6] * Math.max(0, lv - 1)).toFixed(2), rx, y, rw, rh) + 5 * z;
      y = IP.para(m[4], rx, y, rw, 13, C.ink) + 5 * z; y = IP.sec('Lv 5 極意', m[8], rx, y, rw, lv >= 5 ? C.up : C.sub, 12.5); if (m[2] === '晶術') y = IP.sec('晶術', '特效與範圍 ×1.6、施放加快，第一段命中後在目標附近再放一次。', rx, y, rw, C.sub, 12.5); if (X.LING[c]) y = IP.sec('黑火', '收招後留在原地 3 秒，每 0.5 秒燒 8%。', rx, y, rw, C.sub, 12.5); return y; });
    const cost = Math.max(1, lv), can = lv < 5 && !lock && d.pt >= cost; IP.btns(rx, by, rw, [[lv >= 5 ? '已滿級' : lock ? '還不能學' : (lv ? '升級' : '學習') + '　' + cost + ' 點', lv >= 5 || lock ? null : () => X.learn(c), can ? 'main' : 'off']]); }
  function keys(a) { if (wait(a)) return; const z = a.z, d = LN.SAV(), MT = LN.META, sel = KD[st.key] ? st.key : 'c1', kw = Math.max(210 * z, Math.min(300 * z, a.w * .47)), kx = a.x + a.w - kw, lw = kx - a.x - 10 * z, hy = Math.max(a.y + 14 * z, a.brush(a.x + 14 * z) - 2), wp = W().cur(), sl = X.baseSlots(), nm = c => (c && MT[c] ? MT[c][1] : null);
    IP.pad(a, kx, kw, KD, sel, k => (k[0] === 'c' ? nm(d.keys[+k[1] - 1][0]) : k === 'skA' ? nm(d.sp[0]) : k === 'skB' ? nm(d.sp[1]) : k === 'ult' ? nm(d.ult) : k === 'm1' || k === 'm2' ? (wp.BD[sl.M[k === 'm1' ? 0 : 1]] || {}).n : '普攻'), k => (k[0] === 'c' ? d.keys[+k[1] - 1] : null), k => { st.key = k; st.seg = 0; });
    let y = IP.head(KD[sel][1], a.x, hy, lw, sel[0] === 'c' ? '連按出三段' : ''); const list = (L, cur, pick, no) => { if (!L.length) { IP.para(no, a.x + 8 * z, y + 6 * z, lw - 16 * z, 13.5, C.sub); return; } IP.list('inkkey', a.x, y, lw, a.bot - y - 14 * z, L, cur, pick); }, row = c => ({ n: MT[c][1], id: c, icon: ic(c), tag: MT[c][2] + ' Lv ' + (d.sk[c] || 0) });
    if (sel[0] === 'c') { const ci = +sel[1] - 1, ch = d.keys[ci], seg = st.seg, h = 48 * z * Math.min(1.12, K()), iw = (lw - 8 * z) / 3, fs = IP.same([0, 1, 2].map(j => nm(ch[j]) || '空'), iw - 12 * z, 14.5, 900, 10); for (let j = 0; j < 3; j++) { const on = j === seg, x = a.x + j * iw, n = nm(ch[j]); if (on) IP.brush('red', x - 3 * z, y + 1 * z, iw + 2 * z, h - 4 * z, 18 * z, ''); else IP.line(x + 6 * z, y + h - 3 * z, iw - 14 * z); IP.txt('第' + '一二三'[j] + '段', x + iw / 2, y + h * .29, 11, on ? '#FFDFA8' : C.sub, 'center', 700); IP.fit(n || '空', x + iw / 2, y + h * .66, iw - 12 * z, fs, on ? C.cream : n ? C.ink : C.dim, 'center', 900); M.hits.push({ x, y, w: iw, h, f: () => { st.seg = j; } }); } y += h + 4 * z;
      const A = X.learned(X.KT[sel]).map(row).concat(ch[seg] ? [{ n: '清除第' + '一二三'[seg] + '段', id: null, tag: '' }] : []); list(A, A.findIndex(q => q.id && q.id === ch[seg]), i => { const c = A[i].id; ch[seg] = c; dirty(); if (!c) return; load(c); if (seg < 2 && !ch[seg + 1]) st.seg = seg + 1; }, '還沒有學會特技或奧義'); }
    else if (X.KT[sel]) { const u = sel === 'ult', k = sel === 'skB' ? 1 : 0, A = X.learned(X.KT[sel]).map(c => { const r = row(c); if (!u && d.sp[1 - k] === c) r.tag = '在技' + (k ? 'A' : 'B'); return r; }); list(A, A.findIndex(q => q.id === (u ? d.ult : d.sp[k])), i => { const c = A[i].id; if (u) d.ult = c; else { if (d.sp[1 - k] === c) d.sp[1 - k] = null; d.sp[k] = c; } dirty(); load(c); }, u ? '還沒有學會秘奧義' : '還沒有學會晶術'); }
    else if (sel === 'm1' || sel === 'm2') { const i0 = sel === 'm1' ? 0 : 1, A = wp.body.map(b => ({ n: b.n, id: b.id, tag: sl.M[1 - i0] === b.id ? '在身' + (i0 ? '一' : '二') : G.BODY2 ? G.BODY2.SYS[b.id].filter(m => G.BODY2.got(m[0])).length + '／' + G.BODY2.SYS[b.id].length : '' })); list(A, A.findIndex(b => b.id === sl.M[i0]), i => W().setM(i0, A[i].id), ''); }
     }
  IP.leon = { skill, keys, foot() { const d = LN.SAV(), F = [{ t: '里歐', v: 'Lv ' + d.lv }]; if (M.sub[M.grp] !== undefined && LN.META && cur() === '技能') F.unshift({ t: '類別', v: X.CATS[st.cat], f: () => IP.popup(X.CATS, st.cat, i => { st.cat = i; st.sel = null; }) }); return F; } };
  const cur = () => { const g = M.groupsNow()[M.grp]; return g ? g[1][Math.min(M.sub[M.grp] || 0, g[1].length - 1)][1] : ''; };
})();
}));

/* ■ 440_ink_shop
 * 內容    : 店舖與出門水墨頁：店舖、工坊、研究、合戰、祕境、試煉石、行旅、軍備、挑戰與證詞
 *   【440】店舖
 *     ・左分頁：購買、賣出、工坊（鍛冶舖）／研究（珍品屋）、升級；工坊、研究點進去是下一層，左下回店舖
 *     ・購買：左貨架（圖示＋價格）、中商品圖、右說明＋數量＋要付／付完剩；裝備類看數值與跟身上的差別
 *     ・升級：店舖圖（a/sumi/shop_*）＋這一級／下一級對照＋費用
 *     ・賣出、強化、鍛鍊、打造、鑑定、精煉……在 449_ink_forge
 *     資料與買賣在 21_shop（S.ui）、58_forge（F.shopEff／shopUp），這裡只管畫面。
 *   【447】合戰、祕境、試煉石、行旅、結局走向
 *     ・合戰（時雨）：左三種打法、戰場二選一、難度、軍備連結
 *     ・祕境（河童長者）：左四處祕境、四層圓點看每層頭目、難度、出發
 *     ・試煉石：三神器守護／隱藏頭目清單、對手大圖、碎片與信物、進入試煉／邀請入隊
 *     ・行旅：城南街道選章出發；行旅繪圖選章看走過的地圖縮圖、前往；結局走向
 *     資料與動作都沿用 23_warp（W.X）、28_trial（T.X）、108_route（RT.X）、74_endui（FATE.X）。
 *   【448】軍備
 *     ・兵種／防禦物／本陣：左清單、右成長與特性、升級；兵種 Lv3 選分支另一頁
 *     ・家紋：圓格選一個，旗、陣幕、背旗一起換
 *     ・合戰商店：道具（靈紋石、兵種書）、裝備、修行；靈紋重洗獨立一頁
 *     資料與動作沿用 93_kassen（K.X）。天下爭霸不使用。
 *   【449】賣出、工坊、研究
 *     ・賣出：左清單勾選（◆會賣、◇不賣）、右合計；「出售條件」換成條件頁
 *     ・工坊：強化（強化／打孔／銘刻／移轉）、鍛鍊（淬鍊／重鑄／洗鍊／覺醒）、打造（左套裝，部位／品質／詞條在下列）
 *     ・研究：鑑定、精煉、刻印、製作、勾玉研究、神器喚醒
 *     規則、費用、存檔全部沿用 58_forge、105_forge2、127_forge3、129_magatama、194_ng2（各自的 X），這裡只管畫面。
 *   【451】對話打開的挑選頁
 *     ・IP.olympus(tab)：奧林匹斯——競技場對手／三處失控的地方（雅典娜、挑戰者之門）
 *     ・IP.odin()：奧丁的試煉——挑選對手
 *     ・IP.trips(L)：時雨——送我去任務的地方（超過兩處時）
 *     ・IP.testify(o)：對照證詞（第五章，找出說謊的人）
 *     ・IP.xueTrip(L)：小雪——聊聊旅途的事（超過三段時）
 *     只管畫面；開打、傳送、對話沿用 232_gd_after、253_ol_arena、254_ol_story、52_hub、149_main1、255_xue_trip。
 * 依賴    : 438_ink_page、441_ink_menu（IP.popup／IP.maga）、21_shop、58_forge、105_forge2、127_forge3、23_warp、28_trial、108_route、74_endui、93_kassen、256_items
 */
G.MOD(3700, '440_ink_shop', (function () {
  'use strict';
/* ==================== 【440】店舖 ==================== */
(function () {
  const IP = G.INKP, S = G.SHOP, M = G.MENU; if (!IP || !S || !S.ui || !M) return; const C = IP.C, ctx = G.ctx, SU = S.ui, R = () => G.RPG;
  const PIC = { smith: 'shop_forge', med: 'shop_medicine', tea: 'shop_tea', goods: 'shop_general', curio: 'shop_curio', peddler: 'shop_peddler', west: 'shop_peddler' }, NM = { smith: '鍛冶舖', med: '藥舖', tea: '茶食攤', goods: '雜貨舖', curio: '珍品屋', peddler: '行商', yg: '妖玉交換' };
  const ty = () => S.type(M.shop || ''), num = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',');
  /* 目前在哪：buy／sell／up／fn（功能頁） */
  const where = () => { const t = ty(), xt = S.xtabs ? S.xtabs(t) : [], xb = SU.buyOnly(t) ? 1 : 2, fns = xt.filter(n => n !== '升級'), k = S.tab >= xb ? xt[S.tab - xb] : S.tab === 1 ? '賣出' : '購買'; return { t, xt, xb, fns, k, fn: S.tab >= xb && k !== '升級' }; };
  const go = i => { if (IP.forge) IP.forge.enter(); S.tab = i; S.sel = 0; S.qty = 1; S.pop = 0; M.scroll.shopL = M.scroll.inkshop = 0; };
  const itemIcon = it => { const r = R(); return r.icon ? r.icon(it) : r.TPL[it.t].slot === 'weapon' ? 'wpn:' + G.WPN.curId() : 'slot_' + r.TPL[it.t].slot; };
  const icon = (r, x, y, s) => { if (!G.drawIcon || !G.drawIcon(r.it ? itemIcon(r.it) : r.ic, x, y, s)) IP.txt((r.n || '').slice(0, 1), x + s / 2, y + s / 2 + 1, s * .5 / G.FS(), C.gold, 'center', 900); };
  const lockd = q => q.sold || /🔒/.test(q.n || ''), clean = n => String(n || '').replace(/^［.］/, '').replace(/^【[^】]*】/, '').replace(/\s*🔒/, '');   /* 清單太窄：分類改用右邊的印，不塞在名字前面 */
  /* ---------- 購買 ---------- */
  function buy(a, w) { const X8 = S.XS && S.XS[w.t], z = a.z, rows = SU.list(w.t, M.shop), { lw, rx, rw, hy } = IP.cols(a), cur0 = SU.CUR(w.t), top = IP.head(w.t === 'tea' ? '今天的茶食' : '貨架', a.x, hy, lw, rows.length ? rows.length + ' 樣' : '');
    if (!rows.length) { IP.txt('今天沒有貨了，明天再來', a.x + a.w / 2, a.y + a.h * .54, 16, C.sub, 'center'); return; } S.sel = Math.min(Math.max(0, +S.sel || 0), rows.length - 1); const r = rows[S.sel], cur = r.cur || cur0, have = SU.haveOf(cur), Q = R().QUAL;
    IP.list('inkshop', a.x, top, lw, a.bot - top - 14 * z, rows.map(q => ({ n: clean(q.n), icon: (x, y, s) => icon(q, x, y, s), ring: q.it ? Q[q.it.q].c : null, tag: q.sold ? '售完' : /🔒/.test(q.n || '') ? '未開放' : (q.cur && X8 && X8.day ? q.cur + ' ' : '') + num(q.p), tagc: lockd(q) ? C.dim : SU.haveOf(q.cur || cur0) >= q.p ? '#7A5420' : C.red, dim: lockd(q) })), S.sel, i => { S.sel = i; S.qty = 1; });
    const verb = w.t === 'yg' || (X8 && (!X8.day || (r.cur && r.cur !== '錢'))) ? '兌換' : '購入';
    if (r.it) { const c = IP.forge.cols(a), x = c.rx, wd = c.rw; IP.midPic(a, lw, x, (px, py, s) => icon(r, px, py, s)); IP.item(a, x, wd, r.it, R().d().eq[R().TPL[r.it.t].slot], c.by); IP.btns(x, c.by, wd, [[r.sold ? '售完' : verb + '　' + num(r.p) + ' ' + cur, r.sold ? null : () => r.buy(), !r.sold && have >= r.p ? 'main' : 'off']]); return; }
    IP.midPic(a, lw, rx, (px, py, s) => icon(r, px, py, s));
    const bh = IP.BH(), by = a.bot - bh - 4 * z, room = r.lim !== undefined ? r.lim : r.max !== undefined && r.have !== undefined ? r.max - r.have : 99, mx = r.multi ? Math.max(1, Math.min(99, room, Math.floor(have / Math.max(1, r.p)))) : 1; S.qty = Math.max(1, Math.min(mx, S.qty || 1)); const q = r.multi ? S.qty : 1, pay = r.p * q, nR = (r.have !== undefined || r.lim !== undefined ? 1 : 0) + (r.multi ? 4 : 2);
    const kd = (String(r.n).match(/^［(.)］/) || [])[1]; let y = IP.name(clean(r.n), rx, a.y + 48 * z, rw, r.sold ? '售完' : kd || null, 21) + 1 * z; const dl = 13 * 1.45 * G.FS(), rh = Math.min(IP.rh() + z, (by - y - dl - 9 * z) / nR), dh = Math.max(1, Math.floor((by - y - nR * rh - 7 * z) / dl)); y = IP.para(r.d || r.sub || '', rx, y, rw, 13, C.sub, 13 * 1.45, 700, dh) + 4 * z;
    if (r.lim !== undefined) y = IP.row('剩下', r.lim ? r.lim + ' 份' : '沒有了', rx, y, rw, rh); else if (r.have !== undefined) y = IP.row('持有', r.have + (r.max ? '／' + r.max : ''), rx, y, rw, rh); y = IP.row(r.multi ? '單價' : verb === '購入' ? '售價' : '需要', num(r.p) + ' ' + cur, rx, y, rw, rh);
    if (r.multi) { IP.txt('數量', rx, y + rh / 2 + 1, 13, C.sub); const s = Math.min(rh - 3, 25 * z), cy = y + rh / 2, xR = rx + rw - s / 2, xL = xR - s - 40 * z, b = (x, t, on, f) => { ctx.fillStyle = on ? '#2B211A' : 'rgba(110,74,48,.3)'; ctx.beginPath(); ctx.arc(x, cy, s / 2, 0, 6.283); ctx.fill(); ctx.strokeStyle = C.cream; ctx.lineWidth = 1.8 * z; ctx.beginPath(); ctx.moveTo(x - s * .22, cy); ctx.lineTo(x + s * .22, cy); if (t) { ctx.moveTo(x, cy - s * .22); ctx.lineTo(x, cy + s * .22); } ctx.stroke(); if (on) M.hits.push({ x: x - 21 * z, y: cy - 19 * z, w: 42 * z, h: 38 * z, f }); };
      b(xL, 0, q > 1, () => { S.qty = Math.max(1, S.qty - 1); }); IP.txt(String(q), (xL + xR) / 2, cy + 1, 16, C.ink, 'center', 900); IP.mark('qty', xR - 21 * z, cy - 19 * z, 42 * z, 38 * z); b(xR, 1, q < mx, () => { S.qty = Math.min(mx, S.qty + 1); });
      if (mx > 2 && q < mx) { const x = xL - s / 2 - 12 * z; IP.txt('最多', x, cy + 1, 13, C.red, 'right', 900); const tw = IP.wid('最多', 13, 900); M.hits.push({ x: x - tw - 8 * z, y: cy - 18 * z, w: tw + 14 * z, h: 36 * z, f: () => { S.qty = mx; } }); } IP.line(rx, y + rh - .5, rw); y += rh; y = IP.row('要付', num(pay) + ' ' + cur, rx, y, rw, rh, have >= pay ? C.ink : C.red); }
    IP.row('付完剩', have >= pay ? num(have - pay) + ' ' + cur : '還差 ' + num(pay - have), rx, y, rw, rh, have >= pay ? C.ink : C.red);
    const bw = Math.min(rw, 180 * z); IP.btn(rx + (rw - bw) / 2, by, bw, bh, r.lock ? '未開放' : r.sold ? '售完' : verb + (q > 1 ? ' ×' + q : ''), r.sold || r.lock ? null : () => { r.buy(q); S.qty = 1; }, !r.sold && !r.lock && have >= pay ? 'main' : 'off'); }

  /* ---------- 升級 ---------- */
  function upg(a, w) { const z = a.z, F = G.FORGE, u = F.shopUp(w.t), n = u.n, E0 = F.shopEff(w.t, n), E1 = n < 10 ? F.shopEff(w.t, n + 1) : [], rw = Math.max(224 * z, Math.min(300 * z, a.w * .44)), rx = a.x + a.w - rw, pw = rx - a.x - 14 * z, ps = Math.min(pw, (a.bot - a.y - 40 * z) * 1.06, 300 * z); IP.sumi(PIC[w.t] || 'shop_general', a.x + pw / 2, a.y + 30 * z + (a.h - 30 * z) / 2, ps);
    const by = a.bot - IP.BH() - 4 * z, d = R().d(), mats = Object.keys(u.c.m || {}); let y = IP.name(NM[w.t] || '店舖', rx, a.y + 48 * z, rw, 'Lv ' + n + '／10', 23); const L = [...new Set(E1.concat(E0).map(e => e[0]))], v = (E, k) => { const e = E.find(e => e[0] === k); return e ? e[1] : '—'; }, nr = L.length + (n < 10 ? 1 + (mats.length ? 1 : 0) : 0), rh = Math.min(IP.rh() + 3 * z, (by - y - 6 * z) / Math.max(1, nr));
    for (const k of L) { const o = v(E0, k), t = v(E1, k); if (n >= 10 || o === t) { y = IP.row(k, o, rx, y, rw, rh); continue; } IP.mark('line:' + k, rx, y, rw, rh); IP.txt(k, rx, y + rh / 2 + 1, 13, C.sub); const tw = IP.wid(t, 13.5, 900); IP.txt(t, rx + rw, y + rh / 2 + 1, 13.5, C.up, 'right', 900); IP.chev(rx + rw - tw - 14 * z, y + rh / 2, 3.6 * z, C.sub); IP.txt(o, rx + rw - tw - 22 * z, y + rh / 2 + 1, 13, C.ink, 'right'); IP.line(rx, y + rh - .5, rw); y += rh; }
    if (n < 10) { y = IP.row('費用', num(u.c.g) + ' 錢', rx, y, rw, rh, d.gold >= u.c.g ? C.ink : C.red); if (mats.length) y = IP.row('五種素材', '各 ' + u.c.m.iron, rx, y, rw, rh, mats.every(k => (d.mats[k] || 0) >= u.c.m[k]) ? C.ink : C.red); }
    const bw = Math.min(rw, 180 * z); IP.btn(rx + (rw - bw) / 2, by, bw, IP.BH(), n >= 10 ? '已達最高等級' : '升級店舖', n >= 10 ? null : () => { if (!u.ok) return G.UI.toast(d.gold < u.c.g ? '錢不夠（需要 ' + num(u.c.g) + '）' : '素材不夠（五種各 ' + u.c.m.iron + '）'); G.FORGE.upShop(w.t); }, u.ok ? 'main' : 'off'); }

  /* ---------- 頁 ---------- */
  IP.shop = { get icon() { const w = where(); return w.fn ? (w.t === 'smith' ? 'equip' : 'study') : 'shop'; }, get title() { const w = where(); return w.fn ? SU.WS[w.t] || w.k : NM[w.t] || (S.XS && S.XS[w.t] && !S.XS[w.t].day && S.npc && S.npc.name) || G.NPCD.SHOPN[w.t] || '店舖'; }, get pine() { const w = where(); return !(w.fn || w.k === '賣出'); },
    get host() { const t = ty(); if (!(S.XS && S.XS[t] && !S.XS[t].day) && t !== 'yg') return null; const K = G.DLG && G.DLG.bustKey, b = G.ID.face(G.ID.ofN(S.npc)), k = K && b && K('#' + b); return k ? String(k).replace(/^bust_/, '') : null; },
    tabs() { const w = where(); if (w.fn) return w.fns.map(n => ({ t: n, on: n === w.k, f: () => go(w.xb + w.xt.indexOf(n)) })); const L = [{ t: '購買', on: S.tab === 0, f: () => go(0) }]; if (w.xb === 2) L.push({ t: '賣出', on: S.tab === 1, f: () => go(1) });
      if (w.fns.length) L.push({ t: SU.WS[w.t] || w.fns[0], on: false, f: () => go(w.xb + w.xt.indexOf(w.fns[0])) }); if (w.xt.includes('升級')) L.push({ t: '升級', on: w.k === '升級', f: () => go(w.xb + w.xt.indexOf('升級')) }); return L.length > 1 ? L : []; },
    link() { const w = where(); return w.fn ? { t: NM[w.t] || '店舖', f: () => go(0) } : null; }, stat() { const w = where(); return w.fn ? null : [SU.CUR(w.t), num(SU.haveOf(SU.CUR(w.t)))]; },
    foot() { const w = where(); return IP.forge.has(w.k) ? IP.forge.foot(w.k) : []; },
    back() { const w = where(); if (IP.forge.back(w.k)) return true; if (w.fn) { go(0); return true; } return false; },
    draw(a) { const w = where(); if (w.k === '升級') return upg(a, w); if (IP.forge.has(w.k)) return IP.forge.draw(a, w.k); return buy(a, w); } };
})();

/* ==================== 【447】合戰、祕境、試煉石、行旅、結局走向 ==================== */
(function () {
  const IP = G.INKP, M = G.MENU; if (!IP) return; const C = IP.C, ctx = G.ctx, F = G.FN.flags, NUM = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'], K = () => Math.max(1, G.FS0());
  const right = a => { const c = IP.cols(a); c.by = a.bot - IP.BH() - 4 * a.z; c.mw = c.rx - a.x - c.lw; c.mx = a.x + c.lw + c.mw / 2; return c; };
  const bossId = m => { const B = G.BOSS, id = B && B.MAP && B.MAP[m]; return id && B.DEF[id] ? id : null; }, thumb = id => (G.ROUTE && G.ROUTE.thumb ? G.ROUTE.thumb(id) : null);

  /* ---------- 合戰／祕境 ---------- */
  const OBJ = { EZO: 'q_snowshrine', FUJI: 'm_brokentorii', IZUMO: 'm_toriirow', SKY: 'm_thunderseal' };
  IP.warp = { get icon() { return G.WARP.kind === 'war' ? 'battle' : 'dungeon'; }, get title() { return G.WARP.kind === 'war' ? '合戰' : '祕境'; },
    tabs() { const W = G.WARP, X = W.X; return (W.kind === 'war' ? X.MODE : X.DUNG).map((r, i) => ({ t: r[1], on: i === W.sel, f: () => { W.sel = i; W.fl = null; } })); },
    link: () => (G.WARP.kind === 'war' && G.KASSEN ? { t: '軍備', f: () => { M.close(); G.KASSEN.open(); } } : null),
    foot: () => { const W = G.WARP, D = W.DIFF[W.diff]; return [{ t: '敵人', v: 'Lv ' + (W.X.lvH() + D.off) }, { t: '難度', v: D.n, f: () => IP.popup(W.DIFF.map(q => q.n), W.diff, i => { W.diff = i; }) }]; },
    draw(a) { const W = G.WARP, X = W.X, z = a.z, war = W.kind === 'war', rows = war ? X.MODE : X.DUNG; if (W.sel >= rows.length) W.sel = 0; const r = rows[W.sel], cheat = G.CHEAT && G.CHEAT.on.map, lv = X.lvH(), df = W.DIFF[W.diff], rw = Math.max(224 * z, Math.min(296 * z, a.w * .44)), rx = a.x + a.w - rw, by = a.bot - IP.BH() - 4 * z, mw = rx - a.x - 12 * z, cx = a.x + mw / 2, tag = Object.assign({ off: df.off, i: W.diff }, df), rh = IP.rh() + 2 * z;
      if (war) { const okm = q => X.P() >= q[2] || cheat; if (!okm(X.WMAP[W.wm])) W.wm = 0; const mq = X.WMAP[W.wm], map = okm(mq) && G.D.scenes[mq[0]] ? mq[0] : null, dh = 32 * z * Math.min(1.1, K()), dy = a.bot - dh - 8 * z, top = G.SAFE.t + 34 * z, h = dy - top - 6 * z, im = thumb(mq[0]); if (im) IP.scene(im, a.x + 4 * z, top + h * .16, mw - 8 * z, h * .74, .9); IP.sumi('m_warbanner', cx, top + h * .56, Math.min(h * .92, mw * .74)); IP.diff(a.x, dy, mw, dh, X.WMAP.map(q => ({ t: okm(q) ? q[1] : q[1] + '（第' + q[2] + '章）', off: !okm(q) })), W.wm, i => { W.wm = i; });
        let y = IP.name(mq[1], rx, a.y + 48 * z, rw, r[1], 24); y = IP.row('時候', mq[3].split('・')[0], rx, y, rw, rh); y = IP.row('任務', mq[3].split('・')[1] || '', rx, y, rw, rh); y = IP.row('規模', r[0] === 'home' ? '8 波' : r[0] === 'wipe' ? '5 波' : '150 秒', rx, y, rw, rh) + 6 * z; IP.para(r[2], rx, y, rw, 13.5, C.ink);
        IP.btns(rx, by, rw, [[map ? '出陣　〉' : '第 4 章後開放', map ? () => W.go(map, { war: { mode: r[0], ch: 0, map, diff: tag } }) : null, map ? 'main' : 'off']]); return; }
      const fl = X.floors(r[0]), bi = fl.length - 1, cur = W.fl == null ? bi : Math.min(W.fl, bi), m = fl[cur], bid = bossId(m), ok = lv >= 40 || cheat, cr = 17 * z, fy = a.bot - cr * 2 - 20 * z * K(), won = F()['boss_' + fl[bi]], top = G.SAFE.t + 28 * z, h = fy - top - 4 * z;
      if (bid && ok) IP.art(IP.boss(bid, G.BOSS.DEF[bid].name), a.x, top, mw, h + 4 * z); else { const im = thumb(m); if (im) IP.scene(im, a.x + 4 * z, top + h * .14, mw - 8 * z, h * .78, .92); IP.sumi(OBJ[r[0]], cx, top + h * .56, Math.min(h * .86, mw * .66)); }
      const gp = Math.min(74 * z, mw / fl.length), x0 = cx - gp * bi / 2; IP.line(x0, fy + cr, gp * bi, 'rgba(110,74,48,.7)', 1.6); fl.forEach((fm, i) => { const x = x0 + i * gp, on = i === cur; IP.disc(x, fy + cr, cr, on, i === bi ? '#D8432C' : null); IP.txt(NUM[i + 1], x, fy + cr + 1, 14, on ? '#FFF6DC' : '#F0D49A', 'center', 900); if (gp > 60 * z || on) IP.txt(i === bi ? '首領' : bossId(fm) ? '小頭目' : '一般', x, fy + cr * 2 + 11 * z * K(), 11.5, on ? C.red : C.sub, 'center', on ? 900 : 700); M.hits.push({ x: x - gp / 2, y: fy - 4 * z, w: gp, h: cr * 2 + 24 * z, f: () => { W.fl = i; } }); });
      let y = IP.name((G.D.scenes[m] || {}).name || r[1], rx, a.y + 48 * z, rw, won ? '已討伐' : r[1], 22); y = IP.row('第' + NUM[cur + 1] + '層', cur === bi ? '首領層' : bid ? '小頭目層' : '一般層', rx, y, rw, rh); if (bid) y = IP.row(cur === bi ? '首領' : '小頭目', G.BOSS.DEF[bid].name, rx, y, rw, rh, C.red); y += 5 * z; y = IP.para(r[2], rx, y, rw, 13, C.ink);
      IP.btns(rx, by, rw, [[ok ? '出發　〉' : 'Lv 40 才能進入', ok ? () => W.go('D_' + r[0] + '_01', { diff: tag }) : null, ok ? 'main' : 'off']]); } };

  /* ---------- 試煉石 ---------- */
  IP.trial = { icon: 'memory', title: '試煉石', tabs() { const T = G.TRIAL, X = T.X, VA = T.vis(); return X.SEC.map(([k, n, fn]) => { const c = VA.filter(fn).length; return { t: n, on: T.tab === k, off: !c, f: () => { if (c) { T.tab = k; T.sel = 0; } } }; }); }, stat: () => { const L = G.TRIAL.LIST; return ['達成', L.filter(r => F()['trial_' + r[0]]).length + '／' + L.length]; },
    draw(a) { const z = a.z, T = G.TRIAL, X = T.X, P = G.PARTNER, VA = T.vis(); if (!VA.length) { IP.txt('磐座靜靜地立著。', a.x + a.w / 2, a.y + a.h * .42, 20, C.ink, 'center', 900); IP.para('隱約有神秘的力量在呼喚，還聽不清楚是誰的聲音。', a.x + a.w * .15, a.y + a.h * .5, a.w * .7, 14, C.sub); return; }
      const sec = k => X.SEC.find(q => q[0] === k)[2]; if (!T.tab || !VA.some(sec(T.tab))) T.tab = VA.some(X.SEC[0][2]) ? 'god' : 'hid'; const V = VA.filter(sec(T.tab)); if (T.sel >= V.length) T.sel = 0; const r = V[T.sel], k = r[0], ok = X.isOpen(r), o0 = X.isOpen0(r), done = F()['trial_' + k], { lw, rx, rw, hy, by, mw } = right(a), more = T.LIST.filter(sec(T.tab)).length > V.length;
      const top = IP.head('守護者的記憶', a.x, hy, lw); IP.list('inktri', a.x, top, lw, a.bot - top - (more ? 30 : 14) * z, V.map(q => { const op = X.isOpen(q); return { n: op ? (q[1].length > 7 ? q[1].split('・')[0] : q[1]) : '？？？', dim: !op, tag: F()['trial_' + q[0]] ? '討伐' : op ? 'Lv ' + q[7] : '傳聞', tagc: F()['trial_' + q[0]] ? C.red : C.sub }; }), T.sel, i => { T.sel = i; }); if (more) IP.txt('還有別的力量在呼喚', a.x + 8 * z, a.bot - 10 * z, 11.5, C.dim);
      if (ok) IP.art(IP.boss(r[5], r[1]), a.x + lw + 2 * z, G.SAFE.t + 34 * z, mw - 6 * z, a.bot - G.SAFE.t - 32 * z); else if (mw > 60 * z) IP.sumi('m_seal', a.x + lw + mw / 2, a.y + a.h * .55, Math.min(150 * z, mw * .95), .8);
      const rec = P && P.REC[k], joined = rec && P.joined(k), jg = X.JG[k], y0 = IP.name(ok ? r[1] : '？？？', rx, a.y + 48 * z, rw, done ? '已討伐' : ok ? r[2] : '傳聞', 21); IP.scroll('inktrid' + k, rx, y0, rw, by - y0 - 4 * z, y => { y = IP.row('建議等級', 'Lv ' + r[7] + ' 以上', rx, y, rw, IP.rh() + z) + 5 * z; y = IP.para(ok ? r[4] : X.RUM[k][2], rx, y, rw, 13, C.ink) + 6 * z; y = IP.sec('解鎖條件', o0 ? r[3] : '？？？', rx, y, rw, C.sub, 12.5);
        if (jg && o0 && !done) { const n = T.frags(jg[0]); y = IP.sec(jg[2] + '藏寶圖碎片　' + n + '／3', n < 3 ? '在第 ' + jg[1] + ' 章地圖上發光的地方。' : '集齊了，可以開啟。', rx, y, rw, n < 3 ? C.sub : C.up, 12.5); const s = 34 * z; for (let i = 1; i <= 3; i++) if (G.drawIcon) G.drawIcon('item_key_' + jg[0] + '_map_' + i, rx + 14 * z + (i - 1) * (s + 8 * z), y, s, F()['tmap_' + jg[0] + '_' + i] ? 1 : .25); y += s + 6 * z; }
        if (rec && ok) { if (joined) y = IP.para(rec.n + '已是夥伴', rx, y, rw, 13, C.up); else { y = IP.sec('招募信物', '', rx, y, rw, C.sub, 12.5); for (const it of rec.items) { const [nm, need] = P.ITEM[it], n = P.n(it); y = IP.row(nm, n + '／' + need, rx + 14 * z, y, rw - 14 * z, IP.rh(), n >= need ? C.up : C.ink); } } } return y; });
      const B = []; if (rec && ok && !joined) { const can = done && P.ready(k); B.push(['邀請入隊', can ? () => { M.close(); P.join(k); } : null, can ? 'sub' : 'off']); } B.push([!ok ? (o0 ? '還缺藏寶圖碎片' : '還不能挑戰') : done ? '再次挑戰' : '進入試煉', ok ? () => T.fight(k) : null, ok ? 'main' : 'off']); IP.btns(rx, by, rw, B); } };

  /* ---------- 城南街道：選章出發 ---------- */
  IP.route = { icon: 'journey', get title() { return G.ROUTE.boat ? '渡船' : '城南街道'; }, tabs: () => [], get host() { return G.ROUTE.boat ? 'shigure' : null; }, foot: () => { const X = G.ROUTE.X; return G.ROUTE.boat ? [] : X.exOf(G.ROUTE.sel).slice(0, 2).map(id => ({ t: '探索', v: X.nm(id), f: () => X.go(id, 0, '你們出了城南，往探索區「' + X.nm(id) + '」去……') })); }, stat: () => ['平定', [...Array(12)].filter((_, i) => G.HUB.done(i + 1)).length + '／12'],
    draw(a) { const RT = G.ROUTE, X = RT.X, H = G.HUB, z = a.z, now = H.cur ? H.cur() : 1, { lw, rx, rw, hy, by, mw } = right(a), nameOf = c => { const q = (H.chName(c) || '').split('　'); return q[1] || q[0]; }, L = [...Array(12)].map((_, i) => i + 1), op = c => H.open(c) && G.D.scenes[H.firstOf(c)], c = RT.sel, f = H.firstOf(c), S = X.stat(c), sd = G.D.scenes[f] || {};
      const top = IP.head('要往哪裡去', a.x, hy, lw); IP.list('inkroute', a.x, top, lw, a.bot - top - 14 * z, L.map(q => ({ n: NUM[q] + '　' + nameOf(q), dim: !op(q), tag: !op(q) ? '未踏' : H.done(q) ? '平定' : q === now ? '進行中' : '', tagc: q === now && op(q) && !H.done(q) ? C.red : C.sub })), c - 1, i => { if (op(i + 1)) RT.sel = i + 1; });
      const im = RT.thumb(f); if (im && mw > 80 * z) IP.scene(im, a.x + lw - 2 * z, a.y + 66 * z, mw - 2 * z, (mw - 2 * z) * .9); let y = IP.name(nameOf(c), rx, a.y + 48 * z, rw, '第' + NUM[c] + '章', 22); const rh = IP.rh(); for (const [k, v] of [['起點', X.nm(f)], ['敵人', 'Lv ' + (sd.lv || '？')], ['主線', S.m + '／' + S.mt], ['支線與委託', S.s + '／' + S.st]]) y = IP.row(k, v, rx, y, rw, rh); y += 4 * z;
      IP.scroll('inkrt' + c, rx, y, rw, by - y - 4 * z, q => IP.sec('任務地點', S.spots.join('、') || '目前沒有', rx, q, rw, S.spots.length ? C.ink : C.dim, 12.5));
      IP.btns(rx, by, rw, [['出發　〉', () => X.go(undefined, c, G.ROUTE.boat ? '渡船載著你們離開兩岸城……' : '你們出了城南，沿著街道往「' + X.nm(f) + '」去……'), 'main']]); } };

  /* ---------- 行旅繪圖 ---------- */
  const fate = () => G.ROUTE.tab === 'fate';
  IP.atlas = { icon: 'journey', title: '行旅', pine: false, tabs: () => [{ t: '行旅繪圖', on: !fate(), f: () => { G.ROUTE.tab = ''; } }].concat(G.FATE ? [{ t: '結局走向', on: fate(), f: () => { G.ROUTE.tab = 'fate'; } }] : []), stat: () => { const X = G.ROUTE.X, SN = X.seen(); return ['走過', Object.keys(SN).filter(k => G.D.scenes[k] && (G.HUB.chOf(k) || X.isHub(k))).length + ' 處']; },
    note: () => (fate() || G.ROUTE.X.free() ? '' : '完成時雨的委託後開放'),
    draw(a) { if (fate()) return fateView(a); const RT = G.ROUTE, X = RT.X, H = G.HUB, z = a.z, SN = X.seen(), CMX = H.maxCh ? H.maxCh() : 12, lw = Math.max(128 * z, Math.min(190 * z, a.w * .27)), hy = Math.max(a.y + 14 * z, a.brush(a.x + 14 * z) - 2), op = c => c === 0 || (H.open(c) && G.D.scenes[H.firstOf(c)]), nm = c => { if (!c) return '據點'; const q = (H.chName(c) || '').split('　'); return q[1] || q[0]; }, L = [...Array(CMX + 1)].map((_, i) => i), c = RT.ac;
      const top = IP.head('章節', a.x, hy, lw); IP.list('inkatl', a.x, top, lw, a.bot - top - 14 * z, L.map(q => { const ids = op(q) ? X.listOf(q) : []; return { n: nm(q), dim: !op(q), tag: op(q) ? ids.filter(i => SN[i]).length + '／' + ids.length : '未踏' }; }), c, i => { if (op(i)) { RT.ac = i; RT.pick = null; M.scroll.inkatm = 0; } });
      const ids = X.listOf(c); if (!RT.pick || !ids.includes(RT.pick)) RT.pick = ids.find(i => SN[i]) || ids[0]; const id = RT.pick, x = a.x + lw + 14 * z, w = a.x + a.w - x, ih = 62 * z * Math.min(1.1, K()), gt = G.SAFE.t + 16 * z, gh = a.bot - ih - 6 * z - gt, COL = w > 520 * z ? 5 : w > 330 * z ? 4 : 3, cw = w / COL, th = cw * .5, Q = IP.names('inkatmn', ids.map(q => SN[q] ? X.SHORT[q] || X.nm(q) : '？？？'), cw - 8 * z, 12, 11), RH = th + (Q.two ? 32 : 21) * z * K(), tot = Math.ceil(ids.length / COL) * RH, off = M.ui.scrollArea('inkatm', x, gt, w, gh, tot), pos = ids.map((_, i) => { const r = Math.floor(i / COL), k = i % COL; return [x + (r % 2 && c > 0 ? COL - 1 - k : k) * cw, gt + off + r * RH]; });
      M.ui.clip(x - 4 * z, gt, w + 8 * z, gh); if (c > 0) { ctx.save(); ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(160,46,30,.55)'; ctx.lineWidth = 2; ctx.beginPath(); pos.forEach(([px, py], i) => { const X0 = px + cw / 2, Y0 = py + th / 2 + 3 * z; i ? ctx.lineTo(X0, Y0) : ctx.moveTo(X0, Y0); }); ctx.stroke(); ctx.restore(); }
      ids.forEach((q, i) => { const [px, py] = pos[i]; if (py > gt + gh || py + RH < gt) return; const vis = !!SN[q], here = q === G.SC.id, ok = X.canGo(q, c), on = q === id, w1 = cw - 8 * z, im = vis ? RT.thumb(q) : null, d0 = G.D.scenes[q] || {}, qs = vis && X.qOf(q); if (im) IP.scene(im, px + 4 * z, py + 3 * z, w1, th - 2 * z, ok || here ? 1 : .55); else { ctx.fillStyle = 'rgba(110,74,48,.16)'; G.rr(px + 6 * z, py + 5 * z, w1 - 4 * z, th - 6 * z, 5); ctx.fill(); IP.txt('未踏', px + cw / 2, py + th / 2 + 3 * z, 13, C.dim, 'center'); }
        if (on) { ctx.strokeStyle = C.red; ctx.lineWidth = 2.2; G.rr(px + 4 * z, py + 3 * z, w1, th - 2 * z, 5); ctx.stroke(); } const tg = here ? ['現在', '#2E6A9E'] : qs ? [qs.main ? '主線' : '任務', '#9A6A1C'] : d0.boss && vis ? ['頭目', C.red] : null; if (tg) { const tw = IP.wid(tg[0], 10, 900) + 8 * z; ctx.fillStyle = tg[1]; G.rr(px + 6 * z, py + 5 * z, tw, 15 * z * K(), 3); ctx.fill(); IP.txt(tg[0], px + 6 * z + tw / 2, py + 5 * z + 8 * z * K(), 10, C.cream, 'center', 900); }
        IP.lines(Q, i, px + cw / 2, py + th + (Q.L[i].length > 1 ? 15.5 : 9) * z * K(), on ? C.red : vis ? (ok || here ? C.ink : C.sub) : C.dim, 'center', on ? 900 : 700); IP.mark('map:' + q, px, py, cw, RH); M.ui.hit(px, py, cw, RH, () => { RT.pick = q; }); }); IP.mark('maps', x, gt, w, Math.min(gh, tot)); ctx.restore(); IP.more(x + w / 2, gt + gh + 1 * z, -off + gh < tot - 4);
      /* 下：這個地方 */
      const d1 = G.D.scenes[id] || {}, vis = !!SN[id], mt = (G.WORLD.meta || {})[id] || {}, here = id === G.SC.id, ok = vis && X.canGo(id, c), qs = vis && X.qOf(id), iy = a.bot - ih, bw = Math.min(150 * z, w * .4); IP.line(x, iy - 1, w, 'rgba(110,74,48,.55)', 1); IP.fit(vis ? X.nm(id) : '？？？', x + 2 * z, iy + ih * .3, w - bw - 14 * z, 17, C.ink, 'left', 900); IP.fit(!vis ? '還沒走到這裡' : (X.isSafe(id) ? '安全區' : '區域 Lv ' + (mt.lv || d1.lv || '？') + (d1.boss ? '・有頭目' : '')) + (qs ? '・' + (qs.main ? '主線' : '委託') + '「' + qs.title + '」' : ''), x + 2 * z, iy + ih * .7, w - bw - 14 * z, 12, qs ? '#8A5A12' : C.sub);
      IP.btn(x + w - bw, iy + (ih - IP.BH()) / 2, bw, IP.BH(), here ? '你在這裡' : ok ? '前往　〉' : vis ? '還不能去' : '還沒走過', ok ? () => X.goAtlas(id) : vis && !here ? () => G.UI.toast('完成時雨的委託「行旅繪圖」後才能前往') : null, ok ? 'main' : 'off'); if (RT.aimS) { RT.aimS = 0; M.scroll.inkatm = Math.max(0, Math.min(Math.max(0, tot - gh), Math.floor(ids.indexOf(id) / COL) * RH - gh * .3)); } if (ok && RT.aim === id) G.UI.ring(x + w - bw, iy + (ih - IP.BH()) / 2, bw, IP.BH(), 12 * z); } };

  /* ---------- 結局走向 ---------- */
  function fateView(a) { const z = a.z, FX = G.FATE.X, s = G.FATE.state(), S = FX.src(), cur = FX.cur(), WN = { true: '晴', storm: '雨', nameless: '霧' }, rw = Math.max(224 * z, Math.min(330 * z, a.w * .5)), rx = a.x + a.w - rw, mw = rx - a.x - 10 * z, cx = a.x + mw / 2 + 4 * z, top = G.SAFE.t + 26 * z, h = a.bot - top - 6 * z, cy = top + h / 2, r = Math.min(mw * .5, h * .5) - 19 * z, SH = G.SHARD; if (SH) { const cr = Math.min(16 * z, r * .22); for (let i = 1; i <= 12; i++) { const g = -Math.PI / 2 + (i - 1) / 12 * Math.PI * 2, x = cx + Math.cos(g) * r, y = cy + Math.sin(g) * r, k = SH.shardOf(i), J = SH.JW && SH.JW[i]; IP.disc(x, y, cr, false, k === 'stolen' ? '#D8432C' : k === 'given' ? '#C99A3A' : k ? '#6FA8D8' : 'rgba(224,172,88,.4)'); IP.txt(J ? J.k : NUM[i], x, y + 1, 13, k ? '#FFF0D0' : i <= cur ? '#A58C70' : '#6E5C4A', 'center', 900); } }
    { const nr = r < 90 * z; FX.weather(cx, cy - (nr ? 10 : 12) * z, (nr ? 22 : 34) * z, s.end); IP.txt(nr ? WN[s.end] : '天候　' + WN[s.end], cx, cy + (nr ? 26 : 34) * z, 19, C.ink, 'center', 900); } const c0 = SH ? SH.count() : null, y0 = IP.name('結局走向', rx, a.y + 40 * z, rw, WN[s.end], 21);
    IP.scroll('inkfate', rx, y0, rw, a.bot - y0 - 6 * z, y => { const rh = IP.rh(); if (c0) { y = IP.row('寶珠碎片', '守 ' + c0.safe + '　獻 ' + c0.given + '　奪 ' + c0.stolen, rx, y, rw, rh, c0.majin ? C.red : C.ink) + 4 * z; }
      const HL = (G.HEART && G.HEART.L) || [], D = G.FN.isDone, rows = [['小雪好感', s.xue, 0, 10, [6], S.xue], ['人妖羈絆', s.bond, -7, 7, [-2, 2], S.bond], ['心結', s.heart, 0, 3, [2], S.heart]]; if (HL.length) rows.push(['八人心事（二周目）', HL.filter(q => D(q.qid)).length, 0, HL.length, [HL.length], []]);
      for (const [t, v, lo, hi, mk, list] of rows) { IP.txt(t, rx, y + rh * .5, 14, C.ink, 'left', 900); IP.txt((v > 0 && lo < 0 ? '+' : '') + v, rx + rw, y + rh * .5, 15, C.ink, 'right', 900); y += rh; const p = q => rx + rw * Math.max(0, Math.min(1, (q - lo) / (hi - lo))), z0 = lo < 0 ? p(0) : rx; ctx.fillStyle = 'rgba(110,74,48,.2)'; ctx.fillRect(rx, y, rw, 5 * z); ctx.fillStyle = v < 0 ? '#5E7390' : '#B8862A'; ctx.fillRect(Math.min(z0, p(v)), y, Math.max(2, Math.abs(p(v) - z0)), 5 * z); for (const q of mk) { ctx.fillStyle = C.red; ctx.fillRect(p(q) - 1, y - 3 * z, 2, 11 * z); } y += 11 * z;
        const sn = {}; let x = rx; const ch = 18 * z * K(); if (list.length) { for (const [cc, , st] of list) { const k = cc + st; if (sn[k]) continue; sn[k] = 1; const tw = IP.wid(NUM[cc] || cc, 11, 900) + 12 * z; if (x + tw > rx + rw) break; ctx.fillStyle = st === 'ok' ? C.up : st === 'no' ? C.red : st === 'half' ? '#B8862A' : 'rgba(110,74,48,.18)'; G.rr(x, y, tw, ch, 3); ctx.fill(); IP.txt(NUM[cc] || String(cc), x + tw / 2, y + ch / 2 + 1, 11, st === 'wait' ? C.sub : C.cream, 'center', 900); x += tw + 5 * z; } y += ch; } y += 9 * z; }
      IP.dia(rx + 5 * z, y + 9 * z, 3.6 * z); IP.txt('妖怪之友', rx + 14 * z, y + 10 * z, 14, C.red, 'left', 900); y += 22 * z; for (const [q, n] of FX.VIL.concat([['oni', '鬼族']])) { const cc = q === 'oni' ? 12 : +q.slice(1, q.indexOf('_')), met = q === 'oni' ? !!F().oniFriend : D(q), YA = G.YAFF, lv = met && q !== 'oni' && YA ? YA.lvOf(YA.aff(n)) : 0; y = IP.row(met || cc <= cur ? n : '？？？', met ? (q === 'oni' ? '並肩出陣' : '◆'.repeat(lv) + '◇'.repeat(3 - lv)) : '第' + NUM[cc] + '章', rx, y, rw, rh, met ? C.red : C.dim); } return y + 4 * z; }); }
})();

/* ==================== 【448】軍備 ==================== */
(function () {
  const IP = G.INKP, K = G.KASSEN, M = G.MENU; if (!IP || !K || !K.X) return; const C = IP.C, ctx = G.ctx, X = K.X, d = G.FN.rpg, dirty = G.FN.dirty;
  const S = { tab: 0, si: [0, 0, 0, 0, 0], sg: 0, pick: null, wash: 0, wi: 0 }, TB = ['兵種', '防禦物', '家紋', '合戰商店', '本陣'], SG = ['道具', '裝備', '修行'];
  const cols = a => { const c = IP.cols(a); c.lw = Math.min(a.w * .44, 236 * a.z); c.rx = Math.max(a.x + c.lw + 18 * a.z, a.x + a.w - 360 * a.z); c.rw = a.x + a.w - c.rx; c.by = a.bot - IP.BH() - 4 * a.z; return c; };
  const poor = (g, m) => d().gold < g || (X.KS().gk || 0) < m;
  function listTab(a) { const z = a.z, L = X.itemsOf(S.tab, X.KS()), i = Math.min(S.si[S.tab], L.length - 1), it = L[i], { lw, rx, rw, hy, by } = cols(a), top = IP.head(TB[S.tab] === '本陣' ? '本陣強化' : TB[S.tab], a.x, hy, lw); IP.list('inkarm' + S.tab, a.x, top, lw, a.bot - top - 14 * z, L.map(q => ({ n: q.n, dim: !q.ok, tag: q.ok ? 'Lv ' + q.L : '未開放', icon: q.ico ? (x, y, s) => X.icon(q.ico, x, y, s, s, q.ok ? 1 : .4) : null })), i, j => { S.si[S.tab] = j; });
    const y0 = IP.name(it.n, rx, a.y + 48 * z, rw, it.ok ? 'Lv ' + it.L + '／' + it.max : '未開放', 22), full = it.L >= it.max, p = poor(it.g, it.m); IP.scroll('inkarmd' + S.tab + it.k, rx, y0, rw, by - y0 - 4 * z, y => { y = IP.row(it.role, '', rx, y, rw, IP.rh()); if (S.tab === 0 && X.ubr()[it.k] && it.L < 10) y = IP.row('分支', X.UBR[it.k][X.ubr()[it.k] === 'A' ? 0 : 1][0], rx, y, rw, IP.rh(), C.up); if (!it.ok) y = IP.row('開放條件', it.lock, rx, y, rw, IP.rh(), C.red); if (!full) y = IP.row('升級費用', '錢 ' + it.g + '　軍功 ' + it.m, rx, y, rw, IP.rh(), p ? C.red : C.ink); y = IP.sec('成長', it.grow.replace(/^每升一級：/, '每升一級　'), rx, y + 5 * z, rw, C.ink, 12.5); let lv0 = 0; for (const [lv, t] of it.tr) { const col = it.L >= lv && (S.tab || lv !== 3 || !X.ubr()[it.k] || /^★/.test(t)) ? C.up : C.sub; y = lv === lv0 ? IP.para(t, rx + 14 * z, y - 4 * z, rw - 14 * z, 12.5, col) + 5 * z : IP.sec('Lv ' + lv, t, rx, y, rw, col, 12.5); lv0 = lv; } if (S.tab === 4) { const b = X.KS().best || {}; y = IP.sec('無限防衛最佳', '紅葉河原 ' + (b.WAR_MOMIJI || 0) + ' 波、月夜城 ' + (b.WAR_MOON || 0) + ' 波', rx, y, rw, C.sub, 12.5); } return y; });
    const B = [[full ? '已滿級' : '升級', full ? null : () => { if (!it.ok) return G.UI.toast('尚未開放：' + it.lock); if (poor(it.g, it.m)) return G.UI.toast('錢或軍功不足'); d().gold -= it.g; X.KS().gk -= it.m; const m = it.up(); dirty(); G.UI.toast(m); const n = X.needBr(); if (n) S.pick = n; }, full || !it.ok || p ? 'off' : 'main']]; if (S.tab === 0 && it.ok && it.L >= 3 && it.L < 10 && !X.ubr()[it.k]) B.unshift(['選分支', () => { S.pick = it.k; }, 'sub']); IP.btns(rx, by, Math.min(rw, 330 * z), B); }
  /* Lv3 分支：兩條選一條 */
  function branch(a) { const z = a.z, k = S.pick, U = X.UNIT[k], br = X.ubr(), w = Math.min(a.w, 560 * z), x0 = a.x + (a.w - w) / 2, cw = (w - 18 * z) / 2, y0 = a.y + 34 * z, h = a.bot - y0 - 12 * z; IP.txt(U.n + '　選一條路', a.x + a.w / 2, a.y + 16 * z, 20, C.ink, 'center', 900);
    ['A', 'B'].forEach((b, i) => { const q = X.UBR[k][i], x = x0 + i * (cw + 18 * z), on = br[k] === b; ctx.fillStyle = 'rgba(255,244,228,.4)'; G.rr(x, y0, cw, h, 5); ctx.fill(); ctx.strokeStyle = on ? C.red : 'rgba(110,74,48,.4)'; ctx.lineWidth = on ? 2 : 1; ctx.stroke(); const r = 24 * z; IP.disc(x + cw / 2, y0 + r + 10 * z, r, on); X.icon(U.ico, x + cw / 2 - r * .75, y0 + 10 * z + r * .25, r * 1.5, r * 1.5); let y = y0 + r * 2 + 28 * z; IP.txt(q[0], x + cw / 2, y, 18, C.ink, 'center', 900); y += 14 * z; [3, 6, 10].forEach((lv, j) => { if (y < y0 + h - IP.BH() - 26 * z) y = IP.row('Lv ' + lv, q[1][j], x + 12 * z, y, cw - 24 * z, IP.rh(), C.ink); }); IP.btn(x + cw * .14, y0 + h - IP.BH() - 8 * z, cw * .72, IP.BH(), on ? '使用中' : '選這條', on ? () => { S.pick = null; } : () => { br[k] = b; dirty(); G.UI.toast(U.n + '：' + q[0]); S.pick = X.needBr() || null; if (!S.pick && S.kz) M.close(); }, on ? 'sub' : 'main'); }); }
  function crest(a) { const z = a.z, s = X.KS(), { lw, rx, rw, hy } = cols(a), L = K.KAMON, i = s.kamon | 0, gw = Math.min(a.w * .56, 380 * z), top = IP.head('我方家紋', a.x, hy, gw); void lw; void rx; void rw; IP.grid('inkkm', a.x, top, gw, a.bot - top - 8 * z, L.map((n, j) => ({ n, draw: (x, y, q) => { ctx.fillStyle = 'rgba(255,248,232,.95)'; ctx.beginPath(); ctx.arc(x + q / 2, y + q / 2, q * .6, 0, 6.283); ctx.fill(); const im = X.kamonImg(j); if (im) ctx.drawImage(im, x, y, q, q); } })), i, j => { s.kamon = j; dirty(); G.UI.toast('家紋：' + L[j]); }, { cols: 4, rows: 2 });
    const x = a.x + gw + 14 * z, w = a.x + a.w - x, y = IP.name(L[i], x, a.y + 48 * z, w, '使用中', 22) + 6 * z, im = X.kamonImg(i), by = a.bot; const e = IP.para('旗、陣幕、背旗都會換成這個家紋。', x, y, w, 13, C.sub), q = Math.min(130 * z, by - e - 18 * z, w * .8); if (im && q > 40) { IP.sumi('m_warbanner', x + w / 2, e + 8 * z + q / 2, q); } }
  const inv = id => (G.ITEMS ? G.ITEMS.inv()[id] || 0 : 0), SLN = { hands: '手', body: '胴', charm: '御守', head: '頭' };
  function goods() { const s = X.KS(), pay = (c, f) => () => { if ((s.gk || 0) < c) return G.UI.toast('軍功不足'); s.gk -= c; f(); dirty(); }; if (S.sg === 1) { const KG = G.KZGEAR; return KG ? KG.GK.map(id => { const g = KG.GD[id], has = KG.have(id); return { n: g.n, c: KG.price(id), has, d: g.d, r: [['部位', SLN[g.slot] || '']], ic: (x, y, q) => G.drawIcon && G.drawIcon('slot_' + g.slot, x, y, q), f: () => KG.buy(id), hs: '已擁有' }; }) : []; }
    if (S.sg === 2) { const IT = G.ITEMS && G.ITEMS.IT; return X.JXS.filter(q => IT && IT[q[0]]).map(([id, c]) => ({ n: IT[id].n, c, d: IT[id].d, r: [['持有', String(inv(id))]], ic: (x, y, q) => { const im = X.icImg(IT[id].ic); if (im) ctx.drawImage(im, x, y, q, q); }, f: () => { if (inv(id) >= 99) return G.UI.toast('最多帶 99 個'); pay(c, () => { G.ITEMS.add(id, 1); G.UI.toast('換到了 ' + IT[id].n); })(); } })); }
    return [{ n: '靈紋石', c: X.STONE, d: '用一顆，可以把裝備上的一條靈紋重洗。', r: [['持有', String(s.stone || 0)]], ic: (x, y, q) => G.ECON.MATREG.drawIc('item_gem_whetstone', x + q / 2, y + q / 2, q, 1), f: pay(X.STONE, () => { s.stone = (s.stone || 0) + 1; G.UI.toast('換到了 靈紋石'); }) }].concat(['shield', 'gun', 'ninja', 'samurai'].map(k => ({ n: X.UNIT[k].n + '兵種書', c: X.BOOK[k], has: X.unlocked(k), hs: '已解鎖', d: '不用等章節，直接能帶' + X.UNIT[k].n + '上場。', r: [], ic: (x, y, q) => X.icon(X.UNIT[k].ico, x, y, q, q), f: pay(X.BOOK[k], () => { s.book = s.book || {}; s.book[k] = 1; G.UI.toast(X.UNIT[k].n + ' 解鎖'); }) }))); }
  function shop(a) { if (S.wash) return wash(a); const z = a.z, s = X.KS(), L = goods(), { lw, rx, rw, hy, by } = cols(a), dh = 30 * z * Math.min(1.1, Math.max(1, G.FS0())), y1 = IP.diff(a.x, hy - 14 * z, lw, dh, SG.map(t => ({ t })), S.sg, i => { S.sg = i; S.si[3] = 0; }) + 6 * z; if (!L.length) return; const i = Math.min(S.si[3], L.length - 1), it = L[i]; IP.list('inkarms' + S.sg, a.x, y1, lw, a.bot - y1 - 14 * z, L.map(q => ({ n: q.n.replace('足輕兵種書', '兵種書'), tag: q.has ? q.hs : String(q.c), dim: q.has, icon: q.ic })), i, j => { S.si[3] = j; });
    const ok = !it.has && (s.gk || 0) >= it.c; let y = IP.name(it.n, rx, a.y + 48 * z, rw, it.has ? it.hs : ok ? '可以換' : '軍功不足', 21); y = IP.row('軍功', it.c + '（持有 ' + (s.gk || 0) + '）', rx, y, rw, IP.rh() + 2 * z, ok || it.has ? C.ink : C.red); for (const [k, v] of it.r) y = IP.row(k, v, rx, y, rw, IP.rh() + 2 * z); IP.para(it.d, rx, y + 7 * z, rw, 13.5, C.ink); IP.btns(rx, by, Math.min(rw, 330 * z), [[it.has ? it.hs : '交換', it.has ? null : it.f, ok ? 'main' : 'off']]); }
  /* 靈紋重洗 */
  function wash(a) { const z = a.z, R = G.RPG, s = X.KS(), L = X.runeItems(), { lw, rx, rw, hy, by } = cols(a), top = IP.head('靈紋重洗', a.x, hy, lw, '靈紋石 ' + (s.stone || 0)); if (!L.length) { IP.para('身上和背包都沒有帶靈紋的裝備（傳說以上才有）。', a.x + 8 * z, top + 8 * z, lw, 14, C.sub); return; } const i = Math.min(S.wi, L.length - 1), [it, wh] = L[i]; IP.list('inkwash', a.x, top, lw, a.bot - top - 14 * z, L.map(([q, w]) => ({ n: R.name(q), tag: w, ring: R.QUAL[q.q].c, icon: (x, y, t) => G.drawIcon && G.drawIcon(R.icon ? R.icon(q) : 'slot_' + R.TPL[q.t].slot, x, y, t) })), i, j => { S.wi = j; }); void by;
    let y = IP.name(R.name(it), rx, a.y + 48 * z, rw, wh, 20) + 4 * z; const bw = 78 * z, bh = 34 * z; it.rn.forEach(([id, lv], j) => { const r = G.RUNE.RN[id]; IP.fit('◆ ' + r.n, rx, y + 13 * z, rw - bw - 10 * z, 15, C.ink, 'left', 900); IP.txt('Lv ' + lv, rx + 16 * z, y + 32 * z, 12, C.sub); IP.btn(rx + rw - bw, y + 4 * z, bw, bh, '重洗', () => X.reroll(it, j), (s.stone || 0) > 0 ? 'main' : 'off'); y += 46 * z; IP.line(rx, y - 1, rw); }); IP.para('用一顆靈紋石重洗一條，等級依裝備品質重新決定。', rx, y + 5 * z, rw, 12, C.sub); }
  const page = { icon: 'arms', title: '軍備', pine: false, tabs: () => TB.map((t, i) => ({ t, on: i === S.tab, dot: i === 0 && !!X.needBr(), f: () => { S.tab = i; S.wash = 0; S.pick = null; } })), back: () => { if (S.pick) { S.pick = null; return true; } if (S.wash) { S.wash = 0; return true; } return false; },
    foot: () => { const F = [{ t: '軍功', v: String(X.KS().gk || 0) }, { t: '錢', v: String(d().gold) }]; if (S.tab === 3) F.push(S.wash ? { t: '回商店', f: () => { S.wash = 0; } } : { t: '靈紋重洗', f: () => { S.wash = 1; } }); return F; },
    draw(a) { if (S.pick) return branch(a); [listTab, listTab, crest, shop, listTab][S.tab](a); } };
  /* 開啟：o.pick＝合戰準備時先補選分支 */
  IP.army = o => { o = o || {}; S.tab = o.tab | 0; S.wash = 0; S.pick = o.pick || X.needBr() || null; S.kz = o.kz || 0; IP.open(page); };
})();

/* ==================== 【449】賣出、工坊、研究 ==================== */
(function () {
  const IP = G.INKP, M = G.MENU; if (!IP || !IP.shop || !IP.maga || !G.FORGE || !G.FORGE.X || !G.MAGA) return;
  const C = IP.C, ctx = G.ctx, R = G.RPG, F = G.FORGE, FX = F.X, F2 = G.FORGE2, F3 = G.FORGE3, Q = G.MAGA, X = Q.X, MG = IP.maga, K = Q.K, inv = c => G.UIV2.inv(c);
  const rd = () => R.d(), dirty = G.FN.dirty, num = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ','), toast = t => G.UI.toast(t), S = () => X.S(), fk = () => Math.max(1, G.FS0());
  const st = { sg: 0, ts: 0, cf: 0, op: 'temper', en: 'rnd', cr: 0, jk: 0 };
  const EN = k => (G.ECON ? G.ECON.name(k) : k), eh = k => (G.ECON ? G.ECON.have(k) : 0), icOf = it => (R.icon ? R.icon(it) : R.TPL[it.t].slot === 'weapon' ? 'wpn:' + G.WPN.curId() : 'slot_' + R.TPL[it.t].slot);

  /* ---------- 共用 ---------- */
  /* r3.846.0 wide：選裝備的頁左邊加寬（中間大圖拿掉，圖示列表上就有），名字一行放得下 */
  const cols = (a, wide) => { const z = a.z, c = IP.cols(a), rw = Math.min(a.w - c.lw - 14 * z, Math.max(236 * z, Math.min(318 * z, a.w * .455))), rx = a.x + a.w - rw; return { lw: wide ? Math.max(c.lw, Math.min(400 * z, rx - a.x - 20 * z)) : c.lw, hy: c.hy, rw, rx, mid: rx - a.x - c.lw, by: a.bot - IP.BH() - 4 * z }; };
  /* 中間的大圖：墨暈當底（藥舖、雜貨舖同一種） */
  IP.midPic = (a, lw, rx, draw) => { const z = a.z, mw = rx - a.x - lw; if (mw < 90 * z) return; const s = Math.min(mw * .7, 112 * z), cx = a.x + lw + mw / 2 - 2 * z, cy = a.y + a.h * .52, g = ctx.createRadialGradient(cx, cy, s * .1, cx, cy, s * .85); g.addColorStop(0, 'rgba(60,40,26,.36)'); g.addColorStop(.6, 'rgba(60,40,26,.15)'); g.addColorStop(1, 'rgba(60,40,26,0)'); ctx.fillStyle = g; ctx.fillRect(cx - s, cy - s, s * 2, s * 2); draw(cx - s / 2, cy - s / 2, s); };
  const itPic = (a, c, it) => IP.midPic(a, c.lw, c.rx, (x, y, s) => { if (G.drawIcon) G.drawIcon(icOf(it), x, y, s); });
  const eqRow = it => { const on = Object.values(rd().eq).includes(it); return { n: R.name(it), icon: (x, y, s) => G.drawIcon && G.drawIcon(icOf(it), x, y, s), ring: R.QUAL[it.q].c, tag: on ? '身上' : it.lk ? '鎖' : 'Lv ' + it.lv, tagc: on || it.lk ? C.red : C.sub }; };
  /* 費用：[名稱, 需要, 持有]；不夠＝紅字 */
  const costs = (L, x, y, w, rh) => { for (const [n, v, h] of L) y = IP.row(n, num(v) + '（有 ' + num(h) + '）', x, y, w, rh, h >= v ? C.ink : C.red); return y; };
  const lack = L => L.some(([, v, h]) => h < v);
  /* 前後對照：舊 〉新 */
  const vs = (n, o, t, x, y, w, rh) => { IP.mark('line:' + n, x, y, w, rh); IP.txt(n, x, y + rh / 2 + 1, 13, C.sub); const tw = IP.wid(t, 13.5, 900), z = IP.z; IP.txt(t, x + w, y + rh / 2 + 1, 13.5, C.up, 'right', 900); IP.chev(x + w - tw - 14 * z, y + rh / 2, 3.6 * z, C.sub); IP.txt(o, x + w - tw - 22 * z, y + rh / 2 + 1, 13, C.ink, 'right'); IP.line(x, y + rh - .5, w); return y + rh; };
  /* 可以點的列：右邊有箭頭 */
  const pickRow = (n, v, x, y, w, rh, f, col) => { const z = IP.z; IP.txt(n, x, y + rh / 2 + 1, 13, C.sub); IP.chev(x + w - 6 * z, y + rh / 2, 4 * z, C.red); IP.fit(v, x + w - 15 * z, y + rh / 2 + 1, w - 26 * z - IP.wid(n, 13, 700), 13, col || C.red, 'right', 900); IP.line(x, y + rh - .5, w); M.ui.hit(x - 4 * z, y, w + 8 * z, rh, f); return y + rh; };
  const segs = (c, y, L, cur, set) => IP.diff(c.rx - 4 * IP.z, y, c.rw + 8 * IP.z, 30 * IP.z * Math.min(1.12, fk()), L.map(t => ({ t })), cur, set) + 4 * IP.z;
  const none = (a, t) => IP.txt(t, a.x + a.w / 2, a.y + a.h * .52, 16, C.sub, 'center');
  const affTxt = (it, i) => { const [k, v] = it.aff[i], A = R.AFF[k] || [k, 1, '']; const n = R.affShow ? R.affShow(it, i) : v; return [A[0], '+' + n + A[2] + (R.RT[k] ? ' (' + Math.round(R.rtPct(n) * 10) / 10 + '%)' : '')]; };
  const fst = () => F2.X.fm();

  /* ---------- 賣出 ---------- */
  const B = F2.batch, LVN = ['全部', '比我低 5 級以上', '比我低 10 級以上', '比我低 20 級以上'];
  function sell(a) { F2.X.cfLoad(); const z = a.z, ex = B.ex = B.ex || {}, P = F2.X.pick(), sel = P.filter(it => !ex[it.u]), salv = B.mode === 'salv', val = it => (R.sellValue ? R.sellValue(it) : R.value(it)), g = sel.reduce((p, it) => p + val(it), 0), sn = sel.reduce((p, it) => p + F2.X.stOf(it), 0), rw = Math.max((a.w < 400 * z ? 188 : 214) * z, Math.min(286 * z, a.w * .4)), rx = a.x + a.w - rw, lw = Math.min(a.w - rw - 20 * z, 340 * z), hy = IP.cols(a).hy, by = a.bot - IP.BH() - 4 * z;
    const top = IP.head(salv ? '要分解的裝備' : '要賣掉的裝備', a.x, hy, lw, P.length ? P.length + ' 件' : ''); if (!P.length) IP.para('背包裡沒有符合條件的裝備。', a.x + 10 * z, top + 8 * z, lw - 20 * z, 14, C.sub);
    IP.list('inksell', a.x, top, lw, a.bot - top - 14 * z, P.map(it => ({ n: R.name(it), mark: ex[it.u] ? 0 : 1, col: inv(R.QUAL[it.q].c), dim: !!ex[it.u], tag: (lw < 210 * z ? '' : 'Lv ' + it.lv + '　') + num(val(it)) + ' 錢' })), -1, i => { const u = P[i].u; if (ex[u]) delete ex[u]; else ex[u] = 1; B.arm = B.one = 0; });
    const arm = B.one && G.t - B.one < 240, qn = [0, 1, 2, 3, 4, 5].filter(q => B.q[q]).map(q => R.QUAL[q].n).join('、') || '沒有選', sl = R.SLOT.filter(k => B.sl[k]).map(k => R.SLOTN[k]).join('、') || '全部', cf = () => { st.cf = 1; M.scroll.inkcf = 0; };
    const y0 = IP.name(salv ? '分解裝備' : '出售裝備', rx, a.y + 48 * z, rw, sel.length + ' 件', 21); IP.scroll('inkselr', rx, y0, rw, by - y0 - 4 * z, y => { const rh = IP.rh() + z; y = IP.row('可以拿到', num(g) + ' 錢', rx, y, rw, rh, C.up); if (salv) y = IP.row('精煉石', '+' + sn, rx, y, rw, rh, C.up); const hi = sel.filter(it => it.q >= 4).length; if (hi) y = IP.row('含傳說、神話', hi + ' 件', rx, y, rw, rh, C.red); y = pickRow('品質', qn, rx, y, rw, rh, cf, C.ink); y = pickRow('等級', LVN[B.lv], rx, y, rw, rh, cf, C.ink); y = pickRow('部位', sl, rx, y, rw, rh, cf, C.ink); const o = [B.weak && '只選比身上弱的', B.set && '含套裝', B.en && '含強化過的'].filter(Boolean).join('、'); if (o) y = pickRow('其他', o, rx, y, rw, rh, cf, C.ink); return y; });
    IP.btns(rx, by, rw, [[arm ? '再按一次確認' : (salv ? '分解' : '賣出') + (sel.length ? ' ' + sel.length + ' 件' : ''), () => { if (!sel.length) return toast('沒有勾選裝備'); if (!arm) { B.one = G.t; return; } B.one = 0; F2.only = sel; try { F2.X.doBatch(1); } finally { F2.only = null; } B.ex = {}; }, sel.length ? 'main' : 'off']]); }
  /* 出售條件 */
  function cond(a) { const z = a.z, d = rd(), tog = (o, k) => { o[k] = !o[k]; B.arm = B.one = 0; }, rows = [
      { n: '換成', o: ['錢', '精煉石'], on: j => (B.mode === 'salv' ? 1 : 0) === j, set: j => { B.mode = j ? 'salv' : 'sell'; } },
      { n: '品質', o: R.QUAL.slice(0, 6).map(q => q.n), on: j => !!B.q[j], set: j => tog(B.q, j) },
      { n: '等級', o: ['全部', '低 5 級', '低 10 級', '低 20 級'], on: j => B.lv === j, set: j => { B.lv = j; } },
      { n: '部位', o: ['全部'].concat(R.SLOT.map(k => R.SLOTN[k])), on: j => (j ? !!B.sl[R.SLOT[j - 1]] : !R.SLOT.some(k => B.sl[k])), set: j => { if (j) tog(B.sl, R.SLOT[j - 1]); else B.sl = {}; } },
      { n: '只選比身上弱的', o: ['否', '是'], on: j => !!B.weak === !!j, set: j => { B.weak = !!j; } }, { n: '含套裝', o: ['否', '是'], on: j => !!B.set === !!j, set: j => { B.set = !!j; } }, { n: '含強化過的', o: ['否', '是'], on: j => !!B.en === !!j, set: j => { B.en = !!j; } },
      { n: '背包滿了自動賣凡品、良品', o: ['否', '是'], on: j => !!d.autoSell === !!j, set: j => { d.autoSell = !!j; dirty(); } }];
    const hy = Math.max(a.y + 14 * z, a.brush(a.x + 14 * z) - 2), W = Math.min(a.w, 620 * z), top = IP.head((B.mode === 'salv' ? '分解' : '出售') + '條件', a.x, hy, W, '符合 ' + F2.X.pick().length + ' 件'), vh0 = a.bot - top - 8 * z, RH = Math.max(30 * z, 27 * G.FS(), Math.min(36 * z, vh0 / rows.length)), vh = rows.length * RH > vh0 + 1 ? Math.floor((vh0 + 1) / RH) * RH : vh0, off = M.ui.scrollArea('inkcf', a.x, top, a.w, vh, rows.length * RH); M.ui.clip(a.x - 6 * z, top, a.w + 8 * z, vh);
    const nwOf = r => Math.min(IP.wid(r.n, 15, 700), W * .5), iwOf = r => Math.min(70 * z * Math.max(1, G.FS0() * .95), (W - 26 * z - Math.max(nwOf(r), 40 * z)) / r.o.length), os = Math.min(...rows.map(r => IP.same(r.o.map(String), iwOf(r) - 7 * z, 14, 900, 8.5)));
    rows.forEach((r, k) => { const y = top + off + k * RH, cy = y + RH / 2, n = r.o.length, nw = nwOf(r), iw = iwOf(r); if (y > top + vh || y + RH < top) return; IP.fit(r.n, a.x + 12 * z, cy + 1, nw, 15, C.ink, 'left', 700); IP.line(a.x + 4 * z, y + RH - .5, W);
      r.o.forEach((o, j) => { const x = a.x + W - (n - j) * iw, on = r.on(j); if (on) IP.brush('red', x, cy - RH * .4, iw - 2 * z, RH * .8, Math.min(16 * z, iw * .28), ''); IP.fit(o, x + iw / 2 - z, cy + 1, iw - 7 * z, os, on ? C.cream : C.sub, 'center', on ? 900 : 700, 8.5); M.ui.hit(x, y, iw, RH, () => { r.set(j); B.ex = {}; B.arm = B.one = 0; F2.X.cfSave(); }); }); }); ctx.restore(); IP.more(a.x + W / 2, top + vh + 4 * z, -off + vh < rows.length * RH - 4); }

  /* ---------- 工坊：強化 ---------- */
  const allEq = () => { const d = rd(); return R.SLOT.map(k => d.eq[k]).filter(Boolean).concat(d.bag); }, SG = ['強化', '打孔', '銘刻', '移轉'];
  function strong(a) { const z = a.z, d = rd(), c = cols(a, 1), { rx, rw, lw } = c, all = allEq(); if (!all.length) return none(a, '還沒有裝備'); let L = FX.itemsOf(); if (!F.sel || !all.includes(F.sel)) F.sel = L[0] || all[0]; const it = F.sel, xf = st.sg === 3, s = S();
    if (st.sg === 1 && s.pk) { const SK = X.mtSocks({ k: 'eq', it }), q = SK[s.ms]; if (q && q.st === 'open') return MG.picker(a, { k: 'eq', it }, SK, q.g, true); s.pk = 0; }
    if (xf) { L = d.bag.filter(o => o !== it && !o.lk && o.aff && o.aff.length); if (!L.includes(F.src)) F.src = null; }   /* 素材會消失：不自動選；鎖定的不列 */
    const top = IP.head(xf ? '選素材' : '裝備', a.x, c.hy, lw, L.length + ' 件'), cur = L.indexOf(xf ? F.src : it); if (!L.length) IP.para(xf ? '背包裡沒有能當素材的裝備' : '這個部位沒有裝備', a.x + 8 * z, top + 8 * z, lw - 16 * z, 13.5, C.sub);
    IP.list(xf ? 'inkfgx' : 'inkfg', a.x, top, lw, a.bot - top - 14 * z, L.map(eqRow), cur, i => { if (xf) F.src = L[i]; else { F.sel = L[i]; s.ms = 0; s.pk = 0; } });
    const q = R.QUAL[it.q], y0 = segs(c, IP.name(R.name(it), rx, a.y + 48 * z, rw, q.n, 19, inv(q.c)), SG, st.sg, i => { st.sg = i; s.pk = 0; s.ms = 0; }), rh = IP.rh(); [up, sock, carve, xfer][st.sg](a, c, it, y0, rh); }
  function up(a, c, it, y0, rh) { const z = a.z, d = rd(), { rx, rw, by } = c, f = fst(), en = it.en || 0, n = en + 1, cap = en >= F.enCap(), e = FX.enCost(it), r = FX.enRate(it), ns = R.itemStats(it), nx = R.itemStats(Object.assign({}, it, { en: Math.min(n, 50) }));
    const b0 = R.itemStats(Object.assign({}, it, { en: 0, sock: [], aff: [] })), ks = ['atk', 'def', 'hp'].filter(k => b0[k]), nf = v => num(v >= 100 ? v : Math.round((v || 0) * 10) / 10);
    const CL = [['錢', e.g, d.gold]].concat(Object.keys(e.m || {}).map(m => [R.MATS[m].n, e.m[m], d.mats[m] || 0])); if (e.st) CL.push(['精煉石', e.st, f.stone || 0]); for (const m in e.dm || {}) CL.push([EN(m), e.dm[m], eh(m)]);
    const MS = { 10: '勾玉孔 +1', 20: '極壹・靈紋 +1', 30: '勾玉孔 +1', 40: '極貳', 50: '神鍛' }, nm = [10, 20, 30, 40, 50].find(v => v > en);
    IP.scroll('inkup' + it.u, rx, y0, rw, by - y0 - 4 * z, y => { if (cap) { y = IP.row('強化上限', '+' + F.enCap(), rx, y, rw, rh, C.red); for (const k of ks) y = IP.row(R.STATN[k], nf(ns[k]), rx, y, rw, rh); if (F.enCap() >= 50) return IP.para('已強化到頂', rx, y + 5 * z, rw, 12.5, C.sub); y = IP.sec('通關後提高上限', '', rx, y + 5 * z, rw); for (const [t, v] of [['困難', 30], ['修羅', 40], ['無間', 50]]) if (v > F.enCap()) y = IP.row(t, '+' + v, rx + 14 * z, y, rw - 14 * z, rh, C.sub); return y; }
      y = vs('強化', '+' + en, '+' + n, rx, y, rw, rh); for (const k of ks) y = vs(R.STATN[k], nf(ns[k]), nf(nx[k]), rx, y, rw, rh); y = IP.row('成功率', Math.round(r * 100) + '%' + (n > 20 ? '（失敗掉 1 級）' : ''), rx, y, rw, rh, r < .5 ? C.red : C.ink); y = costs(CL, rx, y, rw, rh);
      for (const [key, t, v] of [['useG', '保護符', f.guard || 0], ['useL', '幸運符', f.luck || 0]]) { const on = F2[key] && v > 0; y = pickRow(t + '　' + v + ' 張', !v ? '沒有' : on ? '使用' : '不用', rx, y, rw, rh, () => { if (!v) return toast(t + '：鍛冶舖有賣'); F2[key] = !F2[key]; }, on ? C.up : C.sub); }
      if (nm) y = IP.row('強化到 +' + nm, MS[nm], rx, y, rw, rh, C.sub); return y; });
    IP.btns(rx, by, rw, [[it.lk ? '解除鎖定' : '鎖定', () => { it.lk = !it.lk; dirty(); }], [cap ? '已達上限' : '強化到 +' + n, () => F.enhance(it), cap || lack(CL) ? 'off' : 'main']]); }
  function sock(a, c, it, y0, rh) { const z = a.z, d = rd(), s = S(), { rx, rw, by } = c, SK = X.mtSocks({ k: 'eq', it }), n = SK.length; if (!(s.ms < n)) s.ms = 0; const q = SK[s.ms], g = q && q.g, loc = { w: 'eq', it, i: s.ms }, cw = Math.min(56 * z, rw / Math.max(5, n)), r = cw * .4; let y = y0 + 2 * z;
    SK.forEach((o, i) => { const cx = rx + (i + .5) * cw, cy = y + r + 2 * z, on = i === s.ms; ctx.save(); if (o.st !== 'open') ctx.globalAlpha *= on ? .85 : .5; IP.disc(cx, cy, r, on, o.g ? R.QUAL[o.g.q].c : null); if (o.g) MG.gem(o.g, cx, cy, r * 1.55); else IP.txt(o.st === 'open' ? '空' : o.st === 'drill' ? '未開' : '錐', cx, cy + 1, o.st === 'open' ? 13 : 11, '#D8C49A', 'center', 900); ctx.restore(); M.hits.push({ x: cx - cw / 2, y: cy - r - 3 * z, w: cw, h: r * 2 + 6 * z, f: () => { s.ms = i; } }); }); y += r * 2 + 9 * z; IP.line(rx, y, rw); y += 4 * z;
    if (q.st === 'open') { if (g) { IP.fit(Q.gName(g), rx, y + 12 * z, rw, 15.5, inv(R.QUAL[g.q].c), 'left', 900); y += 23 * z; IP.scroll('inksk' + it.u + s.ms, rx, y, rw, by - y - 4 * z, t => MG.body(g, rx, t, rw, null, true)); } else IP.para('空孔', rx, y + 4 * z, rw, 13.5, C.sub); const P = () => { s.pk = 1; s.mpg = null; M.scroll.inkpk = 0; }; IP.btns(rx, by, rw, g ? [['卸下　' + X.unCost(g) + ' 錢', () => Q.sockOut(loc)], ['換一顆', P, 'main']] : [['挑勾玉', P, 'main']]); return; }
    if (q.st === 'drill') { const CL = [['錢', 200 * ((it.sock || []).length + 1), d.gold], ['妖玉', 1, d.yg || 0]]; y = costs(CL, rx, y, rw, rh); IP.btns(rx, by, rw, [['打孔', () => { F.drill(it); s.ms = Math.max(0, (it.sock || []).length - 1); }, lack(CL) ? 'off' : 'main']]); return; }
    const w = X.have('awl'); y = IP.row('穿玉錐', '1（有 ' + w + '）', rx, y, rw, rh, w ? C.ink : C.red); y = IP.row('孔數上限', '6', rx, y, rw, rh); IP.row('穿玉錐來源', '隱藏頭目、砂狐', rx, y, rw, rh); IP.btns(rx, by, rw, [['用穿玉錐開孔', () => { if (w > 0) X.useAwl(it); else toast('要有穿玉錐才能多開一孔'); }, w ? 'main' : 'off']]); }
  function carve(a, c, it, y0, rh) { const z = a.z, d = rd(), { rx, rw, by } = c, A = it.aff || []; if (!A.length) { IP.para('這件裝備沒有詞條。', rx, y0 + 5 * z, rw, 13.5, C.sub); IP.btns(rx, by, rw, [['重抽詞條', null, 'off']]); return; } const LK = FX.lockOf(it), e = F.rerollCost(it), CL = [['錢', e.g, d.gold]]; if (e.y) CL.push(['妖玉', e.y, d.yg || 0]);
    IP.scroll('inkcv' + it.u, rx, y0, rw, by - y0 - 4 * z, y => { A.forEach((_, i) => { const [n, v] = affTxt(it, i), on = LK.includes(i), sw = (on ? IP.seal('鎖', rx + rw, y + rh / 2) : (IP.txt('鎖', rx + rw - 5 * z, y + rh / 2 + 1, 11.5, C.dim, 'right'), IP.wid('鎖', 11.5, 700) + 10 * z)) + 7 * z; IP.fit(n, rx, y + rh / 2 + 1, rw * .5, 13, on ? C.red : C.sub, 'left', on ? 900 : 700); IP.txt(v, rx + rw - sw, y + rh / 2 + 1, 13, C.ink, 'right'); IP.line(rx, y + rh - .5, rw); M.ui.hit(rx - 4 * z, y, rw + 8 * z, rh, () => { const T = FX.lockOf(it), k = T.indexOf(i); if (k >= 0) T.splice(k, 1); else if (T.length + 1 >= A.length) return toast('至少要留一條不鎖'); else T.push(i); it.locks = T; delete it.lock; dirty(); }); y += rh; }); return costs(CL, rx, y, rw, rh); });
    IP.btns(rx, by, rw, [[LK.length ? '重抽沒鎖的' : '重抽詞條', () => F.reroll(it), lack(CL) ? 'off' : 'main']]); }
  function xfer(a, c, it, y0, rh) { const z = a.z, d = rd(), { rx, rw, by } = c, s = F.src, A = it.aff || [], CL = [['妖玉', 3, d.yg || 0]]; if (!A.length) { IP.para('沒有詞條，不能移轉', rx, y0 + 5 * z, rw, 13.5, C.sub); return; } let w = 0; A.forEach((q, i) => { if (q[1] / R.AFF[q[0]][1] < A[w][1] / R.AFF[A[w][0]][1]) w = i; }); const o = affTxt(it, w), t = s && s.aff.length ? affTxt(s, 0) : null;
    IP.scroll('inkxf' + it.u, rx, y0, rw, by - y0 - 4 * z, y => { y = IP.row('素材', s ? R.name(s) : '左邊選一件', rx, y, rw, rh, s ? C.ink : C.red); y = IP.row('換掉', o[0] + ' ' + o[1], rx, y, rw, rh, C.red); y = IP.row('換上', t ? t[0] + ' ' + t[1] : '—', rx, y, rw, rh, C.up); y = costs(CL, rx, y, rw, rh); return IP.para('素材會消失', rx, y + 5 * z, rw, 12.5, C.sub); });
    IP.btns(rx, by, rw, [['移轉', () => { if (!s) return toast('先從左邊選素材'); F.transfer(it, s); }, !s || lack(CL) ? 'off' : 'main']]); }

  /* ---------- 工坊：鍛鍊 ---------- */
  function temper(a) { const z = a.z, d = rd(), c = cols(a, 1), { rx, rw, lw, by } = c, L = F3.X.items(); if (!L.length) return none(a, '沒有帶詞條的裝備'); if (!L.includes(F3.sel)) { F3.sel = L[0]; F3.ai = 0; } const it = F3.sel, f = fst(), top = IP.head('裝備', a.x, c.hy, lw, L.length + ' 件'); IP.list('inktp', a.x, top, lw, a.bot - top - 14 * z, L.map(eqRow), L.indexOf(it), i => { F3.sel = L[i]; F3.ai = 0; });
    const q = R.QUAL[it.q], y0 = segs(c, IP.name(R.name(it), rx, a.y + 48 * z, rw, q.n, 19, inv(q.c)), ['淬鍊', '重鑄', '洗鍊', '覺醒'], st.ts, i => { st.ts = i; }), rh = IP.rh(), i = Math.min(F3.ai, it.aff.length - 1), lv = (it.aq || [])[i] || 0, one = st.ts < 2, tc = F3.tCost(it, i), wc = F3.wCost(it), ac = F3.aCost(it), stone = f.stone || 0;
    const M4 = [{ L: [['錢', tc.g, d.gold], ['精煉石', tc.st, stone]], t: lv >= 5 ? '已淬鍊到最高' : '這條詞條的數值 +10%。' + (lv >= 3 ? '失敗會掉 1 級。' : ''), b: lv >= 5 ? '已淬鍊到頂' : '淬鍊到 ' + (lv + 1) + ' 級', ok: lv < 5, f: () => F3.temper(it, i) },
      { L: [['妖玉', 2, d.yg || 0]], t: '換成另一種詞條，淬鍊歸零', b: '重鑄這一條', ok: 1, f: () => F3.recast(it, i) }, { L: [['錢', wc.g, d.gold], ['精煉石', wc.st, stone]], t: '所有詞條的數值重抽', b: '洗鍊整件', ok: 1, f: () => F3.wash(it) },
      { L: [['錢', ac.g, d.gold], ['妖玉', ac.y, d.yg || 0]], t: it.aw ? '已覺醒' : it.q < 3 ? '稀品以上才能覺醒' : '多一條詞條，每件只有一次。', b: it.aw ? '已覺醒' : '覺醒', ok: !it.aw && it.q >= 3, f: () => F3.awaken(it) }][st.ts];
    IP.scroll('inktp' + it.u, rx, y0, rw, by - y0 - 4 * z, y => { const as = IP.same(it.aff.map((_, k) => affTxt(it, k).join(' ')), rw - 25.5 * z - 20 * z - 18 * z, 13.5, 900, 10); it.aff.forEach((_, k) => { const [n, v] = affTxt(it, k), on = one && k === i, l = (it.aq || [])[k] || 0, pr = 3.6 * z, pw = 5 * (pr * 2 + 1.5 * z); if (on) IP.brush('red', rx - 7 * z, y + z, rw + 10 * z, rh - 2 * z, 22 * z, ''); else IP.line(rx, y + rh - .5, rw); IP.fit(n + ' ' + v, rx + 4 * z, y + rh / 2 + 1, rw - pw - 20 * z, as, on ? C.cream : C.ink, 'left', on ? 900 : 700); for (let p = 0; p < 5; p++) { const px = rx + rw - 8 * z - pw + p * (pr * 2 + 1.5 * z) + pr; ctx.save(); if (p >= l) ctx.globalAlpha *= on ? .42 : .28; IP.dia(px, y + rh / 2, pr, on ? '#FFD98A' : '#B98A2E'); ctx.restore(); } if (one) M.ui.hit(rx - 6 * z, y, rw + 10 * z, rh, () => { F3.ai = k; }); y += rh; });
      y = IP.para(M4.t, rx, y + 5 * z, rw, 12.5, C.sub) + 3 * z; if (st.ts === 0 && lv < 5) y = IP.row('成功率', Math.round(F3.X.QRATE[lv + 1] * 100) + '%', rx, y, rw, rh); return M4.ok ? costs(M4.L, rx, y, rw, rh) : y; });
    IP.btns(rx, by, rw, [[M4.b, M4.f, !M4.ok || lack(M4.L) ? 'off' : 'main']]); }

  /* ---------- 工坊：打造 ---------- */
  const AFK = () => ['atk', 'def', 'hp', 'crit', 'critD', 'cdr', 'ls'].filter(k => R.AFF[k]), nEq = k => Object.values(rd().eq).filter(it => it && it.set === k).length;
  function craft(a) { const z = a.z, d = rd(), c = cols(a), { rx, rw, lw, by } = c, SK = Object.keys(R.SETS), k = F.cset, s = R.SETS[k], op = FX.setOpen(k), n = nEq(k), sl = R.SLOT[F.cs], e = F.craftCost(), top = IP.head('套裝', a.x, c.hy, lw, '身上件數'); IP.list('inkcs', a.x, top, lw, a.bot - top - 14 * z, SK.map(q => { const o = FX.setOpen(q), m = nEq(q); return { n: R.SETS[q].n, dim: !o, tag: o ? m + '／4' : '第 ' + FX.setCh(R.SETS[q]) + ' 章', tagc: m >= 2 ? C.up : C.sub }; }), SK.indexOf(k), i => { F.cset = SK[i]; });
    const tk = Object.keys(R.TPL).filter(t => R.TPL[t].slot === sl), tp = tk.length ? tk.reduce((p, t) => (Math.abs((R.TPL[t].lv || 1) - d.lv) < Math.abs((R.TPL[p].lv || 1) - d.lv) ? t : p), tk[0]) : null; if (tp) itPic(a, c, { t: tp, q: F.cq, lv: d.lv, set: k, aff: [] });
    const CL = [['錢', e.g, d.gold], ['妖玉', e.y, d.yg || 0]].concat(Object.keys(e.m).map(m => [R.MATS[m].n, e.m[m], d.mats[m] || 0])).concat(Object.keys(e.dm).map(m => [FX.DMN[m], e.dm[m], FX.dmS()[m] || 0])), q = R.QUAL[F.cq], y0 = IP.name(s.n + '・' + R.SLOTN[sl], rx, a.y + 48 * z, rw, q.n + '以上', 20, inv(q.c)), rh = IP.rh();
    IP.scroll('inkcr' + k, rx, y0, rw, by - y0 - 4 * z, y => { y = IP.row('詞條', q.aff + ' 條' + (F.caff ? '，必有' + R.AFF[F.caff][0] : '，隨機'), rx, y, rw, rh); y = costs(CL, rx, y, rw, rh) + 5 * z; y = IP.sec('2 件效果' + (n >= 2 ? '（生效中）' : ''), s.d2, rx, y, rw, n >= 2 ? C.up : C.ink, 12.5); return IP.sec('4 件效果' + (n >= 4 ? '（生效中）' : ''), s.d4, rx, y, rw, n >= 4 ? C.up : C.ink, 12.5); });
    IP.btns(rx, by, rw, [[op ? '打造' : '第 ' + FX.setCh(s) + ' 章開放', () => F.craft(), !op || lack(CL) ? 'off' : 'main']]); }

  /* ---------- 研究：鑑定、勾玉研究 ---------- */
  const unPic = (a, rx) => { const w = rx - a.x - 10 * a.z, s = Math.min(w * .62, a.h * .62, 180 * a.z), cx = a.x + w * .54, cy = a.y + a.h * .5, g = ctx.createRadialGradient(cx, cy, s * .1, cx, cy, s * .8); g.addColorStop(0, 'rgba(60,40,26,.3)'); g.addColorStop(1, 'rgba(60,40,26,0)'); ctx.fillStyle = g; ctx.fillRect(cx - s, cy - s, s * 2, s * 2); if (!(G.ICO && G.ICO.drawC('gem_unpurified', cx, cy, s))) X.mag(cx, cy, s * .4, '#5a5560', false); };
  const wide = a => { const rw = Math.max(236 * a.z, Math.min(330 * a.z, a.w * .5)); return { rw, rx: a.x + a.w - rw, by: a.bot - IP.BH() - 4 * a.z }; };
  function look(a) { const z = a.z, m = Q.data(), n = m.un.length, { rw, rx, by } = wide(a), rh = IP.rh() + 2 * z; unPic(a, rx); let y = IP.name('未淨化勾玉', rx, a.y + 48 * z, rw, n + ' 顆', 22); y = IP.row('玉匣', m.inv.length + '／' + X.CAP, rx, y, rw, rh, m.inv.length >= X.CAP ? C.red : C.ink); y = IP.row('玉屑', num(m.dust || 0), rx, y, rw, rh); IP.para(n ? '「黑殼底下是什麼，敲開才知道。」' : '「沒帶黑勾玉來？打妖怪的時候留意一下。」', rx, y + 8 * z, rw, 13.5, C.sub);
    IP.btns(rx, by, rw, [['1 顆', () => X.reveal(1), n ? 'sub' : 'off'], ['10 顆', () => X.reveal(10), n ? 'sub' : 'off'], ['全部鑑定', () => X.reveal(9999), n ? 'main' : 'off']]); }
  function study(a) { const z = a.z, m = Q.data(), r = X.rs(), n = m.un.length, { rw, rx, by } = wide(a), rh = IP.rh() + 2 * z; unPic(a, rx); let y = IP.name('未淨化勾玉', rx, a.y + 48 * z, rw, n + ' 顆', 22); if (r.q) { const v = Math.min(X.RN, r.n); y = IP.row('已經交給砂狐', v + '／' + X.RN, rx, y, rw, rh); ctx.fillStyle = 'rgba(110,74,48,.25)'; ctx.fillRect(rx, y + 7 * z, rw, 4 * z); ctx.fillStyle = C.red; ctx.fillRect(rx, y + 7 * z, rw * v / X.RN, 4 * z); y += 17 * z; }
    IP.para(r.q ? (n ? '「又帶來了？放著，我一顆一顆看。」' : '「身上沒有了？打怪的時候留意一下，牠們身上常帶著。」') : '「你身上那些黑色的勾玉……能借我看看嗎？我想研究一下。」', rx, y + 8 * z, rw, 13.5, C.sub); IP.btns(rx, by, rw, [r.q ? ['交出', () => { if (n) X.hand(); else toast('身上沒有未淨化勾玉'); }, n ? 'main' : 'off'] : ['借給砂狐', X.accept, 'main']]); }

  /* ---------- 研究：精煉、刻印 ---------- */
  const OPN = { temper: '淬鍊', rank: '升品', wash: '洗詞綴', pure: '純化', fuse: '合成', seal: '轉銘' }, OPL = Object.keys(OPN);
  const gemCost = c => Object.keys(c).filter(k => c[k]).map(k => (k === 'g' ? ['錢', c.g, rd().gold] : [X.isDM(k) ? EN(k) : k === 'dust' ? '玉屑' : k === 'yg' ? '妖玉' : X.ITEMS[k][0], c[k], X.hv(k)]));
  function gems() { const s = S(), m = Q.data(), E = []; if (s.inc) { Q.heroItems().forEach(it => (it.sock || []).forEach(g => g && E.push(g))); X.pIds().forEach(id => X.pGems(id).forEach(g => g && E.push(g))); } return X.sorted(E, 0).concat(X.sorted(m.inv, s.so)); }
  function gemPage(a, key, title) { const z = a.z, s = S(), L = gems(), c = MG.cols(a), top = IP.head(title, a.x, c.hy, c.lw, L.length + ' 顆'); if (!L.length) { IP.para('還沒有勾玉', a.x + 8 * z, top + 8 * z, c.lw - 16 * z, 14, C.sub); return null; } let i = L.indexOf(s.sel); if (i < 0) i = 0; const g = s.sel = L[i]; MG.gemGrid(key, a, top, c.lw, L, i, j => { s.sel = L[j]; s.pe = null; s.src = null; }); c.y = IP.name(Q.gName(g), c.rx, a.y + 48 * z, c.rw, X.TN[g.t] + '階', 18, inv(R.QUAL[g.q].c)); c.g = g; return c; }
  function refine(a) { const c = gemPage(a, 'inkrf', '選勾玉'); if (!c) return; const z = a.z, s = S(), { g, rx, rw, by } = c, rh = IP.rh(), oi = OPL.indexOf(st.op), sg = (y, o) => IP.diff(rx - 4 * z, y, rw + 8 * z, 27 * z * Math.min(1.12, fk()), OPL.slice(o, o + 3).map(k => ({ t: OPN[k] })), oi - o, i => { st.op = OPL[o + i]; }); let y1 = sg(sg(c.y, 0), 3) + 3 * z; const srcs = Q.data().inv.filter(q => q.m && q !== g); if (!srcs.includes(s.src)) s.src = srcs[0] || null; const o = X.OPS[st.op], ok = o.ok(g), CL = gemCost(o.c(g)), lo = X.locate(g);
    IP.scroll('inkrf' + st.op, rx, y1, rw, by - y1 - 4 * z, y => { y = IP.para(Q.gMain(g), rx, y, rw, 13, C.ink, 0, 900) + 2 * z; if (st.op === 'seal' && srcs.length) y = pickRow('來源', Q.gName(s.src), rx, y, rw, rh, () => { s.src = srcs[(srcs.indexOf(s.src) + 1) % srcs.length]; }); y = IP.para(o.d(g), rx, y, rw, 12.5, C.sub) + 3 * z; if (o.rate && ok) y = IP.row('成功率', Math.round(o.rate(g) * 100) + '%' + ((g.lv || 0) >= 3 ? '（失敗掉 1 級）' : ''), rx, y, rw, rh); if (ok) y = costs(CL, rx, y, rw, rh); if (st.op === 'temper' && (g.lv || 0) >= 3 && ok) y = IP.row('護玉符', X.have('guard') ? '有 ' + X.have('guard') + '，失敗不掉級' : '沒有', rx, y, rw, rh, X.have('guard') ? C.up : C.sub); if (lo && lo.w !== 'inv') y = IP.para(X.locTxt(lo), rx, y + 3 * z, rw, 12, C.dim); return y; });
    IP.btns(rx, by, rw, [[ok ? OPN[st.op] : '現在不能' + OPN[st.op], ok ? () => X.runOp(st.op, g) : null, ok && !lack(CL) ? 'main' : 'off']]); }
  function engrave(a) { const c = gemPage(a, 'inkeg', '選勾玉'); if (!c) return; const z = a.z, s = S(), { g, rx, rw, by } = c, rh = IP.rh(), no = X.noSeal(g), pk = st.en === 'pick', o = X.ENG[st.en], CL = gemCost(o.c()); let y = segs({ rx, rw }, c.y, ['隨機刻印', '指定刻印'], pk ? 1 : 0, i => { st.en = i ? 'pick' : 'rnd'; }); if (no) { IP.para('福系、器魂不能刻印', rx, y + 5 * z, rw, 13.5, C.sub); IP.btns(rx, by, rw, [['刻印', null, 'off']]); return; }
    if (pk) { const n = X.ELS.length, cw = Math.min(54 * z, rw / n), r = cw * .4; X.ELS.forEach((k, i) => { const cx = rx + (i + .5) * cw, cy = y + r + 3 * z, me = k === g.el, on = s.pe === k; ctx.save(); if (me) ctx.globalAlpha *= .4; IP.disc(cx, cy, r, on); if (!X.elIco(k, cx, cy, r * 1.5)) IP.txt(K[k][1], cx, cy + 1, 14, C.cream, 'center', 900); ctx.restore(); if (!me) M.hits.push({ x: cx - cw / 2, y: cy - r - 3 * z, w: cw, h: r * 2 + 6 * z, f: () => { s.pe = on ? null : k; } }); }); y += r * 2 + 10 * z; IP.line(rx, y, rw); y += 3 * z; }
    IP.scroll('inkeg' + st.en, rx, y, rw, by - y - 4 * z, t => { t = IP.row('目前', g.el ? K[g.el][1] + '印' : '沒有印', rx, t, rw, rh); if (pk) t = IP.row('刻上', s.pe ? K[s.pe][1] + '印' : '上面選一個', rx, t, rw, rh, s.pe ? C.up : C.red); t = costs(CL, rx, t, rw, rh); if (!pk) t = IP.para(o.d(g) + '。', rx, t + 5 * z, rw, 12.5, C.sub); return IP.para('同屬性 2 顆傷害提升、4 顆武器帶屬性、6 顆追加攻擊。', rx, t + 4 * z, rw, 12.5, C.sub); });
    IP.btns(rx, by, rw, [['刻印', () => { if (pk && !s.pe) return toast('先選一個屬性'); X.engrave(st.en, g, s.pe); }, (pk && !s.pe) || lack(CL) ? 'off' : 'main']]); }

  /* ---------- 研究：製作 ---------- */
  function make(a) { const z = a.z, d = rd(), m = Q.data(), c = cols(a), { rx, rw, lw, by } = c, ks = Object.keys(X.RECIPE), i = Math.min(st.cr, ks.length - 1), k = ks[i], r = X.RECIPE[k], ic = (q, x, y, s) => G.ICO && G.ICO.drawC(G.ICO.item(q), x + s / 2, y + s / 2, s), top = IP.head('勾玉道具', a.x, c.hy, lw, '持有'); IP.list('inkmk', a.x, top, lw, a.bot - top - 14 * z, ks.map(q => ({ n: X.ITEMS[q][0], tag: String(X.have(q)), icon: (x, y, s) => ic(q, x, y, s) })), i, j => { st.cr = j; }); IP.midPic(a, lw, rx, (x, y, s) => ic(k, x, y, s));
    const CL = [['玉屑', r.dust, m.dust || 0]].concat(Object.keys(r.m || {}).map(q => [R.MATS[q].n, r.m[q], d.mats[q] || 0])).concat(Object.keys(r.dm || {}).map(q => [EN(q), r.dm[q], eh(q)])).concat(r.y ? [['妖玉', r.y, d.yg || 0]] : []).concat(r.g ? [['錢', r.g, d.gold]] : []), y0 = IP.name(X.ITEMS[k][0], rx, a.y + 48 * z, rw, '持有 ' + X.have(k), 21), rh = IP.rh() + z; IP.scroll('inkmk' + k, rx, y0, rw, by - y0 - 4 * z, y => { y = IP.para(X.ITEMS[k][1], rx, y, rw, 13, C.sub) + 3 * z; y = costs(CL, rx, y, rw, rh); return y; });
    IP.btns(rx, by, rw, [['製作 5 個', () => X.make(k, 5), X.rcOk(r, 5) ? 'sub' : 'off'], ['製作', () => X.make(k, 1), X.rcOk(r, 1) ? 'main' : 'off']]); }

  /* ---------- 研究：神器喚醒 ---------- */
  function wake(a) { const J = G.NG2 && G.NG2.X; if (!J) return; const z = a.z, c = cols(a), { rx, rw, lw, by } = c, n = G.NG2.unN(), i = Math.min(st.jk, J.JK.length - 1), k = J.JK[i], t = J.target(k), done = J.done(k), top = IP.head('三神器', a.x, c.hy, lw); IP.list('inkjg', a.x, top, lw, a.bot - top - 14 * z, J.JK.map(q => ({ n: J.JN[q], dim: !J.has(q), tag: !J.has(q) ? '沒有' : J.target(q) ? '沉睡' : '已喚醒', tagc: J.has(q) && !J.target(q) ? C.up : C.sub })), i, j => { st.jk = j; }); if (t) itPic(a, c, t);
    const y0 = IP.name((done && !t ? '真・' : '') + J.JN[k], rx, a.y + 48 * z, rw, !J.has(k) ? '沒有' : t ? '沉睡' : '已喚醒', 21), CL = [['未淨化勾玉', J.COST, n]]; let y = t ? costs(CL, rx, IP.row('喚醒後', '詞條數值 +60%', rx, y0, rw, IP.rh() + 2 * z, C.up), rw, IP.rh() + 2 * z) : y0; IP.para(!J.has(k) ? '' : t ? '「要喚醒哪一件神器沉睡的力量？」' : '「它現在是醒著的。別弄丟了。」', rx, y + 7 * z, rw, 13.5, C.sub); IP.btns(rx, by, rw, [['喚醒', () => { if (t) J.upgrade(k); }, t && n >= J.COST ? 'main' : 'off']]); }

  /* ---------- 分派 ---------- */
  const PG = { 強化: strong, 鍛鍊: temper, 打造: craft, 鑑定: look, 勾玉研究: study, 精煉: refine, 刻印: engrave, 製作: make, 神器喚醒: wake };
  const gold = () => ({ t: '錢', v: num(rd().gold) }), pop = (t, L, i, f) => ({ t, v: L[Math.max(0, i)], f: () => IP.popup(L, Math.max(0, i), f) }), yg = () => ({ t: '妖玉', v: num(rd().yg || 0) });
  const smash = () => ({ t: '一鍵分解', f: () => { const m = Q.data(), n = q => m.inv.filter(g => g.q <= q && !g.lk && !g.m && K[g.k][0] !== 'h').length; IP.popup([['凡品', 0], ['良品以下', 1], ['精品以下', 2]].map(([t, q]) => t + ' ' + n(q) + ' 顆'), -1, i => X.smashQ(i)); } }), scope = () => pop('範圍', ['玉匣', '含身上的'], S().inc ? 1 : 0, i => { S().inc = i; M.scroll.inkrf = M.scroll.inkeg = 0; });
  IP.forge = { has: k => !!PG[k] || k === '賣出', icon: icOf, cols,
    enter() { const s = S(); s.pk = 0; s.ro = 0; st.cf = 0; B.one = B.arm = 0; F.mode = 0; F.pick = 0; },
    back(k) { if (k === '賣出' && st.cf) { st.cf = 0; return true; } if (k === '強化' && st.sg === 1 && S().pk) { S().pk = 0; return true; } return false; },
    foot(k) { if (k === '賣出') { if (st.cf) return [{ t: '回到清單', f: () => { st.cf = 0; } }]; const ex = B.ex || {}, P = F2.X.pick(), all = P.every(it => !ex[it.u]); return [{ t: '出售條件', f: () => { st.cf = 1; } }].concat(P.length ? [{ t: all ? '全部取消' : '全部勾選', f: () => { B.ex = {}; if (all) for (const it of P) B.ex[it.u] = 1; B.one = 0; } }] : []); }
      if (k === '強化') { if (st.sg === 1 && S().pk) { const s = S(), f = MG.fOpt(), e = MG.eOpt(); return [pop('派系', f.map(q => q[1]), f.findIndex(q => q[0] === (s.mf || 'all')), i => { s.mf = f[i][0]; s.mpg = null; M.scroll.inkpk = 0; }), pop('屬性', e.map(q => q[1]), e.findIndex(q => q[0] === (s.me || 'all')), i => { s.me = e[i][0]; s.mpg = null; M.scroll.inkpk = 0; })]; } const L = FX.SL.map(q => [q[0], q[0] === 'all' ? '全部' : q[0] === 'eq' ? '身上' : R.SLOTN[q[0]]]); return (st.sg === 3 ? [] : [pop('部位', L.map(q => q[1]), L.findIndex(q => q[0] === F.slot), i => { F.slot = L[i][0]; M.scroll.inkfg = 0; const T = FX.itemsOf(); if (T.length && !T.includes(F.sel)) F.sel = T[0]; })]).concat([st.sg === 3 ? yg() : gold()]); }
      if (k === '鍛鍊') return [{ t: '精煉石', v: num(fst().stone || 0) }, yg()];
      if (k === '打造') { const A = [null].concat(AFK()); return [pop('部位', R.SLOT.map(q => R.SLOTN[q]), F.cs, i => { F.cs = i; }), pop('品質', FX.QG.map(q => q[1]), FX.QG.findIndex(q => q[0] === F.cq), i => { F.cq = FX.QG[i][0]; }), pop('詞條', A.map(q => (q ? R.AFF[q][0] : '隨機')), A.indexOf(F.caff), i => { F.caff = A[i]; })]; }
      if (k === '鑑定') return [smash()]; if (k === '精煉') return [scope(), gold()]; if (k === '刻印') return [scope(), { t: '玉屑', v: num(Q.data().dust || 0) }, yg()]; if (k === '製作') return [smash(), { t: '玉屑', v: num(Q.data().dust || 0) }]; return []; },
    draw(a, k) { if (k === '賣出') return st.cf ? cond(a) : sell(a); return PG[k](a); } };
})();

/* ==================== 【451】對話打開的挑選頁 ==================== */
(function () {
  const IP = G.INKP, M = G.MENU; if (!IP) return; const C = IP.C, F = G.FN.flags, D = G.FN.rpg, lv = () => (G.RPG.effLv ? G.RPG.effLv() : D().lv || 1), nm = id => ((G.D.scenes[id] || {}).name) || id;
  const BN = n => ((G.DLG && G.DLG.BN) || {})[n];
  /* 今天已經拿了多少（跟 256、232 的每日上限同一組旗標） */
  const today = k => (F()[k + 'Day'] === new Date().toDateString() ? F()[k + 'Today'] || 0 : 0), CAP = 50;

  /* ---------- 奧林匹斯 ---------- */
  const OLK = (id, first) => { const f = F(), won = f['olk_' + id], d1 = f.olkD1 === new Date().toDateString(); return [['神諭石', won ? '+' + (d1 ? 3 : 5) + (d1 ? '' : '（今天第一次）') : '初次 +' + first, won ? C.ink : C.red], ['今天已拿', Math.min(CAP, today('olk')) + '／' + CAP]]; };
  IP.olympus = function (tab) { const A = G.OLA, S = G.OLS; if (!A || !S) return false; const f = F(), open = f.ol_arena || f.ol_end, n = f.ol_ar || 0;
    const ar = () => !open ? [] : A.AR.slice(0, f.ol_end ? 5 : Math.min(5, n + 1)).map((c, i) => ({ k: i, id: c.id, n: c.nm, tag: i < n || f.ol_end ? '勝過' : '第' + '一二三四五'[i] + '戰', tagc: i < n || f.ol_end ? C.sub : C.red }));
    const fd = () => S.FD.map(([m, place, id]) => ({ m, place, id, n: (G.BOSS.DEF[id] || {}).name || place, tag: f[id] ? '平息' : '失控', tagc: f[id] ? C.sub : C.red }));
    const T = [{ t: '競技場', head: '挑戰者之門', items: ar, rows: it => [['地點', '奧林匹斯競技場'], ['等級', 'Lv ' + Math.max(124, (D().lv || 1) + 3)]].concat(OLK(it.id, 15), [['出戰方式', '主角與夥伴']]), go: it => G.OLAR.go(it.k) },
      { t: '三處地方', head: '失控的怪物', items: fd, rows: it => [['地點', it.place]].concat(f[it.id] ? [['狀況', '已經平息'], ['出沒', '一般怪物，偶爾有精英']] : [['狀況', '還在失控', C.red]].concat(OLK(it.id, 10))), btn: '前往　〉', go: it => S.go(it.m) }];
    return IP.rematch({ icon: 'battle', title: '奧林匹斯', host: open ? null : 'ol_athena', tabs: tab ? [T[1], T[0]] : T, stat: () => ['神諭石', String(D().olk || 0)], art: it => IP.boss(it.id, it.n) }); };

  /* ---------- 奧丁的試煉 ---------- */
  IP.odin = function () { const S = G.GDSHOP; if (!S || !S.TR) return false; const f = F(), done = id => !!f['gd_tr_' + id];
    return IP.rematch({ icon: 'battle', title: '奧丁的試煉', host: BN('奧丁'), stat: () => ['英靈之證', String(D().eiyu || 0)], tabs: [{ t: '試煉', head: '要試的命運', items: () => S.TR.filter(t => f[t[2]] || t[0] === 'gd_norns').map(t => ({ id: t[0], n: t[1], tag: done(t[0]) ? '勝過' : '', tagc: C.sub })) }],
      rows: it => [['地點', nm(((G.GDB && G.GDB.L[it.id]) || {}).map)], ['等級', 'Lv ' + (lv() + 3)], ['英靈之證', !f['gd_win_' + it.id] ? '初次擊敗 +30' : done(it.id) ? '+' + Math.max(0, Math.min(5, CAP - today('eiyu'))) : '試煉首勝 +20', done(it.id) ? C.ink : C.red], ['今天已拿', Math.min(CAP, today('eiyu')) + '／' + CAP], ['出戰方式', '主角與夥伴']],
      note: () => '試煉勝過　' + S.TR.filter(t => done(t[0])).length + '／' + S.TR.length, art: it => IP.boss(it.id, it.n), go: it => S.challenge(it.id) }); };

  /* ---------- 時雨：送我去任務的地方 ---------- */
  IP.trips = function (L) { const Q = G.QST, qs = G.SAVE.data.qs || {}, on = to => Q.L.filter(q => { const s = qs[q.id]; if (!s || s.done) return false; const st = q.steps[s.s]; return st && st.map === to; });
    IP.board({ icon: 'quest', title: '任務傳送', host: 'shigure', head: '任務要去的地方', stat: () => ['共', L.length + ' 處'], tabs: [{ t: '', items: () => L.map(m => { const to = m.id.replace(/^(trip|qtp):/, ''), q = on(to)[0], st = q && q.steps[qs[q.id].s];
      return { id: to, n: nm(to), map: to, tag: '', seal: q && q.main ? '主線' : q ? '任務' : null, rows: q ? [['任務', q.title]] : [], text: (st && typeof st.text === 'string' && st.text) || '', btns: [{ t: '出發　〉', f: () => { M.close(); m.trip(); } }] }; }) }] }); };

  /* ---------- 第五章：對照證詞 ---------- */
  /* o = { L:[[名字, 證詞, 種類]], pick(i) }；沒選就關掉＝回到小雪的提問 */
  IP.testify = function (o) { let cur = 0, done = 0; IP.open({ icon: 'quest', title: '對照證詞', host: 'xue', onClose: () => { if (!done && o.back) o.back(); }, draw(a) { const z = a.z, { lw, rx, rw, hy } = IP.cols(a), it = o.L[cur], bh = IP.BH(), by = a.bot - bh - 4 * z;
      const top = IP.head('五戶人家', a.x, hy, lw); IP.list('inktes', a.x, top, lw, a.bot - top - 14 * z, o.L.map(q => ({ n: q[0] })), cur, i => { cur = i; });
      if (BN(it[0])) IP.art({ b: [BN(it[0])] }, a.x + lw + 2 * z, a.y + 34 * z, rx - a.x - lw - 10 * z, a.h - 32 * z);
      const y = IP.name(it[0], rx, a.y + 48 * z, rw, '證詞'); IP.scroll('inktes' + cur, rx, y, rw, by - y - 6 * z, q => IP.para(it[1], rx, q + 4 * z, rw, 15, C.ink, 25));
      const bw = Math.min(rw, 176 * z); IP.btn(rx + (rw - bw) / 2, by, bw, bh, '這句對不上', () => { done = 1; M.close(); o.pick(cur); }, 'main'); } }); };

  /* ---------- 小雪：聊聊旅途的事 ---------- */
  const TRIP = { '北歐': ['G09', /^G\d\d$/], '對馬・壹岐': ['T01', /^T0\d$/], '吸血鬼': ['E03', /^E0\d$/], '希臘': ['O04', /^O0\d$/] };
  IP.xueTrip = function (L) { const seen = G.SAVE.data.seen || {}; IP.board({ icon: 'journey', title: '旅途', host: 'xue', head: '想聊的事', tabs: [{ t: '', items: () => L.map(o => { const t = TRIP[o.label], ids = t ? Object.keys(G.D.scenes).filter(k => t[1].test(k)) : [];
      return { id: o.label, n: o.label, map: t ? t[0] : 'hub_shrine', rows: t ? [['走過的地方', ids.filter(k => seen[k]).length + '／' + ids.length]] : [], text: '', btns: [{ t: '聊聊', f: () => { M.close(); G.STORY.later(2, () => G.DLG.start(o.then)); } }] }; }) }] }); };
})();
}));

/* ■ 447_tut
 * 說明    : 新手教學（r3.894.0）。台詞在 data/text/447_tut.json，這裡只管「哪一句、亮哪裡、做到什麼才往下」。
 *           ・T.run(步驟, 說完做什麼)：和紙卷軸（ui_scroll_card）＋說話的人，一次一句；要點的地方發金光，其他地方變暗、點不到。
 *             步驟：who／say（從台詞檔帶入）、at 亮哪裡（名字、名字陣列或函式）、look＝只是看（點任何地方繼續）、ok()＝做到才往下、
 *                   pre()＝這一步開始前、free＝不擋操作（練刀時）、hold＝幾格後自己往下、if()＝不成立就跳過。
 *             名字：key:斬鍵…（04 UI.B）、hud:panel／tab:x／map／zoom／menu／track（161）、其他＝選單裡的東西（437 IP.mark：hub: tab: row: btn: line: foot: list: pad: back…）。
 *             找不到要亮的東西 2 秒 → 當成只看的那種，不會卡住。右下「跳過」隨時能按。
 *           ・T.people 開場要打招呼的五個人；T.med 蓬庵；T.sg 時雨；T.menu 小雪（選單、店舖升級）；T.spar 白丸練刀（後山）；T.forge1／T.forge 鐵心。
 * 存檔    : flags.tut9（新版開場的新存檔才有）、tutD（神社早上：1 交了武器、2 選單說完、3 練刀完）、shg_tut、tutM（買過藥）、freeEn（在鐵心那裡敲過第一下）。
 * 依賴    : 438_ink_page（IP.mark、IP.ring）、04_ui（UI.B、UI.ring、輸入先問這裡）、161_hud2、21_shop、49_party、94_gojo（DUEL.on：夥伴先退場）
 */
G.MOD(3720, '447_tut', (function () {
  'use strict';
  const M = G.MENU, H = G.H, UI = G.UI, ctx = G.ctx, IP = G.INKP, SC = G.SC, F = G.FN.flags, rd = G.FN.rpg, dirty = G.FN.dirty, act = G.FN.act; if (!IP || !M) return;
  const C = IP.C, T = G.TUT = { on: null }, SL = () => !!(G.TK && G.TK.LIVE && G.TK.LIVE.on);
  const live = T.live = () => !!T.on && G.mode === 'play' && !G.DLG.active() && !SC.trans && !SL();
  const talk = (L, done) => G.DLG.start(L, done), soon = (f, n) => G.STORY.later(n || 12, f);
  /* ---------- 要亮的地方 ---------- */
  function one(k) { const i = k.indexOf(':'), p = k.slice(0, i), n = k.slice(i + 1), B = UI.B;
    if (p === 'key') { const b = B[n]; return b && b.x > 0 && !M.open && (n === 'potion' || UI.vis(n)) ? [b.x - b.r, b.y - b.r, b.r * 2, b.r * 2, b.r] : null; }
    if (p === 'hud') { if (M.open) return null; const st = G.HUD2.st, b = n === 'menu' ? B.menu : n === 'zoom' ? B.zoom : n === 'map' ? G.MMAP.box : n === 'panel' ? st.box : n === 'track' ? st.trk : st.tb && st.tb[n.slice(4)]; return b && b.w > 0 && b.x > -900 ? [b.x, b.y, b.w, b.h] : null; }
    return M.open && M.nm[k] || null; }
  function boxOf(at) { if (typeof at === 'function') at = at(); if (!at) return null; const L = (Array.isArray(at) ? at : [at]).map(one).filter(Boolean); if (!L.length) return null; if (L.length === 1) return L[0];
    const x = Math.min(...L.map(b => b[0])), y = Math.min(...L.map(b => b[1])); return [x, y, Math.max(...L.map(b => b[0] + b[2])) - x, Math.max(...L.map(b => b[1] + b[3])) - y]; }
  /* ---------- 卷軸 ---------- */
  let CI = null; const card = () => { if (!CI) { CI = new Image(); CI.src = 'a/tk/ui/ui_scroll_card.webp?v=' + G.VER; } return CI.complete && CI.naturalWidth ? CI : null; };
  /* 照實際看到的大小算：選單和場上的畫面比例不一樣（平板），卷軸在兩邊要一樣大 */
  const Z = () => { const cv = ctx.canvas, w = cv.clientWidth || innerWidth, h = cv.clientHeight || innerHeight; return Math.max(1, Math.min(1.7, Math.min(w / 868, h / 390))) * G.LW / w; };
  /* 左右兩根軸照原樣，中間拉開 */
  function paper(x, y, w, h) { const im = card(); if (!im) { ctx.fillStyle = '#efe6d2'; G.rr(x, y, w, h, 6); ctx.fill(); return; } const s = h / 280, e = 90, ew = Math.min(e * s, w / 2); ctx.drawImage(im, 0, 0, e, 280, x, y, ew, h); ctx.drawImage(im, e, 0, 640 - e * 2, 280, x + ew - .5, y, w - ew * 2 + 1, h); ctx.drawImage(im, 640 - e, 0, e, 280, x + w - ew, y, ew, h); }
  const face = id => { const b = id && G.ID.face(id), k = b && G.DLG.bustKey('#' + b); return k ? G.IMG[k] : null; }, nameOf = id => (G.ID.CH[id] || {}).n || '';
  const inB = (p, b, m) => b && p.x >= b[0] - (m || 0) && p.x <= b[0] + b[2] + (m || 0) && p.y >= b[1] - (m || 0) && p.y <= b[1] + b[3] + (m || 0);
  const over = (a, b) => Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]));
  /* 卷軸放哪裡：不蓋到亮的地方；都會蓋到就選蓋最少的 */
  function place(w, h, av, pos) { const S = G.SAFE, l = S.l + 10, r = G.LW - S.r - 10 - w, c = (G.LW - w) / 2, t = S.t + 8, b = G.LH - S.b - 8 - h, m = (G.LH - h) / 2, P = { bc: [c, b], tc: [c, t], bl: [l, b], br: [r, b], tl: [l, t], tr: [r, t], ml: [l, m], mr: [r, m], mc: [c, m] };
    const L = (pos ? [pos] : []).concat(['bc', 'tc', 'bl', 'br', 'tl', 'tr', 'ml', 'mr']); let best = null, bv = 1e12; for (const k of L) { const [x, y] = P[k], v = av.reduce((n, q) => n + over([x, y, w, h], [q[0] - 8, q[1] - 8, q[2] + 16, q[3] + 16]), 0); if (v < bv - 1) { bv = v; best = [x, y]; } if (!v) break; } return best; }
  function skipBtn(x1, yb, z, more) { const t = T.on.sk || '跳過'; IP.z = z; const w = ctxW(t, 12.5 * z), x = x1 - w - 12 * z; G.txt(t, x, yb, 12.5 * z, '#8A6A4A', 'left', G.FONT_S, 900); IP.chev(x1 - 6 * z, yb - .5, 4 * z, '#8A6A4A'); T.sk = [x - 12 * z, yb - 17 * z, w + 30 * z, 32 * z]; if (more) IP.more(x - 22 * z, yb - 2 * z, 1); }
  const ctxW = (t, s) => { ctx.font = `900 ${s * G.FS()}px ${G.FONT_S}`; return ctx.measureText(t).width; };
  /* 卷軸每一張都一樣大：固定放三行；字多的往下捲（點一下捲、手指拖也可以），捲到底才換下一句 */
  const ROWS = 3, TX = { o: 0, to: 0, max: 0, dr: null };
  function say(s, box, tapAny) { const z = Z(), fs = G.FS(), fz = Math.max(1, fs), im = face(s.who), nm = s.nm || nameOf(s.who), ss = 16 * z, lh = 24.5 * z * fs, w = Math.min(G.LW - G.SAFE.l - G.SAFE.r - 20, 440 * z * Math.min(1.3, fz)), h = (26 * z * fs + ROWS * lh + 21 * z * fs) / .72, rod = h * .11, bw = Math.min(h * .78, 150 * z); ctx.font = `700 ${ss * fs}px ${G.FONT_S}`; const L = G.wrap(s.say, w - rod * 2 - bw - 20 * z);
    const S = UI.B, av = (box ? [box] : []).concat((s.keep || []).map(one).filter(Boolean)); if (s.free) for (const k of ['atk', 'c1', 'c2', 'c3', 'm1', 'm2', 'skA', 'potion']) { const b = S[k]; if (b && b.x > 0) av.push([b.x - b.r, b.y - b.r, b.r * 2, b.r * 2]); }
    const [x, y] = s.free ? [Math.min(G.LW - G.SAFE.r - 10 - w, Math.max((G.LW - w) / 2, G.SAFE.l + 276 * fz)), G.SAFE.t + 6] : place(w, h, av, s.pos); paper(x, y, w, h); const top = y + h * .15, bot = y + h * .865, tx = x + rod + bw + 8 * z;
    if (im) { const q = h * .8; ctx.save(); ctx.beginPath(); ctx.rect(x + rod * .8, y - 30 * z, bw + 20 * z, bot + 1 - y + 30 * z); ctx.clip(); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(im, x + rod * .9 - (q - bw) / 2, bot - q + 2 * z, q, q); ctx.restore(); }
    G.txt(nm, tx, top + 13 * z * fs, 14 * z, '#A02E1E', 'left', G.FONT_S, 900); const y0 = top + 26 * z * fs; TX.max = Math.max(0, L.length - ROWS) * lh; TX.lh = lh; TX.to = Math.max(0, Math.min(TX.max, TX.to)); TX.o += (TX.to - TX.o) * (TX.dr ? 1 : .25);
    ctx.save(); ctx.beginPath(); ctx.rect(tx - 4, y0 - 1, w, ROWS * lh + 2); ctx.clip(); let ty = y0 + lh / 2 - TX.o; for (const t of L) { G.txt(t, tx, ty, ss, '#2A1C12', 'left', G.FONT_S, 700); ty += lh; } ctx.restore();
    const rest = TX.to < TX.max - 2; skipBtn(x + w - rod - 8 * z, bot - 10 * z * fs, z, tapAny || rest); T.cb = [x, y, w, h]; }
  /* 開場：要打招呼的人 */
  function people(s, tapAny) { const z = Z() * .8, fs = G.FS(), L = s.people(), n = L.length, cw = 84 * z, w = Math.min(G.LW - 24, n * cw + 76 * z), h = 176 * z * Math.max(1, fs * .97), [x, y] = s.free ? [(G.LW - w) / 2, G.SAFE.t + 8] : [(G.LW - w) / 2, (G.LH - h) / 2], rod = h * .11, r = 29 * z; paper(x, y, w, h); const top = y + h * .15, bot = y + h * .865, x0 = x + rod + 4 * z, iw = (w - rod * 2 - 8 * z) / n;
    G.txt(s.say, x + w / 2, top + 13 * z * fs, 15 * z, '#A02E1E', 'center', G.FONT_S, 900); let nx = L.findIndex(q => !q.ok);
    L.forEach((q, i) => { const cx = x0 + iw * (i + .5), cy = top + 29 * z * fs + r, im = face(q.id); ctx.save(); ctx.fillStyle = '#3A2A1E'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); ctx.fill(); if (im) { ctx.beginPath(); ctx.arc(cx, cy, r - 1, 0, 6.283); ctx.clip(); const m = r * 2.7; ctx.globalAlpha = q.ok ? .5 : 1; ctx.drawImage(im, cx - m * .52, cy - r * 1.05, m, m); } ctx.restore(); ctx.strokeStyle = i === nx ? '#D8432C' : 'rgba(150,104,50,.8)'; ctx.lineWidth = i === nx ? 3 : 1.5; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); ctx.stroke();
      G.txt(q.n, cx, cy + r + 12 * z * fs, 13 * z, q.ok ? '#8A7A62' : '#2A1C12', 'center', G.FONT_S, 900); if (q.at) G.txt(q.at, cx, cy + r + 27 * z * fs, 11 * z, '#7A6650', 'center', G.FONT, 700); if (q.ok) { ctx.fillStyle = 'rgba(176,42,24,.92)'; ctx.beginPath(); ctx.arc(cx + r * .74, cy - r * .7, 9.5 * z, 0, 6.283); ctx.fill(); ctx.strokeStyle = '#FFF0D0'; ctx.lineWidth = 2.2 * z; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx + r * .74 - 4 * z, cy - r * .7); ctx.lineTo(cx + r * .74 - 1 * z, cy - r * .7 + 3.4 * z); ctx.lineTo(cx + r * .74 + 4.6 * z, cy - r * .7 - 3.6 * z); ctx.stroke(); ctx.lineCap = 'butt'; } });
    T.sk = null; if (tapAny) { IP.z = z; IP.more(x + w - rod - 16 * z, bot - 12 * z, 1); } T.cb = [x, y, w, h]; }
  /* ---------- 進行 ---------- */
  T.run = function (L, done, o) { card(); T.on = Object.assign({ L: L.filter(Boolean), i: -1, done, s: null }, o || {}); for (const s of T.on.L) if (s.who) face(s.who); const IN = G.IN; IN.stick = null; if (IN.keys) IN.keys.clear(); next(); };
  const next = T.next = () => { const o = T.on; if (!o) return; let s; do { s = o.L[++o.i]; } while (s && s.if && !s.if()); T.t = T.miss = T.arm = 0; TX.o = TX.to = TX.max = 0; TX.dr = null; T.bx = null; o.s = s || null; if (!s) return end(0); if (s.pre) s.pre(); if (!s.free) { G.IN.stick = null; for (const k of ['atk', 'c1', 'c2', 'c3', 'skA', 'skB', 'm1', 'm2', 'ult', 'es']) G.IN[k] = false; } };
  const end = sk => { const o = T.on; T.on = null; T.bx = T.sk = T.cb = null; if (o && o.done) o.done(sk); }; T.skip = () => end(1);
  const zip = (L, S) => S.map((s, i) => Object.assign({ who: L[i].who, say: L[i].text }, s));
  T.draw = function () { if (!live()) return; const o = T.on, s = o.s; if (!s) return; T.t++; if (s.ok && T.t > 6 && s.ok()) return next(); if (s.hold && T.t > s.hold) return next();
    const b = T.bx = s.at ? boxOf(s.at) : null; if (s.at && !b) { if (T.miss < 200) T.miss++; } else T.miss = 0; if (s.at && !b && T.miss < 20 && !s.free) return;   /* 換頁的前幾格還沒畫好 */
    const any = !s.free && (!s.at || s.look || (!b && T.miss > 120)), a = Math.min(1, T.t / 8); ctx.save();
    if (!s.free && !s.nodim) { ctx.fillStyle = `rgba(10,7,5,${.56 * a})`; ctx.beginPath(); ctx.rect(0, 0, G.LW, G.LH); if (b) { const m = b[4] ? 4 : 3, x = b[0] - m, y = b[1] - m, w = b[2] + m * 2, h = b[3] + m * 2, r = b[4] ? w / 2 : 8; ctx.moveTo(x + r, y); ctx.arcTo(x, y, x, y + h, r); ctx.arcTo(x, y + h, x + w, y + h, r); ctx.arcTo(x + w, y + h, x + w, y, r); ctx.arcTo(x + w, y, x, y, r); ctx.closePath(); } ctx.fill('evenodd'); }
    if (b) UI.ring(b[0], b[1], b[2], b[3], b[4] || 7); ctx.globalAlpha = a; const F0 = G.FONT, S0 = G.FS, fn = G.SAVE.data.font; G.FS = () => [0.9, 1, 1.18][fn === undefined ? 1 : fn] * 1.1;   /* 選單裡的字原本會放大兩成；卷軸不管在哪裡開都用同一個字級，才會一樣大 */ try { s.people ? people(s, any) : say(s, b, any); } finally { G.FONT = F0; G.FS = S0; } ctx.restore(); T.any = any; };
  /* 輸入：04_ui 先問這裡。回傳 true＝這一下教學吃掉了 */
  T.down = function (p) { if (!live()) return false; const s = T.on.s; if (!s) return true; if (T.sk && inB(p, T.sk)) { T.skip(); return true; } const more = TX.max > 0 && T.cb && inB(p, T.cb); if (more) { TX.dr = { y: p.y, o: TX.to, m: 0 }; return true; }   /* 字比較多：先看是拖還是點（放開時決定） */ if (s.free) return false; if (T.any) { if (T.t > 12) { if (TX.to < TX.max - 2) TX.to += ROWS * TX.lh; else next(); } return true; }
    const b = T.bx; if (!b || !inB(p, b, 5)) return true; p.x = Math.max(b[0] + 2, Math.min(b[0] + b[2] - 2, p.x)); p.y = Math.max(b[1] + 2, Math.min(b[1] + b[3] - 2, p.y)); T.arm = 1; T.p = [p.x, p.y]; return false; };
  T.move = function (p) { const d = TX.dr; if (!d) return; d.m = Math.max(d.m, Math.abs(p.y - d.y)); TX.to = Math.max(0, Math.min(TX.max, d.o - (p.y - d.y))); };
  T.up = function (p) { if (TX.dr) { const d = TX.dr; TX.dr = null; if (d.m < 8 && T.on) { if (d.o < TX.max - 2) TX.to = d.o + ROWS * TX.lh; else if (T.any) next(); else TX.to = 0; } else TX.to = Math.round(TX.to / TX.lh) * TX.lh; return; } if (!T.arm) return; T.arm = 0; const s = T.on && T.on.s; if (s && !s.ok && Math.hypot(p.x - T.p[0], p.y - T.p[1]) < 16) next(); };
  T.busy = () => live() && T.on.s && !T.on.s.free;   /* 拖曳、滾輪先不理 */
  T.key = function (k) { if (!T.busy()) return false; if ((k === ' ' || k === 'enter') && T.t > 12) { if (TX.to < TX.max - 2) TX.to += ROWS * TX.lh; else if (T.any) next(); } return true; };

  /* ---------- 蓬庵：買兩帖藥 ---------- */
  const herbs = () => (G.SHOP.cons().herb || 0);
  T.med = function (done) { const n0 = herbs(), fin = () => { if (M.open) M.close(); F().tutM = 1; dirty(); if (done) done(); }; G.SHOP.open('med_city', { name: '蓬庵', pid: 'hoan' }); G.SHOP.tab = 0; G.SHOP.sel = 1;
    T.run(zip(G.LN('tut.med'), [{ at: 'row:止血草藥' }, { at: ['name', 'line:持有', 'line:單價'], look: 1 }, { at: 'qty', ok: () => G.SHOP.qty >= 2 }, { at: 'btn:購入 ×2', ok: () => herbs() >= n0 + 2 }, { at: 'back', ok: () => !M.open }, { at: 'key:potion', look: 1 }]), sk => { fin(); void sk; }); };

  /* ---------- 時雨：右上角與小地圖 ---------- */
  T.sg = function (done) { const st = G.HUD2.st, z0 = G.ZI(); G.SAVE.data.hudCol = 0; st.tab = 'map'; G.HUD2.dirty(); const tab = k => () => st.tab === k;
    T.run(zip(G.LN('tut.sg'), [{ at: 'hud:panel', look: 1 }, { at: 'hud:tab:main', ok: tab('main') }, { at: 'hud:panel', look: 1 }, { at: 'hud:tab:task', ok: tab('task') }, { at: 'hud:tab:map', ok: tab('map') }, { at: 'hud:map', look: 1 }, { at: 'hud:zoom', ok: () => G.ZI() !== z0 }, { at: 'hud:map', ok: () => M.open },
      { at: ['list:inkatl', 'maps'], look: 1 }, { at: 'maps', look: 1 }, { at: ['btn:前往', 'btn:你在這裡', 'btn:還不能去', 'btn:還沒走過'], look: 1 }, { at: 'back', ok: () => !M.open }, { at: 'hud:panel', look: 1 }]), () => { if (M.open) M.close(); G.SAVE.data.hudCol = 0; st.tab = 'map'; G.setZI(z0); done && done(); }); };

  /* ---------- 小雪：選單與店舖 ---------- */
  const hub = () => { if (G.MENU.shop) M.close(); if (!M.open) M.show(); M.hub = 1; }, page = k => () => { if (!M.open) M.show(); M.goto(k); }, W = () => G.WPN;
  const canL = () => W().cur().sk.find(s => s.t !== '奧義' && W().canLearn(s)), slotA = () => W().slots().A;
  const shop = (id, n, pid) => () => { G.SHOP.open(id, { name: n, pid }); const t = G.SHOP.type(id); G.SHOP.tab = (G.SHOP.ui.buyOnly(t) ? 1 : 2) + G.SHOP.xtabs(t).indexOf('升級'); };
  let lrn = null, sl0 = '', w0 = 0;
  const SEC = T.SEC = [
    ['eq', '身上的裝備', () => zip(G.LN('tut.eq'), [{ at: 'hud:menu', if: () => !M.open, ok: () => M.open }, { pre: () => { hub(); w0 = rd().eq.weapon && rd().eq.weapon.u; }, at: 'hub:裝備', ok: () => !M.hub }, { pre: () => { page('裝備')(); M.sel.slot = 'weapon'; }, at: 'slots', look: 1 }, { at: 'btn:更換', if: () => rd().bag.some(i => i.wk) }, { at: 'list:inkeq', if: () => M.nm['list:inkeq'] || rd().bag.some(i => i.wk), ok: () => !!M.sel.cand }, { at: 'btn:裝備', if: () => rd().bag.some(i => i.wk), ok: () => (rd().eq.weapon || {}).u !== w0 }, { at: 'slots', look: 1, if: () => (rd().eq.weapon || {}).u !== w0 }, { at: 'tab:背包' }, { at: ['foot:分解凡品・良品', 'btn:鎖定', 'btn:解鎖', 'btn:分解', 'btn:裝備'], look: 1 }, { at: 'tab:素材' }, { at: 'list:inkmat', look: 1 }])],
    ['sk', '招式與按鍵', () => zip(G.LN('tut.sk'), [{ pre: hub, at: 'hub:技能', ok: () => !M.hub }, { pre: page('武器'), at: 'list:inkwp', look: 1 }, { at: 'tab:技能' }, { if: () => !!(lrn = canL()), at: () => lrn && 'row:' + lrn.n }, { if: () => !!lrn && !!canL(), at: 'btn:學習', ok: () => W().lv(lrn.id) > 0 }, { at: 'foot:技能點', look: 1 }, { at: 'tab:按鍵' }, { at: 'pad:skA' }, { if: () => !!lrn && W().lv(lrn.id) > 0, at: () => 'row:' + lrn.n, ok: () => slotA() === lrn.id && T.t > 30 }, { pre: () => { M.sel.key = 'c1'; M.sel.seg = 0; }, at: ['pad:c1', 'pad:c2', 'pad:c3'], look: 1 }])],
    ['ch', '自己的身體', () => zip(G.LN('tut.ch'), [{ pre: hub, at: 'hub:角色', ok: () => !M.hub }, { pre: page('角色'), at: ['line:生命', 'line:攻擊', 'line:防禦', 'line:經驗', 'line:會心率'], look: 1 }, { at: 'tab:修練' }, { at: ['cell:體魄', 'cell:力量'], look: 1 }, { at: 'foot:重置', look: 1 }, { at: 'tab:職業' }, { at: 'list:inkjob', look: 1 }])],
    ['pt', '夥伴', () => zip(G.LN('tut.pt'), [{ pre: hub, at: 'hub:夥伴', ok: () => !M.hub }, { look: 1, at: 'name' }, { at: ['btn:出戰一', 'btn:出戰二', 'btn:休息'], look: 1 }, { at: 'tab:技能樹' }, { at: 'name', look: 1 }, { at: 'name', look: 1 }])],
    ['qs', '任務', () => zip(G.LN('tut.qs'), [{ pre: hub, at: 'hub:任務', ok: () => !M.hub }, { look: 1, at: 'list:inkq' }, { look: 1, at: 'foot:指引' }, { at: () => Object.keys(M.nm).find(k => k.startsWith('tab:可接')) }, { look: 1, at: ['line:委託人', 'line:地點', 'line:章節'] }])],
    ['sy', '圖鑑與系統', () => zip(G.LN('tut.sy'), [{ pre: hub, at: 'hub:圖鑑', ok: () => !M.hub }, { look: 1 }, { at: 'back', ok: () => !M.open || M.hub }, { pre: hub, at: 'hub:系統', ok: () => !M.hub }, { look: 1, at: ['tab:畫面', 'tab:聲音', 'tab:遊戲', 'tab:效能'] }, { look: 1, at: 'foot:立即存檔' }])],
    ['sh', '城裡的店', () => zip(G.LN('tut.sh'), [{ pre: () => { shop('med_city', '蓬庵', 'hoan')(); G.SHOP.tab = 0; }, at: 'tab:升級', ok: () => G.SHOP.tab > 1 }, { look: 1, at: 'line:藥效' }, { look: 1, at: ['line:費用', 'line:五種素材'] }, { look: 1, pre: shop('smith_city', '權六', 'gonroku'), at: ['name', 'line:打造高品質'] }, { look: 1, pre: shop('goods_city', '鈴緒', 'suzuo'), at: ['name', 'line:裝備賣價'] }, { look: 1, pre: shop('tea_city', '茶食攤', ''), at: ['name', 'line:茶食時間', 'line:茶食效果', 'line:品項'] }, { at: 'back', ok: () => !M.open }])]];
  const close = () => { if (M.open) M.close(); };
  /* list：要講的段落；done(看完了沒) */
  T.menu = function (ids, done) { const L = ids.slice(), go = () => { const id = L.shift(); if (!id) return fin(); const s = SEC.find(q => q[0] === id); T.run(s[2](), sk => { if (sk) close(); if (id === 'sh') { close(); if (!sk) return soon(() => talk(G.LN('tut.sh9'), go), 6); } if (sk && L.length) return soon(() => talk([...G.LN('tut.skp'), { choice: [{ label: '好，繼續說', then: [act(() => soon(go, 6))] }, { label: '後面的我都懂了', then: [act(() => soon(fin, 6))] }] }]), 6); go(); }, { sk: '跳過這一段' }); }, fin = () => { close(); soon(() => talk(G.LN('tut.end'), done), 6); }; go(); };
  /* 神社裡再問一次 */
  T.ask = () => talk([...G.LN('tut.askq'), { choice: SEC.map(s => ({ label: s[1], then: [act(() => soon(() => T.menu([s[0]]), 6))] })).concat([{ label: '從頭到尾', then: [act(() => soon(() => T.menu(SEC.map(s => s[0])), 6))] }, ...((G.XE && G.XE.pend && G.XE.pend()) || G.QST.mapBusy('hub_mountain') ? [] : [{ label: '和白丸到後山練刀', then: [act(() => soon(() => T.hill(1), 6))] }]), { label: '不用了', then: [] }]) }]);   /* 後山正有別的事（封印石、任務）：不去打擾 */

  /* ---------- 神社早上：白丸醒來之後 ---------- */
  T.dawn = function (done) { const f = F(); T.dd = done; const s1 = () => talk([...G.LN('tut.arm0'), act(() => { f.tutD = 1; G.RPG.d(); dirty(); }), ...G.LN('tut.arm1'), { choice: [{ label: '好，從頭看一遍', then: [...G.LN('tut.army'), act(() => soon(() => T.menu(SEC.map(s => s[0]), s2), 6))] }, { label: '我自己來就好', then: [...G.LN('tut.armn'), act(() => soon(s2, 6))] }] }]),
      s2 = () => { f.tutD = 2; dirty(); talk([...G.LN('tut.hill0'), { choice: [{ label: '走吧，去後山', then: [...G.LN('tut.hilly'), act(() => soon(() => T.hill(0), 6))] }, { label: '路上再說吧', then: [...G.LN('tut.hilln'), act(() => soon(T.noon, 6))] }] }]); };
    if (!f.tutD) s1(); else if (f.tutD === 1) s2(); else if (f.tutD === 2) s2(); else T.noon(); };
  T.ban = () => G.UI.banner(G.HUB && G.HUB.chName ? G.HUB.chName(1) : '第一章　杉影之風', '尋找失蹤的小太');
  T.noon = () => { F().tutD = 3; dirty(); const d = T.dd; T.dd = null; if (d) d(); };
  T.morning = () => !!(F().tut9 && F().prologue && !(F().tutD >= 3) && !F().village && !F().nest && !F().ch2 && !SL());   /* 中途離開遊戲：回到神社接著 */

  /* ---------- 白丸練刀（後山） ----------
   * 白丸本人站到對面當對手（一樣是夥伴的動作圖）；不掉血到死、不掉東西、沒有經驗。夥伴先退場（DUEL.on.solo，跟道場的傳授一樣），練完照舊。 */
  const SP = T.SP = { on: 0 }, KD = () => G.HERO_H * SC.depth(H.y);
  T.hill = function (again) { SP.again = again; SP.go = 1; SC.trans = { t: 0, to: 'hub_mountain', at: [900, 540] };   /* 後山中間的空地（離出口遠，對手不會被推走） */ };
  const UK = () => G.PARTY.DEF.shiro.unit(), unit = () => { const u = G.ANIM.get(UK()), rh = G.PARTY.DEF.shiro.refH(); return Object.assign({}, u, { act: Object.assign({}, u.act, { attack: u.act.shoulder, hit: u.act.hurt, death: u.act.fall }), refE: rh, vm: 0 }); };
  const an = (n, ms, q) => { const e = SP.e; e._an = Object.assign({ n, t0: G.t, u: ms ? G.t + Math.round(ms / 16.7) : 1e9 }, q || {}); };
  function start() { const u = unit(), w = H.x + KD() * 1.7, x = SC.walkable(w, H.y) ? w : H.x - KD() * 1.7; G.E.length = 0; G.DUEL.on = { solo: 1, map: SC.id, downs0: 1e9 }; try { G.PARTY.sync(); } catch (e) {}
    const e = G.spawnOni(x, H.y, 0, 1, 'akaoni'); Object.assign(e, { hwObj: 'tut', noDrop: 1, noExp: 1, name: '白丸', au: u, delay: 0, alpha: 1, ratio: 0.7, r0: 0.7, elite: 0, _nobar: 1, hp: 1e6, hpMax: 1e6, atk: 0, face: Math.sign(H.x - x) || -1, _tut: 1, odraw: o => { o.hwObj = 0; u.refE = G.HERO_H * o.ratio * G.EDK(o) / G.partyScale(UK(), 1);   /* 跟平常同行時一樣大 */ try { G.drawOni(o); } finally { o.hwObj = 'tut'; } if (SP.mode === 'all') { const s = SC.depth(o.y), w = 44 * s, x = o.x - w / 2, y = o.y - 60 * s; ctx.fillStyle = 'rgba(10,6,6,.75)'; ctx.fillRect(x - 1, y - 1, w + 2, 5); ctx.fillStyle = G.C.red; ctx.fillRect(x, y, w * Math.max(0, o.hp / o.hpMax), 3); } } });   /* odraw：照一般對手的畫法畫白丸（hwObj 原本畫成場上的物件） */ SP.e = e; SP.hp = e.hp; SP.n = {}; SP.ph = ''; SP.t = 0; SP.mode = ''; SP.on = 1; SP.x = x; SP.y = H.y; SP.ids = new Set(); an('idle'); H.face = Math.sign(x - H.x) || 1; }
  function stop() { SP.on = 0; const e = SP.e, i = G.E.indexOf(e); if (i >= 0) G.E.splice(i, 1); SP.e = null; G.DUEL.on = null; H.hp = H.hpMax; try { G.PARTY.sync(); } catch (x) {} }
  T.spar = function () { G.ANIM.load(UK()).then(spar, () => { SP.back = 1; SC.trans = { t: 0, to: 'hub_shrine', at: null }; }); };   /* 白丸的圖先載好 */
  function spar() { if (SC.id !== 'hub_mountain') return; start(); const n = SP.n, N = k => n[k] || 0, hasA = () => !!(slotA() && W().lv(slotA()) && UI.vis('skA')); let h0 = 0;
    talk(G.LN('tut.hill1'), () => T.run(zip(G.LN('tut.sp'), [{ free: 1, at: 'key:atk', ok: () => N('atk') >= 3 }, { free: 1, at: 'key:c1', ok: () => N('mv') >= 2 }, { free: 1, if: hasA, at: 'key:skA', ok: () => N('sk') >= 1 }, { free: 1, pre: () => { SP.mode = 'rush'; SP.t = 0; }, at: 'key:m1', ok: () => N('dodge') >= 2 },
      { free: 1, pre: () => { SP.mode = ''; SP.ph = ''; an('idle'); const c = G.SHOP.cons(); if (!c.herb) c.herb = 1; H.hp = Math.min(H.hp, Math.round(H.hpMax * .6)); h0 = H.hp; }, at: 'key:potion', ok: () => H.hp > h0 + 1 && T.t > 20 }, { free: 1, pre: () => { SP.mode = 'all'; SP.t = 0; SP.e.hp = SP.e.hpMax = SP.hp = Math.max(60, G.RPG.S.atk * 26); }, ok: () => SP.done }]), sk => { const bad = SP.done === 2; SP.done = 0; SP.mode = ''; if (SP.e) an('idle'); const back = () => { stop(); SP.back = 1; SC.trans = { t: 0, to: 'hub_shrine', at: null }; }; if (sk) return soon(back, 4); soon(() => talk(bad ? G.LN('tut.sp8') : G.LN('tut.sp9'), back), 24); }, { sk: '不練了' })); }
  /* 每格：數主角打中幾下、白丸走位與撲擊 */
  function spStep() { const e = SP.e; if (!SP.on || !e) return; if (SC.id !== 'hub_mountain') { stop(); return; } if (!G.E.includes(e)) G.E.push(e); const k = KD(), a = H.act, n = SP.n, dx = H.x - e.x, dy = H.y - e.y, far = Math.hypot(dx, dy * 1.5); e.kb = 0; e.lz = 0; e.stun = 0; e.st = 'walk'; e.alpha = 1; if (G.DLG.active()) return;
    if (e.hp < SP.hp - .5) { const kd = !a ? '' : a.kind === 'atk' || (a.mvx && a.mvx.norm) ? 'atk' : a.sk ? 'sk' : a.kind === 'skill' ? 'mv' : ''; if (kd && SP.la !== a) { SP.la = a; n[kd] = (n[kd] || 0) + 1; } else if (kd === 'atk' && G.t - (SP.lt || 0) > 10) n.atk = (n.atk || 0) + 1; SP.lt = G.t; if (SP.ph !== 'go') an('hurt', 260); }
    if (SP.mode !== 'all') e.hp = e.hpMax; else if (e.hp <= e.hpMax * .12) { e.hp = Math.max(1, e.hp); SP.done = 1; } SP.hp = e.hp; if (H.hp < H.hpMax * .3) { H.hp = Math.round(H.hpMax * .3); if (SP.mode === 'all') SP.done = 2; }
    if (T.on && T.on.s && SP.mode === '') { /* 站著讓他打；離太遠就走過來 */ if (far > k * 1.9 && !SP.wk && !a) SP.wk = 1; if (SP.wk) { if (far < k * 1.15) { SP.wk = 0; an('idle'); } else { if (!e._an || e._an.n !== 'walk') an('walk'); mv(e, dx, dy, k * .05); } } else if (!e._an || e._an.u <= G.t) an('idle'); if (Math.abs(dx) > 6) e.face = Math.sign(dx); return; }
    SP.t++; if (!SP.mode) { if (!e._an || e._an.u <= G.t) an('idle'); return; }
    /* 撲擊：走近 → 蹲低（一秒） → 直線衝過去 → 喘口氣 */
    if (!SP.ph) { if (Math.abs(dx) > 6) e.face = Math.sign(dx); if (Math.abs(dy) > k * .25 || far > k * 3.4 || SP.t < (SP.mode === 'all' ? 34 : 50)) { if (Math.abs(dy) > k * .25 || far > k * 2.6) { if (!e._an || e._an.n !== 'walk') an('walk'); mv(e, far > k * 2.4 ? dx : 0, dy, k * .045); } else if (!e._an || e._an.u <= G.t) an('idle'); return; } SP.ph = 'low'; SP.t = 0; SP.dg = 0; an('slam_prepare', 1000, { q1: .8 }); G.AU && G.AU.sfx && G.AU.sfx('swing'); return; }
    if (SP.ph === 'low') { if (a && /dash|dodge/.test(a.kind || '') && SP.t > 25) SP.dg = 1; if (SP.t < 58) return; SP.ph = 'go'; SP.t = 0; SP.hit = 0; SP.d = Math.sign(dx) || e.face; e.face = SP.d; an('shoulder', 620); return; }
    if (SP.ph === 'go') { const sp = k * .17, nx = e.x + SP.d * sp; if (SC.walkable(nx, e.y)) e.x = nx; if (SP.t % 3 === 1) G.FX.push({ k: 'dust', x: e.x - SP.d * k * .4, y: e.y, t: 0, life: 18 }); if (a && /dash|dodge/.test(a.kind || '')) SP.dg = 1;
      if (!SP.hit && Math.abs(H.x - e.x) < k * .5 && Math.abs(H.y - e.y) < k * .3 && !(H.inv > 0)) { const hp = H.hp; if (G.hurtHero(H.hpMax * .09, e.x)) { SP.hit = 1; H.hp = Math.max(Math.round(hp - H.hpMax * .1), H.hp); } }
      if (SP.t > 22) { SP.ph = 'rest'; SP.t = 0; if (!SP.hit && SP.dg) { n.dodge = (n.dodge || 0) + 1; } an('idle'); } return; }
    if (SP.t > (SP.mode === 'all' ? 46 : 66)) { SP.ph = ''; SP.t = 0; } else if (!e._an || e._an.u <= G.t) an('idle'); }
  const mv = (e, dx, dy, sp) => { const d = Math.hypot(dx, dy) || 1, x = e.x + dx / d * sp, y = e.y + dy / d * sp * .7; if (SC.walkable(x, e.y)) e.x = x; if (SC.walkable(e.x, y)) e.y = y; };
  const st0 = G.STORY.step; G.STORY.step = function () { st0.apply(this, arguments); if (SP.on) spStep(); };
  const en0 = G.STORY.onEnter; G.STORY.onEnter = function (id) { const r = en0.apply(this, arguments); if (T.on) T.on = null; if (SP.on) stop();
    if (id === 'hub_mountain' && SP.go) { SP.go = 0; G.STORY.later(50, () => T.spar()); } else if (id === 'hub_shrine' && SP.back) { SP.back = 0; if (!SP.again) G.STORY.later(50, () => T.noon()); } else if (id === 'hub_shrine' && T.morning()) G.STORY.later(60, () => { if (!G.DLG.active() && !T.on) T.dawn(T.dd || (() => T.ban && T.ban())); });
    return r; };

  /* ---------- 鐵心 ---------- */
  const smithy = (tab, it) => { G.SHOP.open('smith_village', { name: '鐵心', pid: 'smith' }); G.SHOP.tab = tab < 0 ? 0 : tab; G.SHOP.sel = 0; if (it) G.FORGE.sel = it; }, fgTab = () => 2 + G.SHOP.xtabs('smith').indexOf('強化');
  /* 第一次說話：帶他看一遍鍛冶舖（只看，不動手） */
  T.forge1 = function (done) { const b = rd().bag, it = b.filter(i => G.RPG.TPL[i.t].slot === 'weapon').pop() || rd().eq.weapon; talk(G.LN('tut.fg0'), () => soon(() => { smithy(0);
    T.run(zip(G.LN('tut.fg1'), [{ at: 'list:inkshop', look: 1 }, { at: 'tab:賣出', look: 1 }, { at: () => 'tab:' + (G.SHOP.ui.WS.smith || '強化'), ok: () => G.SHOP.tab > 1 }, { pre: () => smithy(fgTab(), it), at: 'list:inkfg', look: 1 }, { at: ['line:強化', 'line:攻擊'], look: 1 }, { at: ['line:錢', 'line:鐵砂'], look: 1 }, { at: 'back', ok: () => !M.open || G.SHOP.tab < 2 }]), () => { close(); done(); }); }, 6)); };
  /* 青石拿回來：自己敲第一下（不收錢、不用料、一定成功）。中途跳過＝鐵心替他敲 */
  T.forge = function (done) { const F2 = G.FORGE2, it = rd().eq.weapon; if (!it || F().freeEn) return done(0); const n0 = it.en || 0, up = () => (it.en || 0) > n0; smithy(fgTab(), it); F2.free = 1;
    T.run(zip(G.LN('tut.fg'), [{ at: 'line:錢', look: 1 }, { at: 'btn:強化到 +' + (n0 + 1), ok: up }, { pre: () => { F2.free = 0; }, at: ['line:強化', 'line:攻擊'], look: 1 }, { at: 'back', ok: () => !M.open || G.SHOP.tab < 2 }]), () => { F2.free = 0; if (!up()) { it.en = n0 + 1; G.RPG.recalc(); } F().freeEn = 1; dirty(); close(); done(1); }); };
}));
