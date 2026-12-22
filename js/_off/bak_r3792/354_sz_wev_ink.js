/* ==========================================================================
 * 檔案    : js/354_sz_wev.js
 * 版本    : r3.781.0  (2026-12-16)　山賊殘部（先借本傳山賊）、放走屠剛的護送少一次埋伏、世界頭目鑿齒／封豨、器紋 5%、兇獸懸賞、昭寧的龍紋玉（飾品）
 * 舊版    : r3.780.0  (2026-12-16)　朱厭結緣後，拒馬關攻關少一波（355）
 * 舊版    : r3.778.0  (2026-12-16)　新增：神州世界事件與世界頭目（FINALE_SHENZHOU_PLAN v3 11.13）
 * 說明    : 一、開放：「一個月」結束（szm_done）後；只在神州地圖出現（本傳、外傳的世界事件照舊只在原本的地圖）。
 *              每 10 分鐘輪替一次、同類型不連續；只挑去過的地圖。右上提醒、點了傳送都照原本的世界事件。
 *           二、六種：
 *              防衛・兇獸侵村（天京外圍城鎮、神農架入口村、九黎寨）：3 波＋菁英。
 *              防衛・沙鬼攻關（拒馬關）：8 波沙鬼兵；第 3、6 波多一隻沙鬼百夫長；第 8 波旱魃收尾；蒙驍＋官兵 4 名出城迎戰；
 *                   關門耐久（沒人擋的沙鬼會往關門推，貼到門上就扣耐久），歸零＝失敗。
 *              剿滅・沙鬼兵營（關下山谷、西北荒漠）：3 波＋百夫長。
 *              救援・官兵圍攻精英（外圍官道、關下山谷）：4 名官兵圍攻強化精英；官兵全倒＝失敗。
 *              奪還・水虎搶珠（醉仙湖岸）／魑魅搶祭品（涿鹿平原）：150 秒內打退 2 波。
 *              護送・商隊（外圍官道、西北荒漠）：車往右走（主角離太遠會停），路上 3 次埋伏；車耐久歸零＝失敗，到達依耐久給獎勵。
 *           三、世界頭目：每 30 分鐘宣告一次、15 分鐘內有效：饕餮、檮杌（放大＋血 ×25），以及打倒過的終章頭目幻影（夔王、九嬰、相柳、修蛇）。
 * 存檔    : G.SAVE.data.szw { k, map, until, done, last }、szwb { id, map, n, until, next, done }
 * 依賴    : 22_event（EV.WEV／H／world／tryWorld／enter）、348_sz_maps（G.SZM.SCN、EV.world 在神州時的處理）、281_mapally（G.MALLY）、
 *           349_sz_folk（n_sz_carriage）、26_boss（B.start）、351（G.SZZY.open：打倒過的頭目）
 * ========================================================================== */
