/* ==========================================================================
 * 神諭之地 — 155_heroxue.js
 * 版本    : r3.885.0  (2027-01-01)　所有人都會走動、開場不再衝到面前、名牌跟人不重疊、頭目兩段狂暴與免疫冰凍、招式警戒重做、全部招式音效與擊退、留守夥伴、神社守城戰、五個小任務
 * 舊版    : r3.884.0  (2027-01-01)　新居民、兩座橋分層、夥伴轉向一條規則、劇情排同一條隊、新台詞、舊圖移到備用分支
 * 舊版    : r3.881.0  (2027-01-01)　圖集改用顯示卡直接讀的壓縮圖（記憶體約一半以下、手機不必解圖），修正換地圖後顯示卡記憶體沒放掉；縮小備份真的縮小畫時才做；弓、鎚追蹤；人物光；任務三波、妖怪依章節；人物不走進牆後、NPC 站位
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 小雪跟隨、主角與小雪的故事
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *            700　68_xue
 *           1470　155_heroxue
 *           2370　255_xue_trip
 * ========================================================================== */

/* ■ 68_xue
 * 說明    : 小雪跟隨隊伍。
 *           ・第 1 章後日談完成後：章節地圖、任務地圖、兩岸城、副本都跟在隊伍最後面（沒有走路圖，用待機圖上下踏步）。不擋路、不被攻擊、不參戰。
 *           ・附近有敵人（或頭目戰）→ 退到主角身後離戰場遠的地方站著，頭上顯示小盾牌；打完再跟上。
 *           ・神社：不跟隨，站回固定位置（往上移，避開鳥居路線）；神社的劇情委託標記黏在小雪身上，找她說話就觸發。
 *           ・不跟隨的情況：第 1 章、結局是暴雨／無名之後、地圖上已有劇情安排的小雪（任務 NPC）。
 *           ・只在記憶體，不寫存檔；換地圖重建。
 * 依賴    : 06_story_ch1（神社小雪 npc:'xue'）、53_quest（Q.marks）、67_cast（G.CAST.same）、52_hub（HUB.cur）。
 */
