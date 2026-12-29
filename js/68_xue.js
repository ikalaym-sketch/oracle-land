/* ==========================================================================
 * 神諭之地 重製版 — 68_xue.js
 * Version : r3.864.0  (2026-12-29)　分層地圖的房子釘在著地線（不再漂移）、只有主角被擋住才透明；荒廢的拜殿不再站人；小雪不掛名牌；掉落物名牌不再上下跳；刪掉沒用到的舊圖
 * 舊版    : r3.860.0  (2026-12-29)　第 1 章新鏡頭（遠近自然縮放，走路、劇情、頭目戰同一套）；78 張地圖改好懂的名字，台詞、任務、天下爭霸據點一起改；章末由小雪帶你一起回神社、直接接後山封印檢查；披肩、古錢當場說
 * 舊版    : r3.858.0  (2026-12-28)　第 11 章照新順序（分藥、送亡魂、小雪失蹤、後山遺物、下黃泉）；漲潮重做、避潮台用得到；奪回兩岸城改 8 波；潮汐祭重做；同一張圖一次只打一件；說話與打鬥的人原地交接、同一人不再站兩個；普攻漏傷害補回；轉生後外傳不再直接開
 * 舊版    : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.561.0  (2026-12-08)　第一章小雪不跟隨（第二章開始才跟）；補上竹林舊社撿到燒焦紙的那一段
 * 舊版    : r3.472.0  (2026-12-01)　挑戰內容難度對齊：副本／合戰＝主角等級×難度倍率（1/1.2/1.5/2）、減傷照挑戰難度（不疊全域）；丘陵合戰＝主角有效等級×1.5（修羅級）；小雪轉身／跑步圖補回大小；薙刀／長槍／和弓／火槍跑步錨點對齊（不再前後跳）
 * 變更    : r3.30.0 新增。小雪跟隨隊伍。
 *           ・第 1 章後日談完成後：章節地圖、任務地圖、兩岸城、副本都跟在隊伍最後面（沒有走路圖，用待機圖上下踏步）。不擋路、不被攻擊、不參戰。
 *           ・附近有敵人（或頭目戰）→ 退到主角身後離戰場遠的地方站著，頭上顯示小盾牌；打完再跟上。
 *           ・神社：不跟隨，站回固定位置（往上移，避開鳥居路線）；神社的劇情委託標記黏在小雪身上，找她說話就觸發。
 *           ・不跟隨的情況：第 1 章、結局是暴雨／無名之後、地圖上已有劇情安排的小雪（任務 NPC）。
 *           ・只在記憶體，不寫存檔；換地圖重建。
 * 依賴    : 06_story_ch1（神社小雪 npc:'xue'）、53_quest（Q.marks）、67_cast（G.CAST.same）、52_hub（HUB.cur）。
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC, H = G.H, Q = G.QST, F = () => G.SAVE.data.flags; if (!Q || !G.HUB) return;
  const STAND = [880, 470];   // 神社：小雪新站位（原 880,560，往上移）
  const X = G.XUE = { o: null, trail: [] };
  const same = (a, b) => G.CAST ? G.CAST.same(a, b) : a === b;
  const want = () => { const id = SC.id, d = SC.def; if (!id || id === 'hub_shrine' || !d || G.mode !== 'play') return false; if (G.WARLITE && G.WARLITE()) return false; if (G.INTRO && G.INTRO.active()) return false;   /* r3.464.0：第一章開頭（城裡、神社過夜）小雪在神社，不跟 */ if (G.KASSEN && G.KASSEN.MAP[id]) return false;   // r3.60.0：合戰不跟
    if (X.away && X.away()) return false; if (!(G.HUB.open && G.HUB.open(2))) return false;   /* r3.561：第二章開始才跟（原本的「第一章後日談完成後才跟」被併進上一行的註解裡，失效了，第一章一開始就跟） */
    const e = F().ending; if (e === 'storm' || e === 'nameless') return false;
    if (G.NPC.some(n => n !== X.o && n.name === '小雪' && n.x > -999)) return false;   // 劇情已經安排了小雪
    return true; };
  function make() { if (!X.entry) X.entry = (SC.snap && SC.snap(H.x, H.y, 'walk', 120)) || [H.x, H.y]; const o = X.o = { npc: 'xue', name: '小雪', pid: 'xue', x: H.x - 60 * H.face, y: H.y + 6, face: H.face, walking: false, xf: 1, keep: 1 }; const p = SC.snap ? SC.snap(o.x, o.y, 'walk', 200) : null; if (p) { o.x = p[0]; o.y = p[1]; } G.NPC.push(o); X.trail = []; }
  function kill() { if (X.o) G.NPC = G.NPC.filter(n => n !== X.o); X.o = null; }
  const foeNear = () => (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) || G.E.some(e => e.st !== 'dead' && e.hp > 0 && e.delay <= 0 && Math.hypot(e.x - H.x, (e.y - H.y) * 1.5) < 520);
  function target() { const o = X.o;
    if (foeNear() || o.hid) { if (!o.safe && !o.hid && !F().xueHideHint) { F().xueHideHint = 1; G.SAVE.markDirty(); G.UI.toast('戰鬥時小雪會先躲起來，打完就回到你身邊'); }   /* r3.211.0：只在第一次提示一次（取代每次戰鬥頭上的盾牌） */ o.safe = 1; return X.entry || [o.x, o.y]; }   /* r3.127.4：戰鬥中跑回入口（進圖位置）躲起來等，不跟著主角跑 */
    o.safe = 0; let t = null; for (let i = X.trail.length - 1; i >= 0; i--) if (Math.hypot(X.trail[i][0] - H.x, X.trail[i][1] - H.y) > 95) { t = X.trail[i]; break; }
    if (!t) { const x = H.x - (H.face || 1) * 90; t = (SC.snap && SC.snap(x, H.y + 10, 'walk', 120)) || [x, H.y]; } return [t[0], t[1] + 4]; }   // 隊伍最後：沿主角走過的路，約 95px 後
  function step() { if (X.o && SC.id !== 'hub_shrine') X.was = G.t; if (!want()) { kill(); return; } if (!X.o || !G.NPC.includes(X.o)) make(); const o = X.o;
    const last = X.trail[X.trail.length - 1]; if (!last || Math.hypot(last[0] - H.x, last[1] - H.y) > 3) { X.trail.push([H.x, H.y]); if (X.trail.length > 90) X.trail.shift(); }
    if (G.DLG.active() || SC.trans) { o.walking = false; return; }
    const [tx, ty] = target(), dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy);
    if (o.hid) { o.walking = false; if (foeNear()) { o.calm = 0; return; } if (++o.calm < 90) return;   // 打完 1.5 秒：回到主角身後出現
      const bx = H.x - (H.face || 1) * 90, p = (SC.snap && SC.snap(bx, H.y + 10, 'walk', 160)) || [bx, H.y]; o.x = p[0]; o.y = p[1]; o.hid = 0; o.calm = 0; o.safe = 0; return; }
    if (o.safe && d < 14) { o.hid = 1; o.calm = 0; o.walking = false; return; }   // 到入口：隱身
    if (o.safe && d > 700) { o.hid = 1; o.calm = 0; return; }   // 入口太遠（傳送進來）：直接隱身
    if (d > 700) { o.x = tx; o.y = ty; o.walking = false; return; }   // 跟丟（傳送、跳躍）直接到位
    const stop = o.safe ? 8 : 18; if (d < stop) { o.walking = false; return; }
    if (!o.safe && Math.hypot(o.x - H.x, (o.y - H.y) * 1.5) < 64 && d < 120) { o.walking = false; return; }   // r3.30.1：別貼在主角身上
    const sp = Math.min(d - stop + 1, o.safe ? 4.2 : Math.max(2.2, Math.min(5.2, d / 22))); o.walking = true; o.face = Math.sign(dx) || o.face;
    if (!(G.tryMove && G.tryMove(o, dx / d * sp, dy / d * sp))) { o.x += dx / d * sp; o.y += dy / d * sp; } }
  /* 神社：站位上移；劇情委託黏在小雪身上 */
  function shrine() { if (SC.id !== 'hub_shrine') return; const xs = G.NPC.find(n => n.npc === 'xue' && n !== X.o); if (!xs) return; xs.keep = 1; if (X.away && X.away()) { if (xs.x > -900) { xs._aw = xs.x; xs.x = -9999; } return; } if (xs._aw !== undefined) { xs.x = xs._aw; xs._aw = undefined; }   /* 她先去了後山：神社裡也不在 */
    for (const m of Q.marks) if (m.q && same(m.label, '小雪') && m.n !== xs) { m.n = xs; m.x = xs.x; m.y = xs.y; }
    if (G.AMB) for (const n of G.AMB.list) if (!n.an && n.st !== 'walk' && Math.hypot(n.x - xs.x, (n.y - xs.y) * 1.5) < 70) { n.st = 'walk'; n.tx = xs.x + (n.x < xs.x ? -130 : 130); n.ty = n.y + 20; } }   // 路人別擋在小雪身上
  /* r3.31.1：進神社的位置移到鳥居後方空地（原本 800,760／800,870 站在鳥居柱與注連繩下面，主角被擋住） */
  const SH_IN = [800, 575];
  const bt0 = G.ASSET.boot.bind(G.ASSET); G.ASSET.boot = () => bt0().then(r => { const d = G.D.scenes.hub_shrine; if (d) { d.start = SH_IN.slice(); if (d.nodes) d.nodes.torii_arrival = SH_IN.slice(); for (const p of d.portals || []) if (p.id === 'village') p.arrival = SH_IN.slice(); } return r; });
  /* r3.31.2：神社找小雪的「奉納」開場對話（匯入後 10 句）只在第一次完整播放，之後一句帶過直接出選單 */
  const XK = '神社的事交給我。要奉納嗎？', XS = ['要奉納，還是聊聊？', '這次要做什麼？', '材料帶來了嗎？還是先歇一會兒？'];
  const ds0 = G.DLG.start; G.DLG.start = function (list, done) { if (Array.isArray(list) && list[0] && list[0].text === XK && list.some(e => e && e.choice)) {
      if (F().xueShrineSeen) list = [{ who: 'xue', text: XS[Math.floor(Math.random() * XS.length)] }].concat(list.slice(1)); else { F().xueShrineSeen = 1; G.SAVE.markDirty(); } }
    return ds0.call(this, list, done); };
  /* ---------- 章末：小雪走在旁邊，由她開口邀你一起回神社 ----------
   * 對象＝主線步驟標了 home:1（到神社接那段夜談），或章末封印檢查還沒做（直接去後山封印石）。
   * 每章先開口一次；選「再等一下」以後，走到她旁邊按「談」再一起回去（頭上不掛名牌；有敵人時不能談）。自己走回神社也照樣接得上。 */
  const INV = { 2: '河的聲音，總算安靜下來了。……蒼真，我們回神社吧。有個名字，我想回去查。', 3: '……蒼真，我們回家吧。今天，我想早一點回去。', 4: '雷停了。……蒼真，陪我回神社好嗎？我有點累了。', 5: '大家都有火可以烤了，真好。……蒼真，我們也回神社吧。',
    6: '回神社吧，蒼真。今天聽到的……我想在家裡慢慢想。', 7: '封印石那邊，我想回去看看。蒼真，陪我一起去吧。', 8: '……蒼真，我們回神社，好不好？', 9: '蒼真，我們回家吧。有些話……我想在家裡說。', 10: '海安靜了。……可是後山那邊，我有點放不下。蒼真，我們去看看封印石。', 11: '門關上了。……蒼真，我們回家吧。' };
  const homeQ = () => { const qs = G.SAVE.data.qs || {}; for (const q of Q.L) { const s = q.main && qs[q.id], st = s && !s.done && q.steps[s.s]; if (st && st.home) return q; } return null; };
  const homeC = () => { const q = homeQ(); if (q) return q.ch; const p = G.XE && G.XE.pend(); return p && p.c > 1 && p.c < 12 ? p.c : 0; };
  const homeOK = c => !!(c && X.o && G.NPC.includes(X.o) && !X.o.hid && !X.o.safe && G.mode === 'play' && !/^hub_(shrine|mountain)$/.test(SC.id) && !SC.trans && !G.DLG.active() && !G.HUB.card && !(G.STORY && G.STORY.cut) && !(Q.hold && Q.hold.step.map === SC.id) && !foeNear() && !(G.BOSS && G.BOSS.enc && !G.BOSS.enc.done));
  function homeGo() { const q = homeQ(); if (!q) return G.XE.go(); G.HUB.travel(0, '兩個人一起走回神社。天色慢慢暗了下來……', null, 'hub_shrine'); }
  function homeAsk() { const c = homeC(); if (!homeOK(c)) return; X.o.face = Math.sign(H.x - X.o.x) || 1; H.face = -X.o.face;
    G.DLG.start([{ who: '小雪', text: INV[c] || INV[7] }, { choice: [{ label: '走吧', then: [{ do: () => G.STORY.later(6, homeGo) }] }, { label: '再等一下', then: [{ who: '小雪', text: '嗯。要回去的時候，跟我說一聲。' }] }] }]); }
  let calm = 0, hm = null; const drop = () => { calm = 0; if (!hm) return; G.HUB.marks = (G.HUB.marks || []).filter(m => m !== hm); if (G.UI.near === hm) G.UI.near = null; hm = null; };
  function home() { const c = homeC(), M = G.HUB.marks || []; if (!c || !X.o || /^hub_(shrine|mountain)$/.test(SC.id)) return drop();
    if (!homeOK(c)) { if (foeNear() || !X.o || X.o.hid || X.o.safe) drop(); else calm = 0; return; } const k = 'hi_' + c; if (!F()[k]) { if (++calm < 5) return; calm = 0;   /* 事情講完、大約過 1.5 秒再開口；別的劇情在排隊時讓它先演 */
      if (G.TURN && !G.TURN('xhome', { pr: () => 9, alive: () => !F()[k] && !!homeC(), go: () => { F()[k] = 1; G.SAVE.markDirty(); homeAsk(); } })) return; F()[k] = 1; G.SAVE.markDirty(); homeAsk(); return; }
    if (!hm || hm.n !== X.o || !M.includes(hm)) { G.HUB.marks = M.filter(m => m !== hm && m.id !== 'xhome'); hm = { id: 'xhome', n: X.o, x: X.o.x, y: X.o.y, label: '小雪', kind: 'talk', main: true, noTag: 1, run: homeAsk }; G.HUB.marks.push(hm); } hm.x = X.o.x; hm.y = X.o.y; }
  /* 進神社：跟著來的小雪，從你旁邊走到她平常站的地方（原本一進門她就已經站在那裡） */
  let wi = null, wiT = 0; const wiPut = () => { const n = SC.id === 'hub_shrine' && G.NPC.find(k => k.npc === 'xue' && k.x > -900); if (n) { wiT = 0; n.x = H.x + 46; n.y = H.y + 8; n.face = -1; wi = n; } };
  function walkIn() { if (wiT > 0) { wiT--; wiPut(); } if (!wi) return; if (SC.id !== 'hub_shrine' || !G.NPC.includes(wi)) { wi = null; return; } if (G.DLG.active() || (G.STORY && G.STORY.cut) || SC.trans || homeC()) return;   /* 夜談、去後山之前，她就站在你旁邊 */ const dx = STAND[0] - wi.x, dy = STAND[1] - wi.y, d = Math.hypot(dx, dy);
    if (d < 6 || wi.x < -900) { if (wi.x > -900) { wi.x = STAND[0]; wi.y = STAND[1]; wi.face = -1; } wi.walking = false; wi = null; return; } const v = Math.min(d, 2.1); wi.x += dx / d * v; wi.y += dy / d * v; wi.face = Math.sign(dx) || wi.face; wi.walking = true; }
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const came = !!X.o || Math.abs(G.t - (X.was || -9e9)) < 900; X.o = null; X.trail = []; X.entry = null; hm = null; wi = null; calm = 0;
    const sd = G.D.scenes.hub_shrine; if (id === 'hub_shrine' && sd && sd.nodes && F().prologue) sd.nodes.xue_stand = STAND.slice();
    en0(id); wiT = id === 'hub_shrine' && came && !(X.away && X.away()) ? 90 : 0; if (wiT) wiPut(); };
  let tk = 0; const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0(); try { step(); walkIn(); if (++tk % 20 === 0) { shrine(); home(); } } catch (e) { console.warn('xue', e); } };
  /* r3.211.0：戰鬥中頭上的小盾牌已拿掉（改成第一次躲起來時提示一次，見上方 target()） */
})();
/* ---------- r3.53.0：小雪動作包（a/p/n_xue：idle walk run turn cast lantern record sit mirror_* gate_*） ----------
 * 跟隨：停＝idle（聆聽）、慢＝walk、快＝run、換方向＝turn；主角站著不動 10 秒且附近無敵人＝sit。
 * 夜間地圖（Q_night_*／黃泉）停下時偶爾提燈 lantern。劇情：G.XUE.act(k, 秒) 指定動作（例：封印檢查 cast）。
 * 神社定點小雪同樣套用（待機／說話）。圖未載入前退回舊立繪。 */
