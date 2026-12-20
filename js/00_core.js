/* ==========================================================================
 * 神諭之地 重製版 — 00_core.js
 * Version : r3.817.1  (2026-12-21)　主迴圈防當：出錯不再黑屏，自動救回並記錄
 * 舊版    : r3.817.0  (2026-12-20)　天下爭霸戰鬥改用本傳引擎：攻城守城、探索試煉、出征武將全上場、自動作戰、倒下重整、野戰限時；主迴圈防當：任何錯誤不再讓畫面停成黑屏（記錄、底部顯示 10 秒、連續出錯自動救回）
 * 舊版    : r3.815.0  (2026-12-20)　城防設施（城防頁、點城門、升級修理更換、合戰上場、電腦自動蓋）；談判／登用對話加多；城內事件三效果正式化；城內左側鈕可捲動、城名旗淡出；天下爭霸的仗（430 TK.LIVE.on）時的判斷
 * 舊版    : r3.814.0  (2026-12-20)　天下爭霸 F 期（情報、結局、經濟平衡、援兵、交涉、對話場景、城內生活）；UI 檢查工具與按鈕固定寬；終章頭目戰對話不再重播；守護之龍進圖位置；盟友移速／出手頻率、頭目菁英擊退震飛夥伴盟友；本體對話選項固定寬、掉落名牌不重疊；常駐人物對話範圍
 * 舊版    : r3.812.0  (2026-12-19)　終章：等名額繞圈、包抄、遠程放箭都改看目前目標（盟友），不再一律衝主角
 * 舊版    : r3.806.0  (2026-12-18)　終章盟友會打頭目、會被頭目打、守結界盟友數值重調；選單捲動清單的按鈕不再蓋住分頁列（道具捲動後素材/勾玉按不動）
 * 變更    : r3.17.1 版本號（記憶體回收，修正長時間遊玩後黑屏回首頁）。
 * 變更    : r3.17.0 版本號（鏡頭：地圖預設距離、情境自動鏡頭、移動前導）。
 * 變更    : r3.16.0 版本號（野太刀／薙刀／鎖鎌重做；千本櫻特效）。
 * 變更    : r3.15.0 版本號（錫杖／金棒重做）。
 * 變更    : r3.14.0 版本號（長槍／斧重做）。
 * 變更    : r3.13.0 版本號（鐵砲／和弓重做）。
 * 變更    : r3.12.0 版本號（打刀重做：招式／尺寸／刃線特效）。
 * 變更    : r3.11.1 版本號（祈願石兼歸城、第一章劇情整理、走/跑改時間制）。
 * 變更    : r3.11.0 版本號（兩岸城中心結構、章節開場、下一步導引）。
 * 變更    : r3.10.1 版本號（夥伴跟隨／升階修正、世界頭目宣告制、頭目戰鎖圖）。
 * 變更    : r3.10.0 版本號（夥伴出戰系統、素材包、神社遮擋、開場走位）。
 * 變更    : r3.5.0 版本號（隨機／世界事件、傳送役）。
 * 變更    : r3.4.0 選單開啟時字體 ×1.2（看得更清楚）。
 * 變更    : r3.0.3 視角遠／中／近改為 520／400／300（原中→遠、原近→中、近再拉近）。
 * 變更    : r3.0.2 版本號同時作為素材快取參數（?v=），更新後不會讀到舊圖。
 * 變更    : r2.0.0 字體大小（小／中／大）由 G.FS() 統一縮放 G.txt；存檔加 font、rpg（成長裝備，見 07_rpg）。
 *           r1.1.0 新遊戲起點改為環谷神社（hub_shrine）。
 * 說明    : 核心——設定、畫面比例（高度固定 390、寬度隨螢幕延伸＝任何比例滿版）、固定 60Hz 主迴圈、
 *           繪圖小工具、存檔（開機讀 1 次，之後只在換場景／對話結束時合併寫入，避免頻繁讀寫）。
 * ========================================================================== */
