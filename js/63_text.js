/* ==========================================================================
 * 神諭之地 重製版 — 63_text.js
 * Version : r3.860.0  (2026-12-29)　第 1 章新鏡頭（遠近自然縮放，走路、劇情、頭目戰同一套）；78 張地圖改好懂的名字，台詞、任務、天下爭霸據點一起改；章末由小雪帶你一起回神社、直接接後山封印檢查；披肩、古錢當場說
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.787.0  (2026-12-17)　劇情夜晚自動夜色；下一步提示不再在劇情換圖時亂跳；任務人物一定有身體（含仙鶴、傘妖、無名武士）；野外任務人物不再因附近有怪而消失；路人索引缺漏自動補
 * 舊版    : r3.786.0  (2026-12-17)　封印檢查指引：已在後山時改成「在封印石前，等小雪過來」
 * 舊版    : r3.783.0  (2026-12-17)　小雪封印檢查：邀請或自己走進後山，都直接站到封印石下方並自動開始（不用從入口往上跑）
 * 舊版    : r3.710.0  (2026-12-12)　劇情加戲：立約殿開場、分擔失敗依缺口、飯桌小動作、紙閣戶冊、刀鍔、小太數數、谷底封印絲
 * 變更    : r3.26.0 新增。對話擴寫匯入（a/text/chNN.json，格式見交接包 00 說明）。
 *           ・任務 slot（qid:giver／:sN／:sN:optM／:sN:spotM／:after、doma:qid）→ 開機時直接換掉任務資料的台詞（函式，播放當下才判斷條件）。
 *           ・寫死在流程裡的台詞（06_story_ch1／52_hub／11_npclife）→ 對話開始時，以「第一句原文」比對，整段連續台詞換掉；選項與動作保留。
 *           ・新空位：xue_end（章末回神社自動播放一次）、xue_idle（小雪「閒聊」依目前章節輪播）、
 *             town_npc（兩岸城具名 NPC 單句輪播）、party_talk（夥伴閒聊泡泡，依章節加入）。
 *           ・條件 cond：party（夥伴在隊上，或同名角色就在畫面上）、choice、flag、noflag；全部成立才出現。
 * 依賴    : 05_dialog、53_quest、52_hub、10_banter、20_npc、62_doma。
 * ========================================================================== */
