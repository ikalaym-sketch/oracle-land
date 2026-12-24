/* ==========================================================================
 * 檔案    : js/416_tk_hero_ui.js
 * 版本    : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.837.0  (2026-12-24)　天下爭霸招式重做：普攻62種三段連段、招式283招16池三級變化、玩家電腦敵將同招；頭目不走劇情機關；每招自己的卡面
 * 舊版    : r3.826.0  (2026-12-22)　天下爭霸：招式卡與卡面、召喚與隱藏奧義（秘傳試煉）、武將技能分頁、探索用據點自己的地圖與妖怪；電腦後期出兵、買賣；宿場吸引浪人；後期結算與清單畫面加速
 * 舊版    : r3.825.0  (2026-12-21)　天下合戰：拿掉劇情模式介面、城門不變形、補兵輪替修正、雙方援兵、電腦守城與徵兵、戰報細節、調任武將、介面修正
 * 舊版    : r3.823.0  (2026-12-21)　在野武將移動、相鄰登用、情報制、登用難度；多棟同時興建修正；r3.825 Playtest_1 修正（存讀檔工程、零回收率、外交先查後付、城主補任、窄畫面排版、合戰器具指令等）；r3.825 調任武將
 * 舊版    : r3.819.0  (2026-12-21)　天下爭霸：經濟新模型、17×17 城內與地形帶、自動小路與大路、組合町 30 種與 2×2 地標、測試頁、電腦治安與開發；r3.823 在野武將移動/相鄰登用/情報制、多棟同時興建修正
 * 說明    : 天下爭霸——人事畫面。用 413 給的元件（TK.UI.kit），面板登記在 TK.UI.ext：
 *           heroes＝人事主畫面（左：名單；右：詳情）；pris＝直接開俘虜分頁；reward 賞賜；learn 學習特性；visit 訪才（選使者）。
 *           名單：頭像、名字、等級、所在、狀態；排序：等級、五項能力、忠誠。詳情：大頭像、身分、等級經驗條、忠誠條、五項能力條（綠字＝加成）、特性（點了看說明）、名物 2 格。
 * 依賴    : 407（TK.PORT）、408（TK.KIT）、412（英雄邏輯）、413（TK.UI.kit／ext）
 * ========================================================================== */