'use strict';
window.G = {
  VER: 'r3.817.1',
  LH: 390, LW: 844, DPR: 1, SAFE: { t: 0, r: 0, b: 0, l: 0 },
  HERO_H: 64,                                      // 主角身高＝64 背景像素（約古社門高）＝比例尺基準
  ZOOMS: [{ n: '遠', vis: 442 }, { n: '中', vis: 340 }, { n: '近', vis: 190 }]   /* r3.168.0：近再拉近約 13%（255→222）　r3.299.1：再拉近約 15%（222→190） */,   // r3.19.2：三段再拉近 15%
  FONT: '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif',
  FONT_S: '"Noto Serif TC","Songti TC",serif',
  C: { ink: '#f3e8d2', sub: '#cdbfa6', gold: '#e3c27a', red: '#d8503c', panel: 'rgba(16,10,14,.86)', dim: 'rgba(243,232,210,.45)' },
  mode: 'load', t: 0, cv: null, ctx: null, IMG: {}, D: null
};
(function () {
  const cv = G.cv = document.getElementById('cv'), ctx = G.ctx = cv.getContext('2d');
  G.resize = function () {
    const gq = G.SAVE && G.SAVE.data && G.SAVE.data.gfx !== undefined ? G.SAVE.data.gfx : 2;   /* r3.309.0：畫質 高 2／中 1／低 0 */
    G.DPR = Math.min([1, 1.5, 2][gq] || 2, window.devicePixelRatio || 1, G.DPRCAP || 9);   /* r3.350.0：手機自動畫質 2 級起 DPRCAP＝1.25 */ G.FXK = [0.35, 0.6, 1][gq] || 1;
    const w = window.innerWidth, h = window.innerHeight;
    G.LW = Math.max(520, Math.round(G.LH * w / h));
    cv.width = Math.round(w * G.DPR); cv.height = Math.round(h * G.DPR);
    const cs = getComputedStyle(document.documentElement), k = G.LH / h, v = n => (parseFloat(cs.getPropertyValue(n)) || 0) * k;
    G.SAFE = { t: v('--sat'), r: v('--sar'), b: v('--sab'), l: v('--sal') };
    G.UI && G.UI.layout();
  };
  window.addEventListener('resize', G.resize);

  /* ---------- 繪圖工具 ---------- */
  G.rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); };
  G.FS = () => [0.9, 1, 1.18][(G.SAVE.data && G.SAVE.data.font !== undefined) ? G.SAVE.data.font : 1] * (G.MENU && G.MENU.open ? 1.2 : G.mode === 'tenka' ? 1.15 : 1);   /* 天下爭霸字體 ×1.15 */   // 選單內字體 ×1.2
  G.txt = (t, x, y, s, col, al, font, w) => { ctx.font = `${w || 700} ${s * G.FS()}px ${font || G.FONT}`; ctx.textAlign = al || 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = col; ctx.fillText(t, x, y); };
  G.KZA = () => (G.KASSEN && G.KASSEN.on && G.KASSEN) || (G.TK && G.TK.KZ && G.TK.KZ.on && G.TK.KZ) || null;   /* 進行中的合戰：本傳（93）或天下爭霸（431） */
  G.modalOn = () => !!((G.KASSEN && G.KASSEN.menu) || (G.TK && G.TK.KZ && G.TK.KZ.menu) || G.MENU && G.MENU.open);   /* r3.265.0：有浮層時，底下的 HUD 不接觸控 */
  /* r3.266.1：夥伴圖集（p_<id>_<階段>）在任何非戰鬥入口都用出戰時的身高基準 */
  G.partyScale = (key, s) => { const m = typeof key === 'string' && /^p_([a-z]+)_(\d)$/.exec(key), PY = G.PARTY, D = m && PY && PY.DEF && PY.DEF[m[1]]; if (!D || !D.refH) return 0; const h = D.refH({ id: m[1], stg: +m[2] }); return h ? G.HERO_H * D.ratio * s / h : 0; };
  G.hpR = e => (e && e.hpMax > 0 && isFinite(e.hp) ? Math.max(0, Math.min(1, e.hp / e.hpMax)) : 0);   /* r3.265.0：血條比例共用（夾 0～1、無效最大血量回 0） */
  G.veil = a => { ctx.fillStyle = `rgba(8,5,8,${Math.max(0, Math.min(1, a))})`; ctx.fillRect(0, 0, G.LW, G.LH); };
  G.wrap = (t, maxW) => { const out = []; let line = ''; for (const ch of t) { if (ch === '\n') { out.push(line); line = ''; continue; } if (ctx.measureText(line + ch).width > maxW) { let n = '，。、！？；：）」』…—'.includes(ch) ? 1 : 0; while (line.length > n + 1 && '「『（'.includes(line[line.length - n - 1])) n++; if (n && line.length > n) { out.push(line.slice(0, -n)); line = line.slice(-n) + ch; } else { out.push(line); line = ch; } } else line += ch; }   /* r3.279.0：標點不放行首，把前一個字帶下去；r3.283.0：開引號不放行尾 */ if (line) out.push(line); return out; };
  G.inPoly = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  G.backdrop = (img, dark) => { const s = Math.max(G.LW / img.width, G.LH / img.height), w = img.width * s, h = img.height * s; ctx.drawImage(img, (G.LW - w) / 2, (G.LH - h) / 2, w, h); if (dark) G.veil(dark); };

  /* ---------- 存檔：開機讀 1 次；markDirty 後於安全時機合併寫入 ---------- */
  /* r3.753.0：測試頁用獨立存檔（第一次開測試頁時複製正式存檔當起點），測試亂調不會寫回正式存檔 */
  const MAINKEY = 'shinyu_remake_save', TST = /test\.html$/i.test(location.pathname || ''), KEY = TST ? MAINKEY + '_test' : MAINKEY, SV = 1;
  if (TST) try { if (!localStorage.getItem(KEY) && localStorage.getItem(MAINKEY)) localStorage.setItem(KEY, localStorage.getItem(MAINKEY)); } catch (e) {}
  G.SAVEKEY = KEY;
  G.SAVE = {
    data: null, dirty: false,
    fresh() { return { v: SV, scene: 'hub_shrine', x: 0, y: 0, hp: 120, flags: {}, cleared: {}, zoom: 2, textSpeed: 1, font: 1, log: [], rpg: null }; },
    has() { try { return !!localStorage.getItem(KEY); } catch (e) { return false; } },
    backup() { try { const s = localStorage.getItem(KEY); if (s) localStorage.setItem(KEY + '_bak', s); return true; } catch (e) { return false; } },   /* r3.265.0：從頭開始覆寫前的備份 */
    load() { let d = null; try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { d = null; }
      this.data = Object.assign(this.fresh(), d && d.v === SV ? d : {}); return !!d; },
    newGame() { const o = this.data || {}; this.data = this.fresh(); for (const k of ['zoom', 'textSpeed', 'font', 'bgm', 'sfx', 'gfx']) if (o[k] !== undefined) this.data[k] = o[k]; this.dirty = true; this.flush(); },
    markDirty() { this.dirty = true; },
    flush() { if (G.TK && G.TK.LIVE && G.TK.LIVE.on) return true; if (!this.dirty || !this.data) return true;   /* 天下爭霸的仗（430）：沙盒存檔不寫入 */ try { localStorage.setItem(KEY, JSON.stringify(this.data)); this.dirty = false; return true; } catch (e) { return false; } }
  };
  window.addEventListener('pagehide', () => G.SAVE.flush());
  document.addEventListener('visibilitychange', () => { if (document.hidden) G.SAVE.flush(); });

  /* r3.458.0：素材長期快取（sw.js：依檔案內容雜湊存在本機，沒改的素材換版也不重新下載；只管 a/、pk/ 的素材） */
  try { if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {}
  /* ---------- 主迴圈：固定 60Hz 邏輯、每個畫面幀繪製 1 次 ---------- */
  let last = 0, acc = 0;
  G.start = function () {
    const frame = ts => { requestAnimationFrame(frame); if (!last) last = ts; acc += Math.min(100, ts - last); last = ts;   /* 先排下一幀：任何錯誤都不會讓主迴圈停掉（停掉＝整片黑畫面） */
      try { while (acc >= 1000 / 60) { G.t++; G.step(); acc -= 1000 / 60; } } catch (e) { acc = 0; G.crash(e, 'step'); }
      try { ctx.setTransform(cv.width / G.LW, 0, 0, cv.height / G.LH, 0, 0); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; G.render(); } catch (e) { G.crash(e, 'render'); }
      if (G.ERRN && G.t - errT < 600) { try { ctx.setTransform(cv.width / G.LW, 0, 0, cv.height / G.LH, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, G.LH - 16, G.LW, 16); ctx.fillStyle = '#e8c070'; ctx.font = '10px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(G.ERRS.slice(0, 160), 6, G.LH - 8); } catch (e) {} } };
    /* 錯誤：記下來（localStorage shinyu_lasterr）、畫面底部一行顯示；同一處連續出錯就自動救回（合戰→撤退回天下爭霸；天下爭霸→關面板回大地圖） */
    let errRun = 0, errT = 0;
    G.crash = function (e, where) { const msg = where + ': ' + ((e && e.message) || e) + ' @ ' + String((e && e.stack) || '').split('\n').slice(1, 4).map(x => x.trim().replace(/https?:\/\/[^/]+\//, '')).join(' < ');
      if (G.t - errT > 5) errRun = 0; errT = G.t; errRun++; G.ERRN = (G.ERRN || 0) + 1; G.ERRS = msg; if (G.ERRN < 4) console.error(msg);
      try { localStorage.setItem('shinyu_lasterr', G.VER + ' ' + new Date().toISOString() + ' ' + msg); } catch (e2) {}
      if (errRun === 30) { try { const TK = G.TK; if (TK && TK.LIVE && TK.LIVE.on) TK.LIVE.abort(); else if (G.mode === 'tenka' && TK && TK.UI) { TK.UI.V.pnl = null; TK.UI.open('world'); } else if (G.UI) G.UI.toast('畫面出錯，已記錄'); } catch (e3) {} errRun = 0; } };
    requestAnimationFrame(frame);
  };
})();
