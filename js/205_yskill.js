/* ==========================================================================
 * 神諭之地 — 205_yskill.js
 * 版本    : r3.891.0  (2027-01-02)　擊飛倒地與擊退煙塵；新招改成聚氣、重招改成停頓，地上紅框拿掉；修妖怪排隊不出手
 * 舊版    : r3.890.0  (2027-01-02)　妖怪在空中用受擊動作並傾斜、連段最後一下把空中的妖怪往後打飛、奧丁大廳與天京新居民三位、地圖障礙物試玩（測試頁開關）
 * 舊版    : r3.889.0  (2027-01-02)　對話、閒聊、站在地圖上的人、物件圖全部用編號對應（半身像不再用名字找）；補人物與物件編號，發佈前檢查漏編號；妖怪與夥伴音效加大、音效大小改在最後輸出調；馬牛不能穿過；宙斯影子；妖怪村樹根；石像之庭三人與碎石；同行的人在場時任務說不到話修好
 * 舊版    : r3.888.0  (2027-01-02)　外傳、守護之龍、終章的物件不能再穿過去，終章 53 張圖重擺物件；終章妖怪縮到跟本傳同級；諸神、德古拉、英靈隊長與天京六位新居民，走動、聊天、名牌跟本傳同一套；士兵會上前打妖怪；西域商人；頭目變身不再被震開打斷
 * 舊版    : r3.885.0  (2027-01-01)　所有人都會走動、開場不再衝到面前、名牌跟人不重疊、頭目兩段狂暴與免疫冰凍、招式警戒重做、全部招式音效與擊退、留守夥伴、神社守城戰、五個小任務
 * 舊版    : r3.884.0  (2027-01-01)　新居民、兩座橋分層、夥伴轉向一條規則、劇情排同一條隊、新台詞、舊圖移到備用分支
 * 說明    : 編號系統、妖怪招式、主角異常狀態、緩速
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *           1820　197_slow
 *           1870　202_ids
 *           1890　204_yokai
 *           1900　205_yskill
 *           1950　210_yskill3
 *           1955　205_xcast（妖怪加招）
 * ========================================================================== */

/* ■ 197_slow
 * 內容    : ・緩速照招式寫的百分比：值 >1 當百分比（40＝40%）、0～1 當比例（0.2＝20%）、1（只標記有緩速）＝40%；限制在 15%～60%。
 *           ・不只走路：整個動作一起變慢（移動、出招前搖、攻擊動作、頭目招式計時），做法跟冰凍的「累積器」一樣——每格只跑 (1－緩速%) 格。
 *             原本各處「走路 ×0.5」拿掉（03_actors、131_foes、139_foeai、158_hubwar2），避免走路被減兩次。
 *           ・頭目也吃緩速，效果減半（40% → 20%）。
 *           ・看得到：身後一道藍色殘影、頭上小字「緩速」。
 *           ・被跳過的那幾格仍照常倒數狀態時間與受擊閃白，緩速持續秒數不會被拉長。
 * 依賴    : 03_actors（oniStep／drawOni）、15_skill（e.db.slow／slowT、enemyDebStep）、26_boss、88_rune（冰凍累積器）。
 */
G.MOD(1820, '197_slow', (function () {
  'use strict';
  const on = e => !!(e && e.db && e.db.slow > 0 && ((e.db.slowT || 0) > 0 || (e.slowT || 0) > 0 || (e.kzSlow || 0) > 0));
  /* r3.636.0：冰霜 1～2 層也算緩速（每層 15%，頭目減半），只影響動作快慢；畫面用 324 的身體變色，不畫藍色殘影 */
  const frP = e => { const s = e && e.st2; return s && s.fr > 0 && !(s.frz > 0) && e.st !== 'dead' ? 0.15 * Math.min(2, s.fr) * (e.bb || e.boss ? 0 : 1) : 0; };
  function pct(e) { return Math.max(pS(e), frP(e)); }
  function pS(e) { if (!on(e) || e.st === 'dead') return 0; const v = e.db.slow; let p = v > 1 ? v / 100 : v < 1 ? v : 0.4; p = Math.max(0.15, Math.min(0.6, p));
    return e.bb || e.boss ? 0 : p; }   /* r3.885.0：頭目除了破防都不停頓，緩速也不算 */
  const os0 = G.oniStep; G.oniStep = function (e) { const p = pct(e); if (!p) { if (e) e._slA = 0; return os0.apply(this, arguments); }
    e._slA = (e._slA || 0) + (1 - p); if (e._slA >= 1) { e._slA -= 1; return os0.apply(this, arguments); }
    if (e.flash > 0) e.flash--; G.enemyDebStep && G.enemyDebStep(e); };   // 跳過這一格：只倒數狀態
  const ctx = G.ctx, d0 = G.drawOni;
  G.drawOni = function (e) { const p = pS(e); if (!p || e.alpha === 0) return d0.apply(this, arguments);
    const s = G.SC.depth(e.y), f = e.face || 1; ctx.save(); ctx.translate(-f * (6 + 10 * p) * s, 0); ctx.globalAlpha = 0.5; try { ctx.filter = 'grayscale(1) sepia(1) hue-rotate(175deg) saturate(6) brightness(1.15)'; } catch (x) {}
    try { d0.apply(this, arguments); } catch (x) {} ctx.restore();
    const r = d0.apply(this, arguments);
    const y = e.y - G.HERO_H * (e.size || e.ratio || 1) * s - 6; if (!(G.STFX_V2 && G.STFX2)) { ctx.save(); ctx.globalAlpha = 0.85; G.txt('緩速', e.x, y, 10 * s + 3, '#8fd0ff', 'center', G.FONT_S, 900); ctx.restore(); }
    return r; };
}));

/* ■ 202_ids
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
 */
