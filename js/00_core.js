/* ==========================================================================
 * 神諭之地 — 00_core.js
 * 版本    : r3.894.0  (2027-01-03)　新手教學重做（五個人、選單教學、白丸陪練、鐵心強化）；任務追蹤全部任務共用一套指路；劇情走位被擋住時直接走過去；河童改用水妖叫聲
 * 舊版    : r3.892.0  (2027-01-02)　障礙物（大石、倒樹）放到 86 張地圖，怪掉的東西、要調查的東西不會被擋住；奧丁大廳、奧林匹斯神殿各 12 位士兵，站崗的擋得住人；奧丁坐上王座、宙斯坐著不再跳動；六位新居民（忒亞、卡利俄佩、蘭之助、阿濱、杜若、荷娘）；第一章赤鬼先打完才輪到其他任務；夥伴不再打空氣；看板任務的地圖分散
 * 舊版    : r3.890.0  (2027-01-02)　妖怪在空中用受擊動作並傾斜、連段最後一下把空中的妖怪往後打飛、奧丁大廳與天京新居民三位、地圖障礙物試玩（測試頁開關）
 * 舊版    : r3.889.0  (2027-01-02)　對話、閒聊、站在地圖上的人、物件圖全部用編號對應（半身像不再用名字找）；補人物與物件編號，發佈前檢查漏編號；妖怪與夥伴音效加大、音效大小改在最後輸出調；馬牛不能穿過；宙斯影子；妖怪村樹根；石像之庭三人與碎石；同行的人在場時任務說不到話修好
 * 舊版    : r3.888.0  (2027-01-02)　外傳、守護之龍、終章的物件不能再穿過去，終章 53 張圖重擺物件；終章妖怪縮到跟本傳同級；諸神、德古拉、英靈隊長與天京六位新居民，走動、聊天、名牌跟本傳同一套；士兵會上前打妖怪；西域商人；頭目變身不再被震開打斷
 * 舊版    : r3.887.0  (2027-01-01)　劇情人物都是居民：會走動、互相聊天、跟蒼真一來一往；同一個人不再出現兩個；人會找路，不走到水面、不穿過房子；河岸町可走範圍重做
 * 說明    : 核心：設定、主迴圈、存檔、共用小工具、素材與動畫圖集載入、記憶體回收
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *              0　00_core
 *             10　12_anim
 *             20　01_assets
 *            590　57_mem
 * ========================================================================== */
/* ■ 00_core（最先執行，不排隊）
 * 說明    : 核心——設定、畫面比例（寬度隨螢幕延伸＝任何比例滿版；高度：手機 390，平板、電腦見 G.resize）、固定 60Hz 主迴圈、
 *           繪圖小工具、存檔（開機讀 1 次，之後只在換場景／對話結束時合併寫入，避免頻繁讀寫）。
 */
'use strict';
window.G = {
  VER: 'r3.894.0',
  LH: 390, LW: 844, DPR: 1, DEV: 'phone', SAFE: { t: 0, r: 0, b: 0, l: 0 },
  HERO_H: 64,                                      // 主角身高＝64 背景像素（約古社門高）＝比例尺基準
  ZOOMS: [{ n: '遠', vis: 442 }, { n: '中', vis: 340 }, { n: '近', vis: 190 }]   /* r3.168.0：近再拉近約 13%（255→222）　r3.299.1：再拉近約 15%（222→190） */,   // r3.19.2：三段再拉近 15%
  FONT: '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif',
  FONT_S: '"Noto Serif TC","Songti TC",serif',
  C: { ink: '#f3e8d2', sub: '#cdbfa6', gold: '#e3c27a', red: '#d8503c', panel: 'rgba(16,10,14,.86)', dim: 'rgba(243,232,210,.45)' },
  mode: 'load', t: 0, cv: null, ctx: null, IMG: {}, D: null
};
/* 共用小工具：每個檔都從這裡拿，不再各抄一份 */
G.FN = {
  flags: () => G.SAVE.data.flags,   // 存檔旗標
  save: () => G.SAVE.data,   // 存檔資料
  dirty: () => G.SAVE.markDirty(),   // 標記存檔要寫入
  rpg: () => G.RPG.d(),   // 主角養成資料
  hh: () => G.HERO_H,   // 主角身高（像素）
  depth: y => G.SC.depth(y),   // 這個高度的遠近縮放
  hhAt: y => G.HERO_H * G.SC.depth(y),   // 這個高度的主角身高
  say: (who, text) => ({ who, text }),   // 一句台詞
  nar: t => ({ who: '', text: t }),   // 一句旁白
  act: fn => ({ do: fn }),   // 對話中間要做的事
  rnd: (a, b) => a + Math.random() * (b - a),   // a～b 之間隨機
  pick: a => a[Math.floor(Math.random() * a.length)],   // 隨機挑一個
  clamp: (v, a, b) => v < a ? a : v > b ? b : v,   // 限制在 a～b
  frames: s => Math.round(s * 60),   // 秒 → 格數
  alive: e => e && e.st !== 'dead' && e.hp > 0,   // 敵人還活著
  unit0: enc => enc.units[0],   // 這場戰鬥的頭目本體
  mapName: id => (G.D.scenes[id] || {}).name || id,   // 地圖名稱
  objImg: n => 'a/p/objs/obj_' + n + '.webp',   // 場景物件圖的位置
  hitstop: n => { G.hitstop = Math.max(G.hitstop || 0, n); },   // 打到時停格
  shake: n => { G.SC.shake = Math.max(G.SC.shake || 0, n); },   // 畫面震動
  dist14: (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 1.4),   // 兩點距離（上下算 1.4 倍）
  dist16: (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 1.6),   // 兩點距離（上下算 1.6 倍）
  ambient: () => (G.AMB ? G.AMB.P() : 1),   // 環境特效的量
  diff: () => (G.GDIFF && G.GDIFF.i ? G.GDIFF.i() : 1),   // 目前難度（第幾級）
  diffMul: () => (G.GDIFF && G.GDIFF.cur ? G.GDIFF.cur() : { hp: 1, atk: 1 }),   // 目前難度的倍率
  moveLv: c => c.a.mvx.lv || 1,   // 這一招的等級
  hitOnce: c => { c.a.mvx.hit = 1; },   // 這一招算打中過
  isDone: id => G.QST.isDone(id),   // 任務做完了沒
  choice: k => G.QST.choice(k),   // 任務裡選過什麼
  ahead: (c, d) => [c.x + c.f * d * c.hh, c.y],   // 角色前方幾個身高
  canvas: (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; },   // 開一張小畫布
};
/* ---------- 資料檔 ----------
 * data/table/<段名>.json＝數值、怪物、地圖等大表；data/text/<檔名>.json＝台詞。打包成 b/data.js，最先載入。
 * ・G.DATA['段名'].表名：大表（遊戲開著的時候只有一份，拿到的就是本體）。
 * ・G.LN('代號')：一段台詞，每次給新的一份。資料檔一句寫成 [說話者, 台詞]，說話者空白＝旁白；有別的欄位時直接寫物件。改台詞只要改資料檔，不用動程式。 */
