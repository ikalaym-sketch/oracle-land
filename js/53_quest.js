/* ==========================================================================
 * 神諭之地 — 53_quest.js
 * 版本    : r3.897.0  (2027-01-03)　鐵心磨刀石重排：第一次只看刀、交石頭給鐵心本人、刀只給一次、鍛冶舖只開一次；野外圖看板精英與討伐不再被清掉或出不來；任務牌子一直在要找的人頭上；不撓、剛勁、療傷、五行數值修正
 * 舊版    : r3.894.0  (2027-01-03)　新手教學重做（五個人、選單教學、白丸陪練、鐵心強化）；任務追蹤全部任務共用一套指路；劇情走位被擋住時直接走過去；河童改用水妖叫聲
 * 舊版    : r3.892.0  (2027-01-02)　障礙物（大石、倒樹）放到 86 張地圖，怪掉的東西、要調查的東西不會被擋住；奧丁大廳、奧林匹斯神殿各 12 位士兵，站崗的擋得住人；奧丁坐上王座、宙斯坐著不再跳動；六位新居民（忒亞、卡利俄佩、蘭之助、阿濱、杜若、荷娘）；第一章赤鬼先打完才輪到其他任務；夥伴不再打空氣；看板任務的地圖分散
 * 舊版    : r3.888.0  (2027-01-02)　外傳、守護之龍、終章的物件不能再穿過去，終章 53 張圖重擺物件；終章妖怪縮到跟本傳同級；諸神、德古拉、英靈隊長與天京六位新居民，走動、聊天、名牌跟本傳同一套；士兵會上前打妖怪；西域商人；頭目變身不再被震開打斷
 * 舊版    : r3.887.0  (2027-01-01)　劇情人物都是居民：會走動、互相聊天、跟蒼真一來一往；同一個人不再出現兩個；人會找路，不走到水面、不穿過房子；河岸町可走範圍重做
 * 舊版    : r3.886.0  (2027-01-01)　四種結局與終章結局改成到各地實際演出、夥伴信物八件與晚上的小劇情、介面省電、第一章光柱拿掉、白丸休息一定在神社
 * 說明    : 任務系統：任務、波次、公告板、傳聞、流程
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *            530　53_quest
 *            630　61_qwave
 *            940　95_board
 *           1700　185_evfix
 *           1760　191_rumor
 *           1780　193_storyfirst
 *           2420　260_flow
 * ========================================================================== */

/* ■ 53_quest
 * 說明    : 任務引擎（主線／支線／頭目委託）：
 *           ・步驟：talk 找人｜look 調查｜goto 抵達｜kill 討伐｜hold 守點｜gather 收集｜escort 護送｜choice 抉擇｜cut 進圖劇情
 *           ・任務 NPC 依步驟自動出現在指定地圖（沿用路人單位 G.AMB），頭上「！」＝可接、「…」＝進行中
 *           ・下一步導引：同圖指向目標；同章跨圖指向出口；跨章指向歸城石／渡口（由 52_hub 的 goal 接手）
 *           ・封印門：章節頭目圖在主線完成前不出頭目，點門顯示還缺什麼
 *           ・選單「任務」頁：主線／支線／委託、步驟、地點、獎勵
 * 依賴    : 52_hub（章節、歸城石）、18_world、20_npc（G.AMB）、05_dialog、07_rpg。
 * 存檔    : save.qs[id] = { s: 步驟, k: 計數, done }；save.qc[key] = 抉擇結果。
 */
