/* ==========================================================================
 * 神諭之地 — 163_heart.js
 * 版本    : r3.894.0  (2027-01-03)　新手教學重做（五個人、選單教學、白丸陪練、鐵心強化）；任務追蹤全部任務共用一套指路；劇情走位被擋住時直接走過去；河童改用水妖叫聲
 * 舊版    : r3.889.0  (2027-01-02)　對話、閒聊、站在地圖上的人、物件圖全部用編號對應（半身像不再用名字找）；補人物與物件編號，發佈前檢查漏編號；妖怪與夥伴音效加大、音效大小改在最後輸出調；馬牛不能穿過；宙斯影子；妖怪村樹根；石像之庭三人與碎石；同行的人在場時任務說不到話修好
 * 舊版    : r3.886.0  (2027-01-01)　四種結局與終章結局改成到各地實際演出、夥伴信物八件與晚上的小劇情、介面省電、第一章光柱拿掉、白丸休息一定在神社
 * 舊版    : r3.885.0  (2027-01-01)　所有人都會走動、開場不再衝到面前、名牌跟人不重疊、頭目兩段狂暴與免疫冰凍、招式警戒重做、全部招式音效與擊退、留守夥伴、神社守城戰、五個小任務
 * 舊版    : r3.884.0  (2027-01-01)　新居民、兩座橋分層、夥伴轉向一條規則、劇情排同一條隊、新台詞、舊圖移到備用分支
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 說明    : 夥伴心事
 * ========================================================================== */

/* ■ 163_heart
 * 內容    : 1. 八位夥伴的心事改由「夥伴本人開口」起頭：條件到了，回到神社／城鎮時夥伴會主動說話（每件心事只主動問一次）。
 *              選「晚點再說」之後，夥伴頭上留著「…」，可到 選單›夥伴›心事 再聽。
 *           2. 原本的委託人（澄岳／冬乃／天狗長者／汀江）改成心事的第一站。
 *           3. 標題統一成「〔夥伴〕的心事：標題」；颯、汐音解開後也有傷害 +10%（結局的「心」照舊）。
 *           4. 給夥伴頁（51）與任務頁（107）用的資料：G.HEART.of／state／page／openRows。
 * 依賴    : 53_quest、49_party、05_dialog、52_hub、08_menu。
 * 存檔    : flags.hq_<任務> 已答應聽；flags.ha_<任務> 已主動問過；flags.heartTip 已提示過；qs[id].h 步驟已對齊新版。
 */
