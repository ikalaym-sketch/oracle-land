/* ==========================================================================
 * 神諭之地 重製版 — 20_npc.js
 * Version : r3.868.0  (2026-12-30)　晚上：真的燈光與影子、招式照亮四周；休息切換白天晚上、店家打烊、三個夜攤；立體模型感預設開啟
 * 舊版    : r3.867.0  (2026-12-30)　人物站位、名牌與對話修正；21 位居民換新圖（頭身比例修正，阿紺、平八的娘、阿鈴、阿春、權太、小太郎、小六改用自己的圖，小六加半身像）；神木大小；外傳隊友台詞；測試頁新增立體模型感開關（預設關）
 * 舊版    : r3.865.0  (2026-12-29)　第11章逃出黃泉（一直跑的地圖、由右往左）、兩岸城夜間／戰火／戰場／重建與後山夜間改成地面＋物件分層、沒有居民的地圖對話泡泡修正
 * 舊版    : r3.858.0  (2026-12-28)　第 11 章照新順序（分藥、送亡魂、小雪失蹤、後山遺物、下黃泉）；漲潮重做、避潮台用得到；奪回兩岸城改 8 波；潮汐祭重做；同一張圖一次只打一件；說話與打鬥的人原地交接、同一人不再站兩個；普攻漏傷害補回；轉生後外傳不再直接開
 * 舊版    : r3.855.0  (2026-12-27)　兩件任務在同一張圖不再互相擋（點哪件先演哪件，另一件演完接回來）；現場戲的人不再借用別處的同一人（工人任務找不到平八、不跟著走）；同一人身上有多件任務先讓玩家選；一起跟著走的人排成一列、跟得上
 * 舊版    : r3.853.0  (2026-12-26)　攻寨重新設計：白天／晚上、五波增援、士兵會被打與退回本陣、本陣旗、撞門車會壞；任務人物遇妖怪躲避與退後；任務點不再多補人；天下爭霸卡片文字小修
 * 變更    : r3.7.0 生成位置改用可走遮罩：只在「寬敞區」（離邊 ≥3 格）；城鎮依 a/place.json 的商店定點／活動區／動物區；走動目標也要寬敞。
 * 變更    : r3.5.1 修正：泡泡繪製會重畫背景，導致所有人物（含主角、妖怪）閃一下消失；NPC 圖集保留上限 24→14（省記憶體）。
 * 變更    : r3.5.0 AM.add／remove（事件臨時 NPC）、onTalk／follow（護送）／hold／onArrive；傳送役選項。
 * 變更    : r3.4.0 新增。P6 路人／動物：進場依 20_npcdata 配置生成，會自己走動、停下、做動作；商店 NPC 站定。
 * 說明    : ・圖集 a/p/n_<id>.json＋webp，進場時才載入（只載這張地圖用到的），超過 24 個單位釋放最久沒用的。
 *           ・行為：待機 → 走到附近可走點 → 做動作（工作／理毛…）；主角靠近（70px）時停下轉頭，偶爾打招呼泡泡。
 *           ・NPC 之間：每 7～14 秒挑兩個人走近聊天（頭上泡泡輪流說），台詞依劇情進度 P 篩選。
 *           ・點擊（談）：開對話框，台詞依職業＋地點＋進度輪流出（不重複到用完）；商店 NPC 有「看看商品」。
 *           ・動物：點擊叫一聲並做動作。戰鬥中照常活動，不逃跑、不消失。泡泡同時最多 2 個。
 *           ・只讀旗標，不寫存檔。
 * 依賴    : 12_anim（G.ANIM）、02_scene（walkable／depth）、06_story（onEnter／step／UI.near）、05_dialog、21_shop（G.SHOP）。
 * ========================================================================== */
