/* ==========================================================================
 * 神諭之地 重製版 — 107_ux2.js
 * Version : r3.564.0  (2026-12-09)　打怪節奏①：野外清空 6 秒再生、一波 ×1.35、剩 2 隻就補；野外 NPC 保護區
 * 舊版    : r3.511.0  (2026-12-06)　跳章依劇情順序重建（頭目／開章旗標清理、心事不完成、外傳旗標宣告）；外傳怪現身改時間鎖；外傳圖不出赤鬼；競技場連戰；主線追蹤依章節先後
 * 舊版    : r3.510.2  (2026-12-06)　外傳與本傳主線並行：本傳主線不再被收起、追蹤本傳優先（外傳地圖例外）、長期繳交任務不自動追蹤、測試完成這步優先本傳
 * 舊版    : r3.293.1  (2026-12-01)　選單開著時操作成功的黑色提示不顯示（失敗、需要注意的照常）
 * 舊版    : r3.291.1  (2026-12-01)　任務分類改成頂列膠囊（含神諭之地記），不用下拉
 * 舊版    : r3.291.0  (2026-12-01)　任務頁分類多「神諭之地記」（轉生過才有）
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
  const started = q => !!((G.SAVE.data.qs || {})[q.id]), done = q => Q.isDone(q.id), cur = () => (G.HUB && G.HUB.cur ? G.HUB.cur() : 1);
  const TABS0 = [['ch', '本章', q => !done(q) && q.ch === cur()], ['main', '主線', q => q.main && !done(q)], ['side', '支線・委託', q => !q.main && !done(q)], ['done', '已完成', q => done(q)], ['open', '可接', q => false]];   /* r3.215.0：加「可接」 */
  let TABS = TABS0; const tabsNow = () => (TABS = G.BOOK && G.BOOK.has() ? TABS0.concat([['book', '神諭之地記', q => false]]) : TABS0);   /* r3.291.0：轉生過才有「神諭之地記」 */
  const ty0 = (y, TH) => y + 8 + TH + 8;
  const pg0 = M.PAGE['任務']; M.PAGE['任務'] = function (x, y, w, h) { tabsNow(); const d = G.RPG.d(), tab = TABS.find(t => t[0] === d.qtab) || TABS[0], fs = G.FS(), TH = 30, c = G.ctx, C = G.C, U = M.ui;
    const all = Q.L.filter(started), L0 = Q.L, fold = d.qfold = d.qfold || {}, f0 = Object.assign({}, fold), tx0 = G.txt;
    Q.L = L0.filter(tab[2]); if (tab[0] === 'ch') for (const k in fold) fold[k] = false;   // 本章：不收合
    const EMP = { ch: '這一章的任務都完成了，看看「主線」或「支線・委託」。', main: '主線都完成了。', side: '目前沒有進行中的支線或委託。', done: '還沒有完成的任務。', open: '', book: '' };
    G.txt = function (t) { if (typeof t === 'string') { if (t.indexOf('點任務右側') === 0) return; if (t.indexOf('目前沒有任務') === 0 && (all.length || tab[0] === 'open' || tab[0] === 'book')) { arguments[0] = EMP[tab[0]]; } } return tx0.apply(this, arguments); };   // 原本的說明文字讓位給分頁
    try { pg0.call(this, x, y, w, h); } finally { G.txt = tx0; Q.L = L0; if (tab[0] === 'ch') { for (const k in fold) delete fold[k]; Object.assign(fold, f0); } }
    if (tab[0] === 'open' && G.HEART) { const top = ty0(y, TH); G.HEART.openPage(x, top, w, y + h - top - 6); }
    if (tab[0] === 'book' && G.BOOK) { const top = ty0(y, TH); G.BOOK.page(x, top, w, y + h - top - 6); }
    const bx0 = x + 216, tw = Math.min(118, (w - 228 - 24) / 5), ty = y + 8;   /* 分頁放在「自動追蹤／關閉指引」右邊同一列 */
    const labs = TABS.map(([k, n, f]) => k === 'book' ? n : n + ' ' + (k === 'open' ? (G.HEART ? G.HEART.openCount() : 0) : all.filter(f).length)), ci = TABS.indexOf(tab);   /* r3.274.1：分類改下拉選單（介面上不攤開一排） */
    QL = labs; };   /* r3.291.1：分類改成頂列一排膠囊（M.OPTS['任務']，17 的 capsRow），不再用下拉 */
  let QL = null;
  M.OPTS = M.OPTS || {}; M.OPTS['任務'] = { list: () => { tabsNow(); const all = Q.L.filter(started); return TABS.map(([k, n, f]) => [k === 'book' ? n : n + ' ' + (k === 'open' ? (G.HEART ? G.HEART.openCount() : 0) : all.filter(f).length), '#e3c27a']); },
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
  Object.defineProperty(q, 'ch', { get: cur }); Object.defineProperty(q, 'title', { get: () => (G.HUB && G.HUB.chName ? G.HUB.chName(cur()) : '主線') });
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