G.MOD(700, '68_xue', (function () {
  'use strict';
(function () {
  const SC = G.SC, H = G.H, Q = G.QST, F = G.FN.flags; if (!Q || !G.HUB) return;
  const STAND = [880, 470];   // 神社：小雪新站位（原 880,560，往上移）
  const X = G.XUE = { o: null, trail: [] };
  const same = (a, b) => G.CAST ? G.CAST.same(a, b) : a === b;
  const want = () => { const id = SC.id, d = SC.def; if (!id || id === 'hub_shrine' || !d || G.mode !== 'play') return false; if (G.WARLITE && G.WARLITE()) return false; if (G.INTRO && G.INTRO.active()) return false;   /* r3.464.0：第一章開頭（城裡、神社過夜）小雪在神社，不跟 */ if (G.KASSEN && G.KASSEN.MAP[id]) return false;   // r3.60.0：合戰不跟
    if (X.away && X.away()) return false; if (!(G.HUB.open && G.HUB.open(2))) return false;   /* r3.561：第二章開始才跟（原本的「第一章後日談完成後才跟」被併進上一行的註解裡，失效了，第一章一開始就跟） */
    const e = F().ending; if (e === 'storm' || e === 'nameless') return false;
    if (G.NPC.some(n => n !== X.o && n.name === '小雪' && n.x > -999)) return false;   // 劇情已經安排了小雪
    return true; };
  function make() { if (!X.entry) X.entry = (SC.snap && SC.snap(H.x, H.y, 'walk', 120)) || [H.x, H.y]; const o = X.o = { npc: 'xue', name: '小雪', pid: 'xue', x: H.x - 60 * H.face, y: H.y + 6, face: H.face, walking: false, xf: 1, keep: 1 }; const p = SC.snap ? SC.snap(o.x, o.y, 'walk', 200) : null; if (p) { o.x = p[0]; o.y = p[1]; } G.NPC.push(o); X.trail = []; G.STAND.reset(); const q9 = G.STAND.TAIL(o); if (SC.walkable(q9[0], q9[1])) { o.x = q9[0]; o.y = q9[1]; } }
  function kill() { if (X.o) G.NPC = G.NPC.filter(n => n !== X.o); X.o = null; }
  const foeNear = () => (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) || G.E.some(e => e.st !== 'dead' && e.hp > 0 && e.delay <= 0 && Math.hypot(e.x - H.x, (e.y - H.y) * 1.5) < 520);
  function target() { const o = X.o;
    if (foeNear() || o.hid) { if (!o.safe && !o.hid && !F().xueHideHint) { F().xueHideHint = 1; G.SAVE.markDirty(); G.UI.toast('戰鬥時小雪會先躲起來，打完就回到你身邊'); }   /* r3.211.0：只在第一次提示一次（取代每次戰鬥頭上的盾牌） */ o.safe = 1; return X.entry || [o.x, o.y]; }   /* r3.127.4：戰鬥中跑回入口（進圖位置）躲起來等，不跟著主角跑 */
    o.safe = 0; let t = null; const q9 = G.STAND.TAIL(o); if (Math.hypot(o.x - H.x, o.y - H.y) > 260) for (let i = X.trail.length - 1; i >= 0; i--) if (Math.hypot(X.trail[i][0] - H.x, X.trail[i][1] - H.y) > 95) { t = X.trail[i]; break; }
    if (!t) t = q9; return t; }   // 平常站自己的位子（69_stand）；落後太遠才沿主角走過的路追上
  function step() { if (X.o && SC.id !== 'hub_shrine') X.was = G.t; if (!want()) { kill(); return; } if (!X.o || !G.NPC.includes(X.o)) make(); const o = X.o;
    const last = X.trail[X.trail.length - 1]; if (!last || Math.hypot(last[0] - H.x, last[1] - H.y) > 3) { X.trail.push([H.x, H.y]); if (X.trail.length > 90) X.trail.shift(); }
    if (G.DLG.active() || SC.trans) { o.walking = false; return; }
    const tg9 = target(), [tx, ty] = tg9, dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy);
    if (o.hid) { o.walking = false; if (foeNear()) { o.calm = 0; return; } if (++o.calm < 90) return;   // 打完 1.5 秒：回到主角身後出現
      const bx = H.x - (H.face || 1) * 90, p = SC.stand ? SC.stand(bx, H.y + 10) : [bx, H.y]; o.x = p[0]; o.y = p[1]; o.hid = 0; o.calm = 0; o.safe = 0; return; }
    if (o.safe && d < 14) { o.hid = 1; o.calm = 0; o.walking = false; return; }   // 到入口：隱身
    if (o.safe && d > 700) { o.hid = 1; o.calm = 0; return; }   // 入口太遠（傳送進來）：直接隱身
    if (d > 700) { o.x = tx; o.y = ty; o.walking = false; return; }   // 跟丟（傳送、跳躍）直接到位
    const stop = o.safe ? 8 : 18; if (d < stop) { o.walking = false; return; }
    if (!o.safe && !tg9[3] && Math.hypot(o.x - H.x, (o.y - H.y) * 1.5) < 64 && d < 120) { o.walking = false; return; }   // r3.30.1：別貼在主角身上
    const sp = Math.min(d - stop + 1, o.safe ? 4.2 : Math.max(2.2, Math.min(5.2, d / 22))); o.walking = true; if (o.safe) G.STAND.turn(o, dx); else G.STAND.head(o, dx, d);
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
    G.DLG.start([{ who: '小雪', text: INV[c] || INV[7] }, { choice: [{ label: '走吧', then: [{ do: () => G.STORY.later(6, homeGo) }] }, { label: '再等一下', then: G.LN('68_xue.1') }] }]); }
  let calm = 0, hm = null; const drop = () => { calm = 0; if (!hm) return; G.HUB.marks = (G.HUB.marks || []).filter(m => m !== hm); if (G.UI.near === hm) G.UI.near = null; hm = null; };
  function home() { const c = homeC(), M = G.HUB.marks || []; if (!c || !X.o || /^hub_(shrine|mountain)$/.test(SC.id)) return drop();
    if (!homeOK(c)) { if (foeNear() || !X.o || X.o.hid || X.o.safe) drop(); else calm = 0; return; } const k = 'hi_' + c; if (!F()[k]) { if (++calm < 5) return; calm = 0;   /* 事情講完、大約過 1.5 秒再開口；別的劇情在排隊時讓它先演 */
      if (G.TURN && !G.TURN('xhome', { pr: () => 9, alive: () => !F()[k] && !!homeC(), go: () => { F()[k] = 1; G.SAVE.markDirty(); homeAsk(); } })) return; F()[k] = 1; G.SAVE.markDirty(); homeAsk(); return; }
    if (!hm || hm.n !== X.o || !M.includes(hm)) { G.HUB.marks = M.filter(m => m !== hm && m.id !== 'xhome'); hm = { id: 'xhome', n: X.o, x: X.o.x, y: X.o.y, label: '小雪', kind: 'talk', main: true, noTag: 1, run: homeAsk }; G.HUB.marks.push(hm); } hm.x = X.o.x; hm.y = X.o.y; }
  /* 進神社：跟著來的小雪，從你旁邊走到她平常站的地方（原本一進門她就已經站在那裡） */
  let wi = null, wiT = 0; const wiPut = () => { const n = SC.id === 'hub_shrine' && G.NPC.find(k => k.npc === 'xue' && k.x > -900); if (n) { wiT = 0; n.x = H.x + 46; n.y = H.y + 8; n.face = -1; wi = n; } };
  function walkIn() { if (wiT > 0) { wiT--; wiPut(); } if (!wi) return; if (SC.id !== 'hub_shrine' || !G.NPC.includes(wi)) { wi = null; return; } if (G.DLG.active() || (G.STORY && G.STORY.cut) || SC.trans || homeC()) return;   /* 夜談、去後山之前，她就站在你旁邊 */ wi = null; }
  /* r3.885.0：小雪在神社自己到處走：空地、手水舍、神木、屋簷下；下雨留在屋簷下；到了有時寫點東西、晚上舉燈看看、坐一下。
   * 停下來的時候：主角靠近、有人說話、劇情演出、等著跟你去後山或夜談、任務要在她平常站的地方演。走路照 NAVF 的路線，不穿過房子。 */
  const SW = { t: 90, p: null }; const atHome = () => Q.marks.some(m => m.q && m.q !== 1 && !m.n && m.x > -900 && Math.hypot(m.x - STAND[0], m.y - STAND[1]) < 140);
  function goal(n, home) { const AM = G.AMB, wet = /[rRS]/.test((G.MAPFX && G.MAPFX.wxNow) || ''); if (!AM || !G.NAVF || !G.NAVF.path) return null; const free = (x, y) => SC.room(x, y) >= 3 && !(G.OCC && G.OCC.hid(x, y) > 0.25) && !AM.crowd(n, x, y);
    const q0 = SC.walkable(n.x, n.y) ? [n.x, n.y] : (SC.snap && SC.snap(n.x, n.y, 'walk', 120)); if (!q0) return null;
    for (let k = 0; k < 14; k++) { let x, y; if (home) { x = STAND[0] + (Math.random() - 0.5) * 120; y = STAND[1] + Math.random() * 40; } else if (wet) { x = 690 + Math.random() * 310; y = 438 + Math.random() * 12; } else { x = 90 + Math.random() * (SC.def.w - 180); y = 410 + Math.random() * 400; }
      if (!free(x, y)) continue; const P = G.NAVF.path(q0[0], q0[1], x, y); if (!P || !P.length) continue; if (q0[0] !== n.x || q0[1] !== n.y) P.unshift(q0); let L = 0, a = [n.x, n.y]; for (const b of P) { L += Math.hypot(b[0] - a[0], b[1] - a[1]); a = b; } if (L > 60 && L < 900) return P; } return null; }
  function stroll() { if (SC.id !== 'hub_shrine' || !F().prologue || wi || wiT > 0) return; const n = G.NPC.find(k => k.npc === 'xue' && k !== X.o && k.x > -900 && !k.evOff && !k._qsKeep); if (!n) return; const AM = G.AMB, halt = () => { SW.p = null; n.walking = false; };
    if (!AM || AM.still() || (X.away && X.away()) || n._call || n._home || homeC() || (G.XE && G.XE.pend()) || (G.HW && G.HW.fight) || foeNear()) { halt(); SW.t = Math.max(SW.t, 60); return; }
    if (Math.hypot(H.x - n.x, (H.y - n.y) * 1.5) < 110) { halt(); SW.t = Math.max(SW.t, 80); return; }
    if (SW.p) { const g = SW.p[0], dx = g[0] - n.x, dy = g[1] - n.y, d = Math.hypot(dx, dy), v = 1.05 * SC.depth(n.y); if (d <= v) { n.x = g[0]; n.y = g[1]; SW.p.shift(); if (!SW.p.length) { halt(); SW.t = 150 + Math.random() * 360; const r = Math.random(), ng = G.MAPFX && G.MAPFX.isNight && G.MAPFX.isNight(); if (r < 0.6) n._do = { k: ng && r < 0.35 ? 'lantern' : r < 0.45 ? 'record' : 'sit', end: G.t + Math.min(SW.t - 20, 260 + Math.random() * 120) }; } return; }
      n.x += dx / d * v; n.y += dy / d * v; if (Math.abs(dx) > 1) n.face = Math.sign(dx); n.walking = true; return; }
    if (--SW.t <= 0) { n._do = null; SW.p = goal(n, atHome()); if (!SW.p) SW.t = 60; } }
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const came = !!X.o || Math.abs(G.t - (X.was || -9e9)) < 900; X.o = null; X.trail = []; X.entry = null; hm = null; wi = null; calm = 0;
    const sd = G.D.scenes.hub_shrine; if (id === 'hub_shrine' && sd && sd.nodes && F().prologue) sd.nodes.xue_stand = STAND.slice();
    en0(id); wiT = id === 'hub_shrine' && came && !(X.away && X.away()) ? 90 : 0; if (wiT) wiPut(); };
  let tk = 0; const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0(); try { step(); walkIn(); stroll(); if (++tk % 20 === 0) { shrine(); home(); } } catch (e) { console.warn('xue', e); } };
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
    if (n._do && n._do.end > G.t && !n.walking && U.act[n._do.k]) return n._do.k;
    if (n._turn && G.t - n._turn < 22) return 'turn';
    if (n._v > 0.6) return n._v > 3.4 ? 'run' : 'walk';
    if (n === X.o && still > 600 && !foe()) return 'sit';
    if (night() && (G.t >> 8) % 3 === 1) return 'lantern';
    return 'idle'; }
  const dn0 = G.drawNpc; G.drawNpc = function (n) { if (n === X.o && n.hid) return; if (n.npc !== 'xue' || n.evOff) return dn0(n); U = A.get('n_xue'); if (!U) { if (!A.wait.n_xue) ld(); return dn0(n); }   // 57_mem 可能釋放：每次取，沒有就重載、先畫舊立繪
    const KX = { turn: 201 / 169 };   /* 轉身圖畫得比較小；跑步的頭跟站姿一樣大，不用補（原本補了 5%，跑起來會變大） */
    motion(n); if (n === X.o) { if (!n.walking && Math.abs(H.x - n.x) > 6) G.STAND.turn(n, H.x - n.x); }   // 走路的方向在 step 決定，這裡只管站著的時候
    else if (!n.walking && Math.abs(H.x - n.x) > 6 && Math.hypot(H.x - n.x, H.y - n.y) < 160) n.face = Math.sign(H.x - n.x);
    if (n._f !== undefined && n._f !== n.face && (n._v || 0) < 1.2 && !(n._turn && G.t - n._turn < 40)) n._turn = G.t; n._f = n.face;
    const k = pick(n); if (k !== n._k) { n._k = k; n._t0 = G.t; } const rec = U.act[k] || U.act.idle;
    const s = SC.depth(n.y), sc = G.HERO_H * 0.96 * s / U.refH, c = G.ctx;   /* r3.419.0：主角新圖放大後 0.84→0.96（約主角 0.88） */   // r3.56.0：0.96→0.84（身體高約主角 0.88，原本比主角高）
    if (G.shE) G.shE(c, n.x, n.y, 15 * s, 4.5 * s, null, .22);
    const fr = A.frameAt(rec, (G.t - n._t0) * 16.7), flip = k === 'turn' ? n.face > 0 : n.face < 0;   // turn 母稿＝右→左；轉向右時鏡像
    A.draw(U, fr, n.x, n.y, sc * (KX[k] || 1), flip, 1); };   /* r3.472.0：轉身、跑步圖裡的人物畫得比較小（身高 169／182 vs 待機 201）→ 補回同樣大小 */
  const st0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st0(); if (Math.hypot(H.x - hx, H.y - hy) > 1 || G.DLG.active()) { still = 0; hx = H.x; hy = H.y; } else still++; };
})();
}));

