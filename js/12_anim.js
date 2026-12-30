/* ==========================================================================
 * 神諭之地 重製版 — 12_anim.js
 * Version : r3.871.0  (2026-12-30)　全地圖日夜補齊、水草布會動、夜燈、自己畫的人物補影子、52 位居民新圖
 * 舊版    : r3.870.0  (2026-12-30)　日夜輪替 20 分鐘一輪；人物邊緣光與腳底陰影；雲影與陽光光束；對話時名牌收起、旁人稍暗；秘傳的月亮太陽不再灰掉、換手繪滿月；室內不起霧
 * 舊版    : r3.868.0  (2026-12-30)　晚上：真的燈光與影子、招式照亮四周；休息切換白天晚上、店家打烊、三個夜攤；立體模型感預設開啟
 * 舊版    : r3.867.0  (2026-12-30)　人物站位、名牌與對話修正；21 位居民換新圖（頭身比例修正，阿紺、平八的娘、阿鈴、阿春、權太、小太郎、小六改用自己的圖，小六加半身像）；神木大小；外傳隊友台詞；測試頁新增立體模型感開關（預設關）
 * 舊版    : r3.833.0  (2026-12-23)　天下爭霸：全武將招式特效、切換武將蒼真留場、蒼真換武器、出征統一、布陣站定、頭目走到前線；特效計數卡死修正；上色改走顯示卡
 * 舊版    : r3.831.0  (2026-12-23)　首頁全新（赤富士曙光開場、風起楓落、和紙鋪開；四個入口各有對句與轉場）；61 張地圖換成角色比例並重描範圍、出口、遮擋；平板與電腦畫面重新排版、滾輪換視角、介面大小
 * 變更    : r3.9.1 A.draw 支援幀第 9 欄比例校正（逐動作量測後寫入圖集，修正同角色動作忽大忽小）。
 *           素材包 G.PACK：地圖／妖怪／NPC／職業外觀／物件 314 張小圖合併成 22 個 pk/*.wasm（二進位素材包；副檔名用 .wasm 只為了能被網站提供下載，內容不是程式）（a/packs.json 索引），
 *           第一次用到才下載該包、之後瀏覽器快取（包名含內容雜湊，沒改的包改版也不重抓）；圖片以 blob 切片解碼，用到哪張才解哪張。
 * 變更    : r3.9.0 頭目圖集索引（b_*）合併成 a/p/bosses.json，第一次進頭目戰才下載（之後快取）。
 * 變更    : r3.8.9 小單位（NPC／動物 n_*、物件 pr_*、fx_*）索引合併成 a/p/units.json，一次載入；發佈檔案數減少 69 個。
 * 變更    : r3.0.1 圖集網址加版本參數（避免快取舊錨點圖）。
 * 變更    : r3.0.0 新增。逐幀圖集播放器：每格獨立錨點(ax,ay)與毫秒(ms)；分頁圖集依需要載入。
 * 說明    : 圖集索引 a/p/*.json：{pages:[webp…], act:{名:{loop,hit,f:[[sx,sy,w,h,ax,ay,ms,page]],c:合約}}, fx:{…}, refH}
 *           ‧ 單位（unit）＝一把武器／一種敵人／共用特效；每張圖只抓 1 次，記憶體快取。
 *           ‧ 武器最多同時保留 2 把（目前＋上一把），其餘釋放圖片記憶體，避免手機吃滿 RAM。
 *           ‧ 播放：frameAt(rec, ms, durMs) 依原始不等時幀；durMs 可把整段時間縮放到合約長度。
 * ========================================================================== */