(function () {
  const A = G.ANIM, SC = G.SC, H = G.H, X = G.XUE; if (!X) return; let U = null;
  const ld = () => A.load('n_xue').then(u => { U = u; }, e => console.warn('xue anim', e));
  const bt0 = G.ASSET.boot.bind(G.ASSET); G.ASSET.boot = () => bt0().then(r => { ld(); return r; });
  X.act = (k, sec) => { X.pose = { k, end: G.t + Math.round((sec || 3) * 60) }; };
  const night = () => /^Q_night|R11/.test(SC.id || '');
  let still = 0, hx = 0, hy = 0;
  const foe = () => G.E.some(e => e.st !== 'dead' && e.hp > 0 && Math.hypot(e.x - H.x, e.y - H.y) < 600) || (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done);
  function motion(n) { const dx = n.x - (n._px ?? n.x), mv = Math.hypot(dx, n.y - (n._py ?? n.y)); n._px = n.x; n._py = n.y; n._v = (n._v || 0) * 0.7 + mv * 0.3; n._vx = (n._vx || 0) * 0.8 + dx * 0.2; }
  function pick(n) {
    if (X.pose && X.pose.end > G.t && (n === X.o || n.xe)) return X.pose.k;
    if (n._turn && G.t - n._turn < 22) return 'turn';
    if (n._v > 0.6) return n._v > 3.4 ? 'run' : 'walk';
    if (n === X.o && still > 600 && !foe()) return 'sit';
    if (night() && (G.t >> 8) % 3 === 1) return 'lantern';
    return 'idle'; }
  const dn0 = G.drawNpc; G.drawNpc = function (n) { if (n === X.o && n.hid) return; if (n.npc !== 'xue' || n.evOff) return dn0(n); U = A.get('n_xue'); if (!U) { if (!A.wait.n_xue) ld(); return dn0(n); }   // 57_mem 可能釋放：每次取，沒有就重載、先畫舊立繪
    const KX = { turn: 201 / 169 };   /* 轉身圖畫得比較小；跑步的頭跟站姿一樣大，不用補（原本補了 5%，跑起來會變大） */
    motion(n); if (n === X.o) { if (n._v > 0.6) { if (Math.abs(n._vx) > 0.8) n.face = Math.sign(n._vx); } else if (Math.abs(H.x - n.x) > 40) n.face = Math.sign(H.x - n.x); }   // 平滑方向，避免來回翻面
    else if (!n.walking && Math.abs(H.x - n.x) > 6 && Math.hypot(H.x - n.x, H.y - n.y) < 160) n.face = Math.sign(H.x - n.x);
    if (n._f !== undefined && n._f !== n.face && (n._v || 0) < 1.2 && !(n._turn && G.t - n._turn < 40)) n._turn = G.t; n._f = n.face;
    const k = pick(n); if (k !== n._k) { n._k = k; n._t0 = G.t; } const rec = U.act[k] || U.act.idle;
    const s = SC.depth(n.y), sc = G.HERO_H * 0.96 * s / U.refH, c = G.ctx;   /* r3.419.0：主角新圖放大後 0.84→0.96（約主角 0.88） */   // r3.56.0：0.96→0.84（身體高約主角 0.88，原本比主角高）
    c.save(); c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(n.x, n.y, 15 * s, 4.5 * s, 0, 0, Math.PI * 2); c.fill(); c.restore();
    const fr = A.frameAt(rec, (G.t - n._t0) * 16.7), flip = k === 'turn' ? n.face > 0 : n.face < 0;   // turn 母稿＝右→左；轉向右時鏡像
    A.draw(U, fr, n.x, n.y, sc * (KX[k] || 1), flip, 1); };   /* r3.472.0：轉身、跑步圖裡的人物畫得比較小（身高 169／182 vs 待機 201）→ 補回同樣大小 */
  const st0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st0(); if (Math.hypot(H.x - hx, H.y - hy) > 1 || G.DLG.active()) { still = 0; hx = H.x; hy = H.y; } else still++; };
})();