/* ■ 155_heroxue
 * 155_heroxue.js
 * 說明    : 劇情補完・支線第 5 批（最後一批）：主角蒼真的故事 5 段、小雪的故事 4 段。
 *           蒼真（祖先是三百年前初代的器「雪」的護衛劍士；佩刀「無銘」）：
 *             hs_1 刀鍔的紋（第 3 章後・鐵心）／hs_2 沒能守住她的刀（第 6 章後・須佐之男）／
 *             hs_3 那晚的劍士（讀完道摩記憶第 4 段・白丸）／hs_4 不要只會趕路（第 11 章後・黃泉，祖先亡魂）／
 *             hs_5 刀的名字（第 12 章・抉擇留下／繼續流浪）→ 打刀「雪守」：揮刀每 8 下觸發「雪守・一閃」。
 *           小雪：
 *             xs_1 失敗的料理（好感 1）→ 神社料理：進神社時（每 20 分鐘）攻擊 +10%、減傷 +8%，10 分鐘。
 *             xs_2 屋頂的星星（好感 2＋第 6 章後）／xs_3 如果我不是器（好感 3＋第 9 章後，抉擇真心話／玩笑）／
 *             xs_4 祭典的願望（第 12 章・立約前一晚，兩岸城夜間圖逛夜市；第 8 章突襲路線改在神社辦小祭典）。
 *           結局後日談：依 hs_5、xs_3、xs_4 多幾句。
 * 依賴    : 53_quest、54_story_c（Q.xue、c12_end）、147_hubview（夜間圖旗標）、15_skill（G.BUFF）、154_doma（dm_mem4）
 */