'use strict';
(function () {
  const ctx = G.ctx, A = G.ANIM, D = G.NPCD, F = () => G.SAVE.data.flags, SC = G.SC;
  const AM = G.AMB = { idx: null, list: [], bubs: [], used: [], chatT: 400, conv: null, sid: null };
  fetch('a/p/npcs.json?v=' + G.VER).then(r => r.json()).then(j => { AM.idx = j; if (G.SC.id) AM.enter(G.SC.id); }).catch(e => console.warn('npcs', e));
  /* 劇情進度：已進入的最高章；終章頭目擊敗＝13 */
  AM.P = function () { const f = F(); let c = 1; for (let i = 2; i <= 12; i++) if (f['ch' + i]) c = i; if (f.boss_W_R12_06) c = 13; return c; };
  const ok = (a, b) => { const p = AM.P(); return p >= a && p <= b; };
  /* r3.793.0：台詞列 [起,迄,句,條件]——第 4 欄是 63_text 的條件（done／flag…，神州與通關後分段用）；輪播時本章附近的新台詞出現兩倍 */
  const okc = l => ok(l[0], l[1]) && (!l[3] || !G.TEXT || !G.TEXT.ok || G.TEXT.ok(l[3]));
  AM.roleLine = function (n) { const P = AM.P(), all = (D.ROLE[n.role] || []).concat(D.PLACE[AM.sid] || []).filter(okc); if (!all.length) return null;
    const cur = all.filter(l => l[0] >= P - 1 || l[3]); n.li = (n.li == null ? Math.floor(Math.random() * 997) : n.li) + 1;
    const src = cur.length && n.li % 3 ? cur : all; return src[n.li % src.length][2]; };
  /* 種子亂數：同一張地圖每次進來，商店位置一樣 */
  const seeded = s => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909), (h >>> 0) / 4294967296)); };
  const SPD = { n_a_cat: 0.55, n_a_dog: 0.8, n_a_hen: 0.32, n_a_chick: 0.38, n_a_rooster: 0.34, n_a_sparrow: 0.5, n_a_crow: 0.42, n_a_deer: 0.6, n_a_rabbit: 0.85, n_a_fox: 0.8,
    n_a_tanuki: 0.5, n_a_macaque: 0.7, n_a_pheasant: 0.45, n_a_cow: 0.28, n_a_packhorse: 0.42, n_a_butterfly: 0.55, n_a_dragonfly: 0.9 };
  const MOVE = ['walk', 'trot', 'hop', 'scurry', 'fly'], NOEXTRA = ['walk', 'idle', 'dialogue', 'trot', 'hop', 'scurry', 'fly', 'takeoff', 'land', 'alight', 'hover', 'glide', 'perch'];
  const FLY = { n_a_butterfly: 1, n_a_dragonfly: 1 };

  /* ---------- 進場：配置 ---------- */
  AM.enter = function (id) {
    AM.list = []; AM.bubs = []; AM.conv = null; AM.chatT = 300; AM.sid = id; if (!AM.idx) return;
    const d = G.D.scenes[id]; if (!d || d.boss || d.dungeon) return;
    const cast = D.CAST[id], want = [];   // [unit, shopId|null, isAnimal]
    if (cast) { (cast.h || []).forEach(u => want.push([u, null])); (cast.s || []).forEach(([u, s]) => want.push([u, s])); (cast.a || []).forEach(u => want.push([u, null])); }
    else if (!d.safe && (d.ch || /^W_R01/.test(id))) { const ch = d.ch || 1, pool = D.FIELD[ch] || [], n = Math.floor(Math.random() * 4);   // 野外：0～3 隻動物＋偶爾一位旅人
      for (let i = 0; i < n && pool.length; i++) want.push([pool[Math.floor(Math.random() * pool.length)], null]);
      if (ch <= 9 && Math.random() < 0.3) want.push([D.TRAVELER[Math.floor(Math.random() * D.TRAVELER.length)], null]); }
    if (cast) nightCast(id, want);
    const units = [...new Set(want.map(w => w[0]).filter(u => AM.idx[u]))]; if (!units.length) return;
    AM.used = AM.used.filter(u => !units.includes(u)).concat(units);
    while (AM.used.length > 28) {   /* r3.360.0：14→28，來回走不會一直重載 */ const u = AM.used.shift(); if (A.U[u] && !units.includes(u)) A.free(u); }
    Promise.all(units.map(u => A.load(u).catch(e => console.warn(e)))).then(() => { if (G.SC.id !== id) return; spawnAll(id, want); });
  };
  /* 居民能不能站：可走，而且不在還沒修好的橋上 */
  const offB = (x, y) => !!(G.HUBV && G.HUBV.offBridge && G.HUBV.offBridge(x, y)), canW = (x, y) => SC.walkable(x, y) && !offB(x, y);
  function spot(rnd, avoid, minGap) {
    const d = SC.def, P = d.portals || [];
    for (let k = 0; k < 120; k++) { const x = 90 + rnd() * (d.w - 180), y = SC.y0 + rnd() * (SC.y1 - SC.y0);
      if ((SC.room ? SC.room(x, y) : SC.walkable(x, y) ? 3 : 0) < 3 || offB(x, y)) continue; if (P.some(p => { const px = p.line ? p.line[0][0] : p.x !== undefined ? p.x : (p.rect ? p.rect[0] : -999); return Math.abs(px - x) < 150; })) continue;
      if (avoid.some(o => Math.hypot(o[0] - x, (o[1] - y) * 1.5) < minGap)) continue; return [x, y]; }
    return null;
  }
  /* 活動區內的寬敞點 */
  function inZone(z, taken) { for (let k = 0; k < 60; k++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * z[2], x = z[0] + Math.cos(a) * r, y = z[1] + Math.sin(a) * r * 0.6;
      if (SC.room(x, y) >= 3 && !offB(x, y) && !taken.some(o => Math.hypot(o[0] - x, (o[1] - y) * 1.5) < 50)) return [x, y]; } return null; }
  function spawnAll(id, want) {
    const rs = seeded(id), rr = Math.random, taken = [[G.H.x, G.H.y]], PL = G.PLACE && G.PLACE[id]; let zi = 0;
    for (const [u, shop] of want) { const I = AM.idx[u], un = A.get(u); if (!I || !un) continue;
      let p = null, zone = null; if (shop && NT.pos[shop]) p = SC.snap(NT.pos[shop][0], NT.pos[shop][1], 'walk', 60);
      if (!p && PL && shop && PL.shops && PL.shops[shop]) p = SC.snap(PL.shops[shop][0], PL.shops[shop][1], 'open', 90);
      else if (PL && !shop) { const ak = u.replace('n_a_', ''), Z = I.an ? (PL.azones && (PL.azones[ak] || PL.azones.default)) || PL.zones : PL.zones; if (Z && Z.length) { zone = Z[(zi++) % Z.length]; p = inZone(zone, taken); } }
      if (u === 'n_t_human_clerk' && id === 'hub_city') { const c = (SC.def.nodes || {}).center; if (c) p = [100, 652]; }   // r3.128.3：時雨站在西邊神社傳點下方   // r3.41.1：時雨直接站在渡口（原本先出現在店位、再被搬到渡口，看起來像閃一下就不見）
      if (!p) p = spot(shop ? rs : rr, taken, shop ? 170 : 60); if (!p) continue; taken.push(p);
      const n = mk(u, p, shop); if (zone) n.R = Math.min(n.R, zone[2]); AM.list.push(n); }
    for (const n of AM.list) if (!G.NPC.includes(n)) G.NPC.push(n);   /* r3.30.0：先加進來的任務 NPC 不再重複放進 G.NPC（同一人畫兩次） */
  }
  /* ======================= 夜晚（r3.868.0） =======================
   * 早晚記在 SAVE.data.tod（1＝晚上），只有「休息」和任務會改（217 MF.setTod）。晚上進城鎮：
   *  1. 藥舖、茶食、鍛冶、雜貨、珍品、妖玉打烊：老闆不在，門口掛「打烊」，點了會問要不要休息到早上。傳送役照常。
   *  2. 路人留一半，孩子、雞、鳥、蝴蝶不出來；手上任務要找的人、可以接的委託人一定在。
   *  3. 夜攤：NT.AT 寫哪張圖、站哪裡、幾時開（貨在 21_shop，攤子的圖由 189_mapart 擺）。
   * 主線預設白天：走進有主線的野外就天亮；城裡的主線人物點下去會先問要不要休息到早上。寫明夜裡的步驟不管。 */
  const CLOSE = { med: 1, tea: 1, smith: 1, goods: 1, curio: 1, yg: 1 }, MX = () => G.MAPFX, qs = () => G.SAVE.data.qs || {};
  const NT = G.NIGHT = { pos: {}, doors: [],
    AT: { hub_city: [['n_sagitsune', 'nsuna', 286, 650, 'obj_fest_shooting_stall_on', 338, 655, () => !!F().ch2], ['n_oni_uncle', 'nfish', 554, 652, 'obj_fest_fish', 610, 658, () => G.QST && G.QST.isDone('c8_s_market')], ['n_t_kappa_mentor', 'nyokai', 1010, 656, 'obj_fest_mask_stall_on', 956, 662, () => !!F().ch3]],
      T_yokai: [['n_oni_uncle', 'nfish', 604, 502, 'obj_fest_fish', 660, 508, () => !!F().ch6], ['n_t_kappa_mentor', 'nyokai', 954, 502, 'obj_fest_mask_stall_on', 900, 508, () => !!F().ch3]] },
    /* 平常的晚上（夜市、祭典照原本的人） */
    on: () => { const M = MX(); return !!(M && M.tod && M.tod() && M.can(SC.id)) && !(SC.id === 'hub_city' && G.HUBV && G.HUBV.fest && G.HUBV.fest()); },
    /* 今晚這張圖有哪些夜攤；兩岸城打仗、重建時不開 */
    stalls: id => !NT.on() || (id === 'hub_city' && G.HUBV && /^(ruin|war|rebuild)$/.test(G.HUBV.state() || '')) ? [] : (NT.AT[id] || []).filter(s => s[7]()),
    closed: id => NT.on() && !!CLOSE[G.SHOP.type(id)],
    /* 能不能在這裡休息：有早晚之分的圖、不在劇情裡、附近沒有敵人 */
    ok: () => !!(F().prologue && MX() && MX().can && MX().can(SC.id)) && !(G.INTRO && G.INTRO.active()) && !G.STORY.cut && !(G.TK && G.TK.LIVE && G.TK.LIVE.on),
    word: () => MX().tod() ? '休息到早上' : '休息到晚上',
    go(v) { if (SC.trans) return; if (G.E.some(e => e.hp > 0 && e.st !== 'dead' && !e.ally && !e.train && Math.hypot(e.x - G.H.x, e.y - G.H.y) < 420)) return G.UI.toast('附近還有敵人'); if (v === undefined) v = MX().tod() ? 0 : 1; const H = G.H;
      SC.trans = { t: 0, to: SC.id, at: [H.x, H.y], fn: () => { MX().setTod(v, 1); H.hp = H.hpMax; G.STORY.later(30, () => G.UI.banner(v ? '入夜了' : '天亮了', v ? '店家打烊了' : '店家開門了')); } }; },
    ch: () => ({ label: NT.word(), then: [{ do: () => G.STORY.later(2, () => NT.go()) }] }),
    shut(n) { G.DLG.start([{ who: (n && n.name) || '', text: n && n.name ? '今天打烊了，明天早上再來吧。' : '（門關著，今天已經打烊了。）' }, { choice: [NT.ch(), { label: '離開', then: [] }] }]); },
    /* 走進另一張圖：那裡有自己會演的主線（或整張野外的主線）→ 天亮；城裡要點人才開始的，留給 wrap 問 */
    arrive(id) { const M = MX(); if (!M || !M.tod || !M.tod()) return; const Q = G.QST; if (!Q) return; const q = Q.L.find(q => { const s = q.main && qs()[q.id], t = s && !s.done && q.steps[s.s]; return t && t.map === id && !M.stepN(t) && !(D.CAST[id] && /^(talk|look|gather)$/.test(t.t)); }); if (!q) return; M.setTod(0, 1); G.STORY.later(40, () => G.UI.banner('天亮了', '')); },
    /* 晚上點主線的人：先問要不要休息到早上（53 build 之後套上） */
    wrap(L) { for (const m of L) { if (!m.q || !m.q.main || m._nt || !m.run) continue; const r0 = m.run; m._nt = 1; m.run = function () { const s = qs()[m.q.id], t = s ? m.q.steps[s.s] : m.q.giver, M = MX(); if (!NT.on() || M.stepN(t) || !D.CAST[SC.id]) return r0.apply(this, arguments);
        G.DLG.start([{ who: '', text: '（夜深了，等天亮再說比較好。）' }, { choice: [NT.ch(), { label: '再逛一下', then: [] }] }]); }; } } };
  /* 這張圖現在有任務要找的人（名字） */
  function needed(id) { const Q = G.QST, S = []; if (!Q) return S; for (const q of Q.L) { const s = qs()[q.id]; let t = null; if (!s) { try { if (q.giver && q.giver.map === id && Q.avail(q)) t = q.giver; } catch (x) {} } else if (!s.done) t = q.steps[s.s]; if (!t || (t.map && t.map !== id)) continue; if (t.name) S.push(t.name); if (Array.isArray(t.lines)) for (const l of t.lines) if (l && l.who) S.push(l.who); } return S; }
  function nightCast(id, want) { NT.pos = {}; NT.doors = []; if (!NT.on()) return; const need = needed(id), same = G.CAST ? G.CAST.same : (a, b) => a === b, nm = u => (D.UNIT[u] || [u])[0], wanted = u => { const pid = G.ID && G.ID.NM[nm(u)]; return need.some(n => n === pid || same(n, nm(u))); }, out = [], hum = [], ST = NT.stalls(id), R9 = seeded(id + '夜'), PL = G.PLACE && G.PLACE[id];
    for (const w of want) { const [u, s] = w, role = (D.UNIT[u] || [])[1]; if (ST.some(q => q[0] === u)) continue;   /* 晚上擺攤的人，白天的位子空著 */
      if (s) { if (!CLOSE[G.SHOP.type(s)]) { out.push(w); continue; } if (PL && PL.shops && PL.shops[s]) { let [x, y] = PL.shops[s], y2 = y; while (y - y2 < 110 && SC.walkable(x, y2 - 4)) y2 -= 4; NT.doors.push({ s, x, y: y - y2 < 110 ? y2 + 4 : y }); }   /* 往上找到牆邊 */ if (wanted(u)) { out.push([u, null]); } continue; }
      if (AM.idx[u] && AM.idx[u].an) { if (/_(cat|dog|tanuki|fox|packhorse|deer)$/.test(u)) out.push(w); continue; }
      if (wanted(u)) out.push(w); else if (role !== 'child') hum.push([w, role === 'guard' ? 1 : R9()]); }
    hum.sort((a, b) => b[1] - a[1]); for (const h of hum.slice(0, Math.ceil(hum.length / 2))) out.push(h[0]);
    for (const [u, k, x, y] of ST) { const s = k + '_' + id; NT.pos[s] = [x, y]; out.push([u, s]); }
    want.length = 0; want.push(...out); }
  /* 打烊的店門口：地上的記號由 52 HUB.marks 畫；換任務時記號會重建，不見了就補回 */
  let dtk = 0; function doorStep() { const HB = G.HUB; if (!NT.doors.length || ++dtk % 15 || !HB || !HB.marks) return; if (!NT.on()) { HB.marks = HB.marks.filter(m => !/^ntd:/.test(m.id || '')); NT.doors = []; return; }
    for (const d of NT.doors) if (!HB.marks.some(m => m.id === 'ntd:' + d.s)) HB.marks.push({ id: 'ntd:' + d.s, x: d.x, y: d.y, label: D.SHOPN[G.SHOP.type(d.s)] + '・打烊', kind: 'look', main: false, run: () => NT.shut(null) }); }
  function mk(u, p, shop) { const I = AM.idx[u], un = A.get(u);
      const meta = D.UNIT[u] || [I.n], role = meta[1] || null;
      const n = { amb: 1, u, un, name: meta[0], role, an: I.an, r: I.r, shop, x: p[0], y: p[1], hx: p[0], hy: p[1], face: Math.random() < 0.5 ? -1 : 1, st: 'idle', t: 30 + Math.random() * 200,
        act: 'idle', ms: Math.random() * 2000, spd: (SPD[u] || (role === 'child' ? 0.68 : role === 'porter' ? 0.42 : 0.52)), R: shop ? 0 : I.an ? 150 : 280, gcd: 0, li: 0, alpha: 0, _fa: 0, fly: FLY[u] ? 40 + Math.random() * 30 : 0 };
    if (shop) n.face = p[0] < SC.def.w / 2 ? 1 : -1; return n; }
  /* 事件用：臨時加一個路人／動物（o 可帶 name、shop、onTalk、hold、follow、onArrive…） */
  /* r3.787.0：圖集有、但路人索引（npcs.json）沒登記的人物 → 依圖集現場補一筆，不再整個人不出現（例：道滿 n_doman） */
  const idxFix = (u, o) => { if (!AM.idx || AM.idx[u]) return; const un = A.get(u); if (!un || !un.act) return; const acts = Object.keys(un.act); if (!acts.length) return;
    if (!un.act.idle) un.act.idle = un.act[acts.find(k => /idle|stand|wait/.test(k)) || acts[0]]; if (!un.act.walk) un.act.walk = un.act[acts.find(k => /walk|run/.test(k))] || un.act.idle;
    AM.idx[u] = { n: (o && o.name) || u, an: false, r: 0.96, acts }; console.warn('npc idx fix', u); };
  AM.add = function (u, x, y, o) { const id = G.SC.id; return A.load(u).then(() => { if (AM.idx) idxFix(u, o); if (G.SC.id !== id || !AM.idx || !AM.idx[u]) return null; const n = Object.assign(mk(u, [x, y], o && o.shop), o || {}); AM.list.push(n); G.NPC.push(n); return n; }); };
  AM.remove = function (n) { AM.list = AM.list.filter(q => q !== n); const i = G.NPC.indexOf(n); if (i >= 0) G.NPC.splice(i, 1); AM.bubs = AM.bubs.filter(b => b.n !== n); };
  /* ---------- 動作取格 ---------- */
  const has = (n, a) => !!n.un.act[a];
  const moveAct = n => MOVE.find(a => has(n, a)) || 'walk';
  const idleAct = n => FLY[n.u] ? 'hover' : has(n, 'idle') ? 'idle' : has(n, 'dialogue') ? 'dialogue' : null;   // r3.151.1：沒有待機圖的人，停下時用說話動作
  /* 走路的樣子（護送、同行、攻寨共用）：
   *  gait＝要不要走：停下來以後離開一段（far）才再起步，到了（near）先站穩 8 格才算停；原本每一格都在走和站之間切換，腳步一直從頭播
   *  pace＝腳步快慢跟著實際移動的速度（v＝每格幾 px、k＝身高），不會走得慢、腳卻很快 */
  AM.gait = (n, d, near, far, hold) => { if (n._gt) { if (d > near) n._gs = 0; else if ((n._gs = (n._gs || 0) + 1) > (hold || 8)) n._gt = 0; } else if (d > far) { n._gt = 1; n._gs = 0; } return !!n._gt; };
  AM.pace = (v, k) => Math.max(0.6, Math.min(1.9, v / (k * 0.0172)));
  AM.stride = (n, on, v, k) => { play(n, on ? moveAct(n) : idleAct(n) || 'idle'); if (on) n.ms += 16.7 * (AM.pace(v, k) - 1); };
  const extras = n => Object.keys(n.un.act).filter(a => !NOEXTRA.includes(a));
  function play(n, a) { if (n.act !== a) { n.act = a; n.ms = 0; } }
  function frame(n) {
    let rec = n.un.act[n.act];
    if (!rec) { const w = n.un.act[moveAct(n)] || n.un.act[Object.keys(n.un.act)[0]]; return w.f[0]; }   // 沒有 idle 的：站姿＝走路第 1 格
    return A.frameAt(rec, n.act === 'dialogue' && n.st === 'idle' && !has(n, 'idle') ? n.ms * 0.7 : n.ms);   // r3.151.2：說話動作當待機時放慢（每格約 0.6 秒）
  }
  const busy = n => n.st === 'talk' || n.st === 'meet' || n.chat;
  function pathOk(x0, y0, x1, y1) { const L = Math.hypot(x1 - x0, y1 - y0), k = Math.ceil(L / 24); for (let i = 1; i <= k; i++) if (!canW(x0 + (x1 - x0) * i / k, y0 + (y1 - y0) * i / k)) return false; return true; }
  function pickTarget(n) {
    for (let k = 0; k < 6; k++) { const a = Math.random() * 6.283, r = 50 + Math.random() * n.R, x = n.hx + Math.cos(a) * r, y = n.hy + Math.sin(a) * r * 0.45;
      if ((SC.room ? SC.room(x, y) >= 2 : SC.walkable(x, y)) && pathOk(n.x, n.y, x, y)) return [x, y]; }
    return null;
  }
  /* ---------- 每格更新 ---------- */
  AM.step = function () {
    if (G.mode !== 'play') return; if (!AM.list.length) { if (AM.bubs.length) { for (const b of AM.bubs) b.t++; AM.bubs = AM.bubs.filter(b => b.t < b.life); } return; }   /* 沒有居民的地圖，泡泡也要計時（原本停在第 0 格，永遠看不見） */
    if (!G.NPC.includes(AM.list[0])) G.NPC.push(...AM.list.filter(n => !G.NPC.includes(n)));   // 劇情重設 G.NPC 時補回
    const H = G.H, dt = 16.7;
    let fo9 = 0; for (const n of AM.list) { if (n._fz >= 0) n.ms = n._fz; else n.ms += dt;   /* r3.846.0：_fz＝戲裡停在這一格 */ if (n.alpha < 1) { const s9 = n._fa === n.alpha; n.alpha = Math.min(1, n.alpha + 0.04); if (s9) n._fa = n.alpha; } if (n.gcd > 0) n.gcd--;
      const dh = Math.hypot(H.x - n.x, (H.y - n.y) * 1.5);
      if (n.follow) { const fi = fo9++, tx = H.x - H.face * (38 + fi * 34), ty = H.y + 6 + (fi % 2) * 9, dx = tx - n.x, dy = ty - n.y, d = Math.hypot(dx, dy);   // 護送：跟在主角身後；好幾個人一起跟就排成一列，不疊在一起
        if (d > 260) { n.x = tx; n.y = ty; } else if (AM.gait(n, d, 6, 26)) { const sp = Math.min(d, n.spd * 2.6 * (d > 60 ? Math.min(1.7, 1 + (d - 60) / 90) : 1), Math.max(0.5, d * 0.09));   /* 落後就跑快一點（原本固定速度，落後兩百多才瞬間補位）；快到了自然放慢，跟著主角的速度走 */ if (d > 0.5) { n.x += dx / d * sp; n.y += dy / d * sp; } AM.stride(n, 1, sp, G.HERO_H * SC.depth(n.y)); if (Math.abs(dx) > 8) n.face = Math.sign(dx); } else play(n, idleAct(n) || 'idle'); continue; }
      if (n.chat) { if (Math.abs(H.x - n.x) > 4) n.face = Math.sign(H.x - n.x); play(n, has(n, 'dialogue') ? 'dialogue' : idleAct(n) || 'walk'); continue; }
      if (n.st === 'talk') { const o = n.mate; if (o && Math.abs(o.x - n.x) > 4) n.face = Math.sign(o.x - n.x); play(n, n.speaking && has(n, 'dialogue') ? 'dialogue' : idleAct(n) || 'idle'); continue; }
      if (!n.an && !n.shop && !n.march && dh < 70 && n.st !== 'meet') {   // 主角靠近：停下、轉頭、偶爾打招呼
        if (n.st === 'walk') { n.st = 'idle'; n.t = 90; } if (Math.abs(H.x - n.x) > 6) n.face = Math.sign(H.x - n.x);
        if (n.gcd <= 0 && Math.random() < 0.02) { const g = D.GREET[n.role]; if (g) bubble(n, g[Math.floor(Math.random() * g.length)], 110); n.gcd = 1200; } }
      if (n.shop) { if (n.st === 'act') { if (n.ms > A.dur(n.un.act[n.act])) { n.st = 'idle'; n.t = 300 + Math.random() * 400; } }
        else { play(n, idleAct(n) || 'idle'); if (--n.t <= 0) { const ex = extras(n); if (ex.length) { n.st = 'act'; play(n, ex[Math.floor(Math.random() * ex.length)]); } else n.t = 300; } }
        if (dh < 120 && Math.abs(H.x - n.x) > 6) n.face = Math.sign(H.x - n.x); continue; }
      if (n.st === 'idle') { play(n, idleAct(n) || 'idle'); if (n.hold && n.pace && !n.chat && dh > 60 && --n.t <= 0) { const a = Math.random() * 6.283, r = 18 + Math.random() * 30, x = n.px + Math.cos(a) * r, y = n.py + Math.sin(a) * r * 0.4;   // r3.41.0：任務 NPC 在原地附近小走動
          if (canW(x, y)) { n.st = 'walk'; n.tx = x; n.ty = y; } n.t = 180 + Math.random() * 240; continue; }
        if ((dh < 70 && !n.an) || n.hold) continue;
        if (--n.t <= 0) { const ex = extras(n), r = Math.random();
          if (ex.length && r < 0.3) { n.st = 'act'; play(n, ex[Math.floor(Math.random() * ex.length)]); }
          else { const t = pickTarget(n); if (t) { n.st = 'walk'; n.tx = t[0]; n.ty = t[1]; } else n.t = 60; } } }
      else if (n.st === 'act') { const rec = n.un.act[n.act]; if (rec && n.lock === n.act) { if (!rec.loop) n.ms = Math.min(n.ms, A.dur(rec) - 1); } else if (!rec || (!rec.loop && n.ms >= A.dur(rec)) || (rec.loop && n.ms > 2600)) { n.st = 'idle'; n.t = 80 + Math.random() * 240; } }
      else if (n.st === 'walk' || n.st === 'meet') { const dx = n.tx - n.x, dy = n.ty - n.y, d = Math.hypot(dx, dy), sp = n.spd * SC.depth(n.y);
        play(n, moveAct(n)); if (Math.abs(dx) > 2) n.face = Math.sign(dx);
        if (d <= sp) { n.x = n.tx; n.y = n.ty; if (n.st === 'meet') { n.st = 'talk'; } else { n.st = 'idle'; n.t = 90 + Math.random() * 300; if (n.onArrive) n.onArrive(n); } }
        else { const nx = n.x + dx / d * sp, ny = n.y + dy / d * sp; if (SC.walkable(nx, ny)) { n.x = nx; n.y = ny; } else { n.st = n.st === 'meet' ? 'talk' : 'idle'; n.t = 60; } }
        if (n.st === 'meet' && --n.mt <= 0) { n.st = 'talk'; } } }
    convStep();
    for (const b of AM.bubs) b.t++; AM.bubs = AM.bubs.filter(b => b.t < b.life);
  };
  /* ---------- 泡泡 ---------- */
  function bubble(n, text, life) { if (AM.bubs.some(b => b.n === n)) return; const cap = 2 - (G.NPCLIFE && G.NPCLIFE.bub ? 1 : 0); if (AM.bubs.length >= cap) return false; AM.bubs.push({ n, text, t: 0, life: life || 100 + text.length * 7 }); return true; }
  AM.bubble = bubble;
  /* ---------- NPC 之間的對話 ---------- */
  function convStep() {
    const c = AM.conv;
    if (c) { c.t++;
      if (c.ph === 'meet') { if (c.a.st === 'talk' && c.b.st === 'talk') { c.ph = 'say'; c.i = 0; c.t = 0; say(c); } else if (c.t > 420) endConv(); return; }
      if (G.DLG.active()) return;
      if (c.t >= c.life) { c.who.speaking = false; c.i++; if (c.i >= c.lines.length) return endConv(); say(c); }
      return; }
    if (--AM.chatT > 0) return; AM.chatT = 420 + Math.random() * 420;
    const P = AM.P(), pools = (D.CONV[AM.sid] || []).concat(D.CONV._).filter(v => P >= v.p[0] && P <= v.p[1] && (!v.c || !G.TEXT || G.TEXT.ok(v.c)));
    const free = AM.list.filter(n => !n.an && !n.shop && !n._qsKeep && !busy(n) && n.st !== 'ev' && Math.hypot(G.H.x - n.x, G.H.y - n.y) > 90);
    if (free.length < 2 || !pools.length) return;
    for (let k = 0; k < 8; k++) { const v = pools[Math.floor(Math.random() * pools.length)], r = v.r || [null, null];
      const A1 = free.filter(n => !r[0] || n.role === r[0]); if (!A1.length) continue; const a = A1[Math.floor(Math.random() * A1.length)];
      const B1 = free.filter(n => n !== a && (!r[1] || n.role === r[1]) && Math.hypot(n.x - a.x, n.y - a.y) < 340); if (!B1.length) continue; const b = B1[Math.floor(Math.random() * B1.length)];
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, sx = a.x < b.x ? -1 : 1;
      const ta = [mx + sx * 26, my], tb = [mx - sx * 26, my]; if (!canW(ta[0], ta[1]) || !canW(tb[0], tb[1])) continue; if (offB((a.x + ta[0]) / 2, (a.y + ta[1]) / 2) || offB((b.x + tb[0]) / 2, (b.y + tb[1]) / 2)) continue;
      for (const [n, t, m] of [[a, ta, b], [b, tb, a]]) { n.st = 'meet'; n.tx = t[0]; n.ty = t[1]; n.mate = m; n.mt = 360; }
      AM.conv = { a, b, lines: v.l, ph: 'meet', t: 0, i: 0 }; return; }
  }
  function say(c) { const [k, text] = c.lines[c.i], n = k ? c.b : c.a; c.who = n; n.speaking = true; c.t = 0; c.life = 100 + text.length * 8; AM.bubs = AM.bubs.filter(b => b.n !== c.a && b.n !== c.b); AM.bubs.push({ n, text, t: 0, life: c.life }); }
  function endConv() { const c = AM.conv; if (!c) return; for (const n of [c.a, c.b]) { n.speaking = false; n.mate = null; if (n.st === 'talk' || n.st === 'meet') { n.st = 'idle'; n.t = 60 + Math.random() * 120; } } AM.conv = null; }
  /* ---------- 點擊對話 ---------- */
  function talkLines(n) {
    if (G.NPCOVR) { try { const ov = G.NPCOVR(n, AM.sid); if (ov) return ov; } catch (x) {} }   /* r3.302.0：依劇情階段換的個人台詞（兩岸城復興） */
    const t = AM.roleLine(n); if (!t) return [{ who: n.name, text: '……（點點頭）' }];   // 輪流出，不連續重複（r3.793.0：改用 AM.roleLine）
    return t.split('｜').map(s => s[0] === '>' ? { who: 'soma', text: s.slice(1) } : { who: n.name, text: s });
  }
  /* r3.166.0：店家對話統一——先聊一句（台詞或招呼），選項＝店的功能／其他（委託）／再聊聊／離開；再聊聊後回到同一組選項 */
  const ACT = { med: '買藥', tea: '點些吃的', smith: '請他打理裝備', goods: '買點雜貨', curio: '看看珍品', warp: '出陣・合戰', yg: '交換妖玉', peddler: '看看貨', nsuna: '看看夜攤的貨', nfish: '買烤魚', nyokai: '拿素材來換' };
  function shopChat(n) { const ty = n.shop && G.SHOP ? G.SHOP.type(n.shop) : '', hi = D.SHOPHI[ty], L = talkLines(n);
    if (hi && (/^n(suna|fish|yokai)$/.test(ty) || L.length === 1 && /點點頭/.test(L[0].text) || Math.random() < 0.35)) return [{ who: n.name, text: hi[Math.floor(Math.random() * hi.length)] }]; return L; }
  G.SHOPTALK = function (n, o) { o = o || {}; const later = f => [{ do: () => G.STORY.later(2, f) }], ty = n.shop && G.SHOP ? G.SHOP.type(n.shop) : '', chat = o.chat || (() => shopChat(n));
    const acts = o.acts || (ty ? [{ label: ACT[ty] || '看看商品', run: () => ty === 'warp' && G.WARP ? G.WARP.open(n) : G.SHOP.open(n.shop, n) }].concat(ty === 'tea' && !NT.on() && NT.ok() ? [{ label: '坐到天黑', run: () => NT.go(1) }] : []) : []);
    const menu = () => ({ choice: acts.map(a => ({ label: a.label, then: later(a.run) })).concat(o.extra || [], [{ label: '再聊聊', then: later(() => G.DLG.start(chat().concat([menu()]), o.done)) }, { label: '離開', then: [] }]) });
    G.DLG.start((o.open || chat()).concat([menu()]), o.done); };
  G.SHOPTALK.ACT = ACT;
  AM.talk = n => interact(n);
  function interact(n) {
    if (n.onTalk) return n.onTalk(n);
    if (n.an) { const s = D.ANIMAL[n.u] || ['……']; AM.bubs = AM.bubs.filter(b => b.n !== n); bubble(n, s[Math.floor(Math.random() * s.length)], 90);
      const ex = extras(n); if (ex.length && !FLY[n.u]) { n.st = 'act'; play(n, ex[Math.floor(Math.random() * ex.length)]); } return; }
    if (AM.conv && (AM.conv.a === n || AM.conv.b === n)) endConv();
    n.chat = true; n.st = 'idle'; AM.bubs = AM.bubs.filter(b => b.n !== n);
    const done = () => { n.chat = false; n.st = 'idle'; n.t = 120; };
    if (n.shop && G.SHOP) { G.SHOPTALK(n, { done }); return; }   // r3.166.0：先閒聊，店的功能放在對話選項裡
    G.DLG.start(talkLines(n), done);
  }
  /* 主角附近可互動的路人：接在劇情互動點之後（劇情優先） */
  const st0 = G.STORY.step.bind(G.STORY);
  G.STORY.step = function () { st0(); if (G.UI.near || !AM.list.length) return; let best = 44 * G.SC.depth(G.H.y), pick = null;   /* r3.277.1：對話範圍縮小、跟著景深（城裡人變小，範圍也變小） */
    for (const n of AM.list) { if (n.alpha < 0.5 || n.shade || n.noAct) continue; const d = Math.hypot(G.H.x - n.x, (G.H.y - n.y) * 1.6); if (d < best) { best = d; pick = n; } }
    if (pick) G.UI.near = { label: pick.shop && G.SHOP ? pick.name + '（' + D.SHOPN[G.SHOP.type(pick.shop)] + '）' : pick.name, kind: pick.an ? 'look' : 'talk', run: () => interact(pick), amb: pick }; };
  const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0(); doorStep(); if (!G.MENU.open) AM.step(); };
  const en0 = G.STORY.onEnter.bind(G.STORY);
  G.STORY.onEnter = function (id) { en0(id); AM.enter(id); };
  /* ---------- 繪製 ---------- */
  const drawNpc0 = G.drawNpc;
  G.drawNpc = function (n) { if (!n.amb) return drawNpc0(n);
    if (n.u && A.U[n.u] !== n.un) { const u2 = A.U[n.u]; if (u2 && u2.ready) n.un = u2; else { if (!n._rl) { n._rl = 1; A.load(n.u).then(u => { n._rl = 0; if (u) n.un = u; }, () => { n._rl = 0; }); } return; } }   /* r3.263.0：57_mem 換圖後會釋放沒畫到的路人圖（只剩名牌、人不見）：發現被釋放就重新載入 */
    if (n.alpha < 1 && !AM.list.includes(n)) n.alpha = Math.min(1, n.alpha + 0.04);   /* r3.414.0：不在路人名單裡的（任務／跟隨的人物跨圖留下）淡入不會停在半透明 */
    const s = SC.depth(n.y), sc = (G.partyScale && G.partyScale(n.u, s)) || G.HERO_H * n.r * s / n.un.refH, fr = frame(n),   /* r3.266.1：夥伴圖集當路人用（任務站位）時，大小跟出戰一樣 */ lift = n.fly ? n.fly * s + Math.sin((G.t + n.hx) * 0.05) * 6 : 0;
    if (n.shade) { const a = n.shade * (0.62 + 0.1 * Math.sin((G.t + n.hx) * 0.07)); A.drawTint(n.un, fr, n.x, n.y, sc, n.face < 0, a, '#170c22'); return; }   /* r3.793.0：劇情黑影＝真人剪影（不畫影子、名牌） */
    const sw = Math.max(5, (n.an ? 0.36 : 0.24) * n.un.refH * sc * (n.fly ? 0.3 : 1)); if (G.shE) G.shE(ctx, n.x, n.y, sw, sw * 0.32, null, 0.28); else { ctx.fillStyle = 'rgba(30,20,10,.28)'; ctx.beginPath(); ctx.ellipse(n.x, n.y, sw, sw * 0.32, 0, 0, 6.283); ctx.fill(); }
    if (!n.un.act[n.act] && !n.an) { const b = 1 + Math.sin((G.t + n.hx) * 0.06) * 0.028, sw = Math.sin((G.t + n.hx) * 0.031) * 0.025; ctx.save(); ctx.translate(n.x, n.y - lift); ctx.rotate(sw * 0.4); ctx.scale(1 + (b - 1) * 0.4, b);   /* r3.151.0：呼吸加大＋輕微左右晃（原本 1.2% 看起來像定格） */ A.draw(n.un, fr, 0, 0, sc, n.face < 0, n.alpha); ctx.restore(); }   // r3.41.0：沒有待機圖的 NPC 輕微呼吸
    else { const c9 = n.un.act[n.act], W = n.un.act['whip_' + n.act], wi = W && c9 ? c9.f.indexOf(fr) : -1, wf = wi >= 0 && W.f[wi], d9 = f => A.draw(n.un, f, n.x, n.y - lift, sc, n.face < 0, n.alpha); if (wf && !W.front[wi]) d9(wf); d9(fr); if (wf && W.front[wi]) d9(wf); }   /* 亞瑟的鞭子是另一層圖 */
    const qOn = n.shop && G.QST && G.QST.marks && G.QST.marks.some(m => m.q && m.x > -999 && Math.abs(m.x - n.x) < 24 && Math.abs(m.y - n.y) < 24);   /* r3.153.1：店家身上有任務標記時，只留任務名牌（不疊兩個） */
    if ((n.shop && !qOn) || (G.UI.near && G.UI.near.amb === n && !qOn)) { const top = n.y - lift - n.un.refH * sc - 6;   // 名牌（固定螢幕大小）
      SC.over(n, top, () => { const ic = n.shop && G.drawIcon ? Math.round(16 * G.FS()) : 0, T = G.SUMI.tag(0, -11 * G.FS(), n.shop && G.SHOP ? D.SHOPN[G.SHOP.type(n.shop)] : n.name, { z: 11, ico: ic ? ic + 4 : 0, col: n.shop ? '#FFD678' : '#F2E6CC' });
      if (ic) G.drawIcon('ui_icon_map_shop', T.tx - ic - 4, T.y + (T.h - ic) / 2, ic); }); }
  };
  /* 泡泡：接在 NPCLIFE.draw（世界座標、SC.end 之前）；不可再呼叫 SC.begin（會重畫背景蓋掉所有角色） */
  const ld0 = G.NPCLIFE.draw; AM.drawBubs = Z => { for (const b of AM.bubs) drawBub(b, Z); }; G.NPCLIFE.draw = function (Z) { ld0(Z); if (!(G.MAPFX && G.MAPFX.nt && G.MAPFX.nt === SC.id)) AM.drawBubs(Z); };   /* 劇情夜晚：泡泡改在夜色之後畫（217），字才看得清楚 */
  function drawBub(b, Z) { const n = b.n, s = SC.depth(n.y), sc = G.HERO_H * n.r * s / n.un.refH, top = n.y - (n.fly ? n.fly * s : 0) - n.un.refH * sc - (n.shop ? 22 : 8);
    const a = Math.min(1, b.t / 8, (b.life - b.t) / 10);
    SC.over(n, top, () => { const mk = G.t - (n._mk || -99) < 30 && G.t >= n._mk, p = SC.toScreen(n.x, top, n.y); G.SUMI.bub(0, mk ? -26 * G.FS() : 0, b.text, { a, top: 4 + G.SAFE.t - p.y, alt: mk ? 4 : undefined }); }); }   /* 頭上有名牌：泡泡放在名牌上面 */
  /* r3.265.0：記下每個 NPC 這一幀實際畫出的頭頂（n._top），名牌／任務記號依它往上放——弁慶、須佐之男等大型角色的名牌原本固定一個人高，會掉到腰下、腳邊 */
  let curN = null; const dwT = G.drawNpc; G.drawNpc = function (n) { const p = curN; curN = n; if (n) n._top = undefined; try { return dwT.apply(this, arguments); } finally { curN = p; } };
  const adT = G.ANIM.draw; G.ANIM.draw = function (u, fr, x, y, sc) { if (curN && fr && sc) { const t = y - fr[5] * sc; if (curN._top === undefined || t < curN._top) curN._top = t; } return adT.apply(this, arguments); };
  G.markTop = (x, y, def, nm) => { let o = null, bd = 1e9; for (const n of G.NPC) if (n && n._top !== undefined && Math.abs(n.x - x) < 46 && Math.abs(n.y - y) < 46) { let d = Math.hypot(n.x - x, n.y - y); if (nm && n.name && (n.name === nm || String(nm).endsWith(n.name) || String(n.name).endsWith(nm))) d -= 1000; if (d < bd) { bd = d; o = n; } }   /* r3.293.1：只看這個點自己的人（同名優先，其次最近）；原本取附近最高的人頭，人走動時名牌會在不同人頭上跳 */
    if (o) o._mk = G.t; return o ? (o._otop ? o._top - 8 : Math.min(def, o._top - 16)) : def; };   /* r3.732.0：頭上記號離頭頂再高一點 */   /* r3.409.0：調查物件的名牌固定在物件頂端上方 */
})();