G.MOD(530, '53_quest', (function () {
  'use strict';
  const F = G.FN.flags, SV = G.FN.save, SC = G.SC, HUB = G.HUB, WD = G.WORLD;
  const say = G.FN.say, act = G.FN.act;
  const Q = G.QST = { L: [], by: {}, marks: [], spawned: {}, bossMod: {} };
  const st = id => (SV().qs = SV().qs || {})[id];
  const qc = () => (SV().qc = SV().qc || {});
  Q.choice = k => qc()[k];
  Q.setChoice = (k, v) => { qc()[k] = v; G.SAVE.markDirty(); };   /* r3.847.0：演出中的選擇 */
  Q.say = say; Q.act = act;
  const nm = G.FN.mapName;
  const pidFill = o => { if (o && o.name && !('pid' in o) && G.ID && G.ID.NM[o.name]) o.pid = G.ID.NM[o.name]; };   /* r3.307.4：用表格產生的委託（104 等）沒寫人物編號 → 依名字補上 */
  Q.pidAll = () => { for (const q of Q.L) { pidFill(q.giver); for (const s of q.steps || []) pidFill(s); } };   /* 後來才插進來的步驟（151 等）：進圖時補 */
  Q.extra = Q.extra || [];   /* r3.743.0：不走任務系統的進行中委託（道場稽古掛札、劍豪傳聞）：[{ kind, title, text, map }]，任務頁（107）一起列 */
  /* q.p12 = { title, desc }：決戰打完以後才接的，名稱、說明換一套（做過的照原本） */
  /* 任務地圖的「擊退」跟「找人、調查」同一個規則：三波，最後一波有精英（原本一次放 5～7 隻，跟別張圖不一樣）。
   * wv＝每波幾隻、n＝總數；打到哪記在 s.k（存檔格式不變）。一對一的（弁慶、牛若丸、分身）和自己就寫成好幾波的（道場）不動 */
  const toWaves = q => (q.steps || []).forEach((s, i, L) => { const side = o => o && o.t === 'kill' && o.map === s.map; if (!s || s.t !== 'kill' || s.wv || !/^Q_/.test(s.map || '') || (s.n || 3) < 3 || side(L[i - 1]) || side(L[i + 1])) return; const a = Math.max(3, Math.min(4, Math.round((s.n || 3) * 0.6))); s.wv = [a, a + 1, a]; s.n = a * 3 + 1; s.elite = s.elite || '精英'; });
  /* 現在是第幾波：[第幾波（0 起算）, 這一波開始前已經打了幾隻] */
  const waveAt = (step, k) => { let w = 0, b = 0; while (w < step.wv.length - 1 && k >= b + step.wv[w]) b += step.wv[w++]; return [w, b]; };
  Q.waveAt = waveAt; Q.killText = (step, k) => step.wv ? '第 ' + (waveAt(step, k)[0] + 1) + '／' + step.wv.length + ' 波' : k + '／' + (step.n || 3);
  Q.add = function (q) { toWaves(q); if (q.p12) for (const k of ['title', 'desc']) if (q.p12[k]) { const v = q[k], v2 = q.p12[k]; Object.defineProperty(q, k, { get: () => (Q.P12() && !Q.isDone(q.id) ? v2 : v), enumerable: true, configurable: true }); } q.steps = q.steps || []; q.steps.forEach((s, i) => { if (s && s._si === undefined) s._si = i; pidFill(s); }); pidFill(q.giver); Q.L.push(q); Q.by[q.id] = q; return q; };   /* r3.266.0：_si＝步驟原本的位置。之後各模組插入新步驟（試刀、推理、護送…）時，a/text 的 cN_mM:sK 台詞仍對回原本那一步，不會掛到插進來的步驟上 */
  Q.state = id => st(id);
  Q.isDone = id => !!(st(id) && st(id).done);
  /* r3.767.0：這張圖有沒有任務在進行（主線、支線、委託的目前步驟在這張圖，或這張圖上還有沒播的走近劇情）。世界事件、世界頭目、劍豪都會避開 */
  /* ok(步驟)：這種步驟不算忙（24_obst 擺障礙物時，打怪的步驟照擺） */
  Q.mapBusy = (id, ok) => { for (const q of Q.L) { const s = st(q.id); if (!s || s.done) continue; const c = q.steps[s.s]; if (c && c.map === id && !(ok && ok(c))) return true; } if (G.CAMP && G.CAMP.waits(id)) return true;   /* 攻寨報信的人在這張圖等 */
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
    const x = p[0] + (step.dx || 0), y = p[1] + (step.dy || 0); return SC.stand(x, y); }
  Q.at = P;   /* 這一步的東西會放在哪裡（24_obst 先空出來） */
  /* 錯開：新互動點與既有互動點／設施（任務點、HUB 點、祈願石等）至少相距 64px；沿水平方向找空位 */
  function free(p) { const others = Q.marks.concat(HUB.marks ? HUB.marks.filter(m => !m.q) : [], G.NAV ? G.NAV.list : []), ok = q => others.every(o => !(o.x > -999) || Math.hypot(o.x - q[0], (o.y - q[1]) * 1.4) >= 64);
    if (ok(p)) return p; for (const d of [72, -72, 144, -144, 216, -216]) for (const dy of [0, 36, -36]) { const q = SC.snap ? SC.snap(p[0] + d, p[1] + dy, 'open', 40) : [p[0] + d, p[1] + dy]; if (q && ok(q)) return q; } return p; }
  /* 一張圖一次只演一件：進圖就自動開演的步驟（fn、帶台詞的抵達）排隊，一件演完隔一秒再開下一件。
   *   順序：玩家追蹤中的、剛點過的 → 主線 → 其他。AQ＝在等的，AR＝開演了還沒做完的。
   *   正在等玩家走動的現場戲，玩家改追另一件時先停著（356 的 PK），另一件演完再接回來；追人、護送、儀式這類停不下來的就等它做完。
   *   原本同一瞬間全部開演，後開的對話蓋掉前一段，前一場永遠等不到結束（礁灣的海賊＋汐音的母親互卡）。 */
  let AQ = [], AR = [], arT = -99, arI = 0;
  /* r3.884.0：不是任務、自己會開演的事（章末去後山看封印石、結局後日談、夥伴進地圖的話…）也一律排進同一個隊伍，不再各演各的。
   *   Q.solo(編號, { pr 順序（-1 最先、0 主線、2 支線）, title, map, alive() 還要不要演, go(做完呼叫) }) */
  Q.solo = (k, o) => { const map = o.map || SC.id; if (AQ.concat(AR).some(x => x.k === k && x.map === map)) return; AQ.push({ k, q: { id: k, title: o.title || '', main: o.pr < 1 }, step: null, map, t: G.t, pr: o.pr, solo: o, f() { o.go(() => { this.fin = 1; }); } }); };
  /* 這張圖現在正在演別的事（任務的戲、打鬥、現場戲） */
  Q.acting = k => { const S = G.QSTAGE; return AR.some(x => x.k !== k && arOk(x)) || !!(TN.cur && TN.cur.map === SC.id) || !!(S && (S.R || S.C || S.K || S.Z)); };
  const arOk = r => r.map === SC.id && (r.solo ? !r.fin && (!r.solo.alive || r.solo.alive()) : cur(r.q) === r.step), auto = (q, step, f) => { AQ.push({ q, step, f, map: SC.id, t: G.t }); };
  const arPr = x => (x.solo ? x.pr : x.q.id === G.RPG.d().track || x.q.id === Q.tapQ ? 0 : x.q.main ? 1 : 2);
  /* 同一趟進來，主線或章末的事演過了 → 支線不接著自己開演：在要說話的人頭上掛標記，等玩家找他；離開再進來照舊 */
  /* 這一步要找的人（以編號對）：步驟寫的人；沒寫就看台詞裡誰站在這張圖上；道場的找拿著委託的門生 */
  function whoAt(x, sp) { const w = sp && (sp.pid || sp.name || sp.who || (sp.near && sp.near.who)), ok = o => o && o.x > -900 && !o.prop; if (/^(dj|kga)_/.test(x.q.id)) { const d = G.NPC.find(o => o.djB && !o.home && ok(o)); if (d) return d; }
    if (w) return G.NPC.find(o => ok(o) && (o.pid === w || o.name === w || (sp.name && (o.name === sp.name || (G.CAST && G.CAST.same(o.name, sp.name)))))) || null;
    const LL = !sp ? null : typeof sp.lines === 'function' ? sp.lines() : sp.lines; for (const L of Array.isArray(LL) ? LL : []) { const i = L && L.who && G.ID.idOf(L), n = i && i !== 'soma' && i !== 'xue' && G.NPC.find(o => ok(o) && !o.ally && ((o.pid || G.ID.ofN(o)) === i || o.name === (G.WN ? G.WN(L) : L.who))); if (n) return n; }
    return null; }
  let bigAt = '', bigL = 0; const hold = x => { const pr = x.pr && typeof x.pr === 'function' ? (x.q.main ? 0 : 2) : arPr(x); if (x.ok || bigAt !== SC.id || x.q.main || (pr < 1 && bigL >= 0)) return false; const sp = x.step || (x.q && x.q.steps ? cur(x.q) : null);
      if (!x.m || !(HUB.marks || []).includes(x.m)) { const n = whoAt(x, sp), H = G.H, p = n ? [n.x, n.y] : sp ? free(P(sp)) : SC.snap ? SC.snap(H.x + (H.face || 1) * 150, H.y, 'open', 160) || [H.x, H.y] : [H.x, H.y];   /* 這一步要找的人在這張圖上 → 掛在他頭上、跟著他；沒有人 → 放在這件事發生的地方（打怪的＝怪會出現的地方） */
        x.m = { id: 'aq:' + x.q.id, gq: x.q.id, n, x: p[0], y: p[1], label: n ? n.name : x.q.title, kind: 'talk', run: () => { x.ok = 1; x.t = G.t - 60; HUB.marks = HUB.marks.filter(m => m !== x.m); } }; HUB.marks.push(x.m); }
      else if (!x.m.n && G.t % 30 === 0) { const n = whoAt(x, sp); if (n) { x.m.n = n; x.m.label = n.name; } }   /* 人比牌子晚出現（圖還在載、劇情才站上來） */
      if (x.m.n) [x.m.x, x.m.y] = G.AMB.at(x.m.n); return true; };
  function autoStep() { G.DLG.pump(); if (bigAt && bigAt !== SC.id) { bigAt = ''; bigL = 0; } for (const r of AR) if (arOk(r) && arPr(r) < 1) { bigAt = SC.id; bigL = Math.min(bigL, arPr(r)); } const n = AR.length; for (const x of AQ) if (x.solo && x.solo.drop && !arOk(x)) x.solo.drop(); AQ = AQ.filter(arOk); AR = AR.filter(arOk); if (AR.length < n) arT = G.t; if (!AQ.length || SC.trans || (G.ENDING && G.ENDING.cine) || (HUB && HUB.card) || G.DLG.active() || G.mode !== 'play' || (G.CH1HOLD && G.CH1HOLD())) return;   /* 換場卡片還蓋著（三天後、天黑了…）：等卡片退掉才開演，不在黑畫面底下說話 */
    const A9 = AQ.filter(x => !hold(x)); if (!A9.length) return; const S = G.QSTAGE, x = A9.reduce((a, b) => (arPr(b) < arPr(a) ? b : a)), Z = S && S.Z, act = !!(S && (S.R || S.C || S.K || Z || S.PK.length)) || !!(G.HW && G.HW.fight), tn = !!(TN.cur && TN.cur.q !== x.q); if (G.t - x.t < 30) return;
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
  function turnStep() { for (const [k, o] of TN.W) if (o.map !== SC.id || !o.alive()) TN.W.delete(k); if (TN.cur && (TN.cur.map !== SC.id || !TN.cur.alive())) { TN.cur = null; TN.t = G.t; } if (G.DLG.active() || SC.trans || G.mode !== 'play' || (G.ENDING && G.ENDING.cine) || (G.CH1HOLD && G.CH1HOLD())) return;   /* 第一章的赤鬼還沒打完（06）：全部先等 */
    /* 看板的精英、掛札還沒去打，又接了任務：讓任務先 */
    if (TN.cur) { if (TN.cur.pr() < 4 || !TN.W.size) return; const p = TN.cur.pr(), up = [...TN.W.values()].some(o => o.pr() < p), hot = G.E.some(e => e.st !== 'dead' && e.hp > 0 && !e.ally && Math.hypot(e.x - G.H.x, e.y - G.H.y) < 420); if (!up || hot) { TN.w = 0; return; } if (++TN.w < 1200) return; TN.w = 0; TN.cur = null; }
    if (!TN.W.size || G.t - TN.t < 180) return; const W9 = [...TN.W.values()].filter(o => !(o.q && hold(o))); if (!W9.length) return; const o = W9.reduce((a, b) => (b.pr() < a.pr() ? b : a)), S = G.QSTAGE, Z = S && S.Z, act = !!(S && (S.R || S.C || S.K || (Z && Z.o.q !== o.q))) || !!(G.HW && G.HW.fight) || !!(G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) || !!(G.KENGO && G.KENGO.on) || AR.some(r => r.q !== o.q); if (AQ.some(x => x.q !== o.q && (x.solo ? x.pr : qPr(x.q)) <= o.pr())) return;   /* 有要先演的戲：演完再開打 */
    if (act) { if (Z && Z.o.q && Z.o.q !== o.q && o.pr() === 1 && S.canPark()) S.park(); else if (++TN.w < 5400 || S.R || S.C || S.K || (G.HW && G.HW.fight)) return; } TN.w = 0; TN.W.delete(o.key); TN.cur = o; if (o.go) o.go(); }
  Q.TN = TN;
  /* 這件在等哪一件做完（任務列、箭頭用） */
  Q.autoWait = q => { const tw = [...TN.W.values()].some(o => o.q === q); if (tw && TN.cur && TN.cur.q && TN.cur.q !== q) { const e = G.E.find(e => e.qid === TN.cur.q.id && e.st !== 'dead' && e.hp > 0); return { title: TN.cur.q.title, at: e ? { x: e.x, y: e.y } : null }; } if (!tw && !AQ.some(x => x.q === q)) return null; const S = G.QSTAGE, Z = S && S.Z, r = AR.find(x => x.q !== q) || (Z && Z.o.q && Z.o.q !== q ? { q: Z.o.q } : null); if (!r) return null; const m = Q.marks.find(k => k.q === r.q && k.x > -900), a = !m && S && S.aim(r.q); return { title: r.q.title, at: m || (a ? { x: a[0], y: a[1] } : null) }; };
  /* ========== 這張圖現在在忙什麼（r3.884.0：全遊戲只問這裡）==========
   * 有兩件不一樣的事，以前混在一起用，所以有時一起發生、有時卡著等：
   *   Q.mapBusy(圖)＝有任務「會用到」這張圖（接了還沒做也算）→ 只拿來挑地點：世界事件、懸賞不要挑這張。
   *   Q.now(1)     ＝只問怪要不要停：路上的小事件（不清場的）不算，怪照常在。
   *   Q.now()      ＝這張圖「現在正在」演戲、打任務的怪，或輪到了馬上要開始 → 平常的怪先不出、別的劇情先不開口。
   * 支線只是接了、還沒去做：不算在忙。支線在等玩家來找的（標記掛在頭上）：也不算。 */
  Q.now = sp => { const S = G.QSTAGE; if (AR.some(arOk) || (S && (S.R || S.C || S.K || (S.Z && (!sp || S.Z.q0)))) || (Q.hold && Q.hold.step && Q.hold.step.map === SC.id)) return 'play'; if (TN.cur && TN.cur.map === SC.id) return 'fight'; if (AQ.some(x => arOk(x) && !hold(x)) || [...TN.W.values()].some(o => o.map === SC.id && o.alive() && o.pr() < 4 && !(o.q && hold(o)))) return 'next'; return ''; };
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
        if (!G.goStep(o, tx, ty, Math.min(d, 4.2))) { o.x += dx / d * Math.min(d, 4.2); o.y += dy / d * Math.min(d, 4.2); } o.face = Math.sign(dx) || o.face; G.STORY.later(1, step); }; step(); }, () => done()); }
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
      if (n._qm && n._ref > 1 && Math.hypot(n.x - p[0], n.y - p[1]) > 40 && !step.walkTo) { n.px = n.hx = p[0]; n.py = n.hy = p[1]; if (!inV(n) && !inV({ x: p[0], y: p[1] })) { n.x = p[0]; n.y = p[1]; n.st = 'idle'; n._lw = 0; } }   /* 同一個人換到這張圖的另一個地方等：看得到的時候不搬，讓他自己走（記號跟著人） */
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
    const k0 = st(q.id).k || 0, W = step.wv ? waveAt(step, k0) : null, el = step.elite && (!W || W[0] === step.wv.length - 1);   /* 分波的：一次只放這一波，精英在最後一波 */
    const p = P(step), n = Math.max(0, W ? W[1] + step.wv[W[0]] - k0 : (step.n || 3) - k0), lv = (step.lv || 0) + Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1) - 2);
    const types = step.foes || SC.def.foes || ['akaoni'], ld = step.eliteT ? types.concat([step.eliteT]) : types;   /* r3.752.0：eliteT＝頭目用的種類、eliteR＝頭目體型倍率 */
    const go = () => { if (SC.id !== step.map) return; for (let i = 0; i < n; i++) { const a = i / Math.max(1, n) * 6.283, e = G.spawnOni(p[0] + Math.cos(a) * 140, p[1] + Math.sin(a) * 50, 20 + i * 12, lv, el && i === 0 && step.eliteT ? step.eliteT : types[i % types.length]); if (e) { e.qid = q.id; if (el && i === 0) { e.hp = e.hpMax = Math.round(e.hpMax * 4); e.atk = Math.round(e.atk * 1.4); e.ratio *= step.eliteR || 1.15; e.elite = step.elite; if (step.eliteU) e.au = lookOf(step.eliteU); } } }
      if (W) G.UI.toast('第 ' + (W[0] + 1) + '／' + step.wv.length + ' 波'); if (el) G.UI.banner(step.elite === '精英' ? '精英出現' : step.elite, step.eliteSub || (step.elite === '精英' ? '' : '強敵出現')); };
    Promise.all([Q.load(ld), step.eliteU ? G.ANIM.load(step.eliteU.u).catch(() => 0) : 0]).then(go, go); }
  /* eliteU＝打法照敵人種類、樣子用本人的圖（道摩的分身就是道摩的樣子）：{ u: 圖集, vm: 身高, act: { walk, idle, attack, hit, death } } */
  function lookOf(o) { const u = G.ANIM.get(o.u); if (!u) return null; if (!o._w) { const w = o._w = Object.create(u); w.act = {}; for (const k in o.act) w.act[k] = u.act[o.act[k]]; w.vm = o.vm; } return o._w; }
  Q.load = types => { const ok = (G.ENEMY_IDX ? types.filter(t => G.ENEMY_IDX[t]) : types); return ok.length && G.ASSET && G.ASSET.enemies ? G.ASSET.enemies(ok) : Promise.resolve(); };
  function build() { building = true; again = false; try { build0(); } finally { building = false; } if (again) build(); }
  function build0() { Q._bn = (Q._bn || 0) + 1;
    OLDS = []; for (const m of Q.marks) { if (m.n) Q._was = { name: m.n.name, x: m.n.x, y: m.n.y, face: m.n.face, t: G.t }; if (/:esc$/.test(m.id || '')) offN(m.n); else { if (m._an) OLDP.push(m._an); OLDS.push(...[m.st].concat(m.sts || []).filter(Boolean)); OLDP.push(...(m.ns || [])); } m._an = null; m.dead = 1; } Q.marks = []; if (Q.hold && Q.hold.step.map !== SC.id) Q.hold = null;   /* r3.21.0：同圖重建不中斷守點 */
    const id = SC.id;
    for (const q of Q.L) {
      const s = st(q.id);
      if (!s && !q.giver && avail(q)) { start(q); continue; }   // 沒有委託人的（主線）：條件達成就自動開始
      if (!s) { const g = q.giver; if (g && g.map === id && avail(q) && (!g.need || g.need())) addNpc(q, g, q.id + ':giver', g.u, g.name, () => run(g.lines || [say(g.name, q.desc || q.title)], () => { if (!st(q.id)) start(q); }), g.name); continue; }
      if (s.done) { const a = q.after2; if (a && a.map === id) addNpc(q, a, q.id + ':after', a.u, a.name, () => { const d = q._afN && Math.random() < 0.7 && G.AMB && G.AMB.dayLine ? G.AMB.dayLine(G.AMB.list.find(n => n.name === a.name) || { name: a.name }) : null; q._afN = 1; run(d || a.lines); }).qmark = ''; continue; }   /* 任務做完以後：先說那件事的後話，之後就跟平常一樣閒聊 */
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
        Q.marks.push({ ...OBK(sp), id: q.id + ':g' + i, q, x: p[0], y: p[1], label: sp.label || step.label || '調查', kind: 'look', run: () => (sp.play ? f => sp.play(q, f) : f => run(sp.lines || G.LN('53_quest.1'), f))(() => { s.got = (s.got || 0) | (1 << i); s.k = (s.k || 0) + 1; G.SAVE.markDirty(); if (s.k >= step.spots.length) next(q); else { G.UI.toast(step.text + '　' + s.k + '／' + step.spots.length); build(); } }) }); }); }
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
    const bn = Q._bn;   /* 圖載好時任務點已經重排過：那一次會自己再帶一位來，這位不留（原本同一格重排兩次就多一位跟著走） */
    G.AMB.add(e.u, p[0], p[1], { name: e.name, follow: true }).then(n => { if (n && Q._bn !== bn) { G.AMB.remove(n); return; } if (n) Q.marks.push({ id: q.id + ':esc', q, n, x: -9999, y: -9999, label: e.name, run() {} }); }); }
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
    if (s.k >= (step.n || 3)) killEnd(q, step); else if (step.wv) { const w = waveAt(step, s.k); if (w[1] === s.k) { delete Q.spawned[q.id + ':' + s.s]; G.STORY.later(50, () => { if (cur(q) === step && SC.id === step.map && s.k === w[1]) spawnFoes(q, step); }); } } else G.UI.toast(step.text + '　' + s.k + '／' + (step.n || 3)); };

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
  function stepText(q, step, s) { let t = step.text || (step.t === 'cut' || step.t === 'goto' ? '前往' + nm(step.map) : q.title); if (step.t === 'kill') t += '　' + Q.killText(step, s.k || 0); if (step.t === 'gather') t += '　' + (s.k || 0) + '／' + step.spots.length; return Q.plain(t); }
  Q.stepText = stepText;   /* r3.667.0：給新任務頁詳情用 */
  let gk = '', gv = null;   // 導引快取：任務／步驟／計數／地圖／標記數不變就不重算（避免每格 BFS）
  Q.guide = function () { const q = Q.pinned(); if (!q) return null; const s = st(q.id), step = q.steps[s.s]; if (!step) return null;
    if (Q.hold && Q.hold.q === q) return Object.assign(guide0(q, s, step), { text: (q.main ? '【主線】' : '【支線】') + step.text + '　剩 ' + Math.ceil(Q.hold.t / 60) + ' 秒' });
    const key = q.id + s.s + '|' + s.k + '|' + SC.id + '|' + Math.floor((G.t || 0) / 20) + '|' +   /* 敵人、隊伍會移動：每 20 格重看一次 */ Q.marks.length + '|' + HUB.marks.length + '|' + (G.NAV ? G.NAV.list.length : 0) + '|' + G.E.length + '|' + ACT.length + '|' + ((G.QSTAGE && G.QSTAGE.aim && G.QSTAGE.aim(q)) || []).slice(0, 2).map(v => Math.round(v / 6)) + ((G.QSTAGE && G.QSTAGE.waiting && G.QSTAGE.waiting(q)) || Q.autoWait(q) ? 'w' + AR.length : '');
    if (key === gk) { if (gv && gv.follow) { const m = gv.follow; if (m.n) [gv.x, gv.y] = G.AMB.at(m.n); else if (m.x > -999) { gv.x = m.x; gv.y = m.y; } } return gv; }   /* r3.266.0：標記被移到路邊、換位後，指引跟著最終位置（原本停在移動前的點，偏 36～156） */ gk = key; gv = guide0(q, s, step); return gv; };
  /* 卡在「先去做另一件任務」的步驟：改指那一件現在要去的地方（已接＝那一步，沒接＝委託人） */
  Q.via = id => { const q = Q.by[id], s = q && Q.active(id) && q.steps[st(id).s], g = q && q.giver; if (s) { const p = s.map === SC.id && (s.at || s.dx) ? P(s) : null; return s.aim ? s.aim() : { map: s.map, at: p, label: s.name || s.label || q.title }; } return g && g.map ? { map: g.map, who: g.pid || g.name } : null; };
  Q.mapOf = step => { const a = step && step.aim && step.aim(); return a && a.map || step && step.map; };   /* 這一步現在要去哪張圖 */
  function guide0(q, s, step) {
    const tag = q.main ? '【主線】' : q.boss ? '【委託】' : '【支線】', text = tag + stepText(q, step, s);
    /* 事件寫在任務外面的步驟（外傳希臘線、雪的歸來、砂狐的研究）：步驟自己說現在該去哪：aim() → { map 哪張圖, who 找誰（編號或名字）, at [x, y], label, any 1＝打這張圖的妖怪 } */
    const an = step.aim ? step.aim() : null, mapN = an && an.map || step.map;
    if (mapN === SC.id) { const m = Q.marks.find(k => k.q === q && k.x > -999 && !/:esc$/.test(k.id || ''));   /* 跟在身邊的同行者不算目標 */ if (m) return { text, x: m.n ? G.AMB.at(m.n)[0] : m.x, y: m.n ? G.AMB.at(m.n)[1] : m.y, label: m.label, follow: m };
      const wq = (G.QSTAGE && G.QSTAGE.waiting && G.QSTAGE.waiting(q)) || Q.autoWait(q); if (wq) return wq.at ? { text: tag + '先做完「' + wq.title + '」', x: wq.at.x, y: wq.at.y, label: '目標' } : { text: tag + '先做完「' + wq.title + '」' };
      const am = G.QSTAGE && G.QSTAGE.aim && G.QSTAGE.aim(q); if (am) return { text, x: am[0], y: am[1], label: am[3] || '目標' };
      if (step.t === 'kill') { const e = G.E.find(k => k.qid === q.id && k.st !== 'dead'); if (e) return { text, x: e.x, y: e.y, label: '目標' }; const a = ACT.find(k => k.step === step); if (a) return { text, x: a.x, y: a.y, label: a.name }; }
      /* 標記還沒出現（人還在路上、先要打完這一波、撐過時間…）：指最近的任務敵人，不然指步驟寫的地點 */
      const wo = G.E.filter(k => k.hwObj && k.hw7 && k.st !== 'dead' && k.hp > 0 && !(k.inv && k.inv())); if (wo.length) { const e = wo.reduce((a, b) => (Math.hypot(b.x - G.H.x, b.y - G.H.y) < Math.hypot(a.x - G.H.x, a.y - G.H.y) ? b : a)); return { text, x: e.x, y: e.y, label: '打壞它' }; }   /* 攻城：要打壞的拒馬、本陣、妖穴（現在打得動的） */
      const L = G.E.filter(k => k.st !== 'dead' && k.hp > 0 && !k.ally && !(k.delay > 0) && k.alpha !== 0 && k.x > -900 && (k.qid === q.id || (k.qid && k.qid[0] === '_') || k.hwq || k.boss || step.t === 'hold' || step.t === 'kill' || (G.HW && G.HW.sc))), dh = o => Math.hypot(o.x - G.H.x, (o.y - G.H.y) * 1.4);
      if (L.length) { const e = L.reduce((a, b) => (dh(b) < dh(a) ? b : a)); return { text, x: e.x, y: e.y, label: '敵人' }; }
      const hm = HUB.marks.filter(m => m.gq === q.id && m.x > -900); if (hm.length) { const m = hm.reduce((a, b) => (dh(b) < dh(a) ? b : a)); return { text, x: m.x, y: m.y, label: m.label, follow: m }; }   /* 任務自己放在地圖上的點（gq＝任務代號） */
      const sz = G.SZST && G.SZST.cur, sn = sz && !sz.dead && !sz.fired && sz.id === SC.id && sz.s.near && !sz.s.repeat && sz.C[sz.s.near]; if (sn && sn.x > -900) return { text, x: sn.x, y: sn.y, label: sz.s.label || sn.name || '目標' };   /* 終章：走過去找他說話才開演的人 */
      if (an) { const w = an.who && G.NPC.concat(G.AMB ? G.AMB.list : []).find(n => n && n.x > -900 && (n.pid === an.who || n.name === an.who)), p = w ? [w.x, w.y] : an.at; if (p) return { text, x: p[0], y: p[1], label: an.label || (w && w.name) || '目標' };
        const ZM = G.QSTAGE && G.QSTAGE.Z ? Q.marks.concat(G.QSTAGE.Z.marks || []).filter(m => m._z && m.x > -900) : []; if (ZM.length) { const m = ZM.reduce((a, b) => (dh(b) < dh(a) ? b : a)); return { text, x: m.x, y: m.y, label: m.label }; }
        const A = an.any ? G.E.filter(k => k.st !== 'dead' && k.hp > 0 && !k.ally && !(k.delay > 0) && k.x > -900) : []; if (A.length) { const e = A.reduce((a, b) => (dh(b) < dh(a) ? b : a)); return { text, x: e.x, y: e.y, label: '敵人' }; } }
      const hg = G.HW && G.HW.fight && G.HW.fight.guard; if (hg) return { text, x: hg.x, y: hg.y, label: '守在這裡' };
      if (step.at && !(G.HW && G.HW.sc)) { const p = P(step); if (p && dh({ x: p[0], y: p[1] }) > G.HERO_H * 1.6) return { text, x: p[0], y: p[1], label: step.name || step.label || '目標' }; }
      return { text }; }
    return { text, map: mapN }; };   /* r3.894.0：不在這張圖＝只寫要去哪張圖，怎麼走由 52_hub 的 HUB.to 算（原本這裡和 65 各寫一份，外傳、神州、探索區、看板委託都沒有指路） */

  /* ---------- 封印門 ---------- */
  const postAfter = (q, d) => !!q && (q.postBoss || ((d || 0) < 20 && [].concat(q.after || []).some(a => Q.by[a] && Q.by[a].ch === q.ch && postAfter(Q.by[a], (d || 0) + 1))));   /* r3.789.0：接在頭目後任務後面的（例：c11_def 神社的難民、c1_x3）也算頭目後，不當封印門條件（原本會卡死：要先打頭目才接得到） */
  Q.isPostBoss = q => postAfter(q);
  Q.gateNeed = function (c) { const L = Q.L.filter(q => q.main && q.ch === c && !postAfter(q) && q.id !== 'story_main');   /* r3.305.1：劇情目標（107 的 story_main）只是顯示用、永遠不會完成，不算開門條件 */ const left = L.filter(q => !Q.isDone(q.id)); return { all: L.length, left }; };
  const on0 = WD.onEnter; WD.onEnter = function (id) { const d = G.D.scenes[id], c = HUB.chOf(id);
    if (d && d.boss && c && id === HUB.bossOf(c) && !F()['boss_' + id]) { const g = Q.gateNeed(c);
      if (g.all && g.left.length) { const b = d.boss; d.boss = null; try { on0.call(this, id); } finally { d.boss = b; }
        G.SC.lock.east = '封印門還關著'; Q.gate = { id, c }; gateMark(); build();   /* 封印門的牌子放好再排一次：站位的人一進圖就站在定位，不會過一會才讓開 */ return; } }
    Q.gate = null; const r = on0.call(this, id); const mod = Q.bossMod[id];
    if (mod && d && d.boss && !F()['boss_' + id]) setTimeout(() => { if (SC.id !== id) return; const m = mod(); if (!m) return;
      for (const e of G.E) if (e.boss && !e._mod) { e._mod = 1; if (m.hp) e.hp = e.hpMax = Math.round(e.hpMax * m.hp); if (m.atk) e.atk = Math.round(e.atk * m.atk); }
      if (m.msg) G.UI.toast(m.msg); }, 2600);
    return r; };
  Q.gateText = () => { const g = Q.gate; if (!g || g.id !== SC.id) return ''; const L = Q.gateNeed(g.c).left; return L.length ? '封印門還關著：還缺「' + L.map(q => q.title).join('」「') + '」' : '封印門：可以打開了'; };
  function gateMark() { const g = Q.gate; if (!g || g.id !== SC.id) return; const d = SC.def, n = (d.nodes || {}).center || d.start, p = SC.snap ? SC.snap(n[0] + 40, n[1], 'open', 160) || n : n;   /* r3.305.1：往左移，避開右下技能鍵 */
    const m = { id: 'gate', x: p[0], y: p[1], label: '封印門', kind: 'look', run() { const need = Q.gateNeed(g.c);
      if (need.left.length) G.DLG.start([...G.LN('gate.1'), say('soma', '還缺：' + need.left.map(q => q.title).join('、'))]);
      else G.DLG.start([...G.LN('gate.2'), act(() => { Q.gate = null; HUB.marks = HUB.marks.filter(k => k !== m); delete G.SC.lock.east; on0.call(WD, SC.id); })]); } };
    HUB.marks = HUB.marks.filter(k => k.id !== 'gate').concat([m]); }

  /* ---------- 城內任務傳送點（回訪舊地圖、任務地圖） ---------- */
  Q.trip = {};   // { mapId: { label, need() } }：在兩岸城驛馬所旁出現「前往 ○○」
  const QTXT = G.DATA['53_quest'].QTXT;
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
  const s0 = G.STORY.step; G.STORY.step = function () { for (const m of Q.marks) if (m.n && m.x > -999) [m.x, m.y] = G.AMB.at(m.n); s0.call(G.STORY); holdStep(); try { turnStep(); } catch (x) { console.warn('qturn', x); } try { autoStep(); } catch (x) { console.warn('qauto', x); } try { opStep(); } catch (x) { console.warn('qopen', x); } lostStep();
    /* r3.52.0：每秒檢查一次——條件剛成立的任務（章節旗標、擊敗頭目、抉擇等在進圖之後才成立）立刻出現，不用換圖 */
    if (G.t % 60 === 0 && !building && !SC.trans && !G.DLG.active() && Q.L.some(q => !st(q.id) && avail(q) && (!q.giver || (q.giver.map === SC.id && (!q.giver.need || q.giver.need()) && !Q.marks.some(m => m.id === q.id + ':giver'))))) build(); };   // 記號／互動點跟著 NPC
  // 任務 NPC 的頭上記號
  const dm0 = G.STORY.drawMarks; G.STORY.drawMarks = function () { dm0.call(G.STORY); const ctx = G.ctx;
    for (const m of Q.marks) { if (!m.qmark || m.hide || m.x < -999 || Q.shadowed(m)) continue; const al = m.n ? (m.n.alpha === undefined ? 1 : m.n.alpha) : m._ld && G.t - m._ld < 240 ? 0 : 1; if (al < 0.05) continue;   /* 人還沒載入、還在淡入：記號跟著人一起出現（原本記號先跳出來，人才慢慢出現） */
      const ow = G.STAND.owner(m), o = ow || m, y9 = o.y - G.HERO_H * SC.depth(o.y), top = (G.markTop ? G.markTop(o.x, o.y, y9, m.label, ow) : y9) - Math.sin(G.t * 0.1) * 3;
      SC.over(o, top, () => { ctx.translate(0, -24 * G.FS() + (o._tdy || 0)); o._trQ = G.RN;   /* 就在名牌正上方 */ ctx.globalAlpha *= al; ctx.fillStyle = m.main ? '#ffd65a' : '#9fe0ff'; ctx.strokeStyle = 'rgba(20,10,6,.9)'; ctx.lineWidth = 3;
        ctx.font = `900 ${22 * G.FS()}px ${G.FONT}`; ctx.textAlign = 'center'; ctx.strokeText(m.qmark === '!' ? '！' : '？', 0, 0); ctx.fillText(m.qmark === '!' ? '！' : '？', 0, 0); }); } };
  /* 同一位置（30px 內）多個任務：主線＞對話目標＞委託；被蓋過的不畫也不選 */
  const pri = m => (m._z ? 8 : /:after$/.test(m.id || '') ? -1 : 0) + (m.main ? 4 : 0) + (m.qmark === '?' ? 2 : m.qmark === '!' ? 1 : 0);   /* 正在演的現場戲最先，任務做完後的閒聊最後 */
  Q.shadowed = m => Q.marks.some(o => o !== m && o.q && o.x > -999 && Math.hypot(o.x - m.x, o.y - m.y) < 30 && (pri(o) > pri(m) || (pri(o) === pri(m) && Q.marks.indexOf(o) < Q.marks.indexOf(m))));
  Q.busy = (x, y, who) => Q.marks.some(m => m.q && Math.hypot(m.x - x, m.y - y) < 80 && !(who && m.n && m.n !== who));   /* who＝那個點是誰的：旁邊剛好站著另一個有任務的人，不影響他 */
  Q.pri = pri;
  /* 某章主線（含打完頭目後的後日談）是否都結束：已完成，或條件永遠不成立（未開始且 need 不成立）者不擋 */
  Q.mainDone = c => Q.L.filter(q => q.ch === c && q.main).every(q => { const s = st(q.id); return s ? !!s.done : !(!q.need || q.need()); });
  // HUB 的目標：任務優先（劇情腳本自己的目標仍最優先，見 52_hub）
  const g0 = HUB.goal; HUB.goal = function () { const t = G._mainOnly ? '' : TR(); if (t === 'off') return null; const r = g0(); if (t && (Q.active(t) || /^bd:/.test(t))) return Q.guide() || r; if (r && /祈願石|時雨|神社|兩岸城/.test(r.text) && !Q.pinned()) return r; return Q.guide() || r; };

  /* ---------- 選單「任務」頁 ---------- */
  const M = G.MENU; if (M && M.TABS) { if (!M.TABS.includes('任務')) M.TABS.push('任務'); 
    }
  /* r3.787.0：任務人物一定有身體。任務點是「人」（對話對象、收集點的人物），但這一步沒有指定外觀、也沒有現成的人站在旁邊 → 補一個身體。
     外觀依序找：同名人物在別的任務裡用過的外觀 → 頭目／特殊外觀表 → 依身分（代表、婆婆、老人、士兵、河童、狐、天狗、鬼、商人…）的通用村民。
     夥伴（小雪、白丸等跟著走的人）、物件（石頭、符紙…、有物件圖的點）、現場戲的點、找不到合適外觀的妖怪不補。換步驟／換圖時跟任務點一起收掉。 */
  { const BODY = G.DATA['53_quest'].BODY;   /* e:＝借妖怪圖集的待機動作 */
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
    let bt = 0; (function hk() { if (!G.STORY || !G.STORY.step) return G.WAIT(hk, 80); const s0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { s0(); if (++bt % 30 || SC.trans) return; for (const m of Q.marks) { try { bodyFor(m); } catch (x) { console.warn('qbody', x); } } }; })();
    Q.bodyFor = bodyFor; }
}));