G.MOD(1520, '163_heart', (function () {
  'use strict';
(function () {
  const Q = G.QST, PY = G.PARTY, SC = G.SC; if (!Q || !PY) return;
  const F = G.FN.flags, say = Q.say, HUB = G.HUB, ctx = G.ctx;
  const L = [
    { pid: 'shiro', who: '白丸', qid: 'c6_s_shiro', sub: '守門的理由', eff: '白丸傷害 +10%',
      open: ['蒼真。……試煉場的那扇門，我想再去看一次。', '不會太久。陪我走一趟。'], later: '……嗯。我等你。' },
    { pid: 'kuzuha', who: '葛葉', qid: 'c5_s_kuzuha', sub: '狐火與爐火', eff: '葛葉傷害 +10%',
      open: ['……蒼真。共灶的火，我點不起來。', '狐火明明也是火。……你陪我回去看看，好不好？'], later: '……沒關係。我再自己想一下。' },
    { pid: 'hayate', who: '颯', qid: 'c9_s_hayate', sub: '天狗族的叛徒', eff: '颯傷害 +10%',
      open: ['喂，蒼真。高原的長者託人帶話，說有師父的事要講。', '……我一個人去，怕會直接掀了他的屋頂。你也來。'], later: '哼。反正那老頭也跑不掉。' },
    { pid: 'shion', who: '汐音', qid: 'c10_s_shion', sub: '汐音的母親', eff: '汐音傷害 +10%',
      open: ['蒼真……澪都有位汀江婆婆，說她記得我娘。', '我想去問。可是……一個人，不太敢聽。'], later: '嗯……等你有空的時候。' },
    { pid: 'ibaraki', who: '茨木', qid: 'c11_s_ibaraki', sub: '霧裡的野菊', eff: '茨木傷害 +10%',
      open: ['蒼真。黃泉的霧裡……我好像看到一個人。', '一個不該在那裡的人。陪我去確認。'], later: '……隨你。我不急。' },
    { pid: 'yorimitsu', who: '源賴光', qid: 'pt_yorimitsu', sub: '童子切的重量', get eff() { const f = G.SAVE.data.flags; return f.gourd ? '酒吞的葫蘆' : f.doujigiri ? '對鬼族與頭目傷害 +25%' : ''; },
      open: ['蒼真殿。有一筆舊帳，我想親自去算。', '是我這把童子切欠下的。可否陪我走一趟？'], later: '無妨。帳放了這麼多年，不差這幾天。' },
    { pid: 'takemikazuchi', who: '建御雷', qid: 'pt_takemi', sub: '雷神的誓', eff: '小雷獸跟隨，建御雷傷害 +30%',
      open: ['蒼真。雷原上有一隻小雷獸，一見到我就發抖。', '……神，也會怕被害怕。說來可笑。陪我去一趟。'], later: '好。牠大概也還沒準備好。' },
    { pid: 'enno', who: '役小角', qid: 'pt_enno', sub: '前鬼與後鬼', eff: '役小角傷害 +15%',
      open: ['蒼真——前鬼和後鬼吵架，離家出走了。', '我叫不回來。他們只聽打贏他們的人……幫我。'], later: '唔……那我先去把他們的碗洗了。' }];
  const HT = G.HEART = { L, by: {} };
  for (const h of L) { const q = Q.by[h.qid]; if (!q) continue; HT.by[h.pid] = h; h.q = q; h.name = h.who + '的心事'; q.heart = h.pid; q.title = h.name + '：' + h.sub;
    const g = q.giver, n0 = g ? g.need : q.need; h.cond = () => !n0 || !!n0();
    if (g) { q.steps.unshift({ t: 'talk', map: g.map, at: g.at, dx: g.dx, u: g.u, name: g.name, text: '找' + g.name + '問清楚', lines: g.lines }); delete q.giver; h.shift = 1; }
    q.need = () => !!F()['hq_' + h.qid]; }
  { const add = (id, t, d) => { const q = Q.by[id]; if (q && !q.done) q.done = () => G.UI.banner(t, d); };   // 颯、汐音：解開後也有加成
    add('c9_s_hayate', '颯的心事', '颯傷害 +10%'); add('c10_s_shion', '汐音的心事', '汐音傷害 +10%');
    const dm0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { const P = opt && opt.party;
      if (P && typeof P === 'object' && ((P.id === 'hayate' && Q.isDone('c9_s_hayate')) || (P.id === 'shion' && Q.isDone('c10_s_shion')))) mult *= 1.1; return dm0.call(this, e, mult, big, fc, opt); }; }
  const chOk = q => !q.ch || (HUB && (HUB.open(q.ch) || q.ch <= HUB.cur()));
  /* 狀態：0 還沒到時候｜1 想跟你說｜2 進行中｜3 已解開；-1＝尚未加入 */
  HT.state = function (pid) { const h = HT.by[pid]; if (!h || !PY.joined(pid)) return -1; const s = Q.state(h.qid); if (s) return s.done ? 3 : 2; return chOk(h.q) && h.cond() ? 1 : 0; };
  HT.of = pid => HT.by[pid];
  const safe = () => { const id = SC.id || ''; return id === 'hub_shrine' || id === 'hub_city' || id.indexOf('T_') === 0; };
  HT.safe = safe;
  function mig() { const qs = G.SAVE.data.qs || {}; for (const h of L) { const s = qs[h.qid]; if (s && !s.h) { if (h.shift && !s.done) s.s = (s.s || 0) + 1; s.h = 1; } } }   // 舊存檔：進行中的步驟往後一格（多了第一站）
  function accept(h) { F()['hq_' + h.qid] = true; F()['ha_' + h.qid] = true; Q.start(h.qid); const s = Q.state(h.qid); if (s) s.h = 1; G.SAVE.markDirty(); }   /* r3.834.0：接下心事不再自動搶走指引 */
  /* 夥伴開口：兩句話＋選項。ask＝主動問（可晚點再說） */
  HT.talk = function (pid) { const h = HT.by[pid]; if (!h || HT.state(pid) !== 1 || G.DLG.active()) return false; F()['ha_' + h.qid] = true; let yes = 0;
    G.DLG.start([say(h.who, h.open[0]), say(h.who, h.open[1]),
      { choice: [{ label: '聽' + h.who + '說', then: [{ do: () => { yes = 1; } }, ...G.LN('163_heart.1')] }, { label: '晚點再說', then: [say(h.who, h.later)] }] }],
      () => { if (yes) accept(h); else if (!F().heartTip) F().heartTip = true; G.SAVE.markDirty(); }); return true; };
  const busy = () => { try { if (Q.now && Q.now()) return true; if ((G.QSTAGE && G.QSTAGE.Z) || (G.HUB && G.HUB.card)) return true; if (G.DLG._endT && G.t - G.DLG._endT < 180) return true; if (G.EV && G.EV.cur) return true; if (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) return true; if (G.KASSEN && G.KASSEN.on) return true;
      if (Q.L.some(q => { const s = Q.cur && Q.cur(q.id); return s && (q.main || s.t === 'cut' || s.t === 'fn' || s.t === 'hold') && (s.map === SC.id || (Array.isArray(s.at) && s.map === SC.id)); })) return true;
      if (Q.hold) return true; } catch (x) {} return false; };
  let enT = 0; const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { try { mig(); } catch (e) { } enT = G.t; return en0(id); };
  const st0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st0();
    if (G.t % 30 || G.t - enT < 100 || G.mode !== 'play' || !safe() || G.DLG.active() || SC.trans || (G.MENU && G.MENU.open)) return;
    if (busy()) return;   /* r3.407.0：本圖有主線／劇情步驟、世界事件、頭目戰、剛結束對話 3 秒內：先不開口 */
    const away = pid => !(PY.slots && PY.slots().includes(pid));   /* r3.885.0：沒出戰的夥伴在神社等你去找他，不再隔空開口 */   /* r3.557：結局告別後，不在隊伍裡的夥伴（回到各自的地方）不主動開口 */
    for (const h of L) { if (F()['ha_' + h.qid] || HT.state(h.pid) !== 1 || away(h.pid)) continue; HT.talk(h.pid); break; } };
  /* 頭上的「…」：有心事還沒聽的夥伴（跟任務記號同一種字樣） */
  const BUB = new Image(); BUB.src = 'a/p/objs/ui_heart_bubble.webp?v=' + G.VER;
  /* r3.598.0：泡泡保險——每次進地圖最多顯示 20 秒、同一位最多出現在 3 張地圖（夥伴一直沒機會開口時，不會整場掛著） */
  const BT = {}; let bubMap = null; function bubOk(pid) { if (bubMap !== SC.id) { bubMap = SC.id; for (const k in BT) delete BT[k]; } const f = F(), ck = 'hb_' + pid;
    if (!BT[pid]) { if ((f[ck] | 0) >= 3) return false; BT[pid] = G.t; f[ck] = (f[ck] | 0) + 1; } return G.t - BT[pid] < 1200; }
  const dr0 = PY.draw; PY.draw = function (P) { dr0.call(this, P); if (!P || !P.r || HT.state(P.id) !== 1) return; { const h = HT.by[P.id]; if (h && F()['ha_' + h.qid]) return; if (!bubOk(P.id)) return; }   /* r3.557：夥伴主動問過一次就不再顯示（之後到 選單›夥伴›心事 再聽） */ const def = PY.DEF[P.id], s = SC.depth(P.y), top = P.y - G.HERO_H * def.ratio * s * 1.12 + Math.sin(G.t / 18) * 2;
    if (BUB.complete && BUB.naturalWidth) { const w = 30 * s, h = w * BUB.naturalHeight / BUB.naturalWidth; ctx.drawImage(BUB, P.x - w / 2, top - h, w, h); return; }   /* r3.231.0：和紙泡泡圖 */
    ctx.save(); ctx.translate(P.x, top); const fs = 8.5 * s; ctx.fillStyle = 'rgba(250,240,220,.95)'; ctx.strokeStyle = '#5a3a1c'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-fs * 1.1, -fs * 1.5); ctx.quadraticCurveTo(0, -fs * 1.9, fs * 1.1, -fs * 1.5); ctx.quadraticCurveTo(fs * 1.5, -fs * 0.9, fs * 1.0, -fs * 0.4); ctx.lineTo(fs * 0.25, -fs * 0.35); ctx.lineTo(0, 0); ctx.lineTo(-fs * 0.2, -fs * 0.35); ctx.lineTo(-fs * 1.0, -fs * 0.4); ctx.quadraticCurveTo(-fs * 1.5, -fs * 0.9, -fs * 1.1, -fs * 1.5); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#b0452c'; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(i * fs * 0.5, -fs * 0.95 + Math.sin(G.t / 9 + i) * fs * 0.08, fs * 0.14, 0, 6.283); ctx.fill(); } ctx.restore(); };
  /* 夥伴頁「心事」分頁 */
  HT.mark = pid => HT.state(pid) === 1;
  /* 任務頁「可接」：心事排最前，其餘是地圖上有人在等的委託 */
  HT.openRows = function () { const R = [];
    for (const h of L) if (HT.state(h.pid) === 1) R.push({ k: '心事', t: h.name, d: h.who + '有話想跟你說　｜　回神社或城鎮時會開口', heart: h.pid, nm: h.who, pid: h.pid });
    for (const q of Q.L) { const g = q.giver; if (!g || Q.state(q.id) || !Q.avail || !Q.avail(q) || (g.need && !g.need())) continue;
      R.push({ k: q.boss ? '委託' : '支線', t: q.title, d: (g.name || '？') + '　｜　' + ((G.D.scenes[g.map] || {}).name || '') + (q.ch ? '・第 ' + q.ch + ' 章' : ''), ch: q.ch || 0, q, nm: g.name, pid: g.pid }); }
    return R; };
  /* r3.789.0：「可接」改卡片：委託人頭像＋分類牌＋任務名、委託人｜地圖・章，右側「前往」直接傳到委託人旁邊 */
  const goWhy = q => { const SC = G.SC; if (G.HW && (G.HW.fight || G.HW.sc)) return '戰鬥中，無法前往';
    if ((G.EV && G.EV.bossLock && G.EV.bossLock()) || G.E.some(e => e.boss && e.st !== 'dead' && e.hp > 0)) return '頭目戰中，無法前往';
    if ((G.STORY && G.STORY.cut) || (G.HUB && G.HUB.card) || SC.trans) return '劇情進行中';
    if (!q.giver || !G.D.scenes[q.giver.map]) return '地圖未開放'; return null; };
  HT.goGiver = function (q) { const w = goWhy(q); if (w) { G.UI.toast(w); return; } const g = q.giver; G.MENU.close(); HT.goQ = { id: q.id, map: g.map, t: G.t };
    if (G.SC.id !== g.map) G.HUB.travel(0, '前往 ' + ((G.D.scenes[g.map] || {}).name || '') + '，' + (g.name || '委託人') + '在等你', null, g.map); };
  setInterval(() => { const gq = HT.goQ; if (!gq) return; const SC = G.SC, H = G.H; if (G.t - gq.t > 1500) { HT.goQ = null; return; } if (SC.id !== gq.map || SC.trans || (G.HUB && G.HUB.card)) return;
    const m = (G.QST.marks || []).find(m => m.id === gq.id + ':giver' && m.x > -999); if (!m) return; const L = SC.def.w || 2000, dx = m.x > L / 2 ? -70 : 70;
    H.x = m.x + dx; H.y = m.y + 6; H.face = dx > 0 ? -1 : 1; if (SC.snapCam) SC.snapCam(); HT.goQ = null; }, 200);
  const qRank = r => r.heart ? -1 : (r.q && r.q.giver.map === G.SC.id ? 0 : 1);
  HT.openCount = () => HT.openRows().length; HT.goWhy = goWhy; HT.qRank = qRank;
})();

/* ===== r3.560 合併：原 164_heart2.js 全文（逐字搬入；本來就緊鄰載入，順序不變。原檔移到 js/_off 保留） ===== */
try {
(function () {
  const Q = G.QST, PY = G.PARTY, SC = G.SC, H = G.H, HT = G.HEART; if (!Q || !PY || !HT) return;
  const F = G.FN.flags, say = Q.say, act = G.FN.act, ctx = G.ctx;
  const qc = () => (G.SAVE.data.qc = G.SAVE.data.qc || {}), setC = (k, v) => act(() => { qc()[k] = v; G.SAVE.markDirty(); });
  const inP = id => !!(PY.list && PY.list.some(p => p && p.id === id)), later = (n, f) => G.STORY.later(n, f), D = G.FN.isDone;
  const pick = (label, k, v, lines) => ({ label, then: [setC(k, v)].concat(lines) });

  /* ============================ 颯 ============================ */
  const CLIFF = 'Q_mountain_redcliff'; let RF = null;
  const elder = () => G.LN('163_heart.2')
    .concat(inP('shiro') ? G.LN('163_heart.3') : [])
    .concat([{ choice: [pick('你師父一定有理由。', 'hayate_a', 'trust', G.LN('163_heart.5')),
      pick('七個孩子，是真的嗎？', 'hayate_a', 'ask', G.LN('163_heart.6')),
      pick('（不說話，把手放在他肩上。）', 'hayate_a', 'hand', G.LN('163_heart.7'))] },
    ...G.LN('163_heart.4')]);
  function ranFight(q, done) { G.DLG.start(G.LN('163_heart.8'), () => {
    G.ASSET.enemies(['kintengu']).then(() => { if (SC.id !== CLIFF || RF) return; if (G.AFX) G.AFX.pre(['fx_common']);
      if (!inP('hayate') && PY.joined('hayate')) { const s = PY.slots(); PY.setSlot(s[0] ? 1 : 0, 'hayate'); G.UI.toast('颯自己站了出來'); }
      const p = (SC.snap && SC.snap(H.x + 260, H.y, 'open', 300)) || [H.x + 220, H.y], e = G.spawnOni(p[0], p[1], 20, (SC.def.lv || 1) + 2, 'kintengu');
      e.elite = 1; e.boss = true; e.name = '嵐丸的殘影'; e.hp = e.hpMax = Math.round(e.hpMax * 14); e.atk = Math.round(e.atk * 1.25); e.ratio *= 1.3; e.qh = 1; if (G.BAL && G.BAL.applyBoss) G.BAL.applyBoss(e, 'mini', { keepAtk: 1 });   /* r3.665.0 頭目契約 */
      RF = { e, done, wind: 1, t: 0, said: {} }; G.UI.banner('嵐丸的殘影', '站到上風處，颯的箭會順著風貫穿'); }); }); }
  const upwind = () => RF && (H.x - RF.e.x) * RF.wind < 0;
  function ranStep() { const f = RF, e = f.e; if (SC.id !== CLIFF) { RF = null; return; } f.t++;
    if (f.t % 540 === 0) { f.wind = -f.wind; G.UI.toast('風向變了——往' + (f.wind > 0 ? '東' : '西') + '吹'); }
    if (f.t % 26 === 0 && G.AFX) { const x0 = G.H.x - f.wind * 420, y0 = H.y - 60 - Math.random() * 160, t0 = G.t, w = f.wind;
      G.AFX.play('fx_common', 'skill_wind_vortex_a', { at: () => [x0 + w * (G.t - t0) * 9, y0, 0], size: 70, by: 'h', flip: w < 0, tpf: 4, fb: () => { } }); }
    const r = e.hp / e.hpMax, sh = (k, t) => { if (!f.said[k]) { f.said[k] = 1; G.UI.toast('嵐丸的殘影：「' + t + '」'); } };
    if (r <= 0.7) sh(7, '太直了！風是用繞的！'); if (r <= 0.5) sh(5, '……嗯。這一箭，像樣。');
    if (r <= 0.3 || e.st === 'dead' || G.E.indexOf(e) < 0) { const i = G.E.indexOf(e); if (i >= 0) G.E.splice(i, 1);
      if (G.AFX) G.AFX.play('fx_common', 'skill_wind_vortex_a', { x: e.x, y: e.y - 40, size: 150, by: 'h', tpf: 4, fb: () => { } });
      G.UI.banner('嵐丸收手了', '「夠了。」'); RF = null; later(50, () => ranEnd(f.done)); } }
  function ranEnd(done) { G.DLG.start([...G.LN('163_heart.9'),
      { choice: [pick('不要借。我要他活著。', 'hayate_end', 'live', G.LN('163_heart.11')),
        pick('那是颯自己的事。我不替他答。', 'hayate_end', 'lend', G.LN('163_heart.12'))] },
      ...G.LN('163_heart.10')], done); }
  { const q = Q.by.c9_s_hayate; if (q) { q.desc = '颯的師父，被族裡說成叛徒。颯想自己去問清楚。';
    q.steps = [{ t: 'talk', map: 'W_R04_04', at: 'center', dx: 100, u: 'n_t_tengu_elder', name: '天狗長者', pid: 'tengu_elder', text: '到雷原水井找天狗長者', lines: elder },
      { t: 'look', map: CLIFF, at: 'center', dx: -300, label: '折斷的木屐', text: '在斷羽崖找師父留下的東西　1／3', lines: G.LN('163_heart.13') },
      { t: 'look', map: CLIFF, at: 'center', dx: -60, label: '崖壁上的刻痕', text: '在斷羽崖找師父留下的東西　2／3', lines: G.LN('163_heart.14') },
      { t: 'look', map: CLIFF, at: 'center', dx: 200, label: '石縫裡的白羽', text: '在斷羽崖找師父留下的東西　3／3', lines: G.LN('163_heart.15') },
      { t: 'fn', map: CLIFF, text: '在斷羽崖面對崖頂的身影', run: ranFight }]; } }

  /* ============================ 汐音 ============================ */
  const BAY = 'W_R10_02', REEF = 'W_R10_05'; let CH = null;
  const migiwa = () => [...G.LN('163_heart.16'),
    { choice: [pick('妳想繼續聽嗎？', 'shion_a', 'ask', G.LN('163_heart.18')), pick('今天先到這裡也可以。', 'shion_a', 'rest', G.LN('163_heart.19'))] },
    ...G.LN('163_heart.17')];
  /* r3.847.0：沒有倒數，海水真的在後面追；被追到就回到最近經過的石頭再跑（原本 40 秒倒數） */
  function tideRun(q, done) { if (!G.QSTAGE) return G.DLG.start(tideEnd(), done); G.QSTAGE.scene({ q, done }, S => { S.noTide(); const H = G.H, HH = G.FN.hhAt, RK = [[180, 600], [600, 730], [1010, 610]], GOAL = 1420; let at = 0, on = 0, n = 0, wash = 0; H.x = 230; H.y = 670; H.face = 1; const w = S.sea(-220, 498, 860);
      for (const [x, y] of RK) { S.prop('a/p/objs/obj_tide_rocks.webp', x, y, { wk: 1.5 }); S.prop('a/p/objs/obj_mossy_boulder.webp', x - 46, y - 4, { wk: 0.8 }); } S.prop('a/p/objs/obj_buried_box.webp', 1470, 600, { wk: 0.5 });
      const sh = inP('shion') ? null : S.star('汐音', H.x - 50, H.y + 8, {}); S.every(() => { const m = sh && sh.n; if (!m) return; const dx = H.x - (H.face || 1) * 46 - m.x, dy = H.y + 8 - m.y, d = Math.hypot(dx, dy); if (d > 6) { const v = Math.min(d, Math.max(2.2, d * 0.06)); m.x += dx / d * v; m.y += dy / d * v; m.face = Math.sign(dx) || 1; } });
      const splash = (x, y, k) => S.fx('b_gd_jorm', 'jor_fx_splash', { x, y: y + 6, size: HH(y) * k, by: 'w', anc: 'b', tpf: 3 });
      const mob = () => { const L = (SC.def.foes || []).slice(0, 3); if (!L.length) return; G.ASSET.enemies(L).then(() => { if (G.QSTAGE.Z !== S.z) return; [[760, 640], [900, 760], [1200, 690]].forEach(([x, y], i) => { const p = SC.snap(x, y, 'open', 200) || [x, y], e = G.spawnOni(p[0], p[1], 20 + i * 12, null, L[i % L.length]); if (e) e._qstg = 1; }); }).catch(() => {}); };
      S.say(G.LN('163_heart.20'), () => { mob(); on = 1; G.UI.toast('海水追上來了，往灣底跑'); });
      S.every(() => { if (on) S.aim(GOAL + 40, 620); if (!on || wash) return; for (let i = at; i < RK.length; i++) if (H.x > RK[i][0] + 30) at = i; w.x += H.x - w.x > 520 ? 2.6 : 1.35; if (S.t % 40 === 0) splash(w.x - 10, 560 + Math.random() * 240, 1.3);
        if (H.x >= GOAL) { on = 0; S.every(() => { w.x -= 5; }); return S.say(tideEnd(), () => S.end()); }
        if (w.x < H.x - 14) return; wash = 1; n++; splash(H.x, H.y, 2.4); SC.shake = 8; S.fade(() => { const p = SC.snap(RK[at][0] + 60, RK[at][1] + 34, 'walk', 160) || RK[at]; H.x = p[0]; H.y = p[1]; H.face = 1; if (sh && sh.n) { sh.n.x = H.x - 40; sh.n.y = H.y + 8; } w.x = RK[at][0] - 330; for (const P of PY.list || []) { P.x = H.x - 30; P.y = H.y + 6; } },
          () => S.say(G.LN('163_heart.21').concat(n === 1 ? G.LN('163_heart.22') : []), () => { wash = 0; })); }); }); }
  const tideEnd = () => [...G.LN('163_heart.23'),
    { choice: [pick('她是想回來把它做完的。', 'shion_b', 'back', G.LN('163_heart.25')),
      pick('另一邊袖子，妳自己縫吧。', 'shion_b', 'sew', G.LN('163_heart.26'))] },
    ...G.LN('163_heart.24')];
  const SONG = [['shion', '河啊河，你從山上來——'], ['海裡的聲音', '海啊海，你把河收下——'], ['shion', '……河不見了……'], ['海裡的聲音', '——水還在啊。']];
  function chorRun(q, done) { G.DLG.start(G.LN('163_heart.27'),
    () => { if (SC.id !== REEF) return; if (G.AFX) G.AFX.pre(['p_shion_fx']); G.E.length = 0; CH = { done, i: 0, t: 0, join: 0, wait: 0 }; }); }
  const LEN = 170, PEAK = 120;
  /* r3.842.0：歌自己唱完，不用抓時機點畫面；第三句唱完讓玩家選：讓她一個人唱完，或陪她唱最後一句 */
  function chorStep() { const f = CH; if (SC.id !== REEF) { CH = null; return; } if (G.E.length) G.E.length = 0;   /* 合唱時不出怪 */ if (f.wait) return; f.t++;
    if (f.t < LEN) return; f.t = 0; f.i++;
    if (f.i === SONG.length - 1) { f.wait = 1; const go = j => () => { f.join = j; f.wait = 0; }; G.DLG.start([{ choice: [{ label: '讓她一個人唱完', then: [act(go(0))] }, { label: '陪她唱最後一句', then: [act(go(1))] }] }]); return; }
    if (f.i >= SONG.length) { CH = null; later(20, () => G.DLG.start(chorEnd(f.join), f.done)); } }
  function chorDraw() { const f = CH, W = G.LW, Hh = G.LH, fs = G.FS(), cx = W / 2, cy = Hh * 0.42, k = Math.min(1, f.t / PEAK), s = SONG[f.i]; if (!s || f.wait) return;
    ctx.save(); const g = ctx.createLinearGradient(0, Hh * 0.55, 0, Hh); g.addColorStop(0, 'rgba(6,14,30,0)'); g.addColorStop(1, 'rgba(6,14,30,.78)'); ctx.fillStyle = g; ctx.fillRect(0, Hh * 0.55, W, Hh * 0.45);
    if (G.AFX && G.AFX.ok('p_shion_fx', 'heal_main')) { G.AFX.fr('p_shion_fx', 'heal_main', Math.floor(G.t / 5), cx, cy, { size: (150 + 260 * k) * (f.join ? 1.25 : 1), by: 'h', anc: 'c', a: 0.35 + 0.6 * k, add: true }); }
    else { ctx.globalAlpha = 0.3 + 0.6 * k; ctx.fillStyle = '#bfe8ff'; ctx.beginPath(); ctx.arc(cx, cy, 20 + 50 * k, 0, 6.283); ctx.fill(); ctx.globalAlpha = 1; }
    for (let i = 0; i < 4; i++) { const on = i === f.i, x = cx + (i - 1.5) * 26; ctx.fillStyle = i < f.i ? '#bfe8ff' : 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.arc(x, Hh * 0.72, on ? 6 : 4, 0, 6.283); ctx.fill(); }
    G.txt(f.join && f.i === SONG.length - 1 ? '汐音、蒼真' : G.ID.who({ who: s[0] }), cx, Hh * 0.79, 12, '#9fd0f0', 'center', G.FONT_S, 800); G.txt(s[1], cx, Hh * 0.86, 20, '#fff3d6', 'center', G.FONT_S, 900);
    ctx.restore(); }
  const chorEnd = all => (all ? G.LN('163_heart.28') : G.LN('163_heart.29')).concat([...G.LN('163_heart.30'),
    { choice: [pick('汐音，把妳想說的說出來。', 'shion_end', 'angry', G.LN('163_heart.32')),
      pick('（什麼都不說，站在她身後。）', 'shion_end', 'shore', G.LN('163_heart.33'))] },
    ...G.LN('163_heart.31')]);
  { const q = Q.by.c10_s_shion; if (q) { q.desc = '汐音想知道，母親走進海裡那天的事。';
    q.steps = [{ t: 'talk', map: 'W_R10_01', at: 'west_arrival', dx: 160, u: 'n_migiwae', name: '汀江', pid: 'migiwae', text: '到泊岸漁港找汀江', lines: migiwa },
      { t: 'talk', map: 'T_ashihomura', at: 'center', dx: 120, u: 'n_p_otoku', name: '阿德婆婆', pid: 'otoku', text: '回西村問阿德婆婆', lines: G.LN('163_heart.34') },
      { t: 'fn', map: BAY, text: '趁退潮走到破船礁灣的灣底', run: tideRun },
      { t: 'fn', map: REEF, text: '在珊瑚海灘，陪汐音唱那首河歌', run: chorRun }]; } }

  /* ============================ 回響 ============================ */
  const C = k => qc()[k], shrine = () => SC.id === 'hub_shrine', safe = () => HT.safe();
  const EC = [
    { id: 'h1', q: 'c9_s_hayate', ok: shrine, L: () => [...G.LN('h1.1'), C('hayate_end') === 'lend' ? say('hayate', '欠著的東西，才會記得回家。……師父大概是這個意思。') : say('hayate', '兩個都活著。我說的。你也給我記住。'), ...G.LN('h1.2')] },
    { id: 'h2', q: 'c9_s_hayate', ok: () => safe() && D('c6_s_shiro') && inP('shiro') && inP('hayate'), L: () => G.LN('h2.1') },
    { id: 'h3', q: 'c9_s_hayate', ok: () => safe() && !!F().ch10, L: () => G.LN('h3.1') },
    { id: 'h4', q: 'c9_s_hayate', ok: () => SC.id === 'W_R11_01', L: () => [...G.LN('h4.1'), C('hayate_end') === 'lend' ? say('hayate', '我比你多走一步。看著。') : say('hayate', '我不轉身。也不借命。我帶人回去。')] },
    { id: 'h5', q: 'c9_s_hayate', ok: () => safe() && !!F().ch12, L: () => G.LN('h5.1') },
    { id: 'h6', q: 'c9_s_hayate', ok: () => safe() && !!F().he_h5 && !!(F().gameClear || F().ending) && inP('hayate'), L: () => [...G.LN('h6.1'), { choice: [{ label: '把白羽還給颯', then: G.LN('h6.2') }] }] },   /* r3.712.0：借出的白羽，戰後親手還 */
    { id: 's1', q: 'c10_s_shion', ok: shrine, L: () => [...G.LN('s1.1'), ...(C('c7_date') === 'cloth' ? G.LN('s1.2') : [])] },   /* r3.713.0：第 7 章逛過布街 */
    { id: 's2', q: 'c10_s_shion', ok: () => SC.id === 'T_ashihomura', L: () => G.LN('s2.1') },
    { id: 's3', q: 'c10_s_shion', ok: () => safe() && D('c6_s_shiro') && inP('shiro') && inP('shion'), L: () => G.LN('s3.1') },
    { id: 's4', q: 'c10_s_shion', ok: () => SC.id === 'W_R11_01', L: () => [...G.LN('s4.1'), C('shion_end') === 'angry' ? say('shion', '娘，妳看著。我還在氣，可是我會做得比妳好。') : say('shion', '娘，妳在海裡看著。岸上的事，交給我。')] },
    { id: 's5', q: 'c10_s_shion', ok: () => safe() && !!F().ch12, L: () => G.LN('s5.1') }];
  let enT = 0, fired = 0, doneAt = 0; const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { enT = G.t; fired = 0; return en0(id); };
  function echo() { if (fired || G.t - enT < 160 || G.t - doneAt < 600 || G.DLG.active() || (G.QSTAGE && G.QSTAGE.Z) || (G.HUB && G.HUB.card) || SC.trans || (G.MENU && G.MENU.open) || G.E.some(e => e.st !== 'dead')) return; if (Q.L.some(q => { const s = q.main && Q.cur(q.id); return s && s.map === SC.id && /^(fn|cut)$/.test(s.t); })) return;   /* 主線正要在這張圖演：夥伴的話等一下再說 */
    /* r3.753.0：掃墳回響原本與還白羽共用 id h6，舊檔若在破關前就有 he_h6，那一定是掃墳 → 轉成 h6b */
    if (F().he_h6 && !F().he_h6b && !F().he_h6m) { F().he_h6m = 1; if (!(F().gameClear || F().ending)) { F().he_h6b = 1; delete F().he_h6; } }
    for (const e of EC) { if (F()['he_' + e.id] || !D(e.q)) continue; const hp = Q.by[e.q] && Q.by[e.q].heart; if (hp && G.PARTY && (!G.PARTY.joined(hp) || (HT.at && HT.at(hp)))) continue;   /* 他就站在這裡：找他聊才說 */ if (!e.ok()) continue;   /* r3.495.0：夥伴還沒加入（或已退出）不播回響 */ F()['he_' + e.id] = true; fired = 1; G.DLG.start(e.L(), () => G.SAVE.markDirty()); return; } }
  for (const id of ['c9_s_hayate', 'c10_s_shion']) { const q = Q.by[id], d0 = q && q.done; if (q) q.done = function () { doneAt = G.t; fired = 1; d0 && d0.apply(this, arguments); }; }

  /* ============================ 接線 ============================ */
  const st0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st0(); if (G.mode !== 'play') return; try { if (RF) ranStep(); if (CH) chorStep(); else if (G.t % 30 === 0) echo(); } catch (e) { console.warn('heart2', e); RF = CH = null; } };
  const dm0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { if (RF && e === RF.e && opt && opt.party && opt.party.id === 'hayate' && upwind()) mult *= 1.8; return dm0.call(this, e, mult, big, fc, opt); };
  const ud0 = G.UI.draw.bind(G.UI); G.UI.draw = function () { ud0(); if (G.mode !== 'play' || G.DLG.active()) return;
    if (CH) chorDraw();
    if (RF) { const up = upwind(); G.SUMI.note('風向 ' + (RF.wind > 0 ? '→→→' : '←←←') + (up ? '　順風！颯的箭貫穿中' : '　站到上風處'), up ? '#9ff0c0' : null, 13); } };
  const chOn = () => CH && G.mode === 'play' && !G.DLG.active() && !(G.MENU && G.MENU.open);
  window.addEventListener('pointerdown', e => { if (chOn()) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  window.addEventListener('keydown', e => { if (chOn()) e.stopImmediatePropagation(); }, true);
  HT.T = { rf: () => RF, ch: () => CH, echo: EC };
})();
} catch (e) { console.error('163_heart 原164段', e); }

/* ===== r3.560 合併：原 165_heart3.js 全文（逐字搬入；本來就緊鄰載入，順序不變。原檔移到 js/_off 保留） ===== */
try {
(function () {
  const Q = G.QST, PY = G.PARTY, SC = G.SC, H = G.H, HT = G.HEART; if (!Q || !PY || !HT) return;
  const F = G.FN.flags, say = Q.say, nar = t => say('', t), act = G.FN.act;
  const qc = () => (G.SAVE.data.qc = G.SAVE.data.qc || {}), setC = (k, v) => act(() => { qc()[k] = v; G.SAVE.markDirty(); }), C = k => qc()[k];
  const inP = id => !!(PY.list && PY.list.some(p => p && p.id === id)), later = (n, f) => G.STORY.later(n, f), D = G.FN.isDone;
  const pick = (label, k, v, lines) => ({ label, then: [setC(k, v)].concat(lines) });

  /* ============================ 白丸 ============================ */
  const GATE = 'W_R06_05';
  { const q = Q.by.c6_s_shiro; if (q) { q.desc = '白丸想再去看一次八岐試煉場的那扇門。';
    q.steps = [{ t: 'talk', map: GATE, at: 'center', dx: 160, u: 'n_chogaku', name: '澄岳', pid: 'chogaku', text: '到八岐試煉場找澄岳', lines: [...G.LN('163_heart.35'),
        { choice: [pick('白丸，你想見誰？', 'shiro_a', 'ask', G.LN('163_heart.37')), pick('不想說也沒關係。', 'shiro_a', 'rest', G.LN('163_heart.38'))] },
        ...G.LN('163_heart.36')] },
      /* r3.796.0：「沒說完的話」化成的影子衝向試煉場的門；門有安危條、剩餘秒數，門縫的白光隨時間變亮（356 ritual 守護模式，無施法者） */
      { t: 'fn', map: GATE, at: 'center', text: '守住門前 30 秒，一隻都不能過去', run: (q, done) => { if (!G.QSTAGE) return done(); const me = q.steps.find(x => x.text === '守住門前 30 秒，一隻都不能過去'), c = (SC.def.nodes || {}).center || [836, 692];
        G.QSTAGE.ritual({ map: GATE, p: (SC.snap && SC.snap(c[0], c[1] - 60, 'walk', 200)) || [c[0], c[1] - 60], caster: false, guard: 1, dur: 30, hitDmg: 6, foes: (SC.def.foes || []).slice(0, 2), maxN: 5, every: 360, elite: false, marks: [], shards: false, inflow: true, fin: 'calm', cam: 1.8,
          sigil: 'fx_sigil_shrine', sigK: 0.9, tint: '235,240,255', sfx: ['fx_foeorb', 'dark', '60,60,80', 1.0], intro: me && me.lines, title: '守住門前', sub: '一隻都不能過去', barLabel: '門', failTitle: '影子衝進門裡了', doneTitle: '門開了', voice: 'shiro',
          lines: { hit: { who: 'shiro', text: '……過去了一隻！' }, near: '影子撲向門了！' } }, done); }, lines: [...G.LN('163_heart.39'),
        act(() => { later(90, () => { if (SC.id === GATE) G.UI.toast('白丸：「三百年，我一步都沒退過。」'); }); later(60 * 21, () => { if (SC.id === GATE && ((Q.hold && Q.hold.q === q) || (G.QSTAGE && G.QSTAGE.R))) G.UI.toast('白丸：「……門，在動。」'); }); })] },
      { t: 'cut', map: GATE, lines: [...G.LN('163_heart.40'),
        { choice: [pick('白丸，去吧。我們等你。', 'shiro_end', 'stay', G.LN('163_heart.42')),
          pick('（抓住白丸的鬃毛，不放手。）', 'shiro_end', 'touch', G.LN('163_heart.43'))] },
        ...G.LN('163_heart.41')] }]; }
    const hh0 = G.hurtHero; G.hurtHero = function (atk, srcX) { const QR = G.QSTAGE && G.QSTAGE.R; if (typeof atk === 'number' && ((Q.hold && Q.hold.q && Q.hold.q.id === 'c6_s_shiro') || (QR && QR.o && QR.o.map === GATE && Q.active('c6_s_shiro'))) && inP('shiro')) arguments[0] = atk * 0.5; return hh0.apply(this, arguments); }; }

  /* ============================ 葛葉 ============================ */
  const SUMI = 'W_R05_01';
  { const q = Q.by.c5_s_kuzuha; if (q) { q.desc = '葛葉想點一口熱的灶。她一直覺得，自己什麼都沒給過婆婆。';   /* r3.291.2：主題改成「陪伴的溫暖」：暖不了婆婆的手 → 想起那晚自己一直坐在她身邊 */
    q.steps = [{ t: 'look', map: SUMI, at: 'center', dx: -60, label: '共灶', text: '陪葛葉到炭里的共灶前', lines: [...G.LN('163_heart.44'),
        { choice: [pick('那一晚，妳一直陪著她？', 'kuzuha_a', 'ask', G.LN('163_heart.46')),
          pick('想點一口熱的灶，給婆婆看？', 'kuzuha_a', 'shrine', G.LN('163_heart.47'))] },
        ...G.LN('163_heart.45')] },
      { t: 'talk', map: SUMI, at: 'center', dx: 200, u: 'n_fuyuno', name: '冬乃', pid: 'fuyuno', text: '問冬乃該怎麼點灶', lines: G.LN('163_heart.48') },
      { t: 'talk', map: SUMI, at: 'center', dx: -340, u: 'n_t_oni_veteran', name: '鬼鍛冶權六', pid: 'gonroku', text: '第一家：陪葛葉向鬼鍛冶借火', lines: [...G.LN('163_heart.49'),
        { choice: [pick('（輕推她的背：說實話。）', 'kuzuha_1', 'true', G.LN('163_heart.51')),
          pick('（什麼都不做，看她怎麼說。）', 'kuzuha_1', 'bluff', G.LN('163_heart.52'))] },
        ...G.LN('163_heart.50')] },
      { t: 'look', map: SUMI, at: 'center', dx: 420, label: '阿澄的家門口', text: '第二家：陪葛葉向阿澄借火', lines: G.LN('163_heart.53') },
      { t: 'look', map: SUMI, at: 'center', dx: 640, label: '塌了一半的舊屋', text: '第三家：炭婆婆的舊灶', lines: [...G.LN('163_heart.54'),
        { choice: [pick('那就還火。把前兩根炭，先放進這裡。', 'kuzuha_b', 'give', G.LN('163_heart.56')),
          pick('灰也是火留下來的。帶一把走。', 'kuzuha_b', 'ash', G.LN('163_heart.57'))] },
        ...G.LN('163_heart.55')] },
      { t: 'cut', map: SUMI, lines: [...G.LN('163_heart.58'),
        { choice: [pick('有人陪著，就是暖的。', 'kuzuha_end', 'guard', G.LN('163_heart.60')),
          pick('妳本來就很暖了。', 'kuzuha_end', 'warm', G.LN('163_heart.61'))] },
        ...G.LN('163_heart.59')] }]; } }

  /* ============================ 茨木 ============================ */
  const FOG = 'W_R11_03'; let FR = null;
  const kiku1 = () => G.LN('163_heart.62')
    .concat(inP('yorimitsu') ? [...G.LN('163_heart.63'),
      { choice: [pick('賴光，你欠她一句話。', 'ibaraki_a', 'sorry', G.LN('163_heart.65')),
        pick('這筆帳，你們自己算。', 'ibaraki_a', 'duel', G.LN('163_heart.66'))] },
      ...G.LN('163_heart.64')] : []);
  { const q = Q.by.c11_s_ibaraki; if (q) { q.desc = '黃泉的霧裡，茨木看見了一個不該在這裡的人。';
    q.steps = [{ t: 'look', map: FOG, at: 'center', dx: -100, label: '霧裡的少女', text: '在迷霧斷崖找茨木看見的人', lines: kiku1 },
      { t: 'cut', map: FOG, lines: G.LN('163_heart.67') },
      { t: 'look', map: FOG, at: 'center', dx: -360, label: '倒下的門', text: '在火裡找：倒下的門　1／3', lines: G.LN('163_heart.68') },
      { t: 'look', map: FOG, at: 'center', dx: 140, label: '井邊', text: '在火裡找：井邊　2／3', lines: G.LN('163_heart.69') },
      { t: 'look', map: FOG, at: 'center', dx: 400, label: '井蓋上的野菊', text: '在火裡找：井蓋上的野菊　3／3', lines: G.LN('163_heart.70') },
      { t: 'cut', map: FOG, lines: [...G.LN('163_heart.71'),
        { choice: [pick('茨木，謝謝她。', 'ibaraki_end', 'thanks', G.LN('163_heart.73')),
          pick('茨木，妳可以哭。', 'ibaraki_end', 'cry', G.LN('163_heart.74'))] },
        ...G.LN('163_heart.72')] }]; } }
  const fireOn = () => { const s = Q.state('c11_s_ibaraki'); return !!s && !s.done && s.s >= 2 && s.s <= 4 && SC.id === FOG; };
  function fireStep() { if (!fireOn()) { FR = null; return; } if (G.DLG.active() || SC.trans) return;
    if (!FR) { const d = SC.def, st = [H.x, H.y], foes = (d.foes || []).slice(0, 2); FR = { t: 45 * 60, st, n: 0 }; G.UI.banner('火燒過來了', '45 秒內依序找到三個地方'); if (G.AFX) G.AFX.pre(['b_ezo']);
      if (foes.length) G.ASSET.enemies(foes).then(() => { if (!FR || SC.id !== FOG) return; for (let i = 0; i < 3; i++) { const p = (SC.snap && SC.snap(st[0] + 220 + i * 200, st[1], 'open', 200)) || [st[0] + 220 + i * 200, st[1]]; const e = G.spawnOni(p[0], p[1], 20 + i * 12, null, foes[i % foes.length]); if (e) e.name = '縱火武士的幻影'; } }); return; }
    if (G.AFX && FR.t % 14 === 0) G.AFX.play('b_ezo', 'fx_heat_embers', { x: H.x + (Math.random() - 0.5) * 900, y: H.y - 20 - Math.random() * 220, size: 150 + Math.random() * 90, by: 'h', tpf: 4, fb: () => { } });   /* 火星：沿用手繪素材 */
    if (--FR.t <= 0) { FR.t = 45 * 60; FR.n++; H.x = FR.st[0]; H.y = FR.st[1]; for (const P of PY.list || []) { P.x = H.x - 30; P.y = H.y + 6; } SC.shake = 8; G.UI.banner('火牆倒下來了', '你們被逼回了村口'); if (FR.n === 1) G.UI.toast('茨木：「……再一次。這次，我不躲。」'); } }

  /* ============================ 回響 ============================ */
  const shrine = () => SC.id === 'hub_shrine', safe = () => HT.safe(), EC = HT.T && HT.T.echo;
  if (EC) EC.push(
    { id: 'w1', q: 'c6_s_shiro', ok: shrine, L: () => C('shiro_end') === 'touch' ? G.LN('w1.1') : G.LN('w1.2') },
    { id: 'w2', q: 'c6_s_shiro', ok: () => shrine() && !!F().ch7, L: () => G.LN('w2.1') },
    { id: 'w3', q: 'c6_s_shiro', ok: () => SC.id === 'W_R11_01', L: () => G.LN('w3.1') },
    { id: 'w4', q: 'c6_s_shiro', ok: () => safe() && !!F().ch12 && G.DOGHERE(), L: () => C('shiro_end') === 'touch' ? G.LN('w4.1') : G.LN('w4.2') },
    { id: 'k1', q: 'c5_s_kuzuha', ok: shrine, L: () => G.LN('k1.1') },
    { id: 'k2', q: 'c5_s_kuzuha', ok: () => SC.id === SUMI, L: () => [...G.LN('k2.1'), C('kuzuha_b') === 'ash' ? say('kuzuha', '（葛葉摸了摸袖子裡的那包灰。）……婆婆，我有碗了。') : say('kuzuha', '……那、那我下次帶糖來。')] },
    { id: 'k3', q: 'c5_s_kuzuha', ok: () => safe() && inP('kuzuha') && inP('ibaraki'), L: () => G.LN('k3.1').concat(D('c11_s_ibaraki') ? G.LN('k3.2') : []) },
    { id: 'k4', q: 'c5_s_kuzuha', ok: () => safe() && !!F().ch12, L: () => C('kuzuha_end') === 'warm' ? G.LN('k4.1') : G.LN('k4.2') },
    { id: 'i1', q: 'c11_s_ibaraki', ok: shrine, L: () => G.LN('i1.1') },
    { id: 'i2', q: 'c11_s_ibaraki', ok: () => safe() && inP('ibaraki') && inP('yorimitsu') && !!C('ibaraki_a'), L: () => C('ibaraki_a') === 'sorry' ? G.LN('i2.1') : G.LN('i2.2') },
    { id: 'i3', q: 'c11_s_ibaraki', ok: () => SC.id === 'hub_city', L: () => G.LN('i3.1') });

  /* ---------- r3.218.0：補齊回響（再訪、鬼宴、招式喊話、結局片段） ---------- */
  if (EC) EC.push(
    { id: 'h6b', q: 'c9_s_hayate', ok: () => SC.id === 'W_R04_04', L: () => G.LN('h6b.1') },
    { id: 's6', q: 'c10_s_shion', ok: () => SC.id === 'W_R10_01', L: () => G.LN('s6.1') },
    { id: 'i4', q: 'c11_s_ibaraki', ok: () => safe() && inP('kuzuha') && inP('ibaraki') && !D('c5_s_kuzuha'), L: () => G.LN('i4.1') });
  { const q = Q.by.c8_m3, s = q && q.steps.find(x => x.t === 'choice'); if (s) { const L0 = s.lines; s.lines = () => { const L = (typeof L0 === 'function' ? L0() : L0).slice(), i = L.findIndex(x => x && (G.WN ? G.WN(x) : x.who) === '葛葉' && /鬼族的宴席上/.test(x.text || ''));   // 鬼宴：葛葉的話依抉擇加長
      if (i >= 0 && C('kuzuha_end')) L.splice(i + 1, 0, C('kuzuha_end') === 'warm' ? say('kuzuha', '……我、我今天可以坐裡面嗎。') : say('kuzuha', '我坐你旁邊。有人灌你酒，我就用狐火把杯子冰起來。')); return L; }; } }
  { const SH = { hayate: ['c9_s_hayate', '颯：「師父，看好了——！」'], shion: ['c10_s_shion', '汐音：「水還在——！」'], shiro: ['c6_s_shiro', '白丸：「這扇門，誰都別想過！」'], kuzuha: ['c5_s_kuzuha', '葛葉：「你的火，我來擋風！」'], ibaraki: ['c11_s_ibaraki', '茨木：「阿菊，看著——！」'] };
    const c0 = PY.cast; if (c0) PY.cast = function (P, ch) { const r = c0.apply(this, arguments); try { const h = P && SH[P.id]; if (r && h && ch === 'grandCombo' && D(h[0])) G.UI.toast(h[1]); } catch (e) { } return r; }; }   // 大連攜喊話
  /* ============================ 接線 ============================ */
  const st0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st0(); if (G.mode !== 'play') return; try { if (FR || G.t % 20 === 0) fireStep(); } catch (e) { console.warn('heart3', e); FR = null; } };
  const ud0 = G.UI.draw.bind(G.UI); G.UI.draw = function () { ud0(); if (G.mode !== 'play' || G.DLG.active() || !FR) return; const s = Math.ceil(FR.t / 60); G.SUMI.note('火燒過來　剩 ' + s + ' 秒', s <= 10 ? '#FF8A6A' : '#ffd6a0', 15); };
  /* 終章開戰：茨木的話依抉擇分版 */
  const to0 = G.UI.toast.bind(G.UI); G.UI.toast = function (m) { if (typeof m === 'string' && m.indexOf('茨木：「阿菊，妳看著。') === 0 && C('ibaraki_end') === 'cry') arguments[0] = '茨木：「阿菊。我出井了。」'; return to0.apply(G.UI, arguments); };
  HT.T3 = { fr: () => FR };
})();
} catch (e) { console.error('163_heart 原165段', e); }

/* ===== r3.560 合併：原 166_heart4.js 全文（逐字搬入；本來就緊鄰載入，順序不變。原檔移到 js/_off 保留） ===== */
try {
(function () {
  const Q = G.QST, PY = G.PARTY, SC = G.SC, H = G.H, HT = G.HEART; if (!Q || !PY || !HT) return;
  const F = G.FN.flags, say = Q.say, nar = t => say('', t), act = G.FN.act;
  const qc = () => (G.SAVE.data.qc = G.SAVE.data.qc || {}), setC = (k, v) => act(() => { qc()[k] = v; G.SAVE.markDirty(); }), C = k => qc()[k];
  const inP = id => !!(PY.list && PY.list.some(p => p && p.id === id)), later = (n, f) => G.STORY.later(n, f), D = G.FN.isDone;
  const pick = (label, k, v, lines) => ({ label, then: [setC(k, v)].concat(lines) });
  /* 限時選項：tl 格內沒選＝走 silent */
  const TM = {}, timed = (opts, silent) => { TM[opts[0].label] = silent; return { choice: opts }; };   /* 以第一個選項的字認（對話清單會被其他模組複製，不能掛屬性） */
  let TL = null; const tmOf = () => { const ch = G.DLG.choice, k = ch && ch[0] && ch[0].label; return k && TM[k] ? k : null; };

  /* ============================ 源賴光 ============================ */
  const ROAD = 'W_R08_04'; let quiet = 0;
  { const q = Q.by.pt_yorimitsu, s0 = q && q.steps[0]; if (q && s0) { q.desc = '源賴光說，有一筆舊帳想親自去算。';
    const askQ = (k, t, a, b) => [say('shuten', t), timed([pick(a, k, 'a', []), pick(b, k, 'b', [])], [setC(k, 'none'), act(() => { quiet++; }), ...G.LN('163_heart.75')])];
    s0.lines = () => [...G.LN('163_heart.76'), act(() => { quiet = 0; })]
      .concat(askQ('yori_q1', '那一晚，你有沒有猶豫？', '「沒有。」', '「有。」'), askQ('yori_q2', '再來一次，你還砍不砍？', '「砍。」', '「不知道。」'), askQ('yori_q3', '你恨不恨鬼？', '「恨過。」', '「不恨。」'))
      .concat([{ do: () => { const D2 = G.DLG; D2.list.splice(D2.i, 0, ...(quiet ? G.LN('163_heart.78') : G.LN('163_heart.79'))); } },
        ...G.LN('163_heart.77')]);
    const tail = G.LN('163_heart.80');
    for (const o of s0.opts || []) { const l0 = o.lines || []; o.lines = l0.concat(o.v === 'sorry' ? G.LN('163_heart.81') : G.LN('163_heart.82')).concat(tail); }
    q.steps = [{ t: 'look', map: ROAD, at: 'center', dx: -220, label: '路邊的石塔', text: '陪賴光走大江山的舊山道　1／2', lines: [...G.LN('163_heart.83'),
        { choice: [pick('為什麼給自己立塔？', 'yori_a', 'why', G.LN('163_heart.84')), pick('他們，是怎麼走的？', 'yori_a', 'how', G.LN('163_heart.85'))] }] },
      { t: 'look', map: ROAD, at: 'center', dx: 240, label: '草裡的酒甕', text: '陪賴光走大江山的舊山道　2／2', lines: G.LN('163_heart.86') }, s0]; } }

  /* ============================ 建御雷 ============================ */
  const RAI = 'W_R04_05', NAMES = ['小鳴', '豆雷', '閃閃'], RN = () => C('rai_name') || '小雷獸'; let AP = null;
  function apRun(q, done) { G.DLG.start([...G.LN('163_heart.87'),
      { choice: [pick('你想讓我跟牠說什麼？', 'takemi_a', 'say', G.LN('163_heart.89')), pick('你自己說啊。', 'takemi_a', 'self', G.LN('163_heart.90'))] },
      ...G.LN('163_heart.88')], () => { if (SC.id !== RAI) return; if (G.AFX) G.AFX.pre(['x2_pt']); G.E.length = 0;
    const c = (SC.def.nodes && SC.def.nodes.center) || [836, H.y], tx = Math.max(H.x + 520, c[0] + 200), ty = c[1];
    AP = { done, x: tx, y: ty, st: [H.x, H.y], k: 0, still: 0, lx: H.x, ly: H.y, jit: 0, fx: 0 }; G.UI.banner('靠近小雷獸', '用走的，每一段都停下來等牠'); }); }
  const RING = [380, 250, 120];
  function apFx() { if (!G.AFX || !G.AFX.ok('x2_pt', 'rai_pup_idle')) return; const a = AP; a.fx = 1;   /* r3.231.0：小雷獸自己的圖 */
    G.AFX.play('x2_pt', 'rai_pup_idle', { at: () => AP === a ? [a.x + (a.jit > 0 ? Math.sin(G.t * 1.7) * 3 : 0), a.y, 0] : null, size: () => G.HERO_H * 0.42 * SC.depth(a.y), by: 'h', anc: 'b', flip: true, loop: 900, tpf: 9, fb: () => { } }); }
  function apStep() { const a = AP; if (SC.id !== RAI) { AP = null; return; } if (G.DLG.active() || SC.trans) return; if (G.E.length) G.E.length = 0; if (!a.fx) apFx(); if (a.jit > 0) a.jit--; if (G.QSTAGE && G.QSTAGE.point) G.QSTAGE.point('pt_takemi', a.x, a.y, '小雷獸');
    const d = Math.hypot(H.x - a.x, H.y - a.y), sp = Math.hypot(H.x - a.lx, H.y - a.ly); a.lx = H.x; a.ly = H.y; a.still = sp < 0.3 ? a.still + 1 : 0;
    const busy = H.st !== 'idle' && H.st !== 'walk', scare = busy || sp > 7 || d < RING[a.k] - 70;
    if (scare && d < 520) { a.k = 0; a.still = 0; a.jit = 60; H.x = a.st[0]; H.y = a.st[1]; a.lx = H.x; a.ly = H.y; for (const P of PY.list || []) { P.x = H.x - 30; P.y = H.y + 6; } G.UI.toast('小雷獸嚇得縮了回去。……慢慢來'); return; }
    if (d <= RING[a.k] && a.still >= 55) { a.still = 0; a.k++;
      if (a.k === 1) G.UI.toast('小雪：「慢一點……牠在看你的手。」'); else if (a.k === 2) G.UI.toast('建御雷（遠遠地）：「……牠的耳朵，跟牠爹一樣，尖的。」');
      else { AP = null; G.DLG.start([...G.LN('163_heart.91'),
          { choice: NAMES.map(n => pick(n, 'rai_name', n, [])) }, { do: () => { const D2 = G.DLG; D2.list.splice(D2.i, 0, say('takemikazuchi', '……' + RN() + '。'), nar('（建御雷很小聲、很小聲地，唸了一次。）')); } }, say('xue', '啊——雷妖！牠們聞到' + '牠身上的雷了！')], a.done); } } }
  { const q = Q.by.pt_takemi; if (q) { const h0 = q.steps[1];
    h0.text = '守住小雷獸 30 秒'; h0.lines = () => [...G.LN('163_heart.92'),
      act(() => { later(90, () => { if (SC.id === RAI) G.UI.toast('建御雷：「' + RN() + '！不要看我！看蒼真！」'); }); later(60 * 21, () => { const QR = G.QSTAGE && G.QSTAGE.R; if (SC.id === RAI && ((Q.hold && Q.hold.q === q) || QR)) { G.UI.toast('建御雷用背擋下了劈向' + RN() + '的雷：「——這種雷，不痛。」'); SC.shake = 6;
        if (QR && G.AFX) { const [x, y] = QR.p, k = G.HERO_H * SC.depth(y); G.AFX.play('x2_boss', 'fx_warn_circle', { x, y, size: k * 1.5, by: 'w', sy: 0.45, tpf: 6, loop: 6, layer: 'g', a: 0.9, tint: '255,225,120', fb: () => {} }); G.AFX.play('fx_common', 'skill_lightning_strike_b', { x: x + k * 0.3, y, size: k * 2.4, by: 'h', anc: 'b', tpf: 2, add: 1, fb: () => {} }); } } }); })];   /* r3.796.0：守點改成 356 守護模式後也要觸發 */
    q.steps = [{ t: 'cut', map: RAI, lines: G.LN('163_heart.93') },
      { t: 'fn', map: RAI, text: '慢慢靠近岩石後的小雷獸', run: apRun }, h0,
      { t: 'cut', map: RAI, lines: () => [nar('（雷妖散了。' + RN() + '從岩石後面探出頭，看看你，又看看建御雷。）'), ...G.LN('163_heart.94'),
        { choice: [pick('因為你剛才替牠擋雷，沒有出聲。', 'takemi_end', 'quiet', G.LN('163_heart.96')),
          pick('牠只是發現，你比牠還緊張。', 'takemi_end', 'nervous', [...G.LN('163_heart.97'), nar('（' + RN() + '打了個噴嚏，冒出一點電。建御雷整個人彈了一下。）'), ...G.LN('163_heart.98')])] },
        ...G.LN('163_heart.95')] }];
    q.done = function () { F().raiPet = 1; G.UI.banner('守住了' + RN(), '牠留在建御雷身邊'); }; } }   /* r3.459.0：小雷獸支援效果拿掉 */

  /* ============================ 役小角 ============================ */
  const BRIDGE = 'W_R06_02'; let EN = null;
  function ennoRun(q, done) { const FT = G.SIDE3 && G.SIDE3.fight; G.DLG.start(G.LN('163_heart.99'), () => {
    const fin = () => { EN = null; G.DLG.start(ennoEnd(), done); }; if (!FT) return fin(); EN = { said: {} }; FT('mb_izumo3', BRIDGE, { hp: 0.8, sub: '離家出走的式鬼' }, fin); }); }
  function ennoStep() { if (SC.id !== BRIDGE) { EN = null; return; } const enc = G.BOSS && G.BOSS.enc, u = enc && enc.units && enc.units[0]; if (!u || !u.hpMax) return; const r = u.hp / u.hpMax;
    if (r <= 0.56 && !EN.said.a) { EN.said.a = 1; G.UI.toast('前鬼：「妳的飯糰太鹹了！……可是只有妳會捏給我們！」'); } if (r <= 0.32 && !EN.said.b) { EN.said.b = 1; G.UI.toast('後鬼：「打呼是因為在妳旁邊才睡得著啦！」'); } }
  const ennoEnd = () => [...G.LN('163_heart.100'),
    { choice: [pick('你們自己選。', 'enno_end', 'choose', G.LN('163_heart.102')),
      pick('（把便當盒遞給他們。）', 'enno_end', 'meal', G.LN('163_heart.103'))] },
    ...G.LN('163_heart.101')];
  { const q = Q.by.pt_enno; if (q) { q.steps = [{ t: 'cut', map: BRIDGE, lines: [...G.LN('163_heart.104'),
        { choice: [pick('那是吵什麼？', 'enno_a', 'ask', G.LN('163_heart.105')), pick('妳其實知道吧。', 'enno_a', 'know', G.LN('163_heart.106'))] }] },
      { t: 'fn', map: BRIDGE, text: '在雪中石橋打醒前鬼與後鬼', run: ennoRun }]; } }

  /* ============================ 回響 ============================ */
  const shrine = () => SC.id === 'hub_shrine', safe = () => HT.safe(), EC = HT.T && HT.T.echo;
  if (EC) EC.push(
    { id: 'y1', q: 'pt_yorimitsu', ok: shrine, L: () => C('pt_yori') === 'sorry' ? G.LN('y1.1') : G.LN('y1.2') },
    { id: 'y2', q: 'pt_yorimitsu', ok: () => safe() && inP('yorimitsu') && inP('ibaraki') && D('c11_s_ibaraki'), L: () => G.LN('y2.1') },
    { id: 'y3', q: 'pt_yorimitsu', ok: () => SC.id === 'W_R08_05', L: () => G.LN('y3.1') },
    { id: 'y4', q: 'pt_yorimitsu', ok: () => safe() && !!F().ch12, L: () => G.LN('y4.1') },
    { id: 't1', q: 'pt_takemi', ok: shrine, L: () => [nar('（建御雷盤腿坐著。' + RN() + '睡在他的頭上。）'), ...G.LN('t1.1')] },
    { id: 't2', q: 'pt_takemi', ok: () => safe() && inP('takemikazuchi'), L: () => G.LN('t2.1') },
    { id: 't3', q: 'pt_takemi', ok: () => SC.id === RAI, L: () => [nar('（' + RN() + '對著封印雷脈的方向，叫了一聲。）'), ...G.LN('t3.1')] },
    { id: 't4', q: 'pt_takemi', ok: () => safe() && !!F().ch12, L: () => [nar('（建御雷把' + RN() + '塞進小雪懷裡。）'), ...G.LN('t4.1')] },
    { id: 'e1', q: 'pt_enno', ok: shrine, L: () => G.LN('e1.1') },
    { id: 'e2', q: 'pt_enno', ok: () => safe() && inP('enno'), L: () => G.LN('e2.1') },
    { id: 'e3', q: 'pt_enno', ok: () => shrine() && !!F().ch7, L: () => G.LN('e3.1') },
    { id: 'e4', q: 'pt_enno', ok: () => safe() && !!F().ch12, L: () => G.LN('e4.1') });
  /* ============================ 接線 ============================ */
  const st0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st0(); if (G.mode !== 'play') return; try { if (AP) apStep(); if (EN) ennoStep();
    } catch (e) { console.warn('heart4', e); AP = EN = null; } };
  /* 限時選項的倒數掛在對話的繪製上（對話中劇情步進會停） */
  const dd0 = G.DLG.draw; G.DLG.draw = function () { const r = dd0.apply(this, arguments); try {
      const D2 = G.DLG, k = D2.active() ? tmOf() : null; if (!k) TL = null; else { if (!TL || TL.k !== k) TL = { k, t0: performance.now() }; if (performance.now() - TL.t0 >= 5000) { TL = null; D2.list.splice(D2.i, 1, ...TM[k]); if (D2.i >= D2.list.length) D2.finish(); else D2.prep(); } }
    } catch (e) { } return r; };
  const ud0 = G.UI.draw.bind(G.UI); G.UI.draw = function () { ud0(); if (G.mode !== 'play') return; const ch = G.DLG.choice;
    if (ch && TL && tmOf()) { const s = Math.max(0, 1 - (performance.now() - TL.t0) / 5000), w = 220; G.SUMI.card((G.LW - w) / 2, G.LH * 0.1, w, { n: '一口酒的時間', v: s, col: s < 0.3 ? null : '#E8BB60' }); }
    if (AP && !G.DLG.active()) { const d = Math.hypot(H.x - AP.x, H.y - AP.y), near = d <= RING[AP.k]; G.SUMI.note('靠近 ' + AP.k + '／3　' + (near ? (AP.still > 5 ? '停著，等牠……' : '停下來等牠') : '用走的，慢慢靠近'), near ? '#9ff0c0' : null); } };
  HT.T4 = { ap: () => AP, en: () => EN };
})();
} catch (e) { console.error('163_heart 原166段', e); }
}));