G.MOD(1870, '202_ids', (function () {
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
  const ALIAS = G.DATA['202_ids'].ALIAS, FACE = G.DATA['202_ids'].FACE, SZF = G.DATA['202_ids'].SZ;   /* 都在 202_ids 表：別名 → 編號；編號 → 半身像 */
  const NOBUST = G.DATA['202_ids'].NOBUST;
  for (const b in NOBUST) { const n = NOBUST[b]; if (!ID.CH[b]) ID.CH[b] = { id: b, n, bust: null, names: [n] }; ID.NM[n] = b; }
  { const F9 = G.DATA['202_ids'].FORM; for (const b in F9) if (!ID.CH[b]) ID.CH[b] = { id: b, n: F9[b], bust: null, names: [] }; }   /* 跟別人同名的人（石像之庭的士兵）：只能用編號叫 */
  ID.CROWD = new Set(G.DATA['202_ids'].CROWD); ID.one = k => (k && !ID.CROWD.has(k) ? k : null);   /* one(編號)＝全世界只有一位的人；身分的編號（居民、船工）回 null，同一張圖可以有好幾位 */
  const aka = () => { for (const n in ALIAS) { const b = ALIAS[n]; if (ID.CH[b]) { ID.NM[n] = b; if (!ID.CH[b].names.includes(n)) ID.CH[b].names.push(n); } } }; aka();
  /* 半身像只看編號：自己專屬的 → 沿用別人的（FACE）→ 沒有就不畫；在神州的地圖上有中國服裝的先用（SZ）。不看名字 */
  ID.face = id => { if (!id) return null; if (SZF[id] && G.SZM && G.SZM.SCN && SC && G.SZM.SCN[SC.id]) return SZF[id]; const c = ID.CH[id]; return (c && c.bust) || FACE[id] || null; };
  /* 站在地圖上的這個人是誰：自己帶的編號 → 人物圖的編號（名字也一樣的話；外傳的士兵跟兩岸城的士兵同名，看圖才分得出來）→ 名字登記的編號 → 人物圖的編號。sp(n)＝他說的一句話的開頭 */
  ID.ofN = n => { if (!n) return null; if (n.pid && ID.CH[n.pid]) return n.pid; const u = String((typeof n.u === 'string' && n.u) || (n.un && n.un.key) || '').replace(/^n_(t_)?/, ''), c = ID.CH[u]; return c && c.n === n.name ? u : ID.NM[n.name] || (c ? u : null); };
  ID.sp = n => { const c = ID.ofN(n); return c ? { who: n.name, c } : { who: n.name }; };
  /* r3.843.0：外傳等後面才登記的名字（05 的名字表之後又加的）也收進來 */
  const late = () => { const BN = D.BN || {}; for (const n in BN) { if (ID.NM[n]) continue; const b = BN[n], c = ID.CH[b] || (ID.CH[b] = { id: b, n, bust: b, names: [] }); if (!c.bust) c.bust = b; c.names.push(n); ID.NM[n] = b; } aka(); };
  window.addEventListener('load', () => { setTimeout(late, 600); setTimeout(late, 4000); });
  /* ---------- 台詞：編號 → 顯示名＋半身像 ---------- */
  const ASC = /^[a-z][a-z0-9_]*(\|.*)?$/;
  function one(L) { if (!L || typeof L !== 'object') return;
    let id = null, alias = null;
    if (L.c) id = L.c; else if (typeof L.who === 'string' && ASC.test(L.who)) { const k = L.who.split('|'); id = k[0]; alias = k[1] || null; } else if (L.who) id = ID.NM[L.who] || null;   /* 程式裡只寫名字的：查登記的編號 */
    if (id) { const c = ID.CH[id]; if (c) { L.c = id; if (alias || !L.who || ASC.test(L.who)) L.who = alias || c.n; if (!L.pid || L._f) { const f = ID.face(id); L.pid = f || undefined; L._f = 1; } } }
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
  const isObj = o => !!(o && !isPer(o) && (o.k || o.objd || o.img || o.anim || o.prop || o._dec || o.qsimg || o.qsdraw)); G.FN.isObj = isObj;   /* 03 drawWorld：大招壓黑時物件不畫 */   /* r3.843.0：任務現場擺的圖（qsimg）、拉緊的絲、站著的妖怪（qsdraw）也編號 */
  const clean = s => String(s || 'obj').replace(/^(img|hill|pr_[a-z]+):/, '').replace(/[^A-Za-z0-9_]/g, '_');
  const qkey = o => (o.pet ? 'pet_' + o.pet.type : String(o.qsimg || o.im || 'draw').replace(/^zs_/, '').replace(/^a_p_objs_|^a_/, '').replace(/_(webp|png)$/, ''));
  const okey = o => clean(o.k || o.objd || o.img || o.anim || (o.qsimg || o.qsdraw ? qkey(o) : o.key));
  function cidOf(o) { if (o.pid) return o.pid; const b = ID.ofN(o); if (b) return b; const u = (typeof o.u === 'string' ? o.u : null) || (typeof o.npc === 'string' ? o.npc : null) || (typeof o.anim === 'string' ? o.anim : null) || (o.un && o.un.key) || (o.u && o.u.key); if (u) return clean(String(u).replace(/^n_(t_)?/, '')); return clean(o.name); }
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
  (function hk() { if (!G.NPCLIFE || !G.NPCLIFE.step || !G.STORY || !G.STORY.onEnter) return G.WAIT(hk, 80);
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
    { const L = D.list[D.i]; if (L && L.who) { const id = ID.idOf(L), cs = D.castNow ? D.castNow() : null, side = cs && ['L', 'R'].find(s => cs[s] && cs[s].n === (L.c || L.who || (L.pid ? '#' + L.pid : null))), bk = side ? cs[side].f : null;
        tag('人物 ' + (id || '（無編號）') + '　半身像 ' + (bk ? bk.replace(/^bust_/, '') : '—'), G.LW / 2, (G.SAFE ? G.SAFE.t : 0) + 70, '#ffd98a'); } }
    ctx.restore(); }
  (function hd() { if (!G.UI || !G.UI.draw) return G.WAIT(hd, 60); const d0 = G.UI.draw; G.UI.draw = function () { const r = d0.apply(this, arguments); try { overlay(); } catch (e) {} return r; };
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
}));

/* ■ 204_yokai
 * 說明    : 妖怪編號系統（跟人物編號同一套用法）。
 *           1. 造型編號 Y001～Y100（＝重製企劃的序號）；換色／換武器版加 -2、-3…，例：Y001＝鬼（黃）、Y001-2＝綠鬼、Y013-s＝式神召喚的小紙人。
 *              X01＝沒有列在企劃裡的舊怪（赤鬼）；Y101＝輪入道（企劃外追加，第 2 批交）。
 *           2. 每種造型的分類：定位 role（群聚 swarm／雜兵 grunt／突擊 assault／遠程 ranged／術士 spirit／重甲 armor／巨體 giant）、
 *              體型 sz（S 小／M 中／L 大）、形態 form（人形／四足／浮空／飛行／長身／多足／器物）、
 *              出身 org（日本／神州大陸／歐美）、棲地 hab（山 森 水 海 野 鄉 城 墓 冥 天 雷 雪 卷 洋，冒險模式抽怪用）、批次 bt、新圖 art（1＝已換新版圖）。
 *           3. 查詢：YK.find('Y001'／'kioni'／'綠鬼'／'鬼') → 造型；YK.of('midorioni') → 該代號的資料（含編號、顯示名、分類）；
 *              YK.pool({ hab: '山', role: 'assault', sz: 'M', art: 1, org: '日本' }) → 符合條件的代號清單（冒險模式用）；
 *              YK.where('kioni') → 會出現在哪些地圖（讀地圖的 foes，自動）。
 *           4. 調整表 YK.OVR：用編號或代號蓋掉設定，例 YK.OVR['Y005'] = { role: 'spirit', h: 1.1 }、YK.OVR['kodama'] = { sk: { root: 90 } }。
 *              h＝身高（主角＝1）；sk＝技能參數（205_yskill 讀）。
 *           5. 測試選單：開關頁「顯示妖怪編號」（怪物頭上顯示編號）；地圖頁列出本圖妖怪與總表。
 * 依賴    : 03_actors（cls／ratio 讀 YK）、131_foes（FOES.CL 定位、EL 屬性）、202_ids（測試頁）、04_ui（G.UI.draw）、02_scene（toScreen）
 */
G.MOD(1890, '204_yokai', (function () {
  'use strict';
  const RN = { swarm: '群聚', grunt: '雜兵', assault: '突擊', ranged: '遠程', spirit: '術士', armor: '重甲', giant: '巨體' };
  const FN = { 人: '人形', 獸: '四足', 浮: '浮空', 飛: '飛行', 長: '長身', 蟲: '多足', 器: '器物' };
  /* 編號｜名稱｜定位｜體型｜形態｜棲地｜代號:換色名,…（第一個＝本體；沒有新圖的新增妖怪先預留代號） */
  const T = `
1|鬼|grunt|M|人|山|kioni:黃鬼,midorioni:綠鬼,yoioni:醉鬼,akaoni:赤鬼
2|鎧鬼|armor|M|人|山 城|kurooni:黑鎧鬼,shirooni:白鎧鬼,onihei:赤鎧鬼
3|提燈|swarm|S|器|鄉 墓|chochin:提燈,akachochin:赤提燈,onichochin:鬼提燈
4|唐傘|swarm|S|器|鄉|karakasa:唐傘,kinkasa:金唐傘
5|木魂|spirit|M|人|森|kodama:木魂
6|餓鬼|swarm|S|人|墓 冥|gaki:餓鬼
7|河童|assault|M|人|水|akakappa:赤河童,aokappa:青河童
8|狸|grunt|M|人|森 鄉|baketanuki:化狸,banditanuki:槍狸,chadanuki:刀狸
9|鬼女|assault|M|人|山|kijo:鬼女
10|怨靈|spirit|M|浮|墓|onryo:怨靈,aoonryo:青怨靈,chionryo:血怨靈
11|貓又|assault|M|獸|鄉 山|nekomata:貓又
12|妖狐|spirit|M|獸|森|yokyubi:妖狐
13|式神|spirit|M|人|城|shikigami:式神
14|狐火|swarm|S|浮|森|kitsunebi:狐火,kitsunebi_ao:青狐火
15|石狛犬|armor|M|獸|山|komaishi:石狛犬
16|火車|assault|M|獸|墓|kasha:火車
17|雷獸|assault|M|獸|雷 山|enemy_raiju:雷獸
18|影巫女|spirit|M|人|城|kagemiko:影巫女
19|熊鬼|armor|L|人|山|hoshikuma:星熊鬼,kanakuma:金熊鬼
20|雷神眾|assault|M|人|雷|oikazuchi:大雷,fushiikazuchi:伏雷,kuroikazuchi:黑雷,sakuikazuchi:拆雷,hoikazuchi:火雷,wakaikazuchi:若雷,naruikazuchi:鳴雷,tsuchiikazuchi:土雷
21|紫雷狼|assault|M|獸|雷|muraiju:紫雷狼
22|一目小僧|grunt|S|人|鄉|hitotsume:一目小僧
23|轆轤首|spirit|M|人|鄉|rokuro:轆轤首
24|一反木綿|assault|M|浮|天|ittan:一反木綿,ittan_hk:行列一反木綿
25|塗壁|giant|L|器|野|nurikabe:塗壁
26|絡新婦|spirit|L|蟲|森|jorogumo:絡新婦
27|蜘蛛|swarm|S|蟲|森|kogumo:赤斑蜘蛛,kumohei:白骨蜘蛛
28|產女|ranged|M|飛|天|ubume:產女
29|磯女|spirit|M|人|海|isoonna:磯女
30|人魚|ranged|M|長|海|enemy_ningyo:人魚
31|蛟|assault|L|長|水|mizuchi:蛟
32|海坊主|giant|L|人|海|umibozu:海坊主,oumibozu:大海坊主
33|鰐|assault|M|長|海|wani:鰐
34|醜女|assault|M|人|冥|shikome:醜女
35|骷髏兵|grunt|M|人|墓|skel:骷髏槍兵,skelgun:骷髏鐵砲,skelred:赤備骷髏
36|黃泉兵|armor|M|人|冥|yomigun:黃泉兵
37|長鼻天狗|spirit|M|人|山 天|aotengu:青天狗,kintengu:金天狗
38|烏天狗|assault|M|人|山 天|enemy_karasu:烏天狗,shirokarasu:白烏天狗,karasugun:烏天狗鐵砲
39|羽天狗|assault|M|人|天|tengu:羽天狗
40|雪女|spirit|M|人|雪|yukionna:雪女
41|鬼巫女|spirit|M|人|山|onimiko:鬼巫女
42|般若|assault|M|人|城|hannya:白般若,akahannya:赤般若
43|天邪鬼|grunt|M|人|鄉|amanojaku:天邪鬼
44|野槌|assault|M|長|野|nozuchi:野槌
45|竹精|swarm|M|人|森|bamboo:竹精
46|腐武者|grunt|M|人|墓|fuhai:腐武者
47|以津真天|ranged|M|飛|天|itsumade:以津真天
48|犬神|assault|M|獸|鄉|inugami:犬神
49|鵺|assault|L|獸|雷|nue:鵺
50|狒狒|giant|L|獸|山|hihi:狒狒
51|牛鬼|giant|L|蟲|海|ushioni:牛鬼
52|山姥|spirit|M|人|山|yamauba:山姥
53|山童|armor|M|人|山|yamawaro:山童
54|熊|assault|L|人|山|kumadoji:熊童子,torakuma:虎熊
55|無臉怪|assault|M|人|鄉|nopperabo:無臉怪（男）,nopperabo_f:無臉怪（女）
56|餓者髑髏|giant|L|人|墓|gashadokuro:餓者髑髏
57|見越入道|giant|M|人|鄉|mikoshi_nyudo:見越入道
58|二口女|assault|M|人|鄉|futakuchi_onna:二口女
59|骨女|grunt|M|人|墓|hone_onna:骨女
60|百目鬼|spirit|M|人|城|domeki:百目鬼
61|大百足|assault|L|蟲|山|omukade:大百足
62|子泣爺|spirit|S|人|野|konaki_jiji:子泣爺
63|砂婆|spirit|S|人|野|sunakake_baba:砂婆
64|釣瓶落|assault|M|器|森|tsurube_otoshi:釣瓶落
65|朧車|assault|L|器|城|oboroguruma:朧車,oboroguruma_hk:行列朧車
66|手長足長|swarm|M|人|海|tenaga_ashinaga:手長足長
67|濡女|assault|L|長|水|nure_onna:濡女
68|大蝦蟇|giant|L|獸|水|oogama:大蝦蟇
69|覺|assault|M|獸|山|satori:覺
70|鐵鼠|swarm|S|獸|鄉|tesso:鐵鼠
71|管狐|spirit|S|浮|森|kudagitsune:管狐
72|獏|spirit|M|獸|野|baku:獏
73|雪童子|swarm|S|人|雪|yuki_doji:雪童子
74|青行燈|spirit|M|人|鄉|aoandon:青行燈
75|窮奇|assault|L|獸|卷|qiongqi:窮奇
76|饕餮|giant|L|獸|卷|taotie:饕餮
77|檮杌|armor|L|獸|卷|taowu:檮杌
78|混沌|spirit|L|器|卷|hundun:混沌
79|旱魃|spirit|M|人|卷|hanba:旱魃
80|刑天|armor|L|人|卷|xingtian:刑天
81|狼人|assault|M|人|洋|werewolf:狼人
82|吸血鬼|spirit|M|人|洋|vampire:吸血鬼
83|哥布林|swarm|S|人|洋|goblin:哥布林
84|巨魔|giant|L|人|洋|troll:巨魔
85|蜥蜴人|assault|M|人|洋|lizardman:蜥蜴人
86|小惡魔|swarm|S|飛|洋|imp:小惡魔
87|石像鬼|armor|M|飛|洋|gargoyle:石像鬼
88|魔像|giant|L|人|洋|golem:魔像
89|樹人|giant|L|人|洋|treant:樹人
90|曼德拉草|swarm|S|人|洋|mandrake:曼德拉草
91|史萊姆|swarm|S|器|洋|slime:史萊姆
92|地獄犬|assault|M|獸|洋|hellhound:地獄犬
93|獅鷲|assault|L|飛|洋|griffin:獅鷲
94|鷹身女妖|ranged|M|飛|洋|harpy:鷹身女妖
95|雞蛇|spirit|M|獸|洋|cockatrice:雞蛇
96|米諾陶|giant|L|人|洋|minotaur:米諾陶
97|獨眼巨人|giant|L|人|洋|cyclops:獨眼巨人
98|蛇髮女妖|spirit|M|長|洋|gorgon:蛇髮女妖
99|無頭騎士|armor|L|獸|洋|dullahan:無頭騎士
100|報喪女妖|spirit|M|浮|洋|banshee:報喪女妖
101|輪入道|giant|L|器|城|wanyudo:輪入道,wanyudo_hk:行列輪入道
102|狂骨|assault|M|人|墓 鄉|kyokotsu:狂骨
103|琵琶牧牧|spirit|M|器|城 鄉|biwa_bokuboku:琵琶牧牧
104|舞首|spirit|M|浮|海|maikubi:舞首
105|一本踏鞴|giant|L|人|山|ippon_datara:一本踏鞴
106|瀬戸大將|armor|M|器|城 鄉|setotaisho:瀬戸大將
107|妖虎|assault|L|獸|山 森|yoko_tora:妖虎
108|狂豬|assault|M|獸|山 野|kyocho:狂豬
109|腐化足輕|grunt|M|人|海 野|fuka_ashigaru:腐化足輕
110|腐化僧兵|armor|M|人|山 野|fuka_sohei:腐化僧兵
111|腐化漁夫|ranged|M|人|海|fuka_ryoshi:腐化漁夫
112|腐化樵夫|grunt|M|人|森 山|fuka_kikori:腐化樵夫
113|腐化鍛冶|grunt|M|人|鄉 野|fuka_kaji:腐化鍛冶
114|狍鴞|giant|L|獸|山 野|sz_paoxiao:狍鴞
115|蠱雕|assault|L|飛|山 天|sz_gudiao:蠱雕
116|猙|assault|L|獸|山 野|sz_zheng:猙
117|朱厭|armor|L|人|山 森|sz_zhuyan:朱厭
118|夔|giant|L|獸|雷 海|sz_kui:夔
119|獓狠|giant|L|獸|山 野|sz_aoyin:獓狠
120|蜚|spirit|L|獸|野 鄉|sz_fei:蜚
121|畢方|ranged|L|飛|山 森|sz_bifang:畢方
122|窫窳|giant|L|獸|水 野|sz_yayu:窫窳
123|犀渠|armor|L|獸|山 野|sz_xiqu:犀渠
124|駮|assault|L|獸|山 野|sz_bo:駮
125|諸犍|assault|L|獸|山 野|sz_zhujian:諸犍
126|鳴蛇|ranged|L|飛|山|sz_mingshe:鳴蛇
127|肥遺|spirit|L|長|山|sz_feiyi:肥遺
128|猾褢|grunt|L|人|山|sz_huahuai:猾褢
129|并封|giant|L|獸|山|sz_bingfeng:并封
130|雪怪|giant|L|人|雪|sz_xueguai:雪怪
131|玃如|assault|L|獸|雪|sz_jueru:玃如
132|孟極|assault|L|獸|雪|sz_mengji:孟極
133|夫諸|spirit|L|獸|雪 水|sz_fuzhu:夫諸
134|梟陽|armor|L|人|森 山|sz_xiaoyang:梟陽
135|化蛇|spirit|L|獸|森 水|sz_huashe:化蛇
136|蝮虫|giant|L|長|森|sz_fuhui:蝮虫
137|屏蓬|giant|L|獸|森 山|sz_pingpeng:屏蓬
138|開明獸|giant|L|獸|天 山|sz_kaiming:開明獸,sz_kaiming_elite:開明獸・精英
139|陸吾|armor|L|獸|天 山|sz_luwu:陸吾,sz_luwu_elite:陸吾・精英
140|英招|assault|L|飛|天 山|sz_yingzhao:英招
141|土螻|assault|L|獸|天 山|sz_toulou:土螻
142|沙鬼刀兵|grunt|M|人|野|sz_shagui_blade:沙鬼刀兵
143|沙鬼弓兵|ranged|M|人|野|sz_shagui_bow:沙鬼弓兵
144|沙鬼騎兵|assault|L|長|野|sz_shagui_rider:沙鬼騎兵
145|大蚖|giant|L|長|野|sz_dayuan:大蚖,sz_dayuan_elite:大蚖・精英
146|蜃|spirit|L|長|野 水|sz_shen:蜃,sz_shen_elite:蜃・精英
147|九黎戰士|grunt|M|人|野 山|sz_jiuli:九黎戰士
148|銅頭鐵額|armor|L|人|野 山|sz_tongtou:銅頭鐵額,sz_tongtou_elite:銅頭鐵額・精英
149|飛廉|spirit|L|飛|野 山|sz_feilian:飛廉
150|鮫人|ranged|M|人|水 海|sz_jiaoren:鮫人
151|蛟|assault|L|長|水 海|sz_jiao:蛟
152|旋龜|armor|L|獸|水|sz_xuangui:旋龜
153|九鳳|spirit|L|飛|冥 天|sz_jiufeng:九鳳,sz_jiufeng_elite:九鳳・精英
154|天吳|giant|L|獸|冥 水|sz_tianwu:天吳
155|燭陰（幼）|spirit|L|長|冥|sz_zhuyin:燭陰（幼）
156|帝江之影|spirit|L|飛|冥|sz_dijiang:帝江之影
157|青銅機關衛士|armor|L|人|城 山|sz_jiguan_guard:青銅機關衛士,sz_jiguan_guard_elite:青銅機關衛士・精英,sz_jiguan_kogong:壺公寄身
158|泰坦眷屬・拳鬥|assault|L|人|冥|sz_titan_fist:泰坦眷屬・拳鬥,sz_titan_fist_elite:泰坦眷屬・拳鬥・精英
159|泰坦眷屬・投石|ranged|L|人|冥|sz_titan_sling:泰坦眷屬・投石,sz_titan_sling_elite:泰坦眷屬・投石・精英
160|泰坦眷屬・重盾|armor|L|人|冥|sz_titan_shield:泰坦眷屬・重盾,sz_titan_shield_elite:泰坦眷屬・重盾・精英
161|深淵爬行者|assault|L|蟲|冥|sz_abyss_crawler:深淵爬行者
162|深淵觸鬚|giant|L|長|冥|sz_abyss_tendril:深淵觸鬚
163|欽原|assault|L|飛|森 山|sz_qinyuan:欽原
164|魑魅|assault|L|人|野 山|sz_chimei:魑魅
165|雨師妾|spirit|L|浮|野 水|sz_yushiqie:雨師妾
166|冰蠶|giant|L|蟲|雪|sz_bingcan:冰蠶
167|魍魎|swarm|M|人|水 墓|sz_wangliang:魍魎
168|水虎|assault|L|獸|水|sz_shuihu:水虎
169|巴蛇|giant|L|長|森 山|sz_bashe:巴蛇
170|山𤢖|assault|L|人|森 山|sz_shansao:山𤢖`;   /* r3.804.0：巴蛇、山𤢖正式圖 */   /* r3.772.0：神州補件第二輪（SZV2_02：欽原、魑魅、雨師妾、冰蠶、魍魎、水虎） */   /* r3.769.0：神州補件（Y157～Y162）：機關城衛士、泰坦眷屬三種、深淵爬行者／觸鬚；精英與壺公寄身由戰鬥指定出場 */   /* r3.763.0：終章・神州大陸 山海經妖怪 SZ-1 通用 12 種（Y114～Y125）、SZ-2 天京山脈 4＋長白山 4（Y126～Y133）、SZ-3 神農架 4＋崑崙 4（Y134～Y141）、SZ-4 西北荒漠 5＋涿鹿 3（Y142～Y149）、SZ-5 醉仙湖 3＋妖界 4（Y150～Y156）；精英外觀＝換色版（-2） */
  /* 已換新版圖的造型（第 1 批）：體型由圖上身高換算（中型 392px＝主角 1；小型 ×1.4 放大才看得清楚） */
  const ART = {}; for (let i = 1; i <= 100; i++) ART[i] = i <= 20 ? 1 : i <= 40 ? 2 : i <= 60 ? 3 : i <= 80 ? 4 : 5; ART[101] = 2; for (let i = 102; i <= 113; i++) ART[i] = 6; for (let i = 114; i <= 170; i++) ART[i] = 7;   /* 值＝第幾批換的新圖；r3.745.0：第 6 批＝龍篇 Y102～Y113 */
  const SZK = G.DATA['204_yokai'].SZK || {}, szk = id => SZK[id.replace(/_elite$/, '')] || 1;   /* 終章的怪縮小（受擊、招式範圍、警戒圈、影子、血條都照 ratio 算，跟著一起縮） */
  const BODY = G.DATA['204_yokai'].BODY;   /* r3.769.0：Y157 衛士 1.6、泰坦眷屬 2.0、爬行者 1.2、觸鬚 2.0 */   /* r3.763.0：神州（body＝遊戲身高×392：交接圖下倍率 1.6～2.2） */   /* r3.745.0：龍篇（舞首含浮空、一本踏鞴大型畫布） */
  const YK = G.YK = { D: {}, I: {}, OVR: {}, show: false, ready: false, RN, FN };
  const org = n => (n >= 81 && n <= 100) || (n >= 158 && n <= 160) ? '歐美' : (n >= 75 && n <= 80) || (n >= 114 && n <= 199) ? '神州大陸' : '日本', bat = n => n <= 20 ? 1 : n <= 40 ? 2 : n <= 60 ? 3 : n <= 80 ? 4 : n <= 100 ? 5 : n === 101 ? 2 : n <= 113 ? 6 : n <= 199 ? 7 : 0;   /* Y101 輪入道：企劃外追加，跟第 2 批一起交；r3.832.0：Y158～Y160 泰坦眷屬＝希臘，歸南蠻 */
  for (const ln of T.trim().split('\n')) { const [no, n, role, sz, form, hab, ids] = ln.split('|'), num = /^\d+$/.test(no) ? +no : 0, code = num ? 'Y' + String(num).padStart(3, '0') : no;
    const d = YK.D[code] = { code, no: num, n, role, sz, form, hab: hab.split(' '), org: num ? org(num) : '日本', bt: bat(num), art: ART[num] || 0, body: BODY[num] || 0, ids: [] };
    ids.split(',').forEach((s, i) => { const [id, vn] = s.split(':'), c = i ? code + '-' + (i + 1) : code; d.ids.push(id); YK.I[id] = { id, code: c, n: vn || n, d, v: i }; }); }
  /* r3.763.0：神州精英外觀（交接另畫，已含 1.3 倍與暗色氣場）：身高照交接、不進抽怪池（由戰鬥指定出場） */
  for (const [id, h] of [['sz_kaiming_elite', 3.38], ['sz_luwu_elite', 3.38], ['sz_dayuan_elite', 3.64], ['sz_shen_elite', 3.12], ['sz_tongtou_elite', 2.6], ['sz_jiufeng_elite', 3.38], ['sz_jiguan_guard_elite', 2.08], ['sz_jiguan_kogong', 1.6], ['sz_titan_fist_elite', 2.6], ['sz_titan_sling_elite', 2.6], ['sz_titan_shield_elite', 2.6]]) if (YK.I[id]) { YK.I[id].h = h; YK.I[id].ea = 1; }
  YK.I.shikigami_doll = { id: 'shikigami_doll', code: 'Y013-s', n: '小紙人', d: YK.D.Y013, v: 's', summon: 1, h: 0.55, role: 'swarm' };
  YK.I.tesso_doll = { id: 'tesso_doll', code: 'Y070-s', n: '小鼠', d: YK.D.Y070, v: 's', summon: 1, h: 0.45, role: 'swarm' };   /* r3.324.0：鐵鼠召喚 */
  /* 名字索引（造型名、換色名都能找） */
  const NM = {}; for (const c in YK.D) NM[YK.D[c].n] = YK.D[c]; for (const id in YK.I) NM[YK.I[id].n] = NM[YK.I[id].n] || YK.I[id].d;
  const ov = (i, k) => { const a = YK.OVR[i.id], b = YK.OVR[i.code], c = YK.OVR[i.d.code]; return (a && a[k] !== undefined) ? a[k] : (b && b[k] !== undefined) ? b[k] : (c && c[k] !== undefined) ? c[k] : undefined; };
  YK.of = id => YK.I[id] || null;
  YK.find = q => { if (!q) return null; q = String(q).trim(); const c = q.toUpperCase().replace(/-.*$/, ''); return YK.D[c] || YK.D['Y' + c.replace(/^Y/, '').padStart(3, '0')] || (YK.I[q] && YK.I[q].d) || NM[q] || null; };
  YK.code = id => (YK.I[id] && YK.I[id].code) || '';
  YK.name = id => (YK.I[id] && YK.I[id].n) || '';
  YK.role = id => { const i = YK.I[id]; if (!i) return null; return ov(i, 'role') || i.role || i.d.role; };
  YK.isNew = id => { const i = YK.I[id]; return !!(i && (i.d.art || i.summon) && G.ENEMY_IDX && G.ENEMY_IDX[id] && G.ENEMY_IDX[id].y2); };
  /* 身高（主角＝1）：只管新版圖；舊圖回傳 0 → 03 照舊表 */
  YK.ratio = id => { const i = YK.I[id]; if (!i) return 0; const h = ov(i, 'h'); if (h) return h; if (!YK.isNew(id)) return 0; if (i.h) return +(i.h * szk(id)).toFixed(3); const d = i.d, vs = (G.ENEMY_IDX[id] && G.ENEMY_IDX[id].vs) || 1; return (d.sz === 'S' ? d.body / 392 * 1.4 : d.body / 392) * vs * szk(id); };   /* vs＝換色版的顯示倍率（大海坊主 ×1.25） */
  YK.cls = id => { const i = YK.I[id]; if (!i || !YK.isNew(id)) return null; const sz = ov(i, 'sz') || i.d.sz; return sz === 'S' ? '小' : sz === 'L' ? '大' : '人'; };
  YK.skill = id => { const i = YK.I[id]; return i ? ov(i, 'sk') : undefined; };
  YK.pool = (o) => { o = o || {}; const out = []; for (const id in YK.I) { const i = YK.I[id], d = i.d; if (i.summon) continue;
      if (i.ea) continue; if (o.hab && !d.hab.includes(o.hab)) continue; if (o.role && (YK.role(id) !== o.role)) continue; if (o.sz && d.sz !== o.sz) continue; if (o.org && d.org !== o.org) continue; if (o.bt && d.bt !== o.bt) continue;
      if (o.art && !YK.isNew(id)) continue; if (o.has !== false && !(G.ENEMY_IDX && G.ENEMY_IDX[id])) continue; if (o.base && i.v) continue;
      if ((d.no > 101 || /_hk$/.test(id)) && !dragonOpen()) continue; if (d.no >= 114 && !szOpen()) continue; out.push(id); } return out; };   /* r3.763.0：神州山海經妖怪：終章開放（旗標 sz_open）前不進抽怪池 */   /* r3.745.0：龍篇新怪與行列精英：守護之龍劇情結束前不進一般抽怪池 */
  const szOpen = () => { const f = G.SAVE && G.SAVE.data && G.SAVE.data.flags; return !!(f && f.sz_open); };
  const dragonOpen = () => { const f = G.SAVE && G.SAVE.data && G.SAVE.data.flags; return !!(f && f.dr_done); };
  YK.where = id => { const D = G.D && G.D.scenes, out = []; if (!D) return out; for (const k in D) if ((D[k].foesAll || D[k].foes || []).includes(id)) out.push(k); return out; };
  /* 定位：新版圖照企劃的定位（131 舊表、139 舊改分類之後才套，所以延後到地圖資料讀好） */
  function applyRole() { const F = G.FOES; if (!F || !F.CL) return false; for (const id in YK.I) { if (YK.isNew(id)) F.CL[id] = YK.role(id); const b = YK.I[id].d.ids[0]; if (F.EL && !F.EL[id] && F.EL[b]) F.EL[id] = F.EL[b]; } return true; }   /* 換色版沒寫屬性 → 跟本體 */
  YK.ready = true;
  (function h0() { if (!G.ENEMY_IDX || !G.FOES || !G.FOES.CL) return G.WAIT(h0, 50); applyRole(); })();
  (function hk() { if (!G.WORLD || !G.WORLD.ready || !G.ENEMY_IDX || !G.FOES || !G.FOES.CL) return G.WAIT(hk, 250); setTimeout(applyRole, 600); })();
  YK.applyRole = applyRole;
  /* 新增的換色版：本體出現的地圖也會出現（青狐火跟著狐火） */
  const ADDV = { kitsunebi: ['kitsunebi_ao'], nopperabo: ['nopperabo_f'] };
  /* 第 1～12 章野外、探索圖的出怪改由 139 的「出怪組合」決定；這裡只補其他地圖（副本等）的換色版 */
  (function hv() { const D = G.D && G.D.scenes; if (!G.WORLD || !G.WORLD.ready || !D) return G.WAIT(hv, 300); const meta = G.WORLD.meta || {};
    for (const id in D) for (const L of [D[id].foes, meta[id] && meta[id].foes]) { if (!L || /^(W_R|E)\d\d_/.test(id)) continue; for (const b in ADDV) if (L.includes(b)) for (const v of ADDV[b]) if (!L.includes(v)) L.push(v); } })();
  /* ---------- 顯示妖怪編號 ---------- */
  function tag(t, x, y) { const ctx = G.ctx; ctx.font = `700 10px ${G.FONT}`; const w = ctx.measureText(t).width + 8; ctx.fillStyle = 'rgba(10,12,16,.72)'; ctx.fillRect(x - w / 2, y - 7, w, 14); ctx.fillStyle = '#ffb49a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, x, y + 0.5); }
  function overlay() { if (!YK.show || G.mode !== 'play' || !G.SC.toScreen || !G.E) return; const ctx = G.ctx; ctx.save();
    for (const e of G.E) { if (!e || e.st === 'dead' || e.bb || e.boss) continue; const c = YK.code(e.type); if (!c) continue; const p = G.SC.overPt(e, G.HERO_H * (e.ratio || 1) * G.SC.depth(e.y) + 14); tag(c + ' ' + YK.name(e.type), p.x, p.y); }
    ctx.restore(); }
  (function hd() { if (!G.UI || !G.UI.draw) return G.WAIT(hd, 60); const d0 = G.UI.draw; G.UI.draw = function () { const r = d0.apply(this, arguments); try { overlay(); } catch (e) {} return r; }; })();
  /* ---------- 測試選單（掛在 202 的編號頁後面） ---------- */
  YK.page = function (k, u, btn) {
    if (k === 'tools') { u.grid([['顯示妖怪編號：' + (YK.show ? '開' : '關'), () => { YK.show = !YK.show; }, YK.show ? 'on' : 'test']], u.cols, ([n, f, kk], bx, by, bw) => btn(bx, by, bw, u.RH, n, f, kk)); return; }
    if (k === 'list') { const D = G.D.scenes[G.SC.id] || {}, here = (D.foes || []).filter(t => YK.I[t]);
      u.head('本圖妖怪');
      u.text(here.map(t => YK.code(t) + '＝' + YK.name(t)).join('、') || '無');
      u.head('妖怪總表（Y＝造型編號，-2 起＝換色／換武器；★＝已換新圖）');
      for (const r of Object.keys(RN)) { const L = Object.values(YK.D).filter(d => d.role === r && d.ids.some(id => G.ENEMY_IDX && G.ENEMY_IDX[id]));
        if (L.length) u.text(RN[r] + '：' + L.map(d => d.code + d.n + (d.art ? '★' : '')).join('、')); } } };
  (function hp() { const I = G.ID; if (!I || !I.page) return G.WAIT(hp, 100); const p0 = I.page; I.page = function (k, u, btn) { const r = p0.apply(this, arguments); try { YK.page(k, u, btn); } catch (e) {} return r; }; })();
}));

/* ■ 205_yskill
 * 說明    : 1. 技能：每種造型一招（企劃表的「技能」），播新圖的 skill／summon 動作，觸發格對齊判定，特效照 animation.json 的事件（位置、方向）。
 *              招式種類：melee 前方範圍（可多段）、spin／nova 自身周圍、beam 正前方直線、charge 衝刺（可留火）、proj 投射物、ground 目標腳下、
 *              blink 化煙瞬移到背後、grab 抱住吸血、summon 召喚、explode 自爆、stone 石化減傷、ward 同伴減傷結界。
 *              參數表 SK（以造型編號為鍵）；要改單一隻用 G.YK.OVR，例 G.YK.OVR.kodama = { sk: { root: 90 } }（只蓋寫到的欄位）。
 *           2. 普攻事件：影巫女擲符、式神紙刃在命中格飛出（純特效）。
 *           3. 特殊動作：鎧鬼正面受擊時播架擋；石狛犬石化時播石化循環；餓鬼抱住時播抱住循環。
 *           4. 小紙人（式神召喚）：最多同時 4 隻、10 秒後自己消散、不掉寶。
 *           ・效能：技能只在出手時建立物件；特效清單、投射物各一份，換圖清空；每隻怪每次只查一次參數表（快取在 e._ysk）。
 * 依賴    : 139_foeai（tryMove 呼叫 tryS；G.FOEAI.U 的 begin／finish／circ／lane／hurt…）、204_yokai（YK）、03_actors（drawOni 的 e.mv.an／e._an、e._sc）、12_anim（ANIM.draw）
 */
G.MOD(1900, '205_yskill', (function () {
  'use strict';
  const SC = G.SC, A = G.ANIM, TK = 1000 / 60, HH = G.FN.hh, S = G.FN.depth, rnd = G.FN.rnd;
  const U = () => G.FOEAI && G.FOEAI.U, YK = () => G.YK;
  /* 招式參數（距離、半徑以「主角身高」為單位；m＝攻擊倍率；cd＝冷卻格數；W＝起手格數；rng＝出招距離） */
  const SK = G.DATA['205_yskill'].SK;
  /* r3.574.0：北歐小怪（外傳 gd_）原本只有通用揮打，補每隻一招；efx＝命中瞬間播的特效（ELFX 表），沒有動畫事件 */
  const GD = G.DATA['205_yskill'].GD;
  const conf = e => { if (e._ysk !== undefined) return e._ysk; const Y = YK(); let c = null;
    const gb = String(e.type || '').replace(/^rg_/, 'gd_'); if (GD[gb]) return (e._ysk = Object.assign({ gd: 1 }, GD[gb]));   /* rg_＝諸神黃昏換色版 */
    if (Y && Y.isNew(e.type)) { const i = Y.of(e.type), b = i && !i.summon && SK[i.d.code]; if (b) c = Object.assign({}, b, Y.skill(e.type) || {}); }
    return (e._ysk = c); };
  /* ---------- 特效（新圖自帶，畫在同一張圖集裡） ---------- */
  const FXL = [], PRJ = [], ZN = [];
  const unitOf = e => G.enemyUnit && G.enemyUnit(e.type);
  const fxK = (e, u) => (e._sc || HH() * (e.ratio || 1) * S(e.y) / (u.vm || 140)) * (u.ps || 0.5) / 0.5;   /* 特效像素＝角色畫布像素（特效圖縮 0.5 存） */
  const sock = (e, d) => { const s = e._sc || 0.5; return [e.x + e.face * d[0] * s, e.y - d[1] * s]; };
  function fx(e, name, x, y, o) { const u = unitOf(e); if (!u || !u.fx || !u.fx[name]) return null; o = o || {}; const r = u.fx[name];
    if (ELFX.on && ELFX.R[name] && ELFX.go(e, name, x, y, o, o.life || Math.ceil(A.dur(r) / TK))) return null;   /* r3.569.0：法術系改零件組合 */
    const it = { e, u, r, x, y, t: 0, sc: fxK(e, u) * (o.k || 1), flip: o.flip !== undefined ? o.flip : e.face < 0, at: o.at, body: o.body, life: o.life || Math.ceil(A.dur(r) / TK), loop: o.loop, a: o.a === undefined ? 1 : o.a };
    FXL.push(it); return it; }
  function drawFx(it) { const fr = it.loop ? A.frameAt({ f: it.r.f, loop: true }, it.t * TK) : A.frameAt(it.r, it.t * TK), p = it.at ? it.at() : [it.x, it.y]; if (!p) return;
    const a = it.a * Math.min(1, (it.life - it.t) / 6); A.draw(it.u, fr, p[0], p[1], it.sc, it.flip, a); }
  /* ---------- r3.569.0：法術系特效＝零件組合（同野太刀地上火：單張零件上色、加亮混合、範圍內陸續冒出大小不一的零件） ----------
   * 零件來自 304 的元件圖（nd_*／ng_*／tp_*／ym_*／el_atlas）；顏色依屬性；R 表＝招式名 → { k 組法, p 屬性, r 半徑（身高）}
   * 效能：畫面零件超過 CAP 就少冒、離主角太遠不畫；每次只排一個 KF 計時器。 */
  const ELFX = (function () {
    const PAL = G.DATA['205_yskill'].PAL;
    /* 招式名 → 組法。stamp＝單格圖（im 依序播，dt 格距）；g＝貼地；fx＝往前偏移（命中半徑倍數）；w＝寬度（命中半徑倍數）；pt＝附加粒子 */
    const R = G.DATA['205_yskill'].R;   /* r3.748.0：赤糸威大鎧的反彈（紅光回擊） */   /* 樹根（root_snare／roots）：舊圖的根圈比零件組合清楚，維持舊圖 */
    /* 體型級距（只放大特效，不改判定）：一般／精英／頭目 */
    const TIER = { n: 1, e: 1.15, b: 1.4 }, tierOf = e => e.boss ? 'b' : e.elite ? 'e' : 'n';
    /* r3.599.0：特效與招式範圍倍率＝畫面上的實際身高 ÷ 主角身高（1.1）。原本用受擊體型 e.ratio、又鎖 2 倍 → 獨眼巨人畫面 2.8 身高、特效只有 1.6 倍。
     * 超大型另設上限（太大會蓋滿整個畫面）：塔羅斯 4.0、克里特公牛 2.6、蘇爾特／獨眼巨人 2.5、穆斯貝爾 2.4、拉米亞／戈爾貢三姊妹 2.2 */
    const RKT = { ol_talos: 4.0, ol_cretan_bull: 2.6, gd_surtr: 2.5, ol_cyclops: 2.5, gd_muspell: 2.4, ol_lamia: 2.2, ol_gorgon_sisters: 2.2 }, VHC = {};
    const vh0 = ty => { if (ty in VHC) return VHC[ty]; const u = G.enemyUnit && G.enemyUnit(ty); if (!u || !u.act) return 0; const r = u.act.idle || u.act.walk || Object.values(u.act)[0]; if (!r) return 0; const hs = r.f.map(f => f[5] * (f[8] || 1)).sort((a, b) => a - b); return (VHC[ty] = hs[hs.length >> 1] / (u.vm || u.refE || 140)); };
    const RK = G.FOERK = e => { if (!e || e.bb || e.boss || !e.type) return 1; const v = vh0(e.type); const vis = v ? v * (e.ratio || 1) * (G.EDK ? G.EDK(e) : 1) / 1.1 : (e.ratio || 1); const r0 = e.r0 || e.ratio || 1, cap = RKT[e.type] ? RKT[e.type] * (e.ratio || 1) / r0 : 2.2; return Math.max(1, Math.min(cap, vis)); };
    const SF = () => G.SLASHFX, KF = () => G.KF, rnd2 = rnd, TAU = Math.PI * 2;
    const ok = () => { const F = SF(); return F && F.ready && F.ready() && F.RS && F.addIm && KF() && KF().add; };
    const busy = () => { const n = SF().n; return n.imp + n.pt; }, CAP = 260;
    /* 零件圖：a/p/ep/*.webp，用到才載入（開機 4 秒後先載表上有的） */
    const EP = {}, EPI = {}; function ep(n) { if (EP[n] === 2) return true; if (EP[n]) return false; EP[n] = 1; const im = new Image(); im.onload = () => { const F = SF(); if (F && F.addIm) { F.addIm('ep_' + n, im); EPI[n] = im; EP[n] = 2; } else EP[n] = 0; }; im.onerror = () => { EP[n] = 3; }; im.src = 'a/p/ep/' + n + '.webp'; return false; }
    const PRE = ['P1_1', 'P1_2', 'P1_3', 'P1_5', 'P1_6', 'P1_9', 'P2_1', 'P2_3', 'P2_4', 'P2_5', 'P2_7', 'P3_1', 'P3_2', 'P3_3', 'P3_9', 'P4_3', 'P4_7', 'P4_8', 'P4_9', 'MA1', 'MA2', 'WA4', 'WI2', 'IC3', 'IC7', 'CL1', 'CL2', 'CL5', 'CL8', 'SL1', 'SL2', 'SL4', 'SL9', 'TH1', 'TH2', 'IM1', 'IM5'];   /* 後 12 個＝普攻用 */
    setTimeout(function pre() { if (!SF() || !SF().addIm) return G.WAIT(pre, 500); const s = new Set(PRE); for (const k in R) if (R[k].im) R[k].im.forEach(n => s.add(n)); for (const n of s) ep(n); }, 4000);
    const sc = (img, px, y) => px / Math.max(1, SF().imW(img) * SF().uAt(y));
    function rs(img, x, y, px, o) { if (busy() > CAP + (o && o.pri ? 420 : 80)) return;   /* pri＝操作中武將的招：場面再亂也要看得到 */ SF().RS(img, x, y, Object.assign({ s: sc(img, px, y), ink: 0 }, o)); }
    function part(n, x, y, px, o) { if (!ep(n)) return false; rs('ep_' + n, x, y, px, o); return true; }
    const hOf = (n, px) => SF().imH('ep_' + n) / Math.max(1, SF().imW('ep_' + n)) * px;
    function later(n, fn) { if (n <= 0) return fn(); let done = 0; KF().add(n + 2, 'o', (ctx, u) => { if (!done && u >= n) { done = 1; fn(); } }); }
    /* 零件 */
    function flame(x, y, w, P, life, t0, ink) { const h = SF().imH('nd_flame') * sc('nd_flame', w, y) * SF().uAt(y), fl = Math.random() < 0.5; life = life || rnd2(420, 620);
      rs('nd_flame', x, y - h * 0.42, w, { life, t: t0 || 0, col: P[0], mode: 'lighter', a: 0.95, ink: ink === undefined ? 0.2 : ink, rise: 10, grow: 0.15, fl, fi: 0.15 });
      rs('nd_flame', x, y - h * 0.3, w * 0.62, { life: life * 0.8, t: (t0 || 0) - 40, col: P[1], mode: 'lighter', a: 0.85, rise: 14, grow: 0.1, fl: !fl, fi: 0.2 }); }
    function wisp(x, y, w, P, life, rise) { rs('nd_wisp', x, y - w * 0.4, w, { life: life || rnd2(420, 620), col: P[0], mode: 'lighter', a: 0.85, rise: rise === undefined ? 26 : rise, grow: 0.3, fl: Math.random() < 0.5, fi: 0.2 }); }
    /* 魂火：P2-1，沒載到用 wisp */
    function soul(x, y, w, P, life, rise) { const h = hOf('P2_1', w); if (!part('P2_1', x, y - h * 0.45, w, { life: life || rnd2(450, 650), col: P[0], mode: 'lighter', a: 0.95, rise: rise === undefined ? 30 : rise, grow: 0.12, fl: Math.random() < 0.5, fi: 0.18 })) return wisp(x, y, w, P, life, rise);
      part('P2_1', x, y - h * 0.38, w * 0.55, { life: (life || 520) * 0.8, t: -30, col: P[1], mode: 'lighter', a: 0.8, rise: (rise === undefined ? 30 : rise) + 6, fi: 0.2 }); }
    function smoke(x, y, k, s, P) { rs('nd_smoke', x, y - 0.5 * k * s, 1.6 * k * s, { life: 1000, t: -100, col: P[2], mode: 'source-over', a: 0.38, rise: 30, grow: 0.45, fl: Math.random() < 0.5, fi: 0.25 }); }
    function mist(x, y, k, s, P) { if (part('P3_9', x, y - 0.35 * k * s, 1.2 * k * s, { life: rnd2(700, 1000), col: P[0], mode: 'lighter', a: 0.35, rise: 14, grow: 0.5, fl: Math.random() < 0.5, fi: 0.3 })) return;
      rs(Math.random() < 0.5 ? 'tp_A2' : 'tp_E1', x, y - 0.35 * k * s, 1.3 * k * s, { life: rnd2(700, 1000), col: P[0], mode: 'lighter', a: 0.32, rise: 14, grow: 0.5, fl: Math.random() < 0.5, fi: 0.3 }); }
    function scorch(x, y, k, s, P, life, glow) { rs('nd_scorch', x, y - 0.05 * k, 1.8 * k * s, { sy: 0.45, life: life || 1600, col: glow ? P[0] : P[2], mode: glow ? 'lighter' : 'source-over', a: glow ? 0.6 : 0.5, fi: 0.08, fp: 3 }); }
    function ring(x, y, k, R, P, life, t0, img) { img = img || 'ym_E1'; rs(img, x, y, 2 * R * k * 0.55, { sy: 0.4, life: life || 420, t: t0 || 0, col: P[0], mode: 'lighter', a: 0.9, grow: 0.9, fi: 0.1, fp: 2 }); }
    function star(x, y, w, P, life) { rs('tp_B1', x, y, w, { life: life || 200, col: P[1], mode: 'lighter', a: 1, grow: 0.6, rot: rnd2(-0.3, 0.3), fi: 0.05 }); }
    function pt(key, x, y, k, n, o) { if (busy() > CAP) return; for (let j = 0; j < n; j++) { const a = -Math.PI / 2 + rnd2(-1.1, 1.1), v = rnd2(1.5, (o && o.sp) || 4) * k / 100; SF().sprP(key, x + rnd2(-0.3, 0.3) * k * ((o && o.rx) || 1), y - rnd2(0, 0.3) * k, Math.cos(a) * v, Math.sin(a) * v, Object.assign({ big: rnd2(0.7, 1.3) }, o && o.po)); } }
    const sparkKey = p => p === 'fire' ? 'fire_ember' : p === 'thunder' ? 'thunder_spark' : p === 'water' ? 'water_drop' : p === 'ice' ? 'ice_snow' : p === 'wind' ? 'wind_leaf' : null;
    const PTK = { dust: 'wind_dust', leaf: 'wind_leaf', ember: 'fire_ember', drop: 'water_drop', spark: 'thunder_spark' };
    /* r3.572.0：物理招式／普攻配色：有屬性照屬性，沒屬性照攻擊類型；中心色＝主色混白（不用純白）；底下墊深色墨底 */
    const ELP = { fire: 'fire', ice: 'ice', water: 'water', thunder: 'thunder', wind: 'wind', holy: 'holy', dark: 'curse' };
    const CLP = { claw: ['#c0322a', '#ffb8a0', '#2a0806'], cut: ['#6f8fbe', '#d6e2f4', '#121826'], arc: ['#6f8fbe', '#d6e2f4', '#121826'], blunt: ['#c49a5a', '#f0d9ad', '#2e2010'], thrust: ['#7f93ad', '#cdd8e6', '#161b22'] };
    const MIXC = new Map(); function mix(a, b, t) { const key = a + b + t; let r = MIXC.get(key); if (r) return r; const h = c => [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16)), A1 = h(a), B1 = h(b); r = '#' + A1.map((v, i) => Math.round(v + (B1[i] - v) * t).toString(16).padStart(2, '0')).join(''); MIXC.set(key, r); return r; }
    function palOf(e, cls, P0) { const el = G.FOES && G.FOES.EL && G.FOES.EL[e.type], p = (el && PAL[ELP[el]]) || CLP[cls] || P0; return [p[0], mix(p[0], '#ffffff', 0.5), p[2]]; }
    const PCLS = { steel: 'cut', claw: 'claw', earth: 'blunt' };
    /* 三層：墨底（實色、略大）→ 主色光暈 → 淡色核心 */
    function inked(n, x, y, w, o, P, A) { part(n, x, y, w * 1.1, Object.assign({}, o, { col: P[2], mode: 'source-over', a: 0.42 * A, grow: 0.12 })); part(n, x, y, w * 1.05, Object.assign({}, o, { col: P[0], a: 0.8 * A, grow: 0.22 })); part(n, x, y, w, Object.assign({}, o, { col: P[1], a: 0.9 * A, grow: 0.1, sx0: 0.7, sx1: 1.05 })); }
    function loop(T, n0, n1, f) { let nx = 0; KF().add(T + 2, 'g', (ctx, u) => { if (u >= nx && u < T - 8) { nx = u + rnd2(n0, n1); if (busy() < CAP) f(u); } }); }
    function inEl(x, y, R, k) { const a = rnd2(0, TAU), r = Math.sqrt(Math.random()) * R * k; return [x + Math.cos(a) * r, y + Math.sin(a) * r * 0.35]; }
    /* 組法（x,y：放的位置；gy：地面；k：身高像素×級距；R：命中半徑（身高）） */
    const KIND = {
      stamp(e, c, P, x, y, k, life, gy, R) { const f = e.face || 1, w = (c.w || 2) * R * k, px = x + (c.fx || 0) * f * R * k;
        P = PCLS[c.p] ? palOf(e, PCLS[c.p], P) : [P[0], mix(P[0], '#ffffff', 0.45), P[2]];   /* 物理招式照敵人屬性／類型上色；法術用自己色系，中心都不用純白 */
        c.im.forEach((n, i) => later(i * (c.dt || 6), () => { const h = hOf(n, w), py = c.g ? gy - (c.lift || 0) * h : y, o = { f, life: c.life || 300, mode: 'lighter', fi: 0.06, fp: 2, sy: c.sy || 1, spin: c.spin || 0 };
          inked(n, px, py, w, o, P, c.a || 1); }));
        if (c.pt === 'chips') { if (G.VX && G.VX.debris2) G.VX.debris2({ x: px, y: gy, n: 6, spd: 1.1, up: 1.4 }); }
        else if (PTK[c.pt]) pt(PTK[c.pt], px, gy, k, c.pt === 'dust' ? 5 : 7, { sp: 5, rx: R }); },
      field(e, c, P, x, y, k, life, gy, R) { scorch(x, y, k, Math.min(1.6, 0.5 + R * 0.5), P, (life + 40) * TK);
        loop(life, 5, 9, () => { const [px, py] = inEl(x, y, R * 0.85, k); flame(px, py, k * rnd2(0.45, 0.85) * Math.min(1.3, 0.6 + R * 0.35), P); if (Math.random() < 0.5) pt('fire_ember', px, py, k, 2, { sp: 3 }); });
        loop(life, 24, 30, () => smoke(x + rnd2(-0.5, 0.5) * R * k, y, k, 0.6 + R * 0.2, P)); },
      nova(e, c, P, x, y, k, life, gy, R) { const F = !c.fl && P === PAL.fire; ring(x, y, k, R * 1.2, P, 420); star(x, y - 0.5 * k, 1.2 * k, P); scorch(x, y, k, R, P, 1400);
        if (F) { flame(x, y, 1.4 * k * R, P, 560); flame(x + rnd2(-0.3, 0.3) * k, y + 0.05 * k, 1.0 * k * R, P, 480, -70); } else soul(x, y, 1.2 * k * R, P, 600, 20);
        rs('nd_spark', x, y - 0.6 * k, 1.3 * k * R, { life: 600, t: -60, col: P[1], mode: 'lighter', a: 1, rise: 26, grow: 0.4 });
        for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, px = x + Math.cos(a) * R * 0.8 * k, py = y + Math.sin(a) * R * 0.3 * k; F ? flame(px, py, k * rnd2(0.55, 0.9), P, rnd2(380, 560), -i * 18) : soul(px, py, k * rnd2(0.4, 0.6), P, rnd2(450, 650), 30); }
        if (sparkKey(c.p)) pt(sparkKey(c.p), x, y, k, 8, { sp: 6, rx: R }); smoke(x, y, k, 0.8, P); },
      breath(e, c, P, x, y, k, life, gy, R) { const f = e.face || 1, L = R; loop(Math.max(45, life), 2, 4, () => { for (let n = 0; n < 2; n++) { const q = Math.random(), d = (0.15 + q * 0.85) * L * k, px = x + f * d, py = y + rnd2(-0.12, 0.12) * k * (0.4 + q), w = k * (0.35 + q * (c.thin ? 0.4 : 0.75));
          if (c.mist) { mist(px, gy, k, 0.4 + q * 0.6, P); if (Math.random() < 0.4) part(Math.random() < 0.5 ? 'P3_1' : 'P3_2', px, py + 0.2 * k, w * 0.35, { life: 420, col: P[0], mode: 'lighter', a: 0.8, rise: 18, fi: 0.2 }); }
          else if (c.soul) soul(px, py + w * 0.35, w * 0.7, P, rnd2(260, 380), 6);
          else if (c.p === 'fire') flame(px, py + w * 0.35, w, P, rnd2(260, 380), 0, 0);
          else wisp(px, py + w * 0.3, w, P, rnd2(260, 380), 4);
          if (c.drops) SF().sprP('water_drop', px, py, f * rnd2(2, 5) * k / 100, rnd2(-2, 0) * k / 100, { big: rnd2(0.6, 1.1) });
          if (c.snow) SF().sprP('ice_snow', px, py, f * rnd2(1, 3) * k / 100, rnd2(-1, 1) * k / 100, { big: rnd2(0.5, 1) }); } });
        if (c.drops) part('P3_5', x + f * 0.5 * L * k, y, L * k, { f, life: Math.max(300, life * TK), col: P[0], mode: 'lighter', a: 0.8, grow: 0.15, sx0: 0.4, sx1: 1, fi: 0.1, ax: 0.5 }); },
      cry(e, c, P, x, y, k, life, gy, R) { 
        for (let i = 0; i < 3; i++) for (const d of [1, -1]) if (!part('P2_7', x + d * (0.3 + i * 0.25) * R * k, y, R * k * (0.35 + i * 0.12), { f: d, life: 480, t: -i * 110, col: i ? P[0] : P[1], mode: 'lighter', a: 0.9, grow: 0.6, fi: 0.08, fp: 2 }))
          rs('tp_A3', x, y, R * k * (0.7 + i * 0.25), { life: 460, t: -i * 110, col: i ? P[0] : P[1], mode: 'lighter', a: 0.85, grow: 1.2, sy: 0.9, fi: 0.08, fp: 2 });
        for (let i = 0; i < 6; i++) { const a = rnd2(0, TAU); soul(x + Math.cos(a) * 0.6 * k, y + Math.sin(a) * 0.3 * k + 0.3 * k, k * rnd2(0.25, 0.4), P, rnd2(500, 750), 40); } },
      sigil(e, c, P, x, y, k, life, gy, R) { const L = Math.max(60, life), w = 2.2 * R * k;
        if (!part('P2_4', x, y, w, { sy: 0.42, life: L * TK, col: P[0], mode: 'lighter', a: 0.95, spin: 0.002, grow: 0.08, fi: 0.12 })) ring(x, y, k, R, P, L * TK, 0, 'ng_B2');
        part('P2_5', x, y - 0.9 * k, 0.7 * k, { life: L * TK, col: P[1], mode: 'lighter', a: 0.9, rise: 20, fi: 0.15 });
        for (let i = 0; i < 3; i++) later(6 + i * 8, () => { const [px, py] = inEl(x, y, R * 0.6, k); part('P2_3', px, py - 0.35 * k, 0.7 * k, { life: 520, col: P[0], mode: 'lighter', a: 0.85, rise: 24, sx0: 0.6, sx1: 1, fi: 0.15 }); });
        loop(L, 5, 9, () => { const [px, py] = inEl(x, y, R * 0.8, k); soul(px, py, k * rnd2(0.25, 0.4), P, rnd2(450, 650), 40); }); },
      pool(e, c, P, x, y, k, life, gy, R) { const L = Math.max(60, life);
        if (c.p === 'ice') { part('IC7', x, y, 2.3 * R * k, { sy: 0.5, life: (L + 40) * TK, col: P[0], mode: 'lighter', a: 0.8, fi: 0.08 }); if (c.shard) later(2, () => { const w = 2 * R * k; part('IC3', x, y - hOf('IC3', w) * 0.35, w, { life: 900, col: P[1], mode: 'lighter', a: 1, sx0: 0.85, sx1: 1, grow: 0.05, fi: 0.06 }); }); }
        else if (!part('P3_3', x, y, 2.2 * R * k, { sy: 0.55, life: (L + 40) * TK, col: P[0], mode: 'lighter', a: 0.7, grow: 0.1, fi: 0.1 })) scorch(x, y, k, R * 1.1, P, (L + 40) * TK, 1);
        scorch(x, y, k, R * 1.2, P, (L + 40) * TK);
        loop(L, 5, 9, () => { const [px, py] = inEl(x, y, R * 0.85, k); if (c.p === 'fire') flame(px, py, k * rnd2(0.3, 0.55), P); else if (c.p === 'ice') SF().sprP('ice_snow', px, py - 0.2 * k, 0, -0.5 * k / 100, { big: rnd2(0.5, 1) });
          else if (!part(Math.random() < 0.6 ? 'P3_1' : 'P3_2', px, py - 0.1 * k, k * rnd2(0.12, 0.25), { life: rnd2(450, 650), col: P[1], mode: 'lighter', a: 0.85, rise: 24, grow: 0.25, fi: 0.2 })) wisp(px, py, k * rnd2(0.35, 0.55), P, rnd2(450, 650), 26); });
        loop(L, 30, 40, () => mist(x + rnd2(-0.4, 0.4) * R * k, y, k, 0.5 + R * 0.3, P)); },
      strike(e, c, P, x, y, k, life, gy, R) { const H = 3.4 * k;
        const bolt = (n, dx, a, lf) => { const w = H * SF().imW('ep_' + n) / Math.max(1, SF().imH('ep_' + n)); part(n, x + dx, y - H / 2, w, { life: lf, col: P[0], mode: 'lighter', a: a * 0.8, fi: 0.02, fp: 2, sy: 1, fl: Math.random() < 0.5 }); part(n, x + dx, y - H / 2, w * 0.7, { life: lf * 0.8, col: P[1], mode: 'lighter', a, fi: 0.02, fp: 2 }); };
        if (!ep('P1_1')) return false;
        ring(x, y, k, R, P, 300); bolt('P1_1', 0, 1, 260); rs('fx_soft', x, y - 0.9 * k, 1.2 * k, { sy: 1.6, life: 380, col: P[0], mode: 'lighter', a: 0.45, fi: 0.03 });
        part('P1_3', x, y - 0.1 * k, 2.2 * R * k + 0.6 * k, { sy: 0.7, life: 360, col: P[1], mode: 'lighter', a: 1, grow: 0.3, fi: 0.04 });
        later(4, () => bolt('P1_2', rnd2(-0.25, 0.25) * k, 0.9, 200)); later(9, () => bolt('P1_1', rnd2(-0.12, 0.12) * k, 0.8, 180));
        part('P1_9', x, y, 2.4 * R * k, { sy: 0.5, life: 900, col: P[0], mode: 'lighter', a: 0.8, fi: 0.05, fp: 2 }); scorch(x, y, k, R * 1.2, P, 1200);
        pt('thunder_spark', x, y, k, 10, { sp: 8, rx: R }); return true; },
      cloud(e, c, P, x, y, k, life, gy, R) { const w = 2.4 * R * k; part('P1_6', x, y - 2.6 * k, w, { life: Math.max(900, life * TK), col: P[2] === '#262040' ? '#8a80b0' : P[0], mode: 'lighter', a: 0.7, grow: 0.15, fi: 0.15 });
        loop(Math.max(40, life), 8, 14, () => part('P1_5', x + rnd2(-0.6, 0.6) * w * 0.5, y - 2.6 * k + rnd2(-0.2, 0.2) * k, 0.5 * k, { life: 200, col: P[1], mode: 'lighter', a: 1, fi: 0.05 })); },
      spout(e, c, P, x, y, k, life, gy, R) { const L = Math.max(30, life), n = c.p === 'water' ? 'WA4' : 'WI2', w = 1.6 * R * k;
        if (!part(n, x, y - hOf(n, w) * 0.45, w, { life: L * TK, col: P[0], mode: 'lighter', a: 0.85, grow: 0.15, sx0: 0.6, sx1: 1, fi: 0.15 })) rs('ng_B3', x, y - 0.5 * k, w, { life: L * TK, col: P[0], mode: 'lighter', a: 0.75, spin: 0.012, sy: 0.6, grow: 0.3, fi: 0.15 });
        loop(L, 4, 7, () => { const a = rnd2(0, TAU); SF().sprP(c.p === 'water' ? 'water_drop' : 'wind_leaf', x + Math.cos(a) * R * 0.6 * k, y - rnd2(0.1, 1) * k, -Math.sin(a) * 3 * k / 100, -rnd2(1, 3) * k / 100, { big: rnd2(0.6, 1.2) }); });
        if (c.p === 'wind') loop(L, 10, 16, () => SF().sprP('wind_dust', x + rnd2(-0.5, 0.5) * R * k, y, rnd2(-1, 1) * k / 100, -0.5 * k / 100, {})); },
      heal(e, c, P, x, y, k, life, gy, R) { const L = Math.max(50, life); ring(x, y, k, R, P, 600);
        if (c.dome) part('MA1', x, y - 0.55 * R * k, 2.1 * R * k, { life: Math.max(800, L * TK), col: P[0], mode: 'lighter', a: 0.55, grow: 0.06, sx0: 0.8, sx1: 1, fi: 0.15 });
        else part('P4_7', x, y - 1.1 * k, Math.min(1.2, 0.6 * R) * k, { sy: 1.5, life: Math.max(700, L * TK), col: P[0], mode: 'lighter', a: 0.5, grow: 0.1, fi: 0.15 });
        loop(L, 3, 6, () => { const [px, py] = inEl(x, y, R * 0.8, k); if (!part('P4_8', px, py - 0.3 * k, k * rnd2(0.18, 0.3), { life: rnd2(550, 750), col: Math.random() < 0.5 ? P[0] : P[1], mode: 'lighter', a: 0.95, rise: 70, fi: 0.2 }))
          rs('nd_spark', px, py - 0.3 * k, k * rnd2(0.4, 0.6), { life: rnd2(550, 750), col: P[0], mode: 'lighter', a: 0.95, rise: 70, grow: 0.2, fi: 0.2 }); }); },
      /* 寬帶吐息：o.f 方向、o.L 長度、o.W0→o.W1 起點→末端寬度（身高）、o.my 嘴的高度（前 1/4 段從嘴往帶子中線彎過去）、o.adv 噴到最遠要幾格 */
      band(e, c, P, x, y, k, life, gy, R, o) { o = o || {}; const f = o.f || e.face || 1, L = (o.L || 8) * k, W0 = (o.W0 || 2) * k, W1 = (o.W1 || o.W0 || 2) * k, my = o.my === undefined ? y : o.my, adv = o.adv || 14, T = Math.max(30, life);
        const at = q => { const d = q * L, bend = Math.min(1, q * 4), half = 0.5 * (W0 + (W1 - W0) * q) * (0.35 + 0.65 * bend); return [x + f * d, my + (y - my) * bend, half]; };
        loop(T, 1, 1, u => { const front = Math.min(1, (u + 1) / adv), rq = () => Math.max(Math.random(), Math.random() * 0.6) * front;   /* 前段密、尾段疏 */
          for (let n = 0; n < 2; n++) { const q = rq(), [px, cy, half] = at(q); rs('fx_soft', px, cy + rnd2(-0.6, 0.6) * half, k * rnd2(1.6, 2.4) * (0.8 + q * 0.6), { sy: 0.55, life: rnd2(380, 520), col: P[0], mode: 'lighter', a: 0.5, grow: 0.35, fi: 0.2 }); }
          for (let n = 0; n < 3; n++) { const q = rq(), [px, cy, half] = at(q), py = cy + rnd2(-1, 1) * half * 0.85, w = k * rnd2(0.7, 1.2) * (0.8 + q * 0.6);
            if (c.soul) soul(px, py, w * 0.8, P, rnd2(340, 480), 12); else wisp(px, py, w, P, rnd2(320, 460), 10);
            if (Math.random() < 0.35) rs('nd_spark', px, py - 0.25 * k, w * 0.9, { life: 380, col: P[1], mode: 'lighter', a: 0.95, rise: 22, grow: 0.3, fi: 0.2 }); }
          if (u % 3 === 0) { const [px, cy, half] = at(rq()); mist(px, cy + rnd2(-0.5, 0.5) * half, k, 1.3, P); }
          if (u % 6 === 0) { const [px, cy, half] = at(0.2 + Math.random() * 0.8 * front); scorch(px, cy + rnd2(-0.4, 0.4) * half, k, 1.3, P, 1600, c.p === 'holy'); }
          if (u % 3 === 0) pt(c.p === 'holy' ? 'fire_ember' : 'thunder_spark', at(front)[0], at(front)[1], k, 3, { sp: 5, rx: 1.5 }); }); },
      glint(e, c, P, x, y, k, life, gy, R) { star(x, y, R * k, P, 220); rs('nd_spark', x, y, R * k * 1.2, { life: 300, col: P[1], mode: 'lighter', a: 1, grow: 0.5, fi: 0.1 }); },
      trail(e, c, P, x, y, k, life, gy, R) { wisp(x, y + R * k * 0.3, R * k, P, rnd2(170, 240), 0); if (Math.random() < 0.4) rs('nd_spark', x, y, R * k * 0.8, { life: 220, col: P[1], mode: 'lighter', a: 0.9, grow: 0.2, fi: 0.15 }); },
      roots(e, c, P, x, y, k, life, gy, R) { scorch(x, y, k, R * 1.3, P, 1400); for (let i = 0; i < 7; i++) later(i * 3, () => { const a = i / 7 * TAU + rnd2(-0.3, 0.3), px = x + Math.cos(a) * R * 0.9 * k, py = y + Math.sin(a) * R * 0.35 * k, n = i % 2 ? 'P4_3' : 'EA1', w = k * rnd2(0.8, 1.15);   /* 樹根：用實色（不加亮），淺色地面才看得到 */
          part(n, px, py - hOf(n, w) * 0.4, w, { life: 900, col: '#5a3d22', mode: 'source-over', a: 0.95, sx0: 0.4, sx1: 1, fi: 0.06, fp: 3, fl: Math.cos(a) < 0 }); part(n, px, py - hOf(n, w) * 0.4, w, { life: 700, col: '#8fd46a', mode: 'lighter', a: 0.35, sx0: 0.4, sx1: 1, fi: 0.06 }); });
        pt('wind_leaf', x, y, k, 5, { sp: 4, rx: R }); } };
    /* 新特效庫（431 G.MFX＋436 BX）：頭目與一般妖怪的招先走這裡；圖還沒載好才畫下面的舊零件 */
    const PN = P => { for (const k in PAL) if (PAL[k] === P) return k; return ''; }, MZ = (kd, e, c, P, x, y, k, life, gy, R, o) => { const B = G.BOSS; if (!B || !B.mz) return false; c = c || {}; const pn = c.p || PN(P), f = (o && o.f) || (e && e.face) || 1, W = R * 2 * k; gy = gy === undefined ? y : gy;
      switch (kd) { case 'stamp': return c.im ? B.mz('stamp', e, { c, k, R, f, x, y, gy }, P, pn) : false; case 'breath': return B.mz('breath', e, { x, y, w: R * k * 1.1, f, life: Math.max(45, life), gy }, P, pn); case 'cry': return B.mz('cry', e, { x, y, w: Math.max(1.4, R * 1.4) * k, f }, P, pn); case 'glint': return B.mz('glint', e, { x, y, w: R * k * 1.6 }, P, pn); case 'trail': return B.mz('trail', e, { x, y }, P, pn); case 'cloud': return B.mz('cloud', e, { x, y: gy, w: W, life }, P, pn);
        case 'field': case 'pool': case 'sigil': case 'heal': case 'nova': case 'roots': case 'strike': case 'spout': return B.mz(kd, e, { x, y: gy, w: W, life: Math.max(30, life || 40), gy }, P, pn); } return false; };
    for (const kd in KIND) { const f0 = KIND[kd]; KIND[kd] = (e, c, P, x, y, k, life, gy, R, o) => MZ(kd, e, c, P, x, y, k, life, gy, R, o) ? true : f0(e, c, P, x, y, k, life, gy, R, o); }
    function go(e, name, x, y, o, life) { if (!ok()) return false; const c0 = R[name], P = PAL[c0.p]; if (!c0 || !P) return false; if (G.SFX) G.SFX.el(c0.p, c0.k, name, x, y, e);
      if (c0.k === 'stamp' && !c0.im.every(n => ep(n))) return false;   /* 圖還沒到：這次先播舊圖 */
      if (Math.abs(x - G.H.x) > 1400) return true;
      const p = o.at ? o.at() : [x, y]; if (!p) return true; const cf = conf(e) || {}, m = e.mv || {};
      const gy = o.g ? y : e.y, T = TIER[tierOf(e)] || 1, k = HH() * S(gy) * T * RK(e),   /* r3.596.0：招式特效也依體型放大 */ L = c0.life || Math.max(30, life || 40);
      let Rr = c0.k === 'breath' ? (cf.L || c0.r) : (cf.r || c0.r || 0.8); const c = c0; if (!e.mv && c.k === 'stamp') Rr = Math.min(Rr, 0.5);   /* 普攻動畫帶的事件（沒有 e.mv）：用普攻大小，不用技能半徑 */
      const ground = /^(field|pool|sigil|strike|heal|spout|nova|roots|cloud)$/.test(c.k);
      let X = p[0], Y = c.k === 'cry' || c.k === 'stamp' || c.k === 'breath' ? p[1] : ground ? gy : p[1];
      if (c.k === 'stamp' && m.cx !== undefined && !o.g && c.fx === undefined) X = m.cx;
      try { if (KIND[c.k](e, c, P, X, Y, k, L, gy, Rr, o) === false) return false; } catch (er) { console.warn('ELFX', name, er); return false; }
      return true; }
    /* r3.571.0：普攻（139 meleeFx 呼叫）：依攻擊類型配單格圖；畫質 2 級起一般小怪只出命中星，3 級（合戰）一般小怪退回舊圖 */
    const MEL = { claw: [['CL1'], ['CL2'], ['CL5']], cut: [['SL1'], ['SL2']], thrust: [['TH1']], blunt: [['IM1']], arc: [['SL2'], ['SL1']] }, MELB = { claw: ['CL8', 'CL1'], cut: ['SL4'], thrust: ['TH2'], blunt: ['IM1', 'IM5'], arc: ['SL4'] };
    function melee(e, big, px, py, ang, fl, cls) { if (!ELFX.on || !ok()) return false; const lv = G.AQ ? G.AQ.lv : 0, t = tierOf(e), strong = t !== 'n' || big;
      if (lv >= 3 && !strong) return false; const ims = lv >= 2 && !strong ? ['SL9'] : big ? (MELB[cls] || MELB.arc) : (MEL[cls] || MEL.arc)[Math.random() * (MEL[cls] || MEL.arc).length | 0];
      if (!ims.every(n => ep(n))) return false; if (Math.abs(px - G.H.x) > 1400) return true;
      const P = palOf(e, cls), f = fl ? -1 : 1, k = HH() * S(e.y) * RK(e) * (TIER[t] || 1), w = k * (ims[0] === 'SL9' ? 0.6 : big ? 1.9 : cls === 'thrust' ? 0.95 : 1.15), life = (big ? 280 : 210) * (ELFX.lifeK || 1); if (G.BOSS && G.BOSS.mz && G.BOSS.mz('mel', e, { x: px, y: py, w: k * (big ? 1.9 : 1.25), f, rot: ang * f, big: strong || big, cls }, P, PN(P) || 'steel')) return true;
      ims.forEach((n, i) => later(i * 4, () => { const g = n === 'IM1' || n === 'IM5', yy = g ? py + 0.5 * k - hOf(n, w) * 0.3 : py, o = { f, rot: g ? 0 : ang, life, mode: 'lighter', fi: 0.05, fp: 2 };
        inked(n, px, yy, g ? w * 0.85 : w, o, P, strong ? 1 : 0.8); }));
      if (cls === 'blunt') pt('wind_dust', px, py + 0.5 * k, k, strong ? 5 : 3, { sp: 4 });   /* 鈍器：腳下改土色揚塵（原本是白色爆光） */
      return true; }
    /* r3.572.0：投射物改單格圖（弓箭類不在表上，維持舊圖）：[圖, 色系, 寬(身高倍), 順著飛行方向轉, 自轉] */
    /* 第 6 欄 solid＝實體物件（石頭、鍋、符紙、炸彈、蛛網）：用實色畫（不加亮），亮地面才看得到 */
    const PJ = G.DATA['205_yskill'].PJ;
    const SILK = ['#cfc8e0', '#f2eefa', '#1c1826'];
    const PJT = { fire: 'fire_ember', water: 'water_drop', ice: 'ice_snow', wind: 'wind_leaf', earth: 'wind_dust' };
    for (const k in PJ) PRE.push(PJ[k][0]);
    const TC2 = new Map(); function tint2(n, col) { const key = n + col; let c = TC2.get(key); if (c) return c; const im = EPI[n]; c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); TC2.set(key, c); return c; }
    function prj(p) { return drawPJ(PJ[p.n], p, p.x, p.y - p.z, p.y, p.vx, p.vy, p.t, p.life, p.e); }
    /* 外傳投射物（236／248／250 的 draw 呼叫）：名稱 → 同一套畫法；h＝存拖尾計數的物件 */
    function prjAt(name, h, x, sy, gy, vx, vy, t, life, e) { return drawPJ(PJ[name], h, x, sy, gy, vx, vy, t, life, e); }
    function drawPJ(d, p, x0, y0, gy, vx, vy, t, life, e) { if (!ELFX.on || !d || !EPI[d[0]]) { if (d) ep(d[0]); return false; }
      const ctx = G.ctx, im = EPI[d[0]], P0 = d[6] ? d[6] : d[1] === 'earth' ? ['#8a7458', '#c8b494', '#241a10'] : d[1] === 'silk' ? SILK : PALX(d[1]), P = [P0[0], mix(P0[0], '#ffffff', d[5] ? 0.25 : 0.35), P0[2]], k = HH() * S(gy) * (e ? TIER[tierOf(e)] || 1 : 1), w = d[2] * k, h = w * im.height / im.width, a = Math.max(0, Math.min(1, (life - t) / 8, t / 3));
      const f = vx < 0 ? -1 : 1, x = x0, y = y0 - (d[3] ? 0 : h * 0.2), vl = Math.hypot(vx, vy) || 1, ux = vx / vl, uy = vy / vl;
      ctx.save(); ctx.translate(x, y); ctx.scale(f, 1); if (d[3]) ctx.rotate(Math.atan2(vy, Math.abs(vx))); if (d[4]) ctx.rotate(t * 0.22); if (!d[3] && !d[4]) ctx.scale(1 + Math.sin(t * 0.5) * 0.06, 1);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.45 * a; ctx.drawImage(tint2(d[0], P[2]), -w * 0.55, -h * 0.55, w * 1.1, h * 1.1);
      if (d[5]) { ctx.globalAlpha = 0.95 * a; ctx.drawImage(tint2(d[0], P[1]), -w / 2, -h / 2, w, h); }   /* 實體：實色本體 */
      else { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.8 * a; ctx.drawImage(tint2(d[0], P[0]), -w * 0.53, -h * 0.53, w * 1.06, h * 1.06); ctx.globalAlpha = 0.95 * a; ctx.drawImage(tint2(d[0], P[1]), -w / 2, -h / 2, w, h); }
      ctx.restore();
      if (p._tr !== t && t % 3 === 0 && busy() < CAP) { p._tr = t; const tx = x - ux * w * 0.4, ty = y - uy * w * 0.4;   /* 拖尾：依色系 */
        if (PJT[d[1]]) SF().sprP(PJT[d[1]], tx, ty, -ux * 2 * k / 100, -uy * 2 * k / 100 - 0.3 * k / 100, { big: rnd2(0.5, 0.9) });
        else if (d[1] === 'ghost' || d[1] === 'holy') rs('nd_spark', tx, ty, k * 0.25, { life: 300, col: P[0], mode: 'lighter', a: 0.7, rise: 10, fi: 0.1 });
        else if (d[1] === 'poison' || d[1] === 'curse') part('P3_1', tx, ty, k * 0.1, { life: 360, col: P[0], mode: 'lighter', a: 0.7, rise: 8, fi: 0.1 }); }
      return true; }
    Object.assign(PJ, { fx_feather_blade: ['PR3', 'wind', 0.65, 1], fx_bronze_feather: ['PR3', 'bronze', 0.6, 1], fx_boulder: ['IM9', 'earth', 0.75, 0, 1, 1], fx_blood_petal: ['P4_1', 'blood', 0.3, 1], fx_ceramic_bomb: ['EX1', 'earth', 0.4, 0, 1, 1] });
    for (const k of ['PR3', 'IM9', 'P4_1', 'EX1']) PRE.push(k);
    /* ---------- r3.573.0：外傳怪（對馬 236／吸血鬼 248／奧林帕斯 250）招式特效：fx() 先問這張表 ---------- */
    const XP = { charm: ['#ff5fa2', '#ffd0e4', '#2a0c18'], bronze: ['#c08a4a', '#f0d2a8', '#2a1a0a'], gorgon: ['#6fd06a', '#e0ffd8', '#14280e'], earth: CLP.blunt, steel: CLP.cut, song: ['#5fc8e8', '#e0f6ff', '#0e2a34'] };
    const PALX = n => XP[n] || PAL[n] || PAL.steel;
    const EXT = G.DATA['205_yskill'].EXT;
    for (const k in EXT) EXT[k].im.forEach(n => PRE.push(n));
    function ext(name, x, y, o) { const c = EXT[name]; if (!ELFX.on || !c || !ok()) return false; if (!c.loop && !c.both && Math.abs(x - G.H.x) < 1400) { const k9 = HH() * S(y) * ((o && o.sc) || 1), f9 = o && o.flip ? -1 : 1; if (MZ('stamp', { x, y, face: f9, name: '', size: 1 }, { im: c.im, w: c.w, g: c.g, dt: c.dt, fx: 0, p: c.p, a: c.a }, PALX(c.p), x, y, k9, 30, y, 1, { f: f9 })) return true; } if (!c.im.every(n => ep(n))) return false; if (Math.abs(x - G.H.x) > 1400) return true; o = o || {};
      const P0 = PALX(c.p), P = [P0[0], mix(P0[0], '#ffffff', 0.45), P0[2]], f = o.flip ? -1 : 1, k = HH() * S(y) * (o.sc || 1), w = c.w * k;   /* r3.599.0：o.sc＝體型倍率 */
      const one = (px, py, ff) => c.im.forEach((n, i) => later(i * (c.dt || 5), () => { const h = hOf(n, w), yy = c.g ? py - (c.lift === undefined ? 0.3 : c.lift) * h : py;
        inked(n, px + (c.ax ? ff * w * 0.45 : 0), yy, w, { f: ff, life: c.life || 340, mode: 'lighter', fi: 0.06, fp: 2, sy: c.sy || 1 }, P, c.a || 1); }));
      const at = () => { const fo = o.follow; return fo ? [fo.x, fo.y - (c.dy || 0) * k] : [x, y]; };
      const fire = () => { const q = at(); if (c.both) { one(q[0] - 0.35 * k, q[1], -1); one(q[0] + 0.35 * k, q[1], 1); } else one(q[0], q[1], f); };
      if (c.loop) loop(o.life || 120, c.loop, c.loop + 4, () => { if (!o.follow || (o.follow.hp > 0 && o.follow.st !== 'dead')) fire(); }); else fire();
      if (c.pt === 'chips') { if (G.VX && G.VX.debris2) G.VX.debris2({ x, y, n: 6, spd: 1.1, up: 1.4 }); } else if (PTK[c.pt]) pt(PTK[c.pt], x, y, k, 6, { sp: 5 });
      return true; }
    /* r3.575.0：給夥伴特效（120_pfx2）共用的零件工具 */
    const T = { part: (n, x, y, px, o) => (G.BOSS && G.BOSS.mpart && G.BOSS.mpart(n, x, y, px, o)) || part(n, x, y, px, o), inked: (n, x, y, w, o, P, A) => (G.BOSS && G.BOSS.mpart && G.BOSS.mpart(n, x, y, w, o, P)) || inked(n, x, y, w, o, P, A), later: (n, fn, ...a) => { const B = G.BOSS, b = B && B.vcur && B.vcur(); return later(n, b ? () => B.vrun(b, fn) : fn, ...a); }, loop, star, ring, pt, hOf, mix, scorch, ep, busy, rs, soul, flame, smoke, PAL, CAP };
    const ELFX = { on: true, R, PAL, TIER, go, KIND, ep, melee, prj, prjAt, ext, T }; return ELFX; })();
  /* 事件：fx 放在施放者身上（caster）、腳下（caster_ground）、目標腳下（target_ground） */
  function evFx(e, ev, tx, ty) { if (ev.t !== 'fx') return; const u = unitOf(e); if (!u || !u.fx || !u.fx[ev.fx]) return;
    const sp = ev.sp || 'caster', r = u.fx[ev.fx];
    if (r.sp === 'projectile') return shoot(e, ev, tx, ty, 0);
    if (sp === 'target_ground') return fx(e, ev.fx, tx, ty, { g: 1 });
    if (sp === 'above_target' || sp === 'target_body') { const k = HH() * S(ty); return fx(e, ev.fx, tx, ty - k * (sp === 'above_target' ? 1.6 : 0.5)); }   /* r3.321.0 */
    if (sp === 'impact_ground') return fx(e, ev.fx, ev.ix !== undefined ? ev.ix : tx, ev.iy !== undefined ? ev.iy : ty, { g: 1 });
    let [x, y] = sp === 'caster_ground' ? [e.x, e.y] : sock(e, ev.d || [0, 0]); if (ev.wo) { x += e.face * ev.wo[0] * (e._sc || 0.5); y -= ev.wo[1] * (e._sc || 0.5); }
    if (ev.lock || sp === 'caster_ground') return fx(e, ev.fx, x, y, sp === 'caster_ground' ? { g: 1, k: ev.k } : { k: ev.k });   /* r3.745.0：k＝同一特效不同事件的倍率（腐化鍛冶火花） */
    return fx(e, ev.fx, x, y, { body: 1, k: ev.k, at: () => e.st === 'dead' ? null : sock(e, ev.d || [0, 0]) }); }
  /* 投射物：從插槽飛出，鎖定出手當下的方向，打中目標 m 倍攻擊（m＝0：純特效，飛 1.6 個身高就淡出） */
  function shoot(e, ev, tx, ty, m) { const u = unitOf(e); if (!u) return; const r = u.fx[ev.fx], [x, y0] = sock(e, ev.d || [0, 0]), z = Math.max(0, e.y - y0), k = HH() * S(e.y), a = Math.atan2((ty - e.y), (tx - e.x)) + (ev.ang || 0) * Math.PI / 180 * (tx < e.x ? -1 : 1);
    if (G.SFX) G.SFX.prj(ev.fx, e); PRJ.push({ e, u, r, n: ev.fx, x, y: e.y, z, vx: Math.cos(a), vy: Math.sin(a) * 0.6, sp: k * (m ? (conf(e) || {}).sp || 0.065 : 0.09), t: 0, life: m ? 150 : Math.round(1.6 / 0.09), m, root: m ? (conf(e) || {}).root || 0 : 0, sc: fxK(e, u) }); }
  function prjStep() { for (let i = PRJ.length - 1; i >= 0; i--) { const p = PRJ[i]; p.t++; p.x += p.vx * p.sp; p.y += p.vy * p.sp; const k = HH() * S(p.y);
      if (p.m) { const T = G.H; if (T.hp > 0 && Math.abs(T.x - p.x) < k * 0.3 && Math.abs(T.y - p.y) < 22) { const h0 = T.hp; if (G.SFX) G.SFX.prjHit(p.n, p.x, p.y); G.RE9 = [p.e, { kd: '箭' }]; try { G.hurtHero(p.e.atk * p.m, p.x); } finally { G.RE9 = null; } if (p.root && T.hp < h0) T._stn = Math.max(T._stn || 0, p.root); PRJ.splice(i, 1); continue; }
        const P = G.PARTY && G.PARTY.list; if (P) for (const q of P) if (q.hp > 0 && q.st !== 'down' && Math.abs(q.x - p.x) < k * 0.3 && Math.abs(q.y - p.y) < 22) { G.PARTY.hurt(q, p.e.atk * p.m, p.x, p.e); p.t = p.life; break; } }
      if (p.t >= p.life || !SC.walkable(p.x, p.y) || (G.OBST && G.OBST.shot(p.x, p.y, p.z))) PRJ.splice(i, 1); } }
  function prjDraw() { for (const p of PRJ) { if (ELFX.prj(p)) continue; const fr = A.frameAt({ f: p.r.f, loop: true }, p.t * TK), a = Math.min(1, (p.life - p.t) / 8); A.draw(p.u, fr, p.x, p.y - p.z, p.sc, p.vx < 0, a); } }
  /* 火焰地帶（火車衝刺留下）：每 0.5 秒判一次 */
  function znStep() { for (let i = ZN.length - 1; i >= 0; i--) { const z = ZN[i]; z.t++; if (z.t % 30 === 15 && Math.hypot(G.H.x - z.x, (G.H.y - z.y) / 0.42) < z.rr) G.hurtHero(z.e.atk * z.m, z.x);   /* r3.321.0：半徑改 rr（原本跟特效 r 撞名，火焰地帶畫不出來） */ if (z.t >= z.life) ZN.splice(i, 1); } }
  function znDraw() { for (const z of ZN) { const fr = z.r.f[Math.floor(z.t / 5) % z.r.f.length], a = Math.min(1, z.t / 6, (z.life - z.t) / 20) * 0.9; A.draw(z.u, fr, z.x, z.y, z.sc, z.flip, a); } }
  /* ---------- 招式 ---------- */
  const k0 = e => HH() * S(e.y) * (G.FOERK ? G.FOERK(e) : 1);   /* r3.596.0：招式判定、預警跟特效一起依體型放大 */
  function startMv(e, c, k, an, o) { const F = U(); if (!F) return false; if (c.an) an = c.an; const u = unitOf(e), rec = u && u.act[an]; if (!rec) return false;   /* r3.745.0：c.an＝第二招用別段動作（妖虎 roar） */
    const Wf = F.wk(e, c.W || 40), trg = rec.trgMs || (rec.hitMs && rec.hitMs[0]) || A.dur(rec) * 0.5, ak = trg / Math.max(1, Wf * TK);
    F.begin(e, 'ys_' + k, Wf, o); const m = e.mv; m.an = an; m.ak = ak; m.c = c; m.rec = rec; m.end = Wf + Math.ceil((A.dur(rec) - trg) / TK / ak) + 4; m.tx = F.tgt().x; m.ty = F.tgt().y; m.evi = 0; m.hi = 0; { const r = ELFX.R[c.efx || c.pre]; if (r) m.sel = r.p; if (r && G.SFX) G.SFX.cast(r.p, e); } return true; }
  /* 這一格要觸發的事件／命中段（換算成招式時間） */
  function ticks(e, m) { const at = ms => Math.round(ms / TK / m.ak), R = m.rec, out = { ev: [], hit: 0 };
    const EV = R.ev || []; while (m.evi < EV.length && m.t >= at(EV[m.evi].ms)) out.ev.push(EV[m.evi++]);
    const HM = R.hitMs || [R.trgMs || (m.c && m.c.gd ? A.dur(R) * 0.5 : 0)]; while (m.hi < HM.length && m.t >= at(HM[m.hi])) { out.hit++; m.hi++; }
    if (out.hit && G.SFX) { const q = m.c || {}, gd = m.k === 'ys_ground'; G.SFX.land(e, { x: gd ? m.tx : m.cx === undefined ? e.x : m.cx, y: gd ? m.ty : e.y, r: (q.r || 0) * k0(e), el: m.sel }); }   /* 每一下都出聲 */
    const c = m.c; if (c && c.efx && !m.efd && (c.efxAt === 'start' ? m.t >= Math.max(1, m.W - 6) : out.hit)) { m.efd = 1; try { efxFire(e, m, c); } catch (x) {} }   /* r3.574.0 */
    if (c && c.pre && !m.efp && m.t === 2) { m.efp = 1; try { ELFX.go(e, c.pre, m.tx, m.ty, { g: 1 }, m.W); } catch (x) {} }
    return out; }
  function efxFire(e, m, c) { const kd = c.k, gnd = kd === 'ground', x = gnd ? m.tx : kd === 'charge' ? e.x : e.x, y = gnd ? m.ty : e.y;
    const sk = sock(e, [40, 110]); ELFX.go(e, c.efx, gnd || kd === 'nova' ? x : sk[0], gnd || kd === 'nova' ? y : sk[1], gnd || kd === 'nova' ? { g: 1 } : { at: () => e.st === 'dead' ? null : sock(e, [40, 110]) }, kd === 'charge' ? 40 : 60); }
  const tgt = () => U().tgt(), inC = (x, y, r) => { const T = tgt(); return Math.hypot(T.x - x, (T.y - y) / 0.42) < r; };
  const hurt = (e, c, mul) => U().hurt(e, (c.m || 1) * (mul || 1), c.kb || 0);
  const stunH = n => { const T = tgt(); if (T === G.H && n) G.H._stn = Math.max(G.H._stn || 0, n); };
  const KIND = {
    melee: { start(e, c) { if (!startMv(e, c, 'melee', 'skill')) return false; const k = k0(e), m = e.mv; m.cx = e.x + e.face * k * (c.cx || 0.75); U().circ(e, m.cx, e.y, k * c.r, m.W); return true; },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty); for (let i = 0; i < T.hit; i++) if (inC(m.cx, e.y, k0(e) * m.c.r)) hurt(e, m.c); return m.t > m.end; } },
    spin: { start(e, c) { if (!startMv(e, c, 'spin', 'skill')) return false; U().circ(e, e.x, e.y, k0(e) * c.r, e.mv.W); return true; },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty); for (let i = 0; i < T.hit; i++) if (inC(e.x, e.y, k0(e) * m.c.r)) hurt(e, m.c); return m.t > m.end; } },
    nova: { start(e, c) { if (!startMv(e, c, 'nova', 'skill')) return false; U().circ(e, e.x, e.y, k0(e) * c.r, e.mv.W); return true; },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty); for (let i = 0; i < T.hit; i++) if (inC(e.x, e.y, k0(e) * m.c.r)) { hurt(e, m.c); stunH(m.c.stn); } if (T.hit) SC.shake = Math.max(SC.shake || 0, 4); return m.t > m.end; } },
    beam: { start(e, c) { if (!startMv(e, c, 'beam', 'skill')) return false; const k = k0(e), m = e.mv; m.x1 = e.x + e.face * k * c.L; U().lane(e, e.x, e.y, m.x1, e.y, k * (c.w || 0.6), m.W); return true; },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty); for (let i = 0; i < T.hit; i++) if (U().inLane(e.x, e.y, m.x1, e.y, k0(e) * (m.c.w || 0.6))) { hurt(e, m.c); stunH(m.c.stn); } return m.t > m.end; } },
    charge: { start(e, c) { const F = U(), T = F.tgt(), k = k0(e), a = Math.atan2(T.y - e.y, T.x - e.x), L = Math.min(k * c.L, Math.hypot(T.x - e.x, T.y - e.y) + k * 0.6);
        if (!startMv(e, c, 'charge', 'skill', { sx: e.x, sy: e.y })) return false; const m = e.mv; m.x1 = e.x + Math.cos(a) * L; m.y1 = e.y + Math.sin(a) * L * 0.6; m.L = L; m.n = F.NF(L, e.y, 1.1); F.lane(e, e.x, e.y, m.x1, m.y1, k * 0.6, m.W); return true; },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, m.x1, m.y1); if (m.t < m.W) return false; const F = U(), q = Math.min(1, (m.t - m.W) / m.n), k = k0(e);
        if (q < 1) { F.glide(e, m, m.sx + (m.x1 - m.sx) * q, m.sy + (m.y1 - m.sy) * q, m.L, m.n); if (m.c.trail && m.t % 7 === 0) { const u = unitOf(e), r = u && u.fx && u.fx.wheel_trail; if (r) ZN.push({ e, u, r, x: e.x, y: e.y, t: 0, life: 120, rr: k * 0.45, m: 0.25, sc: fxK(e, u) * 0.7, flip: e.face < 0 }); } }
        if (!m.hit && inC(e.x + e.face * k * 0.3, e.y, k * 0.55)) { m.hit = 1; hurt(e, m.c); stunH(m.c.stn); }
        return q >= 1 && m.t > Math.max(m.end, m.W + m.n + 10); } },
    proj: { start(e, c) { return startMv(e, c, 'proj', 'skill'); },
      step(e, m) { const T = ticks(e, m), tg = tgt(); let sh = 0; for (const v of T.ev) { const u = unitOf(e), r = u && u.fx[v.fx]; if (r && r.sp === 'projectile') { shoot(e, v, tg.x, tg.y, m.c.m); sh = 1; } else evFx(e, v, tg.x, tg.y); }
        return m.t > m.end; } },
    ground: { start(e, c) { if (!startMv(e, c, 'ground', 'skill')) return false; const m = e.mv; U().circ(e, m.tx, m.ty, HH() * S(m.ty) * c.r, m.W); return true; },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty); for (let i = 0; i < T.hit; i++) if (inC(m.tx, m.ty, HH() * S(m.ty) * m.c.r)) { hurt(e, m.c); stunH(m.c.root); } return m.t > m.end; } },
    blink: { start(e, c) { return startMv(e, c, 'blink', 'skill'); },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, Object.assign({}, v, { lock: 1 }), m.tx, m.ty);
        if (T.hit && !m.tp) { m.tp = 1; const tg = tgt(), k = k0(e), x = tg.x - (tg.face || 1) * k * 0.8; if (SC.walkable(x, tg.y)) { e.x = x; e.y = tg.y; } e.face = Math.sign(tg.x - e.x) || e.face; m.ht = m.t + 10; }
        if (m.ht && m.t >= m.ht && !m.hit) { m.hit = 1; if (inC(e.x + e.face * k0(e) * 0.5, e.y, k0(e) * m.c.r)) hurt(e, m.c); if (G.FOEAI.meleeFx) G.FOEAI.meleeFx(e); }
        return m.t > Math.max(m.end, (m.ht || 0) + 16); } },
    grab: { start(e, c) { if (!startMv(e, c, 'grab', 'skill')) return false; U().circ(e, e.x + e.face * k0(e) * (c.cx || 0.5), e.y, k0(e) * c.r, e.mv.W); return true; },
      step(e, m) { const T = ticks(e, m), k = k0(e);
        if (T.hit && !m.hold && inC(e.x + e.face * k * (m.c.cx || 0.5), e.y, k * m.c.r) && tgt() === G.H && G.H.hp > 0) { m.hold = m.t; const ug = unitOf(e); if (ug && ug.act.grab) { m.an = 'grab'; m.ak = 1; } stunH(m.c.hold); if (tgt() === G.H) G.HDEB && G.HDEB.set('bind', m.c.hold); for (const v of T.ev) evFx(e, v, m.tx, m.ty); }
        if (m.hold) { const dt = m.t - m.hold; if (dt % 22 === 10 && dt < m.c.hold) { const hp0 = G.H.hp; G.H.inv = 0; G.hurtHero(e.atk * m.c.m, e.x); e.hp = Math.min(e.hpMax, e.hp + Math.max(0, hp0 - G.H.hp) * m.c.heal); fx(e, 'drain', e.x + e.face * k * 0.45, e.y - k * 0.45); } return dt >= m.c.hold; }
        return m.t > m.end; } },
    summon: { start(e, c) { const sid = e.type + '_doll'; if (!G.enemyUnit(sid)) { if (G.ASSET && G.ASSET.enemies) G.ASSET.enemies([sid]); return false; }
        if (G.E.filter(o => o.ysm === e && o.st !== 'dead').length >= c.max) return false; return startMv(e, c, 'summon', 'summon'); },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) { if (v.t === 'spawn') { const k = k0(e); for (let i = 0; i < (v.n || m.c.n); i++) { const x = e.x + e.face * k * (0.8 + i * 0.3), y = e.y + (i ? 26 : -26), o = G.spawnOni(SC.walkable(x, y) ? x : e.x, SC.walkable(x, y) ? y : e.y, 4, e.lv, e.type + '_doll');
          if (o) { o.ysm = e; o.die = G.t + 600; o.hp = o.hpMax = Math.round(o.hpMax * 0.35); o.atk = Math.round(o.atk * 0.5); o._seenT = G.t; o.noLoot = 1; } } } else evFx(e, v, m.tx, m.ty); }
        return m.t > m.end; } },
    explode: { start(e, c) { if (!startMv(e, c, 'explode', 'skill')) return false; U().circ(e, e.x, e.y, k0(e) * c.r, e.mv.W); e._ua = 1; return true; },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, Object.assign({}, v, { lock: 1 }), m.tx, m.ty);
        if (T.hit && !m.boom) { m.boom = 1; if (inC(e.x, e.y, k0(e) * m.c.r)) hurt(e, m.c); SC.shake = Math.max(SC.shake || 0, 5); e.noLoot = 1; e.hp = 0; e.st = 'dead'; e.t = 0; e._ua = 0; } return m.boom || m.t > m.end; } },
    stone: { start(e, c) { if (!startMv(e, c, 'stone', 'skill')) return false; e._ua = 1; return true; },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty);
        if (T.hit && !m.st0) { m.st0 = m.t; m.an = 'petrify'; m.ak = 1; e._dr = m.c.dr; e._drT = G.t + m.c.dur; }
        if (m.st0 && m.t - m.st0 >= m.c.dur) { e._ua = 0; return true; } return !m.st0 && m.t > m.end; } },
    /* 跳撲：起手時鎖定落點，出手前飛過去，落地打一圈（輪入道落地再往前推一道火浪） */
    leap: { start(e, c) { const T = tgt(), k = k0(e), dx = T.x - e.x, dy = T.y - e.y, L = Math.hypot(dx, dy), q = Math.max(0, L - k * 0.5) / (L || 1);
        const x1 = e.x + dx * q, y1 = e.y + dy * q; if (!SC.walkable(x1, y1)) return false; if (!startMv(e, c, 'leap', 'skill', { sx: e.x, sy: e.y })) return false; const m = e.mv; m.x1 = x1; m.y1 = y1; U().circ(e, x1, y1, HH() * S(y1) * c.r, m.W); return true; },
      step(e, m) { const T = ticks(e, m), w0 = Math.round(m.W * 0.45); if (m.t >= w0 && m.t <= m.W) { const q = (m.t - w0) / Math.max(1, m.W - w0); e.x = m.sx + (m.x1 - m.sx) * q; e.y = m.sy + (m.y1 - m.sy) * q; }
        for (const v of T.ev) evFx(e, Object.assign({}, v, { lock: 1 }), m.tx, m.ty);
        if (T.hit && !m.hit) { m.hit = 1; const k = k0(e); if (inC(e.x, e.y, k * m.c.r)) hurt(e, m.c); SC.shake = Math.max(SC.shake || 0, 4); if (m.c.wave) { m.wx = e.x + e.face * k * m.c.wave; U().lane(e, e.x, e.y, m.wx, e.y, k * 0.7, 10); m.wt = m.t + 10; } }
        if (m.wt && m.t === m.wt && U().inLane(e.x, e.y, m.wx, e.y, k0(e) * 0.7)) hurt(e, m.c, 0.8);
        return m.t > Math.max(m.end, (m.wt || 0) + 4); } },
    /* r3.745.0 甩繩拉近（狂骨的井繩、腐化漁夫的魚叉繩）：前方一條細長範圍，出手格打中 → 主角被拉到身前、短暫定身 */
    rope: { start(e, c) { if (!startMv(e, c, 'rope', 'skill')) return false; const k = k0(e), m = e.mv; m.x1 = e.x + e.face * k * c.L; U().lane(e, e.x, e.y, m.x1, e.y, k * (c.w || 0.45), m.W); return true; },
      step(e, m) { const T = ticks(e, m), k = k0(e), H = G.H; for (const v of T.ev) evFx(e, v, m.tx, m.ty);
        if (T.hit && !m.pl && tgt() === H && H.hp > 0 && U().inLane(e.x, e.y, m.x1, e.y, k * (m.c.w || 0.45))) { hurt(e, m.c); stunH(m.c.stn); m.pl = { t: m.t, x0: H.x, y0: H.y, x1: e.x + e.face * k * 0.6, y1: e.y }; if (G.HDEB) G.HDEB.set('bind', m.c.stn); }
        if (m.pl) { const q = Math.min(1, (m.t - m.pl.t) / 14), x = m.pl.x0 + (m.pl.x1 - m.pl.x0) * q, y = m.pl.y0 + (m.pl.y1 - m.pl.y0) * q; if (SC.walkable(x, y)) { H.x = x; H.y = y; } }
        return m.t > m.end; } },
    /* 舉盾反擊：架擋窗內幾乎不受傷，被打到就強化反擊 */
    counter: { start(e, c) { if (!startMv(e, c, 'counter', 'skill')) return false; const m = e.mv, R = m.rec, gw = R.gw || [2, 5], at = i => Math.round(((R.f.slice(0, i).reduce((a, f) => a + f[6], 0)) / TK) / m.ak); m.g0 = at(gw[0]); m.g1 = at(gw[1] + 1); U().circ(e, e.x + e.face * k0(e) * 0.7, e.y, k0(e) * c.r, m.W); e._ua = 1; return true; },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty); if (m.t === m.g0) { e._dr = 0.9; e._drT = G.t + (m.g1 - m.g0); e._par = 0; }
        if (T.hit && !m.hit) { m.hit = 1; if (inC(e.x + e.face * k0(e) * 0.7, e.y, k0(e) * m.c.r)) hurt(e, m.c, e._par ? 1.5 : 1); }
        if (m.t > m.end) { e._ua = 0; return true; } return false; } },
    /* 散成骨堆（被動）：第一次被打倒時改成倒散，3 秒後重組、回 40% 血；每隻一次 */
    collapse: { start() { return false; },
      step(e, m) { const a0 = m.c.colA || 'skill', a1 = m.c.colB || 'reassemble'; if (!m.c0) { m.c0 = 1; m.an = a0; m.ak = 1; }   /* r3.745.0：瀬戸大將用 shatter／reform */
        const u = unitOf(e), R = u.act[a0], tr = Math.ceil((R.trgMs || 0) / TK), hold = tr + m.c.dur;
        if (m.t >= hold && !m.ra) { m.ra = m.t; m.an = a1; m.ak = 1; m.ta = m.t; }
        if (m.ra) { const ms = (m.t - m.ra) * TK; if (u.act[a1] && ms < A.dur(u.act[a1])) { m.an = a1; m.ta = m.ra; } else { e.hp = Math.max(e.hp, Math.round(e.hpMax * m.c.hp)); e._ivT = 0; e._ua = 0; return true; } }
        return false; } },
    ward: { start(e, c) { return startMv(e, c, 'ward', 'skill'); },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty);
        if (T.hit && !m.w) { m.w = 1; const k = k0(e); for (const o of G.E) if (o.st !== 'dead' && !o.bb && Math.hypot(o.x - e.x, (o.y - e.y) * 1.6) < k * m.c.r) { o._dr = Math.max(o._drT > G.t ? o._dr || 0 : 0, m.c.dr); o._drT = G.t + m.c.dur; } } return m.t > m.end; } } };
  /* 招式 → 139 的招式表（139 每格呼叫 MV[k].step） */
  /* 招式結束後接續動作（塗壁倒下後起身：起身期間不動） */
  const NOAUTO = { burrow: 1, erupt: 1, grow: 1, idle: 1, crawl: 1, despawn: 1, skill: 1, split: 1, transform: 1, petrify: 1 };   /* r3.325.0：212 自己接 */   /* 這些接續由 210 自己處理 */
  const nextAct = (e, m) => { const R = m.rec, u = unitOf(e); if (!R || !R.next || NOAUTO[R.next] || !u || !u.act[R.next] || m.nx) return; m.nx = 1; const n = Math.ceil(A.dur(u.act[R.next]) / TK); e._an = { n: R.next, t0: G.t, u: G.t + n }; e.stun = Math.max(e.stun || 0, n); };
  (function reg() { const F = G.FOEAI; if (!F || !F.MV || !F.U) return G.WAIT(reg, 50); for (const k in KIND) { const st = KIND[k].step; F.MV['ys_' + k] = { step(e, m) { const r = st(e, m); if (r) nextAct(e, m); return r; } }; } })();
  let lastS = 0;
  const YSK = G.YSK = { SK, KIND, FXL, PRJ, ZN, fx, ELFX, I: { startMv, ticks, evFx, inC, hurt, stunH, k0, unitOf, fxK, conf, shoot, sock, nextAct, tgt },   /* r3.321.0：給 210 用 */
    tryS(e, d) { if (e.mv || e.st !== 'walk' || e.delay > 0 || e.stun > 0) return false; const c = conf(e); if (!c || !KIND[c.k]) return false;
      if (e._ys === undefined) { e._ys = G.t + rnd(150, 330); return false; } if (G.t < e._ys || G.t - lastS < 20) return false;
      if (c.alt && d >= c.alt.rng[0] && d <= c.alt.rng[1] && Math.random() < (c.alt.p || 0.35)) { let ok2 = false; const c2 = Object.assign({}, c, c.alt, { alt: null }); try { ok2 = KIND[c2.k].start(e, c2); } catch (x) {} if (ok2) { lastS = G.t; e._ys = G.t + (c.cd * (e.elite ? 0.6 : 1) + rnd(0, 120)) * (e._hu ? 0.5 : 1); return true; } }   /* r3.745.0：第二招 */
      if (!c.rng || d < c.rng[0] || d > c.rng[1]) return false; let ok = false;   /* r3.383.0：骨堆重組（Y035）沒有出招距離，原本這裡會丟錯 */ try { ok = KIND[c.k].start(e, c); } catch (x) { console.warn('yskill', e.type, x); }
      if (ok) { lastS = G.t; e._ys = G.t + (c.cd * (e.elite ? 0.6 : 1) + rnd(0, 120)) * (e._hu ? 0.5 : 1); } else e._ys = G.t + 30; return ok; } };
  /* ---------- 每格：特效計時、投射物、火焰地帶；小紙人消散 ---------- */
  (function hkH() { if (!G.heroStep) return G.WAIT(hkH, 50); const hs0 = G.heroStep; G.heroStep = function () {
      for (let i = FXL.length - 1; i >= 0; i--) { const it = FXL[i]; if (++it.t >= it.life) FXL.splice(i, 1); }
      if (PRJ.length) prjStep(); if (ZN.length) znStep(); return hs0.apply(this, arguments); }; })();
  (function hkE() { if (!G.STORY || !G.STORY.onEnter) return G.WAIT(hkE, 60); const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function () { FXL.length = 0; PRJ.length = 0; ZN.length = 0; return en0.apply(this, arguments); }; })();
  /* 畫：地面／投射物在角色底下（跟 139 的預警同一層）；身上的特效跟著施放者畫在他前面 */
  (function hkD() { if (!G.drawLoot || !G.drawOni) return G.WAIT(hkD, 50); const d0 = G.drawLoot; G.drawLoot = function () { const r = d0.apply(this, arguments);
      try { if (ZN.length) znDraw(); for (const it of FXL) if (!it.body) drawFx(it); if (PRJ.length) prjDraw(); } catch (x) {} return r; };
    const dw = G.drawOni; G.drawOni = function (e) { const r = dw.apply(this, arguments); if (FXL.length) try { for (const it of FXL) if (it.body && it.e === e) drawFx(it); } catch (x) {} return r; }; })();
  /* ---------- 受傷：石化／結界減傷、不被打斷；鎧鬼正面架擋 ---------- */
  (function hkDm() { if (!G.damageOni || !G.FOES) return G.WAIT(hkDm, 50); const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) {
      if (!e || e.st === 'dead') return d0.apply(this, arguments);
      if (e._ivT > G.t) return;   /* 骨堆中：打不到 */
      if (e._ua && e.mv && e.mv.k === 'ys_counter' && e._drT > G.t) e._par = 1;   /* 黃泉兵架擋窗內被打 → 反擊加強 */
      const cc = !e._ra && !e.bb && !e.boss && conf(e), u0 = cc && (cc.k === 'collapse' || cc.col) ? unitOf(e) : null, col = !!(u0 && u0.act && u0.act[cc.colA || 'skill'] && U()); if (col) e.hp += 1e9;   /* r3.509.2：沒有倒散動作的圖不走骨堆（原本會卡在 1 血、打不到） */
      if (col) { let r; try { r = d0.call(this, e, mult, big, fc, opt); } finally { e.hp -= 1e9; }
        if (e.hp <= 0) { e._ra = 1; e._clT = G.t; e.hp = 1; e._ivT = G.t + 9999; e.flash = 0; const F = U(), u = unitOf(e), a0 = cc.colA || 'skill'; if (F && u && u.act[a0]) { e.mv = null; F.begin(e, 'ys_collapse', 1); const m = e.mv; m.c = cc; m.rec = u.act[a0]; m.an = a0; m.ak = 1; e._ua = 1; } }
        return r; }
      const dr = e._drT > G.t ? e._dr || 0 : 0, keep = e._ua && e.mv ? [e.st, e.t, e.mv] : null; const r = d0.call(this, e, mult * (1 - dr), big, fc, opt);
      if (keep && e.hp > 0) { e.st = keep[0]; e.t = keep[1]; e.mv = keep[2]; e.kb = 0; }
      else if (e.hp > 0 && !e.mv && e._fc === 'armor') { const u = unitOf(e), src = (opt && opt.party) || G.H; if (u && u.act.guard && Math.sign(src.x - e.x) === e.face && !(e._an && e._an.u > G.t)) e._an = { n: 'guard', t0: G.t, u: G.t + Math.ceil(A.dur(u.act.guard) / TK) }; }
      return r; }; })();
  /* r3.509.2：骨堆保險——倒散途中被別的動作打斷（被定身、被換招、被推擠清掉 mv），或超過 8 秒還沒重組完、或 1.5 秒都沒開始播（訓練場的怪不一定走招式步進）→ 直接重組；計時欄位用 _clT（_raT 是 210 狂暴用的），不再永遠打不到 */
  (function hkSt() { if (!G.fxStep) return G.WAIT(hkSt, 50); const s0 = G.fxStep; G.fxStep = function () { const r = s0.apply(this, arguments); for (const e of G.E || []) {   /* 掛在每格都會跑的 fxStep（訓練場等地方怪的步進不一定走 oniStep） */
      if (e && e._ra === 1 && e._ivT > G.t && e.st !== 'dead' && (!(e.mv && e.mv.k === 'ys_collapse') || G.t - (e._clT || G.t) > 480 || (!(e.mv.t > 0) && G.t - (e._clT || G.t) > 90))) { e._ra = 2; e._ivT = 0; e._ua = 0; if (e.mv && e.mv.k === 'ys_collapse') e.mv = null; const c = conf(e); e.hp = Math.max(1, Math.min(e.hpMax, Math.max(e.hp, Math.round(e.hpMax * ((c && c.hp) || 0.4))))); } }
      return r; }; })();
  /* ---------- 普攻事件（擲符、紙刃）、小紙人壽命、不掉寶 ---------- */
  (function hkO() { if (!G.oniStep) return G.WAIT(hkO, 50); const os0 = G.oniStep; G.oniStep = function (e) {
      if (e && e.ysm && e.st !== 'dead' && G.t > e.die) { e.hp = 0; e.st = 'dead'; e.t = 0; }
      const r = os0.apply(this, arguments);
      if (e && e.st === 'atk' && !e.mv && e.atkHit && !e._aev) { e._aev = 1; const u = unitOf(e), R = u && u.v2 && u.y2 && u.act.attack; if (R && R.ev) { const T = U() ? U().tgt() : G.H; for (const v of R.ev) evFx(e, v, T.x, T.y); } }
      else if (e && e.st !== 'atk') e._aev = 0; return r; }; })();
  (function hkK() { const R = G.RPG; if (!R || !R.onKill) return G.WAIT(hkK, 80); const k0 = R.onKill.bind(R); R.onKill = function (e) { if (e && e.noLoot) return; return k0(e); }; })();
  /* r3.769.1：深淵觸鬚固定在冒出來的地裂上不走（交接：不接 walk）：出場先播 emerge、這段時間不出手；之後每格拉回原位（擊退也不動） */
  (function hkT() { if (!G.oniStep || !G.enemyUnit) return G.WAIT(hkT, 80); const s0 = G.oniStep;
    G.oniStep = function (e) { if (!e || e.type !== 'sz_abyss_tendril') return s0.apply(this, arguments);
      if (e.hx === undefined) { e.hx = e.x; e.hy = e.y; const u = G.enemyUnit(e.type), r = u && u.act.emerge; if (r) { const n = Math.ceil(A.dur(r) / TK); e._an = { n: 'emerge', t0: G.t + (e.delay || 0), u: G.t + (e.delay || 0) + n }; e.stun = Math.max(e.stun || 0, n); } }
      const r = s0.apply(this, arguments); if (e.st !== 'dead') { e.x = e.hx; e.y = e.hy; e.kb = 0; } return r; }; })();
}));