/* ■ 61_qwave
 *           ・調查點有人說話（不是蒼真）→ 該點站一個人（專屬圖優先，否則依名字用通用村民圖；「回聲」用靈光），標記改為「對話」。
 *           ・支線任務在任務／副本地圖（Q_／D_）只有對話／調查 → 進圖先擊退 3 波怪（每波 3～4 隻，第 3 波帶精英，不重生），
 *             清完目標 NPC 才從畫面邊走進來。進度存在任務狀態（wv），中途離開下次從第 1 波重來；清完不再重複。
 *           ・同步每 20 幀一次，不逐幀掃描。
 * 依賴    : 53_quest（Q.marks、Q.L、Q.build、Q.load）、20_npc（AMB）、59_stage（STAGE.find）、02_scene。
 */
G.MOD(630, '61_qwave', (function () {
  'use strict';
  const Q = G.QST, SC = G.SC, H = G.H; if (!Q) return;
  const qs = () => G.SAVE.data.qs || (G.SAVE.data.qs = {});
  const cur = q => { const s = qs()[q.id]; return s && !s.done ? q.steps[s.s] : null; };
  const lines = L => { try { return typeof L === 'function' ? L() : L; } catch (e) { return null; } };
  const alive = G.FN.alive;
  /* ---------- 調查點上的人 ---------- */
  function genU(n) { if (/鬼/.test(n)) return 'n_t_oni_veteran'; if (/巡檢|武士|守|兵/.test(n)) return 'n_t_human_guard'; if (/村長/.test(n)) return 'n_village_chief'; if (/婆/.test(n)) return 'n_t_human_elder'; if (/代表|老|爺|長/.test(n)) return 'n_old_man';
    if (/婆|娘|姬|姐|妹|女|阿[絹松紺]|[景緒雪音葉花子]$/.test(n)) return 'n_t_human_townswoman'; return 'n_t_human_carrier'; }
  const PEO = {};   // markId → { a, kind }
  const NONHUMAN = /鶴|鳥|鼬|靈|魂/;
  function speaker(m) { if (m.q && m.kind === 'talk' && !/:g\d+$/.test(m.id) && !m.near && m.x > -999 && !(W.on && W.on.q === m.q)) {   /* r3.52.0：對話標記上沒有人（沒指定人物圖、或人物載入失敗）→ 等 3 秒後補一個人站上去 */
      if (m.n || m.st || m.led || (m.sts && m.sts.length) || (m.ns && m.ns.length) || (m.re && m.re.length)) return null; if (G.QSTAGE && G.QSTAGE.manned && G.QSTAGE.manned(m)) return null;   /* 任務現場自己排了人或妖怪站在這裡 → 不再補人 */
      m.t0 = m.t0 || G.t; if (G.t - m.t0 < 180) return null; const w = m.label; return w && w !== '蒼真' ? w : null; }
    if (!m.q || !/:g\d+$/.test(m.id)) return null; const step = cur(m.q); if (!step || step.t !== 'gather') return null;
    const sp = (step.spots || [])[+m.id.split(':g')[1]], L = sp && lines(sp.lines); const w = L && L[0] && (G.WN ? G.WN(L[0]) : L[0].who);
    /* r3.266.0：承載物——調查點是「人」還是「物」不再只看第一句是誰說的。
       ・sp.carrier 明確指定：{ who: 站在點上的人（null＝沒有人）, side: 站在旁邊說話的人 }
       ・沒指定：點的名稱就是那個人（甚藏、梅乃婆婆的帳篷…）才站人；名稱是東西（布街的黑布、渡口的船頭、「地」之架…）→ 留在原地當物件，
         說話的人若不是隊友，就站在物件旁邊（m.side），不再把物件換成人、也不搬走標記 */
    if (sp && sp.place) return null;   /* 這個點是地方（荒廢的拜殿），不是人：不放人 */
    if (sp && sp.carrier) { const c = sp.carrier; m.side = c.side || null; m.cast = c.cast || null; return c.who || null; }
    if (!w || w === '蒼真') return null; const lab = (sp && sp.label) || '';
    if (w === lab || lab.indexOf(w) >= 0 || (lab && w.indexOf(lab) >= 0)) return w;
    if (!PARTY.test(w)) m.side = w; return null; }
  const PARTY = /^(小雪|白丸|葛葉|颯|汐音|茨木|晴明|里歐|蒼真|建御雷|役小角|源賴光)$/;
  /* r3.266.0：站在物件旁邊說話的人（不搬標記；點他或點物件都一樣） */
  function placeSide(m) { const L = [].concat(m.side || [], (typeof m.cast === 'function' ? m.cast() : m.cast) || []), OFF = [[64, 6], [-64, 6], [110, -14], [-110, -14]];
    L.forEach((who, i) => { const k = 'side:' + m.id + ':' + who; if (PEO[k]) { const o = PEO[k]; if (o.a && o.a.amb && !(G.AMB && G.AMB.list.includes(o.a))) delete PEO[k]; else return; }
      const sid = SC.id, o = PEO[k] = { sid }, f = G.STAGE && G.STAGE.find(who), x = m.x + OFF[i % 4][0], y = m.y + OFF[i % 4][1], talk = () => { if (Q.marks.includes(m)) { G.UI.near = null; Q.tapQ = m.q ? m.q.id : null; m.run(); } };
      if (f && (f.k === 'an' || f.k === 'npc' || f.k === 'pa')) { const key = f.k !== 'npc' && f.key && f.key(); if (f.k !== 'npc' && !key) return; const a = o.a = f.k === 'npc' ? { npc: f.npc, name: who, x, y, face: -1 } : { anim: key, hk: f.hk || 1, nat: f.nat || 1, name: who, x, y, face: -1 }; a.onTalk = talk; G.NPC.push(a);
        if (a.anim) Promise.resolve(G.ANIM.load(key)).then(u => { if (!u || !u.act) return; a.u = u; if (f.k === 'pa' && G.PARTY && G.PARTY.DEF[f.id]) { const D = G.PARTY.DEF[f.id]; a.hk = D.ratio * (u.refH || 130) / (D.refH({ id: f.id }) || 130); } const c = Object.keys(u.act).filter(n => /idle|stand/.test(n) && !/arm|fx|shadow/.test(n)).sort((p, q) => p.length - q.length)[0] || Object.keys(u.act)[0]; a.clip = u.act[c]; }, () => 0); return; }
      if (!G.AMB) return; G.AMB.add(f && f.k === 'amb' ? f.u : genU(who), x, y, { name: who, hold: true, pace: 1, px: x, py: y, R: 110, noMerge: 1, onTalk: talk }).then(a => { if (!a) return; if (SC.id !== sid || PEO[k] !== o) { G.AMB.remove(a); return; } o.a = a;
        if (!a.qnew || a._ref > 1) { if (!a.qnew) o.reuse = 1; if (a.shop || /clerk|smith|merchant|shop|doctor/.test(a.role || '')) { o.a = null; return; } const { vw } = SC.view(), vis = p => Math.abs(p - SC.cam.x) < vw / 2 + 60; a.hx = x; a.hy = y; a.roam = 0; a.R = 110; if (!vis(a.x) && !vis(x)) { a.x = x; a.y = y; a.st = 'idle'; } else { a.st = 'walk'; a.tx = x; a.ty = y; a._lw = 1; a._lx = x; } }   /* r3.885.0：看得到的時候用走的，不瞬間搬過去 */   /* 同圖本來就有這個人（67_cast 借用）→ 請他走到物件旁；店家、服務人員不搬 */
        a.qp = 1; a.evOff = 0; a.face = -1; a.hold = true; }); }); }
  function placePeople() { const sid = SC.id;
    for (const m of Q.marks) { const who = speaker(m); if (m.side || m.cast) placeSide(m); if (!who) continue; m.kind = 'talk'; m.label = who; if (PEO[m.id]) { const o = PEO[m.id];
        if (o.a && o.a.amb && !o.a.wisp && !(G.AMB && G.AMB.list.includes(o.a))) { delete PEO[m.id]; }   else if (o.a && !o.a.amb && !o.a.wisp && !o.reuse && G.AMB && G.AMB.list.some(n => n._dw && n.name === o.a.name)) { const a0 = o.a; G.NPC = G.NPC.filter(x => x !== a0); delete PEO[m.id]; }   /* 住在這裡的本人來了：臨時站著的那個退場，記號改跟著本人 */   /* r3.52.0：站位的人被合併／移除了 → 重新找人站上去（原本標記跟著已移除的人，只剩地上的框） */
        else { if (o.a && o.a.x !== undefined) { m.x = o.a.x; m.y = o.a.y; if (o.a.amb) { o.a.qp = 1; o.a.evOff = 0; } } continue; } }
      const o = PEO[m.id] = { sid }; if (who === '回聲' || (NONHUMAN.test(who) && !(G.STAGE && G.STAGE.find(who)))) { o.a = { name: who, x: m.x, y: m.y, wisp: 1 }; G.NPC.push(o.a); continue; }
      /* r3.366.0：同一人有兩個以上任務點（例：冬乃同時有 ? 與 !）→ 共用已站好的那位，不再另生一個同名的人 */
      const sm = n => n && n.name && (G.CAST ? G.CAST.same(n.name, who) : n.name === who), dupP = Object.keys(PEO).find(k => k !== m.id && PEO[k].sid === sid && PEO[k].a && !PEO[k].a.wisp && PEO[k].a.x > -999 && sm(PEO[k].a));
      if (dupP) { o.a = PEO[dupP].a; o.reuse = 1; m.x = o.a.x; m.y = o.a.y; continue; }
      const ex = G.AMB && G.AMB.list.find(n => (G.CAST ? G.CAST.same(n.name, who) : n.name === who) && !Object.values(PEO).some(x => x.a === n));   // 村裡本來就有這個人：叫他站到調查點
      if (ex) { o.a = ex; o.reuse = 1; m.x = ex.x; m.y = ex.y; Object.assign(ex, { hold: true, qp: 1, evOff: 0,   /* r3.885.0：不把人搬過去：他在哪裡，記號就在哪裡 */ onTalk: () => G.CAST ? G.CAST.talk(ex) : (Q.marks.includes(m) && (G.UI.near = null, m.run())) }); continue; }   /* r3.30.0：同一人有多件委託 → 選單（不再藏起其他委託） */
      const f = G.STAGE && G.STAGE.find(who);
      if (f && (f.k === 'an' || f.k === 'npc' || f.k === 'pa')) { const key = f.k !== 'npc' && f.key && f.key(); const a = o.a = f.k === 'npc' ?   /* r3.266.1：夥伴（pa）用自己的圖，不再補成路人 */ { npc: f.npc, name: who, x: m.x, y: m.y, face: 1 } : { anim: key, hk: f.hk || 1, nat: f.nat || 1, name: who, x: m.x, y: m.y, face: -1 }; G.NPC.push(a);
        if (a.anim) Promise.resolve(G.ANIM.load(key)).then(u => { if (!u || !u.act) return; a.u = u; const k = Object.keys(u.act).filter(n => /idle|stand/.test(n) && !/arm|fx|shadow/.test(n)).sort((x, y) => x.length - y.length)[0] || Object.keys(u.act)[0]; a.clip = u.act[k]; }, () => 0); continue; }
      if (G.AMB) G.AMB.add(f && f.k === 'amb' ? f.u : genU(who), m.x, m.y, { name: who, hold: true, pace: 1, px: m.x, py: m.y, onTalk: () => { if (Q.marks.includes(m)) { G.UI.near = null; Q.tapQ = m.q ? m.q.id : null; m.run(); } } }).then(a => { if (!a) return; if (SC.id !== sid || PEO[m.id] !== o) { G.AMB.remove(a); return; } o.a = a; a.face = H.x < a.x ? -1 : 1; }); } }
  function clearPeople() { for (const k in PEO) { const o = PEO[k]; if (o.a && !o.reuse) { if (o.a.amb && G.AMB) G.AMB.remove(o.a); else G.NPC = G.NPC.filter(x => x !== o.a); } delete PEO[k]; } }
  /* 回聲：淡藍靈光 */
  const dn0 = G.drawNpc; G.drawNpc = function (n) { if (!n.wisp) return dn0(n); const c = G.ctx, s = SC.depth(n.y), a = 0.45 + 0.25 * Math.sin(G.t * 0.09), y = n.y - 40 * s + Math.sin(G.t * 0.05) * 4;
    const g = c.createRadialGradient(n.x, y, 2, n.x, y, 26 * s); g.addColorStop(0, `rgba(220,240,255,${a})`); g.addColorStop(1, 'rgba(120,170,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(n.x, y, 26 * s, 0, 6.283); c.fill(); };
  /* ---------- 支線波次 ---------- */
  const W = G.QWAVE = { on: null, N: 3, PEO };
  const needWave = q => { const step = cur(q); if (!step || step.map !== SC.id || !/^(Q_|D_)/.test(SC.id) || !/talk|look|gather|choice/.test(step.t)) return false;
    const s = qs()[q.id]; return s.wv !== s.s; };
  /* r3.152.1：任務安全區（有居民的 Q_ 圖）要打波次時，先不算安全區、居民不出來；清完才變安全區、居民才出現 */
  const needAt = id => { const sv = SC.id; SC.id = id; try { return Q.L.some(needWave); } finally { SC.id = sv; } };
  if (G.AMB) { const ae0 = G.AMB.enter; G.AMB.enter = function (id) { const d = G.D.scenes[id], m = G.WORLD && G.WORLD.meta && G.WORLD.meta[id]; W.held = null;
    if (d && m && m.safe && /^Q_/.test(id)) { d.safe = true; if (needAt(id)) { d.safe = false; W.held = id; const A = G.AMB; A.list = []; A.bubs = []; A.conv = null; A.sid = id; return; } }
    return ae0.apply(this, arguments); }; }
  function hideQ(q) { if (G.HUB && G.HUB.marks) G.HUB.marks = G.HUB.marks.filter(m => m.q !== q); for (const m of Q.marks) if (m.q === q && m.n) { m.n.x = -9999; m.n.wvHide = 1; } }
  function wave() { const w = W.on, types = SC.def.foes && SC.def.foes.length ? SC.def.foes : ['akaoni'], lv = Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1) - 2), n = 3 + (w.i % 2);
    const go = () => { if (W.on !== w || SC.id !== w.sid) return; for (let i = 0; i < n; i++) { const side = i % 2 ? 1 : -1, e = G.spawnOni(H.x + side * (240 + i * 30), H.y + (i % 3 - 1) * 40, 10 + i * 12, lv, types[i % types.length]);
      if (e) { e.wv = 1; if (w.i === W.N - 1 && i === 0) { e.hp = e.hpMax = Math.round(e.hpMax * 3); e.atk = Math.round(e.atk * 1.3); e.ratio *= 1.12; e.elite = '精英'; } } }
      w.spawned = 1; G.UI.toast('第 ' + (w.i + 1) + '／' + W.N + ' 波'); if (w.i === W.N - 1) G.UI.banner('精英出現', '擊退後委託對象才會現身'); };
    w.spawned = 0; Q.load(types).then(go, go); }
  function startWave(q) { SC.auto = false; for (const e of G.E) if (!e.qid && !e.bb) e.hp = 0; G.E = G.E.filter(e => e.qid || e.bb);
    W.on = { q, i: 0, sid: SC.id, t: 0 }; hideQ(q); G.UI.banner('有妖怪擋路', '擊退 ' + W.N + ' 波，委託對象才會現身'); G.STORY.later(60, wave); }
  function endWave() { const w = W.on; W.on = null; const s = qs()[w.q.id]; if (s) { s.wv = s.s; G.SAVE.markDirty(); }
    Q.build(); for (const m of Q.marks) if (m.q === w.q) { const n = m.n; if (n) { const tx = m.x, ty = m.y, side = tx > H.x ? 1 : -1, { vw } = SC.view(); n.wvHide = 0; n.x = Math.max(30, Math.min(SC.def.w - 30, H.x + side * vw * 0.55)); n.y = ty; n.st = 'walk'; n.tx = tx; n.ty = ty; n.hold = false; n.onArrive = k => { k.hold = true; k.st = 'idle'; }; } }
    G.UI.banner('妖怪退散了', '委託對象出現了'); if (W.held && W.held === SC.id) { SC.def.safe = true; W.held = null; G.AMB.enter(SC.id); } }
  function waveStep() { const w = W.on; if (!w) return; if (SC.id !== w.sid) { W.on = null; return; } hideQ(w.q);
    if (!w.spawned || G.DLG.active()) return; if (G.E.some(e => e.wv && alive(e))) return; if (++w.i >= W.N) endWave(); else wave(); }
  const ob0 = G.STORY.objective.bind(G.STORY);
  G.STORY.objective = function () { const w = W.on; if (!G._mainOnly && w && SC.id === w.sid) return (w.q.main ? '【主線】' : '【支線】') + '擊退妖怪　第 ' + Math.min(W.N, w.i + 1) + '／' + W.N + ' 波'; return ob0(); };
  /* ---------- 掛勾 ---------- */
  const en0 = G.STORY.onEnter.bind(G.STORY);
  G.STORY.onEnter = function (id) { clearPeople(); W.on = null; en0(id); G.STORY.later(50, () => { if (SC.id !== id || W.on) return; const q = Q.L.find(needWave); if (q) startWave(q); }); };
  let tk = 0; const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0(); if (++tk % 20) return; try { placePeople(); waveStep(); } catch (e) { console.warn('qwave', e); } };
}));

