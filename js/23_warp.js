/* ==========================================================================
 * 神諭之地 重製版 — 23_warp.js
 * Version : r3.472.0  (2026-12-01)　挑戰內容難度對齊：副本／合戰＝主角等級×難度倍率（1/1.2/1.5/2）、減傷照挑戰難度（不疊全域）；丘陵合戰＝主角有效等級×1.5（修羅級）；小雪轉身／跑步圖補回大小；薙刀／長槍／和弓／火槍跑步錨點對齊（不再前後跳）
 * 舊版    : r3.296.0  (2026-12-01)　傳送役清爽化：難度改膠囊（不再下拉）、拿掉難度／掉寶說明、合戰說明縮成一句、戰場改膠囊、軍備與出陣按鈕不再重疊、左側清單可捲動
 * 舊版    : r3.274.2  (2026-12-01)　UI v2：出發／出陣鈕右下
 * 舊版    : r3.265.0  (2026-11-30)　副本／合戰難度改成一顆下拉選擇器（窄螢幕不再裁掉高難度）
 * 舊版    : r3.107.0  (2026-11-26)　r3.107.0：副本、合戰難度改疊等級：困難 +12、地獄 +28、無間 +45（取代血量／攻擊倍率）
 * 舊版    : r3.98.0  (2026-11-26)　r3.98.0：難度選項改成與分頁同色系（難度只用小色點區分）；右側說明依行數排版並可捲動，按鈕固定在下方
 * 舊版    : r3.60.0  (2026-11-24)　r3.60.0：合戰一開始就開放　r3.52.0：r3.52.0：合戰頁加「軍備（升級・商店）」鍵
 * 舊版    : r3.49.0  (2026-11-18)　r3.49.0：合戰改版——守城戰換成「守家」（93_kassen），三種模式都改用兩張合戰專屬地圖（紅葉河原第 4 章後、月夜城第 8 章後）
 * 舊版    : r3.33.0  (2026-11-17)　r3.33.0：傳送頁難度與掉寶改成文字說明（不顯示倍率、百分比）
 * 舊版    : r3.10.1  (2026-11-13)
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
  const MODE = [['home', '守家', '守住據點 8 波，第 8 波敵將親自出陣。'], ['wipe', '殲滅戰', '擊退 5 波敵軍，最後一波由大將率領。'], ['timed', '限時討伐', '150 秒內打倒敵方大將。']];
  const WMAP = [['WAR_MOMIJI', '紅葉河原', 0, '白天・守本陣'], ['WAR_MOON', '月夜城', 0, '夜晚・守城門']];   // r3.60.0：一開始就能打（強度跟主角等級）
  const ARMY = ['ashigun', 'ashiyumi', 'bushi', 'yaribushi', 'onihei', 'sohei', 'akazonae'], LEAD = ['murataisho', 'taisho', 'kengo', 'kagemusha'];
  const W = G.WARP = { tab: 0, sel: 0, diff: 0, ch: 1, wm: 0, npc: null, DIFF,
    open(n) { W.npc = n; W.sel = 0; M.warp = 1; M.show(); },
    go(id, data) { const L = G.EV && G.EV.bossLock(); if (L) { G.UI.toast(L); return; } M.close(); if (data.war) S().war = data.war; else delete S().war; if (data.diff) S().diff = data.diff; else delete S().diff; G.SAVE.markDirty(); G.SC.trans = { t: 0, to: id, at: null }; }
  };
  const close0 = M.close.bind(M); M.close = function () { M.warp = 0; close0(); };
  const lvH = () => G.RPG.d().lv;
  const P = () => (G.AMB ? G.AMB.P() : 1);
  const warMap = c => { const L = (G.WORLD.chapters[c] || []).filter(id => { const d = G.D.scenes[id]; return d && !d.boss && !d.safe; }); return c === 1 ? 'W_R01_04' : L[L.length - 1] || L[0]; };
  /* ---------- 畫面 ---------- */
  const draw0 = M.draw;
  M.draw = function () { if (!M.warp) return draw0(); const { box, button, hit, scrollArea, clip } = M.ui; M.hits = []; M.area = [];
    ctx.fillStyle = 'rgba(10,7,9,.92)'; ctx.fillRect(0, 0, G.LW, G.LH);
    const L = 12 + G.SAFE.l, T = 12 + G.SAFE.t, B = G.LH - 12 - G.SAFE.b, Rt = G.LW - 12 - G.SAFE.r, SH = 34 * fs(), lv = lvH(), cheat = G.CHEAT && G.CHEAT.on.map;
    button(Rt - 84, T, 84, SH, '✕ 離開', () => M.close());
    if (G.drawIcon) G.drawIcon('ui_icon_map_dungeon', L, T + 1, SH - 2); G.txt('傳送役', L + SH + 6, T + SH / 2 + 1, 17, C.gold, 'left', G.FONT_S, 900);
    let tx = L + 130 * fs(); ['副本', '合戰'].forEach((n, i) => { const on = i === W.tab; ctx.fillStyle = on ? 'rgba(150,92,36,.9)' : 'rgba(30,22,26,.9)'; G.rr(tx, T, 92, SH, SH / 2); ctx.fill(); ctx.strokeStyle = on ? C.gold : 'rgba(227,194,122,.3)'; G.rr(tx + .5, T + .5, 91, SH - 1, SH / 2); ctx.stroke();
      G.txt(n, tx + 46, T + SH / 2 + 1, 13, on ? C.ink : C.sub, 'center', G.FONT_S, 900); hit(tx, T, 92, SH, () => { W.tab = i; W.sel = 0; }); tx += 100; });
    /* r3.296.0：版面清爽化——難度改膠囊（放右欄），拿掉「難度：…／掉寶：…」說明，戰場改膠囊，軍備與出陣按鈕分開不重疊 */
    const top = T + SH + 12, h = B - top, lw = Math.min(300, (Rt - L) * 0.42), cx = L + lw + 10, cw = Rt - cx, RH = 52 * fs(), df = DIFF[W.diff];
    const rows = W.tab === 0 ? DUNG : MODE; box(L, top, lw, h); const offL = M.ui.scrollArea('warpL', L, top + 4, lw, h - 8, rows.length * (RH + 6) + 8); clip(L, top + 4, lw, h - 8);
    rows.forEach(([k, n], i) => { const yy = top + 6 + offL + i * (RH + 6), on = i === W.sel; ctx.fillStyle = on ? 'rgba(120,80,30,.45)' : 'rgba(255,255,255,.04)'; G.rr(L + 6, yy, lw - 12, RH, 6); ctx.fill();
      if (!(G.drawIcon && G.drawIcon(W.tab === 0 ? 'ui_icon_map_dungeon' : 'item_weapon_yari_crosspile', L + 12, yy + 7, RH - 14))) { ctx.strokeStyle = 'rgba(227,194,122,.25)'; G.rr(L + 12, yy + 7, RH - 14, RH - 14, 5); ctx.stroke(); }
      G.txt(n, L + RH + 6, yy + RH * 0.36, 14, C.ink, 'left', G.FONT_S, 900);
      G.txt('敵人 Lv ' + (lv + df.off), L + RH + 6, yy + RH * 0.72, 10, C.sub, 'left', G.FONT, 700);
      hit(L + 6, yy, lw - 12, RH, () => { W.sel = i; }); }); ctx.restore();
    box(cx, top, cw, h); const r = rows[W.sel]; G.txt(r[1], cx + 16, top + 26, 17, C.gold, 'left', G.FONT_S, 900);
    const cap = (x, y, w, hh, label, on, col, ok, fn) => { ctx.fillStyle = on ? 'rgba(150,92,36,.9)' : 'rgba(30,22,26,.9)'; G.rr(x, y, w, hh, hh / 2); ctx.fill(); ctx.strokeStyle = on ? C.gold : 'rgba(227,194,122,.3)'; ctx.lineWidth = 1; G.rr(x + .5, y + .5, w - 1, hh - 1, hh / 2); ctx.stroke();
      if (col) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x + 11, y + hh / 2, 3.5, 0, 6.283); ctx.fill(); }
      G.txt(label, x + w / 2 + (col ? 5 : 0), y + hh / 2 + 1, 12, ok ? (on ? C.ink : C.sub) : '#7a6f66', 'center', G.FONT_S, 900); if (ok) hit(x, y, w, hh, fn); };
    const vh = h - 100, Lw = (ctx.font = `500 ${12 * fs()}px ${G.FONT}`, G.wrap(r[2], cw - 32)), CH = 28 * fs(), tot = 20 + Lw.length * 20 * fs() + (CH + 34) * (W.tab === 1 ? 2 : 1);
    const off = M.ui.scrollArea('warpR', cx, top + 40, cw, vh, tot); clip(cx, top + 40, cw, vh);
    let yy = top + 54 + off; Lw.forEach(l => { G.txt(l, cx + 16, yy, 12, C.ink, 'left', G.FONT, 500); yy += 20 * fs(); }); yy += 6;
    G.txt('難度', cx + 16, yy, 11, C.gold, 'left', G.FONT_S, 900); yy += 10;
    { const n = DIFF.length, gw = Math.min(84 * fs(), (cw - 32 - 6 * (n - 1)) / n); DIFF.forEach((d2, i) => cap(cx + 16 + i * (gw + 6), yy, gw, CH, d2.n, i === W.diff, d2.c, true, () => { W.diff = i; })); yy += CH + 22; }
    if (W.tab === 0) { const ok = lv >= 40 || cheat; if (!ok) G.txt('Lv 40 才能進入', cx + 16, yy, 12, '#e07a6a', 'left', G.FONT, 700); ctx.restore();
      button(cx + cw - 16 - Math.min(220, cw - 32), top + h - 50, Math.min(220, cw - 32), 36, '出發 → ' + r[1], ok ? () => W.go('D_' + r[0] + '_01', { diff: Object.assign({ off: df.off, i: W.diff }, df) }) : null, ok ? 'main' : 'off'); }
    else { const p = P(), ok = m => p >= m[2] || cheat; G.txt('戰場', cx + 16, yy, 11, C.gold, 'left', G.FONT_S, 900); yy += 10;
      if (!ok(WMAP[W.wm])) W.wm = 0; const gw = Math.min(120 * fs(), (cw - 32 - 6) / 2);
      WMAP.forEach((m, j) => cap(cx + 16 + j * (gw + 6), yy, gw, CH, ok(m) ? m[1] : m[1] + '（第 ' + m[2] + ' 章）', j === W.wm, null, ok(m), () => { W.wm = j; }));
      const m = WMAP[W.wm], map = ok(m) && G.D.scenes[m[0]] ? m[0] : null; if (!map) G.txt('第 4 章後開放', cx + 16, yy + CH + 18, 12, '#e07a6a', 'left', G.FONT, 700); ctx.restore();
      const bw2 = Math.min(200, (cw - 42) * 0.58), bw1 = Math.min(96 * fs(), cw - 42 - bw2);
      button(cx + 16, top + h - 50, bw1, 36, '軍備', G.KASSEN ? () => { M.close(); G.KASSEN.menu = { k: 'bugyo', tab: 0 }; } : null, G.KASSEN ? null : 'off');
      button(cx + cw - 16 - bw2, top + h - 50, bw2, 36, '出陣 → ' + r[1], map ? () => W.go(map, { war: { mode: r[0], ch: 0, map, diff: Object.assign({ off: df.off, i: W.diff }, df) } }) : null, map ? 'main' : 'off'); }
  };
  /* ---------- 合戰本體（由 22_event 進場時呼叫） ---------- */
  W.battle = function (w, h) {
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