G.MOD(1470, '155_heroxue', (function () {
  const Q = G.QST, SC = G.SC; if (!Q || !Q.by.c12_end) return;
  const F = G.FN.flags, C = G.FN.choice, D = G.FN.isDone, say = G.FN.say, nar = G.FN.nar, act = G.FN.act;
  const XL = () => (Q.xue ? Q.xue() : (G.SAVE.data.xueLove || 0)), love = n => act(() => { G.SAVE.data.xueLove = (G.SAVE.data.xueLove || 0) + n; G.SAVE.markDirty(); });

  /* ================= 蒼真的故事 ================= */
  Q.add({ id: 'hs_1', ch: 3, title: '刀鍔的紋', desc: '水車村的鍛冶鐵心，說想看看你的刀。', reward: { exp: 300, gold: 200 },
    giver: { map: 'W_R01_01', at: 'center', dx: 260, u: 'n_smith', name: '鐵心', pid: 'smith', need: () => !!F().boss_W_R03_05,
      lines: () => [...G.LN('hs_1.1'), say('smith', Q.isDone('c1_s_ore') ? '……上次磨完，我想了好幾天。想起來了。' : '……從你第一次來聚落，我就一直很在意。')] },
    steps: [{ t: 'cut', map: 'W_R01_01', lines: G.LN('hs_1.2') }],
    done() { F().hs1 = 1; } });
  Q.add({ id: 'hs_2', ch: 6, title: '沒能守住她的刀', desc: '須佐之男一直盯著你的刀看。', reward: { exp: 360, gold: 240 },
    need: () => D('hs_1') && !!F().boss_W_R06_07,
    steps: [{ t: 'talk', map: 'W_R06_07', at: 'center', dx: 180, name: '須佐之男', pid: 'susanoo', text: '去問須佐之男為什麼看著你的刀', lines: G.LN('hs_2.1') }],
    done() { F().hs2 = 1; } });
  Q.add({ id: 'hs_3', ch: 9, title: '那晚的劍士', desc: '白丸說，他想起了一件事。', reward: { exp: 400, gold: 260 },
    need: () => D('hs_2') && D('dm_mem4'),
    steps: [{ t: 'talk', map: 'hub_shrine', at: 'shiro_stand', name: '白丸', pid: 'shiro', text: '回神社聽白丸說話', lines: G.LN('hs_3.1') }],
    done() { F().hs3 = 1; } });
  Q.add({ id: 'hs_4', ch: 11, title: '不要只會趕路', desc: '黃泉的深處，有一個握著刀的身影在等你。', reward: { exp: 460, gold: 300 },
    need: () => D('hs_3') && !!F().boss_BG_R11_IZ01,
    steps: [{ t: 'look', map: 'W_R11_06', at: 'center', dx: 120, label: '握刀的身影', text: '在掛鈴石洞找握刀的身影', lines: G.LN('hs_4.1') }],
    done() { F().hs4 = 1; } });
  const xueIn = () => !Q.P12() || F().ending === 'true' || !!F().endBreak;   /* 決戰打完以後：小雪還在神社、大家也叫得出她名字的結局，才會找你 */
  Q.add({ id: 'hs_5', ch: 12, title: '刀的名字', desc: '決戰前，小雪問你一件事。', p12: { desc: '小雪問你，接下來要去哪裡。' }, reward: { exp: 520, gold: 360 },
    need: () => D('hs_4') && !!F().ch12 && D('c12_m2') && xueIn(),
    steps: [{ t: 'choice', map: 'hub_shrine', at: 'xue_stand', name: '小雪', pid: 'xue', key: 'hs_stay', text: '在神社和小雪聊聊', lines: () => [say('xue', Q.P12() ? '蒼真……仗打完了。接下來，你要去哪裡？' : '蒼真……打完這一仗，你要去哪裡？'),
      ...(C('xs_3') === 'true' ? G.LN('hs_5.2') : C('xs_3') === 'joke' ? G.LN('hs_5.3') : []),
      ...G.LN('hs_5.1')],
      opts: [{ label: '留在神社', v: 'stay', lines: G.LN('hs_5.4') },
        { label: '繼續流浪，但會回來', v: 'wander', lines: G.LN('hs_5.5') }] }],
    done() { F().yukimori = 1; G.UI.banner('打刀「雪守」', '使用打刀時，每揮 8 下觸發「雪守・一閃」'); } });

  /* ================= 小雪的故事 ================= */
  Q.add({ id: 'xs_1', ch: 2, title: '失敗的料理', desc: '神社的廚房冒出了黑煙。', reward: { exp: 220 },
    giver: { map: 'hub_shrine', at: 'xue_stand', name: '小雪', pid: 'xue', need: () => XL() >= 1 && !!F().ch2,
      lines: G.LN('xs_1.1') },
    steps: [{ t: 'cut', map: 'hub_shrine', lines: [...G.LN('xs_1.2'), love(1)] }],
    done() { F().xueMeal = 1; G.UI.banner('神社料理', '攻擊 +10%、減傷 +8%　10 分鐘'); } });
  Q.add({ id: 'xs_2', ch: 6, title: '屋頂的星星', desc: '半夜，神社的屋頂上有人。', reward: { exp: 300 },
    need: () => D('xs_1') && XL() >= 2 && !!F().boss_W_R06_07,
    steps: [{ t: 'look', map: 'hub_shrine', at: 'hall_stand', dx: 80, label: '屋頂上的小雪', text: '半夜去神社屋頂看看', lines: [...G.LN('xs_2.1'), love(1)] }],
    done() { F().xs2 = 1; } });
  Q.add({ id: 'xs_3', ch: 9, title: '如果我不是器', desc: '小雪說，有一件事一直想問你。', reward: { exp: 380 },
    need: () => D('xs_2') && XL() >= 3 && !!F().boss_BG_R09_TS01,
    steps: [{ t: 'choice', map: 'hub_shrine', at: 'xue_stand', name: '小雪', pid: 'xue', key: 'xs_3', text: '在神社和小雪聊聊', lines: G.LN('xs_3.1'),
      opts: [{ label: '（說真心話）會。我留下來，不是因為妳是器。', v: 'true', lines: [...G.LN('xs_3.2'), love(2)] },
        { label: '（開玩笑帶過）妳的飯糰那麼好吃，我怎麼捨得走？', v: 'joke', lines: [...G.LN('xs_3.3'), love(1)] }] }],
    done() { F().xs3 = 1; } });
  const fest = () => !!F().market8;
  Q.add({ id: 'xs_4', ch: 12, title: '祭典的願望', desc: '立約的前一晚，小雪說她有一個願望。', p12: { desc: '事情都過去了，小雪說她有一個願望。' }, reward: { exp: 480 },
    need: () => D('xs_3') && !!F().ch12 && D('c12_m3') && xueIn(),
    giver: { map: 'hub_shrine', at: 'xue_stand', name: '小雪', pid: 'xue', need: () => D('xs_3') && !!F().ch12 && D('c12_m3') && xueIn(),
      lines: () => [say('xue', Q.P12() ? '蒼真，事情都過去了，我想跟你說一個願望。' : '蒼真，明天就要去立約殿了。'), say('xue', Q.P12() ? '很小很小的願望。' : '我有一個願望……很小很小的願望。'),
        fest() ? say('xue', Q.P12() ? '我想再去一次兩岸城的夜市。上次心裡一直掛著事，這次我想好好逛。' : '我想再去一次兩岸城的夜市。像那天晚上一樣，什麼都不想，就只是逛。') : say('xue', '我想辦一次祭典。不用很大，在神社就好。我從來沒有好好逛過祭典。'),
        act(() => { if (fest()) { F().ch8_market_night = 1; G.SAVE.markDirty(); } })] },
    steps: [{ t: 'fn', map: 'hub_shrine', text: '準備出門', run: (q, done) => done() },
      { t: 'gather', map: 'hub_city', skip: () => !fest(), text: '和小雪逛夜市', spots: [
        { at: [520, 612], label: '撈金魚', lines: G.LN('xs_4.1') },
        { at: [1000, 612], label: '蘋果糖', lines: G.LN('xs_4.2') },
        { at: [1236, 640], label: '橋上的煙火', get lines() { return [...G.LN('xs_4.3'), say('xue', Q.P12() ? '明年，我們再來看。' : '我會記住今天晚上。不管明天怎麼樣。')]; } }] },
      { t: 'cut', map: 'hub_shrine', lines: () => fest() ? [say('xue', '（回到神社的路上，小雪一直握著那條金魚的袋子。）' + (Q.P12() ? '……明天，要幫牠找一個大一點的水缸。' : '……明天，一起回來吧。')), say('soma', Q.P12() ? '嗯。一起去找。' : '嗯。一起回來。'), act(() => { F().ch8_market_night = 0; G.SAVE.markDirty(); })]
        : [...G.LN('xs_4.4'),
          say('xue', G.QST.isDone('c8_s_market') ? '鬼宴那晚的夜市，是為了人和鬼辦的……今天這一個，是大家為了我辦的。' : G.QST.choice && G.QST.choice('c8_feast') === 'peace' ? '鬼宴那晚，城裡辦了夜市，我們沒去成……今天這一個，是大家為了我辦的。' : '鬼宴那晚，城裡沒有辦成夜市……可是今天，大家為了我辦了這個。'), say('xue', Q.P12() ? '蒼真，明年，我們再辦一次吧。' : '蒼真，明天，一起回來吧。'), say('soma', Q.P12() ? '嗯。每年都辦。' : '嗯。一起回來。')] }],
    done() { F().xs4 = 1; love(1).do(); } });

  /* ================= 效果 ================= */
  /* 神社料理 */
  let mealT = -1e9; const en0 = G.STORY.onEnter; G.STORY.onEnter = function (id) { en0.apply(this, arguments);
    if (id === 'hub_shrine' && F().xueMeal && Date.now() - mealT > 1200000 && G.BUFF) { mealT = Date.now(); G.BUFF.add('atk', 10, 36000); G.BUFF.add('dr', 8, 36000); G.STORY.later(80, () => G.UI.toast('小雪：「帶著路上吃！」　攻擊 +10%、減傷 +8%')); } };
  /* 雪守・一閃：每第 8 下，一道冰白的橫斬穿過那隻妖怪，身上結冰裂開、雪花散落（用招式圖 a/tk，跟裝備技同一套畫法；跟手上哪一把武器的動作無關） */
  const VF = { $: 'b.snow', cut(X, o) { const k = X.K(o.y), y = o.y - 0.55 * k * o.r; X.c('ktM01', o.x, y - 0.35 * k, 3.0, { p: 'ice', wipe: 'x', wd: 3, life: 22, s0: 1, rot: -0.1 * X.f, gl: 0.35 }); X.g('iFrost', o.x, o.y, 1.9 * o.r, { life: 46, s0: 0.3, sd: 8, fo: 16 });
      X.at(3, () => { X.c('IC8', o.x + X.f * 0.15 * k, y, 1.7 * o.r, { p: 'ice', life: 24, s0: 0.35, gl: 0.25 }); X.bits('b.snow', o.x, y, 12, { p: 'ice', sp: 3.4, up: 1.3, g: 0.5 }); }); } }, VK = 'esk:yuki';
  let vt = 0; { const st9 = G.STORY.step; G.STORY.step = function () { const r = st9.apply(this, arguments); if (++vt % 60 === 0) { const M = G.MFX, on = !!F().yukimori && G.WPN && G.WPN.curId && G.WPN.curId() === 'katana'; if (M && M.on) { if (on && !M.on(VK, 1)) M.need(VK, VF); else if (!on && M.on(VK, 1)) M.free(VK); } } return r; }; }
  let hits = 0, first = true; const dm0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { const r = dm0.apply(this, arguments);
    if (F().yukimori && e && !(opt && (opt.party || opt.rune)) && !G._bleedTick && G.WPN && G.WPN.curId && G.WPN.curId() === 'katana' && ++hits >= 8) { hits = 0;
      if (e.st !== 'dead') G.STORY.later(6, () => { if (e.st === 'dead' || !G.E.includes(e)) return; dm0(e, 2.5, true, false, { rune: 1 }); const M = G.MFX; if (M && M.on && M.use && M.use(VK)) M.run(G.H, 2, VF.cut, { x: e.x, y: e.y, r: Math.min(1.8, Math.max(0.8, e.ratio || 1)) }); SC.shake = Math.max(SC.shake || 0, 4); if (first) { first = false; G.UI.toast('雪守・一閃'); } }); }   /* 隔一小段才出，看得出是多一刀 */
    return r; };
  /* 結局後日談 */
  { const s = Q.by.c12_end.steps[0], L0 = s.lines; s.lines = function () { const L = (typeof L0 === 'function' ? L0.apply(this, arguments) : L0 || []).slice(), fin = C('c12_final');
      if (fin === 'seal' || (F().ending === 'storm' && fin !== 'break')) return L;   // 小雪成為封印、或留下守封印的暴雨結局，不加（r3.241.0）
      if (C('hs_stay') === 'stay') L.push(nar('（後來，神社的門口多了一個劍士。他每天早上掃參道，傍晚陪巫女看星星。刀架上的刀，叫做「雪守」。）'));
      else if (C('hs_stay') === 'wander') L.push(nar('（後來，劍士還是常常出門。可是每到祭典那天，他一定會回來——帶著各地的糖，和一大堆故事。）'));
      if (C('xs_3') === 'true') L.push(say('xue', '那天你說的真心話，我到現在都記得喔。'));
      if (F().xs4) L.push(nar(fest() ? '（每年夏天，兩岸城的夜市開張那天，橋上都會有兩個人，一個撈不到金魚，一個在旁邊笑。）' : '（每年夏天，神社的參道上都會掛滿紙燈籠。那是小雪辦的祭典。）'));
      return L; }; }
}));

