/* ==========================================================================
 * 神諭之地 重製版 — 17_menu2.js
 * Version : r3.667.0  (2026-12-11)　任務頁重排：頂列類型（全部／主線／支線／委託／可接／已完成）、章節選單（預設本章、可選各章與全部、標未完成數）、指引設定收進選單；左清單（追蹤置頂、類型色標、目標＋進度條、地點）＋前面章節未完成可展開；右詳情（說明、步驟、地點、獎勵、追蹤鍵；主線目標是支線時可跳過去）。左欄「武器」改「技能」、可上下滑動、系統上方加「圖鑑」（妖怪・人物）
 * 舊版    : r3.291.1  (2026-12-01)　任務頁也用膠囊分頁
 * 舊版    : r3.286.1  (2026-12-01)　測試、設定的分頁改成一排膠囊（店舖同款），放不下先縮字、再用左右箭頭翻
 * 舊版    : r3.286.0  (2026-12-01)　測試、設定的頂列下拉標籤叫「分頁」
 * 舊版    : r3.275.0  (2026-12-01)　勾玉頁下拉前綴「分頁」
 * 舊版    : r3.274.1  (2026-12-01)　UI v2：按鍵頁漆木圓鍵、選中金漆放大、標題「打刀按鍵配置」、拿掉操作說明
 * 變更    : r3.11.0 「地圖」群組加入「任務」分頁（53_quest）。
 * 變更    : r3.4.0 子分頁右側加「子選項」列（M.OPTS[頁]：背包部位篩選、修練類別），顏色區分；主分頁寬度隨字體放大。
 * 變更    : r3.1.1 新增。選單改為 6 個主分頁＋上方子分頁（取代左側 11 格）；新增「按鍵」配置頁。
 * 說明    : 主分頁：角色（狀態・職業・修練）／裝備（穿戴・背包）／武器（熟練度・技能・按鍵）／夥伴／地圖／系統（設定・測試）。
 *           其他模組新加的頁（M.TABS 裡沒有被歸類的）自動放進「系統」。
 *           每個主分頁、子分頁、清單列都留圖示格（ICON[key] 之後填圖檔即可，未填＝淡框）。
 *           按鍵頁：左＝與戰鬥畫面相同配置的 9 顆鍵縮圖，點選一顆；右＝該鍵可放的內容。
 *             招式鍵 1–3：每鍵 3 段，連按依序出招（自由搭配、可重複）；第 3 段 ×1.2；冷卻＝鏈中最長的招式，第 1 段出手時開始算。
 * 依賴    : 08_menu（M.PAGE／M.ui）、13_weapons（chain／setChain／setSlot／setM）。只在選單開啟時繪製，不寫存檔（指定時才 markDirty）。
 * ========================================================================== */