/* ■ 95_board
 * 說明    : 委託公告板（藥路聚落 W_R01_01、兩岸城 hub_city）：隨機委託，補第一章起的練功與收入。
 *           ・板上同時 3 張；30 分鐘或章節進度改變時換新；最多同時接 3 張。
 *           ・種類：討伐（某圖打倒 N 隻妖怪）、採集（某圖發光採集點 N 處）、精英（某圖出現的精英 1 隻）、送信（交給某位居民）。
 *           ・地圖從去過、可戰鬥的章節地圖挑（第一章走得到的都算），近的章節比較多，跟道場的掛札不重複（pickMap），等級＝地圖等級。
 *           ・完成即結算（不用回板子）：經驗＝同級擊殺 ×10～16、錢、素材；精英／採集有機率給精品以上裝備。
 *           ・進行中的委託：目標地圖會有標記（採集點、精英、收信人），HUD 目標列顯示進度。
 * 存檔    : save.board { gen, P, offer[], act[] }。
 * 依賴    : 52_hub（marks、cur）、53_quest（Q.guide 外掛）、07_rpg（gainExp／roll／addItem／onKill）、03_actors（spawnOni）、20_npc（AMB）、22_event（seen）。
 */
G.MOD(940, '95_board', (function () {
  'use strict';
  const SC = G.SC, H = G.H, HUB = G.HUB, Q = G.QST, R = G.RPG; if (!HUB || !Q) return;
  const BD = () => { const s = G.SAVE.data; return s.board || (s.board = { gen: 0, P: 0, offer: [], act: [] }); };
  const POS = { W_R01_01: [560, 630], hub_city: [600, 470] };   // r3.56.0：聚落公告板移到勘婆攤位旁的路邊   // 聚落：勘婆與阿松之間的路邊；兩岸城：城中央左側店前
  const nm = G.FN.mapName, rnd = G.FN.pick, ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const MAX = 3, LIFE = 30 * 60000;
  /* ---------- 可用地圖 ---------- */
  const C1 = ['W_R01_01', 'W_R01_02', 'W_R01_03', 'W_R01_04', 'W_R01_05', 'W_R01_05B', 'W_R01_06', 'W_R01_07'];   /* 第一章是一條路走到底：去過的、下一張走得到的都算；赤鬼還沒打完、風口的頭目還沒打完的不算 */
  function pool() { const P = Math.min(12, HUB.cur()), s = G.SAVE.data, seen = s.seen || {}, f = s.flags || {}, out = [], ok = id => (id === 'W_R01_03' || id === 'W_R01_04' ? !!(s.cleared || {})[id] : id === 'W_R01_07' ? !!f.nest : true);
    for (let i = 1; i < C1.length; i++) if (ok(C1[i]) && (P > 1 || seen[C1[i]] || ((seen[C1[i - 1]] || i === 1) && ok(C1[i - 1])))) out.push(C1[i]);
    for (let c = 2; c <= Math.min(12, P); c++) for (const id of (G.WORLD.chapters[c] || [])) { const d = G.D.scenes[id]; if (d && !d.boss && !d.safe && !d.dungeon && (seen[id])) out.push(id); }
    return out.filter(id => G.D.scenes[id] && !(Q.L || []).some(q => { const c = q.main && Q.active(q.id) && Q.cur(q.id); return c && c.map === id; })); }   /* 主線正在這張圖的先不貼 */
  /* 三塊看板（水車村、兩岸城的公告板、道場的掛札）共用：目前這一章 60%、前一章 25%、更早的 15%（全破以後每一章一樣多）；
   * 三塊板子上已經貼的、正在做的不重複，最近貼過的 5 張先不抽；地圖不夠時才放寬。own＝自己這一輪已經選的 */
  function pickMap(own) { const b = BD(), L = pool(), P = Math.min(12, HUB.cur()), dj = ((G.DOJO && G.DOJO.st && G.DOJO.st().bd) || {}).offer || [], rec = b.rec || (b.rec = []), on = new Set([].concat(own || [], b.offer.map(o => o.map), b.act.map(o => o.map), dj.filter(o => !o.done).map(o => o.map)));
    let C = L.filter(m => !on.has(m) && !rec.includes(m)); if (!C.length) C = L.filter(m => !on.has(m)); if (!C.length) C = L.filter(m => !(own || []).includes(m)); if (!C.length) C = L; if (!C.length) return null;
    const ch = m => (HUB.chOf && HUB.chOf(m)) || 1, all = !!(G.SAVE.data.flags || {}).gameClear, G9 = {}; for (const m of C) { const c = ch(m), k = all ? c : c >= P ? 'a' : c === P - 1 ? 'b' : 'c'; (G9[k] = G9[k] || []).push(m); }
    const ks = Object.keys(G9), W = k => (all ? 1 : { a: 60, b: 25, c: 15 }[k]); let r = Math.random() * ks.reduce((t, k) => t + W(k), 0), k9 = ks[0]; for (const k of ks) { k9 = k; if ((r -= W(k)) < 0) break; }
    const m = rnd(G9[k9]); rec.push(m); if (rec.length > 5) rec.splice(0, rec.length - 5); return m; }
  const lvOf = id => Math.max(1, (G.D.scenes[id] || {}).lv || 1);
  /* ---------- 產生委託 ---------- */
  function make(own) { const map = pickMap(own); if (!map) return null; const lv = lvOf(map), t = rnd(HUB.cur() >= 2 ? ['kill', 'kill', 'gather', 'elite', 'deliver'] : ['kill', 'kill', 'gather', 'elite']);   /* r3.231.0：第一章的村子沒有店，不出採買委託 */
    const o = { id: 'b' + Date.now().toString(36) + ri(100, 999), t, map, lv, k: 0 };
    if (t === 'kill') { o.n = ri(6, 10); o.title = '討伐：' + nm(map); o.desc = '在「' + nm(map) + '」打倒妖怪 ' + o.n + ' 隻'; o.who = rnd(['巡檢孫六', '村長', '樵夫', '藥商']); }
    if (t === 'gather') { o.n = ri(3, 5); o.kind = rnd([['草藥', '藥舖要的山草藥'], ['妖氣結晶', '鍛冶要的妖氣結晶'], ['遺失的貨物', '商隊掉落的貨物']]); o.title = '採集：' + o.kind[0]; o.desc = '在「' + nm(map) + '」找到' + o.kind[1] + ' ' + o.n + ' 處'; }
    if (t === 'elite') { o.n = 1; o.title = '精英討伐：' + nm(map); o.desc = '「' + nm(map) + '」出現了凶暴的精英妖怪'; }
    if (t === 'deliver') { const town = HUB.cur() >= 2 ? 'hub_city' : 'W_R01_01'; o.map = town; o.lv = Math.max(1, G.RPG.d().lv);
      o.to = null; o.buy = 2; o.n = 1; o.cost = 10 + o.lv * 2; o.item = rnd(['藥包', '針線', '茶碗', '一束草藥', '護符', '鹽', '燈油']); o.title = '採買：' + o.item; o.desc = '到' + nm(town) + '的藥舖、雜貨店或茶屋，用 ' + o.cost + ' 文買「' + o.item + '」'; }   /* r3.220.0：送東西改成「買了帶回告示牌」（原本交給居民，常和居民自己的對話搶位置而交不了） */
    return o; }
  function refresh(force) { const b = BD(), P = HUB.cur(); if (b.v !== 2) { b.v = 2; b.gen = 0; }   /* 選地圖的規則改過：舊的那一批換掉 */ if (!force && b.offer.length && Date.now() - b.gen < LIFE && b.P === P) return; b.gen = Date.now(); b.P = P; b.offer = [];
    for (let i = 0; i < 8 && b.offer.length < 3; i++) { const o = make(b.offer.map(x => x.map)); if (o && !b.offer.some(x => x.map === o.map && x.t === o.t)) b.offer.push(o); } named(b); try { if (G.FUMU && !b.act.some(x => x.fk)) { const m = pickMap(b.offer.map(x => x.map)), fo = m && G.FUMU.bountyOffer(m, lvOf(m)); if (fo) b.offer.unshift(fo); } } catch (x) { console.warn(x); } G.SAVE.markDirty(); }   /* r3.257.0：懸賞封務眾 */
  /* 各章的第一件支線都改成在村裡接的專屬任務（104_side）：以前貼出來、接下來還沒做完的「指名」收掉，改去找本人接 */
  function named(b) { const old = b.act.filter(x => x.s2a); if (old.length) { for (const o of old) try { unB(o); } catch (x) {} b.act = b.act.filter(x => !x.s2a); G.SAVE.markDirty(); } b.offer = b.offer.filter(x => !x.s2a); }
  /* ---------- 結算 ---------- */
  function est(o) { const lv = Math.max(o.lv, Math.min(G.RPG.d().lv, o.lv + 6)), k = o.t === 'elite' ? 16 : o.t === 'gather' ? 12 : o.t === 'deliver' ? 8 : 10 + o.n * 0.4;
    return { exp: Math.round((10 + lv * 6) * k), gold: Math.round((20 + lv * 8) * (k / 3)), gear: o.t === 'elite' ? '必得精品裝備' : o.t === 'gather' ? '可能有裝備' : '' }; }
  function reward(o) { const lv = Math.max(o.lv, Math.min(G.RPG.d().lv, o.lv + 6)), k = o.t === 'elite' ? 16 : o.t === 'gather' ? 12 : o.t === 'deliver' ? 8 : 10 + o.n * 0.4, d = G.RPG.d();
    const exp = Math.round((10 + lv * 6) * k), gold = Math.round((20 + lv * 8) * (k / 3)); R.gainExp(exp); d.gold += gold; const mk = Object.keys(R.MATS), m = rnd(mk); d.mats[m] = (d.mats[m] || 0) + 2 + Math.floor(lv / 10);
    let tx = '經驗 +' + exp + '　錢 +' + gold + '　' + R.MATS[m].n;
    if (o.t === 'elite' || (o.t === 'gather' && Math.random() < 0.5) || Math.random() < 0.2) { let it = null; for (let i = 0; i < 120; i++) { it = R.roll(lv, (G.D.scenes[o.map] || {}).region || 'wind'); if (it.q >= 2) break; } if (it.q < 2) it.q = 2; if (o.t === 'elite' && it.q < 3) it.q = 3; if (R.addItem(it)) tx += '　' + R.QUAL[it.q].n + '・' + R.name(it); }
    G.SAVE.markDirty(); return tx; }
  function done(o) { unB(o); const b = BD(); b.act = b.act.filter(x => x.id !== o.id); HUB.marks = HUB.marks.filter(m => !m.bq || m.bq !== o.id); G.UI.banner('委託完成　' + o.title, reward(o)); if (o.fk && G.FUMU) { G.FUMU.bountyDone(o.fk); G.STORY.later(30, () => { if (!G.DLG.active()) G.DLG.start([G.FUMU.loseLine(o.fk), ...G.LN('95_board.1')]); }); }
 }
  function prog(o) { o.k++; G.SAVE.markDirty(); if (o.k >= o.n) done(o); else G.UI.toast(o.title + '　' + o.k + '／' + o.n); }
  /* 擊殺計數 */
  const k0 = R.onKill.bind(R); R.onKill = function (e) { k0(e); if (!e || e.train) return; for (const o of BD().act.slice()) {   /* 「打倒幾隻」：任務、掛札的怪也算 */
      if (o.t === 'kill' && SC.id === o.map) prog(o); else if (o.t === 'elite' && !e.qid && e.bq === o.id) prog(o); } };
  /* ---------- 目標地圖：標記、精英 ---------- */
  const turn = o => !G.TURN || G.TURN('bq:' + o.id, { pr: () => 5, alive: () => BD().act.includes(o) });   /* 同一張圖的打鬥排隊（53 TURN），精英排最後 */
  const MIS = {};   /* 看板精英：放出來了卻不在場上、也沒打倒，三秒後補一隻（setup 每秒一次） */
  function setup() { const id = SC.id; if (!HUB.marks) return; for (const o of BD().act) { if (o.map !== id) continue;
      if (o.t === 'elite') { if (o._sp === id && !G.E.some(e => e.bq === o.id && e.st !== 'dead')) { if ((MIS[o.id] = (MIS[o.id] || 0) + 1) >= 3) { MIS[o.id] = 0; o._sp = 0; } } else MIS[o.id] = 0; }
      if (o.t === 'gather') { const got = o.got || 0; for (let i = 0; i < o.n; i++) { if (got & (1 << i)) continue; const key = 'bq:' + o.id + ':' + i; if (HUB.marks.some(m => m.id === key)) continue;
          const c = (SC.def.nodes && SC.def.nodes.center) || [SC.def.w / 2, SC.def.h * 0.6], a = (i + 0.5) / o.n, p = (SC.snap && SC.snap(c[0] + (a - 0.5) * SC.def.w * 0.8, c[1] + Math.sin(i * 2.3) * 60, 'open', 220)) || c;
          HUB.marks.push({ id: key, bq: o.id, glow: 1, x: p[0], y: p[1], label: o.kind[0], kind: 'look', main: false, run: () => { o.got = (o.got || 0) | (1 << i); HUB.marks = HUB.marks.filter(m => m.id !== key); prog(o); } }); } }
      if (o.t === 'elite' && o.fk && !o._sp && !(G.SPAWNHOLD && G.SPAWNHOLD(id)) && !G.E.some(e => e.bq === o.id && e.st !== 'dead') && turn(o)) {   /* r3.374.0：主線／首戰頭目的那一趟不生 */ o._sp = id; const k = o.fk, es = ['doma_soldier', 'doma_spear_soldier', 'doma_archer'].filter(t => G.ENEMY_IDX && G.ENEMY_IDX[t]);   /* r3.257.0：懸賞＝家臣本人＋3 名手下 */
        Q.load([k].concat(es)).then(() => { if (SC.id !== id || G.E.some(e => e.bq === o.id && e.st !== 'dead')) return; const c = (SC.def.nodes && SC.def.nodes.center) || [H.x + 300, H.y], p = (SC.snap && SC.snap(c[0] + (H.x < c[0] ? 260 : -260), c[1], 'open', 300)) || c;
          const e = G.spawnOni(p[0], p[1], 30, o.lv + 3, k); if (!e) { o._sp = 0; return; } e.bq = o.id; e.elite = G.FUMU.name(k); e.hp = e.hpMax = Math.round(e.hpMax * 6); e.atk = Math.round(e.atk * 1.5); e.ratio *= 1.15; G.FUMU.tag(e, k, 0);
          for (let i = 0; i < 3 && es.length; i++) { const m = G.spawnOni(p[0] + (i - 1) * 50, p[1] + 40, 50 + i * 15, o.lv + 1, rnd(es)); if (m) m._bqm = o.id; } }); continue; }
      if (o.t === 'elite' && !o._sp && !(G.SPAWNHOLD && G.SPAWNHOLD(id)) && !G.E.some(e => e.bq === o.id && e.st !== 'dead') && turn(o)) { o._sp = id; const foes = (SC.def.foes || []).filter(Boolean); if (!foes.length) continue; const t = rnd(foes);
        Q.load([t]).then(() => { if (SC.id !== id || G.E.some(e => e.bq === o.id && e.st !== 'dead')) return; const c = (SC.def.nodes && SC.def.nodes.center) || [H.x + 300, H.y], p = (SC.snap && SC.snap(c[0] + (H.x < c[0] ? 260 : -260), c[1], 'open', 300)) || c;
          const e = G.spawnOni(p[0], p[1], 30, o.lv + 2, t); if (!e) { o._sp = 0; return; } e.bq = o.id; e.elite = '凶暴的精英'; e.hp = e.hpMax = Math.round(e.hpMax * 5); e.atk = Math.round(e.atk * 1.5); e.ratio *= 1.2; G.UI.banner('精英討伐', '凶暴的精英出現了'); }); }
      if (o.t === 'deliver' && o.buy === 2) continue;   /* r3.231.0：採買改在店家的對話裡買（SHOPTALK），地上不再放圈 */
      if (o.t === 'deliver') { const key = 'bq:' + o.id; if (HUB.marks.some(m => m.id === key)) continue; if (!o.buy) { o.buy = 1; o.n = 2; o.k = 0; o.cost = 10 + (o.lv || 1) * 2; o.to = null; o.title = '採買：' + o.item; o.desc = '到' + nm(id) + '的店舖用 ' + o.cost + ' 文買「' + o.item + '」，帶回告示牌'; }   // 舊的送信委託改成新流程
        const ctr = (SC.def.nodes && (SC.def.nodes.center || SC.def.nodes.road_center)) || [H.x, H.y], snap = (x, y) => (SC.snap && SC.snap(x, y, 'open', 120)) || [x, y];
        if (!o.got) { const n = G.AMB && G.AMB.list.find(x => x.shop), c = n ? snap(n.x + 52, n.y + 12) : ctr;
          HUB.marks.push({ id: key, bq: o.id, x: c[0], y: c[1], label: '買・' + o.item + '　' + o.cost + ' 文', kind: 'look', main: false, run: () => { const d = G.RPG.d(); if ((d.gold || 0) < o.cost) { G.UI.toast('錢不夠，需要 ' + o.cost + ' 文'); return; }
            d.gold -= o.cost; o.got = 1; HUB.marks = HUB.marks.filter(m => m.id !== key); G.UI.toast('買到「' + o.item + '」了，帶回告示牌'); prog(o); setup(); } }); }
        else { const b = id === 'hub_city' ? snap(690 + 60, 298)   /* r3.465.0：告示牌移到宮門左邊 */ : (() => { const q = spot() || ctr; return snap(q[0] + 58, q[1] + 8); })();
          HUB.marks.push({ id: key, bq: o.id, x: b[0], y: b[1], label: '告示牌・交付' + o.item, kind: 'look', main: false, run: () => { HUB.marks = HUB.marks.filter(m => m.id !== key); G.UI.toast('把「' + o.item + '」交到告示牌了'); prog(o); } }); } } } }
  /* ---------- 公告板 ---------- */
  let BU = null; G.ANIM.load('pr_village').then(u => { BU = u; }, () => 0);
  /* r3.169.0：新告示牌圖（ChatGPT 手繪，去背）；兩岸城跟城南告示牌合併（65_maps 共用 G.SIGN） */
  const SIGN = new Image(); SIGN.src = 'a/board_notice.webp?v=' + G.VER;
  /* r3.339.0：依地圖換正面手繪看板（城南＝高札場、聚落＝茅草木板）；沒載到就退回舊圖 */
  const SIGNM = { hub_city: 'board_city', W_R01_01: 'board_village', T_dojo: 'board_city' }, SIGNI = {};
  for (const id in SIGNM) { const im = new Image(); im.src = 'a/' + SIGNM[id] + '.webp?v=' + G.VER; SIGNI[id] = im; }
  /* r3.348.0：看板改成跟人物一起依深度排序畫（G.OCC），不再被後方的人、前景屋簷蓋住或蓋到別人；bang＝頭上「！」高度（人高倍數） */
  const SQ = []; G.SIGN = function (x, y, hk, bang) { const n = SIGNI[SC.id], im = n && n.complete && n.naturalWidth ? n : SIGN; if (!im.complete || !im.naturalWidth) return false; if (SQ.length < 4) SQ.push({ x, y, hk, bang }); G.STAND.sign(x, y, G.HERO_H * (hk || 1.6) * SC.depth(y), im === SIGN ? 'board_notice' : SIGNM[SC.id]); return true; };
  const oa0 = G.OCC.add; G.OCC.add = function (L) { oa0.call(this, L); for (const q of SQ) L.push({ y: q.y, oc: { sgn: q } }); SQ.length = 0; };
  const od0 = G.OCC.draw; G.OCC.draw = function (o) { if (o && o.sgn) { const q = o.sgn; signDraw(q.x, q.y, q.hk); if (q.bang) { const a = 0.6 + 0.4 * Math.sin(G.t * 0.12); G.txt('！', q.x, q.y - G.HERO_H * q.bang * SC.depth(q.y), 18, `rgba(255,214,110,${a})`, 'center', G.FONT_S, 900); } return; } return od0.call(this, o); };
  function signDraw(x, y, hk) { const n = SIGNI[SC.id], im = n && n.complete && n.naturalWidth ? n : SIGN; if (!im.complete || !im.naturalWidth) return; const c = G.ctx, h = G.HERO_H * (hk || 1.6) * SC.depth(y), w = h * im.naturalWidth / im.naturalHeight;
    c.save(); c.translate(x + w * 0.1, y); c.scale(1, 0.22); const g = c.createRadialGradient(0, 0, 0, 0, 0, w * 0.6); g.addColorStop(0, 'rgba(25,16,8,.5)'); g.addColorStop(0.6, 'rgba(25,16,8,.25)'); g.addColorStop(1, 'rgba(25,16,8,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, w * 0.6, 0, 6.283); c.fill(); c.restore();
    c.drawImage(im, x - w / 2, y - (im === SIGN ? h * 0.985 : h), w, h); }
  function spot() { const o = POS[SC.id]; if (!o) return null; return (SC.snap && SC.snap(o[0], o[1], 'open', 160)) || o; }
  /* r3.167.0：公告板改成全畫面木板＋和紙委託籤（行旅繪圖同款），取代原本一長串對話選項 */
  const SEAL = { kill: '討伐', gather: '採集', elite: '精英', deliver: '採買' }, GOAL = o => o.t === 'kill' ? '打倒妖怪 ' + o.n + ' 隻' : o.t === 'gather' ? '找到 ' + o.n + ' 處' + o.kind[0] : o.t === 'elite' ? '打倒精英 1 隻' : o.buy === 2 ? '跟店家買到就完成' : o.buy ? '買來交到告示牌' : '交給' + (o.to || '居民');
  function take(o) { const b = BD(); if (b.act.length >= MAX) return G.UI.toast('最多同時接 ' + MAX + ' 張委託'); b.offer = b.offer.filter(x => x !== o); b.act.push(o); G.SAVE.markDirty(); G.UI.toast('接下委託：' + o.title); setup(); }
  function drop(o) { unB(o); const b = BD(); b.act = b.act.filter(x => x !== o); HUB.marks = HUB.marks.filter(m => m.bq !== o.id); G.SAVE.markDirty(); G.UI.toast('已放棄：' + o.title); }
  /* r3.827.0：公告板改水墨頁（438 IP.board）：左分頁＝新委託／進行中，中＝地點，右＝內容與報酬；放棄要按兩次 */
  function openBoard() { refresh(); named(BD()); const IP = G.INKP; let conf = null; const kind = o => o.s2a ? '指名' : o.fk ? '懸賞' : SEAL[o.t], row = o => { const r = est(o); return { id: o.id, n: o.title.replace(/^[^：]*：/, ''), map: o.map, seal: kind(o), rows: [['地點', nm(o.map)], ['目標', GOAL(o)]].concat(o.who && o.s2a ? [['委託人', o.who]] : [], [['等級', 'Lv ' + o.lv], ['經驗', String(r.exp)], ['錢', String(r.gold)]], r.gear ? [['另外', r.gear, IP.C.up]] : []) }; };
    IP.board({ title: '委託', head: '新委託', stat: () => ['進行中', BD().act.length + '／' + MAX], note: () => '約 ' + Math.max(0, Math.ceil((LIFE - (Date.now() - BD().gen)) / 60000)) + ' 分鐘後換新',
      tabs: [{ t: '新委託', head: '新委託', empty: '目前沒有新的委託', items: () => BD().offer.map(o => { const full = BD().act.length >= MAX; return Object.assign(row(o), { tag: kind(o), tagc: o.s2a ? IP.C.red : undefined, btns: [{ t: full ? '已接滿' : '接下', k: full ? 'off' : 'main', f: () => take(o) }] }); }) },
        { t: '進行中', head: '進行中的委託', empty: '沒有進行中的委託', items: () => BD().act.map(o => { const q = row(o); q.rows.splice(2, 0, ['進度', o.k + '／' + o.n, IP.C.up]); return Object.assign(q, { tag: o.k + '／' + o.n, btns: [{ t: conf === o.id ? '確定放棄' : '放棄', k: conf === o.id ? 'main' : 'sub', f: () => { if (conf === o.id) { conf = null; drop(o); } else conf = o.id; } }] }); }) }] }); }
  function place() { const id = SC.id; if (!POS[id] || id === 'hub_city') return; /* r3.169.0：兩岸城改用城南告示牌（65_maps） */ if (!G.SAVE.data.flags.prologue) return; const p = spot(); if (!p || !HUB.marks) return;
    HUB.marks = HUB.marks.filter(m => m.id !== 'board'); HUB.marks.push({ id: 'board', x: p[0], y: p[1] + 6, label: '委託公告板', kind: 'look', main: false, _obj: 1, run: openBoard }); }   // r3.104.2：_obj＝不畫地上光暈（公告板本身就是物件）
  /* r3.104.2：圖格下緣到最低不透明像素的距離（只算一次，存在格資料上） */
  function padOf(U, f) { if (f._pad !== undefined) return f._pad; f._pad = 0; try { const im = U.imgs[f[7] || 0], c = document.createElement('canvas'); c.width = f[2]; c.height = f[3]; const g = c.getContext('2d'); g.drawImage(im, f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]);
      const d = g.getImageData(0, 0, f[2], f[3]).data; let bot = f[3] - 1; outer: for (; bot > 0; bot--) for (let x = 0; x < f[2]; x++) if (d[(bot * f[2] + x) * 4 + 3] > 40) break outer; f._pad = Math.max(0, f[5] - bot - 1); } catch (x) { f._pad = 0; } return f._pad; }
  const dm0 = G.STORY.drawMarks.bind(G.STORY); G.STORY.drawMarks = function () { const m = HUB.marks && HUB.marks.find(k => k.id === 'board'), ctx = G.ctx;
    if (m && G.SIGN(m.x, m.y, 1.6, BD().offer.length ? 2.3 : 0)) { m.lh = 1.72; }
    else if (m && BU && BU.act.sign_village_idle) { const f = BU.act.sign_village_idle.f[0], sc = 70 * SC.depth(m.y) / f[3], pad = padOf(BU, f) * sc;   // r3.104.2：圖下緣的透明邊補回來（不再懸空）；影子改柔邊、貼住柱腳
      ctx.save(); ctx.translate(m.x, m.y); ctx.scale(1, 0.26); const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, f[2] * sc * 0.42); sg.addColorStop(0, 'rgba(25,16,8,.55)'); sg.addColorStop(0.6, 'rgba(25,16,8,.3)'); sg.addColorStop(1, 'rgba(25,16,8,0)'); ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(0, 0, f[2] * sc * 0.42, 0, 6.283); ctx.fill(); ctx.restore();
      G.ANIM.draw(BU, f, m.x, m.y + pad, sc, false, 1);
      if (BD().offer.length) { const a = 0.6 + 0.4 * Math.sin(G.t * 0.12); SC.over(m, m.y - 80 * SC.depth(m.y), () => G.txt('！', 0, 0, 18, `rgba(255,214,110,${a})`, 'center', G.FONT_S, 900)); } }
    if (HUB.marks) for (const k of HUB.marks) if (k.glow) { const a = 0.45 + 0.3 * Math.sin(G.t * 0.1 + k.x), s = SC.depth(k.y), rx = 26 * s; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(k.x, k.y); ctx.scale(1, 0.3);   // r3.104.2：柔邊光暈，拿掉硬邊圓點
      const gg = ctx.createRadialGradient(0, 0, 0, 0, 0, rx); gg.addColorStop(0, `rgba(150,255,170,${a * 0.4})`); gg.addColorStop(1, 'rgba(150,255,170,0)'); ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(0, 0, rx, 0, 6.283); ctx.fill(); ctx.restore(); }
    return dm0.apply(this, arguments); };
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en0(id); for (const o of BD().act) o._sp = 0; G.STORY.later(45, () => { if (SC.id !== id) return; place(); setup(); }); };
  let tk = 0; const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0(); if (++tk % 60) return; if (POS[SC.id] && SC.id !== 'hub_city' && HUB.marks && !HUB.marks.some(m => m.id === 'board')) place(); setup();   // 52_hub 重建標記時會清掉：每秒補回
    for (const m of HUB.marks || []) if (m.bq && m.n && m.n.x > -999) { m.x = m.n.x; m.y = m.n.y; } };
  /* 指引：玩家在右上「任務」點了這張委託（track＝bd:編號）才指過去（r3.834.0；原本沒有主線時會自動指） */
  const trkB = () => { const t = G.RPG.d().track; return t && /^bd:/.test(t) ? BD().act.find(o => 'bd:' + o.id === t) || null : null; }, unB = o => { const d = G.RPG.d(); if (d.track === 'bd:' + o.id) d.track = ''; };
  const gd0 = Q.guide.bind(Q); Q.guide = function () { const o = G._mainOnly ? null : trkB(); if (!o) return gd0();
    const t = '【委託】' + o.desc + '　' + o.k + '／' + o.n; if (o.map !== SC.id) return { text: t, map: o.map };
    const m = HUB.marks.find(k => k.bq === o.id), e = G.E.find(x => x.bq === o.id && x.st !== 'dead'); return m ? { text: t, x: m.x, y: m.y, label: m.label } : e ? { text: t, x: e.x, y: e.y, label: '精英' } : { text: t }; };
  /* r3.231.0：採買委託——跟店家說話時多一個選項，買到就完成；舊存檔裡的採買委託轉成新流程，第一章村子（沒有店）的改成討伐 */
  const BUYTY = ['med', 'goods', 'tea', 'peddler'];
  function fixOld() { const b = BD(); let ch = 0; for (let i = 0; i < b.act.length; i++) { const o = b.act[i]; if (o.t !== 'deliver' || o.buy === 2) continue;
      if (o.got) { b.act.splice(i--, 1); ch = 1; G.STORY.later(30, () => { G.UI.banner('委託完成　' + o.title, reward(o)); }); continue; }   // 已經買到的：直接結算
      if (o.map === 'hub_city' || HUB.cur() >= 2) { o.map = 'hub_city'; o.buy = 2; o.n = 1; o.k = 0; o.desc = '到' + nm('hub_city') + '的藥舖、雜貨店或茶屋，用 ' + o.cost + ' 文買「' + o.item + '」'; ch = 1; continue; }
      let r = null; for (let j = 0; j < 12 && !r; j++) { const q = make(); if (q && q.t === 'kill') r = q; } if (r) { r.id = o.id; b.act[i] = r; ch = 1; } }
    if (HUB.marks) HUB.marks = HUB.marks.filter(m => !(m.bq && b.act.some(o => o.id === m.bq && o.t === 'deliver'))); if (ch) G.SAVE.markDirty(); }
  (function hk() { if (!G.SHOPTALK) return G.WAIT(hk, 100); const s0 = G.SHOPTALK, ACT = s0.ACT; G.SHOPTALK = function (n, o) { o = o || {}; try { fixOld(); const ty = n && n.shop && G.SHOP ? G.SHOP.type(n.shop) : '';
        if (BUYTY.includes(ty)) { const L = BD().act.filter(q => q.t === 'deliver' && q.buy === 2); if (L.length) o = Object.assign({}, o, { extra: (o.extra || []).concat(L.map(q => ({ label: '買委託的「' + q.item + '」　' + q.cost + ' 文', then: [{ do: () => G.STORY.later(2, () => { const d = G.RPG.d(); if ((d.gold || 0) < q.cost) { G.UI.toast('錢不夠，需要 ' + q.cost + ' 文'); return; } d.gold -= q.cost; G.DLG.start([{ who: n.name || '店家', text: '「' + q.item + '」是吧？來，拿好。' }], () => { prog(q); }); }) }] }))) }); } } catch (x) { console.warn('board buy', x); }
      return s0.call(this, n, o); }; G.SHOPTALK.ACT = ACT; })();
  const se0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { se0(id); try { fixOld(); } catch (x) { } };
  G.BOARD = { BD, pool, pickMap, refresh, make, openBoard, setup, take, drop, act: () => BD().act, tracked: () => trkB() };   // r3.168.0：act 給右上任務面板
}));

