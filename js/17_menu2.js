/* ==========================================================================
 * 神諭之地 — 17_menu2.js
 * 版本    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 選單外殼、主分頁、共用元件、屬性頁
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *            110　08_menu
 *            140　17_menu2
 *           1200　124_statui
 *           1730　188_uiv2
 * ========================================================================== */

/* ■ 08_menu
 * 說明    : 新版選單（取代舊暫停選單）——左側分頁：角色／裝備／背包／武器／技能／夥伴／設定。
 *           每頁＝左清單＋右「一張資訊卡」，不再把資訊擠在一起。即時模式繪製：每幀重建點擊區 hits，
 *           清單可拖曳捲動；字體大小跟設定連動（G.txt 已套縮放）。
 *           開啟時遊戲暫停；關閉時把變更一次寫入存檔。
 */
G.MOD(110, '08_menu', (function () {
  'use strict';
  const ctx = G.ctx, TABS = ['角色', '裝備', '背包', '武器', '技能', '夥伴', '設定'];
  const M = G.MENU = { TABS, open: false, tab: 0, sel: {}, scroll: {}, hits: [], area: null, drag: null, filter: -1,
    show(tab) { if (G.TK && G.TK.LIVE && G.TK.LIVE.on) { if (G.TK.LIVE.pause) G.TK.LIVE.pause(); return; } this.open = true;   /* 天下爭霸的仗：開合戰自己的暫停選單（430） */ if (tab !== undefined) this.tab = tab; G.IN.stick = null; },
    close() { this.open = false; G.SAVE.flush(); }
  };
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
  /* 可捲動區：回傳 y 偏移；內容高 total */
  function scrollArea(key, x, y, w, h, total) { const max = Math.max(0, total - h); M.scroll[key] = Math.max(0, Math.min(max, M.scroll[key] || 0)); M.area = M.area || []; M.area.push({ key, x, y, w, h, max }); return -M.scroll[key]; }
  function clip(x, y, w, h) { ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); const p = CS.length && CS[CS.length - 1]; if (p && performance.now() - p.t < 100) { const x2 = Math.min(x + w, p.x + p.w), y2 = Math.min(y + h, p.y + p.h); x = Math.max(x, p.x); y = Math.max(y, p.y); w = Math.max(0, x2 - x); h = Math.max(0, y2 - y); } CS.push({ x, y, w, h, d: SD, t: performance.now() }); }

  /* r3.147.0：新拿到的裝備標記（背包紅點，點過消失） */
  { const ai = G.RPG && G.RPG.addItem; if (ai) G.RPG.addItem = function (it) { const r = ai.apply(this, arguments); if (r && it) it.nw = 1; return r; }; }
  M.ui = { box, button, scrollArea, clip, hit };   // 供 14_cheat 等擴充分頁使用
  /* ---------- 物品資訊卡 ---------- */

  /* ---------- 各分頁 ---------- */
  M.PAGE = {};   /* 只剩「測試」頁（72_testui）用；其他頁都在水墨頁表（438～451） */
  /* 指標：tap＝放開時位移 < 8；拖曳＝捲動目前區域 */
  M.down = function (p) { const a = (M.area || []).find(a => p.x >= a.x && p.x <= a.x + a.w && p.y >= a.y && p.y <= a.y + a.h); M.drag = { x: p.x, y: p.y, moved: 0, a, s0: a ? M.scroll[a.key] || 0 : 0 }; };
  M.move = function (p) { const d = M.drag; if (!d) return; d.moved = Math.max(d.moved, Math.hypot(p.x - d.x, p.y - d.y)); if (d.a) M.scroll[d.a.key] = Math.max(0, Math.min(d.a.max, d.s0 - (p.y - d.y))); };
  /* r3.827.0：哪些部位在背包裡有「更強、等級也夠」的裝備（穿戴頁部位格與左側「裝備」的 ▲ 共用；0.4 秒算一次） */
  let upT = 0, upV = {}; M.upSlots = function () { const n = Date.now(); if (n - upT < 400) return upV; upT = n; upV = {}; try { const Rr = G.RPG, d = Rr.d(), cur = {}; for (const s of Rr.SLOT) cur[s] = d.eq[s] ? Rr.power(d.eq[s]) : 0;
      for (const it of d.bag) { const s = (Rr.TPL[it.t] || {}).slot; if (s && !upV[s] && Rr.reqOf(it) <= d.lv && Rr.power(it) > cur[s]) upV[s] = 1; } } catch (e) {} return upV; };
  M.up = function (p) { const d = M.drag; M.drag = null; if (!d || d.moved > 8) return;
    for (let i = M.hits.length - 1; i >= 0; i--) { const b = M.hits[i]; if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { b.f(); return; } } };
  M.wheel = function (p, dy) { const a = (M.area || []).find(a => p.x >= a.x && p.x <= a.x + a.w && p.y >= a.y && p.y <= a.y + a.h); if (a) M.scroll[a.key] = Math.max(0, Math.min(a.max, (M.scroll[a.key] || 0) + dy)); };
}));

