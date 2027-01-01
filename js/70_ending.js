/* ==========================================================================
 * 神諭之地 — 70_ending.js
 * 版本    : r3.886.0  (2027-01-01)　四種結局與終章結局改成到各地實際演出、夥伴信物八件與晚上的小劇情、介面省電、第一章光柱拿掉、白丸休息一定在神社
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 結局畫面與結局走向
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *            720　70_ending
 *            760　74_endui
 * ========================================================================== */

/* ■ 70_ending
 * 說明    : 結局畫面。
 *           ・第 12 章結局台詞播完 → 依結局（真／暴雨／無名）播放結局圖（a/end/*.webp：真 3 張、暴雨 2 張、無名 2 張），每張約 6 秒淡入淡出；
 *             接著捲動名單。點畫面＝下一張／加速名單。
 *           ・名單播完回神社，可以繼續玩（章末回神社的結局後日談會照常播放）。不再跳出舊的「第一章結束」畫面。
 *           ・存檔：flags.endSeen_<結局>、flags.gameClear。
 * 注意    : 09_main 在本檔之後載入，掛勾延到 setTimeout(0)。
 * 依賴    : 09_main（G.MAIN.end、G.step、G.render）、54_story_c（flags.ending）、01_assets（G.ASSET.img）。
 */
G.MOD(720, '70_ending', (function () {
  'use strict';
  const ctx = G.ctx, F = G.FN.flags;
  const SET = { true: ['true_01', 'true_02', 'true_03'], storm: ['storm_01', 'storm_02'], nameless: ['nameless_01', 'nameless_02'] };
  const TITLE = { true: '真結局・第三條路', storm: '結局・暴雨歸來', nameless: '結局・無名的守護者' };
  /* r3.242.0：每張結局圖加一句旁白；選「打碎寶珠」改用自己的圖組與標題 */
  const SETB = ['break_01', 'break_02', 'break_03'], CAP = { true_01: '天亮了。每個人手上，都有一點點光。', true_02: '十五那天，神社的櫻花開了。連白丸，都笑了出來。', true_03: '天黑了。大家都說還沒吃飽，就一路走到河邊，看煙火。',
    true_01b: '天亮了。只有一隻黑色的紙鶴，往很遠的地方飛走了。沒有人追。', doma_01: '後來，共岸的河邊多了一個穿黑衣的人。他替孩子包傷口，不收錢。有人問他名字，他說：「道滿。」',
    storm_01: '他伸手去抓。光，從他的手指中間流走了。', storm_02: '他帶了兩副碗筷回家。門口的燈，還亮著。', nameless_01: '大家坐下來休息。中間，空了一個位子。誰都說不出，那是留給誰的。', nameless_02: '他每天都會走到這裡。他不知道為什麼。只知道走到這裡，腳就停住了。' },
    CAPB = { break_01: '光飛向山，飛向河，飛向海。這一次，沒有人需要把它撿回來。', break_02: '雨下了七天。第八天早上，她坐在屋簷下，把腳伸進太陽裡。', break_03: '地圖上，還有好多好多空白。', doma_01: CAP.doma_01 };
  /* r3.247.0：依道摩結局換圖——被吞：真結局首張換 true_01b（黑紙鶴）；沒被吞：最後加 doma_01（共岸河邊） */
  const setOf = k => { const mj = !!F().domaMajinEnd; let s = (F().endBreak ? SETB : SET[k]).slice(); if (k === 'true' && !F().endBreak && mj) s[0] = 'true_01b'; if (!mj) s.push('doma_01'); return s; };
  const CRED = ['神諭之地', '', '— 劇情 —', '蒼真・小雪・白丸', '颯・葛葉・茨木童子・汐音', '源賴光・建御雷・役小角', '', '— 守護這片土地的妖怪們 —', '鎌鼬・河童・九尾・雷獸', '須佐之男・長壁姬・酒吞童子・綿津見', '', '— 以及所有記得名字的人 —', '', '感謝遊玩'];
  const SL = 360, FD = 60;   // 每張 6 秒、淡入淡出各 1 秒
  const E = G.ENDING = { on: false, k: null, i: 0, t: 0, ph: 'img', cy: 0 };
  const key = n => 'end_' + n;
  /* o（結局演出 70_end_show 用）：set 只播這幾張、from 第一張是第幾張、nocred 播完不接名單、cb 全部播完 */
  const preload = L => { for (const n of L) if (!G.IMG[key(n)]) G.ASSET.img(key(n), 'a/end/' + n + '.webp?v=' + G.VER).catch(() => {}); };
  function play(k, o) { o = o || {}; k = SET[k] ? k : 'nameless'; const set = o.set || setOf(k); Object.assign(E, { on: true, k, i: 0, t: 0, ph: 'img', cy: 0, said: 0, tk: 0, set, from: o.from || 0, o, cap: o.cap || (F().endBreak ? CAPB : CAP), cred: o.cred || CRED, title: o.title ? o.title : F().endBreak ? '結局・雨停之後' : TITLE[k] }); G.mode = 'ending'; G.DLG.list = null; G.MENU.open = false; preload(set); if (!set.length) after(); }
  const after = () => { if (E.o && E.o.nocred) { const f = E.o.cb; E.on = false; f && f(); return; } E.ph = 'cred'; E.t = 0; };
  function finish() { const k = E.k, cb = E.o && E.o.cb; E.on = false; if (E.o && E.o.fin) { G.mode = 'play'; G.playT = 0; G.SC.trans = { t: 0, to: 'hub_shrine' }; cb && cb(); return; }   /* 終章：不動結局紀錄 */
    F()['endSeen_' + k] = 1; F().gameClear = 1; F().everClear = 1; F().xe_12 = 1; G.SAVE.markDirty(); G.SAVE.flush();
    G.mode = 'play'; G.playT = 0; G.SC.trans = { t: 0, to: 'hub_shrine' }; G.UI.banner('旅途仍在繼續', '可以回到各地，或挑戰後山的試煉'); cb && cb(); }
  /* 插畫上的對話（結局演出才有；首頁「回憶」只看圖）：圖說停一下 → 對話框說話（圖留在後面）→ 說完才換下一張 */
  const TA = 190, talk = () => { const L = E.o && E.o.talk && !E.said && E.art ? E.art((E.o.art || {})[E.set[E.i]] || E.set[E.i]) : null; E.said = 1; if (!L || !L.length) return false; G.DLG.plain = true; E.tk = E.t; G.DLG.start(L, () => { G.DLG.plain = false; E.tk = 0; E.dt = G.t; E.t = Math.max(E.t, SL - FD); }); return true; };
  function next() { if (!E.on || G.DLG.active() || G.t - (E.dt || -99) < 3) return; if (E.ph === 'img') { if (E.o && E.o.talk && !E.said) { E.t = Math.max(E.t, TA - 1); return; } if (E.t < FD) { E.t = FD; return; } E.i++; E.t = 0; E.said = 0; if (E.i >= E.set.length) after(); } else E.t += 240; }
  E.play = play; E.next = next; E.setOf = setOf; E.preload = preload; E.CAP = Object.assign({}, CAP, CAPB); E.SET = SET; E.SETB = SETB;   /* r3.300.0：首頁「回憶」用 */
  /* 原本的結束畫面只留給沒有結局的情況 */
  function install() {   // 09_main 最後才載入，所以等全部腳本載完再掛
  const end0 = G.MAIN.end.bind(G.MAIN); G.MAIN.end = function () { const k = F().ending; if (k && SET[k]) return play(k); return end0(); };
  const st0 = G.step; G.step = function () { if (G.mode !== 'ending') return st0(); G.UI.step(); if (G.DLG.active()) { G.DLG.step(); return; } E.t++; if (E.ph === 'img' && E.t === TA && talk()) return;
    if (E.ph === 'img') { const im = G.IMG[key(E.set[E.i])]; if (E.t === 2 && !(im && im.width) && (E.w9 = (E.w9 || 0) + 1) < 240) E.t = 1; else if (E.t === 3) E.w9 = 0; }   /* 圖還沒載好先等（最多 4 秒） */
    if (E.ph === 'img' && E.t >= SL) { E.i++; E.t = 0; E.said = 0; if (E.i >= E.set.length) after(); }
    else if (E.ph === 'cred' && E.t > E.cred.length * 46 + G.LH + 120) finish(); };
  const rd0 = G.render; G.render = function () { if (G.mode !== 'ending') return rd0(); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, G.LW, G.LH);
    if (E.ph === 'img') { const n = E.set[E.i], im = G.IMG[key(n)], a = Math.min(1, E.t / FD, (SL - E.t) / FD);
      if (im && im.width) { const s = Math.max(G.LW / im.width, G.LH / im.height) * (1 + E.t / SL * 0.04), w = im.width * s, h = im.height * s;   // 緩慢推近
        ctx.globalAlpha = Math.max(0, a); ctx.drawImage(im, (G.LW - w) / 2, (G.LH - h) / 2, w, h); ctx.globalAlpha = 1; }
      if (!G.DLG.active() && !(E.said && E.dt && G.t - E.dt < FD + 9)) { const ta = Math.max(0, Math.min(1, (E.t - 40) / 40, (SL - E.t) / FD)); ctx.globalAlpha = ta; const g = ctx.createLinearGradient(0, G.LH * 0.62, 0, G.LH); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.78)'); ctx.fillStyle = g; ctx.fillRect(0, G.LH * 0.62, G.LW, G.LH * 0.38);
        ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.8)'; ctx.shadowBlur = 12; const cp = E.cap && E.cap[n]; if (cp) G.txt(cp, G.LW / 2, G.LH - (E.i + E.from === 0 ? 86 : 50) - G.SAFE.b, 15, '#f3e7c8', 'center', G.FONT_S, 700);
        if (E.i + E.from === 0) G.txt(E.title || TITLE[E.k], G.LW / 2, G.LH - 46 - G.SAFE.b, 24, '#f3e7c8', 'center', G.FONT_S, 900); ctx.restore(); ctx.globalAlpha = 1; } }
    else { const im = G.IMG[key(E.set[E.set.length - 1])]; if (im && im.width) { const z = Math.max(G.LW / im.width, G.LH / im.height) * 1.04, w = im.width * z, h = im.height * z; ctx.globalAlpha = 0.34 * Math.min(1, E.t / 90); ctx.drawImage(im, (G.LW - w) / 2, (G.LH - h) / 2, w, h); ctx.globalAlpha = 1; }   /* 底圖：最後一張插畫壓暗，不再是全黑 */
      const y0 = G.LH + 30 - E.t * 0.9; E.cred.forEach((l, i) => { const y = y0 + i * 46; if (y < -40 || y > G.LH + 40) return; const big = i === 0 || i === E.cred.length - 1;
        G.txt(l, G.LW / 2, y, big ? 30 : 16, /^—/.test(l) ? G.C.gold : '#f3e7c8', 'center', G.FONT_S, big ? 900 : 700); }); }
    if (G.DLG.active()) { G.DLG.draw(); return; }
    G.txt('點一下：下一張', G.LW - 14 - G.SAFE.r, G.LH - 14 - G.SAFE.b, 10, 'rgba(243,231,200,.45)', 'right', G.FONT, 600); };
  }
  (function wait() { if (G.MAIN && G.step && G.render) install(); else setTimeout(wait, 20); })();   /* r3.32.0：09_main 可能還沒下載完，等它載入再掛（原本 setTimeout(0) 偶爾太早） */
  window.addEventListener('pointerdown', () => { if (G.mode === 'ending') next(); });
  window.addEventListener('keydown', e => { if (G.mode === 'ending' && (e.key === ' ' || e.key === 'Enter')) next(); });
}));

