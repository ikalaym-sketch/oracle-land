/* ==========================================================================
 * 檔案    : js/340_dojo_events.js
 * 版本    : r3.842.0  (2026-12-25)　調查物件換成對的圖和大小；劍豪聽到傳聞後一定遇得到、會來道場；汐音的歌自己唱完；公告板委託名稱和地點一致；河岸町交任務的人站對位置；白羽交給颯；守護之龍列進任務頁
 * 舊版    : r3.748.0  (2026-12-14)　赤糸威大鎧反彈改紅光回擊、測試頁重整 8 頁、素材總表＋14 張素材圖、任務頁頁籤合併
 * 舊版    : r3.744.0  (2026-12-14)　劍豪與道場戰鬥照頭目契約：劍豪決鬥約 270 秒、合戰劍豪約 90 秒、切磋／升段逐段變難、踢館者、踉蹌門檻改時間制
 * 舊版    : r3.743.0  (2026-12-14)　道場／劍豪：人物身高以主角為基準統一、對話去章節字眼、敵方劍豪登錄圖鑑、劍豪圖鑑補故事與原型、任務頁列出道場任務／稽古掛札／劍豪傳聞、玄武館加入據點
 * 舊版    : r3.732.0  (2026-12-13)　同行者身高基準改用 refH
 * 舊版    : r3.708.0  (2026-12-12)　新增：道場第五批（二）——道場事件（踢館、劍豪來訪、鐵藏夜襲）、奪回兩岸城南方據點支援、城門迎接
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
  const busy = () => G.DLG.active() || KD.on || KK.on || (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done);
  const MAIN8 = ['hayashizaki', 'bokuden', 'ittosai', 'togo', 'sekishusai', 'kojiro', 'musashi', 'nobutsuna'];
  const won = id => !!(KD.ks && KD.ks(id).won);
  const KK = { on: null };

  /* ======================= 一、踢館 ======================= */
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const kick = () => { const o = st(); if (!o.kick || o.kick.day !== today()) o.kick = { day: today(), n: 0, max: 3 + Math.floor(Math.random() * 3), last: (o.kick && o.kick.last) || 0 }; return o.kick; };
  const WHO = [{ n: '浪人流派頭', open: '我們是天流的！聽說玄武館很有名，來請教一下！', type: 'nobushi' }, { n: '吉岡門人', open: '吉岡一門，前來討教！', type: 'bushi' }];
  function kickStart() { const o = st(), k = kick(); if (o.r < 3 || k.n >= k.max || Date.now() - k.last < 180000 || busy()) return false; if (Math.random() > 0.6) return false;
    k.n++; k.last = Date.now(); G.SAVE.markDirty(); const zen = won('ittosai') && Math.random() < 0.3, w = zen ? null : pick(WHO);
    const L = [nar('（門口傳來大聲的叫喊。）'), zen ? say('小野善鬼', '一刀流在這裡！有誰敢來？') : say(w.n, w.open), say('鬼塚', '我先上！'), nar('（鬼塚衝了出去。幾招之後，被打倒在地上。）'), say('鬼塚', '……可惡，好強……師兄，拜託你了。')];
    G.STORY.later(60, () => G.DLG.start(L, () => { H.x = 700; H.y = 680; H.face = 1;
      if (zen) KD.start('zenki', { di: 2, open: '瓶割刀在我手上！我才是一刀流！', onWin: () => { KD.won && KD.won('zenki'); DJ.win('zenki', 2); winLines('小野善鬼'); }, onLose: loseLines });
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
  let visitor = null;
  /* r3.842.0：打贏之後，下一次進道場一定來；之後每三次來一位，不會連續同一位（原本 35%，常常一直沒看到） */
  function visit() { if (SC.id !== DM || busy()) return; const L = MAIN8.filter(won); if (!L.length) return; const o = st(), V = o.vis = o.vis || { seen: {}, n: 0, last: '' }, fresh = L.filter(k => !V.seen[k]);
    if (!fresh.length && ++V.n < 3) { G.SAVE.markDirty(); return; } const R = fresh.length ? fresh : L.length > 1 ? L.filter(k => k !== V.last) : L, id = pick(R), at = [980, 560]; V.n = 0; V.last = id; V.seen[id] = 1; G.SAVE.markDirty();
    G.AMB.add(KD.NPCK[id], at[0], at[1], { name: KD.NAME[id], hold: 1, onTalk: () => {} }).then(n => { if (!n) return; if (SC.id !== DM) { G.AMB.remove(n); return; } n.face = -1; n.onTalk = () => G.DLG.start(VISIT[id]); visitor = n; }).catch(() => {}); }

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
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en0(id); visitor = null; AL.length = 0;
    if (id === DM) G.STORY.later(140, () => { if (yashu()) return; if (kickStart()) return; visit(); }); if (id === 'hub_city') gate(); };

  /* ---------- 測試頁 ---------- */
  (function hkT() { const I = G.ID; if (!I || !I.page || !I.page._ek) return setTimeout(hkT, 500); if (I.page._dev) return; const p0 = I.page; I.page = function (k, u, btn) { const r = p0.apply(this, arguments); if (k !== 'dojo') return r;
    try { u.grid([['踢館：馬上來一次', () => { const o = st(); o.r = Math.max(3, o.r); o.on = 1; const kk = kick(); kk.n = 0; kk.last = 0; G.MENU.close(); if (SC.id === DM) { const r0 = Math.random; Math.random = () => 0; try { kickStart(); } finally { Math.random = r0; } } else G.HUB.travel(0, '', [], DM); }],
      ['鐵藏夜襲：重置', () => { st().yashu = 0; G.SAVE.markDirty(); G.UI.toast('下次進本館（M3 完成後）會觸發'); }], ['奪回支援：重置對話', () => { F().dj_hw7 = 0; F().dj_gate = 0; G.SAVE.markDirty(); }]], u.cols, ([n, f], bx, by, bw) => btn(bx, by, bw, u.RH, n, f)); } catch (x) {}
    return r; }; I.page._dev = 1; I.page._ek = 1; I.page._kgg = 1; I.page._kg = 1; I.page._dj4 = 1; I.page._dj3 = 1; I.page._dj2 = 1; I.page._dj = 1; })();
  KD.ev = { kickStart, yashu, visit, hw7, KK };
})();
