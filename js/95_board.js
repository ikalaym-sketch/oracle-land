/* ==========================================================================
 * 神諭之地 重製版 — 95_board.js
 * Version : r3.844.0  (2026-12-25)　任務改版第一批（第 1、2、8、9 章、東村）與第二批（地圖上的妖怪、變異的人和劍豪、整條路堵住、千代丸和鈴）
 * 舊版    : r3.842.0  (2026-12-25)　調查物件換成對的圖和大小；劍豪聽到傳聞後一定遇得到、會來道場；汐音的歌自己唱完；公告板委託名稱和地點一致；河岸町交任務的人站對位置；白羽交給颯；守護之龍列進任務頁
 * 舊版    : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
 * 舊版    : r3.827.0  (2026-12-22)　劇情模式水墨介面：對話框、選單、店舖、圖鑑、合戰面板；城內縮放移動修正；百鬼夜行兩隻快妖會停下喘氣
 * 舊版    : r3.732.0  (2026-12-13)　道場用兩岸城同款看板圖
 * 變更    : r3.55.0 新增。委託公告板（藥路聚落 W_R01_01、兩岸城 hub_city）：隨機委託，補第一章起的練功與收入。
 *           ・板上同時 3 張；30 分鐘或章節進度改變時換新；最多同時接 3 張。
 *           ・種類：討伐（某圖打倒 N 隻妖怪）、採集（某圖發光採集點 N 處）、精英（某圖出現的精英 1 隻）、送信（交給某位居民）。
 *           ・地圖只從已到訪、可戰鬥的章節地圖挑（第一章：杉影溪橋古道、水車河畔），等級＝地圖等級。
 *           ・完成即結算（不用回板子）：經驗＝同級擊殺 ×10～16、錢、素材；精英／採集有機率給精品以上裝備。
 *           ・進行中的委託：目標地圖會有標記（採集點、精英、收信人），HUD 目標列顯示進度。
 * 存檔    : save.board { gen, P, offer[], act[] }。
 * 依賴    : 52_hub（marks、cur）、53_quest（Q.guide 外掛）、07_rpg（gainExp／roll／addItem／onKill）、03_actors（spawnOni）、20_npc（AMB）、22_event（seen）。
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC, H = G.H, HUB = G.HUB, Q = G.QST, R = G.RPG; if (!HUB || !Q) return;
  const say = (who, text) => ({ who, text }), act = fn => ({ do: fn });
  const BD = () => { const s = G.SAVE.data; return s.board || (s.board = { gen: 0, P: 0, offer: [], act: [] }); };
  const POS = { W_R01_01: [560, 630], hub_city: [600, 470] };   // r3.56.0：聚落公告板移到勘婆攤位旁的路邊   // 聚落：勘婆與阿松之間的路邊；兩岸城：城中央左側店前
  const nm = id => (G.D.scenes[id] || {}).name || id, rnd = a => a[Math.floor(Math.random() * a.length)], ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const TOWNSFOLK = { hub_city: ['花澄', '文也', '阿絹', '柚吉', '鈴緒', '小百合', '晴久', '阿德婆婆'], W_R01_01: ['阿松', '勘婆', '鐵心'] };
  const MAX = 3, LIFE = 30 * 60000;
  /* ---------- 可用地圖 ---------- */
  function pool() { const P = Math.min(12, HUB.cur()), seen = G.SAVE.data.seen || {}, out = [];
    for (const id of ['W_R01_03', 'W_R01_04']) if (seen[id] || P > 1) out.push(id);
    for (let c = 2; c <= Math.min(12, P); c++) for (const id of (G.WORLD.chapters[c] || [])) { const d = G.D.scenes[id]; if (d && !d.boss && !d.safe && !d.dungeon && (seen[id])) out.push(id); }
    return out.filter(id => G.D.scenes[id]); }
  const lvOf = id => Math.max(1, (G.D.scenes[id] || {}).lv || 1);
  /* ---------- 產生委託 ---------- */
  function make() { const L = pool(); if (!L.length) return null; const map = rnd(L), lv = lvOf(map), t = rnd(HUB.cur() >= 2 ? ['kill', 'kill', 'gather', 'elite', 'deliver'] : ['kill', 'kill', 'gather', 'elite']);   /* r3.231.0：第一章的村子沒有店，不出採買委託 */
    const o = { id: 'b' + Date.now().toString(36) + ri(100, 999), t, map, lv, k: 0 };
    if (t === 'kill') { o.n = ri(6, 10); o.title = '討伐：' + nm(map); o.desc = '在「' + nm(map) + '」打倒妖怪 ' + o.n + ' 隻'; o.who = rnd(['巡檢孫六', '村長', '樵夫', '藥商']); }
    if (t === 'gather') { o.n = ri(3, 5); o.kind = rnd([['草藥', '藥舖要的山草藥'], ['妖氣結晶', '鍛冶要的妖氣結晶'], ['遺失的貨物', '商隊掉落的貨物']]); o.title = '採集：' + o.kind[0]; o.desc = '在「' + nm(map) + '」找到' + o.kind[1] + ' ' + o.n + ' 處'; }
    if (t === 'elite') { o.n = 1; o.title = '精英討伐：' + nm(map); o.desc = '「' + nm(map) + '」出現了凶暴的精英妖怪'; }
    if (t === 'deliver') { const town = HUB.cur() >= 2 ? 'hub_city' : 'W_R01_01', L2 = TOWNSFOLK[town].length ? TOWNSFOLK[town] : null; o.map = town; o.lv = Math.max(1, G.RPG.d().lv);
      o.to = null; o.buy = 2; o.n = 1; o.cost = 10 + o.lv * 2; o.item = rnd(['藥包', '針線', '茶碗', '一束草藥', '護符', '鹽', '燈油']); o.title = '採買：' + o.item; o.desc = '到' + nm(town) + '的藥舖、雜貨店或茶屋，用 ' + o.cost + ' 文買「' + o.item + '」'; }   /* r3.220.0：送東西改成「買了帶回告示牌」（原本交給居民，常和居民自己的對話搶位置而交不了） */
    return o; }
  function refresh(force) { const b = BD(), P = HUB.cur(); if (!force && b.offer.length && Date.now() - b.gen < LIFE && b.P === P) return; b.gen = Date.now(); b.P = P; b.offer = [];
    for (let i = 0; i < 8 && b.offer.length < 3; i++) { const o = make(); if (o && !b.offer.some(x => x.map === o.map && x.t === o.t)) b.offer.push(o); } named(b); try { if (G.FUMU && !b.act.some(x => x.fk)) { const L = pool(); const m = L.length ? rnd(L) : null, fo = m && G.FUMU.bountyOffer(m, lvOf(m)); if (fo) b.offer.unshift(fo); } } catch (x) { console.warn(x); } G.SAVE.markDirty(); }   /* r3.257.0：懸賞封務眾 */
  /* r3.133.0：指名委託——原本各章的「探索區討伐」支線（104_side s2_a）改貼在公告板上，完成前一直都在（最多 2 張） */
  const s2aDesc = d => '在「' + ((d && d.name) || '').replace(/^(探索|祕境)・/, '') + '」打倒妖怪 8 隻';
  function named(b) { const S = G.SIDE2 && G.SIDE2.SIDE, F = G.SAVE.data.flags, P = Math.min(12, HUB.cur()); if (!S) return; let n = 0;
    for (const x of b.act.concat(b.offer)) { const r = x.s2a && S.find(q => q[0] === x.s2a); if (!r) continue; const t = '指名：' + G.SIDE2.title(x.s2a); if (x.title === t) continue;   /* r3.842.0：已經貼出、已經接下的也換成新的名稱和地點 */
      x.title = t; x.map = G.SIDE2.exOf(x.s2a); const d = G.D.scenes[x.map]; x.desc = s2aDesc(d); x.ask = r[4]; x.reply = r[5]; x.lv = Math.max(1, (d && d.lv) || 1); }
    const seen = G.SAVE.data.seen || {}, reached = c => c <= 1 || (G.WORLD.chapters[c] || []).some(id => seen[id]); const own = c => { const q = Q && Q.by && Q.by['c' + c + '_s2_a']; return !!(q && q.self); }; b.offer = b.offer.filter(x => !x.s2a || (reached(x.s2a) && !own(x.s2a)));   /* r3.843.0：已經改成專屬任務的不貼公告板 */   // r3.167.0：走進過該章地圖才貼（原本打完上一章頭目就提早出現）
    for (const [c, ua, na, ta, la, ra] of S) { if (c > P || n >= 2 || !reached(c) || own(c)) continue; const ex = G.SIDE2.exOf(c), d = G.D.scenes[ex], key = 's2a' + c, tt = '指名：' + G.SIDE2.title(c), ds = s2aDesc(d);
      if (!d || F['s2a_' + c] || (Q.state && Q.state('c' + c + '_s2_a')) || b.act.some(x => x.s2a === c)) continue; n++; if (b.offer.some(x => x.s2a === c)) continue;
      b.offer.unshift({ id: key, t: 'kill', map: ex, lv: Math.max(1, d.lv || 1), k: 0, n: 8, s2a: c, who: na, reply: ra, ask: la, title: tt, desc: ds }); } }
  /* ---------- 結算 ---------- */
  function est(o) { const lv = Math.max(o.lv, Math.min(G.RPG.d().lv, o.lv + 6)), k = o.t === 'elite' ? 16 : o.t === 'gather' ? 12 : o.t === 'deliver' ? 8 : 10 + o.n * 0.4;
    return { exp: Math.round((10 + lv * 6) * k), gold: Math.round((20 + lv * 8) * (k / 3)), gear: o.t === 'elite' ? '必得精品裝備' : o.t === 'gather' ? '可能有裝備' : '' }; }
  function reward(o) { const lv = Math.max(o.lv, Math.min(G.RPG.d().lv, o.lv + 6)), k = o.t === 'elite' ? 16 : o.t === 'gather' ? 12 : o.t === 'deliver' ? 8 : 10 + o.n * 0.4, d = G.RPG.d();
    const exp = Math.round((10 + lv * 6) * k), gold = Math.round((20 + lv * 8) * (k / 3)); R.gainExp(exp); d.gold += gold; const mk = Object.keys(R.MATS), m = rnd(mk); d.mats[m] = (d.mats[m] || 0) + 2 + Math.floor(lv / 10);
    let tx = '經驗 +' + exp + '　錢 +' + gold + '　' + R.MATS[m].n;
    if (o.t === 'elite' || (o.t === 'gather' && Math.random() < 0.5) || Math.random() < 0.2) { let it = null; for (let i = 0; i < 120; i++) { it = R.roll(lv, (G.D.scenes[o.map] || {}).region || 'wind'); if (it.q >= 2) break; } if (it.q < 2) it.q = 2; if (o.t === 'elite' && it.q < 3) it.q = 3; if (R.addItem(it)) tx += '　' + R.QUAL[it.q].n + '・' + R.name(it); }
    G.SAVE.markDirty(); return tx; }
  function done(o) { unB(o); const b = BD(); b.act = b.act.filter(x => x.id !== o.id); HUB.marks = HUB.marks.filter(m => !m.bq || m.bq !== o.id); G.UI.banner('委託完成　' + o.title, reward(o)); if (o.fk && G.FUMU) { G.FUMU.bountyDone(o.fk); G.STORY.later(30, () => { if (!G.DLG.active()) G.DLG.start([G.FUMU.loseLine(o.fk), { who: '', text: '（奉行所的人送來了懸賞金。）' }]); }); }
    if (o.s2a) { G.SAVE.data.flags['s2a_' + o.s2a] = 1; G.SAVE.markDirty(); G.STORY.later(90, () => { if (!G.DLG.active()) G.DLG.start([say(o.who, o.reply), say('', '（' + o.who + '託人送來了謝禮。）')]); }); } }
  function prog(o) { o.k++; G.SAVE.markDirty(); if (o.k >= o.n) done(o); else G.UI.toast(o.title + '　' + o.k + '／' + o.n); }
  /* 擊殺計數 */
  const k0 = R.onKill.bind(R); R.onKill = function (e) { k0(e); if (!e || e.qid || e.train) return; for (const o of BD().act.slice()) {
      if (o.t === 'kill' && SC.id === o.map) prog(o); else if (o.t === 'elite' && e.bq === o.id) prog(o); } };
  /* ---------- 目標地圖：標記、精英 ---------- */
  function setup() { const id = SC.id; if (!HUB.marks) return; for (const o of BD().act) { if (o.map !== id) continue;
      if (o.t === 'gather') { const got = o.got || 0; for (let i = 0; i < o.n; i++) { if (got & (1 << i)) continue; const key = 'bq:' + o.id + ':' + i; if (HUB.marks.some(m => m.id === key)) continue;
          const c = (SC.def.nodes && SC.def.nodes.center) || [SC.def.w / 2, SC.def.h * 0.6], a = (i + 0.5) / o.n, p = (SC.snap && SC.snap(c[0] + (a - 0.5) * SC.def.w * 0.8, c[1] + Math.sin(i * 2.3) * 60, 'open', 220)) || c;
          HUB.marks.push({ id: key, bq: o.id, glow: 1, x: p[0], y: p[1], label: o.kind[0], kind: 'look', main: false, run: () => { o.got = (o.got || 0) | (1 << i); HUB.marks = HUB.marks.filter(m => m.id !== key); prog(o); } }); } }
      if (o.t === 'elite' && o.fk && !o._sp && !(G.SPAWNHOLD && G.SPAWNHOLD(id)) && !G.E.some(e => e.bq === o.id && e.st !== 'dead')) {   /* r3.374.0：主線／首戰頭目的那一趟不生 */ o._sp = id; const k = o.fk, es = ['doma_soldier', 'doma_spear_soldier', 'doma_archer'].filter(t => G.ENEMY_IDX && G.ENEMY_IDX[t]);   /* r3.257.0：懸賞＝家臣本人＋3 名手下 */
        Q.load([k].concat(es)).then(() => { if (SC.id !== id) return; const c = (SC.def.nodes && SC.def.nodes.center) || [H.x + 300, H.y], p = (SC.snap && SC.snap(c[0] + (H.x < c[0] ? 260 : -260), c[1], 'open', 300)) || c;
          const e = G.spawnOni(p[0], p[1], 30, o.lv + 3, k); if (!e) { o._sp = 0; return; } e.bq = o.id; e.elite = G.FUMU.name(k); e.hp = e.hpMax = Math.round(e.hpMax * 6); e.atk = Math.round(e.atk * 1.5); e.ratio *= 1.15; G.FUMU.tag(e, k, 0);
          for (let i = 0; i < 3 && es.length; i++) G.spawnOni(p[0] + (i - 1) * 50, p[1] + 40, 50 + i * 15, o.lv + 1, rnd(es)); }); continue; }
      if (o.t === 'elite' && !o._sp && !(G.SPAWNHOLD && G.SPAWNHOLD(id)) && !G.E.some(e => e.bq === o.id && e.st !== 'dead')) { o._sp = id; const foes = (SC.def.foes || []).filter(Boolean); if (!foes.length) continue; const t = rnd(foes);
        Q.load([t]).then(() => { if (SC.id !== id) return; const c = (SC.def.nodes && SC.def.nodes.center) || [H.x + 300, H.y], p = (SC.snap && SC.snap(c[0] + (H.x < c[0] ? 260 : -260), c[1], 'open', 300)) || c;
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
  const SQ = []; G.SIGN = function (x, y, hk, bang) { const n = SIGNI[SC.id], im = n && n.complete && n.naturalWidth ? n : SIGN; if (!im.complete || !im.naturalWidth) return false; if (SQ.length < 4) SQ.push({ x, y, hk, bang }); return true; };
  const oa0 = G.OCC.add; G.OCC.add = function (L) { oa0.call(this, L); for (const q of SQ) L.push({ y: q.y, oc: { sgn: q } }); SQ.length = 0; };
  const od0 = G.OCC.draw; G.OCC.draw = function (o) { if (o && o.sgn) { const q = o.sgn; signDraw(q.x, q.y, q.hk); if (q.bang) { const a = 0.6 + 0.4 * Math.sin(G.t * 0.12); G.txt('！', q.x, q.y - G.HERO_H * q.bang * SC.depth(q.y), 18, `rgba(255,214,110,${a})`, 'center', G.FONT_S, 900); } return; } return od0.call(this, o); };
  function signDraw(x, y, hk) { const n = SIGNI[SC.id], im = n && n.complete && n.naturalWidth ? n : SIGN; if (!im.complete || !im.naturalWidth) return; const c = G.ctx, h = G.HERO_H * (hk || 1.6) * SC.depth(y), w = h * im.naturalWidth / im.naturalHeight;
    c.save(); c.translate(x + w * 0.1, y); c.scale(1, 0.22); const g = c.createRadialGradient(0, 0, 0, 0, 0, w * 0.6); g.addColorStop(0, 'rgba(25,16,8,.5)'); g.addColorStop(0.6, 'rgba(25,16,8,.25)'); g.addColorStop(1, 'rgba(25,16,8,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, w * 0.6, 0, 6.283); c.fill(); c.restore();
    c.drawImage(im, x - w / 2, y - (im === SIGN ? h * 0.985 : h), w, h); }
  function spot() { const o = POS[SC.id]; if (!o) return null; return (SC.snap && SC.snap(o[0], o[1], 'open', 160)) || o; }
  /* r3.167.0：公告板改成全畫面木板＋和紙委託籤（行旅繪圖同款），取代原本一長串對話選項 */
  const M = G.MENU, SEAL = { kill: '討伐', gather: '採集', elite: '精英', deliver: '採買' }, GOAL = o => o.t === 'kill' ? '打倒妖怪 ' + o.n + ' 隻' : o.t === 'gather' ? '找到 ' + o.n + ' 處' + o.kind[0] : o.t === 'elite' ? '打倒精英 1 隻' : o.buy === 2 ? '跟店家買到就完成' : o.buy ? '買來交到告示牌' : '交給' + (o.to || '居民');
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
      if (BD().offer.length) { const a = 0.6 + 0.4 * Math.sin(G.t * 0.12); G.txt('！', m.x, m.y - 80 * SC.depth(m.y), 18, `rgba(255,214,110,${a})`, 'center', G.FONT_S, 900); } }
    if (HUB.marks) for (const k of HUB.marks) if (k.glow) { const a = 0.45 + 0.3 * Math.sin(G.t * 0.1 + k.x), s = SC.depth(k.y), rx = 26 * s; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(k.x, k.y); ctx.scale(1, 0.3);   // r3.104.2：柔邊光暈，拿掉硬邊圓點
      const gg = ctx.createRadialGradient(0, 0, 0, 0, 0, rx); gg.addColorStop(0, `rgba(150,255,170,${a * 0.4})`); gg.addColorStop(1, 'rgba(150,255,170,0)'); ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(0, 0, rx, 0, 6.283); ctx.fill(); ctx.restore(); }
    return dm0.apply(this, arguments); };
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en0(id); for (const o of BD().act) o._sp = 0; G.STORY.later(45, () => { if (SC.id !== id) return; place(); setup(); }); };
  let tk = 0; const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0(); if (++tk % 60) return; if (POS[SC.id] && SC.id !== 'hub_city' && HUB.marks && !HUB.marks.some(m => m.id === 'board')) place(); setup();   // 52_hub 重建標記時會清掉：每秒補回
    for (const m of HUB.marks || []) if (m.bq && m.n && m.n.x > -999) { m.x = m.n.x; m.y = m.n.y; } };
  /* 指引：玩家在右上「任務」點了這張委託（track＝bd:編號）才指過去（r3.834.0；原本沒有主線時會自動指） */
  const trkB = () => { const t = G.RPG.d().track; return t && /^bd:/.test(t) ? BD().act.find(o => 'bd:' + o.id === t) || null : null; }, unB = o => { const d = G.RPG.d(); if (d.track === 'bd:' + o.id) d.track = ''; };
  const gd0 = Q.guide.bind(Q); Q.guide = function () { const o = G._mainOnly ? null : trkB(); if (!o) return gd0();
    const t = '【委託】' + o.desc + '　' + o.k + '／' + o.n; if (o.map !== SC.id) return { text: t };
    const m = HUB.marks.find(k => k.bq === o.id), e = G.E.find(x => x.bq === o.id && x.st !== 'dead'); return m ? { text: t, x: m.x, y: m.y, label: m.label } : e ? { text: t, x: e.x, y: e.y, label: '精英' } : { text: t }; };
  /* r3.231.0：採買委託——跟店家說話時多一個選項，買到就完成；舊存檔裡的採買委託轉成新流程，第一章村子（沒有店）的改成討伐 */
  const BUYTY = ['med', 'goods', 'tea', 'peddler'];
  function fixOld() { const b = BD(); let ch = 0; for (let i = 0; i < b.act.length; i++) { const o = b.act[i]; if (o.t !== 'deliver' || o.buy === 2) continue;
      if (o.got) { b.act.splice(i--, 1); ch = 1; G.STORY.later(30, () => { G.UI.banner('委託完成　' + o.title, reward(o)); }); continue; }   // 已經買到的：直接結算
      if (o.map === 'hub_city' || HUB.cur() >= 2) { o.map = 'hub_city'; o.buy = 2; o.n = 1; o.k = 0; o.desc = '到' + nm('hub_city') + '的藥舖、雜貨店或茶屋，用 ' + o.cost + ' 文買「' + o.item + '」'; ch = 1; continue; }
      let r = null; for (let j = 0; j < 12 && !r; j++) { const q = make(); if (q && q.t === 'kill') r = q; } if (r) { r.id = o.id; b.act[i] = r; ch = 1; } }
    if (HUB.marks) HUB.marks = HUB.marks.filter(m => !(m.bq && b.act.some(o => o.id === m.bq && o.t === 'deliver'))); if (ch) G.SAVE.markDirty(); }
  (function hk() { if (!G.SHOPTALK) return setTimeout(hk, 100); const s0 = G.SHOPTALK, ACT = s0.ACT; G.SHOPTALK = function (n, o) { o = o || {}; try { fixOld(); const ty = n && n.shop && G.SHOP ? G.SHOP.type(n.shop) : '';
        if (BUYTY.includes(ty)) { const L = BD().act.filter(q => q.t === 'deliver' && q.buy === 2); if (L.length) o = Object.assign({}, o, { extra: (o.extra || []).concat(L.map(q => ({ label: '買委託的「' + q.item + '」　' + q.cost + ' 文', then: [{ do: () => G.STORY.later(2, () => { const d = G.RPG.d(); if ((d.gold || 0) < q.cost) { G.UI.toast('錢不夠，需要 ' + q.cost + ' 文'); return; } d.gold -= q.cost; G.DLG.start([{ who: n.name || '店家', text: '「' + q.item + '」是吧？來，拿好。' }], () => { prog(q); }); }) }] }))) }); } } catch (x) { console.warn('board buy', x); }
      return s0.call(this, n, o); }; G.SHOPTALK.ACT = ACT; })();
  const se0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { se0(id); try { fixOld(); } catch (x) { } };
  G.BOARD = { BD, refresh, make, openBoard, setup, take, drop, act: () => BD().act, tracked: () => trkB() };   // r3.168.0：act 給右上任務面板
})();
