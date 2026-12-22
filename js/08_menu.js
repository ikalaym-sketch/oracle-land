/* ==========================================================================
 * 神諭之地 重製版 — 08_menu.js
 * Version : r3.827.0  (2026-12-22)　劇情模式水墨介面：對話框、選單、店舖、圖鑑、合戰面板；城內縮放移動修正；百鬼夜行兩隻快妖會停下喘氣
 * 舊版    : r3.817.0  (2026-12-20)　天下爭霸戰鬥改用本傳引擎：攻城守城、探索試煉、出征武將全上場、自動作戰、倒下重整、野戰限時
 * 舊版    : r3.816.0  (2026-12-20)　浪人事件 7 種＋神明降臨、妖怪來訪（武將分人／神／妖／獸／器魂）；修練卡片精簡；裝備比較改兩欄；修行之書圖示；天下爭霸的仗（430 TK.LIVE.on）時的判斷
 * 舊版    : r3.806.0  (2026-12-18)　選單按鈕區裁進捲動範圍：捲動後露出一半的列不再蓋住分頁列（道具捲動後按不到素材/勾玉）；裝備比較改兩欄（這件｜差異）：差異帶正負號、1000 以上取整數、變好的排前面、只有一邊有的標新增／失去；數值表底部淡出；分解可得字加深
 * 舊版    : r3.798.0  (2026-12-18)　熟練度傷害顯示配合 100 級
 * 舊版    : r3.793.0  (2026-12-17)　技能說明拿掉 Lv6～10 每級傷害那行
 * 變更    : r3.9.0 隱藏夥伴（join_ 旗標）可顯示；沒有頭像時畫名字首字。
 * 變更    : r3.4.0 背包部位篩選移到上方子選項列（17_menu2）；匯出 tile／itemCard 給商店用。
 * 變更    : r3.0.4 技能頁加入招式（12 招，可設招1–3）與身法（可設身法1–2）。
 * 變更    : r3.0.0 武器頁：10 種武器、熟練度、換武器（背景載入）；技能頁：目前武器的技×4／特技×4／奧義（熟練度解鎖、Lv5 質變說明）；
 *           分頁可由其他模組擴充（M.TABS／M.PAGE，例：14_cheat 的「測試」）。
 * 變更    : r2.2.0 角色頁加寶物發現／金錢加成與打造素材數量。
 * 變更    : r2.1.0 夥伴頁分「主線／隱藏」並顯示加入方式；武器頁說明白話化。
 * 說明    : 新版選單（取代舊暫停選單）——左側分頁：角色／裝備／背包／武器／技能／夥伴／設定。
 *           每頁＝左清單＋右「一張資訊卡」，不再把資訊擠在一起。即時模式繪製：每幀重建點擊區 hits，
 *           清單可拖曳捲動；字體大小跟設定連動（G.txt 已套縮放）。
 *           開啟時遊戲暫停；關閉時把變更一次寫入存檔。
 * ========================================================================== */