/* ■ 185_evfix
 * 內容    : ・先戰後查：地圖上有事件、任務波次、頭目戰、守點，或任何進行中的任務步驟落在這張圖時，不自動出怪；
 *             全部結束約 1 秒後恢復，3 秒後出第一批（跟世界事件同一套規則）。
 *             r3.884.0：只看「現在正在演、正在打」（53 Q.now）；支線接了還沒去做，照常出怪，只是不生在任務點旁邊（03 fieldNpcs）。
 *           ・事件場次（B01）：世界事件開始／每格執行期間生出的人物記上場次；結束後（對話講完）淡出退場；
 *             載入較晚、場次已結束才登場的人直接退場；事件陣地物件（含大筒）一起淡出。
 *           ・分裂（B03）：分裂出來的子怪繼承事件歸屬（ev）與母體；救援類事件母體倒下後，子怪全倒才結算。
 *           ・守點（B04）：場上清空 1.5 秒就提早補一批（總時長不變，同屏最多 8 隻）；
 *             第 4 章鎮雷符（c4_m3）有耐久：妖怪優先攻擊符，主角靠近時轉向主角；耐久歸零＝重新貼符再守一次。
 * 依賴    : 02_scene（autoSpawn／respawnT）、22_event（EV.cur／WEV／wprops）、20_npc（AMB.add／remove）、53_quest（Q.L／hold／build）、
 *           61_qwave（QWAVE.on）、26_boss（BOSS.enc）、90_fix（SPAWNQ）、49_party（targetOf／hurt）、131_foes（分裂在 onKill 內生成）。
 */