'use strict';
(function () {
  const ctx = G.ctx, C = G.C, M = G.MENU, fs = () => G.FS();
  const GROUPS = [['角色', [['狀態', '角色'], ['職業', '職業'], ['修練', '修練']]], ['裝備', [['穿戴', '裝備'], ['背包', '背包'], ['素材', '素材']]],
    ['技能', [['熟練度', '武器'], ['技能', '技能'], ['按鍵', '按鍵']]], ['夥伴', [['夥伴', '夥伴']]], ['任務', [['任務', '任務']]], ['圖鑑', []], ['系統', [['設定', '設定']]]];   /* r3.667.0：「武器」改名「技能」；系統上面加「圖鑑」 */
  M.GROUPS = GROUPS;   // r3.34.0：給其他模組加子分頁（77 秘傳書）
  const ICON = G.ICON = {};   // 之後：ICON['角色'] = Image；沒有就畫淡框
  const IK = { '圖鑑': 'icon_vp_diary' };
  function iconBox(key, x, y, s, on) { if (G.drawIcon && G.drawIcon(IK[key] || key, x, y, s, on ? 1 : 0.8)) return;
    ctx.strokeStyle = on ? 'rgba(243,217,138,.55)' : 'rgba(227,194,122,.22)'; ctx.lineWidth = 1; G.rr(x + .5, y + .5, s - 1, s - 1, 5); ctx.stroke(); }
  M.iconBox = iconBox;
  const groups = () => { const used = new Set(); GROUPS.forEach(g => g[1].forEach(s => used.add(s[1])));
    const si = GROUPS.findIndex(g => g[0] === '系統'), sys = GROUPS[si][1].slice(); for (const t of M.TABS) if (!used.has(t) && M.PAGE[t] && t !== '地圖' && t !== '結局走向' && t !== '天命' && (t !== '測試' || dev())) sys.push([t, t]);   // r3.166.0：地圖改由小地圖→行旅繪圖
    return GROUPS.filter((g, i) => i !== si && g[1].length).concat([['系統', sys]]); };   /* r3.667.0：依名稱找系統；空的分組（圖鑑還沒登記）不顯示 */
  /* r3.265.0：測試頁預設隱藏——test.html 一律顯示；正式版連點左欄「系統」5 下（3 秒內）開啟，只在這次開啟有效 */
  let devOn = false, devTap = []; const dev = () => devOn || /test\.html$/.test(location.pathname);
  function sysTap() { const t = performance.now(); devTap = devTap.filter(x => t - x < 3000).concat(t); if (!dev() && devTap.length >= 5) { devOn = true; devTap = []; G.UI.toast('已開啟測試頁（系統 › 測試）'); } }
  M.grp = 0; M.sub = {}; M.OPTS = M.OPTS || {};
  const show0 = M.show; M.show = function (tab) { show0.call(this); if (typeof tab === 'number') { const n = M.TABS[tab]; groups().forEach((g, i) => g[1].forEach((s, j) => { if (s[1] === n) { M.grp = i; M.sub[i] = j; } })); } };
  M.goto = function (page) { groups().forEach((g, i) => g[1].forEach((s, j) => { if (s[1] === page) { M.grp = i; M.sub[i] = j; } })); };

  M.draw = function () {
    { const GS = groups(), g = GS[Math.min(M.grp, GS.length - 1)], pg = g[1][Math.min(M.sub[GS.indexOf(g)] || 0, g[1].length - 1)][1], ip = G.INKP && G.INKP.MP && G.INKP.MP[pg]; if (ip) return G.INKP.frame(ip); }   /* r3.827.0：已改水墨的選單頁 */
    const { button, hit } = M.ui; M.hits = []; M.area = [];
    /* r3.273.0：UI v2 外框——左欄圖示列（墨色）、頂列分頁、✕ 返回；內容區交給頁面（和紙卡） */
    ctx.fillStyle = 'rgba(16,11,10,.97)'; ctx.fillRect(0, 0, G.LW, G.LH);
    const T = 8 + G.SAFE.t, B = G.LH - 8 - G.SAFE.b, Rt = G.LW - 10 - G.SAFE.r, GS = groups(), NW = Math.round(62 * Math.min(1.2, Math.max(1, fs()))), L = Math.min(G.SAFE.l, 24);
    if (M.grp >= GS.length) M.grp = 0;
    ctx.fillStyle = '#1d1512'; ctx.fillRect(0, 0, L + NW, G.LH); ctx.fillStyle = 'rgba(227,194,122,.18)'; ctx.fillRect(L + NW, 0, 1, G.LH);
    /* r3.667.0：左欄可上下滑動（每格固定高度，放不下就捲） */
    const th = Math.max(52, 60 * Math.min(1.15, fs())), navT = T, navH = B - T, _nv = (M._navG !== M.grp) && ((M._navG = M.grp), M.scroll.nav = Math.max(0, Math.min(M.scroll.nav || 0, M.grp * (th + 4)), (M.grp + 1) * (th + 4) - navH)), navOff = M.ui.scrollArea('nav', L, navT, NW, navH, GS.length * (th + 4)); ctx.save(); ctx.beginPath(); ctx.rect(L, navT, NW, navH); ctx.clip();
    GS.forEach(([n], i) => { const y = T + navOff + i * (th + 4), on = i === M.grp; if (y + th < navT || y > navT + navH) return; const is = Math.max(16, Math.min(28, th - 24 * fs())), lh = 13 * fs(), iy = y + (th - is - lh) / 2;
      if (on) { ctx.fillStyle = 'rgba(156,106,44,.30)'; ctx.fillRect(L, y, NW, th); ctx.fillStyle = C.gold; ctx.fillRect(L, y, 3, th); }
      iconBox(n, L + (NW - is) / 2, iy, is, on);
      if (n === '裝備' && M.upSlots && Object.keys(M.upSlots()).length) { const ux = L + (NW + is) / 2 + 3, uy = iy + 3; ctx.fillStyle = 'rgba(14,16,20,.82)'; ctx.beginPath(); ctx.arc(ux, uy, 7.5, 0, 6.283); ctx.fill(); G.txt('▲', ux, uy, 9, '#8fd38f', 'center', G.FONT, 900); }   /* r3.827.0：有可提升的裝備 */
      G.txt(n, L + NW / 2, iy + is + lh / 2 + 1, 11, on ? '#f3d98a' : C.sub, 'center', G.FONT, on ? 800 : 600); const hy = Math.max(y, navT); hit(L, hy, NW, Math.min(y + th, navT + navH) - hy, () => { M.grp = i; if (n === '系統') sysTap(); }); }); ctx.restore();
    if (navOff < 0 || GS.length * (th + 4) > navH) { const more = -navOff < GS.length * (th + 4) - navH - 2; if (more) { const g = ctx.createLinearGradient(0, B - 22, 0, B); g.addColorStop(0, 'rgba(29,21,18,0)'); g.addColorStop(1, 'rgba(29,21,18,.95)'); ctx.fillStyle = g; ctx.fillRect(L, B - 22, NW, 22); G.txt('▾', L + NW / 2, B - 8, 11, C.gold, 'center', G.FONT, 900); } }
    const x = L + NW + 10, w = Rt - x, [gn, subs] = GS[M.grp], si = Math.min(M.sub[M.grp] || 0, subs.length - 1), SH = 32;   /* r3.274.0：頂列（分頁、子選項、返回）固定中字，不跟著字體大小放大 */
    const page = subs[si][1], FS0 = G.FS; G.FS = () => 1; try {
    button(Rt - 84, T, 84, SH, '✕ 返回', () => M.close());
    if (subs.length > 1) { let sx = x; ctx.font = `800 ${13 * fs()}px ${G.FONT}`; subs.forEach(([lab], j) => { const on = j === si, sw = ctx.measureText(lab).width + 30;   // 子分頁：膠囊
        if (on) { ctx.fillStyle = '#9c6a2c'; G.rr(sx, T, sw, SH, SH / 2); ctx.fill(); }
        G.txt(lab, sx + sw / 2, T + SH / 2 + 1, 13, on ? '#fff3d6' : C.sub, 'center', G.FONT, on ? 800 : 600); ctx.font = `800 ${13 * fs()}px ${G.FONT}`;
        hit(sx, T, sw, SH, () => { M.sub[M.grp] = j; }); sx += sw + 4; }); }
    else if (M.HTABS && M.HTABS[subs[si][1]]) { const HT = M.HTABS[subs[si][1]], hl = HT.list(), hc = HT.get(); let sx = x; ctx.font = `800 13px ${G.FONT}`;   /* r3.274.0：頁面自己的分頁放頂列（夥伴） */
      hl.forEach((lab, j) => { const on = j === hc, sw = ctx.measureText(lab).width + 30; if (on) { ctx.fillStyle = '#9c6a2c'; G.rr(sx, T, sw, SH, SH / 2); ctx.fill(); }
        G.txt(lab, sx + sw / 2, T + SH / 2 + 1, 13, on ? '#fff3d6' : C.sub, 'center', G.FONT, on ? 800 : 600); ctx.font = `800 13px ${G.FONT}`; hit(sx, T, sw, SH, () => HT.set(j)); sx += sw + 4; }); }
    else G.txt(gn, x + 4, T + SH / 2 + 1, 16, '#f3d98a', 'left', G.FONT_S, 900);
    ctx.fillStyle = 'rgba(227,194,122,.18)'; ctx.fillRect(x - 10, T + SH + 4, Rt - x + 20, 1);
    const OP = M.OPTS[page];
    if (OP) { let ox = subs.length > 1 ? x : x + 70; ctx.font = `800 ${13 * fs()}px ${G.FONT}`; if (subs.length > 1) subs.forEach(([lab]) => { ox += ctx.measureText(lab).width + 34; });
      ctx.fillStyle = 'rgba(227,194,122,.35)'; ctx.fillRect(ox + 2, T + 6, 1, SH - 12); ox += 12;   // 分隔線
      const L2 = OP.list(), cur = OP.get(), dw = Math.max(90, Math.min(150 * fs(), Rt - 96 - ox));   /* r3.273.1：子選項改成下拉選單（介面上不攤開一排） */
      if (/^(測試|設定|任務)$/.test(page)) capsRow(page, L2.map(q => q[0]), cur, j => OP.set(j), ox, Rt - 96, T, SH);   /* r3.286.1：測試、設定的分頁改成跟店舖一樣的一排膠囊（不用下拉） */
      else if (G.UIV2) G.UIV2.dropdown('opt:' + page, ox, T + 2, dw, SH - 4, page === '背包' ? '部位' : page === '勾玉' ? '分頁' : '類別', L2.map(q => q[0]), cur, j => OP.set(j)); }
    } finally { G.FS = FS0; }
    const top = T + SH + 10, U = G.UIV2; if (U) U.run(() => M.PAGE[page](x, top, w, B - top)); else M.PAGE[page](x, top, w, B - top);
  };

  /* r3.286.1：一排膠囊分頁（店舖同款：深底金框、選中褐底）。放不下時先縮字（最小 10），再放不下就左右箭頭翻 */
  const CAPO = {};
  function capsRow(key, labs, cur, set, x0, x1, T, SH) { const hit = M.ui.hit, gap = 6; let sz = 13, pad = 26, ws;
    const meas = () => { ctx.font = `800 ${sz}px ${G.FONT}`; ws = labs.map(l => ctx.measureText(l).width + pad); return ws.reduce((a, b) => a + b, 0) + gap * (labs.length - 1); };
    while (meas() > x1 - x0 && (sz > 10 || pad > 16)) { if (pad > 16) pad -= 2; else sz--; }
    const over = meas() > x1 - x0, AW = 24; let st = Math.max(0, Math.min(CAPO[key] || 0, labs.length - 1));
    if (over) { if (cur < st) st = cur; let used = 0, last = st; for (let j = st; j < labs.length; j++) { if (used + ws[j] > x1 - x0 - 2 * (AW + gap)) break; used += ws[j] + gap; last = j; } if (cur > last) { st += cur - last; } }
    CAPO[key] = st; let sx = x0 + (over ? AW + gap : 0), xe = x1 - (over ? AW + gap : 0);
    const arrow = (ax, t, f, on) => { ctx.fillStyle = 'rgba(30,22,26,.9)'; G.rr(ax, T + 4, AW, SH - 8, 6); ctx.fill(); G.txt(t, ax + AW / 2, T + SH / 2 + 1, 14, on ? C.gold : 'rgba(227,194,122,.3)', 'center', G.FONT, 900); if (on) hit(ax, T, AW, SH, f); };
    if (over) { arrow(x0, '‹', () => { CAPO[key] = Math.max(0, st - 1); }, st > 0); }
    let lastShown = st - 1; for (let j = st; j < labs.length; j++) { const sw = ws[j]; if (sx + sw > xe + 0.5) break; const on = j === cur;
      ctx.fillStyle = on ? 'rgba(150,92,36,.9)' : 'rgba(30,22,26,.9)'; G.rr(sx, T, sw, SH, SH / 2); ctx.fill(); ctx.strokeStyle = on ? C.gold : 'rgba(227,194,122,.3)'; ctx.lineWidth = 1; G.rr(sx + .5, T + .5, sw - 1, SH - 1, SH / 2); ctx.stroke();
      G.txt(labs[j], sx + sw / 2, T + SH / 2 + 1, sz, on ? C.ink : C.sub, 'center', G.FONT_S, 900); hit(sx, T, sw, SH, () => set(j)); sx += sw + gap; lastShown = j; }
    if (over) arrow(x1 - AW, '›', () => { CAPO[key] = Math.min(labs.length - 1, st + 1); }, lastShown < labs.length - 1); }
  M.capsRow = capsRow;

  /* ---------- 按鍵配置 ---------- */
  const KEYDEF = { atk: ['斬', '普攻'], c1: ['招1', '招式鍵 1'], c2: ['招2', '招式鍵 2'], c3: ['招3', '招式鍵 3'], m1: ['身1', '身法 1'], m2: ['身2', '身法 2'], skA: ['技A', '技能 A'], skB: ['技B', '技能 B'], ult: ['奧', '奧義'] };
  const POS = { atk: [0, 0, 40], c1: [180, 76, 22], c2: [135, 76, 22], c3: [90, 76, 22], m1: [196, 146, 23], m2: [168, 150, 23], skA: [132, 150, 24], skB: [104, 146, 24], ult: [72, 140, 24] };
  const short = t => t ? (t.length > 4 ? t.slice(0, 4) : t) : '未設';
  function keyName(k) { const W = G.WPN, wp = W.cur(), sl = W.slots();
    if (k[0] === 'c') { const ch = W.chain(+k[1] - 1), mv = wp.MV[ch[0]]; return mv ? mv.n : null; }
    if (k === 'skA' || k === 'skB') { const s = wp.SK[sl[k === 'skA' ? 'A' : 'B']]; return s ? s.n : null; }
    if (k === 'm1' || k === 'm2') { const b = wp.BD[sl.M[k === 'm1' ? 0 : 1]]; return b ? b.n : null; }
    if (k === 'ult') { const u = W.ult(); return u ? u.n : null; } return '普攻連段'; }
  M.PAGE['按鍵'] = function (x, y, w, h) {
    const { box, button, scrollArea, clip, hit } = M.ui, W = G.WPN, wp = W.cur(), sl = W.slots(), sel = M.sel.key || 'c1';
    const lw = Math.min(330, w * 0.44); box(x, y, lw, h);
    if (G.UIV2 && G.UIV2.on) G.UIV2.plaque(wp.n + '按鍵配置', x + 12, y + 8, 12); else G.txt(wp.n + '按鍵配置', x + 14, y + 18, 13, C.gold, 'left', G.FONT_S, 900);   /* r3.274.1：標題「打刀按鍵配置」、拿掉操作說明 */
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const k in POS) { const [an, d, r] = POS[k], px = Math.cos(an * Math.PI / 180) * d, py = -Math.sin(an * Math.PI / 180) * d; x0 = Math.min(x0, px - r * 1.15); x1 = Math.max(x1, px + r * 1.15); y0 = Math.min(y0, py - r * 1.15); y1 = Math.max(y1, py + r * 1.15 + 8 + (k === 'atk' ? 16 : 0)); x1 = Math.max(x1, px + r * 1.15 + (k === 'atk' ? 16 : 0)); }
    const aw = lw - 24, ah = h - 62, sc = Math.min(aw / (x1 - x0), ah / (y1 - y0)), cx = x + 12 + (aw - (x1 - x0) * sc) / 2 - x0 * sc, cy = y + 52 + (ah - (y1 - y0) * sc) / 2 - y0 * sc;   // 與戰鬥畫面同配置，縮放到框內
    for (const k in POS) { const [an, d, r] = POS[k], bx = cx + Math.cos(an * Math.PI / 180) * d * sc + (k === 'atk' ? 16 * sc : 0), by = cy - Math.sin(an * Math.PI / 180) * d * sc + (k === 'atk' ? 16 * sc : 0),   /* r3.19.2：斬往右下，不壓到招式點點 */ rr = r * sc * 1.15, on = k === sel, nm = keyName(k);
      const UV = G.UIV2; if (UV && UV.on) UV.rawRun(() => { const R2 = on ? rr * 1.1 : rr, g = ctx.createLinearGradient(0, by - R2, 0, by + R2);   /* r3.274.1：漆木圓鍵；選中＝金漆＋朱紅外圈＋稍微放大 */
          g.addColorStop(0, on ? '#a8762f' : '#4e2c1a'); g.addColorStop(1, on ? '#6a4318' : '#2a170e'); if (on) { ctx.beginPath(); ctx.arc(bx, by, R2 + 4, 0, 6.283); ctx.fillStyle = 'rgba(184,68,47,.35)'; ctx.fill(); }
          ctx.beginPath(); ctx.arc(bx, by, R2, 0, 6.283); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = on ? '#f3d98a' : '#b08a4a'; ctx.lineWidth = on ? 2 : 1; ctx.stroke();
          G.txt(KEYDEF[k][0], bx, by - (k === 'atk' ? 0 : 5 * sc), k === 'atk' ? 16 : 11, on ? '#fff6dc' : '#f3e3c0', 'center', G.FONT_S, 900);
          if (k !== 'atk') G.txt(short(nm), bx, by + 8 * sc, 9, nm ? (on ? '#fff0c8' : '#d8c49a') : '#9a8670', 'center', G.FONT, 700);
          if (k[0] === 'c') { const ch = W.chain(+k[1] - 1); for (let j = 0; j < 3; j++) { ctx.fillStyle = ch[j] ? '#b07a2a' : 'rgba(90,60,30,.25)'; ctx.beginPath(); ctx.arc(bx - 7 + j * 7, by + R2 + 7, 2.3, 0, 6.283); ctx.fill(); } } });
      else {
      ctx.fillStyle = on ? 'rgba(150,92,36,.95)' : 'rgba(30,22,26,.95)'; ctx.beginPath(); ctx.arc(bx, by, rr, 0, 6.283); ctx.fill();
      ctx.strokeStyle = on ? '#fff3cf' : nm ? 'rgba(227,194,122,.7)' : 'rgba(227,194,122,.25)'; ctx.lineWidth = on ? 2.2 : 1; ctx.beginPath(); ctx.arc(bx, by, rr, 0, 6.283); ctx.stroke();
      G.txt(KEYDEF[k][0], bx, by - (k === 'atk' ? 0 : 5 * sc), k === 'atk' ? 16 : 11, on ? C.ink : C.gold, 'center', G.FONT_S, 900);
      if (k !== 'atk') G.txt(short(nm), bx, by + 8 * sc, 9, nm ? C.ink : C.dim, 'center', G.FONT, 700);
      if (k[0] === 'c') { const ch = W.chain(+k[1] - 1); for (let j = 0; j < 3; j++) { ctx.fillStyle = ch[j] ? '#f3d98a' : 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.arc(bx - 7 + j * 7, by + rr + 6, 2.3, 0, 6.283); ctx.fill(); } } }
      hit(bx - rr, by - rr, rr * 2, rr * 2, () => { M.sel.key = k; M.sel.seg = 0; }); }
    /* 右側 */
    const rx = x + lw + 10, rw = w - lw - 10; box(rx, y, rw, h);
    G.txt(KEYDEF[sel][1], rx + 14, y + 20, 16, C.gold, 'left', G.FONT_S, 900);
    const RH = 44 * fs(), list = (items, isOn, pick, top, empty) => {   // 清單：圖示格＋名稱＋說明
      const off = scrollArea('kl:' + sel, rx, top, rw, y + h - top - 6, Math.max(1, items.length) * RH); clip(rx, top, rw, y + h - top - 6);
      if (!items.length) G.txt(empty, rx + 14, top + 20, 11, C.dim, 'left', G.FONT, 500);
      items.forEach((it, i) => { const yy = top + i * RH + off, on = isOn(it); ctx.fillStyle = on ? 'rgba(120,80,30,.45)' : 'rgba(255,255,255,.03)'; G.rr(rx + 8, yy + 3, rw - 16, RH - 6, 6); ctx.fill();
        iconBox('mv:' + it.id, rx + 14, yy + 8, RH - 16, on); G.txt(it.n, rx + 22 + RH - 16, yy + RH * 0.36, 13, it.lock ? C.dim : C.ink, 'left', G.FONT_S, 900);
        G.txt(it.sub, rx + 22 + RH - 16, yy + RH * 0.7, 10, it.lock ? C.dim : C.sub, 'left', G.FONT, 500);
        if (!it.lock) hit(rx + 8, Math.max(top, yy + 3), rw - 16, RH - 6, () => pick(it)); });
      ctx.restore(); };
    if (sel[0] === 'c') { const ci = +sel[1] - 1, ch = W.chain(ci), seg = M.sel.seg || 0;
      G.txt('連按依序出 3 段', rx + 14, y + 42, 11, C.sub, 'left', G.FONT, 600);
      const sw = (rw - 28 - 16) / 3; for (let j = 0; j < 3; j++) { const mv = wp.MV[ch[j]], on = j === seg, sx = rx + 14 + j * (sw + 8), sy = y + 54, sh = 46 * fs();
        ctx.fillStyle = on ? 'rgba(150,92,36,.9)' : 'rgba(30,22,26,.95)'; G.rr(sx, sy, sw, sh, 8); ctx.fill(); ctx.strokeStyle = on ? '#fff3cf' : 'rgba(227,194,122,.4)'; G.rr(sx + .5, sy + .5, sw - 1, sh - 1, 8); ctx.stroke();
        G.txt('第 ' + (j + 1) + ' 段', sx + sw / 2, sy + sh * 0.32, 10, on ? C.ink : C.gold, 'center', G.FONT, 700); G.txt(mv ? mv.n : '（空）', sx + sw / 2, sy + sh * 0.7, 12, mv ? C.ink : C.dim, 'center', G.FONT_S, 900);
        hit(sx, sy, sw, sh, () => { M.sel.seg = j; }); }
      const ty = y + 54 + 46 * fs() + 10; button(rx + rw - 96, ty, 82, 28, '清除此段', ch[seg] ? () => W.setChain(ci, seg, null) : null, ch[seg] ? '' : 'off');
      G.txt('選擇第 ' + (seg + 1) + ' 段的招式', rx + 14, ty + 14, 11, C.gold, 'left', G.FONT, 700);
      const items = wp.mv.map(m => ({ id: m.id, n: m.n, lock: !W.mvOk(m), sub: W.mvOk(m) ? ((G.MV2 && G.MV2.CATN[m.cat]) || (m.k === 'guard' ? '架勢' : '攻擊')) + '・冷卻 ' + Math.round(m.cd / 6) / 10 + ' 秒' : '武器熟練 Lv' + m.u + ' 學會' }));
      list(items, it => ch[seg] === it.id, it => { W.setChain(ci, seg, it.id); if (seg < 2 && !ch[seg + 1]) M.sel.seg = seg + 1; }, ty + 36, ''); }
    else if (sel === 'skA' || sel === 'skB') { const slot = sel === 'skA' ? 'A' : 'B';
      G.txt('已學會的「技」「特技」；奧義固定在奧鍵', rx + 14, y + 42, 10, C.sub, 'left', G.FONT, 500);
      const items = wp.sk.filter(s => s.t !== '奧義').map(s => ({ id: s.id, n: s.n, lock: !W.lv(s.id), sub: W.lv(s.id) ? s.t + '・Lv ' + W.lv(s.id) + (sl.A === s.id ? '・在技A' : sl.B === s.id ? '・在技B' : '') : '未學會（武器 › 技能）' }));
      list(items, it => sl[slot] === it.id, it => W.setSlot(slot, it.id), y + 56, ''); }
    else if (sel === 'm1' || sel === 'm2') { const i = sel === 'm1' ? 0 : 1;
      G.txt('閃身：推搖桿＝往該方向，不推＝後跳', rx + 14, y + 42, 10, C.sub, 'left', G.FONT, 500);
      const items = wp.body.map(b => ({ id: b.id, n: b.n, lock: false, sub: '冷卻 ' + Math.round(b.cd / 6) / 10 + ' 秒' + (sl.M[0] === b.id ? '・在身1' : sl.M[1] === b.id ? '・在身2' : '') }));
      list(items, it => sl.M[i] === it.id, it => W.setM(i, it.id), y + 56, ''); }
    else if (sel === 'ult') { const u = W.ult(); G.txt(u ? u.n + (W.lv(u.id) ? '　Lv ' + W.lv(u.id) : '　未學會') : '此武器尚無奧義', rx + 14, y + 52, 14, C.ink, 'left', G.FONT_S, 900);
      G.txt('奧義固定，「氣」集滿 100 時可用（熟練度 12＋角色 Lv40 學習）', rx + 14, y + 76, 10, C.sub, 'left', G.FONT, 500); }
    else { G.txt('普攻：連按依序出 ' + wp.combo.length + ' 段，最後一段為終結技', rx + 14, y + 52, 12, C.ink, 'left', G.FONT, 700);
      G.txt('動作隨武器固定，不能更換', rx + 14, y + 76, 10, C.sub, 'left', G.FONT, 500); }
  };
  if (!M.TABS.includes('按鍵')) M.TABS.push('按鍵');
})();
