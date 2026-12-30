/* ==========================================================================
 * 神諭之地 重製版 — 00_core.js
 * Version : r3.861.0  (2026-12-29)　新鏡頭用到全部地圖（第 2～12 章、探索、任務、副本、外傳、守護之龍、終章；城鎮用等比例縮小）；橋的前排欄杆會遮住人、不能站在欄杆上；地面斜線不再有鋸齒、地圖兩端不再有對稱花紋；59 張地圖改名；秘傳的黑幕、月亮、落日、光柱不再被壓扁或錯位，鏡頭拉遠不再露出黑邊
 * 舊版    : r3.859.0  (2026-12-29)　天下爭霸：三女神拆成三名武將、半身像換大圖、頭像方向、大型武將合戰大小、研究數量照研究所等級、談判重做（可要地、要名物）
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.839.0  (2026-12-25)　天下爭霸：合戰高潮（突入、擊破、總攻、潰逃）與電腦指揮、士氣與城牆調整、戰前戰術；玩測報告修正；浪人來訪、具申提案人輪替；探索戰報、盟約到期、委任保留金；本丸升級鷹架
 * 舊版    : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
 * 舊版    : r3.832.0  (2026-12-23)　戰鬥成長改制（裝備點數、會心、修練、武技係數）；白丸護衛改頭目減傷；困難以上舊章節敵人跟上主角等級；傷害數字重新設計；圖鑑補齊外傳與守護之龍；四套舊外觀換 400px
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
 * 說明    : 核心——設定、畫面比例（寬度隨螢幕延伸＝任何比例滿版；高度：手機 390，平板、電腦見 G.resize）、固定 60Hz 主迴圈、
 *           繪圖小工具、存檔（開機讀 1 次，之後只在換場景／對話結束時合併寫入，避免頻繁讀寫）。
 * ========================================================================== */
