/* =====================================================================
 * 147_hubview.js
 * 版本    : r3.868.0  (2026-12-30)　晚上：真的燈光與影子、招式照亮四周；休息切換白天晚上、店家打烊、三個夜攤；立體模型感預設開啟
 * 舊版    : r3.865.0  (2026-12-29)　第11章逃出黃泉（一直跑的地圖、由右往左）、兩岸城夜間／戰火／戰場／重建與後山夜間改成地面＋物件分層、沒有居民的地圖對話泡泡修正
 * 舊版    : r3.841.0  (2026-12-25)　出怪改成隨機組合（每章 5～6 組、不連續重複）；第一章擊退赤鬼真的出赤鬼；鐵藏不再混在小怪裡；兩岸城橋未修好前橋上沒有人；外傳士兵會攻擊；白丸守門減傷恢復
 * 舊版    : r3.158.0  (2026-11-27)　r3.158.0：新增戰場版兩岸城外觀與專屬可走範圍
 * 舊版    : r3.129.0  (2026-11-27)
 * 說明    : 兩岸城外觀切換（白天／夜間／戰火／重建，四張圖同配置、共用可走遮罩）。
 *           ‧ 規則：結局後＝重建；第 11 章起（黃泉漫進城）＝戰火；祭典或第 8 章夜市旗標＝夜間；其他＝白天。
 *           ‧ G.HUBV.force 可由劇情暫時指定（祭典、夜市演出），設 null 回到自動。
 *           ‧ 戰火：下方木橋已斷，橋面設為不可走（只能走上方橋過河）。
 *           ‧ 只在進入兩岸城時判斷一次（包裝 G.ASSET.img），不做每幀檢查。
 * 變更    : r3.158.0 新增「戰場」外觀（a/m/hub_city_war.webp＋可走範圍 walk.json hub_city_war）；目前只在測試頁切換，劇情接入待第 11～12 章攻防。
 * 依賴    : 01_assets（G.ASSET.img）、25_walk（G.WALK）、18_world（進場載圖）
 * ===================================================================== */
(function () {
  const ID = 'hub_city', F = () => (G.SAVE.data && G.SAVE.data.flags) || {};
  const V = G.HUBV = { force: null, cur: null,
    opts: [['自動', null], ['白天', ''], ['夜間', 'night'], ['戰火', 'ruin'], ['戰場', 'war'], ['重建', 'rebuild']],
    state() { if (V.force != null) return V.force; const f = F();
      if (f.end || f.ending) return 'rebuild';
      if (f.ch11) return 'ruin';
      if (f.fest_night || f.ch8_market_night) return 'night';
      return V.dark() ? 'night' : ''; },
    /* 平常的晚上，或手上的任務寫明是夜裡 */
    dark: () => !!(G.MAPFX && (G.MAPFX.tod() || (G.MAPFX.snFor && G.MAPFX.snFor(ID)))),
    /* 夜市、祭典（擺攤、放煙火）；平常的晚上只有夜景，沒有攤位 */
    fest() { const f = F(); return V.force != null ? V.force === 'night' : !(f.end || f.ending || f.ch11) && !!(f.fest_night || f.ch8_market_night); },
    /* 劇情或測試指定外觀；在城裡就重新進場套用 */
    set(s) { V.force = s; if (G.SC.id === ID) G.SC.trans = { t: 0, to: ID, at: [G.H.x, G.H.y] }; } };
  /* 戰火時斷掉的下方木橋（橋面） */
  const BROKEN = [[1100, 598], [1372, 598], [1372, 682], [1100, 682]];
  /* 橋還沒修好（廢墟、戰場、重建中的圖）：居民、弁慶、橋上的月夜事件都不站上去 */
  V.bridgeBad = () => /^(ruin|war|rebuild)$/.test(V.state() || '');
  const DECK = [[1086, 566], [1392, 566], [1392, 700], [1086, 700]];
  V.offBridge = (x, y) => G.SC.id === ID && V.bridgeBad() && G.inPoly(x, y, DECK);
  function mask(s) { const W = G.WALK, k = W && W.M[ID]; if (!k) return;
    if (!k.m0) k.m0 = k.m.slice();
    const want = s === 'ruin' || s === 'war' ? s : ''; if (k._st === want) return; k._st = want;
    const wk = W.M[ID + '_war']; k.m.set(want === 'war' && wk && wk.m.length === k.m.length ? wk.m : k.m0);   /* r3.158.0：戰場版（燒毀街區＝開闊焦土）用自己的可走範圍 */
    if (want === 'war') { k.d = W.dist(k.m, k.w, k.h); return; }
    if (want) for (let j = 0; j < k.h; j++) for (let i = 0; i < k.w; i++) if (G.inPoly((i + 0.5) * k.s, (j + 0.5) * k.s, BROKEN)) k.m[j * k.w + i] = 0;
    k.d = W.dist(k.m, k.w, k.h); }
  const img0 = G.ASSET.img.bind(G.ASSET);
  G.ASSET.img = function (k, src) { if (k !== ID) return img0(k, src);
    const s = V.state(); mask(s);
    const im = G.IMG[ID]; if (im && im._st !== s) { G.PACK.drop(im); delete G.IMG[ID]; }
    V.cur = s;
    const L = s && G.OCC && G.OCC.LAY['hub_city_' + s];   /* 這個樣子已經拆成地面＋物件（48_occlude）：載空地面 */
    return img0(k, s ? 'a/m/' + ID + '_' + s + (L ? '_g' : '') + '.webp' : src).then(i => { i._st = s; if (L) i._lay = 1; return i; }); };
  /* 已載過的城再進來：外觀不同就重新載圖（18_world 只在 _ready 為假時載） */
  const en0 = G.SC.enter;
  G.SC.enter = function (id, at) { if (id === ID) { const d = G.D.scenes[ID], im = G.IMG[ID]; if (d && d._ready && (!im || im._st !== V.state())) d._ready = false; }
    return en0.call(this, id, at); };
})();
