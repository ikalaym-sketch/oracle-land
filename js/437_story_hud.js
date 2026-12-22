/* ============================================================
 * 檔名    : 437_story_hud.js
 * Version : r3.829.0  (2026-12-23)　程式打包成四包；舊選單與舊戰鬥介面刪除；橫幅、提示框、名牌、地名、區域等級、招名、練習卡、下拉小窗改水墨；補回夥伴信物
 * 舊版    : r3.828.0  (2026-12-22)　劇情模式水墨：頭目血條全部統一（本傳、外傳、終章、野外頭目、劍豪、龍篇），任務條、提示字、路人說話泡泡換新；修正外傳與終章頭目血條誤用多隻頭目的小字版；窄螢幕血條不再被小地圖蓋住
 * 舊版    : r3.827.0  (2026-12-22)　新增：劇情模式水墨左上狀態與小地圖墨底
 * 內容    : ・G.SUMI：墨筆素材（a/ui/sumi_ink.webp：黑 3 筆、紅、米）；stroke 一筆、panel 整塊墨底（組好後快取）
 *           ・shore 墨岸（對話框底，跟選單下緣同一張圖）、block 包住內容的墨塊（四邊筆刷毛邊）、both 兩端飛白、one 一筆、btn 筆刷按鈕、mid 上方中間的空位
 *           ・hero：主角半身像＋名字／等級／生命＋生命條（30% 刻度、扣血殘影）＋氣條；危急＝暗紅墨點，奧義可用＝金色斜切
 *           ・party／ally：夥伴與助戰妖怪一列（半身像、名字、狀態、生命條、連攜細線）；一列一個點擊區
 *           ・look／actBust：主角目前的外觀；沒有半身像的外觀用動作圖站姿的上半身
 * 說明    : 天下爭霸不使用；素材沒載到時改畫深色底，操作不受影響。
 * 依賴    : 04_ui（UI.draw 呼叫 hero）、49_party（PY.hud 呼叫 party）、142_yvent（ally）、161_hud2（panel、tab）、176_skin2、145_leon
 * ============================================================ */