G.DATA = (window.GDATA || {}).table || {};
G.LN = k => { const L = ((window.GDATA || {}).text || {})[k]; if (!L) { console.error('沒有這段台詞：' + k); return []; } return L.map(r => Array.isArray(r) ? { who: r[0], text: r[1] } : JSON.parse(JSON.stringify(r))); };
/* ---------- 程式段登記 ----------
 * 每個檔放同一個功能的段落；每一段用 G.MOD(順位, 段名, 函式) 登記，全部檔案載完才由 G.MODRUN() 照順位執行。
 * ・新增一段：順位取在它要接的那幾段後面（號碼中間留了 9 個空位）。一段出錯只跳過那一段，記在 LOADERR。
 * ・G.WAIT(函式, 毫秒)：要等別的段落準備好才能接上時用。開機期間用虛擬時間排隊，先後每次都一樣，不受手機快慢影響；開機完就等於 setTimeout。 */
(function () {
  const STEP = 3, STAGE = [3310, 3670];   /* 每段算 3 毫秒；走到這兩個順位（天下爭霸、水墨介面）之前，先把等著的接上 */
  let L = [], Q = [], v = 0, seq = 0, t0 = 0, run = 0; const bad = (n, e) => { (window.LOADERR = window.LOADERR || []).push(n + '：' + (e && e.message)); console.error(n, e); };
  G.MOD = (n, name, fn) => { L.push([n, name, fn]); };
  /* 把到時間的照虛擬時間先後接上 */
  const due = now => { for (;;) { let k = -1; for (let i = 0; i < Q.length; i++) if (Q[i][0] <= now && (k < 0 || Q[i][0] < Q[k][0] || (Q[i][0] === Q[k][0] && Q[i][1] < Q[k][1]))) k = i; if (k < 0) return; const q = Q.splice(k, 1)[0]; v = q[0]; try { q[2](); } catch (e) { bad('G.WAIT', e); } } };
  const pump = () => { const p = performance.now(), now = t0 + p - run; run = p; t0 = now; due(now); if (!Q.length) { Q = null; return; } setTimeout(pump, Math.max(4, Math.min(...Q.map(q => q[0])) - now)); };
  G.WAIT = (fn, ms) => { if (!Q) { setTimeout(fn, ms); return; } Q.push([v + ms, seq++, fn]); };
  G.MODRUN = () => { L.sort((a, b) => a[0] - b[0]); let i = 0;
    for (const [n, name, fn] of L) { while (n >= STAGE[i]) due(STAGE[i++] / 10 * STEP); v = n / 10 * STEP; try { fn.call(window); } catch (e) { bad(name, e); } }
    t0 = L.length * STEP; L = null; run = performance.now(); pump(); };
})();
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
  const FAR_RE = /^a\/(?:bgm\/|az\/(?:b_sz|[a-z0-9]+_(?:ol|gd|vp|ts))[_.0-9]|p\/[a-z0-9]+_(?:sz|ol|gd|vp|ts)[_.0-9][^\/]*\.webp$)/;
  /* r3.881.0：顯示卡用的壓縮圖（a/az/，tools/mk_az.py 做的）放第三個倉庫 oracle-land-az；外傳的、終章頭目的放第二個倉庫，兩邊都留空間 */
  const AZ_RE = /^a\/az\//;
  G.far = p => FAR_RE.test(p) ? '../oracle-land-assets/' + p : AZ_RE.test(p) ? '../oracle-land-az/' + p : p;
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
    const srcOf = t => t.replace(/b\/(\w+)\.js[^:)]*:(\d+)/, (m, p, n) => { const L = (G.BMAP || {})[p]; if (!L) return m; let q = null; for (const r of L) if (r[0] <= +n) q = r; else break; return q ? 'js/' + q[1] + ':' + (n - q[0] + (q[2] || 1)) : m; });
    G.crash = function (e, where) { const msg = where + ': ' + ((e && e.message) || e) + ' @ ' + String((e && e.stack) || '').split('\n').slice(1, 4).map(x => srcOf(x.trim().replace(/https?:\/\/[^/]+\//, ''))).join(' < ');
      if (G.t - errT > 5) errRun = 0; errT = G.t; errRun++; G.ERRN = (G.ERRN || 0) + 1; G.ERRS = msg; if (G.ERRN < 4) console.error(msg);
      try { localStorage.setItem('shinyu_lasterr', G.VER + ' ' + new Date().toISOString() + ' ' + msg); } catch (e2) {}
      if (errRun === 30) { try { const TK = G.TK; if (TK && TK.LIVE && TK.LIVE.on) TK.LIVE.abort(); else if (G.mode === 'tenka' && TK && TK.UI) { TK.UI.V.pnl = null; TK.UI.open('world'); } else if (G.UI) G.UI.toast('畫面出錯，已記錄'); } catch (e3) {} errRun = 0; } };
    requestAnimationFrame(frame);
  };
})();