/* ■ 70_end_show　結局演出（第 12 章四種結局）
 * 內容    : ・打完大禍津日（c12_end）→ 終焉高台演一段 → 一張插畫 → 一個地方一個地方去演（真的換圖、角色走動說話）→ 其餘插畫 → 名單 → 回神社。
 *           ・四種結局各有自己的線索：真＝小雪的請客信；暴雨＝小雪煮的那鍋湯；無名＝每個地方都記得她做過的事、叫不出名字；雨停之後＝帶地圖去交代。
 *             每一段的內容看一路的選擇（封印石、火的真相、鬼宴、幼蛛、潮汐、紙閣、七夕……）、各地的玉守住沒有、夥伴在不在。
 *           ・右上「跳過」＝直接到下一段（插畫＝下一張）。演出中不出介面、不存位置；中途關掉遊戲，下次從終焉高台重新演。
 * 劇本    : data/table/175_end.json（由 talk/end/*.txt 產生）。每一行＝[條件, 誰, 台詞] 或 [條件, '@動作', 參數…]
 *   條件：'鍵=值'（選擇）、jN=kept／lost／given（第 N 章的玉）、in=夥伴、gon=free／out／dead（權太）、gap=bond／trust／heart、f=旗標、d=任務、只寫鍵＝有沒有選過；'!' 相反、'&' 而且
 *   插畫對話：175_end.ART['圖名']，插畫停住後在對話框說（不出半身像）；@pick 標籤 … @end＝一個選項
 *   動作：@go 人 x y 速度（邊走邊演）、@goto（走到才繼續）、@face、@wait、@sky d/n/r、@orb 代號 x y 大小 [d]、@fly、@hide、@show、@melt、@pale、@beam、@shatter、@burst、@shake、@flash、@rain、@roar、@bub、@fix（扶正）、@splash
 * 依賴    : 356_qstage（scene）、59_stage（STAGEPUT）、217_mapfx（sky）、173_jewels（G.JW）
 */