/* ■ 17_menu2
 * 說明    : 選單改為 6 個主分頁＋上方子分頁（取代左側 11 格）；新增「按鍵」配置頁。
 * 說明    : 主分頁：角色（狀態・職業・修練）／裝備（穿戴・背包）／武器（熟練度・技能・按鍵）／夥伴／地圖／系統（設定・測試）。
 *           其他模組新加的頁（M.TABS 裡沒有被歸類的）自動放進「系統」。
 *           每個主分頁、子分頁、清單列都留圖示格（ICON[key] 之後填圖檔即可，未填＝淡框）。
 *           按鍵頁：左＝與戰鬥畫面相同配置的 9 顆鍵縮圖，點選一顆；右＝該鍵可放的內容。
 *             招式鍵 1–3：每鍵 3 段，連按依序出招（自由搭配、可重複）；第 3 段 ×1.2；冷卻＝鏈中最長的招式，第 1 段出手時開始算。
 * 依賴    : 08_menu（M.PAGE／M.ui）、13_weapons（chain／setChain／setSlot／setM）。只在選單開啟時繪製，不寫存檔（指定時才 markDirty）。
 */
G.MOD(140, '17_menu2', (function () {
  'use strict';
  const ctx = G.ctx, M = G.MENU;
  const GROUPS = [['角色', [['狀態', '角色'], ['職業', '職業'], ['修練', '修練']]], ['裝備', [['穿戴', '裝備'], ['背包', '背包'], ['素材', '素材']]],
    ['技能', [['熟練度', '武器'], ['技能', '技能'], ['按鍵', '按鍵']]], ['夥伴', [['夥伴', '夥伴']]], ['任務', [['任務', '任務']]], ['圖鑑', []], ['系統', [['設定', '設定']]]];   /* r3.667.0：「武器」改名「技能」；系統上面加「圖鑑」 */
  M.GROUPS = GROUPS;   // r3.34.0：給其他模組加子分頁（77 秘傳書）
  // 之後：ICON['角色'] = Image；沒有就畫淡框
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
  const show0 = M.show; M.show = function (tab) { show0.call(this); M.hub = 1; if (typeof tab === 'number') { M.hub = 0; const n = M.TABS[tab]; groups().forEach((g, i) => g[1].forEach((s, j) => { if (s[1] === n) { M.grp = i; M.sub[i] = j; } })); } };
  M.goto = function (page) { M.hub = 0; groups().forEach((g, i) => g[1].forEach((s, j) => { if (s[1] === page) { M.grp = i; M.sub[i] = j; } })); };

  /* r3.827.0：選單外框全部改水墨（441_ink_menu）：這裡只留分組、分頁資料；M.hub＝主選單（七個入口） */
  M.groupsNow = groups; M.sysTap = sysTap; M.draw = function () { G.INKP.frame(G.INKP.menu); };

  /* ---------- 按鍵配置 ---------- */
  if (!M.TABS.includes('按鍵')) M.TABS.push('按鍵');
}));

/* ■ 124_statui
 * 說明    : 屬性介面（平衡第 5 步，分頁版）。
 *           ・角色 › 狀態：上方分頁「總覽／屬性／輸出與防護／詞條／套裝」。
 *             屬性：基礎（等級、巔峰、武器熟練、神社、職業、修練、稱號）＋綠字裝備加成（裝備基礎、強化、詞條、勾玉、套裝、名物）＝合計。
 *             輸出與防護：攻擊%、常駐增傷、會心期望、防禦減免、受傷減免、全抗、吸血、冷卻，附上限。
 *             詞條：身上裝備的詞條（含強化加成、+15 追加）依種類加總；勾玉另列。
 *             套裝：8 套的件數、2／4 件效果（生效亮色）。
 *           ・夥伴：分頁加「屬性」（基礎＋綠字裝備加成，基礎隨主角成長）。
 *           ・效能：裝備加成用「拿掉裝備重算一次」求得，只在 R.S 換新（裝備／升級變動）後算一次並快取，主角生命不受影響。
 * 依賴    : 08_menu（M.PAGE、M.ui）、07_rpg（recalc、itemStats、AFF、SETS）、105_forge2（強化百分比）、58_forge（GEMS）、49_party／51_party_grow（夥伴頁）。
 */
