/* ==========================================================================
 * 神諭之地 重製版 — 53_quest.js
 * 版本    : r3.868.0  (2026-12-30)　晚上：真的燈光與影子、招式照亮四周；休息切換白天晚上、店家打烊、三個夜攤；立體模型感預設開啟
 * 舊版    : r3.867.0  (2026-12-30)　人物站位、名牌與對話修正；21 位居民換新圖（頭身比例修正，阿紺、平八的娘、阿鈴、阿春、權太、小太郎、小六改用自己的圖，小六加半身像）；神木大小；外傳隊友台詞；測試頁新增立體模型感開關（預設關）
 * 舊版    : r3.864.0  (2026-12-29)　分層地圖的房子釘在著地線（不再漂移）、只有主角被擋住才透明；荒廢的拜殿不再站人；小雪不掛名牌；掉落物名牌不再上下跳；刪掉沒用到的舊圖
 * 舊版    : r3.860.0  (2026-12-29)　第 1 章新鏡頭（遠近自然縮放，走路、劇情、頭目戰同一套）；78 張地圖改好懂的名字，台詞、任務、天下爭霸據點一起改；章末由小雪帶你一起回神社、直接接後山封印檢查；披肩、古錢當場說
 * 舊版    : r3.858.0  (2026-12-28)　第 11 章照新順序（分藥、送亡魂、小雪失蹤、後山遺物、下黃泉）；漲潮重做、避潮台用得到；奪回兩岸城改 8 波；潮汐祭重做；同一張圖一次只打一件；說話與打鬥的人原地交接、同一人不再站兩個；普攻漏傷害補回；轉生後外傳不再直接開
 * 舊版    : r3.857.0  (2026-12-28)　修正對話重複播兩次、任務一次跳兩步；對話中同一個人不再站兩個；月夜城合戰第二波可以打完
 * 變更    : r3.12.0 任務互動修正：任務 NPC（路人單位）被點到時直接執行任務對話（原本會變成路人閒聊）；
 *           頭上記號＝委託「！」／對話目標「？」，主線金、支線藍；同一位置多個任務只顯示並觸發最優先的一個（主線＞支線）；
 *           Q.busy(x,y)：該處有任務互動點（給劇情腳本讓位用）。互動點自動錯開（與其他互動點／設施距離 ≥ 64px），記號跟著 NPC 移動。
 * 變更    : r3.11.1 跨章導引改指向祈願石（兼歸城）。
 * 變更    : r3.11.0 新增。任務引擎（主線／支線／頭目委託）：
 *           ・步驟：talk 找人｜look 調查｜goto 抵達｜kill 討伐｜hold 守點｜gather 收集｜escort 護送｜choice 抉擇｜cut 進圖劇情
 *           ・任務 NPC 依步驟自動出現在指定地圖（沿用路人單位 G.AMB），頭上「！」＝可接、「…」＝進行中
 *           ・下一步導引：同圖指向目標；同章跨圖指向出口；跨章指向歸城石／渡口（由 52_hub 的 goal 接手）
 *           ・封印門：章節頭目圖在主線完成前不出頭目，點門顯示還缺什麼
 *           ・選單「任務」頁：主線／支線／委託、步驟、地點、獎勵
 * 依賴    : 52_hub（章節、歸城石）、18_world、20_npc（G.AMB）、05_dialog、07_rpg。
 * 存檔    : save.qs[id] = { s: 步驟, k: 計數, done }；save.qc[key] = 抉擇結果。
 * ========================================================================== */
