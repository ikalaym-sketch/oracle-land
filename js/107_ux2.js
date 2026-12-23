/* ==========================================================================
 * 神諭之地 重製版 — 107_ux2.js
 * Version : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
 * 舊版    : r3.829.0  (2026-12-23)　程式打包成四包；舊選單與舊戰鬥介面刪除；橫幅、提示框、名牌、地名、區域等級、招名、練習卡、下拉小窗改水墨；補回夥伴信物
 * 舊版    : r3.827.0  (2026-12-22)　劇情模式水墨介面：對話框、選單、店舖、圖鑑、合戰面板；城內縮放移動修正；百鬼夜行兩隻快妖會停下喘氣
 * 舊版    : r3.797.0  (2026-12-18)　章節選單分本篇／外傳／終章頁籤、多欄（後面的章節選得到）
 * 舊版    : r3.796.0  (2026-12-18)　任務追蹤章名依當下任務決定；外傳結束後清掉殘留任務
 * 舊版    : r3.748.0  (2026-12-14)　任務頁頁籤合併成「進行中｜可接｜已完成」（主線／支線／委託用清單色標區分）；本章沒有任務時自動看全部章節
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
  if (!M || !Q) return;
  /* r3.667.0：任務頁重排——頂列＝類型（全部／主線／支線／委託／可接／已完成＋神諭之地記）；頁內左上＝章節選單（預設本章、可選各章與全部章節，有未完成的標數量）、右上＝指引設定；
   *   左＝清單（追蹤中置頂 → 主線 → 支線 → 委託；類型色標、名稱最大、目標＋進度條、地點靠右）；本章檢視最下方「前面章節還有 N 件未完成」可展開；
   *   右＝詳情（類型與章節、說明、步驟清單、地點、獎勵、追蹤鍵）。
   * 存檔：rpg.qtab（類型）、rpg.qch（章節：null＝本章、'all'＝全部、數字）、rpg.qsel（選中任務）、rpg.qold（前章展開）。 */
  const started = q => !!((G.SAVE.data.qs || {})[q.id]), done = q => Q.isDone(q.id), cur = () => (G.HUB && G.HUB.cur ? G.HUB.cur() : 1);
  const kind = q => q.main ? 'main' : q.boss ? 'boss' : 'side', KN = { main: '主線', side: '支線', boss: '委託' };
  const TABS0 = [['all', '進行中', q => !done(q)], ['open', '可接', q => false], ['done', '已完成', q => done(q)]];   /* r3.748.0：主線／支線／委託不再分頁籤，清單裡用色標區分 */
  let TABS = TABS0; const tabsNow = () => (TABS = G.BOOK && G.BOOK.has() ? TABS0.concat([['book', '神諭之地記', q => false]]) : TABS0);
  /* r3.797.0：章節選單分「本篇／外傳／終章」頁籤（章節太多，後面的選不到）；沒有進行中任務的章節變淡 */
  const chGrp = (chs, nOpen) => { const nm = c => (G.HUB && G.HUB.chName ? G.HUB.chName(c) : '') || '', kind = c => /^外傳/.test(nm(c)) ? 1 : /^終章/.test(nm(c)) || c >= 16 ? 2 : 0;
    const GS = ['本篇', '外傳', '終章'].map((name, k) => { const idx = chs.map((c, i) => kind(c) === k ? i : -1).filter(i => i >= 0), n = idx.reduce((s, i) => s + nOpen(chs[i]), 0); return { name, idx, badge: n ? n + ' 件' : '' }; }).filter(g => g.idx.length);
    return { groups: GS, extra: chs.length, dim: i => i < chs.length && !nOpen(chs[i]) }; };
  const chOf = q => q.ch || 0, chLab = c => c === 'all' ? '全部章節' : c ? (G.HUB && G.HUB.chName ? G.HUB.chName(c) : '第' + c + '章') : '其他';
  const nmMap = id => (G.D.scenes[id] || {}).name || '';
  const stepTx = (q, s) => { const st = q.steps[s.s]; if (!st) return ''; return Q.stepText ? Q.stepText(q, st, s) : (st.text || q.title); };
  const prog = (q, s) => { const st = q.steps[s.s]; if (!st) return null; if (st.t === 'kill') return [s.k || 0, st.n || 3]; if (st.t === 'gather') return [s.k || 0, (st.spots || []).length]; return null; };
  function order(L, tr) { const r = q => (q.id === tr ? 0 : 1) * 10 + (q.main ? 0 : q.boss ? 2 : 1); return L.slice().sort((a, b) => r(a) - r(b) || chOf(b) - chOf(a) || 0); }
  G.QPAGE = { tabs: () => { tabsNow(); return TABS; }, started, done, cur, kind, KN, order, chOf, chLab, nmMap, stepTx, prog, chGrp };   /* r3.827.0：水墨任務頁（439）共用同一套資料與排序 */
  M.OPTS = M.OPTS || {}; M.OPTS['任務'] = { list: () => { tabsNow(); const all = Q.L.filter(started); return TABS.map(([k, n, f]) => [k === 'book' ? n : n + ' ' + (k === 'open' ? (G.HEART ? G.HEART.openCount() : 0) : all.filter(f).length + (k === 'all' ? [].concat(...(Q.extra || []).map(g => { try { return g() || []; } catch (x) { return []; } })).length : 0)), '#e3c27a']); },
    get: () => { tabsNow(); const d = G.RPG.d(), i = TABS.findIndex(t => t[0] === d.qtab); return i < 0 ? 0 : i; }, set: i => { const d = G.RPG.d(); d.qtab = TABS[i][0]; M.scroll.qst = 0; G.SAVE.markDirty(); } };
})();
/* ---------- r3.277.1：劇情章節（第 1 章等用劇情腳本推進、沒有任務資料）的主線也列進任務 ----------
 * 沒有其他進行中的主線、且劇情有目標時，掛一筆「主線」任務（story_main）：任務頁、右上面板都看得到；不會算進已完成。
 * 主線目標只問劇情本身（G._mainOnly：任務、委託、路邊事件、副本、合戰、守備、百鬼夜行的目標都不算）。 */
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
  (function gdFix() { const sv = G.SAVE && G.SAVE.data; if (!sv || !sv.flags) return setTimeout(gdFix, 500);
    { const d = G.RPG.d(); if (d && !d.trkV) { d.trkV = 1; const t = Q.by[d.track]; if (t && !t.main) d.track = ''; if (G.SAVE.markDirty) G.SAVE.markDirty(); } }   /* r3.834.0：舊存檔接任務時被自動設成追蹤的支線，清掉一次 */ if (sv.flags.gd_end) { const qs = sv.qs = sv.qs || {}; let n = 0;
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
