/* ============================================================
 * 檔名    : 438_ink_page.js
 * Version : r3.832.0  (2026-12-23)　戰鬥成長改制（裝備點數、會心、修練、武技係數）；白丸護衛改頭目減傷；困難以上舊章節敵人跟上主角等級；傷害數字重新設計；圖鑑補齊外傳與守護之龍；四套舊外觀換 400px
 * 舊版    : r3.831.0  (2026-12-23)　首頁全新（赤富士曙光開場、風起楓落、和紙鋪開；四個入口各有對句與轉場）；61 張地圖換成角色比例並重描範圍、出口、遮擋；平板與電腦畫面重新排版、滾輪換視角、介面大小
 * 舊版    : r3.829.0  (2026-12-23)　程式打包成四包；舊選單與舊戰鬥介面刪除；橫幅、提示框、名牌、地名、區域等級、招名、練習卡、下拉小窗改水墨；補回夥伴信物
 * 舊版    : r3.827.0  (2026-12-22)　新增：劇情模式水墨頁共用外框與元件
 * 內容    : ・IP.open(o)：左墨色選單（圖示＋標題＋分頁＋數字）、右和紙內容、下墨色底列（說明＋返回）；開關與捲動沿用 UV.openNpc
 *           ・元件：head 標題線、list 清單（選中＝紅筆）、name 大標＋紅印、diff 一排選項、row 一行資料、btn 墨筆按鈕、para 折行、art 大圖
 *           ・rematch(o)：再戰頁（清單＋對手大圖＋難度與獎勵＋出戰），五條大橋、劍豪、鎮妖塔、器魂、隱藏頭目共用
 * 說明    : 外框每種尺寸只組一次；大圖用半身像（512），沒有半身像的頭目用動作圖、不硬放大。素材沒載到時改畫純色底，操作不受影響。
 *           天下爭霸不使用。
 * 依賴    : 188_uiv2（openNpc、M.draw）、437_story_hud（G.SUMI.stroke／cut）
 * ============================================================ */