G.MOD(1700, '185_evfix', (function () {
  'use strict';
  const SC = G.SC, H = G.H, RT = 360;   /* 02_scene 的 RESPAWN_T（r3.564：1500 → 360） */
  /* ======================= 一、先戰後查 ======================= */
  /* r3.373.0：第一次打頭目（章節頭目、副本小頭目）的那一趟，地圖不出小怪；打完後要重新進圖才開始生怪 */
  /* r3.374.0：主線任務在這張圖（進行中的這一步、或剛好要開始的主線第一步）→ 這一趟整趟不生怪（一經判定到離開地圖為止）；
   *  進場 6 秒內判定到的話，已經生出來的一般怪一起收掉。任務做完也要換圖再進來才生怪。 */
  let FIRST = null, NOQ = null, enT = 0;
  function mainPend(id) { const Q = G.QST; if (!Q || !Q.L) return false; const qs = G.SAVE.data.qs || {}, H = G.HUB;
    return Q.L.some(q => { if (!q.main) return false; const s = qs[q.id]; if (s && s.done) return false; let st = null;
      if (s) st = q.steps && q.steps[s.s];
      else { if (q.after && ![].concat(q.after).every(Q.isDone)) return false; let ok = !q.need; if (!ok) { try { ok = !!q.need(); } catch (x) {} } if (!ok && q.ch > 1 && H && H.chOf && H.chOf(id) === q.ch && !(G.SAVE.data.flags || {})['ch' + q.ch]) ok = !q.postBoss; if (!ok) return false;   /* 章節旗標要踏進來才設，只有這種「馬上就能開始」的才先算；條件真的沒到的不算（原本第一章〈回禮〉要打完三兄弟才能接，卻讓杉林溪橋一直不出怪） */
        st = (q.steps || []).find(x => !(x.skip && x.skip())); }
      return !!(st && st.map === id && st.t !== 'goto' && !st.spawnOk); }); }   /* r3.435.0：spawnOk＝這一步要靠打怪（收集神石），照常生怪 */
  G.SPAWNHOLD = id => !!id && (id === NOQ || id === FIRST);   /* 給懸賞／妖怪委託等進場生精英的模組查 */
  function sweep() { const n0 = G.E.length; G.E = G.E.filter(e => e.qid || e.bb || e.boss || e.ev || e.ally || e.train || e._osm || e.bq || e._bqm || e.djb || e._djCh1 || e._seal || (e.st === 'dead'));   /* bq、_bqm 看板精英與手下，djb 道場掛札，_djCh1 第一章道場三人那場，_seal 封印精英：原本一出來就被清掉，任務以為還在打，整張圖不再出怪 */ if (G.E.length !== n0) G.SC.respawnT = 0; }
  (function hkF() { if (!G.STORY || !G.STORY.onEnter) return G.WAIT(hkF, 60); const e0 = G.STORY.onEnter.bind(G.STORY);
    G.STORY.onEnter = function (id) { const d = G.D.scenes[id], fl = G.SAVE.data.flags || {}; FIRST = d && d.boss && !fl['boss_' + id] ? id : null; NOQ = mainPend(id) ? id : null; enT = G.t; const r = e0.apply(this, arguments); if (!NOQ && mainPend(id)) NOQ = id; return r; }; })();   /* 進場前後各判一次（章節旗標在進場時才設） */
  (function hkO() { if (!G.STORY || !G.STORY.autoSpawnOk) return G.WAIT(hkO, 80); const a0 = G.STORY.autoSpawnOk; G.STORY.autoSpawnOk = function (id) { if (id && (id === NOQ || id === FIRST)) return false; return a0.apply(this, arguments); }; })();   /* 隨機事件、陣地、進場生怪都看這個 */
  function busy(id) { if (id === SC.id && G.CH1HOLD && G.CH1HOLD()) return 'main'; if (FIRST && FIRST === id) return 'first'; if (NOQ && NOQ === id) return 'main';
    if (id && !SC.trans && G.t % 15 === 0 && mainPend(id)) { NOQ = id; if (G.t - enT < 360) sweep(); return 'main'; }   /* 每 15 格查一次 */
    const c = G.EV && G.EV.cur; if (c && !c.done && !c.keepSpawn && !c.quiet) return 'ev';
    if (G.QWAVE && G.QWAVE.on) return 'qw'; const B = G.BOSS; if (B && B.enc && !B.enc.done) return 'boss'; const w = id === SC.id && G.QST && G.QST.now ? G.QST.now(1) : ''; if (w && G.t - enT < 360) sweep(); return w; }   /* 剛進來就輪到任務開打：已經生出來的一般怪先收掉，不混在一起 */
  G.QST.hush = busy;   /* '' 可以出怪｜first 頭目第一次｜main 主線在這裡等你（這一趟不出）｜ev 事件｜qw 波次｜boss 頭目戰｜play／fight／next 正在演、正在打、馬上要開始 */
  let HELD = null, relT = 0;
  (function hkA(n) { n = n || 0; if (!SC.autoSpawn || !G.EV || !G.QST || !G.NPCLIFE) { if (n < 400) setTimeout(() => hkA(n + 1), 50); return; }
    const as0 = SC.autoSpawn; SC.autoSpawn = function () { if (busy(SC.id)) { this.auto = false; HELD = SC.id; relT = 0; if (G.SPAWNQ) G.SPAWNQ.on = false; return; } return as0.apply(this, arguments); }; })();
  /* 主線在這張圖的那一趟不出怪；可是這張圖接了討伐（看板、道場掛札），主線做完、話說完三秒後就恢復（原本要換圖再進來，討伐一直停在 0） */
  let nqT = 0; const hunt = id => (((G.SAVE.data.board || {}).act) || []).some(o => o.map === id && (o.t === 'kill' || o.t === 'elite')) || !!(G.DOJO && G.DOJO.board && G.DOJO.board.act().some(o => o.map === id));
  function gate() { const id = SC.id; if (!id || SC.trans) return;
    if (NOQ && NOQ === id) { if (G.DLG.active() || (G.QSTAGE && G.QSTAGE.Z) || mainPend(id) || G.QST.now() || !hunt(id)) nqT = 0; else if (++nqT >= 180) { NOQ = null; nqT = 0; HELD = id; relT = 0; } } else nqT = 0;
    if (G.SPAWNQ && G.SPAWNQ.on && G.SPAWNQ.sid === id && busy(id)) { G.SPAWNQ.on = false; HELD = id; relT = 0; }   /* 90_fix 的進場延後出怪 */
    if (HELD && HELD !== id) { HELD = null; relT = 0; }
    if (!HELD) { if (SC.auto && busy(id)) { SC.auto = false; HELD = id; relT = 0; } return; }   /* 走到一半任務才開始 */
    if (busy(id) || G.DLG.active()) { relT = 0; return; }
    if (++relT < 60) return; HELD = null; relT = 0; const d = SC.def;
    if (d && !d.safe && d.spawn && G.STORY.autoSpawnOk(id)) { SC.auto = true; SC.respawnT = Math.max(SC.respawnT | 0, RT - 180); } }
  /* ======================= 二、事件場次（人物與陣地回收） ======================= */
  let CTX = null, SID = 0, LAST = null;
  const FO = 30, fading = [];
  function retire(n) { if (!n || n._fo) return; n._fo = FO; n.hold = true; fading.push(n); }
  (function hkAdd(n) { n = n || 0; const AM = G.AMB; if (!AM || !AM.add || !G.EV || !G.EV.WEV) { if (n < 400) setTimeout(() => hkAdd(n + 1), 50); return; }
    const add0 = AM.add; AM.add = function () { const c = CTX, p = add0.apply(this, arguments); if (!c || !p || !p.then) return p;
      return p.then(o => { if (o) { o._evc = c; if (c.done || G.EV.cur !== c) retire(o); } return o; }); };
    for (const k in G.EV.WEV) { const def = G.EV.WEV[k]; if (!def || !def.start || def.start._ev) continue; const s0 = def.start;
      def.start = function (c) { const pc = CTX; CTX = c; c._sid = ++SID; try { return s0.apply(this, arguments); } finally { CTX = pc; } }; def.start._ev = 1; } })();
  const deadE = e => !e || e.st === 'dead' || !(e.hp > 0);
  const kids = r => G.E.some(o => o._root === r && !deadE(o));
  function wrapStep(c) { const s0 = c.step; if (!s0 || s0._ev) return;
    const f = function () { if (c.e && deadE(c.e) && kids(c.e)) return;   /* B03：母體倒了、子怪還在 → 先不結算 */
      const pc = CTX; CTX = c; try { return s0.apply(this, arguments); } finally { CTX = pc; } }; f._ev = 1; c.step = f; }
  function evTick() { const EV = G.EV, c = EV && EV.cur;
    if (c && !c.done) { if (c.world) wrapStep(c); for (const n of EV.wprops || []) if (!n._evc) n._evc = c; }
    const out = L => { L._ret = 1; for (const n of (G.AMB && G.AMB.list || []).slice()) if (n._evc === L) retire(n);
      for (const n of G.NPC) if (n.wp && !n.ft && n._evc === L) { n.cannon = 0; retire(n); } };
    if (c && !c.done && c !== LAST) { if (LAST && !LAST._ret) out(LAST); LAST = c; }   /* 下一場已開始：上一場立刻收 */
    const L = LAST; if (L && !L._ret && (L.done || EV.cur !== L)) { if (G.DLG.active()) L._w = 0; else if ((L._w = (L._w || 0) + 1) >= 45) out(L); }   /* 結算對話講完再退場 */
    for (let i = fading.length - 1; i >= 0; i--) { const n = fading[i]; if (--n._fo > 0) continue; fading.splice(i, 1);
      if (G.AMB && G.AMB.list && G.AMB.list.includes(n)) { try { G.AMB.remove(n); } catch (x) {} }
      G.NPC = G.NPC.filter(o => o !== n); if (EV.wprops) EV.wprops = EV.wprops.filter(o => o !== n); } }
  (function hkDraw() { if (!G.drawNpc) return G.WAIT(hkDraw, 60); const dn0 = G.drawNpc; G.drawNpc = function (n) { if (!n || !n._fo) return dn0.apply(this, arguments);
      const c = G.ctx; c.save(); c.globalAlpha *= Math.max(0, n._fo / FO); try { return dn0.apply(this, arguments); } finally { c.restore(); } }; })();
  /* 分裂子怪：繼承事件歸屬與母體（131_foes 在 onKill 裡生成） */
  let KILL = null;
  (function hkKill(n) { n = n || 0; const R = G.RPG; if (!R || !R.onKill || !G.spawnOni) { if (n < 400) setTimeout(() => hkKill(n + 1), 50); return; }
    const k0 = R.onKill; R.onKill = function (e) { const pk = KILL; KILL = e; try { return k0.apply(this, arguments); } finally { KILL = pk; } };
    const so0 = G.spawnOni; G.spawnOni = function () { const o = so0.apply(this, arguments), p = KILL; if (o && p && p !== o) { o._root = p._root || p; if (p.ev) o.ev = 1; if (p._evc) o._evc = p._evc; } return o; }; })();
  /* ======================= 三、守點：提早補波＋鎮雷符耐久 ======================= */
  const CAP = 8, WARD = { h: null, hp: 0, hpM: 100, x: 0, y: 0, inv: 0, fl: 0, st: 'idle', ward: 1 };
  const HK = G.FN.hhAt;
  function extra(h) { const st = h.step, types = st.foes || SC.def.foes || ['akaoni'], live = G.E.filter(e => e.qid === h.q.id && !deadE(e)).length, n = Math.min(st.n || 3, CAP - live); if (n <= 0) return;
    const lv = Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1) - 2); G.QST.load(types);
    for (let i = 0; i < n; i++) { const side = i % 2 ? 1 : -1, e = G.spawnOni(h.p[0] + side * (260 + i * 30), h.p[1] + (i % 3 - 1) * 40, 10 + i * 10, lv, types[i % types.length]); if (e) e.qid = h.q.id; }
    G.UI.toast('敵人又湧上來了'); }
  function holdTick() { const Q = G.QST, h = Q && Q.hold; if (!h || SC.id !== h.step.map) { WARD.h = null; return; }
    const live = G.E.some(e => e.qid === h.q.id && !deadE(e));
    if (!live && h.wave > 0 && h.t > 150 && !G.DLG.active()) { if (++h._clr >= 90) { h._clr = 0; extra(h); } } else h._clr = 0;
    if (h.q.id !== 'c4_m3') { WARD.h = null; return; }
    if (WARD.h !== h) { const v = G.NPC.find(o => o.valve); Object.assign(WARD, { h, hp: WARD.hpM, x: v ? v.x : h.p[0], y: v ? v.y + 30 : h.p[1], inv: 0, fl: 0, warn: 0 }); }
    if (WARD.inv > 0) WARD.inv--; if (WARD.fl > 0) WARD.fl--;
    if (WARD.hp <= 0) { WARD.h = null; Q.hold = null; for (const e of G.E) if (e.qid === h.q.id && !deadE(e)) { e.hp = 0; e.st = 'dead'; }
      G.UI.banner('鎮雷符被打破了', '重新貼一張符，再守一次'); G.STORY.later(150, () => { if (SC.id === h.step.map && Q.build) Q.build(); }); } }
  const wardOn = () => !!(WARD.h && WARD.hp > 0 && G.QST && G.QST.hold === WARD.h);
  (function hkT(n) { n = n || 0; const PY = G.PARTY; if (!PY || !PY.targetOf || !PY.hurt || !G.DECOY) { if (n < 400) setTimeout(() => hkT(n + 1), 50); return; }
    const dc0 = G.DECOY; G.DECOY = () => dc0() || (wardOn() ? WARD : null);
    const tg0 = PY.targetOf; PY.targetOf = function (e) { if (wardOn() && e && e.qid === WARD.h.q.id) { const k = HK(e.y);
        if (Math.hypot(H.x - e.x, (H.y - e.y) * 1.6) < k * 1.4 || Math.hypot(WARD.x - e.x, (WARD.y - e.y) * 1.6) > k * 6) return PY.list.length ? tg0.apply(this, arguments) : H;   /* 主角擋在面前／離符太遠：打主角 */
        return WARD; }
      const t = tg0.apply(this, arguments); return t === WARD && !wardOn() ? H : t; };
    const hu0 = PY.hurt; PY.hurt = function (P) { if (P === WARD) { if (WARD.inv > 0 || !wardOn()) return true; WARD.hp = Math.max(0, WARD.hp - 3); WARD.inv = 18; WARD.fl = 10;
        G.NUMS.push({ x: WARD.x, y: WARD.y - HK(WARD.y) * 1.2, v: 3, hurt: true, t: 0 }); if (WARD.hp > 0 && WARD.hp <= 30 && !WARD.warn) { WARD.warn = 1; G.UI.toast('鎮雷符快撐不住了！'); } return true; }
      return hu0.apply(this, arguments); }; })();
  (function hkW() { if (!G.drawWorld || !SC.toScreen) return G.WAIT(hkW, 60); const dw0 = G.drawWorld; G.drawWorld = function () { const r = dw0.apply(this, arguments); if (!wardOn()) return r;
      const c = G.ctx, Z = SC.view().Z, k = HK(WARD.y), p = SC.toScreen(WARD.x, WARD.y - k * 1.55, WARD.y), w = Math.max(70, k * 1.1 * Z), R = WARD.hp / WARD.hpM;
      c.save(); G.SUMI.card(p.x - w / 2, p.y - 22 * G.FS(), w, { n: '鎮雷符', ns: 12, r: '', v: R, col: WARD.fl > 0 ? '#FFF0D0' : R > 0.3 ? '#E8BB60' : null }); c.restore(); return r; }; })();
  (function hkU() { if (!G.UI || !G.UI.draw) return G.WAIT(hkU, 60); const u0 = G.UI.draw; G.UI.draw = function () { const r = u0.apply(this, arguments); if (wardOn() && G.mode === 'play' && !G.DLG.active()) { const R = WARD.hp / WARD.hpM; G.SUMI.task({ n: '鎮雷符', r: '耐久 ' + Math.ceil(R * 100) + '%', rc: R > 0.3 ? null : '#FF8A6A', v: R, col: R > 0.3 ? '#E8BB60' : null }); } return r; }; })();
  /* ======================= 每格 ======================= */
  (function hkL(n) { n = n || 0; if (!G.NPCLIFE || !G.NPCLIFE.step || !G.EV) { if (n < 400) setTimeout(() => hkL(n + 1), 50); return; }
    const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { try { evTick(); } catch (x) { console.warn('evfix', x); } const r = ls0.apply(this, arguments);
      try { gate(); holdTick(); } catch (x) { console.warn('evfix2', x); } return r; }; })();
  (function hkE() { if (!G.STORY || !G.STORY.onEnter) return G.WAIT(hkE, 60); const en0 = G.STORY.onEnter; G.STORY.onEnter = function () { HELD = null; relT = 0; WARD.h = null; LAST = null; fading.length = 0; return en0.apply(this, arguments); }; })();
}));