/* ■ 210_yskill3
 * 說明    : 1. 主角異常狀態 H._ys（每格倒數）：
 *              rev 左右顛倒（天邪鬼）／sil 沉默：招式、技、奧義按不出來（以津真天）／mark 受傷 +30%（犬神）／
 *              noev 閃避無效：閃身沒有無敵（百目鬼）／psn 中毒：每 0.5 秒掉血（腐武者、牛鬼、山姥毒池）。
 *              頭上顯示狀態字（顛、默、印、眼、毒）。
 *           2. 新招式種類：heal 同伴回血（鬼巫女）、rally 同伴加攻（熊）、hex 對目標下咒（天邪鬼、犬神）、
 *              cone 前方吐息＋中毒（腐武者、牛鬼）、lob 拋物線丟出（山姥鍋＋毒池、山童大石）、
 *              burrow 鑽地從腳下竄出（野槌）、bite2 尾咬＋落雷（鵺）、seize 抓住（狒狒往後扔、餓者髑髏捏碎）、
 *              snare 髮手拉近（二口女）、gaze 百眼注視（百目鬼）。
 *           3. 新妖怪被動：無臉怪平常偽裝成路人（打不到），主角走近才翻臉突襲；餓者髑髏出場先從地底爬出；
 *              見越入道被主角正面看著時一段一段長大（最多 2 倍，攻擊跟著變強）；
 *              骨女第一次被打倒時倒下後再爬 5 秒（再打一下或爬完才真的死）；二口女普攻背後也有一口。
 *           ・參數表 SK3（以造型編號為鍵）併入 205 的 SK；要調整用 G.YK.OVR。
 *           ・效能：被動只對有該旗標的妖怪檢查；異常狀態只存在主角身上一個小物件。
 * 依賴    : 205_yskill（YSK.I 內部函式、KIND、SK）、139_foeai（MV、U）、03_actors（heroStep／oniStep／hurtHero／damageOni）、204_yokai（YK）
 */
