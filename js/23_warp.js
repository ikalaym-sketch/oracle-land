/* ==========================================================================
 * 神諭之地 重製版 — 23_warp.js
 * Version : r3.817.0  (2026-12-20)　天下爭霸戰鬥改用本傳引擎：攻城守城、探索試煉、出征武將全上場、自動作戰、倒下重整、野戰限時
 * 舊版    : r3.669.0  (2026-12-11)　時雨教學：第一次到兩岸城（舊存檔下次進城或第一次找他）自我介紹、傳送，並說明右上小地圖（分頁看任務、再點收起、鏡頭遠近、點小圖開行旅繪圖・還在畫）；說明時小地圖外框閃金光；守家改名防衛；時雨自稱改「我」；頭上標籤傳送役改渡口；合戰判斷改用 G.KZA()（含天下爭霸 431）
 * 舊版    : r3.668.0  (2026-12-11)　祕境：副本改由妖怪村河童長者帶路（初見與之後不同對話）、和風驛站畫面（木札清單、首領層縮圖＋半身像、①～④層預覽、首勝朱印、難度膠囊）；時雨改名、選項改成搭渡船／送我去任務的地方／出陣・合戰／前往妖怪村（妖怪村開放後才有，初次有引導對話）；合戰畫面同一套和風版型
 * 舊版    : r3.562.0  (2026-12-08)　JS整理⑬：刪除 32 支檔裡宣告了卻沒人用的 59 個小函式
 * 舊版    : r3.472.0  (2026-12-01)　挑戰內容難度對齊：副本／合戰＝主角等級×難度倍率（1/1.2/1.5/2）、減傷照挑戰難度（不疊全域）；丘陵合戰＝主角有效等級×1.5（修羅級）；小雪轉身／跑步圖補回大小；薙刀／長槍／和弓／火槍跑步錨點對齊（不再前後跳）
 * 舊版    : r3.296.0  (2026-12-01)　傳送役清爽化：難度改膠囊（不再下拉）、拿掉難度／掉寶說明、合戰說明縮成一句、戰場改膠囊、軍備與出陣按鈕不再重疊、左側清單可捲動
 * 變更    : r3.10.1 傳送：頭目戰中禁止。
 * 變更    : r3.5.0 新增。傳送役（各城鎮＋神社）：副本／合戰入口，難度 普通／困難／地獄／無間（＝主角等級 +0／+10／+20／+30）。
 * 說明    : ・副本：選副本＋難度 → 傳到第 1 張；難度存 G.SAVE.data.diff，離開副本即清除（22_event 套用等級與倍率）。
 *           ・合戰：殲滅戰（5 波）／守城戰（守住陣旗 120 秒）／限時討伐（150 秒內擊敗大將）；戰場＝已到過章節的地圖。
 *             合戰中出口封住；完成或失敗後解除。存 G.SAVE.data.war，換地圖即清除。
 *           ・畫面借用選單框架（M.warp 有值時改畫傳送頁）。
 * 依賴    : 08_menu／17_menu2（M.ui）、18_world（WORLD）、20_npc（AMB.P）、22_event（EV、事件工具）。
 * ========================================================================== */