/* ■ 191_rumor
 * 內容    : ・5 個任務（小雪的城中一日、織女的歌、上一代巫女的遺物、天狗族的叛徒、汐音的母親）可接時，
 *             回到兩岸城或神社，帶在隊上的夥伴（依任務挑最合適的人；都沒帶就由白丸）說出聽到的消息，問要不要去看看。
 *           ・選「去看看」＝直接接下任務，接著播委託人原本的話；選「之後再說」＝照舊去找委託人也能接。每個任務只問一次。
 *           ・不加任何標記。
 * 存檔    : flags.rum（{任務代號:1}）
 * 依賴    : 53_quest（Q.avail、Q.start）、05_dialog、47_partner（PARTY.slots）
 */
G.MOD(1760, '191_rumor', (function () {
  'use strict';
  const Q = G.QST, SC = G.SC, F = G.FN.flags; if (!Q || !SC) return;
  const say = G.FN.say;
  /* [任務, [[夥伴代號, 名字, 台詞]...], 白丸的版本] */
  const R = G.DATA['191_rumor'].R;
  const inP = id => { const P = G.PARTY, L = P && P.slots ? P.slots() : []; return (L || []).includes(id); };
  const busy = () => G.DLG.active() || (G.HUB && G.HUB.card) || G.MENU.open || SC.trans || (G.HW && (G.HW.sc || G.HW.fight)) || (G.DEF && G.DEF.active && G.DEF.active());
  function lines(r) { for (const [id, who, t] of r[1]) if (inP(id)) return [say(who, t)]; return [say('shiro', r[2])]; }
  function ask(r) { const q = Q.by[r[0]]; F().rum = F().rum || {}; F().rum[r[0]] = 1; G.SAVE.markDirty && G.SAVE.markDirty();
    const gl = () => { const g = q.giver; if (!g) return []; try { return (typeof g.lines === 'function' ? g.lines() : g.lines) || []; } catch (x) { return []; } };
    G.DLG.start([...lines(r), { choice: [{ label: '去看看', then: [{ do: () => { if (Q.avail(q)) { Q.start(r[0]); G.STORY.later(10, () => { const L = gl(); if (L.length) G.DLG.start(L); G.UI.banner('接下任務', q.title); }); } } }] },
      { label: '之後再說', then: [] }] }]); }
  let tk = 0;
  (function hk() { if (!G.STORY || !G.STORY.step) return G.WAIT(hk, 80); const s0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { s0();
      if (++tk % 45 || G.mode !== 'play' || busy() || Q.now() || (G.QSTAGE && (G.QSTAGE.Z || G.QSTAGE.R || G.QSTAGE.C || G.QSTAGE.K)) || !['hub_city', 'hub_shrine'].includes(SC.id)) return;
      if (Q.L.some(q => { if (!q.main || !Q.active(q.id)) return false; const c = Q.cur(q.id); return c && c.map === SC.id && (c.t === 'fn' || c.t === 'kill' || c.t === 'cut'); })) return;   /* r3.847.0：主線正在這張圖演戲或打架，先不邀別的事 */
      const seen = F().rum || {}; for (const r of R) { const q = Q.by[r[0]]; if (!q || seen[r[0]] || !Q.avail(q)) continue; try { ask(r); } catch (x) { console.warn('rumor', x); } break; } }; })();
}));

