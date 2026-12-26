/* ==========================================================================
 * 檔案    : js/245_vp_base.js
 * 版本    : r3.851.0  (2026-12-26)　第七批任務 45 件、獵魔人亞瑟與塞拉（主線、支線、同行）、道場每件一條規則、終章夜晚、擊退任務補怪
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.844.0  (2026-12-25)　任務改版第一批（第 1、2、8、9 章、東村）與第二批（地圖上的妖怪、變異的人和劍豪、整條路堵住、千代丸和鈴）
 * 舊版    : r3.826.0  (2026-12-22)　天下爭霸：招式卡與卡面、召喚與隱藏奧義（秘傳試煉）、武將技能分頁、探索用據點自己的地圖與妖怪；電腦後期出兵、買賣；宿場吸引浪人；後期結算與清單畫面加速
 * 舊版    : r3.433.0  (2026-12-05)　委託人記號在場時，居民版不出現（伊莎貝拉重複）
 * 舊版    : r3.392.0  (2026-12-04)　居民依劇情進度出現（船長、水手、獵人）；劇情步驟與獵人戰線時不自動出怪
 * 說明    : 一、地圖：E01 無名之島、E02 聖露西亞港、E03 霍爾頓村、E04 黑松林、E05 瓦拉克古堡前庭、E06 王座廳（world.json；陸路出口互通）。
 *               圖層（a/vp/layers.json）：E05 四座石像鬼（依 y 排序，G.VP.hide('E05','gargoyle_1') 可藏起）；
 *               E06 兩盞吊燈（地影畫在地板、燈體畫在角色上方）。
 *           二、聖露西亞港 E02：9 位居民＋亞瑟、塞拉站在定點，待機與專屬動作輪流播；點擊對話（vp_end 前後兩套台詞）。
 *           三、魔物（enemies.json vp_*）：E03 村民＋血蝙蝠、E04 狼人＋食屍鬼、E05 騎士＋石像鬼＋血蝙蝠；精英新娘、狼人首領偶爾出現。
 *               劇情（外傳二第 1～9 場）、獵人戰線、德古拉另外實作；目前從測試選單「地圖 › 外傳」進入。
 * 依賴    : 02_scene、12_anim、20_npc（AMB 圖集索引）、52_hub（marks）、226（OCC 排序）、03_actors（spawnOni／autoSpawn）
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC, A = G.ANIM, ctx = G.ctx, HH = () => G.HERO_H, TK = 1000 / 60, F = () => G.SAVE.data.flags;
  const say = (who, text, pid) => ({ who, text, pid });
  /* ============================ 圖層 ============================ */
  let LAY = null; fetch('a/vp/layers.json?v=' + G.VER).then(r => r.json()).then(j => { LAY = j; }).catch(() => {});
  const IM = {}; const img = n => { let im = IM[n]; if (!im) { im = IM[n] = new Image(); im.src = 'a/vp/' + n + '.webp?v=' + G.VER; } return im.complete && im.naturalWidth ? im : null; };
  const HID = {};   /* 'E05:gargoyle_1' → true */
  const lay = role => (LAY && LAY[SC.id] || []).filter(l => l.role === role && !HID[SC.id + ':' + l.id]);
  const drawL = l => { const im = img(l.img); if (im) ctx.drawImage(im, l.pos[0] - l.anc[0], l.pos[1] - l.anc[1], l.size[0], l.size[1]); };
  (function hkO() { const O = G.OCC; if (!O || !O.add) return setTimeout(hkO, 80); const oa = O.add.bind(O);
    O.add = function (L) { oa(L); for (const l of lay('perched_statue').concat(lay('ground_prop'))) L.push({ y: l.pos[1], oc: { fn: () => drawL(l) } });
      if (SC.id === 'E02') for (const r of RES) if (r.u && resOk(r.key)) L.push({ y: r.y, oc: { fn: () => drawRes(r) } }); }; })();
  const dl0 = G.drawLoot; G.drawLoot = function () { for (const l of lay('floor_shadow')) drawL(l); return dl0.apply(this, arguments); };
  const df0 = G.drawFx; G.drawFx = function () { const r = df0.apply(this, arguments); for (const l of lay('overhead_prop')) drawL(l); return r; };

  /* ============================ 聖露西亞港居民 ============================ */
  const end = () => !!F().vp_end;
  const R0 = [
    ['n_ep_isabella', '伊莎貝拉', 'captain', 0, 'command', ['港口的守衛擋不住，教會的人去了也沒回來……', '我的船停在這裡。要出海，跟我說一聲。'], ['你救了我的故鄉。這份恩情，我一輩子都還不完。', '我的船，以後就是你的船。']],
    ['n_ep_erik', '埃里克', [790, 700], 0, 'drink', ['北方的奶奶說，吸血鬼最怕的是勇氣。……我是不太信啦。'], ['我想回北方一趟。告訴奶奶，故事是真的。']],
    ['n_ep_marco', '馬可', [870, 690], -1, 'dice', ['表姊她……不，我不想說這個。'], ['南方的海，今年我想去看看。帶上那張照片。']],
    ['n_ep_vandermeer', '范・德・梅爾', 'market', 1, 'trade', ['生意？現在誰有心情做生意。……不過，你要買東西，我還是賣。'], ['東方來的英雄！我這裡有好東西，算你便宜一點。'], [['看看貨', 'peddler_e02'], ['買藥', 'med_e02'], ['買點雜貨', 'goods_e02']]],
    ['n_ep_guard', '衛兵隊長', 'guard_post', -1, 'watch', ['晚上不要出城。北邊的石橋，天黑以後就封起來。'], ['石橋今晚不封了。……好久沒有睡過一個整覺。']],
    ['n_ep_fisher', '老漁夫', [470, 640], 1, 'mend', ['這幾天晚上，海上有紅色的霧往森林那邊飄。'], ['霧散了。今天早上，魚又回來了。']],
    ['n_ep_nun', '修女', 'church', -1, 'brew', ['我能做的，只有準備藥草和祈禱。……可是祈禱好像沒有用。'], ['我要去霍爾頓的墓園。替每個人念一次名字。']],
    ['n_ep_flower', '賣花少女', 'fountain', 1, 'offer', ['花賣不出去。大家都不出門了。'], ['買一束花吧？……要送去霍爾頓的。']],
    ['n_ep_tavern', '酒館老闆', 'tavern', 1, 'pour', ['喝一杯？今晚不收錢。……反正不知道還有沒有明天。'], ['喝一杯？今晚還是不收錢。……這次是慶祝。']],
    ['n_ep_hunter_m', '亞瑟', [440, 452], 1, null, ['城堡的門，晚上會自己開。……那不是邀請。'], ['聖水快用完了。修女說明天才做得好。', '港口的孩子問我能不能學鞭子。我說，先學會跑。', '村子和森林，還有漏網的。我們輪流去巡。']],
    ['n_ep_hunter_f', '塞拉', [500, 462], -1, null, ['修女的藥草很好。……可惜治不了被咬的人。'], ['難得可以坐下來。……腳好痠。', '賣花的女孩，每次都多送我一朵。我也不知道為什麼。', '古堡那邊，每天晚上都要去一次。……那裡最多。']]];
  const RES = []; let resFor = null, talkN = 0;
  /* r3.392.0：居民依進度出現——船長與兩位水手 vp_wreck 後才在港口；獵人 vp_hunter 後（村莊、森林那段）與 vp_end 後；劇情步驟正用到的人物（任務 NPC）先藏起 */
  const Q = () => G.QST, qBusyU = (map, u) => { const QS = Q(); return !!(QS && QS.L && QS.L.some(q => { const s = QS.cur(q.id); return s && s.map === map && (s.u === u || (s.hid && s.hid.includes(u))); })); };   /* hid＝這一步的戲自己會放這幾個人，常駐的先收 */
  const qBusyMap = map => { const QS = Q(); return !!(QS && QS.L && QS.L.some(q => { const s = QS.cur(q.id); return s && s.map === map && /^v[phs]_/.test(q.id); })); };
  const qMark = key => { const QS = Q(), nm = (R0.find(r => r[0] === key) || [])[1]; return !!(QS && (QS.marks || []).some(m => !m.dead && m.x > -999 && ((m.n && m.n.u === key) || (nm && m.label === nm)))); };   /* r3.433.0：任務記號已經放了這個人（委託人）→ 居民版先藏，不會兩個伊莎貝拉 */
  function resOk(key) { const f = F(); if (qBusyU('E02', key) || qMark(key)) return false; if ((G.NPC || []).some(n => n && n.amb && n.u === key && n.x > -900 && n._evc)) return false;   /* 任務演完還留在原地的同一個人，離開畫面以後常駐的才回來 */ if (/isabella|erik|marco/.test(key)) return !!f.vp_wreck; if (/hunter/.test(key) && ((G.VHQ && G.VHQ.away()) || (G.SZFOL && G.SZFOL.on && G.SZFOL.on(/_f$/.test(key) ? 'vs' : 'vm')))) return false; if (/hunter/.test(key)) return !!(f.vp_end || (f.vp_hunter && !f.vp_forest)); return true; }
  function setupRes() { RES.length = 0; resFor = SC.id; const N = SC.def.nodes || {};
    for (const [u, nm, at, face, sp, pre, post, shop] of R0) { const p0 = typeof at === 'string' ? N[at] : at; if (!p0) continue; const p = (SC.snap && SC.snap(p0[0], p0[1], 'walk', 80)) || p0;
      const r = { u: null, key: u, nm, x: p[0], y: p[1], face: face || 1, sp, pre, post, shop, ph: Math.random() * 4000, t0: G.t };
      Promise.resolve(A.load(u)).then(() => { r.u = A.get(u); }).catch(() => {}); RES.push(r); } }
  function drawRes(r) { const u = r.u, X = u.act; let c = X.idle, ms = G.t * TK + r.ph;
    if (r.sp && X[r.sp]) { const cyc = 9000, m = ms % cyc; if (m > 5000) { c = X[r.sp]; ms = m - 5000; } }
    const fr = A.frameAt(c, ms, null, true) || c.f[0], s = HH() * SC.depth(r.y) / (u.refH || 130);
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(r.x, r.y, HH() * 0.22, HH() * 0.07, 0, 0, 6.283); ctx.fill(); ctx.restore();
    A.draw(u, fr, r.x, r.y, s, r.face < 0, 1); }
  setInterval(() => { try { if (SC.id !== 'E02') { if (resFor) { resFor = null; RES.length = 0; } return; } if (resFor !== 'E02' && !SC.trans) setupRes();
      const HB = G.HUB; if (!HB || !HB.marks || SC.trans) return;
      for (const r of RES) { const id = 'vpres_' + r.key, ok = resOk(r.key), has = HB.marks.some(m => m.id === id); if (!ok) { if (has) HB.marks = HB.marks.filter(m => m.id !== id); continue; } if (has) continue;
        HB.marks.push({ id, x: r.x, y: r.y - 4, label: r.nm, kind: 'talk', main: false, run: () => { const talk = () => { const L = end() ? r.post : r.pre; return [say(r.nm, L[(talkN++) % L.length], r.key.slice(2))]; }; if (r.shop && G.SHOPTALK) return shopTalk(r, talk); G.DLG.start(talk()); } }); } } catch (x) {} }, 700);
  /* r3.843.0：會做生意的居民（最後一欄 shop）：聊一句再選要看什麼；救回霍爾頓以後算便宜一成 */
  function shopTalk(r, talk) { const n = { name: r.nm, pid: r.key.slice(2), disc: end() ? 0.9 : 1 }; G.SHOPTALK(n, { chat: talk, acts: r.shop.map(([label, id]) => ({ label, run: () => G.SHOP.open(id, n) })) }); }

  /* ============================ 魔物 ============================ */
  const FOES = { E03: ['vp_villager_m', 'vp_villager_f', 'vp_bats'], E04: ['vp_werewolf', 'vp_ghoul', 'vp_bats'], E05: ['vp_knight', 'vp_gargoyle', 'vp_bats'] };
  const ELITE = { E03: 'vp_bride', E04: 'vp_wolf_alpha', E05: 'vp_bride' };
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en0(id); const L = FOES[id]; if (!L) return;
    G.ASSET.enemies(L.concat([ELITE[id]]));
    G.STORY.later(60, () => { if (SC.id !== id) return; const t0 = G.t; const wait = () => { if (SC.id !== id) return; if (!L.every(k => G.enemyUnit(k)) && G.t - t0 < 600) return G.STORY.later(20, wait);
        if (qBusyMap(id) || (G.VPH && G.VPH.line(id))) return;   /* r3.392.0：劇情步驟、獵人戰線時不自動出怪 */
        const def = SC.def; def.foes = L; def.safe = false; def.spawn = [3, 5]; SC.autoSpawn();
        if (Math.random() < 0.35 && G.enemyUnit(ELITE[id]) && !(G.QSTAGE && G.QSTAGE.Z && G.QSTAGE.Z.q0)) { const c = def.nodes.center, e = G.spawnOni(c[0] + 200, c[1], 30, def.lv || 106, ELITE[id]); if (e) { e.elite = ELITE[id] === 'vp_bride' ? '吸血鬼新娘' : '狼人首領'; e.hp = e.hpMax = e.hpMax * 3; e.ratio *= 1.0; } } };
      wait(); }); };

  /* 外傳二地圖不出日本的路邊事件（地藏、祠、寶箱事件） */
  (function he() { const EV = G.EV; if (!EV || !EV.enter) return setTimeout(he, 80); const e0 = EV.enter; EV.enter = function (id) { if (/^E\d\d$/.test(id) && !(G.TK && G.TK.LIVE && G.TK.LIVE.on)) {   /* r3.826：天下爭霸的仗照常進場 */  EV.cur = null; EV.props = []; EV.wprops = []; G.NPC = G.NPC.filter(n => !n.wp); if (G.MYE && G.MYE.enter(id)) EV.cool = 1; return; }   /* r3.844.0：地圖上的妖怪（355）、堵路的東西（24）這裡也會有 */ return e0.apply(this, arguments); }; })();
  /* 半身像名稱 */
  (function bn() { const D = G.DLG; if (!D || !D.BN) return setTimeout(bn, 60); Object.assign(D.BN, { '伊莎貝拉': 'ep_isabella', '埃里克': 'ep_erik', '馬可': 'ep_marco', '范・德・梅爾': 'ep_vandermeer', '衛兵隊長': 'ep_guard', '老漁夫': 'ep_fisher',
      '修女': 'ep_nun', '賣花少女': 'ep_flower', '酒館老闆': 'ep_tavern', '亞瑟': 'ep_hunter_m', '塞拉': 'ep_hunter_f' }); })();
  G.VP = { L: () => LAY, hide: (m, id) => { HID[m + ':' + id] = 1; }, show: (m, id) => { delete HID[m + ':' + id]; }, RES, FOES, ELITE, qBusyMap };
})();
