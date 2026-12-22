/* ==========================================================================
 * 神諭之地 重製版 — 17_menu2.js
 * Version : r3.829.0  (2026-12-23)　程式打包成四包；舊選單與舊戰鬥介面刪除；橫幅、提示框、名牌、地名、區域等級、招名、練習卡、下拉小窗改水墨；補回夥伴信物
 * 舊版    : r3.827.0  (2026-12-22)　劇情模式水墨介面：對話框、選單、店舖、圖鑑、合戰面板；城內縮放移動修正；百鬼夜行兩隻快妖會停下喘氣
 * 舊版    : r3.667.0  (2026-12-11)　任務頁重排：頂列類型（全部／主線／支線／委託／可接／已完成）、章節選單（預設本章、可選各章與全部、標未完成數）、指引設定收進選單；左清單（追蹤置頂、類型色標、目標＋進度條、地點）＋前面章節未完成可展開；右詳情（說明、步驟、地點、獎勵、追蹤鍵；主線目標是支線時可跳過去）。左欄「武器」改「技能」、可上下滑動、系統上方加「圖鑑」（妖怪・人物）
 * 舊版    : r3.291.1  (2026-12-01)　任務頁也用膠囊分頁
 * 舊版    : r3.286.1  (2026-12-01)　測試、設定的分頁改成一排膠囊（店舖同款），放不下先縮字、再用左右箭頭翻
 * 舊版    : r3.286.0  (2026-12-01)　測試、設定的頂列下拉標籤叫「分頁」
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
  const ctx = G.ctx, M = G.MENU;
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
  const show0 = M.show; M.show = function (tab) { show0.call(this); M.hub = 1; if (typeof tab === 'number') { M.hub = 0; const n = M.TABS[tab]; groups().forEach((g, i) => g[1].forEach((s, j) => { if (s[1] === n) { M.grp = i; M.sub[i] = j; } })); } };
  M.goto = function (page) { M.hub = 0; groups().forEach((g, i) => g[1].forEach((s, j) => { if (s[1] === page) { M.grp = i; M.sub[i] = j; } })); };

  /* r3.827.0：選單外框全部改水墨（441_ink_menu）：這裡只留分組、分頁資料；M.hub＝主選單（七個入口） */
  M.groupsNow = groups; M.sysTap = sysTap; M.draw = function () { G.INKP.frame(G.INKP.menu); };

  /* ---------- 按鍵配置 ---------- */
  if (!M.TABS.includes('按鍵')) M.TABS.push('按鍵');
})();