/* ■ 193_storyfirst
 * 內容    : ・G.BOSS.mapStart 外包一層：HOLD[地圖]() 為真＝這一趟不叫出頭目（下次再來照常可打）。
 *           ・出雲大社最深處（D_IZUMO_04）：城戰第 5 段「到最深處見安倍晴明」進行中 → 晴明站在殿前，直接對話（原本要先打倒晴明才說話）。
 *           ・寒風雪原（D_EZO_03）：「北方的織娘」「爐火與熊靈」進行中 → 不叫出熊靈試影，只打任務本身的敵人。
 * 依賴    : 26_boss（mapStart）、53_quest（STAT、qs）、157_hubwar（w5c 的晴明對話）
 */
G.MOD(1780, '193_storyfirst', (function () {
  'use strict';
  const Q = G.QST; if (!Q) return;
  const qs = id => ((G.SAVE.data.qs || {})[id]) || null, onStep = (id, s) => { const x = qs(id); return !!(x && !x.done && x.s === s); };
  const HOLD = {
    D_IZUMO_04: () => onStep('hw5', 2),
    D_EZO_03: () => (Q.active && (Q.active('c9_m2') || Q.active('dg_ezo'))) };
  G.STORYFIRST = { HOLD, held: id => !!(HOLD[id] && HOLD[id]()) };
  if (Q.STAT && !Q.STAT['安倍晴明']) Q.STAT['安倍晴明'] = ['b_seimei', 1.0];
  (function hk(n) { n = n || 0; if (!G.BOSS || !G.BOSS.mapStart) { if (n < 300) setTimeout(() => hk(n + 1), 100); return; }
    const ms0 = G.BOSS.mapStart; G.BOSS.mapStart = function (id, d, o) { try { if (HOLD[id] && HOLD[id]()) return true; const Q9 = G.QST; if (Q9 && Q9.L.some(q => /^kga_/.test(q.id) && Q9.active(q.id) && (Q9.cur(q.id) || {}).map === id)) return true; /* r3.846.0：劍豪後續故事要在這張圖演 */ } catch (e) {} return ms0.apply(this, arguments); }; })();
}));

/* ■ 260_flow
 * 說明    : 一、任務步驟完成後，下一步在別張圖，而且目前不在該章的地圖上（夜間／外出地圖、祕境、兩岸城、合戰）：
 *               對話框「（下一步：…）」＋「前往〇〇（地名）／先留下」；選前往直接送到下一步的位置旁。章節地圖之間照舊自己走過去。
 *           二、HUB.goCityAt(kind)：'shigure'＝傳送役・時雨旁邊（合戰結束）；其他＝城南出入口（r3.767.0 起，原本往神社出入口右側）。落點走不到就移到最近能走的地方。
 *           三、步驟可加 outro（台詞），該步完成後先播（例：c3_m3 月夜稻田打完，假新娘變回紙人）。
 * 依賴    : 53_quest（Q.cur、next → G.QFLOW）、52_hub／65_maps（chOf、goCity、SC.enter 的城南落點 keep）、24_nav（回兩岸城）、93_kassen（結算回城）
 */
G.MOD(2420, '260_flow', (function () {
  'use strict';
  const SC = G.SC, H = G.H, Q = G.QST, HUB = G.HUB; if (!Q || !HUB) return;
  const nar = G.FN.nar;
  const nm = G.FN.mapName;
  /* ---------- 二、回城落點 ---------- */
  let after = null;
  const SOUTH_AT = () => [812, 860];   /* r3.767.0：祈願、任務傳送回城一律落在城南出入口（原本宮門右下，城的外觀換了會卡在房子裡）；合戰結束照舊在時雨旁邊 */
  HUB.goCityAt = kind => { after = kind === 'shigure' ? 'shigure' : 'south'; SC.trans = { t: 0, to: 'hub_city', at: kind === 'shigure' ? [175, 652] : SOUTH_AT(), keep: 1 }; };
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = en0(id); if (id === 'hub_city' && after) { const k = after; after = null;
      const fix = n => { if (SC.id !== 'hub_city') return; let p = null; if (k === 'shigure') { const o = (G.NPC || []).find(q => q && q.name && /時雨/.test(q.name)); if (o) p = [o.x + 75, o.y + 6]; else if (n < 15) return G.STORY.later(10, () => fix(n + 1)); }
        if (!p && k !== 'shigure') return; if (!p) p = SOUTH_AT(); const q = SC.snap ? SC.snap(p[0], p[1], 'walk', 120) : null; if (q) p = q; H.x = p[0]; H.y = p[1]; };
      G.STORY.later(8, () => fix(0)); if (k === 'south') G.STORY.later(4, () => { if (SC.id === 'hub_city' && SC.snap && !SC.walkable(H.x, H.y)) { const q = SC.snap(H.x, H.y, 'walk', 160); if (q) { H.x = q[0]; H.y = q[1]; } } }); }
    return r; };
  /* ---------- 一、下一步直接前往 ---------- */
  function target(step) { const d = G.D.scenes[step.map]; if (!d) return null; const n = d.nodes || {}; let p = step.at ? (Array.isArray(step.at) ? step.at : n[step.at]) : null; p = p || n.center || d.start || [d.w / 2, d.h * 0.66];
    return [p[0] + (step.dx || 0) - 90, p[1] + (step.dy || 0) + 10]; }
  const sameCh = (a, b) => { try { const ca = HUB.chOf(a), cb = HUB.chOf(b); return !!ca && ca === cb && !/^(Q_|X_|WAR_|T_)/.test(a); } catch (x) { return false; } };
  let pend = null;
  G.QFLOW = function (q) { const st = Q.cur(q.id), pv = q.steps[q.steps.indexOf(st) - 1]; if (pv && pv.outro) G.STORY.later(20, () => G.DLG.start(typeof pv.outro === 'function' ? pv.outro() : pv.outro));   /* r3.413.0：步驟收尾台詞（outro） */ if (!st || !st.map || st.map === SC.id || !G.D.scenes[st.map]) return; if (sameCh(SC.id, st.map)) return; pend = { q, st, t: G.t }; G.STORY.later(pv && pv.outro ? 45 : 30, ask); };
  function ask() { const p = pend; if (!p) return; if (Q.cur(p.q.id) !== p.st || SC.id === p.st.map) { pend = null; return; }
    if (G.DLG.active() || SC.trans || HUB.card || G.STORY.cut || (G.MENU && G.MENU.open) || (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done)) {   /* r3.786.0：劇情自己在換圖（行旅卡片 HUB.card、過場）時不問 */ if (G.t - p.t < 60 * 60) G.STORY.later(30, ask); else pend = null; return; }
    pend = null; const to = p.st.map, at = target(p.st), txt = p.st.text || p.q.title;
    G.DLG.start([nar('（下一步：' + txt + '）'), { choice: [{ label: '前往' + nm(to), then: [{ do: () => { if (Q.cur(p.q.id) !== p.st || SC.id === to) return; if (to === 'hub_city') HUB.goCityAt('south'); else SC.trans = { t: 0, to, at, keep: 1 };   /* 回兩岸城一律落在城南出入口 */ } }] }, { label: '先留下', then: [] }] }]); shown = { list: G.DLG.list, to }; }
  /* r3.786.0：問完還沒選、人已經被劇情帶到那張圖（或換到別張）→ 收掉這個選項，不會「到了後山還問要不要去後山」 */
  let shown = null; { const e1 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = e1(id); if (shown) { if (G.DLG.list === shown.list) { G.DLG.list = null; G.DLG.choice = null; } shown = null; } return r; }; }
  G.FLOW = { ask, target };
}));
