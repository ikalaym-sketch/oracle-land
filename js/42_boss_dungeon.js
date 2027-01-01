/* ==========================================================================
 * 神諭之地 — 42_boss_dungeon.js
 * 版本    : r3.885.0  (2027-01-01)　所有人都會走動、開場不再衝到面前、名牌跟人不重疊、頭目兩段狂暴與免疫冰凍、招式警戒重做、全部招式音效與擊退、留守夥伴、神社守城戰、五個小任務
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 副本頭目、小頭目、隱藏王、試煉石
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *            280　28_trial
 *            420　42_boss_susanoo
 *            430　43_boss_seimei
 *            440　44_boss_ezo
 *            450　45_boss_mini
 *            460　46_boss_hidden
 *            730　71_dungeon
 * ========================================================================== */

/* ■ 28_trial
 * 說明    : 神社後山（hub_mountain）試煉石：列出全部小頭目試煉與隱藏王試煉、解鎖條件；
 *           頭目逐隻接入前一律灰階「未開放」，接好的頭目在 OPEN 加上即可開放。
 * 說明    : ・後山由神社東側過橋抵達；磐座前方 70 範圍內出現「試煉石」互動。
 *           ・頁面借用選單框架（M.trial 有值時改畫試煉頁）。
 * 依賴    : 08_menu／17_menu2（M.ui）、04_ui（G.UI.near）、06_story（G.STORY.step）、26_boss、46_boss_hidden、47_partner。
 */
G.MOD(280, '28_trial', (function () {
  'use strict';
  const ctx = G.ctx, M = G.MENU;
  /* [代號, 名稱, 類別, 解鎖條件, 說明, 頭目代號, 解鎖旗標, 建議等級] */
  const LIST = G.DATA['28_trial'].LIST;
  const F = G.FN.flags, OPEN = {};
  /* r3.54.0：專屬試煉場、藏寶圖碎片 */
  const ARENA = { komakin: 'A_TRIAL_YATA', kinhannya: 'A_TRIAL_YASAKANI', akaorochi: 'A_TRIAL_KUSANAGI', katashiro: 'A_HID_KATASHIRO', chigaeshi: 'A_HID_CHIGAESHI',
    yorimitsu: 'A_HID_YORIMITSU', owl: 'A_HID_OWL', takemikazuchi: 'A_HID_TAKEMI', enno: 'A_HID_ENNO' };   // r3.59.0：4 位隱藏王借副本最深處當試煉場（場景由 98_explore 複製）
  const JG = { komakin: ['yata', 3, '八咫鏡'], kinhannya: ['yasakani', 4, '八尺瓊勾玉'], akaorochi: ['kusanagi', 6, '草薙劍'] };
  const frags = k => [1, 2, 3].filter(i => F()['tmap_' + k + '_' + i]).length;
  const fragOk = r => !JG[r[0]] || !!F()['trial_' + r[0]] || frags(JG[r[0]][0]) >= 3;
  const isOpen0 = r => !!(G.BOSS && G.BOSS.DEF[r[5]]) && (!!F()[r[6]] || !!OPEN[r[0]]);   // OPEN：測試用強制開放
  const isOpen = r => isOpen0(r) && fragOk(r);
  /* r3.647.0：三態——0 隱藏（不列出）／1 傳聞（？？？＋線索）／2 開放。聽到傳聞 = flags.trh_<代號> */
  const RUM = {   /* [聽到傳聞的條件, 傳聞台詞, 清單上的線索] */
    komakin: [f => f.boss_W_R03_07, '狐路的老人說，八咫鏡從前有一對金色狛犬守著。……後山的磐座，最近夜裡會映出鏡光。', '磐座裡映出鏡光。'],
    kinhannya: [f => f.boss_W_R04_07, '雷原那邊在傳，八尺瓊勾玉旁守著一張金色的般若面。……後山的石頭裡，聽得到勾玉碰撞的聲音。', '石裡傳來勾玉碰撞的聲音。'],
    akaorochi: [f => f.boss_W_R06_07, '八岐大蛇倒下那天，有人看見一條赤色的蛇鑽進了後山。……牠盤著的，好像是一把劍。', '赤色的蛇影盤著一把劍。'],
    yorimitsu: [f => f.boss_D_FUJI_04, '富士山下的人說，義經倒下那晚，樹海裡走出一個斬鬼的武者，一路往神社的方向去了。', '有人在等一場不帶殺意的試刀。'],
    owl: [f => f.boss_D_EZO_04, '蝦夷的獵人說，熊靈睡下之後，雪原上空多了一雙不眨的眼睛。……後山的磐座上落了一根白羽。', '磐座上落著一根白羽。'],
    takemikazuchi: [f => f.boss_D_SKY_04, '天空浮島落下的最後一道雷，打在後山的磐座上，到現在還沒散。……那不是普通的雷。', '磐座上的雷，一直沒有散。'],
    enno: [f => f.boss_D_IZUMO_04, '出雲的巫女說，晴明敗了以後，有個帶著兩隻鬼的少女修驗者，往後山的方向去了。', '錫杖聲在山裡迴盪。'],
    katashiro: [f => f.boss_W_R12_06, '（夢裡，紙人在磐座前一張一張站起來，對著你行禮……）', '紙人在夢裡行禮。'],
    chigaeshi: [f => f.boss_W_R12_06, '（夢的最後，一塊大石在黑暗中低語：「門，還沒有關緊。」）', '大石在夢裡低語。']
  };
  const heard = r => !!F()['trh_' + r[0]] || !!F()['trial_' + r[0]] || !!OPEN[r[0]] || !!(G.PARTNER && G.PARTNER.REC[r[0]] && G.PARTNER.joined(r[0]));
  const stOf = r => !heard(r) ? 0 : isOpen(r) ? 2 : 1;
  const vis = () => LIST.filter(r => stOf(r) > 0);
  /* 開打：在後山磐座前 */
  function fight(r) { const B = G.BOSS, D = B.DEF[r[5]], p0 = stand() || [G.H.x, G.H.y]; M.close();
    const ar = ARENA[r[0]]; if (ar && G.D.scenes[ar] && G.SC.id !== ar) { T.pend = r; G.SAVE.data.qret = G.SC.id; G.HUB.travel(0, '試煉石亮起，光把你們帶往「' + G.D.scenes[ar].name + '」……', [], ar); return; }
    const lv = Math.max(r[7], G.RPG.d().lv || 1) + 2, want = G.SC.id; G.UI.toast('試煉開始……');
    Promise.all([B.load(r[5]), G.ASSET.enemies(D.foes || [])]).then(() => { if (G.SC.id !== want) return; const p = G.SC.snap(p0[0] + 220, p0[1], 'open', 300) || [p0[0] + 220, p0[1]];
      B.start(r[5], { x: p[0], y: p[1], lv, sub: '試煉・' + r[2], onWin: () => { const first = !F()['trial_' + r[0]]; F()['trial_' + r[0]] = 1; G.SAVE.markDirty(); G.UI.banner(first ? '試煉達成' : '再次達成', r[1]); if (r[2] === '隱藏王' && G.PARTNER) setTimeout(() => G.PARTNER.after(r[0]), 900); } }); }, e => { console.warn(e); G.UI.toast('試煉載入失敗'); }); }
  const T = G.TRIAL = { sel: 0, LIST, OPEN, ARENA, JG, RUM, stOf, vis, frags, fight: k => fight(LIST.find(r => r[0] === k)), open() { T.sel = 0; T.tab = ''; M.trial = 1; M.show(); } };
  const close0 = M.close.bind(M); M.close = function () { M.trial = 0; close0(); };

  const draw0 = M.draw;
  /* r3.827.0：畫面改水墨（447 IP.trial） */
  const SEC = [['god', '三神器守護', r => !!JG[r[0]]], ['hid', '隱藏頭目', r => !JG[r[0]]]]; T.X = { SEC, JG, RUM, isOpen, isOpen0 };
  M.draw = function () { if (!M.trial) return draw0(); G.INKP.frame(G.INKP.trial); };

  /* 磐座互動與光點 */
  const stand = () => { const n = G.SC.def && G.SC.def.nodes; return n && n.stone_stand; };
  const st0 = G.STORY.step.bind(G.STORY);
  G.STORY.step = function () { st0(); if (G.SC.id !== 'hub_mountain') return; const p = stand(); if (!p) return;
    if (Math.hypot(G.H.x - p[0], (G.H.y - p[1]) * 1.6) < 70 && !(G.UI.near && G.UI.near.label === '試煉石')) G.UI.near = { label: '試煉石', kind: 'look', run: () => T.open() }; };
  const loot0 = G.drawLoot; G.drawLoot = function (Z) { loot0(Z); if (G.SC.id !== 'hub_mountain') return; const p = stand(); if (!p) return;
    const a = 0.3 + 0.15 * Math.sin(G.t * 0.05); ctx.save(); ctx.translate(p[0], p[1]); ctx.scale(1, 0.3); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 70); g.addColorStop(0, `rgba(190,160,255,${a})`); g.addColorStop(1, 'rgba(190,160,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 70, 0, 6.283); ctx.fill(); ctx.restore(); };   /* r3.109.0：外框橢圓線改柔光，石碑圖由 137_props 畫 */
  /* r3.54.0：進試煉場開打；藏寶圖碎片放在章節地圖 */
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en0(id);
    if (T.pend && ARENA[T.pend[0]] === id) { const r = T.pend; T.pend = null; G.STORY.later(70, () => { if (G.SC.id === id) fight(r); }); }
    G.STORY.later(30, () => placeFrags(id)); };
  function placeFrags(id) { if (G.SC.id !== id || !G.HUB || !G.HUB.marks || !G.WORLD) return;
    for (const r of LIST) { const jg = JG[r[0]]; if (!jg || !isOpen0(r) || F()['trial_' + r[0]]) continue; const L = (G.WORLD.chapters[jg[1]] || []).filter(m => !(G.D.scenes[m] || {}).town), i = L.indexOf(id); if (i < 1 || i > 3) continue;
      const key = 'tmap_' + jg[0] + '_' + i; if (F()[key] || G.HUB.marks.some(m => m.id === key)) continue;
      const c = (G.SC.def.nodes && G.SC.def.nodes.center) || [G.SC.def.w / 2, G.SC.def.h * 0.6], p = (G.SC.snap && G.SC.snap(c[0] + [0, -320, 300, 120][i], c[1] + [0, 20, -10, 30][i], 'open', 260)) || c;
      G.HUB.marks.push({ id: key, tmap: 1, x: p[0], y: p[1], label: '發光的紙片', kind: 'look', main: false, run: () => { F()[key] = 1; G.SAVE.markDirty(); G.HUB.marks = G.HUB.marks.filter(m => m.id !== key);
        const n = frags(jg[0]); G.UI.banner(jg[2] + '藏寶圖碎片　' + n + '／3', n >= 3 ? '集齊了！回後山試煉石挑戰「' + r[1] + '」' : '還有 ' + (3 - n) + ' 張散落在第 ' + jg[1] + ' 章'); } }); } }
  /* r3.647.0：條件達成後，回到神社／兩岸城／後山時由隊上夥伴（沒帶就白丸）轉述傳聞；夢境類由旁白＋小雪 */
  const SAY = ['kuzuha', 'shion', 'hayate', 'ibaraki', 'enno', 'yorimitsu', 'takemikazuchi'];
  /* 傳聞一次說一則，隔三分鐘、換過地圖才說下一則。
   * 夢（決戰打完才有的兩則）：結局看完、後日談也說過，再換過十次地圖才夢到；小雪不在神社，或大家已經叫不出她名字的結局，改由白丸說 */
  let rtk = 0, calm = 0, lastT = -1e9, lastM = ''; const st1 = G.STORY.step.bind(G.STORY);
  { const e1 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const f = F(); if (f.gameClear && f.xe_12 && (f.endWalk || 0) < 10) { f.endWalk = (f.endWalk || 0) + 1; G.SAVE.markDirty(); } return e1(id); }; }
  const dreamOk = f => !!f.gameClear && (f.endWalk || 0) >= 10, xueIn = f => f.ending === 'true' || !!f.endBreak;
  G.STORY.step = function () { st1(); if (++rtk % 50 || G.mode !== 'play' || !['hub_city', 'hub_shrine', 'hub_mountain'].includes(G.SC.id)) return;
    const Q = G.QST, qHere = Q && Q.L && Q.L.some(q => { if (!Q.active(q.id)) return false; const c = Q.cur(q.id); return c && c.map === G.SC.id && (c.t === 'kill' || c.t === 'hold' || (q.main && /^(fn|cut)$/.test(c.t))); });   /* r3.752.0：任務在這張圖進行中（打波次、劇情）就先不說傳聞 */
    if (qHere || G.DLG.active() || (G.HUB && G.HUB.card) || (G.QSTAGE && (G.QSTAGE.Z || G.QSTAGE.R || G.QSTAGE.C || G.QSTAGE.K)) || G.MENU.open || G.SC.trans || (G.HW && (G.HW.sc || G.HW.fight)) || (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done)) { calm = 0; return; }
    if (G.t - lastT < 10800 || G.SC.id === lastM) return; if (++calm < 4) return;   /* 連續約 3 秒沒有其他對話／事件才說，免得被劇情蓋掉 */
    const f = F(); for (const r of LIST) { const q = RUM[r[0]]; if (!q || heard(r) || !q[0](f) || (q[1][0] === '（' && !dreamOk(f))) continue; calm = 0; lastT = G.t; lastM = G.SC.id; const ok1 = () => { f['trh_' + r[0]] = 1; G.SAVE.markDirty(); };
      const P = G.PARTY, sl = (P && P.slots ? P.slots() : []) || [], who = SAY.find(id => sl.includes(id) && id !== r[0]) || 'shiro', dream = q[1][0] === '（';
      G.DLG.start(dream ? [{ who: '', text: q[1] }, { who: xueIn(f) ? 'xue' : 'shiro', text: xueIn(f) ? '……蒼真，你也夢到了嗎？後山的磐座，好像在叫我們。' : '……你也夢到了？後山的磐座，好像在叫我們。' }] : [{ who, text: q[1] }], () => { ok1(); G.UI.banner('試煉石', '後山的磐座，有新的力量在呼喚'); }); break; } };
  /* 測試頁：試煉石傳聞 */
  (function hkT() { const I = G.ID; if (!I || !I.page) return G.WAIT(hkT, 400); if (I.page._trh) return; const p0 = I.page; I.page = function (k, u, btn) { const r = p0.apply(this, arguments); if (k !== 'prog') return r;
      try { u.head('後山試煉石'); u.grid([['試煉傳聞全部聽到', () => { for (const q of LIST) F()['trh_' + q[0]] = 1; G.SAVE.markDirty(); G.UI.toast('試煉石：傳聞全開'); }],
        ['試煉傳聞重置', () => { for (const q of LIST) delete F()['trh_' + q[0]]; G.SAVE.markDirty(); G.UI.toast('試煉石：傳聞重置（已達成的不受影響）'); }],
        ['開啟試煉石', () => { G.MENU.close(); T.open(); }]], u.cols, ([n, fn], bx, by, bw) => btn(bx, by, bw, u.RH, n, fn)); } catch (x) {}
      return r; }; I.page._trh = 1; })();
  const lt0 = G.drawLoot; G.drawLoot = function (Z) { lt0(Z); if (!G.HUB || !G.HUB.marks) return; for (const m of G.HUB.marks) { if (!m.tmap) continue; const a = 0.45 + 0.3 * Math.sin(G.t * 0.09), s = G.SC.depth(m.y);
      ctx.save(); ctx.fillStyle = `rgba(255,225,140,${a * 0.5})`; ctx.beginPath(); ctx.ellipse(m.x, m.y, 26 * s, 8 * s, 0, 0, 6.283); ctx.fill(); ctx.fillStyle = `rgba(255,240,200,${a})`; ctx.beginPath(); ctx.arc(m.x, m.y - 14 * s - Math.sin(G.t * 0.07) * 4, 4 * s, 0, 6.283); ctx.fill(); ctx.restore(); } };
}));

/* ■ 42_boss_susanoo
 * 說明    : 天空浮島副本頭目「須佐之男」（D_SKY_04 天空神殿），P3 原圖（面向右），兩階段（同一把神劍，二階神力覺醒）。
 *           ‧ 一階：橫斬／上挑／突刺（直線）／劈落（前方圈＋地裂）／閃避後撤。
 *           ‧ 二階（50% 以下，覺醒）：一階四招全部加快＋
 *             劍氣波（蓄力 0.9 秒→扇形劍氣往前推進）／龍捲（落點線 0.8 秒→龍捲沿直線移動 2.3 秒）／
 *             落雷（主角位置連落 3 道，各預警 0.7 秒）；連續大招後「風暴收勢」破綻 2 秒。
 * 依賴    : 26_boss（G.BOSS.reg／api）、03_actors（hurtHero）。
 */