'use strict';
(function () {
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
    /* 背景預先下載（不解碼）：之後要用的圖所在的包 */
    warm(path) { PK.ready.then(() => { const e = PK.idx[path]; if (e && !PK.blobs[e[0]]) PK.blob(e[0]).catch(() => {}); }); },
    /* 釋放 blob 網址（圖片丟棄時） */
    drop(im) { if (im && im.src && im.src.startsWith('blob:')) URL.revokeObjectURL(im.src); }
  };
  /* r3.641.0：低記憶體手機（讀到 8GB 以下，或讀不到＝iPhone 等）敵人、NPC 圖集解碼後縮成半尺寸（顯示卡與記憶體用量約 1/4）。
   *  座標照舊用原尺寸：圖上記 __hs＝0.5，所有 drawImage 自動把來源範圍 ×0.5（WebGL 層在 219 處理）。設定頁可改 自動／開／關（重開生效） */
  const HSK = /^(e_|n_)/; G.HALF = () => { const v = (G.SAVE && G.SAVE.data && G.SAVE.data.halfres) | 0; if (v === 1) return true; if (v === 2) return false; const m = navigator.deviceMemory || 0; return G.DEV === 'phone' ? m < 8 : m > 0 && m < 4; };   /* r3.831.0：平板、電腦讀不到記憶體（iPad、Safari、Firefox）時用原尺寸，螢幕大縮一半會糊 */
  { const PD = CanvasRenderingContext2D.prototype, d0 = PD.drawImage; PD.drawImage = function (im) { const hs = im && im.__hs; if (!hs) return d0.apply(this, arguments); const n = arguments.length, a = arguments;
      if (n >= 9) return d0.call(this, im, a[1] * hs, a[2] * hs, a[3] * hs, a[4] * hs, a[5], a[6], a[7], a[8]); if (n >= 5) return d0.apply(this, a); return d0.call(this, im, a[1], a[2], im.width / hs, im.height / hs); }; }
  function halve(im, key) { if (!HSK.test(key) || !window.createImageBitmap || !G.HALF() || im.naturalWidth < 512) return Promise.resolve(im);
    const W = im.naturalWidth, H = im.naturalHeight; return createImageBitmap(im, { resizeWidth: Math.ceil(W / 2), resizeHeight: Math.ceil(H / 2), resizeQuality: 'medium' }).then(bm => {
      if (bm.width !== Math.ceil(W / 2)) { try { bm.close(); } catch (x) {} return im; }   /* 不支援縮放參數的瀏覽器：照用原圖 */
      bm.__hs = bm.width / W; bm.complete = true; bm.naturalWidth = W; bm.naturalHeight = H; PK.drop(im); im.removeAttribute('src'); return bm; }).catch(() => im); }
  const IMC = new Map();
  const A = G.ANIM = { U: {}, wait: {}, wpnLRU: [], IDX: null,
    /* 載入一個單位：json＋全部分頁（首頁先，其他背景） */
    load(key, json) {
      if (A.U[key] && A.U[key].ready) return Promise.resolve(A.U[key]);
      if (!json && !A.IDX) return A.idxP.then(() => A.load(key));
      if (!json && !A.IDX[key] && key.startsWith('b_') && !A.bossOK) return (A.bossP || (A.bossP = fetch(BASE + 'bosses.json?v=' + G.VER).then(r => r.ok ? r.json() : {}).catch(() => ({})).then(j => { Object.assign(A.IDX, j); A.bossOK = 1; }))).then(() => A.load(key));
      if (!json && !A.IDX[key] && key.startsWith('p_') && !A.ptOK) return (A.ptP || (A.ptP = fetch(BASE + 'partners.json?v=' + G.VER).then(r => r.ok ? r.json() : {}).catch(() => ({})).then(j => { Object.assign(A.IDX, j); A.ptOK = 1; }))).then(() => A.load(key));   // 夥伴圖集索引：第一次帶夥伴出戰才下載
      if (!json && A.IDX[key]) json = JSON.parse(JSON.stringify(A.IDX[key]));
      if (A.wait[key]) return A.wait[key];
      const p = (json ? Promise.resolve(json) : fetch(BASE + key + '.json?v=' + G.VER).then(r => { if (!r.ok) throw new Error(key + '.json ' + r.status); return r.json(); }))
        .then(j => { const u = A.U[key] = Object.assign({ key, imgs: [], ready: false }, j), PP = {};
          if (HG.on() && HG.re.test(key) && u.pages) u.pages = u.pages.map(x => 'g/' + x);   /* r3.666.0：蒼真六武器調色版（a/p/g/，對齊新外觀畫風）；原圖保留，測試頁可關 */
          const pg = i => PP[i] || (PP[i] = (() => { const src = u.pages[i]; if (src === undefined) return Promise.resolve(null); const c = IMC.get(src); if (c) { c.n++; return c.p.then(im => { u.imgs[i] = im; }); }   /* r3.350.0：同一張圖頁（換色版、重複載入）共用一份，不再各解碼一次 */
            const e = { n: 1, p: null }; IMC.set(src, e); return (e.p = new Promise((ok, ng) => { const im = new Image(); im.decoding = 'async';
            im.onload = () => { const fin = () => halve(im, key).then(m => { u.imgs[i] = m; m.__k = key; if (G.GLR && G.GLR.warm) G.GLR.warm(m); ok(m); });   /* r3.459.0：__k＝所屬圖集（WebGL 判斷要不要建縮小備份、要不要常駐） */ if (im.decode) im.decode().then(fin, fin); else fin(); };   /* r3.267.1：先在背景解碼，第一次畫時不卡；r3.454.0：解碼完排進 WebGL 預先上傳（不再拖到第一次畫） */ im.onerror = () => { IMC.delete(src); ng(new Error('載入失敗：' + src)); }; PK.src(BASE + src).then(s => { im.src = s; }, ng); })); })());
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
      { let q = G.GLR && G.GLR.cast; if (q && im.complete !== false && (alpha === undefined || alpha > 0.5) && !A.isFx(u, fr) && (!q.gen || (q = G.GLR.castOf(u.key, x, y)))) { G.GLR.foot(im, fr, x, y, sc, flip, q, alpha); for (const s of G.GLR.shv(q)) G.GLR.shade(() => { ctx.save(); const gy = q.y; ctx.globalAlpha = s[2]; ctx.translate(x, gy); ctx.transform(1, 0, s[0], s[1], 0, 0); ctx.translate(-x, -gy); if (flip) { ctx.translate(x * 2, 0); ctx.scale(-1, 1); } ctx.drawImage(im, fr[0], fr[1], fr[2], fr[3], x - fr[4] * sc, y - fr[5] * sc, fr[2] * sc, fr[3] * sc); ctx.restore(); }); } }   /* 立體模型感開著：順著光把人影拉長；太陽、月亮、旁邊的燈和招式的光各一道（219 shv） */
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
  A.idxP = fetch(BASE + 'units.json?v=' + G.VER).then(r => r.ok ? r.json() : {}).catch(() => ({})).then(j => { A.IDX = j; });
})();
