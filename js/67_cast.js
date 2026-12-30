/* ==========================================================================
 * 神諭之地 重製版 — 67_cast.js
 * Version : r3.867.0  (2026-12-30)　人物站位、名牌與對話修正；21 位居民換新圖（頭身比例修正，阿紺、平八的娘、阿鈴、阿春、權太、小太郎、小六改用自己的圖，小六加半身像）；神木大小；外傳隊友台詞；測試頁新增立體模型感開關（預設關）
 * 舊版    : r3.858.0  (2026-12-28)　第 11 章照新順序（分藥、送亡魂、小雪失蹤、後山遺物、下黃泉）；漲潮重做、避潮台用得到；奪回兩岸城改 8 波；潮汐祭重做；同一張圖一次只打一件；說話與打鬥的人原地交接、同一人不再站兩個；普攻漏傷害補回；轉生後外傳不再直接開
 * 舊版    : r3.855.0  (2026-12-27)　兩件任務在同一張圖不再互相擋（點哪件先演哪件，另一件演完接回來）；現場戲的人不再借用別處的同一人（工人任務找不到平八、不跟著走）；同一人身上有多件任務先讓玩家選；一起跟著走的人排成一列、跟得上
 * 舊版    : r3.853.0  (2026-12-26)　攻寨重新設計：白天／晚上、五波增援、士兵會被打與退回本陣、本陣旗、撞門車會壞；任務人物遇妖怪躲避與退後；任務點不再多補人；天下爭霸卡片文字小修
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.844.0  (2026-12-25)　任務改版第一批（第 1、2、8、9 章、東村）與第二批（地圖上的妖怪、變異的人和劍豪、整條路堵住、千代丸和鈴）
 * 變更    : r3.30.0 新增。一人一實體＋委託選單。
 *           ・別名：名字一邊是另一邊的結尾／開頭（兩字以上），或「・」後半相同 → 視為同一人（五平＝東村・五平、景綱＝綾小路景綱、茨木＝茨木童子）。
 *           ・任務／劇情要加一個人到地圖時（G.AMB.add），同圖已有同名的人 → 直接借用他（不另生）；同時加兩次也只生一個。
 *             借用的路人不會被任務收掉；任務結束後恢復平常走動。
 *           ・地圖上若仍出現兩個同名的人（路人比任務晚生成）→ 每 20 幀檢查一次，合併成一個，任務標記改指向留下的那位。
 *           ・同一人身上有兩件以上委託，或他本身是店家 → 點他先出選單：各件委託（主線／支線）、商店、閒聊、離開。只有一件委託就直接進委託對話。
 * 依賴    : 20_npc（G.AMB、G.NPCD）、53_quest（Q.marks）、59_stage（ST.on）、21_shop（G.SHOP）。
 * ========================================================================== */