/* ■ 163_stay
 * 內容    : 沒出戰的夥伴（結局前住在神社；結局後照 149 回各自的家，城裡、神社只是偶爾來玩）
 *           1. 在哪裡：最多三位在神社、三位在兩岸城閒逛（大約 8 分鐘重新分一次；有新的話想說的先留在神社）。淪陷到收復之間都在神社。
 *           2. 人＝路人系統（20_npc）的一員：用夥伴自己的圖走動、跟居民搭話、頭上泡泡。城裡有專屬的台詞（talk.json 的 b、c）。
 *           3. 點他：先打招呼（看天氣、早晚、進度），選「聊一會兒」「給你這個」「切磋」「一起走吧」。心事、回響的小劇情也改成找他聊才說。
 *           4. 變熟：聊天、吃飯、送點心、一起打贏頭目都算（rpg.comp[id].wm）。不顯示數字，五段：2 主動招呼；小連攜 +3%｜3 連攜條快 5%｜4 主角血少時喊話、擋在前面；小連攜再 +3%｜5 傷害 +5%。
 *           5. 休息時可以選跟誰一起吃，那位 10 分鐘內傷害 +5%。
 *           6. 神社的四場守城戰：留守的夥伴一起打（傷害 ×0.5），敵人也會打他們、會倒下、可以去扶；敵人變多、來得更快、最後多一隻精英。
 * 依賴    : 20_npc（AMB）、49_party、10_banter（T.L、T.tw）、157 HW.startFight、356 QSTAGE.ritual
 * 存檔    : rpg.comp[id].wm 熟度、wl 打過招呼的段、si 聊到第幾段、gt 上次送點心的時間
 */
