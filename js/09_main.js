/* ==========================================================================
 * 神諭之地 重製版 — 09_main.js
 * Version : r3.827.0  (2026-12-22)　首頁「旅程回憶」改水墨整頁（結局圖鑑、神諭之地記）
 * 舊版    : r3.826.0  (2026-12-22)　天下爭霸：招式卡與卡面、召喚與隱藏奧義（秘傳試煉）、武將技能分頁、探索用據點自己的地圖與妖怪；電腦後期出兵、買賣；宿場吸引浪人；後期結算與清單畫面加速
 * 舊版    : r3.825.0  (2026-12-21)　天下合戰：拿掉劇情模式介面、城門不變形、補兵輪替修正、雙方援兵、電腦守城與徵兵、戰報細節、調任武將、介面修正
 * 舊版    : r3.818.0  (2026-12-21)　武將差事下回合回報（大成功／一般、出發與回報對話）、建設監工、武將成長與等級特性、修練所、同時施工與建築分類、天下爭霸戰鬥數值；r3.825 天下合戰每格分段防錯
 * 舊版    : r3.817.0  (2026-12-20)　天下爭霸戰鬥改用本傳引擎：攻城守城、探索試煉、出征武將全上場、自動作戰、倒下重整、野戰限時
 * 舊版    : r3.814.0  (2026-12-20)　天下爭霸 F 期（情報、結局、經濟平衡、援兵、交涉、對話場景、城內生活）；UI 檢查工具與按鈕固定寬；終章頭目戰對話不再重播；守護之龍進圖位置；盟友移速／出手頻率、頭目菁英擊退震飛夥伴盟友；本體對話選項固定寬、掉落名牌不重疊；常駐人物對話範圍；天下爭霸的仗（430 TK.LIVE.on）時的判斷
 * 舊版    : r3.813.0  (2026-12-19)　冒險模式入口改名「天下爭霸」並開放；step／render 接上天下爭霸模式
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
  G.MAIN = {
    memo: () => !!memo,   /* 首頁回憶開著（04 用） */
    tap(p) {
      if (G.mode === 'end') { G.toTitle(); return; }
      if (G.mode !== 'title') return;
      if (memo) return;   /* 觸控由 04 交給水墨頁 */
      if (!p) return hasSave ? cont() : fresh();
      if (G.HOME && G.HOME.goT) { if (G.HOME.skip) G.HOME.skip(); return; }
      for (const b of titleB) if (G.UI.hit(p, b)) { if (b.crest || b.pill) return b.f(); if (sel !== b.n) { sel = b.n; layoutTitle(); return; } sel = null; layoutTitle(); if (G.HOME) G.HOME.hit(b); return b.f(); }   /* r3.674.0：第一次點＝選中放大，第二次才執行 */
      if (!conf) { sel = null; layoutTitle(); }
    },
    end() { G.mode = 'end'; G.endT = 0; G.SAVE.flush(); }
  };
  /* r3.300.0：按鈕改右側由上到下（左邊留給首頁圖）；全破後多「冒險模式」（準備中）與「回憶」 */
  const TST = /test\.html$/i.test(location.pathname || '');
  const cleared = () => { const f = (hasSave && G.SAVE.data && G.SAVE.data.flags) || {}; return !!(f.end || f.ending || f.gameClear); };
  /* r3.326.0：首頁改版——主要按鈕放最上面、大一號；全破後的冒險模式、旅程回憶在中間；從頭開始放最後、調暗；整組靠右下。全螢幕改右上家紋圖示 */
  const go = f => () => (G.HOME && G.HOME.go ? G.HOME.go(f) : f());
  function layoutTitle() { const fz = 15 * G.FS(), gap = 10, w = (ctx.font = `900 ${fz}px ${G.FONT_S}`, Math.ceil(Math.max(ctx.measureText('繼續旅程').width, ctx.measureText('旅程回憶').width + 26) + fz * 2)),   /* r3.677.0：框寬＝字寬＋左右各一個字 */ x = G.LW - G.SAFE.r - 18 - w;   /* r3.333.0：照示意圖——按鈕長方框、整組貼右下；拿掉全螢幕鈕（開啟時已自動全螢幕） */
    const L = [hasSave ? { n: '繼續旅程', f: go(cont), main: 1, h: 44 } : { n: '開始旅程', f: go(fresh), main: 1, h: 44 }];
    if (cleared() || TST) L.push({ n: '天下爭霸', f: go(() => G.TK.enter()) });   /* r3.813.0：冒險模式改名「天下爭霸」並開放；測試頁一律顯示 */
    if (cleared()) L.push({ n: '旅程回憶', icon: 'scroll', f: openMemo });
    if (hasSave) L.push({ n: '從頭開始', f: ask });
    L.forEach(b => { b.h = Math.round(fz * 2.1); b.sel = b.n === sel; });   /* r3.674.0：全部同大小；選中的那顆畫的時候放大 */
    const hs = L.map(b => b.h || 40), tot = hs.reduce((a, v) => a + v, 0) + gap * (L.length - 1), y0 = Math.max(56 + G.SAFE.t, G.LH - G.SAFE.b - 20 - tot);
    let y = y0; titleB = conf ? confB().map(b => Object.assign(b, { sel: b.n === sel })) : L.map((b, i) => { const o = Object.assign({ x, y, w, h: hs[i] }, b); y += hs[i] + gap; return o; });
    if (G.HOME) G.HOME.btnX = x; }
  G.toTitle = function () { G.mode = 'title'; hasSave = G.SAVE.has(); sel = hasSave ? '繼續旅程' : '開始旅程'; G.MENU.open = false; G.DLG.list = null; layoutTitle(); if (G.HOME && G.HOME.pickMate) G.HOME.pickMate(); };   /* r3.331.0：回首頁換一組同伴動作 */
  function begin(id, at) { const H = G.H; G.RPG.init(); H.hp = Math.min(H.hpMax, G.SAVE.data.hp || H.hpMax); H.dashCd = 0; H.cd = {}; H.act = null; H.inv = 0;
    const run = () => { G.mode = 'play'; G.playT = 0; G.SC.enter(id, at); }, wid = G.RPG.d().weapon || 'katana';
    if (G.ANIM.get('w_' + wid)) run(); else { G.mode = 'load'; G.ANIM.useWeapon(wid).then(run, e => { console.warn(e); run(); }); } }
  function fresh() { if (hasSave && G.SAVE.backup) G.SAVE.backup(); G.SAVE.newGame(); const d = G.SAVE.data, sc = d && G.D.scenes[d.scene] ? d.scene : 'hub_shrine'; G.SC.def = G.D.scenes[sc]; begin(sc, sc !== 'hub_shrine' && d.x ? [d.x, d.y] : null); }   /* r3.755.0：新遊戲直接進存檔起點（序幕＝城裡）；原本先進神社再自動換到城裡＝畫面先亮一下又被墨蓋掉 */   /* r3.265.0：覆寫前先把舊存檔備份一份（shinyu_remake_save_bak） */
  /* r3.265.0：從頭開始的確認框——列出這份存檔的章節、等級；「保留進度」回標題、「覆寫並開始」才寫入 */
  function ask() { let c = 1, lv = 1, pk = 0; try { const d = G.SAVE.data || {}, r = d.rpg || {}; lv = r.lv || 1; pk = r.pk || 0; c = G.HUB && G.HUB.cur ? G.HUB.cur() : 1; } catch (x) {}
    conf = { c, lv, pk, t: 0 }; sel = '保留進度'; layoutTitle(); }
  function confB() { const w = 150, gap = 22, x0 = (G.LW - w * 2 - gap) / 2, y = (G.LH - 200) / 2 + 136;
    return [{ x: x0, y, w, h: 40, n: '保留進度', noHint: 1, f: () => { conf = null; sel = '從頭開始'; layoutTitle(); } }, { x: x0 + w + gap, y, w, h: 40, n: '覆寫並開始', seal: 1, noHint: 1, f: () => { conf = null; sel = null; layoutTitle(); go(fresh)(); }, warn: 1 }]; }
  function cont() { const d = G.SAVE.data; let at = [d.x, d.y]; const sc = G.D.scenes[d.scene] ? d.scene : 'hub_shrine';
    G.SC.def = G.D.scenes[sc]; if (!G.SC.walkable(at[0], at[1])) at = null; begin(sc, at); }

  G.step = function () {
    G.UI.step();
    if (G.mode === 'end') { G.endT++; return; }
    if (G.mode === 'tenka') { G.TK.step(); return; }   /* r3.813.0：天下爭霸 */
    if (G.mode !== 'play') return;
    if (G.TK && G.TK.LIVE && G.TK.LIVE.on) G.TK.LIVE.tick();   /* 天下爭霸的仗（430）：結算後回天下爭霸 */
    G.playT++;
    if (G.DLG.active()) { G.DLG.step(); G.SC.step(); return; }
    if (G.MENU.open) return;
    if (G.SC.trans) { G.SC.step(); return; }
    if (G.STORY.cut) { G.STORY.cutStep(); G.NPCLIFE.step(); G.SC.step(); G.fxStep(); return; }   // 過場：暫停玩家輸入
    if (G.hitstop > 0) { G.hitstop--; return; }
    if (G.slowT > 0) { G.slowT--; if (G.slowT % 2) { G.SC.step(); return; } }   /* r3.329.0：慢動作（一閃、清場、頭目擊破）——每兩格跑一格 */
    if (G.flash > 0) G.flash--;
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
    if (G.mode === 'tenka') { G.TK.draw(); G.UI.drawToast(); G.CHEAT && G.CHEAT.drawFps(); return; }   /* r3.813.0：天下爭霸自己畫，不畫本傳場景 */
    G.drawWorld();
    if (G.mode === 'play') { if (G.MENU.open) { G.MENU.draw(); G.UI.drawToast(); } else if (!G.DLG.active()) G.UI.draw(); else { if (G.SHGTUT && G.HUD2 && G.HUD2.drawTut) G.HUD2.drawTut(); G.DLG.draw(); } }
    if (G.mode === 'end') drawEnd();
    if (G.mode === 'play' && G.SC.trans && !G.MENU.open) (G.inkVeil || G.veil)(1 - Math.abs(G.SC.trans.t - 24) / 24);   /* r3.507.3：換場時把介面（血條旁、對話框按鈕…）也一起蓋住 */
    if (G.mode === 'play' && G.playT < 30) G.veil(1 - G.playT / 30);
    G.CHEAT && G.CHEAT.drawFps();
  };
  function drawTitle() {
    const TT = G.HOME && G.HOME.ok() ? G.HOME : null;   /* r3.326.0：素材載好走新版（雲霧、墨刷按鈕），沒載好照舊 */
    if (TT) TT.bg(); else G.backdrop(G.IMG.title_bg || G.IMG.W_R01_04, 0.35);   // r3.138.0：首頁背景改富士山頂
    const g = ctx.createLinearGradient(0, G.LH * 0.4, 0, G.LH); g.addColorStop(0, 'rgba(8,5,8,0)'); g.addColorStop(1, 'rgba(8,5,8,.82)'); ctx.fillStyle = g; ctx.fillRect(0, 0, G.LW, G.LH);
    if (memo) return drawMemo();
    const lx = (G.LW - Math.min(220, G.LW * 0.27) - 40) / 2;   /* r3.300.0：標題放左側（右側是按鈕） */
    { const g2 = ctx.createLinearGradient(G.LW * 0.55, 0, G.LW, 0); g2.addColorStop(0, 'rgba(8,5,8,0)'); g2.addColorStop(1, 'rgba(8,5,8,.55)'); ctx.fillStyle = g2; ctx.fillRect(0, 0, G.LW, G.LH); }
    if (TT) { TT.fg(); TT.head(); } else { ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 18; G.txt('神諭之地', lx, G.LH * 0.40, 56, G.C.ink, 'center', G.FONT_S, 900); ctx.restore();
      }
    if (conf) { const w = 380, h = 200, x = (G.LW - w) / 2, y = (G.LH - h) / 2; G.veil(0.6);   /* r3.674.0：確認框改和首頁同一套——深色半透明＋金色雙線切角，不用刺眼紅 */
      if (TT && TT.panel) TT.panel(x, y, w, h); else { ctx.fillStyle = 'rgba(14,9,12,.96)'; G.rr(x, y, w, h, 10); ctx.fill(); ctx.strokeStyle = 'rgba(227,194,122,.7)'; ctx.lineWidth = 1; G.rr(x + .5, y + .5, w - 1, h - 1, 10); ctx.stroke(); }
      G.txt('從頭開始？', G.LW / 2, y + 38, 19, '#f3e9d2', 'center', G.FONT_S, 900);
      G.txt('目前：' + (conf.c > 12 ? '全章完成' : '第 ' + conf.c + ' 章') + '・Lv ' + conf.lv + (conf.pk ? '・巔峰 ' + conf.pk : ''), G.LW / 2, y + 72, 13, '#e3c27a', 'center', G.FONT, 700);
      G.txt('舊進度會先備份一份，但新旅程會覆寫目前存檔。', G.LW / 2, y + 100, 11, '#a8987e', 'center', G.FONT, 500);
      }
    for (const b of titleB) { if (b.crest && TT) { TT.icon(b); continue; } if (b.pill) { G.UI.pill(b, b.n); continue; } if (TT) { ctx.save(); if (!conf) ctx.globalAlpha = TT.btnA ? TT.btnA() : 1; const ok = TT.btn(b); ctx.restore(); if (ok) continue; }
      const r = 6; ctx.fillStyle = b.main ? 'rgba(150,92,36,.95)' : 'rgba(40,28,34,.92)'; G.rr(b.x, b.y, b.w, b.h, r); ctx.fill();   /* r3.300.0：膠囊按鈕，主要按鈕金色 */
      ctx.strokeStyle = b.warn ? 'rgba(224,122,106,.85)' : 'rgba(227,194,122,.75)'; ctx.lineWidth = 1; G.rr(b.x + .5, b.y + .5, b.w - 1, b.h - 1, r); ctx.stroke();
      if (b.sub) { G.txt(b.n, b.x + b.w / 2, b.y + b.h * 0.4, 16, G.C.ink, 'center', G.FONT_S, 900); G.txt(b.sub, b.x + b.w / 2, b.y + b.h * 0.76, 10, G.C.dim, 'center', G.FONT, 600); }
      else G.txt(b.n, b.x + b.w / 2, b.y + b.h / 2 + 1, 16, G.C.ink, 'center', G.FONT_S, 900); }   // r3.19.1：兩顆按鈕同字級
    G.txt('重製版 ' + G.VER, 16 + G.SAFE.l, G.LH - 14 - G.SAFE.b, 10, G.C.dim, 'left', G.FONT, 500);   /* r3.326.0：版本號移左下 */
    if (TT) TT.over();
  }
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
  const MEMO = { icon: 'memory', title: '回憶', get pine() { return memo.tab === 1; }, tabs: () => [['結局圖鑑', 0], ['神諭之地記', 1]].map(([t, k]) => ({ t, on: memo.tab === k, f: () => { memo.tab = k; } })), back() { memo = null; layoutTitle(); return true; },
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
  G.ASSET.boot().then(() => { G.toTitle(); }).catch(e => { err = '素材載入失敗，請重新整理'; console.error(e); });
  window.addEventListener('resize', () => { if (G.mode === 'title') layoutTitle(); });
})();
