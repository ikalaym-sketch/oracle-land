/* ==========================================================================
 * 神諭之地 重製版 — 08_menu.js
 * Version : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
 * 舊版    : r3.829.0  (2026-12-23)　程式打包成四包；舊選單與舊戰鬥介面刪除；橫幅、提示框、名牌、地名、區域等級、招名、練習卡、下拉小窗改水墨；補回夥伴信物
 * 舊版    : r3.827.0  (2026-12-22)　劇情模式水墨介面：對話框、選單、店舖、圖鑑、合戰面板；城內縮放移動修正；百鬼夜行兩隻快妖會停下喘氣
 * 舊版    : r3.817.0  (2026-12-20)　天下爭霸戰鬥改用本傳引擎：攻城守城、探索試煉、出征武將全上場、自動作戰、倒下重整、野戰限時
 * 舊版    : r3.816.0  (2026-12-20)　浪人事件 7 種＋神明降臨、妖怪來訪（武將分人／神／妖／獸／器魂）；修練卡片精簡；裝備比較改兩欄；修行之書圖示；天下爭霸的仗（430 TK.LIVE.on）時的判斷
 * 舊版    : r3.806.0  (2026-12-18)　選單按鈕區裁進捲動範圍：捲動後露出一半的列不再蓋住分頁列（道具捲動後按不到素材/勾玉）；裝備比較改兩欄（這件｜差異）：差異帶正負號、1000 以上取整數、變好的排前面、只有一邊有的標新增／失去；數值表底部淡出；分解可得字加深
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
})();