G.MOD(3352, '70_end_show', (function () {
  'use strict';
  const E = G.ENDING, TB = G.DATA['175_end'].ST, ART = G.DATA['175_end'].ART, SC = G.SC, H = G.H, ctx = G.ctx, F = G.FN.flags, C = G.FN.choice, D = G.FN.isDone, HH = G.FN.hhAt; if (!E || !TB) return;
  const CN = E.cn = { on: false, v: 0, vt: 0, label: '', lt: 0, k: null, skip: null, wait: null, noHero: false };
  Object.defineProperty(E, 'cine', { get: () => CN.on }); Object.defineProperty(E, 'noHero', { get: () => CN.on && CN.noHero });
  /* ---------- 條件 ---------- */
  const jst = c => { const s = G.JW && G.JW.get && G.JW.get(c); if (!s || !s.s) return 'kept'; return s.s === 'given' ? 'given' : s.s === 'stolen' && !s.rec ? 'lost' : 'kept'; };
  const gon = () => (C('c5_truth') === 'truth' || !C('c5_truth') ? 'free' : D('c6_s_record') ? 'out' : 'dead');
  const gap = () => { const Q = G.QST, bond = Q.bond ? Q.bond() : 0, xue = Q.xue ? Q.xue() : 0, heart = ['c9_s_hayate', 'c10_s_shion'].filter(D).length + (C('c6_confess') === 'confess' ? 1 : 0), g = [['bond', (2 - bond) / 2], ['trust', (6 - xue) / 6], ['heart', (2 - heart) / 2]].sort((a, b) => b[1] - a[1]); return g[0][1] > 0 ? g[0][0] : 'bond'; };   /* 分給大家卻沒成：差最多的是哪一項 */
  const one = s => { const i = s.indexOf('='); if (i < 0) return !!C(s); const k = s.slice(0, i), v = s.slice(i + 1); if (/^j\d+$/.test(k)) return jst(+k.slice(1)) === v; if (k === 'in') return !!(G.PARTY && G.PARTY.joined(v)); if (k === 'gon') return gon() === v; if (k === 'gap') return gap() === v; if (k === 'f') return !!F()[v]; if (k.startsWith('v.')) return String(F()[k.slice(2)]) === v; if (k === 'here') return !(F().ending === 'storm' && !F().endBreak); if (k === 'd') return D(v); return C(k) === v; };
  const ok = c => !c || c.split('&').every(s => (s[0] === '!' ? !one(s.slice(1)) : one(s))); E.cond = ok;
  const sayL = ([w, t]) => (w === '' ? G.FN.nar(t) : G.FN.say(w, t));
  E.art = n => { const A = [], R = (ART[n] || []).filter(r => ok(r[0])).map(r => r.slice(1)); for (let i = 0; i < R.length; i++) { const r = R[i]; if (r[0] === '@pick') { const th = []; for (i++; i < R.length && R[i][0] !== '@end'; i++) th.push(sayL(R[i])); A.push({ choice: [{ label: r[1], then: th }] }); } else if (r[0][0] !== '@') A.push(sayL(r)); } return A; };
  /* ---------- 光 ---------- */
  const lamp = (S, o) => { S.lamp(() => (o.a > 0.01 && !o.off ? [o.x, o.y + Math.sin(G.t * 0.06 + o.p) * 3] : null), 0.9 * o.r, 0.9); S.lamp(() => (o.a > 0.01 && !o.off ? [o.x, o.y + Math.sin(G.t * 0.06 + o.p) * 3] : null), 2.6 * o.r, 0.55); };
  const ease = u => u * u * (3 - 2 * u);
  /* ---------- 演一段 ---------- */
  function stage(st, done) { let over = 0; const fin = () => { if (over) return; over = 1; CN.skip = null; CN.vt = 1; CN.label = ''; done(); };
    CN.noHero = !st.hero; G.QSTAGE.scene({ quiet: true }, S => { const P = {}, NM = {}, OB = {}, cast = st.who.filter(w => ok(w[0])), L = st.L.filter(r => ok(r[0])).map(r => r.slice(1));
      const names = [...new Set(L.filter(r => r[0] && r[0][0] !== '@' && r[0][0] !== '#').map(r => r[0].split('|').pop()))].map(n => (G.ID && G.ID.CH && G.ID.CH[n] && G.ID.CH[n].n) || n); S.here(...names, ...L.filter(r => r[0] && r[0][0] !== '@').map(r => r[0].split('|')[0]), '小雪', '蒼真', '白丸', '颯', '葛葉', '汐音', '茨木', '茨木童子', '溫羅', '鬼王');
      S.alone(); if (st.hero) { H.x = st.hero[0]; H.y = st.hero[1]; H.face = st.hero[2] || 1; H.st = 'idle'; H.act = null; } else { H.x = st.cam[0]; H.y = st.cam[1] + 60; }
      for (const e of G.E) { e.hp = 0; e.st = 'dead'; e.t = 999; e.alpha = 0; } G.E = []; G.PROJ = []; G.FIELDS = []; G.ZONES = []; G.NUMS = [];
      if (st.sky === 'd') S.sky({ night: 0 }); else if (st.sky === 'n') S.sky({ night: 1 }); else if (st.sky === 'r') S.sky({ night: 0, rain: 1 });
      S.cam(st.cam[0], st.cam[1]); if (SC.snapCam) SC.snapCam();
      const put = (key, name, h) => { P[key] = h; NM[key] = name; };
      for (const w of cast) { const [, t, key, nm, u, x, y, f, k, ex] = w; if (t === 'w') put(key, nm, S.who(u, nm, x, y, { face: f })); else if (t === 's') { const fq = (G.CAST && G.CAST.unit(nm)) || (G.STAGE && G.STAGE.find && G.STAGE.find(nm)); if (fq && fq.k === 'amb') { put(key, nm, S.who(fq.u, nm, x, y, { face: f })); continue; }   /* 用路人圖集的神（奧丁…） */
          const h = S.star(nm, x, y, { face: f }); if (h.n && nm === '鬼王') h.n.name = '溫羅'; put(key, nm, h); } else if (t === 'p') { const km = /^kama(\d)$/.exec(nm), n = km ? S.pet('b_kama', x, y, 1.02 - 0.06 * km[1], { act: nm + '_idle_left3q', face: -f, name: ['', '鎌鼬長兄', '鎌鼬次兄', '鎌鼬三弟'][km[1]], pid: 'kama_' + km[1] }) : nm === 'spiderling' ? S.pet('kogumo', x, y, k || 0.36, { face: f }) : S.pet(nm, x, y, k || 1, { face: f, name: ex || '' }); put(key, n.name, { n, q: [] }); }
        else if (t === 'o') { const n = S.prop('a/p/objs/' + nm + '.webp', x, y, { wk: k, small: 1 }); if (ex === 'flip') n.rot = 2.7; if (ex === 'hide') n.a = 0; put(key, '', { n, q: [] }); }
        else if (t === 'team') { const T = [['shiro', '白丸', 612, 690], ['shion', '汐音', 552, 640], ['kuzuha', '葛葉', 496, 684], ['hayate', '颯', 440, 632], ['ibaraki', '茨木', 384, 690], ['yorimitsu', '源賴光', 328, 642], ['takemikazuchi', '建御雷', 262, 690], ['enno', '役小角', 212, 644]]; for (const [id, n9, x9, y9] of T) if (id === 'shiro' || G.PARTY.joined(id)) put(id, n9, S.star(n9, x9, y9, { face: 1 })); } }
      const N = k => (k === 'hero' ? H : P[k] && P[k].n), ready = () => Object.values(P).every(h => h.n && (h.n.un || h.n.u || h.n.qsimg));
      const clip = (n, re, ms) => { const u = n && (n.u && n.u.act ? n.u : n.un); if (!u) return; const k = Object.keys(u.act).find(a => re.test(a)); if (!k) return; if (n.anim) { n.clip = u.act[k]; n.t0 = undefined; S.later(ms || 70, () => { n.clip = n._idle; }); } };
      const ACT = {
        '@go': (a, nx) => { const h = P[a[0]]; if (h) S.walk(h, a[1], a[2], null, a[3]); nx(); },
        '@goto': (a, nx) => { if (a[0] === 'hero') return S.me(a[1], a[2], () => S.later(6, nx)); const h = P[a[0]]; if (!h) return nx(); let d = 0; const g = () => { if (!d) { d = 1; S.later(6, nx); } }; S.walk(h, a[1], a[2], g, a[3]); S.later(420, g); },
        '@face': (a, nx) => { const n = N(a[0]); if (n) n.face = a[1]; nx(); }, '@wait': (a, nx) => S.later(a[0], nx),
        '@sky': (a, nx) => { S.sky(a[0] === 'd' ? { night: 0 } : a[0] === 'n' ? { night: 1 } : { night: 0, rain: 1 }); S.later(24, nx); }, '@rain': (a, nx) => { S.sky({ rain: 1 }); nx(); },
        '@orb': (a, nx) => { const o = OB[a[0]] = { x: a[1], y: a[2], r: a[3] || 1, a: 1, p: Math.random() * 6, dark: a[4] === 'd' }; if (o.dark) { S.fx('fx_foeorb', 'dark', { x: o.x, y: o.y, size: HH(o.y) * 0.9, tpf: 5, loop: 1, at: () => (o.off ? [-9999, -9999, 0] : [o.x, o.y + Math.sin(G.t * 0.06) * 4, 0]) }); } else lamp(S, o); nx(); },
        '@fly': (a, nx) => { const o = OB[a[0]]; if (!o) return nx(); const mv = (q, x1, y1, n, end) => { const x0 = q.x, y0 = q.y; let t = 0; const f = S.every(() => { t++; const u = ease(Math.min(1, t / n)); q.x = x0 + (x1 - x0) * u; q.y = y0 + (y1 - y0) * u - Math.sin(u * Math.PI) * 60; if (t >= n) { S.off(f); end && end(); } }); };
          if (o.dark) return mv(o, a[1], a[2], 46, nx); const q = { x: o.x, y: o.y, r: 0.6, a: 1, p: Math.random() * 6 }; lamp(S, q); o.r = Math.max(0.35, o.r - 0.1); mv(q, a[1], a[2], 64, () => { let g = 0; const f = S.every(() => { q.r *= 0.96; if (++g > 70) { S.off(f); q.off = 1; } }); }); S.later(22, nx); },
        '@hide': (a, nx) => { if (OB[a[0]]) OB[a[0]].off = 1; const n = N(a[0]); if (n && n !== H) n.a = 0; nx(); }, '@show': (a, nx) => { const n = N(a[0]); if (n) { let q = 0; const f = S.every(() => { q += 1 / 24; n.a = Math.min(1, q); if (q >= 1) S.off(f); }); } S.later(26, nx); },
        '@melt': (a, nx) => { const n = N(a[0]); if (!n) return nx(); const u = n.u && n.u.act, dn = u && Object.keys(u).find(k => /magaz_down/.test(k)); if (dn) n.clip = u[dn]; let t = 0; const k = HH(n.y), f = S.every(() => { t++; n.alpha = Math.max(0, 1 - Math.max(0, t - 30) / 110); if (t % 7 === 0 && t < 140) S.fx('x2_core', 'fx_smoke', { x: n.x + (Math.random() - 0.5) * k * 1.3, y: n.y - Math.random() * k * 1.8, size: k * (0.8 + Math.random() * 0.7), by: 'w', tpf: 5, a: 0.75, tint: '30,20,36' }); if (t > 150) { S.off(f); n.x = -9999; nx(); } }); },
        '@pale': (a, nx) => { const n = N(a[0]); if (n) { let t = 0; const f = S.every(() => { t++; n.alpha = n._pa = 1 + (a[1] - 1) * Math.min(1, t / 80); if (t >= 80) { S.off(f); S.every(() => { n.alpha = a[1]; }); } }); } nx(); },
        '@beam': (a, nx) => { const k = HH(a[1]), o = { x: a[0], y: a[1] - k * 0.6, r: 1.6, a: 1, p: 0 }; lamp(S, o); S.fx('b_kyubi_h', 'kh_pillar', { x: a[0], y: a[1] + 6, size: k * 3.4, by: 'h', anc: 'b', tpf: 6, loop: 1, add: 1, a: 0.85, tint: '255,246,220' }); nx(); },
        '@shatter': (a, nx) => { const o = OB[a[0]]; if (o) { S.fx('b_kyubi_h', 'kh_burst', { x: o.x, y: o.y - 10, size: HH(o.y) * 2.2, by: 'w', tpf: 4, add: 1, tint: '255,240,200' }); o.off = 1; } H.face = 1; nx(); },
        '@burst': (a, nx) => { for (let i = 0; i < 16; i++) S.later(i * 3, () => { const th = Math.PI * (1.08 + 0.84 * i / 15), q = { x: a[0], y: a[1], r: 0.55, a: 1, p: i }, x1 = a[0] + Math.cos(th) * 620, y1 = a[1] + Math.sin(th) * 330; lamp(S, q); let t = 0; const f = S.every(() => { t++; const u = ease(Math.min(1, t / 110)); q.x = a[0] + (x1 - a[0]) * u; q.y = a[1] + (y1 - a[1]) * u; if (t > 80) q.r *= 0.97; if (t > 170) { S.off(f); q.off = 1; } }); }); S.later(110, nx); },
        '@shake': (a, nx) => { SC.shake = Math.max(SC.shake || 0, a[0]); nx(); }, '@flash': (a, nx) => { G.flash = 8; nx(); },
        '@roar': (a, nx) => { const n = N(a[0]); clip(n, /roar/, 90); SC.shake = 4; S.later(70, nx); }, '@bub': (a, nx) => { const h = P[a[0]]; if (h) S.bub(h, a.slice(1).join(' '), 120); nx(); },
        '@fix': (a, nx) => { const n = N(a[0]); if (!n) return nx(); const r0 = n.rot || 0; let t = 0; const f = S.every(() => { t++; n.rot = r0 * (1 - ease(Math.min(1, t / 34))); if (t >= 34) { S.off(f); delete n.rot; S.later(10, nx); } }); },
        '@splash': (a, nx) => { const n = N(a[0]), k = HH(n.y); S.fx('b_shuten', 'shuten_splash', { x: n.x + 10, y: n.y - k * 0.7, size: k * 1.1, by: 'w', tpf: 5, a: 0.95 }); S.later(20, nx); } };
      const say1 = ([w, t]) => (w === '' ? G.FN.nar(t) : w[0] === '#' ? { who: (P[w.slice(1)] && NM[w.slice(1)]) || '', text: t } : G.FN.say(w, t));
      const run = i => { if (over || !S.on) return; if (i >= L.length) return S.later(36, end); const r = L[i]; if (r[0] && r[0][0] === '@') { const f = ACT[r[0]]; if (!f) { console.warn('end', r[0]); return run(i + 1); } return f(r.slice(1), () => run(i + 1)); } const B = []; while (i < L.length && !(L[i][0] && L[i][0][0] === '@')) B.push(say1(L[i++])); CN.mine = 1; S.say(B, () => run(i)); CN.mine = 0; };
      const end = () => { CN.vt = 1; S.later(34, () => { S.cam(); S.end(); fin(); }); };
      CN.skip = () => { if (over) return; CN.skip = null; CN.vt = 1; G.DLG.list = null; G.DLG.choice = null; if (G.IN.stick && G.IN.stick.id === -1) G.IN.stick = null; S.later(30, () => { S.cam(); S.end(); fin(); }); };
      let w9 = 0; const go = () => { if (over) return; if (!ready() && w9++ < 600) return S.later(1, go);
        S.later(8, () => { CN.vt = 0; CN.label = st.n; CN.lt = 0; if (SC.snapCam) SC.snapCam(); S.later(46, () => run(0)); }); }; go(); }); }
  /* ---------- 換圖：全黑的時候換，到了才演 ---------- */
  const pre = st => { if (st) for (const w of st.who) if (w[1] === 'w' && ok(w[0])) G.ANIM.load(w[4]).catch(() => {}); };   /* 下一段的人先載好 */
  function to(st, done, nx) { pre(st); pre(nx); CN.vt = 1; CN.label = ''; const at = st.hero ? [st.hero[0], st.hero[1]] : [st.cam[0], st.cam[1] + 60], arr = () => { let n = 0; CN.wait = () => { if (SC.id !== st.m || SC.trans || !SC.img) return; if (++n < 10) return; CN.wait = null; stage(st, done); }; };
    if (SC.id === st.m && !SC.trans) return arr(); CN.v = 1; SC.trans = { t: 0, to: st.m, at }; arr(); }
  /* ---------- 整段 ---------- */
  /* 先演高台 → 第 1 張插畫（雨停之後：前兩張）→ 各地 → 其餘插畫 → 名單 */
  E.begin = (kind, done) => { const k = F().endBreak ? 'break' : kind, L = TB[k].filter(s => ok(s.if)), set = E.setOf(kind), n1 = k === 'break' ? 2 : 1; Object.assign(CN, { on: true, v: 0, vt: 1, k, label: '', i: 0 }); G.DLG.list = null; G.DLG.choice = null; if (G.BANTER) G.BANTER.cur = null; E.preload(set);
    const tour = i => { CN.i = i; if (i >= L.length) { const R = set.slice(n1), dm = R.indexOf('doma_01'); if (dm > 0) R.unshift(...R.splice(dm, 1));   /* 道滿那張先播：最後停在神社 */ return E.play(kind, { set: R, from: n1, talk: 1, cb: fin }); } to(L[i], () => tour(i + 1), L[i + 1]); };
    const fin = () => { CN.on = false; CN.v = CN.vt = 0; CN.noHero = false; done && done(); };
    to(L[0], () => E.play(kind, { set: set.slice(0, n1), from: 0, nocred: 1, talk: 1, cb: () => { G.mode = 'play'; CN.v = CN.vt = 1; tour(1); } }), L[1]); };
  /* 終章「神州大陸」的尾聲：夏祭 → 各地 → 夏祭 → 煙火插畫（小雪不在的結局：雨裡的鳥居）→ 名單 */
  const CRSZ = ['終章　神州大陸', '', '— 劇情 —', '蒼真・小雪・白丸', '颯・葛葉・茨木童子・汐音', '源賴光・建御雷・役小角', '', '— 海的另一邊 —', '黎鳶・黎素心', '洛千機・李長歌・柳三娘', '昭寧公主・裴文正', '姜芷・蒙驍・屠剛', '女媧・伏羲・凌寒仙子', '壺公・禽小鈴・墨守', '', '— 以及所有替別人記得的人 —', '', '感謝遊玩'];
  E.beginSz = done => { const L = TB.sz.filter(s => ok(s.if)), n = ok('here=xue') ? 'true_03' : 'storm_02'; Object.assign(CN, { on: true, v: 0, vt: 1, k: 'sz', label: '', i: 0 }); G.DLG.list = null; G.DLG.choice = null; if (G.BANTER) G.BANTER.cur = null; E.preload([n]);
    const fin = () => { CN.on = false; CN.v = CN.vt = 0; CN.noHero = false; done && done(); }, tour = i => { CN.i = i; if (i >= L.length) return E.play('true', { set: [n], from: 1, talk: 1, art: { true_03: 'sz_end', storm_02: 'sz_end_w' }, cap: { true_03: '煙火，一朵一朵，開在河面上。', storm_02: '那天晚上，他還是帶了兩副碗筷回家。' }, cred: CRSZ, fin: 1, cb: fin }); to(L[i], () => tour(i + 1), L[i + 1]); }; tour(0); };
  E.beginAt = (kind, i) => { const k = kind === 'break' ? 'break' : kind, L = TB[k].filter(s => ok(s.if)); Object.assign(CN, { on: true, v: 1, vt: 1, k, label: '', i }); to(L[i], () => { CN.on = false; CN.v = CN.vt = 0; CN.noHero = false; }); return L.length; };   /* 測試用：只演第 i 段 */
  /* ---------- 每格、畫面 ---------- */
  const PILL = () => ({ x: G.LW - 76 - G.SAFE.r, y: 10 + G.SAFE.t, w: 64, h: 26 });
  E.cineStep = () => { if (!CN.on) return; CN.v += Math.max(-1 / 26, Math.min(1 / 22, CN.vt - CN.v)); if (CN.lt < 400) CN.lt++; if (CN.wait) CN.wait(); G.EV && (G.EV.cool = 99); if (G.BANTER) G.BANTER.cur = null; };
  /* under＝世界上面、對話框下面：壓黑、地名；over＝最上面：跳過 */
  E.cineUnder = () => { if (!CN.on) return; if (CN.v > 0.003) { ctx.fillStyle = 'rgba(6,5,8,' + Math.min(1, CN.v).toFixed(3) + ')'; ctx.fillRect(0, 0, G.LW, G.LH); }
    if (CN.label && CN.lt > 8 && CN.lt < 250) { const a = Math.min(1, (CN.lt - 8) / 30, (250 - CN.lt) / 50) * (1 - CN.v), w = Math.max(150, CN.label.length * 30 + 60); ctx.save(); ctx.globalAlpha = a; if (G.SUMI && G.SUMI.panel) G.SUMI.panel(G.LW / 2 - w / 2, G.LH * 0.1, w, 40, 30); G.txt(CN.label, G.LW / 2, G.LH * 0.1 + 20, 21, '#F3E0B4', 'center', G.FONT_S, 900); ctx.restore(); } };
  E.cineOver = () => { if (!CN.on || !CN.skip || CN.vt > 0.5) return; const b = PILL(); ctx.save(); ctx.globalAlpha = 0.78; ctx.fillStyle = 'rgba(20,16,14,.72)'; G.rr(b.x, b.y, b.w, b.h, 13); ctx.fill(); ctx.restore(); G.txt('跳過', b.x + b.w / 2, b.y + b.h / 2 + 0.5, 12.5, '#F3E7C8', 'center', G.FONT_S, 800); };
  E.cineTap = p => { if (!CN.on || G.mode !== 'play') return false; const b = PILL(); if (CN.skip && p.x >= b.x - 8 && p.y <= b.y + b.h + 10) { CN.skip(); return true; } return !G.DLG.active(); };   /* 沒有對話的時候，點畫面不會動到別的東西 */
}));