G.MOD(420, '42_boss_susanoo', (function () {
  'use strict';
  const B = G.BOSS; if (!B) return;
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { play: play0, fx, lane, circle, inLane, hit, walkTo, dashEnd, S, rnd, sgn, begin, TK, HH } = B.api;
  const N = 'susanoo', U = () => A.get('b_susanoo'), R = G.FN.unit0;
  const near = (x, y, r) => Math.hypot(H.x - x, (H.y - y) * 1.6) < r;
  const play = (e, n, l) => play0(e, 'p' + e.enc.v.f + '_' + n, l);
  const toward = e => { e.face = sgn(H.x - e.x) || e.face; };
  const sp = e => e.enc.v.f === 2 ? 0.8 : 1;   // 二階加快
  const stp = (n, x, y, w, P, o) => B.stp && B.stp(n, x, y, w, P, o);
  function knock(e, px) { for (let i = 0; i < 6; i++) { const nx = H.x + sgn(H.x - e.x) * px / 6; if (SC.walkable(nx, H.y)) H.x = nx; } }
  const fxs = (e, n, x, y, w) => fx(e, 'fx_' + n, x, y, { s: w / 240 });
  /* 前方弧通用：clip 片段、判定時間、範圍、倍率、特效 */
  function swing(clip, at, r, mul, f) { return { go(e, m) { toward(e); m.at = Math.round(S(at) * sp(e)); play(e, 'guard'); m.cx = e.x + e.face * HH() * 0.9; circle(m.cx, e.y, HH() * r, m.at); },
      step(e, m) { if (m.t === m.at - S(0.3)) play(e, clip);
        if (m.t === m.at) { fxs(e, 'blade_glow', e.x + e.face * HH() * 0.4, e.y - HH() * 0.8, HH() * 1.6); fxs(e, f, m.cx, e.y - HH() * 0.6, HH() * 2.4); if (B.slashFx) B.slashFx(m.cx, e.y - HH() * 0.7, HH() * (clip === 'overhead' ? 2.0 : 1.7), e.face, e.enc.v.f === 2 ? ['#5ac8c0', '#e8fffa', '#0a2a28'] : ['#6a98c8', '#eef6ff', '#0a1220'], clip === 'overhead' ? 'SL7' : clip === 'slash2' ? 'SL1' : 'SL2', clip === 'slash2' ? -0.5 : 0);   /* r3.617.0：神劍斬光（二階帶風色） */ if (near(m.cx, e.y, HH() * r) && hit(e, mul)) { fxs(e, 'sword_hit', H.x, H.y - HH() * 0.6, HH() * 1.4); if (clip === 'overhead') knock(e, HH() * 0.6); } if (clip === 'overhead') { fxs(e, 'ground_cut', m.cx, e.y, HH() * 2.4); if (B.stompFx) B.stompFx(m.cx, e.y, 1.4); SC.shake = 5; } }
        return m.t > m.at + S(0.5); } }; }
  const MV = {
    slash1: swing('slash1', 0.55, 1.3, 1.0, 'slash_horizontal'),
    slash2: swing('slash2', 0.5, 1.2, 1.0, 'slash_rising'),
    overhead: swing('overhead', 0.8, 1.5, 1.4, 'overhead_arc'),
    thrust: { go(e, m) { toward(e); play(e, 'guard'); m.at = Math.round(S(0.65) * sp(e)); const dx = H.x - e.x, dy = H.y - e.y, d = Math.hypot(dx, dy) || 1; m.dx = dx / d; m.dy = dy / d; m.x0 = e.x; m.y0 = e.y;
        m.end = dashEnd(e.x, e.y, m.dx, m.dy * 0.7, HH() * 2.6); m.L = [e.x, e.y, e.x + m.dx * HH() * 4, e.y + m.dy * HH() * 4 * 0.7]; lane(...m.L, HH() * 0.9, m.at); },
      step(e, m) { if (m.t === m.at - S(0.3)) play(e, 'thrust');
        if (m.t > m.at && m.t <= m.at + S(0.15)) { const q = (m.t - m.at) / S(0.15); e.x = m.x0 + (m.end[0] - m.x0) * q; e.y = m.y0 + (m.end[1] - m.y0) * q; }
        if (m.t === m.at + 4) { fxs(e, 'thrust_streak', e.x + e.face * HH() * 0.8, e.y - HH() * 0.6, HH() * 2.4); if (B.thrustFx) { B.thrustFx(e.x + e.face * HH() * 0.5, e.y - HH() * 0.6, HH() * 2.0, e.face, ['#6a98c8', '#eef6ff', '#0a1220']); B.coneFx(e.x + e.face * HH() * 1.2, e.y - HH() * 0.6, e.face, HH() * 0.6, ['#6a98c8', '#eef6ff', '#0a1220'], 0.6); }   /* r3.617.0：突刺 */ if (inLane(...m.L, HH() * 0.55)) hit(e, 1.2); }
        return m.t > m.at + S(0.7); } },
    evade: { go(e, m) { play(e, 'evade'); const s = sgn(e.x - H.x) || 1; m.p = SC.snap(e.x + s * HH() * 2.2, e.y, 'walk', 120) || [e.x, e.y]; m.x0 = e.x; m.y0 = e.y; fxs(e, 'step_dust', e.x, e.y, HH() * 1.4); if (B.impactFx) B.impactFx(e.x, e.y, 0.8); if (B.inkFx) B.inkFx('WI6', e.x, e.y - HH() * 0.5, HH() * 1.6, ['#5ac8c0', '#e8fffa', '#0a2a28'], { f: s, life: 360 }); },   /* r3.617.0：疾風閃身 */
      step(e, m) { if (m.t <= S(0.35)) { const q = m.t / S(0.35); e.x = m.x0 + (m.p[0] - m.x0) * q; e.y = m.y0 + (m.p[1] - m.y0) * q; } return m.t > S(0.7); } },
    awaken: { go(e, m) { play0(e, 'p1_phase_transition'); e.inv = S(2.2); fxs(e, 'phase_wake', e.x, e.y - HH() * 0.6, HH() * 3); G.UI.banner('須佐之男', '神劍覺醒'); if (B.inkFx) { B.inkFx('WI2', e.x, e.y - HH() * 1.0, HH() * 2.6, ['#5ac8c0', '#e8fffa', '#0a2a28'], { life: 1400, grow: 0.2 }); B.inkFx('WI8', e.x, e.y - HH() * 0.6, HH() * 3.0, ['#5ac8c0', '#e8fffa', '#0a2a28'], { life: 1200, spin: 0.01, grow: 0.3 }); } },   /* r3.617.0：覺醒風暴纏身 */
      step(e, m) { if (m.t === S(1.0)) { e.enc.v.f = 2; play(e, 'sword_awaken'); SC.shake = 6; if (B.roarFx) B.roarFx(e, ['#5ac8c0', '#e8fffa', '#0a2a28'], e.face); if (B.fxNew) B.fxNew('fx_sky_bolt', e.x, e.y, HH() * 2, 1); } return m.t > S(2.0); } },
    /* —— 二階 —— */
    wave: { go(e, m) { toward(e); play(e, 'wave_charge'); fxs(e, 'sword_charge', e.x, e.y - HH() * 0.8, HH() * 2); m.a = Math.atan2((H.y - e.y) * 1.6, H.x - e.x); e.enc.v.fans.push({ x: e.x, y: e.y, a: m.a, r: HH() * 6, half: 0.38, t: 0, life: S(0.9) }); },
      step(e, m) { if (m.t === S(0.9) - S(0.3)) play(e, 'wave_release');
        if (m.t === S(0.9)) e.enc.v.waves.push({ x: e.x, y: e.y, a: m.a, r: HH() * 0.8, t: 0, life: S(0.9), hit: 0 });
        return m.t > S(1.5); } },
    tornado: { go(e, m) { toward(e); play(e, 'tornado_cast'); fxs(e, 'wind_gather', e.x, e.y - HH() * 0.6, HH() * 2); const a = Math.atan2(H.y - e.y, H.x - e.x); m.L = [e.x + Math.cos(a) * HH(), e.y + Math.sin(a) * HH() * 0.6, H.x + Math.cos(a) * HH() * 2.5, H.y + Math.sin(a) * HH() * 1.2]; lane(...m.L, HH() * 1.3, S(0.8), '150,220,200'); },
      step(e, m) { if (m.t === S(0.8)) e.enc.v.torn.push({ L: m.L, t: 0, life: S(2.3), cd: 0 }); return m.t > S(1.3); } },
    bolt: { go(e, m) { toward(e); play(e, 'lightning_cast'); m.p = []; },
      step(e, m) { for (let i = 0; i < 3; i++) { const t0 = S(0.3 + i * 0.5); if (m.t === t0) { m.p[i] = [H.x, H.y]; circle(H.x, H.y, HH() * 0.9, S(0.7), '200,200,255'); fxs(e, 'lightning_warning', H.x, H.y - HH() * 0.3, HH() * 1.8); }
          if (m.t === t0 + S(0.7)) { const [x, y] = m.p[i]; fxs(e, 'lightning_bolt', x, y - HH() * 0.9, HH() * 2.4); fxs(e, 'lightning_hit', x, y, HH() * 1.6); if (near(x, y, HH() * 0.9)) hit(e, 1.0); } }
        return m.t > S(0.3 + 1.0) + S(0.9); } },
    /* r3.587.0：一般大招「八雲斬」：扇開三道龍捲＋劍氣；修羅以上追加「天叢雲・神威」：全場橫斬（跳起或閃避） */
    yakumo: { go(e, m) { toward(e); play(e, 'tornado_cast'); B.kit.burstCue(e, '須佐之男　八雲斬！'); const a0 = Math.atan2(H.y - e.y, H.x - e.x);
        m.Ls = [-0.45, 0, 0.45].map(o => { const a = a0 + o; return [e.x + Math.cos(a) * HH(), e.y + Math.sin(a) * HH() * 0.6, e.x + Math.cos(a) * HH() * 7.5, e.y + Math.sin(a) * HH() * 7.5 * 0.6]; });
        for (const L of m.Ls) lane(...L, HH() * 1.1, S(1.0), '150,230,210'); m.kamui = e.enc.diff >= 3; },
      step(e, m) { const v = e.enc.v;
        if (m.t === S(0.7)) play(e, 'wave_release');
        if (m.t === S(1.0)) { for (const L of m.Ls) { v.torn.push({ L, t: 0, life: S(2.0), cd: 0 }); v.waves.push({ x: e.x, y: e.y, a: Math.atan2((L[3] - L[1]) / 0.6, L[2] - L[0]), r: HH() * 0.8, t: 0, life: S(0.9), hit: 0 }); } SC.shake = 5; }
        if (m.kamui && m.t === S(1.7)) { const W = SC.def.w; m.ky = H.y; m.kx0 = Math.max(30, H.x - HH() * 9); m.kx1 = Math.min(W - 30, H.x + HH() * 9); lane(m.kx0, m.ky, m.kx1, m.ky, HH() * 0.7, S(1.1), '255,240,200'); play(e, 'wave_charge'); G.UI.toast('天叢雲・神威——跳起或閃避！'); }
        if (m.kamui && m.t === S(2.8)) { play(e, 'wave_release'); for (let i = 0; i <= 6; i++) stp('SL2', m.kx0 + (m.kx1 - m.kx0) * i / 6, m.ky - HH() * 0.4, HH() * 2.6, ['#f0e6b8', '#fffdf0', '#2a2410'], { f: 1, life: 300 }); SC.shake = 8; if (inLane(m.kx0, m.ky, m.kx1, m.ky, HH() * 0.7)) hit(e, 1.6); }
        const end = m.kamui ? S(3.2) : S(1.7); if (m.t === end) { play(e, 'storm_recover'); B.kit.breach(e, 2.0); e.open = S(2.0); }
        return m.t > end + S(0.2); } },
    storm: { go(e, m) { play(e, 'storm_recover'); e.open = S(2); G.UI.toast('須佐之男收勢——破綻！'); }, step(e, m) { return m.t > S(1.0); } }
  };

  function director(enc) {
    const e = R(enc), v = enc.v; if (!e || e.st === 'dead') return;
    v.t++; if (e.inv > 0) e.inv--; if (e.open > 0) e.open--; for (const k in v.cd) if (v.cd[k] > 0) v.cd[k]--;
    if (/^(hurt|idle|run|walk|stagger)$/.test(e.an)) play(e, e.an, e.aloop);
    for (const f of v.fans) f.t++; v.fans = v.fans.filter(f => f.t < f.life);
    for (const w of v.waves) { if (w.t % 4 === 0 && B.inkFx) B.inkFx(w.t % 8 ? 'WI6' : 'P3_6', w.x, w.y - HH() * 0.4, w.r * 1.6, ['#5ac8c0', '#e8fffa', '#0a2a28'], { rot: Math.atan2(Math.sin(w.a) / 1.6, Math.cos(w.a)), life: 360, a: 0.85 });   /* r3.617.0：劍氣浪 */ w.t++; w.x += Math.cos(w.a) * 7; w.y += Math.sin(w.a) * 7 / 1.6; w.r = HH() * (0.8 + w.t / w.life * 1.4); if (!w.hit && near(w.x, w.y, w.r)) { w.hit = 1; hit(e, 1.3); } } v.waves = v.waves.filter(w => w.t < w.life);
    for (const t of v.torn) { if (t.t % 12 === 0 && B.T5 && B.T5() && B.T5().ep('WI2')) { const T = B.T5(), at = () => [t.x, t.y - HH() * 1.0]; T.part('WI2', t.x, t.y - HH() * 1.0, HH() * 2.2, { life: 700, mode: 'lighter', col: '#7ad8d0', a: 0.75, at, fi: 0.2, fp: 1.5 }); T.part('WI2', t.x, t.y - HH() * 1.0, HH() * 2.3, { life: 700, mode: 'source-over', col: '#0a2a28', a: 0.3, at, fi: 0.2, fp: 1.5 }); T.pt('wind_leaf', t.x, t.y - HH() * 0.4, HH(), 4, { sp: 6 }); }   /* r3.617.0：龍捲（新版風柱跟著走） */ t.t++; const q = t.t / t.life; t.x = t.L[0] + (t.L[2] - t.L[0]) * q; t.y = t.L[1] + (t.L[3] - t.L[1]) * q; if (--t.cd <= 0 && near(t.x, t.y, HH() * 0.9)) { hit(e, 0.7); t.cd = 30; knock({ x: t.x }, HH() * 0.3); } } v.torn = v.torn.filter(t => t.t < t.life);
    if (v.f === 1 && e.hp < e.hpMax * 0.5 && !e.mv) { begin(e, 'awaken'); v.big = 0; enc.cd = S(0.8); return; }
    if (e.mv || e.st === 'hurt') return;
    if (e.open > 0) { if (!/storm|idle|stagger/.test(e.an)) play(e, 'idle', true); return; }
    if (enc.cd > 0) { enc.cd--; keep(e); return; }
    if (v.f === 2) { if (v.cd.yakumo === undefined) v.cd.yakumo = S(6); else if (!(v.cd.yakumo > 0)) { v.cd.yakumo = S(enc.diff >= 3 ? 22 : 26); begin(e, 'yakumo'); enc.cd = S(1.0); return; } }   /* r3.587.0 */
    const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), nr = d < HH() * 2.0; let k;
    if (v.f === 2 && v.big >= 3) { k = 'storm'; v.big = 0; }
    else { const L = d < HH() * 0.9 ? ['evade', 'slash1', 'slash2'] : nr ? ['slash1', 'slash2', 'overhead', 'thrust'] : ['thrust', 'thrust'];
      if (v.f === 2) { if (!(v.cd.wave > 0)) L.push('wave'); if (!(v.cd.tornado > 0)) L.push('tornado'); if (!(v.cd.bolt > 0)) L.push('bolt'); }
      k = L[Math.floor(Math.random() * L.length)]; if (k === 'wave') v.cd.wave = S(7); if (k === 'tornado') v.cd.tornado = S(9); if (k === 'bolt') v.cd.bolt = S(8); if (/wave|tornado|bolt/.test(k)) v.big++; }
    begin(e, k); enc.cd = S(v.f === 1 ? rnd(0.8, 1.3) : rnd(0.5, 0.9));
  }
  function keep(e) { const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), want = HH() * 1.7;
    if (d > want) { if (!/run$/.test(e.an)) play(e, 'run', true); walkTo(e, H.x - sgn(H.x - e.x) * want * 0.9, H.y, e.enc.v.f === 2 ? 3.0 : 2.4); } else if (!/idle$/.test(e.an)) play(e, 'idle', true); if (/idle$/.test(e.an)) toward(e); }

  /* ---------- 繪製 ---------- */
  function drawUnder(enc) { const v = enc.v;
    for (const f of v.fans) { ctx.save(); ctx.translate(f.x, f.y); ctx.scale(1, 1 / 1.6); G.WARNFX.fan(ctx, f, f.r, f.a - f.half, f.a + f.half, '150,210,255'); ctx.restore(); } }
  function drawOver(enc) { const v = enc.v, u = U(), e = R(enc); if (!u || !e) return;
    const wf = u.act.fx_wave_fan; for (const w of v.waves) { const fr = A.frameAt(Object.assign({}, wf, { loop: true }), w.t * TK); ctx.save(); ctx.translate(w.x, w.y - HH() * 0.4); ctx.rotate(Math.atan2(Math.sin(w.a) / 1.6, Math.cos(w.a))); const k = w.r * 2 / fr[2]; ctx.globalAlpha = Math.min(1, (w.life - w.t) / 10); ctx.drawImage(u.imgs[fr[7]], fr[0], fr[1], fr[2], fr[3], -fr[2] * k / 2, -fr[3] * k / 2, fr[2] * k, fr[3] * k); ctx.restore(); }
    for (const t of v.torn) { const n = t.t < 30 ? 'fx_tornado_birth' : t.life - t.t < 30 ? 'fx_tornado_end' : 'fx_tornado_loop', r = u.act[n]; A.draw(u, A.frameAt(Object.assign({}, r, { loop: true }), t.t * TK), t.x, t.y - HH() * 0.2, HH() * 2.4 / 246, false, 1); }
    if (v.f === 2 && e.st !== 'dead') { const r = u.act.fx_wind_ribbons; A.draw(u, A.frameAt(Object.assign({}, r, { loop: true }), v.t * TK), e.x, e.y - HH() * 0.5, HH() * 1.8 / 237, false, 0.35); }
    if (e.open > 0 && e.st !== 'dead') G.txt('破綻！', e.x, e.y - HH() * e.size * 1.15, 12, '#ffd76a', 'center'); }

  B.reg('susanoo', { kit: { melee: e => ({ an: 'p' + e.enc.v.f + '_slash1', off: 1.0, r: 1.5, n: 2, part: 'SL2', w: 2.2, P: ['#6fdcc0', '#e0fff6', '#0c2a22'], m: 0.85 }), close: e => ({ an: 'p' + e.enc.v.f + '_run', at: 0.22, max: 4.0, v: 28 }),
      burst: { name: '須佐之男　三連斬！', seq: ['slash1', 'slash2', 'thrust'] } },   /* r3.587.0：普攻／近身／爆發 */
    fxK: { slash_rising: 1.3, thrust_streak: 1.7, overhead_arc: 1.5, ground_cut: 1.5 },   /* r3.583.0：原招特效逐一比對判定範圍後放大 */
    name: '須佐之男', sub: '天空神殿', unit: 'b_susanoo', hpK: 12, atkK: 1.6, nat: 1, dir: 'x', map: ['D_SKY_04'],
    actors: [{ id: N, name: '須佐之男', size: 1.25, moves: [] }], mv: MV, director, drawUnder, drawOver,
    init(enc) { enc.v = { f: 1, cd: { wave: S(2), tornado: S(4), bolt: S(3) }, fans: [], waves: [], torn: [], big: 0, t: 0 }; enc.cd = S(1.2); play0(R(enc), 'p1_battle_intro'); },
    finish(enc) { const v = enc.v; v.fans = []; v.waves = []; v.torn = []; },
    onDamage(e) { if (e.open > 0) { e.st = e.mv ? 'atk' : 'walk'; return true; } return false; } });
  /* r3.673.0：副本頭目補魄力（依 2026-12-11_0900 計畫第三批；只用現有 ep_ 零件、GX 暗場／閃光／大地裂；擊退在 45 的 B.KBRULE） */
  const GXo = () => G.OLB && G.OLB.GX, T5x = () => B.T5 && B.T5(), kk = y => HH() * SC.depth(y);
  const wrapS = (k, fn) => { const o = MV[k]; if (!o) return; const s0 = o.step; o.step = function (e, m) { const r = s0.call(this, e, m); try { fn(e, m); } catch (x) { console.warn('fx+', k, x); } return r; }; };
  const SP2 = ['#8ae0d0', '#f0fffa', '#0c2a28'], TP = ['#c8d8ff', '#ffffff', '#141a30'];
  wrapS('bolt', (e, m) => { const X = GXo(); if (!X) return; for (let i = 0; i < 3; i++) if (m.t === S(0.3 + i * 0.5) + S(0.7) && m.p[i]) X.godBolt(m.p[i][0], m.p[i][1], 0.75, { P: TP, R: 1.8, fl: 0.25, sh: 7, noEl: 1 }); });
  wrapS('tornado', (e, m) => { const t = T5x(); if (!t || m.t !== S(0.8)) return; const L = m.L; for (let i = 0; i <= 4; i++) { const q = i / 4, x = L[0] + (L[2] - L[0]) * q, y = L[1] + (L[3] - L[1]) * q, k = kk(y); t.later(i * 3, () => t.part('WI2', x, y - k * 0.9, k * 2.2, { life: 700, col: SP2[0], mode: 'lighter', a: 0.85, ink: 0.4, rise: k * 0.4, spin: 0.08, fi: 0.1 })); } SC.shake = Math.max(SC.shake || 0, 5); });
  wrapS('thrust', (e, m) => { const X = GXo(); if (X && m.at && m.t === m.at) { X.flash(0.2); SC.shake = Math.max(SC.shake || 0, 5); } });
  wrapS('yakumo', (e, m) => { const X = GXo(); if (!X) return; if (m.t === S(0.6)) X.darken(0.4, S(1.4)); if (m.t === S(1.0)) { X.cracks(e.x, e.y, 3.2, { P: SP2 }); X.flash(0.3, '220,255,245'); } if (m.kamui && m.t === S(2.8)) { X.flash(0.45); for (let i = 0; i <= 3; i++) X.cracks(m.kx0 + (m.kx1 - m.kx0) * i / 3, m.ky, 1.6, { P: SP2 }); } });
  /* 暴風收勢：須佐之男收劍時把周圍的風一次放掉——WI4／WI6 橫掃全場＋暗場，只推開、不扣血 */
  wrapS('storm', (e, m) => { const t = T5x(), X = GXo(); if (m.t !== 2) return; if (X) X.darken(0.3, S(0.8)); if (t) for (const [dy, n] of [[-0.6, 'WI4'], [0.4, 'WI6']]) for (const s of [-1, 1]) { const k = kk(e.y); t.part(n, e.x + s * k * 2.4, e.y + dy * k - k * 0.5, k * 4.4, { life: 650, col: SP2[0], mode: 'lighter', a: 0.85, ink: 0.35, fl: s < 0, sx0: 0.5, sx1: 1.3 }); }
    if (Math.hypot(H.x - e.x, (H.y - e.y) * 1.6) < HH() * 3.5 && G.knockHero) G.knockHero(e.x, e.y, 2.4); SC.shake = Math.max(SC.shake || 0, 6); });
}));

/* ■ 43_boss_seimei
 * 說明    : 出雲大社副本頭目「安倍晴明」（D_IZUMO_04 大繩神殿），P3 原圖（面向右），兩階段（壯年→散髮青年）。
 *           ‧ 一階：符咒彈（3 枚慢速追蹤符）／扇風（前方扇形）／紙鶴（2 隻紙鶴飛到主角位置俯衝，各預告 0.9 秒）／
 *             結界（4 秒內本體受傷 −50%，結界不是無敵）／後撤。
 *           ‧ 二階（50% 以下）：一階四招＋
 *             式神召喚：一半機率隨機召一組頭目分身（鬼王／前鬼＋後鬼／白九尾，場上還有就不再召，否則召一般妖怪 2 隻，同時最多 4 隻）／
 *             星陣（只能有 1 個）：場上立一塊靈石，靈石沒被打碎前每 6 秒從兩道門各召 1 隻（同時最多 3 隻）；
 *             靈石打 6 下就碎＝星陣立刻停止（已召出的留在場上），晴明破綻 2.5 秒；星陣不會自己消失，也不會再疊一個。
 * 依賴    : 26_boss（G.BOSS.reg／api）、03_actors（spawnOni、hurtHero）、敵人 shikigami／kuroonmyo。
 */
