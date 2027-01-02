/* ==========================================================================
 * 神諭之地 — 72_testui.js
 * 版本    : r3.892.0  (2027-01-02)　障礙物（大石、倒樹）放到 86 張地圖，怪掉的東西、要調查的東西不會被擋住；奧丁大廳、奧林匹斯神殿各 12 位士兵，站崗的擋得住人；奧丁坐上王座、宙斯坐著不再跳動；六位新居民（忒亞、卡利俄佩、蘭之助、阿濱、杜若、荷娘）；第一章赤鬼先打完才輪到其他任務；夥伴不再打空氣；看板任務的地圖分散
 * 舊版    : r3.891.0  (2027-01-02)　擊飛倒地與擊退煙塵；新招改成聚氣、重招改成停頓，地上紅框拿掉；修妖怪排隊不出手
 * 舊版    : r3.890.0  (2027-01-02)　妖怪在空中用受擊動作並傾斜、連段最後一下把空中的妖怪往後打飛、奧丁大廳與天京新居民三位、地圖障礙物試玩（測試頁開關）
 * 舊版    : r3.888.0  (2027-01-02)　外傳、守護之龍、終章的物件不能再穿過去，終章 53 張圖重擺物件；終章妖怪縮到跟本傳同級；諸神、德古拉、英靈隊長與天京六位新居民，走動、聊天、名牌跟本傳同一套；士兵會上前打妖怪；西域商人；頭目變身不再被震開打斷
 * 舊版    : r3.878.0  (2026-12-31)　武士空手跑步換新圖；天候效果照選的數量走；畫質、立體模型感、天候效果移到效能頁
 * 舊版    : r3.877.0  (2026-12-31)　本傳妖怪加招、打退停在出口前、特效圖補做、妖怪換頁不消失
 * 說明    : 測試頁
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *            130　14_cheat
 *            740　72_testui
 * ========================================================================== */

/* ■ 14_cheat
 * 說明    : 「動作檢視」：列出目前武器全部動作，點選即播放（檢查錨點／特效位置用）。
 * 說明    : 選單「測試」分頁（舊版測試模式擴充版）：開關類＋一鍵指令。
 * 說明    : 開關（只存在記憶體，重新整理即關閉，不寫入存檔）：
 *             不扣血 god（照樣被打到、擊退、震飛、中狀態；夥伴、同行的人一起）／秒殺 kill／技能無冷卻 nocd／氣永遠滿 qi／免費學習 free／奧義免 Lv40 unlock／顯示 FPS fps
 *           指令（會改存檔，關選單時一次寫入）：等級 +10／滿級、技能點 +20、目前武器熟練度滿、全武器熟練度滿、
 *             目前武器技能全 Lv5、錢 +10000、素材 +50、生成裝備（選品質）、清除敵人、生成妖怪 ×5、傳送場景、快速換武器。
 */
G.MOD(130, '14_cheat', (function () {
  'use strict';
  const ctx = G.ctx, M = G.MENU;
  const CH = G.CHEAT = { on: { god: false, kill: false, nocd: false, qi: false, free: false, unlock: false, fps: false }, q: 3,
    fpsV: 0, _fc: 0, _ft: 0,
    drawFps() { if (!CH.on.fps) return; const t = performance.now(); CH._fc++; if (t - CH._ft >= 500) { CH.fpsV = Math.round(CH._fc * 1000 / (t - CH._ft)); CH._fc = 0; CH._ft = t; }
      ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(G.LW / 2 - 70, 2 + G.SAFE.t, 140, 18);
      G.txt('FPS ' + CH.fpsV + '　敵 ' + G.E.length + '　效 ' + G.FX.length, G.LW / 2, 11 + G.SAFE.t, 10, CH.fpsV >= 55 ? '#8fd38f' : CH.fpsV >= 40 ? '#f3d98a' : '#e07a6a', 'center', G.FONT, 700); } };
  M.TABS.push('測試');
  /* r3.748.0：測試頁的內容全部在 72_testui（舊的單頁清單：等級、錢、素材、生成裝備、傳送、換武器、動作檢視 已在 72 有對應，刪除） */
}));

/* ■ 72_testui
 * 說明    : 選單「測試」分頁重新設計（取代 14_cheat 的單頁長清單；開關沿用 G.CHEAT.on）。
 *           ・左側直排子分頁：開關／劇情／數值／武器／夥伴／地圖／生成／道具。
 *           ・按鈕高 ≥44px、字 14px；手機 2 欄、平板 3 欄。測試功能藍色；會改存檔的橘色，按一次變「再按一次確認」（2 秒內再按才執行）。
 *           ・劇情：選章 → 選任務 → 選步驟，直接跳到該步（前面章節的任務、頭目、夥伴加入自動補齊）並傳送到該步地圖；抉擇值可直接設定。
 *           ・數值：小雪好感 ±1、人妖羈絆（由抉擇決定）、心結，即時顯示結局走向。
 *           ・武器：6 種切換（沒有該類武器就直接給一把）；招式依中文名列出，點了關選單並施放；速度 1／0.5／0.25／暫停＋逐格；錨點顯示（刀刃點、槍口）。
 *           ・夥伴：加入／退出、設出戰位、單獨施放普攻／指令／大招。
 *           ・地圖：依章節分組傳送（城鎮、第 1～12 章、副本、任務地圖）。
 *           ・生成：一般怪、精英、本圖頭目重生、世界事件；清除敵人。
 *           ・道具：等級、技能點、錢、素材、生成裝備（品質＋武器種類）、三神器。
 * 依賴    : 08_menu（M.ui、M.PAGE）、14_cheat（G.CHEAT）、53_quest、52_hub、13_weapons、49_party、69_items、22_event。
 */