/* ■ 74_endui
 * 說明    : 選單「地圖 › 結局走向」頁＋頭目委託計入人妖羈絆。
 *           ・頂部天氣圖示＝目前走向：晴（真）／雨（暴雨）／霧（無名），不寫結局名。
 *           ・三條數值：小雪好感（門檻 6）、人妖羈絆（≥2 晴、≤−2 雨）、心結（門檻 2）；每條下面列來源：
 *             做過的打勾、選了反方向的打叉、還沒到的章節只顯示「？　第 N 章」不劇透。
 *           ・善良妖怪：各頭目委託是否完成、在妖怪村交談次數（收集用，不影響結局）。
 *           ・頭目委託：完成 4 件人妖羈絆 +1，最多 +2（妖怪村可重複委託不算）。
 *           ・第 12 章第一次進立約殿時提醒一次目前走向。
 * 依賴    : 54_story_c（Q.bond／Q.xue／Q.choice）、08_menu（M.PAGE、M.ui）、17_menu2（結局走向分組）、52_hub（HUB.cur）。
 */
G.MOD(760, '74_endui', (function () {
  'use strict';
  const Q = G.QST, M = G.MENU, ctx = G.ctx, F = G.FN.flags; if (!Q || !M) return;
  const BOSSQ = () => Q.L.filter(q => q.boss);
  const bossBonus = () => Math.min(2, Math.floor(BOSSQ().filter(q => Q.isDone(q.id)).length / 4));
  const b0 = Q.bond; Q.bond = () => b0() + bossBonus();
  const D = G.FN.isDone, CHC = G.FN.choice, cur = () => Math.min(12, G.HUB.cur());
  function state() { const bond = Q.bond(), xue = Q.xue(), heart = ['c9_s_hayate', 'c10_s_shion'].filter(D).length + (CHC('c6_confess') === 'confess' ? 1 : 0);
    return { bond, xue, heart, end: xue >= 6 && bond >= 2 && heart >= 2 ? 'true' : bond <= -2 ? 'storm' : 'nameless' }; }
  G.ENDSTATE = state;
  /* 來源清單：[章, 名稱, 狀態 'ok'|'no'|'wait', 加減] */
  const ch = (k, ok, c, name, v) => { const x = CHC(k); return [c, name, x ? (x === ok ? 'ok' : 'no') : 'wait', v]; };
  const qd = (id, c, name, v) => [c, name, D(id) ? 'ok' : 'wait', v];
  function src() { return {
    xue: [ch('c6_confess', 'confess', 6, '試煉中承認過錯', '+2'), qd('c7_s_xue', 7, '陪小雪逛城', '+2'), qd('c9_s_song', 9, '八絃的歌', '+1'), [10, '海邊：替她拒絕或讓她自己說', CHC('c10_xue') ? 'ok' : 'wait', '+2'], qd('c11_s_relic', 11, '遺物匣', '+1')],
    bond: [ch('c2_stone', 'kappa', 2, '封印石的去向', '±1'), ch('c5_truth', 'truth', 5, '守爐人的真相', '±1'), ch('c8_feast', 'peace', 8, '鬼宴', '±1'), ch('c9_spider', 'spare', 9, '土蜘蛛的處置', '±1'), ch('c10_tide', 'refuse', 10, '潮汐的代價', '±1'),
      [1, '頭目委託 ' + BOSSQ().filter(q => D(q.id)).length + '／' + BOSSQ().length + '（每 4 件 +1）', bossBonus() >= 2 ? 'ok' : bossBonus() ? 'half' : 'wait', '+' + bossBonus()]],
    heart: [qd('c9_s_hayate', 9, '颯的心事', '+1'), qd('c10_s_shion', 10, '汐音的心事', '+1'), ch('c6_confess', 'confess', 6, '試煉中承認過錯', '+1')] }; }
  /* 天氣圖示 */
  function weather(x, y, r, k) { ctx.save(); ctx.translate(x, y);
    if (k === 'true') { ctx.fillStyle = '#f3c75a'; ctx.beginPath(); ctx.arc(0, 0, r * 0.45, 0, 6.283); ctx.fill(); ctx.strokeStyle = '#f3c75a'; ctx.lineWidth = 2.5; for (let i = 0; i < 8; i++) { const a = i * 0.785; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62); ctx.lineTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9); ctx.stroke(); } }
    else { ctx.fillStyle = k === 'storm' ? '#7d8796' : '#b9b4ac'; for (const [cx, cy, rr] of [[-r * 0.3, 0, r * 0.38], [r * 0.15, -r * 0.18, r * 0.45], [r * 0.45, r * 0.05, r * 0.32]]) { ctx.beginPath(); ctx.arc(cx, cy, rr, 0, 6.283); ctx.fill(); }
      if (k === 'storm') { ctx.strokeStyle = '#6fb0f0'; ctx.lineWidth = 2; for (let i = 0; i < 4; i++) { const sx = -r * 0.45 + i * r * 0.3; ctx.beginPath(); ctx.moveTo(sx, r * 0.45); ctx.lineTo(sx - r * 0.1, r * 0.8); ctx.stroke(); } }
      else { ctx.strokeStyle = 'rgba(230,226,218,.8)'; ctx.lineWidth = 3; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-r * 0.7, r * (0.45 + i * 0.18)); ctx.lineTo(r * 0.7, r * (0.45 + i * 0.18)); ctx.stroke(); } } }
    ctx.restore(); }
  const WN = { true: '晴', storm: '雨', nameless: '霧' };
  const VIL = [['c1_b_patrol', '鎌鼬長兄'], ['c2_b_mud', '河童大將'], ['c3_b_gift', '九尾'], ['c4_b_guard', '雷獸'], ['c6_b_sword', '須佐之男'], ['c7_b_pages', '長壁姬'], ['c8_b_sake', '酒吞童子'], ['c10_b_fest', '綿津見']];
  /* r3.166.0：改成行旅繪圖同款和紙面板——天候卡＋各好感度＋寶珠碎片＋妖怪之友；提示只寫章數，不寫說明文字 */
  const PAPER = '#e8dcc2', PAPER2 = '#d6c7a6', INK = '#2a1d16', INK2 = '#5b4636', SHU = '#b8322a', WOOD = '#5a3e28';
  const NUM = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
  const ST_COL = { ok: '#3f7a3a', no: SHU, half: '#b8862a', wait: 'rgba(91,70,54,.35)' };
  function chip(x, y, c, st) { const t = NUM[c] || c, w = (t.length > 1 ? 26 : 19) * G.FS(), hh = 19 * G.FS(); ctx.fillStyle = st === 'wait' ? 'rgba(255,250,238,.55)' : ST_COL[st];
    G.rr(x, y, w, hh, 4); ctx.fill(); if (st === 'wait') { ctx.strokeStyle = ST_COL.wait; ctx.lineWidth = 1; G.rr(x + .5, y + .5, w - 1, hh - 1, 4); ctx.stroke(); }
    G.txt(t, x + w / 2, y + hh / 2 + 1, 10, st === 'wait' ? INK2 : '#fbf4e6', 'center', G.FONT_S, 900); return w + 5; }
  function sec(x, y, w, t) { G.txt(t, x, y, 14, INK, 'left', G.FONT_S, 900); ctx.font = `900 ${14 * G.FS()}px ${G.FONT_S}`; const tw = ctx.measureText(t).width;
    ctx.strokeStyle = 'rgba(107,74,44,.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + tw + 10, y); ctx.lineTo(x + w, y); ctx.stroke(); }
  function card(x, y, w, h) { ctx.fillStyle = 'rgba(255,250,238,.5)'; G.rr(x, y, w, h, 6); ctx.fill(); ctx.strokeStyle = 'rgba(107,74,44,.45)'; ctx.lineWidth = 1; G.rr(x + .5, y + .5, w - 1, h - 1, 6); ctx.stroke(); }
  function bar(x, y, w, v, lo, hi, marks) { const t = Math.max(0, Math.min(1, (v - lo) / (hi - lo))); ctx.fillStyle = 'rgba(91,70,54,.18)'; G.rr(x, y, w, 7, 3.5); ctx.fill();
    if (lo < 0) { const z = x + w * (-lo) / (hi - lo), vx = x + w * t; ctx.fillStyle = v >= 0 ? '#c99a3a' : '#6d7f96'; G.rr(Math.min(z, vx), y, Math.max(3, Math.abs(vx - z)), 7, 3.5); ctx.fill(); }
    else { ctx.fillStyle = '#c99a3a'; G.rr(x, y, Math.max(7, w * t), 7, 3.5); ctx.fill(); }
    for (const [mv, col] of marks) { const mx = x + w * (mv - lo) / (hi - lo); ctx.fillStyle = col; ctx.fillRect(mx - 1, y - 4, 2, 15); } }
  function fate(x, y, w, h) { const { scrollArea, clip } = M.ui, s = state(), S = src(), fs = G.FS(), c = cur();
    const pg = ctx.createLinearGradient(x, y, x, y + h); pg.addColorStop(0, PAPER); pg.addColorStop(1, PAPER2); ctx.fillStyle = pg; G.rr(x, y, w, h, 8); ctx.fill();
    ctx.strokeStyle = '#6b4a2c'; ctx.lineWidth = 3; G.rr(x + 1.5, y + 1.5, w - 3, h - 3, 8); ctx.stroke(); ctx.strokeStyle = 'rgba(107,74,44,.35)'; ctx.lineWidth = 1; G.rr(x + 7.5, y + 7.5, w - 15, h - 15, 5); ctx.stroke();
    const pad = 16, X = x + pad, W = w - pad * 2, off = scrollArea('fate', x, y + 9, w, h - 18, M._fateH || 900); clip(x, y + 9, w, h - 18); let yy = y + 14 + off; const y0 = yy;
    /* 天候卡＋寶珠碎片 */
    const ch = 118 * fs, cw = Math.min(210 * fs, W * 0.34); card(X, yy, cw, ch);
    const sky = ctx.createLinearGradient(X, yy, X, yy + ch); sky.addColorStop(0, s.end === 'true' ? 'rgba(120,170,220,.35)' : s.end === 'storm' ? 'rgba(60,70,90,.35)' : 'rgba(190,190,185,.35)'); sky.addColorStop(1, 'rgba(255,250,238,0)');
    ctx.fillStyle = sky; G.rr(X + 1, yy + 1, cw - 2, ch - 2, 6); ctx.fill(); weather(X + cw * 0.36, yy + ch * 0.48, 34 * fs, s.end);
    G.txt(WN[s.end], X + cw * 0.74, yy + ch * 0.46, 34, INK, 'center', G.FONT_S, 900); G.txt('天　候', X + cw * 0.74, yy + ch * 0.78, 10, INK2, 'center', G.FONT_S, 900);
    ctx.fillStyle = SHU; G.rr(X + cw - 22, yy + 8, 14, 14, 3); ctx.fill();
    if (G.SHARD) { const sx = X + cw + 12, sw = W - cw - 12; card(sx, yy, sw, ch); G.txt('寶珠之玉', sx + 12, yy + 18 * fs, 13, INK, 'left', G.FONT_S, 900);
      const z = G.SHARD.count(); G.txt('守 ' + z.safe + '　獻 ' + z.given + '　奪 ' + z.stolen, sx + sw - 12, yy + 18 * fs, 11, z.majin ? SHU : INK2, 'right', G.FONT, 800);
      const n = 12, gap = 5, pw = Math.min(40 * fs, (sw - 24 - gap * (n - 1)) / n), py = yy + 40 * fs;
      for (let i = 1; i <= n; i++) { const k = G.SHARD.shardOf(i), px = sx + 12 + (i - 1) * (pw + gap), cx = px + pw / 2, cy = py + pw * 0.55, r = pw * 0.36;
        const J = G.SHARD.JW && G.SHARD.JW[i], AFX = G.AFX, rc = G.JW && G.JW.get(i), drawn = J && AFX && (k === 'stolen' ? AFX.fr('x2_obj', 'obj_talisman_black', 0, cx, cy, { size: r * 2.7, by: 'w', ang: -Math.PI / 2 }) : AFX.fr('x2_ling', 'fx_magatama', 0, cx, cy, { size: r * 2.4, tint: k === 'given' ? '90,130,220' : k ? J.col : '150,140,130', a: k ? 1 : 0.3 }));   /* r3.238.0：手繪勾玉／黑符 */
        if (!drawn) { ctx.fillStyle = k === 'safe' ? '#4a86c0' : k === 'given' ? '#c99a3a' : k === 'stolen' ? SHU : 'rgba(91,70,54,.14)'; ctx.beginPath(); ctx.moveTo(cx, cy - r * 1.25); ctx.lineTo(cx + r, cy); ctx.lineTo(cx, cy + r * 1.25); ctx.lineTo(cx - r, cy); ctx.closePath(); ctx.fill(); }
        if (rc && rc.rec) { ctx.strokeStyle = '#c99a3a'; ctx.lineWidth = 1.5; G.rr(px + 1, cy - r * 1.4, pw - 2, r * 2.8, 4); ctx.stroke(); }
        G.txt(J ? J.k : NUM[i], cx, py + pw * 1.35 + 6, 9, i <= c ? INK2 : 'rgba(91,70,54,.4)', 'center', G.FONT_S, 900); }
      const by2 = yy + ch - 22 * fs, bw2 = sw - 24; bar(sx + 12, by2, bw2, Math.min(G.SHARD.TH, z.stolen), 0, G.SHARD.TH + 1, [[G.SHARD.TH, SHU]]); }
    yy += ch + 18;
    /* 三條好感 */
    sec(X, yy, W, '羈絆'); yy += 16;
    const rows = [['小雪好感', s.xue, 0, 10, [[6, SHU]], S.xue], ['人妖羈絆', s.bond, -7, 7, [[-2, '#6d7f96'], [2, SHU]], S.bond], ['心結（真結局 3 取 2）', s.heart, 0, 3, [[2, SHU]], S.heart]];
    { const HL = (G.HEART && G.HEART.L) || []; if (HL.length) rows.push(['八人心事（二周目）', HL.filter(h => D(h.qid)).length, 0, HL.length, [[HL.length, SHU]], HL.map(h => [+((Q.by[h.qid] && Q.by[h.qid].ch) || 12), h.who, D(h.qid) ? 'ok' : 'wait', '+1'])]); }   /* r3.713.0：兩套門檻分開看 */
    const n3 = W > 480 ? 3 : 1, gw = (W - (n3 - 1) * 10) / n3, rh = 84 * fs;
    rows.forEach(([t, v, lo, hi, mk, list], i) => { const gx = X + (i % n3) * (gw + 10), gy = yy + Math.floor(i / n3) * (rh + 10); card(gx, gy, gw, rh);
      G.txt(t, gx + 12, gy + 18 * fs, 13, INK, 'left', G.FONT_S, 900); G.txt((v > 0 && lo < 0 ? '+' : '') + v, gx + gw - 12, gy + 18 * fs, 16, INK, 'right', G.FONT_S, 900);
      bar(gx + 12, gy + 34 * fs, gw - 24, v, lo, hi, mk); let cx = gx + 12; const seen = {};
      for (const [cc, , st] of list) { const k = cc + st; if (seen[k]) continue; seen[k] = 1; if (cx > gx + gw - 30) break; cx += chip(cx, gy + rh - 28 * fs, cc, st === 'wait' && cc > c ? 'wait' : st); } });
    yy += Math.ceil(rows.length / n3) * (rh + 10) + 8;
    /* 妖怪之友 */
    sec(X, yy, W, '妖怪之友'); yy += 16;
    const YA = G.YAFF, list = VIL.map(([q, nm]) => [q, nm, +q.slice(1, q.indexOf('_'))]).concat([['oni', '鬼族', 12]]), cols = W > 480 ? 3 : 2, yw = (W - (cols - 1) * 10) / cols, yh = 54 * fs;
    list.forEach(([q, nm, cc], i) => { const gx = X + (i % cols) * (yw + 10), gy = yy + Math.floor(i / cols) * (yh + 8), oni = q === 'oni', met = oni ? !!F().oniFriend : D(q), known = met || cc <= c;
      card(gx, gy, yw, yh); ctx.fillStyle = met ? WOOD : 'rgba(91,70,54,.25)'; ctx.beginPath(); ctx.arc(gx + 24, gy + yh / 2, 15, 0, 6.283); ctx.fill();
      G.txt(known ? nm[0] : '？', gx + 24, gy + yh / 2 + 1, 13, '#fbeee0', 'center', G.FONT_S, 900);
      G.txt(known ? nm : '？？？', gx + 46, gy + yh * 0.34, 12, met ? INK : INK2, 'left', G.FONT_S, 900);
      if (oni) G.txt(met ? '並肩出陣' : '', gx + 46, gy + yh * 0.72, 10, '#3f7a3a', 'left', G.FONT, 800);
      else if (met && YA) { const a = YA.aff(nm), lv = YA.lvOf(a), nx = [5, 15, 30][lv] || 30, pv = [0, 5, 15, 30][lv];
        for (let k = 0; k < 3; k++) { const hx = gx + 50 + k * 13, hy = gy + yh * 0.7; ctx.fillStyle = k < lv ? SHU : 'rgba(91,70,54,.2)'; ctx.beginPath(); ctx.moveTo(hx, hy - 5); ctx.lineTo(hx + 5, hy); ctx.lineTo(hx, hy + 5); ctx.lineTo(hx - 5, hy); ctx.fill(); }
        if (lv < 3) bar(gx + 92, gy + yh * 0.7 - 3, Math.max(20, yw - 104 - 30), a - pv, 0, nx - pv, []); }
      chip(gx + yw - (NUM[cc].length > 1 ? 31 : 24) * fs, gy + 7, cc, met ? 'ok' : 'wait'); });
    yy += Math.ceil(list.length / cols) * (yh + 8) + 8; M._fateH = yy - y0 + 10; ctx.restore(); }
  G.FATE = { draw: fate, state, X: { src, cur, weather, VIL } };   /* r3.827.0：X 給水墨結局走向（447）用 */
  /* 第 12 章第一次進立約殿：提醒一次 */
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en0(id); if (id === 'W_R12_04' && !F().endHint) { F().endHint = 1; G.SAVE.markDirty(); const s = state(); G.STORY.later(140, () => G.UI.banner('目前走向：' + WN[s.end], '')); } };
}));
