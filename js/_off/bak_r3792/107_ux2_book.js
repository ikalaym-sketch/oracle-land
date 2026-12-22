/* ==========================================================================
 * 神諭之地 重製版 — 107_ux2.js
 * Version : r3.797.0  (2026-12-18)　章節選單分本篇／外傳／終章頁籤、多欄（後面的章節選得到）
 * 舊版    : r3.796.0  (2026-12-18)　任務追蹤章名依當下任務決定；外傳結束後清掉殘留任務
 * 舊版    : r3.748.0  (2026-12-14)　任務頁頁籤合併成「進行中｜可接｜已完成」（主線／支線／委託用清單色標區分）；本章沒有任務時自動看全部章節
 * 舊版    : r3.743.0  (2026-12-14)　道場／劍豪：人物身高以主角為基準統一、對話去章節字眼、敵方劍豪登錄圖鑑、劍豪圖鑑補故事與原型、任務頁列出道場任務／稽古掛札／劍豪傳聞、玄武館加入據點
 * 舊版    : r3.667.0  (2026-12-11)　任務頁重排：頂列類型（全部／主線／支線／委託／可接／已完成）、章節選單（預設本章、可選各章與全部、標未完成數）、指引設定收進選單；左清單（追蹤置頂、類型色標、目標＋進度條、地點）＋前面章節未完成可展開；右詳情（說明、步驟、地點、獎勵、追蹤鍵；主線目標是支線時可跳過去）。左欄「武器」改「技能」、可上下滑動、系統上方加「圖鑑」（妖怪・人物）
 * 舊版    : r3.564.0  (2026-12-09)　打怪節奏①：野外清空 6 秒再生、一波 ×1.35、剩 2 隻就補；野外 NPC 保護區
 * 變更    : r3.65.0 新增。試玩回饋第二批：
 *           1. 出怪分散：地圖自動出怪（含探索區波次）改成「分段」放置——地圖橫向切成 n 段，每段 1 隻，
 *              互相至少 140px（找不到就放寬到 100、60），有遮罩的地圖只選寬敞點（不會再被拉到同一塊空地）。
 *              出場時間依序錯開。事件、任務波次的出怪沿用原本的環狀位置。
 *           2. 任務頁分頁：本章（預設）／主線／支線・委託／已完成，各標數量；已完成獨立一頁。
 *           ・效能：出怪只在一批生成時計算；分頁數量只在任務頁開著時算。
 * 存檔    : rpg.qtab（任務頁目前分頁）。
 * 依賴    : 02_scene（autoSpawn、walkable）、25_walk（room／遮罩）、03_actors（spawnOni）、53_quest（任務頁、Q.L、isDone）、52_hub（HUB.cur）。
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC, M = G.MENU, Q = G.QST;
  /* ---------- 1. 出怪分散（開機後包在最外層，所有 autoSpawn／spawnOni 包裝都已就緒） ---------- */
  const SP = G.SPREAD = { on: false, seg: null, k: 0, pts: [] };
  function pick(x0, y0) { const d = SC.def, H = G.H, segs = SP.seg, n = segs.length, k = segs[SP.k++ % n], sw = (d.w - 240) / n, live = G.E.filter(e => e.st !== 'dead').map(e => [e.x, e.y]).concat(SP.pts);
    for (const gap of [140, 100, 60]) for (let t = 0; t < 40; t++) {
      const x = 120 + sw * (k + Math.random()), y = SC.y0 + Math.random() * (SC.y1 - SC.y0);
      if (!SC.walkable(x, y) || Math.hypot(x - H.x, y - H.y) < 260) continue; if (d.mask && SC.room && SC.room(x, y) < 3) continue;
      if (G.fieldNpcs && G.fieldNpcs().some(q => Math.hypot(q.x - x, (q.y - y) * 1.3) < 450)) continue;   /* r3.564：離野外 NPC 至少 450 */
      if (live.some(p => Math.hypot(p[0] - x, (p[1] - y) * 1.4) < gap)) continue; return [x, y]; }
    const q = G.fieldNpcs && G.fieldNpcs().find(n => Math.hypot(n.x - x0, (n.y - y0) * 1.3) < 450);   /* r3.564：找不到好位置時，原位置太靠近野外 NPC 就推到 460 外 */
    if (q) { const dx = x0 - q.x, dy = (y0 - q.y) * 1.3, dd = Math.hypot(dx, dy) || 1; for (const R of [460, 560, 700]) for (const sg of [1, -1]) { const nx = q.x + sg * dx / dd * R, ny = q.y + sg * dy / dd * R / 1.3; if (SC.walkable(nx, ny)) return [nx, ny]; } }
    return [x0, y0]; }
  function install() {
    const as0 = SC.autoSpawn; SC.autoSpawn = function () { const d = this.def; if (!d || d.safe || !d.spawn) return as0.apply(this, arguments);
      const n = Math.max(2, d.spawn[1] || 6), seg = []; for (let i = 0; i < n; i++) seg.push(i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [seg[i], seg[j]] = [seg[j], seg[i]]; }
      SP.on = true; SP.seg = seg; SP.k = 0; SP.pts = []; try { return as0.apply(this, arguments); } finally { SP.on = false; SP.pts = []; } };
    const so0 = G.spawnOni; G.spawnOni = function (x, y, delay) { if (SP.on && SC.def) { const p = pick(x, y); x = p[0]; y = p[1]; SP.pts.push(p); arguments[0] = x; arguments[1] = y; arguments[2] = 20 + (SP.k - 1) * 28; }
      return so0.apply(this, arguments); }; }
  const bt0 = G.ASSET.boot.bind(G.ASSET); G.ASSET.boot = () => bt0().then(r => { try { install(); } catch (e) { console.warn('spread', e); } return r; });
  /* ---------- 2. 任務頁分頁 ---------- */
  if (!M || !M.PAGE || !M.PAGE['任務'] || !Q) return;
  /* r3.667.0：任務頁重排——頂列＝類型（全部／主線／支線／委託／可接／已完成＋神諭之地記）；頁內左上＝章節選單（預設本章、可選各章與全部章節，有未完成的標數量）、右上＝指引設定；
   *   左＝清單（追蹤中置頂 → 主線 → 支線 → 委託；類型色標、名稱最大、目標＋進度條、地點靠右）；本章檢視最下方「前面章節還有 N 件未完成」可展開；
   *   右＝詳情（類型與章節、說明、步驟清單、地點、獎勵、追蹤鍵）。主線目標是支線時寫「主線目標：先完成支線」並可點過去。
   * 存檔：rpg.qtab（類型）、rpg.qch（章節：null＝本章、'all'＝全部、數字）、rpg.qsel（選中任務）、rpg.qold（前章展開）。 */
  const started = q => !!((G.SAVE.data.qs || {})[q.id]), done = q => Q.isDone(q.id), cur = () => (G.HUB && G.HUB.cur ? G.HUB.cur() : 1);
  const kind = q => q.main ? 'main' : q.boss ? 'boss' : 'side', KN = { main: '主線', side: '支線', boss: '委託' }, KC = { main: ['#9a6a1c', '#fff4dc'], side: ['#4f7a3a', '#f2fbe8'], boss: ['#3d6688', '#eaf4ff'] };
  const TABS0 = [['all', '進行中', q => !done(q)], ['open', '可接', q => false], ['done', '已完成', q => done(q)]];   /* r3.748.0：主線／支線／委託不再分頁籤，清單裡用色標區分 */
  let TABS = TABS0; const tabsNow = () => (TABS = G.BOOK && G.BOOK.has() ? TABS0.concat([['book', '神諭之地記', q => false]]) : TABS0);
  const P = { ink: '#2a1d10', sub: '#5a4632', faint: '#8a7660', line: 'rgba(90,64,36,.22)', sel: 'rgba(156,106,44,.16)', selL: '#9c6a2c', bar: 'rgba(90,64,36,.18)', barF: '#b5782c', red: '#a8321e' };
  /* r3.797.0：章節選單分「本篇／外傳／終章」頁籤（章節太多，後面的選不到）；沒有進行中任務的章節變淡 */
  const chGrp = (chs, nOpen) => { const nm = c => (G.HUB && G.HUB.chName ? G.HUB.chName(c) : '') || '', kind = c => /^外傳/.test(nm(c)) ? 1 : /^終章/.test(nm(c)) || c >= 16 ? 2 : 0;
    const GS = ['本篇', '外傳', '終章'].map((name, k) => { const idx = chs.map((c, i) => kind(c) === k ? i : -1).filter(i => i >= 0), n = idx.reduce((s, i) => s + nOpen(chs[i]), 0); return { name, idx, badge: n ? n + ' 件' : '' }; }).filter(g => g.idx.length);
    return { groups: GS, extra: chs.length, dim: i => i < chs.length && !nOpen(chs[i]) }; };
  const chOf = q => q.ch || 0, chLab = c => c === 'all' ? '全部章節' : c ? (G.HUB && G.HUB.chName ? G.HUB.chName(c) : '第' + c + '章') : '其他';
  const nmMap = id => (G.D.scenes[id] || {}).name || '';
  const stepTx = (q, s) => { const st = q.steps[s.s]; if (!st) return ''; return Q.stepText ? Q.stepText(q, st, s) : (st.text || q.title); };
  const prog = (q, s) => { const st = q.steps[s.s]; if (!st) return null; if (st.t === 'kill') return [s.k || 0, st.n || 3]; if (st.t === 'gather') return [s.k || 0, (st.spots || []).length]; return null; };
  const isMainSide = q => q.id === 'story_main' && /^【支線】/.test(stepTx(q, Q.state(q.id) || { s: 0 }));
  function order(L, tr) { const r = q => (q.id === tr ? 0 : 1) * 10 + (q.main ? 0 : q.boss ? 2 : 1); return L.slice().sort((a, b) => r(a) - r(b) || chOf(b) - chOf(a) || 0); }
  function wrapT(t, maxW, sz, wt) { const c = G.ctx; c.font = `${wt || 700} ${sz * G.FS()}px ${G.FONT_S}`; return G.wrap(String(t || ''), maxW); }
  function bar(x, y, w, a, b) { const c = G.ctx, h = 5 * G.FS(); c.fillStyle = P.bar; G.rr(x, y, w, h, h / 2); c.fill(); c.fillStyle = P.barF; G.rr(x, y, Math.max(h, w * Math.min(1, a / Math.max(1, b))), h, h / 2); c.fill(); }
  function badge(k, x, y, sz) { const c = G.ctx, t = KN[k], fs = G.FS(); c.font = `900 ${sz * fs}px ${G.FONT_S}`; const w = c.measureText(t).width + 12 * fs, h = (sz + 8) * fs; c.fillStyle = KC[k][0]; G.rr(x, y - h / 2, w, h, 4); c.fill(); G.txt(t, x + w / 2, y + 1, sz, KC[k][1], 'center', G.FONT_S, 900); return w; }
  const pg0 = M.PAGE['任務'];
  M.PAGE['任務'] = function (x, y, w, h) { tabsNow(); const d = G.RPG.d(), tab = TABS.find(t => t[0] === d.qtab) || TABS[0], U = M.ui, c = G.ctx, fs = G.FS(), UV = G.UIV2, raw = UV ? UV.rawRun : f => f();
    if (UV && UV.card) UV.card(x, y, w, h); else U.box(x, y, w, h);
    const all = Q.L.filter(started), C0 = cur(), tr = d.track && d.track !== 'off' ? d.track : (Q.pinned && Q.pinned() ? Q.pinned().id : null);
    const top = y + 10, RW = 34 * Math.min(1.15, fs);
    /* 章節選單＋指引設定 */
    const chs = [...new Set(all.map(chOf).concat([C0]))].filter(k => k).sort((a, b) => a - b);
    /* r3.748.0：預設看本章；本章沒有這一類任務、其他章有 → 直接看全部章節（不再只剩「前面章節還有 N 件」） */
    const autoAll = !d.qch && tab[0] !== 'open' && tab[0] !== 'book' && !all.some(q => tab[2](q) && (chOf(q) === C0 || !chOf(q))) && all.some(q => tab[2](q));
    const selCh = d.qch === 'all' || autoAll ? 'all' : (d.qch && chs.includes(d.qch) ? d.qch : C0);
    const nOpenCh = k => all.filter(q => chOf(q) === k && !done(q)).length, chItems = chs.map(k => chLab(k) + (nOpenCh(k) ? '・' + nOpenCh(k) + ' 件' : '')).concat(['全部章節']);
    const noCh = tab[0] === 'open' || tab[0] === 'book';
    if (UV && UV.dropdown && !noCh) UV.dropdown('qch', x + 12, top, Math.min(300 * fs, w * 0.42), RW - 4, '章節', chItems, selCh === 'all' ? chs.length : chs.indexOf(selCh), j => { d.qch = j >= chs.length ? 'all' : (chs[j] === C0 ? null : chs[j]); d.qsel = null; M.scroll.qst = 0; G.SAVE.markDirty(); }, chGrp(chs, nOpenCh));
    if (UV && UV.dropdown) { const gi = d.track === 'off' ? 1 : 0; UV.dropdown('qgd', x + w - 12 - 170 * fs, top, 170 * fs, RW - 4, '指引', ['自動追蹤', '關閉指引'], gi, j => { d.track = j ? 'off' : null; G.SAVE.markDirty(); }); }
    const by = top + RW + 6;
    if (tab[0] === 'open' && G.HEART) { G.HEART.openPage(x, by, w, y + h - by - 6); return; }
    if (tab[0] === 'book' && G.BOOK) { G.BOOK.page(x, by, w, y + h - by - 6); return; }
    /* 清單資料 */
    const inCh = q => selCh === 'all' || chOf(q) === selCh || !chOf(q), L = order(all.filter(q => tab[2](q) && inCh(q)), tr);   /* r3.743.0：不屬於章節的任務（道場等）每一章都看得到 */
    const XT = tab[0] === 'all' ? [].concat(...(Q.extra || []).map(f => { try { return f() || []; } catch (x) { return []; } })) : [];   /* 道場稽古掛札、劍豪傳聞 */
    const older = selCh === C0 && tab[0] !== 'done' ? order(all.filter(q => tab[2](q) && chOf(q) && chOf(q) < C0), tr) : [];
    let sel = Q.by[d.qsel] && started(Q.by[d.qsel]) ? Q.by[d.qsel] : null; if (!sel || !(L.includes(sel) || older.includes(sel))) sel = L[0] || null;
    const lw = Math.floor(w * 0.46), lx = x + 8, lh = y + h - by - 8, dx = x + lw + 18, dw = w - lw - 26;
    raw(() => { c.fillStyle = P.line; c.fillRect(x + lw + 9, by + 4, 1, lh - 8); });
    /* 左：清單 */
    const IH = 58 * Math.min(1.2, fs), GH = 30 * fs, rows = L.length + XT.length + (older.length ? 1 + (d.qold ? older.length : 0) : 0);
    const totalH = rows * IH + (older.length ? GH - IH : 0) + 10, off = U.scrollArea('qst', lx, by, lw, lh, totalH); U.clip(lx, by, lw, lh); let yy = by + 4 + off;
    const vis = (a, b) => b > by && a < by + lh;
    raw(() => {
      if (!L.length && !older.length && !XT.length) G.txt(tab[0] === 'done' ? '還沒有完成的任務。' : '這裡目前沒有任務。換個章節看看。', lx + lw / 2, by + 40, 12, P.sub, 'center', G.FONT_S, 700);
      const item = (q, tag) => { const s = Q.state(q.id) || { s: 0 }, dn = done(q), k = kind(q), y0 = yy, on = q === sel, isTr = q.id === tr;
        if (vis(y0, y0 + IH)) { if (on) { c.fillStyle = P.sel; G.rr(lx, y0, lw - 6, IH - 4, 6); c.fill(); c.fillStyle = P.selL; c.fillRect(lx, y0 + 6, 3, IH - 16); }
          let bx = lx + 12; if (isTr) { G.txt('★', bx, y0 + IH * 0.3, 13, P.red, 'left', G.FONT_S, 900); bx += 16 * fs; }
          bx += badge(k, bx, y0 + IH * 0.3, 10) + 8 * fs; const ttl = q.title + (tag ? '' : '');
          G.txt(ttl, bx, y0 + IH * 0.3, 14, dn ? P.faint : P.ink, 'left', G.FONT_S, 900);
          if (tag) G.txt(tag, lx + lw - 14, y0 + IH * 0.3, 10, P.faint, 'right', G.FONT_S, 800);
          const pr = dn ? null : prog(q, s), loc = dn ? '' : nmMap((q.steps[s.s] || {}).map), ms = isMainSide(q);
          let obj = dn ? '已完成' : ms ? '主線目標：先完成支線' : stepTx(q, s).replace(/　\d+／\d+$/, '');
          const ow = lw - 40 - (pr ? 70 * fs : 0) - (loc ? 90 * fs : 0); c.font = `700 ${11 * fs}px ${G.FONT_S}`; while (obj.length > 2 && c.measureText(obj).width > ow) obj = obj.slice(0, -2) + '…';
          G.txt(obj, lx + 14, y0 + IH * 0.68, 11, dn ? P.faint : P.sub, 'left', G.FONT_S, 700);
          if (pr) { const pw = 44 * fs, px = lx + 14 + c.measureText(obj).width + 10; bar(px, y0 + IH * 0.68 - 2.5 * fs, pw, pr[0], pr[1]); G.txt(pr[0] + '／' + pr[1], px + pw + 6, y0 + IH * 0.68, 10, P.sub, 'left', G.FONT_S, 800); }
          if (loc) G.txt(loc, lx + lw - 14, y0 + IH * 0.68, 10, P.faint, 'right', G.FONT_S, 700);
          if (vis(y0 + IH * 0.3, y0 + IH * 0.7)) U.hit(lx, Math.max(by, y0), lw - 6, Math.min(IH - 4, by + lh - Math.max(by, y0)), () => { d.qsel = q.id; G.SAVE.markDirty(); }); }
        yy += IH; };
      for (const q of L) item(q, selCh === 'all' ? chLab(chOf(q)).split('　')[0] : '');
      for (const e of XT) { const y0 = yy; if (vis(y0, y0 + IH)) { let bx = lx + 12; bx += badge('boss', bx, y0 + IH * 0.3, 10) + 8 * fs; G.txt(e.title, bx, y0 + IH * 0.3, 14, P.ink, 'left', G.FONT_S, 900); G.txt(e.kind, lx + lw - 14, y0 + IH * 0.3, 10, P.faint, 'right', G.FONT_S, 800);
          const loc = nmMap(e.map); let obj = e.text; const ow = lw - 40 - (loc ? 90 * fs : 0); c.font = `700 ${11 * fs}px ${G.FONT_S}`; while (obj.length > 2 && c.measureText(obj).width > ow) obj = obj.slice(0, -2) + '…';
          G.txt(obj, lx + 14, y0 + IH * 0.68, 11, P.sub, 'left', G.FONT_S, 700); if (loc) G.txt(loc, lx + lw - 14, y0 + IH * 0.68, 10, P.faint, 'right', G.FONT_S, 700); } yy += IH; }
      if (older.length) { const y0 = yy; if (vis(y0, y0 + GH)) { c.fillStyle = 'rgba(168,50,30,.08)'; G.rr(lx, y0 + 2, lw - 6, GH - 6, 6); c.fill();
          const chs2 = [...new Set(older.map(chOf))].map(k => chLab(k).split('　')[0]).join('、');
          G.txt((d.qold ? '▾ ' : '▸ ') + '前面章節還有 ' + older.length + ' 件未完成（' + chs2 + '）', lx + 12, y0 + GH / 2, 12, P.red, 'left', G.FONT_S, 900);
          U.hit(lx, Math.max(by, y0), lw - 6, GH, () => { d.qold = !d.qold; G.SAVE.markDirty(); }); }
        yy += GH; if (d.qold) for (const q of older) item(q, chLab(chOf(q)).split('　')[0]); }
    });
    c.restore();
    /* 右：詳情 */
    if (!sel) return; const s = Q.state(sel.id) || { s: 0 }, dn = done(sel), k = kind(sel), isTr = sel.id === tr;
    const btnH = 34 * Math.min(1.15, fs), dh = lh - btnH - 12, dtot = (M.cardTot && M.cardTot.qdet) || dh, doff = U.scrollArea('qdet', dx, by, dw, dh, dtot); U.clip(dx, by, dw, dh); let ty = by + 8 + doff;
    raw(() => { const L2 = (t, sz, col, wt, ind) => { for (const ln of wrapT(t, dw - 16 - (ind || 0), sz, wt)) { G.txt(ln, dx + 8 + (ind || 0), ty + sz * fs * 0.6, sz, col, 'left', G.FONT_S, wt || 700); ty += sz * fs * 1.55; } };
      let bx = dx + 8; bx += badge(k, bx, ty + 8 * fs, 11) + 8 * fs; G.txt(chLab(chOf(sel)), bx, ty + 8 * fs, 11, P.sub, 'left', G.FONT_S, 800); if (isTr) G.txt('★ 追蹤中', dx + dw - 8, ty + 8 * fs, 11, P.red, 'right', G.FONT_S, 900); ty += 24 * fs;
      L2(sel.title, 18, P.ink, 900); ty += 4;
      if (sel.desc) { L2(sel.desc, 12, P.sub, 700); ty += 6; }
      c.fillStyle = P.line; c.fillRect(dx + 8, ty, dw - 16, 1); ty += 10; G.txt('目標', dx + 8, ty + 6 * fs, 12, P.faint, 'left', G.FONT_S, 900); ty += 20 * fs;
      const last = dn ? sel.steps.length - 1 : s.s;
      for (let i = 0; i <= Math.min(last, sel.steps.length - 1); i++) { const curS = !dn && i === s.s, ss = curS ? s : { s: i, k: (sel.steps[i] || {}).n };
        const t0 = sel.id === 'story_main' ? stepTx(sel, s).replace(/^【支線】/, '先完成支線：') : (Q.stepText ? Q.stepText(sel, sel.steps[i], curS ? s : { s: i, k: 1e9 }) : sel.steps[i].text || '').replace(/　\d+／\d+$/, curS ? '$&' : '');
        G.txt(curS ? '▶' : '✓', dx + 10, ty + 7 * fs, 12, curS ? P.red : P.faint, 'left', G.FONT_S, 900);
        const lines = wrapT(t0, dw - 40, 13, curS ? 900 : 700); for (const ln of lines) { G.txt(ln, dx + 28, ty + 7 * fs, 13, curS ? P.ink : P.faint, 'left', G.FONT_S, curS ? 900 : 700); ty += 20 * fs; }
        const pr = curS ? prog(sel, s) : null; if (pr) { bar(dx + 28, ty, Math.min(220 * fs, dw - 60), pr[0], pr[1]); ty += 14 * fs; }
        const loc = nmMap((sel.steps[i] || {}).map); if (curS && loc) { G.txt('地點：' + loc, dx + 28, ty + 6 * fs, 11, P.sub, 'left', G.FONT_S, 700); ty += 18 * fs; }
        if (sel.id === 'story_main') break; }
      if (!dn && !(sel.id === 'story_main')) { const R = sel.reward || {}, rw = []; if (R.gold || R.exp || R.item) rw.push('經驗', '錢'); if (R.item) rw.push(sel.main ? '裝備（稀品以上）' : '裝備（精品以上）'); if (R.title) rw.push('稱號');
        if (rw.length) { ty += 4; G.txt('獎勵', dx + 8, ty + 7 * fs, 12, P.faint, 'left', G.FONT_S, 900); G.txt(rw.join('、'), dx + 8 + 40 * fs, ty + 7 * fs, 12, P.ink, 'left', G.FONT_S, 800); ty += 22 * fs; } }
      M.cardTot = M.cardTot || {}; M.cardTot.qdet = ty - (by + 8 + doff) + 16; });
    c.restore();
    /* 詳情下方：追蹤鍵（主線劇情那筆、已完成不顯示） */
    const yb = by + lh - btnH;
    if (isMainSide(sel)) { const sq = all.find(q => !q.main && !done(q) && stepTx(sel, Q.state(sel.id) || { s: 0 }).indexOf(stepTx(q, Q.state(q.id) || { s: 0 }).split('　')[0]) >= 0);
      if (sq) U.button(dx + 8, yb, Math.min(240 * fs, dw - 16), btnH, '查看支線：' + sq.title, () => { d.qsel = sq.id; G.SAVE.markDirty(); }, 'main'); }
    else if (!dn && sel.id !== 'story_main') U.button(dx + dw - 8 - 150 * fs, yb, 150 * fs, btnH, isTr ? '取消追蹤' : '追蹤這個任務', () => { d.track = isTr ? null : sel.id; G.SAVE.markDirty(); }, isTr ? null : 'main');
  };
  G.QPAGE = { tabs: () => { tabsNow(); return TABS; }, started, done, cur, kind, KN, order, chOf, chLab, nmMap, stepTx, prog, isMainSide, chGrp };   /* r3.827.0：水墨任務頁（439）共用同一套資料與排序 */
  M.OPTS = M.OPTS || {}; M.OPTS['任務'] = { list: () => { tabsNow(); const all = Q.L.filter(started); return TABS.map(([k, n, f]) => [k === 'book' ? n : n + ' ' + (k === 'open' ? (G.HEART ? G.HEART.openCount() : 0) : all.filter(f).length + (k === 'all' ? [].concat(...(Q.extra || []).map(g => { try { return g() || []; } catch (x) { return []; } })).length : 0)), '#e3c27a']); },
    get: () => { tabsNow(); const d = G.RPG.d(), i = TABS.findIndex(t => t[0] === d.qtab); return i < 0 ? 0 : i; }, set: i => { const d = G.RPG.d(); d.qtab = TABS[i][0]; M.scroll.qst = 0; G.SAVE.markDirty(); } };
})();
/* ---------- r3.277.1：劇情章節（第 1 章等用劇情腳本推進、沒有任務資料）的主線也列進任務 ----------
 * 沒有其他進行中的主線、且劇情有目標時，掛一筆「主線」任務（story_main）：任務頁、右上面板都看得到；不會算進已完成。
 * 主線目標只問劇情本身（G._mainOnly：路邊事件、副本、合戰事件的目標不算）。 */
