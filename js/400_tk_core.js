/* ==========================================================================
 * 檔案    : js/400_tk_core.js
 * 版本    : r3.859.0  (2026-12-28)　天下爭霸：三女神拆成三名武將、半身像換大圖、頭像方向、大型武將合戰大小、研究數量照研究所等級、談判重做（可要地、要名物）
 * 舊版    : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
 * 舊版    : r3.826.0  (2026-12-22)　天下爭霸：招式卡與卡面、召喚與隱藏奧義（秘傳試煉）、武將技能分頁、探索用據點自己的地圖與妖怪；電腦後期出兵、買賣；宿場吸引浪人；後期結算與清單畫面加速
 * 舊版    : r3.818.0  (2026-12-21)　武將差事下回合回報（大成功／一般、出發與回報對話）、建設監工、武將成長與等級特性、修練所、同時施工與建築分類、天下爭霸戰鬥數值
 * 舊版    : r3.814.0  (2026-12-20)　天下爭霸 F 期（情報、結局、經濟平衡、援兵、交涉、對話場景、城內生活）；UI 檢查工具與按鈕固定寬；終章頭目戰對話不再重播；守護之龍進圖位置；盟友移速／出手頻率、頭目菁英擊退震飛夥伴盟友；本體對話選項固定寬、掉落名牌不重疊；常駐人物對話範圍；r3.818：武將差事下回合回報、建設監工、成長／特性／修練所、同時施工、兵種數值
 * 說明    : 天下爭霸——模式外殼。首頁「天下爭霸」→ TK.enter()：載入資料 → G.mode＝'tenka' → 選勢力畫面。
 *           09_main 的 G.step／G.render、04_ui 的觸控／滑鼠／鍵盤，遇到 'tenka' 模式一律交給這裡（TK.step／draw／down／move／up／wheel／key）。
 *           存檔：獨立鍵 shinyu_tenka_save（test.html 用 shinyu_tenka_save_test）；_auto 每回合結束自動存一次，另有 _1～_3 三個手動欄。
 *           只在「結束回合」「手動存檔」時寫入，平常不讀寫 localStorage。本傳存檔完全不碰。
 * 依賴    : 00_core、04_ui（G.UI.toast）、09_main（G.toTitle）、401–404、413
 * ========================================================================== */
'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, TST = /test\.html$/i.test(location.pathname || ''), KEY = 'shinyu_tenka_save' + (TST ? '_test' : '');
  TK.TST = TST; TK.KEY = KEY;
  TK.enter = function () {
    G.mode = 'load';
    TK.defer = true;   // 跟玩家有關的仗交給畫面（觀戰／快進）；node 模擬不設＝直接結算
    if (TK.KIT) TK.KIT.load();   // 介面元件圖（背景載，沒載好先用程式畫）
    TK.load().then(() => { TK.S = null; G.mode = 'tenka'; TK.UI.open('sel'); },
      e => { console.warn(e); G.toTitle(); G.UI.toast('天下爭霸資料載入失敗'); });
  };
  TK.exit = function () { TK.S = null; G.toTitle(); };

  /* ---------- 存檔 ---------- */
  TK.save = function (slot) { if (!TK.S) return false;
    try { localStorage.setItem(KEY + '_' + slot, JSON.stringify({ at: Date.now(), S: TK.S })); return true; } catch (e) { console.warn(e); return false; } };
  TK.peek = function (slot) { try { const o = JSON.parse(localStorage.getItem(KEY + '_' + slot) || 'null'); return o && o.S ? { at: o.at, t: o.S.t, pf: o.S.pf } : null; } catch (e) { return null; } };
  TK.restore = function (slot) { try { const o = JSON.parse((localStorage.getItem(KEY + '_' + slot) || 'null').split('命運三女神').join('兀兒德')); if (!o || !o.S || o.S.v !== 1) return false;   /* 舊存檔：三女神原本是一名武將，拆成三名（另外兩名由 412 heroFix 補上） */
    TK.S = o.S; TK.S.F[TK.S.pf].cmd = TK.cmdMax(TK.S.pf); if (TK.v5Fix) TK.v5Fix(); if (TK.techFix) TK.techFix(); if (TK.heroFix) TK.heroFix(); if (TK.dipFix) TK.dipFix(); if (TK.cityFix) TK.cityFix(); return true; } catch (e) { return false; } };

  /* ---------- 回合 ---------- */
  TK.next = function () { let ev; try { ev = TK.endTurn(); } finally { if (TK.JOB) TK.JOB.ai = 0; } if (!ev) { if (!(TK.S.pend && TK.S.pend.length)) G.UI.toast('已到第 50 年，天下爭霸結束'); return null; } TK.save('auto'); return ev; };

  /* ---------- 主迴圈、輸入轉接 ---------- */
  TK.step = () => { if (TK.UI) TK.UI.step(); };
  TK.draw = () => { if (TK.UI) { if (TK.drawIn) TK.drawIn(() => TK.UI.draw()); else TK.UI.draw(); } };
  TK.down = (p, id) => TK.UI && TK.UI.down(p, id);
  TK.move = (p, id) => TK.UI && TK.UI.move(p, id);
  TK.up = (p, id) => TK.UI && TK.UI.up(p, id);
  TK.wheel = (p, dy) => TK.UI && TK.UI.wheel(p, dy);
  TK.key = k => TK.UI && TK.UI.key(k);
})();
