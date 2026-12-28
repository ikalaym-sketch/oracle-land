/* ==========================================================================
 * 檔案    : js/202_ids.js
 * 版本    : r3.860.0  (2026-12-29)　第 1 章新鏡頭（遠近自然縮放，走路、劇情、頭目戰同一套）；78 張地圖改好懂的名字，台詞、任務、天下爭霸據點一起改；章末由小雪帶你一起回神社、直接接後山封印檢查；披肩、古錢當場說
 * 舊版    : r3.851.0  (2026-12-26)　第七批任務 45 件、獵魔人亞瑟與塞拉（主線、支線、同行）、道場每件一條規則、終章夜晚、擊退任務補怪
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.845.0  (2026-12-25)　攻寨 8 場、引導合戰 2 場、26 張半身像
 * 舊版    : r3.844.0  (2026-12-25)　任務改版第一批（第 1、2、8、9 章、東村）與第二批（地圖上的妖怪、變異的人和劍豪、整條路堵住、千代丸和鈴）
 * 舊版    : r3.745.0  (2026-12-14)　百鬼夜行・龍篇第一批：百鬼夜行（第一章村子）、行列精英三種、新妖怪 12 種、腐化外觀、海邊平原（防守戰、據點、八咫烏）、圖鑑與稱號
 * 說明    : 編號系統。
 *           1. 人物編號（＝半身像編號）：G.ID.CH[id] = { id, n 顯示名, bust 半身像, names 別名 }，由 05 的名字表建立。
 *              台詞寫法：{ who: 'xue', text }、{ who: 'ibaraki|茨木童子', text }（編號｜這句要顯示的名字）、或 { c: 'doman', text }。
 *              05 的 DLG.start 一開頭呼叫 G.ID.norm 換回顯示名；名字對不到預設半身像時自動補 pid（例：道摩／道滿、雪／小雪）。
 *              舊寫法（who: '小雪'）照常可用。
 *           2. 地圖人物編號：地圖:人物編號（同圖同人第二個起加 _2…），例 hub_city:magoroku、hub_city:soldier_2。
 *           3. 地圖物件編號：地圖:圖:序號（同圖同一張圖依位置左→右、上→下排），例 hub_city:camp_pot_1。
 *           4. 調整表 OVR：用編號移動、藏起、換圖（ID.OVR.obj['hub_city:camp_pot_1'] = { x, y, hide, k }；人物同 ID.OVR.per）。
 *           5. 測試選單：開關頁「顯示編號」（地圖上每個人物、物件頭上顯示編號；對話框顯示說話者與半身像編號）；地圖頁列出本圖編號。
 * 依賴    : 05_dialog（DLG.BN、castNow、start 呼叫 norm）、72_testui（ID.page）、04_ui（G.UI.draw）、02_scene（toScreen、depth）
 * ========================================================================== */