'use strict';
(function () {
  const ctx = G.ctx, SU = G.SUMI = {}, H = G.H, A = G.ANIM;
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
  (function hk() { if (!G.UI || !G.UI.draw) return setTimeout(hk, 60); const u0 = G.UI.draw; G.UI.draw = function () { stk = 0; fr++; RP = RC; RC = []; return u0.apply(this, arguments); }; })();
  SU.bubY = y => Math.max(y, G.UI.ban && G.UI.banB > SU.low() ? G.UI.banB + 44 * G.FS() : SU.low() + 56 * G.FS());   /* 對手的喊話：讓開上方的血條與橫幅 */
  /* 路人說話：和紙色的一筆，尖角在 (x, y)。o＝{ max, a, z, keep }；keep＝不超出畫面（螢幕座標時用） */
  SU.bub = function (x, y, t, o) { o = o || {}; const z = o.z || 11.5, fs = z * G.FS(); ctx.save(); ctx.globalAlpha *= o.a === undefined ? 1 : Math.max(0, Math.min(1, o.a)); ctx.font = `700 ${fs}px ${G.FONT_S}`; const L = G.wrap(t, o.max || 190 * G.FS()), w = Math.max(...L.map(l => ctx.measureText(l).width)) + 34, h = L.length * fs * 1.42 + 13; let bx = x - w / 2; if (o.keep) bx = Math.max(4 + G.SAFE.l, Math.min(G.LW - w - 4 - G.SAFE.r, bx));
    if (o.top !== undefined && y - h - 6 < o.top) y = (o.alt === undefined ? o.top : Math.max(o.top, o.alt)) + h + 6;   /* 上面放不下：往下收（top＝可用的最上緣；alt＝頭上有名牌時改從名牌下方開始） */
    const tx = Math.max(bx + 22, Math.min(bx + w - 22, x)), by = y - h - 6; SU.both(bx, by, w, h, 18, 'cream'); ctx.fillStyle = '#EFE2C6'; ctx.beginPath(); ctx.moveTo(tx - 6, y - 8.5); ctx.lineTo(tx + 6, y - 8.5); ctx.lineTo(x, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2B211A'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; L.forEach((l, i) => ctx.fillText(l, bx + w / 2, by + 7 + fs * .71 + i * fs * 1.42)); ctx.restore(); };
  /* 名牌、小標、提示：一筆墨，兩端飛白（on＝朱紅）。cx＝中心（al＝'right' 時是右緣）、cy＝中線；o＝{ z 字級, col, on, ico 左邊留給圖示的寬, max 字最寬 }；寬度取 8 的倍數，同寬共用快取 */
  SU.tag = function (cx, cy, t, o) { o = o || {}; const z = o.z || 12, ico = o.ico || 0, q = Math.min(wd(t, z), o.max || 1e9), w = Math.ceil((q + ico + 28) / 8) * 8, h = Math.round(z * G.FS() * 1.25 + 9), x = o.al === 'right' ? cx - w : cx - w / 2;
    SU.both(x, cy - h / 2, w, h, Math.min(16, w * .2), o.on ? 'red' : 'b'); fitT(t, x + (w + ico) / 2, cy + 1, q + 1, z, o.col || COL.txt, 'center'); return { x, y: cy - h / 2, w, h, tx: x + (w + ico) / 2 - q / 2 }; };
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
    plate('a', x + 46 * k, iy, R - x - 46 * k, ih, 34 * k);
    G.UI.HPB = { bx, bw, by, qy, qh, py: iy, ph: ih };
    /* 扣血殘影：換人操作就重算 */
    const id = PH.nm || 'soma', mx = Math.max(1, PH.hpMax || 0); let L = G.UI._loss; if (!L || L.id !== id) L = G.UI._loss = { hp: PH.hp, last: PH.hp, t: 0, id };
    if (PH.hp > L.last) L.hp = PH.hp; else if (PH.hp < L.last) L.t = G.t + 48; if (G.t > L.t) L.hp += (PH.hp - L.hp) * .15; if (L.hp < PH.hp) L.hp = PH.hp; L.last = PH.hp;
    /* 生命、氣 */
    bar(bx, by, bw, bh, L.hp / mx, COL.loss); if (PH.hp > 0) bar(bx, by, bw, bh, PH.hp / mx, COL.hp, 'rgba(0,0,0,0)');
    { const mx3 = bx + bw * .3; ctx.fillStyle = COL.gold; ctx.beginPath(); ctx.moveTo(mx3 - 3.2 * k, by + bh - 3 * k); ctx.lineTo(mx3 + 3.2 * k, by + bh - 3 * k); ctx.lineTo(mx3, by + bh + 1.6 * k); ctx.fill(); }
    const qw = bw - 32 * k, rdy = ultReady(); bar(bx, qy, qw, qh, rd.qi / 100, full ? '#8FF3E8' : COL.qi);
    G.txt(full ? '氣滿' : '氣' + Math.floor(rd.qi), bx + bw, qy + qh / 2 + .5, 11, full ? '#A8FFF4' : COL.txt, 'right', G.FONT_S, 900);
    if (rdy) { const gx = bx + bw + 7 * k, gy = qy - 2 * k, gh = qh + 6 * k; ctx.fillStyle = COL.gold; ctx.beginPath(); ctx.moveTo(gx + 6 * k, gy); ctx.lineTo(gx + 10 * k, gy - 1); ctx.lineTo(gx + 4.5 * k, gy + gh); ctx.lineTo(gx + 1.5 * k, gy + gh - 1); ctx.fill(); ctx.fillStyle = 'rgba(255,236,170,.8)'; ctx.fillRect(gx + 11 * k, gy + 2, 1, gh * .5); }
    if (low) { ctx.fillStyle = COL.bad; [[14, -3, 2.6], [21, 1, 1.7], [18, 8, 3.1], [26, 5, 1.3], [27, -5, 1.1]].forEach(([dx, dy, r]) => { ctx.beginPath(); ctx.ellipse(bx + bw + dx * k, by + dy * k, r * k, r * k * .86, dx, 0, 6.283); ctx.fill(); }); }
    /* 半身像 */
    if (im) { const c = cut(im, 68 * k, 1); if (c) { const w = Math.min(c.w, 84 * k); ctx.drawImage(c.c, x + 48 * k - w / 2, y - 1, w, c.h * w / c.w); } }
    else if (PH.port) { const r = 28 * k, cx = x + 46 * k, cy = y + 36 * k; ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); ctx.clip(); PH.port(cx - r, cy - r, r * 2); ctx.restore(); }
    /* 名字、等級、生命 */
    const nm = PH.nm || '蒼真', lv = rd.pk ? '巔' + rd.pk : 'Lv.' + rd.lv, hp = Math.ceil(Math.max(0, PH.hp)).toLocaleString() + ' / ' + Math.round(PH.hpMax || 0).toLocaleString();
    G.txt(nm, bx, ny, 14, COL.txt, 'left', G.FONT_S, 900); const n1 = tw(nm, 14, 900, G.FONT_S); G.txt(lv, bx + n1 + 7 * k, ny + .5, 11, rd.pk ? '#FFB27A' : COL.gold, 'left', G.FONT_S, 900);
    const n2 = n1 + 7 * k + tw(lv, 11, 900, G.FONT_S), room = bw - n2 - 6 * k, ht = low ? '危急 ' + hp : hp; let fs = 11.5; while (fs > 8.5 && tw(ht, fs, 800) > room) fs -= .5;
    G.txt(hp, bx + bw, ny + .5, fs, low ? COL.warn : COL.txt, 'right', G.FONT, 800); if (low) G.txt('危急', bx + bw - tw(hp + ' ', fs, 800), ny + .5, fs, COL.warn, 'right', G.FONT_S, 900);
    /* 選單 */
    ctx.fillStyle = 'rgba(24,21,18,.8)'; G.rr(x - 3, y + 45 * k, 19 * k, 19 * k, 5); ctx.fill(); ctx.fillStyle = COL.txt; for (let i = -1; i <= 1; i++) { G.rr(x + 1 * k, y + (54.5 + i * 5) * k - 1, 11 * k, 2 * k, 1); ctx.fill(); }
    SU.top = iy + ih; return { x: x - 6, y: Math.max(0, y - 6), w: 92 * k, h: iy + ih - y + 4 }; };

  /* ---------- 夥伴／助戰一列 ---------- */
  const NMW = {}; /* 第一列往下讓 6，血條下面那排是增益圖示 */ const PITCH = () => 45 * K(), rowY = i => (SU.top || G.SAFE.t + 73) + 19 * K() + i * PITCH();
  let WR = 64;
  /* o：{ im 半身像, top 取幾成, nm, st, stc, hp 0～1, link 0～100, life 0～1, down } */
  function row(i, o) { const k = K(), x = X0(), y = rowY(i), bx = x + 52 * k, bw = WR; ctx.save(); if (o.down) ctx.globalAlpha *= .6;
    plate('bca'[i % 3], x + 30 * k, y + 1 * k, bx + bw + 20 * k - x - 30 * k, 30 * k, 18 * k);
    const c = o.im && cut(o.im, 33 * k, o.top || .8); if (c) { const w = Math.min(c.w, 48 * k), h = c.h * w / c.w; ctx.drawImage(c.c, x + 26 * k - w / 2, y + 31 * k - h, w, h); } else G.txt(o.nm[0], x + 28 * k, y + 16 * k, 18, COL.txt, 'center', G.FONT_S, 900);
    G.txt(o.nm, bx, y + 11 * k, 11.5, COL.txt, 'left', G.FONT_S, 900); if (o.st) G.txt(o.st, bx + bw, y + 11 * k, 11, o.stc || COL.txt, 'right', G.FONT_S, 900);
    bar(bx, y + 19 * k, bw, 5 * k, o.hp, o.down ? '#8A8478' : COL.ally);
    if (o.link > 0 && !o.down) { const f = o.link >= 100; ctx.fillStyle = f ? COL.gold : '#5FB8FF'; ctx.fillRect(bx + 1, y + 25.6 * k, (bw - 2) * Math.min(1, o.link / 100), 1.8 * k); }
    if (o.life !== undefined) { ctx.fillStyle = COL.gold; ctx.fillRect(bx + 1, y + 25.6 * k, (bw - 2) * Math.max(0, Math.min(1, o.life)), 1.8 * k); }
    ctx.restore(); return { x: x - 4, y: y + 16 * k - PITCH() / 2, w: bx + bw + 14 * k - x, h: PITCH(), r: bx + bw + 14 * k, m: y + 14 * k }; }
  const bustOf = (id, face) => { const n = 'bust_' + id, I = G.IMG; if (I[n]) return I[n]; if (!I['_rq_' + n]) { I['_rq_' + n] = 1; G.ASSET.img(n, 'a/bust/' + n + '.webp?v=' + G.VER).catch(() => {}); } if (I[face]) return I[face]; if (!I['_rq_' + face]) { I['_rq_' + face] = 1; G.ASSET.img(face, 'a/' + face + '.webp').catch(() => {}); } return null; };
  SU.party = function (PY, BTN, bubble) { const L = PY.list.map(P => { const D = PY.DEF[P.id], cd = P.cd.cmd || 0, down = P.st === 'down', rd = P.link >= 100; return { P, D, down, st: down ? '倒地' : rd ? '大連攜' : cd > 0 ? Math.ceil(cd / 60) + ' 秒' : '指令', stc: down ? '#B8AFA0' : rd ? COL.gold : cd > 0 ? COL.sub : COL.txt }; });
    let w = 66 * K(); for (const o of L) w = Math.max(w, tw(o.D.name, 11.5, 900, G.FONT_S) + tw('大連攜', 11, 900, G.FONT_S) + 8 * K()); WR = w;   /* 每一列的條一樣長 */
    L.forEach((o, i) => { const P = o.P, b = row(i, { im: bustOf(P.id, o.D.face), nm: o.D.name, st: o.st, stc: o.stc, hp: P.hp / Math.max(1, P.hpMax), link: P.link, down: o.down }); BTN.push({ x: b.x, y: b.y, w: b.w, h: b.h, P }); bubble(P, b.r + 2, b.m); });
    SU.bot = rowY(L.length); };
  SU.ally = function (i, o) { WR = Math.max(WR, 66 * K(), tw(o.nm, 11.5, 900, G.FONT_S) + 4); row(i, o); SU.bot = rowY(i + 1); };
})();
