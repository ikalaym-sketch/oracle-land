/* ==========================================================================
 * 神諭之地 重製版 — 161_hud2.js
 * Version : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
 * 舊版    : r3.831.0  (2026-12-23)　首頁全新（赤富士曙光開場、風起楓落、和紙鋪開；四個入口各有對句與轉場）；61 張地圖換成角色比例並重描範圍、出口、遮擋；平板與電腦畫面重新排版、滾輪換視角、介面大小
 * 舊版    : r3.827.0  (2026-12-22)　劇情模式水墨介面：對話框、選單、店舖、圖鑑、合戰面板；城內縮放移動修正；百鬼夜行兩隻快妖會停下喘氣
 * 舊版    : r3.762.0  (2026-12-15)　戰鬥介面改版：左上面板、夥伴頭像、按鍵排列、經驗條、危急、奧義就緒；頭目卡＋招式提示列
 * 變更    : r3.168.0 新增。右上整合面板（取代右上「視角／選單」鈕、上方主線橫幅、世界事件長條、畫面邊緣出口箭頭）。
 *           ・標題列四個分頁：地圖／事件／主線／任務（有內容就亮燈，事件新出現時閃）＋右端鏡頭鍵（近／中／遠）。
 *           ・地圖：小地圖（點一下開行旅繪圖）。
 *           ・事件／主線／任務：一次 3 條（標題＋「- 進度 目標」），超過顯示「1／2 ▸」翻頁；點一條＝設為追蹤（再點取消）。
 *             任務＝支線＋妖怪委託＋公告板委託。追蹤中的那條加 ◆ 與距離。
 *           ・面板下方固定一列：左右出口名稱＋距離。
 *           ・進城鎮／安全區自動切到地圖；回野外切回上次看的分頁。
 *           ・選單改成點主角頭像（04_ui）。
 * 存檔    : save.hudTab（野外上次的分頁）。
 * 依賴    : 04_ui（UI.B、HUD2.tap 掛點）、108_route（MMAP.draw／show）、53_quest（Q.L／active／pinned／guide）、
 *           22_event＋140_events（EV.world／worldText／goWorld）、95_board（G.BOARD.act）、52_hub（portalXY）。
 * ========================================================================== */
