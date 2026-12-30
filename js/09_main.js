/* ==========================================================================
 * 神諭之地 重製版 — 09_main.js
 * Version : r3.870.0  (2026-12-30)　日夜輪替 20 分鐘一輪；人物邊緣光與腳底陰影；雲影與陽光光束；對話時名牌收起、旁人稍暗；秘傳的月亮太陽不再灰掉、換手繪滿月；室內不起霧
 * 舊版    : r3.858.0  (2026-12-28)　第 11 章照新順序（分藥、送亡魂、小雪失蹤、後山遺物、下黃泉）；漲潮重做、避潮台用得到；奪回兩岸城改 8 波；潮汐祭重做；同一張圖一次只打一件；說話與打鬥的人原地交接、同一人不再站兩個；普攻漏傷害補回；轉生後外傳不再直接開
 * 舊版    : r3.857.0  (2026-12-28)　修正對話重複播兩次、任務一次跳兩步；對話中同一個人不再站兩個；月夜城合戰第二波可以打完
 * 舊版    : r3.839.0  (2026-12-25)　天下爭霸：合戰高潮（突入、擊破、總攻、潰逃）與電腦指揮、士氣與城牆調整、戰前戰術；玩測報告修正；浪人來訪、具申提案人輪替；探索戰報、盟約到期、委任保留金；本丸升級鷹架
 * 舊版    : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
 * 舊版    : r3.832.0  (2026-12-23)　戰鬥成長改制（裝備點數、會心、修練、武技係數）；白丸護衛改頭目減傷；困難以上舊章節敵人跟上主角等級；傷害數字重新設計；圖鑑補齊外傳與守護之龍；四套舊外觀換 400px
 * 變更    : r3.10.0 主迴圈加入夥伴出戰（G.PARTY.step）。
 * 變更    : r3.9.1 主迴圈加入劇情過場（G.STORY.cutStep）：過場中不處理玩家輸入、妖怪與出口。
 * 變更    : r3.5.1 修正：開局／讀檔先等目前武器圖集載入才進場（原本存檔武器≠打刀時，從頭開始主角不見且不能動）。
 * 變更    : r3.0.0 開局重置技能冷卻表；FPS 顯示（測試選單）；載入畫面顯示素材進度。
 * 變更    : r2.2.0 主迴圈加入 NPC 生活（11_npclife）。
 * 變更    : r2.1.0 主迴圈加入夥伴閒聊。
 * 變更    : r2.0.0 開局初始化成長系統（07_rpg）；新選單（08_menu）開啟時暫停；掉落物拾取；提示可疊在選單上。
 *           r1.1.0 新遊戲由環谷神社開始；標題背景改神社。
 * 說明    : 開機與流程——載入 → 標題（繼續／新的旅程）→ 遊玩 → 章末畫面。
 *           G.step（60Hz）與 G.render 分派；對話或選單開啟時世界暫停。
 *           載入順序：00_core → 01_assets → 02_scene → 03_actors → 04_ui → 05_dialog → 06_story_ch1 → 09_main
 * ========================================================================== */