G.MOD(1200, '124_statui', (function () {
  'use strict';
  const M = G.MENU, R = G.RPG, C = G.C, fs = () => G.FS(); if (!M || !R || !M.PAGE) return;
  const GREEN = '#7fd36b';
  const KEYS = ['hp', 'atk', 'def', 'crit', 'critD', 'spd', 'cdr', 'ls', 'mf', 'gf'];
  const PCT = { crit: 1, critD: 1, spd: 1, cdr: 1, ls: 1, mf: 1, gf: 1, gdr: 1, gsdr: 1, gdmg: 1, gboss: 1, gelite: 1 };
  const num = (k, v) => { const r = Math.round(v * 10) / 10; return (Number.isInteger(r) ? r : r.toFixed(1)) + (PCT[k] ? '%' : ''); };

  /* ---------- 主角：基礎／裝備拆分（R.S 換新才重算） ---------- */
  let SP = null;
  function split() { const S = R.S; if (SP && SP.S === S) return SP;
    const d = R.d(), H = G.H, hp = H.hp, eq = d.eq; let base = {};
    try { d.eq = {}; R.recalc(); base = Object.assign({}, R.S); } catch (x) { console.warn('statui split', x); }
    finally { d.eq = eq; R.recalc(); H.hp = Math.min(H.hpMax, hp); }
    const tot = R.S, gear = {}; for (const k of KEYS) gear[k] = (tot[k] || 0) - (base[k] || 0);
    SP = { S: R.S, base, tot, gear }; return SP; }

  /* ---------- 共用畫法 ---------- */
  const T = (t, x, y, s, c, a, f, w) => G.txt(t, x, y, s, c || C.ink, a || 'left', f || G.FONT, w || 600);

  /* ---------- 角色頁分頁 ---------- */
  /* r3.275.0：狀態只留總覽；屬性／輸出與防護拿掉，詞條、套裝、受傷減免、全抗移到「詳細」視窗（188），共鳴／玉銘在 裝備›勾玉 */



  function affixData() { const d = R.d(), F2 = G.FORGE2, F = G.FORGE, sum = {}, gem = {};
    for (const s of R.SLOT) { const it = d.eq[s]; if (!it) continue; const p = F2 && F2.pct ? F2.pct(it.en || 0) : 1;
      for (const [k, v] of (it.aff || []).concat(it.affX ? [it.affX] : [])) { const o = sum[k] || (sum[k] = { v: 0, n: 0 }); o.v += v * p; o.n++; }
      if (!G.MAGA) for (const g of it.sock || []) if (g && F && F.GEMS) { const [ty, t] = String(g).split(':'); const G0 = F.GEMS[ty]; if (!G0) continue; const o = gem[ty] || (gem[ty] = { v: 0, n: 0, nm: G0[0] }); o.v += G0[1] * +t; o.n++; } }
    if (G.MAGA && G.MAGA.sumGem) Object.assign(gem, G.MAGA.sumGem());
    return { sum, gem, ks: Object.keys(sum).sort((a, b) => sum[b].v - sum[a].v) }; }
  G.STATUI = { affix: affixData, num, split: () => split() };


  /* ---------- 夥伴：屬性分頁（51_party_grow 呼叫） ---------- */
  const PY = G.PARTY;
  if (PY) PY.attrTab = function (id, x, y, w, h) { const s = PY.stats(id), c = PY.data(id) || {}, g = {};
    for (const k in c.eq || {}) { const it = c.eq[k]; if (!it) continue; const st = R.itemStats(it); for (const a of ['hp', 'atk', 'def', 'critD']) g[a] = (g[a] || 0) + (st[a] || 0); } g.crit = R.rtDR(s.rtc || 0);
    const L = 24 * fs(), ks = ['hp', 'atk', 'def', 'crit', 'critD'];
    /* r3.203.0：屬性頁改成表格——每列一項：本身／裝備加成／合計，上面有欄位名稱（原本只有一行說明文字，數字沒有欄名） */
    const RHh = Math.min(30 * fs(), (h - 70) / 6), x0 = x + 14, wAll = w - 28, cA = x0 + wAll * 0.46, cB = x0 + wAll * 0.70, cC = x0 + wAll - 10;
    T('項目', x0 + 10, y + 12, 10, C.sub, 'left', G.FONT, 600); T('本身', cA, y + 12, 10, C.sub, 'right', G.FONT, 600); T('裝備加成', cB, y + 12, 10, C.sub, 'right', G.FONT, 600); T('合計', cC, y + 12, 10, C.sub, 'right', G.FONT, 600);
    ks.forEach((k, i) => { const yy = y + 24 + i * RHh, t = s[k] || 0, gg = Math.min(g[k] || 0, t); G.ctx.fillStyle = i % 2 ? 'rgba(255,255,255,.03)' : 'rgba(255,255,255,.06)'; G.rr(x0, yy, wAll, RHh - 3, 5); G.ctx.fill(); const my = yy + (RHh - 3) / 2 + 1;
      T(R.STATN[k] || k, x0 + 10, my, 12, C.ink, 'left', G.FONT, 600); T(num(k, t - gg), cA, my, 13, C.ink, 'right', G.FONT, 700); T(Math.abs(gg) >= 0.05 ? '+' + num(k, gg) : '—', cB, my, 13, Math.abs(gg) >= 0.05 ? GREEN : C.dim, 'right', G.FONT, 800); T(num(k, t), cC, my, 14, C.gold, 'right', G.FONT_S, 900); });
    /* r3.277.2：拿掉「受到的傷害減少（來自防禦）」等說明文字 */ };
}));