G.MOD(1525, '163_stay', (function () {
  'use strict';
  const Q = G.QST, PY = G.PARTY, SC = G.SC, H = G.H, HT = G.HEART, AM = G.AMB, F = G.FN.flags, act = G.FN.act, say = G.FN.say; if (!Q || !PY || !HT || !AM) return;
  const IDS = ['shiro', 'shion', 'kuzuha', 'hayate', 'ibaraki', 'yorimitsu', 'takemikazuchi', 'enno'], TL = () => (G.TEXT && G.TEXT.L && G.TEXT.L.h) || null, nm = id => PY.DEF[id].name, cd = id => PY.data(id), pick = G.FN.pick;
  const slots = () => PY.slots(), out = id => PY.joined(id) && !slots().includes(id), bye = () => !!F().post_bye, tkOn = () => !!(G.TK && G.TK.LIVE && G.TK.LIVE.on);
  /* ---------- 變熟 ---------- */
  const LV = [0, 6, 15, 28, 45], lvOf = id => { const w = cd(id).wm || 0; let l = 0; while (l < 4 && w >= LV[l + 1]) l++; return l + 1; };
  HT.warm = (id, n) => { if (!PY.DEF[id] || !PY.joined(id)) return; const c = cd(id); c.wm = Math.min(60, (c.wm || 0) + n); G.SAVE.markDirty(); }; HT.close = lvOf;
  /* ---------- 誰在哪裡 ---------- */
  let SEED = Math.floor(Math.random() * 1e6), blk = -1, ORD = []; const news = id => keepOk(id) || HT.state(id) === 1 || !!nextSit(id) || !!echoOf(id);
  const order = () => { const b = Math.floor(G.t / 28800); if (b !== blk || !ORD.length) { blk = b; SEED = (SEED * 16807 + 7) % 2147483647; let s = SEED; const r = () => (s = s * 16807 % 2147483647) / 2147483647; ORD = IDS.map(i => [i, r()]).sort((a, b2) => a[1] - b2[1]).map(a => a[0]); } return ORD; };
  const cityOk = () => { const V = G.HUBV && G.HUBV.state && G.HUBV.state(); return !(Q.isDone('hw1') && !Q.isDone('hw8')) && !/^(ruin|war|rebuild)$/.test(V || ''); };
  const OUT = {}; { const ss0 = PY.setSlot; PY.setSlot = function (i) { const w = slots()[i], r = ss0.apply(this, arguments); if (w && !slots().includes(w)) OUT[w] = G.t; return r; }; }
  function plan() { const L = order().filter(out), S = [], C = []; if (bye()) { if (cityOk()) for (const id of L) if (id !== 'yorimitsu' && C.length < 2) C.push(id); return { S, C }; }   /* 結局後：各自回家（149），城裡偶爾來兩位 */
    const ns = cityOk() ? (L.length < 3 ? 0 : Math.min(3, Math.max(1, Math.floor(L.length * 0.45)))) : 0, rk = i => (news(i) ? 0 : G.t - (OUT[i] || -1e9) < 28800 ? 1 : 2), N = L.slice().sort((a, b) => rk(a) - rk(b)); N.forEach(i => { if (S.length < Math.min(3, L.length - ns)) S.push(i); else if (C.length < Math.max(ns, cityOk() ? Math.min(3, L.length - 3) : 0)) C.push(i); }); return { S, C }; }   /* 只有一兩位休息：都在神社找得到；三位以上才有人去城裡逛。剛離隊的先留在神社 */
  /* 神社的位置 [白天, 晚上, 下雨]：離開小雪、澄岳、任務的人站的地方 */
  const AT = { shiro: [[690, 506], [690, 446], [690, 440]], shion: [[1390, 548], [1390, 548], [960, 440]], kuzuha: [[272, 510], [272, 510], [735, 440]], hayate: [[1230, 558], [1010, 468], [1005, 440]], ibaraki: [[1160, 680], [510, 684], [825, 440]], yorimitsu: [[950, 566], [930, 452], [915, 440]], takemikazuchi: [[500, 636], [500, 636], [780, 440]], enno: [[1240, 786], [800, 446], [870, 440]] };
  let mine = [], sid = null, adding = 0;
  const inEv = () => tkOn() || !!(G.KASSEN && typeof G.KASSEN.on === 'function' && G.KASSEN.on()) || !!(G.INTRO && G.INTRO.active && G.INTRO.active()) || (G.QSTAGE && G.QSTAGE.Z && !GF) || !!GF || !AM.list;
  function rm(id) { const n = mine.find(q => q.pt === id); if (!n) return; mine = mine.filter(q => q !== n); AM.remove(n); if (G.HUB && G.HUB.marks) G.HUB.marks = G.HUB.marks.filter(m => m.id !== 'stay_' + id); }
  function put(id, city) { const D = PY.DEF[id], u = D.unit({ id, stg: PY.stage ? PY.stage(id) : 1 }), me = SC.id; let p;
    if (city) { for (let k = 0; k < 40 && !p; k++) { const x = 160 + Math.random() * (SC.def.w - 320), y = SC.y0 + Math.random() * (SC.y1 - SC.y0); if ((SC.room ? SC.room(x, y) >= 3 : SC.walkable(x, y)) && !(G.HUBV && G.HUBV.offBridge && G.HUBV.offBridge(x, y)) && !(G.OCC && G.OCC.hid(x, y) > 0.3) && !AM.list.some(n => Math.hypot(n.x - x, n.y - y) < 90)) p = [x, y]; } }
    else { const MF = G.MAPFX, w = (MF && MF.wxNow) || '', A = AT[id], a = /[rRS]/.test(w) ? A[2] : MF && MF.isNight && MF.isNight() ? A[1] : A[0]; p = SC.snap ? SC.snap(a[0], a[1], 'open', 160) : a; } if (!p) return;
    const wet = !city && /[rRS]/.test((G.MAPFX && G.MAPFX.wxNow) || ''); adding++; Promise.resolve(G.ANIM.load(u)).then(un => { const X = un && un.act, pre = D.pre || ''; if (X) for (const k of ['idle', 'walk']) { const a = X[pre + k] || (k === 'walk' && X[pre + 'run']); if (a) X[k] = a; } return AM.add(u, p[0], p[1], { name: nm(id), pid: id, role: 'partner', pt: id, R: wet ? 50 : 420, roam: wet ? 0 : 1, spd: 0.62, r: D.ratio || 1, hold: false, alpha: 0, _fa: 0, flp: !!D.flip !== (id === 'ibaraki'), t: 120 + Math.random() * 200 }); }).then(n => { adding--; if (!n) return; if (SC.id !== me || !out(id) || mine.some(q => q.pt === id) || GF) { AM.remove(n); return; } n.onTalk = () => talk(id); n.bt = G.t + 200 + Math.random() * 400; mine.push(n); }, () => { adding--; }); }
  function sync() { const id = SC.id, city = id === 'hub_city', shr = id === 'hub_shrine'; if (sid !== id) { sid = id; mine = []; } if (!city && !shr) return; if (mine.length) mine = mine.filter(n => AM.list.includes(n) || (G.DEF && G.DEF.on)); if (inEv() || SC.trans) { if (GF || tkOn()) for (const n of mine.slice()) rm(n.pt); return; } if (adding) return;
    const P = plan(), L = city ? P.C : P.S; for (const n of mine.slice()) if (!out(n.pt) || (!L.includes(n.pt) && !n.chat && Math.hypot(n.x - H.x, n.y - H.y) > 700)) rm(n.pt); for (const i of L) if (!mine.some(n => n.pt === i) && mine.length < 3) put(i, city);
    for (const n of mine) { const mid = 'stay_' + n.pt, M = G.HUB && G.HUB.marks, has = M && M.find(m => m.id === mid), on = news(n.pt) && !n.chat; if (M && on && !has) M.push({ id: mid, n, get x() { return n.x; }, set x(v) {}, get y() { return n.y; }, set y(v) {}, label: n.name, pid: n.pt, kind: 'talk', main: false, lh: 1.2, run: () => talk(n.pt) }); else if (has && !on) G.HUB.marks = M.filter(m => m !== has); }
    /* 跟在身邊的夥伴也會想找你：信物那一晚 */
    if (shr && G.HUB && G.HUB.marks) for (const id of slots()) { if (!id) continue; const mid = 'stay_' + id, has = G.HUB.marks.find(m => m.id === mid), on = keepOk(id), q = () => PY.list.find(P => P.id === id); if (on && !has && q()) G.HUB.marks.push({ id: mid, get x() { const P = q(); return P ? P.x : -9999; }, set x(v) {}, get y() { const P = q(); return P ? P.y : -9999; }, set y(v) {}, label: nm(id), pid: id, kind: 'talk', main: false, lh: 1.2, run: () => keepTalk(id) }); else if (has && !on) G.HUB.marks = G.HUB.marks.filter(m => m !== has); } }
  HT.at = id => mine.some(n => n.pt === id);
  /* ---------- 城裡自己說的話（泡泡） ---------- */
  const SAID = {}, fresh = (L, f) => { const A = L.filter(f), B = A.filter(r => !(G.t - (SAID[r[r.length - 1]] || -1e9) < 36000)); return B.length ? B : A; };
  const fit = (r, o) => AM.inP(r[o + 2], r[o + 3]) && G.TEXT.tw(r[o], r[o + 1]);
  function mono() { for (const n of mine) { if (G.t < n.bt || n.chat || n.st === 'talk' || n.st === 'meet' || G.DLG.active()) continue; n.bt = G.t + 700 + Math.random() * 700; if (SC.id !== 'hub_city' || Math.hypot(n.x - H.x, (n.y - H.y) * 1.3) > 520) continue; const L = fresh((G.TEXT.L.b || []).filter(r => r[0] === n.pt), r => fit(r, 1)), w = L.filter(r => r[1] !== 'any' || r[2] !== 'any'), A = w.length && Math.random() < 0.5 ? w : L; if (!A.length) continue; const r = pick(A); if (AM.bubble(n, r[5], 130 + r[5].length * 8) !== false) SAID[r[5]] = G.t; return; } }
  /* ---------- 說話 ---------- */
  const nextSit = id => { const h = TL(), L = h && h.sit[id], c = cd(id), r = L && L[c.si | 0]; return r && AM.P() >= r.p ? r : null; };
  const echoOf = id => { const T = HT.T && HT.T.echo; if (!T) return null; return T.find(e => { if (F()['he_' + e.id] || !Q.isDone(e.q)) return false; const q = Q.by[e.q]; if (!q || q.heart !== id) return false; try { return !!e.ok(); } catch (x) { return false; } }) || null; };
  const lines = L => L.map(([w, t]) => say(w === 'ibaraki' ? '茨木' : w, t));
  function greet(id) { const h = TL(), c = cd(id), l = lvOf(id); if (l > (c.wl || 1)) { c.wl = l; G.SAVE.markDirty(); const s = l < 4 && h.up[id] && h.up[id][l]; if (typeof s === 'string') return s; }
    if (SC.id === 'hub_city') { const L = fresh((G.TEXT.L.b || []).filter(r => r[0] === id), r => fit(r, 1)); if (L.length) { const r = pick(L); SAID[r[5]] = G.t; return r[5]; } }
    const old = t => G.t - (SAID[t] || -1e9) < 36000, A = h.hi[id].filter(r => fit(r, 0) && !old(r[4])), w = A.filter(r => r[0] !== 'any' || r[1] !== 'any'), B = w.length && Math.random() < 0.6 ? w : A, t = B.length ? pick(B)[4] : ag(id); SAID[t] = G.t; return t; }
  const ag = id => { const L = TL().again[id]; return L.slice().sort((a, b) => (SAID[a] || -1e9) - (SAID[b] || -1e9))[0]; };   /* 說過的排後面：不會連續講同一句 */
  const LIKE = { shiro: 'daifuku', hayate: 'konpeito', kuzuha: 'mitarashi', ibaraki: 'amazake', shion: 'kuzuyu', yorimitsu: 'genmaicha', takemikazuchi: 'hojicha', enno: 'dango' };
  const teas = () => { const I = (G.RPG.d().itm) || {}; return ((G.SHOP2 && G.SHOP2.TEA) || []).filter(t => I['tea_' + t.k] > 0); };
  function talk(id, hello) { const n = mine.find(q => q.pt === id); if (!TL() || G.DLG.active()) return; if (!hello && keepOk(id) && !(G.t - (KW[id] || -1e9) < 3600)) return keepTalk(id); if (n) { n.chat = true; n.st = 'idle'; AM.bubs = AM.bubs.filter(b => b.n !== n); if (AM.conv && (AM.conv.a === n || AM.conv.b === n)) AM.conv = null; n.face = H.x < n.x ? -1 : 1; }
    const end = () => { if (n) { n.chat = false; n.t = 160; } }, go = f => [act(() => G.STORY.later(2, f))], c = cd(id), C = [{ label: '聊一會兒', then: go(() => sit(id)) }]; if (Date.now() - (c.gt || 0) > 12e5 && teas().length) C.push({ label: '給你這個', then: go(() => gift(id)) });
    if (PY.sparDo && !PY.data(id).prac) C.push({ label: '切磋', then: go(() => PY.sparDo(id)) }); C.push({ label: '一起走吧', then: go(() => join(id)) }, { label: '再見', then: [] }); G.DLG.start([say(id === 'ibaraki' ? '茨木' : id, hello || greet(id)), { choice: C }], end); }
  HT.stayTalk = (id, hello) => talk(id, hello);
  /* ---------- 信物：第 5 段，只有一次的晚上；東西之後一直放在神社（台詞在 talk.json 的 h.keep） ----------
   * KP：at 放的位置、wk 寬（幾個人）、h 主角站的地方、p 夥伴站的地方、gl＝晚上會亮 */
  const KP = { shiro: { at: [122, 474], wk: 0.45, h: [150, 502], p: [232, 508] }, kuzuha: { at: [236, 374], wk: 0.45, h: [268, 414], p: [314, 404] }, takemikazuchi: { at: [186, 414], wk: 0.4, h: [224, 448], p: [290, 442], gl: 1 }, shion: { at: [322, 366], wk: 0.7, h: [366, 380], p: [284, 388] },
    yorimitsu: { at: [694, 398], wk: 0.3, h: [652, 416], p: [604, 408] }, enno: { at: [1000, 398], wk: 0.4, h: [956, 418], p: [1050, 414] }, ibaraki: { at: [560, 540], wk: 0.35, h: [606, 552], p: [660, 544] }, hayate: { at: [640, 558], wk: 0.5, h: [596, 566], p: [696, 560] } };
  const KL = id => TL() && TL().keep && TL().keep[id], spk = id => (id === 'ibaraki' ? '茨木' : id), nightNow = () => !!(G.MAPFX && G.MAPFX.isNight && G.MAPFX.isNight());
  const keepOk = id => lvOf(id) >= 5 && PY.joined(id) && !F()['keep_' + id] && !!KL(id) && !!KP[id] && !bye() && !tkOn() && !!G.QSTAGE && SC.id === 'hub_shrine' && !(G.STORY.boss && G.STORY.boss());
  const ksrc = id => 'a/p/objs/obj_keep_' + id + '.webp';
  /* 擺好的信物：每次進神社補上；走近才顯示名字，點一下看一看 */
  function keepPut(id) { const k = KP[id], src = ksrc(id), key = 'zs_' + src.replace(/\W/g, '_'); G.ASSET.img(key, src).catch(() => {}); const n = { qsimg: key, x: k.at[0], y: k.at[1], wk: k.wk, base: 1, face: 1, name: '', deco: 1, hold: true, keep: 1, _qsKeep: 1, _keepsake: id }; G.NPC.push(n); return n; }
  let lookI = {}; function keepSync() { if (SC.id !== 'hub_shrine' || SC.trans || !TL()) return; for (const id of IDS) { if (!F()['keep_' + id] || !KP[id]) continue; if (!G.NPC.some(n => n._keepsake === id)) keepPut(id); const M = G.HUB && G.HUB.marks, mid = 'keep_' + id; if (!M || M.some(m => m.id === mid) || (G.QSTAGE && G.QSTAGE.Z)) continue;
      const k = KP[id], far = () => Math.hypot(H.x - k.h[0], (H.y - k.h[1]) * 1.4) > 74; M.push({ id: mid, x: k.at[0], y: k.at[1], hit: k.h, label: KL(id).n, kind: 'look', main: false, _obj: 1, get noTag() { return far(); }, run: () => { const D = KL(id), i = lookI[id] | 0; lookI[id] = i + 1; const L = (bye() && !slots().includes(id) ? [D.bye] : []).concat(D.look); G.DLG.start([G.FN.nar(L[i % L.length])]); } }); } }
  /* 晚上會亮的那一顆 */
  const glow = () => (SC.id === 'hub_shrine' && F().keep_takemikazuchi && nightNow() ? [{ x: KP.takemikazuchi.at[0], y: KP.takemikazuchi.at[1], h: 0.18, r: 62, a: 0.5 + 0.18 * Math.sin(G.t * 0.045), c: '150,200,255' }] : []);
  if (G.MAPFX && G.MAPFX.glow) G.MAPFX.glow.push(glow);
  function keepNight(id) { const k = KP[id], D = KL(id); G.QSTAGE.scene({ quiet: true }, S => { let st = null, item = null, back = null; const few = IDS.some(i => !PY.joined(i)), L = []; { let skip = 0; for (const r of D.L) { if (r[0] === '@few') skip = few ? 0 : 1; else if (r[0] === '@end') skip = 0; else if (!skip) L.push(r); } }
      const go = i => { let j = i; const B = []; while (j < L.length && L[j][0] !== '@put') B.push(L[j++]); const nx = () => (j < L.length ? put(() => go(j + 1)) : end()); B.length ? S.say(B.map(([w, t]) => (w ? say(w === 'ibaraki' ? '茨木' : w, t) : G.FN.nar(t))), nx) : nx(); };
      const put = cb => S.me(k.at[0] + (k.h[0] - k.at[0]) * 0.72, k.at[1] + (k.h[1] - k.at[1]) * 0.9, () => { H.face = Math.sign(k.at[0] - H.x) || 1; S.later(14, () => { item = S.prop(ksrc(id), k.at[0], k.at[1], { wk: k.wk, small: 1, a: 0 }); let a = 0; const f = S.every(() => { a += 1 / 24; item.a = Math.min(1, a); item.bob = -7 * Math.max(0, 1 - a); if (a >= 1) { S.off(f); item.bob = 0; if (id === 'takemikazuchi') F().keep_takemikazuchi = 1; S.later(26, () => S.me(k.h[0], k.h[1], () => { H.face = Math.sign(k.p[0] - H.x) || 1; S.later(8, cb); })); } }); }); });
      const end = () => { F()['keep_' + id] = 1; G.SAVE.markDirty(); S.later(30, () => S.fade(() => { S.cam(); back && back(); if (st && st.n) S.drop(st.n); }, () => { S.end(); keepSync(); })); };
      S.fade(() => { if (G.MAPFX && G.MAPFX.go) G.MAPFX.go('n'); back = S.alone(); const h = SC.snap(k.h[0], k.h[1], 'walk', 60) || k.h, p = SC.snap(k.p[0], k.p[1], 'walk', 60) || k.p; H.x = h[0]; H.y = h[1]; H.face = Math.sign(p[0] - h[0]) || 1; H.st = 'idle'; st = S.star(nm(id), p[0], p[1], { face: Math.sign(h[0] - p[0]) || -1, pid: id }); S.cam((h[0] + p[0]) / 2, h[1] - 20); if (SC.snapCam) SC.snapCam(); }, () => S.later(30, () => go(0))); }); }
  function keepTalk(id) { const D = KL(id), n = mine.find(q => q.pt === id), nt = nightNow(), end = () => { if (n) { n.chat = false; n.t = 160; } }; if (n) { n.chat = true; n.st = 'idle'; n.face = H.x < n.x ? -1 : 1; }
    G.DLG.start([say(spk(id), nt ? D.now : D.inv), { choice: [{ label: nt ? '好，走吧' : '好，晚上見', then: [act(() => G.STORY.later(2, () => keepNight(id)))] }, { label: '晚一點再說', then: [act(() => { KW[id] = G.t; })] }] }], end); }
  const KW = {}; HT.keep = { ok: keepOk, night: keepNight, sync: keepSync, KP };
  const AG = {}, HQ = {};
  function sit(id) { const n = mine.find(q => q.pt === id), c = cd(id), end = k => () => { if (n) { n.chat = false; n.t = 200; } HT.warm(id, k); }; if (n) n.chat = true;
    if (HT.state(id) === 1 && !(G.t - (HQ[id] || -1e9) < 14400) && HT.talk(id)) { HQ[id] = G.t; if (n) n.chat = false; return; }   /* 心事：說過「晚點再說」就先聊別的，過一陣子才再提 */ const e = echoOf(id); if (e) { F()['he_' + e.id] = true; G.DLG.start(e.L(), end(3)); return; }
    const r = nextSit(id); if (r) { c.si = (c.si | 0) + 1; G.SAVE.markDirty(); G.DLG.start(lines(r.L), end(3)); return; } const first = !(G.t - (AG[id] || -1e9) < 28800); AG[id] = G.t; const t = ag(id); SAID[t] = G.t; G.DLG.start([say(id === 'ibaraki' ? '茨木' : id, t)], end(first ? 1 : 0)); }
  function gift(id) { const n = mine.find(q => q.pt === id), T = teas(); if (!T.length) return; if (n) n.chat = true; const like = LIKE[id]; T.sort((a, b) => (b.k === like) - (a.k === like));
    G.DLG.start([{ choice: T.slice(0, 5).map(t => ({ label: t.n, then: [act(() => { const c = cd(id), ok = t.k === like; G.ITEMS.add('tea_' + t.k, -1); c.gt = Date.now(); HT.warm(id, ok ? 4 : 2); G.STORY.later(2, () => G.DLG.start([say(id === 'ibaraki' ? '茨木' : id, pick(TL().gift[id][ok ? 'like' : 'ok']))], () => { if (n) n.chat = false; })); })] })).concat([{ label: '算了', then: [] }]) }], () => { if (n) n.chat = false; }); }
  function join(id) { const s = slots(), e = s.slice(0, 2).indexOf(null), set = i => { const n = mine.find(q => q.pt === id), p = n && [n.x, n.y]; rm(id); PY.setSlot(i, id); F()['post_back_' + id] = 1; G.SAVE.markDirty(); const P = PY.list.find(q => q.id === id); if (P && p) { P.x = p[0]; P.y = p[1]; } G.UI.toast(nm(id) + ' 一起走'); }; if (e >= 0) return set(e);
    G.DLG.start([{ choice: s.slice(0, 2).map((o, i) => ({ label: '換下' + nm(o), then: [act(() => set(i))] })).concat([{ label: '算了', then: [] }]) }]); }
  /* ---------- 休息：跟誰一起吃 ---------- */
  let MB = null; const mealOk = id => MB && MB.id === id && G.t < MB.t;
  HT.meal = go => { const h = TL(); if (!h || tkOn() || !(SC.id === 'hub_shrine' || SC.id === 'hub_city')) return false; const L = slots().filter(Boolean).filter(i => PY.joined(i) && h.meal[i]).concat(mine.map(n => n.pt)).filter((a, i, A) => A.indexOf(a) === i).slice(0, 5); if (!L.length) return false;
    G.DLG.start([{ choice: L.map(i => ({ label: '跟' + nm(i) + '一起吃', then: [act(() => G.STORY.later(2, () => G.DLG.start(lines(pick(h.meal[i])), () => { MB = { id: i, t: G.t + 36000 }; HT.warm(i, 2); go(); })))] })).concat([{ label: '自己休息', then: [act(() => G.STORY.later(2, go))] }, { label: '算了', then: [] }]) }]); return true; };
  /* ---------- 變熟的好處、守城戰的傷害 ---------- */
  const d0 = PY.dmg; PY.dmg = function (P, e, mult, o) { if (P && !tkOn()) { const l = lvOf(P.id), ch = o && o.ch; mult *= (P.gst ? 0.5 : 1) * (l >= 5 ? 1.05 : 1) * (ch === 'smallCombo' ? (l >= 4 ? 1.06 : l >= 2 ? 1.03 : 1) : 1) * (mealOk(P.id) ? 1.05 : 1); const k0 = P.link || 0, r = d0.call(this, P, e, mult, o); if (l >= 3 && P.link > k0) P.link = Math.min(100, P.link + (P.link - k0) * 0.05); return r; } return d0.apply(this, arguments); };
  let low = 0; const shout = () => { if (!(H.hp > 0) || H.hp > H.hpMax * 0.3 || G.t < low || tkOn() || !TL()) return; const P = PY.list.find(q => q.st !== 'down' && !q.gst && lvOf(q.id) >= 4); if (!P) return; low = G.t + 10800; const s = (TL().up[P.id] || {})[4]; if (s && G.BANTER) G.BANTER.say(P.id, s, true); P.taunt = Math.max(P.taunt || 0, 240); };
  if (G.BOSS) { const be = G.BOSS.onEnd; G.BOSS.onEnd = function (enc) { const r = be && be.apply(this, arguments); if (!tkOn()) for (const P of PY.list) if (!P.gst) HT.warm(P.id, 1); return r; }; }
  /* ---------- 神社的守城戰：留守的夥伴一起打 ---------- */
  let GF = null; const POST = [[640, 560], [930, 560], [780, 690]];
  /* 有營地要守的時候，夥伴站在敵人來的路上（圈子外面），不站在圈子裡把敵人引進來 */
  const posts = o => { const g = o && o.guard, F = (o && o.from) || []; if (!g || !(g.r > 0) || !F.length) return POST; return POST.map((d, i) => { const f = F[i % F.length], dx = f[0] - g.x, dy = (f[1] - g.y) * 1.5, l = Math.hypot(dx, dy) || 1, R = g.r + 80, x = g.x + dx / l * R, y = g.y + dy / l * R / 1.5, q = SC.snap && SC.snap(x, y, 'walk', 60); return q ? [q[0], q[1]] : [x, y]; }); };
  function guard(o) { if (GF || tkOn()) return 0; const PS = posts(o); const L = plan().S.concat(order().filter(out)).filter((a, i, A) => A.indexOf(a) === i && !bye()).slice(0, 3); GF = { L, t: G.t }; const P0 = {}; for (const n of mine) P0[n.pt] = [n.x, n.y]; for (const n of mine.slice()) rm(n.pt);
    PY.guests = L.map((id, i) => ({ id, x: PS[i][0], y: PS[i][1], at: P0[id] })); PY.sync(); return L.length; }
  /* 敵人闖進營地的圈子：離得最近的留守夥伴回頭打牠，一隻配一個人 */
  function rescue() { const f = G.HW && G.HW.fight, g = f && f.guard; if (!g || !(g.r > 0)) return; const IN = e => Math.hypot(e.x - g.x, (e.y - g.y) * 1.5) < g.r + 20, ok = e => e && e.hp > 0 && e.st !== 'dead' && !(e.delay > 0), L = G.E.filter(e => e.hwq && ok(e) && IN(e)); if (!L.length) return;
    const Q9 = PY.list.filter(P => P.gst && P.st !== 'down'), busy = Q9.filter(P => ok(P.tg) && L.includes(P.tg)), left = L.filter(e => !busy.some(P => P.tg === e)); for (const P of Q9.filter(P => !busy.includes(P))) { const e = (left.length ? left : L).slice().sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y))[0]; P.tg = e; const i = left.indexOf(e); if (i >= 0) left.splice(i, 1); } }
  function guardEnd() { if (!GF) return; GF = null; PY.guests = null; PY.sync(); }
  /* 敵人：人數 ×1.35，每多一位夥伴再 +0.2；分批湧上來；最後一波多一隻精英 */
  HT.shrineFight = o => { const g = guard(o) || (GF ? GF.L.length : 0), k = 1.35 + 0.2 * g; o = Object.assign({}, o); o.dr = 0.03 / k;   /* 敵人變多、同時在場的也變多，每隻扣的耐久照比例變少 */ o.cap = Math.min(13, 9 + g); o.waves = o.waves.map((w, i, A) => Object.assign({}, w, { n: Math.round(w.n * k), batch: 2, gap: 200, hpK: w.hpK, atkK: 1.1, els: (w.els || []).concat(i === A.length - 1 && w.eliteT ? [[o.el2 || '先鋒', w.t[w.t.length - 1], 3]] : []) })); for (const w of o.waves) if (!w.els.length) delete w.els; return o; };
  HT.guardOn = guard; HT.shrineGuard = o => { const g = bye() ? 0 : Math.min(3, order().filter(out).length); return Object.assign({}, o, { maxN: (o.maxN || 5) + 2 + g, every: Math.round((o.every || 480) * 0.68), dur: (o.dur || 40) + 12, el2: 1 }); };
  const fighting = () => (G.HW && G.HW.fight && G.HW.fight.map === 'hub_shrine') || (G.QSTAGE && G.QSTAGE.ritOn && G.QSTAGE.ritOn());
  /* ---------- 每格 ---------- */
  const st0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st0(); try { if (GF && (SC.id !== 'hub_shrine' || (G.t - GF.t > 90 && !fighting()))) guardEnd(); if (GF && G.t % 20 === 7) rescue(); if (G.t % 30 === 11 && G.mode === 'play' && !G.DLG.active()) { sync(); keepSync(); mono(); shout(); } } catch (x) { console.warn('stay', x); } };
  G.STAY = { plan, talk, sit, gift, join, sync, get mine() { return mine; }, get GF() { return GF; }, lvOf, nextSit, AT };
}));