'use strict';
(function () {
  const ctx = G.ctx; let hasSave = false, titleB = [], err = '', conf = null, memo = null, sel = null;   /* r3.674.0：sel＝首頁兩段式點擊目前選中的按鈕名 */   /* r3.300.0：memo＝首頁「回憶」 */   /* r3.265.0：conf＝「從頭開始」確認框 */
  const HM = () => !!(G.HOME && G.HOME.ok());   /* 首頁動畫能用（不支援 WebGL 時退回一張圖＋文字選單） */
  G.MAIN = {
    memo: () => !!memo,   /* 首頁回憶開著（04 用） */
    tap(p) {
      if (G.mode === 'end') { G.toTitle(); return; }
      if (G.mode !== 'title') return;
      if (memo) return;   /* 觸控由 04 交給水墨頁 */
      if (!p) return hasSave ? cont() : fresh();
      if (HM() && G.HOME.busy()) { G.HOME.skip(); return; }   /* 開場、轉場中：點一下＝跳過 */
      for (const b of titleB) if (G.UI.hit(p, b)) { if (sel !== b.n) { sel = b.n; layoutTitle(); return; } return b.f(); }   /* r3.674.0：第一次點＝選中，第二次才執行 */
    },
    end() { G.mode = 'end'; G.endT = 0; G.SAVE.flush(); }
  };
  /* r3.300.0：按鈕改右側由上到下（左邊留給首頁圖）；全破後多「冒險模式」（準備中）與「回憶」 */
  const TST = /test\.html$/i.test(location.pathname || '');
  const cleared = () => { const f = (hasSave && G.SAVE.data && G.SAVE.data.flags) || {}; return !!(f.end || f.ending || f.gameClear || f.everClear); };
  /* r3.831.0：選單位置由首頁畫面決定（G.HOME.menu）；k＝轉場（0 旅程、1 天下爭霸、2 旅程回憶、3 從頭開始） */
  const go = (f, k) => () => (HM() ? G.HOME.go(f, k) : f());
  function layoutTitle() { const L = conf ? confB() : [hasSave ? { n: '繼續旅程', f: go(cont, 0) } : { n: '開始旅程', f: go(fresh, 3) }];
    if (!conf) { if (cleared() || TST) L.push({ n: '天下爭霸', f: go(() => G.TK.enter(), 1) });   /* r3.813.0：全破後開放；測試頁一律顯示 */
      if (cleared()) L.push({ n: '旅程回憶', f: go(openMemo, 2) });
      if (hasSave) L.push({ n: '從頭開始', f: ask }); }
    L.forEach(b => { b.sel = b.n === sel; }); if (HM()) { G.HOME.conf(conf); titleB = G.HOME.menu(L); return; }
    const h = 36, gap = 10, w = 170, x = G.LW * .695 - w / 2, y0 = G.LH * .62 - (h + gap) * L.length / 2; titleB = L.map((b, i) => Object.assign(b, { x, y: y0 + i * (h + gap), w, h })); }
  G.toTitle = function () { G.mode = 'title'; hasSave = G.SAVE.has(); sel = hasSave ? '繼續旅程' : '開始旅程'; G.MENU.open = false; G.DLG.list = null; conf = null; layoutTitle(); };
  function begin(id, at) { const H = G.H; G.RPG.init(); H.hp = Math.min(H.hpMax, G.SAVE.data.hp || H.hpMax); H.dashCd = 0; H.cd = {}; H.act = null; H.inv = 0;
    const run = () => { G.mode = 'play'; G.playT = 0; if (G.MAPFX && G.MAPFX.latch) G.MAPFX.latch(); G.SC.enter(id, at); }, wid = G.RPG.d().weapon || 'katana';
    if (G.ANIM.get('w_' + wid)) run(); else { G.mode = 'load'; G.ANIM.useWeapon(wid).then(run, e => { console.warn(e); run(); }); } }
  function fresh() { if (hasSave && G.SAVE.backup) G.SAVE.backup(); G.SAVE.newGame(); const d = G.SAVE.data, sc = d && G.D.scenes[d.scene] ? d.scene : 'hub_shrine'; G.SC.def = G.D.scenes[sc]; begin(sc, sc !== 'hub_shrine' && d.x ? [d.x, d.y] : null); }   /* r3.755.0：新遊戲直接進存檔起點（序幕＝城裡）；原本先進神社再自動換到城裡＝畫面先亮一下又被墨蓋掉 */   /* r3.265.0：覆寫前先把舊存檔備份一份（shinyu_remake_save_bak） */
  /* r3.265.0：從頭開始的確認框——列出這份存檔的章節、等級；「保留進度」回標題、「覆寫並開始」才寫入 */
  function ask() { let c = 1, lv = 1, pk = 0; try { const d = G.SAVE.data || {}, r = d.rpg || {}; lv = r.lv || 1; pk = r.pk || 0; c = G.HUB && G.HUB.cur ? G.HUB.cur() : 1; } catch (x) {}
    conf = { c, lv, pk, t: 0 }; sel = '保留進度'; layoutTitle(); }
  function confB() { return [{ n: '保留進度', f: () => { conf = null; sel = '從頭開始'; layoutTitle(); } }, { n: '覆寫並開始', f: () => { conf = null; go(fresh, 3)(); } }]; }
  function cont() { const d = G.SAVE.data; let at = [d.x, d.y]; const sc = G.D.scenes[d.scene] ? d.scene : 'hub_shrine';
    G.SC.def = G.D.scenes[sc]; if (!G.SC.walkable(at[0], at[1])) at = null; begin(sc, at); }

  G.step = function () {
    G.UI.step();
    if (G.mode === 'end') { G.endT++; return; }
    if (G.mode === 'tenka') { G.TK.step(); return; }   /* r3.813.0：天下爭霸 */
    if (G.mode !== 'play') return;
    if (G.TK && G.TK.LIVE && G.TK.LIVE.on && G.TK.LIVE.pz) { G.t--; return; }   /* 天下爭霸合戰：暫停中（遊戲時間也停：野戰時限、武將復活、冷卻都不走） */
    if (G.TK && G.TK.LIVE && G.TK.LIVE.on) G.TK.LIVE.tick();   /* 天下爭霸的仗（430）：結算後回天下爭霸 */
    G.playT++;
    if (G.STAGE && G.STAGE.tick) G.STAGE.tick(); if (G.DLG.active()) { G.DLG.step(); G.SC.step(); if (G.CAST && G.CAST.one && G.t % 6 === 0) G.CAST.one(); return; }   /* 對話開著時也檢查「同一個人只留一個」 */
    if (G.MENU.open) return;
    if (G.SC.trans) { G.SC.step(); return; }
    if (G.STORY.cut) { G.STORY.cutStep(); G.NPCLIFE.step(); G.SC.step(); G.fxStep(); return; }   // 過場：暫停玩家輸入
    if (G.hitstop > 0) { if (G.CMB2 && G.CMB2.capStop) G.CMB2.capStop(); G.hitstop--; return; }
    if (G.slowT > 0) { G.slowT--; if (G.slowT % 2) { G.SC.step(); return; } }   /* r3.329.0：慢動作（一閃、清場、頭目擊破）——每兩格跑一格 */
    if (G.flash > 0) G.flash--; if (G.MAPFX && G.MAPFX.tick) G.MAPFX.tick();   /* 一天的時間往前走（217） */
    if (G.TK && G.TK.LIVE && G.TK.LIVE.on) { const TL = G.TK.LIVE, g = (k, f) => { try { f(); } catch (e) { TL.err(k, e); } };   /* r3.825：天下爭霸合戰——每一段各自防錯：某個敵人、夥伴的更新出錯，不會讓全軍停住；錯誤記下來顯示在畫面角落 */
      g('主角', () => G.heroStep()); for (const e of G.E) { G.CURFOE = e; try { G.oniStep(e); } catch (x) { TL.err('敵人 ' + (e.name || e.t || e.type || ''), x); } } G.CURFOE = null;
      G.E = G.E.filter(e => e.alpha > 0); if (G.PARTY) g('夥伴', () => G.PARTY.step()); g('劇情', () => G.STORY.step()); g('合戰', () => G.NPCLIFE.step()); g('掉落', () => G.lootStep()); g('傳送點', () => G.SC.checkPortals()); g('鏡頭', () => G.SC.step()); g('特效', () => G.fxStep()); return; }   /* r3.826：補回 r3.825 漏掉的 lootStep／SC.step／fxStep（漏了會：特效凍住、地圖武將不動、鏡頭不跟） */
    G.heroStep();
    for (const e of G.E) { G.CURFOE = e; G.oniStep(e); } G.CURFOE = null;   /* r3.599.0：目前在跑的妖怪（各怪物檔的特效依體型放大用） */
    G.E = G.E.filter(e => e.alpha > 0);
    if (G.PARTY) G.PARTY.step();
    G.STORY.step(); if (!(G.TK && G.TK.LIVE && G.TK.LIVE.on)) G.BANTER.step(); G.NPCLIFE.step();   /* 天下爭霸合戰：閒聊不跑（NPCLIFE.step 掛著合戰、事件的每格推進，不能停） */ G.lootStep(); G.SC.checkPortals(); G.SC.step(); G.fxStep();
    if (G.playT % 600 === 0) { G.SAVE.data.hp = G.H.hp; }   // 只改記憶體，不寫入
  };
  G.render = function () {
    ctx.fillStyle = '#0d0b10'; ctx.fillRect(0, 0, G.LW, G.LH);
    if (G.mode === 'load') { const p = G.ASSET.total ? G.ASSET.done / G.ASSET.total : 0; ctx.fillStyle = '#080506'; ctx.fillRect(0, 0, G.LW, G.LH);   /* r3.755.0：載入畫面底色跟首頁淡出、序幕黑幕同一個黑，不再閃一下藍灰 */
      G.txt(err || '載入中…', G.LW / 2, G.LH / 2 - 14, 15, err ? G.C.red : G.C.sub, 'center');
      if (!err) { ctx.fillStyle = 'rgba(243,232,210,.15)'; G.rr(G.LW / 2 - 100, G.LH / 2 + 8, 200, 4, 2); ctx.fill(); ctx.fillStyle = G.C.gold; G.rr(G.LW / 2 - 100, G.LH / 2 + 8, 200 * p, 4, 2); ctx.fill(); }
      return; }
    if (G.mode === 'title') return drawTitle();
    if (G.HOME && G.HOME.live()) G.HOME.leave();   /* 離開首頁：拆掉首頁畫布、釋放貼圖 */
    if (G.mode === 'tenka') { G.TK.draw(); G.UI.drawToast(); G.CHEAT && G.CHEAT.drawFps(); return; }   /* r3.813.0：天下爭霸自己畫，不畫本傳場景 */
    G.drawWorld();
    if (G.mode === 'play') { if (G.MENU.open) { G.MENU.draw(); G.UI.drawToast(); } else if (!G.DLG.active()) G.UI.draw(); else { if (G.SHGTUT && G.HUD2 && G.HUD2.drawTut) G.HUD2.drawTut(); G.DLG.draw(); } }
    if (G.mode === 'end') drawEnd();
    if (G.mode === 'play' && G.SC.trans && !G.MENU.open) (G.inkVeil || G.veil)(1 - Math.abs(G.SC.trans.t - 24) / 24);   /* r3.507.3：換場時把介面（血條旁、對話框按鈕…）也一起蓋住 */
    if (G.mode === 'play' && G.playT < 30) G.veil(1 - G.playT / 30);
    G.CHEAT && G.CHEAT.drawFps();
  };
  function drawTitle() {
    if (G.HOME && G.HOME.frame(!!memo)) { if (memo) return drawMemo(); if (conf) G.HOME.confText(conf, titleB); if (!G.HOME.goT) G.txt('重製版 ' + G.VER, 16 + G.SAFE.l, G.LH - 14 - G.SAFE.b, 10, G.C.dim, 'left', G.FONT, 500); return; }
    /* 不支援 WebGL：一張圖＋文字選單 */
    if (memo) return drawMemo(); if (!titleB.length || titleB[0].w !== 170) layoutTitle(); if (!still) { still = new Image(); still.src = 'a/home2/still.webp?v=' + G.VER; } if (still.width) G.backdrop(still); else { ctx.fillStyle = '#FBE8D8'; ctx.fillRect(0, 0, G.LW, G.LH); }
    if (conf) G.txt('舊進度會先備份，新旅程會覆寫目前存檔', titleB[0].x + 85, titleB[0].y - 18, 11, '#54453a', 'center', G.FONT_S, 700);
    for (const b of titleB) { if (b.sel) { ctx.fillStyle = '#a3281a'; G.rr(b.x, b.y, b.w, b.h, 4); ctx.fill(); } G.txt(b.n, b.x + b.w / 2, b.y + b.h / 2 + 1, 18, b.sel ? '#fff3d6' : '#231c18', 'center', G.FONT_S, 900); }
  }
  let still = null;
  /* ---------- r3.300.0：回憶（結局圖鑑、神諭之地記） ---------- */
  function endList() { const f = G.SAVE.data.flags || {}, E = G.ENDING || {}, S = E.SET || {}, out = [];
    const add = k => { if (!out.includes(k)) out.push(k); };
    if (f.endSeen_true) (S.true || []).forEach(k => add(k === 'true_01' && f.domaMajinEnd ? 'true_01b' : k));
    if (f.endBreak) (E.SETB || []).forEach(add);
    if (f.endSeen_nameless) (S.nameless || []).forEach(add); if (f.endSeen_storm) (S.storm || []).forEach(add);
    if (!f.domaMajinEnd && (f.end || f.ending)) add('doma_01');
    if (f.ng2_done) ['ng2_01', 'ng2_02', 'ng2_03', 'ng2_04'].forEach(add);
    return out; }
  const NG2CAP = { ng2_01: '三神器繞著寶珠轉，地上的法陣亮了起來。', ng2_02: '三百年前，神社的後山。', ng2_03: '光柱裡，她慢慢落了下來。', ng2_04: '那年春天，後山的神社。' };
  function openMemo() { const S = G.SAVE.data; let rec = S.rb && S.rb.last; if (!rec && G.BOOK && G.BOOK.snap) try { rec = G.BOOK.snap(); } catch (e) { rec = null; }
    G.INKP.preload(); memo = { tab: 0, i: 0, list: endList(), rec }; for (const k of memo.list) if (!G.IMG['end_' + k]) G.ASSET.img('end_' + k, 'a/end/' + k + '.webp?v=' + G.VER).catch(() => 0); }
  /* 縮圖：只縮一次 */
  const TH = new WeakMap(); const thumbEnd = im => { let c = TH.get(im); if (!c) { c = document.createElement('canvas'); c.width = c.height = 112; const g = c.getContext('2d'), s = Math.min(im.width, im.height); g.imageSmoothingQuality = 'high'; g.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, 112, 112); TH.set(im, c); } return c; };
  const MEMO = { icon: 'memory', title: '回憶', get pine() { return memo.tab === 1; }, tabs: () => [['結局圖鑑', 0], ['神諭之地記', 1]].map(([t, k]) => ({ t, on: memo.tab === k, f: () => { memo.tab = k; } })), back() { memo = null; layoutTitle(); if (HM()) G.HOME.back(); return true; },
    strip: () => { const m = memo; return m.tab || !m.list.length ? null : { cur: m.i, set: i => { m.i = i; }, items: m.list.map(k => ({ draw: (x, y, r) => { const im = G.IMG['end_' + k]; if (im) G.ctx.drawImage(thumbEnd(im), x - r, y - r, r * 2, r * 2); } })) }; },
    draw(a) { const IP = G.INKP, C = IP.C, z = a.z, m = memo; if (m.tab) { if (G.BOOK && m.rec) return IP.book(a, m.rec); return IP.txt('還沒有可以讀的紀錄', a.x + a.w / 2, a.y + a.h / 2, 15, C.sub, 'center', 700); }
      if (!m.list.length) return IP.txt('還沒有看過的結局', a.x + a.w / 2, a.y + a.h / 2, 15, C.sub, 'center', 700);
      const k = m.list[m.i = Math.min(m.i, m.list.length - 1)], im = G.IMG['end_' + k], cap = ((G.ENDING && G.ENDING.CAP) || {})[k] || NG2CAP[k] || '', ch = 34 * z * Math.max(1, G.FS0()), y0 = G.SAFE.t + 12 * z, mh = a.bot - y0 - ch - 4 * z, mw = a.w; if (!im) return IP.txt('載入中…', a.x + a.w / 2, a.y + a.h / 2, 14, C.sub, 'center', 700);
      const s = Math.min(mw / im.width, mh / im.height), w = im.width * s, h = im.height * s, x = a.x + (a.w - w) / 2 + 4 * z, y = y0 + (mh - h) / 2; ctx.fillStyle = 'rgba(40,26,16,.28)'; ctx.fillRect(x - 1 * z, y + 2 * z, w + 5 * z, h + 5 * z); ctx.fillStyle = '#FFF6E6'; ctx.fillRect(x - 4 * z, y - 4 * z, w + 8 * z, h + 8 * z); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(im, x, y, w, h);
      IP.fit(cap, a.x + a.w / 2, y + h + 4 * z + ch * .55, a.w - 10 * z, 15, C.ink, 'center', 900); } };
  function drawMemo() { G.INKP.frame(MEMO); }
  function drawEnd() {
    const a = Math.min(1, G.endT / 60); G.veil(0.75 * a); ctx.globalAlpha = a;
    G.txt('第一章・序　完', G.LW / 2, G.LH * 0.32, 32, G.C.ink, 'center', G.FONT_S, 900);
    G.txt('旅程仍在繼續……', G.LW / 2, G.LH * 0.32 + 40, 14, G.C.gold, 'center', G.FONT, 700);   // r3.19.1：移除開發用回報文字
    if (G.endT > 60) G.txt('點擊回到標題', G.LW / 2, G.LH - 26 - G.SAFE.b, 12, G.C.dim, 'center', G.FONT, 500);
    ctx.globalAlpha = 1;
  }

  /* ---------- 開機 ---------- */
  G.resize(); G.start();
  G.SAVE.load(); G.resize();   /* r3.309.0：讀到畫質設定後重設解析度 */
  Promise.all([G.ASSET.boot(), G.HOME ? G.HOME.load() : 0]).then(() => { G.toTitle(); }).catch(e => { err = '素材載入失敗，請重新整理'; console.error(e); });
  window.addEventListener('resize', () => { if (G.mode === 'title') layoutTitle(); });
})();
