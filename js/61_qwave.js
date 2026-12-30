/* ==========================================================================
 * 神諭之地 重製版 — 61_qwave.js
 * Version : r3.867.0  (2026-12-30)　人物站位、名牌與對話修正；21 位居民換新圖（頭身比例修正，阿紺、平八的娘、阿鈴、阿春、權太、小太郎、小六改用自己的圖，小六加半身像）；神木大小；外傳隊友台詞；測試頁新增立體模型感開關（預設關）
 * 舊版    : r3.864.0  (2026-12-29)　分層地圖的房子釘在著地線（不再漂移）、只有主角被擋住才透明；荒廢的拜殿不再站人；小雪不掛名牌；掉落物名牌不再上下跳；刪掉沒用到的舊圖
 * 舊版    : r3.858.0  (2026-12-28)　第 11 章照新順序（分藥、送亡魂、小雪失蹤、後山遺物、下黃泉）；漲潮重做、避潮台用得到；奪回兩岸城改 8 波；潮汐祭重做；同一張圖一次只打一件；說話與打鬥的人原地交接、同一人不再站兩個；普攻漏傷害補回；轉生後外傳不再直接開
 * 舊版    : r3.855.0  (2026-12-27)　兩件任務在同一張圖不再互相擋（點哪件先演哪件，另一件演完接回來）；現場戲的人不再借用別處的同一人（工人任務找不到平八、不跟著走）；同一人身上有多件任務先讓玩家選；一起跟著走的人排成一列、跟得上
 * 舊版    : r3.853.0  (2026-12-26)　攻寨重新設計：白天／晚上、五波增援、士兵會被打與退回本陣、本陣旗、撞門車會壞；任務人物遇妖怪躲避與退後；任務點不再多補人；天下爭霸卡片文字小修
 * 舊版    : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
 * 變更    : r3.27.0 主線也套用；只看目前這一步（同圖後面有討伐也照樣先打波次）。
 * 變更    : r3.23.0 新增。
 *           ・調查點有人說話（不是蒼真）→ 該點站一個人（專屬圖優先，否則依名字用通用村民圖；「回聲」用靈光），標記改為「對話」。
 *           ・支線任務在任務／副本地圖（Q_／D_）只有對話／調查 → 進圖先擊退 3 波怪（每波 3～4 隻，第 3 波帶精英，不重生），
 *             清完目標 NPC 才從畫面邊走進來。進度存在任務狀態（wv），中途離開下次從第 1 波重來；清完不再重複。
 *           ・同步每 20 幀一次，不逐幀掃描。
 * 依賴    : 53_quest（Q.marks、Q.L、Q.build、Q.load）、20_npc（AMB）、59_stage（STAGE.find）、02_scene。
 * ========================================================================== */
