/* ==========================================================================
 * 檔案    : js/202_ids.js
 * 版本    : r3.745.0  (2026-12-14)　百鬼夜行・龍篇第一批：百鬼夜行（第一章村子）、行列精英三種、新妖怪 12 種、腐化外觀、海邊平原（防守戰、據點、八咫烏）、圖鑑與稱號
 * 舊版    : r3.701.0  (2026-12-12)　道場第二批：玄武館地圖、人物（含代用圖）、第1章弟子事件、入門／升段試合／切磋、測試頁全技能開關；人物編號表加入道場與劍豪
 * 舊版    : r3.441.0  (2026-12-01)　峽谷吊橋改用美術橋面疊圖（完好／斷）＋拒馬營火倒車落石；斷橋後左上小道往山頂、橋面與對岸不可走；對話同一人換表情只佔一格
 * 舊版    : r3.307.5  (2026-12-01)　人物編號補齊：別名併入、無半身像人物補編號、同一人比對改用編號
 * 舊版    : r3.307.4  (2026-12-01)　劇情點、任務人物改用人物編號綁定
 * 舊版    : r3.306.0  (2026-12-02)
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
  const ALIAS = { '東村・五平': 'gohei', '西村・真穗': 'maho', '渡船夫・宗八': 'sohachi', '武藏坊弁慶': 'benkei', '碼頭的河童大將': 'kappa_general', '東村的阿春': 'oharu', '旅籠的掌櫃': 'innkeeper', '織娘・八絃': 'yatsuo' };
  const NOBUST = { kit_weasel: '小鼬', stray_cow: '迷路的牛', post_landlady: '驛站的老闆娘', okyu: '阿久婆婆', post_elder: '宿場的老人', kamaitachi_trio: '鎌鼬三兄弟', last_shiki: '最後一隻式神', kijo: '鬼女',
    yokichi: '賣糰子的與吉', mosaku_bro: '茂作的哥哥', matabee: '老鐵匠・又兵衛', yosaku: '船頭・與作', gonta: '石工頭・權太', tea_stall: '茶食攤', tokichi: '木匠多吉', tokichi_wife: '多吉的妻子', otsune: '阿常婆婆',
    tenzen: '神子上典膳', shuzen: '坂上主膳', yoshioka_man: '吉岡門人', jo_ronin: '踢館浪人', sagikitsune: '鷺狐', heihachi_mother: '平八的娘', yoshian: '芳庵', orin: '阿鈴', orin_mother: '阿鈴的母親', old_fisher: '漁村的老漁夫', kozue: '梢葉' };
  for (const n in ALIAS) { const b = ALIAS[n]; if (ID.CH[b]) { ID.NM[n] = b; if (!ID.CH[b].names.includes(n)) ID.CH[b].names.push(n); } }
  for (const b in NOBUST) { const n = NOBUST[b]; if (!ID.CH[b]) ID.CH[b] = { id: b, n, bust: null, names: [n] }; ID.NM[n] = b; }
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
  const isObj = o => !!(o && !isPer(o) && (o.k || o.objd || o.img || o.anim || o.prop || o._dec));
  const clean = s => String(s || 'obj').replace(/^(img|hill|pr_[a-z]+):/, '').replace(/[^A-Za-z0-9_]/g, '_');
  const okey = o => clean(o.k || o.objd || o.img || o.anim || o.key);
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
      const dep = SC.depth ? SC.depth(o.y) : 1, up = (G.HERO_H || 120) * dep * (per ? 1.12 : 0.55), p = SC.toScreen(o.x, o.y - up);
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
      u.head('人物總表（人物編號＝半身像編號）');
      u.text(Object.values(ID.CH).sort((a, b) => a.id < b.id ? -1 : 1).map(c => c.id + '＝' + c.n).join('、')); } };
})();