(function () {
  const Q = G.QST; if (!Q || !Q.add) return; const ID = 'story_main';
  const mainObj = () => { G._mainOnly = 1; try { return (G.STORY.objective && G.STORY.objective()) || ''; } catch (e) { return ''; } finally { G._mainOnly = 0; } };
  const cur = () => (G.HUB && G.HUB.cur ? G.HUB.cur() : 1);
  const st = { t: 'fn', map: '__story', run: () => {} }; Object.defineProperty(st, 'text', { get: () => mainObj().replace(/^【主線】/, '') || '繼續前進' });
  const q = Q.add({ id: ID, main: true, title: '主線', desc: '', need: () => false, steps: [st] });
  /* r3.796.0：本傳 12 章都完成後 HUB.cur() 固定回 13 → 主線追蹤標題一直顯示「外傳　來自遠方的神話」（終章、其他外傳也一樣）。
   *   改成：本傳沒做完照舊；做完後看「目前這張圖上的主線步驟」屬於哪一章，沒有就用進行中主線裡章數最大的那條。 */
  const ctxCh = () => { const c = cur(); if (c < 13) return c; try { const qs = G.SAVE.data.qs || {}, id = G.SC && G.SC.id, L = Q.L.filter(x => x !== q && x.main && x.ch >= 13 && Q.active(x.id));
      const on = L.find(x => { const s = x.steps && x.steps[(qs[x.id] || {}).s || 0]; return s && s.map === id; }); if (on) return on.ch;
      const top = L.slice().sort((a, b) => b.ch - a.ch)[0]; if (top) return top.ch; const m = G.WORLD && G.WORLD.meta && G.WORLD.meta[id]; if (m && m.ch >= 13) return m.ch; } catch (e) {} return c; };
  Object.defineProperty(q, 'ch', { get: ctxCh }); Object.defineProperty(q, 'title', { get: () => (G.HUB && G.HUB.chName ? G.HUB.chName(ctxCh()) : '主線') });
  /* r3.796.0：外傳已完結（gd_end）卻還掛著「進行中」的外傳主線（舊存檔／跳章測試留下的）→ 補記為完成，不再出現在追蹤裡 */
  (function gdFix() { const sv = G.SAVE && G.SAVE.data; if (!sv || !sv.flags) return setTimeout(gdFix, 500); if (sv.flags.gd_end) { const qs = sv.qs = sv.qs || {}; let n = 0;
      for (const x of Q.L) if (x.ch === 13 && x.main && /^gd_m/.test(x.id) && qs[x.id] && !qs[x.id].done) { qs[x.id] = { s: x.steps.length, k: 0, done: 1, t: Date.now() }; n++; } if (n && G.SAVE.markDirty) G.SAVE.markDirty(); }
    setTimeout(gdFix, 5000); })();
  /* 導引不追這一筆（它本身就是劇情目標，追它會繞回自己） */
  const p0 = Q.pinned; Q.pinned = function () { const qs = G.SAVE.data.qs, keep = qs && qs[ID]; if (keep) delete qs[ID]; try { const r = p0.apply(this, arguments); if (keep && r && r.main && r.ch >= 13 && !Q.inGd() && !G.SAVE.data.flags.gameClear && G.RPG.d().track !== r.id) return null;   /* r3.511.0：本篇通關後不擋 */ return r; }   /* r3.510.2：本傳還有劇情目標、人不在外傳地圖 → 不自動追外傳（指引回到本傳劇情） */ finally { if (keep) qs[ID] = keep; } };
  let tk = 0; (function hk() { if (!G.NPCLIFE || !G.NPCLIFE.step) return setTimeout(hk, 80); const l0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { const r = l0.apply(this, arguments);
    if (++tk % 30 || G.mode !== 'play') return r; try { const s = G.SAVE.data, qs = s.qs = s.qs || {}, other = Q.L.some(x => x !== q && x.main && !(x.ch >= 13) && Q.active(x.id))   /* r3.510.2：外傳主線不算（原本外傳一開，本傳劇情主線就收起來） */, want = !other && !!mainObj();
      if (want && !qs[ID]) qs[ID] = { s: 0 }; else if (!want && qs[ID]) delete qs[ID]; } catch (e) {} return r; }; })();
})();
/* r3.293.1：選單／店舖／NPC 頁開著的時候，操作結果（買到東西、升級、獲得○○）不再跳黑色提示——畫面上已經看得到結果。
 * 失敗或需要注意的（錢不夠、背包已滿、需要○○、已達上限……）照常顯示；劇情、戰鬥中的提示（妖氣又變濃了）不受影響。 */
(function () {
  (function hk() { if (!G.UI || !G.UI.toast || !G.MENU) return setTimeout(hk, 60);
    const KEEP = /不夠|不足|已滿|已達|需要|無法|不能|沒有|最多|失敗|尚未|請先|先完成|載入中|未解鎖|上限/;
    const t0 = G.UI.toast.bind(G.UI); G.UI.toast = function (t, act) { if (G.MENU.open && !act && !KEEP.test(String(t || ''))) return; return t0(t, act); }; })();
})();