'use strict';
(function () {
  const ctx = G.ctx, TABS = ['角色', '裝備', '背包', '武器', '技能', '夥伴', '設定'];
  const M = G.MENU = { TABS, open: false, tab: 0, sel: {}, scroll: {}, hits: [], area: null, drag: null, filter: -1,
    show(tab) { if (G.TK && G.TK.LIVE && G.TK.LIVE.on) return; this.open = true;   /* 天下爭霸的仗：不開本傳選單 */ if (tab !== undefined) this.tab = tab; G.IN.stick = null; },
    close() { this.open = false; G.SAVE.flush(); }
  };
  const R = () => G.RPG, fs = () => G.FS();
  /* r3.806.0：按鈕區域裁進目前的捲動裁切範圍（clip）——原本捲動清單裡露出一半的列，按鈕區會蓋到上方分頁列（道具捲動後按不到素材／勾玉） */
  const CS = []; let SD = 0; { const sv = ctx.save, rs = ctx.restore; ctx.save = function () { SD++; return sv.apply(this, arguments); }; ctx.restore = function () { SD = Math.max(0, SD - 1); while (CS.length && CS[CS.length - 1].d > SD) CS.pop(); return rs.apply(this, arguments); }; }
  const hit = (x, y, w, h, f) => { const c = CS.length && CS[CS.length - 1]; if (c && performance.now() - c.t < 100) { const x2 = Math.min(x + w, c.x + c.w), y2 = Math.min(y + h, c.y + c.h); x = Math.max(x, c.x); y = Math.max(y, c.y); w = x2 - x; h = y2 - y; if (w <= 0 || h <= 0) return; } M.hits.push({ x, y, w, h, f }); };
  const C = G.C;
  function box(x, y, w, h, fill, line) { const U = G.UIV2; if (U && U.on && !fill) return U.card(x, y, w, h); ctx.fillStyle = fill || 'rgba(22,15,19,.94)'; G.rr(x, y, w, h, 8); ctx.fill(); ctx.strokeStyle = line || 'rgba(227,194,122,.35)'; ctx.lineWidth = 1; G.rr(x + .5, y + .5, w - 1, h - 1, 8); ctx.stroke(); }
  function button(x, y, w, h, label, f, kind) {
    const U = G.UIV2; if (U && U.on) return U.button(x, y, w, h, label, f, kind);   // r3.273.0：UI v2（和紙內容區）
    const on = kind === 'main', off = kind === 'off';
    ctx.fillStyle = on ? 'rgba(150,92,36,.92)' : off ? 'rgba(40,32,36,.7)' : 'rgba(40,28,34,.95)'; G.rr(x, y, w, h, 7); ctx.fill();
    ctx.strokeStyle = off ? 'rgba(227,194,122,.2)' : 'rgba(227,194,122,.7)'; ctx.lineWidth = 1; G.rr(x + .5, y + .5, w - 1, h - 1, 7); ctx.stroke();
    G.txt(label, x + w / 2, y + h / 2 + 1, 13, off ? C.dim : C.ink, 'center', G.FONT, 700); if (!off && f) hit(x, y, w, h, f);
  }
  function tile(...a) { const U = G.UIV2; return U && U.on ? U.rawRun(() => tile0(...a)) : tile0(...a); }   // r3.273.0：裝備格維持深底
  function tile0(x, y, s, it, selected) {   // 裝備小圖示：部位字＋品質色
    const q = it ? R().QUAL[it.q] : null;
    ctx.fillStyle = it ? 'rgba(30,22,26,.95)' : 'rgba(30,22,26,.5)'; G.rr(x, y, s, s, 6); ctx.fill();
    ctx.strokeStyle = selected ? '#fff3cf' : q ? q.c : 'rgba(227,194,122,.2)'; ctx.lineWidth = selected ? 2.2 : 1.2; G.rr(x + 1, y + 1, s - 2, s - 2, 6); ctx.stroke();
    if (it && G.drawIcon && G.drawIcon(R().icon ? R().icon(it) : R().TPL[it.t].slot === 'weapon' ? 'wpn:' + G.WPN.curId() : 'slot_' + R().TPL[it.t].slot, x + 4, y + 4, s - 8)) { if (it.set) { ctx.fillStyle = '#f3d98a'; ctx.beginPath(); ctx.arc(x + s - 7, y + 7, 3, 0, 6.283); ctx.fill(); } }
    else if (it) { G.txt(R().GLYPH[R().TPL[it.t].slot], x + s / 2, y + s / 2 + 1, s * 0.42 / fs(), q.c, 'center', G.FONT_S, 900); if (it.set) { ctx.fillStyle = '#f3d98a'; ctx.beginPath(); ctx.arc(x + s - 7, y + 7, 3, 0, 6.283); ctx.fill(); } }
  }
  /* 可捲動區：回傳 y 偏移；內容高 total */
  function scrollArea(key, x, y, w, h, total) { const max = Math.max(0, total - h); M.scroll[key] = Math.max(0, Math.min(max, M.scroll[key] || 0)); M.area = M.area || []; M.area.push({ key, x, y, w, h, max }); return -M.scroll[key]; }
  function clip(x, y, w, h) { ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); const p = CS.length && CS[CS.length - 1]; if (p && performance.now() - p.t < 100) { const x2 = Math.min(x + w, p.x + p.w), y2 = Math.min(y + h, p.y + p.h); x = Math.max(x, p.x); y = Math.max(y, p.y); w = Math.max(0, x2 - x); h = Math.max(0, y2 - y); } CS.push({ x, y, w, h, d: SD, t: performance.now() }); }
  function statLine(k, v) { const a = R().AFF[k]; return (R().STATN[k] || k) + '　+' + v + (a ? a[2] : ''); }

  /* r3.147.0：新拿到的裝備標記（背包紅點，點過消失） */
  { const ai = G.RPG && G.RPG.addItem; if (ai) G.RPG.addItem = function (it) { const r = ai.apply(this, arguments); if (r && it) it.nw = 1; return r; }; }
  M.PAGE = null; M.ui = { box, button, scrollArea, clip, hit, tile, itemCard: (...a) => itemCard(...a) };   // 供 14_cheat 等擴充分頁使用
  /* ---------- 物品資訊卡 ---------- */
  function itemCard(x, y, w, h, it, cmp, actions) {
    box(x, y, w, h); if (!it) { G.txt('（空）', x + w / 2, y + 40, 13, C.dim, 'center'); return; }
    const Rr = R(), t = Rr.TPL[it.t], q = Rr.QUAL[it.q], st = Rr.itemStats(it), L = 18 * fs(); let yy = y + 22;
    tile(x + 14, y + 12, 44 * fs(), it);
    G.txt(Rr.name(it), x + 24 + 44 * fs(), yy, 15, q.c, 'left', G.FONT_S, 900); yy += L;
    G.txt(q.n + '・' + Rr.SLOTN[t.slot] + '・Lv ' + it.lv + '　需求 Lv ' + Rr.reqOf(it), x + 24 + 44 * fs(), yy, 11, Rr.reqOf(it) > Rr.d().lv ? C.red : C.sub, 'left', G.FONT, 500); yy = y + 22 + 44 * fs();
    /* r3.57.0：說明區可上下滑動；套裝、靈紋／招式改成點標題展開（▶／▼），按鈕固定在底部 */
    const top0 = yy - L * 0.6, bh = Math.max(40, y + h - 74 - top0), key = 'card:' + (it.u || 0), off = scrollArea(key, x, top0, w, bh, (M.cardTot && M.cardTot[key]) || 0);
    clip(x, top0, w, bh); yy += off; const y00 = yy, vis = yy2 => yy2 > top0 - 4 && yy2 < top0 + bh + 4, FO = M.fold = M.fold || {};
    const cst = cmp && cmp !== it ? Rr.itemStats(cmp) : null;
    const UV = G.UIV2; if (UV && UV.on && cst) {   /* r3.274.1：UI v2 比較——這件／裝備中／屬性差異三欄，▲▼ 在差異後面自成一欄（上下對齊） */
      /* r3.816.0：兩欄（這件｜差異）；差異帶正負號；1000 以上取整數、其他保留 1 位；變好的排前面；只有一邊有的標「新增／失去」 */
      const un = k => { const a = R().AFF[k]; return a ? a[2] : ''; }, nf = (v, k) => { const u = un(k), r = Math.abs(v) >= 1000 && u !== '%' ? Math.round(v) : Math.round(v * 10) / 10; return r + u; };
      const sg = (v, k) => (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), k), rA = x + w - 16, cT = rA - 112, RW = Math.max(L, 24 * fs());
      G.txt('這件', cT, yy - 2, 11, C.sub, 'right', G.FONT, 700); G.txt('差異', rA, yy - 2, 11, C.sub, 'right', G.FONT, 700); yy += RW * 0.8;
      const rk = k => { const a = st[k], b = cst[k], dv = (a || 0) - (b || 0); return a === undefined ? 4 : b === undefined ? 1 : dv > 0 ? 0 : dv === 0 ? 2 : 3; };
      const keys = Object.keys(st).concat(Object.keys(cst).filter(k => st[k] === undefined)).map((k, i) => [k, i]).sort((p2, q2) => rk(p2[0]) - rk(q2[0]) || p2[1] - q2[1]).map(o => o[0]);
      keys.forEach((k, i) => { UV.zebra(i, x + 8, yy - RW / 2, w - 16, RW - 2); const a = st[k], b = cst[k], dv = Math.round(((a || 0) - (b || 0)) * 10) / 10, G2 = '#8fd38f', Rd = '#e07a6a';   /* UI v2 會把字色明度反轉：給暗底用的色 */
        G.txt(R().STATN[k] || k, x + 16, yy, 12, C.sub, 'left', G.FONT, 600);
        if (a === undefined || b === undefined) { ctx.font = `600 ${12 * fs()}px ${G.FONT}`; const tx = x + 22 + ctx.measureText(R().STATN[k] || k).width, nw = a === undefined; G.txt(nw ? '失去' : '新增', tx + 4, yy, 10, nw ? Rd : G2, 'left', G.FONT, 800); }
        G.txt(a === undefined ? '—' : '+' + nf(a, k), cT, yy, 13, a === undefined ? C.dim : C.ink, 'right', G.FONT, 800);
        if (dv) { const col = dv > 0 ? G2 : Rd; G.txt(sg(dv, k) + (dv > 0 ? ' ▲' : ' ▼'), rA, yy, 13, col, 'right', G.FONT, 800); } else G.txt('—', rA, yy, 13, C.dim, 'right', G.FONT, 600);
        yy += RW; }); }
    else {
    for (const k of Object.keys(st)) { G.txt(statLine(k, st[k]), x + 16, yy, 12, C.ink, 'left', G.FONT, 500);
      if (cst) { const dv = Math.round((st[k] - (cst[k] || 0)) * 10) / 10; if (dv) G.txt((dv > 0 ? '▲' : '▼') + Math.abs(dv), x + w - 16, yy, 12, dv > 0 ? '#8fd38f' : '#e07a6a', 'right', G.FONT, 700); }
      yy += L; }
    if (cst) for (const k of Object.keys(cst)) if (st[k] === undefined) { G.txt((R().STATN[k] || k) + '　▼' + cst[k], x + 16, yy, 12, '#e07a6a', 'left', G.FONT, 500); yy += L; } }
    const fold = (id, label, col, body) => { const op = !!FO[id]; yy += 4; G.txt((op ? '▼ ' : '▶ ') + label, x + 16, yy, 12, col, 'left', G.FONT, 700); if (vis(yy)) hit(x + 8, yy - L * 0.6, w - 16, L * 1.2, () => { FO[id] = !op; }); yy += L; if (op) body(); };
    const wr = (t, col) => { for (const l of G.wrap(t, w - 44)) { G.txt(l, x + 22, yy, 11, col, 'left', G.FONT, 500); yy += L * 0.95; } };
    if (it.set) { const S2 = Rr.SETS[it.set], n = (Rr.S.setCount || {})[it.set] || 0;
      fold('set', '套裝【' + S2.n + '】　已穿 ' + n + '／4', '#f3d98a', () => { wr('2 件：' + S2.d2, n >= 2 ? '#f3d98a' : C.dim); wr('4 件：' + S2.d4, n >= 4 ? '#f3d98a' : C.dim); }); }
    if (G.RUNE && G.RUNE.lines) { const RL = G.RUNE.lines(it); if (RL.length) fold('rune', '靈紋・招式（' + RL.length + '）', '#c8a8ff', () => { for (const [t, c] of RL) wr(t, c); }); }
    else if (G.RUNE) yy = G.RUNE.card(it, x, yy, w, L);
    ctx.restore(); (M.cardTot = M.cardTot || {})[key] = yy - y00 + L;
    if ((M.cardTot[key] || 0) > bh) { const sb = bh * bh / M.cardTot[key], sy = top0 + (-off) / (M.cardTot[key] - bh) * (bh - sb); ctx.fillStyle = 'rgba(227,194,122,.35)'; G.rr(x + w - 6, sy, 3, sb, 2); ctx.fill(); }
    if ((M.cardTot[key] || 0) > bh && -off < M.cardTot[key] - bh - 2) { const fg = ctx.createLinearGradient(0, top0 + bh - 18, 0, top0 + bh); fg.addColorStop(0, 'rgba(242,233,214,0)'); fg.addColorStop(1, 'rgba(242,233,214,.95)'); ctx.fillStyle = fg; ctx.fillRect(x + 4, top0 + bh - 18, w - 14, 18); }   /* 下面還有：淡出 */
    G.txt('分解可得　錢 ' + Rr.value(it), x + 16, y + h - 56, 12, C.sub, 'left', G.FONT, 700);   /* 在分解鈕正上方，字加深 */
    if (G.UIV2 && G.UIV2.on) { const A = actions.filter(q => q[2] !== 'main').concat(actions.filter(q => q[2] === 'main')), n = A.length, bw = Math.min(n > 2 ? 104 : 120, (w - 28 - (n - 1) * 8) / Math.max(1, n));   /* r3.274.2：決定鈕（漆木）一律在最右下 */
      let bx = x + w - 14 - n * bw - (n - 1) * 8; for (const [label, f, kind] of A) { button(bx, y + h - 40, bw, 30, label, f, kind); bx += bw + 8; } }
    else { let bx = x + 14; const bw = (w - 28 - (actions.length - 1) * 8) / Math.max(1, actions.length);
    for (const [label, f, kind] of actions) { button(bx, y + h - 40, bw, 30, label, f, kind); bx += bw + 8; } }
  }

  /* ---------- 各分頁 ---------- */
  const PAGE = {
    角色(x, y, w, h) {
      const UV = G.UIV2; if (UV && UV.on) {   /* r3.274.1：UI v2 狀態總覽——左：半身像＋名字＋等級／經驗／錢／稱號；右：三個重點數值＋身上（點了開詳細） */
        const Rr = R(), d = Rr.d(), S = Rr.S, lw = Math.round(w * 0.38), raw = UV.rawRun, need = Rr.needNow(); box(x, y, lw, h);
        const RW0 = 26 * fs(), ph = Math.max(70, Math.min(190 * fs(), h - 22 - (G.TITLE ? 4 : 3) * RW0)), px = x + 8, pw = lw - 16, py = y + 8; let bust = G.IMG.bust_soma; if (!bust && !G.IMG._req_bust_soma) { G.IMG._req_bust_soma = 1; G.ASSET.img('bust_soma', 'a/bust/bust_soma.webp?v=' + G.VER).catch(() => {}); }
        raw(() => { ctx.save(); G.rr(px, py, pw, ph, 6); ctx.clip(); const g = ctx.createRadialGradient(px + pw / 2, py + ph * 0.36, 4, px + pw / 2, py + ph * 0.36, pw * 0.7); g.addColorStop(0, 'rgba(214,96,70,.30)'); g.addColorStop(1, 'rgba(214,96,70,0)'); ctx.fillStyle = g; ctx.fillRect(px, py, pw, ph);
          const im = bust || G.IMG.face_soma, bs = Math.min(pw * 1.05, ph * 1.12); ctx.drawImage(im, px + (pw - bs) / 2, py - 4, bs, bs * im.height / im.width);
          const f = ctx.createLinearGradient(0, py + ph - 46, 0, py + ph - 10); f.addColorStop(0, 'rgba(239,229,208,0)'); f.addColorStop(1, 'rgba(239,229,208,1)'); ctx.fillStyle = f; ctx.fillRect(px, py + ph - 46, pw, 46); ctx.restore();
          G.txt('蒼真', px + pw / 2, py + ph - 12, 17, '#2a1d10', 'center', G.FONT_S, 900); });
        const RW = RW0; let yy = py + ph + 6; const row = (i, k, v, f, col) => { UV.zebra(i, x + 8, yy, lw - 16, RW - 2); G.txt(k, x + 16, yy + RW / 2, 12, C.sub, 'left', G.FONT, 600); if (v !== null) G.txt(v, x + lw - 16, yy + RW / 2, 13, col || C.ink, 'right', G.FONT, 800); if (f) hit(x + 8, yy, lw - 16, RW, f); yy += RW; };
        row(0, '等級', 'Lv ' + d.lv + (d.pk ? '・巔峰 ' + d.pk : ''));
        UV.zebra(1, x + 8, yy, lw - 16, RW - 2); G.txt('經驗', x + 16, yy + RW / 2, 12, C.sub, 'left', G.FONT, 600); { const bx = x + 16 + 40 * fs(), bw = lw - 32 - 40 * fs() - 44 * fs(); ctx.fillStyle = 'rgba(255,255,255,.1)'; G.rr(bx, yy + RW / 2 - 2, bw, 4, 2); ctx.fill(); ctx.fillStyle = C.gold; G.rr(bx, yy + RW / 2 - 2, Math.max(2, bw * Math.min(1, d.exp / need)), 4, 2); ctx.fill(); G.txt(Math.floor(100 * Math.min(1, d.exp / need)) + '%', x + lw - 16, yy + RW / 2, 12, C.ink, 'right', G.FONT, 800); } yy += RW;
        row(2, '錢', String(d.gold)); if (G.TITLE) row(3, '稱號', '「' + G.TITLE.name() + '」 ›', () => G.TITLE.open());
        const cx = x + lw + 8, cw = w - lw - 8; box(cx, y, cw, h); let ry = y + 10; UV.plaque('能力', cx + 12, ry, 12); ry += 26 * fs();
        const th = Math.min(46 * fs(), 50), tw3 = (cw - 24 - 12) / 3; [['生命', Math.round(S.hp)], ['攻擊', Math.round(S.atk)], ['防禦', Math.round(S.def)]].forEach(([k, v], q) => { const tx = cx + 12 + q * (tw3 + 6); ctx.fillStyle = 'rgba(255,255,255,.06)'; G.rr(tx, ry, tw3, th, 6); ctx.fill(); ctx.strokeStyle = 'rgba(227,194,122,.2)'; ctx.lineWidth = 1; G.rr(tx + .5, ry + .5, tw3 - 1, th - 1, 6); ctx.stroke();
          G.txt(k, tx + 10, ry + th * 0.3, 11, C.sub, 'left', G.FONT, 600); G.txt(String(v), tx + tw3 - 10, ry + th * 0.68, 16, C.ink, 'right', G.FONT, 800); });
        ry += th + 10; UV.plaque('身上', cx + 12, ry, 12); ry += 26 * fs(); const pop = () => UV.openPop('hero'), RW2 = Math.max(20, Math.min(RW, (y + h - 46 - ry) / 2));   /* 下面留給「詳細」 */
        [['全部屬性', '會心率 ' + S.crit + '%・會心傷害 ' + S.critD + '%'], ['技能點', String(d.sp), d.sp ? C.red : null]].forEach(([k, v, col], i) => {
          UV.zebra(i, cx + 8, ry, cw - 16, RW2 - 2); G.txt(k, cx + 16, ry + RW2 / 2, 12, C.sub, 'left', G.FONT, 600); G.txt(v + '　›', cx + cw - 16, ry + RW2 / 2, 12, col || C.ink, 'right', G.FONT, 700); hit(cx + 8, ry, cw - 16, RW2, pop); ry += RW2; });
        return; }
      const Rr = R(), d = Rr.d(), S = Rr.S, lw = Math.min(300, w * 0.48);
      box(x, y, lw, h); ctx.save(); G.rr(x + 14, y + 14, 92, 92, 8); ctx.clip(); ctx.fillStyle = '#231a1e'; ctx.fillRect(x + 14, y + 14, 92, 92); ctx.drawImage(G.IMG.face_soma, x + 14, y + 14, 92, 92); ctx.restore();
      G.txt('蒼真', x + 116, y + 30, 18, C.ink, 'left', G.FONT_S, 900); G.txt((G.TITLE ? '「' + G.TITLE.name() + '」 ▸' : '流浪劍客'), x + 116, y + 52, 11, G.TITLE ? '#e3c27a' : C.sub, 'left', G.FONT, 700); if (G.TITLE) hit(x + 112, y + 40, lw - 120, 24, () => G.TITLE.open());   // r3.62.0：稱號（點擊更換）
      G.txt('Lv ' + d.lv + (d.pk ? '　巔峰 ' + d.pk : ''), x + 116, y + 78, 16, C.gold, 'left', G.FONT_S, 900);
      const ey = y + 122, need = Rr.needNow(); G.txt('經驗　' + d.exp + '／' + need, x + 14, ey, 11, C.sub, 'left', G.FONT, 500);
      ctx.fillStyle = 'rgba(255,255,255,.08)'; G.rr(x + 14, ey + 12, lw - 28, 6, 3); ctx.fill(); ctx.fillStyle = C.gold; G.rr(x + 14, ey + 12, (lw - 28) * d.exp / need, 6, 3); ctx.fill();
      G.txt('錢　' + d.gold, x + 14, ey + 40, 13, C.ink, 'left', G.FONT, 700); G.txt('技能點　' + d.sp, x + 14, ey + 62, 13, d.sp ? '#8fd38f' : C.ink, 'left', G.FONT, 700);
      G.txt('「氣」　' + Math.floor(d.qi) + '／100', x + 14, ey + 84, 13, '#f2b8c8', 'left', G.FONT, 700);
      if (0 && G.SHARD && G.SHARD.show()) {   /* r3.166.0：寶珠碎片移到「結局走向」 */ const z = G.SHARD.count(); G.txt('寶珠碎片　守 ' + z.safe + '・獻 ' + z.given + '・奪 ' + z.stolen + (z.majin ? '　魔化！' : '　（被奪 ' + G.SHARD.TH + ' 片＝魔化）'), x + 14, ey + 106, 11, z.majin ? '#e0503c' : z.stolen ? '#e8a060' : '#9fd0ff', 'left', G.FONT, 700); }
            const cx = x + lw + 10, cw = w - lw - 10; box(cx, y, cw, h);
      G.txt('屬性', cx + 16, y + 22, 14, C.gold, 'left', G.FONT_S, 900);
      const rows = [['生命', Math.round(S.hp)], ['攻擊', S.atk], ['防禦', S.def], ['會心率', S.crit + '%'], ['會心傷害', S.critD + '%'], ['移動速度', '+' + S.spd + '%'], ['冷卻縮減', S.cdr + '%'], ['吸血', S.ls + '%'], ['寶物發現', '+' + S.mf + '%'], ['金錢加成', '+' + S.gf + '%']];
      const L = 22 * fs(); rows.forEach(([k, v], i) => { const col = i % 2, row = i >> 1, xx = cx + 16 + col * (cw - 32) / 2, yy = y + 50 + row * L;
        G.txt(k, xx, yy, 12, C.sub, 'left', G.FONT, 500); G.txt(String(v), xx + (cw - 32) / 2 - 14, yy, 13, C.ink, 'right', G.FONT, 700); });
      let yy = y + 60 + 5 * L; G.txt('套裝效果', cx + 16, yy, 14, C.gold, 'left', G.FONT_S, 900); yy += 22;
      if (!S.sets.length) G.txt('尚未湊齊任何套裝（稀品以上可能帶套裝）', cx + 16, yy, 11, C.dim, 'left', G.FONT, 500);
      for (const s of S.sets) { G.txt(s, cx + 16, yy, 11, '#f3d98a', 'left', G.FONT, 500); yy += 18 * fs(); }
    },
    裝備(x, y, w, h) {
      const Rr = R(), d = Rr.d(), lw = Math.min(330, w * 0.5), sl = M.sel.slot || 'weapon', ts = 52 * fs(), up = M.upSlots();
      box(x, y, lw, h);
      Rr.SLOT.forEach((s, i) => { const tx = x + 12 + (i % 3) * (ts + 22), ty = y + 12 + Math.floor(i / 3) * (ts + 20);
        tile(tx, ty, ts, d.eq[s], s === sl); if (up[s]) { const mk = () => { ctx.fillStyle = 'rgba(14,16,20,.86)'; ctx.beginPath(); ctx.arc(tx + ts - 8, ty + 8, 8.5, 0, 6.283); ctx.fill(); G.txt('▲', tx + ts - 8, ty + 8, 10, '#8fd38f', 'center', G.FONT, 900); }; G.UIV2 && G.UIV2.on && G.UIV2.rawRun ? G.UIV2.rawRun(mk) : mk(); }   /* r3.827.0：背包裡有更強的 */
        G.txt(Rr.SLOTN[s], tx + ts / 2, ty + ts + 9, 10, s === sl ? C.gold : C.sub, 'center', G.FONT, 700);
        hit(tx, ty, ts, ts + 14, () => { M.sel.slot = s; M.sel.cand = null; }); });
      const cands = d.bag.map((it, i) => [it, i]).filter(([it]) => Rr.TPL[it.t].slot === sl).sort((a, b) => Rr.power(b[0]) - Rr.power(a[0]));
      const ly = y + 24 + 2 * (ts + 20), lh = h - (ly - y) - 8, RH = 34 * fs();
      G.txt('可替換（' + cands.length + '）', x + 12, ly - 2, 11, C.sub, 'left', G.FONT, 700);
      const off = scrollArea('eq', x, ly + 8, lw, lh - 8, cands.length * RH); clip(x, ly + 8, lw, lh - 8);
      const cur = d.eq[sl] ? Rr.power(d.eq[sl]) : 0;
      cands.forEach(([it, i], k) => { const yy = ly + 8 + k * RH + off; if (yy < ly - RH || yy > y + h) return; const on = M.sel.cand === it.u;
        ctx.fillStyle = on ? 'rgba(120,80,30,.45)' : 'rgba(255,255,255,.03)'; ctx.fillRect(x + 8, yy + 2, lw - 16, RH - 4);
        G.txt(Rr.name(it), x + 16, yy + RH / 2, 12, Rr.QUAL[it.q].c, 'left', G.FONT, 700); const dp = Rr.power(it) - cur;
        G.txt((dp >= 0 ? '▲' : '▼') + Math.abs(dp), x + lw - 16, yy + RH / 2, 11, dp >= 0 ? '#8fd38f' : '#e07a6a', 'right', G.FONT, 700);
        hit(x + 8, Math.max(yy, ly + 8), lw - 16, RH - 4, () => { M.sel.cand = it.u; }); });
      if (!cands.length) G.txt('背包裡沒有這個部位的裝備', x + lw / 2, ly + 30, 11, C.dim, 'center');
      ctx.restore();
      const ci = d.bag.findIndex(it => it.u === M.sel.cand), cand = ci >= 0 ? d.bag[ci] : null, cx = x + lw + 10, cw = w - lw - 10;
      if (cand) itemCard(cx, y, cw, h, cand, d.eq[sl], [['裝備', () => { if (Rr.equip(ci)) { M.sel.cand = null; G.UI.toast('已裝備'); } }, 'main'], ['分解', () => { if (cand.lk) { G.UI.toast('已鎖定，先解鎖才能分解'); return; } const g = Rr.salvage(ci); M.sel.cand = null; G.UI.toast('分解　錢 +' + g); }, cand.lk ? 'off' : ''], ['取消', () => { M.sel.cand = null; }]]);
      else itemCard(cx, y, cw, h, d.eq[sl], null, sl === 'weapon' || !d.eq[sl] ? [] : [['卸下', () => Rr.unequip(sl)]]);
    },
    背包(x, y, w, h) {   /* r3.147.0：預設選第一件；格子標等級、比身上強 ▲、新物品紅點、鎖定；可排序；鎖定的不會被分解 */
      const Rr = R(), d = Rr.d(), lw = Math.min(390, w * 0.58), ts = 46 * fs(), gap = 6, cols = Math.max(3, Math.floor((lw - 20 + gap) / (ts + gap)));
      box(x, y, lw, h);
      const SO = [['q', '品質'], ['lv', '等級'], ['sl', '部位'], ['new', '最新']], so = M.sel.bagSort || 'q';
      if (G.UIV2) G.UIV2.dropdown('bagSort', x + 10, y + 5, Math.min(140 * fs(), lw - 20), 26, '排序', SO.map(q => q[1]), Math.max(0, SO.findIndex(q => q[0] === so)), i => { M.sel.bagSort = SO[i][0]; M.scroll.bag = 0; });   // r3.273.1：排序改下拉
      const pw = it => Rr.power(it), eqP = sl => d.eq[sl] ? pw(d.eq[sl]) : 0, SI = Rr.SLOT;
      const list = d.bag.map((it, i) => [it, i]).filter(([it]) => M.filter < 0 || Rr.TPL[it.t].slot === Rr.SLOT[M.filter]);
      list.sort((a, b) => so === 'lv' ? b[0].lv - a[0].lv || b[0].q - a[0].q : so === 'sl' ? SI.indexOf(Rr.TPL[a[0].t].slot) - SI.indexOf(Rr.TPL[b[0].t].slot) || b[0].q - a[0].q : so === 'new' ? b[1] - a[1] : b[0].q - a[0].q || b[0].lv - a[0].lv);
      if (list.length && !list.some(([it]) => it.u === M.sel.bag)) M.sel.bag = list[0][0].u;
      const gy = y + 36, gh = y + h - gy - 44, rows = Math.ceil(list.length / cols), off = scrollArea('bag', x, gy, lw, gh, rows * (ts + gap));
      clip(x, gy, lw, gh);
      list.forEach(([it, i], k) => { const tx = x + 10 + (k % cols) * (ts + gap), ty = gy + Math.floor(k / cols) * (ts + gap) + off; if (ty > gy + gh || ty + ts < gy) return;
        tile(tx, ty, ts, it, M.sel.bag === it.u); G.txt(String(it.lv), tx + ts - 4, ty + ts - 8, 9, '#d8cbb0', 'right', G.FONT, 700);
        if (pw(it) > eqP(Rr.TPL[it.t].slot)) G.txt('▲', tx + 5, ty + 9, 10, '#8fd38f', 'left', G.FONT, 900);
        if (it.nw) { ctx.fillStyle = '#e8584a'; ctx.beginPath(); ctx.arc(tx + ts - 6, ty + 6, 3.5, 0, 6.283); ctx.fill(); }
        if (it.lk) G.txt('鎖', tx + 5, ty + ts - 8, 9, '#f3d98a', 'left', G.FONT_S, 900);
        hit(tx, Math.max(ty, gy), ts, ts, () => { M.sel.bag = it.u; }); });
      if (!list.length) G.txt('空空如也。打倒妖怪會掉落裝備。', x + lw / 2, gy + 40, 11, C.dim, 'center');
      ctx.restore();
      G.txt(d.bag.length + '／' + d.bagMax, x + 12, y + h - 22, 11, C.sub, 'left', G.FONT, 700);
      button(x + lw - 150, y + h - 36, 140, 28, '分解凡品・良品', () => { const g = Rr.salvageBelow(1); G.UI.toast(g ? '分解完成　錢 +' + g : '沒有可分解的凡品、良品（套裝、鎖定的不分解）'); });
      const bi = d.bag.findIndex(it => it.u === M.sel.bag), it = bi >= 0 ? d.bag[bi] : null, cx = x + lw + 10, cw = w - lw - 10;
      if (it) { if (it.nw) { it.nw = 0; G.SAVE.markDirty(); }
        itemCard(cx, y, cw, h, it, d.eq[Rr.TPL[it.t].slot], [['裝備', () => { if (Rr.equip(bi)) { M.sel.bag = null; G.UI.toast('已裝備'); } }, 'main'], [it.lk ? '解鎖' : '鎖定', () => { it.lk = !it.lk; G.SAVE.markDirty(); }],
          ['分解', () => { if (it.lk) { G.UI.toast('已鎖定，先解鎖才能分解'); return; } const g = Rr.salvage(bi); M.sel.bag = null; G.UI.toast('分解　錢 +' + g); }, it.lk ? 'off' : '']]); }
      else { box(cx, y, cw, h); G.txt('背包是空的', cx + cw / 2, y + h / 2, 12, C.dim, 'center'); }
    },
    武器(x, y, w, h) {
      const W = G.WPN, L = W.LIST, lw = Math.min(300, w * 0.48), RH = 40 * fs(), cur = W.curId();
      if (M.sel.wp === undefined) M.sel.wp = Math.max(0, L.findIndex(q => q.id === cur)); const sel = M.sel.wp; box(x, y, lw, h);
      const off = scrollArea('wp', x, y + 6, lw, h - 12, L.length * RH); clip(x, y + 6, lw, h - 12);
      L.forEach((wp, i) => { const yy = y + 6 + i * RH + off, on = i === sel, p = W.prof(wp.id), use = wp.id === cur;
        ctx.fillStyle = on ? 'rgba(120,80,30,.45)' : 'transparent'; ctx.fillRect(x + 6, yy + 2, lw - 12, RH - 4);
        G.txt(wp.n, x + 16, yy + RH * 0.38, 14, C.ink, 'left', G.FONT_S, 900); G.txt('熟練 Lv ' + p.lv, x + 16, yy + RH * 0.74, 10, C.sub, 'left', G.FONT, 500);
        if (use) G.txt('使用中', x + lw - 14, yy + RH / 2, 10, C.gold, 'right', G.FONT, 700); else if (W.loading === wp.id) G.txt('載入中', x + lw - 14, yy + RH / 2, 10, C.dim, 'right', G.FONT, 700);
        hit(x + 6, Math.max(yy, y + 6), lw - 12, RH - 4, () => { M.sel.wp = i; }); });
      ctx.restore();
      const wp = L[sel], p = W.prof(wp.id), cx = x + lw + 10, cw = w - lw - 10; box(cx, y, cw, h);
      G.txt(wp.n, cx + 16, y + 26, 20, C.ink, 'left', G.FONT_S, 900); G.txt(wp.style + '　普攻 ' + wp.combo.length + ' 段', cx + 16, y + 52, 12, C.gold, 'left', G.FONT, 700);
      ctx.font = `500 ${12 * fs()}px ${G.FONT}`; let yy = y + 76; G.wrap('特性：' + wp.trait, cw - 32).forEach(l => { G.txt(l, cx + 16, yy, 12, C.ink, 'left', G.FONT, 500); yy += 19 * fs(); });
      yy += 4; const need = W.profNeed(p.lv); G.txt('熟練度 Lv ' + p.lv + '／' + W.PROF_MAX + (p.lv < W.PROF_MAX ? '　' + p.exp + '／' + need : '　已滿') + (G.DOJO && G.DOJO.gated() ? '　此武器傷害 +' + Math.round(Math.min(12, p.lv) * 20 / 12 + Math.max(0, p.lv - 12) * 0.15) + '%' : ''), cx + 16, yy, 12, C.sub, 'left', G.FONT, 700); yy += 12;
      ctx.fillStyle = 'rgba(255,255,255,.08)'; G.rr(cx + 16, yy, cw - 32, 5, 3); ctx.fill(); ctx.fillStyle = C.gold; G.rr(cx + 16, yy, (cw - 32) * (p.lv >= W.PROF_MAX ? 1 : p.exp / need), 5, 3); ctx.fill(); yy += 20;
      for (const s of wp.sk) { if (yy > y + h - 56) break; const ok = p.lv >= s.u; G.txt((ok ? '・' : '－') + s.n + '（' + s.t + '）', cx + 18, yy, 11, ok ? C.ink : C.dim, 'left', G.FONT, 500);
        G.txt(ok ? 'Lv ' + W.lv(s.id, wp.id) : '熟練 ' + s.u, cx + cw - 18, yy, 10, ok ? C.gold : C.dim, 'right', G.FONT, 700); yy += 17 * fs(); }
      const use = wp.id === W.curId();
      button(cx + cw - 134, y + h - 40, 120, 30, use ? '使用中' : W.loading === wp.id ? '載入中…' : '換上' + wp.n, () => W.equip(wp.id), use || W.loading ? 'off' : 'main');
    },
    技能(x, y, w, h) {
      const W = G.WPN, wp = W.cur(), d = R().d(), lw = Math.min(320, w * 0.5), RH = 36 * fs(), sl = W.slots();
      const items = wp.sk.map(s => ({ k: 'sk', o: s })).concat(wp.mv.map(m => ({ k: 'mv', o: m })), wp.body.map(b => ({ k: 'bd', o: b })));
      const key = it => it.k + ':' + it.o.id, cur = items.find(it => key(it) === M.sel.sk2) || items[0];
      box(x, y, lw, h); G.txt(wp.n + '　技能點 ' + d.sp, x + 14, y + 18, 11, d.sp ? '#8fd38f' : C.sub, 'left', G.FONT, 700);
      const off = scrollArea('sk', x, y + 30, lw, h - 34, items.length * RH); clip(x, y + 30, lw, h - 34);
      items.forEach((it, i) => { const yy = y + 30 + i * RH + off, o = it.o, on = it === cur; if (yy < y - RH || yy > y + h) return;
        let lock, sub, tag = '';
        if (it.k === 'sk') { const lv = W.lv(o.id); lock = !W.unlocked(o); sub = o.t + '・' + (lock ? (G.DOJO && G.DOJO.gated() ? G.DOJO.lockText(o) : '武器熟練 Lv' + o.u + (o.t === '奧義' ? '＋角色 Lv40' : '') + ' 學會') : lv ? 'Lv ' + lv + '／10' : '可學習'); tag = sl.A === o.id ? '技A' : sl.B === o.id ? '技B' : o.t === '奧義' && lv ? '奧' : ''; }
        else if (it.k === 'mv') { lock = !W.mvOk(o); sub = '招式・' + (lock ? '武器熟練 Lv' + o.u + ' 學會' : 'Lv ' + W.mvLv() + '（跟職業等級）'); const j = sl.C.indexOf(o.id); tag = j >= 0 ? '招' + (j + 1) : ''; }
        else { lock = false; sub = '身法'; const j = sl.M.indexOf(o.id); tag = j >= 0 ? '身' + (j + 1) : ''; }
        ctx.fillStyle = on ? 'rgba(120,80,30,.45)' : 'rgba(255,255,255,.03)'; ctx.fillRect(x + 6, yy + 2, lw - 12, RH - 4);
        G.txt(o.n, x + 16, yy + RH * 0.36, 13, lock ? C.dim : C.ink, 'left', G.FONT_S, 900); G.txt(sub, x + 16, yy + RH * 0.72, 10, lock ? C.dim : C.sub, 'left', G.FONT, 500);
        if (tag) G.txt(tag, x + lw - 16, yy + RH / 2, 11, C.gold, 'right', G.FONT, 900);
        hit(x + 6, Math.max(yy + 2, y + 30), lw - 12, RH - 4, () => { M.sel.sk2 = key(it); }); });
      ctx.restore();
      const o = cur.o, cx = x + lw + 10, cw = w - lw - 10; box(cx, y, cw, h);
      G.txt(o.n, cx + 16, y + 26, 20, C.ink, 'left', G.FONT_S, 900);
      ctx.font = `500 ${12 * fs()}px ${G.FONT}`; let yy = y + 78;
      const para = (t, col) => { G.wrap(t, cw - 32).forEach(l => { G.txt(l, cx + 16, yy, 12, col, 'left', G.FONT, 500); yy += 19 * fs(); }); yy += 4; };
      const by = y + h - 42;
      if (cur.k === 'sk') { const s = o, lv = W.lv(s.id), bw = (cw - 44) / 3, can = W.canLearn(s);
        G.txt(s.t + '　' + (s.t === '奧義' ? '需滿格「氣」' : '冷卻 ' + Math.round(W.cd(s) * 10) / 10 + ' 秒') + '　倍率 ×' + (Math.round(W.mult(s, Math.max(1, lv)) * 100) / 100), cx + 16, y + 52, 12, C.gold, 'left', G.FONT, 700);
        para(s.d, C.ink); para('Lv3：' + s.d3, lv >= 3 ? '#8fd38f' : C.sub); para('Lv5：' + s.d5, lv >= 5 ? '#f3d98a' : C.sub); if (s.d7) { para('Lv7：' + s.d7, lv >= 7 ? '#f3d98a' : C.sub); para('Lv10：' + s.d10, lv >= 10 ? '#f3d98a' : C.sub); }   /* r3.793.0：拿掉「Lv6～10 每級傷害」那行說明 */
        button(cx + cw - 134, by, 120, 30, lv ? (lv >= 10 ? '已滿' : '升級') : '學習', () => { W.learn(s); }   /* r3.261.0：升級不跳提示（擋畫面），等級直接看技能頁 */, can ? 'main' : 'off');
        /* r3.273.1：裝到按鍵一律在「按鍵」頁 */ }
      else if (cur.k === 'mv') { const ok = W.mvOk(o), bw = (cw - 44) / 3;
        G.txt('招式（組合技）　冷卻 ' + Math.round(o.cd / 6) / 10 + ' 秒', cx + 16, y + 52, 12, C.gold, 'left', G.FONT, 700);
        { const DD = G.MV2 && G.MV2.D && G.MV2.D[W.curId()], ds = o.d || (DD && DD[o.id] && DD[o.id].d) || '', mm = /^(.*?)；招式 Lv3 (.*?)(?:、Lv5 (.*))?$/.exec(ds), L = W.mvLv ? W.mvLv() : 1;   /* r3.526.0：顯示招式說明與 Lv3／Lv5 效果 */
          if (mm) { para(mm[1], C.ink); para('招式 Lv3：' + mm[2], L >= 3 ? '#8fd38f' : C.sub); if (mm[3]) para('招式 Lv5：' + mm[3], L >= 5 ? '#f3d98a' : C.sub); } else if (ds) para(ds, C.ink);
          else para(o.k === 'guard' ? '架勢型：出招期間被打中會自動格擋並反擊。' : '攻擊型招式，可接在普攻之後。', C.ink); }
        para('學會：武器熟練度 ' + o.u + '（同類武器永久共用）', ok ? '#8fd38f' : C.sub); para('招式等級跟著職業等級提升，威力隨等級提高。', C.sub);
      }
      else { const bw = (cw - 36) / 2;
        G.txt('身法　冷卻 ' + Math.round(o.cd / 6) / 10 + ' 秒', cx + 16, y + 52, 12, C.gold, 'left', G.FONT, 700);
        para({ dodge: '閃身：推搖桿＝往該方向閃身，不推＝後跳。短暫無敵。', backstep: '後跳：往後拉開距離，短暫無敵。', shunpo: '瞬步：高速前衝，穿過敵人時造成傷害。', slide: '滑行：長距離低姿滑步。', utsu: '空蟬：留下替身瞬間離位，長時間無敵。' }[o.id] || '', C.ink);
        para('身法強化請到「角色 › 修練 › 身法」加點。', C.sub);
      }
    },
    夥伴(x, y, w, h) {
      const Rr = R(), d = Rr.d(), lw = Math.min(300, w * 0.48), RH = 40 * fs(), sel = M.sel.cp || 0, joined = id => id === 'shiro' ? G.SAVE.data.flags.shiroJoin : !!G.SAVE.data.flags['join_' + id] && !!d.comp[id];
      box(x, y, lw, h); const off = scrollArea('cp', x, y + 6, lw, h - 12, Rr.COMP.length * RH); clip(x, y + 6, lw, h - 12);
      Rr.COMP.forEach((c, i) => { const yy = y + 6 + i * RH + off, on = i === sel, j = joined(c.id);
        ctx.fillStyle = on ? 'rgba(120,80,30,.45)' : 'transparent'; ctx.fillRect(x + 6, yy + 2, lw - 12, RH - 4);
        G.txt(j ? c.n : '？？？', x + 16, yy + RH * 0.38, 14, j ? C.ink : C.dim, 'left', G.FONT_S, 900); G.txt(j ? 'Lv ' + d.comp[c.id].lv : c.hidden ? '隱藏夥伴' : '第' + c.ch + '章加入', x + 16, yy + RH * 0.74, 10, c.hidden ? '#c095f0' : C.sub, 'left', G.FONT, 500);
        hit(x + 6, Math.max(yy, y + 6), lw - 12, RH - 4, () => { M.sel.cp = i; }); });
      ctx.restore();
      const c = Rr.COMP[sel], cx = x + lw + 10, cw = w - lw - 10, j = joined(c.id); box(cx, y, cw, h);
      if (!j) { G.txt('尚未相遇', cx + cw / 2, y + 60, 16, C.dim, 'center', G.FONT_S, 900); G.txt(c.hidden ? '隱藏夥伴' : c.who + '・第' + c.ch + '章加入', cx + cw / 2, y + 88, 12, c.hidden ? '#c095f0' : C.dim, 'center');
        if (c.hidden) { ctx.font = `500 ${12 * fs()}px ${G.FONT}`; G.wrap('加入方式：' + c.hidden, cw - 40).forEach((l, i) => G.txt(l, cx + cw / 2, y + 118 + i * 20 * fs(), 12, C.sub, 'center', G.FONT, 500)); } return; }
      const cd = d.comp[c.id]; ctx.save(); G.rr(cx + 14, y + 14, 80, 80, 8); ctx.clip(); if (G.IMG[c.face]) ctx.drawImage(G.IMG[c.face], cx + 14, y + 14, 80, 80); else { ctx.fillStyle = '#3a2a30'; ctx.fillRect(cx + 14, y + 14, 80, 80); G.txt(c.n[0], cx + 54, y + 56, 34, C.gold, 'center', G.FONT_S, 900); } ctx.restore();
      G.txt(c.n, cx + 106, y + 30, 18, C.ink, 'left', G.FONT_S, 900); G.txt(c.who, cx + 106, y + 52, 11, C.sub, 'left', G.FONT, 500); G.txt('Lv ' + cd.lv, cx + 106, y + 76, 14, C.gold, 'left', G.FONT_S, 900);
      ctx.fillStyle = 'rgba(255,255,255,.08)'; G.rr(cx + 106, y + 86, cw - 122, 5, 3); ctx.fill(); ctx.fillStyle = C.gold; G.rr(cx + 106, y + 86, (cw - 122) * cd.exp / Rr.need(cd.lv), 5, 3); ctx.fill();
      ctx.font = `500 ${12 * fs()}px ${G.FONT}`; let yy = y + 116; G.wrap(c.d, cw - 32).forEach(l => { G.txt(l, cx + 16, yy, 12, C.ink, 'left', G.FONT, 500); yy += 19 * fs(); });
      yy += 6; for (const [n, ds] of c.sk || []) { G.txt(n, cx + 16, yy, 13, C.gold, 'left', G.FONT_S, 900); G.txt(ds, cx + 80, yy, 11, C.sub, 'left', G.FONT, 500); yy += 22 * fs(); }
    },
    設定(x, y, w, h) {
      const S = G.SAVE.data, rows = [
        ['視角', G.ZOOMS[S.zoom].n, () => { S.zoom = (S.zoom + 1) % 3; G.SAVE.markDirty(); }],
        ['對話速度', ['慢', '普通', '快'][S.textSpeed], () => { S.textSpeed = (S.textSpeed + 1) % 3; G.SAVE.markDirty(); }],
        ['字體大小', ['小', '中', '大'][S.font], () => { S.font = (S.font + 1) % 3; G.SAVE.markDirty(); G.UI.layout(); }],
        ['按鍵位置', ['標準', '靠角 1', '靠角 2', '靠角 3', '貼齊角落'][S.pad || 0], () => { S.pad = ((S.pad || 0) + 1) % 5; G.SAVE.markDirty(); G.UI.layout(); }],   /* r3.201.0：右下角按鍵整組往角落靠、變密 */
        ['全螢幕', document.fullscreenElement ? '開' : '關', () => G.UI.fullscreen()],
        ['立即存檔', '', () => { S.x = G.H.x; S.y = G.H.y; S.hp = G.H.hp; G.SAVE.markDirty(); G.UI.toast(G.SAVE.flush() ? '已存檔' : '存檔失敗（瀏覽器不允許儲存）'); }],
        ['回到標題', '', () => { M.close(); G.toTitle(); }]];
      const RH = Math.min(44 * fs(), (h - 26) / rows.length - 6), bw = Math.min(420, w);
      rows.forEach(([n, v, f], i) => { const yy = y + i * (RH + 6); box(x, yy, bw, RH); G.txt(n, x + 18, yy + RH / 2 + 1, 14, C.ink, 'left', G.FONT, 700);
        if (v) G.txt(v + '　›', x + bw - 18, yy + RH / 2 + 1, 14, C.gold, 'right', G.FONT, 700); hit(x, yy, bw, RH, f); });
      G.txt('鍵盤：WASD 移動・J 斬・1 2 3 招式・U I 技・K L 身法・O 奧義・E 互動・Esc 選單', x, y + h - 10, 10, C.dim, 'left', G.FONT, 500);
    }
  };

  M.PAGE = PAGE;
  M.draw = function () {
    M.hits = []; M.area = [];
    ctx.fillStyle = 'rgba(10,7,9,.92)'; ctx.fillRect(0, 0, G.LW, G.LH);
    const L = 12 + G.SAFE.l, T = 12 + G.SAFE.t, B = G.LH - 12 - G.SAFE.b, Rt = G.LW - 12 - G.SAFE.r, tw = 76;
    const n = M.TABS.length, th = Math.min(42 * fs(), (B - T - 6 * (n - 1)) / n);
    M.TABS.forEach((n, i) => { const y = T + i * (th + 6), on = i === M.tab;
      ctx.fillStyle = on ? 'rgba(150,92,36,.9)' : 'rgba(30,22,26,.9)'; G.rr(L, y, tw, th, 8); ctx.fill();
      if (on) { ctx.fillStyle = C.gold; ctx.fillRect(L, y + 8, 3, th - 16); }
      G.txt(n, L + tw / 2, y + th / 2 + 1, 14, on ? C.ink : C.sub, 'center', G.FONT_S, 900); hit(L, y, tw, th, () => { M.tab = i; }); });
    const x = L + tw + 12, w = Rt - x;
    if (M.tab >= n) M.tab = 0; G.txt(M.TABS[M.tab], x, T + 12, 18, C.gold, 'left', G.FONT_S, 900);
    button(Rt - 88, T, 88, 28, '✕ 返回', () => M.close());
    PAGE[M.TABS[M.tab]](x, T + 36, w, B - T - 36);
  };
  /* 指標：tap＝放開時位移 < 8；拖曳＝捲動目前區域 */
  M.down = function (p) { const a = (M.area || []).find(a => p.x >= a.x && p.x <= a.x + a.w && p.y >= a.y && p.y <= a.y + a.h); M.drag = { x: p.x, y: p.y, moved: 0, a, s0: a ? M.scroll[a.key] || 0 : 0 }; };
  M.move = function (p) { const d = M.drag; if (!d) return; d.moved = Math.max(d.moved, Math.hypot(p.x - d.x, p.y - d.y)); if (d.a) M.scroll[d.a.key] = Math.max(0, Math.min(d.a.max, d.s0 - (p.y - d.y))); };
  /* r3.827.0：哪些部位在背包裡有「更強、等級也夠」的裝備（穿戴頁部位格與左側「裝備」的 ▲ 共用；0.4 秒算一次） */
  let upT = 0, upV = {}; M.upSlots = function () { const n = Date.now(); if (n - upT < 400) return upV; upT = n; upV = {}; try { const Rr = G.RPG, d = Rr.d(), cur = {}; for (const s of Rr.SLOT) cur[s] = d.eq[s] ? Rr.power(d.eq[s]) : 0;
      for (const it of d.bag) { const s = (Rr.TPL[it.t] || {}).slot; if (s && !upV[s] && Rr.reqOf(it) <= d.lv && Rr.power(it) > cur[s]) upV[s] = 1; } } catch (e) {} return upV; };
  M.up = function (p) { const d = M.drag; M.drag = null; if (!d || d.moved > 8) return;
    for (let i = M.hits.length - 1; i >= 0; i--) { const b = M.hits[i]; if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { b.f(); return; } } };
  M.wheel = function (p, dy) { const a = (M.area || []).find(a => p.x >= a.x && p.x <= a.x + a.w && p.y >= a.y && p.y <= a.y + a.h); if (a) M.scroll[a.key] = Math.max(0, Math.min(a.max, (M.scroll[a.key] || 0) + dy)); };
})();