G.MOD(1950, '210_yskill3', (function () {
(function () {
  'use strict';
  const Y = G.YSK; if (!Y || !Y.I) return;
  const { startMv, ticks, evFx, inC, hurt, stunH, k0, unitOf, fxK, conf, nextAct, tgt } = Y.I;
  const SC = G.SC, A = G.ANIM, H = G.H, TK = 1000 / 60, HH = G.FN.hh, S = G.FN.depth, U = () => G.FOEAI && G.FOEAI.U;
  Object.assign(Y.SK, G.DATA['210_yskill3'].T);
  /* ---------- 主角異常狀態 ---------- */
  const ST = H._ys || (H._ys = {}), STN = { rev: ['顛', '#c77dff'], sil: ['默', '#9aa4b8'], mark: ['印', '#ff6a55'], noev: ['眼', '#ffd06a'], psn: ['毒', '#7fd36b'] };
  const giveSt = (k, n, src) => { const T = tgt(); if (T !== G.H || !n) return; ST[k] = Math.max(ST[k] || 0, n); if (k === 'psn') ST.psnA = src ? src.atk * 0.12 : 4; };
  Y.status = ST; Y.STN = STN; Y.giveSt = giveSt;   /* r3.324.0：給 211 加狀態 */
  (function hkH() { if (!G.heroStep) return G.WAIT(hkH, 50); const hs0 = G.heroStep; G.heroStep = function () { const IN = G.IN;
      for (const k in STN) if (ST[k] > 0) ST[k]--;
      if (ST.sil > 0 && IN) for (const k of ['c1', 'c2', 'c3', 'skA', 'skB', 'ult']) IN[k] = false;
      if (ST.psn > 0 && ST.psn % 30 === 0 && H.hp > 1) { const d = Math.max(1, Math.round(ST.psnA || 4)); H.hp = Math.max(1, H.hp - d); G.NUMS.push({ x: H.x, y: H.y - HH() * S(H.y) - 6, v: d, hurt: true, t: 0 }); }
      const flip = ST.rev > 0 && IN; if (flip) IN.mx = -IN.mx;
      let r; try { r = hs0.apply(this, arguments); } finally { if (flip) IN.mx = -IN.mx; }
      if (ST.noev > 0 && H.act && (H.act.kind === 'dodge' || H.act.kind === 'dash')) H.inv = 0;
      return r; }; })();
  (function hkHurt() { if (!G.hurtHero) return G.WAIT(hkHurt, 50); const h0 = G.hurtHero; G.hurtHero = function (atk, srcX) { return h0.call(this, ST.mark > 0 ? atk * 1.3 : atk, srcX); }; })();
  (function hkUI() { if (!G.UI || !G.UI.draw) return G.WAIT(hkUI, 80); const ud = G.UI.draw; G.UI.draw = function () { const r = ud.apply(this, arguments);
      if (G.mode === 'play' && SC.toScreen) { const L = Object.keys(STN).filter(k => ST[k] > 0); if (L.length) { const p = SC.toScreen(H.x, H.y - HH() * S(H.y) - 22, H.y), c = G.ctx; c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 12px ${G.FONT_S}`;
          L.forEach((k, i) => { const x = p.x + (i - (L.length - 1) / 2) * 18, y = p.y; c.fillStyle = 'rgba(14,10,8,.78)'; c.beginPath(); c.arc(x, y, 8, 0, 6.283); c.fill(); c.fillStyle = STN[k][1]; c.fillText(STN[k][0], x, y + 0.5); }); c.restore(); } }
      return r; }; })();
  /* ---------- 新招式 ---------- */
  const tick = (e, m) => { const T = ticks(e, m); return T; };
  const KIND = {
    heal: { start(e, c) { return startMv(e, c, 'heal', 'skill'); },
      step(e, m) { const T = tick(e, m); for (const v of T.ev) evFx(e, v, e.x, e.y); if (!m.h && m.t >= m.W) { m.h = 1; const k = k0(e); for (const o of G.E) if (o.st !== 'dead' && !o.bb && o.hp < o.hpMax && Math.hypot(o.x - e.x, (o.y - e.y) * 1.6) < k * m.c.r) { const d = Math.round(o.hpMax * m.c.hp); o.hp = Math.min(o.hpMax, o.hp + d); G.NUMS.push({ x: o.x, y: o.y - k * (o.ratio || 1) - 6, v: '+' + d, col: '#8fe388', t: 0 }); } } return m.t > m.end; } },
    rally: { start(e, c) { return startMv(e, c, 'rally', 'skill'); },
      step(e, m) { const T = tick(e, m); for (const v of T.ev) evFx(e, v, e.x, e.y); if (!m.h && m.t >= m.W) { m.h = 1; const k = k0(e); for (const o of G.E) if (o.st !== 'dead' && !o.bb && Math.hypot(o.x - e.x, (o.y - e.y) * 1.6) < k * m.c.r) { if (!(o._raT > G.t)) { o._ra0 = o.atk; o.atk = Math.round(o.atk * (1 + m.c.atk)); } o._raT = G.t + m.c.dur; } } return m.t > m.end; } },
    hex: { start(e, c) { if (!startMv(e, c, 'hex', 'skill')) return false; const m = e.mv; U().circ(e, m.tx, m.ty, HH() * S(m.ty) * c.r, m.W); return true; },
      step(e, m) { const T = tick(e, m), hit = T.hit && inC(m.tx, m.ty, HH() * S(m.ty) * m.c.r); for (const v of T.ev) if (hit || v.sp !== 'target_body') evFx(e, v, tgt().x, tgt().y); if (hit) giveSt(m.c.st, m.c.dur, e); return m.t > m.end; } },
    cone: { start(e, c) { if (!startMv(e, c, 'cone', 'skill')) return false; const k = k0(e), m = e.mv; m.x1 = e.x + e.face * k * c.L; U().lane(e, e.x, e.y, m.x1, e.y, k * c.w, m.W); return true; },
      step(e, m) { const T = tick(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty); for (let i = 0; i < T.hit; i++) if (U().inLane(e.x, e.y, m.x1, e.y, k0(e) * m.c.w)) { hurt(e, m.c); giveSt('psn', m.c.psn, e); } return m.t > m.end; } },
    gaze: { start(e, c) { if (!startMv(e, c, 'gaze', 'skill')) return false; const k = k0(e), m = e.mv; m.x1 = e.x + e.face * k * c.L; U().lane(e, e.x, e.y, m.x1, e.y, k * c.w, m.W); return true; },
      step(e, m) { const T = tick(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty); if (T.hit && U().inLane(e.x, e.y, m.x1, e.y, k0(e) * m.c.w)) { hurt(e, m.c); giveSt(m.c.st, m.c.dur, e); } return m.t > m.end; } },
    snare: { start(e, c) { if (!startMv(e, c, 'snare', 'skill')) return false; const k = k0(e), m = e.mv; m.x1 = e.x + e.face * k * c.L; U().lane(e, e.x, e.y, m.x1, e.y, k * c.w, m.W); return true; },
      step(e, m) { const T = tick(e, m); if (T.hit && U().inLane(e.x, e.y, m.x1, e.y, k0(e) * m.c.w)) { const tg = tgt(); for (const v of T.ev) evFx(e, v, tg.x, tg.y); hurt(e, m.c); m.pull = 14; m.px = e.x + e.face * k0(e) * 0.7; }
        if (m.pull > 0) { m.pull--; const tg = tgt(), nx = tg.x + (m.px - tg.x) * 0.2; if (SC.walkable(nx, tg.y)) tg.x = nx; } return m.t > m.end && !(m.pull > 0); } },
    /* 拋物線丟出：起手鎖定落點，飛 30 格；落地範圍傷害，山姥另留毒池 */
    lob: { start(e, c) { if (!startMv(e, c, 'lob', 'skill')) return false; U().circ(e, e.mv.tx, e.mv.ty, HH() * S(e.mv.ty) * c.r, e.mv.W + 30); return true; },
      step(e, m) { const T = tick(e, m), u = unitOf(e);
        for (const v of T.ev) { const r = u && u.fx && u.fx[v.fx]; if (r && v.sp !== 'impact_ground') { const [x, y] = Y.I.sock ? Y.I.sock(e, v.d || [0, 0]) : [e.x, e.y]; m.pj = { r, x0: x, y0: y, z0: e.y - y, t: 0 }; } }
        if (m.t >= m.W && !m.pj) { const r = u && u.fx && Object.values(u.fx).find(f => f.sp === 'projectile' || f.sp === 'caster'); if (r) m.pj = { r, x0: e.x + e.face * k0(e) * 0.4, y0: e.y, z0: k0(e) * 0.8, t: 0 }; }
        if (m.pj && !m.land) { m.pj.t++; if (m.pj.t >= 30) { m.land = 1; const k = HH() * S(m.ty); if (inC(m.tx, m.ty, k * m.c.r)) hurt(e, m.c); SC.shake = Math.max(SC.shake || 0, 3); G.FX.push({ k: 'dust', x: m.tx, y: m.ty, t: 0, life: 20 });
            const pr = u.fx.poison_pool; if (m.c.pool && pr) Y.ZN.push({ e, u, r: pr, x: m.tx, y: m.ty, t: 0, life: m.c.pool, rr: k * m.c.r * 1.3, m: m.c.pm, sc: fxK(e, u), flip: false, psn: 1 }); } }
        return m.land && m.t > m.end; },
      draw(e, m) { const p = m.pj; if (!p || m.land) return; const q = p.t / 30, x = p.x0 + (m.tx - p.x0) * q, gy = e.y + (m.ty - e.y) * q, z = p.z0 * (1 - q) + Math.sin(q * Math.PI) * k0(e) * 1.4, fr = A.frameAt({ f: p.r.f, loop: true }, p.t * TK); A.draw(unitOf(e), fr, x, gy - z, fxK(e, unitOf(e)) * 0.9, e.face < 0, 1); } },
    cry: { start(e, c) { if (!startMv(e, c, 'cry', 'skill')) return false; U().circ(e, e.x, e.y, k0(e) * c.r, e.mv.W); return true; },
      step(e, m) { const T = tick(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty); if (T.hit && inC(e.x, e.y, k0(e) * m.c.r)) { hurt(e, m.c); giveSt(m.c.st, m.c.dur, e); } return m.t > m.end; } },
    /* 鑽地：播技能→鑽地（藏起來、打不到）→移到目標腳下（預警）→竄出 */
    burrow: { start(e, c) { if (!startMv(e, c, 'burrow', 'skill')) return false; e.mv.nx = 1; return true; },
      step(e, m) { const u = unitOf(e), B = u.act.burrow, E = u.act.erupt; if (!B || !E) return m.t > m.end;
        const t1 = m.end, t2 = t1 + Math.ceil(A.dur(B) / TK), t3 = t2 + 36, t4 = t3 + Math.ceil(A.dur(E) / TK);
        if (m.t === t1) { m.an = 'burrow'; m.ta = m.t; m.ak = 1; evFx(e, { t: 'fx', fx: 'burrow_dust', sp: 'caster_ground' }, e.x, e.y); }
        if (m.t === t2) { e._hid = 1; const tg = tgt(); m.ex = tg.x; m.ey = tg.y; U().circ(e, m.ex, m.ey, HH() * S(m.ey) * m.c.r, 36); }
        if (m.t === t3) { if (SC.walkable(m.ex, m.ey)) { e.x = m.ex; e.y = m.ey; } e._hid = 0; m.an = 'erupt'; m.ta = m.t; m.ak = 1; }
        if (m.t > t3 && !m.hit && (m.t - t3) * TK >= (E.trgMs || 0)) { m.hit = 1; evFx(e, { t: 'fx', fx: 'eruption', sp: 'caster_ground' }, e.x, e.y); if (inC(e.x, e.y, k0(e) * m.c.r)) hurt(e, m.c); SC.shake = Math.max(SC.shake || 0, 4); }
        return m.t >= t4; } },
    /* 鵺：第一段尾蛇咬前方，第二段落雷打起手時鎖定的位置 */
    bite2: { start(e, c) { if (!startMv(e, c, 'bite2', 'skill')) return false; const m = e.mv; U().circ(e, m.tx, m.ty, HH() * S(m.ty) * c.r2, m.W + 24); return true; },
      step(e, m) { const T = tick(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty); for (let i = 0; i < T.hit; i++) { m.hn = (m.hn || 0) + 1; if (m.hn === 1) { if (inC(e.x + e.face * k0(e) * 0.8, e.y, k0(e) * m.c.r)) hurt(e, m.c); } else if (inC(m.tx, m.ty, HH() * S(m.ty) * m.c.r2)) hurt(e, m.c, m.c.m2 / m.c.m); } return m.t > m.end; } },
    /* 抓：起手到觸發格抓前方，抓到就播 grab（主角被定住），放手格扔到身後（狒狒）或捏碎（餓者髑髏） */
    seize: { start(e, c) { if (!startMv(e, c, 'seize', 'skill')) return false; U().circ(e, e.x + e.face * k0(e) * 0.7, e.y, k0(e) * c.r, e.mv.W); return true; },
      step(e, m) { const u = unitOf(e), G2 = u.act.grab, k = k0(e);
        if (!m.got && m.t === m.W) { if (G2 && tgt() === G.H && G.H.hp > 0 && inC(e.x + e.face * k * 0.7, e.y, k * m.c.r)) { m.got = m.t; m.an = 'grab'; m.ta = m.t; m.ak = 1; m.rec = G2; m.evi = 0; m.hi = 0; m.end = m.t + Math.ceil(A.dur(G2) / TK); stunH(m.end - m.t + 6); hurt(e, m.c); } }
        if (m.got) { const ft = (m.t - m.got) * TK, fi = i => (G2.f.slice(0, i).reduce((a, f) => a + f[6], 0)); if (!m.rl) { G.H.x = e.x + e.face * k * 0.55; G.H.y = e.y + 2; }
          for (const v of (G2.ev || [])) if (!m['e' + v.f] && ft >= v.ms) { m['e' + v.f] = 1; evFx(e, Object.assign({}, v, { ix: e.x - e.face * k * (m.c.throw || 0), iy: e.y }), e.x - e.face * k * (m.c.throw || 0), e.y); }
          if (G2.sq !== undefined && !m.sq && ft >= fi(G2.sq)) { m.sq = 1; hurt(e, m.c, m.c.m2 / m.c.m); SC.shake = Math.max(SC.shake || 0, 6); }
          if (G2.rel !== undefined && !m.rl && ft >= fi(G2.rel)) { m.rl = 1; if (m.c.throw) { const tx = e.x - e.face * k * m.c.throw; for (let i = 10; i >= 0; i--) { const x = e.x + (tx - e.x) * i / 10; if (SC.walkable(x, e.y)) { G.H.x = x; break; } } hurt(e, m.c, m.c.m2 / m.c.m); } G.H._stn = Math.min(G.H._stn || 0, 10); } }
        return m.t > m.end; } },
    /* 無臉怪：翻臉突襲（由偽裝觸發） */
    reveal: { start() { return false; },
      step(e, m) { const T = tick(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty); if (T.hit && inC(e.x + e.face * k0(e) * 0.6, e.y, k0(e) * m.c.r)) hurt(e, m.c); return m.t > m.end; } } };
  for (const k in KIND) Y.KIND[k] = KIND[k];
  (function reg() { const F = G.FOEAI; if (!F || !F.MV) return G.WAIT(reg, 50); for (const k in KIND) { const st = KIND[k].step; F.MV['ys_' + k] = { step(e, m) { const r = st(e, m); if (r) { nextAct(e, m); e._hid = 0; } return r; } }; } })();
  /* 拋物線物體畫在角色層之上（跟投射物同層） */
  (function hkD() { if (!G.drawLoot) return G.WAIT(hkD, 50); const d0 = G.drawLoot; G.drawLoot = function () { const r = d0.apply(this, arguments); for (const e of G.E) if (e.mv && e.mv.k === 'ys_lob') try { KIND.lob.draw(e, e.mv); } catch (x) {} return r; }; })();
  /* 火車、山姥毒池：ZN 的毒池讓主角中毒 */
  (function hkZ() { if (!G.heroStep) return G.WAIT(hkZ, 50); const hs = G.heroStep; G.heroStep = function () { for (const z of Y.ZN) if (z.psn && z.t % 30 === 15 && Math.hypot(H.x - z.x, (H.y - z.y) / 0.42) < z.rr) giveSt('psn', 90, z.e); return hs.apply(this, arguments); }; })();
  /* ---------- 被動 ---------- */
  const des = e => { const Yk = G.YK, i = Yk && Yk.isNew(e.type) && Yk.of(e.type); return i ? i.d.code : ''; };
  const hidden = e => e._hid || e._dg;
  (function hkO() { if (!G.oniStep) return G.WAIT(hkO, 50); const os0 = G.oniStep; G.oniStep = function (e) {
      if (!e || e.bb || e.boss) return os0.apply(this, arguments);
      if (!e._p3i) { e._p3i = 1; const c = des(e); e._p3 = c; const u = unitOf(e);
        if (c === 'Y055' && u && u.act.disguise && !e.hkq && !(G.HW && G.HW.fight) && !(G.TK && G.TK.LIVE && G.TK.LIVE.on)) {   /* 百鬼夜行、守城：走在行列裡、一波一波來的不扮村人（扮了就站在地圖邊不動，數字停在 29 過不去） */   /* 天下爭霸：不扮村人（裝成路人時看不見也打不到，探索永遠清不完） */ e._dg = 1; e.delay = 1e9; }
        else if (c === 'Y056' && u && u.act.emerge && !e.wv) { const n = Math.ceil(A.dur(u.act.emerge) / TK); e._an = { n: 'emerge', t0: G.t, u: G.t + n }; G.ANLOCK(e, n); e._ivT = G.t + n; }
        else if (c === 'Y057') { e._g0 = e.r0 || e.ratio; e._gi = 0; e._ga = e.atk; } }
      const c = e._p3;
      if (c === 'Y055' && e._dg) { e._an = { n: 'disguise', t0: e._an && e._an.n === 'disguise' ? e._an.t0 : G.t, u: G.t + 2 };
        const k = k0(e); if (e.hp < e.hpMax || Math.hypot(H.x - e.x, (H.y - e.y) * 1.6) < k * Y.SK.Y055.wake) { e._dg = 0; e.delay = 0; e._an = null; e._seenT = G.t; e.face = Math.sign(H.x - e.x) || 1; const F = U(), cc = conf(e); if (F && cc) { startMv(e, cc, 'reveal', 'skill'); } }
        else return; }
      if (c === 'Y057' && e.st !== 'dead' && !e.mv) { const k = k0(e), see = Math.sign(e.x - H.x) === H.face && Math.hypot(H.x - e.x, H.y - e.y) < k * 7;
        if (see && e._gi < 7) { e._gw = (e._gw || 0) + 1; if (e._gw >= 40) { e._gw = 0; e._gi++; const R = [1, 1.1429, 1.2857, 1.4286, 1.5714, 1.7143, 1.8571, 2][e._gi]; e.ratio = e.r0 = e._g0 * R; e.atk = Math.round(e._ga * (1 + (R - 1) * 0.6)); SC.shake = Math.max(SC.shake || 0, 2); G.FX.push({ k: 'dust', x: e.x, y: e.y, t: 0, life: 20 }); } } }
      if (e._crT) { if (e.st === 'dead') return os0.apply(this, arguments); if (G.t > e._crT) { e._crT = 0; e.hp = 0; e.st = 'dead'; e.t = 0; if (G.RPG && G.RPG.onKill) G.RPG.onKill(e); if (G.STORY && G.STORY.onKill) G.STORY.onKill(e); return; }
        if (e._crS > G.t) return; const u = unitOf(e); e._an = { n: 'crawl', t0: e._crA || (e._crA = G.t), u: G.t + 2 }; const dx = H.x - e.x, dy = H.y - e.y, d = Math.hypot(dx, dy) || 1, sp = 0.55; e.face = Math.sign(dx) || e.face;
        if (d > k0(e) * 0.4) { const nx = e.x + dx / d * sp, ny = e.y + dy / d * sp * 0.6; if (SC.walkable(nx, ny)) { e.x = nx; e.y = ny; } } else if (!(e._crH > G.t)) { e._crH = G.t + 40; G.hurtHero(e.atk * 0.35, e.x); }
        if (e.flash > 0) e.flash--; return; }
      const r = os0.apply(this, arguments);
      /* 二口女：普攻第 6 格後腦咬（背後判定） */
      if (c === 'Y058' && e.st === 'atk' && !e.mv && e.atkHit && !e._rb) { const u = unitOf(e), R = u && u.act.attack, ms = R && R.hitMs && R.hitMs[1]; if (ms !== undefined && e.t * TK >= e.atkMs * 0.48 * (ms / (R.hitMs[0] || ms))) { e._rb = 1; const rx = (H.x - e.x) * e.face, k = k0(e); if (rx < 10 && rx > -k * 0.9 && Math.abs(H.y - e.y) < 30) G.hurtHero(e.atk * 0.8, e.x); } }
      if (e.st !== 'atk') e._rb = 0;
      /* 熊的加攻到期 */
      if (e._raT && G.t > e._raT) { e.atk = e._ra0 || e.atk; e._raT = 0; }
      return r; }; })();
  /* 骨女：第一次被打倒→倒下（無敵）→再爬 5 秒；藏起來、偽裝中打不到 */
  (function hkDm() { if (!G.damageOni) return G.WAIT(hkDm, 50); const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) {
      if (!e || e.st === 'dead' || e.bb) return d0.apply(this, arguments); if (hidden(e)) return;
      if (e._p3 === undefined) e._p3 = des(e);
      if (e._p3 === 'Y059' && !e._cr1 && !e._crT) { e.hp += 1e9; let r; try { r = d0.apply(this, arguments); } finally { e.hp -= 1e9; }
        if (e.hp <= 0) { e._cr1 = 1; e.hp = 1; e.mv = null; e.st = 'walk'; const u = unitOf(e), n = u && u.act.death ? Math.ceil(A.dur(u.act.death) / TK) : 30; e._an = { n: 'death', t0: G.t, u: G.t + n }; e._crS = G.t + n; e._crT = G.t + n + (Y.SK.Y059.crawl || 300); e._ivT = G.t + n; }
        return r; }
      if (e._ivT > G.t) return; return d0.apply(this, arguments); }; })();
  /* 藏起來（鑽地中）不畫 */
  /* r3.765.0：小史萊姆死亡：同家族不是最後一隻＝這次不算任務擊殺（53_quest 計數看 e.qid）；導引照樣指到小史萊姆 */
  (function hkKl() { const R = G.RPG; if (!R || !R.onKill) return G.WAIT(hkKl, 50); const k1 = R.onKill; R.onKill = function (e) { if (e && e._fam && !e._famD) { e._famD = 1; if (--e._fam.n > 0) { const q = e.qid; e.qid = null; try { return k1.apply(this, arguments); } finally { e.qid = q; } } } return k1.apply(this, arguments); }; })();
  (function hkDr() { if (!G.drawOni) return G.WAIT(hkDr, 50); const dw = G.drawOni; G.drawOni = function (e) { if (e && e._hid) return; return dw.apply(this, arguments); }; })();
})();

/* ===== r3.560 合併：原 211_yskill4.js 全文（逐字搬入；本來就緊鄰載入，順序不變。原檔移到 js/_off 保留） ===== */
try {
(function () {
  'use strict';
  const Y = G.YSK; if (!Y || !Y.I || !Y.STN) return;
  const { startMv, ticks, evFx, inC, hurt, stunH, k0, unitOf, fxK, nextAct, tgt } = Y.I;
  const SC = G.SC, A = G.ANIM, H = G.H, TK = 1000 / 60, HH = G.FN.hh, S = G.FN.depth, U = () => G.FOEAI && G.FOEAI.U, ST = Y.status;
  Object.assign(Y.STN, { wt: ['重', '#c9a46a'], blind: ['砂', '#e0c27a'], dark: ['暗', '#8fb0ff'], dry: ['旱', '#ff8a4a'] });
  Object.assign(Y.SK, G.DATA['210_yskill3'].T_2);
  const giveSt = (k, n, src) => Y.giveSt(k, n, src);
  const sk = c => Y.SK[c] || {};
  /* ---------- 主角：子泣爺的重量（移動變慢）、乾旱地不能回血 ---------- */
  (function hkH() { if (!G.heroStep) return G.WAIT(hkH, 50); const hs0 = G.heroStep; G.heroStep = function () { const IN = G.IN, f = ST.wt > 0 ? Math.max(0.4, 1 - 0.15 * (ST.wtn || 1)) : 1;
      for (const z of Y.ZN) if (z.dry && Math.hypot(H.x - z.x, (H.y - z.y) / 0.42) < z.rr) { ST.dry = Math.max(ST.dry || 0, 20); break; }
      try { rlStep(); } catch (x) { console.warn('roll', x); }
      const hp0 = H.hp; if (f < 1 && IN) { IN.mx *= f; IN.my *= f; }
      let r; try { r = hs0.apply(this, arguments); } finally { if (f < 1 && IN) { IN.mx /= f; IN.my /= f; } }
      if (ST.dry > 0 && H.hp > hp0 && hp0 > 0) H.hp = hp0; return r; }; })();
  /* ---------- 畫面變暗：砂婆（整片砂黃）、青行燈（漆黑，只留燈和主角身邊一圈） ---------- */
  let cv = null;
  function shade() { const B = ST.blind > 0, D = ST.dark > 0; if (!B && !D || G.mode !== 'play' || !SC.toScreen) return; const c = G.ctx, W = G.LW, Hh = G.LH;
    if (!cv) cv = document.createElement('canvas'); if (cv.width !== W || cv.height !== Hh) { cv.width = W; cv.height = Hh; } const o = cv.getContext('2d');
    o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, W, Hh);
    const a = D ? Math.min(1, ST.dark / 20, (sk('Y074').dur - ST.dark + 1) / 12) : Math.min(1, ST.blind / 15, (sk('Y063').dur - ST.blind + 1) / 8);
    o.fillStyle = D ? `rgba(4,6,14,${0.9 * a})` : `rgba(58,40,14,${0.78 * a})`; o.fillRect(0, 0, W, Hh); o.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r) => { const g = o.createRadialGradient(x, y, r * 0.25, x, y, r); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); o.fillStyle = g; o.beginPath(); o.arc(x, y, r, 0, 6.283); o.fill(); };
    const ph = SC.toScreen(H.x, H.y - HH() * S(H.y) * 0.5, H.y); hole(ph.x, ph.y, D ? 70 : 95);
    if (D) for (const e of G.E) if (e._p4 === 'Y074' && e.st !== 'dead') { const k = k0(e), p = SC.toScreen(e.x + e.face * k * 0.25, e.y - k * (e.ratio || 1) * 0.55, e.y); hole(p.x, p.y, 150 + Math.sin(G.t * 0.2) * 6); }
    c.drawImage(cv, 0, 0, W, Hh); }
  (function hkUI() { if (!G.UI || !G.UI.draw) return G.WAIT(hkUI, 80); const ud = G.UI.draw; G.UI.draw = function () { try { shade(); } catch (x) { console.warn('shade', x); } return ud.apply(this, arguments); }; })();
  /* ---------- 雪童子大雪球（滾動物，畫在角色層之上） ---------- */
  const RL = Y.RL = [];
  function rlStep() { for (let i = RL.length - 1; i >= 0; i--) { const b = RL[i]; b.t++; const k = HH() * S(b.y), nx = b.x + b.d * k * b.c.sp;
      if (!SC.walkable(nx, b.y) || b.t > 200) { G.FX.push({ k: 'dust', x: b.x, y: b.y, t: 0, life: 20 }); RL.splice(i, 1); continue; } b.x = nx;
      const T = tgt(); if (T && T.hp > 0 && Math.hypot(T.x - b.x, (T.y - b.y) / 0.42) < k * b.c.r) { hurt(b.e, b.c); SC.shake = Math.max(SC.shake || 0, 5); G.FX.push({ k: 'dust', x: b.x, y: b.y, t: 0, life: 20 }); RL.splice(i, 1); } } }
  function rlDraw() { for (const b of RL) { const u = unitOf(b.e); if (!u || !b.r) continue; const fr = A.frameAt({ f: b.r.f, loop: true }, b.t * TK), k = HH() * S(b.y); A.draw(u, fr, b.x, b.y + k * 0.05, fxK(b.e, u) * 0.55 * Math.min(1, 0.5 + b.t / 30), b.d < 0, 1); } }
  (function hkD() { if (!G.drawLoot) return G.WAIT(hkD, 50); const d0 = G.drawLoot; G.drawLoot = function () { const r = d0.apply(this, arguments); try { rlDraw(); } catch (x) { console.warn('roll', x); } return r; }; })();
  (function hkSc() { if (!SC.enter) return G.WAIT(hkSc, 50); const e0 = SC.enter; SC.enter = function () { RL.length = 0; for (const k of ['wt', 'blind', 'dark', 'dry']) ST[k] = 0; return e0.apply(this, arguments); }; })();
  /* ---------- 新招式 ---------- */
  const front = (e, cx) => e.x + e.face * k0(e) * cx;
  const KIND = {
    /* 大百足：鑽到目標位置繞一圈，收緊時定身 */
    coil: { start(e, c) { const T = tgt(); if (!SC.walkable(T.x, T.y)) return false; if (!startMv(e, c, 'coil', 'skill', { sx: e.x, sy: e.y })) return false; const m = e.mv; m.x1 = T.x; m.y1 = T.y; U().circ(e, T.x, T.y, HH() * S(T.y) * c.r, m.W); return true; },
      step(e, m) { const T = ticks(e, m), w0 = Math.round(m.W * 0.4); if (m.t >= w0 && m.t <= m.W) { const q = (m.t - w0) / Math.max(1, m.W - w0); e.x = m.sx + (m.x1 - m.sx) * q; e.y = m.sy + (m.y1 - m.sy) * q; }
        for (const v of T.ev) evFx(e, Object.assign({}, v, { lock: 1 }), m.x1, m.y1);
        if (T.hit && !m.hit) { m.hit = 1; if (inC(m.x1, m.y1, HH() * S(m.y1) * m.c.r)) { hurt(e, m.c); stunH(m.c.stn); } SC.shake = Math.max(SC.shake || 0, 4); } return m.t > m.end; } },
    /* 子泣爺：抱上背，越抱越重；閃身或被打會放手 */
    cling: { start(e, c) { if (!startMv(e, c, 'cling', 'skill')) return false; U().circ(e, front(e, 0.5), e.y, k0(e) * c.r, e.mv.W); return true; },
      step(e, m) { const k = k0(e), u = unitOf(e);
        if (!m.got && m.t === m.W) { if (tgt() === H && H.hp > 0 && !(H.inv > 0) && inC(front(e, 0.5), e.y, k * m.c.r)) { m.got = m.t; e._cl = 1; if (u.act.grab) { m.an = 'grab'; m.ta = m.t; m.ak = 1; } m.end = m.t + m.c.hold; } }
        if (!m.got) return m.t > m.end;
        const dt = m.t - m.got, rel = !e._cl || H.hp <= 0 || (H.act && /dodge|dash/.test(H.act.kind)) || dt >= m.c.hold;
        if (rel) { e._cl = 0; ST.wt = 0; ST.wtn = 0; const x = H.x - H.face * k * 0.8; if (SC.walkable(x, H.y)) e.x = x; e.stun = Math.max(e.stun || 0, 30); return true; }
        e.x = H.x - H.face * k * 0.2; e.y = H.y - 1; e.face = H.face; ST.wt = 4; ST.wtn = Math.min(4, 1 + Math.floor(dt / 60));
        if (dt % 60 === 30) { G.hurtHero(e.atk * m.c.m * ST.wtn, e.x); Y.fx(e, 'weight', H.x, H.y); } return false; } },
    /* 砂婆：前方撒砂，打中畫面變暗 2 秒 */
    sand: { start(e, c) { if (!startMv(e, c, 'sand', 'skill')) return false; const m = e.mv; m.x1 = front(e, c.L); U().lane(e, e.x, e.y, m.x1, e.y, k0(e) * c.w, m.W); return true; },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, tgt().x, tgt().y);
        if (!m.h && m.t >= m.W) { m.h = 1; if (!(m.rec.ev || []).length) Y.fx(e, 'sand_blind', front(e, 0.9), e.y - k0(e) * 0.4);
          if (U().inLane(e.x, e.y, m.x1, e.y, k0(e) * m.c.w)) { hurt(e, m.c); giveSt('blind', m.c.dur, e); } } return m.t > m.end; } },
    /* 釣瓶落：升上樹梢→移到目標頭上（預警）→砸下，連三次 */
    drop3: { start(e, c) { if (!startMv(e, c, 'drop3', 'skill')) return false; e.mv.nx = 1; return true; },
      step(e, m) { const u = unitOf(e), D = u.act.drop, R = u.act.rise; if (!D || !R) return m.t > m.end; const nD = Math.ceil(A.dur(D) / TK), nR = Math.ceil(A.dur(R) / TK), P = 30 + nD + nR, hm = Math.round(((D.hitMs && D.hitMs[0]) || A.dur(D) * 0.8) / TK);
        const t = m.t - m.end; if (t < 0) return false; const i = Math.floor(t / P), q = t % P; if (i >= m.c.n) { e._hid = 0; return true; }
        if (q === 0) { e._hid = 1; const T = tgt(); m.x1 = T.x; m.y1 = T.y; U().circ(e, m.x1, m.y1, HH() * S(m.y1) * m.c.r, 30); }
        if (q === 30) { if (SC.walkable(m.x1, m.y1)) { e.x = m.x1; e.y = m.y1; } e._hid = 0; m.an = 'drop'; m.ta = m.t; m.ak = 1; m.dh = 0; }
        if (q === 30 + hm && !m.dh) { m.dh = 1; evFx(e, { t: 'fx', fx: 'drop_dust', sp: 'caster_ground' }, e.x, e.y); if (inC(e.x, e.y, k0(e) * m.c.r)) hurt(e, m.c); SC.shake = Math.max(SC.shake || 0, 4); }
        if (q === 30 + nD) { m.an = 'rise'; m.ta = m.t; m.ak = 1; } return false; } },
    /* 朧車：直線全力衝撞；撞到牆就暈（這段可以放心打） */
    ram: { start(e, c) { const T = tgt(), a = Math.atan2(T.y - e.y, T.x - e.x); if (!startMv(e, c, 'ram', 'skill')) return false; const m = e.mv, k = k0(e); m.dx = Math.cos(a); m.dy = Math.sin(a) * 0.6; m.go = 0;
        U().lane(e, e.x, e.y, e.x + m.dx * k * c.L, e.y + m.dy * k * c.L, k * 0.6, m.W); return true; },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, Object.assign({}, v, { lock: 1 }), e.x, e.y); if (m.t < m.W) return false; const k = k0(e), u = unitOf(e);
        if (m.ws) { return m.t > m.ws + m.c.ws; }
        const nx = e.x + m.dx * k * 0.11, ny = e.y + m.dy * k * 0.11; m.go += k * 0.11;
        if (!SC.walkable(nx, ny)) { m.ws = m.t; if (u.act.wall_stun) { m.an = 'wall_stun'; m.ta = m.t; m.ak = 1; } Y.fx(e, 'cart_crash', front(e, 0.6), e.y - k * 0.5); SC.shake = Math.max(SC.shake || 0, 7); e._dmgUp = G.t + m.c.ws; return false; }
        e.x = nx; e.y = ny; if (m.t % 6 === 0) G.FX.push({ k: 'dust', x: e.x - e.face * k * 0.4, y: e.y, t: 0, life: 16 });
        if (!m.hit && inC(front(e, 0.4), e.y, k * 0.6)) { m.hit = 1; hurt(e, m.c); stunH(m.c.stn); }
        return m.go >= k * m.c.L; } },
    /* 手長足長：第 5 格長手抓住、第 7 格長腳踢飛 */
    combo2: { start(e, c) { if (!startMv(e, c, 'combo2', 'skill')) return false; U().circ(e, front(e, c.cx), e.y, k0(e) * c.r, e.mv.W); return true; },
      step(e, m) { const T = ticks(e, m), k = k0(e); for (const v of T.ev) evFx(e, v, m.tx, m.ty);
        for (let i = 0; i < T.hit; i++) { m.hn = (m.hn || 0) + 1; if (m.hn === 1) { if (inC(front(e, m.c.cx), e.y, k * m.c.r)) { m.g = 1; hurt(e, m.c, 1); stunH(20); if (tgt() === H) { H.x = front(e, 0.6); } } }
          else if (m.g || inC(front(e, m.c.cx), e.y, k * m.c.r)) { U().hurt(e, m.c.m2, m.c.kb); SC.shake = Math.max(SC.shake || 0, 5); } } return m.t > m.end; } },
    /* 獏：鼻子吸夢，吸走主角身上的增益，每吸一種自己回 5% 血 */
    dream: { start(e, c) { if (!startMv(e, c, 'dream', 'skill')) return false; const m = e.mv; m.x1 = front(e, c.L); U().lane(e, e.x, e.y, m.x1, e.y, k0(e) * c.w, m.W); return true; },
      step(e, m) { const T = ticks(e, m); if (!m.h && m.t >= m.W) { m.h = 1; if (U().inLane(e.x, e.y, m.x1, e.y, k0(e) * m.c.w)) { hurt(e, m.c); const B = G.BUFF;
            if (tgt() === H && B) { const n = Object.keys(B.t).filter(k => B.t[k] > 0).length; B.clear(); Y.fx(e, 'dream_drain', H.x, H.y - HH() * S(H.y) * 0.5); if (n) { const d = Math.round(e.hpMax * 0.05 * n); e.hp = Math.min(e.hpMax, e.hp + d); G.NUMS.push({ x: e.x, y: e.y - k0(e) * (e.ratio || 1) - 6, v: '+' + d, heal: true, t: 0 }); G.UI.toast && G.UI.toast('增益被獏吸走了'); } } } }
        for (const v of T.ev) evFx(e, v, m.tx, m.ty); return m.t > m.end; } },
    /* 雪童子：一組只滾一顆大雪球，直線滾到撞人或撞牆 */
    roll: { start(e, c) { if (RL.some(b => Math.hypot(b.x - e.x, b.y - e.y) < k0(e) * 8)) return false; if (!startMv(e, c, 'roll', 'skill')) return false; U().lane(e, e.x, e.y, front(e, 6), e.y, k0(e) * c.r, e.mv.W); return true; },
      step(e, m) { const T = ticks(e, m), u = unitOf(e);
        if (!m.go && m.t >= m.W) { m.go = 1; if (u && u.fx.giant_snowball && !RL.some(b => Math.hypot(b.x - e.x, b.y - e.y) < k0(e) * 8)) RL.push({ e, c: m.c, r: u.fx.giant_snowball, x: front(e, 0.6), y: e.y, d: e.face, t: 0 });
          for (const o of G.E) if (o !== e && o.type === e.type && o.st !== 'dead' && Math.hypot(o.x - e.x, o.y - e.y) < k0(e) * 3) { o.face = e.face; o._an = { n: 'skill', t0: G.t, u: G.t + 20 }; } }
        for (const v of T.ev) if (v.fx !== 'giant_snowball') evFx(e, v, m.tx, m.ty); return m.t > m.end; } },
    /* 青行燈：熄燈，周圍漆黑 4 秒，只剩牠的燈和主角身邊一圈 */
    dark: { start(e, c) { return startMv(e, c, 'dark', 'skill'); },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty); if (!m.h && m.t >= m.W) { m.h = 1; if (Math.hypot(H.x - e.x, H.y - e.y) < k0(e) * m.c.r) giveSt('dark', m.c.dur, e); } return m.t > m.end; } },
    /* 饕餮：張口吸入，把主角吸到嘴邊咬一口 */
    inhale: { start(e, c) { if (!startMv(e, c, 'inhale', 'skill')) return false; e.mv.nx = 1; U().circ(e, front(e, 0.7), e.y, k0(e) * 1.2, e.mv.W); return true; },
      step(e, m) { ticks(e, m); if (m.t < m.end) return false; const u = unitOf(e), k = k0(e);
        if (!m.ih) { m.ih = m.t; if (u.act.inhale) { m.an = 'inhale'; m.ta = m.t; m.ak = 1; } m.vx = Y.fx(e, 'inward_vortex', front(e, 0.9), e.y - k * (e.ratio || 1) * 0.35, { loop: 1, life: m.c.dur }); }
        const dt = m.t - m.ih, T = tgt(), mx = front(e, 0.7), d = Math.hypot(T.x - mx, (T.y - e.y) / 0.6);
        if (!m.bit && T.hp > 0 && d < k * m.c.R) { const p = k * 0.035 * (1.2 - d / (k * m.c.R)), nx = T.x + (mx - T.x) / (d || 1) * p, ny = T.y + (e.y - T.y) / (d || 1) * p * 0.6; if (SC.walkable(nx, ny)) { T.x = nx; T.y = ny; } }
        if (!m.bit && d < k * 0.75) { m.bit = 1; hurt(e, m.c); SC.shake = Math.max(SC.shake || 0, 6); if (m.vx) m.vx.life = m.vx.t + 6; return false; }
        if (m.bit) { if (!m.bt) m.bt = dt + 20; return dt >= m.bt; } return dt >= m.c.dur; } },
    /* 混沌：周圍敵我隨機換位置 */
    chaos: { start(e, c) { if (!startMv(e, c, 'chaos', 'skill')) return false; U().circ(e, e.x, e.y, k0(e) * c.r, e.mv.W); return true; },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty);
        if (!m.h && m.t >= m.W) { m.h = 1; const k = k0(e), R = k * m.c.r, L = [], P = G.PARTY && G.PARTY.list;
          if (H.hp > 0 && Math.hypot(H.x - e.x, H.y - e.y) < R) L.push(H); if (P) for (const q of P) if (q.hp > 0 && q.st !== 'down' && Math.hypot(q.x - e.x, q.y - e.y) < R) L.push(q);
          for (const o of G.E) if (o !== e && o.st !== 'dead' && !o.bb && !o.boss && !o._hid && Math.hypot(o.x - e.x, o.y - e.y) < R) L.push(o);
          if (L.length >= 2) { const pos = L.map(o => [o.x, o.y]); for (let i = pos.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * i); [pos[i], pos[j]] = [pos[j], pos[i]]; }
            L.forEach((o, i) => { o.x = pos[i][0]; o.y = pos[i][1]; Y.fx(e, 'chaos_swap', o.x, o.y - k * 0.5); }); stunH(m.c.stn); SC.shake = Math.max(SC.shake || 0, 4); } }
        return m.t > m.end; } },
    /* 管狐：分出 2 隻分身，分身打一下就散 */
    split: { start(e, c) { if (e._dec || G.E.some(o => o._dec && o.ysm === e && o.st !== 'dead')) return false; return startMv(e, c, 'split', 'skill'); },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty);
        if (!m.h && m.t >= m.W) { m.h = 1; const k = k0(e), L = [e];
          for (let i = 0; i < m.c.n; i++) { const x = e.x + (i ? -1 : 1) * k * 0.9, y = e.y + (i ? 20 : -20); if (!SC.walkable(x, y)) continue; const o = G.spawnOni(x, y, 0, e.lv, e.type);
            if (o) { o._dec = 1; o.ysm = e; o.die = G.t + 480; o.hp = o.hpMax = 1; o.atk = Math.round(e.atk * 0.3); o._ysk = null; o.noLoot = 1; o._seenT = G.t; o.delay = 0; L.push(o); } }
          if (L.length > 1) { const j = Math.floor(Math.random() * L.length), o = L[j]; if (o !== e) { const x = e.x, y = e.y; e.x = o.x; e.y = o.y; o.x = x; o.y = y; } }
          if (!(m.rec.ev || []).length) for (const o of L) Y.fx(e, 'fox_split', o.x, o.y - k * 0.4); } return m.t > m.end; } },
    /* 檮杌：硬化，一次疊 4 層減傷 */
    harden: { start(e, c) { return startMv(e, c, 'harden', 'skill'); },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty); if (!m.h && m.t >= m.W) { m.h = 1; stack(e, m.c.n); if (!(m.rec.ev || []).length) Y.fx(e, 'hide_harden', e.x, e.y - k0(e) * (e.ratio || 1) * 0.5); } return m.t > m.end; } },
    /* 覺：讀心，下一招一定看穿 */
    read: { start(e, c) { if (!startMv(e, c, 'read', 'skill')) return false; e.mv.nx = 1; return true; },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty); if (!m.h && m.t >= m.W) { m.h = 1; e._rdC = 0; Y.fx(e, 'mind_read', e.x, e.y - k0(e) * (e.ratio || 1) * 0.7); } return m.t > m.end; } },
    /* 旱魃：熱浪，身邊一圈留下乾旱地 */
    drought: { start(e, c) { if (!startMv(e, c, 'drought', 'skill')) return false; U().circ(e, e.x, e.y, k0(e) * c.r, e.mv.W); return true; },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty);
        if (!m.h && m.t >= m.W) { m.h = 1; const k = k0(e); if (inC(e.x, e.y, k * m.c.r)) hurt(e, m.c); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; dry(e, e.x + Math.cos(a) * k * 0.9, e.y + Math.sin(a) * k * 0.4, 300); } } return m.t > m.end; } } };
  for (const k in KIND) Y.KIND[k] = KIND[k];
  (function reg() { const F = G.FOEAI; if (!F || !F.MV) return G.WAIT(reg, 50); for (const k in KIND) { const st = KIND[k].step; F.MV['ys_' + k] = { step(e, m) { const r = st(e, m); if (r) { nextAct(e, m); e._hid = 0; e._cl = 0; } return r; } }; } })();
  /* ---------- 被動 ---------- */
  function stack(e, n) { e._st4 = Math.min(10, (e._drT > G.t && e._st4 ? e._st4 : 0) + n); e._dr = e._st4 * 0.06; e._drT = G.t + 180; }
  function dry(e, x, y, life) { const u = unitOf(e), r = u && u.fx && u.fx.drought; if (!r || !SC.walkable(x, y)) return; if (Y.ZN.filter(z => z.dry).length > 40) return;
    Y.ZN.push({ e, u, r, x, y, t: 0, life, rr: k0(e) * 0.45, m: 0.1, sc: fxK(e, u) * 0.75, flip: Math.random() < 0.5, dry: 1 }); }
  const des = e => { const Yk = G.YK, i = Yk && Yk.isNew(e.type) && Yk.of(e.type); return i ? i.d.code : ''; };
  (function hkO() { if (!G.oniStep) return G.WAIT(hkO, 50); const os0 = G.oniStep; G.oniStep = function (e) {
      if (!e || e.bb || e.boss) return os0.apply(this, arguments);
      if (e._p4 === undefined) e._p4 = des(e);
      const c = e._p4, a0 = e.atkHit; const r = os0.apply(this, arguments); if (e.st === 'dead') return r;
      /* 旱魃：走過留下乾旱地 */
      if (c === 'Y079' && G.t % 24 === 0 && !e.mv && (e.st === 'walk' || e.st === 'chase')) { const p = e._dp; if (!p || Math.hypot(p[0] - e.x, p[1] - e.y) > k0(e) * 0.5) { e._dp = [e.x, e.y]; dry(e, e.x, e.y, 240); } }
      /* 大蝦蟇：普攻舌頭命中把主角拉近 */
      if (c === 'Y068' && e.st === 'atk' && !a0 && e.atkHit) { const k = k0(e), rx = (H.x - e.x) * e.face; if (rx > 0 && rx < k * sk('Y068').pull && Math.abs(H.y - e.y) < 34 && H.hp > 0) { const x = front(e, 0.7); if (SC.walkable(x, H.y)) H.x = x; G.H._stn = Math.max(G.H._stn || 0, 12); } }
      return r; }; })();
  (function hkDm() { if (!G.damageOni) return G.WAIT(hkDm, 50); const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) {
      if (!e || e.st === 'dead' || e.bb || e.boss) return d0.apply(this, arguments);
      if (e._p4 === undefined) e._p4 = des(e); const c = e._p4;
      /* 管狐分身：打一下就散 */
      if (e._dec) { Y.fx(e, 'fox_split', e.x, e.y - k0(e) * 0.4); e.hp = 0; e.st = 'dead'; e.t = 0; e.noLoot = 1; return; }
      if (e._cl) e._cl = 0;   // 子泣爺被打就放手
      /* 覺：每 6 秒看穿一次 */
      const busy = e.mv && /^(ys_|chg$)/.test(e.mv.k);
      if (c === 'Y069' && !busy && !(e._rdC > G.t)) { e.mv = null; e.st = 'walk'; const u = unitOf(e), k = k0(e); e._rdC = G.t + (sk('Y069').dcd || 360);
        if (u && u.act.dodge) { const n = Math.ceil(A.dur(u.act.dodge) / TK); e._an = { n: 'dodge', t0: G.t, u: G.t + n }; e.stun = Math.max(e.stun || 0, n); e._ivT = G.t + n; }
        const x = e.x - Math.sign(H.x - e.x || 1) * k * 0.9; if (SC.walkable(x, e.y)) e.x = x; Y.fx(e, 'mind_read', e.x, e.y - k * (e.ratio || 1) * 0.6); return; }
      /* 刑天：正面被打舉盾 */
      if (c === 'Y080' && !busy && !(e._gdC > G.t) && Math.sign(H.x - e.x) === e.face) { const u = unitOf(e); e._gdC = G.t + 240;
        if (u && u.act.guard) { const n = Math.ceil(A.dur(u.act.guard) / TK); e._an = { n: 'guard', t0: G.t, u: G.t + n }; e.stun = Math.max(e.stun || 0, n); e._dr = 0.85; e._drT = G.t + n; }
        Y.fx(e, 'shield_contact', front(e, 0.5), e.y - k0(e) * 0.6); }
      if (e._dmgUp > G.t) mult *= 1.3;   // 朧車撞牆暈住：多吃 30%
      const hp0 = H.hp, eh = e.hp, r = d0.call(this, e, mult, big, fc, opt);
      if (ST.dry > 0 && H.hp > hp0) H.hp = hp0;   // 乾旱：吸血無效
      if (c === 'Y077' && e.hp < eh && e.st !== 'dead') { stack(e, 1); if (e._st4 % 3 === 0) Y.fx(e, 'hide_harden', e.x, e.y - k0(e) * (e.ratio || 1) * 0.5); }
      return r; }; })();
  (function hkDr() { if (!G.drawOni) return G.WAIT(hkDr, 50); const dw = G.drawOni; G.drawOni = function (e) { if (e && e._dec && e.st !== 'dead') { const c = G.ctx, a = c.globalAlpha; c.globalAlpha = a * 0.78; try { return dw.apply(this, arguments); } finally { c.globalAlpha = a; } } return dw.apply(this, arguments); }; })();
})();
} catch (e) { console.error('210_yskill3 原211段', e); }

/* ===== r3.560 合併：原 212_yskill5.js 全文（逐字搬入；本來就緊鄰載入，順序不變。原檔移到 js/_off 保留） ===== */
try {
(function () {
  'use strict';
  const Y = G.YSK; if (!Y || !Y.I || !Y.STN) return;
  const { startMv, ticks, evFx, inC, hurt, stunH, k0, unitOf, nextAct, tgt, shoot } = Y.I;
  const SC = G.SC, A = G.ANIM, H = G.H, TK = 1000 / 60, U = () => G.FOEAI && G.FOEAI.U, ST = Y.status;
  Object.assign(Y.STN, { pet: ['石', '#b8b2a4'], chill: ['冷', '#9fd8ff'] });
  Object.assign(Y.SK, G.DATA['210_yskill3'].T_3);
  /* ---------- 主角：石化、冷 → 變慢 ---------- */
  (function hkH() { if (!G.heroStep) return G.WAIT(hkH, 50); const hs0 = G.heroStep; G.heroStep = function () { const IN = G.IN, f = (ST.pet > 0 ? 0.6 : 1) * (ST.chill > 0 ? 0.7 : 1);
      if (f < 1 && IN) { IN.mx *= f; IN.my *= f; } try { return hs0.apply(this, arguments); } finally { if (f < 1 && IN) { IN.mx /= f; IN.my /= f; } } }; })();
  (function hkSc() { if (!SC.enter) return G.WAIT(hkSc, 50); const e0 = SC.enter; SC.enter = function () { ST.pet = 0; ST.chill = 0; return e0.apply(this, arguments); }; })();
  const front = (e, cx) => e.x + e.face * k0(e) * cx;
  const fireHit = () => { try { const a = G.MAGA && G.MAGA.AG && G.MAGA.AG(); return !!(a && a.cnt && a.cnt.fire > 0); } catch (x) { return false; } };
  const playAn = (m, n) => { m.an = n; m.ta = m.t; m.ak = 1; };
  /* 只留指定特效事件（拋物線類：炸彈本體飛出去，爆風落地才放） */
  const onlyEv = (m, keep) => { const R = m.rec; m.rec = Object.assign({}, R, { ev: (R.ev || []).filter(v => keep(v)) }); };
  const KIND = {
    /* 狼人：長嚎，自己和附近狼人攻速 ×1.5 */
    haste: { start(e, c) { return startMv(e, c, 'haste', 'skill'); },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, e.x, e.y); if (!m.h && m.t >= m.W) { m.h = 1; const k = k0(e); for (const o of G.E) if (o.st !== 'dead' && o.type === e.type && Math.hypot(o.x - e.x, (o.y - e.y) * 1.6) < k * m.c.r) o._hs = G.t + m.c.dur; } return m.t > m.end; } },
    /* 吸血鬼：化蝠（藏身）飛到目標背後 → 還原 → 爪擊吸血 */
    bats: { start(e, c) { if (!startMv(e, c, 'bats', 'skill')) return false; e.mv.nx = 1; return true; },
      step(e, m) { const u = unitOf(e), Tf = u.act.transform, Rs = u.act.restore; ticks(e, m); if (m.t < m.end) return false; const k = k0(e);
        if (!m.p) { m.p = 1; m.t1 = m.t; if (Tf) playAn(m, 'transform'); }
        const nT = Tf ? Math.ceil(A.dur(Tf) / TK) : 10, nR = Rs ? Math.ceil(A.dur(Rs) / TK) : 10, t2 = m.t1 + nT, t3 = t2 + 30, t4 = t3 + nR;
        if (m.t === t2) { e._hid = 1; e._ivT = t3 - m.t + G.t; const T = tgt(); m.sx = e.x; m.sy = e.y; m.x1 = T.x - (T.face || 1) * k * 0.8; m.y1 = T.y; if (!SC.walkable(m.x1, m.y1)) m.x1 = T.x + (T.face || 1) * k * 0.8;
          m.bt = Y.fx(e, 'bat_swarm', e.x, e.y - k * 0.6, { loop: 1, life: 32, at: () => { const q = Math.min(1, (m.t - t2) / 30); return [m.sx + (m.x1 - m.sx) * q, m.sy + (m.y1 - m.sy) * q - k * 0.6]; } }); }
        if (m.t === t3) { if (SC.walkable(m.x1, m.y1)) { e.x = m.x1; e.y = m.y1; } e._hid = 0; e.face = Math.sign(tgt().x - e.x) || e.face; if (Rs) playAn(m, 'restore'); U().circ(e, front(e, 0.5), e.y, k * m.c.r, nR); }
        if (m.t === t4) { if (inC(front(e, 0.5), e.y, k * m.c.r)) { const h0 = tgt().hp; hurt(e, m.c); const d = Math.max(0, h0 - tgt().hp); if (d) { e.hp = Math.min(e.hpMax, e.hp + Math.round(d * m.c.heal)); Y.fx(e, 'drain', front(e, 0.5), e.y - k * 0.5); } } }
        return m.t > t4 + 6; } },
    /* 哥布林炸彈、獨眼巨人大石：沿用 210 的拋物線，落地放爆風 */
    bomb: { start(e, c) { if (!Y.KIND.lob.start(e, c)) return false; e.mv.k = 'ys_bomb'; onlyEv(e.mv, v => v.fx !== 'blast'); return true; },
      step(e, m) { const r = Y.KIND.lob.step(e, m); if (m.land && !m.bl) { m.bl = 1; Y.fx(e, 'blast', m.tx, m.ty); SC.shake = Math.max(SC.shake || 0, 5); } return r; } },
    boulder: { start(e, c) { if (!Y.KIND.lob.start(e, c)) return false; e.mv.k = 'ys_boulder'; return true; },
      step(e, m) { return Y.KIND.lob.step(e, m); } },
    /* 巨魔：每秒回 5% 血、4 秒；被火屬性打中就中斷 */
    regen: { start(e, c) { if (e.hp > e.hpMax * c.low) return false; return startMv(e, c, 'regen', 'skill'); },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, e.x, e.y); if (!m.h && m.t >= m.W) { m.h = 1; e._rgT = G.t + m.c.dur; e._rgA = Math.round(e.hpMax * m.c.hp); } return m.t > m.end; } },
    /* 石像鬼：石化 2 秒（無敵）→ 碎石反擊 */
    stone2: { start(e, c) { if (!Y.KIND.stone.start(e, c)) return false; e.mv.k = 'ys_stone2'; return true; },
      step(e, m) { if (!m.cr) { const r = Y.KIND.stone.step(e, m); if (m.st0 && m.c.dr >= 1) e._ivT = G.t + 2; if (!r) return false; m.cr = m.t; e._ivT = 0; U().circ(e, e.x, e.y, k0(e) * m.c.r, 8); return false; }
        if (m.t === m.cr + 8) { Y.fx(e, 'stone_crack', e.x, e.y - k0(e) * 0.5); SC.shake = Math.max(SC.shake || 0, 4); if (inC(e.x, e.y, k0(e) * m.c.r)) hurt(e, m.c); }
        return m.t > m.cr + 20; } },
    /* 獅鷲：高空俯衝，命中就抓起來甩到後方 */
    swoop: { start(e, c) { if (!Y.KIND.leap.start(e, c)) return false; e.mv.k = 'ys_swoop'; return true; },
      step(e, m) { const r = Y.KIND.leap.step(e, m); if (m.hit && !m.sw) { m.sw = 1; const k = k0(e); if (tgt() === H && H.hp > 0 && inC(e.x, e.y, k * m.c.r)) { stunH(m.c.lift); m.lf = m.t; m.lx = H.x; m.tx2 = e.x - e.face * k * m.c.throw; } }
        if (m.lf) { const q = Math.min(1, (m.t - m.lf) / 24), x = m.lx + (m.tx2 - m.lx) * q; if (SC.walkable(x, H.y)) H.x = x; if (q >= 1) m.lf = 0; return false; } return r; } },
    /* 鷹身女妖：尖叫羽刃，扇形三支 */
    fan: { start(e, c) { return startMv(e, c, 'fan', 'skill'); },
      step(e, m) { const T = ticks(e, m), tg = tgt(); for (const v of T.ev) { const u = unitOf(e), r = u && u.fx[v.fx]; if (r && r.sp === 'projectile') for (const a of [-14, 0, 14]) shoot(e, Object.assign({}, v, { ang: (v.ang || 0) + a }), tg.x, tg.y, m.c.m); else evFx(e, v, tg.x, tg.y); } return m.t > m.end; } },
    /* 蛇髮女妖：石化凝視；背對她就躲得掉 */
    medusa: { start(e, c) { if (!startMv(e, c, 'medusa', 'skill')) return false; const m = e.mv; m.x1 = front(e, c.L); U().lane(e, e.x, e.y, m.x1, e.y, k0(e) * c.w, m.W); return true; },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty);
        if (T.hit && U().inLane(e.x, e.y, m.x1, e.y, k0(e) * m.c.w)) { const T2 = tgt(), back = T2 === H && H.face === Math.sign(H.x - e.x); if (!back) { hurt(e, m.c); stunH(m.c.stn); Y.giveSt('pet', m.c.stn, e); } } return m.t > m.end; } } };
  for (const k in KIND) Y.KIND[k] = KIND[k];
  (function reg() { const F = G.FOEAI; if (!F || !F.MV) return G.WAIT(reg, 50); for (const k in KIND) { const st = KIND[k].step; F.MV['ys_' + k] = { step(e, m) { const r = st(e, m); if (r) { nextAct(e, m); e._hid = 0; } return r; } }; } })();
  /* 拋物線物體（炸彈、大石）畫在角色層之上 */
  (function hkD() { if (!G.drawLoot) return G.WAIT(hkD, 50); const d0 = G.drawLoot; G.drawLoot = function () { const r = d0.apply(this, arguments); for (const e of G.E) if (e.mv && (e.mv.k === 'ys_bomb' || e.mv.k === 'ys_boulder')) try { Y.KIND.lob.draw(e, e.mv); } catch (x) {} return r; }; })();
  /* ---------- 被動 ---------- */
  const des = e => { const Yk = G.YK, i = Yk && Yk.isNew(e.type) && Yk.of(e.type); return i ? i.d.code : ''; };
  (function hkO() { if (!G.oniStep) return G.WAIT(hkO, 50); const os0 = G.oniStep; G.oniStep = function (e) {
      if (!e || e.bb || e.boss) return os0.apply(this, arguments);
      if (e._p5 === undefined) { e._p5 = des(e); const u = unitOf(e);
        if (e._p5 === 'Y090' && u && u.act.emerge && !e._ns) { const n = Math.ceil(A.dur(u.act.emerge) / TK); e._an = { n: 'emerge', t0: G.t, u: G.t + n }; G.ANLOCK(e, n); e._ivT = G.t + n; } }
      if (e._spT && G.t >= e._spT && e.st !== 'dead') splitNow(e);
      const r = os0.apply(this, arguments); if (e.st === 'dead') return r;
      /* 狼人長嚎：攻速 ×1.5（隔格多跑一次普攻／走路，不碰招式） */
      if (e._hs > G.t && !e.mv && G.t % 2 === 0 && (e.st === 'atk' || e.st === 'walk')) os0.apply(this, arguments);
      /* 巨魔回血 */
      if (e._rgT > G.t && G.t % 60 === 0 && e.hp < e.hpMax) { e.hp = Math.min(e.hpMax, e.hp + e._rgA); G.NUMS.push({ x: e.x, y: e.y - k0(e) * (e.ratio || 1) - 6, v: '+' + e._rgA, heal: true, t: 0 }); if (G.t % 120 === 0) Y.fx(e, 'regrowth', e.x, e.y - k0(e) * 0.5); }
      return r; }; })();
  (function hkDm() { if (!G.damageOni) return G.WAIT(hkDm, 50); const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) {
      if (!e || e.st === 'dead' || e.bb || e.boss) return d0.apply(this, arguments);
      if (e._p5 === undefined) e._p5 = des(e);
      if (e._rgT > G.t && fireHit()) { e._rgT = 0; G.UI.toast && G.UI.toast('火燒斷了巨魔的回血'); }
      if (e._p5 !== 'Y091' || e._ns) return d0.apply(this, arguments);
      /* 史萊姆：第一次被打倒 → 播分裂，換成 2 隻小的 */
      e.hp += 1e9; let r; try { r = d0.apply(this, arguments); } finally { e.hp -= 1e9; }
      if (e.hp > 0) return r;
      const u = unitOf(e), Sp = u && u.act.split, n = Sp ? Math.ceil(A.dur(Sp) / TK) : 20; e._ns = 1; e.hp = 1; e.mv = null; e.st = 'walk'; e._ivT = G.t + n + 2; e.stun = n + 2; e._an = { n: 'split', t0: G.t, u: G.t + n + 2 }; e.noLoot = 1;
      e._spT = G.t + n; return r; }; })();
  function splitNow(e) { e._spT = 0; const k = k0(e), fam = { n: 0 }; Y.fx(e, 'gel', e.x, e.y);
        for (const dx of [-0.45, 0.45]) { const x = e.x + dx * k * (e.ratio || 1), y = e.y; const o = G.spawnOni(SC.walkable(x, y) ? x : e.x, y, 0, e.lv, e.type); if (!o) continue;
          o._ns = 1; o._p5 = 'Y091'; o.ratio = o.r0 = (e.r0 || e.ratio) * 0.55; o.hp = o.hpMax = Math.max(1, Math.round(e.hpMax * 0.35)); o.atk = Math.round(e.atk * 0.6); o._seenT = G.t; o.delay = 0; o.train = e.train;
          /* r3.765.0：小史萊姆繼承母體歸屬（任務、事件、守點）；兩隻都死才算擊殺 1 隻 */ o._root = e._root || e; if (e.ev) o.ev = 1; if (e._evc) o._evc = e._evc; if (e.mud) o.mud = 1; if (e.qid) { o.qid = e.qid; o._fam = fam; fam.n++; } }
    e._gone = 1; e.hp = 0; e.st = 'dead'; e.t = 999; }
  (function hkDr() { if (!G.drawOni) return G.WAIT(hkDr, 50); const dw = G.drawOni; G.drawOni = function (e) { if (e && e._gone) return; return dw.apply(this, arguments); }; })();
})();
} catch (e) { console.error('210_yskill3 原212段', e); }
}));

/* ■ 205_xcast
 * 內容    : 妖怪加招（r3.877.0，Laymu 逐隻挑選）。招式＝天下爭霸的招式庫（436），畫面和打到的範圍用同一份，這裡只負責什麼時候放、地上的預警、傷害。
 *           ・哪隻妖怪會哪幾招：data/table/205_yskill.json 的 XC（只改表就能換招）。平常用的誰都會，精英才用的只有精英會。
 *           ・出手前先把整招跑一遍（MFX.plan，只算不畫），打得到人才開始聚氣；招式多長決定聚多久（139 chargeUp），聚完再照主角現在的位置放。地上不畫。
 *           ・每張地圖每種妖怪先帶 1～3 招（場上種類多就少帶），離開再換；圖用到才載，沒用到的 20 秒後放掉。
 *           ・場上同時最多三隻在聚氣或放招，大招 10 秒內只有一次；頭目戰、合戰、天下爭霸不放。
 * 依賴    : 139_foeai（tryMove 呼叫 tryX；U 的 begin／chargeUp／tgt／inCirc）、431 G.MFX（plan／cast／need）、436 招式庫
 */
G.MOD(1955, '205_xcast', (function () {
  'use strict';
  const TB = G.DATA['205_yskill'].XC, H = G.H, SC = G.SC, A = G.ANIM, TK = 1000 / 60, HH = G.FN.hh, S = G.FN.depth, rnd = G.FN.rnd, MX = () => G.MFX, U = () => G.FOEAI.U;
  const MAP = {}; for (const c in TB) for (const id of TB[c][1]) MAP[id] = TB[c];
  const of = e => e._xc !== undefined ? e._xc : (e._xc = MAP[String(e.type || '').replace(/^rg_/, 'gd_')] || null);
  const BIG = k => /u\d$/.test(k) || k[0] === 'S', shuf = L => { L = L.slice(); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
  const lvOf = e => Math.min(3, ((e.lv || 1) < 20 ? 1 : (e.lv || 1) < 50 ? 2 : 3) + (e.elite || e.boss ? 1 : 0)), alive = e => e.hp > 0 && e.st !== 'dead', off = () => !!(G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) || !!(G.MFX && G.MFX.busy);
  /* ---------- 這張地圖帶哪些招 ---------- */
  let PK = {}; const ON = new Map(), key = k => 'xc:' + k;   /* ON：招式 → { lv 載到第幾級, t 最後一次用得到 } */
  function scan() { const M = MX(); if (!M || !M.mv || off()) return; const by = new Map(); for (const e of G.E) { const c = !e.kz && !e.bb && (!e.boss || G.MBOSS(e)) && !e.train && alive(e) && of(e); if (!c) continue; const q = by.get(c) || by.set(c, { el: 0, lv: 1 }).get(c); if (e.elite || e.boss) q.el = 1; if (e.boss) q.bo = 1; if (e._xD || e.boss) q.all = 1; q.lv = Math.max(q.lv, lvOf(e)); }
    if (G.E.some(e => alive(e) && !e.kz) && !M.on('chg', 1)) M.need('chg', { $: 'b.ball b.star eDust ngB2', a: X => { X.c('b.ball', 0, 0, 1, { p: 'holy' }); X.c('b.star', 0, 0, 1, { p: 'holy' }); } });   /* 聚氣的光點、停頓的沙塵和氣（139 4b） */
    const per = Math.max(1, Math.min(3, Math.floor(8 / (by.size || 1)))); for (const [c, q] of by) { const p = PK[c[0]] || (PK[c[0]] = { a: shuf(c[2]), b: shuf(c[3]) }); p.La = q.all ? p.a : p.a.slice(0, per); p.Lb = q.all ? p.b : p.b.slice(0, Math.max(1, per - 1)); p.Lc = q.bo ? c[5] || [] : [];
      for (const k of q.el ? p.La.concat(p.Lb, p.Lc) : p.La) { const m = M.mv(k), o = ON.get(k); if (!m) continue; if (o && o.lv >= q.lv && M.on(key(k), 1)) { o.t = G.t; continue; } const lv = q.lv; ON.set(k, { lv, t: G.t }); M.free(key(k)); M.need(key(k), { [k]: X => m.f(X, lv) }); } }
    for (const [k, o] of ON) if (G.t - o.t > 1200) { ON.delete(k); M.free(key(k)); } }
  /* ---------- 出招 ---------- */
  let last = -999, lastU = -9999;
  const CASTS = /^(proj|ground|beam|nova|spin|summon|ward|melee|lob|fan|bomb|boulder|cone|heal|hex|cry|gaze|rally|snare)$/;   /* 自己的技能是「站著施放」這類的，遠的招才用技能動作；鑽地、石化、瞬移、跳撲那些動作會讓身體不見，改用攻擊動作 */
  const inE = (q, x, y, r) => Math.hypot(q.x - x, (q.y - y) / 0.42) < r;
  /* 整招從這頭到那頭多長（身高） */
  const span = (L, k) => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const h of L) { x0 = Math.min(x0, h.x - h.r); x1 = Math.max(x1, h.x + h.r); y0 = Math.min(y0, h.y / 0.42 - h.r); y1 = Math.max(y1, h.y / 0.42 + h.r); } return Math.max(x1 - x0, y1 - y0) / k; };
  /* 從現在站的地方用跑的離開範圍，最近的一條路要幾格（最後鎖定位置到打下去至少給這麼久） */
  function leave(L, T) { let bt = 999; const v = 2.75 * S(T.y); for (let a = 0; a < 16; a++) { const ux = Math.cos(a / 16 * 6.283), uy = Math.sin(a / 16 * 6.283) * 0.6; let x = T.x, y = T.y, n = 0; while (n < 120) { n += 4; const nx = x + ux * v * 4, ny = y + uy * v * 4; if (!SC.walkable(nx, ny)) { n = 999; break; } x = nx; y = ny; let hit = false; for (const h of L) if (h.t + 40 > n && inE({ x, y }, h.x, h.y, h.r)) { hit = true; break; } if (!hit) break; } if (n < bt) bt = n; } return bt > 120 ? 0 : bt; }
  /* 高級版的招有時會分成上下兩三路、剛好從主角兩邊過去 → 改放低一級（正中間那一路） */
  const start = (e, k, lv) => { for (let i = lv; i > 0; i--) if (start1(e, k, i)) return true; return false; };
  /* go＝聚完氣，真的放（這時候主角跑掉了也照放，打空就是躲掉了） */
  function start1(e, k, lv, go) { const M = MX(), m = M.mv(k), o = ON.get(k); if (!m || !o || !M.on(key(k))) return false; lv = Math.min(lv, o.lv); const T = U().tgt(), big = BIG(k), aim = { x: T.x, y: T.y, hp: 1, hpMax: 1 }, sd = Math.floor(Math.random() * 1e9), mo = M.mo(of(e)[4], m.pool), f0 = e.face; if (Math.abs(T.x - e.x) > 4) e.face = Math.sign(T.x - e.x);
    const P = M.plan(e, k, lv, { aim, sd, mo }); if (!P) { e.face = f0; return false; }
    if (!P.hits.length) { if (!P.sup || (m.ai === 'heal' && !G.E.some(q => alive(q) && !q.bb && q.hp < q.hpMax * 0.7))) { e.face = f0; return false; } }   /* 補血：有人受傷才放 */
    else if (!go && !P.hits.some(h => inE(T, h.x, h.y, h.r * 0.85))) { e.face = f0; return false; }   /* 打不到人就不放（太遠、方向不對） */
    const u = G.enemyUnit(e.type), cf = G.YSK.I.conf(e), act = u && (/^(arc|ring|dash|ultR)$/.test(m.ai) || !cf || !CASTS.test(cf.k) ? ['attack', 'atk', 'skill'] : ['skill', 'cast', 'attack', 'atk']).find(n => u.act[n]), rec = act && u.act[act]; if (!rec) return false;
    const trg = rec.trgMs || (rec.hitMs && rec.hitMs[0]) || A.dur(rec) * 0.5; e._xK = k; if (big) lastU = G.t;
    if (!go && P.hits.length) return U().chargeUp(e, span(P.hits, HH() * S(e.y)), { an: act, q1: G.DATA['139_foeai'].CHG.Q * trg / A.dur(rec), need: () => { const T2 = U().tgt(), Q = M.plan(e, k, lv, { aim: { x: T2.x, y: T2.y, hp: 1, hpMax: 1 }, sd, mo }); return Q ? leave(Q.hits, T2) + 10 : 0; }, go: () => start1(e, k, lv, 1) });
    const W = go ? U().lk : U().wk(e, 44), ak = trg / Math.max(1, W * TK);
    U().begin(e, 'ys_xc', W, { an: act, ak, x: { k, lv, aim, sd, mo, T, big, own: /^(arc|ring|dash|ultR)$/.test(m.ai), ex: e.x, ey: e.y, hits: P.hits.map(h => [h.x, h.y, h.r]) }, end: W + Math.min(big ? 60 : 40, Math.ceil((A.dur(rec) - trg) / TK / Math.min(1, ak)) + 6) }); return true; }
  /* 換圖：只有本傳妖怪放的時候換，天下爭霸不變。落岩＝里歐的巨石砸落（掉下來、裂開、碎掉是同一段） */
  const SW = { K01: { eBoul(X, x, y, w, o) { const id = SC.id; if (!G.AFX || !G.AFX.ok('fx_lv', 'fall')) return false; G.STORY.later(Math.max(1, Math.round(o.wt || 0)), () => { if (SC.id === id) G.AFX.lv('fall', x, y + 3 * X.h, { w: w * X.h * 1.5, tpf: 2.6 }); }); return true; } } };
  function cast(e, m) { const x = m.x, M = MX(), mv = M.mv(x.k), sid = SC.id, T = x.T, own = /^(arc|ring|dash|ultR)$/.test(mv.ai), cap = x.big ? 1.8 : 1.15, tot = x.big ? 1.5 : 1; let got = 0, ok = false; if (G.SFX && !own) G.SFX.cast9(e, mv.pool, mv.ai, x.k);
    M.cast(e, x.k, x.lv, { aim: x.aim, sd: x.sd, mo: x.mo, hk: 0.5, sw: SW[x.k],
      FN: (px, py, r) => { if (SC.id !== sid || (own && !alive(e)) || (G.DLG && G.DLG.list)) return []; x.lr = r; if (G.SFX) G.SFX.land(e, { pool: mv.pool, mk: x.k, x: px, y: py, r }); const L = []; if (H.hp > 0 && (T === H ? U().inCirc(px, py, r) : inE(H, px, py, r))) L.push(H); if (T !== H && T.st !== 'down' && inE(T, px, py, r)) L.push(T); return L; },
      PFN: (px, py, r) => SC.id === sid && H.hp > 0 && T === H && !(H.act && H.act.kind === 'dodge') && x.hits.some(w => inE(H, w[0], w[1], w[2])) ? [H] : [],   /* 吸人的招：還站在範圍裡才會被吸；走出去、翻滾就吸不到 */
      dmg: (t, w) => { ok = false; const v = Math.min(cap - got, Math.max(0.28, w * tot)); if (v < 0.05) return; const h0 = t.hp; G.RE9 = [e, { pool: mv.pool, mk: x.k, r: x.lr }]; try { if (t === H) G.hurtHero(e.atk * v, e.x); else if (G.PARTY && G.PARTY.hurt) G.PARTY.hurt(t, e.atk * v, e.x, e); } finally { G.RE9 = null; } if (t.hp < h0) { ok = true; if (t === T) got += v; } },
      ctl: (t, o) => { if (!ok) return; const kb = Math.min(0.9, (o.kb || 0) * 0.7); if (t !== H) { if (kb && G.knockAlly) G.knockAlly(t, e.x, e.y, kb, 0); return; } if (kb && G.knockHero) G.knockHero(e.x, e.y, kb); if (o.stun && !(H._xCC > G.t)) { H._xCC = G.t + 150; H._stn = Math.max(H._stn || 0, Math.min(24, Math.round(o.stun * 40))); } if (mv.pool === '毒' && G.YSK.giveSt) G.YSK.giveSt('psn', 120, e); },
      FR: () => G.E.filter(q => alive(q) && !q.bb && !q.boss && !q.ally), grd: (a, sec) => { a._dr = Math.max(a._drT > G.t ? a._dr || 0 : 0, 0.35); a._drT = G.t + Math.min(6, sec) * 60; }, ral: (a, sec) => { if (!a._xaT) { a._xa0 = a.atk; a.atk = Math.round(a.atk * 1.2); RA.add(a); } a._xaT = G.t + Math.min(8, sec) * 60; } }); }
  const RA = new Set(), busy = () => { let n = 0; for (const o of G.E) if (o.mv && (o.mv.k === 'ys_xc' || o._cg) && o.st === 'atk') n++; return n; };
  function tryX(e, d) { if (e.mv || e.st !== 'walk' || e.delay > 0 || e.stun > 0 || d > 7) return false; const c = of(e); if (!c) return false; if (e._xT === undefined) { e._xT = G.t + (e.boss ? rnd(90, 180) : rnd(200, 480)); return false; }
    if (G.t < e._xT || G.t - last < 75 || off() || busy() >= 3) return false; const p = PK[c[0]]; if (!p) return false; e._xT = G.t + 30; let L = p.La || []; if (e.elite || e.boss) L = L.concat((e.boss ? (p.Lb || []).concat(p.Lc || []) : p.Lb || []).filter(k => e._xD || !BIG(k) || G.t - lastU > (e.boss ? 420 : 600))); if (L.length > 1) L = L.filter(k => k !== e._xK);
    const lv = lvOf(e); for (const k of shuf(L).slice(0, 3)) if (start(e, k, lv)) { last = G.t; e._xT = G.t + (e._xD ? 130 : e.boss ? rnd(170, 290) * [1, 0.65, 0.45][e._lo | 0] : (e.elite ? rnd(420, 600) : rnd(600, 840)) * ((e.lv || 1) < 12 ? 1.5 : 1) * (e._hu ? 0.5 : 1)); return true; } return false; }
  (function reg() { const F = G.FOEAI; if (!F || !F.MV || !F.U) return G.WAIT(reg, 50); F.MV.ys_xc = { step(e, m) { const x = m.x; if (x.own && m.t <= m.W && (e.x !== x.ex || e.y !== x.ey)) { const dx = e.x - x.ex, dy = e.y - x.ey; x.ex = e.x; x.ey = e.y; for (const h of x.hits) { h[0] += dx; h[1] += dy; } }   /* 從身上打出去的招：起手時被擠開，範圍跟著牠走 */
      if (m.t === m.W) cast(e, m); return m.t > m.end; } }; })();
  (function hk() { if (!G.heroStep) return G.WAIT(hk, 50); const h0 = G.heroStep; G.heroStep = function () { if (G.t % 40 === 7 && G.E.length) scan(); if (RA.size) for (const a of RA) if (a._xaT <= G.t || !alive(a)) { a.atk = a._xa0; a._xaT = 0; RA.delete(a); } return h0.apply(this, arguments); }; })();
  (function hkE() { if (!G.STORY || !G.STORY.onEnter) return G.WAIT(hkE, 60); const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function () { PK = {}; RA.clear(); if (G.MFX && G.MFX.leave) G.MFX.leave(); return en0.apply(this, arguments); }; })();
  /* 測試頁：叫一隻出來，牠會的招輪流一直放 */
  const demo = (c, el) => { const q = TB[c]; if (!q) return; const id = q[1].find(i => G.enemyUnit(i)) || q[1][0]; Promise.resolve(G.ASSET.enemies([id])).then(() => { const p = SC.snap(H.x + 230 * (H.face || 1), H.y, 'walk', 300) || [H.x, H.y], e = G.spawnOni(p[0], p[1], 10, null, id); if (!e) return; if (el) { e.elite = '精英'; e.ratio *= 1.15; } e.hp = e.hpMax = e.hpMax * 30; e._xD = 1; e._xT = G.t + 90; e._seenT = G.t; }); };
  G.XC = { tryX, demo, TB, start, scan, of, ON, get PK() { return PK; } };
}));