(function () {
  'use strict';
  const SC = G.SC, D = G.DLG; if (!D) return;
  const ID = G.ID = { CH: {}, NM: {}, show: false, OVR: { obj: {}, per: {} } };
  /* 有好幾個名字的人：主要顯示名（依台詞出現次數；雪以真名為主） */
  const CANON = { hk_iwamori: '磐守', ibaraki: '茨木', shuten: '酒吞童子', kagetsuna: '景綱', yuki: '雪', shigure: '時雨', gonroku: '鬼鍛冶權六', doman: '道滿', otoku: '阿德婆婆', migiwae: '汀江',
    magoroku: '孫六', okon: '阿紺', seimei: '安倍晴明', kamaitachi: '鎌鼬', arashimaru: '嵐丸的殘影', mio: '澪的回聲', hanbei: '半兵衛', takichi: '太吉', tasuke: '太助', kurofu: '玄符' };
  function build() { const BN = D.BN || {}; ID.CH = {}; ID.NM = {};
    for (const n in BN) { const b = BN[n]; const c = ID.CH[b] || (ID.CH[b] = { id: b, n: CANON[b] || n, bust: b, names: [] }); c.names.push(n); ID.NM[n] = b; } }
  build();
  /* r3.307.5：同一人的其他寫法（併入現有編號）＋沒有半身像的人物（只有人物編號，沒有半身像） */
  const ALIAS = { '東村・五平': 'gohei', '守路障的士兵': 'gd_soldier', '哨所的官兵': 'sz_soldier', '西村・真穗': 'maho', '渡船夫・宗八': 'sohachi', '武藏坊弁慶': 'benkei', '碼頭的河童大將': 'kappa_general', '東村的阿春': 'oharu', '旅籠的掌櫃': 'innkeeper', '織娘・八絃': 'yatsuo', '道摩軍兵': 'doma_soldier', '鬼族孩子': 'oni_child', '河童長老': 'kappa_elder', '天狗長老': 'tengu_elder' };
  const NOBUST = { kit_weasel: '小鼬', stray_cow: '迷路的牛', post_landlady: '驛站的老闆娘', okyu: '阿久婆婆', post_elder: '宿場的老人', kamaitachi_trio: '鎌鼬三兄弟', last_shiki: '最後一隻式神', kijo: '鬼女',
    yokichi: '賣糰子的與吉', mosaku_bro: '茂作的哥哥', matabee: '老鐵匠・又兵衛', yosaku: '船頭・與作', gonta: '石工頭・權太', tea_stall: '茶食攤', tokichi: '木匠多吉', tokichi_wife: '多吉的妻子', otsune: '阿常婆婆',
    tenzen: '神子上典膳', shuzen: '坂上主膳', yoshioka_man: '吉岡門人', jo_ronin: '踢館浪人', sagikitsune: '鷺狐', heihachi_mother: '平八的娘', yoshian: '芳庵', orin: '阿鈴', orin_mother: '阿鈴的母親', old_fisher: '漁村的老漁夫', kozue: '梢葉',
    /* r3.843.0：東村、第 2／8／9 章任務改版的人 */
    /* r3.845.0：攻寨 8 場、合戰引導 2 場的人 */
    camp_genpachi: '虎皮源八', camp_jingoro: '鐵頭甚五郎', camp_kumagoro: '假角的熊五郎', camp_samejima: '黑帆鮫島', camp_onmyoji: '咒壇的陰陽師', camp_ushioni: '牛鬼', camp_dead_chief: '亡者的首領', camp_shagui: '沙鬼將', war_red_general: '赤備武者大將', war_doma_general: '道摩的陰陽大將', ex_pirate: '前海賊', caravan_hand: '商隊的夥計', port_samurai: '武士', small_yokai: '小妖怪', post_soldier: '哨所的士兵', ashigaru_spear: '槍足輕', ashigaru_bow: '弓足輕',
    aroku: '賣魚的阿六', aai: '染布的阿藍', genji: '修船的源治', east_man: '東村的人', west_man: '西村的人', east_elder: '東村的長老', east_youth: '東村青年', gohei_cow: '五平的牛', aiwa: '阿岩', salt_oni: '買鹽的鬼', salt_seller: '鹽商', gate_oni: '守門的鬼',
    gate_guard: '守衛', patrol: '巡檢', kid: '孩子', refugee: '逃難的村民', oni_oldman: '鬼族的老人', banquet_servant: '侍者', cloth_buyer: '買布的客人', errand_boy: '跑腿的孩子', cloth_seller: '賣布的人',
    /* 之前就有台詞、一直沒編號的人 */
    miner: '礦工', bandit_man: '山賊', bandit_boss: '山賊頭', nobushi_man: '野盜', ronin_man: '浪人', ronin_boss: '浪人頭', foe_man: '手下', fisherman: '漁夫', fisher_wife: '漁夫的妻子', merchant_man: '商人', hunter_man: '獵戶', passerby: '路人', herb_apprentice: '藥舖學徒',
    old_granny: '老婆婆', ex_disciple: '舊門生', dojo_breaker: '踢館者', villager: '村民', oni_man: '鬼族', ashigaru: '足輕', soldier_man: '士兵', shrine_soldier: '神社士兵', city_guard: '衛兵', guard_captain: '衛兵隊長', masked_man: '蒙面人', boatman: '船夫', post_runner: '驛卒',
    sea_kappa: '海河童', caught_imp: '被抓的小妖', fox_envoy: '狐族使者', seimei_shiki: '晴明的式神', port_landlady: '旅店老闆娘', sz_soldier: '官兵', sz_carter: '商隊的車夫', sz_teller: '說書人', sz_veteran: '守塔老兵',
    /* 道場看板的委託人 */
    farmer_man: '農夫', tea_lady: '茶屋老闆娘', constable: '巡邏的捕快', dog_kid: '小孩', hatago_owner: '旅籠老闆', ferry_head: '渡船頭', small_dojo_master: '小道場的館主', shrine_miko: '神社的巫女', caravan_lead: '商隊領隊', lookout: '瞭望台的哨兵',
    /* 第 2 批：地圖事件 */
    kappa_small: '餓肚子的小河童', peddler_lost: '迷路的貨郎', tooth_kid: '缺門牙的孩子', teahouse_owner: '茶屋老闆', cloth_street_man: '布街的人', oni_sentry: '鬼族哨兵', doma_deserter: '逃出來的小兵', monk_captain: '僧兵隊長', monk_soldier: '僧兵', woodcutter: '樵夫', smith_man: '鍛冶',
    /* 第 7 批、獵魔人 */
    seal_man: '封務眾', groom_man: '馬伕', shore_kid: '岸上的小孩', fishwife: '賣魚的婆婆', vp_knight_head: '騎士長', dango_owner: '糰子攤的老闆', ol_youth: '年輕人', genta: '源太', herb_uncle: '採藥老伯', lost_dead: '亡者', wild_fox: '野狐', sz_yingzhao: '英招', sz_luwu: '陸吾',
    /* 第 4 批：劍豪後續故事、地圖偶遇 */
    naoki: '阿直', grave_man: '男人', young_ronin: '年輕浪人', constable_head: '捕快頭', behind_door: '門裡的人', granary_man: '裡面的男人', kid_mother: '孩子的娘', porter_a: '挑夫甲', porter_b: '挑夫乙', farmer_a: '農夫甲', farmer_b: '農夫乙',
    sumi_man: '炭里的人', porter_man: '挑夫', caravan_boss: '商隊老闆', herb_picker: '採藥人', traveler_man: '旅人', cart_uncle: '推車的老伯', bound_merchant: '被綁的商人', stone_soldier: '石頭士兵', knight_waiting: '騎士', village_woman: '村裡的人', kagemusha_man: '影武者',
    fox_bride: '狐嫁新娘', omagatsuhi: '大禍津日', vp_dracula: '德古拉', vp_bride: '吸血鬼新娘', vp_wolf_alpha: '狼人首領', ol_medusa: '美杜莎', ol_minotaur: '米諾陶洛斯', ol_sphinx: '斯芬克斯', chiyou: '蚩尤' };
  for (const n in ALIAS) { const b = ALIAS[n]; if (ID.CH[b]) { ID.NM[n] = b; if (!ID.CH[b].names.includes(n)) ID.CH[b].names.push(n); } }
  for (const b in NOBUST) { const n = NOBUST[b]; if (!ID.CH[b]) ID.CH[b] = { id: b, n, bust: null, names: [n] }; ID.NM[n] = b; }
  /* r3.843.0：外傳等後面才登記的名字（05 的名字表之後又加的）也收進來 */
  const late = () => { const BN = D.BN || {}; for (const n in BN) { if (ID.NM[n]) continue; const b = BN[n], c = ID.CH[b] || (ID.CH[b] = { id: b, n, bust: b, names: [] }); if (!c.bust) c.bust = b; c.names.push(n); ID.NM[n] = b; } };
  window.addEventListener('load', () => { setTimeout(late, 600); setTimeout(late, 4000); });
  /* ---------- 台詞：編號 → 顯示名＋半身像 ---------- */
  const ASC = /^[a-z][a-z0-9_]*(\|.*)?$/;
  function one(L) { if (!L || typeof L !== 'object') return;
    let id = null, alias = null;
    if (L.c) id = L.c; else if (typeof L.who === 'string' && ASC.test(L.who)) { const k = L.who.split('|'); id = k[0]; alias = k[1] || null; }
    if (id) { const c = ID.CH[id]; if (c) { L.c = id; if (alias || !L.who || ASC.test(L.who)) L.who = alias || c.n; if (c.bust && !L.pid && (D.BN || {})[L.who] !== c.bust) L.pid = c.bust; } }
    if (L.choice) for (const o of L.choice) if (Array.isArray(o.then)) o.then.forEach(one); }
  ID.norm = list => { if (Array.isArray(list)) list.forEach(one); return list; };
  /* 讀台詞的程式（開始對話之前就要看是誰說的）：取顯示名 */
  ID.who = L => { if (!L) return ''; if (L.c || (typeof L.who === 'string' && ASC.test(L.who))) { const t = Object.assign({}, L); one(t); return t.who || ''; } return L.who || ''; };
  ID.idOf = L => { if (!L) return null; if (L.c) return L.c; if (typeof L.who === 'string' && ASC.test(L.who)) return L.who.split('|')[0]; return ID.NM[L.who] || null; };
  G.WN = ID.who;
  /* 最外層也先換：59_stage、63_text、108_route 等在 start 之前就看說話者名字 */
  function outer() { const s0 = D.start; if (s0 && s0._idN) return; const f = function (list, done) { ID.norm(list); return s0.apply(this, arguments); }; f._idN = 1; D.start = f; }
  outer(); window.addEventListener('load', () => setTimeout(outer, 0));
  /* ---------- 地圖上的人物／物件 ---------- */
  const isPer = o => !!(o && o.name && !o.prop && !o._dec && !o.k && !o.objd && !o.nav);
  const isObj = o => !!(o && !isPer(o) && (o.k || o.objd || o.img || o.anim || o.prop || o._dec || o.qsimg || o.qsdraw));   /* r3.843.0：任務現場擺的圖（qsimg）、拉緊的絲、站著的妖怪（qsdraw）也編號 */
  const clean = s => String(s || 'obj').replace(/^(img|hill|pr_[a-z]+):/, '').replace(/[^A-Za-z0-9_]/g, '_');
  const qkey = o => (o.pet ? 'pet_' + o.pet.type : String(o.qsimg || o.im || 'draw').replace(/^zs_/, '').replace(/^a_p_objs_|^a_/, '').replace(/_(webp|png)$/, ''));
  const okey = o => clean(o.k || o.objd || o.img || o.anim || (o.qsimg || o.qsdraw ? qkey(o) : o.key));
  function cidOf(o) { if (o.pid) return o.pid; const b = ID.NM[o.name]; if (b) return b; const u = (typeof o.u === 'string' ? o.u : null) || (typeof o.npc === 'string' ? o.npc : null) || (typeof o.anim === 'string' ? o.anim : null) || (o.un && o.un.key) || (o.u && o.u.key); if (u) return clean(String(u).replace(/^n_(t_)?/, '')); return clean(o.name); }
  let mapNow = null;
  function scan() { const id = SC.id; if (!id || !G.NPC) return; if (mapNow !== id) { mapNow = id; }
    const byK = {}; const taken = {};
    for (const o of G.NPC) { if (!o || o.x < -900) continue;
      if (isObj(o)) { if (o._x0 === undefined) { o._x0 = o.x; o._y0 = o.y; } (byK[okey(o)] = byK[okey(o)] || []).push(o); }
      else if (isPer(o)) { if (o.iid && o._iidMap === id) { taken[o.iid] = 1; } } }
    for (const k in byK) { byK[k].sort((a, b) => a._x0 - b._x0 || a._y0 - b._y0).forEach((o, i) => { const oid = id + ':' + k + '_' + (i + 1); if (o.oid !== oid) { o.oid = oid; o._ovr = 0; } }); }
    for (const o of G.NPC) { if (!isPer(o) || o.x < -900) continue; if (o.iid && o._iidMap === id) continue;
      const base = id + ':' + cidOf(o); let iid = base, n = 1; while (taken[iid]) iid = base + '_' + (++n); taken[iid] = 1; o.iid = iid; o._iidMap = id; o._ovr = 0; }
    apply(); }
  /* 調整表：每個物件／人物只套一次（換圖後再進圖會重套） */
  function apply() { let rm = false;
    for (const o of G.NPC) { if (!o || o._ovr) continue; const v = o.oid ? ID.OVR.obj[o.oid] : o.iid ? ID.OVR.per[o.iid] : null; o._ovr = 1; if (!v) continue;
      if (v.hide) { o._idHide = 1; rm = true; continue; } if (v.x !== undefined) { o.x = v.x; if (o.px !== undefined) o.px = v.x; if (o.hx !== undefined) o.hx = v.x; }
      if (v.y !== undefined) { o.y = v.y; if (o.py !== undefined) o.py = v.y; if (o.hy !== undefined) o.hy = v.y; } if (v.k && o.k) o.k = v.k; if (v.objd && o.objd) o.objd = v.objd; if (v.face) o.face = v.face; }
    if (rm) G.NPC = G.NPC.filter(o => !o._idHide); }
  ID.scan = scan;
  ID.list = () => { scan(); const P = [], O = []; for (const o of G.NPC) { if (o.iid && o._iidMap === SC.id) P.push([o.iid, o.name || '']); else if (o.oid) O.push([o.oid, '']); }
    P.sort((a, b) => a[0] < b[0] ? -1 : 1); O.sort((a, b) => a[0] < b[0] ? -1 : 1); return { P, O }; };
  (function hk() { if (!G.NPCLIFE || !G.NPCLIFE.step || !G.STORY || !G.STORY.onEnter) return setTimeout(hk, 80);
    let t = 0; const l0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { const r = l0.apply(this, arguments); if (++t % 20 === 0 && G.mode === 'play') try { scan(); } catch (e) {} return r; };
    const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = en0(id); mapNow = null; G.STORY.later(30, () => { try { scan(); } catch (e) {} }); return r; }; })();
  /* ---------- 顯示編號 ---------- */
  function tag(t, x, y, col) { const ctx = G.ctx, fs = 10; ctx.font = `700 ${fs}px ${G.FONT}`; const w = ctx.measureText(t).width + 8;
    ctx.fillStyle = 'rgba(10,12,16,.72)'; ctx.fillRect(x - w / 2, y - 7, w, 14); ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, x, y + 0.5); }
  function overlay() { if (!ID.show || G.mode !== 'play' || !SC.toScreen) return; const ctx = G.ctx; ctx.save();
    const sh = id => id.slice(id.indexOf(':') + 1);
    for (const o of G.NPC) { if (!o || o.x < -900) continue; const per = o.iid && o._iidMap === SC.id; if (!per && !o.oid) continue;
      const dep = SC.depth ? SC.depth(o.y) : 1, up = (G.HERO_H || 120) * dep * (per ? 1.12 : 0.55), p = SC.toScreen(o.x, o.y - up, o.y);
      tag(sh(per ? o.iid : o.oid), p.x, p.y, per ? '#ffd98a' : '#9fd6ff'); }
    ctx.restore(); }
  function dtag() { if (!ID.show || !D.active() || !D.list) return; const ctx = G.ctx; ctx.save();
    { const L = D.list[D.i]; if (L && L.who) { const id = ID.idOf(L), cs = D.castNow ? D.castNow() : null, side = cs && ['L', 'R'].find(s => cs[s] && cs[s].n === (L.who || (L.pid ? '#' + L.pid : null))), bk = side ? cs[side].f : null;
        tag('人物 ' + (id || '（無編號）') + '　半身像 ' + (bk ? bk.replace(/^bust_/, '') : '—'), G.LW / 2, (G.SAFE ? G.SAFE.t : 0) + 70, '#ffd98a'); } }
    ctx.restore(); }
  (function hd() { if (!G.UI || !G.UI.draw) return setTimeout(hd, 60); const d0 = G.UI.draw; G.UI.draw = function () { const r = d0.apply(this, arguments); try { overlay(); } catch (e) {} return r; };
    const dd0 = D.draw; D.draw = function () { const r = dd0.apply(this, arguments); try { dtag(); } catch (e) {} return r; }; })();
  /* ---------- 測試選單（72 呼叫） ---------- */
  ID.page = function (k, u, btn) {
    if (k === 'tools') { u.head('編號');
      u.grid([['顯示編號：' + (ID.show ? '開' : '關'), () => { ID.show = !ID.show; }, ID.show ? 'on' : 'test']], u.cols, ([n, f, kk], bx, by, bw) => btn(bx, by, bw, u.RH, n, f, kk));
      u.text('開啟後：地圖上人物（金色）、物件（藍色）頭上顯示編號；對話時上方顯示說話者的人物編號與半身像編號。完整清單在「地圖」頁。'); return; }
    if (k === 'list') { const { P, O } = ID.list(), nm = ((G.D.scenes[SC.id] || {}).name || SC.id);
      u.head('本圖編號：' + nm + '（' + SC.id + '）');
      u.text('人物 ' + P.length + '：' + (P.map(([i, n]) => i.slice(i.indexOf(':') + 1) + (n ? '＝' + n : '')).join('、') || '無'));
      u.text('物件 ' + O.length + '：' + (O.map(([i]) => i.slice(i.indexOf(':') + 1)).join('、') || '無'));
      if (!ID.OBJ) { ID.OBJ = {}; fetch('a/objid.json?v=' + G.VER).then(r => r.json()).then(j => { ID.OBJ = j; }).catch(() => { ID.OBJ = null; }); }   /* r3.843.0：物件圖總表（檔名 → O 編號、名稱、用在哪） */
      { const T = ID.OBJ || {}, L = Object.keys(T).sort((a, b) => T[a][0].localeCompare(T[b][0], 'en', { numeric: true })); u.head('物件總表（' + L.length + ' 張圖）'); u.text(L.map(k => T[k][0] + '＝' + T[k][1] + '（' + k.replace(/^obj_/, '') + '）').join('、') || '讀取中'); }
      u.head('人物總表（人物編號＝半身像編號）');
      u.text(Object.values(ID.CH).sort((a, b) => a.id < b.id ? -1 : 1).map(c => c.id + '＝' + c.n).join('、')); } };
})();