/* ■ 188_uiv2
 * 內容    : ・內容區（選單分頁、店舖內容）開啟 UIV2.begin()～end() 時：
 *             1. 沒指定底色的 box() → 和紙卡（米白底＋紙紋＋淡金框）。
 *             2. button() → 主按鈕＝漆木金框；一般＝淡框深字；不能按＝淡色。
 *             3. 其他直接寫在各頁的顏色（文字、底塊、框線）把明暗反過來（保留色相）：
 *                淺色字→深色字、深色底塊→淺色底塊，原本深底淺字的頁面不用逐頁改也能放在和紙上。
 *           ・raw()：裝備格、圖示等要維持深底的地方，暫停換色。
 *           ・外框（左欄、頂列）不換色，維持墨色。
 * 效能    : 只在選單開啟時、畫內容區那段才掛上換色；換色結果有快取。遊戲畫面完全不經過這裡。
 * 依賴    : 00_core（G.ctx／G.rr／G.txt）、08_menu（M.hits）
 */
G.MOD(1730, '188_uiv2', (function () {
  'use strict';
(function () {
  const ctx = G.ctx, M = G.MENU; if (!ctx || !M) return;
  const UV = G.UIV2 = { on: 0, raw: 0 };

  /* ---------- 換色：HSL 明度反轉（保留色相、飽和度） ---------- */
  const cache = new Map();
  function parse(c) {
    let m = /^#([0-9a-f]{3,8})$/i.exec(c);
    if (m) { let h = m[1]; if (h.length === 3 || h.length === 4) h = h.split('').map(x => x + x).join('');
      const n = parseInt(h.slice(0, 6), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255, h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1]; }
    m = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(c);
    if (m) return [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]];
    return null; }
  function inv(c) {
    if (typeof c !== 'string') return c; if (UV.skin) { const k = UV.skin.map(c); if (k !== undefined) return k; } let v = cache.get(c); if (v !== undefined) return v;
    const p = parse(c.trim()); if (!p) { cache.set(c, c); return c; }
    let [r, g, b, a] = p; r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0, l = (mx + mn) / 2;
    if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
    if (l < 0.2 && a > 0.55) { v = 'rgba(120,88,48,' + (0.10 + 0.06 * (1 - l / 0.2)).toFixed(2) + ')'; cache.set(c, v); return v; }   // 深色底塊 → 和紙上的淡褐底
    l = 1 - l; if (l < 0.5) l = Math.max(0.1, l * 0.92);   // 淺字變深字時再壓暗一點，和紙上比較清楚
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p2 = 2 * l - q;
    const f = t => { t = t < 0 ? t + 1 : t > 1 ? t - 1 : t; return t < 1 / 6 ? p2 + (q - p2) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p2 + (q - p2) * (2 / 3 - t) * 6 : p2; };
    const R = s ? f(h + 1 / 3) : l, Gc = s ? f(h) : l, B = s ? f(h - 1 / 3) : l;
    v = 'rgba(' + Math.round(R * 255) + ',' + Math.round(Gc * 255) + ',' + Math.round(B * 255) + ',' + (+a.toFixed(3)) + ')'; cache.set(c, v); return v; }
  UV.inv = inv;
  /* 文字：單純明度反轉（深字底塊規則不套用在字上，深色牌子上的深字會變淺字） */
  const tcache = new Map();
  function invT(c) { if (typeof c !== 'string') return c; let v = tcache.get(c); if (v !== undefined) return v; const p = parse(c.trim()); if (!p) { tcache.set(c, c); return c; }
    const [r, g, b, a] = p, l = (Math.max(r, g, b) + Math.min(r, g, b)) / 510; v = l < 0.2 ? 'rgba(' + [r, g, b].map(q => Math.round(255 - (255 - q) * 0.12)).join(',') + ',' + a + ')' : inv(c); tcache.set(c, v); return v; }
  const txt0 = G.txt; G.txt = function (t, x, y, s, col, al, font, w) { if (!UV.on || UV.raw) return txt0(t, x, y, s, col, al, font, w); UV.raw++; try { return txt0(t, x, y, s, invT(col), al, font, w); } finally { UV.raw--; } };

  /* ---------- 掛上／拿掉換色（只掛在主畫布這一個 ctx） ---------- */
  const P = CanvasRenderingContext2D.prototype, dF = Object.getOwnPropertyDescriptor(P, 'fillStyle'), dS = Object.getOwnPropertyDescriptor(P, 'strokeStyle');
  UV.begin = function () { if (UV.on++) return;
    Object.defineProperty(ctx, 'fillStyle', { configurable: true, get() { return dF.get.call(this); }, set(v) { dF.set.call(this, UV.raw ? v : inv(v)); } });
    Object.defineProperty(ctx, 'strokeStyle', { configurable: true, get() { return dS.get.call(this); }, set(v) { dS.set.call(this, UV.raw ? v : inv(v)); } }); };
  UV.end = function () { if (UV.on <= 0) return; if (--UV.on) return; delete ctx.fillStyle; delete ctx.strokeStyle; UV.raw = 0; };
  UV.run = function (f) { UV.begin(); try { return f(); } finally { UV.end(); } };
  UV.rawRun = function (f) { UV.raw++; try { return f(); } finally { UV.raw--; } };

  /* ---------- 和紙紋 ---------- */
  let pat = null;
  function washi() { if (pat) return pat; const c = document.createElement('canvas'); c.width = c.height = 160; const x = c.getContext('2d');
    x.fillStyle = '#efe5d0'; x.fillRect(0, 0, 160, 160); let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 900; i++) { x.fillStyle = 'rgba(110,80,45,' + (0.03 + rnd() * 0.06).toFixed(3) + ')'; x.fillRect(rnd() * 160, rnd() * 160, 1 + rnd(), 1 + rnd()); }
    for (let i = 0; i < 26; i++) { x.strokeStyle = 'rgba(120,90,50,' + (0.04 + rnd() * 0.05).toFixed(3) + ')'; x.lineWidth = 0.6; x.beginPath(); const y0 = rnd() * 160, x0 = rnd() * 160, L = 20 + rnd() * 50;
      x.moveTo(x0, y0); x.quadraticCurveTo(x0 + L / 2, y0 + (rnd() - 0.5) * 6, x0 + L, y0 + (rnd() - 0.5) * 4); x.stroke(); }
    pat = ctx.createPattern(c, 'repeat'); return pat; }
  UV.INK = '#2a1d10'; UV.SUB = '#4a3726'; UV.DIM = '#8a765e'; UV.RED = '#b8442f';

  /* ---------- 元件 ---------- */
  UV.skin = null;   /* r3.827.0：水墨外框裡的頁面用墨筆元件（438 IP.fitIn 掛上，畫完拿掉） */
  UV.card = function (x, y, w, h) { if (UV.skin) return UV.skin.card(x, y, w, h); UV.rawRun(() => { G.rr(x, y, w, h, 8); ctx.fillStyle = '#efe5d0'; ctx.fill(); ctx.fillStyle = washi(); ctx.fill();
    ctx.strokeStyle = 'rgba(176,138,74,.55)'; ctx.lineWidth = 1; G.rr(x + .5, y + .5, w - 1, h - 1, 8); ctx.stroke(); }); };
  function lacquer(x, y, w, h, r) { const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#6a3a1e'); g.addColorStop(1, '#3e2112');
    G.rr(x, y, w, h, r); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#c9a24e'; ctx.lineWidth = 1; G.rr(x + .5, y + .5, w - 1, h - 1, r); ctx.stroke();
    ctx.fillStyle = 'rgba(255,220,160,.18)'; ctx.fillRect(x + r, y + 1.5, w - 2 * r, 1); }
  UV.lacquer = (x, y, w, h, r) => UV.skin ? UV.skin.lacquer(x, y, w, h, r) : UV.rawRun(() => lacquer(x, y, w, h, r || 6));
  UV.button = function (x, y, w, h, label, f, kind) { const main = kind === 'main', off = kind === 'off'; if (UV.skin) return UV.skin.button(x, y, w, h, label, off ? null : f, kind);
    UV.rawRun(() => { if (main) lacquer(x, y, w, h, 6);
      else { G.rr(x, y, w, h, 6); ctx.fillStyle = off ? '#ddd1b9' : '#eadfc7'; ctx.fill(); /* 不透明：深底或和紙上都看得清楚 */ ctx.strokeStyle = off ? 'rgba(90,60,30,.18)' : 'rgba(90,60,30,.42)'; ctx.lineWidth = 1; G.rr(x + .5, y + .5, w - 1, h - 1, 6); ctx.stroke(); }
      const F0 = G.FS; G.FS = () => 1; try { ctx.font = `700 13px ${G.FONT}`; let t = String(label); while (t.length > 1 && ctx.measureText(t).width > w - 8) t = t.slice(0, -1); G.txt(t, x + w / 2, y + h / 2 + 1, 13, main ? '#fff3d6' : off ? '#a8977f' : UV.INK, 'center', G.FONT, 700); } finally { G.FS = F0; } });   /* 按鈕字固定中字，太長就縮短，不擠出框 */
    if (!off && f) M.hits.push({ x, y, w, h, f }); };
  /* 斑馬條：第 i 列（偶數列加淡底） */
  UV.zebra = function (i, x, y, w, h) { if (UV.skin) return UV.skin.zebra(x, y, w, h); if (i % 2) return; UV.rawRun(() => { ctx.fillStyle = 'rgba(120,88,48,.10)'; G.rr(x, y, w, h, 4); ctx.fill(); }); };
})();
/* 店舖等頁面中途開啟換色時，畫完一定收掉 */
(function () { const M = G.MENU, UV = G.UIV2; if (!M || !UV) return; const md = M.draw; M.draw = function () { const n0 = UV.on, FS0 = G.FS; try { return md.apply(this, arguments); } finally { while (UV.on > n0) UV.end(); G.FS = FS0; } };   /* 頂列暫時固定字級：出錯也一定還原 */ })();
/* ---------- 能力拆成 本身／裝備／合計（水墨「詳細能力」441 用） ---------- */
(function () {
  const UV = G.UIV2; if (!UV) return;
  const KN = { hp: '生命', atk: '攻擊', def: '防禦', crit: '會心率', critD: '會心傷害', spd: '移動速度', cdr: '冷卻縮減', ls: '吸血', mf: '寶物發現', gf: '金錢加成', dr: '受傷減免', res: '全抗' }, PCT = { crit: 1, critD: 1, spd: 1, cdr: 1, ls: 1, mf: 1, gf: 1, dr: 1, res: 1 };
  let SP = null; function split() { const R = G.RPG, S = R.S; if (SP && SP.S === S) return SP; const d = R.d(), H = G.H, hp = H.hp, eq = d.eq; let base = {};
    try { d.eq = {}; R.recalc(); base = Object.assign({}, R.S); } catch (x) {} finally { d.eq = eq; R.recalc(); H.hp = Math.min(H.hpMax, hp); } SP = { S: R.S, base, tot: R.S }; return SP; }
  const fmt = (k, v) => (PCT[k] ? (+v).toFixed(v % 1 ? 1 : 0) + '%' : String(Math.round(v)));
  UV.heroStat = () => ({ sp: split(), KN, fmt });   /* r3.827.0：水墨「詳細能力」（441）用 */
})();
/* ---------- 對話打開的整頁（轉生、好感、兌換、再戰…）：438 IP.open 開，畫面全部交給水墨外框 ---------- */
(function () {
  const M = G.MENU, UV = G.UIV2; if (!M || !UV) return;
  UV.npc = null;
  UV.openNpc = o => { M.shop = null; M.show(); UV.npc = o; UV.dd = null; M.scroll.npcL = 0; M.scroll.npcR = 0; };
  const md = M.draw; M.draw = function () { const o = UV.npc; if (!o) return md.apply(this, arguments); if (!M.open) { UV.npc = null; return md.apply(this, arguments); } return G.INKP.frame(o.ink); };
  const cl = M.close; M.close = function () { const o = UV.npc; if (o) UV.npc = null; const r = cl.apply(this, arguments); if (o && o.onClose) try { o.onClose(); } catch (e) {} return r; };
})();
/* ---------- 選項小窗：水墨頁的下拉（441 popup 開）；太長自動分欄，不會超出畫面 ---------- */
(function () {
  const ctx = G.ctx, M = G.MENU, UV = G.UIV2; if (!M || !UV) return; const fs = () => G.FS();
  UV.dd = null;   /* { x, y, w, h, items, cur, set } */
  function draw() { const D = UV.dd, IH = Math.max(30, 28 * fs()), LW = G.LW, LH = G.LH, SU = G.SUMI, n = D.items.length, per = Math.max(1, Math.floor((LH - 40) / IH)), nc = Math.ceil(n / per), rows = Math.ceil(n / nc);
    const cw = Math.min((LW - 40) / nc, Math.max(D.w, 120 * fs(), ...D.items.map(t => SU.wd(t, 14) + 40))), w = cw * nc, ph = rows * IH + 16, below = D.y + D.h + 3, py = below + ph <= LH - 6 ? below : Math.max(6, D.y - ph - 3), px = Math.max(8 + G.SAFE.l, Math.min(D.x, LW - w - 8 - G.SAFE.r));
    M.hits = [{ x: 0, y: 0, w: LW, h: LH, f: () => { UV.dd = null; } }, { x: px, y: py, w, h: ph, f: () => {} }]; M.area = [];
    ctx.fillStyle = '#1B1815'; G.rr(px - 1, py + 3, w + 2, ph - 6, 6); ctx.fill(); SU.block(px - 8, py - 4, w + 16, ph + 8);   /* 先墊實色，底下的字不會透出來 */
    D.items.forEach((t, i) => { const x = px + Math.floor(i / rows) * cw, y = py + 8 + (i % rows) * IH, on = i === D.cur; if (on) SU.red(x + 2, y + 1, cw - 4, IH - 2); else if (i % rows) { ctx.fillStyle = 'rgba(255,240,208,.14)'; ctx.fillRect(x + 12, y, cw - 24, 1); }
      SU.fit(t, x + 18, y + IH / 2 + 1, cw - 32, 14, on ? '#FFF0D0' : '#E9DCC0'); M.hits.push({ x, y, w: cw, h: IH, f: () => { UV.dd = null; D.set(i); } }); }); }
  const md = M.draw; M.draw = function () { const r = md.apply(this, arguments); if (UV.dd && M.open) try { draw(); } catch (e) { console.warn('dd', e); UV.dd = null; } return r; };
  const sh = M.show; M.show = function () { UV.dd = null; return sh.apply(this, arguments); };
  const cl = M.close; M.close = function () { if (UV.dd) { UV.dd = null; return; } return cl.apply(this, arguments); };
})();
/* r3.275.1：軍奉行軍備視窗最後畫（蓋過小地圖等 HUD） */
(function () { const u0 = G.UI && G.UI.draw; if (!u0) return; G.UI.draw = function () { const r = u0.apply(this, arguments); try { if (G.KASSEN && G.KASSEN.late) G.KASSEN.late(); } catch (e) { console.warn('kz late', e); } return r; }; })();
}));