'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, U = TK.UI, K = TK.KIT, X = U.kit, C = X.C;
  const S = () => TK.S, D = () => TK.D, pf = () => TK.S.pf, ctx = () => G.ctx, H = n => TK.S.H[n];
  const TIC = { 內政: 'icon_tr_naisei', 軍事: 'icon_tr_gunji', 謀略: 'icon_tr_boryaku', 個人: 'icon_tr_kojin', 特殊: 'icon_tr_tokushu' };   /* 特性分類圖示 */
  const ST = ['統率', '武力', '智力', '政治', '魅力'], CATC = { 內政: '#3b6d11', 軍事: '#9a3a22', 謀略: '#3a5a8a', 個人: '#7a5a2a', 特殊: '#854f0b' }, RC = { 神器: '#b8352a', 名物: '#854f0b', 珍品: '#3b6d11' };
  const siteName = id => (id && TK.MAP && TK.MAP.siteName ? TK.MAP.siteName(id) : '—');
  const fname = f => (f && D().FB[f] ? D().FB[f].n : '在野');
  const lordOf = n => Object.keys(S().X).find(id => S().X[id].lord === n);
  function chip(x, y, w, h, t, col, fill, s) { const c = ctx(); c.fillStyle = fill || 'rgba(255,250,236,.85)'; G.rr(x, y, w, h, h / 2); c.fill(); c.strokeStyle = col; c.lineWidth = 1; G.rr(x + .5, y + .5, w - 1, h - 1, h / 2); c.stroke(); G.txt(t, x + w / 2, y + h / 2 + 1, s || 10, col, 'center', G.FONT, 900); }
  function bar(x, y, w, h, k, col) { const c = ctx(); c.fillStyle = 'rgba(60,44,30,.18)'; G.rr(x, y, w, h, h / 2); c.fill(); c.fillStyle = col; G.rr(x, y, Math.max(h, w * Math.max(0, Math.min(1, k))), h, h / 2); c.fill(); }
  const loyCol = v => (v < 40 ? '#b8352a' : v < 60 ? '#b8862a' : '#3b6d11');
  function tap(x, y, w, h, f, t) { X.push({ x, y, w, h, t: t || 'tap', f }); }

  /* ---------- 名單 ---------- */
  function listOf(p) { const s = S();
    if (p.tab === 'wild') return Object.keys(s.H).filter(n => { const h = s.H[n]; return !h.f && !h.cap && !h.dead && h.lv && TK.wildKnown(pf(), n); }).sort((a, b) => (TK.wildOk(pf(), b) === true) - (TK.wildOk(pf(), a) === true) || srt(p, a, b));   /* r3.823：只列知道的 */
    if (p.tab === 'cap') return s.P.filter(q => q.by === pf()).map(q => q.n);
    return TK.heroesOf(pf()).sort((a, b) => (TK.isLord(b) - TK.isLord(a)) || srt(p, a, b)); }
  function srt(p, a, b) { const k = p.sort; if (k === 'lv') return H(b).lv - H(a).lv || TK.hs(b).reduce((q, v) => q + v, 0) - TK.hs(a).reduce((q, v) => q + v, 0);
    if (k === 'loy') return H(a).loy - H(b).loy; return TK.hs(b)[k] - TK.hs(a)[k]; }
  function stTag(n) { const h = H(n); if (h.cap) return ['被俘', '#b8352a']; if (!h.f) return ['在野', '#5a4a3a']; if (TK.isLord(n)) return ['勢力主', '#854f0b'];
    if (h.arm) return ['出征中', '#9a3a22']; if (h.learn) return ['學習中', '#3a5a8a']; if (lordOf(n)) return ['城主', '#3b6d11']; if (h.busy) return ['已行動', '#8a7f70']; return null; }

  U.ext.pris = p => { p.k = 'heroes'; p.tab = 'cap'; U.ext.heroes(p); };
  U.ext.heroes = function (p) { p.tab = p.tab || 'mine'; if (p.sort === undefined) p.sort = 'lv';
    const f = X.frame('人事', Math.min(820, G.LW - 16), G.LH - 10), x0 = f.x + 14, top = f.y + 40, NAR = f.w < 700, LW = NAR ? 210 : 290, s = S(); p._nar = NAR;   /* r3.825：窄畫面名單縮窄，詳情才放得下 */
    const L = listOf(p), nW = Object.keys(s.H).filter(n => !s.H[n].f && !s.H[n].cap && !s.H[n].dead && TK.wildKnown(pf(), n)).length, nC = s.P.filter(q => q.by === pf()).length;
    [['mine', '我方武將　' + TK.heroesOf(pf()).length], ['wild', '在野武將　' + nW], ['cap', '俘虜　' + nC]].forEach(([k, t], i) => X.btn(x0 + i * 122, top, 116, 32, t, () => { p.tab = k; p.sel = null; U.V.sc = 0; }, { fs: 13, on: p.tab === k }));
    /* 排序 */ const SO = [['lv', 'Lv']].concat(ST.map((t, i) => [i, t.slice(0, 1)])).concat(p.tab === 'mine' ? [['loy', '忠']] : []);
    const nar = 3 * 122 + SO.length * 50 + 50 > f.w - 28, sy = nar ? top + 36 : top + 1, sx = nar ? x0 + 44 : f.x + f.w - 14 - SO.length * 50;   /* r3.825：窄畫面排序鍵另起一列（原本和分頁疊在一起，點俘虜會按到排序） */
    G.txt('排序', sx - 8, sy + 15, 12, C.sub, 'right');
    SO.forEach(([k, t], i) => X.btn(sx + i * 50, sy, 46, nar ? 28 : 30, t, () => { p.sort = k; }, { fs: 12, on: p.sort === k }));
    const ly = top + (nar ? 72 : 40), lh = f.y + f.h - 12 - ly, RH = 58;
    if (!p.sel || !L.includes(p.sel)) p.sel = L[0] || null;
    /* 左：名單 */
    X.box(x0, ly, LW, lh, 'rgba(255,250,236,.35)', C.line);
    if (!L.length) G.txt(p.tab === 'cap' ? '沒有俘虜' : p.tab === 'wild' ? '沒有在野武將' : '沒有武將', x0 + LW / 2, ly + 40, 12, C.dim, 'center');
    X.scrollBox(x0, ly + 2, LW, lh - 4, L.length * RH, oy => { const r0 = X.reg(); L.forEach((n, i) => { const y = ly + 2 + i * RH - oy; if (y + RH < ly || y > ly + lh) return; X.setReg(r0 && y >= ly - 2 && y + RH <= ly + lh + 2); row(p, n, x0 + 4, y + 2, LW - 12, RH - 4); }); X.setReg(r0); });
    /* 右：詳情 */
    const dx = x0 + LW + 12, dw = f.x + f.w - 14 - dx; X.box(dx, ly, dw, lh, 'rgba(255,250,236,.55)', C.line);
    if (p.sel) detail(p, p.sel, dx, ly, dw, lh); };
  function row(p, n, x, y, w, h) { const on = p.sel === n, c = ctx(), hd = H(n);
    X.box(x, y, w, h, on ? 'rgba(201,164,92,.28)' : 'rgba(255,250,236,.6)', on ? '#b8352a' : C.line);
    TK.PORT.draw(n, x + 5, y + 4, h - 8, h - 8); c.strokeStyle = 'rgba(133,79,11,.55)'; c.lineWidth = 1; c.strokeRect(x + 5.5, y + 4.5, h - 9, h - 9);
    const tx = x + h + 6; G.txt(X.fit(n, Math.min(118, w - h - 72), 15), tx, y + 16, 15, C.ink, 'left', G.FONT_S, 900);
    G.txt('Lv ' + hd.lv, tx, y + 37, 12, C.gold, 'left', G.FONT, 900); if (!p._nar) G.txt(X.fit(siteName(!hd.f && (hd.kn || {})[pf()] && TK.wildOk(pf(), n) !== true ? hd.kn[pf()].at : hd.at), 92, 12), tx + 44, y + 37, 12, C.sub);
    const tg = stTag(n); if (tg) chip(x + w - 58, y + 6, 52, 20, tg[0], tg[1]);
    if (p.tab === 'mine' && !TK.isLord(n)) { G.txt('忠誠 ' + hd.loy, x + w - 8, y + 37, 12, loyCol(hd.loy), 'right', G.FONT, 900); }
    else if (p.tab === 'wild') { const ok = TK.wildOk(pf(), n) === true, kn = (hd.kn || {})[pf()] || {}, ago = S().t - (kn.t || 0); G.txt(ok ? '可拜訪' : TK.wildCd(pf(), n) > 0 ? '冷卻 ' + TK.wildCd(pf(), n) + ' 日' : ago > 0 ? ago * 10 + ' 日前' : '遠方', x + w - 8, y + 37, 12, ok ? C.ok : C.dim, 'right', G.FONT, 900); }
    else if (p.tab === 'cap') G.txt('登用 ' + Math.round(TK.capRate(pf(), n) * 100) + '%', x + w - 8, y + 37, 12, C.gold, 'right', G.FONT, 900);
    tap(x, y, w, h, () => { p.sel = n; p.ts = null; }, n); }

  /* ---------- 詳情 ---------- */
  function detail(p, n, x, y, w, h) { const hd = H(n), b = D().HB[n], st = TK.hs(n), bo = TK.hsBonus(n), c = ctx(), me = hd.f === pf() && !hd.cap;
    const PS = p._nar ? 56 : 80; if (!K.nine('ui_portrait_frame', x + 10, y + 10, PS + 8, PS + 8, 0.3)) X.box(x + 10, y + 10, PS + 8, PS + 8, '#efe6d2', '#854f0b'); TK.PORT.draw(n, x + 14, y + 14, PS, PS);
    const tx = x + PS + 30, rw = w - (tx - x) - 12; G.txt(X.fit(n, rw - 70, 18), tx, y + 24, 18, C.ink, 'left', G.FONT_S, 900);
    const tg = stTag(n); if (tg) chip(x + w - 70, y + 14, 58, 20, tg[0], tg[1], null, 11);
    const L1 = [fname(hd.f), b.b ? b.b + '體型' : '', hd.at ? (!hd.f && (hd.kn || {})[pf()] && TK.wildOk(pf(), n) !== true ? '最後出現　' + siteName(hd.kn[pf()].at) : '所在　' + siteName(hd.at)) : ''].filter(Boolean).join('　'), lc = lordOf(n); G.txt(X.fit(L1 + (lc ? '　城主　' + siteName(lc) : ''), rw, 12), tx, y + 47, 12, C.sub);
    /* 等級、經驗 */ G.txt('Lv ' + hd.lv, tx, y + 70, 15, C.gold, 'left', G.FONT, 900); const need = TK.xpNeed(hd.lv);
    { const bw = Math.max(30, Math.min(170, rw - 130)); bar(tx + 56, y + 66, bw, 8, hd.lv >= 50 ? 1 : hd.xp / need, '#c9a45c'); G.txt(hd.lv >= 50 ? '最高' : hd.xp + '／' + need, tx + 56 + bw + 6, y + 70, 11, C.sub); }
    /* 忠誠 */ if (me && !TK.isLord(n)) { G.txt('忠誠', tx, y + 92, 13, C.ink, 'left', G.FONT_S, 900); bar(tx + 56, y + 88, Math.max(30, Math.min(170, rw - 130)), 8, hd.loy / 100, loyCol(hd.loy)); G.txt(String(hd.loy), tx + 56 + Math.max(30, Math.min(170, rw - 130)) + 8, y + 92, 12, loyCol(hd.loy), 'left', G.FONT, 900); }
    /* 學習中的特性改顯示在按鈕上（不另佔一行） */
    /* 五項能力 */ const sy = y + Math.max(PS + 26, 110), cw = Math.min(250, w * 0.48);
    X.secHead(x + 14, sy, cw - 14, '能力');
    const S0 = Math.round(6 * G.FS()) + 18, SR = Math.min(Math.max(22, Math.round(13 * G.FS()) + 5), Math.max(16, (y + h - 42 - 10 - sy - S0) / 4.4));   /* r3.825：窄畫面五項能力不被底下按鈕蓋住 */ ST.forEach((t, i) => { const yy = sy + S0 + i * SR; G.txt(t, x + 16, yy, 13, C.ink, 'left', G.FONT_S, 900);   /* 行距跟字體設定走，不壓分隔線 */
      bar(x + 58, yy - 4, cw - 120, 8, st[i] / 100, st[i] >= 80 ? '#b8862a' : '#8a6a3a'); G.txt(String(st[i]), x + cw - 44, yy, 14, st[i] >= 80 ? C.gold : C.ink, 'right', G.FONT, 900);
      if (bo[i]) G.txt('+' + bo[i], x + cw - 40, yy, 12, C.ok, 'left', G.FONT, 900); });
    /* 特性／關係：右欄上方兩個分頁 */ const rx = x + cw + 16, rww = w - (rx - x) - 14; p.dt = p.dt || 'tr';
    const CDS = TK.CARDS && TK.CARDS.on && TK.CARDS.on(n) && TK.CARDS.peek ? TK.CARDS : null, TABS = [['tr', '特性'], ['rel', '關係']].concat(CDS ? [['sk', '技能']] : []); if (p.dt === 'sk' && !CDS) p.dt = 'tr';   /* r3.826：技能分頁（天下爭霸招式卡） */
    const tbw = Math.min(64, (rww - 6 * (TABS.length - 1)) / TABS.length - 2); TABS.forEach(([k, t], q) => X.btn(rx + q * (tbw + 6), sy - 4, tbw, 26, t, () => { p.dt = k; p.ts = null; }, { fs: 13, on: p.dt === k }));   /* 分頁放右下，不壓到忠誠列 */
    if (p.dt === 'rel') relList(n, rx, sy + 28, rww, y + h - 8 - sy - 28); else if (p.dt === 'sk') skList(n, rx, sy + 28, rww, y + h - 8 - sy - 28, me, p); else { if (rww - 2 * (tbw + 6) > 30) G.txt((hd.tr || []).length + '／' + D().TR.max, rx + rww, sy + 9, 12, C.sub, 'right');
    
    (hd.tr || []).forEach((t, i) => { const q = TK.trOf(t), yy = sy + 26 + i * 26, on = p.ts === t; X.box(rx, yy, rww, 24, on ? 'rgba(201,164,92,.3)' : 'rgba(255,250,236,.75)', on ? '#b8352a' : q.c === '特殊' ? '#b8862a' : C.line);
      const ic = TK.KIT.icon(TIC[q.c], rx + 16, yy + 12, 20); if (!ic) chip(rx + 6, yy + 3, 36, 18, q.c, CATC[q.c] || '#5a4a3a', null, 10); G.txt(t, rx + (ic ? 34 : 50), yy + 12.5, 14, C.ink, 'left', G.FONT_S, 900);
      tap(rx, yy, rww, 24, () => { p.ts = on ? null : t; }, 'tr' + i); });
    if (!(hd.tr || []).length) G.txt('沒有特性', rx + 6, sy + 40, 13, C.dim);
    const ny = sy + 26 + 3 * 26 + 20;   /* 說明固定兩行的位置，不推擠名物 */
    if (p.ts && TK.trOf(p.ts)) X.para(TK.trOf(p.ts).d, rx + 4, sy + 26 + 3 * 26 + 2, rww - 8, 12, '#5a3a1a', 15);
    /* 名物 */ X.secHead(rx, ny, rww, '名物', (hd.it || []).length + '／' + D().IT.max); const iw = (rww - 8) / 2;
    for (let i = 0; i < D().IT.max; i++) { const t = (hd.it || [])[i], q = t && TK.itOf(t), bx = rx + i * (iw + 8), by = ny + 13;
      if (!K.nine(t ? 'ui_slot_frame' : 'ui_slot_empty', bx, by, iw, 30, 0.3)) X.box(bx, by, iw, 30, 'rgba(255,250,236,.6)', C.line);
      if (q) { G.txt(X.fit(t, iw - 50, 13), bx + 8, by + 15, 13, C.ink, 'left', G.FONT_S, 900); G.txt(ST[q.st].slice(0, 1) + '+' + q.v, bx + iw - 8, by + 15, 12, RC[q.r], 'right', G.FONT, 900); }
      else G.txt('未持有', bx + iw / 2, by + 15, 12, C.dim, 'center'); }
    }
    /* 按鈕：左欄底部 */ const by = y + h - 42, fs = S().F[pf()], bx0 = x + 14, bw2 = (cw - 22) / 2;
    if (me) { const ld = TK.isLord(n), nb = ld ? 2 : 3, bw3 = (cw - 14 - (nb - 1) * 8) / nb; let bi = 0; const bx = () => bx0 + (bi++) * (bw3 + 8);   /* r3.825：加「調任」 */
      if (!ld) X.btn(bx(), by, bw3, 34, '賞賜', () => X.panel({ k: 'reward', n, back: p }), { fs: 13, main: 1 });
      X.btn(bx(), by, bw3, 34, hd.learn ? X.fit('學習中 剩 ' + hd.learn.left, bw3 - 8, 12) : '學習', () => X.panel({ k: 'learn', n, back: p }), { fs: 12, off: !!hd.learn, why: '正在學習' });
      X.btn(bx(), by, bw3, 34, hd.mv ? X.fit('調任中', bw3 - 8, 12) : '調任', () => X.panel({ k: 'hmove', n, back: p }), { fs: 12, off: !!(hd.mv || hd.arm || hd.cap), why: hd.mv ? '正在調任途中' : '出征中' }); }
    else if (p.tab === 'wild') { const wk = TK.wildOk(pf(), n, 1), here = wk === true; X.btn(bx0, by, cw - 14, 34, '訪才登用', () => X.panel({ k: 'visit', n, back: p }), { fs: 13, main: 1, off: !here || hd.tried === S().t || !fs.cmd, why: !here ? wk : hd.tried === S().t ? '剛拜訪過' : '命令不足' }); }
    else if (p.tab === 'cap') { const tried = (S().P.find(q => q.n === n) || {}).tried === S().t, b3 = (cw - 30) / 3;
      X.btn(bx0, by, b3 + 16, 34, '登用 ' + Math.round(TK.capRate(pf(), n) * 100) + '%', () => { const r = TK.judge(n, 'hire'), sc = TK.CL && TK.CL.scene, ld = D().FB[pf()].lead; if (r === true) { if (!(sc && sc({ f: pf(), L: ld, R: n, k: 'cap_ok' }))) X.toast(n + ' 加入我方'); } else if (/拒絕/.test(String(r)) && sc && sc({ f: pf(), L: ld, R: n, k: 'cap_ng' })) {} else X.toast(r); }, { fs: 13, main: 1, off: tried, why: '剛勸過，過幾天再說' });
      X.btn(bx0 + b3 + 24, by, b3 - 8, 34, '釋放', () => { if (X.res(TK.judge(n, 'free')) && !(TK.CL && TK.CL.scene && TK.CL.scene({ f: pf(), L: D().FB[pf()].lead, R: n, k: 'free' }))) X.toast('釋放 ' + n); }, { fs: 13 });
      X.btn(bx0 + 2 * b3 + 24, by, b3 - 8, 34, '處斬', () => { if (X.res(TK.judge(n, 'kill'))) X.toast('處斬 ' + n); }, { fs: 13 }); } }

  /* 關係：同勢力（在野看所在地勢力）交好、不和各列前 4 */
  /* 技能：普攻、四格、奧義（只看；我方武將點了開招式頁換招） */
  function skList(n, x, y, w, h, me, p) { const C0 = X.C, C = TK.CARDS, r = C.peek(n); if (!r) { G.txt('沒有招式資料', x + 6, y + 14, 13, C0.dim); return; } const R = ['', '壹', '貳', '參'], hd = H(n), lock = (hd.lv || 1) < 30;
    const L = [['普攻', C.atkNm(n), C.atkLv(n), null]].concat(r.slots.map((k, i) => ['一二三四'[i], k ? C.nm(n, k) : '空位', k ? r.known[k] : 0, k])).concat([['奧義', r.ult ? C.nm(n, r.ult) : lock ? 'Lv30 開放' : '未習得', r.ult ? r.known[r.ult] : 0, r.ult]]);
    const rh = Math.max(16, Math.min(26, Math.floor(h / L.length))), fz = rh < 21 ? 12 : 14;
    L.forEach(([t, nm, lv, k], i) => { const yy = y + i * rh, on = p.ks === i; X.box(x, yy, w, rh - 2, on ? 'rgba(201,164,92,.3)' : 'rgba(255,250,236,.75)', on ? '#b8352a' : C0.line);
      G.txt(t, x + 22, yy + (rh - 2) / 2 + 0.5, 11, C0.sub, 'center', G.FONT_S, 900); const f2 = Math.max(10, Math.min(fz, (w - 64) / Math.max(1, nm.length) / G.FS())); G.txt(X.fit(nm, w - 64, f2), x + 42, yy + (rh - 2) / 2 + 0.5, f2, k || i === 0 ? C0.ink : C0.dim, 'left', G.FONT_S, 900);
      if (lv) G.txt(R[lv], x + w - 10, yy + (rh - 2) / 2 + 0.5, 13, i === 0 ? C0.gold : '#a8321f', 'right', G.FONT_S, 900); if (k) tap(x, yy, w, rh - 2, () => { p.ks = on ? null : i; }, 'sk' + i); });
    let yy = y + L.length * rh + 2; const k = p.ks != null && L[p.ks] ? L[p.ks][3] : null;
    if (k && C.card(n, k) && yy + 14 <= y + h) { const c = C.card(n, k); G.txt(X.fit(C.lvTxt(n, k, r.known[k]) + (C.cdS(n, k) != null ? '　冷卻 ' + C.cdS(n, k) + ' 秒' : ''), w - 8, 12), x + 4, yy + 8, 12, '#5a3a1a', 'left', G.FONT_S, 800); } }   /* 只看；換招在人事的「招式」 */
  function relList(n, x, y, w, h) { const hd = H(n), f = hd.f || (S().X[hd.at] || {}).o, L = TK.hrelList(n, f ? TK.heroesOf(f) : null).filter(q => q[1] !== 0).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])), mx = Math.max(1, Math.floor((h - 16) / 30));
    if (!L.length) G.txt('—', x + 6, y + 12, 13, C.dim); L.slice(0, mx).forEach(([q, v], i) => { const yy = y + i * 30; X.box(x, yy, w, 27, 'rgba(255,250,236,.75)', C.line); TK.PORT.draw(q, x + 3, yy + 2, 23, 23);
      const sm = w < 170; G.txt(X.fit(q, Math.max(24, w - (sm ? 74 : 110)), 13), x + 32, yy + 14, 13, C.ink, 'left', G.FONT_S, 900); if (!sm) G.txt(v >= 60 ? '交好' : v > 0 ? '和睦' : v <= -60 ? '仇視' : '不和', x + w - 52, yy + 14, 12, v > 0 ? C.ok : C.red, 'right', G.FONT_S, 900);   /* r3.825：窄欄只留數值 */ G.txt((v > 0 ? '+' : '') + v, x + w - 8, yy + 14, 13, v > 0 ? C.ok : C.red, 'right', G.FONT, 900); }); }
  /* ---------- 賞賜 ---------- */
  U.ext.reward = function (p) { const n = p.n, hd = H(n), fs = S().F[pf()], f = X.frame('賞賜　' + n, Math.min(560, G.LW - 40), G.LH - 30), x0 = f.x + 18, W = f.w - 36; let y = f.y + 42;
    G.txt('忠誠', x0, y + 4, 12, C.ink, 'left', G.FONT_S, 900); bar(x0 + 44, y, 200, 9, hd.loy / 100, loyCol(hd.loy)); G.txt(hd.loy + '／' + TK.loyCap(n), x0 + 254, y + 4, 12, loyCol(hd.loy), 'left', G.FONT, 900);
    G.txt('金 ' + Math.floor(fs.res.gold), x0 + W, y + 4, 12, fs.cmd ? C.sub : C.red, 'right'); y += 24;
    [[500, 'g500'], [1000, 'g1000']].forEach(([g, k], i) => { const bx = x0 + i * ((W - 10) / 2 + 10), bw = (W - 10) / 2; if (!K.nine('ui_slot_frame', bx, y, bw, 52, 0.3)) X.box(bx, y, bw, 52, 'rgba(255,250,236,.7)', C.line);
      K.icon('icon_gold', bx + 26, y + 26, 26); G.txt('金 ' + g, bx + 48, y + 18, 13, C.ink, 'left', G.FONT_S, 900); G.txt('忠誠 +' + TK.rewardGain(n, g / 100), bx + 48, y + 37, 12, C.ok, 'left', G.FONT, 900);
      X.btn(bx + bw - 78, y + 12, 66, 34, '賞賜', () => { if (X.res(TK.reward(pf(), n, k)) && !(TK.CL && TK.CL.scene && TK.CL.scene({ f: pf(), L: D().FB[pf()].lead === n ? '' : D().FB[pf()].lead, R: n, k: H(n).loy >= 60 ? 'rew_hi' : 'rew_lo', after: q => { q.res = ['忠誠 ' + H(n).loy]; } }))) X.toast(n + ' 忠誠 ' + H(n).loy); }, { fs: 13, main: 1, off: fs.res.gold < g || !fs.cmd || hd.loy >= TK.loyCap(n), why: hd.loy >= TK.loyCap(n) ? '忠誠已滿' : !fs.cmd ? '命令不足' : '金不足' }); });
    y += 64; X.secHead(x0, y, W, '名物', '倉庫 ' + fs.items.length + ' 件'); y += 16;
    const rows = (hd.it || []).map(t => [t, 1]).concat(fs.items.map(t => [t, 0])), bot = f.y + f.h - 12;
    if (!rows.length) { G.txt('倉庫裡沒有名物', x0 + W / 2, y + 30, 12, C.dim, 'center'); return; }
    X.scrollBox(x0, y, W, bot - y, rows.length * 36, oy => { const r0 = X.reg(); rows.forEach(([t, held], i) => { const q = TK.itOf(t), yy = y + i * 36 - oy; if (yy + 36 < y || yy > bot) return; X.setReg(r0 && yy >= y - 1 && yy + 34 <= bot + 1);
      X.box(x0, yy + 2, W - 6, 32, held ? 'rgba(201,164,92,.22)' : 'rgba(255,250,236,.7)', C.line); chip(x0 + 8, yy + 10, 38, 16, q.r, RC[q.r], null, 9);
      G.txt(X.fit(t, 150, 12), x0 + 54, yy + 18, 12, C.ink, 'left', G.FONT_S, 900); G.txt(ST[q.st] + ' +' + q.v, x0 + 214, yy + 18, 12, RC[q.r], 'left', G.FONT, 900);
      if (q.d) G.txt(X.fit(q.d, W - 380, 12), x0 + 280, yy + 18, 12, C.sub);
      if (held) X.btn(x0 + W - 80, yy + 6, 68, 32, '取回', () => X.res(TK.takeItem(pf(), n, t)), { fs: 13 });
      else X.btn(x0 + W - 80, yy + 6, 68, 32, '賞賜', () => { if (X.res(TK.reward(pf(), n, t))) X.toast(n + ' 得到 ' + t); }, { fs: 13, main: 1, off: (hd.it || []).length >= D().IT.max || !fs.cmd, why: !fs.cmd ? '命令不足' : '最多持有 ' + D().IT.max + ' 件' }); }); X.setReg(r0); }); };

  /* ---------- 學習特性 ---------- */
  /* 修練所：左邊選武將、右邊選能力 */
  U.ext.shuren = function (p) { const x = S().X[p.id], fs = S().F[pf()], f = X.frame('修練所　Lv' + TK.shurenLv(x), Math.min(700, G.LW - 20), G.LH - 16), x0 = f.x + 14, top = f.y + 42, bot = f.y + f.h - 12, LW = Math.min(240, f.w * 0.38), SN = D().N.hero.shuren || { max: 10 }, RH = 56;
    const bz = n => { const h = H(n); return h.busy || h.arm || h.learn; };
    const L = TK.heroesOf(pf()).sort((a, b) => ((bz(a) ? 1 : 0) - (bz(b) ? 1 : 0)) || H(b).lv - H(a).lv); if (!p.n || !L.includes(p.n)) { p.n = L.find(n => !bz(n)) || L[0]; p.P = []; }
    /* 左：武將名單（頭像、名字、等級、修練次數） */
    X.scrollBox(x0, top, LW, bot - top, L.length * RH, oy => { const r0 = X.reg(), c = ctx(); L.forEach((n, i) => { const yy = top + i * RH - oy; if (yy + RH < top || yy > bot) return; X.setReg(r0 && yy >= top - 1 && yy + RH - 2 <= bot + 1); const h = H(n), b = bz(n), on = p.n === n;
      X.box(x0, yy + 1, LW - 6, RH - 4, on ? 'rgba(255,236,200,.95)' : i % 2 ? 'rgba(255,250,236,.55)' : 'rgba(255,250,236,.8)', on ? '#b8352a' : C.line);
      if (b) c.globalAlpha = 0.45; TK.PORT.draw(n, x0 + 6, yy + 6, RH - 14, RH - 14); c.globalAlpha = 1; c.strokeStyle = 'rgba(133,79,11,.55)'; c.lineWidth = 1; c.strokeRect(x0 + 6.5, yy + 6.5, RH - 15, RH - 15);
      const tx = x0 + RH; G.txt(X.fit(n, LW - RH - 60, 14), tx, yy + 19, 14, b ? C.dim : C.ink, 'left', G.FONT_S, 900); if (b) G.txt('已行動', x0 + LW - 14, yy + 19, 12, C.dim, 'right', G.FONT, 900);
      G.txt('Lv' + h.lv + '・修練 ' + (h.ts || 0) + '／' + TK.shurenMax(x), tx, yy + 38, 12, (h.ts || 0) >= TK.shurenMax(x) ? C.red : C.sub); tap(x0, yy + 1, LW - 6, RH - 4, () => { p.n = n; p.P = []; }, 'sh_' + n); }); X.setReg(r0); });
    const n = p.n; if (!n) return; const h = H(n), hs = TK.hs(n), rx = x0 + LW + 12, RW = f.x + f.w - 14 - rx, mx = TK.shurenPick(x), c = ctx(); let y = top;
    /* 右：大頭像＋名字＋次數 */
    const PS = 64; if (!K.nine('ui_portrait_frame', rx, y, PS + 8, PS + 8, 0.3)) X.box(rx, y, PS + 8, PS + 8, '#efe6d2', '#854f0b'); TK.PORT.draw(n, rx + 4, y + 4, PS, PS);
    G.txt(n, rx + PS + 20, y + 20, 18, C.ink, 'left', G.FONT_S, 900); G.txt('Lv' + h.lv, rx + PS + 20, y + 46, 13, C.gold, 'left', G.FONT, 900);
    G.txt('修練 ' + (h.ts || 0) + '／' + TK.shurenMax(x), rx + RW, y + 20, 13, (h.ts || 0) >= TK.shurenMax(x) ? C.red : C.sub, 'right', G.FONT, 900); G.txt('可指定 ' + mx + ' 項', rx + RW, y + 46, 12, C.sub, 'right'); y += PS + 16;
    /* 五項能力：點選要修練的（能力條） */
    const RS = 33, full = (h.ts || 0) >= TK.shurenMax(x); ST.forEach((t, i) => { const on = (p.P || []).includes(i), yy = y + i * RS; X.box(rx, yy, RW, RS - 4, on ? 'rgba(255,236,200,.95)' : 'rgba(255,250,236,.8)', on ? '#b8352a' : C.line);
      G.txt(t, rx + 12, yy + (RS - 4) / 2, 13, full ? C.dim : C.ink, 'left', G.FONT_S, 900); G.txt(String(hs[i]), rx + 64, yy + (RS - 4) / 2, 13, C.gold, 'left', G.FONT, 900);
      bar(rx + 100, yy + (RS - 4) / 2 - 5, RW - 140, 10, hs[i] / 100, on ? '#b8352a' : '#c9a45c'); if (on) G.txt('✓', rx + RW - 18, yy + (RS - 4) / 2, 14, '#b8352a', 'center', G.FONT, 900);
      if (!full) tap(rx, yy, RW, RS - 4, () => { const P = p.P = p.P || []; const j = P.indexOf(i); if (j >= 0) P.splice(j, 1); else { if (P.length >= mx) P.shift(); P.push(i); } }, 'shs_' + i); }); y += 5 * RS + 4;
    const by = bot - 38; G.txt(full ? '修練次數已用完' : '金 ' + TK.shurenCost(n, x) + '・' + TK.JOB.D + ' 日', rx, by - 12, 13, full ? C.red : C.ink, 'left', G.FONT, 900); G.txt('金 ' + Math.floor(fs.res.gold), rx + RW, by - 12, 12, C.sub, 'right');
    const ok = TK.shurenOk(pf(), p.id, n, p.P || []); X.btn(rx, by, RW, 36, '修練', () => { if (X.res(TK.shuren(pf(), p.id, n, p.P || []))) { p.P = []; if (TK.CL && TK.CL.jobGo) TK.CL.jobGo(n, p); } }, { main: 1, fs: 14, off: ok !== true, why: ok }); };
  /* 等級特性：3 選 1；滿了要選一個換掉（特殊不能換）或放棄 */
  U.ext.troff = function (p) { const Q = S().tro || [], o = Q[0]; if (!o) { U.V.pnl = null; return; } const n = o.n, hd = H(n);
    if (!hd) { Q.shift(); return; } const full = hd.tr.length >= D().TR.max, f = X.frame(n + '　Lv' + o.lv + '　領悟特性', Math.min(560, G.LW - 24), Math.min(G.LH - 16, full && p.step === 2 ? 300 + hd.tr.length * 40 - 120 + 40 : 330)), x0 = f.x + 18, W = f.w - 36; let y = f.y + 46;
    const card = (t, yy, on, cb, hh) => { const q = TK.trOf(t); if (!q) return; X.box(x0, yy, W, hh, on ? 'rgba(255,236,200,.95)' : 'rgba(255,250,236,.8)', on ? '#b8352a' : q.c === '特殊' ? '#b8862a' : C.line);
      const ic = TK.KIT.icon(TIC[q.c], x0 + 16, yy + 16, 22); if (!ic) chip(x0 + 4, yy + 8, 34, 16, q.c, CATC[q.c] || '#5a4a3a', null, 9);
      G.txt(t, x0 + 34, yy + 16, 14, q.c === '特殊' ? '#854f0b' : C.ink, 'left', G.FONT_S, 900); G.txt(q.c, x0 + W - 8, yy + 16, 12, CATC[q.c] || C.sub, 'right', G.FONT, 900);
      X.para(q.d || '', x0 + 34, yy + 34, W - 44, 12, C.sub, 14); tap(x0, yy, W, hh, cb, 'tro_' + t); };
    if (!full || p.step !== 2) { G.txt(full ? '特性已滿（' + D().TR.max + '），選了之後要換掉一個' : '選一個特性', x0, y, 12, C.sub); y += 12;
      o.L.forEach(t => { card(t, y, p.pick === t, () => { p.pick = t; }, 62); y += 68; });
      const bw = (W - 10) / 2, by = f.y + f.h - 46; X.btn(x0, by, bw, 34, '放棄', () => { TK.trTake(n, null); p.pick = null; }, { fs: 13 });
      X.btn(x0 + bw + 10, by, bw, 34, full ? '下一步' : '領悟', () => { if (!full) { if (X.res(TK.trTake(n, p.pick))) { X.toast(n + ' 領悟「' + p.pick + '」'); p.pick = null; } } else p.rp = null; p.step = full ? 2 : 0; }, { main: 1, fs: 13, off: !p.pick, why: '先選一個特性' }); return; }
    G.txt('要換掉哪一個？（特殊特性不能換）', x0, y, 12, C.sub); y += 12;
    hd.tr.forEach(t => { const q = TK.trOf(t); if (!q) return; if (q.c === '特殊') { X.box(x0, y, W, 34, 'rgba(60,44,30,.12)', C.line); G.txt(t + '（特殊）', x0 + 12, y + 17, 13, C.dim, 'left', G.FONT_S, 900); y += 40; return; }
      X.box(x0, y, W, 34, p.rp === t ? 'rgba(255,236,200,.95)' : 'rgba(255,250,236,.8)', p.rp === t ? '#b8352a' : C.line); G.txt(t, x0 + 12, y + 17, 13, C.ink, 'left', G.FONT_S, 900); G.txt(X.fit(q.d || '', W - 150, 11), x0 + W - 8, y + 17, 11, C.sub, 'right'); tap(x0, y, W, 34, () => { p.rp = t; }, 'trp_' + t); y += 40; });
    G.txt('換成「' + p.pick + '」', x0, y + 4, 13, '#854f0b', 'left', G.FONT_S, 900);
    const bw = (W - 10) / 2, by = f.y + f.h - 46; X.btn(x0, by, bw, 34, '返回', () => { p.step = 0; p.rp = null; }, { fs: 13 });
    X.btn(x0 + bw + 10, by, bw, 34, '替換', () => { if (X.res(TK.trTake(n, p.pick, p.rp))) { X.toast(n + ' 領悟「' + p.pick + '」'); p.pick = null; p.rp = null; p.step = 0; } }, { main: 1, fs: 13, off: !p.rp, why: '先選要換掉的特性' }); };
  U.ext.learn = function (p) { const n = p.n, hd = H(n), fs = S().F[pf()], f = X.frame('學習　' + n, Math.min(640, G.LW - 30), G.LH - 20), x0 = f.x + 18, W = f.w - 36; let y = f.y + 42;
    const ok = TK.canLearnAt(n), full = hd.tr.length >= D().TR.max, cost = TK.learnCost(n), turns = TK.learnT(n);
    G.txt('金 ' + cost + '・' + turns * 10 + ' 日', x0, y + 4, 12, C.ink, 'left', G.FONT, 900); G.txt('金 ' + Math.floor(fs.res.gold), x0 + W, y + 4, 12, C.sub, 'right');
    if (!ok) G.txt('所在的城沒有研究所或校場', x0 + 150, y + 4, 12, C.red, 'left', G.FONT, 900);
    y += 18; /* 目前特性（滿了可以遺忘一般特性） */
    hd.tr.forEach((t, i) => { const q = TK.trOf(t), bx = x0 + i * ((W - 16) / 3 + 8), bw = (W - 16) / 3; X.box(bx, y, bw, 26, 'rgba(255,250,236,.75)', q.c === '特殊' ? '#b8862a' : C.line);
      const ic = TK.KIT.icon(TIC[q.c], bx + 15, y + 13, 20); if (!ic) chip(bx + 5, y + 5, 34, 16, q.c, CATC[q.c] || '#5a4a3a', null, 9); G.txt(X.fit(t, bw - (ic ? 82 : 100), 12), bx + (ic ? 30 : 44), y + 13.5, 12, C.ink, 'left', G.FONT_S, 900);
      if (q.c !== '特殊') X.btn(bx + bw - 50, y + 3, 46, 28, '遺忘', () => X.res(TK.forget(pf(), n, t)), { fs: 12 }); });
    y += 34; const L = D().TR.gen.filter(q => !hd.tr.includes(q.n)).sort((a, b) => (TK.learnOk(n, b.n) === true) - (TK.learnOk(n, a.n) === true)), bot = f.y + f.h - 12;   /* 學得會的排前面 */
    X.scrollBox(x0, y, W, bot - y, L.length * 34, oy => { const r0 = X.reg(); L.forEach((q, i) => { const yy = y + i * 34 - oy; if (yy + 34 < y || yy > bot) return; X.setReg(r0 && yy >= y - 1 && yy + 32 <= bot + 1);
      const why = TK.learnOk(n, q.n); X.box(x0, yy + 2, W - 6, 30, i % 2 ? 'rgba(255,250,236,.55)' : 'rgba(255,250,236,.8)', C.line);
      if (!TK.KIT.icon(TIC[q.c], x0 + 26, yy + 17, 22)) chip(x0 + 8, yy + 9, 36, 16, q.c, CATC[q.c], null, 9); G.txt(q.n, x0 + 52, yy + 17, 12, why === true ? C.ink : C.dim, 'left', G.FONT_S, 900); G.txt(X.fit(q.d, W - 270, 12), x0 + 104, yy + 17, 12, why === true ? C.sub : C.dim); if (why !== true) G.txt(why, x0 + W - 88, yy + 17, 12, C.red, 'right', G.FONT, 900);
      X.btn(x0 + W - 80, yy + 5, 68, 32, '學習', () => { if (X.res(TK.learn(pf(), n, q.n))) { X.toast(n + ' 開始學習「' + q.n + '」'); U.V.pnl = p.back; } }, { fs: 13, main: 1, off: why !== true || !ok || full || fs.res.gold < cost || !fs.cmd || hd.busy || hd.arm,
        why: why !== true ? why : !ok ? '所在的城沒有研究所或校場' : full ? '特性已滿，先遺忘一個' : hd.busy || hd.arm ? '正在忙' : !fs.cmd ? '命令不足' : '金不足' }); }); X.setReg(r0); }); };

  /* ---------- 訪才：選使者 ---------- */
  /* r3.825：調任——選目的地（我方據點，近的在前）；不帶兵；城主調走會讓原城空缺 */
  U.ext.hmove = function (p) { if (!p.n || !H(p.n)) { U.V.pnl = p.back || null; return; } const n = p.n, hd = H(n), f = X.frame('調任　' + n, Math.min(560, G.LW - 40), G.LH - 30), x0 = f.x + 18, W = f.w - 36, y = f.y + 40, bot = f.y + f.h - 12, s = S();
    const L = TK.sitesOf(pf()).filter(id => id !== hd.at).map(id => ({ id, t: TK.moveEta(hd.at, id) })).filter(q => q.t > 0).sort((a, b) => a.t - b.t || (s.X[b.id].city ? 1 : 0) - (s.X[a.id].city ? 1 : 0));
    const lordOf = Object.keys(s.X).find(id => s.X[id].lord === n), here = Object.keys(s.H).filter(q => s.H[q].f === pf() && s.H[q].at === hd.at && !s.H[q].cap).length;
    G.txt(X.fit('現在　' + siteName(hd.at) + (lordOf ? '（城主，調走後城主空缺）' : '') + '　原地武將 ' + here + ' → ' + (here - 1) + ' 名', W, 12), x0, y + 6, 12, lordOf ? C.red : C.ink, 'left', G.FONT_S, 900);
    X.scrollBox(x0, y + 18, W, bot - y - 18, L.length * 40, oy => { const r0 = X.reg(); L.forEach((q, i) => { const yy = y + 18 + i * 40 - oy; if (yy + 40 < y + 18 || yy > bot) return; X.setReg(r0 && yy >= y + 16 && yy + 38 <= bot + 1);
      const x = s.X[q.id], gc = Object.keys(s.H).filter(e => s.H[e].f === pf() && s.H[e].at === q.id && !s.H[e].cap).length; X.box(x0, yy + 2, W - 6, 36, i % 2 ? 'rgba(255,250,236,.55)' : 'rgba(255,250,236,.8)', C.line);
      G.txt(X.fit(siteName(q.id) + (x.city ? '（城）' : ''), W - 300, 13), x0 + 10, yy + 20, 13, C.ink, 'left', G.FONT_S, 900); G.txt('武將 ' + gc + ' 名', x0 + W - 250, yy + 20, 12, C.sub);
      G.txt(q.t + ' 日後到任', x0 + W - 170, yy + 20, 12, C.ink, 'left', G.FONT, 800);
      X.btn(x0 + W - 80, yy + 8, 68, 30, '調任', () => { const r = TK.moveHero(pf(), n, q.id); if (r === true) { X.toast(n + ' 前往 ' + siteName(q.id) + '，' + TK.mdTxt(TK.day() + q.t) + ' 到任'); U.V.pnl = p.back; } else X.toast(r); }, { fs: 12, main: 1, off: !S().F[pf()].cmd, why: '命令不足' }); }); X.setReg(r0); }); };
  U.ext.visit = function (p) { const n = p.n, f = X.frame('訪才　' + n, Math.min(560, G.LW - 40), G.LH - 30), x0 = f.x + 18, W = f.w - 36, y = f.y + 40, bot = f.y + f.h - 12;
    const L = TK.heroesOf(pf()).filter(q => !H(q).arm).sort((a, b) => (H(a).busy - H(b).busy) || TK.visitRate(pf(), b, n) - TK.visitRate(pf(), a, n));
    G.txt('派誰去？', x0, y + 6, 12, C.ink, 'left', G.FONT_S, 900);
    X.scrollBox(x0, y + 18, W, bot - y - 18, L.length * 40, oy => { const r0 = X.reg(); L.forEach((e, i) => { const yy = y + 18 + i * 40 - oy; if (yy + 40 < y + 18 || yy > bot) return; X.setReg(r0 && yy >= y + 16 && yy + 38 <= bot + 1);
      const busy = H(e).busy, rt = Math.round(TK.visitRate(pf(), e, n) * 100); X.box(x0, yy + 2, W - 6, 36, i % 2 ? 'rgba(255,250,236,.55)' : 'rgba(255,250,236,.8)', C.line);
      TK.PORT.draw(e, x0 + 6, yy + 6, 28, 28); G.txt(e, x0 + 42, yy + 20, 12, busy ? C.dim : C.ink, 'left', G.FONT_S, 900); G.txt('魅力 ' + TK.hs(e)[4], x0 + 170, yy + 20, 12, C.sub);
      G.txt(busy ? '正在忙' : '成功率 ' + rt + '%', x0 + 250, yy + 20, 12, busy ? C.dim : rt >= 60 ? C.ok : rt >= 35 ? C.gold : C.red, 'left', G.FONT, 900);
      X.btn(x0 + W - 80, yy + 8, 68, 32, '派遣', () => { if (TK.TRIP) { if (H(n).tried === S().t) { X.toast('剛拜訪過'); return; } const kn9 = (H(n).kn || {})[pf()], r9 = TK.TRIP.send('visit', e, (kn9 && kn9.at) || H(n).at, { t: n }); if (typeof r9 === 'object') { X.toast(e + ' 前往' + siteName(r9.to) + '，' + TK.mdTxt(r9.dd) + ' 到'); U.V.pnl = p.back; } else X.toast(r9); return; } const r = TK.visit(pf(), e, n); if (r === true) { X.toast(n + ' 加入我方'); U.V.pnl = Object.assign(p.back, { tab: 'mine', sel: n }); } else if (r === false) { X.toast(n + ' 婉拒了'); U.V.pnl = p.back; } else X.toast(r); }, { fs: 13, main: 1, off: busy, why: '正在忙' }); }); X.setReg(r0); }); };
})();
