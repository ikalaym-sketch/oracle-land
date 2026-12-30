/* ==========================================================================
 * 檔案    : js/340_dojo_events.js
 * 版本    : r3.875.0  (2026-12-31)　所有地圖屋簷滴水、室內不再下雨；攻寨守軍看到人就動；道場升段改成只看任務（新增 8 件）、第一次見面重做、劍豪來訪有事做；稱呼修正；怪物分配、第 5 章鬼王加大；河岸町小路
 * 舊版    : r3.860.0  (2026-12-29)　第 1 章新鏡頭（遠近自然縮放，走路、劇情、頭目戰同一套）；78 張地圖改好懂的名字，台詞、任務、天下爭霸據點一起改；章末由小雪帶你一起回神社、直接接後山封印檢查；披肩、古錢當場說
 * 舊版    : r3.850.0  (2026-12-26)　道場師父親自傳授：入門與每次升段有對話、示範、當場練習；12 招與招式等級改看段位；熟練度提示修正；定時世界頭目關閉
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.842.0  (2026-12-25)　調查物件換成對的圖和大小；劍豪聽到傳聞後一定遇得到、會來道場；汐音的歌自己唱完；公告板委託名稱和地點一致；河岸町交任務的人站對位置；白羽交給颯；守護之龍列進任務頁
 * 舊版    : r3.748.0  (2026-12-14)　赤糸威大鎧反彈改紅光回擊、測試頁重整 8 頁、素材總表＋14 張素材圖、任務頁頁籤合併
 * 說明    : 一、踢館：三段以後；每天（真實日期）3～5 次；進本館時、距離上次超過 3 分鐘才會來。
 *               來者隨機：浪人流派頭、吉岡門人、小野善鬼（打完一刀齋故事後才會來，用敵方劍豪決鬥）。先由鬼塚出戰落敗，再由主角接手（單挑）。
 *               勝：錢＋妖玉；敗：沒有懲罰（主角留 1 血）。
 *           二、劍豪來訪：打贏過的八位劍豪，進本館時 35% 有一位在館裡，可以對話（不開打）。
 *           三、鐵藏夜襲：師範任務 M3 完成後，進本館時固定一次。守 5 波黃泉兵（打贏過的劍豪隨機 2 位來援），最後鐵藏打到結束；結束對話後鐵藏離開。
 *           四、奪回兩岸城：攻南方本陣時，玄齋、堅田、鬼塚、千鶴到本陣旁一起打（入門後才有）；開打前一段對話。
 *               南方本陣拿下後回城，新八在城門迎接（一次）。
 * 存檔    : rpg.dojo.kick = { day, n, max, last }、rpg.dojo.yashu、flags.dj_hw7、flags.dj_gate
 * 依賴    : 332～339（道場、劍豪）、157_hubwar（HW.W7：addAmbAlly、W）、26_boss＋178_fumu2（fumu_tetsuzo）、49_party
 * ========================================================================== */
'use strict';
(function () {
  const DJ = G.DOJO, KD = G.KENGO, SC = G.SC, H = G.H, Q = G.QST; if (!DJ || !KD) return;
  const say = (who, text) => ({ who, text }), nar = t => say('', t), 蒼 = t => say('蒼真', t), act = fn => ({ do: fn });
  const st = () => DJ.st(), DM = 'T_dojo', HH = () => G.HERO_H, K = y => HH() * SC.depth(y), F = () => G.SAVE.data.flags, pick = a => a[Math.floor(Math.random() * a.length)];
  const busy = () => G.DLG.active() || KD.on || KK.on || (DJ.LS && DJ.LS.on) || (DJ.DUEL && DJ.DUEL.on) || (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done);
  const MAIN8 = ['hayashizaki', 'bokuden', 'ittosai', 'togo', 'sekishusai', 'kojiro', 'musashi', 'nobutsuna'];
  const won = id => !!(KD.ks && KD.ks(id).won);
  const KK = { on: null };

  /* ======================= 一、踢館 ======================= */
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const kick = () => { const o = st(); if (!o.kick || o.kick.day !== today()) o.kick = { day: today(), n: 0, max: 3 + Math.floor(Math.random() * 3), last: (o.kick && o.kick.last) || 0 }; return o.kick; };
  const WHO = [{ n: '浪人流派頭', open: '我們是天流的！聽說玄武館很有名，來請教一下！', type: 'nobushi' }, { n: '吉岡門人', open: '吉岡一門，前來討教！', type: 'bushi' }];
  function kickStart() { const o = st(), k = kick(); if (o.r < 3 || k.n >= k.max || Date.now() - k.last < 180000 || busy()) return false; if (Math.random() > 0.6) return false;
    k.n++; k.last = Date.now(); G.SAVE.markDirty(); const zen = won('ittosai') && Math.random() < 0.3, w = zen ? null : pick(WHO);
    const L = [nar('（門口傳來大聲的叫喊。）'), zen ? say('小野善鬼', Q.isDone('kga_ittosai') ? '小野善鬼！今天沒有流派，就我一個人！' : '一刀流在這裡！有誰敢來？') : say(w.n, w.open), say('鬼塚', '我先上！'), nar('（鬼塚衝了出去。幾招之後，被打倒在地上。）'), say('鬼塚', '……可惡，好強……蒼真，拜託你了。')];
    G.STORY.later(60, () => busy() ? (k.n--, k.last = 0) : G.DLG.start(L, () => { H.x = 700; H.y = 680; H.face = 1;
      if (zen) KD.start('zenki', { di: 2, open: Q.isDone('kga_ittosai') ? '這是我自己的刀。來，試試看！' : '瓶割刀在我手上！我才是一刀流！', onWin: () => { KD.won && KD.won('zenki'); DJ.win('zenki', 2); winLines('小野善鬼'); }, onLose: loseLines });
      else duel(w); }));
    return true; }
  function winLines(n) { const d = G.RPG.d(), g = 200 + (d.lv || 1) * 20; d.gold = (d.gold || 0) + g; d.mats = d.mats || {}; d.mats.jade = (d.mats.jade || 0) + 2; G.SAVE.markDirty();
    G.STORY.later(40, () => G.DLG.start([say(n, '……玄武館，名不虛傳。告辭。'), say('千鶴', '門口的招牌，今天也保住了。'), nar('（錢 +' + g + '　妖玉 +2）')])); }
  function loseLines() { G.STORY.later(20, () => G.DLG.start([say('踢館者', '哼，不過如此。'), say('堅田', '起來。輸一次，不會死。下次贏回來。'), say('新八', '（幫鬼塚包紮）鬼塚師兄，你的頭好大，繃帶不夠……')])); }
  function duel(w) { (G.QST.load([w.type]) || Promise.resolve()).then(() => { const lv = (G.RPG.d().lv || 1) + 6, k = K(H.y), e = G.spawnOni(H.x + k * 3, H.y, 0, lv, w.type); if (!e) return;
      { const B = G.BAL, h = Math.max(1, (G.RPG.d().lv || 1) + (G.RPG.d().pk || 0)); if (B && B.bossHP) { e.hp = e.hpMax = Math.round(B.bossHP(h, 'mini') * 0.8); e.atk = Math.round(B.bossAtk(h, 'mini') * 1.6); } else { e.hp = e.hpMax = Math.round(e.hpMax * 8); e.atk = Math.round(e.atk * 1.3); } }   /* r3.744.0：踢館者照小頭目契約（約 48 秒） */ e.elite = w.n; e.name = w.n; e.ratio *= 1.1; e.noDrop = 1; e._djk = 1;
      G.DUEL.on = { solo: 1, map: SC.id, downs0: 1e9 }; try { G.PARTY.sync(); } catch (x) {} KK.on = { e, w }; G.UI.banner('踢館　' + w.n, '單挑'); }); }
  function kkEnd(won) { const D0 = KK.on; KK.on = null; G.DUEL.on = null; try { G.PARTY.sync(); } catch (x) {} H.hp = Math.max(H.hp, Math.round(H.hpMax * 0.5)); H.inv = 60;
    const i = G.E.indexOf(D0.e); if (!won && i >= 0) G.E.splice(i, 1); if (won) winLines(D0.w.n); else loseLines(); }
  (function hkT() { if (!G.GROW || !G.GROW.taken) return setTimeout(hkT, 80); const t0 = G.GROW.taken; G.GROW.taken = function () { let v = t0.apply(this, arguments); if (KK.on && H.hp - v < 1) { v = Math.max(0, H.hp - 1); KK.on.lost = 1; } return v; }; })();

  /* ======================= 二、劍豪來訪 ======================= */
  const VISIT = {
    hayashizaki: [say('林崎甚助', '我的道場開了。學生不多，但是都很認真。')], bokuden: [say('塚原卜傳', '玄齋，你泡的茶太苦了。……再來一杯。')], ittosai: [say('伊東一刀齋', '典膳現在比我還嚴格。年輕人真可怕。')],
    togo: [nar('（東郷重位站在一旁，一直對著卷藁。）'), say('東郷重位', '……')], sekishusai: [say('柳生石舟齋', '那個村子的收成很好。山賊頭現在是村長了。')], kojiro: [say('佐佐木小次郎', '武藏？他說要去畫畫。……我不知道他在想什麼。')],
    musashi: [nar('（宮本武藏在角落一個人吃飯糰。）'), say('宮本武藏', '……要吃嗎？')], nobutsuna: [nar('（上泉信綱和玄齋在下棋。）'), say('上泉信綱', '你又輸了。'), say('玄齋', '……再來一盤。')] };
  const guests = [];
  /* r3.842.0：打贏之後，下一次進道場一定來；之後每三次來一位，不會連續同一位（原本 35%，常常一直沒看到）
   * r3.846.0：後續故事還沒做的，照章節順序先來一位等（每次都在）。走過去＝選項（下面第五節 menu）
   * r3.875.0：同時最多兩位；一來就找道場的人做事（333 的 VIS：教拔刀、喝茶、對打、打木樁、空手接刀、下棋、畫畫），站的位置跟著那件事走，不再排在右邊。武藏一個人來＝在角落畫畫；小次郎也在＝兩個人對打 */
  const clear = () => { for (const n of guests.splice(0)) try { G.AMB.remove(n); } catch (x) {} for (const k in DJ.GST) delete DJ.GST[k]; };
  function put(id, rest) { const x0 = Math.random() < 0.5 ? 836 : 220, y0 = x0 === 836 ? 800 : 430; G.AMB.add(rest ? 'n_kg_musashi_rest' : KD.NPCK[id], x0, y0, { name: KD.NAME[id], hold: 1, pace: 0, onTalk: () => {} }).then(n => { if (!n) return; if (SC.id !== DM) { G.AMB.remove(n); return; } n._rest = rest ? 1 : 0; n.onTalk = () => KD.AF ? KD.AF.menu(id, n) : G.DLG.start(VISIT[id]); guests.push(n); DJ.GST[id] = n; }).catch(() => {}); }
  function visit() { if (SC.id !== DM || busy() || (G.QSTAGE && G.QSTAGE.Z)) return; const AF = KD.AF; if (AF && AF.stranger()) return; const first = AF ? AF.pend()[0] : null, L = MAIN8.filter(k => won(k) && k !== first && !(AF && Q.active(AF.qid(k)))), o = st(), V = o.vis = o.vis || { seen: {}, n: 0, last: '' }, come = [];
    if (first) { V.seen[first] = 1; come.push(first); }
    if (L.length) { const fresh = L.filter(k => !V.seen[k]); if (!fresh.length && ++V.n < 3) G.SAVE.markDirty(); else { const R = fresh.length ? fresh : L.length > 1 ? L.filter(k => k !== V.last) : L, id = pick(R); V.n = 0; V.last = id; V.seen[id] = 1; G.SAVE.markDirty(); come.push(id); } }
    for (const id of come) put(id, id === 'musashi' && !come.includes('kojiro')); }

  /* ======================= 三、鐵藏夜襲 ======================= */
  const HELP = { hayashizaki: '聽到聲音就來了。', bokuden: '我老了，只能顧門口。', ittosai: '善鬼在不在？不在啊。那就砍這些。', togo: '喝啊啊啊——！', sekishusai: '不殺人的話，就交給我。這些不是人，交給你們。', kojiro: '鐵藏，你欠我的保鏢錢還沒給。', musashi: '……我剛好路過。', nobutsuna: '玄齋，我來看棋。' };
  const AL = [];
  function ally(id, x, y) { const o = { ally: 1, djB: 1, name: KD.NAME[id], hk: (KD.RAT[id] || 1) * (G.HVK || 1), nat: 1, x, y, face: 1, st: 'idle', t0: G.t, alpha: 0, cd: 40, k: id, sid: SC.id };
    Promise.resolve(G.ANIM.load(KD.NPCK[id])).then(u => { if (!u || !u.act || !u.act.idle) return; o.u = u; const L = u.act.idle.f.map(f => f[5]).sort((p, q) => p - q); o.vh = u.refH || L[L.length >> 1] || 200;   /* r3.732.0：跟道場內 NPC／切磋同一身高基準 */ o.clip = u.act.idle; }, () => 0); G.NPC.push(o); AL.push(o); return o; }
  const alive = e => e && !e.ally && e.st !== 'dead' && e.hp > 0 && G.E.includes(e);
  function allyStep(o) { if (!G.NPC.includes(o)) G.NPC.push(o); o.alpha = Math.min(1, o.alpha + 0.06); const u = o.u; if (!u) return;
    if (o.st === 'atk') { const ms = (G.t - o.t0) * 16.7, dur = G.ANIM.dur(o.clip) || 700; if (!o.hit && ms >= dur * 0.45) { o.hit = 1; if (alive(o.tg) && Math.abs(o.tg.x - o.x) < K(o.y) * 2) { G.damageOni(o.tg, 1.4, true); if (G.VX && G.VX.impact) G.VX.impact({ x: o.tg.x, y: o.tg.y, z: 0.6 }); } } if (ms >= dur) { o.st = 'idle'; o.clip = u.act.idle; o.t0 = G.t; o.cd = 30 + Math.random() * 30; } return; }
    o.cd--; let e = null, bd = 1e9; for (const q of G.E) { if (!alive(q)) continue; const d = Math.hypot(q.x - o.x, q.y - o.y); if (d < bd) { bd = d; e = q; } } if (!e) { if (o.clip !== u.act.idle) { o.clip = u.act.idle; o.t0 = G.t; } return; }
    o.face = e.x > o.x ? 1 : -1; const tx = e.x - o.face * K(e.y) * 1.1, dx = tx - o.x, dy = e.y - o.y, d = Math.hypot(dx, dy);
    if (d < 14 && o.cd <= 0) { o.st = 'atk'; o.hit = 0; o.tg = e; const A = ['atk1', 'atk2', 'atk3'].filter(a => u.act[a]); o.clip = u.act[pick(A)]; o.t0 = G.t; return; }
    if (d > 6) { const s = Math.min(d, 3.4); const nx = o.x + dx / d * s, ny = o.y + dy / d * s; if (SC.walkable(nx, ny)) { o.x = nx; o.y = ny; } else o.x = nx; if (o.clip !== u.act.walk) { o.clip = u.act.walk || u.act.idle; o.t0 = G.t; } } }
  function yashu() { const o = st(); if (o.yashu || SC.id !== DM || busy() || !(Q && Q.isDone('dj_m3'))) return false; o.yashu = 1; G.SAVE.markDirty();
    const help = MAIN8.filter(won).sort(() => Math.random() - 0.5).slice(0, 2);
    G.STORY.later(60, () => G.DLG.start([nar('（夜裡，道場的大門被打破。）'), say('鐵藏', '玄齋！出來！'), say('玄齋', '（走到門口）你終於來了。'), say('鐵藏', '三十年了。師父的那句話，你還信？'), say('玄齋', '信。'),
      say('鐵藏', '那就讓我看看，你那讓人活下去的劍，擋不擋得住這些。'), nar('（黃泉兵從門外湧進來。）'), say('堅田', '全員，守住本館！')], () => nights(help)));
    return true; }
  function nights(help) { const W = [4, 5, 5, 6, 6]; let i = 0; G.UI.banner('鐵藏夜襲', '守住玄武館（5 波）');
    const next = () => { if (SC.id !== DM) return; if (i >= W.length) return boss(); const n = W[i++];
      if (i === 2) help.forEach((id, j) => { ally(id, H.x - (j ? -1 : 1) * K(H.y) * 1.6, H.y + 20); G.STORY.later(10 + j * 40, () => G.UI.banner(KD.NAME[id], HELP[id])); });
      (G.QST.load(['yomigun']) || Promise.resolve()).then(() => { const L = []; for (let j = 0; j < n; j++) { const a = j / n * 6.283, e = G.spawnOni(836 + Math.cos(a) * 260, 640 + Math.sin(a) * 90, 20 + j * 14, Math.max(1, (G.RPG.d().lv || 1)), 'yomigun'); if (e) L.push(e); }
        G.UI.toast('第 ' + i + '／5 波'); const wait = () => { if (SC.id !== DM) return; if (L.some(e => G.E.includes(e) && e.st !== 'dead' && e.hp > 0)) return G.STORY.later(20, wait); G.STORY.later(60, next); }; G.STORY.later(60, wait); }); };
    next(); }
  function boss() { const B = G.BOSS; if (!B || !B.DEF || !B.DEF.fumu_tetsuzo) return end();
    B.load('fumu_tetsuzo').then(() => { if (SC.id !== DM) return; G.DLG.start([say('鐵藏', '……玄齋的徒弟。好，就從你開始。')], () => { const enc = B.start('fumu_tetsuzo', { x: H.x + K(H.y) * 3, y: H.y, lv: (G.RPG.d().lv || 1) + 4, sub: '夜襲・打到結束', onWin: end }); if (enc && enc.v) enc.v.summoned = 1; }); }, end); }
  function end() { for (const o of AL.splice(0)) G.NPC = G.NPC.filter(n => n !== o);
    G.STORY.later(60, () => G.DLG.start([say('鐵藏', '（跪地）……我輸了。輸給玄齋的徒弟。'), say('玄齋', '你沒輸給他。你輸給師父。'), say('鐵藏', '……'), say('玄齋', '回來吧。師父的墓，每年只有我一個人去，太冷清了。'),
      say('鐵藏', '（站起來，轉身）……明年。明年我去。'), nar('（鐵藏離開了。）')])); }

  /* ======================= 四、奪回兩岸城：南方據點支援 ======================= */
  const DJA = [['n_dj_gensai', '嶽山玄齋'], ['n_dj_katada', '堅田'], ['n_dj_onizuka', '鬼塚'], ['n_dj_chizuru', '千鶴']];
  function hw7() { const W7 = G.HW && G.HW.W7, W = W7 && W7.W; if (!W || !W.on || SC.id !== 'hub_city' || st().r < 0) return; const s = Q && Q.cur && Q.cur('hw7'); if (!s || !/南方/.test(s.text || '')) return;
    if (W.allies.some(a => a.dj)) return; if (G.DLG.active()) return;
    const place = () => DJA.forEach(([u, n], i) => { const a = W7.addAmbAlly(u, H.x - K(H.y) * (1.2 + i * 0.4), H.y + (i % 2 ? 30 : -30), n, 'oni'); a.dj = 1; });
    if (F().dj_hw7) return place(); F().dj_hw7 = 1; G.SAVE.markDirty();
    G.DLG.start([say('玄齋', '我們的道場在城裡。城，我們自己也要拿回來。'), say('堅田', '南邊的據點交給玄武館。'), say('鬼塚', '終於可以拿真刀了！'), say('千鶴', '新八，你留下來。'), say('新八', '欸——！'),
      say('千鶴', '……你守城門。等我們回來的時候，第一個開門。'), say('新八', '……好！')], place); }
  function gate() { if (F().dj_gate || st().r < 0 || SC.id !== 'hub_city') return; const s7 = F().hw7s; if (!(s7 && s7.south) || !F().dj_hw7) return; if (G.HW && G.HW.W7 && G.HW.W7.W && G.HW.W7.W.on) return;
    F().dj_gate = 1; G.SAVE.markDirty(); G.STORY.later(90, () => { if (!G.DLG.active()) G.DLG.start([say('新八', '（拉開城門）歡迎回來！'), say('玄齋', '道場的門，明天開始重新開。')]); }); }

  /* ---------- 每格／進圖 ---------- */
  (function hkS() { if (!G.step) return setTimeout(hkS, 80); const s0 = G.step; G.step = function () { const r = s0.apply(this, arguments); if (G.mode !== 'play') return r;
    const D0 = KK.on; if (D0) { if (D0.lost) kkEnd(false); else if (!G.E.includes(D0.e) || D0.e.st === 'dead' || D0.e.hp <= 0) kkEnd(true); else if (SC.id !== DM) { KK.on = null; G.DUEL.on = null; try { G.PARTY.sync(); } catch (x) {} } }
    if (AL.length && !G.DLG.active()) for (const o of AL) { if (o.sid !== SC.id) { AL.splice(0); break; } allyStep(o); }
    if (G.t % 60 === 0 && !G.DLG.active()) { try { hw7(); } catch (x) {} } return r; }; })();
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en0(id); guests.length = 0; AL.length = 0;
    if (id === DM) G.STORY.later(140, function go() { if (SC.id !== DM) return; if (G.DLG.active() || SC.trans) return G.STORY.later(30, go); if (yashu()) return; if (KD.AF && KD.AF.menkyo()) return; if (G.QSTAGE && G.QSTAGE.Z) return; if (kickStart()) return; visit(); }); if (id === 'hub_city') gate(); };

  /* ---------- 測試頁 ---------- */
  (function hkT() { const I = G.ID; if (!I || !I.page || !I.page._ek) return setTimeout(hkT, 500); if (I.page._dev) return; const p0 = I.page; I.page = function (k, u, btn) { const r = p0.apply(this, arguments); if (k !== 'dojo') return r;
    try { u.grid([['踢館：馬上來一次', () => { const o = st(); o.r = Math.max(3, o.r); o.on = 1; const kk = kick(); kk.n = 0; kk.last = 0; G.MENU.close(); if (SC.id === DM) { const r0 = Math.random; Math.random = () => 0; try { kickStart(); } finally { Math.random = r0; } } else G.HUB.travel(0, '', [], DM); }],
      ['鐵藏夜襲：重置', () => { st().yashu = 0; G.SAVE.markDirty(); G.UI.toast('下次進本館（M3 完成後）會觸發'); }], ['奪回支援：重置對話', () => { F().dj_hw7 = 0; F().dj_gate = 0; G.SAVE.markDirty(); }]], u.cols, ([n, f], bx, by, bw) => btn(bx, by, bw, u.RH, n, f)); } catch (x) {}
    return r; }; I.page._dev = 1; I.page._ek = 1; I.page._kgg = 1; I.page._kg = 1; I.page._dj4 = 1; I.page._dj3 = 1; I.page._dj2 = 1; I.page._dj = 1; })();
  KD.ev = { kickStart, yashu, visit, hw7, KK, VISIT, clear, put };
})();