'use strict';
(function boot() {
  const EV = G.EV; if (!EV || !EV.WEV || !EV.H || !EV.world || !G.SZM || !G.SZM.SCN || !G.STORY || !G.OCC) return setTimeout(boot, 100);
  const X = EV.H, WEV = EV.WEV, SC = G.SC, H = G.H, A = G.ANIM, S = () => G.SAVE.data, F = () => G.SAVE.data.flags, AM = G.AMB;
  const nm = id => (G.D.scenes[id] || {}).name || id, rnd = a => a[Math.floor(Math.random() * a.length)], HK = y => G.HERO_H * SC.depth(y);
  const inSZ = () => !!(SC.id && G.SZM.SCN[SC.id]), open = () => !!F().szm_done;
  const elx = (n, x, y, life) => { try { G.YSK.ELFX.go({ x, y, face: 1 }, n, x, y, { g: 1 }, life || 30); } catch (_) {} };
  const SG = ['sz_shagui_blade', 'sz_shagui_bow', 'sz_shagui_rider'];
  const foesAt = id => ((G.SZM.SCN[id] || {}).foes || []).filter(X.has);
  const eliteOf = L => { const e = L.map(t => t + '_elite').find(X.has); return e || L[0]; };

  /* ---------- 一、六種事件（掛進 WEV；need＝false：本傳的輪替不會抽到） ---------- */
  const D = {
    sz_invade: { n: '兇獸侵村', T: '防衛', maps: ['SZ04', 'SZ14', 'SZ34'], d: m => '山海經的兇獸攻進了「' + nm(m) + '」！', start(c) {
        const src = { SZ04: 'SZ03', SZ14: 'SZ15', SZ34: 'SZ33' }[SC.id] || 'SZ03', f = foesAt(src).length ? foesAt(src) : ['sz_zheng', 'sz_bo'];
        AM.list.forEach(n => { if (!n.an && Math.random() < 0.5) AM.bubble(n, rnd(['救命啊！', '妖怪進村了！', '快把門關上！']), 140); });
        X.waves(c, [[f, 6], [f, 8], [f, 5, { elite: eliteOf(f), ek: 7 }]], () => { X.reward(c, 4, 2, 3); X.finish(c, '守住了' + nm(SC.id), '妖玉 +3');
          AM.list.forEach(n => { if (!n.an && Math.random() < 0.5) AM.bubble(n, rnd(['得救了！', '謝謝你們！', '今晚加菜！']), 140); }); });
        c.obj = () => '兇獸侵村（第 ' + (c.wi + 1) + '／3 波）'; } },
    sz_pass: { n: '沙鬼攻關', T: '防衛', maps: ['SZ22'], d: () => '沙鬼兵又來攻拒馬關了！', start(c) { passStart(c); } },
    sz_camp: { n: '沙鬼兵營', T: '剿滅', maps: ['SZ23', 'SZ24'], d: m => '沙鬼兵在「' + nm(m) + '」紮了營', start(c) { const p = X.spot(280, 420);
        X.waves(c, [[SG, 7, { cx: p[0], cy: p[1] }], [['sz_shagui_bow', 'sz_shagui_rider'], 8, { cx: p[0], cy: p[1] }], [SG, 5, { cx: p[0], cy: p[1], elite: 'sz_shagui_rider', ek: 8, onE: e => { e.name = '沙鬼百夫長'; } }]],
          () => { X.reward(c, 4, 2, 3); X.finish(c, '剿滅沙鬼兵營', '妖玉 +3'); });
        c.obj = () => '沙鬼兵營（第 ' + (c.wi + 1) + '／3 波）'; } },
    sz_bandit: { n: '山賊殘部', T: '剿滅', maps: ['SZ06', 'SZ07'], d: m => '黑虎寨的殘黨又在「' + nm(m) + '」聚起來了', start(c) { const p = X.spot(260, 420), B = X.BANDIT;   /* r3.781.0：先借本傳的山賊圖 */
        X.waves(c, [[B, 7, { cx: p[0], cy: p[1] }], [['bandit_archer', 'bandit_axe'], 8, { cx: p[0], cy: p[1] }], [B, 5, { cx: p[0], cy: p[1], elite: 'bandit_leader', ek: 8, onE: e => { e.name = '殘黨頭目'; } }]],
          () => { X.reward(c, 4, 2, 3); X.finish(c, '剿滅山賊殘部', '妖玉 +3'); });
        c.obj = () => '山賊殘部（第 ' + (c.wi + 1) + '／3 波）'; } },
    sz_rescue: { n: '官兵圍攻精英', T: '救援', maps: ['SZ03', 'SZ23'], d: m => '「' + nm(m) + '」的官兵正在圍攻一隻大妖怪', start(c) { rescueStart(c); } },
    sz_snatch: { n: '搶回寶物', T: '奪還', maps: ['SZ27', 'SZ33'], d: m => m === 'SZ27' ? '水虎搶走了鮫人的珠子！' : '魑魅搶走了九黎的祭品！', start(c) { snatchStart(c); } },
    sz_escort: { n: '護送商隊', T: '護送', maps: ['SZ03', 'SZ24'], d: m => '商隊要穿過「' + nm(m) + '」，需要人護送', start(c) { escortStart(c); } } };
  for (const k in D) WEV[k] = Object.assign({ need: () => false }, D[k]);

  /* 沙鬼攻關 */
  function passStart(c) { const gx = 260, gy = 660; c.gate = 100; c.ally = [];
    const sold = [['n_sz_meng_xiao', '蒙驍', 1.6], ['n_sz_frontier_soldier', '官兵', 1], ['n_sz_frontier_soldier', '官兵', 1], ['n_sz_frontier_soldier', '官兵', 1], ['n_sz_frontier_soldier', '官兵', 1]];
    if (G.MALLY) sold.forEach(([u, n, k], i) => { try { c.ally.push(G.MALLY.spawn({ map: SC.id, u, x: 420 + i * 40, y: 600 + (i % 2) * 70, lv: c.lv, hpK: 2 * k, atkK: 0.6 * k, leash: G.HERO_H * 10, name: n })); } catch (_) {} });
    G.DLG.start([{ who: '蒙驍', text: '沙鬼又來了！開城門——跟我出去！' }]);
    const W = []; for (let i = 0; i < 8; i++) { const o = { cx: 1450, cy: 650, r0: 60, r1: 200 }; if (i === 2 || i === 5) Object.assign(o, { elite: 'sz_shagui_rider', ek: 5, lvUp: 0, onE: e => { e.name = '沙鬼百夫長'; } });
      if (i === 7) Object.assign(o, { elite: X.has('hanba') ? 'hanba' : 'sz_shagui_rider', ek: 14, onE: e => { e.name = '旱魃'; e.boss = true; e.ratio *= 1.4; elx('drought', e.x, e.y, 60); G.UI.banner('旱魃', '沙鬼的舊主……全場變熱了'); G.DLG.start([{ who: '蒙驍', text: '那是……沙鬼的主子？' }]); } });
      W.push([SG, i === 7 ? 4 : 10, o]); }
    if (F().szy_zhuyan) W.splice(3, 1);   /* 355：朱厭結緣＝少一波 */
    X.waves(c, W, () => { X.reward(c, 6, 3, 5); X.finish(c, '守住拒馬關', '妖玉 +5'); G.DLG.start([{ who: '蒙驍', text: '守住了！今晚伙夫加菜！' }]); });
    c.obj = () => '沙鬼攻關（第 ' + (c.wi + 1) + '／' + W.length + ' 波）　關門耐久 ' + Math.max(0, Math.ceil(c.gate)) + '%';
    c.step = () => { if (c.done) return; const cap = new Map();   /* 每名官兵最多擋住 1 隻；擋不住的沙鬼會往關門推 */
      for (const e of G.E) { if (!e.ev || e.st === 'dead' || e.hp <= 0 || e.boss) continue;
        const al = c.ally.find(a => a && a.hp > 0 && Math.hypot(a.x - e.x, a.y - e.y) < HK(e.y) * 1.6 && (cap.get(a) || 0) < 1); if (al) cap.set(al, (cap.get(al) || 0) + 1);
        const far = Math.hypot(e.x - H.x, e.y - H.y) > HK(e.y) * 2 && !al;
        if (far && e.st === 'walk' && !e.mv) { const nx = e.x - 1.6; if (nx > gx + 40 && SC.walkable(nx, e.y)) { e.x = nx; e.face = -1; } }
        if (e.x < gx + 120) { c.gate -= 0.012; if (G.t % 45 === 0) elx('wall_impact', gx + 40, gy, 20); } }
      if (c.gate <= 0) { X.fail(c, '關門被攻破了'); for (const e of G.E) if (e.ev && e.st !== 'dead') { e.hp = 0; e.st = 'dead'; } } }; }
  /* 救援 */
  function rescueStart(c) { const p = X.spot(240, 340), f = foesAt(SC.id).length ? foesAt(SC.id) : SG; c.sold = []; c.obj = () => '救援：打倒精英（官兵 ' + c.sold.filter(s => s && s.hp > 0).length + '／4）';
    for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.4, x = p[0] + Math.cos(a) * 130, y = p[1] + Math.sin(a) * 50, q = (SC.snap && SC.snap(x, y, 'walk', 120)) || [x, y];
      if (G.MALLY) try { c.sold.push(G.MALLY.spawn({ map: SC.id, u: 'n_sz_frontier_soldier', x: q[0], y: q[1], lv: c.lv, hpK: 2, atkK: 0.6, mortal: 1, leash: G.HERO_H * 9, face: q[0] < p[0] ? 1 : -1, name: '官兵' })); } catch (_) {} }
    X.load([eliteOf(f)]).then(() => { if (EV.cur !== c) return; const e = X.elite(G.spawnOni(p[0], p[1], 30, c.lv + 3, eliteOf(f)), 5); e.ev = 1; c.boss = e; c.spawned = 1; });
    G.DLG.start([{ who: '官兵', text: '這隻太硬了！快來幫忙！' }]);
    c.step = () => { if (c.done || !c.spawned) return; const live = c.sold.filter(s => s && s.hp > 0).length;
      if (c.boss.st === 'dead' || c.boss.hp <= 0) { X.reward(c, 2.5 + live * 0.5, 2, 2 + live); X.finish(c, '救援成功', '官兵 ' + live + ' 名平安・妖玉 +' + (2 + live)); return; }
      if (c.sold.length && !live) { c.boss.hp = 0; c.boss.st = 'dead'; X.fail(c, '官兵都倒下了，大妖怪帶傷逃走'); } }; }
  /* 奪還 */
  function snatchStart(c) { const lake = SC.id === 'SZ27', f = lake ? ['sz_shuihu'] : ['sz_chimei'], who = lake ? 'n_sz_jiao_girl' : 'n_sz_jiuli_elder', wn = lake ? '鮫人少女' : '九黎長老';
    const p = X.spot(160, 260); AM.add(who, p[0], p[1], { hold: 1, name: wn }).then(n => { if (n) { c.npc = n; AM.bubble(n, lake ? '珠子被搶走了！' : '祭品……被搶走了！', 160); } });
    c.t0 = G.t; c.obj = () => '奪還：' + Math.max(0, 150 - Math.floor((G.t - c.t0) / 60)) + ' 秒內打退（第 ' + (c.wi + 1) + '／2 波）';
    X.waves(c, [[f, 7], [f, 5, { elite: eliteOf(f), ek: 5, onE: e => { e.name = lake ? '水虎頭目' : '魑魅頭目'; } }]], () => { X.reward(c, 3.5, 2, 3);
      try { if (G.ITEMS) G.ITEMS.add(lake ? 'sz_pearl' : 'sz_specialty', 1); } catch (_) {}
      if (c.npc) AM.bubble(c.npc, lake ? '珠子回來了！謝謝你們！' : '祖先保佑……謝謝。', 180); X.finish(c, '搶回來了', '妖玉 +3'); });
    c.step = () => { if (!c.done && G.t - c.t0 > 150 * 60) { for (const e of G.E) if (e.ev && e.st !== 'dead') { e.hp = 0; e.st = 'dead'; } X.fail(c, lake ? '水虎帶著珠子逃進湖裡了' : '魑魅帶著祭品跑了'); } }; }
  /* 護送 */
  const CART = { on: 0, x: 0, y: 0, ms: 0, go: 0 };
  function escortStart(c) { const w = SC.def.w || 1672, y = 680; Object.assign(CART, { on: 1, x: 140, y, ms: 0, go: 0, hp: 100, end: w - 160 }); if (!A.get('n_sz_carriage')) A.load('n_sz_carriage').catch(() => {});
    const spare = F().sz_tugang && F().sz_tugang !== 'kill'; c.amb = spare ? [0.4, 0.8] : [0.3, 0.6, 0.85]; c.ai = 0; c.keepSpawn = 0; c.esc = 1;
    G.DLG.start(spare ? [{ who: '商隊的車夫', text: '屠剛的驛站派了人帶路，說繞開了一段山路。' }, { who: '商隊的車夫', text: '……那個人，以前是山賊吧？現在倒是挺可靠的。' }] : [{ who: '商隊的車夫', text: '路上不太平……拜託跟緊一點。' }]);
    c.obj = () => '護送商隊：' + Math.round((CART.x - 140) / (CART.end - 140) * 100) + '%　車耐久 ' + Math.max(0, Math.ceil(CART.hp)) + '%';
    c.step = () => { if (c.done) return; const near = Math.abs(H.x - CART.x) < HK(CART.y) * 4, busy = G.E.some(e => e.ev && e.st !== 'dead' && e.hp > 0);
      CART.go = near && !busy ? 1 : 0; if (CART.go) CART.x += 0.9; CART.ms += 1000 / 60;
      const pr = (CART.x - 140) / (CART.end - 140); if (c.ai < c.amb.length && pr >= c.amb[c.ai]) { c.ai++; const f = foesAt(SC.id).length ? foesAt(SC.id) : SG;
        X.load(f).then(() => { for (let i = 0; i < 5 + c.ai; i++) { const q = X.spot(140, 260, CART.x + 200, CART.y), e = G.spawnOni(q[0], q[1], 20 + i * 15, c.lv, rnd(f)); e.ev = 1; } G.UI.toast('埋伏！保護車子'); }); }
      for (const e of G.E) if (e.ev && e.st !== 'dead' && e.hp > 0 && Math.hypot(e.x - CART.x, (e.y - CART.y) * 1.6) < HK(CART.y) * 1.2) CART.hp -= 0.02;
      if (CART.hp <= 0) { CART.on = 0; X.fail(c, '車子被毀了'); for (const e of G.E) if (e.ev && e.st !== 'dead') { e.hp = 0; e.st = 'dead'; } return; }
      if (CART.x >= CART.end) { const k = CART.hp / 100; CART.go = 0; X.reward(c, 2.5 + 2.5 * k, k > 0.6 ? 3 : 2, 2 + Math.round(3 * k)); X.finish(c, '商隊平安抵達', '車耐久 ' + Math.ceil(CART.hp) + '%'); G.STORY.later(120, () => { CART.on = 0; }); } }; }
  (function hk() { const OC = G.OCC, oa = OC.add.bind(OC); OC.add = function (Ls) { oa(Ls); if (!CART.on || !inSZ()) return; Ls.push({ y: CART.y, oc: { fn: drawCart } }); }; })();
  function drawCart() { const un = A.get('n_sz_carriage'); if (!un || !un.act) return; const rec = un.act[CART.go ? 'go' : 'idle'] || un.act.idle; if (!rec) return; const s = SC.depth(CART.y), sc = G.HERO_H * 0.96 * s / (un.refH || 132);
    A.draw(un, A.frameAt(rec, CART.ms), CART.x, CART.y, sc, false, 1);
    const c = G.ctx, w = 90 * s; c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(CART.x - w / 2, CART.y - 150 * s, w, 6); c.fillStyle = CART.hp > 40 ? '#7fd36b' : '#e07a6a'; c.fillRect(CART.x - w / 2, CART.y - 150 * s, w * Math.max(0, CART.hp) / 100, 6); }

  /* ---------- 二、輪替 ---------- */
  const KS = Object.keys(D);
  function szWorld() { const s = S(), now = Date.now(); let w = s.szw; if (w && w.until > now) return w; if (!open()) return { k: null, map: null, until: now + 60000, done: 1 };
    const seen = s.seen || {}, busy = EV.busyX || (() => false), last = w && w.k ? WEV[w.k].T : null;
    const L = []; for (const k of KS) { if (last && D[k].T === last && KS.some(q => D[q].T !== last)) continue; for (const m of D[k].maps) if (seen[m] && G.D.scenes[m] && !busy(m)) L.push([k, m]); }
    if (!L.length) { w = s.szw = { k: null, map: null, until: now + 2 * 60000, done: 1 }; return w; }
    const [k, map] = rnd(L); w = s.szw = { k, map, until: now + 10 * 60000, done: 0 }; G.SAVE.markDirty();
    if (G.mode === 'play' && inSZ()) G.UI.banner('世界事件：' + D[k].n, D[k].d(map)); return w; }
  const w0 = EV.world; EV.world = function () { return inSZ() ? szWorld() : w0.apply(this, arguments); };
  const t0 = EV.worldText; EV.worldText = function () { if (!inSZ()) return t0.apply(this, arguments); const w = szWorld(), m = Math.max(0, Math.ceil((w.until - Date.now()) / 60000));
    let t = !w.k ? (open() ? '暫無' : '一個月後開放') : (w.done ? '（已完成）' : '') + D[w.k].T + '・' + D[w.k].n + '・' + nm(w.map) + '　剩 ' + m + ' 分'; const b = wbNow(); if (b) t += '　｜　世界頭目：' + b.n + '・' + nm(b.map) + '　剩 ' + Math.max(0, Math.ceil((b.until - Date.now()) / 60000)) + ' 分'; return t; };
  const g0 = EV.goWorld; EV.goWorld = function () { if (!inSZ()) return g0.apply(this, arguments); const w = szWorld(), b = wbNow();
    const tgt = w.k && !w.done ? w.map : b ? b.map : null; if (!tgt) return G.UI.toast(open() ? '神州大陸目前沒有世界事件' : '神州的世界事件，一個月後開放');
    const lk = EV.bossLock && EV.bossLock(); if (lk) return G.UI.toast(typeof lk === 'string' ? lk : '頭目戰中，不能離開'); if (EV.cur && !EV.cur.done && !EV.cur.quiet) return G.UI.toast('目前的事件還沒結束');
    if (SC.id === tgt) { if (EV.tryWorld) EV.tryWorld(); return; } if (G.HUB && G.HUB.travel) G.HUB.travel(0, '你們趕往「' + nm(tgt) + '」……', [], tgt); else SC.trans = { t: 0, to: tgt }; };

  /* ---------- 三、世界頭目 ---------- */
  const WB = [['taotie', '饕餮', 0], ['taowu', '檮杌', 0], ['sz_kui_king', '夔王的幻影', 1], ['sz_jiuying', '九嬰的幻影', 1], ['sz_xiangliu', '相柳的幻影', 1], ['sz_xiushe', '修蛇的幻影', 1], ['sz_zaochi', '鑿齒', 2], ['sz_fengxi', '封豨', 2]];
  const WBMAP = ['SZ03', 'SZ06', 'SZ11', 'SZ15', 'SZ18', 'SZ23', 'SZ24', 'SZ27', 'SZ33', 'SZ36'];
  const beaten = id => { try { return G.SZZY && G.SZZY.open().some(z => z[0] === id); } catch (_) { return false; } };
  function wbNow() { const b = S().szwb; return b && !b.done && b.until > Date.now() ? b : null; }
  function wbWorld(force) { if (!open()) return null; const s = S(), now = Date.now(); let b = s.szwb; if (b && now < b.next && !force) return wbNow();
    const seen = s.seen || {}, maps = WBMAP.filter(m => seen[m] && G.D.scenes[m]), L = WB.filter(q => q[2] === 2 ? !!(G.BOSS && G.BOSS.DEF[q[0]]) : q[2] ? (G.BOSS && G.BOSS.DEF[q[0]] && beaten(q[0])) : X.has(q[0]));
    if (!maps.length || !L.length) { s.szwb = { next: now + 5 * 60000, done: 1, until: 0 }; return null; }
    const q = rnd(L), map = rnd(maps); b = s.szwb = { id: q[0], n: q[1], ph: q[2], map, until: now + 15 * 60000, next: now + 30 * 60000, done: 0 }; G.SAVE.markDirty();
    if (G.mode === 'play' && inSZ()) G.UI.banner('世界頭目現身：' + q[1], '出現在「' + nm(map) + '」・15 分鐘內有效'); if (SC.id === map) wbSpawn(map); return b; }
  let wbBusy = 0;
  function wbSpawn(id) { const b = wbNow(); if (!b || b.map !== id || wbBusy || G.E.some(e => e.szwb && e.st !== 'dead') || (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done)) return; wbBusy = 1;
    const lv = Math.max((G.D.scenes[id] || {}).lv || 1, G.RPG.effLv ? G.RPG.effLv() : G.RPG.d().lv) + 3, p = X.spot(260, 380);
    const done = () => { const bb = S().szwb; if (bb) bb.done = 1; G.SAVE.markDirty(); X.reward({ lv }, 6, 3, 6); G.UI.banner('世界頭目　' + b.n, '討伐成功・妖玉 +6'); wbBusy = 0; wbWon(b.id, b.n, lv); };
    if (b.ph) { Promise.resolve(G.BOSS.load(b.id)).then(() => G.STORY.later(140, () => { if (SC.id !== id) { wbBusy = 0; return; } G.UI.banner('世界頭目　' + b.n, '打倒過的頭目，影子回來了');
      G.BOSS.start(b.id, { x: p[0], y: p[1], lv, onWin: done }); })); return; }
    X.load([b.id]).then(() => G.STORY.later(140, () => { if (SC.id !== id) { wbBusy = 0; return; } const e = G.spawnOni(p[0], p[1], 30, lv, b.id); e.szwb = 1; e.boss = true; e.name = b.n; e.ratio *= 1.5; e.hp = e.hpMax = Math.round(e.hpMax * 25); e.atk = Math.round(e.atk * 1.8);
      G.UI.banner('世界頭目　' + b.n, '強大的氣息……'); wbBusy = 0; })); }
  const ok0 = G.RPG.onKill; G.RPG.onKill = function (e) { const r = ok0.apply(this, arguments); try { if (e && e.szwb) { const bb = S().szwb; if (bb && !bb.done) { bb.done = 1; G.SAVE.markDirty(); X.reward({ lv: e.lv || 1 }, 6, 3, 6); G.UI.banner('世界頭目　' + bb.n, '討伐成功・妖玉 +6'); wbWon(bb.id, bb.n, e.lv || 1); } } } catch (_) {} return r; };
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en0(id); try { if (CART.on && id !== SC.id) CART.on = 0; if (G.SZM.SCN[id]) { wbBusy = 0; wbWorld(); wbSpawn(id); } } catch (_) {} };
  const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0(); if (G.t % 600 === 300 && inSZ()) { szWorld(); wbWorld(); } if (CART.on && (!EV.cur || !EV.cur.esc) && G.t % 60 === 0) CART.on = 0;
    const c = EV.cur, w = S().szw; if (c && c.done && c.world && w && !w.done && w.map === SC.id && inSZ()) { w.done = 1; G.SAVE.markDirty(); } };
  /* r3.781.0：懸賞（昭寧在天京城內收）＋器紋 5% */
  const BT = () => S().szb || (S().szb = { cnt: {}, claim: [] });
  function wbWon(id, n, lv) { const b = BT(); b.cnt[id] = (b.cnt[id] || 0) + 1; if (F().ep_tianjing) { b.claim.push({ id, n, lv }); G.UI.toast('去天京找昭寧領懸賞'); } G.SAVE.markDirty();
    if (Math.random() < 0.05 && G.SZMK && G.SZMK.give) G.SZMK.give(); }
  const BS = { s: 0 };
  function bountyPanel() { const UV = G.UIV2; if (!UV || !UV.openNpc) return; BS.s = 0;
    UV.openNpc({ glyph: '賞', title: '昭寧・兇獸懸賞', right: () => '待領 ' + BT().claim.length + ' 份', draw(x, y, w, h) { const ctx = G.ctx, fs = G.FS(), C = UV.C, M = G.MENU, U = M.ui, b = BT(), now = wbNow();
      const lw = Math.floor((w - 8) * 0.44), rx = x + lw + 8, rw = w - lw - 8, P = 12, RH = Math.max(34, 34 * fs); UV.card(x, y, lw, h); UV.card(rx, y, rw, h);
      const top = y + 8, lh = h - 16, tot = WB.length * (RH + 2), off = U.scrollArea('npcL', x, top, lw, lh, tot); U.clip(x + 2, top, lw - 4, lh);
      WB.forEach((q, i) => { const yy = top + off + i * (RH + 2), on = i === BS.s, rx0 = x + 8, rw0 = lw - 16; if (on) { ctx.fillStyle = 'rgba(201,162,78,.38)'; G.rr(rx0, yy, rw0, RH, 4); ctx.fill(); ctx.fillStyle = C.RED; ctx.fillRect(rx0, yy + 3, 3, RH - 6); } else UV.zebra(i, rx0, yy, rw0, RH);
        const tag = now && now.id === q[0] ? '出沒中' : (b.cnt[q[0]] ? '討伐 ' + b.cnt[q[0]] : '—'), pw = UV.plaque(tag, rx0 + 10, yy + (RH - 19 * fs) / 2, 11); G.txt(q[1], rx0 + 18 + pw, yy + RH / 2 + 1, 13, C.INK, 'left', G.FONT, 700);
        M.hits.push({ x: rx0, y: Math.max(yy, top), w: rw0, h: RH, f: () => { BS.s = i; } }); });
      ctx.restore(); if (-off + lh < tot - 4) UV.more(x + 2, y + h - 2, lw - 4);
      const q = WB[BS.s], RH2 = Math.max(26, 26 * fs); let yy = y + P; G.txt(q[1], rx + P, yy + 10 * fs, 17, C.INK, 'left', G.FONT_S, 900); yy += 30 * fs;
      [['現在', now && now.id === q[0] ? '出沒在「' + nm(now.map) + '」・剩 ' + Math.max(0, Math.ceil((now.until - Date.now()) / 60000)) + ' 分' : '沒有消息'], ['討伐', (b.cnt[q[0]] || 0) + ' 次'], ['懸賞', '每次：錢與妖玉（照頭目等級）'], ['待領', b.claim.length + ' 份']]
        .forEach(([l, t], i) => { UV.row(i, rx + P, yy, rw - 2 * P, RH2, l, t); yy += RH2 + 2; });
      const bw = 110, bh = 36; if (now && now.id === q[0]) UV.button(rx + P, y + h - P - bh, bw, bh, '前往', () => { M.close(); if (G.HUB && G.HUB.travel) G.HUB.travel(0, '你們趕往「' + nm(now.map) + '」……', [], now.map); else SC.trans = { t: 0, to: now.map }; });
      if (b.claim.length) UV.button(rx + rw - P - bw, y + h - P - bh, bw, bh, '領賞（' + b.claim.length + '）', () => { const L2 = b.claim.splice(0); let g = 0, y2 = 0; for (const c of L2) { g += Math.round(300 + (c.lv || 100) * 40); y2 += 3; }
        G.RPG.d().gold += g; G.RPG.d().yg = (G.RPG.d().yg || 0) + y2; G.SAVE.markDirty(); G.UI.banner('兇獸懸賞', '錢 +' + g + '・妖玉 +' + y2); }, 'main'); } }); }
  /* 昭寧的龍紋玉（飾品，名物）：對世界頭目、兇獸、頭目 +15% */
  (function jade() { const MB = G.MEIBUTSU, R = G.RPG; if (!MB || !MB.UQ || !MB.make || !R.addItem) return setTimeout(jade, 150);
    MB.UQ.sz_dragonjade = ['昭寧的龍紋玉', 'charm', null, ['hp', 'def', 'crit', 'atk', 'cdr'], [['goho', 3], ['tsuru', 3]], '對世界頭目、兇獸、頭目的傷害 +15%'];
    const on = () => { const it = R.d().eq && R.d().eq.charm; return !!(it && it.uq === 'sz_dragonjade'); };
    const do0 = G.damageOni; G.damageOni = function (e, m, big, fc, opt) { if (e && on() && !(opt && opt.party) && (e.szwb || e.boss || e.bb) && G.DZ) G.DZ.add(0.15); return do0.apply(this, arguments); };
    setInterval(() => { try { const f = F(); if (!G.SAVE.data.rpg || !f.ep_tianjing || f.szg_dragonjade) return; const d = R.d(); if (d.bag.length >= d.bagMax) return;
        const it = MB.make('sz_dragonjade', R.effLv ? R.effLv() : d.lv); if (!it) return; R.addItem(it); f.szg_dragonjade = 1; G.SAVE.markDirty(); G.UI.banner('取得　昭寧的龍紋玉', '飾品，已放進背包'); } catch (_) {} }, 3000); })();
  G.SZWEV = { bountyPanel, BT, wbWon, D, szWorld, wbWorld, wbNow, CART, force: (k, map) => { S().szw = { k, map, until: Date.now() + 10 * 60000, done: 0, test: 1 }; G.SAVE.markDirty(); }, forceWb: i => { const q = WB[i]; S().szwb = { id: q[0], n: q[1], ph: q[2], map: SC.id, until: Date.now() + 9e5, next: Date.now() + 18e5, done: 0 }; wbBusy = 0; wbSpawn(SC.id); } };   /* 測試用 */
})();