/* ■ 12_anim
 * 說明    : 逐幀圖集播放器：每格獨立錨點(ax,ay)與毫秒(ms)；分頁圖集依需要載入。
 * 說明    : 圖集索引 a/p/*.json：{pages:[webp…], act:{名:{loop,hit,f:[[sx,sy,w,h,ax,ay,ms,page]],c:合約}}, fx:{…}, refH}
 *           ‧ 單位（unit）＝一把武器／一種敵人／共用特效；每張圖只抓 1 次，記憶體快取。
 *           ‧ 武器最多同時保留 2 把（目前＋上一把），其餘釋放圖片記憶體，避免手機吃滿 RAM。
 *           ‧ 播放：frameAt(rec, ms, durMs) 依原始不等時幀；durMs 可把整段時間縮放到合約長度。
 */
G.MOD(10, '12_anim', (function () {
  'use strict';
  const ctx = G.ctx, BASE = 'a/p/';
  /* ---------- 素材包：小圖合併成 pk/*.wasm，第一次用到才下載整包（瀏覽器快取），圖片從包內切片解碼 ---------- */
  /* r3.666.0：主角調色（黑線 0.02、中間調 0.93、對比 1.02、飽和 0.92、暖 4、紅轉紅棕 10）——離線產生在 a/p/g/，這裡只換讀取路徑；預設開 */
  const HG = G.HGRADE = { re: /^w_(katana|nodachi|naginata|yari|yumi|teppo)$/, on() { try { return localStorage.getItem('ol_hgrade') !== '0'; } catch (e) { return true; } },
    set(v) { try { localStorage.setItem('ol_hgrade', v ? '1' : '0'); } catch (e) {} } };
  const PK = G.PACK = { idx: {}, blobs: {},
    ready: fetch('a/packs.json?v=' + G.VER).then(r => r.ok ? r.json() : {}).catch(() => ({})).then(j => { PK.idx = j; }),
    blob(f) { return PK.blobs[f] || (PK.blobs[f] = fetch(f).then(r => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.blob(); })
      .catch(e => { delete PK.blobs[f]; throw e; })); },
    /* 圖片網址：在包內 → 切片 blob 網址；不在包內 → 原路徑＋版本參數 */
    src(path) { return PK.ready.then(() => { const e = PK.idx[path]; if (!e) return G.far(path) + '?v=' + G.VER;
      return PK.blob(e[0]).catch(() => PK.blob(e[0])).then(b => URL.createObjectURL(b.slice(e[1], e[1] + e[2], 'image/webp'))); }); },
    /* 有顯示卡壓縮版就用（219 AZ）；沒有、不支援、下載失敗 → 丟錯，呼叫的人載 webp */
    az(p, key) { const Z = G.GLR && G.GLR.AZ; if (!Z && document.readyState !== 'complete') return new Promise(r => window.addEventListener('load', r, { once: true })).then(() => PK.az(p, key));   /* 程式還沒全部載完 */ return Z ? Z.ready.then(() => { if (!Z.has(p)) throw 0; return Z.img(p, key); }) : Promise.reject(0); },
    /* 背景預先下載（不解碼）：之後要用的圖所在的包 */
    warm(path) { PK.ready.then(() => { const e = PK.idx[path]; if (e && !PK.blobs[e[0]]) PK.blob(e[0]).catch(() => {}); }); },
    /* 釋放 blob 網址（圖片丟棄時） */
    drop(im) { if (im && im.src && im.src.startsWith('blob:')) URL.revokeObjectURL(im.src); }
  };
  /* r3.641.0：低記憶體手機（讀到 8GB 以下，或讀不到＝iPhone 等）敵人、NPC 圖集解碼後縮成半尺寸（顯示卡與記憶體用量約 1/4）。
   *  座標照舊用原尺寸：圖上記 __hs＝0.5，所有 drawImage 自動把來源範圍 ×0.5（WebGL 層在 219 處理）。設定頁可改 自動／開／關（重開生效） */
  const HSK = /^(e_|n_)/; G.HALF = () => { const v = (G.SAVE && G.SAVE.data && G.SAVE.data.halfres) | 0; if (v === 1) return true; if (v === 2) return false; const m = navigator.deviceMemory || 0; return G.DEV === 'phone' ? m < 8 : m > 0 && m < 4; };   /* r3.831.0：平板、電腦讀不到記憶體（iPad、Safari、Firefox）時用原尺寸，螢幕大縮一半會糊 */
  { const PD = CanvasRenderingContext2D.prototype, d0 = PD.drawImage; PD.drawImage = function (im) { if (im && im.__az) { /* 顯示卡用的壓縮圖畫到一般畫布：讀回要的那一塊 */ const b = arguments, m = b.length, W = im.naturalWidth, H = im.naturalHeight; if (!W) return; const F = m >= 9, sx = F ? b[1] : 0, sy = F ? b[2] : 0, sw = F ? b[3] : W, sh = F ? b[4] : H, g = G.GLR.AZ.grab(im, sx, sy, sw, sh); if (!g) return;
        return F ? d0.call(this, g.c, sx - g.x, sy - g.y, sw, sh, b[5], b[6], b[7], b[8]) : d0.call(this, g.c, 0, 0, W, H, b[1], b[2], m >= 5 ? b[3] : W, m >= 5 ? b[4] : H); }
      const hs = im && im.__hs; if (!hs) return d0.apply(this, arguments); const n = arguments.length, a = arguments;
      if (n >= 9) return d0.call(this, im, a[1] * hs, a[2] * hs, a[3] * hs, a[4] * hs, a[5], a[6], a[7], a[8]); if (n >= 5) return d0.apply(this, a); return d0.call(this, im, a[1], a[2], im.width / hs, im.height / hs); }; }
  function halve(im, key) { if (!HSK.test(key) || !window.createImageBitmap || !G.HALF() || im.naturalWidth < 512) return Promise.resolve(im);
    const W = im.naturalWidth, H = im.naturalHeight; return createImageBitmap(im, { resizeWidth: Math.ceil(W / 2), resizeHeight: Math.ceil(H / 2), resizeQuality: 'medium' }).then(bm => {
      if (bm.width !== Math.ceil(W / 2)) { try { bm.close(); } catch (x) {} return im; }   /* 不支援縮放參數的瀏覽器：照用原圖 */
      bm.__hs = bm.width / W; bm.complete = true; bm.naturalWidth = W; bm.naturalHeight = H; PK.drop(im); im.removeAttribute('src'); return bm; }).catch(() => im); }
  const IMC = new Map();
  const A = G.ANIM = { U: {}, wait: {}, wpnLRU: [], IDX: null,
    /* 載入一個單位：json＋全部分頁（首頁先，其他背景） */
    /* 居民用的圖（r3.888.0）：三女神、希格倫、雅典娜、宙斯、德古拉、英靈隊長的圖在頭目／敵人圖裡。照名單把動作換成居民的動作名稱，之後就是一般居民，不用另外做圖、也不用另外寫畫法。
     * AL[代號]＝{ src 原圖, h 一個主角高是幾 px, act: { 居民動作: 原動作 或 { n 原動作, k 大小倍率, seat:[x,y] 座位對到腳下點的哪裡, hold 座位只鎖到第幾格, ease 站起來（座位慢慢回到腳下）, nz 每格大小拉齊, ms 每格幾毫秒, xf 跟下一格淡入淡出,
     *   pick 只用哪幾格, fit 每一格的 [大小, 右移, 下移]（量過，讓膝蓋和腳不動；座位一律照第 1 格）, up 往上抬幾 px（坐上椅墊） } } } */
    AL: {},
    alias(key, al, s) { const u = { key, al: al.src, of: s, act: {}, refH: al.h, r: al.r || 1, ready: true, pages: s.pages, pg: s.pg, get imgs() { return s.imgs; }, get lu() { return s.lu; }, set lu(v) { s.lu = v; } };
      for (const a in al.act) { const o = typeof al.act[a] === 'string' ? { n: al.act[a] } : al.act[a], c = s.act[o.n]; if (!c) continue; const ar = c.f.map(f => Math.sqrt(f[2] * f[3])), md = ar.slice().sort((p, q) => p - q)[ar.length >> 1]; let tot = 0; for (const f of c.f) tot += f[6] || 66.7; let t = 0;
        u.act[a] = { loop: c.loop, xf: o.xf, f: c.f.map((f0, i) => { const f = f0.slice(), dt = f0[6] || 66.7, e = o.ease ? 1 - Math.min(1, t / tot) : 1; t += dt; const k = (f0[8] || 1) * (o.k || 1) * (o.nz ? md / ar[i] : 1) * (o.fit ? o.fit[i][0] : 1); if (o.fit) { const g = o.fit[i], q0 = o.seat && c.sk && (c.sk[0] || {}).seat; f[8] = k; if (o.ms) f[6] = o.ms; f[4] = f0[4] + (q0 ? q0[0] * (o.k || 1) - o.seat[0] : 0) / k - g[1] * (o.k || 1) / k; f[5] = f0[5] + ((q0 ? q0[1] * (o.k || 1) - o.seat[1] : 0) - g[2] * (o.k || 1) + (o.up || 0)) / k; if (f.length < 8) f[7] = 0; return f; } const q = o.seat && c.sk && (c.sk[o.hold === undefined ? i : Math.min(i, o.hold)] || {}).seat; if (f.length < 8) f[7] = 0; f[8] = k; if (o.ms) f[6] = o.ms; if (q) { f[4] = f0[4] + (q[0] - o.seat[0] / k) * e; f[5] = f0[5] + (q[1] - o.seat[1] / k) * e; } if (o.up) f[5] += o.up / k; return f; }) }; if (o.pick) u.act[a].f = o.pick.map(i => u.act[a].f[i]); }
      return u; },
    load(key, json) {
      if (A.U[key] && A.U[key].ready) return Promise.resolve(A.U[key]);
      const al = A.AL[key]; if (al) return (/^e_/.test(al.src) ? Promise.resolve(G.ASSET.enemies([al.src.slice(2)])).then(() => A.U[al.src]) : A.load(al.src)).then(s => { if (!s) return null; const u = A.U[key]; return u && u.of === s ? u : (A.U[key] = A.alias(key, al, s)); });
      if (!json && !A.IDX) return A.idxP.then(() => A.load(key));
      if (!json && !A.IDX[key] && key.startsWith('b_') && !A.bossOK) return (A.bossP || (A.bossP = fetch(BASE + 'bosses.json?v=' + G.VER).then(r => r.ok ? r.json() : {}).catch(() => ({})).then(j => { Object.assign(A.IDX, j); A.bossOK = 1; }))).then(() => A.load(key));
      if (!json && !A.IDX[key] && key.startsWith('p_') && !A.ptOK) return (A.ptP || (A.ptP = fetch(BASE + 'partners.json?v=' + G.VER).then(r => r.ok ? r.json() : {}).catch(() => ({})).then(j => { Object.assign(A.IDX, j); A.ptOK = 1; }))).then(() => A.load(key));   // 夥伴圖集索引：第一次帶夥伴出戰才下載
      if (!json && A.IDX[key]) json = JSON.parse(JSON.stringify(A.IDX[key]));
      if (A.wait[key]) return A.wait[key];
      const p = (json ? Promise.resolve(json) : fetch(BASE + key + '.json?v=' + G.VER).then(r => { if (!r.ok) throw new Error(key + '.json ' + r.status); return r.json(); }))
        .then(j => { const u = A.U[key] = Object.assign({ key, imgs: [], ready: false }, j), PP = {};
          if (HG.on() && HG.re.test(key) && u.pages) u.pages = u.pages.map(x => 'g/' + x);   /* r3.666.0：蒼真六武器調色版（a/p/g/，對齊新外觀畫風）；原圖保留，測試頁可關 */
          const pg = i => PP[i] || (PP[i] = (() => { const src = u.pages[i]; if (src === undefined) return Promise.resolve(null); const c = IMC.get(src); if (c) { c.n++; return c.p.then(im => { u.imgs[i] = im; }); }   /* r3.350.0：同一張圖頁（換色版、重複載入）共用一份，不再各解碼一次 */
            const e = { n: 1, p: null }; IMC.set(src, e); return (e.p = PK.az(BASE + src, key).then(m => (u.imgs[i] = m)).catch(() => new Promise((ok, ng) => { const im = new Image(); im.decoding = 'async';
            im.onload = () => { const fin = () => halve(im, key).then(m => { u.imgs[i] = m; m.__k = key; if (G.GLR && G.GLR.warm) G.GLR.warm(m); ok(m); });   /* r3.459.0：__k＝所屬圖集（WebGL 判斷要不要建縮小備份、要不要常駐） */ if (im.decode) im.decode().then(fin, fin); else fin(); };   /* r3.267.1：先在背景解碼，第一次畫時不卡；r3.454.0：解碼完排進 WebGL 預先上傳（不再拖到第一次畫） */ im.onerror = () => { IMC.delete(src); ng(new Error('載入失敗：' + src)); }; PK.src(BASE + src).then(s => { im.src = s; }, ng); }))); })());
          /* r3.453.0：圖集有 lazy（主角武器重排後）→ 先只載常用頁（boot）就可以開始動；技能頁 2 秒後背景補載；其他動作的頁第一次畫到才載 */
          const LZ = u.lazy; u.pg = i => pg(i).catch(() => { delete PP[i]; });
          const first = LZ ? LZ.boot : u.pages.map((s, i) => i);
          return Promise.all(first.map(pg)).then(() => { u.ready = true; delete A.wait[key];
            if (LZ) { const S = new Set(); for (const g in LZ.grp || {}) if (g.startsWith('sk:')) LZ.grp[g].forEach(i => { if (!u.imgs[i]) S.add(i); }); const Q = [...S], t0 = performance.now();
              /* r3.454.0：技能頁改成「空檔」才補載：對話中、換場中、場上沒敵人，或瀏覽器閒置時一頁一頁載；10 秒後不管怎樣都載完 */
              const calm = () => (G.DLG && G.DLG.active && G.DLG.active()) || (G.SC && G.SC.trans) || !(G.E || []).some(e => e.st !== 'dead');
              const next = () => { if (A.U[key] !== u || !Q.length) return; if (calm() || performance.now() - t0 > 10000) { const i = Q.shift(); Promise.resolve(u.pg(i)).then(() => setTimeout(tick, 120)); } else setTimeout(tick, 500); };
              const tick = () => window.requestIdleCallback ? requestIdleCallback(next, { timeout: 1000 }) : next(); setTimeout(tick, 300); }
            return u; }); })
        .catch(e => { delete A.wait[key]; throw e; });
      return (A.wait[key] = p);
    },
    idxP: null,
    free(key) { const u = A.U[key]; if (!u) return; if (!(u.pages && u.pages.length)) { for (const im of u.imgs) if (im) { PK.drop(im); im.src = ''; } } else u.pages.forEach((src, i) => { const im = u.imgs[i], c = IMC.get(src); if (c && --c.n > 0) return; IMC.delete(src); if (im) { PK.drop(im); im.src = ''; } }); delete A.U[key]; WHITE.clear(); },
    /* 武器：最多保留 2 把 */
    useWeapon(id) { const key = 'w_' + id; A.wpnLRU = A.wpnLRU.filter(k => k !== key); A.wpnLRU.unshift(key);
      while (A.wpnLRU.length > 2) A.free(A.wpnLRU.pop()); return A.load(key); },
    get(key) { const u = A.U[key]; return u && u.ready ? u : null; },
    /* 依時間取格：durMs 有值時整段縮放 */
    frameAt(rec, ms, durMs) { const f = rec.f, n = f.length; if (n === 1) return f[0];
      let tot = rec.tot; if (!tot) { tot = 0; for (const x of f) tot += x[6] || 66.7; rec.tot = tot; }
      const k = durMs ? tot / durMs : 1; let t = ms * k;
      if (rec.loop) t %= tot; else if (t >= tot) return f[n - 1];
      for (let i = 0; i < n; i++) { t -= f[i][6] || 66.7; if (t < 0) return f[i]; } return f[n - 1]; },
    isFx(u, fr) { const F = u.fx; if (!F) return false; const n = Object.keys(F).length; if (!u._fxS || u._fxN !== n) { const S = new Set(); for (const k in F) { const r = F[k]; if (r && r.f) for (const f of r.f) S.add(f); } u._fxS = S; u._fxN = n; } return u._fxS.has(fr); },   /* r3.509.4：這一格是不是特效圖 */
    dur(rec) { if (!rec.tot) A.frameAt(rec, 0); return rec.tot; },
    /* 繪製一格：(x,y)＝腳底；sc＝縮放；flip＝面左 */
    draw(u, fr, x, y, sc, flip, alpha) { const im = u.imgs[fr[7] || 0]; if (!im) { if (u.pg && u.pages && u.pages[fr[7] || 0]) { u.pg(fr[7] || 0); const f0 = u.act && u.act.idle && u.act.idle.f[0]; if (f0 && f0 !== fr && u.imgs[f0[7] || 0] && !A.isFx(u, fr)) A.draw(u, f0, x, y, sc, flip, alpha); } return; }   /* r3.453.0：該頁還沒載 → 先載、這格先畫待機；r3.509.4：特效格不代替（原本會用特效的大小畫出巨大的主角） */ if (fr[8]) sc *= fr[8];   // 第 9 欄＝逐動作比例校正（同角色各動作大小一致）
      { let q = G.GLR && G.GLR.cast; if (q && im.complete !== false && (alpha === undefined || alpha > 0.5) && !A.isFx(u, fr) && (!q.gen || (q = G.GLR.castOf(u.key, x, y)))) { const B = G.BXF && G.BXF.m ? G.BXF : null, ar = G.GLR.air(im, fr, y, sc, q, B); if (B) { ctx.save(); ctx.setTransform(B.m); } G.GLR.foot(im, fr, x, y, sc, flip, q, alpha, ar); for (const s of G.GLR.shv(q)) if (ar < 0.97) G.GLR.shade(() => { ctx.save(); const gy = q.y; ctx.globalAlpha = s[2] * (1 - ar); ctx.translate(x, gy); ctx.transform(1, 0, s[0], s[1], 0, 0); ctx.translate(-x, -gy); if (B) B.ap(); if (flip) { ctx.translate(x * 2, 0); ctx.scale(-1, 1); } ctx.drawImage(im, fr[0], fr[1], fr[2], fr[3], x - fr[4] * sc, y - fr[5] * sc, fr[2] * sc, fr[3] * sc); ctx.restore(); }); if (B) ctx.restore(); } }   /* 立體模型感開著：順著光把人影拉長；太陽、月亮、旁邊的燈和招式的光各一道（219 shv）。ar＝腳離地多少（219 air）：騰空、翻身時人影淡掉，只留腳下的軟影；影子畫在沒轉過的地面上 */
      ctx.save(); if (alpha !== undefined && alpha < 1) ctx.globalAlpha = alpha;
      if (flip) { ctx.translate(x * 2, 0); ctx.scale(-1, 1); }
      ctx.drawImage(im, fr[0], fr[1], fr[2], fr[3], x - fr[4] * sc, y - fr[5] * sc, fr[2] * sc, fr[3] * sc); ctx.restore(); },
    /* r3.793.0：上色剪影（劇情黑影用）：同一套快取，鍵含顏色 */
    drawTint(u, fr, x, y, sc, flip, alpha, col) { const im = u.imgs[fr[7] || 0]; if (!im) { if (u.pg) u.pg(fr[7] || 0); return; } if (fr[8]) sc *= fr[8];
      const k = u.key + ':' + fr[7] + ':' + fr[0] + ',' + fr[1] + ':' + col; let c = WHITE.get(k);
      if (!c) { c = document.createElement('canvas'); c.width = fr[2]; c.height = fr[3]; const g = c.getContext('2d'); g.drawImage(im, fr[0], fr[1], fr[2], fr[3], 0, 0, fr[2], fr[3]); g.globalCompositeOperation = 'source-atop'; g.fillStyle = col; g.fillRect(0, 0, fr[2], fr[3]); WHITE.set(k, c); if (WHITE.size > 240) WHITE.delete(WHITE.keys().next().value); }
      ctx.save(); ctx.globalAlpha = alpha === undefined ? 1 : alpha; if (flip) { ctx.translate(x * 2, 0); ctx.scale(-1, 1); } ctx.drawImage(c, x - fr[4] * sc, y - fr[5] * sc, fr[2] * sc, fr[3] * sc); ctx.restore(); },
    /* 受擊白閃剪影：每格做一次，上限 240 格（LRU） */
    /* 受擊白閃：WebGL 在用就直接在顯示卡把那一格染白，否則照舊做白色小圖 */
    whiteAt(u, fr, x, y, w, h) { const im = u.imgs[fr[7] || 0]; if (im && G.GLR && G.GLR.tint && G.GLR.tint(im, '#fff6e8', x, y, w, h, fr)) return; G.ctx.drawImage(A.white(u, fr), x, y, w, h); },
    white(u, fr) { if (!u.imgs[fr[7] || 0]) { if (u.pg) u.pg(fr[7] || 0); const c = document.createElement('canvas'); c.width = c.height = 1; return c; }   /* r3.453.0：頁還沒載 → 回空白、不快取 */
      const k = u.key + ':' + fr[7] + ':' + fr[0] + ',' + fr[1]; let c = WHITE.get(k);
      if (c) { WHITE.delete(k); WHITE.set(k, c); return c; }
      c = document.createElement('canvas'); c.width = fr[2]; c.height = fr[3]; const x = c.getContext('2d');
      x.drawImage(u.imgs[fr[7] || 0], fr[0], fr[1], fr[2], fr[3], 0, 0, fr[2], fr[3]); x.globalCompositeOperation = 'source-atop'; x.fillStyle = '#fff6e8'; x.fillRect(0, 0, fr[2], fr[3]);
      WHITE.set(k, c); if (WHITE.size > 240) WHITE.delete(WHITE.keys().next().value); return c; },
    /* 舊圖集（data.json 的赤鬼）轉成同格式單位 */
    legacy(key, img, clips, refH) { const act = {};
      for (const n in clips) act[n] = { loop: n === 'walk', f: clips[n].f.map(f => [f[0], f[1], f[2], f[3], f[4], f[5], f[6] || 80, 0]) };
      A.U[key] = { key, imgs: [img], pages: [], act, refH, ready: true }; }
  };
  const WHITE = new Map();
  A.idxP = fetch(BASE + 'units.json?v=' + G.VER).then(r => r.ok ? r.json() : {}).catch(() => ({})).then(j => { const S = ((G.DATA['20_npcdata'] || {}).NPCD || {}).SHEET || {}, o = {}; for (const k in S) if (j[S[k]]) o[k] = j[S[k]]; A.IDX = Object.assign(j, o); });   /* SHEET：這個編號用哪一張原圖（20_npcdata.json） */
}));