'use strict';
(function () {
  const F = () => G.SAVE.data.flags, SV = () => G.SAVE.data, SC = G.SC, HUB = G.HUB, WD = G.WORLD;
  const say = (who, text) => ({ who, text }), act = fn => ({ do: fn });
  const Q = G.QST = { L: [], by: {}, marks: [], spawned: {}, bossMod: {} };
  const st = id => (SV().qs = SV().qs || {})[id];
  const qc = () => (SV().qc = SV().qc || {});
  Q.choice = k => qc()[k];
  Q.setChoice = (k, v) => { qc()[k] = v; G.SAVE.markDirty(); };   /* r3.847.0：演出中的選擇 */
  Q.say = say; Q.act = act;
  const nm = id => (G.D.scenes[id] || {}).name || id;
  const pidFill = o => { if (o && o.name && !('pid' in o) && G.ID && G.ID.NM[o.name]) o.pid = G.ID.NM[o.name]; };   /* r3.307.4：用表格產生的委託（104 等）沒寫人物編號 → 依名字補上 */
  Q.pidAll = () => { for (const q of Q.L) { pidFill(q.giver); for (const s of q.steps || []) pidFill(s); } };   /* 後來才插進來的步驟（151 等）：進圖時補 */
  Q.extra = Q.extra || [];   /* r3.743.0：不走任務系統的進行中委託（道場稽古掛札、劍豪傳聞）：[{ kind, title, text, map }]，任務頁（107）一起列 */
  /* q.p12 = { title, desc }：決戰打完以後才接的，名稱、說明換一套（做過的照原本） */
  Q.add = function (q) { if (q.p12) for (const k of ['title', 'desc']) if (q.p12[k]) { const v = q[k], v2 = q.p12[k]; Object.defineProperty(q, k, { get: () => (Q.P12() && !Q.isDone(q.id) ? v2 : v), enumerable: true, configurable: true }); } q.steps = q.steps || []; q.steps.forEach((s, i) => { if (s && s._si === undefined) s._si = i; pidFill(s); }); pidFill(q.giver); Q.L.push(q); Q.by[q.id] = q; return q; };   /* r3.266.0：_si＝步驟原本的位置。之後各模組插入新步驟（試刀、推理、護送…）時，a/text 的 cN_mM:sK 台詞仍對回原本那一步，不會掛到插進來的步驟上 */
  Q.state = id => st(id);
  Q.isDone = id => !!(st(id) && st(id).done);
  /* r3.767.0：這張圖有沒有任務在進行（主線、支線、委託的目前步驟在這張圖，或這張圖上還有沒播的走近劇情）。世界事件、世界頭目、劍豪都會避開 */
  Q.mapBusy = id => { for (const q of Q.L) { const s = st(q.id); if (!s || s.done) continue; const c = q.steps[s.s]; if (c && c.map === id) return true; } if (G.CAMP && G.CAMP.waits(id)) return true;   /* 攻寨報信的人在這張圖等 */
    return id === SC.id && Q.marks.some(m => m.near && !m.fired && !m.dead); };
  Q.P12 = () => !!SV().flags.gameClear;   /* 這一輪的決戰打完、結局看過了（轉生會清掉） */
  Q.active = id => { const s = st(id); return !!(s && !s.done); };
  const avail = q => !st(q.id) && (!q.ch || HUB.open(q.ch) || q.ch <= HUB.cur()) && (!q.after || [].concat(q.after).every(Q.isDone)) && (!q.need || q.need());
  Q.avail = avail;   /* r3.215.0：給任務頁「可接」用 */
  function start(q) { let s0 = 0; while (s0 < q.steps.length - 1 && q.steps[s0].skip && q.steps[s0].skip()) s0++; SV().qs[q.id] = q.mig ? { s: s0, k: 0, v: q.mig.v } : { s: s0, k: 0 };   /* r3.283.0：第一步也能 skip */ G.SAVE.markDirty(); if (q.silent && q.main && q.ch <= 12) G.UI.toast('主線　' + q.title);   /* r3.510.2：後日談這類安靜開始的本傳主線，至少提示一下 */ if (!q.silent) G.UI.banner((q.main ? '主線　' : q.boss ? '委託　' : '支線　') + q.title, q.desc || ''); enterStep(q); }
  /* r3.843.0：任務步驟改版——q.mig = { v 版本, m: [舊的第 0 步 → 新的第幾步, …] }：玩到一半的舊存檔換到對應的位置，做過的不用重做 */
  Q.fixOld = () => { const qs = SV().qs || {}; for (const id in qs) { const s = qs[id], q = Q.by[id]; if (!s || s.done || !q || !q.mig || (s.v || 0) >= q.mig.v) continue; const n = q.mig.m[s.s]; s.s = n === undefined ? Math.max(0, Math.min(s.s, q.steps.length - 1)) : n; s.k = 0; delete s.got; s.v = q.mig.v; G.SAVE.markDirty(); } };
  /* r3.843.0：台詞小工具——攤平、執行函式、照條件過濾（{ cond:{party:'shiro'} } 那位沒同行就不說） */
  Q.Lx = (...a) => () => { const out = [], f = x => { if (!x) return; if (Array.isArray(x)) return x.forEach(f); if (typeof x === 'function') return f(x()); if (x.cond && G.TEXT && !G.TEXT.ok(x.cond)) return; out.push(x); }; f(a); return out; };
  Q.ifp = (id, text) => ({ who: id, text, cond: { party: id } });
  /* r3.843.0：演出步驟拿自己的台詞（文字檔的 cN_mM:sK 對 _si === K 的步驟） */
  Q.sl = (q, si) => { const t = q.steps.find(x => x && x._si === si); return t && t.lines || []; };
  Q.more = [];   /* r3.843.0：別的系統（356 任務現場）自己的標記，重建時一起放回來 */
  Q.start = id => { const q = Q.by[id]; if (q && !st(id)) { st(id) || (SV().qs = SV().qs || {}); start(q); } };
  /* r3.400.0：章節等級上限＝該章地圖的最高等級 */
  const capOf = c => { try { if (!c || !HUB.ids) return 0; let m = 0; for (const id of HUB.ids(c) || []) { const v = (WD.meta && WD.meta[id] && WD.meta[id].lv) || (G.D.scenes[id] && G.D.scenes[id].lv) || 0; if (v > m) m = v; } return m; } catch (x) { return 0; } };
  function reward(q) { const r = q.reward || {}, R = G.RPG, d = R.d(); const out = [];
    /* r3.55.0：獎勵依主角等級補正——錢／經驗設下限；裝備的階級跟主角等級、品質主線≥稀品／支線≥精品、附詞綴與本區套裝 */
    const lv = Math.max(1, d.lv), gold = Math.max(r.gold || 0, r.gold || r.exp || r.item ? Math.round((20 + lv * 8) * (q.main ? 8 : 5)) : 0), exp0 = Math.max(r.exp || 0, r.exp || r.gold || r.item ? Math.round(R.need(lv) * (q.main ? 0.35 : 0.15)) : 0), cap = capOf(q.ch), exp = cap && lv > cap ? Math.round(exp0 * 0.5) : exp0;   /* r3.400.0：任務經驗 70%／30% → 35%／15%；等級高過該章上限再減半 */   /* r3.225.0：任務經驗改成「升一級所需」的 70%（主線）／30%（支線），照主線走就跟得上地圖等級 */
    if (gold) { d.gold += gold; out.push('錢 +' + gold); } if (exp) { R.gainExp(exp); out.push('經驗 +' + exp); }
    if (r.item) { const slot = Math.floor(r.item[0] / 16), tier = Math.max(0, Math.min(7, Math.floor((lv - 1) / 5))), tid = slot * 16 + tier * 2 + (r.item[0] % 2);
      const qq = Math.min(5, Math.max(r.item[1] || 1, q.main ? 3 : 2) + (q.main && Math.random() < 0.25 ? 1 : 0)), keys = Object.keys(R.AFF), aff = [], fa = (typeof r.aff === 'function' ? r.aff() : r.aff) || [];   /* r3.849.0：aff＝指定前幾條詞綴 */
      for (let i = 0; i < R.QUAL[qq].aff; i++) { const k = fa[i] || keys[Math.floor(Math.random() * keys.length)]; aff.push([k, R.affVal(k, lv)]); }   /* r3.506.0：±25% */
      const set = qq >= 3 && R.setHere ? R.setHere() : null, it = R.make(tid, qq, lv, aff, set); if (R.addItem(it)) out.push(R.QUAL[it.q].n + '・' + R.name(it)); }
    if (r.mat) for (const k in r.mat) { d.mats[k] = (d.mats[k] || 0) + r.mat[k]; }
    if (r.mat) out.push('素材'); return out.join('　'); }
  function finish(q) { const s = st(q.id); s.done = 1; s.t = Date.now(); G.SAVE.markDirty(); G.SAVE.flush();
    const rw = reward(q); if (q.silent && q.postBoss) { if (rw) G.UI.toast(rw); } else G.UI.banner((q.main ? '主線完成　' : '任務完成　') + q.title, rw); q.done && q.done(); refresh(); }   // r3.263.0：後日談結束不跳「主線完成」（接著是封印檢查與「第X章 完」）
  function next(q) { const s = st(q.id); s.s++; while (s.s < q.steps.length && q.steps[s.s].skip && q.steps[s.s].skip()) s.s++; s.k = 0; delete s.got;   /* r3.843.0：連續兩步都是找東西時，不會把上一步找過的帶過來 */   // r3.130.0：步驟可設 skip()（跨章抉擇省略）
    G.SAVE.markDirty(); if (s.s >= q.steps.length) finish(q); else { enterStep(q); refresh(); if (G.QFLOW) G.QFLOW(q); } }   /* r3.411.0：下一步在別張圖 → 問要不要直接前往（260） */
  Q.close = id => { const q = Q.by[id]; if (!q || Q.isDone(id)) return; SV().qs[id] = { s: q.steps.length, k: 0, done: 1, h: 1, t: Date.now() }; const rw = reward(q); if (rw) G.UI.toast(rw); q.done && q.done(); G.SAVE.markDirty(); };   /* 併進主線的支線（第 11 章的亡魂、遺物）：主線做到那裡就算做完 */
  Q.next = id => { const q = Q.by[id]; if (q && Q.active(id)) next(q); };
  const cur = q => { const s = st(q.id); return s && !s.done ? q.steps[s.s] : null; };
  Q.cur = id => cur(Q.by[id]);
  /* 劇情夥伴加入：旗標＋名冊資料＋上場欄（招募點數由 51_party_grow 的 earned 計算） */
  const PN = { hayate: '颯', kuzuha: '葛葉', ibaraki: '茨木童子', shion: '汐音' };
  Q.join = function (id) { const f = F(); if (f['join_' + id]) return; f['join_' + id] = 1; const d = G.RPG.d(); d.comp = d.comp || {}; d.comp[id] = d.comp[id] || { lv: Math.max(1, d.lv - 2), exp: 0 };
    if (G.PARTY && G.PARTY.onJoin) G.PARTY.onJoin(id); G.SAVE.markDirty(); G.UI.banner((PN[id] || id) + '　加入了隊伍', ''); };
  function refresh() { if (SC.id) { build(); if (HUB.marks) HUB.marks = HUB.marks.filter(m => !/^trip:/.test(m.id)); tripMarks(); } gk = ''; }

  /* ---------- 地圖上的任務物件 ---------- */
  function P(step, def) { const d = SC.def, n = d.nodes || {}; let p = step.at ? (Array.isArray(step.at) ? step.at : n[step.at]) : null; p = p || n.center || d.start || [d.w / 2, d.h * 0.66];
    const x = p[0] + (step.dx || 0), y = p[1] + (step.dy || 0), q = SC.snap ? SC.snap(x, y, 'open', 160) : null; return q || [x, y]; }
  /* 錯開：新互動點與既有互動點／設施（任務點、HUB 點、祈願石等）至少相距 64px；沿水平方向找空位 */
  function free(p) { const others = Q.marks.concat(HUB.marks ? HUB.marks.filter(m => !m.q) : [], G.NAV ? G.NAV.list : []), ok = q => others.every(o => !(o.x > -999) || Math.hypot(o.x - q[0], (o.y - q[1]) * 1.4) >= 64);
    if (ok(p)) return p; for (const d of [72, -72, 144, -144, 216, -216]) for (const dy of [0, 36, -36]) { const q = SC.snap ? SC.snap(p[0] + d, p[1] + dy, 'open', 40) : [p[0] + d, p[1] + dy]; if (q && ok(q)) return q; } return p; }
  /* 一張圖一次只演一件：進圖就自動開演的步驟（fn、帶台詞的抵達）排隊，一件演完隔一秒再開下一件。
   *   順序：玩家追蹤中的、剛點過的 → 主線 → 其他。AQ＝在等的，AR＝開演了還沒做完的。
   *   正在等玩家走動的現場戲，玩家改追另一件時先停著（356 的 PK），另一件演完再接回來；追人、護送、儀式這類停不下來的就等它做完。
   *   原本同一瞬間全部開演，後開的對話蓋掉前一段，前一場永遠等不到結束（礁灣的海賊＋汐音的母親互卡）。 */
  let AQ = [], AR = [], arT = -99, arI = 0;
  const arOk = r => r.map === SC.id && cur(r.q) === r.step, auto = (q, step, f) => { AQ.push({ q, step, f, map: SC.id, t: G.t }); };
  const arPr = x => (x.q.id === G.RPG.d().track || x.q.id === Q.tapQ ? 0 : x.q.main ? 1 : 2);
  function autoStep() { G.DLG.pump(); const n = AR.length; AQ = AQ.filter(arOk); AR = AR.filter(arOk); if (AR.length < n) arT = G.t; if (!AQ.length || SC.trans || (HUB && HUB.card) || G.DLG.active() || G.mode !== 'play') return;   /* 換場卡片還蓋著（三天後、天黑了…）：等卡片退掉才開演，不在黑畫面底下說話 */
    const S = G.QSTAGE, x = AQ.reduce((a, b) => (arPr(b) < arPr(a) ? b : a)), Z = S && S.Z, act = !!(S && (S.R || S.C || S.K || Z || S.PK.length)) || !!(G.HW && G.HW.fight), tn = !!(TN.cur && TN.cur.q !== x.q); if (G.t - x.t < 30) return;
    if (AR.length || act || tn) { arI = act ? 0 : arI + (G.E.some(e => e.hp > 0 && e.st !== 'dead' && !e.ally) ? 1 : 3); const sw = arPr(x) === 0 && Z && Z.o.q && Z.o.q !== x.q && S.canPark();
      /* 前一件什麼都沒在演就不一直擋著：三十秒讓位（場上有敵人算九十秒，可能正在打）；玩家追蹤的那件只等五秒（十五秒） */
      if (sw) S.park(); else if (act || arI < (arPr(x) === 0 ? 900 : 5400)) return; } else if (G.t - arT < 60) return;
    arI = 0; AQ.splice(AQ.indexOf(x), 1); x.t0 = G.t; AR.push(x); x.f(); }
  /* 同一張圖的打鬥排隊：任務出怪、守點、道場掛札、看板精英都先來登記，一次只開一件，打完（話也說完）隔三秒再開下一件。
   *   順序：主線 → 正在追蹤的 → 支線 → 道場劇情 → 道場掛札 → 看板精英（原本各自出怪，一進圖跑出二十幾隻）
   *   G.TURN(key, { pr() 順序, alive() 這件還沒做完, q 哪個任務, go() 輪到時做什麼 })：輪到了回傳 true。 */
  const TN = { cur: null, W: new Map(), t: -999, w: 0 };
  G.TURN = (key, o) => { if (TN.cur && TN.cur.key === key) return true; const w = TN.W.get(key); if (w) Object.assign(w, o); else TN.W.set(key, Object.assign({ key, map: SC.id }, o)); return false; };
  const qPr = q => (q.main ? 0 : q.id === G.RPG.d().track || q.id === Q.tapQ ? 1 : /^(dj_|kga_)/.test(q.id) ? 3 : 2);
  function turnStep() { for (const [k, o] of TN.W) if (o.map !== SC.id || !o.alive()) TN.W.delete(k); if (TN.cur && (TN.cur.map !== SC.id || !TN.cur.alive())) { TN.cur = null; TN.t = G.t; } if (G.DLG.active() || SC.trans || G.mode !== 'play') return;
    /* 看板的精英、掛札還沒去打，又接了任務：讓任務先 */
    if (TN.cur) { if (TN.cur.pr() < 4 || !TN.W.size) return; const p = TN.cur.pr(), up = [...TN.W.values()].some(o => o.pr() < p), hot = G.E.some(e => e.st !== 'dead' && e.hp > 0 && !e.ally && Math.hypot(e.x - G.H.x, e.y - G.H.y) < 420); if (!up || hot) { TN.w = 0; return; } if (++TN.w < 1200) return; TN.w = 0; TN.cur = null; }
    if (!TN.W.size || G.t - TN.t < 180) return; const o = [...TN.W.values()].reduce((a, b) => (b.pr() < a.pr() ? b : a)), S = G.QSTAGE, Z = S && S.Z, act = !!(S && (S.R || S.C || S.K || (Z && Z.o.q !== o.q))) || !!(G.HW && G.HW.fight) || !!(G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) || !!(G.KENGO && G.KENGO.on) || AR.some(r => r.q !== o.q); if (AQ.some(x => x.q !== o.q && qPr(x.q) <= o.pr())) return;   /* 有要先演的戲：演完再開打 */
    if (act) { if (Z && Z.o.q && Z.o.q !== o.q && o.pr() === 1 && S.canPark()) S.park(); else if (++TN.w < 5400 || S.R || S.C || S.K || (G.HW && G.HW.fight)) return; } TN.w = 0; TN.W.delete(o.key); TN.cur = o; if (o.go) o.go(); }
  Q.TN = TN;
  /* 這件在等哪一件做完（任務列、箭頭用） */
  Q.autoWait = q => { const tw = [...TN.W.values()].some(o => o.q === q); if (tw && TN.cur && TN.cur.q && TN.cur.q !== q) { const e = G.E.find(e => e.qid === TN.cur.q.id && e.st !== 'dead' && e.hp > 0); return { title: TN.cur.q.title, at: e ? { x: e.x, y: e.y } : null }; } if (!tw && !AQ.some(x => x.q === q)) return null; const S = G.QSTAGE, Z = S && S.Z, r = AR.find(x => x.q !== q) || (Z && Z.o.q && Z.o.q !== q ? { q: Z.o.q } : null); if (!r) return null; const m = Q.marks.find(k => k.q === r.q && k.x > -900), a = !m && S && S.aim(r.q); return { title: r.q.title, at: m || (a ? { x: a[0], y: a[1] } : null) }; };
  Q.AQ = () => ({ AQ, AR });
  const run = (lines, cb) => G.DLG.start(typeof lines === 'function' ? lines() : lines, cb);
  /* r3.18.3：沒有路人圖的委託人（頭目／夥伴）→ 用頭目／夥伴圖集的待機動作站在標記處 */
  const PU = id => () => { const D = G.PARTY && G.PARTY.DEF && G.PARTY.DEF[id]; return D ? D.unit({ id }) : null; };
  const STAT = { '鎌鼬長兄': ['b_kama', 1.15, 'kama1_idle_left3q', -1], '小鼬': ['b_kama', 0.55, 'kama1_idle_left3q', -1], '草叢': ['b_kama', 0.45, 'kama1_idle_left3q', -1], '長壁姬': ['b_osakabe', 1.1, 'osakabe_idle_right3q'], '雷獸': ['b_raiju', 1.0], '須佐之男': ['b_susanoo', 1.2], '綿津見': ['b_watatsumi', 1.2], '汐音': [PU('shion'), 1], '颯': [PU('hayate'), 1],
    /* r3.796.0：頭目／妖怪當委託人：一樣用戰鬥圖的待機動作站著（e:＝敵人圖集） */
    '源義經': ['b_yoshitsune', 1.1, 'yoshitsune_idle_right3q'], '牛若丸': ['b_yoshitsune', 1.0, 'yoshitsune_p1_idle_right3q'], '安倍晴明': ['b_seimei', 1.1, 'seimei_p1_idle'], '道摩': ['b_doma', 1.1, 'doma_idle'], '河童大將': ['b_kappa', 1.0, 'kappataisho_idle_right3q'], '鬼女': ['e:kijo', 1.0, 'idle'], '傘妖': ['e:karakasa', 0.9, 'idle'], '鎌鼬': ['b_kama', 1.15, 'kama1_idle_left3q', -1], '鎌鼬三兄弟': ['b_kama', 1.15, 'kama1_idle_left3q', -1] };
  /* r3.19.5：夥伴加入過場——夥伴先從畫面邊緣跑到主角身邊，到了才開始對話 */
  Q.STAT = STAT;   // r3.21.0：給 59_stage 對話登場用
  const RUNIN = { '汐音': 'shion', '颯': 'hayate', '葛葉': 'kuzuha', '茨木童子': 'ibaraki' };
  let runner = null;
  function runOut() { if (runner) { G.NPC = G.NPC.filter(x => x !== runner); runner = null; } }
  function runIn(id, done) { const D = G.PARTY && G.PARTY.DEF && G.PARTY.DEF[id], key = D && D.unit({ id }); if (!key) { G.STORY.later(30, done); return; }
    const H = G.H, side = H.x > SC.def.w / 2 ? -1 : 1, { vw } = SC.view(), sx = Math.max(40, Math.min(SC.def.w - 40, H.x + side * vw * 0.55)), p0 = SC.snap ? (SC.snap(sx, H.y, 'walk', 300) || [sx, H.y]) : [sx, H.y];
    const o = runner = { anim: key, hk: 1, nat: 1, name: D.name, x: p0[0], y: p0[1], face: -side }; G.NPC.push(o);
    Promise.resolve(G.ANIM.load(key)).then(u => { if (!u) { done(); return; } const c = ['run', 'walk', 'idle'].find(n => u.act[n]) || Object.keys(u.act)[0]; o.u = u; o.clip = u.act[c]; const idle = u.act.idle || o.clip;
      const tx = H.x + side * 56, ty = H.y + 4; let n = 0; const step = () => { const dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy); if (d < 6 || ++n > 240) { o.clip = idle; o.face = -side; done(); return; }
        o.x += dx / d * Math.min(d, 4.2); o.y += dy / d * Math.min(d, 4.2); o.face = Math.sign(dx) || o.face; G.STORY.later(1, step); }; step(); }, () => done()); }
  /* 任務放的人：任務點重排時先不收，等新的任務點站好才放手——同一個人就接著用，不會閃一下、跳位置；
   * 沒人要用了，還在畫面裡的就留在原地，等玩家離開畫面才收（原本說完話當場消失）。說完就走的那些人（道摩他們）照原本馬上收 */
  let OLDP = [], OLDS = [];
  const VILL = /道摩|道滿|玄朔|鐵藏|朱鷺|黑符|玄符|黑影|影子|洛基|德古拉|大禍津日/;
  const inV = n => { const V = SC.view(), c = SC.cam || G.H; return n.x > -900 && Math.abs(n.x - c.x) < V.vw / 2 + 60 && Math.abs(n.y - c.y) < V.vh / 2 + 120; };
  const offN = n => { if (!n) return; if (n.amb) G.AMB.remove(n); else G.NPC = G.NPC.filter(x => x !== n); };
  function letGo(n) { if (!n) return; if (n.amb && (!n.qnew || n._ref > 1)) return G.AMB.remove(n); if (!G.NPC.includes(n)) return; if (!inV(n) || VILL.test(n.name || '') || !(G.QSTAGE && G.QSTAGE.leave)) return offN(n); G.QSTAGE.leave(n); }
  const takeOld = (name, keep) => { const f = n => n && n.name === name; for (const n of OLDS.filter(f)) { OLDS = OLDS.filter(x => x !== n); if (keep && keep(n)) return n; offN(n); } for (const n of OLDP.filter(f)) { OLDP = OLDP.filter(x => x !== n); offN(n); } return (G.QSTAGE && G.QSTAGE.takeBack && G.QSTAGE.takeBack(name, keep)) || null; };
  Q.drop = m => { for (const n of [m._an, m.st].concat(m.sts || [], m.ns || [])) if (n) offN(n); m._an = m.st = null; m.sts = m.ns = null; };
  function statue(m, [k, hk, cn, nat], name) { const key = typeof k === 'function' ? k() : k; if (!key) return; const old = takeOld(name, n => n.anim === key && n.u); if (old) { old.x = m.x; old.y = m.y; old.alpha = undefined; old.face = G.H.x < m.x ? -1 : 1; m.st = old; if (!G.NPC.includes(old)) G.NPC.push(old); return; } const o = { anim: key, hk, nat: nat || 1, name, x: m.x, y: m.y, face: G.H.x < m.x ? -1 : 1 }; m.st = o; G.NPC.push(o);
    Promise.resolve(/^e:/.test(key) ? G.ASSET.enemies([key.slice(2)]).then(() => G.enemyUnit(key.slice(2))) : G.ANIM.load(key)).then(u => { if (!u || !u.act) return; const c = (cn && u.act[cn] && cn) || Object.keys(u.act).find(n => /idle|stand|wait/.test(n)) || Object.keys(u.act)[0]; o.clip = u.act[c]; o.u = u;
      const pid = G.PARTY && Object.keys(G.PARTY.DEF).find(i => G.PARTY.DEF[i].name === name); if (pid) { const D = G.PARTY.DEF[pid]; o.hk = D.ratio * (u.refH || 130) / (D.refH({ id: pid }) || 130); } }, () => 0); }   // r3.56.0：夥伴當委託人時大小與戰鬥一致
  function addNpc(q, step, key, u, name, onTalk, label) { pidFill(step);
    const p = u ? free(P(step)) : P(step); const m = { id: key, q, x: p[0], y: p[1], label: label || name, pid: step.pid || (G.ID && G.ID.NM[name]) || null, kind: step.place ? 'look' : 'talk', run: onTalk, qmark: /:giver$/.test(key) ? '!' : '?', main: !!q.main }; if (step.place) Object.assign(m, OBK(step));   /* place＝委託的起點是地方（調查），不是人 */   /* r3.307.4：任務點記住是哪個人（人物編號） */
    Q.marks.push(m); const ST9 = G.STAGE, grp = !u && ST9 && ST9.GROUP && ST9.GROUP[name];
    if (grp) { const here = grp.map(k => G.NPC.find(n => n.name === k && n.x > -900)); if (here.every(Boolean)) { m.re = here; m.x = here[0].x; m.y = here[0].y; } else m.sts = grp.map((k, i) => { const o = {}; statue(o, STAT[name], k); if (o.st) { o.st.x = p[0] + (i - 1) * 52; o.st.y = p[1] + (i % 2 ? 8 : -6); } return o.st; }).filter(Boolean); }   /* 三兄弟就是三個人：本來就住在這裡的直接去找他們，不在就三個都來（原本多放一隻疊在一起） */
    else if (!u && ST9 && ST9.lead && !/:(giver|after)$/.test(key) && ST9.lead(name, p[0], p[1], () => !m.dead && Q.marks.includes(m))) { m.led = 1; m._bd = 1; }   /* 他就在隊伍裡：本人走過去說 */
    else if (!u && STAT[name]) statue(m, STAT[name], name);
    if (u && G.AMB) m._ld = G.t || 1, G.AMB.add(u, p[0], p[1], { name, pid: m.pid, hold: true, pace: 1, px: p[0], py: p[1], _qm: 1, onTalk: () => { if (Q.marks.includes(m)) { G.UI.near = null; Q.tapQ = m.q ? m.q.id : null; m.run(); } } }).then(n => { if (!n) return; if (m.dead || !Q.marks.includes(m)) { G.AMB.remove(n); return; }   /* 圖載好時，這個任務點已經不在了（任務重排過）→ 不留下沒人管的那一個（兩頭牛） */ m.n = m._an = n; m._ld = 0;
      if (n._qm && n._ref > 1 && Math.hypot(n.x - p[0], n.y - p[1]) > 40 && !step.walkTo) { n.px = p[0]; n.py = p[1]; if (!inV(n) || !inV({ x: p[0], y: p[1] })) { n.x = p[0]; n.y = p[1]; n.st = 'idle'; } else { n.st = 'walk'; n.tx = p[0]; n.ty = p[1]; n.onArrive = k => { k.hold = true; }; } }   /* 同一個人換到這張圖的另一個地方等：走過去 */
      n.face = G.H.x < n.x ? -1 : 1; if (step.walkTo) { const t = P({ at: step.walkTo }); n.st = 'walk'; n.tx = t[0]; n.ty = t[1]; n.onArrive = k => { k.hold = true; k.px = k.x; k.py = k.y; m.x = k.x; m.y = k.y; }; } });
    return m; }
  const OBK = s => Object.assign({}, s.obj !== undefined ? { objk: s.obj } : {}, s.pin ? { _rs: 1 } : {}, s.hang ? { hang: s.hang } : {}, s.hit ? { hit: s.hit } : {});   /* r3.843.0：obj 指定物件圖（null＝背景已經畫了）、pin 不往路邊移；r3.854.0：hit 站在哪裡才調查得到（東西在水上時用，at 就照寫的位置） */
  /* r3.848.0：打怪、收集步驟的開場白（step.lines 原本只有對話、守點步驟會播，這兩種寫了也不播）。
   * 收集＝一到就播；打怪＝走到看得見敵人才播。播過記在存檔 s.op（＝播過的是第幾步），重進地圖不重播。
   * step.cutAt（正規式）＝從符合的那一句起，留到打完才說；step.acts＝[[人物圖, 名字, dx, dy, 人物編號]…] 先站在現場的人，說完化成煙、敵人才出現 */
  let OPN = [], ACT = [];
  const opAll = step => (typeof step.lines === 'function' ? step.lines() : step.lines) || [], opAt = (step, L) => { const i = step.cutAt ? L.findIndex(l => l && step.cutAt.test(l.text || '')) : -1; return i < 0 ? L.length : i; };
  function opArm(q, step, s) { if (s.op === s.s) return false; const L = opAll(step); if (!opAt(step, L)) return false; if (!OPN.some(o => o.step === step)) OPN.push({ q, step, t: G.t + 40 }); return true; }
  function actsOff(smoke) { for (const a of ACT) { if (a.n) { if (smoke && G.VX && G.VX.smoke) try { G.VX.smoke({ x: a.n.x, y: a.n.y, n: 9 }); } catch (x) {} G.AMB.remove(a.n); } a.dead = 1; } ACT = []; }
  function actsOn(q, step) { if (ACT.some(a => a.step === step) || !G.AMB) return; const p = P(step); for (const [u, name, dx, dy, pid] of step.acts) ACT.push({ q, step, u, name, pid: pid || null, x: p[0] + (dx || 0), y: p[1] + (dy || 0) }); actsKeep(); }
  /* 站好、站住：平常站在街上的同一個人先收起來（下次進圖回來）；地圖路人重排把人洗掉時補回來 */
  function actsKeep() { for (const a of ACT) { const same = n => n && n.name === a.name && n !== a.n; G.NPC = G.NPC.filter(n => !same(n)); G.AMB.list = G.AMB.list.filter(n => !same(n));
      if (a.n) { if (!G.NPC.includes(a.n)) G.NPC.push(a.n); if (!G.AMB.list.includes(a.n)) G.AMB.list.push(a.n); continue; }
      if (a.wait) continue; a.wait = 1; G.AMB.add(a.u, a.x, a.y, { name: a.name, pid: a.pid, hold: true, pace: 1, noMerge: 1, px: a.x, py: a.y, _act: 1 }).then(n => { a.wait = 0; if (!n) return; if (a.dead) return G.AMB.remove(n); a.n = n; n.face = G.H.x < n.x ? -1 : 1; }, () => { a.wait = 0; }); } }
  function opStep() { if (ACT.length) { if (cur(ACT[0].q) !== ACT[0].step) actsOff(); else if (G.t % 20 === 0) actsKeep(); }
    if (!OPN.length) return; OPN = OPN.filter(o => o.step.map === SC.id && cur(o.q) === o.step); if (!OPN.length) return;
    if (G.mode !== 'play' || G.DLG.active() || SC.trans || (HUB && HUB.card) || (G.QSTAGE && G.QSTAGE.Z)) { for (const o of OPN) o.t = Math.max(o.t, G.t + 24); return; }
    const w = SC.view().vw * 0.27, near = (x, y) => Math.abs(x - G.H.x) < w && Math.abs(y - G.H.y) < w * 0.8;
    for (const o of OPN) { if (G.t < o.t) continue; const { q, step } = o, s = st(q.id);
      if (step.t === 'kill' && !(step.acts ? Math.hypot(P(step)[0] - G.H.x, (P(step)[1] - G.H.y) * 1.4) < w * 0.5 : G.E.some(e => e.qid === q.id && e.st !== 'dead' && !(e.delay > 0) && (near(e.x, e.y) || e.hp < e.hpMax)))) continue;
      OPN = OPN.filter(k => k !== o); s.op = s.s; G.SAVE.markDirty(); const L = opAll(step); run(L.slice(0, opAt(step, L)), () => { if (step.acts && cur(q) === step && SC.id === step.map) { actsOff(1); spawnFoes(q, step); } }); return; } }
  function killEnd(q, step) { const L = opAll(step), T = L.slice(opAt(step, L)); if (!T.length) return next(q); if (Q.tail === step) return; Q.tail = step; const go = () => { if (cur(q) !== step || SC.id !== step.map) { Q.tail = null; return; } if (G.DLG.active() || G.mode !== 'play') return G.STORY.later(20, go); run(T, () => { Q.tail = null; if (cur(q) === step) next(q); }); }; G.STORY.later(50, go); }
  let building = false, again = false;
  function enterStep(q) { if (!SC.id) return; Q.pidAll(); if (building) { again = true; return; } build(); }
  function spawnFoes(q, step) { const key = q.id + ':' + st(q.id).s; if (Q.spawned[key] === SC.id) return; Q.spawned[key] = SC.id;
    const p = P(step), n = Math.max(0, (step.n || 3) - (st(q.id).k || 0)), lv = (step.lv || 0) + Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1) - 2);
    const types = step.foes || SC.def.foes || ['akaoni'], ld = step.eliteT ? types.concat([step.eliteT]) : types;   /* r3.752.0：eliteT＝頭目用的種類、eliteR＝頭目體型倍率 */
    const go = () => { if (SC.id !== step.map) return; for (let i = 0; i < n; i++) { const a = i / Math.max(1, n) * 6.283, e = G.spawnOni(p[0] + Math.cos(a) * 140, p[1] + Math.sin(a) * 50, 20 + i * 12, lv, step.elite && i === 0 && step.eliteT ? step.eliteT : types[i % types.length]); if (e) { e.qid = q.id; if (step.elite && i === 0) { e.hp = e.hpMax = Math.round(e.hpMax * 4); e.atk = Math.round(e.atk * 1.4); e.ratio *= step.eliteR || 1.15; e.elite = step.elite; if (step.eliteU) e.au = lookOf(step.eliteU); } } }
      if (step.elite) G.UI.banner(step.elite, step.eliteSub || '強敵出現'); };
    Promise.all([Q.load(ld), step.eliteU ? G.ANIM.load(step.eliteU.u).catch(() => 0) : 0]).then(go, go); }
  /* eliteU＝打法照敵人種類、樣子用本人的圖（道摩的分身就是道摩的樣子）：{ u: 圖集, vm: 身高, act: { walk, idle, attack, hit, death } } */
  function lookOf(o) { const u = G.ANIM.get(o.u); if (!u) return null; if (!o._w) { const w = o._w = Object.create(u); w.act = {}; for (const k in o.act) w.act[k] = u.act[o.act[k]]; w.vm = o.vm; } return o._w; }
  Q.load = types => { const ok = (G.ENEMY_IDX ? types.filter(t => G.ENEMY_IDX[t]) : types); return ok.length && G.ASSET && G.ASSET.enemies ? G.ASSET.enemies(ok) : Promise.resolve(); };
  function build() { building = true; again = false; try { build0(); if (G.NIGHT) G.NIGHT.wrap(Q.marks); } finally { building = false; } if (again) build(); }
  function build0() {
    OLDS = []; for (const m of Q.marks) { if (m.n) Q._was = { name: m.n.name, x: m.n.x, y: m.n.y, face: m.n.face, t: G.t }; if (/:esc$/.test(m.id || '')) offN(m.n); else { if (m._an) OLDP.push(m._an); OLDS.push(...[m.st].concat(m.sts || []).filter(Boolean)); OLDP.push(...(m.ns || [])); } m._an = null; m.dead = 1; } Q.marks = []; if (Q.hold && Q.hold.step.map !== SC.id) Q.hold = null;   /* r3.21.0：同圖重建不中斷守點 */
    const id = SC.id;
    for (const q of Q.L) {
      const s = st(q.id);
      if (!s && !q.giver && avail(q)) { start(q); continue; }   // 沒有委託人的（主線）：條件達成就自動開始
      if (!s) { const g = q.giver; if (g && g.map === id && avail(q) && (!g.need || g.need())) addNpc(q, g, q.id + ':giver', g.u, g.name, () => run(g.lines || [say(g.name, q.desc || q.title)], () => { if (!st(q.id)) start(q); }), g.name); continue; }
      if (s.done) { const a = q.after2; if (a && a.map === id) addNpc(q, a, q.id + ':after', a.u, a.name, () => run(a.lines)).qmark = ''; continue; }
      const step = q.steps[s.s]; if (!step || step.map !== id) continue;
      if (step.escort && (step.t === 'goto' || step.t === 'fn')) escortNpc(q, step);   /* r3.446.0：抵達／頭目戰步驟也帶同行者（原本只有對話、討伐、守點等會帶） */
      if (step.t === 'goto') { if (step.lines) { const k = q.id + ':' + s.s; if (Q.spawned[k] === id) continue; Q.spawned[k] = id; auto(q, step, () => { if (step.play) return step.play(q, () => { if (cur(q) === step) next(q); }); run(step.lines, () => next(q)); }); } else next(q); continue; }   /* r3.849.0：play＝這一段自己演（問完才開打） */   /* r3.752.0：同一步驟重建兩次時劇情只播一次 */
      if (step.t === 'fn') { const k = q.id + ':' + s.s; if (Q.spawned[k] !== id) { Q.spawned[k] = id; auto(q, step, () => step.run(q, () => { if (cur(q) === step) next(q); })); } continue; }   // r3.131.0：自訂步驟（進圖執行一次，完成呼叫 done）
      if (step.t === 'cut' && Q.nearCut && Q.nearCut(q, step, s)) continue;   // r3.39.0：走近觸發
      if (step.t === 'cut') { const k = q.id + ':' + s.s; if (Q.spawned[k] === id) continue; Q.spawned[k] = id;   /* 任務列表重建幾次，同一段都只排一次；說完時這一步還在才往下走（原本會播兩次、一次跳兩步） */
        const who = step.lines && step.lines[0] && (G.WN ? G.WN(step.lines[0]) : step.lines[0].who), ri = RUNIN[who] && !G.SAVE.data.flags['join_' + RUNIN[who]] ? RUNIN[who] : null, end = () => { if (ri) runOut(); if (cur(q) === step) next(q); };
        auto(q, step, () => (ri ? runIn(ri, () => run(step.lines, end)) : run(step.lines, end))); continue; }
      if (step.t === 'talk' || step.t === 'choice') addNpc(q, step, q.id + ':s', step.u, step.name, () => talk(q, step), step.name);
      else if (step.t === 'look') { const p = free(P(step)); Q.marks.push({ ...OBK(step), id: q.id + ':look', q, x: p[0], y: p[1], label: step.label || '調查', kind: 'look', run: () => run(step.lines, () => next(q)) }); }
      else if (step.t === 'gather') { if (!s.got) opArm(q, step, s);
        (step.spots || []).forEach((sp, i) => { if ((s.got || 0) & (1 << i)) return; const p = sp.hit ? sp.at : free(P(sp));
        Q.marks.push({ ...OBK(sp), id: q.id + ':g' + i, q, x: p[0], y: p[1], label: sp.label || step.label || '調查', kind: 'look', run: () => (sp.play ? f => sp.play(q, f) : f => run(sp.lines || [say('soma', '找到了。')], f))(() => { s.got = (s.got || 0) | (1 << i); s.k = (s.k || 0) + 1; G.SAVE.markDirty(); if (s.k >= step.spots.length) next(q); else { G.UI.toast(step.text + '　' + s.k + '／' + step.spots.length); build(); } }) }); }); }
      else if (step.t === 'kill') { if ((s.k || 0) >= (step.n || 3)) killEnd(q, step); else { const go = () => { const s = st(q.id), wait = !s.k && opArm(q, step, s); if (wait && step.acts) actsOn(q, step); else spawnFoes(q, step); }; if (G.TURN('q:' + q.id + ':' + s.s, { q, pr: () => qPr(q), alive: () => cur(q) === step, go })) go(); } }
      else if (step.t === 'hold') { const go = () => { if (!(Q.hold && Q.hold.q === q) && Q.arm !== q.id) { Q.arm = q.id; G.STORY.later(40, () => { Q.arm = null; if (SC.id === step.map && cur(q) === step && !(Q.hold && Q.hold.q === q)) run(step.lines || [], () => holdStart(q, step)); }); } }; if (G.TURN('q:' + q.id + ':' + s.s, { q, pr: () => qPr(q), alive: () => cur(q) === step, go })) go(); }   /* r3.21.0：進圖自動開始守點（原本要找「拜殿前」標記，玩家找不到→卡關） */
      if (step.escort) escortNpc(q, step);
    }
    for (const f of Q.more) for (const m of f()) if (!Q.marks.includes(m)) { m.dead = 0; if (m.n && !m._an) { m.n = null; m._bd = 0; } Q.marks.push(m); }
    for (const n of OLDS) if (!Q.marks.some(m => m.st === n || (m.sts || []).includes(n) || (m.re || []).includes(n))) letGo(n); OLDS = [];
    if (OLDP.length) setTimeout(() => { const L = OLDP; OLDP = []; for (const n of L) letGo(n); }, 60);
    if (G.HUB && HUB.marks) HUB.marks = HUB.marks.filter(m => !m.q).concat(Q.marks);
  }
  Q.build = build;
  /* r3.843.0：step.play(q, 下一步)＝說話改成自訂流程（可以答錯再問） */
  function talk(q, step) { if (step.play && !(step.need && !step.need())) return step.play(q, () => next(q)); if (step.need && !step.need()) { G.DLG.start(typeof step.lack === 'function' ? step.lack() : (step.lack || []), null); return; }   /* r3.302.0：交物資等條件，不夠就只說話、不前進 */
    const lines = typeof step.lines === 'function' ? step.lines() : (step.lines || []);
    if (step.t === 'choice') { const ch = step.opts.filter(o => !o.ok || o.ok()).map(o =>   /* r3.238.0：選項可加 ok() 條件 */ ({ label: o.label, then: (typeof o.lines === 'function' ? o.lines() : (o.lines || [])).concat([act(() => { qc()[step.key] = o.v; G.SAVE.markDirty(); o.on && o.on(); })]) }));
      G.DLG.start(lines.concat([{ choice: ch }]), () => next(q)); return; }
    G.DLG.start(lines, () => next(q)); }
  /* 護送：跟隨 NPC 在步驟所在地圖之間持續出現 */
  function escortNpc(q, step) { const e = step.escort; if (!G.AMB) return; takeOld(e.name); const w9 = Q._was && Q._was.name === e.name && G.t - Q._was.t < 90 ? Q._was : null, p = w9 ? [w9.x, w9.y] : [G.H.x - 50, G.H.y + 6];   /* 剛才說話的就是他：從原地跟上來 */
    G.AMB.add(e.u, p[0], p[1], { name: e.name, follow: true }).then(n => { if (n) Q.marks.push({ id: q.id + ':esc', q, n, x: -9999, y: -9999, label: e.name, run() {} }); }); }
  /* 守點：倒數＋分波出怪 */
  function holdStart(q, step) { const p = P(step); Q.hold = { q, step, t: (step.sec || 45) * 60, wave: 0, p }; Q.load(step.foes || SC.def.foes || []); G.UI.banner(step.text, '守住 ' + (step.sec || 45) + ' 秒');
    Q.marks = Q.marks.filter(m => m.id !== q.id + ':hold'); if (HUB.marks) HUB.marks = HUB.marks.filter(m => m.id !== q.id + ':hold'); }
  function holdStep() { const h = Q.hold; if (!h || SC.id !== h.step.map) return; h.t--;
    const per = Math.max(1, Math.floor(((h.step.sec || 45) * 60) / (h.step.waves || 3)));
    if (h.t > 0 && h.t % per === per - 1 && h.wave < (h.step.waves || 3)) { const types = h.step.foes || SC.def.foes || ['akaoni'];
      if (!types.every(t => G.enemyUnit(t)) && (h.lw = (h.lw || 0) + 1) < 300) { if (h.lw === 1) Q.load(types); h.t++; return; } h.lw = 0; h.wave++;   /* r3.446.0：怪物圖還沒載好就先等（最多 5 秒），原本直接生成會被換成本圖妖怪或赤鬼 */ const n = h.step.n || 3, lv = Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1) - 2);
      for (let i = 0; i < n; i++) { const side = i % 2 ? 1 : -1, e = G.spawnOni(h.p[0] + side * (260 + i * 30), h.p[1] + (i % 3 - 1) * 40, 10 + i * 10, lv, types[i % types.length]); if (e) e.qid = h.q.id; }
      G.UI.toast('第 ' + h.wave + ' 波'); }
    if (h.t <= 0) { Q.hold = null; for (const e of G.E) if (e.qid === h.q.id && e.st !== 'dead') e.hp = 0; next(h.q); } }

  /* ---------- 擊殺計數 ---------- */
  const k0 = G.RPG.onKill; G.RPG.onKill = function (e) { k0(e); if (!e || !e.qid) return; const q = Q.by[e.qid], s = st(e.qid), step = q && cur(q);
    if (!step || step.t !== 'kill') return; s.k = (s.k || 0) + 1; G.SAVE.markDirty();
    if (s.k >= (step.n || 3)) killEnd(q, step); else G.UI.toast(step.text + '　' + s.k + '／' + (step.n || 3)); };

  /* ---------- 導引 ---------- */
  const TR = () => G.RPG.d().track;   // r3.19.1：玩家選擇的追蹤（任務 id／'off'＝關閉指引／空＝自動）
  /* r3.510.2：人在外傳地圖？（外傳地圖編號 G／T／E／O＋兩位數，或外傳主線這一步就在這張圖） */
  Q.inGd = () => { const id = SC.id || ''; if (/^[GTEO]\d\d$/.test(id)) return true; const qs = SV().qs || {};
    return Q.L.some(q => q.main && q.ch >= 13 && Q.active(q.id) && q.steps[qs[q.id].s] && q.steps[qs[q.id].s].map === id && !/^hub_/.test(id)); };
  /* 自動追蹤只追主線：本傳這一章 → 本傳其他主線 → 外傳主線（人在外傳地圖時外傳排第一）。支線、委託要玩家自己按追蹤才會出現在指引（r3.834.0；原本沒有主線時會自動挑支線，右上「主線」就跟著顯示支線） */
  Q.rank = (q, c, gd) => !q.main ? -1 : q.ch >= 13 ? (gd ? 6 : 3) : 4 + (13 - (q.ch || 12)) / 20;   /* r3.511.0：本篇主線＝越早的章越優先（第十一章後日談先於第十二章） */
  Q.pinned = function () { if (G._mainOnly) return null; /* 只問劇情本身的目標（107 story_main）：任務自己會列，不能再混進來 */ const t = TR(); if (t === 'off') return null; const hid = q => !!(q.hideIf && q.hideIf());   /* 暫時不列的任務也不當指引目標：地圖頁和主線頁永遠是同一件事 */ if (t && Q.active(t) && Q.by[t] && !hid(Q.by[t])) return Q.by[t]; const c = HUB.cur(), gd = Q.inGd(); let best = null, br = 0;
    for (const q of Q.L) { if (!Q.active(q.id) || hid(q)) continue; const r = Q.rank(q, c, gd); if (r > br) { best = q; br = r; } }
    return best; };
  /* 目標文字一律不出現括弧說明；(1／3) 這種進度留數字 */
  Q.plain = t => String(t || '').replace(/（(\d+\s*／\s*\d+)）/g, '　$1').replace(/（[^（）]*）/g, '').replace('回神社，向小雪報告', G.XUE && G.XUE.o && SC.id !== 'hub_shrine' ? '和小雪一起回神社' : '回神社，向小雪報告').trim();   /* 小雪就在身邊時換一句；地圖頁、主線頁、任務頁都用這一份 */
  function stepText(q, step, s) { let t = step.text || (step.t === 'cut' || step.t === 'goto' ? '前往' + nm(step.map) : q.title); if (step.t === 'kill') t += '　' + (s.k || 0) + '／' + (step.n || 3); if (step.t === 'gather') t += '　' + (s.k || 0) + '／' + step.spots.length; return Q.plain(t); }
  Q.stepText = stepText;   /* r3.667.0：給新任務頁詳情用 */
  let gk = '', gv = null;   // 導引快取：任務／步驟／計數／地圖／標記數不變就不重算（避免每格 BFS）
  Q.guide = function () { const q = Q.pinned(); if (!q) return null; const s = st(q.id), step = q.steps[s.s]; if (!step) return null;
    if (Q.hold && Q.hold.q === q) return { text: (q.main ? '【主線】' : '【支線】') + step.text + '　剩 ' + Math.ceil(Q.hold.t / 60) + ' 秒' };
    const key = q.id + s.s + '|' + s.k + '|' + SC.id + '|' + Q.marks.length + '|' + HUB.marks.length + '|' + (G.NAV ? G.NAV.list.length : 0) + '|' + G.E.length + '|' + ACT.length + '|' + ((G.QSTAGE && G.QSTAGE.aim && G.QSTAGE.aim(q)) || []).slice(0, 2).map(v => Math.round(v / 6)) + ((G.QSTAGE && G.QSTAGE.waiting && G.QSTAGE.waiting(q)) || Q.autoWait(q) ? 'w' + AR.length : '');
    if (key === gk) { if (gv && gv.follow) { const m = gv.follow; if (m.n) { gv.x = m.n.x; gv.y = m.n.y; } else if (m.x > -999) { gv.x = m.x; gv.y = m.y; } } return gv; }   /* r3.266.0：標記被移到路邊、換位後，指引跟著最終位置（原本停在移動前的點，偏 36～156） */ gk = key; gv = guide0(q, s, step); return gv; };
  function guide0(q, s, step) {
    const tag = q.main ? '【主線】' : q.boss ? '【委託】' : '【支線】', text = tag + stepText(q, step, s);
    if (step.map === SC.id) { const m = Q.marks.find(k => k.q === q && k.x > -999); if (m) return { text, x: m.n ? m.n.x : m.x, y: m.n ? m.n.y : m.y, label: m.label, follow: m };
      const wq = (G.QSTAGE && G.QSTAGE.waiting && G.QSTAGE.waiting(q)) || Q.autoWait(q); if (wq) return wq.at ? { text: tag + '先做完「' + wq.title + '」', x: wq.at.x, y: wq.at.y, label: '目標' } : { text: tag + '先做完「' + wq.title + '」' };
      const am = G.QSTAGE && G.QSTAGE.aim && G.QSTAGE.aim(q); if (am) return { text, x: am[0], y: am[1], label: '目標' };
      if (step.t === 'kill') { const e = G.E.find(k => k.qid === q.id && k.st !== 'dead'); if (e) return { text, x: e.x, y: e.y, label: '目標' }; const a = ACT.find(k => k.step === step); if (a) return { text, x: a.x, y: a.y, label: a.name }; }
      return { text }; }
    const to = step.map, here = HUB.chOf(SC.id), there = HUB.chOf(to), where = '';   /* r3.840：目標只寫要找誰、做什麼，不加括弧說明（方向看箭頭） */   /* r3.503.0：暫停中的步驟（不存在的地圖）不顯示地名 */
    if (here && here === there) { const r = HUB.exitTo(to); if (r) { const [x, y] = HUB.portalXY(r.p); return { text: text + where, x, y, label: nm(r.p.to) }; } }
    if (to === 'Q_field_seal_forest') { const hop = { hub_city: 'hub_shrine', hub_shrine: 'hub_mountain' }[SC.id];
      if (hop) { const p = SC.def.portals.find(k => k.to === hop); if (p) { const [x, y] = HUB.portalXY(p); return { text, x, y, label: nm(hop) }; } }
      if (SC.id === 'hub_mountain') { const m = HUB.marks.find(k => k.id === 'seal'); if (m) return { text, x: m.x, y: m.y, label: m.label }; } }
    if (SC.id === 'hub_city' && G.D.scenes[to] && G.D.scenes[to].quest) { const m = HUB.marks.find(k => k.id === 'trip:' + to); if (m) return { text, x: m.x, y: m.y, label: '渡口・時雨' }; }
    if (SC.id === 'hub_city' && to === 'hub_shrine' || SC.id === 'hub_shrine' && to === 'hub_city') { const p = SC.def.portals.find(k => k.to === to); if (p) { const [x, y] = HUB.portalXY(p); return { text: text + where, x, y, label: nm(to) }; } }
    if (SC.id === 'hub_shrine') { const p = SC.def.portals.find(k => k.to === 'hub_city'); if (p) { const [x, y] = HUB.portalXY(p); return { text: text + where, x, y, label: '兩岸城' }; } }
    if (SC.id === 'hub_city') { const f = HUB.marks.find(m => m.id === 'ferry'); if (there && f) return { text: text + where + '：到渡口找時雨', x: f.x, y: f.y, label: '渡口' };
      if (Q.trip && Q.trip[to]) { const m = HUB.marks.find(k => k.id === 'trip:' + to); if (m) return { text, x: m.x, y: m.y, label: '渡口・時雨' }; } }
    const stone = HUB.stoneHere(SC.id) && G.NAV && G.NAV.list.find(o => o.save); if (stone) return { text: text + where + '：先到祈願石回城', x: stone.x, y: stone.y, label: '祈願石' };
    const bk = HUB.marks.find(m => m.id === 'back'); if (bk) return { text: text + where + '：先返回', x: bk.x, y: bk.y, label: bk.label };
    if (here) { const r = HUB.exitTo(HUB.firstOf(here)); if (r) { const [x, y] = HUB.portalXY(r.p); return { text: text + where + '：回到本章第一站，在祈願石回城', x, y, label: nm(r.p.to) }; } }
    return { text: text + where }; };

  /* ---------- 封印門 ---------- */
  const postAfter = (q, d) => !!q && (q.postBoss || ((d || 0) < 20 && [].concat(q.after || []).some(a => Q.by[a] && Q.by[a].ch === q.ch && postAfter(Q.by[a], (d || 0) + 1))));   /* r3.789.0：接在頭目後任務後面的（例：c11_def 神社的難民、c1_x3）也算頭目後，不當封印門條件（原本會卡死：要先打頭目才接得到） */
  Q.isPostBoss = q => postAfter(q);
  Q.gateNeed = function (c) { const L = Q.L.filter(q => q.main && q.ch === c && !postAfter(q) && q.id !== 'story_main');   /* r3.305.1：劇情目標（107 的 story_main）只是顯示用、永遠不會完成，不算開門條件 */ const left = L.filter(q => !Q.isDone(q.id)); return { all: L.length, left }; };
  const on0 = WD.onEnter; WD.onEnter = function (id) { const d = G.D.scenes[id], c = HUB.chOf(id);
    if (d && d.boss && c && id === HUB.bossOf(c) && !F()['boss_' + id]) { const g = Q.gateNeed(c);
      if (g.all && g.left.length) { const b = d.boss; d.boss = null; try { on0.call(this, id); } finally { d.boss = b; }
        G.SC.lock.east = '封印門還關著'; Q.gate = { id, c }; gateMark(); return; } }
    Q.gate = null; const r = on0.call(this, id); const mod = Q.bossMod[id];
    if (mod && d && d.boss && !F()['boss_' + id]) setTimeout(() => { if (SC.id !== id) return; const m = mod(); if (!m) return;
      for (const e of G.E) if (e.boss && !e._mod) { e._mod = 1; if (m.hp) e.hp = e.hpMax = Math.round(e.hpMax * m.hp); if (m.atk) e.atk = Math.round(e.atk * m.atk); }
      if (m.msg) G.UI.toast(m.msg); }, 2600);
    return r; };
  Q.gateText = () => { const g = Q.gate; if (!g || g.id !== SC.id) return ''; const L = Q.gateNeed(g.c).left; return L.length ? '封印門還關著：還缺「' + L.map(q => q.title).join('」「') + '」' : '封印門：可以打開了'; };
  function gateMark() { const g = Q.gate; if (!g || g.id !== SC.id) return; const d = SC.def, n = (d.nodes || {}).center || d.start, p = SC.snap ? SC.snap(n[0] + 40, n[1], 'open', 160) || n : n;   /* r3.305.1：往左移，避開右下技能鍵 */
    const m = { id: 'gate', x: p[0], y: p[1], label: '封印門', kind: 'look', run() { const need = Q.gateNeed(g.c);
      if (need.left.length) G.DLG.start([say('xue', '（封印的紋路還很亮……）這扇門，現在還打不開。'), say('soma', '還缺：' + need.left.map(q => q.title).join('、'))]);
      else G.DLG.start([say('shiro', '紋路暗下去了……裡面的東西，在等我們。'), act(() => { Q.gate = null; HUB.marks = HUB.marks.filter(k => k !== m); delete G.SC.lock.east; on0.call(WD, SC.id); })]); } };
    HUB.marks = HUB.marks.filter(k => k.id !== 'gate').concat([m]); }

  /* ---------- 城內任務傳送點（回訪舊地圖、任務地圖） ---------- */
  Q.trip = {};   // { mapId: { label, need() } }：在兩岸城驛馬所旁出現「前往 ○○」
  const QTXT = { Q_post_seki: '驛馬沿著東海道一路疾行……', Q_road_pine: '驛馬沿著松林古道前進……', Q_road_willow: '你們沿著河堤往東走……', Q_post_nikko: '驛馬往北，穿過杉林……', Q_road_cedar: '你們走進晨霧中的杉林……', Q_road_rice: '金色的稻浪在風裡起伏……',
    Q_post_hakone: '驛馬往西，石坂越來越陡……', Q_road_moss: '青苔石坡在林間蜿蜒……', Q_road_fuji: '翻過峠道，富士就在眼前……', Q_mountain_cedar: '修驗者的山路，越走越深……', Q_mountain_redcliff: '赤色的岩壁下，雲海翻湧……', Q_mountain_valley: '你們走進深山的谷底……',
    Q_coast_supply_camp: '水軍的船駛出河口……', Q_coast_cliff_muster: '船靠上海崖……', Q_reef_naval_base: '船朝著礁島駛去……', Q_gojo_bridge_duel: '月光下，你們走向五條大橋……', Q_night_rice: '入夜。你們走進月下的稻田……', Q_night_susuki: '入夜。芒草在月光下發亮……' };
  function tripMarks() { if (SC.id !== 'hub_city') return; const g = (SC.def.nodes || {}).center || SC.def.start; let i = 0;
    const auto = {}; for (const q of Q.L) { const s = st(q.id); if (!s || s.done) continue; const step = q.steps[s.s], d = step && G.D.scenes[step.map]; if (d && d.quest && step.map !== 'Q_field_seal_forest' && !Q.trip[step.map]) auto[step.map] = { label: '驛馬・' + d.name, text: QTXT[step.map] }; }
    for (const to of Object.keys(Q.trip).concat(Object.keys(auto))) { const t = Q.trip[to] || auto[to]; if (!G.D.scenes[to] || (t.need && !t.need())) continue; const k = i++;
      const go = () => HUB.travel(0, t.text || '渡船載著你們出發……', [], to);   // r3.18.1：任務傳送一律找渡口時雨，地面不再放標記
      HUB.marks.push({ id: 'trip:' + to, hide: 1, trip: go, x: g[0] + 120, y: g[1] + 10, label: t.label || ('驛馬・' + nm(to)), kind: 'talk', run: () => G.DLG.start([say(t.who || '驛馬所', t.ask || ('要去「' + nm(to) + '」嗎？')), { choice: [
        { label: '出發', then: [act(() => HUB.travel(0, t.text || '驛馬沿著街道一路疾行……', [], to))] }, { label: '不了', then: [] }] }]) }); } }

  /* ---------- 接上迴圈 ---------- */
  const en0 = G.STORY.onEnter; G.STORY.onEnter = function (id) { en0.call(G.STORY, id); Q.spawned = {}; OPN = []; ACT = []; AQ = []; AR = []; arT = -99; TN.cur = null; TN.W.clear(); TN.t = -999; TN.w = 0; Q.tail = null; Q.fixOld(); build(); gateMark(); tripMarks(); };
  /* 擊退任務：還沒打夠，場上卻一隻都沒有（被別的演出清掉、掉出地圖）→ 三秒後補出剩下的，不會卡住 */
  const LOST = {}; function lostStep() { if (G.t % 30 || G.DLG.active() || SC.trans || (G.QSTAGE && G.QSTAGE.Z) || (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done)) return;
    for (const q of Q.L) { const s = st(q.id); if (!s || s.done) continue; const c = q.steps[s.s]; if (!c || c.t !== 'kill' || c.map !== SC.id) continue; const k = q.id + ':' + s.s; if (Q.spawned[k] !== SC.id || (s.k || 0) >= (c.n || 3) || G.E.some(e => e.qid === q.id)) { LOST[k] = 0; continue; }
      if ((LOST[k] = (LOST[k] || 0) + 1) < 6) continue; LOST[k] = 0; delete Q.spawned[k]; spawnFoes(q, c); } }
  const s0 = G.STORY.step; G.STORY.step = function () { for (const m of Q.marks) if (m.n && m.x > -999) { m.x = m.n.x; m.y = m.n.y; } s0.call(G.STORY); holdStep(); try { turnStep(); } catch (x) { console.warn('qturn', x); } try { autoStep(); } catch (x) { console.warn('qauto', x); } try { opStep(); } catch (x) { console.warn('qopen', x); } lostStep();
    /* r3.52.0：每秒檢查一次——條件剛成立的任務（章節旗標、擊敗頭目、抉擇等在進圖之後才成立）立刻出現，不用換圖 */
    if (G.t % 60 === 0 && !building && !SC.trans && !G.DLG.active() && Q.L.some(q => !st(q.id) && avail(q) && (!q.giver || (q.giver.map === SC.id && (!q.giver.need || q.giver.need()) && !Q.marks.some(m => m.id === q.id + ':giver'))))) build(); };   // 記號／互動點跟著 NPC
  // 任務 NPC 的頭上記號
  const dm0 = G.STORY.drawMarks; G.STORY.drawMarks = function () { dm0.call(G.STORY); const ctx = G.ctx;
    for (const m of Q.marks) { if (!m.qmark || m.hide || m.x < -999 || Q.shadowed(m)) continue; const al = m.n ? (m.n.alpha === undefined ? 1 : m.n.alpha) : m._ld && G.t - m._ld < 240 ? 0 : 1; if (al < 0.05) continue;   /* 人還沒載入、還在淡入：記號跟著人一起出現（原本記號先跳出來，人才慢慢出現） */
      const o = m.n || m, y9 = o.y - G.HERO_H * SC.depth(o.y), top = (G.markTop ? G.markTop(o.x, o.y, y9, m.label) : y9) - Math.sin(G.t * 0.1) * 3;
      SC.over(o, top, () => { ctx.translate(0, -24 * G.FS());   /* 就在名牌正上方 */ ctx.globalAlpha *= al; ctx.fillStyle = m.main ? '#ffd65a' : '#9fe0ff'; ctx.strokeStyle = 'rgba(20,10,6,.9)'; ctx.lineWidth = 3;
        ctx.font = `900 ${22 * G.FS()}px ${G.FONT}`; ctx.textAlign = 'center'; ctx.strokeText(m.qmark === '!' ? '！' : '？', 0, 0); ctx.fillText(m.qmark === '!' ? '！' : '？', 0, 0); }); } };
  /* 同一位置（30px 內）多個任務：主線＞對話目標＞委託；被蓋過的不畫也不選 */
  const pri = m => (m._z ? 8 : /:after$/.test(m.id || '') ? -1 : 0) + (m.main ? 4 : 0) + (m.qmark === '?' ? 2 : m.qmark === '!' ? 1 : 0);   /* 正在演的現場戲最先，任務做完後的閒聊最後 */
  Q.shadowed = m => Q.marks.some(o => o !== m && o.q && o.x > -999 && Math.hypot(o.x - m.x, o.y - m.y) < 30 && (pri(o) > pri(m) || (pri(o) === pri(m) && Q.marks.indexOf(o) < Q.marks.indexOf(m))));
  Q.busy = (x, y) => Q.marks.some(m => m.q && Math.hypot(m.x - x, m.y - y) < 80);
  Q.pri = pri;
  /* 某章主線（含打完頭目後的後日談）是否都結束：已完成，或條件永遠不成立（未開始且 need 不成立）者不擋 */
  Q.mainDone = c => Q.L.filter(q => q.ch === c && q.main).every(q => { const s = st(q.id); return s ? !!s.done : !(!q.need || q.need()); });
  // HUB 的目標：任務優先（劇情腳本自己的目標仍最優先，見 52_hub）
  const g0 = HUB.goal; HUB.goal = function () { const t = G._mainOnly ? '' : TR(); if (t === 'off') return null; const r = g0(); if (t && (Q.active(t) || /^bd:/.test(t))) return Q.guide() || r; if (r && /祈願石|渡口|神社|兩岸城/.test(r.text) && !Q.pinned()) return r; return Q.guide() || r; };

  /* ---------- 選單「任務」頁 ---------- */
  const M = G.MENU; if (M && M.TABS) { if (!M.TABS.includes('任務')) M.TABS.push('任務'); 
    }
  /* r3.787.0：任務人物一定有身體。任務點是「人」（對話對象、收集點的人物），但這一步沒有指定外觀、也沒有現成的人站在旁邊 → 補一個身體。
     外觀依序找：同名人物在別的任務裡用過的外觀 → 頭目／特殊外觀表 → 依身分（代表、婆婆、老人、士兵、河童、狐、天狗、鬼、商人…）的通用村民。
     夥伴（小雪、白丸等跟著走的人）、物件（石頭、符紙…、有物件圖的點）、現場戲的點、找不到合適外觀的妖怪不補。換步驟／換圖時跟任務點一起收掉。 */
  { const BODY = { '武藏坊弁慶': ['b_mb_benkei', 1.3, 'benkei_idle_right3q'], '弁慶': ['b_mb_benkei', 1.3, 'benkei_idle_right3q'], '源義經': ['b_yoshitsune', 1.0, 'yoshitsune_p1_idle_right3q'],
      '牛若丸': ['b_yoshitsune', 1.0, 'yoshitsune_p1_idle_right3q'], '九尾': ['b_kyubi_h', 1.1, 'kyubih_idle_right3q'], '道摩': ['b_doma', 1.0], '時雨': ['n_t_human_clerk', 1, null, 1],
      '酒吞童子': ['b_shuten', 1.1], '玄朔': ['b_fumu_gensaku', 1.0], '鐵藏': ['b_fumu_tetsuzo', 1.0], '朱鷺': ['b_fumu_toki', 1.0], '鎌鼬三兄弟': ['b_kama', 0.9, 'kama1_idle_left3q', -1],
      '傘妖': ['e:karakasa', 0.75], '仙鶴': ['b_enno', 1.6, 'enno_ao_wing_guard'], '無名武士': ['e:skel', 0.5] };   /* e:＝借妖怪圖集的待機動作 */
    const ROLE = [[/^行商/, 'n_t_human_carrier'], [/代表|使者|使節/, n => /鬼/.test(n) ? 'n_t_oni_veteran' : 'n_t_human_clerk'], [/河童/, 'n_t_kappa_mentor'], [/狐/, 'n_t_fox_elder'], [/天狗/, 'n_t_tengu_elder'], [/鬼(?!火)/, 'n_t_oni_veteran'],
      [/婆|娘|阿[^修]|女|妻|母|姊|姐|妹/, 'n_t_human_townswoman'], [/住持|和尚/, 'n_chogaku'], [/村長/, 'n_village_chief'], [/爺|老人|長者|長老|老伯|翁/, 'n_old_man'], [/兵|武士|衛|守|巡檢|浪人|門人|師範/, 'n_t_human_guard'], [/商|掌櫃|船夫|船頭|漁|工|匠|夫|販|攤|行商|孩子|少年/, 'n_t_human_carrier']];
    const PARTYP = { xue: 1, shiro: 1, soma: 1 }, OBJ = /調查|石|符|紙|碑|門|井|箱|祠|燈|木札|看板|告示|殘頁|痕|足跡|樹|花|草|水|火堆|壺|甕|刀|劍|鏡|玉|鈴|旗|船$/;
    let N2U = null; const n2u = () => { if (N2U) return N2U; N2U = {}; for (const q of Q.L) for (const s of [q.giver].concat(q.steps || [])) if (s && s.u && s.name && !N2U[s.name]) N2U[s.name] = s.u; return N2U; };
    const NOBODY = {};   /* 劇情寫明不是一般人的（盔甲骸骨…）不套通用村民 */
    const person = (m, name) => { if (!name || OBJ.test(name) || NOBODY[name]) return false; const pid = m.pid || (G.ID && G.ID.NM[name]); if (pid && (PARTYP[pid] || (G.PARTY && G.PARTY.DEF && G.PARTY.DEF[pid]))) return false;
      return !!(pid || n2u()[name] || BODY[name] || ROLE.some(([re]) => re.test(name))); };
    const roleU = name => { for (const [re, u] of ROLE) if (re.test(name)) return typeof u === 'function' ? u(name) : u; return null; };
    function bodyFor(m) { const name = m.label; if (m._bd || m.n || m.st || m.dead || m._z || m.led || m.near || (m.sts && m.sts.length) || (m.re && m.re.length) ||   /* 已經有站位的標記不補人（河堤的「河邊的巫女」多一個婦人） */ !(m.x > -999) || !person(m, name)) return; m._bd = 1; if (m.objk || (m.kind === 'look' && G.OBJX && G.OBJX(name))) return;   /* r3.854.0：現場戲的點（_z）人由戲自己放；有物件圖的點就是東西（渡口的船頭、烤魚攤） */
      const pid = m.pid || (G.ID && G.ID.NM[name]); if ((G.NPC || []).some(n => n && !n.hid && !n.evOff && (n.name === name || (pid && n.pid === pid)) && Math.hypot(n.x - m.x, n.y - m.y) < 160)) return;   // 旁邊已經有這個人
      const own = pid && ((G.AMB && G.AMB.idx && G.AMB.idx['n_' + pid]) || (G.ANIM.IDX && G.ANIM.IDX['n_' + pid])) ? 'n_' + pid : null;   /* 人物編號有同名圖集（n_編號）就用本人 */
      const u = n2u()[name] || own || (!BODY[name] && !STAT[name] ? roleU(name) : null);
      if (u && G.AMB) { G.AMB.add(u, m.x, m.y, { name, pid, hold: true, pace: 1, px: m.x, py: m.y, onTalk: () => { if (Q.marks.includes(m) && m.run) { G.UI.near = null; Q.tapQ = m.q ? m.q.id : null; m.run(); } } }).then(n => { if (!n) return; if (m.dead || !Q.marks.includes(m)) { G.AMB.remove(n); return; } m.n = m._an = n; n.face = G.H.x < n.x ? -1 : 1; }); return; }
      const sp = BODY[name] || STAT[name]; if (!sp) return;
      if (/^e:/.test(sp[0])) { const ty = sp[0].slice(2); Promise.resolve(G.ASSET.enemies([ty])).then(() => { const un = G.enemyUnit(ty); if (!un || !un.act || m.dead || !Q.marks.includes(m)) return;
          const o = { anim: 'e_' + ty, u: un, clip: un.act.idle || un.act[Object.keys(un.act)[0]], hk: sp[1] || 1, nat: 1, name, x: m.x, y: m.y, face: G.H.x < m.x ? -1 : 1 }; m.st = o; G.NPC.push(o); }, () => 0); return; }
      statue(m, sp, name); }
    let bt = 0; (function hk() { if (!G.STORY || !G.STORY.step) return setTimeout(hk, 80); const s0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { s0(); if (++bt % 30 || SC.trans) return; for (const m of Q.marks) { try { bodyFor(m); } catch (x) { console.warn('qbody', x); } } }; })();
    Q.bodyFor = bodyFor; }
})();