G.MOD(740, '72_testui', (function () {
  'use strict';
  const ctx = G.ctx, C = G.C, M = G.MENU, CH = G.CHEAT; if (!M || !CH) return;
  const R = () => G.RPG, W = () => G.WPN, Q = () => G.QST, F = G.FN.flags, HUB = () => G.HUB;
  const T = G.TESTUI = { tab: 0, ch: 1, q: null, mg: 0, conf: null, confT: 0, wk: null, ts: 1, step1: 0, anchor: false };
  const TABS = ['開關', '進度', '戰鬥', '角色', '裝備', '素材', '地圖', '天候'];
  const done = t => { G.SAVE.markDirty(); G.UI.toast(t); };
  /* ---------- 按鈕：藍＝測試、橘＝改存檔（要確認）、金＝選中 ---------- */
  let VIS = null;
  /* r3.209.0：測試頁改成跟選單其他頁同一套樣式——深色底＋細金框的按鈕（選中＝金褐底）、金色小標＋分隔線、左側直排清單。
   * 會改存檔的按鈕右上有橘點，按一次變「再按一次確認」（2 秒內再按才執行）；不再用整片藍色／橘色大按鈕。 */
  function btn(x, y, w, h, label, f, kind, key) { (T.lb || (T.lb = {}))[String(label)] = f;   /* r3.782.0：自動測試用：按鈕名 → 動作 */ if (VIS && (y + h < VIS[0] || y > VIS[1])) return; kind = kind || 'test'; const conf = kind === 'save' && T.conf === key && G.t - T.confT < 120, on = kind === 'on' || conf, off = kind === 'off' || !f;
    ctx.fillStyle = on ? 'rgba(150,92,36,.92)' : off ? 'rgba(255,255,255,.02)' : 'rgba(255,255,255,.06)'; G.rr(x, y, w, h, 7); ctx.fill(); ctx.strokeStyle = on ? 'rgba(255,238,200,.75)' : off ? 'rgba(227,194,122,.12)' : 'rgba(227,194,122,.38)'; ctx.lineWidth = 1; G.rr(x + .5, y + .5, w - 1, h - 1, 7); ctx.stroke();
    const fs = G.FS(); let t = conf ? '再按一次確認' : String(label), sz = 13; ctx.font = `700 ${sz * fs}px ${G.FONT}`; while (sz > 10 && ctx.measureText(t).width > w - 14) { sz--; ctx.font = `700 ${sz * fs}px ${G.FONT}`; } if (ctx.measureText(t).width > w - 14) { while (t.length > 2 && ctx.measureText(t + '…').width > w - 14) t = t.slice(0, -1); t += '…'; }
    G.txt(t, x + w / 2, y + h / 2 + 1, sz, off ? C.dim : on ? '#fff3d6' : C.ink, 'center', G.FONT, 700);
    if (kind === 'save' && !conf) { ctx.fillStyle = '#f0a052'; ctx.beginPath(); ctx.arc(x + w - 8, y + 8, 2.5, 0, 6.283); ctx.fill(); }
    if (off) return;
    M.ui.hit(x, y, w, h, kind === 'save' ? () => { if (T.conf === key && G.t - T.confT < 120) { T.conf = null; f(); } else { T.conf = key; T.confT = G.t; } } : f); }
  const chip = (t, bx, my, col, fill) => { const fs = G.FS(); ctx.font = `800 ${10 * fs}px ${G.FONT}`; const tw = ctx.measureText(t).width + 12, bh = 16 * fs; ctx.fillStyle = fill ? col : 'rgba(0,0,0,.35)'; G.rr(bx, my - bh / 2, tw, bh, 4); ctx.fill(); if (!fill) { ctx.strokeStyle = col; ctx.lineWidth = 1; G.rr(bx + .5, my - bh / 2 + .5, tw - 1, bh - 1, 4); ctx.stroke(); } G.txt(t, bx + tw / 2, my + 1, 10, fill ? '#1c1410' : col, 'center', G.FONT, 800); return tw; };
  /* 一列：左邊色標＋文字（靠左）、右邊狀態；kind 同 btn */
  function row(x, y, w, h, o) { if (VIS && (y + h < VIS[0] || y > VIS[1])) return; const conf = o.kind === 'save' && T.conf === o.key && G.t - T.confT < 120, on = o.kind === 'on' || conf;
    ctx.fillStyle = on ? 'rgba(150,92,36,.5)' : 'rgba(255,255,255,.05)'; G.rr(x, y, w, h, 6); ctx.fill(); if (on) { ctx.strokeStyle = 'rgba(255,238,200,.6)'; ctx.lineWidth = 1; G.rr(x + .5, y + .5, w - 1, h - 1, 6); ctx.stroke(); }
    let tx = x + 10; if (o.tag) tx += chip(o.tag, tx, y + h / 2, o.tagCol || '#e3c27a', o.tagFill) + 6; const fs = G.FS(); ctx.font = `700 ${12 * fs}px ${G.FONT}`; const rt = conf ? '再按一次確認' : (o.right || ''), rw = rt ? ctx.measureText(rt).width + 16 : 8; let t = String(o.label); while (t.length > 2 && ctx.measureText(t).width > x + w - rw - tx) t = t.slice(0, -2) + '…';
    G.txt(t, tx, y + h / 2 + 1, 12, o.dim ? C.sub : C.ink, 'left', G.FONT, 700); if (rt) G.txt(rt, x + w - 10, y + h / 2 + 1, 11, conf ? '#ffd65a' : o.rightCol || C.sub, 'right', G.FONT, 700);
    if (o.f) M.ui.hit(x, y, w, h, o.kind === 'save' ? () => { if (T.conf === o.key && G.t - T.confT < 120) { T.conf = null; o.f(); } else { T.conf = o.key; T.confT = G.t; } } : o.f); }
  /* ---------- 劇情：跳到某任務某步 ---------- */
  const JOIN = [['shiroJoin', 2, null], ['join_shion', 3, 'shion'], ['join_kuzuha', 4, 'kuzuha'], ['join_hayate', 5, 'hayate'], ['join_ibaraki', 9, 'ibaraki']];   // 到這章（含）以後已加入
  /* r3.209.0：跳章可選「路線」（把目標之前各章的抉擇自動填好）與「補上該章強度」（等級、一套裝備、熟練度、夥伴等級） */
  const BV = { c2_stone: ['kappa', 'east'], c5_truth: ['truth', 'silence'], c8_feast: ['peace', 'raid'], c9_spider: ['spare', 'purge'], c10_tide: ['refuse', 'offer'] }, ROUTE = ['不改', '偏妖怪', '偏人類', '真結局'];
  function applyRoute(ch) { const r = T.route || 0; if (!r) return; const S0 = G.SAVE.data, qc = S0.qc = S0.qc || {};
    for (const c of CHOICES()) { if (c.ch >= ch) continue; if (BV[c.key]) qc[c.key] = BV[c.key][r === 2 ? 1 : 0]; else if (r === 3 && c.key === 'c6_confess') qc[c.key] = 'confess'; else if (r === 3 && c.key === 'c10_xue') qc[c.key] = 'refuse'; else if (qc[c.key] === undefined) qc[c.key] = c.opts[0][0]; }
    if (r === 3) S0.xueLove = Math.max(S0.xueLove || 0, 2); }
  function powerUp(ch) { if (!T.pow) return; const Rr = R(), d = Rr.d(), sc = G.D.scenes[HUB().firstOf(ch)], L = Math.max(d.lv, Math.min(100, ((sc && sc.lv) || ch * 5) + 2));
    if (L > d.lv) { d.sp += (L - d.lv) * 2; d.lv = L; d.exp = 0; }
    for (const sl of Rr.SLOT) { const cur = d.eq[sl]; if (cur && cur.lv >= L - 3) continue; let it = null; for (let k = 0; k < 400; k++) { const c2 = Rr.roll(L, null); if (Rr.TPL[c2.t].slot === sl && Rr.TPL[c2.t].req <= L) { it = c2; break; } } if (!it) continue; it.q = Math.max(it.q || 0, 2); it.lv = L; if (sl === 'weapon') it.wk = W().curId(); d.bag.push(it); Rr.equip(d.bag.length - 1); }
    try { const p = W().prof(); p.lv = Math.max(p.lv || 0, Math.min(W().PROF_MAX, Math.ceil(W().PROF_MAX * ch / 12))); } catch (e) {}
    const PY = G.PARTY; if (PY && PY.DEF) for (const id in PY.DEF) { if (PY.joined && !PY.joined(id)) continue; try { const c = PY.data(id); c.lv = Math.max(c.lv || 1, L); } catch (e) {} }
    Rr.recalc(); G.H.hp = G.H.hpMax; }
  /* 目前進行中的主線（沒有就找任一進行中的任務） */
  const curQ = () => { const L = Q().L, A = q => Q().active(q.id) && q.id !== 'story_main', gd = Q().inGd ? Q().inGd() : false; return L.find(q => q.main && A(q) && (q.ch >= 13) === gd) || L.find(q => q.main && A(q)) || L.find(A) || null; };   /* r3.510.2：本傳優先，人在外傳地圖才先外傳 */
  function stepDone(all) { const q = curQ(); if (!q) return G.UI.toast('目前沒有進行中的任務'); const s = (G.SAVE.data.qs || {})[q.id]; M.close(); G.DLG.list = null; if (all && s) s.s = q.steps.length - 1; Q().next(q.id); G.UI.toast(all ? '已完成：' + q.title : '已完成一步：' + q.title); }
  /* r3.511.0：劇情順序（不是程式載入順序）：每章 一般主線 → 頭目 → 後日談／章後主線；同一組內依前置（after）排，同層照原本順序 */
  let ORDC = null, ORDN = -1;
  function ordOf(Qs) { if (ORDC && ORDN === Qs.L.length) return ORDC; ORDN = Qs.L.length; ORDC = ordOf0(Qs); return ORDC; }   /* 選單每格都會畫 → 快取 */
  function ordOf0(Qs) { const by = Qs.by, out = new Map(); let n = 0; const chs = [...new Set(Qs.L.map(o => o.ch || 0))].sort((a, b) => a - b);
    const sref = o => [...String(o.need || '').matchAll(/(!\s*)?(?:\w+\.)?state\('(\w+)'\)/g)].filter(x => !x[1]).map(x => x[2]);   /* r3.792.0：need 裡寫 Q.state('x')（例：c1_x1 回禮等 c1_after 進行到第二步）也算前置 */
    const pm = new Map(), isPost = (o, d) => { if (!o) return false; if (pm.has(o.id)) return pm.get(o.id); let v = !!o.postBoss; if (!v && (d || 0) < 20) v = [].concat(o.after || [], sref(o)).some(a => by[a] && by[a].ch === o.ch && isPost(by[a], (d || 0) + 1)); pm.set(o.id, v); return v; };   /* 接在後日談後面的（例：c11_def）也算頭目後 */
    for (const c of chs) for (const post of [false, true]) { const L = Qs.L.filter(o => o.main && o.ch === c && isPost(o) === post && o.id !== 'story_main'), done = new Set(), ids = new Set(L.map(o => o.id));
      let guard = 0; while (done.size < L.length && guard++ < 500) { for (const o of L) { if (done.has(o.id)) continue; const m = /^c(\d+)_after$/.exec(o.id), pre = [].concat(o.after || [], sref(o), m ? ['c' + m[1] + '_post'] : [], [...String(o.need || '').matchAll(/(!\s*)?(?:\w+\.)?isDone\('(\w+)'\)/g)].filter(x => !x[1]).map(x => x[2])).filter(a => ids.has(a));   /* need 裡寫的 Q.isDone('x') 也算前置（例：c4_dream 等 c4_after） */   /* 戰後對話（_post）在後日談（_after）之前（87：後日談等它完成） */ if (pre.every(a => done.has(a))) { done.add(o.id); out.set(o.id, n++); } } }   /* r3.789.0：need 裡的「!isDone(x)」是互斥條件不是前置（c11_def 寫 !isDone('hw7') → 原本排到城內爭奪之後，跳神社的難民會把 hw7～9 標完成、一做完就第十一章完） */
      for (const o of L) if (!out.has(o.id)) out.set(o.id, n++); }
    T.isPost = o => isPost(o); return out; }
  T.ordOf = () => ordOf(Q());
  function jump(q, si) { const Qs = Q(), f = F(), qs = G.SAVE.data.qs = {}, ORD = ordOf(Qs), qi = ORD.has(q.id) ? ORD.get(q.id) : -1; applyRoute(q.ch);
    const RB = new Set(['hwr1', 'hwr2'].concat((G.HWR3 && G.HWR3.SIDE) || []));   /* r3.432.0：兩岸城復興是通關後的內容 → 跳章不自動完成，從「復興・其一」開始（城維持清理期） */
    /* r3.511.0：同章主線依劇情順序判斷「之前」；目標是頭目委託（postBoss 支線）＝這章頭目前的主線都算完成；心事一律不自動完成（不會冒出回響） */
    const li = Qs.L.indexOf(q), sameDone = o => qi >= 0 ? (ORD.has(o.id) && ORD.get(o.id) < qi) : q.postBoss ? !!(o.main && !o.postBoss) : (!o.postBoss && Qs.L.indexOf(o) < li);   /* 支線目標：沿用清單順序，但不含後日談 */
    for (const o of Qs.L) { if (o === q || o.heart) continue; if (RB.has(o.id) && q.ch <= 12) continue;   /* r3.488.0：跳外傳＝本篇已通關，兩岸城復興也算完成 */ if (o.ch < q.ch || (o.ch === q.ch && o.main && sameDone(o))) qs[o.id] = { s: 0, done: 1 }; } if (q.ch >= 13) f.hwr = 2; else delete f.hwr;
    /* r3.596.0：跳回本篇＝結局還沒發生：清掉結局、結局後、兩岸城攻防的旗標（舊存檔跑過結局再往回跳，城會直接變重建期、攻防任務被標完成） */
    if (q.ch <= 12) { for (const k of Object.keys(f)) if (/^(end|ending|post_bye|gd_end)$|^endSeen_|^hw_|^hw7s$|^hr_/.test(k)) delete f[k]; }
    { const anc = o => { for (const a of [].concat((o && o.after) || [], (o && o.pre) || [])) {   /* pre＝任務沒寫成前置、但劇情上要先完成的（港口比賽、宴會） */ if (a === q.id || (qs[a] && qs[a].done) || (Qs.by[a] && Qs.by[a].heart)) continue; qs[a] = { s: 0, done: 1 }; anc(Qs.by[a]); } }; anc(q); }   /* r3.488.0：前置任務（after）一律算完成（清單順序跟前置不同時，例：對馬 ts_m4 在 ts_m3 之後） */
    if (si >= 0) qs[q.id] = { s: si, k: 0, h: 1, v: q.mig ? q.mig.v : 0 };
    f.prologue = f.matsu = 1; for (let c = 1; c <= 12; c++) { if (c <= q.ch) { f['ch' + c] = 1; f['op' + c] = 1; } else { delete f['ch' + c]; delete f['clear' + c]; delete f['op' + c]; }   /* r3.511.0：開章旗標也清（否則之後章節的主線會自己開始） */ if (c < q.ch) f['xe_' + c] = 1; else delete f['xe_' + c]; }   /* r3.293.1：後山封印檢查跟著跳章 */
    /* r3.511.0：本篇目標：這章以後（含不在章節地圖表裡的頭目圖、外傳頭目圖）的頭目旗標全部清掉，下面再補該補的 */
    if (q.ch <= 12) for (const k of Object.keys(f)) { if (k.indexOf('boss_') !== 0) continue; const id = k.slice(5), d = G.D.scenes[id], c = (d && d.ch) || (HUB().chOf && HUB().chOf(id)) || 0; if (!c || c >= q.ch) delete f[k]; }
    for (let c = 1; c < q.ch; c++) { f['clear' + c] = 1; const b = HUB().bossOf(c); if (b) f['boss_' + b] = 1; } if (q.ch > 1) f.nest = 1;
    /* r3.511.0：目標章與之後的頭目旗標：之前跳到後面留下的要清掉（否則進頭目圖直接播戰後）；目標是後日談／頭目後的任務 → 這章頭目算打過（章節才算完成） */
    { const BT = G.SAVE.data.bossT = G.SAVE.data.bossT || {}; for (let c = Math.min(q.ch, 13); c <= 12; c++) { const b = HUB().bossOf(c); if (!b) continue; delete f['clear' + c];
        if (c === q.ch && (q.postBoss || (ORD.has(q.id) && T.isPost && T.isPost(q)))) { f['boss_' + b] = 1; BT[b] = Date.now(); } else { delete f['boss_' + b]; delete BT[b]; } }
      if (q.ch === 1) { const pq = q.postBoss || (T.isPost && T.isPost(q)); if (pq && q.id !== 'c1_post') f.nest = 1; else delete f.nest; if (pq) f.kamaBeat = 1; } }   /* 第一章：鎌鼬戰後對話在後山之前（要 kamaBeat、不要 nest） */
    /* r3.511.0：章中頭目（例：第五章爐殿前的茨木）同樣處理：之前章節的算打過，目標章以後的清掉 */
    for (let c = 1; c <= 12; c++) for (const id of HUB().ids(c) || []) { const d = G.D.scenes[id]; if (!d || !d.boss || id === HUB().bossOf(c)) continue; if (c < q.ch) f['boss_' + id] = 1; else delete f['boss_' + id]; }
    for (const id in G.D.scenes) { const d = G.D.scenes[id]; if (d && d.boss && d.ch && d.ch <= 12 && d.ch < q.ch) f['boss_' + id] = 1; }
    { const pq = q.postBoss || (T.isPost && T.isPost(q)); for (const m in (G.BOSS && G.BOSS.MAP) || {}) { const d = G.D.scenes[m], c = d && d.ch; if (!c || c > 12 || m === HUB().bossOf(c)) continue; if (c < q.ch || (c === q.ch && pq)) f['boss_' + m] = 1; else if (c >= q.ch) delete f['boss_' + m]; } } for (const [o, n] of G.BALIAS || []) { if (f['boss_' + n]) f['boss_' + o] = 1; else delete f['boss_' + o]; }   /* r3.792.0：劇情頭目圖（九尾 W_R03_07、長壁姬 W_R07_07、八絃 W_R09_07…）也照章節設；原本只設章節頭目圖 → 跳後日談・狐嫁／紙與海／網時條件不成立 */   /* 不在章節地圖表裡的頭目圖（試煉、副本）也算打過 */
    for (const [k, c, id] of JOIN) { if (q.ch >= c) { if (!f[k]) { f[k] = 1; if (id && G.PARTY && G.PARTY.onJoin) G.PARTY.onJoin(id); } } }
    for (const o of Qs.L) if (o !== q && o.heart && G.PARTY && !G.PARTY.joined(o.heart) && qs[o.id]) delete qs[o.id];   /* r3.495.0：還沒加入的夥伴，心事不算完成（原本跳章會把役小角等隱藏夥伴的心事標完成 → 回響對話在神社、第六章跳出來） */
    const st = si >= 0 ? q.steps[si] : (q.giver || q.steps[0]), map = (st && st.map) || HUB().firstOf(q.ch);   /* r3.488.0：沒有委託人的任務（如諸神黃昏）走第一步的地圖 */
    G.SAVE.markDirty(); M.close(); G.DLG.list = null; G.SC.trans = { t: 0, to: map === G.SC.id ? (map === 'hub_city' ? 'hub_shrine' : 'hub_city') : map, at: null };
    if (map === G.SC.id) G.STORY.later(90, () => { G.SC.trans = { t: 0, to: map, at: null }; });
    /* r3.372.0：跳章時，之前各章的地圖都算走過（行旅繪圖能直接去）；本章第一張也算；外傳＝通關 */
    { const SN = G.SAVE.data.seen = G.SAVE.data.seen || {}; for (let c = 1; c <= Math.min(12, q.ch); c++) { const L = c < q.ch ? (HUB().ids(c) || []) : [HUB().firstOf(c)]; for (const id of L) if (id) SN[id] = 1; }
      if (/^rg_/.test(q.id)) { const dd = G.RPG.d(); dd.eiyuTot = Math.max(dd.eiyuTot || 0, 200); }   /* r3.792.0：諸神黃昏線要英靈 200（gd_end 在下面旗標整理後設） */
      if (q.ch >= 14) { f.gd_end = 1; for (const id of HUB().ids(13) || []) SN[id] = 1; }   /* r3.423.0：對馬／吸血鬼／希臘＝北歐外傳已通關 */
      if (q.ch >= 16) f.ol_stone_seen = 1; else delete f.ol_stone_seen; if (q.ch < 14) delete f.gd_end;
      for (let c = 14; c < q.ch; c++) for (const id of HUB().ids(c) || []) SN[id] = 1;
      if (q.ch >= 14) { const L = HUB().ids(q.ch) || [], m0 = HUB().firstOf(q.ch); if (m0) SN[m0] = 1; q.steps.slice(0, Math.max(0, si) + 1).forEach(st => { if (st && L.includes(st.map)) SN[st.map] = 1; }); }
      if (q.ch >= 13) { f.gameClear = 1; SN.G01 = 1; const GM = G.GDMAPS || []; const mk = st => { if (st && GM.includes(st.map)) SN[st.map] = 1; };   /* 外傳：之前任務、這個任務前幾步經過的地圖也算走過 */
        for (const o of Qs.L) if (o.ch === 13 && qs[o.id] && qs[o.id].done) o.steps.forEach(mk); q.steps.slice(0, Math.max(0, si) + 1).forEach(mk); } else delete f.gameClear; }
    replayFlags(Qs, qs, q);   /* r3.511.0：本篇也補／清台詞裡的旗標 */
    /* r3.511.0：已完成的任務、目標任務的開始條件（need）裡寫的旗標要成立（例：c5_m3 要先打過爐殿前的頭目） */
    { const needF = o => { if (!o || typeof o.need !== 'function') return; let ok = false; try { ok = !!o.need(); } catch (x) {} if (ok) return; for (const m of String(o.need).matchAll(/(^|[^!\w.])F\(\)\.(\w+)/g)) if (!KEEP.test(m[2]) || /^boss_/.test(m[2])) f[m[2]] = 1; };
      for (const o of Qs.L) if (o.ch && qs[o.id] && qs[o.id].done) needF(o); needF(q); }
    powerUp(q.ch); G.UI.toast('跳到：' + q.title + (si >= 0 ? '・步驟 ' + (si + 1) : '・委託') + (T.route ? '　路線：' + ROUTE[T.route] : '') + (T.pow ? '　已補強度' : '')); }
  /* r3.488.0：外傳的劇情旗標多半寫在步驟台詞裡（flag(...)、act 內 F().x = 1），跳章只標任務完成會缺旗標 → 走一遍已完成外傳任務的台詞，補上旗標（不執行其他動作） */
  function collect(o, out) { const seen = new Set();
    const walk = L => { if (!L) return; if (typeof L === 'function') { try { L = L(); } catch (e) { return; } } if (Array.isArray(L)) { if (seen.has(L)) return; seen.add(L); for (const x of L) walk(x); return; } if (typeof L !== 'object') return;
      if (L._flag) out.add(L._flag); if (typeof L.do === 'function') { for (const m of String(L.do).matchAll(/F\(\)\.(\w+)\s*=\s*(1|true)\b/g)) out.add(m[1]); }
      if (L.choice && L.choice[0]) walk(L.choice[0].then); if (L.then) walk(L.then); };   /* r3.511.0：選項只走第一個（主要路線），不會兩邊旗標都成立 */
    for (const s0 of [o.giver, o.after2].concat(o.steps || [])) { if (!s0) continue; walk(s0.lines); if (s0.opts) for (const op of s0.opts) walk(op.lines); }
    for (const k of [].concat(o.sets || [])) out.add(k);   /* r3.511.0：寫在任務外面的劇情旗標（希臘線等），由任務宣告「完成時代表哪些旗標成立」 */
    return out; }
  const gdFlags = Qs => { const out = new Set(); for (const o of Qs.L) if (o.ch && !o.heart) collect(o, out); return out; };   /* r3.511.0：本篇也一起（原本只有外傳） */
  const KEEP = /^(ch|op|clear|xe_)\d+$|^boss_|^(nest|prologue|matsu|gameClear|gd_end|hwr|shiroJoin|join_\w+)$/;   /* 跳章本身直接設定的旗標，不讓台詞掃描動到 */
  T.flagsOf = id => [...collect(Q().by[id], new Set())];   /* 測試用：某任務完成時會補的旗標 */
  /* 已完成的外傳任務→旗標補上；目標任務本身與之後的→旗標拿掉（避免沿用舊存檔的進度）；諸神黃昏需要的英靈之證累計 200 一併補 */
  function replayFlags(Qs, qs, q) { const f = F(), on = new Set(), SNAP = JSON.parse(JSON.stringify(f)), D0 = JSON.stringify(G.RPG && G.RPG.d ? G.RPG.d() : {});   /* r3.597.0：掃台詞會真的執行台詞函式（例：結局台詞會寫入「結局＝無名」→ 城變重建期）→ 掃完把旗標還原，只套用掃出來的結果 */
    for (const o of Qs.L) if (o.ch && !o.heart && qs[o.id] && qs[o.id].done) collect(o, on);
    { const s = qs[q.id]; if (s && s.s > 0) collect(Object.assign({}, q, { giver: q.giver, steps: q.steps.slice(0, s.s), sets: null }), on); }   /* r3.511.0：目標任務已走過的步驟也補 */
    const kv = k => { const m = /^(\w+)=(\d+)$/.exec(k); return m ? [m[1], +m[2]] : [k, 1]; };   /* sets 可寫 'ol_ar=5'（計數型旗標） */
    const ALL = gdFlags(Qs); for (const k of Object.keys(f)) delete f[k]; Object.assign(f, SNAP); try { const d = G.RPG && G.RPG.d && G.RPG.d(); if (d) { const o = JSON.parse(D0); for (const k of Object.keys(d)) if (!(k in o)) delete d[k]; Object.assign(d, o); } } catch (x) {}
    for (const k of ALL) if (!on.has(k) && !KEEP.test(kv(k)[0])) delete f[kv(k)[0]]; for (const k of on) { const [a, v] = kv(k); if (!KEEP.test(a)) f[a] = v; } if (q.ch >= 14 || /^rg_/.test(q.id) || Qs.L.some(o => o.ch >= 14 && qs[o.id] && qs[o.id].done)) f.gd_end = 1;   /* r3.792.0：諸神黃昏線（rg_）也要北歐外傳已通關 */
    if (/^rg_/.test(q.id)) { const d = R().d(); d.eiyuTot = Math.max(d.eiyuTot || 0, 200); } }
  T.jump = jump;
  const GDN = { 13: '北歐', 14: '對馬', 15: '吸血鬼', 16: '希臘' };
  /* r3.208.0：步驟名稱不再顯示程式用的類型代號（cut、goto…）：改成「類型中文＋內容」；沒寫說明的過場＝取第一句台詞或地點 */
  const STN = { talk: '對話', kill: '討伐', gather: '收集', cut: '過場', look: '調查', choice: '抉擇', goto: '前往', gate: '關卡', hold: '守住', idle: '等待', charm: '符咒', weapon: '武器' };
  function stepName(p) { const ty = STN[p.t] || '步驟', mp = p.map && G.D.scenes[p.map] && G.D.scenes[p.map].name, l0 = Array.isArray(p.lines) ? p.lines.find(l => l && l.text) : null, d = p.text || p.label || (l0 ? (l0.who ? (G.WN ? G.WN(l0) : l0.who) + '：' : '') + String(l0.text).slice(0, 16) + (l0.text.length > 16 ? '…' : '') : mp ? mp : ''); return '【' + ty + '】' + d + (mp && d !== mp && !p.text ? '（' + mp + '）' : ''); }
  const CHOICES = () => { const o = []; for (const q of Q().L) for (const s of q.steps || []) if (s.t === 'choice' && s.key && !o.some(c => c.key === s.key)) o.push({ key: s.key, ch: q.ch, text: s.text || s.key, opts: s.opts.map(x => [x.v, x.label]) }); return o; };
  function endingNow() { const Qs = Q(), D = id => Qs.isDone(id), bond = Qs.bond(), xue = Qs.xue(), heart = ['c9_s_hayate', 'c10_s_shion'].filter(D).length + (Qs.choice('c6_confess') === 'confess' ? 1 : 0);
    return { bond, xue, heart, end: xue >= 6 && bond >= 2 && heart >= 2 ? 'true' : bond <= -2 ? 'storm' : 'nameless' }; }
  /* ---------- 不扣血、氣永遠滿、無冷卻：主角、夥伴、同行的人一起算 ---------- */
  function keep() { const o = CH.on; if (!(o.god || o.qi || o.nocd) || G.mode !== 'play') return; const H = G.H, L = (G.PARTY && G.PARTY.list) || [], F = ((G.MALLY && G.MALLY.list) || []).filter(s => s._fol && s.st !== 'dead');
    if (o.god) { if (H.hp > 0) H.hp = H.hpMax; for (const P of L) if (P.st !== 'down') P.hp = P.hpMax; for (const s of F) s.hp = s.hpMax; }
    if (o.qi) { R().d().qi = 100; for (const P of L) P.link = 100; }   /* 夥伴的氣＝連攜條 */
    if (o.nocd) { for (const P of L) for (const k in P.cd) P.cd[k] = 0; for (const s of F) s.cd = Math.min(s.cd || 0, 1); } }
  /* ---------- 速度控制 ---------- */
  function install() { const sk0 = G.step; G.step = function () { const r = sk0.apply(this, arguments); keep(); return r; }; const st0 = G.step; let acc = 0; G.step = function () { if (G.mode !== 'play' || T.ts === 1) return st0(); if (T.ts === 0) { if (T.step1 > 0) { T.step1--; st0(); } else G.UI.step(); return; } acc += T.ts; if (acc >= 1) { acc -= 1; st0(); } else G.UI.step(); };
    const ud0 = G.UI.draw; G.UI.draw = function () { ud0(); if (T.ts !== 1 && G.mode === 'play') G.txt(T.ts === 0 ? '⏸ 暫停（測試）' : '速度 ×' + T.ts, G.LW / 2, 86 + G.SAFE.t, 12, '#6fb0f0', 'center', G.FONT_S, 900);
      if (!T.anchor || G.mode !== 'play') return; const Wp = W(); for (const [fn, col] of [['bladePt', '#ffe066'], ['muzzle', '#ff6a6a']]) { let p = null; try { p = Wp[fn] && Wp[fn](); } catch (e) {} if (!p) continue; const x = p.x !== undefined ? p.x : p[0], y = p.y !== undefined ? p.y : p[1], s = G.SC.toScreen(x, y);
        ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(s.x, s.y, 6, 0, 6.283); ctx.moveTo(s.x - 10, s.y); ctx.lineTo(s.x + 10, s.y); ctx.moveTo(s.x, s.y - 10); ctx.lineTo(s.x, s.y + 10); ctx.stroke(); }
      const hs = G.SC.toScreen(G.H.x, G.H.y); ctx.strokeStyle = '#7fd6e6'; ctx.beginPath(); ctx.arc(hs.x, hs.y, 5, 0, 6.283); ctx.stroke(); }; }
  (function wait() { if (G.step && G.UI && G.UI.draw) install(); else setTimeout(wait, 20); })();
  /* ---------- 頁面 ---------- */
  M.PAGE['測試'] = function (x, y, w, h) { const fs = G.FS(), RH = Math.round(Math.max(32, 32 * fs)), gap = 6, cx = x + 22, cw = w - 44, cols = cw > 480 ? 3 : 2;   /* r3.286.0：改成分頁（頂列「分頁」下拉選，跟勾玉、設定同一套），一次只畫一頁 */
    if (!(T.tab >= 0 && T.tab < TABS.length)) T.tab = 0; M.ui.box(x, y, w, h); T.hh = T.hh || {}; const i = T.tab;
    const H0 = (T.hh[i] || 900) + 16, off = M.ui.scrollArea('tui', x, y + 4, w, h - 8, H0); M.ui.clip(x, y + 4, w, h - 8); VIS = [y + 4, y + h - 4];
    let yy = y + 8 + off; const head = t => { yy += 6; G.txt(t, cx, yy + 9, 12, C.gold, 'left', G.FONT_S, 900); ctx.font = `900 ${12 * fs}px ${G.FONT_S}`; const tw = ctx.measureText(t).width; ctx.fillStyle = 'rgba(227,194,122,.25)'; ctx.fillRect(cx + tw + 10, yy + 9, Math.max(0, cw - tw - 10), 1); yy += 24; };
    const grid = (list, n, f) => { const BW = Math.round(230 * fs), bw = Math.min(BW, (cw - (n - 1) * gap) / n); if (list.length > n) n = Math.max(n, Math.min(list.length, Math.floor((cw + gap) / (bw + gap))));   /* 按鈕最寬 230，不再撐滿整列；放得下就多排幾欄 */ list.forEach((it, k) => f(it, cx + (k % n) * (bw + gap), yy + Math.floor(k / n) * (RH + gap), bw)); yy += Math.ceil(list.length / n) * (RH + gap) + 4; };
    const text = (t, col) => { ctx.font = `500 ${11 * fs}px ${G.FONT}`; for (const l of G.wrap(String(t), cw - 4)) { G.txt(l, cx + 2, yy + 9, 11, col || C.sub, 'left', G.FONT, 500); yy += 17 * fs; } yy += 3; };
    const hit0 = M.ui.hit; M.ui.hit = function (hx, hy, hw, hh, fn) { const t = Math.max(hy, VIS[0]), b = Math.min(hy + hh, VIS[1]); if (b - t < 4) return; return hit0.call(this, hx, t, hw, b - t, fn); };   /* r3.749.0：按鈕被捲到上方膠囊／下緣底下時，只在看得到的那一段才能按（原本點上方膠囊會連按到被蓋住的按鈕） */
    try { const y0 = yy; PAGES[i].draw( { cx, cw, cols, RH, gap, head, grid, text, get y() { return yy; }, set y(v) { yy = v; } }); T.hh[i] = yy - y0; } finally { M.ui.hit = hit0; }
    ctx.restore(); VIS = null; };
  (function hkO() { if (!M.OPTS) return G.WAIT(hkO, 60); M.OPTS['測試'] = { list: () => TABS.map(t => [t, '#e3c27a']), get: () => T.tab || 0, set: j => { T.tab = j; M.scroll.tui = 0; } }; })();
  const OLD = [
    { draw(u) {
        u.head('開關（只在這次遊玩有效）'); const TOG = [['god', '不扣血'], ['kill', '秒殺'], ['nocd', '技能無冷卻'], ['qi', '氣永遠滿'], ['free', '免費學技能'], ['unlock', '全部解鎖'], ['fps', '顯示 FPS'], ['walk', '顯示可走範圍']];
        u.grid(TOG, u.cols, ([k, n], bx, by, bw) => btn(bx, by, bw, u.RH, n + '：' + (CH.on[k] ? '開' : '關'), () => { CH.on[k] = !CH.on[k]; }, CH.on[k] ? 'on' : 'test'));
        u.grid([['回復全滿', () => { G.H.hp = G.H.hpMax; R().d().qi = 100; G.UI.toast('生命・氣 全滿'); }]], u.cols, ([n, f], bx, by, bw) => btn(bx, by, bw, u.RH, n, f)); } },
    /* 劇情：快速推進（完成這一步／這個任務）＋跳到指定進度（路線、補強度、章 → 任務 → 步驟） */
    { draw(u) { const Qs = Q(), qs = G.SAVE.data.qs || {}, cq = curQ(), cs = cq && qs[cq.id];
        u.head('快速推進'); if (cq) u.text('目前：' + (cq.main ? '主線' : '支線') + '「' + cq.title + '」第 ' + ((cs && cs.s || 0) + 1) + '／' + cq.steps.length + ' 步　' + stepName(cq.steps[Math.min(cq.steps.length - 1, (cs && cs.s) || 0)]), C.ink); else u.text('目前沒有進行中的任務。');
        u.grid([['完成目前這一步', () => stepDone(0)], ['完成目前這個任務', () => stepDone(1)]], 2, ([n, f], bx, by, bw) => btn(bx, by, bw, u.RH, n, cq ? f : null, cq ? 'save' : 'off', 'sd' + n));
        u.head('跳到指定進度'); u.text('會把目標之前的任務全部標成完成、頭目標成已打、夥伴加入，並傳送過去。');
        const lab = (t, opts, cur, set) => { const y0 = u.y, lwid = 112 * G.FS(), n = opts.length, bw = Math.min(86 * G.FS(), (u.cw - lwid - (n - 1) * 4) / n); G.txt(t, u.cx + 2, y0 + u.RH / 2 + 1, 12, C.ink, 'left', G.FONT, 700); opts.forEach((o, k) => btn(u.cx + lwid + k * (bw + 4), y0 + 2, bw, u.RH - 4, o, () => set(k), cur === k ? 'on' : 'test')); u.y = y0 + u.RH + 4; };
        lab('之前的抉擇', ROUTE, T.route || 0, k => { T.route = k; }); lab('補上該章強度', ['不補', '補上'], T.pow ? 1 : 0, k => { T.pow = k; });
        u.text(['抉擇維持現在的樣子。', '影響人妖羈絆的抉擇都選偏妖怪那邊，其餘沒選過的填第一個選項。', '影響人妖羈絆的抉擇都選偏人類那邊，其餘沒選過的填第一個選項。', '偏妖怪＋向小雪坦白＋拒絕獻祭＋好感補到 2（心結的兩條支線在第 9、10 章，跳過那兩章就會算完成）。'][T.route || 0] + (T.pow ? '　補強度＝等級拉到該章水準、換一套該等級的裝備、熟練度與夥伴等級跟上。' : ''));
        u.text('章節（1～12＝本篇；北歐、對馬、吸血鬼、希臘＝外傳）');
        u.grid(Array.from({ length: 16 }, (_, k) => k + 1), u.cols === 3 ? 8 : 6, (c, bx, by, bw) => btn(bx, by, bw, u.RH, GDN[c] || '第 ' + c + ' 章', () => { T.ch = c; T.q = null; }, T.ch === c ? 'on' : 'test'));   /* r3.423.0：外傳 13～16 都能跳 */
        const OD = ordOf(Qs), L = Qs.L.filter(q => q.ch === T.ch).sort((a, b) => ((b.main ? 1 : 0) - (a.main ? 1 : 0)) || ((OD.has(a.id) ? OD.get(a.id) : 1e9) - (OD.has(b.id) ? OD.get(b.id) : 1e9)));   /* r3.511.0：主線照劇情順序列 */
        for (const q of L) { const s = qs[q.id], st = s ? (s.done ? '已完成' : '進行中・第 ' + (s.s + 1) + ' 步') : '未接', open = T.q === q.id;
          row(u.cx, u.y, u.cw, u.RH, { tag: q.main ? '主線' : q.boss ? '頭目' : '支線', tagCol: q.main ? '#f3d98a' : q.boss ? '#f0a052' : '#86cf8f', tagFill: q.main, label: q.title, right: st + (open ? '　▲' : '　▼'), rightCol: s && !s.done ? '#ffd65a' : C.sub, kind: open ? 'on' : '', f: () => { T.q = open ? null : q.id; } }); u.y += u.RH + 4;
          if (open) { const S = (q.giver ? [[-1, '【接任務】' + (q.giver.name || '')]] : []).concat(q.steps.map((p, i) => [i, (i + 1) + '．' + stepName(p)]));
            for (const [i, n] of S) { const here = s && !s.done && s.s === i; row(u.cx + 18, u.y, u.cw - 18, u.RH - 4, { tag: here ? '目前' : null, tagCol: '#ffd65a', tagFill: 1, label: n, right: '跳到這裡', rightCol: '#f0a052', kind: 'save', key: 'j' + q.id + i, f: () => T.jump(q, i) }); u.y += u.RH; } u.y += 4; } } } },
    /* 抉擇與結局：結局走向、小雪好感、心結，加上全部章節的抉擇（原本分散在兩頁） */
    { draw(u) { const e = endingNow(), NM = { true: '真結局（晴）', storm: '暴雨結局（雨）', nameless: '無名結局（霧）' }, fs = G.FS(), S0 = G.SAVE.data;
        u.head('目前結局走向'); { const y0 = u.y, hh = 62 * fs; ctx.fillStyle = 'rgba(150,92,36,.2)'; G.rr(u.cx, y0, u.cw, hh, 7); ctx.fill(); ctx.fillStyle = '#e3c27a'; ctx.fillRect(u.cx, y0 + 5, 3, hh - 10);
          G.txt(NM[e.end], u.cx + 14, y0 + 17 * fs, 16, '#fff3d6', 'left', G.FONT_S, 900);
          const mw = (u.cw - 28 - 48) / 3, meter = (k, t, v, mx, okv, neg) => { const mx0 = u.cx + 14 + k * (mw + 24), my = y0 + 40 * fs, good = neg ? v <= okv : v >= okv; G.txt(t, mx0, my, 11, C.sub, 'left', G.FONT, 600); G.txt(String(v) + (mx ? '／' + mx : ''), mx0 + mw, my, 13, good ? '#86cf8f' : C.ink, 'right', G.FONT_S, 900);
            ctx.fillStyle = 'rgba(255,255,255,.12)'; G.rr(mx0, my + 9 * fs, mw, 4, 2); ctx.fill(); ctx.fillStyle = good ? '#86cf8f' : '#e3c27a'; if (mx) { G.rr(mx0, my + 9 * fs, Math.max(3, mw * Math.max(0, Math.min(1, v / mx))), 4, 2); ctx.fill(); } else { const cxm = mx0 + mw / 2, ww = mw / 2 * Math.max(-1, Math.min(1, v / 5)); ctx.fillRect(Math.min(cxm, cxm + ww), my + 9 * fs, Math.max(2, Math.abs(ww)), 4); ctx.fillStyle = '#fff3d6'; ctx.fillRect(cxm - 0.5, my + 7 * fs, 1, 8); } };
          meter(0, '小雪好感', e.xue, 6, 6); meter(1, '人妖羈絆', e.bond, 0, 2); meter(2, '心結', e.heart, 2, 2); u.y = y0 + hh + 6; }
        u.text('真結局＝好感 6 以上、羈絆 +2 以上、心結 2；暴雨結局＝羈絆 −2 以下；其餘＝無名結局。');
        u.grid([['小雪好感 +1', () => { S0.xueLove = (S0.xueLove || 0) + 1; done('小雪好感 ' + Q().xue()); }, 'x1'], ['小雪好感 −1', () => { S0.xueLove = (S0.xueLove || 0) - 1; done('小雪好感 ' + Q().xue()); }, 'x0'],
          ...[['颯的心結', 'c9_s_hayate'], ['汐音的心結', 'c10_s_shion']].map(([n, id]) => [n + (Q().isDone(id) ? '：已解' : '：未解'), () => { const qs = S0.qs = S0.qs || {}; if (qs[id] && qs[id].done) delete qs[id]; else qs[id] = { s: 0, done: 1 }; done(n); }, 'h' + id, Q().isDone(id)])], u.cols === 3 ? 4 : 2, ([n, f, k, on], bx, by, bw) => btn(bx, by, bw, u.RH, n, f, on ? 'on' : 'save', k));
        u.head('各章抉擇（點了直接設定結果）'); const XK = { c6_confess: '好感・心結', c10_xue: '好感' };
        for (const c of CHOICES().sort((a, b) => a.ch - b.ch)) { const y0 = u.y, my = y0 + 10 * fs; let tx = u.cx + 2; tx += chip('第 ' + c.ch + ' 章', tx, my, '#e3c27a') + 5; if (BV[c.key]) tx += chip('羈絆', tx, my, '#6fb0f0', 1) + 5; if (XK[c.key]) tx += chip(XK[c.key], tx, my, '#f0a0b8', 1) + 5;
          ctx.font = `700 ${12 * fs}px ${G.FONT}`; let t = String(c.text); while (t.length > 2 && ctx.measureText(t).width > u.cx + u.cw - tx - 4) t = t.slice(0, -2) + '…'; G.txt(t, tx, my + 1, 12, C.ink, 'left', G.FONT, 700); u.y = y0 + 22 * fs;
          u.grid(c.opts, Math.min(u.cols, c.opts.length), ([v, l], bx, by, bw) => btn(bx, by, bw, u.RH, l + (BV[c.key] ? (BV[c.key][0] === v ? '（羈絆 +1）' : BV[c.key][1] === v ? '（羈絆 −1）' : '') : ''), () => { (S0.qc = S0.qc || {})[c.key] = v; done('抉擇：' + l); }, Q().choice(c.key) === v ? 'on' : 'save', 'c' + c.key + v)); u.y += 4; } } },
    { draw(u) { const Wp = W(), cur = Wp.cur(); u.head('武器（目前：' + cur.n + '）');
        u.grid(Wp.LIST, u.cols, (wp, bx, by, bw) => btn(bx, by, bw, u.RH, wp.n, () => { const d = R().d(); if (!d.bag.some(it => R().TPL[it.t].slot === 'weapon' && (it.wk || 'katana') === wp.id) && (d.eq.weapon.wk || 'katana') !== wp.id) { const it = R().make(0, 0, 1, [], null); it.wk = wp.id; d.bag.push(it); } Wp.equip(wp.id); }, wp.id === cur.id ? 'on' : Wp.loading ? 'off' : 'test'));
        /* r3.264.1：秘傳全部參悟（含提示），秘傳書直接看得到招式順序 */
        const hall = Object.values((G.MV2 && G.MV2.HD) || {}).flat(), hd0 = R().d().hiden || {}, hn = hall.filter(q => hd0[q.id]).length;
        u.grid([['秘傳全習得（' + hn + '／' + hall.length + '）', () => { const d = R().d(); d.hiden = d.hiden || {}; d.hhint = d.hhint || {}; for (const q of hall) { d.hiden[q.id] = 1; d.hhint[q.id] = 1; } done('秘傳 ' + hall.length + ' 招全部參悟'); }, hn === hall.length ? 'on' : 'save']], 1, ([n, f, k], bx, by, bw) => btn(bx, by, bw, u.RH, n, f, k, 'hdall'));
        u.head('速度'); u.grid([[1, '×1'], [0.5, '×0.5'], [0.25, '×0.25'], [0, '暫停']], 4, ([v, n], bx, by, bw) => btn(bx, by, bw, u.RH, n, () => { T.ts = v; }, T.ts === v ? 'on' : 'test'));
        u.grid([['逐格（暫停時前進 1 格）', () => { T.ts = 0; T.step1 = 1; }], ['錨點：' + (T.anchor ? '開' : '關'), () => { T.anchor = !T.anchor; }], ['判定框：' + (G.VX && G.VX.showHit ? '開' : '關'), () => { G.VX.showHit = !G.VX.showHit; }]], 3, ([n, f], bx, by, bw) => btn(bx, by, bw, u.RH, n, f));
        u.text('錨點：黃＝刀刃點、紅＝槍口、青＝主角腳下。判定框（綠）＝招式實際打得到的範圍。', C.sub);
        const cast = (k, id) => { M.close(); const sl = Wp.slots(), d = R().d(); d.wsk = d.wsk || {}; if (k === 'sk') { if (!Wp.lv(id)) d.wsk[Wp.key(id)] = 1; sl.A = id; G.STORY.later(6, () => { G.IN.skA = true; }); } else if (k === 'mv') { Wp.setC(0, id); G.STORY.later(6, () => { G.IN.c1 = true; }); } else if (k === 'ult') G.STORY.later(6, () => { R().d().qi = 100; G.IN.ult = true; }); else G.STORY.later(6, () => { G.IN.atk = true; }); };
        u.head('招式（點了關選單並施放）'); u.grid([['普攻', 'atk', 0], ['奧義', 'ult', 0]].concat(cur.sk.filter(s => s.t !== '奧義').map(s => [s.n + '（' + s.t + '）', 'sk', s.id]), (cur.mv || []).map(m => [m.n + '（' + ((G.MV2 && G.MV2.CATN[m.cat]) || '招式') + '）', 'mv', m.id])), u.cols, ([n, k, id], bx, by, bw) => btn(bx, by, bw, u.RH, n, () => cast(k, id)));
        const HD = (G.MV2 && G.MV2.HD[cur.id]) || []; if (HD.length) { u.head('秘傳（直接施放，不算參悟）'); u.grid(HD.map(q => [q.n, q.id]), u.cols, ([n, id], bx, by, bw) => btn(bx, by, bw, u.RH, n, () => { M.close(); G.STORY.later(6, () => G.MV2.play(id)); })); } } },
    { draw(u) { const PY = G.PARTY, ids = Object.keys(PY.DEF), s = PY.slots(), f = F(); u.head('夥伴（加入會改存檔）');
        for (const id of ids) { const D = PY.DEF[id], jk = id === 'shiro' ? 'shiroJoin' : 'join_' + id, on = !!f[jk]; u.text(D.name + (on ? '　已加入' : '　未加入') + (s.includes(id) ? '・出戰 ' + (s.indexOf(id) + 1) : ''));
          const P = PY.list.find(p => p.id === id), act = n => () => { if (!P) return G.UI.toast('先設出戰並關選單'); M.close(); G.STORY.later(6, () => PY.cast(P, n, 'tap')); };
          u.grid([[on ? '退出' : '加入', () => { if (on) { delete f[jk]; const i = s.indexOf(id); if (i >= 0) PY.setSlot(i, null); } else { f[jk] = 1; PY.onJoin(id); } done(D.name + (on ? ' 退出' : ' 加入')); }, 'save'], ['出戰 1', () => PY.setSlot(0, id), on ? 'test' : 'off'], ['出戰 2', () => PY.setSlot(1, id), on ? 'test' : 'off'], ['普攻', act('ordinary'), P ? 'test' : 'off'], ['指令', act('command'), P ? 'test' : 'off'], ['大招', act('grandCombo'), P ? 'test' : 'off']], u.cols === 3 ? 6 : 3,
            ([n, fn, k], bx, by, bw) => btn(bx, by, bw, u.RH, n, fn, k, 'p' + id + n)); } } },
    { draw(u) { const S = G.D.scenes, grp = [['城鎮', Object.keys(S).filter(i => /^(hub_|T_)/.test(i))]];
        for (let c = 1; c <= 12; c++) grp.push(['第 ' + c + ' 章', HUB().ids(c).filter(i => S[i])]); grp.push(['外傳', Object.keys(S).filter(i => /^[GTEO]\d\d$/.test(i)).sort()]);   /* r3.391.0：外傳地圖（北歐 G、對馬 T、吸血鬼 E、希臘 O） */
        grp.push(['副本', Object.keys(S).filter(i => /^D_/.test(i))], ['任務地圖', Object.keys(S).filter(i => S[i].quest && !(G.RUNMAPS || {})[i] && !/^(hub_|T_|D_)/.test(i))]);
        u.head('一直跑的地圖'); u.grid(Object.keys(G.RUNMAPS || {}).map(k => [G.RUNMAPS[k].name, () => { M.close(); G.DLG.list = null; G.QSTAGE.runTry(k); }]), u.cols, ([n, f], bx, by, bw) => btn(bx, by, bw, u.RH, n, f, 'test'));
        if (G.OBST) { const OB = G.OBST, go = id => { M.close(); G.DLG.list = null; OB.re(id); G.SC.trans = { t: 0, to: id, at: null }; }, LN = [['隨機', null], ['散石', 'scatter'], ['倒樹', 'tree'], ['中央大石', 'center'], ['空曠', 'open']];
          const TN = [['山林', 'wood'], ['紅葉', 'maple'], ['雪地', 'snow'], ['海邊', 'sea'], ['荒漠', 'sand'], ['黃泉・山洞', 'yomi'], ['古戰場', 'war']], tg = T.og || 'wood';
          u.head('地圖障礙物'); u.grid(TN, u.cols === 3 ? 5 : 4, ([n, k], bx, by, bw) => btn(bx, by, bw, u.RH, n, () => { T.og = k; }, tg === k ? 'on' : 'test', 'obt' + n)); u.grid(Object.keys(OB.T.MAP).filter(id => S[id] && OB.T.MAP[id] === tg).map(id => [S[id].name, () => go(id)]), u.cols, ([n, f, k], bx, by, bw) => btn(bx, by, bw, u.RH, n, f, k || 'test', 'ob' + n));
          u.head('擺法（選了再點上面的地圖）'); u.grid(LN, u.cols === 3 ? 5 : 4, ([n, k], bx, by, bw) => btn(bx, by, bw, u.RH, n, () => { OB.force = k; }, OB.force === k ? 'on' : 'test', 'obl' + n)); }
        u.head('分組'); u.grid(grp.map((g, i) => [g[0], i]), u.cols === 3 ? 5 : 4, ([n, i], bx, by, bw) => btn(bx, by, bw, u.RH, n, () => { T.mg = i; }, T.mg === i ? 'on' : 'test'));
        u.head('傳送：' + grp[T.mg][0]); u.grid(grp[T.mg][1], u.cols, (id, bx, by, bw) => btn(bx, by, bw, u.RH, S[id].name || id, () => { M.close(); G.DLG.list = null; G.SC.trans = { t: 0, to: id, at: null }; }, id === G.SC.id ? 'off' : 'test'));
        if (G.HUBV) { u.head('兩岸城外觀（目前：' + (G.HUBV.cur || '白天') + '）'); u.grid(G.HUBV.opts, u.cols === 3 ? 5 : 4, ([n, v], bx, by, bw) => btn(bx, by, bw, u.RH, n, () => { M.close(); G.HUBV.set(v); if (G.SC.id !== 'hub_city') G.SC.trans = { t: 0, to: 'hub_city', at: null }; }, G.HUBV.force === v ? 'on' : 'test')); } } },   // r3.129.0
    { draw(u) { const spawn = (n, el) => { const foes = (G.WORLD.meta[G.SC.id] || {}).foes || G.SC.def.foes || ['akaoni']; Promise.resolve(G.ASSET.enemies(foes)).then(() => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, x = G.H.x + Math.cos(a) * 220, y = G.H.y + Math.sin(a) * 70; if (!G.SC.walkable(x, y)) continue; const e = G.spawnOni(x, y, i * 15, null, foes[i % foes.length]); if (e && el) { e.elite = '精英'; e.hp = e.hpMax = Math.round(e.hpMax * 3); e.atk = Math.round(e.atk * 1.3); e.ratio *= 1.15; } } G.UI.toast('生成 ' + n + (el ? ' 精英' : ' 隻')); }); M.close(); };
        u.head('生成'); if (G.GDB) u.grid(Object.keys(G.GDB.L).map(k => ['外傳頭目：' + G.GDB.L[k].name, () => { M.close(); G.GDB.start(k); }]), u.cols, ([n, f], bx, by, bw) => btn(bx, by, bw, u.RH, n, f, 'save')); u.grid([['一般怪 ×5', () => spawn(5)], ['精英 ×1', () => spawn(1, 1)], ['本圖頭目重生', () => { const id = G.SC.id; delete F()['boss_' + id]; if (G.SAVE.data.bossT) delete G.SAVE.data.bossT[id]; M.close(); G.SC.trans = { t: 0, to: id, at: null }; }, 'save'],
          ['清除敵人', () => { for (const e of G.E) if (e.st !== 'dead') { e.st = 'dead'; e.t = 0; } G.UI.toast('已清除'); }]], u.cols,
          ([n, f, k], bx, by, bw) => btn(bx, by, bw, u.RH, n, f, k, 'g' + n));
        if (G.XC && G.BESTIARY) { const rg = ['jp', 'cn', 'eu'][T.xg || 0]; u.head('妖怪加招（點名字叫出來，招式輪流放）'); u.grid([['日本', () => { T.xg = 0; }, !T.xg], ['山海經', () => { T.xg = 1; }, T.xg === 1], ['西方', () => { T.xg = 2; }, T.xg === 2], ['叫精英', () => { T.xe = !T.xe; }, T.xe]], 4, ([n, f, o], bx, by, bw) => btn(bx, by, bw, u.RH, n, f, o ? 'on' : 'test', 'xc' + n));
          u.grid(G.BESTIARY.lists()[rg].filter(q => G.XC.TB[q.code]), u.cols === 3 ? 5 : 4, (q, bx, by, bw) => btn(bx, by, bw, u.RH, q.n, () => { M.close(); G.XC.demo(q.code, T.xe); }, 'test', 'xc' + q.code)); } } },
    /* r3.748.0：角色（等級、技能點、熟練、職業、巔峰、夥伴技能點、外觀、難度、轉生、里歐） */
    { draw(u) { const d = R().d(), S0 = G.SAVE.data, DF = G.GDIFF || []; u.head('角色（會改存檔）');
        const L = [['等級 +10', () => { for (let i = 0; i < 10 && d.lv < 100; i++) { d.lv++; d.sp += 2; } d.exp = 0; R().recalc(); G.H.hp = G.H.hpMax; done('Lv ' + d.lv); }], ['等級 100', () => { d.sp += (100 - d.lv) * 2; d.lv = 100; d.exp = 0; R().recalc(); done('Lv 100'); }], ['技能點 +20', () => { d.sp += 20; done('技能點 ' + d.sp); }],
          ['錢 +100 萬', () => { d.gold += 1000000; done('錢 ' + G.fmtN(d.gold)); }], ['此武器熟練滿', () => { const p = W().prof(); p.lv = W().PROF_MAX; p.exp = 0; done('熟練度滿'); }], ['全武器熟練滿', () => { for (const w of W().LIST) { const p = W().prof(w.id); p.lv = W().PROF_MAX; p.exp = 0; } done('全部武器熟練度滿'); }],
          ['職業全部升滿', () => { const GR = G.GROW, j = GR.jd(); for (const jb of GR.JOBS) { j.lv[jb.id] = jb.max; j.xp[jb.id] = 0; } F().tJobAll = 1; R().recalc(); G.SAVE.markDirty(); done('七個職業全部滿級（不看章節，都能轉職）'); }],
          ['巔峰 +50', () => { d.pk = (d.pk || 0) + 50; d.pp = (d.pp || 0) + 50; R().recalc(); done('巔峰 ' + d.pk); }],
          ['夥伴技能點 +20', () => { const rb = S0.rb || (S0.rb = { n: 0, pb: 0, hist: [] }); rb.pb = (rb.pb || 0) + 20; done('每位夥伴技能點 +20'); }],
          ['外觀全部解鎖', () => { if (G.SKIN3) for (const k in G.SKIN3.SK) F()['sk_' + k] = 1; F().sk_dragon = 1; F().sk_old3 = 1; done('斯特恩、蒙特、拉薩姆、外傳外觀 3 套、磐守龍鎧 已解鎖（角色 › 職業）'); }]];
        u.grid(L, u.cols, ([n, f], bx, by, bw) => btn(bx, by, bw, u.RH, n, f, 'save', 'i' + n));
        u.head('難度（目前：' + ((DF[S0.gdiff === undefined ? 1 : S0.gdiff] || {}).n || '?') + '）'); u.grid(DF.map((q, i) => [q.n, i]), Math.min(5, u.cols + 2), ([n, i], bx, by, bw) => btn(bx, by, bw, u.RH, n, () => { S0.gdiff = i; done('難度：' + n); }, (S0.gdiff === undefined ? 1 : S0.gdiff) === i ? 'on' : 'save', 'df' + i));
        const rb = S0.rb || { n: 0 }; u.head('轉生輪次（目前第 ' + ((rb.n || 0) + 1) + ' 輪；敵人等級 +' + (G.REBIRTH ? G.REBIRTH.bonus() : 0) + '）');
        u.grid([0, 1, 2, 3, 4], 5, (n, bx, by, bw) => btn(bx, by, bw, u.RH, '第 ' + (n + 1) + ' 輪', () => { const r = S0.rb || (S0.rb = { n: 0, pb: 0, hist: [] }); r.n = n; done('轉生輪次：第 ' + (n + 1) + ' 輪'); }, (rb.n || 0) === n ? 'on' : 'save', 'rb' + n));
        const LE = G.LEON; if (LE) { const ld = LE.SAV(); u.head('里歐（外觀 Lv ' + ld.lv + '・技能點 ' + ld.pt + (F().leonOpen ? '・已解鎖' : '') + '）');
          u.grid([['解鎖里歐', () => { F().leonOpen = 1; LE.boot(); done('里歐外觀已解鎖（選單 › 角色 › 職業 › 最下面）'); }], ['外觀 Lv +10', () => { ld.lv = Math.min(100, ld.lv + 10); ld.pt += 20; done('里歐外觀 Lv ' + ld.lv); }],
            ['技能點 +20', () => { ld.pt += 20; done('里歐技能點 ' + ld.pt); }], ['已開放招式全部 Lv5', () => { const m = LE.META; if (!m) return G.UI.toast('里歐素材載入中，稍後再按'); let n = 0; for (const c in m) if (LE.open(c)) { ld.sk[c] = 5; n++; } ld.lv = Math.max(ld.lv, 95); done(n + ' 招 → Lv5'); }], ['TP／氣 全滿', () => { ld.tp = 100; d.qi = 100; done('TP 100・氣 100'); }]],
            u.cols, ([n, f], bx, by, bw) => btn(bx, by, bw, u.RH, n, f, 'save', 'le' + n)); } } },
    /* r3.748.0：裝備（生成一般裝備＋專屬裝備分組：一組一顆「全拿」，點組名展開單件） */
    { draw(u) { const d = R().d(), ME = G.MEIBUTSU;
        u.head('生成裝備：品質'); u.grid(R().QUAL, 6, (q, bx, by, bw) => btn(bx, by, bw, u.RH, q.n, () => { CH.q = R().QUAL.indexOf(q); }, CH.q === R().QUAL.indexOf(q) ? 'on' : 'test'));
        u.head('生成裝備：武器種類（不選＝隨機部位）'); u.grid([[null, '隨機部位']].concat(W().LIST.map(w => [w.id, w.n])), u.cols === 3 ? 7 : 4, ([k, n], bx, by, bw) => btn(bx, by, bw, u.RH, n, () => { T.wk = k; }, T.wk === k ? 'on' : 'test'));
        u.grid([['生成 1 件', () => { let it; for (let i = 0; i < 200; i++) { it = R().roll(Math.max(1, d.lv), null); if (!T.wk || R().TPL[it.t].slot === 'weapon') break; } if (T.wk) it.wk = T.wk; it.q = CH.q; const Qd = R().QUAL[CH.q], keys = Object.keys(R().AFF); it.aff = [];
          for (let i = 0; i < Qd.aff; i++) { const k = keys[Math.floor(Math.random() * keys.length)]; it.aff.push([k, R().affVal(k, d.lv, 1, 1)]); } if (R().addItem(it)) done('獲得【' + Qd.n + '】' + R().name(it)); }],
          ['三神器各 1 件', () => { for (const k of ['t_akaorochi', 't_komakin', 't_kinhannya']) { delete F()['jingi_' + R().TPL[G.ITEMS.JG[k]].jingi]; G.BOSS.onEnd({ id: k }); } }]], 2, ([n, f], bx, by, bw) => btn(bx, by, bw, u.RH, n, f, 'save', 'k' + n));
        if (!ME || !ME.make) return; const own = () => { const S = new Set(); for (const it of d.bag.concat(Object.values(d.eq || {}))) if (it && it.uq) S.add(it.uq); return S; };
        const give = ks => { const o = own(); let n = 0, full = 0; for (const k of ks) { if (o.has(k)) continue; const it = ME.make(k, R().effLv ? R().effLv() : d.lv); if (it && R().addItem(it)) n++; else full++; } done('獲得 ' + n + ' 件' + (full ? '（背包滿，' + full + ' 件沒放進去）' : '')); };
        const UQ = Object.keys(ME.UQ), GRP = [['本篇名物', UQ.filter(k => !/^(gd|vp|ol|kg|dr|sz)_/.test(k)), null], ['外傳（北歐、吸血鬼、希臘）', UQ.filter(k => /^(gd|vp|ol)_/.test(k)), () => { if (G.SKIN3) for (const k in G.SKIN3.SK) F()['sk_' + k] = 1; }],
          ['劍豪', UQ.filter(k => /^kg_/.test(k)), null], ['守護之龍', UQ.filter(k => /^dr_/.test(k)), () => { F().sk_dragon = 1; }], ['終章', UQ.filter(k => /^sz_/.test(k)), null]];   /* r3.782.0：終章（龍紋玉） */
        u.head('專屬裝備（點組名展開單件）'); T.gx = T.gx || {};
        for (const [g, ks, ex] of GRP) { if (!ks.length) continue; const o = own(), have = ks.filter(k => o.has(k)).length;
          u.grid([[g + '（' + have + '／' + ks.length + '）' + (T.gx[g] ? '　▲' : '　▼'), () => { T.gx[g] = !T.gx[g]; }, 'test'], ['全拿', () => { if (ex) ex(); give(ks); }, 'save']], 2, ([n, f, k], bx, by, bw) => btn(bx, by, bw, u.RH, n, f, T.gx[g] && k === 'test' ? 'on' : k, 'gx' + g + n));
          if (T.gx[g]) u.grid(ks, u.cols, (k, bx, by, bw) => btn(bx, by, bw, u.RH, (o.has(k) ? '✓ ' : '') + ME.UQ[k][0], () => give([k]), 'save', 'gi' + k)); }
        u.grid([['名物 1 件（隨機）', () => { const ks = UQ.filter(k => !/^(kg|dr)_/.test(k)), it = ME.make(ks[Math.floor(Math.random() * ks.length)], d.lv); if (it && R().addItem(it)) done('獲得名物【' + R().name(it) + '】'); }, 'save'],
          ['光劍陣強化到滿（5 把）', () => { F().dr_sw = 2; done('光劍陣：5 把'); }, 'save']], 2, ([n, f, k], bx, by, bw) => btn(bx, by, bw, u.RH, n, f, k, 'gz' + n)); } },
    /* r3.748.0：素材（讀素材總表：全部／各類 +100；重要道具＝直接取得）＋道具 */
    { draw(u) { const d = R().d(), MR = G.ECON && G.ECON.MATREG, MG = G.MAGA; if (!MR) { u.text('素材總表載入中'); return; }
        const addCat = (L, n) => { for (const q of L) MR.add(q, q.key ? 1 : n); };
        u.head('素材（數字＝目前持有）'); u.grid([['全部素材 +100', () => { addCat(MR.REG, 100); done('全部素材 +100'); }, 'save']], 1, ([n, f, k], bx, by, bw) => btn(bx, by, bw, u.RH, n, f, k, 'mall'));
        for (const c of MR.CATS) { const L = MR.of(c); if (!L.length) continue; u.text(c + '：' + L.map(q => MR.nameOf(q) + ' ' + q.get()).join('、'));
          u.grid([[c + (L[0].key ? '　取得' : '　+100'), () => { addCat(L, 100); done(c + (L[0].key ? ' 已取得' : ' +100')); }, 'save']], 2, ([n, f, k], bx, by, bw) => btn(bx, by, bw, u.RH, n, f, k, 'mc' + c)); }
        u.head('道具'); const L2 = [['藥品各 +20', () => { const c = d.cons || (d.cons = { herb: 0, herb2: 0 }); for (const k in c) c[k] = (c[k] || 0) + 20; done('藥品各 +20'); }]];
        if (G.ITEMS && G.ITEMS.IT) L2.push(['外傳道具各 +10', () => { for (const k in G.ITEMS.IT) G.ITEMS.add(k, 10); done('外傳道具各 +10'); }]);
        if (MG && MG.data) L2.push(['勾玉隨機 ×10', () => { const m = MG.data(); m.on = 1; for (let i = 0; i < 10; i++) MG.give(MG.rollGem(Math.max(1, d.lv)), true); done('勾玉 +10（玉匣）'); }],
          ['未淨化勾玉 +50', () => { const m = MG.data(); for (let k = 0; k < 50; k++) m.un.push(MG.rollGem(Math.max(1, d.lv))); done('未淨化勾玉 +50'); }], ['開啟砂狐鑑定', () => { MG.data().on = 1; done('砂狐可以鑑定了'); }]);
        u.grid(L2, u.cols, ([n, f], bx, by, bw) => btn(bx, by, bw, u.RH, n, f, 'save', 'n' + n)); } },
    /* r3.748.0：世界（妖怪村、世界事件、世界頭目）——原本在「系統」頁 */
    { draw(u) { const S0 = G.SAVE.data;
        const YV = G.YVENT, Y = G.YAFF; if (YV && YV.R) { u.head('妖怪村（入住 ' + YV.residents().length + '／' + YV.R.length + '）');
          const goV = fn => () => { const sv = S0.yev || (S0.yev = { cd: {} }); sv.cd = {}; sv.find = null; sv.hunt = null; M.close(); G.DLG.list = null; const run = () => { const ok = fn(); if (ok === false) G.UI.toast('條件不足（入住頭目不夠或事件進行中）'); };
            if (G.SC.id === 'T_yokai') G.STORY.later(10, run); else { G.SC.trans = { t: 0, to: 'T_yokai', at: null }; G.STORY.later(150, run); } };
          u.grid([['頭目全部入住', () => { for (const r of YV.R) F()['yv_' + r[1]] = 1; done('妖怪村頭目全部入住（進村生效）'); }, 'save'],
            ['好感 +1 級（全部）', () => { if (!Y) return; for (const r of YV.R) { const v = Y.aff(r[0]), nx = v < 5 ? 5 : v < 15 ? 15 : v < 30 ? 30 : v; if (nx > v) Y.addAff(r[0], nx - v); } done('全部頭目好感 +1 級'); }, 'save'],
            ['觸發：外敵來襲', goV(YV.raid)], ['觸發：頭目失控', goV(YV.ramp)], ['觸發：頭目尋物', goV(YV.find)], ['觸發：追世界頭目', goV(YV.hunt)]],
            u.cols, ([n, f, k], bx, by, bw) => btn(bx, by, bw, u.RH, n, f, k || 'test', 'yv' + n)); }
        const EVX = G.EVX; if (EVX && EVX.WEV) { u.head('世界事件（在目前地圖觸發）');
          u.grid(Object.keys(EVX.WEV).filter(k => EVX.WEV[k] && EVX.WEV[k].n && EVX.WEV[k].T), u.cols, (k, bx, by, bw) => btn(bx, by, bw, u.RH, (EVX.WEV[k].T ? '【' + EVX.WEV[k].T + '】' : '') + EVX.WEV[k].n, () => { S0.wev = { k, map: G.SC.id, until: Date.now() + 10 * 60000, done: 0, test: 1 }; M.close(); G.DLG.list = null; G.SC.trans = { t: 0, to: G.SC.id, at: null }; }, 'test')); }
        if (G.HYAKKI) u.grid([['【百鬼夜行】在目前地圖開始', () => { M.close(); G.HYAKKI.test('night'); }]], 1, ([n, f], bx, by, bw) => btn(bx, by, bw, u.RH, n, f));
        const WB = G.WB2, BD = G.BOSS && G.BOSS.DEF; if (WB && BD) { const L = WB.pool(); u.head('世界頭目（目前可出現 ' + L.length + ' 隻；點了直接前往）'); if (!L.length) u.text('第 3 章以後、打過該章頭目才會進入名單', C.sub);
          u.grid(L, u.cols, (q, bx, by, bw) => btn(bx, by, bw, u.RH, (q.ph ? '幻影・' : '') + (BD[q.id] ? BD[q.id].name : q.id), () => { const t = Date.now(); S0.wb2 = { id: q.id, map: q.maps[0], n: (q.ph ? '幻影・' : '') + BD[q.id].name, ph: q.ph, until: t + 15 * 60000, next: t + 30 * 60000, done: 0 }; M.close(); G.DLG.list = null; WB.goBoss(); }, 'test')); } } },
    /* r3.748.0：守護之龍篇（百鬼夜行 → 海邊 → 龍身各段 → 心室 → 後日談） */
    { draw(u) { const DS = G.DRAGON, HK = G.HYAKKI; if (!DS || !HK) return; const f = F(); u.head('守護之龍篇（目前：' + (f.dr_done ? '已完成' : f.dr_m6 ? '心室之後' : f.dr_m1 ? '龍身上' : f.hk_s2 ? '海邊之後' : f.hk_s0 ? '百鬼夜行之後' : '未開始') + '）');
        const go = fn => () => { M.close(); G.DLG.list = null; fn(); };
        if (HK.pre) { u.text('前兆（篇章開始前；跳過去會傳到一般地圖，找人說話）：' + ['hkpre1', 'hkpre_s2', 'hkpre2', 'hkpre_n2', 'hkpre_j'].map((k, i) => (i + 1) + (f[k] ? '✓' : '')).join('　'));
          u.grid([['1 白霙・雲海迴廊', 1], ['2 白霙・河港糧倉', 2], ['3 滑瓢・崖邊茶屋', 3], ['4 滑瓢・泊岸漁港', 4], ['5 兩人・黃泉崖路', 5]], u.cols, ([n, k], bx, by, bw) => btn(bx, by, bw, u.RH, n, go(() => HK.pre(k)), 'save', 'hp' + k)); }
        u.grid([['百鬼夜行（第一章村子）', go(() => { f.gameClear = 1; for (const x of ['hk_s0', 'hk_s1', 'hk_s2a', 'hk_s2']) delete f[x]; G.SC.trans = { t: 0, to: 'W_R01_01', at: null }; })], ['海邊平原', go(() => HK.test('coast'))],
          ['龍尾', go(() => DS.test('tail'))], ['龍身・前段', go(() => DS.test('front'))], ['龍身・後段', go(() => DS.test('back'))], ['龍頭', go(() => DS.test('head'))], ['龍的體內・通道', go(() => DS.test('tunnel'))], ['心室', go(() => DS.test('heart'))], ['後日談（海邊白天）', go(() => DS.test('after'))],
          ['篇章完成（百鬼夜行變世界事件）', () => { HK.test('world'); done('守護之龍篇完成'); }], ['篇章重置', () => { for (const k of Object.keys(f)) if (/^(hk_|dr_)/.test(k)) delete f[k]; done('守護之龍篇已重置'); }]],
          u.cols, ([n, fn], bx, by, bw) => btn(bx, by, bw, u.RH, n, fn, 'save', 'dr' + n));
        u.text('跳到某段會把前面的旗標補齊並傳送過去；劇情會自動開始。'); } },
    /* r3.764.0：終章・神州大陸　r3.782.0：這裡只放進度與挑戰；地圖／人物→「地圖」、頭目／世界事件→「戰鬥」、勾玉／名物→「裝備」、代幣／器紋→「素材」 */
    { draw(u) { const f = F(); u.head('終章・神州大陸：進度與挑戰（sz_open：' + (f.sz_open ? '開' : '關') + '）');
        if (!T.szFL && !T.szFLing) { T.szFLing = 1; Promise.all(['js/350_sz_story.js', 'js/351_sz_story2.js'].map(p => fetch(p + '?t=' + Date.now()).then(r => r.text()))).then(A => {
            const out = { '': [] }, re = /flag\('(\w+)'\)|F\(\)\.(\w+) = 1\b/g, SKIP = /^(zy_|qz_|hb_|nm_|sa_|szg_|szy_|szb)/; let cur = '';
            for (const s of A) for (const part of s.split(/Q\.add\(\{ id: '/)) { const m = /^(\w+)'/.exec(part); if (m && part !== s.split(/Q\.add\(\{ id: '/)[0]) { cur = m[1]; out[cur] = out[cur] || []; }
              for (const x of part.matchAll(re)) { const k = x[1] || x[2]; if (!SKIP.test(k) && !out[cur].includes(k)) out[cur].push(k); } }
            T.szFL = out; }).catch(() => { T.szFLing = 0; }); }
        const szQ = () => Q().L.filter(o => o.ch === 17), FL = T.szFL;
        const szJump = id => { const q = Q().by[id]; if (!q || !FL) return G.UI.toast(FL ? '找不到任務' : '旗標表還在讀，等一下'); f.sz_open = 1; T.jump(q, -1);
          const f2 = F(), qs = G.SAVE.data.qs || {}, SV = f2.szv = f2.szv || {}, SN = G.SAVE.data.seen = G.SAVE.data.seen || {};
          for (const k of FL[''] || []) f2[k] = 1; f2.sz_open = 1;
          for (const o of szQ()) { const ok = !!(qs[o.id] && qs[o.id].done); for (const k of FL[o.id] || []) { if (ok) f2[k] = 1; else delete f2[k]; }
            if (ok) for (const st of o.steps || []) if (st && /^SZ\d/.test(st.map || '')) SV[st.map] = SN[st.map] = 1; }
          SV.SZ01 = SN.SZ01 = 1; G.SAVE.markDirty(); };
        u.text('進度跳轉（之前的任務算完成、劇情旗標補齊，傳到這個任務的起點）' + (FL ? '' : '　讀取中…') + '：');
        u.grid(szQ().map(o => [(o.main ? '' : '［支］') + o.title, o.id]), u.cols, ([n, id], bx, by, bw) => btn(bx, by, bw, u.RH, n, () => szJump(id), 'save', 'szj' + id));
        u.grid([['終章全破（尾聲後）', () => { szJump('szep'); const qs = G.SAVE.data.qs; qs.szep = { s: 0, done: 1 }; for (const k of FL ? FL.szep || [] : []) F()[k] = 1; F().sz_end = 1; done('終章：已全破'); }]],
          1, ([n, fn], bx, by, bw) => btn(bx, by, bw, u.RH, n, fn, 'save', 'szjall'));
        u.text('挑戰：鎮妖塔 ' + (f.zy_floor || 0) + '／15 層・器冢 ' + (f.qz_floor || 0) + '／10 層' + (f.qz_clear ? '（全破）' : '') + '・牛魔王 ' + (f.nm_clear ? '✓' : '✗') + '・撒旦 ' + (f.sa_clear ? '✓' : '✗') + '・代幣 ' + (f.zy_tok || 0));
        u.grid([['挑戰全開（塔、器冢、隱藏頭目）', () => { Object.assign(f, { zy_floor: 15, zy_top: 1, qz_open: 1, qz_told: 1, qz_floor: 10, qz_clear: 1, nm_clear: 1, sa_clear: 1 }); done('挑戰全開'); }],
          ['挑戰重置', () => { for (const k of Object.keys(f)) if (/^(zy_(?!tok)|qz_(?!marks)|nm_clear|sa_clear|hb_rp)/.test(k)) delete f[k]; done('挑戰已重置'); }],
          ], u.cols, ([n, fn], bx, by, bw) => btn(bx, by, bw, u.RH, n, fn, 'save', 'szc' + n)); } },
    /* r3.286.0：最近更新——第二輪隱藏線、砂狐勾玉、第 10～12 章新劇情、神社內殿 */
    { draw(u) { const f = F(), S0 = G.SAVE.data, N = G.NG2, MG = G.MAGA, Qs = Q(), go = id => { M.close(); G.DLG.list = null; G.SC.trans = { t: 0, to: id, at: null }; };
        const B = (L, n) => u.grid(L, n || u.cols, ([t, fn, k, key], bx, by, bw) => btn(bx, by, bw, u.RH, t, fn, k, key));
        const jq = (id, si) => { const q = Qs.by[id]; if (!q) return G.UI.toast('找不到任務'); T.jump(q, si || 0); };
        u.head('雪的歸來（第二輪隱藏線）');
        if (N) { const c = N.cond(), x = (S0.qs || {}).ng2; u.text('聽過提示 ' + (c.hint ? '是' : '否') + '・本輪通關 ' + (c.clear ? '是' : '否') + '・真結局且道摩活著 ' + (c.trueDoma ? '是' : '否') + '・心事全完成 ' + (c.hearts ? '是' : '否') + '・役小角在隊上 ' + (c.enno ? '是' : '否'), C.ink);
          u.text('任務：' + (x ? (x.done ? '完成' : '第 ' + (x.s + 1) + ' 步') : '未接') + '・天之脈 ' + (f.ng2_ten ? '有' : '無') + '・地之脈 ' + (f.ng2_chi ? '有' : '無') + '・真・三神器 ' + N.shinN() + '／3・未淨化勾玉 ' + N.unN()); }
        B([['設好開啟條件', () => { S0.rb = Object.assign({ n: 1, pb: {}, hist: [] }, S0.rb || {}, { hint: 1 }); if (!S0.rb.n) S0.rb.n = 1; f.boss_W_R12_06 = 1; f.gameClear = 1; f.ending = 'true'; f.domaGave = 1;
            if (!f.join_enno) { f.join_enno = 1; if (G.PARTY && G.PARTY.onJoin) G.PARTY.onJoin('enno'); } S0.qs = S0.qs || {}; if (G.HEART) for (const h of G.HEART.L) S0.qs[h.qid] = { s: 99, done: 1 };
            for (const id of ['hw1', 'hw2', 'hw3', 'hw4', 'hw5', 'hw6']) S0.qs[id] = { s: 9, done: 1 }; done('開啟條件已設好（役小角要放進隊伍）'); }, 'save', 'ng2c'],
          ['役小角放進隊伍', () => { const P = G.PARTY; if (!f.join_enno) { f.join_enno = 1; if (P.onJoin) P.onJoin('enno'); } P.setSlot(0, 'enno'); done('役小角在隊上'); }],
          ['紙鶴重新飛來', () => { delete f.ng2crane; if (S0.qs) delete S0.qs.ng2; done('回神社或城鎮就會飛來'); }, 'save', 'ng2r'],
          ['傳送：出雲最深處', () => go('D_IZUMO_04')],
          ['取得天、地兩脈之力', () => { f.ng2_ten = f.ng2_chi = 1; done('兩脈之力已取得'); }],
          ['三神器＋未淨化勾玉 900', () => { const Rr = R(), J = Rr.TPL.findIndex(t => t.jingi === 'akaorochi'); for (const k of [0, 1, 2]) Rr.addItem(Rr.make(J + k, 5, Math.max(40, Rr.d().lv), [['atk', 10]], null));
            const m = MG.data(); for (let k = 0; k < 900; k++) m.un.push(MG.rollGem(Math.max(1, Rr.d().lv))); done('三神器、未淨化勾玉 900'); }],
          ['傳送：形代御前祕境', () => go('A_HID_KATASHIRO')], ['傳送：荒魂祕境', () => go('A_HID_CHIGAESHI')],
          ['任務跳到：回報晴明', () => { S0.qs = S0.qs || {}; S0.qs.ng2 = { s: 1, k: 0 }; done('回出雲找晴明'); }, 'save', 'ng2j'],
          ['任務跳到：借玉', () => { S0.qs = S0.qs || {}; S0.qs.ng2 = { s: 2, k: 0, jw: 0 }; f.ng2_jw = {}; done('去各章頭目圖找看守者'); }, 'save', 'ng2k'],
          ['任務跳到：後山', () => { S0.qs = S0.qs || {}; S0.qs.ng2 = { s: 3, k: 0, jw: 11 }; done('去神社後山'); }, 'save', 'ng2m'],
          ['任務跳到：決戰', () => { S0.qs = S0.qs || {}; S0.qs.ng2 = { s: 4, k: 0, jw: 11 }; go('D_IZUMO_04'); }, 'save', 'ng2b'],
          ['快樂結局：神社的雪與道滿', () => { f.ng2_done = 1; S0.qs = S0.qs || {}; S0.qs.ng2 = { s: 5, k: 0, done: 1 }; go('hub_shrine'); }, 'save', 'ng2e']]);
        u.text('祕境頭目要從神社後山的試煉石進去才會播對話、打強化形態。');
        u.head('神諭之地記');
        B([['用目前進度寫一冊（不轉生）', () => { S0.rb = Object.assign({ n: 0, pb: {}, hist: [] }, S0.rb || {}); S0.rb.last = G.BOOK.snap(); done('任務 › 神諭之地記'); }, 'save', 'bk1'],
          ['清掉神諭之地記', () => { if (S0.rb) delete S0.rb.last; done('已清掉'); }, 'save', 'bk0']]);
        u.head('外傳（跳到開頭；完整任務列表在上面的章節選單）');
        B([['北歐・開頭', () => jq('gd_m1'), 'save', 'xg1'], ['對馬・開頭', () => jq('ts_m1'), 'save', 'xg2'], ['吸血鬼・開頭', () => jq('vp_p1'), 'save', 'xg3'], ['希臘・開頭', () => jq('ol_m1'), 'save', 'xg4']]);
        u.head('其他');
        B([['打開珍品屋（砂狐）', () => { M.close(); G.SHOP.open('curio_city', { name: '砂狐', pid: 'sagitsune' }); }], ['傳聞提示重新問', () => { f.rum = {}; done('回兩岸城或神社，夥伴會再說一次'); }],
          ['傳送：神社內殿', () => go('hub_shrine_inner')]]); } },
  ];
  /* r3.306.0：新分頁＝舊頁依序接起來；ID＝編號工具（202_ids 提供） */
  const IDP = k => ({ draw(u) { const I = G.ID; if (I && I.page) I.page(k, u, btn); } });
  const [P_TOG, P_JUMP, P_CHOICE, P_WPN, P_PARTY, P_MAP, P_SPAWN, P_CHAR, P_GEAR, P_MATS, P_WORLD, P_ARC, P_NG2] = OLD;   /* r3.748.0：8 頁（開關／進度／戰鬥／角色／裝備／素材／地圖／天候） */
  /* r3.782.0：終章與守護之龍篇，依分頁拆開（地圖／戰鬥／裝備／素材） */
  /* r3.785.0：八岐異常紀錄（蛇頭被判死／消失／沒有頭打得到時自動記；回報用） */
  const P_ORO = { draw(u) { const L = G.SAVE.data.oroLog || []; u.head('八岐大蛇異常紀錄（' + L.length + ' 筆）');
      if (!L.length) { u.text('目前沒有紀錄。'); return; }
      for (const r of L.slice().reverse()) u.text(r.at + '　' + r.map + '　原因：' + r.why + '　本體 ' + r.hp + '%　第 ' + r.ph + ' 階　本場：' + (r.cur ? '是' : '否') + '　本體數 ' + r.bodies + '　Lv' + r.lv + '　難度 ' + r.gd + '｜頭：' + r.heads + '｜開打：' + r.starts);
      u.grid([['清除紀錄', () => { delete G.SAVE.data.oroLog; G.SAVE.markDirty(); G.UI.toast('已清除'); }]], 1, ([n, fn], bx, by, bw) => btn(bx, by, bw, u.RH, n, fn, 'test', 'orolog')); } };
  const P_SZMAP = { draw(u) { const Z = G.SZM; if (!Z) return; const f = F(); u.head('終章・神州大陸：地圖與人物');
        const go = fn => () => { M.close(); G.DLG.list = null; fn(); };
        u.grid(Z.IDS.map(id => [id.slice(2) + ' ' + Z.SCN[id].name, id]), u.cols, ([n, id], bx, by, bw) => btn(bx, by, bw, u.RH, n, go(() => Z.go(id)), 'test', 'sz' + id));
        u.text('物件狀態（切換後換圖生效）：');
        u.grid([['貨車翻倒', 'sz_cart'], ['寨門破', 'sz_gate'], ['結界石柱亮', 'sz_ward'], ['陣盤亮', 'sz_array'], ['寶箱開', 'sz_chest1'], ['冰柱碎', 'sz_ice'], ['丹爐亮', 'sz_dan'], ['神器台空', 'sz_relic'], ['荒漠傳點', 'sz_portal'], ['石壇破', 'sz_altar'], ['石封開', 'sz_seal'], ['深淵門開', 'sz_abyss'], ['神州據點全開（驛站）', 'sz_t_all']], u.cols, ([n, k], bx, by, bw) => btn(bx, by, bw, u.RH, n + (f[k] ? '✓' : ''), () => { f[k] = f[k] ? 0 : 1; done(n + (f[k] ? '：開' : '：關')); }, 'save', 'szf' + k));
        /* r3.766.0：神州人物預覽——點人物＝在主角旁邊放一個（同一人再點＝換下一段動作，頭上顯示段名）；屠剛＝頭目戰、二當家＝敵人 */
        u.text('神州人物（點一次放到旁邊，再點換下一段動作）：');
        const PV = T.szPv || (T.szPv = {}), AM = G.AMB;
        const pv = (uid, nm) => () => { M.close(); G.DLG.list = null; const n0 = PV[uid];
          if (n0 && AM.list.includes(n0)) { const L = Object.keys(n0.un.act); n0._pi = ((n0._pi || 0) + 1) % L.length; const a = L[n0._pi]; n0.hold = true; n0.st = 'act'; n0.act = a; n0.ms = 0; n0.chat = false; G.UI.toast(nm + '：' + a); return; }
          const i = Object.keys(PV).length % 6; AM.add(uid, G.H.x + 70 + (i % 3) * 70, G.H.y + (i < 3 ? -30 : 40), { name: nm, hold: true }).then(n => { if (n) { PV[uid] = n; n.face = -1; } }); };
        u.grid([['黎鳶', 'n_sz_liyuan'], ['李長歌', 'n_sz_li_changge'], ['洛千機', 'n_sz_luo_qianji'], ['裴文正', 'n_sz_pei_wenzheng'], ['屠剛（劇情用）', 'n_sz_tu_gang'], ['港口官員', 'n_sz_port_official'], ['船行老闆', 'n_sz_ship_owner'],
          ['碼頭工頭', 'n_sz_dock_foreman'], ['守門官', 'n_sz_gate_officer'], ['茶館老闆', 'n_sz_teahouse_owner'], ['書吏', 'n_sz_clerk'], ['商隊老闆', 'n_sz_caravan_boss'], ['被擄的青年', 'n_sz_hostage_m'], ['被擄的姑娘', 'n_sz_hostage_f']],
          u.cols, ([n, id], bx, by, bw) => btn(bx, by, bw, u.RH, n, pv(id, n), 'test', 'szp' + id));
        u.grid([['半身像：洛千機（正氣→冷笑）', () => G.DLG.start(G.LN('72_testui.1'))],
          ['半身像：屠剛（附身→清醒）', () => G.DLG.start(G.LN('72_testui.2'))]],
          u.cols, ([n, fn], bx, by, bw) => btn(bx, by, bw, u.RH, n, go(fn), 'test', 'szx' + n)); } };
  const P_SZWAR = { draw(u) { const Z = G.SZM; if (!Z) return; u.head('終章・神州大陸：頭目與世界事件');
        const go = fn => () => { M.close(); G.DLG.list = null; fn(); };
        u.text('頭目（在目前地圖開打）：');
        u.grid([['鑿齒', 'sz_zaochi'], ['九嬰', 'sz_jiuying'], ['相柳', 'sz_xiangliu'], ['大風', 'sz_dafeng'], ['封豨', 'sz_fengxi'], ['修蛇', 'sz_xiushe'], ['饕餮', 'sz_taotie'], ['窮奇', 'sz_qiongqi'], ['檮杌', 'sz_taowu'], ['混沌', 'sz_hundun']],
          u.cols, ([n, id], bx, by, bw) => btn(bx, by, bw, u.RH, n, go(() => Z.boss(id)), 'test', 'szb' + id));
        u.grid([['頭目：黑虎寨主・屠剛', () => Z.boss('sz_tu_gang')], ['敵人：二當家 ×2', () => G.ASSET.enemies(['sz_bandit_second']).then(() => { for (let i = 0; i < 2; i++) G.spawnOni(G.H.x + 260, G.H.y + (i ? 40 : -40), 10, Math.max(G.SC.def.lv || 1, 110), 'sz_bandit_second'); })]], u.cols, ([n, fn], bx, by, bw) => btn(bx, by, bw, u.RH, n, go(fn), 'test', 'szx' + n));
        const WV = G.SZWEV;
        if (WV) { u.text('世界事件（傳到該地圖並立即開始）：');
          u.grid(Object.keys(WV.D).map(k => [WV.D[k].n, k]), u.cols, ([n, k], bx, by, bw) => btn(bx, by, bw, u.RH, n, go(() => { const mp = (WV.D[k].maps || [])[0]; WV.force(k, mp); if (mp) G.SC.trans = { t: 0, to: mp, at: null }; }), 'test', 'szw' + k));
          u.text('世界頭目（要在神州地圖，在目前地圖出現）：');
          u.grid(['饕餮', '檮杌', '夔王的幻影', '九嬰的幻影', '相柳的幻影', '修蛇的幻影', '鑿齒', '封豨'].map((n, i) => [n, i]), u.cols, ([n, i], bx, by, bw) => btn(bx, by, bw, u.RH, n, go(() => { if (!/^SZ\d/.test(G.SC.id)) return G.UI.toast('先到神州地圖'); WV.forceWb(i); }), 'test', 'szwb' + i)); } } };
  const P_SZGEAR = { draw(u) { const RL = G.SZRELIC; u.head('終章・神州大陸：器魂勾玉（12 顆）');
        u.text('器魂勾玉要先在「進度」按「挑戰全開」才買得到。');
        const relAll = t => { if (!RL) return; const mg = G.MAGA && G.MAGA.data(); if (mg && !mg.on) mg.on = 1;   /* 勾玉系統還沒開（新存檔）→ 買的會變未淨化 */ let n = 0; for (const k of RL.IDS) { if (!RL.find(k)) RL.buy(k); const g = RL.find(k); if (!g) continue; while (g.t < Math.min(t, RL.tMax()) && RL.up(k)) {} n++; } done('器魂勾玉 ' + n + ' 顆・' + t + ' 階'); };
        u.grid([['器魂勾玉 12 顆（1 階）', () => relAll(1)], ['全部升到 5 階', () => relAll(5)], ['全部升到 9 階', () => relAll(9)]],
          u.cols, ([n, fn], bx, by, bw) => btn(bx, by, bw, u.RH, n, fn, 'save', 'szi' + n)); } };
  const P_SZMATS = { draw(u) { const f = F(), MKK = ['kongtong', 'shennong', 'fuxi', 'nuwa', 'kunlun', 'lianyao', 'haotian', 'donghuang', 'pangu', 'xuanyuan'];
        u.head('終章・神州大陸：代幣 ' + (f.zy_tok || 0) + '・器紋 ' + Object.keys(f.qz_marks || {}).length + '／10');
        u.grid([['代幣 +100', () => { f.zy_tok = (f.zy_tok || 0) + 100; done('代幣 ' + f.zy_tok); }],
          ['器紋 10 種全拿', () => { const m = f.qz_marks = f.qz_marks || {}; for (const k of MKK) m[k] = 1; f.qz_told = 1; done('器紋 10／10'); }]],
          u.cols, ([n, fn], bx, by, bw) => btn(bx, by, bw, u.RH, n, fn, 'save', 'szm' + n)); } };
  /* 動作檢視（原 14_cheat）：目前武器全部動作，點了關選單播一次，不造成傷害 */
  const P_ACT = { draw(u) { const un = W().unit(), acts = un ? Object.keys(un.act).sort() : []; if (!acts.length) return; u.head('動作檢視（點了關選單並播放 1 次，不造成傷害）'); T.actO = T.actO || 0;
      u.grid([['動作清單（' + acts.length + '）' + (T.actO ? '　▲' : '　▼'), () => { T.actO = !T.actO; }]], 1, ([n, f], bx, by, bw) => btn(bx, by, bw, u.RH, n, f, T.actO ? 'on' : 'test'));
      if (T.actO) u.grid(acts, u.cols + 1, (n, bx, by, bw) => btn(bx, by, bw, u.RH, n, () => { M.close(); G.H.face = G.H.face || 1; G.heroStartAct(n, 'skill', { ev: [] }); })); } };
  /* 天候：時間、天氣、地圖粒子的種類。天氣和粒子只在這次遊玩有效，換地圖也照選的；時間會存檔。數量在 設定 › 效能 › 天候效果（r3.878.0：這裡不再放一份） */
  const PTS = [['綠葉', 'leaf', 'leafG'], ['枯葉', 'leaf', 'leafD'], ['竹葉', 'leaf', 'bamG'], ['枯竹葉', 'leaf', 'bamD'], ['松針', 'leaf', 'pine'], ['柳葉', 'leaf', 'wil'], ['銀杏', 'leaf', 'gink'], ['紅楓', 'maple', 'mapR'], ['橘楓', 'maple', 'mapO'], ['櫻花', 'petal', 'sak'], ['桃花', 'petal', 'momo'], ['白梅', 'petal', 'ume'],
    ['芒草', 'fluff', 'susu'], ['蒲公英', 'fluff', 'dand'], ['稻殼', 'fluff', 'husk'], ['稻草', 'fluff', 'straw'], ['黑羽', 'fluff', 'fthB'], ['白羽', 'fluff', 'fthW'], ['白蝶', 'bug', 'btW'], ['黃蝶', 'bug', 'btY'], ['藍蝶', 'bug', 'btB'], ['蜻蜓', 'bug', 'drg'], ['螢火蟲', 'fly', ''], ['光點', 'mote', ''],
    ['灰燼', 'ash', 'ash'], ['熱灰', 'ash', 'ashH'], ['炭屑', 'ash', 'coal'], ['符紙', 'ash', 'fuda'], ['火星', 'ember', ''], ['藍鬼火', 'wisp', 'wspB'], ['紫鬼火', 'wisp', 'wspP'], ['綠鬼火', 'wisp', 'wspG'], ['雪', 'snow', ''], ['冰晶', 'ice', ''], ['雨', 'rain', ''], ['貼地霧', 'mist', ''], ['風沙', 'sand', ''], ['水珠', 'spray', ''], ['浮塵', 'dust', ''], ['細絲', 'silk', '']];
  const P_SKY = { draw(u) { const MF = G.MAPFX, AX = G.AMBX, D = G.SAVE.data, m = MF.clk(), re = () => { AX.sid = ''; };
      u.head('時間　第 ' + (m | 0) + ' 分（20 分一輪）'); u.grid([['清晨', 0.5], ['中午', 5], ['黃昏', 9.2], ['入夜', 11.5], ['半夜', 15], ['天快亮', 19.2]], 3, ([n, k], bx, by, bw) => btn(bx, by, bw, u.RH, n, () => { MF.setTod(MF.nightAt(k), 0, k); }, Math.abs(m - k) < 0.4 ? 'on' : 'test'));
      u.head('天氣' + (MF.wxCan(G.SC.id) ? '' : '　這張圖不變天')); u.grid([['照遊戲'], ['晴', '', 0], ['陰', 'c', 0], ['雨', 'r', 0], ['雷雨', 'r', 1], ['霧', 'f', 0]], 3, ([n, w, f], bx, by, bw) => btn(bx, by, bw, u.RH, n, () => { MF.wxT = w; MF.wxF = f; re(); }, MF.wxT === w && (w === undefined || MF.wxF === f) ? 'on' : 'test'));
      const T = AX.tp || (AX.tp = []), at = p => T.findIndex(q => q[0] === p[1] && q[1] === p[2]); u.head('地圖粒子' + (T.length ? '　選了 ' + T.length + ' 種' : ''));
      u.grid([['照地圖']].concat(PTS), 4, (p, bx, by, bw) => btn(bx, by, bw, u.RH, p[0], p[1] ? () => { const i = at(p); if (i >= 0) T.splice(i, 1); else T.push([p[1], p[2]]); re(); } : () => { T.length = 0; re(); }, (p[1] ? at(p) >= 0 : !T.length) ? 'on' : 'test')); } };
  const GROUP = [[P_TOG, IDP('tools')], [P_JUMP, P_CHOICE, P_ARC, P_NG2, IDP('prog'), IDP('dojo')], [P_WPN, P_ACT, P_PARTY, P_SPAWN, P_WORLD, P_SZWAR, P_ORO, IDP('combat')], [P_CHAR], [P_GEAR, P_SZGEAR, IDP('gear')], [P_MATS, P_SZMATS], [P_MAP, P_SZMAP, IDP('list')], [P_SKY]];   /* r3.782.0：終章／龍篇拆到對應分頁 */
  const PAGES = GROUP.map(L => ({ draw(u) { for (const pg of L) pg.draw(u); } }));
}));