/* ■ 01_assets
 * 說明    : 素材載入器——data.json＋圖集一次載入（每張只抓 1 次，之後全用記憶體快取），顯示進度。
 *           之後各章素材包以 G.ASSET.pack(list) 分批載入，不重複抓已載入的圖。
 */
G.MOD(20, '01_assets', (function () {
  'use strict';
G.ASSET = {
  done: 0, total: 0,
  img(k, src) {
    if (G.IMG[k]) return Promise.resolve(G.IMG[k]);
    this.total++;
    return new Promise((ok, ng) => { const i = new Image(); i.decoding = 'async';
      i.onload = () => { G.IMG[k] = i; this.done++; ok(i); }; i.onerror = () => ng(new Error('載入失敗：' + src)); G.PACK.src(src).then(s => { i.src = s; }, ng); });
  },
  pack(list) { return Promise.all(list.map(([k, s]) => this.img(k, s))); },
  /* 妖怪圖集：依名單載入（索引已在 enemies.json，一次讀取） */
  enemies(list) { return Promise.all(list.filter(t => G.ENEMY_IDX && G.ENEMY_IDX[t]).map(t => { this.total++;
    return G.ANIM.load('e_' + t, G.ENEMY_IDX[t]).then(u => { u.refE = 140; this.done++; }).catch(e => { this.done++; console.warn(e); }); })); },
  legacy() { if (G.ENEMY_IDX && G.ENEMY_IDX.akaoni && G.ENEMY_IDX.akaoni.y2) return;   /* r3.322.0：赤鬼已換新圖（鬼的紅色版），不再建舊圖集 */
    if (G.D && G.D.akaoni && G.IMG.akaoni && !G.ANIM.get('e_akaoni')) { G.ANIM.legacy('e_akaoni', G.IMG.akaoni, { walk: G.D.akaoni.walk, attack: G.D.akaoni.atk }, 168); G.ANIM.U.e_akaoni.refE = 168; } },
  boot() {
    this.total++;
    const data = fetch('a/data.json?v=' + G.VER).then(r => { if (!r.ok) throw new Error('data.json ' + r.status); return r.json(); }).then(j => { G.D = j; this.done++; });
    const fonts = document.fonts ? Promise.race([Promise.all([document.fonts.load('900 20px "Noto Serif TC"'), document.fonts.load('700 16px "Noto Sans TC"')]), new Promise(r => setTimeout(r, 2500))]) : 0;
    const S = G.SAVE.data, wid = (S && S.rpg && S.rpg.weapon) || 'katana';
    const step = p => { this.total++; return p.then(x => { this.done++; return x; }); };
    const anim = Promise.all([step(G.ANIM.useWeapon(wid)), step(G.ANIM.load('fx_common')),
      step(fetch('a/p/enemies.json?v=' + G.VER).then(r => r.json())).then(j => { G.ENEMY_IDX = j; return this.enemies([...new Set((G.FOES_BOOT || []).concat(['akaoni']))]); })]);   /* r3.322.0：赤鬼是最後的備用怪，開機一定先載 */
    return Promise.all([data, fonts, anim, this.pack([
      ['akaoni', 'a/akaoni.webp'], ['shiro', 'a/shiro.webp'],
      ['face_soma', 'a/face_soma.webp'], ['face_shiro', 'a/face_shiro.webp'], ['npc', 'a/npc.webp'],
      ['face_xue', 'a/face_xue.webp'], ['face_matsu', 'a/face_matsu.webp'], ['face_okan', 'a/face_okan.webp'], ['face_gen', 'a/face_gen.webp'], ['face_kota', 'a/face_kota.webp'], ['face_smith', 'a/face_smith.webp'],
      ['hub_shrine', 'a/m/hub_shrine_g.webp'], ['hub_shrine_l', 'a/m/hub_shrine_l.webp'],   /* 分層地圖：地面＋房子（48_occlude LAY） */
      ['W_R01_01', 'a/W_R01_01.webp'], ['W_R01_03', 'a/m/W_R01_03_g.webp'], ['W_R01_03_l', 'a/m/W_R01_03_l.webp'], ['W_R01_04', 'a/W_R01_04.webp'], ['W_R01_07', 'a/W_R01_07.webp']
    ])]).then(r => { this.legacy(); return r; });
  }
};
}));