'use strict';
(function () {
  const ctx = G.ctx, C = G.C, M = G.MENU, S = () => G.SAVE.data, fs = () => G.FS();
  /* r3.107.0：副本難度改疊等級（敵人等級＝主角＋off）：困難 +12、地獄 +28、無間 +45，換算原本的血／攻倍率；不再另乘血量攻擊 */
  const DIFF = [{ n: '普通', off: 0, hp: 1, atk: 1, drop: 0, q: 0, c: '#cdbf9c', t: '敵人和你差不多強。', dt: '一般' }, { n: '困難', off: 12, hp: 1, atk: 1, drop: 0.5, q: 1, c: '#e3b56a', t: '敵人比你強一截，要用心打。', dt: '比較好' },
    { n: '地獄', off: 28, hp: 1, atk: 1, drop: 1, q: 2, c: '#e08a55', t: '需要好裝備和技巧。', dt: '很好，一定有好東西' }, { n: '無間', off: 45, hp: 1, atk: 1, drop: 2, q: 3, c: '#d0605a', t: '極限挑戰，稍有閃失就會倒下。', dt: '最好，一定有精品' }];
  const DUNG = [['EZO', '雪原', '雪女、白鬼與熊。暖爐小屋裡住著熊童子。'], ['FUJI', '樹海火山', '天狗與山姥的地盤，山頂鳥居有青天狗。'], ['IZUMO', '出雲神域', '陰陽師與式神守著大注連繩殿，鬼女在最深處。'], ['SKY', '天空', '浮島上的雷神眾，天空神殿的伏雷是最強的對手。']];
  const MODE = [['home', '防衛', '守住據點 8 波，第 8 波敵將親自出陣。'], ['wipe', '殲滅戰', '擊退 5 波敵軍，最後一波由大將率領。'], ['timed', '限時討伐', '150 秒內打倒敵方大將。']];
  const WMAP = [['WAR_MOMIJI', '紅葉河原', 0, '白天・守本陣'], ['WAR_MOON', '月夜城', 0, '夜晚・守城門']];   // r3.60.0：一開始就能打（強度跟主角等級）
  const ARMY = ['ashigun', 'ashiyumi', 'bushi', 'yaribushi', 'onihei', 'sohei', 'akazonae'], LEAD = ['murataisho', 'taisho', 'kengo', 'kagemusha'];
  const W = G.WARP = { tab: 0, sel: 0, diff: 0, ch: 1, wm: 0, npc: null, DIFF,
    open(n, kind) { W.npc = n; W.sel = 0; W.fl = null; W.kind = kind || 'war'; W.tab = W.kind === 'war' ? 1 : 0; M.warp = 1; M.show(); },   /* r3.668.0：kind＝'hikyo'（祕境，河童長者）／'war'（合戰，時雨） */
    go(id, data) { const L = G.EV && G.EV.bossLock(); if (L) { G.UI.toast(L); return; } M.close(); if (data.war) S().war = data.war; else delete S().war; if (data.diff) S().diff = data.diff; else delete S().diff; G.SAVE.markDirty(); G.SC.trans = { t: 0, to: id, at: null }; }
  };
  const close0 = M.close.bind(M); M.close = function () { M.warp = 0; close0(); };
  const lvH = () => G.RPG.d().lv;
  const P = () => (G.AMB ? G.AMB.P() : 1);
  /* ---------- 畫面 ---------- */
  const draw0 = M.draw;
  /* ---------- r3.668.0：和風驛站畫面（祕境＝妖怪村河童長者；合戰＝時雨；後山試煉石也用同一套 G.WAFU）----------
   *   左＝木札清單（圓印＋名稱＋小字＋蓋章）、右＝和紙面板（地圖縮圖＋資料＋膠囊＋出發鍵）。縮圖沿用行旅繪圖（選到才載、縮成小圖）。 */
  const PAPER = '#e8dcc2', PAPER2 = '#d6c7a6', INK = '#2a1d16', INK2 = '#5b4636', SHU = '#b8322a', GOLD = C.gold;
  const WF = G.WAFU = {
    frame(title, sub, closeLab) { const { button } = M.ui; ctx.fillStyle = 'rgba(10,7,9,.95)'; ctx.fillRect(0, 0, G.LW, G.LH);
      const L = 12 + G.SAFE.l, T = 12 + G.SAFE.t, B = G.LH - 12 - G.SAFE.b, Rt = G.LW - 12 - G.SAFE.r, SH = 34 * fs();
      G.txt(title, L + 6, T + SH / 2 + 1, 18, GOLD, 'left', G.FONT_S, 900); ctx.font = `900 ${18 * fs()}px ${G.FONT_S}`; if (sub) G.txt(sub, L + 20 + ctx.measureText(title).width, T + SH / 2 + 2, 11, C.sub, 'left', G.FONT, 600);
      button(Rt - 84, T, 84, SH, closeLab || '✕ 離開', () => M.close()); return { L, T, B, Rt, SH, top: T + SH + 10 }; },
    /* 木札：items = [{ mark, name, sub, seal:[文字, 顏色, 實心], open }] */
    tablets(key, x, top, w, h, items, sel, pick) { const { hit, scrollArea, clip } = M.ui, RH = 58 * Math.min(1.1, fs()); const off = scrollArea(key, x, top, w, h, items.length * (RH + 6) + 8); clip(x, top, w, h);
      items.forEach((it, i) => { const y = top + 4 + i * (RH + 6) + off; if (y > top + h || y + RH < top) return; const op = it.open !== false, on = i === sel;
        const g = ctx.createLinearGradient(x, y, x + w, y + RH); g.addColorStop(0, op ? '#4a3220' : '#241a14'); g.addColorStop(1, op ? '#2e1f14' : '#17110d'); ctx.fillStyle = g; G.rr(x + 2, y, w - 4, RH, 6); ctx.fill();
        ctx.strokeStyle = on ? GOLD : op ? 'rgba(227,194,122,.28)' : 'rgba(227,194,122,.1)'; ctx.lineWidth = on ? 2 : 1; G.rr(x + 2.5, y + .5, w - 5, RH - 1, 6); ctx.stroke(); if (on) { ctx.fillStyle = GOLD; ctx.fillRect(x + 2, y + 8, 3, RH - 16); }
        const cx = x + 32, cy = y + RH / 2; ctx.fillStyle = op ? (it.hot ? SHU : '#5a3e28') : '#1e1612'; ctx.beginPath(); ctx.arc(cx, cy, 19, 0, 6.283); ctx.fill(); ctx.strokeStyle = op ? 'rgba(243,217,138,.7)' : 'rgba(243,217,138,.15)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(cx, cy, 16, 0, 6.283); ctx.stroke();
        G.txt(it.mark || '', cx, cy + 1, (it.mark || '').length > 1 ? 11 : 15, op ? '#fbeee0' : '#5a4a40', 'center', G.FONT_S, 900);
        G.txt(it.name, x + 60, y + RH * 0.36, 14, op ? C.ink : '#6a5a50', 'left', G.FONT_S, 900); G.txt(it.sub || '', x + 60, y + RH * 0.7, 10, op ? C.sub : '#5a4a40', 'left', G.FONT, 600);
        if (it.seal) WF.seal(x + w - 40, cy, 22, it.seal[0], it.seal[1], it.seal[2]); hit(x + 2, Math.max(y, top), w - 4, Math.min(RH, top + h - y), () => pick(i)); }); ctx.restore(); },
    paper(x, y, w, h) { const pg = ctx.createLinearGradient(x, y, x, y + h); pg.addColorStop(0, PAPER); pg.addColorStop(1, PAPER2); ctx.fillStyle = pg; G.rr(x, y, w, h, 8); ctx.fill();
      ctx.strokeStyle = '#6b4a2c'; ctx.lineWidth = 3; G.rr(x + 1.5, y + 1.5, w - 3, h - 3, 8); ctx.stroke(); ctx.strokeStyle = 'rgba(107,74,44,.35)'; ctx.lineWidth = 1; G.rr(x + 7.5, y + 7.5, w - 15, h - 15, 5); ctx.stroke(); },
    /* 縮圖＋左下標題；bust＝右側疊半身像（G.IMG 鍵） */
    pic(id, x, y, w, h, t1, t2, bust) { const RT = G.ROUTE, im = RT && RT.thumb ? RT.thumb(id) : null; ctx.save(); G.rr(x, y, w, h, 5); ctx.clip(); if (im) ctx.drawImage(im, x, y, w, h); else { ctx.fillStyle = '#b9a988'; ctx.fillRect(x, y, w, h); }
      const b = bust && WF.img(bust); if (b) { const bh = h * 1.05, bw = b.width * bh / b.height; ctx.drawImage(b, x + w - bw - 4, y + h - bh + 4, bw, bh); }
      const vg = ctx.createLinearGradient(0, y + h * 0.45, 0, y + h); vg.addColorStop(0, 'rgba(20,12,8,0)'); vg.addColorStop(1, 'rgba(20,12,8,.8)'); ctx.fillStyle = vg; ctx.fillRect(x, y, w, h); ctx.restore();
      ctx.strokeStyle = 'rgba(60,40,24,.6)'; ctx.lineWidth = 1; G.rr(x + .5, y + .5, w - 1, h - 1, 5); ctx.stroke();
      if (t1) G.txt(t1, x + 12, y + h - 34, 17, '#fbeee0', 'left', G.FONT_S, 900); if (t2) G.txt(t2, x + 12, y + h - 13, 11, '#f0e2c4', 'left', G.FONT, 700); },
    img(k) { if (G.IMG[k]) return G.IMG[k]; if (!G.IMG['_req_' + k]) { G.IMG['_req_' + k] = 1; G.ASSET.img(k, 'a/bust/' + k + '.webp?v=' + G.VER).catch(() => {}); } return null; },
    seal(x, y, r, txt, col, fill) { ctx.save(); ctx.translate(x, y); ctx.rotate(-0.12); ctx.globalAlpha = 0.92; if (fill) { ctx.fillStyle = col; G.rr(-r, -r * 0.62, r * 2, r * 1.24, 4); ctx.fill(); }
      ctx.strokeStyle = col; ctx.lineWidth = 1.6; G.rr(-r + 2, -r * 0.62 + 2, r * 2 - 4, r * 1.24 - 4, 3); ctx.stroke(); ctx.globalAlpha = 1; G.txt(txt, 0, 1, 11, fill ? '#fbeee0' : col, 'center', G.FONT_S, 900); ctx.restore(); },
    cap(x, y, w, hh, label, on, col, ok, fn) { ctx.fillStyle = on ? '#8a5a26' : 'rgba(60,40,24,.12)'; G.rr(x, y, w, hh, hh / 2); ctx.fill(); ctx.strokeStyle = on ? '#6b4a2c' : 'rgba(90,64,36,.35)'; ctx.lineWidth = 1; G.rr(x + .5, y + .5, w - 1, hh - 1, hh / 2); ctx.stroke();
      if (col) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x + 11, y + hh / 2, 3.5, 0, 6.283); ctx.fill(); }
      G.txt(label, x + w / 2 + (col ? 5 : 0), y + hh / 2 + 1, 12, ok ? (on ? '#fbeee0' : INK) : '#9a8a78', 'center', G.FONT_S, 900); if (ok) M.ui.hit(x, y, w, hh, fn); },
    btn(x, y, w, h, label, fn, main) { const ok = !!fn; ctx.fillStyle = !ok ? 'rgba(60,40,24,.18)' : main ? SHU : '#5a3e28'; G.rr(x, y, w, h, 6); ctx.fill(); ctx.strokeStyle = ok ? 'rgba(251,238,224,.5)' : 'rgba(90,64,36,.3)'; ctx.lineWidth = 1; G.rr(x + 2.5, y + 2.5, w - 5, h - 5, 4); ctx.stroke();
      G.txt(label, x + w / 2, y + h / 2 + 1, 14, ok ? '#fbeee0' : '#9a8a78', 'center', G.FONT_S, 900); if (ok) M.ui.hit(x, y, w, h, fn); },
    INK, INK2, SHU };
  const DG = { EZO: ['雪', '#7aa7c8'], FUJI: ['富', '#c0703a'], IZUMO: ['雲', '#8a6ab0'], SKY: ['天', '#c8a040'] };
  const bossAt = m => { const B = G.BOSS; const id = B && B.MAP && B.MAP[m]; return id && B.DEF[id] ? B.DEF[id] : null; };
  const floors = k => [1, 2, 3, 4].map(i => 'D_' + k + '_0' + i).filter(m => G.D.scenes[m]);
  M.draw = function () { if (!M.warp) return draw0(); M.hits = []; M.area = [];
    const lv = lvH(), cheat = G.CHEAT && G.CHEAT.on.map, df = DIFF[W.diff], hik = W.kind !== 'war';
    const F0 = WF.frame(hik ? '祕境' : '出陣・合戰', hik ? '河童長者知道通往祕境的水路' : '時雨替你安排戰場'), { L, B, Rt } = F0, top = F0.top, h = B - top, lw = Math.min(310, (Rt - L) * 0.42), x = L + lw + 10, w = Rt - x, pad = 16;
    const rows = hik ? DUNG : MODE; if (W.sel >= rows.length) W.sel = 0;
    const items = rows.map(([k, n]) => { if (!hik) return { mark: n[0], name: n, sub: k === 'home' ? '守住據點 8 波' : k === 'wipe' ? '擊退 5 波' : '150 秒內打倒大將' };
      const fl = floors(k), bm = fl[fl.length - 1], D = bossAt(bm), won = G.SAVE.data.flags['boss_' + bm], ok = lv >= 40 || cheat;
      return { mark: DG[k][0], name: n, sub: D ? '首領　' + D.name : '', open: ok, hot: false, seal: !ok ? ['Lv40', '#4a3c34', false] : won ? ['已討伐', SHU, true] : ['未踏', '#d8c9a8', false] }; });
    WF.tablets('warpL', L, top, lw, h, items, W.sel, i => { W.sel = i; W.fl = null; });
    WF.paper(x, top, w, h); const r = rows[W.sel], ih = Math.min(130 * fs(), h * 0.32), iw = w - pad * 2; let yy;
    if (hik) { const fl = floors(r[0]), bi = fl.length - 1, cur = W.fl == null ? bi : Math.min(W.fl, bi), m = fl[cur], D = bossAt(m), Db = bossAt(fl[bi]);
      WF.pic(m, x + pad, top + pad, iw, ih, r[1] + '・' + ((G.D.scenes[m] || {}).name || ''), cur === bi ? '首領　' + (Db ? Db.name : '') : D ? '小頭目　' + D.name : '第 ' + (cur + 1) + ' 層', D ? 'bust_' + (D.bust || D.pid || (D.actors && D.actors[0] && D.actors[0].id) || '') : null);
      yy = top + pad + ih + 12; const dw = 26 * fs(); fl.forEach((fm, i) => { const bx = x + pad + i * (dw + 6), on = i === cur, bs = bossAt(fm);
        ctx.fillStyle = on ? '#8a5a26' : 'rgba(60,40,24,.12)'; ctx.beginPath(); ctx.arc(bx + dw / 2, yy + dw / 2, dw / 2, 0, 6.283); ctx.fill(); ctx.strokeStyle = i === bi ? SHU : 'rgba(90,64,36,.5)'; ctx.lineWidth = i === bi ? 2 : 1; ctx.stroke();
        G.txt('①②③④'[i], bx + dw / 2, yy + dw / 2 + 1, 12, on ? '#fbeee0' : INK, 'center', G.FONT_S, 900); M.ui.hit(bx - 2, yy - 2, dw + 4, dw + 4, () => { W.fl = i; }); });
      G.txt(cur === bi ? '④ 首領層' : bossAt(m) ? '小頭目層' : '一般層', x + pad + fl.length * (dw + 6) + 8, yy + dw / 2 + 1, 11, INK2, 'left', G.FONT_S, 800); yy += dw + 12;
      const Lw = (ctx.font = `600 ${12 * fs()}px ${G.FONT}`, G.wrap(r[2], iw)); Lw.slice(0, 2).forEach(l => { if (yy < top + h - pad - 38 * Math.min(1.1, fs()) - 10 - 28 * fs() - 24) G.txt(l, x + pad, yy, 12, INK, 'left', G.FONT, 600); yy += 18 * fs(); });
      const mb = fl.slice(0, bi).map(bossAt).filter(Boolean).map(d => d.name); if (mb.length && yy < top + h - pad - 38 * Math.min(1.1, fs()) - 10 - 28 * fs() - 24) { G.txt('小頭目　' + [...new Set(mb)].join('、'), x + pad, yy, 11, INK2, 'left', G.FONT_S, 800); yy += 18 * fs(); } }
    else { const p = P(), okm = q => p >= q[2] || cheat; if (!okm(WMAP[W.wm])) W.wm = 0; const mq = WMAP[W.wm], map = okm(mq) && G.D.scenes[mq[0]] ? mq[0] : null;
      WF.pic(mq[0], x + pad, top + pad, iw, ih, r[1] + '・' + mq[1], mq[3]); yy = top + pad + ih + 10; const CH = 28 * fs(), lx = 44 * fs(), gw = Math.min(120 * fs(), (iw - lx - 6) / 2);
      G.txt('戰場', x + pad, yy + CH / 2, 11, INK2, 'left', G.FONT_S, 900); WMAP.forEach((q, j) => WF.cap(x + pad + lx + j * (gw + 6), yy, gw, CH, okm(q) ? q[1] : q[1] + '（第 ' + q[2] + ' 章）', j === W.wm, null, okm(q), () => { W.wm = j; })); yy += CH + 16;
      const Lw = (ctx.font = `600 ${12 * fs()}px ${G.FONT}`, G.wrap(r[2], iw)); Lw.slice(0, 2).forEach(l => { if (yy < top + h - pad - 38 * Math.min(1.1, fs()) - 10 - 28 * fs() - 24) G.txt(l, x + pad, yy, 12, INK, 'left', G.FONT, 600); yy += 18 * fs(); });
      W._map = map; }
    const bh = 38 * Math.min(1.1, fs()), by = top + h - pad - bh, bw = Math.min(240 * fs(), iw * 0.55), DCH = 28 * fs(), dy = by - 10 - DCH;   /* 由下往上排：出發鍵 → 難度膠囊 → 上面才是說明 */
    G.txt('難度　敵人 Lv ' + (lv + df.off), x + pad, dy - 10, 11, INK2, 'left', G.FONT_S, 900); { const n = DIFF.length, gw = Math.min(84 * fs(), (iw - 6 * (n - 1)) / n); DIFF.forEach((d2, i) => WF.cap(x + pad + i * (gw + 6), dy, gw, DCH, d2.n, i === W.diff, d2.c, true, () => { W.diff = i; })); }
    if (hik) { const ok = lv >= 40 || cheat; if (!ok) G.txt('Lv 40 才能進入', x + pad, by + bh / 2, 12, SHU, 'left', G.FONT_S, 800);
      WF.btn(x + w - pad - bw, by, bw, bh, '出發・' + r[1], ok ? () => W.go('D_' + r[0] + '_01', { diff: Object.assign({ off: df.off, i: W.diff }, df) }) : null, true); }
    else { const map = W._map, bw1 = Math.min(96 * fs(), iw * 0.3); if (!map) G.txt('第 4 章後開放', x + pad + bw1 + 12, by + bh / 2, 12, SHU, 'left', G.FONT_S, 800);
      WF.btn(x + pad, by, bw1, bh, '軍備', G.KASSEN ? () => { M.close(); G.KASSEN.menu = { k: 'bugyo', tab: 0 }; } : null, false);
      WF.btn(x + w - pad - bw, by, bw, bh, '出陣・' + r[1], map ? () => W.go(map, { war: { mode: r[0], ch: 0, map, diff: Object.assign({ off: df.off, i: W.diff }, df) } }) : null, true); }
  };
  /* ---------- r3.668.0：妖怪村河童長者＝祕境帶路人（副本從時雨移過來） ---------- */
  (function hkK() { if (!G.STORY || !G.STORY.step) return setTimeout(hkK, 80); let tk = 0; const s0 = G.STORY.step.bind(G.STORY);
    G.STORY.step = function () { s0(); if (++tk % 30 || G.SC.id !== 'T_yokai') return; try { for (const n of G.NPC) { if (n.name !== '河童長者') continue; if (n._hik) { if (!n.onTalk && n.ferTalk) n.onTalk = n.ferTalk; continue; } n._hik = 1; n.fer = 1; n.hold = true;   /* fer＋ferTalk：67_cast 收回借用時改還原成祕境對話 */
          n.onTalk = n.ferTalk = () => { const f = S().flags, first = !f.hik_kappa, say = (t) => ({ who: 'kappa_elder', text: t }), rnd = a => a[Math.floor(Math.random() * a.length)];
            const open = () => { f.hik_kappa = 1; G.SAVE.markDirty(); W.open(n, 'hikyo'); };
            const L = first ? [say('人類的劍士？時雨那丫頭說你會來。'), say('山裡有幾處地方，人走不到——雪原、樹海、出雲的神域、天上的浮島。河童叫它們「祕境」。'), say('水路只有河童知道。要去的話，河童帶路。')]
              : [say(rnd(['又想去祕境？河童的皿今天很亮，帶路沒問題。', '祕境裡的東西不講理。打不贏就回來，河童不笑你。', '要哪一處？河童記得每一條水路。']))];
            G.DLG.start(L.concat([{ choice: [{ label: '帶我去祕境', then: [{ do: open }] }, { label: '祕境是什麼地方', then: [say('每處祕境有好幾層，最深處住著那裡的首領，中途也有守路的傢伙。'), say('越難的走法，敵人越強，帶回來的東西也越好。Lv 40 以上河童才放心帶你去。')] }, { label: '走了', then: [] }] }])); }; } } catch (e) {} }; })();
  /* ---------- 合戰本體（由 22_event 進場時呼叫） ---------- */
  W.battle = function (w, h) {
    if (w.tk && G.TK && G.TK.KZ) { w.mode = 'home'; return G.TK.KZ.start(w, h); }   /* 天下爭霸的仗（430／431） */
    if (w.mode === 'home' || w.mode === 'hold') { if (G.KASSEN) { w.mode = 'home'; const k = G.KASSEN.start(w, h); if (k) return k; } return null; }
    const SC = G.SC, d = SC.def, lv = G.BAL ? Math.round(lvH() * G.BAL.wmul(w.diff)) : lvH() + w.diff.off, i = w.diff.i,   /* r3.472.0：等級倍率 */ mode = MODE.find(m => m[0] === w.mode);
    const c = { n: mode[1], k: 'war', lv, t: 0, war: 1 }; G.EV.cur = c;
    SC.lock.east = SC.lock.west = '合戰中，無法離開'; SC.auto = false;
    const army = ARMY.concat(h.foesOf(d)), lead = LEAD.filter(h.has);
    const end = ok => { delete SC.lock.east; delete SC.lock.west; delete S().war; G.SAVE.markDirty();
      if (ok) { h.reward(c, 3 * (1 + i * 0.7), Math.min(4, 1 + i), 1 + i * 2); h.finish(c, mode[1] + '　勝利', DIFF[i].n + '・妖玉 +' + (1 + i * 2)); } else h.fail(c, '出口已解除'); };
    G.UI.banner('合戰　' + mode[1], DIFF[i].n + '・敵人 Lv ' + lv);
    if (w.mode === 'wipe') { h.waves(c, [[army, 6], [army, 7], [army, 8], [army, 9], [army, 5, { elite: lead[0] || army[0], ek: 8 }]], () => end(true)); c.obj = () => '殲滅戰（第 ' + (c.wi + 1) + '／5 波）'; }
    else if (w.mode === 'hold') { const p = h.spot(0, 40, d.w / 2, (SC.y0 + SC.y1) / 2); c.flag = { x: p[0], y: p[1] }; c.T = 7200; c.out = 0;
      G.NPC.push(Object.assign({ prop: 1, k: 'sign_village_idle', x: p[0], y: p[1], face: 1, alpha: 0, glow: 1 })); G.EV.props.push(G.NPC[G.NPC.length - 1]);
      h.load(army).then(() => { c.spawned = 1; });
      c.step = () => { c.T--; const far = Math.hypot(G.H.x - c.flag.x, (G.H.y - c.flag.y) * 1.5) > 170; if (!far || c.T < 7200 - 1500) c.reached = 1; c.out = far && c.reached ? c.out + 1 : 0;   // 先走到陣旗（最多 25 秒寬限）才開始算
        if (c.out > 480) return end(false); if (c.spawned && c.T % 300 === 0 && h.alive() < 10) h.wave(c, army, 3, { cx: c.flag.x, cy: c.flag.y, r0: 260, r1: 380 });
        if (c.T <= 0) end(true); };
      c.obj = () => '守城戰：守住陣旗 ' + Math.ceil(c.T / 60) + ' 秒' + (c.out > 60 ? '（離太遠！' + Math.ceil((480 - c.out) / 60) + '）' : ''); }
    else { c.T = 9000; h.load(army.concat(lead)).then(() => { if (G.EV.cur !== c) return; h.wave(c, army, 6, { elite: lead[0] || army[0], ek: 9 }); c.spawned = 1; });
      c.step = () => { c.T--; if (c.spawned && c.bossE && c.bossE.st === 'dead') return end(true); if (c.T <= 0) end(false); };
      c.obj = () => '限時討伐：打倒大將（剩 ' + Math.ceil(c.T / 60) + ' 秒）'; }
    return c;
  };
})();