/* ■ 255_xue_trip
 * 說明    : ・神社找小雪：原本的「聊聊外傳的事」（北歐，231）、「聊聊島上的事」（對馬・壹岐，237）收進同一項「聊聊旅途的事」，
 *             點進去再選：北歐／對馬・壹岐／吸血鬼／希臘（只列已經有話可說的）。
 *           ・吸血鬼、希臘：只說目前最新的一段；說過的段只重複小雪最後一句（同 231／237）。〔真〕句真結局後才出現。
 *           ・真結局前就玩過這兩篇（vp_preTrue／ol_preTrue）：看完真結局後，子選單多一項「雪與道滿：海那邊的事」補說〔真〕句，看一次。
 * 台詞    : 2026-12-04_2215_XUE_TALK_VP_OL_v1
 * 旗標    : vp_k、ol_k（說過的段）、vp_preTrue、ol_preTrue、vpol_truek
 * 依賴    : 58_forge（shrineCh）、231_gaiden2、237_ts_story（原選單項目）
 */
G.MOD(2370, '255_xue_trip', (function () {
  'use strict';
  const F = G.FN.flags, say = G.FN.say, nar = G.FN.nar;
  const gdTrue = () => !!((F().endSeen_true || F().ending === 'true') && F().ng2_done);   /* r3.713.0：雪與道滿要等「雪的歸來」之後才在場 */
  const tl = s => s.split('／').map(x => { const m = x.match(/^(〔真〕)?([^：]+)：(.*)$/); if (!m) return nar(x); return m[1] ? (gdTrue() ? say(m[2], m[3]) : null) : say(m[2], m[3]); }).filter(Boolean);
  const tru = s => s.split('／').map(x => { const m = x.match(/^〔真〕([^：]+)：(.*)$/); return m ? say(m[1], m[2]) : null; }).filter(Boolean);
  const fieldN = () => ['ol_minotaur', 'ol_medusa', 'ol_chimera'].filter(k => F()[k]).length;
  const VP = [
    ['K39', () => F().vp_end, '小雪：伊莎貝拉船長說，她的船以後是你的船？／小雪：那下次出海，換我掌舵看看……只掌一下就好。／小雪：（翻開日誌）「異國的吸血鬼，天亮的時候化成了灰。村子的人，終於可以睡了。」……這樣寫，可以嗎？'],
    ['K38', () => F().vp_dracula, '小雪：德古拉說，他給了大家「永遠」。／小雪：一直活著，看身邊的人一個一個走掉……那不是永遠，是一直在送別。／〔真〕雪：我等過三百年。……等待和永遠，是不一樣的東西。／〔真〕道滿：……嗯。'],
    ['K37', () => F().vp_forest, '小雪：狼人、會吃屍體的鬼……那片森林好可怕。／小雪：小屋牆上的字，是留給後來的人的吧。／小雪：寫字的人……後來有沒有逃出來呢。'],
    ['K36', () => F().vp_village, '小雪：一整個村子……一個晚上。／小雪：（很久沒說話）……馬可的表姊，那張照片，要記得還給他。／小雪：今晚神社點燈的時候，我替霍爾頓的人多點一盞。不知道他們看不看得到，可是……總要有人點。'],
    ['K35', () => F().vp_hunter, '小雪：專門獵吸血鬼的人……一個用鞭子，一個用光的魔法。／小雪：西方也有像神社一樣，守著夜晚的人呢。／小雪：（小聲）不知道他們累的時候，有沒有人做飯給他們吃。'],
    ['K34', () => F().vp_island, '小雪：船壞了，還漂到地圖上沒有的島……我到現在還覺得在作夢。／小雪：……我們每次出門，都會遇到神社的書裡沒寫的東西。／小雪：那顆會響的大石頭，我有點在意。像有人在很遠的地方，一直敲門。'],
    ['K33', () => F().vp_open, '小雪：伊莎貝拉船長的故鄉……在海的另一邊，好遠。／小雪：（塞給大家一人一個小布包）大蒜。神社的書上說，西方的鬼怕這個。……味道好重，對不起。／〔真〕道滿：鬼怕的不是大蒜，是不怕牠的人。']];
  const OL = [
    ['K45', () => F().ol_end, '小雪：你真的打贏宙斯大人了……他還笑著說「好久沒這麼痛快」。神明也會開心呢。／小雪：（寫日誌）「異國的雷神，笑聲很大。」……建御雷大人看到這句，會不會生氣？／〔真〕道滿：他不會。他也在笑。'],
    ['K44', () => F().ol_arena, '小雪：三個地方都平息了……然後，宙斯大人要親自跟你比試？！／小雪：（深呼吸）……好。去吧。可是對神明也不准逞強。／小雪：打不贏就認輸，認輸不丟臉。'],
    ['K43', () => fieldN() > 0, '小雪：牛頭的怪物、蛇髮的女人……牠們最後的樣子，一點都不像壞人。／小雪：被關太久、被怕太久，誰都會變成那樣吧。／小雪：……謝謝你送牠們去休息。'],
    ['K42', () => F().ol_temple, '小雪：雲上面的神殿，十二座王座……／小雪：眾神之父說需要凡人幫忙……神明也會這樣說嗎。／小雪：（想了一下）我們神社的神明，大概也常常這樣想吧。只是不好意思說。／〔真〕雪：神會變弱，是因為沒人記得。……所以神社要一直有人在。'],
    ['K41', () => F().ol_gate, '小雪：大石頭一裂開，裡面全是光的陣……／小雪：神社的書說，這種門只開給被叫到名字的人。……蒼真，你被誰叫了呢。'],
    ['K40', () => (F().ol_stone || 0) > 0, '小雪：發著微光的白色小石頭？給我看看——／小雪：（貼在耳邊）……好像有人在說話。很遠、很溫柔的聲音。／小雪：不是壞的東西。可是，它在等你。']];
  function pickLines(K, key) { const k = K.find(x => x[1]()); if (!k) return null; const seen = F()[key] = F()[key] || {}, L0 = tl(k[2]);
    if (seen[k[0]]) return [L0.filter(x => x.who === '小雪').pop() || L0[L0.length - 1]]; seen[k[0]] = 1; G.SAVE.markDirty(); return L0; }
  /* 真結局前玩過 → 真結局後補說：已走到的段裡所有〔真〕句 */
  setInterval(() => { try { const f = F(); if (!f || gdTrue()) return; if (f.vp_open && !f.vp_preTrue) { f.vp_preTrue = 1; G.SAVE.markDirty(); } if (f.ol_stone_seen && !f.ol_preTrue) { f.ol_preTrue = 1; G.SAVE.markDirty(); } } catch (x) {} }, 2000);
  const trueLines = () => { const f = F(), L = []; for (const [K, pre] of [[VP, 'vp_preTrue'], [OL, 'ol_preTrue']]) if (f[pre]) for (const k of K.slice().reverse()) if (k[1]()) L.push(...tru(k[2])); return L.length ? G.LN('255_xue_trip.1').concat(L) : null; };
  const run = l => ({ do: () => { const x = typeof l === 'function' ? l() : l; if (x) G.DLG.start(x); } });
  (function hk() { const FG = G.FORGE; if (!FG || !FG.shrineCh) return G.WAIT(hk, 120); const ch0 = FG.shrineCh.bind(FG);
    FG.shrineCh = function () { const L0 = ch0.apply(this, arguments), f = F(), sub = [];
      const take = lb => { const i = L0.findIndex(o => o && o.label === lb); return i >= 0 ? L0.splice(i, 1)[0] : null; };
      const gd = take('聊聊外傳的事'), ts = take('聊聊島上的事');
      if (gd) sub.push({ label: '北歐', then: gd.then }); if (ts) sub.push({ label: '對馬・壹岐', then: ts.then });
      if (f.vp_open && VP.some(x => x[1]())) sub.push({ label: '吸血鬼', then: [run(() => pickLines(VP, 'vp_k'))] });
      if (f.ol_stone_seen && OL.some(x => x[1]())) sub.push({ label: '希臘', then: [run(() => pickLines(OL, 'ol_k'))] });
      { const jl = () => { const L = G.LN('255_xue_trip.2'); for (const [K, key] of [[VP, 'vp_k'], [OL, 'ol_k']]) { const seen = f[key] || {}; for (const k of K.slice().reverse()) if (seen[k[0]] && k[1]()) L.push(...tl(k[2])); } return L.length > 1 ? L : null; };   /* r3.713.0：看過的旅途對話，都能回看 */
        if ((f.vp_k && Object.keys(f.vp_k).length) || (f.ol_k && Object.keys(f.ol_k).length)) sub.push({ label: '翻旅途日誌', then: [run(jl)] }); }
      if (gdTrue() && (f.vp_preTrue || f.ol_preTrue) && !f.vpol_truek && trueLines()) sub.push({ label: '雪與道滿：海那邊的事', then: [run(() => { const l = trueLines(); if (l) { F().vpol_truek = 1; G.SAVE.markDirty(); } return l; })] });
      if (!sub.length) return L0;
      if (sub.length > 3 && G.INKP && G.INKP.xueTrip) return [{ label: '聊聊旅途的事', then: [{ do: () => G.STORY.later(2, () => G.INKP.xueTrip(sub)) }] }].concat(L0);   /* r3.827.0：超過三段改開旅途頁（451） */
      return [{ label: '聊聊旅途的事', then: [...G.LN('255_xue_trip.3'), { choice: sub.concat([{ label: '算了', then: [] }]) }] }].concat(L0); }; })();
}));