'use strict';
(function () {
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
  IP.wid = wid; const chev = IP.chev = (x, y, r, c) => { ctx.strokeStyle = c; ctx.lineWidth = 1.5 * IP.z; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.stroke(); ctx.lineCap = 'butt'; };
  const hit = (x, y, w, h, f) => M.hits.push({ x, y, w, h, f });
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
  IP.head = function (t, x, y, w, rt) { const z = IP.z; if (rt && wid(t, 12, 900) + wid(rt, 12, 700) > w - 34 * z) rt = '';   /* 太窄：右邊的數字讓給標題 */ const rw = rt ? wid(rt, 12, 700) + 8 * z : 0; TF(t, x + 14 * z, y, w - 26 * z - rw, 16, C.ink, 'left', 900, 11); if (rt) T(rt, x + w - 12 * z, y, 12, C.sub, 'right', 700); const ly = y + 14 * z * Math.max(1, G.FS0()); line(x + 8 * z, ly, w - 12 * z, 'rgba(110,74,48,.75)', 1); dia(x + w - 4 * z, ly + .5, 3.2 * z); return ly + 7 * z; };
  /* items：{ n, tag, tagc, dim, icon, ring, mark（◆勾選／◇沒勾）, col }；選中＝紅筆 */
  IP.list = function (key, x, y, w, h, L, cur, set, o) { o = o || {}; const z = IP.z, U = M.ui, RH = o.rh || Math.max(35 * z, 29 * fsz()), tot = L.length * RH; if (tot > h) h = Math.floor(h / RH) * RH; const off = U.scrollArea(key, x, y, w, h, tot); U.clip(x - 8 * z, y, w + 10 * z, h);
    L.forEach((it, i) => { const yy = y + off + i * RH, on = i === cur; if (yy > y + h || yy + RH < y) return;
      if (on) BR('red', x - 6 * z, yy + 2 * z, w + 2 * z, RH - 4 * z, 24 * z, '', wipe(key + i)); else if (i < L.length - 1 && i + 1 !== cur) line(x + 2 * z, yy + RH - .5, w - 12 * z);
      let tw = 0; if (it.tag) { tw = wid(it.tag, 11, 700) + 10 * z; T(it.tag, x + w - 12 * z, yy + RH / 2 + 2, 11, on ? '#FFDFA8' : it.tagc || C.sub, 'right', 700); }
      let nx = x + 8 * z; if (it.mark !== undefined) { const r = 5.2 * z, my = yy + RH / 2; if (it.mark) dia(nx + r, my, r, C.red); else { ctx.strokeStyle = 'rgba(110,74,48,.6)'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(nx + r, my - r); ctx.lineTo(nx + r * 2, my); ctx.lineTo(nx + r, my + r); ctx.lineTo(nx, my); ctx.closePath(); ctx.stroke(); } nx += r * 2 + 9 * z; } else if (it.icon && w > 165 * z) { const is = Math.min(27 * z, RH - 7 * z), cx = x + 8 * z + is / 2, cy = yy + RH / 2; ctx.fillStyle = '#2B211A'; ctx.beginPath(); ctx.arc(cx, cy, is / 2, 0, 6.283); ctx.fill(); ctx.strokeStyle = it.ring || 'rgba(224,172,88,.75)'; ctx.lineWidth = 1.2; ctx.stroke(); it.icon(cx - is * .4, cy - is * .4, is * .8); nx += is + 7 * z; }
      TF(it.n, nx, yy + RH / 2 + 2, x + w - 14 * z - tw - nx, 14.5, on ? C.cream : it.dim ? C.dim : it.col || C.ink, 'left', on ? 900 : 700);
      const t0 = Math.max(yy, y), b0 = Math.min(yy + RH, y + h); if (b0 > t0) hit(x - 4 * z, t0, w, b0 - t0, () => set(i)); });
    ctx.restore(); IP.more(x + w / 2 - 4 * z, y + h + 5 * z, -off + h < tot - 4); };
  /* 可捲動的一塊：f(y) 畫內容並回傳結尾 y；內容高度記在 key，下一格就有捲動範圍 */
  /* 捲動邊緣淡出：把底圖那一條用漸層蓋回去（同位置同尺寸只做一次） */
  const FD = new Map(); function fade(x, y, w, h, up) { const c0 = BG && BG.c; if (!c0) return; const D = c0.width / Math.ceil(G.LW * Math.min(2, G.DPR || 2)) * Math.min(2, G.DPR || 2), X = Math.max(0, Math.round(x * D)), Y = Math.round(y * D), W = Math.min(c0.width - X, Math.round(w * D)), H = Math.round(h * D), k = [BG.key, X, Y, W, H, up].join(); let c = FD.get(k); if (!c) { c = document.createElement('canvas'); c.width = Math.max(1, W); c.height = Math.max(1, H); const g = c.getContext('2d'); g.drawImage(c0, X, Y, W, H, 0, 0, W, H); g.globalCompositeOperation = 'destination-in'; const q = g.createLinearGradient(0, up ? H : 0, 0, up ? 0 : H); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(.85, '#000'); g.fillStyle = q; g.fillRect(0, 0, W, H); FD.set(k, c); if (FD.size > 8) FD.delete(FD.keys().next().value); } ctx.drawImage(c, X / D, Y / D, W / D, H / D); }
  const TOT = {}; IP.scroll = function (key, x, y, w, h, f) { const U = M.ui, z = IP.z, tot = TOT[key] || 0, off = U.scrollArea(key, x - 4 * z, y, w + 8 * z, h, tot); U.clip(x - 6 * z, y, w + 12 * z, h); let e = y; try { e = f(y + off); } finally { ctx.restore(); } TOT[key] = e - (y + off); if (-off + h < tot - 6) fade(x - 6 * z, y + h - 20 * z, w + 12 * z, 20 * z, 0); if (off < -2) fade(x - 6 * z, y, w + 12 * z, 14 * z, 1); IP.more(x + w / 2, y + h - 1 * z, -off + h < tot - 6); };
  /* 圓格：每列 cols 個；items { n, draw(x, y, s), ring, up, dot, lk, dim, sub }；選中＝朱紅底 */
  IP.grid = function (key, x, y, w, h, L, cur, set, o) { o = o || {}; const z = IP.z, U = M.ui, cols = o.cols || 3, CW = w / cols, lh = 15 * fsz(), rows = Math.max(o.rows || 2, Math.floor(h / (Math.min(CW * .92, 82 * z) + lh + 10 * z))), RH = h / rows, tot = Math.ceil(L.length / cols) * RH, r = Math.min(CW * .4, (RH - lh - 10 * z) / 2, 38 * z), off = U.scrollArea(key, x, y, w, h, tot); U.clip(x - 4 * z, y, w + 8 * z, h);
    L.forEach((it, i) => { const cx = x + (i % cols + .5) * CW, yy = y + off + Math.floor(i / cols) * RH, cy = yy + r + 4 * z, on = i === cur; if (yy > y + h || yy + RH < y) return; IP.disc(cx, cy, r, on, it.ring); if (it.draw) { ctx.save(); if (it.dim) ctx.globalAlpha *= .4; it.draw(cx - r * .74, cy - r * .74, r * 1.48); ctx.restore(); }
      if (it.up) T('▲', cx + r * .72, cy - r * .68, 13, '#2F8F3A', 'center', 900); if (it.dot) { ctx.fillStyle = '#D8432C'; ctx.beginPath(); ctx.arc(cx - r * .74, cy - r * .7, 4 * z, 0, 6.283); ctx.fill(); } if (it.lk) { ctx.fillStyle = C.red; G.rr(cx + r * .42, cy + r * .5, 17 * z, 17 * z, 3); ctx.fill(); T('鎖', cx + r * .42 + 8.5 * z, cy + r * .5 + 9 * z, 10.5, C.cream, 'center', 900); }
      TF(it.n, cx, cy + r + 5 * z + lh / 2, CW - 6 * z, 12.5, on ? C.red : it.dim ? C.dim : C.ink, 'center', on ? 900 : 700, 9); U.hit(cx - CW / 2, yy, CW, RH, () => set(i)); });
    ctx.restore(); IP.more(x + w / 2, y + h + 1 * z, -off + h < tot - 6); };
  IP.disc = (cx, cy, r, on, ring) => { const g = ctx.createRadialGradient(cx - r * .3, cy - r * .4, r * .1, cx, cy, r); g.addColorStop(0, on ? '#B53A26' : '#43332A'); g.addColorStop(1, on ? '#7E1E12' : '#251A14'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); ctx.fill(); ctx.strokeStyle = ring || (on ? '#E9B06A' : 'rgba(224,172,88,.8)'); ctx.lineWidth = Math.max(1.4, r * .05); ctx.stroke(); if (on) { ctx.strokeStyle = '#A02E1E'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, r + 2.6, 0, 6.283); ctx.stroke(); } };
  /* 裝備說明：名字＋品質印＋每列數值（有 cmp＝跟身上比，變好的排前面）＋套裝、靈紋；by＝下面按鈕的上緣 */
  IP.item = function (a, x, w, it, cmp, by) { const z = a.z, Rr = G.RPG, t = Rr.TPL[it.t], q = Rr.QUAL[it.q], st = Rr.itemStats(it), cs = cmp && cmp !== it ? Rr.itemStats(cmp) : null, req = Rr.reqOf(it), y0 = IP.name(Rr.name(it), x, a.y + 48 * z, w, q.n, 20, UV.inv(q.c)), K = Math.max(1, G.FS0()), rh = Math.max(24 * z, 20.5 * fsz()), un = k => { const f = Rr.AFF[k]; return f ? f[2] || '' : ''; }, nm = k => Rr.STATN[k] || (Rr.AFF[k] || [k])[0], nf = (v, k) => (Math.abs(v) >= 1000 && un(k) !== '%' ? Math.round(v) : Math.round(v * 10) / 10) + un(k);
    IP.scroll('inkit' + (it.u || 0), x, y0, w, by - y0 - 4 * z, y => { y = IP.row(Rr.SLOTN[t.slot] + '　Lv ' + it.lv + (it.en ? '　+' + it.en : ''), '需求 Lv ' + req, x, y, w, rh, req > Rr.d().lv ? C.red : C.sub);
      const rk = k => cs ? st[k] === undefined ? 4 : cs[k] === undefined ? 1 : st[k] > cs[k] ? 0 : st[k] === cs[k] ? 2 : 3 : 0, ks = Object.keys(st).filter(k => st[k]).concat(cs ? Object.keys(cs).filter(k => st[k] === undefined && cs[k]) : []).map((k, i) => [k, i]).sort((p, r) => rk(p[0]) - rk(r[0]) || p[1] - r[1]).map(p => p[0]), dw = cs ? wid('▲0000.0', 12.5, 900) : 0;
      for (const k of ks) { const dv = cs ? Math.round(((st[k] || 0) - (cs[k] || 0)) * 10) / 10 : 0, lost = st[k] === undefined; T(nm(k), x, y + rh / 2 + 1, 13, C.sub); T(lost ? '失去' : '+' + nf(st[k], k) + (Rr.RT[k] ? '（' + Math.round(Rr.rtPct(st[k]) * 10) / 10 + '%）' : ''), x + w - dw - (cs ? 8 * z : 0), y + rh / 2 + 1, 13, lost ? C.dim : C.ink, 'right'); if (cs) T(dv ? (dv > 0 ? '▲' : '▼') + nf(Math.abs(dv), k) : '—', x + w, y + rh / 2 + 1, 12.5, dv > 0 ? C.up : dv < 0 ? C.red : C.dim, 'right', 900); line(x, y + rh - .5, w); y += rh; }
      if (it.set) { const S = Rr.SETS[it.set], n = (Rr.S.setCount || {})[it.set] || 0; y += 6 * z; dia(x + 5 * z, y + 9 * z * K, 3.6 * z); T('套裝【' + S.n + '】已穿 ' + n + '／4', x + 14 * z, y + 10 * z * K, 13, C.red, 'left', 900); y += 20 * z * K; y = IP.para('2 件：' + S.d2, x + 14 * z, y, w - 14 * z, 12, n >= 2 ? C.up : C.sub); y = IP.para('4 件：' + S.d4, x + 14 * z, y, w - 14 * z, 12, n >= 4 ? C.up : C.sub); }
      const RL = G.RUNE && G.RUNE.lines ? G.RUNE.lines(it) : []; if (RL.length) { y += 6 * z; dia(x + 5 * z, y + 9 * z * K, 3.6 * z); T('靈紋・招式', x + 14 * z, y + 10 * z * K, 13, C.red, 'left', 900); y += 20 * z * K; for (const [s] of RL) y = IP.para(s, x + 14 * z, y, w - 14 * z, 12, C.ink); }
      return y + 4 * z; }); };
  /* 小標＋說明 */
  IP.sec = (h, v, x, y, w, col, s) => { const z = IP.z, K = Math.max(1, G.FS0()); dia(x + 5 * z, y + 9 * z * K, 3.6 * z); T(h, x + 14 * z, y + 10 * z * K, 13, C.red, 'left', 900); return IP.para(v, x + 14 * z, y + 19 * z * K, w - 14 * z, s || 13, col || C.ink) + 5 * z; };
  /* 一排按鈕（最後一個＝主要） */
  IP.btns = function (x, y, w, L) { const z = IP.z, n = L.length, mw = n === 1 ? Math.min(w, 176 * z) : (w - (n - 1) * 5 * z) / n; let bx = n === 1 ? x + (w - mw) / 2 : x; for (const [t, f, k] of L) { IP.btn(bx, y, mw, IP.BH(), t, f, k || 'sub'); bx += mw + 5 * z; } };
  /* 下面還有：小紅三角 */
  IP.more = function (x, y, on) { if (!on) return; const z = IP.z, d = Math.sin(performance.now() / 260) * 1.2; ctx.fillStyle = C.red; ctx.beginPath(); ctx.moveTo(x - 6 * z, y - 3 + d); ctx.lineTo(x + 6 * z, y - 3 + d); ctx.lineTo(x, y + 4 * z + d); ctx.closePath(); ctx.fill(); };
  IP.seal = function (t, rx, cy, col) { const z = IP.z, w = wid(t, 12, 700) + 14 * z, h = 19 * z * Math.max(1, G.FS0() * .96); ctx.fillStyle = col || C.red; G.rr(rx - w, cy - h / 2, w, h, 3); ctx.fill(); T(t, rx - w / 2, cy + 1, 12, C.cream, 'center', 700); return w; };
  IP.name = function (t, x, y, w, seal, s, sc) { const z = IP.z, sw = seal ? IP.seal(seal, x + w, y, sc) + 8 * z : 0; TF(t, x, y, w - sw, s || 24, C.ink, 'left', 900, 13); const ly = y + 17 * z * Math.max(1, G.FS0()); line(x, ly, w, 'rgba(110,74,48,.6)', 1); return ly + 6 * z; };
  /* 一排選項（難度）：選中＝紅筆；off＝還不能選 */
  IP.diff = function (x, y, w, h, L, cur, set) { const n = L.length, iw = w / n; L.forEach((it, i) => { const ix = x + i * iw, on = i === cur; if (on) BR('red', ix - 2, y + h * .06, iw + 2, h * .88, Math.min(20 * IP.z, iw * .3), ''); TF(it.t, ix + iw / 2, y + h / 2 + 2, iw - 6, 13.5, on ? C.cream : it.off ? C.dim : C.ink, 'center', on ? 900 : 700); if (!on && !it.off) hit(ix, y, iw, h, () => set(i)); }); return y + h; };
  IP.row = function (l, v, x, y, w, h, col) { T(l, x, y + h / 2 + 1, 13, C.sub, 'left', 700); const lw = wid(l, 13, 700); if (v !== undefined) TF(v, x + w, y + h / 2 + 1, w - lw - 12 * IP.z, 13, col || C.ink, 'right', 700); line(x, y + h - .5, w); return y + h; };
  IP.rh = () => Math.max(26 * IP.z, 22 * fsz());
  /* 按鈕：main 黑筆、sub 米色筆、off 淡掉（按了照樣回報原因） */
  IP.btn = function (x, y, w, h, t, f, kind) { const off = kind === 'off', sub = kind === 'sub'; ctx.save(); if (off) ctx.globalAlpha *= .42; BR(sub ? 'cream' : 'a', x, y, w, h, Math.min(h * .9, w * .24), 'both'); ctx.restore(); TF(t, x + w / 2, y + h / 2 + 2, w - Math.min(h * 1.1, w * .3), sub ? 14 : 15.5, sub ? C.ink : off ? '#5A4634' : C.cream, 'center', 900); if (f) hit(x, y - 3, w, h + 6, f); };
  IP.BH = () => 37 * IP.z * Math.min(1.12, Math.max(1, G.FS0()));
  IP.para = function (t, x, y, w, s, col, lh, wt, max) { ctx.font = `${wt || 700} ${s * fsz()}px ${F()}`; let L = G.wrap(String(t), w); if (max && L.length > max) { L = L.slice(0, max); L[max - 1] = L[max - 1].slice(0, -1) + '…'; } lh = (lh || s * 1.5) * fsz(); L.forEach((q, i) => T(q, x, y + lh * (i + .5), s, col || C.ink, 'left', wt || 700)); return y + L.length * lh; };

  /* ---------- 大圖 ---------- */
  const BI = new Map(); function bust(k) { let o = BI.get(k); if (o) { BI.delete(k); BI.set(k, o); return o; } o = { im: new Image(), ok: 0, bad: 0 }; o.im.onload = () => { o.ok = 1; }; o.im.onerror = () => { o.bad = 1; }; o.im.src = 'a/bust/bust_' + k + '.webp?v=' + G.VER; BI.set(k, o); if (BI.size > 8) BI.delete(BI.keys().next().value); return o; }
  const ST = { ezo: ['hearth_goddess'], ezo_shadow2: ['hearth_goddess'], orochi: ['b_orochi'], omagatsuhi: ['b_omagatsuhi'], tsuchigumo: ['b_tsuchigumo'], kyubi_h: ['kyubi'], oni: ['oniou'], kappa: ['kappa_general'], kama: ['kamaitachi'], gojo_benkei: ['benkei'], fumu_toki: ['toki'], fumu_tetsuzo: ['tetsuzo'], fumu_gensaku: ['gensaku'], mb_izumo3: ['zenki', 'goki'], sz_tu_gang: ['sz_tu_gang'], sz_helian_mo: ['sz_helian_mo'], sz_ab_fenrir: ['gd_fenrir_abyss'], sz_ab_surtr: ['gd_surtr_abyss'], sz_ab_loki: ['gd_loki_abyss'], sz_luo_duel: ['luo_qianji'], taotie: ['taotie'], taowu: ['taowu'],
    ezo_shadow: [], mb_fuji3: [], mb_sky2: [], mb_sky3: [] };
  /* 不只一位的頭目：每一位都要出現。b＝半身像、u＝動作圖集、p＝圖集裡的動作字首、n＝名字；沒有 b 的先畫動作圖（補了半身像只要在這裡加 b） */
  const MB = { w_bear: [{ b: 'bear_spirit', u: 'b_ezo', p: 'bear' }], w_hearth: [{ b: 'hearth_goddess', u: 'b_ezo', p: 'hearth' }], w_ise: [{ b: 'ise_yoshimori', u: 'b_mb_ise' }], w_kamei: [{ b: 'kamei_shigekiyo', u: 'b_mb_kamei' }], w_kaison: [{ b: 'hitachibo_kaison', u: 'b_mb_kaison' }], w_byakko: [{ b: 'byakko', u: 'b_mb_byakko' }], w_suzaku: [{ b: 'suzaku', u: 'b_mb_suzaku' }], w_seiryu: [{ b: 'seiryu', u: 'b_mb_seiryu' }], w_genbu: [{ b: 'genbu', u: 'b_mb_genbu' }], w_zenki: [{ b: 'zenki', u: 'b_mb_zenki' }], w_goki: [{ b: 'goki', u: 'b_mb_goki' }], w_kama1: [{ b: 'kamaitachi', u: 'b_kama', p: 'kama1' }], w_kama2: [{ b: 'kama2', u: 'b_kama', p: 'kama2' }], w_kama3: [{ b: 'kama3', u: 'b_kama', p: 'kama3' }], w_hel: [{ b: 'gd_hel', u: 'b_gd_hel', p: 'hel' }], w_garm: [{ u: 'b_gd_hel', p: 'garm' }], w_urd: [{ u: 'b_gd_norns', p: 'urd' }], w_verdandi: [{ u: 'b_gd_norns', p: 'ver' }], w_skuld: [{ u: 'b_gd_norns', p: 'sku' }],   /* 圖鑑：一位一筆 */
    ezo: [{ n: '爐火女神', b: 'hearth_goddess', u: 'b_ezo', p: 'hearth' }, { n: '熊靈', b: 'bear_spirit', u: 'b_ezo', p: 'bear' }], ezo_shadow: [{ b: 'bear_spirit', u: 'b_ezo', p: 'bear' }], ezo_shadow2: [{ b: 'hearth_goddess', u: 'b_ezo', p: 'hearth' }],
    mb_fuji2: [{ n: '武藏坊弁慶', b: 'benkei', u: 'b_mb_benkei' }, { n: '伊勢義盛', b: 'ise_yoshimori', u: 'b_mb_ise' }], mb_fuji3: [{ n: '龜井重清', b: 'kamei_shigekiyo', u: 'b_mb_kamei' }, { n: '常陸坊海尊', b: 'hitachibo_kaison', u: 'b_mb_kaison' }], mb_sky2: [{ n: '白虎', b: 'byakko', u: 'b_mb_byakko' }, { n: '朱雀', b: 'suzaku', u: 'b_mb_suzaku' }], mb_sky3: [{ n: '青龍', b: 'seiryu', u: 'b_mb_seiryu' }, { n: '玄武', b: 'genbu', u: 'b_mb_genbu' }],
    mb_izumo3: [{ n: '前鬼', b: 'zenki', u: 'b_mb_zenki' }, { n: '後鬼', b: 'goki', u: 'b_mb_goki' }], kama: [{ n: '長兄', b: 'kamaitachi', u: 'b_kama', p: 'kama1' }, { n: '次兄', b: 'kama2', u: 'b_kama', p: 'kama2' }, { n: '三弟', b: 'kama3', u: 'b_kama', p: 'kama3' }], kyubi: [{ u: 'b_kyubi' }] };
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
  IP.frame = function (o) { M.hits = []; M.area = []; const FS = G.FS; G.FS0 = FS; const pine = o.pine !== false, g = geo(pine), z = IP.z = g.z; IP.tall = Math.max(1, Math.min(1.35, g.LH / (390 * z)));   /* r3.831.0：平板比手機高多少（主角、格子、主選單間距用） */ G.FS = () => FS() * z; if (BG === null) BG = undefined;
    try { ctx.drawImage(compose(g), 0, 0, G.LW, G.LH); const K = Math.min(1.18, Math.max(1, FS()));
      /* 左：標題、分頁、數字 */
      const lx = g.sl + (g.sl > 20 ? 0 : 12 * z), ty = G.SAFE.t + 40 * z, tab = o.tabs ? o.tabs() : [], is = 28 * z * K, mr = g.sl + g.mw; if (!o.bare) { icon(o.icon, lx, ty - is / 2, is); TF(o.title, lx + is + 7 * z, ty + 1, mr - lx - is - 9 * z, 20, C.gold, 'left', 900, 12); if (o.titleTap) hit(0, 0, mr, ty + is * .7, o.titleTap); }
      const st = o.stat && o.stat(), sy = g.bot - 26 * z, t0 = ty + 48 * z, ph = tab.length > 1 ? Math.min(46 * z, (sy - 32 * z * K - t0) / (tab.length - 1)) : 0, th = Math.min(32 * z * K, ph ? ph - 4 * z : 99);
      tab.forEach((b, i) => { const cy = t0 + i * ph, on = !!b.on; if (on) { BR('cream', lx - 14 * z, cy - th / 2, mr + 26 * z - lx + 14 * z, th, 40 * z, 'flip'); dia(lx + 5 * z, cy, 4.2 * z); } TF(b.t, lx + 17 * z, cy + 2, mr - lx - 17 * z, 17, on ? C.ink : b.off ? '#8E8068' : C.cream, 'left', on ? 900 : 700);
        if (b.dot) dia(lx + 17 * z + Math.min(wid(b.t, 17, 700), mr - lx - 17 * z) + 7 * z, cy - 7 * z, 3 * z, '#E2563C'); if (!on) hit(Math.max(0, lx - 14 * z), cy - ph / 2, mr + 20 * z - lx + 14 * z, ph, () => { b.f(); }); });
      /* 沒有分頁的頁面：左邊放主人的半身像 */
      if (!tab.length && o.host) { const q = bust(o.host); if (q.ok) { const top = ty + 26 * z, bh = Math.min(sy - 16 * z - top, 170 * z), c0 = art(q.im, bh); if (c0 && bh > 60) { const mx = mr + 14 * z - g.sl, k = Math.min(1, mx / c0.w), c = k < 1 ? art(q.im, bh * k) : c0; ctx.drawImage(c.c, g.sl + (mx - c.w) / 2 - 4 * z, sy - 14 * z - c.h, c.w, c.h); } } }
      const lk = o.link && o.link(); if (lk) { const w0 = Math.min(wid(lk.t, 15, 900), mr - lx - 22 * z); TF(lk.t, lx + 4 * z, sy, mr - lx - 22 * z, 15, C.gold, 'left', 900); chev(lx + 4 * z + w0 + 9 * z, sy, 4 * z, C.gold); hit(Math.max(0, lx - 10 * z), sy - 20 * z, w0 + 48 * z, 40 * z, lk.f); }
      if (st) { T(st[0], lx + 4 * z, sy, 13, '#CDBFA2', 'left', 700); const w0 = wid(st[0], 13, 700); TF(st[1], lx + 4 * z + w0 + 9 * z, sy, mr - lx - w0 - 13 * z, 15, C.gold, 'left', 900); }
      /* 下：說明、返回 */
      const nt = o.note && o.note(), aw = 20 * z, bw = wid('返回', 16, 900) + aw + 9 * z; if (nt) TF(nt, g.x, g.base + 1, g.r - g.x - bw - 24 * z, 13, C.gold, 'left', 700);
      T('返回', g.r, g.base + 1, 16, C.cream, 'right', 900); { const x0 = g.r - bw, y0 = g.base - .5; ctx.strokeStyle = C.cream; ctx.lineWidth = 1.6 * z; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x0 + aw, y0); ctx.lineTo(x0, y0); ctx.moveTo(x0 + 6 * z, y0 - 5 * z); ctx.lineTo(x0, y0); ctx.lineTo(x0 + 6 * z, y0 + 5 * z); ctx.stroke(); ctx.lineCap = 'butt'; } hit(g.r - bw - 18 * z, g.bot + 8 * z, bw + 18 * z + (G.LW - g.r), G.LH - g.bot - 8 * z, () => (o.back ? o.back() : 0) || M.close());
      /* 底列其他項目：{ t, v, f }；v＝目前的值（金字），f＝點了做什麼 */
      /* 底列圓圖：{ items:[{ draw(cx, cy, r), ring, off, dot }], cur, set(i), more:{ t, f } }；放不下就以選中的為中心，兩邊箭頭換一個 */
      const sp = o.strip && o.strip(); if (sp && sp.items.length) { const L = sp.items, mt = sp.more, m0 = mt ? wid(mt.t, 14, 900) + 26 * z : 0, x1 = g.r - bw - 26 * z - m0, r = Math.min(19 * z, (G.LH - g.S0 - g.bot) * .32), st1 = r * 2 + 8 * z, ar = 16 * z, n = Math.max(1, Math.min(L.length, Math.floor((x1 - g.x - ar * 2) / st1))), i0 = Math.max(0, Math.min(L.length - n, sp.cur - Math.floor(n / 2))), cy = g.base - 1.5 * z, xs = g.x + ar;
        if (L.length > n) { const go = d => () => sp.set(Math.max(0, Math.min(L.length - 1, sp.cur + d))); ctx.save(); ctx.globalAlpha = sp.cur > 0 ? 1 : .3; ctx.translate(g.x, 0); ctx.scale(-1, 1); chev(-7 * z, cy, 5 * z, C.gold); ctx.restore(); ctx.save(); ctx.globalAlpha = sp.cur < L.length - 1 ? 1 : .3; chev(xs + n * st1 + 2 * z, cy, 5 * z, C.gold); ctx.restore(); hit(g.x - 10 * z, g.bot + 8 * z, ar + 10 * z, G.LH - g.bot - 8 * z, go(-1)); hit(xs + n * st1 - 2 * z, g.bot + 8 * z, ar + 8 * z, G.LH - g.bot - 8 * z, go(1)); }
        for (let i = i0; i < i0 + n; i++) { const cx = xs + (i - i0 + .5) * st1, on = i === sp.cur, it = L[i], q = on ? r * 1.08 : r; IP.disc(cx, cy, q, on, it.ring); ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, q - 1, 0, 6.283); ctx.clip(); if (it.off) ctx.globalAlpha *= .45; it.draw(cx, cy, q); ctx.restore(); if (it.dot) { ctx.fillStyle = '#D8432C'; ctx.beginPath(); ctx.arc(cx + q * .72, cy - q * .72, 4 * z, 0, 6.283); ctx.fill(); } hit(cx - st1 / 2, g.bot + 8 * z, st1, G.LH - g.bot - 8 * z, () => sp.set(i)); }
        if (mt) { const mx = x1 + 12 * z; T(mt.t, mx, g.base + 1, 14, C.gold, 'left', 900); const e = mx + wid(mt.t, 14, 900); if (mt.f) { chev(e + 6 * z, g.base, 4 * z, C.gold); hit(mx - 8 * z, g.bot + 8 * z, e - mx + 22 * z, G.LH - g.bot - 8 * z, () => { IP._fx = mx; mt.f(); }); } } }
      const ft = (!(sp && sp.items.length) && o.foot && o.foot() || []).filter(Boolean); if (ft.length) { const W0 = g.r - g.x - bw - 26 * z, nw = ft.map(q => (q.t ? wid(q.t, 14, 700) + 9 * z : 0) + (q.v ? wid(q.v, 14, 900) : 0) + 26 * z), sum = nw.reduce((p, v) => p + v, 0), eq = W0 / ft.length, ov = Math.max(...nw) > eq, WS = nw.map(v => !ov ? eq : sum <= W0 ? v + (W0 - sum) / ft.length : v * W0 / sum); let xf = g.x; ft.forEach((q, i) => { const cw = WS[i], x0 = xf, tm = cw - 20 * z, tw = q.t ? (q.v ? wid(q.t, 14, 700) + 9 * z : Math.min(tm, wid(q.t, 14, 700))) : 0, mv = cw - tw - 24 * z; if (q.t) { if (q.v) T(q.t, x0, g.base + 1, 14, C.cream, 'left', 700); else TF(q.t, x0, g.base + 1, tm, 14, C.gold, 'left', 700); } let e = x0 + tw; if (q.v) { const [vt, vs] = fit(q.v, mv, 14, 900); T(vt, e, g.base + 1, vs, C.gold, 'left', 900); e += wid(vt, vs, 900); }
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
  IP.cols = a => { const z = a.z, rw = Math.max(224 * z, Math.min(292 * z, a.w * .415)), lw = Math.max(136 * z, Math.min(212 * z, a.w * (a.w < 480 * z ? .4 : .315))); return { lw, rw, rx: a.x + a.w - rw, hy: Math.max(a.y + 14 * z, a.brush(a.x + 14 * z) - 2) }; };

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
})();