/* ■ 57_mem
 * 說明    : 記憶體回收：手機上長時間換圖後，敵人／路人／頭目的圖集一直累積（實測 14 次換圖約 52 百萬像素、解碼後約 200MB），
 *           手機瀏覽器會直接把頁面收掉（黑屏後回到首頁、沒有錯誤畫面）。改為每次換場後，把進入新場景後沒畫過（或 60 秒內沒畫過）的
 *           敵人（e_）、路人（n_）、頭目（b_）與非目前武器（w_）圖集釋放；總量低於 16 百萬像素時不動。
 *           保留：目前武器、共用特效、道具／佈景（pr_）、夥伴（p_）、介面；之後需要時會自動重新載入。
 * 依賴    : 12_anim（G.ANIM.load／draw／free）、06_story_ch1（G.STORY.onEnter／later）。
 */
G.MOD(590, '57_mem', (function () {
  'use strict';
  const A = G.ANIM, KEEP_MS = 60000, BUDGET = 16e6; let enterT = 0;
  const KEEP = new Set(['n_xue']);   /* r3.271.0：小雪常駐（被回收時會先用舊立繪頂替，看起來忽然變小） */
  const now = () => performance.now();
  /* r3.451.0：模組自己存著的舊圖集（已被回收）→ 畫的時候改用重新載入的那份；還沒載好就先觸發載入、這格不畫 */
  const f0 = A.free; A.free = function (key) { const u = A.U[key]; if (u) u.freed = 1; if (u && u.al) { delete A.U[key]; return; } if (u) for (const k in A.U) if (A.U[k].of === u) { A.U[k].freed = 1; delete A.U[k]; }   /* 借這張圖的居民（A.AL）：下次畫到再重新載 */ return f0.call(A, key); };
  const fresh = u => { if (!u || !u.freed) return u; const n = A.U[u.key]; if (n && n.ready) return n; if (!n && !u._rl) { u._rl = 1; Promise.resolve(A.load(u.key)).catch(() => {}).then(() => { u._rl = 0; }); } return null; };
  /* r3.452.0：每張地圖自動記下「在這裡畫過的頭目／劇情美術圖集（b_；一般妖怪照地圖怪物清單）」（存在瀏覽器），之後進這張圖先載、回收時跳過——所有地圖都適用，不用逐張手動登記 */
  const LK = 'ol_scene_use', USE = (() => { try { return JSON.parse(localStorage.getItem(LK) || '{}'); } catch (x) { return {}; } })(); let dirty = 0;
  const learn = u => { const id = G.SC.id; if (!id || u._us === id || !/^b_/.test(u.key || '')) return; u._us = id; const L = USE[id] || (USE[id] = []); if (!L.includes(u.key)) { L.push(u.key); if (L.length > 12) L.shift(); dirty = 1; } };
  const d0 = A.draw; A.draw = function (u, ...r) { u = fresh(u); if (!u) return; u.lu = now(); learn(u); return d0.call(A, u, ...r); };
  /* r3.451.0：場景必備圖集登記——pin(fn)：fn() 回傳這張圖現在一定要有的圖集；回收時跳過，進場時先載 */
  /* r3.455.0：地圖→圖集清單（a/scene_assets.json，測試程式逐張地圖跑一遍產生；含人物、物件、妖怪、頭目）。進圖先載、回收跳過 */
  let MAN = {}; fetch('a/scene_assets.json?v=' + G.VER).then(r => r.ok ? r.json() : {}).then(j => { MAN = j || {}; }).catch(() => {});
  const PINS = []; const pinned = (id) => { id = id || G.SC.id; const s = new Set((USE[id] || []).concat(MAN[id] || [])); if (id === G.SC.id) for (const f of PINS) { try { for (const k of f() || []) s.add(k); } catch (x) {} } return s; };
  const l0 = A.load; A.load = function (key, ...r) { const p = l0.call(A, key, ...r); Promise.resolve(p).then(u => { if (u) u.lu = now(); }, () => 0); return p; };
  const px = u => u.al ? 0 : (u.imgs || []).reduce((s, im) => s + (im ? (im.naturalWidth || im.width || 0) * (im.naturalHeight || im.height || 0) * (im.__az ? 0.25 : 1) : 0), 0);   /* 壓縮圖只佔 1/4 */
  function trim() { const U = A.U, cur = 'w_' + G.WPN.curId(), t = now(); let tot = 0; for (const k in U) tot += px(U[k]); if (tot < BUDGET) return 0;
    const foes = new Set(((G.SC.def && G.SC.def.foes) || []).map(f => 'e_' + f).concat(['e_akaoni'])); for (const k of pinned()) foes.add(k);
    const L = Object.keys(U).filter(k => /^(e_|b_|w_)/.test(k) && k !== cur && !KEEP.has(k) && !foes.has(k) && U[k].ready && ((U[k].lu || 0) < enterT || t - (U[k].lu || 0) > KEEP_MS)).sort((a, b) => (U[a].lu || 0) - (U[b].lu || 0));
    let n = 0; for (const k of L) { if (tot < BUDGET) break; tot -= px(U[k]); A.free(k); if (k.startsWith('w_')) A.wpnLRU = A.wpnLRU.filter(x => x !== k); n++; }
    return n; }
  G.MEM = { trim, fresh, pin: f => PINS.push(f), pinned, total: () => { let s = 0; for (const k in A.U) s += px(A.U[k]); return s; } };
  const en0 = G.STORY.onEnter.bind(G.STORY);
  G.STORY.onEnter = function (id) { enterT = now(); if (dirty) { dirty = 0; try { localStorage.setItem(LK, JSON.stringify(USE)); } catch (x) {} } en0(id); for (const k of pinned()) if (!A.U[k]) Promise.resolve(A.load(k)).catch(() => {}); else if (G.GLR && G.GLR.warm) A.U[k].imgs.forEach(G.GLR.warm); G.STORY.later(90, trim); };   // 換場 1.5 秒後（新圖已開始載入）再回收
}));