'use strict';
(function () {
  const ctx = G.ctx, C = G.C, SC = G.SC, Q = G.QST, HUB = G.HUB, MM = G.MMAP; if (!MM || !MM.draw) return;
  const S = () => G.SAVE.data, nm = id => (G.D.scenes[id] || {}).name || id;
  const TABS = [['map', '地圖'], ['ev', '事件'], ['main', '主線'], ['task', '任務']];
  const COL = { ev: '#f0a24a', main: '#f3d98a', side: '#f3ede0', boss: '#9fe0c8', board: '#e2cfa4' };
  const st = { tab: null, sid: null, page: {}, hits: [], evKey: '', blink: 0 };
  const town = () => { const d = SC.def || {}; return /^(hub_|T_)/.test(SC.id || '') || !!(d.safe || d.town); };
  const HD = G.HUD2 = { st };
  /* ---------- 資料 ---------- */
  const lvOf = map => { const m = (G.WORLD && G.WORLD.meta || {})[map] || {}, d = G.D.scenes[map] || {}; return m.lv || d.lv || 0; };
  function stepOf(q) { const s = (S().qs || {})[q.id], step = s && q.steps[s.s]; if (!step) return { t: '', map: null };
    let t = Q.plain(step.text || (step.t === 'cut' || step.t === 'goto' ? '前往' + nm(step.map) : q.title));   /* 不出現括弧說明 */
    if (step.t === 'kill') t = (s.k || 0) + '／' + (step.n || 3) + '　' + t; else if (step.t === 'gather' && step.spots) t = (s.k || 0) + '／' + step.spots.length + '　' + t;
    return { t, map: step.map }; }
  function qEntry(q, c) { const o = stepOf(q); return { c, q, lv: lvOf(o.map), title: q.title, sub: o.t, map: o.map }; }
  /* 追蹤中：委託（bd:編號）或任務 */
  const isOn = e => { const b = G.BOARD && G.BOARD.tracked && G.BOARD.tracked(); return b ? e.bd === 'bd:' + b.id : !!(e.q && Q.pinned && e.q === Q.pinned()); };
  function lists() { const L = { ev: [], main: [], task: [] }, EV = G.EV;
    if (EV && EV.world) { const w = EV.world(); if (w && w.k && !w.done && EV.worldText) for (const part of EV.worldText().split('　｜　')) { const m = /^(.*?)\s*(剩 \d+ 分)/.exec(part);
        L.ev.push({ c: 'ev', title: m ? m[1] : part, sub: (m ? m[2] + '・' : '') + '前往', go: () => EV.goWorld && EV.goWorld() }); }
      else if (G.WB2 && G.WB2.now) { const b = G.WB2.now(); if (b) L.ev.push({ c: 'ev', title: '世界頭目：' + b.n, sub: '剩 ' + Math.max(0, Math.ceil((b.until - Date.now()) / 60000)) + ' 分・前往', go: () => G.WB2.goBoss() }); } }   /* r3.254.0：沒有世界事件時也列出世界頭目 */
    if (Q) for (const q of Q.L) { if (!Q.active(q.id) || (q.hideIf && q.hideIf())) continue;   /* r3.753.0：hideIf＝暫時不列（例：第一章報告要等支線主線做完） */ if (q.main) L.main.push(qEntry(q, 'main')); else L.task.push(qEntry(q, q.boss ? 'boss' : 'side')); }
    if (G.BOARD) for (const o of G.BOARD.act()) L.task.push({ c: 'board', bd: 'bd:' + o.id, lv: o.lv, title: o.title, sub: o.k + '／' + o.n + '　' + nm(o.map) });
    /* 追蹤中的排第一 */
    if (Q) for (const k of ['main', 'task']) { const i = L[k].findIndex(isOn); if (i > 0) L[k].unshift(L[k].splice(i, 1)[0]); }
    return L; }
  /* ---------- 小工具 ---------- */
  function fit(t, w, f, wt) { ctx.font = `${wt || 700} ${f * G.FS()}px ${G.FONT}`; if (ctx.measureText(t).width <= w) return t; while (t.length > 1 && ctx.measureText(t + '…').width > w) t = t.slice(0, -1); return t + '…'; }
  function otxt(t, x, y, f, col, al, font, wt) { ctx.font = `${wt || 700} ${f * G.FS()}px ${font || G.FONT}`; ctx.textAlign = al || 'left'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(8,5,6,.85)'; ctx.lineWidth = 3; ctx.strokeText(t, x, y); ctx.fillStyle = col; ctx.fillText(t, x, y); }
  const hit = (x, y, w, h, f) => st.hits.push({ x, y, w, h, f });
  function exits() { const d = SC.def; if (!d || !d.portals || !HUB.portalXY) return []; const out = {};
    for (const p of d.portals) { if (MM.exitSt ? MM.exitSt(p) !== 1 : !p.to || !G.D.scenes[p.to] || SC.lock[p.id] || p.hide || p.hidden) continue; let xy;   /* r3.827.0：跟小地圖箭頭同一個判斷 */ try { xy = HUB.portalXY(p); } catch (e) { continue; }
      const side = xy[0] < d.w / 2 ? 'L' : 'R', dist = Math.round(Math.hypot(xy[0] - G.H.x, xy[1] - G.H.y) / 10), cur = out[side];
      if (!cur || (side === 'L' ? xy[0] < cur.x : xy[0] > cur.x)) out[side] = { x: xy[0], n: nm(p.to), dist }; }
    return out; }
  /* ---------- 分頁切換 ---------- */
  function syncTab() { if (st.sid === SC.id && st.tab) return; st.sid = SC.id; st.tab = town() ? 'map' : (S().hudTab || 'main'); }
  function setTab(k) { st.tab = k; if (!town()) { S().hudTab = k; G.SAVE.markDirty(); } }
  /* ---------- 畫（r3.827.0 水墨版：黑墨底＋朱紅分頁；探索＝完整橫幅，戰鬥＝只留分頁列與目前目標） ---------- */
  const GOLD = '#E8BB60', TXT = '#FFF0D0', SUB = '#CDBFA2', LINE = 'rgba(232,187,96,.32)';
  /* 附近有敵人或頭目戰＝戰鬥中；離開 2 秒後才算結束 */
  function fighting() { if (G.t % 10 === 0 || st.fT === undefined) { const h = G.H, R = G.HERO_H * 5; if ((G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) || G.E.some(e => e && e.st !== 'dead' && e.hp > 0 && !(e.delay > 0) && !e.ally && !e.train && Math.abs(e.x - h.x) < R && Math.abs(e.y - h.y) < R * 0.8)) st.fT = G.t; else if (st.fT === undefined) st.fT = -999; }
    return G.t - st.fT < 120 && G.t >= st.fT; }
  /* 目前目標一行：種類（支線、委託才標）、文字、次數、方向、距離 */
  function track() { let t = '', c = '', kd = ''; const kn = q => !q || q.main ? '' : q.boss ? '委託' : '支線'; const q = Q && Q.pinned && Q.pinned(), cut2 = s0 => { const m = /^(\d+／\d+)　(.*)$/.exec(s0); if (m) { c = m[1]; return m[2]; } return s0; };
    const ob = Q.plain(G.STORY.objective && G.STORY.objective()); if (q && Q.active(q.id) && (!ob || ob.includes(stepOf(q).t.replace(/^\d+／\d+　/, '')))) { t = cut2(stepOf(q).t); kd = kn(q); } else if (ob) { const h = /^【(支線|委託)】/.exec(ob); kd = h ? h[1] : /^【/.test(ob) ? kn(q) : ''; t = ob.replace(/^【[^】]*】/, ''); const m = /^(.*?)　?\s*（?(\d+／\d+)）?$/.exec(t); if (m && m[1]) { t = m[1].trim(); c = m[2]; } }
    const g = G.STORY.target && G.STORY.target(), d = g && g.x !== undefined ? { dir: g.x < G.H.x ? -1 : 1, m: Math.round(Math.hypot(g.x - G.H.x, g.y - G.H.y) / 10) } : null; if (!t && g && g.label) t = '前往' + g.label; return t ? { t, c, d, kd } : null; }
  const exT = (o, w) => { const t = o.n + ' ' + o.dist + ' m'; return wid(t, 9.5, 700) <= w ? t : fit(o.n, w, 9.5, 700); };   /* 放不下時先拿掉距離，再縮名字 */
  const tri = (x, y, dir, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x + dir * 4, y); ctx.lineTo(x - dir * 4, y - 4.5); ctx.lineTo(x - dir * 4, y + 4.5); ctx.fill(); };
  const wid = (t, f, wt, fo) => { ctx.font = `${wt || 700} ${f * G.FS()}px ${fo || G.FONT}`; return ctx.measureText(t).width; };
  function draw() { st.hits = []; G.UI.B.zoom = { x: -999, y: -999, w: 0, h: 0 }; MM.box = null; HD.bot = null; if (!MM.show()) return; syncTab();   /* r3.761.0：HD.bot＝面板下緣（左上的區域等級移到這下面） */
    const cine = G.VX && G.VX.dimT > 0 ? 1 : 0; st.fade = (st.fade || 0) + (cine - (st.fade || 0)) * 0.2; if (st.fade > 0.95) { st.box = null; return; } ctx.save(); ctx.globalAlpha = 1 - st.fade;   /* r3.172.0：秘傳／奧義演出（畫面壓暗）時右上面板淡出，不擋演出 */
    const L = lists(), fs = G.FS(), k = Math.max(1, fs), W = Math.min(236, G.LW * 0.27), R = G.LW - 10 - G.SAFE.r, X = R - W, T = 8 + G.SAFE.t, TH = 25 * k, cur = st.tab === 'map' ? null : L[st.tab];
    /* 戰鬥自動收合：手動展開優先，打完恢復原本狀態（不寫進存檔） */
    const fg = fighting(); if (fg && !st.fg) st.open = 0; st.fg = fg; const col = !!S().hudCol || (fg && !st.open);
    const tr = track(), ex = col || st.tab !== 'map' ? {} : exits(), two = !!(ex.L && ex.R), RW = 18 * k, IH = 30 * k, rows = cur ? Math.min(3, cur.length) : 0;
    const mapH = MM.cv && MM.id === SC.id ? Math.min(80, W * MM.cv.height / MM.cv.width) : 0;
    const BH = col ? (tr ? RW + 3 : 0) : !cur ? RW + mapH + 3 + (tr ? RW : 0) : Math.max(24 * k, rows * IH + (cur.length > 3 ? 15 * k : 2));
    const evKey = L.ev.map(e => e.title).join('|'); if (evKey && evKey !== st.evKey && st.tab !== 'ev') st.blink = 240; st.evKey = evKey; if (st.blink > 0) st.blink--;
    const HT = TH + BH + 5; HD.bot = T + HT;
    if (G.SUMI && G.SUMI.panel) G.SUMI.panel(X - 24, T - 3, G.LW - X + 24, HT + 6, 30); else { ctx.fillStyle = 'rgba(24,21,18,.9)'; ctx.fillRect(X - 8, T, G.LW - X + 8, HT); }
    if (G.SHGTUT) { const q = .5 + .5 * Math.sin(Date.now() / 160); ctx.save(); ctx.strokeStyle = `rgba(255,214,120,${.55 + .45 * q})`; ctx.lineWidth = 3; ctx.shadowColor = '#ffd678'; ctx.shadowBlur = 12 + 10 * q; G.rr(X - 5, T - 2, W + 10, HT + 4, 9); ctx.stroke(); ctx.restore(); }   /* r3.669.0：時雨教小地圖時外框閃金光 */
    /* 分頁列 */
    const cw = 28, tw = (W - cw) / 4, ty = T + TH / 2;
    TABS.forEach(([key, n], i) => { const x = X + i * tw, on = st.tab === key, cnt = key === 'map' ? 1 : L[key].length;
      if (on) { if (G.SUMI && G.SUMI.red) G.SUMI.red(x, ty - 10.5 * k, tw - 3, 21 * k); else { ctx.fillStyle = '#8A1E10'; ctx.fillRect(x + 1, ty - 10 * k, tw - 4, 20 * k); } }
      const bl = key === 'ev' && st.blink > 0 && (st.blink >> 4) % 2;
      G.txt(n, x + (tw - 3) / 2, ty + .5, 12, on ? '#FFF6E0' : cnt ? '#E6D9BE' : 'rgba(205,191,162,.5)', 'center', G.FONT_S, 900);
      if (key !== 'map' && cnt) { ctx.fillStyle = bl ? '#fff2c0' : COL[key === 'task' ? 'side' : key]; ctx.beginPath(); ctx.arc(x + tw - 6, ty - 8.5 * k, 2.4, 0, 6.283); ctx.fill(); }
      hit(x, T - 4, tw, TH + 4, () => { if (st.tab === key) { if (col) { S().hudCol = 0; st.open = 1; } else { if (fg) { st.open = 0; } else S().hudCol = 1; } } else { setTab(key); S().hudCol = 0; st.open = 1; } G.SAVE.markDirty(); if (key === 'ev') st.blink = 0; }); });
    G.txt(G.ZOOMS[G.ZI()].n, X + W - cw / 2, ty + .5, 12, GOLD, 'center', G.FONT_S, 900); G.UI.B.zoom = { x: X + W - cw, y: T - 4, w: cw + 8, h: TH + 4 }; hit(X + W - cw, T - 4, cw + 8, TH + 4, () => { G.setZI((G.ZI() + 1) % 3); });
    ctx.fillStyle = LINE; ctx.fillRect(X, T + TH, W, 1);
    /* 內容 */
    let y = T + TH + 2;
    const trackRow = () => { const m = y + RW / 2; let rx = X + W - 2; if (tr.d) { const dt = tr.d.m + ' m'; G.txt(dt, rx, m, 11, GOLD, 'right', G.FONT_S, 900); rx -= wid(dt, 11, 900, G.FONT_S) + 9; tri(rx, m, tr.d.dir, GOLD); rx -= 10; }
      ctx.fillStyle = GOLD; ctx.beginPath(); ctx.moveTo(X + 6, m - 4.5); ctx.lineTo(X + 10.5, m); ctx.lineTo(X + 6, m + 4.5); ctx.lineTo(X + 1.5, m); ctx.fill();
      let tx = X + 16; if (tr.kd) { G.txt(tr.kd, tx, m, 10.5, COL.boss, 'left', G.FONT_S, 900); tx += wid(tr.kd, 10.5, 900, G.FONT_S) + 6; }
      const cw2 = tr.c ? wid(tr.c, 11, 800) + 6 : 0, t = fitS(tr.t, rx - tx - cw2, 11.5); G.txt(t, tx, m, 11.5, TXT, 'left', G.FONT_S, 900); if (tr.c) G.txt(tr.c, tx + wid(t, 11.5, 900, G.FONT_S) + 6, m, 11, TXT, 'left', G.FONT, 800); y += RW; };
    if (col) { if (tr) trackRow(); }
    else if (!cur) { const one = !two && (ex.L || ex.R), et = one ? one.n + ' ' + one.dist + ' m' : ''; let ew = one ? Math.min(W * .5, wid(et, 10, 700) + 12) : 0; const m = y + RW / 2;
      if (one) { const t = fit(et, ew - 12, 10, 700), w2 = wid(t, 10, 700), d = ex.L ? -1 : 1; ew = w2 + 12; if (d < 0) { G.txt(t, X + W - 2, m, 10, SUB, 'right', G.FONT, 700); tri(X + W - 2 - w2 - 7, m, -1, SUB); } else { G.txt(t, X + W - 12, m, 10, SUB, 'right', G.FONT, 700); tri(X + W - 5, m, 1, SUB); } }
      G.txt(fitS(nm(SC.id), W - ew - 10, 13), X + 1, m, 13, GOLD, 'left', G.FONT_S, 900); y += RW;
      if (mapH) MM.draw(X, y, W, mapH); else MM.draw(X, y, W, 60);   /* 縮圖還沒好：只有地名 */ y += mapH + 3;
      if (two && mapH) { const sh = 13 * k, m2 = y - 3 - sh / 2, hf = W / 2 - 14; ctx.fillStyle = 'rgba(24,21,18,.72)'; ctx.fillRect(X, y - 3 - sh, W, sh); tri(X + 6, m2, -1, SUB); G.txt(exT(ex.L, hf), X + 13, m2 + .5, 9.5, TXT, 'left', G.FONT, 700); tri(X + W - 6, m2, 1, SUB); G.txt(exT(ex.R, hf), X + W - 13, m2 + .5, 9.5, TXT, 'right', G.FONT, 700); }   /* 兩邊都有出口：寫在縮圖下緣，面板不加高（才不會壓到奧義鍵） */
      if (tr) trackRow(); }
    else { const list = cur, per = 3, pages = Math.max(1, Math.ceil(list.length / per)), pg = st.page[st.tab] = Math.min(st.page[st.tab] || 0, pages - 1);
      if (!list.length) G.txt(st.tab === 'ev' ? '目前沒有世界事件' : st.tab === 'main' ? '沒有進行中的主線' : '沒有進行中的任務', X + W / 2, y + BH / 2, 11, 'rgba(205,191,162,.7)', 'center', G.FONT_S, 700);
      list.slice(pg * per, pg * per + per).forEach((e, i) => { const y0 = y + i * IH, m1 = y0 + 9 * k, m2 = y0 + 21.5 * k, on = isOn(e), g = on && G.QST.guide ? G.QST.guide() : null; if (i) { ctx.fillStyle = 'rgba(232,187,96,.2)'; ctx.fillRect(X, y0 - .5, W, 1); }
        let rx = X + W - 2; if (g && g.x !== undefined) { const dt = Math.round(Math.hypot(g.x - G.H.x, g.y - G.H.y) / 10) + ' m'; G.txt(dt, rx, m1, 10.5, GOLD, 'right', G.FONT_S, 900); rx -= wid(dt, 10.5, 900, G.FONT_S) + 8; tri(rx, m1, g.x < G.H.x ? -1 : 1, GOLD); rx -= 9; }
        let lx = X + 1; if (on) { ctx.fillStyle = GOLD; ctx.beginPath(); ctx.moveTo(lx + 5, m1 - 4.5); ctx.lineTo(lx + 9.5, m1); ctx.lineTo(lx + 5, m1 + 4.5); ctx.lineTo(lx + .5, m1); ctx.fill(); lx += 14; }
        const lv = e.lv ? 'Lv' + e.lv : ''; if (lv) { const w3 = wid(lv, 9.5, 700) + 5; G.txt(lv, rx, m1, 9.5, SUB, 'right', G.FONT, 700); rx -= w3; }
        G.txt(fitS(e.title, rx - lx - 4, 12), lx, m1, 12, on ? GOLD : COL[e.c] || TXT, 'left', G.FONT_S, 900);
        const mm = /^(\d+／\d+)　(.*)$/.exec(e.sub || ''), s1 = mm ? mm[2] : e.sub || '', c1 = mm ? mm[1] : '', cw3 = c1 ? wid(c1, 10.5, 800) + 6 : 0; if (c1) G.txt(c1, X + W - 2, m2, 10.5, TXT, 'right', G.FONT, 800);
        G.txt(fit(s1, W - 16 - cw3, 10.5, 600), X + 15, m2, 10.5, '#E6D9BE', 'left', G.FONT, 600);
        hit(X - 6, y0, W + 12, IH, () => { if (e.go) return e.go(); if (e.q) { const d = G.RPG.d(); d.track = d.track === e.q.id ? '' : e.q.id; G.SAVE.markDirty(); G.UI.toast(d.track ? '追蹤：' + e.q.title : '改回自動追蹤'); } else if (e.bd) { const d = G.RPG.d(); d.track = d.track === e.bd ? '' : e.bd; G.SAVE.markDirty(); G.UI.toast(d.track ? '追蹤：' + e.title : '改回自動追蹤'); } }); });
      if (pages > 1) { const m = y + BH - 8 * k; G.txt((pg + 1) + '／' + pages, X + W - 13, m, 10, GOLD, 'right', G.FONT, 800); tri(X + W - 5, m, 1, GOLD); hit(X + W - 70, m - 11, 78, 22, () => { st.page[st.tab] = (pg + 1) % pages; }); st.hits.unshift(st.hits.pop()); } }
    st.box = { x: X - 8, y: T - 4, w: W + 16, h: HT + 4 }; ctx.restore(); }
  function fitS(t, w, f) { if (wid(t, f, 900, G.FONT_S) <= w) return t; while (t.length > 1 && ctx.measureText(t + '…').width > w) t = t.slice(0, -1); return t + '…'; }
  HD.tap = function (p) { if (!st.box || !MM.show() || G.modalOn()) return false;   /* r3.265.0：軍備等浮層開著時，右上任務列不接觸控（原本按關閉會點穿到任務列） */ for (const h of st.hits) if (p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h) { h.f(); return true; }
    if (MM.box && p.x >= MM.box.x && p.x <= MM.box.x + MM.box.w && p.y >= MM.box.y && p.y <= MM.box.y + MM.box.h) return false;   // 小地圖：交給 04_ui 開行旅繪圖
    const b = st.box; return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h; };
  HD.drawTut = () => { try { draw(); } catch (e) { console.warn('hud2', e); } };   /* r3.669.0：時雨教學對話中也畫右上面板 */
  const ud0 = G.UI.draw; G.UI.draw = function () { ud0.apply(this, arguments); try { draw(); } catch (e) { console.warn('hud2', e); } };
})();