'use strict';
window.G = {
  VER: 'r3.868.0',
  LH: 390, LW: 844, DPR: 1, DEV: 'phone', SAFE: { t: 0, r: 0, b: 0, l: 0 },
  HERO_H: 64,                                      // 主角身高＝64 背景像素（約古社門高）＝比例尺基準
  ZOOMS: [{ n: '遠', vis: 442 }, { n: '中', vis: 340 }, { n: '近', vis: 190 }]   /* r3.168.0：近再拉近約 13%（255→222）　r3.299.1：再拉近約 15%（222→190） */,   // r3.19.2：三段再拉近 15%
  FONT: '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif',
  FONT_S: '"Noto Serif TC","Songti TC",serif',
  C: { ink: '#f3e8d2', sub: '#cdbfa6', gold: '#e3c27a', red: '#d8503c', panel: 'rgba(16,10,14,.86)', dim: 'rgba(243,232,210,.45)' },
  mode: 'load', t: 0, cv: null, ctx: null, IMG: {}, D: null
};
(function () {
  const cv = G.cv = document.getElementById('cv'), ctx = G.ctx = cv.getContext('2d');
  /* r3.831.0：裝置分三種——電腦（主要用滑鼠）、平板（觸控、短邊 600 以上）、手機。
   * 畫面高 LH：手機 390（不變）；平板＝讓寬度至少 844（跟手機同一套排版，不再整個放大）；電腦＝視窗高 ÷1.3，介於 390～560，視窗太窄時一樣保住 844 寬。
   * 設定「介面大小」只在平板、電腦出現：小＝看到更多、字較小；大＝相反。 */
  const devOf = (w, h) => { let fine = false; try { fine = matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) {} return fine ? 'pc' : Math.min(w, h) >= 600 ? 'tab' : 'phone'; };
  const lhOf = (w, h) => { if (G.DEV === 'phone') return 390; const fit = 844 * h / w, D = (G.SAVE && G.SAVE.data) || {}, k = [1.15, 1, 0.87][D.uis === undefined ? 1 : D.uis] || 1; return Math.round(Math.max(390, Math.min(900, (G.DEV === 'pc' ? Math.max(Math.min(560, h / 1.3), fit) : fit) * k))); };
  /* 視角（0 遠、1 中、2 近）：平板、電腦另外記，沒調過時預設「中」；手機照舊 */
  G.ZI = () => { const D = G.SAVE.data; return G.DEV === 'phone' ? D.zoom : D.zoomL !== undefined ? D.zoomL : D.zoom === 2 ? 1 : D.zoom; };
  G.setZI = i => { G.SAVE.data[G.DEV === 'phone' ? 'zoom' : 'zoomL'] = Math.max(0, Math.min(2, i)); G.SAVE.markDirty(); };
  G.resize = function () {
    const gq = G.SAVE && G.SAVE.data && G.SAVE.data.gfx !== undefined ? G.SAVE.data.gfx : 2;   /* r3.309.0：畫質 高 2／中 1／低 0 */
    const w = window.innerWidth, h = window.innerHeight, own = G.SAVE && G.SAVE.data && G.SAVE.data.gfx !== undefined; G.DEV = devOf(w, h); G.LH = lhOf(w, h);
    G.DPR = Math.min(G.DEV === 'tab' && !own ? 1.5 : [1, 1.5, 2][gq] || 2, window.devicePixelRatio || 1, G.DPRCAP || 9);   /* 平板像素是手機的 3 倍：沒自己調過畫質時先用 1.5 倍 */   /* r3.350.0：手機自動畫質 2 級起 DPRCAP＝1.25 */ G.FXK = [0.35, 0.6, 1][gq] || 1;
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
  G.wrap = (t, maxW) => { const out = []; let line = ''; for (const ch of t) { if (ch === ' ' && !line && out.length) continue; if (ch === '\n') { out.push(line); line = ''; continue; } if (ctx.measureText(line + ch).width > maxW) { let n = '，。、！？；：）」』…—・％,.'.includes(ch) ? 1 : 0; while (n && n < line.length - 1 && '，。、！？；：）」』…—'.includes(line[line.length - n])) n++; while (n && n < line.length - 1 && n < 12 && /[0-9A-Za-z.,%]/.test(line[line.length - n]) && /[0-9A-Za-z.,%+\-−]/.test(line[line.length - n - 1])) n++;   /* 標點帶下去的字是數字：整個數字一起帶 */   /* r3.831.0：連續標點（」。）一起帶下去，不會變成標點開頭 */ if (!n && /[隊名回金糧木石鐵級點城區人座次年波天萬格秒層項處路]/.test(ch)) { const m = /(?:^|[^0-9.,])([+\-−×]?[0-9][0-9.,]*%?\s?)$/.exec(line); if (m && m[1].length < line.length - 1) n = m[1].length; }   /* 數字跟單位（10 隊）不拆成兩行 */ if (!n && /[0-9A-Za-z.%]/.test(ch)) { let k = 0; while (k < line.length - 1 && k < 10 && /[0-9A-Za-z.,%+\-−]/.test(line[line.length - 1 - k])) k++; if (k && k < line.length - 1) n = k; }   /* r3.825：數字、英文不從中間斷行（原本「金 40／0。」） */ while (line.length > n + 1 && '「『（'.includes(line[line.length - n - 1])) n++; if (n && line.length > n) { out.push(line.slice(0, -n)); line = line.slice(-n) + ch; } else { out.push(line); line = ch; } } else line += ch; }   /* r3.279.0：標點不放行首，把前一個字帶下去；r3.283.0：開引號不放行尾 */ if (line) out.push(line); return out; };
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
    newGame() { const o = this.data || {}; this.data = this.fresh(); for (const k of ['zoom', 'zoomL', 'uis', 'textSpeed', 'font', 'bgm', 'sfx', 'gfx']) if (o[k] !== undefined) this.data[k] = o[k]; this.dirty = true; this.flush(); },
    markDirty() { this.dirty = true; },
    flush() { if (G.TK && G.TK.LIVE && G.TK.LIVE.on) return true; if (!this.dirty || !this.data) return true;   /* 天下爭霸的仗（430）：沙盒存檔不寫入 */ try { localStorage.setItem(KEY, JSON.stringify(this.data)); this.dirty = false; return true; } catch (e) { return false; } }
  };
  window.addEventListener('pagehide', () => G.SAVE.flush());
  document.addEventListener('visibilitychange', () => { if (document.hidden) G.SAVE.flush(); });

  /* r3.830.0：單一網站上限 1 GB，外傳／終章的角色動作圖與背景音樂放在第二個倉庫 oracle-land-assets（同一個主機，路徑一樣）。
   * 規則只寫在這裡；sw.js、tools/check_far.py、tools/rel.sh 讀同一條。新的外傳／終章動作圖放第二個倉庫的 a/p/。 */
  const FAR_RE = /^a\/(?:bgm\/|p\/[a-z0-9]+_(?:sz|ol|gd|vp|ts)[_.0-9][^\/]*\.webp$)/;
  G.far = p => FAR_RE.test(p) ? '../oracle-land-assets/' + p : p;
  /* r3.458.0：素材長期快取（sw.js：依檔案內容雜湊存在本機，沒改的素材換版也不重新下載；只管 a/、pk/ 的素材） */
  try { if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {}
  /* ---------- 主迴圈：固定 60Hz 邏輯、每個畫面幀繪製 1 次 ---------- */
  let last = 0, acc = 0;
  G.start = function () {
    const frame = ts => { requestAnimationFrame(frame); if (!last) last = ts; acc += Math.min(100, ts - last); last = ts;   /* 先排下一幀：任何錯誤都不會讓主迴圈停掉（停掉＝整片黑畫面） */
      try { while (acc >= 1000 / 60) { G.t++; G.step(); acc -= 1000 / 60; } } catch (e) { acc = 0; G.crash(e, 'step'); }
      try { ctx.setTransform(cv.width / G.LW, 0, 0, cv.height / G.LH, 0, 0); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; G.render(); } catch (e) { G.crash(e, 'render'); }
      if (G.ERRN && G.t - errT < 600 && /test\.html/.test(location.pathname)) {   /* r3.829：錯誤列只在測試頁顯示，正式版只記錄 */  try { ctx.setTransform(cv.width / G.LW, 0, 0, cv.height / G.LH, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, G.LH - 16, G.LW, 16); ctx.fillStyle = '#e8c070'; ctx.font = '10px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(G.ERRS.slice(0, 160), 6, G.LH - 8); } catch (e) {} } };
    /* 錯誤：記下來（localStorage shinyu_lasterr）、畫面底部一行顯示；同一處連續出錯就自動救回（合戰→撤退回天下爭霸；天下爭霸→關面板回大地圖） */
    let errRun = 0, errT = 0;
    /* 打包版（b/*.js）的行號換回原始檔名與行號（tools/bundle.js 附的 G.BMAP） */
    const srcOf = t => t.replace(/b\/(\w+)\.js[^:)]*:(\d+)/, (m, p, n) => { const L = (G.BMAP || {})[p]; if (!L) return m; let q = null; for (const r of L) if (r[0] <= +n) q = r; else break; return q ? 'js/' + q[1] + ':' + (n - q[0] + 1) : m; });
    G.crash = function (e, where) { const msg = where + ': ' + ((e && e.message) || e) + ' @ ' + String((e && e.stack) || '').split('\n').slice(1, 4).map(x => srcOf(x.trim().replace(/https?:\/\/[^/]+\//, ''))).join(' < ');
      if (G.t - errT > 5) errRun = 0; errT = G.t; errRun++; G.ERRN = (G.ERRN || 0) + 1; G.ERRS = msg; if (G.ERRN < 4) console.error(msg);
      try { localStorage.setItem('shinyu_lasterr', G.VER + ' ' + new Date().toISOString() + ' ' + msg); } catch (e2) {}
      if (errRun === 30) { try { const TK = G.TK; if (TK && TK.LIVE && TK.LIVE.on) TK.LIVE.abort(); else if (G.mode === 'tenka' && TK && TK.UI) { TK.UI.V.pnl = null; TK.UI.open('world'); } else if (G.UI) G.UI.toast('畫面出錯，已記錄'); } catch (e3) {} errRun = 0; } };
    requestAnimationFrame(frame);
  };
})();