'use strict';
(function () {
  const AM = G.AMB, Q = G.QST, SC = G.SC, D = G.NPCD; if (!AM || !Q) return;
  const core = n => String(n || '').split('・').pop();
  function same(a, b) { if (!a || !b) return false; if (a === b) return true; const x = core(a), y = core(b); if (x === y) return true;
    const [s, l] = x.length <= y.length ? [x, y] : [y, x]; return s.length >= 2 && (l.endsWith(s) || l.startsWith(s)); }
  const human = n => n && !n.an && n.x > -999;
  /* r3.307.4：同一個人＝人物編號相同；沒有編號的才比名字 */
  const pidOf = o => o && (o.pid || (G.ID && G.ID.NM[o.name]) || null);
  const samePer = (n, name, pid) => { const a = pidOf(n), b = pid || (G.ID && G.ID.NM[name]) || null; return a && b ? a === b : same(n.name, name); };
  const findHere = (name, pid) => AM.list.find(n => human(n) && samePer(n, name, pid));
  /* ---------- 1. 加人時借用同名者 ---------- */
  const add0 = AM.add.bind(AM), rm0 = AM.remove.bind(AM), pend = {};
  /* 每個人記住有幾方在用（_ref）：放的那一方一份，之後借他來用的各一份。收人＝只還自己那一份，最後一方放手才真的離開。
   * （原本凡是有名字的都當成任務臨時叫來的，任務借用住戶，一結束就把住戶整個刪掉：阿松、權爺、五平……做完任務就不見） */
  const made = n => { if (n) { n.qnew = 1; n._ref = 1; } return n; };
  const story = (name, pid) => G.NPC.find(o => o.npc && !o.stg && o.x > -999 && samePer(o, name, pid));   // r3.141.0：劇情專用人物（小雪、阿松、權爺、小太、鐵心）
  /* 現場戲的人（_qsKeep）一定自己站到戲裡的位置，不借用別處的同一人（平八在城西閒聊，工人那場就找不到他）；別處那位由 onePer 先藏起來，戲收掉再放回 */
  AM.add = function (u, x, y, o) { const name = o && o.name; if (!name || (o && (o.follow || o._qsKeep))) return add0(u, x, y, o).then(made);
    const pid = o.pid || (G.ID && G.ID.NM[name]) || null;
    if (o && o.onTalk && story(name, pid)) return Promise.resolve(null);   /* 同圖已有這位劇情人物 → 不另生（任務記號由 sync 移到他身上） */
    const k = SC.id + '|' + core(name), prev = pend[k] || Promise.resolve();
    const p = prev.then(() => { const ex = findHere(name, pid); if (ex) { attach(ex, o); if (pid && !ex.pid) ex.pid = pid; return ex; } return add0(u, x, y, o).then(made).then(n => { if (n) { if (pid) n.pid = pid; if (o.onTalk) n.onTalk = () => (o.own && !marksOf(n).length ? o.onTalk(n) : talk(n)); } return n; }); });   /* r3.844.0：own＝這個人有自己的話要說（不說路人閒聊） */
    pend[k] = p.catch(() => 0); return p; };
  function attach(n, o) { if (n.qnew) { if (!(n.borrowed > 0)) { n._ot0 = n.onTalk; n._hd0 = n.hold; n._pc0 = n.pace; } n._ref = (n._ref || 1) + 1; } n.hold = true; if (o.pace && !n.pace) { n.pace = 1; n.px = n.x; n.py = n.y; }   /* r3.151.3：借用的路人也在原地附近小走動 */ if (n.st === 'walk' && !o.onArrive) n.st = 'idle'; if (o.onTalk) n.onTalk = () => talk(n); if (o.onArrive) n.onArrive = o.onArrive; n.borrowed = (n.borrowed || 0) + 1; }
  AM.gone = n => rm0(n);   /* 真的離開這張圖（撤離）：住在這裡的人也收掉；下次進圖才會再回來 */
  AM.remove = function (n) { while (n && n._to) n = n._to; if (!n || n.keep) return; if (!n.qnew && n.amb) { n.borrowed = Math.max(0, (n.borrowed || 1) - 1); return; }
    if (n._ref > 1) { n._ref--; n.borrowed = Math.max(0, (n.borrowed || 1) - 1); if (!n.borrowed) { n.onTalk = n._ot0 || null; n.hold = !!n._hd0; n.pace = n._pc0; } return; }
    return rm0(n); };   // 借來的路人不收掉
  /* ---------- 2. 委託選單 ---------- */
  const marksOf = n => { const out = []; for (const m of Q.marks) { if (!m.q || !(m.x > -999) || !m.run) continue; if (m.n === n || ((m.pid && pidOf(n) ? m.pid === pidOf(n) : same(m.label, n.name)) && Math.hypot(m.x - n.x, m.y - n.y) < 140)) if (!out.some(o => o.q === m.q)) out.push(m); } return out; };
  function chat(n) { const t = G.AMB && G.AMB.roleLine ? G.AMB.roleLine(n) : null;   /* r3.793.0：跟路人共用同一套進度與輪播 */
    if (!t) return [{ who: n.name, text: '……（點點頭）' }];
    return t.split('｜').map(s => s[0] === '>' ? { who: 'soma', text: s.slice(1) } : { who: n.name, text: s }); }
  function talk(n) { const ms = marksOf(n), later = f => [{ do: () => G.STORY.later(2, f) }];
    if (n.kzActs && ms.length && G.SHOPTALK) { G.SHOPTALK(n, { acts: n.kzActs, extra: ms.map(m => ({ label: (m.main || m.q.main ? '【主線】' : '【支線】') + m.q.title + (m.qmark === '!' ? '（委託）' : ''), then: later(() => { G.UI.near = null; m.run(); }) })) }); return; }   /* r3.797.0：孫六（軍備）有任務時一起列 */
    if (ms.length === 1 && !n.shop) { G.UI.near = null; ms[0].run(); return; }
    if (!ms.length && !n.shop) { G.DLG.start(chat(n)); return; }
    const C = ms.map(m => ({ label: (m.main || m.q.main ? '【主線】' : '【支線】') + m.q.title + (m.qmark === '!' ? '（委託）' : ''), then: later(() => { G.UI.near = null; m.run(); }) }));
    if (n.shop && G.SHOP && G.SHOPTALK) { G.SHOPTALK(n, { extra: C }); return; }   // r3.166.0：店家先聊天，委託跟店的功能一起放在選項
    if (n.shop && G.SHOP) { const ty = G.SHOP.type(n.shop); C.push({ label: ty === 'warp' ? '出陣・合戰' : '看看商品', then: later(() => ty === 'warp' && G.WARP ? G.WARP.open(n) : G.SHOP.open(n.shop, n)) }); }
    C.push({ label: '閒聊', then: later(() => G.DLG.start(chat(n))) }, { label: '離開', then: [] });
    const g = (D && D.GREET[n.role]) || ['有什麼事？']; G.DLG.start([{ who: n.name, text: g[Math.floor(Math.random() * g.length)] }, { choice: C }]); }
  /* ---------- 3. 每 20 幀：合併同名、歸還借用 ---------- */
  function sync() { if (!SC.id || SC.trans) return;
    for (const m of Q.marks) { if (m.n || m.st || !m.q || !(m.x > -999) || !m.run) continue; const s = story(m.label, m.pid); if (s && Math.hypot(m.x - s.x, m.y - s.y) > 8) { m.x = s.x; m.y = s.y; } }   // r3.141.0：記號移到劇情人物身上
    if (new Set(G.NPC).size !== G.NPC.length) G.NPC = [...new Set(G.NPC)];   // 同一物件放兩次
    const H = G.NPC.filter(o => o.amb && human(o) && !o.noMerge), seen = [];   /* r3.127.2：noMerge＝事件裡的同名群眾（救援士兵）不合併 */
    for (const n of H) { const k = seen.find(o => samePer(o, n.name, pidOf(n))); if (!k) { seen.push(n); continue; }
      const keep = k.qnew && !n.qnew ? n : k, dup = keep === k ? n : k; if (dup.qnew && !keep.qnew) { keep.x = dup.x; keep.y = dup.y; }   // 留下原本的路人，站到任務位置
      for (const m of Q.marks) if (m.n === dup) m.n = keep; if (G.STAGE) for (const o of G.STAGE.on) if (o.a === dup) o.a = keep;
      if (dup.onTalk) { keep.onTalk = () => talk(keep); keep.hold = true; } if (dup.pace && !keep.pace) { keep.pace = 1; keep.px = keep.x; keep.py = keep.y; }   /* r3.151.3：合併後保留原地小走動 */ if (dup.onArrive && !keep.onArrive) keep.onArrive = dup.onArrive;
      for (const m of Q.marks) if (m._an === dup) m._an = keep; if (keep.qnew) keep._ref = (keep._ref || 1) + (dup._ref || 1); keep.borrowed = (keep.borrowed || 0) + (dup._ref || 1); dup._to = keep;   /* 併成一位：兩邊的份數加在一起 */
      rm0(dup); if (keep !== k) seen[seen.indexOf(k)] = keep; }
    // 立繪／劇情演員（不在路人名單裡的）同名重複
    const S = G.NPC.filter(o => o.anim && !o.amb && o.x > -999 && !(G.PARTY && G.PARTY.list.includes(o))), ss = [];
    for (const o of S) { const k = ss.find(x => samePer(x, o.name, pidOf(o))); if (!k) { ss.push(o); continue; } for (const m of Q.marks) if (m.st === o) { m.st = k; m.x = k.x; m.y = k.y; }   /* r3.141.0：記號跟著留下的那位（原本留在原地沒人） */ if (G.STAGE) for (const s of G.STAGE.on) if (s.a === o) s.a = k; G.NPC = G.NPC.filter(x => x !== o); }
    // 任務已不需要的借用路人：恢復走動
    for (const n of H) if (n.fer && n.ferTalk && n.onTalk !== n.ferTalk && !marksOf(n).length) n.onTalk = n.ferTalk;   /* 時雨：任務借用結束後恢復原本選單 */
    for (const n of H) if (!n.qnew && !n.fer && n.onTalk && !marksOf(n).length && !(G.STAGE && G.STAGE.on.some(o => o.a === n))) { n.onTalk = null; n.hold = false; n.borrowed = 0; } }
  /* r3.366.0：同一個人（同人物編號）在地圖上只留一個——不分路人／任務生成／劇情演員。
   *  多出來的先移出畫面（記 _dupX），留下的那位消失後再放回；任務記號（委託 !、對話 ?）一律綁到留下的那位，名牌不再分兩處。 */
  const vis = o => o && o.x > -999 && !o.evOff && G.NPC.includes(o);
  function onePer() { const L = G.NPC.filter(o => o && o.name && !o.an && !o.wisp && (!o.follow || (o._qsKeep && !o._mate)) && !(G.PARTY && G.PARTY.list.includes(o)) && (o.x > -999 || o._dupX));
    const nm = new Map(); for (const o of L) { const k = pidOf(o); if (k) nm.set(o.name, k); }   /* 沒編號的同名者，跟著有編號的那位歸成同一人 */
    const by = new Map(); for (const o of L) { const k = pidOf(o) || nm.get(o.name); if (!k) continue; (by.get(k) || by.set(k, []).get(k)).push(o); }
    const ref = o => Q.marks.some(m => m.n === o || m.st === o) || (G.STAGE && G.STAGE.on.some(s => s.a === o));
    for (const [, g] of by) { const live = g.filter(o => !o._dupX);
      if (!live.length) { const o = g[0]; o.x = o._dupX[0]; o.y = o._dupX[1]; delete o._dupX; continue; }   /* 留下的那位不見了 → 放回一位 */
      if (live.length < 2) continue;
      const keep = live.find(o => o._qsKeep) || live.find(o => ref(o) && !o.amb) || live.find(ref) || live.find(o => !o.amb) || live.find(o => o.qnew) || live[0];
      for (const o of live) { if (o === keep || (o._cv && keep._cv)) continue;   /* 同一隊護送的人，同名也是不同人（提燈的狐有兩位） */ o._dupX = [o.x, o.y]; o.x = -5000;
        for (const m of Q.marks) { if (m.n === o) m.n = keep; if (m.st === o) { m.st = keep; m.x = keep.x; m.y = keep.y; } } if (G.STAGE) for (const s of G.STAGE.on) if (s.a === o) s.a = keep;
        if (o.onTalk && !keep.onTalk) { keep.onTalk = () => talk(keep); keep.hold = true; } } }
    /* 對話／委託記號：綁定的人不在了或還沒綁 → 綁到地圖上同一人（記號跟著走，不會一個在人身上、一個留在原地） */
    for (const m of Q.marks) { if (m.kind !== 'talk' || !m.q || !(m.x > -999) || m.st) continue; if (vis(m.n)) continue;
      const k = m.pid || (G.ID && G.ID.NM[m.label]) || null; if (!k && !m.label) continue;
      const p = G.NPC.find(o => vis(o) && o.name && !o.an && samePer(o, m.label, k)); if (p) { m.n = p; m.x = p.x; m.y = p.y; } } }
  let tk = 0; const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0(); if (++tk % 20 === 0) { try { sync(); } catch (e) { console.warn('cast', e); } try { onePer(); } catch (e) { console.warn('cast1', e); } } };
  /* ---------- 4. 沒有專屬圖的劇情角色：指定用哪張圖 ---------- */
  const UA = { '鬼族守爐人': 'n_oni_keeper', '守爐人權太': 'n_oni_keeper', '權太': 'n_oni_keeper', '阿紺': 'n_okon', '染布的阿紺': 'n_okon', '平八的娘': 'n_farm_wife', '阿鈴的母親': 'n_farm_wife', '阿鈴': 'n_village_woman', '東村的阿春': 'n_oharu', '小六': 'n_koroku', '鬼族使者': 'n_t_oni_veteran', '鬼族': 'n_t_oni_veteran',   // 路人圖
    /* r3.141.0：新劇情（r3.130～r3.137）沒有專屬圖的角色 */
    '半兵衛': 'n_hanbei', '行商・半兵衛': 'n_hanbei', '村長': 'n_village_chief', '老爺爺': 'n_old_man', '阿菊': 'n_p_kinu', '阿吉': 'n_porter_akichi', '小太郎': 'n_kotaro', '小河童': 'n_kappa_child', '織娘之女': 'n_weaver_girl', '潮丸': 'n_shiomaru', '茂兵衛爺': 'n_mohei', '八絃': 'n_yatsuo', '織娘・八絃': 'n_yatsuo', '鈴緒': 'n_suzuo', '宿場的老闆': 'n_sakubei',
    '放牛的孩子': 'n_renta', '鬼族的孩子': 'n_oni_child', '鬼族的攤販': 'n_oni_uncle', '鬼族的大叔': 'n_oni_uncle', '鬼灘': 'n_t_oni_veteran', '人類的攤販': 'n_vendor_human',
    '劍士的亡魂': 'n_toma', '時雨': 'n_t_human_clerk',
    '冬馬': 'n_toma', '孫六': 'n_t_human_guard', '甚藏': 'n_jinzo', '真穗': 'n_maho',   /* r3.159.0：兩岸城攻防篇 */
    /* r3.843.0：道場任務、道場看板的委託人：說話時本人走過來（原本只有字） */
    '農夫': 'n_t_human_carrier', '樵夫': 'n_t_human_carrier', '茶屋老闆娘': 'n_stall_vendor', '巡邏的捕快': 'n_t_human_guard', '瞭望台的哨兵': 'n_t_human_guard', '小孩': 'n_renta', '旅籠老闆': 'n_sakubei', '渡船頭': 'n_gd_ferryman', '小道場的館主': 'n_sakubei', '神社的巫女': 'n_res_miko_jp', '阿直': 'n_naoki_jp', '獵戶': 'n_jinpei',
    '商隊領隊': 'n_handcart_porter', '商人': 'n_vendor_human', '漁夫': 'n_gd_ferryman', '漁夫的妻子': 'n_t_human_townswoman', '藥舖學徒': 'n_t_human_clerk', '老婆婆': 'n_t_human_elder', '阿春': 'n_oharu', '路人': 'n_t_human_carrier' };
  const UX = { '受傷的人魚': { k: 'an', key: () => 'e_kijo', hk: 0.9, en: 'kijo' } };   // r3.141.0：縮小的長者圖（原本被比對成河童頭目）／人魚借鬼女圖
  const UE = { '鬼女': 'kijo', '被綁住的小妖': 'amanojaku', '玄符': 'kuroonmyo', '黑符陰陽師': 'kurofu', '黑符': 'kurofu', '道摩的副將': 'doma_general', '道摩兵': 'doma_soldier', '二當家': 'sz_bandit_second', '玄朔': 'gensaku', '鐵藏': 'tetsuzo', '朱鷺': 'toki', '道摩的使者': 'doma_ritualist', '無名武士': 'kengo', '傘妖': 'karakasa', '浪人': 'kengo', '浪人頭': 'nobushi', '手下': 'bushi', '舊門生': 'kengo' };   // 敵人圖（站著不打）
  // r3.41.0：完全同名才套（原本「道摩」會被別名比對成「道摩的使者」→ 用了黑衣兵的圖）
  function unit(n) { for (const k in UA) if (k === n) return { k: 'amb', u: UA[k] }; if (UX[n]) { pre(UX[n].en); return UX[n]; } for (const k in UE) if (k === n) { const t = UE[k]; if (G.ANIM.get && G.ANIM.get('e_' + t)) return { k: 'an', key: () => 'e_' + t, hk: 1 }; pre(t); return null; } return null; }
  const pre = t => { if (G.ENEMY_IDX && G.ENEMY_IDX[t] && G.ASSET.enemies) G.ASSET.enemies([t]); };
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en0(id); try {   // 這張圖目前的劇情會用到 → 先載圖
    const T = G.TEXT && G.TEXT.slots, qs = G.SAVE.data.qs || {}; for (const q of Q.L) { const s = qs[q.id]; let k = null, st = null;
      if (!s) { if (q.giver && q.giver.map === id) { k = 'giver'; st = q.giver; } } else if (!s.done && q.steps[s.s] && q.steps[s.s].map === id) { k = 's' + s.s; st = q.steps[s.s]; }
      if (!k) continue; const L = (T && T[q.id + ':' + k] && T[q.id + ':' + k].lines) || []; const who = L.map(l => l.who).concat(st.name || []);
      for (const w of who) for (const n in UE) if (same(n, w)) pre(UE[n]); } } catch (e) {} };
  /* ---------- 5. r3.30.1：頭目等劇情說完才開打（茨木、道摩這類章中頭目原本一進圖就開打，跟對話重疊） ---------- */
  const talkHere = id => { const qs = G.SAVE.data.qs || {}; return Q.L.some(q => { const s = qs[q.id], st = s && !s.done && q.steps[s.s]; return st && st.map === id && /goto|cut/.test(st.t) && st.lines; }); };
  if (G.BOSS && G.BOSS.mapStart) { const ms0 = G.BOSS.mapStart; G.BOSS.mapStart = function (id, d, o) { if (o && o.wait) return ms0.call(this, id, d, o);
    if (!(G.DLG.active() || talkHere(id))) return ms0.call(this, id, d, o);
    let n = 0; const tryGo = () => { if (SC.id !== id || ++n > 400) return; if (G.DLG.active() || talkHere(id)) { G.STORY.later(20, tryGo); return; } ms0.call(G.BOSS, id, d, Object.assign({}, o, { wait: 1 })); };
    G.STORY.later(20, tryGo); return true; }; }
  /* ---------- 6. r3.30.2：世界事件（妖怪入侵等）進行中，城裡的人與動物暫時退場，事件結束再回來 ---------- */
  const FIGHT = /入侵|據點|浪人團|道摩軍|討伐|奪還|捕|伏擊|攔路|斥候|精英|討公道/;   /* r3.127.4：戰鬥類事件在任何有村民的地圖（村莊在章節地圖裡）也退場 */
  const evOn = () => !!(G.EV && G.EV.cur && !G.EV.cur.done && !G.EV.cur.skip && SC.def && (SC.def.town || SC.def.safe || D.CAST[SC.id] || FIGHT.test(G.EV.cur.n || '')));
  /* r3.284.0：戰鬥類世界事件在安全區／城鎮：所有人（含店家、傳送役、任務要找的人、頭目住民）直接消失；事件結束、地圖上沒有敵人 3 秒後才回來，不淡入 */
  let quietT = 0; const hostile = () => G.E.some(e => e.st !== 'dead' && e.hp > 0 && !e.ally && !e.train);
  const ownEv = n => n._evc || n.st === 'ev' || n._def || n.hwAlly || n.allyU || n.ally || n.objd || n.portal || n.valve || n._jw || n._dec || n.deco || n.hwimg || n.hwA;
  function evSync() { const ev = evOn(), fight0 = ev && FIGHT.test(G.EV.cur.n || ''), war = fight0 && SC.def && !(G.HW && (G.HW.sc || G.HW.fight));   /* r3.306.6：任何地圖的戰鬥事件都一樣：人物全部退場 */
    /* r3.367.0：城鎮／安全區只要有敵人在打（任務波次、劇情入侵、頭目，不只世界事件）→ 一樣全員退場 */
    const townish = !!(SC.def && (SC.def.safe || SC.def.town || D.CAST[SC.id] || /^(hub_|T_)/.test(SC.id))), raid = townish && !(G.HW && G.HW.sc) && hostile();   /* r3.788.0：城戰防守（HW.fight，如守住避難所）也讓住民退場；HW 道具／盟友不在此列 */
    if (war || raid || (quietT > 0 && hostile())) quietT = 180; else if (quietT > 0) quietT -= 15;
    const hideAll = quietT > 0; if (hideAll) { for (const n of G.NPC) { if (ownEv(n) || !n.name && !n.anim && !n.u) continue; if (!n.evOff) { n.evOff = 1; n.hold0 = n.hold; n.hold = true; n.st = n.st === 'walk' ? 'idle' : n.st; } } }
    else for (const n of G.NPC) if (n.evOff === 1 && !AM.list.includes(n)) { n.evOff = 0; }
    const on = ev && !hideAll ? ev : hideAll, fight = fight0; for (const n of AM.list) { if (!hideAll && (n.qnew || n.qp || n._evc || n.st === 'ev' || marksOf(n).length || ((n.shop || n.fer) && !fight))) {   /* r3.267.0：戰鬥事件時店家、傳送役也退場；事件自己的人（_evc／st ev）留下 */ if (n.evOff) { n.evOff = 0; n.hold = n.hold0 || n.hold; } continue; }   // r3.41.0：店家與傳送役時雨不退場；r3.52.0：任務要找的人（任務生成、調查點站位、身上有任務標記）也不退場
    if (ownEv(n)) continue; if (on && !n.evOff) { n.evOff = 1; n.hold0 = n.hold; n.hold = true; n.st = 'idle'; } else if (!on && n.evOff === 1) { n.evOff = 0; n.hold = n.hold0; n.alpha = 1; } }   /* 回來時直接出現，不半透明淡入 */
    for (const m of Q.marks) if (m.n && m.n.evOff && m.x > -999) { m.evX = 1; m.x = -9999; } else if (m.evX && m.n && !m.n.evOff) { m.evX = 0; m.x = m.n.x; m.y = m.n.y; } }   // 退場者的任務標記也先收起
  const dn0 = G.drawNpc; G.drawNpc = function (n) { if (n.evOff) return; return dn0(n); };
  const sy1 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { sy1(); const k = G.UI.near; if (k && k.amb && k.amb.evOff) G.UI.near = null; };
  /* r3.306.6：一致規則
   *  1. 退場的人（evOff）：名牌、劇情點、對話點、泡泡一起收（原本只收任務記號）。
   *  2. 野外（非安全區、非城鎮）：人類 NPC 附近 300 內有敵人就先躲開（evOff 2），附近清空 2 秒後回來——旅人、行商照常會出現，只是不會站在怪物堆裡。 */
  const animal = n => !!(n.an || (n.u && /^n_a_/.test(n.u)));
  const hostE = () => G.E.filter(e => e.st !== 'dead' && e.hp > 0 && !e.ally && !e.train);
  function fieldSync() { const d = SC.def; if (quietT > 0) { for (const n of G.NPC) if (n.evOff === 2) n.evOff = 1; return; }   /* 戰鬥事件中：交給上面的全員退場 */
    if (!d || d.safe || d.town || /^(hub_|T_)/.test(SC.id)) { for (const n of G.NPC) if (n.evOff === 2) { n.evOff = 0; n.hold = n.hold0; } return; }
    /* r3.787.0：任務人物（任務生出來的、任務點借用的、護送對象、任務點的替身）不躲——原本野外附近有怪就整個人消失，只剩名牌（很多任務看起來「沒有圖」就是這個） */
    const QB = !!(G.QSTAGE && G.QSTAGE.busy && G.QSTAGE.busy()), qPer = n => !!((!n._res && ((n.qnew && QB) || n.qp || n.keep || n.follow)) ||   /* qnew＝程式放上去的人：只有這張圖正在演任務時才不躲（原本永遠不躲，後來加的人就跟原本的路人不一樣）；有任務記號的照舊不躲 */   /* _res＝任務做完以後留在這裡的人（356 DECO、演完的人）：跟旅人一樣，有妖怪就躲 */ Q.marks.some(m => m.n === n || m.st === n || (m.sts && m.sts.includes(n))) || marksOf(n).length);
    const E = hostE(); for (const n of G.NPC) { if (n.evOff === 2 && qPer(n)) { n.evOff = 0; n.hold = n.hold0; continue; }
      if (!n.name || animal(n) || ownEv(n) || n.prop || n.k || n.seal || (n.evOff && n.evOff !== 2) || qPer(n)) continue;
      const near = E.some(e => Math.hypot(e.x - n.x, (e.y - n.y) * 1.3) < (n.evOff === 2 ? 360 : 300));
      if (near) { n._fzT = 120; if (n.evOff !== 2) { n.evOff = 2; n.hold0 = n.hold; n.hold = true; n.st = 'idle'; } }
      else if (n.evOff === 2 && (n._fzT -= 15) <= 0) { n.evOff = 0; n.hold = n.hold0; } } }
  function markSync() { const H = G.HUB, off = G.NPC.filter(n => n.evOff), all = quietT > 0;
    const hit = m => all ? (m.q || m.kind === 'talk' || (m.n && m.n.evOff) || off.some(n => (m.pid && pidOf(n) ? m.pid === pidOf(n) : same(m.label, n.name)) && Math.hypot(m.x - n.x, m.y - n.y) < 160)) : ((m.n && m.n.evOff) || off.some(n => (m.pid && pidOf(n) ? m.pid === pidOf(n) : same(m.label, n.name)) && Math.hypot(m.x - n.x, m.y - n.y) < 160));
    if (H && H.marks) for (const m of H.marks) { const h = !!hit(m); if (h && !m._eh) { m._eh = 1; m._eh0 = !!m.hide; m.hide = 1; } else if (!h && m._eh) { m.hide = m._eh0 || undefined; delete m._eh; delete m._eh0; } }
    for (const m of Q.marks) { const h = !!hit(m); if (h && !m._eh) { m._eh = 1; m._eh0 = !!m.hide; m.hide = 1; } else if (!h && m._eh) { m.hide = m._eh0 || undefined; delete m._eh; delete m._eh0; } }
    if (off.length) { AM.bubs = AM.bubs.filter(b => !(b.n && b.n.evOff)); const L = G.NPCLIFE; if (L && L.cur && (all || (L.cur.who || []).some(n => n && n.evOff))) { for (const n of L.cur.who || []) if (n) { n.talkTo = null; n.speaking = false; } L.cur = null; L.bub = null; } }
    const k = G.UI.near; if (k && ((k.amb && k.amb.evOff) || (H && H.marks.includes(k) && k.hide))) G.UI.near = null; }
  /* 劇情點（06 的阿松、勘婆…名牌）：用 Q.busy 讓位——戰鬥事件中，或該處的人已退場，就不畫也不能互動 */
  /* r3.307.1：換地圖時清掉上一張圖的退場計時（不然打完事件後，到下一張有怪的地圖全員一直退場） */
  (function hkQ() { if (!G.STORY || !G.STORY.onEnter) return setTimeout(hkQ, 60); const e0 = G.STORY.onEnter; G.STORY.onEnter = function () { quietT = 0; return e0.apply(this, arguments); }; })();
  { const b0 = Q.busy; Q.busy = (x, y) => (b0 && b0(x, y)) || quietT > 0 || G.NPC.some(n => n.evOff && n.name && Math.hypot(n.x - x, n.y - y) < 160); }
  let tk2 = 0; const ls1 = G.NPCLIFE.step; G.NPCLIFE.step = function () { if (++tk2 % 15 === 0) try { evSync(); fieldSync(); markSync(); } catch (e) { console.warn('cast sync', e); } ls1(); };
  /* r3.307.5：對外的「同一人」：兩邊都有人物編號就比編號，否則比名字（過場演員、任務波次、小雪等都用這個） */
  const sameX = (a, b) => { const x = G.ID && G.ID.NM[a], y = G.ID && G.ID.NM[b]; return x && y ? x === y : same(a, b); };
  G.CAST = { same: sameX, core, talk, marksOf, sync, unit, evOn, one: onePer };
})();