'use strict';
(function () {
  const Q = G.QST, T = G.TEXT = { slots: {}, keys: {}, loaded: [] }, F = () => G.SAVE.data.flags;
  const PN = { shiro: '白丸', hayate: '颯', kuzuha: '葛葉', ibaraki: '茨木童子', shion: '汐音', yorimitsu: '源賴光', takemikazuchi: '建御雷', enno: '役小角' };
  const joined = id => id === 'shiro' ? !!F().shiroJoin : !!F()['join_' + id];
  const inParty = id => { const on = (G.PARTY && G.PARTY.slots ? G.PARTY.slots() : []).filter(Boolean); if (on.includes(id)) return true; if (joined(id)) return false;   /* r3.27.7：已加入但沒帶出門 → 不說話 */
    return G.NPC.some(n => n.name === PN[id]) || (id === 'shiro' && G.SC.id === 'hub_shrine'); };   /* 還沒加入：劇情 NPC 在場才說 */
  function ok(c) { if (!c) return true;
    if (c.party && !inParty(c.party)) return false;
    if (c.flag && !F()[c.flag]) return false; if (c.noflag && F()[c.noflag]) return false;
    if (c.choice) for (const k in c.choice) if ((Q.choice ? Q.choice(k) : null) !== c.choice[k]) return false;
    if (c.notchoice) for (const k in c.notchoice) if ((Q.choice ? Q.choice(k) : null) === c.notchoice[k]) return false;   /* r3.27.2：抉擇不是某值 */
    if (c.done && !Q.isDone(c.done)) return false; if (c.notdone && Q.isDone(c.notdone)) return false;   /* r3.27.2：任務完成／未完成 */
    if (c.joined && !F()['join_' + c.joined]) return false; if (c.notjoined && F()['join_' + c.notjoined]) return false;   /* r3.27.6 */
    if (c.ending && F().ending !== c.ending) return false;   /* r3.27.6：結局 */
    if (c.gte) for (const k in c.gte) if (!((Q[k] ? Q[k]() : 0) >= c.gte[k])) return false;   /* r3.27.4：數值 ≥ */
    if (c.lt) for (const k in c.lt) if (!((Q[k] ? Q[k]() : 0) < c.lt[k])) return false;   /* r3.27.4：數值 < */
    return true; }
  const pick = L => (G.ID && G.ID.norm ? G.ID.norm(L) : L).filter(l => ok(l.cond)).map(l => l.choice ? { choice: l.choice } : (l.pid ? { who: l.who || '', text: l.text, pid: l.pid } : { who: l.who || '', text: l.text }));   /* r3.266.0：保留 pid（指定半身像）；r3.710.0：保留選項行（後日談的小動作） */
  T.ok = ok; T.pick = pick;
  /* r3.280.0：跟隊插話只留最相關的一位——連續兩句以上的夥伴插話，依專長關鍵字、本章主場挑一句 */
  const KW = { shiro: /味|聞|鼻|嗅/, kuzuha: /符|術|式神|狐|幻|墨|紙/, hayate: /路|風|天上|方向|傳|飛|前頭|看前/, shion: /水|潮|河|海|浪|傷|喘|吃|喝|累/, ibaraki: /鬼|人類|酒/, yorimitsu: /鬼|刀/, takemikazuchi: /雷/, enno: /山|符|修行/ };
  const HOST = { 2: 'shion', 3: 'kuzuha', 4: 'hayate', 5: 'ibaraki', 8: 'ibaraki', 10: 'shion' }, WEAK = /站穩|守後面|我守後|別走散|別分散/;
  const isP = l => { const w = G.WN ? G.WN(l) : l && l.who; return !!(l && l.cond && l.cond.party && w !== '小雪' && w !== '蒼真'); };
  function trimParty(L, ch) { const out = []; let i = 0;
    while (i < L.length) { if (!isP(L[i])) { out.push(L[i++]); continue; } let j = i; while (j < L.length && isP(L[j])) j++;
      let best = L[i], bs = -9; for (let k = i; k < j; k++) { const l = L[k], id = l.cond.party, sc = (KW[id] && KW[id].test(l.text) ? 2 : 0) + (HOST[ch] === id ? 1 : 0) - (WEAK.test(l.text) ? 1 : 0); if (sc > bs) { bs = sc; best = l; } }
      for (let k = i; k < j; k++) if (L[k].cond.party === best.cond.party) out.push(L[k]); i = j; }   /* 同一位夥伴連說的句子一起保留 */
    return out; }
  const pickT = (L, ch) => pick(trimParty(L.filter(l => ok(l.cond)), ch));
  T.trimParty = trimParty;
  /* ---------- 任務 slot 套用 ---------- */
  /* r3.27.0：保留原本台詞裡的指令（加入夥伴、設定旗標等），接在新台詞後面 */
  const keepDo = o => { const v = typeof o === 'function' ? o() : o; return (v || []).filter(e => e && e.do); };
  /* r3.493.0：重要劇情＝抉擇步驟／選項結果、頭目戰前（主線最後一個「前往」）、頭目戰後（cN_post）、後日談、結局 */
  function keySlot(slot) { if (/^c\d+_(after|post|end)\b|:opt\d/.test(slot)) return true; const p = slot.split(':'), q = Q.by[p[0]], m = /^s(\d+)$/.exec(p[1] || ''); if (!q || !m) return false;
    const st = q.steps.find(s => s && s._si === +m[1]) || q.steps[+m[1]]; return !!(st && (st.t === 'choice' || (st.t === 'goto' && q.main))); }
  function applyQuest(slot, L) { const p = slot.split(':'); let fn; const cm = /^c(\d+)_/.exec(slot), chn = cm ? +cm[1] : 0, pick = (slot.indexOf('c12_m1') === 0 || keySlot(slot)) ? T.pick : (X => pickT(X, chn));   /* r3.493.0：重要劇情（抉擇、頭目前後、後日談）出戰夥伴都能接話 */   /* r3.280.0：第 12 章鳥居送行不刪 */
    if (p[0] === 'doma') { const q = Q.by[p[1]]; const st = q && q.steps.find(s => s.slot === slot); if (st) { const o0 = st.lines; st.lines = () => { const k = keepDo(o0); return pick(L).concat(k); }; return true; } return false; }
    const q = Q.by[p[0]]; if (!q) return false;
    if (p[1] === 'giver' && q.giver) { const o0 = q.giver.lines; q.giver.lines = () => { const k = keepDo(o0); return pick(L).concat(k); }; return true; }
    if (p[1] === 'after' && q.after2) { const o0 = q.after2.lines; q.after2.lines = () => { const k = keepDo(o0); return pick(L).concat(k); }; return true; }
    const m = /^s(\d+)$/.exec(p[1] || ''), st = m && (q.steps.some(s => s && s._si !== undefined) ? q.steps.find(s => s && s._si === +m[1]) : q.steps[+m[1]]); if (!st) return false;   /* r3.266.0：依步驟原本位置（_si）對台詞；插入的步驟不會吃到別人的台詞（第 5、7、8、9、10 章掛錯） */
    if (!p[2]) { const o0 = st.lines; st.lines = () => { const k = keepDo(o0); return pick(L).concat(k); }; return true; }
    const o = /^opt(\d+)$/.exec(p[2]), sp = /^spot(\d+)$/.exec(p[2]);
    if (o && st.opts && st.opts[+o[1]]) { const k = st.key, v = st.opts[+o[1]].v;   /* 選項結果：抉擇值在台詞播完才寫入，所以本身這個抉擇的條件視為成立 */
      const L2 = L.map(l => { const c = l.cond && l.cond.choice; if (!c || !(k in c)) return l; if (c[k] !== v) return null; const cc = Object.assign({}, l.cond, { choice: Object.assign({}, c) }); delete cc.choice[k]; if (!Object.keys(cc.choice).length) delete cc.choice; return Object.assign({}, l, { cond: cc }); }).filter(Boolean);
      const o0 = st.opts[+o[1]].lines; st.opts[+o[1]].lines = () => { const k = keepDo(o0); return pick(L2).concat(k); }; return true; }
    if (sp && st.spots && st.spots[+sp[1]]) { const o0 = st.spots[+sp[1]].lines; st.spots[+sp[1]].lines = () => { const k = keepDo(o0); return pick(L).concat(k); }; return true; }
    return false; }
  function load(d) { let a = 0, k = 0; T.miss = T.miss || []; for (const s of d.slots || []) { if (!s || !s.slot || !Array.isArray(s.lines) || !s.lines.length) continue; if (G.ID && G.ID.norm) G.ID.norm(s.lines); T.slots[s.slot] = s;   /* r3.306.3：台詞檔改用人物編號，載入時換回顯示名 */
      if (/^(c\d+_|doma:)/.test(s.slot)) { if (applyQuest(s.slot, s.lines)) a++; else T.miss.push(s.slot); }
      else if (/^(06_|52_|11_)/.test(s.slot) && s.key) { T.keys[s.key] = s.lines; k++; } }
    T.loaded.push(d.ch); return a + '/' + k; }
  /* ---------- 寫死台詞：第一句比對、整段替換 ---------- */
  const xueKey = '告示這邊我會顧著。你只管把小太帶回來。';
  let idleI = 0;
  function idleSeg() { const s = T.slots['xue_idle:ch' + String(Math.min(12, G.HUB.cur())).padStart(2, '0')]; if (!s) return null; const L = pick(s.lines), segs = [];
    for (const l of L) { const cur = segs[segs.length - 1]; if (!cur || (l.who === '小雪' && cur.length >= 2) || cur.length >= 4) segs.push([l]); else cur.push(l); }
    return segs.length ? segs[idleI++ % segs.length] : null; }
  function rewrite(list) { const out = []; let i = 0;
    while (i < list.length) { const e = list[i];
      if (e && e.text && !e.choice && !e.do) { const rep = e.text === xueKey ? idleSeg() : null, L = rep || (T.keys[e.text] ? pickT(T.keys[e.text], G.HUB && G.HUB.cur ? G.HUB.cur() : 0) : null);
        if (L) { (T.hits = T.hits || {})[e.text] = 1; let j = i; while (j < list.length && list[j] && list[j].text && !list[j].choice && !list[j].do) j++; out.push(...L); i = j; continue; } }
      if (e && e.choice) out.push(Object.assign({}, e, { choice: e.choice.map(c => c.then ? Object.assign({}, c, { then: rewrite(c.then) }) : c) })); else out.push(e);
      i++; }
    return out; }
  /* ---------- 城鎮 NPC 單句輪播 ---------- */
  const tnI = {};
  function townLine(name) { const s = T.slots['town_npc:ch' + String(Math.min(12, G.HUB.cur())).padStart(2, '0')]; if (!s) return null; const L = pick(s.lines).filter(l => l.who === name); if (!L.length) return null;
    tnI[name] = (tnI[name] || 0) + 1; return [L[tnI[name] % L.length]]; }
  const st0 = G.DLG.start.bind(G.DLG);
  G.DLG.start = function (list, done) { try { if (Array.isArray(list) && (Object.keys(T.keys).length || T.slots)) {
        const nr = G.UI.near && G.UI.near.amb; if (nr && G.SC.id === 'hub_city' && !list.some(e => e && (e.choice || e.do)) && list.length <= 3 && list.every(e => !e || !e.who || e.who === nr.name)) {   /* r3.164.0：只換「跟這個路人閒聊」的對話；劇情過場（含指令、多人、長段）不再被換掉 */ const t = townLine(nr.name); if (t) list = t; }
        else list = rewrite(list); } } catch (e) { console.warn('text', e); }
    return st0(list, done); };
  /* ---------- 章末封印檢查（r3.53.0：改在後山封印石前觸發；回神社只提示） ---------- */
  const busyQ = map => { const qs = G.SAVE.data.qs || {}; return Q.L.some(q => { const s = qs[q.id]; return s && !s.done && q.steps[s.s] && q.steps[s.s].map === map; }); };
  const xePend = () => { for (let c = 1; c <= 12; c++) { const s = T.slots['xue_end:ch' + String(c).padStart(2, '0')];
      if (s && G.HUB.done(c) && !F()['xe_' + c] && Q.L.filter(q => q.ch === c && q.main).every(q => Q.isDone(q.id))) return { c, s }; } return null; };
  const xeStand = () => { const n = G.SC.def && G.SC.def.nodes; return n && n.stone_stand; };
  /* r3.783.0：封印檢查一律直接到封印石下方（不再從後山入口往上跑） */
  const xeBelow = () => { const d = G.D.scenes.hub_mountain, n = d && d.nodes && d.nodes.stone_stand; return n ? [n[0] - 10, n[1] + 150] : null; };
  const xeDrop = () => { const t = xeBelow(); if (!t) return; const p = G.SC.walkable && G.SC.walkable(t[0], t[1]) ? t : (G.SC.snap && G.SC.snap(t[0], t[1], 'walk', 200)); if (p) { G.H.x = p[0]; G.H.y = p[1]; G.H.face = 1; } };
  /* r3.56.0：後山封印石旁固定站一個小雪（不靠跟隨），找她說話才開始；對話時鏡頭移到封印石 */
  let xeN = null;
  const xeSpot = () => { const n = xeStand(); if (!n) return null; return (G.SC.snap && G.SC.snap(n[0] - 110, n[1] - 30, 'open', 120)) || [n[0] - 110, n[1] - 30]; };
  function xePlace() { if (G.SC.id !== 'hub_mountain' || !xePend() || busyQ('hub_mountain')) return; const p = xeSpot(); if (!p) return;
    if (!xeN || !G.NPC.includes(xeN)) { xeN = { npc: 'xue', xe: 1, name: '小雪', pid: 'xue', x: p[0], y: p[1], face: 1, keep: 1 }; G.NPC.push(xeN); }
    if (!G.HUB.marks.some(m => m.id === 'xue_end')) G.HUB.marks.push({ id: 'xue_end', n: xeN, x: xeN.x, y: xeN.y, label: xePend().c >= 11 ? '小雪・說說話' : '小雪・封印檢查', kind: 'talk', main: true, run: xeRun }); }
  let XB = 0;
  function xeRun() { const p = xePend(); if (!p || G.DLG.list) return; F()['xe_' + p.c] = 1; G.SAVE.markDirty(); XB = 1; const X = G.XUE, sn = xeStand();
    if (sn) G.CAMLOOK = { x: sn[0], y: sn[1] - 160 }; if (xeN) { G.H.x = xeN.x + 90; G.H.y = xeN.y + 6; G.H.face = -1; }   // 主角站到小雪旁
    if (xeN) xeN.face = 1; if (X && X.act) { X.act('lantern', 2.5); G.STORY.later(150, () => X.act('cast', 8)); }
    G.HUB.marks = G.HUB.marks.filter(m => m.id !== 'xue_end'); if (p.c < 11) G.UI.banner('封印石', '裂痕又變深了……');
    G.STORY.later(140, () => { if (xeN) G.CAMLOOK = { x: xeN.x + 45, y: xeN.y - 40 };   // 先看封印石 2.3 秒，再拉回兩人開始對話
    G.DLG.start(pick(p.s.lines), () => { XB = 0; G.CAMLOOK = null; if (X) X.pose = null; G.STORY.later(120, () => { if (xeN) { G.NPC = G.NPC.filter(n => n !== xeN); xeN = null; } }); }); }); }
  /* r3.263.0：後日談回神社報告完，小雪直接邀你去後山（淡出到封印石前、自動開始）；第 11 章封印石已碎，就在神社說話；封印檢查做完才出「第X章 完」與下一章開場 */
  let XA = 0;
  function xeInvite() { const p = xePend(); if (!p || G.DLG.list || busyQ('hub_shrine') || (G.HUB.pending && G.HUB.pending(p.c + 1) && false)) return;
    if (p.c >= 11) { G.STORY.later(30, () => { if (G.SC.id === 'hub_shrine' && xePend()) xeRun(); }); return; }
    G.DLG.start([{ who: '小雪', text: '……封印石那邊，我想去看看。陪我一起去吧。' }], () => { XA = p.c; G.SC.trans = { t: 0, to: 'hub_mountain', at: xeBelow() }; }); }
  const en0 = G.STORY.onEnter.bind(G.STORY);
  G.STORY.onEnter = function (id) { en0(id); G.CAMLOOK = null; xeN = null; if (id !== 'hub_shrine' && id !== 'hub_mountain') return;
    if (id === 'hub_mountain' && xePend() && !busyQ('hub_mountain')) { if (!XA) xeDrop(); XA = XA || xePend().c; }   /* r3.783.0：自己走進後山也一樣：站到封印石下方、直接開始 */
    G.STORY.later(80, () => { if (G.SC.id !== id || !xePend()) { XA = 0; return; }
      if (id === 'hub_shrine') { xeInvite(); return; } xePlace(); if (XA) { XA = 0; G.STORY.later(30, () => { if (G.SC.id === 'hub_mountain' && xePend() && !G.DLG.list) xeRun(); }); } }); };
  let xiT = 0; (function hkInv() { if (!G.STORY || !G.STORY.step) return setTimeout(hkInv, 60); const s0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { s0(); if (G.SC.id === 'hub_shrine' && ++xiT % 45 === 0 && !G.DLG.list && G.mode === 'play' && xePend() && !G.SC.trans) { const p = xePend(); if (!F()['xi_' + p.c]) { F()['xi_' + p.c] = 1; xeInvite(); } } }; })();   /* 在神社報告完（同一張圖）時也邀一次 */
  G.XE = { pend: xePend, run: () => xeRun(), npc: () => xeN, busy: () => !!XB,
    /* 從外面直接一起過去（小雪開口邀的，68）：第 11 章起在神社說話，之前到封印石前直接開始 */
    go() { const p = xePend(); if (!p || G.SC.trans) return; F()['xi_' + p.c] = 1; if (p.c < 11) XA = p.c; G.SC.trans = p.c >= 11 ? { t: 0, to: 'hub_shrine', at: null } : { t: 0, to: 'hub_mountain', at: xeBelow() }; },
    need: c => { const s = T.slots['xue_end:ch' + String(c).padStart(2, '0')]; return !!(s && c >= 1 && c <= 11 && !F()['xe_' + c]); },
    guide() { const p = xePend(); if (!p) return null; const lab = p.c >= 11 ? '和小雪說說話' : '封印檢查', id = G.SC.id, H = G.HUB, pt = to => { const q = ((G.SC.def || {}).portals || []).find(k => k.to === to); return q && H.portalXY ? H.portalXY(q) : null; };
      if (p.c >= 11) { if (id === 'hub_shrine') return { text: lab }; const a = id === 'hub_city' && pt('hub_shrine'); return a ? { text: '和小雪一起回神社', x: a[0], y: a[1], label: '神社' } : { text: '和小雪一起回神社' }; }
      if (id === 'hub_mountain') return xeN ? { text: lab + '：和小雪說話', x: xeN.x, y: xeN.y, label: '小雪' } : { text: lab + '：在封印石前' };   /* r3.786.0：人已經在後山（直接站到石前），不再寫「到後山」 */
      if (id === 'hub_shrine') { const a = pt('hub_mountain'); return a ? { text: '和小雪一起去後山', x: a[0], y: a[1], label: '後山' } : { text: '和小雪一起去後山' }; }
      if (id === 'hub_city') { const a = pt('hub_shrine'); return a ? { text: '和小雪一起回神社', x: a[0], y: a[1], label: '神社' } : { text: '和小雪一起回神社' }; }
      const st = G.NAV && G.NAV.list && G.NAV.list.find(o => o.save); return st ? { text: '和小雪一起回神社', x: st.x, y: st.y, label: '祈願石' } : { text: '和小雪一起回神社' }; } };
  const sp0 = G.STORY.step.bind(G.STORY); let xeT = 0;
  G.STORY.step = function () { sp0(); if (G.SC.id === 'hub_mountain' && ++xeT % 30 === 0 && !G.DLG.list) xePlace(); };
  /* 鏡頭看向指定點（封印石） */
  const ct0 = G.SC.camTarget.bind(G.SC); G.SC.camTarget = function () { const L = G.CAMLOOK, d = this.def; if (!L || !d) return ct0(); const { vw, vh } = this.view();
    return { x: Math.max(vw / 2, Math.min(d.w - vw / 2, L.x)), y: Math.max(vh / 2, Math.min(d.h - vh / 2, L.y)) }; };
  const gd0 = Q.guide.bind(Q); Q.guide = function () { const g = gd0(); if (g && g.text) { const p = Q.pinned && Q.pinned(); if (!(p && p.ch >= 13 && !G.SAVE.data.flags.gameClear && G.RPG.d().track !== p.id && !(Q.inGd && Q.inGd()) && xePend())) return g; } if (!xePend()) return g;   /* r3.511.0：本篇的封印檢查還沒做 → 不讓自動追蹤的外傳主線蓋過去 */   // 主線做完、還沒封印檢查：指引去後山
    return G.XE.guide(); };
  /* ---------- 夥伴閒聊泡泡 ---------- */
  let bch = 0; const base = {};
  function banterSync() { const c = Math.min(12, G.HUB.cur()), B = G.BANTER; if (!B || !B.LINES || c === bch) return; bch = c;
    for (const id in PN) { const Ls = B.LINES[id]; if (!Ls) continue; if (!base[id]) base[id] = (Ls.idle || []).slice(); const extra = [];
      for (let k = 1; k <= c; k++) { const s = T.slots['party_talk:' + id + ':ch' + String(k).padStart(2, '0')]; if (s) for (const l of s.lines) if ((G.WN ? G.WN(l) : l.who) === PN[id] && l.text.length <= 30) extra.push(l.text); }
      Ls.idle = base[id].concat(extra.slice(-24)); } }
  const be0 = G.STORY.onEnter; G.STORY.onEnter = function (id) { be0(id); try { banterSync(); } catch (e) {} };
  /* ---------- 開機載入 ---------- */
  const boot0 = G.ASSET.boot.bind(G.ASSET);
  G.ASSET.boot = () => boot0().then(r => fetch('a/text/index.json?v=' + G.VER).then(x => x.ok ? x.json() : []).catch(() => [])
    .then(list => Promise.all(list.map(f => fetch('a/text/' + f + '?v=' + G.VER).then(x => x.ok ? x.json() : null).catch(() => null))))
    .then(ds => { for (const d of ds) if (d) T.report = (T.report || []).concat(load(d)); return r; }));
})();