'use strict';
(function () {
  const Q = G.QST, SC = G.SC, H = G.H; if (!Q) return;
  const qs = () => G.SAVE.data.qs || (G.SAVE.data.qs = {});
  const cur = q => { const s = qs()[q.id]; return s && !s.done ? q.steps[s.s] : null; };
  const lines = L => { try { return typeof L === 'function' ? L() : L; } catch (e) { return null; } };
  const alive = e => e && e.st !== 'dead' && e.hp > 0;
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
      if (!G.AMB) return; G.AMB.add(f && f.k === 'amb' ? f.u : genU(who), x, y, { name: who, hold: true, noMerge: 1, onTalk: talk }).then(a => { if (!a) return; if (SC.id !== sid || PEO[k] !== o) { G.AMB.remove(a); return; } o.a = a;
        if (!a.qnew || a._ref > 1) { if (!a.qnew) o.reuse = 1; if (a.shop || /clerk|smith|merchant|shop|doctor/.test(a.role || '')) { o.a = null; return; } a.x = x; a.y = y; a.st = 'idle'; }   /* 同圖本來就有這個人（67_cast 借用）→ 請他走到物件旁；店家、服務人員不搬 */
        a.qp = 1; a.evOff = 0; a.face = -1; a.hold = true; }); }); }
  function placePeople() { const sid = SC.id;
    for (const m of Q.marks) { const who = speaker(m); if (m.side || m.cast) placeSide(m); if (!who) continue; m.kind = 'talk'; m.label = who; if (PEO[m.id]) { const o = PEO[m.id];
        if (o.a && o.a.amb && !o.a.wisp && !(G.AMB && G.AMB.list.includes(o.a))) { delete PEO[m.id]; }   /* r3.52.0：站位的人被合併／移除了 → 重新找人站上去（原本標記跟著已移除的人，只剩地上的框） */
        else { if (o.a && o.a.x !== undefined) { m.x = o.a.x; m.y = o.a.y; if (o.a.amb) { o.a.qp = 1; o.a.evOff = 0; } } continue; } }
      const o = PEO[m.id] = { sid }; if (who === '回聲' || (NONHUMAN.test(who) && !(G.STAGE && G.STAGE.find(who)))) { o.a = { name: who, x: m.x, y: m.y, wisp: 1 }; G.NPC.push(o.a); continue; }
      /* r3.366.0：同一人有兩個以上任務點（例：冬乃同時有 ? 與 !）→ 共用已站好的那位，不再另生一個同名的人 */
      const sm = n => n && n.name && (G.CAST ? G.CAST.same(n.name, who) : n.name === who), dupP = Object.keys(PEO).find(k => k !== m.id && PEO[k].sid === sid && PEO[k].a && !PEO[k].a.wisp && PEO[k].a.x > -999 && sm(PEO[k].a));
      if (dupP) { o.a = PEO[dupP].a; o.reuse = 1; m.x = o.a.x; m.y = o.a.y; continue; }
      const ex = G.AMB && G.AMB.list.find(n => (G.CAST ? G.CAST.same(n.name, who) : n.name === who) && !Object.values(PEO).some(x => x.a === n));   // 村裡本來就有這個人：叫他站到調查點
      if (ex) { o.a = ex; o.reuse = 1; Object.assign(ex, { x: m.x, y: m.y, hold: true, st: 'idle', qp: 1, evOff: 0, onTalk: () => G.CAST ? G.CAST.talk(ex) : (Q.marks.includes(m) && (G.UI.near = null, m.run())) }); continue; }   /* r3.30.0：同一人有多件委託 → 選單（不再藏起其他委託） */
      const f = G.STAGE && G.STAGE.find(who);
      if (f && (f.k === 'an' || f.k === 'npc' || f.k === 'pa')) { const key = f.k !== 'npc' && f.key && f.key(); const a = o.a = f.k === 'npc' ?   /* r3.266.1：夥伴（pa）用自己的圖，不再補成路人 */ { npc: f.npc, name: who, x: m.x, y: m.y, face: 1 } : { anim: key, hk: f.hk || 1, nat: f.nat || 1, name: who, x: m.x, y: m.y, face: -1 }; G.NPC.push(a);
        if (a.anim) Promise.resolve(G.ANIM.load(key)).then(u => { if (!u || !u.act) return; a.u = u; const k = Object.keys(u.act).filter(n => /idle|stand/.test(n) && !/arm|fx|shadow/.test(n)).sort((x, y) => x.length - y.length)[0] || Object.keys(u.act)[0]; a.clip = u.act[k]; }, () => 0); continue; }
      if (G.AMB) G.AMB.add(f && f.k === 'amb' ? f.u : genU(who), m.x, m.y, { name: who, hold: true, onTalk: () => { if (Q.marks.includes(m)) { G.UI.near = null; Q.tapQ = m.q ? m.q.id : null; m.run(); } } }).then(a => { if (!a) return; if (SC.id !== sid || PEO[m.id] !== o) { G.AMB.remove(a); return; } o.a = a; a.face = H.x < a.x ? -1 : 1; }); } }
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
})();