G.MOD(430, '43_boss_seimei', (function () {
  'use strict';
  const B = G.BOSS; if (!B) return;
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { play: play0, fx, circle, hit, walkTo, S, rnd, sgn, begin, end, TK, HH } = B.api;
  const N = 'seimei', U = () => A.get('b_seimei'), R = G.FN.unit0;
  const near = (x, y, r) => Math.hypot(H.x - x, (H.y - y) * 1.6) < r;
  const play = (e, n, l) => play0(e, 'p' + e.enc.v.f + '_' + n, l);
  const toward = e => { e.face = sgn(H.x - e.x) || e.face; };
  const fxs = (e, n, x, y, w) => fx(e, 'fx_' + n, x, y, { s: w / 240 });
  const MINI = ['shikigami', 'kuroonmyo'];
  const GRP = [['oniking'], ['zenki', 'goki'], ['kyubi']];   // 隨機一組；場上還有召喚頭目就不再召
  const MV = {
    talisman: { go(e, m) { toward(e); play(e, 'talisman_cast'); fxs(e, 'talisman_charge', e.x + e.face * HH() * 0.4, e.y - HH() * 0.8, HH() * 1.4); },
      step(e, m) { for (let i = 0; i < 3; i++) if (m.t === S(0.5) + i * 8) e.enc.v.shots.push({ x: e.x + e.face * HH() * 0.5, y: e.y - HH() * 0.8, a: Math.atan2(H.y - e.y, H.x - e.x) + (i - 1) * 0.5, t: 0, life: S(2.2) }); return m.t > S(1.0); } },
    fan: { go(e, m) { toward(e); play(e, 'fan_sweep'); m.a = Math.atan2((H.y - e.y) * 1.6, H.x - e.x); e.enc.v.fans.push({ x: e.x, y: e.y, a: m.a, r: HH() * 3.2, half: 0.55, t: 0, life: S(0.6) }); },
      step(e, m) { if (m.t === S(0.6)) { fxs(e, 'fan_wave', e.x + Math.cos(m.a) * HH() * 1.6, e.y + Math.sin(m.a) * HH(), HH() * 3); if (fanHit(e.x, e.y, m.a, HH() * 3.2, 0.55)) { hit(e, 1.0); knock(e); } } return m.t > S(1.1); } },
    crane: { go(e, m) { toward(e); play(e, 'crane_cast'); fxs(e, 'crane_birth', e.x, e.y - HH() * 1.0, HH() * 1.8); m.p = []; },
      step(e, m) { for (let i = 0; i < 2; i++) { const t0 = S(0.5 + i * 0.5); if (m.t === t0) { m.p[i] = [H.x, H.y]; circle(H.x, H.y, HH() * 1.0, S(0.9), '230,230,250'); e.enc.v.cranes.push({ sx: e.x, sy: e.y - HH(), tx: H.x, ty: H.y, t: 0, life: S(0.9) }); }
          if (m.t === t0 + S(0.9)) { const [x, y] = m.p[i]; fxs(e, 'crane_impact', x, y - HH() * 0.3, HH() * 1.8); if (near(x, y, HH() * 1.0)) hit(e, 1.0); } }
        return m.t > S(2.0); } },
    barrier: { go(e, m) { play(e, 'barrier_cast'); }, step(e, m) { if (m.t === S(0.5)) { e.enc.v.bar = S(4); e.shield = 0.5; G.UI.toast('晴明張開結界——受傷減半'); } return m.t > S(0.9); } },
    back: { go(e, m) { play(e, 'backstep'); const s = sgn(e.x - H.x) || 1; m.p = SC.snap(e.x + s * HH() * 2.6, e.y + rnd(-30, 30), 'walk', 140) || [e.x, e.y]; m.x0 = e.x; m.y0 = e.y; fxs(e, 'step_dust', e.x, e.y, HH() * 1.4); },
      step(e, m) { if (m.t <= S(0.4)) { const q = m.t / S(0.4); e.x = m.x0 + (m.p[0] - m.x0) * q; e.y = m.y0 + (m.p[1] - m.y0) * q; } return m.t > S(0.7); } },
    phase: { go(e, m) { play0(e, 'p1_phase_transition'); e.inv = S(1.8); fxs(e, 'phase_wake', e.x, e.y - HH() * 0.6, HH() * 3); G.UI.banner('安倍晴明', '散髮之姿'); },
      step(e, m) { if (m.t === S(1.0)) e.enc.v.f = 2; return m.t > S(1.6); } },
    summon: { go(e, m) { toward(e); play(e, 'summon_cast'); const v = e.enc.v;
        if (!v.helpers.some(h => h.st !== 'dead') && B.MINI && Math.random() < 0.5) { m.grp = GRP[Math.floor(Math.random() * GRP.length)]; Promise.all(m.grp.map(id => A.load(B.MINI.DEF[id].u))).then(() => { m.ready = 1; }, () => { m.grp = null; }); } },
      step(e, m) { const v = e.enc.v;
        if (m.grp) { if (m.t === S(0.58)) fxs(e, 'gate_loop', H.x, H.y - HH() * 0.3, HH() * 3); if (m.ready && !m.done) { m.done = 1; G.UI.banner('晴明召喚', { oniking: '鬼王', zenki: '前鬼・後鬼', kyubi: '白九尾' }[m.grp[0]]);
            const hp = Math.round(e.hpMax * (m.grp.length > 1 ? 0.12 : 0.2)); m.grp.forEach((id, i) => { const p = SC.snap(e.x + (i ? 1 : -1) * HH() * 2.4, e.y + (i ? 30 : -30), 'open', 260) || [e.x, e.y]; fxs(e, 'summon_arrival', p[0], p[1], HH() * 2.4);
              const h = B.MINI.helper(e, id, p[0], p[1], hp); if (h) v.helpers.push(h); }); v.helpers.forEach(h => { h.mates = v.helpers; }); }
          if (m.t === S(0.8)) play(e, 'summon_command'); return m.t > S(1.3) && (m.done || m.t > S(4)); }
        if (m.t === S(0.58)) { v.kids = v.kids.filter(k => k.st !== 'dead'); for (let i = 0; i < Math.min(2, 4 - v.kids.length); i++) { const p = SC.snap(H.x + (i ? 1 : -1) * HH() * 2.2, H.y + (i ? 25 : -25), 'open', 200) || [e.x, e.y];
            fxs(e, 'gate_open', p[0], p[1] - HH() * 0.3, HH() * 1.8); const k = G.spawnOni(p[0], p[1], 34, Math.max(1, e.lv - 5), MINI[i % 2]); if (k) v.kids.push(k); } }
        if (m.t === S(0.8)) play(e, 'summon_command'); return m.t > S(1.3); } },
    /* r3.587.0：一般大招「泰山府君祭」：主角四周五芒星 5 角依序亮起，其中一角熄滅（白圈）＝唯一安全處；2.2 秒後整片爆開。修羅以上：接著召喚式神 */
    taizan: { go(e, m) { play(e, 'array_start'); B.kit.burstCue(e, '安倍晴明　泰山府君祭！'); m.cx = H.x; m.cy = H.y; m.R = HH() * 2.4; m.safe = Math.floor(Math.random() * 5);
        m.P = []; for (let i = 0; i < 5; i++) { const a = -1.571 + i * 1.2566; m.P.push(SC.snap(m.cx + Math.cos(a) * m.R, m.cy + Math.sin(a) * m.R / 1.6, 'walk', 90) || [m.cx + Math.cos(a) * m.R, m.cy + Math.sin(a) * m.R / 1.6]); }
        circle(m.cx, m.cy, m.R + HH() * 0.9, S(2.2), '160,100,255'); stp('P2_4', m.cx, m.cy, (m.R + HH() * 0.9) * 2, ['#a24bff', '#f3dcff', '#24143a'], { sy: 0.42, life: 2400, a: 0.55 }); },
      step(e, m) { for (let i = 0; i < 5; i++) if (i !== m.safe && m.t === S(0.25 + 0.25 * i)) { circle(m.P[i][0], m.P[i][1], HH() * 0.85, S(2.2) - m.t, '200,120,255'); stp('P2_5', m.P[i][0], m.P[i][1] - HH() * 0.8, HH() * 0.9, ['#a24bff', '#f3dcff', '#24143a'], { life: 1600 }); }
        if (m.t === S(1.5)) { const p = m.P[m.safe]; circle(p[0], p[1], HH() * 0.85, S(0.7), '255,255,255'); G.UI.toast('站到熄滅的那一角！'); play(e, 'array_sustain', true); }
        if (m.t === S(2.2)) { const p = m.P[m.safe], inS = Math.hypot(H.x - p[0], (H.y - p[1]) * 1.6) < HH() * 0.85, inA = Math.hypot(H.x - m.cx, (H.y - m.cy) * 1.6) < m.R + HH() * 0.9;
          SC.shake = 7; const EL = G.YSK && G.YSK.ELFX; for (let i = 0; i < 5; i++) if (i !== m.safe && EL && EL.KIND) EL.KIND.nova(null, {}, ['#a24bff', '#f3dcff', '#24143a'], m.P[i][0], m.P[i][1], HH() * SC.depth(m.P[i][1]), 40, m.P[i][1], 0.9);
          if (inA && !inS) hit(e, 1.5); play(e, 'ritual_recover'); }
        if (m.t === S(2.6)) { if (e.enc.diff >= 3) e.enc.v.wantSum = 1; else { B.kit.breach(e, 1.8); e.open = S(1.8); } }
        return m.t > S(2.7); } },
    array: { go(e, m) { play(e, 'array_start'); G.UI.banner('星陣', '打碎靈石才能停止召喚！'); },
      step(e, m) { const v = e.enc.v; if (m.t === S(0.64)) { const p = SC.snap(e.x + sgn(H.x - e.x) * HH() * 1.4, e.y + 40, 'open', 200) || [e.x, e.y + 40];
          v.arr = { x: e.x, y: e.y, sx: p[0], sy: p[1], hp: 6, t: 0, next: S(2), gates: [-1, 1].map(s => SC.snap(e.x + s * HH() * 3, e.y - 20, 'open', 200) || [e.x + s * 100, e.y]), kids: [] }; fxs(e, 'array_birth', e.x, e.y, HH() * 4); }
        if (m.t === S(1.0)) play(e, 'array_sustain', true); return m.t > S(2.0); } },
    react: { go(e, m) { play(e, 'array_break_react'); e.open = S(2.5); }, step(e, m) { if (m.t === S(1.0)) play(e, 'ritual_recover'); return m.t > S(1.2); } }
  };
  function fanHit(x, y, ang, r, half) { const dx = H.x - x, dy = (H.y - y) * 1.6, d = Math.hypot(dx, dy); if (d > r) return false; let a = Math.atan2(dy, dx) - ang; a = Math.atan2(Math.sin(a), Math.cos(a)); return Math.abs(a) < half; }
  const stp = (n, x, y, w, P, o) => B.stp && B.stp(n, x, y, w, P, o);
  function knock(e) { for (let i = 0; i < 6; i++) { const nx = H.x + sgn(H.x - e.x) * HH() * 0.12; if (SC.walkable(nx, H.y)) H.x = nx; } }

  function director(enc) {
    const e = R(enc), v = enc.v; if (!e || e.st === 'dead') return;
    v.t++; if (e.inv > 0) e.inv--; if (e.open > 0) e.open--; for (const k in v.cd) if (v.cd[k] > 0) v.cd[k]--;
    if (/^(hurt|idle|run|walk|stagger)$/.test(e.an)) play(e, e.an, e.aloop);
    for (const h of v.helpers) { if (h.inv > 0) h.inv--; if (h.open > 0) h.open--; if (h.st === 'dead' && h.t > 60) h.alpha = Math.max(0, h.alpha - 0.05); }
    v.helpers = v.helpers.filter(h => h.alpha > 0);
    if (v.bar > 0 && --v.bar === 0) e.shield = 0;
    for (const s of v.shots) { s.t++; if (B.ptr) B.ptr(s, e, 0); const want = Math.atan2(H.y - HH() * 0.5 - s.y, H.x - s.x); const da = Math.atan2(Math.sin(want - s.a), Math.cos(want - s.a)); s.a += Math.max(-0.03, Math.min(0.03, da)); s.x += Math.cos(s.a) * 3.4; s.y += Math.sin(s.a) * 3.4 * 0.7;
      if (Math.hypot(H.x - s.x, (H.y - HH() * 0.5 - s.y) * 1.4) < HH() * 0.4) { s.t = s.life; hit(e, 0.7); fxs(e, 'talisman_hit', s.x, s.y, HH() * 1.2); } }
    v.shots = v.shots.filter(s => s.t < s.life);
    for (const f of v.fans) f.t++; v.fans = v.fans.filter(f => f.t < f.life);
    for (const c of v.cranes) c.t++; v.cranes = v.cranes.filter(c => c.t < c.life);
    // 星陣：靈石在就持續召喚（上限 3），打 6 下碎
    const ar = v.arr; if (ar) { ar.t++; ar.kids = ar.kids.filter(k => k.st !== 'dead');
      if (!ar.br) { if (--ar.next <= 0) { ar.next = S(6); for (const g of ar.gates) if (ar.kids.length < 3) { fxs(e, 'minion_gate_open', g[0], g[1], HH() * 1.6); const k = G.spawnOni(g[0], g[1], 30, Math.max(1, e.lv - 5), MINI[ar.kids.length % 2]); if (k) ar.kids.push(k); } }
        if (H.act && H.act !== v.lastAct && /atk|skill|ult/.test(H.act.kind)) { v.lastAct = H.act; if (Math.hypot(H.x + H.face * HH() * 0.4 - ar.sx, (H.y - ar.sy) * 1.6) < HH() * 0.95) { ar.hp--; ar.fl = 8; fxs(e, 'hit_spark', ar.sx, ar.sy - HH() * 0.5, HH() * 1.2);
            if (ar.hp <= 0) { ar.br = 1; ar.t = 0; fxs(e, 'stone_break', ar.sx, ar.sy - HH() * 0.4, HH() * 2); fxs(e, 'array_end', ar.x, ar.y, HH() * 4); fxs(e, 'link_snap', (ar.sx + e.x) / 2, (ar.sy + e.y) / 2 - HH() * 0.5, HH() * 2); G.UI.banner('靈石碎裂', '星陣停止'); if (G.PARTNER) G.PARTNER.gain('reiseki', 1); if (e.mv) end(e); begin(e, 'react'); } } } }
      if (ar.fl > 0) ar.fl--; }
    if (!H.act) v.lastAct = null;
    if (v.f === 1 && e.hp < e.hpMax * 0.5 && !e.mv) { begin(e, 'phase'); return; }
    if (e.mv || e.st === 'hurt') return;
    if (e.open > 0) { if (!/react|recover|idle|stagger/.test(e.an)) play(e, 'idle', true); return; }
    if (enc.cd > 0) { enc.cd--; keep(e); return; }
    if (v.wantSum) { v.wantSum = 0; begin(e, 'summon'); enc.cd = S(1.0); return; }
    if (v.f === 2) { if (v.cd.taizan === undefined) v.cd.taizan = S(8); else if (!(v.cd.taizan > 0)) { v.cd.taizan = S(enc.diff >= 3 ? 24 : 28); begin(e, 'taizan'); enc.cd = S(1.0); return; } }   /* r3.587.0 */
    const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5); let k;
    if (v.f === 2 && !v.arr && !(v.cd.array > 0)) { k = 'array'; v.cd.array = S(4); }
    else { const L = d < HH() * 1.2 ? ['back', 'fan', 'fan'] : d < HH() * 3 ? ['fan', 'talisman', 'crane'] : ['talisman', 'talisman', 'crane'];
      if (!(v.bar > 0) && !(v.cd.barrier > 0)) L.push('barrier'); if (v.f === 2 && !(v.cd.summon > 0) && v.kids.filter(x => x.st !== 'dead').length < 3) L.push('summon');
      k = L[Math.floor(Math.random() * L.length)]; if (k === 'barrier') v.cd.barrier = S(14); if (k === 'summon') v.cd.summon = S(16); }
    begin(e, k); enc.cd = S(v.f === 1 ? rnd(0.9, 1.4) : rnd(0.7, 1.1));
  }
  function keep(e) { const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), want = HH() * 3.0;
    if (d > want * 1.3) { if (!/walk$/.test(e.an)) play(e, 'walk', true); walkTo(e, H.x - sgn(H.x - e.x) * want, H.y, 1.6); } else if (!/idle$/.test(e.an)) play(e, 'idle', true); if (/idle$/.test(e.an)) toward(e); }

  /* ---------- 繪製 ---------- */
  const loopF = (u, n, t) => A.frameAt(Object.assign({}, u.act[n], { loop: true }), t * TK);
  function drawUnder(enc) { const v = enc.v, u = U(), e = R(enc); if (!u || !e) return;
    for (const f of v.fans) { ctx.save(); ctx.translate(f.x, f.y); ctx.scale(1, 1 / 1.6); G.WARNFX.fan(ctx, f, f.r, f.a - f.half, f.a + f.half, '200,180,255'); ctx.restore(); }
    const ar = v.arr; if (ar) { if (!ar.br) { A.draw(u, loopF(u, 'fx_array_loop', ar.t), ar.x, ar.y, HH() * 4 / 256, false, 0.7); for (const g of ar.gates) A.draw(u, loopF(u, 'fx_minion_gate', ar.t), g[0], g[1], HH() * 1.6 / 240, false, 0.9);
        A.draw(u, ar.hp > 3 ? loopF(u, 'fx_stone_intact', ar.t) : u.act.fx_stone_cracked.f[3], ar.sx, ar.sy - HH() * 0.3, HH() * 1.6 / 243, false, 1); if (ar.fl > 0) G.WARNFX.soft(ctx, ar.sx, ar.sy - HH() * 0.4, HH() * 0.58, HH() * 0.48, '255,255,255', 0.42);
        G.txt('靈石 ' + ar.hp, ar.sx, ar.sy - HH() * 1.1, 11, '#cfe0ff', 'center'); }
      else A.draw(u, u.act.fx_stone_remains.f[3], ar.sx, ar.sy - HH() * 0.2, HH() * 1.4 / 227, false, 0.8); } }
  function drawOver(enc) { const v = enc.v, u = U(), e = R(enc); if (!u || !e) return;
    const tb = u.act.fx_talisman_bolt; for (const s of v.shots) { const fr = A.frameAt(Object.assign({}, tb, { loop: true }), s.t * TK); ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.a); const k = HH() * 0.9 / 247; ctx.drawImage(u.imgs[fr[7]], fr[0], fr[1], fr[2], fr[3], -fr[2] * k / 2, -fr[3] * k / 2, fr[2] * k, fr[3] * k); ctx.restore(); }
    const cf = u.act.fx_crane_flight; for (const c of v.cranes) { const q = c.t / c.life, x = c.sx + (c.tx - c.sx) * q, y = c.sy + (c.ty - c.sy) * q - Math.sin(q * Math.PI) * HH() * 1.5; A.draw(u, A.frameAt(Object.assign({}, cf, { loop: true }), c.t * TK), x, y - HH() * 0.3, HH() * 1.2 / 233, c.tx < c.sx, 1); }
    if (v.bar > 0 && e.st !== 'dead') A.draw(u, loopF(u, 'fx_barrier_loop', v.t), e.x, e.y - HH() * 0.2, HH() * 2.2 / 253, false, 0.6);
    if (v.arr && !v.arr.br && e.st !== 'dead') { ctx.save(); ctx.strokeStyle = `rgba(160,190,255,${0.5 + 0.3 * Math.sin(v.t * 0.3)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(v.arr.sx, v.arr.sy - HH() * 0.5); ctx.lineTo(e.x, e.y - HH() * 0.7); ctx.stroke(); ctx.restore(); }
    if (e.open > 0 && e.st !== 'dead') G.txt('破綻！', e.x, e.y - HH() * e.size * 1.15, 12, '#ffd76a', 'center'); }

  B.reg('seimei', { kit: { melee: e => ({ an: 'p' + e.enc.v.f + '_fan_sweep', off: 0.9, r: 1.4, n: 1, at0: 0.35, part: 'TH1', w: 1.6, P: ['#a24bff', '#f3dcff', '#24143a'], m: 0.7, kb: 1.1 }),
      burst: { name: '安倍晴明　符咒連發！', seq: ['talisman', 'talisman', 'fan'] } },   /* r3.587.0：普攻（扇擊）／爆發 */
    fxK: { crane_impact: 1.4, fan_wave: 1.8, talisman_hit: 1.3 },   /* r3.583.0：原招特效逐一比對判定範圍後放大 */
    name: '安倍晴明', pid: 'seimei', sub: '大繩神殿', unit: 'b_seimei', foes: MINI, hpK: 12, atkK: 1.6, nat: 1, dir: 'x', map: ['D_IZUMO_04'],
    actors: [{ id: N, name: '安倍晴明', pid: 'seimei', size: 1.15, moves: [] }], mv: MV, director, drawUnder, drawOver,
    init(enc) { enc.v = { f: 1, cd: {}, shots: [], fans: [], cranes: [], kids: [], helpers: [], arr: null, bar: 0, t: 0 }; enc.cd = S(1.2); play0(R(enc), 'p1_battle_intro'); },
    finish(enc) { const v = enc.v; const L = v.kids.concat(v.arr ? v.arr.kids : []); for (const k of L) if (k.st !== 'dead') { k.st = 'dead'; k.t = 0; } for (const h of v.helpers) { h.st = 'dead'; h.alpha = 0; } G.E = G.E.filter(x => !v.helpers.includes(x)); v.helpers = []; v.shots = []; v.fans = []; v.cranes = []; v.arr = null; },
    onDamage(e) { if (e.open > 0) { e.st = e.mv ? 'atk' : 'walk'; return true; } return false; } });
  /* r3.673.0：副本頭目補魄力（依 2026-12-11_0900 計畫第三批；只用現有 ep_ 零件、GX 暗場／閃光／大地裂；擊退在 45 的 B.KBRULE） */
  const GXo = () => G.OLB && G.OLB.GX, T5x = () => B.T5 && B.T5(), kk = y => HH() * SC.depth(y);
  const wrapS = (k, fn) => { const o = MV[k]; if (!o) return; const s0 = o.step; o.step = function (e, m) { const r = s0.call(this, e, m); try { fn(e, m); } catch (x) { console.warn('fx+', k, x); } return r; }; };
  const PP = ['#a24bff', '#f3dcff', '#24143a'];
  wrapS('taizan', (e, m) => { const X = GXo(), t = T5x(); if (X && m.t === S(1.5)) X.darken(0.4, S(1.1));
    if (m.t === S(2.2)) { if (X) { X.cracks(m.cx, m.cy, 3.0, { P: PP }); X.flash(0.35, '220,180,255'); } if (t) for (let i = 0; i < 5; i++) if (i !== m.safe) { const [x, y] = m.P[i], k = kk(y); t.part('MA2', x, y - k * 1.3, k * 2.4, { life: 700, col: PP[0], mode: 'lighter', a: 0.9, ink: 0.35, rise: k * 0.8, fi: 0.1 }); t.part('EX2', x, y - k * 0.3, k * 1.6, { life: 420, col: PP[1], mode: 'lighter', a: 0.8, grow: 0.3 }); } } });
  wrapS('fan', (e, m) => { const t = T5x(); if (!t || m.t !== S(0.6)) return; const x = e.x + Math.cos(m.a) * HH() * 1.6, y = e.y + Math.sin(m.a) * HH(), k = kk(y); t.part('WI3', x, y - k * 0.6, k * 3.2, { life: 520, col: '#d8c8ff', mode: 'lighter', a: 0.85, ink: 0.35, rot: m.a, sx0: 0.5, sx1: 1.2 }); });
  wrapS('array', (e, m) => { const X = GXo(), t = T5x(); if (m.t !== S(0.64)) return; if (X) { X.flash(0.25, '220,180,255'); X.cracks(e.x, e.y, 2.4, { P: PP }); } if (t) { const k = kk(e.y); t.part('MA4', e.x, e.y - k * 0.1, k * 4, { sy: 0.45, life: 900, col: PP[0], mode: 'lighter', a: 0.8, ink: 0.3, spin: 0.02, fi: 0.15 }); } });
}));

/* ■ 44_boss_ezo
 * 說明    : 北海蝦夷副本頭目：熊靈＋爐火女神（雙體主王，D_EZO_04 暖爐小屋）；爐火女神・爐火試影（D_EZO_02，單體、只有一階）、熊靈・守域試影（D_EZO_03，單體、只有一階）。
 *           P3 原圖（面向右），兩隻各自兩階段（各自血量 50% 以下進二階）；兩隻錯開出手，同一時間只有一隻出大招。
 *           ‧ 熊靈：熊爪橫掃（前方弧）／撲咬（短撲）／肩撞（短衝撞＋擊退）／咆哮（周身震退）／後撤；
 *             二階＋神力衝鋒（0.74 秒鎖定方向→直線衝鋒，撞牆即煞停）／大地震擊（裂地波沿直線推進）。
 *           ‧ 爐火女神：火球（直線）／爐火橫掃（前方扇）／火柱（主角位置，預警 0.9 秒）／餘燼爆（周身圈）／後撤；
 *             二階＋火蛇（4 條：2 條直行、2 條轉向追人）／火靈護身（6 秒：3 團火靈環身，身邊半徑內每 0.5 秒灼傷一次，不疊加）。
 *           ‧ 其中一隻倒下後，另一隻出手間隔縮短 20%。兩隻都倒下才結束。
 * 依賴    : 26_boss（G.BOSS.reg／api，多 actor）、03_actors（hurtHero）。圖集 b_ezo（bear_*／hearth_*）。
 */
G.MOD(440, '44_boss_ezo', (function () {
  'use strict';
  const B = G.BOSS; if (!B) return;
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { play: play0, fx, lane, circle, inLane, hit, walkTo, dashEnd, S, rnd, sgn, begin, alive, TK, HH } = B.api;
  const U = () => A.get('b_ezo');
  const near = (x, y, r) => Math.hypot(H.x - x, (H.y - y) * 1.6) < r;
  const play = (e, n, l) => play0(e, 'p' + (e.f || 1) + '_' + n, l);
  const toward = e => { e.face = sgn(H.x - e.x) || e.face; };
  const fxs = (e, n, x, y, w) => fx(e, 'fx_' + n, x, y, { s: w / 255 });
  function knock(e, px) { for (let i = 0; i < 6; i++) { const nx = H.x + sgn(H.x - e.x) * px / 6; if (SC.walkable(nx, H.y)) H.x = nx; } }
  function fanHit(x, y, ang, r, half) { const dx = H.x - x, dy = (H.y - y) * 1.6, d = Math.hypot(dx, dy); if (d > r) return false; let a = Math.atan2(dy, dx) - ang; a = Math.atan2(Math.sin(a), Math.cos(a)); return Math.abs(a) < half; }
  function arcMove(clip, at, r, mul, f, kb) { return { go(e, m) { toward(e); play(e, 'guard'); m.cx = e.x + e.face * HH() * e.size * 0.6; circle(m.cx, e.y, HH() * r, S(at)); },
      step(e, m) { if (m.t === S(at) - S(0.3)) play(e, clip); if (m.t === S(at)) { fxs(e, f, m.cx, e.y - HH() * 0.5, HH() * r * 1.8); if (near(m.cx, e.y, HH() * r) && hit(e, mul) && kb) knock(e, HH() * kb); } return m.t > S(at + 0.5); } }; }
  function step(e, m, dist) { const s = sgn(e.x - H.x) || 1; m.p = SC.snap(e.x + s * HH() * dist, e.y + rnd(-25, 25), 'walk', 140) || [e.x, e.y]; m.x0 = e.x; m.y0 = e.y; }
  const slide = (e, m, t0, dur) => { if (m.t > t0 && m.t <= t0 + dur) { const q = (m.t - t0) / dur; e.x = m.x0 + (m.p[0] - m.x0) * q; e.y = m.y0 + (m.p[1] - m.y0) * q; } };
  /* r3.613.0：火靈護身——原本只有三顆小火靈繞圈。加：身上一層往上竄的火焰紗（跟著女神）、傷害範圍邊緣一圈地面火 */
  function auraFx(e) { const t = G.YSK && G.YSK.ELFX && G.YSK.ELFX.on && G.YSK.ELFX.T; if (!t || !t.ep('FI8') || !t.ep('FI5')) return; const k = HH() * SC.depth(e.y), P = ['#ff6a1a', '#ffd9a0', '#3a1408'];
    if (e.aura % 9 === 0) { const ox = (Math.random() - 0.5) * k * 0.5, at = () => [e.x + ox, e.y - k * 0.75];
      t.part('FI8', e.x + ox, e.y - k * 0.75, k * 0.95, { life: 560, mode: 'lighter', col: P[0], a: 0.7, sy: 1.35, grow: 0.15, rise: 26, at }); t.part('FI8', e.x + ox, e.y - k * 0.75, k * 0.8, { life: 480, mode: 'lighter', col: P[1], a: 0.4, sy: 1.3, rise: 26, at }); }
    if (e.aura % 14 === 0) { const a = Math.random() * 6.283, r = k * 1.9; t.part('FI5', e.x + Math.cos(a) * r, e.y + Math.sin(a) * r * 0.35, k * 0.8, { life: 700, mode: 'lighter', col: P[0], a: 0.75, grow: 0.1 }); } }
  const MV = {
    /* r3.587.0：修羅大招「雙神合擊」：女神在主角身後鋪火帶，熊靈震地把主角震向火帶；結束兩人破綻 2 秒 */
    dualSlam: { go(e, m) { toward(e); play(e, 'earth_slam'); circle(e.x, e.y, HH() * 2.6, S(1.3), '230,180,90'); },
      step(e, m) { if (m.t === S(1.3)) { if (B.crack) B.crack(e.x, e.y, 2.8); fxs(e, 'slam_dust', e.x, e.y, HH() * 3); SC.shake = 9; if (near(e.x, e.y, HH() * 2.6) && hit(e, 1.2)) { if (G.knockHero) G.knockHero(e.x, e.y, 2.2); else knock(e, HH() * 2.2); } }
        if (m.t === S(1.6)) { B.kit.breach(e, 2.0); e.open = S(2.0); } return m.t > S(1.7); } },
    dualFire: { go(e, m) { play(e, 'fire_pillar'); const b = e.enc.units.find(u => u.actor === 'bear') || e, d = Math.hypot(H.x - b.x, H.y - b.y) || 1, dx = (H.x - b.x) / d, dy = (H.y - b.y) / d, cx = H.x + dx * HH() * 2.3, cy = H.y + dy * HH() * 1.4;
        m.L = [cx - dy * HH() * 2.6, cy + dx * HH() * 1.6, cx + dy * HH() * 2.6, cy - dx * HH() * 1.6]; lane(...m.L, HH() * 0.9, S(1.1), '250,120,50'); },
      step(e, m) { if (m.t === S(1.1)) { for (let i = 0; i < 3; i++) { const q = (i + 0.5) / 3; if (B.burn) B.burn(m.L[0] + (m.L[2] - m.L[0]) * q, m.L[1] + (m.L[3] - m.L[1]) * q, 1.0, S(3.4)); } e.enc.v.band = { L: m.L, t: 0, life: S(3.4), e }; }
        if (m.t === S(1.6)) { B.kit.breach(e, 2.0); e.open = S(2.0); } return m.t > S(1.7); } },
    /* —— 熊靈 —— */
    claw: arcMove('claw_sweep', 0.6, 1.5, 1.1, 'claw_arc', 0.5),
    roar: { go(e, m) { play(e, 'roar'); circle(e.x, e.y, HH() * 2.4, S(0.7)); }, step(e, m) { if (m.t === S(0.7)) { fxs(e, 'roar_ring', e.x, e.y - HH() * 0.3, HH() * 4.4); if (near(e.x, e.y, HH() * 2.4) && hit(e, 0.8)) knock(e, HH() * 1.3); } return m.t > S(1.2); } },
    bite: { go(e, m) { toward(e); play(e, 'guard'); const dx = H.x - e.x, dy = H.y - e.y, d = Math.hypot(dx, dy) || 1; m.x0 = e.x; m.y0 = e.y; m.p = dashEnd(e.x, e.y, dx / d, dy / d * 0.7, Math.max(0, Math.min(d - HH() * e.size * 0.7, HH() * 2.2))); lane(e.x, e.y, m.p[0], m.p[1], HH() * 1.1, S(0.5)); },
      step(e, m) { if (m.t === S(0.5) - S(0.25)) play(e, 'bite'); slide(e, m, S(0.5), S(0.2));
        if (m.t === S(0.7)) { const hx = e.x + e.face * HH() * e.size * 0.6; fxs(e, 'bite_snap', hx, e.y - HH() * 0.4, HH() * 1.6); if (near(hx, e.y, HH() * 1.0)) hit(e, 1.2); } return m.t > S(1.2); } },
    shove: { go(e, m) { toward(e); play(e, 'guard'); const dx = H.x - e.x, dy = H.y - e.y, d = Math.hypot(dx, dy) || 1; m.x0 = e.x; m.y0 = e.y; m.p = dashEnd(e.x, e.y, dx / d, dy / d * 0.7, HH() * 2.4); m.L = [e.x, e.y, m.p[0], m.p[1]]; lane(...m.L, HH() * 1.3, S(0.6)); },
      step(e, m) { if (m.t === S(0.6) - S(0.2)) play(e, 'shoulder_shove'); slide(e, m, S(0.6), S(0.25));
        if (m.t === S(0.75)) { fxs(e, 'shoulder_impact', e.x + e.face * HH(), e.y - HH() * 0.4, HH() * 2); if (inLane(...m.L, HH() * 0.8) && hit(e, 1.1)) knock(e, HH() * 1.2); } return m.t > S(1.3); } },
    bback: { go(e, m) { play(e, 'backstep'); step(e, m, 2.0); }, step(e, m) { slide(e, m, 0, S(0.4)); return m.t > S(0.7); } },
    charge: { go(e, m) { play(e, 'charge_start'); fxs(e, 'charge_direction', e.x, e.y - HH() * 0.3, HH() * 2.4); },
      step(e, m) { if (m.t === S(0.74)) { toward(e); const dx = H.x - e.x, dy = H.y - e.y, d = Math.hypot(dx, dy) || 1; m.dx = dx / d; m.dy = dy / d * 0.7; m.x0 = e.x; m.y0 = e.y; m.p = dashEnd(e.x, e.y, m.dx, m.dy, HH() * 7); lane(e.x, e.y, m.p[0], m.p[1], HH() * 1.4, S(0.4), '240,170,80'); }
        if (m.t === S(1.14)) play(e, 'charge_loop', true);
        if (m.t > S(1.14) && !m.done) { const nx = e.x + m.dx * 9, ny = e.y + m.dy * 9; if (Math.hypot(m.p[0] - e.x, m.p[1] - e.y) < 10 || !SC.walkable(nx, ny)) { m.done = m.t; play(e, 'charge_brake'); fxs(e, 'brake_debris', e.x, e.y, HH() * 2.2); if (B.stompFx) B.stompFx(e.x + m.dx * HH() * 0.8, e.y, 1.4); SC.shake = 6; } else { e.x = nx; e.y = ny; if ((m.t & 5) === 0 && B.impactFx) B.impactFx(e.x - m.dx * HH() * 0.9, e.y, 0.7); }   /* r3.613.0：衝撞沿路塵浪、煞停地裂 */
          if (!m.hit && near(e.x, e.y, HH() * e.size * 0.7)) { m.hit = 1; if (hit(e, 1.5)) knock(e, HH() * 1.5); } }
        return m.done && m.t - m.done > S(0.8); } },
    slam: { go(e, m) { toward(e); play(e, 'earth_slam'); fxs(e, 'slam_warning', e.x + e.face * HH(), e.y, HH() * 2.4); const a = Math.atan2(H.y - e.y, H.x - e.x); m.L = [e.x, e.y, e.x + Math.cos(a) * HH() * 7, e.y + Math.sin(a) * HH() * 7 * 0.6]; lane(...m.L, HH() * 1.2, S(0.58), '220,180,90'); },
      step(e, m) { if (m.t === S(0.58)) { fxs(e, 'palm_flash', e.x + e.face * HH() * 0.8, e.y, HH() * 1.6); fxs(e, 'slam_dust', e.x + e.face * HH() * 0.8, e.y, HH() * 2); SC.shake = 6; e.enc.v.rifts.push({ L: m.L, t: 0, life: S(0.8), hit: 0 }); } return m.t > S(1.3); } },
    /* —— 爐火女神 —— */
    bolt: { go(e, m) { toward(e); play(e, 'firebolt'); fxs(e, 'palm_charge', e.x + e.face * HH() * 0.4, e.y - HH() * 0.7, HH() * 1.2); },
      step(e, m) { if (m.t === S(0.55)) { fxs(e, 'cast_flash', e.x + e.face * HH() * 0.5, e.y - HH() * 0.7, HH() * 1.2); e.enc.v.bolts.push({ x: e.x + e.face * HH() * 0.5, y: e.y, a: Math.atan2(H.y - e.y, H.x - e.x), t: 0, life: S(1.6), e }); } return m.t > S(1.0); } },
    sweep: { go(e, m) { toward(e); play(e, 'hearth_sweep'); m.a = Math.atan2((H.y - e.y) * 1.6, H.x - e.x); e.enc.v.fans.push({ x: e.x, y: e.y, a: m.a, r: HH() * 2.8, half: 0.6, t: 0, life: S(0.6) }); },
      step(e, m) { if (m.t === S(0.6)) { fxs(e, 'hearth_sweep', e.x + Math.cos(m.a) * HH() * 1.3, e.y + Math.sin(m.a) * HH() * 0.8 - HH() * 0.3, HH() * 2.8); if (fanHit(e.x, e.y, m.a, HH() * 2.8, 0.6)) hit(e, 1.0); } return m.t > S(1.1); } },
    pillar: { go(e, m) { toward(e); play(e, 'fire_pillar'); m.x = H.x; m.y = H.y; circle(m.x, m.y, HH() * 1.0, S(0.9), '250,120,50'); fxs(e, 'pillar_warning', m.x, m.y, HH() * 1.8); },
      step(e, m) { if (m.t === S(0.9)) { fxs(e, 'fire_pillar', m.x, m.y - HH() * 0.8, HH() * 2.2); if (near(m.x, m.y, HH() * 1.0)) hit(e, 1.2); } return m.t > S(1.3); } },
    ember: { go(e, m) { play(e, 'ember_burst'); circle(e.x, e.y, HH() * 1.9, S(0.6), '250,140,60'); },
      step(e, m) { if (m.t === S(0.6)) { fxs(e, 'ember_burst', e.x, e.y - HH() * 0.4, HH() * 3.6); if (near(e.x, e.y, HH() * 1.9) && hit(e, 1.0)) knock(e, HH() * 0.8); } return m.t > S(1.1); } },
    hback: { go(e, m) { play(e, 'backstep'); step(e, m, 2.6); }, step(e, m) { slide(e, m, 0, S(0.4)); return m.t > S(0.7); } },
    serpent: { go(e, m) { toward(e); play(e, 'serpent_cast'); fxs(e, 'palm_charge', e.x, e.y - HH() * 0.8, HH() * 1.6); },
      step(e, m) { if (m.t === S(0.8)) play(e, 'serpent_release');
        if (m.t === S(0.95)) for (let i = 0; i < 4; i++) { const a = Math.atan2(H.y - e.y, H.x - e.x) + [-0.5, -0.17, 0.17, 0.5][i]; e.enc.v.snakes.push({ x: e.x, y: e.y - HH() * 0.3, a, turn: i === 0 || i === 3, t: -i * 4, life: S(2.0), e, hit: 0 }); fxs(e, 'serpent_birth', e.x, e.y - HH() * 0.4, HH() * 1.6); }
        return m.t > S(1.5); } },
    aura: { go(e, m) { play(e, 'aura_start'); fxs(e, 'spirit_birth', e.x, e.y - HH() * 0.6, HH() * 2); },
      step(e, m) { if (m.t === S(0.58)) { e.aura = S(6); G.UI.toast('火靈護身——離女神遠一點'); play(e, 'aura_sustain', true); } return m.t > S(1.0); } },
    /* 轉階 */
    wake: { go(e, m) { play0(e, 'p1_phase_transition'); e.inv = S(1.6); fxs(e, e.actor === 'bear' ? 'divine_wake' : 'phase_wake', e.x, e.y - HH() * 0.6, HH() * 3); G.UI.toast(e.name + '　覺醒'); },
      step(e, m) { if (m.t === S(1.0)) { e.f = 2; play(e, e.actor === 'bear' ? 'divine_roar' : 'idle', e.actor !== 'bear'); } return m.t > S(1.6); } }
  };
  const SET = { bear: { near: ['claw', 'claw', 'bite', 'shove', 'roar'], far: ['shove', 'bite'], p2: ['charge', 'slam'], back: 'bback', want: 1.8 },
    hearth: { near: ['ember', 'sweep', 'hback'], far: ['bolt', 'bolt', 'pillar', 'sweep'], p2: ['serpent', 'aura'], back: 'hback', want: 3.2 } };

  function director(enc) { const v = enc.v; v.t++;
    for (const b of v.bolts) { b.t++; if (B.ptr) B.ptr(b, b.e, HH() * 0.6); b.x += Math.cos(b.a) * 6; b.y += Math.sin(b.a) * 6 * 0.7; if (Math.hypot(H.x - b.x, (H.y - b.y) * 1.4) < HH() * 0.5) { b.t = b.life; hit(b.e, 0.9); fxs(b.e, 'firebolt_hit', b.x, b.y - HH() * 0.5, HH() * 1.4); } } v.bolts = v.bolts.filter(b => b.t < b.life);
    for (const s of v.snakes) { s.t++; if (s.t < 0) continue; if (s.turn && s.t > 20 && s.t < 70) { const w = Math.atan2(H.y - s.y, H.x - s.x), da = Math.atan2(Math.sin(w - s.a), Math.cos(w - s.a)); s.a += Math.max(-0.035, Math.min(0.035, da)); }
      s.x += Math.cos(s.a) * 5; s.y += Math.sin(s.a) * 5 * 0.7; if (!s.hit && Math.hypot(H.x - s.x, (H.y - s.y) * 1.4) < HH() * 0.55) { s.hit = 1; s.t = s.life; hit(s.e, 0.9); fxs(s.e, 'serpent_impact', s.x, s.y - HH() * 0.4, HH() * 1.6); } } v.snakes = v.snakes.filter(s => s.t < s.life);
    for (const f of v.fans) f.t++; v.fans = v.fans.filter(f => f.t < f.life);
    for (const r of v.rifts) { r.t++; const q = r.t / r.life, x = r.L[0] + (r.L[2] - r.L[0]) * q, y = r.L[1] + (r.L[3] - r.L[1]) * q; r.x = x; r.y = y; if (!r.hit && near(x, y, HH() * 0.9)) { r.hit = 1; hit(enc.units[0], 1.2); } } v.rifts = v.rifts.filter(r => r.t < r.life);
    if (v.band) { const b = v.band; if (++b.t > b.life) v.band = null; else if (b.t % 24 === 0 && inLane(...b.L, HH() * 0.9)) hit(b.e, 0.45); }   /* r3.587.0：雙神合擊火帶 */
    const L = alive(enc); if (!L.length) return;
    if (v.dual > 0) v.dual--; if (!v.solo && enc.diff >= 3 && L.length === 2 && v.t > S(10) && !(v.dual > 0) && L.every(u => !u.mv && !(u.open > 0) && u.st !== 'hurt')) {
      v.dual = S(30); const bear = L.find(u => u.actor === 'bear'), hr = L.find(u => u.actor === 'hearth'); if (bear && hr) { B.kit.burstCue(bear, '熊靈・爐火女神　雙神合擊！'); begin(hr, 'dualFire'); begin(bear, 'dualSlam'); hr.mv.big = bear.mv.big = 1; return; } }
    for (const e of L) { if (e.inv > 0) e.inv--; if (e.open > 0) e.open--; if (e.cdm > 0) e.cdm--; if (e.aura > 0) { if (--e.aura === 0) { play(e, 'aura_end'); fxs(e, 'aura_fade', e.x, e.y - HH() * 0.5, HH() * 2); } else if (e.aura % 30 === 0 && near(e.x, e.y, HH() * 1.9)) hit(e, 0.35); if (e.aura > 0) auraFx(e); }
      if (/^(hurt|idle|run|walk|stagger|down)$/.test(e.an)) play(e, e.an, e.aloop); }
    const busy = L.some(e => e.mv && e.mv.big);
    for (const e of L) {
      if (!e.f) e.f = 1; if (e.f === 1 && !v.solo && e.hp < e.hpMax * 0.5 && !e.mv) { begin(e, 'wake'); continue; }
      if (e.mv || e.st === 'hurt') continue;
      if (e.open > 0) { if (!/idle|stagger|recover/.test(e.an)) play(e, 'idle', true); continue; }
      if (e.cdm > 0) { keep(e); continue; }
      const S0 = SET[e.actor], d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5); let list = d < HH() * 2.2 ? S0.near.slice() : S0.far.slice();
      if (d < HH() * 0.8 && e.actor === 'hearth') list = [S0.back, 'ember'];
      if ((e.f === 2 || (v.solo && e.actor === 'bear')) && !busy && !(e.bigCd > 0)) list.push(...(v.solo ? ['slam'] : S0.p2));
      if (e.aura > 0) list = list.filter(k => k !== 'aura');
      const k = list[Math.floor(Math.random() * list.length)]; begin(e, k); if (/charge|slam|serpent|aura/.test(k)) { e.mv.big = 1; e.bigCd = S(7); }
      e.cdm = S(rnd(1.3, 2.0) * (L.length === 1 ? 0.8 : 1) * (v.solo ? 0.8 : 1)); }
    for (const e of L) if (e.bigCd > 0) e.bigCd--;
  }
  function keep(e) { const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), want = HH() * SET[e.actor].want, side = e.actor === 'bear' ? 0 : 40;
    if (Math.abs(d - want) > HH() * 0.5) { if (!/walk$/.test(e.an)) play(e, 'walk', true); walkTo(e, H.x - sgn(H.x - e.x) * want, H.y + side, e.actor === 'bear' ? 1.9 : 1.6); }
    else if (!/idle$|sustain$/.test(e.an)) play(e, 'idle', true); if (/idle$/.test(e.an)) toward(e); }

  /* ---------- 繪製 ---------- */
  const loopF = (u, n, t) => A.frameAt(Object.assign({}, u.act[n], { loop: true }), t * TK);
  function drawUnder(enc) { const v = enc.v, u = U(); if (!u) return;
    for (const f of v.fans) { ctx.save(); ctx.translate(f.x, f.y); ctx.scale(1, 1 / 1.6); G.WARNFX.fan(ctx, f, f.r, f.a - f.half, f.a + f.half, '250,140,60'); ctx.restore(); }
    for (const e of enc.units) if (e.aura > 0 && e.st !== 'dead') { A.draw(u, loopF(u, 'fx_dot_boundary', v.t), e.x, e.y, HH() * 4.2 / 255, false, 0.8); if (e.aura % 30 < 12) A.draw(u, loopF(u, 'fx_dot_pulse', v.t), e.x, e.y, HH() * 3.8 / 255, false, 0.5); }
    for (const r of v.rifts) if (r.x !== undefined) { A.draw(u, loopF(u, 'fx_rift_wave', r.t), r.x, r.y, HH() * 2.4 / 255, r.L[2] < r.L[0], 1); A.draw(u, u.act.fx_ground_cracks.f[2], (r.L[0] + r.x) / 2, (r.L[1] + r.y) / 2, HH() * 2.4 / 255, false, 0.6); } }
  function drawOver(enc) { const v = enc.v, u = U(); if (!u) return;
    const fb = u.act.fx_firebolt; for (const b of v.bolts) { const fr = A.frameAt(Object.assign({}, fb, { loop: true }), b.t * TK); ctx.save(); ctx.translate(b.x, b.y - HH() * 0.6); ctx.rotate(b.a); const k = HH() * 1.2 / 256; ctx.drawImage(u.imgs[fr[7]], fr[0], fr[1], fr[2], fr[3], -fr[2] * k / 2, -fr[3] * k / 2, fr[2] * k, fr[3] * k); ctx.restore(); }
    for (const s of v.snakes) if (s.t >= 0) { const fr = loopF(u, s.turn ? 'fx_serpent_turn' : 'fx_serpent_straight', s.t); ctx.save(); ctx.translate(s.x, s.y - HH() * 0.3); ctx.rotate(s.a); const k = HH() * 1.6 / 255; ctx.drawImage(u.imgs[fr[7]], fr[0], fr[1], fr[2], fr[3], -fr[2] * k / 2, -fr[3] * k / 2, fr[2] * k, fr[3] * k); ctx.restore(); }
    for (const e of enc.units) { if (e.st === 'dead') continue;
      if (e.aura > 0) for (let i = 0; i < 3; i++) { const a = v.t * 0.06 + i * 2.094; A.draw(u, loopF(u, 'fx_fire_spirit', v.t + i * 9), e.x + Math.cos(a) * HH() * 1.0, e.y - HH() * 0.5 + Math.sin(a) * HH() * 0.35, HH() * 0.8 / 255, false, 0.95); }
      if (e.actor === 'bear' && e.f === 2) A.draw(u, loopF(u, 'fx_rage_aura', v.t), e.x, e.y - HH() * 0.6, HH() * 2.4 / 255, false, 0.4);
      if (e.open > 0) G.txt('破綻！', e.x, e.y - HH() * e.size * 1.1, 12, '#ffd76a', 'center'); } }
  function drawSelf(e) { if (!e.enc.v.solo) return false;   // 試影：半透明藍調
    const u = U(); if (!u) return true; const fr = B.api.frameOf(e, e.an, e.at, e.aloop) || B.api.frameOf(e, 'p1_idle', G.t * TK, true); if (!fr) return true;
    ctx.save(); ctx.globalAlpha = 0.75; ctx.filter = 'hue-rotate(170deg) saturate(0.6) brightness(1.15)'; A.draw(u, fr, e.x, e.y, B.api.sc(e), B.api.flip(e.face, 1), 1); ctx.restore();
    if (e.st !== 'dead') { const w = 46, y = e.y - fr[5] * B.api.sc(e) - 6; ctx.fillStyle = 'rgba(10,6,6,.75)'; ctx.fillRect(e.x - w / 2 - 1, y - 1, w + 2, 5); ctx.fillStyle = G.C.red; ctx.fillRect(e.x - w / 2, y, w * Math.max(0, e.hp) / e.hpMax, 3); }
    return true; }
  const common = { fxK: { claw_arc: 1.4, shoulder_impact: 1.5, fire_pillar: 1.25, roar_ring: 1.5, bite_snap: 1.6, firebolt_hit: 1.4, hearth_sweep: 1.3, slam_dust: 1.8, palm_charge: 1.3 },   /* r3.583.0：原招特效對照判定範圍放大 */
    unit: 'b_ezo', atkK: 1.6, nat: 1, dir: 'x', mv: MV, director, drawUnder, drawOver, drawSelf, finish(enc) { const v = enc.v; v.bolts = []; v.snakes = []; v.fans = []; v.rifts = []; for (const e of enc.units) e.aura = 0; },
    onDamage(e) { if (e.open > 0) { e.st = e.mv ? 'atk' : 'walk'; return true; } return false; } };
  B.reg('ezo', Object.assign({ name: '熊靈・爐火女神', sub: '暖爐小屋', hpK: 8, map: ['D_EZO_04'], actors: [{ id: 'bear', name: '熊靈', size: 1.5, moves: [] }, { id: 'hearth', name: '爐火女神', pid: 'hearth_goddess', size: 1.15, moves: [] }],
    init(enc) { enc.v = { bolts: [], snakes: [], fans: [], rifts: [], t: 0 }; enc.units.forEach((e, i) => { e.f = 1; e.cdm = S(1.2 + i * 1.0); }); } }, common));
  B.reg('ezo_shadow', Object.assign({ name: '熊靈・守域試影', sub: '副本小頭目', hpK: 6, map: ['D_EZO_03'], actors: [{ id: 'bear', name: '熊靈試影', size: 1.5, moves: [] }],
    init(enc) { enc.v = { solo: 1, bolts: [], snakes: [], fans: [], rifts: [], t: 0 }; enc.units[0].f = 1; enc.units[0].cdm = S(1.2); } }, common));
  B.reg('ezo_shadow2', Object.assign({ name: '爐火女神・爐火試影', sub: '副本小頭目', hpK: 6, map: ['D_EZO_02'], actors: [{ id: 'hearth', name: '爐火試影', size: 1.15, moves: [] }],
    init(enc) { enc.v = { solo: 1, bolts: [], snakes: [], fans: [], rifts: [], t: 0 }; enc.units[0].f = 1; enc.units[0].cdm = S(1.2); } }, common));
}));

/* ■ 45_boss_mini
 * 說明    : 副本小頭目共用招式模板＋10 隻小頭目（兩兩一組）＋晴明召喚用的頭目分身。
 *           ‧ 模板：前方弧（arc）／周身圈（ring）／直線（lane，可帶突進）／落點（drop，可連落）／扇形多線（fan）／換位（shift）／架盾後震擊（guard）。
 *           ‧ 每隻 2 個專屬招＋無間招（無間難度、血量 50% 以下：專屬招三連發→破勢 2.5 秒），沒有階段變化。
 *           ‧ 兩隻同場時錯開出手（夥伴出招中就先移動）。血量＝同等級小怪 ×5，攻擊 ×1.3。
 *           ‧ 地圖：富士山 D_FUJI_02 弁慶＋伊勢義盛／D_FUJI_03 龜井重清＋常陸坊海尊；天空浮島 D_SKY_02 白虎＋朱雀／D_SKY_03 青龍＋玄武；
 *             出雲大社 D_IZUMO_03 前鬼＋後鬼。
 *           ‧ G.BOSS.MINI.helper()：晴明隨機召喚的頭目分身（鬼王／前鬼＋後鬼／白九尾）也用同一套模板。
 * 依賴    : 26_boss（G.BOSS.reg、actor 各自 unit、api）、03_actors（hurtHero）。圖集 b_mb_*、b_oni、b_kyubi。
 */
G.MOD(450, '45_boss_mini', (function () {
  'use strict';
  const B = G.BOSS; if (!B) return;
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { play, fx, lane, circle, inLane, hit, walkTo, dashEnd, S, rnd, sgn, begin, TK, HH } = B.api;
  const near = (x, y, r) => Math.hypot(H.x - x, (H.y - y) * 1.6) < r;
  const toward = e => { e.face = sgn(H.x - e.x) || e.face; };
  /* 招式表：t＝類型、c＝動作片段、r＝範圍（身高倍）、at＝預兆秒、m＝倍率、f＝特效、n＝連發、len＝直線長、dash＝突進、kb＝擊退 */
  const DEF = G.DATA['45_boss_mini'].DEF;
  /* r3.36.1：天空浮島四聖獸放大（主角的 2.2～2.6 倍，才有神獸的份量）；招式範圍、突進距離 ×1.5，線寬 ×1.25，跟體型相稱。血量、傷害不變。 */
  for (const [k, sz] of [['byakko', 2.2], ['suzaku', 2.4], ['seiryu', 2.6], ['genbu', 2.4]]) { const d = DEF[k]; d.size = sz; d.range *= 1.5; for (const mv of d.moves) { if (mv.r) mv.r *= 1.5; if (mv.len) mv.len *= 1.5; if (mv.w) mv.w *= 1.25; } }
  const fxw = (e, n) => { const u = A.get(e.unit), r = u && u.act[n]; return r ? r.f[Math.min(1, r.f.length - 1)][2] : 200; };
  let GXON = 0; const fxAt = (e, n, x, y, w) => { if (n) fx(e, n, x, y, GXON ? { s: w / fxw(e, n), nat: 1, old: 1 } : { s: w / fxw(e, n), nat: 1 }); };   /* r3.622.0：有專屬新特效的招，不再套用依名稱判斷的通用替換 */
  /* 單一招式（m.s＝招式表項目） */
  const MV = {
    mini: { go(e, m) { const s = m.s; toward(e); m.at = S(s.at * 1.35);   /* r3.20.3：預兆延長 35%，留閃避時間 */ m.n = s.n || 1; m.i = 0; m.t0 = 0; play(e, idleN(e), true); prep(e, m, s); },
      step(e, m) { const s = m.s, k = m.t - m.t0;
        if (s.t === 'counter') { if (m.cnt && !m.fired) { m.fired = m.t; e.guard = 0; toward(e); play(e, s.c2 || s.c); circle(e.x, e.y, HH() * s.r, S(0.25), '250,210,90'); G.UI.toast('被看穿了——反擊！'); }
          if (m.fired) { if (m.t === m.fired + S(0.25)) { fxAt(e, s.f, e.x, e.y - HH() * 0.3, HH() * s.r * 2); gx(e, m, s); if (near(e.x, e.y, HH() * s.r)) hit(e, s.m); } return m.t > m.fired + S(0.8); }
          if (k === 1) play(e, s.c); if (k >= m.at) { e.guard = 0; e.open = S(s.post || 0.8); play(e, idleN(e), true); return true; } return false; }
        if (k === Math.max(1, m.at - S(0.35))) play(e, m.i && s.c2 ? s.c2 : s.c);
        if (m.dash && k > m.at && k <= m.at + S(0.18)) { const q = (k - m.at) / S(0.18); e.x = m.x0 + (m.end[0] - m.x0) * q; e.y = m.y0 + (m.end[1] - m.y0) * q; }
        if (m.jump && k <= m.at) { const q = k / m.at; e.x = m.x0 + (m.tx - m.x0) * q; e.y = m.y0 + (m.ty - m.y0) * q; e.lift = Math.sin(q * Math.PI) * HH() * 0.9; }
        if (k === m.at) { e.lift = 0; resolve(e, m, s); if (s.t === 'guard') e.shield = 0; if (s.post && m.i + 1 >= m.n) e.open = S(s.post); }
        if (m.i + 1 < m.n && k === m.at + S(s.gap || 0.4)) { m.i++; m.t0 = m.t; prep(e, m, s); return false; }
        const done = m.i + 1 >= m.n && k > m.at + S(0.55); if (done && m.pair) { e.open = S(1.5); B.kit.breach(e, 1.5); } return done; },   /* r3.588.0：組合技結束破綻 */
      stop(e) { e.lift = 0; e.shield = 0; e.guard = 0; } },
    mugen: { go(e, m) { m.q = (e.md.mugen || [0, 1, 0]).map(i => e.md.moves[i]); if (G.GDIFF && G.GDIFF.i() === 3) m.q = m.q.slice(0, 2);   /* r3.588.0：修羅二連、無間三連 */ m.j = 0; G.UI.toast(e.name + '　無間'); beginSub(e, m); },
      step(e, m) { const sm = m.sub; sm.t++; if (MV.mini.step(e, sm)) { if (++m.j < m.q.length) beginSub(e, m); else if (!m.br) { m.br = m.t; play(e, e.md.brk || 'break'); e.open = S(2.5); } }
        return m.br && m.t - m.br > S(0.6); },
      stop(e) { e.lift = 0; e.shield = 0; } }
  };
  function beginSub(e, m) { m.sub = { k: 'mini', t: 0, s: Object.assign({}, m.q[m.j], { at: m.q[m.j].at * 0.75 }) }; MV.mini.go(e, m.sub); }
  const idleN = e => e.md && e.md.idleN ? e.md.idleN(e) : 'idle', walkN = e => e.md.walkN ? e.md.walkN(e) : e.md.walk;
  function prep(e, m, s) { const a = Math.atan2((H.y - e.y) * 1.6, H.x - e.x), Lr = HH() * (s.len || 0);
    if (s.tf && !m.i) fxAt(e, s.tf, e.x, e.y - HH() * e.size * 0.55, HH() * e.size * 1.8);
    if (s.t === 'counter') { e.guard = 1; m.at = S(s.at * 1.35);   /* r3.20.3：預兆延長 35%，留閃避時間 */ circle(e.x, e.y, HH() * 0.8, m.at, '250,210,90'); return; }
    if (s.t === 'cross') { const h = Lr / 2; m.Ls = [[H.x - h, H.y - h / 1.6, H.x + h, H.y + h / 1.6], [H.x - h, H.y + h / 1.6, H.x + h, H.y - h / 1.6]]; for (const L of m.Ls) lane(...L, HH() * s.w, m.at); return; }
    if (s.t === 'arc') { m.cx = e.x + e.face * HH() * e.size * 0.6; m.cy = e.y; circle(m.cx, m.cy, HH() * s.r, m.at); }
    else if (s.t === 'ring' || s.t === 'guard') { circle(e.x, e.y, HH() * s.r, m.at, s.t === 'guard' ? '230,200,90' : undefined); if (s.t === 'guard') { e.shield = 0.6; G.UI.toast(e.name + '架勢——減傷'); } }
    else if (s.t === 'lane') { if (!(s.same && m.L)) m.L = [e.x, e.y, e.x + Math.cos(a) * Lr, e.y + Math.sin(a) * Lr / 1.6]; lane(...m.L, HH() * s.w, m.at, s.proj ? '230,220,140' : undefined);
      if (s.dash) { m.dash = 1; m.x0 = e.x; m.y0 = e.y; const d = Math.hypot(m.L[2] - e.x, m.L[3] - e.y) || 1; m.end = dashEnd(e.x, e.y, (m.L[2] - e.x) / d, (m.L[3] - e.y) / d, Lr * 0.75); } }
    else if (s.t === 'fan') { m.Ls = [-0.35, 0, 0.35].map(o => [e.x, e.y, e.x + Math.cos(a + o) * Lr, e.y + Math.sin(a + o) * Lr / 1.6]); for (const L of m.Ls) lane(...L, HH() * s.w, m.at); }
    else if (s.t === 'drop') { const ox = s.spread ? (m.i - ((s.n || 1) - 1) / 2) * HH() * s.spread : 0, p = SC.snap((s.spread && m.i ? m.bx : H.x) + ox, s.spread && m.i ? m.by : H.y, 'walk', 100) || [H.x, H.y]; if (!m.i) { m.bx = H.x; m.by = H.y; } m.dx = p[0]; m.dy = p[1]; circle(m.dx, m.dy, HH() * s.r, m.at);
      if (s.jump) { m.jump = 1; m.x0 = e.x; m.y0 = e.y; m.tx = m.dx - sgn(H.x - e.x) * HH() * 0.2; m.ty = m.dy; } }
    else if (s.t === 'shift') { const sd = Math.random() < 0.5 ? 1 : -1, p = SC.snap(e.x + sgn(e.x - H.x) * HH() * 1.5, e.y + sd * HH() * 1.2, 'walk', 120) || [e.x, e.y]; m.dash = 1; m.x0 = e.x; m.y0 = e.y; m.end = p; m.at = S(0.3); } }
  function resolve(e, m, s) { GXON = GX[e.unit + ':' + s.c] || (GXT[e.unit] && GXT[e.unit][s.t]) ? 1 : 0; const k = e.unit === 'b_mb_benkei' || e.unit === 'b_mb_genbu' || e.unit === 'b_oni' ? 6 : 0; if (k) SC.shake = Math.max(SC.shake || 0, 4);
    if (s.t === 'arc') { fxAt(e, s.f, m.cx, m.cy - HH() * 0.5, HH() * s.r * 1.8); if (near(m.cx, m.cy, HH() * s.r)) hit(e, s.m); }
    else if (s.t === 'ring' || s.t === 'guard') { fxAt(e, s.f, e.x, e.y - HH() * 0.3, HH() * s.r * 2); if (near(e.x, e.y, HH() * s.r)) hit(e, s.m); }
    else if (s.t === 'lane') { fxAt(e, s.f, (m.L[0] + m.L[2]) / 2, (m.L[1] + m.L[3]) / 2 - HH() * 0.5, HH() * (s.len || 3) * 0.8); if (s.proj) e.enc.v.mshots = (e.enc.v.mshots || []).concat([{ L: m.L, t: 0, life: 14, u: e.unit, n: s.proj }]); if (inLane(...m.L, HH() * s.w * 0.6)) hit(e, s.m); }
    else if (s.t === 'fan' || s.t === 'cross') { let h = 0; for (const L of m.Ls) { fxAt(e, s.f, (L[0] + L[2]) / 2, (L[1] + L[3]) / 2 - HH() * 0.5, HH() * s.len * 0.7); if (inLane(...L, HH() * s.w * 0.6)) h = 1; } if (h) hit(e, s.m); }
    else if (s.t === 'drop') { fxAt(e, s.f, m.dx, m.dy - HH() * 0.3, HH() * s.r * 2); if (near(m.dx, m.dy, HH() * s.r) && hit(e, s.m) && s.bind) e.enc.v.bindT = S(s.bind); }
    else if (s.t === 'shift') fxAt(e, s.f, m.x0, m.y0, HH() * 1.6);
    gx(e, m, s); GXON = 0; }
  /* r3.622.0：小頭目每招專屬 Gemini 特效（疊在原本的專屬圖上；位置＝實際命中點，色＝頭目色） */
  const GP = G.DATA['45_boss_mini'].GP;
  const along = (L, n, cb) => { for (let i = 0; i < n; i++) { const q = (i + 0.5) / n; cb(L[0] + (L[2] - L[0]) * q, L[1] + (L[3] - L[1]) * q, i); } };
  const GX = {
    'b_mb_benkei:sweep': (e, m, s, P, k) => { B.slashFx(m.cx, m.cy - k * 0.5, k * 1.3, e.face, P, 'SL2'); B.impactFx(m.cx + e.face * k * 0.5, m.cy, 0.9, P); },
    'b_mb_benkei:stamp': (e, m, s, P, k) => B.stompFx(e.x, e.y, s.r, P),
    'b_mb_benkei:vow': (e, m, s, P, k) => { B.roarFx(e, P); B.inkFx('MA1', e.x, e.y - k * 0.5, HH() * s.r * 1.8, P, { life: 600, grow: 0.25, a: 0.6 }); },
    'b_mb_ise:aim': (e, m, s, P, k) => { B.thrustFx(m.L[0] + (m.L[2] - m.L[0]) * 0.5, m.L[1] + (m.L[3] - m.L[1]) * 0.5 - k * 0.5, k * 1.2, sgn(m.L[2] - m.L[0]) || e.face, P); B.inkFx('SL9', m.L[2], m.L[3] - k * 0.5, k * 0.8, P, { life: 240 }); },
    'b_mb_ise:sidestep': (e, m, s, P, k) => B.galeFx(m.x0, m.y0, sgn(m.end[0] - m.x0) || -e.face, 1.6, P, 0.7),
    'b_mb_kamei:downslash': (e, m, s, P, k) => { B.slashFx(m.L[2], m.L[3] - k * 0.6, k * 1.3, e.face, P, 'SL1', -1.2); B.inkFx('SL7', m.L[2], m.L[3] - k * 0.55, k * 1.4, P, { life: 380, grow: 0.15 }); B.impactFx(m.L[2], m.L[3], 0.9, P); },
    'b_mb_kamei:returncut': (e, m, s, P, k) => { B.slashFx(e.x + k * 0.6, e.y - k * 0.5, k * 1.1, 1, P, 'SL1'); B.slashFx(e.x - k * 0.6, e.y - k * 0.5, k * 1.1, -1, P, 'SL1'); B.impactFx(e.x, e.y, 0.6, P); },
    'b_mb_kamei:turncut': (e, m, s, P, k) => B.slashFx(m.cx, m.cy - k * 0.5, k * 1.2, e.face, P, 'SL2', -0.35),
    'b_mb_kaison:staff_tap': (e, m, s, P, k) => { B.inkFx('DV4', m.dx, m.dy - k * 0.3, HH() * s.r * 1.8, P, { life: 420, grow: 0.3 }); B.impactFx(m.dx, m.dy, 0.5, P); },
    'b_mb_kaison:echo': (e, m, s, P, k) => B.streamFx(m.L[0], m.L[1] - k * 0.5, m.L[2], m.L[3] - k * 0.5, P),
    'b_mb_kaison:seal': (e, m, s, P, k) => { B.inkFx('MA1', e.x, e.y - k * 0.5, HH() * s.r * 2, P, { life: 640, grow: 0.25, a: 0.8 }); B.inkFx('DV4', e.x, e.y - k * 0.4, HH() * s.r * 1.6, P, { life: 420 }); },
    'b_mb_byakko:pounce': (e, m, s, P, k) => { B.stompFx(m.dx, m.dy, s.r, P); B.clawFx(m.dx, m.dy - k * 0.5, k, e.face, P, 'CL8'); },
    'b_mb_byakko:rush': (e, m, s, P, k) => { B.galeFx(m.x0, m.y0, sgn(m.end[0] - m.x0) || e.face, Math.abs(m.end[0] - m.x0) / HH() + 1, P); B.clawFx(m.end[0] + e.face * k * 0.5, m.end[1] - k * 0.5, k, e.face, P); },
    'b_mb_byakko:turn_claw': (e, m, s, P, k) => B.clawFx(m.cx, m.cy - k * 0.5, k * 1.2, e.face, P, 'CL8'),
    'b_mb_suzaku:skim': (e, m, s, P, k) => along(m.L, 4, (x, y, i) => B.inkFx('FI4', x, y - k * 0.3, k * 0.9, P, { life: 520 + i * 60, grow: 0.2 })),
    'b_mb_suzaku:feather_cast': (e, m, s, P, k) => { for (const L of m.Ls) B.inkFx('FI8', L[2], L[3] - k * 0.3, k * 0.8, P, { life: 420, grow: 0.25 }); },
    'b_mb_suzaku:flare': (e, m, s, P, k) => { B.inkFx('EX8', e.x, e.y - k * 0.4, HH() * s.r * 1.8, P, { life: 520, grow: 0.3 }); B.impactFx(e.x, e.y, 0.8, P); },
    'b_mb_seiryu:dragon_lance': (e, m, s, P, k) => { B.streamFx(m.x0, m.y0 - k * 0.5, m.end[0], m.end[1] - k * 0.5, P); B.thrustFx(m.end[0], m.end[1] - k * 0.5, k, sgn(m.end[0] - m.x0) || e.face, P); },
    'b_mb_seiryu:tail_wave': (e, m, s, P, k) => { B.inkFx('P3_4', m.cx, m.cy - k * 0.4, HH() * s.r * 1.6, P, { life: 520, grow: 0.25 }); B.slashFx(m.cx, m.cy - k * 0.5, k * 1.2, e.face, P, 'SL2'); },
    'b_mb_seiryu:coil_release': (e, m, s, P, k) => { const R = HH() * s.r * 0.7; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.6; B.inkFx('P3_4', e.x + Math.cos(a) * R, e.y + Math.sin(a) * R * 0.5 - k * 0.3, k * 1.1, P, { life: 480, grow: 0.25 }); } B.impactFx(e.x, e.y, 0.8, P); },
    'b_mb_genbu:stomp': (e, m, s, P, k) => B.stompFx(e.x, e.y, s.r, P),
    'b_mb_genbu:serpent_strike': (e, m, s, P, k) => B.biteFx(m.L[2], m.L[3] - k * 0.5, k, sgn(m.L[2] - m.L[0]) || e.face, P),
    'b_mb_genbu:brace': (e, m, s, P, k) => { B.inkFx('MA1', e.x, e.y - k * 0.5, HH() * s.r * 1.8, P, { life: 640, grow: 0.2, a: 0.75 }); B.impactFx(e.x, e.y, 0.9, P); },
    'b_mb_zenki:cleave': (e, m, s, P, k) => { B.slashFx(m.cx, m.cy - k * 0.5, k * 1.3, e.face, P, 'SL2'); B.stompFx(m.cx + e.face * k * 0.4, m.cy, 0.8, P); },
    'b_mb_zenki:rush': (e, m, s, P, k) => { B.galeFx(m.x0, m.y0, sgn(m.end[0] - m.x0) || e.face, Math.abs(m.end[0] - m.x0) / HH() + 1, P); B.impactFx(m.end[0], m.end[1], 0.8, P); },
    'b_mb_zenki:guard': (e, m, s, P, k) => B.stompFx(e.x, e.y, s.r, P),
    'b_mb_goki:pour': (e, m, s, P, k) => { B.streamFx(m.L[0], m.L[1] - k * 0.5, m.L[2], m.L[3] - k * 0.3, P); B.inkFx('P3_4', m.L[2], m.L[3] - k * 0.3, k * 1.2, P, { life: 480, grow: 0.25 }); },
    'b_mb_goki:flow': (e, m, s, P, k) => { B.inkFx('P3_4', m.dx, m.dy - k * 0.3, HH() * s.r * 1.8, P, { life: 520, grow: 0.25 }); B.impactFx(m.dx, m.dy, 0.6, P); },
    'b_mb_goki:seal': (e, m, s, P, k) => { B.inkFx('MA1', e.x, e.y - k * 0.5, HH() * s.r * 2, P, { life: 640, grow: 0.25, a: 0.8 }); B.inkFx('P3_4', e.x, e.y - k * 0.3, HH() * s.r * 1.4, P, { life: 420 }); },
    'b_mb_komakin:claw': (e, m, s, P, k) => B.clawFx(m.cx, m.cy - k * 0.5, k * 1.2, e.face, P, 'CL8'),
    'b_mb_komakin:beam': (e, m, s, P, k) => { B.streamFx(m.L[0], m.L[1] - k * 0.6, m.L[2], m.L[3] - k * 0.5, P); B.inkFx('SL9', m.L[2], m.L[3] - k * 0.5, k, P, { life: 280 }); },
    'b_mb_komakin:leap': (e, m, s, P, k) => B.stompFx(m.dx, m.dy, s.r, P),
    'b_mb_kinhannya:claw': (e, m, s, P, k) => B.clawFx(m.cx, m.cy - k * 0.5, k * 1.2, e.face, P, 'CL2'),
    'b_mb_kinhannya:blink': (e, m, s, P, k) => { B.smokeFx(m.dx, m.dy, k * 0.9, P); B.inkFx('DV4', m.dx, m.dy - k * 0.5, k * 1.4, P, { life: 360 }); },
    'b_mb_kinhannya:curse': (e, m, s, P, k) => { B.inkFx('MA1', m.dx, m.dy - k * 0.3, HH() * s.r * 2, P, { life: 640, grow: 0.2, a: 0.8 }); B.inkFx('P3_9', m.dx, m.dy - k * 0.4, HH() * s.r * 1.6, P, { life: 900, grow: 0.3, a: 0.5, mode: 'source-over' }); },
    'b_mb_akaorochi:bite': (e, m, s, P, k) => B.biteFx(m.L[2], m.L[3] - k * 0.5, k * 1.1, sgn(m.L[2] - m.L[0]) || e.face, P),
    'b_mb_akaorochi:breath': (e, m, s, P, k) => { for (const L of m.Ls) along(L, 3, (x, y, i) => B.inkFx('FI4', x, y - k * 0.3, k * (0.7 + i * 0.15), P, { life: 480 + i * 60, grow: 0.2 })); },
    'b_mb_akaorochi:sweep': (e, m, s, P, k) => { B.slashFx(m.cx, m.cy - k * 0.4, k * 1.4, e.face, P, 'SL2'); B.impactFx(m.cx + e.face * k * 0.5, m.cy, 1.0, P); },
    'b_fumu_toki:horizontal_cut': (e, m, s, P, k) => B.slashFx(m.cx, m.cy - k * 0.5, k * 1.2, e.face, P, 'SL2'),
    'b_fumu_toki:pursuit_thrust': (e, m, s, P, k) => B.thrustFx((m.L[0] + m.L[2]) / 2, (m.L[1] + m.L[3]) / 2 - k * 0.5, k * 1.2, sgn(m.L[2] - m.L[0]) || e.face, P),
    'b_fumu_toki:return_cut': (e, m, s, P, k) => { B.slashFx(e.x + k * 0.6, e.y - k * 0.5, k * 1.1, 1, P, 'SL1'); B.slashFx(e.x - k * 0.6, e.y - k * 0.5, k * 1.1, -1, P, 'SL1'); },
    'b_fumu_toki:seal_throw': (e, m, s, P, k) => { B.inkFx('DV4', m.dx, m.dy - k * 0.4, HH() * s.r * 1.8, P, { life: 420, grow: 0.3 }); B.impactFx(m.dx, m.dy, 0.6, P); },
    'b_fumu_tetsuzo:spear_thrust': (e, m, s, P, k) => { B.thrustFx((m.L[0] + m.L[2]) / 2, (m.L[1] + m.L[3]) / 2 - k * 0.5, k * 1.6, sgn(m.L[2] - m.L[0]) || e.face, P); B.inkFx('SL9', m.L[2], m.L[3] - k * 0.5, k * 0.9, P, { life: 260 }); B.impactFx(m.L[2], m.L[3], 0.5, P); },
    'b_fumu_tetsuzo:return_sweep': (e, m, s, P, k) => { B.slashFx(m.cx, m.cy - k * 0.4, k * 1.3, e.face, P, 'SL2'); B.impactFx(m.cx + e.face * k * 0.4, m.cy, 0.7, P); },
    'b_fumu_tetsuzo:flag_command': (e, m, s, P, k) => B.roarFx(e, P),
    'b_fumu_tetsuzo:guard_retreat': (e, m, s, P, k) => B.inkFx('MA1', e.x, e.y - k * 0.5, HH() * s.r * 1.8, P, { life: 600, grow: 0.2, a: 0.75 }),
    'b_fumu_gensaku:cancel_seals': (e, m, s, P, k) => { B.inkFx('DV4', m.dx, m.dy - k * 0.4, HH() * s.r * 1.8, P, { life: 420, grow: 0.3 }); B.impactFx(m.dx, m.dy, 0.5, P); },
    'b_fumu_gensaku:baton_line': (e, m, s, P, k) => B.streamFx(m.L[0], m.L[1] - k * 0.5, m.L[2], m.L[3] - k * 0.4, P),
    'b_fumu_gensaku:road_seals': (e, m, s, P, k) => { B.inkFx('DV4', m.dx, m.dy - k * 0.3, HH() * s.r * 1.6, P, { life: 420, grow: 0.3 }); B.stompFx(m.dx, m.dy, s.r * 0.7, P); },
    'b_fumu_gensaku:formation_hold': (e, m, s, P, k) => B.inkFx('MA1', e.x, e.y - k * 0.5, HH() * s.r * 1.8, P, { life: 600, grow: 0.2, a: 0.75 })
  };
  /* r3.623.0：隱藏王 13 招：依招式類型＋頭目屬性（賴光＝刀、梟王＝夜風爪羽、建御雷＝雷劍）；役小角維持原樣 */
  const end_ = (m, e) => m.end || [m.L ? m.L[2] : e.x, m.L ? m.L[3] : e.y];
  const bolt = (x, y, k) => { if (!(B.fxNew && B.fxNew('fx_sky_bolt', x, y, k * 2, 1))) B.impactFx(x, y, 0.8); };
  const GXT = {
    b_yorimitsu: { P: ['#e8e0d0', '#ffffff', '#3a1010'],
      arc: (e, m, s, P, k) => { B.slashFx(m.cx, m.cy - k * 0.5, k * Math.max(1.1, s.r * 0.9), e.face, P, m.i % 2 ? 'SL1' : 'SL2', m.i % 2 ? 0.4 : 0); if (s.r >= 1.4) B.impactFx(m.cx + e.face * k * 0.4, m.cy, 0.6, P); },
      lane: (e, m, s, P, k) => { const q = end_(m, e), f = sgn(m.L[2] - m.L[0]) || e.face; if (m.dash) { B.galeFx(m.x0, m.y0, f, Math.abs(q[0] - m.x0) / HH() + 0.6, P, 0.6); B.slashFx(q[0] + f * k * 0.4, q[1] - k * 0.5, k * 1.1, f, P, 'SL1', -0.3); } else if (s.w > 1.2) { along(m.L, 3, (x, y, i) => B.inkFx('SL2', x, y - k * 0.5, k * 1.5, P, { f, life: 380 + i * 80, grow: 0.15, sx0: 0.6, sx1: 1.1 })); B.impactFx(m.L[2], m.L[3], 0.9, P); } else { B.streamFx(m.L[0], m.L[1] - k * 0.5, m.L[2], m.L[3] - k * 0.5, P, 0.9); B.thrustFx(m.L[2] - f * k * 0.8, m.L[3] - k * 0.5, k * 1.2, f, P); } },
      counter: (e, m, s, P, k) => { B.slashFx(e.x + e.face * k * 0.5, e.y - k * 0.5, k * 1.3, e.face, P, 'SL1', 0.7); B.slashFx(e.x + e.face * k * 0.5, e.y - k * 0.5, k * 1.3, e.face, P, 'SL1', -0.7); B.impactFx(e.x + e.face * k * 0.6, e.y, 0.8, P); } },
    b_owl: { P: ['#7a86c8', '#eef0ff', '#121428'],
      arc: (e, m, s, P, k) => { B.clawFx(m.cx, m.cy - k * 0.5, k * Math.max(1.1, s.r * 0.8), e.face, P, s.r >= 2 ? 'CL8' : 'CL2'); if (s.r >= 2) B.galeFx(e.x, e.y, e.face, s.r, P, 0.7); },
      lane: (e, m, s, P, k) => { const q = end_(m, e), f = sgn(m.L[2] - m.L[0]) || e.face; if (m.dash) { B.galeFx(m.x0, m.y0, f, Math.abs(q[0] - m.x0) / HH() + 0.6, P); B.clawFx(q[0] + f * k * 0.4, q[1] - k * 0.5, k, f, P); } else along(m.L, s.w > 1.5 ? 3 : 2, (x, y, i) => B.inkFx(i % 2 ? 'WI6' : 'WI4', x, y - k * 0.5, k * (1.2 + s.w * 0.3), P, { f, life: 460, grow: 0.25, sx0: 0.6, sx1: 1.1 })); },
      fan: (e, m, s, P, k) => { for (const L of m.Ls) B.inkFx('WI6', L[2], L[3] - k * 0.5, k * 1.1, P, { f: sgn(L[2] - L[0]) || e.face, life: 420, grow: 0.25 }); },
      drop: (e, m, s, P, k) => { if (m.jump) { B.stompFx(m.dx, m.dy, s.r, P); B.clawFx(m.dx, m.dy - k * 0.5, k, e.face, P, 'CL8'); } else { B.inkFx('WI4', m.dx, m.dy - k * 0.4, HH() * s.r * 1.8, P, { life: 460, grow: 0.3 }); B.impactFx(m.dx, m.dy, 0.6, P); } },
      cross: (e, m, s, P, k) => { for (const L of m.Ls) B.streamFx(L[0], L[1] - k * 0.4, L[2], L[3] - k * 0.4, P); },
      counter: (e, m, s, P, k) => { B.clawFx(e.x + e.face * k * 0.6, e.y - k * 0.5, k * 1.3, e.face, P, 'CL8'); B.galeFx(e.x, e.y, e.face, 1.6, P, 0.7); } },
    b_takemikazuchi: { P: ['#ffd65a', '#fffbe0', '#2a2008'],
      arc: (e, m, s, P, k) => { B.slashFx(m.cx, m.cy - k * 0.5, k * Math.max(1.1, Math.min(2.4, s.r * 0.8)), e.face, P, 'SL2'); if (s.r >= 2.5) { B.stompFx(m.cx, m.cy, s.r * 0.8, P); for (let i = -1; i <= 1; i++) bolt(m.cx + i * HH() * s.r * 0.5, m.cy + i * k * 0.2, k); } else if (s.r >= 1.8) B.impactFx(m.cx + e.face * k * 0.5, m.cy, 0.8, P); },
      lane: (e, m, s, P, k) => { const q = end_(m, e), f = sgn(m.L[2] - m.L[0]) || e.face; if (m.dash) { B.galeFx(m.x0, m.y0, f, Math.abs(q[0] - m.x0) / HH() + 0.6, P, 0.6); B.slashFx(q[0] + f * k * 0.4, q[1] - k * 0.5, k * 1.1, f, P, 'SL1'); } else { B.streamFx(m.L[0], m.L[1] - k * 0.5, m.L[2], m.L[3] - k * 0.5, P); B.inkFx('SL9', m.L[2], m.L[3] - k * 0.5, k, P, { life: 260 }); } },
      drop: (e, m, s, P, k) => { bolt(m.dx, m.dy, k); B.impactFx(m.dx, m.dy, Math.min(1.2, s.r * 0.7), P); } }
  };
  function gx(e, m, s) { const T = GXT[e.unit]; if (T && T[s.t] && !GX[e.unit + ':' + s.c]) { if (!B.inkFx) return; try { T[s.t](e, m, s, T.P, HH() * Math.min(1.4, e.size || 1)); } catch (er) { B.MINI.err = er.message; } return; }
    const f = GX[e.unit + ':' + s.c]; if (!f || !B.inkFx) return; try { f(e, m, s, GP[e.unit], HH() * Math.min(1.4, e.size || 1)); } catch (er) { B.MINI.err = er.message; } }
  const MP = ['#d8c8a8', '#fff4e0', '#2a2218'];
  function autoMelee(e, L, sz) { const s = (L || []).find(s => /^(arc|ring|lane|cross)$/.test(s.t) && !s.proj && !s.jump && !s.dash) || (L || []).find(s => s.c && !/guard|counter/.test(s.t)); if (!s) return null;
    return { an: s.c, off: 0.6 + 0.4 * sz, r: 1.1 + 0.35 * sz, n: e.md.range >= 3 ? 1 : 2, at0: 0.38, at1: 0.22, part: 'SL2', w: 1.6 * Math.max(1, sz * 0.8), P: e.md.melP || MP, m: 0.75, kb: 0.9 }; }
  /* 待機：保持距離、輪流出手 */
  function idle(e) { const md = e.md; if (!md) return false; if (e.st === 'hurt') return false;
    if (e.open > 0) { if (!/idle|break|stagger|recover/.test(e.an)) play(e, idleN(e), true); return true; }
    const enc = e.enc, mates = (e.mates || enc.units).filter(u => u !== e && u.st !== 'dead'), d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), want = HH() * md.range;
    if (e.mcd > 0) e.mcd--;
    /* r3.588.0：普攻（無地面警示）／近身技：沒有自訂 kit 的小頭目、隱藏王、試煉自動產生（取目前可用招式的第一個近戰動作） */
    if (e.mcd <= 1 && !e.D.kit && !mates.some(u => u.mv)) { const sz = Math.min(2.4, e.size || 1), L0 = md.pick ? md.pick(e) : md.moves;
      if (d < HH() * (1.3 + 0.35 * sz) && Math.random() < 0.45) { e.kit = { melee: autoMelee(e, L0, sz) }; if (e.kit.melee) { begin(e, '__melee'); e.mcd = S(rnd(1.0, 1.5) * (md.cdK || 1)); return true; } }
      if (md.range < 2.6 && d > HH() * (3.4 + sz * 0.4) && G.t > (e._cc || 0) && Math.random() < 0.5) { e._cc = G.t + S(5); e.kit = { melee: autoMelee(e, L0, sz), close: { an: walkN(e), at: 0.25, max: 3.4 + sz * 0.6, v: 24, jump: L0.some(s => s.jump) ? 1 : 0, stop: 0.9 + sz * 0.3 } }; begin(e, '__close'); e.mcd = S(1.0); return true; } }
    if (e.mcd <= 0 && !mates.some(u => u.mv) && d < want * 1.6) { const L = (md.pick ? md.pick(e) : md.moves).filter(s => s.t !== 'shift' || d < HH() * 1.5); if (L.length) { const s = L[Math.floor(Math.random() * L.length)]; begin(e, 'mini', { s }); if (md.onPick) md.onPick(e, s); e.mcd = S(rnd(1.4, 2.2) * (md.cdK || 1)); return true; } }
    const side = (e.idx % 2 ? 1 : -1) * 30;
    const off = Math.abs(d - want); if (e._mv ? off > HH() * 0.15 : off > HH() * 0.7) {   /* r3.251.0：遲滯＋調站位時面向主角（原本走一步停一步、原地左右掉頭） */
      e._mv = 1; const wn = walkN(e); if (e.an !== wn) play(e, wn, true); const f0 = e.face, far = Math.abs(H.x - e.x) > HH() * 3.5; if (walkTo(e, H.x - sgn(H.x - e.x) * want, H.y + side, md.spd || 1.8)) e._mv = 0; if (!far) e.face = f0; }
    else { e._mv = 0; const iN = idleN(e); if (e.an !== iN) play(e, iN, true); }
    { const tw = Math.abs(H.x - e.x) > 12 ? sgn(H.x - e.x) : e.face; if (tw !== e.face && !(e._mv && Math.abs(H.x - e.x) > HH() * 3.5)) { if ((e._ft = (e._ft || 0) + 1) > 12) { e.face = tw; e._ft = 0; } } else e._ft = 0; }
    return true; }
  function director(enc) { const v = enc.v; v.t = (v.t || 0) + 1;
    /* r3.588.0：副本小頭目組合技（兩人同場、一般難度起）：兩人同時出各自最重的一招，預兆 ×0.9；結束各破綻 1.5 秒 */
    if (/^mb_/.test(enc.id) && enc.units.length === 2) { const L = enc.units.filter(u => u.st !== 'dead'); if (v.pc === undefined) v.pc = S(14);
      if (L.length === 2 && --v.pc <= 0 && L.every(u => !u.mv && !(u.open > 0) && u.st !== 'hurt')) { v.pc = S(enc.diff >= 3 ? 20 : 26);
        for (const u of L) { const s = u.md.moves.filter(s => !/guard|counter|shift/.test(s.t)).sort((p, q) => q.m - p.m)[0]; if (s) begin(u, 'mini', { s: Object.assign({}, s, { at: s.at * 0.9 }), pair: 1 }); }
        B.kit.burstCue(L[0], '組合技：' + L[0].name.split('・').pop() + '＋' + L[1].name.split('・').pop()); } }
    if (v.bindT > 0) { v.bindT--; if (v.px !== undefined) { H.x = v.px; H.y = v.py; } } v.px = H.x; v.py = H.y; for (const s of v.mshots || []) s.t++; v.mshots = (v.mshots || []).filter(s => s.t < s.life);
    for (const e of enc.units) { if (e.st === 'dead') continue; if (e.inv > 0) e.inv--; if (e.open > 0) e.open--; if (e.mgc > 0) e.mgc--;
      if (!(e.md && e.md.noMugen) && enc.diff >= 3 && e.hp < e.hpMax * 0.5 && !e.mv && !(e.mgc > 0) && !enc.units.some(u => u !== e && u.mv)) { e.mgc = S(20); begin(e, 'mugen'); } } }
  /* 尾巴（白九尾分身） */
  function underBody(e, fr, s, fl, a) { const md = e.md; if (!md || !md.tails) return; const u = A.get(e.unit), r = u && u.act.kyubi_tail_sway; if (!r) return;
    const bx = e.x + (fl ? -1 : 1) * (fr[2] * 0.2 - fr[4]) * s, by = e.y - (fr[5] - fr[3] * 0.4) * s;
    for (let i = 0; i < md.tails; i++) { const t = i / (md.tails - 1), ang = (-75 + t * 85) * Math.PI / 180, f2 = A.frameAt(Object.assign({}, r, { loop: true }), G.t * TK + i * 110 + e.ph);
      ctx.save(); ctx.translate(bx, by); if (fl) ctx.scale(-1, 1); ctx.rotate(ang); ctx.globalAlpha = a; const k = s * 0.62; ctx.drawImage(u.imgs[f2[7]], f2[0], f2[1], f2[2], f2[3], -f2[4] * k, -f2[5] * k, f2[2] * k, f2[3] * k); ctx.restore(); } }
  function drawOver(enc) { const v = enc.v; for (const s of v.mshots || []) { const u = A.get(s.u), r = u && u.act[s.n]; if (!r) continue; const q = s.t / s.life, L = s.L, x = L[0] + (L[2] - L[0]) * q, y = L[1] + (L[3] - L[1]) * q, fr = r.f[0], k = HH() * 0.9 / fr[2];
      ctx.save(); ctx.translate(x, y - HH() * 0.7); ctx.rotate(Math.atan2(L[3] - L[1], L[2] - L[0])); ctx.drawImage(u.imgs[fr[7]], fr[0], fr[1], fr[2], fr[3], -fr[2] * k / 2, -fr[3] * k / 2, fr[2] * k, fr[3] * k); ctx.restore(); }
    if (v.bindT > 0) G.txt('縛', H.x, H.y - HH() * 1.45, 13, '#f0d070', 'center');
    for (const e of enc.units) { if (e.guard && e.st !== 'dead') G.txt('架勢', e.x, e.y - HH() * e.size * 1.2, 12, '#ffd76a', 'center'); }
    for (const e of enc.units) if (e.open > 0 && e.st !== 'dead') G.txt('破綻！', e.x, e.y - HH() * e.size * 1.15, 12, '#ffd76a', 'center'); }

  /* 晴明召喚：頭目分身（與召喚者同一場遭遇，不另算頭目獎勵） */
  function helper(owner, id, x, y, hp) { const md = DEF[id], u = A.get(md.u); if (!u) return null; const idleR = u.act[id + '_idle_right3q'], vh = idleR.f.map(f => f[5]).sort((p, q) => p - q)[idleR.f.length >> 1];
    const D = Object.assign({}, owner.D, { mv: Object.assign({}, owner.D.mv, MV), dir: 'right3q', nat: 1, brk: null, underBody, idle: e => idle(e) });
    const h = Object.assign({}, owner, { D, actor: id, md, unit: md.u, size: md.size, vh, ratio: md.size, x, y, mv: null, st: 'walk', boss: false, hp, hpMax: hp, nobar: 0, inv: 0, open: 0, shield: 0, flash: 0, kb: 0, idx: 70 + Math.floor(Math.random() * 20), mcd: S(1.5), an: 'idle', aloop: true, at: 0, summoned: 1, name: owner.name + '・' + id });
    G.E.push(h); return h; }
  const preGuard = e => { if (e.guard && e.mv && e.mv.s && e.mv.s.t === 'counter') { e.mv.cnt = 1; return true; } return false; };
  B.MINI = { DEF, MV, helper, idle, director, drawOver, underBody, preGuard, autoMelee, GX, GP, gx };

  /* 副本小頭目（兩兩一組） */
  const reg = (key, map, sub, a, b, na, nb) => B.reg(key, { name: na + '・' + nb, sub, unit: DEF[a].u, hpK: 5, atkK: 1.3, nat: 1, dir: 'right3q', map: [map],
    actors: [{ id: a, name: na, size: DEF[a].size, unit: DEF[a].u, moves: [] }, { id: b, name: nb, size: DEF[b].size, unit: DEF[b].u, moves: [] }], mv: MV, director, underBody, drawOver,
    idle: e => idle(e), init(enc) { enc.v = { mshots: [], t: 0 }; enc.units.forEach((e, i) => { e.md = DEF[e.actor]; e.mcd = S(1.0 + i * 0.9); e.mgc = 0; }); },
    finish(enc) { enc.v.mshots = []; enc.v.bindT = 0; }, preDamage: e => preGuard(e), onDamage(e) { if (e.open > 0) { e.st = e.mv ? 'atk' : 'walk'; return true; } return false; } });
  reg('mb_fuji2', 'D_FUJI_02', '富士山・小頭目', 'benkei', 'ise_yoshimori', '武藏坊弁慶', '伊勢義盛');
  reg('mb_fuji3', 'D_FUJI_03', '富士山・小頭目', 'kamei_shigekiyo', 'hitachibo_kaison', '龜井重清', '常陸坊海尊');
  reg('mb_sky2', 'D_SKY_02', '天空浮島・小頭目', 'byakko', 'suzaku', '白虎', '朱雀');
  reg('mb_sky3', 'D_SKY_03', '天空浮島・小頭目', 'seiryu', 'genbu', '青龍', '玄武');
  reg('mb_izumo3', 'D_IZUMO_03', '出雲大社・小頭目', 'zenki', 'goki', '前鬼', '後鬼');
  /* r3.671.0：擊退／震飛規則（依 2026-12-11_0900_DUNGEON_TRIAL_BOSS_PLAN_v1 第一批）
   *   打中主角時（26_boss hit → B.onHeroHit）依招式決定 [擊退, 震飛]；霸體／架勢照 knockHero 原規則減免。同一招 0.25 秒內只觸發一次。
   *   小頭目模板（含後山試煉守護、隱藏王）：依招式型別；s.kb 舊值（身高倍）改成擊退加成。
   *   副本頭目（義經／素戔嗚／晴明／熊靈・爐火）：逐招表，未列出的依傷害倍率。 */
  const KT = { arc: [2, 0], ring: [1.5, 1.0], guard: [1.5, 1.0], lane: [2.5, 0], drop: [0, 1.2], fan: [1.2, 0], cross: [1.2, 0], counter: [3, 0.8] };
  const KBOSS = G.DATA['45_boss_mini'].KBOSS;
  KBOSS.ezo_shadow = KBOSS.ezo_shadow2 = KBOSS.ezo;
  const kbOf = (e, m) => { const mv = e.mv, id = e.enc && e.enc.id;
    if (mv && mv.s && KT[mv.s.t]) { const k = KT[mv.s.t]; return [k[0] + (mv.s.kb || 0) * 1.5, k[1]]; }
    if (mv && mv.q && mv.q[mv.j] && KT[mv.q[mv.j].t]) return KT[mv.q[mv.j].t];   // 無間連招
    const T = KBOSS[id]; if (T) return (mv && T[mv.k]) || (m >= 1.5 ? [2.2, 0.8] : m >= 1 ? [1.6, 0] : [1, 0]);
    if (e.md || /^(mb_|h_|t_)/.test(id || '')) return m >= 1.5 ? [2.2, 0.8] : m >= 1 ? [1.6, 0] : [1, 0];
    if (G.TK && G.TK.LIVE && G.TK.LIVE.on) return null;   /* 天下爭霸照舊 */
    /* 其餘頭目（主線、外傳、終章）：照這一下的倍率。拉近、定身、持續傷害的招不推 */
    if (mv && NOKB.test(mv.k || '')) return [0, 0]; return m >= 1.5 ? [1.8, 0.7] : m >= 1 ? [1.2, 0] : m >= 0.55 ? [0.6, 0] : [0.25, 0]; };
  const NOKB = /vortex|whirl|charm|bind|net|coil|web|drain|pull|cage|hold|grab|mist|swamp|flood|fog|venom|link|chain|curse|domain|eclipse|ring_fire/;
  let kbT = -99; const ob0 = B.onHeroHit; B.onHeroHit = function (e, m) { if (ob0) ob0(e, m); if (!e || e.ally) return; const k = B.KBRULE.kbOf(e, m); if (!k || G.playT - kbT < 15) return; kbT = G.playT;
    const H9 = G.H, g = (H9._rcT || 0) > G.t && !(k[1] > 0.9), st = g ? 3 : k[1] ? 11 : k[0] >= 1.5 ? 10 : k[0] >= 0.8 ? 7 : 5;   /* 停頓跟一般妖怪同一套（139 RC）；剛被打飛、打退過，0.8 秒內只算輕的 */
    G.hitstop = Math.max(G.hitstop | 0, st); if (k[1] || k[0] >= 0.8) { if (!g) H9._rcT = G.t + 50; } if (g) { if (k[0] && G.knockHero) G.knockHero(e.x, e.y, Math.min(0.3, k[0])); return; }
    if (k[0] && G.knockHero) G.knockHero(e.x, e.y, k[0]); if (k[1] && B.launchHero && !(H9._stn > 0)) B.launchHero(k[1]); };
  B.KBRULE = { KT, KBOSS, kbOf };
}));

/* ■ 46_boss_hidden
 * 說明    : 試煉石的 3 隻試煉小頭目＋6 隻隱藏王（在神社後山開打），沿用 45_boss_mini 招式模板。
 *           ‧ 試煉小頭目（三神器守門，血量 66%／33% 分階、無間 15%）：
 *             金狛犬・鏡守：兩面神鏡會把光束折射向主角，兩面都打碎＝破綻 3 秒；二階召喚狐火（最多 2）、三階加日輪扇。
 *             金般若・玉守：二階起「百鬼咒」——立起 3 顆勾玉、5 秒後全場咒爆，3 顆都打碎＝中斷並破綻 3 秒。
 *             赤大蛇・劍守：三階插下草薙劍，打 5 下斷劍＝破綻 3 秒、之後攻擊 −20%。
 *           ‧ 隱藏王（依交接 13 招，各招分組冷卻；開場 12 秒內不出大招；大招後有長破綻）：
 *             源賴光（見切、架勢反擊）／梟神（低空掠獵、單一階段）／建御雷（雷劍、神影）／役小角（役靈光路）。
 *           ‧ 終局隱藏王（三形態）：形代御前（封紙→展袖→木面；展袖時「畳紙護身」只能斬外露的結破解）／
 *             道反之大神・荒魂（石戶→道反→千引；石戶掌落掌後外露臂弱點，打中＝破勢；無間：3 根封柱 6 秒內打斷 2 根）。
 *           ‧ 架勢類招式：架勢中打牠會被反擊，等架勢結束才有破綻。
 * 依賴    : 26_boss、45_boss_mini（G.BOSS.MINI）、03_actors（spawnOni、hurtHero）。
 */
G.MOD(460, '46_boss_hidden', (function () {
  'use strict';
  const B = G.BOSS; if (!B || !B.MINI) return;
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM, MI = B.MINI;
  const { play, fx, lane, circle, inLane, hit, S, begin, end, TK, HH } = B.api;
  const near = (x, y, r) => Math.hypot(H.x - x, (H.y - y) * 1.6) < r;
  /* ---------- 隱藏王：13 招表（c＝動作、tf＝預兆特效） ---------- */
  const T13 = (p, L) => L.map((s, i) => Object.assign({ id: i + 1, c: p + String(i + 1).padStart(2, '0'), tf: 'boss_' + p + String(i + 1).padStart(2, '0') }, s));
  const GRP = { 1: 'basic', 2: 'mob', 6: 'mob', 10: 'mob', 3: 'cmd', 7: 'cmd', 11: 'cmd', 4: 'link', 8: 'link', 12: 'link', 5: 'ult', 9: 'ult', 13: 'ult' };
  const GCD = { basic: 0, mob: 12, cmd: 16, link: 16, ult: 32 };
  const OWLG = { 1: 'basic', 2: 'mob', 3: 'mob', 6: 'mob', 4: 'cmd', 7: 'cmd', 8: 'cmd', 10: 'link', 11: 'link', 12: 'link', 5: 'ult', 9: 'ult', 13: 'ult' };
  const HID = {
    yorimitsu: { name: '源賴光', pid: 'yorimitsu', sub: '斬鬼之名將', size: 1.2, range: 1.6, walk: 'walk', spd: 2.2, moves: T13('R', G.DATA['46_boss_hidden']['HID.yorimitsu.moves']) },
    owl: { name: '梟神・夜天梟王', sub: '雪原之夜的守望者', size: 1.5, range: 2.2, walk: 'walk', spd: 2.0, grp: OWLG, moves: T13('O', G.DATA['46_boss_hidden']['HID.owl.moves']) },
    takemikazuchi: { name: '建御雷', pid: 'takemikazuchi', sub: '雷與劍之神', size: 1.25, range: 1.8, walk: 'walk', spd: 2.1, god: 1, moves: T13('T', G.DATA['46_boss_hidden']['HID.takemikazuchi.moves']) },
    enno: { name: '役小角', pid: 'enno', sub: '驅使役靈的修驗者', size: 1.1, range: 2.6, walk: 'walk', spd: 2.0, moves: T13('E', G.DATA['46_boss_hidden']['HID.enno.moves']) }
  };
  /* 隱藏王：選招（分組冷卻、開場 12 秒不出大招） */
  function hidPick(e) { const v = e.enc.v, g = e.md.grp || GRP; return e.md.moves.filter(s => { const k = g[s.id]; return !(v.gcd[k] > 0) && !(k === 'ult' && v.t < S(12)); }); }
  function hidOnPick(e, s) { const v = e.enc.v, k = (e.md.grp || GRP)[s.id]; if (GCD[k]) v.gcd[k] = S(GCD[k]); }

  /* ---------- 終局隱藏王（三形態） ---------- */
  const FORM = G.DATA['46_boss_hidden'].FORM;
  /* ---------- 試煉小頭目 ---------- */
  const TRI = G.DATA['46_boss_hidden'].TRI;

  /* ---------- 特殊招 ---------- */
  const SP = {
    /* 畳紙護身：本體 90% 減傷，外露的結被斬斷＝破綻 2.5 秒 */
    pguard: { go(e, m) { play(e, 'paper_guard'); const v = e.enc.v; e.shield = 0.9; const p = SC.snap(e.x - e.face * HH() * 1.2, e.y + 24, 'walk', 100) || [e.x, e.y]; v.objs.push({ k: 'knot', x: p[0], y: p[1], hp: 1, img: 'katashiro_knot_intact', bimg: 'katashiro_knot_cut', s: HH() * 0.8 / 256, onBreak: () => { e.shield = 0; e.open = S(2.5); play(e, 'hurt_unfold'); fx(e, 'katashiro_knot_break', p[0], p[1] - HH() * 0.3, { s: HH() * 2 / 204 }); G.UI.toast('斬斷了外露的結！'); } }); G.UI.toast('畳紙護身——斬外露的結！'); },
      step(e, m) { return m.t > S(6) || e.shield === 0; }, stop(e) { e.shield = 0; e.enc.v.objs = e.enc.v.objs.filter(o => o.k !== 'knot' || o.br); } },
    /* 狐火召喚（最多 2） */
    wisps: { go(e, m) { play(e, 'roar'); }, step(e, m) { const v = e.enc.v; if (m.t === S(0.5)) { v.kids = v.kids.filter(k => k.st !== 'dead'); for (let i = 0; i < 2 - v.kids.length; i++) { const p = SC.snap(e.x + (i ? 1 : -1) * HH() * 1.8, e.y, 'open', 200) || [e.x, e.y]; fx(e, 'komakin_summon_wisp', p[0], p[1], { s: HH() * 1.6 / 197 }); const k = G.spawnOni(p[0], p[1], 20, Math.max(1, e.lv - 4), 'kitsunebi'); if (k) v.kids.push(k); } } return m.t > S(1.0); } },
    /* 百鬼咒：3 顆勾玉，5 秒內全打碎＝中斷 */
    jade: { go(e, m) { play(e, 'channel'); const v = e.enc.v; G.UI.banner('百鬼咒', '5 秒內打碎 3 顆勾玉！'); m.js = [];
        for (let i = 0; i < 3; i++) { const a = i * 2.094, p = SC.snap(e.x + Math.cos(a) * HH() * 2.6, e.y + Math.sin(a) * HH() * 1.2, 'walk', 120) || [e.x, e.y]; const o = { k: 'jade', x: p[0], y: p[1], hp: 2, img: 'kinhannya_jade' + (i + 1), bimg: 'kinhannya_jade' + (i + 1) + '_broken', s: HH() * 0.7 / 256 }; m.js.push(o); v.objs.push(o); }
        circle(e.x, e.y, HH() * 4, S(5), '170,120,230'); },
      step(e, m) { if (m.js.every(o => o.br)) { e.open = S(3); play(e, 'hurt'); G.UI.banner('百鬼咒中斷', '金般若露出破綻'); return true; }
        if (m.t === S(5)) { fx(e, 'kinhannya_hyakki_wisp', e.x, e.y - HH() * 0.5, { s: HH() * 6 / 184 }); if (near(e.x, e.y, HH() * 4)) hit(e, 2.0); } return m.t > S(5.4); },
      stop(e) { e.enc.v.objs = e.enc.v.objs.filter(o => o.k !== 'jade'); } },
    /* 無間・千引封柱（道反）：3 根封柱，6 秒內打斷 2 根＝破勢 3 秒 */
    pillars: { go(e, m) { play(e, 'mugen_gate'); const v = e.enc.v; G.UI.banner('千引封關', '6 秒內打斷 2 根封柱！'); m.ps = [];
        for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5, p = SC.snap(e.x + Math.cos(a) * HH() * 3, e.y + Math.sin(a) * HH() * 1.4, 'walk', 120) || [e.x, e.y]; const o = { k: 'pillar', x: p[0], y: p[1], hp: 3, img: 'chigaeshi_pillar_intact', bimg: 'chigaeshi_pillar_relieved', s: HH() * 1.4 / 256 }; m.ps.push(o); v.objs.push(o); if (B.stompFx) B.stompFx(p[0], p[1], 1.0, ['#a89070', '#f0e4cc', '#221a10']); }   /* r3.620.0：封柱破土升起 */
        circle(e.x, e.y, HH() * 4.5, S(6), '200,170,120'); },
      step(e, m) { if (m.ps.filter(o => o.br).length >= 2) { e.open = S(3); play(e, 'hurt_ridge'); G.UI.banner('封柱斷了', '荒魂破勢'); return true; }
        if (m.t === S(6)) { fx(e, 'chigaeshi_gate_collapse', e.x, e.y - HH() * 0.4, { s: HH() * 6 / 226 }); if (near(e.x, e.y, HH() * 4.5)) hit(e, 2.0); } return m.t > S(6.4); },
      stop(e) { e.enc.v.objs = e.enc.v.objs.filter(o => o.k !== 'pillar'); } },
    /* 無間・綴結返祓（形代）：外露的結＋三波返祓；斬結即停 */
    knots: { go(e, m) { play(e, 'mugen_knot'); const v = e.enc.v; G.UI.banner('綴結返祓', '斬斷外露的結就能停下'); const p = SC.snap(e.x + e.face * HH() * 1.4, e.y + 20, 'walk', 100) || [e.x, e.y];
        m.o = { k: 'knot', x: p[0], y: p[1], hp: 1, img: 'katashiro_knot_intact', bimg: 'katashiro_knot_cut', s: HH() * 0.8 / 256 }; v.objs.push(m.o); m.w = 0; },
      step(e, m) { if (m.o.br) { e.open = S(3); play(e, 'hurt_exposed'); G.UI.toast('結斷了——返祓停止'); return true; }
        for (let i = 0; i < 3; i++) { const t0 = S(0.6 + i * 1.2); if (m.t === t0) circle(e.x, e.y, HH() * (2 + i * 0.8), S(0.9), '230,200,240'); if (m.t === t0 + S(0.9)) { { const R = HH() * (2 + i * 0.8), P = ['#d8b8e8', '#ffffff', '#2a1430']; if (B.inkFx) { B.inkFx('DV4', e.x, e.y - HH() * 0.3, R * 1.6, P, { life: 520, grow: 0.35 }); B.impactFx(e.x, e.y, 0.5 + i * 0.25, P); } else fx(e, 'katashiro_return_wave', e.x, e.y - HH() * 0.3, { s: HH() * (4 + i * 1.6) / 118 }); }   /* r3.620.0：舊返祓圖放到 7 倍蓋滿畫面→改紫白爆散 */ if (near(e.x, e.y, HH() * (2 + i * 0.8))) hit(e, 1.0); } }
        return m.t > S(4.4); },
      stop(e) { e.enc.v.objs = e.enc.v.objs.filter(o => o.k !== 'knot' || o.br); } }
  };
  const MV = Object.assign({}, MI.MV, SP);

  /* ---------- 共用遭遇邏輯 ---------- */
  function director(enc) { const v = enc.v, e = enc.units[0]; MI.director(enc); if (!e || e.st === 'dead') return;
    v.t2 = (v.t2 || 0) + 1; for (const k in v.gcd) if (v.gcd[k] > 0) v.gcd[k]--; if (e.weak > 0) e.weak--;
    if (e.an === 'hurt') { const hn = e.md.hurtN ? e.md.hurtN(e) : 'hit_light'; if (hn !== 'hurt') play(e, hn); }
    // 可破壞物件：主角出手打中
    if (H.act && H.act !== v.lastAct && /atk|skill|ult/.test(H.act.kind)) { v.lastAct = H.act; const hx = H.x + H.face * HH() * 0.4;
      for (const o of v.objs) if (!o.br && Math.hypot(hx - o.x, (H.y - o.y) * 1.6) < HH() * 0.95) { o.hp--; o.fl = 8; if (B.impactFx) B.impactFx(o.x, o.y, 0.6); if (o.hp <= 0) { o.br = 1; o.t = 0; if (B.inkFx) { const P = o.k === 'jade' ? ['#8ae0a0', '#f0fff4', '#0c2a18'] : o.k === 'knot' ? ['#e8c8f0', '#ffffff', '#2a1430'] : ['#8a6a40', '#fff4d0', '#1a1208']; B.inkFx(o.k === 'knot' ? 'SL3' : 'IM6', o.x, o.y - HH() * 0.5, HH() * 2.2, P, { life: 640, grow: 0.3 }); B.inkFx('DV4', o.x, o.y - HH() * 0.6, HH() * 2.0, P, { life: 520, grow: 0.3 }); B.impactFx(o.x, o.y, 1.0, P); } if (o.onBreak) o.onBreak(); } } }   /* r3.620.0：打碎封柱／勾玉／斬結時碎裂特效 */
    if (!H.act) v.lastAct = null;
    for (const o of v.objs) { if (o.fl > 0) o.fl--; if (o.br) o.t = (o.t || 0) + 1; } v.objs = v.objs.filter(o => !o.br || o.t < 120 || o.keep);
    if (v.kids) v.kids = v.kids.filter(k => k.st !== 'dead');
    if (e.md.phase) e.md.phase(e); }
  function drawUnder(enc) { const v = enc.v, e = enc.units[0], u = e && A.get(e.unit); if (!u) return;
    for (const o of v.objs) { const r = u.act[o.br && o.bimg ? o.bimg : o.img]; if (!r) continue; A.draw(u, r.f[0], o.x, o.y, o.s, false, o.br ? Math.max(0.3, 1 - o.t / 120) : 1);
      if (!o.br) { if (o.fl > 0) { G.WARNFX.soft(ctx, o.x, o.y - HH() * 0.4, HH() * 0.48, HH() * 0.48, '255,255,255', 0.45); }
        G.WARNFX.soft(ctx, o.x, o.y, HH() * 0.55, HH() * 0.22, '255,215,120', 0.22 + 0.1 * Math.sin(v.t * 0.3)); } }
    if (e.md.god && e.st !== 'dead') { const r = u.act[e.actor + '_god_idle']; if (r) A.draw(u, A.frameAt(Object.assign({}, r, { loop: true }), v.t * TK), e.x - e.face * HH() * 0.2, e.y - HH() * 0.9, HH() * 2.2 / 224, B.api.flip(e.face, 1), e.mv ? 0.55 : 0.3); } }
  function drawOver(enc) { MI.drawOver(enc); const e = enc.units[0]; if (e && e.weak > 0 && e.st !== 'dead') G.txt('弱點！', e.x, e.y - HH() * e.size * 1.3, 12, '#ff9a6a', 'center'); }
  const common = (unit, md, extra) => Object.assign({ unit, nat: 1, mv: MV, director, drawUnder, drawOver, underBody: MI.underBody, map: [],
    idle: e => MI.idle(e), finish(enc) { const v = enc.v; v.objs = []; v.bindT = 0; v.mshots = []; for (const k of v.kids || []) if (k.st !== 'dead') { k.st = 'dead'; k.t = 0; } },
    preDamage(e) { return MI.preGuard(e); },
    onDamage(e, d) { if (e.weak > 0) { e.weak = 0; e.open = S(2); if (e.mv) end(e); play(e, e.md.hurtN ? e.md.hurtN(e) : 'hurt'); G.UI.toast('打中外露的臂——破勢！'); return true; }
      if (e.open > 0) { e.st = e.mv ? 'atk' : 'walk'; return true; } return false; } }, extra);
  const init = (md, more) => enc => { enc.v = Object.assign({ objs: [], kids: [], gcd: {}, mshots: [], t: 0 }, more || {}); const e = enc.units[0]; e.md = md; e.mcd = S(1.5); e.mgc = 0; e.f = 0; };

  /* 隱藏王 4 隻 */
  for (const id in HID) { const md = Object.assign({ pick: hidPick, onPick: hidOnPick, mugen: [0, 6, 8], brk: 'hit_heavy', hurtN: () => 'hit_light' }, HID[id]);
    B.reg('h_' + id, common('b_' + id, md, { name: md.name, sub: md.sub, hpK: 15, atkK: 1.8, dir: 'x', actors: [{ id, name: md.name, size: md.size, moves: [] }], init: init(md) })); }
  /* 終局隱藏王 2 隻（三形態） */
  for (const id in FORM) { const D0 = FORM[id];
    const md = Object.assign({}, D0, { noMugen: 1, idleN: e => D0.forms[e.f].idle, walkN: e => D0.forms[e.f].walk, hurtN: e => D0.forms[e.f].hurt,
      pick: e => { const L = D0.forms[e.f].moves.filter(s => !s.sp || !(e.enc.v.gcd[s.sp] > 0)); return L; },
      onPick(e, s) { if (s.sp) e.enc.v.gcd[s.sp] = S(14); if (s.weak) e.wk = 1; },
      phase(e) { const hp = e.hp / e.hpMax, f = hp < 0.33 ? 2 : hp < 0.66 ? 1 : 0;
        if (f > e.f && !e.mv) { e.f = f; e.inv = S(1.2); e.mcd = S(1.6); play(e, D0.forms[f].tr); G.UI.toast(D0.name + '　' + ['', '展開', '最終形態'][f]); }
        if (e.enc.diff >= 3 && hp < 0.15 && !e.mv && !(e.mgc > 0)) { e.mgc = S(22); begin(e, id === 'katashiro' ? 'knots' : 'pillars'); }
        if (e.wk && e.mv && e.mv.k === 'mini' && e.mv.t === e.mv.at + 1) { e.wk = 0; e.weak = S(1.0); } } });
    for (const f of D0.forms) for (const s of f.moves) if (s.sp) Object.assign(s, { t: 'sp' });
    B.reg('h_' + id, common('b_' + id, md, { name: md.name, sub: md.sub, hpK: 15, atkK: 1.8, dir: 'right3q', actors: [{ id, name: md.name, size: md.size, moves: [] }], init: init(md), mugenOff: 1 })); }
  /* r3.583.0：隱藏王原招特效對照判定範圍放大（'*' 全部特效） */
  for (const [id, k] of [['yorimitsu', 1.5], ['owl', 1.3], ['takemikazuchi', 1.6], ['enno', 1.5]]) if (B.DEF['h_' + id]) B.DEF['h_' + id].fxK = { '*': k };
  /* 試煉小頭目 3 隻（三階＋無間） */
  for (const id in TRI) { const D0 = TRI[id];
    const md = Object.assign({}, D0, { noMugen: 1, moves: D0.ph[0], pick: e => [].concat(...D0.ph.slice(0, e.f + 1)).filter(s => !s.sp || !(e.enc.v.gcd[s.sp] > 0)), onPick(e, s) { if (s.sp) e.enc.v.gcd[s.sp] = S(16); },
      hurtN: () => 'hurt',
      phase(e) { const v = e.enc.v, hp = e.hp / e.hpMax, f = hp < 0.33 ? 2 : hp < 0.66 ? 1 : 0; if (f > e.f && !e.mv) { e.f = f; e.inv = S(1.0); e.mcd = S(1.2); G.UI.toast(D0.name + '　' + ['', '二階', '三階'][f]);
          if (id === 'akaorochi' && f === 2 && !v.sword) { const p = SC.snap(e.x - e.face * HH() * 2, e.y + 20, 'walk', 120) || [e.x, e.y]; v.sword = { k: 'sword', x: p[0], y: p[1], hp: 5, img: 'akaorochi_sword_intact', bimg: 'akaorochi_sword_broken', s: HH() * 1.4 / 256, keep: 1, onBreak: () => { e.open = S(3); e.atk = Math.round(e.atk * 0.8); play(e, 'hurt'); G.UI.banner('斷劍', '劍守失去草薙之力'); } }; v.objs.push(v.sword); G.UI.toast('草薙劍插在地上——打斷它！'); } }
        if (e.enc.diff >= 3 && hp < 0.15 && !e.mv && !(e.mgc > 0)) { e.mgc = S(20); begin(e, 'mugen'); } } });
    for (const L of D0.ph) for (const s of L) if (s.sp) Object.assign(s, { t: 'sp' });
    B.reg('t_' + id, common('b_mb_' + id, md, { name: D0.name, sub: D0.sub, hpK: 9, atkK: 1.5, dir: 'right3q', foes: id === 'komakin' ? ['kitsunebi'] : [], actors: [{ id, name: D0.name, size: D0.size, moves: [] }],
      init: init(md, id === 'komakin' ? { mirrors: 1 } : {}) })); }
  /* 特殊招經由 MINI.idle 選到時：t:'sp' → 改走對應招式 */
  const mini0 = MV.mini; MV.mini = { go(e, m) { if (m.s.t === 'sp') { m.sp = m.s.sp; SP[m.sp].go(e, m); return; } mini0.go(e, m); if (m.s.mirror) mirrorBeam(e, m); },
    step(e, m) { if (m.sp) return SP[m.sp].step(e, m); return mini0.step(e, m); }, stop(e) { const m = e.mv; if (m && m.sp && SP[m.sp].stop) SP[m.sp].stop(e); else mini0.stop(e); } };
  /* 鏡守：光束經神鏡折射 */
  function mirrorBeam(e, m) { const v = e.enc.v, M = v.objs.filter(o => o.k === 'mirror' && !o.br); if (!M.length) return; const o = M[Math.floor(Math.random() * M.length)]; m.ref = [o.x, o.y - 10, H.x + (H.x - o.x) * 0.6, H.y + (H.y - o.y) * 0.6]; lane(...m.ref, HH() * 0.8, m.at, '250,230,150');
  }
  const step1 = MV.mini.step; MV.mini.step = function (e, m) { if (m.ref && m.t - m.t0 === m.at) { fx(e, 'komakin_reflect_glint', m.ref[0], m.ref[1] - HH() * 0.5, { s: HH() * 1.4 / 118 }); if (inLane(...m.ref, HH() * 0.5)) hit(e, 0.9); } return step1(e, m); };
  /* 鏡守開場放兩面鏡 */
  const kinit = B.DEF.t_komakin.init; B.DEF.t_komakin.init = function (enc) { kinit(enc); const e = enc.units[0], v = enc.v;
    for (const [s, img] of [[-1, 'komakin_mirror_a'], [1, 'komakin_mirror_b']]) { const p = SC.snap(e.x + s * HH() * 3.2, e.y - 30, 'walk', 140) || [e.x + s * 120, e.y];
      v.objs.push({ k: 'mirror', x: p[0], y: p[1], hp: 3, img, s: HH() * 1.3 / 256, keep: 1, onBreak: () => { if (v.objs.filter(o => o.k === 'mirror' && !o.br).length === 0) { e.open = S(3); play(e, 'stagger'); G.UI.banner('神鏡全碎', '鏡守露出破綻'); } } }); } };
  B.HIDDEN = { HID, FORM, TRI };
  /* r3.672.0：三神器守護 ✗ 三招補魄力（只用現有 ep_ 零件；依 2026-12-11_0900 計畫第二批）
   *   神鏡光束：TH1 長光柱＋SL6 光刃沿線拉開、反射那道也一樣；閃金白。
   *   百鬼咒：5 秒內圈裡不斷冒 DV1 黑紫魂火往上飄；時間到暗場＋大地裂＋EX3 爆開。
   *   千引封關：封柱 EA3 破土竄出＋地裂，柱旁的人被頂飛；時間到封關崩落＝暗場＋大地裂。 */
  const GXo = () => G.OLB && G.OLB.GX, T5x = () => B.T5 && B.T5(), kk = y => HH() * SC.depth(y);
  const PG = { komakin: ['#ffd870', '#fffbe8', '#3a2808'], kinhannya: ['#a070e0', '#f0e0ff', '#1a0c28'], akaorochi: ['#ff5a2a', '#ffe0b0', '#2e0c06'], chigaeshi: ['#b89a70', '#f4ead4', '#221a10'] };
  const palOf = e => PG[(e.enc.id || '').replace(/^[th]_/, '')] || PG.komakin;
  function beamFx(e, L, P) { const X = GXo(), t = T5x(); if (!X || !t) return; const [x0, y0, x1, y1] = L, k = kk(y0);
    X.line(x0, y0 - k * 0.5, x1, y1 - k * 0.5, { n: 'TH1', P, life: 420, a: 0.95 }); t.later(2, () => X.line(x0, y0 - k * 0.5, x1, y1 - k * 0.5, { n: 'SL6', P, life: 360, a: 0.7 }));
    t.part('P1_5', x0, y0 - k * 0.5, k * 1.2, { life: 300, col: P[0], mode: 'lighter', a: 0.8, grow: 0.4, fi: 0.02 }); t.part('EX2', x1, y1 - k * 0.4, k * 1.4, { life: 360, col: P[0], mode: 'lighter', a: 0.8, grow: 0.3 }); X.flash(0.22, '255,240,190'); }
  const st2 = MV.mini.step; MV.mini.step = function (e, m) { const s = m.s, k = m.t - m.t0;
    if (s && s.c === 'beam' && k === m.at) { const P = palOf(e); if (m.L) beamFx(e, m.L, P); if (m.ref) beamFx(e, m.ref, P); SC.shake = Math.max(SC.shake || 0, 5); }
    return st2(e, m); };
  function jadeFx(e, m) { const t = T5x(), X = GXo(), P = palOf(e), R = HH() * 4, k0 = kk(e.y), late = m.t > S(4);
    if (t && m.t % 30 === 1 && m.t < S(5)) t.part('DV1', e.x, e.y - k0 * 0.2, k0 * (2.4 + m.t / S(5) * 1.6), { sy: 0.5, life: 700, col: late ? '#d040b0' : '#7a30c0', mode: 'lighter', a: 0.7, ink: 0.45, spin: 0.05, grow: 0.15, fi: 0.2 });
    if (t && m.t % 8 === 0 && m.t < S(5)) for (let i = 0; i < 2; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * R, x = e.x + Math.cos(a) * r, y = e.y + Math.sin(a) * r / 1.6, k = kk(y);
      t.part(Math.random() < 0.5 ? 'DV7' : 'DV3', x, y - k * 0.4, k * (0.8 + Math.random() * 0.6), { life: 800, col: late ? '#f060d0' : '#a050e0', mode: 'lighter', a: 0.85, ink: 0.5, rise: k * 1.4, grow: 0.25, fi: 0.15, rot: -Math.PI / 2 }); }
    if (X && m.t === S(4.2)) X.darken(0.4, S(1.2));
    if (m.t === S(5) && !(m.js || []).every(o => o.br)) { if (X) { X.cracks(e.x, e.y, 3.6, { P }); X.flash(0.3, '230,160,255'); } if (t) { t.part('EX3', e.x, e.y - k0 * 0.6, k0 * 4.6, { life: 560, col: '#d070f0', mode: 'lighter', a: 0.95, ink: 0.5, grow: 0.35 }); t.part('DV4', e.x, e.y - k0 * 0.4, k0 * 3.8, { life: 600, col: '#8030c0', mode: 'lighter', a: 0.8, ink: 0.4, spin: 0.04, grow: 0.3 }); } SC.shake = Math.max(SC.shake || 0, 12); }
  }
  const jd = SP.jade, jStep = jd.step; jd.step = function (e, m) { jadeFx(e, m); return jStep.call(this, e, m); };
  function pillarRise(e, m) { const t = T5x(), X = GXo(), P = palOf(e);
    (m.ps || []).forEach((o, i) => { const k = kk(o.y); if (t) t.later(i * 4, () => { t.part('EA4', o.x, o.y - k * 0.55, k * 2.2, { life: 900, col: '#8a6a44', a: 1, ink: 0.65, rise: k * 0.5, grow: 0.08, fi: 0.06 }); t.part('EA8', o.x, o.y - k * 0.3, k * 1.8, { life: 600, col: P[1], a: 0.9, ink: 0.35, grow: 0.3 }); });
      if (X) X.cracks(o.x, o.y, 2.0, { P }); if (Math.hypot(H.x - o.x, (H.y - o.y) * 1.6) < HH() * 1.0) { hit(e, 0.6); if (B.launchHero) B.launchHero(1.3); } });
    SC.shake = Math.max(SC.shake || 0, 9); }
  function pillarFx(e, m) { const X = GXo(), P = palOf(e); if (X && m.t === S(5.2)) X.darken(0.4, S(1.2));
    if (m.t === S(6) && (m.ps || []).filter(o => o.br).length < 2) { if (X) { X.cracks(e.x, e.y, 3.8, { P }); X.flash(0.25); } const t = T5x(); if (t) { const k = kk(e.y); t.part('EA7', e.x, e.y - k * 0.4, k * 4.6, { life: 700, col: '#8a6a44', a: 1, ink: 0.6, grow: 0.25 }); t.part('EA8', e.x, e.y - k * 0.6, k * 3.4, { life: 600, col: P[1], a: 0.9, ink: 0.3, grow: 0.35 }); } SC.shake = Math.max(SC.shake || 0, 14); }
  }
  const pl = SP.pillars, pGo = pl.go, pStep = pl.step; pl.go = function (e, m) { pGo.call(this, e, m); pillarRise(e, m); };
  pl.step = function (e, m) { pillarFx(e, m); return pStep.call(this, e, m); };
  B.HIDDEN_FX = { beamFx, jadeFx, pillarRise, pillarFx, palOf };
  /* 擊退表補特殊招（45 的 kbOf 看不到 m.sp） */
  if (B.KBRULE) { const k0 = B.KBRULE.kbOf, KSP = { jade: [2, 1.5], pillars: [2, 1.3], knots: [2, 0], wisps: [1.2, 0] }; B.KBRULE.kbOf = (e, m) => (e.mv && e.mv.sp && KSP[e.mv.sp]) || k0(e, m); }
}));

/* ■ 71_dungeon
 * 說明    : 副本頭目：每次進圖都會重生，頭目出現前先擊退精英波次。
 *           ・副本（D_）有頭目的圖：第 2 張 3 波、第 3 張 4 波、第 4 張 5 波；每波 3 隻一般＋1 隻精英（生命 ×3、攻擊 ×1.3）。
 *           ・波次清完 → 照原流程出頭目（已擊敗過也會重生，不再等 1 小時）。中途離開，下次從第 1 波重來。
 *           ・波次中東側出口封住；畫面上方任務列顯示「精英波次 n／N」。
 *           ・合戰（傳送役的合戰模式）不套用。
 * 依賴    : 18_world（G.WORLD.onEnter、bossT）、03_actors（spawnOni）、22_event（EV.mul 難度倍率，生成時自動套用）。
 */
G.MOD(730, '71_dungeon', (function () {
  'use strict';
  const WD = G.WORLD, SC = G.SC, H = G.H; if (!WD) return;
  const NW = { '02': 3, '03': 4, '04': 5 };
  const DW = { on: null };
  /* r3.33.0：副本的出生點＝西側抵達點、節點跟著新的出入口（遮罩改沿道路後，舊的 150,555 可能落在樹林裡） */
  const CEN = {"D_EZO_01":[756,575],"D_EZO_02":[756,517],"D_EZO_03":[756,564],"D_EZO_04":[756,585],"D_FUJI_01":[756,546],"D_FUJI_02":[756,574],"D_FUJI_03":[756,536],"D_FUJI_04":[756,602],"D_IZUMO_01":[756,590],"D_IZUMO_02":[756,595],"D_IZUMO_03":[756,610],"D_IZUMO_04":[756,573],"D_SKY_01":[668,681],"D_SKY_02":[756,497],"D_SKY_03":[756,556],"D_SKY_04":[756,596]};   // 頭目出現點（中心往右 160 也可走）
  const bt0 = G.ASSET.boot.bind(G.ASSET); G.ASSET.boot = () => bt0().then(r => { const S = G.D.scenes, WM = (G.WALK && G.WALK.M) || {};
    for (const id in S) { if (!/^D_[A-Z]+_0\d$/.test(id)) continue; const d = S[id], wp = (WM[id] && WM[id].portals) || {}, wa = wp.west && wp.west.arrival, ea = wp.east && wp.east.arrival;
      if (wa) { d.start = wa.slice(); d.nodes = Object.assign({}, d.nodes, { west_arrival: wa.slice() }); }
      if (ea) d.nodes = Object.assign({}, d.nodes, { east_arrival: ea.slice() });
      if (CEN[id]) d.nodes = Object.assign({}, d.nodes, { center: CEN[id].slice() });   }
    return r; });
  const alive = G.FN.alive;
  function wave() { const w = DW.on; if (!w || SC.id !== w.id) return; const d = G.D.scenes[w.id], foes = (WD.meta[w.id] || {}).foes || ['akaoni'], lv = (d.lv || (WD.meta[w.id] || {}).lv || 1) + 1;
    Promise.resolve(G.ASSET.enemies(foes)).then(() => { if (DW.on !== w || SC.id !== w.id) return;
      for (let i = 0; i < 4; i++) { let e = null; for (let t = 0; t < 20 && !e; t++) { const a = Math.random() * 6.283, r = 260 + Math.random() * 180, x = H.x + Math.cos(a) * r, y = H.y + Math.sin(a) * r * 0.5; if (SC.walkable(x, y)) e = G.spawnOni(x, y, 20 + i * 14, lv, foes[(w.i + i) % foes.length]); }
        if (!e) continue; e.dw = 1; if (i === 0) { e.elite = '精英'; e.hp = e.hpMax = Math.round(e.hpMax * 3); e.atk = Math.round(e.atk * 1.3); e.ratio = (e.ratio || 1) * 1.15; } }
      w.spawned = 1; G.UI.toast('精英波次 ' + (w.i + 1) + '／' + w.n); }, () => { w.spawned = 1; }); }
  function begin(id, d, b) { const n = NW[id.slice(-2)] || 3; DW.on = { id, n, i: 0, spawned: 0, cd: 0, boss: b }; SC.lock.east = '先擊退精英波次';
    G.UI.banner('副本・' + (d.name || id), '擊退 ' + n + ' 波精英，頭目才會現身'); G.STORY.later(70, wave); }
  function done() { const w = DW.on; DW.on = null; const d = G.D.scenes[w.id]; d.boss = w.boss; delete SC.lock.east; G.UI.banner('精英退散了', '頭目要來了');
    const bt = G.SAVE.data.bossT; if (bt) delete bt[w.id]; G.STORY.later(40, () => { if (SC.id === w.id) { DW.pass = w.id; WD.onEnter(w.id); } }); }
  const en0 = WD.onEnter.bind(WD);
  WD.onEnter = function (id) { const d = G.D.scenes[id], war = G.SAVE.data.war && G.SAVE.data.war.map === id;
    if (DW.on && DW.on.id !== id) { const o = G.D.scenes[DW.on.id]; if (o && !o.boss) o.boss = DW.on.boss; DW.on = null; }   // 中途離開：還原
    if (DW.pass === id) { DW.pass = null; return en0(id); }   // 波次清完後的這一次：直接出頭目
    if (d && d.dungeon && d.boss && !war && !DW.on) { const bt = G.SAVE.data.bossT; if (bt) delete bt[id]; const b = d.boss; d.boss = null; const r = en0(id); begin(id, d, b); return r; }
    return en0(id); };
  let tk = 0; const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0(); if (++tk % 20) return; const w = DW.on; if (!w) return; if (SC.id !== w.id) { const o = G.D.scenes[w.id]; if (o && !o.boss) o.boss = w.boss; DW.on = null; return; }
    if (!w.spawned || G.DLG.active()) return; if (G.E.some(e => e.dw && alive(e))) return; if (++w.i >= w.n) done(); else { w.spawned = 0; G.STORY.later(60, wave); } };
  const ob0 = G.STORY.objective.bind(G.STORY); G.STORY.objective = function () { const w = DW.on; if (!G._mainOnly && w && SC.id === w.id) return '副本・擊退精英波次　' + Math.min(w.n, w.i + 1) + '／' + w.n; return ob0(); };
}));