/* ======================= 五、來訪的三個選項、八段後續故事 G.KENGO.AF（r3.846.0） =======================
 *   ・台詞：2026-12-25_1855_DIALOGUE_B4_KENGO_AFTER_v1。
 *   ・來訪：過兩招（劍豪再戰）、一起吃飯、最近怎麼樣（後續故事的開頭；做完改講近況）。後續故事還沒做的，照章節順序一定有一位在道場等。
 *   ・後續故事＝任務 kga_<代號>（53），每一步是 356 的任務現場；中途離開從那一步重來。上泉信綱那段在免許皆傳以後，下一次進道場自己開始。
 *   ・還沒打過的卜傳、武藏會先來一次（不報名字）：dojo.strg。
 * 存檔 : rpg.dojo.kgs[劍豪].af＝選了什麼；rpg.dojo.strg＝{ bokuden, musashi }；其餘看任務完成記錄
 * ========================================================================== */
(function bootA() {
  const DJ = G.DOJO, KD = G.KENGO, Q = G.QST; if (!DJ || !KD || !KD.ks || !KD.ev || !Q || !Q.add || !Q.Lx || !Q.ifp || !G.QSTAGE || !G.QSTAGE.scene || !G.MALLY || !G.MEV || !G.AMB || !G.MYE || !G.MYE.X) return setTimeout(bootA, 150);
  const SC = G.SC, H = G.H, QS = G.QSTAGE, DM = 'T_dojo', ks = KD.ks, KN = KD.NAME, UN = KD.NPCK, ifp = Q.ifp, st = () => DJ.st(), HK = y => G.HERO_H * SC.depth(y), dirty = () => G.SAVE.markDirty();
  const OBJ = n => 'a/p/objs/obj_' + n + '.webp', CMP = n => 'a/p/objs/camp_' + n + '.webp', ONI3 = 'a/p/objs/item_three_onigiri.webp', { elx, kOf } = G.MYE.X;
  const say = (who, text, pid) => pid ? { who, text, pid } : { who, text }, nar = t => say('', t), W = (n, pid) => t => say(n, t, pid), act = fn => ({ do: fn });
  const 蒼 = W('蒼真'), 甚 = W('林崎甚助'), 卜 = W('塚原卜傳'), 刀 = W('伊東一刀齋'), 重 = W('東郷重位'), 石 = W('柳生石舟齋'), 次 = W('佐佐木小次郎'), 武 = W('宮本武藏'), 信 = W('上泉信綱'), 典 = W('神子上典膳'), 善 = W('小野善鬼'),
    新 = W('新八'), 塚 = W('鬼塚'), 千 = W('千鶴'), 堅 = W('堅田'), 玄 = W('玄齋'), 直 = W('阿直'), 宗 = W('宗八'), 浪 = W('浪人'), 頭 = W('浪人頭');
  const MAIN8 = ['hayashizaki', 'bokuden', 'ittosai', 'togo', 'sekishusai', 'kojiro', 'musashi', 'nobutsuna'], won = k => !!ks(k).won, qid = k => 'kga_' + k, fin9 = k => Q.isDone(qid(k)), on9 = k => !!Q.active(qid(k));

  /* ---------- 現場小工具 ---------- */
  const inX = x => Math.max(130, Math.min(SC.def.w - 130, x)), near = (x, y, r) => (SC.snap && SC.snap(inX(x), y, 'walk', r || 160)) || [inX(x), y], dirIn = () => H.x < SC.def.w / 2 ? 1 : -1;
  const come = (S, x, y, r, cb, q) => { const f = S.every(() => { if (S.near(x, y, r) || (q && S.near(q[0], q[1], q[2]))) { S.off(f); S.hush(true); cb(); } }); return f; };
  const fol = (S, k) => { const p = near(H.x - (H.face || 1) * 56, H.y + 12, 120), h = S.who(UN[k], KN[k], p[0], p[1], { face: H.face }); S.follow(h, true); return h; };
  const to = (S, h, x, y, cb, spd) => { S.follow(h, false); S.walk(h, x, y, cb, spd || 1.9); };
  const pose = (S, h, a) => S.act(h, n => { n._fz = -1; n.act = a; n.lock = a; n.ms = 0; n.st = 'act'; }), free = (S, h) => S.act(h, n => { n._fz = -1; n.lock = null; n.act = 'idle'; n.ms = 0; n.st = 'idle'; });
  /* 停在出手的那一格（刀停在半空中）；i 沒寫＝圖集記的命中格 */
  const freeze = (S, h, a, i) => S.act(h, n => { const R9 = n.un && n.un.act && n.un.act[a]; if (!R9) return; const k = i === undefined ? (R9.hits ? R9.hits[R9.hits.length - 1] : R9.hit === undefined ? R9.f.length >> 1 : R9.hit) : i < 0 ? R9.f.length + i : i; n._fz = R9.f.slice(0, k).reduce((t, f) => t + f[6], 0) + 4; n.act = a; n.lock = a; n.ms = n._fz; n.st = 'act'; }), thaw = (S, h) => { S.act(h, n => { n._fz = -1; }); free(S, h); };
  /* 戲演到一半，主角站定（不會走進兩個人中間）；stand(S) ＝可以走了 */
  const stand = (S, x, y, f) => { if (x === undefined) { S.st9 = null; return; } const p = near(x, y, 90); S.st9 = [p[0], p[1], f]; const on = () => { const q = S.st9; if (!q) return; H.x = q[0]; H.y = q[1]; if (q[2]) H.face = q[2]; G.IN.mx = G.IN.my = 0; G.IN.stick = null; }; on(); if (!S.stF) S.stF = S.every(on); };
  const once1 = (n, a) => { n.act = a; n.spdK = 1; n.ph = -G.t * 16.7; };   /* pet：從第一格播一次 */
  const pre = (...L) => { const E = L.filter(x => !/^n_/.test(x)); if (E.length) G.ASSET.enemies(E).catch(() => {}); for (const u of L) if (/^n_/.test(u)) G.ANIM.load(u).catch(() => {}); };
  const foe = (S, t, x, y, p) => S.pet(t, x, y, kOf(t), p), run2 = n => { n.lie = 0; n.rot = 0; n.act = 'idle'; };
  /* 夥伴下場打：現場的人換成地圖友軍，打完換回來 */
  function allies(S, L) { const lv = Math.max((SC.def && SC.def.lv) || 1, (G.RPG.d().lv || 1) - 1), A = L.map(a => { const p = a.h && a.h.n ? [a.h.n.x, a.h.n.y] : near(H.x - 50, H.y, 120); if (a.h) { S.follow(a.h, false); S.gone(a.h); } return { a, m: G.MALLY.spawn({ map: SC.id, u: a.u, x: p[0], y: p[1], lv, hpK: 6, atkK: 1.2, leash: G.HERO_H * 14, name: a.n, cl: { attack: 'atk1' } }) }; });
    const off = () => { for (const q of A) { const i = G.MALLY.list.indexOf(q.m); if (i >= 0) G.MALLY.list.splice(i, 1); } }; S.onEnd(off);
    return () => { off(); return A.map(q => { const p = near(q.m.x, q.m.y, 120); return S.who(q.a.u, q.a.n, p[0], p[1], { pid: q.a.pid, face: H.x < p[0] ? -1 : 1 }); }); }; }
  const K1 = (h, k) => ({ h, u: UN[k], n: KN[k] });
  /* 兩把刀碰一下 */
  function clash(S, a, b, big) { if (!a.n || !b.n) return; const x = (a.n.x + b.n.x) / 2, y = (a.n.y + b.n.y) / 2, k = HK(y); QS.play('x2_core', 'fx_hit_blunt', { x, y: y - k * 0.6, size: k * (big ? 1.2 : 0.7), by: 'h', tpf: 2, add: 1 }); elx('cross_cut', x, y - k * 0.55, 26); SC.shake = Math.max(SC.shake || 0, big ? 6 : 3); if (big) G.slowT = Math.max(G.slowT || 0, 26); G.AU && G.AU.sfx && G.AU.sfx('hit'); }
  const bub = (x, y, t, life) => { try { G.AMB.bubble({ x, y, r: 1, un: { refH: 100 }, fly: 0 }, t, life || 150); } catch (_) {} };
  /* 天色、暗房、黑幕：一段戲用完就收 */
  let SKY = null; const sky = (S, o) => { const m = SKY = Object.assign({ map: SC.id, night: 0, dawn: 0, vig: 0, bk: 0 }, o || {}); m.to = {}; S.onEnd(() => { if (SKY === m) SKY = null; }); return m; };
  const skyTo = o => { if (SKY) Object.assign(SKY.to, o); };
  { const s0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { s0(); const m = SKY; if (!m) return; for (const k in m.to) { const d = m.to[k] - m[k], v = k === 'bk' ? 0.05 : 0.012; if (Math.abs(d) <= v) { m[k] = m.to[k]; delete m.to[k]; } else m[k] += Math.sign(d) * v; } };
    const d0 = G.drawWorld; G.drawWorld = function () { d0.apply(this, arguments); const m = SKY; if (!m || m.map !== SC.id) return; const c = G.ctx, w = c.canvas.width, h = c.canvas.height; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); const F9 = (col, a) => { if (a > 0.004) { c.globalAlpha = a; c.fillStyle = col; c.fillRect(0, 0, w, h); } };
      F9('#0B1430', m.night * 0.62); F9('#FF9A4A', m.dawn * 0.2); if (m.vig > 0.01) { const g = c.createRadialGradient(w / 2, h * 0.52, h * 0.2, w / 2, h * 0.52, h * 0.78); g.addColorStop(0, 'rgba(12,8,4,0)'); g.addColorStop(1, 'rgba(12,8,4,0.94)'); c.globalAlpha = m.vig; c.fillStyle = g; c.fillRect(0, 0, w, h); F9('#1A1008', m.vig * 0.3); } F9('#000000', m.bk); c.restore(); }; }
  /* 黑一下：全黑的時候做 f，再亮回來 */
  const black = (S, f, cb) => { if (!SKY) sky(S); skyTo({ bk: 1 }); S.later(28, () => { f(); S.later(14, () => { skyTo({ bk: 0 }); S.later(26, cb); }); }); };
  /* 下雨（215 天候） */
  let RAIN = ''; { const A = G.AMBX; if (A) { const p0 = A.pick; A.pick = id => RAIN && RAIN === id ? [['rain', 'rain', 'rain', 'rain'], 0.5] : p0 ? p0(id) : null; } }
  const rain = (S, on) => { RAIN = on ? SC.id : ''; if (G.AMBX) G.AMBX.sid = ''; if (G.AMBX) G.AMBX.heavy = on ? 1 : 0; if (on) S.onEnd(() => { RAIN = ''; if (G.AMBX) { G.AMBX.sid = ''; G.AMBX.heavy = 0; } }); };
  /* 抱著、背著的東西：跟著人走 */
  const carry = (S, h, src, wk, dx, up, o) => { const p = S.prop(src, -900, 0, Object.assign({ wk }, o || {})); p.h = h; S.every(() => { const n = p.h && p.h.n; if (!n || p.off) return; p.x = n.x + (n.face || 1) * dx * HK(n.y); p.y = n.y + (p.z === undefined ? 1 : p.z); p.bob = -up * HK(n.y); p.face = n.face || 1; }); return p; };
  const drop9 = (S, p, x, y, rot) => { p.off = 1; const b0 = p.bob || 0; let t = 0; const f = S.every(() => { t++; const q = Math.min(1, t / 14); p.bob = b0 * (1 - q * q); p.x += (x - p.x) * 0.25; p.y += (y - p.y) * 0.25; if (rot !== undefined) { p.rot = rot; p.base = 0.5; } if (q >= 1) { p.bob = 0; S.off(f); QS.play('x2_core', 'fx_dust', { x: p.x, y: p.y, size: HK(p.y) * 0.6, by: 'w', tpf: 3, a: 0.6 }); } }); };

  /* ---------- 任務登記 ---------- */
  const T = {}, REW = { gold: 1, exp: 1, mat: { jade: 2 } };
  const scn = (map, text, run) => ({ t: 'fn', map, text, run: (q, done) => QS.scene({ q, map, done }, S => run(S)) });
  const pend = () => MAIN8.filter(k => T[k] && !T[k].auto && won(k) && !fin9(k) && !on9(k) && (!T[k].pre || T[k].pre()));
  const story = (k, title, desc, lines, steps, o) => { T[k] = Object.assign({ title, lines }, o || {}); Q.add({ id: qid(k), title: '劍豪・' + title, desc, need: () => st().on && (T[k].auto ? false : pend()[0] === k), giver: { map: DM, name: KN[k], u: UN[k], need: () => false, lines }, steps, reward: REW }); };
  const pick9 = (k, v) => { ks(k).af = v; dirty(); };

  /* ======================= 林崎甚助〈第一個學生〉 ======================= */
  const NAO = 'n_naoki_jp';   /* 圖裡就抱著刀；cower 縮著、draw／draw_hold 拔到一半在抖、cry 刀在腳邊擦眼淚 */
  story('hayashizaki', '第一個學生', '第一個來道場報名的，是個孩子。他想學的，是殺人。',
    [甚('道場開了。第一個來報名的，是個孩子。'), 蒼('那很好啊。'), 甚('他問我，要學多久，才可以拔刀殺人。'), 蒼('……你怎麼說？'), 甚('我說不教。他就一個人走了。'), 甚('我十年前，也是這樣走出家門的。……陪我去一趟。')], [
      scn('W_R02_04', '去水閘木橋，找那個孩子', S => { pre('nobushi', 'sanzoku'); const h = fol(S, 'hayashizaki'), c = [860, 616], kid = S.who(NAO, '阿直', c[0], c[1], { face: -1 }), B = [[-96, -18, 1], [-74, 42, 1], [94, -22, -1], [80, 40, -1]].map(([a, b, f], i) => foe(S, i % 2 ? 'sanzoku' : 'nobushi', c[0] + a, c[1] + b, { face: f })); S.here('野盜'); pose(S, kid, 'cower');
        come(S, c[0], c[1], 3.2, () => { S.cam(c[0], c[1] - 40); S.say([nar('（橋邊，一個男孩抱著一把比他還高的刀。幾個野盜圍著他。）'), say('野盜', '小鬼，這把刀不錯。刀給我們，我們就告訴你那個人在哪。'), 直('不給！這是我爹的！')], () => { S.cam(); B.forEach(S.drop); const back = allies(S, [K1(h, 'hayashizaki')]);
          const g = n => ({ who: kid, title: '守住阿直', sub: '', barLabel: '阿直', guard: 1, hitDmg: 4, wave: { foes: ['nobushi', 'sanzoku'], n }, dist: 150, keepHero: 1, sigil: false, aura: false, inflow: false, shards: false, marks: [], fin: 'plain', doneTitle: '', lines: { hit: '放開我！', near: '別讓他們靠近阿直！' }, failTitle: '阿直被抓走了' });
          S.guard(g(4), () => S.guard(g(5), () => { const [h2] = back(); free(S, kid); to(S, h2, c[0] - 70, c[1] + 6, () => { S.face(h2, 1); S.face(kid, -1); S.say([直('……老師。你不是說不教嗎？'), 甚('我沒有要教。我來看你。'), 直('殺我爹的人，就在前面的河灣。老師，你也報過仇吧？你一定懂。'), 甚('懂。所以我才來。')], () => {
            S.walk(kid, SC.def.w - 140, 620, () => S.gone(kid), 2.3); S.later(50, () => S.say([甚('（小聲）……讓他去。我們跟在後面。')], () => S.later(60, () => S.end()))); }); }, 2.4); })); }); }); }),
      scn('W_R02_06', '跟著阿直，去河灣小徑', S => { const h = fol(S, 'hayashizaki'), g = [1126, 474]; S.prop(OBJ('sword_grave'), g[0], g[1], { wk: 0.95 }); const man = S.who('n_sakubei', '男人', g[0] - 62, g[1] + 16, { pid: 'res_ronin_jp', face: 1 }), kid = S.who(NAO, '阿直', 938, 560, { face: 1 }), 男 = W('男人', 'res_ronin_jp'); S.later(20, () => pose(S, man, 'work'));
        come(S, 940, 566, 3.0, () => { S.cam(1040, 470); S.say([nar('（河邊有一座墳，墳邊靠著一把舊刀。一個男人正在換墳前的花。）')], () => { stand(S, 862, 548, 1); to(S, h, 912, 590, () => S.face(h, 1)); S.walk(kid, g[0] - 132, g[1] + 20, () => { S.face(kid, 1); S.say([直('你就是殺我爹的人！'), 男('（沒有回頭）……你長得像他。'), 直('（看到墳）……這是什麼？'), 男('你爹。那天沒有人來收，是我埋的。'), act(() => { free(S, man); S.face(man, -1); }), 男('兩邊的東家搶渡口，我們都是拿錢打架的。我不認識他，他也不認識我。'), 男('你要砍，就砍吧。我不躲。')], () => { freeze(S, kid, 'draw', 1);
          S.ask([nar('（阿直的手握著刀柄，一直在抖。林崎甚助看著他，沒有說話。）')], [['我認識一個報了仇的人', [直('……他後來，有比較開心嗎？'), 蒼('他說，什麼都沒有。只剩一把刀。'), nar('（阿直看向林崎甚助。林崎甚助點了一下頭。）'), act(() => thaw(S, kid)), 直('……那我不要。（放開刀柄）')], 1], ['什麼都不說，站到他旁邊', [], 2]], v => { pick9('hayashizaki', v);
            const tail = () => S.say([直('……以後我每個月來。'), 男('嗯。'), 直('你也可以來。可是花要我來換。'), 男('……好。'), 甚('走吧。今天教你第一件事。'), 直('拔刀？'), 甚('收刀。'), ifp('ibaraki', '那個男的，每個月都在等人來砍他。……他一定也很累。'), ifp('shion', '他剛才抱刀，像抱著石頭。現在比較輕了。'), ifp('shiro', '收刀比拔刀難。那個孩子會學很久。'), ifp('hayate', '我還以為他會砍下去。……還好。')], () => { stand(S); S.cam(); S.walk(h, 700, 590, null, 1.4); S.walk(kid, 760, 580, null, 1.5); S.later(110, () => S.end()); });
            if (v === 1) return tail(); thaw(S, kid); const n = kid.n || { x: 1000, y: 494 }; stand(S, n.x - 78, n.y + 20, 1);
            S.do(kid, 'draw'); S.later(54, () => { pose(S, kid, 'draw_hold'); elx('holy_glint', n.x + 0.16 * HK(n.y), n.y - 0.46 * HK(n.y), 26); S.say([nar('（阿直拔刀了。刀拔到一半，停住了，沒有再往前。）'), 直('……為什麼你要幫他換花？'), 男('因為沒有別人會來。')], () => { pose(S, kid, 'cry'); QS.play('x2_core', 'fx_dust', { x: n.x, y: n.y, size: HK(n.y) * 0.6, by: 'w', tpf: 3, a: 0.6 }); S.later(40, () => S.say([nar('（刀掉在地上。阿直大哭。）')], () => { free(S, kid); tail(); })); }); }); }); }); }, 1.7); }); }); })]);

  /* ======================= 塚原卜傳〈留在沙洲上的人〉 ======================= */
  story('bokuden', '留在沙洲上的人', '以前被丟在沙洲上的浪人，帶了一群人堵住渡口，說要等塚原卜傳。',
    [卜('年輕人，你還記得沙洲上那個浪人嗎？'), 蒼('你把他丟在那裡。'), 卜('他帶了一群人，把宗八的渡口堵住了。說要等我。'), 卜('這次我不躲了。你也來。……可是有一件事，刀先不要拔。'), ifp('shion', '老爺爺。那天，後來有人去接他嗎？'), { who: '塚原卜傳', text: '……（沒有回答）', cond: { party: 'shion' } }], [
      scn('W_R02_02', '去歸帆灣，把渡口的人勸開', S => { pre('nobushi', 'sanzoku', 'kengo', 'bandit_leader', 'bandit_knife'); let fought = 0; const p0 = near(1420, 690, 160); if (H.x < 1100) { H.x = p0[0]; H.y = p0[1]; H.face = -1; SC.snapCam && SC.snapCam(); } const h = fol(S, 'bokuden'), zo = S.who('n_sohachi', '宗八', 1290, 670, { face: 1 }); S.here('浪人', '年輕浪人', '浪人頭');
        const G1 = [['kengo', 1020, 640], ['nobushi', 996, 706], ['sanzoku', 1040, 584]].map(([t, x, y]) => foe(S, t, x, y, { face: 1 })), pot = S.prop(OBJ('big_pot_empty'), 1086, 612, { wk: 0.62 });
        const yg = S.who('n_t_human_clerk', '年輕浪人', 730, 650, { pid: 'res_ronin_jp', face: 1 }), ysw = carry(S, yg, OBJ('long_sword'), 0.17, 0.18, 0.06), 年 = W('年輕浪人', 'res_ronin_jp');
        const G3 = [['bandit_leader', 420, 560], ['nobushi', 372, 516], ['sanzoku', 368, 612]].map(([t, x, y]) => foe(S, t, x, y, { face: 1 })), pass = (x, cb) => { const f = S.every(() => { if (H.x < x) { S.off(f); cb(); } }); };
        const sit = (L, d) => L.forEach((n, i) => S.go(n, n.x + (i - 1) * 16, n.y + (n.y > 660 ? 60 : -46) * (d || 1), () => { n.face = 1; }, 1.3));
        const lay = (T9, P) => T9.map((t, i) => { const q = near(P[i][0], P[i][1], 90); return foe(S, t, q[0], q[1], { lie: 1, face: i % 2 ? 1 : -1 }); });
        S.later(20, () => { S.cam((H.x + 1290) / 2, 640); S.say([宗('你們來得正好！三天了，一艘船都開不出去！')], () => { S.cam(); pass(1190, one); }); });
        /* 卜傳先往前走，看得出要往哪裡去 */
        const lead = (x, y, th, cb) => { to(S, h, x, y, () => S.face(h, -1), 2.2); S.bub(h, '走吧。', 100); return pass(th, cb); };
        function one() { S.cam(1080, 640); S.say([浪('站住！老大說了，誰都不准過！'), nar('（他的手在抖。旁邊的鍋子是空的。）')], () => S.ask([nar('（浪人擋在路中間。）')], [['你們多久沒吃飯了？', [浪('……兩天。老大說，等他報完仇就有飯吃。'), 宗('唉，我船上有飯糰。拿去拿去。'), nar('（浪人們讓開了路。）')], 1], ['讓開', [浪('上！')], 2]], v => { S.cam(); if (v === 1) { S.prop(ONI3, 1096, 700, { wk: 0.4 }); sit(G1); return lead(872, 668, 900, two); }
          fought++; const P = G1.map(n => [n.x, n.y]), T9 = G1.map(n => n.pet.type); G1.forEach(S.drop); S.fight('浪人', [{ t: T9, n: 4 }], () => { lay(T9, P); lead(872, 668, 900, two); }); })); }
        function two() { S.cam(790, 640); S.say([年('我、我很強的！不要過來！'), nar('（他的刀還在鞘裡。鞘上的繩子，打了死結。）')], () => S.ask([nar('（年輕浪人死命拉著刀柄。）')], [['你的刀拔不出來', [年('欸？（低頭拉了半天）……真的。'), 卜('你綁這個結的時候，就已經不想打了。回家吧。')], 1], ['那就來吧', [年('哇啊啊啊！（刀拔不出來，連鞘一起揮）')], 2]], v => { S.cam(); if (v === 1) { S.walk(yg, 1540, 700, () => { S.gone(yg); ysw.off = 1; S.drop(ysw); }, 1.8); return lead(600, 610, 620, three); }
          fought++; ysw.off = 1; S.drop(ysw); S.gone(yg); S.fight('年輕浪人', [{ t: ['bandit_knife'], n: 0, elite: '年輕浪人', eliteT: 'bandit_knife', eliteSub: '', eliteK: 1.6 }], () => { const n = S.pet('n_t_human_clerk', 740, 640, 1, { rot: 1.45, spdK: 0.1, face: -1 }); S.later(70, () => { run2(n); S.off2(n, 1, null, 6); }); lead(600, 610, 620, three); }); })); }
        function three() { const hp = near(H.x - 40, H.y + 34, 90); to(S, h, 520, 566, () => S.face(h, -1)); S.cam(450, 540); void hp; S.say([頭('塚原卜傳！你還敢來！'), 頭('你知道我在那裡待了多久嗎？三天！水漲到胸口，我抱著一根木頭漂回來的！'), 卜('……三天。'), 頭('你還到處跟人說，那叫「無手勝流」！大家聽了都在笑我！')], () => { const wait = S.every(() => { if (!h.n || h.n.st === 'walk') return; S.off(wait); pose(S, h, 'kneel'); S.prop(OBJ('long_sword'), h.n.x - 30, h.n.y + 16, { wk: 0.18, rot: 1.5708, base: 0.5 });
          S.later(60, () => S.say([nar('（塚原卜傳把刀放在地上，跪了下來。）'), 卜('是我不對。我以為傍晚就會有漁船經過。我沒有回去看。'), 卜('我一直說，我沒出手就贏了。……其實那天，我只是嫌麻煩。'), 頭('……你起來。你這樣，叫我怎麼打！'), 卜('你要比，我就比。這次我不走。')], () => { const b = G3[0]; b.act = 'attack'; b.spdK = 1e-6; b.ph = 150;
            S.later(70, () => S.say([nar('（浪人頭舉起刀。舉了很久。）')], () => { b.act = 'idle'; b.spdK = 1; b.ph = 0; free(S, h); S.say([頭('……算了。我要的，就是這一句。'), 卜(fought ? '年輕人，今天你比以前少拔了幾次刀。' : '年輕人，今天你都沒有拔刀。'), 蒼('是你道歉，他才放下的。'), 卜('嗯。這一招，我練了六十年才會。'), ifp('shion', '太好了。這次有人去接他了。'), ifp('kuzuha', '我以前也覺得，丟下他那招很聰明。……我收回。'), ifp('yorimitsu', '低頭比拔刀需要力氣。'), ifp('enno', '前鬼，你看。活到那個年紀，還肯跪下來。')], () => { pick9('bokuden', fought + 1); S.cam(); G3.slice(1).forEach(n => S.off2(n, 1, null, 4)); S.later(80, () => S.end()); }); })); })); }); }); }
        void pot; })]);

  /* ======================= 伊東一刀齋〈瓶割刀〉 ======================= */
  const UT = 'n_kg_tenzen', UZ = 'n_ek_zenki';
  story('ittosai', '瓶割刀', '善鬼要跟典膳再比一次。贏的人，一刀流就歸他。',
    [刀('善鬼來信了。說要跟典膳再比一次，贏了，一刀流就歸他。'), 蒼('瓶割刀不是在他那裡嗎？'), 刀('是啊。刀在他手上，可是沒有一個人叫他師父。'), 刀('你去當見證。我不去。……我一去，那兩個又只會看我。')], [
      scn('W_R04_05', '去雷鳴高原，當見證人', S => { pre('nobushi', 'bushi', 'kengo', 'yaribushi', UZ); const d = dirIn(), cx = 836 + d * 120, t0 = S.who(UT, '神子上典膳', cx + d * 30, 650, { face: -d }), rx = cx + d * 210, rock = S.pet('n_kg_ittosai_rest', rx, 506, 1.047, { act: 'idle', face: 1 }); S.prop(OBJ('two_sake_jars'), rx + 118, 512, { wk: 0.36 }); S.here('浪人', '伊東一刀齋');
        come(S, cx + d * 30, 650, 3.0, () => { S.cam(cx + d * 100, 575); S.say([nar('（典膳站在坡上。旁邊的大石頭上，有個人躺著睡覺，看不清楚臉。善鬼從坡下走上來。）')], () => { const z0 = S.who(UZ, '小野善鬼', cx + d * 480, 700, { face: -d }); S.walk(z0, cx + d * 150, 665, () => { S.face(z0, -d); S.face(t0, d); S.say([典('師兄。你這次沒有帶人。'), 善('不用。……我欠他們錢，他們自己跟來了。')], () => {
          const gang = ['nobushi', 'kengo', 'bushi', 'kengo'].map((t, i) => { const n = foe(S, t, cx + d * (520 + i * 40), 640 + (i % 2) * 80, { face: -d }); S.go(n, cx + d * (280 + i * 46), 640 + (i % 2) * 70, null, 2.2); return n; }); S.later(95, () => S.say([浪('善鬼！你說刀到手，要多少有多少！錢呢！'), 典('師兄，先把這邊處理完吧。'), 善('不用你幫！'), 典('（已經拔刀）左邊給你。')], () => { S.cam(); gang.forEach(S.drop); const back = allies(S, [{ h: t0, u: UT, n: '神子上典膳' }, { h: z0, u: UZ, n: '小野善鬼' }]);
            S.fight('討債的浪人', [{ t: ['nobushi', 'kengo'], n: 4 }, { t: ['nobushi', 'bushi'], n: 5 }, { t: ['kengo', 'yaribushi', 'nobushi'], n: 5 }], () => { const [t, z] = back(); let k = 0; const ok = () => { if (++k === 2) talk(t, z); }; to(S, t, cx - d * 52, 655, () => { S.face(t, d); ok(); }, 2.2); to(S, z, cx + d * 52, 655, () => { S.face(z, -d); ok(); }, 2.2); }); })); }); }, 2.0); }); }, [rx, 560, 2.6]);
        function talk(t, z) { stand(S, cx - d * 170, 690, d); S.cam(cx + d * 60, 585); S.say([善('（喘氣）你剛才把背後留給我。不怕我砍你？'), 典('以前練習，師兄都站在我後面。我習慣了。'), 善('……少來這套。拔刀。')], () => { S.face(z, d); S.later(26, () => S.ask([nar('（風停了。兩個人都沒有動。善鬼往大石頭那邊，看了一眼。）')], [['開始', [], 1], ['善鬼，看前面', [], 2]], v => { pick9('ittosai', v);
            const end9 = () => { S.walk(t, cx - d * 10, 661, () => { S.face(t, d); S.do(t, 'atk1'); S.later(16, () => { freeze(S, t, 'atk1', 2); S.face(z, -d); clash(S, t, z, 1); S.later(34, () => S.say(v === 1 ? [nar('（一瞬間。典膳的刀，停在善鬼的面前。）'), 善('……我又在看他。')] : [nar('（典膳的刀，停在善鬼的面前。）'), 善('……這次我沒有看別的地方。輸得比較清楚。')], () => { thaw(S, t); S.face(z, d); after(t, z); })); }); }, 6); };
            if (v === 1) return S.later(20, end9); S.face(z, -d); S.later(24, () => S.say([nar('（善鬼把頭轉回來。）')], () => { let i = 0; const go = () => { if (i >= 4) return S.later(26, end9); S.do(i % 2 ? t : z, ['atk2', 'atk1', 'atk3', 'atk1'][i]); S.later(16, () => { clash(S, t, z); }); i++; S.later(34, go); }; go(); })); })); }); }
        function after(t, z) { S.say([善('師父！你起來吧！你的酒味，我老遠就聞到了！')], () => { S.cam(cx + d * 120, 560); once1(rock, 'wake'); S.later(90, () => S.say([nar('（石頭上的人坐起來，打了個哈欠。是伊東一刀齋。）'), 善('為什麼是他！我跟了你十二年！飯是我煮的，柴是我劈的，打架也是我先上的！'), 刀('……對。十二年，我一次都沒跟你說過謝謝。'), 刀('典膳會教人，你不會。你每砍一刀，都要回頭看我有沒有在看。'), 刀('我早就知道了。我怕你走，才一直沒說。'), 善('……')], () => S.walk(z, rx - d * 60, 528, () => { S.face(z, d); S.prop(OBJ('long_sword'), rx + d * 60, 514, { wk: 0.19, rot: 1.5708, base: 0.5, bob: -0.2 * HK(512) });
          S.later(26, () => S.say([nar('（善鬼把瓶割刀放在石頭上。）'), 善('還你。這把刀，太重了。'), 典('師兄，回來吃個飯吧。'), 善('不去。我錢還沒還完。')], () => S.walk(z, cx + d * 330, 665, () => { S.say([善('……改天。'), ifp('shiro', '他走的時候，腳步比來的時候輕。'), ifp('kuzuha', '他剛才明明就跟典膳配合得很好……'), ifp('ibaraki', '我記過他的臉。……今天這張，跟上次不一樣。'), ifp('takemikazuchi', '刀還了，人也回來了一半。')], () => { S.cam(); S.walk(z, cx + d * 600, 700, () => S.gone(z), 1.6); S.later(110, () => S.end()); }); }, 1.5))); }, 1.6))); }); } })]);

  /* ======================= 東郷重位〈早上的叫聲〉 ======================= */
  story('togo', '早上的叫聲', '炭里的坡上，每天天還沒亮就有可怕的叫聲。大家不敢出門挑炭。',
    [重('……明天，我回薩摩。'), 新('那個，蒼真哥……炭里的人來說，每天天還沒亮，坡上就有很可怕的叫聲。大家都不敢出門挑炭。'), nar('（新八看了東郷重位一眼。東郷重位看著牆壁。）'), 蒼('……是你吧。'), 重('……是。'), 重('可是昨天，我只喊了一次。他們說聽到三次。')], [
      scn('W_R05_06', '去工匠坡，找出那些叫聲', S => { pre('amanojaku', 'n_dj_onizuka'); const 天 = W('天邪鬼'), h = fol(S, 'togo'); S.here('天邪鬼'); sky(S, { night: 0.35 });
        const P = [[250, 640], [836, 566], [1420, 640]].sort((a, b) => Math.abs(a[0] - H.x) - Math.abs(b[0] - H.x)), E = [{ p: P[0], t: '喝啊啊啊啊——啊——啊——' }, { p: P[1], t: '喝、喝啊……咳咳咳！' }, { p: P[2], t: '喝啊啊啊——嘻。' }];
        S.prop(OBJ('lumber_stack'), E[1].p[0], E[1].p[1] + 12, { wk: 1.1 }); const oz = S.who('n_dj_onizuka', '鬼塚', E[1].p[0] + 8, E[1].p[1] - 14, { face: -1 }), C = E[2].p, coal = [[-62, 0, 0], [0, 1, 0], [62, 0, 0], [-31, 2, 24], [31, 2, 24], [0, 3, 48]].map(([a, b, z]) => S.prop(OBJ('iron_heap'), C[0] + a, C[1] + b, { wk: 0.8, bob: -z })); let oni = 0, left = [0, 1, 2]; void coal;
        S.hush(true); S.later(16, () => S.say([nar('（天剛亮。坡上三個地方，傳來叫聲。）')])); let bt = 0; const bf = S.every(() => { if (bt++ % 130 === 40) { const L = left; if (!L.length) return; const e = E[L[Math.floor(bt / 130) % L.length]]; bub(e.p[0], e.p[1] - 30, e.t, 120); } });
        const mk = (i, f) => S.pt('e' + i, E[i].p[0] + (i === 1 ? -50 : i === 2 ? -Math.sign(C[0] - 836) * 80 : 0), E[i].p[1] + 26, '叫聲', () => { S.rm('e' + i); left = left.filter(x => x !== i); f(); }, { obj: null });
        mk(0, () => S.say([nar('（對面的山壁，把聲音彈了回來。）'), 重('……是山。')])); mk(1, () => meet()); mk(2, () => { S.off(bf); S.rm('e0'); S.rm('e1'); fake(); });
        function meet(cb) { oni = 1; S.act(oz, n => { n.x = E[1].p[0] - 66; n.y = E[1].p[1] + 30; n.face = H.x < n.x ? -1 : 1; }); S.later(4, () => S.say([塚('哇！蒼真？！我、我只是想學那一聲……')], () => { S.follow(oz, true); cb && cb(); })); }
        function fake() { const L = [0, 1, 2, 3].map(i => { const n = foe(S, 'amanojaku', C[0] + [-70, 74, -28, 40][i], C[1] + [24, 20, 34, 40][i], { face: H.x < C[0] ? -1 : 1, hop: 2 }); S.smoke(n.x, n.y, 1); return n; }); S.cam(C[0], C[1] - 60); S.later(26, () => S.say([天('嘻嘻！這個叫聲好用！一喊，大家就把炭丟著跑掉！'), 重('那是我的。'), 天('（學他）那是我的！嘻嘻！')], () => { S.cam(); L.forEach(S.drop); const back = allies(S, [K1(h, 'togo')]); S.follow(oz, false);
          S.fight('天邪鬼', [{ t: ['amanojaku'], n: 5 }, { t: ['amanojaku'], n: 6 }], () => { const [h2] = back(), dx = H.x < C[0] ? -1 : 1, b = S.pet('amanojaku', C[0], C[1] + 6, kOf('amanojaku', 1.55), { face: dx, z: 66 }), s3 = [0, 1, 2].map(i => foe(S, 'amanojaku', C[0] + [-86, 90, 60][i], C[1] + [20, 26, -14][i], { face: dx })); const go2 = () => { S.cam(C[0] + dx * 60, C[1] - 60); to(S, h2, C[0] + dx * 170, C[1] + 34, () => S.face(h2, -dx), 2.4); S.follow(oz, false); S.walk(oz, C[0] + dx * 226, C[1] + 58, () => S.face(oz, -dx), 2.6); S.later(60, () => S.ask([nar('（最後一隻最大的天邪鬼，站在搶來的炭堆上面。）'), 天('再喊啊！你喊什麼，我就學什麼！')], [['鬼塚，你來喊', [], 1], ['東郷，交給你', [], 2]], v => { pick9('togo', v);
              const roll = () => { skyTo({ night: 0 }); b.act = 'hit'; let t = 0; const f = S.every(() => { t++; b.rot = (b.rot || 0) + 0.24; b.z = Math.max(0, (b.z || 0) - 2.2); b.x -= dx * -1.6; b.y += 0.5; for (const n of s3) { n.rot = (n.rot || 0) - 0.2; n.x -= dx * 1.2; } if (t > 46) { S.off(f); for (const n of [b, ...s3]) { S.smoke(n.x, n.y, 1); S.drop(n); } S.later(40, () => tail(h2)); } }); };
              if (v === 1) { S.do(oz, 'skill'); S.later(16, () => S.say([塚('喝啊——啊、啊！（破音）'), 天('喝啊——啊、咳！咳咳咳！（卡住了）'), 塚('……這樣也行？！')], roll)); }
              else { S.do(h2, 'tonbo'); S.say([重('——喝啊啊啊啊啊！')], () => { const n = h2.n || H; elx('howl', n.x, n.y - HK(n.y) * 0.8, 50); QS.play('x2_core', 'fx_dust', { x: n.x, y: n.y, size: HK(n.y) * 2.2, by: 'w', tpf: 3, a: 0.7, layer: 'g' }); SC.shake = 12; S.later(20, () => S.say([nar('（天邪鬼全都摀住耳朵，從炭堆上滾了下來。）')], roll)); }); } })); }; if (oni) go2(); else meet(go2); }); })); }
        function tail(h2) { S.cam(); const x0 = near(H.x + dirIn() * -260, H.y - 20, 160), m = S.who('n_t_human_carrier', '炭里的人', x0[0], x0[1], { face: 1 }), a = near(H.x - 80, H.y - 14, 120); S.walk(m, a[0], a[1], () => { S.face(m, 1); to(S, h2, H.x + 60, H.y - 10, () => { S.face(h2, -1); S.say([say('炭里的人', '那個聲音……是人啊？'), 重('（低頭）吵到你們了。對不起。'), say('炭里的人', '不會不會！……可以晚一點再喊嗎？太陽出來以後。'), 塚('東郷先生，那一聲到底要怎麼喊？'), 重('不是用喉嚨。先決定好，不會有第二刀。它自己會出來。'), 塚('……聽不懂！可是好帥！')], () => { carry(S, h2, OBJ('travel_bundle'), 0.34, -0.2, 0.42, { z: -1 });
          S.later(10, () => { S.walk(h2, h2.n ? h2.n.x + 10 : H.x, 838, () => S.gone(h2), 1.2); S.later(50, () => S.say([nar('（東郷重位背起行李，往南走。一次都沒有回頭。）'), ifp('hayate', '我的耳朵……還在嗡嗡叫。'), ifp('shiro', '下次要喊之前，先講一聲。'), ifp('takemikazuchi', '好聲音。那個小個子，不錯。'), ifp('enno', '後鬼躲到我背後去了。')], () => S.later(60, () => S.end()))); }); }); }, 2.4); }, 2.2); } })]);

  /* ======================= 柳生石舟齋〈還了九戶〉 ======================= */
  story('sekishusai', '還了九戶', '以前的山賊頭，現在是村長。捕快帶著名冊來抓他。',
    [石('村長來信了。就是以前那個山賊頭。'), 蒼('收成不好嗎？'), 石('收成很好。……捕快要去抓他。'), 蒼('他以前，真的是山賊。'), 石('嗯。以前搶人是真的，現在種田也是真的。所以我才傷腦筋。')], [
      scn('W_R06_06', '去松林山坡，攔住捕快', S => { pre('yaribushi', 'bushi'); const VP = 'res_bandit_jp', 村 = W('村長', VP), 捕 = W('捕快頭', 'res_constable_jp'), 門 = W('門裡的人'), h = fol(S, 'sekishusai'); S.here('門裡的人', '捕快');
        S.prop(CMP('granary'), 1190, 512, { wk: 2.0 }); S.prop(OBJ('small_huts'), 930, 498, { wk: 2.6 }); S.prop(OBJ('rice_rack'), 1370, 520, { wk: 1.5 }); const HX = 262; S.prop(OBJ('long_hut'), HX, 506, { wk: 2.9 });
        const cap = S.who('n_t_human_guard', '捕快頭', 836, 640, { pid: 'res_constable_jp', face: 1 }), C = [[780, 590], [776, 650], [782, 712], [726, 616], [722, 684]].map(([x, y]) => foe(S, 'yaribushi', x, y, { face: 1 }));
        const V = [['n_t_human_carrier', 1010, 620], ['n_t_human_townswoman', 1046, 668], ['n_p_heihachi', 1006, 706]].map(([u, x, y], i) => { const n = S.who(u, i ? '' : '村民', x, y, { face: -1 }); carry(S, n, OBJ('hoe'), 0.42, 0.2, 0.12); return n; }), boss = S.who('n_jinzo', '村長', 1120, 640, { pid: VP, face: -1 }), hoe = carry(S, boss, OBJ('hoe'), 0.44, 0.24, 0.12);
        come(S, 880, 650, 3.6, () => { S.cam(910, 590); S.say([nar('（捕快在村口排成一排。村民拿著鋤頭，擋在前面。）'), 捕('讓開！裡面那個是山賊頭！名冊上有他的名字！'), say('村民', '他是我們村長！'), 石('年輕人，老規矩。'), 蒼('一個都不能殺。')], () => { S.cam(); C.forEach(S.drop); S.act(cap, n => { n.x = -900; }); V.concat([boss]).forEach((n, i) => S.walk(n, 1180 + i * 46, 580 + (i % 2) * 40, () => S.face(n, -1), 2.4)); const back = allies(S, [K1(h, 'sekishusai')]);
          S.fight('捕快', [{ t: ['yaribushi'], n: 4 }, { t: ['yaribushi'], n: 4, elite: '捕快頭', eliteT: 'bushi', eliteSub: '', eliteK: 3 }], () => { const [h2] = back(), D = [[760, 610], [716, 668], [772, 716], [690, 596]].map(([x, y], i) => foe(S, 'yaribushi', x, y, { lie: 1, face: i % 2 ? 1 : -1 })); S.act(cap, n => { n.x = 850; n.y = 664; n.face = 1; }); S.cam(900, 600); to(S, h2, 880, 700, () => S.face(h2, 1), 2.2);
            S.say([村('夠了！都住手！')], () => { S.walk(boss, 948, 650, () => { drop9(S, hoe, 990, 668, 1.4); freeze(S, boss, 'calm_ox', 1); D.forEach(run2); S.later(26, () => S.say([nar('（村長放下鋤頭，自己走了出來，把兩隻手伸到前面。）'), 村('我跟你們走。別為了我打架。')], () => S.ask([nar('（捕快頭拿著名冊，看著村長。）')], [['請捕快看糧倉', [], 1], ['問村長：你想怎麼做？', [], 2]], v => { pick9('sekishusai', v); { const kk = HK(562); for (let i = 0; i < 9; i++) { const c9 = i % 3, r9 = Math.floor(i / 3), x = 1096 + (c9 - 1) * 0.52 * kk, y = 562 - (2 - r9) * 0.02, z = r9 * 0.36 * kk; S.prop(OBJ('rice_bag'), x, y + i * 0.1, { wk: 0.56, bob: -z }); S.prop(OBJ('name_paper'), x, y + i * 0.1 + 0.05, { wk: 0.17, bob: -z - 0.09 * kk }); } }
              const L1 = [捕('（翻名冊，翻了很久）……剩下哪兩戶？'), 村('一戶搬走了，找不到。一戶就在坡下。他們不肯開門。'), 石('那就再去敲一次。我們陪你。')]; S.cam(1090, 540); S.later(40, () => S.say(v === 1 ? [nar('（糧倉裡，米袋排得整整齊齊。每一袋都寫著名字。）'), 捕('這些是誰的名字？'), 村('我搶過的人家。一共十一戶。秋天收了米，一戶一戶還。還了九戶。')] : [村('我搶過十一戶人家。米還了九戶。剩下的還完，我自己去兩岸城。不用你們來抓。'), nar('（捕快頭看了一眼糧倉。米袋上，真的都寫著名字。）')], () => { S.cam(900, 600); S.later(20, () => S.say(L1, () => door(h2))); })); }))); }, 2.0); }); }); }); });
        function door(h2) { S.cam(); thaw(S, boss); const bag = carry(S, boss, OBJ('rice_bag'), 0.5, -0.2, 0.62, { z: 2 }); S.walk(boss, HX + 40, 560, () => S.face(boss, -1), 1.7); to(S, h2, HX + 190, 612, () => S.face(h2, -1), 1.7); S.walk(cap, HX + 250, 580, () => S.face(cap, -1), 1.6); S.pt('house', HX + 96, 584, '坡下的人家', () => {}, { obj: null }); come(S, HX + 100, 594, 2.6, () => { S.rm('house'); const f = S.every(() => { if (!boss.n || boss.n.st === 'walk') return; S.off(f); S.cam(HX + 90, 530); S.say([nar('（村長背著一袋米，敲了三下門。）'), 門('……又是你。走開。')], () => { drop9(S, bag, HX + 6, 548); S.later(24, () => S.say([村('米，我放在門口。'), 門('米還得了，那年冬天還得了嗎！')], () => { freeze(S, boss, 'place_board', 1); rain(S, true); skyTo({}); if (!SKY) sky(S); skyTo({ night: 0.45 }); S.later(150, () => S.say([nar('（村長沒有說話，在門口跪了下來。過了很久，開始下雨。）')], () => {
          let t = 0; const g = S.every(() => { t++; bag.x += (HX - 8 - bag.x) * 0.05; bag.y -= 0.32; bag.a = t > 60 ? Math.max(0, 1 - (t - 60) / 40) : 1; if (t > 104) { S.off(g); S.drop(bag); S.say([nar('（門開了一條縫。一隻手伸出來，把米袋拖了進去。）'), 門('……淋到雨，會發霉。'), nar('（門關上了。）'), act(() => { thaw(S, boss); S.face(boss, 1); }), 村('……他收了。'), 石('嗯。收了米，不等於原諒你。'), 村('我知道。明年我再來。'), 捕('（把名冊那一頁折起來）……還有一戶找不到人。等你找到、還完了，我再來抓你。'), 捕('在那之前，我會很忙。'),
            ifp('ibaraki', '要是有人這樣來敲我的門，我會罵他。然後把米收下。'), ifp('yorimitsu', '我以前，只會問他是不是山賊。'), ifp('shion', '那隻手，拖米袋的時候很小心。'), ifp('shiro', '十一戶，他每個名字都記得。')], () => { S.cam(); S.walk(cap, HX + 620, 640, null, 1.5); S.later(110, () => S.end()); }); } }); })); })); }); }); }); } })]);

  /* ======================= 佐佐木小次郎〈這次不要遲到〉 ======================= */
  const MR = 'n_kg_musashi_rest';
  /* 吉岡一門：柿色羽織的劍士（浪人劍士的換色圖），第一次用到才登記 */
  const yoshi = () => { const E = G.ENEMY_IDX; if (E && E.kengo && !E.yoshioka) E.yoshioka = Object.assign({}, E.kengo, { pages: ['e_yoshioka_0.webp'] }); pre('yoshioka'); };
  story('kojiro', '這次不要遲到', '小次郎寫了一封信給武藏。只有一件事：這次不要遲到。',
    [次('上次，他遲到兩個時辰，拿船槳來，我輸了。'), 蒼('你想贏回來？'), 次('不是。……我想看他準時來一次。'), 次('這封信，幫我交給武藏。我自己拿去，他會跑。')], [
      scn('W_R08_03', '去紅葉茶屋，把信交給武藏', S => { const p = [430, 606], m = S.pet(MR, p[0], p[1], 1, { act: 'paint', face: 1 }); S.here('宮本武藏'); [[-78, 4, 0.5], [-52, 30, 0.42], [96, 10, 0.46], [70, 34, 0.5], [6, 40, 0.4], [-104, 26, 0.38], [118, 32, 0.36], [32, 48, 0.44]].forEach(([a, b, w], i) => S.prop(OBJ('torn_receipt'), p[0] + a, p[1] + b, { wk: w * 0.8, face: i % 2 ? 1 : -1 }));
        come(S, p[0], p[1], 2.8, () => { S.cam(p[0] + 40, p[1] - 50); H.face = H.x < p[0] ? 1 : -1; S.say([nar('（武藏坐在樹下畫畫。他看了看，撕掉。腳邊已經一大堆碎紙。）')], () => { once1(m, 'idle'); S.say([武('……信？'), 武('「三天後，日出，海邊。這次不要遲到。」'), 武('……他字很漂亮。'), 蒼('你會去嗎？'), 武('會。可是我沒看過日出。我都睡到中午。')], () => S.ask([nar('（武藏看著信，看了很久。）')], [['我去叫你', [], 1], ['你自己想辦法', [], 2]], v => { pick9('kojiro', v); S.cam(); S.later(30, () => S.end()); })); }); }); }),
      scn('W_R02_02', '三天後的日出，去歸帆灣', S => { yoshi(); const v = ks('kojiro').af || 1, 吉 = W('吉岡門人'); sky(S, { night: 0.8 }); S.prop(OBJ('tide_rocks'), 1330, 560, { wk: 2.0 }); S.here('吉岡門人');
        const c = [820, 640]; let mu = null, sit = null; const p0 = near(700, 700, 160); H.x = p0[0]; H.y = p0[1]; H.face = 1; SC.snapCam && SC.snapCam(); S.hush(true);
        if (v === 1) mu = S.who(UN.musashi, KN.musashi, 650, 690, { face: 1 }); else { sit = S.pet(MR, c[0], c[1], 1, { act: 'idle', face: 1 }); S.here('宮本武藏'); }
        S.later(24, () => { S.cam(c[0], c[1] - 40); const beg = v === 1 ? [nar('（天還沒亮。蒼真拉著武藏走到沙灘上。武藏的眼睛還沒全部張開。）')] : [nar('（天還沒亮。武藏已經坐在沙灘上了，頭髮裡都是沙。）'), 武('我怕睡過頭。昨天就來了。')]; if (mu) S.walk(mu, c[0], c[1], () => S.face(mu, 1), 1.4); S.later(v === 1 ? 70 : 10, () => S.say(beg, () => { if (sit) { S.drop(sit); mu = S.who(UN.musashi, KN.musashi, c[0], c[1], { face: 1 }); }
          const ko = S.who(UN.kojiro, KN.kojiro, 1540, 660, { face: -1 }); skyTo({ night: 0.5 }); S.cam(1000, 600); S.walk(ko, 1010, 640, () => { S.face(ko, -1); S.say([nar('（小次郎走到沙灘上，停住了。）'), 次('……你早到了。'), 武('你說不要遲到。'), 次('我罵你的話都準備好了。')], () => { const G5 = [0, 1, 2, 3, 4].map(i => { const n = foe(S, 'yoshioka', 1330 + (i % 2) * 40, 548 + i * 4, { face: -1 }); S.go(n, 1190 + (i % 3) * 58, 580 + i * 34, null, 1.9); return n; }); S.cam(1130, 590); S.later(90, () => S.say([nar('（礁石後面，走出一群穿柿色衣服的人。）'), 吉('武藏！這次你跑不掉了！'), 次('你到底欠了多少人？'), 武('……沒數過。'), 次('右邊給你。'), 武('嗯。')], () => { S.cam(); G5.forEach(S.drop); const back = allies(S, [K1(ko, 'kojiro'), K1(mu, 'musashi')]);
            S.fight('吉岡門人', [{ t: ['yoshioka'], n: 4 }, { t: ['yoshioka'], n: 5 }, { t: ['yoshioka'], n: 6 }], () => { const [k, m] = back(); black(S, () => { Object.assign(SKY, { night: 0, dawn: 1, to: {} }); SKY.bk = 1; for (const [h, x, f] of [[k, 906, -1], [m, 770, 1]]) S.act(h, n => { n.x = x; n.y = 640; n.face = f; }); H.x = 610; H.y = 720; H.face = 1; S.cam(838, 590); }, () => duel(k, m)); }); })); }); }, 1.7); })); });
        function duel(k, m) { stand(S, 640, 706, 1); const go = () => S.say([nar('（太陽從海上出來了。）'), 次('現在。'), 武('嗯。'), 次('蒼真，你來喊。')], () => S.ask([nar('（浪打上來，又退下去。）')], [['開始', [], 1]], () => { S.later(20, () => { S.walk(k, 882, 640, null, 5); S.walk(m, 796, 640, null, 5); S.later(14, () => { S.face(k, -1); S.face(m, 1); S.do(k, 'tsubame'); S.do(m, 'nito_x'); if (k.n) { k.n.kid = 'kojiro'; KD.U.V(k.n, 'dn'); } S.later(22, () => clash(S, k, m)); S.later(44, () => { if (k.n) KD.U.V(k.n, 'up'); freeze(S, k, 'tsubame', 7); freeze(S, m, 'atk1', 4); clash(S, k, m, 1); }); S.later(96, () => S.say([nar('（燕子飛下來，再飛上去。兩把刀同時停住。物干竿在武藏的脖子旁邊，武藏的刀在小次郎的胸口前面。）'), 武('你的第二刀，比上次快。'), 次('你沒有遲到，我就不急。')], () => { thaw(S, k); thaw(S, m); S.later(26, () => S.say([nar('（小次郎把刀收回鞘裡。這次，鞘還在他腰上。）'), 武('……你沒把鞘丟掉。'), 次('我這次，本來就打算收刀。'), 武('肚子餓了。'), 次('我沒帶吃的。')], () => { S.prop(ONI3, 838, 668, { wk: 0.46 }); S.later(16, () => S.say([武('（拿出三個飯糰）我帶了。三個。'), ifp('shion', '他們兩個，剛才一起看日出耶。'), ifp('hayate', '第二刀真的比上次快。我有在數。'), ifp('kuzuha', '三個飯糰……他連你的份都算進去了。'), ifp('takemikazuchi', '平手。這種平手，很難得。')], () => { stand(S); S.later(60, () => S.end()); })); })); })); }); }); }));
          go(); } })]);
  T.kojiro.pre = () => won('musashi');

  /* ======================= 宮本武藏〈畫到一半〉 ======================= */
  story('musashi', '畫到一半', '武藏想畫人。可是他畫的人，每個都像要砍人。',
    [武('……畫不出來。'), 蒼('你在畫什麼？'), 武('人。可是我畫的人，每個都像要砍人。'), 武('你跟大家吃飯的時候，都在想什麼？'), 蒼('……想好不好吃？'), 武('（很認真地點頭）……原來是這樣。')], [
      scn('W_R08_04', '去山路宿場，幫忙顧那鍋飯', S => { pre('gaki', 'n_oni_child'); const h = fol(S, 'musashi'), 老 = W('宿場的老闆'), 鬼 = W('鬼族的孩子'), raid = Q.choice('c8_feast') === 'raid', c = [836, 664], pot = S.prop(OBJ('big_pot'), c[0], c[1], { wk: 1.0 }), ow = S.who('n_sakubei', '宿場的老闆', c[0] + 96, c[1] - 26, { face: -1 }); S.here('小餓鬼');
        const kid = S.who('n_oni_child', '鬼族的孩子', raid ? 1420 : 1010, raid ? 610 : 700, { pid: 'oni_child', face: -1 }), E = [['n_t_human_carrier', 690, 640], ['n_t_human_townswoman', 706, 712], ['n_oni_uncle', 996, 640]].map(([u, x, y]) => S.who(u, '', x, y, { face: x < c[0] ? 1 : -1 })); void pot;
        come(S, c[0], c[1], 3.0, () => { S.cam(c[0], c[1] - 50); S.say([老('今天晚上，大家要一起吃飯。人跟鬼都來。')], () => { const nx = () => S.say([老('可是山上的餓鬼，一聞到味道就來搶。上次連鍋子都被搬走了。'), 武('……鍋子，我顧。')], () => { S.cam(); const back = allies(S, [K1(h, 'musashi')]); [ow, kid].concat(E).forEach((n, i) => S.walk(n, 640 + i * 78, 580, () => S.face(n, 1), 2.4));
          const g = n => ({ p: [c[0], c[1]], caster: false, title: '守住大鍋', sub: '', barLabel: '大鍋', guard: 1, hitDmg: 4, wave: { foes: ['gaki'], n }, dist: 340, keepHero: 1, sigil: false, aura: false, inflow: false, shards: false, marks: [], fin: 'plain', doneTitle: '', lines: { hit: '鍋子要翻了！', near: '餓鬼靠近鍋子了！' }, failTitle: '鍋子被搬走了' });
          S.guard(g(5), () => S.guard(g(6), () => { const [m] = back(); to(S, m, c[0] - 110, c[1] + 20, () => S.face(m, 1), 2.2); const s = S.pet('gaki', c[0] + 76, c[1] + 26, kOf('gaki', 0.6), { face: -1, spdK: 0.6 }); S.here('小餓鬼'); S.cam(c[0], c[1] - 40); S.later(50, () => S.ask([nar('（餓鬼跑光了。最小的一隻還蹲在旁邊，看著鍋子。）')], [['分牠一個飯糰', [], 1], ['看武藏怎麼做', [], 2]], v => { pick9('musashi', v);
            const eat = () => { S.prop('a/ic2/gift_onigiri.webp', s.x - 34, s.y + 8, { wk: 0.36 }); s.hop = 3; S.later(26, () => S.say(v === 1 ? [nar('（小餓鬼抱著飯糰，咬了一口，眼睛睜得很大。）')] : [nar('（武藏把自己的那一個，放在牠前面。）'), 武('……慢慢吃。不會有人搶。')], () => black(S, () => { S.gone(m); dinner(); }, () => {}))); };
            if (v === 1) eat(); else S.walk(m, s.x - 62, s.y + 12, () => { S.face(m, 1); eat(); }, 1.6); })); })); });
          if (!raid) return nx(); S.cam(1180, 600); S.later(30, () => S.say([nar('（門口站著一個鬼族的孩子，不敢進來。）'), 老('……進來吧。飯就是要給人吃的。')], () => { S.cam(); S.walk(kid, 1010, 700, () => nx(), 1.8); })); }); });
        function dinner() { const tr = [1212, 598], P = S.pet(MR, tr[0], tr[1], 1, { act: 'paint', face: -1 }); S.prop(OBJ('banquet_guest_table'), c[0] - 4, c[1] + 66, { wk: 1.0 }); const at = (n, x, y, f) => S.act(n, q => { q.x = x; q.y = y; q.face = f; q.st = 'idle'; }); at(ow, c[0] + 96, c[1] - 20, -1); at(E[0], c[0] - 120, c[1] + 30, 1); at(E[1], c[0] - 92, c[1] + 84, 1); at(E[2], c[0] + 118, c[1] + 60, -1); at(kid, c[0] + 74, c[1] + 96, -1); pose(S, kid, 'eat'); S.cam(1070, 650);
          S.later(80, () => S.say([nar('（大家圍在一起吃飯。武藏一個人坐在遠遠的樹下，拿著筆。）')], () => { free(S, kid); S.walk(kid, tr[0] - 96, tr[1] + 16, () => { S.face(kid, 1); S.cam(tr[0] - 60, tr[1] - 50); S.say([鬼('叔叔，你不過來吃嗎？'), 武('我在畫你們。'), 鬼('畫完再來，就沒有囉。'), act(() => { P.spdK = 1e-6; P.ph = 0; }), nar('（武藏的筆停住了。）')], () => black(S, () => { S.drop(P); S.prop(OBJ('musashi_scroll'), tr[0], tr[1] + 4, { wk: 1.05 }); at(kid, c[0] + 74, c[1] + 96, -1); pose(S, kid, 'eat'); const m = S.pet(MR, c[0] + 150, c[1] + 104, 1, { act: 'idle', face: -1 }); void m; S.act(E[2], q => { q.x = c[0] + 40; q.y = c[1] - 40; }); }, () => S.say([nar('（過了一會兒，樹下只剩下一張紙。）')], () => { S.cam(); S.hush(true);
            S.pt('pic', tr[0], tr[1] + 34, '一張紙', () => { S.rm('pic'); S.cam(tr[0], tr[1] - 40); S.say([nar('（紙上，四個人圍著一盤飯糰，笑得很大聲。背對著的那一個，頭上有兩隻小小的角。）'), 蒼('畫得很好。……可是，你沒有畫你自己。')], () => { S.cam(c[0] + 100, c[1] + 20); S.later(50, () => S.say([武('（坐在鬼族的孩子旁邊，嘴裡塞滿飯糰）……我在吃。'), ifp('ibaraki', '他把那孩子的角，畫得很仔細。'), ifp('shiro', '畫到一半跑去吃飯。我喜歡。'), ifp('kuzuha', '這張他沒有撕掉耶。'), ifp('yorimitsu', '人跟鬼，同一鍋飯。……以前我不信。')], () => S.later(50, () => { S.cam(); S.end(); }))); }); }, { obj: null }); }))); }, 1.7); })); } })]);
  T.musashi.pre = () => fin9('kojiro');

  /* ======================= 上泉信綱〈免許皆傳那天〉 ======================= */
  story('nobutsuna', '免許皆傳那天', '免許皆傳那天，上泉信綱來了。外面卻有人在喊救命。', [], [
      scn('W_R07_02', '去河港糧倉，救出那個孩子', S => { pre('n_dj_shinpachi', 'n_t_human_guard'); const D = [474, 506], FP = 'res_farmer_jp', h = fol(S, 'nobutsuna'), sh = S.who('n_dj_shinpachi', '新八', near(H.x - (H.face || 1) * 110, H.y + 26, 120)[0], H.y + 26, { face: H.face }); S.follow(sh, false); S.here('裡面的男人', '男人', '巡檢'); sky(S);
        const CR = [['n_t_human_townswoman', 566, 566, '孩子的娘'], ['n_t_human_carrier', 600, 612, ''], ['n_p_heihachi', 632, 560, ''], ['n_t_human_elder', 668, 604, '']].map(([u, x, y, n]) => S.who(u, n, x, y, { face: -1 })); let sw9 = null;
        come(S, D[0] + 60, 580, 3.4, () => { S.cam(D[0] + 60, 540); S.walk(sh, 640, 660, () => S.face(sh, -1), 2.2); to(S, h, 610, 650, () => S.face(h, -1)); S.say([nar('（糧倉門口圍滿了人。裡面傳出孩子的哭聲。）'), say('裡面的男人', '不要過來！誰帶刀進來，我就動手！', FP)], () => ask1()); });
        const ask1 = () => S.ask([nar('（要怎麼進去？）')], [['踢開門衝進去', [], 1], ['帶著刀，慢慢走進去', [], 2], ['把刀交給上泉信綱', [], 3]], v => { if (v === 1) { SC.shake = 4; return S.say([nar('（門才動了一下，孩子哭得更大聲。）'), 信('（搖頭）你比他快。可是孩子離他比較近。')], ask1); } if (v === 2) return S.say([say('裡面的男人', '刀！我看到刀了！退後！', FP), 信('回來。再想一次。')], ask1);
            sw9 = carry(S, h, OBJ('long_sword'), 0.18, 0.2, 0.18); S.later(14, () => S.say([信('（接過刀）……嗯。那你要帶什麼進去？')], () => S.walk(sh, 560, 610, () => S.say([新('（跑過來）蒼真哥！飯糰！早上剩的！')], () => S.say([nar('（蒼真空著手，拿著兩個飯糰，走進糧倉。）')], inside)), 3))); });
        function inside() { let man = null, kid = null, on1 = null; const I = [];
          S.onEnd(() => { QS.dim = 0; }); black(S, () => { SKY.vig = 0.85; QS.dim = 1; for (const n of CR.concat([h, sh])) S.act(n, q => { q._x9 = q.x; q.x = -3000; }); if (sw9) sw9.off = 1, sw9.x = -3000; I.push(S.prop(OBJ('carrier_rice'), 1180, 540, { wk: 1.15 }), S.prop(OBJ('carrier_rice'), 1560, 548, { wk: 1.2 }), S.prop(OBJ('carrier_rice'), 1130, 610, { wk: 1.2 }), S.prop(OBJ('straw_heap'), 1590, 620, { wk: 1.0 })); man = S.who('n_p_gohei', '男人', 1452, 552, { pid: FP, face: -1 }); kid = S.who('n_yuzukichi', '孩子', 1426, 564, { face: -1 }); on1 = S.prop(OBJ('relic_blade'), 1432, 558, { wk: 0.12, rot: 1.2, base: 0.5, bob: -46 }); stand(S, 1290, 576, 1); S.cam(1390, 505); }, () => S.say([蒼('我沒帶刀。孩子餓了吧。這個給他。'), say('男人', '……放在地上！退後！', FP), 蒼('這個是你的。你也很久沒吃了。')], () => { const o = [S.prop('a/ic2/gift_onigiri.webp', 1356, 578, { wk: 0.34 }), S.prop('a/ic2/gift_onigiri.webp', 1388, 586, { wk: 0.34 })];
            S.later(30, () => { on1.x += 36; on1.bob = -26; S.act(kid, n => { n.x -= 26; }); S.say([nar('（男人看著飯糰。他慢慢伸出手。刀，離開了孩子的脖子。）')], () => S.ask([nar('（他的手在抖。）')], [['抓住他的手', [], 1], ['等他吃完', [], 2]], v => { pick9('nobutsuna', v); if (v === 1) { stand(S, 1402, 576, 1); drop9(S, on1, 1482, 572, 1.5); SC.shake = 2; } S.later(20, () => { if (v === 2) { o[1].gone = 1; S.drop(o[1]); drop9(S, on1, 1362, 562, 1.5); }
              S.say(v === 1 ? [nar('（刀掉在地上。男人沒有反抗，一直看著那個飯糰。）'), 蒼('……吃吧。')] : [nar('（男人吃了一口，就停住了。他把刀放在地上，推了過來。）')], () => S.say([say('男人', '……我的田被水沖掉了。我去問要找誰，每個人都叫我明天再來。', FP), say('男人', '我去了二十幾天。……我只是想要有人聽我講完。', FP)], () => { let pt = null; black(S, () => { SKY.vig = 0; QS.dim = 0; I.concat(o, [on1]).forEach(S.drop); for (const n of CR.concat([h, sh])) S.act(n, q => { q.x = q._x9 || q.x; }); if (sw9) sw9.off = 0; stand(S, 500, 590, 1); S.act(man, n => { n.x = 560; n.y = 566; n.face = 1; }); S.act(kid, n => { n.x = 520; n.y = 580; }); pt = S.who('n_t_human_guard', '巡檢', 606, 566, { face: -1 }); S.cam(580, 540); }, () => { S.say([say('巡檢', '走吧。你做的事，要算清楚。……田的事，路上講給我聽。')], () => { S.walk(man, 1180, 640, null, 1.3); S.walk(pt, 1130, 646, null, 1.3); S.walk(kid, CR[0].n ? CR[0].n.x - 26 : 546, CR[0].n ? CR[0].n.y + 6 : 572, () => S.say([nar('（孩子抱著飯糰，跑回娘的身邊。）')], () => { S.cam(); S.later(70, () => S.end()); }), 3); }); }); })); }); })); }); })); } }),
      scn(DM, '回玄武館', S => { const RS = { '嶽山玄齋': [930, 470, 1], '堅田': [330, 640, 1], '鬼塚': [330, 740, 1], '千鶴': [1330, 640, -1], '新八': [640, 530, 1] }, keep = []; const find = nm => G.NPC.find(n => n && n.name && (n.name === nm || n.name.includes(nm)) && n.x > -900); sky(S, { night: 0.45, bk: 1 }); S.hush(true); S.here('玄齋', '堅田', '鬼塚', '千鶴', '新八');
        for (const k in RS) { const n = find(k); if (n) { keep.push([n, n.x, n.y, n.face, n.lock, n.hold]); n.x = RS[k][0]; n.y = RS[k][1]; n.face = RS[k][2]; n.hold = true; } } S.onEnd(() => { for (const [n, x, y, f, l, h] of keep) { n.x = x; n.y = y; n.face = f; n.lock = l; n.hold = h; } });
        const p0 = near(800, 520, 90); H.x = p0[0]; H.y = p0[1]; H.face = 1; const no = S.who(UN.nobutsuna, KN.nobutsuna, 868, 486, { face: -1 }); S.later(20, () => { skyTo({ bk: 0 }); S.cam(860, 450); S.later(40, () => S.say([信('三十年前，我也遇過一樣的事。我把刀放下，帶了兩個飯糰進去。'), 蒼('……師範也知道這件事？'), 玄('先生問過我，換成我會怎麼做。我說，踢開門，比他快就好。'), 信('（笑）他那時候，頭髮還是黑的。'), 信('這個，給你。')], () => { const b = S.prop(SHI, 834, 512, { wk: 0.7 }); elx('holy_glint', 834, 488, 40); S.say([nar('（是那把包著皮的袋竹刀。握把的地方，已經磨得發亮。）'), 信('用這個打人，不會死。所以你可以放心地教人。'), 蒼('……謝謝您。')], () => { S.drop(b); ks('nobutsuna').gift = 1; dirty(); black(S, () => dine(no), () => talk()); }); })); });
        const EX = {}; function dine(no2) { SKY.night = 0.18; const seat = { hayashizaki: [596, 572, 1], ittosai: [716, 572, 1], bokuden: [596, 668, 1], togo: [716, 668, 1], sekishusai: [956, 572, -1], kojiro: [1076, 572, -1], nobutsuna: [956, 668, -1] };   /* 矮桌擋住腳＝坐著；拿行禮的第一格（刀收在腰上） */
          for (const k in seat) { const q = seat[k]; EX[k] = k === 'nobutsuna' ? no2 : S.who(UN[k], KN[k], q[0], q[1], { face: q[2] }); S.act(EX[k], n => { n.x = q[0]; n.y = q[1]; n.face = q[2]; }); freeze(S, EX[k], 'bow', 0); S.prop(OBJ('banquet_guest_table'), q[0] + q[2] * 16, q[1] + 6, { wk: 1.0 }); } S.prop(OBJ('banquet_guest_table'), 1060, 674, { wk: 1.0 });
          { const mid = fin9('musashi'); S.pet(MR, mid ? 836 : 1190, mid ? 612 : 700, 1, { act: 'idle', face: mid ? 1 : -1 }); S.here('宮本武藏'); }
          if (fin9('ittosai')) { EX.tz = S.who(UT, '神子上典膳', 790, 548, { face: -1 }); EX.zk = S.who(UZ, '小野善鬼', 836, 846, { face: 1 }); } const PL9 = { '嶽山玄齋': [1076, 668, -1], '堅田': [500, 540, 1], '鬼塚': [656, 516, 1], '千鶴': [1016, 516, -1], '新八': [866, 540, 1] }; for (const k in PL9) { const n = find(k); if (n) { n.x = PL9[k][0]; n.y = PL9[k][1]; n.face = PL9[k][2]; } } stand(S, 836, 706); S.cam(836, 620); }
        function talk() { const F9 = k => fin9(k), A9 = [F9('hayashizaki') ? 甚('阿直也想來。我叫他先把刀收好。') : 甚('恭喜。'), F9('bokuden') ? 卜('我坐那個浪人的船來的。這次他沒有停。') : 卜('玄齋，茶還是太苦。'), 刀('喂！酒呢？')], L = [].concat(F9('togo') ? [新('東郷先生，你不是只吃一碗嗎？'), 重('……今天例外。')] : [nar('（東郷重位已經在吃第二碗。）')], F9('sekishusai') ? [石('這是那個村子的米。村長叫我帶來的。')] : [石('信綱先生，好久不見。')], [次('武藏，那是我的。')], F9('kojiro') ? [武('……上面沒寫名字。')] : [], [nar(F9('musashi') ? '（宮本武藏坐在大家中間。）' : '（宮本武藏坐在最角落。）'), 新('蒼真哥！飯不夠了！'), 堅('……我去煮。'), 塚('堅田師兄會煮飯？！'), 千('（小聲）不要吃。'), 玄('這間道場，三十年沒有這麼吵了。'), 信('吵一點好。')]), last = () => S.say(L, () => { S.cam(); black(S, () => { S.clear(); S.end(); }, () => {}); }); S.say(A9, () => { if (!F9('ittosai')) return last(); S.say([典('師父，這裡是道場。')], () => { S.cam(836, 800); S.later(40, () => S.say([善('（站在門口）……我只是路過。')], () => { S.cam(836, 620); S.later(40, last); })); }); }); } })], { auto: 1 });
  const SHI = OBJ('fukuro_shinai');   /* 刀架連袋竹刀一整件，寬 0.7 人高 */
  /* 免許皆傳以後，下一次走進本館 */
  function menkyo() { if (!st().on || st().r < 6 || fin9('nobutsuna') || on9('nobutsuna') || !won('nobutsuna') || G.DLG.active()) return false; QS.scene({ q: { id: 'kg_menkyo', title: '', steps: [] }, map: DM, quiet: false }, S => { S.here('村民', '玄齋', '新八', '鬼塚'); const n = S.who(UN.nobutsuna, KN.nobutsuna, 900, 640, { face: -1 }); void n; const v = S.who('n_t_human_carrier', '村民', 700, 846, { face: 1 }); S.act(v, q => { q.x = -3000; }); S.cam(836, 690); S.later(50, () => S.say([nar('（玄武館門口擺了一排鞋子，比平常多很多。）'), 新('蒼真哥！你快進來！'), 信('我說過，你免許皆傳那天，我會再來。'), 玄('……先生早上就到了。在門口站了一個時辰，不讓我叫你。')], () => { S.act(v, q => { q.x = 760; q.y = 846; }); S.walk(v, 780, 700, () => S.say([nar('（外面有人跑了進來。）'), say('村民', '拜託！來個人！有個男的抓著孩子，躲在糧倉裡！'), 塚('我去！'), 信('（按住鬼塚的肩膀）……蒼真，你去。我在旁邊看。')], () => { S.cam(); S.end(); Q.start(qid('nobutsuna')); G.UI.toast('接下任務：' + Q.by[qid('nobutsuna')].title); }), 2.6); })); }); return true; }

  /* ======================= 來訪：三個選項 ======================= */
  const EAT = { hayashizaki: [甚('（把刀放在右手邊）放右邊，就是今天不打的意思。')], bokuden: [卜('吃太快的人，出手也快。……你看鬼塚。'), 塚('（嘴裡塞滿）嗯？')], ittosai: [刀('酒呢？'), 千('道場沒有酒。'), 刀('……我要走了。（沒有走）')], togo: [重('……一碗就好。沒有第二碗。'), 新('跟他的劍一樣耶。')], sekishusai: [石('新八，慢慢吃。沒有人會搶你的刀，也沒有人會搶你的飯。')], kojiro: [nar('（佐佐木小次郎夾走最遠的那塊魚。）'), 新('你的筷子也太長了吧！'), 次('是你們的太短。')], musashi: [新('武藏先生，你可以坐過來一點。'), 武('……（移動了一點點）')], nobutsuna: [信('玄齋以前，一餐吃五碗。'), 玄('……先生，弟子們在聽。')] };
  const NEWS = { hayashizaki: [甚('阿直今天收了三百次刀。手上都是水泡，一次都沒喊痛。')], bokuden: [卜('昨天我坐那個浪人的船。他在沙洲旁邊停了好久。……我差點就自己跳下去了。')], ittosai: [刀('善鬼上個月回來吃飯了。碗洗得比典膳還乾淨。')], togo: [新('東郷先生，你不是回薩摩了嗎？'), 重('……木刀忘了拿。')], sekishusai: [石('坡下那戶人家，今年自己來借鋤頭了。')], kojiro: [次('下次約在秋天。他說，他會先去佔位子。')], musashi: [新('武藏先生，你吃第五個飯糰了！'), 武('……嗯。')], nobutsuna: [信('昨天跟玄齋下棋。'), 玄('……我贏了。'), 信('嗯。我讓你的。')] };
  const DI = ['普通', '困難', '修羅', '無間'];
  const duel9 = id => G.DLG.start([W(KN[id])(KD.RE[id]), { choice: DI.map((n, i) => ({ label: n, then: [act(() => G.STORY.later(20, () => { if (SC.id !== DM) return; H.x = 700; H.y = 680; H.face = 1; KD.ev.clear && KD.ev.clear(); KD.start(id, { di: i + 1, open: KD.RE[id], onWin: () => { DJ.win(id, i + 1); G.STORY.later(40, () => G.DLG.start([玄('不錯。')])); } }); }))] })).concat([{ label: '算了', then: [] }]) }]);
  const begin = (id, n) => { const t = T[id]; G.DLG.start(t.lines.concat([{ choice: [{ label: '一起去', then: [act(() => { Q.start(qid(id)); G.UI.toast('接下任務：' + Q.by[qid(id)].title); try { Q.build(); } catch (x) {} if (n) G.STORY.later(20, () => G.AMB.remove(n)); })] }, { label: '晚點再說', then: [] }] }])); };
  /* 一起吃飯：兩個人中間擺一張矮桌 */
  const eat9 = (id, n) => QS.scene({ q: { id: 'dj_eat', title: '', steps: [] }, map: DM, quiet: false }, S => { S.here(KN[id], '玄齋', '堅田', '鬼塚', '千鶴', '新八'); const x = (H.x + n.x) / 2, y = Math.max(H.y, n.y) + 8; if (Math.abs(H.x - n.x) < 96) H.x = near(n.x + (H.x < n.x ? -1 : 1) * 96, H.y, 80)[0]; H.face = H.x < n.x ? 1 : -1; n.face = -H.face;
    S.prop(OBJ('banquet_guest_table'), x, y, { wk: 0.95 }); S.later(26, () => S.say(EAT[id], () => { if (id === 'musashi') n.x += n.face * 12; S.later(50, () => S.end()); })); });
  function menu(id, n) { n.face = H.x < n.x ? -1 : 1; if (n.un && n.un.act && n.un.act.talk) { n.act = 'talk'; n.ms = 0; n.st = 'act'; } const can = T[id] && !T[id].auto && won(id) && !fin9(id) && !on9(id) && (!T[id].pre || T[id].pre());
    G.DLG.start([nar('（' + KN[id] + '看了過來。）'), { choice: [{ label: '最近怎麼樣', then: can ? [act(() => G.STORY.later(1, () => begin(id, n)))] : fin9(id) ? NEWS[id] : KD.ev.VISIT[id] }, { label: '一起吃飯', then: [act(() => G.STORY.later(1, () => eat9(id, n)))] }, { label: '過兩招', then: [act(() => G.STORY.later(1, () => duel9(id)))] }, { label: '沒事', then: [] }] }]); }

  /* 還沒打過的人先來一次（不報名字） */
  const strg = () => { const o = st(); return o.strg = o.strg || {}; };
  /* 道場的人先站到戲要的位置，演完放回去 */
  const seats = (S, RS) => { const keep = []; for (const k in RS) { const n = G.NPC.find(q => q && q.name && (q.name === k || q.name.includes(k)) && q.x > -900); if (!n) continue; keep.push([n, n.x, n.y, n.face, n.lock, n.hold]); [n.x, n.y, n.face] = RS[k]; n.hold = true; if (n.st !== 'act') { n.st = 'idle'; n.act = 'idle'; } } S.onEnd(() => { for (const [n, x, y, f, l, h] of keep) { n.x = x; n.y = y; n.face = f; n.lock = l; n.hold = h; } }); };
  function stranger() { const s = strg(), o = st(); if (!o.on || o.r < 0) return false; const k = !s.bokuden && !won('bokuden') && !ks('bokuden').ru ? 'bokuden' : !s.musashi && !won('musashi') && !ks('musashi').ru && o.r >= 1 && (G.SAVE.data.flags.ch5 || G.SAVE.data.flags.ch6) ? 'musashi' : null; if (!k) return false;
    QS.scene({ q: { id: 'dj_strg', title: '', steps: [] }, map: DM, quiet: false }, S => { S.here('鬼塚', '堅田', '新八', '千鶴', '老人', '浪人'); s[k] = 1; dirty();
      if (k === 'bokuden') { S.prop(OBJ('go_board'), 650, 598, { wk: 0.72 }); seats(S, { '鬼塚': [586, 600, 1], '堅田': [714, 600, -1] }); const p = [650, 552], n = S.who(UN.bokuden, '老人', p[0], p[1], { pid: 'kg_bokuden', face: 1 }), 老 = W('老人', 'kg_bokuden'); const f = S.every(() => { if (!S.near(p[0], p[1], 3.4)) return; S.off(f); S.cam(660, 590); S.say([nar('（一個光頭的老人站在棋盤旁邊，看鬼塚跟堅田下棋。）'), 塚('老爺爺，你覺得我下哪裡好？'), 老('嗯……你下哪裡都會輸。'), 塚('欸——！'), 老('不過，有一個地方可以輸得慢一點。')], () => { S.cam(); S.later(60, () => S.walk(n, 836, 838, () => { S.gone(n); S.later(200, () => S.end()); }, 1.2)); }); }); }
      else { seats(S, { '新八': [756, 742, 1], '千鶴': [930, 738, -1] }); const n = S.who(UN.musashi, '浪人', 836, 790, { pid: 'kg_musashi', face: 1 }), 客 = W('浪人', 'kg_musashi'); const f = S.every(() => { if (!S.near(836, 780, 3.4)) return; S.off(f); S.cam(836, 722); S.say([nar('（一個頭髮亂糟糟的浪人，站在門口。）'), 客('……水。可以給我嗎？'), 新('可以啊！要不要順便吃飯？'), 客('（退了一步）不用。水就好。')], () => { S.prop('a/ic2/ic_tea_mugicha.webp', 872, 796, { wk: 0.3 }); S.later(70, () => S.say([nar('（他喝完水，把杯子放好，走了。）')], () => { S.walk(n, 836, 842, () => S.gone(n), 1.3); S.later(50, () => S.say([新('……杯子底下有一枚錢。水不用錢啦——！'), 千('……那個人走路，一點聲音都沒有。')], () => { S.cam(); S.later(100, () => S.end()); })); })); }); }); } });
    return true; }

  /* ======================= 之後：地圖上看得到的 ======================= */
  const DECO = QS.DECO; DECO.push({ map: 'W_R02_06', when: () => fin9('hayashizaki'), props: [[OBJ('sword_grave'), 1126, 474, { wk: 0.95 }]], who: [[NAO, '阿直', 1064, 490, ['叔叔種的花活了。我澆的水比較多。'], { face: 1 }]] },
    { map: 'W_R02_02', when: () => fin9('bokuden') && !on9('kojiro'), who: [['n_gd_ferryman', '浪人頭', 470, 528, ['要過河嗎？放心，我不會把你丟在沙洲上。'], { pid: 'res_ronin_boss_jp', face: 1 }]] },
    { map: 'W_R05_01', when: () => fin9('togo'), who: [['n_t_human_carrier', '炭里的人', 1010, 640, ['聽到那一聲，就知道該起床了。'], { face: -1 }]] },
    { map: 'W_R08_04', when: () => fin9('musashi'), props: [[OBJ('musashi_scroll'), 1212, 602, { wk: 1.05 }]] }, { map: DM, when: () => !!ks('nobutsuna').gift, props: [[SHI, 1000, 262, { wk: 0.86, bob: -36 }]] });
  Q.more && Q.more.push(() => { const o = []; if (SC.id === 'W_R08_04' && fin9('musashi')) o.push(['kgpic', 1212, 636, '武藏的畫', '（角落有一行小字：「飯很好吃。」）']); if (SC.id === DM && ks('nobutsuna').gift && !on9('nobutsuna')) o.push(['kgshi', 1000, 318, '袋竹刀', '（是那把包著皮的袋竹刀。握把的地方，已經磨得發亮。）']);
    return o.map(([id, x, y, label, t]) => ({ id, _rs: 1, x, y, label, kind: 'look', objk: null, run: () => { if (!G.DLG.active()) G.DLG.start([nar(t)]); } })); });
  /* 弟子聽過就改口一次（334 DJ.after 先問這裡） */
  KD.after1 = k => { const s = strg(); if (k === 'onizuka' && fin9('togo') && !s.oz) { s.oz = 1; dirty(); return [塚('喝啊啊——咳！……蒼真，我今天撐到第二聲了！')]; } return null; };
  KD.AF = { T, pend, menu, begin, menkyo, stranger, strg, fin9, qid };
})();
